// Display cuts leave the source solids available for export.
RajSee.viewParts = (() => {
  function clipHeight(part, minY, maxY, cap = false) {
    const top = part.p[1] + part.s[1];
    const bottom = Math.max(minY, part.p[1]);
    const clippedTop = Math.min(maxY, top);
    if (clippedTop - bottom < 0.00001) return [];
    if (bottom === part.p[1] && clippedTop === top) return [part];
    return [{
      ...part,
      p: [part.p[0], bottom, part.p[2]],
      s: [part.s[0], clippedTop - bottom, part.s[2]],
      cutFace: cap && clippedTop < top && ["wall", "interior"].includes(part.material)
    }];
  }

  const approaches = new Set(["Front entrance steps", "Front paved apron", "Rear service paving"]);
  function viewParts(parts, view, showBoundary = true) {
    const { levels } = RajSee.data;
    if (view === "villa") return showBoundary ? parts : parts.filter(part => part.level !== "boundary");
    if (view === "roof") {
      return parts.flatMap(part => {
        if (part.level === "roof" || part.level === "roof-head") return [part];
        if (part.level === "facade") return clipHeight(part, levels.roof, Infinity);
        return [];
      });
    }
    const base = levels[view], cut = base + levels.sectionHeight;
    return parts.flatMap(part => {
      if (part.level === "spiral" || (part.level === view && part.stair)) return [part];
      if (view === "first" && part.level === "ground" && part.arrivalFlight) return [part];
      if (view === "ground" && part.level === "site" && approaches.has(part.name)) return [part];
      if (part.overhead) return [];
      if (part.level === view) return clipHeight(part, -Infinity, cut, true);
      if (part.level === "facade") return clipHeight(part, base, cut, true);
      return [];
    });
  }
  return viewParts;
})();
