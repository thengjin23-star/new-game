// 天傾 (3.0), painted onto its ground: the pillar of the sky lying where it fell, and the sky lying where it came down.
// Both the flat world and the 3D one take their ground from art/worldview.js paintGround, a tile at a time, and these
// lay their paint over it: so everything here is placed by hash of where it is, never by the tile — two tiles that
// share an edge must agree on it.

import { SKY, RIDGES, LAMP, T } from '../world/geo.js';
import { skyLine, world } from '../world/terrain.js';
import { STRUCTURES } from '../world/places.js';
import { awayFrom } from '../world/candle.js';
import { fallenStars } from '../world/fallen.js';
import { hash2, vnoise, fbm } from '../world/noise.js';

const FONT = "'LXGW WenKai TC', 'Kaiti TC', 'STKaiti', 'BiauKai', serif";
const css = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;

// ── the pillar ──

/** The stone, from its lit crown to its dark flanks. */
const STONE = { crown: [92, 90, 96], flank: [50, 49, 56], line: [22, 21, 26], worn: [142, 136, 134], face: [118, 112, 110] };

/** How far it lies to either side at `s` along it: less at a broken end, and torn there. */
function halfAt(r, [s0, s1, r0, r1], s, n) {
  const W = r.top + r.side;
  const k = Math.min(1, (s - s0) / (r0 * 0.42), (s1 - s) / (r1 * 0.42));
  const torn = (hash2(Math.round(s / 14), n, 1431) - 0.5) * 26 * (1 - k);
  return Math.max(10, W * (0.5 + 0.5 * Math.max(0, k)) + torn);
}

/**
 * The fallen pillar, from above: a round shaft of black stone, its flutes running along it (closer together toward its
 * flanks, as it turns away from you), a joint wherever one drum sat on the next, and at the ends where it broke, torn
 * stone and what fell off it. flat: for the flat picture (the shape is all in the paint: shade the flanks, and cast its
 * shadow); in 3D the ground itself is round there.
 */
export function fallenPillar(ctx, x0, y0, x1, y1, detail, flat) {
  for (const r of RIDGES) {
    const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
    const ux = (r.b[0] - r.a[0]) / len;
    const uy = (r.b[1] - r.a[1]) / len;
    // (across: + is its north side, as everywhere else: world/terrain.js ridgeAt)
    const nx = ux < 0 ? -uy : uy;
    const ny = ux < 0 ? ux : -ux;
    const W = r.top + r.side;
    // is any of it in this tile?
    let near = false;
    let from = Infinity;
    let to = -Infinity;
    for (const [px, py] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
      const s = (px - r.a[0]) * ux + (py - r.a[1]) * uy;
      from = Math.min(from, s);
      to = Math.max(to, s);
    }
    const mid = [(x0 + x1) / 2, (y0 + y1) / 2];
    const off = Math.abs((mid[0] - r.a[0]) * nx + (mid[1] - r.a[1]) * ny);
    if (off < W + 60 + Math.hypot(x1 - x0, y1 - y0) / 2 && to > -60 && from < len + 60) near = true;
    if (!near) continue;
    ctx.save();
    // (x: along it from its foot, y: across it, + to its north)
    ctx.transform(ux, uy, nx, ny, r.a[0], r.a[1]);
    r.pieces.forEach((P, n) => {
      const [s0, s1] = P;
      if (to < s0 - 80 || from > s1 + 80) return;
      const a = Math.max(s0, Math.floor((from - 40) / 14) * 14);
      const b = Math.min(s1, to + 40);
      const outline = () => {
        ctx.beginPath();
        const pts = [];
        for (let s = a; s <= b; s += 14) pts.push(s);
        if (pts[pts.length - 1] < b) pts.push(b);
        pts.forEach((s, k) => (k ? ctx.lineTo(s, halfAt(r, P, s, n)) : ctx.moveTo(s, halfAt(r, P, s, n))));
        for (let k = pts.length - 1; k >= 0; k--) ctx.lineTo(pts[k], -halfAt(r, P, pts[k], n + 7));
        ctx.closePath();
      };
      if (b <= a) return;
      if (flat) {
        // its shadow, on the side away from the eye (there is no sun: the light comes along the ground from the west)
        const mx = r.a[0] + ux * ((s0 + s1) / 2);
        const my = r.a[1] + uy * ((s0 + s1) / 2);
        const away = LAMP ? awayFrom(mx, my) : { x: 0.8, y: 0.6 };
        ctx.save();
        for (const [k, al] of [[1, 0.13], [0.7, 0.13], [0.4, 0.13]]) {
          ctx.save();
          ctx.translate((away.x * ux + away.y * uy) * 78 * k, (away.x * nx + away.y * ny) * 78 * k);
          outline();
          ctx.fillStyle = css([36, 28, 34], al);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
      ctx.save();
      outline();
      ctx.clip();
      // round: in 3D the ground itself turns to the light, so only a little darker at its flanks; flat, the side toward
      // the eye (the south) lit, the other in its own shadow
      const g = ctx.createLinearGradient(0, W, 0, -W);
      const c = STONE;
      const turn = flat
        ? [[0, [33, 32, 39]], [0.28, [54, 52, 60]], [0.5, [88, 85, 91]], [0.72, [122, 113, 110]], [0.9, [104, 91, 85]], [1, [58, 52, 53]]]
        : [[0, c.flank], [0.22, [70, 68, 75]], [0.42, c.crown], [0.62, [84, 81, 87]], [0.86, [62, 60, 67]], [1, c.flank]];
      for (const [at, col] of turn) g.addColorStop(at, css(col, 1));
      ctx.fillStyle = g;
      ctx.fillRect(a - 20, -W - 20, b - a + 40, W * 2 + 40);
      if (detail) {
        // the flutes: evenly round it, so closer together the further they turn away
        for (let k = -8; k <= 8; k++) {
          const at = W * Math.sin((k / 9) * (Math.PI / 2));
          ctx.beginPath();
          for (let s = a; s <= b; s += 28) {
            const y = at + (vnoise(s / 60, k * 3.1, 1432) - 0.5) * 3;
            if (s === a) ctx.moveTo(s, y);
            else ctx.lineTo(s, y);
          }
          ctx.strokeStyle = css(c.line, 0.5);
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.translate(0, 2.2);
          ctx.strokeStyle = css(c.worn, 0.2);
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.translate(0, -2.2);
        }
        // the chisel's marks, across the grain
        for (let q = Math.floor(a / 22); q <= b / 22; q++) {
          for (let m = 0; m < 3; m++) {
            const hs = hash2(q, m, 1433);
            if (hs > 0.62) continue;
            const y = (hash2(q, m, 1434) - 0.5) * W * 1.7;
            const s = q * 22 + hs * 30;
            ctx.beginPath();
            ctx.moveTo(s, y - 4);
            ctx.lineTo(s + 7, y + 4);
            ctx.strokeStyle = css(hs < 0.3 ? c.worn : c.line, 0.24);
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
        }
      }
      // the joints between its drums: each sat on the last, bowed a little as you see them from above
      const DRUM = 196;
      for (let q = Math.floor(a / DRUM) - 1; q <= b / DRUM + 1; q++) {
        const s = q * DRUM + (hash2(q, n, 1435) - 0.5) * 60;
        if (s < s0 + 40 || s > s1 - 40) continue;
        const bow = (y) => s - 15 * (1 - (y / W) ** 2);
        const path = (shift) => {
          ctx.beginPath();
          for (let y = -W; y <= W; y += 12) (y === -W ? ctx.moveTo(bow(y) + shift, y) : ctx.lineTo(bow(y) + shift, y));
        };
        path(0);
        ctx.strokeStyle = css(c.line, 0.85);
        ctx.lineWidth = 4;
        ctx.stroke();
        path(3.4);
        ctx.strokeStyle = css(c.worn, 0.35);
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      // where it broke: the stone's inside, paler, torn in long splinters back from the end
      for (const [end, dir, reach] of [[s0, 1, P[2]], [s1, -1, P[3]]]) {
        const deep = Math.min(150, reach * 0.62);
        if (dir < 0 && n === r.pieces.length - 1) continue; // (its head was never broken: the sky lies on it)
        for (let m = -7; m <= 7; m++) {
          const h = hash2(m, n * 2 + (dir > 0 ? 0 : 1), 1436);
          const y = (m / 7) * W * 0.94;
          const L = deep * (0.35 + 0.65 * h);
          ctx.beginPath();
          ctx.moveTo(end - dir * 20, y - 9);
          ctx.lineTo(end + dir * L, y + (h - 0.5) * 9);
          ctx.lineTo(end - dir * 20, y + 9);
          ctx.closePath();
          ctx.fillStyle = css(c.face, 0.5 + 0.3 * h);
          ctx.fill();
          ctx.strokeStyle = css(c.line, 0.45);
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }
      ctx.restore();
      // its edge, inked
      outline();
      ctx.strokeStyle = css(c.line, flat ? 0.8 : 0.4);
      ctx.lineWidth = flat ? 2.6 : 1.6;
      ctx.stroke();
      // the pieces that came off it when it broke, by its ends
      for (const [end, dir] of [[s0, -1], [s1, 1]]) {
        if (dir > 0 && n === r.pieces.length - 1) continue;
        for (let m = 0; m < 26; m++) {
          const s = end + dir * (6 + 62 * hash2(m, n + 20, 1437) ** 1.5);
          const y = (hash2(m, n + 20, 1438) - 0.5) * W * 1.9;
          const z = 3 + 8 * hash2(m, n + 20, 1439) ** 2;
          ctx.beginPath();
          for (let q = 0; q < 6; q++) {
            const an = (q / 6) * Math.PI * 2 + z;
            const rr = z * (0.75 + 0.5 * hash2(m * 7 + q, n, 1440));
            if (q) ctx.lineTo(s + Math.cos(an) * rr, y + Math.sin(an) * rr);
            else ctx.moveTo(s + Math.cos(an) * rr, y + Math.sin(an) * rr);
          }
          ctx.closePath();
          ctx.fillStyle = css(hash2(m, n, 1441) < 0.4 ? c.face : c.crown, 0.9);
          ctx.fill();
          ctx.strokeStyle = css(c.line, 0.6);
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
      }
    });
    ctx.restore();
  }
}

// ── the sky ──

/**
 * What is written on the sky, seen from its back: the first thing the book did in front of you (content/events/town.js
 * town_breakup). It is ink come through from the other side, so every character is the wrong way round, and the
 * columns run the wrong way too.
 */
const WRITING = '林家大門外圍滿了人沈家的管事站在台階上手捧一紙婚書聲音大得半條街都聽得見我家小姐已被青雲宗長老看中不日便要入宗修行林家少爺修為盡失這門親事作罷人群裡響起一陣哄笑台階下那個叫林塵的少年攥著拳頭指節發白一言不發三年之後我親自登門';
/** The paper, by how the light lies on a fold of it. */
const SHEET = { base: [233, 223, 196], light: [247, 240, 220], shade: [196, 180, 148], ink: [58, 48, 42] };
/** How wide a fold is, and how far apart the characters stand. */
const FOLD = 128;
const PITCH = 150;

/** How far in under the sky a point is, along its folds (which wander). */
const bendAt = (x, y, d) => d + 46 * (vnoise(x / 340, y / 340, 1403) - 0.5) + 30 * (vnoise(x / 150, y / 150, 1405) - 0.5);

/** The hem of the sky, where it lies on the ground: a point of it, so far along the line it came down on. */
function hemAt(v) {
  const L = Math.hypot(SKY.b[0] - SKY.a[0], SKY.b[1] - SKY.a[1]);
  const vx = (SKY.b[0] - SKY.a[0]) / L;
  const vy = (SKY.b[1] - SKY.a[1]) / L;
  const x = SKY.a[0] + vx * v;
  const y = SKY.a[1] + vy * v;
  // (as world/terrain.js cuts it out of the ground: in and out a little; + is the land's side)
  const out = 52 * (fbm(x / 110, y / 110, 1401) - 0.5) + 5 * (vnoise(v / 17, 0.5, 1448) - 0.5);
  return [x - vy * out, y + vx * out];
}

/**
 * Where the sky has come down on the ground: old paper, yellowed, in long folds along the line where it touched; and
 * through it, big and back to front, the ink of what is written on its other side.
 */
export function fallenSky(ctx, x0, y0, x1, y1, detail) {
  if (!SKY) return;
  // (a tile wholly on the land's side has none of it)
  if (Math.min(skyLine(x0, y0), skyLine(x1, y0), skyLine(x0, y1), skyLine(x1, y1)) > 80) return;
  const L = Math.hypot(SKY.b[0] - SKY.a[0], SKY.b[1] - SKY.a[1]);
  const vx = (SKY.b[0] - SKY.a[0]) / L; // along the line
  const vy = (SKY.b[1] - SKY.a[1]) / L;
  const hem = [];
  for (let v = -300; v <= L + 300; v += 12) hem.push(hemAt(v));
  const line = () => {
    ctx.beginPath();
    hem.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  // its shadow on the ground before it
  line();
  ctx.strokeStyle = css([54, 44, 34], 0.16);
  ctx.lineWidth = 34;
  ctx.stroke();
  ctx.strokeStyle = css([54, 44, 34], 0.2);
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.save();
  line();
  // (all that lies behind it: to the corner)
  ctx.lineTo(hem[hem.length - 1][0] + vy * 4000, hem[hem.length - 1][1] - vx * 4000);
  ctx.lineTo(hem[0][0] + vy * 4000, hem[0][1] - vx * 4000);
  ctx.closePath();
  ctx.clip();
  // the sheet: its colour by how the fold turns it to the light (worked out small, and laid down large and smooth; the
  // samples stand on one grid whatever the tile, and run past its edges, so the next tile's agree)
  const STEP = detail ? 10 : 40;
  const c = SHEET;
  const sx = Math.floor(x0 / STEP) - 2;
  const sy = Math.floor(y0 / STEP) - 2;
  const sw = Math.ceil(x1 / STEP) + 2 - sx;
  const sh = Math.ceil(y1 / STEP) + 2 - sy;
  const small = document.createElement('canvas');
  small.width = sw;
  small.height = sh;
  const sctx = small.getContext('2d');
  const img = sctx.createImageData(sw, sh);
  for (let j = 0; j < sh; j++) {
    for (let i = 0; i < sw; i++) {
      const x = (sx + i + 0.5) * STEP;
      const y = (sy + j + 0.5) * STEP;
      const d = -skyLine(x, y);
      if (d < -90) continue;
      const u = (((bendAt(x, y, d) / FOLD) % 1) + 1) % 1;
      // (a fold: a long pale back, and a short dark side turned away)
      const k = u < 0.72 ? 0.35 + 0.65 * Math.sin((u / 0.72) * Math.PI) : -Math.sin(((u - 0.72) / 0.28) * Math.PI);
      const to = k > 0 ? c.light : c.shade;
      const a = Math.abs(k) * (0.75 + 0.4 * (vnoise(x / 90, y / 90, 1406) - 0.5));
      const at = (j * sw + i) * 4;
      for (let q = 0; q < 3; q++) img.data[at + q] = Math.round(c.base[q] + (to[q] - c.base[q]) * a);
      img.data[at + 3] = 255;
    }
  }
  sctx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(small, sx * STEP, sy * STEP, sw * STEP, sh * STEP);
  // the ink from its other side: columns of characters, back to front
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let q = Math.floor(x0 / PITCH) - 2; q <= x1 / PITCH + 2; q++) {
    for (let p = Math.floor(y0 / PITCH) - 2; p <= y1 / PITCH + 2; p++) {
      const x = (q + 0.5) * PITCH + (hash2(q, p, 1442) - 0.5) * 20;
      const y = (p + 0.5) * PITCH + (hash2(q, p, 1443) - 0.5) * 20;
      const d = -skyLine(x, y);
      if (d < -40) continue;
      // (columns read down, and — as you see them from behind — from left to right)
      const n = (((q * 23 + p) % WRITING.length) + WRITING.length) % WRITING.length;
      const wet = hash2(q, p, 1444);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((hash2(q, p, 1445) - 0.5) * 0.1);
      ctx.scale(-1, 1);
      ctx.font = `700 ${Math.round(104 + 12 * wet)}px ${FONT}`;
      // (nearer its hem the ink shows through plainer: it is only one sheet thick there)
      ctx.fillStyle = css(c.ink, (0.24 + 0.18 * wet) * Math.max(0.45, 1 - d / 1400));
      ctx.fillText(WRITING[n], 0, 0);
      ctx.restore();
    }
  }
  ctx.restore();
  // its hem, inked; and a little of its thickness
  line();
  ctx.strokeStyle = css([250, 244, 226], 0.9);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.translate(-vy * 2.6, vx * 2.6);
  line();
  ctx.strokeStyle = css([86, 70, 50], 0.85);
  ctx.lineWidth = 1.7;
  ctx.stroke();
  ctx.restore();
}

// ── the light along the ground ──

/** How tall each growing or lying thing stands, and half how wide, for the shadow it throws. */
const TALL = { pine: [54, 9], dead: [46, 5], leaf: [48, 12], dark: [56, 12], thorn: [10, 7], bush: [11, 8], rock: [17, 11], pillar: [40, 6], tussock: [6, 4] };

/** One shadow: from the foot of a thing, away from the eye, narrowing and fading as it goes. */
function cast(ctx, x, y, half, long, a) {
  const d = awayFrom(x, y);
  const px = -d.y * half;
  const py = d.x * half;
  const ex = x + d.x * long;
  const ey = y + d.y * long;
  const g = ctx.createLinearGradient(x, y, ex, ey);
  g.addColorStop(0, css([40, 28, 34], a));
  g.addColorStop(0.55, css([40, 28, 34], a * 0.5));
  g.addColorStop(1, css([40, 28, 34], 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x + px, y + py);
  ctx.lineTo(ex + px * 0.6, ey + py * 0.6);
  ctx.lineTo(ex - px * 0.6, ey - py * 0.6);
  ctx.lineTo(x - px, y - py);
  ctx.closePath();
  ctx.fill();
}

/**
 * The long shadows of what stands here. There is no sun: the light is the eye's, in the west, low along the ground
 * (world/candle.js), and it never moves; so neither do they.
 */
export function longShadows(ctx, x0, y0, x1, y1) {
  const PAD = 230;
  const near = (x, y) => x > x0 - PAD && x < x1 + PAD && y > y0 - PAD && y < y1 + PAD;
  for (const d of world().decor) {
    const k = TALL[d.kind];
    if (!k || !near(d.x, d.y)) continue;
    cast(ctx, d.x, d.y - 2, k[1] * d.s, k[0] * d.s * 2.6, 0.26);
  }
  for (const st of STRUCTURES) {
    if (!st.sprite || st.paint === T.BRIDGE || !near(st.x, st.y)) continue;
    cast(ctx, st.x, st.y, Math.min(st.w, st.h + 14) * 0.5, 70 + st.w * 1.1, 0.3);
  }
}

/**
 * 落星原's nameless stars (world/fallen.js): each in the shallow hole it made — some with light in their seams yet, most
 * only stones, and here and there the hole with nothing in it, its edge furred. No writing on any that can be read.
 */
export function strewnStars(ctx, x0, y0, x1, y1) {
  for (const st of fallenStars()) {
    const { x, y, r } = st;
    if (x < x0 - 40 || x > x1 + 40 || y < y0 - 40 || y > y1 + 40) continue;
    const h = (n) => hash2(st.seed & 0xffff, n, 1491);
    const rx = r * 1.7 + 4;
    const ry = rx * 0.62;
    // the earth it threw up, then the hole
    ctx.fillStyle = css([152, 138, 118], 0.8);
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const q = 1.14 + 0.16 * h(i % 18);
      if (i) ctx.lineTo(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q);
      else ctx.moveTo(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q);
    }
    ctx.fill();
    const g = ctx.createLinearGradient(x, y - ry, x, y + ry);
    g.addColorStop(0, css([66, 56, 50], 1));
    g.addColorStop(1, css([120, 106, 92], 1));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = css([30, 24, 24], 0.5);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    if (st.kind === 'pit') {
      ctx.strokeStyle = css([236, 228, 204], 0.9);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + h(40 + i) * 0.12;
        const out = 2 + 3 * h(70 + i);
        ctx.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry);
        ctx.lineTo(x + Math.cos(a) * (rx + out), y + Math.sin(a) * (ry + out) - out * 0.6);
      }
      ctx.stroke();
      continue;
    }
    // the stone: a few faces, one of them away from the light
    const lit = st.kind === 'bright';
    const n = 6;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = st.turn + (i / n) * Math.PI * 2;
      const q = r * (0.8 + 0.36 * h(10 + i));
      pts.push([x + Math.cos(a) * q, y - r * 0.22 + Math.sin(a) * q * 0.78]);
    }
    const trace = (list) => {
      ctx.beginPath();
      list.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
      ctx.closePath();
    };
    if (lit) {
      const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
      halo.addColorStop(0, css([226, 236, 255], 0.7));
      halo.addColorStop(1, css([226, 236, 255], 0));
      ctx.fillStyle = halo;
      ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    }
    ctx.fillStyle = lit ? css([198, 206, 224], 1) : css([142, 138, 138], 1);
    trace(pts);
    ctx.fill();
    const c = [x + (h(30) - 0.5) * r * 0.5, y - r * 0.3];
    ctx.fillStyle = lit ? css([146, 156, 182], 1) : css([100, 96, 98], 1);
    trace([pts[0], pts[1], pts[2], c]);
    ctx.fill();
    ctx.strokeStyle = css([26, 22, 24], 0.75);
    ctx.lineWidth = 0.8;
    trace(pts);
    ctx.stroke();
    ctx.strokeStyle = lit ? css([246, 250, 255], 0.95) : css([40, 36, 38], 0.45);
    ctx.lineWidth = lit ? 1 : 0.6;
    ctx.beginPath();
    for (const p of [pts[0], pts[2], pts[4]]) {
      ctx.moveTo(...c);
      ctx.lineTo(...p);
    }
    ctx.stroke();
  }
}

/** 蠹穴: under each hole in the sky the dark comes down, round, with a few far stars in it. */
export function nightHoles(ctx, x0, y0, x1, y1) {
  for (const [x, y, r] of LAMP?.holes || []) {
    if (x + r < x0 || x - r > x1 || y + r < y0 || y - r > y1) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(17,16,30,0.94)');
    g.addColorStop(0.66, 'rgba(20,18,32,0.86)');
    g.addColorStop(0.86, 'rgba(30,26,38,0.5)');
    g.addColorStop(1, 'rgba(40,34,44,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    // (its edge is eaten, not cut)
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      const rr = r * (0.9 + 0.2 * (vnoise(Math.cos(a) * 2.4 + x, Math.sin(a) * 2.4 + y, 1451) - 0.5) + 0.05 * Math.sin(a * 9 + x));
      if (k) ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      else ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    const n = Math.round(r / 9);
    for (let k = 0; k < n; k++) {
      const a = hash2(k, x, 1452) * Math.PI * 2;
      const d = Math.sqrt(hash2(k, y, 1453)) * r * 0.74;
      const z = 0.7 + 1.3 * hash2(k, x + y, 1454) ** 3;
      ctx.fillStyle = `rgba(226,232,255,${0.4 + 0.5 * hash2(k, x, 1455)})`;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, z, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
