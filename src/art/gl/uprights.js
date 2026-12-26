// (3.1) Those that go upright and are not people: stone, bone, wood, rags, old armour. Feet at y 0, facing +z, their left
// +x, a little taller than a person. How they go and fight: gl/gaits.js, "upright".

import { Clay, TAU, lerp, clamp, smooth, mix, add, sub, norm, cross } from './clay.js';
import { boned, heapOf, MOST, HIP_, BREAST, SKULL, CHOP, ARM_L, ARM_R, LEG_L, LEG_R, POLE, SPARE } from './gaits.js';
import { FLAT, GLOW, METAL, CLOTH, HAIR, PLATE, SCALE, STONE, BARK, EMBER, SCRIPT, DARK, only, deep, pale, tube, spike } from './beastkit.js';

/** A number of its own for each thing, the same every time. */
const own = (i) => {
  const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return v - Math.floor(v);
};

/** The ways [x, y, z] of a thing turned by yaw, then pitch, then roll. */
function axes(yaw = 0, pitch = 0, roll = 0) {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  const at = ([x, y, z]) => {
    [x, y] = [x * cr - y * sr, x * sr + y * cr];
    [y, z] = [y * cp - z * sp, y * sp + z * cp];
    return [x * cy + z * sy, y, -x * sy + z * cy];
  };
  return [at([1, 0, 0]), at([0, 1, 0]), at([0, 0, 1])];
}

/**
 * A hewn block: its middle, half its size, its edges struck off by b. low, high: how much of its width it has at the foot
 * and at the top; turn: [yaw, pitch, roll]; rough: how far its corners are out of true; cap: the colour lying on top of it.
 */
export function block(k, c, [hx, hy, hz], col, w, { b = 0.5, low = 1, high = 1, turn = null, rough = 0.12, cap = null, kind = STONE, ink = true, lean = 0 } = {}) {
  const [X, Y, Z] = axes(...(turn || [0, 0, 0]));
  const n0 = c[0] * 3.7 + c[1] * 5.3 + c[2] * 7.1 + hx;
  const bx = Math.min(b, hx * 0.6);
  const bz = Math.min(b, hz * 0.6);
  const by = Math.min(b, hy * 0.6);
  // eight corners round, two at each edge struck off
  const plan = (s, q) => {
    const [x, z] = [hx * s, hz * s];
    return [[x - q * bx, z - bz - q * bz], [x - bx - q * bx, z - q * bz], [-x + bx + q * bx, z - q * bz], [-x + q * bx, z - bz - q * bz], [-x + q * bx, -z + bz + q * bz], [-x + bx + q * bx, -z + q * bz], [x - bx - q * bx, -z + q * bz], [x - q * bx, -z + bz + q * bz]];
  };
  const ring = (y, s, q, colour) => {
    const P = plan(s, q);
    return {
      at: (a, j) => {
        const i = Math.round(a);
        const e = rough * Math.min(hx, hz, 3);
        const x = P[i][0] + (own(n0 + i * 3 + (j < 3 ? 0 : 50)) - 0.5) * e;
        const z = P[i][1] + (own(n0 + i * 3 + 1 + (j < 3 ? 0 : 50)) - 0.5) * e;
        const yy = y + (own(n0 + i * 3 + 2 + (j < 3 ? 0 : 50)) - 0.5) * e * 0.6;
        return add(add(add(c, X, x + lean * (y / hy)), Y, yy), Z, z);
      },
      col: colour || col, w,
    };
  };
  const point = (y, colour) => ({ at: () => add(add(c, X, lean * (y / hy)), Y, y), col: colour || col, w });
  const mid = lerp(low, high, 0.5);
  void mid;
  k.loft([point(-hy), ring(-hy, low, 1), ring(-hy + by, low, 0), ring(hy - by, high, 0), ring(hy, high, 1, cap), point(hy, cap)], { angles: [0, 1, 2, 3, 4, 5, 6, 7], shut: true, facet: true, kind, ink });
}

/** The joints of a body with two arms and two legs. o: measures */
function joints(o) {
  const J = Array.from({ length: MOST }, () => [0, 0, 0, HIP_]);
  J[HIP_] = [0, o.hip, 0, -1];
  J[BREAST] = [0, o.waist, o.back || 0, HIP_];
  J[SKULL] = [0, o.neck[0], o.neck[1], BREAST];
  J[CHOP] = [0, o.chin[0], o.chin[1], SKULL];
  for (const [s, a, l] of [[1, ARM_L, LEG_L], [-1, ARM_R, LEG_R]]) {
    const m = o.arm;
    J[a] = [s * m[0][0], m[0][1], m[0][2], BREAST];
    J[a + 1] = [s * m[1][0], m[1][1], m[1][2], a];
    J[a + 2] = [s * m[2][0], m[2][1], m[2][2], a + 1];
    if (!o.leg) continue;
    const n = o.leg;
    J[l] = [s * n[0][0], n[0][1], n[0][2], HIP_];
    J[l + 1] = [s * n[1][0], n[1][1], n[1][2], l];
    J[l + 2] = [s * n[2][0], n[2][1], n[2][2], l + 1];
  }
  J[POLE] = [J[ARM_R + 2][0], J[ARM_R + 2][1] - (o.grip || 1.2), J[ARM_R + 2][2] + 0.4, ARM_R + 2];
  return J;
}
const legsOf = (o) => (o.leg ? [[1, LEG_L], [-1, LEG_R]].map(([s, l]) => ({ up: l, lo: l + 1, foot: l + 2, ball: [s * o.leg[3][0], o.leg[3][1], o.leg[3][2]], pole: [s * 0.1, 0, 1] })) : []);

/** The whole of it, for gl/figure.js. */
const made = (k, S, J, o, F) => ({
  clay: k,
  frame: boned({ plan: 'man', scale: S.size || 1, bones: J, legs: legsOf(o), leg: o.hip, lies: 5, fore: 0.05, wide: 0, stiff: 0, pace: [o.hip * 2.6, o.hip * 5], rest: J.map((j) => j.slice(0, 3)), ...F }),
});

/** A halberd, standing: its foot at the ground, the blade over the head. at: where the hand holds it. */
function halberd(k, at, tall, C, { broken = false, r = 0.42 } = {}) {
  const w = only(POLE);
  const [x, y, z] = at;
  const foot = y - tall * 0.42;
  const top = foot + tall;
  k.rope([{ c: [x, foot, z], r: [r, r], col: C.shaft, w }, { c: [x, lerp(foot, top, 0.5), z], r: [r, r], col: C.shaft, w }, { c: [x, top, z], r: [r * 0.9, r * 0.9], col: C.shaft, w }], { sides: 6 });
  k.rope([[-0.4, r * 1.5], [0.2, r * 1.9], [0.9, r * 1.6]].map(([d, q]) => ({ c: [x, top + d - 1.4, z], r: [q, q], col: C.trim || [140, 60, 40], w })), { sides: 6 });
  // the point
  blade(k, [[top - 0.4, 0.5], [top + 1.6, 1.4], [top + (broken ? 3.0 : 4.2), broken ? 1.15 : 1.0], [top + (broken ? 3.9 : 7.2), broken ? 0.5 : 0.02]].map(([yy, q]) => [[x, yy, z], q]), [0, 0, 1], C.blade, w);
  // the crescent before it, its edge outward (+z is the way it is swung)
  const at_ = (a, d) => [x, top - 1.6 + Math.sin(a) * d * 1.2, z + 0.2 + Math.cos(a) * d * 1.2];
  const n = 7;
  k.loft([0, 1].map((e) => ({
    at: (t) => {
      const u = t / n;
      const a = lerp(-0.95, broken ? 0.6 : 0.95, u);
      const fat = Math.sin(Math.PI * (0.08 + 0.84 * u));
      return at_(a, e ? 3.9 + 0.8 * fat : 3.9 - 1.8 * fat);
    },
    col: e ? pale(C.blade, 0.4) : C.blade, w, 
  })), { angles: Array.from({ length: n + 1 }, (_, i) => i), shut: false, kind: METAL, shell: 0.24, lining: C.blade, out: 1 });
  for (const d of [-0.5, 0.5]) k.rope([{ c: [x, top - 1.6 + d, z], r: [0.2, 0.2], col: C.blade, w }, { c: [x, top - 1.6 + d * 2.4, z + 3.1], r: [0.16, 0.16], col: C.blade, w }], { sides: 4, kind: METAL });
}
/** A flat blade along points [[c, half its width], …]; side: which way its width runs. */
function blade(k, pts, side, col, w, thick = 0.22) {
  k.loft(pts.map(([c, q]) => ({
    at: (a) => {
      const i = Math.round(a);
      const [s, d] = [[1, 0], [0, 1], [-1, 0], [0, -1]][i];
      const X = side;
      const N = [side[2], 0, -side[0]];
      return add(add(c, X, s * q), N, d * Math.min(thick, q));
    },
    col, w,
  })), { angles: [0, 1, 2, 3], shut: true, facet: true, kind: METAL });
}

// ── stone ──

function guard(S) {
  const k = new Clay();
  const C = S.coat;
  const H = S.helm;
  const o = { hip: 13.2, waist: 15.4, neck: [26.6, 0.4], chin: [28.4, 1.6], arm: [[8.6, 24.6, 0], [9.6, 17.6, 0], [9.8, 11.0, 0.4]], leg: [[3.5, 12.8, 0], [3.7, 7.8, 0.5], [3.8, 2.4, -0.2], [3.9, 0, 1.4]] };
  const J = joints(o);
  const kind = S.kind || STONE;
  const shade = (n, c = C.stone) => mix(c, C.dark, 0.05 + 0.3 * own(n));
  const cap = C.moss ? (n) => mix(shade(n), C.moss, 0.35 + 0.5 * own(n + 9)) : () => null;
  const box = (n, c, h, w, more = {}) => block(k, c, h, more.col || shade(n), only(w), { cap: cap(n), kind, ...more });
  // legs like pillars
  for (const [s, l] of [[1, LEG_L], [-1, LEG_R]]) {
    box(1 + s, [s * 3.6, 10.4, 0.1], [2.3, 2.9, 2.6], l, { high: 0.94 });
    box(4 + s, [s * 3.75, 5.0, 0.2], [2.7, 3.0, 2.9], l + 1, { low: 1.06, col: shade(4 + s, C.dark2 || C.stone) });
    box(7 + s, [s * 3.9, 1.15, 1.1], [2.9, 1.15, 3.9], l + 2, { b: 0.7 });
  }
  // the hips, a skirt of slabs over them
  box(10, [0, 13.6, 0], [5.4, 1.9, 3.8], HIP_, { high: 0.9 });
  box(11, [0, 11.2, 3.7], [2.2, 2.9, 0.55], HIP_, { turn: [0, -0.1, 0], b: 0.3, col: C.dark });
  for (const s of [1, -1]) box(12 + s, [s * 4.7, 12.0, 0.6], [0.6, 2.2, 3.0], HIP_, { turn: [0, 0, s * 0.16], b: 0.3, col: C.dark });
  // belt
  box(15, [0, 16.2, 0.1], [5.1, 1.0, 3.7], HIP_, { col: C.dark, b: 0.35 });
  k.ball([0, 16.2, 3.8], [1.3, 1.2, 0.5], C.trim || C.stone, only(HIP_), { sides: 8, rows: 5, kind });
  // the breast: broad above
  box(16, [0, 21.6, 0], [7.8, 4.6, 4.5], BREAST, { low: 0.72, high: 1, b: 1.0 });
  // carved on it: a round plate, and rows of scales
  k.ball([0, 22.8, 4.3], [2.3, 2.3, 0.7], mix(C.stone, [255, 250, 230], 0.12), only(BREAST), { sides: 12, rows: 5, kind });
  k.ball([0, 22.8, 4.9], [0.9, 0.9, 0.42], C.trim || C.dark, only(BREAST), { sides: 8, rows: 4, kind });
  for (const s of [1, -1]) box(18 + s, [s * 4.7, 22.6, 4.1], [1.7, 2.5, 0.5], BREAST, { b: 0.35, col: shade(19 + s, mix(C.stone, C.dark, 0.3)), turn: [s * 0.08, 0, 0] });
  // arms: heavy below the elbow; fists
  for (const [s, a] of [[1, ARM_L], [-1, ARM_R]]) {
    box(22 + s, [s * 9.4, 25.0, 0], [3.1, 2.3, 3.7], a, { turn: [0, 0, -s * 0.22], b: 0.8, high: 0.86 });
    if (H) box(24 + s, [s * 10.6, 23.0, 0], [2.4, 1.2, 3.3], a, { turn: [0, 0, -s * 0.5], b: 0.4, col: C.dark });
    box(26 + s, [s * 9.5, 20.4, 0], [1.9, 2.7, 2.2], a);
    box(29 + s, [s * 9.7, 14.6, 0.2], [2.6, 3.4, 2.9], a + 1, { low: 1.05, high: 0.86, col: shade(29 + s, C.dark2 || C.stone) });
    box(32 + s, [s * 9.8, 9.0, 0.6], [2.4, 2.1, 2.7], a + 2, { b: 0.6 });
    // fingers, folded
    for (let f = 0; f < 3; f++) box(35 + s + f, [s * 9.5 - s * 0.5, 8.0, -1.0 + f * 1.65 + 0.4], [1.9, 1.0, 0.68], a + 2, { b: 0.25, col: C.dark, rough: 0.05 });
  }
  // the head: a brow, a nose, a beard cut square; two slits with light in them
  const f = 4.2;
  box(40, [0, 30.4, 0.7], [3.7, 3.5, 3.5], SKULL, { b: 0.8, low: 0.92 });
  box(41, [0, 31.9, 3.9], [3.8, 0.7, 0.9], SKULL, { b: 0.3, col: C.dark });
  box(42, [0, 30.1, 4.6], [0.62, 1.3, 0.55], SKULL, { b: 0.2 });
  for (const s of [1, -1]) {
    k.ball([s * 1.75, 30.75, f], [1.05, 0.52, 0.32], [30, 26, 26], only(SKULL), { sides: 8, rows: 4, kind: FLAT, ink: false });
    k.ball([s * 1.75, 30.75, f + 0.22], [0.86, 0.34, 0.3], C.eye, only(SKULL), { sides: 8, rows: 4, kind: GLOW, ink: false });
    if (!H) box(43 + s, [s * 3.9, 30.2, 0.6], [0.5, 1.6, 1.1], SKULL, { b: 0.25, col: C.dark });
  }
  box(46, [0, 27.6, 3.2], [2.7, 1.3, 1.5], CHOP, { b: 0.4, low: 0.7, col: C.dark });
  if (H) {
    // a helmet, flared over the neck, its crest
    box(47, [0, 34.4, -0.4], [4.3, 1.6, 4.2], SKULL, { b: 1.0, high: 0.72, col: C.dark });
    box(48, [0, 33.0, -0.5], [4.8, 0.55, 4.6], SKULL, { b: 0.35, col: mix(C.dark, C.stone, 0.4), turn: [0, -0.12, 0] });
    for (const s of [1, -1]) box(49 + s, [s * 4.4, 30.2, -0.6], [0.6, 2.2, 2.6], SKULL, { b: 0.3, col: C.dark, turn: [0, 0, s * 0.14] });
    box(51, [0, 29.8, -3.4], [3.8, 2.4, 0.6], SKULL, { b: 0.3, col: C.dark, turn: [0, 0.14, 0] });
    k.rope([{ c: [0, 35.6, 0.2], r: [0.8, 0.8], col: C.trim, w: only(SKULL) }, { c: [0, 38.2, 0], r: [0.4, 0.4], col: C.trim, w: only(SKULL) }], { sides: 6, kind });
    k.rope([{ c: [0, 38.0, 0.2], r: [0.5, 0.7], col: C.plume, w: only(SKULL) }, { c: [0, 39.0, -2], r: [0.9, 1.4], col: C.plume, w: only(SKULL), soft: 0.2 }, { c: [0, 37.6, -4.6], r: [0.8, 1.5], col: C.plume, w: only(SKULL), soft: 0.6 }, { c: [0, 34.6, -6.2], r: [0.3, 0.6], col: C.plume, w: only(SKULL), soft: 1 }], { sides: 6, kind: S.kind ? STONE : HAIR });
  } else {
    box(52, [0, 34.4, 0.2], [2.2, 0.8, 2.2], SKULL, { b: 0.4 });
    box(53, [0, 35.7, 0], [1.3, 0.8, 1.3], SKULL, { b: 0.4, col: C.dark });
  }
  if (S.halberd) halberd(k, J[POLE], 44, { shaft: C.shaft || C.dark, blade: C.blade || C.stone, trim: C.plume }, { r: 0.6 });
  return made(k, S, J, o, { build: 'stone', stiff: 0.85, fore: 0.04, pole: !!S.halberd, lies: 4.6 });
}

// ── bone ──

function bones(S) {
  const k = new Clay();
  const C = S.coat;
  const o = { hip: 16.6, waist: 18.6, neck: [29.4, 0.2], chin: [30.6, 1.0], arm: [[4.9, 27.6, -0.2], [5.7, 21.6, -0.6], [5.9, 15.6, 0.4]], leg: [[2.5, 15.8, 0], [2.8, 8.8, 0.7], [2.8, 1.9, -0.6], [2.9, 0.1, 1.2]], grip: 1.4 };
  const J = joints(o);
  const B = C.bone;
  /** A bone: thin in the middle, a knob at either end. */
  const long = (a, b, r, w, col = B) => {
    const at = (t) => mix(a, b, t);
    k.rope([[0, 1.15], [0.05, 1.75], [0.14, 1.3], [0.32, 0.86], [0.68, 0.86], [0.86, 1.3], [0.95, 1.75], [1, 1.15]].map(([t, q]) => ({ c: at(t), r: [r * q, r * q], col, w })), { sides: 6, kind: HAIR === 2 ? 0 : 0 });
  };
  // legs
  for (const [s, l] of [[1, LEG_L], [-1, LEG_R]]) {
    long([s * 2.5, 16.2, 0], [s * 2.8, 9.0, 0.7], 0.72, only(l));
    long([s * 2.8, 8.6, 0.7], [s * 2.8, 2.0, -0.5], 0.6, only(l + 1));
    k.ball([s * 2.8, 8.9, 1.3], [0.85, 0.95, 0.7], B, only(l + 1), { sides: 7, rows: 5 });
    k.rope([{ c: [s * 2.8, 1.2, -1.6], r: [0.8, 0.8], col: B, w: only(l + 2) }, { c: [s * 2.85, 1.2, 0.4], r: [1.0, 0.75], col: B, w: only(l + 2) }, { c: [s * 2.95, 0.7, 2.6], r: [1.3, 0.5], col: B, w: only(l + 2) }, { c: [s * 3.0, 0.45, 3.8], r: [1.1, 0.35], col: deep(B, 0.2), w: only(l + 2) }], { sides: 7 });
  }
  // hips: a bowl open at the front
  k.ball([0, 16.6, -0.8], [3.4, 1.7, 1.9], B, only(HIP_), { sides: 10, rows: 6 });
  for (const s of [1, -1]) k.ball([s * 2.4, 16.9, 0.2], [1.3, 1.9, 1.7], mix(B, C.dark, 0.12), only(HIP_), { sides: 8, rows: 5 });
  // the back
  for (let i = 0; i < 7; i++) {
    const y = 18.0 + i * 1.62;
    k.ball([0, y, -1.0 - 0.5 * Math.sin((i / 6) * Math.PI)], [0.95, 0.62, 0.95], mix(B, C.dark, 0.1 + 0.1 * (i % 2)), i < 1 ? [[HIP_, 0.5], [BREAST, 0.5]] : only(BREAST), { sides: 7, rows: 4 });
  }
  // the basket of its ribs: each a hoop, broken off here and there
  const R = [[27.2, 2.5, 1.9], [25.8, 3.35, 2.6], [24.3, 3.75, 2.95], [22.8, 3.7, 2.9], [21.4, 3.2, 2.5]];
  R.forEach(([y, rx, rz], i) => {
    for (const s of [1, -1]) {
      const end = i === 3 && s < 0 ? 1.7 : i === 4 ? 2.2 : 2.86;
      const pts = [];
      for (let j = 0; j <= 7; j++) {
        const a = lerp(0.1, end, j / 7);
        pts.push({ c: [s * Math.sin(a) * rx, y - 0.95 * smooth(0, 2.2, a) + 0.6 * smooth(2.0, 2.9, a), -0.7 - Math.cos(a) * rz + 0.4], r: [0.34, 0.42], col: j > 5 ? deep(B, 0.12) : B, w: only(BREAST) });
      }
      k.rope(pts, { x: [0, 1, 0], sides: 5 });
    }
  });
  k.rope([[27.0, 0.62], [25, 0.72], [22.6, 0.55], [21.6, 0.25]].map(([y, r]) => ({ c: [0, y, 2.0 + 0.35 * Math.sin((27 - y) / 5 * Math.PI)], r: [r, 0.36], col: B, w: only(BREAST) })), { sides: 6 });
  // what was once behind them: dark, so the ribs show
  k.ball([0, 24.4, -0.3], [2.5, 3.0, 1.9], C.dark, only(BREAST), { sides: 10, rows: 6, kind: FLAT, ink: false });
  // collar bones, shoulder blades
  for (const [s, a] of [[1, ARM_L], [-1, ARM_R]]) {
    k.rope([{ c: [s * 0.4, 27.9, 1.5], r: [0.4, 0.4], col: B, w: only(BREAST) }, { c: [s * 2.6, 28.4, 1.0], r: [0.42, 0.42], col: B, w: only(BREAST) }, { c: [s * 4.8, 28.0, -0.1], r: [0.62, 0.62], col: B, w: only(BREAST) }], { x: [0, 1, 0], sides: 5 });
    k.ball([s * 3.1, 25.8, -3.0], [1.5, 1.9, 0.42], B, only(BREAST), { sides: 7, rows: 5 });
    long([s * 4.9, 27.7, -0.2], [s * 5.7, 21.6, -0.6], 0.62, only(a));
    long([s * 5.7, 21.6, -0.6], [s * 5.9, 15.8, 0.4], 0.5, only(a + 1));
    long([s * 5.3, 21.4, -0.9], [s * 5.5, 15.9, 0.2], 0.4, only(a + 1), deep(B, 0.1));
    // a hand (closed about the shaft, if it bears one)
    k.ball([s * 5.9, 14.6, 0.5], [0.95, 0.95, 0.62], B, only(a + 2), { sides: 7, rows: 4 });
    if (S.halberd && s < 0) {
      for (let f = 0; f < 4; f++) k.rope([[-1.1, 0.3], [-1.0, -0.8], [0, -1.35], [1.0, -0.8], [0.9, 0.1]].map(([x, y]) => ({ c: [-5.9 + x, 14.3 + y, -0.7 + f * 0.62], r: [0.3, 0.3], col: f % 2 ? deep(B, 0.1) : B, w: only(a + 2) })), { x: [0, 0, 1], sides: 4 });
      continue;
    }
    for (let f = 0; f < 4; f++) spike(k, [s * 5.9 + (f - 1.5) * 0.52, 14.0, 0.6], [(f - 1.5) * 0.1, -1, 0.2], 2.6 - Math.abs(f - 1.5) * 0.3, 0.27, B, only(a + 2), { thick: 0.27, steps: 3, sides: 4, kind: 0, bend: [0, 0, 0.8], tip: deep(B, 0.3) });
    spike(k, [s * 5.0, 14.6, 0.9], [-s * 0.6, -0.8, 0.6], 1.7, 0.3, B, only(a + 2), { thick: 0.3, steps: 2, sides: 4, kind: 0 });
  }
  // the skull: brow and sockets, cheekbones, the hole of a nose
  const w = only(SKULL);
  for (let i = 0; i < 3; i++) k.ball([0, 28.6 + i * 0.8, -0.2], [0.78, 0.5, 0.78], B, i ? w : only(BREAST), { sides: 6, rows: 4 });
  tube(k, [[-3.6, 0, 33.3, -3.6, 0.6, 0.6, 0.6], [-3.0, 0, 33.4, -3.0, 2.0, 1.8, 1.7], [-1.0, 0, 33.8, -1.0, 2.75, 2.35, 2.5], [1.0, 0, 33.7, 1.0, 2.6, 2.3, 2.5], [2.3, 0, 33.3, 2.3, 2.1, 1.7, 2.3], [2.9, 0, 32.9, 2.9, 1.7, 1.0, 2.0], [3.2, 0, 32.4, 3.2, 1.1, 0.7, 1.2]], { steps: 9, sides: 12, kind: 0, w: () => w, col: (s, a, p) => mix(B, C.dark, 0.34 * smooth(32.4, 31.2, p[1])) });
  for (const s of [1, -1]) {
    k.ball([s * 1.1, 33.2, 2.55], [0.9, 0.85, 0.62], [26, 20, 22], w, { sides: 8, rows: 5, kind: FLAT, ink: false });
    k.ball([s * 1.1, 33.2, 2.95], [0.44, 0.44, 0.36], C.eye, w, { sides: 7, rows: 4, kind: GLOW, ink: false });
    k.ball([s * 1.85, 31.9, 2.0], [0.62, 0.45, 0.85], B, w, { sides: 6, rows: 4 });
  }
  k.ball([0, 32.1, 3.15], [0.36, 0.52, 0.3], [30, 22, 22], w, { sides: 6, rows: 4, kind: FLAT, ink: false });
  // teeth, and the jaw
  for (let i = 0; i < 5; i++) block(k, [(i - 2) * 0.5, 31.0, 2.7 - Math.abs(i - 2) * 0.16], [0.21, 0.42, 0.2], pale(B, 0.3), w, { b: 0.08, kind: 0, ink: false });
  k.rope([[-1.75, 31.6, 0.2, 0.42], [-1.6, 30.3, 1.3, 0.46], [0, 29.8, 2.6, 0.55], [1.6, 30.3, 1.3, 0.46], [1.75, 31.6, 0.2, 0.42]].map(([x, y, z, r]) => ({ c: [x, y, z], r: [r, r], col: mix(B, C.dark, 0.12), w: only(CHOP) })), { x: [0, 1, 0], sides: 5 });
  // what is left of its armour: a helmet, one shoulder, a rag at the hips
  if (C.iron) {
    const A = C.iron;
    // (up from the brow, down over the nape)
    const tip = (y, z) => [y + 0.22 * -z, z];
    k.loft([[34.6, 3.05, 0], [35.6, 3.0, 0], [37.0, 2.3, 0], [38.2, 1.2, 0.1], [39.2, 0.42, 0.2], [40.4, 0.3, 0.2]].map(([y, r, d], i) => ({ at: (a) => { const z = Math.cos(a) * r * 1.12 - 0.9 - d; return [Math.sin(a) * r, tip(y, z)[0], z]; }, col: i % 2 ? A : deep(A, 0.12), w })), { sides: 12, kind: METAL });
    k.loft([[34.9, 3.1], [34.3, 3.5], [32.6, 3.75], [31.0, 4.1]].map(([y, r], i) => ({ at: (a) => [Math.sin(a) * r, y, Math.cos(a) * r * 1.08 - 0.9], col: i % 2 ? deep(A, 0.24) : A, w })), { from: 0.95, to: TAU - 0.95, sides: 12, kind: METAL, shell: 0.22 });
    k.ball([0, 40.4, -0.9], [0.5, 0.5, 0.5], [190, 150, 76], w, { sides: 6, rows: 4, kind: METAL });
    k.rope([{ c: [0, 40.3, -1.0], r: [0.3, 0.3], col: C.rag, w }, { c: [0, 39.7, -2.4], r: [0.8, 0.7], col: C.rag, w, soft: 0.3 }, { c: [0, 37.4, -3.9], r: [1.1, 0.8], col: C.rag, w, soft: 0.6 }, { c: [0, 34.2, -5.0], r: [0.9, 0.6], col: deep(C.rag, 0.2), w, soft: 0.9 }, { c: [0, 32.4, -5.4], r: [0.2, 0.2], col: deep(C.rag, 0.3), w, soft: 1 }], { sides: 6, kind: HAIR });
    for (const [s, a, n] of [[1, ARM_L, 3], [-1, ARM_R, 1]]) for (let i = 0; i < n; i++) k.loft([[0, 0.2], [0.35, 0.9], [1, 1]].map(([t, q]) => ({ at: (b) => [s * (5.0 + i * 0.42 + Math.sin(b) * (1.9 + i * 0.12) * q), 29.4 - i * 1.25 - t * 1.7, Math.cos(b) * (2.3 + i * 0.1) * q - 0.2], col: i % 2 ? deep(A, 0.2) : A, w: only(a) })), { sides: 9, kind: METAL, shell: 0.2 });
  }
  if (C.rag) {
    const G = C.rag;
    const rag = (a0, a1, y1, n) => k.loft([[17.6, 0], [15.4, 0.3], [12.4, 0.7], [y1, 1]].map(([y, soft], i) => ({
      at: (a) => {
        const tear = i === 3 ? 1.9 * own(Math.round(a * 5) + n) : 0;
        const r = 1 + 0.07 * i + 0.05 * Math.cos(a * 9 + n);
        return [Math.sin(a) * 3.9 * r, y + tear, Math.cos(a) * 2.9 * r - 0.4];
      },
      col: (a) => mix(G, deep(G, 0.6), 0.4 * smooth(0.2, -1, Math.cos(a * 9 + n))), w: only(HIP_), soft,
    })), { from: a0, to: a1, sides: 9, shell: 0.2, out: 1, lining: deep(G, 0.5) });
    rag(-0.9, 0.9, 8.6, 1);
    rag(Math.PI - 0.9, Math.PI + 0.9, 7.4, 5);
    k.loft([[18.2, 1], [17.4, 1.05], [16.8, 1]].map(([y, q]) => ({ at: (a) => [Math.sin(a) * 3.85 * q, y, Math.cos(a) * 2.95 * q - 0.4], col: deep(G, 0.3), w: only(HIP_) })), { sides: 14 });
  }
  if (S.halberd) halberd(k, J[POLE], 42, { shaft: C.shaft, blade: C.blade, trim: C.rag }, { broken: true });
  return made(k, S, J, o, { build: 'bone', stiff: 0.15, fore: 0.08, pole: !!S.halberd, lies: 2.6 });
}

// ── armour with nobody in it (or somebody long drowned) ──

function armour(S) {
  const k = new Clay();
  const C = S.coat;
  const o = { hip: 15.6, waist: 17.6, neck: [28.0, 0], chin: [29.4, 1.2], arm: [[5.9, 26.0, 0], [6.9, 19.8, -0.3], [7.1, 14.0, 0.5]], leg: [[2.9, 15.0, 0], [3.2, 8.4, 0.6], [3.2, 2.1, -0.4], [3.3, 0.1, 1.2]], grip: 1.3 };
  const J = joints(o);
  const A = C.plate;
  const D = C.dark;
  const n = (i) => mix(A, D, 0.1 + 0.4 * own(i));
  // what fills it: water, or the dark
  const W = C.inner;
  const fill = C.wet ? { kind: GLOW, ink: false } : { kind: FLAT, ink: false };
  k.ball([0, 22.6, 0], [4.1, 5.6, 2.9], W, only(BREAST), { sides: 10, rows: 7, ...fill });
  k.ball([0, 15.8, 0], [3.7, 2.8, 2.7], W, only(HIP_), { sides: 10, rows: 5, ...fill });
  for (const [s, a, l] of [[1, ARM_L, LEG_L], [-1, ARM_R, LEG_R]]) {
    k.rope([{ c: [s * 5.6, 26.2, 0], r: [1.7, 1.7], col: W, w: only(a) }, { c: [s * 6.9, 19.8, -0.3], r: [1.35, 1.35], col: W, w: [[a, 0.5], [a + 1, 0.5]] }, { c: [s * 7.1, 14.4, 0.4], r: [1.1, 1.1], col: W, w: only(a + 1) }], { sides: 7, ...fill });
    k.rope([{ c: [s * 2.8, 15.4, 0], r: [2.0, 2.0], col: W, w: only(l) }, { c: [s * 3.2, 8.4, 0.5], r: [1.6, 1.6], col: W, w: [[l, 0.5], [l + 1, 0.5]] }, { c: [s * 3.2, 2.6, -0.3], r: [1.2, 1.2], col: W, w: only(l + 1) }], { sides: 7, ...fill });
  }
  // a hoop of plate round the body: rows [[y, across, through]…], open where it is torn
  const hoop = (rows, w, { from = 0, to = TAU, kind = METAL, col = A, sides = 14, z = 0, x = 0, tear = 0, soft = 0 } = {}) => k.loft(rows.map(([y, rx, rz], i) => ({ at: (a) => [x + Math.sin(a) * rx, y + (tear && i === rows.length - 1 ? tear * own(Math.round(a * 4) + y) : 0), z + Math.cos(a) * rz], col: typeof col === 'function' ? (a) => col(i, a) : col, w: only(w), soft: soft * (i / rows.length) })), { from, to, sides, kind, shell: 0.28, lining: deep(D, 0.5) });
  // the breast: scales sewn on, a mirror plate before the heart
  hoop([[27.4, 3.4, 2.4], [26.4, 4.9, 3.2], [23.4, 5.0, 3.7], [20.2, 4.3, 3.3], [18.0, 4.2, 3.2]], BREAST, { kind: SCALE, sides: 16 });
  k.ball([0, 24.0, 3.5], [1.9, 1.9, 0.62], C.trim, only(BREAST), { sides: 12, rows: 5, kind: METAL });
  k.ball([0, 24.0, 4.05], [0.8, 0.8, 0.34], D, only(BREAST), { sides: 8, rows: 4, kind: METAL });
  hoop([[19.0, 4.5, 3.5], [18.2, 4.75, 3.7], [17.4, 4.5, 3.5]], HIP_, { col: C.belt || D, kind: 0 });
  k.ball([0, 18.2, 3.7], [1.3, 1.0, 0.5], C.trim, only(HIP_), { sides: 8, rows: 5, kind: METAL });
  // the skirt: a panel to every side
  const panel = (m, half, low, i) => {
    for (let r = 0; r < 3; r++) hoop([[17.6 - r * 2.0, 4.6 + r * 0.36, 3.6 + r * 0.34], [16.4 - r * 2.0, 4.95 + r * 0.36, 3.95 + r * 0.34], [15.2 - r * 2.0 - (r === 2 ? low : 0), 5.0 + r * 0.38, 4.0 + r * 0.36]], HIP_, { from: m - half, to: m + half, sides: 6, col: (j) => (j === 2 ? deep(n(i + r), 0.24) : n(i + r)), kind: r % 2 ? METAL : SCALE, soft: r === 2 ? 0.3 : 0 });
  };
  panel(0, 0.42, 0.6, 1);
  panel(1.35, 0.72, 0, 5);
  panel(-1.35, 0.72, 0, 9);
  panel(Math.PI, 0.72, 0.4, 13);
  for (const [s, a, l] of [[1, ARM_L, LEG_L], [-1, ARM_R, LEG_R]]) {
    // the shoulder: three plates one over another; the arm; a gauntlet
    for (let i = 0; i < 3; i++) k.loft([[0, 0], [0.08, 0.5], [0.34, 0.92], [1, 1.06]].map(([t, q], j) => ({ at: (b) => [s * (5.7 + i * 0.5 + Math.sin(b) * (2.5 + i * 0.06) * q) + s * t * 0.4, 28.2 - i * 1.6 - t * 2.1, Math.cos(b) * (2.9 + i * 0.05) * q], col: j === 3 ? deep(n(20 + i + s), 0.25) : n(20 + i + s), w: only(a) })), { sides: 10, kind: METAL, shell: 0.24, lining: deep(D, 0.5) });
    k.loft([[19.0, 1.75], [18.4, 1.9], [15.6, 1.6], [14.8, 1.75]].map(([y, r], j) => ({ at: (b) => [s * lerp(6.95, 7.1, (19 - y) / 4) + Math.sin(b) * r, y, lerp(-0.2, 0.3, (19 - y) / 4) + Math.cos(b) * r], col: j % 3 ? n(30 + s) : D, w: only(a + 1) })), { sides: 9, kind: METAL });
    k.ball([s * 7.1, 12.9, 0.6], [1.35, 1.55, 1.5], n(34 + s), only(a + 2), { sides: 8, rows: 6, kind: METAL });
    for (let f = 0; f < 3; f++) k.ball([s * 6.7, 12.0, -0.2 + f * 0.85], [1.15, 0.62, 0.46], deep(n(36 + s), 0.2), only(a + 2), { sides: 6, rows: 4, kind: METAL });
    // greaves, boots
    k.loft([[8.9, 1.7], [8.2, 2.1], [5.6, 1.95], [2.8, 1.6]].map(([y, r], j) => ({ at: (b) => [s * 3.2 + Math.sin(b) * r, y, lerp(0.6, -0.2, (8.9 - y) / 6) + Math.cos(b) * r * 1.1], col: j ? n(40 + s) : D, w: only(l + 1) })), { sides: 9, kind: METAL });
    k.ball([s * 3.2, 8.7, 1.9], [1.2, 1.2, 0.7], C.trim, only(l + 1), { sides: 7, rows: 5, kind: METAL });
    k.loft([[-2.0, 0.6, 0.8, 1.4], [-1.4, 1.5, 1.5, 1.7], [0.6, 1.75, 1.7, 1.7], [2.6, 1.5, 1.0, 1.2], [3.9, 0.9, 0.6, 1.0], [4.4, 0.2, 0.2, 1.1]].map(([z, x, h, y]) => ({ at: (b) => [s * 3.2 + Math.sin(b) * x, Math.max(0.1, y + Math.cos(b) * h), z], col: D, w: only(l + 2) })), { sides: 8, kind: METAL });
  }
  // the helmet, and nothing under it but two lights
  const w = only(SKULL);
  k.ball([0, 30.8, 0.1], [2.5, 2.7, 2.5], C.wet ? mix(W, [20, 40, 50], 0.55) : [24, 22, 26], w, { sides: 10, rows: 6, kind: FLAT, ink: false });
  for (const s of [1, -1]) k.ball([s * 1.05, 31.0, 2.35], [0.62, 0.36, 0.34], C.eye, w, { sides: 7, rows: 4, kind: GLOW, ink: false });
  k.loft([[32.2, 3.05, 0], [33.4, 3.1, 0], [35.0, 2.5, 0], [36.4, 1.3, 0], [37.4, 0.45, 0], [38.6, 0.32, 0]].map(([y, r], j) => ({ at: (a) => { const z = Math.cos(a) * r * 1.1 - 0.3; return [Math.sin(a) * r, y + 0.14 * z * (j < 2 ? 1 : 0.4), z]; }, col: j % 2 ? A : deep(A, 0.14), w })), { sides: 12, kind: METAL });
  k.loft([[32.5, 3.1], [32.1, 3.7], [30.0, 3.8], [27.8, 4.5]].map(([y, r], j) => ({ at: (a) => [Math.sin(a) * r, y, Math.cos(a) * r * 1.05 - 0.3], col: j % 2 ? A : deep(A, 0.24), w })), { from: 0.86, to: TAU - 0.86, sides: 14, kind: METAL, shell: 0.24, lining: deep(D, 0.5) });
  if (S.plume) {
    k.ball([0, 38.6, -0.3], [0.5, 0.5, 0.5], C.trim, w, { sides: 6, rows: 4, kind: METAL });
    k.rope([{ c: [0, 38.4, -0.4], r: [0.35, 0.35], col: S.plume, w }, { c: [0, 38.0, -2.2], r: [0.9, 0.8], col: S.plume, w, soft: 0.3 }, { c: [0, 35.4, -4.0], r: [1.3, 0.9], col: S.plume, w, soft: 0.6 }, { c: [0, 31.6, -5.2], r: [1.0, 0.6], col: deep(S.plume, 0.2), w, soft: 0.9 }, { c: [0, 29.6, -5.6], r: [0.2, 0.2], col: deep(S.plume, 0.3), w, soft: 1 }], { sides: 6, kind: HAIR });
  } else {
    // a horn to each side, one broken short
    for (const [s, len] of [[1, 4.6], [-1, 2.2]]) spike(k, [s * 2.4, 34.2, 0.2], [s, 0.7, 0.1], len, 0.72, C.trim, w, { thick: 0.72, bend: [-s * 0.24, 0.62, 0], sides: 6, steps: 4, kind: METAL, blunt: len < 3 ? 0.5 : 0 });
  }
  // what the sea has left on it
  if (C.weed) {
    for (const [x, y, z, r, b] of [[3.6, 26.8, 2.4, 0.62, BREAST], [2.8, 27.4, 2.2, 0.42, BREAST], [-3.9, 21.2, 2.4, 0.55, BREAST], [-1.6, 35.4, 2.0, 0.5, SKULL], [6.8, 28.0, 1.6, 0.5, ARM_L], [-3.6, 8.0, 2.2, 0.5, LEG_R + 1], [4.4, 13.6, 2.6, 0.55, HIP_]]) {
      k.loft([[0, 1], [0.9, 0.62], [0.95, 0.32], [0.6, 0.28]].map(([h, q], j) => ({ at: (a) => [x + Math.sin(a) * r * q, y + Math.cos(a) * r * q * 0.6 + h * r * 0.5, z + h * r + Math.cos(a) * r * q * 0.3], col: j === 3 ? DARK : [206, 200, 184], w: only(b) })), { sides: 6, ink: false });
    }
    for (const [x, y, z, len, b, col] of [[-4.6, 27.6, 1.6, 9, BREAST, C.weed], [2.2, 18.6, 3.9, 8, HIP_, C.weed], [-6.2, 27.4, -1.6, 10, ARM_R, deep(C.weed, 0.2)], [1.6, 32.4, -3.2, 7, SKULL, C.weed]]) {
      k.rope([0, 0.3, 0.65, 1].map((t) => ({ c: [x + 0.5 * Math.sin(t * 5 + x), y - len * t, z + 0.4 * Math.sin(t * 6)], r: [lerp(0.75, 0.2, t), 0.16], col: mix(col, deep(col, 0.4), t), w: only(b), soft: 0.25 + 0.75 * t })), { sides: 4 });
    }
  }
  if (C.cloak) {
    // a cloak, in rags
    k.loft([[27.6, 4.2, 0], [24, 5.2, 0.2], [18, 6.0, 0.45], [11, 6.8, 0.75], [5.0, 7.2, 1]].map(([y, r, soft], j) => ({ at: (a) => { const v = 1 + 0.06 * Math.cos(a * 11) * smooth(27, 14, y); return [Math.sin(a) * r * v, y + (j === 4 ? 4.4 * own(Math.round(a * 6)) : 0), Math.cos(a) * r * 0.72 * v - 0.6 - (27.6 - y) * 0.06]; }, col: (a) => mix(C.cloak, deep(C.cloak, 0.6), 0.5 * smooth(0.3, -1, Math.cos(a * 11))), w: j < 2 ? only(BREAST) : [[BREAST, 1 - j * 0.12], [HIP_, j * 0.12]], soft })), { from: 1.75, to: TAU - 1.75, sides: 18, shell: 0.2, lining: deep(C.cloak, 0.6) });
  }
  if (S.halberd) halberd(k, J[POLE], 42, { shaft: C.shaft, blade: C.blade, trim: C.weed || C.trim }, { broken: !!S.brokenBlade });
  const F = { build: 'stone', stiff: 0.35, fore: 0.06, pole: !!S.halberd, lies: 3.4 };
  if (S.breaks) Object.assign(F, { breaks: true, heap: heapOf(k, MOST, { spread: 0.8, seed: 3 }) });
  return made(k, S, J, o, F);
}

// ── wood ──

function tree(S) {
  const k = new Clay();
  const C = S.coat;
  const T = S.tall || 1; // how much longer in the trunk
  const o = { hip: 8.6, waist: 13.5, neck: [19 * T, 0], chin: [21.4 * T, 2.6], arm: [[3.6, 21.6 * T, 0], [4.8, 14.6 * T, 0.4], [5.2, 8.6 * T, 0.8]], leg: [[2.7, 8.4, 0], [4.6, 4.4, 1.6], [5.6, 0.6, 0.6], [5.8, 0.1, 1.2]] };
  const J = joints(o);
  const B = C.bark;
  const at = (y) => (y < 11 ? only(HIP_) : y < 14 ? [[HIP_, 1 - smooth(11, 14, y)], [BREAST, smooth(11, 14, y)]] : y < 17.5 * T ? only(BREAST) : [[BREAST, 1 - smooth(17.5 * T, 20.5 * T, y)], [SKULL, smooth(17.5 * T, 20.5 * T, y)]]);
  // the trunk: knotted, a little bent, torn off at the top
  const bent = (y) => [0.7 * Math.sin(y * 0.16), 0.5 * Math.sin(y * 0.12 + 1)];
  const rows = [[5.6, 1.4], [6.6, 3.9], [8.6, 4.6], [11, 4.1], [14.5 * lerp(1, T, 0.5), 3.7], [18 * T, 4.0], [21.6 * T, 4.4], [25 * T, 4.1], [27.6 * T, 3.7]];
  const wave = (a, y) => 1 + 0.08 * Math.sin(a * 3 + y * 0.12) + 0.05 * Math.sin(a * 5 - y * 0.2) + 0.03 * Math.sin(a * 9);
  k.loft([
    ...rows.map(([y, r]) => ({ at: (a) => [bent(y)[0] + Math.sin(a) * r * wave(a, y), y, bent(y)[1] + Math.cos(a) * r * wave(a, y) * 0.94], col: mix(B, C.deep, 0.24 * smooth(14, 6, y)), w: at(y) })),
    // (the torn rim, and down into the hollow of it)
    { at: (a) => { const y = 29.4 * T + 2.4 * Math.max(0, Math.sin(a * 2.5 + 0.6)) + 1.3 * Math.sin(a * 6); return [bent(y)[0] + Math.sin(a) * 3.5 * wave(a, y), y, bent(y)[1] + Math.cos(a) * 3.4 * wave(a, y)]; }, col: C.wood, w: only(SKULL) },
    { at: (a) => { const y = 28.4 * T + 1.4 * Math.max(0, Math.sin(a * 2.5 + 0.6)); return [bent(y)[0] + Math.sin(a) * 2.5, y, bent(y)[1] + Math.cos(a) * 2.5]; }, col: C.wood, w: only(SKULL) },
    { at: (a) => [bent(28)[0] + Math.sin(a) * 1.4, 26.8 * T, bent(28)[1] + Math.cos(a) * 1.4], col: C.deep, w: only(SKULL) },
    { at: () => [bent(28)[0], 26.6 * T, bent(28)[1]], col: C.deep, w: only(SKULL) },
  ], { sides: 18, kind: BARK });
  // a face in the bark: a brow over two lights, a hollow for a mouth
  const w = only(SKULL);
  const [fx, fz] = bent(22 * T);
  for (const s of [1, -1]) {
    k.ball([fx + s * 1.75, 24.3 * T, fz + 3.6], [1.2, 0.85, 0.7], [20, 16, 14], w, { sides: 8, rows: 5, kind: FLAT, ink: false });
    k.ball([fx + s * 1.7, 24.25 * T, fz + 4.1], [0.72, 0.5, 0.4], C.eye, w, { sides: 7, rows: 4, kind: GLOW, ink: false });
    k.rope([{ c: [fx + s * 0.5, 24.7 * T, fz + 4.5], r: [0.5, 0.5], col: B, w }, { c: [fx + s * 1.8, 25.6 * T, fz + 4.3], r: [0.72, 0.6], col: B, w }, { c: [fx + s * 3.2, 25.9 * T, fz + 3.2], r: [0.4, 0.4], col: B, w }], { x: [0, 1, 0], sides: 6, kind: BARK });
  }
  k.ball([fx, 20.6 * T, fz + 3.5], [1.75, 2.1, 0.95], [24, 17, 14], w, { sides: 10, rows: 6, kind: FLAT, ink: false });
  k.rope([[-2.0, 21.2, 3.6], [-1.2, 22.8, 4.1], [0.2, 23.2, 4.3], [1.4, 22.6, 4.1], [2.1, 21, 3.6]].map(([x, y, z]) => ({ c: [fx + x, y * T, fz + z], r: [0.42, 0.42], col: B, w })), { x: [0, 0, 1], sides: 5, kind: BARK });
  // (splinters for teeth)
  for (const [x, y, d] of [[-0.9, 22.2, -1], [0.3, 22.5, -1], [1.0, 22.0, -1], [-0.3, 18.9, 1], [0.8, 19.2, 1]]) spike(k, [fx + x, y * T, fz + 4.1], [0, d, 0.1], 1.1, 0.26, C.wood, w, { thick: 0.24, steps: 1, sides: 4, kind: 0, ink: false });
  /** A branch: along pts, thinner and thinner, twigs and leaves at its end. */
  const leaf = (c, r, wt, n) => {
    if (!C.leaf) return;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + c[0];
      const d = norm([Math.sin(a), 0.5 + 0.5 * own(i + c[1]), Math.cos(a)]);
      const col = mix(C.leaf, i % 2 ? deep(C.leaf, 0.35) : pale(C.leaf, 0.2), own(i * 3 + c[2]));
      k.rope([{ c: add(c, d, r * 0.2), r: [0.14, 0.1], col, w: wt, soft: 0.3 }, { c: add(c, d, r * 0.75), r: [r * 0.36, 0.14], col, w: wt, soft: 0.6 }, { c: add(add(c, d, r * 1.45), [0, -0.3, 0], r), r: [0.06, 0.05], col: pale(col, 0.15), w: wt, soft: 1 }], { x: norm(cross(d, [0, 1, 0.1])), sides: 4 });
    }
  };
  for (const [s, a] of [[1, ARM_L], [-1, ARM_R]]) {
    const [p0, p1, p2] = [J[a].slice(0, 3), J[a + 1].slice(0, 3), J[a + 2].slice(0, 3)];
    k.rope([{ c: add(p0, [-s * 1.2, 0.4, 0]), r: [2.0, 2.0], col: B, w: only(a) }, { c: mix(p0, p1, 0.35), r: [1.6, 1.55], col: B, w: only(a) }, { c: add(p1, [s * 0.3, 0, -0.4]), r: [1.5, 1.45], col: B, w: [[a, 0.5], [a + 1, 0.5]] }, { c: mix(p1, p2, 0.6), r: [1.1, 1.1], col: B, w: only(a + 1) }, { c: p2, r: [1.15, 1.1], col: B, w: [[a + 1, 0.5], [a + 2, 0.5]] }, { c: add(p2, [0, -1.2, 0.2]), r: [0.95, 0.9], col: B, w: only(a + 2) }], { sides: 8, kind: BARK });
    // fingers: long, crooked, sharp
    for (let f = 0; f < 4; f++) {
      const u = (f - 1.5) * 0.62;
      const q = add(p2, [u * 0.9, -1.4, 0.2]);
      k.rope([{ c: q, r: [0.46, 0.46], col: B, w: only(a + 2) }, { c: add(q, [u * 1.1, -2.2, 0.5]), r: [0.36, 0.36], col: B, w: only(a + 2) }, { c: add(q, [u * 1.3 + 0.2, -4.0 + Math.abs(u) * 0.6, 1.7]), r: [0.08, 0.08], col: C.deep, w: only(a + 2) }], { sides: 5, kind: BARK });
    }
    // a twig off the elbow
    spike(k, add(p1, [s * 0.6, 0.6, -0.8]), [s * 0.9, 0.5, -0.8], 3.6, 0.5, B, only(a), { thick: 0.5, bend: [0, 0.6, 0], sides: 5, steps: 3, kind: BARK });
    leaf(add(p1, [s * 3.4, 3.0, -3.4]), 2.4, only(a), 5);
    leaf(add(mix(p0, p1, 0.2), [s * 0.8, 1.4, 0]), 2.2, only(a), C.lush ? 5 : 3);
    leaf(add(p2, [s * 0.4, 0.8, -0.6]), 1.9, only(a + 1), C.lush ? 5 : 3);
  }
  // legs of root, splitting where they meet the ground
  for (const [s, l] of [[1, LEG_L], [-1, LEG_R]]) {
    k.rope([{ c: [s * 2.0, 9.2, 0], r: [2.5, 2.5], col: B, w: only(l) }, { c: [s * 3.8, 6.4, 1.0], r: [2.1, 2.1], col: B, w: only(l) }, { c: [s * 4.7, 4.2, 1.5], r: [1.9, 1.9], col: B, w: [[l, 0.5], [l + 1, 0.5]] }, { c: [s * 5.3, 2.0, 1.0], r: [1.8, 1.8], col: B, w: only(l + 1) }, { c: [s * 5.6, 0.7, 0.8], r: [1.9, 1.5], col: C.deep, w: only(l + 2) }], { sides: 9, kind: BARK });
    for (const [dx, dz, len] of [[0.9, 0.7, 5.0], [0.15, 1, 5.6], [1, -0.4, 4.4], [-0.5, -0.9, 3.4]]) {
      const d = norm([s * dx, 0, dz]);
      const c = [s * 5.5, 0.9, 0.8];
      k.rope([{ c, r: [1.1, 1.0], col: B, w: only(l + 2) }, { c: add(add(c, d, len * 0.5), [0, -0.1, 0]), r: [0.75, 0.7], col: B, w: only(l + 2) }, { c: add(add(c, d, len), [0, -0.8, 0]), r: [0.16, 0.14], col: C.deep, w: only(l + 2) }], { sides: 6, kind: BARK });
    }
  }
  // roots that hang and trail
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + 2.2;
    const d = [Math.sin(a), 0, Math.cos(a)];
    k.rope([{ c: add([0, 7.6, 0], d, 2.6), r: [1.1, 1.1], col: B, w: only(HIP_) }, { c: add([0, 5.0, 0], d, 4.2), r: [0.7, 0.7], col: B, w: only(HIP_), soft: 0.1 }, { c: add([0, 2.4, 0], d, 4.4 + own(i)), r: [0.42, 0.42], col: C.deep, w: only(HIP_), soft: 0.25 }, { c: add([0, 1.0, 0], d, 5.8), r: [0.1, 0.1], col: C.deep, w: only(HIP_), soft: 0.4 }], { sides: 6, kind: BARK });
  }
  // the crown: boughs from the torn top
  const boughs = S.crown || [[0.6, 1, -0.2, 6.5], [-0.8, 0.9, 0.1, 5.4], [-0.1, 0.9, -0.9, 6.0]];
  boughs.forEach(([x, y, z, len], i) => {
    const d = norm([x, y, z]);
    const c = add([bent(28)[0], 27.6 * T, bent(28)[1]], d, 2.4);
    const side = norm(cross(d, [0.2, 0.3, 1]));
    const e = add(add(c, d, len), side, 0.9);
    k.rope([{ c, r: [0.95, 0.95], col: B, w }, { c: add(add(c, d, len * 0.5), side, -0.6), r: [0.68, 0.68], col: B, w }, { c: e, r: [0.16, 0.16], col: C.deep, w, soft: 0.1 }], { sides: 6, kind: BARK });
    spike(k, add(add(c, d, len * 0.5), side, -0.6), norm(add(d, side, -1.2)), len * 0.5, 0.4, B, w, { thick: 0.4, sides: 5, steps: 2, kind: BARK });
    leaf(e, C.lush ? 3.2 : 2.5, w, C.lush ? 7 : 4);
    leaf(add(add(c, d, len * 0.6), side, -len * 0.34), C.lush ? 3.0 : 2.1, w, C.lush ? 6 : 3);
  });
  if (C.lush) for (let i = 0; i < 9; i++) leaf([bent(28)[0] + Math.sin(i * 0.7) * 3.6, 28.2 * T + own(i) * 2, bent(28)[1] + Math.cos(i * 0.7) * 3.4 - 0.6], 3.0, w, 3);
  // moss, and shelves of fungus
  if (C.fungus) for (const [a, y, r] of [[2.2, 16, 1.7], [2.6, 13.6, 1.3], [-1.9, 19, 1.5]]) k.loft([[0, 0.0], [0, 1], [0.5, 0.9], [0.8, 0]].map(([h, q]) => ({ at: (b) => [Math.sin(a) * 3.6 + Math.sin(b) * r * q, y * T + h, Math.cos(a) * 3.6 + Math.cos(b) * r * q], col: h > 0.4 ? C.fungus : deep(C.fungus, 0.3), w: only(y > 18 ? SKULL : BREAST) })), { sides: 9 });
  return made(k, S, J, o, { build: 'wood', stiff: 0.3, fore: 0.3, wide: 0.95, long: true, leg: 9, lies: 5, pace: [22, 44] });
}

// ── rags and dried flesh ──

/** Bands of cloth wound about something: at(a, t) → a point on it, t 0…1 along it. */
function wound(k, at, turns, col, w, { width = 0.5, from = 0, steps = 10, loose = 0 } = {}) {
  const n = Math.round(turns * steps);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push({ c: at(from + t * turns * TAU, t), r: [width, 0.12], col: mix(col, deep(col, 0.3), 0.4 * own(i)), w: typeof w === 'function' ? w(t) : w, soft: loose * t });
  }
  k.rope(pts, { x: [0, 1, 0], sides: 4 });
}

function mummy(S) {
  const k = new Clay();
  const C = S.coat;
  const o = { hip: 15.0, waist: 17.2, neck: [27.4, 0.3], chin: [28.8, 1.4], arm: [[4.6, 25.8, 0], [5.2, 19.8, -0.2], [5.4, 14.0, 0.4]], leg: [[2.2, 14.6, 0], [2.5, 7.8, 0.5], [2.5, 1.8, -0.5], [2.6, 0.1, 1.1]] };
  const J = joints(o);
  const K = C.skin;
  const G = C.band;
  // dried hard on the bone
  const T = (a, y) => {
    const f = (x) => smooth(16, 24, x);
    const rx = lerp(2.9, 4.1, f(y)) * (y > 25.4 ? lerp(1, 0.4, smooth(25.4, 28, y)) : 1);
    return [Math.sin(a) * rx, y, Math.cos(a) * rx * 0.72 - 0.2];
  };
  k.loft([13.4, 15.2, 17, 19, 21.4, 24, 25.8, 27.2, 28.2].map((y) => ({ at: (a) => T(a, y), col: (a) => mix(K, deep(K, 0.5), 0.5 * Math.abs(Math.sin(y * 2.4)) * smooth(0, 0.8, Math.abs(Math.sin(a)))), w: y < 17 ? only(HIP_) : [[HIP_, 1 - smooth(16.5, 19, y)], [BREAST, smooth(16.5, 19, y)]] })), { sides: 12, kind: 0 });
  wound(k, (a, t) => { const [x, y, z] = T(a, lerp(16, 27, t) + 0.9 * Math.sin(a)); return [x * 1.07, y, z * 1.1]; }, 4.2, G, (t) => (t < 0.2 ? only(HIP_) : only(BREAST)), { width: 0.62 });
  wound(k, (a, t) => { const [x, y, z] = T(-a, lerp(25, 18, t) + 1.6 * Math.cos(a)); return [x * 1.1, y, z * 1.14]; }, 2.1, deep(G, 0.12), only(BREAST), { width: 0.55, from: 1 });
  for (const [s, a, l] of [[1, ARM_L, LEG_L], [-1, ARM_R, LEG_R]]) {
    k.rope([{ c: [s * 4.0, 26.0, 0], r: [1.4, 1.4], col: K, w: only(a) }, { c: [s * 4.8, 23.6, 0], r: [1.05, 1.1], col: K, w: only(a) }, { c: [s * 5.2, 19.8, -0.2], r: [0.98, 0.98], col: K, w: [[a, 0.5], [a + 1, 0.5]] }, { c: [s * 5.3, 16.6, 0.1], r: [0.92, 0.98], col: K, w: only(a + 1) }, { c: [s * 5.4, 13.8, 0.4], r: [0.66, 0.66], col: K, w: only(a + 1) }], { sides: 7 });
    wound(k, (b, t) => [s * lerp(4.9, 5.4, t) + Math.sin(b) * 1.15, lerp(24, 14.6, t), lerp(0, 0.35, t) + Math.cos(b) * 1.2], 5, G, (t) => (t < 0.45 ? only(a) : only(a + 1)), { width: 0.5, steps: 7 });
    // a hand like a claw; an end of the band hanging from it
    k.ball([s * 5.4, 12.8, 0.5], [0.95, 1.1, 0.62], K, only(a + 2), { sides: 7, rows: 5 });
    for (let f = 0; f < 4; f++) spike(k, [s * 5.4 + (f - 1.5) * 0.5, 12.0, 0.6], [(f - 1.5) * 0.12, -1, 0.1], 2.5, 0.3, K, only(a + 2), { thick: 0.3, steps: 3, sides: 4, kind: 0, bend: [0, 0, 0.9], tip: [44, 34, 28] });
    k.rope([[0, 0.5], [2.4, 0.55], [5.2, 0.4], [7.0, 0.1]].map(([d, r], i) => ({ c: [s * 5.6 + s * 0.3 * i, 14.6, -0.6 - d], r: [r, 0.1], col: i % 2 ? G : deep(G, 0.2), w: only(a + 1), soft: 0.3 + 0.22 * i })), { x: [1, 0, 0], sides: 4 });
    // legs
    k.rope([{ c: [s * 2.0, 15.0, 0], r: [1.7, 1.7], col: K, w: only(l) }, { c: [s * 2.4, 11, 0.3], r: [1.4, 1.45], col: K, w: only(l) }, { c: [s * 2.5, 7.8, 0.5], r: [1.12, 1.15], col: K, w: [[l, 0.5], [l + 1, 0.5]] }, { c: [s * 2.5, 2.0, -0.4], r: [0.78, 0.78], col: K, w: only(l + 1) }], { sides: 7 });
    wound(k, (b, t) => [s * 2.5 + Math.sin(b) * lerp(1.45, 1.0, t), lerp(9.4, 2.4, t), lerp(0.45, -0.3, t) + Math.cos(b) * lerp(1.5, 1.02, t)], 4, G, (t) => (t < 0.25 ? [[l, 0.5], [l + 1, 0.5]] : only(l + 1)), { width: 0.52, steps: 7 });
    k.rope([{ c: [s * 2.5, 1.0, -1.5], r: [0.75, 0.75], col: K, w: only(l + 2) }, { c: [s * 2.55, 1.0, 0.6], r: [1.0, 0.72], col: G, w: only(l + 2) }, { c: [s * 2.65, 0.6, 2.8], r: [1.05, 0.46], col: K, w: only(l + 2) }, { c: [s * 2.7, 0.4, 3.6], r: [0.8, 0.3], col: K, w: only(l + 2) }], { sides: 7 });
  }
  // what is left of a monk's robe: over one shoulder, in tatters below
  const R = C.robe;
  k.loft([[17.8, 1.12, 0], [15.4, 1.35, 0.15], [11.4, 1.62, 0.4], [6.2, 1.9, 0.8]].map(([y, q, soft], j) => ({ at: (a) => { const v = q * (1 + 0.09 * Math.cos(a * 8)); return [Math.sin(a) * 3.05 * v, y + (j === 3 ? 4.6 * own(Math.round(a * 5)) : 0), Math.cos(a) * 2.5 * v - 0.2]; }, col: (a) => mix(R, deep(R, 0.6), 0.5 * smooth(0.3, -1, Math.cos(a * 8))), w: only(HIP_), soft })), { sides: 24, shell: 0.2, lining: deep(R, 0.6) });
  k.rope([[-4.4, 26.6, -1.2], [-3.9, 27.4, 1.2], [-1.6, 24.6, 3.0], [1.4, 21.0, 3.1], [3.6, 18.4, 1.6], [3.9, 18.2, -1.2]].map(([x, y, z], i) => ({ c: [x, y, z], r: [1.7, 0.3], col: i % 2 ? R : deep(R, 0.2), w: only(BREAST) })), { x: [0.4, 0.8, 0], sides: 6 });
  // the head: bald, the skin drawn tight, two embers in the sockets
  const w = only(SKULL);
  tube(k, [[-2.9, 0, 31.4, -2.9, 0.5, 0.5, 0.5], [-2.2, 0, 31.6, -2.2, 1.9, 1.8, 1.8], [-0.4, 0, 31.8, -0.4, 2.45, 2.25, 2.5], [1.2, 0, 31.6, 1.2, 2.2, 2.0, 2.6], [2.3, 0, 31.2, 2.3, 1.6, 1.4, 2.2], [2.8, 0, 30.7, 2.8, 0.9, 0.7, 1.2]], { steps: 8, sides: 12, kind: 0, w: () => w, col: (s, a, p) => mix(K, deep(K, 0.5), 0.5 * smooth(31, 29.4, p[1])) });
  for (const s of [1, -1]) {
    k.ball([s * 0.98, 31.3, 2.05], [0.82, 0.66, 0.6], [26, 18, 16], w, { sides: 8, rows: 5, kind: FLAT, ink: false });
    k.ball([s * 0.98, 31.3, 2.5], [0.4, 0.36, 0.3], C.eye, w, { sides: 7, rows: 4, kind: GLOW, ink: false });
    k.ball([s * 1.7, 30.1, 1.5], [0.6, 0.5, 0.9], K, w, { sides: 6, rows: 4 });
  }
  k.ball([0, 30.2, 2.7], [0.36, 0.62, 0.36], deep(K, 0.24), w, { sides: 6, rows: 4 });
  k.ball([0, 28.9, 1.5], [1.4, 0.95, 1.35], K, only(CHOP), { sides: 9, rows: 5 });
  k.ball([0, 29.3, 2.5], [0.95, 0.42, 0.4], [30, 18, 16], w, { sides: 8, rows: 4, kind: FLAT, ink: false });
  wound(k, (a, t) => [Math.sin(a) * 2.5, 33.0 - t * 1.0 + 0.4 * Math.sin(a), Math.cos(a) * 2.6 - 0.4], 1.6, G, w, { width: 0.5 });
  k.rope([[0, 0.45], [2.2, 0.5], [4.6, 0.1]].map(([d, r], i) => ({ c: [1.0 + 0.4 * i, 32.0 - d, -2.9 - 0.5 * i], r: [r, 0.1], col: G, w, soft: 0.3 + 0.3 * i })), { sides: 4 });
  void J;
  return made(k, S, J, o, { build: 'cloth', stiff: 0.45, fore: 0.1, reaches: 0.86, lies: 2.8 });
}

/** 枯禪: a monk who sat until he dried, and sits yet, seven up in the air: his robe, his beads, a ring of light behind him. */
function monk(S) {
  const k = new Clay();
  const C = S.coat;
  const o = { hip: 7.4, waist: 9.4, neck: [21.0, 0.3], chin: [22.4, 1.4], arm: [[4.7, 19.2, 0], [5.4, 13.4, -0.2], [5.4, 8.0, 0.6]] };
  const J = joints(o);
  const K = C.skin;
  const R = C.robe;
  const gold = C.gold;
  // the lap: legs folded under the robe, the soles up
  const N = 12;
  const knee = (a) => Math.exp(-(((Math.abs(a > Math.PI ? a - TAU : a) - 1.15) / 0.5) ** 2));
  k.loft([[0, 0.3], [0, 0.92], [0.8, 1], [2.4, 0.98], [3.8, 0.84], [5.0, 0.58], [6.4, 0.42], [8.6, 0.36], [10.4, 0.35]].map(([h, q], j) => ({
    at: (a) => {
      const r = q * (1 + 0.04 * Math.cos(N * a) * smooth(7, 1, h) + 0.16 * knee(a) * smooth(8, 3, h));
      return [Math.sin(a) * 10.2 * r, 0.6 + h + knee(a) * 2.0 * smooth(0.4, 3, h) * smooth(8, 4, h), Math.cos(a) * 7.0 * r + (Math.cos(a) > 0 ? 1.2 * smooth(7, 1, h) : 0)];
    },
    col: (a) => mix(j < 3 ? mix(R, gold, 0.5) : R, deep(R, 0.6), 0.45 * smooth(0.3, -1, Math.cos(N * a + 0.4)) * smooth(8, 2, h)), w: only(HIP_),
  })), { sides: 32 });
  // its patches: gold thread down and across
  for (const a of [-2.4, -1.7, -0.95, 0.9, 1.65, 2.4]) k.rope([[1.2, 1.01], [2.4, 1.0], [3.8, 0.86], [5.0, 0.6], [6.4, 0.44]].map(([h, q]) => { const r = q * (1 + 0.16 * knee(a) * smooth(8, 3, h)); return { c: [Math.sin(a) * 10.3 * r, 0.8 + h + knee(a) * 2.0 * smooth(0.4, 3, h) * smooth(8, 4, h), Math.cos(a) * 7.1 * r + (Math.cos(a) > 0 ? 1.2 * smooth(7, 1, h) : 0)], r: [0.2, 0.16], col: gold, w: only(HIP_) }; }), { x: [Math.cos(a), 0, -Math.sin(a)], sides: 4, ink: false });
  // the trunk, one shoulder bare
  const T = (a, y, up = 0) => {
    const q = lerp(3.6, 4.6, smooth(9, 17.5, y)) * (y > 19 ? lerp(1, 0.38, smooth(19, 21.6, y)) : 1) + up;
    return [Math.sin(a) * q, y, Math.cos(a) * q * 0.72 - 0.2];
  };
  k.loft([8, 11, 14, 17, 19.2, 20.6, 21.6].map((y) => ({ at: (a) => T(a, y), col: (a) => mix(K, deep(K, 0.5), 0.5 * smooth(0.2, 1, Math.abs(Math.sin(y * 2.2))) * smooth(0.2, 0.8, Math.abs(Math.sin(a)))), w: y < 10 ? only(HIP_) : only(BREAST) })), { sides: 12, kind: 0 });
  // (the robe goes over his left shoulder and under his right)
  k.loft([0, 1, 2, 3, 4].map((j) => ({
    at: (a) => {
      const left = Math.sin(a); // + his left
      const top = lerp(14.4, 20.4, smooth(-0.8, 0.9, left));
      const y = lerp(8.4, top, j / 4);
      const [x, , z] = T(a, y, 0.6 + 0.1 * Math.cos(a * 9 + j));
      return [x, y, z];
    },
    col: j === 4 ? gold : (a) => mix(R, deep(R, 0.6), 0.4 * smooth(0.3, -1, Math.cos(a * 9))), w: j ? only(BREAST) : only(HIP_),
  })), { sides: 24, shell: 0.25, lining: deep(R, 0.6) });
  // arms: thin, one in the sleeve
  for (const [s, a] of [[1, ARM_L], [-1, ARM_R]]) {
    const sleeve = s > 0;
    k.rope([{ c: [s * 4.0, 19.4, 0], r: [sleeve ? 1.9 : 1.35, sleeve ? 1.9 : 1.35], col: sleeve ? R : K, w: only(a) }, { c: [s * 4.9, 16.6, 0], r: [sleeve ? 1.8 : 1.0, sleeve ? 1.8 : 1.05], col: sleeve ? R : K, w: only(a) }, { c: [s * 5.4, 13.4, -0.2], r: [sleeve ? 1.9 : 0.95, sleeve ? 1.8 : 0.95], col: sleeve ? R : K, w: [[a, 0.5], [a + 1, 0.5]] }, { c: [s * 5.4, 10.6, 0.2], r: [sleeve ? 2.1 : 0.9, sleeve ? 1.9 : 0.9], col: sleeve ? deep(R, 0.12) : K, w: only(a + 1), soft: sleeve ? 0.2 : 0 }, { c: [s * 5.4, sleeve ? 9.6 : 8, 0.5], r: [sleeve ? 1.9 : 0.62, sleeve ? 1.7 : 0.62], col: sleeve ? gold : K, w: only(a + 1), soft: sleeve ? 0.3 : 0 }], { sides: 8 });
    k.rope([{ c: [s * 5.4, 8.2, 0.6], r: [0.5, 0.85], col: K, w: only(a + 2) }, { c: [s * 5.3, 6.8, 0.7], r: [0.42, 1.0], col: K, w: only(a + 2) }, { c: [s * 5.2, 4.6, 0.8], r: [0.36, 0.8], col: K, w: only(a + 2) }, { c: [s * 5.2, 3.6, 0.8], r: [0.16, 0.3], col: deep(K, 0.2), w: only(a + 2) }], { sides: 6 });
  }
  // beads
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    const front = smooth(-0.2, 1, Math.cos(a));
    k.ball([Math.sin(a) * lerp(2.6, 3.0, front), 20.8 - 6.2 * front ** 1.4, lerp(-2.0, 3.8, (Math.cos(a) + 1) / 2)], [0.78, 0.78, 0.78], i % 9 ? C.bead : gold, only(BREAST), { sides: 7, rows: 5 });
  }
  // the head
  const w = only(SKULL);
  tube(k, [[-3.0, 0, 25.2, -3.0, 0.5, 0.5, 0.5], [-2.3, 0, 25.4, -2.3, 2.0, 1.9, 1.8], [-0.4, 0, 25.7, -0.4, 2.55, 2.5, 2.5], [1.2, 0, 25.4, 1.2, 2.3, 2.2, 2.6], [2.3, 0, 25.0, 2.3, 1.7, 1.6, 2.3], [2.8, 0, 24.5, 2.8, 0.9, 0.7, 1.3]], { steps: 8, sides: 12, kind: 0, w: () => w, col: (s, a, p) => mix(K, deep(K, 0.5), 0.5 * smooth(24.8, 23.2, p[1])) });
  for (const s of [1, -1]) {
    k.ball([s * 1.0, 25.1, 2.1], [0.85, 0.6, 0.55], [30, 22, 18], w, { sides: 8, rows: 5, kind: FLAT, ink: false });
    k.ball([s * 1.0, 24.95, 2.5], [0.62, 0.2, 0.26], C.eye, w, { sides: 8, rows: 4, kind: GLOW, ink: false });
    k.ball([s * 2.6, 24.6, 0.0], [0.4, 1.2, 0.7], K, w, { sides: 6, rows: 5 });
    k.ball([s * 1.7, 23.9, 1.6], [0.6, 0.5, 0.9], K, w, { sides: 6, rows: 4 });
  }
  k.ball([0, 24.1, 2.8], [0.4, 0.7, 0.4], deep(K, 0.15), w, { sides: 6, rows: 4 });
  k.ball([0, 22.7, 1.6], [1.45, 0.9, 1.35], K, only(CHOP), { sides: 9, rows: 5 });
  for (const [x, y] of [[-0.7, 27.4], [0.7, 27.4], [0, 27.9]]) k.ball([x, y, 1.2], [0.22, 0.22, 0.22], [60, 44, 36], w, { sides: 5, rows: 3, kind: FLAT, ink: false });
  // the ring behind him
  const n = 28;
  k.rope(Array.from({ length: n + 1 }, (_, i) => ({ c: [Math.sin((i / n) * TAU) * 7.2, 25.2 + Math.cos((i / n) * TAU) * 7.2, -4.4], r: [0.42, 0.42], col: C.ring, w: only(BREAST), kind: GLOW })), { x: [0, 0, 1], sides: 5, tipA: false, tipB: false, kind: GLOW, ink: false });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; spike(k, [Math.sin(a) * 7.4, 25.2 + Math.cos(a) * 7.4, -4.4], [Math.sin(a), Math.cos(a), 0], i % 3 ? 1.6 : 2.8, 0.34, C.ring, only(BREAST), { thick: 0.2, steps: 1, sides: 4, kind: GLOW, ink: false }); }
  return made(k, S, J, o, { build: 'cloth', stiff: 0.5, fore: 0.1, prays: true, floats: 7, leg: 13, lies: 2 });
}

// ── spirits: a robe with somebody's outline in it, and nothing below ──

function shade(S) {
  const k = new Clay();
  const C = S.coat;
  const o = { hip: 14.6, waist: 16.6, neck: [26.4, 0.3], chin: [27.8, 1.2], arm: [[3.9, 24.8, 0], [4.7, 19.0, -0.2], [4.9, 13.4, 0.4]] };
  const J = joints(o);
  const tail = [LEG_L, LEG_L + 1, LEG_L + 2, LEG_R];
  const ys = [12.6, 9.2, 6.0, 3.2];
  tail.forEach((b, i) => (J[b] = [0, ys[i], 0, i ? tail[i - 1] : HIP_]));
  const R = C.robe;
  const low = C.fade || mix(R, [255, 255, 255], 0.3);
  const w = (y) => {
    if (y > 18) return only(BREAST);
    if (y > 14) return [[HIP_, 1 - smooth(15, 18, y)], [BREAST, smooth(15, 18, y)]];
    for (let i = 0; i < 4; i++) if (y > ys[i] - 1.6) return [[i ? tail[i - 1] : HIP_, 1 - smooth(ys[i] + 1.6, ys[i] - 1.6, y)], [tail[i], smooth(ys[i] + 1.6, ys[i] - 1.6, y)]];
    return only(tail[3]);
  };
  const N = 11;
  const rows = [[27.4, 1.5, 1.4], [26.0, 2.6, 2.0], [24.8, 4.1, 2.5], [21.6, 3.9, 2.6], [18.0, 3.1, 2.3], [14.6, 3.8, 3.0], [11.0, 4.4, 3.6], [7.6, 4.6, 3.8], [4.4, 4.0, 3.2], [1.2, 2.6, 2.2]];
  k.loft(rows.map(([y, rx, rz], j) => ({
    at: (a) => {
      const v = 1 + 0.1 * Math.cos(N * a + 0.7 * j) * smooth(17, 8, y);
      const tear = j === rows.length - 1 ? 4.6 * own(Math.round(a * 3.2) + 5) - 1.5 : 0;
      return [Math.sin(a) * rx * v, y + tear, Math.cos(a) * rz * v - (14 - y) * 0.05];
    },
    col: (a) => mix(mix(R, low, smooth(15, 3, y)), deep(R, 0.55), 0.42 * smooth(0.3, -1, Math.cos(N * a + 0.7 * j)) * smooth(18, 10, y)), w: w(y), soft: 0.75 * smooth(14, 2, y),
  })), { sides: 26, shell: 0.2, lining: deep(R, 0.5), inside: 3 });
  // strips of it, longer
  for (const [a, len] of [[0.6, 6], [2.3, 8], [-1.2, 7], [-2.7, 5.5]]) k.rope([0, 0.4, 0.75, 1].map((t) => ({ c: [Math.sin(a) * lerp(4.2, 2.6, t), 6.6 - len * t, Math.cos(a) * lerp(3.4, 2.0, t) - 0.6], r: [lerp(1.0, 0.15, t), 0.14], col: mix(R, low, 0.6 + 0.4 * t), w: only(t < 0.4 ? tail[2] : tail[3]), soft: 0.5 + 0.5 * t })), { x: [Math.cos(a), 0, -Math.sin(a)], sides: 4 });
  // the collar, the sash
  if (C.trim) {
    for (const s of [1, -1]) k.rope([[s * 1.5, 27.0, 0.4], [s * 1.35, 25.8, 2.3], [0, 23.0, 2.75], [-s * 1.3, 20.4, 2.7]].map(([x, y, z]) => ({ c: [x, y, z], r: [0.52, 0.2], col: C.trim, w: only(BREAST) })), { x: [s * 0.6, 0.6, 0], sides: 4, ink: false });
    k.loft([[18.8, 3.25, 2.5], [17.8, 3.35, 2.55], [16.9, 3.45, 2.6]].map(([y, rx, rz]) => ({ at: (a) => [Math.sin(a) * rx, y, Math.cos(a) * rz], col: C.sash || C.trim, w: w(y) })), { sides: 16 });
  }
  // sleeves, wide and long; thin white hands
  for (const [s, a] of [[1, ARM_L], [-1, ARM_R]]) {
    k.loft([[25.4, 1.5, 0], [22.4, 1.7, 0], [19.0, 1.9, 0.1], [16.0, 2.5, 0.3], [13.2, 3.1, 0.6], [10.4, 2.6, 0.9]].map(([y, r, soft], j) => ({ at: (b) => { const drop = j > 3 ? (Math.cos(b) < 0 ? -Math.cos(b) * (j - 3) * 2.4 : 0) : 0; return [s * lerp(3.7, 5.0, (25.4 - y) / 13) + Math.sin(b) * r * 0.74, y + (j === 5 ? 1.8 : 0) - (j === 5 ? 1.6 * own(Math.round(b * 3) + s) : 0), Math.cos(b) * r - drop]; }, col: j > 3 ? mix(R, C.trim || low, 0.5) : R, w: j < 2 ? only(a) : j === 2 ? [[a, 0.5], [a + 1, 0.5]] : only(a + 1), soft })), { sides: 12, shell: 0.2, lining: deep(R, 0.65) });
    k.ball([s * 4.9, 12.2, 0.5], [0.7, 1.0, 0.5], C.skin, only(a + 2), { sides: 7, rows: 5 });
    for (let f = 0; f < 4; f++) spike(k, [s * 4.9 + (f - 1.5) * 0.4, 11.5, 0.6], [(f - 1.5) * 0.14, -1, 0.1], 2.9 - Math.abs(f - 1.4) * 0.3, 0.24, C.skin, only(a + 2), { thick: 0.24, steps: 3, sides: 4, kind: 0, bend: [0, 0, 0.6], tip: C.nail || deep(C.skin, 0.4) });
  }
  // the head
  const h = only(SKULL);
  const K = C.skin;
  tube(k, [[-2.6, 0, 30.6, -2.6, 0.5, 0.5, 0.5], [-2.0, 0, 30.7, -2.0, 1.8, 1.7, 1.7], [-0.4, 0, 30.8, -0.4, 2.35, 2.2, 2.5], [1.1, 0, 30.5, 1.1, 2.1, 2.0, 2.6], [2.1, 0, 30.1, 2.1, 1.5, 1.5, 2.2], [2.5, 0, 29.7, 2.5, 0.8, 0.8, 1.2]], { steps: 8, sides: 12, kind: 0, w: () => h, col: (s, a, p) => mix(K, deep(K, 0.4), 0.4 * smooth(30, 28.4, p[1])) });
  k.ball([0, 27.0, 0.1], [1.0, 1.6, 1.0], deep(K, 0.2), only(BREAST), { sides: 8, rows: 5 });
  for (const s of [1, -1]) {
    if (C.oneEye && s < 0) continue;
    k.ball([s * 0.92, 30.2, 2.0], [0.7, 0.55, 0.5], [30, 28, 40], h, { sides: 8, rows: 5, kind: FLAT, ink: false });
    k.ball([s * 0.92, 30.2, 2.38], [0.42, 0.34, 0.26], C.eye, h, { sides: 7, rows: 4, kind: GLOW, ink: false });
  }
  k.ball([0, 28.5, 2.15], [0.55, 0.62, 0.36], [36, 30, 44], h, { sides: 8, rows: 4, kind: FLAT, ink: false });
  // hair: down the back, and over the face
  const E = C.hair;
  k.loft([[33.3, 0], [33.0, 1.2], [32.0, 2.25], [30.4, 2.62], [28.2, 2.75], [25.0, 2.9]].map(([y, r], j) => ({ at: (a) => [Math.sin(a) * r, y, Math.cos(a) * r * 1.02 - 0.55 - (j > 3 ? (j - 3) * 0.5 : 0)], col: (a) => mix(E, pale(E, 0.35), 0.3 * smooth(0.5, 1, Math.cos(a * 8))), w: h, soft: j > 3 ? (j - 3) * 0.25 : 0 })), { from: 0.72, to: TAU - 0.72, sides: 14, kind: HAIR, shell: 0.3 });
  k.ball([0, 32.0, -0.4], [2.3, 1.5, 2.35], E, h, { sides: 10, rows: 5, kind: HAIR });
  for (const [a, len, r] of [[Math.PI, 15, 1.6], [2.6, 13, 1.3], [-2.6, 14, 1.3], [2.0, 10, 1.0], [-2.0, 11, 1.0]]) k.rope([0, 0.35, 0.7, 1].map((t) => ({ c: [Math.sin(a) * (2.5 + 0.8 * t), 27.6 - len * t, Math.cos(a) * (2.6 + 0.9 * t) - 0.8], r: [r * lerp(1, 0.15, t * t), 0.3], col: mix(E, C.hairTip || E, t), w: only(BREAST), soft: 0.2 + 0.7 * t })), { x: [Math.cos(a), 0, -Math.sin(a)], sides: 5, kind: HAIR });
  for (const [x, len, r] of C.oneEye ? [[-1.5, 7.5, 0.72], [-0.7, 8.4, 0.72], [0.0, 6.6, 0.5], [1.9, 7.0, 0.5]] : [[-1.95, 7, 0.52], [1.95, 7.4, 0.52]]) k.rope([0, 0.4, 0.8, 1].map((t) => ({ c: [x * (1 + 0.1 * t), 32.2 - len * t, 1.8 + 0.7 * Math.sin(t * 2.4) - (Math.abs(x) > 1.7 ? 0.9 : 0)], r: [r * lerp(1, 0.2, t), 0.2], col: E, w: h, soft: 0.4 * t })), { sides: 4, kind: HAIR });
  if (C.crown) {
    k.loft([[33.0, 1.0], [34.0, 1.15], [34.8, 0.9], [35.0, 0]].map(([y, r]) => ({ at: (a) => [Math.sin(a) * r, y, Math.cos(a) * r - 0.4], col: C.crown, w: h })), { sides: 8, kind: METAL });
    k.rope([{ c: [-2.4, 34.0, -0.4], r: [0.2, 0.2], col: C.crown, w: h }, { c: [2.4, 34.0, -0.4], r: [0.2, 0.2], col: C.crown, w: h }], { x: [0, 1, 0], sides: 5, kind: METAL });
  }
  const F = { build: 'cloth', stiff: 0, fore: 0.14, floats: S.floats ?? 5, leg: 13, tail, reaches: S.reaches || 0, lies: 5 };
  if (S.swords) {
    // small swords, going round it
    F.swords = [LEG_R + 1, LEG_R + 2, SPARE, SPARE + 1, SPARE + 2, POLE];
    F.swords.forEach((b) => {
      J[b] = [0, 19, 0, HIP_];
      const c = [0, 19, 11.5];
      const d = only(b);
      blade(k, [[[0, 13.2, 11.5], 0.02], [[0, 14.8, 11.5], 0.62], [[0, 20.4, 11.5], 0.72]], [1, 0, 0], C.steel, d, 0.2);
      k.ball([0, 20.7, 11.5], [1.35, 0.36, 0.5], C.guard, d, { sides: 7, rows: 4, kind: METAL });
      k.rope([{ c: [0, 20.8, 11.5], r: [0.3, 0.3], col: C.guard, w: d }, { c: [0, 23.2, 11.5], r: [0.3, 0.3], col: C.guard, w: d }], { sides: 5 });
      void c;
    });
  }
  return made(k, S, J, o, F);
}

// ── ink ──

/** 朱墨傀: red ink that stood up. Broad, wet, no feet: it pours itself along. */
function hulk(S) {
  const k = new Clay();
  const C = S.coat;
  const o = { hip: 7.0, waist: 11.0, neck: [22.4, 0.8], chin: [23.4, 3.0], arm: [[7.4, 20.4, 0], [9.0, 13.4, 0.4], [9.2, 7.0, 1.0]] };
  const J = joints(o);
  const I = C.ink;
  const w = (y) => (y < 9 ? only(HIP_) : [[HIP_, 1 - smooth(9, 14, y)], [BREAST, smooth(9, 14, y)]]);
  const g = (y) => mix(C.low, I, smooth(1, 20, y));
  const lump = (a, y) => 1 + 0.06 * Math.sin(a * 3 + y * 0.5) + 0.05 * Math.sin(a * 5 - y * 0.3);
  // the pool it stands in, and the body up out of it
  k.loft([[0.05, 13.0, 11.6], [0.5, 12.4, 11.0], [0.9, 10.4, 9.0], [2.6, 8.8, 7.4], [6, 8.0, 6.2], [10, 7.6, 5.6], [14, 8.0, 5.6], [18, 8.7, 5.8], [21, 7.6, 5.2], [23, 4.6, 3.8], [24.2, 1.6, 1.4], [24.4, 0, 0]].map(([y, rx, rz], j) => ({ at: (a) => { const v = j < 3 ? 1 + 0.1 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5) : lump(a, y); return [Math.sin(a) * rx * v, y, Math.cos(a) * rz * v]; }, col: g(y), w: w(y) })), { sides: 28, kind: METAL });
  // where it runs down
  for (const [a, y0, len, r] of [[0.5, 17, 9, 0.9], [-0.7, 19, 12, 1.0], [1.6, 15, 8, 0.8], [2.7, 18, 11, 1.0], [-2.2, 16, 9, 0.9]]) k.rope([0, 0.4, 0.8, 1].map((t) => ({ c: [Math.sin(a) * 8.0, y0 - len * t, Math.cos(a) * 5.8 + 0.2], r: [r * (0.5 + 0.7 * t), 0.7], col: pale(I, 0.08 * t), w: w(y0 - len * t) })), { sides: 6, kind: METAL, ink: false });
  // arms as thick as its body, no wrists
  for (const [s, a] of [[1, ARM_L], [-1, ARM_R]]) {
    k.rope([{ c: [s * 6.4, 21.0, 0], r: [3.0, 3.2], col: I, w: only(a) }, { c: [s * 8.0, 17.4, 0], r: [3.1, 3.2], col: I, w: only(a) }, { c: [s * 9.0, 13.4, 0.4], r: [2.8, 2.9], col: I, w: [[a, 0.5], [a + 1, 0.5]] }, { c: [s * 9.3, 9.6, 0.8], r: [3.0, 3.1], col: g(12), w: only(a + 1) }, { c: [s * 9.2, 6.4, 1.0], r: [3.5, 3.6], col: g(9), w: [[a + 1, 0.4], [a + 2, 0.6]] }, { c: [s * 9.2, 3.6, 1.2], r: [2.9, 3.0], col: g(6), w: only(a + 2) }], { sides: 10, kind: METAL });
    for (let f = 0; f < 3; f++) spike(k, [s * 9.2 + (f - 1) * 1.7, 3.0, 1.4], [(f - 1) * 0.2, -1, 0.2], 2.4, 0.9, g(5), only(a + 2), { thick: 0.9, steps: 3, sides: 6, kind: METAL });
  }
  // the head sunk between its shoulders: two holes and a mouth that will not close
  const h = only(SKULL);
  k.ball([0, 25.6, 1.4], [3.9, 3.7, 3.7], I, h, { sides: 12, rows: 8, kind: METAL });
  for (const s of [1, -1]) {
    k.ball([s * 1.5, 26.4, 4.6], [0.95, 0.7, 0.5], [30, 6, 8], h, { sides: 8, rows: 5, kind: FLAT, ink: false });
    k.ball([s * 1.5, 26.4, 5.0], [0.62, 0.46, 0.3], C.eye, h, { sides: 7, rows: 4, kind: GLOW, ink: false });
  }
  k.ball([0, 24.0, 4.7], [1.5, 0.9, 0.6], [26, 4, 6], h, { sides: 9, rows: 5, kind: FLAT, ink: false });
  for (const x of [-0.8, 0.2, 0.9]) k.rope([{ c: [x, 24.4, 5.2], r: [0.2, 0.2], col: I, w: h }, { c: [x, 23.0, 5.2], r: [0.26, 0.26], col: I, w: h }], { sides: 4, kind: METAL, ink: false });
  return made(k, S, J, o, { build: 'ink', stiff: 0, fore: 0.06, wide: 0.1, leg: 12, lies: 3, long: true });
}

// ── heaps of stone ──

function rubble(S) {
  const k = new Clay();
  const C = S.coat;
  const ember = S.ember;
  const kind = ember ? EMBER : STONE;
  const o = ember
    ? { hip: 11.0, waist: 13.0, neck: [22.6, 3.0], chin: [23.4, 5.4], arm: [[7.6, 21.6, 1.0], [10.6, 13.4, 2.0], [11.0, 5.4, 3.2]], leg: [[3.4, 10.4, 0], [4.4, 5.6, 1.2], [4.4, 1.8, -0.4], [4.6, 0, 1.4]] }
    : { hip: 12.0, waist: 14.4, neck: [27.6, 0.6], chin: [28.6, 2.6], arm: [[7.8, 25.0, 0], [9.6, 17.0, 0.2], [10.0, 9.0, 0.6]], leg: [[3.6, 11.6, 0], [4.0, 6.6, 0.8], [4.0, 1.9, -0.4], [4.2, 0, 1.4]] };
  const J = joints(o);
  const shade_ = (n) => (ember ? C.crack : mix(mix(C.stone, C.dark, own(n)), C.light, 0.5 * own(n + 31)));
  const box = (n, c, h, w, more = {}) => block(k, c, h, more.col || shade_(n), only(w), { kind, b: 0.9, rough: 0.55, turn: [own(n + 2) * 0.7 - 0.35, own(n + 3) * 0.3 - 0.15, own(n + 4) * 0.3 - 0.15], high: 0.86, ...more });
  for (const [s, a, l] of [[1, ARM_L, LEG_L], [-1, ARM_R, LEG_R]]) {
    const [sh, el, wr] = [J[a], J[a + 1], J[a + 2]];
    const [hp, kn] = [J[l], J[l + 1]];
    box(1 + s, [hp[0] * 1.02, (hp[1] + kn[1]) / 2, 0.5], [2.6, 3.0, 2.8], l);
    box(5 + s, [kn[0], (kn[1] + 1.6) / 2 + 0.4, 0.5], [2.5, 2.6, 2.6], l + 1);
    box(9 + s, [J[l + 2][0] + s * 0.2, 1.3, 1.0], [2.9, 1.4, 3.7], l + 2);
    // arms: the farther down the bigger
    box(13 + s, [sh[0] + s * 0.8, sh[1] + 0.6, sh[2]], [3.1, 2.7, 3.2], a);
    box(17 + s, mix(sh.slice(0, 3), el.slice(0, 3), 0.62), [2.1, 2.9, 2.2], a);
    box(21 + s, mix(el.slice(0, 3), wr.slice(0, 3), 0.42), [2.9, 3.6, 3.0], a + 1, { high: 0.8, low: 1.05 });
    box(25 + s, [wr[0], wr[1] - 1.6, wr[2] + 0.2], [3.4, 2.8, 3.5], a + 2, { b: 1.1 });
  }
  if (ember) {
    // 星骸: what fell out of the sky, bent double, its back higher than its head
    box(30, [0, 11.4, -0.4], [4.2, 2.6, 3.4], HIP_);
    box(31, [0, 17.4, 0.4], [6.4, 4.6, 4.8], BREAST, { turn: [0.1, 0.34, 0.06], b: 1.6, low: 0.76 });
    box(32, [2.6, 21.8, -1.4], [3.6, 2.6, 3.4], BREAST, { turn: [0.5, 0.3, -0.24], b: 1.2 });
    box(33, [-3.0, 21.4, -1.0], [3.2, 2.4, 3.2], BREAST, { turn: [-0.4, 0.2, 0.3], b: 1.2 });
    // (splinters of it standing up along the back)
    for (const [x, y, z, len] of [[0.4, 23.0, -3.4, 5.2], [3.2, 22.6, -3.6, 3.8], [-3.4, 22.2, -3.4, 4.2], [-0.8, 19.6, -5.0, 4.0]]) spike(k, [x, y, z], [x * 0.08, 1, -0.7], len, 1.3, C.crack, only(BREAST), { thick: 1.0, steps: 1, sides: 5, kind, facet: true });
    box(34, [0, 25.2, 5.6], [3.0, 2.5, 3.0], SKULL, { turn: [0.06, 0.1, 0], b: 1.0 });
    box(35, [0, 22.8, 6.4], [2.1, 0.9, 1.9], CHOP, { turn: [0, 0.1, 0], b: 0.5 });
    for (const s of [1, -1]) k.ball([s * 1.4, 25.8, 8.5], [1.0, 0.6, 0.5], [250, 250, 255], only(SKULL), { sides: 7, rows: 4, kind: GLOW, ink: false });
  } else {
    // 石儡: a stele before, a hollow behind it, whatever stones were lying about
    box(40, [0, 12.6, 0], [4.8, 2.4, 3.6], HIP_);
    box(41, [-3.2, 17.0, -1.4], [3.0, 2.8, 3.0], BREAST);
    box(42, [3.4, 16.8, -1.2], [2.8, 2.6, 3.0], BREAST);
    box(43, [4.6, 22.2, -1.2], [3.2, 3.2, 3.4], BREAST);
    box(44, [-4.6, 22.4, -1.4], [3.2, 3.2, 3.2], BREAST);
    box(45, [0, 25.6, -2.6], [4.2, 1.8, 2.4], BREAST);
    k.ball([0, 20.4, -0.8], [4.0, 5.2, 2.6], [30, 27, 32], only(BREAST), { sides: 10, rows: 6, kind: FLAT, ink: false });
    block(k, [0, 20.6, 3.2], [4.7, 6.6, 0.95], C.slab, only(BREAST), { kind: SCRIPT, b: 0.4, rough: 0.2, turn: [0.04, -0.08, 0.05], high: 0.94 });
    block(k, [0.2, 27.4, 2.7], [5.2, 0.9, 1.3], C.light, only(BREAST), { kind, b: 0.5, turn: [0.04, -0.08, 0.05] });
    // a flat stone with two holes for a head
    box(46, [0, 30.8, 1.0], [3.5, 2.6, 2.7], SKULL, { turn: [0.06, -0.1, 0.05], b: 0.9 });
    for (const s of [1, -1]) {
      k.ball([s * 1.45, 31.2, 3.6], [0.95, 0.8, 0.5], [22, 19, 24], only(SKULL), { sides: 8, rows: 5, kind: FLAT, ink: false });
      if (C.eye) k.ball([s * 1.45, 31.2, 3.95], [0.38, 0.38, 0.26], C.eye, only(SKULL), { sides: 6, rows: 4, kind: GLOW, ink: false });
    }
    box(47, [0, 28.6, 2.0], [2.4, 0.9, 2.0], CHOP, { b: 0.5 });
  }
  return made(k, S, J, o, { build: 'stone', stiff: 0.7, fore: ember ? 0.12 : 0.05, wide: ember ? 0.06 : 0, long: ember, stoops: ember ? 0.1 : 0, breaks: true, heap: heapOf(k, MOST, { spread: ember ? 0.85 : 1, seed: ember ? 5 : 2 }), lies: 4 });
}

const TAN = { stone: [176, 160, 128], dark: [122, 108, 86], eye: [246, 186, 88], moss: [112, 128, 74] };
export const UPRIGHTS = {
  stone_puppet: { make: guard, size: 0.98, top: 38, foot: 10, coat: TAN },
  stone_general: { make: guard, size: 1.62, top: 41, foot: 11, helm: true, halberd: true, coat: { stone: [150, 146, 136], dark: [98, 96, 94], eye: [190, 214, 255], plume: [120, 62, 46], trim: [126, 118, 104], shaft: [104, 98, 92], blade: [172, 172, 170], moss: [116, 124, 96] } },
  shiyong: { make: guard, size: 1.06, top: 38, foot: 10, coat: { stone: [214, 206, 190], dark: [158, 148, 132], eye: [250, 206, 120] } },
  skeleton: { make: bones, size: 1.74, top: 40, foot: 8, halberd: true, coat: { bone: [226, 220, 204], dark: [70, 58, 54], eye: [120, 230, 170], rag: [130, 40, 34], iron: [112, 96, 84], shaft: [78, 58, 42], blade: [150, 154, 158] } },
  ghost_captain: { make: armour, size: 1.36, top: 39, foot: 9, halberd: true, brokenBlade: true, plume: [86, 40, 36], coat: { plate: [128, 104, 76], dark: [78, 60, 46], trim: [150, 122, 74], inner: [26, 34, 36], eye: [100, 236, 160], belt: [66, 50, 42], weed: [74, 96, 62], cloak: [70, 78, 82], shaft: [66, 54, 46], blade: [140, 124, 104] } },
  sunk_armor: { make: armour, size: 1.16, top: 39, foot: 9, breaks: true, coat: { plate: [96, 134, 116], dark: [58, 88, 78], trim: [150, 140, 86], inner: [48, 98, 118], wet: true, eye: [200, 246, 255], belt: [52, 74, 66], weed: [70, 104, 66] } },
  mumei: { make: tree, size: 0.92, top: 34, foot: 9, coat: { bark: [104, 82, 60], deep: [66, 50, 38], wood: [186, 152, 106], leaf: [108, 130, 66], eye: [150, 240, 120], fungus: [190, 150, 96] } },
  wood_spirit: { make: tree, size: 1.04, top: 36, foot: 9, coat: { bark: [86, 104, 62], deep: [54, 68, 42], wood: [170, 176, 112], leaf: [92, 150, 74], lush: true, eye: [190, 255, 130] } },
  walk_tree: { make: tree, size: 1.3, top: 40, foot: 10, tall: 1.16, crown: [[0.7, 1, -0.1, 8.5], [-0.8, 1, 0.2, 7.4], [-0.2, 0.9, -0.9, 7.0], [0.3, 1.2, 0.5, 6.0]], coat: { bark: [168, 170, 164], deep: [112, 114, 112], wood: [214, 206, 184], leaf: [120, 156, 136], eye: [120, 230, 200] } },
  mummy: { make: mummy, size: 0.98, top: 34, foot: 7, coat: { skin: [112, 88, 64], band: [214, 200, 170], robe: [150, 118, 74], eye: [250, 150, 60] } },
  kuchan: { make: monk, size: 1.02, top: 30, foot: 9, hover: 7, level: true, coat: { skin: [120, 96, 68], robe: [150, 58, 40], gold: [222, 180, 84], bead: [92, 58, 36], eye: [255, 214, 120], ring: [255, 214, 120] } },
  ghost: { make: shade, size: 1.0, top: 33, foot: 6, hover: 5, level: true, sheer: 0.82, reaches: 0.62, coat: { robe: [206, 212, 214], fade: [236, 242, 246], skin: [214, 222, 222], hair: [112, 114, 122], hairTip: [170, 176, 184], eye: [130, 220, 210], trim: [160, 168, 176] } },
  snow_wraith: { make: shade, size: 0.98, top: 33, foot: 6, hover: 5, level: true, sheer: 0.88, reaches: 0.7, coat: { robe: [226, 236, 246], fade: [250, 253, 255], skin: [236, 242, 250], hair: [34, 34, 46], eye: [150, 210, 255], oneEye: true, trim: [178, 200, 226], nail: [150, 190, 230] } },
  drowned: { make: shade, size: 0.98, top: 33, foot: 6, hover: 4, level: true, sheer: 0.92, reaches: 0.7, coat: { robe: [94, 124, 118], fade: [126, 164, 160], skin: [150, 176, 164], hair: [26, 34, 36], eye: [170, 240, 200], oneEye: true, trim: [70, 98, 96], nail: [60, 80, 76] } },
  jianling: { make: shade, size: 1.12, top: 35, foot: 7, hover: 5, level: true, sheer: 0.86, swords: true, coat: { robe: [214, 234, 252], fade: [246, 252, 255], skin: [240, 248, 255], hair: [176, 204, 236], hairTip: [230, 244, 255], eye: [120, 190, 255], trim: [120, 168, 220], crown: [214, 226, 240], steel: [226, 240, 252], guard: [120, 150, 190] } },
  zhumo_kui: { make: hulk, size: 1.32, top: 30, foot: 12, ink: true, level: true, coat: { ink: [150, 30, 24], low: [96, 14, 14], eye: [255, 214, 170] } },
  zhumo_big: { make: hulk, size: 2.1, top: 30, foot: 12, ink: true, level: true, coat: { ink: [146, 26, 22], low: [88, 12, 12], eye: [255, 220, 160] } },
  xing_hai: { make: rubble, size: 1.34, top: 29, foot: 11, ember: true, coat: { crack: [170, 196, 255], stone: [70, 66, 80] } },
  shi_lei: { make: rubble, size: 1.36, top: 34, foot: 11, coat: { stone: [118, 116, 124], light: [156, 153, 160], dark: [84, 82, 92], slab: [150, 146, 146] } },
};
void [clamp, sub, PLATE, CLOTH];
