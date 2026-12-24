// What lives under the leaning sky (3.0「天傾」, docs/3.0天傾做法.md 八): the silverfish that eat it, and the mother of
// them; the stars that get up at night; what lies in 雷澤's mud, and the one with a man's face; the pillar's own stones.
// Foot at (0, 0), up is negative y, facing right — as everything in scenery.js, which puts them on the ground
// (drawBigBeast) and turns them about.

import { INK, rgba } from './ink.js';

const TAU = Math.PI * 2;
/** A filled shape with an ink edge. pts: [x, y] corners. */
function shape(ctx, pts, fill, edge = rgba(INK, 0.75), w = 0.9) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = w;
    ctx.stroke();
  }
}
/** Lines through the given points, each [x, y] list its own. */
function lines(ctx, list, col, w) {
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.beginPath();
  for (const pts of list) pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}
/** A mark of writing too small to read: two or three strokes, always the same for the same n. */
function glyph(ctx, x, y, s, n) {
  const k = ((n * 7919 + 13) % 97) / 97;
  ctx.moveTo(x - s, y - s * (0.4 + k * 0.4));
  ctx.lineTo(x + s, y - s * 0.6);
  ctx.moveTo(x + (k - 0.5) * s, y - s);
  ctx.lineTo(x + (k - 0.5) * s * 0.6, y + s);
  if (n % 3) {
    ctx.moveTo(x - s * 0.8, y + s * 0.4);
    ctx.lineTo(x + s * 0.8, y + s * (0.2 + k * 0.3));
  }
}
/** A spark: a crooked little line of light. */
function spark(ctx, x, y, h, lean = 1) {
  ctx.moveTo(x, y);
  ctx.lineTo(x + 3 * lean, y - h * 0.35);
  ctx.lineTo(x + 1 * lean, y - h * 0.55);
  ctx.lineTo(x + 4 * lean, y - h);
}
/** The same few throws of a die for the same moment (sparks that jump, now here, now there). */
const dice = (t, i, fps = 9) => {
  const k = Math.floor(t * fps + i * 3.7);
  return ((k * 9301 + i * 49297 + 233) % 233280) / 233280;
};

// ── 天蠹 ──

const ASH = 'rgba(206,202,192,1)';
const ASH_DARK = 'rgba(150,146,138,1)';
const ASH_PALE = 'rgba(232,229,220,1)';

/** 天蠹: a silverfish as long as an arm, flat to the ground, ash-white; bits of what it has eaten show through its back. */
export function skyMoth(ctx, t, moving, rush = false) {
  const n = 9;
  const wave = (i) => (moving || rush ? Math.sin(t * 16 - i * 0.9) * 0.9 : Math.sin(t * 2.2 - i * 0.7) * 0.35);
  const at = (i) => 12 - i * 3.6;
  const high = (i) => 7.6 * Math.sin(Math.min(1, (i + 1.6) / 4.2) * Math.PI * 0.5) * (1 - Math.max(0, i - 3) * 0.115);
  // three bristles behind, two long feelers before
  ctx.lineCap = 'round';
  const sw = Math.sin(t * (moving ? 9 : 2.4));
  ctx.strokeStyle = ASH_DARK;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (const k of [-1, 0, 1]) {
    ctx.moveTo(-20, -3);
    ctx.quadraticCurveTo(-28, -4 + k * 3, -35, -5 + k * 5 + sw * 1.4);
  }
  for (const k of [0, 1]) {
    ctx.moveTo(15, -4.5);
    ctx.quadraticCurveTo(23, -12 - k * 3, 31 - k * 3, -9 - k * 6 + sw * (1.6 + k));
  }
  ctx.stroke();
  // its legs, many and quick
  ctx.strokeStyle = 'rgba(96,92,86,1)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const x = 9 - i * 3.6;
    const s = moving || rush ? Math.sin(t * 22 + i * 1.9) * 2.4 : 0.6;
    ctx.moveTo(x, -2.4);
    ctx.lineTo(x + 1.4 + s, 0.4);
  }
  ctx.stroke();
  // the plates, tail to head, each over the one behind
  for (let i = n - 1; i >= 0; i--) {
    const x = at(i);
    const h = high(i);
    const y = -1.4 + wave(i) * 0.5;
    ctx.fillStyle = i % 2 ? ASH : 'rgba(194,190,180,1)';
    ctx.beginPath();
    ctx.moveTo(x - 4.2, y);
    ctx.quadraticCurveTo(x - 4, y - h, x + 1, y - h);
    ctx.quadraticCurveTo(x + 3.4, y - h * 0.7, x + 3, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,66,62,0.75)';
    ctx.lineWidth = 0.55;
    ctx.stroke();
  }
  // a pale line of light along the back; the words it has eaten
  ctx.strokeStyle = ASH_PALE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-15, -4.6);
  ctx.quadraticCurveTo(0, -10.2, 11, -7.4);
  ctx.stroke();
  ctx.strokeStyle = rgba(INK, 0.6);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (const [i, k] of [[1, 3], [3, 8], [5, 4]]) glyph(ctx, at(i) - 0.4, -high(i) * 0.55 - 1, 1.3, k);
  ctx.stroke();
  // the head: a blunt wedge, a dark bead for an eye, jaws working
  ctx.fillStyle = ASH_DARK;
  ctx.beginPath();
  ctx.ellipse(14, -3.8, 3.6, 3, 0.1, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,56,52,0.8)';
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.fillStyle = 'rgba(24,20,20,1)';
  ctx.beginPath();
  ctx.arc(14.6, -5, 0.9, 0, TAU);
  ctx.fill();
  const bite = Math.abs(Math.sin(t * 7)) * (rush ? 1.8 : 0.9);
  lines(ctx, [[[16.6, -3.4], [19.2, -3.8 - bite]], [[16.6, -2.6], [19, -2 + bite * 0.6]]], 'rgba(60,54,50,1)', 0.9);
}

/**
 * 天蠹母: as long as a wall, her back plated like the leaves of a book — and when she is hurt they stand up, and there
 * is writing on every one (open: 0 lying, 1 up). gape: her jaws, before they close.
 */
export function mothMother(ctx, t, moving, { open = 0, gape = 0 } = {}) {
  const n = 11;
  const breath = Math.sin(t * 1.3) * 0.8;
  const at = (i) => 40 - i * 8.6;
  const high = (i) => (18 + 13 * Math.sin(Math.min(1, (i + 1) / 6.5) * Math.PI * 0.86)) * (1 - Math.max(0, i - 6) * 0.14) + breath * (i > 2 && i < 8 ? 1 : 0.3);
  ctx.lineCap = 'round';
  // bristles and feelers
  const sw = Math.sin(t * (moving ? 5 : 1.6));
  ctx.strokeStyle = 'rgba(128,124,116,1)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (const k of [-1, 0, 1]) {
    ctx.moveTo(-46, -7);
    ctx.quadraticCurveTo(-56, -10 + k * 6, -63, -12 + k * 11 + sw * 2);
  }
  for (const k of [0, 1]) {
    ctx.moveTo(47, -14);
    ctx.quadraticCurveTo(54, -32 - k * 7, 62 - k * 7, -27 - k * 13 + sw * (2 + k));
  }
  ctx.stroke();
  // legs like roof struts
  ctx.strokeStyle = 'rgba(92,88,82,1)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const x = 36 - i * 9.4;
    const s = moving ? Math.sin(t * 10 + i * 1.7) * 4 : 0;
    ctx.moveTo(x, -8);
    ctx.lineTo(x + 6 + s * 0.4, -5);
    ctx.lineTo(x + 7 + s, 0.6);
  }
  ctx.stroke();
  // her belly under it all
  ctx.fillStyle = 'rgba(120,114,106,1)';
  ctx.beginPath();
  ctx.moveTo(-46, -3);
  ctx.quadraticCurveTo(0, 3, 44, -3);
  ctx.lineTo(44, -12);
  ctx.lineTo(-46, -8);
  ctx.closePath();
  ctx.fill();
  // the leaves, tail to head: each a sheet, its edge the colour of old paper, its face written over
  for (let i = n - 1; i >= 0; i--) {
    const x = at(i);
    const h = high(i);
    const up = open * (6 + 5 * Math.sin(i * 1.9 + t * 3) * 0.4);
    const lean = 5 + open * 3;
    const y = -3;
    ctx.beginPath();
    ctx.moveTo(x - 6.6, y);
    ctx.quadraticCurveTo(x - 9 - lean * 0.4, y - h * 0.7, x - lean, y - h - up);
    ctx.quadraticCurveTo(x + 4, y - h - up + 1, x + 5.4, y - h * 0.72);
    ctx.lineTo(x + 5, y);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? 'rgba(206,200,184,1)' : 'rgba(190,184,168,1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(62,56,50,0.85)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    // lines of writing down it (lying flat, only their ends show)
    ctx.strokeStyle = rgba(INK, 0.28 + 0.5 * open);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let c = 0; c < 2; c++) {
      const cx = x - 3.6 + c * 4.6;
      const rows = 3 + Math.round((h - 14) / 5);
      for (let r = 0; r < rows; r++) glyph(ctx, cx - (lean * 0.4 * r) / rows, y - h * 0.86 - up * 0.6 + r * 4.6, 1.5, i * 13 + c * 5 + r);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244,240,226,0.8)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x - lean, y - h - up);
    ctx.quadraticCurveTo(x + 4, y - h - up + 1, x + 5.4, y - h * 0.72);
    ctx.stroke();
  }
  // the head: broad, blind, low; the jaws like two sickles
  ctx.fillStyle = 'rgba(152,146,136,1)';
  ctx.beginPath();
  ctx.moveTo(40, -22);
  ctx.quadraticCurveTo(54, -22, 55, -11);
  ctx.quadraticCurveTo(54, -3, 41, -2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(52,46,42,0.9)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  // (where its eyes would be: two old scars of ink)
  lines(ctx, [[[45, -15], [49.5, -14]], [[44, -18], [47.5, -17.6]]], 'rgba(30,24,24,0.9)', 1.3);
  const g = 2 + gape * 8 + Math.abs(Math.sin(t * 2.6)) * 1.4;
  ctx.fillStyle = 'rgba(26,18,18,1)';
  ctx.beginPath();
  ctx.moveTo(50, -9);
  ctx.quadraticCurveTo(57, -10 - g * 0.5, 58, -8 - g * 0.4);
  ctx.lineTo(58, -5 + g * 0.3);
  ctx.quadraticCurveTo(55, -3, 50, -5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(74,62,52,1)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(52, -11);
  ctx.quadraticCurveTo(61, -13 - g, 63, -6 - g * 0.5);
  ctx.moveTo(52, -4);
  ctx.quadraticCurveTo(60, -1 + g * 0.7, 63, -5 + g * 0.4);
  ctx.stroke();
}

// ── 星骸 ──

const ROCK = 'rgba(66,62,74,1)';
const ROCK_LIT = 'rgba(94,88,100,1)';
const ROCK_DARK = 'rgba(44,40,50,1)';

/** Cracks with a star's light in them. a: how bright. */
function cracks(ctx, list, a, w = 1.3) {
  ctx.lineCap = 'round';
  lines(ctx, list, `rgba(150,176,255,${(0.42 * a).toFixed(3)})`, w * 2.8);
  lines(ctx, list, `rgba(244,246,255,${Math.min(1, 0.95 * a).toFixed(3)})`, w);
}

/**
 * 星骸: a fallen star that has got up — a hunched thing of black burnt stone, long arms, fists on the ground, the light
 * in it showing through its cracks. lift: its fists, before they come down. heap: 0…1, fallen apart, the light rising
 * till it goes (or, null, standing).
 */
export function starHusk(ctx, t, moving, { lift = 0, heap = null } = {}) {
  const pulse = 0.72 + 0.28 * Math.sin(t * 2.3);
  if (heap !== null) {
    const hot = Math.min(1, heap);
    ctx.save();
    const glow = ctx.createRadialGradient(0, -7, 1, 0, -7, 26 + 14 * hot);
    glow.addColorStop(0, `rgba(236,242,255,${(0.25 + 0.65 * hot).toFixed(3)})`);
    glow.addColorStop(0.5, `rgba(160,186,255,${(0.1 + 0.35 * hot).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(150,176,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -7, 26 + 14 * hot, 0, TAU);
    ctx.fill();
    ctx.restore();
    shape(ctx, [[-20, 0], [-22, -8], [-13, -13], [-5, -9], [-6, 0]], ROCK);
    shape(ctx, [[4, 0], [3, -10], [12, -15], [21, -8], [20, 0]], ROCK);
    shape(ctx, [[-9, 1], [-11, -10], [-1, -18], [9, -12], [9, 1]], ROCK_LIT);
    shape(ctx, [[-16, 3], [-14, -4], [-6, -3], [-6, 3]], ROCK_DARK);
    cracks(ctx, [[[-7, -2], [-2, -9], [1, -16]], [[-2, -9], [6, -8]], [[-18, -4], [-12, -10]], [[8, -4], [13, -12]]], 0.5 + 0.9 * hot, 1.2 + hot);
    return;
  }
  const step = moving ? Math.sin(t * 4.4) : 0;
  const sway = Math.sin(t * 1.4) * 0.8;
  const arm = (side, dark) => {
    // (the near arm goes up over its head before it falls)
    const up = side > 0 ? lift : lift * 0.55;
    const sx = side * 11 + 2;
    const sy = -34 + sway;
    const ex = sx + side * 7 + 5 * up;
    const ey = sy + 13 - 24 * up;
    const fx = sx + side * 5 + 9 + 9 * up + step * side * 2;
    const fy = -5 - 47 * up - Math.max(0, step * side) * 2;
    const col = dark ? ROCK_DARK : ROCK;
    ctx.lineCap = 'round';
    lines(ctx, [[[sx, sy], [ex, ey], [fx, fy]]], rgba(INK, 0.85), 10.4);
    lines(ctx, [[[sx, sy], [ex, ey], [fx, fy]]], col, 8.6);
    shape(ctx, [[fx - 7, fy + 5], [fx - 8, fy - 4], [fx - 2, fy - 8], [fx + 6, fy - 6], [fx + 8, fy + 2], [fx + 3, fy + 6]], dark ? ROCK : ROCK_LIT);
    cracks(ctx, [[[sx, sy + 2], [ex - 1, ey], [fx - 1, fy - 1]], [[fx - 4, fy + 1], [fx + 4, fy - 2]]], pulse * (dark ? 0.6 : 0.95) + up * 0.6);
  };
  arm(-1, true);
  // short legs under all that weight
  shape(ctx, [[-10, 0], [-11, -13], [-2, -14], [-3, 0]], ROCK_DARK);
  shape(ctx, [[3, 0], [2, -14], [11, -13], [11, 0]], ROCK_DARK);
  // the body: bent forward, a lump of burnt stone with its corners broken off
  shape(ctx, [[-13, -11], [-18, -25], [-13, -39 + sway], [-1, -45 + sway], [11, -41 + sway], [15, -28], [12, -12]], ROCK);
  shape(ctx, [[-13, -39 + sway], [-1, -45 + sway], [11, -41 + sway], [4, -33 + sway], [-7, -32 + sway]], ROCK_LIT, rgba(INK, 0.5), 0.6);
  cracks(ctx, [[[-9, -14], [-5, -22], [-9, -30], [-4, -38 + sway]], [[-5, -22], [3, -25], [8, -20]], [[3, -25], [6, -34], [2, -41 + sway]], [[8, -20], [11, -15]]], pulse + lift * 0.5, 1.4);
  // the head: small, sunk between its shoulders, two white points in it
  shape(ctx, [[7, -36 + sway], [7, -46 + sway], [14, -51 + sway], [21, -46 + sway], [20, -37 + sway], [14, -33 + sway]], ROCK_LIT);
  ctx.fillStyle = `rgba(240,244,255,${(0.75 + 0.25 * pulse).toFixed(3)})`;
  for (const [x, y] of [[13.5, -43], [18.4, -43.4]]) {
    ctx.beginPath();
    ctx.arc(x, y + sway, 1.5, 0, TAU);
    ctx.fill();
  }
  arm(1, false);
}

// ── 石儡 ──

const SLATE = 'rgba(112,110,118,1)';
const SLATE_LIT = 'rgba(146,143,150,1)';
const SLATE_DARK = 'rgba(78,76,84,1)';

/** A stone out of the pillar: a boulder with a flat worn face to the light. */
function boulder(ctx, x, y, w, h, tone = SLATE, cut = 0.3) {
  shape(ctx, [[x - w * 0.5, y], [x - w * 0.56, y - h * 0.55], [x - w * cut, y - h], [x + w * 0.34, y - h * 0.97], [x + w * 0.56, y - h * 0.5], [x + w * 0.48, y]], tone);
  shape(ctx, [[x - w * 0.5, y - h * 0.58], [x - w * cut, y - h], [x + w * 0.34, y - h * 0.97], [x + w * 0.1, y - h * 0.66]], SLATE_LIT, null);
}

/** What 石儡 is until you come near: some of the pillar's stones, lying by the road. */
export function stoneHeap(ctx) {
  boulder(ctx, -14, 1, 18, 11, SLATE_DARK);
  boulder(ctx, 13, 1, 20, 12, SLATE);
  boulder(ctx, -1, 3, 24, 15, SLATE);
  boulder(ctx, 3, -9, 15, 10, SLATE_LIT, 0.2);
  boulder(ctx, -18, 4, 9, 6, SLATE);
  boulder(ctx, 20, 4, 8, 5, SLATE_DARK);
  // half a name, still on one of them
  ctx.strokeStyle = 'rgba(40,36,42,0.75)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  glyph(ctx, -3, -3.4, 2.1, 5);
  glyph(ctx, -3, 1, 2.1, 11);
  ctx.stroke();
}

/**
 * 石儡: the pillar's stones, one on another, higher than two men. Before it, a great slab of the pillar's own face with
 * half the names on it still, that nothing cuts; behind it, nothing: a hollow you can put a sword into. lift: both
 * arms, before they come down; stamp: a foot; toss: a stone out of its own shoulder.
 */
export function stoneMan(ctx, t, moving, { lift = 0, stamp = 0, toss = 0 } = {}) {
  const step = moving ? Math.sin(t * 3.2) : 0;
  const rock = Math.sin(t * 1.1) * 0.5;
  // the legs: two stones each
  boulder(ctx, -7, 0 - Math.max(0, step) * 2.5, 13, 9, SLATE_DARK);
  boulder(ctx, -6, -8 - Math.max(0, step) * 2, 10, 8, SLATE_DARK);
  const s2 = Math.max(0, -step) * 2.5 + stamp * 11;
  boulder(ctx, 8, 0 - s2, 14, 9, SLATE);
  boulder(ctx, 7, -8 - s2 * 0.8, 11, 8, SLATE);
  const arm = (x, y, dark) => {
    const up = dark ? lift * 0.9 : lift;
    const hy = y + 25 - 45 * up;
    const hx = x + 7 + 5 * up;
    const tone = dark ? SLATE_DARK : SLATE;
    boulder(ctx, x + 1, y + 9 - 4 * up, 11, 10, tone);
    boulder(ctx, (x + 1 + hx) / 2 + 1, (y + 9 + hy) / 2 + 2 - 4 * up, 10, 9, tone);
    boulder(ctx, hx, hy + 6, 15, 13, dark ? SLATE : SLATE_LIT, 0.25);
  };
  arm(-6, -40 + rock, true);
  // the hollow of its back: open to the dark inside
  shape(ctx, [[4, -15], [3, -46 + rock], [-7, -50 + rock], [-15, -43 + rock], [-17, -28], [-13, -15]], 'rgba(26,23,28,1)');
  lines(ctx, [[[-9, -19], [-12, -29], [-9, -41 + rock]], [[-3, -18], [-5, -31], [-3, -44 + rock]]], 'rgba(66,60,68,0.9)', 1.1);
  for (const [x, y, w, h] of [[-15, -15, 8, 7], [-17, -24, 7, 7], [-16, -34, 7, 8], [-12, -43, 9, 7]]) boulder(ctx, x, y + rock * 0.5, w, h, SLATE_DARK);
  // the slab of the pillar it carries before it, names down the face of it
  shape(ctx, [[-3, -13], [-4, -48 + rock], [4, -55 + rock], [16, -51 + rock], [17, -16], [10, -11]], SLATE);
  shape(ctx, [[-4, -48 + rock], [4, -55 + rock], [16, -51 + rock], [8, -46 + rock]], SLATE_LIT, null);
  shape(ctx, [[10, -11], [17, -16], [16, -51 + rock], [12, -48 + rock]], SLATE_LIT, rgba(INK, 0.5), 0.6);
  ctx.strokeStyle = 'rgba(38,34,40,0.8)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let c = 0; c < 2; c++) for (let r = 0; r < 6 - c; r++) glyph(ctx, 1 + c * 5.4, -42 + r * 4.9 + rock, 1.6, c * 7 + r * 3 + 2);
  ctx.stroke();
  // the head: one flat stone set on top, and two holes in it
  boulder(ctx, 6, -53 + rock, 15, 9, SLATE_LIT, 0.25);
  ctx.fillStyle = 'rgba(20,16,20,1)';
  ctx.fillRect(6.5, -58.6 + rock, 2, 1.7);
  ctx.fillRect(10.4, -58.6 + rock, 2, 1.7);
  arm(13, -41 + rock, false);
  // (the stone it is about to throw, off its own shoulder)
  if (toss > 0) boulder(ctx, 14 - toss * 6, -56 - toss * 9 + rock, 13, 11, SLATE, 0.2);
}

// ── 雷澤's ──

const CLOUD = 'rgba(58,66,88,1)';
const HIDE = 'rgba(52,64,84,1)';
const HIDE_DARK = 'rgba(30,38,54,1)';
const HIDE_LIT = 'rgba(92,110,136,1)';
const DRUM = [214, 196, 156];

/** Sparks running over something: about (x, y), as far as w and h go. */
export function sparks(ctx, t, x, y, w, h, n = 3, a = 0.9) {
  ctx.strokeStyle = `rgba(206,222,255,${a})`;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    if (Math.floor(t * 9 + i * 3.7 + i) % 3 === 0) continue;
    const r = dice(t, i);
    spark(ctx, x + (r - 0.5) * w, y + (dice(t, i + 9) - 0.5) * h, 8, r > 0.5 ? 1 : -1);
  }
  ctx.stroke();
}

/**
 * 雷獸 (「雷澤中有雷神，龍身而人頭，鼓其腹」): a dragon's body, coiled, reared up out of the mud; a man's face, not a
 * cruel one; and between its two short arms a belly like the head of a drum. drum: 0…1, its hands coming down on it
 * and the light in it rising; claw: an arm out; rage: the drum lit all the time.
 */
export function thunderBeast(ctx, t, moving, { drum = 0, claw = 0, rage = false } = {}) {
  const sway = Math.sin(t * 1.2) * 1.6;
  const lit = Math.max(drum, rage ? 0.45 + 0.25 * Math.sin(t * 6) : 0.08 + 0.06 * Math.sin(t * 2));
  // (its coils are drawn about the middle of them: set down with their underside on the ground)
  ctx.translate(0, -7);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // the coils it sits on, and the tail behind
  const coil = () => {
    ctx.beginPath();
    ctx.moveTo(-44, -13 + Math.sin(t * (moving ? 5 : 1.7)) * 3);
    ctx.bezierCurveTo(-34, 1, -22, -2, -14, -7);
    ctx.bezierCurveTo(-4, -13, 20, -9, 21, -4);
    ctx.bezierCurveTo(20, 3, -16, 5, -14, -10);
    ctx.bezierCurveTo(-12, -22, -9 + sway * 0.4, -28, -3 + sway, -40);
  };
  for (const [w, col] of [[19, rgba(INK, 0.9)], [16.6, HIDE], [9, HIDE_LIT]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    if (col === HIDE_LIT) ctx.globalAlpha *= 0.35;
    coil();
    ctx.stroke();
    if (col === HIDE_LIT) ctx.globalAlpha /= 0.35;
  }
  // scales, and a ridge of fins along the back
  ctx.strokeStyle = 'rgba(20,26,40,0.55)';
  ctx.lineWidth = 1;
  ctx.setLineDash([1.4, 3.4]);
  coil();
  ctx.stroke();
  ctx.setLineDash([]);
  for (const [x, y, a] of [[-19, -13, -0.5], [-20, -20, -0.7], [-18, -28, -0.8], [-14, -36, -0.9], [-34, -9, 0.2], [-42, -17, -0.2]]) {
    ctx.save();
    ctx.translate(x + sway * 0.4, y);
    ctx.rotate(a);
    shape(ctx, [[0, 3.6], [-9, -1], [0, -4]], HIDE_DARK, rgba(INK, 0.7), 0.7);
    ctx.restore();
  }
  // the belly: a drum — a hide stretched tight, studs round the rim, the whorl of thunder on it
  const bx = 6 + sway * 0.5;
  const by = -24;
  if (lit > 0.12) {
    const g = ctx.createRadialGradient(bx, by, 2, bx, by, 16 + 20 * lit);
    g.addColorStop(0, `rgba(214,230,255,${(0.7 * lit).toFixed(3)})`);
    g.addColorStop(1, 'rgba(130,166,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, 16 + 20 * lit, 0, TAU);
    ctx.fill();
  }
  const mix = DRUM.map((c, i) => Math.round(c + ([232, 240, 255][i] - c) * lit));
  ctx.fillStyle = rgba(mix, 1);
  ctx.strokeStyle = 'rgba(86,46,34,1)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(bx, by, 11.5, 13.5, 0.08, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(196,160,84,1)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * 11.5, by + Math.sin(a) * 13.5, 0.95, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = lit > 0.5 ? 'rgba(70,96,190,0.95)' : 'rgba(120,64,44,0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i <= 26; i++) {
    const a = i * 0.42;
    const r = 0.6 + i * 0.27;
    if (i) ctx.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r * 1.12);
    else ctx.moveTo(bx, by);
  }
  ctx.stroke();
  // the head: a man's, broad, bearded, the hair standing in a cloud
  const hx = 3 + sway * 1.1;
  const hy = -51;
  ctx.fillStyle = CLOUD;
  for (const [dx, dy, r] of [[-8, -2, 6.4], [-9, -9, 6], [-3, -13, 6.6], [4, -12, 5.6], [-10, 5, 5.4], [-7, 11, 4.6]]) {
    ctx.beginPath();
    ctx.arc(hx + dx + Math.sin(t * 2 + dx) * 0.7, hy + dy, r, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(150,164,196,0.55)';
  ctx.lineWidth = 0.9;
  for (const [dx, dy, r] of [[-9, -9, 3.6], [-3, -13, 4], [-9, 4, 3]]) {
    ctx.beginPath();
    ctx.arc(hx + dx, hy + dy, r, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(198,168,140,1)';
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(hx - 5, hy - 8);
  ctx.quadraticCurveTo(hx + 3, hy - 12, hx + 8.6, hy - 7);
  ctx.quadraticCurveTo(hx + 11, hy, hx + 7.6, hy + 6);
  ctx.quadraticCurveTo(hx + 2, hy + 10, hx - 4, hy + 6);
  ctx.quadraticCurveTo(hx - 8, hy, hx - 5, hy - 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // an ear as long as an old god's; brows; eyes that look at you; a short beard
  ctx.fillStyle = 'rgba(184,152,124,1)';
  ctx.beginPath();
  ctx.ellipse(hx - 5, hy + 1.5, 1.9, 4.6, 0.1, 0, TAU);
  ctx.fill();
  ctx.stroke();
  lines(ctx, [[[hx + 0.4, hy - 4.6], [hx + 4, hy - 4]], [[hx + 6, hy - 4], [hx + 9, hy - 4.8]]], 'rgba(40,40,54,1)', 1.3);
  ctx.fillStyle = lit > 0.5 ? 'rgba(206,224,255,1)' : 'rgba(26,22,28,1)';
  ctx.fillRect(hx + 1.8, hy - 2.6, 1.9, 1.6);
  ctx.fillRect(hx + 6.8, hy - 2.6, 1.8, 1.6);
  lines(ctx, [[[hx + 5.2, hy - 2], [hx + 6.2, hy + 1.4], [hx + 4.8, hy + 1.6]], [[hx + 2.6, hy + 4], [hx + 7, hy + 3.8]]], 'rgba(96,66,52,1)', 0.8);
  ctx.fillStyle = CLOUD;
  ctx.beginPath();
  ctx.moveTo(hx - 3, hy + 5);
  ctx.quadraticCurveTo(hx + 3, hy + 8, hx + 8, hy + 5);
  ctx.quadraticCurveTo(hx + 7, hy + 13, hx + 4, hy + 15 + Math.sin(t * 2) * 0.6);
  ctx.quadraticCurveTo(hx - 1, hy + 11, hx - 3, hy + 5);
  ctx.closePath();
  ctx.fill();
  // the arms: short, scaled, three claws — beating the drum
  const beat = drum > 0 ? Math.abs(Math.sin(t * 14)) * (1 - drum * 0.4) : 0;
  for (const side of [-1, 1]) {
    const sx = side < 0 ? -4 + sway * 0.7 : 9 + sway * 0.7;
    const sy = -36;
    const out = side > 0 ? claw : 0;
    const hxx = side < 0 ? bx - 11 + beat * 5 : bx + 13 - beat * 5 + out * 17;
    const hyy = side < 0 ? by - 1 - beat * 6 : by - 3 - beat * 6 - out * 9;
    const ex = side < 0 ? -15 + sway * 0.5 : 21 + out * 6;
    const ey = -31 - out * 6;
    lines(ctx, [[[sx, sy], [ex, ey], [hxx, hyy]]], rgba(INK, 0.9), 6.6);
    lines(ctx, [[[sx, sy], [ex, ey], [hxx, hyy]]], side < 0 ? HIDE_DARK : HIDE, 5);
    lines(ctx, [-0.7, 0, 0.7].map((k) => [[hxx, hyy], [hxx - side * 1 + k * 3.4 + out * 5, hyy + 4.4]]), 'rgba(226,218,196,1)', 1.3);
  }
  sparks(ctx, t, -4, -34, 46, 36, rage ? 6 : 3);
}
