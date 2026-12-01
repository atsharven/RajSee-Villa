// Indexed positions, normals, material ID, and lightmap UV per vertex.
RajSee.adv.mesh = (() => {
  const { shapes, center, rotate } = RajSee.solids;
  const stride = 9;
  const rotated = (v, part) => rotate(...v, part.yaw || 0, part.tilt || 0);
  const transform = (part, origin, unit) => rotated(unit.map((x, i) => x * part.s[i]), part).map((x, i) => x + origin[i]);

  function facesFor(part, index) {
    if (part.noBake || part.shape || part.material === "glass") return [];
    const origin = center(part);
    return Array.from({ length: 6 }, (_, face) => {
      const axis = face >> 1, d = face % 2 ? -1 : 1, u = (axis + 1) % 3, v = (axis + 2) % 3;
      const local = [0, 0, 0], normal = [0, 0, 0], tangent = [0, 0, 0], bitangent = [0, 0, 0];
      local[axis] = d / 2; local[u] = local[v] = -0.5;
      normal[axis] = d; tangent[u] = part.s[u]; bitangent[v] = part.s[v];
      return {
        part: index, u, v, size: [part.s[u], part.s[v]], normal: rotated(normal, part),
        origin: transform(part, origin, local), tangent: rotated(tangent, part), bitangent: rotated(bitangent, part),
      };
    });
  }

  function layout(parts) {
    const byPart = parts.map(facesFor), faces = byPart.flat();
    for (const face of faces) {
      [face.w, face.h] = face.size.map(length => Math.min(96, Math.max(1, Math.ceil(length / 0.20))));
    }
    const sorted = [...faces].sort((a, b) => b.h - a.h);
    for (let size = 256; size <= 2048; size *= 2) {
      let x = 2, y = 0, row = 0;
      for (const face of sorted) {
        if (x + face.w + 2 > size) { x = 0; y += row; row = 0; }
        face.x = x + 1; face.y = y + 1;
        x += face.w + 2;
        row = Math.max(row, face.h + 2);
      }
      if (y + row <= size) return { byPart, faces, size };
    }
    throw Error("Villa lightmap exceeds the atlas limit");
  }

  function build(parts, materials, atlas, interior, view = "villa", boundary = true) {
    const vertices = [], opaque = [], panes = [];
    let faceId = 0;
    const displayed = [];
    for (const [partIndex, original] of parts.entries()) {
      const faces = atlas.byPart[partIndex], firstFace = faceId;
      faceId += faces.length;
      const [part] = RajSee.viewParts([original], view, boundary);
      if (!part) continue;
      const paints = [];
      const base = vertices.length / stride;
      const shape = shapes[part.shape || "box"];
      const mid = center(part);
      for (let i = 0; i < shape.positions.length; i += 3) {
        const unit = shape.positions.slice(i, i + 3);
        const faceIndex = i / 12 | 0;
        const face = faces[faceIndex];
        const underside = part.deck && face?.normal[1] < -.99;
        let paint = part.material;
        if (underside) paint = "ceiling";
        else if (part.deck && ["floor","roof","terrace"].includes(paint) && face && Math.abs(face.normal[1]) < .01) paint = "wall";
        else if (face && interior[firstFace + faceIndex]) paint = "interior";
        if (i % 12 === 0) paints.push(paint);
        // An open section receives sky light where the original bake saw a ceiling.
        const uv = face && view === "villa" ? [
          (face.x + (unit[face.u] + 0.5) * face.w) / atlas.size,
          (face.y + (unit[face.v] + 0.5) * face.h) / atlas.size,
        ] : [0.5 / atlas.size, 0.5 / atlas.size];
        vertices.push(...transform(part, mid, unit), ...rotated(shape.normals.slice(i, i + 3), part), materials.indexOf(paint), ...uv);
      }
      const indices = shape.indices.map(index => base + index);
      if (part.material === "glass") panes.push({ mid, indices });
      else opaque.push(...indices);
      displayed.push({ part, paints });
    }
    return { vertices: new Float32Array(vertices), opaque: new Uint32Array(opaque), panes, displayed };
  }

  return { layout, build, stride };
})();
