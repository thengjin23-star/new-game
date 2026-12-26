// (3.0.4) What is on a portrait's head: hair combed up, parted, let down; knots, pins and crowns; hats and cloths; beards.
// In the head's own space (portrait/head.js), so it turns with the face. H: { col, lite, dark } the colours of the hair;
// t: the time, for what stirs.

import { INKY, PRESS, blend, chance, clamp, css, glow, ink, lerp, outline, shade, through, trace } from './brush.js';
import { depth } from './head.js';

export function hairOf(col) {
  const pale = (col[0] + col[1] + col[2]) / 3 > 150;
  return { col, pale, lite: pale ? blend(col, [255, 255, 255], 0.6) : blend(col, [138, 140, 170], 0.42), dark: pale ? blend(col, [120, 122, 136], 0.55) : shade(col, 0.5), line: pale ? [104, 104, 116] : [20, 16, 24] };
}

const on = (x, y, up = 1.5) => [x, y, depth(x, y) + up];
/** A long tuft: along pts, wide at its root and running to a point. */
function tuft(ctx, pts, w, H, { a = 1, lit = true, root = 0.5 } = {}) {
  const press = (t) => (t < 0.35 ? root + (1 - root) * (t / 0.35) : Math.max(0, 1 - ((t - 0.35) / 0.65) ** 1.7));
  ink(ctx, pts, w + 1.5, H.line, { a, press });
  ink(ctx, pts, w, H.col, { a, press });
  if (lit && w > 3) ink(ctx, pts.map(([x, y]) => [x + w * 0.14, y]), w * 0.24, H.lite, { a: 0.5 * a, press });
  if (w > 5) ink(ctx, pts.map(([x, y]) => [x - w * 0.2, y]), w * 0.16, H.dark, { a: 0.7 * a, press });
}

/** The strands of it: from many points of a front line to where they are gathered, over the round of the head. */
function strands(ctx, P, H, front, to, { n = 17, bulge = 7, a = 0.6, band = [0.3, 0.56], shine = 0.5 } = {}) {
  const q = through(front, 8);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const f = q[Math.round(u * (q.length - 1))];
    const z = depth(f[0], f[1]) + 2;
    const end = [to[0] + (u - 0.5) * (to[3] ?? 10), to[1], to[2]];
    const at = (k) => {
      const lift = Math.sin(Math.PI * k) * bulge;
      const x = lerp(f[0], end[0], k);
      const y = lerp(f[1], end[1], k);
      const d = Math.hypot(x, y + 10) || 1;
      return P(x + (x / d) * lift, y + ((y + 10) / d) * lift, lerp(z, end[2], k ** 1.3) + 1);
    };
    const T = [0, 0.18, 0.36, 0.55, 0.75, 1];
    ink(ctx, T.map(at), 0.8 + chance(i, 1) * 0.7, H.dark, { a: a * (0.5 + 0.5 * chance(i, 2)), press: PRESS.down });
    // the light lies on it in a band
    const [b0, b1] = [band[0] + chance(i, 4) * 0.08, band[1] - chance(i, 5) * 0.1];
    ink(ctx, [at(b0), at((b0 + b1) / 2), at(b1)], 2.6 + chance(i, 6) * 1.6, H.lite, { a: shine * (0.55 + 0.45 * chance(i, 7)) * clamp(1.1 - Math.abs(u - 0.62) * 1.1) });
  }
}

/** The mass of it over the skull: outer, round the back of the head, left to right; front, the hairline, right to left. */
function mass(ctx, P, H, outer, front) {
  const o = outer.map((p) => P(...p));
  const f = front.map((p) => P(...on(p[0], p[1])));
  outline(ctx, o, f);
  ctx.fillStyle = css(H.col);
  ctx.fill();
  ink(ctx, o, 2, H.line, { a: 0.9, press: PRESS.even });
  return f;
}

const RIM = (w, top, low = 12) => [[-w + 7, low, -2], [-w, -9, -8], [-w - 0.5, -32, -10], [-w + 10.5, -56, -12], [-w * 0.46, top + 6, -12], [0, top, -12], [w * 0.46, top + 6, -12], [w - 10.5, -56, -12], [w + 0.5, -32, -10], [w, -9, -8], [w - 7, low, -2]];

/** What the hair throws on the brow. */
export function browShade(ctx, P, front, col, d = 6.5) {
  const f = front.map((p) => P(...on(p[0], p[1])));
  const g = front.map(([x, y]) => P(...on(x * 0.955, y + d))).reverse();
  outline(ctx, f, g);
  ctx.fillStyle = css(col, 0.3);
  ctx.fill();
}

/** Where each way of wearing it begins on the brow, right to left. */
const FRONT = {
  up: [[45, 13], [41.5, 1], [42.6, -12], [36.5, -27], [20, -35.5], [0, -32], [-20, -35.5], [-36.5, -27], [-42.6, -12], [-41.5, 1], [-45, 13]],
  high: [[45, 11], [42, -2], [43.4, -16], [36, -33], [20, -43], [0, -41.5], [-20, -43], [-36, -33], [-43.4, -16], [-42, -2], [-45, 11]],
  part: [[48, 30], [44.5, 12], [37.5, -8], [25, -25], [3.5, -41], [-20, -27], [-35.5, -9], [-44, 12], [-48, 30]],
};
export const frontOf = (kind) => FRONT[kind] || FRONT.up;

/** Combed up all round, to a knot on the crown. */
export function combedUp(ctx, P, H, { high = false, wide = 53 } = {}) {
  const front = high ? FRONT.high : FRONT.up;
  const f = mass(ctx, P, H, RIM(wide, high ? -73 : -77), front);
  strands(ctx, P, H, front, [0, -79, -16, 16], { n: 19 });
  // (its edge on the brow: fine hairs, not a cut line)
  const q = through(f, 5);
  for (let i = 3; i < q.length - 3; i += 2) {
    const [x, y] = q[i];
    ink(ctx, [[x, y - 3.4], [x + (chance(i) - 0.5) * 2, y + 0.4 + chance(i, 9) * 2]], 1.5, H.col, { a: 0.85, press: PRESS.down });
  }
  // before the ears
  for (const s of [-1, 1]) for (const [x, l, w] of [[42.6, 25, 3.6], [40.4, 17, 2.4]]) {
    ink(ctx, [P(...on(s * x, -8)), P(...on(s * (x + 0.8), l * 0.35)), P(...on(s * (x - 0.6), l))], w, H.col, { press: PRESS.down });
  }
}

/** A few hairs that have come loose over the brow. */
export function strays(ctx, P, H, y = -33) {
  for (const [x0, x1, x2, y2, w] of [[4, 1, -3, 21, 3.4], [7, 9, 8, 15, 2.6], [1, -8, -15, 17, 3], [-6, -17, -25, 12, 2.2], [12, 21, 26, 14, 2.4]]) tuft(ctx, [P(...on(x0, y - 2)), P(...on(x1, y + y2 * 0.45)), P(...on(x2, y + y2))], w, H, { lit: false, root: 0.9 });
}

/** Parted in the middle, and drawn down over the temples. */
export function parted(ctx, P, H, { wide = 55, full = 0 } = {}) {
  mass(ctx, P, H, RIM(wide, -80, 34).map(([x, y, z], i, all) => (i === 0 || i === all.length - 1 ? [x * 1.02, y, 4] : [x, y, z])), FRONT.part);
  const root = [3.5, -76, -4, 4];
  const half = (s) => FRONT.part.filter(([x]) => (x - 3.5) * s >= 0);
  for (const s of [1, -1]) {
    const line = s > 0 ? half(1) : half(-1);
    const q = through(line, 8);
    const n = 11;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const f = q[Math.round(u * (q.length - 1))];
      const x1 = s * (wide + 1);
      // from the parting, over the side of the head, down to the edge by the face
      const k = s > 0 ? 1 - u : u;
      const mid = [lerp(3.5, x1 * 0.93, 0.5 + 0.38 * k) - (1 - k) * s * 6, lerp(-66, -34, k), 14 * (1 - k)];
      const top = [root[0] + s * 1.2, lerp(-44, -77, k), lerp(depth(3, -44) + 2, -4, k)];
      const end = [f[0] + s * (3 + 7 * k), f[1] + 2, depth(f[0], f[1]) + 1];
      ink(ctx, [top, mid, end].map((p) => P(...p)), 0.9 + chance(i, 11) * 0.7, H.dark, { a: 0.55, press: PRESS.both });
      if (i % 2 === 0) ink(ctx, [[lerp(top[0], mid[0], 0.62), lerp(top[1], mid[1], 0.62) - 3, 10], [mid[0], mid[1], mid[2] + 2], [lerp(mid[0], end[0], 0.3), lerp(mid[1], end[1], 0.3), 14]].map((p) => P(...p)), 3 + chance(i, 13) * 1.5, H.lite, { a: 0.42 * (s > 0 ? 1 : 0.6) });
    }
  }
  // the parting itself
  ink(ctx, [P(3.5, -42, depth(3, -42) + 2), P(3.6, -58, 26), P(3.6, -72, 8)], 1.2, H.dark, { a: 0.9 });
  if (full) {
    // a light fringe
    for (let i = 0; i < 7; i++) {
      const x = -24 + i * 8;
      const y = -12 + Math.abs(i - 3) * 1.6 - chance(i, 21) * 5;
      tuft(ctx, [P(...on(x * 0.5 + 2, -44)), P(...on(x * 0.85, -30)), P(...on(x + (i - 3) * 0.8, y))], 8, H, { root: 0.6 });
    }
  } else {
    // a few hairs that have come loose over the brow
    for (const [x0, x1, x2, y2, w] of [[3, -6, -14, -13, 2.3], [2, -3, -7, -19, 1.5], [4, 11, 17, -15, 2]]) tuft(ctx, [P(...on(x0, -41)), P(...on(x1, -30)), P(...on(x2, y2))], w, H, { lit: false, root: 0.8 });
  }
}

/** A fringe cut across the brow (a child's, or under a cloth). */
export function fringe(ctx, P, H, { y = -10, from = -46, w = 34, n = 8 } = {}) {
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1) - 0.5;
    const x = u * 2 * w;
    const d = chance(i, 31) * 5;
    tuft(ctx, [P(...on(x * 0.72, from)), P(...on(x * 0.95, lerp(from, y, 0.5))), P(...on(x * 1.04 + (chance(i, 33) - 0.5) * 3, y - d + Math.abs(u) * 8))], (w * 2.5) / n, H, { root: 0.7 });
  }
}

/** Locks that hang before the ears: [x, how far down, how wide]. They stir. */
export function locks(ctx, P, H, list, t = 0) {
  for (const [x, len, w, out = 5] of list) {
    const s = Math.sign(x);
    const sway = Math.sin(t * 1.15 + x) * 1.5;
    tuft(ctx, [P(...on(x * 0.985, -14, 2)), P(x * 1.07, 8, 20), P(x * 1.1 + s * out * 0.4 + sway * 0.4, lerp(8, len, 0.42), 20), P(x * 1.02 + s * out + sway, lerp(8, len, 0.76), 20), P(x * 1.04 - s * 1 + sway * 1.8, len, 20)], w, H);
  }
}

/** A plait before each shoulder, tied at its end. */
export function plaits(ctx, P, H, { len = 128, w = 11, tie = [196, 62, 50], t = 0 } = {}) {
  for (const s of [-1, 1]) {
    const sway = Math.sin(t * 0.9 + s) * 1.4;
    const line = through([P(...on(s * 43, -6, 0)), P(s * 48, 26, 14), P(s * 47 + sway * 0.4, 60, 20), P(s * 44 + sway, len, 24)], 12);
    const n = 13;
    ink(ctx, line, w + 2.4, H.line, { press: (k) => 0.7 + 0.3 * Math.sin(k * Math.PI) });
    ink(ctx, line, w, H.col, { press: (k) => 0.7 + 0.3 * Math.sin(k * Math.PI) });
    for (let i = 1; i < n; i++) {
      const q = line[Math.round((i / n) * (line.length - 1))];
      const d = i % 2 ? 1 : -1;
      const r = w * (0.36 + 0.12 * Math.sin((i / n) * Math.PI));
      ink(ctx, [[q[0] - d * r, q[1] - 5.4], [q[0] + d * r * 0.2, q[1] - 1.4], [q[0] + d * r, q[1] + 4.4]], 1.5, H.line, { a: 0.9 });
      ink(ctx, [[q[0] - d * r * 0.6, q[1] - 1.6], [q[0] + d * r * 0.2, q[1] + 1.6]], 1.8, H.lite, { a: 0.5 });
    }
    const [x, y] = line.at(-1);
    for (const d of [-1.6, 0, 1.6]) ink(ctx, [[x, y], [x + d * 1.6, y + 9], [x + d * 1.2, y + 18]], 4, H.col, { press: PRESS.down });
    ink(ctx, [[x - w * 0.36, y - 2], [x + w * 0.36, y - 1]], 7, blend(tie, INKY, 0.6), { press: PRESS.even, smooth: false });
    ink(ctx, [[x - w * 0.32, y - 2], [x + w * 0.32, y - 1]], 5, tie, { press: PRESS.even, smooth: false });
  }
}

/** Hair down the back, behind the neck and the shoulders. */
export function downTheBack(ctx, P, H, { len = 200, w = 54, t = 0 } = {}) {
  const s = Math.sin(t * 0.9) * 1.4;
  const L = [P(-w + 2, -30, -14), P(-w - 1, 10, -16), P(-w + 3, 52, -18), P(-w - 6 + s, 100, -20), P(-w + s, 150, -20), P(-w + 7 + s * 1.5, len, -20)];
  const R = [P(w - 7 + s, len - 8, -20), P(w - 1 + s, 150, -20), P(w + 5 + s, 100, -20), P(w - 3, 52, -18), P(w + 1, 10, -16), P(w - 2, -30, -14)];
  outline(ctx, L, R);
  ctx.fillStyle = css(shade(H.col, H.pale ? 0.9 : 0.86));
  ctx.fill();
  ink(ctx, L, 1.9, H.line, { press: PRESS.even, a: 0.85 });
  ink(ctx, R, 1.9, H.line, { press: PRESS.even, a: 0.85 });
  for (let i = 0; i < 9; i++) {
    const x = lerp(-w + 6, w - 6, i / 8);
    ink(ctx, [P(x * 0.96, 30, -16), P(x * 1.02 + 2, 90, -18), P(x + s, len - 14, -19)], 1.1, i % 3 ? H.dark : H.lite, { a: i % 3 ? 0.55 : 0.4 });
  }
}

/** A ball of hair wound on the crown. at: [x, y, z]; r: how large. */
export function knot(ctx, P, H, [x, y, z] = [0, -89, -14], r = 14, { squash = 0.88 } = {}) {
  const ring = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return P(x + Math.cos(a) * r, y + Math.sin(a) * r * squash, z);
  });
  ctx.beginPath();
  trace(ctx, ring, true);
  ctx.fillStyle = css(H.col);
  ctx.fill();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = css(H.line, 0.9);
  ctx.stroke();
  for (const [a0, k] of [[-0.6, 0.5], [0.15, 0.62], [0.9, 0.4]]) ink(ctx, [[-0.86, 0.35], [-0.3, -0.35], [0.4, -0.5], [0.88, 0.05]].map(([u, v]) => P(x + u * r, y + (v * 0.8 + a0 * 0.62) * r * squash * (1 - Math.abs(a0) * 0.18), z + 4)), 1.2, H.dark, { a: k + 0.2 });
  ink(ctx, [[-0.35, -0.5], [0.15, -0.66], [0.6, -0.4]].map(([u, v]) => P(x + u * r, y + v * r * squash, z + 4)), r * 0.2, H.lite, { a: 0.6 });
}

/** A strip of silk tied round the knot, its ends hanging behind. */
export function tied(ctx, P, col, { y = -78, w = 13, t = 0, tails = true, z = -10 } = {}) {
  const line = blend(col, INKY, 0.62);
  if (tails) for (const s of [-1, 1]) {
    const k = Math.sin(t * 1.4 + s) * 3;
    const pts = [P(s * 6, y, z - 8), P(-14 - s * 8 + k * 0.4, y + 9, z - 16), P(-34 - s * 7 + k, y + 28, z - 18), P(-46 - s * 9 + k * 1.6, y + 58, z - 18)];
    ink(ctx, pts, 8, line, { press: PRESS.even });
    ink(ctx, pts, 6.4, col, { press: PRESS.even });
  }
  outline(ctx, [P(-w, y + 2, z), P(0, y + 5.4, z + 6), P(w, y + 2, z)], [P(w * 0.94, y - 5, z), P(0, y - 1.6, z + 6), P(-w * 0.94, y - 5, z)]);
  ctx.fillStyle = css(col);
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = css(line, 0.9);
  ctx.stroke();
}

/** A small crown of metal over the knot, and the pin through it. */
export function crown(ctx, P, col, { y = -82, big = 1, gem = null } = {}) {
  const line = blend(col, INKY, 0.66);
  const lite = blend(col, [255, 255, 255], 0.55);
  const z = -4;
  const w = 15 * big;
  // the pin
  for (const s of [-1, 1]) {
    ink(ctx, [P(s * w * 0.7, y - 5, z), P(s * (w + 13), y - 6.4, z - 4)], 3.6, line, { press: PRESS.even });
    ink(ctx, [P(s * w * 0.7, y - 5, z), P(s * (w + 13), y - 6.4, z - 4)], 2.2, col, { press: PRESS.even });
    glow(ctx, ...P(s * (w + 13), y - 6.4, z - 4), 3, 3, lite, 1, 0.6);
  }
  const L = [P(-w * 0.82, y + 7, z), P(-w, y - 6, z), P(-w * 0.86, y - 15 * big, z), P(-w * 0.42, y - 12 * big, z + 4)];
  const T = [P(-w * 0.42, y - 12 * big, z + 4), P(-w * 0.16, y - 20 * big, z + 4), P(0, y - 24 * big, z + 4), P(w * 0.16, y - 20 * big, z + 4), P(w * 0.42, y - 12 * big, z + 4)];
  const R = [P(w * 0.42, y - 12 * big, z + 4), P(w * 0.86, y - 15 * big, z), P(w, y - 6, z), P(w * 0.82, y + 7, z)];
  outline(ctx, L, T, R, [P(w * 0.82, y + 7, z), P(0, y + 10.4, z + 8), P(-w * 0.82, y + 7, z)]);
  const [x0] = P(-w, y, z);
  const [x1] = P(w, y, z);
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, css(shade(col, 0.72)));
  g.addColorStop(0.62, css(lite));
  g.addColorStop(1, css(col));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = css(line);
  ctx.stroke();
  ink(ctx, [P(-w * 0.9, y - 1, z + 2), P(0, y + 2.4, z + 8), P(w * 0.9, y - 1, z + 2)], 1.1, line, { a: 0.7, press: PRESS.even });
  const [gx, gy] = P(0, y - 8 * big, z + 8);
  ctx.fillStyle = css(gem || shade(col, 0.6));
  ctx.beginPath();
  ctx.ellipse(gx, gy, 2.6 * big, 3.6 * big, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  glow(ctx, gx + 0.8, gy - 1.2, 1.3, 1.3, [255, 255, 255], 0.95);
}

/** A lock of hair laid in a coil or a loop: along pts, closed or not. */
function coil(ctx, P, H, pts, w, closed = false) {
  const q = through(pts.map((p) => P(...p)), 6, closed);
  if (closed) q.push(q[0], q[1]);
  ink(ctx, q, w + 3, H.line, { press: closed ? () => 1 : PRESS.even, smooth: false });
  ink(ctx, q, w, H.col, { press: closed ? () => 1 : PRESS.even, smooth: false });
  const n = q.length;
  ink(ctx, q.map(([x, y]) => [x + w * 0.1, y - w * 0.2]).slice(Math.round(n * 0.12), Math.round(n * 0.6)), w * 0.22, H.lite, { a: 0.6, smooth: false });
  ink(ctx, q.map(([x, y]) => [x - w * 0.06, y + w * 0.24]).slice(Math.round(n * 0.1), Math.round(n * 0.92)), w * 0.12, H.dark, { a: 0.85, smooth: false });
}

/**
 * A lady's hair put up. way: loops (a girl's two rings), high (a tall coil, and a comb), side (fallen to one side), low (wound at
 * the back of the head: a woman who works), knot (a plain one, a 道姑's).
 */
export function lady(ctx, P, H, { way = 'loops', y = -88 } = {}) {
  if (way === 'loops') {
    for (const s of [-1, 1]) coil(ctx, P, H, [[s * 6, y + 9, -14], [s * 9, y - 7, -14], [s * 21, y - 14, -14], [s * 31, y - 3, -14], [s * 26, y + 10, -14], [s * 13, y + 13, -14]], 8, true);
    return knot(ctx, P, H, [0, y + 2, -8], 12.5, { squash: 0.8 });
  }
  if (way === 'high') {
    coil(ctx, P, H, [[-17, y + 14, -12], [-20, y - 4, -14], [-10, y - 22, -14], [8, y - 26, -14], [20, y - 12, -14], [17, y + 10, -12]], 13);
    coil(ctx, P, H, [[-13, y + 12, -4], [-9, y - 8, -6], [4, y - 14, -6], [12, y - 2, -4], [8, y + 12, -2]], 11);
    return undefined;
  }
  if (way === 'side') {
    coil(ctx, P, H, [[-4, y + 12, -10], [-16, y - 3, -12], [-32, y - 5, -14], [-44, y + 9, -14], [-39, y + 24, -14], [-24, y + 22, -10]], 14);
    return knot(ctx, P, H, [-14, y + 9, -4], 12.5, { squash: 0.8 });
  }
  if (way === 'low') {
    knot(ctx, P, H, [-10, y + 13, -20], 17, { squash: 0.74 });
    coil(ctx, P, H, [[-31, y + 21, -12], [-20, y + 7, -8], [0, y + 3, -6], [20, y + 10, -8]], 8);
    return undefined;
  }
  return knot(ctx, P, H, [0, y + 1, -10], 14);
}

/** A long pin with a flower of beads, and drops that swing from it. */
export function hairpin(ctx, P, col, { s = 1, y = -72, t = 0, bead = [226, 86, 74], drops = 2 } = {}) {
  const line = blend(col, INKY, 0.6);
  const a = P(s * 10, y - 7, 6);
  const b = P(s * 47, y + 11, -4);
  ink(ctx, [a, b], 3.4, line, { press: PRESS.even, smooth: false });
  ink(ctx, [a, b], 2, col, { press: PRESS.even, smooth: false });
  const [x, y0] = b;
  for (let i = 0; i < drops; i++) {
    const sw = Math.sin(t * 1.7 + i * 0.7) * 2.2;
    const dx = (i - (drops - 1) / 2) * 5;
    ink(ctx, [[x + dx, y0 + 2], [x + dx + sw * 0.4, y0 + 13], [x + dx + sw, y0 + 24 + i * 4]], 0.9, line, { press: PRESS.even });
    ctx.fillStyle = css(bead);
    ctx.beginPath();
    ctx.ellipse(x + dx + sw, y0 + 27 + i * 4, 2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    glow(ctx, x + dx + sw + 0.6, y0 + 26 + i * 4, 1, 1, [255, 255, 255], 0.9);
  }
  for (let i = 0; i < 5; i++) {
    const q = (i / 5) * Math.PI * 2 - 0.5;
    ctx.fillStyle = css(blend(col, [255, 255, 255], 0.35));
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(q) * 4.3, y0 + Math.sin(q) * 4.3, 3.3, 2.5, q, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = css(line, 0.85);
    ctx.stroke();
  }
  ctx.fillStyle = css(bead);
  ctx.beginPath();
  ctx.arc(x, y0, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

/** A plain wooden pin through the knot. */
export function stick(ctx, P, col = [120, 84, 54], y = -88) {
  for (const [w, c] of [[4, INKY], [2.6, col]]) ink(ctx, [P(-27, y + 5, -12), P(26, y - 5, -8)], w, c, { press: PRESS.even, smooth: false });
}

// ── hats and cloths ──

/** A soft cap: a band about the brow, and the crown of it above. jade: a piece of jade on the band. */
export function cap(ctx, P, col, { jade = false, tall = 1, flaps = false, edge = null } = {}) {
  const line = blend(col, INKY, 0.72);
  const top = -72 - 26 * tall;
  if (flaps) for (const s of [-1, 1]) {
    const pts = [P(s * 44, -34, -14), P(s * 60, -26, -20), P(s * 62, 6, -20), P(s * 56, 30, -20)];
    ink(ctx, pts, 14, line, { press: PRESS.even });
    ink(ctx, pts, 11.6, shade(col, 0.82), { press: PRESS.even });
  }
  const L = [P(-50, -24, 4), P(-53.5, -44, -4), P(-47, -72, -8), P(-41, top + 6, -8)];
  const T = [P(-41, top + 6, -8), P(-20, top, 0), P(0, top + 3.4, 4), P(20, top, 0), P(41, top + 6, -8)];
  const R = [P(41, top + 6, -8), P(47, -72, -8), P(53.5, -44, -4), P(50, -24, 4)];
  const band = [P(50, -24, 4), P(...on(30, -27, 6)), P(...on(0, -25.4, 7)), P(...on(-30, -27, 6)), P(-50, -24, 4)];
  outline(ctx, L, T, R, band);
  const g = ctx.createLinearGradient(P(-50, 0)[0], 0, P(50, 0)[0], 0);
  g.addColorStop(0, css(shade(col, 0.7)));
  g.addColorStop(0.55, css(shade(col, 1.12)));
  g.addColorStop(1, css(shade(col, 0.94)));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = css(line, 0.95);
  ctx.stroke();
  // the upper edge of the band, the folds of the crown
  const up = [P(-53, -41, -2), P(...on(-30, -45, 5)), P(...on(0, -44, 7)), P(...on(30, -45, 5)), P(53, -41, -2)];
  ink(ctx, up, 1.5, line, { press: PRESS.even, a: 0.9 });
  ink(ctx, [P(-16, top + 1, 2), P(-20, -72, 14), P(-14, -48, 28)], 1.4, line, { a: 0.55 });
  ink(ctx, [P(17, top + 1, 2), P(23, -74, 12), P(19, -48, 28)], 1.4, line, { a: 0.55 });
  ink(ctx, [P(6, top + 5, 6), P(4, -78, 14)], 5, [255, 255, 255], { a: 0.09 });
  if (edge) {
    // a brim of fur
    const el = blend(edge, INKY, 0.5);
    const dk = blend(edge, [112, 98, 104], 0.45);
    for (const [dy, l, c, w] of [[-20, 17, dk, 6], [-12, 16, edge, 5.6], [-4, 13, blend(edge, [255, 255, 255], 0.4), 5]]) for (let i = 0; i <= 30; i++) {
      const x = lerp(54, -54, i / 30) + (chance(i, dy + 50) - 0.5) * 3;
      const base = Math.abs(x) > 44 ? P(x, -25 + dy + Math.abs(x) * 0.02, 4) : P(...on(x, -27 + dy, 6));
      const a = (chance(i, dy + 60) - 0.5) * 1.1 + x * 0.008;
      const e = [base[0] + Math.sin(a) * l * 0.7, base[1] + Math.cos(a) * l * (0.8 + chance(i, dy + 70) * 0.4)];
      if (dy === -20) ink(ctx, [[base[0], base[1] - 6], [(base[0] + e[0]) / 2 + 1, (base[1] + e[1]) / 2], e], w + 2, el, { press: PRESS.down, n: 3 });
      ink(ctx, [[base[0], base[1] - 4], [(base[0] + e[0]) / 2 + 1, (base[1] + e[1]) / 2], e], w, c, { press: PRESS.down, n: 3 });
    }
  }
  if (jade) {
    const [x, y] = P(...on(0, -35, 8));
    ctx.fillStyle = css([132, 188, 158]);
    ctx.beginPath();
    ctx.ellipse(x, y, 4.6, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = css([176, 142, 74]);
    ctx.stroke();
    glow(ctx, x + 1.2, y - 1.8, 1.6, 1.6, [255, 255, 255], 0.9);
  }
}

/** A straw hat, seen from a little below its brim. */
export function straw(ctx, P, col = [206, 172, 106]) {
  const line = blend(col, INKY, 0.66);
  const R = 92;
  const rim = (a, k = 1, dy = 0) => P(Math.cos(a) * R * k, -36 + Math.sin(a) * 15 * k + dy, Math.sin(a) * 30 * k);
  const front = Array.from({ length: 13 }, (_, i) => rim(Math.PI - (i / 12) * Math.PI));
  const tip = [P(-9, -101, 0), P(0, -105, 0), P(9, -101, 0)];
  outline(ctx, [front[0], P(-48, -70, 0), tip[0]], tip, [tip[2], P(48, -70, 0), front[12]], [...front].reverse());
  const g = ctx.createLinearGradient(P(-R, 0)[0], 0, P(R, 0)[0], 0);
  g.addColorStop(0, css(shade(col, 0.72)));
  g.addColorStop(0.6, css(shade(col, 1.14)));
  g.addColorStop(1, css(shade(col, 0.92)));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // the weave: rings, and ribs from the point of it
  for (let r = 1; r < 8; r++) {
    const k = r / 7.4;
    ink(ctx, Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI - (i / 8) * Math.PI;
      const e = rim(a, k);
      return [lerp(tip[1][0], e[0], 1), lerp(tip[1][1], e[1] - (1 - k) * 52, 1)];
    }), 1, line, { a: 0.34, press: PRESS.even });
  }
  for (let i = 0; i < 25; i++) {
    const a = Math.PI - (i / 24) * Math.PI;
    const e = rim(a, 1.02);
    const m = rim(a, 0.5);
    ink(ctx, [tip[1], [m[0], m[1] - 26], e], 0.9, i % 4 ? line : shade(col, 1.3), { a: i % 4 ? 0.3 : 0.5, press: PRESS.even });
  }
  ctx.restore();
  ink(ctx, front, 3, line, { press: PRESS.even });
  ink(ctx, front.map(([x, y]) => [x, y - 3.6]), 1, line, { a: 0.6, press: PRESS.even });
  ink(ctx, [front[0], P(-48, -70, 0), tip[0], tip[1], tip[2], P(48, -70, 0), front[12]], 2, line, { press: PRESS.even });
}

/** The shade of a brim on the face. */
export const brimShade = [[46, -6], [30, -9], [0, -7], [-30, -9], [-46, -6]];

/** Cloth wound about the head, band over band. */
export function wound(ctx, P, col, { great = false, gem = null, edge = null } = {}) {
  const line = blend(col, INKY, 0.62);
  const w = great ? 62 : 54;
  const top = great ? -96 : -80;
  const L = [P(-47, -16, 6), P(-w, -34, -4), P(-w * 0.98, -58, -8), P(-w * 0.62, top + 5, -6)];
  const T = [P(-w * 0.62, top + 5, -6), P(0, top - 3, 0), P(w * 0.62, top + 5, -6)];
  const R = [P(w * 0.62, top + 5, -6), P(w * 0.98, -58, -8), P(w, -34, -4), P(47, -16, 6)];
  const B = [P(47, -16, 6), P(...on(27, -25, 6)), P(...on(0, -28, 7)), P(...on(-27, -25, 6)), P(-47, -16, 6)];
  outline(ctx, L, T, R, B);
  const g = ctx.createLinearGradient(P(-w, 0)[0], 0, P(w, 0)[0], 0);
  g.addColorStop(0, css(shade(col, 0.68)));
  g.addColorStop(0.6, css(shade(col, 1.1)));
  g.addColorStop(1, css(shade(col, 0.9)));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // each turn of it crosses the last
  const n = great ? 6 : 5;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const s = i % 2 ? 1 : -1;
    const y0 = lerp(-22, top + 8, k);
    const y1 = lerp(-40, top - 4, k);
    const pts = [P(-s * w * 1.02, y0, 0), P(-s * 22, lerp(y0, y1, 0.34) - 7, 30 - 24 * k), P(s * 26, lerp(y0, y1, 0.72) - 5, 28 - 24 * k), P(s * w * 1.02, y1, 0)];
    ink(ctx, pts, 1.7, line, { a: 0.75, press: PRESS.even });
    ink(ctx, pts.map(([x, y]) => [x, y + 3.4]), 4.6, line, { a: 0.13, press: PRESS.even });
    ink(ctx, pts.map(([x, y]) => [x, y - 2.6]), 2.2, [255, 255, 255], { a: great ? 0.26 : 0.12, press: PRESS.even });
    if (edge) ink(ctx, pts.map(([x, y]) => [x, y - 4.4]), 1.5, edge, { a: 0.8, press: PRESS.even });
  }
  ctx.restore();
  ink(ctx, [...L, ...T.slice(1), ...R.slice(1)], 2.1, line, { press: PRESS.even });
  ink(ctx, B, 1.8, line, { press: PRESS.even });
  if (gem) {
    const [x, y] = P(...on(0, -44, 12));
    ctx.fillStyle = css([206, 166, 84]);
    ctx.beginPath();
    ctx.ellipse(x, y, 7, 8.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = css(INKY, 0.8);
    ctx.stroke();
    ctx.fillStyle = css(gem);
    ctx.beginPath();
    ctx.ellipse(x, y, 4, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    glow(ctx, x + 1.4, y - 1.8, 1.7, 1.7, [255, 255, 255], 0.95);
  }
}

/** A row of silver leaves and little bells along the edge of a cloth (南嶺). */
export function silver(ctx, P, t = 0) {
  const c = [226, 230, 236];
  const line = [96, 100, 116];
  const band = [44, 30, 14, 0, -14, -30, -44].map((x) => P(...on(x, -29 + Math.abs(x) * 0.18, 8)));
  ink(ctx, band, 8.4, line, { press: PRESS.even });
  ink(ctx, band, 6.4, c, { press: PRESS.even });
  ink(ctx, band.map(([x, y]) => [x, y + 0.4]), 1.1, line, { a: 0.5, press: PRESS.even });
  for (let i = -5; i <= 5; i++) {
    const [x, y] = P(...on(i * 8, -23.5 + Math.abs(i) * 1.5, 9));
    const s = Math.sin(t * 2 + i) * 0.9;
    ink(ctx, [[x, y], [x + s * 0.6, y + 4.4]], 0.8, line, { press: PRESS.even, smooth: false });
    ctx.fillStyle = css(c);
    ctx.beginPath();
    ctx.ellipse(x + s, y + 7, 2.1, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = css(line);
    ctx.stroke();
  }
}

/** A shaven head. marks: the burns of a monk's vows. */
export function bald(ctx, P, skin, marks = false) {
  const line = blend(INKY, shade(skin, 0.42), 0.42);
  const rim = [[-42, -8, 3], [-46, -28, -4], [-40, -54, -8], [-22, -70, -8], [0, -75, -8], [22, -70, -8], [40, -54, -8], [46, -28, -4], [42, -8, 3]].map((p) => P(...p));
  outline(ctx, rim, [P(...on(41, -8)), P(...on(20, -22)), P(...on(0, -24)), P(...on(-20, -22)), P(...on(-41, -8))]);
  const g = ctx.createLinearGradient(P(-46, 0)[0], 0, P(46, 0)[0], 0);
  g.addColorStop(0, css(blend(skin, [170, 108, 92], 0.34)));
  g.addColorStop(0.3, css(blend(skin, [170, 108, 92], 0.1)));
  g.addColorStop(1, css(skin));
  ctx.fillStyle = g;
  ctx.fill();
  ink(ctx, rim, 2, line, { press: PRESS.even, a: 0.95 });
  glow(ctx, ...P(16, -56, 20), 15, 8, [255, 250, 238], 0.6);
  // (a shadow of stubble)
  outline(ctx, rim.slice(0, 5), [P(-4, -62, 14), P(-22, -44, 26), P(-34, -20, 20)]);
  ctx.fillStyle = css([90, 92, 108], 0.09);
  ctx.fill();
  if (marks) for (const [x, y] of [[-9, -52], [0, -53.4], [9, -52], [-8.4, -44], [0.4, -45.4], [9, -44]]) {
    ctx.beginPath();
    ctx.ellipse(...P(...on(x, y, 0)), 1.9, 1.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = css(blend(skin, [120, 70, 62], 0.5), 0.8);
    ctx.fill();
  }
}

/** A child's two knots, tied with red. */
export function twin(ctx, P, H, col = [204, 62, 52], t = 0) {
  for (const s of [-1, 1]) {
    knot(ctx, P, H, [s * 37, -72, -8], 13.5);
    const [x, y] = P(s * 32, -61, 0);
    for (const d of [-1, 1]) {
      const pts = [[x, y], [x + d * 5 + Math.sin(t * 1.6 + d) * 1, y + 9], [x + d * 4 + Math.sin(t * 1.6 + d) * 2, y + 18]];
      ink(ctx, pts, 4.4, blend(col, INKY, 0.6), { press: PRESS.even });
      ink(ctx, pts, 3, col, { press: PRESS.even });
    }
    ctx.fillStyle = css(col);
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── what else is on a face ──

/** A cloth over the nose and the mouth. */
export function mask(ctx, P, F, col) {
  const line = blend(col, INKY, 0.7);
  const c = F.cheek;
  const top = [[-c - 1, 8], [-24, 17], [0, 14], [24, 17], [c + 1, 8]].map(([x, y]) => P(...on(Math.max(-c, Math.min(c, x)), y, 4)));
  const low = [P(F.jaw + 4, F.long * 0.72, 16), P(F.jaw * 0.6, F.long + 8, 24), P(0, F.long + 20, 28), P(-F.jaw * 0.6, F.long + 8, 24), P(-F.jaw - 4, F.long * 0.72, 16)];
  outline(ctx, top, [top.at(-1), ...low, top[0]]);
  ctx.fillStyle = css(col);
  ctx.fill();
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = css(line);
  ctx.stroke();
  for (const [a, b, d] of [[[-c + 4, 14], [-14, 30], [6, 34]], [[c - 4, 14], [16, 32], [2, 40]], [[-F.jaw, 34], [-10, 50], [10, 50]]]) ink(ctx, [a, b, d].map(([x, y]) => P(...on(x, y, 5))), 1.3, line, { a: 0.75 });
  ink(ctx, [[2, 18], [4, 28], [5, 38]].map(([x, y]) => P(...on(x, y, 6))), 3, [255, 255, 255], { a: 0.12 });
}

/** A patch over one eye, its string round the head. s: which (1: the one at the right of the picture). */
export function patch(ctx, P, F, s) {
  const x = s * (F.gap + F.ew);
  const col = [44, 38, 40];
  ink(ctx, [P(...on(-s * 40, -20, 3)), P(...on(-s * 10, -10, 3)), P(...on(x - s * 8, F.eyeY - 7, 3))], 2.6, col, { press: PRESS.even });
  ink(ctx, [P(...on(x + s * 8, F.eyeY - 3, 3)), P(...on(s * 41, 8, 3))], 2.6, col, { press: PRESS.even });
  outline(ctx, [P(...on(x - 13, F.eyeY - 9, 3)), P(...on(x, F.eyeY - 11, 3)), P(...on(x + 13, F.eyeY - 9, 3))], [P(...on(x + 13, F.eyeY - 9, 3)), P(...on(x + 11, F.eyeY + 5, 3)), P(...on(x, F.eyeY + 12, 3)), P(...on(x - 11, F.eyeY + 5, 3)), P(...on(x - 13, F.eyeY - 9, 3))]);
  ctx.fillStyle = css(col);
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = css(INKY);
  ctx.stroke();
  ink(ctx, [P(...on(x - 5, F.eyeY - 5, 4)), P(...on(x + 2, F.eyeY - 6, 4))], 2, [255, 255, 255], { a: 0.2 });
}

export function earrings(ctx, P, F, col, t = 0) {
  for (const s of [-1, 1]) {
    // (the one that is turned away is hidden)
    if (s * P.yaw > 0.12) continue;
    const [x, y] = P(s * (F.cheek + 3), 27, -5);
    const k = Math.sin(t * 1.7 + s) * 1.3;
    ink(ctx, [[x, y], [x + k * 0.5, y + 9]], 1.2, blend(col, INKY, 0.5), { press: PRESS.even, smooth: false });
    ctx.beginPath();
    ctx.ellipse(x + k, y + 14, 3.2, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = css(col);
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = css(blend(col, INKY, 0.6));
    ctx.stroke();
    glow(ctx, x + k + 0.8, y + 12, 1.3, 1.6, [255, 255, 255], 0.95);
  }
}

/** 鮫人: a few scales at the temples, and fins where ears would be. */
export function scales(ctx, P, F) {
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) {
    const x = s * (F.cheek * 0.94 - chance(i, 91) * 11);
    const y = lerp(-4, 34, i / 14);
    const [cx, cy] = P.face(x, y);
    const a = 0.7 * (1 - chance(i, 92) * 0.5);
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0.2, Math.PI - 0.2);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = css([64, 154, 158], a);
    ctx.stroke();
    if (i % 3 === 0) glow(ctx, cx, cy, 3, 2.4, [190, 246, 236], 0.8);
  }
}
export function fins(ctx, P, F, t = 0) {
  const line = [30, 84, 96];
  for (const s of [-1, 1]) {
    if (s * P.yaw > 0.3) continue;
    const k = Math.sin(t * 1.3 + s) * 2.4;
    const root = [P(s * (F.cheek - 2), -6, -4), P(s * (F.cheek - 1), 20, -4)];
    const tips = [[17, -28 - k], [27, -13 - k * 0.6], [28, 5], [22, 22 + k * 0.6]].map(([x, y]) => P(s * (F.cheek + x), y, -16));
    ctx.beginPath();
    ctx.moveTo(...root[0]);
    tips.forEach((p, i) => {
      const q = i ? tips[i - 1] : root[0];
      const m = [(p[0] + q[0]) / 2 - s * 4, (p[1] + q[1]) / 2 + 2];
      ctx.quadraticCurveTo(...m, ...p);
    });
    ctx.quadraticCurveTo((tips[3][0] + root[1][0]) / 2, tips[3][1] + 2, ...root[1]);
    ctx.closePath();
    const g = ctx.createLinearGradient(root[0][0], 0, tips[2][0], 0);
    g.addColorStop(0, css([120, 196, 192], 0.98));
    g.addColorStop(1, css([196, 240, 230], 0.8));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = css(line, 0.9);
    ctx.stroke();
    for (const p of tips) ink(ctx, [[lerp(root[0][0], root[1][0], 0.5), lerp(root[0][1], root[1][1], 0.5)], p], 1.7, line, { press: PRESS.down, a: 0.8, smooth: false });
  }
}

// ── beards ──

/**
 * kind: long (down the breast), short (round the jaw), curly (the same, in curls), goat (a tuft on the chin), thin (moustache
 * only), stubble. wind: how far it is blown aside; ice: with icicles in it.
 */
export function beard(ctx, P, F, H, kind = 'long', t = 0, { wind = 0, ice = false } = {}) {
  const y = F.long * 0.675;
  const s = Math.sin(t * (wind ? 2.1 : 0.8)) * (wind ? 2.6 : 1.3) - wind * 9;
  if (kind === 'stubble') {
    for (let i = 0; i < 130; i++) {
      const k = chance(i, 71) * 2 - 1;
      const u = chance(i, 72);
      const x = k * F.jaw * 1.08;
      const top = Math.abs(x) < 12 ? (u < 0.35 ? y - 6 : y + 6) : lerp(y + 2, 24, Math.min(1, (Math.abs(x) - 12) / 24));
      const v = Math.abs(x) < 12 && u < 0.35 ? top + chance(i, 73) * 3 : lerp(top, F.long * (1 - 0.32 * Math.abs(k) ** 2.4) - 1, chance(i, 74));
      ink(ctx, [P(...on(x, v, 1)), P(...on(x * 1.01, v + 2.4, 1))], 0.95, H.col, { a: 0.62, press: PRESS.even, smooth: false });
    }
    return;
  }
  if (kind === 'curly') {
    // rolls of it, larger below
    const N = 15;
    for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) {
      const k = ((i + (j % 2) * 0.5) / (N - 1)) * 2 - 1;
      if (Math.abs(k) > 1) continue;
      const x = k * (F.jaw * 1.12 - j * 3);
      const v = lerp(F.long * 0.9 + 9 - j * 8, 20 - j * 1, Math.abs(k) ** 1.8) + 3;
      if (Math.abs(x) < 15 && v < y + 6) continue;
      const r = lerp(6.4, 4.4, Math.abs(k)) - j * 0.4;
      const [cx, cy] = P(...on(x * 0.96, v, 2 + (2 - j) * 2));
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = css(H.col);
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = css(H.line, 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 0.6, cy, r * 0.5, i, i + 4.2);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = css(H.lite, 0.6);
      ctx.stroke();
    }
  }
  if (kind === 'short') {
    // close round the jaw, from ear to ear, the mouth left free
    const c = F.cheek;
    const outer = [[c - 1, 6, 10], [c - 1.6, 20, 12], [F.jaw + 1.6, F.long * 0.72, 16], [F.jaw * 0.74, F.long * 0.93, 22], [F.chin, F.long + 6, 30], [0, F.long + 9, 32]];
    const inner = [[0, y + 6.4], [13, y + 4.6], [16, y - 4.6], [24, y - 3], [33.5, 15], [c - 4.6, 2]];
    const O = [...outer.map((p) => P(...p)), ...outer.slice(0, -1).reverse().map(([x, a, b]) => P(-x, a, b))];
    const I = [...inner.slice(1).reverse().map(([x, a]) => P(...on(-x, a, 1))), ...inner.map(([x, a]) => P(...on(x, a, 1)))];
    outline(ctx, O, I);
    ctx.fillStyle = css(H.col, H.pale ? 0.92 : 0.82);
    ctx.fill();
    for (let i = 0; i < 46; i++) {
      const u = (i + 0.5) / 46;
      const k = u * 2 - 1;
      const x = k * F.jaw * 1.02;
      const a = lerp(F.long * 0.98, 22, Math.abs(k) ** 1.7) - 3 - chance(i, 41) * 7;
      const l = 5 + chance(i, 43) * 5;
      ink(ctx, [P(...on(x * 0.93, a, 2)), P(x * 1.0 + k * 1.5, a + l, 22)], 1.3, i % 4 ? H.dark : H.lite, { a: 0.6, press: PRESS.down });
    }
  }
  if (kind === 'long' || kind === 'goat') {
    const L = kind === 'long' ? 74 : 24;
    const w = kind === 'long' ? 14 : 7.4;
    if (kind === 'long') {
      // whiskers along the jaw, up to the ears
      for (const k of [-1, 1]) for (let i = 0; i < 9; i++) {
        const u = i / 8;
        const x = k * lerp(F.jaw * 0.62, F.cheek * 0.97, u ** 0.8);
        const v = lerp(F.long * 0.9, 16, u ** 1.15);
        ink(ctx, [P(...on(x * 0.95, v - 5, 1)), P(x * 1.02, v + 5, 14), P(x * 0.96 - k * 2, v + 13 + (1 - u) * 16, 20)], 6.4 - u * 2.4, H.col, { a: 0.92, press: PRESS.down });
        if (i % 2) ink(ctx, [P(...on(x * 0.95, v - 3, 2)), P(x * 1.01, v + 6, 15), P(x * 0.96 - k * 2, v + 12 + (1 - u) * 14, 21)], 0.9, H.dark, { a: 0.5, press: PRESS.down });
      }
    }
    const a = [P(...on(-w * 1.25, F.long * 0.84, 2)), P(-w * 1.42, F.long + L * 0.16, 30), P(-w * 1.02 + s * 0.8, F.long + L * 0.56, 30), P(1 + s * 2.4, F.long + L * (1 - wind * 0.08), 28)];
    const b = [P(1 + s * 2.4, F.long + L * (1 - wind * 0.08), 28), P(w * 1.1 + s * 0.8, F.long + L * 0.52, 30), P(w * 1.42, F.long + L * 0.15, 30), P(...on(w * 1.25, F.long * 0.84, 2))];
    outline(ctx, a, b, [P(...on(w * 1.25, F.long * 0.84, 2)), P(...on(w * 0.5, F.long * 0.845, 2)), P(...on(0, F.long * 0.86, 2)), P(...on(-w * 0.5, F.long * 0.845, 2)), P(...on(-w * 1.25, F.long * 0.84, 2))]);
    ctx.fillStyle = css(H.col);
    ctx.fill();
    ink(ctx, a, 1.5, H.line, { a: 0.75, press: PRESS.down });
    ink(ctx, [...b].reverse(), 1.5, H.line, { a: 0.75, press: PRESS.down });
    const n = kind === 'long' ? 9 : 4;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n - 0.5;
      ink(ctx, [P(...on(k * w * 2, F.long * 0.87, 3)), P(k * w * 2.3 + s * 0.3, F.long + L * 0.3, 31), P(k * w * 0.8 + s * 1.6, F.long + L * (0.92 - Math.abs(k) * 0.5), 29)], 1, i % 3 ? H.dark : H.lite, { a: 0.6 });
    }
    // the ends of it, thin
    for (const k of [-1, 1]) ink(ctx, [P(k * w * 1.1, F.long + L * 0.3, 30), P(k * w * 1.06 + s, F.long + L * 0.62, 29), P(k * w * 0.36 + s * 2.6, F.long + L * 0.96, 28)], 2.6, H.col, { press: PRESS.down });
    if (ice) for (let i = 0; i < 7; i++) {
      const k = i / 6 - 0.5;
      const [x, v] = P(k * w * 2.3, F.long + L * (0.2 + chance(i, 81) * 0.42), 32);
      const l = 11 + chance(i, 82) * 11;
      ink(ctx, [[x, v - 3], [x + s * 0.1, v + l * 0.5], [x + s * 0.2, v + l]], 5, [128, 158, 184], { press: PRESS.down });
      ink(ctx, [[x, v - 3], [x + s * 0.1, v + l * 0.5], [x + s * 0.2, v + l - 1.4]], 3.4, [222, 238, 248], { press: PRESS.down });
      ink(ctx, [[x + 0.5, v + 1], [x + 0.3, v + l * 0.7]], 1, [255, 255, 255], { a: 0.9 });
    }
  }
  // the moustache: from under the nose, down past the corners of the mouth
  const m = kind === 'short' || kind === 'curly' ? 1.25 : 1;
  const d = kind === 'long' ? 17 : kind === 'thin' ? 13 : 8;
  for (const k of [-1, 1]) {
    const pts = [P(...on(k * 1.2, y - 5.2, 3)), P(...on(k * 7, y - 4.8, 3.4)), P(...on(k * 13.4, y + 0.6, 2)), P(k * (15.4 + d * 0.1) + s * 0.5, y + d, 32)];
    ink(ctx, pts, 5 * m, H.line, { a: 0.55, press: PRESS.down });
    ink(ctx, pts, 4 * m, H.col, { press: PRESS.down });
    ink(ctx, pts.map(([x, v]) => [x, v - 0.6]), 0.9, H.pale ? H.dark : H.lite, { a: 0.55 });
  }
}
