// Floor datums and room label locations, in metres.
RajSee.data = (() => {
  const ground = 0;
  const { first, roof, deckThickness } = RajSee.dimensions.levels;
  const soffit = height => height - deckThickness;
  const levels = {
    ground, first, roof, deckThickness,
    groundCeiling: soffit(first),
    firstCeiling: soffit(roof),
    sectionHeight: 1.22
  };
  const head = RajSee.dimensions.roofHead;
  const tankTop = roof + head.clearHeight + head.slabThickness + head.platformThickness + head.tankHeight;
  const labelHeights = { ground: ground + 0.18, first: first + 0.18, roof: tankTop + 0.03 };

  const labels = {
    ground: [
      ["Dining", 2.875, 3.375],
      ["Drawing / hall", 9.125, 2.875],
      ["Bedroom 1", 2.375, 12.625],
      ["Bedroom 2", 6.375, 15.625],
      ["Kitchen", 9.875, 13],
      ["Court", 2.5, 8.125],
      ["Entry", 7.15, 6.4],
      ["Lounge", 5.75, 8.7],
      ["Toilet 01", 3.35, 15.85],
      ["Toilet 02", 3.35, 17.85],
      ["Toilet 06", 10, 6.25],
      ["Main stair", 10.55, 9.7],
      ["Small room", 9.35, 8.12],
    ],
    first: [
      ["Master bedroom", 4.875, 3.25],
      ["Bedroom 3", 6.625, 13.625],
      ["Study", 10.125, 12],
      ["Terrace 02", 2.375, 13.5],
      ["Service terrace", 10.125, 15.125],
      ["Servant room", 6.625, 17.875],
      ["Spiral stair", 10.825, 17.875],
      ["Puja", 5.625, 6.3],
      ["Lounge below", 5.63, 8.8],
      ["Toilet 03", 3.4, 15.9],
      ["Toilet 04", 3.4, 18],
      ["Toilet 05", 10, 1.8],
      ["Dress", 10, 4.25],
      ["Stair opening", 10.9, 8.2],
      ["Court below", 2.6, 7.9],
    ],
    roof: [
      ["Tank above stair head", 10.025, 8.25],
    ],
  };

  // Shared contact plane for the window jamb, its surround and the front roof guard.
  const frontWallZ = -0.08, rightWallX = RajSee.dimensions.neighbourWall.x;
  const tower = RajSee.dimensions.frontTower;
  const frontCorner = { frontWallZ, rightWallX, innerX: rightWallX - tower.width, noseZ: frontWallZ - tower.projection };
  return { levels, labels, labelHeights, frontCorner };
})();
