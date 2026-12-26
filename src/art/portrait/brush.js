// (3.0.4) The brush the portraits are painted with (portrait/bust.js): washes, and lines of ink that swell and thin out
// as the hand presses. Everything is in the portrait's own units; the canvas is scaled to them once.

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, k) => a + (b - a) * k;
export const blend = (A, B, k) => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k];
/** Darker (k < 1), or lighter towards white (k > 1). */
export const shade = (c, k) => (k <= 1 ? [c[0] * k, c[1] * k, c[2] * k] : blend(c, [255, 255, 255], k - 1));
export const css = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
export const lumOf = (c) => (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255;

export const INKY = [34, 30, 38];

/** The points along a smooth line through pts: n of them between each two. */
export function through(pts, n = 7, closed = false) {
  const m = pts.length;
  if (m < 3 && !closed) return pts;
  const at = (i) => (closed ? pts[(i + m) % m] : pts[clamp(i, 0, m - 1)]);
  const out = [];
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[m - 1]);
  return out;
}

/** The same line as a path on the canvas (as curves, not as points). go: carry on from where the pen is. */
export function trace(ctx, pts, closed = false, go = false) {
  const m = pts.length;
  const at = (i) => (closed ? pts[(i + m) % m] : pts[clamp(i, 0, m - 1)]);
  if (go) ctx.lineTo(pts[0][0], pts[0][1]);
  else ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    ctx.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) ctx.closePath();
}

/** A closed shape of several smooth sides, corner to corner. */
export function outline(ctx, ...sides) {
  ctx.beginPath();
  sides.forEach((s, i) => trace(ctx, s, false, i > 0));
  ctx.closePath();
}

/** How the hand presses along a line, 0 … 1: thin at both ends; thick where it is set down; thick where it ends; the same all along; the same, but by hand. */
export const PRESS = {
  both: (t) => Math.sin(Math.PI * clamp(t, 0.02, 0.98)) ** 0.62,
  down: (t) => (t < 0.12 ? 0.55 + t * 3.75 : 1 - ((t - 0.12) / 0.88) ** 1.5),
  end: (t) => (t > 0.9 ? 1 - (t - 0.9) * 4 : 0.14 + 0.86 * (t / 0.9) ** 1.3),
  even: (t) => Math.min(1, Math.min(t, 1 - t) * 14 + 0.35),
  hand: (t) => Math.min(1, Math.min(t, 1 - t) * 9 + 0.3) * (0.8 + 0.2 * Math.sin(t * 17 + 1) * Math.sin(t * 7.3)),
};

/** A line of ink through pts, w wide at its widest. */
export function ink(ctx, pts, w, col, { a = 1, press = PRESS.both, n = 6, smooth = true } = {}) {
  const q = smooth ? through(pts, n) : pts;
  const m = q.length;
  if (m < 2) return;
  const L = [];
  const R = [];
  for (let i = 0; i < m; i++) {
    const p = q[Math.max(0, i - 1)];
    const r = q[Math.min(m - 1, i + 1)];
    const dx = r[0] - p[0];
    const dy = r[1] - p[1];
    const d = Math.hypot(dx, dy) || 1;
    const h = (w / 2) * press(i / (m - 1));
    L.push([q[i][0] - (dy / d) * h, q[i][1] + (dx / d) * h]);
    R.push([q[i][0] + (dy / d) * h, q[i][1] - (dx / d) * h]);
  }
  ctx.beginPath();
  ctx.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < m; i++) ctx.lineTo(L[i][0], L[i][1]);
  for (let i = m - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
  ctx.closePath();
  ctx.fillStyle = css(col, a);
  ctx.fill();
}

/** A soft spot of colour. */
export function glow(ctx, x, y, rx, ry, col, a, a2 = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, css(col, a));
  g.addColorStop(0.55, css(col, lerp(a, a2, 0.5)));
  g.addColorStop(1, css(col, a2));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Chance that is the same every time: 0 … 1 for a pair of whole numbers. */
export const chance = (i, j = 0) => {
  const v = Math.sin(i * 127.1 + j * 311.7 + 74.7) * 43758.5453;
  return v - Math.floor(v);
};
