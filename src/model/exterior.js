// Roof structures, facade, site and compound walls.
RajSee.addExterior = ({ roofHead, facade, site, boundary }, groundPlan) => {
  const { levels: L } = RajSee.data;
  const { roofHead: head, roofParapet, yard: gardenDimensions, boundary: walls } = RajSee.dimensions;
  const { roofGuard, frontTower, rearRail, frontStone, neighbourWall } = RajSee.dimensions;
  const { innerX, noseZ, rightWallX, frontWallZ } = RajSee.data.frontCorner;
  const footprint = [innerX, noseZ, rightWallX, frontWallZ];
  const { deckBuilder } = RajSee.builder;

  const headTop = L.roof + head.clearHeight, platformBase = headTop + head.slabThickness;
  const tankBase = platformBase + head.platformThickness;
  roofHead.wall("Rooftop room back wall", "wall", "x", 10.29, [8.45, 11.65], [L.roof, headTop], 0.12);
  roofHead.copies("Rooftop room side wall", "wall", [[8.45, L.roof, 6.825], [11.53, L.roof, 6.825]], [0.12, head.clearHeight, 10.23 - 6.825]);
  roofHead.box("Rooftop room roof", "roof", [8.45, headTop, 6.69], [3.2, head.slabThickness, 3.66]);
  roofHead.box("Water tank platform", "terrace", [9.3, platformBase, 7.525], [1.45, head.platformThickness, 1.45]);
  roofHead.box("Water tank", "tank", [10.025 - head.tankDiameter / 2, tankBase, 8.25 - head.tankDiameter / 2], [head.tankDiameter, head.tankHeight, head.tankDiameter], { shape: "cylinder" });
  roofHead.box("Water tank lid", "tank", [9.805, tankBase + head.tankHeight, 8.03], [0.44, head.lidThickness, 0.44], { shape: "cylinder" });
  roofHead.wall("Rooftop room front jamb", "wall", "x", 6.75, [8.45, 11.65], [L.roof, headTop], 0.15, [[10.48, 11.42, L.roof, L.roof + 1.94]]);
  roofHead.box("Rooftop room door", "door", [10.48, L.roof, 6.7175], [0.94, 1.94, 0.065]);
  // Parapet follows each turn of the roof. The metal guard fills the opening at the front.
  const frontTop = L.roof + roofParapet.front, parapetTop = L.roof + roofParapet.typical;
  const parapetEdges = [
    ["z", 8.5, 0, 0.66, frontTop],
    ["x", 0, 8.5, 9.75, frontTop],
    ["z", 11.75, 1.25, 13.575, parapetTop],
    ["x", 13.575, 9.12, 11.75, parapetTop],
    ["z", 9.12, 13.575, 15.875, parapetTop],
    ["x", 15.875, 8.5, 9.12, parapetTop],
    ["z", 8.5, 15.875, 18.77, parapetTop],
    ["x", 18.77, 4.875, 8.5, parapetTop],
    ["z", 4.875, 18.77, 19, parapetTop],
    ["x", 19, 2.025, 4.875, parapetTop],
    ["z", 2.025, 14.875, 19, parapetTop],
    ["x", 14.875, 2.025, 4.875, parapetTop],
    ["z", 4.875, 10.375, 14.875, parapetTop],
    ["x", 10.375, 4.75, 4.875, parapetTop],
    ["z", 4.75, 5.375, 10.375, parapetTop],
    ["x", 5.375, 1.25, 4.75, parapetTop],
    ["z", 1.25, 1.30, 5.375, parapetTop]
  ];
  for (const [axis, centre, start, end, top] of parapetEdges) {
    roofHead.wall("Roof parapet", "parapet", axis, centre, [start,end], [L.roof,top], 0.14);
  }
  const guardSpan = innerX - 9.75;
  roofHead.row("Front roof guard rail", "metal", [9.75,L.roof + 0.09,-0.02], [guardSpan,0.035,0.04], [0,(roofGuard.height - 0.125) / (roofGuard.railCount - 1),0], roofGuard.railCount);
  roofHead.row("Front roof guard post", "metal", [9.75,L.roof,-0.025], [0.035,roofGuard.height,0.05], [(guardSpan - 0.035) / 4,0,0], 5);

  // Exterior projections and grilles.
  // The master wall steps forward from the ground-floor hall. Stone stops at each exterior face.
  facade.box("Front stone surround upright", "cream", [1.125, 0, 0.66], [0.65, L.groundCeiling, 1.17 - 0.66]);
  facade.box("Front stone surround upright", "cream", [1.125, L.groundCeiling, 0.66], [0.65, frontStone.bottom - L.groundCeiling, 1.05 - 0.66]);
  facade.box("Front stone pier return", "cream", [1.125, L.groundCeiling, 1.05], [0.05, L.deckThickness, 0.12]);
  facade.box("Front stone surround top", "cream", [1.125, frontStone.bottom, 0.66], [7.375, frontStone.top - frontStone.bottom, 1.05 - 0.66]);
  facade.box("Front stone roof return", "cream", [1.125, L.roof, 1.05], [7.375, frontStone.top - L.roof, 0.25]);
  // The street-facing end is red paint on the same masonry that forms the window reveal.
  const towerBase = -0.46;
  facade.box("Projecting right front wall", "wall", [innerX, towerBase, noseZ],
    [frontTower.width, L.roof + frontTower.rise - towerBase, frontTower.projection], { frontPaint: "red" });
  facade.box("Front tower above roof", "wall", [innerX, L.roof, frontWallZ],
    [frontTower.width, frontTower.rise, 1.25 - frontWallZ]);
  facade.box("Court pergola side beam", "wall", [1.225, L.roof - 0.23, 5.455], [0.25, 0.22, 4.67]);
  facade.box("Court pergola support", "wall", [1.275, L.first, 10.075], [0.2, L.roof - 0.23 - L.first, 0.175]);
  facade.box("Courtyard canopy red fascia", "red", [1.1, L.roof - 0.26, 5.455], [0.125, 0.18, 4.67]);
  facade.copies("Rear side window canopy", "red", [[1.77, 2.68, 15.68], [1.77, L.first + 2.68, 15.68]], [1.945 - 1.77, 0.16, 18.72 - 15.68]);
  facade.row("Court pergola slat", "rail", [1.475, L.roof - 0.21, 6.15], [3.245, 0.13, 0.077], [0, 0, 0.57], 7);
  facade.box("Rear vent shaft face", "wall", [1.42, 0, 14.88], [0.14, 2.3, 0.8]);
  facade.box("Rear vent shaft face", "wall", [1.42, 2.86, 14.88], [0.14, L.roof - 0.35 - 2.86, 0.8]);
  facade.box("Rear vent shaft face", "wall", [1.42, L.roof + 0.25, 14.88], [0.14, 0.94, 0.8]);
  facade.copies("Vent shaft jamb", "wall", [[1.42, 2.3, 14.88], [1.42, 2.3, 15.55]], [0.14, 0.56, 0.13]);
  facade.copies("Vent shaft jamb", "wall", [[1.42, L.roof - 0.35, 14.88], [1.42, L.roof - 0.35, 15.55]], [0.14, 0.6, 0.13]);
  facade.copies("Vent stack side return", "wall", [[1.55, 0, 14.88], [1.55, 0, 15.57]], [0.48, L.roof + 1.19, 0.11]);
  // Recess backing meets the side returns and reaches the building wall.
  facade.box("Vent shaft recess backing", "shaft-dark", [1.66, 2.3, 14.99], [0.37, 0.56, 0.58]);
  facade.box("Vent shaft recess backing", "shaft-dark", [1.66, L.roof - 0.35, 14.99], [0.37, 0.60, 0.58]);
  facade.box("Vent stack cap", "wall", [1.42, L.roof + 1.16, 14.88], [0.64, 0.09, 0.81]);

  // Site, approaches and raised garden.
  site.box("Paved side driveway", "paving", [-2.1, -0.45, -4.9725], [2.25, 0.08, 25.7725]);
  site.box("Garden boundary path", "paving", [0.9, -0.13, -5.00437], [rightWallX - .9, 0.06, 0.41437]);
  const sidePath = deckBuilder(site, -0.07, [footprint]);
  sidePath("Garden right side path", "paving", [[11.35, -4.59, rightWallX, -0.4]], 0.06);
  site.box("Garden side retaining curb", "trim", [1.13, -0.39, -4.63], [0.16, 0.36, 3.13]);
  site.box("Front garden apron curb", "trim", [2.31, -0.37, -0.46], [innerX - 2.31, 0.38, 0.13]);
  site.box("Front entrance steps", "trim", [0.25, -0.4, -0.42], [0.31, 0.13, 1.77]);
  site.box("Front entrance steps", "trim", [0.56, -0.4, -0.42], [0.31, 0.26, 1.77]);
  site.box("Front entrance steps", "trim", [0.87, -0.4, -0.42], [0.31, 0.39, 1.77]);
  site.box("Rear path", "paving", [2.03, -0.25, 19.16], [rightWallX - 2.03, 0.18, 1.21]);
  site.box("Side road approach paving", "paving", [-0.02, -0.43, 1.35], [1.16, 0.07, 9.02]);
  site.box("Rear side paving", "paving", [0.05, -0.43, 14.9], [1.96, 0.08, 5.49]);
  site.box("Site soil", "earth", [-2.25,-0.6,-5.1], [rightWallX + 2.25,0.14,26.1]);
  const paving = deckBuilder(site, 0, [...groundPlan, footprint]);
  paving("Front paved apron", "paving", [[1.18,-0.4,11.74,1.25]], 0.38);
  const yard = deckBuilder(site, -0.07, groundPlan);
  yard("Rear service paving", "paving", [[8.38,15.38,rightWallX,19.16]], 0.18);
  // The raised bed turns into the apron on a quarter circle.
  const garden = deckBuilder(site, -0.09, [footprint]);
  garden("Garden soil", "earth", [[1.29,-4.58,11.35,-1.53]] ,0.34);
  for (let i = 0; i < 13; i++) {
    const a = (i + 0.5) * Math.PI / 26;
    const x = 2.31 - gardenDimensions.gardenRadius * Math.cos(a), z = -1.53 + gardenDimensions.gardenRadius * Math.sin(a);
    site.box("Curved garden edging", "trim", [x-0.07,-0.38,z-0.075], [0.14,0.39,0.15], { yaw: a });
    const front = -1.53 + gardenDimensions.gardenRadius * Math.sin(i*Math.PI/26), rear = -1.53 + gardenDimensions.gardenRadius * Math.sin((i+1)*Math.PI/26);
    garden("Garden soil", "earth", [[x,front,11.35,rear]], 0.34);
  }

  // Compound walls and gates.
  boundary.wall("Front utility wall", "stone", "x", -5.042625, [1.25, 3.15], [-0.5, walls.utilityHeight - 0.5],
    0.11475, [[1.91, 2.22, 0.58, 0.93]]);
  boundary.box("Recessed utility meter panel", "shaft-dark", [1.91, 0.58, -5.055], [0.31, 0.35, 0.06]);
  boundary.box("Front compound wall", "boundary", [3.15, -0.5, -5.1], [rightWallX - 3.15, walls.frontHeight, 0.11475]);
  for (const [front, rear] of [[-4.94063,-4.4625], [-4.284,-1.275], [-1.0965,20.75]]) {
    boundary.box("Side compound wall", "boundary", [-2.25,-0.5,front], [0.18,walls.sideHeight,rear-front]);
  }
  boundary.box("Rear compound wall", "boundary", [0.5, -0.5, 20.82], [neighbourWall.x - 0.5, walls.rearHeight, 0.18]);
  boundary.copies("Side boundary pier", "brick", [[-2.25, -0.5, -4.4625], [-2.25, -0.5, -1.275]], [0.28, 1.86, 0.1785]);
  boundary.copies("Front gate pillar", "stone", [[-2.25, -0.5, -5.1], [1, -0.5, -5.1]], [0.25, walls.utilityHeight, 0.15937]);
  // November configuration, before the photographed two-leaf gate was moved to the rear.
  const { height, railCount, bottom, wideLeafShare } = RajSee.dimensions.historicGate;
  const gateLeft = -2, gateRight = 1, joint = gateLeft + (gateRight - gateLeft) * wideLeafShare;
  for (const [left, right] of [[gateLeft, joint - 0.01], [joint + 0.01, gateRight]]) {
    const leafWidth = right - left, bar = 0.032;
    boundary.row("Front gate horizontal rail", "red", [left, bottom, -5.075], [leafWidth, bar, 0.05],
      [0, (height - bar) / (railCount - 1), 0], railCount);
    for (const offset of [0, leafWidth * 0.46, leafWidth * 0.46 + 0.06, leafWidth - bar]) {
      boundary.box("Front gate upright", "red", [left + offset, bottom, -5.075], [bar, height, 0.05]);
    }
  }
  // The garden steps up towards the tower. Behind the spiral the top falls in one plane.
  const { thickness, frontTop: gardenTop, sideTop, frontStepZ, flankTop, slopeStartZ } = neighbourWall;
  const flank = (start, end, top, options) => boundary.box("Neighbour boundary wall", "boundary",
    [rightWallX, -0.5, start], [thickness, top + 0.5, end - start], options);
  flank(-5.1, frontStepZ, gardenTop);
  flank(frontStepZ, frontWallZ, sideTop);
  flank(frontWallZ, slopeStartZ, flankTop);
  flank(slopeStartZ, 21, flankTop, { shape: "slope" });
  // The two wire runs follow the same fall as the rear masonry.
  const run = 21 - slopeStartZ, fall = flankTop - neighbourWall.rearTop;
  const wireX = rightWallX + thickness / 2, length = Math.hypot(run, fall);
  for (const sign of [-1,1]) {
    for (let i=0; i<=5; i++) {
      boundary.box("Neighbour wire bracket", "metal", [wireX+sign*.053-.132,flankTop+.108-i*fall/5,slopeStartZ+i*run/5-.012],
        [.264,.024,.024], {tilt:sign*1.15});
    }
    boundary.box("Neighbour sloping wire", "metal", [wireX+sign*.11-length/2,flankTop-fall/2+.226,slopeStartZ+run/2-.005],
      [length,.01,.01], {yaw:-Math.PI/2,tilt:-Math.atan2(fall,run)});
  }
  const guardLength = frontWallZ - frontStepZ;
  boundary.row("Neighbour garden guard post", "trim", [rightWallX+.05,sideTop,frontStepZ], [.08,.68,.07],
    [0,0,(guardLength-.07)/10], 11);
  boundary.box("Neighbour garden guard cap", "trim", [rightWallX+.03,sideTop+.68,frontStepZ], [.12,.08,guardLength]);
  boundary.copies("Rear entrance brick pillar", "brick", [[-2.25, -0.5, 20.75], [0.18, -0.5, 20.75]], [0.32, 1.85, 0.32]);
  const rearRailBase = walls.rearHeight - 0.5, rearSpan = rearRail.end - rearRail.start;
  boundary.row("Rear boundary rail post", "rail", [rearRail.start, rearRailBase, 20.86], [0.033, 0.63, 0.04],
    [(rearSpan - 0.033) / (rearRail.posts - 1), 0, 0], rearRail.posts);
  boundary.row("Rear boundary rail", "rail", [rearRail.start, rearRailBase + 0.15, 20.86], [rearSpan, 0.023, 0.04], [0, 0.19, 0], 3);
};
