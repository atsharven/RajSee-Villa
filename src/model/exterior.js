// Roof structures, facade, site and compound walls.
RajSee.addExterior = ({ roofHead, facade, site, boundary }, groundPlan) => {
  const { levels: L } = RajSee.data;
  const { deckBuilder } = RajSee.builder;

  roofHead.wall("Rooftop room back wall", "wall", "x", 10.29, [8.45, 11.65], [L.roof, 8.5], 0.12);
  roofHead.copies("Rooftop room side wall", "wall", [[8.45, L.roof, 6.69], [11.53, L.roof, 6.69]], [0.12, 2.04, 3.66]);
  roofHead.box("Rooftop room roof", "roof", [8.45, 8.5, 6.69], [3.2, 0.14, 3.66]);
  roofHead.box("Water tank platform", "terrace", [9.3, 8.64, 7.525], [1.45, 0.18, 1.45]);
  roofHead.box("Water tank", "tank", [9.425, 8.82, 7.65], [1.2, 1.27, 1.2], { shape: "cylinder" });
  roofHead.box("Water tank lid", "tank", [9.805, 10.09, 8.03], [0.44, 0.07, 0.44], { shape: "cylinder" });
  roofHead.wall("Rooftop room front jamb", "wall", "x", 6.75, [8.45, 11.65], [L.roof, 8.5], 0.15, [[10.48, 11.42, L.roof, 8.4]]);
  roofHead.box("Rooftop room door", "door", [10.48, L.roof, 6.7175], [0.94, 1.94, 0.065]);
  // Parapet follows each turn of the roof. The metal guard fills the opening at the front.
  const parapetEdges = [
    ["z", 8.5, 0, 1.125, 7.21],
    ["x", 0, 8.5, 9.75, 7.21],
    ["x", 0, 11.125, 11.15, 7.21],
    ["z", 11.75, 1.25, 13.575, 7.32],
    ["x", 13.575, 9.12, 11.75, 7.32],
    ["z", 9.12, 13.575, 15.875, 7.32],
    ["x", 15.875, 8.5, 9.12, 7.32],
    ["z", 8.5, 15.875, 18.77, 7.32],
    ["x", 18.77, 4.875, 8.5, 7.32],
    ["z", 4.875, 18.77, 19, 7.32],
    ["x", 19, 2.025, 4.875, 7.32],
    ["z", 2.025, 14.875, 19, 7.32],
    ["x", 14.875, 2.025, 4.875, 7.32],
    ["z", 4.875, 10.375, 14.875, 7.32],
    ["x", 10.375, 4.75, 4.875, 7.32],
    ["z", 4.75, 5.375, 10.375, 7.32],
    ["x", 5.375, 1.25, 4.75, 7.32],
    ["z", 1.25, 1.125, 5.375, 7.32]
  ];
  for (const [axis, centre, start, end, top] of parapetEdges) {
    roofHead.wall("Roof parapet", "parapet", axis, centre, [start,end], [L.roof,top], 0.14);
  }
  roofHead.row("Front roof guard rail", "metal", [9.75,6.55,-0.02], [1.375,0.035,0.04], [0,0.27,0], 3);
  roofHead.row("Front roof guard post", "metal", [9.75,L.roof,-0.025], [0.035,0.74,0.05], [0.335,0,0], 5);

  // Exterior projections and grilles.
  facade.box("Front stone surround upright", "cream", [1.125, 0, 0.66], [0.65, 5.95, 0.64]);
  facade.box("Front stone surround top", "cream", [1.125, 5.95, 0.66], [7.375, 0.85, 0.64]);
  facade.box("Front tower red accent", "red", [11.5, 0, -0.14], [0.25, 7.4, 0.06]);
  facade.box("Front tower above roof", "wall", [11.15, L.roof, -0.08], [0.67, 0.94, 1.33]);
  facade.box("Court pergola side beam", "wall", [1.225, 6.23, 5.5], [0.175, 0.22, 4.75]);
  facade.box("Court pergola support", "wall", [1.275, L.first, 10.075], [0.2, 2.93, 0.175]);
  facade.box("Master side red window sill", "red", [0.83, 3.84, 2.58], [0.47, 0.2, 2.34]);
  facade.box("Master side red window canopy", "red", [0.83, 5.72, 2.58], [0.47, 0.18, 2.34]);
  facade.box("Master side red window return", "red", [0.83, 3.84, 4.75], [0.47, 2.06, 0.17]);
  facade.box("Courtyard canopy red fascia", "red", [1.1, 6.2, 5.5], [0.125, 0.18, 4.75]);
  facade.copies("Rear side window canopy", "red", [[1.77, 2.68, 15.5], [1.77, 5.98, 15.5]], [0.27, 0.16, 3.22]);
  facade.copies("Terrace opening grille frame", "wall", [[0.05, 6.18, 10.125], [0.05, 6.18, 11.56]], [4.78, 0.2, 0.18]);
  facade.copies("Terrace opening grille frame", "wall", [[0.05, 6.18, 10.305], [4.65, 6.18, 10.305]], [0.18, 0.2, 1.255]);
  facade.box("Stepped stone relief base", "stone", [5.88, 5.97, 0.632], [1.4, 0.14, 0.028]);
  facade.box("Stepped stone relief upper panel", "stone", [6.03, 6.11, 0.634], [1.1, 0.15, 0.026]);
  facade.row("Pale inset in relief", "cream", [6.11, 6.15, 0.614], [0.105, 0.083, 0.024], [0.255, 0, 0], 4);
  facade.row("Court pergola slat", "rail", [1.24, 6.25, 6.15], [3.48, 0.13, 0.077], [0, 0, 0.57], 7);
  facade.copies("Terrace opening grille post", "wall", [[-0.01, 3.32, 10.12], [-0.01, 3.32, 11.54]], [0.28, 3.11, 0.24]);
  facade.box("Terrace frame above planter", "wall", [-0.01, 6.43, 10.12], [0.32, 0.27, 1.66]);
  facade.row("Terrace opening grille bar", "rail", [0.42, 6.24, 10.31], [0.065, 0.11, 1.24], [0.54, 0, 0], 8);
  facade.box("Rear vent shaft face", "wall", [1.42, 0, 14.88], [0.14, 2.3, 0.8]);
  facade.box("Rear vent shaft face", "wall", [1.42, 2.86, 14.88], [0.14, 3.25, 0.8]);
  facade.box("Rear vent shaft face", "wall", [1.42, 6.71, 14.88], [0.14, 0.94, 0.8]);
  facade.copies("Vent shaft jamb", "wall", [[1.42, 2.3, 14.88], [1.42, 2.3, 15.55]], [0.14, 0.56, 0.13]);
  facade.copies("Vent shaft jamb", "wall", [[1.42, 6.11, 14.88], [1.42, 6.11, 15.55]], [0.14, 0.6, 0.13]);
  facade.copies("Vent stack side return", "wall", [[1.55, 0, 14.88], [1.55, 0, 15.57]], [0.48, 7.65, 0.11]);
  // Recess backing meets the side returns and reaches the building wall.
  facade.box("Vent shaft recess backing", "shaft-dark", [1.66, 2.3, 14.99], [0.37, 0.56, 0.58]);
  facade.box("Vent shaft recess backing", "shaft-dark", [1.66, 6.11, 14.99], [0.37, 0.60, 0.58]);
  facade.box("Vent stack cap", "wall", [1.42, 7.62, 14.88], [0.64, 0.09, 0.81]);

  // Site, approaches and raised garden.
  site.box("Paved side driveway", "paving", [-2.1, -0.45, -4.9725], [2.25, 0.08, 25.7725]);
  site.box("Garden boundary path", "paving", [0.9, -0.13, -5.00437], [10.95, 0.06, 0.41437]);
  site.box("Garden right side path", "paving", [11.35, -0.13, -4.59], [0.65, 0.06, 4.19]);
  site.box("Garden side retaining curb", "trim", [1.13, -0.39, -4.63], [0.16, 0.36, 3.13]);
  site.box("Front garden apron curb", "trim", [2.31, -0.37, -0.46], [9.2, 0.38, 0.13]);
  site.box("Front entrance steps", "trim", [0.25, -0.4, -0.42], [0.31, 0.13, 1.77]);
  site.box("Front entrance steps", "trim", [0.56, -0.4, -0.42], [0.31, 0.26, 1.77]);
  site.box("Front entrance steps", "trim", [0.87, -0.4, -0.42], [0.31, 0.39, 1.77]);
  site.box("Rear path", "paving", [2.03, -0.25, 19.16], [9.89, 0.18, 1.21]);
  site.box("Side road approach paving", "paving", [-0.02, -0.43, 1.35], [1.16, 0.07, 9.02]);
  site.box("Rear side paving", "paving", [0.05, -0.43, 14.9], [1.96, 0.08, 5.49]);
  site.box("Site soil", "earth", [-2.25,-0.6,-5.1], [14.5,0.14,26.1]);
  const paving = deckBuilder(site, 0, groundPlan);
  paving("Front paved apron", "paving", [[1.18,-0.4,11.74,1.25]], 0.38);
  const yard = deckBuilder(site, -0.07, groundPlan);
  yard("Rear service paving", "paving", [[8.38,15.38,11.88,19.16]], 0.18);
  // The raised bed turns into the apron on a quarter circle.
  const garden = deckBuilder(site, -0.09);
  garden("Garden soil", "earth", [[1.19,-4.58,11.35,-1.53]] ,0.34);
  for (let i = 0; i < 13; i++) {
    const a = (i + 0.5) * Math.PI / 26;
    const x = 2.31 - 1.12 * Math.cos(a), z = -1.53 + 1.12 * Math.sin(a);
    site.box("Curved garden edging", "trim", [x-0.07,-0.38,z-0.075], [0.14,0.39,0.15], { yaw: a });
    const front = -1.53 + 1.12*Math.sin(i*Math.PI/26), rear = -1.53 + 1.12*Math.sin((i+1)*Math.PI/26);
    garden("Garden soil", "earth", [[x,front,11.35,rear]], 0.34);
  }

  // Compound walls and gates.
  boundary.box("Front utility wall", "cream", [1.25, -0.5, -5.1], [1.9, 1.75, 0.11475]);
  boundary.box("Front unfinished wall base", "boundary", [3.15, -0.5, -5.1], [9.1, 0.95, 0.11475]);
  boundary.box("Front unfinished brickwork", "brick", [3.15, 0.45, -5.1], [9.1, 0.75, 0.11475]);
  for (const [front, rear] of [[-4.94063,-4.4625], [-4.284,-1.275], [-1.0965,3], [3.28,8], [8.28,13], [13.28,18], [18.28,20.75]]) {
    boundary.box("Side compound wall", "boundary", [-2.25,-0.5,front], [0.18,1.6,rear-front]);
  }
  boundary.box("Rear compound wall", "boundary", [0.5, -0.5, 20.82], [11.57, 1.55, 0.18]);
  boundary.copies("Side boundary pier", "brick", [[-2.25, -0.5, -4.4625], [-2.25, -0.5, -1.275]], [0.28, 1.86, 0.1785]);
  boundary.row("Side boundary pier", "brick", [-2.25, -0.5, 3], [0.28, 1.86, 0.28], [0, 0, 5], 4);
  boundary.copies("Front gate pillar", "boundary", [[-2.25, -0.5, -5.1], [1, -0.5, -5.1]], [0.25, 1.95, 0.15937]);
  boundary.row("Front gate horizontal rail", "red", [-2.05, 0.04, -5.0745], [3.1, 0.035, 0.051], [0, 0.38, 0], 4);
  boundary.row("Front gate upright", "red", [-2.05, 0, -5.0745], [0.028, 1.2, 0.051], [0.27727, 0, 0], 12);
  const neighbourProfile = [
    [-4.98525, 2.3], [-1.1173, 3.1], [-0.15032, 8.4],
    [16.44947, 7.35], [17.96632, 5.6], [19.48316, 4], [21, 0]
  ];
  for (let i = 0; i < neighbourProfile.length - 1; i++) {
    const [front, height] = neighbourProfile[i], [rear] = neighbourProfile[i + 1];
    boundary.box("Neighbour boundary wall", "boundary", [12.07, -0.5, front], [0.18, height, rear - front]);
  }
  boundary.copies("Rear entrance brick pillar", "brick", [[-2.25, -0.5, 20.75], [0.18, -0.5, 20.75]], [0.32, 1.85, 0.32]);
  boundary.row("Rear boundary rail post", "rail", [0.42, 1.04, 20.86], [0.033, 0.63, 0.04], [1.15, 0, 0], 9);
  boundary.row("Rear boundary rail", "rail", [0.42, 1.19, 20.86], [9.24, 0.023, 0.04], [0, 0.19, 0], 3);
};
