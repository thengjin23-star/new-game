// (3.0) What lives in the light and the dark of 天傾, for both views (docs/3.0天傾做法.md 三, 九): the eye in its rock;
// what shines when it is shut — the fire of 候門坡, the stars that still have light in them; the lightning that walks
// over 雷澤; the haze along the foot of the sky. Nothing here is kept: it is all worked out from where things are and
// from the time.

import { SKY, LAMP } from '../world/geo.js';
import { fallenStars, STAR_LIGHT } from '../world/fallen.js';
import { LIGHT } from '../world/dark.js';
import { eyeLid } from '../world/candle.js';
import { poiVisible } from '../world/explore.js';
import { POIS } from '../world/places.js';
import { hash2, vnoise } from '../world/noise.js';
import { regionIdAt } from '../world/terrain.js';
import { INK, rgba } from './ink.js';

// ── the eye ──

/** How big it is, in world units, its foot (the lower lid's bottom) at the middle of the lower edge. */
export const EYE_W = 356;
export const EYE_H = 150;
/** Where on the rock it is set: a little out from the wall. */
export const eyeSpot = () => (LAMP ? { x: LAMP.at[0], y: LAMP.at[1] - 4 } : null);

const HALF = 138;
const MID = -66;

/** The opening between the lids, k open (0..1): the outline, traced on ctx. */
function opening(ctx, k, grow = 0) {
  const up = 58 * k + grow;
  const down = 44 * k + grow;
  const w = HALF + grow * 1.2;
  ctx.beginPath();
  ctx.moveTo(-w, MID + 6);
  ctx.bezierCurveTo(-w * 0.55, MID - up * 1.18, w * 0.42, MID - up * 1.24, w, MID - 8);
  ctx.bezierCurveTo(w * 0.5, MID + down * 1.2, -w * 0.5, MID + down * 1.26, -w, MID + 6);
  ctx.closePath();
}

/**
 * 燭陰's eye: as long as a street, set in the wall of the valley, looking south over it. 直目 — the pupil stands
 * upright, and wavers, as a flame does. lid: how wide it is open (0: a long seam in the rock, a little red in it).
 */
export function drawEye(ctx, t, lid) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // the rock it is in: brow and cheek, laid in great scales, dark red under the dust
  const rock = ctx.createLinearGradient(0, MID - 84, 0, 0);
  rock.addColorStop(0, 'rgba(84,62,60,1)');
  rock.addColorStop(0.5, 'rgba(62,46,48,1)');
  rock.addColorStop(1, 'rgba(48,38,42,1)');
  ctx.fillStyle = rock;
  ctx.beginPath();
  for (let i = 0; i <= 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    const q = 1 + 0.05 * Math.sin(a * 7 + 1) + 0.035 * Math.sin(a * 13);
    const x = Math.cos(a) * (HALF + 36) * q;
    const y = MID + 2 + Math.sin(a) * (Math.sin(a) > 0 ? 64 : 80) * q;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  // the scales, row over row
  for (let r = 0; r < 9; r++) {
    for (let c = -11; c <= 11; c++) {
      const x = (c + (r % 2) * 0.5) * 17;
      const y = MID - 82 + r * 17;
      const h = hash2(r, c + 40, 1461);
      ctx.fillStyle = `rgba(${Math.round(104 + 34 * h)},${Math.round(60 + 16 * h)},${Math.round(54 + 14 * h)},0.42)`;
      ctx.beginPath();
      ctx.arc(x, y, 10.5, 0.05, Math.PI - 0.05);
      ctx.fill();
      ctx.strokeStyle = 'rgba(26,18,22,0.6)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }
  ctx.restore();
  // the lids: thick, folded, darker toward the opening
  opening(ctx, Math.max(0.04, lid), 15);
  ctx.fillStyle = 'rgba(40,28,32,0.9)';
  ctx.fill();
  opening(ctx, Math.max(0.04, lid), 9);
  ctx.strokeStyle = 'rgba(150,92,74,0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (lid > 0.04) {
    ctx.save();
    opening(ctx, lid);
    ctx.clip();
    // red gold, brightest about the pupil
    const g = ctx.createRadialGradient(4, MID - 4, 4, 4, MID - 4, HALF);
    g.addColorStop(0, 'rgba(255,246,206,1)');
    g.addColorStop(0.2, 'rgba(255,212,112,1)');
    g.addColorStop(0.48, 'rgba(240,136,52,1)');
    g.addColorStop(0.8, 'rgba(178,52,34,1)');
    g.addColorStop(1, 'rgba(92,22,24,1)');
    ctx.fillStyle = g;
    ctx.fillRect(-HALF - 10, MID - 80, HALF * 2 + 20, 150);
    // the fibres of it, running out from the middle and stirring
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const h = hash2(i, 3, 1462);
      const r0 = 17 + 9 * h;
      const r1 = 46 + 62 * hash2(i, 4, 1462);
      const wave = 0.05 * Math.sin(t * 0.8 + i * 1.7);
      ctx.strokeStyle = i % 3 ? `rgba(255,232,150,${0.16 + 0.22 * h})` : `rgba(120,26,20,${0.2 + 0.24 * h})`;
      ctx.lineWidth = 0.8 + 1.4 * h;
      ctx.beginPath();
      ctx.moveTo(4 + Math.cos(a) * r0, MID - 4 + Math.sin(a) * r0);
      ctx.quadraticCurveTo(4 + Math.cos(a + wave) * r1 * 0.6, MID - 4 + Math.sin(a + wave) * r1 * 0.6, 4 + Math.cos(a) * r1 * 1.3, MID - 4 + Math.sin(a) * r1);
      ctx.stroke();
    }
    // the pupil: upright, the edge of it licking like a flame's
    const flame = (w, h) => {
      ctx.beginPath();
      for (let i = 0; i <= 26; i++) {
        const q = i / 26;
        const wd = w * Math.sin(Math.min(1, q * 1.1) * Math.PI) ** 0.8 * (1 + 0.2 * Math.sin(q * 11 - t * 3.1));
        const x = 4 - wd + 2.4 * Math.sin(q * 6 - t * 1.7);
        const y = MID - 4 + h * (0.5 - q);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      for (let i = 26; i >= 0; i--) {
        const q = i / 26;
        const wd = w * Math.sin(Math.min(1, q * 1.1) * Math.PI) ** 0.8 * (1 + 0.2 * Math.sin(q * 11 - t * 3.1 + 2));
        ctx.lineTo(4 + wd + 2.4 * Math.sin(q * 6 - t * 1.7), MID - 4 + h * (0.5 - q));
      }
      ctx.closePath();
    };
    flame(17, 106);
    ctx.fillStyle = 'rgba(255,250,220,0.55)';
    ctx.fill();
    flame(11, 98);
    ctx.fillStyle = 'rgba(28,12,20,1)';
    ctx.fill();
    // the lid's shadow over the top of it; a wet shine
    const sh = ctx.createLinearGradient(0, MID - 66 * lid, 0, MID - 66 * lid + 40);
    sh.addColorStop(0, 'rgba(40,10,14,0.75)');
    sh.addColorStop(1, 'rgba(40,10,14,0)');
    ctx.fillStyle = sh;
    ctx.fillRect(-HALF, MID - 70, HALF * 2, 70);
    ctx.fillStyle = 'rgba(255,255,244,0.85)';
    ctx.beginPath();
    ctx.ellipse(-30, MID - 26 * lid, 12, 5 * lid, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    opening(ctx, lid);
    ctx.strokeStyle = 'rgba(20,8,12,0.95)';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else {
    // shut: a seam the length of it, and what little gets out
    ctx.beginPath();
    ctx.moveTo(-HALF, MID + 6);
    ctx.bezierCurveTo(-HALF * 0.5, MID + 22, HALF * 0.5, MID + 20, HALF, MID - 8);
    ctx.strokeStyle = 'rgba(16,8,12,1)';
    ctx.lineWidth = 4.4;
    ctx.stroke();
    ctx.strokeStyle = `rgba(214,74,40,${0.5 + 0.16 * Math.sin(t * 0.7)})`;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  // folds in the brow above it, a crease below
  ctx.strokeStyle = 'rgba(22,14,18,0.75)';
  for (let i = 0; i < 3; i++) {
    ctx.lineWidth = 2 - i * 0.5;
    ctx.beginPath();
    ctx.moveTo(-HALF * (0.9 - i * 0.12), MID - 30 - 26 * lid - i * 9);
    ctx.bezierCurveTo(-HALF * 0.4, MID - 58 - 34 * lid - i * 9, HALF * 0.45, MID - 60 - 34 * lid - i * 9, HALF * (0.96 - i * 0.12), MID - 36 - 20 * lid - i * 9);
    ctx.stroke();
  }
  ctx.restore();
}

// ── what shines in the dark ──

const STARLIGHT = [206, 222, 255];
const OF_STAR = { star_warm: [255, 140, 84], star_tall: [150, 240, 216], star_frost: [214, 240, 255] };

/**
 * The lights of 天傾 while it is dark, within `far` of (x, y): { x, y, up (how high it hangs), r (how far it reaches), c, a }.
 * The same that keep 天蠹 off (world/dark.js): what you see is what is safe.
 */
export function skyLamps(s, x, y, far, t) {
  const out = [];
  if (!SKY || !LAMP) return out;
  const near = (p) => Math.abs(p.x - x) < far && Math.abs(p.y - y) < far;
  for (const st of fallenStars()) {
    if (st.kind !== 'bright' || !near(st)) continue;
    out.push({ x: st.x, y: st.y, up: 5, r: STAR_LIGHT, c: STARLIGHT, a: 0.62 + 0.2 * Math.sin(t * (0.7 + (st.seed % 7) * 0.13) + st.turn) });
  }
  for (const p of POIS) {
    if (!near(p) || !(p.fire || p.lit?.(s)) || !poiVisible(s, p)) continue;
    if (p.fire) out.push({ x: p.x, y: p.y, up: 14, r: LIGHT.fire, c: [255, 178, 98], a: 0.95 + 0.05 * Math.sin(t * 7), fire: true });
    else {
      const kind = typeof p.sprite === 'function' ? p.sprite(s) : p.sprite;
      const c = OF_STAR[kind] || (kind === 'light_hole' ? [255, 232, 184] : STARLIGHT);
      const breath = kind === 'star_warm' ? 0.35 + 0.65 * (0.5 + 0.5 * Math.sin((t + p.x * 0.01) * 1.15)) : 1;
      out.push({ x: p.x, y: p.y, up: 10, r: LIGHT.lit, c, a: 0.95 * breath, hole: kind === 'light_hole' });
    }
  }
  return out;
}

// ── 雷澤's lightning ──

/** Where it can come down: spots over the marsh (worked out once a map). */
let SPOTS = null;
let spotsFor = null;
function marshSpots() {
  if (spotsFor === SKY) return SPOTS;
  spotsFor = SKY;
  SPOTS = [];
  for (let y = 340; y < 1600; y += 86) for (let x = 2660; x < 4860; x += 92) {
    const px = x + (hash2(x, y, 1471) - 0.5) * 70;
    const py = y + (hash2(x, y, 1472) - 0.5) * 60;
    if (regionIdAt(px, py) === 'leize') SPOTS.push([px, py]);
  }
  return SPOTS;
}

const EVERY = 1.9;
const LASTS = 0.42;

/** The strokes of lightning there are at time t within `far` of (x, y): { x, y, p (0..1 through it), seed }. */
export function bolts(t, x, y, far = 900) {
  if (!SKY) return [];
  const out = [];
  const at = marshSpots();
  if (!at.length || !at.some(([a, b]) => Math.abs(a - x) < far && Math.abs(b - y) < far)) return out;
  for (let lane = 0; lane < 3; lane++) {
    const k = Math.floor(t / EVERY + lane / 3);
    const since = t - (k - lane / 3) * EVERY;
    if (since > LASTS || hash2(k, lane, 1473) > 0.62) continue;
    // (of a dozen spots, the one nearest you: it is seen, wherever over the marsh you are)
    let best = null;
    for (let n = 0; n < 12; n++) {
      const q = at[Math.floor(hash2(k * 13 + n, lane, 1474) * at.length)];
      const d = Math.hypot(q[0] - x, q[1] - y);
      if (d > 90 && d < far && (!best || d < best[2])) best = [q[0], q[1], d];
    }
    if (best) out.push({ x: best[0], y: best[1], p: since / LASTS, seed: k * 7 + lane, d: best[2] });
  }
  return out;
}

/** One stroke, out of the low sky down to the water, and running out over it. proj(x, y, up) → the screen; px: a line's width there. */
export function drawBolt(ctx, proj, px, b, up = 330) {
  const flick = b.p < 0.3 ? 1 : b.p < 0.42 ? 0.25 : Math.max(0, 1 - (b.p - 0.42) / 0.58);
  if (flick <= 0.02) return;
  const pts = [];
  const N = 9;
  for (let i = 0; i <= N; i++) {
    const q = i / N;
    const off = i === N ? 0 : (hash2(b.seed, i, 1475) - 0.5) * 74 * (1 - q * 0.55);
    pts.push(proj(b.x + off, b.y, up * (1 - q)));
  }
  const trace = (list) => {
    ctx.beginPath();
    list.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  const branch = [pts[3], ...[1, 2, 3].map((i) => proj(b.x + (hash2(b.seed, 20 + i, 1476) - 0.2) * 40 * i, b.y, up * (0.66 - i * 0.12)))];
  for (const [w, c, a] of [[13, [120, 150, 255], 0.16], [5, [170, 196, 255], 0.42], [1.9, [252, 253, 255], 1]]) {
    ctx.strokeStyle = rgba(c, a * flick);
    ctx.lineWidth = w * px;
    trace(pts);
    ctx.stroke();
    ctx.lineWidth = w * px * 0.6;
    trace(branch);
    ctx.stroke();
  }
  // over the water: thin crooked threads, running out from where it struck
  ctx.strokeStyle = rgba([190, 212, 255], 0.8 * flick);
  ctx.lineWidth = 1.2 * px;
  for (let n = 0; n < 6; n++) {
    const a = (n / 6) * Math.PI * 2 + b.seed;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const d = (i / 4) * (26 + 74 * b.p);
      const [x, y] = proj(b.x + Math.cos(a) * d + (hash2(b.seed + n, i, 1477) - 0.5) * 13, b.y + Math.sin(a) * d + (hash2(b.seed + n, i, 1478) - 0.5) * 13, 0);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// ── the foot of the sky ──

/** Puffs of haze the colour of old paper along the line where the sky meets the ground, within `far` of (x, y): { x, y, up, r, a }. */
export function hemHaze(x, y, far, t) {
  const out = [];
  if (!SKY) return out;
  const L = Math.hypot(SKY.b[0] - SKY.a[0], SKY.b[1] - SKY.a[1]);
  const vx = (SKY.b[0] - SKY.a[0]) / L;
  const vy = (SKY.b[1] - SKY.a[1]) / L;
  const mid = (x - SKY.a[0]) * vx + (y - SKY.a[1]) * vy;
  for (let v = Math.floor((mid - far) / 84) * 84; v < mid + far; v += 84) {
    if (v < -200 || v > L + 200) continue;
    const h = hash2(Math.round(v / 84), 7, 1481);
    const out2 = -40 + 90 * h + 16 * Math.sin(t * 0.13 + v);
    const px = SKY.a[0] + vx * v - vy * out2 + 22 * Math.sin(t * 0.09 + h * 9);
    const py = SKY.a[1] + vy * v + vx * out2;
    if (Math.abs(px - x) > far || Math.abs(py - y) > far) continue;
    out.push({ x: px, y: py, up: 16 + 24 * h, r: 96 + 60 * h, a: 0.13 + 0.09 * vnoise(v / 200, t * 0.05, 1482) });
  }
  return out;
}

/** How much light falls from the eye itself on what is about it, for the flat view: a wide warm round before it. */
export function eyeGlow(ctx, s) {
  const e = eyeSpot();
  const lid = eyeLid(s);
  if (!e || lid < 0.03) return;
  const g = ctx.createRadialGradient(e.x, e.y + 40, 20, e.x, e.y + 40, 520);
  g.addColorStop(0, `rgba(255,190,96,${0.34 * lid})`);
  g.addColorStop(0.4, `rgba(255,150,70,${0.13 * lid})`);
  g.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(e.x - 520, e.y - 480, 1040, 1040);
}

/** (kept with the rest: the ink these are drawn in) */
export const EYE_INK = INK;
