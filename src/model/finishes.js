// Solid surface colors, in sRGB. A study overrides the base palette by material key.
RajSee.finishes = (() => {
  const base = {
    "wall": "#a6b5ba",
    "interior": "#e4dbca",
    "floor": "#e8dfcc",
    "cream": "#e0ccb0",
    "red": "#aa6d5e",
    "frame": "#f3ebdd",
    "glass": "#557b85",
    "door": "#b99977",
    "front-door": "#b99977",
    "metal": "#535d59",
    "terrace": "#d5ccba",
    "roof": "#e1d8c5",
    "paving": "#c0b7a5",
    "earth": "#a5997c",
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
  };

  const facadeStone = "#cdb295";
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
    return { ...base, ...choices[choice].colors };
  }

  function rgb(hex) {
    return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  }

  function linearRgb(hex) {
    return rgb(hex).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  }

  return { choices, palette, rgb, linearRgb };
})();
