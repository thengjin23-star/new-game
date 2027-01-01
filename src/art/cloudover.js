// (3.2) The 劫雲 over you, for both views (world/leijie.js): nobody looks up in this picture, so what is seen of it is what it
// does to the ground — a shadow with a torn edge that comes after you, a step behind, a light going about inside it; and along
// the top of the picture the underside of it, hanging lower each day. Once it falls, the sky is a storm's (sky.js).

import { cloudAway, cloudDays, cloudWaits, WAIT } from '../world/leijie.js';
import { fbm, hash2 } from '../world/noise.js';

/** How far it reaches from you, in world units. */
const REACH = 330;
const SW = 320;
const SH = 224;

/** Its shadow, painted once: thick in the middle, torn at the edge (two of them, so the edge is never still). */
let sheets = null;
function shadow(seed) {
  const c = document.createElement('canvas');
  c.width = SW;
  c.height = SH;
  const g = c.getContext('2d');
  const img = g.createImageData(SW, SH);
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const u = (x / SW) * 2 - 1;
    const v = (y / SH) * 2 - 1;
    const torn = fbm(x / 34 + seed, y / 30 + seed * 3, seed) * 0.62 + fbm(x / 11, y / 10, seed + 5) * 0.2;
    const k = Math.max(0, Math.min(1, (1.02 - Math.hypot(u, v) - torn * 0.62) * 2.5));
    const i = (y * SW + x) * 4;
    img.data[i] = 22;
    img.data[i + 1] = 24;
    img.data[i + 2] = 38;
    img.data[i + 3] = Math.round(255 * k * k * (3 - 2 * k));
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Where it has got to (it follows; it does not stand still over you as if it were nailed there). */
const at = { x: 0, y: 0, t: -1, s: null };

/** How bright the light inside it is at t: now and then, and oftener as its days go. */
function flicker(t, k) {
  const every = 5.2 - 3.4 * k;
  const n = Math.floor(t / every);
  const p = (t / every - n) * every - hash2(n, 3, 907) * (every - 0.8);
  if (p < 0 || p > 0.5) return [0, n];
  return [(p < 0.07 ? p / 0.07 : 1 - (p - 0.07) / 0.43) * (Math.floor(p * 26) % 3 === 1 ? 0.45 : 1), n];
}

/** proj(x, y): where a spot on the ground is in the picture. */
export function drawCloudOver(ctx, s, W, H, t, proj) {
  if (!cloudWaits(s) || cloudAway(s) || !proj) {
    at.s = null;
    return;
  }
  sheets ||= [shadow(3), shadow(11)];
  const w = s.world;
  const dt = Math.min(0.2, Math.max(0, t - at.t));
  if (at.s !== s || Math.hypot(at.x - w.x, at.y - w.y) > 700) Object.assign(at, { x: w.x, y: w.y, s });
  const ease = 1 - Math.exp(-dt * 1.5);
  at.x += (w.x - at.x) * ease;
  at.y += (w.y - at.y) * ease;
  at.t = t;
  const k = 1 - Math.min(WAIT, cloudDays(s)) / WAIT;
  const [cx, cy] = proj(at.x, at.y);
  const rx = Math.abs(proj(at.x + REACH, at.y)[0] - cx);
  const ry = Math.max(rx * 0.5, Math.abs(proj(at.x, at.y + REACH)[1] - cy));
  ctx.save();
  ctx.globalAlpha = 0.3 + 0.16 * k;
  sheets.forEach((c, i) => {
    const sway = 0.05 * Math.sin(t * (0.21 + i * 0.13) + i * 2);
    const grow = 1.08 + 0.05 * Math.sin(t * 0.17 + i * 3);
    ctx.drawImage(c, cx - rx * grow * (1 + sway), cy - ry * grow, rx * 2 * grow, ry * 2 * grow);
  });
  // the light inside it
  const [f, n] = flicker(t, k);
  if (f > 0) {
    const a = hash2(n, 7, 908) * Math.PI * 2;
    const x = cx + Math.cos(a) * rx * 0.45;
    const y = cy + Math.sin(a) * ry * 0.45;
    const r = rx * (0.5 + 0.3 * hash2(n, 9, 909));
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(214,226,255,${0.5 * f})`);
    g.addColorStop(1, 'rgba(150,176,255,0)');
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalCompositeOperation = 'source-over';
  }
  // the underside of it, along the top of the picture
  const low = H * (0.1 + 0.16 * k);
  ctx.globalAlpha = 0.5 + 0.3 * k;
  for (let i = 0; i < 4; i++) {
    const wd = W * 0.62;
    const x = W * (i / 3) - wd / 2 + Math.sin(t * 0.09 + i * 1.7) * W * 0.04;
    ctx.drawImage(sheets[i % 2], x, -low * (1.1 + 0.16 * (i % 2)), wd, low * 2);
  }
  ctx.restore();
}
