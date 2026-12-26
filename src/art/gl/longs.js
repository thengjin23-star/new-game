// (3.1) The long beasts: snakes, 蛟 and the 蜃, centipedes, silkworms, silverfish. Shaped lying straight along z, the neck at
// z 0 and the tail behind, the middle of the body on the line y 0; the head about its own joint at the origin. How they lie and
// move: gl/gaits.js, the last part.

import { Clay, TAU, lerp, clamp, smooth, mix, add, norm, curve } from './clay.js';
import { LONG, JOINTS } from './gaits.js';
import { FUR, HIDE, FLAT, GLOW, METAL, PLATE, PAGE, SNAKE, WYRM, STONE, WHITE, MOUTH, only, deep, pale, along, tube, spike, eye } from './beastkit.js';

const [HEAD, JAW, TONGUE] = [0, 1, 2];

/**
 * How each kind is built. link: how long a joint is; body: how thick from the neck (0) to the end of the tail (1) [t, across,
 * up, down]; skull, jaw, eye, fangs: as of the four-legged ones (gl/quads.js), about the head's joint; gait: gl/gaits.js.
 */
const BUILD = {
  snake: {
    link: 3.1,
    body: [[0, 1.45, 1.35, 1.2], [0.07, 1.4, 1.3, 1.15], [0.22, 1.85, 1.75, 1.35], [0.5, 2.1, 1.95, 1.5], [0.76, 1.45, 1.4, 1.1], [0.92, 0.65, 0.65, 0.5], [1, 0.1, 0.1, 0.1]],
    skull: [[-1.7, 0, 1.2, 1.05, 1.0], [-0.5, 0.15, 1.85, 1.35, 1.0], [1.0, 0.3, 2.35, 1.5, 0.8], [2.6, 0.12, 2.05, 1.3, 0.66], [4.1, -0.1, 1.42, 0.98, 0.5], [5.2, -0.25, 0.92, 0.64, 0.4], [5.7, -0.3, 0.34, 0.28, 0.24]],
    jaw: { at: [0, -0.5, 0.1], rows: [[0, -0.7, 0, 1.95, 0.2, 0.7], [1, -0.74, 2.2, 1.72, 0.2, 0.62], [2, -0.76, 4.9, 0.74, 0.2, 0.4]] },
    eye: [1.78, 0.72, 2.5, 0.46],
    eyeWay: [0.74, 0.52, 0.42],
    fangs: [[1.0, -0.6, 4.2, 1.5]],
    tongue: true,
    gait: { stands: 7, wave: 24, sway: 0.62, heave: 0, calm: 0.3, runs: 0.36, fights: 1.0, tops: 1.12, bow: 0.98, coils: 0.8, winds: 0.95, gape: 1.1 },
  },
  // 蛟: a snake on its way to being a dragon: long jaws, horns coming, a mane, a fin along the back
  wyrm: {
    link: 3.3,
    body: [[0, 1.75, 1.7, 1.45], [0.07, 1.7, 1.65, 1.4], [0.22, 2.15, 2.05, 1.6], [0.5, 2.35, 2.25, 1.75], [0.76, 1.6, 1.55, 1.2], [0.92, 0.72, 0.72, 0.56], [1, 0.1, 0.1, 0.1]],
    skull: [[-1.9, 0, 1.4, 1.25, 1.25], [-0.5, 0.35, 2.15, 1.7, 1.35], [1.1, 0.6, 2.35, 1.75, 1.1], [2.7, 0.25, 1.85, 1.35, 0.85], [4.6, -0.15, 1.3, 0.98, 0.62], [6.5, -0.28, 1.24, 1.06, 0.6], [7.5, -0.3, 0.98, 0.84, 0.5], [8.0, -0.34, 0.4, 0.36, 0.3]],
    jaw: { at: [0, -0.7, 0.5], rows: [[0, -1.0, 0, 1.65, 0.25, 0.75], [1, -1.08, 3.0, 1.3, 0.25, 0.6], [2, -1.12, 6.6, 0.84, 0.25, 0.45]] },
    eye: [1.72, 1.12, 2.45, 0.48],
    eyeWay: [0.74, 0.5, 0.45],
    fangs: [[1.05, -0.65, 6.3, 1.2], [1.1, -0.6, 4.6, 0.8]],
    gait: { stands: 7, wave: 30, sway: 0.5, heave: 3.2, calm: 0.62, runs: 0.6, fights: 1.0, tops: 1.12, bow: 0.94, coils: 0.55, winds: 0.95, gape: 1 },
  },
  // so many plates, each with its pair of legs
  centipede: {
    link: 2.5,
    body: [[0, 1.7, 0.95, 0.7], [0.1, 1.95, 1.05, 0.8], [0.4, 2.15, 1.15, 0.9], [0.8, 1.75, 1.0, 0.8], [1, 1.0, 0.7, 0.6]],
    plates: true,
    legs: { out: 3.4, up: 1.5, r: 0.3 },
    skull: [[-1.2, 0, 1.4, 0.7, 0.6], [0, 0.1, 1.95, 1.0, 0.7], [1.4, 0.05, 1.8, 0.9, 0.62], [2.5, -0.1, 1.1, 0.6, 0.45], [2.9, -0.15, 0.4, 0.25, 0.2]],
    eye: [1.15, 0.7, 1.4, 0.36],
    eyeWay: [0.6, 0.7, 0.4],
    pincers: { at: [1.25, -0.5, 1.6], len: 3.0, r: 0.52 },
    feelers: { at: [0.7, 0.5, 2.0], len: 9, up: 0.55, back: 0.3 },
    gait: { stands: 6, wave: 34, sway: 0.26, heave: 0, calm: 0.34, runs: 0.2, fights: 1.0, tops: 1.12, bow: 0.92, coils: 0.3, winds: 0.8, gape: 0, ripple: { roll: 0.34, each: 1.15, arch: 0, long: 0, fast: 3 } },
  },
  // soft, in rolls, on stumps
  grub: {
    link: 1.72,
    body: [[0, 2.4, 2.3, 1.6], [0.12, 2.75, 2.7, 1.8], [0.4, 3.0, 3.0, 1.9], [0.75, 2.6, 2.6, 1.8], [0.95, 1.7, 1.7, 1.3], [1, 1.0, 1.0, 0.8]],
    rolls: 8,
    stumps: true,
    skull: [[-1.4, 0, 1.7, 1.6, 1.3], [-0.2, 0.1, 2.15, 2.0, 1.6], [1.2, 0.05, 1.95, 1.75, 1.4], [2.3, -0.2, 1.15, 1.0, 0.85], [2.8, -0.3, 0.4, 0.35, 0.3]],
    eye: [1.35, 0.55, 1.35, 0.5],
    eyeWay: [0.72, 0.4, 0.56],
    pincers: { at: [0.7, -0.75, 1.9], len: 1.6, r: 0.4 },
    gait: { stands: 5, wave: 20, sway: 0.16, heave: 0, calm: 0.32, runs: 0.2, fights: 0.72, tops: 0.95, bow: 0.95, coils: 0.12, winds: 0.7, gape: 0, ripple: { roll: 0, each: 0, arch: 1.5, long: 0.62, fast: 1 } },
  },
  // flat, quick, drawn out to three long hairs behind
  silverfish: {
    link: 1.32,
    body: [[0, 1.6, 0.85, 0.5], [0.1, 2.2, 1.15, 0.6], [0.32, 2.5, 1.35, 0.7], [0.7, 1.6, 0.95, 0.5], [0.95, 0.7, 0.5, 0.3], [1, 0.4, 0.3, 0.2]],
    plates: true,
    legs: { out: 1.5, up: 0.5, r: 0.17, only: 5 },
    skull: [[-0.8, 0, 1.5, 0.75, 0.45], [0.2, 0, 1.55, 0.8, 0.45], [1.2, -0.05, 1.05, 0.55, 0.35], [1.6, -0.1, 0.4, 0.2, 0.15]],
    eye: [1.15, 0.3, 0.5, 0.26],
    eyeWay: [0.7, 0.6, 0.3],
    feelers: { at: [0.5, 0.2, 1.3], len: 7, up: 0.3, back: -0.25 },
    tails: { len: 7.5, r: 0.16 },
    gait: { stands: 3, wave: 13, sway: 0.42, heave: 0, calm: 0.02, runs: 0, fights: 0.12, tops: 0.5, bow: 0.8, coils: 0.05, winds: 0.6, gape: 0, ripple: { roll: 0.12, each: 1.7, arch: 0, long: 0, fast: 3 } },
  },
  // the mother of them: humped, every plate of her a page
  bookworm: {
    link: 1.72,
    body: [[0, 2.1, 1.8, 0.6], [0.1, 2.9, 3.3, 0.7], [0.3, 3.6, 6.2, 0.8], [0.5, 3.7, 7.0, 0.8], [0.75, 2.9, 4.9, 0.7], [0.95, 1.4, 1.9, 0.5], [1, 0.7, 0.7, 0.4]],
    plates: true,
    legs: { out: 1.9, up: 0.8, r: 0.26, only: 9 },
    skull: [[-1.0, 0, 1.7, 1.5, 0.7], [0.2, 0.05, 2.1, 1.7, 0.8], [1.6, 0, 1.9, 1.35, 0.7], [2.5, -0.1, 1.2, 0.8, 0.5], [2.9, -0.15, 0.4, 0.3, 0.2]],
    eye: [1.5, 0.75, 1.5, 0.42],
    eyeWay: [0.6, 0.6, 0.5],
    pincers: { at: [1.1, -0.6, 1.8], len: 3.0, r: 0.6 },
    feelers: { at: [0.7, 0.8, 1.9], len: 7.5, up: 0.5, back: 0.1 },
    tails: { len: 8, r: 0.24 },
    gait: { stands: 9, wave: 24, sway: 0.2, heave: 0, calm: 0.3, runs: 0.34, fights: 0.95, tops: 1.1, bow: 0.44, falls: true, opens: 0.62, coils: 0.06, winds: 0.4, gape: 0, ripple: { roll: 0.05, each: 1.2, arch: 0.24, long: 0.7, fast: 1.4 } },
  },
};

function long(S) {
  const D = BUILD[S.like];
  const k = new Clay();
  const C = S.coat;
  const L = D.link * (S.long || 1);
  const LEN = L * JOINTS;
  const fat = S.fat || 1;
  const big = S.head || 1;
  const thick = curve(D.body.map(([t, x, u, d]) => [t, x * fat, u * fat, d * fat]));
  const J = [];
  J[HEAD] = [0, 0, 0, -1];
  J[JAW] = D.jaw ? [D.jaw.at[0] * big, D.jaw.at[1] * big, D.jaw.at[2] * big, 0] : [0, 0, 0, 0];
  J[TONGUE] = [0, -0.4 * big, 3.4 * big, 0];
  for (let i = 0; i < JOINTS; i++) J[LONG + i] = [0, 0, -i * L, i ? LONG + i - 1 : 0];
  const at = (x, y, z) => [x * big, y * big, z * big];
  // (which bone carries the body at z; near the neck a little of the head's)
  const list = [];
  for (let i = JOINTS - 1; i >= 0; i--) list.push([i === JOINTS - 1 ? -1e3 : -(i + 1) * L, LONG + i]);
  list.push([0.6, HEAD]);
  const carry = along(list, L * 0.42);
  const body = (t, a) => {
    const c = Math.cos(a);
    let col = mix(C.side, C.back, smooth(0.25, 0.9, c));
    col = mix(col, C.belly, smooth(-0.15, -0.6, c));
    return C.tail ? mix(col, C.tail, smooth(0.72, 1, t)) : col;
  };
  if (D.plates) {
    // one shell over the next, from the tail up
    for (let i = JOINTS - 1; i >= 0; i--) {
      const [z0, z1] = [-(i + 1) * L, -i * L];
      const w = only(LONG + i);
      const t = (i + 0.5) / JOINTS;
      const [x, u, d] = thick(t);
      const ring = (z, f, y, dark) => ({
        at: (a) => {
          const [si, co] = [Math.sin(a), Math.cos(a)];
          return [si * x * f, y + (co > 0 ? co * u * f : co * d * f), z];
        },
        col: (a) => {
          const an = a > Math.PI ? a - TAU : a;
          let c = body(t, an);
          if (C.edge && Math.cos(an) > -0.3) c = mix(c, C.edge, dark);
          return c;
        },
        w,
      });
      k.loft([ring(z0 - L * 0.24, 0.86, 0.1, 1), ring(z0 - L * 0.22, 1.06, 0.12, 1), ring(z0 + L * 0.1, 1.05, 0.1, 0.55), ring(z0 + L * 0.42, 1, 0.04, 0), ring(z1 - L * 0.1, 0.86, -0.06, 0), ring(z1 + L * 0.12, 0.7, -0.12, 0)], { sides: S.plate ? 14 : 10, kind: S.plate ?? S.kind ?? PLATE });
      if (D.legs && i < (D.legs.only ? D.legs.only : JOINTS - 1)) {
        const G = D.legs;
        const f = 0.8 + 0.3 * Math.sin(Math.PI * clamp(t * 1.1));
        for (const s of [1, -1]) {
          const z = (z0 + z1) / 2;
          const c = C.legs || C.edge;
          const p = [[s * x * 0.7, -0.1, z], [s * (x + G.out * 0.42 * f), G.up * 0.8, z - 0.1], [s * (x + G.out * 0.8 * f), 0.2, z - 0.5], [s * (x + G.out * f), -d - 0.1, z - 1.0]];
          k.rope(p.map((q, n) => ({ c: q, r: [G.r * (1 - n * 0.22), G.r * (1 - n * 0.22)], col: mix(c, C.legTip || deep(c, 0.5), n / 3), w })), { x: [0, 0, 1], sides: 5, kind: PLATE });
        }
      }
    }
  } else {
    const N = D.rolls ? D.rolls * 6 : S.rings || 40;
    const rows = D.body.map(([t]) => t).reverse().map((t) => {
      const [x, u, d] = thick(t);
      return [-t * LEN, 0, 0, -t * LEN, x, u, d];
    });
    const [x, u, d] = thick(0);
    rows.push([1.2 * big, 0, 0.1, 1.2 * big, x * 0.92, u * 0.92, d * 0.92]);
    const f = curve(rows);
    const [s0, s1] = [rows[0][0], rows[rows.length - 1][0]];
    // (the rings closer together toward the tail's end, and in the rolls of a grub)
    const at_ = Array.from({ length: N + 1 }, (_, i) => lerp(s0, s1, (i / N) ** (D.rolls ? 1 : 1.06)));
    const roll = (s) => (D.rolls ? 0.74 + 0.28 * Math.sqrt(Math.abs(Math.sin((s / LEN) * Math.PI * D.rolls))) : 1);
    const skin = at_.map((s) => {
      const p = f(s);
      const g = roll(s);
      return {
        at: (a) => {
          const co = Math.cos(a);
          return [Math.sin(a) * Math.max(0, p[3]) * g, p[1] + co * Math.max(0, co > 0 ? p[4] : p[5]) * g, p[2]];
        },
        col: (a) => {
          let c = body(-s / LEN, a > Math.PI ? a - TAU : a);
          if (D.rolls) c = mix(c, C.fold || deep(C.side, 0.3), smooth(0.96, 0.78, g) * 0.85);
          return c;
        },
        w: carry(s),
      };
    });
    k.loft(skin, { sides: S.sides || 12, kind: S.kind || SNAKE });
    if (D.stumps) for (let i = 1; i < D.rolls; i++) {
      const s = (-(i + 0.5) / D.rolls) * LEN;
      const [px, , pd] = thick(-s / LEN);
      for (const e of [1, -1]) k.ball([e * px * 0.55, -pd * 0.86, s], [0.62, 0.72, 0.62], C.legs || deep(C.side, 0.2), carry(s), { sides: 7, rows: 4, kind: S.kind || HIDE });
    }
  }

  // the head
  const skull = D.skull.map((r) => [r[0], 0, r[1] * big, r[0] * big, r[2] * big * (S.jowl || 1), r[3] * big, r[4] * big]);
  const [z0, z1] = [skull[0][0], skull[skull.length - 1][0]];
  const lip = D.jaw ? D.jaw.at[2] : 99;
  tube(k, skull, {
    at: Array.from({ length: 13 }, (_, i) => lerp(z0, z1, (i / 12) ** 0.94)), sides: 12, kind: S.headKind || HIDE,
    col: (z, a) => {
      const c = Math.cos(a);
      let col = mix(C.face || C.side, C.crown || C.back, smooth(0.2, 0.85, c));
      col = mix(col, C.cheek || C.belly, smooth(0.0, -0.5, c));
      if (c < -0.8 && z > lip) col = MOUTH;
      return col;
    },
    w: () => only(HEAD),
  });
  if (D.jaw) {
    const jaw = D.jaw.rows.map((r) => [r[0], 0, r[1] * big, (r[2] + D.jaw.at[2]) * big, r[3] * big, r[4] * big, r[5] * big]);
    tube(k, jaw, { steps: 6, sides: 8, kind: S.headKind || HIDE, col: (t, a) => (Math.cos(a) > 0.8 ? MOUTH : C.chin || C.cheek || C.belly), w: () => only(JAW) });
    for (const [x, y, z, len] of D.fangs || []) for (const s of [1, -1]) spike(k, at(s * x, y, z), [s * 0.06, -1, -0.12], len * big, 0.24 * big, WHITE, only(HEAD), { kind: FLAT, thick: 0.24 * big, steps: 2, sides: 4, ink: false, bend: [0, 0, -0.35] });
    const e = jaw[jaw.length - 1];
    for (const s of [1, -1]) spike(k, [s * e[4] * 0.7, e[2] + 0.1 * big, e[3] - 0.5 * big], [s * 0.05, 1, 0], 0.7 * big, 0.2 * big, WHITE, only(JAW), { kind: FLAT, thick: 0.2 * big, steps: 1, sides: 4, ink: false });
  }
  if (D.tongue) {
    const w = only(TONGUE);
    const c = [206, 50, 56];
    const y = -0.45;
    k.rope([{ c: at(0, y, 3.4), r: [0.24, 0.12], col: c, w }, { c: at(0, y, 6.6), r: [0.2, 0.1], col: c, w }], { sides: 4, kind: FLAT, ink: false });
    for (const s of [1, -1]) k.rope([{ c: at(0, y, 6.5), r: [0.16, 0.1], col: c, w }, { c: at(s * 0.55, y + 0.1, 8.2), r: [0.07, 0.07], col: c, w }], { sides: 4, kind: FLAT, ink: false });
  }
  if (D.pincers && !S.toothless) {
    const P = D.pincers;
    for (const s of [1, -1]) {
      const c = C.pincer || [58, 34, 32];
      spike(k, at(s * P.at[0], P.at[1], P.at[2]), [s * 0.62, -0.1, 1], P.len * big, P.r * big, c, only(HEAD), { kind: METAL, thick: P.r * 0.8 * big, steps: 5, sides: 6, bend: [-s * 0.95, -0.12, 0.2], tip: deep(c, 0.4) });
    }
  }
  if (D.feelers) {
    const P = D.feelers;
    for (const s of [1, -1]) {
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        pts.push({ c: at(s * (P.at[0] + P.len * 0.5 * t ** 0.8), P.at[1] + P.len * P.up * Math.sin(t * 2.2), P.at[2] + P.len * (t * 0.86 - P.back * t * t)), r: [0.2 * big * (1 - 0.75 * t), 0.2 * big * (1 - 0.75 * t)], col: mix(C.legs || C.side, C.legTip || C.back, t), w: only(HEAD), soft: t * 0.8 });
      }
      k.rope(pts, { sides: 4, kind: PLATE });
    }
  }
  if (D.tails) for (const s of [0, 1, -1]) {
    const pts = [];
    for (let i = 0; i <= 5; i++) {
      const t = i / 5;
      pts.push({ c: [s * 0.8 * t * D.tails.len * 0.5, 0.1 + 0.4 * Math.sin(t * 3), -LEN + 0.6 - D.tails.len * t * (s ? 0.86 : 1)], r: [D.tails.r * (1 - 0.7 * t), D.tails.r * (1 - 0.7 * t)], col: C.legs || C.side, w: only(LONG + JOINTS - 1), soft: t });
    }
    k.rope(pts, { sides: 4, kind: PLATE });
  }
  const [ex, ey, ez, er] = D.eye;
  for (const s of [1, -1]) eye(k, at(s * ex, ey, ez), [s * D.eyeWay[0], D.eyeWay[1], D.eyeWay[2]], er * big * (S.eyes || 1), C.eye, only(HEAD), { slit: S.slit === undefined ? true : S.slit, glow: S.glow, lid: D.jaw ? C.brow || C.crown || C.back : null, tall: 0.86 });

  const G = { ...D.gait, ...S.gait };
  const F = {
    plan: 'snake', scale: S.size || 1, bones: J, link: L, tongue: 3.4 * big, hand: 1, ...G,
    thick: Array.from({ length: JOINTS }, (_, i) => thick((i + 0.3) / JOINTS)[2]),
    high: G.stands * L * 0.62,
    rest: J.map((j) => j.slice(0, 3)),
  };
  if (D.legs) F.thick = F.thick.map((d) => d + 0.2);
  for (const f of S.more || []) f({ k, S, D, C, F, at, big, thick, carry, L, LEN });
  return { clay: k, frame: F };
}

// ── what some of them have besides ──

/** A row of spines, or a fin, down the back from t0 to t1. */
const ridge = ({ n = 14, len = 2, col, tip = null, w = 0.8, t0 = 0.02, t1 = 0.86, lean = 1, soft = 0.25, kind = FUR }) => ({ k, thick, carry, LEN }) => {
  for (let i = 0; i < n; i++) {
    const t = lerp(t0, t1, i / (n - 1));
    const z = -t * LEN;
    const u = thick(t)[1];
    spike(k, [0, u * 0.86, z], [0, 1, -lean], len * (0.6 + 0.6 * Math.sin(Math.PI * (0.12 + 0.8 * (i / (n - 1))))), 0.26, col, carry(z), { thick: w, tip, soft, sides: 4, steps: 2, kind });
  }
};
/** What stands about the neck, thrown back. */
const ruff = ({ rows = 2, points = 8, len = 4, col, tip, big: b = 1, w = 0.72, kind = FUR }) => ({ k, carry, thick, big }) => {
  for (let r = 0; r < rows; r++) for (let i = 0; i < points; i++) {
    const a = ((i + (r % 2) * 0.5) / points) * TAU;
    const [si, co] = [Math.sin(a), Math.cos(a)];
    const z = -0.4 - r * 1.5;
    const [x, u, d] = thick(0);
    const l = len * b * (co > 0 ? 1 : 0.72) * (0.8 + 0.3 * ((i * 7 + r * 3) % 4) / 3);
    spike(k, [si * x * 0.85, co * (co > 0 ? u : d) * 0.85, z], [si * 0.8, co * 0.8 + 0.1, -1], l, w * big, col, r ? carry(z) : only(HEAD), { thick: 0.34, tip, soft: 0.5, x: [co, -si, 0], sides: 4, steps: 3, kind, bend: [0, -0.1, -0.2] });
  }
};
/** Horns: straight ones thrown back, with so many tines. */
const horns = ({ at: p, way, len, r, bend = [0, 0, 0], col, tip = null, tines = 0, kind = METAL }) => ({ k, at, big }) => {
  for (const s of p[0] ? [1, -1] : [1]) {
    const d = norm([s * way[0], way[1], way[2]]);
    const c = (t) => add(add(at(s * p[0], p[1], p[2]), d, len * t * big), [s * bend[0], bend[1], bend[2]], len * t * t * big);
    k.rope(Array.from({ length: 6 }, (_, i) => ({ c: c(i / 5), r: [r * big * (1 - 0.17 * i), r * big * (1 - 0.17 * i)], col: tip ? mix(col, tip, i / 5) : col, w: only(HEAD) })), { sides: 6, kind });
    for (let i = 0; i < tines; i++) {
      const t = 0.34 + i * 0.28;
      spike(k, c(t), [s * 0.55, 1, 0.45], len * 0.34 * big, r * 0.62 * big, col, only(HEAD), { thick: r * 0.62 * big, tip, sides: 5, steps: 2, kind });
    }
  }
};
/** Two long whiskers from the lip, that trail. */
const whiskers = ({ len = 9, col, z = 6.8 }) => ({ k, at, big }) => {
  for (const s of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      pts.push({ c: at(s * (1.0 + len * 0.42 * t), -0.2 + len * (0.2 * Math.sin(t * 4.2) - 0.1 * t), z - len * (0.16 * Math.sin(t * 3) + 0.62 * t * t)), r: [0.17 * big * (1 - 0.7 * t), 0.17 * big * (1 - 0.7 * t)], col, w: only(HEAD), soft: t });
    }
    k.rope(pts, { sides: 4, kind: FLAT });
  }
};
/** Crystals, or ice, standing out of the back. */
const shards = ({ n = 6, len = 4, r = 0.8, col, tip, t0 = 0.08, t1 = 0.8, kind = PLATE, out = 0.4 }) => ({ k, thick, carry, LEN }) => {
  for (let i = 0; i < n; i++) {
    const t = lerp(t0, t1, i / (n - 1));
    const z = -t * LEN;
    const [x, u] = thick(t);
    const s = [0, 1, -1][i % 3];
    spike(k, [s * x * 0.45, u * 0.72, z], [s * out, 1, -0.25], len * (0.7 + 0.5 * Math.sin(Math.PI * (i + 0.7) / n)), r, col, carry(z), { thick: r, tip, sides: 5, steps: 2, kind });
  }
};

const coat = (side, back, belly, eye_, more = {}) => ({ side, back, belly, eye: eye_, ...more });

export const LONGS = {
  snake: { like: 'snake', size: 0.8, foot: 6, coat: coat([88, 142, 92], [58, 104, 76], [214, 218, 168], [240, 200, 70]) },
  python: { like: 'snake', size: 1.86, fat: 1.15, foot: 9, coat: coat([84, 118, 74], [50, 78, 56], [206, 200, 146], [246, 196, 62], { crown: [62, 92, 62] }) },
  reed_python: { like: 'snake', size: 1.62, fat: 1.05, foot: 8, coat: coat([54, 140, 124], [30, 92, 88], [196, 224, 190], [250, 214, 84], { crown: [38, 104, 98] }) },
  sea_snake: { like: 'snake', size: 1.42, fat: 0.95, foot: 7, coat: coat([44, 124, 124], [22, 70, 80], [190, 214, 196], [255, 220, 100], { crown: [28, 84, 92] }) },
  lei_mang: { like: 'snake', size: 1.86, fat: 1.12, foot: 9, glow: true, coat: coat([58, 88, 168], [34, 46, 104], [164, 188, 236], [190, 226, 255], { crown: [40, 54, 118] }), auras: [{ of: 'spark', bone: LONG + 2, r: 16 }, { of: 'spark', bone: LONG + 8, r: 16 }] },
  sand_jiao: {
    like: 'wyrm', size: 1.98, kind: WYRM, foot: 10, more: [ridge({ col: [122, 78, 40], tip: [226, 178, 96] }), ruff({ col: [140, 92, 48], tip: [236, 196, 120] }), horns({ at: [0.9, 1.5, 0.6], way: [0.36, 0.62, -1], len: 6, r: 0.5, bend: [0.05, 0.35, 0], col: [212, 178, 120], tip: [250, 236, 200], tines: 1 }), whiskers({ col: [222, 178, 104] })],
    coat: coat([184, 128, 70], [124, 80, 44], [238, 212, 156], [255, 208, 70], { crown: [142, 94, 52] }),
  },
  yunmeng_jiao: {
    like: 'wyrm', size: 2.12, kind: WYRM, foot: 11, more: [ridge({ col: [26, 82, 84], tip: [120, 210, 176], len: 2.4 }), ruff({ col: [30, 92, 92], tip: [150, 226, 192], len: 4.6 }), horns({ at: [0.9, 1.5, 0.6], way: [0.36, 0.62, -1], len: 6.6, r: 0.52, bend: [0.05, 0.35, 0], col: [126, 178, 140], tip: [222, 244, 210], tines: 1 }), whiskers({ col: [140, 214, 180] })],
    coat: coat([48, 128, 126], [26, 76, 84], [196, 226, 200], [255, 222, 84], { crown: [32, 92, 96] }),
  },
  shen: {
    like: 'wyrm', size: 2.22, kind: WYRM, foot: 11, glow: true, more: [ridge({ col: [176, 190, 220], tip: [250, 252, 255], len: 2.6 }), ruff({ col: [192, 202, 230], tip: [255, 255, 255], len: 5 }), horns({ at: [0.9, 1.5, 0.6], way: [0.36, 0.62, -1], len: 7, r: 0.5, bend: [0.05, 0.35, 0], col: [214, 220, 240], tip: [255, 255, 255], tines: 2 }), whiskers({ col: [230, 236, 250], len: 11 })],
    coat: coat([206, 212, 232], [158, 170, 208], [246, 244, 250], [120, 210, 255], { crown: [178, 188, 220] }),
  },
  gu_mother: {
    like: 'centipede', size: 2.0, foot: 11, slit: null, glow: true, more: [],
    coat: coat([150, 98, 46], [116, 66, 32], [214, 166, 92], [255, 84, 50], { edge: [226, 170, 78], legs: [204, 142, 64], legTip: [96, 52, 30], crown: [130, 66, 32] }),
  },
  vein_crawler: {
    like: 'centipede', size: 1.32, foot: 8, slit: null, glow: true, more: [shards({ n: 9, len: 3.0, r: 0.6, col: [96, 140, 232], tip: [186, 224, 255], t0: 0.12, t1: 0.92 })],
    coat: coat([84, 104, 190], [58, 70, 150], [150, 176, 236], [190, 240, 255], { edge: [146, 180, 250], legs: [96, 120, 206], legTip: [44, 52, 118], crown: [66, 80, 160], pincer: [70, 84, 160] }),
  },
  ice_silkworm: {
    like: 'grub', size: 1.12, kind: HIDE, foot: 8, slit: null,
    coat: coat([206, 228, 244], [178, 208, 236], [242, 248, 250], [40, 50, 74], { fold: [120, 164, 208], legs: [150, 184, 218], face: [150, 182, 214], crown: [120, 156, 196], cheek: [190, 212, 232], pincer: [60, 74, 104] }),
  },
  silk_queen: {
    like: 'grub', size: 2.25, fat: 1.12, head: 1.05, kind: HIDE, foot: 12, slit: null, glow: true, eyes: 1.2, more: [shards({ n: 8, len: 5.4, r: 1.0, col: [92, 164, 226], tip: [206, 236, 252], t0: 0.1, t1: 0.86 })],
    coat: coat([216, 236, 250], [176, 214, 244], [246, 250, 252], [70, 190, 255], { fold: [104, 160, 214], legs: [138, 182, 222], face: [160, 200, 232], crown: [116, 162, 208], cheek: [206, 226, 242], pincer: [44, 62, 96] }),
  },
  tian_du: {
    like: 'silverfish', size: 1.2, foot: 7, slit: null,
    coat: coat([176, 172, 164], [138, 136, 132], [214, 210, 200], [40, 36, 40], { edge: [96, 92, 92], legs: [150, 144, 136], legTip: [96, 90, 86], crown: [120, 116, 112] }),
  },
};
LONGS.shen_ghost = { ...LONGS.shen, size: 1.9 };
LONGS.du_mu = {
  like: 'bookworm', size: 3.4, foot: 20, slit: null, glow: true, turn: 5, plate: PAGE,
  coat: coat([206, 200, 184], [186, 180, 166], [150, 142, 132], [255, 96, 60], { edge: [120, 110, 100], legs: [112, 104, 98], legTip: [62, 56, 56], crown: [104, 98, 96], face: [130, 122, 114], pincer: [54, 44, 44] }),
};

for (const S of Object.values(LONGS)) {
  S.make = long;
  const D = BUILD[S.like];
  const G = D.gait;
  // (as it stands to fight: how high its head comes)
  S.top ??= G.stands * D.link * (S.long || 1) * Math.min(0.9, 0.35 + G.fights * 0.6) + 5 * (S.head || 1);
  S.reach ??= D.link * 3;
}
void [STONE, pale, clamp];
