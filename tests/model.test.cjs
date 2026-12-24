const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { exportModel } = require("../tools/export-model.cjs");
require("../tools/bake-light.cjs");
const { model, solids, finishes, viewParts } = RajSee;
const { parts, levels, labels } = model;
const { shapes } = solids;
const colors = finishes.palette();
const near = (a,b) => Math.abs(a-b) < 0.00001;
const end = (p,i) => p.p[i]+p.s[i];
const overlaps = (a,b) => [0,1,2].every(i => Math.min(end(a,i),end(b,i)) - Math.max(a.p[i],b.p[i]) > 0.00001);
const hasPoint = (p,x,y,z) => [x,y,z].every((v,i) => v >= p.p[i]-0.00001 && v <= end(p,i)+0.00001);

test("The offline page loads the same model as the exporter", () => {
  const root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const browser = vm.createContext();
  for (const [, src] of html.matchAll(/<script src="([^"]+)" defer>/g)) {
    const file = fs.readFileSync(path.join(root, src), "utf8");
    if (src.startsWith("src/model/")) vm.runInContext(file, browser, { filename: src });
  }
  assert.equal(JSON.stringify(browser.RajSee.model), JSON.stringify(model));
  assert.equal(JSON.stringify(browser.RajSee.finishes.palette()), JSON.stringify(colors));
});

test("The whole villa and GLB contain every solid with its source transform and flat material", () => {
  assert.equal(viewParts(parts,"villa"),parts);
  assert.ok(parts.every(p => p.material in colors && p.p.every(Number.isFinite) && p.s.every(v => Number.isFinite(v) && v>0)));
  const unique = new Set(parts.map(p => [...p.p,...p.s,p.yaw || 0,p.tilt || 0].map(v=>v.toFixed(5)).join("/")));
  assert.equal(unique.size,parts.length,"duplicate solids");
  const bytes = fs.readFileSync(path.resolve(__dirname,"../assets/rajsee-villa.glb"));
  assert.deepEqual(exportModel(model),bytes,"regenerate the GLB after changing the model");
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const doc = JSON.parse(bytes.toString("utf8",20,20+bytes.readUInt32LE(12)));
  assert.equal(doc.nodes.filter(n => n.mesh !== undefined).length,parts.length);
  assert.ok(!doc.images && !doc.textures && !doc.samplers);
  for (const index of doc.scenes[0].nodes) {
    const group = doc.nodes[index], expected = parts.filter(p => p.level===group.name);
    assert.equal(group.children.length,expected.length);
    for (const [i,id] of group.children.entries()) {
      const node=doc.nodes[id], p=expected[i], primitive=doc.meshes[node.mesh].primitives[0];
      assert.equal(node.name,p.name);
      assert.deepEqual(Object.keys(primitive.attributes),["POSITION","NORMAL"]);
      assert.equal(doc.materials[primitive.material].name,p.material);
      const primitives = doc.meshes[node.mesh].primitives;
      if (p.frontPaint) {
        assert.equal(doc.materials[primitives[1].material].name, p.frontPaint);
        assert.deepEqual(primitives.map(q => doc.accessors[q.indices].count), [30,6]);
      } else assert.equal(primitives.length, 1);
      assert.ok(node.scale.every((v,k)=>near(v,p.s[k])));
      assert.ok(node.translation.every((v,k)=>near(v,p.p[k]+p.s[k]/2)));
      assert.ok((node.rotation || [0,0,0,1]).every((v,k)=>near(v,solids.rotation(p)[k])));
    }
  }
});

test("An invalid opening cannot leave a partial wall", () => {
  const { parts, floor } = RajSee.builder.createBuilder();
  const wall = openings => floor("ground").wall("Test wall", "wall", "x", 0, [0,10], [0,3], .2, openings);
  for (const opening of [[2,3,0,2], [4,6,0,1], [6,12,0,2], [6,7,1,4], [6,6,0,2], [6,7,2,1], [6,NaN,0,1]]) {
    assert.throws(() => wall([[3,5,0,2], opening]), /openings/);
    assert.equal(parts.length, 0);
  }
  wall([[0,5,0,3], [5,7,0,3]]);
  assert.equal(parts.length, 1);
});

test("Every face is capped and points outwards", () => {
  for (const shape of Object.values(shapes)) {
    const edges = new Map();
    for (let i=0; i<shape.indices.length; i+=3) {
      const tri=shape.indices.slice(i,i+3).map(index=>shape.positions.slice(3*index,3*index+3));
      const [a,b,c]=tri, u=b.map((v,k)=>v-a[k]), v=c.map((n,k)=>n-a[k]);
      const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      assert.ok(normal.reduce((s,n,k)=>s+n*a[k],0)>0);
      for (let k=0;k<3;k++) {
        const key=[tri[k],tri[(k+1)%3]].map(p=>p.map(v=>v.toFixed(6)).join(",")).sort().join("/");
        edges.set(key,(edges.get(key)||0)+1);
      }
    }
    assert.ok([...edges.values()].every(n=>n===2),"an edge is open or duplicated");
  }
});

test("Trim meets the slab, parapet and rooftop walls without penetrating them", () => {
  const joints = [
    ["Front stone surround upright", "First floor slab"], ["Front stone roof return", "Roof parapet"],
    ["Rooftop room side wall", "Rooftop room front jamb"], ["Rooftop room side wall", "Rooftop room back wall"],
    ["Upper rear window drip hood", "Servant room terrace wall"], ["Rear side window canopy", "Vent stack side return"],
    ["Lounge void rear curb", "Bedroom 3 and landing terrace wall"],
  ];
  for (const [first, second] of joints) {
    const a = parts.filter(p => p.name === first), b = parts.filter(p => p.name === second);
    assert.ok(a.length && b.length && a.every(p => b.every(q => !overlaps(p,q))), first + " / " + second);
  }
});

test("Floor and roof slabs meet without overlap and leave the planned voids", () => {
  const decks=parts.filter(p=>p.deck);
  for (const [i,a] of decks.entries()) for(const b of decks.slice(i+1)) {
    assert.ok(!overlaps(a,b),a.name+" overlaps "+b.name);
  }
  const deckAt=(x,y,z)=>decks.find(p=>hasPoint(p,x,y,z));
  for (const y of [3.23,6.4]) {
    assert.ok(deckAt(4.74,y,6.4),"court wall has an open roof edge");
    assert.ok(deckAt(8.8,y,14.4),"missing Bedroom 3 return");
    assert.ok(!deckAt(10.9,y,8.1) && !deckAt(10.1,y,9.8),"stair opening obstructed");
    assert.ok(!deckAt(2.8,y,8.1),"court capped");
  }
  assert.ok(deckAt(7.8,3.23,18.97),"uncovered ground-floor rear wall");
  assert.ok(!deckAt(5.65,3.23,8.8) && deckAt(5.65,6.4,8.8),"double-height lounge");
  assert.ok(deckAt(10.2,3.23,14.5) && !deckAt(10.2,6.4,14.5),"covered service terrace");
  assert.ok(deckAt(2.3,3.23,13.3) && !deckAt(2.3,6.4,13.3),"covered Terrace 02");
});

test("Rooms are enclosed while the court and terraces remain open to the outside", () => {
  const exterior = new Set(["Court","Court below","Service terrace","Spiral stair","Terrace 02"]);
  for(const [level,heights] of [["ground",[0.03,0.8,1.4,2.31,2.73,3.10]],["first",[3.34,4.4,5.5,6.22]],["roof-head",[6.55,7.7,8.45]]]) {
    for(const y of heights) {
      const { outside }=RajSee.adv.bake.outsideAt(parts,level,y);
      if(level==="roof-head") assert.ok(!outside(10,8),"open stair head at "+y);
      else for(const [name,x,z] of labels[level]) {
        // Low parapets enclose the two terraces below guard height.
        if(level==="first" && exterior.has(name) && y<4.32) continue;
        assert.equal(outside(x,z),exterior.has(name),level+" / "+name+" at "+y+" m");
      }
    }
  }
});

test("Partitions reach the underside of the deck and intentional doors and stairs remain usable", () => {
  for(const name of ["Ground bedroom 1 partition","Ground toilet 1 partition","Ground guest WC front wall","Kitchen stair enclosure (approximate)","Upper stair enclosure by flight"]) {
    const pieces=parts.filter(p=>p.name===name), top=name.startsWith("Upper")?6.3:3.14;
    assert.ok(pieces.length && pieces.every(p=>near(end(p,1),top)),name);
  }
  const lobby=parts.filter(p=>p.name==="Hall to entry lobby wall");
  assert.ok(!lobby.some(p=>hasPoint(p,5.45,1.5,5.5) || hasPoint(p,7.2,1.5,5.5)));
  assert.ok(lobby.some(p=>hasPoint(p,6.3,1.5,5.5)),"missing dividing pier");
  for (const [level, next] of [["ground", "first"], ["first", "roof"]]) {
    const stair = parts.filter(p => p.level === level && p.stair);
    const landing = stair.find(p => p.name === "Main stair landing");
    const treads = stair.filter(p => p !== landing);
    assert.equal(treads.length,17);
    assert.ok(near(end(treads.at(-1), 1), levels[next]));
    assert.ok(near(end(treads.find(p => p.arrivalFlight), 2), landing.p[2]), "gap at turning landing");
    for (const step of stair) {
      const [x, , z] = solids.center(step);
      const head = end(step, 1) + 1.9;
      const blocked = parts.some(p => p.level === next && p.deck && p.p[1] < head
        && hasPoint(p, x, p.p[1], z));
      assert.ok(!blocked, level + " stair slab clearance");
    }
  }
  const spiral=parts.filter(p=>p.name==="Rear spiral tread");
  assert.equal(spiral.length,18);
  assert.ok(near(end(spiral.at(-1),1),3.3));
  for(const view of ["ground","first"]) {
    const cut=viewParts(parts,view);
    assert.ok(cut.some(p=>p.cutFace));
    assert.ok(!cut.some(p=>p.overhead || p.level==="roof"));
  }
});

test("The photographed lobby openings, rear recess and service return stay in place", () => {
  const solid = (name, x, y, z) => parts.some(p => p.name === name && hasPoint(p, x, y, z));
  const lobby = "Lobby wall by WC, small room, stair and kitchen";
  for (const z of [6.4, 7.99, 9.72, 11, 12.24]) assert.ok(!solid(lobby, 8.375, 1.5, z), "blocked lobby opening");
  for (const z of [7.1, 8.9, 10.37, 11.65]) assert.ok(solid(lobby, 8.375, 1.5, z), "missing pier");
  assert.ok(solid(lobby, 8.375, 0.5, 12.24), "missing wall below serving hatch");
  assert.ok(!solid("Rear entry recess wall", 7.75, 1.5, 18.56), "blocked rear door");
  assert.ok(solid("Rear screened bedroom entrance door", 7.75, 1.5, 18.56), "missing rear door leaf");
  assert.ok(solid("Bedroom 3 service terrace return", 9.12, 4.6, 14.5), "missing terrace return");

  const neighbour = parts.filter(p => p.name === "Neighbour boundary wall");
  const villa = parts.filter(p => !["boundary", "site"].includes(p.level));
  const rightFace = Math.max(...villa.map(p => end(p, 0)));
  assert.ok(neighbour.every(p => end(p, 1) < levels.roof && near(p.p[0],rightFace)));
  const top = name => Math.max(...parts.filter(p => p.name === name).map(p => end(p, 1)));
  assert.ok(top("Roof parapet") < top("Front stone surround top"));
  assert.ok(top("Front stone surround top") < top("Projecting right front wall"));
  assert.ok(near(top("Front stone surround top"), top("Front stone roof return")));
  for (let i = 1; i < neighbour.length; i++) {
    assert.ok(near(end(neighbour[i - 1], 2), neighbour[i].p[2]), "neighbour wall segments must share an edge");
  }
});

test("The rear neighbour wall falls to the street and a ray above it reaches open sky", () => {
  require("../src/viewer/inspect.js");
  const wall = parts.find(p=>p.shape==="slope");
  const { flankTop, rearTop } = RajSee.dimensions.neighbourWall;
  for (const name of ["Front compound wall","Rear compound wall","First floor neighbour wall","Projecting right front wall"])
    assert.ok(near(end(parts.find(p=>p.name===name),0),wall.p[0]),name);
  const pick = RajSee.makePicker([{part:wall}]);
  for (const fraction of [.05,.5,.95]) {
    const z = wall.p[2]+fraction*wall.s[2], y = flankTop+(rearTop-flankTop)*fraction;
    assert.ok(near(pick([wall.p[0]+.05,10,z],[0,-1,0]).point[1],y));
    assert.ok(!pick([10,y+.01,z],[1,0,0]));
    assert.ok(pick([10,y-.01,z],[1,0,0]));
  }
});

test("Terrace 02 has joined masonry and a seat beneath a sky-open grille", () => {
  const floor = levels.first;
  const section = viewParts(parts, "first");
  const at = (name, x, y, z) => parts.some(p => p.name === name && hasPoint(p, x, y, z));
  const seat = parts.find(p => p.name === "Terrace 02 masonry seat");
  const cap = parts.find(p => p.name === "Terrace 02 seat cap");
  const face = parts.find(p => p.name === "Terrace 02 seat back wall");
  const piers = parts.filter(p => p.name === "Terrace 02 opening pier");
  assert.equal(piers.length, 2);
  assert.ok(near(end(piers[0], 2), face.p[2]) && near(end(face, 2), piers[1].p[2]), "parapet meets both piers");
  assert.ok(near(end(face, 0), seat.p[0]), "seat meets back wall");
  assert.ok(near(seat.p[1], floor) && near(end(seat, 1), cap.p[1]));
  assert.ok(section.includes(cap) && section.includes(face), "seat and back wall visible in the first-floor cut");
  assert.ok(at("Terrace 02 planter base", -0.23, floor + 0.59, 10.94));
  assert.ok(!parts.some(p => p.name.includes("planter") && hasPoint(p, -0.23, floor + 0.8, 10.94)),
    "planter trough open above its base");
  assert.ok(!parts.some(p => p.name.startsWith("Terrace 02") && hasPoint(p, 0, 5.04, 10.94)),
    "side opening remains above the low wall");
  assert.ok(!parts.some(p => p.deck && hasPoint(p, 1.9, levels.roof - 0.05, 10.9)),
    "small pergola remains sky-open");

  const [frontBeam, rearBeam] = parts.filter(p => p.name === "Terrace 02 pergola beam");
  const slats = parts.filter(p => p.name === "Terrace 02 pergola slat");
  assert.ok(slats.length > 1 && slats.every(p =>
    near(end(frontBeam, 2), p.p[2]) && near(end(p, 2), rearBeam.p[2])), "both ends of the grille bars meet the beams");
  assert.ok(at("Terrace 02 court end wall", 0.75, floor + 0.4, 10.19));
  const courtPost = parts.find(p => p.name === "Court pergola support");
  const guardRails = parts.filter(p => p.name === "Terrace 02 guard rail");
  const returnWall = parts.find(p => p.name === "Upper courtyard back wall" && hasPoint(p, 4.75, floor + 0.4, 10.19));
  assert.ok(guardRails.length > 1 && guardRails.every(p =>
    near(p.p[0], end(courtPost, 0)) && near(end(p, 0), returnWall.p[0])), "guard ends meet solid supports");
  assert.ok(!viewParts(parts, "roof").some(p => p.name === "Terrace 02 planter lintel"));
});

test("The lounge curb supports its railing and the service parapet leaves the spiral landing clear", () => {
  const byName = name => parts.find(p => p.name === name);
  const curbs = parts.filter(p => /^Lounge void .* curb$/.test(p.name));
  const posts = parts.filter(p => /^Lounge guard .* post$/.test(p.name));
  assert.equal(curbs.length, 2);
  assert.ok(posts.length > 0 && posts.every(p => {
    const [x, , z] = solids.center(p);
    return curbs.some(curb => near(p.p[1], end(curb, 1)) && hasPoint(curb, x, p.p[1], z));
  }), "every post sits on the two joined curbs");
  const landing = byName("Rear stair landing");
  const guards = parts.filter(p => /^Service terrace .*parapet$|^Service terrace outer stair return$/.test(p.name));
  assert.equal(guards.length, 3);
  const clearSpace = { ...landing, p: [landing.p[0], levels.first, landing.p[2]], s: [landing.s[0], 1, landing.s[2]] };
  assert.ok(guards.every(p => !overlaps(clearSpace, p)));
  assert.ok(near(end(byName("Service terrace rear parapet"), 0), landing.p[0]));
  assert.ok(near(end(landing, 0), byName("Service terrace outer stair return").p[0]));
});

test("Finish studies override known surfaces and leave the base palette and geometry alone", () => {
  for (const [id, choice] of Object.entries(finishes.choices)) {
    const study = finishes.palette(id);
    assert.deepEqual(Object.keys(study), Object.keys(colors));
    for (const color of Object.values(study)) assert.match(color, /^#[0-9a-f]{6}$/i);
    for (const [material, color] of Object.entries(choice.colors ?? {})) {
      assert.equal(study[material], color);
    }
  }
  const photo = finishes.palette("photo");
  assert.notEqual(photo["front-door"], colors["front-door"]);
  assert.equal(photo.door, colors.door);
  photo.wall = "#ffffff";
  assert.deepEqual(finishes.palette(), colors);
  assert.ok(!Object.hasOwn(model, "colors"));
});

test("Glazing clears the villa's walls, decks, doors and projecting trim", () => {
  const panes = parts.filter(p => finishes.isGlass(p.material));
  const solidBoxes = parts.filter(p => !p.yaw && !p.tilt && !p.shape && p.material !== "frame");
  for (const pane of panes) for (const solid of solidBoxes) {
    if (pane !== solid) assert.ok(!overlaps(pane, solid), pane.name + " intersects " + solid.name);
  }
  const trim = parts.filter(p => /canopy|window sill|window return|surround|accent (sill|frame)|drip hood/i.test(p.name));
  for (const frame of parts.filter(p => p.material === "frame")) for (const edge of trim) {
    assert.ok(!overlaps(frame, edge), frame.name + " intersects " + edge.name);
  }
});

test("Exterior window heads fit below their hoods, including when the hood is in front of the pane", () => {
  const byName = name => parts.find(p => p.name === name);
  const rearHoods = parts.filter(p => p.name === "Rear side window canopy").sort((a,b) => a.p[1]-b.p[1]);
  for (const [pattern, hood, horizontal] of [
    [/^Upper front right window/, byName("Upper front accent canopy"), 0],
    [/^Master side ribbon window/, byName("Master side red window canopy"), 2],
    [/^Rear bathroom light/, rearHoods[0], 2],
    [/^Upper rear bathroom light/, rearHoods[1], 2],
    [/^Servant terrace window/, byName("Upper rear window drip hood"), 2],
  ]) {
    const opening = parts.filter(p => pattern.test(p.name));
    assert.ok(hood && opening.length);
    for (const p of opening) {
      assert.ok(end(p,1) <= hood.p[1] + 1e-5, p.name + " rises above the hood underside");
      assert.ok(p.p[horizontal] >= hood.p[horizontal] && end(p,horizontal) <= end(hood,horizontal), p.name + " exceeds hood span");
    }
  }
  const sill = byName("Upper front accent sill"), jamb = byName("Upper front accent frame left");
  assert.ok(near(end(sill,1), jamb.p[1]) && near(end(jamb,1), byName("Upper front accent canopy").p[1]));
  const fin = byName("Projecting right front wall"), canopy = byName("Upper front accent canopy");
  for (const trim of [sill, canopy]) {
    assert.ok(near(end(trim,0), fin.p[0]) && near(end(trim,2), end(fin,2)));
    assert.ok(fin.p[2] < trim.p[2], "red end face stands proud of the surround");
  }
  const jambs = parts.filter(p => p.name === "Upper front right window frame");
  assert.ok(near(Math.max(...jambs.map(p => end(p,0))), fin.p[0]));
  assert.ok(parts.filter(p => p !== fin).every(p => !overlaps(p,fin)), "no solids penetrate the projecting wall");
  for (const view of ["ground","first","roof"]) {
    assert.ok(viewParts(parts,view).some(p => p.name === fin.name && p.frontPaint === "red"));
  }
  assert.ok(parts.filter(p => /^Upper front right window/.test(p.name)).every(p => p.p[1] >= end(sill,1)-1e-5));
});

test("The master side bay has three rows of staggered lights and a glazed corner return", () => {
  const glass = parts.filter(p => p.name === "Master side ribbon window glass");
  const returns = parts.filter(p => p.name === "Master bay return glass");
  assert.equal(glass.length,7);
  assert.equal(returns.length,3);
  // From the bedroom the framed lights are at the rear, centre and rear respectively.
  for (const [y,count,framedZ] of [[4.03,2,4.7],[4.56,3,4.0],[5.07,2,4.7]]) {
    const row = glass.filter(p => p.p[1] < y && end(p,1) > y).sort((a,b) => a.p[2]-b.p[2]);
    assert.equal(row.length,count);
    assert.ok(framedZ > row[1].p[2] && framedZ < end(row[1],2));
    assert.ok(row[1].p[1] > row[0].p[1], "sash around the openable light");
    const turn = returns.find(p => p.p[1] < y && end(p,1) > y);
    assert.ok(turn && turn.s[0] > turn.s[2] && turn.p[0] >= end(row[0],0));
    assert.ok(row.every(p => end(p,0) < 1.175), "bay projects beyond the main wall");
    assert.ok(!parts.some(p => p.material === "wall" && hasPoint(p,1.25,y,4)), "bay open to the room");
  }
  const sill = parts.find(p => p.name === "Master bay interior sill");
  assert.ok(sill && sill.p[0] <= glass[0].p[0] && end(sill,0) > 1.325);
});

test("Photographed interior openings and the sink stay clear", () => {
  const at = (name,x,y,z) => parts.some(p => p.name === name && hasPoint(p,x,y,z));
  assert.equal(parts.filter(p => p.name === "Upper courtyard small window mullion").length,3);
  assert.equal(parts.filter(p => p.name === "Upper courtyard small window rail").length,3);
  assert.ok(at("Master balcony casement divider",5.21,4.5,1.125));
  for (const y of [3.63,5.46]) assert.ok(!parts.some(p => p.material === "frame" && hasPoint(p,5.21,y,1.125)));
  assert.ok(at("Master bedroom floor",4,3.26,3) && !at("Master bedroom floor",7,3.26,8));
  assert.ok(at("Guest WC lobby door",8.375,1.4,6.4) && at("Small room lobby door",8.375,1.4,7.9));
  assert.ok(at("Open kitchen lobby door",8.85,1.4,10.59) && !at("Open kitchen lobby door",8.40,1.4,11.0));
  assert.ok(at("Kitchen sink bowl bottom",11.4,.68,14.7));
  for (const y of [.72,.81,.85,.86]) assert.ok(!parts.some(p => hasPoint(p,11.4,y,14.7)), "sink filled at "+y);
});

test("Missing front tiles leave a continuous lintel and front boundary", () => {
  assert.ok(!parts.some(p => /relief|unfinished brickwork/i.test(p.name)));
  const bedroom = {p:[1.325,levels.first,1.20], s:[7.12,3.00,4.095]};
  assert.ok(parts.filter(p => p.name.startsWith("Front stone")).every(p => !overlaps(bedroom,p)), "front stone visible inside master bedroom");
  const front = parts.filter(p => p.name === "Front compound wall");
  assert.equal(front.length,1);
  for (const y of [0,.45,1.18]) assert.ok(hasPoint(front[0],8,y,-5.04));
  assert.ok(parts.some(p => p.name === "Front stone surround top" && hasPoint(p,6.55,6.1,.75)));
  assert.ok(!parts.some(p => hasPoint(p,6.55,6.1,.64)), "Face ahead of the lintel must be clear");
});

test("The photo reference covers the original files, evidence links and every built solid", () => {
  const { createHash } = require("node:crypto");
  const { reference, geometryIndex } = require("../tools/model-reference.cjs");
  const { photos, plan, dimensions } = reference;
  const folder = path.resolve(__dirname, "..", reference.sourceFolder);
  assert.deepEqual(fs.readdirSync(folder).sort(), [...Object.keys(photos), plan.file].sort());
  const digest = name => createHash("sha256").update(fs.readFileSync(path.join(folder, name))).digest("hex");
  assert.equal(digest(plan.file), plan.sha256);
  assert.equal(photos[plan.image].kind, "drawing");
  for (const [name, photo] of Object.entries(photos)) {
    assert.equal(digest(name), photo.file.sha256, name);
    assert.ok(photo.area, name);
    for (const [group, evidence] of Object.entries(photo.dimensionEvidence || {})) {
      assert.ok(photo.dimensionRefs.includes(group) && evidence.trim(), name + ": " + group);
    }
    const gps = photo.file.exif?.gps;
    if (gps) {
      assert.equal(typeof gps.hasCoordinates, "boolean", name);
      assert.ok(Object.keys(gps).every(k => k === "hasCoordinates" || k === "method"), name);
    }
    if (photo.derivedFrom) assert.equal(photos[photo.derivedFrom].kind, "site photo", name);
    assert.ok(photo.visible && photo.interpretedView && photo.assumptionsAndLimits, name);
    for (const key of photo.dimensionRefs) assert.ok(key === "plan" || key in dimensions, name + ": " + key);
    if (photo.kind === "concept") assert.deepEqual(photo.dimensionRefs, []);
    for (const alias of photo.identicalFiles || []) assert.equal(photo.file.sha256, photos[alias].file.sha256);
  }
  for (const [key, group] of Object.entries(dimensions)) {
    assert.ok(group.basis && group.definition && Object.values(group.values).every(Number.isFinite), key);
    assert.ok(group.referenceViews?.length || group.evidenceLimit, key + " needs a source or an explicit limit");
    for (const name of group.referenceViews || []) {
      assert.equal(photos[name].kind, "site photo");
      assert.ok(photos[name].dimensionRefs.includes(key), name + ": " + key);
    }
  }
  assert.deepEqual(geometryIndex(parts, solids), require("../docs/geometry-index.json"), "regenerate with node tools/export-model.cjs");
});

test("Changing reference values moves the corresponding floor, bay and kitchen geometry", () => {
  const dimensions = structuredClone(RajSee.dimensions);
  dimensions.levels.first += 0.20;
  dimensions.levels.roof += 0.20;
  dimensions.masterBay.sillAboveFirst += 0.05;
  dimensions.kitchen.worktopHeight += 0.04;
  const context = vm.createContext({ RajSee: { dimensions } });
  for (const name of ["data", "build", "ground", "first", "exterior", "villa"]) {
    vm.runInContext(fs.readFileSync(path.resolve(__dirname, "../src/model", name + ".js"), "utf8"), context);
  }
  const revised = context.RajSee.model.parts;
  function offset(name, delta) {
    const a = parts.find(p => p.name === name), b = revised.find(p => p.name === name);
    assert.ok(near(b.p[1] - a.p[1], delta), name);
  }
  offset("Master bay interior sill", 0.25);
  offset("Master side red window canopy", 0.25);
  offset("Master balcony access glazing", 0.20);
  offset("Water tank lid", 0.20);
  offset("Kitchen tap stem", 0.04);
  offset("Drawing soffit", 0);
});

test("Photographed door clearances, sidelight rails and rear vents survive reconstruction", () => {
  const part = name => parts.find(p => p.name === name);
  const partition = part("Servant room south wall");
  const bathWall = parts.filter(p => p.name === "First bathroom inner partition");
  const doorClearance = { p: [4.85, levels.first, 14.97], s: [0.05, 2.15, 0.825] };
  assert.ok([partition, ...bathWall].every(p => !overlaps(p, doorClearance)));
  assert.ok(end(doorClearance, 2) <= partition.p[2] + 1e-6);
  const hood = part("Rear entry recess hood"), recess = part("Rear entry recess wall");
  assert.ok(hood.p[2] >= end(recess, 2) - 1e-6);

  const sidelight = part("Existing right sidelight"), rail = part("Existing right sidelight rail");
  assert.ok(near(rail.p[0], sidelight.p[0]) && near(end(rail, 0), end(sidelight, 0)));
  assert.ok(rail.p[1] > 0 && end(rail, 1) < end(sidelight, 1));
  const dividers = parts.filter(p => /rear bathroom light [12] upper divider/i.test(p.name));
  assert.equal(dividers.length, 4);
  for (const divider of dividers) {
    const name = divider.name.replace(" upper divider", "");
    const glass = part(name + " glass");
    assert.equal(glass.material, "frosted");
    assert.ok(divider.p[1] > glass.p[1] + glass.s[1] / 2);
    const midZ = solids.center(divider)[2], lowY = glass.p[1] + glass.s[1] / 3;
    assert.ok(!parts.some(p => p.name.startsWith(name) && p.material === "frame" && hasPoint(p, 2.025, lowY, midZ)));
  }
});

test("Balcony border wraps the deck and supports the posts all the way to the wall", () => {
  const group = name => parts.filter(p => p.name === "Front balcony " + name);
  const [front] = group("fascia"), [side] = group("fascia return");
  assert.ok(near(end(front,2),side.p[2]) && near(front.p[1],side.p[1]));
  assert.ok(near(end(side,0),group("slab")[0].p[0]));
  const deck = group("slab"), soffits = group("soffit");
  for (const p of soffits) {
    assert.ok(near(p.p[1],front.p[1]) && near(end(p,1),deck[0].p[1]));
    assert.ok(!parts.some(q => q.level==="ground" && q.material==="wall" && overlaps(p,q)));
  }
  for (const post of [...group("railing post"), ...group("side post")]) {
    const [x,,z] = solids.center(post);
    assert.ok([front,side,...group("side curb")].some(p=>near(end(p,1),post.p[1]) && hasPoint(p,x,post.p[1],z)));
  }
  for (const [sideName,wall] of [["left","master"],["right","bathroom"]]) {
    const walls = parts.filter(p=>p.name==="First floor front "+wall+" wall");
    const rails = group(sideName+" return rail");
    assert.equal(rails.length,6);
    for (const rail of rails) {
      const [x,y] = solids.center(rail);
      assert.ok(walls.some(p=>hasPoint(p,x,y,end(rail,2))));
    }
  }
});

test("Top spiral tread contacts the landing and the guard stays along its left edge", () => {
  const last = name => parts.findLast(p=>p.name==="Rear spiral "+name);
  const landing = parts.find(p=>p.name==="Rear stair landing"), tread = last("tread"), post = last("railing post");
  assert.ok(near(end(tread,1),end(landing,1)));
  const centre = solids.center(tread);
  const corners = [-1,1].map(z=>solids.rotate(tread.s[0]/2,0,z*tread.s[2]/2,tread.yaw,0).map((v,i)=>v+centre[i]));
  assert.ok(corners.some(([x,,z])=>x>=landing.p[0] && x<=end(landing,0) && z<=end(landing,2)));
  assert.ok(end(post,0) < landing.p[0] + landing.s[0]/3);
});

test("The balcony handrail turns beyond the post pairs and the drain clears the fascia", () => {
  const named = name => parts.filter(p => p.name === name);
  const posts = named("Front balcony railing post"), rails = named("Front balcony railing");
  const [fascia] = named("Front balcony fascia"), [pipe] = named("Balcony drain outlet");
  assert.equal(posts.length,14);
  assert.equal(named("Front balcony side post").length,6);
  assert.equal(rails.length,6);
  const cap = rails.at(-1);
  for (const post of posts) {
    assert.ok(post.p[0]>cap.p[0] && end(post,0)<end(cap,0));
    assert.ok(near(post.p[1],end(fascia,1)) && near(end(post,1),cap.p[1]));
  }
  const back = pipe.p[2] + pipe.s[2]/2 + pipe.s[1]/2;
  assert.ok(near(back,fascia.p[2]) && pipe.p[0]>7.9);
});

test("Master balcony windows each have continuous low and high lights and two inset sashes", () => {
  const frames = parts.filter(p => /Master (balcony|front window)/.test(p.name) && p.material==="frame");
  for (const bay of ["Master front window group","Master balcony access"]) {
    const panes = parts.filter(p=>p.name===bay+" glazing").sort((a,b)=>a.p[1]-b.p[1]);
    assert.equal(panes.length,4);
    const [low,left,right,top] = panes;
    assert.ok(near(low.s[0],top.s[0]) && near(left.p[1],right.p[1]) && left.s[0]<low.s[0]/2);
    for (const pane of panes) assert.ok(frames.every(frame=>!overlaps(frame,pane)),bay);
  }
});

test("Master rear wall faces align and the extractor is centered inside the vent", () => {
  const find = name => parts.find(p=>p.name===name);
  assert.ok(near(find("Master wall toward court").p[2],find("Master bedroom inner wall").p[2]));
  const panel = find("Upper front vent panel"), centre = solids.center(panel);
  for (const name of ["rim","hub"]) {
    const part = find("Upper front extractor "+name), point = solids.center(part);
    for(const i of [0,1]) assert.ok(near(centre[i],point[i]) && part.s[0]<panel.s[i]);
  }
});
