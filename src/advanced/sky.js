// Small analytic sky. JS is the source of truth; shaders.js repeats the same gradient (keep in sync).
// Produces sky colours, sun colour and 9 spherical-harmonic coefficients (Ramamoorthi & Hanrahan 2001).
RajSee.adv.sky = (() => {
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const clamp01 = x => Math.min(1, Math.max(0, x));
  // keyframes by sun altitude (degrees). Linear-light colours. Horizon is dusty and warm (semi-arid haze).
  const KEYS = [
    { alt: -8, zen: [0.004, 0.008, 0.03], hor: [0.03, 0.025, 0.04],  sun: [0, 0, 0],       irr: 0 },
    { alt: 0,  zen: [0.04, 0.09, 0.28],   hor: [1.10, 0.50, 0.28],   sun: [1.0, 0.42, 0.16], irr: 0.9 },
    { alt: 8,  zen: [0.11, 0.19, 0.40],   hor: [1.00, 0.68, 0.46],   sun: [1.0, 0.62, 0.34], irr: 2.4 },
    { alt: 25, zen: [0.13, 0.32, 0.66],   hor: [0.78, 0.82, 0.84],   sun: [1.0, 0.82, 0.62], irr: 3.8 },
    { alt: 60, zen: [0.14, 0.35, 0.70],   hor: [0.68, 0.78, 0.88],   sun: [1.0, 0.92, 0.80], irr: 4.6 }   // dusty sky: paler zenith than a clean-air blue
  ];
  function params(altitudeRad, { studio = false } = {}) {
    const alt = altitudeRad * 180 / Math.PI;
    let i = 0;
    while (i < KEYS.length - 2 && alt > KEYS[i + 1].alt) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = clamp01((alt - a.alt) / (b.alt - a.alt));
    let zen = lerp(a.zen, b.zen, t), hor = lerp(a.hor, b.hor, t);
    let sun = lerp(a.sun, b.sun, t), irr = a.irr + (b.irr - a.irr) * t;
    const gnd = hor.map(v => v * 0.28 + 0.03);                       // warm dusty ground bounce
    if (studio) { zen = [0.8, 0.8, 0.8]; hor = [0.8, 0.8, 0.8]; irr = 0; }
    return { zen, hor, gnd, sunColor: sun, sunIrradiance: irr * Math.PI * 0.35 };
  }
  // same formula as shaders.js sky() but without the sun disc
  function radiance(d, p, sunDir) {
    const h = Math.max(d[1], 0);
    let c = lerp(p.hor, p.zen, Math.pow(h, 0.45));
    if (d[1] < 0) c = lerp(p.hor, p.gnd, 1 - Math.exp(d[1] * 14));
    const mu = Math.max(d[0] * sunDir[0] + d[1] * sunDir[1] + d[2] * sunDir[2], 0);
    const glow = Math.pow(mu, 6) * 0.12 + Math.pow(mu, 48) * 0.35;
    return c.map((v, k) => v + p.sunColor[k] * glow * (p.sunIrradiance > 0 ? 1 : 0));
  }
  // project radiance(dir) onto 9 SH bands: order L00, L1-1, L10, L11, L2-2, L2-1, L20, L21, L22
  function sh9(p, sunDir, nu = 24, nv = 48) {
    const out = Array.from({ length: 9 }, () => [0, 0, 0]);
    for (let i = 0; i < nu; i++) {
      const th = (i + 0.5) / nu * Math.PI, st = Math.sin(th), ct = Math.cos(th);
      for (let j = 0; j < nv; j++) {
        const ph = (j + 0.5) / nv * 2 * Math.PI;
        const x = st * Math.cos(ph), y = ct, z = st * Math.sin(ph);
        const w = st * (Math.PI / nu) * (2 * Math.PI / nv), L = radiance([x, y, z], p, sunDir);
        const Y = [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z,
          0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)];
        for (let k = 0; k < 9; k++) for (let c = 0; c < 3; c++) out[k][c] += L[c] * Y[k] * w;
      }
    }
    return out;
  }
  // CPU mirror of the shader irradiance evaluation (used by tests)
  function irradiance(sh, n) {
    const [x, y, z] = n, c1 = 0.429043, c2 = 0.511664, c3 = 0.743125, c4 = 0.886227, c5 = 0.247708;
    return [0, 1, 2].map(c => c1 * sh[8][c] * (x * x - y * y) + c3 * sh[6][c] * z * z + c4 * sh[0][c] - c5 * sh[6][c]
      + 2 * c1 * (sh[4][c] * x * y + sh[7][c] * x * z + sh[5][c] * y * z) + 2 * c2 * (sh[3][c] * x + sh[1][c] * y + sh[2][c] * z));
  }
  return { params, radiance, sh9, irradiance };
})();
