// Perspective compositions use the same model coordinates as the cutaways.
RajSee.adv.scene = (() => {
  const cameras = {
    front: { label: "Front approach", exposure: 1.08, eye: [-5.4, 2.20, -14.9], target: [5.7, 2.8, 1.5] },
    roadMatch: { label: "Photo fit · road", photo: "Front from Road.jpg", eye: [11.0419,.5701,-25.2459], target: [3.745,3.863,-.708], fov: .42229, fit: [1050,634], exposure: 1.08 },
    street: { label: "From the street", photo: "Iphone Wide Front.jpeg", eye: [4.4, 1.6, -15.8], target: [5.9, 3.0, .85] },
    garden: { label: "From the front garden", photo: "Iphone Wide Front Close.jpeg", eye: [-.15, 1.54, -4.7], target: [5.75, 3.79, 1.0], inside: true, fov: 1.17, exposure: .96 },
    lawn: { label: "Garden from the balcony", photo: "IMG20261108115332.jpg", eye: [6.42, 4.91, .18], target: [6.68, -.09, -6.20], inside: true, fov: 1.20, exposure: .96 },
    entry: { label: "Front entrance and windows", eye: [3.85, 1.46, -2.65], target: [3.85, 1.28, 1.12], inside: true, fov: .85, exposure: 1.25 },
    edge: { label: "Balcony · outer border", photo: "IMG20261027175309.jpg",
      fit: [800,600], photoPose: { eye: [-.16434,1.774,-6.94909], target: [4.12624,2.31657,.05091], fov: .98 },
      eye: [1.36,1.68,-4.25], target: [6.02,3.68,.32], fov: .66, exposure: 1.16 },
    balcony: { floorMirror: true, roomGlass: true, label: "Master bedroom toward balcony", photo: "IMG20261103114800.jpg",
      fit: [800,600], photoPose: { eye: [7.56668,4.49239,5.19706], target: [6.48645,4.64686,1.19706], fov: 1.44 },
      eye: [7.46, 4.85, 4.91], target: [5.95, 4.46, 1.1], inside: true, fov: 1.14, exposure: 2.64 },
    facade: { label: "Front stone and windows", photo: "IMG20261103114234.jpg", eye: [-.65, 1.55, -4.82], target: [5.55, 2.62, 1.05], inside: true, fov: .99, exposure: 1.08 },
    side: { label: "Court-side elevation", photo: "Iphone Side.jpeg", eye: [-14, 1.75, 5.9], target: [2.7, 3.1, 9.2] },
    master: { floorMirror: true, roomGlass: true, label: "Master bedroom · side bay", photo: "IMG20261103114816.jpg", eye: [8.06948,4.69826,3.46345], target: [3.43379,4.60493,1.59217], inside: true, fov: 1.40232, fit: [933,700], exposure: 3.05 },
    bath: { label: "Master bathroom", photo: "IMG20261103114837.jpg", eye: [10.07,4.79,3.58], target: [10.14,4.34,.48], inside: true, roomGlass: true, fov: 1.24, exposure: 3.7 },
    landing: { roomGlass: true, label: "First-floor lounge landing", photo: "IMG20261103115125.jpg", eye: [7.62, 4.78, 8.76], target: [4.83, 4.40, 8.62], inside: true, fov: 1.16, exposure: 2.85 },
    court: { label: "Courtyard", photo: "Iphone Wide Side Porch.jpeg", eye: [-2.0863,.961,7.774], target: [2.7442,2.2181,8.0681], inside: true, fov: 1.6823, fit: [525,700] },
    terrace: { label: "Terrace 02", photo: "IMG20261103115018.jpg", eye: [4.42, 4.75, 12.93], target: [0.16, 4.45, 10.85], inside: true, fov: 1.12, exposure: 1.38 },
    rear: { label: "Rear overview", eye: [-2.2, 3.65, 33.6], target: [5.8, 3.45, 15.6] },
    rearStreet: { label: "From the rear street", photo: "Iphone Wide Back.jpeg", eye: [5.45, 1.63, 32.8], target: [5.6, 3.0, 16.9], fov: 1.05 },
    service: { label: "Rear service entrance", photo: "Iphone Wide Back left.jpeg", eye: [8.95, 1.56, 20.7], target: [8.45, 2.53, 16.8], inside: true, fov: 1.34, exposure: 1.05 },
    hall: { roomGlass: true, label: "Drawing / dining", photo: "IMG20261026164257.jpg", eye: [3.45, 1.55, 1.67], target: [4.83, 1.48, 5.55], inside: true, fov: 1.14, exposure: 3.1, floorMirror: true },
    lounge: { roomGlass: true, label: "Lounge", eye: [7.4, 1.56, 6.72], target: [4.05, 1.68, 8.25], inside: true, floorMirror: true, exposure: 3.3 },
    kitchen: { roomGlass: true, label: "Kitchen", photo: "IMG-20260226-WA0079.jpg", eye: [10.45, 1.58, 10.72], target: [9.92, 1.6, 15.35], fov: 1.26, inside: true, floorMirror: true, exposure: 3.85 },
    roof: { label: "Above the villa", eye: [-9.5, 19.6, 14.8], target: [5.2, 4.2, 9.1] },
  };
  const sectionAngles = {
    axon: { label: "Cutaway overview", offset: [-17,25,-13] },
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
      const handleX = p[0] > 10 ? p[0] - .015 : p[0] + .28;
      return [
        { name: "Kitchen upper cabinet " + (i + 1), material: "cabinet", p, s: [.28,.61,.657] },
        { name: "Upper cabinet pull", material: "steel", p: [handleX,1.65,p[2]+.51], s: [.02,.17,.022] },
      ];
    });
    return [
      ...RajSee.model.parts,
      ...masterSkirting(),
      ...cupboards.map(p => ({ ...p, level: "ground" })),
      part("Neighbour volume", "context-wall", [RajSee.dimensions.neighbourWall.x + 0.18,-0.48,1.75], [8.3,7.43,13.5]),
      part("Neighbour front lintel", "context-trim", [12.3,5.4,1.45], [8.62,.29,.54]),
      part("Neighbour roof coping", "context-trim", [12.23,6.93,1.59], [8.55,.14,13.82]),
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
