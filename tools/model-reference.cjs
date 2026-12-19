// The offline page loads only the dimension values. Node also reads the evidence and indexes the built solids.
const fs = require("node:fs");
const path = require("node:path");
const source = path.join(__dirname, "../docs/photo-reference.json");
const reference = JSON.parse(fs.readFileSync(source, "utf8"));
const dimensions = Object.fromEntries(Object.entries(reference.dimensions).map(([key, group]) => [key, group.values]));

function geometryIndex(parts, solids) {
  const index = {};
  for (const part of parts) {
    const centre = solids.center(part), vertices = solids.shapes[part.shape || "box"].positions;
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < vertices.length; i += 3) {
      const local = part.s.map((size, axis) => size * vertices[i + axis]);
      const rotated = solids.rotate(...local, part.yaw || 0, part.tilt || 0);
      for (let axis = 0; axis < 3; axis++) {
        const value = centre[axis] + rotated[axis];
        low[axis] = Math.min(low[axis], value);
        high[axis] = Math.max(high[axis], value);
      }
    }
    const level = index[part.level] ??= {};
    (level[part.name] ??= []).push([...low, ...high].map(n => Number(n.toFixed(6)) || 0));
  }
  return index;
}

function writeReference(parts, solids) {
  const evidence = Object.fromEntries(Object.entries(reference.dimensions).map(([key, group]) =>
    [key, [group.basis, ...(group.referenceViews ?? []).slice(0, 3)]]));
  const index = JSON.stringify(geometryIndex(parts, solids), null, 2).replace(/\[\s+(-?[\d.]+(?:,\s*-?[\d.]+)*)\s*\]/g,
    (_, bounds) => "[" + bounds.replace(/,\s*/g, ", ") + "]");
  fs.writeFileSync(path.join(__dirname, "../docs/geometry-index.json"), index + "\n");
  fs.writeFileSync(path.join(__dirname, "../src/model/dimensions.js"),
    "// Generated from docs/photo-reference.json by node tools/export-model.cjs.\n" +
    "globalThis.RajSee = { dimensions: " + JSON.stringify(dimensions, null, 2) + ", evidence: " + JSON.stringify(evidence, null, 2) + " };\n");
}

module.exports = { reference, dimensions, geometryIndex, writeReference };
