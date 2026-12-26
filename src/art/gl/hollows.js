// (3.1) The hollows of a shape: under a chin, between an arm and the side, in the folds of a robe, below a belly — how open each
// point of it is to the air about it, worked out once as it is made. The brush gathers its pigment there (gl/figure.js).
// (Set beside what Blender works out for the same shapes, by following light: the same places, near enough, in two or three
// thousandths of a second.)

/** Ways to look from a point, spread evenly. */
const WAYS = Array.from({ length: 24 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 24;
  const r = Math.sqrt(1 - y * y);
  const a = i * 2.399963;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
});
let grid = new Uint8Array(0);

/**
 * How open each point is: 1, nothing near it … 0, shut in. pos: x, y, z of each; idx: the threes of them that make the skin;
 * nor: which way each faces, four numbers a point (-127 … 127). far: how far off a thing still counts.
 */
export function hollows(pos, idx, n, nor, { far = 9, cell = 0.6, most = 64 } = {}) {
  const out = new Float32Array(n).fill(1);
  if (!idx.length) return out;
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < idx.length; i++) {
    for (let c = 0; c < 3; c++) {
      const v = pos[idx[i] * 3 + c];
      if (v < lo[c]) lo[c] = v;
      if (v > hi[c]) hi[c] = v;
    }
  }
  // the space it takes up, in small cells, with room about it (so no look out of it leaves the picture)
  const s = Math.max(cell, Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / most);
  const pad = Math.ceil(far / s) + 2;
  const [nx, ny, nz] = [0, 1, 2].map((c) => Math.ceil((hi[c] - lo[c]) / s) + 1 + pad * 2);
  const [x0, y0, z0] = lo.map((v) => v - pad * s);
  const all = nx * ny * nz;
  if (grid.length < all) grid = new Uint8Array(all);
  else grid.fill(0, 0, all);
  const [sy, sz] = [nx, nx * ny];
  const q = 1 / s;
  const seen = new Uint8Array(n);
  for (let t = 0; t < idx.length; t += 3) {
    const [ka, kb, kc] = [idx[t], idx[t + 1], idx[t + 2]];
    seen[ka] = seen[kb] = seen[kc] = 1;
    const ax = (pos[ka * 3] - x0) * q;
    const ay = (pos[ka * 3 + 1] - y0) * q;
    const az = (pos[ka * 3 + 2] - z0) * q;
    const ux = (pos[kb * 3] - x0) * q - ax;
    const uy = (pos[kb * 3 + 1] - y0) * q - ay;
    const uz = (pos[kb * 3 + 2] - z0) * q - az;
    const vx = (pos[kc * 3] - x0) * q - ax;
    const vy = (pos[kc * 3 + 1] - y0) * q - ay;
    const vz = (pos[kc * 3 + 2] - z0) * q - az;
    const long = Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2));
    const m = Math.min(24, Math.ceil(long * 1.2) || 1);
    for (let i = 0; i <= m; i++) {
      for (let j = 0; j <= m - i; j++) {
        const [a, b] = [i / m, j / m];
        grid[((ax + ux * a + vx * b) | 0) + sy * ((ay + uy * a + vy * b) | 0) + sz * ((az + uz * a + vz * b) | 0)] = 1;
      }
    }
  }
  const D = [];
  for (let d = 1.6; d * s < far; d *= 1.45) D.push(d);
  const K = D.length;
  const off = new Int32Array(WAYS.length * K);
  WAYS.forEach(([x, y, z], w) => D.forEach((d, k) => {
    off[w * K + k] = Math.round(x * d) + sy * Math.round(y * d) + sz * Math.round(z * d);
  }));
  const less = D.map((d) => 1 - (0.55 * d * s) / far);
  for (let k = 0; k < n; k++) {
    if (!seen[k]) continue;
    const [a, b, c] = [nor[k * 4] / 127, nor[k * 4 + 1] / 127, nor[k * 4 + 2] / 127];
    const at = (((pos[k * 3] - x0) * q + a * 0.9) | 0) + sy * (((pos[k * 3 + 1] - y0) * q + b * 0.9) | 0) + sz * (((pos[k * 3 + 2] - z0) * q + c * 0.9) | 0);
    let sum = 0;
    let hid = 0;
    for (let w = 0; w < WAYS.length; w++) {
      const f = WAYS[w][0] * a + WAYS[w][1] * b + WAYS[w][2] * c;
      if (f < 0.15) continue;
      sum += f;
      for (let e = 0; e < K; e++) {
        if (!grid[at + off[w * K + e]]) continue;
        hid += f * less[e];
        break;
      }
    }
    out[k] = 1 - hid / (sum || 1);
  }
  return out;
}
