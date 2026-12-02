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
    const vertex = (point, normal, material, skyVisibility = 1) => {
      const index = vertices.length / 9;
      vertices.push(...point, ...normal, material, skyVisibility, 0);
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
        const n = norm([offset[0]/size, .52 + offset[1]/size, offset[2]/size]);
        const skyVisibility = .42 + .48*(r/size) + .10*z;
        const right = norm(cross(n, [Math.cos(a), 0, Math.sin(a)]));
        const up = cross(n, right);
        const length = 0.11 + random()*0.18, width = length * (0.37 + random()*0.18);
        const angle = random()*6.28;
        const x = add(mul(right, Math.cos(angle)), mul(up, Math.sin(angle)));
        const y = cross(n, x);
        const first = vertex(add(p, mul(x, -length)), n, green, skyVisibility);
        vertex(add(p, mul(y, width)), n, green, skyVisibility);
        vertex(add(p, mul(x, length)), n, green, skyVisibility);
        vertex(add(p, mul(y, -width)), n, green, skyVisibility);
        cards.push(first, first+1, first+2, first, first+2, first+3);
      }
    }
    function tree(x, z, height, width, density = 1) {
      const base = [x, -0.48, z], shoulder = add(base, [0.16, height*0.50, -0.16]);
      const top = add(base, [-0.22, height*0.87, 0.15]);
      branch(base, shoulder, 0.21, 0.12);
      branch(shoulder, top, 0.125, 0.028);
      crown(top, width*0.45, 340*density);
      for (let i = 0; i < 9; i++) {
        const a = i*2.39996 + random()*0.4;
        const r = width*(0.39 + random()*0.30);
        const tip = add(base, [Math.cos(a)*r, height*(0.6 + random()*0.34), Math.sin(a)*r]);
        const trunk = add(shoulder, mul(sub(top, shoulder), random()*0.53));
        branch(trunk, tip, 0.045 + random()*0.027, 0.008);
        const fork = add(trunk, mul(sub(tip,trunk), .55));
        const twig = add(fork,[Math.cos(a+.8)*width*.28, height*.12, Math.sin(a+.8)*width*.28]);
        branch(fork, twig, .026, .007);
        crown(twig, width*.23, 50*density);
        crown(tip, width*(0.24 + random()*0.14), 85*density);
      }
    }
    tree(-3.7, 0.3, 7.9, 3.6);
    tree(-5.1, 23.5, 9.1, 4.5);
    tree(23, 28, 8.2, 4.2);
    tree(15.4, -.38, 5.8, 2.75);
    // Across the side road, the master bay looks onto tree cover at window height.
    tree(-21, .5, 7.7, 4.9, .62);
    tree(-28, 5.8, 6.4, 4.2, .48);
    tree(-19, 12.4, 8.1, 4.8);
    tree(-18, 35, 7.1, 4.2);
    tree(2.8, 36.6, 8.3, 4.6);
    for (const [x,z,h,w] of [[-27,31,7.4,5.6],[-8,40,8.6,5.9],[11,38,7.3,5.5],[34,19,8.7,5.2],[-23,-5,6.8,4.8]]) {
      tree(x,z,h,w,.42);
    }
    // The young tree outside the utility pillar has a slender trunk and compact crown.
    branch([2.45,-.52,-6.00], [2.52,2.25,-6.02], .041, .016);
    crown([2.52,2.3,-6.02], .86, 160);
    // Sparse grass on the dry street shoulders. Leave the gate approach and garden clear.
    const straw = materials.indexOf("verge");
    for (let i = 0; i < 1400; i++) {
      const x = -8.8 + random() * 34, z = -10 + random() * 36;
      if (x > -2.55 && z > -5.25 && z < 21.28) continue;
      if (x > -2.7 && x < 1.35 && z < -5.1) continue;
      const height = .045 + random() * .15;
      for (let j = 0; j < 6; j++) {
        const a = random() * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
        const bx = x + dx * .07, bz = z + dz * .07;
        const n = [dx*.6,.8,dz*.6];
        const v = vertex([bx-.019*dz,-.519,bz+.019*dx], n, straw);
        vertex([bx+.019*dz,-.519,bz-.019*dx], n, straw);
        vertex([bx+.10*dx,-.519+height,bz+.10*dz], n, straw);
        cards.push(v,v+1,v+2);
      }
    }
    return { vertices: new Float32Array(vertices), bark: indices, leaves: cards };
  }
  return { build };
})();
