// (3.1) The trees and grasses, painted leaf by leaf. Every crown is made of
// clumps; every clump is a dark body, then leaves of three lighter tones
// thrown over it, thickest where the light comes from above, with ink where
// it turns under. Trunks have a lit side, a shaded side and bark. The light
// here only comes from above: which side the sun is on is put in by the 3D
// view (gl/decor.js), which turns with the hour.
//
// Each painter: (ctx, rnd, fx, fy, H, season, v): its foot at (fx, fy), H tall, v: which of its kind.

import { INK, rgba } from './ink.js';

const SNOW = [248, 250, 252];

/** Four tones of leaf: under, body, lit, the brightest edge. */
const PAL = {
  leaf: {
    spring: [[64, 104, 66], [110, 152, 84], [162, 190, 108], [208, 222, 146]],
    summer: [[36, 78, 60], [68, 116, 78], [114, 154, 90], [168, 192, 116]],
    autumn: [[132, 70, 38], [188, 108, 48], [222, 152, 70], [244, 196, 112]],
    winter: [[96, 100, 94], [128, 132, 124], [160, 162, 152], [196, 198, 188]],
  },
  maple: { autumn: [[110, 38, 32], [170, 60, 42], [212, 96, 54], [238, 146, 82]] },
  gold: { autumn: [[136, 92, 34], [194, 146, 52], [226, 186, 78], [246, 220, 128]] },
  peach: { spring: [[178, 108, 126], [226, 158, 174], [246, 198, 206], [255, 234, 234]] },
  plum: { spring: [[158, 150, 152], [216, 210, 206], [240, 235, 230], [254, 252, 248]] },
  dark: {
    spring: [[38, 68, 54], [58, 96, 66], [86, 124, 76], [128, 156, 94]],
    summer: [[28, 56, 48], [46, 82, 62], [72, 108, 70], [110, 138, 84]],
    autumn: [[52, 42, 32], [92, 70, 44], [140, 102, 56], [190, 146, 82]],
    winter: [[44, 54, 52], [72, 84, 80], [108, 118, 110], [150, 158, 148]],
  },
  pine: {
    spring: [[26, 56, 50], [48, 88, 70], [86, 122, 82], [140, 162, 104]],
    summer: [[22, 50, 46], [42, 80, 66], [78, 114, 78], [130, 154, 98]],
    autumn: [[30, 54, 46], [56, 84, 62], [96, 118, 76], [150, 158, 100]],
    winter: [[34, 56, 54], [58, 82, 76], [92, 114, 100], [140, 156, 136]],
  },
  poplar: {
    spring: [[92, 122, 74], [142, 170, 108], [184, 202, 136], [216, 226, 170]],
    summer: [[74, 100, 66], [116, 142, 92], [152, 172, 112], [192, 204, 146]],
    autumn: [[152, 96, 30], [212, 154, 46], [238, 194, 78], [252, 226, 134]],
    winter: [[128, 118, 104], [150, 140, 124], [176, 166, 148], [200, 192, 176]],
  },
  willow: {
    spring: [[100, 134, 62], [150, 180, 88], [186, 206, 116], [216, 228, 150]],
    summer: [[50, 98, 62], [88, 138, 80], [128, 170, 98], [172, 198, 124]],
    autumn: [[132, 112, 48], [178, 158, 70], [208, 188, 96], [230, 214, 134]],
    winter: [[98, 96, 86], [126, 122, 110], [150, 146, 132], [176, 172, 158]],
  },
};
const BARK = { grey: [[62, 54, 48], [104, 92, 80], [150, 136, 118]], red: [[66, 46, 38], [122, 86, 64], [172, 130, 96]], pale: [[92, 82, 70], [142, 130, 112], [186, 174, 152]], old: [[44, 38, 34], [82, 70, 60], [126, 110, 92]] };

const jog = (c, rnd, k = 14) => {
  const d = (rnd() - 0.5) * k;
  return [c[0] + d, c[1] + d * 0.9, c[2] + d * 0.7];
};

function dab(ctx, x, y, r, c, a = 1, squash = 0.8) {
  ctx.fillStyle = rgba(c, a);
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * squash, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** One leaf (or a spray of them): a short stroke of the brush, thick in the middle. */
function leaf(ctx, x, y, len, wid, a, c, al = 1) {
  const cx = Math.cos(a);
  const sy = Math.sin(a);
  const hx = (cx * len) / 2;
  const hy = (sy * len) / 2;
  const wx = (-sy * wid) / 1.1;
  const wy = (cx * wid) / 1.1;
  ctx.fillStyle = rgba(c, al);
  ctx.beginPath();
  ctx.moveTo(x - hx, y - hy);
  ctx.quadraticCurveTo(x + wx, y + wy, x + hx, y + hy);
  ctx.quadraticCurveTo(x - wx, y - wy, x - hx, y - hy);
  ctx.fill();
}

/** Points along a bent line through pts (Catmull–Rom), n to a stretch. */
function along(pts, n = 6) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** A limb: a body with its bark, a lit edge, a shaded one, ink down both sides, breaking off here and there. */
function limb(ctx, rnd, pts, w0, w1, bark, { ink = 0.85, lines = true } = {}) {
  const P = along(pts, 7);
  const n = P.length - 1;
  const L = [];
  const R = [];
  P.forEach(([x, y], i) => {
    const a = P[Math.max(0, i - 1)];
    const b = P[Math.min(n, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = ((w0 + (w1 - w0) * (i / n) ** 0.8) / 2) * (1 + (rnd() - 0.5) * 0.16);
    L.push([x + ((b[1] - a[1]) / d) * w, y - ((b[0] - a[0]) / d) * w]);
    R.push([x - ((b[1] - a[1]) / d) * w, y + ((b[0] - a[0]) / d) * w]);
  });
  const shape = () => {
    ctx.beginPath();
    L.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = n; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
    ctx.closePath();
  };
  ctx.fillStyle = rgba(bark[1], 1);
  shape();
  ctx.fill();
  // the lit side (to the right as painted; the 3D view turns the light itself) and the deep one
  for (const [side, col, al] of [[L, bark[0], 0.62], [R, bark[2], 0.5]]) {
    ctx.fillStyle = rgba(col, al);
    ctx.beginPath();
    side.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = n; i >= 0; i--) ctx.lineTo(P[i][0] * 0.62 + side[i][0] * 0.38, P[i][1] * 0.62 + side[i][1] * 0.38);
    ctx.closePath();
    ctx.fill();
  }
  // bark
  if (w0 > 3 && lines) {
    ctx.lineWidth = 0.35;
    for (let k = 0; k < w0 * 2.6; k++) {
      const i = Math.floor(rnd() * (n - 2));
      const f = rnd() * 0.8 + 0.1;
      const m = Math.min(n, i + 1 + Math.floor(rnd() * 3));
      ctx.strokeStyle = rgba(INK, 0.25 + rnd() * 0.35);
      ctx.beginPath();
      ctx.moveTo(L[i][0] + (R[i][0] - L[i][0]) * f, L[i][1] + (R[i][1] - L[i][1]) * f);
      ctx.lineTo(L[m][0] + (R[m][0] - L[m][0]) * (f + (rnd() - 0.5) * 0.12), L[m][1] + (R[m][1] - L[m][1]) * f);
      ctx.stroke();
    }
  }
  for (const side of [L, R]) {
    ctx.strokeStyle = rgba(INK, ink);
    let on = false;
    for (let i = 0; i < n; i++) {
      if (!on || rnd() < 0.12) {
        if (on) ctx.stroke();
        ctx.lineWidth = Math.max(0.3, Math.min(0.95, w0 * 0.09)) * (0.7 + rnd() * 0.6);
        ctx.beginPath();
        ctx.moveTo(side[i][0], side[i][1]);
        on = true;
      }
      ctx.lineTo(side[i + 1][0], side[i + 1][1]);
    }
    if (on) ctx.stroke();
  }
}

/** Roots gripping the ground. */
function roots(ctx, rnd, fx, fy, w, bark) {
  for (const s of [-1, 1]) limb(ctx, rnd, [[fx + s * w * 0.22, fy - w * 0.55], [fx + s * w * 0.62, fy - w * 0.1], [fx + s * w * (0.95 + rnd() * 0.4), fy + w * 0.12]], w * 0.36, w * 0.05, bark, { lines: false });
}

/**
 * A clump of leaves about (x, y), R across, as deep as `sq` of that. size: how long a leaf is.
 * deep: a clump at the back (a tone darker, no bright edge).
 */
function clump(ctx, rnd, x, y, R, sq, pal, { size = 2.6, deep = false, dense = 1, ink = 1, tip = null } = {}) {
  const [c0, c1, c2, c3] = pal;
  const at = (r, a) => [x + Math.cos(a) * r * R, y + Math.sin(a) * r * R * sq];
  // the body: scalloped, no smooth edge anywhere
  for (let k = 0; k < 9; k++) {
    const [px, py] = at(0.5, (k / 9) * Math.PI * 2 + rnd());
    dab(ctx, px, py, R * (0.42 + rnd() * 0.12), c0, 1, sq);
  }
  dab(ctx, x, y, R * 0.66, c0, 1, sq);
  const rim = Math.round(R * 2.6 * dense);
  for (let k = 0; k < rim; k++) {
    const a = rnd() * Math.PI * 2;
    const [px, py] = at(0.86 + rnd() * 0.2, a);
    leaf(ctx, px, py, size * (0.8 + rnd() * 0.6), size * 0.5, a + (rnd() - 0.5) * 1.5, jog(c0, rnd), 1);
  }
  // body tone
  const n = R * R * 0.2 * dense * (2.6 / size) ** 1.4;
  for (let k = 0; k < n * 1.25; k++) {
    const a = rnd() * Math.PI * 2;
    const [px, py] = at(Math.sqrt(rnd()) * 0.98, a);
    // (fewer the lower: each clump goes down into its own shade, and stands clear of the one under it)
    if (py > y + R * sq * (0.05 + rnd() * 0.75)) continue;
    leaf(ctx, px, py - R * 0.06, size * (0.8 + rnd() * 0.5), size * 0.46, rnd() * Math.PI, jog(c1, rnd, 18), deep ? 0.75 : 0.95);
  }
  if (deep) return;
  // lit: the upper part of it, thinning downward
  for (let k = 0; k < n * 1.1; k++) {
    const u = rnd();
    const a = -Math.PI * rnd();
    const [px, py0] = at(Math.sqrt(rnd()) * 0.95, a);
    const py = py0 + R * sq * (0.16 * u * u - 0.1);
    leaf(ctx, px, py, size * (0.75 + rnd() * 0.5), size * 0.46, (rnd() - 0.5) * 2.6, jog(tip && rnd() < 0.3 ? tip : c2, rnd, 18), 0.95);
  }
  for (let k = 0; k < n * 0.42; k++) {
    const a = -Math.PI * (0.12 + rnd() * 0.76);
    const [px, py] = at(0.62 + rnd() * 0.42, a);
    leaf(ctx, px, py, size * (0.7 + rnd() * 0.4), size * 0.44, (rnd() - 0.5) * 2.4, jog(c3, rnd, 12), 0.95);
  }
  // ink where it turns under: dots gathered, and a broken line about its foot
  for (let k = 0; k < n * 0.16 * ink; k++) {
    const a = Math.PI * (0.05 + rnd() * 0.95);
    const [px, py] = at(0.35 + rnd() * 0.6, a);
    leaf(ctx, px, py, size * 0.7, size * 0.36, rnd() * Math.PI, INK, 0.28 + rnd() * 0.3);
  }
  ctx.strokeStyle = rgba(INK, 0.5 * ink);
  for (let k = 0; k < R * 0.75; k++) {
    const a = Math.PI * (0.02 + rnd() * 1.02);
    const [px, py] = at(0.95 + rnd() * 0.08, a);
    ctx.lineWidth = 0.3 + rnd() * 0.35;
    ctx.beginPath();
    ctx.arc(px, py - size * 0.4, size * (0.4 + rnd() * 0.35), Math.PI * 0.1, Math.PI * 0.95);
    ctx.stroke();
  }
}

/** Snow lying along the top of a clump. */
function snowOn(ctx, rnd, x, y, R, sq, k = 1) {
  for (let i = 0; i < R * 1.1 * k; i++) {
    const a = -Math.PI * (0.1 + rnd() * 0.8);
    dab(ctx, x + Math.cos(a) * R * 0.82, y + Math.sin(a) * R * sq * (0.82 + rnd() * 0.16), R * (0.1 + rnd() * 0.12), SNOW, 0.96, 0.55);
  }
  dab(ctx, x, y - R * sq * 0.72, R * 0.55, SNOW, 0.94, 0.3);
}

/** Bare boughs dividing. */
function bough(ctx, rnd, x, y, a, len, w, depth, bark) {
  const b = a + (rnd() - 0.5) * 0.5;
  const mx = x + Math.cos(b) * len * 0.5;
  const my = y + Math.sin(b) * len * 0.5;
  const x1 = x + Math.cos(a) * len;
  const y1 = y + Math.sin(a) * len;
  limb(ctx, rnd, [[x, y], [mx, my], [x1, y1]], w, w * 0.52, bark, { lines: w > 5 });
  if (depth <= 0) return;
  const n = 2 + (rnd() < 0.55 ? 1 : 0);
  for (let i = 0; i < n; i++) bough(ctx, rnd, x1, y1, a + (i - (n - 1) / 2) * 0.72 + (rnd() - 0.5) * 0.5, len * (0.56 + rnd() * 0.2), w * 0.5, depth - 1, bark);
}

// ── the kinds ──

function leafy(ctx, rnd, fx, fy, H, season, v, opts = {}) {
  const lean = (rnd() - 0.5) * H * 0.16;
  const fork = [fx + lean, fy - H * (0.36 + rnd() * 0.06)];
  const bark = opts.bark || BARK.grey;
  const w = H * (opts.stout || 0.082);
  if (opts.stout) roots(ctx, rnd, fx, fy, w, bark);
  const trunk = [[fx, fy], [fx - lean * 0.35 + (rnd() - 0.5) * H * 0.04, fy - H * 0.18], fork];
  const R = H * 0.4 * (opts.wide || 1);
  const cx = fx + lean * 1.1;
  const cy = fy - H * 0.66;
  const tips = [[-0.66, 0.14], [0.66, 0.1], [-0.4, -0.34], [0.42, -0.36], [0, -0.62], [-0.05, 0.02]].map(([a, b]) => [cx + a * R + (rnd() - 0.5) * R * 0.14, cy + b * R * 0.86 + (rnd() - 0.5) * R * 0.12]);
  const bare = season === 'winter' && !opts.evergreen;
  if (bare) {
    limb(ctx, rnd, trunk, w, w * 0.62, bark);
    for (let i = 0; i < 4; i++) bough(ctx, rnd, fork[0], fork[1], -Math.PI / 2 + (i - 1.5) * 0.56 + (rnd() - 0.5) * 0.2, H * (0.2 + rnd() * 0.07), w * 0.46, 2, bark);
    for (let i = 0; i < 9; i++) dab(ctx, cx + (rnd() - 0.5) * R * 1.5, cy + (rnd() - 0.6) * R, H * 0.022, SNOW, 0.92, 0.45);
    return;
  }
  const kinds = PAL[opts.pal || 'leaf'];
  let pal = kinds[season] || PAL.leaf[season];
  let tip = null;
  if (!opts.pal && !opts.plain) {
    if (season === 'spring' && v % 4 === 1) pal = PAL.peach.spring;
    else if (season === 'spring' && v % 8 === 6) pal = PAL.plum.spring;
    else if (season === 'autumn') pal = v % 3 === 0 ? PAL.maple.autumn : v % 3 === 1 ? PAL.gold.autumn : pal;
    if (pal === PAL.peach.spring || pal === PAL.plum.spring) tip = [150, 178, 104];
  }
  const size = opts.size || 2.7;
  // the far side of the crown, deep; the boughs; then the clumps that catch the light
  for (const [x, y] of tips.slice(2, 5)) clump(ctx, rnd, x * 0.9 + cx * 0.1, y + R * 0.16, R * 0.46, 0.8, pal, { size, deep: true });
  for (const [x, y] of tips) limb(ctx, rnd, [fork, [(fork[0] + x) / 2 + (rnd() - 0.5) * 4, (fork[1] + y) / 2 + 3], [x, y + R * 0.12]], w * 0.46, w * 0.14, bark, { lines: false, ink: 0.7 });
  limb(ctx, rnd, trunk, w, w * 0.66, bark);
  for (const k of [4, 2, 3, 0, 1, 5]) {
    const [x, y] = tips[k];
    const r = R * (k === 5 ? 0.5 : k === 4 ? 0.46 : 0.42) * (0.94 + rnd() * 0.16);
    clump(ctx, rnd, x, y, r, 0.76, pal, { size, tip });
    if (season === 'winter') snowOn(ctx, rnd, x, y, r, 0.76);
  }
  // a few leaves already in the air under it
  for (let k = 0; k < 6; k++) leaf(ctx, cx + (rnd() - 0.5) * R * 2.1, cy + R * (0.5 + rnd() * 0.5), size * 0.8, size * 0.36, rnd() * 3, pal[2], 0.8);
}

function pine(ctx, rnd, fx, fy, H, season) {
  const bark = BARK.red;
  const pal = PAL.pine[season];
  const s = rnd() < 0.5 ? -1 : 1;
  const bend = H * (0.05 + rnd() * 0.08) * s;
  const w = H * 0.062;
  const spine = [[fx, fy], [fx + bend, fy - H * 0.26], [fx - bend * 0.7, fy - H * 0.54], [fx + bend * 0.55, fy - H * 0.8], [fx + bend * 0.2, fy - H * 0.94]];
  const on = along(spine, 10);
  const spot = (t) => on[Math.min(on.length - 1, Math.floor(t * (on.length - 1)))];
  const pads = [];
  const n = 7 + Math.floor(rnd() * 2);
  for (let i = 0; i < n; i++) {
    const t = 0.36 + (i / (n - 1)) * 0.64;
    const [bx, by] = spot(t);
    const side = i === n - 1 ? 0 : (i % 2 ? 1 : -1) * s;
    const reach = H * (0.27 - t * 0.13) * (0.85 + rnd() * 0.35);
    pads.push([bx + side * reach * 0.8, by - H * 0.012 * i - (side ? 0 : H * 0.02), reach * (side ? 0.8 : 0.72), bx, by, side]);
  }
  // the far ones first: a wash behind the trunk
  for (const [x, y, r, bx, , side] of pads) {
    if (!side || r < H * 0.1) continue;
    const px = bx - side * r * 0.42;
    for (let k = 0; k < r * 1.5; k++) {
      const a = rnd() * Math.PI * 2;
      const q = Math.sqrt(rnd());
      const sx = px + Math.cos(a) * q * r * 0.6;
      const sy = y + r * 0.2 + Math.sin(a) * q * r * 0.2;
      ctx.strokeStyle = rgba(jog(rnd() < 0.6 ? pal[0] : pal[1], rnd), 1);
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      for (let j = 0; j < 6; j++) {
        const b = -Math.PI * (0.1 + (0.8 * j) / 5);
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(b) * 3.4, sy + Math.sin(b) * 2.8);
      }
      ctx.stroke();
    }
  }
  for (const [x, y, , bx, by, side] of pads) if (side) limb(ctx, rnd, [[bx, by + H * 0.03], [(bx + x) / 2, by + H * 0.012], [x, y + H * 0.012]], w * 0.42, w * 0.16, bark, { lines: false });
  limb(ctx, rnd, spine, w, w * 0.26, bark);
  // a pad of needles: fans of fine strokes, each opening upward, laid over a dark flat body
  for (const [x, y, r] of pads) {
    const sq = 0.4;
    for (let k = 0; k < 8; k++) dab(ctx, x + (rnd() - 0.5) * r * 1.3, y + (rnd() - 0.4) * r * 0.26, r * (0.36 + rnd() * 0.14), pal[0], 1, 0.46);
    const fans = Math.round(r * 2.1);
    const all = [];
    for (let k = 0; k < fans; k++) {
      const a = rnd() * Math.PI * 2;
      const q = Math.sqrt(rnd());
      all.push([x + Math.cos(a) * r * q * 1.02, y + Math.sin(a) * r * q * sq]);
    }
    all.sort((a, b) => b[1] - a[1]);
    // (from the lowest up: the upper ones lie over, and are paler)
    for (const [px, py] of all) {
      const h = (y + r * sq - py) / (2 * r * sq);
      const c = jog(h > 0.72 ? pal[3] : h > 0.42 ? pal[2] : pal[1], rnd, 14);
      const len = 3.4 + rnd() * 1.8;
      ctx.strokeStyle = rgba(h < 0.2 && rnd() < 0.5 ? INK : c, 0.95);
      ctx.lineWidth = 0.42;
      ctx.beginPath();
      for (let q = 0; q < 8; q++) {
        const a = -Math.PI * (0.1 + (0.8 * q) / 7) + (rnd() - 0.5) * 0.12;
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len * 0.82);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = rgba(INK, 0.6);
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    for (let k = 0; k < r * 0.9; k++) {
      const px = x + (rnd() - 0.5) * r * 1.8;
      const py = y + r * sq * (0.55 + rnd() * 0.3);
      ctx.moveTo(px - 1.2, py + 0.3);
      ctx.lineTo(px + 1.2, py);
    }
    ctx.stroke();
    if (season === 'winter') snowOn(ctx, rnd, x, y - r * 0.12, r * 0.94, sq, 1.2);
  }
}

function dark(ctx, rnd, fx, fy, H, season) {
  const bark = BARK.old;
  const pal = PAL.dark[season];
  const lean = (rnd() - 0.5) * H * 0.18;
  const w = H * 0.11;
  const fork = [fx + lean, fy - H * 0.5];
  const R = H * 0.32;
  const cx = fx + lean * 0.8;
  const cy = fy - H * 0.74;
  const size = 2.7;
  const spots = [[-0.8, 0.16], [0.8, 0.2], [-0.52, -0.34], [0.54, -0.3], [0.02, -0.62], [-0.34, 0.2], [0.36, 0.26], [0, -0.1]].map(([a, b]) => [cx + a * R + (rnd() - 0.5) * R * 0.16, cy + b * R * 0.9 + (rnd() - 0.5) * R * 0.14]);
  for (const [x, y] of spots.slice(2, 5)) clump(ctx, rnd, x, y + R * 0.24, R * 0.44, 0.8, pal, { size, deep: true });
  for (const [x, y] of spots.slice(0, 5)) limb(ctx, rnd, [fork, [(fork[0] + x) / 2 + (rnd() - 0.5) * 7, (fork[1] + y) / 2 + 5], [x, y + R * 0.12]], w * 0.42, w * 0.12, bark, { lines: false });
  roots(ctx, rnd, fx, fy, w, bark);
  limb(ctx, rnd, [[fx - lean * 0.1, fy + 1], [fx - lean * 0.4 + (rnd() - 0.5) * 6, fy - H * 0.2], fork], w, w * 0.62, bark);
  // moss on the weather side, a hollow now and then
  for (let k = 0; k < 14; k++) dab(ctx, fx - w * (0.15 + rnd() * 0.3), fy - rnd() * H * 0.3, 0.8 + rnd() * 1.1, season === 'winter' ? [120, 130, 120] : [86, 118, 66], 0.8, 0.8);
  if (rnd() < 0.4) dab(ctx, fx + (rnd() - 0.3) * w * 0.3, fy - H * 0.2, w * 0.17, [26, 22, 20], 0.95, 1.5);
  for (const k of [4, 2, 3, 0, 1, 7, 5, 6]) {
    const [x, y] = spots[k];
    const r = R * (k === 7 ? 0.48 : 0.42) * (0.92 + rnd() * 0.18);
    clump(ctx, rnd, x, y, r, 0.74, pal, { size, ink: 1.3 });
    if (season === 'winter') snowOn(ctx, rnd, x, y, r, 0.74);
  }
  // hanging vines, a leaf here and there
  for (let i = 0; i < 6; i++) {
    const x = cx + (rnd() - 0.5) * R * 1.7;
    const y = cy + R * (0.32 + rnd() * 0.2);
    const len = H * (0.08 + rnd() * 0.13);
    ctx.strokeStyle = rgba(INK, 0.6);
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 2.4, y + len * 0.5, x - 1, y + len);
    ctx.stroke();
    for (let k = 1; k < 5; k++) leaf(ctx, x + Math.sin(k) * 1.4, y + (len * k) / 5, 2, 0.9, 1.2 + rnd(), pal[1], 0.95);
  }
}

function dead(ctx, rnd, fx, fy, H, season) {
  const bark = BARK.pale;
  roots(ctx, rnd, fx, fy, H * 0.085, bark);
  bough(ctx, rnd, fx, fy, -Math.PI / 2 + (rnd() - 0.5) * 0.3, H * 0.38, H * 0.085, 3, bark);
  if (season === 'winter') for (let i = 0; i < 8; i++) dab(ctx, fx + (rnd() - 0.5) * H * 0.5, fy - H * (0.4 + rnd() * 0.45), H * 0.028, SNOW, 0.9, 0.45);
}

function bamboo(ctx, rnd, fx, fy, H, season) {
  const culm = season === 'autumn' ? [[96, 104, 52], [150, 154, 84], [196, 196, 124]] : season === 'winter' ? [[70, 92, 78], [108, 130, 108], [150, 168, 142]] : [[52, 92, 58], [94, 142, 84], [150, 184, 116]];
  const pal = season === 'autumn' ? [[92, 100, 48], [142, 148, 72], [184, 184, 98], [214, 210, 140]] : season === 'winter' ? [[58, 82, 70], [88, 114, 94], [122, 146, 118], [164, 182, 154]] : [[34, 78, 52], [64, 118, 70], [108, 156, 84], [160, 192, 112]];
  const n = 6 + Math.floor(rnd() * 3);
  const canes = Array.from({ length: n }, (_, i) => ({ x: fx + ((i + 0.5) / n - 0.5) * H * 0.36 + (rnd() - 0.5) * 3, h: H * (0.68 + rnd() * 0.32), lean: (rnd() - 0.5) * H * 0.2, back: i % 2 }));
  canes.sort((a, b) => b.back - a.back);
  const spray = (x, y, r, deep) => {
    for (let k = 0; k < r * 2.6; k++) {
      const px = x + (rnd() - 0.5) * r * 2;
      const py = y + (rnd() - 0.5) * r * 1.1;
      const h = (y + r * 0.55 - py) / (r * 1.1);
      const c = jog(deep ? pal[0] : h > 0.72 ? pal[3] : h > 0.4 ? pal[2] : pal[1], rnd, 16);
      // 个: three leaves hanging from a point
      for (const da of [-0.62, 0, 0.6]) {
        const a = Math.PI * 0.5 + da + (rnd() - 0.5) * 0.3;
        const len = 5.2 + rnd() * 2.6;
        leaf(ctx, px + Math.cos(a) * len * 0.5, py + Math.sin(a) * len * 0.42, len, 1.25, a, c, 0.96);
      }
    }
  };
  for (const c of canes) {
    const pts = [[c.x, fy], [c.x + c.lean * 0.25, fy - c.h * 0.5], [c.x + c.lean, fy - c.h]];
    if (c.back) spray(c.x + c.lean * 0.9, fy - c.h * 0.8, H * 0.12, true);
    limb(ctx, rnd, pts, 2.3, 1.1, c.back ? [culm[0], culm[0], culm[1]] : culm, { lines: false, ink: 0.65 });
    ctx.strokeStyle = rgba(INK, 0.7);
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    for (let k = 1; k < 8; k++) {
      const t = k / 8;
      const nx = c.x + c.lean * (0.5 * t * t + 0.25 * t * (1 - t) * 2 + 0.5 * t * t);
      const ny = fy - c.h * t;
      ctx.moveTo(nx - 1.5, ny);
      ctx.lineTo(nx + 1.5, ny + 0.2);
    }
    ctx.stroke();
  }
  for (const c of canes) {
    if (c.back) continue;
    spray(c.x + c.lean * 0.95, fy - c.h * 0.94, H * 0.1, false);
    spray(c.x + c.lean * 0.7 + (rnd() - 0.5) * 10, fy - c.h * 0.72, H * 0.12, false);
    if (rnd() < 0.6) spray(c.x + (rnd() - 0.5) * 14, fy - c.h * 0.5, H * 0.075, false);
  }
  if (season === 'winter') for (const c of canes) dab(ctx, c.x + c.lean, fy - c.h - 1, H * 0.05, SNOW, 0.9, 0.4);
}

function willow(ctx, rnd, fx, fy, H, season) {
  const bark = BARK.old;
  const pal = PAL.willow[season];
  const lean = (rnd() - 0.5) * H * 0.2;
  const w = H * 0.1;
  const top = [fx + lean, fy - H * 0.62];
  const bare = season === 'winter';
  const limbs = [-1, -0.45, 0.1, 0.55, 1].map((k) => [top[0] + k * H * 0.3, top[1] - H * (0.24 - Math.abs(k) * 0.12) + (rnd() - 0.5) * 4]);
  const strand = (x, y, len, sway, tone, thin) => {
    const pts = along([[x, y], [x + sway * 0.35, y + len * 0.45], [x + sway, y + len]], 9);
    ctx.strokeStyle = rgba(bare ? BARK.old[1] : pal[Math.min(3, tone)], bare ? 0.7 : 0.9);
    ctx.lineWidth = thin;
    ctx.beginPath();
    pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
    ctx.stroke();
    if (bare) return;
    for (let i = 2; i < pts.length; i++) {
      const [a, b] = pts[i];
      for (const s of [-1, 1]) if (rnd() < 0.85) leaf(ctx, a + s * 1.1, b + rnd() * 1.4, 3.1 + rnd(), 0.95, Math.PI / 2 - s * (0.35 + rnd() * 0.3), jog(pal[Math.min(3, tone + (rnd() < 0.25 ? 1 : 0))], rnd, 14), 0.95);
    }
  };
  if (!bare) for (const [x, y] of limbs) clump(ctx, rnd, x * 0.92 + top[0] * 0.08, y + 4, H * 0.12, 0.7, pal, { size: 2.6, deep: true });
  for (let i = 0; i < 16; i++) {
    const [x, y] = limbs[i % 5];
    strand(x + (rnd() - 0.5) * H * 0.16, y + 2, H * (0.3 + rnd() * 0.22), (rnd() - 0.5) * 8, 0, 0.55);
  }
  for (const [x, y] of limbs) limb(ctx, rnd, [top, [(top[0] + x) / 2, (top[1] + y) / 2 - H * 0.05], [x, y]], w * 0.45, w * 0.14, bark, { lines: false });
  roots(ctx, rnd, fx, fy, w, bark);
  limb(ctx, rnd, [[fx, fy], [fx - lean * 0.6 + (rnd() - 0.5) * 6, fy - H * 0.3], top], w, w * 0.6, bark);
  if (!bare) for (const [x, y] of limbs) clump(ctx, rnd, x, y - 1, H * 0.1, 0.62, pal, { size: 2.4, ink: 0.6 });
  for (let i = 0; i < 24; i++) {
    const [x, y] = limbs[(i * 3) % 5];
    strand(x + (rnd() - 0.5) * H * 0.2, y + rnd() * 5, H * (0.32 + rnd() * 0.3), (rnd() - 0.5) * 10, i % 3 ? 2 : 1, 0.6);
  }
  if (bare) for (const [x, y] of limbs) dab(ctx, x, y - 1, H * 0.05, SNOW, 0.9, 0.4);
}

function bush(ctx, rnd, fx, fy, H, season, v) {
  const pal = season === 'winter' ? PAL.dark.winter : season === 'autumn' ? (v % 2 ? PAL.maple.autumn : PAL.leaf.autumn) : PAL.leaf[season];
  const n = 3 + (v % 2);
  const at = Array.from({ length: n }, (_, i) => [fx + (i - (n - 1) / 2) * H * 0.52, fy - H * (0.34 + (i % 2) * 0.18 + rnd() * 0.08), H * (0.4 + rnd() * 0.1)]);
  at.sort((a, b) => a[1] - b[1]);
  for (const [x, y, r] of at) {
    clump(ctx, rnd, x, y, r, 0.8, pal, { size: 2.2 });
    if (season === 'winter') snowOn(ctx, rnd, x, y, r, 0.8);
  }
  // flowers in the warm half of the year
  if (season === 'spring' || season === 'summer') {
    const f = [[240, 226, 236], [232, 170, 186], [250, 236, 170]][v % 3];
    for (let k = 0; k < 9; k++) {
      const [x, y, r] = at[Math.floor(rnd() * n)];
      const px = x + (rnd() - 0.5) * r * 1.5;
      const py = y - r * rnd() * 0.6;
      dab(ctx, px, py, 1.05, f, 1, 0.85);
      dab(ctx, px, py, 0.4, [214, 160, 70], 1, 1);
    }
  }
  // blades about its foot
  for (let k = 0; k < 12; k++) blade(ctx, fx + (rnd() - 0.5) * H * 1.7, fy + rnd() * 1.5, 4 + rnd() * 4, (rnd() - 0.5) * 4, pal[1], pal[2]);
}

/** One blade of grass, dark at the root and pale at the tip. */
function blade(ctx, x, y, h, lean, c0, c1, w = 0.9) {
  const g = ctx.createLinearGradient(0, y, 0, y - h);
  g.addColorStop(0, rgba(c0, 1));
  g.addColorStop(1, rgba(c1, 1));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.quadraticCurveTo(x - w * 0.3 + lean * 0.25, y - h * 0.6, x + lean, y - h);
  ctx.quadraticCurveTo(x + w * 0.5 + lean * 0.25, y - h * 0.55, x + w / 2, y);
  ctx.fill();
}

const GRASS = { spring: [[74, 112, 58], [158, 188, 98]], summer: [[52, 98, 58], [128, 168, 86]], autumn: [[132, 100, 48], [212, 176, 96]], winter: [[122, 114, 96], [196, 188, 164]] };

function tuft(ctx, rnd, fx, fy, H, season, v) {
  const [a, b] = GRASS[season];
  for (let i = 0; i < 17; i++) {
    const k = i / 16 - 0.5;
    blade(ctx, fx + k * H * 0.95 + (rnd() - 0.5) * 2, fy + (rnd() - 0.5) * 1.6, H * (0.45 + rnd() * 0.55) * (1 - Math.abs(k) * 0.5), k * H * 0.7 + (rnd() - 0.5) * 4, i % 4 ? a : [56, 70, 46], jog(b, rnd, 26), 1.15);
  }
  if (season !== 'winter' && v % 3 === 0) {
    const f = [[244, 240, 232], [226, 150, 172], [244, 206, 92], [168, 150, 214]][(v / 3) | 0] || [244, 240, 232];
    for (let k = 0; k < 4; k++) {
      const x = fx + (rnd() - 0.5) * H * 0.9;
      const y = fy - H * (0.5 + rnd() * 0.4);
      for (let p = 0; p < 5; p++) dab(ctx, x + Math.cos((p / 5) * 6.283) * 0.95, y + Math.sin((p / 5) * 6.283) * 0.8, 0.72, f, 1, 0.9);
      dab(ctx, x, y, 0.55, [232, 176, 70], 1, 1);
    }
  }
}

function reeds(ctx, rnd, fx, fy, H, season) {
  const [a, b] = season === 'summer' || season === 'spring' ? [[62, 98, 62], [150, 172, 100]] : [[128, 108, 66], [206, 184, 128]];
  const plume = season === 'autumn' || season === 'winter' ? [236, 226, 206] : [150, 104, 70];
  for (let i = 0; i < 16; i++) {
    const x = fx + (rnd() - 0.5) * H * 0.8;
    const lean = (rnd() - 0.42) * H * 0.42;
    const h = H * (0.55 + rnd() * 0.45);
    blade(ctx, x, fy + rnd() * 1.5, h, lean, i % 5 ? a : [58, 60, 44], jog(b, rnd, 20), 1.1);
    if (i % 3 === 0) {
      ctx.strokeStyle = rgba([110, 92, 62], 0.95);
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(x, fy);
      ctx.quadraticCurveTo(x + lean * 0.2, fy - h * 0.7, x + lean * 0.8, fy - h - 2);
      ctx.stroke();
      if (season === 'autumn' || season === 'winter') for (let k = 0; k < 9; k++) leaf(ctx, x + lean * (0.8 + k * 0.03) + (rnd() - 0.2) * 2, fy - h - 4 + k * 0.7, 3, 0.8, 0.6 + rnd() * 0.8, jog(plume, rnd, 16), 0.85);
      else dab(ctx, x + lean * 0.8, fy - h - 3.4, 1.15, plume, 1, 2.7);
    }
  }
}

function poplar(ctx, rnd, fx, fy, H, season) {
  const bark = BARK.pale;
  const pal = PAL.poplar[season];
  const lean = (rnd() - 0.5) * H * 0.18;
  const w = H * 0.14;
  const fork = [fx + lean * 0.6, fy - H * (0.32 + rnd() * 0.08)];
  const limbs = 3;
  const tips = [];
  for (let i = 0; i < limbs; i++) {
    const a = -Math.PI / 2 + (i / (limbs - 1) - 0.5) * 1.7 + (rnd() - 0.5) * 0.36;
    const len = H * (0.3 + rnd() * 0.14);
    tips.push([fork[0] + Math.cos(a) * len, fork[1] + Math.sin(a) * len]);
  }
  const bare = season === 'winter';
  if (!bare) for (const [x, y] of tips) clump(ctx, rnd, x * 0.9 + fork[0] * 0.1, y + H * 0.05, H * 0.15, 0.8, pal, { size: 2.6, deep: true });
  for (const [x, y] of tips) limb(ctx, rnd, [fork, [(fork[0] + x) / 2 + (rnd() - 0.5) * 8, (fork[1] + y) / 2 + 2], [x, y]], w * 0.5, w * 0.16, bark);
  roots(ctx, rnd, fx, fy, w, bark);
  limb(ctx, rnd, [[fx - H * 0.02, fy], [fx + lean * 0.2 + (rnd() - 0.5) * 7, fy - H * 0.17], fork], w, w * 0.62, bark);
  if (bare) {
    for (const [x, y] of tips) bough(ctx, rnd, x, y, Math.atan2(y - fork[1], x - fork[0]), H * 0.12, w * 0.18, 1, bark);
    for (const [x, y] of tips) dab(ctx, x, y - 1, H * 0.045, SNOW, 0.9, 0.4);
    return;
  }
  // (ragged, not round: a few clumps of all sizes to a limb, the sky between them)
  const all = [];
  for (const [x, y] of tips) {
    all.push([x, y - H * 0.03, H * (0.12 + rnd() * 0.03)]);
    for (let k = 0; k < 3; k++) all.push([x + (rnd() - 0.5) * H * 0.3, y + (rnd() - 0.45) * H * 0.18, H * (0.06 + rnd() * 0.05)]);
  }
  all.push([fork[0] + (rnd() - 0.5) * 10, fork[1] - H * 0.2, H * 0.1]);
  all.sort((a, b) => a[1] - b[1]);
  for (const [x, y, r] of all) clump(ctx, rnd, x, y, r, 0.74, pal, { size: 2.5, ink: 0.8 });
}

export const TREES = { leaf: leafy, pine, dark, dead, bamboo, willow, bush, tuft, reed: reeds, poplar };
