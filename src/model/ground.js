// Ground floor, courtyard and rear service bay.
RajSee.addGround = ground => {
  const { ground: floorY, groundCeiling: ceilingY } = RajSee.data.levels;
  const { hallOpening, hallCeilings, bedroomSide, lobby, kitchen, rearEntry, rightDoor, court } = RajSee.dimensions;
  const fullHeight = [floorY, ceilingY];
  const { casement } = RajSee.builder;

  // Keep the full 13 ft 6 in entrance beside the stone upright. The centre pane is undivided.
  const entryLeft = 1.79, entryRight = entryLeft + hallOpening.width, entryHead = hallOpening.height;
  const doorLeft = entryRight - hallOpening.doorFrameWidth, doorHead = 2.1336, sideEnd = entryLeft + 1.07;
  ground.wall("Front hall wall", "wall", "x", 1.25, [1.25, 6.325], fullHeight, 0.16, [[entryLeft, entryRight, 0, entryHead]]);
  ground.wall("Front drawing wall", "wall", "x", 0, [6.325, 11.75], fullHeight, 0.16, [[9.3, 11.05, 0, rightDoor.openingHeight]]);
  ground.wall("Front step in wall", "wall", "z", 6.325, [0, 1.25], fullHeight, 0.16);
  ground.wall("Bedroom garden wall", "wall", "z", 0.61, [10.375, 14.875], fullHeight, 0.16, [[12.875, 14.25, bedroomSide.sill, bedroomSide.head]]);
  ground.wall("Bedroom side return", "wall", "x", 14.875, [0.61, 2.025], fullHeight, 0.16);
  ground.wall("Bathroom outer wall", "wall", "z", 2.025, [14.875, 19], fullHeight, 0.16, [[15.8, 16.55, 1.5, 2.25], [17.675, 18.425, 1.5, 2.25]]);
  casement(ground, "Bedroom side window", "z", 0.61, 12.875, 14.25, bedroomSide.sill, bedroomSide.head, [0,0.5,1], [bedroomSide.sill,bedroomSide.head - 0.4,bedroomSide.head]);
  casement(ground, "Rear bathroom light 1", "z", 2.025, 17.675, 18.425, 1.5, 2.25, [0,0.5,1], [1.5,1.85,2.25]);
  casement(ground, "Rear bathroom light 2", "z", 2.025, 15.8, 16.55, 1.5, 2.25, [0,0.5,1], [1.5,1.85,2.25]);

  // Front doors, sidelights and transoms.
  ground.box("Existing front glazing", "glass", [entryLeft, 0, 1.115], [doorLeft - entryLeft, doorHead, 0.06]);
  ground.box("Existing front door", "front-door", [doorLeft, 0, 1.115], [entryRight - doorLeft, doorHead, 0.06]);
  ground.box("Existing front transom", "glass", [entryLeft, doorHead, 1.115], [entryRight - entryLeft, entryHead - doorHead, 0.06]);
  for (const x of [entryLeft, sideEnd - 0.02, doorLeft - 0.02, entryRight - 0.04]) {
    ground.box("Existing front upright", "frame", [x, 0, 1.1], [0.04, entryHead, 0.09]);
  }
  for (const y of [0, doorHead - 0.025, entryHead - 0.05]) {
    ground.box("Existing front rail", "frame", [entryLeft, y, 1.1], [entryRight - entryLeft, 0.05, 0.09]);
  }
  ground.box("Entrance sidelight crossbar", "frame", [entryLeft, 0.745, 1.1], [sideEnd - entryLeft, 0.05, 0.09]);
  ground.box("Entrance sidelight divider", "frame", [entryLeft + 0.51, 0.795, 1.1], [0.05, doorHead - 0.795, 0.09]);
  ground.box("Existing right door", "front-door", [10, 0, -0.135], [1.05, rightDoor.leafHeight, 0.06]);
  ground.box("Existing right sidelight", "glass", [9.3, 0, -0.135], [0.7, rightDoor.leafHeight, 0.06]);
  ground.box("Existing right transom", "glass", [9.3, rightDoor.leafHeight, -0.135], [1.75, rightDoor.openingHeight - rightDoor.leafHeight, 0.06]);
  ground.copies("Right opening frame", "frame", [[9.2825, 0, -0.15], [9.9825, 0, -0.15], [11.0325, 0, -0.15]], [0.035, rightDoor.openingHeight, 0.09]);
  ground.copies("Right opening frame rail", "frame", [[9.3, rightDoor.leafHeight - 0.025, -0.15], [9.3, rightDoor.openingHeight - 0.025, -0.15]], [1.75, 0.05, 0.09]);

  // Partitions and openings around the courtyard.
  ground.wall("Ground bedroom 1 partition", "interior", "z", 4.75, [10.375, 14.875], fullHeight, 0.11, [[10.95, 11.875, 0, 2.15]]);
  ground.wall("Ground toilet 1 partition", "interior", "x", 14.875, [2.025, 4.75], fullHeight, 0.11, [[3, 3.875, 0, 2.15]]);
  ground.wall("Ground guest WC front wall", "interior", "x", 5.5, [8.375, 11.75], fullHeight, 0.11);
  ground.wall("Courtyard back wall", "wall", "z", 4.75, [5.5, 10.375], fullHeight, 0.16, [[6, 6.925, 0, 2.35], [7.675, 9.875, court.largeSill, court.largeHead]]);
  casement(ground, "Ground courtyard large window", "z", 4.75, 7.675, 9.875, court.largeSill, court.largeHead, [0,0.25,0.75,1], [court.largeSill,0.84,court.largeHead - 0.4,court.largeHead], [[0,1],[2,1]]);
  ground.box("Ground courtyard side door", "door", [4.69, 0, 6], [0.12, 2.1, 0.925]);
  ground.box("Courtyard door upper glass glazing", "glass", [4.715, 2.1, 6], [0.07, 0.25, 0.925]);
  ground.wall("Kitchen stair enclosure (approximate)", "interior", "x", 10.375, [8.375, 11.75], fullHeight, 0.11);
  ground.wall("Rear service side wall", "wall", "z", 8.37, [16.95, 19], fullHeight, 0.16, [[17.32, 18.3, 0.8, 2.35]]);
  ground.box("Rear service side window", "glass", [8.33, 0.8, 17.32], [0.07, 1.55, 0.98]);
  ground.copies("Rear service side window upright", "frame", [[8.31, 0.8, 17.3], [8.31, 0.8, 17.77], [8.31, 0.8, 18.28]], [0.11, 1.55, 0.045]);
  ground.copies("Rear service side window rail", "frame", [[8.31, 0.78, 17.32], [8.31, 2.33, 17.32]], [0.11, 0.045, 0.98]);
  ground.wall("Dining side wall", "wall", "z", 1.25, [1.25, 5.5], fullHeight, 0.15, [[1.34, 1.72, 0, 2.54]]);
  ground.box("Dining narrow corner light glazing", "glass", [1.228, 0, 1.34], [0.044, 2.54, 0.38]);
  ground.copies("Dining narrow corner light jamb or mullion", "frame", [[1.1985, 0, 1.314], [1.1985, 0, 1.694]], [0.103, 2.54, 0.052]);
  ground.copies("Dining narrow corner light crossbar", "frame", [[1.1985, 0.001, 1.34], [1.1985, 2.078, 1.34], [1.1985, 2.495, 1.34]], [0.103, 0.044, 0.38]);
  ground.wall("Neighbour side wall", "wall", "z", 11.75, [0, 16.95], fullHeight, 0.15);
  ground.wall("Hall to entry lobby wall", "interior", "x", 5.5, [4.75, 8.375], fullHeight, 0.15, [[4.93, 5.95, 0, 2.19], [6.77, 7.7, 0, 2.19]]);
  ground.box("Dining soffit", "ceiling", [1.325, hallCeilings.dining, 1.33], [5, ceilingY - hallCeilings.dining, 4.095], { overhead: true });
  ground.box("Drawing soffit", "ceiling", [6.405, hallCeilings.drawing, 0.08], [5.27, ceilingY - hallCeilings.drawing, 1.25], { overhead: true });
  ground.box("Drawing soffit", "ceiling", [6.325, hallCeilings.drawing, 1.33], [5.35, ceilingY - hallCeilings.drawing, 4.095], { overhead: true });
  ground.wall("Court facing dining", "wall", "x", 5.5, [1.25, 4.75], fullHeight, 0.15, [[1.58, 4.56, 0.025, 2.64]]);
  ground.box("Dining glazed court opening glazing", "glass", [1.58, 0.025, 5.478], [2.98, 2.615, 0.044]);
  ground.copies("Dining glazed court opening jamb or mullion", "frame", [[1.554, 0.025, 5.4485], [2.034, 0.025, 5.4485], [4.094, 0.025, 5.4485], [4.534, 0.025, 5.4485]], [0.052, 2.615, 0.103]);
  ground.copies("Dining glazed court opening crossbar", "frame", [[1.58, 0.026, 5.4485], [1.58, 2.078, 5.4485], [1.58, 2.595, 5.4485]], [2.98, 0.044, 0.103]);
  ground.wall("Bedroom court wall", "wall", "x", 10.375, [0, 4.75], fullHeight, 0.15, [[2.94, 4.6, 0, 2.54]]);
  ground.box("Bedroom 1 court entry glazing", "glass", [2.94, 0, 10.353], [0.7, 2.54, 0.044]);
  ground.box("Bedroom 1 court entry door", "door", [3.64, 0, 10.35], [0.96, 2.03, 0.05]);
  ground.box("Bedroom 1 court entry transom", "glass", [3.64, 2.03, 10.353], [0.96, 0.51, 0.044]);
  ground.copies("Bedroom 1 court entry jamb or mullion", "frame", [[2.914, 0, 10.3235], [3.614, 0, 10.3235], [4.574, 0, 10.3235]], [0.052, 2.54, 0.103]);
  ground.copies("Bedroom 1 court entry crossbar", "frame", [[2.94, 0.001, 10.3235], [2.94, 2.008, 10.3235], [2.94, 2.495, 10.3235]], [1.66, 0.044, 0.103]);
  ground.box("Bedroom 1 court entry crossbar", "frame", [2.94, 0.528, 10.3235], [0.7, 0.044, 0.103]);
  ground.box("Courtyard sunken bed", "court", [1.12, court.bedBase, 6.69], [2.69, court.bedThickness, 3.6]);
  ground.box("Court approach step", "trim", [0.55, -0.4, 5.5], [0.31, 0.13, 1.19]);
  ground.box("Court approach step", "trim", [0.86, -0.4, 5.5], [0.32, 0.26, 1.19]);

  // Lobby and rooms along the stair.
  const wcDoor = [5.97, 6.83, 0, lobby.wcHead], smallRoomDoor = [7.56, 8.43, 0, lobby.smallRoomHead], kitchenDoor = [10.53, 11.48, 0, lobby.kitchenHead];
  ground.wall("Lobby wall by WC, small room, stair and kitchen", "interior", "z", 8.375, [5.5, 15.375], fullHeight, 0.15,
    [wcDoor, smallRoomDoor, [9.23, 10.21, 0, 2.7], kitchenDoor, [11.82, 12.66, 0.84, 2.03]]);
  // November shows the two short-room doors closed. The kitchen photo shows its door open into the room.
  for (const [name, opening] of [["Guest WC",wcDoor], ["Small room",smallRoomDoor], ["Kitchen",kitchenDoor]]) {
    const [front, rear, , head] = opening, jamb = 0.045, width = rear - front - 2*jamb;
    ground.copies(name + " lobby jamb", "frame", [[8.30,0,front], [8.30,0,rear-jamb]], [0.15,head,jamb]);
    ground.box(name + " lobby lintel", "frame", [8.30,head-jamb,front+jamb], [0.15,jamb,width]);
    if (opening === kitchenDoor) {
      ground.box("Open kitchen lobby door", "door", [8.42,0,front+jamb], [width,head-jamb,0.04]);
    } else {
      ground.box(name + " lobby door", "door", [8.355,0,front+jamb], [0.04,head-jamb,width]);
    }
  }
  ground.wall("Small room front wall", "interior", "x", 7.17, [8.375, 10.36], fullHeight, 0.15);
  ground.wall("WC wall and under-stair store door", "interior", "x", 7.17, [10.36, 11.75], fullHeight, 0.15, [[10.71, 11.46, 0, 1.91]]);
  ground.wall("Small room rear and inner stair enclosure", "interior", "x", 9.14, [8.375, 10.54], fullHeight, 0.15);
  ground.wall("Small room end wall", "interior", "z", 10.36, [7.17, 9.14], fullHeight, 0.15);

  // Kitchen worktops and rear service access.
  ground.box("Kitchen serving sill", "counter", [8.24, 0.8, 11.79], [0.27, 0.06, 0.9]);
  const counterBase = kitchen.worktopHeight - kitchen.topThickness, rimTop = kitchen.worktopHeight + 0.015;
  ground.box("Kitchen base cabinets", "cabinet", [8.46, 0, 12.8], [0.49, counterBase, 2.47]);
  ground.box("Kitchen worktop", "counter", [8.435, counterBase, 12.8], [0.54, kitchen.topThickness, 2.47]);
  // The sink by the rear door has one recessed bowl and a drainer toward the kitchen entrance.
  const bowl = [11.22, 14.55, 11.54, 14.94], basinFloor = kitchen.worktopHeight - kitchen.bowlDrop;
  function aroundBowl(name, material, footprint, bottom, top) {
    for (const [x,z,right,rear] of RajSee.builder.subtract(footprint, bowl)) {
      ground.box(name, material, [x,bottom,z], [right-x,top-bottom,rear-z]);
    }
  }
  ground.box("Kitchen base cabinets", "cabinet", [11.13, 0, 10.55], [0.52, basinFloor, 4.72]);
  aroundBowl("Kitchen base cabinets", "cabinet", [11.13,10.55,11.65,15.27], basinFloor, counterBase);
  aroundBowl("Kitchen worktop", "counter", [11.105,10.55,11.675,15.27], counterBase, kitchen.worktopHeight);
  aroundBowl("Kitchen sink drainer and rim", "steel", [11.16,14.06,11.60,14.99], kitchen.worktopHeight, rimTop);
  ground.box("Kitchen sink bowl bottom", "steel", [bowl[0],basinFloor,bowl[1]], [bowl[2]-bowl[0],0.012,bowl[3]-bowl[1]]);
  const inside = [bowl[0]+0.012,bowl[1]+0.012,bowl[2]-0.012,bowl[3]-0.012];
  for (const [x,z,right,rear] of RajSee.builder.subtract(bowl, inside)) {
    ground.box("Kitchen sink bowl wall", "steel", [x,basinFloor+0.012,z], [right-x,rimTop-basinFloor-0.012,rear-z]);
  }
  ground.box("Kitchen tap stem", "steel", [11.57,rimTop,14.69], [0.023,0.19,0.023]);
  ground.box("Kitchen tap spout", "steel", [11.43,rimTop + 0.167,14.69], [0.14,0.023,0.023]);
  ground.wall("Kitchen rear access", "interior", "x", 15.375, [8.375, 11.75], fullHeight, 0.15, [[8.9, 9.52, 0.78, 2.4], [9.54, 10.46, 0, 2.4], [10.47, 11.15, 0.78, 2.4]]);
  ground.box("Kitchen rear light left glazing", "glass", [8.9, 0.78, 15.353], [0.62, 1.62, 0.044]);
  ground.copies("Kitchen rear light left jamb or mullion", "frame", [[8.874, 0.78, 15.3235], [9.494, 0.78, 15.3235]], [0.052, 1.62, 0.103]);
  ground.copies("Kitchen rear light left crossbar", "frame", [[8.9, 0.781, 15.3235], [8.9, 1.998, 15.3235], [8.9, 2.355, 15.3235]], [0.62, 0.044, 0.103]);
  ground.box("Kitchen door toward service bay door", "door", [9.54, 0, 15.35], [0.92, 2.02, 0.05]);
  ground.box("Kitchen door toward service bay transom", "glass", [9.54, 2.02, 15.353], [0.92, 0.38, 0.044]);
  ground.copies("Kitchen door toward service bay jamb or mullion", "frame", [[9.514, 0, 15.3235], [10.434, 0, 15.3235]], [0.052, 2.4, 0.103]);
  ground.copies("Kitchen door toward service bay crossbar", "frame", [[9.54, 0.001, 15.3235], [9.54, 1.998, 15.3235], [9.54, 2.355, 15.3235]], [0.92, 0.044, 0.103]);
  ground.box("Kitchen rear light right glazing", "glass", [10.47, 0.78, 15.353], [0.68, 1.62, 0.044]);
  ground.copies("Kitchen rear light right jamb or mullion", "frame", [[10.444, 0.78, 15.3235], [11.124, 0.78, 15.3235]], [0.052, 1.62, 0.103]);
  ground.copies("Kitchen rear light right crossbar", "frame", [[10.47, 0.781, 15.3235], [10.47, 1.998, 15.3235], [10.47, 2.355, 15.3235]], [0.68, 0.044, 0.103]);

  // Rear bedroom, baths and screened entrance.
  ground.wall("Bedroom 2 utility-side wall", "wall", "z", 8.375, [15.375, 16.95], fullHeight, 0.15);
  ground.wall("Bedroom 2 lobby wall", "interior", "x", 13.17, [4.75, 8.375], fullHeight, 0.15, [[4.86, 5.71, 0, 2.14]]);
  ground.wall("Ground bathroom dividing wall", "interior", "x", 16.86, [2.025, 4.75], fullHeight, 0.15);
  ground.wall("Bedroom 2 bathroom wall", "interior", "z", 4.75, [14.875, 19], fullHeight, 0.15, [[17.34, 18.13, 0, 2.1]]);
  ground.wall("Rear solid exterior wall", "wall", "x", 19, [2.025, 8.375], fullHeight, 0.16, [[7.12, 8.375, 0, 2.66]]);
  ground.wall("Rear entry recess wall", "wall", "x", 18.56, [7.12, 8.375], [0, 2.7], 0.15, [[7.3, 7.3 + rearEntry.leafWidth, 0, rearEntry.openingHeight]]);
  ground.wall("Rear entry recess cheek", "wall", "z", 7.12, [18.56, 19], [0, 2.66], 0.13);
  ground.box("Rear entry recess hood", "wall", [7.1, 2.64, 18.48], [1.33, 0.18, 0.64]);
  ground.box("Rear screened bedroom entrance door", "door", [7.3, 0, 18.535], [rearEntry.leafWidth, rearEntry.leafHeight, 0.05]);
  ground.box("Rear screened bedroom entrance transom", "glass", [7.3, rearEntry.leafHeight, 18.538], [rearEntry.leafWidth, rearEntry.openingHeight - rearEntry.leafHeight, 0.044]);
  ground.copies("Rear screened bedroom entrance jamb or mullion", "frame", [[7.274, 0, 18.5085], [7.3 + rearEntry.leafWidth - 0.026, 0, 18.5085]], [0.052, rearEntry.openingHeight, 0.103]);
  ground.copies("Rear screened bedroom entrance crossbar", "frame", [[7.3, 0.001, 18.5085], [7.3, rearEntry.leafHeight - 0.022, 18.5085], [7.3, rearEntry.openingHeight - 0.045, 18.5085]], [rearEntry.leafWidth, 0.044, 0.103]);
  ground.row("Rear bamboo screen slat", "bamboo", [7.33, 0.07, 18.612], [0.055, rearEntry.leafHeight - 0.13, 0.034], [(rearEntry.leafWidth - 0.08) / 10, 0, 0], 11);
  ground.copies("Rear screen crosspiece", "bamboo", [[7.33, 0.16, 18.647], [7.33, 0.91, 18.647], [7.33, rearEntry.leafHeight - 0.24, 18.647]], [rearEntry.leafWidth - 0.02, 0.048, 0.04]);
  ground.box("Bedroom 1 projecting court-side pier", "wall", [-0.02, 0, 10.36], [0.63, ceilingY, 1.54]);
  ground.box("Bedroom 1 road-side overhang", "wall", [0.02, ceilingY - 0.33, 11.9], [0.51, 0.33, 2.97]);
  ground.copies("Courtyard door transom jamb", "frame", [[4.69,2.1,5.977], [4.69,2.1,6.902]], [0.12,0.25,0.046]);
  ground.row("Courtyard door transom rail", "frame", [4.69,2.08,6], [0.12,0.04,0.925], [0,0.25,0], 2);
};
