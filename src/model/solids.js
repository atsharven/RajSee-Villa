// Unit meshes and rotations are shared by the local viewer and the GLB exporter.
RajSee.solids = (() => {
  function mesh() {
    return { positions: [], normals: [], indices: [] };
  }
  function face(target, points, normal) {
    const start = target.positions.length / 3;
    for (const point of points) {
      target.positions.push(...point);
      target.normals.push(...normal);
    }
    for (let i = 1; i < points.length - 1; i++) target.indices.push(start, start + i, start + i + 1);
  }
  // Normalised fall of the shared wall from its high end (-Z) to the rear (+Z).
  const { flankTop, rearTop } = RajSee.dimensions.neighbourWall;
  const drop = (flankTop - rearTop) / (flankTop + .5);
  const box = mesh(), slope = mesh();
  const low = -0.5, high = 0.5;
  for (const [axis, direction] of [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]) {
    const normal = [0,0,0];
    normal[axis] = direction;
    const points = [[low,low],[high,low],[high,high],[low,high]].map(([a,b]) => {
      const point = [0,0,0];
      point[axis] = direction / 2;
      point[(axis + 1) % 3] = a;
      point[(axis + 2) % 3] = b;
      return point;
    });
    if (direction < 0) points.reverse();
    face(box, points, normal);
    const top = normal[1] === 1;
    const length = Math.hypot(1,drop);
    face(slope, points.map(([x,y,z]) => [x,y === high && z === high ? y-drop : y,z]),
      top ? [0,1/length,drop/length] : normal);
  }

  const cylinder = mesh(), sides = 24;
  const circle = Array.from({ length: sides }, (_, i) => {
    const angle = i * 2 * Math.PI / sides;
    return [Math.cos(angle) / 2, Math.sin(angle) / 2];
  });
  for (let i = 0; i < sides; i++) {
    const [x,z] = circle[i], [x1,z1] = circle[(i + 1) % sides];
    const length = Math.hypot(x + x1, z + z1);
    face(cylinder, [[x,low,z],[x,high,z],[x1,high,z1],[x1,low,z1]], [(x+x1)/length,0,(z+z1)/length]);
  }
  face(cylinder, circle.map(([x,z]) => [x,low,z]), [0,-1,0]);
  face(cylinder, circle.map(([x,z]) => [x,high,z]).reverse(), [0,1,0]);

  // Apply local tilt about Z, then yaw about world Y. glTF uses the same order.
  function rotate(x, y, z, yaw, tilt) {
    const a = x*Math.cos(tilt) - y*Math.sin(tilt);
    const b = x*Math.sin(tilt) + y*Math.cos(tilt);
    return [a*Math.cos(yaw) + z*Math.sin(yaw), b, -a*Math.sin(yaw) + z*Math.cos(yaw)];
  }
  function rotation(part) {
    const yaw = (part.yaw || 0)/2, tilt = (part.tilt || 0)/2;
    return [Math.sin(yaw)*Math.sin(tilt), Math.sin(yaw)*Math.cos(tilt),
      Math.cos(yaw)*Math.sin(tilt), Math.cos(yaw)*Math.cos(tilt)];
  }
  function center(part) {
    return part.p.map((value, axis) => value + part.s[axis] / 2);
  }

  // Box faces are ordered +X, -X, +Y, -Y, +Z, -Z. The street faces -Z.
  function faceMaterial(part, face) {
    return face === 5 && part.frontPaint ? part.frontPaint : part.material;
  }
  return { faceMaterial, drop, shapes: { box, cylinder, slope }, center, rotate, rotation };
})();
