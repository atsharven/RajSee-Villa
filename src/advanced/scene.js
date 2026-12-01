// Perspective compositions use the same model coordinates as the cutaways.
RajSee.adv.scene = (() => {
  const cameras = {
    front: { eye: [-6.85, 3.7, -15.1], target: [5.7, 2.8, 1.5] },
    court: { eye: [-1.55, 1.64, 8.08], target: [4.5, 2.75, 8.08], inside: true, fov: 1.16 },
    terrace: { eye: [4.42, 4.75, 12.93], target: [0.16, 4.45, 10.85], inside: true, fov: 1.12, exposure: 1.38 },
    rear: { eye: [-2.2, 3.65, 33.6], target: [5.8, 3.45, 15.6] },
    hall: { eye: [3.45, 1.55, 1.67], target: [4.83, 1.48, 5.55], inside: true },
    lounge: { eye: [7.4, 1.56, 6.72], target: [4.05, 1.68, 8.25], inside: true, exposure: 2.55 },
    kitchen: { eye: [10.45, 1.58, 10.72], target: [9.63, 1.46, 15.35], inside: true, exposure: 3.08 },
    roof: { eye: [-9.5, 19.6, 14.8], target: [5.2, 4.2, 9.1] },
  };
  function parts() {
    const part = (name, material, p, s) => ({ name, material, p, s, noBake: true });
    // Upper cabinetry and the immediate street context are schematic render details.
    const cupboards = [
      ...Array.from({ length: 6 }, (_, i) => [11.37, 1.54, 11.01 + i*.68]),
      ...Array.from({ length: 3 }, (_, i) => [8.463, 1.54, 12.89 + i*.70]),
    ].flatMap((p, i) => {
      const handleX = p[0] > 10 ? p[0] - .015 : p[0] + .295;
      return [
        { name: "Kitchen upper cabinet " + (i + 1), material: "cabinet", p, s: [.28,.61,.657] },
        part("Upper cabinet pull", "steel", [handleX,1.65,p[2]+.51],[.02,.17,.022]),
      ];
    });
    return [
      ...RajSee.model.parts,
      ...cupboards,
      part("Neighbour volume", "context-wall", [12.32,-0.48,1.75], [8.3,7.73,13.5]),
      part("Neighbour front lintel", "cream", [12.3,5.4,1.45], [8.62,.29,.54]),
      part("Neighbour roof coping", "cream", [12.23,7.23,1.59], [8.55,.14,13.82]),
      part("Neighbour recessed window", "context-shadow", [15.24,4.12,1.732], [2.06,1.19,.024]),
      part("Neighbour recessed window", "context-shadow", [18.4,4.12,1.732], [1.17,1.19,.024]),
      part("Distant street volume", "context-wall", [-16,-.48,34.2], [14,4.6,10.5]),
      part("Distant roof edge", "cream", [-16.12,4.08,34.10], [14.22,.18,10.7]),
      part("Distant street volume", "context-wall", [22,-.48,27.5], [10,5.5,10.5]),
      part("Distant parapet", "cream", [21.9,4.95,27.4], [10.2,.25,10.7]),
      part("Surrounding terrain", "ground", [-108,-0.71,-110], [224,0.19,242]),
      part("Front road", "road", [-100,-0.52,-29.15], [214,0.045,24]),
      part("Side road", "road", [-20.33,-0.52,-5.15], [18,0.045,38.2]),
      part("Rear road", "road", [-20.33,-0.52,21.05], [132,0.045,12]),
    ];
  }
  return { cameras, parts };
})();
