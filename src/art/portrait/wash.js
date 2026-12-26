// (3.0.4) What a half figure stands against: a round window, one turn of a brush, and in it the far country they live in,
// in ink so thin that it is hardly there. Pale, so that dark hair is seen against a dark night. Painted once for each
// person, place, time of day and size. Units and paper as in bust.js.

import { INKY, PRESS, blend, chance, css, glow, ink, lerp, through, trace } from './brush.js';

/** The window: its middle and its radius, on the paper of a portrait (330 × 372). */
export const MOON = { x: 161, y: 142, r: 121 };

/** The colour of the window by the hour of the day, and how dark the ink in it is. */
export function toneOf(hour = 12) {
  if (hour < 5 || hour >= 19.5) return { id: 'night', paper: [222, 229, 234], far: [128, 142, 160], warm: [246, 244, 232], sun: [252, 248, 228] };
  if (hour < 7) return { id: 'dawn', paper: [246, 233, 219], far: [160, 158, 166], warm: [250, 214, 190], sun: [226, 128, 98] };
  if (hour >= 17) return { id: 'dusk', paper: [248, 229, 204], far: [170, 148, 142], warm: [247, 190, 146], sun: [218, 96, 66] };
  return { id: 'day', paper: [245, 239, 226], far: [146, 158, 156], warm: [252, 247, 234], sun: [214, 116, 84] };
}

/** A range of something along the window's width: pts of its upper edge; filled down to nothing. */
function range(ctx, pts, col, a, deep, line = 0) {
  ctx.beginPath();
  trace(ctx, pts);
  const [l, r] = [pts[0], pts.at(-1)];
  const foot = Math.max(l[1], r[1]) + deep;
  ctx.lineTo(r[0], foot);
  ctx.lineTo(l[0], foot);
  ctx.closePath();
  const top = Math.min(...pts.map((p) => p[1]));
  const g = ctx.createLinearGradient(0, top, 0, foot);
  g.addColorStop(0, css(col, a));
  g.addColorStop(0.45, css(col, a * 0.42));
  g.addColorStop(1, css(col, 0));
  ctx.fillStyle = g;
  ctx.fill();
  if (line) ink(ctx, pts, line, col, { a: Math.min(1, a * 1.5), press: PRESS.hand });
}

/** A line of hills across: n crests between lo and hi, sharp (0 round … 1 peaked). */
function crests(seed, n, lo, hi, sharp = 0) {
  const out = [];
  for (let i = 0; i <= n * 2; i++) {
    const x = 20 + (i / (n * 2)) * 290;
    const up = i % 2;
    const y = up ? lerp(hi, hi + (lo - hi) * 0.45, chance(i, seed)) : lerp(lo, lo - (lo - hi) * 0.35, chance(i, seed + 3));
    if (up && sharp) out.push([x - 8, y + 9], [x, y - 3], [x + 9, y + 10]);
    else out.push([x, y]);
  }
  return out;
}

const VIEWS = {
  // 東荒: hills behind hills, a pine or two on the nearest
  donghuang(c, T, seed) {
    range(c, crests(seed, 3, 176, 112), T.far, 0.24, 70);
    range(c, crests(seed + 7, 2, 206, 158), T.far, 0.32, 66, 1.2);
    range(c, crests(seed + 13, 3, 236, 204), T.far, 0.42, 60, 1.4);
    for (const [x, y, k] of [[52, 214, 1], [66, 220, 0.8], [262, 210, 1.1], [279, 219, 0.8]]) {
      ink(c, [[x, y + 14 * k], [x + 1.5 * k, y], [x - 1 * k, y - 15 * k]], 2.1 * k, T.far, { a: 0.8 });
      for (let i = 0; i < 4; i++) ink(c, [[x - (10 - i * 2) * k, y - (1 + i * 4.2) * k], [x, y - (4 + i * 4.2) * k], [x + (10 - i * 2) * k, y - (0.5 + i * 4.2) * k]], 3.4 * k, T.far, { a: 0.62 });
    }
  },
  // 西漠: dunes, each with its side in the shade, and a low red sun
  ximo(c, T) {
    c.fillStyle = css(T.sun, 0.62);
    c.beginPath();
    c.arc(92, 92, 20, 0, 7);
    c.fill();
    glow(c, 92, 92, 44, 44, T.sun, 0.3);
    range(c, [[20, 176], [74, 160], [128, 172], [186, 150], [240, 168], [310, 158]], T.far, 0.2, 70);
    range(c, [[20, 214], [70, 206], [122, 184], [158, 196], [216, 216], [310, 200]], blend(T.far, [196, 158, 112], 0.6), 0.44, 60, 1.2);
    range(c, [[122, 185], [134, 202], [130, 222], [108, 244]], blend(T.far, [150, 118, 92], 0.6), 0.34, 30);
    range(c, [[20, 246], [96, 236], [170, 246], [236, 222], [310, 240]], blend(T.far, [186, 146, 102], 0.6), 0.5, 50, 1.3);
  },
  // 北原: peaks with the rock showing through the snow; it is snowing
  beiyuan(c, T, seed) {
    for (const [s, n, lo, hi, a] of [[3, 3, 182, 92, 0.2], [11, 2, 226, 142, 0.34]]) {
      const pts = crests(seed + s, n, lo, hi, 1);
      range(c, pts, T.far, a, 64, 1.3);
      for (let i = 1; i + 1 < pts.length; i++) {
        if (!(pts[i][1] < pts[i - 1][1] && pts[i][1] < pts[i + 1][1])) continue;
        for (let j = 0; j < 4; j++) ink(c, [[pts[i][0] + j * 4.4, pts[i][1] + 7 + j * 9], [pts[i][0] + 7 + j * 5, pts[i][1] + 20 + j * 11]], 2.6, T.far, { a: 0.4 });
      }
    }
    for (let i = 0; i < 46; i++) {
      c.fillStyle = css([255, 255, 255], 0.95);
      c.beginPath();
      c.arc(30 + chance(i, 5) * 262, 26 + chance(i, 6) * 236, 1 + chance(i, 7) * 1.6, 0, 7);
      c.fill();
    }
  },
  // 南嶺: bamboo in the mist
  nanling(c, T, seed) {
    range(c, crests(seed, 4, 170, 118), T.far, 0.24, 80);
    range(c, crests(seed + 4, 3, 222, 176), blend(T.far, [104, 142, 112], 0.5), 0.36, 60);
    const g = blend(T.far, [92, 130, 100], 0.6);
    for (const [x, lean, w, a] of [[56, 5, 5.4, 0.42], [70, -3, 3.8, 0.3], [258, -7, 6, 0.46], [276, 2, 4, 0.32], [243, -3, 3, 0.24]]) {
      for (let y = 262, i = 0; y > 16; y -= 34, i++) ink(c, [[x + (lean * i) / 2, y], [x + (lean * (i + 0.94)) / 2, y - 31.5]], w, g, { a, press: PRESS.even, smooth: false });
      for (let i = 0; i < 9; i++) {
        const y = 40 + chance(i, x) * 150;
        const s = chance(i, x + 3) < 0.5 ? -1 : 1;
        const from = [x + (lean * (262 - y)) / 68, y];
        for (let j = 0; j < 3; j++) ink(c, [from, [from[0] + s * (9 + j * 3), from[1] + 4 + j * 5], [from[0] + s * (18 + j * 4), from[1] + 12 + j * 8]], 4.2, g, { a: a * 0.95 });
      }
    }
  },
  // 中州: roofs over roofs
  zhongzhou(c, T) {
    const roof = (x, y, w, a) => {
      const col = T.far;
      c.fillStyle = css(col, a);
      c.beginPath();
      c.moveTo(x - w, y);
      c.quadraticCurveTo(x - w * 0.55, y - w * 0.09, x - w * 0.42, y - w * 0.36);
      c.lineTo(x + w * 0.42, y - w * 0.36);
      c.quadraticCurveTo(x + w * 0.55, y - w * 0.09, x + w, y);
      c.quadraticCurveTo(x, y + w * 0.05, x - w, y);
      c.fill();
      c.fillStyle = css(col, a * 0.45);
      c.fillRect(x - w * 0.6, y, w * 1.2, w * 0.4);
      ink(c, [[x - w * 1.06, y - w * 0.07], [x - w * 0.84, y - w * 0.01], [x, y + w * 0.03], [x + w * 0.84, y - w * 0.01], [x + w * 1.06, y - w * 0.07]], 2, col, { a: Math.min(1, a * 1.6), press: PRESS.even });
      ink(c, [[x - w * 0.46, y - w * 0.38], [x + w * 0.46, y - w * 0.38]], 2.6, col, { a: Math.min(1, a * 1.6), press: PRESS.even });
    };
    range(c, [[20, 160], [90, 142], [170, 152], [240, 132], [310, 150]], T.far, 0.18, 70);
    for (const [x, y, w, a] of [[74, 128, 26, 0.2], [74, 150, 34, 0.24], [74, 176, 42, 0.28], [262, 150, 34, 0.22], [262, 178, 46, 0.28], [160, 196, 60, 0.26], [52, 222, 50, 0.34], [276, 226, 56, 0.36], [164, 246, 70, 0.32]]) roof(x, y, w, a);
  },
  // 無涯海: an island, and the sea in the old way, scale upon scale
  wuhai(c, T) {
    range(c, [[196, 164], [222, 150], [240, 128], [258, 146], [292, 160], [310, 166]], T.far, 0.36, 30, 1.2);
    for (const [x, y] of [[92, 92], [112, 82], [124, 98]]) ink(c, [[x - 9, y - 3], [x - 3, y - 5], [x, y], [x + 4, y - 5], [x + 10, y - 2]], 1.8, T.far, { a: 0.7, press: PRESS.even });
    const sea = blend(T.far, [96, 140, 160], 0.55);
    for (let r = 0; r < 6; r++) {
      for (let i = -1; i < 9; i++) {
        const [x, y] = [30 + i * 36 + (r % 2) * 18, 182 + r * 17];
        c.fillStyle = css(T.paper, 0.85);
        c.beginPath();
        c.arc(x, y + 10, 19, Math.PI, 0);
        c.fill();
        for (let q = 0; q < 3; q++) {
          c.strokeStyle = css(sea, 0.42 - q * 0.08 + r * 0.02);
          c.lineWidth = 1.5;
          c.beginPath();
          c.arc(x, y + 10, 18.4 - q * 5.4, Math.PI, 0);
          c.stroke();
        }
      }
    }
  },
  // 歸墟: ink let fall in water
  guixu(c, T, seed) {
    for (let i = 0; i < 11; i++) {
      const x = 40 + chance(i, seed) * 244;
      const top = 14 + chance(i, seed + 1) * 60;
      const long = 60 + chance(i, seed + 2) * 130;
      const w = 5 + chance(i, seed + 3) * 11;
      ink(c, [[x, top], [x + 5, top + long * 0.35], [x - 4, top + long * 0.7], [x + 2, top + long]], w, T.far, { a: 0.24, press: PRESS.end });
      glow(c, x + 2, top + long, w * 1.7, w * 1.4, T.far, 0.34);
    }
  },
  // 天傾: everything leans; far down, one long eye
  tianqing(c, T, seed) {
    for (let i = 0; i < 6; i++) {
      const y = 92 + i * 27;
      range(c, [[20, y + 40], [80, y + 27 + chance(i, seed) * 9], [150, y + 8], [220, y - 9 + chance(i, seed + 2) * 8], [310, y - 34]], T.far, 0.15 + i * 0.03, 34, 1);
    }
    range(c, [[232, 190], [240, 60], [252, 54], [266, 66], [270, 176]], T.far, 0.42, 30, 1.6);
    glow(c, 78, 84, 40, 9, [226, 150, 84], 0.55);
    ink(c, [[40, 90], [78, 77], [118, 82]], 1.6, [176, 104, 60], { a: 0.6 });
    ink(c, [[42, 91], [80, 94], [116, 83]], 1.3, [176, 104, 60], { a: 0.5 });
  },
};
VIEWS.tianyan = VIEWS.zhongzhou;

/**
 * w, h: the paper, in device pixels; tint: the colour of their robe; seed: no two alike; map: where they are (world/atlas.js);
 * tone: toneOf(hour).
 */
export function paintWash(ctx, w, h, { tint = [120, 120, 130], seed = 1, k = 1, map = 'donghuang', tone = toneOf(12) } = {}) {
  const { x, y, r } = MOON;
  ctx.save();
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.clearRect(0, 0, w / k, h / k);
  // a little mist where they stand
  glow(ctx, x, 330, 150, 130, tone.paper, 0.5);
  // the window's paper: a wet edge, never quite round
  const edge = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const q = r + 11 + 1.3 * Math.sin(a * 3 + seed) + 0.9 * Math.sin(a * 7 + seed * 2.3);
    edge.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
  }
  ctx.beginPath();
  trace(ctx, edge, true);
  ctx.save();
  ctx.shadowColor = 'rgba(24, 20, 14, 0.28)';
  ctx.shadowBlur = 16 * k;
  ctx.fillStyle = css(blend(tone.paper, [255, 255, 255], 0.2), 0.97);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r + 3, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = css(tone.paper);
  ctx.fillRect(0, 0, 330, 372);
  const g = ctx.createRadialGradient(x - 30, y - 40, 10, x, y, r);
  g.addColorStop(0, css(tone.warm, 0.9));
  g.addColorStop(1, css(tone.warm, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 330, 372);
  (VIEWS[map] || VIEWS.donghuang)(ctx, tone, seed);
  // paper shows through behind the face: nothing competes with it
  glow(ctx, x, y - 6, 78, 92, tone.paper, 0.72);
  // the colour of what they wear, let in low while it was wet
  glow(ctx, x, y + r, r * 0.95, 74, tint, 0.26);
  ctx.restore();
  ctx.save();
  ctx.setTransform(k, 0, 0, k, 0, 0);
  // the turn of the brush round it: set down at the lower left, pressed at the top, dry where it comes home
  const col = blend(INKY, tint, 0.3);
  const turn = [];
  for (let i = 0; i <= 30; i++) {
    const a = 2.5 + (i / 30) * 5.86;
    const q = r + 3 + 1.2 * Math.sin(a * 2 + seed) + (i / 30) * 1.4;
    turn.push([x + Math.cos(a) * q, y + Math.sin(a) * q * 0.998]);
  }
  const all = through(turn, 5);
  const press = (t) => (t < 0.05 ? 0.4 + t * 12 : t < 0.7 ? 1 - 0.34 * Math.sin((t - 0.05) * 5.2) ** 2 : 0.92 - (t - 0.7) * 2.5);
  ink(ctx, all, 6.2, col, { a: 0.78, press, smooth: false });
  // (the hairs of the brush part at the end, and once along the way)
  for (let j = 0; j < 7; j++) {
    const from = Math.floor(all.length * (0.74 + 0.05 * chance(j, seed)));
    const to = Math.min(all.length, Math.floor(all.length * (0.9 + 0.1 * chance(j, seed + 4))));
    const off = (j - 3) * 1.15;
    ink(ctx, all.slice(from, to).map(([px, py]) => {
      const a = Math.atan2(py - y, px - x);
      return [px + Math.cos(a) * off, py + Math.sin(a) * off];
    }), 0.9, col, { a: 0.55, smooth: false });
  }
  for (let j = 0; j < 4; j++) {
    const from = Math.floor(all.length * (0.3 + 0.07 * j));
    ink(ctx, all.slice(from, from + 14 + j * 5), 0.8, tone.paper, { a: 0.5, smooth: false });
  }
  ctx.restore();
}
