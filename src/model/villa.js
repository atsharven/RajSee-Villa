// X runs from the side road to the neighbour, Y is up, and Z runs from front to rear.
// Coordinates describe the existing villa. Finish choices live in finishes.js.
RajSee.model = (() => {
  const { stairs, spiral: spiralDimensions } = RajSee.dimensions;
  const { levels, labels } = RajSee.data;
  const { createBuilder, deckBuilder } = RajSee.builder;
  const { parts, floor } = createBuilder();

  const ground = floor("ground"), first = floor("first"), roof = floor("roof");
  const site = floor("site"), boundary = floor("boundary"), facade = floor("facade");
  const roofHead = floor("roof-head"), spiral = floor("spiral");

  // Plan rectangles use [left, front, right, rear]. Bands include the exterior wall thickness.
  const groundPlan = [
    [6.245, -0.08, 11.825, 1.17], [1.175, 1.17, 11.825, 5.575],
    [4.67, 5.575, 11.825, 10.3], [-0.02, 10.3, 11.825, 14.955],
    [1.945, 14.955, 11.825, 16.95], [1.945, 16.95, 8.45, 19.08]
  ];
  const upperPlan = [
    [8.42, -0.08, 11.825, 1.05], [1.175, 1.05, 11.825, 5.455],
    [4.67, 5.455, 11.825, 10.375], [4.8, 10.375, 11.825, 13.655],
    [4.8, 13.655, 9.195, 14.795], [1.945, 14.795, 9.195, 15.955],
    [1.945, 15.955, 8.58, 18.85], [1.945, 18.85, 4.955, 19.08]
  ];
  // These rectangles are the clear headroom for the two turning stair flights.
  const stairWell = [[10.54, 7.41, 11.58, 9.25], [9.17, 9.25, 11.58, 10.23]];
  const loungeVoid = [4.83, 7.24, 6.385, 10.375];

  const groundDeck = deckBuilder(ground, levels.ground);
  groundDeck("Ground floor slab", "floor", groundPlan);
  const walkwayEdge = RajSee.dimensions.courtEntry.doorJambX;
  groundDeck("Court inner walkway", "paving", [[walkwayEdge,5.5,4.75,10.375]], 0.33);
  groundDeck("Court dining-side walkway", "paving", [[1.18,5.5,walkwayEdge,6.69]], 0.33);
  groundDeck("Court bedroom threshold", "paving", [[1.12,10.29,walkwayEdge,10.375]], 0.33);
  const upperDeck = deckBuilder(first, levels.first, [...stairWell, loungeVoid]);
  upperDeck("Master bedroom floor", "master-floor", [[1.325, 1.20, 8.445, 5.295]]);
  upperDeck("Dressing room floor", "master-floor", [[8.555, 3.305, 11.675, 5.30]]);
  upperDeck("First floor slab", "floor", upperPlan);
  upperDeck("Terrace 02", "terrace", [[-0.08,10.125,4.875,14.955]]);
  upperDeck("Service terrace", "terrace", [[8.5,13.575,11.825,16.95]]);
  upperDeck("Rear stair landing", "terrace", [[10.79,16.95,11.325,17.06]]);
  upperDeck("Front balcony slab", "terrace", [[4.625,-0.2,8.5,1.125]]);
  upperDeck("Roof over ground-floor setbacks", "terrace", groundPlan);
  deckBuilder(roof, levels.roof, stairWell)("Roof slab", "roof", upperPlan);

  function mainStair(level, base, top) {
    const rise = (top - base) / stairs.risers;
    const firstGoing = (10.55 - 8.48) / stairs.firstRunRisers;
    const secondGoing = 1.84 / (stairs.risers - stairs.firstRunRisers);
    for (let i = 0; i < stairs.risers; i++) {
      const tread = base + rise * (i + 1);
      const depth = Math.min(tread - base, i < stairs.firstRunRisers ? 0.29 : 0.25);
      if (i < stairs.firstRunRisers) {
        level.box("Main stair first flight", "stair", [8.48 + i * firstGoing, tread - depth, 9.26], [firstGoing, depth, 0.92], { stair: true });
      } else {
        // The first tread meets the turning landing at Z = 9.26.
        const step = i - stairs.firstRunRisers;
        const run = secondGoing + (step === 0 ? 0.01 : 0);
        level.box("Main stair second flight", "stair", [10.57, tread - depth, 9.25 - (step + 1) * secondGoing], [0.93, depth, run],
          { stair: true, arrivalFlight: true });
      }
    }
    level.box("Main stair landing", "stair", [10.55, base + stairs.firstRunRisers * rise - 0.29, 9.26], [1, 0.29, 0.92], { stair: true });
  }
  mainStair(ground, levels.ground, levels.first);
  mainStair(first, levels.first, levels.roof);

  function rearSpiral() {
    const cx = 10.825, cz = 17.875, steps = spiralDimensions.treads;
    spiral.box("Rear spiral centre pole", "metal", [cx - 0.055, -0.07, cz - 0.055], [0.11, levels.first + 0.77, 0.11], { shape: "cylinder" });
    let previous;
    for (let i = 0; i < steps; i++) {
      const angle = 0.65 - i * 1.75 * Math.PI / (steps - 1);
      const y = -0.07 + i * (levels.first + 0.07 - 0.055) / (steps - 1);
      const x = Math.cos(angle), z = -Math.sin(angle);
      spiral.box("Rear spiral tread", "steel", [cx + 0.405*x - 0.415, y, cz + 0.405*z - 0.105],
        [0.83, 0.055, 0.21], { yaw: angle });
      const rail = [cx + 0.747*x, y + spiralDimensions.guardHeight, cz + 0.747*z];
      if (i % 2 === 0 || i === steps - 1) {
        spiral.box("Rear spiral railing post", "metal", [rail[0] - 0.023, y, rail[2] - 0.023], [0.046, spiralDimensions.guardHeight, 0.046]);
      }
      if (previous) {
        const [dx,dy,dz] = rail.map((v,k) => v - previous[k]);
        const length = Math.hypot(dx,dy,dz);
        const mid = rail.map((v,k) => (v + previous[k]) / 2);
        spiral.box("Rear spiral handrail", "metal", [mid[0]-length/2, mid[1]-0.024, mid[2]-0.024],
          [length,0.048,0.048], { yaw: Math.atan2(-dz,dx), tilt: Math.asin(dy/length) });
      }
      previous = rail;
    }
  }
  rearSpiral();

  RajSee.addGround(ground);
  RajSee.addFirst(floor("first", levels.first), floor("facade", levels.first), loungeVoid);
  RajSee.addExterior({ roofHead, facade, site, boundary }, groundPlan);

  return { parts, levels, labels };
})();
