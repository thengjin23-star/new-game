// (3.1) Where those who have gone lie (world/lives.js; the places: gr_… in each map's POIS). No two are alike: each has by it
// what the card says is by it (content/lives.js grave). Laid among the props by sprites.js, which lends its brushes; the
// flame of a lamp and the steam off a bowl are painted live over them (skyprops.js liveProp).

import { INK, rgba } from './ink.js';

const EARTH = [150, 128, 96];
const EARTH_LIT = [180, 158, 122];
const SAND = [206, 182, 138];
const SAND_LIT = [226, 206, 166];
const SNOW = [228, 232, 238];
const SNOW_LIT = [246, 248, 251];
const STONE = [140, 136, 128];
const STONE_LIT = [172, 168, 158];
const WOOD = [118, 88, 60];
const WOOD_LIT = [152, 118, 84];
const GRASS = [96, 128, 80];
const MOSS = [84, 122, 74];

/** @returns {Record<string, { w: number, h: number, fx: number, fy: number, draw: Function }>} */
export function graveProps({ dab, shadow, line }) {
  /** A heap, foot at (x, y), w wide, h high: lit from the right. */
  const mound = (ctx, rnd, x, y, w, h, col = EARTH, lit = EARTH_LIT, grass = GRASS, blades = 6) => {
    ctx.fillStyle = rgba(col, 1);
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h, 0, Math.PI, 0);
    ctx.quadraticCurveTo(x, y + h * 0.32, x - w / 2, y);
    ctx.fill();
    ctx.save();
    ctx.clip();
    dab(ctx, x + w * 0.16, y - h * 0.56, w * 0.27, lit, 0.7, 0.6);
    dab(ctx, x - w * 0.3, y - h * 0.1, w * 0.24, INK, 0.12, 0.7);
    ctx.restore();
    ctx.strokeStyle = rgba(INK, 0.65);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h, 0, Math.PI, 0);
    ctx.stroke();
    if (grass) for (let i = 0; i < blades; i++) dab(ctx, x + (rnd() - 0.5) * w * 0.8, y - rnd() * h * 0.6, 1.3, grass, 0.85, 1);
  };
  /** A wooden board with something written down it. */
  const board = (ctx, x, y, h = 17, w = 5, lean = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean);
    ctx.fillStyle = rgba(WOOD, 1);
    ctx.fillRect(-w / 2, -h, w, h);
    ctx.fillStyle = rgba(WOOD_LIT, 1);
    ctx.fillRect(w / 2 - 1.4, -h, 1.4, h);
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-w / 2, -h, w, h);
    for (let j = -h + 3; j < -4; j += 3) line(ctx, [[-1.3, j], [1.1, j]], 0.55, rgba(INK, 0.55));
    ctx.restore();
  };
  /** A round stone. */
  const stone = (ctx, x, y, r, col = STONE, lit = STONE_LIT) => {
    dab(ctx, x, y, r, col, 1, 0.72);
    dab(ctx, x + r * 0.28, y - r * 0.24, r * 0.55, lit, 0.85, 0.6);
    ctx.strokeStyle = rgba(INK, 0.65);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
  };
  /** A small oil lamp: a dish, and a flame that is painted live over it (at night it is a light: dark.js). */
  const lamp = (ctx, x, y, r = 2.6) => {
    dab(ctx, x, y, r, [108, 72, 48], 1, 0.55);
    dab(ctx, x, y - 0.6, r * 0.75, [196, 150, 86], 1, 0.45);
    ctx.fillStyle = rgba([255, 214, 120], 0.95);
    ctx.beginPath();
    ctx.ellipse(x, y - 2.8, 0.9, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  return {
    // several, side by side: the boards all read, one newer than the rest (岩伯's nine and himself; the 霍 of the fort)
    graves_row: { w: 150, h: 40, fx: 75, fy: 32, draw(ctx, rnd) {
      shadow(ctx, 75, 33, 72, 6, 0.2);
      for (let i = 0; i < 5; i++) {
        const x = 24 + i * 25;
        mound(ctx, rnd, x, 22 + (i % 2), 19, 8, [138, 120, 92], [162, 144, 112], GRASS, 7);
        board(ctx, x, 18 + (i % 2), 11, 4, (rnd() - 0.5) * 0.16);
      }
      for (let i = 0; i < 5; i++) {
        const x = 14 + i * 28;
        const last = i === 4;
        mound(ctx, rnd, x, 33, 23, 10, last ? EARTH : [142, 124, 95], last ? [198, 174, 134] : EARTH_LIT, last ? null : GRASS, 8);
        board(ctx, x, 29, 14, 4.6, last ? 0 : (rnd() - 0.5) * 0.14);
      }
    } },
    // two, close together: the older is grown over
    graves_two: { w: 62, h: 34, fx: 31, fy: 28, draw(ctx, rnd) {
      shadow(ctx, 31, 28, 29, 5, 0.22);
      mound(ctx, rnd, 20, 27, 27, 12, [116, 116, 84], [138, 140, 100], GRASS, 20);
      // (the flute: under it, but somebody set a joint of bamboo at its head)
      line(ctx, [[17, 18], [21, 7]], 2.2, rgba([122, 134, 74], 1));
      line(ctx, [[18.3, 14.4], [19.7, 14.8]], 0.7, rgba(INK, 0.6));
      line(ctx, [[19.6, 10.8], [21, 11.2]], 0.7, rgba(INK, 0.6));
      mound(ctx, rnd, 44, 29, 29, 12.5, EARTH, [184, 160, 122], GRASS, 3);
    } },
    // the moss on it has grown round, like something asleep
    grave_moss: { w: 48, h: 40, fx: 24, fy: 34, draw(ctx, rnd) {
      shadow(ctx, 24, 34, 21, 5, 0.22);
      for (const [x, h, k] of [[6, 30, -0.05], [10, 25, 0.04], [42, 28, 0.06]]) {
        line(ctx, [[x, 33], [x + h * k, 33 - h]], 1.9, rgba([104, 128, 70], 1));
        for (let j = 6; j < h; j += 7) line(ctx, [[x + j * k - 1.1, 33 - j], [x + j * k + 1.1, 33 - j]], 0.6, rgba(INK, 0.45));
        for (let j = 0; j < 4; j++) dab(ctx, x + h * k + (rnd() - 0.5) * 9, 33 - h + rnd() * 8, 2.3, [112, 144, 78], 0.8, 0.34);
      }
      mound(ctx, rnd, 25, 33, 32, 13, [128, 118, 88], [150, 140, 106], null);
      // the coil, and its head laid on it
      ctx.lineCap = 'round';
      for (const [w, c] of [[4.4, rgba([54, 84, 52], 0.95)], [3, rgba(MOSS, 1)], [1, rgba([134, 170, 106], 0.9)]]) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.ellipse(25, 27, 9.6, 3.8, 0, -0.3, Math.PI * 1.72);
        ctx.stroke();
      }
      dab(ctx, 33.4, 24.2, 2.6, [70, 108, 62], 1, 0.7);
    } },
    // a heap built square as a beacon, and a spear before it: its point to the west
    grave_spear: { w: 66, h: 44, fx: 36, fy: 37, draw(ctx, rnd) {
      shadow(ctx, 36, 37, 26, 5, 0.24);
      const wall = (x, y, w, h, top) => {
        ctx.fillStyle = rgba([176, 146, 102], 1);
        ctx.beginPath();
        ctx.moveTo(x - w / 2, y);
        ctx.lineTo(x - top / 2, y - h);
        ctx.lineTo(x + top / 2, y - h);
        ctx.lineTo(x + w / 2, y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = rgba([206, 178, 130], 1);
        ctx.beginPath();
        ctx.moveTo(x + w * 0.1, y);
        ctx.lineTo(x + top * 0.12, y - h);
        ctx.lineTo(x + top / 2, y - h);
        ctx.lineTo(x + w / 2, y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgba(INK, 0.7);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(x - w / 2, y);
        ctx.lineTo(x - top / 2, y - h);
        ctx.lineTo(x + top / 2, y - h);
        ctx.lineTo(x + w / 2, y);
        ctx.stroke();
      };
      wall(42, 36, 32, 15, 25);
      wall(42, 21.6, 28, 3.6, 28);
      for (let j = 0; j < 3; j++) line(ctx, [[30 - j * 0.6, 24.6 + j * 3.8], [54 + j * 0.8, 24.6 + j * 3.8]], 0.5, rgba(INK, 0.28));
      board(ctx, 46, 37, 15, 5);
      line(ctx, [[33, 38], [7, 9]], 1.8, rgba([96, 68, 46], 1));
      ctx.fillStyle = rgba([176, 182, 190], 1);
      ctx.beginPath();
      ctx.moveTo(8.6, 10.9);
      ctx.lineTo(5.6, 8.4);
      ctx.lineTo(1.6, 2.6);
      ctx.lineTo(7.2, 6.8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.8);
      ctx.lineWidth = 0.7;
      ctx.stroke();
      for (let i = 0; i < 4; i++) line(ctx, [[9.4 + i * 0.7, 12.2 + i * 0.5], [12 + i * 1.1, 17 + rnd() * 3]], 0.8, rgba([158, 44, 34], 0.9));
    } },
    // a lamp by it, lit in the day too
    grave_lamp: { w: 50, h: 32, fx: 25, fy: 26, draw(ctx, rnd) {
      shadow(ctx, 25, 26, 21, 4, 0.2);
      mound(ctx, rnd, 28, 25, 30, 11, SAND, SAND_LIT, [150, 150, 96], 5);
      board(ctx, 33, 21, 15, 5);
      stone(ctx, 10, 25, 4.6);
      lamp(ctx, 10, 21.4, 3.2);
    } },
    // a small tablet, cut with great care
    grave_stele: { w: 46, h: 40, fx: 23, fy: 34, draw(ctx, rnd) {
      shadow(ctx, 23, 34, 19, 5, 0.24);
      mound(ctx, rnd, 23, 30, 34, 10, SAND, SAND_LIT, [150, 150, 96], 5);
      ctx.fillStyle = rgba(STONE, 1);
      ctx.fillRect(14, 31, 18, 4);
      ctx.strokeStyle = rgba(INK, 0.8);
      ctx.lineWidth = 0.9;
      ctx.strokeRect(14, 31, 18, 4);
      ctx.fillStyle = rgba(STONE_LIT, 1);
      ctx.beginPath();
      ctx.moveTo(16.5, 31);
      ctx.lineTo(16.5, 9);
      ctx.quadraticCurveTo(23, 3.6, 29.5, 9);
      ctx.lineTo(29.5, 31);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (let c = 0; c < 3; c++) {
        for (let j = 0; j < 6; j++) {
          ctx.fillStyle = rgba(INK, 0.62);
          ctx.fillRect(25.6 - c * 3.6, 10.6 + j * 3, 1.9, 0.6);
          ctx.fillRect(26.2 - c * 3.6, 9.9 + j * 3, 0.6, 2);
        }
      }
    } },
    // a ring of stones upon an old blanket; and another by it, a good deal larger, not quite round
    grave_ring: { w: 96, h: 40, fx: 48, fy: 28, draw(ctx, rnd) {
      const ring = (x, y, rx, ry, col, lit, hump) => {
        dab(ctx, x, y, rx, SAND, 1, ry / rx);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(x, y, rx * 0.92, ry * 0.92, 0, 0, Math.PI * 2);
        ctx.clip();
        dab(ctx, x, y, rx, col, 1, ry / rx);
        for (let i = -3; i <= 3; i++) line(ctx, [[x + i * rx * 0.3 - 4, y - ry], [x + i * rx * 0.3 + 4, y + ry]], 1.1, rgba(lit, 0.8));
        ctx.restore();
        const n = Math.round(rx * 0.85);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2;
          const far = hump && Math.abs(a + 0.4) < 0.5 ? 1.22 : 1;
          stone(ctx, x + Math.cos(a) * rx * far, y + Math.sin(a) * ry * far, 2.1 + rnd() * 0.8);
        }
      };
      shadow(ctx, 48, 27, 44, 9, 0.16);
      ring(62, 22, 25, 10.5, [150, 104, 70], [186, 142, 98], true);
      ring(19, 26, 13, 6.4, [146, 62, 52], [212, 170, 110], false);
      board(ctx, 34, 33, 14, 4.8);
    } },
    // of sand, no higher than your knee, and the lamps about it
    stupa_sand: { w: 60, h: 46, fx: 30, fy: 38, draw(ctx, rnd) {
      shadow(ctx, 30, 38, 25, 6, 0.22);
      for (const [y, w, h] of [[38, 36, 7], [31, 28, 6], [25, 20, 5]]) {
        ctx.fillStyle = rgba(SAND, 1);
        ctx.fillRect(30 - w / 2, y - h, w, h);
        ctx.fillStyle = rgba(SAND_LIT, 1);
        ctx.fillRect(30 + w * 0.08, y - h, w * 0.42, h);
        ctx.strokeStyle = rgba(INK, 0.55);
        ctx.lineWidth = 0.8;
        ctx.strokeRect(30 - w / 2, y - h, w, h);
      }
      mound(ctx, rnd, 30, 20.4, 15, 9, SAND, SAND_LIT, null);
      line(ctx, [[30, 11.6], [30, 4]], 1.5, rgba([140, 112, 74], 1));
      for (let i = 0; i < 3; i++) line(ctx, [[30 - 2.6 + i * 0.7, 9.6 - i * 2.1], [30 + 2.6 - i * 0.7, 9.6 - i * 2.1]], 0.8, rgba(INK, 0.6));
      for (let i = 0; i < 5; i++) lamp(ctx, 8 + i * 11, 41.6 + (i % 2) * 1.2, 2.2);
    } },
    // a heap of sand, and the row of lamps
    grave_lamps: { w: 74, h: 32, fx: 37, fy: 24, draw(ctx, rnd) {
      shadow(ctx, 37, 24, 32, 6, 0.18);
      mound(ctx, rnd, 37, 21, 34, 12, SAND, SAND_LIT, null);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) lamp(ctx, 6 + i * 8.8 + j * 3, 24.6 + j * 4.2, 1.9);
    } },
    // snow, and a row of arrows whittled straight; the tracks of something that went once about it
    grave_snow: { w: 76, h: 48, fx: 38, fy: 36, draw(ctx, rnd) {
      ctx.fillStyle = rgba([150, 164, 184], 0.55);
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(38 + Math.cos(a) * 34, 34 + Math.sin(a) * 9 + (i % 2) * 1.8, 1.3, 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      shadow(ctx, 38, 35, 25, 5, 0.18);
      for (let i = 0; i < 7; i++) {
        const x = 21 + i * 5.6;
        const top = 7 + rnd() * 2;
        line(ctx, [[x, 27], [x, top]], 1, rgba([134, 104, 72], 1));
        ctx.fillStyle = rgba(i % 2 ? [212, 206, 194] : [112, 108, 104], 1);
        ctx.beginPath();
        ctx.moveTo(x, top - 1.6);
        ctx.lineTo(x + 2.2, top + 1);
        ctx.lineTo(x + 2.2, top + 6.4);
        ctx.lineTo(x, top + 5);
        ctx.lineTo(x - 2.2, top + 6.4);
        ctx.lineTo(x - 2.2, top + 1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgba(INK, 0.5);
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
      mound(ctx, rnd, 38, 35, 46, 13, SNOW, SNOW_LIT, null);
    } },
    // stones laid neatly, a rod stuck between them, its line hanging to the snow
    grave_rod: { w: 72, h: 62, fx: 28, fy: 54, draw(ctx, rnd) {
      shadow(ctx, 28, 54, 22, 6, 0.24);
      ctx.strokeStyle = rgba([122, 92, 60], 1);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(30, 37);
      ctx.quadraticCurveTo(42, 12, 63, 7);
      ctx.stroke();
      line(ctx, [[63, 7], [64.6, 30], [64, 54]], 0.5, rgba(INK, 0.7));
      dab(ctx, 64, 54.6, 1.3, [196, 58, 44], 1, 0.9);
      const rows = [[54, 5, 4.6], [48, 4, 4.4], [42.4, 3, 4.1], [37.4, 2, 3.7], [33, 1, 3.4]];
      for (const [y, n, r] of rows) {
        for (let i = 0; i < n; i++) stone(ctx, 28 + (i - (n - 1) / 2) * r * 1.86, y - r * 0.4, r + (rnd() - 0.5) * 0.4, [122, 128, 138], [170, 178, 188]);
      }
      for (const [x, y, r] of [[21, 46.6, 3], [32, 40.2, 2.6], [28, 30.6, 2.4], [38, 51, 2.8]]) dab(ctx, x, y, r, SNOW_LIT, 0.95, 0.36);
    } },
    // no stone: a length of old mast, and the bird at the head of it still looking at the water
    grave_mast: { w: 56, h: 86, fx: 28, fy: 78, draw(ctx, rnd) {
      shadow(ctx, 28, 78, 25, 6, 0.24);
      mound(ctx, rnd, 28, 77, 46, 14, [124, 128, 88], [150, 154, 106], GRASS, 16);
      line(ctx, [[29, 66], [28, 14]], 4, rgba([100, 74, 54], 1));
      line(ctx, [[30, 66], [29, 14]], 1.3, rgba([146, 112, 82], 1));
      for (const y of [58, 40, 24]) line(ctx, [[25.8, y], [31, y - 0.6]], 1.5, rgba([196, 178, 134], 1));
      // the bird (鷁): wings half open, painted white and green once
      ctx.strokeStyle = rgba(INK, 0.8);
      ctx.lineWidth = 0.8;
      ctx.fillStyle = rgba([226, 224, 210], 1);
      ctx.beginPath();
      ctx.moveTo(19, 13);
      ctx.quadraticCurveTo(25, 7, 33, 10.6);
      ctx.lineTo(37.6, 4);
      ctx.quadraticCurveTo(40.6, 2, 42, 4.6);
      ctx.lineTo(46, 5.6);
      ctx.lineTo(41.6, 6.8);
      ctx.quadraticCurveTo(39, 14.6, 31, 15.6);
      ctx.quadraticCurveTo(24, 16.6, 19, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = rgba([92, 132, 118], 1);
      ctx.beginPath();
      ctx.moveTo(33, 11.4);
      ctx.quadraticCurveTo(25, 3, 14, 4.4);
      ctx.quadraticCurveTo(20, 10.4, 29, 13.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = rgba(INK, 0.9);
      ctx.fillRect(40, 4.2, 1.1, 1.1);
    } },
    // all of it there: tablet, beasts, steps. And a bowl of noodles.
    grave_grand: { w: 122, h: 72, fx: 61, fy: 60, draw(ctx, rnd) {
      shadow(ctx, 61, 60, 56, 9, 0.24);
      mound(ctx, rnd, 61, 46, 84, 28, [118, 122, 86], [146, 150, 106], GRASS, 26);
      ctx.fillStyle = rgba(STONE, 1);
      ctx.strokeStyle = rgba(INK, 0.75);
      ctx.lineWidth = 0.9;
      for (const [y, w] of [[60, 60], [55.4, 52], [50.8, 44]]) {
        ctx.fillStyle = rgba(y === 60 ? STONE : STONE_LIT, 1);
        ctx.fillRect(61 - w / 2, y - 4.6, w, 4.6);
        ctx.strokeRect(61 - w / 2, y - 4.6, w, 4.6);
      }
      ctx.fillStyle = rgba(STONE_LIT, 1);
      ctx.beginPath();
      ctx.moveTo(52, 46);
      ctx.lineTo(52, 14);
      ctx.lineTo(48, 14);
      ctx.quadraticCurveTo(61, 5, 74, 14);
      ctx.lineTo(70, 14);
      ctx.lineTo(70, 46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (let j = 0; j < 7; j++) {
        ctx.fillStyle = rgba([150, 40, 34], 0.8);
        ctx.fillRect(59, 17 + j * 3.8, 4, 0.9);
        ctx.fillRect(60.5, 16 + j * 3.8, 1, 2.8);
      }
      for (const [x, k] of [[24, 1], [98, -1]]) {
        ctx.fillStyle = rgba(STONE, 1);
        ctx.fillRect(x - 8, 54, 16, 6);
        ctx.strokeRect(x - 8, 54, 16, 6);
        ctx.fillStyle = rgba([156, 152, 143], 1);
        ctx.beginPath();
        ctx.moveTo(x - 6 * k, 54);
        ctx.quadraticCurveTo(x - 8 * k, 44, x - 1 * k, 42);
        ctx.quadraticCurveTo(x - 2 * k, 35, x + 4 * k, 35);
        ctx.quadraticCurveTo(x + 9 * k, 37, x + 7 * k, 42);
        ctx.lineTo(x + 5 * k, 54);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = rgba(INK, 0.8);
        ctx.fillRect(x + 4 * k - 0.6, 38, 1.3, 1.3);
      }
      dab(ctx, 61, 63.6, 4.2, [226, 222, 210], 1, 0.6);
      dab(ctx, 61, 62.4, 3.4, [222, 186, 120], 1, 0.42);
      ctx.strokeStyle = rgba(INK, 0.7);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.ellipse(61, 63.6, 4.2, 2.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    } },
    // the stone at the lighthouse door: worn to a hollow, just the size
    seat_stone: { w: 44, h: 28, fx: 22, fy: 22, draw(ctx) {
      shadow(ctx, 22, 22, 20, 5, 0.26);
      ctx.fillStyle = rgba([124, 122, 118], 1);
      ctx.beginPath();
      ctx.moveTo(4, 21);
      ctx.quadraticCurveTo(3, 11, 9, 9);
      ctx.quadraticCurveTo(22, 14.6, 35, 8);
      ctx.quadraticCurveTo(41, 11, 40, 21);
      ctx.quadraticCurveTo(22, 26, 4, 21);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgba([170, 166, 158], 1);
      ctx.beginPath();
      ctx.moveTo(9, 9);
      ctx.quadraticCurveTo(22, 4.6, 35, 8);
      ctx.quadraticCurveTo(22, 15.4, 9, 9);
      ctx.closePath();
      ctx.fill();
      dab(ctx, 22, 9.2, 8, [146, 142, 136], 1, 0.3);
      ctx.strokeStyle = rgba(INK, 0.75);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(4, 21);
      ctx.quadraticCurveTo(3, 11, 9, 9);
      ctx.quadraticCurveTo(22, 4.6, 35, 8);
      ctx.quadraticCurveTo(41, 11, 40, 21);
      ctx.stroke();
      line(ctx, [[9, 9], [16, 11.8], [22, 12.5], [29, 11.4], [35, 8]], 0.6, rgba(INK, 0.45));
    } },
    // sand, and the saw that cut the bones of whales: a notch for each year
    grave_saw: { w: 72, h: 42, fx: 36, fy: 34, draw(ctx, rnd) {
      shadow(ctx, 36, 34, 27, 5, 0.2);
      mound(ctx, rnd, 32, 33, 48, 10, [186, 176, 156], [212, 204, 186], null);
      for (let i = 0; i < 7; i++) dab(ctx, 12 + rnd() * 42, 27 + rnd() * 5, 0.8 + rnd() * 0.7, [240, 238, 228], 0.9, 0.7);
      ctx.save();
      ctx.translate(53, 34);
      ctx.rotate(0.16);
      ctx.fillStyle = rgba([164, 168, 172], 1);
      ctx.beginPath();
      ctx.moveTo(-3, 0);
      for (let j = 0; j < 8; j++) {
        ctx.lineTo(-4.9, -1.4 - j * 2.4);
        ctx.lineTo(-3, -2.5 - j * 2.4);
      }
      ctx.lineTo(3.4, -20);
      ctx.lineTo(3, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.75);
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.fillStyle = rgba([124, 86, 56], 1);
      ctx.fillRect(-2.8, -31, 6, 11.4);
      ctx.strokeRect(-2.8, -31, 6, 11.4);
      for (let j = 0; j < 6; j++) line(ctx, [[-2.4, -29.4 + j * 1.7], [1 + (j === 5 ? 2 : 0), -29.4 + j * 1.7]], 0.5, rgba(INK, 0.6));
      ctx.restore();
    } },
    // yellow with the pine's flowers, and nobody sweeps it
    grave_pine: { w: 60, h: 34, fx: 30, fy: 27, draw(ctx, rnd) {
      shadow(ctx, 30, 27, 23, 5, 0.22);
      for (let i = 0; i < 34; i++) dab(ctx, 4 + rnd() * 52, 23 + rnd() * 9, 0.9 + rnd() * 0.8, [224, 194, 92], 0.7, 0.6);
      mound(ctx, rnd, 30, 26, 34, 12, [170, 146, 92], [216, 188, 104], null);
      for (let i = 0; i < 44; i++) {
        const a = Math.PI + rnd() * Math.PI;
        const q = Math.sqrt(rnd());
        dab(ctx, 30 + Math.cos(a) * 15 * q, 26 + Math.sin(a) * 10.6 * q, 0.9 + rnd() * 0.9, [236, 208, 108], 0.85, 0.7);
      }
      board(ctx, 30, 20, 14, 5);
    } },
    // a bowl set before it, still hot
    grave_bowl: { w: 46, h: 34, fx: 23, fy: 28, draw(ctx, rnd) {
      shadow(ctx, 23, 27, 20, 4, 0.22);
      mound(ctx, rnd, 21, 25, 32, 11, EARTH, EARTH_LIT, GRASS, 8);
      board(ctx, 21, 20, 15, 5);
      dab(ctx, 35, 29, 4, [120, 134, 150], 1, 0.62);
      dab(ctx, 35, 27.8, 3.3, [246, 242, 230], 1, 0.42);
      ctx.strokeStyle = rgba(INK, 0.7);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.ellipse(35, 29, 4, 2.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } },
  };
}

/** A flame no taller than a finger-joint, at (x, y). */
function flame(ctx, t, x, y, k = 1) {
  const sway = Math.sin(t * 3.7 + x) * 0.5;
  const h = (4.6 + Math.sin(t * 6.3 + x * 1.7) * 0.7) * k;
  const g = ctx.createRadialGradient(x, y - h * 0.4, 0, x, y - h * 0.4, 9 * k);
  g.addColorStop(0, 'rgba(255,196,96,0.5)');
  g.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 9 * k, y - h * 0.4 - 9 * k, 18 * k, 18 * k);
  for (const [w, q, c] of [[1.5, 1, 'rgba(244,150,54,0.95)'], [0.8, 0.62, 'rgba(255,240,186,1)']]) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - w * k, y);
    ctx.quadraticCurveTo(x - w * k, y - h * q * 0.5, x + sway, y - h * q);
    ctx.quadraticCurveTo(x + w * k, y - h * q * 0.5, x + w * k, y);
    ctx.fill();
  }
}

/** What moves of them, from the foot of each (skyprops.js liveProp). */
export const GRAVE_LIVE = {
  grave_lamp(ctx, t) {
    flame(ctx, t, -15, -5.4, 1.15);
  },
  stupa_sand(ctx, t) {
    for (let i = 0; i < 5; i++) flame(ctx, t + i * 0.8, -22 + i * 11, 2.8 + (i % 2) * 1.2, 0.8);
  },
  grave_lamps(ctx, t) {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) flame(ctx, t + i * 0.7 + j * 1.9, -31 + i * 8.8 + j * 3, -0.2 + j * 4.2, 0.66);
  },
  grave_bowl(ctx, t) {
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const q = (t * 0.26 + i / 2) % 1;
      ctx.strokeStyle = `rgba(250,250,250,${0.6 * Math.sin(q * Math.PI)})`;
      ctx.lineWidth = 0.9 + q * 1.2;
      ctx.beginPath();
      ctx.moveTo(12 + Math.sin(t + i * 2) * 0.7, -2 - q * 8);
      ctx.quadraticCurveTo(14 + Math.sin(t * 1.2 + i) * 2, -6 - q * 8, 12 + Math.sin(t * 0.9 + i * 3) * 2.4, -10 - q * 8);
      ctx.stroke();
    }
  },
  // the line of the rod: something down there gives it a pull, now and then
  grave_rod(ctx, t) {
    const pull = Math.max(0, Math.sin(t * 0.7)) ** 24;
    if (pull < 0.02) return;
    ctx.strokeStyle = `rgba(120,150,180,${0.7 * pull})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.ellipse(36, 0.6, 3 + pull * 5, 1.2 + pull * 1.8, 0, 0, Math.PI * 2);
    ctx.stroke();
  },
};
