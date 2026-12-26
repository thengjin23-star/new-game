// (3.1) Those on many legs: spiders, scorpions, crabs. Feet at y 0, facing +z, their left +x. How they go and fight:
// gl/gaits.js, "on many legs".

import { Clay, TAU, lerp, smooth, mix, add, sub, norm, curve } from './clay.js';
import { boned, MOST } from './gaits.js';
import { FUR, HIDE, FLAT, GLOW, METAL, PLATE, WHITE, only, deep, pale, along, tube, spike, eye } from './beastkit.js';

/** A leg along its joints: pts [[x, y, z, thick], …], carried by the bones bs (one for each stretch, or one for all). */
function limb(k, pts, bs, col, { tip = null, kind = PLATE, sides = 6, hair = 0 } = {}) {
  const n = pts.length - 1;
  const row = [];
  for (let i = 0; i <= n; i++) {
    const [x, y, z, r] = pts[i];
    const at = bs.length === 1 ? 0 : Math.min(bs.length - 1, Math.max(0, i - (n - bs.length + 1)));
    const w = bs.length === 1 ? only(bs[0]) : i <= n - bs.length ? only(bs[0]) : i === n ? only(bs[bs.length - 1]) : [[bs[at - 1] ?? bs[0], 0.5], [bs[at], 0.5]];
    row.push({ c: [x, y, z], r: [r, r], col: tip ? mix(col, tip, smooth(0.3, 1, i / n)) : col, w });
  }
  k.rope(row, { x: [0, 0, 1], sides, kind });
  void hair;
}

function spider(S) {
  const k = new Clay();
  const C = S.coat;
  const [BODY, BELLY, FL, FR] = [0, 1, 2, 3];
  const J = [];
  J[BODY] = [0, 4.8, 0, -1];
  J[BELLY] = [0, 5.4, -2.6, BODY];
  J[FL] = [0.9, 4.2, 3.0, BODY];
  J[FR] = [-0.9, 4.2, 3.0, BODY];
  // before: the breast and the head in one
  tube(k, [[-3.2, 0, 4.9, -3.2, 0.9, 0.8, 0.8], [-1.6, 0, 5.0, -1.6, 2.7, 1.9, 1.7], [0.6, 0, 5.1, 0.6, 3.2, 2.2, 1.9], [2.4, 0, 5.0, 2.4, 2.4, 2.0, 1.6], [3.8, 0, 4.8, 3.8, 1.3, 1.2, 1.0], [4.2, 0, 4.7, 4.2, 0.4, 0.4, 0.4]], {
    steps: 10, sides: 12, kind: FUR, w: () => only(BODY), col: (s, a) => mix(C.side, C.back, smooth(-0.2, 0.8, Math.cos(a))),
  });
  // behind: the round of it, with its mark
  tube(k, [[-12.4, 0, 5.2, -12.4, 0.4, 0.4, 0.4], [-11.6, 0, 5.4, -11.6, 2.4, 2.3, 2.0], [-9.2, 0, 6.2, -9.2, 4.7, 4.5, 3.7], [-6.4, 0, 6.3, -6.4, 4.9, 4.6, 3.8], [-3.8, 0, 5.7, -3.8, 2.9, 2.7, 2.4], [-2.4, 0, 5.2, -2.4, 0.9, 0.9, 0.9]], {
    steps: 14, sides: 14, kind: FUR, w: () => only(BELLY),
    col: (s, a) => {
      const c = Math.cos(a);
      let col = mix(C.side, C.back, smooth(-0.4, 0.7, c));
      // two red marks, one behind the other
      const m = Math.max(1 - Math.hypot(a * 2.1, (s + 8.6) / 1.7), 1 - Math.hypot(a * 3, (s + 5.4) / 1.1));
      if (C.mark) col = mix(col, C.mark, smooth(0.0, 0.25, m));
      return col;
    },
  });
  for (const s of [1, -1]) spike(k, [s * 0.5, 5.0, -12.0], [s * 0.4, 0.2, -1], 1.5, 0.4, C.side, only(BELLY), { thick: 0.4, sides: 5, steps: 2 });
  // legs: four to a side, fanned out
  const legs = [];
  const fan = [0.62, 1.22, 1.92, 2.6]; // from straight ahead
  const long = [12.6, 11.2, 11.2, 13.4];
  for (let n = 0; n < 8; n++) {
    const s = n % 2 ? -1 : 1;
    const p = n >> 1;
    const [dx, dz] = [s * Math.sin(fan[p]), Math.cos(fan[p])];
    const root = [dx * 2.5, 4.9, dz * 2.3];
    const knee = [dx * long[p] * 0.55, 10.4, dz * long[p] * 0.55];
    const tip = [dx * long[p], 0.1, dz * long[p]];
    const [u, l] = [4 + n * 2, 5 + n * 2];
    J[u] = [...root, BODY];
    J[l] = [...knee, u];
    legs.push({ up: u, lo: l, foot: -1, ball: tip, pole: [dx * 0.5, 1, dz * 0.5] });
    const mid = mix(root, knee, 0.5);
    const shin = mix(knee, tip, 0.45);
    k.rope([
      { c: root, r: [0.72, 0.72], col: C.leg, w: only(u) }, { c: [mid[0], mid[1] + 0.6, mid[2]], r: [0.95, 0.95], col: C.leg, w: only(u) }, { c: knee, r: [0.66, 0.66], col: C.joint || C.leg, w: [[u, 0.5], [l, 0.5]] },
      { c: [shin[0] + dx * 0.7, shin[1], shin[2] + dz * 0.7], r: [0.62, 0.62], col: C.leg, w: only(l) }, { c: tip, r: [0.16, 0.16], col: C.tip || deep(C.leg), w: only(l) },
    ], { x: [dz, 0, -dx], sides: 6, kind: FUR });
  }
  // fangs, feelers, eyes
  for (const [b, s] of [[FL, 1], [FR, -1]]) {
    k.ball([s * 0.85, 4.1, 3.9], [0.85, 0.95, 1.05], C.back, only(b), { sides: 8, rows: 5, kind: FUR });
    spike(k, [s * 0.9, 3.7, 4.6], [-s * 0.1, -1, 0.35], 2.1, 0.36, C.fang || [150, 32, 30], only(b), { kind: METAL, thick: 0.36, steps: 3, sides: 5, bend: [-s * 0.2, 0, -0.5] });
  }
  for (const s of [1, -1]) {
    for (const [x, y, z, r] of [[0.62, 6.35, 3.05, 0.44], [1.5, 6.15, 2.5, 0.34], [0.5, 5.5, 3.85, 0.34], [1.35, 5.5, 3.45, 0.28]]) eye(k, [s * x, y, z], [s * 0.35, 0.5, 0.8], r, C.eye, only(BODY), { slit: null, glow: true, tall: 1 });
  }
  while (J.length < MOST) J.push([0, 0, 0, BODY]);
  return { clay: k, frame: boned({ plan: 'many', many: 'spider', scale: S.size || 1, bones: J, legs, leg: 5, pace_: 9, fangs: [FL, FR], lies: 6.4, rest: J.map((j) => j.slice(0, 3)) }) };
}

/** A claw: the hand at the end of its arm, one finger that moves. at: the wrist, facing d. */
function claw(k, at, s, z, col, dark, hand, finger, J, big = 1) {
  const [x, y] = at;
  tube(k, [[0, x, y, z - 0.6, 0.6 * big, 0.5 * big, 0.5 * big], [0.2, x + s * 0.3 * big, y, z + 0.6 * big, 1.6 * big, 1.15 * big, 1.05 * big], [0.5, x + s * 0.5 * big, y, z + 2.4 * big, 1.75 * big, 1.2 * big, 1.1 * big], [0.72, x + s * 0.7 * big, y, z + 3.8 * big, 1.1 * big, 0.85 * big, 0.8 * big], [1, x - s * 0.1 * big, y, z + 7.2 * big, 0.12, 0.12, 0.12]], { steps: 8, sides: 9, kind: PLATE, w: () => only(hand), col: (t, a) => mix(mix(dark, col, smooth(-0.6, 0.5, Math.cos(a))), dark, smooth(0.6, 1, t) * 0.7) });
  J[finger] = [x - s * 0.7 * big, y, z + 2.6 * big, hand];
  spike(k, [x - s * 0.7 * big, y, z + 2.3 * big], [-s * 0.42, 0, 1], 4.6 * big, 0.62 * big, col, only(finger), { kind: PLATE, thick: 0.6 * big, steps: 4, sides: 7, tip: dark, bend: [s * 0.52, 0, 0] });
}

function scorpion(S) {
  const k = new Clay();
  const C = S.coat;
  const J = [];
  J[0] = [0, 3.0, 0, -1];
  const shade = (a, f = 0) => mix(mix(C.belly, C.side, smooth(-0.7, -0.1, Math.cos(a))), C.back, smooth(0.1, 0.9, Math.cos(a)) * (1 - f));
  // plates, the hind ones over those before
  const plates = [[5.6, 2.4, 3.3], [2.8, 3.1, 2.9], [0.4, 3.35, 2.6], [-1.9, 3.2, 2.5], [-4.1, 2.8, 2.4], [-6.0, 2.2, 2.2]];
  plates.forEach(([z, x, l], i) => {
    const ring = (dz, f, h, d) => ({ at: (a) => [Math.sin(a) * x * f, 3.0 + h + Math.cos(a) * (Math.cos(a) > 0 ? 1.5 : 1.0) * f, z + dz], col: (a) => mix(shade(a > Math.PI ? a - TAU : a), C.edge || deep(C.side), d), w: only(0) });
    k.loft([ring(l * 0.5, i ? 0.72 : 0.5, 0, 0), ring(l * 0.3, i ? 0.92 : 0.86, 0, 0), ring(-l * 0.1, 1, 0.05, 0), ring(-l * 0.42, 1.03, 0.14, 0.6), ring(-l * 0.5, 0.9, 0.12, 1)], { sides: 12, kind: PLATE });
  });
  // the tail, curled over the back
  const T = [[0, 3.3, -6.6], [0, 5.6, -10.6], [0, 9.9, -12.4], [0, 14.0, -10.8], [0, 16.0, -7.0], [0, 14.8, -3.6]];
  const tail = [1, 2, 3, 4];
  tail.forEach((b, i) => (J[b] = [...T[i], i ? b - 1 : 0]));
  for (let i = 0; i < 5; i++) {
    const [a, b] = [T[i], T[i + 1]];
    const w = only(tail[Math.min(3, i)]);
    const r = 1.42 - i * 0.12;
    const m = mix(a, b, 0.5);
    const Z = norm(sub(b, a));
    k.ball(m, [r, r, Math.hypot(...sub(b, a)) * 0.62], mix(C.side, C.back, i % 2 ? 0.7 : 0.3), w, { axes: [[1, 0, 0], norm([0, Z[2], -Z[1]]), Z], sides: 8, rows: 6, kind: PLATE });
  }
  // (the bulb and the sting)
  k.ball([0, 14.6, -2.6], [1.35, 1.35, 1.7], C.sting || C.side, only(4), { sides: 8, rows: 6, kind: PLATE });
  spike(k, [0, 14.4, -1.4], [0, -0.3, 1], 3.6, 0.6, C.sting || C.back, only(4), { kind: METAL, thick: 0.6, steps: 4, sides: 6, tip: C.venom || [60, 26, 24], bend: [0, -0.75, 0] });
  // claws
  const armed = [];
  for (const [i, s] of [[0, 1], [1, -1]]) {
    const [a, b, c] = [5 + i * 2, 6 + i * 2, 9 + i];
    J[a] = [s * 2.2, 3.0, 5.6, 0];
    J[b] = [s * 6.4, 3.6, 8.4, a];
    limb(k, [[s * 1.8, 3.0, 5.4, 0.8], [s * 4.6, 3.8, 6.4, 0.95], [s * 6.4, 3.6, 8.4, 0.8]], [a], C.side, {});
    limb(k, [[s * 6.4, 3.6, 8.2, 0.8], [s * 6.4, 3.4, 10.0, 0.85], [s * 5.7, 3.2, 11.4, 0.7]], [b], C.side, {});
    claw(k, [s * 5.6, 3.2], s, 11.2, C.claw || C.side, C.edge || deep(C.side), b, c, J, S.claws || 1);
    armed.push([a, b, c]);
  }
  // four stiff legs to a side
  const sticks = [];
  for (let n = 0; n < 8; n++) {
    const s = n % 2 ? -1 : 1;
    const p = n >> 1;
    const b = 11 + n;
    const fan = [0.95, 1.35, 1.8, 2.25][p];
    const [dx, dz] = [s * Math.sin(fan), Math.cos(fan)];
    const z = 3.6 - p * 1.9;
    J[b] = [s * 2.4, 2.6, z, 0];
    limb(k, [[s * 2.2, 2.6, z, 0.62], [s * 2.4 + dx * 3.2, 4.9, z + dz * 3.2, 0.58], [s * 2.4 + dx * 5.6, 3.0, z + dz * 5.6, 0.46], [s * 2.4 + dx * 7.2, 0.05, z + dz * 7.2, 0.14]], [b], C.leg || C.side, { tip: deep(C.leg || C.side, 0.5) });
    sticks.push({ b, r: 7 });
  }
  for (const s of [1, -1]) {
    eye(k, [s * 0.75, 4.55, 6.3], [s * 0.2, 0.9, 0.5], 0.42, C.eye, only(0), { slit: null, glow: true, tall: 1 });
    eye(k, [s * 1.6, 3.9, 6.6], [s * 0.6, 0.5, 0.6], 0.28, C.eye, only(0), { slit: null, glow: true, tall: 1 });
    spike(k, [s * 0.5, 2.7, 7.0], [-s * 0.1, -0.2, 1], 1.6, 0.42, C.edge || deep(C.side), only(0), { kind: PLATE, thick: 0.4, steps: 2, sides: 5 });
  }
  while (J.length < MOST) J.push([0, 0, 0, 0]);
  return { clay: k, frame: boned({ plan: 'many', many: 'scorpion', scale: S.size || 1, bones: J, legs: [], sticks, arms: armed, tail, leg: 3.4, pace_: 7.6, lies: 3.6, rest: J.map((j) => j.slice(0, 3)) }) };
}

function crab(S) {
  const k = new Clay();
  const C = S.coat;
  const J = [];
  J[0] = [0, 4.4, 0, -1];
  // the shell: wider than long, spined along the edge
  const ring = (f, h, col, z = 0) => ({ at: (a) => [Math.sin(a) * 8.4 * f, 4.4 + h, (Math.cos(a) * 6.2 - (Math.cos(a) < 0 ? 0 : 0.5 * Math.cos(a))) * f + z], col, w: only(0) });
  const dome = [[0.0, -1.9, C.belly], [0.4, -1.9, C.belly], [0.86, -1.3, C.belly], [1.0, -0.3, C.edge], [1.02, 0.2, C.edge], [0.97, 0.9, C.side], [0.82, 1.9, C.side], [0.6, 2.6, C.back], [0.32, 3.0, C.back], [0.0, 3.1, C.back]];
  k.loft(dome.map(([f, h, c]) => ring(f, h, c)), { sides: 20, kind: PLATE });
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) {
    const a = 0.55 + i * 0.17;
    spike(k, [s * Math.sin(a) * 8.2, 4.5, Math.cos(a) * 5.8], [s * Math.sin(a), 0.25, Math.cos(a)], 1.1, 0.42, C.edge, only(0), { kind: PLATE, thick: 0.36, steps: 1, sides: 4 });
  }
  for (const [x, z, r] of [[2.6, 0.4, 0.9], [-2.6, 0.4, 0.9], [0, -2.2, 1.1], [4.6, -1.6, 0.6], [-4.6, -1.6, 0.6], [0, 2.4, 0.6]]) k.ball([x, 4.4 + 2.9 - (x * x) / 34 - (z * z) / 26, z], [r, 0.5, r], mix(C.back, C.edge, 0.5), only(0), { sides: 7, rows: 4, kind: PLATE, ink: false });
  // eyes on stalks
  for (const s of [1, -1]) {
    k.rope([{ c: [s * 1.5, 5.2, 5.0], r: [0.34, 0.34], col: C.edge, w: only(0) }, { c: [s * 1.7, 7.4, 5.9], r: [0.3, 0.3], col: C.edge, w: only(0) }], { sides: 5, kind: PLATE });
    k.ball([s * 1.72, 7.9, 6.0], [0.62, 0.62, 0.62], C.eye, only(0), { sides: 8, rows: 5, kind: GLOW });
    spike(k, [s * 0.7, 4.0, 5.4], [s * 0.3, 0.2, 1], 2.6, 0.2, C.edge, only(0), { kind: PLATE, thick: 0.2, steps: 2, sides: 4, bend: [s * 0.3, 0.2, 0] });
  }
  // claws, one larger than the other
  const armed = [];
  for (const [i, s] of [[0, 1], [1, -1]]) {
    const [a, b, c] = [1 + i * 3, 2 + i * 3, 3 + i * 3];
    const g = i ? 1.28 : 1.6;
    J[a] = [s * 5.6, 4.0, 4.2, 0];
    J[b] = [s * 9.2, 4.6, 7.4, a];
    limb(k, [[s * 5.2, 4.0, 3.9, 1.1], [s * 8.2, 5.2, 5.2, 1.35], [s * 9.2, 4.6, 7.4, 1.1]], [a], C.side, {});
    claw(k, [s * 8.6, 4.4], s, 7.4, C.claw || C.side, C.edge, b, c, J, g);
    armed.push([a, b, c]);
  }
  // three walking legs to a side
  const legs = [];
  for (let n = 0; n < 6; n++) {
    const s = n % 2 ? -1 : 1;
    const p = n >> 1;
    const fan = [1.3, 1.75, 2.2][p];
    const [dx, dz] = [s * Math.sin(fan), Math.cos(fan)];
    const z = 1.4 - p * 2.2;
    const root = [s * 6.4, 3.9, z];
    const knee = [s * 6.4 + dx * 4.6, 7.0, z + dz * 4.6];
    const tip = [s * 6.4 + dx * 9.0, 0.05, z + dz * 9.0];
    const [u, l] = [7 + n * 2, 8 + n * 2];
    J[u] = [...root, 0];
    J[l] = [...knee, u];
    legs.push({ up: u, lo: l, foot: -1, ball: tip, pole: [dx * 0.4, 1, dz * 0.4] });
    const m = mix(root, knee, 0.5);
    const q = mix(knee, tip, 0.45);
    k.rope([{ c: root, r: [0.8, 0.8], col: C.leg || C.side, w: only(u) }, { c: [m[0], m[1] + 0.5, m[2]], r: [1.0, 0.72], col: C.leg || C.side, w: only(u) }, { c: knee, r: [0.74, 0.7], col: C.edge, w: [[u, 0.5], [l, 0.5]] }, { c: [q[0] + dx * 0.6, q[1], q[2] + dz * 0.6], r: [0.72, 0.56], col: C.leg || C.side, w: only(l) }, { c: tip, r: [0.12, 0.12], col: deep(C.edge, 0.4), w: only(l) }], { x: [dz, 0, -dx], sides: 6, kind: PLATE });
  }
  while (J.length < MOST) J.push([0, 0, 0, 0]);
  return { clay: k, frame: boned({ plan: 'many', many: 'crab', scale: S.size || 1, bones: J, legs, arms: armed, leg: 4.4, pace_: 9, lies: 4.4, rest: J.map((j) => j.slice(0, 3)) }) };
}

export const CRAWLERS = {
  spider: { make: spider, size: 1.02, top: 13, foot: 12, level: true, coat: { side: [60, 50, 54], back: [38, 32, 38], leg: [52, 42, 46], joint: [122, 50, 40], tip: [28, 22, 26], mark: [206, 48, 40], eye: [255, 70, 46] } },
  scorpion: { make: scorpion, size: 1.2, top: 17, foot: 11, level: true, coat: { side: [92, 70, 62], back: [58, 44, 42], belly: [150, 122, 96], edge: [40, 32, 34], leg: [112, 86, 70], claw: [104, 72, 58], sting: [176, 110, 46], venom: [120, 200, 70], eye: [255, 90, 50] } },
  reef_crab: { make: crab, size: 1.12, top: 13, foot: 13, level: true, sidle: true, coat: { side: [176, 70, 48], back: [146, 50, 40], belly: [226, 188, 150], edge: [104, 34, 32], leg: [186, 84, 56], claw: [196, 84, 52], eye: [255, 214, 90] } },
};
void [HIDE, FLAT, WHITE, pale, along, lerp, add, curve];
