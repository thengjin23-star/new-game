// 燭陰 (3.0「天傾」, docs/3.0天傾做法.md 第三節): over 天傾 there is no sun. The light is an eye's, in the rock of a
// canyon far in the west (geo.js LAMP): 「其瞑乃晦，其視乃明」. It comes along the ground, from where the eye is to
// where you are, low and red; it opens and it is day, it shuts and it is night, and there is nothing in between to
// speak of. By day it blinks now and then. And it breathes: 「吹為冬，呼為夏」 (world/weather.js).
//
// What the views ask: how dark it is now (explore.js darkOf), and where the light comes from (lightOf). What the
// world asks: is it dark (isDark) — there are things there that only come out when it is.
//
// A blink is live only (nothing of it is saved): seconds of walking, not hours of the world. First a long sigh; four
// seconds later it is dark, for about ten; then it opens its eye again. None comes while you fight, read, sit in
// seclusion, or are inside the pillar; one already begun runs its course.

import { LAMP, POCKETS } from './geo.js';
import { hash2 } from './noise.js';

/** The hours its eye opens and shuts (as day and night fall everywhere: explore.js isNight), and how quickly: a quarter of an hour. */
const OPENS = 5;
const SHUTS = 19.5;
const LID = 0.25;

/** Blinks. every: seconds of walking between them; sigh: how long before; droop: how far the lid sinks in it; shut: how long it is dark; lid: how fast the lid moves. */
export const BLINK = { every: [70, 130], first: 45, sigh: 4, droop: 0.2, shut: 10, lid: 0.7, still: 0.3 };

/** Is this the eye's country? */
export const underEye = () => !!LAMP;

/** What the player chose (kept on this device: ui/app.js): how dark a blink gets. off: it does not blink. */
let mode = 'full';
export const BLINK_MODES = [['full', '全黑'], ['soft', '淡一點'], ['off', '關掉']];
export function setBlinkMode(m) {
  mode = BLINK_MODES.some(([id]) => id === m) ? m : 'full';
}
export const blinkMode = () => mode;

const smooth = (t) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

/** How wide the eye is open by the hour alone: 0 shut, 1 open. */
export function lidAt(tod) {
  const t = ((tod % 24) + 24) % 24;
  return Math.min(smooth((t - OPENS + LID / 2) / LID), smooth((SHUTS + LID / 2 - t) / LID));
}

// ── the blink ──

const live = new WeakMap();

/** Its blink, for this life: { phase: 'open' | 'sigh' | 'shut', t: seconds into it, wait: seconds to the next, n: how many so far }. */
export function blinkOf(s) {
  let b = live.get(s);
  if (!b) live.set(s, (b = { phase: 'open', t: 0, wait: BLINK.first, n: 0 }));
  return b;
}

/** Could it blink now? (by day, out in the open, and not turned off) */
const canBlink = (s) => !!LAMP && mode !== 'off' && s.tod >= OPENS + 0.6 && s.tod < SHUTS - 0.8 && !POCKETS[s.player?.loc];

/**
 * Its eye over the next dt seconds of the world. now: { moving, fight }. Returns what began, if anything: 'sigh' (it
 * is about to), 'shut' (dark), 'open' (light again).
 */
export function stepBlink(s, dt, { moving = true, fight = false } = {}) {
  if (!LAMP) return null;
  const b = blinkOf(s);
  if (b.phase === 'open') {
    if (!canBlink(s) || fight) return null;
    b.wait -= dt * (moving ? 1 : BLINK.still);
    if (b.wait > 0) return null;
    b.phase = 'sigh';
    b.t = 0;
    return 'sigh';
  }
  b.t += dt;
  if (b.phase === 'sigh') {
    // (a fight begun in the meantime: not now — soon after it)
    if (fight || !canBlink(s)) {
      b.phase = 'open';
      b.wait = 6;
      return null;
    }
    if (b.t < BLINK.sigh) return null;
    b.phase = 'shut';
    b.t = 0;
    return 'shut';
  }
  if (b.t < BLINK.shut) return null;
  b.phase = 'open';
  b.t = 0;
  b.n++;
  const [least, most] = BLINK.every;
  b.wait = least + (most - least) * hash2((s.seed | 0) & 0xffff, b.n, 3001);
  return 'open';
}

/** The lid in a blink: 1 open, 0 shut. (While it sighs it is already heavy: the light goes down a little, for whoever plays with the sound off.) */
function blinkLid(s) {
  const b = live.get(s);
  if (!b || b.phase === 'open' || mode === 'off') return 1;
  if (b.phase === 'sigh') return 1 - BLINK.droop * smooth(b.t / BLINK.sigh);
  return Math.max((1 - BLINK.droop) * (1 - smooth(b.t / BLINK.lid)), smooth((b.t - (BLINK.shut - BLINK.lid)) / BLINK.lid));
}

/** How wide its eye is open now (0..1). */
export const eyeLid = (s) => lidAt(s.tod ?? 12) * blinkLid(s);

/** Inside the pillar (a pocket of this map) no light of its comes. */
const inside = (s) => !!POCKETS[s.player?.loc];

/** How dark it is here to see (0..1), over the eye's country: explore.js darkOf. */
export function eyeDark(s) {
  if (inside(s)) return 0.86;
  const night = 1 - lidAt(s.tod ?? 12);
  const blink = (1 - blinkLid(s)) * (mode === 'soft' ? 0.55 : 1);
  return Math.max(night, blink);
}

/** Is it dark, for what only comes out in the dark? (night, a blink, inside the pillar) */
export function isDark(s) {
  if (!LAMP) return false;
  return inside(s) || eyeLid(s) < 0.4;
}

/** Is a spot under one of the holes eaten in the sky (蠹穴)? It is always dark there. */
export function inHole(x, y) {
  return !!LAMP?.holes?.some(([hx, hy, r]) => Math.hypot(x - hx, y - hy) < r * 0.92);
}

// ── where the light comes from ──

/** From a spot, which way the light goes on past it (along the ground: a unit step), and how far off the eye is. */
export function awayFrom(x, y) {
  const dx = x - LAMP.at[0];
  const dy = y - LAMP.at[1];
  const d = Math.hypot(dx, dy) || 1;
  return { x: dx / d, y: dy / d, d };
}

/** The light where you are: which way it comes from ([x, up, y], of length one) and how much of it there is. */
export function lightOf(s) {
  const w = s.world || { x: 0, y: 0 };
  const a = awayFrom(w.x, w.y);
  // (low over the ground from afar; close under it, from above)
  const el = Math.max(0.22, Math.min(0.9, Math.atan2(LAMP.high, a.d)));
  return { dir: [-a.x * Math.cos(el), Math.sin(el), -a.y * Math.cos(el)], lid: eyeLid(s), inside: inside(s) };
}
