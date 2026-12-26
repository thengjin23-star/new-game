// (3.0.4) What a portrait wears, from the neck to the waist: the robe with its crossed collar (the wearer's left over the
// right, as it should be), sash, coat, shawl, fur, plates, beads; and what is carried behind the shoulder or in the hand.
// Units as in head.js: the chin is at y = 62, the shoulders about 110, the waist about 220.

import { INKY, PRESS, blend, chance, clamp, css, glow, ink, lerp, outline, shade, through, trace } from './brush.js';

/** Where a point of the body falls on the paper: x across, y down, z toward whoever looks. */
export function bodyPose({ yaw = 0.24, x = 0, y = 0 } = {}) {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const B = (px, py, pz = 0) => [x + px * c + pz * s, y + py];
  B.yaw = yaw;
  return B;
}

/** Of what build: half the shoulders' width, how far they fall, the neck's half width, how high the shoulders stand to the head. */
export const BUILD = {
  man: { sh: 95, fall: 1, neck: 21, up: 8 },
  woman: { sh: 70, fall: 6, neck: 14.2, up: 4 },
  big: { sh: 116, fall: -6, neck: 27, up: 10 },
  old: { sh: 86, fall: 7, neck: 18, up: 11 },
  oldWoman: { sh: 71, fall: 9, neck: 14.4, up: 9 },
  child: { sh: 56, fall: 5, neck: 12.6, up: 5 },
};

const flat = (ctx, col, a = 1) => {
  ctx.fillStyle = css(col, a);
  ctx.fill();
};

/** The colours of a cloth: itself, in shadow, in light, its lines. */
export function cloth(col) {
  const lum = (col[0] * 0.3 + col[1] * 0.59 + col[2] * 0.11) / 255;
  return {
    col,
    dark: lum > 0.75 ? blend(col, [128, 136, 164], 0.36) : blend(shade(col, 0.6), [44, 40, 66], 0.18),
    deep: lum > 0.75 ? blend(col, [104, 110, 142], 0.56) : blend(shade(col, 0.42), [34, 30, 50], 0.25),
    lite: blend(col, [255, 250, 236], lum > 0.75 ? 0.5 : 0.24),
    line: blend(col, INKY, lum > 0.75 ? 0.72 : 0.8),
  };
}

export function neck(ctx, P, B, b, skin) {
  const n = b.neck;
  const line = blend(INKY, shade(skin, 0.42), 0.42);
  const L = [P(-n - 3, 30, -8), P(-n, 52, -8), B(-n - 1, 76, 0), B(-n - 8, 96, 2), B(-n - 26, 108, 2)];
  const R = [B(n + 26, 108, 2), B(n + 8, 96, 2), B(n + 1, 76, 0), P(n, 52, -8), P(n + 3, 30, -8)];
  outline(ctx, L, [B(-n - 26, 108, 2), B(0, 168, 12), B(n + 26, 108, 2)], R);
  flat(ctx, skin);
  ctx.save();
  ctx.clip();
  // the chin's shadow, and the side away from the light
  outline(ctx, [P(-50, 20, 0), P(50, 20, 0)], [P(50, 40, 0), P(26, 62, 16), P(6, 78, 22), P(-14, 82, 18), B(-n - 4, 98, 4), P(-50, 60, 0)]);
  flat(ctx, blend(skin, [168, 96, 92], 0.46), 0.8);
  outline(ctx, [P(-50, 20, 0), P(30, 40, 0)], [P(22, 58, 16), P(0, 70, 20), P(-16, 72, 16), P(-50, 56, 0)]);
  flat(ctx, blend(skin, [120, 62, 70], 0.55), 0.34);
  ctx.restore();
  ink(ctx, L.slice(0, 4), 1.6, line, { press: PRESS.even, a: 0.9 });
  ink(ctx, R.slice(1), 1.6, line, { press: PRESS.even, a: 0.9 });
  // the hollow of the throat
  ink(ctx, [B(-4, 104, 12), B(1, 109, 12), B(6, 104, 12)], 1.1, line, { a: 0.5 });
  ink(ctx, [B(-26, 106, 8), B(-13, 108.4, 11), B(-5, 106, 12)], 1.1, line, { a: 0.4 });
  ink(ctx, [B(26, 106, 8), B(15, 108.4, 11), B(8, 106, 12)], 1.1, line, { a: 0.4 });
}

/** The outside of a side of the body, neck to hem. flare: how wide the sleeve falls; back: the arm goes behind. */
function flank(B, b, s, { flare = 14, back = false, y0 = 86 } = {}) {
  const w = b.sh;
  const f = b.fall;
  const pts = [[24, y0, -10], [w * 0.44, 95 + f * 0.5, -8], [w * 0.8, 107 + f, -4], [w * 0.985, 121 + f, -2]];
  if (back) pts.push([w * 1.05, 146 + f, -4], [w * 1.08, 184, -8], [w * 1.02, 226, -14], [w * 0.86, 262, -18], [w * 0.8, 330, -18]);
  else pts.push([w * 1.05, 144 + f, 0], [w * 1.08 + flare * 0.3, 184, 3], [w * 1.1 + flare * 0.8, 232, 6], [w * 1.12 + flare * 1.3, 282, 8], [w * 1.12 + flare * 1.7, 330, 8]);
  return pts.map(([x, y, z]) => B(s * x, y, z));
}

/** A robe or a coat over the shoulders, its folds and its shadow. */
function garment(ctx, B, b, C, o = {}) {
  const L = flank(B, b, -1, o);
  const R = flank(B, b, 1, o).reverse();
  const nape = [B(24, o.y0 ?? 86, -10), B(0, (o.y0 ?? 86) - 6, -14), B(-24, o.y0 ?? 86, -10)];
  ctx.beginPath();
  trace(ctx, L);
  ctx.lineTo(R[0][0], R[0][1]);
  trace(ctx, R, false, true);
  trace(ctx, nape, false, true);
  ctx.closePath();
  flat(ctx, C.col);
  ctx.save();
  ctx.clip();
  const w = b.sh;
  const f = b.fall;
  // the light lies on the right shoulder; the left of it and what is under the arms is in shadow
  glow(ctx, ...B(w * 0.72, 128 + f, 10), w * 0.62, 40, C.lite, 0.75);
  outline(ctx, [B(-w * 1.5, 80), B(-w * 0.62, 96 + f, -4)], [B(-w * 0.62, 96 + f, -4), B(-w * 0.7, 128 + f, 4), B(-w * 0.8, 170, 8), B(-w * 0.84, 330, 10)], [B(-w * 0.84, 330), B(-w * 1.6, 330)]);
  flat(ctx, C.dark, 0.62);
  outline(ctx, [B(-w * 0.72, 156 + f, 8), B(-w * 0.62, 200, 14), B(-w * 0.58, 330, 14)], [B(-w * 0.4, 330, 20), B(-w * 0.46, 240, 20), B(-w * 0.52, 186, 18)]);
  flat(ctx, C.dark, 0.55);
  if (!o.back) {
    outline(ctx, [B(w * 0.74, 160 + f, 6), B(w * 0.66, 210, 10), B(w * 0.63, 330, 10)], [B(w * 0.82, 330, 10), B(w * 0.8, 240, 10), B(w * 0.78, 196, 8)]);
    flat(ctx, C.dark, 0.6);
  }
  // under the chin and the hair
  glow(ctx, ...B(-6, 104, 10), 62, 26, C.deep, 0.5);
  ctx.restore();
  // folds: from the shoulder, from under the arm, over the sleeve
  const fold = (pts, k = 1.4, a = 0.8, press = PRESS.down) => ink(ctx, pts.map((p) => B(...p)), k, C.line, { a, press });
  fold([[-w * 0.7, 154 + f, 8], [-w * 0.66, 196, 12], [-w * 0.68, 250, 12], [-w * 0.65, 330, 12]], 2, 0.9);
  if (!o.back) fold([[w * 0.72, 156 + f, 8], [w * 0.69, 200, 10], [w * 0.71, 256, 10], [w * 0.68, 330, 10]], 2, 0.9);
  fold([[-w * 0.68, 164 + f, 10], [-w * 0.52, 176, 16], [-w * 0.36, 180, 20]], 1.3, 0.6);
  fold([[w * 0.7, 164 + f, 8], [w * 0.56, 178, 16], [w * 0.4, 184, 20]], 1.3, 0.6);
  fold([[-w * 0.9, 132 + f, 0], [-w * 0.86, 168, 4], [-w * 0.93, 212, 6]], 1.3, 0.55);
  fold([[w * 0.93, 134 + f, 0], [w * 0.9, 172, 4], [w * 0.97, 216, 6]], 1.3, 0.55);
  fold([[-w * 1.0, 196, 2], [-w * 0.92, 222, 6], [-w * 0.78, 236, 8]], 1.2, 0.5);
  fold([[w * 1.05, 198, 2], [w * 0.98, 226, 6], [w * 0.84, 242, 8]], 1.2, 0.5);
  fold([[w * 0.52, 101 + f, 0], [w * 0.5, 122, 10], [w * 0.4, 146, 16]], 1.1, 0.4);
  ink(ctx, L, 2.6, C.line, { press: PRESS.hand, a: 0.95 });
  ink(ctx, R, 2.6, C.line, { press: PRESS.hand, a: 0.95 });
}

/** Figures woven into a cloth, seen only when the light is on them. Painted over whatever is on the paper already. */
export function woven(ctx, B, b, col, kind) {
  const lum = (col[0] * 0.3 + col[1] * 0.59 + col[2] * 0.11) / 255;
  const c = lum > 0.62 ? shade(col, 0.72) : blend(col, [255, 236, 190], 0.42);
  const w = b.sh * 1.3;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const one = {
    cloud: (x, y) => {
      for (const [a, r, d] of [[-7, 4.4, 0], [0, 6, -3], [7, 4.4, 0]]) ink(ctx, Array.from({ length: 9 }, (_, i) => {
        const q = -2.7 + (i / 8) * 4.6;
        const k = r * (1 - i * 0.045);
        return [x + a + Math.cos(q) * k, y + d + Math.sin(q) * k];
      }), 1.3, c, { a: 0.55 });
      ink(ctx, [[x - 14, y + 5.4], [x - 2, y + 7], [x + 15, y + 4.6]], 1.3, c, { a: 0.5 });
    },
    wave: (x, y) => {
      for (const r of [11, 7.4, 3.8]) ink(ctx, Array.from({ length: 9 }, (_, i) => [x + Math.cos(Math.PI + (i / 8) * Math.PI) * r, y + Math.sin(Math.PI + (i / 8) * Math.PI) * r]), 1.2, c, { a: 0.5, press: PRESS.even });
    },
    flower: (x, y, i) => {
      for (let k = 0; k < 5; k++) {
        const q = (k / 5) * Math.PI * 2 + i;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(q) * 4.4, y + Math.sin(q) * 4.4, 3.6, 2.5, q, 0, Math.PI * 2);
        flat(ctx, c, 0.42);
      }
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      flat(ctx, blend(c, [255, 255, 255], 0.4), 0.6);
      ink(ctx, [[x + 5, y + 6], [x + 11, y + 11], [x + 18, y + 11]], 1.1, c, { a: 0.4 });
    },
    round: (x, y, i) => {
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = css(c, 0.5);
      ctx.stroke();
      ink(ctx, Array.from({ length: 14 }, (_, k) => [x + Math.cos(i + k * 0.46) * (11 - k * 0.72), y + Math.sin(i + k * 0.46) * (11 - k * 0.72)]), 3, c, { a: 0.5, press: PRESS.down });
    },
  }[kind];
  const [dx, dy] = kind === 'round' ? [46, 40] : kind === 'wave' ? [23, 12] : [42, 34];
  for (let j = 0; 92 + j * dy < 330; j++) for (let i = -4; i <= 4; i++) {
    const x = (i + (j % 2) * 0.5) * dx;
    if (Math.abs(x) < w) one(...B(x, 96 + j * dy, 10), i * 3 + j);
  }
  ctx.restore();
}

/** The opening at the throat, between the two collars: cut out of the robe, so that the skin is seen in it. */
export function throat(ctx, B, b, low = 0) {
  const n = b.neck;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  outline(ctx, [B(n + 13, 66, -12), B(n + 13, 92, 0), B(n + 4, 114, 12), B(-1, 152 + low, 19)], [B(-1, 152 + low, 19), B(-n - 4, 114, 12), B(-n - 13, 92, 0), B(-n - 13, 66, -12)]);
  ctx.fillStyle = '#000';
  ctx.fill();
  ctx.restore();
}

/** A strip of cloth along a line. */
function strip(ctx, pts, w, col, { line = blend(col, INKY, 0.72), lw = 1.4, light = 0, a = 1 } = {}) {
  ink(ctx, pts, w + lw * 2, line, { press: PRESS.even, a });
  ink(ctx, pts, w, col, { press: PRESS.even, a });
  if (light) ink(ctx, pts.map(([x, y]) => [x + w * 0.16, y]), w * 0.3, blend(col, [255, 255, 255], 0.5), { press: PRESS.even, a: light * a });
}

/** The collars, crossed on the breast: the wearer's left (the right of the picture) lies over the other. */
export function collars(ctx, B, b, { trim, inner, robe, low = 0, wide = 12.5 }) {
  const n = b.neck;
  const T = cloth(trim);
  // behind the neck
  const over = (d) => [B(n + 12 + d, 78, -12), B(n + 12.5 + d, 92, 0), B(n + 5 + d, 114, 12), B(-3 + d, 156 + low, 19), B(-24 + d, 196 + low, 20), B(-40 + d, 236, 19)];
  const under = (d) => [B(-n - 12 - d, 78, -12), B(-n - 12.5 - d, 92, 0), B(-n - 5 - d, 114, 12), B(3 - d, 154 + low, 18)];
  const I = inner;
  strip(ctx, under(-6.4), 7, I, { line: blend(I, INKY, 0.5), lw: 1 });
  strip(ctx, under(3.4), wide, trim, { light: 0.16 });
  // (what the upper one throws on the lower)
  strip(ctx, over(-6.4), 7, I, { line: blend(I, INKY, 0.5), lw: 1 });
  ink(ctx, over(11).slice(2), 9, robe.deep, { a: 0.3, press: PRESS.both });
  strip(ctx, over(3.4), wide, trim, { light: 0.2 });
  // a stitched line along each
  ink(ctx, over(3.4 + wide * 0.28), 0.8, T.lite, { a: 0.5, press: PRESS.even });
  ink(ctx, under(3.4 + wide * 0.28), 0.8, T.lite, { a: 0.4, press: PRESS.even });
}

/** The back of the collar, standing behind the neck: painted before the neck is. */
export function nape(ctx, B, b, trim, inner) {
  const n = b.neck;
  const pts = [B(-n - 13, 90, -6), B(-n - 9, 76, -20), B(0, 71, -26), B(n + 9, 76, -20), B(n + 13, 90, -6)];
  strip(ctx, pts, 13, shade(trim, 0.7));
  strip(ctx, pts.map(([x, y]) => [x, y + 9]), 9, shade(inner, 0.82), { line: blend(inner, INKY, 0.5), lw: 1 });
}

/** The sash about the waist, and what hangs from it. */
export function sash(ctx, B, b, col, { y = 222, jade = null, t = 0 } = {}) {
  const C = cloth(col);
  const w = b.sh * 0.7;
  const top = [B(-w, y - 4, 8), B(-w * 0.5, y + 4, 20), B(0, y + 6, 24), B(w * 0.5, y + 4, 20), B(w, y - 4, 8)];
  const bot = top.map(([x, v]) => [x, v + 27]).reverse();
  outline(ctx, top, bot);
  flat(ctx, C.col);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = css(C.line, 0.95);
  ctx.stroke();
  for (const d of [8, 16]) ink(ctx, top.map(([x, v]) => [x, v + d]), 1.1, C.line, { a: 0.45, press: PRESS.even });
  // its knot
  const [kx, ky] = B(8, y + 18, 26);
  for (const s of [-1, 1]) {
    const e = [[kx, ky], [kx + s * 6, ky + 18], [kx + s * 9 + Math.sin(t * 1.1 + s) * 1.5, ky + 46], [kx + s * 10 + Math.sin(t * 1.1 + s) * 2.4, ky + 82]];
    strip(ctx, e, 8, C.col, { line: C.line, lw: 1.2 });
  }
  ctx.beginPath();
  ctx.ellipse(kx, ky, 8.5, 7, 0, 0, Math.PI * 2);
  flat(ctx, C.lite);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  if (jade) {
    const [x, v] = B(w * 0.56, y + 40, 20);
    ink(ctx, [[x, v - 20], [x, v - 8]], 1.2, C.line, { press: PRESS.even, smooth: false });
    ctx.beginPath();
    ctx.arc(x, v, 9, 0, Math.PI * 2);
    ctx.arc(x, v, 3.4, 0, Math.PI * 2, true);
    flat(ctx, jade);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = css(blend(jade, INKY, 0.6));
    ctx.stroke();
    glow(ctx, x + 3, v - 4, 2.4, 2.4, [255, 255, 255], 0.8);
    for (const d of [-3, 0, 3]) ink(ctx, [[x + d * 0.4, v + 9], [x + d, v + 34 + Math.abs(d) * -1]], 1.3, [176, 58, 48], { press: PRESS.even, smooth: false });
  }
}

/** A coat worn open over the robe: its two fronts, each with its edge. */
export function coat(ctx, B, b, col, trim, o) {
  const C = cloth(col);
  const w = b.sh;
  const f = b.fall;
  for (const s of [-1, 1]) {
    const edge = [[b.neck + 15, 80, -10], [b.neck + 19, 98, 4], [b.neck + 25, 130, 14], [b.neck + 24, 180, 18], [b.neck + 27, 240, 18], [b.neck + 29, 330, 18]].map(([x, y, z]) => B(s * x, y, z));
    const out = flank(B, b, s, o);
    ctx.beginPath();
    trace(ctx, out);
    ctx.lineTo(...edge.at(-1));
    trace(ctx, [...edge].reverse(), false, true);
    ctx.closePath();
    flat(ctx, C.col);
    ctx.save();
    ctx.clip();
    if (s > 0) glow(ctx, ...B(w * 0.74, 126 + f, 10), w * 0.5, 36, C.lite, 0.75);
    else {
      outline(ctx, [B(-w * 1.6, 80), B(-w * 0.6, 94 + f, -4)], [B(-w * 0.6, 94 + f, -4), B(-w * 0.7, 130 + f, 4), B(-w * 0.8, 330, 10)], [B(-w * 0.8, 330), B(-w * 1.6, 330)]);
      flat(ctx, C.dark, 0.6);
    }
    if (!(o.back && s > 0)) {
      outline(ctx, [B(s * w * 0.72, 158 + f, 8), B(s * w * 0.64, 206, 14), B(s * w * 0.6, 330, 14)], [B(s * w * 0.8, 330, 10), B(s * w * 0.78, 236, 10), B(s * w * 0.78, 194, 8)]);
      flat(ctx, C.dark, 0.6);
    }
    ctx.restore();
    if (o.woven) {
      ctx.save();
      ctx.beginPath();
      trace(ctx, out);
      ctx.lineTo(...edge.at(-1));
      trace(ctx, [...edge].reverse(), false, true);
      ctx.closePath();
      ctx.clip();
      woven(ctx, B, b, col, o.woven);
      ctx.restore();
    }
    const fold = (pts, k, a) => ink(ctx, pts.map(([x, y, z]) => B(s * x, y, z)), k, C.line, { a, press: PRESS.down });
    fold([[w * 0.71, 156 + f, 8], [w * 0.68, 200, 12], [w * 0.7, 252, 12], [w * 0.67, 330, 12]], 2, 0.9);
    fold([[w * 0.7, 164 + f, 10], [w * 0.58, 182, 16], [w * 0.5, 190, 18]], 1.3, 0.6);
    fold([[w * 0.92, 132 + f, 0], [w * 0.88, 170, 4], [w * 0.95, 214, 6]], 1.3, 0.55);
    fold([[w * 0.5, 100 + f, 0], [w * 0.52, 126, 10], [w * 0.46, 150, 14]], 1.2, 0.5);
    ink(ctx, out, 2.3, C.line, { press: PRESS.even, a: 0.95 });
    // what it throws on the robe within
    ink(ctx, edge.map(([x, y]) => [x - s * 9, y + 2]), 9, [40, 36, 56], { a: 0.16, press: PRESS.even });
    strip(ctx, edge, 11, trim, { light: s > 0 ? 0.26 : 0.1 });
    ink(ctx, edge.map(([x, y]) => [x + s * 2.6, y]), 0.8, blend(trim, INKY, 0.5), { a: 0.5, press: PRESS.even });
  }
}

/** A long scarf of silk over the shoulders. */
export function shawl(ctx, B, b, col, t = 0) {
  const w = b.sh;
  const f = b.fall;
  const line = blend(col, INKY, 0.6);
  for (const s of [-1, 1]) {
    const k = Math.sin(t * 0.9 + s) * 1.2;
    const up = [[b.neck + 20, 90, 0], [w * 0.62, 100 + f, 4], [w * 0.98, 122 + f, 4], [w * 1.14, 160, 8], [w * 1.16 + k, 210, 12], [w * 1.0 + k, 258, 18], [w * 0.86 + k, 330, 18]].map(([x, y, z]) => B(s * x, y, z));
    const lo = [[b.neck + 13, 116, 12], [w * 0.52, 126 + f, 14], [w * 0.8, 142 + f, 12], [w * 0.9, 172, 14], [w * 0.88 + k, 214, 18], [w * 0.74 + k, 256, 22], [w * 0.62 + k, 330, 22]].map(([x, y, z]) => B(s * x, y, z));
    outline(ctx, up, [...lo].reverse());
    flat(ctx, s < 0 ? blend(col, [150, 150, 180], 0.2) : col, 0.84);
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = css(line, 0.85);
    ctx.stroke();
    for (const q of [0.3, 0.62]) ink(ctx, up.map((p, i) => [lerp(p[0], lo[i][0], q), lerp(p[1], lo[i][1], q)]), 1.1, line, { a: 0.4, press: PRESS.both });
    ink(ctx, up.map((p, i) => [lerp(p[0], lo[i][0], 0.46), lerp(p[1], lo[i][1], 0.46)]), 3.4, [255, 255, 255], { a: s > 0 ? 0.5 : 0.22 });
  }
}

/** Fur about the neck. */
export function fur(ctx, B, b, col) {
  const line = blend(col, INKY, 0.5);
  const dark = blend(col, [112, 98, 104], 0.5);
  const n = b.neck;
  const w = b.sh;
  const at = (k, r) => {
    // round the neck and down to a point on the breast. k: 0 … 1, from the nape by the left to the nape by the right; r: 0 at the neck … 1 at its edge
    const u = k * 2 - 1;
    const c = Math.cos((u * Math.PI) / 2);
    const x0 = Math.sin((u * Math.PI) / 2) * (n + 9);
    const x1 = Math.sin((u * Math.PI) / 2) * w * 0.72;
    return B(lerp(x0, x1, r), lerp(82 + c * 40, 96 + c * 68, r), lerp(-8, 2, r) + c * 18);
  };
  const N = 46;
  const edge = Array.from({ length: 25 }, (_, i) => at(i / 24, 0.92));
  const hole = Array.from({ length: 25 }, (_, i) => at(1 - i / 24, 0.12));
  outline(ctx, edge, hole);
  flat(ctx, blend(col, dark, 0.45));
  const row = (r, l, c, wd, ln) => {
    for (let i = 0; i <= N; i++) {
      const k = clamp((i + (chance(i, r * 90) - 0.5) * 0.8) / N);
      const p = at(k, r);
      const q = at(clamp(k + (chance(i, r * 70 + 1) - 0.5) * 0.05), r + l * (0.8 + 0.4 * chance(i, r * 40 + 2)));
      const m = [(p[0] + q[0]) / 2 + (chance(i, 77) - 0.5) * 3, (p[1] + q[1]) / 2 + 2];
      if (ln) ink(ctx, [p, m, q], wd + 1.6, line, { press: PRESS.down, n: 3, a: 0.8 });
      ink(ctx, [p, m, q], wd, typeof c === 'function' ? c(i) : c, { press: PRESS.down, n: 3 });
    }
  };
  row(0.72, 0.4, blend(col, dark, 0.55), 5.4, true);
  row(0.6, 0.36, blend(col, dark, 0.28), 5, false);
  row(0.46, 0.34, (i) => (i % 3 ? col : blend(col, dark, 0.3)), 4.6, false);
  row(0.3, 0.32, (i) => (i % 2 ? blend(col, [255, 255, 255], 0.34) : col), 4.4, false);
  row(0.1, 0.32, (i) => (i % 2 ? blend(col, [255, 255, 255], 0.5) : blend(col, [255, 255, 255], 0.2)), 4.2, false);
  for (let i = 0; i < N; i += 2) {
    const k = i / N;
    const r = 0.15 + chance(i, 5) * 0.6;
    ink(ctx, [at(k, r), at(clamp(k + 0.008), r + 0.12), at(clamp(k + 0.004), r + 0.26)], 0.9, line, { press: PRESS.down, a: 0.36, n: 3 });
  }
}

/** Small plates laced together over the shoulders and the breast. */
export function plates(ctx, B, b, col) {
  const C = cloth(col);
  const w = b.sh;
  const f = b.fall;
  const row = (x0, x1, y, n, h, zf) => {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const x = lerp(x0, x1, u);
      const [cx, cy] = B(x, y + (((x - (x0 + x1) / 2) / 60) ** 2) * -4, zf(x));
      const hw = (Math.abs(x1 - x0) / n) * 0.52;
      ctx.beginPath();
      ctx.moveTo(cx - hw, cy - h / 2);
      ctx.lineTo(cx + hw, cy - h / 2);
      ctx.lineTo(cx + hw, cy + h * 0.24);
      ctx.quadraticCurveTo(cx, cy + h * 0.72, cx - hw, cy + h * 0.24);
      ctx.closePath();
      flat(ctx, blend(C.dark, C.lite, clamp(0.25 + u * 0.55 + (chance(i, y) - 0.5) * 0.2)));
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = css(C.line, 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy - h * 0.22, 1, 0, Math.PI * 2);
      flat(ctx, [176, 62, 48]);
    }
  };
  for (let j = 5; j >= 0; j--) row(-w * 0.62, w * 0.62, 156 + j * 15, 9, 19, (x) => 20 - Math.abs(x) * 0.12);
  ink(ctx, [B(-w * 0.62, 146, 14), B(0, 150, 24), B(w * 0.62, 146, 14)], 6, blend(shade(col, 0.5), INKY, 0.2), { press: PRESS.even });
  for (const s of [-1, 1]) {
    // a guard on each shoulder, rounded, bound with leather
    const top = [B(s * w * 0.5, 99 + f, 0), B(s * w * 0.8, 104 + f, 0), B(s * w * 1.03, 121 + f, 2), B(s * w * 1.13, 150 + f, 4), B(s * w * 1.15, 178 + f, 6)];
    const low = [B(s * w * 1.15, 178 + f, 6), B(s * w * 0.92, 186 + f, 8), B(s * w * 0.68, 178 + f, 12), B(s * w * 0.56, 140 + f, 14), B(s * w * 0.5, 99 + f, 0)];
    outline(ctx, top, low);
    flat(ctx, C.dark);
    ctx.save();
    ctx.clip();
    for (let j = 4; j >= 0; j--) row(s * w * 0.5, s * w * 1.18, 114 + f + j * 16, 5, 20, () => 4);
    if (s < 0) glow(ctx, ...B(s * w * 1.0, 150 + f, 6), 34, 50, C.deep, 0.45);
    else glow(ctx, ...B(s * w * 0.78, 112 + f, 4), 30, 18, C.lite, 0.6);
    ctx.restore();
    ink(ctx, top, 5.4, blend(shade(col, 0.45), INKY, 0.3), { press: PRESS.even });
    ink(ctx, low, 5.4, blend(shade(col, 0.45), INKY, 0.3), { press: PRESS.even });
    strip(ctx, [B(s * w * 0.4, 97 + f, 0), B(s * w * 0.43, 124, 12), B(s * w * 0.42, 152, 18)], 9, shade(col, 0.5));
  }
}

/** A monk's cloth over one shoulder. */
export function drape(ctx, B, b, col) {
  const C = cloth(col);
  const w = b.sh;
  const f = b.fall;
  const up = [B(b.neck + 6, 84, -10), B(4, 118, 14), B(-24, 158, 20), B(-w * 0.6, 206, 16), B(-w * 0.74, 252, 10), B(-w * 0.76, 330, 10)];
  const out = [B(w * 1.18, 330, 8), B(w * 1.17, 240, 8), B(w * 1.1, 180, 4), B(w * 1.06, 142 + f, 0), B(w * 0.98, 119 + f, -2), B(w * 0.78, 104 + f, -4), B(w * 0.42, 92 + f * 0.5, -8), B(b.neck + 6, 84, -10)];
  outline(ctx, up, [B(-w * 0.76, 330, 10), B(w * 1.18, 330, 8)], out);
  flat(ctx, C.col);
  ctx.save();
  ctx.clip();
  glow(ctx, ...B(w * 0.7, 126 + f, 10), w * 0.55, 38, C.lite, 0.8);
  // seams of a patched cloth
  const seam = (pts) => {
    strip(ctx, pts.map((p) => B(...p)), 3.4, blend(col, [232, 190, 120], 0.45), { line: C.line, lw: 0.9 });
  };
  for (const d of [0, 34, 70, 108]) seam([[w * 0.36 + d * 0.5, 92 + d * 0.6, 0], [10 + d * 0.55, 150 + d * 0.7, 18], [-w * 0.42 + d * 0.5, 220 + d * 0.72, 20], [-w * 0.5 + d * 0.5, 330 + d, 20]]);
  seam([[-10, 146, 20], [w * 0.4, 176, 18], [w * 1.1, 186, 6]]);
  seam([[-w * 0.46, 206, 20], [w * 0.2, 236, 22], [w * 1.16, 240, 8]]);
  ctx.restore();
  for (const [a, m, e] of [[[w * 0.6, 98 + f, 0], [w * 0.34, 134, 14], [-6, 190, 22]], [[w * 0.84, 110 + f, 0], [w * 0.6, 160, 14], [w * 0.2, 224, 22]], [[w * 1, 128 + f, 0], [w * 0.84, 186, 10], [w * 0.5, 250, 20]]]) ink(ctx, [a, m, e].map((p) => B(...p)), 1.7, C.line, { a: 0.75, press: PRESS.down });
  ink(ctx, up, 2.4, C.line, { press: PRESS.even });
  ink(ctx, up.map(([x, y]) => [x + 5, y + 1]), 1.1, C.line, { a: 0.6, press: PRESS.even });
  ink(ctx, out, 2.3, C.line, { press: PRESS.even });
}

/** A string of beads on the breast. */
export function beads(ctx, B, b, col = [110, 64, 44], t = 0) {
  const n = b.neck;
  const s = Math.sin(t * 0.9) * 0.8;
  const line = through([[-n - 13, 96, 6], [-n - 12, 132, 18], [-15 + s, 170, 24], [s, 184, 26], [15 + s, 170, 24], [n + 12, 132, 18], [n + 13, 96, 6]].map((p) => B(...p)), 5);
  line.forEach(([x, y], i) => {
    const big = i === Math.floor(line.length / 2);
    const r = big ? 7 : 4.7;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    flat(ctx, big ? [176, 118, 62] : col);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = css(blend(col, INKY, 0.7));
    ctx.stroke();
    glow(ctx, x + r * 0.3, y - r * 0.35, r * 0.4, r * 0.4, [255, 240, 220], 0.75);
  });
}

/** A belt across the breast (a satchel's, a quiver's). way: 1, from the shoulder at the right of the picture down to the left. */
export function strap(ctx, B, b, col, { way = -1, w = 10 } = {}) {
  const s = b.sh;
  const pts = [B(way * s * 0.62, 98, -2), B(way * s * 0.46, 126, 14), B(0, 182, 24), B(-way * s * 0.56, 246, 18), B(-way * s * 0.7, 330, 10)];
  ink(ctx, pts.map(([x, y]) => [x - 2, y + 5]), w + 4, [36, 30, 48], { a: 0.2, press: PRESS.even });
  strip(ctx, pts, w, col, { light: 0.16, lw: 1.5 });
  for (const d of [-0.32, 0.32]) ink(ctx, pts.map(([x, y]) => [x + d * w, y + d * w * 0.7 * way]), 0.7, blend(col, [255, 240, 210], 0.5), { a: 0.5, press: PRESS.even });
}

/** An apron with a bib. */
export function apron(ctx, B, b, col) {
  const C = cloth(col);
  const w = b.sh;
  for (const s of [-1, 1]) strip(ctx, [B(s * (b.neck + 14), 90, -2), B(s * w * 0.36, 128, 14), B(s * w * 0.4, 166, 18)], 6, shade(col, 0.86));
  outline(ctx, [B(-w * 0.44, 164, 20), B(0, 168, 25), B(w * 0.44, 164, 20)], [B(w * 0.44, 164, 20), B(w * 0.5, 210, 22), B(w * 0.66, 232, 18), B(w * 0.74, 330, 16)], [B(w * 0.74, 330, 16), B(-w * 0.74, 330, 16)], [B(-w * 0.74, 330, 16), B(-w * 0.66, 232, 18), B(-w * 0.5, 210, 22), B(-w * 0.44, 164, 20)]);
  flat(ctx, C.col);
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = css(C.line, 0.95);
  ctx.stroke();
  for (const [x, a] of [[-0.24, 0.5], [0.06, 0.35], [0.3, 0.45]]) ink(ctx, [B(w * x, 234, 22), B(w * x * 1.1, 270, 22), B(w * x * 1.3, 330, 20)], 1.3, C.line, { a, press: PRESS.down });
  strip(ctx, [B(-w * 0.68, 226, 14), B(0, 234, 25), B(w * 0.68, 226, 14)], 8, shade(col, 0.8));
  // a pocket with a stain or two
  ink(ctx, [B(-w * 0.2, 190, 24), B(-w * 0.18, 210, 24), B(w * 0.14, 212, 25), B(w * 0.16, 191, 25)], 1.1, C.line, { a: 0.5, press: PRESS.even, smooth: false });
}

/** Hands put into the opposite sleeves, before the waist: the two wide sleeves meet. */
export function joined(ctx, B, b, col, trim, y = 214) {
  const C = cloth(col);
  const w = b.sh;
  for (const s of [-1, 1]) {
    const top = [[w * 0.98, y - 32, 4], [w * 0.78, y - 8, 20], [w * 0.42, y + 6, 32], [s > 0 ? 2 : 6, y + 9, 38]];
    const bot = [[s > 0 ? 7 : 11, y + 78, 38], [w * 0.4, y + 92, 32], [w * 0.8, y + 92, 20], [w * 1.12, y + 60, 6], [w * 1.12, y + 4, 2], [w * 0.98, y - 32, 4]];
    outline(ctx, top.map(([x, v, z]) => B(s * x, v, z)), [B(s * top[3][0], top[3][1], 38), B(s * bot[0][0], bot[0][1], 38)], bot.map(([x, v, z]) => B(s * x, v, z)));
    flat(ctx, s > 0 ? blend(C.col, C.lite, 0.18) : blend(C.col, C.dark, 0.3));
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = css(C.line, 0.95);
    ctx.stroke();
    for (const [x0, y0, x1, y1, a] of [[0.82, 0, 0.4, 40, 0.65], [0.7, 6, 0.24, 26, 0.5], [0.92, 14, 0.62, 66, 0.5]]) ink(ctx, [B(s * w * x0, y + y0, 16), B(s * w * (x0 + x1) * 0.52, y + (y0 + y1) * 0.62, 28), B(s * w * x1, y + y1, 34)], 1.4, C.line, { a, press: PRESS.down });
    strip(ctx, [B(s * top[3][0] + s * 5, y + 10, 38), B(s * bot[0][0] + s * 3.6, y + 46, 39), B(s * bot[0][0] + s * 5, y + 79, 38)], 10, trim, { light: s > 0 ? 0.24 : 0.08 });
  }
}

/** A fist about something that stands upright. (x, y) where it holds; a: the thing's own slant; s: 1, the arm comes from the right. */
export function fist(ctx, [x, y], skin, { a = 0, s = 1, k = 1 } = {}) {
  const line = blend(INKY, shade(skin, 0.42), 0.4);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(s * k, k);
  // the back of the hand
  outline(ctx, [[3, -15], [13, -13], [20, -4], [19, 9], [11, 15], [2, 14]], [[2, 14], [3, -15]]);
  flat(ctx, blend(skin, [186, 112, 100], 0.12));
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = css(line, 0.95);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const v = -10.5 + i * 7;
    const l = [9.4, 10.6, 10.2, 8.4][i];
    ctx.beginPath();
    ctx.moveTo(6.4, v - 3.6);
    ctx.lineTo(-l + 3.4, v - 3.5);
    ctx.quadraticCurveTo(-l - 1.6, v, -l + 3.4, v + 3.5);
    ctx.lineTo(6.4, v + 3.6);
    ctx.quadraticCurveTo(9.6, v, 6.4, v - 3.6);
    flat(ctx, i ? skin : blend(skin, [255, 255, 255], 0.14));
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = css(line, 0.92);
    ctx.stroke();
  }
  // the thumb, over them
  outline(ctx, [[12, -15], [4, -19.6], [-5, -17.6], [-7.4, -14.6], [-4.4, -12.4], [3, -13], [8.6, -8.6]], [[8.6, -8.6], [12, -15]]);
  flat(ctx, blend(skin, [255, 255, 255], 0.1));
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

/** The arm of one side raised before the body, and its sleeve falling from the wrist. at: where the hand is. */
export function forearm(ctx, B, b, col, trim, at, s = 1, { wide = 46 } = {}) {
  const C = cloth(col);
  const w = b.sh;
  const [hx, hy] = at;
  const wrist = [hx + s * 14, hy + 15];
  const sh = B(s * w * 1.05, 168, 4);
  const el = B(s * w * 1.16, 252, 12);
  // over the forearm from the elbow to the wrist; the opening of the sleeve; its long fall beneath
  const top = [sh, [lerp(sh[0], wrist[0], 0.3) + s * 5, lerp(sh[1], wrist[1], 0.5) + 14], [wrist[0] + s * 4, wrist[1] - 9]];
  const cuff = [[wrist[0] + s * 4, wrist[1] - 9], [wrist[0] - s * 5, wrist[1] + 10], [wrist[0] - s * 4, wrist[1] + wide * 0.6], [wrist[0] + s * 5, wrist[1] + wide * 1.5]];
  const low = [[wrist[0] + s * 5, wrist[1] + wide * 1.5], [el[0] - s * 8, el[1] + 60], [el[0] + s * 7, el[1] + 20], B(s * w * 1.17, 214, 4), sh];
  outline(ctx, top, cuff, low);
  flat(ctx, s > 0 ? blend(C.col, C.lite, 0.14) : blend(C.col, C.dark, 0.3));
  ctx.save();
  ctx.clip();
  outline(ctx, [cuff[1], [wrist[0] + s * 22, wrist[1] + 26], [el[0] - s * 4, el[1] - 4]], [[el[0] - s * 4, el[1] - 4], [el[0], el[1] + 90], [wrist[0], wrist[1] + 120]]);
  flat(ctx, C.dark, 0.5);
  ctx.restore();
  ctx.lineWidth = 2.1;
  ctx.strokeStyle = css(C.line, 0.95);
  ctx.stroke();
  for (const [a, m, e, k] of [[[8, 4], [34, 16], [58, 20], 0.7], [[4, 26], [26, 38], [54, 34], 0.6], [[8, 48], [24, 58], [48, 54], 0.45]]) ink(ctx, [a, m, e].map(([x, y]) => [wrist[0] + s * x, wrist[1] + y]), 1.5, C.line, { a: k, press: PRESS.down });
  strip(ctx, cuff, 9.4, trim, { light: s > 0 ? 0.24 : 0.08 });
}

// ── what is carried ──

/** A sword on the back: its hilt over a shoulder. side −1: the left of the picture. */
export function swordOnBack(ctx, B, b, { scabbard = [96, 74, 56], side = -1, bare = false, t = 0 } = {}) {
  const w = b.sh;
  const a = B(side * w * 1.02, 6, -30);
  const e = B(side * w * 0.28, 152, -30);
  const [dx, dy] = [e[0] - a[0], e[1] - a[1]];
  const d = Math.hypot(dx, dy);
  const at = (k, n = 0) => [a[0] + dx * k - (dy / d) * n, a[1] + dy * k + (dx / d) * n];
  // the sheath, the guard, the grip, the pommel with its tassel
  strip(ctx, [at(0.3), at(1)], 15, bare ? [196, 206, 216] : scabbard, { light: 0.3, lw: 1.8 });
  if (!bare) for (const k of [0.33, 0.62]) strip(ctx, [at(k), at(k + 0.05)], 16.6, [206, 176, 104], { lw: 1.3 });
  strip(ctx, [at(0.02), at(0.26)], 8.6, [74, 52, 44], { lw: 1.5 });
  for (let i = 0; i < 6; i++) ink(ctx, [at(0.04 + i * 0.037, -4), at(0.058 + i * 0.037, 4)], 1.2, [190, 160, 110], { a: 0.8, press: PRESS.even, smooth: false });
  strip(ctx, [at(0.27, -13), at(0.285, 0), at(0.27, 13)], 6.6, [206, 176, 104], { lw: 1.5, light: 0.4 });
  const [px, py] = at(-0.02);
  const sw = Math.sin(t * 1.3) * 3;
  for (const q of [-2.4, 0, 2.4]) ink(ctx, [[px, py], [px + side * 9 + q, py + 14], [px + side * 13 + q + sw * 0.6, py + 34], [px + side * 14 + q * 1.4 + sw, py + 54]], 2.4, [190, 58, 48], { press: PRESS.even, a: 0.95 });
  ctx.beginPath();
  ctx.arc(px, py, 6, 0, Math.PI * 2);
  flat(ctx, [206, 176, 104]);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = css(INKY, 0.85);
  ctx.stroke();
}

export function bowOnBack(ctx, B, b) {
  const w = b.sh;
  const pts = [B(-w * 0.66, -52, -30), B(-w * 1.08, 4, -30), B(-w * 1.1, 74, -30), B(-w * 0.7, 150, -30)];
  // arrows behind the other shoulder
  for (let i = 0; i < 4; i++) {
    const x = w * (0.62 + i * 0.1);
    const [ax, ay] = B(x + 9, 26 - i * 5 + (i % 2) * 7, -30);
    const e = B(x - 14, 130, -30);
    ink(ctx, [[ax, ay], e], 2.4, [120, 90, 58], { press: PRESS.even, smooth: false });
    for (const s of [-1, 1]) {
      outline(ctx, [[ax, ay - 2], [ax + s * 6 + 1, ay + 7]], [[ax + s * 6 - 1, ay + 24], [ax - 2.4, ay + 22]]);
      flat(ctx, i % 2 ? [232, 226, 214] : [176, 66, 52]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = css(INKY, 0.7);
      ctx.stroke();
    }
  }
  strip(ctx, pts, 8, [128, 86, 54], { light: 0.3, lw: 1.7 });
  strip(ctx, [pts[0], [pts[0][0] + 9, pts[0][1] - 9]], 5, [226, 214, 190], { lw: 1.4 });
  ink(ctx, [pts[0], pts[3]], 1.4, [92, 84, 76], { press: PRESS.even, smooth: false });
}

export function packOnBack(ctx, B0, b, col = [156, 122, 82]) {
  const C = cloth(col);
  const w = b.sh;
  const B = (x, y, z) => B0(x, y + 36, z); // (it rides below the neck: nothing of it at the mouth)
  outline(ctx, [B(-w * 0.72, 118, -40), B(-w * 0.8, 70, -44), B(-w * 0.5, 34, -46), B(0, 22, -46), B(w * 0.5, 34, -46), B(w * 0.8, 70, -44), B(w * 0.72, 118, -40)], [B(w * 0.72, 118, -40), B(-w * 0.72, 118, -40)]);
  flat(ctx, C.col);
  ctx.lineWidth = 2.1;
  ctx.strokeStyle = css(C.line);
  ctx.stroke();
  ink(ctx, [B(-w * 0.7, 84, -36), B(0, 58, -36), B(w * 0.7, 84, -36)], 6, C.dark, { press: PRESS.even });
  // a rolled mat on top of it
  strip(ctx, [B(-w * 0.68, 30, -40), B(w * 0.68, 26, -40)], 22, [186, 160, 112], { light: 0.24, lw: 1.8 });
  for (const s of [-1, 1]) strip(ctx, [B(s * w * 0.34, 16, -36), B(s * w * 0.35, 44, -36)], 5, [112, 78, 52]);
}

export function basketOnBack(ctx, B, b) {
  const w = b.sh;
  const col = [176, 138, 86];
  const C = cloth(col);
  // herbs standing in it
  for (let i = 0; i < 11; i++) {
    const x = -w * 0.86 + i * w * 0.135;
    const h = 24 + chance(i, 51) * 26;
    const [ax, ay] = B(x, 62, -40);
    const l = (chance(i, 52) - 0.5) * 22;
    ink(ctx, [[ax, ay], [ax + l * 0.4, ay - h * 0.6], [ax + l, ay - h]], 2, [92, 124, 74], { press: PRESS.down });
    for (let j = 0; j < 4; j++) {
      const k = 0.35 + j * 0.2;
      const s = j % 2 ? 1 : -1;
      const [lx, ly] = [ax + l * k * k, ay - h * k];
      ink(ctx, [[lx, ly], [lx + s * 6, ly - 4], [lx + s * 11, ly - 3]], 5, j % 3 ? [118, 152, 88] : [146, 176, 104], { press: PRESS.both });
    }
    if (i % 4 === 1) glow(ctx, ax + l, ay - h, 4, 4, [214, 96, 96], 1, 0.4);
  }
  outline(ctx, [B(-w * 0.94, 60, -40), B(-w * 0.2, 70, -34), B(w * 0.56, 60, -40)], [B(w * 0.56, 60, -40), B(w * 0.48, 140, -40)], [B(w * 0.48, 140, -40), B(-w * 0.86, 140, -40)]);
  flat(ctx, C.col);
  ctx.lineWidth = 2;
  ctx.strokeStyle = css(C.line);
  ctx.stroke();
  for (let i = 0; i < 9; i++) ink(ctx, [B(-w * 0.88 + i * w * 0.165, 64 + (i % 2) * 2, -36), B(-w * 0.82 + i * w * 0.155, 140, -36)], 1.4, C.line, { a: 0.5, press: PRESS.even, smooth: false });
  strip(ctx, [B(-w * 0.96, 60, -40), B(-w * 0.2, 71, -32), B(w * 0.58, 60, -40)], 6, C.lite, { lw: 1.5 });
}

/** A fox's tail, risen behind her: a great soft brush of hair, its tip red. */
export function tail(ctx, B, b, { col = [252, 249, 244], tip = [232, 128, 104], t = 0 } = {}) {
  const w = b.sh;
  const s = Math.sin(t * 0.7) * 6;
  const spine = through([B(-w * 0.2, 262, -40), B(-w * 1.0, 226, -40), B(-w * 1.36 + s * 0.2, 150, -40), B(-w * 1.16 + s * 0.6, 74, -40), B(-w * 1.12 + s, 14, -40), B(-w * 1.42 + s * 1.4, -36, -40)], 10);
  const m = spine.length;
  const fat = (k) => 35 * Math.sin(Math.PI * clamp(k * 0.94 + 0.04) ** 1.25) ** 0.7;
  const line = [122, 108, 118];
  const cool = blend(col, [176, 164, 190], 0.5);
  // every tuft: where it grows, which way it lies, how long
  const tufts = [];
  for (let j = 3; j < m; j++) {
    const k = j / (m - 1);
    const [p, q] = [spine[Math.max(0, j - 1)], spine[Math.min(m - 1, j + 1)]];
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    for (const e of [-1, 1]) for (let i = 0; i < 2; i++) {
      const r = fat(k) * (i ? 0.46 : 0.8);
      const o = a + e * (i ? 0.26 : 0.4 + 0.16 * chance(j, e + 5));
      const x = spine[j][0] + Math.cos(a + e * 1.57) * r;
      const y = spine[j][1] + Math.sin(a + e * 1.57) * r;
      const l = (i ? 26 : 24) * (0.8 + 0.4 * chance(j, e * 3 + i + 9));
      tufts.push({ k, e, i, w: i ? 19 : 15, pts: [[x - Math.cos(o) * 6, y - Math.sin(o) * 6], [x + Math.cos(o) * l * 0.5 + Math.cos(a + e * 1.57) * 2.4, y + Math.sin(o) * l * 0.5 + Math.sin(a + e * 1.57) * 2.4], [x + Math.cos(o - e * 0.3) * l, y + Math.sin(o - e * 0.3) * l]] });
    }
  }
  const press = (q) => (q < 0.3 ? 0.7 + q : Math.max(0, 1 - ((q - 0.3) / 0.7) ** 1.6));
  // its outline is only about the whole of it: all the lines first, then the hair, the outer tufts before the inner
  ink(ctx, spine, 2 * 35 + 5, line, { press: (k) => fat(k) / 35, smooth: false });
  for (const u of tufts) ink(ctx, u.pts, u.w + 4, line, { press, n: 4 });
  const hue = (u, c) => (u.k > 0.8 ? blend(c, tip, clamp((u.k - 0.8) * 6)) : c);
  for (const u of tufts) if (!u.i) ink(ctx, u.pts, u.w, hue(u, u.e < 0 ? blend(col, cool, 0.62) : col), { press, n: 4 });
  ink(ctx, spine, 70, blend(col, cool, 0.3), { press: (k) => fat(k) / 35, smooth: false });
  ink(ctx, spine.map(([x, y]) => [x + 7, y - 2]), 54, col, { press: (k) => fat(k) / 35, smooth: false });
  for (const u of tufts) if (u.i) ink(ctx, u.pts, u.w, hue(u, u.e < 0 ? blend(col, cool, 0.4) : col), { press, n: 4 });
  ink(ctx, spine.slice(Math.round(m * 0.78)), 52, tip, { a: 0.9, smooth: false, press: (k) => Math.min(1, 0.3 + k * 1.6) * (1 - k ** 3) });
  for (let j = 6; j < m - 6; j += 3) {
    const d = (chance(j, 3) - 0.5) * 50 * Math.min(1, fat(j / m) / 30);
    const [p, q, r] = [spine[j], spine[j + 3], spine[Math.min(m - 1, j + 6)]];
    ink(ctx, [p, q, r].map(([x, y], i) => [x + d * (1 - i * 0.14), y]), 1.5, j % 2 ? line : cool, { a: j % 2 ? 0.4 : 0.9 });
  }
}

/** A folding fan, open. */
export function fan(ctx, [x, y], { a = -0.35, r = 74, col = [250, 246, 236], edge = [120, 84, 56], art = [96, 112, 128] } = {}) {
  const from = a - 1.05;
  const to = a + 1.05;
  const at = (q, k) => [x + Math.sin(q) * k, y - Math.cos(q) * k];
  ctx.beginPath();
  ctx.arc(x, y, r, from - Math.PI / 2, to - Math.PI / 2);
  ctx.arc(x, y, r * 0.42, to - Math.PI / 2, from - Math.PI / 2, true);
  ctx.closePath();
  flat(ctx, col);
  ctx.save();
  ctx.clip();
  // hills in light ink, a red seal
  for (const [q0, h, c] of [[-0.6, 0.72, 0.24], [0.1, 0.82, 0.32], [0.62, 0.7, 0.4]]) glow(ctx, ...at(a + q0, r * h), r * 0.3, r * 0.17, art, c);
  ink(ctx, [at(from + 0.2, r * 0.66), at(a - 0.4, r * 0.86), at(a - 0.1, r * 0.7), at(a + 0.25, r * 0.92), at(to - 0.2, r * 0.7)], 2.6, art, { a: 0.6 });
  ctx.fillStyle = css([196, 58, 46]);
  const [sx, sy] = at(to - 0.28, r * 0.58);
  ctx.fillRect(sx - 3, sy - 3, 6.4, 7);
  ctx.restore();
  for (let i = 0; i <= 12; i++) {
    const q = lerp(from, to, i / 12);
    ink(ctx, [at(q, i % 12 ? r * 0.42 : 3), at(q, r)], i % 12 ? 0.9 : 4.4, i % 12 ? blend(edge, col, 0.35) : edge, { press: PRESS.even, smooth: false, a: i % 12 ? 0.7 : 1 });
    if (i % 12) ink(ctx, [at(q, 2), at(q, r * 0.44)], 2.2, edge, { press: PRESS.even, smooth: false });
  }
  ctx.beginPath();
  ctx.arc(x, y, r, from - Math.PI / 2, to - Math.PI / 2);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = css(blend(edge, INKY, 0.5));
  ctx.stroke();
}

/** A 道士's whisk: the handle in the hand, its long white hair over the arm. */
export function whisk(ctx, [x, y], { s = 1, t = 0 } = {}) {
  const sw = Math.sin(t * 0.9) * 2;
  const head = [x - s * 12, y - 44];
  ink(ctx, [[x + s * 6, y + 26], head], 6, INKY, { press: PRESS.even, smooth: false });
  ink(ctx, [[x + s * 6, y + 26], head], 4, [112, 74, 50], { press: PRESS.even, smooth: false });
  for (let i = 0; i < 15; i++) {
    const k = i / 14 - 0.5;
    const pts = [head, [head[0] - s * (16 + k * 8), head[1] - 12 + k * 12], [head[0] - s * (40 + k * 6), head[1] + 8 + k * 26], [head[0] - s * (54 - k * 10) + sw * 0.5, head[1] + 56 + k * 16], [head[0] - s * (58 - k * 26) + sw, head[1] + 118 + chance(i, 61) * 18]];
    ink(ctx, pts, 6.6, [142, 146, 158], { press: PRESS.down, a: 0.9 });
    ink(ctx, pts, 4.6, i % 3 ? [250, 250, 248] : [226, 228, 236], { press: PRESS.down });
  }
  strip(ctx, [[head[0] + s * 3, head[1] + 6], [head[0] - s * 3, head[1] - 4]], 10, [196, 164, 92], { lw: 1.4 });
}

/** A paper lamp on a short pole. */
export function lamp(ctx, [x, y], { t = 0 } = {}) {
  const sw = Math.sin(t * 1.1) * 2.6;
  const flick = 0.86 + 0.08 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 11.9);
  strip(ctx, [[x - 20, y + 34], [x + 4, y - 10], [x + 34, y - 56]], 5, [122, 88, 58], { lw: 1.6 });
  const [lx, ly] = [x + 36 + sw, y - 10];
  ink(ctx, [[x + 34, y - 56], [lx, ly - 25]], 1.5, INKY, { press: PRESS.even, smooth: false });
  glow(ctx, lx, ly, 86 * flick, 86 * flick, [255, 196, 104], 0.5);
  ctx.beginPath();
  ctx.ellipse(lx, ly, 19, 24, 0, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(lx, ly + 5, 2, lx, ly, 25);
  g.addColorStop(0, css([255, 250, 222]));
  g.addColorStop(0.55, css([255, 218, 138]));
  g.addColorStop(1, css([232, 154, 78]));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = css([112, 60, 36], 0.95);
  ctx.stroke();
  for (const k of [-0.62, 0, 0.62]) {
    ctx.beginPath();
    ctx.ellipse(lx, ly, Math.abs(19 * k) + 0.6, 24, 0, k > 0 ? -Math.PI / 2 : Math.PI / 2, k > 0 ? Math.PI / 2 : Math.PI * 1.5);
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = css([168, 92, 48], 0.6);
    ctx.stroke();
  }
  for (const d of [-24, 24]) strip(ctx, [[lx - 9, ly + d], [lx + 9, ly + d]], 4.4, [92, 58, 40], { lw: 1.2 });
}

/** The head of a staff: gnarled wood, or a bamboo pole. */
export function staff(ctx, [x, y], { bamboo = false, col = bamboo ? [150, 158, 92] : [118, 84, 56], top = 74, gnarl = !bamboo } = {}) {
  const pts = [[x + 5, y + 160], [x + 2, y + 60], [x, y], [x - 3, y - top * 0.6], [x - 1, y - top]];
  strip(ctx, pts, 8.4, col, { light: 0.28, lw: 1.8 });
  if (bamboo) for (const d of [-66, -40, -14, 26, 52]) {
    ink(ctx, [[x - 6, y + d], [x - 1, y + d + 1.4], [x + 5, y + d]], 2.2, blend(col, INKY, 0.66), { press: PRESS.even });
    ink(ctx, [[x - 4, y + d - 2.4], [x + 3, y + d - 2.4]], 1.3, blend(col, [255, 255, 230], 0.5), { a: 0.8, smooth: false });
  }
  if (gnarl) {
    const h = [[x - 1, y - top + 6], [x - 13, y - top - 8], [x - 9, y - top - 24], [x + 8, y - top - 25], [x + 13, y - top - 11], [x + 5, y - top - 4]];
    ink(ctx, h, 13.4, blend(col, INKY, 0.76), { press: PRESS.even });
    ink(ctx, h, 9.6, col, { press: PRESS.even });
    ink(ctx, h.map(([a, b2]) => [a + 1, b2 - 2]), 2.2, blend(col, [255, 240, 210], 0.5), { a: 0.6 });
    for (const [a, d] of [[-0.3, 0.4], [-0.55, -0.4]]) ink(ctx, [[x - 4, y + top * a], [x + 1, y + top * a + 3], [x + 3, y + top * a + 8 * d]], 1.2, blend(col, INKY, 0.7), { a: 0.7 });
  }
}

/** A hand held up before the breast, the fingers half closed, a thin green snake about its wrist with its head raised. */
export function snakeHand(ctx, B, b, skin, col, trim, t = 0) {
  const C = cloth(col);
  const line = blend(INKY, shade(skin, 0.42), 0.4);
  const w = b.sh;
  const el = B(w * 1.0, 262, 16);
  const hand = B(w * 0.5, 158, 44);
  const [dx, dy] = [el[0] - hand[0], el[1] - hand[1]];
  const d = Math.hypot(dx, dy);
  const u = [dx / d, dy / d];
  const n = [-u[1], u[0]];
  const at = (k, m) => [hand[0] + u[0] * k + n[0] * m, hand[1] + u[1] * k + n[1] * m];
  // the sleeve, slid down to the elbow
  outline(ctx, [at(58, -17), at(74, -20), at(120, -30)], [at(120, -30), at(130, 40)], [at(130, 40), at(86, 34), at(58, 18)], [at(58, 18), at(53, 0), at(58, -17)]);
  flat(ctx, blend(C.col, C.lite, 0.14));
  ctx.lineWidth = 2;
  ctx.strokeStyle = css(C.line, 0.95);
  ctx.stroke();
  strip(ctx, [at(59, -17), at(54.6, 0), at(59, 18)], 8, trim, { light: 0.24 });
  // the forearm and the back of the hand
  outline(ctx, [at(56, -9.4), at(30, -8), at(16, -7.6), at(6, -10), at(-8, -10)], [at(-8, -10), at(-12, 0), at(-8, 9)], [at(-8, 9), at(6, 10), at(16, 7.4), at(30, 8.4), at(56, 10.4)]);
  flat(ctx, skin);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = css(line, 0.95);
  ctx.stroke();
  // fingers, loosely bent
  for (const [m, l, k] of [[-7.4, 17, 0.5], [-2.4, 21, 0.2], [2.8, 20, -0.1], [7.4, 15, -0.4]]) {
    const pts = [at(-6, m), at(-6 - l * 0.6, m - 1.4 + k), at(-6 - l * 0.92, m + 3.6)];
    ink(ctx, pts, 7.4, line, { press: (q) => 1 - q * 0.26 });
    ink(ctx, pts, 5.2, skin, { press: (q) => 1 - q * 0.26 });
  }
  const th = [at(4, -9), at(-7, -15), at(-15, -13)];
  ink(ctx, th, 7.6, line, { press: (q) => 1 - q * 0.3 });
  ink(ctx, th, 5.4, blend(skin, [255, 255, 255], 0.1), { press: (q) => 1 - q * 0.3 });
  // the snake: three turns of it, and its head
  const green = [92, 158, 88];
  const dark = [28, 58, 40];
  const s = Math.sin(t * 1.1) * 2.4;
  for (const k of [44, 34, 24]) {
    const pts = [at(k + 4, -11), at(k + 0.5, -4), at(k - 1.6, 4), at(k - 2.4, 11)];
    ink(ctx, pts, 8, dark, { press: PRESS.even });
    ink(ctx, pts, 5.6, green, { press: PRESS.even });
    ink(ctx, pts.map(([x, y]) => [x + 0.6, y + 1.4]), 1.5, [214, 226, 150], { press: PRESS.even, a: 0.85 });
  }
  const neck = [at(18, -10), at(12, -20), [at(4, -27)[0] + s * 0.4, at(4, -27)[1]], [at(-10, -27)[0] + s, at(-10, -27)[1]]];
  ink(ctx, neck, 7.6, dark, { press: PRESS.even });
  ink(ctx, neck, 5.4, green, { press: PRESS.even });
  const [hx, hy] = neck.at(-1);
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.35 + s * 0.03);
  ctx.scale(0.72, 0.72);
  ctx.beginPath();
  trace(ctx, [[5, 6], [8, -3], [2, -10], [-9, -10], [-16, -4], [-12, 3], [-3, 6]], true);
  flat(ctx, blend(green, [255, 255, 200], 0.16));
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = css(dark);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-6, -5, 2.2, 0, Math.PI * 2);
  flat(ctx, [240, 196, 66]);
  ctx.beginPath();
  ctx.ellipse(-6, -5, 0.8, 1.9, 0, 0, Math.PI * 2);
  flat(ctx, INKY);
  ink(ctx, [[-14, 0], [-8, 1.4], [-2, 0.6]], 1, dark, { a: 0.8 });
  if (Math.sin(t * 2.3) > 0.6) for (const q of [-2, 2]) ink(ctx, [[-16, -2], [-21, -1.6], [-25, -1.6 + q]], 1.2, [196, 52, 58], { press: PRESS.even });
  ctx.restore();
}

/** Silver about the neck, as they wear it in 南嶺. */
export function silverCollar(ctx, B, b, t = 0) {
  const c = [226, 230, 236];
  const line = [96, 100, 116];
  const n = b.neck;
  for (const [y, w, d] of [[118, n + 16, 0], [134, n + 23, 6]]) {
    const pts = [B(-w, y - 26, 4), B(-w * 0.72, y - 4, 18), B(0, y + 6 + d, 27), B(w * 0.72, y - 4, 18), B(w, y - 26, 4)];
    ink(ctx, pts, 8.4, line, { press: (k) => 0.5 + 0.5 * Math.sin(k * Math.PI) });
    ink(ctx, pts, 6, c, { press: (k) => 0.5 + 0.5 * Math.sin(k * Math.PI) });
    ink(ctx, pts.map(([x, v]) => [x + 0.8, v - 1]), 1.4, [255, 255, 255], { a: 0.95 });
  }
  for (let i = -3; i <= 3; i++) {
    const [x, y] = B(i * 8.4, 147 - i * i * 1.7, 27);
    const s = Math.sin(t * 1.9 + i) * 0.8;
    ink(ctx, [[x, y], [x + s * 0.5, y + 5]], 0.9, line, { press: PRESS.even, smooth: false });
    ctx.beginPath();
    ctx.ellipse(x + s, y + 9, 2.6, 4.2, 0, 0, Math.PI * 2);
    flat(ctx, c);
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = css(line);
    ctx.stroke();
  }
}

/** A sleeve with no arm in it, folded up and pinned (the wearer's left: the right of the picture). */
export function emptySleeve(ctx, B, b, col) {
  const C = cloth(col);
  const w = b.sh;
  const f = b.fall;
  outline(ctx, [B(w * 0.8, 112 + f, -2), B(w * 1.0, 126 + f, 0), B(w * 1.08, 152 + f, 4), B(w * 1.06, 206, 6)], [B(w * 1.06, 206, 6), B(w * 0.98, 216, 8), B(w * 0.84, 212, 10)], [B(w * 0.84, 212, 10), B(w * 0.76, 176, 10), B(w * 0.74, 140, 8), B(w * 0.8, 112 + f, -2)]);
  flat(ctx, blend(C.col, C.dark, 0.16));
  ctx.lineWidth = 2;
  ctx.strokeStyle = css(C.line, 0.95);
  ctx.stroke();
  for (const [a, m, e] of [[[0.98, 140], [0.94, 170], [0.99, 204]], [[0.88, 146], [0.86, 176], [0.9, 208]], [[1.04, 158], [1.0, 180], [0.92, 196]]]) ink(ctx, [a, m, e].map(([x, y]) => B(w * x, y, 8)), 1.5, C.line, { a: 0.7, press: PRESS.down });
  ink(ctx, [B(w * 0.83, 204, 10), B(w * 0.95, 200, 10), B(w * 1.06, 198, 8)], 5, blend(C.dark, INKY, 0.3), { press: PRESS.even });
  // the pin
  ink(ctx, [B(w * 0.9, 196, 12), B(w * 0.99, 206, 12)], 2.4, [196, 170, 110], { press: PRESS.even, smooth: false });
}

export { garment, strip };
