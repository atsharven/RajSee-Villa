// Solid surface colors, in sRGB. A study overrides the base palette by material key.
RajSee.finishes = (() => {
  const base = {
    "wall": "#a6b5ba",
    "interior": "#e4dbca",
    "ceramic": "#f5f3eb",
    "kitchen-tile": "#d5c09b",
    "bath-tile": "#ded2bd",
    "bath-band": "#886152",
    "floor": "#e8dfcc",
    "master-floor": "#b09a81",
    "cream": "#e0ccb0",
    "red": "#aa6d5e",
    "frame": "#f3ebdd",
    "glass": "#557b85",
    "frosted": "#b1c2c1",
    "door": "#b99977",
    "front-door": "#b99977",
    "metal": "#535d59",
    "terrace": "#d5ccba",
    "roof": "#e1d8c5",
    "paving": "#c0b7a5",
    "earth": "#89745f",
    "stair": "#aa9d87",
    "boundary": "#b7b3a5",
    "brick": "#ac785f",
    "tank": "#4c5958",
    "parapet": "#acbabd",
    "court": "#baae97",
    "cabinet": "#c4af8d",
    "counter": "#707670",
    "bamboo": "#aa8b67",
    "rail": "#865d55",
    "shaft-dark": "#616866",
    "stone": "#bba98f",
    "ceiling": "#f3ebdb",
    "steel": "#8d9998",
    "trim": "#c3ae8f",
    "granite": "#644739",
    "grille": "#30312f",
    "upvc": "#f2f1ea",
    "mesh-screen": "#646866",
    "entry-wood": "#795643",
  };

  const facadeStone = "#cdb295";
  // Indicative renovation samples. Pattern sizes are in metres.
  const samples = {
    chalk: { name: "Warm chalk paint", color: "#e6dfcc", rough: .84, metal: 0, pattern: 1, scale: .75 },
    upvc: { name: "White uPVC", color: "#f2f1ea", rough: .42, metal: 0, pattern: 0 },
    charcoal: { name: "Charcoal powder coat", color: "#454844", rough: .53, metal: 0, pattern: 0 },
    stainless: { name: "Satin stainless steel", color: "#c7c8c6", rough: .34, metal: 1, pattern: 0 },
    coffee: { name: "Coffee brown granite", color: "#644739", rough: .32, metal: 0, pattern: 13 },
    pearl: { name: "Warm pearl granite", color: "#b9a58e", rough: .38, metal: 0, pattern: 13 },
    granite: { name: "Honed black stone", color: "#373735", rough: .38, metal: 0, pattern: 0 },
    timber: { name: "Teak veneer", color: "#ae805b", rough: .53, metal: 0, pattern: 5, scale: .75 },
    tile: { name: "Ivory tile · 600 mm", color: "#ded7c6", rough: .36, metal: 0, pattern: 3, scale: .60 },
  };
  const choices = {
    base: { name: "Base model" },
    photo: {
      name: "Photo colours",
      colors: {
        wall: "#90a0ab",
        cream: facadeStone,
        earth: "#85745f",
        paving: "#aea99d",
        interior: "#e9ddc4",
        "bedroom-1": "#ead7d2", "bedroom-2": "#bad8d1",
        "master-floor": "#956c4e",
        counter: "#363331",
        terrace: "#a39e93",
        boundary: "#aea99f",
        metal: "#464346",
        parapet: "#98a6af",
        red: "#7a4a4a",
        "front-door": "#e9e2d2",
      }
    },
    chalk: {
      name: "Warm chalk · white frames",
      colors: {
        wall: "#e6dfcc", parapet: "#ded7c4", boundary: "#c9c1af",
        cream: facadeStone, frame: "#f2f1ea", metal: "#454844", rail: "#454844",
        red: "#938678", interior: "#f0e9dc", cabinet: "#b59b7f",
      },
    },
    ajmer: {
      name: "Ajmer · sandstone and graphite",
      colors: {
        wall: "#e9e2d4", parapet: "#e4dccd", boundary: "#d7cdbb",
        cream: facadeStone, frame: "#f4f2eb", metal: "#30312f", rail: "#30312f",
        red: "#756257", "front-door": "#79563e", door: "#79563e",
        interior: "#eee7db",
        "master-floor": "#a48668", paving: "#aaa394", terrace: "#cbc2b2",
      },
    },
    stone: {
      name: "Warm stone study",
      colors: {
        wall: "#d4c6ad",
        parapet: "#d4c6ad",
        cream: "#e9dcc4",
        red: "#68584d",
        rail: "#55564c",
        frame: "#58564f",
        "front-door": "#715644",
      }
    },
  };

  function palette(choice = "base") {
    const colors = choices[choice].colors;
    const interior = colors?.interior ?? base.interior;
    return { ...base, "bedroom-1": interior, "bedroom-2": interior, ...colors };
  }

  function rgb(hex) {
    return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  }

  function linearRgb(hex) {
    return rgb(hex).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  }

  const isGlass = material => material === "glass" || material === "frosted";
  return { choices, samples, palette, rgb, linearRgb, isGlass };
})();
