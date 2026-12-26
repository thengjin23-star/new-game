// (3.1) The ones that are like nothing else: sharks, 夔, the thunder beast, ink that creeps, a swarm, and the birds. Feet at
// y 0 (of what swims: the water's face), facing +z, their left +x. How they go: gl/oddgaits.js, gl/gaits.js "upright".

import { Clay, TAU, lerp, smooth, mix, add, norm, cross } from './clay.js';
import { boned, MOST, HIP_, BREAST, SKULL, CHOP, ARM_L, ARM_R, LEG_L } from './gaits.js';
import { FORE, HIND, STEM, FLUKE, GULP, FIN_L, FIN_R, POOL, HUMP, CREST, REACH_L, REACH_R, TRUNK, N1, N2, BEAK, WING_L, WING_R, RUMP, FOLD_L, FOLD_R, SHANK_L, SHANK_R } from './oddgaits.js';
import { FUR, HIDE, FLAT, GLOW, METAL, HAIR, SKIN, WYRM, PLATE, DARK, WHITE, MOUTH, only, deep, pale, along, tube, spike, eye } from './beastkit.js';

const own = (i) => {
  const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return v - Math.floor(v);
};
const filled = (J, w = 0) => {
  while (J.length < MOST) J.push([0, 0, 0, w]);
  for (let i = 0; i < MOST; i++) J[i] ||= [0, 0, 0, w];
  return J;
};
const rest = (J) => J.map((j) => j.slice(0, 3));

/** A thin thing like a fin or a wing: its outline [[along, out]…] both edges, laid in the plane (way, out) from p. */
function vane(k, p, way, out, rows, col, w, { thick = 0.3, soft = 0, kind = 0, rays = 0 } = {}) {
  const N = norm(cross(way, out));
  const M = 8;
  k.loft(rows.map(([a, b, o], j) => ({
    at: (i) => {
      const u = Math.round(i);
      // round the edge: along one face from front to back, back along the other
      const f = u <= M ? u / M : (2 * M - u) / M;
      const s = u === 0 || u === M ? 0 : u < M ? 1 : -1;
      const fat = thick * Math.sin(Math.PI * Math.min(1, f * 1.15 + 0.04)) * (1 - 0.7 * (j / (rows.length - 1)));
      return add(add(add(p, way, lerp(a, b, f)), out, o), N, s * fat);
    },
    col: typeof col === 'function' ? (i) => col(j / (rows.length - 1), Math.round(i) <= M ? Math.round(i) / M : (2 * M - Math.round(i)) / M) : col,
    w: typeof w === 'function' ? w(j / (rows.length - 1)) : w,
    soft: soft * (j / (rows.length - 1)),
  })), { angles: Array.from({ length: 2 * M }, (_, i) => i), shut: true, kind });
  void rays;
}

// ── in the sea ──

function shark(S) {
  const k = new Clay();
  const C = S.coat;
  const J = [];
  J[FORE] = [0, 0, 4, -1];
  J[HIND] = [0, 0, -2, FORE];
  J[STEM] = [0, 0.2, -9, HIND];
  J[FLUKE] = [0, 0.3, -14.4, STEM];
  J[GULP] = [0, -1.4, 10.6, FORE];
  J[FIN_L] = [3.2, -1.2, 5.4, FORE];
  J[FIN_R] = [-3.2, -1.2, 5.4, FORE];
  const w = along([[-1e3, FLUKE], [-14.4, STEM], [-9, HIND], [-1, FORE]], 2);
  if (!S.bones) {
    tube(k, [[-15.4, 0, 0.3, -15.4, 0.3, 0.7, 0.7], [-12, 0, 0.2, -12, 0.75, 1.0, 0.9], [-7, 0, 0, -7, 1.9, 2.0, 1.8], [-1, 0, 0, -1, 3.2, 3.2, 2.9], [5, 0, 0, 5, 3.7, 3.6, 3.2], [10, 0, 0.1, 10, 3.0, 2.8, 2.2], [14, 0, 0.5, 14, 1.9, 1.5, 0.9], [16.4, 0, 0.7, 16.4, 0.8, 0.6, 0.4], [17, 0, 0.7, 17, 0.2, 0.2, 0.2]], {
      steps: 20, sides: 14, kind: HIDE, w,
      col: (s, a) => { const c = Math.cos(a); return s > 10 && s < 15 && c < -0.62 ? MOUTH : mix(C.belly, C.back, smooth(-0.28, 0.12, c + 0.1 * Math.sin(s * 0.5))); },
    });
    // the jaw, and teeth in rows
    tube(k, [[9.4, 0, -1.7, 9.4, 2.4, 0.3, 0.9], [12, 0, -1.5, 12, 1.9, 0.3, 0.75], [14.2, 0, -1.0, 14.2, 0.9, 0.25, 0.45]], { steps: 5, sides: 10, kind: HIDE, w: () => only(GULP), col: (s, a) => (Math.cos(a) > 0.7 ? MOUTH : C.belly) });
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4;
      const z = 14.4 - 3.4 * u * u;
      spike(k, [u * 1.75, -0.7, z], [0, -1, 0.1], 0.9, 0.26, WHITE, only(FORE), { kind: FLAT, thick: 0.2, steps: 1, sides: 4, ink: false });
      spike(k, [u * 1.6, -1.3, z - 0.4], [0, 1, 0.1], 0.8, 0.24, WHITE, only(GULP), { kind: FLAT, thick: 0.2, steps: 1, sides: 4, ink: false });
    }
    for (const s of [1, -1]) {
      k.ball([s * 2.36, 0.8, 11.6], [0.3, 0.42, 0.42], [16, 16, 20], only(FORE), { sides: 7, rows: 5, kind: FLAT, ink: false });
      for (let i = 0; i < 4; i++) k.rope([{ c: [s * 3.36, 0.9, 7.6 - i * 0.9], r: [0.12, 0.16], col: deep(C.back, 0.5), w: only(FORE) }, { c: [s * 3.4, -1.1, 7.3 - i * 0.9], r: [0.12, 0.16], col: deep(C.back, 0.5), w: only(FORE) }], { x: [0, 0, 1], sides: 4, ink: false });
    }
  } else {
    // nothing left but the bones of it, and it swims yet
    const B = C.bone;
    for (let i = 0; i < 17; i++) {
      const z = 8.4 - i * 1.4;
      const r = lerp(0.95, 0.36, i / 16);
      k.ball([0, 0.4, z], [r, r, 0.62], mix(B, C.dark, 0.14 * (i % 2)), w(z), { sides: 7, rows: 5 });
      spike(k, [0, 0.9, z], [0, 1, -0.5], 1.6 * (1 - i / 22), 0.24, B, w(z), { thick: 0.24, steps: 1, sides: 4, kind: 0 });
    }
    for (let i = 0; i < 8; i++) {
      const z = 6.6 - i * 1.4;
      const r = 3.4 * Math.sin(Math.PI * (0.32 + i * 0.075));
      for (const s of [1, -1]) k.rope([0, 0.35, 0.7, 1].map((t) => ({ c: [s * Math.sin(t * 2.3) * r, 0.5 - (1 - Math.cos(t * 2.3)) * r * 0.62, z - t * 0.8], r: [0.26, 0.3], col: B, w: w(z) })), { x: [0, 0, 1], sides: 5 });
    }
    tube(k, [[7.6, 0, 0.8, 7.6, 0.9, 0.9, 0.7], [9, 0, 0.9, 9, 2.5, 1.7, 1.1], [11.4, 0, 0.8, 11.4, 2.6, 1.7, 0.9], [14, 0, 0.6, 14, 1.5, 1.0, 0.6], [16, 0, 0.5, 16, 0.6, 0.5, 0.35], [16.4, 0, 0.5, 16.4, 0.15, 0.15, 0.15]], { steps: 10, sides: 11, kind: 0, w: () => only(FORE), col: B });
    k.rope([[2.3, 8.6], [2.2, 11], [1.2, 13.6], [0, 14.8], [-1.2, 13.6], [-2.2, 11], [-2.3, 8.6]].map(([x, z]) => ({ c: [x, -1.4 + (z - 8.6) * 0.1, z], r: [0.4, 0.4], col: B, w: only(GULP) })), { x: [0, 1, 0], sides: 5 });
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4;
      const z = 14.6 - 3.8 * u * u;
      spike(k, [u * 1.9, -0.1, z], [0, -1, 0.1], 1.1, 0.24, pale(B, 0.4), only(FORE), { kind: 0, thick: 0.2, steps: 1, sides: 4, ink: false });
      spike(k, [u * 1.8, -1.0, z - 0.3], [0, 1, 0.1], 0.9, 0.22, pale(B, 0.4), only(GULP), { kind: 0, thick: 0.2, steps: 1, sides: 4, ink: false });
    }
    for (const s of [1, -1]) {
      k.ball([s * 1.9, 1.3, 11.2], [0.8, 0.72, 0.9], [22, 24, 28], only(FORE), { sides: 8, rows: 5, kind: FLAT, ink: false });
      k.ball([s * 2.3, 1.35, 11.4], [0.36, 0.36, 0.4], C.eye, only(FORE), { sides: 7, rows: 4, kind: GLOW, ink: false });
    }
  }
  const back = S.bones ? C.bone : C.back;
  // the fin that shows
  if (S.bones) {
    for (let i = 0; i < 5; i++) spike(k, [0, 1.0, 4.4 - i * 1.3], [0, 1, -0.52 - i * 0.08], 9.4 - i * 1.7, 0.34, back, only(FORE), { thick: 0.3, steps: 3, sides: 4, kind: 0, bend: [0, 0, -0.16] });
    vane(k, [0, 1.2, 0], [0, 0, 1], [0, 1, 0], [[-1.6, 4.4, 0], [-1.9, 3.2, 2.4], [-2.1, 1.4, 4.4], [-2.4, 0.0, 6.0]], mix(back, C.dark, 0.3), only(FORE), { thick: 0.1 });
  } else vane(k, [0, 2.6, 0], [0, 0, 1], [0, 1, 0], [[-2.2, 6.2, 0], [-2.0, 4.2, 2.6], [-2.4, 2.0, 5.2], [-3.4, -0.6, 7.6], [-4.2, -3.2, 8.8]], (t) => mix(back, deep(back, 0.4), t), only(FORE), { thick: 0.62, kind: HIDE });
  // the tail: the upper lobe the longer
  vane(k, [0, 0.4, -14.6], [0, 0, 1], [0, 1, 0], [[-1.2, 1.4, 0], [-3.4, -0.6, 3.0], [-6.2, -3.4, 6.0], [-8.4, -7.2, 8.0]], back, only(FLUKE), { thick: S.bones ? 0.16 : 0.4, kind: HIDE });
  vane(k, [0, 0.2, -14.6], [0, 0, 1], [0, -1, 0], [[-1.2, 1.4, 0], [-2.8, -0.4, 2.2], [-4.6, -2.8, 4.2], [-5.4, -4.8, 5.0]], back, only(FLUKE), { thick: S.bones ? 0.14 : 0.36, kind: HIDE });
  if (!S.bones) for (const [b, s] of [[FIN_L, 1], [FIN_R, -1]]) vane(k, [s * 2.9, -1.4, 5.0], [0, 0, 1], norm([s, -0.36, -0.2]), [[-1.8, 2.2, 0], [-2.4, 1.2, 2.8], [-3.8, -1.0, 5.8], [-5.2, -3.8, 7.8]], (t) => mix(back, deep(back, 0.3), t), only(b), { thick: 0.42, kind: HIDE });
  filled(J, FORE);
  return { clay: k, frame: boned({ plan: 'fish', scale: S.size || 1, bones: J, legs: [], leg: 6, long: 30, deep: S.bones ? 3.2 : 4.8, rest: rest(J) }) };
}

// ── 夔 ──

function kui(S) {
  const k = new Clay();
  const C = S.coat;
  const [BELLY, CHEST, HIPS, NECK, HEAD, JAW, TAIL, TAIL2, UP, LO, FOOT] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const J = [];
  J[BELLY] = [0, 21, 0, -1];
  J[CHEST] = [0, 21, 3, BELLY];
  J[HIPS] = [0, 21, -3, BELLY];
  J[NECK] = [0, 23, 9.4, CHEST];
  J[HEAD] = [0, 25.6, 13.4, NECK];
  J[JAW] = [0, 24.4, 15.2, HEAD];
  J[TAIL] = [0, 22.6, -10.6, HIPS];
  J[TAIL2] = [0, 17.0, -13.8, TAIL];
  J[UP] = [0, 17.0, -0.4, BELLY];
  J[LO] = [0, 9.4, 1.4, UP];
  J[FOOT] = [0, 2.6, -0.4, LO];
  // a barrel of a body, its hide tight as a drum's: the turns of a whorl on each flank
  const w = along([[-1e3, HIPS], [-3, BELLY], [3, CHEST]], 2.4);
  tube(k, [[-11, 0, 21.8, -11, 0.6, 0.8, 0.8], [-9.6, 0, 21.8, -9.6, 4.2, 4.0, 4.6], [-5.6, 0, 21.4, -5.6, 6.6, 5.8, 6.6], [0, 0, 21, 0, 7.4, 6.0, 7.2], [5.4, 0, 21.4, 5.4, 6.4, 5.8, 6.2], [9.2, 0, 22.2, 9.2, 4.3, 4.4, 4.4], [10.6, 0, 22.8, 10.6, 3.2, 3.2, 3.2]], {
    steps: 18, sides: 20, kind: HIDE, w,
    col: (s, a) => {
      const c = Math.cos(a);
      return mix(mix(C.belly, C.side, smooth(-0.8, -0.2, c)), C.back, smooth(0.3, 0.95, c));
    },
  });
  for (const s of [1, -1]) k.rope(Array.from({ length: 34 }, (_, i) => {
    const t = i / 33;
    const [r, a] = [lerp(5.2, 0.4, t), t * TAU * 2.5 + 0.6];
    const [u, v] = [Math.cos(a) * r, Math.sin(a) * r + 0.7];
    const x = 7.5 * (1 - 0.3 * (u / 10) ** 2) * Math.sqrt(Math.max(0.05, 1 - (v / 6.7) ** 2));
    return { c: [s * x, 21 + v, u - 0.2], r: [lerp(0.52, 0.34, t), 0.22], col: C.mark, w: w(u) };
  }), { x: [0, 0.7, 0.7], sides: 4, ink: false, kind: HIDE });
  // neck, head: an ox's, one long horn to each side
  tube(k, [[0, 0, 22.4, 7.6, 4.0, 4.0, 4.6], [1, 0, 24.0, 10.6, 3.1, 3.2, 3.6], [2, 0, 25.4, 13.0, 2.6, 2.5, 2.7]], { steps: 5, sides: 12, kind: HIDE, w: (s) => (s < 1 ? [[CHEST, 1 - s * 0.8], [NECK, s * 0.8]] : [[NECK, 1], [HEAD, (s - 1) * 0.6]]), col: (s, a) => mix(C.side, C.back, smooth(0.2, 0.9, Math.cos(a))), x: [1, 0, 0] });
  tube(k, [[-2.2, 0, 26.0, 11.2, 1.2, 1.0, 1.2], [-1, 0, 26.2, 12.4, 2.9, 2.2, 2.6], [1.2, 0, 25.9, 14.6, 2.8, 2.0, 2.2], [3.4, 0, 25.0, 16.6, 2.0, 1.5, 1.4], [5.4, 0, 24.1, 18.4, 1.9, 1.4, 1.2], [6.4, 0, 23.8, 19.3, 1.4, 1.0, 0.9], [6.8, 0, 23.7, 19.6, 0.4, 0.3, 0.3]], { steps: 11, sides: 12, kind: HIDE, w: () => only(HEAD), col: (s, a) => mix(mix(C.side, C.back, smooth(0.2, 0.9, Math.cos(a))), C.muzzle, smooth(4.2, 6.0, s)) });
  tube(k, [[0, 0, 23.6, 14.4, 1.9, 0.4, 1.0], [1, 0, 23.0, 16.6, 1.6, 0.4, 0.8], [2, 0, 22.5, 18.4, 1.2, 0.3, 0.6]], { steps: 4, sides: 9, kind: HIDE, w: () => only(JAW), col: (s, a) => (Math.cos(a) > 0.7 ? MOUTH : C.belly) });
  for (const s of [1, -1]) {
    k.ball([s * 0.8, 24.5, 19.4], [0.34, 0.3, 0.3], DARK, only(HEAD), { sides: 6, rows: 4, kind: FLAT, ink: false });
    eye(k, [s * 2.35, 26.6, 14.4], [s * 0.86, 0.36, 0.42], 0.95, C.eye, only(HEAD), { slit: null, glow: true, lid: C.back });
    spike(k, [s * 2.0, 27.6, 12.0], [s * 1, 0.5, 0.1], 8.4, 0.95, C.horn, only(HEAD), { thick: 0.95, steps: 6, sides: 7, kind: METAL, bend: [-s * 0.35, 0.75, 0.12], tip: pale(C.horn, 0.5) });
    // ears
    spike(k, [s * 2.6, 26.6, 11.8], [s, -0.1, -0.3], 3.0, 1.0, C.side, only(HEAD), { thick: 0.4, steps: 3, sides: 6, kind: HIDE, bend: [0, -0.3, 0] });
  }
  // a mane like wet weed
  for (let i = 0; i < 9; i++) { const t = i / 8; spike(k, [0, lerp(28.0, 27.0, t), lerp(11.6, -1, t)], [Math.sin(i * 2.4) * 0.5, 1, -0.7], lerp(3.8, 2.4, t), 1.0, C.mane, t < 0.3 ? only(NECK) : t < 0.7 ? only(CHEST) : only(BELLY), { thick: 0.5, soft: 0.7, tip: pale(C.mane, 0.25), steps: 3, sides: 5, kind: HAIR, bend: [0, -0.4, -0.5] }); }
  // its one leg
  k.rope([{ c: [0, 17.4, -0.4], r: [4.4, 4.6], col: C.side, w: only(BELLY) }, { c: [0, 13.6, 0.5], r: [3.6, 3.9], col: C.side, w: only(UP) }, { c: [0, 9.4, 1.4], r: [3.0, 3.1], col: C.side, w: [[UP, 0.5], [LO, 0.5]] }, { c: [0, 5.6, 0.3], r: [2.7, 2.7], col: C.back, w: only(LO) }, { c: [0, 2.8, -0.3], r: [2.8, 2.9], col: C.back, w: [[LO, 0.5], [FOOT, 0.5]] }], { sides: 12, kind: HIDE });
  k.loft([[3.4, 3.0], [2.4, 3.7], [0.8, 4.3], [0.0, 4.2]].map(([y, r], j) => ({ at: (a) => [Math.sin(a) * r, y, 0.5 + Math.cos(a) * r * 1.12], col: j < 1 ? C.back : C.hoof, w: only(FOOT) })), { sides: 14, kind: PLATE });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; spike(k, [Math.sin(a) * 2.9, 4.6, 0.2 + Math.cos(a) * 3.0], [Math.sin(a) * 0.4, -1, Math.cos(a) * 0.4], 3.0, 0.95, C.mane, only(LO), { thick: 0.4, soft: 0.5, steps: 2, sides: 4, kind: HAIR }); }
  // tail
  k.rope([{ c: [0, 22.8, -10.4], r: [0.95, 0.95], col: C.side, w: only(TAIL) }, { c: [0, 20.4, -12.8], r: [0.72, 0.72], col: C.side, w: only(TAIL) }, { c: [0, 17.0, -13.8], r: [0.66, 0.66], col: C.side, w: [[TAIL, 0.5], [TAIL2, 0.5]] }, { c: [0, 14.0, -14.0], r: [1.5, 1.5], col: C.mane, w: only(TAIL2), soft: 0.3 }, { c: [0, 10.8, -14.2], r: [1.2, 1.2], col: C.mane, w: only(TAIL2), soft: 0.6 }, { c: [0, 8.6, -14.4], r: [0.2, 0.2], col: C.mane, w: only(TAIL2), soft: 0.8 }], { sides: 7, kind: HAIR });
  filled(J, BELLY);
  return { clay: k, frame: boned({ plan: 'hopper', scale: S.size || 1, bones: J, legs: [{ up: UP, lo: LO, foot: FOOT, ball: [0, 0, 0.6], pole: [0, 0, 1] }], leg: 15, lies: 7.4, rest: rest(J) }) };
}

// ── the beast of the thunder marsh ── (龍身而人頭，鼓其腹)

function thunder(S) {
  const k = new Clay();
  const C = S.coat;
  const J = Array.from({ length: MOST }, () => [0, 0, 0, HIP_]);
  J[HIP_] = [0, 12, 0, -1];
  J[BREAST] = [0, 18, -0.6, HIP_];
  J[SKULL] = [0, 30.6, 0.6, BREAST];
  J[CHOP] = [0, 32, 2.4, SKULL];
  for (const [s, a] of [[1, ARM_L], [-1, ARM_R]]) {
    J[a] = [s * 6.6, 28.0, 0, BREAST];
    J[a + 1] = [s * 8.0, 21.2, 0, a];
    J[a + 2] = [s * 8.4, 14.6, 0.8, a + 1];
  }
  // the coils: from the hips down behind it, once round, the end lifted
  const way = [[0, 0, 20.5, -0.8], [0.8, 0, 16.0, -1.6], [1.7, 0.6, 11.0, -2.8], [2.6, 3.4, 6.4, -4.4], [3.6, 9.0, 4.2, -2.0], [4.6, 11.4, 4.0, 4.4], [5.6, 6.4, 3.9, 9.6], [6.6, -1.4, 3.8, 10.6], [7.6, -9.0, 3.6, 7.6], [8.6, -13.2, 3.3, 0.6], [9.6, -12.2, 3.0, -7.4], [10.6, -5.6, 2.8, -12.6], [11.6, 2.6, 3.2, -14.2], [12.4, 9.0, 5.0, -13.0], [13.2, 13.0, 8.4, -10.0], [13.8, 14.2, 11.4, -7.6]];
  const fat = (s) => (s < 2 ? lerp(5.6, 4.9, s / 2) : lerp(4.9, 0.5, ((s - 2) / 11.8) ** 1.5));
  const TAILS = [LEG_L, LEG_L + 1, LEG_L + 2, LEG_L + 3];
  const cut = [9.0, 10.4, 11.7, 12.8];
  const spot = (s) => { let i = 0; while (i < way.length - 2 && s > way[i + 1][0]) i++; const u = (s - way[i][0]) / (way[i + 1][0] - way[i][0]); return [1, 2, 3].map((c) => lerp(way[i][c], way[i + 1][c], u)); };
  TAILS.forEach((b, i) => (J[b] = [...spot(cut[i]), i ? TAILS[i - 1] : HIP_]));
  const w = (s) => {
    if (s < 1.2) return [[BREAST, 1 - s / 1.2], [HIP_, s / 1.2]];
    for (let i = 3; i >= 0; i--) if (s > cut[i] - 0.4) { const u = smooth(cut[i] - 0.4, cut[i] + 0.4, s); return [[i ? TAILS[i - 1] : HIP_, 1 - u], [TAILS[i], u]]; }
    return only(HIP_);
  };
  // (which way is across, all along: level, square to the way it goes)
  const across = (s) => {
    const [a, b] = [spot(Math.max(0, s - 0.2)), spot(Math.min(13.8, s + 0.2))];
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const l = Math.hypot(dx, dz);
    const flat = l > 0.2 ? [dz / l, 0, -dx / l] : [-1, 0, 0];
    const t = smooth(1.6, 3.6, s);
    return norm([lerp(-1, flat[0], t), 0, lerp(0, flat[2], t)]);
  };
  const rows = way.map(([s, x, y, z]) => { const r = fat(s); return [s, x, Math.max(y, r * 0.8), z, r, r * 0.95, r * 0.8]; });
  tube(k, rows, { steps: 46, sides: 14, kind: S.hide ?? PLATE, x: across, w, col: (s, a) => { const c = Math.cos(a); return mix(mix(C.belly, C.side, smooth(-0.6, 0, c)), mix(C.back, C.edge, 0.4 * (Math.floor(s * 5) % 2)), smooth(0.1, 0.8, c)); } });
  // spines along the back of the coils
  for (let i = 0; i < 20; i++) {
    const s = 2.4 + i * 0.56;
    const [x, y, z] = spot(s);
    const r = fat(s);
    const A = across(s);
    const o = 0.35;
    spike(k, [x + A[0] * r * o, Math.max(y, r * 0.8) + r * 0.86, z + A[2] * r * o], norm([A[0] * 0.5, 1, A[2] * 0.5]), 1.4 + r * 0.72, r * 0.34, C.back, w(s), { thick: r * 0.24, steps: 2, sides: 5, kind: PLATE, tip: C.spark });
  }
  // the upper body: a man's, grey-blue, the belly a drum
  const T = (a, y) => { const f = smooth(17, 27, y); const rx = lerp(5.4, 6.5, f) * (y > 28.4 ? lerp(1, 0.36, smooth(28.4, 32, y)) : 1); return [Math.sin(a) * rx, y, Math.cos(a) * rx * 0.76 - 0.6]; };
  k.loft([15.4, 17, 19.4, 22, 25, 27.6, 29.4, 30.8, 32].map((y) => ({ at: (a) => T(a, y), col: (a) => mix(C.skin, deep(C.skin, 0.5), 0.4 * smooth(0.2, 0.9, Math.abs(Math.sin(a * 2 + y * 0.3)))), w: y < 17 ? only(HIP_) : only(BREAST) })), { sides: 16, kind: SKIN });
  k.loft([[0, 5.3], [1.6, 5.5], [2.2, 5.1], [2.35, 4.7], [2.5, 4.4], [2.9, 2.2], [3.0, 0]].map(([z, r], j) => ({ at: (a) => [Math.sin(a) * r, 21.6 + Math.cos(a) * r * 1.04, 2.0 + z], col: j < 3 ? C.rim : (a) => { if (j === 6) return C.drum; const u = Math.abs((((a + r * 1.5) / TAU) * 1 % 1 + 1) % 1 - 0.5) * 2; return mix(C.drum, C.whorl, smooth(0.34, 0.12, u)); }, w: only(BREAST) })), { sides: 24 });
  k.rope(Array.from({ length: 26 }, (_, i) => { const t = i / 25; const a = t * TAU * 2.4; const r = lerp(3.9, 0.3, t); return { c: [Math.sin(a) * r, 21.6 + Math.cos(a) * r * 1.04, 4.98 + t * 0.12], r: [0.3, 0.14], col: C.whorl, w: only(BREAST) }; }), { x: [0, 0, 1], sides: 4, ink: false });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; k.ball([Math.sin(a) * 5.15, 21.6 + Math.cos(a) * 5.35, 3.95], [0.46, 0.46, 0.34], C.stud, only(BREAST), { sides: 6, rows: 4, kind: METAL }); }
  for (const [s, a] of [[1, ARM_L], [-1, ARM_R]]) {
    k.ball([s * 6.8, 28.2, -0.2], [2.7, 2.5, 2.7], C.back, only(a), { sides: 10, rows: 6, kind: PLATE });
    k.rope([{ c: [s * 6.6, 28.0, 0], r: [2.3, 2.3], col: C.skin, w: only(a) }, { c: [s * 7.4, 24.4, 0], r: [2.1, 2.2], col: C.skin, w: only(a) }, { c: [s * 8.0, 21.2, 0], r: [1.7, 1.7], col: C.skin, w: [[a, 0.5], [a + 1, 0.5]] }, { c: [s * 8.3, 18, 0.4], r: [2.1, 2.1], col: C.side, w: only(a + 1), kind: PLATE }, { c: [s * 8.4, 15.0, 0.8], r: [1.4, 1.4], col: C.side, w: only(a + 1), kind: PLATE }], { sides: 10, kind: SKIN });
    k.loft([[19.8, 2.1], [19.4, 2.45], [18.8, 2.45], [18.4, 2.1]].map(([y, r]) => ({ at: (b) => [s * 8.15 + Math.sin(b) * r, y, 0.2 + Math.cos(b) * r], col: C.stud, w: only(a + 1) })), { sides: 10, kind: METAL });
    k.ball([s * 8.4, 13.2, 1.0], [1.7, 1.9, 1.5], C.side, only(a + 2), { sides: 9, rows: 6, kind: PLATE });
    for (let f = 0; f < 4; f++) spike(k, [s * 8.4 + (f - 1.5) * 0.85, 12.0, 1.3], [(f - 1.5) * 0.2, -1, 0.2], 3.4, 0.55, C.claw, only(a + 2), { thick: 0.5, steps: 3, sides: 5, kind: METAL, bend: [0, 0, 0.8], tip: pale(C.claw, 0.5) });
  }
  // the head: a face like a man's, a mane like a storm, horns of a stag gone to branches of light
  const h = only(SKULL);
  tube(k, [[-3.6, 0, 35.6, -3.0, 0.6, 0.6, 0.6], [-2.6, 0, 35.8, -2.2, 2.6, 2.5, 2.4], [-0.4, 0, 36.0, 0.2, 3.2, 3.0, 3.4], [1.6, 0, 35.6, 2.0, 2.8, 2.6, 3.6], [2.9, 0, 35.0, 3.2, 2.1, 1.9, 3.0], [3.5, 0, 34.2, 3.7, 1.0, 0.9, 1.7]], { steps: 9, sides: 14, kind: SKIN, w: () => h, col: (s, a, p) => mix(C.face, deep(C.face, 0.5), 0.45 * smooth(34.4, 32.4, p[1])) });
  k.ball([0, 32.2, 2.5], [1.9, 1.2, 1.5], C.face, only(CHOP), { sides: 10, rows: 5, kind: SKIN });
  k.ball([0, 33.0, 4.05], [1.2, 0.36, 0.36], MOUTH, h, { sides: 8, rows: 4, kind: FLAT, ink: false });
  k.ball([0, 34.5, 4.5], [0.62, 1.05, 0.7], C.face, h, { sides: 7, rows: 5, kind: SKIN });
  for (const s of [1, -1]) {
    k.ball([s * 1.35, 35.5, 3.55], [0.9, 0.5, 0.4], [26, 24, 34], h, { sides: 8, rows: 4, kind: FLAT, ink: false });
    k.ball([s * 1.35, 35.5, 3.8], [0.66, 0.36, 0.34], C.eye, h, { sides: 8, rows: 4, kind: GLOW, ink: false });
    k.rope([{ c: [s * 0.4, 36.0, 4.2], r: [0.34, 0.34], col: C.mane, w: h }, { c: [s * 1.5, 36.7, 3.9], r: [0.46, 0.42], col: C.mane, w: h }, { c: [s * 2.8, 37.4, 2.8], r: [0.16, 0.16], col: C.mane, w: h }], { x: [0, 1, 0], sides: 5, kind: HAIR });
    // horns
    const col = C.horn;
    const at = (t) => [s * (1.7 + 4.6 * t), 38.0 + 7.0 * t - 1.4 * t * t, -0.6 - 2.6 * t];
    k.rope([0, 0.3, 0.6, 1].map((t) => ({ c: at(t), r: [lerp(0.8, 0.14, t), lerp(0.8, 0.14, t)], col: mix(col, C.spark, t), w: h })), { sides: 6, kind: METAL });
    for (const [t, d, len] of [[0.3, [s * 0.2, 1, 0.8], 2.8], [0.6, [s * 0.9, 0.6, 0.5], 2.6], [0.5, [-s * 0.2, 1, -0.6], 2.2]]) spike(k, at(t), d, len, 0.42, col, h, { thick: 0.42, steps: 2, sides: 5, kind: METAL, tip: C.spark });
    // beard, moustache
    spike(k, [s * 0.7, 33.2, 4.2], [s * 0.7, -1, 0.3], 4.4, 0.42, C.mane, h, { thick: 0.36, steps: 4, sides: 5, soft: 0.6, kind: HAIR, bend: [s * 0.2, 0, 0.3] });
  }
  for (let i = 0; i < 7; i++) spike(k, [(i - 3) * 0.55, 31.6, 3.0 - Math.abs(i - 3) * 0.3], [(i - 3) * 0.12, -1, 0.35], 5.4 - Math.abs(i - 3) * 0.8, 0.7, C.mane, only(CHOP), { thick: 0.5, steps: 4, sides: 5, soft: 0.6, kind: HAIR, tip: pale(C.mane, 0.3) });
  k.ball([0, 36.8, -1.0], [3.3, 2.5, 3.2], C.mane, h, { sides: 11, rows: 6, kind: HAIR });
  for (let i = 0; i < 26; i++) {
    const a = 0.9 + (i / 25) * (TAU - 1.8);
    const r = i % 2;
    spike(k, [Math.sin(a) * 2.7, 36.6 - r * 2.0, Math.cos(a) * 2.8 - 0.8], norm([Math.sin(a), r ? -0.3 : 0.45, Math.cos(a) - 0.4]), 6.4 + 2.4 * own(i), 1.15, C.mane, h, { thick: 0.6, steps: 4, sides: 5, soft: 0.6, kind: HAIR, tip: mix(C.mane, C.spark, 0.5), bend: [0, -0.55, -0.35] });
  }
  return { clay: k, frame: boned({ plan: 'man', scale: S.size || 1, bones: J, legs: [], leg: 14, lies: 4, fore: 0.12, wide: 0.16, stiff: 0.15, build: 'coils', tail: TAILS, floats: 0, pace: [30, 60], rest: rest(J) }) };
}

// ── ink ──

function blot(S) {
  const k = new Clay();
  const C = S.coat;
  const J = [];
  J[POOL] = [0, 0, 0, -1];
  J[HUMP] = [0, 2.4, 0, POOL];
  J[CREST] = [0, 10, 0, HUMP];
  for (const [b, s] of [[REACH_L, 1], [REACH_R, -1]]) {
    J[b] = [s * 4.4, 5.4, 2.6, HUMP];
    J[b + 1] = [s * 6.6, 5.0, 9.0, b];
    J[b + 2] = [s * 6.6, 4.6, 14.6, b + 1];
  }
  const I = C.ink;
  const edge = (a) => 1 + 0.13 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 5 + 2) + 0.05 * Math.sin(a * 8);
  k.loft([[0.05, 13.4], [0.55, 12.8], [0.95, 10.6], [1.5, 8.6], [2.4, 7.0], [2.7, 3.6], [2.8, 0]].map(([y, r]) => ({ at: (a) => [Math.sin(a) * r * lerp(1, edge(a), smooth(7, 12, r)), y, Math.cos(a) * r * 0.92 * lerp(1, edge(a), smooth(7, 12, r))], col: y < 0.3 ? mix(I, C.sheen, 0.45) : I, w: only(POOL) })), { sides: 30, kind: METAL });
  const lump = (a, y) => 1 + 0.07 * Math.sin(a * 3 + y * 0.6) + 0.05 * Math.sin(a * 4 - y * 0.4);
  k.loft([[1.2, 8.4], [2.6, 7.6], [5, 6.9], [8, 5.9], [11, 4.5], [13.4, 2.9], [15, 1.3], [15.6, 0]].map(([y, r]) => ({ at: (a) => [Math.sin(a) * r * lump(a, y), y, Math.cos(a) * r * 0.94 * lump(a, y) + 0.5 * Math.sin(y * 0.3)], col: mix(I, C.sheen, 0.1 * smooth(9, 15, y)), w: y < 4 ? only(HUMP) : [[HUMP, 1 - smooth(7, 12, y)], [CREST, smooth(7, 12, y)]] })), { sides: 22, kind: METAL });
  for (const [b, s] of [[REACH_L, 1], [REACH_R, -1]]) {
    k.rope([{ c: [s * 3.4, 5.4, 1.4], r: [2.6, 2.6], col: I, w: only(b) }, { c: [s * 5.6, 5.4, 5.4], r: [2.0, 1.9], col: I, w: only(b) }, { c: [s * 6.6, 5.0, 9.0], r: [1.6, 1.5], col: I, w: [[b, 0.5], [b + 1, 0.5]] }, { c: [s * 6.6, 4.8, 12.6], r: [1.9, 1.5], col: I, w: only(b + 1) }, { c: [s * 6.6, 4.4, 14.8], r: [1.5, 1.2], col: I, w: only(b + 2) }], { x: [0, 1, 0], sides: 9, kind: METAL });
    for (let f = 0; f < 3; f++) spike(k, [s * 6.6 + (f - 1) * 0.9, 4.4, 15.2], [(f - 1) * 0.4, -0.2, 1], 3.6, 0.7, I, only(b + 2), { thick: 0.6, steps: 3, sides: 6, kind: METAL });
  }
  // (a line of light along its wet back: all that can be made out in it)
  k.rope([[-2.6, 12.0, 2.2], [-1.0, 13.7, 2.5], [1.0, 13.6, 2.6], [2.8, 11.6, 2.4]].map(([x, y, z], i) => ({ c: [x, y, z], r: [[0.05, 0.3, 0.34, 0.05][i], 0.16], col: C.sheen, w: only(CREST) })), { x: [0, 1, 0.4], sides: 4, ink: false, kind: FLAT });
  for (const [x, z, r] of [[14.8, 4, 1.4], [-13.2, -7, 1.1], [5, 14.6, 1.0], [-6.4, 13.4, 0.8]]) k.ball([x, 0.3, z], [r, 0.4, r * 0.9], I, only(POOL), { sides: 9, rows: 4, kind: METAL });
  filled(J, POOL);
  return { clay: k, frame: boned({ plan: 'blot', scale: S.size || 1, bones: J, legs: [], leg: 7, rest: rest(J) }) };
}

// ── a swarm ──

function swarm(S) {
  const k = new Clay();
  const C = S.coat;
  for (let i = 0; i < MOST; i++) {
    const w = only(i);
    const g = 0.86 + 0.4 * own(i);
    const c = C.body[i % C.body.length];
    k.ball([0, 0, -1.5 * g], [0.85 * g, 0.82 * g, 1.5 * g], (a, p) => mix(c, C.band, smooth(0.35, 0.65, Math.abs(((p[2] / g) * 0.9 % 1 + 1) % 1 - 0.5) * 2)), w, { sides: 8, rows: 6, kind: HIDE });
    k.ball([0, 0.1, 0.6 * g], [0.72 * g, 0.7 * g, 0.8 * g], C.band, w, { sides: 7, rows: 5, kind: FUR });
    k.ball([0, 0, 1.6 * g], [0.52 * g, 0.48 * g, 0.46 * g], C.band, w, { sides: 6, rows: 4, kind: HIDE });
    for (const s of [1, -1]) k.ball([s * 0.36 * g, 0.16 * g, 1.85 * g], [0.24 * g, 0.24 * g, 0.2 * g], C.eye, w, { sides: 5, rows: 3, kind: GLOW, ink: false });
    // wings, a blur
    for (const s of [1, -1]) k.ball([s * 1.7 * g, 0.95 * g, 0.1], [1.7 * g, 0.12, 0.72 * g], C.wing, w, { axes: [norm([1, s * 0.42, 0]), norm([-s * 0.42, 1, 0]), [0, 0, 1]], sides: 8, rows: 4, kind: FLAT, ink: false });
    spike(k, [0, -0.1, -2.9 * g], [0, -0.2, -1], 0.9 * g, 0.2, C.sting, w, { thick: 0.2, steps: 1, sides: 4, kind: METAL });
  }
  const J = Array.from({ length: MOST }, () => [0, 0, 0, 0]);
  J[0][3] = -1;
  return { clay: k, frame: { ...boned({ plan: 'cloud', scale: S.size || 1, bones: J, legs: [], leg: 10, rest: rest(J) }), floats: 22, wide: 12 } };
}

// ── birds ──

const FOWL = {
  // crane: tall, black at the neck and the wings' ends, a red crown
  crane: {
    leg: 11.6, body: [6.4, 2.5, 2.7], neck: [[0, 13.6, 4.0], [0, 17.6, 6.4], [0, 22.0, 5.6]], bill: 3.6, tail: [3.4, 1.6], span: 13.6,
    air: [1.25, -0.05, 0.25], peck: [0.5, 1.5, 0.5, 0.3], beat: 7,
  },
  crow: {
    leg: 3.0, body: [3.6, 1.75, 1.75], neck: [[0, 5.0, 2.2], [0, 5.6, 2.9], [0, 6.2, 3.3]], bill: 1.7, tail: [3.4, 1.3], span: 7.6,
    air: [0.3, 0.1, 0.1], peck: [0.5, 0.5, 0.5, 0.4], beat: 11,
  },
};
function bird(S) {
  const k = new Clay();
  const C = S.coat;
  const D = { ...FOWL[S.like], ...S.build };
  const [L, X, Y] = D.body;
  const by = D.leg + Y * 0.75;
  const J = [];
  J[TRUNK] = [0, by, 0, -1];
  J[N1] = [...D.neck[0], TRUNK];
  J[N2] = [...D.neck[1], N1];
  J[BEAK] = [...D.neck[2], N2];
  for (const [b, f, s] of [[WING_L, FOLD_L, 1], [WING_R, FOLD_R, -1]]) {
    J[b] = [s * X * 0.72, by + Y * 0.4, L * 0.36, TRUNK];
    J[b + 1] = [s * (X * 0.72 + D.span * 0.42), by + Y * 0.4, L * 0.42, b];
    J[f] = [s * X * 0.8, by + Y * 0.2, 0, TRUNK];
  }
  J[RUMP] = [0, by + Y * 0.1, -L * 0.86, TRUNK];
  const legs = [];
  for (const [b, s] of [[SHANK_L, 1], [SHANK_R, -1]]) {
    const x = s * X * 0.42;
    J[b] = [x, by - Y * 0.5, 0.3, TRUNK];
    J[b + 1] = [x, D.leg * 0.55, -D.leg * 0.12, b];
    legs.push({ up: b, lo: b + 1, foot: -1, ball: [x, 0.15, 0.5], pole: [0, 0, -1] });
    k.rope([{ c: [x, by - Y * 0.4, 0.2], r: [0.62 * X * 0.4, 0.62 * X * 0.4], col: C.body, w: only(b) }, { c: [x, lerp(by, D.leg * 0.55, 0.6), -0.1], r: [0.3, 0.3], col: C.leg, w: only(b) }, { c: [x, D.leg * 0.55, -D.leg * 0.12], r: [0.3, 0.3], col: C.leg, w: [[b, 0.5], [b + 1, 0.5]] }, { c: [x, 0.3, 0.4], r: [0.22, 0.22], col: C.leg, w: only(b + 1) }], { sides: 5, kind: PLATE });
    for (const [a, len] of [[0, 1], [0.7, 0.85], [-0.7, 0.85], [Math.PI, 0.5]]) spike(k, [x, 0.22, 0.45], [Math.sin(a), 0, Math.cos(a)], (0.7 + D.leg * 0.14) * len, 0.17, C.leg, only(b + 1), { thick: 0.15, steps: 1, sides: 4, kind: PLATE });
  }
  // the body: an egg, its small end behind
  tube(k, [[-L, 0, by + 0.1, -L, 0.2, 0.2, 0.2], [-L * 0.8, 0, by, -L * 0.8, X * 0.55, Y * 0.5, Y * 0.5], [-L * 0.3, 0, by, -L * 0.3, X * 0.95, Y * 0.9, Y * 0.95], [L * 0.3, 0, by + Y * 0.1, L * 0.3, X, Y, Y], [L * 0.72, 0, by + Y * 0.36, L * 0.72, X * 0.66, Y * 0.72, Y * 0.72], [L * 0.95, 0, by + Y * 0.6, L * 0.95, X * 0.2, Y * 0.3, Y * 0.3]], { steps: 11, sides: 12, kind: FUR, w: () => only(TRUNK), col: C.body });
  // the neck, its curve
  const Nk = [[0, 0, by + Y * 0.42, L * 0.62], [1, ...D.neck[0]], [2, ...D.neck[1]], [3, ...D.neck[2]]];
  tube(k, Nk.map(([s, x, y, z]) => [s, x, y, z, ...[lerp(X * 0.5, X * 0.24, s / 3), lerp(X * 0.5, X * 0.24, s / 3), lerp(X * 0.55, X * 0.24, s / 3)]]), { steps: 10, sides: 8, kind: FUR, w: (s) => (s < 1 ? [[TRUNK, 1 - s], [N1, s]] : s < 2 ? [[N1, 2 - s], [N2, s - 1]] : [[N2, 3 - s], [BEAK, s - 2]]), col: (s) => (C.neck ? mix(C.body, C.neck, smooth(0.9, 1.4, s) * (1 - smooth(2.75, 3, s) * 0.6)) : C.body) });
  // head and bill
  const h = D.neck[2];
  const r = X * (S.like === 'crow' ? 0.56 : 0.38);
  const w = only(BEAK);
  k.ball([0, h[1] + r * 0.4, h[2] + r * 0.4], [r * 0.9, r, r * 1.3], C.head || C.body, w, { sides: 9, rows: 6, kind: FUR });
  if (C.crown) k.ball([0, h[1] + r * 1.14, h[2] + r * 0.6], [r * 0.62, r * 0.4, r * 0.9], C.crown, w, { sides: 8, rows: 4, kind: FUR });
  spike(k, [0, h[1] + r * 0.32, h[2] + r * 1.4], [0, -0.1, 1], D.bill, r * 0.36, C.bill, w, { thick: r * 0.4, steps: 2, sides: 6, kind: PLATE });
  for (const s of [1, -1]) k.ball([s * r * 0.76, h[1] + r * 0.62, h[2] + r * 0.95], [r * 0.2, r * 0.2, r * 0.2], C.eye || DARK, w, { sides: 5, rows: 3, kind: FLAT, ink: false });
  if (C.plume) for (const d of [-0.16, 0.16]) spike(k, [0, h[1] + r * 0.9, h[2] - r * 0.5], [d, -0.2, -1], 3.4, 0.2, C.plume, w, { thick: 0.16, steps: 3, sides: 4, soft: 0.8, kind: HAIR, bend: [0, -0.5, 0] });
  // folded wings, over the back; the long feathers behind them
  for (const [b, s] of [[FOLD_L, 1], [FOLD_R, -1]]) {
    tube(k, [[-L * 1.16, s * X * 0.4, by + Y * 0.06, -L * 1.16, 0.12, 0.2, 0.2], [-L * 0.7, s * X * 0.62, by + Y * 0.2, -L * 0.7, 0.36, Y * 0.5, Y * 0.42], [0, s * X * 0.86, by + Y * 0.24, 0, 0.46, Y * 0.72, Y * 0.66], [L * 0.44, s * X * 0.84, by + Y * 0.3, L * 0.44, 0.36, Y * 0.5, Y * 0.5], [L * 0.62, s * X * 0.66, by + Y * 0.34, L * 0.62, 0.1, 0.1, 0.1]], { steps: 8, sides: 8, kind: FUR, w: () => only(b), col: (z) => mix(C.wing || C.body, C.quill, smooth(-L * 0.24, -L * 0.72, z)) });
    if (S.like === 'crane') for (let i = 0; i < 4; i++) spike(k, [s * X * 0.4, by + Y * 0.3, -L * 0.7], [s * 0.12 * (i - 1), -0.5 - i * 0.1, -1], 4.2 - i * 0.4, 0.62, C.quill, only(b), { thick: 0.2, steps: 3, sides: 5, soft: 0.4, kind: FUR, bend: [0, -0.6, 0] });
  }
  // spread wings: an inner and an outer half, the ends in fingers
  for (const [b, s] of [[WING_L, 1], [WING_R, -1]]) {
    const sp = D.span;
    const p = [0, by + Y * 0.4, 0];
    vane(k, p, [0, 0, 1], [s, 0, 0], [[-L * 0.52, L * 0.5, X * 0.4], [-L * 0.62, L * 0.62, X * 0.7 + sp * 0.2], [-L * 0.6, L * 0.6, X * 0.72 + sp * 0.44]], (t, f) => (f < 0.36 ? C.quill2 || C.quill : C.wing || C.body), only(b), { thick: 0.3, kind: FUR });
    vane(k, p, [0, 0, 1], [s, 0, 0], [[-L * 0.6, L * 0.6, X * 0.72 + sp * 0.4], [-L * 0.62, L * 0.5, X * 0.72 + sp * 0.62], [-L * 0.6, L * 0.24, X * 0.72 + sp * 0.8], [-L * 0.5, -L * 0.04, X * 0.72 + sp * 0.94]], (t, f) => mix(f < 0.4 ? C.quill : C.wing || C.body, C.quill, t), only(b + 1), { thick: 0.22, kind: FUR });
    for (let i = 0; i < 5; i++) spike(k, [s * (X * 0.72 + sp * (0.66 + i * 0.055)), by + Y * 0.4, L * (0.0 - i * 0.05)], norm([s * (0.5 + i * 0.22), 0, -1 + i * 0.12]), sp * 0.3, 0.42, C.quill, only(b + 1), { thick: 0.12, x: norm([1, 0, s * 0.6]), steps: 2, sides: 4, kind: FUR });
  }
  // the tail
  for (const d of [-0.3, 0, 0.3]) spike(k, [0, by + Y * 0.12, -L * 0.82], [d, -0.08, -1], D.tail[0], D.tail[1] * 0.5, C.tail || C.body, only(RUMP), { thick: 0.22, steps: 2, sides: 5, kind: FUR, blunt: 0.4 });
  filled(J, TRUNK);
  return { clay: k, frame: boned({ plan: 'bird', scale: S.size || 1, bones: J, legs, leg: D.leg, air: D.air, peck: D.peck, beat: D.beat, rest: rest(J) }) };
}

export const ODDITIES = {
  shark: { make: shark, size: 1.18, top: 12, foot: 9, level: true, sea: true, turn: 6, coat: { back: [66, 78, 92], belly: [214, 218, 218] } },
  bone_fish: { make: shark, size: 0.94, top: 12, foot: 8, level: true, sea: true, turn: 6, bones: true, coat: { bone: [222, 214, 192], dark: [110, 100, 86], eye: [120, 236, 210] } },
  kui: { make: kui, size: 1.5, top: 33, foot: 9, turn: 6, coat: { back: [58, 78, 88], side: [84, 110, 118], belly: [128, 148, 146], mark: [176, 208, 208], muzzle: [150, 160, 154], horn: [206, 198, 176], mane: [36, 58, 74], hoof: [38, 44, 52], eye: [255, 226, 130] } },
  lei_shou: { make: thunder, size: 1.34, top: 42, foot: 15, turn: 6, coat: { back: [38, 50, 76], side: [64, 80, 106], belly: [150, 160, 172], edge: [92, 112, 140], skin: [116, 128, 150], face: [206, 178, 152], mane: [34, 40, 66], horn: [150, 156, 170], spark: [196, 220, 255], drum: [226, 206, 164], whorl: [128, 62, 44], rim: [96, 44, 36], stud: [196, 160, 86], claw: [60, 66, 84], eye: [200, 226, 255] } },
  yinmo: { make: blot, size: 1.36, top: 18, foot: 12, ink: true, level: true, scaleOf: (b) => [1, 0.78, 0.6][Math.min(2, b.gen || 0)], coat: { ink: [26, 22, 34], sheen: [168, 176, 196] } },
  swarm: { make: swarm, size: 1.1, top: 34, foot: 9, level: true, hover: 0, coat: { body: [[214, 158, 62], [176, 112, 42], [92, 70, 58]], band: [40, 32, 32], wing: [222, 226, 218], eye: [255, 90, 60], sting: [40, 30, 30] } },
  crane: { make: bird, like: 'crane', size: 1.02, top: 24, foot: 5, wary: 170, coat: { body: [246, 246, 240], neck: [46, 44, 50], quill: [48, 46, 52], crown: [206, 48, 40], bill: [120, 124, 104], leg: [62, 60, 64] } },
  egret: { make: bird, like: 'crane', size: 0.82, top: 24, foot: 4, wary: 170, coat: { body: [252, 252, 248], quill: [236, 238, 238], bill: [66, 62, 56], leg: [54, 52, 50], plume: [252, 252, 250] } },
  crow: { make: bird, like: 'crow', size: 1.0, top: 8, foot: 3, wary: 150, coat: { body: [50, 48, 56], wing: [44, 42, 54], quill: [30, 28, 38], bill: [38, 36, 38], leg: [40, 36, 38], eye: [20, 18, 20], tail: [34, 32, 42] } },
};
void WYRM;
