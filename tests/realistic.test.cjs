const test = require("node:test");
const assert = require("node:assert/strict");
const { gunzipSync } = require("node:zlib");
const { readFileSync, existsSync } = require("node:fs");
const path = require("node:path");
const { fingerprint } = require("../tools/bake-light.cjs");
for (const name of ["sun", "daylight", "sky", "surfaces", "light-data"]) require("../src/advanced/" + name + ".js");

require("../src/studies/variants.js");

const { sun, sky, scene, mesh, surfaces, lightmap } = RajSee.adv;
const parts = scene.parts();
const atlas = mesh.layout(parts);
const bytes = gunzipSync(Buffer.from(lightmap.encoded, "base64"));
const pixelBytes = atlas.width * atlas.height * 4;
const flags = bytes.subarray(pixelBytes);
const paint = { interior: flags, paintRuns: lightmap.paintRuns };

test("The lower neighbour envelope abuts the outside face of the shared wall", () => {
  const model = RajSee.model.parts;
  const right = Math.max(...model.filter(p => !["site", "boundary"].includes(p.level)).map(p => p.p[0] + p.s[0]));
  const parapet = Math.max(...model.filter(p => p.name === "Roof parapet").map(p => p.p[1] + p.s[1]));
  const neighbour = parts.filter(p => p.noBake && p.name.startsWith("Neighbour "));
  const flank = model.find(p => p.name === "Neighbour boundary wall");
  const outer = flank.p[0] + flank.s[0];
  assert.ok(Math.abs(flank.p[0]-right)<1e-6);
  assert.ok(Math.abs(neighbour.find(p=>p.name==="Neighbour volume").p[0]-outer)<1e-6);
  for (const p of neighbour) {
    assert.ok(p.p[0] >= outer - 1e-6 && p.p[1] + p.s[1] < parapet, p.name);
  }
});

test("Lightmap layout detects moved and rotated solids of the same size", () => {
  const part = { ...parts[0], p: [0,0,0] };
  const checksum = change => mesh.layout([{ ...part, ...change }]).checksum;
  assert.notEqual(checksum({}), checksum({ p: [0.02,0,0] }));
  assert.notEqual(checksum({}), checksum({ yaw: 0.1 }));
});

test("Lighting uses IST solar directions, with morning east and afternoon west", () => {
  const deg = y => Math.asin(y) * 180 / Math.PI;
  const middayWinter = sun.direction(12.5, 355), middaySummer = sun.direction(12.5, 172);
  assert.ok(Math.abs(deg(middayWinter[1]) - 40.1) < 1);
  assert.ok(Math.abs(deg(middaySummer[1]) - 87) < 1);
  assert.ok(middayWinter[0] > 0.7);
  assert.ok(sun.direction(9)[2] > .60 && sun.direction(16.5)[2] < -.70);
  for (const hour of sun.times) assert.ok(Math.abs(Math.hypot(...sun.direction(hour)) - 1) < 1e-6);
  const neutral = { zen: [1,1,1], hor: [1,1,1], gnd: [1,1,1], sunColor: [0,0,0], sunIrradiance: 0 };
  const sh = sky.sh9(neutral,[0,1,0]);
  for (const direction of [[0,1,0],[1,0,0],[0,0,-1]]) assert.ok(Math.abs(sky.irradiance(sh,direction)[0] - Math.PI) < .03);
});

test("Daylight options interpolate between baked times and clamp to the baked range", () => {
  const morning = RajSee.adv.daylight(10);
  assert.equal(morning.index, 0);
  assert.ok(Math.abs(morning.blend - 2 / 7) < 1e-9);
  assert.deepEqual(sun.direction(morning.hour), sun.direction(10));

  const afternoon = RajSee.adv.daylight(14);
  assert.equal(afternoon.index, 1);
  assert.equal(afternoon.blend, .375);
  assert.deepEqual(sun.direction(afternoon.hour), sun.direction(14));

  assert.deepEqual(RajSee.adv.daylight(8), { hour: 9, index: 0, blend: 0 });
  assert.deepEqual(RajSee.adv.daylight(18), { hour: 16.5, index: 1, blend: 1 });
});

test("Seasonal sunlight changes the noon shadow length and sky illumination", () => {
  const shadowLength = direction => Math.hypot(direction[0], direction[2]) / direction[1];
  const summer = sun.direction(12.5, 172), winter = sun.direction(12.5, 355);
  assert.ok(shadowLength(summer) < .1);
  assert.ok(shadowLength(winter) > 1);
  assert.deepEqual(sun.direction(12.5), sun.direction(12.5, 314));
  const illumination = direction => sky.params(Math.asin(direction[1])).sunIrradiance;
  assert.ok(illumination(summer) > illumination(winter));
  assert.equal(sky.params(Math.asin(summer[1]), { studio: true }).sunIrradiance, 0);
});

test("The lightmap matches current geometry and preserves separate paint and time-dependent bounce", () => {
  assert.equal(lightmap.source, fingerprint(), "Run node tools/bake-light.cjs to update daylight");
  assert.equal(atlas.width, lightmap.width);
  assert.equal(atlas.height, lightmap.height);
  assert.equal(atlas.height, Math.max(...atlas.faces.map(f => f.y + f.h + 1)));
  assert.equal(atlas.checksum, lightmap.layout);
  assert.equal(atlas.faces.length, lightmap.faces);
  assert.equal(bytes.length, pixelBytes + lightmap.faces);
  const covered = new Uint8Array(atlas.width * atlas.height);
  assert.equal(bytes[0], 255, "Shared full-sky texel");
  for (const { x, y, w, h } of atlas.faces) {
    assert.ok(x >= 1 && y >= 1 && x+w < atlas.width && y+h < atlas.height);
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
      const index = (y+j)*atlas.width + x+i;
      assert.ok(!covered[index]++);
      if (i < 0 || i === w || j < 0 || j === h) {
        const edge = (y + Math.max(0,Math.min(h-1,j))) * atlas.width + x + Math.max(0,Math.min(w-1,i));
        assert.equal(bytes.readUInt32LE(index*4), bytes.readUInt32LE(edge*4), "Gutter must extend its own face");
      }
    }
  }
  const isCourt = face => parts[face.part].name === "Courtyard back wall";
  const room = atlas.faces.findIndex(f => isCourt(f) && f.normal[0] === 1);
  const court = atlas.faces.findIndex(f => isCourt(f) && f.normal[0] === -1);
  const { x, y, w, h } = atlas.faces[room];
  const energy = slot => {
    let sum = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      sum += bytes[4*((y+j)*atlas.width+x+i) + 1 + slot] ** 2;
    }
    return sum;
  };
  assert.equal(flags[room],1);
  assert.equal(flags[court],0);
  assert.ok(energy(2) > energy(0), "Afternoon bounce reaches the shaded lounge wall");
});

test("Master wall intersections receive less indirect light than the open wall face", () => {
  const face = atlas.faces.find(f => parts[f.part].name === "Master dressing partition"
    && f.normal[0] === -1 && f.size.every(length => length > 2));
  // The first atlas axis runs from floor to ceiling on this wall.
  const row = face.y + Math.floor(face.h/2);
  const indirect = column => bytes[4*(row*atlas.width + face.x + column)];
  const centre = indirect(Math.floor(face.w/2));
  assert.ok(indirect(0) < .85*centre && indirect(face.w-1) < .85*centre);
});

test("Realistic meshes share the model and finish edits pack by material", () => {
  assert.deepEqual(parts.slice(0,RajSee.model.parts.length), RajSee.model.parts);
  const geometry = mesh.build(parts,surfaces.keys,atlas,paint);
  const { vertices, opaque, panes } = geometry;
  assert.ok(opaque.length && panes.length);
  assert.ok([...opaque, ...panes.flatMap(p => p.indices)].every(i => i < vertices.length / mesh.stride));
  const palette = RajSee.finishes.palette("photo");
  const before = surfaces.pack(palette, {});
  const after = surfaces.pack(palette, { wall: { color: "#ffffff", rough: .30 } });
  const exterior = surfaces.keys.indexOf("wall") * 4;
  const interior = surfaces.keys.indexOf("interior") * 4;
  assert.ok(Math.abs(after.A[exterior+3] - .30) < 1e-6);
  assert.deepEqual(after.A.slice(interior,interior+4), before.A.slice(interior,interior+4));
  assert.deepEqual(after.A.slice(exterior,exterior+3), new Float32Array([1,1,1]));
  assert.notEqual(palette.wall,RajSee.finishes.palette().wall);
});

test("Grass replaces only the upper faces of the raised garden in the optional study", () => {
  const surfacesFor = lawn => mesh.build(parts, surfaces.keys, atlas, paint, "villa", true, lawn).displayed;
  const existing = surfacesFor(false), planted = surfacesFor(true);
  const beds = existing.filter(({part}) => part.name === "Garden soil");
  assert.ok(beds.length > 1);
  for (const [i, { part, paints }] of existing.entries()) {
    const grassFaces = planted[i].paints.flatMap((material, face) => material === "grass" ? [face] : []);
    assert.deepEqual(grassFaces, part.name === "Garden soil" ? [2] : []);
    if (grassFaces.length) assert.equal(paints[2], "earth");
  }
});

test("Material samples switch the shader pattern, scan and metalness independently of tint edits", () => {
  const palette = RajSee.finishes.palette("chalk");
  const metal = surfaces.keys.indexOf("metal") * 4;
  const earth = surfaces.keys.indexOf("earth") * 4;
  function packed(sample) {
    return surfaces.pack(palette, { metal: { sample, color: "#ffffff", rough: .5 }, earth: { sample } });
  }
  assert.equal(surfaces.pack(palette, {}).B[earth+3], 4, "Soil uses the dry-ground scan");
  const steel = packed("stainless"), coat = packed("charcoal"), wood = packed("timber");
  assert.deepEqual([...steel.A.slice(metal,metal+4)], [1,1,1,.5]);
  assert.equal(steel.B[metal], 1);
  assert.equal(coat.B[metal], 0, "Paint on iron is a dielectric coating");
  assert.deepEqual([...wood.B.slice(earth,earth+4)], [0,5,.75,3], "Replacing soil must also replace its scan");
  assert.equal(surfaces.resolve("wall",palette,{}).color, palette.wall);
});

test("Bathroom wall and accent tiles share joints and retain separate finishes", () => {
  const palette = RajSee.finishes.palette("photo");
  const wall = surfaces.resolve("bath-tile",palette,{});
  const trim = surfaces.resolve("bath-band",palette,{ "bath-band": { color: "#714d40" } });
  assert.equal(wall.pattern, trim.pattern);
  assert.equal(wall.scale, trim.scale);
  assert.ok(wall.rough < .4 && trim.rough < .4);
  assert.equal(wall.color, palette["bath-tile"]);
  assert.equal(trim.color, "#714d40");
  assert.ok(parts.some(part => part.name === "Master bath wall tile" && part.material === "bath-band"));
});

test("Paint follows the kitchen wall into the open service bay in both the mesh and picker", () => {
  require("../src/viewer/inspect.js");
  for (const view of ["villa","ground"]) {
    const { displayed, vertices, opaque } = mesh.build(parts,surfaces.keys,atlas,paint,view);
    const pick = RajSee.makePicker(displayed.filter(({part}) => part.name === "Neighbour side wall"));
    for (const [z, expected] of [[12,"interior"],[16.3,"wall"]]) {
      assert.equal(pick([11,.9,z],[1,0,0]).material, expected);
      const hit = Array.from({length: opaque.length/3}, (_,i) => i*3).some(i => {
        const points = [0,1,2].map(k => vertices.subarray(opaque[i+k]*mesh.stride,(opaque[i+k]+1)*mesh.stride));
        return points.every(p => Math.abs(p[0]-11.675)<1e-4 && p[3] === -1 && p[6] === surfaces.keys.indexOf(expected))
          && Math.min(...points.map(p => p[2])) < z && Math.max(...points.map(p => p[2])) > z;
      });
      assert.ok(hit, expected+" mesh span missing at "+z);
    }
  }
});

test("A baked box maps every corner to its corresponding atlas edge", () => {
  const part = {name:"Rotated wall", p:[0,0,0], s:[.2,2,4], material:"wall", yaw:.3};
  const atlas = mesh.layout([part]);
  const result = mesh.build([part], ["wall"], atlas, {interior:[],paintRuns:{}});
  atlas.faces.forEach((face, side) => {
    const shape = RajSee.solids.shapes.box;
    for (let k=0;k<4;k++) {
      const vertex = side*4+k;
      const expected = [[face.u, face.x, face.w],[face.v, face.y, face.h]];
      expected.forEach(([axis,start,length], channel) => {
        const unit = shape.positions[vertex*3+axis];
        const extent = channel === 0 ? atlas.width : atlas.height;
        assert.equal(result.vertices[vertex*mesh.stride+7+channel], Math.fround((start+(unit+.5)*length)/extent));
      });
    }
  });
});

test("The right front wall has a red street face and a blue window return in both viewers", () => {
  require("../src/viewer/inspect.js");
  const wall = parts.find(p => p.name === "Projecting right front wall");
  const [x,,z] = wall.p;
  const geometry = mesh.build([wall], surfaces.keys, mesh.layout([wall]), { interior: [], paintRuns: {} });
  const {vertices} = geometry;
  for (let i = 0; i < vertices.length; i += mesh.stride) {
    const material = surfaces.keys[vertices[i + 6]];
    assert.equal(material, vertices[i + 5] === -1 ? "red" : "wall");
  }
  for (const display of [[{ part: wall }], geometry.displayed]) {
    const pick = RajSee.makePicker(display);
    assert.equal(pick([x + wall.s[0]/2, 5, z - 1], [0,0,1]).material, "red");
    assert.equal(pick([x - 1, 5, z + wall.s[2]/2], [1,0,0]).material, "wall");
  }
});

test("The photo-linked cameras and texture pack resolve offline", () => {
  for (const {photo} of Object.values(scene.cameras)) {
    if (photo) assert.ok(existsSync(path.join(__dirname,"../assets/Photos Ansal A 60",photo)),photo);
  }
  require("../src/advanced/texture-data.js");
  assert.equal(RajSee.adv.textureMaps.length,surfaces.scanCount);
  for (const pair of RajSee.adv.textureMaps) {
    assert.equal(pair.length,2);
    for (const jpeg of pair) assert.match(jpeg,/^data:image\/jpeg;base64,\/9j\//);
  }
});

test("The planning page does not eagerly load realistic assets", () => {
  const html = readFileSync(path.join(__dirname, "../index.html"),"utf8");
  assert.doesNotMatch(html, /<script[^>]+src=["'][^"']*advanced\//);
});

test("Realistic cutaways use the planning solids and omit scenery", () => {
  for (const view of ["ground","first","roof"]) {
    const { displayed, vertices } = mesh.build(parts,surfaces.keys,atlas,paint,view);
    assert.deepEqual(displayed.map(({part}) => part), RajSee.viewParts(parts,view));
    assert.ok(displayed.every(({part}) => part.level && part.level !== "boundary"));
    for (let i=0; i<vertices.length; i+=mesh.stride) assert.ok(vertices[i+6] >= 0);
  }
  const wallHidden = mesh.build(parts,surfaces.keys,atlas,paint,"villa",false);
  assert.ok(!wallHidden.displayed.some(({part}) => part.level === "boundary"));
});

test("Study removals keep the baked paint and UVs of retained geometry aligned", () => {
  const entry = { name: "Existing front fixture", level: "ground", material: "wall", p: [0,0,0], s: [1,1,1] };
  const retained = { ...entry, name: "Retained test wall", p: [3,0,0] };
  const base = [entry, retained];
  const layout = mesh.layout(base);
  const finish = { interior: [0,0,0,0,0,0,1], paintRuns: {} };
  const original = mesh.build(base, surfaces.keys, layout, finish);
  const retainedSpan = 24 * mesh.stride;
  for (const variant of ["side", "infill", "wide"]) {
    const study = RajSee.studies.parts(base, variant);
    assert.equal(study[0].hiddenStudy, true, variant);
    assert.deepEqual(study[1], retained, variant);
    const updated = mesh.build(study, surfaces.keys, layout, finish);
    assert.equal(updated.displayed[0].part, study[1]);
    assert.equal(updated.displayed[0].paints[0], "interior");
    assert.deepEqual(updated.vertices.slice(0, retainedSpan), original.vertices.slice(retainedSpan));
    assert.ok(updated.displayed.slice(1).every(({part}) => part.noBake));
  }
});

test("Study geometry and furniture use supported realistic materials", () => {
  const used = new Set();
  for (const variant of ["current", "side", "infill", "wide"]) {
    const study = RajSee.studies.parts(parts, variant);
    const furniture = RajSee.studies.furniture();
    const added = [...study.slice(parts.length), ...furniture];
    for (const part of added) {
      assert.ok(part.noBake, part.name);
      assert.ok(surfaces.keys.includes(part.material), part.material);
      used.add(part.material);
    }
    const built = mesh.build([...study, ...furniture], surfaces.keys, atlas, paint);
    assert.equal(built.displayed.length, study.filter(part => !part.hiddenStudy).length + furniture.length);
    const screens = added.filter(part => part.material === "mesh-screen");
    for (const part of screens) assert.ok(built.panes.some(pane => pane.part === part), part.name);
  }
  const palette = RajSee.finishes.palette();
  const packed = surfaces.pack(palette, {});
  for (const key of ["granite", "grille", "upvc", "mesh-screen", "entry-wood"]) {
    assert.ok(used.has(key), key);
    const index = surfaces.keys.indexOf(key);
    assert.ok(packed.A.slice(index*4, index*4+4).every(value => Number.isFinite(value) && value > 0), key);
  }
  assert.equal(packed.B[surfaces.keys.indexOf("granite")*4+1], 13);
});

test("A pointer ray selects the nearest visible part and the finish of the hit face", () => {
  require("../src/viewer/inspect.js");
  const box = (name,x,z,shape) => ({ name, p:[x,0,z], s:[1,1,1], material:"wall", shape });
  const pick = RajSee.makePicker([
    {part:box("Far",0,4)}, {part:box("Near",0,1), paints:["wall","interior"]},
    {part:box("Tank",3,1,"cylinder")}, {part:{...box("Trim",5,1),yaw:.65,tilt:.3}},
  ]);
  assert.equal(pick([.5,.5,-3],[0,0,1]).name,"Near");
  assert.equal(pick([-2,.5,1.5],[1,0,0]).material,"interior");
  assert.equal(pick([3.5,.5,-3],[0,0,1]).name,"Tank");
  assert.equal(pick([3.01,2,1.01],[0,-1,0]),undefined);
  assert.equal(pick([5.5,.5,-3],[0,0,1]).name,"Trim");
  assert.equal(surfaces.pickMaterial({point:[11.675,2,13],face:1,material:"wall"}),"kitchen-accent");
});

test("Photo fits retain reference landmarks at the original aspect", () => {
  // Pixels are relative to the image itself, with viewer letterboxing removed.
  for (const [key,limit,checks] of [
    ["roadMatch",.012,[[4.65,5.74,1.05,597,230],[11.05,2.55,-.08,961,389]]],
    ["master",.012,[[4.65,3.35,1.2,387,482],[4.65,5.74,1.2,386,233]]],
    ["edge",.02,[[4.62,4.335,1.05,380,188],[9.3,2.55,-.08,630,294]]],
    ["balcony",.018,[[7.18,5.22,1.125,350,253],[5.78,3.9,1.125,446,349]]],
    ["street",0.015,[[1.79,2.59,1.17,284,247],[9.3,2.55,-0.08,411,242]]],
    ["garden",0.031,[[9.2,5.83,-0.43,398,162],[1.79,2.59,1.17,203,249]]],
    ["facade",0.05,[[1.79,2.59,1.17,151,213],[9.2,5.83,-0.43,381,109]]],
    ["side",0.026,[[4.67,5.95,6,389,177],[4.67,4.7,6,389,225]]],
    ["rearStreet",0.017,[[7.3,2.02,18.61,217,266]]],
    ["service",0.041,[[8.19,2.02,18.61,322,425],[7.3,2.02,18.61,372,426]]],
    ["terrace",0.024,[[0.27,4.28,11.54,321,253],[0.55,3.68,11.54,316,297]]],
    ["bedroom1",0.016,[[3,0,14.82,448,502],[3.875,2.15,14.82,525,292]]],
    ["kitchen",0.016,[[9.54,2.02,15.32,339,282],[10.46,2.02,15.32,409,286]]],
    ["neighbour",0.018,[[11.825,2.15,-2.13,302,280],[11.825,2.15,-5.1,476,292]]],
    ["landing",0.029,[[4.75,5.95,7.75,247,52],[4.75,4.1,9.875,641,464]]],
    ["bath",0.043,[[11.15,5.55,0.08,392,52],[9.4,4.08,0.08,639,349]]],
    ["hall",0.018,[[4.93,2.19,5.425,518,245],[5.95,0,5.425,601,452]]],
    ["lounge",0.02,[[4.83,0.15,7.675,184,690]]],
    ["bedroom2",0.043,[[7.3,2.4,18.485,363,227],[8.19,0,18.485,417,388],[8.29,0.8,18.15,472,337]]],
    ["bedroom3",0.04,[[8.26,5.407,12.33,626,257],[8.26,3.312,12.33,630,603]]],
    ["rear",0.03,[[7.3,2.02,18.61,315,337],[8.19,2.02,18.61,265,342]]],
    ["wc1",0.04,[[3.32,0.74,16.6,271,456],[4.135,0.81,16.785,371,422]]],
    ["court",.055,[[4.67,2.45,7.675,292,353],[4.67,4.7,6,368,287]]]
  ]) {
    const { eye,target,fov,fit:[w,h] } = { ...scene.cameras[key], ...scene.cameras[key].photoPose };
    const m = RajSee.adv.math, d = m.norm(m.sub(target,eye)), right = m.norm(m.cross([0,1,0],d)), up = m.cross(d,right);
    for (const [x,y,z,u,v] of checks) {
      const p = m.sub([x,y,z],eye), scale = h/(2*Math.tan(fov/2)*m.dot(d,p));
      assert.ok(Math.hypot(w/2+scale*m.dot(right,p)-u, h/2-scale*m.dot(up,p)-v) < w*limit,key);
    }
  }
});

test("Indoor round fixtures receive room light and can be recoloured without changing ceilings", () => {
  const seat = parts.find(p=>p.name==="Master bath WC seat");
  const tank = parts.find(p=>p.name==="Water tank");
  assert.equal(seat.material,"ceramic");
  for (const [part,indoor] of [[seat,true],[tank,false]]) {
    const result = mesh.build([part],surfaces.keys,mesh.layout([part]),{interior:[],paintRuns:{}});
    assert.ok(result.vertices.length>0);
    for (let i=7; i<result.vertices.length; i+=mesh.stride)
      assert.equal(result.vertices[i]<0,indoor);
  }
});

test("Bedroom wall colours stop at the partition and edits stay in their room", () => {
  const palette = RajSee.finishes.palette("photo");
  const pick = (x,face)=>surfaces.pickMaterial({point:[x,1.5,14],face,material:"interior"});
  assert.equal(pick(4.695,1),"bedroom-1");
  assert.equal(pick(4.805,0),"bedroom-2");
  const edits = {"bedroom-1": {color:"#123456"}};
  assert.equal(surfaces.resolve("bedroom-1",palette,edits).color,"#123456");
  assert.equal(surfaces.resolve("bedroom-2",palette,edits).color,palette["bedroom-2"]);
  const base = RajSee.finishes.palette();
  assert.deepEqual(surfaces.resolve("bedroom-1",base,{}),surfaces.resolve("interior",base,{}));
});
