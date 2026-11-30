const test = require("node:test");
const assert = require("node:assert/strict");
const { gunzipSync } = require("node:zlib");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { fingerprint } = require("../tools/bake-light.cjs");
for (const name of ["sky", "surfaces", "light-data"]) require("../src/advanced/" + name + ".js");

const { sun, sky, scene, mesh, surfaces, lightmap } = RajSee.adv;
const parts = scene.parts();
const atlas = mesh.layout(parts);
const bytes = gunzipSync(Buffer.from(lightmap.encoded, "base64"));
const pixelBytes = atlas.size ** 2 * 4;
const flags = bytes.subarray(pixelBytes);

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

test("The lightmap matches current geometry and preserves separate paint and time-dependent bounce", () => {
  assert.equal(lightmap.source, fingerprint(), "Run node tools/bake-light.cjs to update daylight");
  assert.equal(atlas.size, lightmap.size);
  assert.equal(atlas.faces.length, lightmap.faces);
  assert.equal(bytes.length, pixelBytes + lightmap.faces);
  const covered = new Uint8Array(atlas.size ** 2);
  assert.equal(bytes[0], 255, "Shared full-sky texel");
  for (const { x, y, w, h } of atlas.faces) {
    assert.ok(x >= 1 && y >= 1 && x+w < atlas.size && y+h < atlas.size);
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
      const index = (y+j)*atlas.size + x+i;
      assert.ok(!covered[index]++);
    }
  }
  const isCourt = face => parts[face.part].name === "Courtyard back wall";
  const room = atlas.faces.findIndex(f => isCourt(f) && f.normal[0] === 1);
  const court = atlas.faces.findIndex(f => isCourt(f) && f.normal[0] === -1);
  const { x, y } = atlas.faces[room];
  const address = 4 * (y*atlas.size+x);
  assert.equal(flags[room],1);
  assert.equal(flags[court],0);
  assert.ok(bytes[address+3] > bytes[address+1], "Afternoon bounce reaches the shaded lounge wall");
});

test("Realistic meshes share the model and finish edits pack by material", () => {
  assert.deepEqual(parts.slice(0,RajSee.model.parts.length), RajSee.model.parts);
  const geometry = mesh.build(parts,surfaces.keys,atlas,flags);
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
  assert.match(palette.wall,/^#8ea0b6$/);
});

test("The planning page does not eagerly load realistic assets", () => {
  const html = readFileSync(path.join(__dirname, "../index.html"),"utf8");
  assert.doesNotMatch(html, /<script[^>]+src=["'][^"']*advanced\//);
});
