// Node's standard library is sufficient. Each named part stays editable in a 3D application.
const fs = require("node:fs");
const path = require("node:path");
const { dimensions, writeReference } = require("./model-reference.cjs");
globalThis.RajSee = { dimensions };
require("../src/model/data.js");
require("../src/model/build.js");
require("../src/model/ground.js");
require("../src/model/first.js");
require("../src/model/exterior.js");
require("../src/model/villa.js");
require("../src/model/finishes.js");
require("../src/model/solids.js");
const { model, solids, finishes } = RajSee;

function exportModel(villa) {
  const chunks = [], bufferViews = [], accessors = [], meshes = [], nodes = [];
  let offset = 0;
  function data(array, type, target, extra = {}) {
    const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
    const bufferView = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target });
    const padding = (4 - bytes.length % 4) % 4;
    chunks.push(bytes, Buffer.alloc(padding));
    offset += bytes.length + padding;
    const componentType = array instanceof Float32Array ? 5126 : 5123;
    accessors.push({ bufferView, componentType, count: array.length / (type === "VEC3" ? 3 : 1), type, ...extra });
    return accessors.length - 1;
  }
  const geometry = {};
  for (const [name, shape] of Object.entries(solids.shapes)) {
    geometry[name] = {
      attributes: {
        POSITION: data(Float32Array.from(shape.positions), "VEC3", 34962, { min: [-0.5,-0.5,-0.5], max: [0.5,0.5,0.5] }),
        NORMAL: data(Float32Array.from(shape.normals), "VEC3", 34962)
      },
      indices: data(Uint16Array.from(shape.indices), "SCALAR", 34963)
    };
  }
  // Split the unit box at its last face so the painted wall exports as one solid.
  const boxIndices = solids.shapes.box.indices;
  const bodyIndices = data(Uint16Array.from(boxIndices.slice(0,-6)), "SCALAR", 34963);
  const frontIndices = data(Uint16Array.from(boxIndices.slice(-6)), "SCALAR", 34963);
  const palette = finishes.palette();
  const colors = Object.keys(palette);
  const round = values => values.map(value => Number(value.toFixed(7)));
  const materials = colors.map(name => {
    const linear = finishes.linearRgb(palette[name]);
    return { name, pbrMetallicRoughness: { baseColorFactor: [...round(linear),1], metallicFactor: 0, roughnessFactor: 0.92 } };
  });
  const roots = new Map(), meshIndex = new Map();
  for (const part of villa.parts) {
    if (!roots.has(part.level)) {
      roots.set(part.level, nodes.length);
      nodes.push({ name: part.level, children: [] });
    }
    const shape = part.shape || "box", key = [shape, part.material, part.frontPaint].filter(Boolean).join("/");
    if (!meshIndex.has(key)) {
      meshIndex.set(key, meshes.length);
      const body = { ...geometry[shape], material: colors.indexOf(part.material) };
      const primitives = part.frontPaint ? [
        { ...body, indices: bodyIndices },
        { ...body, indices: frontIndices, material: colors.indexOf(part.frontPaint) }
      ] : [body];
      meshes.push({ name: key, primitives });
    }
    const node = { name: part.name, mesh: meshIndex.get(key), translation: round(solids.center(part)), scale: round(part.s) };
    if (part.yaw || part.tilt) node.rotation = round(solids.rotation(part));
    nodes[roots.get(part.level)].children.push(nodes.length);
    nodes.push(node);
  }
  const binary = Buffer.concat(chunks);
  const document = {
    asset: { version: "2.0", generator: "RajSee Villa" }, scene: 0,
    scenes: [{ name: "Ansal A-60 / existing villa", nodes: [...roots.values()] }],
    nodes, meshes, materials, accessors, bufferViews, buffers: [{ byteLength: binary.length }]
  };
  const json = Buffer.from(JSON.stringify(document));
  const jsonLength = Math.ceil(json.length/4)*4;
  const total = 12 + 8 + jsonLength + 8 + binary.length;
  const header = Buffer.alloc(20), binHeader = Buffer.alloc(8);
  header.write("glTF"); header.writeUInt32LE(2,4); header.writeUInt32LE(total,8);
  header.writeUInt32LE(jsonLength,12); header.write("JSON",16);
  binHeader.writeUInt32LE(binary.length); binHeader.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([header,json,Buffer.alloc(jsonLength-json.length,0x20),binHeader,binary]);
}
// Draw the same proposed solids in front elevation. Coordinates below are gross inches.
function entrySheet() {
  require("../src/studies/variants.js");
  const { width, height, sill, door, pier, slider } = RajSee.studies.opening;
  const window = width-door-pier, extra = window-slider;
  const palette = finishes.palette("ajmer");
  function elevation(variant, x, y, label) {
    const parts = RajSee.studies.parts(model.parts,variant).slice(model.parts.length)
      .filter(p => p.name.startsWith("Hall ")).sort((a,b) => b.p[2]-a.p[2]);
    const inch = metres => +((metres / .0254).toFixed(3));
    return `<g transform="translate(${x} ${y})"><text y="-12" font-size="18">${label}</text>
      <g transform="scale(2.8)">${parts.map(({p,s,material}) =>
        `<rect x="${inch(p[0]-1.79)}" y="${inch(height*.0254-p[1]-s[1])}" width="${inch(s[0])}" height="${inch(s[1])}" fill="${palette[material]}"/>`).join("")}
      <path d="M-2 0h-6v${height}h6 M-8 ${height-sill}h6 M0 ${height}h${width}" stroke="#314d51" stroke-width=".55" fill="none"/>
      <g font-size="5" text-anchor="end"><text x="-10" y="41">${height-sill}″</text><text x="-10" y="92">${sill}″</text></g></g></g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 800" font-family="Segoe UI, sans-serif" fill="#1d333c">
  <rect width="1120" height="800" fill="#f6f3ea"/>
  <text x="32" y="39" font-size="25">RajSee Villa · Entrance studies / 162″ × 102″ gross</text>
  ${elevation("side",72,96,"A   ·   "+extra+"″ fixed + "+slider+"″ slider")}
  ${elevation("infill",616,96,"B   ·   "+extra+"″ infill + "+slider+"″ slider")}
  ${elevation("wide",72,448,"C   ·   "+window+"″ sliding window zone")}
  <g transform="translate(580 475)" font-size="19">
  <text font-size="24">Common dimensions</text>
  <text y="48">${pier}″ granite pier + ${door}″ door frame</text>
  <text y="85">${sill}″ base + ${height-sill}″ frame including vent</text>
  <text y="122">Two glass sliders + independent mesh track</text>
  <text y="159">White uPVC · horizontal dark iron bars</text>
  <text y="196">Coffee brown granite · walnut door</text>
  </g><text x="32" y="777" font-size="17">Proposals only. Verify the opening, stone, fitting gaps and supports before ordering.</text></svg>\n`;
}

if (require.main === module) {
  const dest = path.join(__dirname,"../assets/rajsee-villa.glb");
  const file = exportModel(model);
  fs.writeFileSync(dest,file);
  writeReference(model.parts, solids);
  fs.writeFileSync(path.join(__dirname,"../docs/window-renovation-study.svg"),entrySheet());
  console.log(model.parts.length + " parts, " + file.length + " bytes");
}
module.exports = { exportModel };
