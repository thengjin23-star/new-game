// (3.1) What the beasts are drawn with (gl/quads.js, longs.js …), over the clay of gl/clay.js: skins along a path, horns and
// tufts and claws, eyes; and the colours they are given.

import { KIND, TAU, lerp, clamp, smooth, mix, add, norm, cross, curve } from './clay.js';

export const { FUR, FELL, HIDE, FLAT, GLOW, METAL, CLOTH, HAIR, SKIN, STRIPE, SPOTS, SCALE, PLATE, STONE, BARK, SCRIPT, SNAKE, FAWN, WYRM, SHELL, EMBER, PAGE } = KIND;
export const DARK = [30, 26, 34];
export const WHITE = [250, 246, 236];
export const MOUTH = [122, 38, 42];
export const only = (b) => [[b, 1]];
export const deep = (c, k = 0.36) => mix(c, [34, 30, 54], k);
export const pale = (c, k = 0.3) => mix(c, [255, 247, 226], k);

/** Which bone carries a point so far along: list [[from here on, bone], …]; one gives way to the next over b to each side. */
export const along = (list, b) => (s) => {
  let i = 0;
  while (i < list.length - 1 && s >= list[i + 1][0]) i++;
  const up = i < list.length - 1 ? smooth(list[i + 1][0] - b, list[i + 1][0] + b, s) : 0;
  const down = i > 0 ? 1 - smooth(list[i][0] - b, list[i][0] + b, s) : 0;
  const w = [[list[i][1], 1 - up - down]];
  if (up > 0.001) w.push([list[i + 1][1], up]);
  if (down > 0.001) w.push([list[i - 1][1], down]);
  return w;
};

/**
 * A skin over a path. rows: [s, x, y, z, across, up, down], s going up: a smooth way through them; w(s), col(s, a, p) (a: 0 up
 * the back … ±π the belly), soft(s). x: which way is across. steps: how many rings, or at: just where.
 */
export function tube(k, rows, { steps = 10, at = null, sides = 10, w, col, soft = 0, x = [1, 0, 0], kind = FUR, square = 0, ...opts }) {
  const f = curve(rows);
  const [s0, s1] = [rows[0][0], rows[rows.length - 1][0]];
  const S = at || Array.from({ length: steps + 1 }, (_, i) => lerp(s0, s1, i / steps));
  const e = (s1 - s0) * 0.004;
  const rings = S.map((s) => {
    const p = f(s);
    const [q0, q1] = [f(Math.max(s0, s - e)), f(Math.min(s1, s + e))];
    const dir = norm([q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]]);
    const X0 = typeof x === 'function' ? x(s) : x;
    const d = X0[0] * dir[0] + X0[1] * dir[1] + X0[2] * dir[2];
    const X = norm([X0[0] - dir[0] * d, X0[1] - dir[1] * d, X0[2] - dir[2] * d]);
    const N = cross(dir, X);
    const [r, u, v] = [Math.max(0, p[3]), Math.max(0, p[4]), Math.max(0, p[5])];
    const wt = w(s);
    return {
      at: (a) => {
        let [si, co] = [Math.sin(a), Math.cos(a)];
        if (square) {
          si = Math.sign(si) * Math.abs(si) ** (1 - square);
          co = Math.sign(co) * Math.abs(co) ** (1 - square);
        }
        const h = co * (co > 0 ? u : v);
        return [p[0] + X[0] * si * r + N[0] * h, p[1] + X[1] * si * r + N[1] * h, p[2] + X[2] * si * r + N[2] * h];
      },
      col: typeof col === 'function' ? (a, q) => col(s, a > Math.PI ? a - TAU : a, q) : col,
      w: wt,
      soft: typeof soft === 'function' ? soft(s) : soft,
    };
  });
  k.loft(rings, { sides, kind, ...opts });
  return f;
}

/** A tuft, a horn, a claw: from p the way d, so long, r wide (thick: the other way), drawn to a point; bent toward to. */
export function spike(k, p, d, len, r, col, w, { thick = r * 0.6, bend = null, soft = 0, tip = null, kind = FUR, steps = 3, sides = 5, x = null, blunt = 0, ...opts } = {}) {
  const D = norm(d);
  const X = x || (Math.abs(D[0]) > 0.8 ? [0, 0, 1] : [1, 0, 0]);
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    let c = add(p, D, len * s);
    if (bend) c = add(c, bend, len * s * s);
    const f = Math.max(blunt, (1 - s) ** 0.8);
    pts.push({ c, r: [r * f, thick * f], col: tip ? mix(col, tip, smooth(0.35, 1, s)) : col, w, soft: soft * s });
  }
  k.rope(pts, { x: X, sides, kind, tipA: false, tipB: blunt > 0, ...opts });
}

/** An eye on the side of a head: at p, facing n. */
export function eye(k, p, n, r, col, w, { slit = false, glow = false, lid = null, tall = 0.82 } = {}) {
  const Z = norm(n);
  const X = norm(cross([0, 1, 0], Z));
  const Y = cross(Z, X);
  k.ball(p, [r * 1.34, r * 1.3 * tall, r * 0.5], [26, 22, 26], w, { axes: [X, Y, Z], sides: 8, rows: 4, kind: FLAT, ink: false });
  k.ball(add(p, Z, r * 0.26), [r, r * tall, r * 0.5], col, w, { axes: [X, Y, Z], sides: 8, rows: 4, kind: glow ? GLOW : FLAT, ink: false });
  if (slit !== null) k.ball(add(p, Z, r * 0.66), [r * (slit ? 0.24 : 0.46), r * (slit ? 0.74 : 0.5), r * 0.22], [20, 16, 20], w, { axes: [X, Y, Z], sides: 6, rows: 3, kind: FLAT, ink: false });
  if (lid) k.ball(add(add(p, Y, r * 0.62), Z, r * 0.2), [r * 1.5, r * 0.55, r * 0.66], lid, w, { axes: [X, Y, Z], sides: 8, rows: 4, ink: false });
}
