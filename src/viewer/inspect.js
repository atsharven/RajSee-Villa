// Intersect the same convex solids used by both renderers. Rays are in model coordinates.
RajSee.makePicker = entries => {
  const box = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const slope = box.slice(), { drop } = RajSee.solids;
  slope[2] = [0, 1/(1-drop), drop/(1-drop)];
  const sides = 24;
  const cylinder = Array.from({ length: sides }, (_, i) => {
    const a = (i + .5) * 2 * Math.PI / sides;
    const radius = Math.cos(Math.PI / sides);
    return [Math.cos(a)/radius, 0, Math.sin(a)/radius];
  }).concat(box.slice(2,4));
  const solids = entries.map(({part, paints}) => ({
    part, paints, center: RajSee.solids.center(part),
    cy: Math.cos(part.yaw || 0), sy: Math.sin(part.yaw || 0),
    ct: Math.cos(part.tilt || 0), st: Math.sin(part.tilt || 0),
    planes: part.shape === "cylinder" ? cylinder : part.shape === "slope" ? slope : box,
  }));
  function local(x,y,z,s) {
    const a = s.cy*x - s.sy*z;
    return [(s.ct*a + s.st*y)/s.part.s[0], (s.ct*y - s.st*a)/s.part.s[1], (s.sy*x + s.cy*z)/s.part.s[2]];
  }
  return (origin, direction) => {
    let solid, surface, closest = Infinity;
    for (const s of solids) {
      const o = local(origin[0]-s.center[0], origin[1]-s.center[1], origin[2]-s.center[2], s);
      const d = local(...direction, s);
      let near = -Infinity, far = Infinity, face = 0;
      for (const [i, n] of s.planes.entries()) {
        const gap = .5 - (n[0]*o[0] + n[1]*o[1] + n[2]*o[2]);
        const slope = n[0]*d[0] + n[1]*d[1] + n[2]*d[2];
        if (Math.abs(slope) < 1e-10) {
          if (gap < 0) { far = -Infinity; break; }
        } else if (slope > 0) far = Math.min(far, gap/slope);
        else if (gap/slope > near) { near = gap/slope; face = i; }
        if (near > far || near >= closest) break;
      }
      if (near <= 0 || near > far || near >= closest) continue;
      closest = near;
      solid = s; surface = face;
    }
    if (!solid) return;
    const point = origin.map((x,i) => x + closest*direction[i]);
    const paint = solid.paints?.[surface] ?? RajSee.solids.faceMaterial(solid.part, surface);
    return { part: solid.part, name: solid.part.name, point, face: surface, material: typeof paint === "function" ? paint(point) : paint };
  };
};

// Client coordinates use the canvas CSS bounds, independently of its render resolution.
RajSee.bindInspect = (canvas, pick) => {
  const identify = RajSee.controls.get("identify");
  const hint = document.createElement("span");
  hint.className = "part-hint";
  canvas.after(hint);
  let down, frame = 0;
  function clear() { cancelAnimationFrame(frame); frame = 0; hint.hidden = true; }
  function at(e) {
    if (!identify.checked) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    if (x < 0 || x >= rect.width || y < 0 || y >= rect.height) return clear();
    const hit = pick(x,y);
    hint.hidden = !hit;
    if (!hit) return;
    hint.textContent = hit.name;
    hint.style.left = Math.max(0,Math.min(rect.width-hint.offsetWidth-3,x+12)) + "px";
    hint.style.top = Math.max(0,Math.min(rect.height-hint.offsetHeight-3,y+15)) + "px";
  }
  canvas.addEventListener("pointerdown", e => {
    if (e.button === 0) down = e.isPrimary && !down ? [e.clientX,e.clientY] : null;
    clear();
  });
  canvas.addEventListener("pointermove", e => {
    clear();
    if (down && Math.hypot(e.clientX-down[0],e.clientY-down[1]) > 4) down = null;
    if (identify.checked && !e.buttons && e.pointerType !== "touch") frame = requestAnimationFrame(() => at(e));
  });
  canvas.addEventListener("pointerup", e => {
    if (down && e.isPrimary && Math.hypot(e.clientX-down[0],e.clientY-down[1]) <= 4) at(e);
    down = null;
  });
  canvas.addEventListener("pointercancel", () => { down = null; clear(); });
  canvas.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") clear(); });
  for (const event of ["wheel","keydown"]) canvas.addEventListener(event,clear);
  identify.addEventListener("change", clear);
  clear();
  return clear;
};
