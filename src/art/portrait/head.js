// (3.0.4) The head of a portrait: a face worked out as if it were round — every point of it has a depth — so that it can
// turn, nod and lean and each line still falls where it should. Units: from chin to hairline is about a hundred; (0, 0) is
// between the eyes, y grows downward, z toward whoever looks.

import { INKY, PRESS, blend, chance, clamp, css, glow, ink, lerp, outline, shade, through, trace } from './brush.js';

/** How far forward the face stands at a point of it. */
export const depth = (x, y) => 40 * Math.sqrt(Math.max(0.03, 1 - (x / 54) ** 2 - ((y - 2) / 92) ** 2));

/** The neck's joint: the head leans about it. */
const JOINT = 66;

/** Where a point of the head (x, y, z) falls on the paper. yaw > 0: turned to the right of the picture; nod > 0: looking down; tilt: leaning (> 0: its top to the right). */
export function headPose({ yaw = 0, nod = 0, tilt = 0, x = 0, y = 0 } = {}) {
  const [sa, ca] = [Math.sin(yaw), Math.cos(yaw)];
  const [sb, cb] = [Math.sin(nod), Math.cos(nod)];
  const [sc, cc] = [Math.sin(tilt), Math.cos(tilt)];
  const P = (px, py, pz = 0) => {
    const x1 = px * ca + pz * sa;
    const y1 = py * cb + (pz * ca - px * sa) * sb - JOINT;
    return [x + x1 * cc - y1 * sc, y + JOINT + x1 * sc + y1 * cc];
  };
  /** A point on the face's own skin (up: that much in front of it). */
  P.face = (px, py, up = 0) => P(px, py, depth(px, py) + up);
  P.yaw = yaw;
  return P;
}

/** A bump from 0 to 0 over t 0 … 1, at its highest (1) at peak. */
const bump = (t, peak, k = 0.8) => Math.sin(Math.PI * clamp(t) ** (Math.log(0.5) / Math.log(peak))) ** k;

/**
 * A face. What can be told apart in it — everyone has their own (portrait/faces.js):
 * cheek, jaw, chin (half how wide it is there), long (how far down the chin is);
 * gap (from the middle to the eye), ew, eh, el (an eye's half width, how far the lids rise and sink), tilt (its outer corner
 * raised), eyeY, iris (its size), irisCol, heavy (the lid hangs: 0 … 1), lash, single (no crease over the eye);
 * brow: [how thick, how high over the eye, arch, slant (> 0: the inner end down: stern)], nose (how strong), lips, lipCol, wide (the mouth);
 * age (0 … 1: lines), blush, skin, mole, scar.
 */
export const FACE = {
  man: { cheek: 43, jaw: 32.5, chin: 13, long: 58.5, gap: 10.6, ew: 9.8, eh: 6.2, el: 3.1, tilt: 2, eyeY: 7, iris: 5.9, irisCol: [74, 54, 44], heavy: 0, lash: 0.25, brow: [4.1, 13.5, 2.4, 1.6], nose: 1, lips: 0.2, wide: 9.6, age: 0, blush: 0.1 },
  woman: { cheek: 42, jaw: 28.5, chin: 10, long: 54.5, gap: 10, ew: 11.2, eh: 7.9, el: 3.7, tilt: 3, eyeY: 8, iris: 7, irisCol: [82, 56, 48], heavy: 0, lash: 1, brow: [2.3, 16, 3.2, 0], nose: 0.45, lips: 1, wide: 7, age: 0, blush: 0.3 },
  oldMan: { cheek: 41.5, jaw: 32, chin: 14, long: 59.5, gap: 11, ew: 8.8, eh: 4.6, el: 2.6, tilt: 0.2, eyeY: 7.5, iris: 5, irisCol: [80, 64, 54], heavy: 0.5, lash: 0, brow: [4.6, 12.5, 2.6, -0.8], nose: 1.1, lips: 0.15, wide: 9, age: 0.85, blush: 0.12 },
  oldWoman: { cheek: 41, jaw: 30, chin: 11.5, long: 55.5, gap: 10.4, ew: 9.4, eh: 5.4, el: 3, tilt: 0.6, eyeY: 8, iris: 5.4, irisCol: [78, 60, 52], heavy: 0.35, lash: 0.4, brow: [2.2, 14, 2.8, -0.6], nose: 0.6, lips: 0.6, wide: 7.6, age: 0.7, blush: 0.2 },
  child: { cheek: 44, jaw: 35, chin: 13, long: 50, gap: 11, ew: 10.4, eh: 9, el: 4.4, tilt: 0.8, eyeY: 13, iris: 7.6, irisCol: [70, 50, 44], heavy: 0, lash: 0.5, brow: [2.6, 16, 2.4, -0.4], nose: 0.25, lips: 0.4, wide: 6.6, age: 0, blush: 0.42 },
};

/** The line round the face: down the right of it from the temple, the chin, up the left. */
function contour(P, F) {
  const side = (s) => {
    // (the side turned away: the brow, the hollow of the eye, the cheek under it)
    const far = clamp(s * P.yaw * 3.2);
    const w = (v, y, z, d = 0) => P(s * (v + d * far), y, z);
    return [
      w(F.cheek * 0.98, -30, 0), w(F.cheek * 1.02, -10, 3, 0.8), w(F.cheek, 5, 6, -1.6), w(F.cheek * 0.985, 17, 9, 0.8),
      w(lerp(F.cheek, F.jaw, 0.52), 32, 12, 0.6), w(F.jaw, F.long * 0.69, 15), w(F.jaw * 0.72, F.long * 0.835, 20), w(F.chin, F.long * 0.955, 28),
    ];
  };
  return [side(1), [...side(-1)].reverse()];
}

/** The whole face as one shape. */
function facePath(ctx, P, F) {
  const [r, l] = contour(P, F);
  const chin = P(0, F.long, 31);
  ctx.beginPath();
  trace(ctx, [...r, chin, ...l]);
  const top = [P(-34, -56, 0), P(0, -66, 0), P(34, -56, 0)];
  trace(ctx, [l.at(-1), ...top, r[0]], false, true);
  ctx.closePath();
}

const eyeAt = (F, s) => {
  const w = F.ew * 2;
  const x = (t) => s * (F.gap + w * t);
  const mid = (t) => F.eyeY + lerp(0.9, -F.tilt, t);
  return { w, x, mid };
};

/** One eye. s: 1, the one on the right of the picture. open: 0 … 1; look: [across, down] where it looks; smile: the lower lid pushed up. */
function eye(ctx, P, F, s, { open = 1, look = [0, 0], smile = 0 }) {
  const E = eyeAt(F, s);
  const T = Array.from({ length: 11 }, (_, i) => i / 10);
  const el = F.el * (1 - smile * 0.75);
  const lo = (t) => E.mid(t) + el * bump(t, 0.6, 0.9);
  const full = (t) => E.mid(t) - F.eh * bump(t, 0.4 + F.heavy * 0.12, 0.72) * (1 - F.heavy * 0.3 * t);
  const shut = (t) => E.mid(t) + (F.el * 0.75 - smile * F.eh * 0.7) * bump(t, 0.5, 0.9);
  const hi = (t) => lerp(shut(t), full(t), open);
  const at = (f, t, up = 0) => P.face(E.x(t), f(t), up);
  const upper = T.map((t) => at(hi, t));
  const lower = T.map((t) => at(lo, t));
  const dark = blend(INKY, [70, 46, 44], 0.18);
  if (open > 0.12) {
    ctx.save();
    outline(ctx, upper, [...lower].reverse());
    ctx.fillStyle = css([250, 247, 242]);
    ctx.fill();
    ctx.clip();
    // the iris: dark above, where the lid shades it, lighter below; the pupil; the light in it
    const r = F.iris;
    const cx = E.x(0.5) + look[0] * F.ew * 0.42;
    const cy = lerp(full(0.5), lo(0.5), 0.5) + look[1] * F.eh * 0.45 - 0.2;
    const [x, y] = P.face(cx, cy);
    const flat = Math.cos(P.yaw + (cx / 54) * 0.55);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(clamp(flat, 0.6, 1), 1);
    const g = ctx.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, css(shade(F.irisCol, 0.36)));
    g.addColorStop(0.5, css(shade(F.irisCol, 0.86)));
    g.addColorStop(1, css(shade(F.irisCol, 1.34)));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 1.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = css(shade(F.irisCol, 0.3), 0.9);
    ctx.stroke();
    ctx.fillStyle = css(F.cloudy ? blend([24, 18, 22], F.irisCol, 0.55) : [24, 18, 22]);
    ctx.beginPath();
    ctx.ellipse(0, -0.2, r * 0.46, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    // (light gathered low in it, on the side away from where it comes in)
    glow(ctx, -r * 0.28, r * 0.52, r * 0.62, r * 0.4, blend(F.irisCol, [255, 226, 186], 0.62), 0.6);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.beginPath();
    ctx.ellipse(r * 0.36, -r * 0.4, r * 0.3, r * 0.34, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(-r * 0.42, r * 0.36, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // the lid's own shadow over all of it
    outline(ctx, upper, T.map((t) => at((q) => hi(q) + F.eh * 0.3 * bump(q, 0.5, 0.6), t)).reverse());
    ctx.fillStyle = css([62, 48, 66], 0.34);
    ctx.fill();
    ctx.restore();
  }
  // the lower lid: only its outer part is drawn
  ink(ctx, T.slice(4).map((t) => at(lo, t)), 0.95, blend(INKY, [120, 70, 60], 0.35), { a: 0.72, press: PRESS.end });
  // the upper lid: the strongest line of a face
  const wing = F.lash * (open > 0.4 ? 1 : 0.6);
  const line = [...T.map((t) => at(hi, t))];
  if (wing > 0) line.push(P.face(E.x(1) + s * (1.6 + 2.2 * wing), E.mid(1) - (open > 0.3 ? 0.8 + 1.7 * wing : -0.6)));
  ink(ctx, line, 2 + F.lash * 1.3, dark, { press: (t) => clamp(0.3 + t * 1.15) * (t > 0.86 ? (1 - t) / 0.14 : 1) });
  if (F.lash > 0.5) {
    // lashes at the outer end
    for (const [t, l, a] of [[0.72, 2.6, 0.75], [0.86, 3.4, 0.9], [0.98, 3, 0.8]]) {
      const [x, y] = [E.x(t), hi(t)];
      const up = open > 0.3 ? -1 : 0.6;
      ink(ctx, [P.face(x, y), P.face(x + s * l * 0.62, y + up * l * 0.52), P.face(x + s * l, y + up * l * 0.9)], 1.15 * a, dark, { press: PRESS.down });
    }
  }
  // the crease above it
  if (!F.single && open > 0.5) {
    const up = 2.7 + F.heavy * -1.1;
    ink(ctx, T.slice(1, 10).map((t) => at((q) => hi(q) - up - 0.7 * bump(q, 0.6), t)), 0.85, blend(INKY, [150, 92, 78], 0.5), { a: 0.62 });
  }
  if (F.age > 0.3) {
    const a = clamp(F.age) * 0.5;
    const c = blend(INKY, [150, 92, 78], 0.55);
    ink(ctx, [0.12, 0.4, 0.75].map((t) => at((q) => lo(q) + 4.2 + 1.2 * bump(q, 0.5), t)), 0.9, c, { a });
    for (const [dy, l] of [[-2, 5.4], [0.8, 6], [3.4, 5]]) ink(ctx, [P.face(E.x(1.12), E.mid(1) + dy * 0.6), P.face(E.x(1.12) + s * l, E.mid(1) + dy * 1.7)], 0.7, c, { a: a * 0.9, press: PRESS.down });
  }
}

/** An eyebrow. lift: raised; knit: drawn together and down at the inner end. */
function brow(ctx, P, F, s, col, { lift = 0, knit = 0, cock = 0 }) {
  const [thick, high, arch, slant] = F.brow;
  // (cock: the one on the right of the picture raised alone)
  const y = F.eyeY - high - (lift + (s > 0 ? cock * 1.5 : 0)) * 2.6;
  const inner = F.gap - 1.6 - knit * 1.8;
  const w = F.ew * 2 + 5.4;
  const st = slant + knit * 3.4;
  const pts = [[0, st], [0.3, st * 0.35 - arch * 0.55], [0.62, -arch], [0.86, -arch * 0.45], [1, arch * 0.55 + 0.6]].map(([t, d]) => P.face(s * (inner + w * t), y + d, 1.6));
  ink(ctx, pts, thick, col, { a: 0.9, press: (t) => (t < 0.1 ? 0.5 + t * 4.2 : t < 0.55 ? 0.92 + 0.08 * Math.sin(t * 6) : 0.96 * (1 - ((t - 0.55) / 0.45) ** 1.5)) });
  if (F.browLong) {
    // an old man's brows, hanging down at the ends
    const [x, h] = [inner + w * 0.8, y - arch * 0.5];
    for (const [d, l] of [[0, 1], [3.4, 0.82], [-3, 0.7]]) ink(ctx, [P.face(s * (x + d), h, 2), P.face(s * (x + 6 + d), h + F.browLong * 0.3 * l, 4), P.face(s * (x + 7 + d), h + F.browLong * l, 4)], thick * 0.85, col, { press: PRESS.down });
  }
  // (a few hairs of it, so it is not one flat stroke)
  if (thick > 2.6) {
    const q = through(pts, 5);
    for (let i = 1; i < 9; i++) {
      const [x, h] = q[i * 2];
      ink(ctx, [[x, h + thick * 0.3], [x + s * 2.4, h - thick * (0.42 + chance(i, 3) * 0.2)]], 0.6, col, { a: 0.55, press: PRESS.down });
    }
  }
}

function nose(ctx, P, F, line) {
  const k = F.nose;
  const way = P.yaw >= 0 ? 1 : -1;
  const y = F.long * 0.475;
  // the shade beneath it, and the line of its tip on the side it points to
  outline(ctx, [P.face(-4.6, y + 0.4, 4), P.face(0, y + 3.4, 7), P.face(4.8, y + 0.4, 4)], [P.face(4.8, y + 0.4, 4), P.face(0, y + 0.9, 9), P.face(-4.6, y + 0.4, 4)]);
  ctx.fillStyle = css(line, 0.3);
  ctx.fill();
  ink(ctx, [P.face(way * 2.6, y - 6.5, 9), P.face(way * 3.6, y - 1.8, 11), P.face(way * 1.2, y + 1.4, 9), P.face(-way * 1.6, y + 1.3, 8)], 1.05 + k * 0.25, line, { a: 0.82 });
  if (k > 0.6) {
    // a man's nose: its side, and the bridge up to the brow
    ink(ctx, [P.face(-way * 5.6, y - 3.4, 3), P.face(-way * 6.6, y - 0.4, 2), P.face(-way * 4.6, y + 1.4, 4)], 0.95, line, { a: 0.55 });
    ink(ctx, [P.face(way * 3.4, F.eyeY - 7, 3), P.face(way * 2.2, F.eyeY + 3, 6), P.face(way * 2.6, y - 8, 9)], 0.9, line, { a: 0.2 + 0.2 * (k - 0.6) });
  }
  // the light down its bridge
  ink(ctx, [P.face(way * 0.6, F.eyeY + 2, 7), P.face(way * 1.4, y - 3, 11)], 2.2, [255, 250, 240], { a: 0.42 });
}

function mouth(ctx, P, F, line, { mouth: open = 0, smile = 0, purse = 0 }) {
  const y = F.long * 0.675;
  const laugh = smile * Math.max(0, open - 0.12);
  const m = F.wide * (1 + smile * 0.14 + laugh * 0.62 - purse * 0.24);
  const up = smile * 2.3 + laugh * 2.2 - purse * 1.2;
  const T = Array.from({ length: 9 }, (_, i) => i / 8);
  const top = (t) => y + 0.55 * Math.cos((t - 0.5) * Math.PI * 4) * -0.5 - up * (2 * t - 1) ** 2 + up * 0.3;
  const drop = open * 5.4 + laugh * 6;
  const low = (t) => top(t) + drop * Math.sin(Math.PI * t) ** 0.8;
  const at = (f, t) => P.face(m * (2 * t - 1), f(t), 2.4);
  const lip = F.lipCol || (F.lips > 0.5 ? [204, 92, 88] : blend(line, [190, 110, 96], 0.6));
  if (F.lips > 0) {
    // the lips
    const a = 0.3 + F.lips * 0.5;
    outline(ctx, T.map((t) => at(top, t)), [P.face(m * 0.5, y - 2.1 - up * 0.3, 2.6), P.face(m * 0.17, y - 2.9, 3), P.face(0, y - 2.1, 3), P.face(-m * 0.17, y - 2.9, 3), P.face(-m * 0.5, y - 2.1 - up * 0.3, 2.6)]);
    ctx.fillStyle = css(shade(lip, 0.9), a);
    ctx.fill();
    outline(ctx, T.slice(1, 8).map((t) => at(low, t)), [P.face(m * 0.5, y + 3 + drop, 2.6), P.face(0, y + 4.7 + drop, 3), P.face(-m * 0.5, y + 3 + drop, 2.6)]);
    ctx.fillStyle = css(lip, a * 0.9);
    ctx.fill();
    if (F.lips > 0.5) glow(ctx, ...P.face(m * 0.14, y + 2.8 + drop, 3), 2.6, 1, [255, 236, 228], 0.75);
  }
  if (open > 0.04) {
    outline(ctx, T.map((t) => at(top, t)), T.map((t) => at(low, t)).reverse());
    ctx.fillStyle = css([104, 40, 42]);
    ctx.fill();
    if (open > 0.3) {
      outline(ctx, T.slice(1, 8).map((t) => at(top, t)), T.slice(1, 8).map((t) => at((q) => top(q) + 1.7, t)).reverse());
      ctx.fillStyle = css([246, 240, 234], 0.95);
      ctx.fill();
      // teeth that are not there any more
      for (const [a, b] of F.gapTeeth || []) {
        outline(ctx, [at(top, a), at(top, b)], [at((q) => top(q) + 2, b), at((q) => top(q) + 2, a)]);
        ctx.fillStyle = css([88, 34, 38]);
        ctx.fill();
      }
    }
  }
  ink(ctx, T.map((t) => at(top, t)), 1.5, blend(line, [120, 40, 40], 0.3), { press: (t) => 0.5 + 0.5 * Math.abs(Math.cos(t * Math.PI)) * (t < 0.06 || t > 0.94 ? 0.7 : 1), a: 0.95 });
  // the hollow under the lower lip
  ink(ctx, [P.face(-m * 0.42, y + 6.6 + drop, 1), P.face(0, y + 7.6 + drop, 1), P.face(m * 0.42, y + 6.6 + drop, 1)], 1.2, line, { a: 0.3 });
}

function ear(ctx, P, F, s, skin, line) {
  const w = (x, y, z) => P(s * x, y, z);
  const c = F.cheek;
  const l = F.lobes || 0;
  const pts = [w(c - 3, -4, -4), w(c + 4, -10, -10), w(c + 9.5, -5, -14), w(c + 9, 8, -13), w(c + 6.4, 18 + l * 4, -10), w(c + 3.6, 25 + l * 9, -7), w(c - 3, 24 + l * 6, -3)];
  ctx.beginPath();
  trace(ctx, pts, true);
  ctx.fillStyle = css(shade(skin, 0.95));
  ctx.fill();
  ink(ctx, pts.slice(1, 7), 1.6, line, { a: 0.92, press: PRESS.even });
  ink(ctx, [w(c + 3, -5, -9), w(c + 6.6, -1, -13), w(c + 5.8, 9, -12), w(c + 2.6, 14, -8)], 0.9, line, { a: 0.5 });
}

/**
 * The head without its hair. skin; hairCol (the brows'); mood: { open, look, smile, mouth, purse, lift, knit }. under(): what is
 * painted on the skin before the eyes are (the hair's shadow on the brow).
 */
export function paintFace(ctx, P, F, { skin, browCol, mood = {}, under = null, paint = null, ears = [1, 1] }) {
  const line = blend(INKY, shade(skin, 0.42), 0.42);
  const deep = blend(skin, [186, 112, 100], 0.4);
  if (ears[0]) ear(ctx, P, F, -1, skin, line);
  if (ears[1]) ear(ctx, P, F, 1, skin, line);
  ctx.save();
  facePath(ctx, P, F);
  ctx.fillStyle = css(skin);
  ctx.fill();
  ctx.clip();
  // the light comes from the right and above: the left of the face turns away from it, in two tones with a soft edge
  const s = F.cheek;
  const side = (d, a) => {
    outline(ctx, [P(-s - 8, -60, 0), P(-s - 8, 10, 4), P(-F.jaw - 8, F.long * 0.75, 12), P(-6, F.long + 8, 26)],
      [P(0 + d, F.long + 4, 30), P.face(-F.jaw * 0.55 + d, F.long * 0.82), P.face(-F.jaw * 0.92 + d, F.long * 0.5), P.face(-s * 0.84 + d, 14), P.face(-s * 0.9 + d, -8), P.face(-s * 0.8 + d, -34)]);
    ctx.fillStyle = css(deep, a);
    ctx.fill();
  };
  side(3, 0.2);
  side(0, 0.3);
  side(-5, 0.22);
  // where the eyes lie a little deep; warmth in the cheeks and at the tip of the nose
  for (const k of [-1, 1]) {
    const e = P.face(k * (F.gap + F.ew), F.eyeY - 3);
    glow(ctx, e[0], e[1], F.ew * 1.7, F.eh * 1.5 + 3, deep, 0.2 + F.age * 0.14);
    if (F.blush) {
      const c = P.face(k * (F.gap + F.ew * 1.55), F.eyeY + 16);
      glow(ctx, c[0], c[1], 12, 7.4, [232, 118, 104], F.blush * 0.85);
    }
  }
  if (F.blush) glow(ctx, ...P.face(0, F.long * 0.46, 8), 6, 4, [232, 118, 104], F.blush * 0.4);
  if (F.deepEyes) for (const k of [-1, 1]) {
    // eyes set deep under the brow, beside a high nose
    glow(ctx, ...P.face(k * (F.gap - 2.4), F.eyeY - 4.4, 1), 6.4, 9, blend(deep, [96, 58, 62], 0.5), 0.6 * F.deepEyes);
    glow(ctx, ...P.face(k * (F.gap + F.ew), F.eyeY - F.eh - 1.6, 1), F.ew * 1.2, 4.4, blend(deep, [96, 58, 62], 0.4), 0.46 * F.deepEyes);
  }
  if (F.hollow) for (const k of [-1, 1]) {
    // hollow cheeks
    outline(ctx, [P.face(k * 38, 20), P.face(k * 29, 30), P.face(k * 24, 45)], [P.face(k * 24, 45), P.face(k * 33, 38), P.face(k * 40, 24)]);
    ctx.fillStyle = css(deep, 0.3 * F.hollow);
    ctx.fill();
  }
  if (F.shadow) for (const k of [-1, 1]) {
    // colour about the eyes, drawn out at the corners
    const e = P.face(k * (F.gap + F.ew * 1.75), F.eyeY - 3);
    glow(ctx, e[0], e[1], F.ew * 1.05, F.eh * 1.05, F.shadow, 0.55);
    outline(ctx, [P.face(k * (F.gap + F.ew * 1.2), F.eyeY - F.eh), P.face(k * (F.gap + F.ew * 2.05), F.eyeY - F.eh * 0.7 - F.tilt), P.face(k * (F.gap + F.ew * 2.75), F.eyeY - F.tilt * 2.4)], [P.face(k * (F.gap + F.ew * 2.75), F.eyeY - F.tilt * 2.4), P.face(k * (F.gap + F.ew * 2), F.eyeY - F.tilt + 1)]);
    ctx.fillStyle = css(F.shadow, 0.5);
    ctx.fill();
  }
  paint?.();
  under?.();
  if (F.age > 0.15) {
    const a = clamp(F.age) * 0.62;
    for (const k of [-1, 1]) {
      ink(ctx, [P.face(k * 8, F.long * 0.44), P.face(k * 13.4, F.long * 0.56), P.face(k * 14.4, F.long * 0.68)], 1.1, line, { a: a * 0.75, press: PRESS.down });
      if (F.age > 0.6) ink(ctx, [P.face(k * 27, F.long * 0.6), P.face(k * 24, F.long * 0.76)], 0.9, line, { a: a * 0.5 });
    }
    if (F.age > 0.5) for (const [y, w] of [[-20, 15], [-26, 19]]) ink(ctx, [P.face(-w, y + 1), P.face(-w * 0.3, y - 0.8), P.face(w * 0.35, y), P.face(w, y + 0.8)], 0.8, line, { a: a * 0.55 });
  }
  ctx.restore();
  // the line round it
  const [r, l] = contour(P, F);
  ink(ctx, [...r.slice(1), P(0, F.long, 31), ...l.slice(0, -1)], 1.9, line, { press: (t) => 0.55 + 0.45 * Math.sin(t * Math.PI * 3) ** 2, a: 0.95 });
  // what is on it
  const m = { open: 1, look: [0, 0], smile: 0, mouth: 0, purse: 0, lift: 0, knit: 0, cock: 0, ...mood };
  nose(ctx, P, F, line);
  mouth(ctx, P, F, line, m);
  for (const k of [-1, 1]) eye(ctx, P, F, k, F.blind === k ? { ...m, open: 0 } : m);
  for (const k of [-1, 1]) brow(ctx, P, F, k, browCol, m);
  if (F.mole) {
    const [mx, my, mc = [60, 34, 34], mr = 1] = F.mole;
    ctx.fillStyle = css(mc);
    ctx.beginPath();
    ctx.arc(...P.face(mx, my), mr, 0, Math.PI * 2);
    ctx.fill();
  }
  // (an old scar is paler than the skin, with a thin line at its side; a fresh one is red)
  if (F.scar) for (const pts of F.scar) {
    ink(ctx, pts.map(([x, y]) => P.face(x, y, 0.5)), 2.8, F.scarNew ? [214, 120, 104] : blend(skin, [255, 246, 238], 0.72), { a: 0.95 });
    ink(ctx, pts.map(([x, y]) => P.face(x + 1.1, y + 0.4, 0.5)), 0.9, line, { a: 0.6 });
  }
}
