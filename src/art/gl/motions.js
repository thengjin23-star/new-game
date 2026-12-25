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
  LAID: 51, // what was in the right hand laid on the ground before them
};
export const POSE = 52;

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

// ── what they are at ──

const L = 1;
const Rt = -1;
/** A hand, and which way its elbow goes (s: 1 their left, -1 their right). */
function hand(q, s, x, y, z, px = 0.7 * s, py = -0.75, pz = -0.15) {
  set(q, s > 0 ? Q.HAND_L : Q.HAND_R, x, y, z);
  set(q, s > 0 ? Q.POLE_L : Q.POLE_R, px, py, pz);
  if (s > 0 || q[Q.TUCK]) q[Q.TUCK] = 0;
}
const point = (q, s, x, y, z, turn = 0) => {
  const at = s > 0 ? Q.TOOL_L : Q.TOOL_R;
  set(q, at, x, y, z);
  q[at + 3] = turn;
};

/** What someone carries about with them, and how it is held: the thing in the right hand, the hand (standing or walking). */
export const CARRIES = {
  cane: (q, F, t, go) => {
    // (the foot of it set down with each step)
    const k = go ? Math.max(0, Math.sin(go * TAU)) : 0;
    hand(q, Rt, -F.sx - 3.4, 22.4 + k * 1.6, 5.6 + k * 2.4);
    point(q, Rt, 0.04, 1, go ? -0.18 + k * 0.3 : -0.06);
  },
  lamp: (q, F, t) => {
    hand(q, Rt, -F.sx - 2.6, 26.5, 8.2);
    point(q, Rt, 0.05 * Math.sin(t * 1.7), 1, 0.05 * Math.cos(t * 1.3));
  },
  fan: (q, F, t) => {
    hand(q, Rt, -1.6, 25.6 + 0.3 * Math.sin(t * 2.4), 7.8);
    point(q, Rt, 0.3, 1, 0.1 + 0.16 * Math.sin(t * 2.4));
  },
  whisk: (q) => {
    // laid in the crook of the other arm
    hand(q, Rt, -1, 23.6, 7.6);
    point(q, Rt, 0.84, 0.52, 0.14);
    hand(q, L, 2.6, 22, 6.6);
  },
};

/** Things people do where they stand (or sit), by the name the world has for it. base: what the legs do; tool: in the hand. */
export const DOES = {
  sit: { sit: true },
  drink: {
    sit: true,
    tool: 'cup',
    pose: (q, F, t) => {
      const up = Math.max(0, Math.sin(t * 0.8)) ** 3;
      hand(q, Rt, lerp(-3.4, -1.6, up), lerp(24, 33.4, up), lerp(8.4, 8.2, up), -0.9, -0.6, 0.1);
      point(q, Rt, 0, 1, lerp(0.05, -0.75, up));
      q[Q.HEAD_PITCH] -= 0.2 * up;
    },
  },
  fish: {
    sit: true,
    tool: 'rod',
    pose: (q, F, t) => {
      hand(q, Rt, -2.6, 22.6, 8.6);
      hand(q, L, 1.2, 21.4, 6.6);
      point(q, Rt, 0.05, 0.5 + 0.015 * Math.sin(t * 1.2), 0.87);
      q[Q.HEAD_PITCH] = -0.12;
    },
  },
  kneel: {
    sit: true,
    pose: (q, F, t) => {
      q[Q.ROOT_Y] += 2.2;
      q[Q.HIP_PITCH] = 0.12;
      q[Q.CHEST_PITCH] = 0.34 + 0.02 * Math.sin(t * 1.4);
      q[Q.HEAD_PITCH] = 0.1;
      hand(q, L, 2.8, 17.6, 8.4);
      hand(q, Rt, -2.8, 17.6, 8.4);
    },
  },
  lie: {
    pose: (q, F, t) => {
      q[Q.ROOT_PITCH] = -1.5;
      q[Q.ROOT_Y] = 4.4;
      q[Q.HEAD_PITCH] = 0.12;
      q[Q.HEAD_YAW] = 0.35;
      q[Q.SHUT] = 1;
      q[Q.CHEST_PITCH] = 0.04 + 0.012 * Math.sin(t * 1.2);
      hand(q, L, F.sx + 5, 21, 1, 1, -0.2, -0.2);
      hand(q, Rt, -2, 23.4, 6);
    },
  },
  wave: {
    pose: (q, F, t) => {
      hand(q, Rt, -F.sx - 5.4 + Math.sin(t * 6) * 2.4, 42.5, 4, -0.8, -0.6, 0.1);
      q[Q.CHEST_ROLL] -= 0.05;
    },
  },
  sweep: {
    tool: 'broom',
    pose: (q, F, t) => {
      const k = Math.sin(t * 3);
      const d = [0.3 * k + 0.1, 0.84, -0.42];
      hand(q, Rt, -2 + k * 1.6, 22.4, 7.6);
      point(q, Rt, ...d);
      hand(q, L, -2 + k * 1.6 + d[0] * 6.4, 22.4 + d[1] * 6.2, 7.6 + d[2] * 6.2 + 1.4);
      q[Q.CHEST_YAW] = -0.16 * k;
      q[Q.CHEST_PITCH] = 0.13;
      q[Q.HEAD_PITCH] = -0.06;
    },
  },
  tell: {
    tool: 'fan',
    pose: (q, F, t) => {
      const f = Math.sin(t * 2.2);
      hand(q, Rt, -4.8 - f * 1.4, 29.6 + f * 1.2, 8.6);
      point(q, Rt, -0.24 + 0.3 * f, 1, 0.12 + 0.2 * Math.cos(t * 2.2));
      hand(q, L, 6.6 + Math.sin(t * 1.3), 24.5 + Math.sin(t * 1.9) * 1.4, 6);
      q[Q.HEAD_YAW] = 0.24 * Math.sin(t * 0.8);
    },
  },
  lantern: {
    tool: 'lantern',
    pose: (q, F, t) => {
      hand(q, Rt, -4, 24.6, 8.4);
      point(q, Rt, -0.12 + 0.03 * Math.sin(t * 2.1), 0.5, 0.87);
    },
  },
  gong: {
    tool: 'lantern',
    toolL: 'clapper',
    pose: (q, F, t) => {
      hand(q, Rt, -4, 24.6, 8.4);
      point(q, Rt, -0.12 + 0.03 * Math.sin(t * 2.1), 0.5, 0.87);
      const hit = Math.max(0, Math.sin(t * 1.3)) ** 24;
      hand(q, L, 5.6 - hit * 1.4, 25.4 + hit * 1.6, 7.4);
      point(q, L, 0.3 + hit * 0.3, 1, 0.1);
    },
  },
  stagger: {
    tool: 'gourd',
    pose: (q, F, t) => {
      const w = Math.sin(t * 1.7);
      q[Q.ROOT_ROLL] = w * 0.1;
      q[Q.CHEST_ROLL] += -w * 0.16;
      q[Q.CHEST_PITCH] += 0.1 + 0.08 * Math.sin(t * 1.1);
      q[Q.HEAD_ROLL] = w * 0.22;
      q[Q.SHUT] = 0.45;
      hand(q, Rt, -F.sx - 3.6, 24, 5.4 + w);
      point(q, Rt, 0.1 * w, 1, 0.1);
      hand(q, L, F.sx + 6, 24 + w * 2, 3);
    },
  },
};

// ── with a blade in hand ──

/**
 * Moments of a fight, each a few numbers: R, L the hands; T the way the blade points; yaw, pitch, roll of the chest (yaw +:
 * the right shoulder forward); hip [x, y, z]; fr, fl the feet [x, z]; two: the left hand on the grip too, so far below the
 * right one (or, on a long shaft, above it: -).
 */
const K = (o) => ({ R: [-6, 21, 5], L: [7, 21, 0], T: [0.1, 0.7, 0.7], turn: 0, yaw: 0, pitch: 0, roll: 0, hip: [0, -1.4, 0], fr: [-3.6, 4.6], fl: [3.6, -4.6], two: 0, bow: 0, pl: [0.7, -0.7, -0.2], pr: [-0.7, -0.75, -0.2], ...o });
const MOMENTS = {
  blade: {
    guard: K({ R: [-3.4, 23.6, 9], L: [7.4, 22.4, -1.6], T: [0.34, 0.72, 0.6], yaw: 0.34, pitch: 0.04 }),
    down: [
      K({ R: [-8.4, 38.5, -1.4], L: [5.6, 25, 7.6], T: [-0.1, 0.5, -0.86], yaw: -0.5, pitch: -0.1, roll: 0.06, hip: [0, -1.2, -1.6], fr: [-3.8, -4], fl: [3.4, 4], pr: [-1, 0.1, 0] }),
      K({ R: [-0.6, 26.4, 12.6], L: [7.6, 22, -3], T: [0.32, 0.02, 0.95], yaw: 0.42, pitch: 0.2, hip: [0, -2.6, 2.8], fr: [-3.4, 8.4], fl: [3.8, -6] }),
      K({ R: [6.2, 18.8, 7.4], L: [7.8, 21, -4.4], T: [0.86, -0.42, 0.3], yaw: 0.72, pitch: 0.26, hip: [0, -2.8, 3], fr: [-3.4, 8.4], fl: [3.8, -6] }),
    ],
    up: [
      K({ R: [6, 18.6, 6.4], L: [7.6, 23, -3], T: [0.88, -0.44, -0.16], yaw: 0.7, pitch: 0.2, hip: [0, -3, 0.6], fr: [-3.4, 7.4], fl: [3.8, -5.4] }),
      K({ R: [-2, 28, 12.8], L: [7, 23, -3], T: [-0.1, 0.24, 0.97], yaw: 0.12, pitch: 0.06, hip: [0, -1.8, 2.4], fr: [-3.4, 8], fl: [3.8, -5.6] }),
      K({ R: [-10.2, 36.4, 3.4], L: [6, 22, 4], T: [-0.6, 0.76, 0.1], yaw: -0.46, pitch: -0.1, hip: [0, -0.8, 2], fr: [-3.4, 7.6], fl: [3.8, -5.6], pr: [-1, -0.2, -0.3] }),
    ],
    heavy: [
      K({ R: [-2.4, 41.4, 7.4], L: [0.4, 40, 8], T: [0.05, 0.5, -0.86], two: 2.6, yaw: -0.12, pitch: -0.24, hip: [0, -0.2, -1.6], fr: [-3.8, -3.6], fl: [3.4, 4], pr: [-1, -0.1, 0.1], pl: [1, -0.1, 0.1] }),
      K({ R: [-1, 22.6, 12.6], L: [0.4, 21, 11], T: [0.04, -0.1, 0.99], two: 2.6, yaw: 0.14, pitch: 0.42, hip: [0, -4.4, 3.4], fr: [-3.8, 9.4], fl: [4, -6.6] }),
      K({ R: [-0.8, 18.4, 10.4], L: [0.4, 18, 9], T: [0.05, -0.56, 0.83], two: 2.6, yaw: 0.16, pitch: 0.5, hip: [0, -5, 3.6], fr: [-3.8, 9.4], fl: [4, -6.6] }),
    ],
  },
  fists: {
    guard: K({ R: [-2.6, 26.6, 7.6], L: [3, 25.4, 10.4], yaw: -0.24, pitch: 0.06, fr: [-3.6, -4.2], fl: [3.6, 4.2] }),
    down: [
      K({ R: [-7, 26, -1.6], L: [3, 26.6, 10], yaw: -0.6, hip: [0, -2, -1], fr: [-3.6, -4.6], fl: [3.6, 4.6] }),
      K({ R: [-0.6, 29.6, 14.4], L: [4.4, 25, 3], yaw: 0.52, pitch: 0.14, hip: [0, -2.4, 3], fr: [-3.4, 7.6], fl: [3.8, -5.6] }),
      K({ R: [-0.6, 29, 13], L: [4.4, 25, 3], yaw: 0.56, pitch: 0.16, hip: [0, -2.4, 3], fr: [-3.4, 7.6], fl: [3.8, -5.6] }),
    ],
    up: [
      K({ R: [-3.4, 26, 8], L: [7, 25.4, -1.6], yaw: 0.56, hip: [0, -2, 0], fr: [-3.4, 6], fl: [3.8, -5] }),
      K({ R: [-4.4, 25, 3], L: [0.6, 29.6, 14.4], yaw: -0.52, pitch: 0.14, hip: [0, -2.4, 3], fr: [-3.8, -5.6], fl: [3.4, 7.6] }),
      K({ R: [-4.4, 25, 3], L: [0.6, 29, 13], yaw: -0.56, pitch: 0.16, hip: [0, -2.4, 3], fr: [-3.8, -5.6], fl: [3.4, 7.6] }),
    ],
    heavy: [
      K({ R: [-4.6, 22.6, 1], L: [4.6, 22.6, 1], pitch: -0.08, hip: [0, -3, -1.6], fr: [-3.8, -4], fl: [3.4, 4] }),
      K({ R: [-2.2, 29.4, 13.6], L: [2.2, 29.4, 13.6], pitch: 0.2, hip: [0, -3, 3.6], fr: [-3.8, 8.6], fl: [4, -6.6] }),
      K({ R: [-3, 29, 12.6], L: [3, 29, 12.6], pitch: 0.22, hip: [0, -3, 3.6], fr: [-3.8, 8.6], fl: [4, -6.6] }),
    ],
  },
  trident: {
    guard: K({ R: [-5.6, 20.6, -1], T: [0.24, 0.26, 0.93], two: -8.6, yaw: -0.5, fr: [-3.8, -4.6], fl: [3.6, 4.6] }),
    down: [
      K({ R: [-6.8, 24, -5.4], T: [0.3, 0.04, 0.95], two: -8.6, yaw: -0.76, pitch: -0.06, hip: [0, -2.4, -2], fr: [-3.8, -5], fl: [3.6, 4.4] }),
      K({ R: [-3.2, 24.6, 6.4], T: [0.1, 0.02, 1], two: -6.6, yaw: 0.2, pitch: 0.18, hip: [0, -3, 3.4], fr: [-3.8, 8.4], fl: [3.8, -6.4] }),
      K({ R: [-3.2, 24, 5.6], T: [0.1, 0.02, 1], two: -6.6, yaw: 0.2, pitch: 0.2, hip: [0, -3, 3.4], fr: [-3.8, 8.4], fl: [3.8, -6.4] }),
    ],
  },
  bow: {
    guard: K({ R: [-3, 22.4, 7], L: [3.4, 22.6, 9.6], T: [0.5, 0.86, 0], yaw: -0.3, bow: 1, fr: [-3.8, -4], fl: [3.4, 4] }),
    down: [
      K({ R: [0.4, 30.6, 11.4], L: [2.4, 31, 13.6], T: [0.12, 1, 0], turn: 0.62, yaw: -0.62, bow: 1, fr: [-3.8, -4.4], fl: [3.4, 4.6] }),
      K({ R: [-6.4, 32.4, 5.6], L: [6.4, 31.4, 12.6], T: [0.12, 1, 0], turn: 0.72, yaw: -0.72, pitch: -0.04, bow: 1, fr: [-3.8, -4.8], fl: [3.4, 5], pr: [-1, 0.1, -0.4] }),
      K({ R: [-9.6, 32.8, 1.6], L: [6.6, 31, 12.4], T: [0.12, 1, 0], turn: 0.72, yaw: -0.74, bow: 1, fr: [-3.8, -4.8], fl: [3.4, 5], pr: [-1, 0.1, -0.4] }),
    ],
  },
  // 靈力 thrown: one palm (the left: the blade is in the right), or both
  cast: {
    one: [
      K({ R: [-9, 20.4, -3.4], L: [4.4, 25, 4.4], T: [-0.3, -0.36, -0.88], yaw: 0.36, pitch: -0.05, hip: [0, -1.8, -1], fr: [-3.6, 3.6], fl: [3.6, -4] }),
      K({ R: [-9.4, 21.4, -4.6], L: [1.2, 31, 14], T: [-0.3, -0.36, -0.88], yaw: -0.4, pitch: 0.12, hip: [0, -2.2, 2.6], fr: [-3.8, -5.4], fl: [3.4, 7.4] }),
    ],
    both: [
      K({ R: [-3.4, 25, 6.6], L: [3.4, 25, 6.6], T: [-0.5, 0.7, 0.4], pitch: 0.05, hip: [0, -2.4, 0], fr: [-3.8, 0.6], fl: [3.8, 0.6] }),
      K({ R: [-9.6, 41.4, 4], L: [9.6, 41.4, 4], T: [-0.5, 0.86, 0], pitch: -0.12, hip: [0, -0.4, 0], fr: [-3.8, 0.6], fl: [3.8, 0.6], pr: [-1, -0.5, 0], pl: [1, -0.5, 0] }),
      K({ R: [-14, 27, 5], L: [14, 27, 5], T: [-0.86, 0.2, 0.4], pitch: 0.02, hip: [0, -1.6, 0], fr: [-3.8, 0.6], fl: [3.8, 0.6] }),
    ],
  },
};
MOMENTS.trident.up = MOMENTS.trident.heavy = MOMENTS.trident.down;
MOMENTS.bow.up = MOMENTS.bow.heavy = MOMENTS.bow.down;
export const BOTH = new Set(['shield', 'bell', 'sun', 'sweep', 'iron', 'mend', 'sandring', 'mirror']);
const kindOf = (arm) => (arm.kind === 'fists' || arm.kind === 'trident' || arm.kind === 'bow' ? arm.kind : 'blade');

/** Between two moments. */
function blend(a, b, k) {
  const m = (x, y) => (Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], k)) : lerp(x, y, k));
  const o = {};
  for (const n in a) o[n] = m(a[n], b[n] ?? a[n]);
  o.two = a.two && b.two ? lerp(a.two, b.two, k) : k > 0.5 ? b.two : a.two;
  return o;
}
/** Put a moment into a pose. go: they are walking the while (the legs left to that). */
function hold(q, F, m, go = false) {
  const tl = Math.hypot(...m.T) || 1;
  const T = [m.T[0] / tl, m.T[1] / tl, m.T[2] / tl];
  hand(q, Rt, ...m.R, ...m.pr);
  const side = m.bow ? L : Rt;
  point(q, side, ...T, m.turn);
  if (m.two) hand(q, L, m.R[0] - T[0] * m.two, m.R[1] - T[1] * m.two, m.R[2] - T[2] * m.two + 0.3, ...m.pl);
  else hand(q, L, ...m.L, ...m.pl);
  q[Q.TUCK] = 0;
  q[Q.CHEST_YAW] = m.yaw * 0.72 + (go ? q[Q.CHEST_YAW] * 0.3 : 0);
  q[Q.CHEST_PITCH] = m.pitch * 0.75 + (go ? q[Q.CHEST_PITCH] * 0.6 : 0);
  q[Q.CHEST_ROLL] = m.roll;
  q[Q.HEAD_YAW] = -m.yaw * 0.9;
  q[Q.HEAD_PITCH] = -0.24 - m.pitch * 0.6;
  q[Q.HEAD_ROLL] = 0;
  if (go) return;
  q[Q.HIP_YAW] = m.yaw * 0.28;
  q[Q.HIP_PITCH] = m.pitch * 0.25;
  q[Q.HIP_ROLL] = 0;
  q[Q.HIP_X] = m.hip[0];
  q[Q.HIP_Y] = m.hip[1];
  q[Q.HIP_Z] = m.hip[2];
  set(q, Q.FOOT_R, m.fr[0], 0, m.fr[1]);
  set(q, Q.FOOT_L, m.fl[0], 0, m.fl[1]);
  q[Q.OUT_R] = -0.35;
  q[Q.OUT_L] = 0.35;
  q[Q.TOE_L] = m.fl[1] < -5 ? 0.35 : 0;
  q[Q.TOE_R] = m.fr[1] < -5 ? 0.35 : 0;
}
const eased = (k) => k * k * (3 - 2 * k);

/** On guard. */
export function guard(q, F, arm, t, go) {
  const m = MOMENTS[kindOf(arm)].guard;
  hold(q, F, m, go);
  const b = Math.sin(t * 2.4);
  q[Q.HAND_R + 1] += b * 0.3;
  if (!m.two) q[Q.HAND_L + 1] -= b * 0.25;
  if (!go) q[Q.HIP_Y] += b * 0.25;
  if (arm.kind === 'heavy') {
    // (a slab of a sword is carried on the shoulder)
    hand(q, Rt, -5.4, 27.4, 6.6);
    point(q, Rt, -0.16, 0.6, -0.78, Math.PI);
  }
}
/** Through a blow: p 0 drawn back … 1 it lands; after 0 … 1 easing back to guard. style: down, up, heavy. */
export function swing(q, F, arm, p, after, style, t, go) {
  const S = MOMENTS[kindOf(arm)];
  const run = S[arm.kind === 'heavy' ? 'heavy' : style] || S.down;
  if (p < 1) {
    // (slow to gather, quick to fall)
    hold(q, F, blend(run[0], run[1], kindOf(arm) === 'bow' ? eased(p) : p ** 2.4), go);
    return;
  }
  const over = 1 - (1 - Math.min(1, after * 3.2)) ** 2;
  const back = eased(clamp((after - 0.4) / 0.6));
  const m = blend(run[1], run[2], over);
  hold(q, F, back > 0 ? blend(m, { ...S.guard, two: m.two && back < 0.5 ? m.two : S.guard.two }, back) : m, go);
}
/** Drawn back for a blow that is coming, and held there, trembling a little at the last. */
export function raised(q, F, arm, p, t, style) {
  const S = MOMENTS[kindOf(arm)];
  const run = S[arm.kind === 'heavy' ? 'heavy' : style] || S.down;
  const k = eased(clamp(p / 0.55));
  const to = kindOf(arm) === 'bow' ? run[1] : run[0];
  hold(q, F, blend(S.guard, to, k), false);
  if (p > 0.7) {
    const j = Math.sin(t * 60) * 0.35;
    q[Q.HAND_R] += j;
    q[Q.HAND_L] += j * 0.6;
  }
}
/** 靈力 gathered (p 0 … 1) and thrown (after 0 … 1). */
export function cast(q, F, arm, both, p, after, go) {
  const S = MOMENTS.cast[both ? 'both' : 'one'];
  let m;
  if (both) m = p < 1 ? blend(S[0], S[1], eased(p)) : blend(S[1], S[2], 1 - (1 - Math.min(1, after * 2)) ** 2);
  else m = p < 1 ? S[0] : blend(S[0], S[1], 1 - (1 - Math.min(1, after * 4)) ** 3);
  if (p < 1 && !both) {
    const k = eased(Math.min(1, p * 1.6));
    m = blend(MOMENTS[kindOf(arm)].guard, S[0], k);
    m.two = 0;
    m.bow = arm.kind === 'bow' ? 1 : 0;
  } else if (arm.kind === 'bow') m = { ...m, bow: 1 };
  hold(q, F, m, go);
}
/** Darting aside: low, leaning the way they go, the arms (and the blade) streaming behind. */
export function dash(q, F, arm) {
  q[Q.HIP_Y] = -3.6;
  q[Q.HIP_PITCH] = 0.3;
  q[Q.CHEST_PITCH] = 0.4;
  q[Q.CHEST_YAW] = 0.3;
  q[Q.HEAD_PITCH] = -0.75;
  q[Q.HEAD_YAW] = -0.25;
  hand(q, Rt, -8, 23, -8.6, -0.6, 0.3, -0.7);
  hand(q, L, 8.4, 25, -8.2, 0.6, 0.3, -0.7);
  point(q, Rt, -0.12, 0.16, -1);
  if (arm.kind === 'bow') point(q, L, 0.2, 0.3, -0.9);
  set(q, Q.FOOT_R, -3.4, 1.4, 11);
  set(q, Q.FOOT_L, 3.4, 3.4, -12);
  q[Q.TOE_L] = 1;
  q[Q.TOE_R] = -0.2;
  q[Q.TUCK] = 0;
}
/** Struck (h 1 … 0): thrown back from the feet, the arms flung out. */
export function reel(q, F, h) {
  if (h <= 0) return;
  q[Q.HIP_Z] -= 3.4 * h;
  q[Q.HIP_Y] -= 1.2 * h;
  q[Q.CHEST_PITCH] -= 0.42 * h;
  q[Q.HEAD_PITCH] += 0.34 * h;
  q[Q.CHEST_ROLL] += 0.1 * h;
  q[Q.HAND_L] += 4 * h;
  q[Q.HAND_L + 1] += 4 * h;
  q[Q.HAND_L + 2] += 2 * h;
  q[Q.HAND_R] -= 4 * h;
  q[Q.HAND_R + 1] += 4 * h;
  q[Q.HAND_R + 2] += 2 * h;
  q[Q.SHUT] = Math.max(q[Q.SHUT], h);
}
/** Dazed: it sways, the head rolling. */
export function dazed(q, F, t) {
  const w = Math.sin(t * 9);
  q[Q.ROOT_ROLL] = 0.09 * w;
  q[Q.HEAD_ROLL] = 0.3 * Math.sin(t * 9 + 0.8);
  q[Q.HEAD_PITCH] = -0.05;
  q[Q.CHEST_PITCH] = 0.18;
  q[Q.SHUT] = 0.7;
  hand(q, L, F.sx + 3.4, 21, 3 + w);
  hand(q, Rt, -F.sx - 3.4, 21, 3 - w);
}
/** Going down (k 0 … 1), and lying there. */
export function fallen(q, F, k, t) {
  const e = k * k;
  DOES.lie.pose(q, F, t);
  q[Q.ROOT_PITCH] = -1.5 * e;
  q[Q.ROOT_Y] = 4.4 * e;
  q[Q.SHUT] = 1;
  const b = 1 - k;
  q[Q.HAND_L] += 2 * b;
  q[Q.HAND_L + 1] += 8 * b;
  q[Q.HAND_R + 1] += 9 * b;
  q[Q.HAND_R] -= 6 * b;
  q[Q.HAND_R + 2] += 4 * b;
}
/** On something that flies: side on to the way it goes, the hands behind. by: sword, boat, wind, talang. */
export function ride(q, F, by, t) {
  const b = Math.sin(t * 2.1);
  q[Q.ROOT_Y] = 0.6 * Math.sin(t * 3.1);
  if (by === 'sword') {
    q[Q.HIP_YAW] = -0.7;
    q[Q.CHEST_YAW] = 0.1;
    q[Q.HEAD_YAW] = 0.52;
    q[Q.HIP_Y] = -1.6 + 0.3 * b;
    q[Q.CHEST_PITCH] = 0.06;
    set(q, Q.FOOT_R, -0.8, 0, -4.8);
    set(q, Q.FOOT_L, 0.8, 0, 5.2);
    q[Q.OUT_R] = -1;
    q[Q.OUT_L] = -0.6;
  } else {
    q[Q.HIP_Y] = -0.8 + 0.3 * b;
    q[Q.CHEST_PITCH] = 0.08;
    set(q, Q.FOOT_R, -3, 0, -1.6);
    set(q, Q.FOOT_L, 3, 0, 2);
  }
  hand(q, L, 1.5, 21.8, -5.6, 0.9, 0.1, -0.35);
  hand(q, Rt, -1.2, 22.8, -6, -0.9, 0.1, -0.35);
}
/** In the water to the breast, an arm over the other. */
export function swim(q, F, t, moving) {
  const v = moving ? 5.4 : 2.2;
  q[Q.CHEST_PITCH] = moving ? 0.5 : 0.12;
  q[Q.HIP_PITCH] = moving ? 0.5 : 0.05;
  q[Q.HEAD_PITCH] = moving ? -0.86 : -0.4;
  for (const s of [1, -1]) {
    const a = t * v + (s > 0 ? 0 : Math.PI);
    if (moving) hand(q, s, s * (F.sx + 1.6), 32 + Math.cos(a) * 8, 5 + Math.sin(a) * 9, s, 0.1, -0.2);
    else hand(q, s, s * (F.sx + 7 + Math.cos(a)), 27.5, 5 + 2 * Math.sin(a), s, -0.2, -0.3);
    set(q, s > 0 ? Q.FOOT_L : Q.FOOT_R, s * 2.6, 2 + 1.5 * Math.sin(a * 1.4), -6 * (moving ? 1 : 0.2) + 4 * Math.cos(a * 1.4));
  }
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
    if (n && q[Q.LAID] > 0.5) {
      // thrown down
      euler(M[2], heading + 1.2, Math.PI / 2, 0);
      const c0 = Math.cos(heading);
      const s0 = Math.sin(heading);
      grip[0] = s0 * 14 - c0 * 9;
      grip[1] = 0.8;
      grip[2] = c0 * 14 + s0 * 9;
      mt.set(M[2]);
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
  // what is under their feet (a mat, a sword that flies)
  const jr = V[16];
  jr[0] = jr[2] = 0;
  jr[1] = q[Q.ROOT_Y] > 0 && q[Q.ROOT_PITCH] === 0 ? q[Q.ROOT_Y] : 0;
  keep(B.SPARE, euler(M[11], heading, 0, 0), jr);
  const jt = from(V[4], mh, jh, B.HIPS, B.TAIL);
  keep(B.TAIL, mul(M[5], mh, euler(M[2], q[Q.TAIL], q[Q.TAIL_UP], 0)), jt);
}
void BONES;
