// (3.1) How a figure moves: a pose is a short list of numbers — how the hips sit, how the back bends, where the hands and
// the feet are to be — and the limbs find their own way there (two bones each, the elbow and the knee bent the way they
// bend). A step is as long as the ground it covers: no one slides.

import { B, BONES } from './body.js';

const TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** What each number of a pose is. Hands and tools in the space of the chest at rest, feet on the ground they stand on. */
export const Q = {
  HIP_X: 0, HIP_Y: 1, HIP_Z: 2, HIP_YAW: 3, HIP_PITCH: 4, HIP_ROLL: 5,
  CHEST_PITCH: 6, CHEST_YAW: 7, CHEST_ROLL: 8,
  HEAD_PITCH: 9, HEAD_YAW: 10, HEAD_ROLL: 11,
  HAND_L: 12, HAND_R: 15, // x, y, z
  POLE_L: 18, POLE_R: 21, // which way the elbow goes
  FOOT_L: 24, FOOT_R: 27, // x, y (off the ground), z
  TOE_L: 30, TOE_R: 31, // + the heel up
  OUT_L: 32, OUT_R: 33, // the foot turned
  TOOL_R: 34, // x, y, z: which way it points; its turn about itself
  TOOL_L: 38,
  SHUT: 42, // the eyes
  KNEES: 43, // turned out
  ROOT_PITCH: 44, ROOT_ROLL: 45, ROOT_Y: 46, ROOT_Z: 47,
  TAIL: 48, TAIL_UP: 49,
  TUCK: 50, // the hands drawn into the sleeves
};
export const POSE = 51;

const set = (q, at, x, y, z) => {
  q[at] = x;
  q[at + 1] = y;
  q[at + 2] = z;
};

// ── standing, walking, sitting ──

/** At rest on both feet, one taking more of the weight. Everything else starts from here. */
export function stand(q, F, look, t, seed = 0) {
  q.fill(0);
  const lean = seed % 2 < 1 ? 1 : -1;
  const br = Math.sin(t * 1.7 + seed);
  q[Q.HIP_X] = 0.4 * lean;
  q[Q.HIP_Y] = -0.35 + br * 0.05;
  q[Q.HIP_ROLL] = 0.03 * lean;
  q[Q.CHEST_ROLL] = -0.045 * lean;
  q[Q.CHEST_PITCH] = -0.03 + br * 0.014;
  q[Q.HEAD_PITCH] = -0.3 + Math.sin(t * 0.6 + seed) * 0.02;
  q[Q.HEAD_YAW] = Math.sin(t * 0.37 + seed * 2.1) * 0.09;
  q[Q.HEAD_ROLL] = 0.03 * lean;
  set(q, Q.FOOT_L, F.hx + 0.7, 0, 0.9 * lean);
  set(q, Q.FOOT_R, -F.hx - 0.7, 0, -0.9 * lean);
  q[Q.OUT_L] = 0.28;
  q[Q.OUT_R] = -0.28;
  set(q, Q.HAND_L, F.sx + 2.5, F.sy - 13 + br * 0.12, 1.5);
  set(q, Q.HAND_R, -F.sx - 2.5, F.sy - 13 + br * 0.12, 1.5);
  set(q, Q.POLE_L, 0.55, -0.2, -0.8);
  set(q, Q.POLE_R, -0.55, -0.2, -0.8);
  set(q, Q.TOOL_R, 0, -0.8, 0.6);
  set(q, Q.TOOL_L, 0, 1, 0);
}

/** What is done with the hands by someone at ease. */
export function ease(q, F, stance, t, seed = 0) {
  const br = Math.sin(t * 1.7 + seed);
  if (stance === 'front') {
    // joined before them, the sleeves hanging
    // (within wide sleeves the hands are not seen)
    if (F.tuck) q[Q.TUCK] = 1;
    set(q, Q.HAND_L, F.tuck ? -0.3 : 1.7, 23.3 + br * 0.15, F.tuck ? 7.5 : 6.7);
    set(q, Q.HAND_R, F.tuck ? 0.1 : -1.8, 23.7 + br * 0.15, F.tuck ? 6.5 : 7);
    set(q, Q.POLE_L, 0.9, -0.5, -0.25);
    set(q, Q.POLE_R, -0.9, -0.5, -0.25);
  } else if (stance === 'behind') {
    set(q, Q.HAND_L, 1.5, 21.8, -5.6);
    set(q, Q.HAND_R, -1.2, 22.8, -6);
    set(q, Q.POLE_L, 0.9, 0.1, -0.35);
    set(q, Q.POLE_R, -0.9, 0.1, -0.35);
    q[Q.CHEST_PITCH] -= 0.05;
  } else if (stance === 'pray') {
    set(q, Q.HAND_R, -2.2, 29.4 + br * 0.12, 5.9);
    set(q, Q.POLE_R, -0.6, -0.8, 0.1);
  }
}

/** How much ground a whole stride (both feet) covers at a speed, in the figure's own measure. */
export const strideOf = (v) => clamp(22 + v * 0.3, 26, 74);

/** Going somewhere. ph: how far through the stride (0…1); v: how fast, in the figure's own measure. */
export function walk(q, F, ph, v, { stance = null } = {}) {
  const run = smooth(70, 125, v);
  const L = strideOf(v);
  const reach = lerp(clamp(L * 0.29, 4.5, 11), 11.5, run); // how far before and behind the hips a foot is on the ground
  const share = clamp((2 * reach) / L, 0.22, 0.66); // how much of the stride each foot is down
  const lift = lerp(2.2, 7.5, run);
  const step = (off) => {
    const p = (ph + off) % 1;
    if (p < share) {
      const u = p / share;
      return [reach - 2 * reach * u, 0, u < 0.16 ? -0.35 * (1 - u / 0.16) : u > 0.62 ? ((u - 0.62) / 0.38) ** 1.4 * lerp(0.75, 0.95, run) : 0];
    }
    const u = (p - share) / (1 - share);
    const e = u * u * (3 - 2 * u);
    // the heel comes up behind first, then the knee takes it through
    const up = Math.sin(Math.PI * u ** 0.8) * lift + run * 5 * Math.sin(Math.PI * clamp(u * 1.7));
    return [-reach + 2 * reach * e, up, lerp(0.85 + 0.35 * run, -0.35, smooth(0.1, 0.85, u))];
  };
  const [zl, yl, tl] = step(0);
  const [zr, yr, tr] = step(0.5);
  const wide = lerp(F.hx, F.hx * 0.6, 0.5 + 0.5 * run);
  set(q, Q.FOOT_L, wide, yl, zl);
  set(q, Q.FOOT_R, -wide, yr, zr);
  q[Q.TOE_L] = tl;
  q[Q.TOE_R] = tr;
  q[Q.OUT_L] = 0.1;
  q[Q.OUT_R] = -0.1;
  // down as a foot takes the weight, up as it passes
  const c = Math.cos((ph - share / 2) * 2 * TAU);
  q[Q.HIP_Y] = lerp(-0.5 + 0.55 * c, -1.3 + 1.5 * -Math.cos((ph - share * 0.42) * 2 * TAU), run);
  q[Q.HIP_X] = 0.5 * Math.cos((ph - share / 2) * TAU) * (1 - run * 0.6);
  const sw = Math.cos((ph - 0.02) * TAU); // + the left foot forward
  q[Q.HIP_YAW] = -sw * lerp(0.13, 0.2, run);
  q[Q.HIP_ROLL] = 0.05 * Math.cos((ph - share / 2) * TAU);
  q[Q.HIP_PITCH] = lerp(0.03, 0.12, run);
  q[Q.CHEST_YAW] = sw * lerp(0.24, 0.4, run);
  q[Q.CHEST_PITCH] = lerp(0.03, 0.16, run);
  q[Q.CHEST_ROLL] = -q[Q.HIP_ROLL];
  q[Q.HEAD_YAW] = -sw * lerp(0.1, 0.18, run);
  q[Q.HEAD_PITCH] = -0.27 - lerp(0.04, 0.2, run);
  q[Q.HEAD_ROLL] = 0;
  if (stance && run < 0.5) {
    ease(q, F, stance, 0);
    return;
  }
  const arm = (s, at, pole) => {
    const f = -s * sw; // the arm goes with the other leg
    const z = lerp(1 + f * 5.2, 1.6 + f * 6.6, run);
    const y = lerp(F.sy - 13.2 + Math.max(0, f) * 1.6, F.sy - 9.4 + f * 1.8, run);
    set(q, at, s * (F.sx + lerp(2.1, 1.7 - Math.max(0, f) * 1.6, run)), y, z);
    set(q, pole, s * 0.5, -0.25, -0.85);
  };
  arm(1, Q.HAND_L, Q.POLE_L);
  arm(-1, Q.HAND_R, Q.POLE_R);
}

/** On the ground, the legs crossed (the body is shaped so: body.js lap), the hands in the lap. */
export function sit(q, F, t, seed = 0, { calm = false } = {}) {
  const br = Math.sin(t * 1.3 + seed);
  q.fill(0);
  q[Q.ROOT_Y] = -F.warp(13.6);
  q[Q.CHEST_PITCH] = -0.02 + br * 0.018;
  q[Q.HEAD_PITCH] = calm ? -0.14 : -0.28;
  q[Q.SHUT] = calm ? 1 : 0;
  set(q, Q.HAND_L, 2.1, 22.1 + br * 0.14, 6.9);
  set(q, Q.HAND_R, -2.1, 22.4 + br * 0.14, 7.1);
  set(q, Q.POLE_L, 0.95, -0.35, -0.1);
  set(q, Q.POLE_R, -0.95, -0.35, -0.1);
  set(q, Q.FOOT_L, 2, 0, 0);
  set(q, Q.FOOT_R, -2, 0, 0);
  set(q, Q.TOOL_R, 0, 1, 0);
  set(q, Q.TOOL_L, 0, 1, 0);
}

// ── from a pose to the bones ──

// (a turn is nine numbers, row by row; everything below works in place: nothing is made anew each frame)
const M = Array.from({ length: 24 }, () => new Float64Array(9));
const V = Array.from({ length: 24 }, () => new Float64Array(3));

function euler(o, yaw, pitch, roll) {
  const [cy, sy, cx, sx, cz, sz] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  // Ry · Rx · Rz
  o[0] = cy * cz + sy * sx * sz;
  o[1] = -cy * sz + sy * sx * cz;
  o[2] = sy * cx;
  o[3] = cx * sz;
  o[4] = cx * cz;
  o[5] = -sx;
  o[6] = -sy * cz + cy * sx * sz;
  o[7] = sy * sz + cy * sx * cz;
  o[8] = cy * cx;
  return o;
}
function mul(o, a, b) {
  for (let r = 0; r < 3; r++) {
    const [x, y, z] = [a[r * 3], a[r * 3 + 1], a[r * 3 + 2]];
    o[r * 3] = x * b[0] + y * b[3] + z * b[6];
    o[r * 3 + 1] = x * b[1] + y * b[4] + z * b[7];
    o[r * 3 + 2] = x * b[2] + y * b[5] + z * b[8];
  }
  return o;
}
function put(o, m, x, y, z) {
  o[0] = m[0] * x + m[1] * y + m[2] * z;
  o[1] = m[3] * x + m[4] * y + m[5] * z;
  o[2] = m[6] * x + m[7] * y + m[8] * z;
  return o;
}
/** The shortest turn that brings the way a to the way b (both of length 1). */
function between(o, a, b) {
  const c = Math.max(-0.985, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
  const x = a[1] * b[2] - a[2] * b[1];
  const y = a[2] * b[0] - a[0] * b[2];
  const z = a[0] * b[1] - a[1] * b[0];
  const k = 1 / (1 + c);
  o[0] = c + x * x * k;
  o[1] = x * y * k - z;
  o[2] = x * z * k + y;
  o[3] = x * y * k + z;
  o[4] = c + y * y * k;
  o[5] = y * z * k - x;
  o[6] = x * z * k - y;
  o[7] = y * z * k + x;
  o[8] = c + z * z * k;
  return o;
}
const unit = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  v[0] /= l;
  v[1] /= l;
  v[2] /= l;
  return v;
};

/** Two bones from S (l1, l2 long) to T, bent toward pole: E the joint between, W where it ends; d1, d2 the ways they go. */
function reach(S, T, pole, l1, l2, E, W, d1, d2) {
  let [x, y, z] = [T[0] - S[0], T[1] - S[1], T[2] - S[2]];
  let d = Math.hypot(x, y, z) || 1e-3;
  x /= d;
  y /= d;
  z /= d;
  d = clamp(d, Math.abs(l1 - l2) + 0.4, (l1 + l2) * 0.998);
  const along = pole[0] * x + pole[1] * y + pole[2] * z;
  let [px, py, pz] = [pole[0] - x * along, pole[1] - y * along, pole[2] - z * along];
  let pl = Math.hypot(px, py, pz);
  if (pl < 1e-3) {
    [px, py, pz] = [z, 0, -x];
    pl = Math.hypot(px, py, pz) || 1;
  }
  const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const s = Math.sqrt(1 - c * c) / pl;
  d1[0] = x * c + px * s;
  d1[1] = y * c + py * s;
  d1[2] = z * c + pz * s;
  for (let i = 0; i < 3; i++) E[i] = S[i] + d1[i] * l1;
  W[0] = S[0] + x * d;
  W[1] = S[1] + y * d;
  W[2] = S[2] + z * d;
  for (let i = 0; i < 3; i++) d2[i] = (W[i] - E[i]) / l2;
  unit(d2);
}

/**
 * The bones of one figure, written into out from `at`: twelve numbers each (a turn and a shift, row by row), about its
 * own feet. heading: which way it faces (0: south, + toward the east); size: how large.
 */
export function solve(q, F, heading, size, out, at) {
  const R = F.rest;
  const keep = (b, m, j, sy = 1, all = 1) => {
    // p → m · (p − rest) + j, all of it as large as it is
    const r = R[b];
    const o = at + b * 12;
    for (let k = 0; k < 3; k++) {
      const [a, c, d] = [m[k * 3] * all, m[k * 3 + 1] * sy * all, m[k * 3 + 2] * all];
      out[o + k * 4] = a * size;
      out[o + k * 4 + 1] = c * size;
      out[o + k * 4 + 2] = d * size;
      out[o + k * 4 + 3] = (j[k] - (a * r[0] + c * r[1] + d * r[2])) * size;
    }
  };
  const root = euler(M[0], heading, q[Q.ROOT_PITCH], q[Q.ROOT_ROLL]);
  // the hips
  const jh = put(V[0], root, q[Q.HIP_X], R[B.HIPS][1] + q[Q.HIP_Y], q[Q.HIP_Z] + q[Q.ROOT_Z]);
  jh[1] += q[Q.ROOT_Y];
  const mh = mul(M[1], root, euler(M[2], q[Q.HIP_YAW], q[Q.HIP_PITCH], q[Q.HIP_ROLL]));
  keep(B.HIPS, mh, jh);
  const from = (o, m, j, a, b) => {
    put(o, m, R[b][0] - R[a][0], R[b][1] - R[a][1], R[b][2] - R[a][2]);
    o[0] += j[0];
    o[1] += j[1];
    o[2] += j[2];
    return o;
  };
  // the chest, the head
  const jc = from(V[1], mh, jh, B.HIPS, B.CHEST);
  const mc = mul(M[3], mh, euler(M[2], q[Q.CHEST_YAW], q[Q.CHEST_PITCH], q[Q.CHEST_ROLL]));
  keep(B.CHEST, mc, jc);
  const jn = from(V[2], mc, jc, B.CHEST, B.HEAD);
  const mn = mul(M[4], mc, euler(M[2], q[Q.HEAD_YAW], q[Q.HEAD_PITCH], q[Q.HEAD_ROLL]));
  keep(B.HEAD, mn, jn);
  // the eyes: the head's, closed toward their own height
  const lid = 1 - 0.9 * clamp(q[Q.SHUT]);
  keep(B.EYES, mn, from(V[3], mn, jn, B.HEAD, B.EYES), lid);
  // arms
  for (let n = 0; n < 2; n++) {
    const b = n ? B.ARM_R : B.ARM_L;
    const [h, p] = [n ? Q.HAND_R : Q.HAND_L, n ? Q.POLE_R : Q.POLE_L];
    const S = from(V[4], mc, jc, B.CHEST, b);
    const T = put(V[5], mc, q[h] - R[B.CHEST][0], q[h + 1] + F.tall - R[B.CHEST][1], q[h + 2] - R[B.CHEST][2]);
    for (let k = 0; k < 3; k++) T[k] += jc[k];
    const pole = put(V[6], mc, q[p], q[p + 1], q[p + 2]);
    const [E, W, d1, d2] = [V[7], V[8], V[9], V[10]];
    reach(S, T, pole, F.upper, F.fore, E, W, d1, d2);
    const down = put(V[11], mc, 0, -1, 0);
    const ma = mul(M[5], between(M[6], down, d1), mc);
    const mf = mul(M[7], between(M[8], d1, d2), ma);
    keep(b, ma, S);
    keep(b + 1, mf, E);
    keep(b + 2, mf, W, 1, 1 - 0.98 * clamp(q[Q.TUCK] * 1.6 - 0.3));
    // what is in the hand
    const tb = n ? B.TOOL_R : B.TOOL_L;
    const tq = n ? Q.TOOL_R : Q.TOOL_L;
    const grip = put(V[12], mf, 0, -1.5, 0.35);
    for (let k = 0; k < 3; k++) grip[k] += W[k];
    const Y = unit(put(V[13], mc, q[tq], q[tq + 1], q[tq + 2]));
    // its edge down and forward, turned about its length
    const Z = put(V[14], mc, 0, -1, 0.4);
    let k0 = Z[0] * Y[0] + Z[1] * Y[1] + Z[2] * Y[2];
    if (Math.abs(k0) > 0.985) {
      put(Z, mc, 0, 0.2, 1);
      k0 = Z[0] * Y[0] + Z[1] * Y[1] + Z[2] * Y[2];
    }
    for (let k = 0; k < 3; k++) Z[k] -= Y[k] * k0;
    unit(Z);
    const X = V[15];
    X[0] = Y[1] * Z[2] - Y[2] * Z[1];
    X[1] = Y[2] * Z[0] - Y[0] * Z[2];
    X[2] = Y[0] * Z[1] - Y[1] * Z[0];
    const [c, s] = [Math.cos(q[tq + 3]), Math.sin(q[tq + 3])];
    const mt = M[9];
    for (let k = 0; k < 3; k++) {
      const [x, z] = [X[k], Z[k]];
      mt[k * 3] = x * c - z * s;
      mt[k * 3 + 1] = Y[k];
      mt[k * 3 + 2] = z * c + x * s;
    }
    keep(tb, mt, grip);
  }
  // legs
  for (let n = 0; n < 2; n++) {
    const b = n ? B.THIGH_R : B.THIGH_L;
    const f = n ? Q.FOOT_R : Q.FOOT_L;
    const out_ = q[n ? Q.OUT_R : Q.OUT_L];
    const S = from(V[4], mh, jh, B.HIPS, b);
    const toe = q[n ? Q.TOE_R : Q.TOE_L];
    // (the heel up: the ankle goes up and forward over the ball of the foot)
    const T = put(V[5], root, q[f], F.legs[2] + q[f + 1] + Math.max(0, Math.sin(toe)) * 2.6, q[f + 2] + (1 - Math.cos(toe)) * 2.6 + q[Q.ROOT_Z]);
    T[1] += q[Q.ROOT_Y];
    const pole = put(V[6], root, Math.sin(out_) * 0.8 + (n ? -1 : 1) * q[Q.KNEES], 0.15, 1);
    const [E, W, d1, d2] = [V[7], V[8], V[9], V[10]];
    reach(S, T, pole, F.legs[0], F.legs[1], E, W, d1, d2);
    const down = put(V[11], mh, 0, -1, 0);
    const ma = mul(M[5], between(M[6], down, d1), mh);
    const mf = mul(M[7], between(M[8], d1, d2), ma);
    keep(b, ma, S);
    keep(b + 1, mf, E);
    keep(b + 2, mul(M[10], root, euler(M[2], out_, toe, 0)), W);
  }
  keep(B.SPARE, mh, jh);
  const jt = from(V[4], mh, jh, B.HIPS, B.TAIL);
  keep(B.TAIL, mul(M[5], mh, euler(M[2], q[Q.TAIL], q[Q.TAIL_UP], 0)), jt);
}
void BONES;
