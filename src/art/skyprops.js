// (3.0) The things of 天傾 you walk up to: the fire of 候門坡 that burns on nothing, the board, the stove; the stars that
// have come down, each with its line; the five heaps of the sky's menders; what is cut in the wall of a pit, in a standing
// stone, along the inside of a pillar. sprites.js lays them among its PROPS (foot at fx, fy; baked at two pixels a unit)
// and lends its brushes. What moves of them (a flame, steam, a star that breathes) is painted live over the sprite:
// liveProp, called by both views.

import { INK, rgba } from './ink.js';
import { GRAVE_LIVE } from './graveprops.js';

const BLACK = [58, 56, 64];
const BLACK_LIT = [104, 102, 110];
const PAPER = [238, 230, 206];
const EARTH = [150, 136, 116];
const EARTH_DARK = [92, 80, 68];
const LIGHT = [226, 236, 255];
const FONT = "'LXGW WenKai TC', 'Kaiti TC', 'STKaiti', 'BiauKai', serif";

/** A stone of few faces, foot at (x, y), w wide and h high: col its lit face, dark its far one. */
function facet(ctx, rnd, x, y, w, h, col, dark, edge = 0.8) {
  const top = [[x - w * 0.32, y - h * (0.78 + rnd() * 0.14)], [x + w * 0.1, y - h], [x + w * 0.4, y - h * (0.7 + rnd() * 0.12)]];
  const pts = [[x - w * 0.5, y - h * 0.12], ...top, [x + w * 0.5, y - h * 0.18], [x + w * 0.3, y], [x - w * 0.34, y]];
  ctx.fillStyle = rgba(col, 1);
  ctx.beginPath();
  pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
  ctx.closePath();
  ctx.fill();
  const mid = [x - w * 0.06, y - h * 0.5];
  ctx.fillStyle = rgba(dark, 1);
  ctx.beginPath();
  ctx.moveTo(...pts[0]);
  ctx.lineTo(...top[0]);
  ctx.lineTo(...mid);
  ctx.lineTo(x - w * 0.12, y);
  ctx.lineTo(x - w * 0.34, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, edge);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
  ctx.closePath();
  ctx.stroke();
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(...top[1]);
  ctx.lineTo(...mid);
  ctx.lineTo(x - w * 0.12, y);
  ctx.stroke();
  return { top, mid };
}

/** The shallow hole a star made, seen from above: turned earth about it. torn: its edge furred and curled up, like paper something was pulled out of. */
function pit(ctx, rnd, x, y, rx, ry, { torn = false, hard = false } = {}) {
  ctx.fillStyle = rgba(EARTH, 0.95);
  ctx.beginPath();
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const q = 1.16 + rnd() * (hard ? 0.05 : 0.16);
    const px = x + Math.cos(a) * rx * q;
    const py = y + Math.sin(a) * ry * q;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.fill();
  const g = ctx.createLinearGradient(0, y - ry, 0, y + ry);
  g.addColorStop(0, rgba([54, 46, 42], 1));
  g.addColorStop(1, rgba([112, 98, 84], 1));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.55);
  ctx.lineWidth = 0.7;
  ctx.stroke();
  if (!torn) return;
  // fibres standing up all along the edge
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + rnd() * 0.1;
    const px = x + Math.cos(a) * rx;
    const py = y + Math.sin(a) * ry;
    const up = 2.4 + rnd() * 3.4;
    ctx.strokeStyle = rgba(PAPER, 0.95);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + Math.cos(a) * 2, py - up * 0.5, px + Math.cos(a) * (3.4 + rnd() * 1.6), py + Math.sin(a) * 1.2 - up);
    ctx.stroke();
  }
}

/** A soft round of light, baked in. */
function halo(ctx, x, y, r, c, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(c, a));
  g.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** A fallen star: a stone the size of two fists, a light in its seams, a line of writing on the side it shows. */
function star(ctx, rnd, x, y, w, h, { col = [186, 194, 212], dark = [122, 130, 152], seam = LIGHT, write = true } = {}) {
  const { mid } = facet(ctx, rnd, x, y, w, h, col, dark);
  ctx.strokeStyle = rgba(seam, 0.95);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.1, y - h);
  ctx.lineTo(...mid);
  ctx.lineTo(x - w * 0.12, y);
  ctx.moveTo(...mid);
  ctx.lineTo(x + w * 0.24, y - h * 0.2);
  ctx.stroke();
  if (!write) return;
  ctx.fillStyle = rgba(INK, 0.75);
  for (let i = 0; i < 5; i++) ctx.fillRect(x + w * 0.1 + (i % 2) * 0.2, y - h * 0.82 + i * h * 0.12, 1.3, 0.9);
}

/** A tall stone with a flat top, foot at (x, y). */
function ledge(ctx, rnd, x, y) {
  ctx.fillStyle = 'rgba(20,18,20,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  facet(ctx, rnd, x, y + 1, 32, 47, [150, 144, 142], [96, 92, 96]);
  ctx.fillStyle = rgba([186, 180, 174], 1);
  ctx.beginPath();
  ctx.ellipse(x + 1, y - 42.4, 10.5, 3.4, 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.7);
  ctx.lineWidth = 0.7;
  ctx.stroke();
}

/** Lines of writing too small to read: columns top to bottom, right to left. */
function script(ctx, rnd, x, y, cols, rows, step, c, a, size = 1.2) {
  ctx.fillStyle = rgba(c, a);
  for (let i = 0; i < cols; i++) {
    const n = Math.max(2, rows - Math.floor(rnd() * 3));
    for (let j = 0; j < n; j++) {
      ctx.fillRect(x - i * step, y + j * step * 0.78, size * (0.7 + rnd() * 0.5), 0.55);
      ctx.fillRect(x - i * step + size * 0.3, y + j * step * 0.78 - 0.5, 0.5, 1.5);
    }
  }
}

/**
 * The props, given sprites.js's brushes (dab, shadow, line).
 * @returns {Record<string, { w: number, h: number, fx: number, fy: number, draw: Function }>}
 */
export function skyProps({ dab, shadow, line }) {
  return {
    // ── 候門坡 ──
    // the fire: a ring of black stones worn smooth, and nothing in it at all — the flame is painted live
    hm_fire: { w: 60, h: 34, fx: 30, fy: 24, draw(ctx, rnd) {
      shadow(ctx, 30, 23, 27, 9, 0.3);
      dab(ctx, 30, 21, 17, [38, 34, 34], 0.85, 0.42);
      halo(ctx, 30, 20, 22, [255, 196, 110], 0.5);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2 + 0.2;
        const x = 30 + Math.cos(a) * 20;
        const y = 21 + Math.sin(a) * 8.4;
        facet(ctx, rnd, x, y + 3, 9 + rnd() * 2, 6 + rnd() * 2, Math.sin(a) < 0 ? [146, 122, 104] : BLACK_LIT, BLACK);
      }
    } },
    // the board: one block of black stone, its edge polished by sleeves; a game a hundred moves in
    hm_board: { w: 58, h: 40, fx: 29, fy: 34, draw(ctx, rnd) {
      shadow(ctx, 29, 33, 27, 6, 0.3);
      ctx.fillStyle = rgba([44, 42, 48], 1);
      ctx.fillRect(9, 20, 40, 13);
      ctx.fillStyle = rgba([66, 64, 72], 1);
      ctx.fillRect(9, 20, 40, 3);
      ctx.strokeStyle = rgba(INK, 0.9);
      ctx.lineWidth = 0.9;
      ctx.strokeRect(9, 20, 40, 13);
      // its top, tilted to be seen
      ctx.fillStyle = rgba([92, 90, 98], 1);
      ctx.beginPath();
      ctx.moveTo(9, 21);
      ctx.lineTo(13, 6);
      ctx.lineTo(45, 6);
      ctx.lineTo(49, 21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const at = (u, v) => [13 + (9 - 13) * v + (32 + 8 * v) * u, 6 + 15 * v];
      for (let i = 0; i <= 8; i++) {
        const q = 0.06 + (i / 8) * 0.88;
        line(ctx, [at(q, 0.06), at(q, 0.94)], 0.35, 'rgba(214,210,200,0.55)');
        line(ctx, [at(0.05, q), at(0.95, q)], 0.35, 'rgba(214,210,200,0.55)');
      }
      for (let i = 0; i < 30; i++) {
        const [x, y] = at(0.06 + Math.floor(rnd() * 9) * 0.11, 0.06 + Math.floor(rnd() * 9) * 0.11);
        dab(ctx, x, y, 1.6, i % 2 ? [244, 242, 236] : [18, 17, 20], 1, 0.62);
      }
    } },
    // the stove, its kettle; and the bowls: four the right way up, a long row turned over
    hm_stove: { w: 108, h: 44, fx: 34, fy: 38, draw(ctx, rnd) {
      shadow(ctx, 34, 37, 19, 5, 0.32);
      ctx.fillStyle = rgba([132, 96, 74], 1);
      ctx.beginPath();
      ctx.moveTo(20, 20);
      ctx.lineTo(48, 20);
      ctx.quadraticCurveTo(51, 32, 45, 37);
      ctx.lineTo(23, 37);
      ctx.quadraticCurveTo(17, 32, 20, 20);
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.85);
      ctx.lineWidth = 0.9;
      ctx.stroke();
      // its mouth, the fire in it
      dab(ctx, 34, 31, 6, [40, 24, 20], 1, 0.7);
      dab(ctx, 34, 32, 4.4, [246, 150, 60], 0.95, 0.6);
      dab(ctx, 34, 32.6, 2.4, [255, 232, 160], 1, 0.6);
      // the kettle, black, a handle over it
      ctx.fillStyle = rgba([52, 50, 54], 1);
      ctx.beginPath();
      ctx.ellipse(34, 15, 9.5, 6.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      line(ctx, [[42, 15], [48, 11]], 1.9, rgba([52, 50, 54], 1));
      ctx.strokeStyle = rgba([84, 80, 82], 1);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(34, 11, 7, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      dab(ctx, 34, 8.6, 1.6, [84, 80, 82], 1, 0.8);
      // the bowls, along a flat stone
      ctx.fillStyle = rgba([112, 108, 112], 1);
      ctx.beginPath();
      ctx.moveTo(54, 33);
      ctx.lineTo(105, 31);
      ctx.lineTo(107, 37);
      ctx.lineTo(55, 39);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.6);
      ctx.lineWidth = 0.6;
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const x = 57.5 + i * 4.1;
        const y = 33.6 - i * 0.16;
        ctx.fillStyle = rgba([206, 192, 168], 1);
        ctx.strokeStyle = rgba(INK, 0.7);
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        // (the first four stand open; the rest are turned down)
        if (i < 4) ctx.arc(x, y - 1.6, 2, 0, Math.PI);
        else ctx.arc(x, y + 0.4, 2, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } },
    // 雲娘's shelf: under the eaves, jars and bowls and a bundle of an umbrella's ribs
    hm_shelf: { w: 58, h: 46, fx: 29, fy: 42, draw(ctx, rnd) {
      shadow(ctx, 29, 41, 26, 4, 0.26);
      const wood = rgba([104, 80, 58], 1);
      for (const x of [6, 52]) line(ctx, [[x, 42], [x, 6]], 2.4, wood);
      for (const y of [10, 23, 36]) {
        ctx.fillStyle = wood;
        ctx.fillRect(4, y, 50, 2.4);
        line(ctx, [[4, y + 2.4], [54, y + 2.4]], 0.6, rgba(INK, 0.75));
      }
      // jars, stoppered with red
      for (let i = 0; i < 5; i++) {
        const x = 11 + i * 7.4;
        dab(ctx, x, 6.6, 2.8, i % 2 ? [226, 224, 214] : [92, 118, 124], 1, 1.1);
        dab(ctx, x, 3.4, 1.2, [172, 54, 44], 1, 0.7);
      }
      // bowls, one inside another
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
        ctx.fillStyle = rgba([200, 184, 158], 1);
        ctx.strokeStyle = rgba(INK, 0.6);
        ctx.lineWidth = 0.4;
        ctx.beginPath();
        ctx.arc(11 + i * 8.4, 20.6 - j * 1.7, 3, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // the ribs of umbrellas, tied
      for (let i = 0; i < 9; i++) line(ctx, [[36 + i * 1.1, 22.6], [39 + i * 1.5 + rnd(), 11.5]], 0.8, rgba([176, 146, 96], 1));
      line(ctx, [[37, 18.6], [48, 18.4]], 1, rgba([150, 48, 40], 1));
      // folded cloth on the lowest
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = rgba([[150, 160, 168], [196, 186, 164], [120, 134, 146], [214, 206, 188]][i], 1);
        ctx.fillRect(10 + i * 10, 29.5, 8.6, 6.4);
        line(ctx, [[10 + i * 10, 32.6], [18.6 + i * 10, 32.6]], 0.4, rgba(INK, 0.5));
      }
    } },

    // ── 落星原 ──
    star: { w: 54, h: 40, fx: 27, fy: 28, draw(ctx, rnd) {
      pit(ctx, rnd, 27, 27, 17, 7);
      halo(ctx, 27, 21, 20, LIGHT, 0.8);
      star(ctx, rnd, 27, 29, 17, 15);
    } },
    star_pit: { w: 54, h: 40, fx: 27, fy: 28, draw(ctx, rnd) {
      pit(ctx, rnd, 27, 27, 16, 6.6, { torn: true });
    } },
    // your own: a hollow the length of a man lying down, its edge long since hard, and nothing in it
    star_own: { w: 92, h: 40, fx: 46, fy: 26, draw(ctx, rnd) {
      pit(ctx, rnd, 46, 24, 33, 10, { hard: true });
      ctx.strokeStyle = rgba(EARTH_DARK, 0.6);
      ctx.lineWidth = 0.7;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(46, 24.6 + i * 0.7, 27 - i * 7, 7 - i * 2, 0, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    } },
    star_burnt: { w: 54, h: 40, fx: 27, fy: 28, draw(ctx, rnd) {
      pit(ctx, rnd, 27, 27, 17, 7);
      halo(ctx, 29, 21, 16, LIGHT, 0.55);
      star(ctx, rnd, 27, 29, 18, 15, { dark: [30, 26, 26] });
      ctx.save();
      ctx.beginPath();
      ctx.rect(16, 12, 10.4, 18);
      ctx.clip();
      for (let i = 0; i < 14; i++) dab(ctx, 18 + rnd() * 7, 17 + rnd() * 11, 1 + rnd() * 1.6, [26, 22, 22], 0.55, 1);
      ctx.restore();
    } },
    // the founder's: twice the rest, square as a stone tablet, the blue-green of his mountain
    star_tall: { w: 56, h: 62, fx: 28, fy: 50, draw(ctx, rnd) {
      pit(ctx, rnd, 28, 49, 20, 7.6);
      halo(ctx, 28, 34, 27, [168, 236, 220], 0.6);
      ctx.fillStyle = rgba([112, 166, 156], 1);
      ctx.beginPath();
      ctx.moveTo(18, 50);
      ctx.lineTo(17, 17);
      ctx.lineTo(37, 14);
      ctx.lineTo(39, 49);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgba([70, 116, 112], 1);
      ctx.beginPath();
      ctx.moveTo(18, 50);
      ctx.lineTo(17, 17);
      ctx.lineTo(22, 16.3);
      ctx.lineTo(23, 50);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.85);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(18, 50);
      ctx.lineTo(17, 17);
      ctx.lineTo(37, 14);
      ctx.lineTo(39, 49);
      ctx.closePath();
      ctx.stroke();
      script(ctx, rnd, 35, 20, 3, 8, 4, [232, 252, 244], 0.95, 1.8);
    } },
    // a whole village's, side by side, and every one of them empty
    star_pits: { w: 150, h: 78, fx: 75, fy: 58, draw(ctx, rnd) {
      for (const [x, y, r] of [[34, 20, 11], [62, 15, 9], [88, 19, 11], [116, 22, 10], [20, 37, 10], [48, 35, 12], [77, 36, 10], [103, 40, 12], [131, 42, 10], [36, 55, 11], [64, 56, 12], [92, 58, 10], [118, 60, 11]]) {
        pit(ctx, rnd, x, y, r, r * 0.42, { torn: true });
      }
    } },
    // the one still warm: red as a coal out of the stove; by it the highest stone hereabouts
    star_warm: { w: 104, h: 74, fx: 66, fy: 60, draw(ctx, rnd) {
      ledge(ctx, rnd, 26, 56);
      pit(ctx, rnd, 66, 59, 17, 7);
      star(ctx, rnd, 66, 61, 18, 15, { col: [226, 92, 54], dark: [142, 44, 34], seam: [255, 226, 150] });
    } },
    // that stone after you had set it up there: nothing on it any more, and the hole it made, empty
    star_ledge: { w: 104, h: 74, fx: 66, fy: 60, draw(ctx, rnd) {
      ledge(ctx, rnd, 26, 56);
      pit(ctx, rnd, 66, 59, 17, 7);
      dab(ctx, 27, 13.6, 4.4, [120, 84, 70], 0.6, 0.4);
    } },
    star_frost: { w: 58, h: 44, fx: 29, fy: 31, draw(ctx, rnd) {
      pit(ctx, rnd, 29, 30, 17, 7);
      dab(ctx, 29, 30, 15, [232, 242, 250], 0.75, 0.4);
      halo(ctx, 29, 22, 19, [206, 232, 255], 0.75);
      star(ctx, rnd, 29, 32, 18, 16, { col: [216, 232, 246], dark: [150, 178, 206] });
      for (let i = 0; i < 11; i++) {
        const a = Math.PI + (i / 10) * Math.PI;
        const x = 29 + Math.cos(a) * 9;
        const y = 24 + Math.sin(a) * 8;
        line(ctx, [[x, y], [x + Math.cos(a) * (2 + rnd() * 3.4), y + Math.sin(a) * (2 + rnd() * 3.4)]], 0.8, 'rgba(248,253,255,0.98)');
      }
    } },

    // ── 補天坑 ──
    // five heaps in a ring — 青 赤 黃 白 黑 — the yellow the least of them
    five_heaps: { w: 156, h: 96, fx: 78, fy: 64, draw(ctx, rnd) {
      const heaps = [
        [78, 36, [92, 132, 130], [58, 90, 92], 1], [128, 50, [172, 88, 70], [118, 54, 46], 0.95], [108, 84, [206, 172, 96], [150, 118, 60], 0.45],
        [48, 84, [226, 222, 212], [166, 162, 156], 1], [28, 50, [70, 68, 76], [38, 37, 43], 1.05],
      ];
      for (const [x, y, c, d, k] of heaps) {
        shadow(ctx, x, y, 24 * k, 7 * k, 0.3);
        const rows = k < 0.6 ? 2 : 4;
        for (let r = 0; r < rows; r++) {
          const n = rows - r + (k < 0.6 ? 1 : 0);
          for (let i = 0; i < n; i++) facet(ctx, rnd, x + (i - (n - 1) / 2) * 9.4 + (rnd() - 0.5) * 2, y - r * 6.6 + (rnd() - 0.5), 11 + rnd() * 2, 9 + rnd() * 1.5, c, d);
        }
      }
    } },
    // four lines in the wall of the pit, rubbed bright by hands
    wall_words: { w: 66, h: 56, fx: 33, fy: 51, draw(ctx, rnd) {
      shadow(ctx, 33, 50, 30, 5, 0.26);
      facet(ctx, rnd, 33, 51, 58, 46, [156, 142, 126], [108, 96, 86]);
      dab(ctx, 38, 27, 17, [214, 202, 182], 0.65, 0.8);
      ctx.fillStyle = rgba([58, 46, 40], 0.92);
      ctx.font = `5.4px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ['擇其色純者', '和以膠調如', '先拂其塵後', '黃者最費省'].forEach((t, i) => [...t].forEach((c, j) => ctx.fillText(c, 50 - i * 8, 15 + j * 6)));
    } },

    // ── 雷澤 ──
    // what drifts in to the shore: flakes of black no bigger than a dot, a stroke, a hook
    ink_drift: { w: 96, h: 34, fx: 48, fy: 20, draw(ctx, rnd) {
      for (let i = 0; i < 170; i++) {
        const x = 6 + rnd() * 84;
        const mid = 17 + Math.sin(x * 0.09) * 4;
        const y = mid + (rnd() - 0.5) * 15 * (1 - Math.abs(x - 48) / 60);
        const kind = i % 4;
        const c = rgba([22, 19, 20], 0.72 + rnd() * 0.28);
        if (kind === 0) dab(ctx, x, y, 0.7 + rnd() * 0.7, [22, 19, 20], 0.9, 0.8);
        else if (kind === 1) line(ctx, [[x, y], [x + 1.6 + rnd() * 2.6, y - 0.3]], 0.8, c);
        else if (kind === 2) line(ctx, [[x, y], [x + 0.2, y + 1.6 + rnd() * 1.6]], 0.8, c);
        else line(ctx, [[x, y], [x + 1.6, y + 0.2], [x + 1.2, y + 1.7]], 0.7, c);
      }
      line(ctx, [[8, 25], [34, 28], [62, 26], [90, 28]], 0.7, 'rgba(210,222,240,0.6)');
    } },

    // ── 大荒隅 ──
    // the stone that measures the sky: a line to each time someone looked, each in another hand, each a little lower
    sky_marks: { w: 60, h: 92, fx: 30, fy: 86, draw(ctx, rnd) {
      shadow(ctx, 30, 85, 27, 7, 0.32);
      const { top } = facet(ctx, rnd, 30, 86, 42, 80, [150, 144, 140], [98, 94, 96]);
      const y0 = top[1][1] + 12;
      ctx.fillStyle = rgba([44, 38, 38], 0.95);
      for (let i = 0; i < 5; i++) {
        const y = y0 + i * 7.4;
        const x0 = 27.6 + rnd() * 2;
        for (let j = 0; j < 7; j++) {
          ctx.fillRect(x0 + j * 2.5, y, 1.7, 0.7);
          ctx.fillRect(x0 + j * 2.5 + 0.5, y - 1.1, 0.7, 3);
          ctx.fillRect(x0 + j * 2.5, y + 1.5, 1.5 * rnd() + 0.4, 0.6);
        }
      }
      // (below the last of them, a good deal of stone with nothing on it)
      // lichen at its foot
      for (let i = 0; i < 7; i++) dab(ctx, 16 + rnd() * 28, 78 + rnd() * 6, 1.8, [150, 152, 120], 0.6, 0.7);
    } },

    // ── the pillar ──
    // the hole in the middle of its broken end
    pillar_hole: { w: 78, h: 70, fx: 39, fy: 62, draw(ctx, rnd) {
      const edge = (k) => {
        ctx.beginPath();
        for (let i = 0; i <= 22; i++) {
          const a = Math.PI + (i / 22) * Math.PI;
          const q = 1 + Math.sin(i * 2.4) * 0.05 + (rnd() - 0.5) * 0.05;
          const x = 39 + Math.cos(a) * 29 * k * q;
          const y = 60 + Math.sin(a) * 50 * k * q;
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.closePath();
      };
      ctx.fillStyle = rgba([118, 112, 112], 1);
      edge(1.14);
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.8);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = rgba([22, 20, 24], 1);
      edge(0.96);
      ctx.fill();
      // the steps in it lie on their side: it was a way up, once
      for (let i = 0; i < 6; i++) line(ctx, [[19 + i * 1.4, 58 - i * 7.4], [31 + i * 0.8, 58 - i * 6.6]], 1.5, rgba([92, 88, 92], 0.85 - i * 0.12));
      halo(ctx, 46, 44, 16, [80, 70, 74], 0.4);
      for (let i = 0; i < 5; i++) facet(ctx, rnd, 8 + i * 15 + rnd() * 4, 66, 9 + rnd() * 4, 5 + rnd() * 3, BLACK_LIT, BLACK);
    } },
    // the crack in its flank by the sky
    pillar_crack: { w: 60, h: 62, fx: 30, fy: 56, draw(ctx, rnd) {
      const pts = [[22, 56], [17, 42], [24, 31], [20, 19], [30, 5], [34, 18], [31, 29], [41, 38], [38, 48], [43, 56]];
      ctx.fillStyle = rgba([124, 118, 118], 1);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(30 + (x - 30) * 1.35, 56 + (y - 56) * 1.08) : ctx.moveTo(30 + (x - 30) * 1.35, 56 + (y - 56) * 1.08)));
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgba([20, 18, 22], 1);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.9);
      ctx.lineWidth = 0.9;
      ctx.stroke();
      line(ctx, [[30, 6], [27, 0]], 0.9, rgba(INK, 0.8));
      line(ctx, [[41, 38], [50, 33]], 0.8, rgba(INK, 0.7));
      line(ctx, [[18, 42], [9, 38]], 0.8, rgba(INK, 0.7));
      for (let i = 0; i < 3; i++) facet(ctx, rnd, 14 + i * 16 + rnd() * 3, 60, 8, 4.6, BLACK_LIT, BLACK);
    } },
    // either end of the way through: light, let in
    light_hole: { w: 92, h: 84, fx: 46, fy: 66, draw(ctx, rnd) {
      halo(ctx, 46, 42, 42, [255, 232, 180], 0.75);
      ctx.fillStyle = rgba([255, 246, 220], 1);
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const q = 1 + (rnd() - 0.5) * 0.22;
        const x = 46 + Math.cos(a) * 17 * q;
        const y = 42 + Math.sin(a) * 23 * q;
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba([92, 76, 60], 0.95);
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // and on the floor before it
      const g = ctx.createLinearGradient(0, 62, 0, 84);
      g.addColorStop(0, 'rgba(255,238,196,0.7)');
      g.addColorStop(1, 'rgba(255,238,196,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(32, 62);
      ctx.lineTo(60, 62);
      ctx.lineTo(78, 84);
      ctx.lineTo(14, 84);
      ctx.closePath();
      ctx.fill();
    } },
    // the stair on the wall, on its side, hollowed in the middle; beside each step a name
    stair_names: { w: 150, h: 58, fx: 75, fy: 54, draw(ctx, rnd) {
      ctx.fillStyle = rgba([78, 74, 80], 1);
      ctx.fillRect(4, 6, 142, 48);
      for (let i = 0; i < 13; i++) {
        const x = 7 + i * 10.8;
        ctx.fillStyle = rgba([116, 111, 116], 1);
        ctx.beginPath();
        ctx.moveTo(x, 26);
        ctx.quadraticCurveTo(x + 3.4, 39, x, 53);
        ctx.lineTo(x + 6.4, 53);
        ctx.quadraticCurveTo(x + 9.4, 39, x + 6.4, 26);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgba(INK, 0.85);
        ctx.lineWidth = 0.8;
        ctx.stroke();
        script(ctx, rnd, x + 3.4, 11, 1, 5, 4, [206, 200, 192], 0.85, 1.9);
      }
      line(ctx, [[4, 6], [146, 6]], 0.8, rgba(INK, 0.7));
    } },
    // and, further on, rings: fine, close, round and round the hollow of it
    wall_rings: { w: 140, h: 60, fx: 70, fy: 56, draw(ctx, rnd) {
      ctx.fillStyle = rgba([80, 76, 82], 1);
      ctx.fillRect(4, 6, 132, 50);
      for (let i = 0; i < 40; i++) {
        const x = 7 + i * 3.2 + (rnd() - 0.5) * 0.5;
        ctx.strokeStyle = i % 5 ? 'rgba(196,188,180,0.5)' : 'rgba(24,20,24,0.75)';
        ctx.lineWidth = i % 5 ? 0.6 : 0.9;
        ctx.beginPath();
        ctx.moveTo(x, 6);
        ctx.quadraticCurveTo(x + 5.5, 31, x, 56);
        ctx.stroke();
      }
      line(ctx, [[4, 6], [136, 6]], 0.8, rgba(INK, 0.7));
    } },
  };
}

/** What of them moves: painted over the sprite, foot at (0, 0). t: seconds. Nothing for a kind that is still. */
export function liveProp(ctx, kind, t) {
  const f = LIVE[kind];
  if (!f) return;
  ctx.save();
  f(ctx, t);
  ctx.restore();
}

export const isLive = (kind) => !!LIVE[kind];

const LIVE = {
  ...GRAVE_LIVE,
  hm_fire(ctx, t) {
    ctx.globalCompositeOperation = 'source-over';
    for (const [n, w, h, c] of [[5, 7.4, 25, [214, 74, 36]], [4, 5.4, 20, [246, 148, 52]], [3, 3.2, 13, [255, 236, 170]]]) {
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * w * 1.05;
        const sway = Math.sin(t * 4.3 + i * 1.9 + n) * 2.6;
        const tall = h * (0.72 + 0.28 * Math.sin(t * 6.1 + i * 2.7 + n)) * (1 - Math.abs(x) / 34);
        ctx.fillStyle = rgba(c, 0.86);
        ctx.beginPath();
        ctx.moveTo(x - w, -3);
        ctx.quadraticCurveTo(x - w * 0.9, -3 - tall * 0.5, x + sway, -4 - tall);
        ctx.quadraticCurveTo(x + w * 0.9, -3 - tall * 0.5, x + w, -3);
        ctx.quadraticCurveTo(x, 1.4, x - w, -3);
        ctx.fill();
      }
    }
    for (let i = 0; i < 4; i++) {
      const q = (t * 0.55 + i * 0.25) % 1;
      ctx.fillStyle = `rgba(255,214,130,${0.9 * (1 - q)})`;
      ctx.fillRect(Math.sin(i * 4.1 + q * 5) * 8, -18 - q * 26, 1.1, 1.1);
    }
  },
  hm_stove(ctx, t) {
    // steam off the kettle
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.28 + i / 3) % 1;
      ctx.strokeStyle = `rgba(250,250,250,${0.55 * Math.sin(q * Math.PI)})`;
      ctx.lineWidth = 1.6 + q * 2;
      ctx.beginPath();
      ctx.moveTo(14 + Math.sin(t + i * 2) * 1.2, -28 - q * 14);
      ctx.quadraticCurveTo(18 + Math.sin(t * 1.3 + i) * 3, -34 - q * 14, 14 + Math.sin(t * 0.9 + i * 3) * 4, -41 - q * 14);
      ctx.stroke();
    }
  },
  // (3.2) 九葉玄蓮: rings going out from it over the water, and its own light, in and out like breath
  lotus_bloom(ctx, t) {
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 2; i++) {
      const q = (t * 0.16 + i * 0.5) % 1;
      ctx.strokeStyle = `rgba(206,228,236,${0.5 * (1 - q) * Math.min(1, q * 6)})`;
      ctx.beginPath();
      ctx.ellipse(0, -13, 24 + 30 * q, 11 + 14 * q, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const k = 0.5 + 0.5 * Math.sin(t * 1.05);
    const g = ctx.createRadialGradient(0, -31, 0, 0, -31, 25);
    g.addColorStop(0, `rgba(255,255,244,${0.3 + 0.28 * k})`);
    g.addColorStop(0.5, `rgba(232,244,240,${0.13 + 0.12 * k})`);
    g.addColorStop(1, 'rgba(226,240,240,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-25, -56, 50, 50);
    for (let i = 0; i < 4; i++) {
      const q = (t * 0.13 + i * 0.25) % 1;
      ctx.fillStyle = `rgba(255,255,240,${0.85 * Math.sin(q * Math.PI)})`;
      ctx.fillRect(Math.sin(i * 2.6 + q * 4) * 11, -28 - q * 24, 1.2, 1.2);
    }
  },
  star(ctx, t) {
    twinkle(ctx, t, LIGHT, 12);
  },
  star_burnt(ctx, t) {
    twinkle(ctx, t, LIGHT, 9);
  },
  star_frost(ctx, t) {
    twinkle(ctx, t, [226, 244, 255], 12);
  },
  star_tall(ctx, t) {
    twinkle(ctx, t, [200, 250, 236], 24);
  },
  star_warm(ctx, t) {
    // brighter, dimmer: as slow as someone asleep
    const k = 0.5 + 0.5 * Math.sin(t * 1.15);
    const g = ctx.createRadialGradient(0, -6, 0, 0, -6, 24);
    g.addColorStop(0, `rgba(255,150,80,${0.25 + 0.55 * k})`);
    g.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-24, -30, 48, 48);
  },
};

/** A glint that comes and goes on a star: four points of light, `up` above its foot. */
function twinkle(ctx, t, c, up) {
  const k = Math.max(0, Math.sin(t * 1.4)) ** 3;
  if (k < 0.03) return;
  ctx.strokeStyle = rgba(c, 0.95 * k);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  const r = 4 + 5 * k;
  ctx.moveTo(-r, -up);
  ctx.lineTo(r, -up);
  ctx.moveTo(0, -up - r);
  ctx.lineTo(0, -up + r);
  ctx.stroke();
}
