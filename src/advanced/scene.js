// Perspective compositions use the same model coordinates as the cutaways.
RajSee.adv.scene = (() => {
  const cameras = {
    front: { label: "Front approach", exposure: 1.08, eye: [-5.4, 2.20, -14.9], target: [5.7, 2.8, 1.5] },
    roadMatch: { label: "Road view", photo: "Front from Road.jpg", eye: [11.0419,.5701,-25.2459], target: [3.745,3.863,-.708], fov: .42229, fit: [1050,634], exposure: 1.08 },
    street: {label: "Street", photo: "Iphone Wide Front.jpeg",
      eye: [4.4,1.6,-15.8], target: [5.9,3,0.85], fit: [600,450],
      photoPose: {eye: [4.49997,1.39369,-9.41231], target: [4.02227,2.31047,-5.5482], fov: 1.83361}},
    garden: {label: "Front garden", photo: "Iphone Wide Front Close.jpeg",
      eye: [-0.15,1.54,-4.7], target: [5.75,3.79,1], inside: true, fov: 1.17, exposure: 0.96, fit: [600,450],
      photoPose: {eye: [2.14824,2.21969,-4.9971], target: [3.80959,2.94345,-1.43113], fov: 1.71571}},
    lawn: {label: "Balcony to garden", photo: "IMG20261108115332.jpg",
      eye: [6.42,4.91,0.18], target: [6.68,-0.09,-6.2], inside: true, fov: 1.2, exposure: 0.96, fit: [600,450],
      photoPose: {eye: [7.72018,4.05839,-0.63009], target: [7.77969,1.68766,-3.85129], fov: 1.6597}},
    entry: { label: "Front entrance", eye: [3.85, 1.46, -2.65], target: [3.85, 1.28, 1.12], inside: true, fov: .85, exposure: 1.25 },
    edge: { label: "Balcony edge", photo: "IMG20261027175309.jpg",
      fit: [800,600], photoPose: { eye: [-.16434,1.774,-6.94909], target: [4.12624,2.31657,.05091], fov: .98 },
      eye: [1.36,1.68,-4.25], target: [6.02,3.68,.32], fov: .66, exposure: 1.16 },
    balcony: { floorMirror: true, roomGlass: true, label: "Master balcony", photo: "IMG20261103114800.jpg",
      fit: [800,600], photoPose: { eye: [7.56668,4.49239,5.19706], target: [6.48645,4.64686,1.19706], fov: 1.44 },
      eye: [7.46, 4.85, 4.91], target: [5.95, 4.46, 1.1], inside: true, fov: 1.14, exposure: 2.64 },
    facade: {label: "Stone and windows", photo: "IMG20261103114234.jpg",
      eye: [-0.65,1.55,-4.82], target: [5.55,2.62,1.05], inside: true, fov: 0.99, exposure: 1.08, fit: [600,450],
      photoPose: {eye: [-1.47649,2.10365,-5.52643], target: [1.59141,2.27967,-2.96576], fov: 1.03454}},
    side: {label: "Court side", photo: "Iphone Side.jpeg",
      eye: [-14,1.75,5.9], target: [2.7,3.1,9.2], fit: [600,450],
      photoPose: {eye: [-7.93702,1.31356,8.52722], target: [-4.0521,2.25715,8.65787], fov: 1.13378}},
    master: { floorMirror: true, roomGlass: true, label: "Master side bay", photo: "IMG20261103114816.jpg", eye: [8.06948,4.69826,3.46345], target: [3.43379,4.60493,1.59217], inside: true, fov: 1.40232, fit: [933,700], exposure: 3.05 },
    bath: {label: "Master bathroom", photo: "IMG20261103114837.jpg",
      eye: [10.07,4.79,3.58], target: [10.14,4.34,0.48], inside: true, roomGlass: true, fov: 1.24, exposure: 3.7, fit: [933,700],
      photoPose: {eye: [10.48,4.79,2.68], target: [10.68,3.83,0], fov: 1.51}},
    landing: {roomGlass: true, label: "Landing", photo: "IMG20261103115125.jpg",
      eye: [7.62,4.78,8.76], target: [4.83,4.4,8.62], inside: true, fov: 1.16, exposure: 2.85, fit: [933,700],
      photoPose: {eye: [8.13,4.84,7.56], target: [4.75,4.67,8.78], fov: 0.91}},
    court: { label: "Courtyard", photo: "Iphone Wide Side Porch.jpeg", eye: [-2.0863,.961,7.774], target: [2.7442,2.2181,8.0681], inside: true, fov: 1.6823, fit: [525,700] },
    terrace: {label: "Terrace 02", photo: "IMG20261103115018.jpg",
      eye: [4.42,4.75,12.93], target: [0.16,4.45,10.85], inside: true, fov: 1.12, exposure: 1.38, fit: [600,450],
      photoPose: {eye: [4.41547,4.60614,12.24444], target: [0.54465,4.69553,11.24006], fov: 1.52629}},
    rear: {label: "Rear overview",
      eye: [-2.2,3.65,33.6], target: [5.8,3.45,15.6], photo: "Iphone Back far.jpeg", fit: [800,600],
      photoPose: {eye: [1.32015,0.85,30.14329], target: [2.3146,1.2362,27.33938], fov: 0.81}},
    rearStreet: {label: "Rear street", photo: "Iphone Wide Back.jpeg",
      eye: [5.45,1.63,32.8], target: [5.6,3,16.9], fov: 1.05, fit: [600,450],
      photoPose: {eye: [1.81187,0.89809,26.907], target: [2.5941,2.02355,23.14915], fov: 1.60855}},
    service: {label: "Service entry", photo: "Iphone Wide Back left.jpeg",
      eye: [8.95,1.56,20.7], target: [8.45,2.53,16.8], inside: true, fov: 1.34, exposure: 1.05, fit: [600,800],
      photoPose: {eye: [9.48,1.76,20.68], target: [8.18,2.2,18.6], fov: 2.08}},
    hall: {roomGlass: true, label: "Drawing / dining", photo: "IMG20261026164257.jpg",
      eye: [3.45,1.55,1.67], target: [4.83,1.48,5.55], inside: true, fov: 1.14, exposure: 3.1, floorMirror: true, fit: [880,660],
      photoPose: {eye: [3.70462,1.55004,2.02607], target: [4.18157,1.3134,5.99048], fov: 1.55}},
    lounge: {roomGlass: true, label: "Lounge",
      eye: [7.4,1.56,6.72], target: [4.05,1.68,8.25], inside: true, floorMirror: true, exposure: 3.3, fit: [1100,825],
      photoPose: {eye: [7.1017,1.6051,5.585], target: [6.61858,1.7535,9.55294], fov: 1.55}, photo: "IMG20261103114722.jpg"},
    kitchen: {roomGlass: true, label: "Kitchen", photo: "IMG-20260226-WA0079.jpg",
      eye: [10.45,1.58,10.72], target: [9.92,1.6,15.35], fov: 1.26, inside: true, floorMirror: true, exposure: 3.85, fit: [880,660],
      photoPose: {eye: [9.45,1.63679,10.68], target: [10.68688,1.43703,14.47871], fov: 1.55}},
    bedroom1: {fit: [880,660], photo: "IMG20261103114646.jpg", label: "Bedroom 1", inside: true, floorMirror: true, roomGlass: true, exposure: 3.2,
      eye: [3.14209,1.67414,10.86541], target: [3.01186,1.73792,14.86278], fov: 1.40985},
    bedroom3: {label: "Bedroom 3", photo: "IMG20261103115005.jpg",
      eye: [5.35,4.77,14.72], target: [8.53,4.61,13.56], fov: 1.24, fit: [933,700], inside: true, roomGlass: true, exposure: 3.5,
      photoPose: {eye: [5.98,4.85516,13.3], target: [8.97112,4.84862,13.5306], fov: 1.61057}},
    neighbour: {label: "Shared wall", photo: "IMG20261108113120.jpg",
      eye: [6.9,1.55,-0.66], target: [11.825,1.86,-3.56], fov: 1.35, inside: true, fit: [800,600], exposure: 1.05},
    bedroom2: {label: "Bedroom 2", photo: "IMG-20260226-WA0069.jpg", fit: [800,600],
      eye: [5,1.8,13.60569], target: [6.40073,1.58689,16.25003], fov: 1.28, inside: true, roomGlass: true, floorMirror: true, exposure: 4.4},
    wc1: {label: "Bedroom 1 bath", photo: "IMG-20260226-WA0074.jpg", fit: [600,800],
      eye: [3.47,1.53,14.96], target: [3.49,1.12,16.78], fov: 1.64, inside: true, roomGlass: true, exposure: 4.2,
      photoPose: {eye: [3.23,1.48216,14.8], target: [3.71414,0.92261,17.70732], fov: 1.94187}},
    roof: { label: "Aerial view", eye: [-9.5, 19.6, 14.8], target: [5.2, 4.2, 9.1] },
  };
  const sectionAngles = {
    axon: { label: "Cutaway", offset: [-17,25,-13] },
    plan: { label: "Overhead", offset: [0,32,-.005] },
    front: { label: "From front", offset: [0,19,-27] },
    rear: { label: "From rear", offset: [0,19,27] },
  };
  function sectionCamera(key, level) {
    const target = [5.95, RajSee.data.levels[level] + .78, 9.5];
    const { offset } = sectionAngles[key];
    const eye = target.map((v, i) => v + offset[i]);
    const { math } = RajSee.adv;
    const back = math.norm(offset), right = math.norm(math.cross([0,1,0],back)), up = math.cross(back,right);
    const projected = [];
    for (const part of RajSee.viewParts(RajSee.model.parts,level)) {
      const center = RajSee.solids.center(part);
      for (const x of [-.5,.5]) for (const y of [-.5,.5]) for (const z of [-.5,.5]) {
        const corner = RajSee.solids.rotate(x*part.s[0], y*part.s[1], z*part.s[2], part.yaw || 0, part.tilt || 0);
        const d = math.sub(math.add(center,corner),target);
        projected.push([Math.abs(math.dot(d,right)),Math.abs(math.dot(d,up)),math.dot(d,back)]);
      }
    }
    const fov = .72, tan = Math.tan(fov/2);
    let lastAspect, distance;
    function fitDistance(aspect) {
      if (aspect === lastAspect) return distance;
      lastAspect = aspect;
      distance = projected.reduce((max,[x,y,z]) => Math.max(max,z + 1.11 * Math.max(x/aspect,y)/tan), 0);
      return distance;
    }
    return { eye, target, fov, fitDistance };
  }
  const part = (name, material, p, s) => ({ name, material, p, s, noBake: true });

  // Roadside positions are illustrative. The drive and balcony photographs confirm the objects.
  function streetDetails() {
    const lamps = [-18, 8.5, 36].flatMap(x => [
      { ...part("Streetlight pole", "context-metal", [x,-.52,-9.45], [.11,7.2,.11]), shape: "cylinder" },
      { ...part("Streetlight arm", "context-metal", [x-.64,6.75,-10.04], [1.38,.055,.055]), yaw: Math.PI/2, tilt: .17 },
      part("Streetlight head", "context-metal", [x-.075,6.83,-10.93], [.25,.105,.49]),
      part("Streetlight lens", "context-trim", [x-.055,6.817,-10.91], [.21,.013,.44])
    ]);
    const installation = [
      part("Electrical installation plinth", "context-wall", [-5.55,-.53,4.9], [1.42,.19,2.32]),
      part("Electrical equipment enclosure", "context-shadow", [-5.34,-.34,5.19], [1.04,1.31,1.76]),
      part("Electrical enclosure lid", "context-trim", [-5.39,.96,5.16], [1.14,.075,1.86]),
      part("Electrical access door", "context-wall", [-4.291,-.25,5.31], [.026,1.08,1.43]),
      part("Electrical access handle", "context-metal", [-4.253,.40,6.53], [.043,.16,.036]),
    ];
    const fence = [];
    for (const x of [-5.86,-4.0]) {
      for (const y of [-.23,1.08]) fence.push(part("Electrical fence rail", "context-metal", [x,y,4.59], [.036,.035,2.96]));
      for (let i = 0; i <= 22; i++) {
        const end = i === 0 || i === 22;
        const width = end ? .056 : .018;
        fence.push(part("Electrical fence upright", "context-metal", [x,-.47,4.59+i*.133], [width,1.67,width]));
      }
    }
    for (const z of [4.59,7.516]) {
      for (const y of [-.23,1.08]) fence.push(part("Electrical fence rail", "context-metal", [-5.86,y,z], [1.90,.035,.036]));
      for (let i = 1; i < 14; i++) fence.push(part("Electrical fence upright", "context-metal", [-5.86+i*.133,-.47,z], [.018,1.67,.018]));
    }
    return [
      ...lamps, ...installation, ...fence,
      part("Block-paved gate approach", "gate-paving", [-2.05,-.52,-10.20], [3.10,.062,5.10]),
      part("Side drive drainage channel", "shaft-dark", [-1.96,-.370, -4.94], [.058,.004,25.56]),
      part("Garden inspection cover surround", "trim", [10.94,-.091,-4.61], [.47,.021,.49]),
      part("Garden inspection cover", "metal", [10.965,-.070,-4.585], [.42,.009,.44])
    ];
  }

  // Fit the photographed low timber skirting to finished faces. Door openings split the wall solids.
  function masterSkirting() {
    const faces = {
      "First floor master side wall": [0,1], "Master dressing partition": [0,-1],
      "First floor front master wall": [2,1], "Master wall toward court": [2,-1], "Master bedroom inner wall": [2,-1]
    };
    const floor = RajSee.model.parts.find(p => p.name === "Master bedroom floor");
    const strips = [], height = .075, depth = .016;
    for (const wall of RajSee.model.parts) {
      if (!faces[wall.name] || wall.p[1] !== RajSee.data.levels.first || wall.s[1] < height) continue;
      const [axis, inward] = faces[wall.name], along = 2 - axis;
      const inset = along === 0 ? depth : 0;
      const start = Math.max(wall.p[along], floor.p[along] + inset);
      const end = Math.min(wall.p[along] + wall.s[along], floor.p[along] + floor.s[along] - inset);
      if (end <= start) continue;
      const p = [...wall.p], s = [...wall.s];
      p[axis] += inward > 0 ? wall.s[axis] : -depth;
      p[along] = start;
      s[along] = end - start; s[axis] = depth; s[1] = height;
      strips.push({ name: "Master bedroom skirting", level: "first", material: "master-floor", p, s });
    }
    return strips;
  }

  function parts() {
    // Upper cabinetry and the immediate street context are schematic render details.
    const cupboards = [
      ...Array.from({ length: 4 }, (_, i) => [11.37, 1.54, 10.55 + i*.68]),
      ...Array.from({ length: 3 }, (_, i) => [8.463, 1.54, 12.89 + i*.70]),
    ].flatMap((p, i) => {
      const right = p[0] > 10, face = p[0] + (right ? 0 : .28);
      const [x,y,z] = p;
      const cabinet = { name: "Kitchen upper cabinet " + (i + 1), material: "cabinet", p, s: [.28,.61,.657] };
      const pull = { name: "Upper cabinet pull", material: "steel", p: [face-(right ? .02 : 0),1.65,z+.56], s: [.02,.17,.022] };
      if (i === 1) return [{...cabinet, p: [x,y+.30,z], s: [.28,.31,.657]}];
      if (![0,2,4].includes(i)) return [cabinet, pull];
      // Shallow smoked inset panels suggest the photographed glazed fronts.
      return [cabinet, pull, ...[.045,.341].map(offset => ({
        name: "Upper cabinet inset", material: "cabinet-glass",
        p: [face-(right ? .006 : 0), y+.055, z+offset], s: [.006,.5,.265]
      }))];
    });
    return [
      ...RajSee.model.parts,
      ...masterSkirting(),
      ...cupboards.map(p => ({ ...p, level: "ground" })),
      part("Neighbour volume", "context-wall", [RajSee.dimensions.neighbourWall.x + RajSee.dimensions.neighbourWall.thickness,-0.48,1.75], [8.3,7.43,11.6]),
      part("Neighbour front lintel", "context-trim", [12.3,5.4,1.45], [8.62,.29,.54]),
      part("Neighbour roof coping", "context-trim", [12.23,6.93,1.59], [8.55,.14,11.92]),
      part("Neighbour recessed window", "context-shadow", [15.24,4.12,1.732], [2.06,1.19,.024]),
      part("Neighbour recessed window", "context-shadow", [18.4,4.12,1.732], [1.17,1.19,.024]),
      // The next house shows a deep shaded opening and a pale balcony from the garden.
      part("Neighbour balcony slab", "context-wall", [13.05,3.42,.42], [6.8,.20,1.34]),
      ...[13.08,19.56].map(x => part("Neighbour balcony column", "context-wall", [x,3.62,.51], [.27,1.79,.28])),
      ...Array.from({ length: 17 }, (_, i) => part("Neighbour baluster", "context-wall", [13.33+i*.38,3.62,.48], [.10,.71,.13])),
      part("Neighbour balcony rail", "context-wall", [13.08,4.33,.44], [6.75,.11,.20]),
      ...streetDetails(),
      part("Distant street volume", "context-wall", [-16,-.48,34.2], [14,4.6,10.5]),
      part("Distant roof edge", "context-trim", [-16.12,4.08,34.10], [14.22,.18,10.7]),
      part("Distant street volume", "context-wall", [22,-.48,27.5], [10,5.5,10.5]),
      part("Distant parapet", "context-trim", [21.9,4.95,27.4], [10.2,.25,10.7]),
      part("Surrounding terrain", "ground", [-108,-0.71,-110], [224,0.19,242]),
      part("Front road", "road", [-100,-0.52,-17.6], [214,0.045,7.4]),
      part("Side road", "road", [-15.4,-0.52,-10.2], [6.4,0.045,36.6]),
      part("Rear road", "road", [-15.4,-0.52,26.4], [130,0.045,6.8]),
    ];
  }
  return { cameras, sectionAngles, sectionCamera, parts };
})();
