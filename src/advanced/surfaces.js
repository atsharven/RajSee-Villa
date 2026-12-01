// Appearance data for the realistic view. Pattern scale is in metres.
RajSee.adv.surfaces = (() => {
  const defaults = {
    "wall":        { rough: 0.86, pattern: 1, scale: 1.0 },
    "interior":    { rough: 0.82, pattern: 1, scale: 0.6 },
    "floor":       { rough: 0.33, pattern: 3, scale: 0.6 },
    "cream":       { rough: 0.74, pattern: 6, scale: 0.55, bevel: 1 },
    "red":         { rough: 0.62, pattern: 1, scale: 0.8 },
    "frame":       { rough: 0.45, pattern: 0, bevel: 1 },
    "glass":       { rough: 0.12, pattern: 0 },
    "door":        { rough: 0.55, pattern: 5, bevel: 1 },
    "front-door":  { rough: 0.5,  pattern: 5, bevel: 1 },
    "metal":       { rough: 0.42, metal: 0.8, pattern: 8, bevel: 1 },
    "terrace":     { rough: 0.78, pattern: 3, scale: 0.4 },
    "roof":        { rough: 0.92, pattern: 7, scale: 1.0 },
    "paving":      { rough: 0.84, pattern: 10, scale: 0.55 },
    "earth":       { rough: 0.97, pattern: 7, scale: 2.0 },
    "stair":       { rough: 0.7,  pattern: 2, scale: 0.8, bevel: 1 },
    "boundary":    { rough: 0.9,  pattern: 1, scale: 1.2 },
    "brick":       { rough: 0.9,  pattern: 4 },
    "tank":        { rough: 0.5,  pattern: 0 },
    "parapet":     { rough: 0.86, pattern: 1, scale: 1.0 },
    "court":       { rough: 0.8,  pattern: 6, scale: 0.4 },
    "cabinet":     { rough: 0.55, pattern: 5, bevel: 1 },
    "counter":     { rough: 0.22, pattern: 2, scale: 0.6, bevel: 1 },
    "bamboo":      { rough: 0.7,  pattern: 5 },
    "rail":        { rough: 0.5,  pattern: 8, bevel: 1 },
    "shaft-dark":  { rough: 0.9,  pattern: 7 },
    "stone":       { rough: 0.76, pattern: 2, scale: 0.9, bevel: 1 },
    "ceiling":     { rough: 0.92, pattern: 1, scale: 0.6 },
    "steel":       { rough: 0.35, metal: 0.9, pattern: 8, bevel: 1 },
    "trim":        { rough: 0.7,  pattern: 2, scale: 0.9, bevel: 1 }
  };
  const extras = {
    "context-wall": { color: "#b2a28c", rough: .9, pattern: 1, scale: 1.2 },
    "context-shadow": { color: "#655e52", rough: .55, pattern: 0 },
    "kitchen-accent": { color: "#924849", rough: .79, pattern: 1, scale: .7 },
    ground: { color: "#ab9274", rough: 0.96, pattern: 7, scale: 2.5 },
    road: { color: "#77746e", rough: 0.94, pattern: 7, scale: 3.2 },
    verge: { color: "#9c915e", rough: .97, pattern: 9 },
    trunk: { color: "#655241", rough: 0.94, pattern: 7, scale: 1 },
    leaf: { color: "#738350", rough: 0.91, pattern: 9 },
  };
  // Accent on the room side of the long kitchen wall. Both drawing and picking use these limits.
  const accentMin = [11.662,1.45,10.5], accentMax = [11.688,3.14,15.3];
  function pickMaterial(hit) {
    const accent = hit.face === 1 && hit.point.every((v,i) => v > accentMin[i] && v < accentMax[i]);
    return accent ? "kitchen-accent" : hit.material;
  }
  const names = {
    wall: "Exterior walls", interior: "Interior walls", floor: "Indoor floors",
    cream: "Facade stone", red: "Accent trim", frame: "Window frames",
    earth: "Garden soil", metal: "Metalwork", stone: "Stone details", glass: "Glazing", trim: "Edging and curbs",
    stair: "Stair treads", court: "Court paving", tank: "Water tank", bamboo: "Bamboo screens",
    brick: "Brick piers", "shaft-dark": "Shaft recess", steel: "Cabinet hardware",
    "front-door": "Front doors", door: "Other doors", cabinet: "Cabinets", counter: "Worktops",
    parapet: "Parapets", terrace: "Terrace floors", paving: "Outdoor paving",
    "kitchen-accent": "Kitchen accent", boundary: "Boundary walls", roof: "Roof finish", ceiling: "Ceilings", rail: "Railings",
  };
  const keys = [...Object.keys(RajSee.finishes.palette()), ...Object.keys(extras)];
  // Layers in texture-data.js. Geometry, colours and microsurface detail are independent.
  const layers = { 1: 1, 2: 2, 5: 3, 6: 2, 7: 5, 10: 2 };
  const layer = key => ["ground", "earth"].includes(key) ? 4 : layers[defaults[key]?.pattern ?? extras[key]?.pattern] || 0;
  const srgbToLinear = x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  function pack(palette, overrides) {
    const A = new Float32Array(keys.length * 4), B = new Float32Array(keys.length * 4);
    keys.forEach((key, i) => {
      const s = { rough: 0.8, metal: 0, pattern: 0, scale: 1, ...defaults[key], ...extras[key], ...overrides[key] };
      const rgb = RajSee.finishes.rgb(s.color ?? palette[key]).map(srgbToLinear);
      A.set([...rgb, s.rough], i * 4);
      B.set([s.metal, s.pattern, s.scale, layer(key)], i * 4);
    });
    return { A, B };
  }
  return { keys, names, accentMin, accentMax, pickMaterial, defaults: { ...defaults, ...extras }, pack };
})();
