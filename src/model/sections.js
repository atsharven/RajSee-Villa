// Floor cuts are shared by both renderers. Export always uses the original solids.
(() => {
  const approaches = new Set(["Front entrance steps", "Front paved apron", "Rear service paving"]);

  function clipHeight(part, minY, maxY, cap = false) {
    const top = part.p[1] + part.s[1];
    const bottom = Math.max(minY, part.p[1]);
    const clippedTop = Math.min(maxY, top);
    if (clippedTop - bottom < 0.00001) return null;
    if (bottom === part.p[1] && clippedTop === top) return part;
    return {
      ...part,
      p: [part.p[0], bottom, part.p[2]],
      s: [part.s[0], clippedTop - bottom, part.s[2]],
      cutFace: cap && clippedTop < top && ["wall", "interior"].includes(part.material)
    };
  }

  function viewPart(part, view, showBoundary = true) {
    const { level } = part;
    const { levels } = RajSee.data;
    if (view === "villa") return showBoundary || level !== "boundary" ? part : null;
    if (view === "roof") {
      if (level === "roof" || level === "roof-head") return part;
      return level === "facade" ? clipHeight(part, levels.roof, Infinity) : null;
    }
    if (level === "spiral" || (level === view && part.stair)) return part;
    if (view === "first" && level === "ground" && part.arrivalFlight) return part;
    if (view === "ground" && level === "site" && approaches.has(part.name)) return part;
    if (part.overhead) return null;
    const base = levels[view], cut = base + levels.sectionHeight;
    if (level === view) return clipHeight(part, -Infinity, cut, true);
    if (level === "facade") return clipHeight(part, base, cut, true);
    return null;
  }

  RajSee.viewPart = viewPart;
  RajSee.viewParts = (parts, view, showBoundary = true) => {
    if (view === "villa" && showBoundary) return parts;
    return parts.map(part => viewPart(part, view, showBoundary)).filter(Boolean);
  };
})();
