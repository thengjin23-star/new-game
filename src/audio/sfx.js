// One-shot sounds: the page (a sheet turned, a brush, a seal), word coming
// to you (系統's 叮, a find, good news and bad), a fight (a swing, a blow
// landing, being hit, a step aside, each spell and each beast's move), your
// feet on the ground, going up and coming down. Each is a few of the
// pieces in audio/voices.js; where the thing happened sets left or right
// and how near.

import { ctx, buzz } from './engine.js';
import { pluck, bell, drum, whoosh, sweep, burst, crackle, harmonic } from './voices.js';

const t0 = () => ctx().currentTime + 0.012;
const S = (o = {}) => ({ bus: 'sfx', ...o });

const last = {};
/** At most one of these every so often (a flurry of blows is not a wall of noise). */
function every(name, secs) {
  const c = ctx();
  if (!c) return false;
  const t = c.currentTime;
  if (last[name] !== undefined && t - last[name] < secs) return false;
  last[name] = t;
  return true;
}

// ── the page ──

export function tap() {
  if (!ctx() || !every('tap', 0.05)) return;
  burst(t0(), S({ hz: 2600, q: 1.4, vel: 0.1, len: 0.012 }));
}

/** A story opens: a sheet of paper turned. */
export function page() {
  if (!ctx() || !every('page', 0.3)) return;
  const t = t0();
  whoosh(t, S({ from: 1600, to: 4600, dur: 0.24, vel: 0.13, q: 0.7, peak: 0.6 }));
  burst(t + 0.2, S({ hz: 3000, q: 0.8, vel: 0.05, len: 0.03 }));
}

export function open() {
  if (!ctx()) return;
  whoosh(t0(), S({ from: 900, to: 2800, dur: 0.18, vel: 0.09 }));
}

export function close() {
  if (!ctx()) return;
  whoosh(t0(), S({ from: 2600, to: 900, dur: 0.16, vel: 0.07 }));
}

/** A choice made: a brush stroke, and a soft note. */
export function choose() {
  if (!ctx()) return;
  const t = t0();
  whoosh(t, S({ from: 2400, to: 1200, dur: 0.12, vel: 0.08, q: 0.6 }));
  pluck('zheng', 79, t + 0.03, S({ vel: 0.22, dur: 0.4 }));
}

// ── word ──

/** 系統: 叮. */
export function ding() {
  if (!ctx() || !every('ding', 0.8)) return;
  bell('qing', 81, t0(), S({ vel: 0.5 }));
}

/** Something found: up a fifth on the 箏. */
export function find() {
  if (!ctx() || !every('find', 0.5)) return;
  const t = t0();
  pluck('zheng', 76, t, S({ vel: 0.45 }));
  pluck('zheng', 83, t + 0.13, S({ vel: 0.5 }));
}

/** Good news: three notes up. */
export function good() {
  if (!ctx() || !every('good', 0.5)) return;
  const t = t0();
  [72, 76, 79].forEach((m, k) => pluck('zheng', m, t + k * 0.09, S({ vel: 0.38 })));
}

/** Bad news: two low notes, down. */
export function bad() {
  if (!ctx() || !every('bad', 0.6)) return;
  const t = t0();
  pluck('pipa', 52, t, S({ vel: 0.45, dur: 0.5 }));
  pluck('pipa', 47, t + 0.16, S({ vel: 0.5, dur: 0.8 }));
}

/** A step up inside a realm (煉氣 two to three…). */
export function stageUp() {
  if (!ctx()) return;
  const t = t0();
  [62, 69, 74].forEach((m, k) => pluck('guqin', m, t + k * 0.14, S({ vel: 0.55 })));
  harmonic(86, t + 0.5, S({ vel: 0.6 }));
}

/** A breakthrough, made or failed. */
export function breakthrough(ok) {
  if (!ctx()) return;
  const t = t0();
  if (ok) {
    [50, 57, 62, 69, 74].forEach((m, k) => pluck('guqin', m, t + k * 0.12, S({ vel: 0.6, slide: k === 4 ? 1 : 0 })));
    bell('zhong', 50, t + 0.62, S({ vel: 0.6 }));
    harmonic(86, t + 0.8, S({ vel: 0.7 }));
    harmonic(93, t + 1.05, S({ vel: 0.5 }));
    buzz([30, 60, 30]);
  } else {
    drum('dagu', t, S({ vel: 0.7 }));
    pluck('pipa', 46, t + 0.05, S({ vel: 0.55 }));
    pluck('pipa', 47, t + 0.07, S({ vel: 0.5 }));
    buzz(90);
  }
}

// ── a fight ──

export function fightStart() {
  if (!ctx() || !every('fstart', 1)) return;
  const t = t0();
  drum('dagu', t, S({ vel: 0.75 }));
  drum('tanggu', t + 0.2, S({ vel: 0.5 }));
}

export function fightWon() {
  if (!ctx()) return;
  const t = t0();
  [69, 74, 76, 81].forEach((m, k) => pluck('zheng', m, t + k * 0.08, S({ vel: 0.42 })));
}

export function rage() {
  if (!ctx()) return;
  const t = t0();
  drum('dagu', t, S({ vel: 0.9 }));
  drum('dagu', t + 0.25, S({ vel: 0.8 }));
  buzz([40, 50, 40]);
}

export function escaped() {
  if (!ctx()) return;
  whoosh(t0(), S({ from: 500, to: 1600, dur: 0.4, vel: 0.15 }));
}

/** Something drew near you to hurt you, and it hurt (your blood). */
export function hurt(pan = 0) {
  if (!ctx() || !every('hurt', 0.09)) return;
  const t = t0();
  sweep(t, S({ from: 130, to: 48, dur: 0.13, vel: 0.6, pan }));
  burst(t, S({ type: 'lowpass', hz: 900, q: 0.7, vel: 0.35, len: 0.05, pan }));
  buzz(22);
}

/** You land a blow (crit: a ring on top; weak: softer). */
export function hit(kind = 'dmg', pan = 0, near = 1) {
  if (!ctx() || !every('hit', 0.045)) return;
  const t = t0();
  const v = (kind === 'crit' ? 0.62 : kind === 'heavy' ? 0.58 : kind === 'weak' ? 0.3 : 0.45) * near;
  sweep(t, S({ from: kind === 'heavy' ? 140 : 175, to: kind === 'heavy' ? 46 : 62, dur: kind === 'heavy' ? 0.13 : 0.09, vel: v, pan }));
  burst(t, S({ hz: 2300, q: 0.9, vel: v * 0.45, len: 0.016, pan }));
  // the heavy third of a run: a thud under it
  if (kind === 'heavy') {
    burst(t, S({ type: 'lowpass', hz: 380, q: 0.7, vel: v * 0.6, len: 0.09, pan }));
    buzz(14);
  }
  if (kind === 'crit') {
    bell('qing', 93, t + 0.01, S({ vel: 0.25, pan }));
    buzz(10);
  }
}

export function dodge(pan = 0) {
  if (!ctx() || !every('dodge', 0.12)) return;
  whoosh(t0(), S({ from: 2200, to: 600, dur: 0.2, vel: 0.16, pan }));
}

export function block(pan = 0) {
  if (!ctx() || !every('block', 0.1)) return;
  const t = t0();
  bell('qing', 86, t, S({ vel: 0.32, pan }));
  burst(t, S({ hz: 3200, q: 2, vel: 0.2, len: 0.02, pan }));
}

export function heal() {
  if (!ctx() || !every('heal', 1.2)) return;
  const t = t0();
  pluck('zheng', 83, t, S({ vel: 0.25 }));
  harmonic(91, t + 0.08, S({ vel: 0.35 }));
}

export function pill() {
  if (!ctx()) return;
  const t = t0();
  sweep(t, S({ from: 300, to: 620, dur: 0.08, vel: 0.2, type: 'sine' }));
  bell('chime', 88, t + 0.1, S({ vel: 0.5 }));
}

export function talisman() {
  if (!ctx()) return;
  const t = t0();
  crackle(t, S({ dur: 0.45, count: 16, vel: 0.28 }));
  whoosh(t + 0.05, S({ from: 400, to: 1800, dur: 0.3, vel: 0.16 }));
}

/** (3.2) 脈望 (world/maiwang.js): 'tick', once round on the stone; 'stiff', the light has it; 'off', and it is away again. */
export function mai(what, pan = 0, near = 1) {
  if (!ctx()) return;
  const t = t0();
  const o = (x) => S({ pan, ...x });
  if (what === 'tick') {
    if (every('mai', 0.05)) burst(t, o({ hz: 4200, q: 5, vel: 0.16 * near, len: 0.012 }));
  } else if (what === 'stiff') {
    bell('chime', 96, t, o({ vel: 0.5 * near }));
    bell('chime', 103, t + 0.09, o({ vel: 0.3 * near }));
  } else whoosh(t, o({ from: 2600, to: 5200, dur: 0.16, vel: 0.14 * near, q: 2.4 }));
}

/** What cries like paper torn, not like a wolf ((3.0) 天蠹 and its mother: dry all through). */
const PAPERY = new Set(['tian_du', 'du_mu']);

/** An effect in a fight, by its kind (yours or a beast's). of: what made it, where that matters. */
export function effect(kind, pan = 0, near = 1, of = null) {
  if (!ctx()) return;
  if ((kind === 'howl' || kind === 'roar') && PAPERY.has(of)) kind = 'rip';
  const t = t0();
  const v = near;
  const o = (x) => S({ pan, ...x });
  switch (kind) {
    case 'slash':
    case 'cut':
    case 'claw':
    case 'punch':
      if (every(`fx:${kind}`, 0.08)) whoosh(t, o({ from: kind === 'punch' ? 500 : 800, to: kind === 'punch' ? 1500 : 3000, dur: 0.15, vel: 0.2 * v }));
      break;
    case 'bite':
      if (every('fx:bite', 0.1)) {
        burst(t, o({ hz: 1700, q: 1.2, vel: 0.28 * v, len: 0.02 }));
        sweep(t + 0.01, o({ from: 220, to: 90, dur: 0.06, vel: 0.3 * v }));
      }
      break;
    case 'snap':
      // (3.2) 老黿's neck shot out, and the jaws of it shut: a rush of water, a crack like a plank
      whoosh(t, o({ from: 500, to: 2300, dur: 0.12, vel: 0.3 * v }));
      burst(t + 0.05, o({ hz: 1250, q: 1.4, vel: 0.5 * v, len: 0.03 }));
      sweep(t + 0.05, o({ from: 240, to: 58, dur: 0.13, vel: 0.5 * v }));
      break;
    case 'spin':
      // (3.2) …shut up in its shell, and round: stone on mud, faster and faster
      burst(t, o({ type: 'lowpass', hz: 260, q: 0.7, vel: 0.4 * v, len: 0.5 }));
      for (let k = 0; k < 6; k++) whoosh(t + k * 0.11 - k * k * 0.005, o({ from: 220 + k * 30, to: 520 + k * 60, dur: 0.12, vel: 0.2 * v, q: 1.4 }));
      break;
    case 'dash':
      whoosh(t, o({ from: 500, to: 1900, dur: 0.24, vel: 0.24 }));
      break;
    case 'slashline':
    case 'swordstep':
    case 'charge':
      whoosh(t, o({ from: 900, to: 3600, dur: 0.22, vel: 0.26 * v, q: 1.6 }));
      break;
    case 'sweep':
      whoosh(t, o({ from: 350, to: 1300, dur: 0.3, vel: 0.24 }));
      break;
    case 'impact':
    case 'land':
      sweep(t, o({ from: 120, to: 45, dur: 0.14, vel: 0.45 * v }));
      burst(t, o({ type: 'lowpass', hz: 700, q: 0.7, vel: 0.25 * v, len: 0.06 }));
      break;
    case 'boom':
      burst(t, o({ type: 'lowpass', hz: 420, q: 0.6, vel: 0.65 * v, len: 0.35 }));
      sweep(t, o({ from: 95, to: 34, dur: 0.3, vel: 0.55 * v }));
      crackle(t + 0.05, o({ dur: 0.5, count: 10, vel: 0.2 * v }));
      break;
    case 'shield':
      sweep(t, o({ from: 700, to: 1500, dur: 0.5, vel: 0.12, type: 'sine', attack: 0.08 }));
      bell('chime', 91, t + 0.06, o({ vel: 0.45 }));
      break;
    case 'iron':
      bell('zhong', 45, t, o({ vel: 0.5 }));
      break;
    case 'bell':
      bell('zhong', 50, t, o({ vel: 0.7 }));
      break;
    case 'mend':
      pluck('zheng', 79, t, o({ vel: 0.25 }));
      pluck('zheng', 86, t + 0.1, o({ vel: 0.22 }));
      harmonic(91, t + 0.2, o({ vel: 0.3 }));
      break;
    case 'sense':
      sweep(t, o({ from: 300, to: 1400, dur: 0.9, vel: 0.1, type: 'sine', attack: 0.3 }));
      bell('chime', 93, t + 0.6, o({ vel: 0.35 }));
      break;
    case 'roar':
      // a throat: noise low and rough, with a growl under it
      burst(t, o({ type: 'lowpass', hz: 520, q: 1.2, vel: 0.55 * v, len: 0.55 }));
      sweep(t, o({ type: 'sawtooth', from: 120, to: 72, dur: 0.6, vel: 0.22 * v, attack: 0.06, lp: 700 }));
      break;
    case 'howl': {
      const f0 = 360 + Math.random() * 60;
      sweep(t, o({ type: 'sine', from: f0, to: f0 * 1.7, dur: 0.55, vel: 0.13 * v, attack: 0.15, lp: 1600 }));
      sweep(t + 0.55, o({ type: 'sine', from: f0 * 1.7, to: f0 * 1.2, dur: 0.8, vel: 0.12 * v, attack: 0.03, lp: 1600 }));
      break;
    }
    case 'ring':
    case 'quake':
    case 'bloodring':
      burst(t, o({ type: 'lowpass', hz: 150, q: 0.7, vel: 0.6 * v, len: 0.6 }));
      sweep(t, o({ from: 70, to: 32, dur: 0.5, vel: 0.5 * v }));
      break;
    case 'spikes':
      // 地刺: the ground heaving, and stone cracking up out of it
      burst(t, o({ type: 'lowpass', hz: 180, q: 0.7, vel: 0.55 * v, len: 0.4 }));
      sweep(t, o({ from: 90, to: 40, dur: 0.35, vel: 0.45 * v }));
      crackle(t + 0.03, o({ dur: 0.18, count: 7, vel: 0.26 * v }));
      break;
    case 'web':
      // a web flung: a soft rush of air, and it sticks
      whoosh(t, o({ from: 1300, to: 500, dur: 0.22, vel: 0.14 * v }));
      burst(t + 0.18, o({ type: 'lowpass', hz: 900, q: 0.8, vel: 0.12 * v, len: 0.05 }));
      break;
    case 'tongue':
      // a toad's tongue: out with a wet smack
      sweep(t, o({ type: 'sine', from: 520, to: 160, dur: 0.09, vel: 0.2 * v }));
      burst(t + 0.06, o({ type: 'lowpass', hz: 600, q: 1, vel: 0.25 * v, len: 0.05 }));
      break;
    case 'croak':
      // the croak of something far too big to be a toad: twice, low and rough
      for (let k = 0; k < 2; k++) sweep(t + k * 0.22, o({ type: 'sawtooth', from: 96 - k * 8, to: 64, dur: 0.2, vel: 0.3 * v, lp: 500, attack: 0.02 }));
      burst(t, o({ type: 'lowpass', hz: 160, q: 0.7, vel: 0.4 * v, len: 0.5 }));
      break;
    case 'spray':
      // venom sprayed: a long hiss
      whoosh(t, o({ from: 900, to: 2600, dur: 0.6, vel: 0.22 * v, peak: 0.3 }));
      break;
    case 'blink':
      sweep(t, o({ type: 'sine', from: 1700, to: 280, dur: 0.22, vel: 0.14 * v }));
      break;
    case 'grasp':
      sweep(t, o({ type: 'sawtooth', from: 130, to: 92, dur: 0.5, vel: 0.12 * v, lp: 600, attack: 0.05 }));
      break;
    case 'breath':
      whoosh(t, o({ from: 250, to: 900, dur: 0.7, vel: 0.3 * v, peak: 0.25 }));
      crackle(t + 0.1, o({ dur: 0.6, count: 12, vel: 0.2 * v }));
      break;
    case 'soul':
      sweep(t, o({ type: 'sine', from: 620, to: 410, dur: 0.9, vel: 0.09 * v, attack: 0.3 }));
      break;
    case 'whirl':
      // water turning, a gurgle under it
      whoosh(t, o({ from: 300, to: 160, dur: 0.6, vel: 0.2 * v, q: 2 }));
      for (let k = 0; k < 4; k++) sweep(t + k * 0.09, o({ type: 'sine', from: 260 + k * 40, to: 140, dur: 0.08, vel: 0.08 * v }));
      break;
    case 'vines':
      // the ground splitting, and the vines writhing up out of it
      burst(t, o({ type: 'lowpass', hz: 300, q: 0.8, vel: 0.35 * v, len: 0.2 }));
      for (let k = 0; k < 5; k++) burst(t + 0.04 + k * 0.05, o({ hz: 700 + Math.random() * 900, q: 1.5, vel: 0.12 * v, len: 0.06 }));
      break;
    case 'fell': {
      // one goes down: a heavy thump (a boss: a gong under it)
      sweep(t, o({ from: 110, to: 38, dur: 0.24, vel: 0.5 * v }));
      burst(t, o({ type: 'lowpass', hz: 520, q: 0.7, vel: 0.35 * v, len: 0.12 }));
      buzz(28);
      break;
    }
    case 'shieldhit':
      bell('qing', 88, t, o({ vel: 0.28 }));
      break;
    case 'drumring':
      // (2.1) 夔's one leg brought down: a war drum struck, and the ground answering it
      drum('dagu', t, o({ vel: 0.85 * v }));
      burst(t, o({ type: 'lowpass', hz: 160, q: 0.7, vel: 0.5 * v, len: 0.5 }));
      sweep(t + 0.02, o({ from: 75, to: 34, dur: 0.45, vel: 0.42 * v }));
      break;
    case 'inkpull':
      // (2.1) the 命簿's thread on a wrist: the hiss of a brush, and one low string, plucked
      whoosh(t, o({ from: 2600, to: 700, dur: 0.35, vel: 0.12 * v, q: 0.9 }));
      pluck('pipa', 45, t + 0.12, o({ vel: 0.3, dur: 0.9 }));
      break;
    case 'thunder':
      // 掌心雷: a crack overhead, then the roll of it ((2.1) 夔's bolts fall together: one roll for them all)
      if (!every('fx:thunder', 0.12)) break;
      burst(t, o({ hz: 2800, q: 0.7, vel: 0.5 * v, len: 0.05 }));
      crackle(t, o({ dur: 0.2, count: 9, vel: 0.32 * v }));
      burst(t + 0.05, o({ type: 'lowpass', hz: 240, q: 0.6, vel: 0.65 * v, len: 0.8 }));
      sweep(t + 0.05, o({ from: 85, to: 30, dur: 0.7, vel: 0.45 * v }));
      break;
    // ((3.0) blows of long ago that had never had a sound: venom come down, sand, frost, what goes under the ground)
    case 'venom':
      if (!every('fx:venom', 0.12)) break;
      burst(t, o({ type: 'lowpass', hz: 800, q: 1, vel: 0.26 * v, len: 0.07 }));
      burst(t + 0.04, o({ type: 'highpass', hz: 4200, q: 0.6, vel: 0.12 * v, len: 0.28 }));
      break;
    case 'sting':
      whoosh(t, o({ from: 1600, to: 4200, dur: 0.1, vel: 0.22 * v, q: 2 }));
      sweep(t + 0.07, o({ from: 260, to: 110, dur: 0.05, vel: 0.26 * v }));
      break;
    case 'sand':
    case 'sandring':
    case 'sandspout':
      if (!every('fx:sand', 0.12)) break;
      whoosh(t, o({ from: 2400, to: 700, dur: 0.5, vel: 0.24 * v, q: 0.6 }));
      burst(t + 0.02, o({ type: 'highpass', hz: 2600, q: 0.5, vel: 0.16 * v, len: 0.35 }));
      break;
    case 'burrow':
      burst(t, o({ type: 'lowpass', hz: 220, q: 0.7, vel: 0.85 * v, len: 0.5 }));
      crackle(t, o({ dur: 0.4, count: 8, vel: 0.24 * v }));
      break;
    case 'frost':
    case 'frostring':
    case 'frostbreath':
    case 'icesilk':
      if (!every('fx:frost', 0.12)) break;
      whoosh(t, o({ from: 1800, to: 5200, dur: 0.45, vel: 0.15 * v, q: 0.8 }));
      sweep(t + 0.03, o({ type: 'sine', from: 2500, to: 3700, dur: 0.16, vel: 0.05 * v }));
      break;
    case 'icespike':
      if (!every('fx:icespike', 0.12)) break;
      sweep(t, o({ type: 'sine', from: 1500, to: 420, dur: 0.12, vel: 0.12 * v }));
      burst(t, o({ type: 'highpass', hz: 5000, q: 0.7, vel: 0.2 * v, len: 0.1 }));
      crackle(t + 0.03, o({ dur: 0.2, count: 6, vel: 0.18 * v }));
      break;
    case 'snowfall':
      if (!every('fx:snowfall', 0.2)) break;
      burst(t, o({ type: 'lowpass', hz: 260, q: 0.6, vel: 0.9 * v, len: 0.7 }));
      break;
    case 'zen':
      bell('zhong', 48, t, o({ vel: 0.55 * v }));
      break;
    case 'sun':
      // 大日輪: a gong, and the fire going round
      bell('zhong', 43, t, o({ vel: 0.6 * v }));
      whoosh(t, o({ from: 300, to: 1500, dur: 0.6, vel: 0.26 * v, peak: 0.35 }));
      crackle(t + 0.1, o({ dur: 0.5, count: 9, vel: 0.16 * v }));
      break;
    // (3.2) 衍九: the air pressed down, and a hand in the ground (three of them at once are one); a stone as big as a millstone
    // laid on a board as wide as the field
    case 'palm':
      if (!every('fx:palm', 0.12)) break;
      whoosh(t, o({ from: 900, to: 200, dur: 0.14, vel: 0.24 * v, q: 0.6 }));
      sweep(t + 0.11, o({ from: 105, to: 32, dur: 0.38, vel: 0.62 * v }));
      burst(t + 0.11, o({ type: 'lowpass', hz: 260, q: 0.6, vel: 0.55 * v, len: 0.3 }));
      break;
    case 'gostone':
      burst(t + 0.11, o({ hz: 1750, q: 3, vel: 0.75 * v, len: 0.03 }));
      sweep(t + 0.112, o({ from: 420, to: 190, dur: 0.07, vel: 0.5 * v }));
      sweep(t + 0.115, o({ from: 92, to: 36, dur: 0.42, vel: 0.5 * v }));
      burst(t + 0.13, o({ type: 'lowpass', hz: 420, q: 0.6, vel: 0.3 * v, len: 0.25 }));
      break;
    // (3.0) 天傾: shards of a star coming down; the star in a thing of stone, going out all at once; 不鞘's third stroke;
    // light, bitten off; and what 天蠹 cry with
    case 'starfall':
      if (!every('fx:starfall', 0.1)) break;
      sweep(t, o({ type: 'sine', from: 2900, to: 1100, dur: 0.22, vel: 0.08 * v }));
      burst(t + 0.05, o({ type: 'lowpass', hz: 620, q: 0.7, vel: 0.3 * v, len: 0.12 }));
      bell('chime', 90, t + 0.06, o({ vel: 0.26 * v }));
      break;
    case 'starburst':
      burst(t, o({ type: 'lowpass', hz: 420, q: 0.6, vel: 0.6 * v, len: 0.4 }));
      for (const [k, m] of [98, 93, 91, 86].entries()) bell('chime', m, t + k * 0.05, o({ vel: 0.34 * v }));
      crackle(t + 0.04, o({ dur: 0.5, count: 12, vel: 0.18 * v }));
      break;
    case 'swordrain':
      // (3.0.3) 劍池's swords into the ground, one after another (five places at once: one rain of them)
      if (!every('fx:swordrain', 0.2)) break;
      whoosh(t, o({ from: 5200, to: 1500, dur: 0.16, vel: 0.24 * v, q: 1.4 }));
      for (const [k, m] of [86, 91, 84, 93, 88].entries()) {
        bell('qing', m, t + 0.05 + k * 0.03, o({ vel: 0.2 * v }));
        burst(t + 0.05 + k * 0.03, o({ type: 'lowpass', hz: 700, q: 0.8, vel: 0.2 * v, len: 0.06 }));
      }
      break;
    case 'swordring':
      bell('qing', 74, t, o({ vel: 0.5 * v }));
      whoosh(t, o({ from: 700, to: 6000, dur: 0.42, vel: 0.34 * v, q: 1.5, peak: 0.2 }));
      break;
    case 'darkbite':
      whoosh(t, o({ from: 1900, to: 130, dur: 0.5, vel: 0.24 * v, q: 0.9, peak: 0.15 }));
      sweep(t + 0.08, o({ type: 'sine', from: 210, to: 46, dur: 0.4, vel: 0.3 * v }));
      break;
    case 'rip':
    case 'glare':
      // a sheet torn across
      for (let k = 0; k < 9; k++) burst(t + k * 0.045 + Math.random() * 0.02, o({ type: 'highpass', hz: 1700 + k * 240, q: 0.7, vel: (0.16 + Math.random() * 0.1) * v, len: 0.045 }));
      sweep(t, o({ type: 'sawtooth', from: 520, to: 780, dur: 0.36, vel: 0.05 * v, lp: 2600 }));
      break;
    case 'jianzhen':
      // six blades drawn, one after another
      for (let k = 0; k < 3; k++) bell('chime', 84 + k * 3, t + k * 0.07, o({ vel: 0.3 }));
      whoosh(t, o({ from: 900, to: 2600, dur: 0.5, vel: 0.14, peak: 0.6 }));
      break;
    default:
      break;
  }
}

/** A run of 相生 carried on: two notes up, a fifth apart. */
export function sheng() {
  if (!ctx() || !every('sheng', 0.4)) return;
  const t = t0();
  pluck('zheng', 74, t, S({ vel: 0.35 }));
  pluck('zheng', 81, t + 0.08, S({ vel: 0.4 }));
}

/** Something loosed: yours (a 劍氣, a 火球…) or theirs (venom, a bolt). */
export function shot(kind, foe, pan = 0, near = 1) {
  if (!ctx() || !every(`shot:${kind}`, 0.06)) return;
  const t = t0();
  const o = (x) => S({ pan, ...x });
  const v = near;
  if (kind === 'arrow') whoosh(t, o({ from: 2600, to: 4200, dur: 0.12, vel: 0.14 * v, q: 2 }));
  else if (kind === 'swordqi') {
    sweep(t, o({ type: 'sine', from: 1300, to: 2700, dur: 0.22, vel: 0.1 * v }));
    whoosh(t, o({ from: 1800, to: 5200, dur: 0.2, vel: 0.15 * v, q: 1.8 }));
  } else if (kind === 'fire') {
    whoosh(t, o({ from: 260, to: 900, dur: 0.3, vel: 0.22 * v }));
    crackle(t, o({ dur: 0.3, count: 6, vel: 0.15 * v }));
  } else if (kind === 'foxfire') sweep(t, o({ type: 'sine', from: 900 + Math.random() * 300, to: 1500, dur: 0.25, vel: 0.07 * v }));
  else if (kind === 'feijian') {
    // a sword let go: it rings as it flies
    bell('chime', 86, t, o({ vel: 0.3 * v }));
    whoosh(t, o({ from: 1400, to: 4800, dur: 0.24, vel: 0.16 * v, q: 1.8 }));
  } else if (kind === 'frost') {
    sweep(t, o({ type: 'sine', from: 2400, to: 3600, dur: 0.12, vel: 0.06 * v }));
    burst(t, o({ type: 'highpass', hz: 5200, q: 0.7, vel: 0.14 * v, len: 0.12 }));
  } else if (kind === 'vine') whoosh(t, o({ from: 300, to: 900, dur: 0.18, vel: 0.12 * v }));
  else if (kind === 'rock') whoosh(t, o({ from: 200, to: 600, dur: 0.22, vel: 0.2 * v, q: 0.8 }));
  else if (kind === 'water') {
    whoosh(t, o({ from: 700, to: 2400, dur: 0.2, vel: 0.14 * v, q: 0.7 }));
    burst(t, o({ type: 'highpass', hz: 3000, q: 0.5, vel: 0.1 * v, len: 0.12 }));
  }
  else if (kind === 'mirror') {
    bell('chime', 93, t, o({ vel: 0.4 * v }));
    sweep(t, o({ type: 'sine', from: 2000, to: 3000, dur: 0.18, vel: 0.07 * v }));
  } else if (kind === 'venom') burst(t, o({ type: 'highpass', hz: 4200, q: 0.6, vel: 0.2 * v, len: 0.16 }));
  else sweep(t, o({ type: 'sine', from: foe ? 700 : 900, to: foe ? 1100 : 1600, dur: 0.18, vel: 0.09 * v })); // 靈力外放, foe bolts
}

/** Fire or venom left on the ground. */
export function pool(kind, pan = 0) {
  if (!ctx() || !every('pool', 0.3)) return;
  const t = t0();
  if (kind === 'poison') for (let k = 0; k < 4; k++) burst(t + k * 0.09, S({ type: 'lowpass', hz: 350 + Math.random() * 300, q: 4, vel: 0.15, len: 0.05, pan }));
  else crackle(t, S({ dur: 0.6, count: 12, vel: 0.22, pan }));
}

// ── (3.0) 天傾 ──

/** 燭陰 is about to shut its eye: a breath let out, very long and very low. (The phone stirs too, for whoever plays with the sound off.) */
export function sigh(pan = 0, near = 1) {
  buzz([30, 90, 60]);
  if (!ctx()) return;
  const t = t0();
  const o = (x) => S({ pan, ...x });
  whoosh(t, o({ from: 620, to: 150, dur: 3.5, vel: 0.36 * near, q: 0.6, peak: 0.2 }));
  whoosh(t + 0.1, o({ from: 260, to: 80, dur: 3.7, vel: 0.5 * near, q: 0.8, peak: 0.28 }));
  sweep(t, o({ type: 'sine', from: 78, to: 44, dur: 2.6, vel: 0.26 * near, attack: 0.8 }));
}

/** Its lid come down (and all the light with it), or gone up again. */
export function lid(open) {
  if (!ctx()) return;
  const t = t0();
  if (open) {
    whoosh(t, S({ from: 140, to: 900, dur: 1.1, vel: 0.16, q: 0.7, peak: 0.6 }));
    bell('qing', 67, t + 0.5, S({ vel: 0.2 }));
  } else {
    sweep(t, S({ from: 64, to: 26, dur: 0.6, vel: 0.5 }));
    burst(t, S({ type: 'lowpass', hz: 190, q: 0.7, vel: 0.3, len: 0.4 }));
  }
}

/** A stroke of lightning come down so many steps off: near, a crack and the roll of it; far, only the roll, and late. */
export function bolt(d, pan = 0) {
  if (!ctx()) return;
  const v = 1 / (1 + (d / 330) ** 2);
  const t = t0() + d / 1400;
  if (d < 420 && every('bolt:near', 1.1)) {
    burst(t, S({ hz: 2800, q: 0.7, vel: 0.42 * v, len: 0.05, pan }));
    crackle(t, S({ dur: 0.22, count: 8, vel: 0.26 * v, pan }));
  }
  if (!every('bolt', 2.4)) return;
  for (let k = 0; k < 4; k++) burst(t + 0.05 + k * 0.3 + Math.random() * 0.2, S({ type: 'lowpass', hz: 130 + Math.random() * 110, q: 0.7, vel: (0.42 - k * 0.08) * (0.35 + 0.65 * v), len: 0.7, pan }));
}

/** Three knocks on a gate of stone; and (back) three from the other side of it, just as soft. */
export function knock(back = false) {
  buzz([25, 420, 25, 420, 25]);
  if (!ctx()) return;
  const t = t0() + 0.15;
  const one = (at, vel) => {
    sweep(at, S({ from: 150, to: 62, dur: 0.16, vel: 0.5 * vel }));
    burst(at, S({ type: 'lowpass', hz: 900, q: 0.8, vel: 0.22 * vel, len: 0.03 }));
    // the whole mountain, answering
    sweep(at + 0.05, S({ type: 'sine', from: 58, to: 44, dur: 1.1, vel: 0.2 * vel, attack: 0.15 }));
  };
  for (let k = 0; k < 3; k++) one(t + k * 0.5, back ? 0.55 : 1);
  if (back) for (let k = 0; k < 3; k++) one(t + 3.2 + k * 0.5, 0.4);
}

/** A stone laid on a board. */
/** (3.2) Three stones about you, one after another: a board you did not know you were standing on. */
export function stones(pan = 0) {
  if (!ctx()) return;
  const t = t0();
  for (let k = 0; k < 3; k++) {
    burst(t + 0.1 + k * 0.08, S({ hz: 2000 - k * 180, q: 3, vel: 0.5, len: 0.02, pan }));
    sweep(t + 0.102 + k * 0.08, S({ from: 470 - k * 50, to: 250, dur: 0.05, vel: 0.34, pan }));
  }
}

/** (3.2) Somebody comes down out of the thunder: three notes of a 琴, low, and a stone laid down (if it is a fight: a fourth, and a drum). */
export function comes(fight) {
  if (!ctx()) return;
  const t = t0();
  [[50, 0], [57, 0.34], [55, 0.68]].forEach(([m, at]) => pluck('guqin', m, t + at, S({ vel: 0.8, dur: 2.6 })));
  burst(t + 1.1, S({ hz: 2100, q: 3, vel: 0.7, len: 0.018 }));
  sweep(t + 1.102, S({ from: 500, to: 300, dur: 0.05, vel: 0.36 }));
  if (!fight) return;
  pluck('guqin', 43, t + 1.16, S({ vel: 0.95, dur: 3 }));
  drum('dagu', t + 1.18, S({ vel: 0.55 }));
}

export function chess() {
  if (!ctx()) return;
  const t = t0();
  burst(t, S({ hz: 2300, q: 3, vel: 0.7, len: 0.016 }));
  sweep(t + 0.002, S({ from: 520, to: 340, dur: 0.04, vel: 0.34 }));
}

// ── going about ──

/** A step, by what is underfoot. */
export function step(ground, pan = 0) {
  if (!ctx()) return;
  const t = t0();
  const o = (x) => S({ pan, ...x });
  if (ground === 'stone') {
    burst(t, o({ hz: 2800, q: 1.2, vel: 0.05, len: 0.018 }));
    sweep(t, o({ from: 170, to: 90, dur: 0.04, vel: 0.07 }));
  } else if (ground === 'wood') {
    sweep(t, o({ from: 260, to: 150, dur: 0.05, vel: 0.08 }));
    burst(t, o({ hz: 1200, q: 1.5, vel: 0.05, len: 0.02 }));
  } else if (ground === 'leaves') crackle(t, o({ dur: 0.07, count: 4, vel: 0.06 }));
  else if (ground === 'sand') burst(t, o({ hz: 3600, q: 0.5, vel: 0.045, len: 0.06 }));
  else if (ground === 'snow') {
    burst(t, o({ hz: 1300, q: 0.8, vel: 0.07, len: 0.07 }));
    burst(t + 0.03, o({ hz: 600, q: 0.8, vel: 0.05, len: 0.05 }));
  } else if (ground === 'water') {
    whoosh(t, o({ from: 600, to: 1700, dur: 0.15, vel: 0.08 }));
    burst(t + 0.05, o({ hz: 950, q: 2, vel: 0.06, len: 0.05 }));
  } else if (ground === 'dirt') {
    burst(t, o({ hz: 1300, q: 0.7, vel: 0.05, len: 0.04 }));
    sweep(t, o({ from: 140, to: 80, dur: 0.04, vel: 0.05 }));
  } else burst(t, o({ hz: 1900, q: 0.6, vel: 0.045, len: 0.05 })); // grass
}

export function leap() {
  if (!ctx()) return;
  whoosh(t0(), S({ from: 400, to: 1500, dur: 0.3, vel: 0.16 }));
}

export function landing() {
  if (!ctx() || !every('landing', 0.3)) return;
  const t = t0();
  sweep(t, S({ from: 110, to: 50, dur: 0.1, vel: 0.3 }));
  burst(t, S({ type: 'lowpass', hz: 800, q: 0.7, vel: 0.15, len: 0.05 }));
}

/** Up into the air: a sword rings, a boat hums, the wind takes you. */
export function takeoff(by) {
  if (!ctx()) return;
  const t = t0();
  whoosh(t, S({ from: 300, to: 1600, dur: 0.6, vel: 0.2, peak: 0.6 }));
  if (by === 'sword') bell('chime', 86, t + 0.1, S({ vel: 0.6 }));
  else if (by === 'boat') sweep(t, S({ type: 'sawtooth', from: 100, to: 140, dur: 0.8, vel: 0.08, lp: 500, attack: 0.2 }));
}

// ── the crafts (0.15) ──

/** The furnace takes: fire catching, a low roar. */
export function flame() {
  if (!ctx()) return;
  const t = t0();
  whoosh(t, S({ from: 160, to: 640, dur: 0.6, vel: 0.2, q: 0.5, peak: 0.5 }));
  crackle(t + 0.15, S({ dur: 0.5, count: 9, vel: 0.18 }));
}

/** The fire taken at a moment: just right (a clear chime), or off (a dull knock, a spit of sparks). */
export function fireMark(hit) {
  if (!ctx()) return;
  const t = t0();
  if (hit) bell('chime', 86, t, S({ vel: 0.45 }));
  else {
    drum('muyu', t, S({ vel: 0.5 }));
    crackle(t, S({ dur: 0.2, count: 6, vel: 0.15 }));
  }
}

/** A brush on paper (soft; at most so often while it moves). */
export function brush() {
  if (!ctx() || !every('brush', 0.09)) return;
  burst(t0(), S({ hz: 2200 + Math.random() * 1200, q: 0.8, vel: 0.035, len: 0.05 }));
}

export function seclusion(start) {
  if (!ctx()) return;
  const t = t0();
  if (start) bell('qing', 69, t, S({ vel: 0.5 }));
  else {
    bell('qing', 74, t, S({ vel: 0.45 }));
    harmonic(86, t + 0.4, S({ vel: 0.5 }));
  }
}

export function death() {
  if (!ctx()) return;
  const t = t0();
  bell('zhong', 43, t, S({ vel: 0.7 }));
}
