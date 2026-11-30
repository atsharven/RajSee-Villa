// Illustrative street trees. Branches and leaf cards stay outside the survey model.
RajSee.adv.foliage = (() => {
  const { add, sub, cross, norm, mul } = RajSee.adv.math;
  function build(materials) {
    let seed = 23797;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const vertices = [], indices = [], cards = [];
    const bark = materials.indexOf("trunk"), green = materials.indexOf("leaf");
    const vertex = (point, normal, material) => {
      const index = vertices.length / 9;
      vertices.push(...point, ...normal, material, 0, 0);
      return index;
    };
    function branch(a, b, width, tip) {
      const axis = norm(sub(b, a));
      const tangent = norm(cross(axis, [0, 0, 1]));
      const radial = cross(axis, tangent);
      const start = vertices.length / 9;
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI / 3;
        const n = add(mul(tangent, Math.cos(angle)), mul(radial, Math.sin(angle)));
        vertex(add(a, mul(n, width)), n, bark);
        vertex(add(b, mul(n, tip)), n, bark);
        if (i) {
          const j = start + (i - 1) * 2;
          indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
        }
      }
    }
    function crown(center, size, density) {
      for (let i = 0; i < density; i++) {
        const a = random() * Math.PI * 2, z = random() * 2 - 1;
        const r = Math.cbrt(random()) * size, xy = Math.sqrt(1 - z*z);
        const offset = [Math.cos(a)*r*xy, z*r*0.64, Math.sin(a)*r*xy];
        const p = add(center, offset);
        const n = norm([offset[0]*0.45, Math.abs(offset[1])*0.22 + 0.7, offset[2]*0.45]);
        const right = norm(cross(n, [Math.cos(a), 0, Math.sin(a)]));
        const up = cross(n, right);
        const length = 0.09 + random()*0.14, width = length * (0.37 + random()*0.18);
        const angle = random()*6.28;
        const x = add(mul(right, Math.cos(angle)), mul(up, Math.sin(angle)));
        const y = cross(n, x);
        const first = vertex(add(p, mul(x, -length)), n, green);
        vertex(add(p, mul(y, width)), n, green);
        vertex(add(p, mul(x, length)), n, green);
        vertex(add(p, mul(y, -width)), n, green);
        cards.push(first, first+1, first+2, first, first+2, first+3);
      }
    }
    function tree(x, z, height, width) {
      const base = [x, -0.48, z], shoulder = add(base, [0.16, height*0.50, -0.16]);
      const top = add(base, [-0.22, height*0.87, 0.15]);
      branch(base, shoulder, 0.21, 0.12);
      branch(shoulder, top, 0.125, 0.028);
      crown(top, width*0.43, 310);
      for (let i = 0; i < 9; i++) {
        const a = i*2.39996 + random()*0.4;
        const r = width*(0.39 + random()*0.30);
        const tip = add(base, [Math.cos(a)*r, height*(0.6 + random()*0.34), Math.sin(a)*r]);
        const trunk = add(shoulder, mul(sub(top, shoulder), random()*0.53));
        branch(trunk, tip, 0.045 + random()*0.027, 0.008);
        crown(tip, width*(0.24 + random()*0.14), 135);
      }
    }
    tree(-3.7, 0.3, 7.9, 3.6);
    tree(-5.1, 23.5, 9.1, 4.5);
    tree(23, 28, 8.2, 4.2);
    return { vertices: new Float32Array(vertices), bark: indices, leaves: cards };
  }
  return { build };
})();
