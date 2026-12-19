// Upper rooms, landing and terraces. All Y coordinates here start at the finished first floor.
RajSee.addFirst = (first, facade, loungeVoid) => {
  const { first: elevation, firstCeiling } = RajSee.data.levels;
  const { landing, serviceTerrace, balcony, bedroom3 } = RajSee.dimensions;
  const fullHeight = [0, firstCeiling - elevation];
  const { casement } = RajSee.builder;

  addFrontBathroomWindow();
  first.wall("First floor front step wall", "wall", "z", 8.5, [0.08, 1.125], fullHeight, 0.16);
  RajSee.builder.rearBathroomWall(first, "First floor rear bathroom wall", "Upper rear bathroom light ", fullHeight);
  // A continuous raised edge supports the paired posts. The red side wraps the deck.
  const { lip, fasciaDepth, postHeight, setback } = balcony;
  const edge = 4.525, right = 8.5, railLeft = edge + setback, railRight = right - setback;
  const bottom = lip - fasciaDepth;
  first.box("Front balcony fascia", "red", [edge, bottom, -0.33], [right-edge, fasciaDepth, 0.13]);
  first.box("Front balcony fascia return", "red", [edge, bottom, -0.2], [0.1, fasciaDepth, 1.25]);
  first.box("Front balcony side curb", "red", [edge+0.1, 0, -0.2], [0.025, lip, 1.25]);
  // Stop the soffit at the stepped walls below rather than passing through them.
  for (const [x,z,w,d] of [[4.625,-0.2,3.875,0.12],[4.625,-0.08,1.62,1.13]]) {
    first.box("Front balcony soffit", "ceiling", [x,bottom,z], [w,-bottom-RajSee.data.levels.deckThickness,d]);
  }
  const cap = 0.055, post = postHeight-cap;
  for (const offset of [0, 0.05]) {
    first.row("Front balcony railing post", "metal", [railLeft+offset, lip, -0.28], [0.02,post,0.04], [(railRight-railLeft-0.07)/6,0,0], 7);
    first.row("Front balcony side post", "metal", [railLeft,lip,0.05+offset], [0.04,post,0.02], [0,0,0.43], 3);
  }
  for (let i=1; i<=6; i++) {
    const y = lip + i*post/6, size = i===6 ? cap : 0.013;
    first.box("Front balcony railing", "metal", [railLeft,y,-0.26-size/2], [railRight-railLeft+0.02,size,size]);
    first.box("Front balcony left return rail", "metal", [railLeft+0.02-size/2,y,-0.26+size/2], [size,size,1.31-size/2]);
    first.box("Front balcony right return rail", "metal", [railRight-0.01-size/2,y,-0.26+size/2], [size,size,0.18-size/2]);
  }

  // Partitions and the courtyard-facing windows.
  first.wall("Master dressing partition", "interior", "z", 8.5, [1.125, 5.375], fullHeight, 0.11, [[4, 5, 0, 2.15]]);
  first.wall("Dressing bathroom partition", "interior", "x", 3.25, [8.5, 11.75], fullHeight, 0.11, [[9.625, 10.55, 0, 2.15]]);
  first.wall("First bathroom inner partition", "interior", "z", 4.875, [14.955, 18.69], fullHeight, 0.11, [[14.97, 15.795, 0, 2.15], [17.3, 18.125, 0, 2.15]]);
  const { smallSill, largeSill, head: windowHead } = RajSee.dimensions.upperCourtWindows;
  first.wall("Upper courtyard back wall", "wall", "z", 4.75, [5.375, 10.375], fullHeight, 0.16, [[6.00, 6.88, smallSill, windowHead], [7.75, 9.875, largeSill, windowHead]]);
  casement(first, "Upper courtyard large window", "z", 4.75, 7.75, 9.875, largeSill, windowHead, [0,0.25,0.75,1], [largeSill,1.355,2.25,windowHead]);
  casement(first, "Upper courtyard small window", "z", 4.75, 6.00, 6.88, smallSill, windowHead, [0,0.64,1], [smallSill,2.2,windowHead], [[0,0]]);
  first.wall("Rear bathroom stacked outer wall", "wall", "x", 14.875, [2.025, 4.875], fullHeight, 0.16);

  // Access to the service terrace.
  first.wall("Study wall with terrace door", "wall", "x", 13.575, [8.5, 11.75], fullHeight, 0.16, [[9.675, 10.575, 0, 2.15]]);
  first.box("Study door to service terrace", "door", [9.675, 0, 13.52], [0.9, 2.15, 0.11]);
  first.copies("Study terrace door frame", "frame", [[9.65, 0, 13.5], [10.55, 0, 13.5]], [0.05, 2.18, 0.15]);
  first.box("Study terrace door lintel", "frame", [9.675, 2.13, 13.5], [0.9, 0.05, 0.15]);
  first.wall("Servant room terrace wall", "wall", "z", 8.5, [15.875, 18.77], fullHeight, 0.16, [[16, 16.875, 0, 2.15], [17.15, 18.45, 0.8, 2.45]]);
  first.box("Servant room door to terrace", "door", [8.445, 0, 16], [0.11, 2.15, 0.875]);
  first.wall("Servant room south wall", "interior", "x", 15.875, [4.875, 8.5], fullHeight, 0.16);
  // The pale curb in the landing photos follows both open sides of the lounge below.
  const [, frontEdge, landingEdge, rearEdge] = loungeVoid;
  const { curbWidth, curbHeight } = landing;
  first.box("Lounge void side curb", "trim", [landingEdge, 0, frontEdge], [curbWidth, curbHeight, rearEdge - frontEdge]);
  const rearWallFace = 4.95;
  first.box("Lounge void rear curb", "trim", [rearWallFace, 0, rearEdge], [landingEdge + curbWidth - rearWallFace, curbHeight, curbWidth]);
  const railBase = curbHeight, railX = landingEdge + curbWidth / 2, railZ = rearEdge + curbWidth / 2;
  for (const offset of [0, 0.05]) {
    first.row("Lounge guard side post", "rail", [railX - 0.025, railBase, frontEdge + 0.03 + offset], [0.05, 0.9, 0.018],
      [0, 0, (railZ - frontEdge - 0.11) / 4], 5);
    first.row("Lounge guard rear post", "rail", [rearWallFace + 0.04 + offset, railBase, railZ - 0.025], [0.018, 0.9, 0.05],
      [0.67, 0, 0], 3);
  }
  for (const offset of [0.14, 0.29, 0.44, 0.59, 0.74, 0.88]) {
    const section = offset === 0.88 ? 0.048 : 0.021;
    first.box("Lounge guard side rail", "rail", [railX - section / 2, railBase + offset, frontEdge], [section, section, railZ - section / 2 - frontEdge]);
    first.box("Lounge guard rear rail", "rail", [rearWallFace, railBase + offset, railZ - section / 2], [railX - rearWallFace + section / 2, section, section]);
  }
  first.wall("Rear solid exterior wall", "wall", "x", 19, [2.025, 4.875], fullHeight, 0.16);
  first.box("Servant terrace window", "glass", [8.465, 0.8, 17.15], [0.07, 1.65, 1.3]);
  first.row("Servant terrace window upright", "frame", [8.44, 0.8, 17.13], [0.11, 1.65, 0.045], [0, 0, 0.65], 3);
  first.copies("Servant terrace window rail", "frame", [[8.44, 0.78, 17.15], [8.44, 2.43, 17.15]], [0.11, 0.045, 1.3]);

  // Master suite, balcony and side window.
  first.wall("First floor neighbour wall", "wall", "z", 11.75, [0.08, 13.575], fullHeight, 0.15);
  first.wall("First floor front master wall", "wall", "x", 1.125, [1.25, 8.5], fullHeight, 0.15, [[4.65, 5.78, 0.05, 2.44], [6.04, 8.07, 0, 2.44]]);
  first.box("Master front window group glazing", "glass", [4.65, 0.05, 1.103], [1.13, 2.39, 0.044]);
  first.copies("Master front window group jamb or mullion", "frame", [[4.624, 0.05, 1.0735], [5.754, 0.05, 1.0735]], [0.052, 2.39, 0.103]);
  first.copies("Master front window group crossbar", "frame", [[4.65, 0.051, 1.0735], [4.65, 0.578, 1.0735], [4.65, 1.898, 1.0735], [4.65, 2.395, 1.0735]], [1.13, 0.044, 0.103]);
  first.box("Master balcony access glazing", "glass", [6.04, 0, 1.103], [1.14, 2.44, 0.044]);
  first.box("Master balcony access door", "door", [7.18, 0, 1.1], [0.89, 1.92, 0.05]);
  first.box("Master balcony access transom", "glass", [7.18, 1.92, 1.103], [0.89, 0.52, 0.044]);
  first.copies("Master balcony access jamb or mullion", "frame", [[6.014, 0, 1.0735], [7.154, 0, 1.0735], [8.044, 0, 1.0735]], [0.052, 2.44, 0.103]);
  first.copies("Master balcony access crossbar", "frame", [[6.04, 0.001, 1.0735], [6.04, 1.898, 1.0735], [6.04, 2.395, 1.0735]], [2.03, 0.044, 0.103]);
  first.box("Master balcony access crossbar", "frame", [6.04, 0.578, 1.0735], [1.14, 0.044, 0.103]);
  // Each balcony sidelight has paired central casements between single upper and lower lights.
  first.copies("Master balcony casement divider", "frame",
    [[5.19, 0.622, 1.0735], [6.58, 0.622, 1.0735]], [0.05, 1.276, 0.103]);
  addMasterSideWindow();
  first.wall("Master wall toward court", "wall", "x", 5.375, [1.25, 4.75], fullHeight, 0.16);
  first.wall("Master bedroom inner wall", "interior", "x", 5.375, [4.75, 8.5], fullHeight, 0.15, [[7.22, 8.14, 0, 2.16]]);

  // Terrace 02, Bedroom 3 and the landing.
  first.wall("Bedroom 3 and landing terrace wall", "wall", "z", 4.875, [10.375, 14.875], fullHeight, 0.15, [[11.98, 14.74, 0, bedroom3.openingHeight]]);
  first.box("Bedroom 3 terrace opening glazing", "glass", [4.853, 0, 11.98], [0.044, bedroom3.openingHeight, 1.85]);
  first.box("Bedroom 3 terrace opening door", "door", [4.85, 0, 13.83], [0.05, bedroom3.doorHeight, 0.91]);
  first.box("Bedroom 3 terrace opening transom", "glass", [4.853, bedroom3.doorHeight, 13.83], [0.044, bedroom3.openingHeight - bedroom3.doorHeight, 0.91]);
  first.copies("Bedroom 3 terrace opening jamb or mullion", "frame", [[4.8235, 0, 11.954], [4.8235, 0, 12.864], [4.8235, 0, 13.804], [4.8235, 0, 14.714]], [0.103, bedroom3.openingHeight, 0.052]);
  first.copies("Bedroom 3 terrace opening crossbar", "frame", [[4.8235, 0.001, 11.98], [4.8235, bedroom3.doorHeight - 0.022, 11.98], [4.8235, bedroom3.openingHeight - 0.045, 11.98]], [0.103, 0.044, 2.76]);
  first.box("Bedroom 3 terrace opening crossbar", "frame", [4.8235, 0.588, 11.98], [0.103, 0.044, 1.85]);
  first.wall("Bedroom 3 landing wall", "interior", "x", 11.375, [4.875, 8.5], fullHeight, 0.15, [[7.37, 8.35, 0, 2.16]]);
  first.wall("Study and bedroom partition", "interior", "z", 8.5, [10.375, 13.575], fullHeight, 0.15, [[10.43, 11.32, 0, 2.16]]);
  first.wall("Study wall along stair", "interior", "x", 10.375, [8.5, 11.75], fullHeight, 0.15);
  first.wall("Bedroom 3 service terrace return", "wall", "z", 9.12, [13.575, 15.875], fullHeight, 0.15);
  const recessWidth = 9.045 - 8.50, recessDepth = 15.795 - 13.655;
  first.box("Bedroom 3 recess plinth", "trim", [8.50, 0, 13.655], [recessWidth, bedroom3.plinthHeight, recessDepth]);
  first.box("Bedroom 3 recess beam", "wall", [8.50, fullHeight[1] - bedroom3.beamDrop, 13.655],
    [recessWidth, bedroom3.beamDrop, recessDepth]);
  first.wall("Recess return at service room", "wall", "x", 15.875, [8.5, 9.12], fullHeight, 0.16);
  first.wall("First bathroom dividing wall", "interior", "x", 17.125, [2.025, 4.875], fullHeight, 0.15);
  first.box("Service terrace rear parapet", "wall", [8.58, 0, 16.81], [2.21, serviceTerrace.parapetHeight, 0.14]);
  first.wall("Puja reveal beside lounge opening", "interior", "x", 7.24, [4.82, 6.48], fullHeight, 0.13);
  addTerrace02(first, facade);
  // The narrow strip beside the neighbour is guarded up to the clear spiral landing.
  first.box("Service terrace side parapet", "wall", [11.675, 0, 13.575], [0.15, serviceTerrace.parapetHeight, 3.375]);
  first.box("Service terrace outer stair return", "wall", [11.325, 0, 16.80], [0.35, serviceTerrace.parapetHeight, 0.15]);
  first.wall("Upper stair enclosure by flight", "interior", "x", 9.15, [8.46, 10.52], fullHeight, 0.15);
  first.box("Upper rear window drip hood", "wall", [8.58, 2.5, 16.02], [0.39, 0.17, 2.61]);
  first.wall("Upper bathroom and dressing rear wall", "interior", "x", 5.375, [8.5, 11.75], fullHeight, 0.15);
  first.wall("Rear upper bedroom face", "wall", "x", 18.77, [4.875, 8.5], fullHeight, 0.16);
  first.wall("Rear upper wall return", "wall", "z", 4.875, [18.77, 19], fullHeight, 0.16);
  first.wall("Rear courtyard corner return", "wall", "x", 10.375, [4.75,4.875], fullHeight, 0.16);

  function addMasterSideWindow() {
    // Viewed from the bedroom, Z increases to the right, towards the courtyard.
    const { width, projection, sillAboveFirst: sill, openingHeight } = RajSee.dimensions.masterBay;
    const rear = 5.295, front = rear - width, head = sill + openingHeight;
    const frame = 0.07, wallFace = 1.175, outside = wallFace - projection, sillBase = sill - 0.075;
    first.wall("First floor master side wall", "wall", "z", 1.25, [1.125, 5.375], fullHeight, 0.15,
      [[1.34, 1.72, 0.06, 2.51], [front, rear, sillBase, head]]);
    casement(first, "Master side corner light", "z", 1.25, 1.34, 1.72, 0.06, 2.51, [0,1], [0.06,2.51]);

    const apronBase = sill - 0.29, surroundHead = head + 0.21;
    const centre = outside + frame / 2, depth = wallFace - outside;
    first.box("Master bay lower apron", "wall", [outside, apronBase, front], [depth, sillBase - apronBase, width]);
    first.box("Master bay interior sill", "wall", [outside, sillBase, front], [1.45 - outside, sill - sillBase, width]);
    first.box("Master bay head", "wall", [outside, head, front], [depth, surroundHead - head, width]);
    first.box("Master bay front reveal", "wall", [wallFace, sill, front], [0.15, head - sill, frame]);
    first.box("Master bay rear cheek", "wall", [outside, apronBase, rear], [depth, surroundHead - apronBase, 0.16]);
    const surroundFace = outside - 0.215, surroundDepth = wallFace - surroundFace;
    const surroundFront = front - 0.16, surroundWidth = rear + 0.16 - surroundFront;
    facade.box("Master side red window sill", "red", [surroundFace, apronBase - 0.16, surroundFront], [surroundDepth, 0.16, surroundWidth]);
    facade.box("Master side red window canopy", "red", [surroundFace, surroundHead, surroundFront], [surroundDepth, 0.18, surroundWidth]);
    facade.box("Master side red window return", "red", [surroundFace, apronBase, rear], [outside - surroundFace, surroundHead - apronBase, 0.16]);

    const name = "Master side ribbon window";
    const face = (label, material, z0, z1, y0, y1, thick) =>
      first.wall(name + " " + label, material, "z", centre, [z0, z1], [y0, y1], thick);
    for (const z of [front, rear - frame]) face("jamb", "frame", z, z + frame, sill, head, frame);
    const start = front + frame, end = rear - frame, rail = 0.035;
    const rails = [sill, sill + openingHeight / 3, sill + 2 * openingHeight / 3, head - rail];
    for (const y of rails) {
      face("rail", "frame", start, end, y, y + rail, frame);
      first.wall("Master bay return rail", "frame", "x", front + frame / 2,
        [outside + frame, wallFace], [y, y + rail], frame);
    }
    first.box("Master bay return jamb", "frame", [wallFace - rail, sill, front], [rail, head - sill, frame]);
    for (const [row, divisions] of [[0,[0,.45,1]], [1,[0,.18,.72,1]], [2,[0,.45,1]]]) {
      const bottom = rails[row] + rail, top = rails[row + 1];
      first.wall("Master bay return glass", "glass", "x", front + frame / 2,
        [outside + frame, wallFace - rail], [bottom, top], 0.032);
      // The second light in each row has a thicker inset sash; its neighbours are fixed glass.
      for (let i = 0; i < divisions.length - 1; i++) {
        const left = start + divisions[i] * (end - start), right = start + divisions[i + 1] * (end - start);
        const inset = i === 1 ? 0.055 : 0;
        if (inset) {
          for (const z of [left, right - inset]) face("sash stile", "frame", z, z + inset, bottom, top, 0.06);
          for (const y of [bottom, top - inset]) face("sash rail", "frame", left + inset, right - inset, y, y + inset, 0.06);
        }
        face("glass", "glass", left + inset, right - inset, bottom + inset, top - inset, 0.032);
      }
    }
  }

  function addFrontBathroomWindow() {
    const { width, sillAboveFirst: sill, openingHeight, canopyGap, canopyProjection } = RajSee.dimensions.frontBathroom;
    const { innerX: right, frontWallZ, rightWallX } = RajSee.data.frontCorner;
    const left = right - width, head = sill + openingHeight;
    first.wall("First floor front bathroom wall", "wall", "x", 0, [8.42, rightWallX], fullHeight, 0.16, [[left, right, sill, head]]);
    const bar = 0.05, divider = left + width * (1.22 / 1.75), transom = sill + openingHeight * (0.96 / 1.47);
    function panel(name, material, x0, x1, y0, y1, depth) {
      first.box(name, material, [x0, y0, -depth / 2], [x1 - x0, y1 - y0, depth]);
    }
    for (const x of [left, divider, right - bar]) {
      panel("Upper front right window frame", "frame", x, x + bar, sill, head, 0.11);
    }
    // The broad left light has horizontal divisions. The narrow right light has a vent above it.
    for (const [x0, x1, rails] of [
      [left + bar, divider, [sill, sill + (transom - sill) / 3, sill + 2 * (transom - sill) / 3, transom, head - bar]],
      [divider + bar, right - bar, [sill, transom, head - bar]]
    ]) {
      for (const [i, y] of rails.entries()) {
        panel("Upper front right window horizontal frame", "frame", x0, x1, y, y + bar, 0.11);
        if (i === rails.length - 1) continue;
        const isVent = x0 > divider && y === transom;
        panel(isVent ? "Upper front vent panel" : "Upper front right window glass",
          isVent ? "frame" : "frosted", x0, x1, y + bar, rails[i + 1], isVent ? 0.06 : 0.044);
      }
    }
    const ventWidth = right - bar - (divider + bar);
    first.row("Upper front vent louvre", "metal", [divider + bar + 0.04, transom + 0.13, -0.05],
      [ventWidth - 0.08, 0.03, 0.02], [0, 0.065, 0], 5);

    // The projecting wall forms the right jamb. Both horizontal trims butt into its blue side.
    const trim = 0.20, canopy = head + canopyGap, surroundWidth = right - left + trim;
    first.box("Upper front accent sill", "red", [left - trim, sill - trim, frontWallZ - canopyProjection], [surroundWidth, trim, canopyProjection]);
    first.box("Upper front accent frame left", "red", [left - trim, sill, frontWallZ - canopyProjection], [trim, canopy - sill, canopyProjection]);
    first.box("Upper front accent canopy", "red", [left - trim, canopy, frontWallZ - canopyProjection], [surroundWidth, trim, canopyProjection]);
  }

  function addTerrace02(terrace, overhead) {
    const front = 10.125, frontPierEnd = 10.36, rearPierStart = 11.54, rearPierEnd = 11.78;
    const roadEdge = -0.08, insidePier = 0.27, backFace = 0.08, rearEdge = 14.795;
    const { guardHeight: guard, seatDepth, seatBodyHeight, seatCap } = RajSee.dimensions.terrace02;
    const beamBase = 2.88;
    const piers = [[front, frontPierEnd], [rearPierStart, rearPierEnd]];
    for (const [from, to] of piers) {
      terrace.box("Terrace 02 opening pier", "wall", [roadEdge, 0, from],
        [insidePier - roadEdge, beamBase, to - from]);
    }
    // The seat projects inward from the low wall between the two road-facing piers.
    // The masonry forms a continuous edge, with an open rectangular view over the planter.
    const bay = rearPierStart - frontPierEnd;
    terrace.box("Terrace 02 seat back wall", "wall", [roadEdge, 0, frontPierEnd], [backFace - roadEdge, guard, bay]);
    terrace.box("Terrace 02 masonry seat", "wall", [backFace, 0, frontPierEnd], [seatDepth, seatBodyHeight, bay]);
    terrace.box("Terrace 02 seat cap", "stone", [backFace, seatBodyHeight, frontPierEnd], [seatDepth, seatCap, bay]);
    terrace.box("Terrace 02 road parapet", "wall", [roadEdge, 0, rearPierEnd], [backFace - roadEdge, guard, rearEdge - rearPierEnd]);
    terrace.box("Terrace 02 rear parapet", "wall", [roadEdge, 0, rearEdge], [2.025 - roadEdge, guard, 0.16]);

    // The projecting cream tray is closed underneath and open at its top.
    const planter = -0.40, trayDepth = roadEdge - planter, trayHeight = 0.38, rim = 0.06;
    const trayBase = 0.56, trayWidth = rearPierEnd - front;
    terrace.box("Terrace 02 planter base", "cream", [planter, trayBase, front], [trayDepth, rim, trayWidth]);
    terrace.box("Terrace 02 planter front", "cream", [planter, trayBase + rim, front], [rim, trayHeight - rim, trayWidth]);
    terrace.copies("Terrace 02 planter end", "cream",
      [[planter + rim, trayBase + rim, front], [planter + rim, trayBase + rim, rearPierEnd - rim]],
      [trayDepth - rim, trayHeight - rim, rim]);

    const courtPostStart = 1.275, courtPostEnd = 1.475, railEnd = 4.67, railDepth = 0.05;
    const railZ = front + 0.055;
    terrace.box("Terrace 02 court end wall", "wall", [insidePier, 0, front], [courtPostStart - insidePier, guard, 0.16]);
    for (const offset of [0, 0.05]) {
      terrace.row("Terrace 02 guard post", "rail", [courtPostEnd + 0.13 + offset, 0, railZ], [0.018, guard, railDepth], [0.42, 0, 0], 7);
    }
    for (const x of [courtPostEnd, railEnd - 0.04]) {
      terrace.box("Terrace 02 guard end post", "red", [x, 0, railZ], [0.04, guard, railDepth]);
    }
    for (const offset of [0.19, 0.38, 0.57, 0.76, 0.96]) {
      terrace.box("Terrace 02 guard rail", "rail", [courtPostEnd, offset / 0.98 * guard, railZ], [railEnd - courtPostEnd, 0.032, railDepth]);
    }

    // The smaller pergola covers the planter bay. Its bars seat into both beams.
    const beamWidth = 0.18, clearFront = front + beamWidth, clearRear = rearPierEnd - beamWidth;
    const houseEdge = 4.8;
    terrace.box("Terrace 02 planter lintel", "wall", [roadEdge, beamBase, front],
      [insidePier - roadEdge, 0.52, rearPierEnd - front], { overhead: true });
    overhead.box("Terrace 02 pergola beam", "wall", [insidePier, beamBase, front], [railEnd - insidePier, 0.20, beamWidth]);
    overhead.box("Terrace 02 pergola beam", "wall", [insidePier, beamBase, clearRear], [houseEdge - insidePier, 0.20, beamWidth]);
    overhead.box("Terrace 02 pergola wall beam", "wall", [houseEdge - beamWidth, beamBase, clearFront],
      [beamWidth, 0.20, clearRear - clearFront]);
    overhead.row("Terrace 02 pergola slat", "rail", [0.45, beamBase + 0.06, clearFront],
      [0.065, 0.11, clearRear - clearFront], [0.55, 0, 0], 8);
  }
};
