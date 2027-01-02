// (3.1) How the beasts move: like people (gl/motions.js) each has a pose, a list of numbers, put onto its bones. The bones
// of a beast are a tree — every one turned about its own joint, carried by the one before it — and its legs find their
// own way to where the feet are to be. A foot on the ground stays where it was set down: no paw slides.

import { euler, mul, put, between, unit, reach } from './turns.js';
import { neckIn, neckOut } from '../laoyuan.js';

const TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const eased = (k) => k * k * (3 - 2 * k);

export const MOST = 20; // bones
export const FEET = 8;
/** Where in a pose each number is. */
export const ROOT = 0; // x, y, z, yaw, pitch, roll of the whole body
export const TURN = 6; // yaw, pitch, roll of each bone
export const SWELL = TURN + MOST * 3; // how much larger each is
const FOOT = SWELL + MOST; // x, y, z from where the foot stands at rest, + the heel up
export const LOOSE = FOOT + FEET * 4; // 0: the feet on the ground … 1: carried along with the body
export const APART = LOOSE + 1; // 0: whole … 1: fallen into its pieces, each lying where F.heap says
export const STRETCH = APART + 1; // (F.crane) how much longer the neck is than at rest; −1: none of it out of the shell
export const BEAST_POSE = STRETCH + 1;

/** Turn a bone by so much more. */
export const turn = (q, b, yaw = 0, pitch = 0, roll = 0) => {
  const o = TURN + b * 3;
  q[o] += yaw;
  q[o + 1] += pitch;
  q[o + 2] += roll;
};
export const swell = (q, b, k) => {
  q[SWELL + b] += k;
};
export const step = (q, n, x = 0, y = 0, z = 0, toe = 0) => {
  const o = FOOT + n * 4;
  q[o] += x;
  q[o + 1] += y;
  q[o + 2] += z;
  q[o + 3] += toe;
};
export const body = (q, x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0) => {
  q[0] += x;
  q[1] += y;
  q[2] += z;
  q[3] += yaw;
  q[4] += pitch;
  q[5] += roll;
};

// ── four legs ── (gl/beasts.js quad: which bone is which)
const [HIPS, BELLY, CHEST, NECK, HEAD, JAW, TAIL, TAIL2] = [2, 0, 1, 3, 4, 5, 6, 7];
const [FL, FR, BL, BR] = [0, 1, 2, 3];

/** How much ground a whole stride covers. v: how fast, for its size; F.pace: where it breaks from a walk to a trot, to a run. */
function strideFor(F, v) {
  const [a, b] = F.pace;
  return v < a ? lerp(0.95, 1.25, v / a) * F.long : v < b ? lerp(1.3, 1.9, (v - a) / (b - a)) * F.long : lerp(2.2, 3.3, clamp((v - b) / b)) * F.long;
}
const gaitOf = (F, v) => (F.hops ? 'hop' : v < F.pace[0] ? 'walk' : v < F.pace[1] ? 'trot' : 'run');

const QUAD = {
  stride: strideFor,
  gait: gaitOf,
  /** Standing: it breathes, looks about, moves its tail. */
  rest(q, F, t, seed) {
    const b = Math.sin(t * F.breath + seed);
    swell(q, CHEST, 0.008 + 0.012 * b);
    swell(q, BELLY, 0.01 * b);
    body(q, 0.25 * Math.sin(t * 0.31 + seed), -0.12 * F.leg * 0.04 * (1 - b), 0);
    const w = Math.sin(t * 0.43 + seed * 3);
    const look = clamp(w * 2.6, -1, 1) * smooth(0.1, 0.6, Math.abs(w));
    turn(q, NECK, 0.16 * look, 0.03 * b);
    turn(q, HEAD, 0.34 * look, 0.04 * Math.sin(t * 0.9 + seed), 0.05 * look);
    const s = Math.sin(t * F.wag + seed);
    turn(q, TAIL, 0.16 * s, 0.03 * b);
    turn(q, TAIL2, 0.24 * Math.sin(t * F.wag + seed - 0.9));
    // (a toad's throat)
    if (F.throat) swell(q, JAW, F.throat * (0.5 + 0.5 * Math.sin(t * 6 + seed)) * smooth(-0.4, 0.2, Math.sin(t * 0.7 + seed)));
  },
  /** Head down in the grass, and up again now and then to look. */
  graze(q, F, t, seed) {
    const k = smooth(-0.55, -0.15, Math.sin(t * 0.33 + seed * 2));
    const n = Math.sin(t * 5.2 + seed) * 0.05;
    turn(q, NECK, 0.14 * Math.sin(t * 0.5 + seed) * k, F.graze[0] * k);
    turn(q, HEAD, 0, F.graze[1] * k + n * k);
    turn(q, JAW, 0, k * Math.max(0, n) * 3);
    body(q, 0, -0.5 * k, 0, 0, 0.05 * k);
    if (F.graze[2]) turn(q, CHEST, 0, F.graze[2] * k);
  },
  /** ph: how far through the stride; v: how fast, for its size. */
  go(q, F, ph, v, gait) {
    const L = strideFor(F, v);
    const h = F.leg;
    if (gait === 'hop') return bound(q, F, ph, L);
    const run = gait === 'run';
    const share = run ? 0.34 : gait === 'trot' ? 0.48 : 0.62;
    const reach_ = Math.min((L * share) / 2, F.long * (run ? 0.42 : 0.3));
    const duty = Math.min(share, (2 * reach_) / L);
    const off = run ? [0.52, 0.64, 0, 0.12] : gait === 'trot' ? [0, 0.5, 0.5, 0] : [0.25, 0.75, 0, 0.5];
    const lift = h * (run ? 0.36 : gait === 'trot' ? 0.26 : 0.16) * F.lift;
    for (let n = 0; n < 4; n++) {
      const p = (ph + off[n]) % 1;
      const at = run ? (n < 2 ? 0.1 : 0.06) * F.long : 0;
      if (p < duty) {
        const u = p / duty;
        step(q, n, 0, 0, at + reach_ - 2 * reach_ * u, u > 0.7 ? (u - 0.7) * 1.6 : 0);
      } else {
        const u = (p - duty) / (1 - duty);
        const e = u * u * (3 - 2 * u);
        step(q, n, 0, Math.sin(Math.PI * u ** 0.85) * lift * (n < 2 ? 1.12 : 1), at - reach_ + 2 * reach_ * e, lerp(1.1, -0.15, smooth(0.15, 0.8, u)));
      }
      // (a running beast sets its feet nearly in a line)
      step(q, n, (n % 2 ? 1 : -1) * F.legs[n].x * (run ? 0.3 : 0.14));
    }
    const c = Math.cos(ph * TAU);
    const s = Math.sin(ph * TAU);
    if (run) {
      // gathered, and stretched out
      const g = Math.cos((ph - 0.16) * TAU); // + the hind feet coming under
      body(q, 0, h * (0.05 + 0.1 * Math.sin((ph - 0.3) * TAU)), 0, 0, 0.1 * Math.cos((ph - 0.42) * TAU) * F.flex);
      turn(q, HIPS, 0, 0.26 * g * F.flex);
      turn(q, CHEST, 0, 0.16 * g * F.flex);
      turn(q, NECK, 0, 0.16 - 0.2 * g * F.flex);
      turn(q, HEAD, 0, -0.14 + 0.1 * g * F.flex);
      turn(q, TAIL, 0.05 * s, F.stream + 0.14 * g);
      turn(q, TAIL2, 0.09 * s, -0.18 * g);
    } else {
      const c2 = Math.cos((ph - 0.08) * 2 * TAU);
      const k = gait === 'trot' ? 1 : 0.45;
      body(q, 0.2 * s * k, h * 0.035 * c2 * k, 0, 0.02 * c, 0, 0.035 * s);
      turn(q, HIPS, -0.07 * c, 0, 0.05 * c);
      turn(q, CHEST, 0.06 * c, 0, -0.05 * s);
      turn(q, NECK, -0.04 * c, 0.05 * c2 * k + F.low * 0.5);
      turn(q, HEAD, 0, -0.05 * c2 * k - F.low * 0.3);
      turn(q, TAIL, 0.12 * s, F.stream * 0.35 + 0.04 * c2);
      turn(q, TAIL2, 0.2 * Math.sin(ph * TAU - 0.9));
    }
  },
  /** The head turned toward something: how far round (+ its left). */
  gaze(q, F, a) {
    turn(q, CHEST, 0.12 * a);
    turn(q, NECK, 0.42 * a);
    turn(q, HEAD, 0.38 * a, 0, -0.08 * a);
  },
  act: quadAct,
};

/** By leaps, both hind feet together (a hare). */
function bound(q, F, ph, L) {
  const h = F.leg;
  const air = ph > 0.18 && ph < 0.72 ? Math.sin(((ph - 0.18) / 0.54) * Math.PI) : 0;
  body(q, 0, h * 0.75 * air, 0, 0, -0.32 * Math.cos(clamp((ph - 0.1) / 0.7) * Math.PI) * (air > 0 ? 1 : 0.5));
  q[LOOSE] = clamp(air * 2.4);
  for (const n of [BL, BR]) step(q, n, 0, 0, lerp(0.34, -0.36, smooth(0, 0.3, ph)) * L * 0.4 + (ph > 0.7 ? smooth(0.7, 1, ph) * L * 0.28 : 0), ph < 0.3 ? ph * 2.4 : 0);
  for (const n of [FL, FR]) step(q, n, 0, h * 0.2 * air, lerp(-0.1, 0.3, smooth(0.2, 0.7, ph)) * L * 0.4);
  turn(q, HIPS, 0, 0.3 * Math.cos(ph * TAU));
  turn(q, NECK, 0, 0.12 * Math.cos(ph * TAU));
}

/**
 * In a fight. o: { state, t (the fight's clock), st (how long so), p (0…1 gathering itself), after (0…1 after the blow),
 * shape, fx (of the move it is at, or has just made), left (which paw), q (0…1 through a leap), struck (1…0), low, moving }
 */
function quadAct(q, F, o) {
  if (F.ape && apeAct(q, F, o)) return;
  if (F.crane && craneAct(q, F, o)) return;
  const h = F.leg;
  const { state, t, p = 0, after = 0, shape, fx } = o;
  const tremble = p > 0.72 ? Math.sin(t * 62) * 0.16 : 0;
  const crouch = (k, back = 0.35) => {
    body(q, 0, -h * 0.34 * k, 0, 0, 0.05 * k);
    turn(q, HIPS, 0, -back * 0.3 * k);
    turn(q, NECK, 0, 0.34 * k);
    turn(q, HEAD, 0, -0.3 * k);
  };
  const guard = (k = 1) => {
    // low, the head between the shoulders, the teeth showing
    body(q, 0, -h * 0.1 * k, 0);
    turn(q, NECK, 0, F.stoop * k);
    turn(q, HEAD, 0, -F.stoop * 0.7 * k);
    turn(q, JAW, 0, (0.14 + 0.05 * Math.sin(t * 7)) * k);
    turn(q, TAIL, 0.1 * Math.sin(t * 5) * k, 0.18 * k);
  };
  const paws = fx === 'claw' && !F.horned;
  switch (state) {
    case 'windup': {
      const k = eased(clamp(p / 0.6));
      if (shape === 'leap') {
        crouch(k * 1.15);
        body(q, tremble, 0, -h * 0.2 * k);
        turn(q, TAIL, 0.3 * Math.sin(t * 16) * k, 0.2 * k);
        turn(q, JAW, 0, 0.25 * k);
        for (const n of [BL, BR]) step(q, n, 0, 0, h * 0.12 * k);
        for (const n of [FL, FR]) step(q, n, 0, 0, h * 0.16 * k);
      } else if (shape === 'fan' && paws) {
        // a paw drawn up and back
        const n = o.left ? FL : FR;
        const s = o.left ? 1 : -1;
        body(q, -s * h * 0.08 * k + tremble, h * 0.04 * k, -h * 0.12 * k, 0, -0.16 * k, -s * 0.08 * k);
        turn(q, CHEST, s * 0.16 * k, -0.1 * k);
        step(q, n, s * h * 0.34 * k, h * 0.95 * k, h * 0.42 * k, 0.9 * k);
        turn(q, NECK, 0, 0.12 * k);
        turn(q, JAW, 0, 0.42 * k);
      } else if (shape === 'fan' && (fx === 'breath' || fx === 'frostbreath' || fx === 'spray')) {
        // filling its chest, the head drawn high
        body(q, tremble, 0, -h * 0.16 * k, 0, -0.08 * k);
        swell(q, CHEST, 0.16 * k);
        turn(q, NECK, 0, -0.42 * k);
        turn(q, HEAD, 0, 0.2 * k);
        turn(q, JAW, 0, 0.2 * k);
      } else if (shape === 'fan') {
        body(q, tremble, -h * 0.08 * k, -h * 0.2 * k);
        turn(q, NECK, 0, F.horned ? 0.5 * k : -0.24 * k);
        turn(q, HEAD, 0, F.horned ? 0.42 * k : 0.12 * k);
        turn(q, JAW, 0, F.horned ? 0.08 : 0.62 * k);
        turn(q, CHEST, 0, 0.06 * k);
      } else if (shape === 'call') howl(q, F, k, t);
      else if (shape === 'ring' && fx === 'roar') {
        crouch(0.5 * k);
        swell(q, CHEST, 0.12 * k);
        turn(q, NECK, 0, -0.1 * k);
      } else {
        // reared: both forefeet off the ground, to come down on it
        body(q, tremble, h * 0.22 * k, -h * 0.24 * k, 0, -0.62 * k);
        turn(q, NECK, 0, 0.26 * k);
        turn(q, HEAD, 0, 0.16 * k);
        turn(q, JAW, 0, 0.3 * k);
        for (const [n, s] of [[FL, 1], [FR, -1]]) step(q, n, 0, h * (1.02 + 0.1 * s * Math.sin(t * 9)) * k, h * 0.16 * k, 1.1 * k);
      }
      break;
    }
    case 'leap': {
      const u = o.q ?? 0.5;
      const up = Math.sin(u * Math.PI);
      q[LOOSE] = clamp(up * 3);
      body(q, 0, h * 0.62 * up, 0, 0, lerp(-0.3, 0.34, u));
      turn(q, HIPS, 0, lerp(-0.34, 0.3, u));
      for (const n of [FL, FR]) step(q, n, 0, h * lerp(0.34, 0.05, u), h * lerp(0.62, 0.78, u), lerp(0.2, -0.2, u));
      for (const n of [BL, BR]) step(q, n, 0, h * lerp(-0.1, 0.24, u), h * lerp(-0.72, 0.36, u), lerp(1.3, 0.3, u));
      turn(q, NECK, 0, lerp(0.1, -0.12, u));
      turn(q, HEAD, 0, lerp(0.1, -0.2, u));
      turn(q, JAW, 0, F.horned ? 0.1 : 0.62);
      turn(q, TAIL, 0, F.stream);
      break;
    }
    case 'hop': {
      // a short leap to one side, or back
      const up = Math.sin((o.q ?? 0.5) * Math.PI);
      q[LOOSE] = clamp(up * 2);
      body(q, 0, h * 0.3 * up, 0, 0, -0.08 * up);
      for (const n of [FL, FR, BL, BR]) step(q, n, 0, h * 0.16 * up, (n < 2 ? 0.1 : -0.1) * h * up, 0.4 * up);
      guard(0.6);
      break;
    }
    case 'recover': {
      const back = 1 - eased(clamp((after - 0.25) / 0.75));
      if (shape === 'leap') {
        body(q, 0, -h * 0.26 * back, h * 0.1 * back, 0, 0.08 * back);
        for (const n of [FL, FR]) step(q, n, 0, 0, h * 0.24 * back);
        guard(0.6);
      } else if (shape === 'fan' && paws) {
        const n = o.left ? FL : FR;
        const s = o.left ? 1 : -1;
        const cut = 1 - (1 - clamp(after * 5)) ** 2;
        body(q, 0, -h * 0.1 * back, h * 0.14 * back, 0, 0.1 * back, s * 0.06 * back);
        turn(q, CHEST, -s * 0.2 * back * cut, 0.08 * back);
        step(q, n, lerp(s * h * 0.34, -s * h * 0.3, cut) * back, h * 0.95 * (1 - cut) * back, h * lerp(0.42, 0.66, cut) * back);
        turn(q, JAW, 0, 0.5 * back);
      } else if (shape === 'fan' && (fx === 'breath' || fx === 'frostbreath' || fx === 'spray')) {
        body(q, Math.sin(t * 40) * 0.12 * back, -h * 0.08 * back, h * 0.1 * back);
        turn(q, NECK, 0.12 * Math.sin(t * 6) * back, 0.2 * back);
        turn(q, HEAD, 0, -0.16 * back);
        turn(q, JAW, 0, 0.8 * back);
      } else if (shape === 'fan') {
        const snap = 1 - (1 - clamp(after * 6)) ** 2;
        body(q, 0, -h * 0.06 * back, h * 0.34 * back * snap, 0, 0.06 * back);
        turn(q, NECK, 0, lerp(-0.2, F.horned ? -0.36 : 0.22, snap) * back);
        turn(q, HEAD, 0, (F.horned ? -0.4 : -0.16) * snap * back);
        turn(q, JAW, 0, lerp(0.62, 0.02, clamp(after * 8)) * (F.horned ? 0.2 : 1));
      } else if (shape === 'ring' && fx === 'roar') roar(q, F, back, t);
      else if (shape === 'call') howl(q, F, back, t);
      else {
        body(q, 0, -h * 0.22 * back, h * 0.06 * back, 0, 0.1 * back);
        turn(q, NECK, 0, 0.12 * back);
      }
      break;
    }
    case 'howl':
      howl(q, F, eased(clamp(o.st / 0.25)), t);
      break;
    case 'roar':
      roar(q, F, eased(clamp(o.st / 0.2)), t);
      break;
    case 'notice':
      // stock still, the head up
      turn(q, NECK, 0, -0.2);
      turn(q, HEAD, 0, 0.12);
      break;
    case 'stun': {
      const w = Math.sin(t * 9);
      body(q, w * 0.5, -h * 0.1, 0, 0, 0, 0.09 * w);
      turn(q, NECK, 0.12 * Math.sin(t * 9 + 0.6), 0.3);
      turn(q, HEAD, 0, 0.12, 0.24 * Math.sin(t * 9 + 1));
      break;
    }
    case 'dead': {
      const k = eased(clamp(o.st / 0.4));
      const s = o.left ? 1 : -1;
      q[LOOSE] = k;
      body(q, 0, (F.lies - F.bones[0][1]) * k, 0, 0, 0, s * 1.42 * k);
      turn(q, NECK, 0, 0.2 * k, -s * 0.16 * k);
      turn(q, HEAD, 0, 0.1 * k, -s * 0.1 * k);
      turn(q, JAW, 0, 0.16 * k);
      for (let n = 0; n < 4; n++) step(q, n, 0, h * 0.14 * k, (n < 2 ? 0.16 : -0.16) * h * k * (n % 2 ? 1 : 0.4), 0.6 * k);
      turn(q, TAIL, 0, 0.4 * k);
      break;
    }
    default:
      if (o.guard) guard(o.moving ? 0.5 : 1);
  }
  const hit = o.struck || 0;
  if (hit > 0 && state !== 'dead') {
    body(q, 0, -h * 0.06 * hit, -h * 0.26 * hit, 0, -0.06 * hit);
    turn(q, NECK, (o.left ? 1 : -1) * 0.34 * hit, -0.2 * hit);
    turn(q, HEAD, 0, -0.2 * hit, 0.2 * hit);
    turn(q, JAW, 0, 0.3 * hit);
  }
}
/**
 * What an ape does its own way: it gets up on its hind legs, swings an arm, beats its breast. (Its arms are the first two of
 * its legs.) True: this was all.
 */
function apeAct(q, F, o) {
  const { state, t, p = 0, after = 0, shape, fx } = o;
  const [h, A] = [F.leg, F.arm];
  const s = o.left ? 1 : -1;
  const n = o.left ? FL : FR;
  const other = o.left ? FR : FL;
  const stand = (k) => {
    body(q, 0, h * 0.22 * k, h * 0.1 * k, 0, -0.72 * k);
    turn(q, NECK, 0, 0.3 * k);
    turn(q, HEAD, 0, 0.36 * k);
  };
  const hang = (m, k, sw = 0) => step(q, m, (m === FL ? 1 : -1) * A * 0.06 * k, A * 0.42 * k, (-0.16 + sw) * A * k, 0.7 * k);
  if ((state === 'windup' && shape === 'ring' && fx === 'roar') || state === 'roar' || state === 'howl' || (state === 'recover' && shape === 'ring' && fx === 'roar')) {
    const k = state === 'windup' ? eased(clamp(p / 0.35)) : state === 'recover' ? 1 - eased(clamp((after - 0.3) / 0.7)) : eased(clamp(o.st / 0.2));
    stand(k);
    for (const [m, e] of [[FL, 1], [FR, -1]]) {
      const b = Math.max(0, Math.sin(t * 17 + (e > 0 ? 0 : Math.PI)));
      step(q, m, -e * A * (0.2 + 0.05 * b) * k, A * (0.92 - 0.06 * b) * k, A * (-0.02 + 0.2 * (1 - b)) * k, 1.3 * k);
    }
    turn(q, HEAD, 0, -0.45 * k);
    turn(q, JAW, 0, 0.8 * k);
    swell(q, CHEST, 0.05 * k);
    return true;
  }
  const arm = shape === 'fan' || shape === 'shot';
  if (state === 'windup' && (arm || shape === 'zone' || shape === 'ring' || shape === 'call')) {
    const k = eased(clamp(p / 0.6));
    stand(arm ? 0.6 * k : k);
    const shake = p > 0.72 ? Math.sin(t * 60) * 0.2 : 0;
    if (arm) {
      // one arm up and back over the shoulder
      step(q, n, s * A * 0.1 * k + shake, A * (fx === 'claw' ? 1.02 : 1.24) * k, -A * 0.34 * k, 0.6 * k);
      hang(other, 0.3 * k, 0.5);
      turn(q, CHEST, s * 0.34 * k, 0, 0);
    } else for (const m of [FL, FR]) step(q, m, (m === FL ? -1 : 1) * A * 0.12 * k + shake, A * 1.36 * k, -A * 0.12 * k, 0.5 * k);
    turn(q, JAW, 0, 0.4 * k);
    return true;
  }
  if (state === 'recover' && (arm || shape === 'zone' || shape === 'ring' || shape === 'call')) {
    const back = 1 - eased(clamp((after - 0.3) / 0.7));
    const cut = 1 - (1 - clamp(after * 6)) ** 2;
    if (arm) {
      body(q, 0, -h * 0.14 * back, h * 0.3 * back * cut, 0, 0.12 * back * cut);
      turn(q, CHEST, -s * 0.36 * back * cut);
      step(q, n, -s * A * (fx === 'claw' ? 0.5 : 0.16) * back * cut, A * lerp(1.1, 0.02, cut) * back, A * lerp(-0.2, 0.46, cut) * back, 0.5 * (1 - cut) * back);
    } else {
      body(q, 0, -h * 0.2 * back * cut, h * 0.14 * back, 0, lerp(-0.6, 0.16, cut) * back);
      for (const m of [FL, FR]) step(q, m, (m === FL ? -1 : 1) * A * 0.1 * back, A * lerp(1.3, 0, cut) * back, A * lerp(0, 0.3, cut) * back);
    }
    turn(q, JAW, 0, 0.6 * back);
    return true;
  }
  return false;
}
/**
 * What 老黿 does its own way (art/laoyuan.js): its neck into the shell, and out of it longer than its back — and there it stays,
 * if it has hold of something (o.rec: how long it stands there; o.far: how far off its teeth are to be); shut up and
 * spinning (o.shut, o.spin); lying by its flower, a stone; going, its head drawn in. True: this was all.
 */
function craneAct(q, F, o) {
  const { state, t, p = 0, fx } = o;
  const h = F.leg;
  /** Neck, head and legs in under the shell, so far, and the shell down on the ground. */
  const shut = (k, neck = -0.94) => {
    q[STRETCH] = neck * k;
    for (const b of [HEAD, JAW]) swell(q, b, -0.34 * k);
    q[LOOSE] = Math.max(q[LOOSE], k);
    F.legs.forEach((g, n) => step(q, n, -g.ball[0] * 0.46 * k, h * 0.62 * k, -g.ball[2] * 0.42 * k));
    body(q, 0, -h * 0.42 * k, 0);
    turn(q, TAIL, 0, -0.5 * k);
  };
  const straight = (k) => {
    for (const b of [NECK, HEAD]) for (const i of [0, 2]) q[TURN + b * 3 + i] *= 1 - k;
  };
  if (fx === 'snap' && state === 'windup') {
    const k = neckIn(p);
    straight(k);
    q[STRETCH] = -0.86 * k;
    for (const b of [HEAD, JAW]) swell(q, b, -0.2 * k);
    body(q, p > 0.72 ? Math.sin(t * 62) * 0.16 : 0, -h * 0.12 * k, -h * 0.34 * k, 0, -0.05 * k);
    turn(q, NECK, 0, 0.3 * k);
    turn(q, HEAD, 0, -0.26 * k);
    turn(q, JAW, 0, 0.4 * k);
    return true;
  }
  if (fx === 'snap' && state === 'recover') {
    const out = neckOut(o.st, o.rec);
    straight(out);
    const on = h * 0.3 * out;
    // (so long that its teeth are where they have bitten)
    const long = (o.far || 88) / F.scale - F.snout - F.bones[NECK][2] - on;
    q[STRETCH] = Math.max(-0.6, Math.min(1.9, long / F.craneLong - 1)) * out;
    // (let go at last: in again, quickly)
    const pull = o.rec > 1.2 && out > 0.5 ? 1 : 0;
    body(q, 0, -h * 0.06 * out, on - h * 0.12 * pull * Math.abs(Math.sin(t * 5)));
    turn(q, NECK, 0.05 * Math.sin(t * 11) * pull, 0.5 * out);
    turn(q, HEAD, 0, -0.42 * out, 0.2 * Math.sin(t * 9) * pull);
    turn(q, JAW, 0, 0.9 * (1 - clamp(o.st * 9)) + 0.16 * out);
    return true;
  }
  if (fx === 'spin' && (state === 'windup' || state === 'leap' || state === 'recover')) {
    const k = o.shut ?? 1;
    straight(k);
    shut(k);
    body(q, 0, state === 'leap' ? h * 0.1 * Math.abs(Math.sin(t * 23)) : 0, 0, o.spin || 0, 0.05 * Math.sin(t * 17) * k, 0.06 * Math.cos(t * 15) * k);
    return true;
  }
  if (state === 'lie') {
    straight(1);
    shut(0.8, -0.5);
    turn(q, NECK, 0, 0.52 + 0.03 * Math.sin(t * 0.9));
    turn(q, HEAD, 0, -0.3);
    return true;
  }
  if (state === 'yield' || state === 'leave') {
    straight(1);
    q[STRETCH] = -0.72;
    return true;
  }
  return false;
}
function howl(q, F, k, t) {
  const h = F.leg;
  body(q, 0, -h * 0.03 * k, -h * 0.08 * k, 0, -0.12 * k);
  turn(q, HIPS, 0, 0.1 * k);
  turn(q, NECK, 0, -0.62 * k);
  turn(q, HEAD, 0.04 * Math.sin(t * 3) * k, -0.62 * k);
  turn(q, JAW, 0, (0.36 + 0.04 * Math.sin(t * 22)) * k);
  turn(q, TAIL, 0, 0.2 * k);
}
function roar(q, F, k, t) {
  const h = F.leg;
  body(q, Math.sin(t * 50) * 0.22 * k, -h * 0.14 * k, h * 0.08 * k);
  for (const [n, s] of [[FL, 1], [FR, -1], [BL, 1], [BR, -1]]) step(q, n, s * h * 0.08 * k);
  turn(q, NECK, 0, -0.06 * k);
  turn(q, HEAD, 0, -0.3 * k);
  turn(q, JAW, 0, 0.86 * k);
  turn(q, TAIL, 0, 0.5 * k);
}

export const GAITS = { quad: QUAD };

// ── from a pose to the bones ──

const M = Array.from({ length: MOST }, () => new Float64Array(9));
const J = Array.from({ length: MOST }, () => new Float64Array(3));
const W = Array.from({ length: 8 }, () => new Float64Array(9));
const V = Array.from({ length: 12 }, () => new Float64Array(3));

/**
 * The bones of one beast, written into out from `at` (as gl/motions.js solve does for a person). F.bones: [x, y, z, the bone
 * it hangs from]; F.legs: [{ up, lo, foot (or -1), pole }], their lengths and ways worked out by `boned`.
 */
export function solveBeast(q, F, heading, slope, size, out, at) {
  const R = F.bones;
  // (going uphill it leans back with the ground, its feet and all)
  const H = euler(W[0], heading, -slope, 0);
  const keep = (b, m, j, k = 1) => {
    const r = R[b];
    const o = at + b * 12;
    for (let i = 0; i < 3; i++) {
      const [a, c, d] = [m[i * 3] * k, m[i * 3 + 1] * k, m[i * 3 + 2] * k];
      out[o + i * 4] = a * size;
      out[o + i * 4 + 1] = c * size;
      out[o + i * 4 + 2] = d * size;
      out[o + i * 4 + 3] = (j[i] - (a * r[0] + c * r[1] + d * r[2])) * size;
    }
  };
  // the body, and whatever hangs from it, each after the one it hangs from
  const root = mul(W[1], H, euler(W[2], q[3], q[4], q[5]));
  put(J[0], H, R[0][0] + q[0], R[0][1] + q[1], R[0][2] + q[2]);
  for (let b = 0; b < R.length; b++) {
    if (F.limb[b]) continue;
    const a = R[b][3];
    const T = euler(W[2], q[TURN + b * 3], q[TURN + b * 3 + 1], q[TURN + b * 3 + 2]);
    if (b === 0) mul(M[0], root, T);
    else {
      // ((3.2) at the end of a neck that is longer than it was)
      const k = F.crane && a === NECK ? 1 + q[STRETCH] : 1;
      put(J[b], M[a], (R[b][0] - R[a][0]) * k, (R[b][1] - R[a][1]) * k, (R[b][2] - R[a][2]) * k);
      for (let i = 0; i < 3; i++) J[b][i] += J[a][i];
      mul(M[b], M[a], T);
    }
    keep(b, F.crane && b === NECK && q[STRETCH] ? longer(W[7], M[b], F.craneWay, q[STRETCH]) : M[b], J[b], 1 + q[SWELL + b]);
  }
  const loose = q[LOOSE];
  for (let n = 0; n < F.legs.length; n++) {
    const g = F.legs[n];
    const a = R[g.up][3];
    const [S, T, E, Z, d1, d2, P] = V;
    put(S, M[a], R[g.up][0] - R[a][0], R[g.up][1] - R[a][1], R[g.up][2] - R[a][2]);
    for (let i = 0; i < 3; i++) S[i] += J[a][i];
    const o = FOOT + n * 4;
    // where the end of the limb is to be: on the ground … or going along with the body
    const toe = q[o + 3];
    const [c, s] = [Math.cos(toe), Math.sin(toe)];
    // (the heel comes up and forward over the ball of the foot)
    const [ux, uy, uz] = [g.heel[0], g.heel[1] * c - g.heel[2] * s, g.heel[1] * s + g.heel[2] * c];
    const [x, y, z] = [g.ball[0] + q[o] + ux, g.ball[1] + q[o + 1] + uy, g.ball[2] + q[o + 2] + uz];
    put(T, H, x, y, z);
    if (loose > 0) {
      put(P, M[0], x - R[0][0], y - R[0][1], z - R[0][2]);
      for (let i = 0; i < 3; i++) T[i] += (P[i] + J[0][i] - T[i]) * loose;
    }
    const pole = put(V[7], M[a], g.pole[0], g.pole[1], g.pole[2]);
    reach(S, T, pole, g.l1, g.l2, E, Z, d1, d2);
    const w1 = put(V[8], M[a], g.d1[0], g.d1[1], g.d1[2]);
    const ma = mul(M[g.up], between(W[3], w1, d1, pole), M[a]);
    keep(g.up, ma, S);
    const w2 = put(V[9], ma, g.d2[0], g.d2[1], g.d2[2]);
    const mf = mul(M[g.lo], between(W[4], w2, d2, pole), ma);
    keep(g.lo, mf, E);
    if (g.foot >= 0) {
      euler(W[5], 0, toe, 0);
      if (loose > 0.5) mul(W[6], root, W[5]);
      else mul(W[6], H, W[5]);
      M[g.foot].set(W[6]);
      keep(g.foot, W[6], Z);
    }
  }
  if (F.heap && q[APART] > 0.001) apart(q[APART], F, H, size, out, at);
}

/** m, but so much longer along a (as its bone is shaped). */
function longer(out, m, a, s) {
  for (let i = 0; i < 3; i++) {
    const along = (m[i * 3] * a[0] + m[i * 3 + 1] * a[1] + m[i * 3 + 2] * a[2]) * s;
    for (let c = 0; c < 3; c++) out[i * 3 + c] = m[i * 3 + c] + along * a[c];
  }
  return out;
}

/** Its pieces, falling one after another to where each is to lie. F.heap[b]: { c: its middle, to, turn: [yaw, pitch, roll], late } */
function apart(k, F, H, size, out, at) {
  const [T, R2, P, Z] = [W[3], W[4], V[0], V[1]];
  for (let b = 0; b < F.heap.length; b++) {
    const h = F.heap[b];
    if (!h) continue;
    const u = clamp((k * 1.35 - h.late * 0.35));
    if (u <= 0) continue;
    const e = u * u;
    const o = at + b * 12;
    mul(T, H, euler(R2, h.turn[0], h.turn[1], h.turn[2]));
    put(P, H, h.to[0], h.to[1], h.to[2]);
    // where its middle is now
    for (let i = 0; i < 3; i++) Z[i] = out[o + i * 4] * h.c[0] + out[o + i * 4 + 1] * h.c[1] + out[o + i * 4 + 2] * h.c[2] + out[o + i * 4 + 3];
    for (let c = 0; c < 3; c++) {
      let l = 0;
      for (let i = 0; i < 3; i++) {
        T[i * 3 + c] = lerp(out[o + i * 4 + c] / size, T[i * 3 + c], Math.min(1, u * 1.15));
        l += T[i * 3 + c] ** 2;
      }
      l = Math.sqrt(l) || 1;
      for (let i = 0; i < 3; i++) T[i * 3 + c] /= l;
    }
    for (let i = 0; i < 3; i++) {
      const p = lerp(Z[i], P[i] * size, i === 1 ? e : Math.min(1, u * 1.2));
      for (let c = 0; c < 3; c++) out[o + i * 4 + c] = T[i * 3 + c] * size;
      out[o + i * 4 + 3] = p - (T[i * 3] * h.c[0] + T[i * 3 + 1] * h.c[1] + T[i * 3 + 2] * h.c[2]) * size;
    }
  }
}

/** Work out what the solver needs of a beast's bones, once. */
export function boned(F) {
  if (F.crane) {
    const d = [0, 1, 2].map((i) => F.bones[HEAD][i] - F.bones[NECK][i]);
    F.craneLong = Math.hypot(...d);
    F.craneWay = unit(d);
  }
  F.limb = F.bones.map(() => false);
  for (const g of F.legs) {
    for (const b of [g.up, g.lo, g.foot]) if (b >= 0) F.limb[b] = true;
    const [a, b] = [F.bones[g.up], F.bones[g.lo]];
    const c = g.foot >= 0 ? F.bones[g.foot] : [...g.ball, 0];
    g.d1 = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    g.d2 = unit([c[0] - b[0], c[1] - b[1], c[2] - b[2]]);
    g.l1 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    g.l2 = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
    // from the ball of the foot to the joint above it
    g.heel = g.foot >= 0 ? [c[0] - g.ball[0], c[1] - g.ball[1], c[2] - g.ball[2]] : [0, 0, 0];
    g.x = Math.abs(g.ball[0]);
  }
  return F;
}

// ── upright ── (what goes on two legs and is not a person: stone, bone, wood, armour, ink)
//
// F.build: 'stone' | 'bone' | 'wood' | 'cloth' | 'ink'; F.stiff: 0 … 1; F.pole: it bears a halberd (bone POLE, upright in its
// right hand); F.breaks: it comes apart when it falls; F.wide: how far from its sides it holds its arms; F.reaches: they are
// held out before it; F.prays: the palms together. Arms hang at rest. Without legs (F.legs = []) it drifts, F.floats off the
// ground, and F.tail — bones one after another — trails after it.
export const [HIP_, BREAST, SKULL, CHOP, ARM_L, ARM_R, LEG_L, LEG_R, POLE, SPARE] = [0, 1, 2, 3, 4, 7, 10, 13, 16, 17];
/** An arm: up, 0 hanging … 1 straight out before it … 2 overhead; out: from the side; yaw: across (+ to its left); bend, at the elbow; hand. */
const limb = (q, s, up, bend = 0.2, out = 0, yaw = 0, hand = 0) => {
  const b = s > 0 ? ARM_L : ARM_R;
  turn(q, b, yaw, (-up * Math.PI) / 2, s * out);
  turn(q, b + 1, 0, -bend);
  turn(q, b + 2, 0, -hand);
};
/** Hold the pole so far from upright (+ forward), whatever the arm that bears it does. */
const poise = (q, F, want, side = 0) => {
  if (!F.pole) return;
  let p = q[4] + q[TURN + 1];
  for (const b of [BREAST, ARM_R, ARM_R + 1, ARM_R + 2]) p += q[TURN + b * 3 + 1];
  turn(q, POLE, 0, want - p, side);
};
/** Both arms held out before it. */
const reaching = (q, F, b) => {
  limb(q, 1, F.reaches + b, 0.12, 0.03, 0.05, 0.1);
  limb(q, -1, F.reaches - b, 0.16, 0.03, -0.05, 0.1);
};
/** The palms together before the breast. */
const praying = (q, k) => {
  for (const s of [1, -1]) limb(q, s, 0.42 * k, 1.75 * k, 0.24 * k, -s * 0.62 * k);
};
/** What has no legs: up and down on the air; the faster it goes (k), the more it lies forward, its tail behind it. */
const drift = (q, F, t, seed, k) => {
  const b = Math.sin(t * 1.7 + seed);
  body(q, 0, (F.floats || 0) + (F.floats ? 0.9 * b : 0), 0, 0, 0.34 * k * (F.floats ? 1 : 0.4), 0.03 * Math.sin(t * 1.1 + seed));
  if (F.build === 'ink') {
    swell(q, HIP_, 0.05 * Math.sin(t * 5) * k);
    turn(q, BREAST, 0.06 * Math.sin(t * 3.4) * k, 0.12 * k, 0.07 * Math.sin(t * 3.4 + 0.8) * k);
  }
  // (small swords going round it, points down)
  (F.swords || []).forEach((n, i) => turn(q, n, t * 1.5 + (i * TAU) / F.swords.length, 0.14 * Math.sin(t * 2 + i), 0));
  const T = F.tail || [];
  T.forEach((n, i) => turn(q, n, 0.12 * Math.sin(t * 2.1 + seed - i * 0.8), 0.07 * Math.sin(t * 1.7 + seed - i * 0.7) + (0.16 + 0.1 * i) * k, 0.06 * Math.sin(t * 1.4 + seed - i * 0.9)));
};
const MAN = {
  stride: (F, v) => F.leg * lerp(1.5, 2.7, clamp(v / (F.leg * 5))),
  gait: (F, v) => (v < F.leg * 3.4 ? 'walk' : 'run'),
  rest(q, F, t, seed) {
    const b = Math.sin(t * 1.5 + seed);
    const soft = 1 - F.stiff;
    turn(q, BREAST, 0, 0.02 * b * soft + (F.stoops || 0));
    swell(q, BREAST, 0.012 * b * soft);
    // now and then the head comes round, slowly
    const w = Math.sin(t * 0.37 + seed * 3);
    turn(q, SKULL, 0.42 * clamp(w * 2.4, -1, 1) * smooth(0.3, 0.7, Math.abs(w)), 0.05 * b * soft - (F.stoops || 0) * 0.8);
    if (!F.legs.length) drift(q, F, t, seed, 0);
    if (F.build === 'wood') {
      const s = Math.sin(t * 1.1 + seed);
      turn(q, HIP_, 0, 0, 0.035 * s);
      turn(q, BREAST, 0.05 * s, 0, 0.05 * Math.sin(t * 1.1 + seed - 0.6));
      limb(q, 1, 0.3 + 0.05 * s, 0.5 + 0.08 * b, F.wide + 0.06 * s);
      limb(q, -1, 0.3 - 0.05 * s, 0.5 - 0.08 * b, F.wide - 0.06 * s);
      return;
    }
    if (F.reaches) {
      reaching(q, F, 0.03 * b);
      turn(q, BREAST, 0, 0.12, 0.04 * Math.sin(t * 0.8 + seed));
      return;
    }
    if (F.prays) return praying(q, 1);
    limb(q, 1, F.fore, 0.16 + 0.03 * b * soft, F.wide + 0.02 * b * soft);
    if (F.pole) {
      limb(q, -1, 0.3, 0.75, F.wide);
      poise(q, F, 0.02 * b * soft);
    } else limb(q, -1, F.fore, 0.16 - 0.03 * b * soft, F.wide + 0.02 * b * soft);
    if (F.build === 'ink') {
      swell(q, HIP_, 0.03 * b);
      swell(q, BREAST, 0.02 * Math.sin(t * 1.5 + seed - 0.7));
      turn(q, BREAST, 0, 0, 0.04 * Math.sin(t * 0.8 + seed));
    }
  },
  go(q, F, ph, v, gait, t, st) {
    if (!F.legs.length) {
      const k = clamp(v / (F.leg * 7));
      drift(q, F, t, st?.seed || 0, k);
      turn(q, BREAST, 0, F.stoops || 0);
      turn(q, SKULL, 0, -0.16 * k - (F.stoops || 0) * 0.8);
      if (F.reaches) reaching(q, F, 0.04 * Math.sin(t * 5));
      else if (F.prays) praying(q, 1);
      else for (const s of [1, -1]) limb(q, s, F.fore - 0.24 * k + 0.1 * Math.sin(t * 4 + s), 0.3, F.wide + 0.24 * k);
      return;
    }
    const L = MAN.stride(F, v);
    const run = gait === 'run';
    const share = run ? 0.4 : 0.6;
    const r = Math.min((L * share) / 2, F.leg * 0.62);
    const duty = Math.min(share, (2 * r) / L);
    const [dx, dz] = [Math.sin(st?.rel || 0), Math.cos(st?.rel || 0)];
    const heavy = F.stiff;
    for (let n = 0; n < 2; n++) {
      const p = (ph + n * 0.5) % 1;
      let z;
      if (p < duty) z = r - (2 * r * p) / duty;
      else {
        const u = (p - duty) / (1 - duty);
        z = -r + 2 * r * u * u * (3 - 2 * u);
        step(q, n, 0, Math.sin(Math.PI * u ** 0.8) * F.leg * (run ? 0.34 : 0.2 + 0.08 * heavy), 0, lerp(0.7 - 0.4 * heavy, -0.2, smooth(0.1, 0.8, u)));
      }
      step(q, n, z * dx, 0, z * dz, p < duty && p / duty > 0.7 ? (p / duty - 0.7) * 1.4 * (1 - heavy) : 0);
    }
    const c = Math.cos(ph * TAU);
    const s = Math.sin(ph * TAU);
    // (a heavy one comes down on each foot, and leans over it)
    const drop = Math.cos((ph - 0.06) * 2 * TAU);
    body(q, s * F.leg * 0.05 * (1 + heavy), F.leg * (0.03 * drop - 0.03 - (run ? 0.03 : 0)), 0, 0.09 * c, run ? 0.2 : 0.05 + (F.build === 'cloth' ? 0.06 : 0), (0.035 + 0.05 * heavy) * s);
    turn(q, BREAST, -0.17 * c, 0.03 * drop + (F.stoops || 0), -0.04 * s);
    turn(q, SKULL, 0.08 * c, (run ? -0.14 : -0.04) - (F.stoops || 0) * 0.8);
    if (F.reaches) return reaching(q, F, 0.04 * c);
    const sw = (run ? 0.42 : 0.26) * (1 - 0.35 * heavy);
    const bend = F.long ? 0.2 : run ? 0.9 : 0.24;
    limb(q, 1, F.fore + sw * c * -1, bend, F.wide + 0.04);
    if (F.pole) {
      limb(q, -1, 0.34 + 0.06 * c, 0.8, F.wide);
      poise(q, F, run ? 0.34 : 0.1, 0);
    } else limb(q, -1, F.fore + sw * c, bend, F.wide + 0.04);
  },
  gaze(q, F, a) {
    turn(q, BREAST, 0.22 * a);
    turn(q, SKULL, 0.6 * a);
  },
  act(q, F, o) {
    const { state, t, p = 0, after = 0, shape, fx } = o;
    const h = F.leg;
    const s = o.left ? 1 : -1;
    const big = F.build === 'ink' || F.stiff > 0.6;
    const claws = fx === 'grasp' || fx === 'frost' || F.reaches || F.build === 'wood';
    const shake = p > 0.72 ? Math.sin(t * 60) * 0.18 : 0;
    // (arms are set anew here: what they did at rest is let go)
    const still = () => {
      for (let i = TURN + ARM_L * 3; i < TURN + (ARM_R + 3) * 3; i++) q[i] = 0;
      for (let i = TURN + POLE * 3; i < TURN + (POLE + 1) * 3; i++) q[i] = 0;
    };
    const guard = (k = 1) => {
      still();
      if (F.prays) return praying(q, 1);
      body(q, 0, -h * 0.07 * k, 0, o.moving ? 0 : -0.3 * k * (F.pole ? 1 : 0.4), 0.06 * k);
      if (!o.moving) {
        step(q, 0, 0, 0, h * 0.2 * k);
        step(q, 1, 0, 0, -h * 0.16 * k);
      }
      turn(q, SKULL, 0.16 * k * (F.pole ? 1 : 0.4), 0.08 * k);
      const b = Math.sin(t * 3);
      if (claws) {
        limb(q, 1, 0.78 + 0.04 * b, 0.5, 0.2 + F.wide * 0.5, 0, 0.3);
        limb(q, -1, 0.7 - 0.04 * b, 0.6, 0.2 + F.wide * 0.5, 0, 0.3);
      } else if (F.long) {
        // (on its knuckles, the shoulders up)
        limb(q, 1, F.fore + 0.05 * b, 0.24, 0.24);
        limb(q, -1, F.fore - 0.05 * b, 0.3, 0.24);
      } else if (F.pole) {
        limb(q, -1, 0.42, 0.7, 0.16);
        limb(q, 1, 0.75, 0.62, 0, -0.5);
        poise(q, F, 0.72 + 0.03 * b, 0.1);
      } else {
        limb(q, 1, 0.52 + 0.03 * b, 0.86, 0.22, -0.1);
        limb(q, -1, 0.4 - 0.03 * b, 0.96, 0.22, 0.1);
      }
    };
    switch (state) {
      case 'windup': {
        const k = eased(clamp(p / 0.62));
        still();
        if (shape === 'leap') {
          // the shoulder put down before it runs
          body(q, shake, -h * 0.24 * k, -h * 0.22 * k, -0.3 * k, 0.32 * k);
          step(q, 0, 0, 0, h * 0.42 * k);
          step(q, 1, 0, 0, -h * 0.36 * k, 0.5 * k);
          turn(q, SKULL, 0.2 * k, -0.22 * k);
          limb(q, 1, 0.5 * k, 1.1 * k, 0.1 * k);
          limb(q, -1, -0.4 * k, 1.0 * k, 0.24 * k);
          poise(q, F, 1.2 * k);
        } else if (shape === 'ring' && !F.legs.length && fx !== 'roar') {
          // drawn in and turned away, to go round with all its length
          body(q, shake, -h * 0.1 * k, 0, -0.9 * k, 0.08 * k);
          turn(q, BREAST, -0.5 * k);
          turn(q, SKULL, 0.8 * k);
          limb(q, 1, 0.5 * k, 1.2 * k, 0.3 * k);
          limb(q, -1, 0.5 * k, 1.2 * k, 0.3 * k);
        } else if (shape === 'ring' && fx !== 'whirl' && fx !== 'roar' && !F.pole) {
          // a knee up as high as it goes
          body(q, -h * 0.12 * k + shake, h * 0.05 * k, 0, 0, -0.1 * k, 0.1 * k);
          step(q, 0, 0, h * 0.7 * k, h * 0.34 * k, 0.3 * k);
          limb(q, 1, 0.3 * k, 0.6 * k, 0.8 * k);
          limb(q, -1, 0.3 * k, 0.6 * k, 0.8 * k);
        } else if (shape === 'ring') {
          // wound up to go round
          body(q, shake, -h * 0.12 * k, 0, -0.7 * k, 0.1 * k);
          step(q, 0, h * 0.12 * k, 0, h * 0.16 * k);
          step(q, 1, -h * 0.12 * k, 0, -h * 0.16 * k);
          turn(q, BREAST, -0.6 * k);
          turn(q, SKULL, 0.7 * k);
          limb(q, -1, 0.9 * k, 0.12, 0, -1.0 * k);
          limb(q, 1, 0.9 * k, 0.8 * k, 0, -0.6 * k);
          poise(q, F, 1.5 * k);
        } else if (shape === 'zone' || shape === 'call' || (shape === 'fan' && big && !F.pole && fx !== 'punch' && fx !== 'spit')) {
          // both arms up overhead
          body(q, shake, h * 0.03 * k, -h * 0.1 * k, 0, -0.16 * k);
          turn(q, BREAST, 0, -0.16 * k);
          turn(q, SKULL, 0, -0.16 * k);
          turn(q, CHOP, 0, 0.5 * k);
          limb(q, 1, 1.86 * k, 0.3 * k, 0.14 * k);
          limb(q, -1, 1.86 * k, 0.3 * k, 0.14 * k);
          poise(q, F, -0.9 * k);
        } else if (shape === 'shot') {
          // gathered at the hip, or lifted to throw
          body(q, shake, -h * 0.08 * k, -h * 0.1 * k, -0.5 * k * s, 0.02 * k);
          step(q, s > 0 ? 1 : 0, 0, 0, h * 0.3 * k);
          step(q, s > 0 ? 0 : 1, 0, 0, -h * 0.24 * k);
          turn(q, SKULL, 0.4 * k * s);
          limb(q, F.pole ? 1 : s, F.pole ? 0.95 * k : 1.5 * k, F.pole ? 0.2 : 1.2 * k, 0.1 * k);
          limb(q, F.pole ? -1 : -s, 0.6 * k, 0.7 * k, 0.12);
          poise(q, F, 0.1);
        } else if (F.pole) {
          // the halberd up and back over the shoulder
          body(q, shake, -h * 0.04 * k, -h * 0.12 * k, -0.6 * k, -0.06 * k);
          step(q, 0, 0, 0, h * 0.3 * k);
          step(q, 1, 0, 0, -h * 0.24 * k);
          turn(q, BREAST, -0.36 * k, -0.12 * k);
          turn(q, SKULL, 0.7 * k, 0.06 * k);
          limb(q, -1, 1.5 * k, 0.55 * k, 0.24 * k);
          limb(q, 1, 1.25 * k, 0.7 * k, 0, -0.55 * k);
          poise(q, F, -0.8 * k, -0.35 * k);
        } else if (claws) {
          body(q, shake, 0, -h * 0.14 * k, 0, -0.18 * k);
          turn(q, SKULL, 0, 0.1 * k);
          turn(q, CHOP, 0, 0.6 * k);
          limb(q, 1, 1.42 * k, 0.5 * k, 0.42 * k, 0, 0.5 * k);
          limb(q, -1, 1.42 * k, 0.5 * k, 0.42 * k, 0, 0.5 * k);
        } else {
          // a fist drawn back
          body(q, shake, -h * 0.05 * k, -h * 0.12 * k, -s * 0.45 * k, -0.04 * k);
          step(q, s > 0 ? 1 : 0, 0, 0, h * 0.28 * k);
          step(q, s > 0 ? 0 : 1, 0, 0, -h * 0.22 * k);
          turn(q, BREAST, -s * 0.4 * k, -0.06 * k);
          turn(q, SKULL, s * 0.7 * k);
          limb(q, s, 0.5 * k, 1.55 * k, 0.5 * k);
          limb(q, -s, 0.75 * k, 0.6 * k, 0.1 * k);
        }
        break;
      }
      case 'leap': {
        // running at you, bent low
        const u = o.q ?? 0.5;
        const c = Math.cos(u * TAU * 1.5);
        still();
        body(q, 0, h * 0.06, 0, -0.2, 0.42);
        q[LOOSE] = 0.6;
        step(q, 0, 0, h * 0.2 * Math.max(0, c), h * 0.6 * c, c < 0 ? 0.9 : 0);
        step(q, 1, 0, h * 0.2 * Math.max(0, -c), -h * 0.6 * c, c > 0 ? 0.9 : 0);
        turn(q, SKULL, 0.16, -0.34);
        turn(q, CHOP, 0, 0.5);
        if (claws && !F.pole) {
          limb(q, 1, 1.1, 0.2, 0.16, 0, 0.4);
          limb(q, -1, 1.1, 0.2, 0.16, 0, 0.4);
        } else {
          limb(q, 1, 0.6, 1.2, 0.2);
          limb(q, -1, F.pole ? 0.8 : -0.3, F.pole ? 0.3 : 1.0, 0.2);
        }
        poise(q, F, 1.45);
        break;
      }
      case 'hop': {
        const up = Math.sin((o.q ?? 0.5) * Math.PI);
        guard();
        q[LOOSE] = clamp(up * 2);
        body(q, 0, h * 0.2 * up, 0, 0, -0.08 * up);
        break;
      }
      case 'recover': {
        const back = 1 - eased(clamp((after - 0.3) / 0.7));
        const cut = 1 - (1 - clamp(after * 6)) ** 2;
        still();
        if (shape === 'leap') {
          body(q, 0, -h * 0.2 * back, h * 0.06 * back, 0, 0.26 * back);
          step(q, 0, 0, 0, h * 0.4 * back);
          step(q, 1, 0, 0, -h * 0.3 * back, 0.4 * back);
          limb(q, 1, 0.6 * back, 0.7 * back, 0.2);
          limb(q, -1, 0.6 * back, 0.7 * back, 0.2);
          poise(q, F, 1.3 * back);
        } else if (shape === 'ring' && !F.legs.length && fx !== 'roar') {
          const go = 1 - (1 - clamp(after / 0.6)) ** 2;
          body(q, 0, -h * 0.06 * back, 0, -TAU * (1 - go) - 0.9 * (1 - go), 0.06 * back);
          turn(q, BREAST, 0.4 * back * (1 - go));
          limb(q, 1, 0.3 * back, 0.5 * back, 1.0 * back);
          limb(q, -1, 0.3 * back, 0.5 * back, 1.0 * back);
        } else if (shape === 'ring' && fx !== 'whirl' && fx !== 'roar' && !F.pole) {
          // the foot comes down; the ground takes it
          body(q, 0, -h * 0.18 * back * cut, 0, 0, 0.14 * back * cut);
          step(q, 0, 0, h * 0.7 * (1 - cut) * back, h * 0.34 * back);
          limb(q, 1, 0.2 * back, 0.4 * back, lerp(0.8, 0.34, cut) * back);
          limb(q, -1, 0.2 * back, 0.4 * back, lerp(0.8, 0.34, cut) * back);
        } else if (shape === 'ring') {
          // round, once and more, the blade out at the end of its arms
          const go = 1 - (1 - clamp(after / 0.7)) ** 2;
          body(q, 0, -h * 0.1 * back, 0, -TAU * 2 * (1 - go), 0.08 * back);
          q[LOOSE] = 0.9 * back;
          turn(q, BREAST, -0.2 * back);
          limb(q, -1, 0.95 * back, 0.05, 0, -0.9 * back);
          limb(q, 1, 0.95 * back, 0.6 * back, 0, -0.5 * back);
          poise(q, F, 1.55 * back);
        } else if (shape === 'zone' || shape === 'call' || (shape === 'fan' && big && !F.pole && fx !== 'punch' && fx !== 'spit')) {
          body(q, 0, -h * 0.26 * back * cut, h * 0.12 * back * cut, 0, lerp(-0.16, 0.34, cut) * back);
          step(q, 0, 0, 0, h * 0.26 * back);
          step(q, 1, 0, 0, -h * 0.2 * back);
          turn(q, BREAST, 0, lerp(-0.16, 0.3, cut) * back);
          turn(q, SKULL, 0, -0.3 * back * cut);
          turn(q, CHOP, 0, 0.6 * back);
          limb(q, 1, lerp(1.86, 0.62, cut) * back, lerp(0.3, 0.06, cut), 0.08 * back);
          limb(q, -1, lerp(1.86, 0.62, cut) * back, lerp(0.3, 0.06, cut), 0.08 * back);
          poise(q, F, lerp(-0.9, 1.7, cut) * back);
        } else if (shape === 'shot') {
          body(q, 0, -h * 0.08 * back, h * 0.1 * back * cut, 0.3 * back * cut * s, 0.12 * back);
          step(q, s > 0 ? 1 : 0, 0, 0, h * 0.34 * back);
          step(q, s > 0 ? 0 : 1, 0, 0, -h * 0.24 * back);
          turn(q, SKULL, -0.2 * back * s);
          limb(q, F.pole ? 1 : s, lerp(1.5, 0.98, cut) * back, lerp(1.2, 0.02, cut) * back, 0, 0, -0.9 * back);
          limb(q, F.pole ? -1 : -s, 0.4 * back, 0.6 * back, 0.1);
          poise(q, F, 0.1);
        } else if (F.pole) {
          // down and across, to the far side
          body(q, 0, -h * 0.18 * back * cut, h * 0.18 * back * cut, lerp(-0.6, 0.46, cut) * back, 0.16 * back * cut);
          step(q, 0, 0, 0, h * 0.4 * back);
          step(q, 1, 0, 0, -h * 0.34 * back, 0.4 * back);
          turn(q, BREAST, lerp(-0.36, 0.4, cut) * back, 0.18 * back * cut);
          turn(q, SKULL, -0.5 * back * cut);
          limb(q, -1, lerp(1.5, 0.66, cut) * back, 0.18 * back, 0, lerp(0, 0.7, cut) * back);
          limb(q, 1, lerp(1.25, 0.5, cut) * back, 0.7 * back, 0.1);
          poise(q, F, lerp(-0.8, 1.72, cut) * back, 0.2 * back);
        } else if (claws) {
          body(q, 0, -h * 0.1 * back, h * 0.26 * back * cut, 0, 0.22 * back * cut);
          step(q, 0, 0, 0, h * 0.34 * back);
          step(q, 1, 0, 0, -h * 0.26 * back, 0.3 * back);
          turn(q, SKULL, 0, -0.14 * back);
          turn(q, CHOP, 0, lerp(0.6, 0.1, cut) * back);
          limb(q, 1, lerp(1.42, 0.7, cut) * back, 0.14 * back, lerp(0.42, -0.2, cut) * back, 0, 0.3 * back);
          limb(q, -1, lerp(1.42, 0.7, cut) * back, 0.14 * back, lerp(0.42, -0.2, cut) * back, 0, 0.3 * back);
        } else {
          body(q, 0, -h * 0.1 * back, h * 0.24 * back * cut, s * lerp(-0.45, 0.4, cut) * back, 0.14 * back * cut);
          step(q, s > 0 ? 1 : 0, 0, 0, h * 0.3 * back);
          step(q, s > 0 ? 0 : 1, 0, 0, -h * 0.3 * back, 0.3 * back);
          turn(q, BREAST, s * lerp(-0.4, 0.44, cut) * back, 0.08 * back);
          turn(q, SKULL, -s * 0.6 * back * cut);
          limb(q, s, lerp(0.5, 0.98, cut) * back, lerp(1.55, 0.05, cut) * back, 0.06 * back, -s * 0.24 * back);
          limb(q, -s, 0.4 * back, 1.2 * back, 0.24 * back);
        }
        break;
      }
      case 'howl':
      case 'roar': {
        const k = eased(clamp(o.st / 0.2));
        still();
        body(q, Math.sin(t * 50) * 0.2 * k, h * 0.02 * k, 0, 0, -0.14 * k);
        turn(q, BREAST, 0, -0.2 * k);
        turn(q, SKULL, 0, -0.34 * k);
        turn(q, CHOP, 0, 0.8 * k);
        limb(q, 1, 0.5 * k, 0.7 * k, 0.9 * k);
        limb(q, -1, 0.5 * k, 0.7 * k, 0.9 * k);
        poise(q, F, -0.3 * k, -0.5 * k);
        break;
      }
      case 'stun': {
        const w = Math.sin(t * 8);
        still();
        body(q, 0.6 * w, -h * 0.1, 0, 0, 0.12, 0.08 * w);
        turn(q, BREAST, 0, 0.24, 0.06 * w);
        turn(q, SKULL, 0.1 * w, 0.4, 0.2 * Math.sin(t * 8 + 1));
        limb(q, 1, 0.1 + 0.06 * w, 0.1);
        limb(q, -1, 0.1 - 0.06 * w, 0.1);
        poise(q, F, 0.3);
        break;
      }
      case 'hide':
        q[APART] = 1;
        break;
      case 'dead': {
        const k = clamp(o.st / 0.55);
        if (F.breaks) {
          q[APART] = k;
          body(q, 0, -h * 0.1 * k, 0);
          break;
        }
        if (F.floats && !F.prays) {
          // gone, upward: the head back, the arms let fall
          const m = eased(clamp(o.st / 0.9));
          still();
          body(q, 0, h * 0.9 * m, 0, 0, -0.5 * m);
          turn(q, SKULL, 0, -0.5 * m);
          limb(q, 1, 0.1, 0.1, 0.5 * m);
          limb(q, -1, 0.1, 0.1, 0.5 * m);
          (F.tail || []).forEach((n) => turn(q, n, 0, 0.2 * m));
          break;
        }
        still();
        if (F.prays) {
          // it sinks down on itself
          const m = eased(clamp(o.st / 0.6));
          body(q, 0, -F.floats * m, 0, 0, 0.2 * m);
          turn(q, BREAST, 0, 0.36 * m);
          turn(q, SKULL, 0.1 * m, 0.6 * m);
          limb(q, 1, 0.3, 0.7, 0.1);
          limb(q, -1, 0.3, 0.7, 0.1);
          break;
        }
        if (F.build === 'coils') {
          // over its own coils, and down into the mud with them
          const m = eased(clamp(o.st / 0.7));
          body(q, 0, -h * 0.4 * m, 0, 0.1 * s * m);
          turn(q, BREAST, 0.3 * s * m, 1.3 * m, 0.2 * s * m);
          turn(q, SKULL, 0.2 * s * m, 0.3 * m);
          turn(q, CHOP, 0, 0.4 * m);
          limb(q, 1, 1.5 * m, 0.3 * m, 0.9 * m);
          limb(q, -1, 1.2 * m, 0.6 * m, 0.7 * m);
          break;
        }
        if (F.build === 'ink') {
          // it runs out over the ground
          const m = eased(clamp(o.st / 0.8));
          body(q, 0, -h * 0.86 * m, 0);
          for (const b of [BREAST, SKULL]) turn(q, b, 0, 0.5 * m);
          swell(q, HIP_, 0.5 * m);
          swell(q, BREAST, -0.2 * m);
          swell(q, SKULL, -0.5 * m);
          limb(q, 1, 0.4 * m, 0.1, 0.5 * m);
          limb(q, -1, 0.5 * m, 0.1, 0.4 * m);
          break;
        }
        // back, and down
        const e = eased(k);
        q[LOOSE] = e;
        body(q, 0, (F.lies - F.bones[0][1]) * e + Math.sin(e * Math.PI) * h * 0.1, -h * 0.4 * e, 0, -1.48 * e, 0.1 * s * e);
        step(q, 0, 0, h * 0.1 * e, h * 0.1 * e);
        step(q, 1, 0, h * 0.24 * e, 0);
        limb(q, 1, 0.3 * e, 0.3 * e, 0.8 * e);
        limb(q, -1, 0.2 * e, 0.5 * e, 0.6 * e);
        turn(q, SKULL, 0.4 * s * e, -0.1 * e);
        poise(q, F, -1.5 * e, 0.6 * e);
        break;
      }
      default:
        if (o.guard) guard();
    }
    const hit = o.struck || 0;
    if (hit > 0 && state !== 'dead' && state !== 'hide') {
      body(q, 0, -h * 0.05 * hit, -h * 0.2 * hit, s * 0.16 * hit, -0.14 * hit);
      turn(q, BREAST, s * 0.2 * hit, -0.2 * hit);
      turn(q, SKULL, 0, -0.24 * hit, s * 0.16 * hit);
    }
  },
};
GAITS.man = MAN;

/** Where the pieces of something lie when it has come apart: worked out from its clay. o: { spread, small: how high they pile up } */
export function heapOf(k, bones, { spread = 1, seed = 1, skip = [] } = {}) {
  const box = Array.from({ length: bones }, () => null);
  const h = k.h;
  const used = new Uint8Array(k.n);
  for (const i of k.idx) used[i] = 1;
  for (let i = 0; i < k.n; i++) {
    if (!used[i] || h.wt[i * 4] < 128) continue;
    const b = h.bone[i * 4];
    const p = [h.pos[i * 3], h.pos[i * 3 + 1], h.pos[i * 3 + 2]];
    const B = (box[b] ||= { lo: [...p], hi: [...p] });
    for (let c = 0; c < 3; c++) {
      B.lo[c] = Math.min(B.lo[c], p[c]);
      B.hi[c] = Math.max(B.hi[c], p[c]);
    }
  }
  const all = box.map((B, b) => {
    if (!B || skip.includes(b)) return null;
    const c = [0, 1, 2].map((i) => (B.lo[i] + B.hi[i]) / 2);
    const r = [0, 1, 2].map((i) => Math.max(0.2, (B.hi[i] - B.lo[i]) / 2));
    return { b, c, r, size: r[0] * r[1] * r[2], top: c[1] };
  });
  const list = all.filter(Boolean).sort((a, b) => b.size - a.size);
  const rnd = (i) => {
    const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const high = Math.max(...list.map((x) => x.top));
  const laid = [];
  const out = Array.from({ length: bones }, () => null);
  list.forEach((x, i) => {
    // on its flattest side
    const thin = x.r.indexOf(Math.min(...x.r));
    const flat = Math.max(...x.r.filter((_, j) => j !== thin));
    const a = i * 2.4 + rnd(i) * 1.2;
    const d = i === 0 ? 0 : (3 + 1.9 * Math.sqrt(i) + flat * 0.35) * spread;
    const [px, pz] = [Math.cos(a) * d, Math.sin(a) * d * 0.8];
    // (over whatever lies there already)
    let y = 0;
    for (const l of laid) if (Math.hypot(l.x - px, l.z - pz) < (l.f + flat) * 0.5) y = Math.max(y, l.y * 0.72);
    const tilt = (rnd(i + 20) - 0.5) * (y > 0 ? 0.6 : 0.24);
    const yaw = rnd(i + 40) * TAU;
    laid.push({ x: px, z: pz, f: flat, y: y + x.r[thin] * 2 });
    out[x.b] = { c: x.c, to: [px, y + x.r[thin] * 0.96, pz], turn: thin === 0 ? [yaw, tilt, Math.PI / 2] : thin === 2 ? [yaw, Math.PI / 2, tilt] : [yaw, tilt, tilt * 0.7], late: clamp(x.top / high) };
  });
  return out;
}

// ── on many legs ── (spiders, scorpions, crabs)
//
// F.many: 'spider' | 'scorpion' | 'crab'. The feet of F.legs find the ground as a wolf's do; those of F.sticks are stiff, one
// bone each, and swing about where they are set in. F.arms: a crab's or a scorpion's [arm, hand, finger] ×2; F.tail: the joints of one.
const MANY = {
  stride: (F) => F.pace_,
  gait: () => 'go',
  rest(q, F, t, seed) {
    const b = Math.sin(t * 1.6 + seed);
    body(q, 0, 0.12 * b, 0);
    if (F.many === 'spider') {
      swell(q, 1, 0.03 * b);
      // a foot lifted to feel the air
      const w = (t * 0.23 + seed) % 1;
      if (w < 0.12) step(q, w < 0.06 ? 0 : 1, 0, 2.6 * Math.sin((w % 0.06) / 0.06 * Math.PI), 1.2);
    }
    arms(q, F, { open: 0.12 + 0.08 * b, sway: 0.05 * Math.sin(t * 0.9 + seed) });
    curl(q, F, 0.03 * b, 0.05 * Math.sin(t * 0.7 + seed));
  },
  go(q, F, ph, v, gait, t, st) {
    // two sets of feet, one on the ground while the other goes forward: along the way it goes, whichever way it faces
    const [dx, dz] = [Math.sin(st?.rel || 0), Math.cos(st?.rel || 0)];
    const duty = 0.58;
    const r = (F.pace_ * duty) / 2;
    const swing = (n) => {
      const p = (ph + ((n >> 1) + (n & 1)) * 0.5 + (n >> 1) * 0.07) % 1;
      if (p < duty) return [r - (2 * r * p) / duty, 0];
      const u = (p - duty) / (1 - duty);
      return [-r + 2 * r * u * u * (3 - 2 * u), Math.sin(u * Math.PI)];
    };
    F.legs.forEach((g, n) => {
      const [a, up] = swing(n);
      step(q, n, a * dx, up * F.leg * 0.42, a * dz);
    });
    (F.sticks || []).forEach((g, n) => {
      const [a, up] = swing(n);
      const s = n % 2 ? -1 : 1;
      turn(q, g.b, (-s * a * dz) / g.r, 0, s * (0.34 * up + (a * dx) / g.r * 0.4));
    });
    const c = Math.sin(ph * TAU * 2);
    body(q, 0, 0.16 * c, 0, 0.03 * Math.sin(ph * TAU), 0.02 * c);
    arms(q, F, { open: 0.15, sway: 0.08 * Math.sin(ph * TAU) });
    curl(q, F, 0.05 * c, 0.1 * Math.sin(ph * TAU));
  },
  gaze(q, F, a) {
    if (F.legs.length < 8) return;
    q[3] += 0.2 * a;
  },
  act(q, F, o) {
    const { state, t, p = 0, after = 0, shape, fx } = o;
    const h = F.leg;
    const s = o.left ? 1 : -1;
    const spider = F.many === 'spider';
    // (its first pair of legs, held up)
    const threaten = (k, wide = 0.2) => {
      if (spider) for (const [n, e] of [[0, 1], [1, -1]]) step(q, n, e * h * wide * k, h * (1.5 + 0.1 * Math.sin(t * 9 + n * 2)) * k, h * 0.1 * k);
    };
    const guard = (k = 1) => {
      if (!o.moving) threaten(0.55 * k);
      body(q, 0, h * 0.06 * k, 0, 0, -0.12 * k);
      arms(q, F, { up: 0.3 * k, open: (0.4 + 0.12 * Math.sin(t * 5)) * k, wide: 0.12 * k });
      curl(q, F, 0.08 * k + 0.03 * Math.sin(t * 6), 0.08 * Math.sin(t * 3));
    };
    switch (state) {
      case 'windup': {
        const k = eased(clamp(p / 0.6));
        const shake = p > 0.72 ? Math.sin(t * 62) * 0.14 : 0;
        if (shape === 'leap') {
          body(q, shake, -h * 0.34 * k, -h * 0.2 * k, 0, 0.06 * k);
          arms(q, F, { up: 0.1 * k, open: 0.5 * k, wide: -0.2 * k });
          curl(q, F, 0.1 * k);
        } else if (shape === 'fan' && fx === 'sting') {
          // the tail drawn back
          body(q, shake, 0, -h * 0.1 * k, 0, 0.1 * k);
          curl(q, F, -0.42 * k);
          arms(q, F, { up: 0.3 * k, open: 0.7 * k, wide: 0.3 * k });
        } else if (shape === 'fan') {
          body(q, shake, h * 0.16 * k, -h * 0.24 * k, 0, -0.34 * k);
          threaten(k, 0.3);
          jaws(q, F, 0.6 * k);
          arms(q, F, { up: 0.55 * k, open: 0.95 * k, wide: 0.45 * k, one: s, back: 0.4 * k });
          curl(q, F, 0.1 * k);
        } else {
          // (a web, a brood, a shake of the ground) down before, up behind
          body(q, shake, h * 0.1 * k, 0, 0, (spider ? 0.3 : -0.2) * k);
          if (spider) turn(q, 1, 0, 0.5 * k);
          arms(q, F, { up: 0.8 * k, open: 0.8 * k, wide: 0.4 * k });
          curl(q, F, -0.2 * k);
        }
        break;
      }
      case 'leap': {
        const u = o.q ?? 0.5;
        const up = Math.sin(u * Math.PI);
        q[LOOSE] = clamp(up * 3);
        body(q, 0, h * 0.7 * up, 0, 0, lerp(-0.24, 0.26, u));
        for (let n = 0; n < F.legs.length; n++) step(q, n, 0, h * 0.24 * up, (n < 4 ? 0.3 : -0.35) * h * up);
        (F.sticks || []).forEach((g, n) => turn(q, g.b, 0, 0, (n % 2 ? -1 : 1) * 0.3 * up));
        jaws(q, F, 0.7);
        arms(q, F, { up: 0.3, open: 0.8, wide: 0.1 });
        curl(q, F, 0.2 * up);
        break;
      }
      case 'recover': {
        const back = 1 - eased(clamp((after - 0.2) / 0.8));
        const snap = 1 - (1 - clamp(after * 6)) ** 2;
        if (shape === 'fan' && fx === 'sting') {
          body(q, 0, h * 0.1 * back, h * 0.2 * back, 0, 0.2 * back * snap);
          curl(q, F, -0.42 * (1 - snap) * back, 0, snap * back);
          arms(q, F, { open: 0.5 * back, wide: 0.3 * back });
        } else if (shape === 'fan') {
          body(q, 0, -h * 0.06 * back, h * 0.44 * back * snap, 0, 0.18 * back * snap);
          jaws(q, F, lerp(0.6, -0.1, clamp(after * 7)) * back);
          arms(q, F, { up: 0.16 * back, open: lerp(0.95, -0.12, clamp(after * 7)) * back, wide: lerp(0.4, -0.3, snap) * back, one: s, back: lerp(0.4, -0.5, snap) * back });
          curl(q, F, 0.16 * back);
        } else if (shape === 'leap') {
          body(q, 0, -h * 0.3 * back, 0, 0, 0.05 * back);
          arms(q, F, { open: 0.2 * back });
        } else {
          body(q, 0, -h * 0.16 * back * snap, 0, 0, (spider ? 0.12 : 0.06) * back);
          if (spider) turn(q, 1, 0, 0.6 * back);
          arms(q, F, { up: lerp(0.8, -0.1, snap) * back, open: 0.3 * back });
          curl(q, F, 0.2 * back);
        }
        break;
      }
      case 'howl':
      case 'roar': {
        const k = eased(clamp(o.st / 0.2));
        body(q, Math.sin(t * 50) * 0.16 * k, h * 0.2 * k, 0, 0, -0.4 * k);
        threaten(k, 0.5);
        jaws(q, F, 0.7 * k);
        arms(q, F, { up: 0.9 * k, open: k * (0.6 + 0.4 * Math.sin(t * 24)), wide: 0.5 * k });
        curl(q, F, -0.2 * k);
        break;
      }
      case 'stun': {
        const w = Math.sin(t * 9);
        body(q, 0.3 * w, -h * 0.2, 0, 0.1 * w, 0, 0.12 * w);
        arms(q, F, { up: -0.1, open: 0.3 });
        curl(q, F, -0.3, 0.2 * w);
        break;
      }
      case 'dead': {
        // on its back, the legs drawn in
        const k = eased(clamp(o.st / 0.45));
        q[LOOSE] = k;
        body(q, 0, (F.lies - F.bones[0][1]) * k + Math.sin(k * Math.PI) * h * 0.4, 0, 0, 0, s * Math.PI * 0.94 * k);
        F.legs.forEach((g, n) => step(q, n, -g.ball[0] * 0.62 * k, h * (0.1 + 0.06 * (n % 3)) * k, -g.ball[2] * 0.4 * k));
        (F.sticks || []).forEach((g, n) => turn(q, g.b, 0, 0, (n % 2 ? 1 : -1) * 0.7 * k));
        arms(q, F, { up: -0.2 * k, wide: -0.4 * k });
        curl(q, F, -0.3 * k, 0.4 * k);
        break;
      }
      default:
        if (o.guard) guard();
    }
    const hit = o.struck || 0;
    if (hit > 0 && state !== 'dead') body(q, 0, -h * 0.12 * hit, -h * 0.3 * hit, s * 0.2 * hit, -0.16 * hit, s * 0.1 * hit);
  },
};
/** What a crab or a scorpion does with its claws. up: raised, wide: held apart, open: the finger, back: the one of them drawn back. */
function arms(q, F, { up = 0, open = 0, wide = 0, sway = 0, one = 0, back = 0 }) {
  if (!F.arms) return;
  F.arms.forEach(([a, b, c], i) => {
    const s = i ? -1 : 1;
    const k = !one || one === s ? 1 : 0.4;
    turn(q, a, s * (wide * k) + sway - s * back * k * 0.5, -up * 0.7 * k);
    turn(q, b, -s * wide * 0.4 * k, -up * 0.2 * k);
    turn(q, c, -s * open * 0.7 * k);
  });
}
/** A scorpion's tail: + over the back and forward, - drawn back. */
function curl(q, F, k, side = 0, lash = 0) {
  if (F.tail) F.tail.forEach((b, i) => turn(q, b, side * 0.3, k * (0.7 + i * 0.25) + lash * [0.95, 0.5, -0.3, -0.75][i]));
}
function jaws(q, F, k) {
  if (F.fangs) for (const [b, s] of [[F.fangs[0], 1], [F.fangs[1], -1]]) turn(q, b, s * 0.4 * k, -0.7 * k);
}
GAITS.many = MANY;

// ── long, along the ground ── (snakes, 蛟, centipedes, silkworms)
//
// A line of joints from the neck back. Where its head has gone the rest of it goes: each joint keeps the way the one before
// it had, handed down as it moves (st.track), and on that lies a wave that stays where it is on the ground. Its fore part can
// be raised. In the pose every joint has a turn aside, and a turn up of its own — or, of those that lie on the ground, how
// high it is arched above it.

/** Bones: the head, the jaw, what flicks out of the mouth, and then the joints of the body from the neck back. */
export const LONG = 3;
export const JOINTS = MOST - LONG;
const YAW = (i) => TURN + (LONG + i) * 3;
const [HD, JW, TG] = [0, 1, 2];

const bend = (q, i, yaw = 0, pitch = 0, roll = 0) => {
  const o = YAW(i);
  q[o] += yaw;
  q[o + 1] += pitch;
  q[o + 2] += roll;
};
/** Of the joints that can be raised, how far along joint i is: 0 on the ground … 1 at the neck. */
const upAt = (F, i) => clamp((F.stands - i) / F.stands);

/**
 * How it holds itself. rise: how steeply its fore part goes up (0 along the ground … 1 upright), bow: how far the neck
 * bends over forward again, back: drawn back like a spring, coil: 0…1 the rest of it wound up behind.
 */
function rear(q, F, { rise = 0, bow = 0.6, coil = 0, back = 0, sway = 0 } = {}) {
  for (let i = 0; i < JOINTS; i++) {
    const u = upAt(F, i);
    if (u > 0) {
      // steepest in the middle, over and forward at the top
      const p = rise * 1.5 * Math.sin(Math.min(1, u * 1.55) * Math.PI * 0.5) - rise * bow * 1.55 * smooth(0.52, 1, u);
      bend(q, i, sway * Math.sin(u * 3), p + back * 1.5 * Math.sin(u * TAU * 0.92 - 0.5));
    } else if (coil > 0) {
      // wound round, tighter toward the tail
      const k = (i - F.stands + 1) / (JOINTS - F.stands);
      bend(q, i, F.hand * coil * (F.winds * TAU * k ** 1.25 + 0.4));
    }
  }
}
const wipe = (q) => q.fill(0);
/** The hind part swung round to one side (+ its left). */
function sweep(q, F, a) {
  for (let i = F.stands; i < JOINTS; i++) bend(q, i, -a * 1.5 * smooth(F.stands - 1, JOINTS, i));
}
/** In and out of the mouth, now and then. k: how often */
function tongue(q, t, k) {
  const w = (((t * 0.55) % 1) + 1) % 1;
  const out = k > 0 && w < 0.3 * k ? Math.sin((w / (0.3 * k)) * Math.PI) : 0;
  q[TURN + TG * 3] = out; // (kept where its turn would be: how far out it is)
  q[TURN + TG * 3 + 1] = out * 0.3 * Math.sin(t * 34);
}
/** What runs along the body all the time: legs that ripple, a back that heaves. k: how much, t: the time, or the way gone */
function ripple(q, F, t, k) {
  const R = F.ripple;
  if (!R) return;
  for (let i = 0; i < JOINTS; i++) bend(q, i, 0, i >= F.stands ? R.arch * k * Math.max(0, Math.sin(t * TAU - i * R.long)) : 0, R.roll * k * Math.sin(t * TAU * 1.0 - i * R.each));
}

const SNAKE = {
  stride: (F) => F.wave,
  gait: () => 'go',
  rest(q, F, t, seed) {
    const b = Math.sin(t * 1.3 + seed);
    rear(q, F, { rise: F.calm + 0.02 * b, bow: 0.95, coil: F.coils, sway: 0.1 * Math.sin(t * 0.5 + seed) });
    turn(q, HD, 0.35 * Math.sin(t * 0.37 + seed * 2), 0.05 * b);
    for (let i = F.stands; i < JOINTS; i++) swell(q, LONG + i, 0.02 * Math.sin(t * 1.3 + seed - i * 0.5));
    tongue(q, t + seed, 0.5);
    ripple(q, F, t * 0.35, 0.25);
  },
  go(q, F, ph, v, gait, t) {
    const a = F.sway;
    rear(q, F, { rise: F.runs, bow: 0.95 });
    for (let i = 0; i < JOINTS; i++) {
      // (the wave lies still on the ground as the body goes through it)
      const w = (ph - (i * F.link) / F.wave) * TAU;
      bend(q, i, a * smooth(0, 4, i + 1) * Math.cos(w), i >= F.stands ? F.heave * Math.max(0, Math.sin(w + 0.8)) : 0);
    }
    q[0] += ((a * F.wave) / TAU) * Math.sin((ph - (F.stands * F.link) / F.wave) * TAU);
    turn(q, HD, -a * 0.35 * Math.cos(ph * TAU));
    tongue(q, t, 0.8);
    ripple(q, F, ph * (F.ripple?.fast || 1), 1);
  },
  gaze(q, F, a) {
    for (let i = 0; i < F.stands; i++) bend(q, i, a * 0.7 * smooth(0, 1, upAt(F, i)));
    turn(q, HD, a * 0.3);
  },
  act: snakeAct,
  /** What the body remembers of the way it came. gone: how far it went, for its size. */
  track(st, F, gone, dt, fresh) {
    const T = (st.track ||= new Float32Array(JOINTS));
    if (fresh) T.fill(st.head);
    const pass = Math.min(1, gone / F.link);
    const idle = 1 - Math.exp(-dt * 0.7);
    const quick = 1 - Math.exp(-dt * 14);
    for (let i = JOINTS - 1; i >= 0; i--) {
      const u = upAt(F, i);
      const off = (i ? T[i - 1] : st.head) - T[i];
      // (what is raised turns with the head; what lies on the ground follows where that went)
      T[i] += (off - TAU * Math.round(off / TAU)) * (u > 0.25 ? Math.max(pass, quick * u) : Math.max(pass, idle));
    }
  },
  solve: solveLong,
};

function snakeAct(q, F, o) {
  const { state, t, p = 0, after = 0, shape } = o;
  const side = o.left ? 1 : -1;
  const [C, h] = [F.coils * 0.8, F.high];
  const hold = (rise, bow, back = 0, coil = C) => {
    wipe(q);
    rear(q, F, { rise, bow, back, coil, sway: 0.08 * Math.sin(t * 1.7) });
    ripple(q, F, t * 1.4, 0.6);
  };
  switch (state) {
    case 'windup': {
      const k = eased(clamp(p / 0.6));
      if (shape === 'ring') {
        // the tail drawn up on one side
        hold(F.fights * 0.8, F.bow, 0.1);
        sweep(q, F, side * 1.15 * k);
        turn(q, JW, 0, 0.3 * k);
      } else if (shape === 'blink') {
        hold(F.fights * (1 - 0.6 * k), F.bow);
        q[1] -= h * 1.6 * k * k;
      } else if (shape === 'zone' || shape === 'shot' || shape === 'call') {
        // the head high and back, the throat filling
        hold(lerp(F.fights, F.tops, k), lerp(F.bow, 0.3, k), 0.12 * k);
        turn(q, HD, 0, -0.34 * k);
        turn(q, JW, 0, (shape === 'call' ? 0.7 : 0.2) * k);
        swell(q, LONG + 2, 0.32 * k);
        swell(q, LONG + 1, 0.2 * k);
      } else if (shape === 'leap' && F.falls) {
        // up as high as it goes, to come down with all its weight
        hold(lerp(F.fights, F.tops, k), lerp(F.bow, 0.12, k), 0.16 * k);
        turn(q, HD, p > 0.7 ? Math.sin(t * 60) * 0.05 : 0, -0.2 * k);
      } else {
        // the neck drawn back like a spring, the mouth opening
        hold(lerp(F.fights, F.fights * 1.1, k), F.bow, (shape === 'leap' ? 0.62 : 0.5) * k);
        turn(q, HD, p > 0.7 ? Math.sin(t * 60) * 0.05 : 0, 0.1 * k);
        turn(q, JW, 0, (0.3 + 0.5 * k) * F.gape);
      }
      break;
    }
    case 'leap': {
      const u = o.q ?? 0.5;
      if (F.falls) {
        hold(lerp(F.tops, 0.06, u * u), lerp(0.12, 0.7, u), 0, 0);
        q[1] += h * 0.5 * Math.sin(u * Math.PI);
        break;
      }
      hold(0.1 + 0.5 * Math.sin(u * Math.PI), 0.9, 0, 0);
      turn(q, JW, 0, 0.9 * F.gape);
      for (let i = 0; i < JOINTS; i++) bend(q, i, 0.22 * Math.sin(i * 0.8 + t * 20));
      q[1] += h * 0.7 * Math.sin(u * Math.PI);
      break;
    }
    case 'recover': {
      const back = 1 - eased(clamp((after - 0.2) / 0.8));
      if (shape === 'ring') {
        const w = 1 - (1 - clamp(after * 2.6)) ** 2;
        hold(F.fights * 0.8, F.bow, 0.1);
        sweep(q, F, side * lerp(1.15, -1.5, w) * back);
      } else if (shape === 'zone' || shape === 'shot') {
        hold(lerp(F.fights, F.fights * 0.8, back), lerp(F.bow, 1, back), 0);
        turn(q, HD, 0, 0.12 * back);
        turn(q, JW, 0, 0.95 * back * F.gape);
        swell(q, LONG, 0.18 * back);
      } else if (shape === 'call') {
        hold(F.tops, 0.3);
        turn(q, HD, 0, -0.4 * back);
        turn(q, JW, 0, 0.8 * back);
      } else if (shape === 'fan') {
        // thrown out at full length, and drawn in again
        const snap = (1 - (1 - clamp(after * 6)) ** 2) * back;
        hold(lerp(F.fights, F.fights * 0.42, snap), lerp(F.bow, 0.9, snap));
        q[2] += h * 0.6 * snap;
        turn(q, JW, 0, lerp(0.8, 0.02, clamp(after * 7)) * F.gape);
      } else {
        hold(lerp(F.fights, 0.12, back), lerp(F.bow, 0.9, back), 0, C * (1 - back));
        turn(q, JW, 0, 0.3 * back);
      }
      break;
    }
    case 'howl':
    case 'roar': {
      const k = eased(clamp(o.st / 0.25));
      hold(lerp(F.fights, F.tops, k), lerp(F.bow, 0.3, k));
      turn(q, HD, 0.05 * Math.sin(t * 40) * k, -0.4 * k);
      turn(q, JW, 0, 0.9 * k * F.gape);
      break;
    }
    case 'stun':
      hold(F.fights * 0.66, 0.9);
      for (let i = 0; i < F.stands; i++) bend(q, i, 0.34 * Math.sin(t * 7 + i * 0.4) * upAt(F, i));
      turn(q, HD, 0.4 * Math.sin(t * 7), 0.2, 0.3 * Math.sin(t * 7 + 1));
      break;
    case 'dead': {
      const k = eased(clamp(o.st / 0.55));
      wipe(q);
      rear(q, F, { rise: F.fights * (1 - k), bow: F.bow, coil: C * (1 - 0.6 * k) });
      for (let i = 0; i < JOINTS; i++) bend(q, i, 0.35 * Math.sin(i * 1.1) * k, 0, Math.PI * 0.9 * side * smooth(0, 1, k * 1.6 - i * 0.04));
      turn(q, HD, 0.3 * k, 0.05 * k, Math.PI * 0.86 * side * k);
      turn(q, JW, 0, 0.5 * k);
      break;
    }
    default:
      if (!o.guard) break;
      if (o.moving) rear(q, F, { rise: Math.max(0, F.fights - F.runs) * 0.55, bow: 0.7 });
      else hold(F.fights + 0.03 * Math.sin(t * 2.1), F.bow, 0.1);
      turn(q, JW, 0, 0.12);
      tongue(q, t * 1.4, 1);
  }
  // (the leaves of its back, stood up)
  if (F.opens) q[LOOSE] = o.phase > 0 && state !== 'dead' ? (state === 'roar' && o.phase === 1 ? clamp(o.st / 0.5) : 1) * (1 + 0.12 * Math.sin(t * 3.1)) : 0;
  const hit = o.struck || 0;
  if (hit > 0 && state !== 'dead') {
    for (let i = 0; i < F.stands; i++) bend(q, i, side * 0.4 * hit * upAt(F, i), 0.24 * hit * upAt(F, i));
    turn(q, HD, side * 0.3 * hit, -0.2 * hit);
    turn(q, JW, 0, 0.4 * hit);
  }
}

const at3 = Array.from({ length: JOINTS + 1 }, () => new Float64Array(3));
/** The bones of something long, from its pose and the way it came. */
function solveLong(q, F, st, slope, size, out, at) {
  const T = st.track;
  const L = F.link;
  const R = F.bones;
  const [ch, sh] = [Math.cos(st.head), Math.sin(st.head)];
  const tilt = Math.sin(slope);
  const open = (i) => (F.opens ? q[LOOSE] * F.opens * (0.8 + 0.3 * Math.sin(i * 1.9)) : 0);
  // from where it rises off the ground: forward to the head, back to the tail
  const base = F.stands;
  const b = at3[base];
  b[0] = sh * q[2] + ch * q[0];
  b[1] = F.thick[base] + q[1] + q[YAW(base) + 1];
  b[2] = ch * q[2] - sh * q[0];
  for (let i = base - 1; i >= 0; i--) {
    const [a, p] = [T[i] + q[YAW(i)], q[YAW(i) + 1]];
    const c = Math.cos(p) * L;
    const [o, w] = [at3[i], at3[i + 1]];
    o[0] = w[0] + Math.sin(a) * c;
    o[1] = Math.max(w[1] + Math.sin(p) * L, F.thick[i] * 0.9 + Math.min(0, q[1]));
    o[2] = w[2] + Math.cos(a) * c;
    euler(M[LONG + i], a, -p - open(i), q[YAW(i) + 2]);
  }
  for (let i = base; i < JOINTS; i++) {
    const [o, w] = [at3[i + 1], at3[i]];
    // (lying on the ground, or arched so high above it)
    const next = i + 1 < JOINTS ? F.thick[i + 1] + q[YAW(i + 1) + 1] : F.thick[i] * 0.4;
    const dy = clamp(next + q[1] - w[1], -0.85 * L, 0.85 * L);
    const a = T[i] + q[YAW(i)];
    const c = Math.sqrt(L * L - dy * dy);
    o[0] = w[0] - Math.sin(a) * c;
    o[1] = w[1] + dy;
    o[2] = w[2] - Math.cos(a) * c;
    euler(M[LONG + i], a, Math.asin(dy / L) - open(i), q[YAW(i) + 2]);
  }
  const keep = (n, m, j, k) => {
    const o = at + n * 12;
    const r = R[n];
    for (let i = 0; i < 3; i++) {
      const [a, c, d] = [m[i * 3] * k, m[i * 3 + 1] * k, m[i * 3 + 2] * k];
      out[o + i * 4] = a * size;
      out[o + i * 4 + 1] = c * size;
      out[o + i * 4 + 2] = d * size;
      out[o + i * 4 + 3] = (j[i] - (a * r[0] + c * r[1] + d * r[2])) * size;
    }
    // (going uphill: what is ahead is higher)
    out[o + 7] += tilt * (j[2] * ch + j[0] * sh) * size;
  };
  for (let i = 0; i < JOINTS; i++) keep(LONG + i, M[LONG + i], at3[i], 1 + q[SWELL + LONG + i]);
  // the head: level, whatever the neck does, turned as the pose says
  const mh = euler(M[HD], T[0] + q[YAW(0)] + q[TURN], q[TURN + 1], q[TURN + 2]);
  keep(HD, mh, at3[0], 1 + q[SWELL]);
  const hang = (n, dz, m, k) => {
    const j = put(V[n], mh, R[n][0] - R[HD][0], R[n][1] - R[HD][1], R[n][2] - R[HD][2] + dz);
    for (let i = 0; i < 3; i++) j[i] += at3[0][i];
    keep(n, m, j, k);
  };
  hang(JW, 0, mul(M[JW], mh, euler(W[2], q[TURN + JW * 3], q[TURN + JW * 3 + 1], 0)), 1);
  const o = q[TURN + TG * 3];
  hang(TG, -F.tongue * (1 - o), mul(M[TG], mh, euler(W[2], 0, q[TURN + TG * 3 + 1], 0)), o > 0.02 ? 1 : 0.01);
}
GAITS.snake = SNAKE;
