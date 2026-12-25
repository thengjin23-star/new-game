// (3.1) The beasts, shaped: what the painted ones are (scenery.js, skybeasts.js), made round, as people are in gl/body.js.
// Feet at y 0, facing +z, their left +x; the size is the world's own. A few ways of being made — on four legs, long like a
// snake, … — each drawn from a table of measures, so that a wolf, a fox and a wolf king differ only in their numbers.

import { Clay, KIND, TAU, lerp, clamp, smooth, mix, add, sub, norm, cross, curve } from './clay.js';
import { boned, MOST } from './gaits.js';

const DARK = [30, 26, 34];
const WHITE = [250, 246, 236];
const only = (b) => [[b, 1]];
const deep = (c, k = 0.36) => mix(c, [34, 30, 54], k);
const pale = (c, k = 0.3) => mix(c, [255, 247, 226], k);
const { FUR, FELL, HIDE, FLAT, GLOW, METAL, CLOTH, HAIR, SKIN, STRIPE, SPOTS, SCALE, PLATE, STONE, BARK, SCRIPT, SNAKE } = KIND;

// ── what they are drawn with ──

/** Which bone carries a point so far along: list [[from here on, bone], …]; one gives way to the next over b to each side. */
const along = (list, b) => (s) => {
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
function tube(k, rows, { steps = 10, at = null, sides = 10, w, col, soft = 0, x = [1, 0, 0], kind = FUR, square = 0, ...opts }) {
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
function spike(k, p, d, len, r, col, w, { thick = r * 0.6, bend = null, soft = 0, tip = null, kind = FUR, steps = 3, sides = 5, x = null, blunt = 0, ...opts } = {}) {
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
function eye(k, p, n, r, col, w, { slit = false, glow = false, lid = null, tall = 0.82 } = {}) {
  const Z = norm(n);
  const X = norm(cross([0, 1, 0], Z));
  const Y = cross(Z, X);
  k.ball(p, [r * 1.34, r * 1.3 * tall, r * 0.5], [26, 22, 26], w, { axes: [X, Y, Z], sides: 8, rows: 4, kind: FLAT, ink: false });
  k.ball(add(p, Z, r * 0.26), [r, r * tall, r * 0.5], col, w, { axes: [X, Y, Z], sides: 8, rows: 4, kind: glow ? GLOW : FLAT, ink: false });
  if (slit !== null) k.ball(add(p, Z, r * 0.66), [r * (slit ? 0.24 : 0.46), r * (slit ? 0.74 : 0.5), r * 0.22], [20, 16, 20], w, { axes: [X, Y, Z], sides: 6, rows: 3, kind: FLAT, ink: false });
  if (lid) k.ball(add(add(p, Y, r * 0.62), Z, r * 0.2), [r * 1.5, r * 0.55, r * 0.66], lid, w, { axes: [X, Y, Z], sides: 8, rows: 4, ink: false });
}

// ── on four legs ──

const [BELLY, CHEST, HIPS, NECK, HEAD, JAW, TAIL, TAIL2] = [0, 1, 2, 3, 4, 5, 6, 7];
/** The bones of the legs: before and behind, left and right. */
const LEG = [8, 11, 14, 17];

/**
 * How each kind is built. trunk: from the rump to where the neck leaves the breast [z, y, across, up, down]; neck: on to the
 * head [y, z, across, up, down]; skull: the head's own, from behind to the nose, about its joint; jaw; front, hind: the joints
 * of a leg [x, y, z] ×4 (the last: the ball of the foot) and how thick at each [across, before, behind]; paw.
 */
const BUILD = {
  dog: {
    trunk: [[-11.6, 13.2, 0.5, 0.5, 0.6], [-10.6, 13.3, 2.4, 1.7, 2.6], [-7.6, 13.0, 3.5, 2.5, 3.3], [-3, 13.0, 3.1, 2.1, 2.9], [1.5, 12.7, 3.6, 2.6, 4.0], [5.5, 12.8, 3.9, 3.1, 4.6], [8.4, 13.4, 3.5, 3.3, 4.3]],
    neck: [[15.2, 11.2, 3.0, 3.0, 3.5], [17.0, 13.2, 2.6, 2.4, 2.8]],
    head: [0, 17.6, 13.4],
    skull: [[-1.6, 0.4, 1.2, 0.9, 1.2], [-0.4, 0.6, 2.35, 1.75, 2.0], [1.4, 0.65, 2.45, 1.6, 1.9], [2.9, 0.1, 1.75, 1.2, 1.15], [4.2, -0.3, 1.18, 0.9, 0.68], [6.1, -0.5, 0.95, 0.72, 0.55], [7.1, -0.5, 0.62, 0.52, 0.42]],
    jaw: { at: [0, -0.9, 1.6], rows: [[0, -1.35, 0.2, 1.15, 0.25, 0.6], [1, -1.3, 2.4, 0.95, 0.28, 0.5], [2, -1.2, 4.6, 0.62, 0.25, 0.4]] },
    eye: [1.62, 1.35, 2.35, 0.5],
    nose: [0, -0.28, 7.2, 0.5],
    front: { at: [[2.9, 12.8, 7.4], [3.2, 8.4, 4.4], [3.1, 2.9, 6.2], [3.1, 0.8, 7.0]], r: [[1.5, 2.8, 2.7], [1.3, 1.6, 1.75], [0.85, 0.95, 0.95], [0.74, 0.76, 0.76]] },
    hind: { at: [[2.6, 12.9, -7.4], [3.1, 8.2, -4.9], [2.9, 4.8, -10.0], [2.9, 0.8, -8.2]], r: [[1.6, 2.9, 2.9], [1.7, 2.1, 2.5], [0.76, 0.85, 1.05], [0.72, 0.78, 0.78]] },
    paw: [1.04, 2.2],
    tail: { at: [0, 13.9, -11.0], rows: [[0, 0, 0, 0.7, 0.7], [0.3, -1.2, -2.0, 1.35, 1.35], [0.62, -4.2, -4.0, 1.75, 1.75], [0.86, -7.0, -5.2, 1.2, 1.2], [1, -8.8, -5.6, 0.12, 0.12]] },
    ears: { at: [1.55, 1.75, -0.1], way: [0.24, 1, -0.06], len: 3.1, r: 1.15, thick: 0.62 },
    ruff: 1,
    gait: { pace: [42, 92], lift: 1, flex: 1, stream: 0.45, wag: 1.7, breath: 2.3, low: 0.16, stoop: 0.34, graze: [0.9, 0.35, 0.12] },
  },
};

/** Everything of a beast on four legs. S: the kind (SPECIES), D: how it is built. */
function quad(S, D) {
  const k = new Clay();
  const C = S.coat;
  const H = D.head;
  const big = S.head || 1;
  const J = [];
  const joint = (b, p, up) => (J[b] = [p[0], p[1], p[2], up]);
  // the joints
  const T = D.trunk;
  const waist = curve(T.map((r) => r.slice(0, 2)));
  joint(BELLY, [0, waist(-2)[0], -2], -1);
  joint(CHEST, [0, waist(3)[0], 3], BELLY);
  joint(HIPS, [0, waist(-5)[0], -5], BELLY);
  const n0 = T[T.length - 1];
  joint(NECK, [0, n0[1], n0[0] - 0.6], CHEST);
  joint(HEAD, H, NECK);
  const at = (x, y, z) => [H[0] + x * big, H[1] + y * big, H[2] + z * big];
  joint(JAW, at(...D.jaw.at), HEAD);
  joint(TAIL, D.tail.at, HIPS);
  const tail = D.tail.rows.map((r) => [r[0], 0, D.tail.at[1] + r[1] * (S.tail || 1), D.tail.at[2] + r[2] * (S.tail || 1), r[3] * (S.brush || 1), r[4] * (S.brush || 1), r[4] * (S.brush || 1)]);
  const mid = curve(tail)(0.45);
  joint(TAIL2, mid, TAIL);
  const legs = [];
  LEG.forEach((b, n) => {
    const G = n < 2 ? D.front : D.hind;
    const s = n % 2 ? -1 : 1;
    const on = (p) => [p[0] * s, p[1], p[2]];
    joint(b, on(G.at[0]), n < 2 ? CHEST : HIPS);
    joint(b + 1, on(G.at[1]), b);
    joint(b + 2, on(G.at[2]), b + 1);
    legs.push({ up: b, lo: b + 1, foot: b + 2, ball: on(G.at[3]), pole: [0, 0, n < 2 ? -1 : 1] });
  });

  // trunk and neck in one skin
  const fat = S.fat || 1;
  const last = T[T.length - 1][0];
  const rows = T.map((r) => [r[0], 0, r[1], r[0], r[2] * fat, r[3] * (1 + (fat - 1) * 0.5), r[4] * fat]);
  D.neck.forEach((r, i) => rows.push([last + 3 * (i + 1), 0, r[0], r[1], r[2] * (S.neck || 1), r[3] * (S.neck || 1), r[4] * (S.neck || 1)]));
  rows.push([last + 3 * (D.neck.length + 1), 0, H[1] + 0.3, H[2] + 0.6, 1.6, 1.4, 1.6]);
  const end = rows[rows.length - 1][0];
  const body = (s, a, p) => {
    const c = Math.cos(a);
    // dark along the back, light under the belly
    let col = mix(C.side, C.back, smooth(0.5, 0.95, c + (C.saddle || 0)));
    col = mix(col, C.belly, smooth(0.0, -0.55, c));
    if (s > last) col = mix(col, C.throat || C.belly, smooth(-0.1, -0.7, c) * 0.8);
    return C.paint ? C.paint(col, p, c, s) : col;
  };
  tube(k, rows, {
    at: Array.from({ length: 21 }, (_, i) => lerp(rows[0][0], end, i / 20)), sides: 14, col: body, kind: S.kind || FUR,
    w: along([[-99, HIPS], [-4.4, BELLY], [1.6, CHEST], [last + 0.8, NECK], [last + 3 * D.neck.length + 1.6, HEAD]], 2.2),
  });

  // legs
  LEG.forEach((b, n) => {
    const G = n < 2 ? D.front : D.hind;
    const s = n % 2 ? -1 : 1;
    const [a, e, h, f] = G.at.map((p) => [p[0] * s, p[1], p[2]]);
    const r = G.r;
    const stout = S.stout || 1;
    const up = n < 2 ? CHEST : HIPS;
    const R = (i, kk = 1) => r[i].map((v) => v * stout * kk);
    const above = (t) => add(a, sub(a, e), t);
    const path = [
      [-0.6, ...above(0.36), ...R(0, 0.06)],
      [-0.42, ...above(0.24), ...R(0, 0.62)],
      [0, ...above(-0.05), ...R(0)],
      [0.55, ...mix(a, e, 0.55), ...mix(R(0), R(1), 0.5)],
      [1, ...e, ...R(1)],
      [1.5, ...mix(e, h, 0.5), ...mix(R(1), R(2), 0.68)],
      [2, ...h, ...R(2)],
      [2.55, ...mix(h, f, 0.6), ...R(3, 0.94)],
      [3, f[0], f[1] * 0.75, f[2], ...R(3)],
    ];
    const sock = C.sock || C.leg;
    tube(k, path, {
      steps: 14, sides: 8, kind: S.legKind || (S.kind && S.kind !== FUR ? S.kind : FELL),
      col: (t, an, p) => {
        const c = Math.cos(an);
        let col = mix(mix(C.side, C.back, n < 2 ? 0.1 : 0.2), C.leg, smooth(0.3, 1.2, t));
        // (light on the inner side)
        col = mix(col, C.belly, smooth(0.1, 0.9, -Math.sin(an) * s) * 0.6 * smooth(0, 0.8, t));
        if (t > 1.9) col = mix(col, sock, smooth(1.9, 2.3, t));
        else if (c < -0.5) col = mix(col, C.dark, 0.18);
        return C.paint ? C.paint(col, p, 0.3, 0) : col;
      },
      w: (t) => (t < 0.2 ? [[b, 0.72 + t], [up, 0.28 - t]] : along([[-9, b], [1, b + 1], [2, b + 2]], 0.24)(t)),
    });
    if (D.hoof) {
      const [hx, hy] = D.hoof;
      tube(k, [[0, f[0], hy, f[2] - 0.15, hx * 0.8, hx * 0.86, hx * 0.8], [0.6, f[0], hy * 0.4, f[2] + 0.1, hx, hx * 1.12, hx], [1, f[0], 0.02, f[2] + 0.2, hx * 1.08, hx * 1.28, hx * 1.05]], { steps: 3, sides: 8, col: C.hoof || deep(C.dark, 0.3), kind: CLOTH, w: () => only(b + 2) });
      return;
    }
    const [pw, pl] = D.paw.map((v) => v * (S.paws || stout));
    tube(k, [[0, f[0], 0.7, f[2] - 0.8, pw * 0.4, 0.4, 0.55], [0.25, f[0], 0.82, f[2] - 0.3, pw * 0.86, 0.72, 0.76], [0.68, f[0], 0.72, f[2] + pl * 0.5, pw * 1.04, 0.6, 0.68], [0.92, f[0], 0.6, f[2] + pl * 0.9, pw * 0.86, 0.4, 0.55], [1, f[0], 0.55, f[2] + pl, pw * 0.4, 0.16, 0.3]], {
      steps: 6, sides: 8, col: (t, an, p) => (C.paint ? C.paint(sock, p, 0.3, 0) : sock), w: () => only(b + 2),
    });
    if (S.claws) for (const i of [-1, 0, 1]) spike(k, [f[0] + i * pw * 0.62, 0.62, f[2] + pl * (0.9 - Math.abs(i) * 0.1)], [i * 0.12, -0.28, 1], S.claws, 0.3, C.claw || [226, 220, 204], only(b + 2), { kind: FLAT, thick: 0.3, steps: 2, sides: 4, bend: [0, -0.3, 0] });
  });

  // the tail
  const tip = C.tip || C.dark;
  tube(k, tail, {
    steps: S.tail > 1.2 ? 11 : 8, sides: 8, kind: S.kind || FUR, soft: (t) => 0.5 * t * (S.brush > 1.2 ? 1.2 : 1),
    col: (t, a, p) => {
      const c = Math.cos(a);
      const col = mix(mix(C.side, C.back, smooth(-0.1, 0.7, c)), C.belly, smooth(-0.2, -0.8, c) * (C.under ?? 0.5));
      const q = mix(col, tip, smooth(C.tipFrom ?? 0.66, (C.tipFrom ?? 0.66) + 0.12, t));
      return C.paint ? C.paint(q, p, 0.3, 0) : q;
    },
    w: along([[-1, TAIL], [0.45, TAIL2]], 0.16),
  });

  // the head
  const f = [];
  f.push(...D.skull.map((r) => [r[0], 0, H[1] + r[1] * big, H[2] + r[0] * big, r[2] * big * (S.jowl || 1), r[3] * big, r[4] * big]));
  const [z0, z1] = [f[0][0], f[f.length - 1][0]];
  const muzzle = D.muzzle ?? 3.0;
  tube(k, f, {
    at: Array.from({ length: 13 }, (_, i) => lerp(z0, z1, (i / 12) ** 0.92)), sides: 12, kind: S.headKind || FUR,
    col: (z, a, p) => {
      const c = Math.cos(a);
      let col = mix(C.face || C.side, C.crown || C.back, smooth(0.35, 0.9, c) * (1 - smooth(muzzle, muzzle + 1.6, z) * 0.55));
      col = mix(col, C.cheek || C.belly, smooth(0.15, -0.45, c) * (1 - 0.2 * smooth(muzzle, z1, z)));
      // (the inside of the mouth, seen when it opens)
      if (c < -0.88 && z > D.jaw.at[2] - 0.2) col = [122, 38, 42];
      return C.paint && z < muzzle ? C.paint(col, p, c, 99) : col;
    },
    w: () => only(HEAD),
  });
  const jaw = D.jaw.rows.map((r) => [r[0], 0, H[1] + r[1] * big, H[2] + (r[2] + D.jaw.at[2]) * big, r[3] * big, r[4] * big, r[5] * big]);
  tube(k, jaw, { steps: 5, sides: 8, col: (t, a) => (Math.cos(a) > 0.86 ? [122, 38, 42] : C.chin || C.cheek || C.belly), w: () => only(JAW) });
  if (!D.toothless) {
    const top = jaw[jaw.length - 1];
    for (const s of [1, -1]) {
      // (the long ones, above and below)
      spike(k, [s * top[4] * 0.95, H[1] + D.skull[D.skull.length - 2][1] * big - 0.35 * big, top[3] + 0.1 * big], [0, -1, 0.1], 1.15 * big, 0.26 * big, WHITE, only(HEAD), { kind: FLAT, thick: 0.26 * big, steps: 1, sides: 4, ink: false });
      spike(k, [s * top[4] * 0.8, top[2] + 0.1, top[3] - 0.3 * big], [0, 1, 0.1], 0.95 * big, 0.22 * big, WHITE, only(JAW), { kind: FLAT, thick: 0.22 * big, steps: 1, sides: 4, ink: false });
    }
  }
  if (D.nose) {
    const [x, y, z, r] = D.nose;
    k.ball(at(x, y, z), [r * 1.1 * big, r * 0.8 * big, r * 0.7 * big], C.nose || [34, 28, 32], only(HEAD), { sides: 8, rows: 4, kind: FLAT, ink: false });
  }
  const [ex, ey, ez, er] = D.eye;
  for (const s of [1, -1]) eye(k, at(s * ex, ey, ez), [s * 0.78, 0.34, 0.62], er * big * (S.eyes || 1), C.eye, only(HEAD), { slit: S.slit ?? true, glow: S.glow, lid: S.fierce ? mix(C.crown || C.back, C.dark, 0.35) : null });
  if (D.ears) {
    const E = D.ears;
    const len = E.len * (S.ears || 1);
    for (const s of [1, -1]) {
      const p = at(s * E.at[0], E.at[1], E.at[2]);
      const way = [s * E.way[0], E.way[1], E.way[2]];
      spike(k, p, way, len * big, E.r * big, C.ear || C.back, only(HEAD), { thick: E.thick * big, tip: C.earTip || null, steps: 3, sides: 6, blunt: E.blunt || 0, x: [0.94, 0, s * -0.34] });
      // (the hollow of it)
      const fore = norm(cross(way, [s * 0.94, 0, -0.34]));
      const z = fore[2] < 0 ? -1 : 1;
      spike(k, add(add(p, fore, E.thick * 0.5 * z * big), norm(way), len * 0.14 * big), way, len * 0.66 * big, E.r * 0.62 * big, C.inner || deep(C.side, 0.4), only(HEAD), { thick: E.thick * 0.72 * big, steps: 2, sides: 5, ink: false, blunt: E.blunt || 0, x: [0.94, 0, s * -0.34] });
    }
  }
  const F = {
    plan: 'quad', scale: S.size || 1, bones: J, legs, leg: D.hind.at[0][1], long: D.front.at[0][2] - D.hind.at[0][2], lies: D.lies ?? 3.6, top: H[1] + 5 * big, ...D.gait, ...(S.gait || {}),
  };
  const ctx = { k, S, D, C, F, at, big, H, tail };
  for (const f_ of S.more || []) f_(ctx);
  while (J.length < MOST) J.push([0, 0, 0, BELLY]);
  return { clay: k, frame: boned(F) };
}

// ── what some of them have besides ──

/** The way from the back of the head down to the withers: at(s) → [y, z, across, up, down], s 0 … 3. */
const nape = ({ D, H, S }) => {
  const T = D.trunk[D.trunk.length - 1];
  const U = D.trunk[D.trunk.length - 2];
  const N = D.neck;
  const m = S.neck || 1;
  const f = S.fat || 1;
  return curve([
    [0, H[1] + 0.35, H[2] - 0.5, 2.3 * m, 1.8 * m, 2.1 * m],
    [1, N[0][0], N[0][1], N[0][2] * m, N[0][3] * m, N[0][4] * m],
    [2, T[1], T[0], T[2] * f, T[3], T[4] * f],
    [3, U[1], U[0], U[2] * f, U[3], U[4] * f],
  ]);
};
/**
 * Fur standing out round the neck: collars of it, one under the other, each with a ragged edge. rows: how many; long; out: how
 * far it stands off; down: how far round it goes (π: all the way).
 */
const mane = ({ rows = 2, long = 4, out = 1.2, from = 0.1, gap = 0.72, points = 9, down = Math.PI, col = null, tip = null, kind = FUR } = {}) => (x) => {
  const { k, C } = x;
  const at = nape(x);
  const dark = tip || mix(C.back, C.dark, 0.4);
  for (let i = rows - 1; i >= 0; i--) {
    const s = from + i * gap;
    const [y0, z0, r0, u0, d0] = at(s);
    const [y1, z1] = at(Math.min(3, s + 0.6));
    const dir = norm([0, y1 - y0, z1 - z0]);
    const w = s < 0.35 ? [[HEAD, 0.5], [NECK, 0.5]] : s < 1.5 ? only(NECK) : [[NECK, 0.35], [CHEST, 0.65]];
    const base = col || mix(C.side, C.back, 0.35);
    const n = points * 2;
    const whole = down >= Math.PI - 0.01;
    const ring = (t, stand, colour, soft) => ({
      at: (a) => {
        const peak = Math.round(((a + down) / (2 * down)) * n) % 2 === (i % 2);
        const [q, h] = [t > 0.99 ? (peak ? 1 : 0.52) : t, t > 0.99 ? (peak ? stand : stand * 0.55) : stand];
        const [si, co] = [Math.sin(a), Math.cos(a)];
        const l = long * q * (1 - 0.18 * Math.max(0, -co));
        return [si * (r0 + h), y0 + dir[1] * l + co * ((co > 0 ? u0 : d0) + h), z0 + dir[2] * l + co * dir[1] * -0.0];
      },
      col: colour,
      w,
      soft,
    });
    k.loft([ring(0, -0.25, base, 0), ring(0.4, out * 0.6, mix(base, C.side, 0.4), 0.05), ring(1, out, dark, 0.3)], { sides: n, from: -down, to: down, shut: whole, kind, out: 1 });
  }
};
/** The fur of the cheeks. */
const jowls = (len = 1.7) => ({ k, C, at, big }) => {
  for (const s of [1, -1]) for (const [y, z, l] of [[0.1, 0.3, 1], [-0.9, 0.7, 0.8]]) spike(k, at(s * 2.0, y, z), [s * 0.75, -0.42, -0.75], len * l * big, 0.8 * big, C.cheek || C.belly, only(HEAD), { thick: 0.42 * big, sides: 4, steps: 2, soft: 0.1 });
};
/** An old cut down over one eye. */
const scar = (col = [150, 40, 38]) => ({ k, D, at, big }) => {
  const [x, y, z, r] = D.eye;
  spike(k, at(x * 0.72, y + 1.5, z - 0.3), [0.36, -0.9, 0.24], 3.4 * big, r * 0.36 * big, col, only(HEAD), { thick: r * 0.5 * big, kind: FLAT, ink: false, blunt: 0.6 });
};

// ── which is which ──

/** A coat out of the painted ones' three colours. */
const coat = (side, dark, eye_, more = {}) => ({ side, dark, eye: eye_, back: mix(side, dark, 0.7), belly: mix(side, WHITE, 0.5), leg: mix(side, WHITE, 0.16), ...more });

const wolf = (side, dark, eye_, more = {}) => ({
  like: 'dog', fierce: true, head: 1.08, more: [jowls(), mane({ rows: 1, long: 4, out: 0.75, from: 0.35 })], ...more,
  coat: coat(side, dark, eye_, { cheek: mix(side, WHITE, 0.55), ear: mix(side, dark, 0.75), earTip: dark, ...more.coat }),
});

export const SPECIES = {
  wolf: wolf([152, 147, 138], [64, 62, 68], [240, 194, 84]),
  demon_wolf: wolf([82, 66, 64], [34, 27, 32], [255, 74, 44], { size: 1.34, glow: true, neck: 1.1, head: 1.06, more: [jowls(2), mane({ rows: 2, long: 4.4 })], coat: { belly: [104, 82, 74], cheek: [112, 88, 80] } }),
  wolf_king: wolf([178, 179, 182], [96, 98, 106], [250, 204, 66], { size: 1.8, neck: 1.2, head: 1.08, stout: 1.1, brush: 1.25, more: [jowls(2.4), mane({ rows: 3, long: 5, out: 1.5 }), scar()] }),
};

// (how high the head of each stands, before its size: for what is written over it)
for (const S of Object.values(SPECIES)) S.top ??= BUILD[S.like].head[1] + 5 * (S.head || 1);

/** A beast's shape and bones: S, what it is (SPECIES). */
export function shapeBeast(S) {
  const D = BUILD[S.like];
  return quad(S, D);
}
