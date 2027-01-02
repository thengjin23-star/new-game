// Everything that stands up in the world, painted once into small canvases:
// trees, rocks, mountains drawn the way old maps draw them, buildings seen
// from above and in front, and the odd things you find off the road.
// Sizes are in world units; a sprite's foot is where it touches the ground.

import { stream, hashStr } from '../core/rng.js';
import { INK, RED, PAPER, rgba } from './ink.js';
import { mapId } from '../world/atlas.js';
import { skyProps } from './skyprops.js';
import { graveProps } from './graveprops.js';
import { TREES } from './trees.js';
import { boardOf, clothOf } from './plaques.js';

const RES = 2; // canvas pixels per world unit
const FONT = "'LXGW WenKai TC', 'Kaiti TC', 'STKaiti', 'BiauKai', serif";

const WOOD = [96, 64, 42];
const PLASTER = [238, 232, 216];
const TILE = [66, 72, 80];
const TILE_RED = [146, 56, 42];
const STRAW = [178, 150, 98];
const STONE = [158, 152, 140];
// a rock's faces: lit, between, in shade
const ROCK_LIT = [198, 194, 182];
const ROCK_MID = [160, 155, 144];
const ROCK_DARK = [118, 113, 104];
const GOLD = [196, 158, 78];
const SNOW = [250, 250, 252];
// the desert's (西漠): rammed earth and mud brick, and the sand drifted against them
const MUD = [192, 160, 116];
const MUD_DARK = [150, 120, 84];
const SAND = [226, 200, 150];
// the north's (北原): logs gone grey with weather, felt
const LOG = [150, 118, 84];
const FELT = [222, 216, 202];
// 天傾 (3.0): the black stone of the pillar, and a slab of it with the light on its face
const BASALT = [72, 70, 80];
const SLAB = [118, 114, 120];

const LEAF = {
  spring: [[118, 156, 96], [140, 172, 108]],
  summer: [[66, 112, 86], [84, 128, 94]],
  autumn: [[184, 112, 52], [168, 68, 44], [196, 150, 70]],
  winter: [[128, 132, 124]],
};
const PINE = { spring: [52, 84, 70], summer: [42, 74, 62], autumn: [56, 80, 66], winter: [60, 76, 72] };

const cache = new Map();
let fontsReady = false;

/** Text on signs needs the brush font; re-paint signs once it has loaded. */
if (typeof document !== 'undefined' && document.fonts?.ready) {
  document.fonts.ready.then(() => {
    fontsReady = true;
    for (const k of [...cache.keys()]) if (k.startsWith('st:')) cache.delete(k);
  });
}

function canvas(w, h, res = RES) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * res));
  c.height = Math.max(1, Math.ceil(h * res));
  const ctx = c.getContext('2d');
  ctx.scale(res, res);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  return [c, ctx];
}

/** Painting switches: no shadow when a sprite stands as a card in the 3D world. */
export const SPRITE = { shadows: true };

/** Paint a sprite once: w×h world units, foot at (fx, fy). */
function bake(key0, w, h, fx, fy, draw, res = RES) {
  const key = SPRITE.shadows ? key0 : `${key0}:ns`;
  let sp = cache.get(key);
  if (sp) return sp;
  const [c, ctx] = canvas(w, h, res);
  draw(ctx, stream(hashStr(key)));
  sp = { c, w, h, fx, fy };
  cache.set(key, sp);
  return sp;
}

export function clearSprites() {
  cache.clear();
}

// ── brush helpers ──

/** A tapered brush stroke along a quadratic curve. */
function stroke(ctx, x0, y0, cx, cy, x1, y1, w0, w1, color) {
  const n = 14;
  const L = [];
  const R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    const dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx);
    const dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy);
    const len = Math.hypot(dx, dy) || 1;
    const w = (w0 + (w1 - w0) * t) / 2;
    L.push([x - (dy / len) * w, y + (dx / len) * w]);
    R.push([x + (dy / len) * w, y - (dx / len) * w]);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  L.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
  ctx.closePath();
  ctx.fill();
}

/** A soft round dab of wash. */
/** A colour lifted toward sunlight (k: 0..1): leaves go a warm yellow-green, not grey (snow stays white). */
const SUNLIT = { spring: [216, 230, 156], summer: [206, 222, 146], autumn: [240, 214, 150], winter: [226, 232, 230] };
const lit = (c, k, season = 'summer') => {
  const to = SUNLIT[season] || SUNLIT.summer;
  return c.map((v, i) => Math.round(v + (to[i] - v) * k));
};

/**
 * (0.24) Light on a crown: the sun comes from the right (as in the 3D world), so the upper right of a
 * mass of leaves takes paler dabs, the lower left a wash of shade. cx, cy: its middle; R: its reach.
 */
function crownLight(ctx, rnd, cx, cy, R, col, season, n = 12, size = 0.16, shade = 0.16) {
  dab(ctx, cx - R * 0.22, cy + R * 0.26, R * 0.72, INK, shade, 0.55);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.05 + rnd() * 0.6);
    const r = R * (0.25 + rnd() * 0.65);
    dab(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.72, R * size * (0.6 + rnd() * 0.7), lit(col, 0.3 + rnd() * 0.15, season), 0.5 + rnd() * 0.25, 0.7);
  }
}

function dab(ctx, x, y, r, c, a, squash = 0.8) {
  ctx.fillStyle = rgba(c, a);
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * squash, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A soft shadow where a thing meets the ground. */
function shadow(ctx, x, y, rx, ry, a = 0.18) {
  if (!SPRITE.shadows) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, rgba(INK, a));
  g.addColorStop(1, rgba(INK, 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.translate(-x, -y);
  ctx.fillStyle = g;
  ctx.fillRect(x - rx, y - rx, rx * 2, rx * 2);
  ctx.restore();
}

function line(ctx, pts, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

// ── trees and plants ──

function pineTree(ctx, rnd, fx, fy, H, season, dark = 1) {
  shadow(ctx, fx, fy, H * 0.22, H * 0.07);
  const lean = (rnd() - 0.5) * H * 0.18;
  const top = [fx + lean, fy - H * 0.94];
  stroke(ctx, fx, fy, fx - lean * 0.5, fy - H * 0.5, top[0], top[1], H * 0.07, H * 0.02, rgba(INK, 0.85 * dark));
  const col = PINE[season];
  const tiers = 4 + Math.floor(rnd() * 2);
  for (let i = 0; i < tiers; i++) {
    const t = 0.32 + (i / tiers) * 0.62;
    const u = 1 - t;
    const bx = u * u * fx + 2 * u * t * (fx - lean * 0.5) + t * t * top[0];
    const by = u * u * fy + 2 * u * t * (fy - H * 0.5) + t * t * top[1];
    const side = i === tiers - 1 ? 0 : i % 2 ? 1 : -1;
    const reach = H * (0.3 - t * 0.14) * (0.8 + rnd() * 0.4);
    const px = bx + side * reach * 0.55;
    const py = by - H * 0.02;
    if (side) line(ctx, [[bx, by + 2], [px, py + 1]], Math.max(1, H * 0.018), rgba(INK, 0.7 * dark));
    // the needle pad: a flat dark wash with needles fanning up
    dab(ctx, px, py, reach * 0.62, col, 0.75 * dark, 0.34);
    dab(ctx, px - reach * 0.1, py - reach * 0.06, reach * 0.42, INK, 0.28 * dark, 0.3);
    // (0.24) the light along the top of the pad, from the right
    dab(ctx, px + reach * 0.16, py - reach * 0.12, reach * 0.34, lit(col, 0.32, season), 0.45 * dark, 0.26);
    ctx.strokeStyle = rgba(INK, 0.55 * dark);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let k = 0; k < 9; k++) {
      const nx = px + (rnd() - 0.5) * reach * 1.1;
      const ny = py + reach * 0.08;
      ctx.moveTo(nx, ny);
      ctx.lineTo(nx + (rnd() - 0.5) * 3, ny - reach * (0.22 + rnd() * 0.18));
    }
    ctx.stroke();
    if (season === 'winter') dab(ctx, px, py - reach * 0.16, reach * 0.5, SNOW, 0.85, 0.22);
  }
}

function darkTree(ctx, rnd, fx, fy, H, season) {
  shadow(ctx, fx, fy, H * 0.3, H * 0.08, 0.3);
  const lean = (rnd() - 0.5) * H * 0.2;
  stroke(ctx, fx - H * 0.05, fy, fx + lean, fy - H * 0.35, fx + lean * 0.3, fy - H * 0.62, H * 0.13, H * 0.05, rgba(INK, 0.92));
  // roots
  for (const s of [-1, 1]) stroke(ctx, fx, fy - 3, fx + s * H * 0.08, fy - 1, fx + s * H * 0.16, fy + 2, H * 0.04, 0.5, rgba(INK, 0.8));
  const cx = fx + lean * 0.3;
  const cy = fy - H * 0.72;
  const R = H * 0.32;
  // (0.24) deep green, not black: three values — the shade below, the body, the lit upper right
  const col = season === 'autumn' ? [84, 70, 50] : season === 'winter' ? [78, 84, 80] : [44, 68, 54];
  for (let i = 0; i < 7; i++) {
    const a = rnd() * Math.PI * 2;
    const r = rnd() * R * 0.55;
    dab(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7, R * (0.5 + rnd() * 0.3), col, 0.5, 0.75);
  }
  for (let i = 0; i < 48; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * R * 1.05;
    dab(ctx, cx + Math.cos(a) * r - R * 0.1, cy + Math.sin(a) * r * 0.7 + R * 0.08, H * (0.015 + rnd() * 0.022), INK, 0.3 + rnd() * 0.3, 0.55);
  }
  crownLight(ctx, rnd, cx, cy, R, col, season, 16, 0.15, 0.2);
  // hanging vines
  ctx.strokeStyle = rgba(INK, 0.45);
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 6; i++) {
    const x = cx + (rnd() - 0.5) * R * 1.6;
    const y = cy + R * 0.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 2, y + H * 0.1, x - 1, y + H * (0.12 + rnd() * 0.12));
    ctx.stroke();
  }
  if (season === 'winter') dab(ctx, cx, cy - R * 0.45, R * 0.7, SNOW, 0.7, 0.25);
}

function branchOut(ctx, rnd, x, y, a, len, w, depth) {
  const x1 = x + Math.cos(a) * len;
  const y1 = y + Math.sin(a) * len;
  stroke(ctx, x, y, x + Math.cos(a + (rnd() - 0.5) * 0.6) * len * 0.5, y + Math.sin(a) * len * 0.5, x1, y1, w, w * 0.5, rgba(INK, 0.8));
  if (depth <= 0) return;
  const n = 2 + (rnd() < 0.4 ? 1 : 0);
  for (let i = 0; i < n; i++) branchOut(ctx, rnd, x1, y1, a + (rnd() - 0.5) * 1.3, len * (0.55 + rnd() * 0.2), w * 0.55, depth - 1);
}

function rockLump(ctx, rnd, fx, fy, W, H, season, moss = true) {
  shadow(ctx, fx, fy, W * 0.6, H * 0.25, 0.22);
  const pts = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = Math.PI + t * Math.PI;
    const r = 0.75 + rnd() * 0.3;
    pts.push([fx + Math.cos(a) * W * 0.5 * r, fy + Math.sin(a) * H * r]);
  }
  // (0.24) stone, not a blot of ink: pale where the light falls on it (from the right, as in the 3D
  // world), deeper at the foot and on the far side, a crease where its faces meet
  const g = ctx.createLinearGradient(fx + W * 0.35, fy - H, fx - W * 0.4, fy);
  g.addColorStop(0, rgba(ROCK_LIT, 1));
  g.addColorStop(0.55, rgba(ROCK_MID, 1));
  g.addColorStop(1, rgba(ROCK_DARK, 1));
  ctx.fillStyle = g;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  // a wash of ink along the bottom, where it sits in the ground
  const foot = ctx.createLinearGradient(0, fy - H * 0.45, 0, fy);
  foot.addColorStop(0, rgba(INK, 0));
  foot.addColorStop(1, rgba(INK, 0.32));
  ctx.fillStyle = foot;
  ctx.fillRect(fx - W, fy - H, W * 2, H + 2);
  // the crease: from near the top down to the foot, left of the middle
  const cx = fx - W * (0.05 + rnd() * 0.15);
  line(ctx, [[cx + W * 0.08, fy - H * 0.9], [cx, fy - H * 0.45], [cx - W * 0.06, fy]], 0.9, rgba(INK, 0.5));
  // the shaded face beyond it a little deeper
  ctx.fillStyle = rgba(INK, 0.12);
  ctx.beginPath();
  ctx.moveTo(cx + W * 0.08, fy - H * 0.9);
  ctx.lineTo(cx, fy - H * 0.45);
  ctx.lineTo(cx - W * 0.06, fy);
  ctx.lineTo(fx - W * 0.6, fy);
  ctx.lineTo(fx - W * 0.6, fy - H * 1.1);
  ctx.closePath();
  ctx.fill();
  // 皴: dry strokes down its faces
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 7; i++) {
    const x = fx + (rnd() - 0.5) * W * 0.8;
    const y = fy - H * (0.25 + rnd() * 0.6);
    ctx.strokeStyle = rgba(INK, 0.25 + rnd() * 0.25);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rnd() - 0.5) * 3, y + H * (0.18 + rnd() * 0.15));
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.stroke();
  if (moss) for (let i = 0; i < 5; i++) dab(ctx, fx + (rnd() - 0.5) * W * 0.6, fy - H * (0.7 + rnd() * 0.2), 1.3, INK, 0.75, 1);
  if (season === 'winter') dab(ctx, fx, fy - H * 0.85, W * 0.38, SNOW, 0.85, 0.3);
}

function swordProp(ctx, rnd, fx, fy, H) {
  const lean = (rnd() - 0.5) * H * 0.5;
  const tx = fx + lean;
  const ty = fy - H;
  line(ctx, [[fx, fy], [tx, ty]], 1.6, rgba([70, 66, 60], 0.95));
  line(ctx, [[fx + lean * 0.2 - 4, fy - H * 0.78], [fx + lean * 0.2 + 4, fy - H * 0.8]], 1.6, rgba(INK, 0.9));
  line(ctx, [[fx, fy], [fx + lean * 0.12, fy - H * 0.55]], 0.8, rgba([150, 90, 60], 0.5));
  shadow(ctx, fx, fy, 5, 2);
}

function pillarProp(ctx, rnd, fx, fy, H) {
  shadow(ctx, fx, fy, 12, 4, 0.25);
  const w = 12;
  ctx.fillStyle = rgba(STONE, 0.95);
  ctx.beginPath();
  ctx.moveTo(fx - w / 2, fy);
  ctx.lineTo(fx - w / 2, fy - H * 0.7);
  for (let i = 0; i <= 4; i++) ctx.lineTo(fx - w / 2 + (w * i) / 4, fy - H * (0.7 + rnd() * 0.3));
  ctx.lineTo(fx + w / 2, fy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  for (let i = 0; i < 3; i++) line(ctx, [[fx - w / 2 + 3 + i * 3, fy - 2], [fx - w / 2 + 3 + i * 3, fy - H * 0.6]], 0.5, rgba(INK, 0.3));
}

function bonesProp(ctx, rnd, fx, fy) {
  ctx.strokeStyle = rgba([230, 226, 214], 0.95);
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    const x = fx + (rnd() - 0.5) * 16;
    const y = fy - rnd() * 4;
    const a = rnd() * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(a) * 5, y - Math.sin(a) * 2);
    ctx.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 2);
    ctx.stroke();
  }
  dab(ctx, fx + 6, fy - 3, 3, [230, 226, 214], 1, 0.85);
  dab(ctx, fx + 5, fy - 3.5, 0.9, INK, 0.9, 1);
}

function scarecrow(ctx, rnd, fx, fy, H) {
  shadow(ctx, fx, fy, 8, 2.5);
  line(ctx, [[fx, fy], [fx, fy - H * 0.9]], 1.6, rgba(WOOD, 0.95));
  line(ctx, [[fx - H * 0.3, fy - H * 0.62], [fx + H * 0.3, fy - H * 0.6]], 1.4, rgba(WOOD, 0.95));
  ctx.fillStyle = rgba([150, 120, 90], 0.9);
  ctx.fillRect(fx - 5, fy - H * 0.66, 10, H * 0.3);
  dab(ctx, fx, fy - H * 0.84, 4, [214, 196, 160], 1, 1);
  ctx.fillStyle = rgba(STRAW, 0.95);
  ctx.beginPath();
  ctx.moveTo(fx - 9, fy - H * 0.86);
  ctx.lineTo(fx, fy - H * 1.02);
  ctx.lineTo(fx + 9, fy - H * 0.86);
  ctx.closePath();
  ctx.fill();
}

// ── the desert's (西漠) ──

/** A dead 胡楊: 死而千年不倒 — a bare, silvered trunk, twisted, its limbs broken off short. */
function deadPoplar(ctx, rnd, fx, fy, H, season) {
  shadow(ctx, fx, fy, H * 0.24, H * 0.06);
  const grey = [134, 124, 108];
  const lean = (rnd() - 0.5) * H * 0.34;
  const top = [fx + lean, fy - H * (0.55 + rnd() * 0.15)];
  stroke(ctx, fx, fy, fx + lean * 0.15 + (rnd() - 0.5) * 8, fy - H * 0.3, top[0], top[1], H * 0.13, H * 0.05, rgba(grey, 0.96));
  stroke(ctx, fx + H * 0.03, fy, fx + lean * 0.2, fy - H * 0.3, top[0] + 2, top[1], H * 0.05, H * 0.02, rgba(INK, 0.55));
  for (let i = 0; i < 3; i++) {
    const t = 0.35 + rnd() * 0.5;
    const bx = fx + lean * t;
    const by = fy - (fy - top[1]) * t;
    const a = -Math.PI / 2 + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7);
    const len = H * (0.1 + rnd() * 0.14);
    stroke(ctx, bx, by, bx + Math.cos(a) * len * 0.5, by + Math.sin(a) * len * 0.5, bx + Math.cos(a) * len, by + Math.sin(a) * len, H * 0.045, H * 0.03, rgba(grey, 0.95));
    // broken off: a blunt dark end
    dab(ctx, bx + Math.cos(a) * len, by + Math.sin(a) * len, H * 0.016, INK, 0.7, 1);
  }
  // a split down the trunk
  line(ctx, [[fx + lean * 0.1, fy - H * 0.08], [fx + lean * 0.25, fy - H * 0.26], [fx + lean * 0.32, fy - H * 0.34]], 0.8, rgba(INK, 0.6));
  if (season === 'winter') dab(ctx, top[0], top[1] - 1, H * 0.05, SNOW, 0.6, 0.4);
}

/** 紅柳: a shrub of thin red stems and feathery grey-green, pink with plumes in summer and autumn. */
function tamarisk(ctx, rnd, fx, fy, H, season) {
  shadow(ctx, fx, fy, H * 0.55, H * 0.13);
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 + (rnd() - 0.5) * 1.7;
    const len = H * (0.55 + rnd() * 0.45);
    const x = fx + (rnd() - 0.5) * H * 0.2;
    stroke(ctx, x, fy, x + Math.cos(a) * len * 0.4, fy + Math.sin(a) * len * 0.5, x + Math.cos(a) * len, fy + Math.sin(a) * len, 1.6, 0.4, rgba([136, 66, 52], 0.85));
  }
  const plume = season === 'summer' || season === 'autumn' ? [218, 144, 166] : season === 'winter' ? [150, 132, 122] : [158, 172, 144];
  const green = season === 'winter' ? [138, 130, 120] : [140, 156, 126];
  for (let i = 0; i < 18; i++) dab(ctx, fx + (rnd() - 0.5) * H * 0.95, fy - H * (0.42 + rnd() * 0.55), H * (0.07 + rnd() * 0.05), rnd() < 0.45 ? plume : green, 0.6, 0.7);
  for (let i = 0; i < 16; i++) dab(ctx, fx + (rnd() - 0.5) * H, fy - H * (0.4 + rnd() * 0.6), H * 0.02, INK, 0.35, 0.6);
}

/** 駱駝刺: a low, spiny clump. */
function camelThorn(ctx, rnd, fx, fy, H, season) {
  const col = season === 'winter' ? [140, 128, 110] : season === 'autumn' ? [168, 136, 82] : [118, 138, 94];
  for (let i = 0; i < 10; i++) {
    const x = fx + (rnd() - 0.5) * H * 1.4;
    const lean = (rnd() - 0.5) * H * 0.9;
    const h = H * (0.45 + rnd() * 0.55);
    stroke(ctx, x, fy, x + lean * 0.4, fy - h * 0.5, x + lean, fy - h, 1.3, 0.2, rgba(rnd() < 0.4 ? INK : col, 0.72));
  }
  ctx.strokeStyle = rgba(INK, 0.5);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const x = fx + (rnd() - 0.5) * H * 1.3;
    const y = fy - rnd() * H * 0.8;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rnd() - 0.5) * 3, y - 2);
  }
  ctx.stroke();
}

/** What is left of a mud-brick wall: a broken block, its courses showing, sand drifted against its foot. */
function ruinChunk(ctx, rnd, fx, fy) {
  shadow(ctx, fx, fy, 18, 4, 0.22);
  const w = 24 + rnd() * 12;
  const h = 12 + rnd() * 13;
  const x0 = fx - w / 2;
  const pts = [[x0, fy], [x0, fy - h * (0.5 + rnd() * 0.4)]];
  for (let k = 1; k < 5; k++) pts.push([x0 + (w * k) / 5 + (rnd() - 0.5) * 3, fy - h * (0.55 + rnd() * 0.45)]);
  pts.push([x0 + w, fy - h * (0.3 + rnd() * 0.5)], [x0 + w, fy]);
  ctx.fillStyle = rgba(MUD, 0.97);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = rgba(MUD_DARK, 0.7);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let y = fy - 4, k = 0; y > fy - h - 2; y -= 4, k++) {
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + w, y);
    for (let x = x0 + (k % 2 ? 3 : 0); x < x0 + w; x += 7) {
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 4);
    }
  }
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = rgba(INK, 0.75);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  // the sand drifted against it
  dab(ctx, fx + (rnd() - 0.5) * 6, fy, w * 0.6, SAND, 0.95, 0.2);
}

/** (3.1) A plant painted leaf by leaf (trees.js), its shadow under it where the picture is flat. */
const plant = (kind, fx, fy, H, sx, sy, a) => (c, r, s, v) => {
  shadow(c, fx, fy, H * sx, H * sy, a);
  TREES[kind](c, r, fx, fy, H, s, v);
};

const DECOR = {
  pine: { w: 84, h: 110, fx: 42, fy: 106, draw: plant('pine', 42, 106, 96, 0.22, 0.07) },
  leaf: { w: 92, h: 98, fx: 46, fy: 93, draw: plant('leaf', 46, 93, 86, 0.3, 0.08) },
  dark: { w: 116, h: 134, fx: 58, fy: 127, draw: plant('dark', 58, 127, 118, 0.3, 0.08, 0.3) },
  dead: { w: 68, h: 82, fx: 34, fy: 78, draw: plant('dead', 34, 78, 74, 0.22, 0.06) },
  bamboo: { w: 76, h: 110, fx: 38, fy: 105, draw: plant('bamboo', 38, 105, 94, 0.25, 0.06) },
  willow: { w: 90, h: 94, fx: 45, fy: 89, draw: plant('willow', 45, 89, 86, 0.3, 0.08) },
  bush: { w: 58, h: 32, fx: 29, fy: 29, draw: plant('bush', 29, 29, 21, 0.7, 0.2) },
  tuft: { w: 28, h: 20, fx: 14, fy: 18, draw: (c, r, s, v) => TREES.tuft(c, r, 14, 18, 15, s, v) },
  reed: { w: 38, h: 42, fx: 19, fy: 39, draw: (c, r, s) => TREES.reed(c, r, 19, 39, 31, s) },
  rock: { w: 40, h: 28, fx: 20, fy: 25, draw: (c, r, s) => rockLump(c, r, 20, 25, 34, 20, s) },
  sword: { w: 30, h: 34, fx: 15, fy: 31, draw: (c, r) => swordProp(c, r, 15, 31, 26) },
  pillar: { w: 30, h: 50, fx: 15, fy: 47, draw: (c, r) => pillarProp(c, r, 15, 47, 42) },
  bones: { w: 30, h: 12, fx: 15, fy: 10, draw: (c, r) => bonesProp(c, r, 13, 10) },
  scarecrow: { w: 40, h: 48, fx: 20, fy: 45, draw: (c, r) => scarecrow(c, r, 20, 45, 42) },
  poplar: { w: 88, h: 100, fx: 44, fy: 96, draw: plant('poplar', 44, 96, 88, 0.32, 0.08) },
  deadpoplar: { w: 64, h: 80, fx: 32, fy: 76, draw: (c, r, s) => deadPoplar(c, r, 32, 76, 70, s) },
  tamarisk: { w: 48, h: 46, fx: 24, fy: 43, draw: (c, r, s) => tamarisk(c, r, 24, 43, 36, s) },
  thorn: { w: 28, h: 16, fx: 14, fy: 14, draw: (c, r, s) => camelThorn(c, r, 14, 14, 11, s) },
  ruin: { w: 48, h: 34, fx: 24, fy: 30, draw: (c, r) => ruinChunk(c, r, 24, 30) },
};
/** How fine the plants are painted: points of the picture to one step of the world. */
const PLANT_RES = 3;

/** A tree, rock or prop (8 variants each, per season). */
export function decorSprite(kind, v, season) {
  const d = DECOR[kind] || DECOR.bush;
  return bake(`d:${kind}:${v}:${season}`, d.w, d.h, d.fx, d.fy, (ctx, rnd) => d.draw(ctx, rnd, season, v), PLANT_RES);
}

// ── mountains ──

/**
 * A mountain in the old-map manner: a silhouette with one to three peaks,
 * ink fading towards the foot, dry strokes, moss dots, snow in winter.
 */
function mountain(ctx, rnd, W, H, season, v) {
  const peaks = [];
  const n = 1 + (v % 3);
  for (let i = 0; i < n; i++) {
    const px = W * (0.22 + (n === 1 ? 0.28 : (i / (n - 1)) * 0.56) + (rnd() - 0.5) * 0.08);
    const ph = H * (i === Math.floor(n / 2) ? 0.92 : 0.55 + rnd() * 0.3);
    const pw = W * (n === 1 ? 0.5 : 0.32 + rnd() * 0.1);
    peaks.push([px, ph, pw]);
  }
  // the flanks must come down to the ground before the sprite's edge
  const edge = (x) => {
    const e = Math.min(x, W - x) / (W * 0.2);
    return e >= 1 ? 1 : e <= 0 ? 0 : e * e * (3 - 2 * e);
  };
  const top = (x) => {
    let y = 0;
    for (const [px, ph, pw] of peaks) {
      const u = Math.abs(x - px) / pw;
      if (u < 1) y = Math.max(y, ph * Math.pow(1 - u, 1.25));
    }
    return y * edge(x);
  };
  const pts = [];
  for (let x = 2; x <= W - 2; x += 3) {
    const bump = (Math.sin(x * 0.19 + v) + Math.sin(x * 0.07 + v * 3)) * H * 0.012;
    pts.push([x, H - Math.max(0, top(x) + bump)]);
  }
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(2, H);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(W - 2, H);
  ctx.closePath();
  const minY = Math.min(...pts.map((p) => p[1]));
  const g = ctx.createLinearGradient(0, minY, 0, H);
  g.addColorStop(0, rgba(INK, 0.78));
  g.addColorStop(0.5, rgba(INK, 0.5));
  g.addColorStop(1, rgba(INK, 0.3));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  // seasonal wash on the lower slopes
  const tint = { spring: [96, 140, 96, 0.22], summer: [64, 110, 92, 0.24], autumn: [170, 110, 60, 0.26], winter: [200, 204, 210, 0.2] }[season];
  const tg = ctx.createLinearGradient(0, minY, 0, H);
  tg.addColorStop(0, rgba(tint, 0));
  tg.addColorStop(0.6, rgba(tint, tint[3]));
  tg.addColorStop(1, rgba(tint, tint[3] * 0.6));
  ctx.fillStyle = tg;
  ctx.fillRect(0, minY, W, H - minY);
  // 皴: dry strokes running down the slopes
  for (let i = 0; i < 120; i++) {
    const x = 6 + rnd() * (W - 12);
    const ty = H - top(x);
    const y = ty + rnd() * (H - ty) * 0.75;
    const len = 4 + rnd() * 12;
    const slope = (top(x - 3) - top(x + 3)) / 6;
    ctx.strokeStyle = rgba(INK, 0.18 + rnd() * 0.35);
    ctx.lineWidth = 0.5 + rnd() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + slope * len * 0.4, y + len * 0.5, x + slope * len, y + len);
    ctx.stroke();
  }
  // inner ridges from each peak
  for (const [px, ph] of peaks) {
    for (const s of [-1, 1]) {
      ctx.strokeStyle = rgba(INK, 0.35);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, H - ph + 2);
      ctx.quadraticCurveTo(px + s * W * 0.04, H - ph * 0.55, px + s * W * (0.08 + rnd() * 0.06), H - ph * 0.15);
      ctx.stroke();
    }
  }
  if (season === 'winter') {
    for (const [px, ph, pw] of peaks) {
      ctx.fillStyle = rgba(SNOW, 0.92);
      ctx.beginPath();
      ctx.moveTo(px - pw * 0.42, H - ph * 0.62);
      for (let x = px - pw * 0.42; x <= px + pw * 0.42; x += 3) ctx.lineTo(x, H - top(x) - 1);
      ctx.lineTo(px + pw * 0.42, H - ph * 0.62);
      for (let x = px + pw * 0.42; x >= px - pw * 0.42; x -= 6) ctx.lineTo(x, H - ph * (0.66 + 0.06 * Math.sin(x)));
      ctx.closePath();
      ctx.fill();
    }
  }
  // the foot dissolves into the ground
  ctx.globalCompositeOperation = 'destination-out';
  const fg = ctx.createLinearGradient(0, H - H * 0.22, 0, H);
  fg.addColorStop(0, 'rgba(0,0,0,0)');
  fg.addColorStop(1, 'rgba(0,0,0,0.85)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, H - H * 0.22, W, H * 0.22);
  ctx.restore();
  // the ridge line, brushed
  for (let i = 1; i < pts.length; i++) {
    ctx.strokeStyle = rgba(INK, 0.9);
    ctx.lineWidth = 0.8 + 1.8 * Math.abs(Math.sin(i * 0.13 + v));
    ctx.beginPath();
    ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
    ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }
  // moss dots and little pines along the ridge
  for (let i = 0; i < 26; i++) {
    const p = pts[Math.floor(rnd() * pts.length)];
    if (H - p[1] < H * 0.2) continue;
    dab(ctx, p[0] + (rnd() - 0.5) * 4, p[1] + 2 + rnd() * 6, 1.2 + rnd() * 1.4, INK, 0.75, 0.7);
  }
  for (let i = 0; i < 3; i++) {
    const p = pts[Math.floor((0.2 + rnd() * 0.6) * pts.length)];
    pineTree(ctx, rnd, p[0], p[1] + 6, 14 + rnd() * 8, season, 0.9);
  }
}

function cliffFace(ctx, rnd, W, H, season, tall) {
  const pts = [];
  const steps = 10;
  const inset = W * 0.08;
  // top edge, roughly flat
  for (let i = 0; i <= steps; i++) pts.push([inset + ((W - 2 * inset) * i) / steps, H * (tall ? 0.04 : 0.12) + rnd() * H * 0.08]);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(2, H);
  ctx.lineTo(inset * 0.5, pts[0][1] + H * 0.1);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(W - inset * 0.5, pts[steps][1] + H * 0.1);
  ctx.lineTo(W - 2, H);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, rgba(INK, 0.55));
  g.addColorStop(0.35, rgba(INK, 0.72));
  g.addColorStop(1, rgba(INK, 0.4));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  // 披麻皴: long vertical strokes
  for (let i = 0; i < (tall ? 160 : 60); i++) {
    const x = rnd() * W;
    const y = H * 0.1 + rnd() * H * 0.8;
    const len = H * (0.08 + rnd() * 0.2);
    ctx.strokeStyle = rgba(INK, 0.2 + rnd() * 0.45);
    ctx.lineWidth = 0.6 + rnd() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (rnd() - 0.5) * 4, y + len * 0.5, x + (rnd() - 0.5) * 6, y + len);
    ctx.stroke();
  }
  // lit top face
  ctx.fillStyle = rgba(season === 'winter' ? SNOW : [150, 160, 120], season === 'winter' ? 0.85 : 0.35);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts) ctx.lineTo(x, y + 2);
  for (let i = steps; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1] + H * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  const fg = ctx.createLinearGradient(0, H * 0.85, 0, H);
  fg.addColorStop(0, 'rgba(0,0,0,0)');
  fg.addColorStop(1, 'rgba(0,0,0,0.7)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, H * 0.85, W, H * 0.15);
  ctx.restore();
  line(ctx, pts, tall ? 2.4 : 1.6, rgba(INK, 0.9));
  for (let i = 0; i < (tall ? 3 : 1); i++) {
    const p = pts[1 + Math.floor(rnd() * (steps - 1))];
    pineTree(ctx, rnd, p[0], p[1] + 3, tall ? 34 + rnd() * 16 : 16, season, 0.95);
  }
}

/** Mountains and cliffs (from terrain.js's list). */
export function mountainSprite(kind, v, season) {
  if (kind === 'cliff') return bake(`m:cliff:${v % 6}:${season}`, 120, 110, 60, 104, (ctx, rnd) => cliffFace(ctx, rnd, 120, 110, season, false));
  if (kind === 'bigcliff') return bake(`m:big:${season}`, 380, 300, 190, 294, (ctx, rnd) => cliffFace(ctx, rnd, 380, 300, season, true));
  return bake(`m:mount:${v % 12}:${season}`, 260, 230, 130, 226, (ctx, rnd) => mountain(ctx, rnd, 260, 230, season, v % 12));
}

// ── buildings ──

/** Roof seen from above-front: an eave line, a ridge further back, tiles between. */
function roofShape(ctx, x0, x1, eaveY, depth, color, o = {}) {
  const w = x1 - x0;
  const ov = o.overhang ?? w * 0.1;
  const lift = o.lift ?? 5;
  const ridgeY = eaveY - depth;
  const inset = o.inset ?? w * 0.14;
  ctx.fillStyle = rgba(color, 0.96);
  ctx.beginPath();
  ctx.moveTo(x0 - ov, eaveY - lift);
  ctx.quadraticCurveTo(x0 - ov * 0.3, eaveY + 1, x0 + w * 0.12, eaveY + 1.5);
  ctx.lineTo(x1 - w * 0.12, eaveY + 1.5);
  ctx.quadraticCurveTo(x1 + ov * 0.3, eaveY + 1, x1 + ov, eaveY - lift);
  ctx.lineTo(x1 - inset, ridgeY);
  ctx.lineTo(x0 + inset, ridgeY);
  ctx.closePath();
  ctx.fill();
  // shading: darker towards the ridge
  const g = ctx.createLinearGradient(0, ridgeY, 0, eaveY);
  g.addColorStop(0, rgba(INK, 0.32));
  g.addColorStop(1, rgba(INK, 0.04));
  ctx.fillStyle = g;
  ctx.fill();
  // tile rows
  if (!o.straw) {
    ctx.strokeStyle = rgba(INK, 0.28);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    const n = Math.max(4, Math.floor(w / 5));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      ctx.moveTo(x0 - ov * 0.6 + (w + ov * 1.2) * t, eaveY);
      ctx.lineTo(x0 + inset + (w - 2 * inset) * t, ridgeY + 1);
    }
    ctx.stroke();
  } else {
    ctx.strokeStyle = rgba([120, 96, 56], 0.5);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const y = ridgeY + ((eaveY - ridgeY) * (k + 1)) / 5;
      ctx.moveTo(x0 + inset * (1 - (k + 1) / 5) - 2, y);
      ctx.lineTo(x1 - inset * (1 - (k + 1) / 5) + 2, y);
    }
    ctx.stroke();
  }
  if (o.snow) {
    ctx.fillStyle = rgba(SNOW, 0.82);
    ctx.beginPath();
    ctx.moveTo(x0 + inset, ridgeY + 1);
    ctx.lineTo(x1 - inset, ridgeY + 1);
    ctx.lineTo(x1 - w * 0.06, eaveY - depth * 0.25);
    ctx.lineTo(x0 + w * 0.06, eaveY - depth * 0.25);
    ctx.closePath();
    ctx.fill();
  }
  // eave and ridge lines
  ctx.strokeStyle = rgba(INK, 0.9);
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x0 - ov, eaveY - lift);
  ctx.quadraticCurveTo(x0 - ov * 0.3, eaveY + 1, x0 + w * 0.12, eaveY + 1.5);
  ctx.lineTo(x1 - w * 0.12, eaveY + 1.5);
  ctx.quadraticCurveTo(x1 + ov * 0.3, eaveY + 1, x1 + ov, eaveY - lift);
  ctx.stroke();
  ctx.lineWidth = o.straw ? 1.4 : 2.4;
  ctx.beginPath();
  ctx.moveTo(x0 + inset - 3, ridgeY - (o.straw ? 0 : 2.5));
  ctx.lineTo(x0 + inset, ridgeY);
  ctx.lineTo(x1 - inset, ridgeY);
  ctx.lineTo(x1 - inset + 3, ridgeY - (o.straw ? 0 : 2.5));
  ctx.stroke();
  if (o.ornament) {
    for (const s of [-1, 1]) {
      const x = s < 0 ? x0 + inset - 3 : x1 - inset + 3;
      ctx.fillStyle = rgba(o.ornament, 0.95);
      ctx.beginPath();
      ctx.arc(x, ridgeY - 4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function wall(ctx, x0, x1, top, base, color = PLASTER) {
  ctx.fillStyle = rgba(color, 0.98);
  ctx.fillRect(x0, top, x1 - x0, base - top);
  ctx.strokeStyle = rgba(INK, 0.75);
  ctx.lineWidth = 0.9;
  ctx.strokeRect(x0, top, x1 - x0, base - top);
}

function pillars(ctx, x0, x1, top, base, n, color = WOOD) {
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    line(ctx, [[x, top], [x, base]], 1.6, rgba(color, 0.95));
  }
  line(ctx, [[x0, top + 1.5], [x1, top + 1.5]], 1.6, rgba(color, 0.9));
}

function door(ctx, x, base, w, h, color = WOOD) {
  ctx.fillStyle = rgba(color, 0.95);
  ctx.fillRect(x - w / 2, base - h, w, h);
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x - w / 2, base - h, w, h);
  line(ctx, [[x, base - h], [x, base]], 0.6, rgba(INK, 0.6));
}

function lattice(ctx, x, y, w, h) {
  ctx.fillStyle = rgba([212, 200, 170], 0.95);
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = rgba(WOOD, 0.85);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let i = 1; i < 3; i++) {
    ctx.moveTo(x + (w * i) / 3, y);
    ctx.lineTo(x + (w * i) / 3, y + h);
    ctx.moveTo(x, y + (h * i) / 3);
    ctx.lineTo(x + w, y + (h * i) / 3);
  }
  ctx.stroke();
  ctx.strokeRect(x, y, w, h);
}

function lantern(ctx, x, y, r = 2.6) {
  line(ctx, [[x, y - r * 1.8], [x, y - r]], 0.6, rgba(INK, 0.8));
  dab(ctx, x, y, r, RED, 0.95, 1.2);
  line(ctx, [[x - r * 0.6, y + r * 1.1], [x + r * 0.6, y + r * 1.1]], 0.8, rgba(GOLD, 0.9));
}

/** The board with a house's name (plaques.js), at least so wide; a house without one has none. */
function plaque(ctx, x, y, st, least, color = INK, ink = GOLD) {
  const text = boardOf(st);
  if (!text) return;
  const h = 8;
  const w = Math.max(least, [...text].length * 6.4 + 4);
  ctx.fillStyle = rgba(color, 0.95);
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.strokeStyle = rgba(GOLD, 0.8);
  ctx.lineWidth = 0.6;
  ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  if (fontsReady) {
    ctx.fillStyle = rgba(ink, 0.98);
    ctx.font = `700 6.2px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.4);
  }
}

function flag(ctx, x, base, h, text, color = [70, 110, 140]) {
  line(ctx, [[x, base], [x, base - h]], 1.2, rgba(WOOD, 0.95));
  ctx.fillStyle = rgba(color, 0.92);
  ctx.beginPath();
  ctx.moveTo(x, base - h + 1);
  ctx.lineTo(x + 9, base - h + 2);
  ctx.lineTo(x + 8, base - h + 18);
  ctx.lineTo(x + 4.5, base - h + 15);
  ctx.lineTo(x, base - h + 18);
  ctx.closePath();
  ctx.fill();
  if (text && fontsReady) {
    ctx.fillStyle = rgba(PAPER, 0.95);
    ctx.font = `700 6px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 4.5, base - h + 8.5);
  }
}

function stoneBase(ctx, x0, x1, base, h) {
  ctx.fillStyle = rgba(STONE, 0.95);
  ctx.fillRect(x0, base - h, x1 - x0, h);
  ctx.strokeStyle = rgba(INK, 0.6);
  ctx.lineWidth = 0.7;
  ctx.strokeRect(x0, base - h, x1 - x0, h);
  ctx.beginPath();
  for (let x = x0 + 8; x < x1; x += 10) {
    ctx.moveTo(x, base - h);
    ctx.lineTo(x, base);
  }
  ctx.stroke();
}

/**
 * A building on a footprint w×d. Returns its sprite; the foot is the middle
 * of the footprint's front edge.
 */
function buildingSprite(key, st, season) {
  const { h: d, sprite } = st;
  const snow = season === 'winter';
  const tall = { teahouse: 2, auction: 3, tower: 2, bighall: 2, pagoda: 1, beacon: 3, fort: 3, observatory: 2, cairn: 2, minegate: 2, skygate: 3 }[sprite] || 1;
  const wallH = { mansion: 24, house: 17, shop: 20, teahouse: 18, auction: 18, hall: 26, bighall: 28, farmhouse: 15, shrine_small: 11, shrine: 18, hut: 14, tower: 18, teashed: 16, adobe: 18, beacon: 22, fort: 26, ruinwall: 24, observatory: 22, cabin: 15, smithy: 15, yurt: 14, cairn: 18, minegate: 22, skygate: 24, stonehut: 16 }[sprite] || 16;
  const great = sprite === 'bigtree' || sprite === 'bigpoplar';
  // (0.24) a place's own way of building (南嶺's 吊腳樓, up on stilts: taller by its stilts and its second roof)
  const look = st.look && BUILD[`${st.look}_${sprite}`] ? `${st.look}_${sprite}` : null;
  // ((3.1) a gate built across the way is as wide as it is, however small the piece of ground it keeps level)
  const w = look === 'palace_tower' ? 102 : st.w;
  const extraTop = (sprite === 'pagoda' ? 150 : great ? 130 : 0) + (look ? 26 : 0);
  const W = great ? 150 : w * 1.4 + 24;
  const H = wallH * tall + d * 0.95 + 26 + extraTop;
  const fx = W / 2;
  const fy = H - 4;
  return bake(key, W, H, fx, fy, (ctx, rnd) => {
    const x0 = fx - w / 2;
    const x1 = fx + w / 2;
    const base = fy;
    const draw = BUILD[look || sprite];
    if (draw) draw(ctx, rnd, { x0, x1, base, w, d, wallH, snow, fx, season, st });
  }, great ? PLANT_RES : RES);
}

const BUILD = {
  house(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.62, 7, 0.22);
    wall(ctx, b.x0 + 2, b.x1 - 2, b.base - b.wallH, b.base);
    pillars(ctx, b.x0 + 2, b.x1 - 2, b.base - b.wallH, b.base, 3);
    door(ctx, b.fx, b.base, 8, b.wallH * 0.7);
    if (b.w > 55) lattice(ctx, b.x0 + 7, b.base - b.wallH * 0.75, 8, 7);
    roofShape(ctx, b.x0, b.x1, b.base - b.wallH, b.d * 0.72, rnd() < 0.5 ? TILE : [84, 80, 76], { snow: b.snow });
  },
  mansion(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.62, 8, 0.24);
    // courtyard walls either side
    for (const s of [-1, 1]) {
      const wx0 = s < 0 ? b.x0 : b.fx + b.w * 0.26;
      const wx1 = s < 0 ? b.fx - b.w * 0.26 : b.x1;
      wall(ctx, wx0, wx1, b.base - 15, b.base, [226, 220, 204]);
      ctx.fillStyle = rgba(TILE, 0.95);
      ctx.fillRect(wx0 - 1, b.base - 18, wx1 - wx0 + 2, 4);
      if (b.snow) {
        ctx.fillStyle = rgba(SNOW, 0.85);
        ctx.fillRect(wx0 - 1, b.base - 19, wx1 - wx0 + 2, 2);
      }
    }
    // the main hall behind
    const hx0 = b.fx - b.w * 0.34;
    const hx1 = b.fx + b.w * 0.34;
    roofShape(ctx, hx0, hx1, b.base - b.d * 0.5, b.d * 0.42, TILE, { snow: b.snow, ornament: GOLD });
    // gatehouse in front
    const gx0 = b.fx - b.w * 0.24;
    const gx1 = b.fx + b.w * 0.24;
    stoneBase(ctx, gx0 - 3, gx1 + 3, b.base, 4);
    wall(ctx, gx0, gx1, b.base - 4 - b.wallH, b.base - 4);
    pillars(ctx, gx0, gx1, b.base - 4 - b.wallH, b.base - 4, 4, [140, 48, 36]);
    door(ctx, b.fx, b.base - 4, 16, b.wallH * 0.78, [140, 48, 36]);
    for (const s of [-1, 1]) dab(ctx, b.fx + s * 4, b.base - 4 - b.wallH * 0.4, 0.9, GOLD, 1, 1);
    roofShape(ctx, gx0, gx1, b.base - 4 - b.wallH, 22, TILE, { snow: b.snow, ornament: GOLD });
    plaque(ctx, b.fx, b.base - 4 - b.wallH + 6, b.st, 16);
    lantern(ctx, gx0 + 4, b.base - 4 - b.wallH + 10);
    lantern(ctx, gx1 - 4, b.base - 4 - b.wallH + 10);
  },
  shop(ctx, rnd, b) {
    BUILD.house(ctx, rnd, b);
    plaque(ctx, b.fx, b.base - b.wallH + 4, b.st, Math.min(28, b.w * 0.42));
    flag(ctx, b.x1 + 3, b.base, 40, clothOf(b.st));
  },
  teahouse(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.62, 8, 0.22);
    wall(ctx, b.x0 + 2, b.x1 - 2, b.base - b.wallH, b.base);
    pillars(ctx, b.x0 + 2, b.x1 - 2, b.base - b.wallH, b.base, 5, [140, 52, 40]);
    door(ctx, b.fx, b.base, 12, b.wallH * 0.75);
    lattice(ctx, b.x0 + 8, b.base - b.wallH * 0.8, 10, 8);
    lattice(ctx, b.x1 - 18, b.base - b.wallH * 0.8, 10, 8);
    // mid eave, upper floor
    const up = b.base - b.wallH;
    roofShape(ctx, b.x0 - 2, b.x1 + 2, up, 8, TILE, { snow: b.snow, lift: 3 });
    const ux0 = b.x0 + b.w * 0.12;
    const ux1 = b.x1 - b.w * 0.12;
    wall(ctx, ux0, ux1, up - 8 - b.wallH * 0.8, up - 8);
    for (let x = ux0 + 5; x < ux1 - 8; x += 12) lattice(ctx, x, up - 8 - b.wallH * 0.65, 8, 7);
    roofShape(ctx, ux0, ux1, up - 8 - b.wallH * 0.8, b.d * 0.6, TILE, { snow: b.snow, ornament: GOLD });
    plaque(ctx, b.fx, up - 4, b.st, 18);
    lantern(ctx, b.x0 + 2, up + 6);
    lantern(ctx, b.x1 - 2, up + 6);
  },
  auction(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.62, 9, 0.24);
    stoneBase(ctx, b.x0, b.x1, b.base, 5);
    let y = b.base - 5;
    let x0 = b.x0 + 3;
    let x1 = b.x1 - 3;
    for (let k = 0; k < 3; k++) {
      const hh = b.wallH * (k ? 0.85 : 1);
      wall(ctx, x0, x1, y - hh, y);
      pillars(ctx, x0, x1, y - hh, y, 6, [150, 46, 36]);
      if (!k) door(ctx, b.fx, y, 14, hh * 0.78, [150, 46, 36]);
      else for (let x = x0 + 5; x < x1 - 8; x += 11) lattice(ctx, x, y - hh * 0.75, 7, 7);
      roofShape(ctx, x0 - 3, x1 + 3, y - hh, k === 2 ? b.d * 0.55 : 9, TILE, { snow: b.snow, lift: 4, ornament: k === 2 ? GOLD : null });
      y -= hh + 9;
      x0 += b.w * 0.09;
      x1 -= b.w * 0.09;
    }
    plaque(ctx, b.fx, b.base - 5 - b.wallH + 4, b.st, 26, [120, 30, 24]);
    lantern(ctx, b.x0 + 4, b.base - 5 - b.wallH + 10);
    lantern(ctx, b.x1 - 4, b.base - 5 - b.wallH + 10);
  },
  farmhouse(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.62, 7, 0.2);
    wall(ctx, b.x0 + 3, b.x1 - 3, b.base - b.wallH, b.base, [196, 170, 128]);
    door(ctx, b.fx - 6, b.base, 8, b.wallH * 0.75);
    lattice(ctx, b.fx + 6, b.base - b.wallH * 0.75, 8, 6);
    roofShape(ctx, b.x0 - 2, b.x1 + 2, b.base - b.wallH, b.d * 0.9, STRAW, { straw: true, lift: 1, snow: b.snow });
    // a little fence
    ctx.strokeStyle = rgba(WOOD, 0.85);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let x = b.x0 - 8; x <= b.x0 + 8; x += 4) {
      ctx.moveTo(x, b.base + 3);
      ctx.lineTo(x, b.base - 5);
    }
    ctx.moveTo(b.x0 - 9, b.base - 2);
    ctx.lineTo(b.x0 + 9, b.base - 2);
    ctx.stroke();
  },
  hut(ctx, rnd, b) {
    BUILD.farmhouse(ctx, rnd, b);
  },
  /** (0.24) 吊腳樓: up on stilts, a plank deck with a railing, a ladder, plank walls, a steep thatch. */
  stilt_house(ctx, rnd, b, o = {}) {
    const FH = o.fh ?? 10;
    const part = o.part ?? 1;
    const x0 = b.fx - (b.w * part) / 2;
    const x1 = b.fx + (b.w * part) / 2;
    const wallH = (o.wh ?? b.wallH) * 0.95;
    shadow(ctx, b.fx, b.base + 1, b.w * part * 0.62, 7, 0.22);
    // the stilts, and a brace
    const deck = b.base - FH;
    for (let k = 0; k < 4; k++) {
      const x = x0 + 4 + ((x1 - x0 - 8) * k) / 3;
      line(ctx, [[x, b.base + 1], [x, deck]], 1.7, rgba([88, 66, 46], 0.95));
    }
    line(ctx, [[x0 + 4, b.base - 1], [b.fx, deck + 1]], 0.7, rgba([88, 66, 46], 0.8));
    line(ctx, [[x1 - 4, b.base - 1], [b.fx, deck + 1]], 0.7, rgba([88, 66, 46], 0.8));
    // the deck
    ctx.fillStyle = rgba([112, 86, 58], 1);
    ctx.fillRect(x0 - 3, deck - 2.5, x1 - x0 + 6, 2.5);
    ctx.strokeStyle = rgba(INK, 0.7);
    ctx.lineWidth = 0.6;
    ctx.strokeRect(x0 - 3, deck - 2.5, x1 - x0 + 6, 2.5);
    // plank walls
    const top = deck - 2.5 - wallH;
    wall(ctx, x0 + 3, x1 - 3, top, deck - 2.5, [170, 140, 98]);
    ctx.strokeStyle = rgba([96, 72, 48], 0.4);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let x = x0 + 6; x < x1 - 4; x += 3.2) {
      ctx.moveTo(x, top + 1);
      ctx.lineTo(x, deck - 3);
    }
    ctx.stroke();
    door(ctx, b.fx - (x1 - x0) * 0.16, deck - 2.5, 7, wallH * 0.75, [84, 60, 40]);
    if (x1 - x0 > 40) lattice(ctx, b.fx + (x1 - x0) * 0.16, top + wallH * 0.25, 7, 6);
    // the railing along the deck
    ctx.strokeStyle = rgba([88, 66, 46], 0.9);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x0 - 3, deck - 6.5);
    ctx.lineTo(x1 + 3, deck - 6.5);
    for (let x = x0 + 8; x <= x1 + 2; x += 5) {
      ctx.moveTo(x, deck - 2.5);
      ctx.lineTo(x, deck - 6.5);
    }
    ctx.stroke();
    // the ladder, down from the deck's left end
    ctx.strokeStyle = rgba([88, 66, 46], 0.95);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (const dx of [-2.2, 2.2]) {
      ctx.moveTo(x0 + 2 + dx, deck - 2.5);
      ctx.lineTo(x0 - 3 + dx, b.base + 2);
    }
    for (let k = 1; k <= 3; k++) {
      const t = k / 4;
      const y = deck - 2.5 + (b.base + 2 - deck + 2.5) * t;
      const x = x0 + 2 - 5 * t;
      ctx.moveTo(x - 2.2, y);
      ctx.lineTo(x + 2.2, y);
    }
    ctx.stroke();
    // the thatch: steep, deep over the deck
    roofShape(ctx, x0 - 5, x1 + 5, top, b.d * part * 0.95 + 4, [146, 126, 86], { straw: true, lift: 2, snow: b.snow });
    return { x0, x1, top, deck };
  },
  stilt_hut(ctx, rnd, b) {
    BUILD.stilt_house(ctx, rnd, b, { fh: 8, wh: 12 });
  },
  stilt_shop(ctx, rnd, b) {
    const { top, x1 } = BUILD.stilt_house(ctx, rnd, b);
    plaque(ctx, b.fx, top + 4, b.st, Math.min(28, b.w * 0.42));
    flag(ctx, x1 + 5, b.base, 46, clothOf(b.st));
  },
  stilt_mansion(ctx, rnd, b) {
    // the bamboo fence round the yard behind
    ctx.strokeStyle = rgba([150, 126, 84], 0.9);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let x = b.x0; x <= b.x1; x += 4) {
      if (Math.abs(x - b.fx) < b.w * 0.15) continue;
      ctx.moveTo(x, b.base + 2);
      ctx.lineTo(x, b.base - 7);
    }
    ctx.moveTo(b.x0, b.base - 2);
    ctx.lineTo(b.fx - b.w * 0.15, b.base - 2);
    ctx.moveTo(b.fx + b.w * 0.15, b.base - 2);
    ctx.lineTo(b.x1, b.base - 2);
    ctx.stroke();
    const { top, x0, x1 } = BUILD.stilt_house(ctx, rnd, { ...b, base: b.base - 6 }, { fh: 11, wh: 22, part: 0.62 });
    // the second roof over the middle
    const ux0 = b.fx - (x1 - x0) * 0.22;
    const ux1 = b.fx + (x1 - x0) * 0.22;
    const uTop = top - b.d * 0.42 - 8;
    wall(ctx, ux0, ux1, uTop, uTop + 9, [170, 140, 98]);
    roofShape(ctx, ux0 - 4, ux1 + 4, uTop, b.d * 0.3, [140, 120, 82], { straw: true, lift: 3, snow: b.snow });
    plaque(ctx, b.fx, top + 4, b.st, 16);
  },
  shrine_small(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.6, 5, 0.2);
    stoneBase(ctx, b.x0 + 4, b.x1 - 4, b.base, 3);
    wall(ctx, b.x0 + 8, b.x1 - 8, b.base - 3 - b.wallH, b.base - 3, [210, 196, 170]);
    door(ctx, b.fx, b.base - 3, 7, b.wallH * 0.75, [60, 40, 30]);
    roofShape(ctx, b.x0 + 3, b.x1 - 3, b.base - 3 - b.wallH, b.d * 0.6, TILE_RED, { snow: b.snow, lift: 4 });
    // incense burner
    dab(ctx, b.fx, b.base + 4, 3, INK, 0.7, 0.6);
    line(ctx, [[b.fx - 1, b.base + 2], [b.fx - 2, b.base - 6]], 0.4, rgba(INK, 0.4));
    line(ctx, [[b.fx + 1, b.base + 2], [b.fx + 2, b.base - 7]], 0.4, rgba(INK, 0.4));
  },
  shrine(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.62, 7, 0.24);
    stoneBase(ctx, b.x0 + 2, b.x1 - 2, b.base, 4);
    wall(ctx, b.x0 + 6, b.x1 - 6, b.base - 4 - b.wallH, b.base - 4, [204, 190, 166]);
    pillars(ctx, b.x0 + 6, b.x1 - 6, b.base - 4 - b.wallH, b.base - 4, 3, [150, 70, 56]);
    // one door panel left, hanging
    ctx.fillStyle = rgba(WOOD, 0.95);
    ctx.save();
    ctx.translate(b.fx - 6, b.base - 4);
    ctx.rotate(-0.12);
    ctx.fillRect(0, -b.wallH * 0.72, 6, b.wallH * 0.72);
    ctx.restore();
    ctx.fillStyle = rgba(INK, 0.85);
    ctx.fillRect(b.fx, b.base - 4 - b.wallH * 0.72, 6, b.wallH * 0.72);
    roofShape(ctx, b.x0, b.x1, b.base - 4 - b.wallH, b.d * 0.7, TILE_RED, { snow: b.snow, lift: 5 });
    // missing tiles
    for (let i = 0; i < 3; i++) dab(ctx, b.x0 + b.w * (0.3 + rnd() * 0.4), b.base - 4 - b.wallH - b.d * (0.2 + rnd() * 0.3), 3, INK, 0.7, 0.5);
    plaque(ctx, b.fx, b.base - 4 - b.wallH + 4, b.st, 18, [90, 40, 30]);
  },
  hall(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.64, 9, 0.26);
    stoneBase(ctx, b.x0, b.x1, b.base, 6);
    // steps
    ctx.fillStyle = rgba([180, 174, 162], 1);
    ctx.fillRect(b.fx - 9, b.base - 6, 18, 6);
    wall(ctx, b.x0 + 6, b.x1 - 6, b.base - 6 - b.wallH, b.base - 6, [214, 182, 130]);
    pillars(ctx, b.x0 + 6, b.x1 - 6, b.base - 6 - b.wallH, b.base - 6, 6, [156, 50, 38]);
    door(ctx, b.fx, b.base - 6, 14, b.wallH * 0.75, [130, 46, 34]);
    lattice(ctx, b.x0 + 14, b.base - 6 - b.wallH * 0.72, 10, 10);
    lattice(ctx, b.x1 - 24, b.base - 6 - b.wallH * 0.72, 10, 10);
    roofShape(ctx, b.x0 - 4, b.x1 + 4, b.base - 6 - b.wallH, b.d * 0.85, TILE, { snow: b.snow, lift: 7, ornament: GOLD });
    plaque(ctx, b.fx, b.base - 6 - b.wallH + 5, b.st, 22);
  },
  bighall(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.66, 10, 0.28);
    stoneBase(ctx, b.x0 - 6, b.x1 + 6, b.base, 10);
    ctx.fillStyle = rgba([226, 222, 212], 1);
    ctx.fillRect(b.fx - 14, b.base - 10, 28, 10);
    ctx.strokeStyle = rgba(INK, 0.4);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let y = b.base - 8; y < b.base; y += 2.5) {
      ctx.moveTo(b.fx - 14, y);
      ctx.lineTo(b.fx + 14, y);
    }
    ctx.stroke();
    const top = b.base - 10 - b.wallH;
    wall(ctx, b.x0 + 4, b.x1 - 4, top, b.base - 10, [222, 196, 150]);
    pillars(ctx, b.x0 + 4, b.x1 - 4, top, b.base - 10, 8, [160, 46, 36]);
    door(ctx, b.fx, b.base - 10, 18, b.wallH * 0.8, [140, 40, 30]);
    roofShape(ctx, b.x0 - 6, b.x1 + 6, top, 12, TILE, { snow: b.snow, lift: 6 });
    const ux0 = b.x0 + b.w * 0.14;
    const ux1 = b.x1 - b.w * 0.14;
    wall(ctx, ux0, ux1, top - 12 - 14, top - 12, [222, 196, 150]);
    pillars(ctx, ux0, ux1, top - 26, top - 12, 6, [160, 46, 36]);
    roofShape(ctx, ux0 - 6, ux1 + 6, top - 26, b.d * 0.7, TILE, { snow: b.snow, lift: 9, ornament: GOLD });
    plaque(ctx, b.fx, top - 19, b.st, 24, [40, 50, 70]);
  },
  pagoda(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.8, 7, 0.24);
    stoneBase(ctx, b.x0 - 4, b.x1 + 4, b.base, 5);
    let y = b.base - 5;
    let half = b.w * 0.5;
    const tiers = 6;
    for (let i = 0; i < tiers; i++) {
      const hh = i ? 12 : 18;
      wall(ctx, b.fx - half * 0.72, b.fx + half * 0.72, y - hh, y, [226, 216, 196]);
      if (!i) door(ctx, b.fx, y, 7, 12, [120, 44, 34]);
      else dab(ctx, b.fx, y - hh * 0.5, 1.8, INK, 0.7, 1.4);
      roofShape(ctx, b.fx - half * 0.9, b.fx + half * 0.9, y - hh, 7, TILE, { snow: b.snow, lift: 4, overhang: half * 0.3 });
      y -= hh + 7;
      half *= 0.86;
    }
    line(ctx, [[b.fx, y + 6], [b.fx, y - 14]], 1.8, rgba(INK, 0.9));
    for (let k = 0; k < 3; k++) dab(ctx, b.fx, y - 2 - k * 4, 2.2 - k * 0.4, GOLD, 0.95, 0.6);
  },
  well(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base, 16, 5, 0.2);
    ctx.fillStyle = rgba(STONE, 1);
    ctx.beginPath();
    ctx.ellipse(b.fx, b.base - 6, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(b.fx - 12, b.base - 6, 24, 6);
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = rgba(INK, 0.85);
    ctx.beginPath();
    ctx.ellipse(b.fx, b.base - 6, 9, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    line(ctx, [[b.fx - 11, b.base - 4], [b.fx - 10, b.base - 26]], 1.4, rgba(WOOD, 1));
    line(ctx, [[b.fx + 11, b.base - 4], [b.fx + 10, b.base - 26]], 1.4, rgba(WOOD, 1));
    line(ctx, [[b.fx - 13, b.base - 25], [b.fx + 13, b.base - 25]], 1.6, rgba(WOOD, 1));
    line(ctx, [[b.fx + 2, b.base - 25], [b.fx + 2, b.base - 12]], 0.5, rgba(INK, 0.8));
    ctx.fillStyle = rgba(WOOD, 1);
    ctx.fillRect(b.fx, b.base - 13, 4, 4);
  },
  tent(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base, b.w * 0.6, 6, 0.22);
    ctx.fillStyle = rgba([150, 120, 86], 0.97);
    ctx.beginPath();
    ctx.moveTo(b.fx - b.w * 0.42, b.base);
    ctx.lineTo(b.fx - 4, b.base - 26);
    ctx.lineTo(b.fx + 4, b.base - 26);
    ctx.lineTo(b.fx + b.w * 0.42, b.base);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.fillStyle = rgba(INK, 0.8);
    ctx.beginPath();
    ctx.moveTo(b.fx - 6, b.base);
    ctx.lineTo(b.fx, b.base - 18);
    ctx.lineTo(b.fx + 6, b.base);
    ctx.fill();
    // drying rack with a pelt
    line(ctx, [[b.x1 + 6, b.base + 2], [b.x1 + 6, b.base - 22]], 1, rgba(WOOD, 1));
    line(ctx, [[b.x1 + 22, b.base + 2], [b.x1 + 22, b.base - 22]], 1, rgba(WOOD, 1));
    line(ctx, [[b.x1 + 4, b.base - 21], [b.x1 + 24, b.base - 21]], 1, rgba(WOOD, 1));
    dab(ctx, b.x1 + 14, b.base - 13, 7, [140, 110, 80], 0.95, 1.1);
    // the fire ring
    for (let a = 0; a < Math.PI * 2; a += 0.8) dab(ctx, b.x0 - 12 + Math.cos(a) * 6, b.base + 2 + Math.sin(a) * 2.4, 1.8, STONE, 1, 0.8);
    dab(ctx, b.x0 - 12, b.base + 2, 3, INK, 0.8, 0.6);
  },
  stall(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base, b.w * 0.6, 4, 0.16);
    ctx.fillStyle = rgba(WOOD, 0.95);
    ctx.fillRect(b.x0, b.base - 9, b.w, 3);
    line(ctx, [[b.x0 + 2, b.base - 6], [b.x0 + 2, b.base]], 1.1, rgba(WOOD, 1));
    line(ctx, [[b.x1 - 2, b.base - 6], [b.x1 - 2, b.base]], 1.1, rgba(WOOD, 1));
    for (let i = 0; i < 6; i++) dab(ctx, b.x0 + 4 + rnd() * (b.w - 8), b.base - 10.5, 1.6, [[170, 80, 60], [200, 180, 120], [90, 120, 90]][i % 3], 0.95, 0.8);
    // awning
    line(ctx, [[b.x0, b.base - 9], [b.x0, b.base - 26]], 1, rgba(WOOD, 1));
    line(ctx, [[b.x1, b.base - 9], [b.x1, b.base - 26]], 1, rgba(WOOD, 1));
    const col = [[70, 100, 130], [160, 70, 56], [190, 170, 120]][Math.floor(rnd() * 3)];
    ctx.fillStyle = rgba(col, 0.92);
    ctx.beginPath();
    ctx.moveTo(b.x0 - 3, b.base - 24);
    ctx.lineTo(b.x1 + 3, b.base - 24);
    ctx.lineTo(b.x1 + 1, b.base - 31);
    ctx.lineTo(b.x0 - 1, b.base - 31);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.6);
    ctx.lineWidth = 0.6;
    ctx.stroke();
  },
  tower(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base, b.w * 0.7, 5, 0.22);
    stoneBase(ctx, b.x0 - 3, b.x1 + 3, b.base, 22);
    wall(ctx, b.x0 + 1, b.x1 - 1, b.base - 22 - 14, b.base - 22, [210, 200, 180]);
    lattice(ctx, b.fx - 4, b.base - 33, 8, 7);
    roofShape(ctx, b.x0 - 3, b.x1 + 3, b.base - 36, 18, TILE, { snow: b.snow, lift: 4 });
  },
  /** (3.1) A palace's own gate (天衍城's 午門): a red terrace with a hall on it, the gateway through it left open — whoever walks there is seen. */
  palace_tower(ctx, rnd, b) {
    const OPEN = 21;
    const red = [158, 62, 48];
    const white = [226, 222, 212];
    const top = b.base - 57;
    for (const s of [-1, 1]) {
      const [x0, x1] = s < 0 ? [b.x0, b.fx - OPEN] : [b.fx + OPEN, b.x1];
      shadow(ctx, (x0 + x1) / 2, b.base + 1, (x1 - x0) * 0.62, 6, 0.24);
      wall(ctx, x0, x1, top, b.base, red);
      stoneBase(ctx, x0 - 1, x1 + 1, b.base, 7);
      // (a leaf of the door, folded back)
      ctx.fillStyle = rgba([112, 34, 26], 1);
      ctx.fillRect(s < 0 ? x1 : x0 - 3, b.base - 44, 3, 44);
      lantern(ctx, b.fx + s * (OPEN + 7), b.base - 32, 3);
    }
    wall(ctx, b.fx - OPEN, b.fx + OPEN, top, b.base - 45, red);
    line(ctx, [[b.fx - OPEN, b.base - 7], [b.fx - OPEN, b.base - 45], [b.fx + OPEN, b.base - 45], [b.fx + OPEN, b.base - 7]], 1.8, rgba(white, 1));
    // the terrace's edge, and its rail
    ctx.fillStyle = rgba(white, 1);
    ctx.fillRect(b.x0 - 2, top - 2.5, b.w + 4, 3);
    for (let x = b.x0; x <= b.x1 + 0.1; x += b.w / 12) ctx.fillRect(x - 0.9, top - 7, 1.8, 5);
    ctx.fillRect(b.x0, top - 6.6, b.w, 1.2);
    // the hall
    const [hx0, hx1, foot] = [b.x0 + 12, b.x1 - 12, top - 2.5];
    wall(ctx, hx0, hx1, foot - 13, foot - 4);
    pillars(ctx, hx0, hx1, foot - 13, foot - 4, 6, [156, 50, 38]);
    roofShape(ctx, hx0 - 2, hx1 + 2, foot - 13, 19, TILE, { snow: b.snow, lift: 6, ornament: GOLD });
    plaque(ctx, b.fx, foot - 11, b.st, 18, [40, 50, 70]);
  },
  paifang(ctx, rnd, b) {
    const posts = [b.x0, b.fx - b.w * 0.18, b.fx + b.w * 0.18, b.x1];
    for (const x of posts) {
      shadow(ctx, x, b.base, 5, 2, 0.25);
      line(ctx, [[x, b.base], [x, b.base - 44]], 3, rgba([150, 48, 38], 1));
      ctx.fillStyle = rgba(STONE, 1);
      ctx.fillRect(x - 3, b.base - 4, 6, 4);
    }
    line(ctx, [[b.x0 - 4, b.base - 36], [b.x1 + 4, b.base - 36]], 2.4, rgba([150, 48, 38], 1));
    line(ctx, [[b.fx - b.w * 0.24, b.base - 46], [b.fx + b.w * 0.24, b.base - 46]], 2.4, rgba([150, 48, 38], 1));
    roofShape(ctx, b.x0 - 6, b.fx - b.w * 0.2, b.base - 38, 6, TILE, { snow: b.snow, lift: 3, inset: 3 });
    roofShape(ctx, b.fx + b.w * 0.2, b.x1 + 6, b.base - 38, 6, TILE, { snow: b.snow, lift: 3, inset: 3 });
    roofShape(ctx, b.fx - b.w * 0.26, b.fx + b.w * 0.26, b.base - 48, 9, TILE, { snow: b.snow, lift: 4, ornament: GOLD });
    plaque(ctx, b.fx, b.base - 41, b.st, 18, [40, 50, 70]);
  },
  stonegate(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base, b.w * 0.62, 8, 0.28);
    for (const s of [-1, 1]) {
      const x = b.fx + s * b.w * 0.32;
      const hgt = s < 0 ? 70 : 46;
      ctx.fillStyle = rgba([128, 124, 116], 1);
      ctx.beginPath();
      ctx.moveTo(x - 9, b.base);
      ctx.lineTo(x - 9, b.base - hgt);
      ctx.lineTo(x - 2, b.base - hgt - 6);
      ctx.lineTo(x + 9, b.base - hgt + 3);
      ctx.lineTo(x + 9, b.base);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.85);
      ctx.lineWidth = 1;
      ctx.stroke();
      for (let k = 0; k < 5; k++) line(ctx, [[x - 6, b.base - 10 - k * 11], [x + 6, b.base - 8 - k * 11]], 0.5, rgba(INK, 0.35));
      // faded runes
      for (let k = 0; k < 4; k++) dab(ctx, x + (rnd() - 0.5) * 8, b.base - 14 - k * 12, 1.4, [90, 120, 170], 0.5, 1);
    }
    // the lintel, fallen and leaning
    ctx.save();
    ctx.translate(b.fx + 8, b.base - 18);
    ctx.rotate(0.38);
    ctx.fillStyle = rgba([120, 116, 108], 1);
    ctx.fillRect(-b.w * 0.36, -6, b.w * 0.72, 12);
    ctx.strokeStyle = rgba(INK, 0.85);
    ctx.strokeRect(-b.w * 0.36, -6, b.w * 0.72, 12);
    ctx.restore();
    for (let i = 0; i < 6; i++) rockLump(ctx, rnd, b.fx + (rnd() - 0.5) * b.w, b.base + 2, 10 + rnd() * 8, 5 + rnd() * 4, b.season, false);
  },
  stele(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base, 12, 3, 0.24);
    ctx.fillStyle = rgba(STONE, 1);
    ctx.fillRect(b.fx - 10, b.base - 6, 20, 6);
    ctx.fillStyle = rgba([136, 132, 124], 1);
    ctx.fillRect(b.fx - 7, b.base - 34, 14, 28);
    ctx.strokeStyle = rgba(INK, 0.85);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(b.fx - 7, b.base - 34, 14, 28);
    ctx.fillStyle = rgba(INK, 0.85);
    ctx.font = `700 7px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    [...(b.st.name || '')].forEach((ch, i) => ctx.fillText(ch, b.fx, b.base - 28 + i * 8));
  },
  torii(ctx, rnd, b) {
    for (const s of [-1, 1]) {
      const x = b.fx + s * b.w * 0.36;
      shadow(ctx, x, b.base, 4, 1.6);
      line(ctx, [[x, b.base], [x, b.base - 34]], 2.4, rgba([164, 60, 44], 0.92));
    }
    line(ctx, [[b.x0 - 6, b.base - 34], [b.x1 + 6, b.base - 36]], 2.6, rgba([164, 60, 44], 0.92));
    line(ctx, [[b.x0, b.base - 27], [b.x1, b.base - 28]], 1.6, rgba([164, 60, 44], 0.85));
    // weathered
    line(ctx, [[b.x0 + 4, b.base - 34], [b.x0 + 14, b.base - 35]], 1.2, rgba(INK, 0.4));
  },
  boat(ctx, rnd, b) {
    ctx.fillStyle = rgba([120, 150, 160], 0.25);
    ctx.beginPath();
    ctx.ellipse(b.fx, b.base, 30, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(WOOD, 0.95);
    ctx.beginPath();
    ctx.moveTo(b.fx - 28, b.base - 6);
    ctx.quadraticCurveTo(b.fx, b.base + 4, b.fx + 28, b.base - 7);
    ctx.quadraticCurveTo(b.fx, b.base - 1, b.fx - 28, b.base - 6);
    ctx.fill();
    ctx.fillStyle = rgba([60, 50, 40], 0.9);
    ctx.beginPath();
    ctx.moveTo(b.fx - 6, b.base - 4);
    ctx.quadraticCurveTo(b.fx + 2, b.base - 15, b.fx + 12, b.base - 5);
    ctx.fill();
    line(ctx, [[b.fx - 18, b.base - 4], [b.fx - 26, b.base - 26]], 0.9, rgba(INK, 0.9));
    // the old ferryman
    dab(ctx, b.fx + 18, b.base - 10, 3, INK, 0.9, 1.2);
    ctx.fillStyle = rgba(STRAW, 1);
    ctx.beginPath();
    ctx.moveTo(b.fx + 12, b.base - 13);
    ctx.lineTo(b.fx + 18, b.base - 18);
    ctx.lineTo(b.fx + 24, b.base - 13);
    ctx.closePath();
    ctx.fill();
  },
  pavilion(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base, b.w * 0.6, 6, 0.22);
    stoneBase(ctx, b.x0 + 2, b.x1 - 2, b.base, 4);
    const top = b.base - 4 - 26;
    for (const t of [0.12, 0.38, 0.62, 0.88]) line(ctx, [[b.x0 + b.w * t, b.base - 4], [b.x0 + b.w * t, top]], 1.8, rgba([160, 52, 40], 1));
    // bench rail
    line(ctx, [[b.x0 + b.w * 0.1, b.base - 11], [b.x1 - b.w * 0.1, b.base - 11]], 1.4, rgba(WOOD, 1));
    // pointed roof
    ctx.fillStyle = rgba(TILE, 0.97);
    ctx.beginPath();
    ctx.moveTo(b.x0 - 10, top + 2);
    ctx.quadraticCurveTo(b.fx, top - 4, b.x1 + 10, top + 2);
    ctx.quadraticCurveTo(b.fx + 6, top - 10, b.fx, top - 28);
    ctx.quadraticCurveTo(b.fx - 6, top - 10, b.x0 - 10, top + 2);
    ctx.fill();
    if (b.snow) dab(ctx, b.fx, top - 10, 12, SNOW, 0.8, 0.6);
    ctx.strokeStyle = rgba(INK, 0.9);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    line(ctx, [[b.fx, top - 28], [b.fx, top - 36]], 1.4, rgba(INK, 0.9));
    dab(ctx, b.fx, top - 36, 2, GOLD, 1, 1);
  },
  // ── the desert's (西漠) ──
  /** 烽燧: a beacon tower of rammed earth, tapering, the rammed layers showing, brushwood stacked on top. */
  beacon(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base, b.w * 0.75, 6, 0.24);
    const top = b.base - 62;
    const hw0 = b.w * 0.5;
    const hw1 = b.w * 0.34;
    ctx.fillStyle = rgba(MUD, 1);
    ctx.beginPath();
    ctx.moveTo(b.fx - hw0, b.base);
    ctx.lineTo(b.fx - hw1, top);
    ctx.lineTo(b.fx + hw1, top);
    ctx.lineTo(b.fx + hw0, b.base);
    ctx.closePath();
    ctx.fill();
    // the shaded side
    ctx.fillStyle = rgba(MUD_DARK, 0.55);
    ctx.beginPath();
    ctx.moveTo(b.fx + hw0 * 0.35, b.base);
    ctx.lineTo(b.fx + hw1 * 0.35, top);
    ctx.lineTo(b.fx + hw1, top);
    ctx.lineTo(b.fx + hw0, b.base);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(MUD_DARK, 0.75);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let y = b.base - 5; y > top; y -= 5) {
      const t = (b.base - y) / (b.base - top);
      const hw = hw0 + (hw1 - hw0) * t;
      ctx.moveTo(b.fx - hw, y);
      ctx.lineTo(b.fx + hw, y);
    }
    ctx.stroke();
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(b.fx - hw0, b.base);
    ctx.lineTo(b.fx - hw1, top);
    ctx.lineTo(b.fx + hw1, top);
    ctx.lineTo(b.fx + hw0, b.base);
    ctx.stroke();
    // a ladder up the side, and the brushwood waiting on top
    line(ctx, [[b.fx - hw0 - 3, b.base], [b.fx - hw1 - 3, top + 4]], 1, rgba(WOOD, 1));
    line(ctx, [[b.fx - hw0 + 3, b.base], [b.fx - hw1 + 3, top + 4]], 1, rgba(WOOD, 1));
    for (let y = b.base - 6; y > top + 6; y -= 6) {
      const t = (b.base - y) / (b.base - top);
      const x = b.fx - hw0 + (hw0 - hw1) * t;
      line(ctx, [[x - 3, y], [x + 3, y]], 0.8, rgba(WOOD, 1));
    }
    for (let k = 0; k < 7; k++) {
      const x = b.fx + (rnd() - 0.5) * hw1 * 1.4;
      line(ctx, [[x, top + 1], [x + (rnd() - 0.5) * 4, top - 7 - rnd() * 4]], 1.1, rgba([96, 70, 44], 0.9));
    }
    if (b.snow) dab(ctx, b.fx, top, hw1, SNOW, 0.8, 0.25);
  },
  /** 土房: a mud-brick house with a flat roof, the ends of its beams showing under the parapet, a rug for a door. */
  adobe(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.62, 7, 0.22);
    const top = b.base - b.wallH;
    // the roof seen from above: a flat of packed earth
    ctx.fillStyle = rgba([206, 178, 132], 1);
    ctx.fillRect(b.x0, top - b.d * 0.5, b.w, b.d * 0.5);
    ctx.strokeStyle = rgba(INK, 0.6);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(b.x0, top - b.d * 0.5, b.w, b.d * 0.5);
    // the front wall
    ctx.fillStyle = rgba(MUD, 1);
    ctx.fillRect(b.x0, top, b.w, b.wallH);
    ctx.fillStyle = rgba(MUD_DARK, 0.25);
    for (let k = 0; k < 5; k++) ctx.fillRect(b.x0 + rnd() * (b.w - 8), top + rnd() * (b.wallH - 4), 6 + rnd() * 6, 2);
    ctx.strokeStyle = rgba(INK, 0.75);
    ctx.lineWidth = 0.9;
    ctx.strokeRect(b.x0, top, b.w, b.wallH);
    // the parapet and the beam ends under it
    ctx.fillStyle = rgba([176, 146, 104], 1);
    ctx.fillRect(b.x0 - 1, top - 3, b.w + 2, 3);
    for (let x = b.x0 + 4; x < b.x1 - 2; x += 7) dab(ctx, x, top + 2, 1.2, WOOD, 1, 1);
    // a door hung with a rug, a small dark window
    const rug = [[150, 52, 40], [60, 92, 120], [176, 132, 52]][Math.floor(rnd() * 3)];
    ctx.fillStyle = rgba(rug, 1);
    ctx.fillRect(b.fx - 4, b.base - b.wallH * 0.66, 8, b.wallH * 0.66);
    ctx.strokeStyle = rgba(PAPER, 0.7);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let y = b.base - b.wallH * 0.6; y < b.base - 1; y += 3) {
      ctx.moveTo(b.fx - 4, y);
      ctx.lineTo(b.fx + 4, y);
    }
    ctx.stroke();
    if (b.w > 40) {
      ctx.fillStyle = rgba(INK, 0.8);
      ctx.fillRect(b.x0 + b.w * 0.2, top + b.wallH * 0.3, 5, 4);
    }
    if (b.snow) {
      ctx.fillStyle = rgba(SNOW, 0.85);
      ctx.fillRect(b.x0, top - b.d * 0.5, b.w, b.d * 0.3);
    }
  },
  // ── 北原 (0.23) ──
  /** 木屋: walls of logs laid one on another, a steep roof of planks under a load of snow, a chimney smoking. */
  cabin(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.62, 7, 0.22);
    const top = b.base - b.wallH;
    wall(ctx, b.x0 + 2, b.x1 - 2, top, b.base, LOG);
    // the logs: a dark line between each, their round ends at the corners
    ctx.strokeStyle = rgba(INK, 0.45);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let y = top + 3; y < b.base; y += 3) {
      ctx.moveTo(b.x0 + 2, y);
      ctx.lineTo(b.x1 - 2, y);
    }
    ctx.stroke();
    for (let y = top + 1.5; y < b.base; y += 3) for (const x of [b.x0 + 2, b.x1 - 2]) dab(ctx, x, y, 1.5, [124, 94, 64], 1, 1);
    door(ctx, b.fx - b.w * 0.18, b.base, 8, b.wallH * 0.8, [70, 50, 36]);
    // a small window, warm inside
    ctx.fillStyle = rgba([238, 184, 96], 0.9);
    ctx.fillRect(b.fx + b.w * 0.12, top + b.wallH * 0.3, 7, 5);
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.strokeRect(b.fx + b.w * 0.12, top + b.wallH * 0.3, 7, 5);
    roofShape(ctx, b.x0 - 3, b.x1 + 3, top, b.d * 0.95, [86, 70, 56], { snow: b.snow, lift: 1, inset: b.w * 0.04 });
    // the chimney, and its smoke
    const cx = b.fx + b.w * 0.24;
    ctx.fillStyle = rgba(STONE, 1);
    ctx.fillRect(cx - 3, top - b.d * 0.62, 6, 10);
    ctx.strokeStyle = rgba(INK, 0.7);
    ctx.strokeRect(cx - 3, top - b.d * 0.62, 6, 10);
    for (let k = 0; k < 3; k++) dab(ctx, cx + k * 3, top - b.d * 0.62 - 4 - k * 6, 3 + k, [214, 214, 214], 0.5 - k * 0.12, 1);
    // a stack of firewood by the wall
    for (let k = 0; k < 4; k++) dab(ctx, b.x0 - 5, b.base - 2 - k * 2.4, 2.2, [130, 96, 62], 1, 0.7);
  },
  // ── 天傾 (3.0) ──
  /**
   * 石屋, 候門坡's: blocks of what fell off the pillar, laid without mortar, under two slabs weighed down with
   * stones. Its door is at its east end, toward the stump: from here only the porch of it, and the light that comes
   * out on the ground; on this side, a slit of a window.
   */
  stonehut(ctx, rnd, b) {
    const top = b.base - b.wallH;
    const x0 = b.x0 + 2;
    const x1 = b.x1 - 11;
    shadow(ctx, b.fx, b.base + 1, b.w * 0.6, 7, 0.26);
    // the light out of the door, on the ground
    dab(ctx, b.x1 + 4, b.base - 3, 9, [214, 138, 70], 0.2, 0.4);
    dab(ctx, b.x1 + 1, b.base - 4, 5, [236, 170, 96], 0.26, 0.45);
    wall(ctx, x0, x1, top, b.base, BASALT);
    // the courses, and the joints between the blocks (no two the same length)
    ctx.strokeStyle = rgba(INK, 0.6);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    const rows = 3;
    for (let r = 0; r < rows; r++) {
      const y1 = b.base - (b.wallH * r) / rows;
      const y0 = y1 - b.wallH / rows;
      if (r) {
        ctx.moveTo(x0, y1);
        ctx.lineTo(x1, y1 + (rnd() - 0.5));
      }
      for (let x = x0 + 5 + rnd() * 6; x < x1 - 4; x += 8 + rnd() * 8) {
        ctx.moveTo(x, y1);
        ctx.lineTo(x + (rnd() - 0.5) * 1.6, y0);
      }
    }
    ctx.stroke();
    // (a little light along the top edge of some of the blocks)
    for (let k = 0; k < 9; k++) {
      const x = x0 + 3 + rnd() * (x1 - x0 - 12);
      const y = b.base - (b.wallH * (1 + Math.floor(rnd() * rows))) / rows + 1;
      line(ctx, [[x, y], [x + 4 + rnd() * 4, y]], 0.8, rgba([148, 144, 152], 0.5));
    }
    // the window: a slit, a light behind it
    const wx = x0 + (x1 - x0) * 0.3;
    ctx.fillStyle = rgba([232, 164, 88], 0.92);
    ctx.fillRect(wx, top + b.wallH * 0.36, 6, 3.2);
    ctx.strokeStyle = rgba(INK, 0.9);
    ctx.strokeRect(wx, top + b.wallH * 0.36, 6, 3.2);
    // the roof: a slab from wall to wall, another lying askew on it, stones on them against the wind
    const back = top - b.d * 0.72;
    const slab = (xa, xb, y0, y1, thick, tone) => {
      ctx.fillStyle = rgba(tone, 1);
      ctx.beginPath();
      ctx.moveTo(xa, y1);
      ctx.lineTo(xb, y1);
      ctx.lineTo(xb - 4, y0);
      ctx.lineTo(xa + 5, y0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.85);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = rgba(BASALT, 1);
      ctx.fillRect(xa, y1, xb - xa, thick);
      ctx.strokeRect(xa, y1, xb - xa, thick);
    };
    slab(b.x0 - 2, b.x1 - 6, back, top - 1, 3.4, SLAB);
    slab(b.x0 + b.w * 0.08, b.x0 + b.w * 0.66, back - 1, top - b.d * 0.3, 2.4, [104, 102, 110]);
    line(ctx, [[b.x0 + b.w * 0.72, top - 1], [b.x0 + b.w * 0.68, top - b.d * 0.34], [b.x0 + b.w * 0.74, back]], 0.7, rgba(INK, 0.5));
    for (const [fx, fy, r] of [[0.14, 0.12, 2.6], [0.8, 0.16, 3], [0.78, 0.5, 2.3], [0.5, 0.42, 2.4], [0.24, 0.5, 2.6]]) {
      dab(ctx, b.x0 + b.w * fx, top - b.d * fy, r, [70, 68, 76], 1, 0.72);
      dab(ctx, b.x0 + b.w * fx + r * 0.25, top - b.d * fy - r * 0.3, r * 0.5, [150, 146, 152], 0.6, 0.6);
    }
    if (b.snow) {
      ctx.fillStyle = rgba(SNOW, 0.6);
      ctx.fillRect(b.x0 + 6, back + 1, b.w * 0.5, b.d * 0.2);
    }
    // the porch: two uprights and a lintel out past the east wall
    ctx.fillStyle = rgba([226, 150, 78], 0.85);
    ctx.fillRect(x1 + 1, b.base - 12, 5, 12);
    ctx.fillStyle = rgba(BASALT, 1);
    ctx.fillRect(x1 + 6, b.base - 12.5, 4, 12.5);
    ctx.fillStyle = rgba(SLAB, 1);
    ctx.fillRect(x1 - 1, b.base - 15, 14, 3);
    ctx.strokeStyle = rgba(INK, 0.85);
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x1 + 6, b.base - 12.5, 4, 12.5);
    ctx.strokeRect(x1 - 1, b.base - 15, 14, 3);
  },
  /** 鐵匠鋪: a log shop open at the front, the forge glowing in the dark of it, an anvil before the door. */
  smithy(ctx, rnd, b) {
    BUILD.cabin(ctx, rnd, b);
    const top = b.base - b.wallH;
    // the open front: dark, the forge's fire at the back
    ctx.fillStyle = rgba([40, 32, 28], 0.95);
    ctx.fillRect(b.fx - b.w * 0.3, top + 3, b.w * 0.36, b.wallH - 3);
    dab(ctx, b.fx - b.w * 0.12, b.base - 4, 4.5, [250, 140, 50], 0.95, 0.7);
    dab(ctx, b.fx - b.w * 0.12, b.base - 5, 2.4, [255, 220, 140], 1, 0.7);
    // the anvil
    ctx.fillStyle = rgba([60, 62, 66], 1);
    ctx.fillRect(b.fx + b.w * 0.18, b.base - 1, 9, 3.5);
    ctx.fillRect(b.fx + b.w * 0.18 + 2.5, b.base + 2.5, 4, 3);
    // sparks
    for (let k = 0; k < 6; k++) dab(ctx, b.fx - b.w * 0.12 + (rnd() - 0.5) * 10, b.base - 8 - rnd() * 10, 0.7, [255, 200, 90], 0.9, 1);
  },
  /** 氈帳: a round tent of felt bound with ropes, a coloured door-flap, smoke from the hole in its crown. */
  yurt(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.6, 6, 0.22);
    const r = b.w * 0.46;
    const top = b.base - b.wallH;
    // the wall: a drum of felt
    ctx.fillStyle = rgba(FELT, 1);
    ctx.beginPath();
    ctx.moveTo(b.fx - r, b.base);
    ctx.lineTo(b.fx - r, top);
    ctx.quadraticCurveTo(b.fx, top - 4, b.fx + r, top);
    ctx.lineTo(b.fx + r, b.base);
    ctx.quadraticCurveTo(b.fx, b.base + 4, b.fx - r, b.base);
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.75);
    ctx.lineWidth = 0.9;
    ctx.stroke();
    // the roof: a low dome
    ctx.fillStyle = rgba([214, 208, 196], 1);
    ctx.beginPath();
    ctx.moveTo(b.fx - r - 1, top);
    ctx.quadraticCurveTo(b.fx - r * 0.5, top - b.d * 0.45, b.fx - 4, top - b.d * 0.52);
    ctx.lineTo(b.fx + 4, top - b.d * 0.52);
    ctx.quadraticCurveTo(b.fx + r * 0.5, top - b.d * 0.45, b.fx + r + 1, top);
    ctx.quadraticCurveTo(b.fx, top - 4, b.fx - r - 1, top);
    ctx.fill();
    ctx.stroke();
    if (b.snow) dab(ctx, b.fx, top - b.d * 0.36, r * 0.8, SNOW, 0.85, 0.32);
    // the ropes round it
    line(ctx, [[b.fx - r, top + b.wallH * 0.35], [b.fx + r, top + b.wallH * 0.35]], 0.8, rgba([120, 90, 60], 0.9));
    line(ctx, [[b.fx - r, top + b.wallH * 0.7], [b.fx + r, top + b.wallH * 0.7]], 0.8, rgba([120, 90, 60], 0.9));
    // the door-flap
    const flap = [[150, 52, 40], [60, 92, 120], [176, 132, 52]][Math.floor(rnd() * 3)];
    ctx.fillStyle = rgba(flap, 1);
    ctx.fillRect(b.fx - 4, b.base - b.wallH * 0.82, 8, b.wallH * 0.82);
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.strokeRect(b.fx - 4, b.base - b.wallH * 0.82, 8, b.wallH * 0.82);
    // smoke from the crown
    for (let k = 0; k < 3; k++) dab(ctx, b.fx + k * 2, top - b.d * 0.56 - 4 - k * 6, 2.6 + k, [214, 214, 214], 0.45 - k * 0.1, 1);
  },
  /** 石堆: stones piled higher than a man, a pole in the top hung with strips of cloth the weather has bleached. */
  cairn(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base, b.w * 0.6, 5, 0.22);
    for (let row = 0; row < 6; row++) {
      const hw = b.w * 0.48 * (1 - row / 7);
      for (let k = 0; k < 4 - Math.floor(row / 2); k++) {
        const x = b.fx - hw + (k + 0.5) * ((hw * 2) / (4 - Math.floor(row / 2)));
        dab(ctx, x + (rnd() - 0.5) * 2, b.base - 3 - row * 5, 3.6, rnd() < 0.5 ? STONE : [132, 128, 120], 1, 0.75);
      }
    }
    const top = b.base - 34;
    line(ctx, [[b.fx, top + 6], [b.fx, top - 22]], 1.3, rgba(WOOD, 1));
    // strings of cloth from the pole down to the stones
    const cloths = [[176, 64, 52], [70, 110, 150], [226, 222, 210], [190, 160, 70], [80, 130, 90]];
    for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        const t = (k + 1) / 6;
        const x = b.fx + s * t * b.w * 0.55;
        const y = top - 20 + t * 26;
        ctx.fillStyle = rgba(cloths[(k + (s > 0 ? 2 : 0)) % 5], 0.85);
        ctx.fillRect(x - 1.5, y, 3, 5);
      }
      line(ctx, [[b.fx, top - 20], [b.fx + s * b.w * 0.55, top + 8]], 0.4, rgba(INK, 0.5));
    }
    if (b.snow) dab(ctx, b.fx, b.base - 26, 6, SNOW, 0.85, 0.4);
  },
  /** 礦口: a frame of rough timber over the way into the mountain, a lantern hung on it, the dark beyond. */
  minegate(ctx, rnd, b) {
    const top = b.base - b.wallH * 1.4;
    // the dark of the tunnel
    ctx.fillStyle = rgba([24, 22, 22], 0.92);
    ctx.beginPath();
    ctx.moveTo(b.x0 + 3, b.base);
    ctx.lineTo(b.x0 + 3, top + 4);
    ctx.lineTo(b.x1 - 3, top + 4);
    ctx.lineTo(b.x1 - 3, b.base);
    ctx.fill();
    for (const x of [b.x0 + 2, b.x1 - 2]) line(ctx, [[x, b.base], [x, top]], 3, rgba([110, 82, 56], 1));
    line(ctx, [[b.x0 - 2, top + 1], [b.x1 + 2, top + 1]], 3.4, rgba([110, 82, 56], 1));
    for (const x of [b.x0 + 2, b.x1 - 2]) line(ctx, [[x, top + 8], [x + (x < b.fx ? 7 : -7), top + 1]], 1.6, rgba([110, 82, 56], 1));
    lantern(ctx, b.x1 - 6, top + 8);
    if (b.snow) dab(ctx, b.fx, top - 1, b.w * 0.5, SNOW, 0.85, 0.25);
  },
  /** 天門: two pillars of black stone and a lintel, alone on the broken top of the pillar; through it, a shimmer, not the snow beyond. */
  skygate(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base, b.w * 0.6, 5, 0.25);
    const top = b.base - b.wallH * 2.6;
    const pw = 9;
    // the shimmer in the gate
    const g = ctx.createLinearGradient(0, top, 0, b.base);
    g.addColorStop(0, 'rgba(170,200,240,0.55)');
    g.addColorStop(1, 'rgba(220,230,250,0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(b.x0 + pw, top + 8, b.w - pw * 2, b.base - top - 8);
    for (const x0 of [b.x0, b.x1 - pw]) {
      ctx.fillStyle = rgba([46, 46, 54], 1);
      ctx.fillRect(x0, top + 4, pw, b.base - top - 4);
      ctx.strokeStyle = rgba(INK, 0.9);
      ctx.lineWidth = 0.9;
      ctx.strokeRect(x0, top + 4, pw, b.base - top - 4);
      line(ctx, [[x0 + 2, top + 10], [x0 + 2, b.base - 4]], 0.6, rgba([110, 110, 124], 0.5));
    }
    ctx.fillStyle = rgba([40, 40, 48], 1);
    ctx.fillRect(b.x0 - 5, top - 2, b.w + 10, 8);
    ctx.strokeStyle = rgba(INK, 0.9);
    ctx.strokeRect(b.x0 - 5, top - 2, b.w + 10, 8);
    if (b.snow) dab(ctx, b.fx, top - 2, b.w * 0.55, SNOW, 0.8, 0.22);
  },
  /** 關城: a gate of rammed earth with crenellations, an arch through it, and a tiled gate-tower up on top. */
  fort(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.66, 9, 0.26);
    const H = 40;
    const top = b.base - H;
    ctx.fillStyle = rgba(MUD, 1);
    ctx.fillRect(b.x0, top, b.w, H);
    ctx.strokeStyle = rgba(MUD_DARK, 0.6);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let y = b.base - 5; y > top; y -= 5) {
      ctx.moveTo(b.x0, y);
      ctx.lineTo(b.x1, y);
    }
    ctx.stroke();
    // crenellations
    ctx.fillStyle = rgba(MUD, 1);
    for (let x = b.x0; x < b.x1 - 4; x += 10) ctx.fillRect(x, top - 5, 6, 5);
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 1;
    ctx.strokeRect(b.x0, top, b.w, H);
    // the arch, dark
    ctx.fillStyle = rgba(INK, 0.85);
    ctx.beginPath();
    ctx.moveTo(b.fx - 9, b.base);
    ctx.lineTo(b.fx - 9, b.base - 18);
    ctx.quadraticCurveTo(b.fx, b.base - 30, b.fx + 9, b.base - 18);
    ctx.lineTo(b.fx + 9, b.base);
    ctx.closePath();
    ctx.fill();
    // the gate-tower: plaster and pillars under a tiled roof
    const tx0 = b.fx - b.w * 0.24;
    const tx1 = b.fx + b.w * 0.24;
    wall(ctx, tx0, tx1, top - 5 - 18, top - 5, [214, 196, 160]);
    pillars(ctx, tx0, tx1, top - 5 - 18, top - 5, 4, [140, 48, 36]);
    roofShape(ctx, tx0 - 4, tx1 + 4, top - 5 - 18, b.d * 0.5, TILE, { snow: b.snow, lift: 5, ornament: GOLD });
    plaque(ctx, b.fx, top + 6, b.st, 20);
  },
  /** A stretch of a city wall the sand has half buried: rammed earth, its top broken and uneven. */
  ruinwall(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.6, 5, 0.2);
    const H = 20 + rnd() * 12;
    const pts = [[b.x0, b.base], [b.x0, b.base - H * (0.4 + rnd() * 0.4)]];
    const n = Math.max(4, Math.round(b.w / 12));
    for (let k = 1; k < n; k++) {
      const gap = rnd() < 0.15;
      pts.push([b.x0 + (b.w * k) / n, b.base - (gap ? H * 0.2 : H * (0.6 + rnd() * 0.4))]);
    }
    pts.push([b.x1, b.base - H * (0.3 + rnd() * 0.5)], [b.x1, b.base]);
    ctx.fillStyle = rgba(MUD, 1);
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = rgba(MUD_DARK, 0.6);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let y = b.base - 5; y > b.base - H - 2; y -= 5) {
      ctx.moveTo(b.x0, y);
      ctx.lineTo(b.x1, y);
    }
    ctx.stroke();
    ctx.fillStyle = rgba(MUD_DARK, 0.35);
    ctx.fillRect(b.fx + b.w * 0.1, b.base - H, b.w * 0.4, H);
    ctx.restore();
    ctx.strokeStyle = rgba(INK, 0.75);
    ctx.lineWidth = 1;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    // sand drifted up against it
    for (let k = 0; k < 3; k++) dab(ctx, b.x0 + b.w * (0.2 + 0.3 * k) + (rnd() - 0.5) * 8, b.base, b.w * 0.24, SAND, 0.95, 0.25);
  },
  /** 觀星台: three stone terraces stepped up one on another, and on top what is left of a ring of bronze that once turned with the stars. */
  observatory(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base + 1, b.w * 0.66, 9, 0.26);
    let y = b.base;
    let hw = b.w / 2;
    for (let k = 0; k < 3; k++) {
      const h = 12;
      stoneBase(ctx, b.fx - hw, b.fx + hw, y, h);
      // the stair up the middle
      ctx.fillStyle = rgba([136, 130, 120], 1);
      ctx.fillRect(b.fx - 7, y - h, 14, h);
      ctx.strokeStyle = rgba(INK, 0.5);
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (let s = y - 3; s > y - h; s -= 3) {
        ctx.moveTo(b.fx - 7, s);
        ctx.lineTo(b.fx + 7, s);
      }
      ctx.stroke();
      y -= h;
      hw *= 0.74;
    }
    // the armillary: rings of green bronze, one of them broken and fallen askew
    const cx = b.fx;
    const cy = y - 16;
    ctx.strokeStyle = rgba([86, 120, 104], 0.95);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 13, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, 13, 5, 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 3, 5, 13, -0.3, 0.4, Math.PI * 1.5);
    ctx.stroke();
    line(ctx, [[cx, cy + 13], [cx, y]], 1.6, rgba([86, 120, 104], 0.95));
    line(ctx, [[cx - 8, y], [cx + 8, y]], 2, rgba(STONE, 1));
    if (b.snow) dab(ctx, cx, y - 1, hw, SNOW, 0.7, 0.2);
  },
  bigpoplar(ctx, rnd, b) {
    // 月泉's old 胡楊: older than the spring's oldest story, its trunk split and twisted, still green
    ctx.save();
    ctx.translate(b.fx, b.base);
    TREES.poplar(ctx, rnd, 0, 0, 124, b.season);
    ctx.restore();
  },
  bigtree(ctx, rnd, b) {
    // 老槐樹: older than the town, wider than three men can reach around
    ctx.save();
    ctx.translate(b.fx, b.base);
    TREES.leaf(ctx, rnd, 0, 0, 128, b.season, 2, { plain: true, stout: 0.14, wide: 1.12, bark: undefined, size: 3 });
    ctx.restore();
  },
  teashed(ctx, rnd, b) {
    shadow(ctx, b.fx, b.base, b.w * 0.6, 5, 0.18);
    const top = b.base - b.wallH - 4;
    for (const x of [b.x0 + 3, b.x1 - 3]) line(ctx, [[x, b.base], [x, top]], 1.4, rgba(WOOD, 1));
    roofShape(ctx, b.x0 - 2, b.x1 + 2, top, b.d * 0.7, STRAW, { straw: true, lift: 1, snow: b.snow });
    ctx.fillStyle = rgba(WOOD, 0.95);
    ctx.fillRect(b.fx - 10, b.base - 8, 20, 2.5);
    line(ctx, [[b.fx - 8, b.base - 6], [b.fx - 8, b.base]], 0.9, rgba(WOOD, 1));
    line(ctx, [[b.fx + 8, b.base - 6], [b.fx + 8, b.base]], 0.9, rgba(WOOD, 1));
    dab(ctx, b.fx - 3, b.base - 10, 2.4, INK, 0.85, 0.8);
    dab(ctx, b.fx + 4, b.base - 9.5, 1.2, [220, 214, 200], 1, 0.8);
    flag(ctx, b.x1 + 6, b.base, 36, '茶', [150, 60, 46]);
  },
};

/** A fort's wall of rammed earth, one cell long, with crenellations. */
function mudWallSprite(dir, season) {
  if (dir === 'v') {
    return bake(`wm:v:${season}`, 22, 60, 11, 56, (ctx) => {
      ctx.fillStyle = rgba(MUD, 1);
      ctx.fillRect(4, 6, 14, 50);
      ctx.fillStyle = rgba(MUD_DARK, 0.4);
      ctx.fillRect(11, 6, 7, 50);
      ctx.strokeStyle = rgba(INK, 0.7);
      ctx.lineWidth = 0.8;
      ctx.strokeRect(4, 6, 14, 50);
      for (let y = 8; y < 54; y += 8) {
        ctx.fillStyle = rgba(MUD, 1);
        ctx.fillRect(2, y, 3, 4);
      }
    });
  }
  return bake(`wm:h:${season}`, 44, 38, 22, 34, (ctx) => {
    shadow(ctx, 22, 34, 24, 3, 0.2);
    ctx.fillStyle = rgba(MUD, 1);
    ctx.fillRect(1, 12, 42, 22);
    ctx.strokeStyle = rgba(MUD_DARK, 0.6);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let y = 17; y < 34; y += 5) {
      ctx.moveTo(1, y);
      ctx.lineTo(43, y);
    }
    ctx.stroke();
    ctx.fillStyle = rgba(MUD, 1);
    for (let x = 2; x < 42; x += 10) ctx.fillRect(x, 7, 6, 5);
    ctx.strokeStyle = rgba(INK, 0.75);
    ctx.lineWidth = 0.9;
    ctx.strokeRect(1, 12, 42, 22);
    if (season === 'winter') {
      ctx.fillStyle = rgba(SNOW, 0.85);
      ctx.fillRect(1, 11, 42, 2);
    }
  });
}

/** A building or painted object from places.js STRUCTURES (by its index, on the map you are on). */
export function structureSprite(st, index, season) {
  return buildingSprite(`st:${mapId()}:${index}:${season}${st.gate ? `:${boardOf(st)}` : ''}`, st, season);
}

/** A stretch of the market's wall (a fort's of mud, if mud), one cell long: 'h' runs across, 'v' runs away from you. */
export function wallSprite(dir, season, mud = false) {
  if (mud) return mudWallSprite(dir, season);
  if (dir === 'v') {
    return bake(`w:v:${season}`, 22, 66, 11, 62, (ctx) => {
      ctx.fillStyle = rgba([150, 144, 132], 1);
      ctx.fillRect(4, 8, 14, 54);
      ctx.strokeStyle = rgba(INK, 0.7);
      ctx.lineWidth = 0.8;
      ctx.strokeRect(4, 8, 14, 54);
      ctx.fillStyle = rgba(TILE, 1);
      ctx.fillRect(2, 2, 18, 8);
      if (season === 'winter') {
        ctx.fillStyle = rgba(SNOW, 0.9);
        ctx.fillRect(2, 1, 18, 3);
      }
    });
  }
  return bake(`w:h:${season}`, 44, 40, 22, 36, (ctx) => {
    shadow(ctx, 22, 36, 24, 3, 0.2);
    ctx.fillStyle = rgba([156, 150, 138], 1);
    ctx.fillRect(1, 12, 42, 24);
    ctx.strokeStyle = rgba(INK, 0.45);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let y = 18; y < 36; y += 6) {
      ctx.moveTo(1, y);
      ctx.lineTo(43, y);
    }
    for (let y = 12, k = 0; y < 36; y += 6, k++) {
      for (let x = k % 2 ? 6 : 1; x < 43; x += 10) {
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 6);
      }
    }
    ctx.stroke();
    ctx.strokeStyle = rgba(INK, 0.75);
    ctx.lineWidth = 0.9;
    ctx.strokeRect(1, 12, 42, 24);
    // crenels
    ctx.fillStyle = rgba(TILE, 1);
    for (let x = 1; x < 43; x += 9) ctx.fillRect(x, 6, 6, 7);
    if (season === 'winter') {
      ctx.fillStyle = rgba(SNOW, 0.9);
      for (let x = 1; x < 43; x += 9) ctx.fillRect(x, 5, 6, 2.5);
    }
  });
}

// ── things found off the road ──

/**
 * (2.3) 玄微 on the reef further in at 歸墟 (world/maps/guixu.js gx_xuanwei), as you see him from the rim: from behind,
 * cross-legged, in a 星官's robe the sea has washed of its colour, the star on his sleeve's hem still bright; white hair
 * in a knot, his beard blown out to one side; the page in his hand, till it is yours.
 */
function drawXuanwei(ctx, page) {
  shadow(ctx, 17, 36, 14, 3.5, 0.2);
  const ROBE = [104, 114, 130];
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.8;
  // the crossed legs: a low, wide spread of robe
  ctx.fillStyle = rgba(ROBE, 0.97);
  ctx.beginPath();
  ctx.moveTo(3, 36);
  ctx.quadraticCurveTo(4, 28, 11, 27);
  ctx.lineTo(23, 27);
  ctx.quadraticCurveTo(30, 28, 31, 36);
  ctx.quadraticCurveTo(17, 38.5, 3, 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // his back, the robe from the shoulders down; its seam and folds
  ctx.fillStyle = rgba(ROBE, 1);
  ctx.beginPath();
  ctx.moveTo(9, 31);
  ctx.quadraticCurveTo(8.5, 18, 12, 14.5);
  ctx.quadraticCurveTo(17, 12.5, 22, 14.5);
  ctx.quadraticCurveTo(25.5, 18, 25, 31);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  line(ctx, [[17, 15], [17, 30]], 0.5, rgba(INK, 0.35));
  line(ctx, [[12.5, 19], [11.5, 29]], 0.4, rgba(INK, 0.25));
  line(ctx, [[21.5, 19], [22.5, 29]], 0.4, rgba(INK, 0.25));
  // a sleeve at his side, the star on its hem
  ctx.fillStyle = rgba([96, 106, 122], 1);
  ctx.beginPath();
  ctx.moveTo(24, 17);
  ctx.quadraticCurveTo(28.5, 22, 28, 29);
  ctx.lineTo(24.5, 29.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.stroke();
  dab(ctx, 26.4, 27.6, 0.9, [236, 206, 120], 1, 1);
  // the page, in his hand at his knee
  if (page) {
    ctx.save();
    ctx.translate(28.6, 30.6);
    ctx.rotate(0.25);
    ctx.fillStyle = rgba([246, 244, 234], 1);
    ctx.fillRect(-2.2, -3, 4.4, 5.5);
    ctx.strokeStyle = rgba(INK, 0.5);
    ctx.lineWidth = 0.5;
    ctx.strokeRect(-2.2, -3, 4.4, 5.5);
    ctx.restore();
  }
  // the back of his neck and head: white hair in a knot, a wooden pin; his beard blown out to one side
  dab(ctx, 17, 13.6, 2.4, [214, 196, 170], 1, 0.8);
  ctx.fillStyle = rgba([232, 230, 224], 1);
  ctx.beginPath();
  ctx.ellipse(17, 10, 4.2, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.55);
  ctx.lineWidth = 0.6;
  ctx.stroke();
  dab(ctx, 17, 5.6, 1.8, [236, 234, 228], 1, 1);
  line(ctx, [[14.4, 5.4], [19.6, 5.8]], 0.6, rgba([120, 96, 60], 1));
  line(ctx, [[12.8, 11.8], [9.4, 12.8], [6.6, 12]], 0.9, rgba([238, 236, 230], 0.95));
  line(ctx, [[13, 13], [9.6, 14.6], [7.2, 14.4]], 0.6, rgba([238, 236, 230], 0.85));
}

/** (2.3) He sits on a low rock, wet, the sea's sheen along its foot. */
function xuanweiOnReef(ctx, rnd, page) {
  rockLump(ctx, rnd, 32, 45, 60, 13, 'summer', false);
  line(ctx, [[6, 44.5], [20, 46.2], [36, 46.4], [56, 44.6]], 0.7, rgba([214, 226, 230], 0.55));
  ctx.save();
  ctx.translate(15, 0);
  drawXuanwei(ctx, page);
  ctx.restore();
}

/** 「林塵故里」 (world/houses.js stoneWords): a slab on two steps, a carved cap, and under it what somebody added in charcoal. */
function giltStone(ctx, rnd, worn) {
  const GOLD = [214, 172, 76];
  const SLAB = worn ? [96, 102, 98] : [72, 80, 82];
  const LIT = worn ? [124, 128, 120] : [102, 112, 112];
  shadow(ctx, 19, 53, 18, 4, 0.28);
  const block = (x, y, w, h, col) => {
    ctx.fillStyle = rgba(col, 1);
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = rgba(INK, 0.16);
    ctx.fillRect(x, y, w * 0.24, h);
    ctx.strokeStyle = rgba(INK, 0.85);
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
  };
  block(3, 49, 32, 5, [142, 138, 126]);
  block(6, 44.5, 26, 4.5, [158, 154, 142]);
  block(9, 13, 20, 31.5, SLAB);
  ctx.fillStyle = rgba(LIT, 0.9);
  ctx.fillRect(25.4, 14, 3, 30);
  // the cap: two dragons, if you have good eyes
  ctx.fillStyle = rgba(worn ? [112, 116, 108] : [92, 100, 98], 1);
  ctx.beginPath();
  ctx.moveTo(6.5, 14);
  ctx.bezierCurveTo(7, 7, 13, 3.5, 19, 3.5);
  ctx.bezierCurveTo(25, 3.5, 31, 7, 31.5, 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.stroke();
  const gilt = (a) => rgba(GOLD, worn ? a * 0.42 : a);
  line(ctx, [[10, 12], [13, 8.4], [17, 9.6], [19, 7.4], [21, 9.6], [25, 8.4], [28, 12]], 0.9, gilt(0.95));
  dab(ctx, 19, 10.6, 1.4, GOLD, worn ? 0.4 : 0.95, 1);
  ctx.strokeStyle = gilt(0.7);
  ctx.lineWidth = 0.6;
  ctx.strokeRect(11.4, 15.4, 13, 27);
  // the four characters, one below the other
  const CH = [
    [[-2.6, -1.4, -0.4, -1.4], [-1.5, -2.6, -1.5, 2.6], [-1.5, -0.6, -2.7, 1.2], [0.4, -1.4, 2.7, -1.4], [1.5, -2.6, 1.5, 2.6], [1.5, -0.8, 0.3, 1.2], [1.5, -0.8, 2.8, 1.2]],
    [[-2.4, -2.2, 2.4, -2.2], [-2, -2.2, -2.4, 0.6], [-0.8, -1.2, 1.8, -1.2], [-0.8, -0.2, 1.8, -0.2], [0.4, -2.4, 0.4, 2.4], [-1.6, 1.2, 2.2, 1.2], [-2.6, 2.5, 2.6, 2.5]],
    [[-2.8, -1.4, -0.2, -1.4], [-1.5, -2.6, -1.5, 0.2], [-2.5, 0.2, -0.5, 0.2], [-2.5, 0.2, -2.5, 2.2], [-0.5, 0.2, -0.5, 2.2], [-2.5, 2.2, -0.5, 2.2], [1.2, -2.6, 0.4, -0.6], [0.8, -1.2, 2.8, -1.2], [2.2, -1.2, 0.4, 2.5], [1, 0.2, 2.8, 2.5]],
    [[-2, -2.4, 2, -2.4], [-2, -2.4, -2, 0.4], [2, -2.4, 2, 0.4], [-2, -1, 2, -1], [-2, 0.4, 2, 0.4], [0, -2.4, 0, 2.5], [-1.9, 1.5, 1.9, 1.5], [-2.7, 2.6, 2.7, 2.6]],
  ];
  CH.forEach((strokes, i) => {
    for (const [a, b, c, d] of strokes) {
      if (worn && rnd() < 0.4) continue;
      line(ctx, [[18 + a, 19.6 + i * 6.3 + b], [18 + c, 19.6 + i * 6.3 + d]], 0.85, gilt(1));
    }
  });
  // …and the charcoal
  for (let j = 0; j < 5; j++) line(ctx, [[11 + j * 3.2, 46], [12.6 + j * 3.2, 47.6 - rnd()]], 0.8, rgba(INK, 0.75));
  if (worn) for (let i = 0; i < 8; i++) dab(ctx, 8 + rnd() * 22, 40 + rnd() * 10, 1.5, [76, 110, 74], 0.8, 0.8);
}

const PROPS = {
  // (3.0) 天傾's
  ...skyProps({ dab, shadow, line }),
  // (3.2) a 九葉玄蓮 in flower: nine leaves flat on the water, black and polished; in the middle of them the flower, white
  lotus_bloom: { w: 112, h: 72, fx: 56, fy: 60, draw(ctx) {
    const pad = (x, y, rx, ry, turn, k) => {
      // (each with its notch, its veins, and the sky lying on one side of it)
      dab(ctx, x + 1, y + 2.2, rx, [22, 34, 44], 0.3, ry / rx);
      ctx.fillStyle = rgba(k % 3 === 1 ? [36, 52, 48] : [26, 38, 38], 1);
      ctx.strokeStyle = rgba([12, 18, 20], 0.95);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let i = 0; i <= 26; i++) {
        const a = turn + 0.2 + (i / 26) * (Math.PI * 2 - 0.4);
        const r = 1 + 0.03 * Math.sin(i * 2.3 + k);
        ctx.lineTo(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = rgba([92, 118, 108], 0.5);
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (let i = 1; i < 9; i++) {
        const a = turn + (i / 9) * Math.PI * 2;
        ctx.moveTo(x + Math.cos(a) * rx * 0.14, y + Math.sin(a) * ry * 0.14);
        ctx.lineTo(x + Math.cos(a) * rx * 0.86, y + Math.sin(a) * ry * 0.86);
      }
      ctx.stroke();
      ctx.strokeStyle = rgba([196, 222, 226], 0.6);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(x, y - 0.4, rx * 0.8, ry * 0.74, 0, -2.3, -1.15);
      ctx.stroke();
    };
    const AT = [[30, 30, 13, 6.4], [56, 25, 14, 6.4], [83, 31, 13, 6.2], [17, 44, 14, 7], [96, 45, 13, 6.8], [33, 57, 15, 7.6], [80, 58, 15, 7.6], [57, 63, 15, 7.4], [57, 45, 12, 6]];
    AT.forEach(([x, y, rx, ry], k) => pad(x, y, rx, ry, Math.atan2(45 - y, 57 - x) + (k === 8 ? 1 : 0), k));
    // the stalk, out of the water; the flower on it
    line(ctx, [[57, 47], [56.4, 34]], 2, rgba([50, 72, 56], 1));
    const petal = (a, long, wide, y, c, edge) => {
      const [cs, sn] = [Math.cos(a), Math.sin(a) * 0.62];
      const [tx, ty] = [56 + cs * long, y + sn * long - long * 0.34];
      const [nx, ny] = [-sn * wide, cs * wide * 0.8];
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(56, y);
      ctx.quadraticCurveTo(56 + cs * long * 0.55 + nx, y + sn * long * 0.5 + ny + long * 0.06, tx, ty);
      ctx.quadraticCurveTo(56 + cs * long * 0.55 - nx, y + sn * long * 0.5 - ny + long * 0.06, 56, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    };
    const ring = (n, long, wide, y, c, turn) => {
      const list = Array.from({ length: n }, (_, i) => turn + (i / n) * Math.PI * 2).sort((p, q) => Math.sin(p) - Math.sin(q));
      for (const a of list) petal(a, long * (Math.sin(a) < -0.3 ? 0.9 : 1), wide, y, c, rgba([96, 110, 120], 0.75));
    };
    ring(9, 17.5, 5.4, 33, 'rgba(226,234,236,1)', 0.2);
    ring(8, 14.5, 4.8, 30.5, 'rgba(242,246,245,1)', 0.55);
    // (in the heart of it the pod, still green)
    for (let i = 0; i < 16; i++) line(ctx, [[56, 27], [56 + Math.cos(i * 0.4) * 6.4, 26 + Math.sin(i * 0.4) * 3.2]], 0.5, rgba([226, 190, 92], 0.95));
    ctx.fillStyle = rgba([112, 146, 78], 1);
    ctx.strokeStyle = rgba([46, 66, 40], 0.95);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.ellipse(56, 23.6, 4.5, 2.5, 0, Math.PI, 0);
    ctx.lineTo(58.2, 28.6);
    ctx.lineTo(53.8, 28.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    dab(ctx, 56, 23.6, 4.4, [150, 180, 102], 1, 0.52);
    for (const [x, y] of [[53.6, 23.4], [56, 22.5], [58.4, 23.4], [54.9, 24.6], [57.2, 24.6]]) dab(ctx, x, y, 0.65, [58, 82, 46], 1, 0.8);
    ring(5, 9.6, 3.8, 32, 'rgba(252,253,250,0.97)', 0.95);
  } },
  ...graveProps({ dab, shadow, line }),
  crane_hurt: { w: 44, h: 30, fx: 22, fy: 27, draw(ctx) {
    ctx.fillStyle = rgba([248, 248, 246], 1);
    ctx.beginPath();
    ctx.ellipse(22, 20, 12, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.7);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    // one wing spread on the ground, bloodied
    ctx.fillStyle = rgba([240, 240, 236], 1);
    ctx.beginPath();
    ctx.moveTo(18, 20);
    ctx.quadraticCurveTo(6, 26, 2, 22);
    ctx.quadraticCurveTo(10, 18, 18, 18);
    ctx.fill();
    ctx.stroke();
    dab(ctx, 10, 22, 3, [170, 40, 36], 0.75, 0.6);
    line(ctx, [[32, 18], [36, 8], [40, 6]], 1.2, rgba(INK, 0.85));
    dab(ctx, 39, 6, 1.3, [190, 40, 36], 1, 1);
    line(ctx, [[40, 6], [44, 7]], 0.9, rgba(INK, 0.9));
    line(ctx, [[20, 26], [22, 27]], 0.8, rgba(INK, 0.8));
  } },
  // (3.1) the chair before 林家's gate, set down: its curtain closed, its poles on two trestles
  jiao: { w: 108, h: 64, fx: 54, fy: 58, draw(ctx) {
    const WOOD = [96, 62, 44];
    const CLOTH = [156, 54, 46];
    const ink = (w = 0.9) => { ctx.strokeStyle = rgba(INK, 0.82); ctx.lineWidth = w; ctx.stroke(); };
    shadow(ctx, 54, 57, 24, 5, 0.3);
    shadow(ctx, 12, 57, 6, 2, 0.2);
    shadow(ctx, 96, 57, 6, 2, 0.2);
    // the far pole, the trestles it rests on
    line(ctx, [[3, 36.4], [105, 36.4]], 1.7, rgba([74, 48, 36], 1));
    for (const x of [12, 96]) {
      line(ctx, [[x - 3.4, 57], [x, 36.5], [x + 3.4, 57]], 1.5, rgba(WOOD, 1));
      line(ctx, [[x - 2.2, 50], [x + 2.2, 50]], 1, rgba(WOOD, 1));
    }
    // the body: a narrow side in the shade (the way in, its curtain down), a broad one in the light
    const box = (pts, c, a = 1) => {
      ctx.fillStyle = rgba(c, a);
      ctx.beginPath();
      pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
      ctx.closePath();
      ctx.fill();
    };
    box([[38, 19], [63, 19], [63, 56], [38, 56]], CLOTH);
    ink();
    box([[63, 19], [71, 17.4], [71, 53.6], [63, 56]], [118, 40, 38]);
    ink();
    // its folds
    for (const [x, y] of [[65.4, 55], [67.2, 54.4], [69, 53.9]]) line(ctx, [[x, 21.5], [x - 0.3, y - 0.8]], 0.55, rgba([70, 22, 24], 0.75));
    line(ctx, [[63.4, 22.6], [70.8, 21]], 1.1, rgba(GOLD, 0.9));
    // the frame of it, and the panel under the window
    for (const x of [38.8, 62.2]) line(ctx, [[x, 19], [x, 56]], 1.7, rgba(WOOD, 1));
    line(ctx, [[38, 55.2], [63, 55.2]], 2, rgba(WOOD, 1));
    line(ctx, [[63, 55.2], [71, 53]], 1.8, rgba([74, 48, 36], 1));
    box([[41.4, 42.6], [59.6, 42.6], [59.6, 52.4], [41.4, 52.4]], [176, 76, 60]);
    ink(0.6);
    line(ctx, [[44, 47.6], [47.4, 45.2], [50.4, 47.8], [53.6, 45.2], [57, 47.6]], 0.8, rgba(GOLD, 0.85));
    line(ctx, [[44, 49.8], [57, 49.8]], 0.6, rgba(GOLD, 0.6));
    // the window: dark behind, a curtain over it not quite drawn
    box([[43.4, 24.6], [57.6, 24.6], [57.6, 39.4], [43.4, 39.4]], [44, 30, 32]);
    box([[43.4, 24.6], [55.2, 24.6], [54.2, 39.4], [43.4, 39.4]], [226, 190, 176]);
    for (const x of [45.8, 48.4, 51, 53.4]) line(ctx, [[x, 25.4], [x - 0.4, 39]], 0.5, rgba([168, 108, 98], 0.7));
    ctx.beginPath();
    ctx.rect(43.4, 24.6, 14.2, 14.8);
    ink(0.9);
    // the roof: eaves turned up, a gold knob, a fringe and two tassels under it
    line(ctx, [[36, 20.6], [63, 20.8], [73, 19]], 2, rgba(GOLD, 0.95));
    for (let x = 37; x < 63; x += 2.2) line(ctx, [[x, 21], [x, 23.4]], 0.7, rgba(GOLD, 0.8));
    ctx.fillStyle = rgba([88, 34, 36], 1);
    ctx.beginPath();
    ctx.moveTo(30.5, 17);
    ctx.quadraticCurveTo(36, 18.6, 40, 16.4);
    ctx.quadraticCurveTo(48, 11.4, 52.6, 6.4);
    ctx.lineTo(55.4, 6.4);
    ctx.quadraticCurveTo(61, 11.8, 69, 15.4);
    ctx.quadraticCurveTo(73, 16.8, 78, 14.8);
    ctx.quadraticCurveTo(74, 20, 64, 20.8);
    ctx.lineTo(37, 20.8);
    ctx.quadraticCurveTo(33, 20.2, 30.5, 17);
    ctx.closePath();
    ctx.fill();
    ink(1);
    line(ctx, [[54, 7], [47.4, 13.6], [39.6, 19]], 0.7, rgba([176, 84, 74], 0.9));
    line(ctx, [[54.4, 7], [60.6, 14], [64.4, 19.6]], 0.7, rgba([176, 84, 74], 0.9));
    dab(ctx, 54, 4.4, 2.5, GOLD, 1, 1);
    dab(ctx, 53.3, 3.7, 0.9, [252, 236, 190], 1, 1);
    for (const [x, y] of [[31.4, 17.6], [77.2, 15.6]]) {
      line(ctx, [[x, y], [x, y + 4.6]], 0.6, rgba(GOLD, 0.95));
      line(ctx, [[x, y + 4.4], [x, y + 9]], 1.7, rgba([190, 62, 48], 1));
    }
    // the near pole, over the body, a red cloth wound about its ends
    line(ctx, [[1, 40.6], [107, 40.6]], 2.6, rgba(WOOD, 1));
    line(ctx, [[1, 39.8], [107, 39.8]], 0.7, rgba([164, 118, 84], 0.9));
    line(ctx, [[1, 42], [107, 42]], 0.5, rgba(INK, 0.7));
    for (const x of [5.5, 102.5]) line(ctx, [[x - 2, 40.6], [x + 2, 40.6]], 3.2, rgba([176, 58, 46], 1));
    line(ctx, [[37.4, 38.6], [37.4, 43]], 1.5, rgba([74, 48, 36], 1));
    line(ctx, [[63.6, 38.6], [63.6, 43]], 1.5, rgba([74, 48, 36], 1));
  } },
  // (3.1) 百煉坊's fire: a furnace of brick, the box of the bellows beside it, a trough of water, an anvil on its stump
  forge: { w: 78, h: 52, fx: 39, fy: 45, draw(ctx, rnd) {
    shadow(ctx, 26, 44, 24, 5, 0.24);
    shadow(ctx, 62, 45, 11, 3, 0.22);
    const ink = (w = 0.9) => { ctx.strokeStyle = rgba(INK, 0.82); ctx.lineWidth = w; ctx.stroke(); };
    // the bellows: a long box, its rod pulled half out
    ctx.fillStyle = rgba([128, 94, 62], 1);
    ctx.beginPath();
    ctx.rect(3, 30, 15, 13);
    ctx.fill();
    ink();
    for (let y = 33.5; y < 42; y += 3.4) line(ctx, [[4, y], [17, y]], 0.5, rgba(INK, 0.35));
    line(ctx, [[0.6, 36.5], [3, 36.5]], 1.4, rgba([92, 66, 44], 1));
    line(ctx, [[0.8, 33.6], [0.8, 39.6]], 1.5, rgba([92, 66, 44], 1));
    // the furnace: brick, narrowing to a lip, black at the top
    ctx.fillStyle = rgba([156, 100, 78], 1);
    ctx.beginPath();
    ctx.moveTo(17, 44);
    ctx.lineTo(19, 24);
    ctx.quadraticCurveTo(20, 17, 24, 15);
    ctx.lineTo(37, 15);
    ctx.quadraticCurveTo(41, 17, 42, 24);
    ctx.lineTo(44, 44);
    ctx.closePath();
    ctx.fill();
    ink(1);
    for (let y = 21, k = 0; y < 43; y += 3.7, k++) {
      const out = 1 + (y - 15) * 0.09;
      line(ctx, [[20.6 - out, y], [40.4 + out, y]], 0.5, rgba([92, 56, 44], 0.6));
      for (let x = 22 + (k % 2) * 3; x < 41; x += 6) line(ctx, [[x, y], [x, y + 3.7]], 0.45, rgba([92, 56, 44], 0.5));
    }
    dab(ctx, 30.5, 14.6, 7, [40, 34, 32], 0.9, 0.36);
    dab(ctx, 30.5, 14.2, 4.4, [236, 110, 48], 0.85, 0.34);
    // its mouth
    ctx.fillStyle = rgba([44, 32, 28], 1);
    ctx.beginPath();
    ctx.moveTo(24, 43);
    ctx.lineTo(24, 34);
    ctx.quadraticCurveTo(30.5, 26.5, 37, 34);
    ctx.lineTo(37, 43);
    ctx.closePath();
    ctx.fill();
    dab(ctx, 30.5, 39.6, 5.4, [232, 96, 40], 0.95, 0.62);
    dab(ctx, 30.5, 40.4, 3.4, [255, 176, 74], 1, 0.6);
    dab(ctx, 30.5, 41, 1.8, [255, 236, 176], 1, 0.6);
    for (let i = 0; i < 5; i++) dab(ctx, 25 + rnd() * 11, 41.6 + rnd() * 1.6, 0.9, [70, 52, 46], 0.9, 0.8);
    // the trough
    ctx.fillStyle = rgba([112, 86, 62], 1);
    ctx.beginPath();
    ctx.moveTo(45, 38);
    ctx.lineTo(55, 38);
    ctx.lineTo(54, 44);
    ctx.lineTo(46, 44);
    ctx.closePath();
    ctx.fill();
    ink(0.7);
    line(ctx, [[46, 39.2], [54, 39.2]], 1.3, rgba([92, 122, 140], 1));
    // the anvil, on its stump; a hammer laid across it
    ctx.fillStyle = rgba([120, 92, 66], 1);
    ctx.beginPath();
    ctx.rect(58.5, 36.5, 10, 9);
    ctx.fill();
    ink(0.8);
    ctx.beginPath();
    ctx.ellipse(63.5, 36.6, 5, 1.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = rgba([166, 134, 98], 1);
    ctx.fill();
    ctx.fillStyle = rgba([66, 68, 74], 1);
    ctx.beginPath();
    ctx.moveTo(60, 36);
    ctx.lineTo(61.4, 32.6);
    ctx.lineTo(56, 30.4);
    ctx.lineTo(56, 28.6);
    ctx.lineTo(71, 28.6);
    ctx.lineTo(71, 31);
    ctx.lineTo(66, 32.6);
    ctx.lineTo(67.4, 36);
    ctx.closePath();
    ctx.fill();
    ink(0.8);
    line(ctx, [[58, 28.8], [70, 28.8]], 0.8, rgba([150, 154, 162], 0.9));
    line(ctx, [[60, 27.4], [73.4, 25]], 1.1, rgba([150, 116, 78], 1));
    line(ctx, [[59.4, 25.8], [60.6, 29]], 2.6, rgba([78, 80, 86], 1));
  } },
  lin_down: { w: 46, h: 22, fx: 23, fy: 18, draw(ctx) {
    shadow(ctx, 23, 16, 20, 4, 0.2);
    ctx.fillStyle = rgba([60, 70, 90], 0.95);
    ctx.beginPath();
    ctx.ellipse(22, 13, 15, 4.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    dab(ctx, 38, 12, 3.6, [226, 206, 176], 1, 1);
    dab(ctx, 39, 10, 2.6, INK, 0.9, 0.8);
    dab(ctx, 24, 15, 2.5, [160, 40, 36], 0.6, 0.6);
    line(ctx, [[8, 14], [3, 17]], 1.4, rgba([60, 70, 90], 0.95));
  } },
  stele: { w: 26, h: 40, fx: 13, fy: 37, draw(ctx, rnd) {
    shadow(ctx, 13, 37, 12, 3, 0.25);
    ctx.fillStyle = rgba([132, 128, 118], 1);
    ctx.beginPath();
    ctx.moveTo(5, 37);
    ctx.lineTo(5, 14);
    ctx.lineTo(9, 10);
    ctx.lineTo(14, 16);
    ctx.lineTo(20, 9);
    ctx.lineTo(21, 37);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.85);
    ctx.lineWidth = 1;
    ctx.stroke();
    for (let y = 18; y < 34; y += 4) line(ctx, [[9, y], [17, y]], 0.6, rgba(INK, 0.35));
    for (let i = 0; i < 4; i++) dab(ctx, 6 + rnd() * 14, 30 + rnd() * 6, 1.4, [70, 100, 70], 0.8, 1);
  } },
  // (0.25) 青雲宗's 開山碑: whole, taller, a cap on it and moss on the cap
  stele_tall: { w: 30, h: 52, fx: 15, fy: 49, draw(ctx, rnd) {
    shadow(ctx, 15, 49, 14, 3, 0.25);
    ctx.fillStyle = rgba([120, 124, 118], 1);
    ctx.fillRect(4, 44, 22, 5);
    ctx.fillStyle = rgba([150, 148, 138], 1);
    ctx.fillRect(7, 12, 16, 33);
    ctx.strokeStyle = rgba(INK, 0.85);
    ctx.lineWidth = 1;
    ctx.strokeRect(7, 12, 16, 33);
    ctx.strokeRect(4, 44, 22, 5);
    // the cap
    ctx.fillStyle = rgba([110, 112, 106], 1);
    ctx.beginPath();
    ctx.moveTo(4, 13);
    ctx.quadraticCurveTo(15, 3, 26, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (let y = 17; y < 41; y += 4) line(ctx, [[11, y], [19, y]], 0.6, rgba(INK, 0.38));
    for (let i = 0; i < 7; i++) dab(ctx, 7 + rnd() * 16, 9 + rnd() * 4, 1.5, [76, 110, 74], 0.85, 0.8);
  } },
  // (3.1) the stone at the mouth of 青石鎮: dark, polished, the four characters in gold; and thirty years on, most of the gold gone
  stele_gilt: { w: 38, h: 58, fx: 19, fy: 53, draw(ctx, rnd) { giltStone(ctx, rnd, false); } },
  stele_gilt_worn: { w: 38, h: 58, fx: 19, fy: 53, draw(ctx, rnd) { giltStone(ctx, rnd, true); } },
  // (0.25) 古戰場's 劍冢碑: a black stone leaning in the earth, rusted swords stuck round it pointing at it
  sword_tomb: { w: 54, h: 46, fx: 27, fy: 40, draw(ctx, rnd) {
    shadow(ctx, 27, 40, 24, 5, 0.28);
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (0.05 + (k / 8) * 0.9);
      const x = 27 + Math.cos(a) * 22;
      const y = 41 - Math.sin(a) * 5;
      const tx = x + (27 - x) * 0.18;
      line(ctx, [[x, y], [tx, y - 13 - rnd() * 4]], 1.3, rgba([120, 84, 56], 0.95));
      line(ctx, [[tx - 2.5, y - 9], [tx + 2.5, y - 9]], 1, rgba(INK, 0.8));
    }
    ctx.fillStyle = rgba([52, 50, 50], 1);
    ctx.beginPath();
    ctx.moveTo(18, 40);
    ctx.lineTo(19, 10);
    ctx.lineTo(27, 5);
    ctx.lineTo(36, 9);
    ctx.lineTo(37, 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.95);
    ctx.lineWidth = 1;
    ctx.stroke();
    // the cuts of a sword for letters, pale on the black
    for (let y = 13; y < 36; y += 4.5) line(ctx, [[23, y], [32, y + 0.6]], 0.7, rgba([210, 214, 220], 0.55));
  } },
  // (0.25) a small grave: a mound, a wooden marker, grass on it
  grave: { w: 40, h: 30, fx: 20, fy: 26, draw(ctx, rnd) {
    shadow(ctx, 20, 26, 18, 4, 0.22);
    ctx.fillStyle = rgba([150, 128, 96], 1);
    ctx.beginPath();
    ctx.ellipse(20, 24, 16, 7, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.7);
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.fillStyle = rgba([118, 88, 60], 1);
    ctx.fillRect(18, 4, 5, 17);
    ctx.strokeRect(18, 4, 5, 17);
    for (let y = 7; y < 18; y += 3) line(ctx, [[19.2, y], [21.8, y]], 0.5, rgba(INK, 0.45));
    for (let i = 0; i < 6; i++) dab(ctx, 7 + rnd() * 26, 17 + rnd() * 6, 1.3, [96, 128, 80], 0.85, 1);
  } },
  stele_fallen: { w: 44, h: 18, fx: 22, fy: 15, draw(ctx) {
    shadow(ctx, 22, 14, 20, 4, 0.25);
    ctx.fillStyle = rgba([128, 124, 114], 1);
    ctx.save();
    ctx.translate(22, 10);
    ctx.rotate(0.08);
    ctx.fillRect(-18, -4, 36, 8);
    ctx.strokeStyle = rgba(INK, 0.85);
    ctx.lineWidth = 1;
    ctx.strokeRect(-18, -4, 36, 8);
    ctx.restore();
  } },
  lightning_tree: { w: 60, h: 80, fx: 30, fy: 76, draw(ctx, rnd) {
    shadow(ctx, 30, 76, 18, 5, 0.25);
    stroke(ctx, 28, 76, 22, 50, 14, 22, 7, 2, rgba([30, 26, 24], 0.95));
    stroke(ctx, 32, 76, 38, 48, 46, 26, 7, 2, rgba([30, 26, 24], 0.95));
    branchOut(ctx, rnd, 14, 24, -2.2, 10, 1.6, 1);
    branchOut(ctx, rnd, 46, 28, -0.9, 10, 1.6, 1);
    // the split, still glowing
    line(ctx, [[30, 74], [30, 52]], 1.2, rgba([140, 170, 230], 0.8));
    // the crack at its roots
    line(ctx, [[30, 76], [36, 80], [42, 79]], 1.2, rgba(INK, 0.9));
  } },
  cave: { w: 80, h: 60, fx: 40, fy: 56, draw(ctx, rnd) {
    rockLump(ctx, rnd, 40, 56, 76, 40, 'summer', true);
    ctx.fillStyle = rgba([12, 10, 10], 0.95);
    ctx.beginPath();
    ctx.moveTo(32, 56);
    ctx.quadraticCurveTo(31, 36, 40, 34);
    ctx.quadraticCurveTo(49, 36, 48, 56);
    ctx.closePath();
    ctx.fill();
  } },
  wolfking: { w: 70, h: 54, fx: 35, fy: 50, draw(ctx, rnd) {
    rockLump(ctx, rnd, 35, 52, 64, 22, 'summer', true);
    // a huge grey wolf sitting on the rock
    ctx.fillStyle = rgba([92, 92, 96], 1);
    ctx.beginPath();
    ctx.moveTo(24, 34);
    ctx.quadraticCurveTo(26, 16, 38, 14);
    ctx.lineTo(42, 6);
    ctx.lineTo(45, 13);
    ctx.lineTo(52, 16);
    ctx.lineTo(46, 20);
    ctx.quadraticCurveTo(48, 30, 46, 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.85);
    ctx.lineWidth = 1;
    ctx.stroke();
    dab(ctx, 45, 15, 0.9, [230, 200, 80], 1, 1);
    dab(ctx, 40, 11, 2.4, [230, 230, 236], 0.9, 0.6);
    line(ctx, [[24, 32], [16, 34], [12, 31]], 2.4, rgba([92, 92, 96], 1));
  } },
  corpse: { w: 44, h: 34, fx: 22, fy: 30, draw(ctx, rnd) {
    darkTree(ctx, rnd, 30, 30, 40, 'autumn');
    ctx.fillStyle = rgba([90, 80, 70], 0.95);
    ctx.beginPath();
    ctx.ellipse(18, 26, 6, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    dab(ctx, 19, 18, 3, [190, 176, 150], 1, 1);
    dab(ctx, 13, 28, 2.2, [110, 100, 80], 1, 0.8);
  } },
  girl: { w: 24, h: 26, fx: 12, fy: 23, draw(ctx) {
    shadow(ctx, 12, 23, 8, 2, 0.2);
    ctx.fillStyle = rgba([170, 80, 70], 0.95);
    ctx.beginPath();
    ctx.ellipse(12, 18, 5.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    dab(ctx, 12, 10, 3.2, [226, 206, 176], 1, 1);
    dab(ctx, 12, 8.6, 3, INK, 0.9, 0.6);
  } },
  python: { w: 90, h: 50, fx: 45, fy: 46, draw(ctx) {
    ctx.strokeStyle = rgba([40, 60, 54], 0.96);
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(45, 36, 30, 10, 0, 0.2, Math.PI * 2 - 0.2);
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(45, 30, 18, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(60, 28);
    ctx.quadraticCurveTo(70, 14, 62, 6);
    ctx.stroke();
    dab(ctx, 60, 6, 5.5, [40, 60, 54], 1, 0.8);
    dab(ctx, 61, 3, 1.8, [70, 90, 80], 1, 1);
    dab(ctx, 63, 5, 0.9, [230, 200, 80], 1, 1);
    ctx.strokeStyle = rgba(INK, 0.35);
    ctx.lineWidth = 0.6;
    for (let a = 0; a < Math.PI * 2; a += 0.35) {
      ctx.beginPath();
      ctx.arc(45 + Math.cos(a) * 30, 36 + Math.sin(a) * 10, 2, 0, Math.PI);
      ctx.stroke();
    }
  } },
  sword_glint: { w: 40, h: 34, fx: 20, fy: 31, draw(ctx, rnd) {
    rockLump(ctx, rnd, 20, 31, 30, 14, 'summer', false);
    line(ctx, [[20, 20], [21, 8]], 2.2, rgba([210, 220, 230], 1));
    line(ctx, [[20, 20], [21, 8]], 0.6, rgba(INK, 0.6));
  } },
  // a notice board: two posts, a roof of boards, papers pinned up
  board: { w: 44, h: 44, fx: 22, fy: 41, draw(ctx, rnd) {
    shadow(ctx, 22, 41, 16, 3, 0.2);
    line(ctx, [[9, 41], [9, 10]], 2.2, rgba([92, 70, 48], 1));
    line(ctx, [[35, 41], [35, 10]], 2.2, rgba([92, 70, 48], 1));
    ctx.fillStyle = rgba([150, 116, 78], 1);
    ctx.fillRect(7, 14, 30, 18);
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 0.9;
    ctx.strokeRect(7, 14, 30, 18);
    // a little roof
    ctx.fillStyle = rgba([60, 56, 54], 1);
    ctx.beginPath();
    ctx.moveTo(4, 12);
    ctx.lineTo(22, 6);
    ctx.lineTo(40, 12);
    ctx.closePath();
    ctx.fill();
    // the papers
    for (let i = 0; i < 4; i++) {
      const x = 9 + i * 7 + rnd() * 1.5;
      const y = 16 + (i % 2) * 3 + rnd() * 2;
      ctx.fillStyle = rgba([240, 234, 214], 1);
      ctx.fillRect(x, y, 5.5, 8);
      line(ctx, [[x + 1, y + 2.5], [x + 4.5, y + 2.5]], 0.4, rgba(INK, 0.5));
      line(ctx, [[x + 1, y + 4.5], [x + 4.5, y + 4.5]], 0.4, rgba(INK, 0.5));
      dab(ctx, x + 2.7, y + 0.6, 0.6, [168, 50, 42], 1, 1);
    }
  } },
  // up where no road goes: a crane on its nest, an old man fishing, a sword's cut in the rock, a wreck
  crane_nest: { w: 46, h: 46, fx: 23, fy: 42, draw(ctx, rnd) {
    shadow(ctx, 23, 41, 18, 4, 0.22);
    // the nest: a ring of twigs
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      line(ctx, [[23 + Math.cos(a) * 15, 38 + Math.sin(a) * 4], [23 + Math.cos(a + 0.9) * 13, 37 + Math.sin(a + 0.9) * 3.5]], 1.1, rgba([96, 76, 52], 0.9));
    }
    dab(ctx, 17, 36, 2.6, [244, 242, 232], 1, 0.8);
    dab(ctx, 22, 37, 2.4, [240, 238, 228], 1, 0.8);
    // the crane standing over it, one leg drawn up
    line(ctx, [[30, 37], [30, 26]], 0.9, rgba(INK, 0.9));
    line(ctx, [[32, 37], [33, 31], [31, 29]], 0.9, rgba(INK, 0.9));
    ctx.fillStyle = rgba([250, 250, 248], 1);
    ctx.beginPath();
    ctx.ellipse(31, 22, 9, 5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.7);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    // black tail feathers, the long neck, the red crown
    stroke(ctx, 23, 24, 19, 26, 16, 25, 3, 1, rgba(INK, 0.85));
    line(ctx, [[37, 19], [38, 10], [36, 5]], 1.5, rgba([250, 250, 248], 1));
    line(ctx, [[37, 19], [38, 10], [36, 5]], 0.5, rgba(INK, 0.6));
    dab(ctx, 36, 4, 1.4, [196, 40, 36], 1, 1);
    line(ctx, [[36, 5], [41, 7]], 0.8, rgba(INK, 0.9));
  } },
  fisher: { w: 50, h: 40, fx: 18, fy: 36, draw(ctx) {
    shadow(ctx, 18, 36, 11, 3, 0.2);
    // a straw cape, a wide hat, sitting
    ctx.fillStyle = rgba([150, 128, 84], 0.97);
    ctx.beginPath();
    ctx.moveTo(10, 36);
    ctx.quadraticCurveTo(11, 22, 18, 20);
    ctx.quadraticCurveTo(25, 22, 26, 36);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    for (let y = 24; y < 36; y += 3) line(ctx, [[12, y], [24, y + 1]], 0.4, rgba(INK, 0.35));
    dab(ctx, 18, 18, 3, [226, 206, 176], 1, 1);
    ctx.fillStyle = rgba([180, 156, 100], 1);
    ctx.beginPath();
    ctx.moveTo(8, 17);
    ctx.lineTo(18, 9);
    ctx.lineTo(28, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // the rod out over the water, the line down
    line(ctx, [[24, 26], [37, 12], [49, 4]], 0.9, rgba([96, 76, 52], 1));
    line(ctx, [[49, 4], [49, 30]], 0.35, rgba(INK, 0.55));
  } },
  // (2.3) the ferryman's boat at 墟底, waiting where it came down (world/maps/guixu.js xd_boat): a narrow hull on the
  // silver water, the old man at the stern in his straw hat and cape, his pole down into the dark, his pipe a red point
  skiff: { w: 70, h: 48, fx: 35, fy: 42, draw(ctx) {
    shadow(ctx, 35, 42, 28, 4, 0.18);
    // the hull: low, long, its ends turned up
    ctx.fillStyle = rgba([84, 64, 46], 0.97);
    ctx.beginPath();
    ctx.moveTo(6, 33);
    ctx.quadraticCurveTo(10, 41, 35, 42);
    ctx.quadraticCurveTo(60, 41, 66, 32);
    ctx.lineTo(60, 35);
    ctx.quadraticCurveTo(35, 37, 11, 35);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.85);
    ctx.lineWidth = 0.9;
    ctx.stroke();
    line(ctx, [[12, 36.5], [35, 38.6], [58, 36.4]], 0.5, rgba([150, 120, 84], 0.7));
    // the old man at the stern: cape, hat
    ctx.fillStyle = rgba([150, 128, 84], 0.97);
    ctx.beginPath();
    ctx.moveTo(44, 36);
    ctx.quadraticCurveTo(45, 22, 50, 19);
    ctx.quadraticCurveTo(55, 22, 56, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (let y = 24; y < 36; y += 3) line(ctx, [[46, y], [55, y + 1]], 0.4, rgba(INK, 0.35));
    dab(ctx, 50, 17, 2.6, [226, 206, 176], 1, 1);
    ctx.fillStyle = rgba([180, 156, 100], 1);
    ctx.beginPath();
    ctx.moveTo(41, 16);
    ctx.lineTo(50, 8.5);
    ctx.lineTo(59, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // the pole, down past the bow into the water
    line(ctx, [[47, 22], [30, 30], [12, 44]], 1, rgba([96, 120, 74], 1));
    // his pipe: the one red thing down here
    dab(ctx, 45.5, 19.5, 1.1, [236, 96, 60], 1, 1);
  } },
  // (2.3) 玄微 on the reef: the page in his hand; and, once it is yours (this life or one before), his hands empty —
  // sitting on a low wet rock (the reef itself lies under 歸墟's dark: art/worldview.js drawDeep)
  xuanwei: { w: 64, h: 50, fx: 32, fy: 45, draw(ctx, rnd) {
    xuanweiOnReef(ctx, rnd, true);
  } },
  xuanwei_empty: { w: 64, h: 50, fx: 32, fy: 45, draw(ctx, rnd) {
    xuanweiOnReef(ctx, rnd, false);
  } },
  sword_scar: { w: 70, h: 30, fx: 35, fy: 24, draw(ctx, rnd) {
    rockLump(ctx, rnd, 35, 26, 66, 12, 'summer', false);
    // the cut: a long dark cleft, a cold light along its lip
    ctx.fillStyle = rgba([16, 14, 14], 0.95);
    ctx.beginPath();
    ctx.moveTo(4, 22);
    ctx.quadraticCurveTo(35, 17, 66, 21);
    ctx.quadraticCurveTo(35, 24, 4, 22);
    ctx.closePath();
    ctx.fill();
    line(ctx, [[8, 20.6], [35, 17.6], [62, 20]], 0.7, rgba([180, 210, 235], 0.85));
  } },
  wreck: { w: 60, h: 26, fx: 30, fy: 22, draw(ctx) {
    shadow(ctx, 30, 22, 26, 4, 0.2);
    ctx.save();
    ctx.translate(30, 16);
    ctx.rotate(-0.12);
    ctx.fillStyle = rgba([92, 70, 48], 0.95);
    ctx.beginPath();
    ctx.moveTo(-26, -2);
    ctx.quadraticCurveTo(0, 10, 24, -4);
    ctx.lineTo(18, 2);
    ctx.quadraticCurveTo(0, 8, -20, 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 0.9;
    ctx.stroke();
    // a broken mast, ribs showing
    line(ctx, [[-4, 3], [-8, -12]], 1.4, rgba([80, 60, 42], 1));
    for (let x = -14; x < 16; x += 6) line(ctx, [[x, 1], [x + 1, -3]], 0.8, rgba(INK, 0.6));
    ctx.restore();
  } },
  herb: { w: 20, h: 22, fx: 10, fy: 20, draw(ctx, rnd) {
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.45;
      stroke(ctx, 10, 20, 10 + Math.cos(a) * 4, 20 + Math.sin(a) * 6, 10 + Math.cos(a) * 8, 20 + Math.sin(a) * 12, 2.4, 0.4, rgba([70, 130, 90], 0.95));
    }
    dab(ctx, 10, 8, 1.8, [240, 236, 200], 1, 1);
  } },
  // (2.2) 海市, on the night of the full moon (world/maps/guixu.js hs_stalls): two stalls up out of the sea on wet stone,
  // their awnings the deep blue and old gold of the one who owns the street (and a red gone dull); shells, coral, a
  // celadon jar, pearls; keepers too thin and too tall, in hats, sitting very still; paper lanterns on poles at either
  // end and strung between, that light the sea (worldview lamps: SEA_STALL_LAMPS)
  sea_stalls: { w: 156, h: 92, fx: 78, fy: 84, draw(ctx, rnd) {
    shadow(ctx, 78, 84, 70, 6, 0.18);
    // the stones, wet: a sheen of the sea still on them
    for (let i = 0; i < 9; i++) line(ctx, [[10 + i * 16 + rnd() * 6, 86], [22 + i * 16 + rnd() * 6, 86]], 0.7, rgba([150, 200, 210], 0.55));
    for (const [cx, awn] of [[48, [34, 52, 82]], [110, [128, 58, 50]]]) {
      const x0 = cx - 26;
      const x1 = cx + 26;
      // the keeper behind it: thin, too tall, a broad hat, still as a post
      ctx.fillStyle = rgba([70, 86, 100], 0.95);
      ctx.beginPath();
      ctx.moveTo(cx - 4, 72);
      ctx.lineTo(cx - 2.6, 51);
      ctx.lineTo(cx + 2.6, 51);
      ctx.lineTo(cx + 4, 72);
      ctx.closePath();
      ctx.fill();
      dab(ctx, cx, 49, 2.4, [214, 206, 190], 1, 1.1);
      ctx.fillStyle = rgba([120, 110, 84], 0.98);
      ctx.beginPath();
      ctx.moveTo(cx - 8.5, 47.5);
      ctx.lineTo(cx, 42.5);
      ctx.lineTo(cx + 8.5, 47.5);
      ctx.closePath();
      ctx.fill();
      line(ctx, [[cx - 8.5, 47.5], [cx + 8.5, 47.5]], 0.5, rgba(INK, 0.6));
      // long thin fingers on the board
      for (let k = -1; k <= 1; k += 2) line(ctx, [[cx + k * 3, 64], [cx + k * 9, 70], [cx + k * 12, 70]], 0.6, rgba([214, 206, 190], 0.9));
      // the board on its trestles, black with the sea
      ctx.fillStyle = rgba([58, 48, 40], 1);
      ctx.fillRect(x0, 70, x1 - x0, 4);
      line(ctx, [[x0 + 3, 74], [x0 + 3, 84]], 1.2, rgba([58, 48, 40], 1));
      line(ctx, [[x1 - 3, 74], [x1 - 3, 84]], 1.2, rgba([58, 48, 40], 1));
      // what is on it: shells, a branch of coral, a celadon jar, pearls
      for (let i = 0; i < 4; i++) dab(ctx, x0 + 6 + rnd() * (x1 - x0 - 12), 68.5, 2, [236, 206, 196], 0.95, 0.7);
      line(ctx, [[x0 + 10, 70], [x0 + 11, 63], [x0 + 9, 60]], 1, rgba([196, 70, 60], 0.95));
      line(ctx, [[x0 + 11, 65], [x0 + 14, 61]], 0.8, rgba([196, 70, 60], 0.95));
      dab(ctx, x1 - 10, 66, 3, [128, 168, 150], 1, 1.2);
      for (let i = 0; i < 5; i++) dab(ctx, cx - 4 + i * 2.2, 69, 0.9, [246, 244, 236], 1, 1);
      // the awning on its poles, high enough to sit under
      line(ctx, [[x0, 70], [x0, 40]], 1, rgba([58, 48, 40], 1));
      line(ctx, [[x1, 70], [x1, 40]], 1, rgba([58, 48, 40], 1));
      ctx.fillStyle = rgba(awn, 0.94);
      ctx.beginPath();
      ctx.moveTo(x0 - 4, 40);
      ctx.lineTo(x1 + 4, 40);
      ctx.lineTo(x1 + 1, 32);
      ctx.lineTo(x0 - 1, 32);
      ctx.closePath();
      ctx.fill();
      line(ctx, [[x0 - 4, 40], [x1 + 4, 40]], 1, rgba(GOLD, 0.9));
      for (let x = x0; x <= x1; x += 6) line(ctx, [[x, 40], [x, 42.5]], 0.7, rgba(awn, 0.9));
    }
    // poles at either end, a lantern on each; small ones strung between
    for (const x of [8, 148]) {
      line(ctx, [[x, 86], [x, 14]], 1.3, rgba([58, 48, 40], 1));
      line(ctx, [[x, 16], [x + (x < 78 ? 8 : -8), 16]], 1, rgba([58, 48, 40], 1));
    }
    ctx.strokeStyle = rgba(INK, 0.45);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(8, 20);
    ctx.quadraticCurveTo(78, 34, 148, 20);
    ctx.stroke();
    for (const x of [16, 140]) seaLantern(ctx, x, 26, 5);
    for (let k = 1; k <= 5; k++) {
      const x = 8 + (140 * k) / 6;
      const sag = 20 + 7 * (1 - ((x - 78) / 70) ** 2);
      seaLantern(ctx, x, sag + 4, 2.6);
    }
  } },
  // (2.2) 海市's stall of names (hs_names): a frame hung thick with strips of paper, each a name written small; an
  // inkstone and a brush on the board; one lantern
  name_stall: { w: 84, h: 82, fx: 42, fy: 76, draw(ctx, rnd) {
    shadow(ctx, 42, 76, 34, 5, 0.18);
    for (let i = 0; i < 5; i++) line(ctx, [[6 + i * 16 + rnd() * 5, 78], [16 + i * 16 + rnd() * 5, 78]], 0.7, rgba([150, 200, 210], 0.55));
    // the frame
    line(ctx, [[14, 76], [14, 22]], 1.4, rgba([58, 48, 40], 1));
    line(ctx, [[70, 76], [70, 22]], 1.4, rgba([58, 48, 40], 1));
    line(ctx, [[10, 24], [74, 24]], 1.6, rgba([58, 48, 40], 1));
    // the names, hanging
    for (let i = 0; i < 13; i++) {
      const x = 17 + i * 4.2 + rnd() * 1.2;
      const len = 12 + rnd() * 16;
      const tone = rnd() < 0.3 ? [236, 222, 176] : [244, 240, 228];
      ctx.fillStyle = rgba(tone, 0.96);
      ctx.fillRect(x - 1.5, 25, 3, len);
      for (let y = 28; y < 23 + len; y += 3.2) line(ctx, [[x - 0.7, y], [x + 0.7, y]], 0.5, rgba(INK, 0.6));
    }
    // the board: an inkstone, a brush, a few strips not yet hung
    ctx.fillStyle = rgba([58, 48, 40], 1);
    ctx.fillRect(18, 62, 48, 4);
    line(ctx, [[21, 66], [21, 76]], 1.1, rgba([58, 48, 40], 1));
    line(ctx, [[63, 66], [63, 76]], 1.1, rgba([58, 48, 40], 1));
    dab(ctx, 28, 60.5, 3.4, [40, 40, 44], 1, 0.6);
    line(ctx, [[36, 61], [46, 58]], 0.9, rgba([140, 110, 70], 1));
    dab(ctx, 46.5, 57.8, 0.9, INK, 1, 1);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = rgba([244, 240, 228], 0.95);
      ctx.fillRect(50 + i * 4, 59, 2.6, 3);
    }
    seaLantern(ctx, 74, 30, 4.2);
  } },
};

/** (2.2) A paper lantern of 海市: pale paper, a band of red, a gold tassel — and a halo of its own light baked about it. */
function seaLantern(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4);
  g.addColorStop(0, 'rgba(255,226,160,0.5)');
  g.addColorStop(1, 'rgba(255,226,160,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8);
  line(ctx, [[x, y - r * 1.9], [x, y - r]], 0.6, rgba(INK, 0.8));
  dab(ctx, x, y, r, [252, 236, 200], 1, 1.25);
  line(ctx, [[x - r * 0.9, y], [x + r * 0.9, y]], r * 0.35, rgba([190, 60, 48], 0.85));
  line(ctx, [[x - r * 0.5, y - r * 1.15], [x + r * 0.5, y - r * 1.15]], 0.8, rgba([58, 48, 40], 0.9));
  line(ctx, [[x, y + r * 1.2], [x, y + r * 2]], 0.8, rgba(GOLD, 0.95));
}

/** (2.2) Where the lanterns of 海市's props hang, from the prop's foot: lit at night (worldview.js, world3d.js lights). */
export const PROP_LAMPS = {
  sea_stalls: [[-62, -58, 1], [62, -58, 1], [-47, -54, 0.45], [-23, -53, 0.45], [0, -53, 0.45], [23, -53, 0.45], [47, -54, 0.45]],
  name_stall: [[32, -46, 0.8]],
  // (3.1) not a lantern: the mouth of 百煉坊's furnace
  forge: [[-8, -6, 1], [-8, -30, 0.35]],
};

/** Is there a drawing of this kind of thing? */
export const hasProp = (kind) => !!PROPS[kind];

export function propSprite(kind) {
  const p = PROPS[kind];
  if (!p) return null;
  return bake(`p:${kind}`, p.w, p.h, p.fx, p.fy, (ctx, rnd) => p.draw(ctx, rnd));
}
