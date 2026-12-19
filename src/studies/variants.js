// Renovation geometry uses the existing villa coordinates and keeps base lightmap indices.
RajSee.studies = (() => {
  const opening = Object.freeze({
    width: 162, door: 43, pier: 9, sill: 24, height: 102, vent: 18, slider: 72
  });
  const inches = value => value * 0.0254;
  const historicGate = part => /^Front gate (horizontal rail|upright)$/.test(part.name);
  const rearBoundary = part => /^Rear (entrance brick pillar|compound wall|boundary rail)/.test(part.name);
  const existingEntry = part => /^(Existing front |Entrance sidelight )/.test(part.name);
  const frontBoundary = part => /^Front (compound wall|gate pillar)$/.test(part.name);
  const proposals = new Set(["side", "infill", "wide"]);

  function studyBuilder() {
    const builder = RajSee.builder.createBuilder();
    return {
      parts: builder.parts,
      box(level, name, material, position, size) {
        builder.floor(level).box(name, material, position, size, { noBake: true });
      }
    };
  }

  function relocateGate(baseParts, box) {
    const left = -1.93;
    const right = left + 3;
    const rear = 20.75;
    for (const part of baseParts.filter(historicGate)) {
      box("boundary", "Provisional relocated gate " + part.name.slice(11), part.material,
        [left + part.p[0] + 2, part.p[1], rear + 0.075], part.s);
    }
    for (const x of [left - 0.32, right]) {
      box("boundary", "Provisional rear gate brick pillar", "brick", [x, -0.5, rear], [0.32, 1.85, 0.32]);
    }

    const wallStart = right + 0.32;
    for (const part of baseParts.filter(part => rearBoundary(part) && !part.name.includes("pillar"))) {
      const end = part.p[0] + part.s[0];
      const start = Math.max(part.p[0], wallStart);
      if (end <= start) continue;
      box("boundary", part.name, part.material, [start, part.p[1], part.p[2]], [end - start, part.s[1], part.s[2]]);
    }
  }

  function proposedFront(box) {
    const ground = -0.5;
    const masonryTop = ground + inches(72);
    const railTop = masonryTop + inches(42);
    const face = -5.1;
    const boundary = (name, material, p, s) => box("boundary", name, material, p, s);
    const pierWidth = 0.25;
    const uprights = [3.15, 6.1, 9.05, 12.25 - pierWidth];
    for (const x of [-2.25, 1, ...uprights]) {
      boundary("Illustrative front boundary pillar", "stone", [x, ground, face], [pierWidth, railTop - ground, 0.15937]);
    }
    // Keep the recessed utility meter at the existing height.
    boundary("Illustrative utility wall raise", "stone", [1.25, ground + RajSee.dimensions.boundary.utilityHeight, face],
      [1.9, masonryTop - ground - RajSee.dimensions.boundary.utilityHeight, 0.11475]);
    const sections = [[1.25, 3.15]];
    for (let i = 1; i < uprights.length; i++) {
      const start = uprights[i - 1] + pierWidth;
      const width = uprights[i] - start;
      boundary("Illustrative raised front wall", "boundary", [start, ground, face], [width, masonryTop - ground, 0.11475]);
      sections.push([start, uprights[i]]);
    }
    for (const [start, end] of sections) {
      for (let i = 1; i <= 6; i++) {
        boundary("Illustrative open boundary rail", "rail", [start, masonryTop + i * (railTop - masonryTop) / 7, face + 0.04],
          [end - start, 0.035, 0.04]);
      }
    }

    const left = -2;
    const right = 1;
    const joint = left + (right - left) * RajSee.dimensions.historicGate.wideLeafShare;
    const bottom = ground + 0.06;
    const height = masonryTop - bottom;
    for (const [start, end] of [[left, joint - 0.01], [joint + 0.01, right]]) {
      const bar = 0.045;
      for (const edge of [start, end - bar]) {
        boundary("Illustrative front gate stile", "rail", [edge, bottom, face + 0.04], [bar, height, 0.05]);
      }
      for (let i = 0; i < 11; i++) {
        boundary("Illustrative front gate rail", "rail", [start + bar, bottom + i * (height - bar) / 10, face + 0.04],
          [end - start - 2 * bar, bar, 0.05]);
      }
    }
  }

  function hallEntry(variant, box) {
    const { width, door, pier, sill, height, vent, slider } = opening;
    const glazedWidth = width - door - pier;
    const sidelightWidth = glazedWidth - slider;
    const head = height - vent;
    const panel = (name, material, x, y, w, h, z = 1.17, depth = 0.16) =>
      box("ground", name, material, [1.79 + inches(x), inches(y), z], [inches(w), inches(h), depth]);

    const frameBar = 2;
    function framedPanel(name, material, inside, x, y, w, h, z, depth, panelDepth = 0.006) {
      for (const edge of [x, x + w - frameBar]) {
        panel(name + " stile", material, edge, y, frameBar, h, z, depth);
      }
      for (const edge of [y, y + h - frameBar]) {
        panel(name + " rail", material, x + frameBar, edge, w - 2 * frameBar, frameBar, z, depth);
      }
      panel(name + " panel", inside, x + frameBar, y + frameBar, w - 2 * frameBar, h - 2 * frameBar,
        z + (depth - panelDepth) / 2, panelDepth);
    }

    function grille(x, y, w, h) {
      for (let offset = 4; offset < h; offset += 6) {
        panel("Hall horizontal grille bar", "grille", x, y + offset, w, 0.6, 1.141, 0.025);
      }
    }
    const fixed = variant === "wide" ? 0 : sidelightWidth;
    const openWidth = glazedWidth - fixed;
    const windowStart = variant === "infill" ? fixed : 0;
    panel("Hall raised plaster base", "wall", windowStart, 0, glazedWidth - windowStart, sill - 1.5);
    panel("Hall granite plinth facing", "granite", windowStart, 0, glazedWidth-windowStart, sill-1.5, 1.127, 0.043);
    const graniteFace = 1.127;
    const facingWidth = 1.25;
    panel("Hall granite sill", "granite", windowStart + facingWidth, sill - 1.5,
      glazedWidth - windowStart - facingWidth, 1.5, graniteFace, 0.203);

    if (variant === "infill") {
      panel("Hall plaster infill", "wall", 0, 0, fixed, height);
    } else if (fixed > 0) {
      framedPanel("Hall fixed sidelight", "upvc", "glass", 0, sill, fixed, head - sill, 1.19, 0.075);
      framedPanel("Hall sidelight vent", "upvc", "glass", 0, head, fixed, vent, 1.19, 0.075);
      grille(0, sill, fixed, head - sill);
      grille(0, head, fixed, vent);
    }

    const sashWidth = (openWidth + frameBar) / 2;
    framedPanel("Hall slider front glass sash", "upvc", "glass", fixed, sill, sashWidth, head - sill, 1.175, 0.031);
    framedPanel("Hall slider rear glass sash", "upvc", "glass", fixed + openWidth - sashWidth, sill, sashWidth, head - sill, 1.212, 0.031);
    framedPanel("Hall independent mesh sash", "upvc", "mesh-screen", fixed, sill, sashWidth, head - sill, 1.249, 0.028);
    framedPanel("Hall slider vent", "upvc", "glass", fixed, head, openWidth, vent, 1.19, 0.075);
    grille(fixed, sill, openWidth, head - sill);
    grille(fixed, head, openWidth, vent);

    const doorStart = glazedWidth + pier;
    panel("Hall granite separating pier", "granite", glazedWidth, 0, pier, height, graniteFace, 0.203);
    panel("Hall granite window jamb facing", "granite", windowStart, sill - 1.5, facingWidth, height - sill + 1.5, graniteFace, 0.014);
    panel("Hall granite door jamb facing", "granite", width - facingWidth, 0, facingWidth, height, graniteFace, 0.014);
    panel("Hall granite window head facing", "granite", windowStart + facingWidth, height - facingWidth,
      glazedWidth - windowStart - facingWidth, facingWidth, graniteFace, 0.014);
    panel("Hall granite door head facing", "granite", doorStart, height - facingWidth, door - facingWidth, facingWidth, graniteFace, 0.014);
    framedPanel("Hall walnut entry door", "entry-wood", "entry-wood", doorStart, 0, door, head, 1.17, 0.09, 0.04);
    for (const y of [32,54]) panel("Hall pull mount", "metal", doorStart+5,y,1,1,1.108,0.087);
    panel("Hall door pull", "metal", doorStart+4.8,30,1.4,27,1.078,0.03);
    panel("Hall door lock", "steel", doorStart+5,25,1,2,1.184,0.011);
    framedPanel("Hall above-door vent", "upvc", "glass", doorStart, head, door, vent, 1.19, 0.075);
    grille(doorStart, head, door, vent);
  }

  function parts(baseParts, variant = "original") {
    if (variant !== "current" && !proposals.has(variant)) return baseParts;
    const proposal = proposals.has(variant);
    const study = studyBuilder();
    relocateGate(baseParts, study.box);
    if (proposal) {
      proposedFront(study.box);
      hallEntry(variant, study.box);
    }
    const overlay = baseParts.map(part => {
      const removed = historicGate(part) || rearBoundary(part)
        || (proposal && (frontBoundary(part) || existingEntry(part)));
      return removed ? { ...part, hiddenStudy: true } : part;
    });
    return overlay.concat(study.parts);
  }

  function furniture() {
    const { parts, box } = studyBuilder();
    box("ground", "Study sofa base", "cabinet", [9.58, 0, 2.08], [0.71, 0.08, 2.16]);
    box("ground", "Study sofa seat", "cabinet", [9.5, 0.08, 2.0], [0.87, 0.37, 2.32]);
    box("ground", "Study sofa back", "cabinet", [10.18, 0.45, 2.0], [0.19, 0.37, 2.32]);
    box("ground", "Study coffee table", "cabinet", [8.08, 0.39, 2.55], [0.65, 0.055, 1.26]);
    box("ground", "Study coffee table pedestal", "cabinet", [8.28, 0, 2.9], [0.25, 0.39, 0.56]);
    box("ground", "Study dining table", "cabinet", [3.05, 0.72, 2.8], [1.78, 0.055, 0.93]);
    for (const x of [3.15, 4.65]) {
      for (const z of [2.9, 3.55]) {
        box("ground", "Study dining table leg", "cabinet", [x, 0, z], [0.075, 0.72, 0.075]);
      }
    }
    masterBath(box);
    kitchenDetails(box);
    return parts;
  }

  function masterBath(box) {
    const floor = RajSee.model.levels.first;
    const fixture = (name, material, x, y, z, w, h, d) =>
      box("first", "Study master bathroom " + name, material, [x, floor + y, z], [w, h, d]);
    // Rectangular tub shell below the 780 mm window sill, with its own open well.
    fixture("tub base", "ceiling", 9.4, 0, 0.23, 1.75, 0.16, 0.76);
    for (const x of [9.4, 11.05]) fixture("tub end", "ceiling", x, 0.16, 0.23, 0.10, 0.40, 0.76);
    for (const z of [0.23, 0.89]) fixture("tub rim", "ceiling", 9.5, 0.16, z, 1.55, 0.40, 0.10);
    fixture("tub filler", "steel", 11.06, 0.56, 0.56, 0.04, 0.14, 0.04);

    fixture("vanity", "cabinet", 11.075, 0.14, 1.17, 0.55, 0.63, 1.54);
    fixture("vanity top", "counter", 11.045, 0.77, 1.155, 0.58, 0.035, 1.57);
    for (const z of [1.3, 2.05]) {
      fixture("basin base", "ceiling", 11.12, 0.805, z, 0.39, 0.025, 0.50);
      for (const x of [11.12, 11.475]) fixture("basin side", "ceiling", x, 0.83, z, 0.035, 0.09, 0.50);
      for (const edge of [z, z + 0.465]) fixture("basin rim", "ceiling", 11.155, 0.83, edge, 0.32, 0.09, 0.035);
      fixture("basin tap", "steel", 11.55, 0.805, z + 0.23, 0.025, 0.14, 0.025);
    }

    fixture("WC pedestal", "ceiling", 8.775, 0, 1.65, 0.44, 0.32, 0.32);
    fixture("WC seat", "ceiling", 8.76, 0.32, 1.61, 0.56, 0.095, 0.40);
    fixture("WC cistern", "ceiling", 8.57, 0.14, 1.61, 0.19, 0.67, 0.40);
  }

  function kitchenDetails(box) {
    const counterHeight = RajSee.dimensions.kitchen.worktopHeight;
    for (const run of [
      { wall: 8.45, face: 8.95, start: 12.8, end: 15.27, panels: 5 },
      { wall: 11.655, face: 11.116, start: 10.55, end: 15.27, panels: 9 },
    ]) {
      box("ground", "Study kitchen backsplash", "cream", [run.wall, counterHeight, run.start], [0.02, 0.44, run.end - run.start]);
      const moduleWidth = (run.end - run.start) / run.panels;
      for (let index = 0; index < run.panels; index++) {
        const z = run.start + index * moduleWidth;
        box("ground", "Study kitchen cabinet panel", "cabinet", [run.face, 0.08, z + 0.012], [0.014, 0.68, moduleWidth - 0.024]);
        const handleX = run.face > 10 ? run.face - 0.026 : run.face + 0.014;
        box("ground", "Study kitchen cabinet pull", "steel", [handleX, 0.69, z + moduleWidth / 2 - 0.075], [0.026, 0.015, 0.15]);
      }
    }
  }

  return { opening, parts, furniture };
})();
