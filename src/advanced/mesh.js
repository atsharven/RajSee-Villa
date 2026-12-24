// Indexed positions, normals, material ID, and lightmap UV per vertex.
RajSee.adv.mesh = (() => {
  const { shapes, center, rotate } = RajSee.solids;
  const stride = 9;
  const rotated = (v, part) => rotate(...v, part.yaw || 0, part.tilt || 0);
  const transform = (part, origin, unit) => rotated(unit.map((x, i) => x * part.s[i]), part).map((x, i) => x + origin[i]);

  function facesFor(part, index) {
    if (part.noBake || part.shape === "cylinder" || RajSee.finishes.isGlass(part.material)) return [];
    const origin = center(part);
    return Array.from({ length: 6 }, (_, face) => {
      const axis = face >> 1, d = face % 2 ? -1 : 1, u = (axis + 1) % 3, v = (axis + 2) % 3;
      const local = [0, 0, 0], normal = [0, 0, 0], tangent = [0, 0, 0], bitangent = [0, 0, 0];
      local[axis] = d / 2; local[u] = local[v] = -0.5;
      normal[axis] = d; tangent[u] = part.s[u]; bitangent[v] = part.s[v];
      if (part.shape === "slope" && face === 2) {
        tangent[1] = -RajSee.solids.drop * part.s[1];
        normal[2] = -tangent[1]/part.s[2];
        const length = Math.hypot(1, normal[2]);
        normal[1] /= length;
        normal[2] /= length;
      }
      return {
        part: index, u, v, size: [part.s[u], part.s[v]], normal: rotated(normal, part),
        origin: transform(part, origin, local), tangent: rotated(tangent, part), bitangent: rotated(bitangent, part),
      };
    });
  }

  function layout(parts) {
    const byPart = parts.map(facesFor), faces = byPart.flat();
    for (const face of faces) {
      const level = parts[face.part].level;
      const spacing = level === "ground" || level === "first" ? .13 : .20;
      [face.w, face.h] = face.size.map(length => Math.min(96, Math.max(1, Math.ceil(length / spacing))));
    }
    const sorted = [...faces].sort((a, b) => b.h - a.h);
    for (let width = 256; width <= 2048; width *= 2) {
      let x = 2, y = 0, row = 0;
      for (const face of sorted) {
        if (x + face.w + 2 > width) { x = 0; y += row; row = 0; }
        face.x = x + 1; face.y = y + 1;
        x += face.w + 2;
        row = Math.max(row, face.h + 2);
      }
      const height = Math.max(1, y + row);
      if (height <= width) {
        let checksum = 2166136261;
        // Hidden and rotated parts can change occlusion even when the atlas rectangles still fit.
        for (const part of parts) {
          for (const value of [...part.p, ...part.s, part.yaw || 0, part.tilt || 0]) {
            checksum = Math.imul(checksum ^ Math.round(value * 1e6), 16777619);
          }
          for (const letter of [part.level, part.material, part.shape, +!!part.noBake].join("/")) {
            checksum = Math.imul(checksum ^ letter.charCodeAt(0), 16777619);
          }
        }
        for (const {part, x, y, w, h} of faces) {
          for (const value of [part, x, y, w, h]) checksum = Math.imul(checksum ^ value, 16777619);
        }
        return { byPart, faces, width, height, checksum: checksum >>> 0 };
      }
    }
    throw Error("Villa lightmap exceeds the atlas limit");
  }

  function build(parts, materials, atlas, { interior, paintRuns }, view = "villa", boundary = true, lawn = false) {
    const vertices = [], opaque = [], panes = [];
    let faceId = 0;
    const displayed = [];
    for (const [partIndex, original] of parts.entries()) {
      const faces = atlas.byPart[partIndex] ?? [], firstFace = faceId;
      faceId += faces.length;
      const part = !original.hiddenStudy && RajSee.viewPart(original, view, boundary);
      if (!part) continue;
      const paints = [];
      const shape = shapes[part.shape || "box"];
      const mid = center(part);
      const indices = [];
      // Negative U marks indoor objects without atlas faces. Cutaways keep uniform sky light.
      const fallbackU = view === "villa" && part.indoor ? -1 : (part.studyFurniture ? -.5 : .5) / atlas.width;
      function vertex(i, unit, face, paint) {
        const uv = face && view === "villa" ? [
          (face.x + (unit[face.u] + .5) * face.w) / atlas.width,
          (face.y + (unit[face.v] + .5) * face.h) / atlas.height,
        ] : [fallbackU, .5 / atlas.height];
        vertices.push(...transform(part, mid, unit), ...(face?.normal ?? rotated(shape.normals.slice(i,i+3), part)), Math.max(0, materials.indexOf(paint)), ...uv);
      }
      if (part.shape === "cylinder") {
        const base = vertices.length / stride;
        for (let i=0; i<shape.positions.length; i+=3) vertex(i,shape.positions.slice(i,i+3),null,part.material);
        indices.push(...shape.indices.map(i => base+i));
      } else for (let side=0; side<6; side++) {
        const face = faces[side], id = firstFace + side;
        const runs = face && paintRuns[id];
        const exterior = RajSee.solids.faceMaterial(part, side);
        let paint = exterior;
        if (lawn && part.name === "Garden soil" && face?.normal[1] > .99) paint = "grass";
        else if (part.deck && face?.normal[1] < -.99) paint = "ceiling";
        else if (part.deck && ["floor","master-floor","roof","terrace"].includes(paint) && face && Math.abs(face.normal[1]) < .01) paint = "wall";
        else if (face && interior[id]) paint = "interior";

        function quad(material, axis, low, high) {
          const base = vertices.length / stride;
          for (let i = side*12; i < (side+1)*12; i+=3) {
            const unit = shape.positions.slice(i,i+3);
            if (axis !== undefined) unit[axis] = unit[axis] < 0 ? low : high;
            vertex(i, unit, face, material);
          }
          indices.push(base,base+1,base+2, base,base+2,base+3);
        }
        if (!runs) {
          paints.push(paint);
          quad(paint);
          continue;
        }
        const axis = face.u === 1 ? face.v : face.u;
        const unit = edge => (edge-part.p[axis])/part.s[axis] - .5;
        const material = inside => inside ? "interior" : exterior;
        for (const [i,[start,inside]] of runs.entries()) {
          quad(material(inside), axis, unit(start), i+1 < runs.length ? unit(runs[i+1][0]) : .5);
        }
        paints.push(point => material(runs.findLast(([start]) => point[axis] >= start)?.[1] ?? runs[0][1]));
      }
      if (RajSee.finishes.isGlass(part.material) || part.material === "mesh-screen") panes.push({ part, mid, indices });
      else opaque.push(...indices);
      displayed.push({ part: paints[2] === "grass" ? { ...part, name: "Garden grass" } : part, paints });
    }
    return { vertices: new Float32Array(vertices), opaque: new Uint32Array(opaque), panes, displayed };
  }

  return { layout, build, stride };
})();
