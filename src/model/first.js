// Upper rooms, landing and terraces. All Y coordinates here start at the finished first floor.
RajSee.addFirst = (first, facade, loungeVoid) => {
  const { first: elevation, firstCeiling } = RajSee.data.levels;
  const { landing, serviceTerrace, balcony, bedroom3 } = RajSee.dimensions;
  const fullHeight = [0, firstCeiling - elevation];
  const { casement } = RajSee.builder;

  addFrontBathroomWindow();
  first.wall("First floor front step wall", "wall", "z", 8.5, [0.08, 1.125], fullHeight, 0.16);
  RajSee.builder.rearBathroomWall(first, "First floor rear bathroom wall", "Upper rear bathroom light ", fullHeight);
  addBalcony();
  addMasterBath();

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
  addMasterFront();
  addMasterSideWindow();
  first.wall("Master wall toward court", "wall", "x", 5.375, [1.25, 4.75], fullHeight, 0.16);
  first.wall("Master bedroom inner wall", "interior", "x", 5.375, [4.75, 8.5], fullHeight, 0.16, [[7.22, 8.14, 0, 2.16]]);

  // Terrace 02, Bedroom 3 and the landing.
  first.wall("Bedroom 3 and landing terrace wall", "wall", "z", 4.875, [10.375, 14.875], fullHeight, 0.15, [[11.98, 14.74, 0, bedroom3.openingHeight]]);
  first.box("Bedroom 3 terrace opening glazing", "glass", [4.853, 0, 11.98], [0.044, bedroom3.openingHeight, 1.85]);
  first.box("Bedroom 3 terrace opening door", "door", [4.85, 0, 13.83], [0.05, bedroom3.doorHeight, 0.91]);
  first.box("Bedroom 3 terrace opening transom", "glass", [4.853, bedroom3.doorHeight, 13.83], [0.044, bedroom3.openingHeight - bedroom3.doorHeight, 0.91]);
  first.copies("Bedroom 3 terrace opening jamb or mullion", "frame", [[4.8235, 0, 11.954], [4.8235, 0, 12.864], [4.8235, 0, 13.804], [4.8235, 0, 14.714]], [0.103, bedroom3.openingHeight, 0.052]);
  first.copies("Bedroom 3 terrace opening crossbar", "frame", [[4.8235, 0.001, 11.98], [4.8235, bedroom3.doorHeight - 0.022, 11.98], [4.8235, bedroom3.openingHeight - 0.045, 11.98]], [0.103, 0.044, 2.76]);
  first.box("Bedroom 3 terrace opening crossbar", "frame", [4.8235, 0.588, 11.98], [0.103, 0.044, 1.85]);
  first.box("Bedroom 3 terrace threshold", "trim", [4.927, 0, 11.98], [.16, .044, 1.85]);
  first.wall("Bedroom 3 landing wall", "interior", "x", 11.375, [4.875, 8.5], fullHeight, 0.15, [[7.37, 8.35, 0, 2.16]]);
  // IMG20261103115005 shows the landing door open towards the recess.
  first.copies("Bedroom 3 landing jamb","frame",[[7.37,0,11.3],[8.30,0,11.3]],[.05,2.16,.15]);
  first.box("Bedroom 3 landing lintel","frame",[7.42,2.11,11.3],[.88,.05,.15]);
  first.box("Bedroom 3 landing door","frame",[8.26,.012,11.45],[.04,2.095,.88]);
  first.box("Bedroom 3 door lever","metal",[8.205,.98,12.14],[.055,.028,.135]);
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

  function addMasterFront() {
    // Photo 114936 shows one low fixed pane, two inset sashes and one continuous transom per bay.
    const bar = (name, paint, x, y, w, h, d=.103) =>
      first.box(name,paint,[x,y,1.125-d/2],[w,h,d]);
    for (const [name,lo,hi] of [["Master front window group",4.65,5.78],["Master balcony access",6.04,7.18]]) {
      const left = lo+.026, right = hi-.026, centre = (lo+hi)/2;
      for (const x of [lo,hi]) bar(name+" jamb or mullion","frame",x-.026,.05,.052,2.39);
      for (const y of [.05,.578,1.898,2.396]) bar(name+" crossbar","frame",left,y,right-left,.044);
      bar(name+" glazing","glass",left,.094,right-left,.484,.014);
      bar(name+" glazing","glass",left,1.942,right-left,.454,.014);
      bar("Master balcony casement divider","frame",centre-.025,.622,.05,1.276);
      for (const [a,b] of [[left,centre-.025],[centre+.025,right]]) {
        for (const x of [a,b-.04]) bar("Master balcony sash stile","frame",x,.622,.04,1.276,.075);
        for (const y of [.622,1.858]) bar("Master balcony sash rail","frame",a+.04,y,b-a-.08,.04,.075);
        bar(name+" glazing","glass",a+.04,.662,b-a-.08,1.196,.014);
      }
      for (const x of [centre-.053,centre+.037]) {
        for (const y of [1.12,1.26]) first.box("Master balcony pull foot","steel",[x,y,1.1625],[.016,.015,.038]);
        first.box("Master balcony pull","steel",[x,1.12,1.2005],[.016,.155,.016]);
      }
      first.box("Master balcony stone threshold","trim",[lo,0,1.20],[hi-lo,.05,.115]);
    }
    bar("Master balcony access sill","frame",6.04,0,1.14,.05,.15);
    bar("Master balcony door jamb","frame",7.154,0,.052,.05);
    bar("Master balcony door jamb","frame",8.044,0,.052,2.44);
    bar("Master balcony access door","door",7.206,0,.838,1.898,.05);
    for (const y of [1.898,2.396]) bar("Master balcony access crossbar","frame",7.206,y,.838,.044);
    bar("Master balcony access transom","glass",7.206,1.942,.838,.454,.014);
    for (const z of [1.087,1.15]) {
      for (const [y,h] of [[.16,.52],[.81,.925]]) {
        for (const [x0,y0,x1,y1] of RajSee.builder.subtract([7.315,y,7.935,y+h],[7.337,y+.022,7.913,y+h-.022]))
          first.box("Master balcony door moulding","door",[x0,y0,z],[x1-x0,y1-y0,.013]);
      }
      const back = z>1.1;
      first.box("Master balcony lock plate","metal",[7.24,.85,z],[.052,.16,.013]);
      first.box("Master balcony lever","metal",[7.252,.948,back ? 1.163 : 1.045],[.12,.024,.042]);
    }
  }

  function addBalcony() {
    const { lip, fasciaDepth, postHeight, setback, postInset, drainOffset, drainProjection } = balcony;
    const edge = 4.525, right = 8.5, bottom = lip - fasciaDepth;
    first.box("Front balcony fascia", "red", [edge,bottom,-0.33], [right-edge,fasciaDepth,0.13]);
    first.box("Front balcony fascia return", "red", [edge,bottom,-0.2], [0.1,fasciaDepth,1.25]);
    // A pale curb turns along the inside of the painted fascia.
    first.box("Front balcony side curb", "terrace", [edge+0.1,0,-0.2], [0.05,lip,1.25]);
    first.box("Front balcony inner curb", "terrace", [edge+0.15,0,-0.2], [right-edge-0.15,lip,0.045]);
    for (const [x,z,w,d] of [[4.625,-0.2,3.875,0.12],[4.625,-0.08,1.62,1.13]]) {
      first.box("Front balcony soffit", "ceiling", [x,bottom,z], [w,-bottom-RajSee.data.levels.deckThickness,d]);
    }
    // The handrail turns beyond the paired uprights. The corner itself has no post.
    const cap = 0.055, post = postHeight-cap, left = edge+setback, end = 8.435;
    for (const offset of [0,0.065]) {
      first.row("Front balcony railing post", "rail", [edge+postInset+offset,lip,-0.28],
        [0.019,post,0.04], [(right-edge-postInset-0.21)/6,0,0],7);
      first.row("Front balcony side post", "rail", [left-0.02,lip,-0.09+offset], [0.04,post,0.019], [0,0,0.48],3);
    }
    for (let i=1; i<=6; i++) {
      const y = lip+i*post/6, size = i===6 ? cap : 0.012;
      first.box("Front balcony railing", "rail", [left-size/2,y,-0.26-size/2], [end-left+size,size,size]);
      first.box("Front balcony left return rail", "rail", [left-size/2,y,-0.26+size/2], [size,size,1.31-size/2]);
      first.box("Front balcony right return rail", "rail", [end-size/2,y,-0.26+size/2], [size,size,0.18-size/2]);
    }
    const outlet = right-drainOffset, z = -0.33-drainProjection;
    const pipe = {shape:"cylinder", tilt:Math.PI/2, yaw:-Math.PI/2};
    first.box("Balcony drain outlet","rail",[outlet-.036,lip-.08-drainProjection/2,z+drainProjection/2-.036],
      [.072,drainProjection,.072],pipe);
    first.box("Balcony drain mouth","shaft-dark",[outlet-.027,lip-.081,z-.028],[.054,.002,.054],pipe);
  }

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

  function addMasterBath() {
    const { tubLength, tubWidth, tubHeight, vanityLength, vanityHeight, bandTop, tileHead } = RajSee.dimensions.masterBath;
    const { sillAboveFirst, width } = RajSee.dimensions.frontBathroom;
    const right = RajSee.data.frontCorner.innerX;
    const add = (name, paint, p, size, options) => first.box("Master bath " + name, paint, p, size, options);
    const round = (name, paint, p, size) => add(name, paint, p, size, {shape:"cylinder", indoor:true});

    // The band stops at the window and dressing door. The side wall steps at the balcony.
    for (const [low,high,paint] of [[0,sillAboveFirst,"bath-tile"],[sillAboveFirst,bandTop,"bath-band"],[bandTop,tileHead,"bath-tile"]]) {
      const span = [low,high], tile = (axis, line, ends, openings=[]) =>
        first.wall("Master bath wall tile",paint,axis,line,ends,span,.012,openings);
      tile("x",.086,[8.58,11.675], low ? [[right-width,right,low,high]] : []);
      tile("z",8.586,[.092,1.86]);
      add("tiled boxing",paint,[8.555,low,1.86],[.19,high-low,.2]);
      tile("z",8.561,[2.06,3.183]);
      tile("z",11.669,[.092,3.183]);
      tile("x",3.189,[8.555,11.675],[[9.625,10.55,low,high]]);
    }
    add("tile backing","interior",[8.555,0,1.125],[.025,fullHeight[1],.735]);
    add("boxing","interior",[8.555,tileHead,1.86],[.19,fullHeight[1]-tileHead,.2]);
    const ceramic = "ceramic", x = 8.60, z = .12;
    add("tub base",ceramic,[x,0,z],[tubWidth,.15,tubLength]);
    for (const side of [x,x+tubWidth-.095]) add("tub side",ceramic,[side,.15,z],[.095,tubHeight-.15,tubLength]);
    for (const end of [z,z+tubLength-.11]) add("tub end",ceramic,[x+.095,.15,end],[tubWidth-.19,tubHeight-.15,.11]);
    add("headrest","shaft-dark",[x+.2,tubHeight,z],[.38,.07,.1]);
    add("tub spout","steel",[8.592,.705,.94],[.20,.038,.044]);
    // The shower is on the return beside the dressing doorway (IMG20261103114902).
    add("shower arm","steel",[9.078,2.02,2.84],[.024,.024,.343]);
    round("shower head","steel",[9.01,1.99,2.76],[.16,.03,.16]);
    add("shower control","steel",[9.046,1.04,3.115],[.088,.088,.068]);
    add("shower spout","steel",[9.07,.61,3.0],[.04,.04,.183]);
    add("floor drain","steel",[9.05,0,2.89],[.095,.003,.095]);

    // The vanity is wall-hung, with exposed traps and no base cabinet.
    const start = 3.183-vanityLength;
    add("vanity top","counter",[11.105,vanityHeight-.048,start],[.558,.048,vanityLength]);
    for (const centre of [start+.4, start+vanityLength-.4]) {
      round("basin rim",ceramic,[11.185,vanityHeight,centre-.264],[.38,.035,.528]);
      round("basin well",ceramic,[11.212,vanityHeight+.035,centre-.23],[.326,.004,.46]);
      round("basin drain","steel",[11.36,vanityHeight+.039,centre-.018],[.036,.003,.036]);
      round("tap","steel",[11.59,vanityHeight,centre-.02],[.04,.13,.04]);
      add("tap spout","steel",[11.48,vanityHeight+.11,centre-.014],[.11,.025,.028]);
      round("waste pipe","steel",[11.35,vanityHeight-.27,centre-.025],[.05,.222,.05]);
    }
    add("WC cistern",ceramic,[11.485,.35,.31],[.178,.405,.41]);
    round("WC pedestal",ceramic,[11.12,0,.36],[.385,.34,.3]);
    round("WC seat",ceramic,[10.963,.34,.315],[.522,.09,.39]);
    round("heater",ceramic,[11.295,1.89,.16],[.368,.52,.368]);
    add("heater mount","metal",[11.63,2.06,.29],[.033,.07,.105]);
    for (const y of [1.895,2.37]) round("heater band","metal",[11.289,y,.154],[.38,.026,.38]);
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
    const ventCentre = divider + bar + ventWidth/2;
    const fanY = (transom + head)/2;
    const fan = {indoor:true, shape:"cylinder", tilt:Math.PI/2, yaw:Math.PI/2};
    first.box("Upper front extractor rim","metal",[ventCentre-.15,fanY-.012,-.108],[.3,.024,.3],fan);
    first.box("Upper front extractor hub","frame",[ventCentre-.043,fanY-.011,.022],[.086,.022,.086],fan);
    for (let i=0; i<4; i++) {
      const angle = i*Math.PI/2;
      first.box("Upper front extractor blade","frame",[ventCentre+.089*Math.cos(angle)-.044,fanY-.023+.089*Math.sin(angle),.054],
        [.088,.046,.01],{tilt:angle+.23});
    }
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
