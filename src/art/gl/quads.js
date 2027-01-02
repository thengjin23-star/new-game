// (3.1) The beasts on four legs: feet at y 0, facing +z, their left +x. Each way of being built is a table of measures, and
// each kind (QUADS) a few numbers and colours besides, so that a wolf, a fox and a wolf king are made the same way.

import { Clay, TAU, lerp, clamp, smooth, mix, add, sub, norm, cross, curve } from './clay.js';
import { boned, MOST } from './gaits.js';
import { FUR, FELL, HIDE, FLAT, GLOW, METAL, CLOTH, HAIR, SKIN, STRIPE, SPOTS, SCALE, PLATE, STONE, BARK, SCRIPT, SNAKE, FAWN, SHELL, DARK, WHITE, MOUTH, only, deep, pale, along, tube, spike, eye } from './beastkit.js';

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
  // long, low, a round head, a tail that never lies still
  cat: {
    trunk: [[-11.8, 11.9, 0.5, 0.5, 0.6], [-10.6, 12.0, 2.6, 1.8, 2.6], [-7.4, 11.9, 3.5, 2.5, 3.3], [-2.5, 11.6, 3.1, 1.9, 2.9], [2.5, 11.4, 3.5, 2.3, 3.7], [6.4, 11.8, 3.7, 3.0, 4.0], [9.2, 12.3, 3.3, 2.9, 3.7]],
    neck: [[13.4, 11.6, 3.0, 2.6, 3.1], [14.8, 13.6, 2.8, 2.3, 2.7]],
    head: [0, 15.2, 14.0],
    skull: [[-1.8, 0.3, 1.2, 0.9, 1.2], [-0.6, 0.55, 2.7, 1.9, 2.1], [1.2, 0.55, 2.9, 1.85, 2.05], [2.6, 0.1, 2.25, 1.5, 1.5], [3.8, -0.35, 1.6, 1.05, 1.0], [4.8, -0.45, 1.2, 0.8, 0.75], [5.4, -0.4, 0.6, 0.5, 0.5]],
    jaw: { at: [0, -1.0, 1.2], rows: [[0, -1.6, 0.2, 1.5, 0.3, 0.7], [1, -1.55, 2.0, 1.25, 0.3, 0.65], [2, -1.42, 3.5, 0.8, 0.25, 0.5]] },
    muzzle: 2.6,
    eye: [1.42, 0.95, 2.72, 0.56],
    eyeWay: [0.5, 0.42, 0.78],
    nose: [0, 0.02, 5.4, 0.46],
    front: { at: [[2.9, 11.2, 7.2], [3.2, 7.4, 4.9], [3.1, 2.7, 6.3], [3.1, 0.8, 7.1]], r: [[1.6, 2.7, 2.6], [1.45, 1.75, 1.85], [1.08, 1.12, 1.12], [0.92, 0.94, 0.94]] },
    hind: { at: [[2.7, 11.3, -7.3], [3.3, 7.2, -4.6], [3.0, 4.1, -9.6], [3.0, 0.8, -7.8]], r: [[1.7, 2.9, 2.9], [1.85, 2.3, 2.6], [0.92, 1.0, 1.2], [0.86, 0.9, 0.9]] },
    paw: [1.3, 2.4],
    tail: { at: [0, 12.7, -11.2], rows: [[0, 0, 0, 0.85, 0.85], [0.2, -1.5, -2.8, 0.8, 0.8], [0.45, -4.6, -6.0, 0.74, 0.74], [0.7, -5.6, -9.8, 0.76, 0.76], [0.9, -3.4, -12.6, 0.72, 0.72], [1, -1.7, -13.0, 0.3, 0.3]] },
    ears: { at: [1.95, 1.7, -0.1], way: [0.42, 1, -0.05], len: 1.75, r: 1.1, thick: 0.55, blunt: 0.5 },
    gait: { pace: [38, 88], lift: 0.95, flex: 1.3, stream: 0.2, wag: 1.15, breath: 1.9, low: 0.3, stoop: 0.3, graze: [0.8, 0.3, 0.1] },
    lies: 3.4,
  },
  bear: {
    trunk: [[-10.8, 11.6, 0.6, 0.6, 0.7], [-9.5, 11.7, 3.5, 2.3, 3.2], [-6.2, 11.7, 4.8, 3.3, 4.3], [-1.5, 11.8, 4.9, 3.2, 4.5], [3, 12.1, 5.0, 4.0, 4.7], [6.4, 12.2, 4.6, 4.2, 4.5], [8.8, 12.0, 3.9, 3.5, 4.0]],
    neck: [[12.3, 10.9, 3.5, 3.0, 3.4], [12.6, 12.8, 3.1, 2.6, 2.9]],
    head: [0, 13.0, 13.3],
    skull: [[-1.8, 0.3, 1.4, 1.0, 1.3], [-0.6, 0.5, 2.95, 2.1, 2.2], [1.2, 0.5, 3.0, 1.95, 2.0], [2.8, -0.1, 2.05, 1.35, 1.35], [4.2, -0.5, 1.5, 1.0, 0.95], [5.9, -0.55, 1.2, 0.85, 0.75], [6.6, -0.5, 0.6, 0.5, 0.5]],
    jaw: { at: [0, -0.9, 1.4], rows: [[0, -1.5, 0.2, 1.4, 0.3, 0.65], [1, -1.45, 2.4, 1.1, 0.3, 0.6], [2, -1.32, 4.3, 0.72, 0.25, 0.45]] },
    eye: [1.5, 0.95, 2.75, 0.4],
    nose: [0, -0.1, 6.55, 0.66],
    front: { at: [[3.5, 11.2, 6.6], [3.9, 7.0, 4.5], [3.8, 2.4, 5.6], [3.8, 0.8, 6.3]], r: [[2.1, 3.1, 3.0], [1.95, 2.15, 2.2], [1.5, 1.55, 1.55], [1.38, 1.4, 1.4]] },
    hind: { at: [[3.3, 11.0, -6.3], [3.9, 6.4, -3.7], [3.7, 2.5, -7.4], [3.7, 0.8, -6.2]], r: [[2.3, 3.2, 3.2], [2.15, 2.6, 2.6], [1.5, 1.5, 1.6], [1.35, 1.4, 1.4]] },
    paw: [1.72, 2.5],
    tail: { at: [0, 12.7, -10.4], rows: [[0, 0, 0.2, 0.9, 0.9], [0.5, -0.5, -0.9, 1.0, 1.0], [1, -1.2, -1.5, 0.2, 0.2]] },
    ears: { at: [2.0, 1.75, -0.5], way: [0.45, 1, 0], len: 1.6, r: 1.1, thick: 0.6, blunt: 0.62 },
    gait: { pace: [34, 78], lift: 0.85, flex: 0.9, stream: 0, wag: 0.8, breath: 1.7, low: 0.25, stoop: 0.22, graze: [0.7, 0.2, 0.1] },
    lies: 4.6,
  },
  // fine-boned, on the tips of its toes
  deer: {
    trunk: [[-9.2, 14.2, 0.5, 0.5, 0.6], [-8.2, 14.3, 2.1, 1.6, 2.2], [-5.8, 14.0, 2.8, 2.1, 2.9], [-1.5, 13.6, 2.8, 1.8, 3.0], [2.4, 13.5, 2.8, 2.2, 3.3], [5.2, 13.9, 2.6, 2.5, 3.2], [7.2, 14.8, 2.1, 2.3, 2.7]],
    neck: [[17.6, 8.9, 1.55, 1.55, 1.9], [20.2, 10.0, 1.3, 1.3, 1.5]],
    head: [0, 21.6, 10.6],
    skull: [[-1.0, 0.3, 0.8, 0.6, 0.8], [-0.2, 0.4, 1.5, 1.2, 1.3], [1.0, 0.35, 1.55, 1.1, 1.25], [2.4, -0.1, 1.1, 0.85, 0.9], [3.8, -0.55, 0.85, 0.65, 0.65], [5.0, -0.8, 0.7, 0.55, 0.5], [5.5, -0.8, 0.4, 0.35, 0.35]],
    jaw: { at: [0, -0.6, 0.9], rows: [[0, -1.0, 0.1, 0.7, 0.2, 0.4], [1, -1.15, 1.9, 0.6, 0.2, 0.35], [2, -1.3, 3.4, 0.45, 0.18, 0.3]] },
    muzzle: 3.6,
    toothless: true,
    eye: [1.28, 0.6, 1.55, 0.46],
    eyeWay: [0.93, 0.26, 0.28],
    nose: [0, -0.66, 5.45, 0.42],
    front: { at: [[1.9, 12.8, 5.0], [2.2, 9.3, 3.5], [2.1, 4.8, 4.8], [2.1, 1.0, 4.9]], r: [[1.15, 2.1, 2.1], [0.92, 1.1, 1.2], [0.62, 0.68, 0.66], [0.5, 0.52, 0.52]] },
    hind: { at: [[1.7, 13.2, -5.6], [2.3, 9.5, -3.5], [2.1, 6.2, -7.6], [2.1, 1.0, -6.4]], r: [[1.2, 2.3, 2.4], [1.2, 1.6, 1.9], [0.55, 0.62, 0.8], [0.48, 0.5, 0.5]] },
    hoof: [0.7, 1.25],
    paw: [1, 1],
    tail: { at: [0, 15.0, -8.9], rows: [[0, 0, 0, 0.6, 0.6], [0.5, -0.9, -1.0, 0.95, 0.95], [1, -2.4, -1.4, 0.12, 0.12]] },
    ears: { at: [1.15, 1.2, -0.3], way: [0.95, 0.62, -0.2], len: 2.5, r: 0.8, thick: 0.34 },
    gait: { pace: [42, 96], lift: 1.05, flex: 0.8, stream: 1.1, wag: 2.6, breath: 2.1, low: 0, stoop: 0.12, graze: [1.62, 0.55, 0.26] },
    lies: 2.8,
  },
  // 麒麟 and its like: a horse's body, a deer's legs, the head of a dragon
  qilin: {
    trunk: [[-9.8, 14.7, 0.6, 0.6, 0.6], [-8.6, 14.9, 2.7, 2.0, 2.7], [-6.0, 14.6, 3.5, 2.7, 3.4], [-1.5, 14.1, 3.3, 2.3, 3.5], [2.6, 14.0, 3.5, 2.7, 4.0], [5.8, 14.5, 3.4, 3.2, 4.0], [8.0, 15.7, 2.8, 3.0, 3.4]],
    neck: [[19.2, 9.8, 2.2, 2.3, 2.6], [22.2, 11.1, 1.85, 1.85, 2.0]],
    head: [0, 23.8, 11.9],
    skull: [[-1.5, 0.3, 1.1, 0.9, 1.1], [-0.4, 0.5, 2.1, 1.6, 1.7], [1.2, 0.4, 2.1, 1.4, 1.5], [2.8, -0.2, 1.45, 1.05, 1.05], [4.6, -0.7, 1.12, 0.85, 0.8], [6.0, -0.85, 1.1, 0.9, 0.7], [6.7, -0.8, 0.6, 0.5, 0.5]],
    jaw: { at: [0, -0.8, 1.2], rows: [[0, -1.2, 0.1, 1.0, 0.25, 0.5], [1, -1.38, 2.4, 0.85, 0.25, 0.45], [2, -1.48, 4.5, 0.6, 0.22, 0.4]] },
    muzzle: 3.4,
    eye: [1.6, 0.9, 1.95, 0.5],
    nose: null,
    front: { at: [[2.4, 13.6, 5.8], [2.8, 9.5, 4.1], [2.7, 4.8, 5.6], [2.7, 1.2, 5.7]], r: [[1.4, 2.6, 2.6], [1.25, 1.45, 1.5], [0.85, 0.92, 0.9], [0.7, 0.74, 0.74]] },
    hind: { at: [[2.2, 13.8, -6.2], [2.9, 9.5, -3.9], [2.6, 6.0, -8.4], [2.6, 1.2, -7.0]], r: [[1.5, 2.7, 2.8], [1.6, 2.0, 2.3], [0.78, 0.85, 1.05], [0.68, 0.72, 0.72]] },
    hoof: [0.98, 1.6],
    paw: [1, 1],
    tail: { at: [0, 15.7, -9.4], rows: [[0, 0, 0, 0.6, 0.6], [0.3, -1.0, -2.2, 0.5, 0.5], [0.56, -3.4, -4.0, 0.7, 0.7], [0.8, -6.2, -5.0, 1.7, 1.7], [1, -9.8, -5.6, 0.1, 0.1]] },
    ears: { at: [1.75, 1.2, -0.6], way: [0.92, 0.45, -0.45], len: 2.0, r: 0.75, thick: 0.36 },
    gait: { pace: [44, 100], lift: 1.1, flex: 0.75, stream: 0.7, wag: 1.3, breath: 1.7, low: 0, stoop: 0.26, horned: true, graze: [1.3, 0.5, 0.2] },
    lies: 3.4,
  },
  camel: {
    trunk: [[-10.2, 18.6, 0.6, 0.6, 0.6], [-9.0, 18.7, 2.7, 2.0, 2.8], [-6.0, 18.6, 3.5, 4.2, 3.7], [-3.8, 18.6, 3.5, 6.8, 3.9], [-1.0, 18.5, 3.5, 3.0, 4.1], [1.8, 18.5, 3.6, 6.9, 4.3], [4.2, 18.5, 3.5, 4.2, 4.3], [7.6, 18.2, 2.8, 2.7, 3.6]],
    neck: [[16.8, 10.6, 1.9, 1.9, 2.4], [18.6, 13.4, 1.6, 1.6, 2.0], [22.6, 14.9, 1.45, 1.45, 1.7]],
    head: [0, 25.2, 15.6],
    skull: [[-1.2, 0.3, 0.9, 0.7, 0.9], [-0.2, 0.4, 1.6, 1.25, 1.3], [1.1, 0.35, 1.6, 1.1, 1.2], [2.8, -0.1, 1.15, 0.85, 0.95], [4.4, -0.5, 1.05, 0.8, 0.8], [5.4, -0.7, 0.9, 0.7, 0.6], [5.9, -0.75, 0.5, 0.4, 0.4]],
    jaw: { at: [0, -0.7, 0.9], rows: [[0, -1.1, 0.1, 0.8, 0.2, 0.4], [1, -1.25, 2.2, 0.75, 0.2, 0.4], [2, -1.4, 4.0, 0.6, 0.18, 0.4]] },
    muzzle: 4,
    toothless: true,
    eye: [1.38, 0.72, 1.6, 0.42],
    eyeWay: [0.93, 0.26, 0.28],
    nose: null,
    front: { at: [[2.4, 17.2, 5.8], [2.7, 11.9, 4.6], [2.6, 6.6, 5.8], [2.6, 1.0, 5.8]], r: [[1.4, 2.5, 2.4], [1.15, 1.3, 1.35], [0.92, 0.95, 0.95], [0.72, 0.74, 0.74]] },
    hind: { at: [[2.2, 17.4, -6.4], [2.8, 12.2, -4.4], [2.6, 8.0, -8.4], [2.6, 1.0, -7.2]], r: [[1.5, 2.7, 2.7], [1.4, 1.8, 1.9], [0.8, 0.88, 1.0], [0.7, 0.72, 0.72]] },
    paw: [1.25, 1.7],
    tail: { at: [0, 19.0, -9.9], rows: [[0, 0, 0, 0.5, 0.5], [0.4, -3.2, -1.2, 0.4, 0.4], [0.75, -6.4, -1.6, 0.7, 0.7], [1, -8.8, -1.8, 0.1, 0.1]] },
    ears: { at: [1.15, 1.3, -0.6], way: [0.6, 0.8, -0.3], len: 1.5, r: 0.55, thick: 0.3 },
    gait: { pace: [50, 120], lift: 0.9, flex: 0.5, stream: 0.3, wag: 0.9, breath: 1.5, low: 0, stoop: 0.1, graze: [0.5, 0.4, 0.1] },
    lies: 3.4,
  },
  horse: {
    trunk: [[-10.4, 16.2, 0.6, 0.6, 0.6], [-9.2, 16.3, 2.8, 2.0, 2.9], [-6.2, 16.1, 3.6, 2.7, 3.7], [-1.5, 15.6, 3.5, 2.2, 3.9], [2.6, 15.6, 3.5, 2.7, 4.1], [5.8, 16.1, 3.2, 3.1, 3.9], [8.2, 17.0, 2.5, 2.8, 3.3]],
    neck: [[20.0, 10.4, 1.8, 2.3, 2.5], [22.6, 12.0, 1.5, 1.8, 1.9]],
    head: [0, 23.8, 12.8],
    skull: [[-1.2, 0.2, 0.9, 0.8, 1.0], [-0.2, 0.3, 1.6, 1.35, 1.6], [1.4, 0.0, 1.55, 1.2, 1.5], [3.2, -0.9, 1.15, 0.95, 1.0], [5.2, -1.9, 0.98, 0.85, 0.8], [6.6, -2.6, 0.98, 0.8, 0.7], [7.2, -2.8, 0.5, 0.45, 0.45]],
    jaw: { at: [0, -1.0, 1.2], rows: [[0, -1.5, 0.1, 0.8, 0.2, 0.5], [1, -2.2, 2.4, 0.75, 0.2, 0.4], [2, -3.2, 4.6, 0.6, 0.18, 0.4]] },
    muzzle: 5,
    toothless: true,
    eye: [1.42, 0.55, 1.75, 0.44],
    eyeWay: [0.93, 0.26, 0.28],
    nose: null,
    front: { at: [[2.3, 15.0, 5.8], [2.6, 10.6, 4.4], [2.5, 5.4, 5.6], [2.5, 1.2, 5.7]], r: [[1.3, 2.5, 2.5], [1.1, 1.3, 1.4], [0.8, 0.86, 0.86], [0.64, 0.68, 0.68]] },
    hind: { at: [[2.2, 15.2, -6.6], [2.8, 10.6, -4.3], [2.6, 6.9, -8.8], [2.6, 1.2, -7.4]], r: [[1.5, 2.8, 2.9], [1.5, 1.9, 2.2], [0.74, 0.82, 1.02], [0.62, 0.68, 0.68]] },
    hoof: [0.92, 1.6],
    paw: [1, 1],
    tail: { at: [0, 17.2, -10.0], rows: [[0, 0, 0, 0.6, 0.6], [0.25, -1.8, -1.4, 0.8, 0.8], [0.6, -5.8, -2.2, 1.1, 1.1], [0.85, -8.8, -2.4, 0.9, 0.9], [1, -10.8, -2.4, 0.1, 0.1]] },
    ears: { at: [0.95, 1.4, -0.4], way: [0.3, 1, -0.1], len: 2.0, r: 0.6, thick: 0.34 },
    gait: { pace: [48, 110], lift: 1, flex: 0.6, stream: 0.4, wag: 1.2, breath: 1.7, low: 0, stoop: 0.12, graze: [1.35, 0.45, 0.22] },
    lies: 3.4,
  },
  hare: {
    trunk: [[-4.7, 4.5, 0.4, 0.4, 0.4], [-3.9, 4.5, 1.9, 1.7, 1.9], [-1.8, 4.7, 2.4, 2.2, 2.4], [0.6, 4.4, 2.0, 1.7, 2.0], [2.6, 4.7, 1.6, 1.4, 1.7]],
    neck: [[5.9, 3.7, 1.35, 1.25, 1.35]],
    head: [0, 6.6, 4.3],
    skull: [[-0.9, 0.1, 0.6, 0.5, 0.6], [-0.2, 0.25, 1.35, 1.1, 1.05], [0.8, 0.15, 1.35, 1.0, 1.0], [1.9, -0.2, 0.95, 0.75, 0.7], [2.6, -0.35, 0.5, 0.4, 0.4]],
    jaw: { at: [0, -0.4, 0.8], rows: [[0, -0.8, 0.1, 0.6, 0.15, 0.3], [1, -0.85, 1.4, 0.4, 0.15, 0.25]] },
    muzzle: 1.6,
    toothless: true,
    eye: [1.18, 0.42, 0.95, 0.38],
    eyeWay: [0.93, 0.3, 0.2],
    nose: [0, -0.2, 2.6, 0.26],
    front: { at: [[1.0, 3.9, 2.4], [1.2, 2.6, 1.5], [1.1, 1.0, 2.3], [1.1, 0.4, 2.6]], r: [[0.7, 1.0, 1.0], [0.6, 0.7, 0.7], [0.5, 0.5, 0.5], [0.45, 0.45, 0.45]] },
    hind: { at: [[1.4, 3.9, -1.9], [1.9, 2.6, 0.2], [1.7, 1.2, -3.0], [1.7, 0.4, -1.3]], r: [[0.9, 1.7, 1.7], [1.0, 1.4, 1.5], [0.5, 0.55, 0.6], [0.5, 0.5, 0.5]] },
    paw: [0.62, 1.3],
    tail: { at: [0, 5.4, -4.4], rows: [[0, -0.2, 0.2, 0.5, 0.5], [0.5, 0.2, -0.7, 1.0, 1.0], [1, 0.6, -1.5, 0.3, 0.3]] },
    ears: { at: [0.62, 0.95, -0.3], way: [0.2, 1, -0.4], len: 3.7, r: 0.62, thick: 0.34, blunt: 0.42 },
    gait: { hops: true, pace: [30, 80], lift: 1, flex: 1, stream: 0, wag: 3, breath: 4, low: 0, stoop: 0.1, graze: [0.55, 0.3, 0.12] },
    lies: 1.8,
  },
  // broad, warty, all mouth; its hind legs folded under it
  toad: {
    trunk: [[-8.6, 4.0, 0.8, 0.7, 0.8], [-7.2, 4.5, 4.2, 2.3, 3.2], [-3.6, 5.6, 6.3, 3.8, 4.4], [0.4, 6.5, 6.7, 4.2, 4.9], [3.4, 6.8, 6.0, 3.7, 4.5]],
    neck: [[7.0, 5.0, 5.5, 3.2, 4.0]],
    head: [0, 7.1, 5.2],
    skull: [[-1.2, 0.2, 4.4, 2.5, 2.4], [0.6, 0.5, 5.2, 2.8, 1.8], [2.6, 0.2, 4.9, 2.3, 1.2], [4.4, -0.4, 3.7, 1.6, 0.8], [5.7, -0.8, 2.0, 0.9, 0.5], [6.2, -0.9, 0.6, 0.35, 0.3]],
    jaw: { at: [0, -0.9, 0.2], rows: [[0, -1.5, -0.4, 4.6, 0.3, 2.2], [1, -1.5, 2.2, 4.7, 0.3, 2.0], [2, -1.5, 5.4, 2.4, 0.3, 0.9]] },
    muzzle: 9,
    toothless: true,
    eye: [3.25, 2.95, 1.5, 1.05],
    eyeWay: [0.72, 0.42, 0.55],
    nose: null,
    front: { at: [[4.8, 5.6, 3.8], [7.2, 4.0, 1.8], [6.7, 1.4, 4.2], [7.0, 0.6, 5.2]], r: [[1.6, 1.7, 1.7], [1.3, 1.35, 1.35], [0.85, 0.85, 0.85], [0.75, 0.75, 0.75]] },
    hind: { at: [[4.2, 5.2, -4.6], [8.4, 5.6, -0.4], [6.6, 1.6, -5.4], [7.8, 0.6, -2.4]], r: [[2.4, 2.7, 2.7], [2.0, 2.1, 2.1], [1.0, 1.0, 1.05], [0.85, 0.85, 0.85]] },
    paw: [1.8, 2.6],
    ears: null,
    gait: { hops: true, pace: [30, 80], lift: 1, flex: 0.7, stream: 0, wag: 0, breath: 3.1, low: 0, stoop: 0.05, throat: 0.16, graze: [0.1, 0, 0] },
    lies: 5,
  },
  // what goes under a shell (the shell itself: `shell`)
  turtle: {
    trunk: [[-9.5, 6.4, 1, 1, 1], [-8.0, 6.6, 6.0, 2.6, 3.2], [-3, 6.8, 7.6, 3.4, 4.2], [3, 6.8, 7.6, 3.4, 4.2], [8.0, 7.2, 4.6, 2.6, 3.0]],
    neck: [[8.6, 11.0, 2.7, 2.5, 2.6], [10.8, 13.6, 2.3, 2.1, 2.2]],
    head: [0, 12.6, 15.6],
    skull: [[-1.7, 0, 1.7, 1.4, 1.5], [-0.3, 0.3, 2.45, 1.9, 1.6], [1.4, 0.35, 2.5, 1.85, 1.3], [3.0, -0.05, 1.95, 1.4, 0.9], [4.4, -0.5, 1.15, 0.95, 0.6], [5.1, -1.0, 0.4, 0.5, 0.35]],
    jaw: { at: [0, -0.8, 0.8], rows: [[0, -1.3, 0, 1.8, 0.3, 0.8], [1, -1.35, 1.8, 1.5, 0.3, 0.7], [2, -1.35, 3.4, 0.7, 0.25, 0.4]] },
    muzzle: 9,
    toothless: true,
    eye: [1.72, 0.9, 2.3, 0.5],
    eyeWay: [0.78, 0.4, 0.45],
    nose: null,
    front: { at: [[6.2, 6.0, 6.0], [8.4, 4.8, 4.8], [8.2, 2.2, 6.6], [8.4, 0.8, 7.2]], r: [[2.4, 2.4, 2.4], [2.1, 2.1, 2.1], [1.7, 1.7, 1.7], [1.6, 1.6, 1.6]] },
    hind: { at: [[6.0, 6.0, -6.0], [8.0, 4.8, -4.6], [7.8, 2.2, -7.0], [8.0, 0.8, -6.4]], r: [[2.4, 2.4, 2.4], [2.1, 2.1, 2.1], [1.6, 1.6, 1.6], [1.55, 1.55, 1.55]] },
    paw: [1.9, 1.7],
    tail: { at: [0, 6.0, -9.4], rows: [[0, 0, 0, 1.3, 1.2], [0.5, -1.6, -2.6, 0.9, 0.8], [1, -3.4, -5.0, 0.12, 0.12]] },
    ears: null,
    gait: { pace: [900, 1800], long: 6, lift: 0.8, flex: 0.2, stream: 0, wag: 0.8, breath: 1.2, low: 0, stoop: 0.1, graze: [0.5, 0.2, 0] },
    lies: 7,
  },
  // on its knuckles, the shoulders high
  ape: {
    trunk: [[-6.4, 9.2, 0.8, 0.8, 0.8], [-5.4, 9.8, 3.6, 2.4, 3.2], [-2.8, 12.2, 4.6, 3.2, 3.7], [0.2, 15.4, 5.3, 3.9, 4.3], [2.8, 18.4, 5.7, 3.9, 4.7], [4.4, 20.2, 4.8, 3.1, 4.3]],
    neck: [[21.4, 5.8, 3.4, 2.7, 3.3]],
    head: [0, 22.2, 6.8],
    skull: [[-2.1, 0.6, 1.6, 1.4, 1.6], [-0.9, 1.0, 2.9, 2.5, 2.4], [0.8, 1.0, 3.05, 2.5, 2.2], [2.0, 0.35, 2.6, 1.9, 1.6], [3.1, -0.6, 2.15, 1.3, 1.1], [4.1, -0.95, 1.6, 0.9, 0.7], [4.6, -1.1, 0.5, 0.4, 0.3]],
    jaw: { at: [0, -1.3, 0.8], rows: [[0, -2.0, 0, 1.95, 0.3, 0.9], [1, -2.05, 1.7, 1.85, 0.3, 0.95], [2, -1.95, 3.3, 1.2, 0.3, 0.6]] },
    muzzle: 1.5,
    chin: 0.5,
    eyeOn: [1.75, 0.52, 0.56],
    nose: [0, -0.35, 4.45, 0.5],
    front: { at: [[5.0, 19.2, 3.4], [7.6, 11.2, 1.8], [6.6, 3.2, 7.0], [6.6, 1.3, 7.7]], r: [[2.2, 2.5, 2.5], [1.8, 1.9, 1.9], [1.45, 1.5, 1.5], [1.25, 1.3, 1.3]] },
    hind: { at: [[2.8, 9.4, -3.8], [4.8, 6.4, 0.8], [4.0, 2.0, -3.4], [4.2, 0.8, -1.6]], r: [[2.1, 2.5, 2.5], [1.8, 1.9, 1.9], [1.15, 1.2, 1.25], [1.05, 1.05, 1.05]] },
    paw: [1.5, 1.7],
    ears: { at: [2.75, 1.0, 0.1], way: [1, 0.25, -0.35], len: 1.15, r: 0.85, thick: 0.45, blunt: 0.62 },
    gait: { ape: true, arm: 19.2, pace: [34, 84], lift: 1, flex: 0.5, stream: 0, wag: 0, breath: 1.8, low: 0, stoop: 0.12, graze: [0.4, 0.1, 0.1] },
    lies: 5,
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
  const span = T[T.length - 1][0] - T[1][0];
  const [zh, zb, zc] = [0.28, 0.48, 0.72].map((q) => T[1][0] + span * q);
  joint(BELLY, [0, waist(zb)[0], zb], -1);
  joint(CHEST, [0, waist(zc)[0], zc], BELLY);
  joint(HIPS, [0, waist(zh)[0], zh], BELLY);
  const n0 = T[T.length - 1];
  joint(NECK, [0, n0[1], n0[0] - span * 0.03], CHEST);
  joint(HEAD, H, NECK);
  // (chin: how far the head is tipped up)
  const [cc, cs] = [Math.cos(D.chin || 0), Math.sin(D.chin || 0)];
  const tip_ = (x, y, z) => [x, y * cc + z * cs, z * cc - y * cs];
  const at = (x, y, z) => add(H, tip_(x, y, z), big);
  joint(JAW, at(...D.jaw.at), HEAD);
  const stub = { at: [0, T[1][1], T[0][0]], rows: [[0, 0, 0, 0.1, 0.1], [1, 0, -0.1, 0.1, 0.1]] };
  const Tl = D.tail || stub;
  joint(TAIL, Tl.at, HIPS);
  const tail = Tl.rows.map((r) => [r[0], 0, Tl.at[1] + r[1] * (S.tail || 1), Tl.at[2] + r[2] * (S.tail || 1), r[3] * (S.brush || 1), r[4] * (S.brush || 1), r[4] * (S.brush || 1)]);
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
    at: Array.from({ length: S.rings || 21 }, (_, i) => lerp(rows[0][0], end, i / ((S.rings || 21) - 1))), sides: 14, col: body, kind: S.kind || FUR,
    w: along([[-99, HIPS], [zh + span * 0.03, BELLY], [zc - span * 0.07, CHEST], [last + 0.8, NECK], [last + 3 * D.neck.length + 1.6, HEAD]], span * 0.115),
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
  if (D.tail) tube(k, tail, {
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
  f.push(...D.skull.map((r) => [r[0], ...at(0, r[1], r[0]), r[2] * big * (S.jowl || 1), r[3] * big, r[4] * big]));
  const [z0, z1] = [f[0][0], f[f.length - 1][0]];
  const muzzle = D.muzzle ?? 3.0;
  tube(k, f, {
    at: Array.from({ length: 13 }, (_, i) => lerp(z0, z1, (i / 12) ** 0.92)), sides: 12, kind: S.headKind || FUR,
    col: (z, a, p) => {
      const c = Math.cos(a);
      let col = mix(C.face || C.side, C.crown || C.back, smooth(0.35, 0.9, c) * (1 - smooth(muzzle, muzzle + 1.6, z) * 0.55));
      col = mix(col, C.cheek || C.belly, smooth(0.15, -0.45, c) * (1 - 0.2 * smooth(muzzle, z1, z)));
      // (the inside of the mouth, seen when it opens)
      // (a bare face)
      if (C.mask) col = mix(col, C.mask, smooth(0.7, 1.3, z) * smooth(1.02, 0.86, c * (1.2 - 0.1 * z)));
      if (c < -0.88 && z > D.jaw.at[2] - 0.2) col = MOUTH;
      return C.paint && z < muzzle ? C.paint(col, p, c, 99) : col;
    },
    w: () => only(HEAD),
  });
  const jaw = D.jaw.rows.map((r) => [r[0], ...at(0, r[1], r[2] + D.jaw.at[2]), r[3] * big, r[4] * big, r[5] * big]);
  tube(k, jaw, { steps: 5, sides: 8, col: (t, a) => (Math.cos(a) > 0.86 ? MOUTH : C.chin || C.cheek || C.belly), w: () => only(JAW) });
  if (!D.toothless) {
    for (const s of [1, -1]) {
      // (the long ones, above and below)
      const e = D.jaw.rows[D.jaw.rows.length - 1];
      spike(k, at(s * e[3] * 0.95, D.skull[D.skull.length - 2][1] - 0.35, e[2] + D.jaw.at[2] + 0.1), tip_(0, -1, 0.1), 1.15 * big, 0.26 * big, WHITE, only(HEAD), { kind: FLAT, thick: 0.26 * big, steps: 1, sides: 4, ink: false });
      spike(k, at(s * e[3] * 0.8, e[1] + 0.1, e[2] + D.jaw.at[2] - 0.3), tip_(0, 1, 0.1), 0.95 * big, 0.22 * big, WHITE, only(JAW), { kind: FLAT, thick: 0.22 * big, steps: 1, sides: 4, ink: false });
    }
  }
  if (D.nose) {
    const [x, y, z, r] = D.nose;
    k.ball(at(x, y, z), [r * 1.1 * big, r * 0.8 * big, r * 0.7 * big], C.nose || [34, 28, 32], only(HEAD), { sides: 8, rows: 4, kind: FLAT, ink: false });
  }
  // (eyeOn: [how far forward, how far round from the top, how large]: set in the skin just there)
  let [ex, ey, ez, er] = D.eye || [];
  let out = D.eyeWay;
  if (D.eyeOn) {
    const [z, a, r] = D.eyeOn;
    const sk = curve(D.skull);
    const on = (zz, aa) => {
      // (the skin stands square to the way the skull runs, as `tube` lays it)
      const [y, x, u, d] = sk(zz);
      const dir = norm([0, sk(zz + 0.05)[0] - sk(zz - 0.05)[0], 0.1]);
      const h = Math.cos(aa) * (Math.cos(aa) > 0 ? u : d);
      return [Math.sin(aa) * x, y + dir[2] * h, zz - dir[1] * h];
    };
    out = norm(cross(sub(on(z + 0.1, a), on(z - 0.1, a)), sub(on(z, a + 0.05), on(z, a - 0.05))));
    if (out[1] < 0) out = out.map((v) => -v);
    [ex, ey, ez] = add(on(z, a), out, r * 0.1);
    er = r;
  }
  for (const s of [1, -1]) eye(k, at(s * ex, ey, ez), out ? tip_(s * out[0], out[1], out[2]) : [s * 0.78, 0.34, 0.62], er * big * (S.eyes || 1), C.eye, only(HEAD), { slit: S.slit === undefined ? true : S.slit, glow: S.glow, lid: S.fierce ? mix(C.crown || C.back, C.dark, 0.35) : null });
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
  const line = curve(T.map((r) => [r[0], r[1] + r[3] * (1 + (fat - 1) * 0.5)]));
  const carry = along([[-99, HIPS], [zh + span * 0.03, BELLY], [zc - span * 0.07, CHEST]], span * 0.115);
  // (top: how high the back is at z; carry: which bones carry it there)
  const ctx = { k, S, D, C, F, at, big, H, tail, top: (z) => line(z)[0], carry, joints: J, zs: [T[1][0], last] };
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
  const [x, y, z, r] = D.eye || [1.3, 1.6, 2.2, 0.5];
  spike(k, at(x * 0.72, y + 1.5, z - 0.3), [0.36, -0.9, 0.24], 3.4 * big, r * 0.36 * big, col, only(HEAD), { thick: r * 0.5 * big, kind: FLAT, ink: false, blunt: 0.6 });
};

/** Plates lying one over the next down the back. */
const plates = ({ n = 6, col, edge, w = 3.2, from = 0.06, to = 0.98, rise = 0.5 } = {}) => ({ k, top, carry, zs, S }) => {
  for (let i = 0; i < n; i++) {
    const z = lerp(zs[0], zs[1], lerp(from, to, i / (n - 1)));
    const long = ((zs[1] - zs[0]) / n) * 0.92;
    const wide = w * (0.72 + 0.4 * Math.sin((Math.PI * (i + 0.7)) / n)) * (S.fat || 1);
    const y = top(z);
    const ring = (dz, r, h, c) => ({ at: (a) => [Math.sin(a) * r, y - (1 - Math.cos(a)) * r * 0.62 + h, z + dz], col: c, w: carry(z) });
    k.loft([ring(long * 0.7, wide * 0.9, 0.1, col), ring(long * 0.1, wide, rise, col), ring(-long * 0.62, wide * 1.04, rise * 1.5, edge || col), ring(-long * 0.7, wide * 0.98, -0.1, edge || col)], { sides: 8, from: -1.05, to: 1.05, kind: PLATE, out: 1 });
  }
};
/** A stag's antlers: a beam that goes up, back and out, and so many tines off it. */
const antlers = ({ size = 1, col = [214, 190, 150], tip = null, tines = 3, kind = FLAT } = {}) => ({ k, at, big }) => {
  for (const s of [1, -1]) {
    const beam = curve([[0, s * 0.62, 1.5, -0.1], [0.3, s * 1.5, 3.6, -1.7], [0.65, s * 3.2, 5.8, -2.6], [1, s * 3.0, 8.6, -1.2]]);
    const p = (t) => {
      const [x, y, z] = beam(t);
      return at(x * (t ? size : 1), 1.5 + (y - 1.5) * size, z * size);
    };
    const N = 7;
    const pts = [];
    for (let i = 0; i <= N; i++) pts.push({ c: p(i / N), r: [lerp(0.4, 0.13, i / N) * size * big, lerp(0.4, 0.13, i / N) * size * big], col: tip ? mix(col, tip, i / N) : col, w: only(HEAD) });
    k.rope(pts, { sides: 5, kind });
    for (let i = 0; i < tines; i++) {
      const t = 0.26 + (i * 0.6) / tines;
      spike(k, p(t), [s * 0.35, 1, 0.7 - i * 0.2], (2.3 - i * 0.35) * size * big, 0.24 * size * big, col, only(HEAD), { thick: 0.24 * size * big, sides: 4, steps: 2, tip, kind });
    }
  }
};
/** Horns: at, way, len, r, bend; one in the middle if at[0] is 0. */
const horns = ({ at: p, way, len, r, bend = null, col = [226, 214, 190], tip = null, kind = METAL, ridges = 0 }) => ({ k, at, big }) => {
  for (const s of p[0] ? [1, -1] : [1]) {
    const N = ridges ? ridges * 2 : 5;
    const D = norm([s * way[0], way[1], way[2]]);
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      let c = add(at(s * p[0], p[1], p[2]), D, len * t * big);
      if (bend) c = add(c, [s * bend[0], bend[1], bend[2]], len * t * t * big);
      const f = r * big * (1 - 0.86 * t) * (ridges && i % 2 ? 0.84 : 1);
      pts.push({ c, r: [f, f], col: tip ? mix(col, tip, t) : col, w: only(HEAD) });
    }
    k.rope(pts, { sides: 6, kind });
  }
};
/** A mane that stands up along the nape and flickers like fire. */
const crest = ({ n = 7, len = 4.2, col, tip, w = 1.0, to = 2.3, spread = 0.5, soft = 0.5, kind = FUR }) => (x) => {
  const at = nape(x);
  for (let i = 0; i < n; i++) {
    const s = (to * i) / (n - 1);
    const [y, z, , u] = at(s);
    const [y1, z1] = at(Math.min(3, s + 0.4));
    const back = norm([0, y1 - y, z1 - z]);
    const l = len * (0.72 + 0.5 * Math.sin((Math.PI * (i + 1)) / (n + 0.6)));
    const b = s < 0.4 ? only(HEAD) : s < 1.6 ? only(NECK) : [[NECK, 0.4], [CHEST, 0.6]];
    for (const e of spread ? [0, 1, -1] : [0]) {
      if (e && i % 2 === (e > 0 ? 0 : 1)) continue;
      const up = norm([e * 0.72, 0.85, 0.35]);
      const d = norm(add(up, back, 0.75));
      spike(x.k, [e * spread * 1.4, y + u * (e ? 0.72 : 0.86), z + back[2] * 0.2], d, l * (e ? 0.78 : 1), w, col, b, { thick: 0.42, tip, soft, bend: add([0, 0.16, 0], back, 0.3), sides: 4, steps: 4, kind });
    }
  }
};
/** Fur, or flame, standing back from the joints of the legs. */
const legtufts = ({ len = 2.2, col, tip, w = 0.7 }) => ({ k, F }) => {
  F.legs.forEach((g, n) => {
    const p = F.bones[n < 2 ? g.lo : g.foot];
    for (const [i, up] of [[0, 0.5], [1, 0.05]]) spike(k, [p[0], p[1] + 0.3 - i * 0.7, p[2] - 0.6], [Math.sign(p[0]) * 0.2, up, -1], len * (1 - i * 0.22), w, col, only(n < 2 ? g.lo : g.foot), { thick: 0.3, tip, soft: 0.3, sides: 4, steps: 2 });
  });
};
const beard = ({ len = 2.6, col, tip = col }) => ({ k, D, H, big }) => {
  const r = D.jaw.rows[D.jaw.rows.length - 1];
  for (const x of [0, 0.34, -0.34]) spike(k, [x * big, H[1] + (r[1] - 0.2) * big, H[2] + (r[2] + D.jaw.at[2] - 0.8) * big], [x * 0.5, -1, -0.15], len * (x ? 0.72 : 1) * big, 0.42 * big, col, only(JAW), { thick: 0.3 * big, tip, soft: 0.45, sides: 4, steps: 3 });
};
/** A stone lion's curls. */
const curls = ({ col, r = 1.35, rows = 4 }) => (x) => {
  const { k } = x;
  const at = nape(x);
  for (let i = 0; i < rows; i++) {
    const s = 0.05 + i * 0.52;
    const [y, z, w, u, d] = at(s);
    const n = 9;
    for (let j = 0; j < n; j++) {
      const a = ((j + (i % 2) * 0.5) / n) * TAU;
      const [si, co] = [Math.sin(a), Math.cos(a)];
      const b = s < 0.35 ? only(HEAD) : s < 1.4 ? only(NECK) : only(CHEST);
      k.ball([si * w * 1.02, y + co * (co > 0 ? u : d) * 1.02, z - 0.3], [r, r, r * 0.9], mix(col, [60, 58, 60], ((i + j) % 3) * 0.08), b, { sides: 7, rows: 4, kind: STONE });
    }
  }
};
/** What a beast of burden carries: a cloth over the back and a bundle down each side. */
const pack = ({ cloth: c, trim, load, z = -1.4, y = 0 }) => ({ k, top, carry, zs }) => {
  const h = top(z) + y;
  const w = carry(z);
  const ring = (dz, r, col) => ({ at: (a) => [Math.sin(a) * r, h + 0.35 - (1 - Math.cos(a)) * 5.0, z + dz], col, w });
  k.loft([ring(3.3, 4.0, trim), ring(2.7, 4.05, trim), ring(2.7, 4.05, c), ring(-2.7, 4.05, c), ring(-2.7, 4.05, trim), ring(-3.3, 4.0, trim)], { sides: 10, from: -1.62, to: 1.62, kind: CLOTH, out: 1 });
  for (const s of [1, -1]) {
    k.ball([s * 5.0, h - 4.0, z], [1.9, 2.9, 3.6], load, w, { sides: 10, rows: 6, kind: CLOTH });
    for (const d of [-1.4, 1.4]) k.rope([{ c: [s * 3.2, h - 0.5, z + d], r: [0.24, 0.24], col: trim, w }, { c: [s * 6.6, h - 2.4, z + d], r: [0.24, 0.24], col: trim, w }, { c: [s * 6.7, h - 5.2, z + d], r: [0.24, 0.24], col: trim, w }, { c: [s * 4.6, h - 7.0, z + d], r: [0.24, 0.24], col: trim, w }], { x: [0, 0, 1], sides: 4, kind: CLOTH, ink: false });
  }
  void zs;
};
/** An iron trap shut on a hind leg. */
const trap = ({ k, F }) => {
  const p = F.bones[F.legs[3].foot];
  const at_ = [p[0], 1.1, p[2] + 1.2];
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push({ c: [at_[0] + Math.sin((i / 10) * TAU) * 1.7, 1.1, at_[2] + Math.cos((i / 10) * TAU) * 1.7], r: [0.34, 0.34], col: [96, 92, 96], w: only(F.legs[3].foot) });
  k.rope(pts, { x: [0, 1, 0], sides: 4, kind: METAL });
  for (let i = 0; i < 7; i++) spike(k, [at_[0] + Math.sin((i / 7) * TAU) * 1.6, 1.2, at_[2] + Math.cos((i / 7) * TAU) * 1.6], [-Math.sin((i / 7) * TAU) * 0.5, 1, -Math.cos((i / 7) * TAU) * 0.5], 1.1, 0.26, [120, 116, 120], only(F.legs[3].foot), { thick: 0.26, sides: 4, steps: 1, kind: METAL, ink: false });
  k.ball([at_[0], 1.5, at_[2] - 0.6], [0.95, 0.8, 0.95], [168, 40, 38], only(F.legs[3].foot), { sides: 7, rows: 4, kind: FLAT, ink: false });
};

// ── which is which ──

/** A coat out of the painted ones' three colours. */
const coat = (side, dark, eye_, more = {}) => ({ side, dark, eye: eye_, back: mix(side, dark, 0.7), belly: mix(side, WHITE, 0.5), leg: mix(side, WHITE, 0.16), ...more });

const wolf = (side, dark, eye_, more = {}) => ({
  like: 'dog', fierce: true, head: 1.08, more: [jowls(), mane({ rows: 1, long: 4, out: 0.75, from: 0.35 })], ...more,
  coat: coat(side, dark, eye_, { cheek: mix(side, WHITE, 0.55), ear: mix(side, dark, 0.75), earTip: dark, ...more.coat }),
});

const GOLD_EYE = [250, 206, 80];
const fox = (side, more = {}) => ({
  like: 'dog', size: 0.66, ears: 1.32, head: 1.06, stout: 0.78, brush: 1.75, tail: 1.2, neck: 0.95, fat: 0.88, more: [jowls(1.8)], graze: false, wary: 260, foot: 8, ...more,
  coat: { ...coat(side, [70, 50, 48], [236, 180, 70]), ...more.coat },
});
const qilin = (more) => ({ like: 'qilin', size: 1.25, kind: SCALE, legKind: HIDE, headKind: HIDE, slit: true, rings: 26, foot: 10, ...more });

/** Warts, or whatever stands in lumps on a back. */
const warts = ({ n = 16, r = 0.7, col, span = 1.1 }) => ({ k, D, S, carry }) => {
  const T = D.trunk;
  const f = curve(T);
  for (let i = 0; i < n; i++) {
    const u = (i * 0.618034) % 1;
    const z = lerp(T[1][0] + 0.6, T[T.length - 1][0], (i + 0.5) / n);
    const a = (u * 2 - 1) * span;
    const [y, x, up] = f(z);
    const s = r * (0.6 + 0.8 * ((i * 0.37) % 1));
    k.ball([Math.sin(a) * x * 0.97 * (S.fat || 1), y + Math.cos(a) * up * 0.97, z], [s, s * 0.7, s], Array.isArray(col[0]) ? col[i % col.length] : col, carry(z), { sides: 7, rows: 4, kind: HIDE, ink: r > 1 });
  }
};
/** The bulges the eyes of a toad sit in. */
const bulges = ({ r = 1.5, col = null }) => ({ k, D, C, at, big }) => {
  for (const s of [1, -1]) k.ball(at(s * (D.eye[0] - 0.55), D.eye[1] - 0.35, D.eye[2] - 0.7), [r * big, r * 0.95 * big, r * big], col || C.back, only(HEAD), { sides: 9, rows: 6, kind: HIDE });
};
/** A shell over the back. at y, so long, wide, high; rim: how it stands out. */
const shell = ({ y = 6.2, long = 10.6, wide = 9.4, high = 7.6, col, rim, kind = SHELL, knob = 0 }) => ({ k }) => {
  const w = only(BELLY);
  const ring = (f, h, c) => ({ at: (a) => [Math.sin(a) * wide * f, y + h, Math.cos(a) * long * f], col: c, w });
  const rows = [ring(0.72, -2.4, rim), ring(0.98, -1.5, rim), ring(1.1, -0.5, rim), ring(1.08, 0.35, rim), ring(1.0, 0.7, rim), ring(1.0, 0.7, col)];
  for (const e of [0.2, 0.42, 0.66, 0.9, 1.14, 1.36, 1.5707]) rows.push(ring(Math.cos(e) ** 0.86, 0.7 + Math.sin(e) * high, (a, p) => mix(col, rim, 0.25 * Math.sin(p[0] * 1.3 + p[2]))));
  k.loft(rows, { sides: 22, kind });
  for (let i = 0; i < knob; i++) {
    const z = lerp(-long * 0.7, long * 0.6, i / (knob - 1));
    const h = Math.sqrt(1 - (z / long) ** 2) * high;
    spike(k, [0, y + 0.4 + h, z], [0, 1, -0.5], 2.0, 1.1, rim, w, { thick: 1.1, kind: PLATE, steps: 2, sides: 5 });
  }
};
/** (3.2) What has come to grow on a shell in three thousand years: moss, and a willow. (o: as the shell it grows on) */
const grown = ({ y, long, wide, high }) => ({ k }) => {
  const w = only(BELLY);
  const top = (r) => y + 0.7 + Math.sin(Math.acos(r ** (1 / 0.86))) * high;
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4;
    const r = 0.16 + 0.72 * ((i * 0.618) % 1);
    const s = 1.1 + ((i * 0.37) % 1) * 1.1;
    k.ball([Math.sin(a) * wide * r, top(r) - 0.12, Math.cos(a) * long * r], [s * 1.25, 0.42, s], i % 3 ? [92, 128, 66] : [124, 152, 82], w, { sides: 7, rows: 4, kind: FELL, ink: false });
  }
  // (a hand high: a crooked stem, and what hangs from it)
  const [x, z] = [-1.6, -2.2];
  const g = top(0.3);
  spike(k, [x, g - 0.3, z], [0.12, 1, 0.05], 5.6, 0.42, [88, 70, 50], w, { thick: 0.42, bend: [0.1, 0, 0.16], kind: BARK, steps: 4, sides: 5, blunt: 0.5 });
  const c = [x + 1.1, g + 5.3, z + 1];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    const far = 1.5 + (i % 3) * 0.55;
    const drop = 2.2 + (i % 4) * 0.55;
    spike(k, [c[0] + Math.sin(a) * 0.3, c[1], c[2] + Math.cos(a) * 0.3], [Math.sin(a), 0.5, Math.cos(a)], far * 1.5, 0.62, i % 2 ? [142, 174, 88] : [112, 150, 74], w, { thick: 0.5, bend: [0, (-drop / far) * 1.1, 0], soft: 0.5, kind: FELL, steps: 5, sides: 4, blunt: 0.3, ink: false });
  }
};
/** …of 老黿: hardly a hump. */
const OLD_SHELL = { y: 6.2, long: 11.6, wide: 10.4, high: 4.1 };
/** The stone a 贔屭 bears: nothing has been written on it. */
const stele = ({ col, top = 34, wide = 6.4, thick: d = 1.9, y = 12 }) => ({ k }) => {
  const w = only(BELLY);
  const box = (h0, h1, x, z, c, round_ = 0) => {
    const sq = (h, fx, fz) => ({ at: (a) => {
      const [s, o] = [Math.sin(a), Math.cos(a)];
      const m = Math.max(Math.abs(s), Math.abs(o));
      return [(s / m) * x * fx, h, (o / m) * z * fz];
    }, col: c, w });
    const rows = [sq(h0, 1e-3, 1e-3), sq(h0, 1, 1), sq(h1, 1, 1)];
    if (round_) for (const e of [0.4, 0.8, 1.2]) rows.push(sq(h1 + Math.sin(e) * round_, Math.cos(e), 1));
    rows.push(sq(h1 + (round_ ? round_ : 0), 1e-3, round_ ? 1 : 1e-3));
    k.loft(rows, { sides: 8, angles: [0.785, 2.356, 3.927, 5.498].flatMap((a) => [a - 0.0001, a + 0.0001]), kind: STONE });
  };
  box(y, y + 2.4, wide * 1.3, d * 2.1, mix(col, [40, 38, 44], 0.2));
  box(y + 2.4, top, wide, d, col, 3.4);
};

export const QUADS = {
  wolf: wolf([152, 147, 138], [64, 62, 68], [240, 194, 84]),
  demon_wolf: wolf([82, 66, 64], [34, 27, 32], [255, 74, 44], { size: 1.34, glow: true, neck: 1.1, more: [jowls(2), mane({ rows: 2, long: 4.4 })], coat: { belly: [104, 82, 74], cheek: [112, 88, 80] } }),
  wolf_king: wolf([178, 179, 182], [96, 98, 106], [250, 204, 66], { size: 1.8, neck: 1.2, stout: 1.1, brush: 1.25, more: [jowls(2.4), mane({ rows: 3, long: 5.4, out: 1.9 }), scar()] }),
  sand_wolf: wolf([204, 170, 116], [122, 92, 58], [244, 196, 70], { size: 1.07, ears: 1.15 }),
  ice_wolf: wolf([226, 232, 240], [136, 152, 176], [90, 190, 255], { size: 1.09, glow: true, more: [jowls(1.9), mane({ rows: 1, long: 4.4, out: 0.9, from: 0.35 })] }),
  bailang_king: wolf([244, 246, 250], [170, 182, 204], [96, 190, 255], { size: 1.62, glow: true, neck: 1.2, stout: 1.08, brush: 1.3, more: [jowls(2.4), mane({ rows: 3, long: 5.4, out: 1.8 }), scar([176, 70, 74])] }),
  fox: fox([246, 244, 240], { coat: { back: [226, 228, 236], belly: [255, 253, 248], leg: [244, 242, 240], dark: [176, 182, 200], tip: [190, 220, 252], eye: [70, 156, 250], ear: [214, 218, 230], cheek: [255, 253, 248] }, auras: [{ of: 'foxfire', bone: TAIL2, tip: true, r: 4.6 }] }),
  redfox: fox([222, 122, 58], { coat: { back: [196, 94, 42], belly: [252, 240, 222], cheek: [252, 240, 222], leg: [170, 84, 48], sock: [54, 38, 38], tip: [252, 246, 236], tipFrom: 0.72, ear: [180, 84, 40], earTip: [50, 36, 36] } }),
  fox_trapped: fox([246, 244, 240], { coat: { back: [226, 228, 236], belly: [255, 253, 248], leg: [244, 242, 240], dark: [176, 182, 200], tip: [214, 226, 244], eye: [70, 156, 250], ear: [214, 218, 230], cheek: [255, 253, 248] }, more: [jowls(1.8), trap] }),
  bear: {
    like: 'bear', size: 1.36, claws: 1.5, foot: 12, slit: null, more: [plates({ n: 6, col: [116, 120, 130], edge: [168, 172, 180] })],
    coat: { ...coat([82, 68, 60], [40, 33, 34], [226, 158, 74]), belly: [96, 80, 68], cheek: [142, 108, 82], leg: [66, 54, 50], face: [84, 70, 62], crown: [62, 52, 50] },
  },
  fire_tiger: {
    like: 'cat', size: 1.52, stout: 1.12, fat: 1.06, neck: 1.08, head: 1.12, kind: STRIPE, headKind: STRIPE, rings: 25, slit: false, fierce: true, claws: 0.9, foot: 11, more: [jowls(2.2)],
    coat: { ...coat([232, 118, 46], [44, 26, 28], [255, 226, 96]), back: [214, 90, 34], belly: [252, 236, 212], cheek: [253, 242, 226], leg: [232, 126, 58], sock: [246, 200, 160], ear: [58, 32, 30], tip: [255, 190, 80], tipFrom: 0.86, nose: [150, 70, 62] },
    auras: [{ of: 'flame', bone: HIPS, up: true, r: 5.4 }, { of: 'flame', bone: BELLY, up: true, r: 6 }, { of: 'flame', bone: CHEST, up: true, r: 6.4 }, { of: 'flame', bone: TAIL2, tip: true, r: 6.4 }],
  },
  snow_leopard: {
    like: 'cat', size: 1.06, kind: SPOTS, headKind: SPOTS, brush: 1.7, tail: 1.05, slit: false, more: [jowls(1.6)],
    coat: { ...coat([226, 226, 222], [70, 70, 80], [150, 210, 226]), back: [200, 202, 208], belly: [252, 252, 248], leg: [230, 230, 226], tip: [84, 84, 92], nose: [150, 110, 108] },
  },
  jy_leopard: {
    like: 'cat', size: 1.06, kind: SPOTS, headKind: SPOTS, brush: 1.05, slit: false,
    coat: { ...coat([240, 184, 76], [58, 40, 34], [140, 214, 120]), back: [226, 160, 56], belly: [252, 238, 204], leg: [240, 194, 96], tip: [60, 42, 36], nose: [140, 80, 70] },
  },
  deer: {
    like: 'deer', size: 1, kind: FAWN, legKind: FELL, slit: null, wary: 240, foot: 9, more: [antlers({ size: 0.72 })],
    coat: { ...coat([192, 138, 88], [82, 58, 46], [34, 26, 26]), back: [166, 112, 68], belly: [244, 228, 198], leg: [172, 122, 78], sock: [120, 84, 58], tip: [252, 248, 238], tipFrom: 0.5, ear: [166, 116, 74], inner: [236, 206, 176], cheek: [238, 216, 184], hoof: [56, 42, 40], nose: [44, 34, 34] },
  },
  spirit_deer: {
    like: 'deer', size: 1.12, kind: FAWN, legKind: FELL, slit: null, wary: 260, foot: 9, more: [antlers({ size: 1.05, col: [170, 236, 208], tip: [236, 255, 246], tines: 4, kind: GLOW })],
    coat: { ...coat([212, 240, 226], [120, 176, 160], [60, 150, 130]), back: [184, 226, 210], belly: [248, 255, 250], leg: [206, 236, 222], sock: [160, 214, 196], tip: [250, 255, 252], ear: [190, 228, 212], inner: [236, 250, 240], cheek: [246, 254, 248], hoof: [120, 190, 168], nose: [90, 140, 126] },
    auras: [{ of: 'grace', bone: BELLY, r: 46, col: [150, 240, 205] }],
  },
  rabbit: {
    like: 'hare', size: 1.3, slit: null, wary: 170, foot: 5,
    coat: { ...coat([184, 164, 142], [96, 80, 70], [40, 28, 28]), back: [156, 136, 116], belly: [246, 240, 230], leg: [190, 172, 150], tip: [255, 253, 248], tipFrom: 0.2, inner: [230, 184, 170], cheek: [226, 212, 194], nose: [200, 130, 122] },
  },
  camel: {
    like: 'camel', size: 1.02, slit: null, wary: 120, foot: 12, neck: 1, more: [pack({ cloth: [156, 50, 44], trim: [226, 178, 88], load: [168, 142, 104], z: -1.0, y: 1.2 })],
    coat: { ...coat([204, 164, 112], [116, 84, 56], [40, 28, 26]), back: [176, 134, 86], belly: [222, 192, 146], leg: [200, 162, 114], ear: [176, 134, 86] },
  },
  mule: {
    like: 'horse', size: 0.86, ears: 1.75, slit: null, foot: 11, more: [pack({ cloth: [110, 92, 70], trim: [72, 56, 46], load: [186, 164, 122] })],
    coat: { ...coat([132, 110, 94], [60, 48, 46], [34, 26, 26]), back: [106, 86, 76], belly: [186, 166, 146], cheek: [196, 178, 158], sock: [74, 60, 56] },
  },
  ice_qilin: qilin({
    more: [horns({ at: [0.85, 1.5, 0.2], way: [0.34, 1, -0.5], len: 6.2, r: 0.52, bend: [0.1, 0.05, -0.5], col: [168, 206, 236], tip: [246, 252, 255] }), crest({ col: [150, 200, 244], tip: [240, 250, 255], n: 8, len: 5 }), beard({ col: [196, 224, 246], tip: [250, 253, 255], len: 3 }), legtufts({ col: [160, 206, 244], tip: [240, 250, 255], len: 2.8 })],
    glow: true, coat: { ...coat([216, 233, 246], [104, 146, 190], [72, 176, 255]), back: [178, 210, 238], belly: [248, 252, 254], leg: [168, 200, 230], sock: [130, 172, 214], hoof: [84, 128, 184], tip: [240, 250, 255], tipFrom: 0.6, face: [214, 232, 246], cheek: [240, 248, 253] },
    auras: [{ of: 'frost', bone: BELLY, r: 30 }],
  }),
  baize: qilin({
    more: [horns({ at: [0.8, 1.5, 0.3], way: [0.24, 1, -0.55], len: 5.6, r: 0.48, bend: [0.06, 0.02, -0.4], col: [226, 178, 92], tip: [255, 236, 178] }), crest({ col: [168, 206, 240], tip: [246, 250, 255], n: 8, len: 5.4 }), beard({ col: [240, 234, 220], tip: [255, 253, 246], len: 4.2 }), legtufts({ col: [240, 214, 150], tip: [255, 248, 226], len: 2.4 })],
    coat: { ...coat([250, 245, 232], [190, 160, 110], [70, 158, 214]), back: [240, 228, 202], belly: [255, 253, 247], leg: [244, 224, 176], sock: [236, 202, 134], hoof: [206, 158, 80], tip: [176, 212, 244], tipFrom: 0.6, face: [252, 248, 238], cheek: [255, 253, 247] },
    auras: [{ of: 'grace', bone: CHEST, r: 60, col: [255, 226, 160] }],
  }),
  xiezhi: qilin({
    size: 1.42, stout: 1.15, fat: 1.08, neck: 1.1, fierce: true, more: [horns({ at: [0, 1.7, 1.0], way: [0, 1, 0.42], len: 7.6, r: 0.72, bend: [0, 0.1, 0.2], col: [214, 220, 236], tip: [255, 255, 255], ridges: 4 }), crest({ col: [150, 176, 224], tip: [236, 244, 255], n: 9, len: 5.4 }), legtufts({ col: [120, 146, 204], tip: [226, 238, 255], len: 3 })],
    coat: { ...coat([74, 82, 128], [30, 32, 62], [255, 224, 110]), back: [48, 54, 94], belly: [116, 126, 172], leg: [58, 64, 106], sock: [44, 48, 84], hoof: [30, 32, 60], tip: [206, 224, 250], tipFrom: 0.6, face: [80, 90, 138], cheek: [128, 138, 186] },
  }),
  toad: {
    like: 'toad', size: 1.12, kind: HIDE, headKind: HIDE, legKind: HIDE, slit: true, foot: 9, level: true, more: [bulges({}), warts({ n: 18, r: 0.75, col: [118, 130, 62] })],
    coat: { ...coat([112, 122, 62], [62, 70, 40], [238, 192, 74]), back: [84, 96, 48], belly: [214, 206, 158], cheek: [186, 184, 128], leg: [104, 114, 58], chin: [214, 206, 158] },
  },
  toad_king: {
    like: 'toad', size: 1.95, fat: 1.08, kind: HIDE, headKind: HIDE, legKind: HIDE, slit: true, glow: true, foot: 10, level: true, eyes: 1.15, more: [bulges({ r: 1.7 }), warts({ n: 15, r: 1.35, col: [[232, 190, 74], [214, 158, 60]] })],
    coat: { ...coat([104, 66, 118], [50, 32, 62], [255, 116, 52]), back: [78, 46, 94], belly: [214, 186, 206], cheek: [172, 132, 168], leg: [96, 60, 110], chin: [214, 186, 206] },
  },
  xuan_turtle: {
    like: 'turtle', size: 1.55, kind: HIDE, headKind: HIDE, legKind: HIDE, claws: 1.2, foot: 13, level: true, slit: true, more: [shell({ col: [58, 84, 78], rim: [34, 50, 52] })],
    coat: { ...coat([84, 104, 92], [40, 54, 54], [250, 206, 84]), back: [64, 84, 76], belly: [170, 176, 146], cheek: [138, 150, 124], leg: [76, 96, 86], claw: [206, 200, 176] },
  },
  // (3.2) the old one of 雲夢大澤: soft-shelled, flat, as wide as a cart (snout: how far its teeth are before the joint of its head)
  lao_yuan: {
    like: 'turtle', size: 2.3, kind: HIDE, headKind: HIDE, legKind: HIDE, claws: 1.5, foot: 15, level: true, slit: true, neck: 0.92, paws: 1.35, rings: 34, top: 19,
    gait: { crane: true, snout: 5, pace: [900, 1800], stoop: 0.1 },
    more: [shell({ ...OLD_SHELL, col: [92, 94, 64], rim: [140, 134, 98], kind: HIDE }), grown(OLD_SHELL)],
    coat: { ...coat([104, 104, 78], [58, 60, 48], [240, 200, 84]), back: [84, 86, 64], belly: [190, 182, 146], cheek: [168, 160, 124], leg: [98, 98, 74], claw: [214, 206, 180] },
  },
  bixi: {
    like: 'turtle', size: 1.75, kind: STONE, headKind: STONE, legKind: STONE, foot: 14, level: true, slit: null, head: 1.15, top: 36, more: [shell({ col: [150, 148, 144], rim: [116, 114, 114], kind: STONE }), stele({ col: [168, 166, 162] })],
    coat: { ...coat([146, 144, 140], [96, 94, 96], [46, 44, 48]), back: [128, 126, 124], belly: [160, 158, 152], cheek: [154, 152, 146], leg: [140, 138, 134], chin: [150, 148, 142] },
  },
  shanxiao: {
    like: 'ape', size: 0.98, fierce: true, foot: 9, slit: null,
    coat: { ...coat([124, 96, 68], [58, 44, 38], [250, 214, 90]), back: [92, 68, 50], belly: [176, 148, 110], leg: [110, 84, 60], sock: [70, 54, 48], cheek: [214, 176, 96], mask: [198, 52, 48], nose: [70, 120, 206], ear: [124, 96, 68], chin: [222, 186, 110] },
  },
  snow_ape: {
    like: 'ape', size: 1.18, fierce: true, foot: 10, slit: null, more: [mane({ rows: 1, long: 3, out: 0.6, from: 0.05, points: 11 })],
    coat: { ...coat([236, 238, 242], [120, 134, 158], [110, 196, 246]), back: [214, 220, 230], belly: [248, 249, 250], leg: [226, 230, 238], sock: [120, 128, 146], cheek: [244, 246, 250], mask: [122, 128, 144], nose: [70, 72, 84], ear: [190, 198, 212], chin: [150, 156, 170] },
  },
  cangwu_ape: {
    like: 'ape', size: 1.1, fierce: true, foot: 10, slit: null,
    coat: { ...coat([104, 72, 50], [50, 34, 30], [246, 190, 78]), back: [80, 54, 40], belly: [138, 100, 70], leg: [92, 62, 46], sock: [48, 36, 34], cheek: [124, 88, 62], mask: [60, 44, 42], nose: [32, 26, 28], ear: [80, 56, 44], chin: [74, 54, 48] },
  },
  ape_king: {
    like: 'ape', size: 1.72, stout: 1.12, fat: 1.08, fierce: true, glow: true, foot: 11, slit: null, more: [mane({ rows: 2, long: 4.4, out: 1.1, from: 0.05, points: 11 }), scar([96, 190, 250])],
    coat: { ...coat([232, 235, 242], [96, 112, 142], [90, 200, 255]), back: [156, 168, 190], belly: [246, 248, 250], leg: [214, 220, 232], sock: [96, 106, 128], cheek: [240, 244, 250], mask: [96, 104, 126], nose: [54, 58, 74], ear: [170, 180, 200], chin: [130, 138, 158] },
  },
  star_beast: {
    like: 'cat', size: 1.62, stout: 1.4, fat: 1.2, neck: 1.25, head: 1.36, kind: STONE, headKind: STONE, legKind: STONE, glow: true, slit: null, ears: 0.9, foot: 12, level: true, eyes: 1.1, more: [curls({ col: [142, 140, 134] })],
    coat: { ...coat([156, 153, 145], [92, 90, 88], [168, 216, 255]), back: [138, 136, 130], belly: [170, 167, 158], leg: [150, 147, 140], tip: [168, 164, 154], nose: [96, 94, 92], cheek: [166, 163, 154], inner: [100, 98, 96] },
  },
};

for (const S of Object.values(QUADS)) {
  S.make = (S_) => quad(S_, BUILD[S_.like]);
  S.top ??= BUILD[S.like].head[1] + 5 * (S.head || 1);
}
