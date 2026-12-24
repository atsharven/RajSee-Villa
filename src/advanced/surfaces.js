// Appearance data for the realistic view. Pattern scale is in metres.
RajSee.adv.surfaces = (() => {
  const defaults = {
    granite: { rough: .26, pattern: 13, scale: 1 },
    grille: { rough: .36, metal: .70, pattern: 8 },
    upvc: { rough: .32, pattern: 0 },
    "mesh-screen": { rough: .84, metal: .3, pattern: 0 },
    "entry-wood": { rough: .41, pattern: 5, scale: .65 },
    "wall":        { rough: 0.86, pattern: 1, scale: 1.0 },
    "interior":    { rough: 0.82, pattern: 1, scale: 0.6 },
    "master-floor": { rough: 0.45, pattern: 5, scale: 1.6 },
    "floor":       { rough: 0.33, pattern: 3, scale: 0.6 },
    ceramic:       { rough: .24, pattern: 0 },
    "kitchen-tile": { rough: .32, pattern: 14, scale: .12 },
    "bath-tile":   { rough: 0.28, pattern: 14, scale: 0.30 },
    "bath-band":   { rough: 0.31, pattern: 14, scale: 0.30 },
    "cream":       { rough: 0.74, pattern: 6, scale: 0.55 },
    "red":         { rough: 0.62, pattern: 1, scale: 0.8 },
    "frame":       { rough: 0.45, pattern: 0 },
    "glass":       { rough: 0.12, pattern: 0 },
    "frosted":     { rough: 0.90, pattern: 0 },
    "door":        { rough: 0.55, pattern: 5 },
    "front-door":  { rough: 0.5,  pattern: 5 },
    "metal":       { rough: 0.42, metal: 0.8, pattern: 8 },
    "terrace":     { rough: 0.88, pattern: 7, scale: 1.0 },
    "roof":        { rough: 0.92, pattern: 7, scale: 1.0 },
    "paving":      { rough: 0.84, pattern: 10, scale: 0.55 },
    "earth":       { rough: 0.97, pattern: 7, scale: 2.0 },
    "stair":       { rough: 0.7,  pattern: 2, scale: 0.8 },
    "boundary":    { rough: 0.9,  pattern: 1, scale: 1.2 },
    "brick":       { rough: 0.9,  pattern: 4 },
    "tank":        { rough: 0.5,  pattern: 0 },
    "parapet":     { rough: 0.86, pattern: 1, scale: 1.0 },
    "court":       { rough: 0.8,  pattern: 6, scale: 0.4 },
    "cabinet":     { rough: 0.55, pattern: 5 },
    "counter":     { rough: 0.22, pattern: 2, scale: 0.6 },
    "bamboo":      { rough: 0.7,  pattern: 5 },
    "rail":        { rough: 0.5,  pattern: 8 },
    "shaft-dark":  { rough: 0.9,  pattern: 7 },
    "stone":       { rough: 0.76, pattern: 2, scale: 0.9 },
    "ceiling":     { rough: 0.92, pattern: 1, scale: 0.6 },
    "steel":       { rough: 0.35, metal: 0.9, pattern: 8 },
    "trim":        { rough: 0.7,  pattern: 2, scale: 0.9 },
    // Additional materials used only in Realistic view.
    "context-metal": { color: "#686862", metal: .6, rough: .52, pattern: 8 },
    "context-trim": { color: "#d3c5ae", rough: .76, pattern: 1 },
    "cabinet-glass": { color: "#797867", rough: .18, metal: .25, pattern: 0 },
    "context-wall": { color: "#b2a28c", rough: .9, pattern: 1, scale: 1.2 },
    "gate-paving": { color: "#b5a792", rough: .91, pattern: 11, scale: .20 },
    "context-shadow": { color: "#655e52", rough: .55, pattern: 0 },
    "kitchen-accent": { color: "#924849", rough: .79, pattern: 1, scale: .7 },
    ground: { color: "#958775", rough: 0.96, pattern: 7, scale: 2.5 },
    road: { color: "#77746e", rough: 0.94, pattern: 7, scale: 3.2 },
    grass: { color: "#708651", rough: .95, pattern: 12 },
    verge: { color: "#9c915e", rough: .97, pattern: 9 },
    trunk: { color: "#655241", rough: 0.94, pattern: 7, scale: 1 },
    leaf: { color: "#527341", rough: 0.91, pattern: 9 },
  };
  // Accent on the room side of the long kitchen wall. Both drawing and picking use these limits.
  const accentMin = [11.662,1.45,10.5], accentMax = [11.688,3.14,15.3];
  // Sample just inside the room, so paint cannot cross a shared partition.
  const rooms = [
    { key: "bedroom-1", min: [.1,0,10.45], max: [4.695,3.14,14.82] },
    { key: "bedroom-2", min: [4.8,0,13.24], max: [8.3,3.14,18.92] }
  ];
  function pickMaterial(hit) {
    if (hit.material === "interior" && hit.face < 6) {
      const point = [...hit.point];
      point[hit.face >> 1] += hit.face % 2 ? -.01 : .01;
      const room = rooms.find(({min,max})=>point.every((v,i)=>v>min[i] && v<max[i]));
      if (room) return room.key;
    }
    const accent = hit.face === 1 && hit.point.every((v,i) => v > accentMin[i] && v < accentMax[i]);
    return accent ? "kitchen-accent" : hit.material;
  }
  const names = {
    granite: "Entry granite", grille: "Entry grille", upvc: "uPVC frames", "mesh-screen": "Insect screen", "entry-wood": "Entry timber",
    wall: "Exterior walls", interior: "Interior walls", "bedroom-1": "Bedroom 1 walls", "bedroom-2": "Bedroom 2 walls", floor: "Other indoor floors", "master-floor": "Master and dressing floors",
    ceramic: "Bathroom fixtures", "kitchen-tile": "Kitchen backsplash", "bath-tile": "Bathroom wall tiles", "bath-band": "Bathroom accent tiles",
    cream: "Facade stone", red: "Accent trim", frame: "Window frames",
    earth: "Garden soil", grass: "Garden grass", metal: "Metalwork", stone: "Stone details", glass: "Clear glazing", frosted: "Bathroom privacy glass", trim: "Edging and curbs",
    stair: "Stair treads", court: "Court paving", tank: "Water tank", bamboo: "Bamboo screens",
    brick: "Brick piers", "shaft-dark": "Shaft recess", steel: "Exposed steel",
    "front-door": "Front doors", door: "Other doors", cabinet: "Cabinets", "cabinet-glass": "Cabinet inserts", counter: "Worktops",
    parapet: "Parapets", terrace: "Terrace floors", paving: "Outdoor paving",
    "kitchen-accent": "Kitchen accent", boundary: "Boundary walls", roof: "Roof finish", ceiling: "Ceilings", rail: "Railings",
  };
  const keys = [...new Set([...Object.keys(RajSee.finishes.palette()), ...Object.keys(defaults)])];
  // Layers in texture-data.js. Geometry, colours and microsurface detail are independent.
  const layers = { 1: 1, 2: 2, 5: 3, 6: 2, 7: 5, 10: 2, 11: 5 };
  const soilLayer = 4;
  function resolve(key, palette, overrides) {
    const room = rooms.some(r=>r.key===key);
    if (room && !overrides[key] && palette[key] === palette.interior) return resolve("interior",palette,overrides);
    const edit = overrides[key];
    const sample = RajSee.finishes.samples[edit?.sample];
    return { color: palette[key], rough: 0.8, metal: 0, pattern: 0, scale: 1, ...defaults[room ? "interior" : key], ...sample, ...edit };
  }

  function pack(palette, overrides) {
    const A = new Float32Array(keys.length * 4), B = new Float32Array(keys.length * 4);
    keys.forEach((key, i) => {
      const s = resolve(key, palette, overrides);
      const rgb = RajSee.finishes.linearRgb(s.color);
      A.set([...rgb, s.rough], i * 4);
      const soil = s.pattern === 7 && (key === "ground" || key === "earth");
      B.set([s.metal, s.pattern, s.scale, soil ? soilLayer : layers[s.pattern] || 0], i * 4);
    });
    return { A, B };
  }
  const scanCount = Math.max(soilLayer, ...Object.values(layers));
  return { rooms, keys, names, scanCount, accentMin, accentMax, pickMaterial, resolve, pack };
})();
