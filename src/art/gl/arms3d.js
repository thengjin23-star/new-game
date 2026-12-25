// (3.1) What people hold, shaped: every blade its own steel (the same table as the painted ones: art/arms.js), and the
// things of every day — a stick, a lamp, a fan, a basket, a rod. Each is made about its grip, at (0, 0, 0): +y the way it
// points, +z its edge (down and forward, as it is held), and hangs on the bone of whichever hand has it.

import { KIND, TAU, lerp, mix, add, norm, cross, sub } from './clay.js';
import { armOf } from '../arms.js';

const only = (b) => [[b, 1]];
const deep = (c, k = 0.36) => mix(c, [34, 30, 54], k);
const GOLD = [224, 182, 92];
const WOOD = [132, 92, 58];
const BIG = 1.24; // how much larger than painted

/** A rod from a to b, r thick (r1 at its end). */
function rod(k, a, b, r, col, w, o = {}) {
  k.rope([{ c: a, r: [r, r], col, w }, { c: b, r: [o.r1 ?? r, o.r1 ?? r], col: o.col1 || col, w: o.w1 || w }], { sides: 6, ...o });
}
/** A tassel of thread, hung from a point. */
function tassel(k, c, col, w, long = 5) {
  k.rope([[0, 0.2], [-1.2, 0.34], [-long * 0.5, 0.42], [-long, 0.5]].map(([d, r], i) => ({ c: [c[0], c[1] + d * 0.4, c[2] - 0.4 + d * 0.8], r: [r, r], col: i ? col : GOLD, w, soft: i * 0.32 })), { sides: 5 });
}
/** A blade of four flat faces: rows of [y, half as wide, half as thick, z], bright along its edges. */
function blade(k, rows, A, w, { back = false, glow = null } = {}) {
  const edge = A.edge || [240, 246, 250];
  k.loft(
    rows.map(([y, h, t, z = 0]) => ({
      at: (a, j) => {
        const i = Math.round(a);
        void j;
        // the edge, one side, the back of it, the other side
        return i === 0 ? [0, y, z + h] : i === 1 ? [t, y, z + (back ? -h * 0.35 : 0)] : i === 2 ? [back ? t * 0.7 : 0, y, z - h] : i === 3 && back ? [-t * 0.7, y, z - h] : [-t, y, z + (back ? -h * 0.35 : 0)];
      },
      col: (a) => (Math.round(a) === 0 || (!back && Math.round(a) === 2) ? edge : A.steel),
      w,
    })),
    { angles: back ? [0, 1, 2, 3, 4] : [0, 1, 2, 3], shut: true, kind: KIND.METAL, facet: true },
  );
  if (glow) {
    // a light of its own along the edge
    const c = deep(glow, 0.42);
    for (const s of back ? [1] : [1, -1]) k.rope(rows.map(([y, h, , z = 0]) => ({ c: [0, y, z + s * (h + 0.1)], r: [0.12, 0.2], col: c, w })), { sides: 4, kind: KIND.GLOW, ink: false });
  }
}

/** The weapon of an id, in the hand (bone w). o.nock: the string drawn to the other hand (its bone, and where that rests). */
export function putWeapon(k, id, bone, o = {}) {
  const A = armOf(id);
  const w = only(bone);
  const L = (o.blade || A.len || 0) * BIG;
  const grip = A.grip || [80, 56, 48];
  const guard = A.guard || [120, 104, 80];
  const hilt = (long, r = 0.62) => {
    rod(k, [0, -long, 0], [0, 1.5, 0], r, grip, w, { sides: 7 });
    for (let y = -long + 0.7; y < 1.1; y += 1.1) k.rope([{ c: [0, y, 0], r: [r + 0.12, r + 0.12], col: deep(grip, 0.4), w }, { c: [0, y + 0.35, 0], r: [r + 0.12, r + 0.12], col: deep(grip, 0.4), w }], { sides: 7, ink: false });
  };
  switch (A.kind) {
    case 'jian':
    case 'broken': {
      const h = A.kind === 'broken' ? 1.55 : L > 32 ? 1.35 : 1.18;
      hilt(3.6);
      k.ball([0, -4.1, 0], [0.75, 0.7, 0.95], guard, w, { sides: 8, rows: 5, kind: KIND.METAL });
      // the guard: its two ends turned down over the hand
      k.rope([-1, -0.5, 0, 0.5, 1].map((u) => ({ c: [0, 1.9 - 0.7 * u * u, u * 2.7], r: [0.75 - 0.3 * Math.abs(u), 0.62 - 0.1 * Math.abs(u)], col: guard, w })), { x: [1, 0, 0], sides: 7, kind: KIND.METAL });
      if (A.kind === 'broken') {
        blade(k, [[2, h, 0.5], [L * 0.6, h * 1.02, 0.48], [L * 0.86, h, 0.46]], A, w, { glow: A.shine });
        // where it broke off
        blade(k, [[L * 0.86, h, 0.46], [L * 0.97, h * 0.55, 0.4, h * 0.45], [L * 1.08, 0.12, 0.1, h * 0.9]], A, w);
      } else blade(k, [[2, h, 0.46], [L * 0.55, h * 0.96, 0.42], [L * 0.86, h * 0.84, 0.36], [L, 0.06, 0.06]], A, w, { glow: A.shine });
      if (A.tassel) tassel(k, [0, -4.8, 0], A.tassel, w);
      break;
    }
    case 'dao': {
      hilt(3.8);
      k.loft([-0.5, 0.5].map((d) => ({ at: (a) => [Math.sin(a) * 1.7, 1.8 + d, Math.cos(a) * 1.9], col: guard, w })), { sides: 10, kind: KIND.METAL });
      k.loft([[1.2, 0], [1.2, 2]].map(([y, r]) => ({ at: (a) => [(Math.sin(a) * r) / 1.1, y, (Math.cos(a) * r) / 1.05], col: guard, w })), { sides: 10, kind: KIND.METAL, ink: false });
      k.loft([[2.4, 2], [2.4, 0]].map(([y, r]) => ({ at: (a) => [(Math.sin(a) * r) / 1.1, y, (Math.cos(a) * r) / 1.05], col: guard, w })), { sides: 10, kind: KIND.METAL, ink: false });
      const bend = (u) => -3.4 * u * u;
      blade(k, [0, 0.25, 0.5, 0.72, 0.88, 1].map((u, i) => [2 + (L - 2) * u, [1.1, 1.2, 1.4, 1.6, 1.3, 0.08][i], [0.42, 0.42, 0.42, 0.4, 0.3, 0.05][i], bend(u) - (i === 5 ? 1 : 0)]), A, w, { back: true, glow: A.shine });
      if (A.tassel) tassel(k, [0, -4.4, 0], A.tassel, w, 4);
      break;
    }
    case 'chopper':
      // a wood-cutter's: broad, blunt, hooked at the end
      rod(k, [0, -4.4, 0], [0, 2.4, 0], 0.78, grip, w, { sides: 7 });
      blade(k, [[1.8, 1, 0.45, 0], [3.6, 1.7, 0.45, 0.7], [L * 0.8, 1.95, 0.42, 0.9], [L * 0.97, 1.9, 0.4, 1.5], [L * 1.04, 0.9, 0.2, 2.7]], A, w, { back: true });
      break;
    case 'heavy':
      hilt(7.4, 0.85);
      k.ball([0, -8, 0], [1.3, 1, 1.5], guard, w, { sides: 8, rows: 5, kind: KIND.METAL });
      k.rope([-1, 0, 1].map((u) => ({ c: [0, 1.9, u * 3.4], r: [1.1, 0.9], col: guard, w })), { x: [1, 0, 0], sides: 6, square: 0.4, kind: KIND.METAL });
      blade(k, [[2.4, 2.4, 0.9], [L * 0.5, 2.7, 0.9], [L * 0.86, 2.9, 0.85], [L * 1.02, 0.7, 0.3, 1.4]], A, w, { glow: A.shine });
      break;
    case 'trident': {
      rod(k, [0, -17, 0], [0, L * 0.5, 0], 0.62, grip, w, { sides: 7, r1: 0.56 });
      const y = L * 0.5;
      rod(k, [0, y - 1, 0], [0, y + 2, 0], 0.95, A.steel, w, { sides: 7, kind: KIND.METAL });
      for (const u of [-1, 0, 1]) {
        const pts = u ? [[0, y + 1.4], [u * 2.2, y + 1.8], [u * 3.1, y + 4], [u * 3, y + 8]] : [[0, y + 1.4], [0, y + 5], [0, y + 8], [0, y + 11]];
        k.rope(pts.map(([x, yy], i) => ({ c: [x, yy, 0], r: [[0.5, 0.5, 0.62, 0.05][i], [0.5, 0.5, 0.42, 0.05][i]], col: i > 1 ? A.edge : A.steel, w })), { x: [1, 0, 0], sides: 6, kind: KIND.METAL });
      }
      break;
    }
    case 'bow': {
      // (held by the middle, +z toward what is aimed at)
      const pts = Array.from({ length: 11 }, (_, i) => {
        const u = i / 5 - 1;
        return { c: [0, u * 13, -4.6 * Math.abs(u) ** 1.7 + (Math.abs(u) > 0.9 ? 1 : 0)], r: [0.66 - 0.3 * Math.abs(u), 0.6 - 0.24 * Math.abs(u)], col: i === 5 ? [70, 48, 40] : [164, 110, 64], w };
      });
      k.rope(pts, { x: [1, 0, 0], sides: 6 });
      const S = { sides: 4, ink: false };
      const tie = (p) => ({ at: (a) => [p[0] + Math.sin(a) * 0.17, p[1], p[2] + Math.cos(a) * 0.17], col: [244, 240, 226], w });
      const [t0, t1] = [pts[0].c, pts[10].c];
      if (o.nock) {
        const m = { at: (a) => [o.nock.at[0] + Math.sin(a) * 0.17, o.nock.at[1], o.nock.at[2] + Math.cos(a) * 0.17], col: [244, 240, 226], w: only(o.nock.bone) };
        k.loft([tie(t0), m, tie(t1)], S);
        // the arrow, from the string past the bow
        const N = (r, c) => ({ at: (a) => [o.nock.at[0] + Math.sin(a) * r, o.nock.at[1] + Math.cos(a) * r, o.nock.at[2]], col: c, w: only(o.nock.bone) });
        const T = (z, r, c) => ({ at: (a) => [Math.sin(a) * r, 0.7 + Math.cos(a) * r, z], col: c, w });
        const shaft = [206, 184, 142];
        k.loft([N(0.2, shaft), T(2.4, 0.2, shaft), T(2.4, 0.55, [190, 198, 206]), T(5, 0.04, [236, 242, 246])], { sides: 5, out: 1 });
      } else k.loft([tie(t0), tie(t1)], S);
      break;
    }
    default:
      break;
  }
}

/** A thing in the hand: cane, lamp, fan, whisk, cup, gourd, rod, broom, lantern, clapper, torch. */
export function putTool(k, name, bone, look = {}) {
  const w = only(bone);
  switch (name) {
    case 'cane':
      // (held near its head; the foot of it on the ground)
      k.rope([[5.4, 0.72, 0.6], [2, 0.6, 0.1], [-4, 0.56, -0.2], [-12, 0.52, 0.2], [-21, 0.42, 0]].map(([y, r, x]) => ({ c: [x, y, 0], r: [r, r], col: y < -10 ? deep(WOOD, 0.24) : WOOD, w })), { sides: 7 });
      k.ball([0.8, 5.9, 0], [1.3, 1, 1.05], [156, 112, 72], w, { sides: 8, rows: 5 });
      break;
    case 'lamp':
      hung(k, w, [0, -0.6, 0], [0, -1, 0], 1);
      break;
    case 'lantern': {
      // on a stick held forward and up (0, .5, .87): it hangs from the end of it
      rod(k, [0, -5, 0], [0, 13, 0], 0.5, WOOD, w, { r1: 0.36 });
      hung(k, w, [0, 12.6, 0], [0, -0.5, 0.87], 1);
      break;
    }
    case 'fan': {
      const paper = Array.isArray(look.fan) ? look.fan : [246, 238, 218];
      const [N, R] = [10, 8.4];
      const ang = (i) => -0.95 + (1.9 * i) / N;
      const rows = [1.6, 3.4, 3.4, R].map((r, j) => ({ at: (i) => [Math.sin(ang(i)) * r, Math.cos(ang(i)) * r + 0.4, (Math.round(i) % 2 ? 0.28 : -0.28) * (r / R)], col: j < 2 ? [150, 110, 72] : (i) => mix(paper, deep(paper, 0.3), Math.round(i) % 2 ? 0.25 : 0), w }));
      k.loft(rows, { angles: Array.from({ length: N + 1 }, (_, i) => i), shut: false, shell: 0.14, lining: (a, p) => (Math.hypot(p[0], p[1]) < 3.6 ? [140, 100, 66] : deep(paper, 0.08)), out: 1 });
      for (const i of [0, N]) rod(k, [0, -0.8, 0], [Math.sin(ang(i)) * (R + 0.2), Math.cos(ang(i)) * (R + 0.2) + 0.4, 0], 0.3, [112, 76, 52], w, { ink: false });
      break;
    }
    case 'whisk': {
      const H = Array.isArray(look.whisk) ? look.whisk : [240, 238, 230];
      rod(k, [0, -5.6, 0], [0, 6, 0], 0.46, [112, 74, 52], w);
      k.ball([0, 6.2, 0], [0.8, 0.7, 0.8], GOLD, w, { sides: 7, rows: 4, kind: KIND.METAL });
      // the hair of it, over the arm and down: a few long locks (the handle lies (.86, .5): down is (0, -.5, .86) of that)
      const D = norm([0, -0.5, 0.86]);
      for (const [dx, r, long] of [[-0.7, 0.62, 11], [0.6, 0.66, 12.6], [0, 0.72, 13.6]]) {
        k.rope([0, 0.12, 0.3, 0.6, 0.86, 1].map((u, i) => {
          const c = add([dx * Math.min(1, u * 3), 6.6 + Math.sin(Math.min(1, u * 2.4) * Math.PI) * 1.2, 0], D, Math.max(0, u - 0.05) * long);
          return { c, r: [r * [0.5, 0.9, 1, 1.05, 0.8, 0.1][i], r * [0.5, 0.9, 1, 1.05, 0.8, 0.1][i]], col: deep(H, 0.05 + 0.1 * (i % 2)), w, soft: Math.min(1, u * 0.8) };
        }), { x: [1, 0, 0], sides: 6 });
      }
      break;
    }
    case 'cup':
      k.loft([[-1.1, 0.7], [-1.1, 0.9], [0.4, 1.7], [1.5, 1.95]].map(([y, r]) => ({ at: (a) => [Math.sin(a) * r, y, 1.4 + Math.cos(a) * r], col: [232, 228, 214], w })), { sides: 10, shell: 0.25, lining: [150, 84, 56] });
      break;
    case 'gourd':
      k.ball([0, -4.2, 0.6], [2.7, 2.5, 2.7], [206, 156, 74], w, { sides: 10, rows: 6 });
      k.ball([0, -0.9, 0.6], [1.7, 1.6, 1.7], [214, 166, 84], w, { sides: 9, rows: 5 });
      k.rope([-2.6, -2].map((y) => ({ c: [0, y, 0.6], r: [1.5, 1.5], col: [184, 58, 46], w })), { sides: 8 });
      rod(k, [0, 0.4, 0.6], [0, 1.6, 0.6], 0.5, [112, 74, 52], w);
      break;
    case 'rod': {
      // for fishing: held (0, .5, .87); the line falls straight from its tip
      const [Y, F] = [[0, 1, 0], [0, -0.5, 0.87]];
      void Y;
      k.rope([[-4, 0.6], [6, 0.5], [18, 0.36], [30, 0.2]].map(([y, r]) => ({ c: [0, y, y > 0 ? (y * y) / 420 : 0], r: [r, r], col: [160, 128, 78], w })), { sides: 6 });
      const tip = [0, 30, 900 / 420];
      const end = add(tip, F, 23);
      k.rope([tip, end].map((c) => ({ c, r: [0.1, 0.1], col: [236, 236, 230], w })), { x: [1, 0, 0], sides: 3, ink: false });
      k.ball(end, [0.8, 0.8, 0.8], [204, 58, 48], w, { sides: 7, rows: 5 });
      break;
    }
    case 'broom': {
      rod(k, [0, 8, 0], [0, -15, 0], 0.55, WOOD, w);
      const S = [198, 166, 102];
      k.loft([[-13, 0.8, 0.8], [-15, 1.3, 1.1], [-15.6, 1.4, 1.1], [-19, 3, 1.5], [-22.6, 4.1, 1.7]].map(([y, rx, rz], j) => ({ at: (a) => [Math.sin(a) * rx, y - (j === 4 ? 0.7 * Math.cos(a * 7) : 0), Math.cos(a) * rz], col: j === 2 ? [150, 60, 44] : (a) => mix(S, deep(S, 0.5), Math.cos(a * 9) > 0.3 ? 0.35 : 0), w })), { sides: 18, shell: 0.3 });
      break;
    }
    case 'clapper':
      k.rope([-3.4, 3.4].map((y) => ({ c: [0, y, 1.4], r: [1.5, 1.2], col: [190, 150, 84], w })), { sides: 9 });
      k.rope([-1.6, 1.6].map((y) => ({ c: [0, y, 2.5], r: [0.35, 0.3], col: [70, 48, 40], w })), { sides: 5, ink: false });
      break;
    case 'book':
      k.rope([-2.6, 2.6].map((y) => ({ c: [0, y, 1.6], r: [2.1, 0.6], col: [70, 86, 120], w })), { x: [1, 0, 0], sides: 8, square: 0.75 });
      break;
    default:
      break;
  }
}

/** A paper lantern hung from a point, the way down given. */
function hung(k, w, from, down, size) {
  const at = (d) => add(from, down, d * size);
  const X = [1, 0, 0];
  const Z = norm(cross(X, down));
  k.rope([at(0), at(2.6)].map((c) => ({ c, r: [0.14, 0.14], col: [60, 44, 40], w })), { x: X, sides: 4, ink: false });
  const rows = [[2.6, 1.5], [3.2, 1.7], [3.2, 1.7], [4, 2.7], [6.4, 3.3], [8.8, 2.7], [9.6, 1.7], [9.6, 1.7], [10.3, 1.5]];
  k.loft(rows.map(([d, r], j) => ({ at: (a) => add(add(at(d), X, Math.sin(a) * r * size * (j > 2 && j < 6 ? 1 + 0.02 * Math.cos(a * 8) : 1)), Z, Math.cos(a) * r * size), col: j < 2 || j > 6 ? [150, 58, 40] : j === 4 ? [255, 196, 104] : [236, 150, 70], kind: j < 2 || j > 6 ? 0 : KIND.GLOW, w })), { sides: 10 });
  k.rope([at(10.3), at(13.2)].map((c, i) => ({ c, r: [0.3 + i * 0.25, 0.3 + i * 0.25], col: [196, 52, 42], w, soft: i * 0.6 })), { x: X, sides: 5, ink: false });
}

/** What bears them: a sword that flies, a shuttle of green wood, the mat under one who sits. On the bone at their feet, +z ahead. */
export function putRide(k, by, bone) {
  const w = only(bone);
  if (by === 'mat') {
    const S = [206, 178, 118];
    k.loft([[0.1, 11.5], [0.7, 12.4], [1.7, 12.2], [2, 10.4], [2.1, 6], [2.1, 0]].map(([y, r]) => ({ at: (a) => [Math.sin(a) * r, y, Math.cos(a) * r], col: (a, p) => mix(S, deep(S, 0.5), 0.36 * (Math.sin(Math.hypot(p[0], p[2]) * 3.4) > 0.2 ? 1 : 0)), w })), { sides: 24 });
    return;
  }
  if (by === 'sword') {
    const [steel, edge, gold] = [[186, 206, 222], [246, 252, 255], [206, 164, 84]];
    const y = -1.3;
    const rows = [[-15, 3.2, 0.9], [0, 3.1, 0.9], [22, 2.7, 0.8], [31, 0.1, 0.1]];
    k.loft(rows.map(([z, h, t]) => ({ at: (a) => { const i = Math.round(a); return i === 0 ? [h, y, z] : i === 1 ? [0, y + t, z] : i === 2 ? [-h, y, z] : [0, y - t, z]; }, col: (a) => (Math.round(a) % 2 ? steel : edge), w })), { angles: [0, 1, 2, 3], shut: true, kind: KIND.METAL, facet: true });
    for (const s of [1, -1]) k.rope(rows.map(([z, h]) => ({ c: [s * (h + 0.2), y, z], r: [0.2, 0.2], col: [96, 150, 178], w })), { sides: 4, kind: KIND.GLOW, ink: false });
    k.rope([-1, -0.5, 0, 0.5, 1].map((u) => ({ c: [u * 6, y, -15.6 - 1.4 * u * u], r: [1.1, 1.3], col: gold, w })), { x: [0, 0, 1], sides: 7, kind: KIND.METAL });
    rod(k, [0, y, -16], [0, y, -26], 1.05, [72, 50, 46], w, { x: [1, 0, 0], sides: 8 });
    k.ball([0, y, -27], [1.6, 1.3, 1.3], gold, w, { sides: 8, rows: 5, kind: KIND.METAL });
    return;
  }
  if (by === 'boat') {
    const C = [96, 144, 108];
    const hull = [[-27, 0.4, 3.2], [-23, 3.2, 1.4], [-14, 6.4, 0], [0, 7.8, -0.6], [14, 6.6, 0], [23, 3.4, 1.6], [28, 0.3, 3.8]];
    // the leaf of it, hollowed; its rib down the middle
    k.loft(hull.map(([z, h, y]) => ({ at: (u) => [u * h, y - 2.6 * (1 - u * u) * Math.min(1, h / 5), z], col: (u) => mix(C, deep(C, 0.5), Math.abs(u) > 0.9 ? 0.5 : 0.12 * (Math.cos(u * 14) > 0 ? 1 : 0)), w })), { angles: [-1, -0.7, -0.35, 0, 0.35, 0.7, 1], shut: false, shell: 0.7, lining: deep(C, 0.36), out: -1 });
    k.rope(hull.map(([z, , y]) => ({ c: [0, y - 2.4 + (Math.abs(z) > 22 ? 1.6 : 0), z], r: [0.5, 0.4], col: deep(C, 0.4), w })), { x: [1, 0, 0], sides: 5, ink: false });
  }
}

/** Things worn or carried about the body: a basket on the arm, a snake about the shoulders, a tail. */
export function putBasket(k, F, bone, x, y) {
  // (on the crook of the arm: made about the elbow at rest)
  const w = only(bone);
  const C = [176, 136, 84];
  const c = [x, y, 1.4];
  const weave = (a, p) => mix(C, deep(C, 0.5), 0.3 * (Math.cos(a * 12 + Math.floor(p[1] * 1.1) * Math.PI) > 0 ? 1 : 0));
  k.loft([[-8.6, 2.4], [-8.4, 2.9], [-6, 3.7], [-3.8, 4.1], [-3.4, 4.3], [-3, 4.1]].map(([d, r], j) => ({ at: (a) => [c[0] + Math.sin(a) * r, c[1] + d, c[2] + Math.cos(a) * r * 0.86], col: j > 3 ? deep(C, 0.3) : weave, w })), { sides: 14, shell: 0.3, lining: deep(C, 0.5) });
  k.rope(Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (i / 8) * Math.PI; return { c: [c[0] + Math.sin(a) * 4 * 0.98, c[1] - 3.4 + Math.cos(a) * 4.2, c[2]], r: [0.4, 0.4], col: deep(C, 0.2), w }; }), { x: [0, 0, 1], sides: 5 });
  for (const [dx, dz, g] of [[-1.6, 0.8, [104, 146, 78]], [1.2, 1.4, [130, 164, 88]], [0, -1.4, [88, 128, 74]], [1.8, -0.8, [196, 206, 150]], [-0.4, 0.4, [150, 184, 104]]]) k.ball([c[0] + dx, c[1] - 2.9 + Math.abs(dx) * 0.12, c[2] + dz], [1.5, 1.05, 1.4], g, w, { sides: 6, rows: 4, facet: true, ink: false });
}

export function putSnake(k, F, chest, arm) {
  const C = [92, 158, 92];
  const way = [];
  const N = 26;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    // from behind the neck over the right shoulder, and twice round the upper arm
    if (u < 0.45) {
      const a = lerp(2.4, -1.5, u / 0.45);
      way.push({ c: [Math.sin(a) * (F.sx * 0.92 + 0.6), F.sy + 2.6 - 0.6 * Math.cos(a), Math.cos(a) * 3.4 - 0.4], w: only(chest) });
    } else {
      const v = (u - 0.45) / 0.55;
      const a = -1.2 - v * 11;
      way.push({ c: [-F.sx - 0.2 + Math.sin(a) * 3, F.sy + 0.4 - v * 7.4, Math.cos(a) * 3.1], w: only(arm) });
    }
  }
  k.rope(way.map((p, i) => ({ ...p, r: [0.72 * Math.min(1, 0.35 + (N - i) / 9), 0.72 * Math.min(1, 0.35 + (N - i) / 9)], col: i % 3 ? C : mix(C, [230, 224, 140], 0.4) })), { sides: 7 });
  const h = way[0].c;
  k.ball([h[0] + 0.9, h[1] + 0.8, h[2] + 1.4], [1.05, 0.8, 1.4], C, only(chest), { sides: 8, rows: 5 });
  for (const s of [-1, 1]) k.ball([h[0] + 0.9 + s * 0.6, h[1] + 1.2, h[2] + 2], [0.24, 0.24, 0.24], [30, 26, 30], only(chest), { sides: 5, rows: 3, ink: false, kind: KIND.FLAT });
}

export function putTail(k, bone, col = [252, 250, 246], tip = [255, 255, 255]) {
  const w = only(bone);
  const rows = [[0, 18.6, -4.4, 0.7], [0, 16.6, -7, 1.6], [0.2, 15, -10.4, 2.7], [0.6, 15.4, -14, 3.5], [1.2, 18.4, -17.2, 3.7], [1.8, 23, -18.6, 3.1], [2, 27.4, -18, 2], [1.8, 30.4, -16.4, 0.3]];
  k.rope(rows.map(([x, y, z, r], i) => ({ c: [x, y, z], r: [r, r], col: i > 5 ? tip : i % 2 ? col : deep(col, 0.05), w, soft: i * 0.09 })), { x: [1, 0, 0], sides: 10, kind: KIND.FUR });
}
void TAU;
void sub;
