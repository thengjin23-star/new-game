// (3.1) A fight as it looks in the rich picture: the sweep of a blade, fire and what it burns, ice, lightning, swords that
// go round you — out in the world, before and behind the people in it, lighting the ground and whoever stands by.
//
// The fight (world/combat.js) says only what happens: here C.fx (blows, bursts, cries), C.shots (what flies), C.pools (ground
// that burns), and how you and they are (a shield up, burning, reeling) become light and matter (gl/sparks.js). Three things
// besides: light thrown on what stands about (shed: gl/lamps.js), a ring going out through the picture itself (waves), and a
// flash over all of it (blind: both gl/pipeline.js).
//
// What must stay readable stays so: warnings lie on the ground under all of this (combatfx.js drawGroundMarks), and nothing here
// is thick for longer than a third of a second. In the lighter picture and on the flat map the painted ones are drawn instead.

import { createSparks, SHAPE as S } from './sparks.js';
import { GLOW, cutOf } from '../combatfx.js';
import { BEAST_MOVES } from '../../content/moves.js';
import { SHENTONG } from '../../content/shentong.js';
import { FAXIANG_FADE } from '../../world/combat.js';

const TAU = Math.PI * 2;
/** How high above the ground a stroke of the red brush is cut (as high as a phone held sideways still shows). */
const CUT_UP = 135;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
/** Quick, then slow (0 … 1). */
const eased = (p) => 1 - (1 - clamp(p)) ** 3;
const NONE = {};
/** A height as the flat pictures have it, in steps of the world. */
const TALL = 1.5;

const WHITE = [1, 0.99, 0.95];
const STEEL = [0.6, 0.9, 1];
const GOLD = [1, 0.72, 0.27];
const QI = [0.32, 0.84, 0.96];
const FOE = [1, 0.34, 0.26];
const BLOOD = [0.84, 0.09, 0.12];
const FIRE = [1, 0.44, 0.1];
const EMBER = [1, 0.64, 0.22];
const FOX = [0.3, 0.56, 1];
const LEAF = [0.38, 0.76, 0.34];
const VENOM = [0.44, 0.7, 0.2];
const ICE = [0.6, 0.86, 1];
const WATER = [0.3, 0.6, 0.86];
const STORM = [0.56, 0.7, 1];
const THUNDER = [0.74, 0.66, 1];
const SOUL = [0.62, 0.8, 1];
const STAR = [0.76, 0.85, 1];
const SAND = [0.96, 0.85, 0.62];
const SNOW = [1.08, 1.11, 1.15];
const DUST = [0.93, 0.87, 0.75];
const FOAM = [0.93, 1.0, 1.04];
const EARTH = [0.56, 0.47, 0.36];
const STONE = [0.62, 0.58, 0.53];
const OCHRE = [0.86, 0.66, 0.36];
const SMOKE = [0.34, 0.31, 0.32];
const INK = [0.08, 0.07, 0.1];
const RED = [0.84, 0.13, 0.1];
/** 朱砂, as a brush lays it on. */
const CINNABAR = [0.8, 0.17, 0.12];
const MO = [0.09, 0.07, 0.13];

/** What each of the 五行 throws off where it lands. */
const EL = { 金: [1, 0.84, 0.44], 木: LEAF, 水: WATER, 火: EMBER, 土: EARTH };
/** … and what each thing that flies is made of. */
const OF = { swordqi: QI, qi: QI, feijian: QI, foeqi: FOE, bloodqi: BLOOD, soul: SOUL, fire: EMBER, foxfire: FOX, frost: ICE, water: WATER, star: STAR, beads: GOLD, mirror: [1, 0.92, 0.62], rock: DUST, stone: DUST, snowball: SNOW, vine: LEAF, arrow: [1, 0.95, 0.82] };
/** Moves of the sword: what they strike shows a cut across it. */
const CUTS = new Set(['swordqi', 'swordstep', 'jianzhen', 'feijian']);

export function createSpells(env, { still = false, topOf = () => null } = {}) {
  // how high whatever was struck stands: known by where it was (and kept, for it may be thrown back)
  const highOf = (f) => {
    if (f.high === undefined) {
      const b = C?.beasts?.find((q) => Math.abs(q.x - f.x) < 4 && Math.abs(q.y - f.y) < 4);
      f.high = (b && topOf(b)) || (f.tall || 20) * TALL;
    }
    return f.high;
  };
  const K = createSparks(env);
  const { toss, face, along, plane } = K;

  // this frame
  let C = null;
  let me = null;
  let now = 0;
  let step = 0; // how far the fight's clock has gone since the last
  let G = () => 0;
  let wet = () => false; // is there water here?
  let shed = () => {};
  let night = 0;
  let much = 1;

  let blind = 0;
  let waves = [];
  let acts = [];
  let seen = new WeakSet();
  let trails = new WeakMap();
  let shellAt = -9;
  let struckAt = -9;
  let owed = new Map(); // what is thrown a few a second, and how much of one is left over

  let r_ = 0x2f6e2b1;
  const rnd = () => {
    r_ = (r_ + 0x6d2b79f5) | 0;
    let q = Math.imul(r_ ^ (r_ >>> 15), 1 | r_);
    q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q;
    return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
  };
  const span = (v) => (v === undefined ? 0 : typeof v === 'number' ? v : v[0] + rnd() * (v[1] - v[0]));

  /**
   * Bits thrown out from a point. o: { dir (else all round), wide (how far apart, all told), v, rise, out (how far out they
   * start), dh, life, r, wait — each a number or [least, most] —, and what each of them is: gl/sparks.js toss }
   */
  function spray(n, x, h, y, o) {
    const { dir, wide = 1.6, v, rise, out, dh, life, r, wait, ...bit } = o;
    const a0 = dir ? Math.atan2(dir[1], dir[0]) : 0;
    const w = dir ? wide : TAU;
    const k = n * much;
    n = Math.floor(k) + (rnd() < k % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const a = a0 + (rnd() - 0.5) * w;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const sp = span(v);
      const far = span(out);
      toss({ turn: rnd() * TAU, seed: rnd(), ...bit, at: now + span(wait), life: span(life), r: span(r), x: x + c * far, h: h + span(dh), y: y + s * far, vx: c * sp, vy: s * sp, vh: span(rise) });
    }
  }

  /** So many a second (not all at once), each by do_. */
  function often(key, rate, do_) {
    let k = (owed.get(key) || 0) + rate * much * step;
    for (; k >= 1; k--) do_();
    owed.set(key, k);
  }

  /** Lying on the ground as the ground lies. */
  function lay(shape, x, y, r, c, a, o = NONE) {
    const d = Math.min(r * 0.7, 70);
    const sx = (G(x + d, y) - G(x - d, y)) / (2 * d);
    const sy = (G(x, y + d) - G(x, y - d)) / (2 * d);
    const t = o.turn || 0;
    const cs = Math.cos(t) * r;
    const sn = Math.sin(t) * r;
    plane(shape, x, G(x, y) + (o.up ?? 2), y, [cs, cs * sx + sn * sy, sn], [-sn, cs * sy - sn * sx, cs], c, a, { under: !o.air, near: 6, ...o });
  }

  /** So much to the right on the screen, and up it. */
  const off = (x, h, y, a, b) => [x + K.right[0] * a + K.up[0] * b, h + K.right[1] * a + K.up[1] * b, y + K.right[2] * a + K.up[2] * b];

  /** Out of the ground, standing: cut off where the ground is, and widest there. */
  function stand(shape, x, y, tall, wide, lean, c, a, o = NONE) {
    const g = G(x, y);
    along(shape, [x - lean[0] * 0.5, g - tall * 0.5, y - lean[1] * 0.5], [x + lean[0], g + tall, y + lean[1]], wide, c, a, { near: 2, ...o });
  }

  /** A tongue of flame, its root at the point, going off along (dx, dh, dy). */
  function tongue(x, h, y, d, long, wide, c, a, o = NONE) {
    const F = K.eye;
    let ux = d[1] * F[2] - d[2] * F[1];
    let uh = d[2] * F[0] - d[0] * F[2];
    let uy = d[0] * F[1] - d[1] * F[0];
    const l = Math.hypot(ux, uh, uy) || 1;
    ux *= wide / l;
    uh *= wide / l;
    uy *= wide / l;
    plane(S.FLAME, x + d[0] * long * 0.86, h + d[1] * long * 0.86, y + d[2] * long * 0.86, [ux, uh, uy], [d[0] * long, d[1] * long, d[2] * long], c, a, o);
  }

  /** A line through points, as thick as it is told at each. */
  function drawn(pts, wide, c, a, o = NONE) {
    for (let i = 1; i < pts.length; i++) along(S.STREAK, pts[i - 1], pts[i], typeof wide === 'number' ? wide : wide(i / (pts.length - 1)), c, a, { m1: 2, ...o });
  }

  /** The picture itself rung, out from a point of the world: as far as `far` steps. */
  function ring(x, h, y, far, k, life = 0.5) {
    if (still) return;
    waves.push({ x, h, y, far, k, life, t0: now });
    if (waves.length > 8) waves.shift();
  }
  const flash = (a) => {
    if (!still) blind = Math.max(blind, a);
  };

  /** Around a spot: so many places, spread evenly. */
  function* about(f, n, r = f.r, turn = f.x * 0.013 + f.y * 0.007) {
    for (let i = 0; i < n; i++) {
      const an = i * 2.399 + turn;
      const d = r * Math.sqrt((i + 0.4) / n);
      yield [f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, i, an, d / r];
    }
  }

  // ── 劍池's swords ──

  /** How many come down on a place, from how high, and when each of them is in the ground. */
  const RAIN = 7;
  const RAIN_UP = 150;
  const rainAt = (i) => 0.05 + i * 0.022;
  /** One of them, its point `up` above the ground at x, y (0: in it); shook: how far the hilt trembles; falls: a streak behind it. */
  function sword(x, y, i, an, up, al, shook = 0, falls = 0) {
    const g = G(x, y);
    const tall = 40 + (i % 3) * 7;
    const [lx, ly] = [Math.cos(an * 1.7) * 9 + 5 + shook, Math.sin(an * 1.7) * 5 - 5];
    const hilt = [x + lx, g + up + tall, y + ly];
    along(S.SWORD, hilt, [x - lx * 0.2, g + up - 9, y - ly * 0.2], 8.5, [0.8, 0.92, 1], al, { near: 3 });
    if (falls) along(S.STREAK, [x + lx * 2.6, g + up + tall * 2.8, y + ly * 2.6], hilt, 6, [0.7, 0.86, 1], 0.6 * al, { add: 0.8, m1: 1, near: 2 });
  }

  /** A bowl of tea in your hands, a moment (world/yanfight.js tea). */
  function steam(w, age) {
    const g = G(w.x, w.y);
    const at = [w.x + 7 * (w.face || 1), g + 27, w.y + 4];
    const a = clamp(age / 0.15) * (1 - clamp((age - 0.8) / 0.5));
    face(S.DROP, ...at, 4.6, [0.94, 0.92, 0.86], a, { tall: 0.55, near: 20 });
    often('steam', 26, () => toss({ at: now, life: 0.9, x: at[0] + (rnd() - 0.5) * 5, h: at[1] + 3, y: at[2], vx: (rnd() - 0.5) * 8, vh: 24 + rnd() * 16, r: 2.4, to: 8, shape: S.PUFF, c: [1, 1, 1], a: 0.5, add: 0.2, soft: 0.2, seed: rnd(), near: 22 }));
    shed(w.x, w.y, 90, EMBER, 0.5 * a);
  }

  // ── 衍九's stones ──

  /** One of them, `up` above the ground: a lens of black, polished; r: how wide; near: how far before what stands there (you are not to be lost behind the fourth). */
  function stone(x, y, r, up, al, near = 20) {
    const g = G(x, y);
    lay(S.GLOW, x + 3, y + 3, r * (1.5 + up / 160), [0.05, 0.05, 0.07], 0.55 * al * (1 - clamp(up / 260)), { add: 0 });
    face(S.GO, x, g + r * 0.44 + up, y, r, [0.1, 0.1, 0.135], al, { tall: 0.8, near });
  }
  /** Three of them about you, the sides they shut, and the one they do not (combat's C.cage: world/yanfight.js). */
  function caged(Q) {
    const age = now - Q.t0;
    const on = clamp(age / 0.3);
    // (what is on the ground is lost where the grass is deep: the stroke that shuts them stands over it, and so do the arrows)
    const pts = [];
    for (let i = 0; i <= 18; i++) {
      const a = Q.open + Q.door + ((TAU - Q.door * 2) * i * on) / 18;
      const [x, y] = [Q.x + Math.cos(a) * Q.r, Q.y + Math.sin(a) * Q.r];
      pts.push([x, G(x, y) + 13, y]);
    }
    drawn(pts.map(([x, h, y]) => [x, h - 7, y]), 9, INK, 0.34 * on, { near: 10 });
    drawn(pts, 3.4, INK, 0.86 * on, { near: 14 });
    drawn(pts, 1.1, [0.8, 0.16, 0.12], 0.9 * on, { near: 16 });
    Q.stones.forEach(([x, y], k) => {
      const q = clamp((age - k * 0.08) / 0.12);
      if (q > 0) stone(x, y, 16, 150 * (1 - q * q), q);
    });
    const [cs, sn] = [Math.cos(Q.open), Math.sin(Q.open)];
    for (let k = 0; k < 3; k++) {
      const f = (now * 1.5 + k / 3) % 1;
      const d = Q.r * (0.5 + 0.72 * f);
      const al = Math.sin(f * Math.PI) * on;
      const [x, y] = [Q.x + cs * d, Q.y + sn * d];
      const tip = [x, G(x, y) + 14, y];
      for (const m of [-1, 1]) {
        const end = [x - cs * 11 - sn * 15 * m, tip[1], y - sn * 11 + cs * 15 * m];
        along(S.STREAK, end, tip, 3.6, INK, 0.5 * al, { m1: 2, near: 14 });
        along(S.STREAK, end, tip, 2, [1, 0.9, 0.62], al, { m1: 2, add: 0.6, near: 18 });
      }
    }
    often('caged', 30 * on, () => {
      const a = Q.open + Q.door + rnd() * (TAU - Q.door * 2);
      const [x, y] = [Q.x + Math.cos(a) * Q.r, Q.y + Math.sin(a) * Q.r];
      toss({ at: now, life: 0.5 + rnd() * 0.3, x, h: G(x, y) + 10, y, vh: 40 + rnd() * 50, r: 1.6 + rnd() * 1.6, to: 0.6, long: 4, shape: S.STREAK, c: INK, a: 0.75, soft: 0.2, near: 12 });
    });
    often('wayout', 16 * on, () => {
      const a = Q.open + (rnd() - 0.5) * Q.door;
      const d = Q.r * (0.45 + rnd() * 0.3);
      const [x, y] = [Q.x + Math.cos(a) * d, Q.y + Math.sin(a) * d];
      toss({ at: now, life: 0.5, x, h: G(x, y) + 6 + rnd() * 10, y, vx: Math.cos(Q.open) * 150, vy: Math.sin(Q.open) * 150, r: 1.3, long: 12, shape: S.STREAK, c: [1, 0.9, 0.6], add: 0.7, soft: 0.25, near: 16 });
    });
  }
  /** His open hand: whatever is loose on the ground goes to it. */
  function drawnIn(b, M) {
    const p = clamp(b.st / (b.wind || 1));
    often(`draws${b.uid}`, 60 * (0.4 + 0.6 * p), () => {
      const a = rnd() * TAU;
      const d = 90 + rnd() * (M.pull - 90);
      const [x, y] = [b.x + Math.cos(a) * d, b.y + Math.sin(a) * d];
      const v = 190 + 150 * p;
      toss({ at: now, life: Math.min(0.55, (d - 20) / v), x, h: G(x, y) + 4 + rnd() * 14, y, vx: -Math.cos(a) * v, vy: -Math.sin(a) * v, r: 1.3 + rnd(), long: 11, shape: S.STREAK, c: rnd() < 0.5 ? OCHRE : [0.5, 0.4, 0.28], a: 0.8, soft: 0.25, near: 12 });
    });
    face(S.PALM, b.x, G(b.x, b.y) + 30, b.y + 6, 15 + 5 * Math.sin(now * 7), OCHRE, 0.75 * p, { add: 0.35, m0: 1, near: 24 });
  }

  // ── bits often thrown ──

  const sparksOf = (n, x, h, y, c, o = NONE) => spray(n, x, h, y, { v: [90, 240], rise: [10, 120], drag: 5, g: 160, life: [0.22, 0.42], r: [0.9, 1.7], long: 9, shape: S.STREAK, c, add: 0.9, near: 16, ...o });
  // (on the water, dust is spray, and what would be stones are drops)
  const dustOf = (n, x, y, o = NONE) => spray(n, x, G(x, y) + 4, y, { v: [40, 120], rise: [6, 34], drag: 4, life: [0.45, 0.8], r: [5, 8], to: 17, shape: S.PUFF, a: 0.55, soft: 0.08, near: 10, ...o, c: (o.c || DUST) === DUST && wet(x, y) ? FOAM : o.c || DUST });
  const dropsOf = (n, x, y, o = NONE) => spray(n, x, G(x, y) + 3, y, { v: [30, 120], rise: [110, 260], g: 560, floor: G(x, y) + 0.5, life: [0.55, 0.9], r: [1.2, 2.5], long: 2.6, trail: 0.7, shape: S.DROP, c: FOAM, a: 0.92, near: 14, ...o });
  const chipsOf = (n, x, y, o = NONE) => wet(x, y) ? dropsOf(n * 2, x, y, o.out ? { out: o.out } : NONE) : spray(n, x, G(x, y) + 3, y, { v: [30, 120], rise: [90, 210], g: 520, floor: G(x, y) + 1.5, life: [0.6, 0.95], r: [1.6, 3.6], spin: 9, shape: S.ROCK, c: STONE, hold: 0.7, near: 6, ...o });
  /** Ink off the brush: drops drawn out along the way they fly, and a blot or two. */
  const inkOf = (n, x, h, y, o = NONE) => {
    const how = { v: [40, 170], rise: [20, 130], drag: 2, g: 380, floor: G(x, y) + 1, life: [0.35, 0.7], c: INK, a: 0.9, near: 12, ...o };
    spray(n * 0.75, x, h, y, { r: [0.8, 2], long: 2.6, trail: 0.7, shape: S.DROP, ...how });
    spray(n * 0.3, x, h, y, { r: [2.2, 4.6], shape: S.INK, ...how });
  };
  const motesOf = (n, x, h, y, c, o = NONE) => spray(n, x, h, y, { v: [4, 26], rise: [22, 64], drag: 0.8, life: [0.7, 1.4], r: [1.6, 3], shape: S.GLOW, c, a: 1, add: 0.95, soft: 0.12, near: 14, ...o });
  const glint = (x, h, y, size, c, life = 0.2, o = NONE) => toss({ at: now, life, x, h, y, r: size * 0.5, to: size, shape: S.STAR, c, add: 0.75, turn: rnd() * 0.6, near: 18, ...o });
  const burst = (x, h, y, r, to, c, life = 0.2, o = NONE) => toss({ at: now, life, x, h, y, r, to, shape: S.GLOW, c, add: 1, near: 16, ...o });
  const hoop = (x, h, y, r, to, c, life = 0.3, o = NONE) => toss({ at: now, life, x, h, y, r, to, shape: S.RING, c, add: 0.8, ph: 0, m0: 0.2, m1: 0.15, m2: 0.5, seed: rnd(), near: 14, ...o });
  const groundHoop = (x, y, r, to, c, life = 0.45, o = NONE) => toss({ at: now, life, x, h: G(x, y) + 3, y, r, to, shape: S.RING, flat: true, c, add: 0.65, ph: 0, m0: 0.24, m1: 0.5, m2: 0.7, seed: rnd(), near: 26, ...o });

  // ── a blade ──

  /**
   * The sweep of a blade. run: 1 from high on one side down across, 2 back up the other way, 3 over the head and down before
   * them. The plane it goes in leans to the eye (its far side up), or it would be seen from the edge, a line.
   */
  function blade(a, p) {
    const { f, run, foe } = a;
    const [ux, uy] = f.dir;
    const [rx, ry] = [-uy, ux];
    const r = f.reach * (run === 3 ? 1.06 : 1);
    const half = Math.min(1.5, f.arc / 2 + (run === 3 ? 0.1 : 0.32));
    const c = foe ? [1, 0.56, 0.42] : run === 3 ? [1, 0.8, 0.4] : STEEL;
    let U;
    let V;
    let h = G(f.x, f.y) + 28;
    if (run === 3) {
      // up from the way it goes, and over to the far side
      let S3 = [rx * 0.62, 0.8, ry * 0.62 - 0.7];
      const on = S3[0] * ux + S3[2] * uy;
      S3 = [S3[0] - ux * on, S3[1], S3[2] - uy * on];
      const l = Math.hypot(...S3);
      const [cu, su, cv, sv] = [0.9 * r, (0.43 * r) / l, 0.43 * r, (0.9 * r) / l];
      U = [ux * cu + S3[0] * su, S3[1] * su, uy * cu + S3[2] * su];
      V = [ux * cv - S3[0] * sv, -S3[1] * sv, uy * cv - S3[2] * sv];
      h -= 2;
    } else {
      const k = run === 2 ? 1 : -1;
      U = [ux * r, -uy * r * 0.36, uy * r];
      V = [rx * k * r, (-ry * k * 0.36 + k * 0.2) * r, ry * k * r];
    }
    plane(S.ARC, f.x, h, f.y, U, V, c, 1, { add: foe ? 0.45 : 0.7, ph: p, seed: a.seed, m0: half, m1: run === 3 ? 0.56 : 0.5, m2: foe ? 1 : 0, near: 16 });
    shed(f.x + ux * r * 0.5, f.y + uy * r * 0.5, r * 1.8, c, (foe ? 0.3 : 0.5) * (1 - p));
  }

  function bladeBorn(a) {
    const { f, foe } = a;
    const [ux, uy] = f.dir;
    const g = G(f.x, f.y);
    if (foe) {
      const by = (C.beasts || []).find((b) => b.x === f.x && b.y === f.y);
      const M = by && BEAST_MOVES[by.move || by.last];
      const cut = by ? cutOf(by, M, now, false) : 'down';
      a.run = cut === 'heavy' ? 3 : cut === 'up' ? 2 : 1;
    } else {
      const act = me?.act;
      a.run = f.heavy ? 3 : act?.kind === 'strike' && act.run === 2 ? 2 : 1;
    }
    // light flung off the end of it
    const k = a.run === 2 ? 1 : -1;
    const side = a.run === 3 ? 0.1 : 0.7 * k;
    const d = [ux * Math.cos(side) - uy * Math.sin(side), uy * Math.cos(side) + ux * Math.sin(side)];
    sparksOf(a.run === 3 ? 9 : 4, f.x + d[0] * f.reach * 0.7, g + (a.run === 2 ? 34 : 14), f.y + d[1] * f.reach * 0.7, foe ? [1, 0.7, 0.5] : a.run === 3 ? GOLD : STEEL, { dir: d, wide: 1.1, wait: 0.07 });
    if (a.run === 3) {
      const [x, y] = [f.x + ux * f.reach * 0.84, f.y + uy * f.reach * 0.84];
      dustOf(7, x, y, { wait: 0.08, r: [4, 7], to: 14, a: 0.5 });
      chipsOf(5, x, y, { wait: 0.08, r: [1.2, 2.6] });
      if (!foe) ring(x, g + 4, y, 90, 0.4, 0.36);
    }
  }

  // ── what each thing that happens looks like: { dur, born(a, f), draw(a, p, f, age) } ──

  const teeth = (f, p, c, glass) => {
    const x = f.x + f.dir[0] * 22;
    const y = f.y + f.dir[1] * 22;
    const h = G(x, y) + 20;
    const k = clamp(f.reach / 54, 0.8, 1.7);
    const open = 1 - eased(p * 3.2);
    const a = p < 0.5 ? 1 : 1 - (p - 0.5) / 0.5;
    for (const up of [1, -1]) {
      for (let i = -2; i <= 2; i++) {
        const long = (i % 2 ? 11 : 8.5) * k;
        const root = (3 + open * 14 - i * i * 0.7) * k + long * 0.86;
        const at = i * 5 * k + up * 1.2;
        along(S.SHARD, off(x, h, y, at, up * root), off(x, h, y, at * 0.9, up * (root - long * 1.25)), 2.9 * k, c, a, { m0: glass, m1: 1, seed: i * 0.13 + up, near: 24 });
      }
    }
    shed(x, y, 60, c, 0.25 * a);
  };
  /** The same bite, but at the far end of its reach. */
  const farOut = (f) => {
    const d = f.reach * 0.86 - 22;
    return { ...f, x: f.x + f.dir[0] * d, y: f.y + f.dir[1] * d };
  };
  const jaws = (f, c) => {
    const x = f.x + f.dir[0] * 22;
    const y = f.y + f.dir[1] * 22;
    glint(x, G(x, y) + 20, y, 13, c, 0.16, { at: now + 0.09 });
    sparksOf(5, x, G(x, y) + 20, y, c, { wait: 0.09, v: [50, 130] });
  };
  /** Claws: three cuts side by side, as one hand goes across. (the second of a run comes back the other way) */
  const rake = (a, p, f, c, wet) => {
    const [ux, uy] = f.dir;
    const [rx, ry] = [-uy, ux];
    const k = a.seed > 0.5 ? 1 : -1;
    const h = G(f.x, f.y) + 27;
    const half = Math.min(1.25, f.arc / 2 + 0.2);
    for (let i = 0; i < 3; i++) {
      const r = f.reach * (1.04 - i * 0.2);
      plane(S.ARC, f.x, h - i * 2.5, f.y, [ux * r, -uy * r * 0.36, uy * r], [rx * k * r, (-ry * k * 0.36 + k * 0.34) * r, ry * k * r], c, 1, { add: 0.4, ph: clamp(p * 1.05 - i * 0.03), seed: a.seed + i * 0.2, m0: half - i * 0.06, m1: 0.16 + i * 0.045, m2: wet, near: 18 });
    }
    shed(f.x + ux * f.reach * 0.6, f.y + uy * f.reach * 0.6, f.reach * 1.5, c, 0.3 * (1 - p));
  };
  /** What pours from a mouth over the ground before it. */
  const pours = (a, p, f, rate, bit) => {
    if (p > 0.72) return;
    const x = f.x + f.dir[0] * 14;
    const y = f.y + f.dir[1] * 14;
    const v = f.reach * 2.3;
    often(a, rate, () => spray(1 / much, x, G(x, y) + 20, y, { dir: f.dir, wide: f.arc * 0.85, v: [v * 0.7, v * 1.15], drag: 2.1, ...bit(rnd()) }));
  };
  /** Everything thrown outward along the ground, all round. */
  const blast = (f, c, o = NONE) => {
    const r = f.r || 100;
    const { n = 16, a = 0.55, chips = 6, wave = 0.7, hoops = 1 } = o;
    dustOf(n, f.x, f.y, { out: r * 0.25, v: [r * 2.2, r * 3.4], c, a, r: [6, 10], to: 20 });
    if (chips) chipsOf(chips, f.x, f.y, { out: [r * 0.3, r * 0.7] });
    const on = c === DUST && wet(f.x, f.y) ? FOAM : c;
    for (let k = 0; k < hoops; k++) groundHoop(f.x, f.y, r * 0.2, r * (1.12 - k * 0.2), on, 0.42 + k * 0.1, { at: now + k * 0.09 });
    if (wave) ring(f.x, G(f.x, f.y) + 10, f.y, r * 2.1, wave, 0.5);
  };
  /** A cry: hoops of it from the head, and the picture shaken. */
  const cry = (f, c, n, far, k) => {
    const h = G(f.x, f.y) + 30;
    for (let i = 0; i < n; i++) {
      // (a dome of it, going out over the ground)
      const o = { at: now + i * 0.13 };
      toss({ life: 0.55, x: f.x, h, y: f.y, r: 10, to: far, shape: S.SHELL, c, a: 0.62, add: 0.6, ph: 0, seed: rnd(), near: 2, ...o });
      groundHoop(f.x, f.y, 10, far * 1.02, c, 0.55, { m0: 0.12, m1: 0.1, a: 0.75, ...o });
    }
    ring(f.x, h, f.y, far * 3, k, 0.7);
  };

  const FX = {
    slash: { dur: (f) => (f.heavy ? 0.46 : 0.36), born: bladeBorn, draw: blade },
    cut: { dur: () => 0.4, born: bladeBorn, draw: blade },

    punch: {
      dur: () => 0.26,
      born(a, f) {
        const [ux, uy] = f.dir;
        sparksOf(6, f.x + ux * 26, G(f.x, f.y) + 25, f.y + uy * 26, a.foe ? [1, 0.72, 0.5] : [1, 0.94, 0.78], { dir: f.dir, wide: 1.2, v: [110, 210], life: [0.14, 0.24] });
        if (f.heavy) ring(f.x + ux * 30, G(f.x, f.y) + 24, f.y + uy * 30, 80, 0.45, 0.32);
      },
      draw(a, p, f) {
        const [ux, uy] = f.dir;
        const q = eased(p * 1.4);
        const x = f.x + ux * (22 + 16 * q);
        const y = f.y + uy * (22 + 16 * q);
        const h = G(f.x, f.y) + 25;
        const r = (6 + 17 * q) * (f.heavy ? 1.4 : 1);
        const c = a.foe ? [1, 0.66, 0.5] : f.heavy ? [1, 0.86, 0.5] : [0.94, 0.97, 1];
        // the air struck out of the way, face-on to the blow
        plane(S.RING, x, h, y, [-uy * r + ux * r * 0.34, 0, ux * r + uy * r * 0.34], [0, r, 0], c, 0.85 * (1 - p), { add: 0.3, m0: 0.34, m1: 0.2, m2: 0.6, seed: a.seed, near: 16 });
        face(S.STAR, x, h, y, 15 * (1 - p * 0.6) * (f.heavy ? 1.4 : 1), WHITE, 1 - p * p, { add: 0.7, turn: a.seed, near: 20 });
        shed(x, y, 60, c, 0.35 * (1 - p));
      },
    },

    hitfx: {
      dur: () => 0.26,
      born(a, f) {
        const g = G(f.x, f.y);
        const h = g + highOf(f) * 0.55;
        const x = f.x;
        const y = f.y + 2;
        const big = f.crit ? 1.7 : f.blow === 'heavy' ? 1.35 : f.blow === 'ally' || f.blow === 'array' ? 0.7 : 1;
        const of = f.of;
        const c = of === 'frost' || of === 'icespike' ? ICE : of === 'foxfire' ? FOX : of === 'thunder' ? STORM : f.el ? EL[f.el] : of === 'swordqi' || CUTS.has(of) ? QI : [1, 0.93, 0.76];
        a.c = c;
        a.big = big;
        const dir = f.dir && (f.dir[0] || f.dir[1]) ? f.dir : null;
        glint(x, h, y, 21 * big, f.crit ? [1, 0.86, 0.44] : c, 0.16 + 0.05 * big, { near: 26 });
        burst(x, h, y, 9 * big, 22 * big, c, 0.18, { near: 24, a: 0.8 });
        if (big > 1.2) hoop(x, h, y, 7, 30 * big, f.crit ? [1, 0.5, 0.3] : [1, 0.86, 0.52], 0.24, { m0: 0.16, near: 24 });
        const thrown = { dir, wide: 2, near: 20 };
        // the blood of the brush: every blow throws some ink
        inkOf(f.el ? 3 : 6 * big, x, h, y, { ...thrown, v: [50, 170] });
        if (f.el === '金' || !f.el || CUTS.has(of)) sparksOf(7 * big, x, h, y, c, thrown);
        if (f.el === '木') spray(7 * big, x, h, y, { ...thrown, v: [40, 150], rise: [20, 90], drag: 2.6, g: 90, life: [0.45, 0.85], r: [2.6, 4.2], spin: 8, shape: S.LEAF, c: LEAF });
        else if (f.el === '水') spray(9 * big, x, h, y, { ...thrown, v: [50, 170], rise: [40, 140], drag: 1.4, g: 480, floor: g, life: [0.35, 0.6], r: [1.5, 3.2], long: 2.2, trail: 0.6, shape: S.DROP, c: WATER, a: 0.95 });
        else if (f.el === '火' && of !== 'foxfire') {
          spray(5 * big, x, h - 6, y, { v: [10, 50], rise: [30, 80], drag: 2, life: [0.25, 0.45], r: [7, 11], to: 5, tall: 1.4, turn: 0, shape: S.FLAME, c: FIRE, add: 0.3, near: 20 });
          sparksOf(6 * big, x, h, y, EMBER, { ...thrown, rise: [60, 170], g: -40, life: [0.35, 0.7], r: [0.8, 1.4] });
        } else if (f.el === '土') {
          dustOf(4 * big, x, f.y, { dir, wide: 2, dh: h - g - 8, a: 0.6 });
          chipsOf(4 * big, x, f.y, { dir, wide: 2, dh: h - g - 6 });
        }
        if (c === ICE) spray(8 * big, x, h, y, { ...thrown, v: [60, 190], rise: [20, 130], g: 460, floor: g + 1, life: [0.4, 0.75], r: [1.3, 2.4], long: 4, trail: 0.4, shape: S.SHARD, m0: 1, c: ICE, hold: 0.6 });
        if (of === 'foxfire') spray(5, x, h - 5, y, { v: [8, 40], rise: [26, 70], life: [0.3, 0.5], r: [6, 10], to: 4, tall: 1.5, turn: 0, shape: S.FLAME, c: FOX, add: 0.3, near: 20 });
        if (f.crit) ring(x, h, y, 110, 0.5, 0.34);
        else if (f.blow === 'heavy') ring(x, h, y, 80, 0.3, 0.3);
      },
      draw(a, p, f, age) {
        const h = G(f.x, f.y) + highOf(f) * 0.55;
        shed(f.x, f.y, 84 * a.big, a.c, 0.7 * a.big * (1 - p) ** 2);
        if (CUTS.has(f.of) || f.of === 'strike') {
          // the cut itself, across it at a slant
          const [dx, dy] = f.dir || [1, 0];
          const k = (CUTS.has(f.of) ? 30 : 19) * a.big * eased(p * 3);
          const up = 13 * a.big * eased(p * 3) * (a.seed > 0.5 ? 1 : -1);
          const A0 = [f.x + dy * k, h + up, f.y - dx * k];
          const Z0 = [f.x - dy * k, h - up, f.y + dx * k];
          along(S.STREAK, A0, Z0, 4.4 * a.big * (1 - p), CUTS.has(f.of) ? QI : [1, 0.94, 0.84], 0.95 * (1 - p), { add: 0.7, m0: 0.25, m1: 1, near: 28 });
        }
        if (f.of === 'thunder' || f.of === 'drumring') {
          for (let i = 0; i < 3; i++) {
            const s = Math.floor(age * 26) * 0.37 + i * 0.29 + a.seed;
            const an = s * 17;
            along(S.BOLT, off(f.x, h, f.y, Math.cos(an) * 15, Math.sin(an) * 20), off(f.x, h, f.y, -Math.cos(an + 0.7) * 15, -Math.sin(an + 0.7) * 20), 7, STORM, 1 - p, { add: 0.9, seed: s % 1, m0: 0.9, near: 26 });
          }
        }
      },
    },

    spark: {
      dur: () => 0.22,
      born(a, f) {
        const h = G(f.x, f.y) + 22;
        const c = OF[f.of] || [1, 0.95, 0.82];
        a.c = c;
        glint(f.x, h, f.y, 15, c, 0.17);
        sparksOf(8, f.x, h, f.y, c, { v: [70, 190] });
        if (f.of === 'rock' || f.of === 'stone') {
          chipsOf(f.of === 'stone' ? 9 : 5, f.x, f.y, { dh: 16 });
          dustOf(4, f.x, f.y, { dh: 14 });
        } else if (f.of === 'snowball' || f.of === 'frost') spray(8, f.x, h, f.y, { v: [30, 110], rise: [20, 90], g: 200, drag: 2, life: [0.4, 0.7], r: [4, 7], to: 11, shape: S.PUFF, c: SNOW, a: 0.7 });
        else if (f.of === 'water') spray(12, f.x, h, f.y, { v: [40, 140], rise: [40, 150], g: 480, floor: G(f.x, f.y), life: [0.35, 0.6], r: [1.6, 3.4], long: 2.2, trail: 0.6, shape: S.DROP, c: WATER });
        else if (f.of === 'soul' || f.of === 'foxfire') motesOf(6, f.x, h, f.y, c, { v: [20, 70] });
      },
      draw: (a, p, f) => shed(f.x, f.y, 80, a.c, 0.6 * (1 - p) ** 2),
    },

    impact: {
      dur: () => 0.34,
      born(a, f) {
        const h = G(f.x, f.y) + 21;
        glint(f.x, h, f.y, 34, GOLD, 0.24, { near: 24 });
        hoop(f.x, h, f.y, 8, 46, [1, 0.84, 0.5], 0.28, { near: 22 });
        groundHoop(f.x, f.y, 14, 66, DUST, 0.4);
        sparksOf(12, f.x, h, f.y, GOLD, { v: [120, 280] });
        dustOf(9, f.x, f.y);
        ring(f.x, h, f.y, 120, 0.6, 0.4);
      },
      draw: (a, p, f) => shed(f.x, f.y, 110, GOLD, 0.8 * (1 - p) ** 2),
    },

    // one going down: ink off it, and what it was, rising
    fell: {
      dur: (f) => (f.boss ? 1.8 : 0.5),
      born(a, f) {
        const g = G(f.x, f.y);
        const h = g + highOf(f) * 0.5;
        const c = f.spirit ? SOUL : [1, 0.88, 0.62];
        if (f.spirit) spray(10, f.x, h, f.y, { v: [10, 60], rise: [20, 70], drag: 1.5, life: [0.6, 1.2], r: [6, 11], to: 20, shape: S.PUFF, c: SOUL, a: 0.6, add: 0.4, soft: 0.1 });
        else inkOf(f.boss ? 24 : 12, f.x, h, f.y, { v: [40, 190], rise: [40, 210], life: [0.5, 1] });
        dustOf(f.boss ? 18 : 8, f.x, f.y, { r: [6, 10], to: 20 });
        // (what it leaves on the ground, drying)
        if (!f.spirit) toss({ at: now, life: 1.1, x: f.x, h: g + 1.6, y: f.y, r: 8, to: f.boss ? 60 : 27, flat: true, shape: S.INK, c: INK, a: 0.5, hold: 0.2, seed: rnd(), near: 24 });
        motesOf(f.boss ? 34 : 12, f.x, h - 10, f.y, c, { out: [0, f.boss ? 34 : 14], dh: [-12, 20], life: [0.9, f.boss ? 2.2 : 1.5], wait: [0, f.boss ? 0.8 : 0.25] });
        if (!f.boss) return;
        // (rings of gold laid on with a brush, not a flood of light: that only bleached the ground yellow)
        glint(f.x, h, f.y, 54, WHITE, 0.36, { near: 40 });
        burst(f.x, h, f.y, 16, 54, [1, 0.93, 0.78], 0.32, { near: 30, a: 0.7 });
        groundHoop(f.x, f.y, 24, 178, GOLD, 0.8, { add: 0.12, m0: 0.13 });
        groundHoop(f.x, f.y, 14, 118, [1, 0.94, 0.8], 0.8, { at: now + 0.12, add: 0.3, m0: 0.1 });
        sparksOf(26, f.x, h, f.y, GOLD, { v: [160, 420], rise: [40, 260], life: [0.4, 0.8], r: [1.2, 2.2] });
        ring(f.x, h, f.y, 420, 1.3, 0.9);
        flash(0.2);
      },
      draw(a, p, f) {
        if (!f.boss) return;
        shed(f.x, f.y, 250, [1, 0.84, 0.56], 0.8 * (1 - p) ** 2);
        const g = G(f.x, f.y);
        along(S.BEAM, [f.x, g - 6, f.y], [f.x, g + 330, f.y], 20 * (1 - p * 0.6), [1, 0.86, 0.52], 0.7 * (1 - p), { add: 0.8, seed: a.seed, near: 8 });
      },
    },

    bite: { dur: () => 0.34, born: (a, f) => jaws(f, [1, 0.95, 0.88]), draw: (a, p, f) => teeth(f, p, [1, 0.97, 0.9], 0) },
    // (3.2) 老黿's: the jaws, far out at the end of its neck, and the marsh shaken off it all the way there…
    snap: {
      dur: () => 0.34,
      born(a, f) {
        const far = f.reach * 0.86;
        const at = (k) => [f.x + f.dir[0] * far * k, f.y + f.dir[1] * far * k];
        jaws(farOut(f), [1, 0.95, 0.88]);
        for (let k = 1; k <= 4; k++) dropsOf(4, ...at(k / 4.3), { dh: 15, v: [20, 90], rise: [20, 90], wait: k * 0.012 });
        const [x, y] = at(1);
        ring(x, G(x, y) + 20, y, 92, 0.5, 0.32);
      },
      draw: (a, p, f) => teeth(farOut(f), p, [1, 0.97, 0.9], 0),
    },
    // …and shut up in its shell, off like a top: what it lay in, thrown out of its way (and as it goes: whirls)
    spin: {
      dur: () => 0.5,
      born(a, f) {
        const r = f.r || 60;
        groundHoop(f.x, f.y, r * 0.5, r * 1.5, wet(f.x, f.y) ? FOAM : DUST, 0.4);
        dustOf(10, f.x, f.y, { out: r * 0.5, v: [120, 220] });
        chipsOf(9, f.x, f.y, { out: [r * 0.4, r * 0.7] });
        ring(f.x, G(f.x, f.y) + 10, f.y, r * 1.8, 0.4, 0.4);
      },
    },
    frost: {
      dur: () => 0.4,
      born(a, f) {
        jaws(f, ICE);
        const x = f.x + f.dir[0] * 20;
        const y = f.y + f.dir[1] * 20;
        spray(9, x, G(x, y) + 17, y, { dir: f.dir, wide: f.arc, v: [60, 150], drag: 3, rise: [0, 24], life: [0.4, 0.75], r: [5, 8], to: 16, shape: S.PUFF, c: SNOW, a: 0.5, wait: 0.08, soft: 0.1 });
      },
      draw: (a, p, f) => teeth(f, p, ICE, 1),
    },
    claw: { dur: () => 0.38, born: () => {}, draw: (a, p, f) => rake(a, p, f, a.foe ? [1, 0.42, 0.3] : STEEL, a.foe ? 1 : 0) },
    grasp: {
      dur: () => 0.42,
      born: (a, f) => motesOf(6, f.x + f.dir[0] * 25, G(f.x, f.y) + 22, f.y + f.dir[1] * 25, SOUL, { v: [10, 40] }),
      draw: (a, p, f) => rake(a, p, f, SOUL, 0),
    },

    // the tail brought over its back and down
    sting: {
      dur: () => 0.42,
      born(a, f) {
        const x = f.x + f.dir[0] * f.reach * 0.85;
        const y = f.y + f.dir[1] * f.reach * 0.85;
        spray(9, x, G(x, y) + 6, y, { v: [20, 80], rise: [40, 120], g: 420, floor: G(x, y) + 1, life: [0.4, 0.7], r: [1, 2.2], long: 2.6, trail: 0.7, shape: S.DROP, c: VENOM, wait: 0.12 });
        dustOf(4, x, y, { wait: 0.12 });
      },
      draw(a, p, f) {
        const down = eased(p * 2.8);
        const at = (k, h) => [f.x + f.dir[0] * f.reach * k, G(f.x, f.y) + h, f.y + f.dir[1] * f.reach * k];
        const [P0, P1, P2] = [at(-0.12, 27), at(0.3, 78 - 14 * down), at(0.85, 6 + 40 * (1 - down))];
        const pts = [];
        for (let i = 0; i <= 7; i++) {
          const q = i / 7;
          pts.push([0, 1, 2].map((k) => (1 - q) ** 2 * P0[k] + 2 * q * (1 - q) * P1[k] + q * q * P2[k]));
        }
        const al = 1 - clamp((p - 0.4) / 0.6);
        drawn(pts, (q) => 5 - 3 * q, [0.22, 0.16, 0.13], al, { near: 16 });
        drawn(pts, (q) => 1.7 - q, [0.94, 0.78, 0.42], al, { near: 18, add: 0.4 });
        along(S.SHARD, pts[6], [P2[0], P2[1] - 5, P2[2]], 3.4, [0.3, 0.2, 0.12], al, { near: 20 });
      },
    },

    // ── all round ──
    ring: { dur: () => 0.5, born: (a, f) => blast(f, DUST, { n: 20, chips: 8 }) },
    land: {
      dur: () => 0.3,
      born(a, f) {
        // (one of the sea's own comes down on the water, even where that is a hand deep)
        const sea = C.beasts?.some((b) => b.R.sea && Math.abs(b.x - f.x) < 6 && Math.abs(b.y - f.y) < 6);
        blast({ ...f, r: 46 }, sea ? FOAM : DUST, { n: 12, chips: sea ? 0 : 5, wave: 0.35 });
        if (sea) dropsOf(18, f.x, f.y, { out: [4, 18] });
      },
    },
    howl: { dur: () => 0.5, born: (a, f) => cry(f, [0.86, 0.2, 0.15], 3, 70, 0.5) },
    roar: {
      dur: () => 0.6,
      born(a, f) {
        cry(f, FIRE, 4, 104, 1.1);
        dustOf(18, f.x, f.y, { out: 20, v: [160, 300], a: 0.5 });
        spray(12, f.x, G(f.x, f.y) + 30, f.y, { out: [16, 30], v: [220, 380], drag: 2.4, life: [0.3, 0.5], r: [1.2, 2], long: 16, shape: S.STREAK, c: [1, 0.9, 0.76], a: 0.6, add: 0.3 });
      },
      draw: (a, p, f) => shed(f.x, f.y, 170, FIRE, 0.45 * (1 - p)),
    },
    croak: {
      dur: () => 0.6,
      born(a, f) {
        cry(f, VENOM, 4, 100, 1);
        dustOf(16, f.x, f.y, { out: 18, v: [150, 280], c: [0.6, 0.72, 0.42], a: 0.45 });
      },
      draw: (a, p, f) => shed(f.x, f.y, 150, VENOM, 0.4 * (1 - p)),
    },
    bloodring: {
      dur: () => 0.6,
      born(a, f) {
        blast(f, [0.7, 0.14, 0.14], { n: 12, a: 0.5, chips: 0, wave: 0.7, hoops: 2 });
        spray(26, f.x, G(f.x, f.y) + 4, f.y, { out: [f.r * 0.2, f.r * 0.9], v: [30, 90], rise: [80, 210], g: 380, life: [0.4, 0.75], r: [1.6, 3.2], long: 5, shape: S.STREAK, c: BLOOD, add: 0.1 });
      },
      draw: (a, p, f) => shed(f.x, f.y, (f.r || 100) * 1.7, BLOOD, 1.1 * (1 - p) ** 1.5),
    },
    bell: {
      dur: () => 0.7,
      born(a, f) {
        const g = G(f.x, f.y);
        for (let k = 0; k < 3; k++) {
          groundHoop(f.x, f.y, 14, f.r * 1.08, GOLD, 0.5, { at: now + k * 0.11, m0: 0.13, m2: 0.2, add: 0.5 });
          toss({ at: now + k * 0.11, life: 0.5, x: f.x, h: g + 24 + k * 14, y: f.y, r: 10, to: f.r * (0.8 - k * 0.16), flat: true, shape: S.RING, c: [1, 0.86, 0.5], add: 0.5, ph: 0, m0: 0.09, m1: 0, m2: 0.1, near: 14 });
        }
        glint(f.x, g + 40, f.y, 34, GOLD, 0.3);
        sparksOf(14, f.x, g + 26, f.y, GOLD, { v: [140, 300] });
        ring(f.x, g + 20, f.y, f.r * 2.2, 0.9, 0.6);
      },
      draw: (a, p, f) => shed(f.x, f.y, f.r * 1.9, GOLD, 1.1 * (1 - p) ** 1.5),
    },
    sandring: {
      dur: () => 0.7,
      born(a, f) {
        const g = G(f.x, f.y);
        for (const [x, y, i, an] of about(f, 24, f.r * 0.8)) {
          const v = f.r * 2.6;
          toss({ at: now + rnd() * 0.1, life: 0.5 + rnd() * 0.35, x, h: g + 6 + (i % 4) * 8, y, vx: -Math.sin(an) * v + Math.cos(an) * v * 0.4, vy: Math.cos(an) * v + Math.sin(an) * v * 0.4, vh: 20, drag: 2.6, r: 7, to: 19, shape: S.PUFF, c: SAND, a: 0.6, seed: rnd(), soft: 0.1, near: 10 });
          if (i % 2) toss({ at: now, life: 0.4, x, h: g + 8 + (i % 5) * 7, y, vx: -Math.sin(an) * v * 1.5, vy: Math.cos(an) * v * 1.5, vh: 12, drag: 2, r: 1.4, long: 14, shape: S.STREAK, c: [0.98, 0.88, 0.66], a: 0.8, add: 0.2 });
        }
        groundHoop(f.x, f.y, f.r * 0.2, f.r * 1.1, SAND, 0.5);
        ring(f.x, g + 12, f.y, f.r * 2, 0.6, 0.5);
      },
    },
    frostring: {
      dur: () => 0.7,
      born(a, f) {
        const g = G(f.x, f.y);
        blast({ ...f, r: f.r || 100 }, SNOW, { n: 18, a: 0.6, chips: 0, wave: 0.8, hoops: 2 });
        spray(24, f.x, g + 12, f.y, { out: 14, v: [f.r * 2.4, f.r * 4], drag: 2.8, rise: [10, 80], g: 200, floor: g + 1, life: [0.45, 0.75], r: [1.8, 3], long: 5, trail: 0.7, shape: S.SHARD, m0: 1, c: ICE, hold: 0.5 });
      },
      draw: (a, p, f) => shed(f.x, f.y, (f.r || 100) * 1.7, ICE, 0.8 * (1 - p) ** 1.5),
    },
    drumring: {
      dur: () => 0.7,
      born(a, f) {
        blast(f, [0.5, 0.64, 1], { n: 12, a: 0.4, chips: 6, wave: 1.1, hoops: 3 });
        sparksOf(18, f.x, G(f.x, f.y) + 10, f.y, STORM, { v: [180, 380] });
        flash(0.07);
      },
      draw(a, p, f, age) {
        for (let i = 0; i < 8; i++) {
          const an = i * 0.785 + a.seed * 6;
          const r = f.r * eased(p * 1.8);
          const s = Math.floor(age * 20) * 0.31 + i * 0.17;
          const [x0, y0] = [f.x + Math.cos(an) * r * 0.25, f.y + Math.sin(an) * r * 0.25];
          const [x1, y1] = [f.x + Math.cos(an) * r, f.y + Math.sin(an) * r];
          along(S.BOLT, [x0, G(x0, y0) + 6, y0], [x1, G(x1, y1) + 5, y1], 13, STORM, (1 - p) ** 1.4, { add: 0.9, seed: s % 1, m0: 1.2 });
        }
        shed(f.x, f.y, f.r * 1.8, STORM, 1.4 * (1 - p) ** 2);
      },
    },
    sweep: {
      dur: () => 0.5,
      born(a, f) {
        dustOf(14, f.x, f.y, { out: f.r * 0.45, v: [f.r * 1.2, f.r * 2.2], a: 0.45 });
        sparksOf(12, f.x, G(f.x, f.y) + 20, f.y, GOLD, { out: f.r * 0.7, v: [120, 240], wait: [0, 0.14] });
        ring(f.x, G(f.x, f.y) + 14, f.y, f.r * 1.9, 0.6, 0.42);
      },
      draw(a, p, f) {
        // all the way round, level
        const [c, s] = [Math.cos(a.turn), Math.sin(a.turn)];
        const r = f.r * 1.02;
        const h = G(f.x, f.y) + 20;
        plane(S.ARC, f.x, h, f.y, [c * r, 0, s * r], [-s * r, 0, c * r], [1, 0.85, 0.48], 0.96, { add: 0.7, ph: p * 0.86, seed: a.seed, m0: 3.1, m1: 0.42, near: 14 });
        shed(f.x, f.y, r * 1.9, GOLD, 0.7 * (1 - p));
      },
    },
    sun: {
      dur: () => 0.95,
      born(a, f) {
        const g = G(f.x, f.y);
        groundHoop(f.x, f.y, 20, f.r * 1.1, [1, 0.78, 0.3], 0.55);
        groundHoop(f.x, f.y, 10, f.r * 0.8, [1, 0.9, 0.6], 0.6, { at: now + 0.1 });
        sparksOf(20, f.x, g + 34, f.y, EMBER, { v: [120, 300], life: [0.4, 0.8] });
        motesOf(16, f.x, g + 10, f.y, GOLD, { out: [10, f.r * 0.8] });
        ring(f.x, g + 30, f.y, f.r * 2.4, 1, 0.65);
        flash(0.12);
      },
      draw(a, p, f) {
        // the sun risen at your back
        const g = G(f.x, f.y);
        const up = eased(p * 2.4);
        const al = 1 - clamp((p - 0.45) / 0.55) ** 1.4;
        const [x, h, y] = [f.x, g + 26 + 30 * up, f.y - 12];
        face(S.GLOW, x, h, y, 74 * (0.5 + 0.5 * up), [1, 0.72, 0.26], 0.7 * al, { add: 0.9, near: -8 });
        face(S.HALO, x, h, y, 58 * (0.4 + 0.6 * up), [1, 0.8, 0.36], al, { add: 0.9, turn: now * 0.7, near: -8 });
        face(S.GLOW, x, h, y, 30 * up, [1.5, 1.35, 1], al, { add: 0.8, near: -6 });
        shed(f.x, f.y, f.r * 2.4, [1, 0.8, 0.45], 1.6 * al);
      },
    },

    // ── on yourself ──
    shield: {
      dur: () => 1,
      born(a, f) {
        shellAt = now;
        const g = G(f.x, f.y);
        for (let i = 0; i < 8; i++) {
          const an = (i / 8) * TAU;
          toss({ at: now, life: 0.32, x: f.x + Math.cos(an) * 60, h: g + 28, y: f.y + Math.sin(an) * 60, vx: -Math.cos(an) * 120, vy: -Math.sin(an) * 120, r: 7, to: 3, shape: S.STAR, c: [0.6, 0.82, 1], add: 0.6, near: 16, soft: 0.2 });
        }
        groundHoop(f.x, f.y, 62, 22, [0.5, 0.76, 1], 0.32, { m2: 0.2 });
        motesOf(8, f.x, g + 8, f.y, [0.5, 0.78, 1], { out: [10, 24] });
      },
      draw(a, p, f) {
        lay(S.CIRCLE, f.x, f.y, 36 * eased(p * 3), [0.4, 0.68, 1], 0.9 * (1 - p), { add: 1, m0: now * 0.9, ph: p * 0.5, seed: a.seed });
        shed(f.x, f.y, 130, [0.45, 0.7, 1], 0.7 * (1 - p) ** 1.5);
      },
    },
    shieldhit: {
      dur: () => 0.4,
      born(a, f) {
        struckAt = now;
        const h = G(f.x, f.y) + 28;
        sparksOf(6, f.x, h, f.y, [0.6, 0.84, 1], { out: 22, v: [60, 150] });
        if (!f.broke) return;
        spray(20, f.x, h, f.y, { out: 20, v: [90, 220], rise: [-10, 130], g: 380, drag: 1.5, floor: G(f.x, f.y) + 1, life: [0.45, 0.8], r: [2.2, 4], long: 2.6, trail: 0.5, shape: S.SHARD, m0: 1, c: [0.55, 0.78, 1], hold: 0.5 });
        hoop(f.x, h, f.y, 26, 58, [0.6, 0.84, 1], 0.3);
        ring(f.x, h, f.y, 110, 0.6, 0.38);
      },
      draw: (a, p, f) => shed(f.x, f.y, 100, [0.5, 0.75, 1], 0.6 * (1 - p) ** 2),
    },
    mend: {
      dur: () => 0.9,
      born(a, f) {
        const g = G(f.x, f.y);
        groundHoop(f.x, f.y, 8, 46, LEAF, 0.5, { m1: 0.9 });
        motesOf(18, f.x, g + 4, f.y, [0.5, 0.95, 0.5], { out: [6, 22], rise: [40, 90] });
        for (let i = 0; i < 9; i++) toss({ at: now + i * 0.03, life: 0.9, x: f.x + Math.cos(i * 0.7) * 20, h: g + 4, y: f.y + Math.sin(i * 0.7) * 20, vx: -Math.sin(i * 0.7) * 34, vy: Math.cos(i * 0.7) * 34, vh: 62, drag: 0.6, r: 3.6, spin: 5, turn: i, shape: S.LEAF, c: LEAF, add: 0.2, seed: rnd(), near: 14, soft: 0.1 });
      },
      draw: (a, p, f) => shed(f.x, f.y, 110, LEAF, 0.8 * (1 - p) ** 1.5),
    },
    iron: {
      dur: () => 0.9,
      born(a, f) {
        const g = G(f.x, f.y);
        groundHoop(f.x, f.y, 10, 60, GOLD, 0.4);
        glint(f.x, g + 32, f.y, 32, GOLD, 0.26);
        sparksOf(12, f.x, g + 26, f.y, GOLD, { v: [60, 160], rise: [40, 160] });
        ring(f.x, g + 24, f.y, 90, 0.4, 0.34);
      },
      draw(a, p, f) {
        const g = G(f.x, f.y);
        lay(S.CIRCLE, f.x, f.y, 34 * eased(p * 3), GOLD, 0.9 * (1 - p), { add: 1, m0: -now * 0.8, ph: p * 0.5, seed: a.seed });
        along(S.BEAM, [f.x, g - 4, f.y], [f.x, g + 120, f.y], 24, [1, 0.82, 0.42], 0.7 * (1 - p), { add: 0.9, seed: a.seed });
        shed(f.x, f.y, 130, GOLD, 0.9 * (1 - p) ** 1.5);
      },
    },
    faxiang: {
      dur: () => 1.3,
      born(a, f) {
        const g = G(f.x, f.y);
        for (let k = 0; k < 3; k++) groundHoop(f.x, f.y, 20, 170 - k * 30, k % 2 ? [1, 0.86, 0.5] : GOLD, 0.7, { at: now + k * 0.12, m0: 0.12, m1: 0.12, a: 0.8 });
        motesOf(40, f.x, g + 4, f.y, GOLD, { out: [10, 90], rise: [60, 190], life: [0.8, 1.8] });
        sparksOf(20, f.x, g + 20, f.y, GOLD, { v: [160, 360], rise: [80, 260], life: [0.4, 0.8] });
        dustOf(16, f.x, f.y, { out: 20, v: [140, 260], a: 0.45 });
        ring(f.x, g + 40, f.y, 420, 1.3, 0.9);
        flash(0.16);
      },
      draw(a, p, f) {
        const g = G(f.x, f.y);
        along(S.BEAM, [f.x, g - 8, f.y - 6], [f.x, g + 460, f.y - 6], 60 * (0.4 + 0.6 * eased(p * 3)), [1, 0.76, 0.32], (0.5 + 0.4 * night) * (1 - p), { add: 0.9, seed: a.seed, near: -4 });
        lay(S.CIRCLE, f.x, f.y, 92 * eased(p * 2.4), GOLD, 0.8 * (1 - p), { add: 1, m0: now * 0.5, ph: p * 0.4, seed: a.seed });
        shed(f.x, f.y, 420, GOLD, 0.7 * (1 - p) ** 1.5);
      },
    },
    sense: { dur: () => 0.9, born: (a, f) => motesOf(14, f.x, G(f.x, f.y) + 20, f.y, [0.6, 0.95, 0.85], { v: [120, 300], rise: [0, 20], drag: 1.2 }), draw: (a, p, f) => shed(f.x, f.y, 60 + f.r * p, [0.45, 0.85, 0.75], 0.45 * (1 - p)) },
    dash: {
      dur: () => 0.3,
      born(a, f) {
        const g = G(f.x, f.y);
        dustOf(8, f.x, f.y, { dir: [-f.dir[0], -f.dir[1]], wide: 1.6, v: [40, 130] });
        spray(7, f.x, g + 22, f.y, { dir: f.dir, wide: 0.12, out: [-10, 10], dh: [-16, 18], v: [260, 420], drag: 3.4, life: [0.2, 0.34], r: [1, 1.8], long: 22, shape: S.STREAK, c: [0.9, 0.96, 1], a: 0.6, add: 0.3 });
      },
    },
    blink: {
      dur: () => 0.5,
      born(a, f) {
        const g = G(f.x, f.y);
        spray(11, f.x, g + 14, f.y, { out: [2, 14], v: [16, 70], rise: [30, 100], drag: 2, life: [0.3, 0.6], r: [8, 14], to: 6, tall: 1.5, turn: 0, shape: S.FLAME, c: FOX, add: 0.3 });
        burst(f.x, g + 28, f.y, 16, 44, FOX, 0.28);
        hoop(f.x, g + 26, f.y, 10, 42, [0.6, 0.8, 1], 0.34);
        motesOf(12, f.x, g + 20, f.y, [0.55, 0.78, 1], { v: [20, 80] });
      },
      draw: (a, p, f) => shed(f.x, f.y, 140, FOX, 0.9 * (1 - p) ** 2),
    },
    slashline: {
      dur: () => 0.5,
      born(a, f) {
        const [dx, dy] = [f.to[0] - f.x, f.to[1] - f.y];
        const l = Math.hypot(dx, dy) || 1;
        for (let i = 0; i < 16; i++) {
          const q = rnd();
          const [x, y] = [f.x + dx * q, f.y + dy * q];
          const s = rnd() < 0.5 ? 1 : -1;
          toss({ at: now + rnd() * 0.08, life: 0.25 + rnd() * 0.25, x, h: G(x, y) + 22 + (rnd() - 0.5) * 8, y, vx: (-dy / l) * s * 90 + (dx / l) * 60, vy: (dx / l) * s * 90 + (dy / l) * 60, vh: rnd() * 70, drag: 4, g: 120, r: 1.3, long: 9, shape: S.STREAK, c: QI, add: 0.6, near: 16 });
        }
        dustOf(6, f.to[0], f.to[1], { dir: [dx / l, dy / l], wide: 1.2 });
        ring((f.x + f.to[0]) / 2, G(f.x, f.y) + 20, (f.y + f.to[1]) / 2, l * 0.9, 0.5, 0.36);
      },
      draw(a, p, f) {
        const P = [f.x, G(f.x, f.y) + 23, f.y];
        const Q = [f.to[0], G(...f.to) + 23, f.to[1]];
        const al = (1 - p) ** 1.2;
        along(S.STREAK, P, Q, 15 * (1 - p * 0.7), [0.14, 0.24, 0.32], 0.5 * al * (1 - night), { add: 0, m0: 0.16, m1: 1, near: 14 });
        along(S.STREAK, P, Q, 12 * (1 - p * 0.6), QI, al, { add: 0.9, m0: 0.16, m1: 1, near: 16 });
        along(S.STREAK, P, Q, 4 * (1 - p * 0.8), [1.3, 1.35, 1.35], al, { add: 0.5, m0: 0.16, m1: 1, near: 18 });
        for (let i = 0; i < 4; i++) shed(f.x + (f.to[0] - f.x) * (i / 3), f.y + (f.to[1] - f.y) * (i / 3), 90, QI, 0.6 * al);
      },
    },

    // ── on the ground, where it was marked ──
    boom: {
      dur: () => 0.7,
      born(a, f) {
        const g = G(f.x, f.y);
        const r = f.r;
        burst(f.x, g + 16, f.y, r * 0.45, r * 1.05, [1.4, 1.05, 0.55], 0.12, { near: 34 });
        spray(11, f.x, g + 12, f.y, { out: [0, r * 0.5], v: [14, 90], rise: [26, 92], drag: 2.4, life: [0.45, 0.85], r: [r * 0.24, r * 0.36], to: r * 0.6, shape: S.BLAZE, c: FIRE, hold: 0.7, wait: [0, 0.06], near: 20 });
        groundHoop(f.x, f.y, r * 0.3, r * 1.45, [1, 0.6, 0.24], 0.4, { m0: 0.3, m1: 0.7 });
        sparksOf(24, f.x, g + 12, f.y, EMBER, { v: [70, 260], rise: [90, 300], g: 420, drag: 1.2, life: [0.5, 1], r: [1, 2], c2: [0.9, 0.16, 0.06], floor: g + 1 });
        spray(5, f.x, g + 26, f.y, { out: [0, r * 0.4], v: [8, 30], rise: [40, 80], drag: 0.9, life: [0.8, 1.3], r: [10, 14], to: 28, shape: S.PUFF, c: SMOKE, a: 0.42, soft: 0.3, wait: [0.25, 0.4], near: 10 });
        chipsOf(7, f.x, f.y, { out: [0, r * 0.4], c: [0.36, 0.3, 0.27] });
        ring(f.x, g + 12, f.y, r * 3, 1, 0.5);
        flash(0.05 + 0.05 * night);
      },
      draw: (a, p, f, age) => shed(f.x, f.y, f.r * 3.8, [1, 0.56, 0.24], 1.5 * (1 - p) ** 2 * (0.9 + 0.1 * Math.sin(age * 60))),
    },
    thunder: {
      dur: () => 0.9,
      born(a, f) {
        const g = G(f.x, f.y);
        glint(f.x, g + 12, f.y, 46, WHITE, 0.16, { near: 40 });
        burst(f.x, g + 12, f.y, f.r * 0.4, f.r * 1.1, STORM, 0.16, { near: 34 });
        groundHoop(f.x, f.y, f.r * 0.2, f.r * 1.4, [0.4, 0.55, 1], 0.36, { m1: 0.12, a: 0.8 });
        sparksOf(22, f.x, g + 8, f.y, [0.72, 0.84, 1], { v: [100, 330], rise: [60, 280], g: 420, life: [0.35, 0.75], floor: g + 1 });
        chipsOf(8, f.x, f.y, { c: [0.34, 0.33, 0.38] });
        spray(6, f.x, g + 6, f.y, { out: [0, f.r * 0.5], v: [4, 20], rise: [24, 50], life: [0.8, 1.3], r: [7, 10], to: 22, shape: S.PUFF, c: SMOKE, a: 0.4, soft: 0.3, wait: [0.2, 0.4] });
        ring(f.x, g + 10, f.y, f.r * 3.4, 1.2, 0.5);
        flash(0.14);
      },
      draw(a, p, f, age) {
        const g = G(f.x, f.y);
        const n = Math.floor(age * 24);
        const on = age < 0.34 && (n < 2 || ((n * 7 + Math.floor(a.seed * 9)) % 5) > 1);
        if (on) {
          const k = 1 - age / 0.5;
          const s = (a.seed + n * 0.137) % 1;
          const top = [f.x + (a.seed - 0.5) * 120, g + 470, f.y - 40];
          along(S.STREAK, top, [f.x, g, f.y], 34, [0.42, 0.56, 1], 0.26 * k, { add: 0.9, m1: 2, near: 20 });
          along(S.BOLT, top, [f.x, g, f.y], 54, STORM, 1, { add: 0.85, seed: s, m0: 3 * k, near: 24 });
          along(S.BOLT, top, [f.x, g, f.y], 70, STORM, 0.7, { add: 0.85, seed: (s + 0.41) % 1, m0: 1.3, near: 24 });
          // (forks off it)
          for (const [q, dx, dh] of [[0.45, 64, -70], [0.62, -52, -58]]) {
            const m = [top[0] + (f.x - top[0]) * q, top[1] + (g - top[1]) * q, top[2] + (f.y - top[2]) * q];
            along(S.BOLT, m, [m[0] + dx * (s > 0.5 ? 1 : -1), m[1] + dh, m[2]], 22, STORM, 0.8 * k, { add: 0.85, seed: (s + q) % 1, m0: 1.2, near: 24 });
          }
        }
        if (age < 0.55) {
          for (let i = 0; i < 6; i++) {
            const an = i * 1.047 + a.seed * 6;
            const r = f.r * (0.5 + 0.7 * eased(age * 4));
            const [x, y] = [f.x + Math.cos(an) * r, f.y + Math.sin(an) * r];
            along(S.BOLT, [f.x, g + 5, f.y], [x, G(x, y) + 4, y], 11, STORM, (1 - age / 0.55) ** 1.3, { add: 0.85, seed: (a.seed + i * 0.19 + Math.floor(age * 18) * 0.23) % 1, m0: 1, near: 16 });
          }
        }
        shed(f.x, f.y, f.r * 5.4, [0.5, 0.66, 1], (on ? 0.95 : 0.5) * (1 - p) ** 2);
      },
    },
    quake: {
      dur: () => 0.8,
      born(a, f) {
        blast(f, DUST, { n: 16, chips: 12, wave: 0.9 });
        dustOf(6, f.x, f.y, { out: [0, f.r * 0.5], v: [6, 24], rise: [50, 110], r: [7, 11], to: 24 });
      },
      draw(a, p, f) {
        // slabs of the ground thrust up, and settling
        const up = p < 0.16 ? eased(p / 0.16) : 1 - clamp((p - 0.3) / 0.7) ** 1.2;
        for (const [x, y, i, an] of about(f, 8, f.r * 0.92)) stand(S.SHARD, x, y, (11 + (i % 3) * 7) * up, 6 + (i % 2) * 2, [Math.cos(an) * 5, Math.sin(an) * 3], STONE, Math.min(1, up * 3), { m0: 0, seed: i * 0.21 });
      },
    },
    spikes: {
      dur: () => 0.95,
      born(a, f) {
        blast(f, DUST, { n: 12, chips: 12, wave: 0.8 });
      },
      draw(a, p, f) {
        const up = p < 0.12 ? eased(p / 0.12) : p > 0.62 ? 1 - ((p - 0.62) / 0.38) ** 1.6 : 1;
        const list = [...about(f, 16, f.r * 0.94)].sort((q, z) => q[1] - z[1]);
        for (const [x, y, i, an, far] of list) {
          const small = i % 3 === 2 || i > 11;
          stand(S.SHARD, x, y, (small ? 11 + (i % 4) * 4 : 30 + (i % 4) * 8 + (1 - far) * 14) * up, small ? 5 : 8 + (i % 2) * 3, [Math.cos(an) * 10 * far, Math.sin(an) * (Math.sin(an) > 0 ? 2 : 7) * far], i % 4 === 1 ? [0.56, 0.5, 0.44] : [0.66, 0.56, 0.44], Math.min(1, up * 4), { m0: 0, seed: i * 0.17 });
        }
        shed(f.x, f.y, f.r * 1.8, EMBER, 0.35 * (1 - p) ** 2);
      },
    },
    icespike: {
      dur: () => 1.05,
      born(a, f) {
        const g = G(f.x, f.y);
        blast(f, SNOW, { n: 12, a: 0.6, chips: 0, wave: 0.7 });
        spray(10, f.x, g + 8, f.y, { out: [0, f.r * 0.8], v: [4, 22], rise: [10, 40], life: [0.7, 1.2], r: [6, 10], to: 22, shape: S.PUFF, c: SNOW, a: 0.45, soft: 0.2 });
        for (const [x, y] of about(f, 12, f.r)) spray(2, x, G(x, y) + 16, y, { v: [40, 150], rise: [40, 170], g: 460, floor: G(x, y) + 1, life: [0.45, 0.8], r: [1.6, 3.2], long: 3, trail: 0.4, shape: S.SHARD, m0: 1, c: ICE, hold: 0.5, wait: 0.72 });
        sparksOf(12, f.x, g + 14, f.y, ICE, { v: [60, 180] });
      },
      draw(a, p, f) {
        const up = p < 0.1 ? eased(p / 0.1) : p > 0.7 ? 1 - clamp((p - 0.7) / 0.1) : 1;
        const list = [...about(f, 17, f.r * 0.92)].sort((q, z) => q[1] - z[1]);
        for (const [x, y, i, an, far] of list) {
          const small = i % 3 === 2 || i > 11;
          stand(S.SHARD, x, y, (small ? 15 + (i % 4) * 4 : 34 + (i % 4) * 9 + (1 - far) * 16) * up, small ? 4.6 : 7 + (i % 2) * 2.5, [Math.cos(an) * 11 * far, Math.sin(an) * (Math.sin(an) > 0 ? 2 : 8) * far], i % 4 === 1 ? [0.78, 0.93, 1] : [0.46, 0.76, 1], Math.min(1, up * 4) * 0.95, { m0: 1, add: 0.3, seed: i * 0.17 });
        }
        shed(f.x, f.y, f.r * 2.1, ICE, 0.9 * (1 - p));
      },
    },
    snowfall: {
      dur: () => 0.5,
      born(a, f) {
        const g = G(f.x, f.y);
        for (const [x, y, i] of about(f, 9, f.r * 0.7)) toss({ at: now, life: 0.24, x, h: g + 210 + (i % 3) * 40, y, vh: -(210 + (i % 3) * 40) / 0.24, r: 15 + (i % 3) * 5, spin: 6, seed: rnd(), shape: S.PUFF, c: SNOW, hold: 0.99, near: 8 });
        for (const [x, y, i] of about(f, 9, f.r * 0.7)) toss({ at: now, life: 0.24, x, h: g + 250 + (i % 3) * 40, y, vh: -(250 + (i % 3) * 40) / 0.24, r: 7, long: 60, m1: 1, shape: S.STREAK, c: SNOW, a: 0.5, near: 6 });
        spray(24, f.x, g + 6, f.y, { out: [0, f.r * 0.6], v: [f.r * 0.7, f.r * 1.9], drag: 2.4, rise: [20, 90], g: 60, life: [0.6, 1.1], r: [8, 13], to: 28, shape: S.PUFF, c: SNOW, a: 0.72, soft: 0.06, wait: [0.22, 0.28], near: 12 });
        spray(12, f.x, g + 6, f.y, { out: [0, f.r * 0.6], v: [60, 170], rise: [80, 200], g: 460, floor: g + 1, life: [0.6, 0.9], r: [2, 4], shape: S.ROCK, c: SNOW, spin: 7, wait: 0.24 });
        toss({ at: now + 0.22, life: 0.5, x: f.x, h: g + 3, y: f.y, r: f.r * 0.3, to: f.r * 1.4, flat: true, shape: S.RING, c: SNOW, ph: 0, m0: 0.3, m1: 0.6, m2: 0.6, near: 26 });
        ring(f.x, g + 6, f.y, f.r * 2.4, 0.7, 0.75);
      },
    },
    sandspout: {
      dur: () => 0.8,
      born(a, f) {
        const g = G(f.x, f.y);
        spray(24, f.x, g + 2, f.y, { out: [0, f.r * 0.5], v: [6, 60], rise: [110, 260], g: 340, drag: 0.6, life: [0.6, 1.05], r: [6, 10], to: 20, shape: S.PUFF, c: SAND, a: 0.68, soft: 0.05, floor: g + 4 });
        spray(18, f.x, g + 2, f.y, { out: [0, f.r * 0.5], v: [20, 90], rise: [180, 360], g: 520, life: [0.5, 0.9], r: [1.1, 2], long: 8, shape: S.STREAK, c: [0.95, 0.82, 0.56], add: 0.1, floor: g + 1 });
        groundHoop(f.x, f.y, f.r * 0.3, f.r * 1.3, SAND, 0.45);
        ring(f.x, g + 6, f.y, f.r * 2, 0.5, 0.45);
      },
    },
    venom: {
      dur: () => 0.6,
      born(a, f) {
        const g = G(f.x, f.y);
        spray(26, f.x, g + 4, f.y, { out: [0, f.r * 0.5], v: [30, 120], rise: [80, 210], g: 460, floor: g + 1, life: [0.5, 0.9], r: [1.1, 2.5], long: 2.7, trail: 0.8, shape: S.DROP, c: VENOM, hold: 0.5 });
        spray(8, f.x, g + 8, f.y, { out: [0, f.r * 0.6], v: [6, 30], rise: [16, 44], life: [0.8, 1.4], r: [8, 12], to: 26, shape: S.PUFF, c: [0.5, 0.66, 0.28], a: 0.42, soft: 0.2 });
        groundHoop(f.x, f.y, f.r * 0.2, f.r * 1.1, VENOM, 0.4);
      },
      draw: (a, p, f) => shed(f.x, f.y, f.r * 2, VENOM, 0.5 * (1 - p)),
    },
    vines: {
      dur: (f) => f.dur,
      born(a, f) {
        dustOf(8, f.x, f.y, { out: f.r * 0.4, c: EARTH, a: 0.5 });
        chipsOf(8, f.x, f.y, { out: [0, f.r * 0.7], c: EARTH });
        spray(10, f.x, G(f.x, f.y) + 14, f.y, { out: [0, f.r * 0.7], v: [20, 90], rise: [50, 130], g: 160, drag: 1.4, life: [0.6, 1.1], r: [2.8, 4.4], spin: 7, shape: S.LEAF, c: LEAF });
      },
      draw(a, p, f, age) {
        const grow = eased(age * 5);
        const al = clamp((f.dur - age) / 0.25);
        const list = [...about(f, 10, f.r * 0.9)].sort((q, z) => q[1] - z[1]);
        for (const [x, y, i, an, far] of list) {
          // out of the ground, and over toward the middle
          const tall = (30 + (i % 4) * 9) * grow * (0.4 + 0.6 * al);
          const sway = Math.sin(now * 4 + i) * 2.4;
          const pts = [];
          for (let k = 0; k <= 5; k++) {
            const q = k / 5;
            const curl = Math.sin(q * 3.6 + i) * 5 * q;
            pts.push([x - Math.cos(an) * far * f.r * 0.5 * q * q * grow - Math.sin(an) * curl + sway * q, G(x, y) - 3 + tall * Math.sin(q * 1.75), y - Math.sin(an) * far * f.r * 0.4 * q * q * grow + Math.cos(an) * curl * 0.7]);
          }
          drawn(pts, (q) => 3.9 - 2.9 * q, [0.1, 0.2, 0.08], al, { near: 5 });
          drawn(pts, (q) => 2.9 - 2.4 * q, i % 2 ? [0.28, 0.5, 0.2] : [0.34, 0.58, 0.24], al, { near: 6 });
          for (const k of [2, 4]) face(S.LEAF, pts[k][0] + 3, pts[k][1] + 1, pts[k][2], 4.4 * grow, LEAF, al, { turn: i * 1.3 + k, tall: 0.62, near: 9 });
        }
        shed(f.x, f.y, f.r * 1.8, LEAF, 0.45 * al * (1 - 0.6 * p));
      },
    },
    web: { dur: (f) => f.dur, born: () => {}, draw: (a, p, f, age) => threads(f, age, [0.95, 0.94, 0.9], 0, clamp((f.dur - age) / 0.3)) },
    icesilk: {
      dur: (f) => f.dur,
      born: (a, f) => sparksOf(8, f.x, G(f.x, f.y) + 10, f.y, ICE, { v: [40, 110] }),
      draw(a, p, f, age) {
        const al = clamp((f.dur - age) / 0.25);
        threads(f, age, ICE, 0.35, al);
        often(a, 7, () => glint(f.x + (rnd() - 0.5) * f.r, G(f.x, f.y) + 4 + rnd() * 16, f.y + (rnd() - 0.5) * f.r * 0.8, 6, WHITE, 0.3));
        shed(f.x, f.y, f.r * 1.7, ICE, 0.35 * al);
      },
    },
    starfall: {
      dur: () => 0.7,
      born(a, f) {
        const g = G(f.x, f.y);
        const w = 0.13;
        toss({ at: now + w, life: 0.3, x: f.x, h: g + 14, y: f.y, r: 24, to: 56, shape: S.STAR, c: STAR, add: 0.8, near: 34 });
        toss({ at: now + w, life: 0.26, x: f.x, h: g + 14, y: f.y, r: f.r * 0.5, to: f.r * 1.5, shape: S.GLOW, c: [0.9, 0.94, 1.1], add: 0.8, near: 30 });
        toss({ at: now + w, life: 0.45, x: f.x, h: g + 3, y: f.y, r: f.r * 0.2, to: f.r * 1.4, flat: true, shape: S.RING, c: STAR, add: 0.5, ph: 0, m0: 0.2, m1: 0.6, m2: 0.4, near: 26 });
        sparksOf(16, f.x, g + 8, f.y, [1, 0.94, 0.74], { v: [80, 280], rise: [60, 260], g: 380, wait: w, life: [0.4, 0.8] });
        dustOf(7, f.x, f.y, { wait: w });
        chipsOf(6, f.x, f.y, { wait: w });
      },
      draw(a, p, f, age) {
        const g = G(f.x, f.y);
        const q = clamp(age / 0.13);
        const top = [f.x + 90, g + 520, f.y - 60];
        const at = [top[0] + (f.x - top[0]) * q, top[1] + (g + 6 - top[1]) * q, top[2] + (f.y - top[2]) * q];
        const from = [top[0] + (f.x - top[0]) * (q * 0.45), top[1] + (g - top[1]) * (q * 0.45), top[2] + (f.y - top[2]) * (q * 0.45)];
        const al = age < 0.16 ? 1 : 1 - clamp((age - 0.16) / 0.3);
        along(S.STREAK, from, at, 11, STAR, 0.75 * al, { add: 0.7, near: 22 });
        along(S.STREAK, from, at, 3.6, [1.4, 1.3, 1.05], al, { add: 0.7, near: 24 });
        if (age > 0.12) shed(f.x, f.y, f.r * 4, [0.86, 0.9, 1], 1.7 * (1 - p) ** 2);
        if (age > 0.13 && !a.hit) {
          a.hit = true;
          ring(f.x, g + 10, f.y, f.r * 2.4, 0.7, 0.42);
        }
      },
    },
    darkbite: {
      dur: () => 0.6,
      born: (a, f) => spray(9, f.x, G(f.x, f.y) + 8, f.y, { out: [0, f.r], v: [10, 50], rise: [10, 50], life: [0.5, 0.9], r: [8, 13], to: 24, shape: S.PUFF, c: INK, a: 0.6, wait: 0.2, soft: 0.1 }),
      draw(a, p, f) {
        // two rows of teeth out of the dark, shut on the ground
        const r = f.r * 1.6;
        const shut = eased(p * 2.8);
        const al = 1 - clamp((p - 0.5) / 0.5);
        for (const side of [-1, 1]) {
          for (let i = -4; i <= 4; i++) {
            const x = f.x + (i / 4) * r;
            const y = f.y + side * (r * 0.8 * (1 - shut) + 4) * Math.sqrt(1 - (i / 4.6) ** 2);
            stand(S.SHARD, x, y, 34 * (0.5 + 0.5 * shut), 7, [0, -side * 20 * shut], [0.13, 0.1, 0.13], al, { m0: 0.3, seed: i * 0.1 });
          }
        }
      },
    },
    swordring: {
      dur: () => 0.85,
      born(a, f) {
        const g = G(f.x, f.y);
        groundHoop(f.x, f.y, f.r * 0.1, f.r * 1.05, [0.92, 0.96, 1], 0.5, { m2: 0.2 });
        ring(f.x, g + 20, f.y, f.r * 2.2, 1.1, 0.6);
        flash(0.12);
        motesOf(24, f.x, g + 6, f.y, [0.9, 0.95, 1], { out: [0, f.r], rise: [40, 120] });
      },
      draw(a, p, f, age) {
        for (const [x, y, i, , far] of about(f, 34, f.r)) {
          const at = age - far * 0.16;
          if (at < 0) continue;
          const g = G(x, y);
          const al = 1 - clamp((at - 0.12) / 0.5);
          const tall = (58 + (i % 5) * 16) * eased(at * 9);
          // (a blade of it, hilt under the ground)
          along(S.STREAK, [x, g - 4, y], [x, g + tall * 1.25, y], 9, [0.6, 0.76, 1], (0.3 + 0.3 * night) * al, { add: 0.8, m1: 1, near: 4 });
          along(S.SWORD, [x, g - tall * 0.66, y], [x, g + tall, y], 7.5 + (i % 3), [0.8, 0.9, 1], al, { near: 2 });
        }
        shed(f.x, f.y, f.r * 1.7, [0.8, 0.9, 1], 1 * (1 - p) ** 1.5);
      },
    },
    swordrain: {
      // (3.0.3) 劍池's swords come down where it marked: they fall, stand in the ground a moment, trembling, and are gone
      dur: () => 0.95,
      born(a, f) {
        for (const [x, y, i] of about(f, RAIN, f.r * 0.84)) {
          const at = now + rainAt(i);
          const g = G(x, y);
          toss({ at, life: 0.34, x, h: g + 3, y, r: 2, to: 15, shape: S.RING, flat: true, c: [0.86, 0.94, 1], a: 0.9, add: 0.6, m0: 0.2, m1: 0.4, m2: 0.6, seed: rnd() });
          toss({ at, life: 0.18, x, h: g + 6, y, r: 5, to: 13, shape: S.STAR, c: WHITE, add: 0.7, turn: rnd(), near: 18 });
          for (let k = 0; k < 2; k++) toss({ at, life: 0.6, x, h: g + 4, y: y + 1, vx: (rnd() - 0.5) * 90, vy: (rnd() - 0.5) * 60, vh: 16, drag: 4, r: 5, to: 13, shape: S.PUFF, c: wet(x, y) ? FOAM : DUST, a: 0.42, soft: 0.1, seed: rnd() });
        }
        ring(f.x, G(f.x, f.y) + 12, f.y, f.r * 2, 0.5, 0.45);
      },
      draw(a, p, f, age) {
        const al = 1 - clamp((age - 0.5) / 0.42);
        for (const [x, y, i, an] of about(f, RAIN, f.r * 0.84)) {
          const t = age - rainAt(i);
          sword(x, y, i, an, t < 0 ? RAIN_UP * (-t / rainAt(i)) : 0, al, t < 0 ? 0 : 2.6 * Math.sin(t * 95) * Math.exp(-t * 11), t < 0.06 ? 1 : 0);
        }
        shed(f.x, f.y, f.r * 2.7, [0.8, 0.9, 1], 0.9 * (1 - p) ** 1.6);
      },
    },
    glare: {
      dur: () => 1,
      born: (a, f) => motesOf(20, f.x, G(f.x, f.y) + 6, f.y, [1, 0.92, 0.7], { out: [0, 44], rise: [20, 80] }),
      draw(a, p, f) {
        const g = G(f.x, f.y);
        const al = p < 0.12 ? p / 0.12 : 1 - ((p - 0.12) / 0.88) ** 1.4;
        along(S.BEAM, [f.x, g - 10, f.y], [f.x + 20, g + 420, f.y - 40], 50, [1, 0.84, 0.46], (0.42 + 0.35 * night) * al, { add: 0.9, seed: a.seed, near: -14 });
        lay(S.GLOW, f.x, f.y, 90, [1, 0.86, 0.5], 0.4 * al, { add: 1 });
        lay(S.RING, f.x, f.y, 62, [1, 0.86, 0.5], 0.6 * al, { add: 0.8, m0: 0.1, m1: 0.2, m2: 0.3 });
        shed(f.x, f.y, 220, [1, 0.88, 0.62], 0.8 * al);
      },
    },
    starburst: {
      dur: () => 0.7,
      born(a, f) {
        const g = G(f.x, f.y);
        glint(f.x, g + 20, f.y, f.r * 0.8, WHITE, 0.36, { near: 40 });
        burst(f.x, g + 20, f.y, f.r * 0.35, f.r * 1.05, [0.5, 0.66, 1], 0.24, { near: 34, a: 0.7 });
        toss({ at: now, life: 0.4, x: f.x, h: g + 16, y: f.y, r: 12, to: f.r * 0.95, shape: S.SHELL, c: STAR, a: 0.9, add: 0.8, near: 10 });
        groundHoop(f.x, f.y, f.r * 0.2, f.r * 1.3, STAR, 0.5);
        sparksOf(26, f.x, g + 20, f.y, STAR, { v: [f.r * 1.8, f.r * 5], rise: [20, 240], life: [0.4, 0.8], r: [1.2, 2.4] });
        motesOf(14, f.x, g + 16, f.y, STAR, { v: [20, 120] });
        ring(f.x, g + 18, f.y, f.r * 3, 1, 0.55);
        flash(0.1);
      },
      draw: (a, p, f) => shed(f.x, f.y, f.r * 4, STAR, 1.2 * (1 - p) ** 2),
    },
    whirl: {
      dur: () => 1.1,
      born(a, f) {
        const g = G(f.x, f.y);
        for (const [x, y, i, an] of about(f, 18, f.r * 0.9)) toss({ at: now + rnd() * 0.3, life: 0.6 + rnd() * 0.3, x, h: g + 4, y, vx: -Math.sin(an) * 130, vy: Math.cos(an) * 130, vh: 60 + rnd() * 90, g: 260, drag: 0.8, r: 1.1 + (i % 3) * 0.6, long: 2.6, trail: 0.7, shape: S.DROP, c: WATER, seed: rnd() });
        spray(8, f.x, g + 5, f.y, { out: [f.r * 0.4, f.r], v: [20, 60], rise: [10, 34], life: [0.6, 1], r: [6, 9], to: 18, shape: S.PUFF, c: SNOW, a: 0.4, soft: 0.2 });
      },
      draw(a, p, f) {
        for (let k = 0; k < 3; k++) {
          const an = now * (5 + k) + k * 2.1;
          const r = f.r * (1 - k * 0.24);
          const h = G(f.x, f.y) + 5 + k * 9;
          plane(S.ARC, f.x, h, f.y, [Math.cos(an) * r, 0, Math.sin(an) * r], [-Math.sin(an) * r, 0, Math.cos(an) * r], WATER, 0.8 * (1 - p), { add: 0.1, ph: 0.38, seed: a.seed + k, m0: 2.2, m1: 0.3, near: 14 });
        }
      },
    },

    // ── from a mouth, or a hand ──
    spray: { dur: (f) => f.dur, born: () => {}, draw: (a, p, f) => pours(a, p, f, 110, (q) => (q < 0.72 ? { rise: [10, 70], g: 240, life: [0.4, 0.7], r: [1, 2.3], long: 2.6, trail: 0.7, shape: S.DROP, c: VENOM, near: 14 } : { rise: [0, 20], life: [0.5, 0.9], r: [6, 9], to: 20, shape: S.PUFF, c: [0.5, 0.66, 0.28], a: 0.4, soft: 0.1 })) },
    breath: {
      dur: (f) => f.dur + 0.1,
      born: () => {},
      draw(a, p, f, age) {
        pours(a, p, f, 110, (q) => (q < 0.62 ? { rise: [4, 40], life: [0.32, 0.6], r: [7, 10], to: 25, shape: S.BLAZE, c: FIRE, hold: 0.55, spin: 2, near: 18 } : q < 0.88 ? { rise: [10, 90], life: [0.4, 0.8], r: [1, 1.8], long: 8, shape: S.STREAK, c: EMBER, c2: [0.9, 0.2, 0.08], add: 0.3 } : { rise: [24, 50], life: [0.7, 1.1], r: [8, 12], to: 24, shape: S.PUFF, c: SMOKE, a: 0.4, soft: 0.3 }));
        // (what it has caught on the ground, licking up)
        if (p < 0.8) {
          often(f, 26, () => {
            const an = Math.atan2(f.dir[1], f.dir[0]) + (rnd() - 0.5) * f.arc * 0.9;
            const d = f.reach * (0.3 + rnd() * 0.66) * clamp(age / 0.24, 0.3, 1);
            const [x, y] = [f.x + Math.cos(an) * d, f.y + Math.sin(an) * d];
            toss({ at: now, life: 0.3 + rnd() * 0.25, x, h: G(x, y) + 11, y, vh: 10, r: 9 + rnd() * 5, to: 4, tall: 1.5, shape: S.FLAME, c: FIRE, add: 0.2, seed: rnd(), near: 8 });
          });
        }
        for (const k of [0.25, 0.55, 0.85]) shed(f.x + f.dir[0] * f.reach * k, f.y + f.dir[1] * f.reach * k, 120, [1, 0.55, 0.22], 1.3 * (1 - p) * (0.9 + 0.1 * Math.sin(age * 50 + k * 9)));
      },
    },
    sand: { dur: (f) => f.dur, born: () => {}, draw: (a, p, f) => pours(a, p, f, 150, (q) => (q < 0.6 ? { rise: [0, 60], g: 160, life: [0.35, 0.6], r: [0.8, 1.5], long: 9, shape: S.STREAK, c: q < 0.3 ? [0.72, 0.55, 0.32] : [1, 0.92, 0.7], add: 0, m1: 1, near: 16 } : { rise: [4, 30], life: [0.5, 0.9], r: [8, 11], to: 26, shape: S.PUFF, c: SAND, a: 0.7, soft: 0.08 })) },
    frostbreath: {
      dur: (f) => f.dur,
      born: () => {},
      draw(a, p, f) {
        pours(a, p, f, 90, (q) => (q < 0.7 ? { rise: [2, 24], life: [0.5, 0.95], r: [7, 10], to: 25, shape: S.PUFF, c: SNOW, a: 0.55, soft: 0.08, add: 0.1 } : { rise: [10, 60], g: 180, life: [0.35, 0.6], r: [1.2, 2.2], long: 4, trail: 0.6, shape: S.SHARD, m0: 1, c: ICE }));
        shed(f.x + f.dir[0] * f.reach * 0.5, f.y + f.dir[1] * f.reach * 0.5, f.reach, ICE, 0.5 * (1 - p));
      },
    },
    zen: {
      dur: () => 0.55,
      born(a, f) {
        const x = f.x + f.dir[0] * f.reach * 0.8;
        const y = f.y + f.dir[1] * f.reach * 0.8;
        sparksOf(12, x, G(x, y) + 24, y, GOLD, { dir: f.dir, wide: 1.6, wait: 0.12 });
        dustOf(7, x, y, { dir: f.dir, wide: 1.8, wait: 0.1 });
        ring(x, G(x, y) + 20, y, 110, 0.55, 0.42);
      },
      draw(a, p, f) {
        const q = eased(p * 1.8);
        const x = f.x + f.dir[0] * f.reach * (0.3 + q * 0.5);
        const y = f.y + f.dir[1] * f.reach * (0.3 + q * 0.5);
        const h = G(f.x, f.y) + 30;
        const al = 1 - clamp((p - 0.35) / 0.65) ** 1.3;
        const r = 21 + q * 17;
        face(S.GLOW, x, h, y, r * 1.7, GOLD, (0.3 + 0.3 * night) * al, { add: 0.9, near: 18 });
        for (let k = 2; k >= 0; k--) face(S.PALM, x - f.dir[0] * k * 9, h, y - f.dir[1] * k * 9, r * (1 - k * 0.12), GOLD, al * (k ? 0.2 : 1), { add: 0.5, ph: p, seed: a.seed, near: 24 });
        shed(x, y, 150, GOLD, 0.9 * al);
      },
    },
    // (3.2) 衍九's hand, out of the cloud and into the ground: no lines in it
    palm: {
      dur: () => 0.95,
      born(a, f) {
        const d = { wait: [0.1, 0.16] };
        dustOf(20, f.x, f.y, { out: f.r * 0.35, v: [f.r * 1.6, f.r * 2.8], r: [6, 11], to: 24, c: OCHRE, ...d });
        chipsOf(10, f.x, f.y, { out: [f.r * 0.2, f.r * 0.7], ...d });
        groundHoop(f.x, f.y, f.r * 0.3, f.r * 1.35, GOLD, 0.5, { at: now + 0.12, m1: 0.1, a: 0.8 });
        ring(f.x, G(f.x, f.y) + 8, f.y, f.r * 3, 0.9, 0.6);
      },
      draw(a, p, f, age) {
        const g = G(f.x, f.y);
        const fall = clamp(age / 0.13);
        // the print that is left
        if (fall >= 1) lay(S.PALM, f.x, f.y, f.r * 0.98, [0.24, 0.16, 0.1], 0.72 * (1 - clamp((p - 0.3) / 0.7)), { turn: Math.PI, m0: 1, seed: a.seed });
        const al = fall < 1 ? 0.95 : 1 - clamp((age - 0.13) / 0.22);
        if (al > 0) {
          const up = 150 * (1 - fall * fall);
          for (let k = 2; k >= 0; k--) lay(S.PALM, f.x, f.y, f.r * (1 - 0.05 * k), OCHRE, al * (k ? 0.24 : 0.96), { turn: Math.PI, m0: 1, add: 0.22, up: 9 + up + k * 16 * (1 - fall), air: true, near: 30, seed: a.seed });
          shed(f.x, f.y, f.r * 2.6, GOLD, 0.8 * al);
        }
      },
    },
    // …and the fourth stone
    gostone: {
      dur: () => 1.1,
      born(a, f) {
        const d = { wait: [0.11, 0.17] };
        dustOf(18, f.x, f.y, { out: 16, v: [f.r * 1.9, f.r * 3], r: [6, 10], to: 22, ...d });
        chipsOf(14, f.x, f.y, { out: [10, f.r * 0.4], ...d });
        ring(f.x, G(f.x, f.y) + 8, f.y, f.r * 3.6, 1.1, 0.6);
      },
      draw(a, p, f, age) {
        const fall = clamp(age / 0.12);
        const g = G(f.x, f.y);
        const al = 1 - clamp((p - 0.62) / 0.38);
        // (cracks run out from under it)
        if (fall >= 1) for (let i = 0; i < 9; i++) {
          const an = i * 0.698 + a.seed * 2;
          const far = f.r * (0.55 + 0.4 * ((i * 7) % 5) / 5) * eased(clamp((age - 0.12) / 0.12));
          const [x, y] = [f.x + Math.cos(an) * far, f.y + Math.sin(an) * far];
          along(S.STREAK, [f.x + Math.cos(an) * 14, g + 2, f.y + Math.sin(an) * 14], [x, G(x, y) + 2, y], 2.6, INK, 0.75 * al, { m1: 1, near: 8 });
        }
        stone(f.x, f.y, 27, 210 * (1 - fall * fall), al, fall < 1 ? 20 : 2);
        if (fall < 1) along(S.STREAK, [f.x, g + 60 + 420 * (1 - fall), f.y], [f.x, g + 14 + 210 * (1 - fall * fall), f.y], 20, INK, 0.5, { m1: 1, near: 6 });
      },
    },
    tongue: {
      dur: (f) => f.dur,
      born: () => {},
      draw(a, p, f) {
        const far = p < 0.45 ? p / 0.45 : 1 - (p - 0.45) / 0.55;
        const g = G(f.x, f.y);
        const pts = [];
        for (let i = 0; i <= 5; i++) {
          const q = i / 5;
          const d = 12 + (f.reach * far - 12) * q;
          pts.push([f.x + f.dir[0] * d, g + 18 + Math.sin(q * Math.PI) * 12 * far - 6 * q, f.y + f.dir[1] * d]);
        }
        drawn(pts, 3.4, [0.5, 0.16, 0.22], 1, { near: 12 });
        drawn(pts, 2.4, [0.86, 0.42, 0.48], 1, { near: 13 });
        face(S.DROP, ...pts[5], 5.4, [0.92, 0.5, 0.56], 1, { near: 15 });
      },
    },

    // ── the book's hand ──
    zhubi: {
      dur: () => 1.1,
      born(a, f) {
        const g = G(f.x, f.y);
        const w = 0.2;
        const c = f.held ? [0.9, 0.36, 0.3] : RED;
        spray(f.held ? 14 : 20, f.x, g + 4, f.y, { out: [0, f.r * 0.4], v: [40, 180], rise: [40, 200], g: 420, floor: g + 1, life: [0.5, 0.9], r: [2, 5], shape: S.INK, c, wait: w, near: 12 });
        toss({ at: now + w, life: 0.6, x: f.x, h: g + 3, y: f.y, r: f.r * 0.3, to: f.r * 1.2, flat: true, shape: S.RING, c, add: 0.1, ph: 0, m0: 0.3, m1: 0.8, m2: 0.8, near: 26 });
        if (f.held) spray(12, f.x, g + 14, f.y, { v: [20, 80], rise: [20, 60], life: [0.6, 1.1], r: [6, 9], to: 18, shape: S.PUFF, c, a: 0.5, wait: w, soft: 0.1 });
      },
      draw(a, p, f, age) {
        const g = G(f.x, f.y);
        // (one stroke of a brush as broad as a house, down out of the sky: pressed where it meets the ground, and wiped away
        // from above; held, it was never pressed, and is only dust)
        const fall = clamp(age / 0.2) ** 1.6;
        const al = age < 0.34 ? 0.92 : 0.92 * (1 - clamp((age - 0.34) / 0.5)) ** 0.7;
        const top = [f.x - 44, g + 640, f.y - 70];
        const foot = g - 5;
        const at = [top[0] + (f.x - top[0]) * fall, top[1] + (foot - top[1]) * fall, top[2] + (f.y + 8 - top[2]) * fall];
        along(S.BRUSH, top, at, clamp(f.r * 0.46, 15, 26) * (f.held ? 0.8 : 1), f.held ? [0.84, 0.3, 0.24] : CINNABAR, (f.held ? 0.8 : 1) * al, { ph: clamp((age - 0.22) / 0.62) + (f.held ? 0.2 : 0), seed: a.seed, near: 18 });
        if (fall >= 1) {
          shed(f.x, f.y, f.r * 3, [1, 0.24, 0.16], 1 * al);
          if (!a.hit) {
            a.hit = true;
            ring(f.x, g + 6, f.y, f.r * 2.4, 0.8, 0.5);
          }
        }
      },
    },
    zhubi_cut: {
      dur: () => 0.9,
      born(a, f) {
        const h = G(f.x, f.y) + CUT_UP;
        glint(f.x, h, f.y, 60, WHITE, 0.3, { near: 30 });
        spray(18, f.x, h, f.y, { v: [30, 160], rise: [-40, 120], g: 260, life: [0.6, 1.1], r: [3, 7], shape: S.INK, c: RED });
        ring(f.x, h, f.y, 240, 0.8, 0.5);
      },
      draw(a, p, f) {
        const h = G(f.x, f.y) + CUT_UP;
        const al = 1 - p;
        const s = 40 * eased(p * 2);
        along(S.BRUSH, [f.x - 26, h + 230 + s, f.y], [f.x - 3, h + 12 + s, f.y], 18, CINNABAR, al, { m0: 1, ph: 0.8 * p, seed: a.seed, near: 18 });
        along(S.BRUSH, [f.x + 20, h - 118 - s, f.y], [f.x + 3, h - 12 - s, f.y], 16, CINNABAR, al, { m0: 1, m1: 1, ph: 0.8 * p, seed: a.seed + 0.4, near: 18 });
        const [ux, uy] = [f.ux || 1, f.uy || 0];
        along(S.STREAK, off(f.x, h, f.y, -ux * 90, uy * 60), off(f.x, h, f.y, ux * 90, -uy * 60), 6 * al, [1.3, 1.35, 1.35], al, { add: 0.6, m1: 1, near: 22 });
      },
    },
    inkpull: {
      dur: () => 1.1,
      born: () => {},
      draw(a, p, f) {
        const g = G(f.x, f.y);
        const hand = [f.x, g + 36, f.y];
        const top = [f.x + 22, g + 500, f.y - 60];
        const far = eased(p * 4);
        const al = p < 0.35 ? 1 : 1 - (p - 0.35) / 0.65;
        const pts = [];
        for (let i = 0; i <= 8; i++) {
          const q = (i / 8) * far;
          pts.push([0, 1, 2].map((k) => top[k] + (hand[k] - top[k]) * q + (k === 0 ? Math.sin(q * 6 + f.t0 * 7 + p * 9) * 9 * Math.sin(q * Math.PI) : 0)));
        }
        drawn(pts, 4.4, [0.95, 0.92, 0.84], 0.3 * al, { near: 18 });
        // (drops of it run up along the thread)
        drawn(pts, (q) => 1 + 2.1 * Math.max(0, Math.sin(q * 19 - now * 24)) ** 3, INK, al, { near: 20 });
        if (far >= 0.98) face(S.INK, ...hand, 7 + 8 * p, INK, 0.9 * al, { ph: p * 0.6, seed: a.seed, near: 20 });
      },
    },
    zhumo: {
      dur: (f) => f.dur,
      born: () => {},
      draw(a, p, f, age) {
        if (age > f.dur - 1) return;
        often(a, f.r / 16, () => {
          const an = rnd() * TAU;
          const d = Math.sqrt(rnd()) * f.r * 0.9;
          const [x, y] = [f.x + Math.cos(an) * d, f.y + Math.sin(an) * d];
          toss({ at: now, life: 1.3 + rnd(), x, h: G(x, y) + 2, y, vh: 12 + rnd() * 16, vx: (rnd() - 0.5) * 8, r: 1.4 + rnd() * 2, to: 0.6, shape: S.INK, ph: 0.1, c: RED, a: 0.8, seed: rnd(), soft: 0.2, near: 10 });
        });
      },
    },
    gulp: {
      dur: () => 1.1,
      born(a, f) {
        const g = G(f.x, f.y);
        spray(44, f.x, g + 2, f.y, { out: [f.r * 0.5, f.r], v: [20, 90], rise: [120, 280], g: 460, floor: g, life: [0.7, 1.1], r: [1.2, 2.6], long: 2.8, trail: 0.8, shape: S.DROP, c: WATER });
        spray(12, f.x, g + 4, f.y, { out: [f.r * 0.5, f.r], v: [20, 70], rise: [30, 90], life: [0.7, 1.1], r: [9, 14], to: 28, shape: S.PUFF, c: SNOW, a: 0.55, soft: 0.1 });
        groundHoop(f.x, f.y, f.r * 0.5, f.r * 1.6, [0.7, 0.86, 0.96], 0.7);
        ring(f.x, g + 4, f.y, f.r * 3, 0.9, 0.7);
      },
      draw(a, p, f) {
        const open = Math.sin(clamp(p * 1.4) * Math.PI);
        lay(S.INK, f.x, f.y, f.r * 0.95 * open, [0.05, 0.1, 0.14], 0.9 * open, { ph: 0, seed: 0.3, up: 4 });
        for (let i = 0; i < 12; i++) {
          const an = (i / 12) * TAU;
          stand(S.SHARD, f.x + Math.cos(an) * f.r * 0.8 * open, f.y + Math.sin(an) * f.r * 0.7 * open, 16 * open, 4, [-Math.cos(an) * 8, -Math.sin(an) * 6], [0.9, 0.93, 0.94], open, { m0: 0.4, seed: i * 0.1 });
        }
      },
    },
  };
  /** Threads from the ground up to whoever stands in the middle. */
  function threads(f, age, c, add, al) {
    const g = G(f.x, f.y);
    const q = eased(age * 7);
    const N = 12;
    const at = (i, k) => {
      const an = (i / N) * TAU + f.x * 0.01;
      const [x, y] = [f.x + Math.cos(an) * f.r * 0.95, f.y + Math.sin(an) * f.r * 0.86];
      const [a, h, b] = [f.x + Math.cos(an) * 6, g + 26 + (i % 3) * 7, f.y + Math.sin(an) * 4];
      const g0 = G(x, y) + 1;
      // (they hang a little)
      return [x + (a - x) * k, g0 + (h - g0) * k - Math.sin(k * Math.PI) * 4, y + (b - y) * k];
    };
    for (let i = 0; i < N; i++) {
      const o = { add, m1: 2, near: Math.sin((i / N) * TAU) > -0.2 ? 14 : -2 };
      const mid = at(i, 0.5 * q);
      along(S.STREAK, at(i, 0), mid, 0.55, c, 0.95 * al, o);
      along(S.STREAK, mid, at(i, q), 0.55, c, 0.95 * al, o);
      for (const k of [0.24, 0.48, 0.74]) if (q > k + 0.1) along(S.STREAK, at(i, k), at(i + 1, k), 0.5, c, 0.8 * al, { ...o, m0: -0.8 });
    }
  }

  // ── what flies ──

  /** What a thing that flies lets fall behind it: one every `gap` steps it goes. */
  function sheds(sh, m, gap, let_) {
    m.gone += Math.hypot(sh.x - m.x, sh.y - m.y);
    while (m.gone > gap) {
      m.gone -= gap;
      if (rnd() < much) let_(sh.x - sh.ux * m.gone, sh.y - sh.uy * m.gone);
    }
  }
  /** The dark under it, on the ground. */
  const under = (x, y, r, a = 0.34) => lay(S.GLOW, x, y, r, [0.06, 0.05, 0.08], a, { add: 0, up: 1.4 });

  /** The crescent of a cut loosed, standing half on its side. */
  function crescent(x, h, y, sh, r, c, a, o = NONE) {
    const { ux, uy } = sh;
    plane(S.ARC, x - ux * r * 0.62, h + 2, y - uy * r * 0.62, [ux * r, -uy * r * 0.4, uy * r], [-uy * r, (0.22 - ux * 0.5) * r, ux * r], c, a, { add: 0.75, ph: -1, m0: 1.22, m1: 0.46, near: 18, ...o });
  }
  const wake = (sh, x, h, y, long, wide, c, a, o = NONE) => along(S.STREAK, [x - sh.ux * long, h, y - sh.uy * long], [x, h, y], wide, c, a, { add: 0.85, near: 14, ...o });

  const SHOT = {
    fire(sh, m, x, h, y) {
      const back = [-sh.ux * 0.96, 0.22, -sh.uy * 0.96];
      const f = now * 1.3 + m.seed * 9;
      face(S.GLOW, x, h, y, 30, FIRE, 0.4, { add: 0.9, near: 16 });
      tongue(x + sh.ux * 4, h, y + sh.uy * 4, back, 25, 14, FIRE, 1, { add: 0.2, ph: f, seed: m.seed, near: 17 });
      face(S.BLAZE, x, h, y, 14.5, FIRE, 1, { ph: 0.05 + 0.06 * Math.sin(now * 31), turn: now * 9, seed: m.seed, near: 19 });
      face(S.GLOW, x + sh.ux * 2, h, y + sh.uy * 2, 9, [1.6, 1.35, 0.85], 0.9, { add: 0.7, near: 24 });
      sheds(sh, m, 7, (px, py) => {
        toss({ at: now, life: 0.34 + rnd() * 0.22, x: px, h: h + (rnd() - 0.5) * 6, y: py, vx: sh.ux * 50, vy: sh.uy * 50, vh: 8 + rnd() * 20, drag: 2.4, r: 10, to: 6, turn: rnd() * TAU, shape: S.BLAZE, c: FIRE, seed: rnd(), hold: 0.6, near: 12 });
        toss({ at: now, life: 0.4 + rnd() * 0.4, x: px, h, y: py, vx: (rnd() - 0.5) * 70, vy: (rnd() - 0.5) * 60, vh: 20 + rnd() * 60, g: 60, r: 1.4, long: 6, shape: S.STREAK, c: EMBER, c2: [0.9, 0.18, 0.06], add: 0.8, near: 14 });
      });
      shed(x, y, 170, [1, 0.56, 0.22], 1.25);
    },
    foxfire(sh, m, x, h, y) {
      const f = now * 1.2 + m.seed * 9;
      face(S.GLOW, x, h, y, 24, FOX, 0.42, { add: 0.95, near: 14 });
      tongue(x + sh.ux * 5, h - 6, y + sh.uy * 5, [-sh.ux * 0.6, 0.8, -sh.uy * 0.6], 17, 10, FOX, 1, { add: 0.2, ph: f, seed: m.seed, near: 18 });
      face(S.GLOW, x, h - 1, y, 6, [1.1, 1.3, 1.7], 1, { add: 0.7, near: 22 });
      sheds(sh, m, 8, (px, py) => toss({ at: now, life: 0.32 + rnd() * 0.2, x: px, h: h + (rnd() - 0.5) * 5, y: py, vh: 16 + rnd() * 16, r: 6.5, to: 2.5, turn: rnd() * TAU, shape: S.BLAZE, c: FOX, add: 0.4, ph: 0.1, seed: rnd() }));
      shed(x, y, 120, FOX, 0.95);
    },
    water(sh, m, x, h, y) {
      wake(sh, x, h, y, 46, 7, WATER, 0.7, { add: 0.25, m1: 1 });
      along(S.DROP, [x - sh.ux * 12, h - 1, y - sh.uy * 12], [x + sh.ux * 9, h, y + sh.uy * 9], 6.4, WATER, 0.95, { near: 18 });
      face(S.GLOW, x + sh.ux * 3, h + 2, y + sh.uy * 3, 5, [0.9, 1.1, 1.25], 0.8, { add: 0.6, near: 20 });
      sheds(sh, m, 5, (px, py) => toss({ at: now, life: 0.3 + rnd() * 0.25, x: px, h: h + (rnd() - 0.5) * 7, y: py, vx: sh.ux * 40 + (rnd() - 0.5) * 60, vy: sh.uy * 40 + (rnd() - 0.5) * 50, vh: rnd() * 60, g: 420, r: 0.9 + rnd() * 1.2, long: 2.6, shape: S.DROP, c: WATER, seed: rnd() }));
      shed(x, y, 90, WATER, 0.35);
    },
    rock(sh, m, x, h, y, big = 1) {
      const r = 7.4 * big;
      under(x, y, r * 1.6);
      face(S.ROCK, x, h + 6, y, r, big > 1 ? [0.56, 0.55, 0.6] : STONE, 1, { turn: (now * 8) / big, seed: m.seed, near: 18 });
      sheds(sh, m, 13, (px, py) => toss({ at: now, life: 0.5, x: px, h: h + 4, y: py, vh: 6, r: 4 * big, to: 11 * big, shape: S.PUFF, c: DUST, a: 0.4, seed: rnd() }));
    },
    stone: (sh, m, x, h, y) => SHOT.rock(sh, m, x, h, y, 2),
    snowball(sh, m, x, h, y) {
      under(x, y, 18);
      face(S.ROCK, x, h + 6, y, 11, [0.93, 0.96, 1], 1, { turn: now * 5, seed: m.seed, near: 17 });
      for (let i = 0; i < 3; i++) face(S.PUFF, x + Math.cos(now * 5 + i * 2.1) * 3.4, h + 6 + Math.sin(now * 5 + i * 2.1) * 3.4, y, 13.5, SNOW, 0.95, { ph: 0, turn: now * 5 + i, seed: m.seed + i * 0.3, near: 19 + i });
      sheds(sh, m, 8, (px, py) => toss({ at: now, life: 0.5 + rnd() * 0.3, x: px, h: h + 5, y: py, vx: (rnd() - 0.5) * 30, vh: 8, g: 40, r: 6, to: 15, shape: S.PUFF, c: SNOW, a: 0.6, seed: rnd() }));
    },
    feijian(sh, m, x, h, y) {
      under(x, y, 12, 0.24);
      wake(sh, x, h, y, 84, 7, QI, 0.85);
      wake(sh, x, h, y, 60, 2.6, [1.2, 1.3, 1.3], 0.8, { near: 16 });
      const k = sh.home ? -1 : 1;
      along(S.SWORD, [x - sh.ux * 21 * k, h, y - sh.uy * 21 * k], [x + sh.ux * 17 * k, h, y + sh.uy * 17 * k], 8.5, [0.8, 0.96, 1], 1, { near: 22 });
      face(S.GLOW, x + sh.ux * 14, h, y + sh.uy * 14, 12, QI, 0.6, { add: 0.8, near: 20 });
      sheds(sh, m, 14, (px, py) => toss({ at: now, life: 0.4, x: px, h, y: py, vx: (rnd() - 0.5) * 40, vy: (rnd() - 0.5) * 40, vh: 10, r: 1.8, shape: S.GLOW, c: QI, add: 0.8, near: 12 }));
      shed(x, y, 120, QI, 0.65);
    },
    frost(sh, m, x, h, y) {
      under(x, y, 12, 0.2);
      wake(sh, x, h, y, 40, 6, ICE, 0.6);
      along(S.SHARD, [x - sh.ux * 15, h, y - sh.uy * 15], [x + sh.ux * 17, h, y + sh.uy * 17], 7, ICE, 1, { m0: 1, add: 0.2, seed: m.seed, near: 20 });
      const s = Math.sin(now * 13 + m.seed * 9) * 6;
      along(S.SHARD, [x - sh.ux * 18 - sh.uy * s, h + 4, y - sh.uy * 18 + sh.ux * s], [x - sh.ux * 3 - sh.uy * s, h + 4, y - sh.uy * 3 + sh.ux * s], 3, ICE, 0.9, { m0: 1, add: 0.2, near: 20 });
      sheds(sh, m, 9, (px, py) => {
        toss({ at: now, life: 0.55 + rnd() * 0.3, x: px, h, y: py, vx: (rnd() - 0.5) * 16, vh: -4, r: 4, to: 14, shape: S.PUFF, c: SNOW, a: 0.5, seed: rnd() });
        if (rnd() < 0.5) toss({ at: now, life: 0.4, x: px, h, y: py, vx: (rnd() - 0.5) * 40, vy: (rnd() - 0.5) * 30, g: 120, r: 4.5, to: 1, shape: S.STAR, c: ICE, add: 0.8 });
      });
      shed(x, y, 110, ICE, 0.55);
    },
    vine(sh, m, x, h, y) {
      face(S.GLOW, x, h, y, 17, LEAF, 0.8, { add: 0.9 });
      face(S.GLOW, x, h, y, 5.5, [0.95, 1.4, 0.8], 1, { add: 0.7, near: 18 });
      sheds(sh, m, 9, (px, py) => toss({ at: now, life: 0.6 + rnd() * 0.3, x: px, h, y: py, vx: (rnd() - 0.5) * 46, vy: (rnd() - 0.5) * 46, vh: rnd() * 40, g: 90, r: 3.4, spin: 8, shape: S.LEAF, c: LEAF, seed: rnd() }));
      shed(x, y, 90, LEAF, 0.6);
    },
    arrow(sh, m, x, h, y) {
      under(x, y, 9, 0.2);
      wake(sh, x - sh.ux * 12, h, y - sh.uy * 12, 56, 2.6, [0.96, 0.96, 0.92], 0.5, { add: 0.2 });
      along(S.STREAK, [x - sh.ux * 24, h, y - sh.uy * 24], [x, h, y], 1.2, [0.34, 0.25, 0.18], 1, { m1: 2, near: 16 });
      along(S.SHARD, [x - sh.ux * 4, h, y - sh.uy * 4], [x + sh.ux * 6, h, y + sh.uy * 6], 2.8, [0.6, 0.62, 0.66], 1, { near: 18 });
      along(S.LEAF, [x - sh.ux * 27, h, y - sh.uy * 27], [x - sh.ux * 17, h, y - sh.uy * 17], 3.4, [0.92, 0.9, 0.84], 1, { near: 18 });
    },
    mirror(sh, m, x, h, y) {
      const c = [1, 0.92, 0.62];
      wake(sh, x, h, y, Math.min(120, 20 + m.far), 11, [1, 0.84, 0.44], 0.6);
      wake(sh, x, h, y, Math.min(120, 20 + m.far), 3.6, [1.35, 1.25, 0.95], 0.95, { near: 18 });
      face(S.GLOW, x, h, y, 15, [1, 0.86, 0.5], 0.6, { add: 0.7, near: 18 });
      face(S.STAR, x, h, y, 17, c, 0.9, { add: 0.8, turn: now * 2, near: 22 });
      shed(x, y, 170, c, 1.1);
    },
    qi(sh, m, x, h, y) {
      wake(sh, x, h, y, 52, 7.5, QI, 0.85);
      face(S.GLOW, x, h, y, 16, QI, 0.75, { add: 1 });
      face(S.GLOW, x, h, y, 6.2, [1.2, 1.45, 1.5], 1, { add: 0.7, near: 20 });
      sheds(sh, m, 12, (px, py) => toss({ at: now, life: 0.35, x: px, h, y: py, vx: (rnd() - 0.5) * 50, vy: (rnd() - 0.5) * 50, vh: rnd() * 30, r: 2, shape: S.GLOW, c: QI, add: 0.8 }));
      shed(x, y, 110, QI, 0.7);
    },
    beads(sh, m, x, h, y) {
      under(x, y, 9, 0.24);
      wake(sh, x, h, y, 34, 5, GOLD, 0.7);
      face(S.GLOW, x, h, y, 13, GOLD, 0.7, { add: 0.9 });
      face(S.DROP, x, h, y, 5, [0.62, 0.4, 0.18], 1, { near: 20 });
      shed(x, y, 70, GOLD, 0.45);
    },
    star(sh, m, x, h, y) {
      const l = Math.min(170, 20 + m.far);
      wake(sh, x, h, y, l, 7.5, [0.55, 0.68, 1], 0.6);
      wake(sh, x, h, y, l, 2.2, [1.3, 1.35, 1.5], 1, { near: 18 });
      face(S.STAR, x, h, y, 20, STAR, 0.95, { add: 0.8, turn: 0.3 * Math.sin(now * 7), near: 24 });
      sheds(sh, m, 11, (px, py) => toss({ at: now, life: 0.5 + rnd() * 0.3, x: px, h, y: py, vx: (rnd() - 0.5) * 26, vy: (rnd() - 0.5) * 26, vh: -14, r: 4, to: 1, shape: S.STAR, c: STAR, add: 0.8 }));
      shed(x, y, 140, STAR, 0.9);
    },
    soul(sh, m, x, h, y) {
      const f = now * 0.9 + m.seed * 9;
      face(S.GLOW, x, h, y, 26, SOUL, 0.5, { add: 0.85 });
      tongue(x + sh.ux * 6, h - 1, y + sh.uy * 6, [-sh.ux, 0.1, -sh.uy], 26, 10, SOUL, 0.95, { add: 0.3, ph: f, seed: m.seed, near: 18 });
      face(S.GLOW, x, h, y, 7, [1.15, 1.25, 1.4], 1, { add: 0.7, near: 22 });
      sheds(sh, m, 9, (px, py) => toss({ at: now, life: 0.7 + rnd() * 0.4, x: px, h, y: py, vx: Math.sin(now * 9) * 22, vh: 12, r: 4, to: 11, shape: S.PUFF, c: SOUL, a: 0.5, add: 0.3, seed: rnd() }));
      shed(x, y, 110, SOUL, 0.6);
    },
    swordqi(sh, m, x, h, y) {
      const r = Math.max(24, (sh.r || 10) * 1.9);
      wake(sh, x, h, y, Math.min(130, m.far + 8), 8, QI, 0.55);
      for (let k = 3; k >= 1; k--) if (m.far > k * 13) crescent(x - sh.ux * k * 13, h, y - sh.uy * k * 13, sh, r * (1 - k * 0.07), QI, 0.42 - k * 0.1, { seed: m.seed });
      crescent(x, h, y, sh, r, QI, 1, { seed: m.seed });
      sheds(sh, m, 12, (px, py) => {
        toss({ at: now, life: 0.3 + rnd() * 0.2, x: px, h, y: py, vx: sh.ux * 60 - sh.uy * (rnd() - 0.5) * 130, vy: sh.uy * 60 + sh.ux * (rnd() - 0.5) * 130, vh: rnd() * 50, drag: 3, r: 1.2, long: 8, shape: S.STREAK, c: QI, add: 0.7 });
        if (rnd() < 0.5) toss({ at: now, life: 0.55, x: px, h: G(px, py) + 4, y: py, vx: -sh.uy * (rnd() - 0.5) * 70, vy: sh.ux * (rnd() - 0.5) * 70, vh: 14, drag: 2, r: 4, to: 12, shape: S.PUFF, c: DUST, a: 0.36, seed: rnd() });
      });
      shed(x, y, 150, QI, 0.9);
    },
    foeqi(sh, m, x, h, y) {
      const r = Math.max(22, (sh.r || 9) * 1.9);
      wake(sh, x, h, y, Math.min(60, m.far + 8), 6, FOE, 0.55);
      if (m.far > 14) crescent(x - sh.ux * 13, h, y - sh.uy * 13, sh, r * 0.92, FOE, 0.34, { seed: m.seed });
      crescent(x, h, y, sh, r, FOE, 1, { seed: m.seed, m2: 1 });
      shed(x, y, 120, FOE, 0.75);
    },
    bloodqi(sh, m, x, h, y) {
      const r = Math.max(24, (sh.r || 10) * 1.9);
      wake(sh, x, h, y, Math.min(70, m.far + 8), 6, BLOOD, 0.6, { add: 0.3, m1: 1 });
      crescent(x, h, y, sh, r, BLOOD, 1, { seed: m.seed, m2: 1, add: 0.15 });
      sheds(sh, m, 9, (px, py) => toss({ at: now, life: 0.4 + rnd() * 0.3, x: px, h, y: py, vx: (rnd() - 0.5) * 50, vy: (rnd() - 0.5) * 50, vh: rnd() * 50, g: 340, floor: G(px, py) + 1, r: 0.9 + rnd() * 1.2, long: 2.6, shape: S.DROP, c: BLOOD, seed: rnd() }));
      shed(x, y, 120, BLOOD, 0.8);
    },
  };

  // ── how you and they are ──

  /** Loops about you, from the ground up: a snake's body, vines. */
  function coils(x, y, g, turns, r, top, wide, c, dark, spin) {
    const pts = [];
    const N = Math.round(turns * 15);
    for (let i = 0; i <= N; i++) {
      const q = i / N;
      const an = q * turns * TAU + spin;
      pts.push([x + Math.cos(an) * r * (1 - q * 0.2), g + 3 + q * top, y + Math.sin(an) * r * (1 - q * 0.2)]);
    }
    // (what is behind you first, and behind you)
    for (const front of [false, true]) {
      for (const [w, col, over] of [[wide * 1.25, dark, 0], [wide * 0.86, c, 1]]) {
        for (let i = 1; i < pts.length; i++) {
          const [P, Q] = [pts[i - 1], pts[i]];
          if ((P[2] + Q[2]) / 2 > y !== front) continue;
          const j = (k, z) => P[k] + (Q[k] - P[k]) * z;
          const e = over ? 0.25 : 0.06;
          along(S.STREAK, [j(0, -e), j(1, -e), j(2, -e)], [j(0, 1 + e), j(1, 1 + e), j(2, 1 + e)], w, col, 1, { m1: 2, near: (front ? 12 : -4) + over });
        }
      }
    }
  }

  function yours(w, lift) {
    if (!me) return;
    const g = G(w.x, w.y) + lift;
    const [x, y] = [w.x, w.y];
    // 靈力 drawn in to the hand as you cast
    const a = me.act;
    if (a?.kind === 'cast' && a.at > 0.18 && a.t < a.at) {
      const p = a.t / a.at;
      const c = (GLOW[a.k?.fx] || [150, 225, 235]).map((v) => v / 255);
      lay(S.CIRCLE, x, y, 34 * eased(p * 2), c, 0.85, { add: 0.8, m0: now * 1.6, ph: 0, seed: 0.4 });
      often('gather', 40, () => {
        const an = rnd() * TAU;
        const d = 34 + rnd() * 16;
        toss({ at: now, life: 0.24, x: x + Math.cos(an) * d, h: g + 12 + rnd() * 34, y: y + Math.sin(an) * d, vx: -Math.cos(an) * d * 3.6, vy: -Math.sin(an) * d * 3.6, vh: 10, r: 1.3, long: 9, shape: S.STREAK, c, add: 0.7, soft: 0.3 });
      });
    }
    if (me.dash && !me.dash.k?.blink) {
      const d = me.dash;
      often('dash', 70, () => {
        const s = (rnd() - 0.5) * 22;
        toss({ at: now, life: 0.2 + rnd() * 0.12, x: x - d.uy * s, h: g + 6 + rnd() * 40, y: y + d.ux * s, vx: -d.ux * 60, vy: -d.uy * 60, r: 1.2, long: 24, trail: 5, shape: S.STREAK, c: d.k ? QI : [0.92, 0.96, 1], a: 0.7, add: 0.35 });
        if (rnd() < 0.4) toss({ at: now, life: 0.5, x, h: g + 3, y, vx: -d.ux * 30 + s, vy: -d.uy * 30, vh: 14, r: 5, to: 14, shape: S.PUFF, c: DUST, a: 0.4, seed: rnd() });
      });
    }
    if (me.regen) {
      often('regen', 16, () => {
        const an = rnd() * TAU;
        if (rnd() < 0.3) toss({ at: now, life: 1.1, x: x + Math.cos(an) * 16, h: g + 3, y: y + Math.sin(an) * 14, vx: -Math.sin(an) * 22, vy: Math.cos(an) * 22, vh: 42, r: 3, spin: 5, shape: S.LEAF, c: LEAF, seed: rnd(), soft: 0.15 });
        else toss({ at: now, life: 1, x: x + Math.cos(an) * 15, h: g + 3, y: y + Math.sin(an) * 13, vh: 46, r: 2.6, to: 1.2, shape: S.GLOW, c: [0.5, 0.95, 0.48], add: 0.9, soft: 0.15 });
      });
      shed(x, y, 86, LEAF, 0.36 + 0.08 * Math.sin(now * 5));
    }
    // 劍陣: real swords going round you, each with the light of its way behind it
    if (me.array) {
      const Z = me.array;
      const al = clamp(Z.left / 0.4);
      lay(S.CIRCLE, x, y, Z.r * 0.62, QI, 0.5 * al, { add: 0.8, m0: Z.ang * 0.35, ph: 0, seed: 0.7 });
      const list = [];
      for (let i = 0; i < Z.n; i++) list.push(Z.ang + (i / Z.n) * TAU);
      list.sort((q, z) => Math.sin(q) - Math.sin(z));
      for (const an of list) {
        const [c, s] = [Math.cos(an), Math.sin(an)];
        const [bx, by] = [x + c * Z.r, y + s * Z.r];
        const h = g + 25 + Math.sin(now * 3 + an) * 3;
        const near = s > 0 ? 16 : 6;
        const b = an - 0.5;
        const r = Z.r + 5;
        plane(S.ARC, x, h, y, [Math.cos(b) * r, 0, Math.sin(b) * r], [-Math.sin(b) * r, 0, Math.cos(b) * r], QI, 0.85 * al, { add: 0.8, ph: 0.36, seed: an * 0.1, m0: 0.5, m1: 0.17, near });
        along(S.SWORD, [bx + s * 22, h, by - c * 22], [bx - s * 22, h, by + c * 22], 7, [0.8, 0.96, 1], al, { near: near + 5 });
        face(S.GLOW, bx, h, by, 15, QI, 0.4 * al, { add: 1, near });
        shed(bx, by, 74, QI, 0.45 * al);
      }
    }
    if (me.faxiang) {
      const last = SHENTONG.faxiang.last;
      const al = clamp(Math.min((last - me.faxiang.left) / 0.6, me.faxiang.left / FAXIANG_FADE));
      const h = g + 128;
      face(S.GLOW, x, h, y - 16, 110, GOLD, (0.24 + 0.2 * night) * al, { add: 0.9, near: -16 });
      face(S.HALO, x, h + 4, y - 14, 54, [1, 0.7, 0.24], (0.6 + 0.35 * night) * al, { add: 0.9, turn: now * 0.25, near: -14 });
      often('faxiang', 16, () => {
        const an = rnd() * TAU;
        toss({ at: now, life: 1.5, x: x + Math.cos(an) * 40, h: g + 4, y: y - 8 + Math.sin(an) * 26, vh: 70, r: 2.4, to: 0.8, shape: S.GLOW, c: GOLD, add: 0.9, soft: 0.1 });
      });
      shed(x, y, 280, GOLD, 0.4 * al);
    }
    if (me.held) {
      const H = me.held;
      if (H.ice) {
        for (let i = 0; i < 11; i++) {
          const an = (i / 11) * TAU + 0.2;
          const k = [1, 0.5, 0.8, 0.42, 0.9, 0.62][i % 6];
          stand(S.SHARD, x + Math.cos(an) * 13, y + Math.sin(an) * 9, 34 * k, 3.2 + 3 * k, [Math.cos(an) * 5 * k, Math.sin(an) * 2], i % 3 ? [0.5, 0.78, 1] : [0.8, 0.94, 1], 0.92, { m0: 1, add: 0.2, seed: i * 0.2, near: Math.sin(an) > 0 ? 8 : -2 });
        }
        often('held', 6, () => toss({ at: now, life: 0.9, x: x + (rnd() - 0.5) * 24, h: g + 6, y: y + 4, vh: 8, r: 5, to: 13, shape: S.PUFF, c: SNOW, a: 0.4, seed: rnd() }));
      } else if (H.web) threads({ x, y, r: 30 }, 1, [0.95, 0.94, 0.9], 0, 1);
      else if (H.jaws) {
        // (its teeth in you, and it pulls)
        const d = Math.hypot(x - H.by.x, y - H.by.y) || 1;
        const dir = [(x - H.by.x) / d, (y - H.by.y) / d];
        teeth({ x: x - dir[0] * 22, y: y - dir[1] * 22, dir, reach: 62 }, 0.36 + 0.03 * Math.sin(now * 13), [1, 0.97, 0.9], 0);
        often('held', 9, () => toss({ at: now, life: 0.5, x: x + (rnd() - 0.5) * 18, h: g + 20, y: y + 4, vx: (rnd() - 0.5) * 50, vh: 40 + rnd() * 50, g: 380, floor: g + 1, r: 1.4, long: 2.4, shape: S.DROP, c: [0.72, 0.13, 0.1], a: 0.9, near: 24 }));
      } else if (H.root) coils(x, y, g, 2.4, 13, 24, 3, [0.32, 0.54, 0.22], [0.1, 0.2, 0.08], 0.4);
      else coils(x, y, g, 2.6, 15 - Math.sin(now * 9), 30, 5, [0.44, 0.54, 0.36], [0.14, 0.19, 0.12], now * 0.4);
    }
  }

  function shells(w, lift) {
    if (!me) return;
    const h = G(w.x, w.y) + lift + 29;
    if (me.ward) {
      const al = clamp(me.ward.left / 0.4) * (0.62 + 0.12 * Math.sin(now * 8));
      face(S.SHELL, w.x, h, w.y, 27, GOLD, al, { tall: 1.26, add: 0.8, seed: 0.3, near: 34 });
      often('ward', 5, () => toss({ at: now, life: 0.8, x: w.x + (rnd() - 0.5) * 34, h: h - 24, y: w.y + 8, vh: 50, r: 1.2, long: 8, shape: S.STREAK, c: GOLD, add: 0.7, soft: 0.2 }));
      shed(w.x, w.y, 90, GOLD, 0.4);
    }
    if (me.shield > 0) {
      const k = 1 + 1.1 * (1 - eased((now - shellAt) / 0.32));
      const r = (now - struckAt) / 0.4;
      face(S.SHELL, w.x, h, w.y, 29 * k, r < 1 ? [0.6, 0.84, 1] : [0.4, 0.7, 1], 0.92, { tall: 1.26, add: 0.8, m0: r > 0 && r < 1 ? r : 0, seed: 0.7, near: 36 });
      shed(w.x, w.y, 96, [0.42, 0.68, 1], 0.42);
    }
  }

  /** (3.1) A ring of the thunder that comes for 胡三娘 (world/foxfight.js): small lightning round its rim, sparks off it, a light on the ground; and before it comes down, a thread of it from the cloud. */
  function thunderRing(b) {
    const g = G(b.x, b.y);
    const p = b.wind ? clamp(b.st / b.wind) : 0;
    const on = b.state === 'read' ? 0.3 + 0.7 * Math.abs(Math.sin(b.st * 8)) : b.state === 'lost' ? 0.55 : 1;
    const n = Math.floor(now * 13);
    for (let i = 0; i < 4 + 3 * p; i++) {
      const q = Math.abs(Math.sin((n + i * 3.7 + b.n * 11.3) * 12.9898) * 43758.5453) % 1;
      const an = q * TAU;
      const to = an + 0.5 + ((q * 7) % 1) * 0.5;
      const [x0, y0, x1, y1] = [b.x + Math.cos(an) * b.r, b.y + Math.sin(an) * b.r, b.x + Math.cos(to) * b.r, b.y + Math.sin(to) * b.r];
      along(S.BOLT, [x0, G(x0, y0) + 3, y0], [x1, G(x1, y1) + 4 + 12 * ((q * 3) % 1), y1], 7 + 5 * p, THUNDER, 0.85 * on, { add: 0.9, seed: q, m0: 0.9, near: 18 });
    }
    often(`ring${b.id}`, (8 + 26 * p) * on, () => {
      const an = rnd() * TAU;
      toss({ at: now, life: 0.45, x: b.x + Math.cos(an) * b.r, h: g + 3, y: b.y + Math.sin(an) * b.r, vh: 60 + rnd() * 80, r: 1.1, long: 7, shape: S.STREAK, c: THUNDER, add: 0.8, soft: 0.2 });
    });
    if (p > 0) along(S.STREAK, [b.x + 30, g + 470, b.y - 40], [b.x, g, b.y], 8 + 22 * p, THUNDER, 0.1 + 0.2 * p, { add: 0.9, m1: 2, near: 20 });
    shed(b.x, b.y, b.r * 3.4, THUNDER, (0.34 + 0.6 * p) * on);
  }

  function theirs(b) {
    if (b.state === 'gone' || b.state === 'vanished' || b.state === 'hide' || (b.fade || 0) > 0.6) return;
    const g = G(b.x, b.y);
    const tall = topOf(b) || b.R.tall * TALL;
    const wide = Math.max(8, b.R.body);
    if (b.state === 'dead') return;
    if (b.burn) {
      for (let i = 0; i < 4; i++) {
        const an = i * 1.7 + b.x * 0.05;
        const up = 0.12 + ((i * 0.37 + b.y * 0.01) % 1) * 0.6;
        face(S.FLAME, b.x + Math.cos(an) * wide * 0.6, g + tall * up + 7, b.y + 4 + Math.sin(an) * 3, 8 + (i % 2) * 3, FIRE, 0.92, { tall: 1.5, add: 0.3, ph: now * 1.1 + i, seed: i * 0.23, near: 22 });
      }
      often(`burn${b.uid}`, 9, () => toss({ at: now, life: 0.7, x: b.x + (rnd() - 0.5) * wide * 1.6, h: g + rnd() * tall, y: b.y + 5, vx: (rnd() - 0.5) * 20, vh: 50 + rnd() * 40, r: 1.2, long: 5, shape: S.STREAK, c: EMBER, c2: [0.9, 0.2, 0.08], add: 0.8 }));
      shed(b.x, b.y, 100, [1, 0.55, 0.22], 0.8 + 0.1 * Math.sin(now * 17));
    }
    if (b.chill) {
      often(`chill${b.uid}`, 8, () => {
        if (rnd() < 0.45) glint(b.x + (rnd() - 0.5) * wide * 1.8, g + rnd() * tall, b.y + 5, 5.5, ICE, 0.35);
        else toss({ at: now, life: 0.9, x: b.x + (rnd() - 0.5) * wide * 1.8, h: g + 5, y: b.y + 5, vh: 6, r: 5, to: 13, shape: S.PUFF, c: SNOW, a: 0.4, seed: rnd() });
      });
    }
    if (b.state === 'stun') {
      for (let i = 0; i < 3; i++) {
        const an = now * 5 + (i * TAU) / 3;
        face(S.STAR, b.x + Math.cos(an) * 13, g + tall + 4 + Math.sin(an * 2) * 1.5, b.y + Math.sin(an) * 8, 5.4, GOLD, 1, { add: 0.6, turn: now * 3, near: 16 });
      }
    }
    if ((b.enraged || b.redEyes) && b.side !== 'ally') {
      lay(S.GLOW, b.x, b.y, wide * 2.6, [0.95, 0.16, 0.1], 0.42 + 0.12 * Math.sin(now * 6), { add: 0.7 });
      often(`rage${b.uid}`, b.K.boss ? 26 : 14, () => {
        const an = rnd() * TAU;
        toss({ at: now, life: 0.8, x: b.x + Math.cos(an) * wide * 1.1, h: g + 3 + rnd() * tall * 0.5, y: b.y + 3 + Math.sin(an) * wide * 0.7, vh: 50 + rnd() * 40, r: 2, long: 6, shape: S.STREAK, c: [1, 0.2, 0.12], add: 0.6, soft: 0.2 });
      });
    }
    // a blow being gathered: red sparks drawn in to it, and at the last a glint
    if (b.state === 'windup' && b.side !== 'ally' && b.aggro) {
      const p = clamp(b.st / (b.wind || 0.5));
      const [ax, ay] = b.aim || [b.face || 1, 0];
      const at = [b.x + ax * wide * 0.7, g + tall * 0.62, b.y + ay * wide * 0.5];
      often(`wind${b.uid}`, 10 + 16 * p, () => {
        const an = rnd() * TAU;
        const d = 20 + rnd() * 16;
        toss({ at: now, life: 0.26, x: at[0] + Math.cos(an) * d, h: at[1] + (rnd() - 0.5) * 30, y: at[2] + Math.sin(an) * d, vx: -Math.cos(an) * d * 3.3, vy: -Math.sin(an) * d * 3.3, r: 1.1, long: 8, shape: S.STREAK, c: [1, 0.4, 0.28], add: 0.5, soft: 0.3 });
      });
      if (p > 0.72) face(S.STAR, ...at, 13 * Math.sin(((p - 0.72) / 0.28) * Math.PI), [1, 0.62, 0.5], 1, { add: 0.7, near: 24 });
    }
    // (劍池's swords gather over where they will come down, points to the ground)
    if (b.state === 'windup' && b.zones && BEAST_MOVES[b.move]?.fx === 'swordrain') {
      const p = clamp(b.st / (b.wind || 1));
      const R = BEAST_MOVES[b.move].radius * 0.84;
      for (const [zx, zy] of b.zones) for (const [x, y, i, an] of about({ x: zx, y: zy }, RAIN, R)) {
        const q = clamp(p * 2.2 - i * 0.12);
        if (q > 0) sword(x, y, i, an, RAIN_UP + 26 * (1 - q) + 3 * Math.sin(now * 5 + i * 2 + zx), 0.85 * q, 0.7 * Math.sin(now * 60 + i) * p);
      }
    }
    if ((b.state === 'windup' || b.state === 'leap') && BEAST_MOVES[b.move]?.fx === 'spin') whirls(b, g, wide);
    if (b.state === 'leap') often(`leap${b.uid}`, 34, () => {
      toss({ at: now, life: 0.5, x: b.x + (rnd() - 0.5) * wide, h: g + 3, y: b.y + (rnd() - 0.5) * 6, vh: 16, r: 5, to: 15, shape: S.PUFF, c: wet(b.x, b.y) ? FOAM : DUST, a: 0.42, seed: rnd() });
      if (rnd() < 0.5) toss({ at: now, life: 0.22, x: b.x + (rnd() - 0.5) * wide * 1.4, h: g + rnd() * tall, y: b.y, vx: -(b.aim?.[0] || 0) * 60, vy: -(b.aim?.[1] || 0) * 60, r: 1.1, long: 22, trail: 5, shape: S.STREAK, c: [0.96, 0.95, 0.9], a: 0.5, add: 0.2 });
    });
  }

  /** (3.2) 老黿 in its shell, going round: the air torn in rings about it, water and mud off the rim of it the way it turns. */
  function whirls(b, g, wide) {
    const k = b.state === 'leap' ? 1 : clamp((b.st / (b.wind || 1)) * 1.7 - 0.5);
    if (k <= 0) return;
    const r = wide * 1.45;
    for (let i = 0; i < 3; i++) {
      const a0 = now * 20 + (i * TAU) / 3;
      const pts = [];
      for (let j = 7; j >= 0; j--) {
        const a = a0 - j * 0.22;
        pts.push([b.x + Math.sin(a) * r, g + 8 + i * 5, b.y + Math.cos(a) * r]);
      }
      drawn(pts, (q) => 0.4 + 2.6 * q, [0.92, 0.97, 1], 0.5 * k, { add: 0.35, near: 16 });
    }
    const on = wet(b.x, b.y);
    often(`spin${b.uid}`, 48 * k, () => {
      const a = rnd() * TAU;
      const [sn, cs] = [Math.sin(a), Math.cos(a)];
      const v = 130 + rnd() * 130;
      toss({ at: now, life: 0.55, x: b.x + sn * r * 0.8, h: g + 7 + rnd() * 9, y: b.y + cs * r * 0.8, vx: sn * 50 + cs * v, vy: cs * 50 - sn * v, vh: 40 + rnd() * 90, g: 420, floor: g + 1, r: 1.2 + rnd() * 1.4, long: 2.6, trail: 0.7, shape: S.DROP, c: on || rnd() < 0.4 ? FOAM : [0.36, 0.31, 0.22], a: 0.9, near: 14 });
    });
  }

  /**
   * What plays about a beast by its nature (gl/beasts.js auras): fire along its back, fox-fire at the end of a tail, small
   * lightning, frost falling from it, a light it goes about in. seat(st, bone, p): where a point of it is.
   */
  function nature({ key, st, auras, a }, seat) {
    const k = st.size;
    auras.forEach((u, i) => {
      const [x, h, y] = seat(st, u.bone, u.p);
      const id = `${key}~${i}`;
      const c = u.col ? u.col.map((v) => v / 255) : null;
      if (u.of === 'flame' || u.of === 'foxfire') {
        const col = u.of === 'flame' ? FIRE : FOX;
        const r = u.r * (0.92 + 0.12 * Math.sin(now * 9 + i * 2));
        face(S.FLAME, x, h + r * 1.05, y, r, col, 0.9 * a, { tall: 1.5, add: 0.35, ph: now * 1.2 + i * 0.41, seed: (i * 0.29 + st.seed) % 1, near: 16 });
        often(id, 2.4, () => toss({ at: now, life: 0.7, x: x + (rnd() - 0.5) * r * 2, h: h + r, y: y + 2, vx: (rnd() - 0.5) * 16, vh: 40 + rnd() * 30, r: 1.1, long: 5, shape: S.STREAK, c: u.of === 'flame' ? EMBER : FOX, c2: u.of === 'flame' ? [0.9, 0.2, 0.08] : [0.16, 0.24, 0.9], add: 0.8 }));
        if (!i || u.tip) shed(x, y, u.of === 'flame' ? 110 : 70, col, ((u.of === 'flame' ? 0.6 : 0.3) + 0.06 * Math.sin(now * 15 + i)) * a);
      } else if (u.of === 'spark') {
        // (now here, now there, and most of the time nowhere)
        const slot = Math.floor(now * 11 + i * 0.37);
        const g = (n) => {
          const v = Math.sin(slot * 12.9898 + n * 78.233 + st.seed * 37) * 43758.5453;
          return v - Math.floor(v);
        };
        if (g(1) < 0.42) {
          const [p, q] = [0, 1].map((e) => [x + (g(2 + e) - 0.5) * u.r * 2, h + (g(4 + e) - 0.2) * u.r, y + (g(6 + e) - 0.5) * u.r * 1.4]);
          along(S.BOLT, p, q, 3.4, STORM, 0.95 * a, { add: 0.8, seed: g(8), near: 18 });
          shed(x, y, 90, STORM, 0.7 * a);
        }
      } else if (u.of === 'frost') often(id, 6, () => {
        const an = rnd() * TAU;
        const [px, py] = [x + Math.cos(an) * u.r * rnd(), y + Math.sin(an) * u.r * 0.7 * rnd()];
        if (rnd() < 0.35) glint(px, h + (rnd() - 0.3) * 16 * k, py + 4, 5, ICE, 0.35);
        else toss({ at: now, life: 1.2, x: px, h: G(px, py) + 4 + rnd() * 8, y: py + 3, vx: Math.cos(an) * 8, vy: Math.sin(an) * 6, vh: 4, r: 5, to: 14, shape: S.PUFF, c: SNOW, a: 0.36 * a, soft: 0.2, seed: rnd() });
      });
      else if (u.of === 'grace') {
        face(S.GLOW, x, h + 2, y, u.r * (1 + 0.05 * Math.sin(now * 1.4)), c, (0.07 + 0.06 * night) * a, { add: 0.9, near: 4 });
        often(id, 2.2, () => toss({ at: now, life: 1.9, x: x + (rnd() - 0.5) * u.r, h: G(x, y) + 4 + rnd() * 10, y: y + (rnd() - 0.5) * u.r * 0.6 + 4, vx: (rnd() - 0.5) * 8, vh: 14 + rnd() * 10, r: 1.5, to: 0.5, shape: S.GLOW, c, a: 0.85 * a, add: 0.7, soft: 0.25 }));
        shed(x, y, u.r * 2.6, c, 0.24 * a);
      }
    });
  }

  function ground(pl) {
    const al = Math.min(1, (now - pl.t0) / 0.25) * clamp((pl.until - now) / 0.6);
    if (al < 0.02) return;
    const key = pl;
    const some = (rate, up) => often(key, rate, () => {
      const an = rnd() * TAU;
      const d = Math.sqrt(rnd()) * pl.r * 0.85;
      const [x, y] = [pl.x + Math.cos(an) * d, pl.y + Math.sin(an) * d];
      up(x, G(x, y) + 2, y);
    });
    if (pl.kind === 'fire') {
      const n = clamp(Math.round((pl.r * pl.r) / 150), 3, 8);
      for (const [x, y, i] of [...about(pl, n, pl.r * 0.82)].sort((a, b) => a[1] - b[1])) {
        const k = 9 + (i % 3) * 3;
        face(S.FLAME, x, G(x, y) + k * 1.15, y, k, FIRE, al, { tall: 1.45 + 0.15 * Math.sin(now * 9 + i), add: 0.3, ph: now + i * 0.37, seed: (i * 0.29 + pl.x * 0.013) % 1, near: 10 });
      }
      some(6, (x, h, y) => toss({ at: now, life: 0.8, x, h, y, vx: (rnd() - 0.5) * 16, vh: 44 + rnd() * 34, r: 1.2, long: 5, shape: S.STREAK, c: EMBER, c2: [0.9, 0.2, 0.08], add: 0.8 }));
      shed(pl.x, pl.y, pl.r * 3.2, [1, 0.54, 0.22], al * (0.85 + 0.12 * Math.sin(now * 13 + pl.x)));
    } else if (pl.kind === 'venom') {
      some(15, (x, h, y) => (rnd() < 0.5 ? toss({ at: now, life: 0.6, x, h, y, vh: 10, r: 1, to: 4, shape: S.DROP, c: VENOM, a: 0.8 }) : toss({ at: now, life: 1.3, x, h, y, vh: 14, r: 5, to: 15, shape: S.PUFF, c: [0.5, 0.66, 0.28], a: 0.32, soft: 0.2, seed: rnd() })));
      shed(pl.x, pl.y, pl.r * 1.9, VENOM, 0.3 * al);
    } else if (pl.kind === 'blood') {
      some(6, (x, h, y) => toss({ at: now, life: 0.9, x, h, y, vh: 34, r: 1.6, to: 0.8, shape: S.DROP, c: BLOOD, soft: 0.1 }));
      shed(pl.x, pl.y, pl.r * 1.9, BLOOD, 0.4 * al);
    } else if (pl.kind === 'ice') {
      some(4, (x, h, y) => (rnd() < 0.5 ? glint(x, h + 2, y, 7, WHITE, 0.4) : toss({ at: now, life: 1.4, x, h, y, vh: 6, r: 6, to: 16, shape: S.PUFF, c: SNOW, a: 0.3, soft: 0.2, seed: rnd() })));
      shed(pl.x, pl.y, pl.r * 1.8, ICE, 0.25 * al);
    } else if (pl.kind === 'water') {
      for (let k = 0; k < 2; k++) {
        const an = now * (3.2 + k) + k * 3;
        const r = pl.r * (0.96 - k * 0.3);
        plane(S.ARC, pl.x, G(pl.x, pl.y) + 3 + k * 2, pl.y, [Math.cos(an) * r, 0, Math.sin(an) * r], [-Math.sin(an) * r, 0, Math.cos(an) * r], WATER, 0.5 * al, { add: 0.1, ph: 0.36, seed: k * 0.4, m0: 1.7, m1: 0.2, near: 12 });
      }
      some(5, (x, h, y) => toss({ at: now, life: 0.5, x, h, y, vh: 60, g: 260, r: 1.8, shape: S.DROP, c: WATER }));
    } else if (pl.kind === 'sand') some(5, (x, h, y) => toss({ at: now, life: 0.8, x, h, y, vx: -(y - pl.y) * 1.6, vy: (x - pl.x) * 1.6, vh: 5, r: 5, to: 12, shape: S.PUFF, c: SAND, a: 0.36, soft: 0.2, seed: rnd() }));
    else if (pl.kind === 'ink' || pl.kind === 'mo') some(5, (x, h, y) => toss({ at: now, life: 1.3, x, h, y, vh: 18, r: 2.2, to: 0.7, shape: S.INK, ph: 0.1, c: pl.kind === 'ink' ? RED : MO, soft: 0.2, seed: rnd() }));
  }

  function clear() {
    acts = [];
    waves = [];
    blind = 0;
    seen = new WeakSet();
    trails = new WeakMap();
    owed = new Map();
    K.live.length = 0;
    shellAt = struckAt = -9;
  }

  return {
    group: K.group,
    /** Does it draw this itself (so that the painted one is left out)? */
    knows: (kind) => kind in FX,
    shoots: (kind) => kind in SHOT,
    /**
     * One frame. o: { s, C, camera, dt, dark, ground (how high a point is; of water, its face), wet (whether there is water there), shed(x, y, r, red, green, blue, a), lift (how high
     * above the ground you are), much (0…1: how many bits fly), nature: those with something playing about them (gl/creatures.js),
     * seat: where a point of one of them is }
     */
    frame(o) {
      const at = o.C.t;
      if (C !== o.C || at < now - 0.001) clear();
      C = o.C;
      me = C.me;
      step = Math.min(0.1, Math.max(0, at - now));
      if (at - now > 1) K.live.length = 0;
      now = at;
      G = o.ground;
      wet = o.wet || wet;
      // (by day the ground is bright already: a flame hardly shows on it)
      const lamp = 0.14 + 0.44 * o.dark;
      shed = (x, y, r, c, a) => o.shed(x, y, r, c[0], c[1], c[2], a * lamp);
      night = o.dark;
      much = o.much ?? 1;
      blind = Math.max(0, blind * Math.exp(-o.dt * 11) - o.dt * 0.02);
      K.begin(o.camera);
      const w = o.s.world;
      const far = (x, y) => Math.abs(x - w.x) > 900 || Math.abs(y - w.y) > 900;
      for (const f of C.fx) {
        if (seen.has(f)) continue;
        seen.add(f);
        const D = FX[f.kind];
        if (!D || far(f.x, f.y)) continue;
        const a = { f, D, t0: f.t0, dur: D.dur(f), seed: rnd(), turn: rnd() * TAU, foe: f.foe !== undefined ? f.foe : f.kind === 'cut', run: 1 };
        acts.push(a);
        if (now - f.t0 < 0.25) D.born(a, f);
        else if (D === FX.hitfx) acts.pop();
      }
      for (const pl of C.pools || []) if (!far(pl.x, pl.y)) ground(pl);
      for (const b of C.guard?.bolts || []) if (!b.done && !far(b.x, b.y)) thunderRing(b);
      if (C.cage) caged(C.cage);
      const yan = C.jie?.yan?.him;
      if (yan?.state === 'windup' && BEAST_MOVES[yan.move]?.drag) drawnIn(yan, BEAST_MOVES[yan.move]);
      if (C.sip !== undefined && now - C.sip < 1.3 && now >= C.sip) steam(w, now - C.sip);
      if (!w.swim) yours(w, o.lift || 0);
      for (const b of C.beasts || []) if (!far(b.x, b.y)) theirs(b);
      for (const q of o.nature || []) nature(q, o.seat);
      acts = acts.filter((a) => now - a.t0 < a.dur);
      for (const a of acts) {
        const age = Math.max(0, now - a.t0);
        a.D.draw?.(a, Math.min(1, age / a.dur), a.f, age);
      }
      for (const sh of C.shots) {
        const D = SHOT[sh.kind] || SHOT.qi;
        let m = trails.get(sh);
        const h = G(sh.x, sh.y) + 23;
        if (!m) {
          trails.set(sh, (m = { x: sh.x, y: sh.y, h, gone: 0, far: 0, seed: rnd() }));
          const c = OF[sh.kind];
          if (c && sh.kind !== 'arrow' && sh.kind !== 'rock' && sh.kind !== 'stone' && sh.kind !== 'snowball') burst(sh.x, h, sh.y, 8, 24, c, 0.2, { a: 0.7 });
        }
        m.far += Math.hypot(sh.x - m.x, sh.y - m.y);
        // (over uneven ground it does not jump up and down)
        m.h += (h - m.h) * 0.3;
        D(sh, m, sh.x, m.h, sh.y);
        m.x = sh.x;
        m.y = sh.y;
      }
      K.fly(now);
      shells(w, o.lift || 0);
      K.end();
      waves = waves.filter((q) => now - q.t0 < q.life && now >= q.t0 - 0.5);
      if (owed.size > 300) owed.clear();
    },
    /** What it does to the picture itself. on(x, h, y) → where that is on the screen (0…1, up); unit: one step of the world, as a share of the screen's height. */
    look(L, on, unit) {
      L.uBlinding.value = Math.min(0.3, blind);
      const W = L.uWaves.value;
      const list = waves.slice(-4);
      for (let i = 0; i < 4; i++) {
        const q = list[i];
        if (!q) {
          W[i].set(0, 0, 0, 0);
          continue;
        }
        const p = clamp((now - q.t0) / q.life);
        const [u, v] = on(q.x, q.h, q.y);
        W[i].set(u, v, q.far * unit * eased(p), q.k * (1 - p) ** 1.5);
      }
    },
    clear,
    /** How high the head of one that is in the round stands (null: a card). */
    topOf: (b) => topOf(b),
    get count() {
      return [...K.count, acts.length];
    },
    dispose: () => K.dispose(),
  };
}
