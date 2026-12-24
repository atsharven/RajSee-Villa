// Offline-only directional daylight bake. The browser only decodes the result.
RajSee.adv.bake = (() => {
  const CELL = 0.85;

  function occluders(parts) {
    const list = [];
    parts.forEach((p, index) => {
      if (RajSee.finishes.isGlass(p.material) || p.shape === "cylinder" || p.noBake || p.s.some(v => v < 0.012)) return;
      const c = RajSee.solids.center(p), yaw = p.yaw || 0, tilt = p.tilt || 0, hs = p.s.map(v => v / 2);
      let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let k = 0; k < 8; k++) {
        const r = RajSee.solids.rotate((k & 1 ? hs[0] : -hs[0]), (k & 2 ? hs[1] : -hs[1]), (k & 4 ? hs[2] : -hs[2]), yaw, tilt);
        for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], c[i] + r[i]); hi[i] = Math.max(hi[i], c[i] + r[i]); }
      }
      list.push({ index, c, hs, slope: p.shape === "slope" ? RajSee.solids.drop * hs[1]/hs[2] : 0, yaw, tilt, lo, hi, axis: !yaw && !tilt, cy: Math.cos(yaw), sy: Math.sin(yaw), ct: Math.cos(tilt), st: Math.sin(tilt) });
    });
    return list;
  }

  function makeGrid(list, lo, hi) {
    const dim = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / CELL) + 1), cells = new Map();
    const key = (x, y, z) => (x * dim[1] + y) * dim[2] + z;
    list.forEach((o, k) => {
      const a = [0, 1, 2].map(i => Math.max(0, Math.floor((o.lo[i] - lo[i]) / CELL))), b = [0, 1, 2].map(i => Math.min(dim[i] - 1, Math.floor((o.hi[i] - lo[i]) / CELL)));
      for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) {
        const id = key(x, y, z); if (!cells.has(id)) cells.set(id, []); cells.get(id).push(k);
      }
    });
    return { dim, cells, lo, key };
  }

  // nearest hit distance along (o + t d), t < maxT, or Infinity. skipPart ignores the face's own part.
  function trace(grid, list, stamp, rayId, o, d, maxT, skipPart, result) {
    const { dim, cells, lo, key } = grid;
    let cx = Math.floor((o[0] - lo[0]) / CELL), cy = Math.floor((o[1] - lo[1]) / CELL), cz = Math.floor((o[2] - lo[2]) / CELL);
    const step = d.map(v => v > 0 ? 1 : -1), tDelta = d.map(v => Math.abs(v) < 1e-9 ? Infinity : CELL / Math.abs(v));
    const cell = [cx, cy, cz];
    const tMax = [0, 1, 2].map(i => Math.abs(d[i]) < 1e-9 ? Infinity : ((cell[i] + (step[i] > 0 ? 1 : 0)) * CELL + lo[i] - o[i]) / d[i]);
    let best = Infinity, closest;
    for (let n = 0; n < 400; n++) {
      if (cx >= 0 && cy >= 0 && cz >= 0 && cx < dim[0] && cy < dim[1] && cz < dim[2]) {
        const bucket = cells.get(key(cx, cy, cz));
        if (bucket) for (const k of bucket) {
          if (stamp[k] === rayId || list[k].index === skipPart) continue;
          stamp[k] = rayId;
          const t = hitBox(list[k], o, d);
          if (t < best) { best = t; closest = list[k]; }
        }
      } else if (n > 0 && ((cx < 0 && step[0] < 0) || (cy < 0 && step[1] < 0) || (cz < 0 && step[2] < 0) || (cx >= dim[0] && step[0] > 0) || (cy >= dim[1] && step[1] > 0) || (cz >= dim[2] && step[2] > 0))) break;
      const tNext = Math.min(tMax[0], tMax[1], tMax[2]);
      if (best <= tNext || tNext > maxT) break;
      const ax = tMax[0] <= tMax[1] && tMax[0] <= tMax[2] ? 0 : tMax[1] <= tMax[2] ? 1 : 2;
      cell[ax] += step[ax]; tMax[ax] += tDelta[ax]; cx = cell[0]; cy = cell[1]; cz = cell[2];
    }
    if (result) result.box = best < maxT ? closest : null;
    return best < maxT ? best : Infinity;
  }

  function hitBox(b, o, d) {
    let ox = o[0] - b.c[0], oy = o[1] - b.c[1], oz = o[2] - b.c[2], dx = d[0], dy = d[1], dz = d[2];
    if (!b.axis) {                              // inverse of (tilt about Z, then yaw about Y)
      let x = ox * b.cy - oz * b.sy, z = ox * b.sy + oz * b.cy; ox = x; oz = z;
      x = dx * b.cy - dz * b.sy; z = dx * b.sy + dz * b.cy; dx = x; dz = z;
      x = ox * b.ct + oy * b.st; let y = -ox * b.st + oy * b.ct; ox = x; oy = y;
      x = dx * b.ct + dy * b.st; y = -dx * b.st + dy * b.ct; dx = x; dy = y;
    }
    let t0 = -Infinity, t1 = Infinity;
    const O = [ox, oy, oz], D = [dx, dy, dz];
    for (let i = 0; i < 3; i++) {
      if (Math.abs(D[i]) < 1e-9) { if (Math.abs(O[i]) > b.hs[i]) return Infinity; continue; }
      let a = (-b.hs[i] - O[i]) / D[i], c = (b.hs[i] - O[i]) / D[i];
      if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      if (t0 > t1) return Infinity;
    }
    if (b.slope) {
      const distance = b.hs[1] - oy - b.slope * (oz + b.hs[2]);
      const speed = dy + b.slope * dz;
      if (speed > 0) t1 = Math.min(t1, distance/speed);
      else if (speed < 0) t0 = Math.max(t0, distance/speed);
      else if (distance < 0) return Infinity;
      if (t0 > t1) return Infinity;
    }
    return t0 > 1e-4 ? t0 : (t1 > 1e-4 ? t1 : Infinity);
  }

  const { dot, add, mul, sub, cross, norm } = RajSee.adv.math;
  const pointAt = (face, u, v) => add(add(face.origin, mul(face.tangent, u)), mul(face.bitangent, v));
  const suns = RajSee.adv.sun.times.map(hour => RajSee.adv.sun.direction(hour));
  // Neutral reflectance keeps each finish editable without baking its RGB into the scene.
  const reflectance = 0.58;
  const sampleCount = 96;
  // Uniform upper-hemisphere probes for indirect skylight at the first surface hit.
  const skyProbes = Array.from({length: sampleCount}, (_, i) => {
    const up = (i + .5) / sampleCount, radius = Math.sqrt(1 - up*up);
    const angle = i * 2.399963229728653;
    return [radius * Math.cos(angle), up, radius * Math.sin(angle)];
  });
  const skyFloor = 0.018;

  // Flood the air outside a horizontal slice through both doors and windows.
  // A covered porch stays exterior, and a double-height room stays interior.
  function outsideAt(parts, level, height) {
    const shell = parts.filter(p => p.level === level && (["wall","interior","door","front-door","frame"].includes(p.material) || RajSee.finishes.isGlass(p.material))
      && p.p[1] <= height && height < p.p[1] + p.s[1]);
    const bounds = p => [p.p[0], p.p[0]+p.s[0], p.p[2], p.p[2]+p.s[2]].map(v => Number(v.toFixed(6)));
    const rectangles = shell.map(bounds);
    function edges(axis) {
      const points = rectangles.flatMap(rect => rect.slice(axis, axis + 2));
      return [...new Set([Math.min(...points)-1, ...points, Math.max(...points)+1])].sort((a,b) => a-b);
    }
    const xs = edges(0), zs = edges(2), width = xs.length-1, rows = zs.length-1;
    const cells = new Uint8Array(width * rows);
    for (const [left,right,front,rear] of rectangles) {
      const start = xs.indexOf(left), stop = xs.indexOf(right);
      for (let z=zs.indexOf(front); z<zs.indexOf(rear); z++) cells.fill(1,z*width+start,z*width+stop);
    }
    const queue = [0];
    cells[0] = 2;
    for (let i=0; i<queue.length; i++) {
      const k=queue[i], x=k%width, z=Math.floor(k/width);
      for (const [nx,nz] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]) {
        if (nx<0 || nx>=width || nz<0 || nz>=rows) continue;
        const index=nz*width+nx;
        if (cells[index] === 0) { cells[index]=2; queue.push(index); }
      }
    }
    function outside(x,z) {
      if (x<xs[0] || x>=xs.at(-1) || z<zs[0] || z>=zs.at(-1)) return true;
      return cells[(zs.findIndex(edge => edge>z)-1)*width + xs.findIndex(edge => edge>x)-1] === 2;
    }
    return { outside, xs, zs };
  }

  function run(parts, atlas) {
    const data = new Uint8Array(atlas.width * atlas.height * 4);
    const interior = new Uint8Array(atlas.faces.length);
    data[0] = 255;
    const paintRuns = {};
    const plans = Object.fromEntries(["ground","first"].map(level =>
      [level, outsideAt(parts, level, RajSee.data.levels[level] + 1.5)]));
    const list = occluders(parts);
    const limits = values => [0, 1, 2].map(i => values(i));
    const lo = limits(i => Math.min(...list.map(b => b.lo[i]), -1) - 1);
    const hi = limits(i => Math.max(...list.map(b => b.hi[i]), 1) + 1);
    const grid = makeGrid(list, lo, hi);
    const marks = new Int32Array(list.length);
    let rays = 0;
    const cast = (o, d, distance, self, result) => trace(grid, list, marks, ++rays, o, d, distance, self, result);
    const probe = {};
    for (const [id, face] of atlas.faces.entries()) {
      const { normal: n, w, h, x, y } = face;
      const part = parts[face.part];
      const uAxis = norm(face.tangent);
      const vAxis = norm(cross(n, uAxis));
      const offset = mul(n, 0.008);
      const samples = Array.from({ length: sampleCount }, (_, i) => {
        const r2 = (i + 0.5) / sampleCount;
        const phi = i * 2.399963229728653 + 0.3;
        return add(add(mul(uAxis, Math.sqrt(r2) * Math.cos(phi)), mul(vAxis, Math.sqrt(r2) * Math.sin(phi))), mul(n, Math.sqrt(1 - r2)));
      });
      const ambientOpen = samples.reduce((sum, ray) => sum + (ray[1] >= 0 ? 1 : 0.35), 0);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const origin = add(pointAt(face, (i + 0.5) / w, (j + 0.5) / h), offset);
        let ambient = 0, proximity = 0;
        const bounce = [0, 0, 0];
        for (let k = 0; k < samples.length; k++) {
          const dir = samples[k];
          const t = cast(origin, dir, 44, face.part, probe);
          if (!probe.box) {
            ambient += dir[1] >= 0 ? 1 : 0.35;
            continue;
          }
          // Nearby perpendicular surfaces restrict diffuse fill at reveals and room corners.
          const clearance = Math.max(0, 1 - t / .60);
          proximity += clearance * clearance;
          if (t > 14) continue;
          const hit = add(origin, mul(dir, t));
          const box = probe.box;
          const receiver = atlas.byPart[box.index].reduce((best, candidate) =>
            dot(candidate.normal, sub(hit, candidate.origin)) > dot(best.normal, sub(hit, best.origin)) ? candidate : best);
          // Ignore backs of overlapping solids. They are not visible reflecting surfaces.
          if (dot(receiver.normal, dir) > -0.025) continue;
          const start = add(hit, mul(receiver.normal, 0.014));
          // Oblique rays can see sky through windows below a covered ceiling.
          // Two uniform samples weighted by cos(theta) estimate irradiance divided by pi.
          const sample = (k * 37 + face.part) % sampleCount;
          for (let j = 0; j < 2; j++) {
            const skyDir = skyProbes[(sample + j * 49) % sampleCount];
            const cosine = dot(receiver.normal, skyDir);
            if (cosine > 0 && cast(start, skyDir, 44, box.index) === Infinity) ambient += reflectance * cosine;
          }
          for (const [slot, sun] of suns.entries()) {
            const facing = dot(receiver.normal, sun);
            if (facing > 0 && cast(start, sun, 44, box.index) === Infinity) bounce[slot] += reflectance * facing;
          }
        }
        const sky = Math.max(skyFloor, Math.min(1, ambient / ambientOpen));
        const contact = Math.max(.32, (1 - proximity / sampleCount) ** 2);
        // Encode sky and near-field occlusion together; direct sun still uses the shadow map.
        const indirect = (.135 + .865 * sky) * contact;
        const pixel = 4 * ((y + j) * atlas.width + x + i);
        data[pixel] = Math.round(255 * indirect);
        // Square-root encoding gives dark interior bounces more precision.
        bounce.forEach((energy, slot) => { data[pixel + 1 + slot] = Math.round(255 * Math.sqrt(energy / sampleCount)); });
      }
      // Smooth sampling noise within a face, keeping its atlas gutters independent.
      if (w > 2 || h > 2) {
        const smooth = new Uint8Array(w * h * 4);
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          for (let channel = 0; channel < 4; channel++) {
            let sum = 0, weight = 0;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
              if (i+dx < 0 || i+dx >= w || j+dy < 0 || j+dy >= h) continue;
              const k = (2-Math.abs(dx)) * (2-Math.abs(dy));
              sum += data[4*((y+j+dy)*atlas.width + x+i+dx) + channel] * k;
              weight += k;
            }
            smooth[4*(j*w+i)+channel] = Math.round(sum / weight);
          }
        }
        for (let j = 0; j < h; j++) data.set(smooth.subarray(4*j*w,4*(j+1)*w),4*((y+j)*atlas.width+x));
      }
      for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
        if (i >= 0 && i < w && j >= 0 && j < h) continue;
        const sx = Math.min(w - 1, Math.max(0, i)), sy = Math.min(h - 1, Math.max(0, j));
        const from = 4 * ((y + sy) * atlas.width + x + sx);
        data.copyWithin(4 * ((y + j) * atlas.width + x + i), from, from + 4);
      }
      if (part.material !== "wall" || !["ground", "first"].includes(part.level) || Math.abs(n[1]) > 0.15) continue;
      const plan = plans[part.level];
      const mid = add(pointAt(face, .5, .5), mul(n, .07));
      interior[id] = Number(!plan.outside(mid[0], mid[2]));
      if (part.yaw || part.tilt) continue;
      // Split the finish at the actual room edge, including the covered rear bay.
      const axis = face.u === 1 ? face.v : face.u;
      const edges = axis === 0 ? plan.xs : plan.zs;
      const start = part.p[axis], end = start + part.s[axis];
      const stops = [start, ...edges.filter(v => v > start + 1e-6 && v < end - 1e-6), end];
      const runs = [];
      for (let i = 1; i < stops.length; i++) {
        mid[axis] = (stops[i-1] + stops[i]) / 2;
        const paint = Number(!plan.outside(mid[0], mid[2]));
        if (runs.at(-1)?.[1] !== paint) runs.push([stops[i-1], paint]);
      }
      if (runs.length > 1) paintRuns[id] = runs;
    }
    return { data, interior, paintRuns, rays };
  }
  return { run, outsideAt };
})();
