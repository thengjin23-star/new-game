// (3.1) People, painted properly: a face with eyes and brows, hair pinned up
// or let down, robes crossed left over right with folds that fall from the
// sash, wide sleeves that hang from the wrist, boots under the hem, and a back
// for those who walk away from you. Everything in world units with the feet
// at (0, 0); the picture is made facing right and turned over for the left.
// An arm goes wherever a hand is told to go, its sleeve after it: that is how
// a sword is raised, a broom pushed, a cup lifted.

import { INK } from './ink.js';
import { armOf, paintArm } from './arms.js';

const SKIN = [240, 214, 186];
const CLOTH_INK = [30, 26, 34];
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const css = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
const luma = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
const deep = (c, k = 0.36) => mix(c, [34, 30, 54], k);
const pale = (c, k = 0.3) => mix(c, [255, 247, 226], k);
const TAU = Math.PI * 2;

/** The colours a look is painted with, worked out once. */
const made = new WeakMap();
function coloursOf(look) {
  let P = made.get(look);
  if (P) return P;
  const cloth = (c) => {
    const dark = luma(c) < 84;
    const base = dark ? pale(c, 0.07) : c;
    return { base: css(base), shade: css(deep(base, dark ? 0.42 : 0.34)), fold: css(deep(base, dark ? 0.6 : 0.5), 0.75), light: css(pale(base, dark ? 0.2 : 0.5), dark ? 0.55 : 0.6), line: css(mix(base, CLOTH_INK, dark ? 0.82 : 0.76)), raw: base };
  };
  const skin = look.skin || SKIN;
  const hair = look.hairCol || (look.white && look.hair !== 'long' ? [222, 222, 216] : look.hair === 'topknot' && !look.dark ? [214, 214, 208] : [38, 35, 42]);
  const old = luma(hair) > 120;
  P = {
    robe: cloth(look.robe),
    trim: cloth(look.trim),
    inner: cloth(look.inner || [240, 236, 226]),
    coat: look.coat ? cloth(look.coat) : null,
    skirt: look.skirt ? cloth(look.skirt) : null,
    legs: cloth(look.legs || deep(look.robe, 0.3)),
    skin: css(skin),
    skinDeep: css(mix(skin, [150, 84, 70], 0.34)),
    skinLine: css(mix(skin, [70, 40, 36], 0.72)),
    blush: css([226, 120, 104], look.fem || look.child ? 0.32 : 0.1),
    hair: css(hair),
    hairDeep: css(mix(hair, [14, 12, 24], old ? 0.3 : 0.5)),
    hairLight: css(old ? mix(hair, [255, 255, 255], 0.6) : mix(hair, [128, 140, 176], 0.55)),
    hairLine: css(old ? [120, 118, 120] : [16, 14, 20]),
    brow: css(old ? [178, 176, 170] : look.white ? [196, 194, 188] : [48, 38, 40]),
    beard: css(look.hair === 'topknot' && !look.dark ? [232, 232, 226] : look.white ? [236, 236, 230] : look.beardCol || (old ? hair : [62, 52, 48])),
    beardLine: css(look.hair === 'topknot' || look.white || old ? [150, 148, 146] : [28, 24, 26]),
    old,
  };
  made.set(look, P);
  return P;
}

const ink = (a) => css([INK[0], INK[1], INK[2]], a);

/** A path through points: [x, y] a line, [cx, cy, x, y] a bend, [ax, ay, bx, by, x, y] a double bend. */
function shape(c, pts, close = true) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let n = 1; n < pts.length; n++) {
    const p = pts[n];
    if (p.length === 2) c.lineTo(p[0], p[1]);
    else if (p.length === 4) c.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else c.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
  }
  if (close) c.closePath();
}

function stroke(c, col, w) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke();
}

function dot(c, x, y, r, col) {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

function line(c, col, w, ...pts) {
  shape(c, pts, false);
  stroke(c, col, w);
}

/** A fold in the cloth: a thin wedge of shade, wide at one end and gone at the other. */
function fold(c, col, x0, y0, x1, y1, w, bend = 0) {
  const mx = (x0 + x1) / 2 + bend;
  const my = (y0 + y1) / 2;
  shape(c, [[x0, y0], [mx - w * 0.3, my, x1 - w / 2, y1], [x1 + w / 2, y1], [mx + w * 0.3, my, x0, y0]]);
  c.fillStyle = col;
  c.fill();
}

// ── the head ──

/** At (0, 0) the middle of the head (about four units each way), facing right. */
function headOf(c, look, P, { t = 0, moving = false, back = false, shut = false, calm = false, cry = false } = {}) {
  const sway = moving ? Math.sin(t * 11 + 0.8) * 0.5 - 1.6 : Math.sin(t * 1.5) * 0.35;
  const covered = look.hair === 'wrap' || look.hair === 'turban' || look.hair === 'straw' || look.hair === 'cap';
  // the neck
  c.fillStyle = P.skinDeep;
  c.fillRect(-1.5, 2.4, 3, 3);
  // the shape of the face: a round skull, cheeks, a small chin
  const jaw = look.big ? 0.5 : look.fem || look.child ? -0.3 : 0;
  shape(c, [[-3.4, -0.9], [-3.6, -4.4, 0.2, -4.5], [4.2, -4.4, 4, -0.6], [4 + jaw, 1.8, 2.6 + jaw * 0.6, 3.3], [1.4, 4.5 + jaw * 0.4, 0, 4], [-2.6 - jaw * 0.4, 3, -3.4, -0.9]]);
  c.fillStyle = P.skin;
  c.fill();
  if (!back) {
    c.save();
    c.clip();
    // the side turned from the light, under the hair and the jaw
    c.fillStyle = P.skinDeep;
    c.globalAlpha *= 0.42;
    shape(c, [[-4, -4], [-1.9, -1, -1.4, 2.2], [-0.4, 3.8, 2.6, 3.7], [2.4, 6, -4, 6]]);
    c.fill();
    c.restore();
    if (look.veil !== true) {
      c.fillStyle = P.blush;
      c.beginPath();
      c.ellipse(-0.1, 1.2, 1.15, 0.75, 0, 0, TAU);
      c.ellipse(3.3, 1.2, 0.8, 0.7, 0, 0, TAU);
      c.fill();
    }
  }
  shape(c, [[-3.4, -0.9], [-3.6, -4.4, 0.2, -4.5], [4.2, -4.4, 4, -0.6], [4 + jaw, 1.8, 2.6 + jaw * 0.6, 3.3], [1.4, 4.5 + jaw * 0.4, 0, 4], [-2.6 - jaw * 0.4, 3, -3.4, -0.9]]);
  stroke(c, P.skinLine, 0.5);
  // the ear
  if (!back && look.hair !== 'long') {
    c.fillStyle = P.skin;
    c.beginPath();
    c.ellipse(-2.7, 0.5, 0.8, 1.2, 0.1, 0, TAU);
    c.fill();
    stroke(c, P.skinLine, 0.4);
  }
  if (!back) face(c, look, P, { t, shut, calm, cry });
  if (look.beard && !back) beard(c, look, P, t);
  if (!covered) hair(c, look, P, { t, sway, back });
  else hat(c, look, P, { t, sway, back });
  if (look.mask && !back) {
    // a dark cloth over nose and mouth
    shape(c, [[-3.4, 0.9], [0.6, 1.3, 4.1, 0.7], [4.1, 3.6, 1.6, 4.6], [-2.2, 4.4, -3.4, 0.9]]);
    c.fillStyle = css(look.mask);
    c.fill();
    stroke(c, css(mix(look.mask, CLOTH_INK, 0.7)), 0.4);
    line(c, css(pale(look.mask, 0.2)), 0.35, [-2.6, 2.4], [0.8, 3, 3.6, 2]);
  }
  if (look.veil && !back) {
    // the face wrapped up to the eyes against the sand
    const V = look.wrapCol || [226, 218, 196];
    shape(c, [[-3.5, 0.9], [0.6, 1.7, 4.1, 0.8], [4.2, 3.6, 1.6, 4.7], [-2.4, 4.4, -3.5, 0.9]]);
    c.fillStyle = css(V);
    c.fill();
    stroke(c, css(mix(V, CLOTH_INK, 0.6)), 0.45);
    line(c, css(deep(V, 0.4), 0.8), 0.4, [-2.4, 2.4], [0.6, 3.2, 3.5, 2.2]);
  }
}

function face(c, look, P, { t, shut, calm, cry }) {
  const seed = (look.robe[0] * 7 + look.robe[2]) % 10;
  const blink = shut || ((t * 0.23 + seed * 0.1) % 1 < 0.035);
  const [ex, fx, ey] = [0.75, 3.05, 0.25];
  const lid = P.old && !look.fem ? 0.35 : 0;
  c.lineCap = 'round';
  // brows
  const fierce = look.brow === 'fierce' || look.big;
  c.strokeStyle = P.brow;
  c.lineWidth = look.fem ? 0.32 : P.old || look.white ? 0.7 : 0.5;
  c.beginPath();
  c.moveTo(ex - 0.95, ey - (fierce ? 2.1 : 1.5));
  c.quadraticCurveTo(ex - 0.1, ey - (fierce ? 1.9 : 2), ex + 0.6, ey - (fierce ? 1.35 : 1.55));
  c.moveTo(fx - 0.5, ey - (fierce ? 1.35 : 1.55));
  c.quadraticCurveTo(fx + 0.1, ey - (fierce ? 1.9 : 2), fx + 0.75, ey - (fierce ? 2.1 : 1.45));
  c.stroke();
  // eyes
  const col = look.eyes ? css(look.eyes) : ink(0.95);
  if (blink || calm) {
    c.strokeStyle = ink(0.8);
    c.lineWidth = 0.42;
    c.beginPath();
    c.moveTo(ex - 0.6, ey);
    c.quadraticCurveTo(ex, ey + 0.4, ex + 0.6, ey);
    c.moveTo(fx - 0.5, ey);
    c.quadraticCurveTo(fx, ey + 0.4, fx + 0.5, ey);
    c.stroke();
  } else {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(ex, ey, 0.46, 0.78 - lid, 0, 0, TAU);
    c.ellipse(fx, ey, 0.42, 0.78 - lid, 0, 0, TAU);
    c.fill();
    if (look.fem) {
      // lashes
      c.strokeStyle = ink(0.9);
      c.lineWidth = 0.36;
      c.beginPath();
      c.moveTo(ex - 0.85, ey - 0.4);
      c.quadraticCurveTo(ex - 0.2, ey - 1.05, ex + 0.5, ey - 0.62);
      c.moveTo(fx - 0.4, ey - 0.62);
      c.quadraticCurveTo(fx + 0.2, ey - 1.05, fx + 0.7, ey - 0.45);
      c.stroke();
    }
    dot(c, ex + 0.14, ey - 0.28, 0.17, 'rgba(255,255,255,0.85)');
    dot(c, fx + 0.12, ey - 0.28, 0.16, 'rgba(255,255,255,0.85)');
  }
  // nose and mouth
  line(c, P.skinLine, 0.3, [2.2, 0.75], [2.55, 1.25, 2.1, 1.45]);
  if (look.fem) {
    c.fillStyle = 'rgba(190,58,54,0.95)';
    c.beginPath();
    c.ellipse(1.95, 2.35, 0.55, 0.3, 0, 0, TAU);
    c.fill();
  } else line(c, css([120, 60, 54], 0.85), 0.36, [1.3, 2.35], [2, 2.6, 2.6, 2.3]);
  if (P.old && !look.fem && !look.beard) line(c, P.skinDeep, 0.3, [0.4, 1.6], [0.2, 2.2, 0.6, 2.7]);
  // (胡三娘: a red mole at the corner of the eye; a tear)
  if (look.mole) dot(c, fx + 0.75, ey + 0.75, 0.34, 'rgba(206,36,34,1)');
  if (look.mark) {
    c.fillStyle = css(look.mark);
    shape(c, [[1.9, -2.7], [2.35, -2.1, 1.9, -1.4], [1.45, -2.1, 1.9, -2.7]]);
    c.fill();
  }
  if (look.patch) {
    line(c, ink(0.95), 0.55, [-3.2, -2.6], [0.8, -1.4, 4, 1.5]);
    c.fillStyle = ink(0.97);
    c.beginPath();
    c.ellipse(fx, ey, 1.05, 1.2, 0, 0, TAU);
    c.fill();
  }
  if (cry) line(c, 'rgba(120,150,190,0.9)', 0.4, [ex, ey + 0.8], [ex - 0.1, ey + 2.4]);
}

function beard(c, look, P, t) {
  const w = Math.sin(t * 1.4) * 0.35;
  const long = look.beard === 'short' ? 0.35 : look.hair === 'topknot' || look.white ? 1.15 : 0.7;
  c.fillStyle = P.beard;
  // moustache
  shape(c, [[1.9, 1.75], [0.6, 1.9, -0.1, 3], [1.1, 2.6, 1.9, 2.4], [2.8, 2.6, 3.7, 2.9], [3.2, 1.9, 1.9, 1.75]]);
  c.fill();
  // the beard, from the cheeks to a point
  if (look.beard === 'short') {
    shape(c, [[-1.9, 1.2], [-1.2, 2.9, 0.2, 3.1], [1.9, 3.5, 3.4, 2.7], [3.6, 4.8, 1.6, 5.8], [-1.4, 5.2, -1.9, 1.2]]);
  } else {
    shape(c, [[0.3, 3], [1.9, 3.5, 3.2, 2.9], [3.5, 5 + 2 * long, 2 + w, 4.6 + 6 * long], [0.4, 5.5 + 2 * long, 0.3, 3]]);
  }
  c.fill();
  stroke(c, P.beardLine, 0.35);
  if (look.beard !== 'short') {
    line(c, P.beardLine, 0.25, [1.4, 3.8], [1.5, 5 + 2 * long, 1.9 + w, 4.2 + 5 * long]);
    line(c, P.beardLine, 0.25, [2.4, 3.7], [2.7, 5 + long, 2.1 + w, 4 + 4.4 * long]);
  }
}

/** Hair on the head: a cap of it down to the hairline, and what is done with the rest. */
function hair(c, look, P, { t, sway, back }) {
  if (look.hair === 'bald') {
    c.fillStyle = 'rgba(255,250,236,0.55)';
    c.beginPath();
    c.ellipse(1.4, -3, 1.3, 0.8, 0.3, 0, TAU);
    c.fill();
    if (!back && !look.plain) for (const [x, y] of [[0.4, -3.5], [1.7, -3.7], [3, -3.2]]) dot(c, x, y, 0.24, P.skinDeep);
    return;
  }
  const lady = look.fem;
  // the cap of hair
  if (back) {
    shape(c, [[-3.9, 0.4], [-4.6, -5.1, 0, -5.3], [4.6, -5.1, 3.9, 0.4], [3.4, 3, 1.6, 3.4], [0, 3.9, -1.6, 3.4], [-3.4, 3, -3.9, 0.4]]);
  } else if (lady) {
    // parted, drawn down over the temples
    shape(c, [[-3.4, 2.6], [-4.9, -1.6, -3.4, -3.7], [-1.6, -5.6, 0.8, -5.3], [4, -5.1, 4.5, -1.6], [4.5, 0.2, 4.1, 1.3], [4.2, -1.4, 2.4, -2.7], [2, -3.1, 1.7, -3.6], [0.4, -2.5, -1.1, -1.8], [-1.9, -1.2, -1.9, 0.6], [-1.9, 2, -2.3, 3.2]]);
  } else {
    shape(c, [[-2.9, 1.7], [-4.5, -0.4, -4, -2.6], [-3, -5.3, 0.4, -5.3], [4, -5.2, 4.4, -1.8], [4.3, -1, 3.9, -0.4], [3.8, -2, 2.6, -2.9], [0.8, -3.4, -0.6, -2.6], [-1.6, -1.8, -1.8, -0.5], [-1.9, 0.6, -2.2, 1.6]]);
  }
  c.fillStyle = P.hair;
  c.fill();
  stroke(c, P.hairLine, 0.45);
  // its sheen, and the way it is combed
  line(c, P.hairLight, 0.55, [-2.6, -3.1], [-0.6, -4.7, 1.9, -4.3]);
  line(c, P.hairDeep, 0.3, [-3.4, -1.6], [-2.4, -3.9, -0.2, -4.9]);
  line(c, P.hairDeep, 0.3, back ? [0, 2.6] : [3.9, -1.7], back ? [0.3, -1, 0, -4.8] : [3.2, -3.9, 0.9, -4.9]);
  if (back) line(c, P.hairDeep, 0.3, [2, 2.4], [2.6, -2, 0.6, -4.8]);
  // what is wound up on top
  const crown = look.crown;
  if (look.hair === 'twin') {
    // a child's: a knot over each ear, tied with red
    for (const [x, y] of [[-3.1, -5], [3.3, -5]]) {
      dot(c, x, y, 1.75, P.hairLine);
      dot(c, x, y, 1.4, P.hair);
      line(c, P.hairLight, 0.4, [x - 0.8, y - 0.4], [x, y - 1.1, x + 0.7, y - 0.5]);
      line(c, css(look.ribbon || [204, 58, 48]), 0.8, [x - 0.9, y + 1.4], [x + 0.9, y + 1.4]);
    }
    return;
  }
  const top = look.hair === 'long' && !look.pin && !crown && !look.knot ? null : lady ? [-1.3, -6, 2.1, 1.7] : [0, -6.3, 1.75, 1.65];
  if (top) {
    const [bx, by, rx, ry] = top;
    // ribbons flying from the knot
    const tie = look.ribbon || (lady ? look.trim : null);
    if (tie) {
      for (const [n, len] of [[0, 8.5], [1, 6.8]]) {
        const q = sway * (1.4 + n * 0.5);
        const ox = lady ? 0.8 : 0;
        shape(c, [[bx - 0.8, by + 0.6], [bx - 4.6 + ox + q, by + 0.6 + n * 0.8, bx - 5 + ox + q * 1.8, by + len * 0.55], [bx - 5 + ox + q * 2.4, by + len * 0.8, bx - 6 + ox + q * 3, by + len], [bx - 4.6 + ox + q * 2.6, by + len * 0.95, bx - 3.9 + ox + q * 1.8, by + len * 0.5], [bx - 3 + ox + q, by + 2, bx + 0.2, by + 1.4]]);
        c.fillStyle = css(n ? deep(tie, 0.25) : tie);
        c.fill();
        stroke(c, css(mix(tie, CLOTH_INK, 0.66), 0.8), 0.28);
      }
    }
    c.fillStyle = P.hair;
    c.beginPath();
    c.ellipse(bx, by, rx, ry, 0, 0, TAU);
    if (lady && look.pin) c.ellipse(bx + 2.6, by + 0.5, 1.5, 1.3, 0, 0, TAU);
    c.fill();
    stroke(c, P.hairLine, 0.4);
    line(c, P.hairLight, 0.45, [bx - rx * 0.55, by - ry * 0.35], [bx, by - ry * 0.95, bx + rx * 0.6, by - ry * 0.35]);
    if (crown) {
      // a small crown about the knot, a pin through it
      const G = crown;
      c.fillStyle = css(G);
      shape(c, [[bx - 1.9, by + 1.7], [bx - 2.1, by - 0.4], [bx - 1, by + 0.3], [bx, by - 1.3], [bx + 1, by + 0.3], [bx + 2.1, by - 0.4], [bx + 1.9, by + 1.7]]);
      c.fill();
      stroke(c, css(mix(G, CLOTH_INK, 0.62)), 0.35);
      line(c, css(pale(G, 0.6)), 0.3, [bx - 1.4, by + 1], [bx, by + 1.3, bx + 1.4, by + 1]);
      line(c, css(mix(G, CLOTH_INK, 0.2)), 0.55, [bx - 3.4, by + 0.5], [bx + 3.5, by + 0.1]);
    } else if (look.pin) {
      const G = [222, 178, 84];
      line(c, css(mix(G, CLOTH_INK, 0.5)), 0.85, [bx - 2.6, by - 1.2], [bx + 4.6, by + 0.4]);
      line(c, css(G), 0.5, [bx - 2.6, by - 1.2], [bx + 4.6, by + 0.4]);
      dot(c, bx + 4.7, by + 0.4, 0.62, css(look.pinCol || [206, 66, 58]));
      line(c, css(G, 0.9), 0.3, [bx + 4.8, by + 0.8], [bx + 5 + sway * 0.4, by + 3]);
      dot(c, bx + 5 + sway * 0.4, by + 3.3, 0.36, css(G));
    } else {
      // tied at the root; a wooden pin for the old
      line(c, css(look.ribbon || look.trim), 0.75, [bx - 1.3, by + 1.35], [bx, by + 1.75, bx + 1.3, by + 1.3]);
      if (look.hair === 'topknot') line(c, 'rgba(116,76,46,1)', 0.6, [bx - 3.1, by + 0.6], [bx + 3.1, by - 0.1]);
    }
  }
  // a loose lock at the brow
  if (!back && !lady && !P.old) line(c, P.hair, 0.5, [2.4, -3.3], [3.7, -2.4, 3.3, -0.9]);
}

/** Long hair down the back: painted before the body, or over it when the back is turned. */
function mane(c, look, P, y0, { t, moving, back }) {
  if (look.hair !== 'long') return;
  const w = moving ? Math.sin(t * 11 + 1.4) * 0.9 - 2.4 : Math.sin(t * 1.3) * 0.5;
  const long = look.fem ? 16.5 : 14;
  c.save();
  c.translate(back ? 0 : -0.9, y0);
  const half = back ? 3.9 : 4.1;
  shape(c, [[-half, -1.5], [-half - 1.1, 5, -half * 0.8 + w, long - 1], [-1 + w * 1.15, long + 1.6], [0.3 + w, long - 0.6], [1.5 + w, long + 0.8], [half * 0.75 + w * 0.6, long - 1.6], [half + 0.5, 5, half, -1.5]]);
  c.fillStyle = P.hair;
  c.fill();
  stroke(c, P.hairLine, 0.45);
  for (const [x, a] of [[-2.2, 0.8], [-0.2, 0.6], [1.7, 0.8]]) line(c, P.hairDeep, 0.35, [x, 1.5], [x * 1.2 - 0.2, 7, x * a + w * 0.9, long - 1.5]);
  line(c, P.hairLight, 0.6, [-2.9, 3], [-3.3, 6.5, -2.4 + w * 0.6, 9.5]);
  if (back) line(c, P.hairLight, 0.5, [0.8, 3], [1.1, 6.5, 0.8 + w * 0.6, 9]);
  c.restore();
}

/** What is worn on the head instead of hair to be seen: straw, a cap, a wound cloth. */
function hat(c, look, P, { t, sway, back }) {
  const kind = look.hair;
  const under = () => {
    // hair at the temples and the nape
    c.fillStyle = P.hair;
    if (back) shape(c, [[-3.8, -2], [-3.9, 1.8, -2, 3.2], [0, 3.8, 2, 3.2], [3.9, 1.8, 3.8, -2]]);
    else shape(c, [[-3.7, -3], [-4.3, 0, -2.6, 2], [-1.9, 1, -1.8, -0.8], [-1.4, -2.2, 0.4, -2.7], [2.8, -3, 3.8, -1.3], [4.4, -2.4, 3.6, -3.4]]);
    c.fill();
  };
  if (kind === 'straw') {
    under();
    // the wide hat, seen a little from above: its brim, its cone, the ribs of it
    const S = [206, 172, 106];
    c.fillStyle = 'rgba(40,26,24,0.32)';
    shape(c, [[-3.3, -1.6], [0.4, -0.2, 4, -1.6], [4, -3, 0, -3]]);
    if (!back) c.fill();
    const brim = [[-8.6, -2.1], [-4, -5, 0.2, -8.4], [4.4, -5, 8.8, -2.1], [4.6, -0.1, 0.1, -0.2], [-4.6, -0.1, -8.6, -2.1]];
    shape(c, brim);
    c.fillStyle = css(S);
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = css(deep(S, 0.3), 0.75);
    shape(c, [[-9, -2], [-3.6, -4, 0.2, -8.6], [-1.6, -3.4, -1, 0.4], [-6, 1, -9, -2]]);
    c.fill();
    c.fillStyle = css(pale(S, 0.5), 0.6);
    shape(c, [[0.4, -8.2], [2.6, -4.4, 4.4, -1.2], [2.2, -1.4], [1.2, -4, 0.4, -8.2]]);
    c.fill();
    c.restore();
    shape(c, brim);
    stroke(c, css(mix(S, CLOTH_INK, 0.7)), 0.45);
    for (const x of [-6, -3.4, -0.9, 1.7, 4.3, 6.7]) line(c, css(mix(S, CLOTH_INK, 0.45), 0.55), 0.28, [0.2, -8], [x * 0.55, -4.6, x, -1 - Math.abs(x) * 0.1]);
    line(c, css(mix(S, CLOTH_INK, 0.45), 0.5), 0.3, [-5.4, -3.4], [0.1, -1.8, 5.6, -3.4]);
    if (!back) line(c, 'rgba(90,64,44,0.8)', 0.3, [-2.9, -0.8], [-1.7, 3.2, 0.9, 4.2]);
    return;
  }
  if (kind === 'cap') {
    under();
    // a soft cloth cap with a square crown, two ribbons behind
    const C = look.capCol || [44, 42, 52];
    const L = css(mix(C, CLOTH_INK, 0.7));
    for (const n of [0, 1]) {
      const q = sway * (1 + n * 0.4);
      shape(c, [[-3.4, -2.6], [-5.6 + q, -1, -5.4 + q * 1.6 - n, 4 - n * 1.4], [-4.6 + q * 1.6 - n, 4.2 - n * 1.4], [-4.4 + q, -0.6, -2.6, -2]]);
      c.fillStyle = css(deep(C, 0.2 + n * 0.2));
      c.fill();
      stroke(c, L, 0.28);
    }
    shape(c, [[-3.9, -1.7], [-4.3, -4.6, -3.5, -7], [-0.4, -8.2, 3, -7.1], [4.2, -5, 4.3, -2], [0.6, -3.3, -3.9, -1.7]]);
    c.fillStyle = css(C);
    c.fill();
    stroke(c, L, 0.45);
    c.fillStyle = css(pale(C, 0.22));
    shape(c, [[0.4, -7.7], [2.4, -7.4, 3, -6.8], [3.8, -4.8, 3.9, -2.6], [2.8, -3, 1.6, -3.1], [1.6, -5.6, 0.4, -7.7]]);
    c.fill();
    line(c, css(pale(C, 0.4)), 0.35, [-3.7, -2.4], [0.4, -4.1, 4.1, -2.8]);
    if (look.jadeCap) dot(c, 2.1, -3.6, 0.62, css([150, 200, 170]));
    return;
  }
  if (kind === 'wrap') {
    under();
    const C = look.wrapCol || [44, 52, 84];
    const L = css(mix(C, CLOTH_INK, 0.72));
    // the end of the cloth, hanging
    shape(c, [[-3.2, -3], [-5.2 + sway * 0.8, -1, -4.8 + sway, 3.4], [-3.4 + sway, 3.8], [-3.4, 0, -2.4, -1.6]]);
    c.fillStyle = css(deep(C, 0.25));
    c.fill();
    stroke(c, L, 0.35);
    shape(c, [[-4.2, -1.6], [-5, -4.6, -2.8, -6.3], [0.4, -8, 3.4, -6.2], [5.2, -4.4, 4.5, -1.8], [0.4, -3.4, -4.2, -1.6]]);
    c.fillStyle = css(C);
    c.fill();
    stroke(c, L, 0.45);
    line(c, css(pale(C, 0.3)), 0.4, [-4, -3], [0.2, -5.2, 4.4, -3.2]);
    line(c, L, 0.35, [-3.6, -4.6], [0, -6.8, 4, -4.8]);
    line(c, css(deep(C, 0.5)), 0.35, [-1.8, -6.4], [1.4, -5.8, 3.4, -3]);
    if (look.silver && !back) {
      // 南嶺's silver: discs along the cloth, a ring at the neck, earrings
      const G = 'rgba(232,236,242,1)';
      for (let k = 0; k < 5; k++) {
        const x = -2.6 + k * 1.55;
        const y = -3.1 - Math.sin((k / 4) * Math.PI) * 0.9;
        dot(c, x, y, 0.62, G);
        line(c, G, 0.28, [x, y + 0.5], [x + sway * 0.15, y + 1.7]);
      }
      c.strokeStyle = 'rgba(120,126,140,1)';
      c.lineWidth = 1.1;
      c.beginPath();
      c.arc(0.6, 3.4, 3, 0.35, Math.PI - 0.35);
      c.stroke();
      stroke(c, G, 0.7);
      dot(c, -2.6, 2.1, 0.42, G);
    }
    return;
  }
  if (kind === 'turban') {
    under();
    const C = look.wrapCol || [226, 218, 196];
    const L = css(mix(C, CLOTH_INK, 0.62));
    shape(c, [[-3, -3], [-6 + sway * 0.8, 0, -5.4 + sway, 5.6], [-3.6 + sway, 6], [-3.6, 1, -2, -1.8]]);
    c.fillStyle = css(deep(C, 0.22));
    c.fill();
    stroke(c, L, 0.4);
    shape(c, [[-4.5, -1.5], [-5.8, -4.6, -3.4, -6.7], [0, -8.8, 3.9, -6.6], [5.8, -4.4, 4.7, -1.7], [0.4, -3.2, -4.5, -1.5]]);
    c.fillStyle = css(C);
    c.fill();
    stroke(c, L, 0.5);
    c.save();
    c.clip();
    c.fillStyle = css(deep(C, 0.24), 0.7);
    shape(c, [[-6, -2], [-4, -6, 0, -8.4], [-2.4, -5, -1.6, -1.8], [-4, 0, -6, -2]]);
    c.fill();
    c.restore();
    line(c, L, 0.4, [-4.4, -2.9], [0, -5.4, 4.7, -5]);
    line(c, L, 0.4, [-4.2, -4.6], [0, -7.4, 3.8, -6.6]);
    line(c, L, 0.4, [-3.2, -2], [1, -3.6, 5, -3.4]);
  }
}

// ── the body ──

/**
 * An arm in its sleeve, from the shoulder (sx, sy) to a hand at (hx, hy). out: which side of the body (1: toward the
 * way they face). wide: how far the sleeve's mouth hangs from the wrist.
 */
function arm(c, look, P, K, sx, sy, hx, hy, out, { wide = 3, hand = true, far = false, cuff = true, drop = false } = {}) {
  const dx = hx - sx;
  const dy = hy - sy;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d;
  const uy = dy / d;
  const down = Math.max(0, uy);
  const up = Math.max(0, -uy);
  // (raised, the sleeve slides back and bares the wrist)
  const slide = 1.2 + up * 2.6;
  const wx = hx - ux * slide;
  const wy = hy - uy * slide;
  const px = out * uy;
  const py = -out * ux;
  const D = down ** 1.6;
  const tx = drop ? wx - out * 0.4 : wx + px * (1.25 + wide * 0.3 * D);
  const ty = drop ? wy - 1.5 : wy + py * 1.25 + wide * 0.24 * D;
  const bx = drop ? wx + out * 1.6 : wx + (1 - D) * (-ux * wide * 0.18) - D * px * 1.25;
  const by = drop ? wy + 1.6 + wide * 1.05 : wy + (1 - D) * wide - D * (py * 1.2 - 0.5);
  if (hand) {
    c.lineCap = 'round';
    line(c, P.skinLine, 2.2, [wx, wy], [hx, hy]);
    line(c, P.skin, 1.5, [wx, wy], [hx, hy]);
    c.fillStyle = P.skin;
    c.beginPath();
    c.ellipse(hx, hy, 1.25, 1.1, Math.atan2(uy, ux), 0, TAU);
    c.fill();
    stroke(c, P.skinLine, 0.35);
  }
  const path = (closed) => shape(c, [[sx - out * 2, sy - 2.2], [sx + out * 0.9, sy - 1.9, (sx * 1.3 + tx) / 2.3 + px * 0.9, (sy * 1.3 + ty) / 2.3 + py * 0.9 - 0.2], [tx, ty], [bx, by], [(sx + bx) / 2 - px * 1.1, (sy + by) / 2 + 2.2 - py, sx - out * 2, sy + 4.4]], closed);
  path(true);
  c.fillStyle = far ? K.shade : K.base;
  c.fill();
  c.save();
  c.clip();
  // the under side in shade, a fold from the elbow
  shape(c, [[sx - out * 2, sy + 5], [(sx + bx) / 2, (sy + by) / 2 + 0.4, bx + (tx - bx) * 0.42, by + (ty - by) * 0.42], [bx - ux * 0.2, by + 3], [sx - out * 3, sy + 9]]);
  c.fillStyle = K.shade;
  c.fill();
  if (!far) fold(c, K.light, sx + out * 0.4, sy + 0.2, (sx + tx * 2) / 3 + px * 0.2, (sy + ty * 2) / 3 + py * 0.2, 0.8);
  // the band at the mouth of it
  if (cuff) {
    const L = Math.hypot(tx - bx, ty - by) || 1;
    const qx = (ty - by) / L;
    const qy = -(tx - bx) / L;
    const s = qx * ux + qy * uy > 0 ? -1 : 1;
    line(c, P.trim.base, wide > 2 ? 2.1 : 1.6, [tx + qx * s * 0.3, ty + qy * s * 0.3], [bx + qx * s * 0.3, by + qy * s * 0.3]);
  }
  c.restore();
  path(false);
  stroke(c, K.line, 0.45);
}

/** Their boots (or sandals) under the hem. ph: the step. */
function feet(c, look, P, ph, moving, hem) {
  const boot = look.sandals ? P.skin : 'rgba(44,38,42,1)';
  for (const [n, x0] of [[0, -2.2], [1, 2]]) {
    const step = n ? -ph : ph;
    const x = x0 + step * 2.7;
    const lift = moving ? Math.max(0, step) * 0.9 : 0;
    const y = -lift;
    if (look.short) {
      // trousers bound at the shin
      shape(c, [[x0 - 1.9, hem - 3], [x - 1.5, y - 1.6], [x + 1.5, y - 1.6], [x0 + 1.9, hem - 3]]);
      c.fillStyle = n ? P.legs.base : P.legs.shade;
      c.fill();
      stroke(c, P.legs.line, 0.45);
      line(c, css(pale(P.legs.raw, 0.45), 0.9), 0.5, [x - 1.5, y - 2.6], [x + 1.5, y - 3.1]);
      line(c, css(pale(P.legs.raw, 0.45), 0.9), 0.5, [x - 1.6, y - 3.9], [x + 1.6, y - 4.4]);
    } else {
      shape(c, [[x - 1.3, y - 4], [x - 1.4, y - 0.8], [x + 1.4, y - 0.8], [x + 1.3, y - 4]]);
      c.fillStyle = boot;
      c.fill();
    }
    shape(c, [[x - 1.5, y - 1.7], [x - 1.8, y, x - 1.2, y + 0.2], [x + 2.4, y + 0.3], [x + 3.4, y - 0.4, x + 2.4, y - 1.2], [x + 1.2, y - 1.9]]);
    c.fillStyle = boot;
    c.fill();
    stroke(c, ink(0.75), 0.4);
    if (!look.sandals) line(c, 'rgba(222,214,198,0.9)', 0.45, [x - 1.3, y + 0.35], [x + 2.5, y + 0.4]);
  }
}

/** The robe itself: shoulders, sash, skirt, its folds and its hem. */
function robe(c, look, P, { face, sway, hem, W, back, breath }) {
  const K = P.robe;
  const waist = look.fem ? -18 : -16;
  const Lo = look.short ? 5.6 : look.fem ? 6.6 : 7;
  const body = [
    [-2.4, -25.6 - breath],
    [-4.4 * W, -25, -4.9 * W, -23.2 - breath],
    [-4.5 * W, -20, -3.8 * W, waist],
    [-4.9 * W + sway * 0.3, waist + 6, -Lo * W + sway, hem - 0.2],
    [-Lo * 0.55 + sway, hem + 1.3, -0.6 + sway * 0.95, hem + 0.5],
    [Lo * 0.5 + sway * 0.9, hem + 1.4, Lo * W + sway * 0.75, hem - 0.3],
    [4.9 * W + sway * 0.25, waist + 6, 3.9 * W, waist],
    [4.6 * W, -20, 4.9 * W, -23.2 - breath],
    [4.4 * W, -25, 2.8, -25.6 - breath],
  ];
  shape(c, body);
  c.fillStyle = K.base;
  c.fill();
  c.save();
  c.clip();
  const S = P.skirt || K;
  if (P.skirt || look.fem) {
    c.fillStyle = S.base;
    c.fillRect(-14, waist, 28, 30);
  }
  // shade down the side turned from the light
  shape(c, [[-9, -27], [-2.6, -25], [-3.2, -20, -1.9, waist], [-2.6 + sway * 0.4, waist + 7, -3.4 + sway, hem + 3], [-14, hem + 3]]);
  c.fillStyle = P.skirt ? S.shade : K.shade;
  c.fill();
  // folds falling from the sash
  for (const [x, w, b] of [[-0.9, 1.15, -0.3], [1.5, 0.9, 0.2], [3.2, 0.8, 0.6]]) fold(c, S.fold, x * 0.7, waist + 1.5, x * 1.75 + sway, hem + 1.5, w, b);
  fold(c, S.light, 0.5, waist + 2, 1.6 + sway, hem + 1.5, 1, 0.1);
  fold(c, S.light, 2.4 * W, waist + 1, 5.3 * W + sway * 0.8, hem + 1.5, 1.1, 0.5);
  // the band along the hem
  if (look.hem !== false && !look.short) {
    c.strokeStyle = P.trim.base;
    c.lineWidth = look.hemBand || 1.5;
    c.beginPath();
    c.moveTo(-Lo * W + sway - 1, hem - 0.5);
    c.quadraticCurveTo(-Lo * 0.55 + sway, hem + 1, -0.6 + sway * 0.95, hem + 0.2);
    c.quadraticCurveTo(Lo * 0.5 + sway * 0.9, hem + 1.1, Lo * W + sway * 0.75 + 1, hem - 0.6);
    c.stroke();
  }
  if (!back) {
    // crossed left over right, whichever way they face: the under collar, the outer collar over it
    const m = face;
    c.lineCap = 'butt';
    line(c, P.inner.base, 3.2, [-2.6 * m, -26.2], [0.4 * m, -21.5]);
    line(c, P.inner.base, 3.2, [2.9 * m, -26.2], [-0.8 * m, -20.6]);
    line(c, P.inner.fold, 0.35, [1.9 * m, -26], [-0.9 * m, -21.6]);
    line(c, P.trim.line, 2, [-3.4 * m, -26], [0.6 * m, -19.9]);
    line(c, P.trim.base, 1.3, [-3.4 * m, -26], [0.6 * m, -19.9]);
    line(c, P.trim.line, 2.3, [3.8 * m, -26], [1.5 * m, -21.4, -3.6 * m, waist + 0.2]);
    line(c, P.trim.base, 1.5, [3.8 * m, -26], [1.5 * m, -21.4, -3.6 * m, waist + 0.2]);
    // the overlap runs on down the skirt
    if (!look.fem && !look.short) line(c, S.line, 0.4, [-2.6 * m, waist + 1.6], [-3 * m + sway * 0.5, (waist + hem) / 2, -3.6 * m + sway, hem + 1]);
  } else {
    line(c, P.inner.base, 1.7, [-2.8, -26.2], [0, -24.6, 2.8, -26.2]);
    line(c, P.trim.base, 1.5, [-3.6, -26], [0, -23.4, 3.6, -26]);
    line(c, K.fold, 0.4, [0, -23.6], [0.2, waist]);
  }
  c.restore();
  shape(c, body);
  stroke(c, K.line, 0.55);
  // the sash
  const sw = look.fem ? 2.6 : 2.2;
  shape(c, [[-3.9 * W, waist - sw / 2], [0, waist + 0.2 - sw / 2, 4 * W, waist - sw / 2], [4.1 * W, waist + sw / 2], [0, waist + 0.5 + sw / 2, -4 * W, waist + sw / 2]]);
  c.fillStyle = look.sash ? css(look.sash) : look.fem ? P.trim.base : P.trim.shade;
  c.fill();
  stroke(c, P.trim.line, 0.45);
  const tail = look.short ? 4.5 : look.fem ? 10.5 : 8;
  const kx = back ? 0 : 1.7;
  const col = look.sash ? css(look.sash) : P.trim.base;
  for (const [n, x] of [[0, kx - 0.7], [1, kx + 0.7]]) {
    shape(c, [[x - 0.55, waist + 0.6], [x - 0.9 + sway * 0.4, waist + tail * 0.5, x - 0.8 + sway * 0.9 + n * 0.5, waist + tail - n * 1.6], [x + 0.7 + sway * 0.9 + n * 0.5, waist + tail - n * 1.6 - 0.4], [x + 0.6 + sway * 0.4, waist + tail * 0.4, x + 0.6, waist + 0.6]]);
    c.fillStyle = col;
    c.fill();
    stroke(c, P.trim.line, 0.35);
  }
  dot(c, kx, waist + 0.2, 1.05, col);
  c.beginPath();
  c.arc(kx, waist + 0.2, 1.05, 0, TAU);
  stroke(c, P.trim.line, 0.35);
  // a jade at the waist
  if (look.jade && !back) {
    const [jx, jy] = [-2.5 + sway * 0.3, waist + 4.6];
    line(c, css([150, 52, 46]), 0.45, [-2.3, waist + 1], [jx, jy]);
    c.beginPath();
    c.arc(jx, jy + 0.9, 1.05, 0, TAU);
    stroke(c, 'rgba(60,92,80,1)', 1.25);
    c.beginPath();
    c.arc(jx, jy + 0.9, 1.05, 0, TAU);
    stroke(c, css(typeof look.jade === 'object' ? look.jade : [168, 214, 184]), 0.8);
    line(c, css([170, 58, 50]), 0.7, [jx, jy + 2], [jx + sway * 0.2, jy + 4.4]);
  }
  if (look.apron && !back) {
    const A = look.apron;
    shape(c, [[-3, waist + 0.8], [-4 + sway * 0.4, waist + 6, -4 + sway * 0.7, hem - 3], [0, hem - 1.8, 4 + sway * 0.7, hem - 3], [4 + sway * 0.4, waist + 6, 3, waist + 0.8]]);
    c.fillStyle = css(A);
    c.fill();
    stroke(c, css(mix(A, CLOTH_INK, 0.6)), 0.4);
    fold(c, css(deep(A, 0.3), 0.7), -0.6, waist + 2, -1 + sway * 0.6, hem - 2.4, 0.9);
  }
}

/** An open coat over the robe: the two sides of it, a band down each edge. */
function coat(c, look, P, { sway, hem, W, back, breath }) {
  const K = P.coat;
  const low = hem + 0.6;
  const sides = back
    ? [[[-3, -25.6 - breath], [-5.4 * W, -24.8, -5.6 * W, -22], [-5.2 * W, -14, -9 * W + sway * 1.2, low], [-3 + sway, low + 1.6, sway, low + 0.6], [3 + sway, low + 1.6, 9 * W + sway * 0.8, low], [5.2 * W, -14, 5.6 * W, -22], [5.4 * W, -24.8, 3, -25.6 - breath], [0, -24.4, -3, -25.6 - breath]]]
    : [
      [[-2.9, -25.8 - breath], [-5.4 * W, -24.9, -5.6 * W, -22], [-5.2 * W, -14, -9 * W + sway * 1.2, low], [-6.5 + sway * 1.1, low + 1.2, -4.4 + sway, low + 0.2], [-3 + sway * 0.4, -12, -2.9, -18], [-3.2, -22, -2.9, -25.8 - breath]],
      [[3.1, -25.8 - breath], [5.4 * W, -24.9, 5.6 * W, -22], [5.2 * W, -14, 9 * W + sway * 0.8, low], [7 + sway * 0.9, low + 1.2, 5 + sway * 0.9, low + 0.2], [3.4 + sway * 0.3, -12, 3.2, -18], [3.4, -22, 3.1, -25.8 - breath]],
    ];
  sides.forEach((pts, n) => {
    shape(c, pts);
    c.fillStyle = K.base;
    c.fill();
    c.save();
    c.clip();
    if (n === 0) {
      shape(c, [[-12, -26], [-4.6, -26], [-4.2, -14, -6.4 + sway, low + 3], [-14, low + 3]]);
      c.fillStyle = K.shade;
      c.fill();
    }
    fold(c, K.fold, (n ? 4.6 : -4.4) * W, -19, (n ? 6.9 : -6.4) * W + sway, low + 1.5, 1.1);
    if (back) for (const x of [-1.6, 1.4]) fold(c, K.fold, x * 0.6, -19, x * 1.7 + sway, low + 2, 1.1);
    fold(c, K.light, (n ? 5.2 : -3.4) * W, -20, (n ? 8 : -5) * W + sway, low + 1.5, 0.8);
    c.strokeStyle = P.trim.base;
    c.lineWidth = 1.7;
    c.beginPath();
    c.moveTo(-14, low - 0.4);
    c.lineTo(14, low - 0.4);
    c.stroke();
    if (!back) {
      shape(c, n ? [[3.1, -26], [3.4, -22, 3.2, -18], [3.4 + sway * 0.3, -12, 5 + sway * 0.9, low + 0.2]] : [[-2.9, -26], [-3.2, -22, -2.9, -18], [-3 + sway * 0.4, -12, -4.4 + sway, low + 0.2]], false);
      stroke(c, P.trim.base, 2);
    }
    c.restore();
    shape(c, pts);
    stroke(c, K.line, 0.5);
  });
}

/** What is worn over the robe on the trunk: lamellar armour. */
function over(c, look, P, { W, sway, breath }) {
  if (look.armor) {
    const A = look.armor;
    const L = css(mix(A, CLOTH_INK, 0.7));
    const low = look.short ? -10.5 : -10;
    const vest = [[-3.2 * W, -24.6 - breath], [-4.9 * W, -23.4, -4.8 * W, -21], [-4.4 * W, -18, -4 * W, -16], [-5.4 * W + sway * 0.2, low], [0, low + 1.5, 5.5 * W + sway * 0.2, low], [4.1 * W, -16], [4.5 * W, -18, 4.9 * W, -21], [5 * W, -23.4, 3.3 * W, -24.6 - breath], [0, -21.8, -3.2 * W, -24.6 - breath]];
    shape(c, vest);
    c.fillStyle = css(A);
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = css(deep(A, 0.36));
    shape(c, [[-9, -26], [-1.8, -26], [-2.2, -16, -3, -8], [-9, -8]]);
    c.fill();
    c.strokeStyle = L;
    c.lineWidth = 0.35;
    c.beginPath();
    for (let j = 0; j < 7; j++) {
      const y = -22.6 + j * 2;
      for (let i = -4; i <= 4; i++) {
        const x = (i + (j % 2) * 0.5) * 1.7;
        c.moveTo(x - 0.85, y);
        c.quadraticCurveTo(x, y + 1.9, x + 0.85, y);
      }
    }
    c.stroke();
    c.restore();
    shape(c, vest);
    stroke(c, L, 0.5);
    line(c, P.trim.base, 1.7, [-4.1 * W, -16], [0, -15.6, 4.2 * W, -16]);
    dot(c, 0.4, -15.7, 1.1, css([206, 172, 96]));
  }
}

/** A monk's drape: over one shoulder and that arm, to the other hip. */
function drape(c, look, { face, sway }) {
  const D = look.drape;
  const m = face;
  const band = [[2.6 * m, -25.4], [5.6 * m, -25.2, 6.6 * m, -21.6], [8.4 * m, -15, 8.2 * m + sway * 0.6, -6.4], [3 * m + sway * 0.8, -4, -3.4 * m + sway * 0.8, -6.2], [-6 * m + sway * 0.3, -9, -4.9 * m, -14.4], [0.2 * m, -18.4, 2.6 * m, -25.4]];
  shape(c, band);
  c.fillStyle = css(D);
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = css(mix(D, [240, 200, 110], 0.6), 0.9);
  c.lineWidth = 0.5;
  c.beginPath();
  for (const k of [0, 1, 2, 3]) {
    c.moveTo((4.4 + k * 1.1) * m, -25 + k * 3.2);
    c.quadraticCurveTo((1.6 + k * 0.8) * m, -16.4 + k * 3.4, -6 * m, -11.4 + k * 3);
  }
  for (const x of [-1.6, 1.8, 5]) {
    c.moveTo((x + 1.4) * m, -25);
    c.quadraticCurveTo((x + 1.8) * m, -14, (x - 0.4) * m, -3);
  }
  c.stroke();
  c.restore();
  shape(c, band);
  stroke(c, css(mix(D, CLOTH_INK, 0.7)), 0.5);
}

/** A string of prayer beads about the neck. */
function beads(c, look) {
  const B = typeof look.beads === 'object' ? look.beads : [96, 56, 40];
  for (let k = 0; k <= 12; k++) {
    const a = (k / 12) * Math.PI;
    const x = Math.cos(a) * 3.5;
    const y = -24.4 + Math.sin(a) * 7.6;
    dot(c, x, y, 0.82, css(mix(B, CLOTH_INK, 0.6)));
    dot(c, x - 0.12, y - 0.12, 0.56, css(k === 6 ? [214, 176, 96] : B));
  }
}

/** Fur about the shoulders: 北原's. A ruff of it, tuft by tuft. */
function fur(c, col, y, w = 6.2) {
  const L = css(mix(col, CLOTH_INK, 0.55));
  const N = 15;
  const ring = (r0, r1, jag) => {
    c.beginPath();
    for (let k = 0; k <= N * 2; k++) {
      const a = Math.PI * (1.06 - (1.12 * k) / (N * 2));
      const r = k % 2 ? 1 : jag * (0.97 + 0.035 * ((k * 5) % 3));
      const x = Math.cos(a) * (w + r0) * r;
      const yy = y - 0.6 + Math.sin(a) * (3.5 + r1) * r;
      if (k) c.lineTo(x, yy);
      else c.moveTo(x, yy);
    }
    c.quadraticCurveTo(w * 0.62, y - 1.6, 0, y + 0.6);
    c.quadraticCurveTo(-w * 0.62, y - 1.6, -w * 1.04, y + 0.4);
    c.closePath();
  };
  ring(0.45, 0.45, 1.1);
  c.fillStyle = L;
  c.fill();
  ring(0, 0, 1.08);
  c.fillStyle = css(col);
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = css(deep(col, 0.24), 0.8);
  c.beginPath();
  c.ellipse(-w * 0.8, y + 1.8, w * 0.7, 3.4, 0.4, 0, TAU);
  c.fill();
  c.restore();
  c.strokeStyle = css(deep(col, 0.45), 0.75);
  c.lineWidth = 0.32;
  c.beginPath();
  for (let k = 0; k < 11; k++) {
    const a = Math.PI * (0.98 - 0.096 * k);
    for (const q of [0.62, 0.86]) {
      const x = Math.cos(a) * w * q;
      const yy = y - 0.4 + Math.sin(a) * 3.6 * q;
      c.moveTo(x, yy);
      c.lineTo(x + Math.cos(a) * 0.7, yy + 0.8);
    }
  }
  c.stroke();
}

/** A sheathed sword across the back, hilt over the shoulder on the side they face. */
function onTheBack(c, look) {
  if (look.carry && !look.drawn) {
    // (a slab of a sword, a trident, a chopper stuck in the belt)
    const A = armOf(look.carry);
    if (A.kind === 'trident') paintArm(c, A, { near: [-1.6, -19], ang: -1.02 });
    else if (A.kind === 'chopper') paintArm(c, A, { near: [-3.6, -15.6], ang: 2.2 });
    else paintArm(c, A, { near: [6, -31.6], ang: 2.08 });
  }
  if (look.sword) {
    const G = [176, 146, 84];
    line(c, ink(0.95), 2.5, [-7.4, -6.6], [4.2, -28.4]);
    line(c, look.scabbard ? css(look.scabbard) : 'rgba(74,52,46,1)', 1.7, [-7.4, -6.6], [4.2, -28.4]);
    line(c, css(G), 1.7, [-7.4, -6.6], [-6.8, -7.7]);
    line(c, css(mix(G, CLOTH_INK, 0.55)), 3.6, [3.9, -27.9], [4.4, -28.8]);
    line(c, css(G), 2.6, [3.9, -27.9], [4.4, -28.8]);
    if (!look.drawn) {
      line(c, ink(0.95), 2.1, [4.5, -29], [6.6, -33]);
      line(c, 'rgba(92,58,44,1)', 1.3, [4.5, -29], [6.6, -33]);
      dot(c, 6.7, -33.2, 0.9, css(G));
      // its tassel
      line(c, css(look.ribbon || [176, 54, 46]), 0.8, [6.8, -33], [8.4, -31, 8, -28.6]);
    }
  }
  if (look.bow) {
    // the bow slung on the back; the arrows
    if (!look.drawn) {
      line(c, 'rgba(232,226,210,0.8)', 0.32, [-9.6, -6], [0.6, -37.6]);
      line(c, ink(0.9), 1.9, [-9.6, -6], [-13.8, -9.6, -10.8, -16], [-7.8, -26, -2.4, -31.4], [0.8, -33.6, 0.6, -37.6]);
      line(c, 'rgba(150,100,60,1)', 1.15, [-9.6, -6], [-13.8, -9.6, -10.8, -16], [-7.8, -26, -2.4, -31.4], [0.8, -33.6, 0.6, -37.6]);
    }
    shape(c, [[-6.6, -14], [-3.9, -13], [-1.2, -26.5], [-4, -27.6]]);
    c.fillStyle = 'rgba(112,76,48,1)';
    c.fill();
    stroke(c, ink(0.8), 0.45);
    for (const k of [0, 1, 2]) {
      line(c, 'rgba(190,170,130,1)', 0.45, [-3.6 + k * 0.9, -27.2 + k * 0.3], [-3 + k * 1.3, -31.6 + k * 0.5]);
      dot(c, -2.9 + k * 1.3, -32 + k * 0.5, 0.62, k % 2 ? 'rgba(236,232,222,1)' : 'rgba(178,60,48,1)');
    }
  }
  if (look.pack) {
    // a pack as big as the back that bears it
    c.fillStyle = css(look.pack);
    shape(c, [[-8.4, -10], [-9.6, -20, -7, -27.4], [-1, -30, 5.4, -27.4], [7.2, -20, 6.4, -10], [-1, -7.8, -8.4, -10]]);
    c.fill();
    stroke(c, css(mix(look.pack, CLOTH_INK, 0.7)), 0.6);
    line(c, css(deep(look.pack, 0.5)), 0.5, [-8.6, -21], [-1, -18.6, 6.6, -21]);
    line(c, css(deep(look.pack, 0.5)), 0.5, [-8.8, -15], [-1, -12.6, 6.8, -15]);
  }
}

function tail(c, t) {
  // the white tail of 胡三娘, tipped with cream
  for (const [w, col] of [[7.6, css([150, 150, 160])], [6.4, css([252, 250, 246])]]) {
    c.lineCap = 'round';
    c.strokeStyle = col;
    for (let k = 0; k <= 9; k++) {
      const q = k / 9;
      const a = Math.sin(t * 1.8 + q * 2.2) * 1.8 * q;
      dot(c, -3 - 12.5 * Math.sin(q * 1.75), -7.5 - 15 * q * q + a, (w / 2) * (0.45 + 1.15 * Math.sin(Math.PI * Math.min(1, 0.18 + q * 0.82))), col);
    }
  }
  line(c, 'rgba(170,168,178,0.8)', 0.4, [-9, -8.5], [-15, -13, -14.4, -20]);
}

// ── whole people ──

/** Where the hands are, standing: by the sides, joined before them, behind the back. */
function handsOf(look, { t, moving, ph, hurt }) {
  if (hurt) return { near: [8.5 + hurt * 3, -20 - hurt * 5], far: [-8.5 - hurt * 3, -19 - hurt * 6] };
  if (moving) return { near: [5.4 - ph * 2.6, -12.4 - Math.abs(ph) * 0.8], far: [-5.4 - ph * 2.2, -12.4 - Math.abs(ph) * 0.8] };
  const q = Math.sin(t * 1.6) * 0.25;
  const st = look.stance || (look.fem ? 'front' : 'side');
  if (st === 'front') return { near: [1.5, -15.4 + q], far: [-0.5, -15 + q], joined: true };
  if (st === 'pray') return { near: [5.9, -11.6 + q], far: [-0.2, -19 + q] };
  if (st === 'behind') return { behind: true };
  return { near: [5.9, -11.6 + q], far: [-5.9, -11.6 + q] };
}

/**
 * Paint one standing person, facing right (turned over for the left). o: { t, moving, face, hurt 0…1, back, near, far:
 * where a hand must be ([x, y], as if facing right), lean: how far the body leans the way it faces, held: paints what
 * is in the near hand (over the body, under that hand), behind: …that is behind the body just now, heldFar: the same
 * for the other hand }.
 */
export function paintStanding(c, look, o = {}) {
  const { t = 0, moving = false, face = 1, hurt = 0, back = false } = o;
  const P = coloursOf(look);
  const K = P.coat && !look.coatOpen ? P.coat : P.robe;
  const ph = moving ? Math.sin(t * 11) : 0;
  const bob = moving ? Math.abs(Math.sin(t * 11)) * 1.2 : 0;
  const breath = moving ? 0 : Math.sin(t * 1.6) * 0.22;
  const sway = moving ? -1.2 + Math.sin(t * 11 + 1.2) * 0.8 : Math.sin(t * 1.25) * 0.4;
  const W = look.big ? 1.2 : look.fem ? 0.86 : look.child ? 0.92 : 1;
  const hem = look.short ? -8.2 : -2;
  const wide = look.sleeve === 'wide' ? 6.4 : look.sleeve === 'narrow' || look.short ? 1.5 : look.fem ? 5 : 3.8;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.scale(face, 1);
  c.translate(0, -bob);
  if (hurt) c.rotate(-0.34 * hurt);
  if (o.lean) c.rotate(o.lean);
  const H = handsOf(look, { t, moving, ph, hurt });
  const near = o.near || (o.far && H.joined ? [5.9, -11.6] : H.near);
  const far = o.far || (o.near && H.joined ? [-5.9, -11.6] : H.far);
  const shY = -23.2 - breath;
  const drop = H.joined && !o.near && !o.far;
  const dressArm = (hand, out, extra = {}) => arm(c, look, P, K, out * 4.3 * W, shY, hand[0], hand[1], out, { wide, drop, ...extra });
  if (o.held && o.behind) o.held(c);
  c.save();
  c.translate(0, bob);
  feet(c, look, P, ph, moving, hem);
  c.restore();
  if (look.tail) tail(c, t);
  if (!back) {
    onTheBack(c, look);
    mane(c, look, P, -29.5, { t, moving, back });
  }
  const behind = H.behind && !o.near;
  if (behind && !back) {
    // hands clasped behind: only the bend of the sleeves shows at either side
    for (const out of [-1, 1]) {
      if (out > 0 && o.near) continue;
      const w = 5 * W;
      shape(c, [[out * 3, -24.4], [out * (w + 1), -24, out * (w + 2.6), -18.4], [out * (w + 2.8), -15, out * (w + 0.4), -13.2], [out * 2.6, -12.6], [out * 2.6, -20]]);
      c.fillStyle = out < 0 ? K.shade : K.base;
      c.fill();
      stroke(c, K.line, 0.6);
      fold(c, K.fold, out * (w + 1.9), -18, out * (w - 0.6), -14.4, 0.9);
    }
  }
  if (look.shawl) shawl(c, look, t, sway, true);
  robe(c, look, P, { face, sway, hem, W, back, breath });
  if (!back) over(c, look, P, { W, sway, breath });
  if (P.coat) coat(c, look, P, { sway, hem, W, back, breath });
  if (look.strap && !back) {
    // the strap of a satchel, and the satchel at the hip
    line(c, css(mix(look.strap, CLOTH_INK, 0.6)), 1.3, [3.4, -25], [0, -19, -4.2, -14.4]);
    line(c, css(look.strap), 0.8, [3.4, -25], [0, -19, -4.2, -14.4]);
    shape(c, [[-6.6, -15], [-2.9, -14.4], [-3.1, -10.4], [-5, -9.8, -6.8, -10.8]]);
    c.fillStyle = css(look.strap);
    c.fill();
    stroke(c, css(mix(look.strap, CLOTH_INK, 0.7)), 0.45);
    line(c, css(mix(look.strap, CLOTH_INK, 0.55)), 0.4, [-6.6, -13.3], [-4.8, -12.2, -3, -13]);
  }
  if (back) {
    onTheBack(c, look);
    if (behind) {
      // the hands, one holding the other, in the small of the back
      arm(c, look, P, K, 4.3 * W, shY, 0.6, -14.6, 1, { wide: wide * 0.7 });
      arm(c, look, P, K, -4.3 * W, shY, -0.4, -14.2, -1, { wide: wide * 0.7 });
    }
  }
  if (o.heldFar) o.heldFar(c);
  if (!behind || o.far) if (far && !look.empty) dressArm(far, -1, { hand: wide < 5 || moving || !!o.far });
  if (look.empty) {
    // an arm gone: that sleeve flat, tied in a knot at its end
    shape(c, [[-3 * W, -24.2], [-5.6 * W, -23.6, -6 + sway * 0.4, -17], [-4.6 + sway * 0.4, -16.6], [-3.2 * W, -19]]);
    c.fillStyle = K.shade;
    c.fill();
    stroke(c, K.line, 0.5);
    dot(c, -5.3 + sway * 0.4, -16.4, 1.2, P.trim.base);
  }
  if (o.held && !o.behind) o.held(c);
  if ((!behind || o.near) && near && !(back && H.joined && !o.near) && !(look.drape && !o.near && !back)) dressArm(near, 1, { hand: wide < 5 || moving || !!o.near });
  if (look.drape && !back) drape(c, look, { face, sway });
  if (look.beads && !back) beads(c, look);
  if (look.drape && !back && !o.far && !moving) dressArm(far, -1, { hand: true });
  if (look.fur) fur(c, look.fur, -25.4, 5.4 * W);
  if (look.shawl) shawl(c, look, t, sway, false);
  c.save();
  c.translate(back ? 0 : 0.3, -29.5 - breath * 1.4);
  headOf(c, look, P, { t, moving, back, shut: hurt > 0.2 });
  c.restore();
  if (back) mane(c, look, P, -29.5, { t, moving, back });
  else if (look.hair === 'long') {
    // a lock over the shoulder
    const q = moving ? -1.2 : Math.sin(t * 1.3) * 0.3;
    shape(c, [[-3.3, -28], [-4.4, -23, -3.4 + q, -17.6], [-2.3 + q * 0.8, -20], [-1.9, -24, -2.1, -27]]);
    c.fillStyle = P.hair;
    c.fill();
    stroke(c, P.hairLine, 0.35);
    line(c, P.hairLight, 0.35, [-2.8, -26], [-3.3, -23, -3 + q * 0.7, -20]);
  }
  if (!moving && !hurt && !o.near && !back) holding(c, look, P, t);
  c.restore();
}

function shawl(c, look, t, sway, behind) {
  const S = look.shawl;
  const w = Math.sin(t * 1.7) * 0.8;
  if (behind) {
    shape(c, [[-5, -22], [-9.5, -18, -9 + sway * 1.5, -10], [-9.6 + sway * 2, -5, -12 + sway * 2.4 + w, -1.5], [-8.8 + sway * 2 + w, -1], [-7 + sway * 1.5, -6, -6.6, -12], [-6, -18, -4, -20]]);
    c.fillStyle = css(deep(S, 0.18), 0.85);
    c.fill();
    stroke(c, css(mix(S, CLOTH_INK, 0.55), 0.7), 0.35);
  } else {
    shape(c, [[5, -22.4], [8.6, -19, 7.6 + sway * 0.5, -12], [7.4 + sway, -6, 9.2 + sway * 1.6 + w, -1.6], [6.6 + sway * 1.5 + w, -1.4], [5.2 + sway, -7, 5.4, -13], [5.8, -18, 3.6, -20.6]]);
    c.fillStyle = css(S, 0.82);
    c.fill();
    stroke(c, css(mix(S, CLOTH_INK, 0.55), 0.7), 0.35);
  }
}

/** What they carry about with them, in the hand they lead with, while they only stand. */
function holding(c, look, P, t) {
  if (look.cane) {
    line(c, ink(0.85), 1.9, [8.2, 0.2], [7.7, -12, 8.4, -23]);
    line(c, 'rgba(128,88,56,1)', 1.2, [8.2, 0.2], [7.7, -12, 8.4, -23]);
    line(c, ink(0.85), 2, [8.4, -23], [9.6, -25.4, 7.4, -26]);
    line(c, 'rgba(142,98,62,1)', 1.2, [8.4, -23], [9.6, -25.4, 7.4, -26]);
    dot(c, 7.9, -13.6, 1.35, P.skin);
  }
  if (look.lamp) {
    // the glass of the lighthouse's lamp, which he is always wiping
    const g = c.createRadialGradient(8, -14, 0, 8, -14, 9);
    g.addColorStop(0, 'rgba(255,224,150,0.8)');
    g.addColorStop(1, 'rgba(255,214,130,0)');
    c.fillStyle = g;
    c.fillRect(-1, -23, 18, 18);
    c.fillStyle = 'rgba(252,240,204,0.97)';
    c.beginPath();
    c.ellipse(8, -14, 2.5, 3.3, 0, 0, TAU);
    c.fill();
    stroke(c, ink(0.75), 0.5);
    line(c, 'rgba(150,112,60,1)', 1.2, [6.3, -11], [9.7, -11]);
    line(c, 'rgba(150,112,60,1)', 1, [6.8, -17.1], [9.2, -17.1]);
  }
  if (look.fan) {
    // an open fan before the chest
    const [x, y] = [5.6, -16.4];
    const a0 = -2.5 + Math.sin(t * 2.2) * 0.08;
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, 7, a0, a0 + 1.9);
    c.closePath();
    c.fillStyle = 'rgba(246,240,224,1)';
    c.fill();
    stroke(c, ink(0.7), 0.4);
    for (let k = 1; k < 6; k++) line(c, 'rgba(120,96,70,0.55)', 0.25, [x, y], [x + Math.cos(a0 + (1.9 * k) / 6) * 7, y + Math.sin(a0 + (1.9 * k) / 6) * 7]);
    c.beginPath();
    c.arc(x, y, 4.6, a0 + 0.5, a0 + 1.3);
    stroke(c, css(look.trim), 0.7);
    dot(c, x, y, 1.2, P.skin);
  }
  if (look.whisk) {
    line(c, 'rgba(112,74,48,1)', 0.9, [5, -12], [8.2, -19.5]);
    c.strokeStyle = 'rgba(250,250,246,0.97)';
    c.lineWidth = 0.55;
    c.beginPath();
    const w = Math.sin(t * 1.4) * 0.6;
    for (let i = 0; i < 9; i++) {
      c.moveTo(8.2, -19.5);
      c.quadraticCurveTo(11 + i * 0.25, -19 + i * 0.2, 9 + i * 0.42 + w, -8 - (i % 3));
    }
    c.stroke();
    line(c, 'rgba(150,150,150,0.5)', 0.3, [8.4, -19], [11.6, -18, 10.8 + w, -9]);
  }
  if (look.snake) {
    // 阿蘿's green snake about her wrist, its head up
    const w = Math.sin(t * 1.9) * 0.6;
    for (const [lw, col] of [[1.7, 'rgba(24,60,44,1)'], [1, 'rgba(92,178,112,1)']]) line(c, col, lw, [3.4, -14.8], [5.6, -16.6, 3.8, -17.4], [2.6, -18.2, 4.6, -19.4], [6 + w * 0.5, -20.2, 6.2 + w, -21.6]);
    dot(c, 6.4 + w, -21.9, 0.85, 'rgba(92,178,112,1)');
  }
  if (look.basket) {
    c.fillStyle = 'rgba(176,136,82,1)';
    shape(c, [[3.6, -10.6], [4.2, -5.8], [8, -5.4, 10.6, -6.2], [11.4, -10.8]]);
    c.fill();
    stroke(c, ink(0.7), 0.5);
    line(c, 'rgba(120,86,50,0.9)', 0.35, [4, -8], [11, -8.4]);
    line(c, 'rgba(120,86,50,1)', 0.7, [4, -10.8], [7.4, -17, 11, -11]);
    for (const [x, y, col] of [[5.6, -11.2, [96, 140, 84]], [7.6, -11.6, [150, 170, 90]], [9.4, -11.2, [196, 96, 74]]]) dot(c, x, y, 1.2, css(col));
  }
}

/** Seated cross-legged. o: { t, face, near, far, held, calm }. */
export function paintSeated(c, look, o = {}) {
  const { t = 0, face = 1 } = o;
  const P = coloursOf(look);
  const K = P.coat || P.robe;
  const b = Math.sin(t * 1.3) * 0.45;
  const W = look.big ? 1.15 : look.fem ? 0.9 : 1;
  const top = -16.4 - b;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.scale(face, 1);
  if (look.tail) tail(c, t);
  mane(c, look, P, top - 4.2, { t, moving: false, back: false });
  // the lap: knees out to either side, the skirt of the robe spread over them
  const lap = [[-11.4 * W, 0.2], [-13 * W, -3.6, -8.6 * W, -5.6], [-4.4 * W, -7.8, -3.8, -9], [3.8, -9], [4.6 * W, -7.8, 8.8 * W, -5.6], [13 * W, -3.4, 11.6 * W, 0.2], [6, 1.4, 0, 0.9], [-6, 1.6, -11.4 * W, 0.2]];
  const S = P.skirt || P.robe;
  shape(c, lap);
  c.fillStyle = S.base;
  c.fill();
  c.save();
  c.clip();
  shape(c, [[-14, -9], [-3, -9], [-4, -3, -5, 2], [-14, 2]]);
  c.fillStyle = S.shade;
  c.fill();
  fold(c, S.fold, -2, -8.4, -7.4, 0.6, 1.4, -1);
  fold(c, S.fold, 1.6, -8.4, 7, 0.8, 1.3, 1);
  fold(c, S.light, 3.4, -8, 10, -1.2, 1.2, 1);
  c.strokeStyle = P.trim.base;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(-13 * W, -0.2);
  c.quadraticCurveTo(-6, 1.2, 0, 0.5);
  c.quadraticCurveTo(6, 1, 13 * W, -0.2);
  c.stroke();
  c.restore();
  shape(c, lap);
  stroke(c, S.line, 0.55);
  // the trunk
  const trunk = [[-2.4, top], [-4.6 * W, top + 0.6, -5 * W, top + 2.6], [-4.7 * W, top + 6, -4.2 * W, -7.6], [0, -6.6, 4.2 * W, -7.6], [4.7 * W, top + 6, 5 * W, top + 2.6], [4.6 * W, top + 0.6, 2.8, top]];
  shape(c, trunk);
  c.fillStyle = P.robe.base;
  c.fill();
  c.save();
  c.clip();
  shape(c, [[-9, top - 2], [-2.4, top - 2], [-3, top + 5, -2.2, -6], [-9, -6]]);
  c.fillStyle = P.robe.shade;
  c.fill();
  const m = face;
  c.lineCap = 'butt';
  line(c, P.inner.base, 3.2, [-2.6 * m, top - 0.6], [0.4 * m, top + 4]);
  line(c, P.inner.base, 3.2, [2.9 * m, top - 0.6], [-0.8 * m, top + 4.8]);
  line(c, P.trim.base, 1.4, [-3.4 * m, top - 0.4], [0.6 * m, top + 5.4]);
  line(c, P.trim.line, 2.3, [3.8 * m, top - 0.4], [1.5 * m, top + 4, -3.6 * m, -7.4]);
  line(c, P.trim.base, 1.5, [3.8 * m, top - 0.4], [1.5 * m, top + 4, -3.6 * m, -7.4]);
  c.restore();
  shape(c, trunk);
  stroke(c, P.robe.line, 0.5);
  if (P.coat) {
    for (const s of [-1, 1]) {
      shape(c, [[s * 2.8, top], [s * 5.4 * W, top + 0.6, s * 5.8 * W, top + 3], [s * 6.4 * W, -6, s * 10.6 * W, -0.6], [s * 7, 0.8, s * 5.2, -0.6], [s * 3.4, -6, s * 3, top + 6]]);
      c.fillStyle = s < 0 ? P.coat.shade : P.coat.base;
      c.fill();
      stroke(c, P.coat.line, 0.6);
    }
  }
  // the sleeves, meeting in the lap (or where they are told)
  const wide = look.sleeve === 'narrow' || look.short ? 1.8 : look.sleeve === 'wide' ? 5 : 3.8;
  const far = o.far || [-0.8, -6.4 - b * 0.4];
  const near = o.near || [1.2, -6.8 - b * 0.4];
  arm(c, look, P, K, -4.3 * W, top + 2.4, far[0], far[1], -1, { wide: wide * 0.8, hand: true });
  if (o.held) o.held(c);
  if (!look.empty) arm(c, look, P, K, 4.3 * W, top + 2.4, near[0], near[1], 1, { wide, hand: true });
  if (look.fur) fur(c, look.fur, top + 0.2, 5.4 * W);
  c.save();
  c.translate(0.4, top - 4);
  headOf(c, look, P, { t, calm: !!o.calm });
  c.restore();
  if (look.hair === 'long') {
    shape(c, [[-3.2, top - 2.4], [-4.2, top + 2, -3.3, top + 7.6], [-2.2, top + 5], [-1.9, top + 1, -2.1, top - 1.6]]);
    c.fillStyle = P.hair;
    c.fill();
    stroke(c, P.hairLine, 0.35);
  }
  c.restore();
}

/** On both knees, bowed (over someone, or to someone). */
export function paintKneeling(c, look, o = {}) {
  const { t = 0, face = 1 } = o;
  const P = coloursOf(look);
  const bow = 1.4 + Math.sin(t * 2) * 0.8;
  const W = look.big ? 1.15 : 1;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.scale(face, 1);
  const S = P.skirt || P.robe;
  // from the side: heels under, the back a long bend, the head forward
  const pts = [[-9.6 * W, 0.2], [-11, -3.4, -8, -5.8], [-6.4, -11, -3.4, -14.4 + bow * 0.3], [0.6, -17.2 + bow * 0.6, 3.6, -14.2 + bow], [4.4, -9, 4.2, -5], [6.6, -3.4, 7.2 * W, 0.2], [-1, 1.4, -9.6 * W, 0.2]];
  shape(c, pts);
  c.fillStyle = S.base;
  c.fill();
  c.save();
  c.clip();
  if (P.skirt) {
    c.fillStyle = P.robe.base;
    c.fillRect(-14, -20, 30, 12.5);
  }
  shape(c, [[-13, 2], [-12, -8, -4, -16], [-4, -9, -5.4, 2]]);
  c.fillStyle = S.shade;
  c.fill();
  fold(c, S.fold, -1, -8, -4.6, 0.8, 1.3, -0.8);
  fold(c, S.fold, 1.4, -8, 3.6, 0.8, 1.1, 0.6);
  line(c, P.trim.base, 2, [-5.6, -8.6], [-0.6, -7, 4.6, -8.2]);
  line(c, P.trim.base, 1.4, [-10 * W, 0], [-1, 1, 7.4 * W, 0]);
  c.restore();
  shape(c, pts);
  stroke(c, S.line, 0.7);
  arm(c, look, P, P.robe, 1.6, -13 + bow * 0.6, 7, -5 + bow * 0.6, 1, { wide: look.short ? 1.4 : 3 });
  c.save();
  c.translate(4.6 + bow * 0.4, -17.6 + bow * 1.2);
  c.rotate(0.34);
  headOf(c, look, P, { t, calm: true });
  c.restore();
  c.restore();
}

/** Lying on the ground, head to the side they face. */
export function paintLying(c, look, o = {}) {
  const { face = 1, t = 0 } = o;
  const P = coloursOf(look);
  const K = P.robe;
  const b = Math.sin(t * 1.1) * 0.2;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.scale(face, 1);
  // boots
  for (const y of [-1.2, 0.2]) {
    shape(c, [[-14, y - 1.2], [-17.6, y - 2.4, -17.4, y - 0.2], [-14, y + 0.6]]);
    c.fillStyle = 'rgba(44,38,42,1)';
    c.fill();
  }
  const pts = [[-14.4, 0.6], [-14.8, -2.6, -12, -3.6], [-3, -7.4 - b, 6.4, -6.2 - b], [9.6, -5.4, 9.8, -2.4], [9.8, 0.6, 7, 0.8], [-3, 1.8, -14.4, 0.6]];
  shape(c, pts);
  c.fillStyle = K.base;
  c.fill();
  c.save();
  c.clip();
  shape(c, [[-16, 2], [-15, -1, -4, -1.2], [4, -1.4, 11, -0.6], [11, 3]]);
  c.fillStyle = K.shade;
  c.fill();
  fold(c, K.fold, 0, -5.6, -11, -1.4, 1.1, 0);
  fold(c, K.light, 3, -5.8, -9, -3.4, 0.8, 0);
  line(c, P.trim.base, 2, [-1.6, -7.6], [-0.6, -3, -1.4, 2]);
  c.restore();
  shape(c, pts);
  stroke(c, K.line, 0.7);
  arm(c, look, P, K, 5.4, -4.2, 0.6, 0, -1, { wide: 1.6 });
  c.save();
  c.translate(13, -3.6);
  c.rotate(1.25);
  headOf(c, look, P, { shut: true, t });
  c.restore();
  c.restore();
}

/** (3.0) 鮫人: sitting up on the rock, the hair loose, the tail curled round before her, its fin stirring. */
export function paintMerfolk(c, look, o = {}) {
  const { t = 0, face = 1, moving = false } = o;
  const P = coloursOf(look);
  const K = P.robe;
  const wag = Math.sin(t * (moving ? 6 : 1.7)) * 2.2;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.scale(face, 1);
  mane(c, look, P, -28.5, { t, moving: false, back: false });
  // the fin, two leaves of it
  c.save();
  c.translate(20.5, -4.6 + wag * 0.5);
  c.rotate(-0.35 + wag * 0.08);
  for (const [up, col] of [[-1, P.trim.base], [1, P.trim.shade]]) {
    shape(c, [[-1, 0], [5, up * 6 - 1.5, 11, up * 7 - 1.5], [8.4, up * 3 - 0.4, 6.4, up * 0.4], [2, up * 0.8, -1, 0]]);
    c.fillStyle = col;
    c.fill();
    stroke(c, P.trim.line, 0.45);
    for (const q of [0.35, 0.65]) line(c, P.trim.fold, 0.3, [0.6, up * 0.4], [5, up * (6 * q), 8.6, up * 7 * q - 1]);
  }
  c.restore();
  // the tail: thick at the hip, round to the front, tapering to the fin
  const pts = [[-3, -9], [7, -7.5], [14, -3.4], [20.5, -4.4 + wag * 0.5]];
  const along = (q) => {
    const m = 1 - q;
    return [0, 1].map((k) => m * m * m * pts[0][k] + 3 * m * m * q * pts[1][k] + 3 * m * q * q * pts[2][k] + q * q * q * pts[3][k]);
  };
  const upper = [];
  const lower = [];
  for (let i = 0; i <= 18; i++) {
    const q = i / 18;
    const [x, y] = along(q);
    const r = 5.8 * (1 - q) ** 0.9 + 1.2;
    upper.push([x + r * 0.1, y - r]);
    lower.unshift([x - r * 0.1, Math.min(0.6, y + r)]);
  }
  const body = [[-8.6, -5], ...upper, ...lower];
  shape(c, body);
  c.fillStyle = K.base;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = K.shade;
  shape(c, [[-10, -1.5], [6, -4.4, 13, -0.8], [19, -1.6, 22, -2.6], [22, 4], [-10, 4]]);
  c.fill();
  // scales, and the light along the back of it
  c.strokeStyle = css(mix(look.trim, look.robe, 0.25), 0.8);
  c.lineWidth = 0.4;
  c.beginPath();
  for (let j = 0; j < 6; j++) {
    for (let i = 0; i < 12; i++) {
      const x = -8 + i * 2.5 + (j % 2) * 1.25;
      const y = -14 + j * 2.5;
      c.moveTo(x - 1.2, y);
      c.quadraticCurveTo(x, y + 2.2, x + 1.2, y);
    }
  }
  c.stroke();
  c.restore();
  shape(c, upper, false);
  stroke(c, css(pale(look.trim, 0.4), 0.55), 0.6);
  shape(c, body);
  stroke(c, K.line, 0.55);
  // the arms: one leaning back on the rock, one in her lap
  const bare = (sx, sy, ex, ey, hx, hy) => {
    line(c, P.skinLine, 2.7, [sx, sy], [ex, ey, hx, hy]);
    line(c, P.skin, 1.9, [sx, sy], [ex, ey, hx, hy]);
  };
  bare(-3.6, -22.4, -8.4, -17, -8, -7.6);
  // above the hip: a shift the colour of deep water
  const shift = [[-2.2, -25], [-4.2, -24.4, -4.4, -22], [-3.6, -18, -4.4, -14], [-5.6, -10, -6, -8.4], [0, -6.6, 5.2, -8.4], [4.6, -12, 3.6, -15], [3.8, -19, 4.3, -22], [4, -24.4, 2.6, -25]];
  shape(c, shift);
  c.fillStyle = K.base;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = K.shade;
  shape(c, [[-8, -26], [-1.8, -26], [-1.6, -16, -3, -6], [-9, -6]]);
  c.fill();
  c.fillStyle = P.skin;
  shape(c, [[-3, -26], [0.4, -20.4, 3.2, -26]]);
  c.fill();
  line(c, P.trim.base, 1.2, [-3.2, -25.4], [0.4, -19.8, 3.4, -25.4]);
  line(c, P.trim.base, 1.3, [-6.4, -9], [0, -7.2, 5.6, -9]);
  c.restore();
  shape(c, shift);
  stroke(c, K.line, 0.5);
  // a string of pearls
  for (let k = 0; k < 6; k++) dot(c, -1.9 + k * 0.9, -21.6 + Math.sin((k / 5) * Math.PI) * 1.7, 0.42, 'rgba(250,250,246,1)');
  bare(3.8, -22.4, 7.4, -17, 4.6, -12.6);
  c.save();
  c.translate(0.3, -28.9);
  headOf(c, look, P, { t });
  c.restore();
  const q = Math.sin(t * 1.3) * 0.5;
  shape(c, [[-3.1, -27.6], [-4.8, -21, -3.6 + q, -13.4], [-2 + q * 0.8, -17], [-1.6, -23, -1.9, -26.6]]);
  c.fillStyle = P.hair;
  c.fill();
  stroke(c, P.hairLine, 0.35);
  line(c, P.hairLight, 0.4, [-2.8, -25], [-3.6, -20, -3.2 + q * 0.7, -16]);
  c.restore();
}
