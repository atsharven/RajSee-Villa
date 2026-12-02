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
if (require.main === module) {
  const dest = path.join(__dirname,"../assets/rajsee-villa.glb");
  const file = exportModel(model);
  fs.writeFileSync(dest,file);
  writeReference(model.parts, solids);
  console.log(model.parts.length + " parts, " + file.length + " bytes");
}
module.exports = { exportModel };
