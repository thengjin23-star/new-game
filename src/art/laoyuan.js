// (3.2) 老黿, the old soft-shelled turtle of 雲夢大澤 (content/foes.js lao_yuan; content/events/huashen.js): how far its neck is
// out from one moment to the next, the same in the round (gl/gaits.js) and flat; and how it is painted flat — as wide as a
// cart, hardly a hump to it, moss on its back and a willow no higher than your hand.

import { BEAST_MOVES } from '../content/moves.js';
import { INK, rgba } from './ink.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const eased = (k) => k * k * (3 - 2 * k);
const lerp = (a, b, k) => a + (b - a) * k;

/**
 * Its neck, st seconds after it has struck: 1, out at once, and out still as long as it stands there (rec: how long that is,
 * all told — as long as it has you by the teeth); then back.
 */
export const neckOut = (st, rec = BEAST_MOVES.yuan_bite.recover) => (1 - (1 - clamp(st * 11)) ** 3) * eased(clamp((rec - st) / 0.5));
/** …and drawn into the shell, as it gathers itself to strike (p: 0…1). */
export const neckIn = (p) => eased(clamp(p / 0.45));

/** How it holds itself flat, by what it is doing (b: the beast): { neck: −1 in the shell … 0 … 1 out, shut: 0…1, spin: how far round }. */
export function yuanPose(b, now) {
  const M = BEAST_MOVES[b.state === 'recover' ? b.last : b.move];
  if (b.state === 'yield' || b.state === 'leave' || b.state === 'dead') return { neck: -0.8 };
  if (M?.fx === 'snap') {
    if (b.state === 'windup') return { neck: -0.9 * neckIn(b.st / (b.wind || M.windup)) };
    if (b.state === 'recover') return { neck: neckOut(b.st, b.rec || M.recover) };
  }
  if (M?.fx === 'spin') {
    if (b.state === 'windup') return { shut: clamp((b.st / (b.wind || M.windup)) * 2.4), spin: now * 15 };
    if (b.state === 'leap') return { shut: 1, spin: now * 20 };
    if (b.state === 'recover') return { shut: 1 - eased(clamp((b.st / (b.rec || M.recover) - 0.25) / 0.45)), spin: 0 };
  }
  return {};
}
/** Lying by its flower, a stone among stones. */
export const LYING = { neck: -0.35, shut: 0.7, lies: true };

const SHELL = [84, 88, 62];
const SHELL_LIT = [122, 124, 88];
const SHELL_DARK = [48, 52, 40];
const SKIRT = [134, 130, 98];
const SKIN = [92, 94, 74];
const SKIN_DARK = [56, 58, 48];
const MOSS = [96, 132, 70];
const WILLOW = [142, 172, 92];

/** Foot at (0, 0), its head to the right. */
export function laoYuan(ctx, t, moving, { neck = 0, shut = 0, spin = 0, lies = false } = {}) {
  const ph = moving && !shut ? Math.sin(t * 4.2) * 2.4 : 0;
  const breath = Math.sin(t * 1.1) * 0.5;
  const low = 3.4 * shut;
  ctx.save();
  ctx.translate(0, low);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // feet like spades, the claws in front
  const leg = 1 - shut;
  if (leg > 0.05) for (const [x, y, sg] of [[-25, -5, 1], [-14, -2, -1], [17, -2, 1], [28, -5, -1]]) {
    const far = y < -3;
    ctx.fillStyle = rgba(far ? SKIN_DARK : SKIN, 1);
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(lerp(x * 0.7, x, leg) + ph * sg, y - 1, 8 * leg, 4.2 * leg, x > 0 ? 0.2 : -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!far) for (const k of [-1, 0, 1]) {
      const cx = x + ph * sg + 5.5 * leg;
      ctx.beginPath();
      ctx.moveTo(cx, y + k * 1.7);
      ctx.lineTo(cx + 3.6 * leg, y + 0.8 + k * 2);
      ctx.stroke();
    }
  }
  // the neck and the head, before the shell goes over the root of it
  const inside = clamp(Math.max(-neck, shut * 1.05));
  const n = neck > 0 ? neck : 0;
  const sway = neck ? 0 : Math.sin(t * 1.2) * 1.4;
  // (lying: along the ground; struck out: level, as long again as its back)
  const hx = lerp(lerp(47, 27, inside), 72, n);
  const hy = (lies ? -6.5 : lerp(lerp(-23, -9, inside), -17, n)) + sway;
  const line = (w, c) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(24, -10);
    ctx.quadraticCurveTo(lerp(36, 50, n), lerp(lerp(-9, -8, inside), -11, n), hx - 2, hy + 1);
    ctx.stroke();
  };
  if (inside < 0.95) {
    line(10.4, rgba(INK, 0.85));
    line(8.8, rgba(SKIN, 1));
    // (loose folds where it goes in)
    ctx.strokeStyle = rgba(SKIN_DARK, 0.7);
    ctx.lineWidth = 0.9;
    for (let k = 0; k < 4; k++) {
      const u = 0.25 + k * 0.17;
      const x = lerp(25, hx, u);
      const y = lerp(-10, hy, u * u);
      ctx.beginPath();
      ctx.moveTo(x - 1, y - 3.8);
      ctx.quadraticCurveTo(x + 1.6, y, x - 0.6, y + 3.8);
      ctx.stroke();
    }
  }
  if (inside < 0.99 || !shut) {
    ctx.fillStyle = rgba(SKIN, 1);
    ctx.strokeStyle = rgba(INK, 0.9);
    ctx.lineWidth = 1;
    ctx.beginPath();
    // (a flat head, and the nose drawn out into a little pipe)
    ctx.moveTo(hx - 5, hy - 3.4);
    ctx.quadraticCurveTo(hx + 1, hy - 5.4, hx + 5.4, hy - 2.2);
    ctx.lineTo(hx + 9.4, hy - 1.6);
    ctx.lineTo(hx + 9.2, hy + 0.2);
    ctx.lineTo(hx + 5.6, hy + 1);
    ctx.quadraticCurveTo(hx + 3, hy + 4.2, hx - 4, hy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // the mouth: wide
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(hx + 7.4, hy + 0.5);
    ctx.quadraticCurveTo(hx + 2, hy + 1.8, hx - 2.4, hy + 1);
    ctx.stroke();
    ctx.fillStyle = 'rgba(232,196,88,1)';
    ctx.beginPath();
    ctx.arc(hx + 2.4, hy - 2.1, 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(INK, 1);
    ctx.fillRect(hx + 2.1, hy - 2.9, 0.7, 1.7);
  }
  // the shell: low, leathery, a soft skirt all round
  const dome = (rx, ry, y, c) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(-2, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  dome(37.5, 11.4, -8.4, rgba(INK, 0.9));
  dome(36.6, 10.5, -8.4, rgba(SKIRT, 1));
  ctx.fillStyle = rgba(SHELL_DARK, 1);
  ctx.beginPath();
  ctx.ellipse(-2, -10, 31.5, 14.6 + breath, 0, Math.PI, 0);
  ctx.quadraticCurveTo(-2, 1.5, -33.5, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = rgba(SHELL, 1);
  ctx.beginPath();
  ctx.ellipse(-3, -13, 27.5, 10.8 + breath, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba(SHELL_LIT, 0.62);
  ctx.beginPath();
  ctx.ellipse(-9, -17, 15, 5, -0.12, 0, Math.PI * 2);
  ctx.fill();
  // what grows on it goes round with it
  const on = (a, r) => [-3 + Math.cos(a + spin) * 24 * r, -13 - breath * 0.5 + Math.sin(a + spin) * 8.6 * r];
  for (let k = 0; k < 9; k++) {
    const [x, y] = on(k * 2.4, 0.35 + ((k * 0.37) % 1) * 0.6);
    ctx.fillStyle = rgba(k % 3 ? MOSS : [122, 150, 84], 0.75);
    ctx.beginPath();
    ctx.ellipse(x, y, 3.4 + (k % 3), 1.5 + (k % 2) * 0.5, 0.1 * (k % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = rgba(SHELL_DARK, 0.6);
  ctx.lineWidth = 0.8;
  for (let k = 0; k < 5; k++) {
    const [x0, y0] = on(k * 1.256 + 0.4, 0.28);
    const [x1, y1] = on(k * 1.256 + 0.52, 0.94);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  // the willow
  {
    const [x, y] = on(0.7, 0.3);
    const lean = Math.sin(t * 1.3) * 1.2 - (spin ? 4 : 0);
    ctx.strokeStyle = rgba([82, 66, 48], 1);
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 1.4, y - 7, x + lean * 0.5, y - 13);
    ctx.stroke();
    ctx.lineWidth = 0.9;
    for (let k = 0; k < 7; k++) {
      const s = k - 3;
      ctx.strokeStyle = rgba(k % 2 ? WILLOW : [116, 152, 78], 0.95);
      ctx.beginPath();
      ctx.moveTo(x + lean * 0.5, y - 13);
      ctx.quadraticCurveTo(x + s * 2.2 + lean, y - 17 + Math.abs(s), x + s * 2.9 + lean * 1.4, y - 5 + Math.abs(s) * 0.6 + (k % 2) * 2);
      ctx.stroke();
    }
  }
  // the marsh still running off it
  if (!lies) {
    ctx.strokeStyle = 'rgba(150,186,196,0.6)';
    ctx.lineWidth = 0.9;
    for (let k = 0; k < 5; k++) {
      const q = (t * 0.7 + k / 5) % 1;
      const x = -30 + k * 14;
      ctx.beginPath();
      ctx.moveTo(x, -6 + q * 4);
      ctx.lineTo(x, -3.6 + q * 4);
      ctx.stroke();
    }
  }
  ctx.restore();
}
