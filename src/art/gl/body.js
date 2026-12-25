// (3.1) A person, shaped: the same looks the painted ones are dressed by (figures.js, wardrobe.js), made round. Feet at
// (0, 0, 0), y up, facing +z; their left is +x. About fifty steps to the crown, the head large enough that a face can be
// read on a phone. Everything hangs from a few bones (B), at rest with the arms straight down: gl/motions.js moves them.
//
// Robes close left over right: the long band comes from their left shoulder down to the right of the waist.

import { Clay, KIND, TAU, lerp, clamp, smooth, mix, add, sub, norm, cross, dot, curve, curve1 } from './clay.js';
import { putWeapon, putTool, putBasket, putSnake, putTail, putRide } from './arms3d.js';
import { armOf } from '../arms.js';

export const B = { HIPS: 0, CHEST: 1, HEAD: 2, EYES: 3, ARM_L: 4, FORE_L: 5, HAND_L: 6, ARM_R: 7, FORE_R: 8, HAND_R: 9, THIGH_L: 10, SHIN_L: 11, FOOT_L: 12, THIGH_R: 13, SHIN_R: 14, FOOT_R: 15, TOOL_R: 16, TOOL_L: 17, SPARE: 18, TAIL: 19 };
export const BONES = 20;

const SKIN = [240, 214, 186];
const DARK = [30, 26, 34];
const luma = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
const deep = (c, k = 0.36) => mix(c, [34, 30, 54], k);
const pale = (c, k = 0.3) => mix(c, [255, 247, 226], k);
const lineOf = (c, k = 0.72) => mix(c, DARK, k);
const cloth = (c) => (luma(c) < 84 ? pale(c, 0.07) : c);

/** The measure of someone's bones: where the joints are, how long each limb. */
export function frameOf(look) {
  const fem = !!look.fem;
  const child = !!look.child;
  const big = !!look.big;
  const F = {
    fem, child, big,
    scale: child ? 0.68 : big ? 1.1 : fem ? 0.97 : 1,
    sx: fem ? 4.15 : big ? 6 : child ? 4.6 : 4.95,
    sy: fem ? 31.5 : 31.9,
    upper: 7.2,
    fore: 7,
    hx: fem ? 2 : 2.5,
    hy: 20,
    thigh: 9.6,
    shin: 8.2,
    ankle: 2.2,
    neck: 35.4,
    head: child ? 1.16 : big ? 0.92 : 0.94,
    // (longer in the leg than the shapes below are drawn: every height goes through this)
    tall: child ? 0 : 2.4,
  };
  F.warp = (y) => (y < 20 ? y * (1 + F.tall / 20) : y + F.tall);
  F.wrist = F.sy - F.upper - F.fore;
  F.tuck = cut(look, F) !== 'narrow';
  F.eye = F.neck + 6.9 * F.head;
  F.rest = [];
  const at = (b, x, y, z) => (F.rest[b] = [x, y, z]);
  at(B.HIPS, 0, 20.5, 0);
  at(B.CHEST, 0, 23.4, 0);
  at(B.HEAD, 0, F.neck, -0.3);
  at(B.EYES, 0, F.eye, 0);
  for (const [s, a, l] of [[1, B.ARM_L, B.THIGH_L], [-1, B.ARM_R, B.THIGH_R]]) {
    at(a, s * F.sx, F.sy, 0);
    at(a + 1, s * F.sx, F.sy - F.upper, 0);
    at(a + 2, s * F.sx, F.wrist, 0);
    at(l, s * F.hx, F.hy, 0);
    at(l + 1, s * F.hx, F.hy - F.thigh, 0);
    at(l + 2, s * F.hx, F.ankle, 0);
  }
  at(B.TOOL_R, 0, 0, 0);
  at(B.TOOL_L, 0, 0, 0);
  at(B.SPARE, 0, 0, 0);
  at(B.TAIL, 0, 19, -4);
  for (const [b, p] of F.rest.entries()) if (b !== B.TOOL_R && b !== B.TOOL_L && b !== B.SPARE) p[1] = F.warp(p[1]);
  const k = 1 + F.tall / 20;
  F.legs = [F.thigh * k, F.shin * k, F.ankle * k, F.hy * k];
  return F;
}

const only = (b) => [[b, 1]];
const between = (a, b, k) => [[a, 1 - k], [b, k]];

/** The colours of a look, once. */
function palette(look) {
  const robe = cloth(look.robe);
  const hair = look.hairCol || (look.white && look.hair !== 'long' ? [226, 226, 222] : look.hair === 'topknot' && !look.dark ? [218, 218, 214] : [42, 38, 46]);
  const old = luma(hair) > 120;
  return {
    robe,
    trim: cloth(look.trim),
    inner: look.inner || [242, 238, 228],
    coat: look.coat && cloth(look.coat),
    skirt: look.skirt ? cloth(look.skirt) : robe,
    legs: cloth(look.legs || mix(look.robe, [62, 56, 70], 0.55)),
    sash: cloth(look.sash || look.trim),
    skin: look.skin || SKIN,
    hair,
    old,
    beard: look.beardCol || (look.hair === 'topknot' && !look.dark ? [234, 234, 230] : look.white ? [238, 238, 234] : old ? hair : [58, 48, 48]),
    brow: old ? [196, 194, 190] : look.white ? [204, 202, 198] : [50, 40, 44],
    gold: [224, 182, 92],
  };
}

/** A band laid along a path [[a, y], …] on a surface S(a, y, lift), a fine dark line down each side of it. */
function strap(k, S, path, { w = 1.4, col, line = lineOf(col), lift = 0.3, on, soft = 0, kind = 0, rim = 0.22, taper = null } = {}) {
  const e = 4e-5;
  const h = w / 2;
  const rings = path.map(([a, y], i) => {
    const c = S(a, y, lift);
    const p = path[Math.max(0, i - 1)];
    const q = path[Math.min(path.length - 1, i + 1)];
    const dir = norm(sub(S(q[0], q[1], lift), S(p[0], p[1], lift)));
    const n = norm(cross(sub(S(a + 0.02, y, lift), S(a - 0.02, y, lift)), sub(S(a, y + 0.05, lift), S(a, y - 0.05, lift))));
    const side = norm(cross(dir, n));
    const f = taper ? taper(i / (path.length - 1)) : 1;
    return {
      at: (u) => add(add(c, side, u * f), n, Math.abs(u) > h + e / 2 ? -lift * 0.7 : 0),
      col: (u) => (Math.abs(u) > h + e / 2 ? line : col),
      w: on,
      soft,
    };
  });
  k.loft(rings, { angles: [-h - rim, -h - e, -h, 0, h, h + e, h + rim], shut: false, kind, ink: false, out: 1 });
}

/** A flat thing hanging free: a ribbon, a sash's end. pts: [[x, y, z, wide], …] from where it is tied. */
function ribbon(k, pts, col, on, { soft = [0, 1], thick = 0.3, x = [1, 0, 0], tip = null, kind = 0 } = {}) {
  const n = pts.length - 1;
  k.rope(
    pts.map((p, i) => ({ c: [p[0], p[1], p[2]], r: [p[3], thick], col: tip && i >= n - 1 && i / n > 0.6 ? tip : col, w: typeof on === 'function' ? on(i / n) : on, soft: lerp(soft[0], soft[1], i / n) })),
    { x, sides: 6, kind },
  );
}

/** Everything a person is made of. o: { sit, arm: the weapon in hand, nock: its string drawn, tool, toolL: what else is held, drawn: no blade left on the back } */
export function shapeBody(look, o = {}) {
  const k = new Clay();
  const F = frameOf(look);
  k.warp = F.warp;
  const P = palette(look);
  const ctx = { k, F, P, look, o };
  const T = trunk(ctx);
  if (look.fish) fishTail(ctx, T);
  else if (o.sit) lap(ctx, T);
  else {
    legs(ctx);
    skirt(ctx, T);
  }
  arms(ctx);
  over(ctx, T);
  head(ctx);
  onTheBack(ctx);
  inHand(ctx);
  return { clay: k, frame: F };
}

// ── the trunk ──

function trunk({ k, F, P, look }) {
  const g = F.big ? 1.17 : F.child ? 0.94 : 1;
  const f = curve(
    F.fem
      ? [[17, 5, 4.2, 0], [20, 4.7, 3.9, 0], [22.6, 4.05, 3.4, 0], [24.4, 3.85, 3.25, 0.05], [27.6, 4.5, 3.95, 0.35], [30.4, 4.75, 3.5, 0.15], [32.4, 4.1, 2.85, -0.1], [34, 2.6, 2.2, -0.3], [35.4, 1.95, 1.95, -0.35]]
      : [[17, 5.1, 4.2, 0], [20, 4.9, 3.95, 0], [22.6, 4.5, 3.65, 0], [25, 4.85, 3.75, 0.05], [28, 5.45, 4.1, 0.15], [31, 5.7, 3.85, 0], [32.9, 4.85, 3.15, -0.15], [34.3, 3, 2.45, -0.3], [35.5, 2.2, 2.15, -0.35]],
  );
  /** A point of the trunk's face: a round it, y up it, lift out from it. */
  const S = (a, y, lift = 0) => {
    const [rx, rz, cz] = f(y);
    const s = Math.sin(a);
    const c = Math.cos(a);
    return [Math.sign(s) * Math.abs(s) ** 0.86 * (rx * g + lift), y, cz + Math.sign(c) * Math.abs(c) ** 0.9 * (rz * (g > 1 ? 1.1 : 1) + lift)];
  };
  const waist = F.fem ? 24.6 : 22.9;
  const on = (a, p) => between(B.HIPS, B.CHEST, smooth(20.5, 24.5, p[1]));
  const meet = F.fem ? 30.2 : 30.8; // where the two sides of the robe cross
  const shade = (c) => (a, p) => mix(c, deep(c, 0.5), 0.5 * smooth(30.5, 25, p[1]) * Math.abs(Math.sin(a)) ** 3);
  // the neck, in the shadow of the chin
  const nk = deep(mix(P.skin, [190, 110, 86], 0.24), 0.08);
  const ys = [20, 22, 24, 26, 28, 30, 31.4, 32.6, 33.5, 33.5, 34.4, 35.2];
  k.loft(ys.map((y, j) => ({ at: (a) => S(a, y), col: j > 8 ? nk : shade(P.robe), w: on })), { sides: 18 });
  k.loft([33.4, 35.4, 37, 38.8].map((y, i) => ({ at: (a) => [Math.sin(a) * (F.fem ? 1.6 : F.big ? 2.3 : 1.95), y, -0.35 + Math.cos(a) * (F.fem ? 1.6 : 1.9)], col: nk, w: between(B.CHEST, B.HEAD, i / 3) })), { sides: 9, kind: KIND.SKIN, ink: false });
  if (!look.fish) {
    // what shows within the crossing: the under-robe, and a little of the throat
    const wide = (y) => clamp((y - meet + 1.4) * 0.17, 0.02, 1.15);
    k.loft([meet - 1.2, 31, 32, 33, 33, 34.6].map((y, j) => ({ at: (a) => S(a * wide(y), y, 0.14), col: j > 3 ? nk : P.inner, w: on })), { from: -1, to: 1, sides: 6, ink: false, out: 1 });
    // the band of it, then the robe's own: up round the neck behind, over the shoulder, down across to the waist
    const way = (s, end, dy = 0, up = 0, till = 15) => {
      const at = curve([[0, Math.PI * 1.02, 35.9], [1, 2.35, 35.85], [2, 1.62, 35.4], [3, 1, 34.5], [4, 0.54, 33.2], [5, 0.2, 31.7], [6, -0.12, 29.5], [7, end[0], end[1]]]);
      return Array.from({ length: till }, (_, i) => {
        const [a, y] = at(i / 2);
        return [s * a - s * up * smooth(3, 13, i), y + dy];
      });
    };
    const col = { on };
    const end = [F.fem ? -0.42 : -0.5, waist + 0.6];
    // (the left side over the right: below where they cross only the one is to be seen)
    strap(k, S, way(-1, end, 0.3, 0.2, 12), { w: 1.1, col: P.inner, lift: 0.34, ...col });
    strap(k, S, way(1, end, 0.3, 0.2, 12), { w: 1.1, col: P.inner, lift: 0.4, ...col });
    strap(k, S, way(-1, end, -0.35, 0, 12), { w: 1.6, col: P.trim, lift: 0.5, ...col });
    strap(k, S, way(1, end, -0.35), { w: 1.75, col: P.trim, lift: 0.72, ...col });
  }
  return { S, waist, on };
}

// ── from the waist down ──

/** Where the hem comes to, and how the robe falls: a table for the skirt, and its folds. */
function fall({ F, look }) {
  if (look.short) return { hem: 11.6, rows: [[11, 6.15, 5.35], [15, 5.65, 4.9], [19, 5.05, 4.2], [21.5, 4.75, 3.85], [23.6, 4.65, 3.75]], N: 8, deepest: 0.055 };
  if (F.fem) return { hem: 1.3, rows: [[1, 8.7, 7.7], [4, 8.05, 7.1], [9, 7.05, 6.1], [14, 6.05, 5.2], [19, 5.05, 4.25], [22.5, 4.3, 3.6], [25.4, 4.05, 3.45]], N: 11, deepest: 0.075 };
  return { hem: 2.9, rows: [[2.6, 7.5, 6.6], [6, 7.05, 6.15], [11, 6.35, 5.5], [16, 5.6, 4.75], [20, 4.95, 4.1], [22.4, 4.65, 3.8], [23.8, 4.6, 3.75]], N: 9, deepest: 0.075 };
}

const thighs = (most = 0.8) => (a, p) => {
  // (lying on the thigh before, hanging freer behind)
  const t = smooth(21.4, 12.4, p[1]) * most * (p[2] < 0 ? 0.8 : 1.12);
  const l = smooth(-3.4, 3.4, p[0]);
  return [[B.HIPS, 1 - t], [B.THIGH_L, t * l], [B.THIGH_R, t * (1 - l)]];
};

function skirt({ k, F, P, look }, T) {
  const D = fall({ F, look });
  const g = F.big ? 1.12 : 1;
  const f = curve(D.rows);
  const top = F.fem ? 25 : 23.4;
  const seam = 0.35;
  const wave = (a) => Math.cos(D.N * a + 0.9) + 0.32 * Math.cos((D.N - 3) * a + 2.1);
  const K = (a, y, lift = 0) => {
    const [rx, rz] = f(y);
    const open = smooth(top - 2, D.hem, y);
    const r = 1 + D.deepest * open ** 0.8 * wave(a);
    return [Math.sin(a) * (rx * r * g + lift), y + (look.short ? 0 : 0.35 * open * wave(a + 0.3)), Math.cos(a) * (rz * r * g + lift)];
  };
  const C = P.skirt;
  const inFold = (c) => (a, p) => mix(mix(c, deep(c, 0.62), 0.55 * smooth(0.35, -1.1, wave(a)) * smooth(top - 1, D.hem + 4, p[1])), deep(c, 0.45), 0.5 * smooth(top - 4.4, top - 0.6, p[1]));
  const on = thighs(look.short ? 0.6 : 0.8);
  const loose = (a, p) => 0.75 * smooth(top - 3, D.hem, p[1]);
  const band = look.hem === false ? 0 : look.hemBand ? look.hemBand * 1.05 : look.short ? 1 : 1.6;
  const ys = [];
  const n = look.short ? 4 : 7;
  for (let i = 0; i <= n; i++) ys.push(lerp(top, D.hem + band, i / n));
  const rings = ys.map((y) => ({ at: (a) => K(a, y), col: inFold(C), w: on, soft: loose }));
  if (band) for (const y of [D.hem + band, D.hem]) rings.push({ at: (a) => K(a, y, 0.02), col: inFold(P.trim), w: on, soft: loose });
  // (the line under it, drawn: nothing stands behind a hem for the ink to show against)
  const under = lineOf(band ? P.trim : C, 0.86);
  for (const d of [0, 0.5]) rings.push({ at: (a) => K(a, D.hem - d, 0.02), col: under, w: on, soft: loose });
  k.loft(rings, { sides: D.N * 4, shell: 0.35, inside: 4, lining: (a, p) => deep(C, 0.6) });
  if (look.fish) return;
  // the edge of the side that closes over, all the way down
  if (!look.short || !look.apron) {
    const path = [];
    for (let i = 0; i <= 7; i++) path.push([lerp(-0.62, -0.3, i / 7) - 0.02, lerp(top - 0.4, D.hem + band * 0.4, i / 7)]);
    strap(k, K, path, { w: F.fem ? 0.9 : 1.15, col: P.trim, lift: 0.22, on, soft: 0.5 });
  }
  // the sash: wound about, tied before, its ends let fall
  const W = T.waist;
  const s0 = W - (F.fem ? 1.5 : 1.5);
  const s1 = W + (F.fem ? 1.4 : 1.1);
  const swell = (y) => 0.55 + 0.25 * Math.sin((Math.PI * (y - s0)) / (s1 - s0));
  const sash = P.sash;
  k.loft([s0, lerp(s0, s1, 0.33), lerp(s0, s1, 0.66), s1].map((y, i) => ({ at: (a) => T.S(a, y, swell(y) * (i === 0 || i === 3 ? 0.75 : 1) + 0.22), col: i % 3 ? sash : deep(sash, 0.28), w: T.on })), { sides: 20 });
  const second = luma(sash) > 140 ? deep(sash, 0.45) : pale(sash, 0.5);
  if (!look.short) strap(k, (a, y, l) => T.S(a, y, l + 0.72), Array.from({ length: 17 }, (_, i) => [-Math.PI + (TAU * i) / 16, W - 0.15]), { w: 0.42, col: look.crown || F.fem ? P.gold : second, lift: 0.1, on: T.on, rim: 0.12 });
  const [kx, ky, kz] = T.S(0.36, W - 0.2, 0.95);
  k.ball([kx, ky, kz], [1.05, 0.95, 0.75], sash, T.on(0, [0, W, 0]), { sides: 8, rows: 5 });
  const falls = F.fem ? 15 : look.short ? 6.4 : 11;
  const hang = (t) => {
    const y = ky - t * falls;
    const w = thighs(0.75)(0, [kx, y, 0]);
    return w;
  };
  for (const [dx, len, dz] of [[-0.55, 1, 0], [0.75, 0.82, 0.12]]) {
    const pts = [];
    for (let i = 0; i <= 4; i++) {
      const t = (i / 4) * len;
      const y = ky - 0.3 - t * falls;
      const [, rz] = f(Math.max(D.hem, Math.min(top, y)));
      pts.push([kx + dx * (0.6 + t), y, Math.max(kz - 0.2, rz * g * 0.99 * Math.cos(0.3) + 0.5) + dz, lerp(0.55, 0.95, t)]);
    }
    ribbon(k, pts, dx < 0 ? sash : deep(sash, 0.2), hang, { soft: [0.1, 0.95] });
  }
  if (look.jade) {
    // a piece of jade at the other side, its tassel
    const J = Array.isArray(look.jade) ? look.jade : [150, 206, 176];
    const [jx, jy, jz] = K(-0.62, 17.6, 0.6);
    const w = thighs(0.6)(0, [jx, jy, jz]);
    ribbon(k, [[jx, W - 1.2, T.S(-0.62, W - 1)[2] + 0.4, 0.16], [jx, jy + 0.9, jz, 0.16]], P.trim, w, { soft: [0, 0.4], thick: 0.16 });
    k.ball([jx, jy, jz], [1.05, 1.05, 0.35], J, w, { sides: 9, rows: 5, soft: 0.4, kind: KIND.METAL });
    ribbon(k, [[jx, jy - 1, jz, 0.18], [jx, jy - 2, jz, 0.42], [jx, jy - 4.6, jz + 0.1, 0.5]], P.trim, w, { soft: [0.45, 1], thick: 0.32 });
  }
  if (look.apron) {
    const A = look.apron === true ? [226, 218, 200] : look.apron;
    const low = look.short ? D.hem - 0.6 : 7.5;
    k.loft([W + 0.4, W - 3, 15, lerp(15, low, 0.5), low].map((y) => ({ at: (a) => (y > top - 1.2 ? T.S(a, y, 0.95) : K(a, Math.max(D.hem, y), 0.55)).map((v, i) => (i === 1 ? y : v)), col: (a) => mix(A, deep(A, 0.5), 0.24 * Math.abs(Math.sin(a * 5))), w: on, soft: loose })), { from: 0.72, to: -0.72, sides: 8, shell: 0.25, lining: deep(A, 0.4), out: 1 });
  }
}

/** Legs, and what is on the feet. */
function legs({ k, F, P, look }) {
  const L = P.legs;
  const bare = look.sandals;
  for (const [s, b] of [[1, B.THIGH_L], [-1, B.THIGH_R]]) {
    const x = s * F.hx;
    const [knee, ankle] = [F.hy - F.thigh, F.ankle];
    const on = (a, p) => (p[1] > knee ? between(b, b + 1, 0.5 * smooth(knee + 1.8, knee, p[1])) : between(b, b + 1, 0.5 + 0.5 * smooth(knee, knee - 1.8, p[1])));
    const tube = (rows, col, opts = {}) => k.loft(rows.map(([y, r, c]) => ({ at: (a) => [x + Math.sin(a) * r, y, Math.cos(a) * r * 1.08], col: c || col, w: on })), { sides: 9, ...opts });
    if (look.short) {
      // trousers gathered at the knee; the shins wound with cloth (or bare)
      tube([[20.6, 2.7], [16, 2.95], [12.4, 2.75], [10.4, 2.5], [9.4, 1.9]], L);
      if (bare) tube([[10, 1.55], [7, 1.7], [4.4, 1.35], [2, 1.15]], P.skin, { kind: KIND.SKIN });
      else {
        const W = mix(L, [214, 204, 184], 0.55);
        const rows = [];
        for (let i = 0; i <= 5; i++) {
          const y = lerp(9.8, 2.6, i / 5);
          const r = lerp(1.95, 1.5, i / 5);
          rows.push([y, r, i % 2 ? deep(W, 0.22) : W], [y - 0.7, r + 0.12, i % 2 ? deep(W, 0.22) : W]);
        }
        tube(rows, W);
      }
    } else tube([[20.6, 2.3], [15, 2.05], [knee, 1.9], [7.6, 1.85]], deep(L, 0.2));
    foot(k, x, s, b + 2, look, P, look.short, bare);
    if (!look.short) {
      // the leg of the boot
      const boot = look.boots || [50, 44, 50];
      k.loft([[9.4, 2.2], [8.2, 2.15], [5, 1.8], [3, 1.75], [1.6, 1.7]].map(([y, r], i) => ({ at: (a) => [x + Math.sin(a) * r, y, Math.cos(a) * r * 1.1], col: i ? boot : pale(boot, 0.25), w: i < 3 ? only(b + 1) : between(b + 1, b + 2, i === 3 ? 0.4 : 1) })), { sides: 9 });
    }
  }
}

function foot(k, x, s, b, look, P, low, bare) {
  const on = only(b);
  const C = bare ? P.skin : look.boots || (low ? [66, 56, 54] : [50, 44, 50]);
  const sole = bare ? [186, 152, 96] : low ? [206, 196, 176] : [236, 232, 222];
  // heel to toe: [z, half as wide, half as high, how high its middle is]
  const rows = [[-2.2, 0.5, 0.6, 1.6], [-1.7, 1.4, 1.4, 1.9], [0, 1.7, 1.9, 1.95], [1.8, 1.72, 1.35, 1.6], [3.3, 1.45, 0.95, 1.35], [4.3, 0.85, 0.65, 1.45], [4.8, 0.2, 0.2, 1.7]];
  k.loft(rows.map(([z, w, h, cy]) => ({ at: (a) => [x + Math.sin(a) * w * (Math.sin(a) * s > 0 ? 1.06 : 0.96), Math.max(0.6, cy + Math.cos(a) * h), z], col: C, w: on })), { sides: 8, kind: bare ? KIND.SKIN : 0 });
  k.loft([[0, 0.94], [0.08, 1], [0.78, 1], [0.8, 0.5]].map(([y, r]) => ({ at: (a) => [x + Math.sin(a) * 1.82 * r * (1 - 0.14 * Math.max(0, Math.cos(a))), y, 1.2 + Math.cos(a) * 3.55 * r], col: sole, w: on })), { sides: 12, ink: false });
  if (bare) for (const z of [0.6, 2.4]) k.rope([-1, -0.5, 0, 0.5, 1].map((q) => ({ c: [x + q * 1.75, 0.8 + (z > 2 ? 1.75 : 2.9) * Math.sqrt(1 - q * q * 0.94), z + (z > 2 ? 0 : -0.3)], r: [0.28, 0.16], col: [150, 116, 70], w: on })), { x: [0, 0, 1], sides: 5, ink: false });
}

/** Sitting on the ground with the legs crossed under the robe: a mound of cloth, the knees out to either side. */
function lap({ k, F, P, look }, T) {
  const g = F.big ? 1.12 : F.fem ? 0.95 : 1;
  // (the trunk stays where it is at rest: the mound is made that much below it — the whole of them is let down after)
  const base = 13.6;
  const C = P.skirt;
  const N = 13;
  const out = curve([[0, 12.6, 9.4], [0.9, 12.3, 9.2], [2.4, 11.4, 8.3], [4.4, 9.2, 6.6], [6.6, 6.6, 5], [9, 5.1, 4.2], [11, 4.7, 3.9]]);
  const wave = (a) => Math.cos(N * a + 0.6);
  const M = (a, h, lift = 0) => {
    const [rx, rz] = out(h);
    const s = Math.sin(a);
    const c = Math.cos(a);
    // knees to the sides and a little forward; the lap between them lower
    const knee = Math.exp(-(((Math.abs(a > Math.PI ? a - TAU : a) - 1.18) / 0.5) ** 2));
    const r = 1 + 0.05 * wave(a) * smooth(8, 1, h) + 0.07 * knee * smooth(9, 3, h);
    return [s * (rx * r * g + lift), base + h + knee * 1.5 * smooth(0.4, 3, h) * smooth(8, 4, h), c * (rz * r * g + lift) + (c > 0 ? 1.6 * smooth(7, 1, h) : 0.4)];
  };
  const on = only(B.HIPS);
  const col = (c) => (a, p) => mix(mix(c, deep(c, 0.6), 0.5 * smooth(0.4, -1, wave(a)) * smooth(base + 8, base + 2, p[1])), deep(c, 0.4), 0.45 * smooth(base + 7, base + 10, p[1]));
  const hs = [0, 0.9, 2.2, 3.6, 5.2, 7, 9, 11];
  const rings = [{ at: (a) => M(a, 0).map((v, i) => (i === 1 ? v : v * 0.96)), col: col(P.trim), w: on }];
  for (const h of hs) {
    rings.push({ at: (a) => M(a, h), col: col(h < 1 && look.hem !== false ? P.trim : C), w: on });
    if (h === 0.9 && look.hem !== false) rings.push({ at: (a) => M(a, h), col: col(C), w: on });
  }
  k.loft(rings, { sides: 40 });
  // the sash
  const W = T.waist;
  k.loft([W - 1.5, W - 0.6, W + 0.4, W + 1.2].map((y, i) => ({ at: (a) => T.S(a, y, i % 3 ? 0.95 : 0.7), col: i % 3 ? P.sash : deep(P.sash, 0.28), w: T.on })), { sides: 18 });
  const [kx, ky, kz] = T.S(0.36, W - 0.2, 0.95);
  k.ball([kx, ky, kz], [1.05, 0.95, 0.75], P.sash, only(B.HIPS), { sides: 8, rows: 5 });
  for (const dx of [-0.7, 0.8]) ribbon(k, [[kx, ky - 0.4, kz, 0.5], [kx + dx, ky - 3.6, kz + 1, 0.8], [kx + dx * 2.2, ky - 6, kz + 3.6, 0.9]], P.sash, only(B.HIPS), { soft: [0, 0.2] });
}

/**
 * One of the sea's people, up on a rock: from the hips down a fish's tail, laid round to the side of them, its fin
 * lifted. (Let down like someone sitting.)
 */
function fishTail({ k, P, look }, T) {
  const base = 13.6;
  const way = [[0, 9.6, 0, 4.5], [0.2, 7.2, 1.6, 5.3], [1.2, 5.2, 5, 5.2], [4.2, 4, 8.2, 4.5], [8.6, 3.2, 9, 3.7], [12.8, 2.6, 7, 3], [16, 2.2, 3.4, 2.35], [17.8, 2.4, -0.8, 1.8], [18.4, 3.6, -4.6, 1.35], [18.6, 5.4, -7.2, 1]];
  const pale_ = mix(P.robe, look.trim || [190, 230, 220], 0.62);
  k.rope(
    way.map(([x, y, z, r], i) => ({
      c: [x, base + y, z],
      r: [r, r * 0.94],
      // (the belly pale, the back dark, bands of scale between)
      col: (a, p) => {
        const up = smooth(base + 0.4, base + 6, p[1]);
        return mix(mix(pale_, P.robe, 0.25 + 0.75 * up), deep(P.robe, 0.45), 0.34 * (i % 2) * up);
      },
      w: only(B.HIPS),
      soft: 0.35 * smooth(6, 9, i),
    })),
    { x: [1, 0, 0], sides: 14, kind: KIND.SKIN },
  );
  const fin = look.trim || [186, 226, 216];
  for (const [dx, dy, dz] of [[4.6, 5.4, -4.2], [-3.4, 6.6, -4.8]]) {
    ribbon(k, [[18.6, base + 5, -7, 0.7], [18.6 + dx * 0.4, base + 5.4 + dy * 0.45, -7 + dz * 0.45, 2.1], [18.6 + dx * 0.8, base + 5.4 + dy * 0.85, -7 + dz * 0.85, 2.3], [18.6 + dx * 1.1, base + 5.4 + dy * 1.15, -7 + dz * 1.15, 0.5]], fin, only(B.HIPS), { soft: [0.25, 0.8], thick: 0.34, x: [0.8, 0.1, -0.6], tip: mix(fin, P.robe, 0.3) });
  }
  // small fins at the hips, where the skin turns to scale
  for (const s of [-1, 1]) ribbon(k, [[s * 4.6, base + 9.4, 0.4, 1.4], [s * 7, base + 7.6, -0.6, 1.7], [s * 8.8, base + 5, -1.4, 0.4]], fin, only(B.HIPS), { soft: [0, 0.5], thick: 0.3, x: [0, 0.4, 1] });
  const W = T.waist;
  k.loft([W - 2.4, W - 1.2, W + 0.2].map((y, i) => ({ at: (a) => T.S(a, y, 0.5 - i * 0.12), col: [P.robe, mix(P.robe, fin, 0.5), fin][i], w: T.on })), { sides: 18 });
}

// ── arms ──

/** How wide the sleeves are cut. */
const cut = (look, F) => (look.sleeve === 'narrow' || (look.short && look.sleeve !== 'wide') ? 'narrow' : look.sleeve || (F.fem ? 'wide' : 'mid'));

function arms({ k, F, P, look, o }) {
  const how = cut(look, F);
  const C = P.coat && !look.coatOpen ? P.coat : P.robe;
  const g = F.big ? 1.16 : F.child ? 0.95 : F.fem ? 0.9 : 1;
  for (const [s, b] of [[1, B.ARM_L], [-1, B.ARM_R]]) {
    if (look.empty && s > 0) {
      // an arm gone: that sleeve hangs flat, knotted
      const x = s * F.sx;
      k.rope([[33.6, 1.4], [31.6, 2.2], [27, 1.7], [22.4, 1.2], [21.4, 0.7]].map(([y, r], i) => ({ c: [x + s * i * 0.25, y, 0], r: [r * 0.6, r], col: C, w: only(B.CHEST), soft: i / 4 })), { sides: 8 });
      k.ball([x + s * 1.1, 21, 0], [0.9, 0.9, 0.9], P.trim, only(B.CHEST), { sides: 7, rows: 5, soft: 1 });
      continue;
    }
    const x = s * F.sx;
    const elbow = F.sy - F.upper;
    const on = (a, p) => {
      const y = p[1];
      if (y > elbow + 2.4) return between(B.CHEST, b, smooth(F.sy + 2.6, F.sy - 0.8, y));
      return between(b, b + 1, smooth(elbow + 2, elbow - 1.6, y));
    };
    const cuff = how === 'wide' ? F.wrist - 0.9 : how === 'mid' ? F.wrist + 0.1 : F.wrist + 0.6;
    const top = F.sy + 1.7;
    // [y, half as wide, half as deep]
    const rows =
      how === 'narrow'
        ? [[top, 0.5, 0.5], [top - 0.6, 1.6, 1.7], [F.sy - 0.6, 2.1, 2.25], [29, 2.05, 2.25], [elbow + 1, 1.95, 2.1], [elbow - 1.4, 1.9, 2], [21, 1.75, 1.85], [cuff, 1.5, 1.55]]
        : how === 'mid'
          ? [[top, 0.5, 0.5], [top - 0.6, 1.65, 1.75], [F.sy - 0.6, 2.2, 2.4], [29, 2.2, 2.45], [elbow + 1, 2.25, 2.5], [elbow - 1.4, 2.35, 2.8], [21.4, 2.6, 3.4], [cuff + 1.3, 2.75, 3.85], [cuff, 2.8, 4]]
          : [[top, 0.5, 0.5], [top - 0.6, 1.65, 1.75], [F.sy - 0.6, 2.2, 2.4], [29, 2.25, 2.6], [elbow + 1, 2.4, 2.9], [elbow - 1.4, 2.65, 3.6], [21.4, 2.95, 4.6], [cuff + 1.6, 3.15, 5.4], [cuff, 3.2, 5.8]];
    const pleat = how === 'narrow' ? 0.03 : 0.05;
    const hang = how === 'wide' ? 1 : how === 'mid' ? 0.42 : 0;
    const shadeIn = (c) => (a, p) => mix(c, deep(c, 0.5), 0.45 * clamp(-Math.sin(a) * s) * smooth(cuff, F.sy, p[1]) + 0.3 * smooth(elbow + 1.2, elbow, p[1]) * smooth(elbow - 1.8, elbow, p[1]));
    const ring = ([y, rx, rz], c) => ({
      at: (a) => {
        const r = (1 + pleat * Math.cos(5 * a + y * 0.9)) * g;
        const inw = smooth(F.sy - 1, top, y) * 1.5;
        return [x - s * inw + Math.sin(a) * rx * r, y, Math.cos(a) * rz * r - (rz > 3 ? (rz - 3) * 0.25 : 0)];
      },
      col: shadeIn(c),
      w: on,
      soft: hang * smooth(elbow + 0.6, cuff, y),
      kind: hang ? KIND.SLEEVE : 0,
    });
    const rings = [];
    rows.forEach((r, i) => {
      const last = i === rows.length - 1;
      if (last && how !== 'narrow') {
        const L = lineOf(P.trim, 0.86);
        rings.push(ring(rows[i - 1], P.trim), ring(r, P.trim), { ...ring(r), col: L }, { ...ring([r[0] - 0.36, r[1], r[2]]), col: L });
      }
      else rings.push(ring(r, C));
    });
    k.loft(rings, { sides: 12, shell: how === 'narrow' ? 0 : 0.3, inside: 7, lining: how === 'narrow' ? null : deep(P.inner, 0.24) });
    if (how === 'narrow') {
      // a guard laced about the wrist
      const G = look.armor ? deep(look.armor, 0.2) : mix(P.trim, [92, 66, 50], 0.5);
      k.loft([[21.8, 2.02], [21.4, 2.16], [19.6, 1.98], [18.4, 1.86], [18, 1.66]].map(([y, r]) => ({ at: (a) => [x + Math.sin(a) * r * g, y, Math.cos(a) * r * 1.05 * g], col: (a) => mix(G, deep(G, 0.5), y > 19 && y < 21 && Math.cos(a) > 0.5 ? 0.4 : 0), w: only(b + 1) })), { sides: 10 });
    }
    hand(k, F, P, s, b + 2, o);
  }
}

function hand(k, F, P, s, b, o) {
  const x = s * F.sx;
  const y = F.wrist;
  const grip = s < 0 ? o.arm || o.tool : o.toolL;
  const g = F.big ? 1.15 : F.fem ? 0.86 : 1;
  const on = only(b);
  const opt = { kind: KIND.SKIN, sides: 8, rows: 6 };
  k.rope([[y + 1.6, 1], [y, 0.95]].map(([yy, r]) => ({ c: [x, yy, 0], r: [r * g, r * g], col: P.skin, w: on })), { sides: 7, kind: KIND.SKIN, ink: false });
  if (grip) {
    k.ball([x, y - 1.5, 0.35], [1.3 * g, 1.45 * g, 1.5 * g], P.skin, on, opt);
    k.ball([x - s * 0.5, y - 1.3, 1.75 * g], [0.55 * g, 0.95 * g, 0.5 * g], P.skin, on, { ...opt, sides: 6, rows: 4 });
  } else {
    k.ball([x, y - 1.6, 0.15], [0.85 * g, 1.75 * g, 1.25 * g], P.skin, on, opt);
    k.ball([x - s * 0.1, y - 3, 0.45], [0.62 * g, 1.05 * g, 0.95 * g], P.skin, on, { ...opt, rows: 5 });
    k.ball([x - s * 0.35, y - 1.5, 1.35 * g], [0.45 * g, 1.05 * g, 0.45 * g], P.skin, on, { ...opt, sides: 6, rows: 4 });
  }
}

// ── what is worn over it ──

function over({ k, F, P, look, o }, T) {
  if (P.coat) coat({ k, F, P, look, o }, T);
  if (look.armor) {
    const A = cloth(look.armor);
    const rows = [];
    const ys = [23.8, 25.6, 27.4, 29.2, 31, 32.4];
    for (let i = 0; i < ys.length - 1; i++) {
      const c = i % 2 ? A : mix(A, [255, 250, 235], 0.12);
      rows.push({ at: (a) => T.S(a, ys[i], 0.95), col: deep(c, 0.45), w: T.on }, { at: (a) => T.S(a, ys[i] + 0.5, 1), col: c, w: T.on }, { at: (a) => T.S(a, ys[i + 1] - 0.1, 0.7), col: (a) => mix(c, deep(c, 0.6), Math.cos(a * 14) > 0.55 ? 0.35 : 0), w: T.on });
    }
    k.loft(rows, { sides: 28, kind: KIND.METAL });
    for (const [s, b] of [[1, B.ARM_L], [-1, B.ARM_R]]) {
      if (look.empty && s > 0) continue;
      // plates over the shoulder, one under another
      [[33.9, 1.6], [32, 1.35], [30, 1.2]].forEach(([y, h], i) => k.loft([[y + h * 0.75, 0.6], [y + h * 0.4, 2.5], [y - h * 0.6, 3.15], [y - h, 3.1]].map(([yy, r], j) => ({ at: (a) => [s * (F.sx + 0.35 - (i ? 0 : 0.5)) + Math.sin(a) * r * 0.95, yy, Math.cos(a) * r], col: j === 3 ? deep(A, 0.5) : i % 2 ? deep(A, 0.12) : A, w: between(B.CHEST, b, 0.55 + 0.15 * i) })), { from: s > 0 ? -0.55 : -0.55 - Math.PI + 1.1, to: s > 0 ? Math.PI + 0.55 : 0.55, sides: 9, shell: 0.3, kind: KIND.METAL, out: 1 }));
    }
    // and hung from the belt before and at the sides
    for (const [a0, half] of [[0, 0.5], [1.5, 0.46], [-1.5, 0.46]]) k.loft([[21.6, 0.75], [18.4, 1], [15.2, 1.15], [14.6, 1.1]].map(([y, l], j) => ({ at: (u) => { const p = T.S(a0 + u * half, Math.max(18, y), l + (21.6 - y) * 0.13); return [p[0], y, p[2]]; }, col: j === 3 ? deep(A, 0.5) : j % 2 ? deep(A, 0.16) : A, w: thighs(0.6), soft: 0.2 })), { angles: [1, 0.5, 0, -0.5, -1], shut: false, shell: 0.3, kind: KIND.METAL, out: 1 });
  }
  if (look.strap) {
    const C = cloth(look.strap);
    const S = (a, y, l) => T.S(a, y, l + (P.coat ? 1.5 : 0.25));
    strap(k, S, [[2.5, 33.6], [1.7, 34.1], [1.1, 33], [0.5, 30.2], [-0.1, 27], [-0.7, 23.8], [-1.25, 20.6], [-1.5, 18.6]], { w: 1, col: C, lift: 0.3, on: T.on });
    strap(k, S, [[2.5, 33.6], [3, 30.6], [3.6, 26.4], [4.2, 22], [4.7, 18.8]], { w: 1, col: C, lift: 0.3, on: T.on });
    const w = thighs(0.35);
    k.loft([[19.4, 0.2, 0.5], [19.2, 1.2, 2.5], [16.6, 1.5, 2.9], [14.4, 1.4, 2.7], [13.9, 0.4, 1]].map(([y, rx, rz], i) => ({ at: (a) => [-(P.coat ? 7.6 : 6.4) - Math.sin(a) * rx, y, 0.6 + Math.cos(a) * rz], col: i < 3 ? C : deep(C, 0.2), w, soft: 0.25 })), { sides: 10 });
    strap(k, (a, y) => [-(P.coat ? 9.2 : 8) - (a - 0) * 0, y, 0.6 + a], [[-2.2, 17.4], [0, 16.4], [2.2, 17.4]], { w: 0.4, col: deep(C, 0.4), lift: 0, on: w, rim: 0.1 });
  }
  if (look.abacus) {
    // hung at the hip away from the sword hand: a dark frame, three rods of beads cut from shell
    const w = thighs(0.35);
    const D = [58, 48, 40];
    const [x, y, z] = [8.4, 16.6, 3.4];
    const bar = (a, b, r, col) => k.rope([a, b].map((c) => ({ c, r: [r, r], col, w, soft: 0.2 })), { x: [1, 0, 0], sides: 5 });
    bar([x - 0.6, 22.4, z - 0.6], [x, y + 3, z], 0.16, D);
    for (const dy of [-2.8, 2.8]) bar([x, y + dy, z - 3.4], [x, y + dy, z + 3.4], 0.45, D);
    for (const dz of [-3.4, 3.4]) bar([x, y - 2.8, z + dz], [x, y + 2.8, z + dz], 0.45, D);
    bar([x, y + 1, z - 3.3], [x, y + 1, z + 3.3], 0.26, [212, 178, 96]);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) k.ball([x, y - 2 + c * 1.35 + (c > 1 ? 0.7 : 0), z - 2.4 + r * 1.6], [0.62, 0.5, 0.62], [238, 228, 212], w, { sides: 6, rows: 3, ink: false, soft: 0.2 });
  }
  if (look.beads) {
    const C = typeof look.beads === 'object' ? look.beads : [104, 62, 44];
    for (let i = 0; i < 22; i++) {
      const u = (i / 22) * TAU;
      const y = 30.4 + Math.cos(u) * 4.4 - (Math.cos(u) < 0 ? 1.6 : 0);
      const p = T.S(Math.sin(u) * 0.95 + (Math.cos(u) > 0.86 ? Math.sign(Math.sin(u) || 1) * 1.1 : 0), Math.min(34.6, y), 1.1);
      k.ball(p, [0.74, 0.74, 0.74], i === 11 ? P.gold : C, only(B.CHEST), { sides: 6, rows: 4, ink: false, kind: KIND.METAL });
    }
  }
  if (look.drape) {
    // the robe of a monk, thrown over one shoulder: bands of it, sewn with thread of gold
    const D = Array.isArray(look.drape) ? look.drape : [186, 70, 52];
    const S = (a, y, l) => T.S(a, y, l + 0.7);
    const n = 16;
    const rim = (a, k_) => { const c = Math.cos(a - 1.9); return lerp(18.5, 33.6 - 1.2 * (1 - Math.abs(c)), 0.5 + 0.5 * c) * (1 - k_) + 17 * k_; };
    k.loft([0, 0.12, 0.12, 0.4, 0.7, 1].map((q, i) => ({ at: (a) => S(a, rim(a, q), 0.2 + 0.25 * q), col: (a) => (i < 2 ? P.gold : mix(D, deep(D, 0.4), 0.3 + 0.3 * Math.cos(a * 7))), w: T.on, soft: 0.1 })), { sides: n * 2 });
  }
  if (look.shawl) {
    const C = look.shawl;
    const x = F.sx;
    const arm = (s) => (s > 0 ? B.ARM_L : B.ARM_R);
    const pts = [];
    for (const s of [-1, 1]) {
      const half = [
        // (over the crook of each arm, and hanging at the side)
        { c: [s * (x + 4.6), 5, 3], w: only(B.HIPS), soft: 0.95 },
        { c: [s * (x + 4.6), 11.5, 2.6], w: only(B.HIPS), soft: 0.6 },
        { c: [s * (x + 4), 18.6, 1.4], w: between(B.HIPS, arm(s), 0.5), soft: 0.25 },
        { c: [s * (x + 2.7), 24.6, -0.4], w: only(arm(s)), soft: 0.05 },
        { c: [s * (x + 0.8), 25.6, -4.6], w: between(arm(s), B.CHEST, 0.6), soft: 0.1 },
      ];
      pts.push(...(s < 0 ? half : half.reverse()));
      if (s < 0) pts.push({ c: [0, 24, -5.8], w: only(B.CHEST), soft: 0.15 });
    }
    k.rope(pts.map((p, i) => ({ ...p, r: [i === 0 || i === pts.length - 1 ? 1 : 1.5, 0.32], col: i % 2 ? C : pale(C, 0.2), x: i > 2 && i < pts.length - 3 ? [0, 1, 0] : [0, 0.2, 1] })), { sides: 6 });
  }
  if (look.fur) {
    const C = look.fur;
    const n = 26;
    const pts = [];
    const f = (a) => {
      const p = T.S(a, 33.1 - 0.9 * Math.cos(a), 0.9);
      return [p[0] * 1.12, p[1], p[2] * 1.1];
    };
    for (let i = 0; i < n; i++) pts.push((i / n) * TAU);
    const rings = pts.concat([0]).map((a, i) => {
      const c = f(a);
      const out = norm([c[0], 0, c[2]]);
      return { at: (u) => { const r = (i % 2 ? 2.15 : 1.75) * (1 + 0.14 * Math.cos(u * 4 + i)); return add(add(c, out, Math.cos(u) * r), [0, 1, 0], Math.sin(u) * r * 0.85); }, col: (u) => mix(C, deep(C, 0.4), 0.5 * clamp(-Math.sin(u)) + (i % 2 ? 0 : 0.12)), w: only(B.CHEST) };
    });
    k.loft(rings, { sides: 8, kind: KIND.FUR });
  }
}

function coat({ k, F, P, look, o }, T) {
  const C = P.coat;
  const g = F.big ? 1.14 : 1;
  const f = curve([[3.4, 9.3, 8], [9, 8.3, 7.1], [15, 7.2, 6.1], [20, 6.3, 5.3], [24, 5.95, 4.95], [28, 6.3, 5.1], [31, 6.45, 4.75], [33, 5.4, 3.85], [34.4, 3.5, 3.05], [35.5, 2.75, 2.7]]);
  const low = o.sit ? 15 : 4;
  // how far from the middle its two edges hang
  const gap = curve1([[3, 4.6], [14, 3.7], [23, 3], [30, 2.9], [33.4, 2.5], [35.5, 2]]);
  const N = 9;
  const S = (u, y, lift = 0) => {
    const [rx, rz] = f(y);
    const spread = o.sit ? smooth(24, 15, y) * 3.6 : 0;
    const e = Math.asin(clamp(gap(y) / rx));
    const a = lerp(e, TAU - e, u);
    const r = 1 + 0.06 * smooth(22, 5, y) * Math.cos(N * a + 0.4);
    return [Math.sin(a) * ((rx + spread) * r * g + lift), y, Math.cos(a) * ((rz + spread * 0.9) * r * (g > 1 ? 1.08 : 1) + lift)];
  };
  const e = 4e-5;
  const t = 0.036;
  const us = [0, t - e, t];
  for (let i = 1; i < 22; i++) us.push(lerp(t, 1 - t, i / 22));
  us.push(1 - t, 1 - t + e, 1);
  const on = (u, p) => {
    if (p[1] > 24.5) return only(B.CHEST);
    const w = thighs(o.sit ? 0 : 0.55)(0, p);
    const c = smooth(20.5, 24.5, p[1]);
    return c > 0 ? [[B.HIPS, 1 - c], [B.CHEST, c]] : w;
  };
  const col = (u, p) => {
    if (u < t - e / 2 || u > 1 - t + e / 2) return P.trim;
    const a = lerp(0.5, TAU - 0.5, u);
    return mix(C, deep(C, 0.6), 0.5 * smooth(0.2, -1, Math.cos(N * a + 0.4)) * smooth(24, 9, p[1]));
  };
  const ys = o.sit ? [35.5, 34.4, 33, 31, 28, 25, 22, 19.5, 17.4, low + 1.4, low] : [35.5, 34.4, 33, 31, 28, 25, 22, 18.5, 14, 9.5, low + 1.5, low];
  const rings = ys.map((y) => ({ at: (u) => S(u, y), col, w: on, soft: (u, p) => 0.95 * smooth(24, low, p[1]) }));
  const n = ys.length;
  for (const y of [low + 1.5, low]) rings.push({ at: (u) => S(u, y, 0.03), col: P.trim, w: on, soft: (u, p) => 0.95 * smooth(24, low, p[1]) });
  rings.splice(n - 1, 1);
  for (const d of [0, 0.5]) rings.push({ at: (u) => S(u, low - d, 0.03), col: lineOf(P.trim, 0.86), w: on, soft: (u, p) => 0.95 * smooth(24, low, p[1]) });
  k.loft(rings, { angles: us, shut: false, shell: 0.35, lining: deep(mix(C, P.trim, 0.25), 0.3) });
}

// ── the head ──

/** The shape of the head: a from the nose round toward their left, e up from the eyes' height; lift out from it. */
function skullOf(F) {
  const h = F.head;
  const c = [0, F.neck + 6.9 * h, 0.25];
  const [wide, jaw, chin] = F.child ? [1.03, 0.24, 0.8] : F.fem ? [0.97, 0.37, 0.9] : F.big ? [1.05, 0.16, 1.1] : [1, 0.28, 1];
  const S = (a, e, lift = 0) => {
    const y = Math.sin(e);
    const ce = Math.cos(e);
    const x = Math.sin(a) * ce;
    const z = Math.cos(a) * ce;
    const low = Math.max(0, -y);
    const n = norm([x / 6.4, y / 6.8, z / 6.2]);
    return [
      c[0] + x * 6.4 * h * wide * (1 - jaw * low * low - 0.05 * low) + n[0] * lift,
      c[1] + y * (y > 0 ? 7 : 6.7) * h + n[1] * lift,
      c[2] + z * 6.2 * h * (z > 0 ? 0.97 - 0.06 * low : 1) + (z > 0 ? low * low * chin * z * 1.5 : 0) + n[2] * lift,
    ];
  };
  S.c = c;
  return S;
}

const H = only(B.HEAD);

/** A small thing painted on the face: an ellipse about (a0, e0), or a shape of points [[da, de], …]. */
function dab(k, S, a0, e0, wa, we, col, { lift = 0.14, on = H, n = 10, rim = null, kind = KIND.FLAT, pts = null, turn = 0 } = {}) {
  const at = (da, de) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return S(a0 + da * c - de * s, e0 + da * s + de * c, lift);
  };
  const N = (p) => norm(sub(p, S.c));
  const m = at(0, 0);
  const mid = k.point(m, N(m), col, on, { kind });
  const ring = (pts || Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * wa, Math.sin((i / n) * TAU) * we])).map(([da, de]) => {
    const p = at(da, de);
    return k.point(p, N(p), rim || col, on, { kind });
  });
  ring.forEach((r, i) => k.idx.push(mid, r, ring[(i + 1) % ring.length]));
}

/** A stroke of the brush on the face, along [[a, e], …], wide in the middle and fine at the ends. */
function stroke(k, S, path, w, col, { lift = 0.2, on = H, blunt = 0.25, kind = KIND.FLAT } = {}) {
  const n = path.length;
  let last = null;
  path.forEach(([a, e], i) => {
    const p = path[Math.max(0, i - 1)];
    const q = path[Math.min(n - 1, i + 1)];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [nx, ny] = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d];
    const t = i / (n - 1);
    const h = (w / 2) * (blunt + (1 - blunt) * Math.sin(Math.PI * t) ** 0.7);
    const two = [1, -1].map((s) => {
      const v = S(a + nx * h * s, e + ny * h * s, lift);
      return k.point(v, norm(sub(v, S.c)), col, on, { kind });
    });
    if (last) k.idx.push(last[0], last[1], two[1], last[0], two[1], two[0]);
    last = two;
  });
}

function head(ctx) {
  const { k, F, P, look } = ctx;
  const S = skullOf(F);
  const skin = P.skin;
  const warm = mix(skin, [206, 112, 92], 0.4);
  const under = (a, p) => mix(skin, warm, 0.55 * smooth(S.c[1] - 3, S.c[1] - 6.6, p[1]));
  const rows = [];
  for (let i = 0; i <= 12; i++) {
    const e = -Math.PI / 2 + (Math.PI * i) / 12;
    rows.push({ at: (a) => S(a, e), col: under, w: H });
  }
  k.loft(rows, { sides: 20, kind: KIND.SKIN });
  const covered = F.fem ? look.hair !== 'bald' && look.hair !== 'topknot' : look.hair === 'long';
  if (!covered) for (const s of [-1, 1]) k.ball(S(s * 1.62, -0.02, 0.25), [0.55, 1.35 * F.head, 0.95 * F.head], mix(skin, warm, 0.25), H, { kind: KIND.SKIN, sides: 7, rows: 5 });
  face(ctx, S);
  if (look.beard) beard(ctx, S);
  headwear(ctx, S);
}

function face({ k, F, P, look }, S) {
  const { fem, child } = F;
  const skin = P.skin;
  const ink = [34, 26, 32];
  const E = only(B.EYES);
  const old = P.old || look.white;
  const fierce = look.brow === 'fierce' || look.big;
  const ex = child ? 0.43 : 0.405;
  const ey = child ? -0.04 : 0.01;
  const [w, h] = child ? [0.135, 0.185] : fem ? [0.135, 0.165] : old ? [0.125, 0.1] : fierce ? [0.135, 0.118] : [0.128, 0.142];
  const veiled = look.veil || look.mask;
  // a little colour in the cheeks
  if (!veiled) for (const s of [-1, 1]) dab(k, S, s * 0.62, -0.27, 0.2, 0.13, mix(skin, [232, 118, 104], fem || child ? 0.42 : 0.2), { lift: 0.05, rim: skin, kind: KIND.SKIN });
  for (const s of [-1, 1]) {
    // (their left eye is at +a, the viewer's right)
    if (look.patch && s > 0) continue;
    dab(k, S, s * ex, ey, w * 1.12, h, [250, 246, 240], { lift: 0.16, on: E, n: 12 });
    dab(k, S, s * (ex - 0.012), ey + 0.004, w * 0.66, h * 0.94, look.eyes || (old ? [58, 48, 50] : ink), { lift: 0.2, on: E, n: 10 });
    dab(k, S, s * (ex - 0.012) + 0.035, ey + h * 0.42, w * 0.2, h * 0.24, [255, 255, 255], { lift: 0.25, on: E, n: 6 });
    // the lid: thicker outward
    const lid = [];
    for (let i = 0; i <= 6; i++) {
      const u = i / 6;
      const t = lerp(Math.PI * 0.97, Math.PI * 0.02, u);
      lid.push([s * ex + Math.cos(t) * w * 1.22, ey + Math.sin(t) * h * 1.06 + (s > 0 ? u : 1 - u) * (fem ? 0.022 : fierce ? 0.03 : 0)]);
    }
    stroke(k, S, lid, fem ? 0.075 : 0.06, ink, { lift: 0.24, on: E, blunt: 0.45 });
    if (fem) stroke(k, S, [[s * (ex + w * 1.05), ey + h * 0.5], [s * (ex + w * 1.6), ey + h * 0.86]], 0.05, ink, { lift: 0.24, on: E, blunt: 0.6 });
    // the brow
    const by = ey + h + (fem ? 0.13 : fierce ? 0.085 : 0.115);
    const slope = fierce ? 0.1 : fem ? 0.0 : old ? -0.05 : 0.03;
    stroke(k, S, [0, 0.25, 0.5, 0.75, 1].map((u) => [s * (ex - w * 1.05 + u * w * 2.5), by + slope * (u - 0.35) + 0.045 * Math.sin(Math.PI * Math.min(1, u * 1.1))]), fem ? 0.042 : old ? 0.1 : fierce ? 0.1 : 0.072, P.brow, { lift: old ? 0.4 : 0.2, blunt: 0.35 });
  }
  if (look.patch) {
    dab(k, S, ex, ey, 0.21, 0.2, [30, 24, 30], { lift: 0.32 });
    stroke(k, S, [[ex + 0.1, ey - 0.05], [0.9, ey - 0.16], [1.5, ey - 0.3]], 0.05, [30, 24, 30], { lift: 0.3, blunt: 1 });
    stroke(k, S, [[ex - 0.1, ey + 0.12], [0, 0.42], [-0.5, 0.62]], 0.05, [30, 24, 30], { lift: 0.3, blunt: 1 });
  }
  if (!veiled) {
    // the nose: no more than its shadow, and a light on it
    dab(k, S, 0.015, -0.3, 0.05, 0.026, mix(skin, [160, 84, 70], 0.42), { lift: 0.1, n: 8 });
    dab(k, S, 0, -0.22, 0.032, 0.05, pale(skin, 0.55), { lift: 0.12, n: 8 });
    if (fem) dab(k, S, 0, -0.5, 0.085, 0.036, [200, 62, 60], { lift: 0.1, n: 10 });
    else if (look.beard !== true) stroke(k, S, fierce ? [[-0.13, -0.53], [0, -0.5], [0.13, -0.53]] : [[-0.12, -0.49], [0, -0.525], [0.12, -0.49]], 0.036, mix(skin, [120, 48, 44], 0.75), { lift: 0.1, blunt: 0.5 });
  }
  if (P.old && !fem && !look.beard) for (const s of [-1, 1]) stroke(k, S, [[s * 0.24, -0.3], [s * 0.34, -0.42], [s * 0.33, -0.56]], 0.026, mix(skin, [150, 84, 70], 0.5), { lift: 0.08 });
  if (look.mole) dab(k, S, ex + 0.17, ey - 0.16, 0.032, 0.034, [206, 36, 34], { lift: 0.16, n: 7 });
  if (look.mark) dab(k, S, 0, 0.36, 0.05, 0.085, look.mark, { lift: 0.12, pts: [[0.05, 0], [0, 0.1], [-0.05, 0], [0, -0.1]] });
  if (veiled) {
    const C = look.mask && look.mask !== true ? look.mask : look.wrapCol || [226, 218, 196];
    const es = [-0.14, -0.4, -0.72, -1.05, -1.3];
    k.loft(es.map((e, i) => ({ at: (a) => S(a, e - 0.05 * Math.cos(a * 2), i === 0 ? 0.3 : 0.55), col: (a) => mix(C, deep(C, 0.5), i % 2 ? 0.16 : 0), w: H })), { from: 1.75, to: -1.75, sides: 14, out: 1 });
  }
}

function beard({ k, F, P, look }, S) {
  const C = P.beard;
  const h = F.head;
  const long = look.beard === 'short' ? 0 : look.hair === 'topknot' || look.white || P.old ? 1 : 0.6;
  for (const s of [-1, 1]) {
    // the moustache, one side and the other
    const p = [[0.05, -0.4], [0.22, -0.43], [0.4, -0.56], [0.46, long ? -0.82 : -0.68]].map(([a, e], i) => ({ c: S(s * a, e, 0.25), r: [[0.34, 0.42, 0.34, 0.12][i] * h, 0.3], col: C, w: H }));
    k.rope(p, { x: [0, 1, 0], sides: 6, kind: KIND.HAIR });
  }
  if (!long) {
    k.loft([-0.62, -0.8, -1.02, -1.25].map((e, i) => ({ at: (a) => S(a, e - 0.12 * Math.cos(a * 1.4), i === 0 ? 0.1 : i === 3 ? 0.5 : 0.75), col: (a) => mix(C, deep(C, 0.4), Math.cos(a * 22) > 0 ? 0.2 : 0), w: H })), { from: 0.95, to: -0.95, sides: 12, kind: KIND.HAIR, out: 1 });
    return;
  }
  const q = S(0, -0.86, 0.1);
  const L = 5 + 7.5 * long;
  const pts = [[0, 0.8, 1.7, 0.7], [0, -0.2, 2.35, 1.15], [0.12, -0.42, 1.9, 1.05], [0.42, -0.35, 1.35, 0.8], [0.75, 0.1, 0.7, 0.5], [1, 0.5, 0.12, 0.12]].map(([t, z, rx, rz], i) => ({ c: [q[0], q[1] + 0.8 - t * L, q[2] - 0.4 + (z - 0.8) * 1], r: [rx * h, rz * h], col: i % 2 ? C : mix(C, deep(C, 0.4), 0.16), w: t < 0.3 ? H : between(B.HEAD, B.CHEST, 0.35 * t), soft: t * 0.5 }));
  k.rope(pts, { sides: 9, kind: KIND.HAIR, tipA: true });
}

// ── hair, and what is worn on it ──

/** The line where the hair begins: how high, all round (a: 0 at the brow … π at the nape). */
const LINE = {
  man: curve1([[0, 0.6], [0.32, 0.63], [0.7, 0.5], [1.02, 0.28], [1.2, -0.02], [1.34, -0.3], [1.5, -0.1], [1.72, -0.08], [2, -0.36], [2.5, -0.56], [3.1416, -0.62]]),
  lady: curve1([[0, 0.7], [0.3, 0.6], [0.62, 0.4], [0.9, 0.14], [1.1, -0.16], [1.3, -0.42], [1.6, -0.52], [2, -0.6], [2.6, -0.68], [3.1416, -0.7]]),
  child: curve1([[0, 0.42], [0.3, 0.4], [0.62, 0.36], [0.95, 0.2], [1.15, -0.08], [1.34, -0.34], [1.55, -0.16], [1.8, -0.2], [2.2, -0.45], [3.1416, -0.6]]),
};

/** The hair on the head itself: a shell of it, combed to the crown (or parted). */
function scalp({ k, F, P, look }, S, line, { thick = 0.85, part = false, up = true } = {}) {
  const C = P.hair;
  const n = 32;
  const rows = 8;
  const rings = [];
  for (let j = 0; j <= rows + 1; j++) {
    const t = Math.min(1, j / rows);
    rings.push({
      at: (a) => {
        const b = Math.abs(a > Math.PI ? a - TAU : a);
        const e0 = line(b);
        const e = lerp(Math.PI / 2, e0, t ** 0.9);
        // swells over the brow and the temples, comes in at its edge
        const full = thick * (0.75 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.08)) + (up ? 0.28 * Math.cos(a) * Math.sin(Math.PI * t) : 0));
        const comb = 0.13 * Math.cos(a * 16) * Math.sin(Math.PI * Math.min(1, t * 1.02));
        const cleft = part ? -0.5 * Math.exp(-((b / 0.1) ** 2)) * smooth(0.12, 0.4, t) : 0;
        return S(a, j > rows ? e0 - 0.03 : e, j > rows ? -0.25 : j === rows ? Math.max(0.35, full * 0.72) : full + comb + cleft);
      },
      col: (a) => mix(C, deep(C, 0.5), Math.cos(a * 16) < -0.2 ? 0.3 : 0),
      w: H,
    });
  }
  k.loft(rings, { sides: n, kind: KIND.HAIR });
}

const HAIR_ROPE = { kind: KIND.KNOT, sides: 7 };

/** A lock of hair through points [[x, y, z, r], …]: from the head down on to the breast. */
function lock(k, pts, C, loose = 0.8) {
  const n = pts.length - 1;
  k.rope(pts.map(([x, y, z, r], i) => ({ c: [x, y, z], r: [r, r * 0.72], col: i % 2 ? C : mix(C, deep(C, 0.5), 0.2), w: between(B.HEAD, B.CHEST, smooth(0.15, 0.75, i / n)), soft: loose * (i / n) })), HAIR_ROPE);
}

function mane({ k, F, P, look }) {
  const C = P.hair;
  const h = F.head;
  const y = F.neck;
  const end = look.child ? 26 : F.fem ? 13.5 : 18;
  const rows = [[y + 9.6 * h, -5.4 * h, 5.6, 1.6], [y + 5 * h, -6.1 * h, 5.8, 2], [y + 0.4, -5.9, 5.1, 1.9], [y - 5, -6, 4.8, 1.6], [lerp(y - 5, end, 0.4), -6.3, 4.4, 1.5], [lerp(y - 5, end, 0.75), -6.4, 3.5, 1.3], [end + 1.4, -6.4, 2.2, 1], [end, -6.4, 0.7, 0.5]];
  const n = rows.length - 1;
  const g = F.big ? 1.1 : F.fem ? 0.94 : 1;
  k.loft(
    [...rows.map(([yy, z, rx, rz], i) => ({
      at: (a) => {
        const strand = 1 + 0.06 * Math.cos(a * 9 + i * 0.4);
        return [Math.sin(a) * rx * g * strand, yy, z * (F.big && yy < y ? 1.12 : 1) + Math.cos(a) * rz * strand + (Math.sin(a) ** 2) * (yy > y ? 2.2 : 0.7)];
      },
      col: (a) => mix(C, deep(C, 0.5), Math.cos(a * 9 + 1) < -0.1 ? 0.3 : 0),
      w: yy > y + 3 ? H : between(B.HEAD, B.CHEST, smooth(y + 3, y - 5, yy)),
      soft: smooth(y - 2, end, yy) * 0.95,
    }))],
    { sides: 18, kind: KIND.HAIR },
  );
  void n;
}

/** Wound up on the crown: where, how large; tied, pinned, crowned. */
function bun({ k, F, P, look }, c, r, { tie = true } = {}) {
  const C = P.hair;
  k.ball(c, r, (a) => mix(C, deep(C, 0.5), Math.cos(a * 7) < 0 ? 0.24 : 0), H, { kind: KIND.KNOT, sides: 14, rows: 7 });
  const low = c[1] - r[1] * 0.82;
  const round = (y0, y1, rr, col, kind = 0) => k.loft([[y0, 0.86], [y0 + (y1 - y0) * 0.3, 1], [y0 + (y1 - y0) * 0.7, 1], [y1, 0.86]].map(([y, q]) => ({ at: (a) => [c[0] + Math.sin(a) * rr * q, y, c[2] + Math.cos(a) * rr * q], col, w: H })), { sides: 12, kind });
  if (look.crown) {
    // a small crown set round the knot, a pin through it
    const G = look.crown;
    const y = low + 0.1;
    k.loft([[y - 0.4, 1.12], [y + 0.5, 1.2], [y + 0.5, 1.2], [y + 0.9, 1.16], [y + 0.9, 1.16], [y + 2.6, 1.1]].map(([yy, q], j) => ({ at: (a) => [c[0] + Math.sin(a) * r[0] * q, yy + (j === 5 ? 1.9 * Math.max(0, Math.cos(a)) ** 4 - 0.5 * Math.max(0, -Math.cos(a)) : 0), c[2] + Math.cos(a) * r[2] * q], col: j === 2 || j === 3 ? deep(G, 0.4) : G, w: H })), { sides: 18, kind: KIND.METAL, shell: 0.25, inside: 2, lining: deep(G, 0.4) });
    k.rope([[-r[0] - 2.4], [r[0] + 2.6]].map(([x]) => ({ c: [c[0] + x, y + 1.7, c[2]], r: [0.34, 0.34], col: G, w: H })), { x: [0, 1, 0], sides: 6, kind: KIND.METAL });
    k.ball([c[0] + r[0] + 2.7, y + 1.7, c[2]], [0.55, 0.55, 0.55], pale(G, 0.4), H, { sides: 6, rows: 4, kind: KIND.METAL });
    k.ball([c[0], y + 1.7, c[2] + r[2] * 1.14], [0.6, 0.75, 0.35], [120, 196, 170], H, { sides: 7, rows: 4, kind: KIND.METAL, ink: false });
  } else if (tie) round(low - 0.5, low + 0.7, r[0] * 0.92, look.ribbon || (look.hair === 'topknot' ? [120, 82, 52] : P.trim));
  if (look.hair === 'topknot' && !look.crown) k.rope([-1, 1].map((s) => ({ c: [c[0] + s * (r[0] + 1.7), c[1] - 0.2 + s * 0.35, c[2] + 0.2], r: [0.3, 0.3], col: [130, 88, 56], w: H })), { x: [0, 1, 0], sides: 6 });
  if (look.ribbon) for (const [s, len] of [[-1, 11], [1, 9]]) ribbon(k, [[c[0] + s * 0.5, low, c[2] - r[2] * 0.8, 0.4], [c[0] + s * 1.5, low - 1, c[2] - r[2] - 2, 0.62], [c[0] + s * 2, low - 4.4, c[2] - r[2] - 3.4, 0.72], [c[0] + s * 2.3, low - len, c[2] - r[2] - 3.6, 0.6]], s < 0 ? look.ribbon : deep(look.ribbon, 0.2), (t) => between(B.HEAD, B.CHEST, 0.4 * t), { soft: [0.05, 1] });
}

function headwear(ctx, S) {
  const { k, F, P, look } = ctx;
  const h = F.head;
  const top = S.c[1] + 7 * h;
  const kind = look.hair;
  if (kind === 'bald') {
    if (!look.plain) for (const [a, e] of [[-0.35, 0.98], [0, 1], [0.35, 0.98], [-0.3, 1.2], [0.3, 1.2], [0, 1.24]]) dab(k, S, a, e, 0.05 / Math.cos(e), 0.045, mix(P.skin, [140, 84, 70], 0.5), { lift: 0.08, n: 7 });
    return;
  }
  if (kind === 'twin') {
    scalp(ctx, S, LINE.child, { thick: 0.95, up: false });
    for (const s of [-1, 1]) {
      k.ball([s * 4.5 * h, top - 0.6 * h, -0.4], [2.35 * h, 2.35 * h, 2.35 * h], (a) => mix(P.hair, deep(P.hair, 0.5), Math.cos(a * 6) < 0 ? 0.24 : 0), H, { kind: KIND.KNOT, sides: 12, rows: 7 });
      const T = look.ribbon || [204, 58, 48];
      k.loft([[-0.5, 1.45], [0.3, 1.6], [0.9, 1.4]].map(([d, r]) => ({ at: (a) => add([s * (3.3 + d * 0.55) * h, top - (2 - d * 0.75) * h, -0.3], [Math.sin(a) * r * 0.75, Math.sin(a) * r * -s * 0.6, Math.cos(a) * r]), col: T, w: H })), { sides: 10 });
      ribbon(k, [[s * 4 * h, top - 2.6 * h, 1.4, 0.4], [s * 5.6 * h, top - 4.6 * h, 1.6, 0.6], [s * 6 * h, top - 7.4 * h, 1.4, 0.6]], T, H, { soft: [0.1, 1], x: [0, 0, 1] });
    }
    return;
  }
  if (kind === 'long' || (F.fem && kind === 'bun')) {
    if (F.fem) {
      scalp(ctx, S, LINE.lady, { thick: 1.05, part: true, up: false });
      if (kind === 'long') mane(ctx);
      // before the ears, one lock each side
      for (const s of [-1, 1]) lock(k, [[s * 5.7 * h, S.c[1] + 2.4, 2.3 * h, 0.8], [s * 6.35 * h, S.c[1] - 2, 2.5 * h, 0.85], [s * 5.9, S.c[1] - 6.6, 2.9, 0.72], [s * 5.2, S.c[1] - 11, 3.7, 0.56], [s * 4.7, S.c[1] - 14.4, 4.1, 0.34], [s * 4.9, S.c[1] - 16.6, 4.3, 0.08]], P.hair);
      ladyKnot(ctx, S, top);
    } else {
      scalp(ctx, S, LINE.man, { thick: 0.95 });
      mane(ctx);
      for (const s of [-1, 1]) lock(k, [[s * 5.7 * h, S.c[1] + 1.6, 1.2 * h, 0.75], [s * 6.3 * h, S.c[1] - 2.8, 1.4 * h, 0.75], [s * 6.1, S.c[1] - 8, 2.2, 0.55], [s * 5.7, S.c[1] - 12.4, 3, 0.08]], P.hair);
      if (look.crown || look.ribbon || look.pin || look.knot) bun(ctx, [0, top + 1.7 * h, -1.2], [2.15 * h, 2 * h, 2.15 * h]);
    }
    return;
  }
  if (kind === 'bun' || kind === 'topknot') {
    scalp(ctx, S, kind === 'topknot' && !look.dark ? curve1([[0, 0.74], [0.35, 0.78], [0.72, 0.58], [1.02, 0.3], [1.2, 0], [1.34, -0.28], [1.5, -0.1], [1.72, -0.08], [2, -0.36], [2.5, -0.56], [3.1416, -0.62]]) : LINE.man);
    bun(ctx, [0, top + 1.9 * h, -1], [2.35 * h, 2.2 * h, 2.35 * h]);
    if (kind === 'bun' && !P.old) for (const s of [-1, 1]) lock(k, [[s * 4.7 * h, S.c[1] + 3.6, 3.8 * h, 0.34], [s * 5.95 * h, S.c[1] + 0.8, 3.3 * h, 0.4], [s * 6.2 * h, S.c[1] - 2, 3.2 * h, 0.28], [s * 6 * h, S.c[1] - 4.4, 3.5 * h, 0.06]], P.hair, 0.5);
    return;
  }
  // under a hat: what shows at the temples and the nape
  const low = curve1([[0, 0.5], [0.7, 0.42], [1.02, 0.2], [1.2, -0.08], [1.34, -0.32], [1.5, -0.12], [1.72, -0.1], [2, -0.38], [2.5, -0.58], [3.1416, -0.64]]);
  scalp(ctx, S, F.fem ? LINE.lady : low, { thick: 0.6, up: false, part: F.fem });
  if (F.fem) for (const s of [-1, 1]) lock(k, [[s * 5.5 * h, S.c[1] + 1, 2.6 * h, 0.95], [s * 6 * h, S.c[1] - 3, 2.9 * h, 0.9], [s * 5.4, S.c[1] - 8, 3.4, 0.65], [s * 4.6, S.c[1] - 12.5, 4.3, 0.14]], P.hair);
  if (kind === 'straw') straw(ctx, S, top);
  else if (kind === 'cap') cap(ctx, S, top);
  else wound(ctx, S, top, kind === 'turban');
}

function ladyKnot({ k, F, P, look }, S, top) {
  const h = F.head;
  const C = P.hair;
  const strands = (a) => mix(C, deep(C, 0.5), Math.cos(a * 7) < 0 ? 0.24 : 0);
  const opt = { kind: KIND.KNOT, sides: 12, rows: 7 };
  const gold = P.gold;
  if (look.knot === false && !look.pin && !look.crown) return;
  // a coil high on the head, and one leaning beside it
  if (look.pin || look.crown) {
    k.ball([-1.7 * h, top + 1.5 * h, -1.4], [2.5 * h, 1.9 * h, 2.1 * h], strands, H, opt);
    k.ball([2 * h, top + 1.2 * h, -1.6], [2.2 * h, 1.7 * h, 1.9 * h], strands, H, opt);
    // a pin of gold with a bead that hangs and swings
    const col = look.pinCol || [208, 66, 60];
    const y = top + 0.9 * h;
    k.rope([[-4.6, 0.8], [6, -0.3]].map(([x, d]) => ({ c: [x * h, y + d, 0.6 * h], r: [0.28, 0.28], col: gold, w: H })), { x: [0, 1, 0], sides: 6, kind: KIND.METAL });
    k.ball([6 * h, y - 0.2, 0.6 * h], [0.85, 0.85, 0.6], col, H, { sides: 8, rows: 5, kind: KIND.METAL });
    for (const [x, len] of [[5.6, 3.2], [6.4, 2.5]]) {
      k.rope([0, 1].map((t) => ({ c: [x * h, y - 0.9 - t * len, 0.7 * h], r: [0.12, 0.12], col: gold, w: H, soft: t * 0.6 })), { sides: 4, ink: false, kind: KIND.METAL });
      k.ball([x * h, y - 1.2 - len, 0.7 * h], [0.36, 0.42, 0.36], x > 6 ? col : gold, H, { sides: 6, rows: 4, ink: false, soft: 0.65, kind: KIND.METAL });
    }
    // a flower of small gold leaves above the brow
    for (let i = 0; i < 5; i++) k.ball(add([-2.6 * h, top + 0.4 * h, 3.4 * h], [Math.cos((i / 5) * TAU) * 0.72, Math.sin((i / 5) * TAU) * 0.72, 0]), [0.52, 0.52, 0.32], i % 2 ? gold : pale(gold, 0.4), H, { sides: 6, rows: 4, ink: false, kind: KIND.METAL });
    k.ball([-2.6 * h, top + 0.4 * h, 3.7 * h], [0.4, 0.4, 0.34], col, H, { sides: 6, rows: 4, ink: false, kind: KIND.METAL });
    if (look.crown) k.loft([[0, 1], [0.8, 1.03], [2.4, 0.9]].map(([d, q], j) => ({ at: (a) => [Math.sin(a) * 3.4 * h * q, top - 0.4 * h + d + (j === 2 ? 1.3 * Math.max(0, Math.cos(a)) ** 2 + 0.4 * Math.cos(a * 7) : 0), -0.6 + Math.cos(a) * 2.9 * h * q], col: look.crown, w: H })), { sides: 24, kind: KIND.METAL, shell: 0.25, lining: deep(look.crown, 0.4) });
  } else {
    k.ball([-1.2 * h, top + 1.7 * h, -1.2], [2.5 * h, 2.1 * h, 2.2 * h], strands, H, opt);
    const T = look.ribbon || P.trim;
    k.loft([[-0.5, 1.75], [0.1, 1.95], [0.7, 1.75]].map(([d, r]) => ({ at: (a) => [-1.1 * h + Math.sin(a) * r * h, top - 0.1 * h + d, -1.2 + Math.cos(a) * r * h], col: T, w: H })), { sides: 12 });
    for (const [s, len] of [[-1, 9], [1, 7.4]]) ribbon(k, [[-1.1 * h + s * 0.5, top, -3, 0.4], [-1.1 * h + s * 1.4, top - 0.8, -5.2, 0.6], [-1.1 * h + s * 1.9, top - 4.4, -7.4, 0.72], [-1.1 * h + s * 2.1, top - len, -7.8, 0.6]], s < 0 ? T : deep(T, 0.2), (t) => between(B.HEAD, B.CHEST, 0.4 * t), { soft: [0.05, 1] });
  }
}

/** A thing turned back on the head by some angle about a point: for hats, so that the face is not under them. */
const tipped = (c, ang) => (p) => {
  const [y, z] = [p[1] - c[1], p[2] - c[2]];
  const [s, co] = [Math.sin(ang), Math.cos(ang)];
  return [p[0], c[1] + y * co + z * s, c[2] + z * co - y * s];
};

function straw({ k, F }, S, top) {
  const h = F.head;
  const C = [212, 178, 110];
  const c = [0, top - 3.4 * h, -0.4];
  const T = tipped(c, 0.34);
  const rows = [[10.2, -0.9], [9.9, -0.4], [7.4, 1.4], [5, 3.6], [2.6, 5.9], [0.9, 7], [0, 7.2]];
  k.loft(rows.map(([r, y], j) => ({ at: (a) => T([c[0] + Math.sin(a) * r * h * (1 + (j < 2 ? 0.012 * Math.cos(a * 18) : 0)), c[1] + y * h, c[2] + Math.cos(a) * r * h]), col: (a) => mix(C, deep(C, 0.5), (Math.cos(a * 18) < -0.35 ? 0.26 : 0) + (j < 1 ? 0.3 : 0)), w: H })), { sides: 36, shell: 0.35, lining: deep(C, 0.4) });
  for (const r of [7.6, 4.9]) k.loft([-0.18, 0.18].map((d) => ({ at: (a) => { const q = r + d; const y = curve1([[0, 7.2], [0.9, 7], [2.6, 5.9], [5, 3.6], [7.4, 1.4], [9.9, -0.4]])(q) + 0.08; return T([Math.sin(a) * q * h, c[1] + y * h, c[2] + Math.cos(a) * q * h]); }, col: deep(C, 0.42), w: H })), { sides: 30, ink: false, out: -1 });
}

function cap({ k, F, P, look }, S, top) {
  const h = F.head;
  const C = look.capCol || [48, 45, 56];
  const c = [0, S.c[1] + 2.6 * h, 0];
  const T = tipped(c, 0.16);
  const rows = [[0, 6.95, 6.85, 0], [0.5, 7.2, 7.1, 0], [3, 7, 6.9, -0.1], [4.2, 6.2, 6, -0.4], [4.4, 5.7, 5, -1.3], [7, 5.5, 4.2, -1.9], [8.8, 5.1, 3.5, -2.2], [9.3, 4.2, 2.6, -2.3], [9.4, 0, 0, -2.3]];
  k.loft(rows.map(([y, rx, rz, cz], j) => ({ at: (a) => { const [s, co] = [Math.sin(a), Math.cos(a)]; const q = j > 3 ? 0.78 : 1; return T([Math.sign(s) * Math.abs(s) ** q * rx * h, c[1] + y * h, cz + Math.sign(co) * Math.abs(co) ** q * rz * h]); }, col: j < 2 ? pale(C, 0.16) : j > 6 ? pale(C, 0.08) : C, w: H })), { sides: 20 });
  if (look.jadeCap) k.ball(T([0, c[1] + 1.9 * h, 7.3 * h]), [0.95, 0.95, 0.4], [150, 200, 170], H, { sides: 8, rows: 5, kind: KIND.METAL });
  for (const s of [-1, 1]) ribbon(k, [[s * 1.6, c[1] + 3.4 * h, -6.6 * h, 0.7], [s * 2.4, c[1] + 1.4, -8 * h, 0.95], [s * 2.8, c[1] - 4, -8.4 * h, 1], [s * 3, c[1] - 9.4, -8.2 * h, 0.85]], deep(C, s < 0 ? 0.1 : 0.3), (t) => between(B.HEAD, B.CHEST, 0.4 * t), { soft: [0, 1] });
  void P;
}

/** Cloth wound about the head: 南嶺's band of it, 西漠's great turban. */
function wound({ k, F, look }, S, top, great) {
  const C = look.wrapCol || (great ? [230, 222, 200] : [50, 58, 92]);
  const fat = great ? 2.5 : 1.5;
  const lo = great ? 0.36 : 0.4;
  const rows = [];
  for (let j = 0; j <= 8; j++) {
    const t = j / 8;
    const e = lerp(lo, great ? 1.36 : 1.3, t);
    rows.push({
      at: (a) => {
        const turn = Math.cos(a * 2 + t * 9 + 0.6);
        return S(a, e - 0.12 * Math.cos(a) * (1 - t), (0.4 + fat * Math.sin(Math.PI * clamp(0.12 + t * 0.8))) * (1 + 0.09 * turn) + (great ? 0.7 * t : 0));
      },
      col: (a) => mix(C, deep(C, 0.5), Math.cos(a * 2 + t * 9 + 0.6) < -0.35 ? 0.34 : Math.cos(a * 2 + t * 9 + 0.6) > 0.8 ? -0.1 : 0.04),
      w: H,
    });
  }
  rows.push({ at: () => S(0, Math.PI / 2, great ? 1.5 : 0.7), col: deep(C, 0.3), w: H });
  k.loft(rows, { sides: 26 });
  const b = S(2.5, 0.35, 1.6);
  ribbon(k, [[b[0], b[1], b[2], 0.9], [b[0] + 0.8, b[1] - 3, b[2] - 1.6, 1.2], [b[0] + 1, b[1] - 8, b[2] - 1.2, 1.3], [b[0] + 0.6, b[1] - 12, b[2] - 0.6, 1.1]], deep(C, 0.16), (t) => between(B.HEAD, B.CHEST, 0.5 * t), { soft: [0, 1] });
  if (look.silver) {
    const G = [232, 236, 244];
    for (let i = 0; i < 9; i++) {
      const a = -0.95 + (1.9 * i) / 8;
      const p = S(a, lo - 0.02 - 0.1 * Math.cos(a), 1.1);
      k.ball(p, [0.62, 0.62, 0.36], G, H, { sides: 6, rows: 4, kind: KIND.METAL, ink: false });
      k.ball(add(p, [0, -1.1, 0.12]), [0.26, 0.55, 0.22], G, H, { sides: 5, rows: 3, kind: KIND.METAL, ink: false, soft: 0.15 });
    }
    for (const s of [-1, 1]) k.ball(add(S(s * 1.62, -0.35, 0.5), [s * 0.2, 0, 0.4]), [0.4, 0.95, 0.4], G, H, { sides: 6, rows: 4, kind: KIND.METAL, soft: 0.2 });
    // the ring at the neck
    const n = 18;
    const rings = Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * TAU;
      const c = [Math.sin(a) * 4.1, 33.4 - 1.7 * Math.max(0, Math.cos(a)), -0.2 + Math.cos(a) * 3.9];
      const r = 0.42 + 0.36 * Math.max(0, Math.cos(a));
      return { at: (u) => add(add(c, norm([c[0], 0, c[2]]), Math.cos(u) * r), [0, 1, 0], Math.sin(u) * r), col: G, w: only(B.CHEST) };
    });
    k.loft(rings, { sides: 6, kind: KIND.METAL });
  }
}

// ── what is carried on the back ──

function onTheBack({ k, F, P, look, o }) {
  const on = only(B.CHEST);
  const back = -5.4 - (look.hair === 'long' ? 1.6 : 0) - (P.coat ? 1 : 0);
  const along = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  if (look.sword) {
    // a sword slung across, its hilt over the right shoulder
    const [tip, hilt] = [[5.2, 15.4, back - 0.2], [-5, 36.8, back + 0.6]];
    const G = P.gold;
    const C = look.scabbard || [78, 56, 52];
    const x = norm(cross(sub(hilt, tip), [0, 0, 1]));
    const bit = (t0, t1, w, th, col, kind = 0) => k.rope([t0, t1].map((t) => ({ c: along(tip, hilt, t), r: [w, th], col, w: on })), { x, sides: 8, square: 0.35, kind });
    bit(0.03, 0.9, 0.86, 0.5, C);
    bit(0, 0.07, 0.98, 0.62, G, KIND.METAL);
    bit(0.52, 0.56, 0.98, 0.62, G, KIND.METAL);
    bit(0.86, 0.91, 1, 0.64, G, KIND.METAL);
    if (!o.drawn) {
      bit(0.92, 0.955, 1.9, 0.6, G, KIND.METAL);
      bit(0.955, 1.13, 0.52, 0.46, [104, 66, 50]);
      const e = along(tip, hilt, 1.15);
      k.ball(e, [0.78, 0.78, 0.6], G, on, { sides: 8, rows: 5, kind: KIND.METAL });
      const T = look.ribbon || [184, 58, 50];
      ribbon(k, [[e[0], e[1], e[2] - 0.3, 0.2], [e[0] - 1, e[1] - 1.2, e[2] - 1, 0.4], [e[0] - 1.2, e[1] - 4.4, e[2] - 1, 0.55]], T, on, { soft: [0.2, 1] });
    }
  }
  if (look.bow) {
    if (!o.drawn) {
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const u = (i / 10) * 2 - 1;
        // across the back, its belly out to the left
        const [px, py] = [u * 6.2, 25.6 - u * 13];
        const out = 4.2 * (1 - u * u) - 1.1 * Math.abs(u) ** 5;
        pts.push({ c: [px + out * 0.9, py + out * 0.42, back - 0.6], r: [0.62 - 0.28 * Math.abs(u), 0.5 - 0.2 * Math.abs(u)], col: i === 5 ? [70, 48, 40] : [164, 110, 64], w: on });
      }
      k.rope(pts, { x: [0.4, 0.9, 0], sides: 6 });
      k.rope([pts[0], pts[10]].map((p) => ({ c: p.c, r: [0.13, 0.13], col: [236, 230, 214], w: on })), { sides: 4, ink: false });
    }
    k.rope([[-1.2, 16.6, 1.25], [-3.6, 30.6, 1.5]].map(([x, y, r]) => ({ c: [x, y, back - 0.4], r: [r, r * 0.8], col: [122, 82, 52], w: on })), { sides: 9 });
    for (let i = 0; i < 4; i++) {
      const [x, z] = [-3.8 + (i % 2) * 0.9 - 0.2, back - 0.8 + (i > 1 ? 0.7 : 0)];
      k.rope([[30, 0], [34.6 + (i % 3) * 0.5, -0.8]].map(([y, d]) => ({ c: [x + d, y, z], r: [0.16, 0.16], col: [200, 178, 136], w: on })), { sides: 4, ink: false });
      k.ball([x - 0.85, 34.6 + (i % 3) * 0.5, z], [0.42, 1.05, 0.42], i % 2 ? [240, 236, 226] : [184, 64, 52], on, { sides: 6, rows: 4 });
    }
  }
  if (look.pack) {
    const C = cloth(look.pack);
    k.loft([[17.6, 3.4, 2.2], [18.4, 5.4, 3.3], [24, 6.3, 3.9], [30, 5.9, 3.6], [33, 4.4, 2.8], [33.8, 1, 0.8]].map(([y, rx, rz], j) => ({ at: (a) => { const [s, c] = [Math.sin(a), Math.cos(a)]; return [Math.sign(s) * Math.abs(s) ** 0.7 * rx, y, back - 2.6 + Math.sign(c) * Math.abs(c) ** 0.7 * rz]; }, col: j % 2 ? C : deep(C, 0.14), w: on })), { sides: 16 });
    for (const y of [22, 28.6]) k.loft([y - 0.4, y + 0.4].map((yy) => ({ at: (a) => { const [s, c] = [Math.sin(a), Math.cos(a)]; return [Math.sign(s) * Math.abs(s) ** 0.7 * 6.5, yy, back - 2.6 + Math.sign(c) * Math.abs(c) ** 0.7 * 4.1]; }, col: deep(C, 0.5), w: on })), { sides: 16, ink: false });
    k.rope([-7, 7].map((x) => ({ c: [x, 35, back - 2.8], r: [1.5, 1.5], col: [198, 176, 130], w: on })), { x: [0, 1, 0], sides: 9 });
  }
}

function inHand({ k, F, look, o }) {
  if (look.tail) putTail(k, B.TAIL);
  if (look.snake) putSnake(k, F, B.CHEST, B.ARM_R);
  if (look.basket && !o.arm) putBasket(k, F, B.ARM_L, F.sx + 1.6, F.sy - F.upper + 0.6);
  // (what is held is made about the hand itself)
  const [warp] = [k.warp];
  k.warp = null;
  if (o.arm && armOf(o.arm).kind !== 'fists') {
    const bow = armOf(o.arm).kind === 'bow';
    const r = F.rest[B.HAND_R];
    putWeapon(k, o.arm, bow ? B.TOOL_L : B.TOOL_R, { blade: o.blade, nock: o.nock ? { bone: B.HAND_R, at: [r[0], r[1] - 1.5, r[2] + 0.6] } : null });
  } else if (o.tool) putTool(k, o.tool, B.TOOL_R, look);
  if (o.toolL) putTool(k, o.toolL, B.TOOL_L, look);
  if (o.ride) putRide(k, o.ride, B.SPARE);
  k.warp = warp;
}
void dot;
void curve;
