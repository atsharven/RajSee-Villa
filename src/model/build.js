// Shared construction helpers. Coordinates and openings are in metres.
RajSee.builder = (() => {
  function createBuilder() {
    const parts = [];
    function floor(level, elevation = 0) {
      function box(name, material, p, s, options = {}) {
        const position = elevation ? [p[0], elevation + p[1], p[2]] : p;
        parts.push({ name, level, material, p: position, s, ...options });
      }
      function copies(name, material, origins, size) {
        for (const origin of origins) box(name, material, origin, size);
      }
      function row(name, material, origin, size, step, count) {
        for (let i = 0; i < count; i++) {
          box(name, material, origin.map((v, axis) => v + i * step[axis]), size);
        }
      }
      // span is the wall's lengthwise range. An opening is [start, end, sill, head].
      function wall(name, material, axis, centre, span, height, thickness, openings = []) {
        function section(start, end, bottom, top) {
          if (end - start < 0.00001 || top - bottom < 0.00001) return;
          const edge = centre - thickness / 2;
          if (axis === "x") box(name, material, [start, bottom, edge], [end - start, top - bottom, thickness]);
          else box(name, material, [edge, bottom, start], [thickness, top - bottom, end - start]);
        }
        let cursor = span[0];
        const [base, top] = height;
        // Validate before emitting any solids so a rejected wall cannot leave a partial shell.
        for (const [start, end, sill, head] of openings) {
          if (![start, end, sill, head].every(Number.isFinite) || start < cursor - 1e-8 || end > span[1] + 1e-8
              || start >= end || sill < base - 1e-8 || head > top + 1e-8 || sill >= head) {
            throw Error(name + ": openings must be ordered, separate, and inside the wall");
          }
          cursor = end;
        }
        cursor = span[0];
        for (const [start, end, sill, head] of openings) {
          section(cursor, start, base, top);
          section(start, end, base, sill);
          section(start, end, head, top);
          cursor = end;
        }
        section(cursor, span[1], base, top);
      }
      return { box, copies, row, wall };
    }
    return { parts, floor };
  }

  // Reuse the photographed window divisions on the two storeys.
  function casement(level, name, axis, centre, start, end, sill, head, mullions, rails, sashes = [], glazing = "glass") {
    function bar(label, material, lo, hi, bottom, top, depth) {
      if (axis === "x") level.box(label, material, [lo,bottom,centre-depth/2], [hi-lo,top-bottom,depth]);
      else level.box(label, material, [centre-depth/2,bottom,lo], [depth,top-bottom,hi-lo]);
    }
    bar(name+" glass", glazing, start,end,sill,head,0.07);
    for (const fraction of mullions) {
      const x = start + fraction*(end-start);
      bar(name+" mullion", "frame", x-0.023,x+0.023,sill,head,0.11);
    }
    for (const y of rails) bar(name+" rail", "frame", start,end,y-0.022,y+0.022,0.12);
    // Operable lights carry their own sash inside the structural mullions and rails.
    for (const [column, row] of sashes) {
      const x0 = start + mullions[column]*(end-start) + 0.023, x1 = start + mullions[column+1]*(end-start) - 0.023;
      const y0 = rails[row] + 0.022, y1 = rails[row+1] - 0.022, inset = 0.045;
      for (const [lo,bottom,hi,top] of subtract([x0,y0,x1,y1], [x0+inset,y0+inset,x1-inset,y1-inset])) {
        bar(name+" sash", "frame", lo,hi,bottom,top,0.095);
      }
    }
  }

  // Both rear bathroom walls have a single lower light and a divided vent band above.
  function rearBathroomWall(level, wallName, prefix, fullHeight) {
    const { start, width, gap, sill, head, upperBand } = RajSee.dimensions.rearBathroom;
    const openings = [start, start + width + gap].map(z => [z, z + width, sill, head]);
    level.wall(wallName, "wall", "z", 2.025, [14.875, 19], fullHeight, 0.16, openings);
    for (const [i, [front, rear]] of openings.entries()) {
      const name = prefix + (2 - i), split = head - upperBand;
      casement(level, name, "z", 2.025, front, rear, sill, head, [0, 1], [sill, split, head], [], "frosted");
      level.box(name + " upper divider", "frame", [1.97, split + 0.022, front + width / 2 - 0.023],
        [0.11, upperBand - 0.044, 0.046]);
    }
  }

  // Trim a deck at a stairwell, an open edge or a previously laid slab.
  function subtract(rect, cut) {
    const [x, z, right, rear] = rect;
    const left = Math.max(x, cut[0]), front = Math.max(z, cut[1]);
    const end = Math.min(right, cut[2]), back = Math.min(rear, cut[3]);
    if (end - left < 0.00001 || back - front < 0.00001) return [rect];
    return [[x,z,right,front], [x,back,right,rear], [x,front,left,back], [end,front,right,back]]
      .filter(([x0,z0,x1,z1]) => x1 - x0 > 0.00001 && z1 - z0 > 0.00001);
  }
  function deckBuilder(level, top, holes = []) {
    const occupied = [...holes];
    return (name, material, rectangles, thickness = RajSee.data.levels.deckThickness) => {
      for (const rect of rectangles) {
        const tiles = occupied.reduce((tiles, cut) => tiles.flatMap(tile => subtract(tile, cut)), [rect]);
        for (const [x,z,right,rear] of tiles) {
          level.box(name, material, [x, top - thickness, z], [right - x, thickness, rear - z], { deck: true });
        }
        occupied.push(rect);
      }
    };
  }

  return { createBuilder, casement, rearBathroomWall, subtract, deckBuilder };
})();
