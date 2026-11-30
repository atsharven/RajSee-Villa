// Upper rooms, landing and terraces.
RajSee.addFirst = first => {
  const { first: floorY, firstCeiling: ceilingY } = RajSee.data.levels;
  const fullHeight = [floorY, ceilingY];
  const { casement } = RajSee.builder;

  first.wall("First floor front bathroom wall", "wall", "x", 0, [8.5, 11.75], fullHeight, 0.16, [[9.25, 11, 4.15, 5.65]]);
  first.wall("First floor front step wall", "wall", "z", 8.5, [0, 1.125], fullHeight, 0.16);
  first.wall("First floor rear bathroom wall", "wall", "z", 2.025, [14.875, 19], fullHeight, 0.16, [[15.75, 16.5, 4.8, 5.6], [17.75, 18.5, 4.8, 5.6]]);
  first.row("Front balcony railing post", "metal", [4.707, floorY, -0.27], [0.036, 0.92, 0.04], [0.625, 0, 0], 7);
  first.copies("Front balcony railing", "metal", [[4.625, 3.332, -0.27], [4.625, 3.632, -0.27], [4.625, 3.932, -0.27], [4.625, 4.202, -0.27]], [3.875, 0.036, 0.04]);
  first.copies("Balcony side railing", "metal", [[4.605, 3.332, -0.25], [4.605, 3.632, -0.25], [4.605, 3.932, -0.25], [4.605, 4.202, -0.25]], [0.04, 0.036, 1.375]);
  first.box("Front balcony fascia", "red", [4.625, 3.08, -0.33], [3.875, 0.22, 0.13]);
  first.box("Upper front right window glass", "glass", [9.25, 4.15, -0.035], [1.75, 1.5, 0.07]);
  first.row("Upper front right window frame", "frame", [9.225, 4.15, -0.055], [0.05, 1.5, 0.11], [0.875, 0, 0], 3);
  first.copies("Upper front right window horizontal frame", "frame", [[9.25, 4.128, -0.055], [9.25, 5.628, -0.055], [9.25, 5.178, -0.055]], [1.75, 0.044, 0.11]);
  casement(first, "Upper rear bathroom light 1", "z", 2.025, 17.75, 18.5, 4.8, 5.6, [0,0.5,1], [4.8,5.2,5.6]);
  casement(first, "Upper rear bathroom light 2", "z", 2.025, 15.75, 16.5, 4.8, 5.6, [0,0.5,1], [4.8,5.2,5.6]);
  first.box("Upper front accent frame left", "red", [9, 3.78, -0.43], [0.2, 1.57, 0.57]);
  first.box("Upper front accent frame right", "red", [10.95, 3.78, -0.43], [0.2, 1.57, 0.57]);
  first.box("Upper front accent sill", "red", [9, 3.55, -0.43], [2.15, 0.23, 0.57]);
  first.box("Upper front accent canopy", "red", [9, 5.35, -0.43], [2.15, 0.2, 0.57]);

  // Partitions and the courtyard-facing windows.
  first.wall("Master dressing partition", "interior", "z", 8.5, [1.125, 5.375], fullHeight, 0.11, [[4, 5, floorY, 5.45]]);
  first.wall("Dressing bathroom partition", "interior", "x", 3.25, [8.5, 11.75], fullHeight, 0.11, [[9.625, 10.55, floorY, 5.45]]);
  first.wall("First bathroom inner partition", "interior", "z", 4.875, [14.955, 18.69], fullHeight, 0.11, [[15.25, 16.075, floorY, 5.45], [17.3, 18.125, floorY, 5.45]]);
  first.wall("Upper courtyard back wall", "wall", "z", 4.75, [5.375, 10.375], fullHeight, 0.16, [[6.125, 6.875, 4.42, 5.95], [7.75, 9.875, 4.1, 5.95]]);
  casement(first, "Upper courtyard large window", "z", 4.75, 7.75, 9.875, 4.1, 5.95, [0,0.25,0.75,1], [4.1,4.655,5.55,5.95]);
  casement(first, "Upper courtyard small window", "z", 4.75, 6.125, 6.875, 4.42, 5.95, [0,0.25,0.75,1], [4.42,4.879,5.55,5.95]);
  first.wall("Rear bathroom stacked outer wall", "wall", "x", 14.875, [2.025, 4.875], fullHeight, 0.16);
  first.wall("Small terrace end parapet", "wall", "x", 14.875, [0, 2.025], [floorY, 4.2], 0.16);

  // Access to the service terrace.
  first.wall("Study wall with terrace door", "wall", "x", 13.575, [8.5, 11.75], fullHeight, 0.16, [[9.675, 10.575, floorY, 5.45]]);
  first.box("Study door to service terrace", "door", [9.675, floorY, 13.52], [0.9, 2.15, 0.11]);
  first.copies("Study terrace door frame", "frame", [[9.65, floorY, 13.5], [10.55, floorY, 13.5]], [0.05, 2.18, 0.15]);
  first.box("Study terrace door lintel", "frame", [9.675, 5.43, 13.5], [0.9, 0.05, 0.15]);
  first.wall("Servant room terrace wall", "wall", "z", 8.5, [15.875, 18.77], fullHeight, 0.16, [[16, 16.875, floorY, 5.45], [17.15, 18.45, 4.1, 5.75]]);
  first.box("Servant room door to terrace", "door", [8.445, floorY, 16], [0.11, 2.15, 0.875]);
  first.wall("Servant room south wall", "interior", "x", 15.875, [4.875, 8.5], fullHeight, 0.16);
  first.copies("Lounge railing along opening (approximate)", "rail", [[6.36, 3.61, 7.24], [6.36, 3.91, 7.24], [6.36, 4.2, 7.24]], [0.05, 0.04, 3.135]);
  first.copies("Lounge railing return (approximate)", "rail", [[4.83, 3.61, 10.35], [4.83, 3.91, 10.35], [4.83, 4.2, 10.35]], [1.555, 0.04, 0.05]);
  first.copies("Lounge railing post (approximate)", "rail", [[6.35, floorY, 7.24], [6.35, floorY, 8.02], [6.35, floorY, 8.8], [6.35, floorY, 9.58], [6.35, floorY, 10.335]], [0.07, 0.94, 0.07]);
  first.copies("Lounge railing return post (approximate)", "rail", [[4.875, floorY, 10.34], [5.625, floorY, 10.34]], [0.07, 0.94, 0.07]);
  first.wall("Rear solid exterior wall", "wall", "x", 19, [2.025, 4.875], fullHeight, 0.16);
  first.box("Servant terrace window", "glass", [8.465, 4.1, 17.15], [0.07, 1.65, 1.3]);
  first.row("Servant terrace window upright", "frame", [8.44, 4.1, 17.13], [0.11, 1.65, 0.045], [0, 0, 0.65], 3);
  first.copies("Servant terrace window rail", "frame", [[8.44, 4.08, 17.15], [8.44, 5.73, 17.15]], [0.11, 0.045, 1.3]);
  first.box("First terrace projecting planter", "cream", [-0.4, 3.86, 10.125], [0.32, 0.38, 1.66]);

  // Master suite, balcony and side window.
  first.wall("First floor neighbour wall", "wall", "z", 11.75, [0, 13.575], fullHeight, 0.15);
  first.wall("First floor front master wall", "wall", "x", 1.125, [1.25, 8.5], fullHeight, 0.15, [[4.65, 5.78, 3.35, 5.74], [6.04, 8.07, floorY, 5.74]]);
  first.box("Master front window group glazing", "glass", [4.65, 3.35, 1.103], [1.13, 2.39, 0.044]);
  first.copies("Master front window group jamb or mullion", "frame", [[4.624, 3.35, 1.0735], [5.204, 3.35, 1.0735], [5.754, 3.35, 1.0735]], [0.052, 2.39, 0.103]);
  first.copies("Master front window group crossbar", "frame", [[4.65, 3.351, 1.0735], [4.65, 3.878, 1.0735], [4.65, 5.198, 1.0735], [4.65, 5.695, 1.0735]], [1.13, 0.044, 0.103]);
  first.box("Master balcony access glazing", "glass", [6.04, floorY, 1.103], [1.14, 2.44, 0.044]);
  first.box("Master balcony access door", "door", [7.18, floorY, 1.1], [0.89, 1.92, 0.05]);
  first.box("Master balcony access transom", "glass", [7.18, 5.22, 1.103], [0.89, 0.52, 0.044]);
  first.copies("Master balcony access jamb or mullion", "frame", [[6.014, floorY, 1.0735], [6.574, floorY, 1.0735], [7.154, floorY, 1.0735], [8.044, floorY, 1.0735]], [0.052, 2.44, 0.103]);
  first.copies("Master balcony access crossbar", "frame", [[6.04, 3.301, 1.0735], [6.04, 5.198, 1.0735], [6.04, 5.695, 1.0735]], [2.03, 0.044, 0.103]);
  first.box("Master balcony access crossbar", "frame", [6.04, 3.878, 1.0735], [1.14, 0.044, 0.103]);
  first.wall("First floor master side wall", "wall", "z", 1.25, [1.125, 5.375], fullHeight, 0.15, [[1.34, 1.72, 3.36, 5.81], [2.76, 4.84, 4, 5.68]]);
  first.box("Master side corner light glazing", "glass", [1.228, 3.36, 1.34], [0.044, 2.45, 0.38]);
  first.copies("Master side corner light jamb or mullion", "frame", [[1.1985, 3.36, 1.314], [1.1985, 3.36, 1.694]], [0.103, 2.45, 0.052]);
  first.copies("Master side corner light crossbar", "frame", [[1.1985, 3.361, 1.34], [1.1985, 5.238, 1.34], [1.1985, 5.765, 1.34]], [0.103, 0.044, 0.38]);
  first.box("Master side ribbon window glazing", "glass", [1.228, 4, 2.76], [0.044, 1.68, 2.08]);
  first.copies("Master side ribbon window jamb or mullion", "frame", [[1.1985, 4, 2.734], [1.1985, 4, 4.814]], [0.103, 1.68, 0.052]);
  first.copies("Master side ribbon window crossbar", "frame", [[1.1985, 4.001, 2.76], [1.1985, 4.418, 2.76], [1.1985, 4.888, 2.76], [1.1985, 5.278, 2.76], [1.1985, 5.635, 2.76]], [0.103, 0.044, 2.08]);
  first.box("Master staggered casement bars", "frame", [1.1975, 4, 3.917], [0.105, 0.45, 0.066]);
  first.box("Master staggered casement bars", "frame", [1.1975, 4.45, 3.327], [0.105, 0.46, 0.066]);
  first.box("Master staggered casement bars", "frame", [1.1975, 4.91, 4.077], [0.105, 0.39, 0.066]);
  first.box("Master staggered casement bars", "frame", [1.1975, 5.3, 3.527], [0.105, 0.38, 0.066]);
  first.wall("Master wall toward court", "wall", "x", 5.375, [1.25, 4.75], fullHeight, 0.16);
  first.wall("Master bedroom inner wall", "interior", "x", 5.375, [4.75, 8.5], fullHeight, 0.15, [[7.22, 8.14, floorY, 5.46]]);

  // Terrace 02, Bedroom 3 and the landing.
  first.wall("Bedroom 3 and landing terrace wall", "wall", "z", 4.875, [10.375, 14.875], fullHeight, 0.15, [[11.98, 14.74, floorY, 5.76]]);
  first.box("Bedroom 3 terrace opening glazing", "glass", [4.853, floorY, 11.98], [0.044, 2.46, 1.85]);
  first.box("Bedroom 3 terrace opening door", "door", [4.85, floorY, 13.83], [0.05, 1.93, 0.91]);
  first.box("Bedroom 3 terrace opening transom", "glass", [4.853, 5.23, 13.83], [0.044, 0.53, 0.91]);
  first.copies("Bedroom 3 terrace opening jamb or mullion", "frame", [[4.8235, floorY, 11.954], [4.8235, floorY, 12.864], [4.8235, floorY, 13.804], [4.8235, floorY, 14.714]], [0.103, 2.46, 0.052]);
  first.copies("Bedroom 3 terrace opening crossbar", "frame", [[4.8235, 3.301, 11.98], [4.8235, 5.208, 11.98], [4.8235, 5.715, 11.98]], [0.103, 0.044, 2.76]);
  first.box("Bedroom 3 terrace opening crossbar", "frame", [4.8235, 3.888, 11.98], [0.103, 0.044, 1.85]);
  first.wall("Bedroom 3 landing wall", "interior", "x", 11.375, [4.875, 8.5], fullHeight, 0.15, [[7.37, 8.35, floorY, 5.46]]);
  first.wall("Study and bedroom partition", "interior", "z", 8.5, [10.375, 13.575], fullHeight, 0.15, [[10.43, 11.32, floorY, 5.46]]);
  first.wall("Study wall along stair", "interior", "x", 10.375, [8.5, 11.75], fullHeight, 0.15);
  first.wall("Bedroom 3 service terrace return", "wall", "z", 9.12, [13.575, 15.875], fullHeight, 0.15);
  first.wall("Recess return at service room", "wall", "x", 15.875, [8.5, 9.12], fullHeight, 0.16);
  first.wall("First bathroom dividing wall", "interior", "x", 17.125, [2.025, 4.875], fullHeight, 0.15);
  first.wall("Service terrace rear parapet", "wall", "x", 16.96, [8.5, 10.79], [floorY, 4.27], 0.14);
  first.wall("Puja reveal beside lounge opening", "interior", "x", 7.24, [4.82, 6.37], fullHeight, 0.13);
  first.wall("Terrace parapet", "wall", "z", 0, [10.125, 14.875], [floorY, 4.3], 0.16);
  first.row("Terrace grille upright", "rail", [1.17, 3.32, 10.1005], [0.037, 1.02, 0.049], [0.45, 0, 0], 9);
  first.copies("Terrace grille horizontal", "rail", [[1.16, 3.53, 10.1005], [1.16, 3.73, 10.1005], [1.16, 3.93, 10.1005], [1.16, 4.13, 10.1005], [1.16, 4.31, 10.1005]], [3.68, 0.027, 0.049]);
  first.wall("Upper stair enclosure by flight", "interior", "x", 9.15, [8.46, 10.52], fullHeight, 0.15);
  first.box("Upper rear window drip hood", "wall", [8.47, 5.8, 16.02], [0.5, 0.17, 2.61]);
  first.wall("Upper bathroom and dressing rear wall", "interior", "x", 5.375, [8.5, 11.75], fullHeight, 0.15);
  first.wall("Rear upper bedroom face", "wall", "x", 18.77, [4.875, 8.5], fullHeight, 0.16);
  first.wall("Rear upper wall return", "wall", "z", 4.875, [18.77, 19], fullHeight, 0.16);
  first.wall("Rear courtyard corner return", "wall", "x", 10.375, [4.75,4.875], fullHeight, 0.16);
};
