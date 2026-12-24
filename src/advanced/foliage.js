// Illustrative street trees. Branches and leaf cards stay outside the survey model.
RajSee.adv.foliage = (() => {
  const { add, sub, cross, norm, mul } = RajSee.adv.math;
  function build(materials, parts, atlas) {
    let seed = 23797;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const vertices = [], indices = [], cards = [];
    const bark = materials.indexOf("trunk"), green = materials.indexOf("leaf");
    const vertex = (point, normal, material, skyVisibility = 1) => {
      const index = vertices.length / 9;
      // Leaves carry crown openness; other unbaked context uses the atlas daylight texel.
      const uv = material === green ? [skyVisibility, 0] : [.5/atlas.width, .5/atlas.height];
      vertices.push(...point, ...normal, material, ...uv);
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
        // A short spray of leaflets shares a direction, with the outer tips drooping.
        const angle = random()*2*Math.PI;
        const shoot = add(mul(right, Math.cos(angle)), mul(up, Math.sin(angle)));
        const across = cross(n, shoot);
        const reach = .10 + random()*.13;
        for (let j = 0; j < 5; j++) {
          const side = j%2 ? -1 : 1, t = (j+1)/5;
          const root = add(p, mul(shoot, (t-.5)*reach*2));
          const axis = norm(add(mul(shoot,.5+t*.45), mul(across,side*(1.15-t*.55))));
          const breadth = cross(n,axis), length = .08+random()*.095;
          const middle = add(root,mul(axis,length*.47));
          const tip = add(add(root,mul(axis,length)),[0,-length*.19,0]);
          const width = length*(.16+random()*.1);
          const first = vertex(root,n,green,skyVisibility*.80);
          vertex(add(middle,mul(breadth,width)), n, green, skyVisibility);
          vertex(tip,n,green,Math.min(1,skyVisibility*1.07));
          vertex(add(middle,mul(breadth,-width)), n, green, skyVisibility);
          cards.push(first,first+1,first+2,first,first+2,first+3);
        }
      }
    }
    function tree(x, z, height, width, density = 1, trunkWidth = .21) {
      const base = [x, -0.48, z], shoulder = add(base, [0.16, height*0.50, -0.16]);
      const top = add(base, [-0.22, height*0.87, 0.15]);
      branch(base, shoulder, trunkWidth, trunkWidth*.61);
      branch(shoulder, top, trunkWidth*.63, trunkWidth*.13);
      crown(top, width*0.45, 340*density);
      for (let i = 0; i < 9; i++) {
        const a = i*2.39996 + random()*0.4;
        const r = width*(0.39 + random()*0.30);
        const tip = add(base, [Math.cos(a)*r, height*(0.6 + random()*0.34), Math.sin(a)*r]);
        const trunk = add(shoulder, mul(sub(top, shoulder), random()*0.53));
        branch(trunk, tip, trunkWidth*(.20 + random()*.17), .008);
        const fork = add(trunk, mul(sub(tip,trunk), .55));
        const twig = add(fork,[Math.cos(a+.8)*width*.28, height*.12, Math.sin(a+.8)*width*.28]);
        branch(fork, twig, .026, .007);
        crown(twig, width*.23, 50*density);
        crown(tip, width*(0.24 + random()*0.14), 85*density);
      }
    }
    tree(-3.7, 0.3, 7.9, 3.6);
    tree(-6.7, 10.7, 10.5, 4.7, 1.08, .39);
    tree(-5.1, 23.5, 10.3, 4.8, 1.07, .32);
    tree(10.8, -8.65, 8.5, 3.25, .92, .28);
    tree(23, 28, 8.2, 4.2);
    tree(15.4, -1.25, 5.8, 2.75);
    // Rear street tree, bend in the front road and planting behind the adjoining garden.
    tree(4.35, 22.25, 8.1, 3.0, .86, .18);
    tree(13.45, -3.08, 4.3, 1.86, .86, .12);
    tree(18.4, -7.2, 5.1, 3.2, .81, .28);
    tree(-5.4, -5.65, 5.7, 3.1, .78);
    tree(3.8, -21, 6.5, 5.8, .52);
    tree(13.6, -23, 6.2, 5.4, .62);
    // Across the side road, the master bay looks onto tree cover at window height.
    tree(-21, .5, 7.7, 4.9, .62);
    tree(-28, 5.8, 6.4, 4.2, .48);
    tree(-19, 12.4, 8.1, 4.8);
    tree(-18, 35, 7.1, 4.2);
    tree(2.8, 36.6, 8.3, 4.6);
    for (const [x,z,h,w] of [[-27,31,7.4,5.6],[-8,40,8.6,5.9],[11,38,7.3,5.5],[34,19,8.7,5.2],[-23,-5,6.8,4.8],[-30,17,9.2,5.2],[-24,40,8.6,6.1],[18,40,10.3,5.1],[30,34,8.9,5.8]]) {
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
    // Each tuft inherits its soil face's baked light. Keep hardware and edging exposed.
    const turf = [], greenGrass = materials.indexOf("grass");
    const obstacles = parts.filter(p => p.name.startsWith("Garden inspection cover") || p.name === "Curved garden edging");
    for (const [index, bed] of parts.entries()) {
      if (bed.name !== "Garden soil") continue;
      const [x,y,z] = bed.p, [w,h,d] = bed.s, face = atlas.byPart[index][2];
      for (let i = 0; i < w*d*105; i++) {
        const bx = x+.018+random()*(w-.036), bz = z+random()*d;
        if (obstacles.some(p => bx > p.p[0]-.04 && bx < p.p[0]+p.s[0]+.04 &&
          bz > p.p[2]-.04 && bz < p.p[2]+p.s[2]+.04)) continue;
        const u = (face.x + (bz-z)/d*face.w)/atlas.width, v = (face.y + (bx-x)/w*face.h)/atlas.height;
        for (let j = 0; j < 4; j++) {
          const a = random()*2*Math.PI, dx = Math.cos(a), dz = Math.sin(a);
          const tip = .024 + random()*.042, half = .003 + random()*.003;
          const start = vertices.length / 9;
          for (const [side,lean,rise] of [[-half,0,0],[half,0,0],[0,tip*.56,tip]]) {
            vertices.push(bx+side*dz+lean*dx,y+h+rise,bz-side*dx+lean*dz, dx*.50,.866,dz*.50,greenGrass,u,v);
          }
          turf.push(start,start+1,start+2);
        }
      }
    }
    return { vertices: new Float32Array(vertices), bark: indices, leaves: cards, turf };
  }
  return { build };
})();
