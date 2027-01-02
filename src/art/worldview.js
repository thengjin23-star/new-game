// The world, seen from above and a little in front: a painted ground in
// chunks, everything standing on it sorted by depth, clouds over what you
// have not seen, and the light of the hour.

import { WORLD_W, WORLD_H, CELL, COLS, ROWS, T, AIRY, WALL_LOOK, SEA_REGION, EDGE_RIVER, DEEP, THREAD, RIDGES, SKY, LAMP, POCKETS } from '../world/geo.js';
import { fallenPillar, fallenSky, longShadows, nightHoles, strewnStars } from './tianqing.js';
import { liveProp, isLive } from './skyprops.js';
import { drawEye, eyeSpot, eyeGlow, skyLamps, bolts, drawBolt, hemHaze, EYE_W, EYE_H } from './skylive.js';
import { eyeLid } from '../world/candle.js';
import { hasLamp } from '../world/dark.js';
import { awayFrom } from '../world/candle.js';
import { riverBackwards } from '../world/ferryman.js';
import { riverDrift } from './riverdrift.js';
import { tideAt, COVERS, sunkCovers } from '../world/tide.js';
import { world, idxOf, cellX, cellY, hash2, REGION_IDS, colOf, rowOf } from '../world/terrain.js';
import { STRUCTURES, POIS } from '../world/places.js';
import { NODES, mapOf } from '../world/map.js';
import { fogOf } from '../world/fog.js';
import * as E from '../world/explore.js';
import { decorSprite, mountainSprite, structureSprite, wallSprite, propSprite, PROP_LAMPS } from './sprites.js';
import { drawPerson, aura, drawRide, drawGulls, LOOKS, groundShadow, FIGURE } from './figures.js';
import { heroLook, lookOfAge, folkLook, sceneLook } from './wardrobe.js';
import { backOf, crowdLooks, faceUs } from './facing.js';
import { readGates } from './plaques.js';
import { makeParticles, drawParticles, rgba, INK, PAPER } from './ink.js';
import { fallOf, drawSkyVeil } from './sky.js';
import { leanTo, roomFor } from './lean.js';
import { moodOf } from './moods.js';
import { drawActor, drawBigBeast, drawPose, ownTime, poseOf, drawSpeech } from './scenery.js';
import { maiOf } from '../world/maiwang.js';
import { drawMai } from './maiwang.js';
import { LYING } from './laoyuan.js';
import * as CB from '../world/combat.js';
import { paintBeast, paintHero, drawGroundMarks, drawCombatOverlay, mirrorOf, fleshly } from './combatfx.js';
import { seasonOf } from '../core/calendar.js';
import { stream } from '../core/rng.js';
import { onMapChange, MAPS, mapId, seasonLook } from '../world/atlas.js';
import { landTable } from '../world/maps/index.js';
import { drawNames } from './labels.js';

const CH = 640; // chunk size in world units
const CHX = Math.ceil(WORLD_W / CH);
const CHY = Math.ceil(WORLD_H / CH);
const GROUND_RES = 1.25; // chunk canvas pixels per world unit
const FONT = "'LXGW WenKai TC', 'Kaiti TC', 'STKaiti', 'BiauKai', serif";

/**
 * (0.26) The 心魔 on the flat map: painted on a little card of its own and washed in ink there (as the 3D
 * view's cards are), then laid down where it stands — ctx is at its feet. One card does for all of them:
 * each is laid down before the next is painted.
 */
let inkCanvas = null;
function inkCard(ctx, b, t, now) {
  const m = ctx.getTransform();
  const k = Math.max(0.5, Math.hypot(m.a, m.b));
  const W = 150;
  const H = 120;
  const w = Math.ceil(W * k);
  const h = Math.ceil(H * k);
  inkCanvas ||= document.createElement('canvas');
  if (inkCanvas.width !== w || inkCanvas.height !== h) {
    inkCanvas.width = w;
    inkCanvas.height = h;
  }
  const o = inkCanvas.getContext('2d');
  o.setTransform(1, 0, 0, 1, 0, 0);
  o.clearRect(0, 0, w, h);
  o.setTransform(k, 0, 0, k, 75 * k, 100 * k);
  paintBeast(o, b, t, now, { tint: true });
  ctx.drawImage(inkCanvas, -75, -100, W, H);
}

// ── ground colours ──

const GROUND = {
  [T.GRASS]: { spring: [178, 192, 140], summer: [150, 174, 128], autumn: [200, 182, 128], winter: [226, 228, 224] },
  [T.TALLGRASS]: { spring: [164, 174, 112], summer: [142, 158, 104], autumn: [200, 166, 100], winter: [214, 210, 196] },
  [T.HILL]: { spring: [182, 172, 134], summer: [168, 164, 124], autumn: [196, 164, 116], winter: [216, 214, 208] },
  [T.FOREST]: { spring: [122, 146, 110], summer: [104, 132, 100], autumn: [160, 124, 82], winter: [192, 196, 192] },
  [T.DEEP]: { spring: [76, 94, 80], summer: [64, 84, 72], autumn: [96, 84, 66], winter: [150, 156, 152] },
  [T.FARM]: { spring: [170, 196, 124], summer: [128, 170, 96], autumn: [218, 190, 106], winter: [206, 198, 180] },
  [T.WASTE]: { spring: [172, 166, 152], summer: [168, 162, 148], autumn: [176, 164, 146], winter: [212, 212, 208] },
  [T.SAND]: { spring: [216, 202, 164], summer: [218, 204, 162], autumn: [214, 196, 156], winter: [226, 222, 212] },
  // the desert's (西漠): dunes the colour of millet, and the darker, smoother sand that swallows
  [T.DUNE]: { spring: [224, 198, 146], summer: [228, 198, 140], autumn: [222, 192, 138], winter: [226, 210, 180] },
  [T.QUICK]: { all: [192, 166, 120] },
  // the north's (北原): snow, and a lake frozen to the bottom
  [T.SNOW]: { all: [238, 241, 244] },
  [T.ICE]: { all: [196, 214, 226] },
  [T.THIN]: { all: [146, 172, 194] },
  [T.PAVED]: { all: [198, 192, 180] },
  [T.WALL]: { all: [198, 192, 180] },
  [T.GATE]: { all: [190, 176, 140] },
  [T.ROAD]: { all: [200, 180, 140] },
  [T.TRAIL]: { all: [192, 178, 142] },
  [T.BRIDGE]: { all: [140, 166, 172] },
  [T.PEAK]: { spring: [160, 156, 128], summer: [150, 150, 124], autumn: [176, 156, 120], winter: [212, 212, 208] },
  [T.CLIFF]: { spring: [150, 146, 122], summer: [142, 142, 118], autumn: [166, 148, 114], winter: [204, 204, 200] },
  [T.WATER]: { spring: [140, 172, 178], summer: [128, 164, 172], autumn: [140, 160, 166], winter: [176, 194, 204] },
  [T.VOID]: { all: [244, 242, 236] },
  // (天傾) the sky, lying on the ground
  [T.PAPER]: { all: [228, 216, 186] },
};

/** A map's own colours for its ground (another map's: the desert's dark gravel, its dry grass), over the rest. */
const own = () => MAPS[mapId()]?.palette || {};
const groundColor = (t, season) => {
  const o = own()[t];
  return o?.[season] || o?.all || GROUND[t]?.[season] || GROUND[t]?.all || GROUND[T.GRASS][season];
};

/** Under a mountain the ground is whatever the land around it is. */
const UNDER_MOUNTAIN = { qingshi_hill: T.HILL, black_forest: T.FOREST, ancient_ruins: T.WASTE, qingyun_sect: T.HILL, lingxi_valley: T.GRASS, ...landTable('under') };

/** (3.1) What ground a mountain of a region is made of, under its rock. */
export const underMountain = (region) => UNDER_MOUNTAIN[region] || T.GRASS;

const PAPER_BG = { spring: '#e9e5d4', summer: '#e3e3d0', autumn: '#ece0c8', winter: '#efefec' };

// ── soft stamps ──

const stamps = new Map();

function stamp(c) {
  const key = c.join(',');
  let s = stamps.get(key);
  if (s) return s;
  s = document.createElement('canvas');
  s.width = s.height = 64;
  const x = s.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, rgba(c, 1));
  g.addColorStop(0.55, rgba(c, 0.8));
  g.addColorStop(1, rgba(c, 0));
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  stamps.set(key, s);
  return s;
}

// ── indexes of things to draw (built once for each map you are on) ──

let IDX = null;
onMapChange(() => (IDX = null));

function indexes() {
  if (IDX) return IDX;
  const g = world();
  const byChunk = () => Array.from({ length: CHX * CHY }, () => []);
  const decor = byChunk();
  for (const d of g.decor) decor[chunkOf(d.x, d.y)].push(d);
  const mountains = byChunk();
  for (const m of g.mountains) mountains[chunkOf(m.x, m.y)].push(m);
  const walls = byChunk();
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      if (g.terr[idxOf(i, j)] !== T.WALL) continue;
      const vert = isWall(g, i, j - 1) || isWall(g, i, j + 1);
      const horiz = isWall(g, i - 1, j) || isWall(g, i + 1, j);
      walls[chunkOf(cellX(i), cellY(j))].push({ x: cellX(i), y: cellY(j) + CELL / 2 - 2, dir: horiz || !vert ? 'h' : 'v' });
    }
  }
  IDX = { decor, mountains, walls };
  return IDX;
}

function isWall(g, i, j) {
  return i >= 0 && j >= 0 && i < COLS && j < ROWS && g.terr[idxOf(i, j)] === T.WALL;
}

function chunkOf(x, y) {
  const cx = Math.max(0, Math.min(CHX - 1, Math.floor(x / CH)));
  const cy = Math.max(0, Math.min(CHY - 1, Math.floor(y / CH)));
  return cy * CHX + cx;
}

// ── painting the ground ──


/** (3.1) The marks that real grass, stones and slabs stand in for in the rich 3D picture (gl/grass.js, gl/terrain.js): not painted there. */
const STOOD_IN = new Set([T.GRASS, T.TALLGRASS, T.HILL, T.FOREST, T.DEEP, T.SAND, T.DUNE, T.SNOW, T.PEAK, T.CLIFF]);

export function paintGround(ctx, x0, y0, x1, y1, season, detail = 1, asSea = null, flat = true, rich = false) {
  const g = world();
  // ((2.2) asSea: cells painted as the open sea whatever they are — 海市's stones, when the sea has them)
  const terrOf = asSea ? (k) => (asSea[k] ? T.WATER : g.terr[k]) : (k) => g.terr[k];
  ctx.fillStyle = PAPER_BG[season];
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  const i0 = Math.max(0, colOf(x0) - 2);
  const i1 = Math.min(COLS - 1, colOf(x1) + 2);
  const j0 = Math.max(0, rowOf(y0) - 2);
  const j1 = Math.min(ROWS - 1, rowOf(y1) + 2);
  // 1. soft washes, cell by cell, so neighbours bleed into each other
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      let t = terrOf(idxOf(i, j));
      if (t === T.FARM) continue;
      if (t === T.PEAK || t === T.CLIFF) t = UNDER_MOUNTAIN[REGION_IDS[g.reg[idxOf(i, j)]]] || T.GRASS;
      const c = groundColor(t, season);
      // ((3.0) 天傾's bare ground is darker than the paper: laid wider, or the cells show)
      const r = CELL * (t === T.WATER ? 0.95 : LAMP ? 1.5 : 1.12);
      const x = cellX(i) + (hash2(i, j, 1) - 0.5) * 10;
      const y = cellY(j) + (hash2(i, j, 2) - 0.5) * 10;
      ctx.globalAlpha = 0.62;
      ctx.drawImage(stamp(c), x - r, y - r, r * 2, r * 2);
    }
  }
  ctx.globalAlpha = 1;
  // 2. fields: a patchwork with ridges between
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      if (terrOf(idxOf(i, j)) !== T.FARM) continue;
      const base = groundColor(T.FARM, season);
      const v = hash2(i >> 1, j >> 1, 3);
      const c = [base[0] + (v - 0.5) * 26, base[1] + (v - 0.5) * 20, base[2] + (v - 0.5) * 18].map((n) => Math.round(n));
      ctx.fillStyle = rgba(c, 0.92);
      ctx.fillRect(i * CELL, j * CELL, CELL, CELL);
      if (detail) {
        ctx.strokeStyle = rgba(INK, 0.12);
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        const across = hash2(i >> 1, j >> 1, 4) < 0.5;
        for (let k = 4; k < CELL; k += 5) {
          if (across) {
            ctx.moveTo(i * CELL + 1, j * CELL + k);
            ctx.lineTo(i * CELL + CELL - 1, j * CELL + k);
          } else {
            ctx.moveTo(i * CELL + k, j * CELL + 1);
            ctx.lineTo(i * CELL + k, j * CELL + CELL - 1);
          }
        }
        ctx.stroke();
      }
      // 田埂
      ctx.strokeStyle = rgba([150, 130, 90], 0.55);
      ctx.lineWidth = 1.2;
      if ((i & 1) === 0) {
        ctx.beginPath();
        ctx.moveTo(i * CELL, j * CELL);
        ctx.lineTo(i * CELL, j * CELL + CELL);
        ctx.stroke();
      }
      if ((j & 1) === 0) {
        ctx.beginPath();
        ctx.moveTo(i * CELL, j * CELL);
        ctx.lineTo(i * CELL + CELL, j * CELL);
        ctx.stroke();
      }
    }
  }
  // 3. small marks: grass, moss dots, cracks, pebbles, flowers, snow
  if (detail) {
    const rnd = stream(Math.floor(x0 * 7 + y0 * 13));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const t = terrOf(idxOf(i, j));
        const cx = cellX(i);
        const cy = cellY(j);
        if (cx < x0 - CELL || cx > x1 + CELL || cy < y0 - CELL || cy > y1 + CELL) continue;
        if (rich && STOOD_IN.has(t)) continue;
        groundMarks(ctx, rnd, t, cx, cy, season, REGION_IDS[g.reg[idxOf(i, j)]]);
      }
    }
  }
  // 4. paved areas get flagstones
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const t = terrOf(idxOf(i, j));
      if ((t !== T.PAVED && t !== T.WALL) || (rich && t === T.PAVED)) continue;
      ctx.strokeStyle = rgba(INK, 0.1);
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      for (let k = 0; k < CELL; k += 13) {
        ctx.moveTo(i * CELL, j * CELL + k);
        ctx.lineTo(i * CELL + CELL, j * CELL + k);
        const off = ((k / 13) % 2) * 9;
        for (let m = off; m < CELL; m += 18) {
          ctx.moveTo(i * CELL + m, j * CELL + k);
          ctx.lineTo(i * CELL + m, j * CELL + k + 13);
        }
      }
      ctx.stroke();
    }
  }
  // 5. water: rivers and lakes, with inked banks
  waterLayer(ctx, g, x0, y0, x1, y1, season, terrOf);
  // 6. roads, trails, bridges
  roadLayer(ctx, g, x0, y0, x1, y1, season, rich);
  // ((3.0) 天傾: the pillar where it fell, and the sky where it came down. flat: for the flat picture, which has only
  // the paint to show how round the pillar is)
  if (LAMP) {
    if (detail) longShadows(ctx, x0, y0, x1, y1);
    nightHoles(ctx, x0, y0, x1, y1);
    strewnStars(ctx, x0, y0, x1, y1);
  }
  if (RIDGES.length) fallenPillar(ctx, x0, y0, x1, y1, detail, flat);
  if (SKY) fallenSky(ctx, x0, y0, x1, y1, detail);
  // 7. (2.3) 墟底 (geo.js THREAD's region): ground the ink ran down onto, black — and down it the silver thread of the
  // 天河's last water (the flat picture lays its own shimmer over this: drawThread; the 3D ground keeps this one)
  if (THREAD) inkFloor(ctx, g, i0, i1, j0, j1, x0, y0, x1, y1);
}

/** (2.3) 墟底's floor: an ink wash cell by cell, blots of it pooled here and there, and the thread of silver water. */
function inkFloor(ctx, g, i0, i1, j0, j1, x0, y0, x1, y1) {
  const R = REGION_IDS.indexOf(THREAD.region);
  if (R < 0) return;
  let any = false;
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      if (g.reg[idxOf(i, j)] !== R) continue;
      any = true;
      const r = CELL * 1.2;
      const x = cellX(i) + (hash2(i, j, 21) - 0.5) * 10;
      const y = cellY(j) + (hash2(i, j, 22) - 0.5) * 10;
      ctx.globalAlpha = 0.86;
      ctx.drawImage(stamp([34, 36, 42]), x - r, y - r, r * 2, r * 2);
      // a pool of ink, wetter and blacker, now and then
      if (hash2(i, j, 23) > 0.8) {
        ctx.globalAlpha = 0.7;
        const p = CELL * (0.35 + 0.3 * hash2(i, j, 24));
        ctx.drawImage(stamp([14, 14, 18]), x - p, y - p * 0.7, p * 2, p * 1.4);
      }
    }
  }
  ctx.globalAlpha = 1;
  if (!any) return;
  const P = THREAD.pts;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let k = 0; k < P.length - 1; k++) {
    const thin = 1 - 0.75 * ((k + 0.5) / (P.length - 1));
    ctx.beginPath();
    ctx.moveTo(...P[k]);
    ctx.lineTo(...P[k + 1]);
    ctx.strokeStyle = 'rgba(150,170,186,0.5)';
    ctx.lineWidth = THREAD.width * thin * 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220,232,240,0.95)';
    ctx.lineWidth = THREAD.width * thin;
    ctx.stroke();
  }
  ctx.restore();
}

function groundMarks(ctx, rnd, t, x, y, season, region) {
  const r = rnd();
  switch (t) {
    case T.GRASS:
    case T.TALLGRASS:
    case T.HILL: {
      const n = t === T.TALLGRASS ? 5 : 2;
      ctx.strokeStyle = rgba(season === 'autumn' ? [150, 110, 60] : season === 'winter' ? [160, 160, 150] : [90, 120, 80], 0.35);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        const gx = x + (rnd() - 0.5) * CELL;
        const gy = y + (rnd() - 0.5) * CELL;
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + (rnd() - 0.5) * 3, gy - 3 - rnd() * 4);
      }
      ctx.stroke();
      if (season === 'spring' && r < 0.12) {
        ctx.fillStyle = rgba(rnd() < 0.5 ? [230, 180, 190] : [240, 230, 170], 0.85);
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(x + (rnd() - 0.5) * CELL, y + (rnd() - 0.5) * CELL, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (t === T.HILL && r > 0.85) {
        ctx.strokeStyle = rgba(INK, 0.18);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(x, y + 6, 12 + rnd() * 6, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }
      break;
    }
    case T.FOREST:
    case T.DEEP: {
      ctx.fillStyle = rgba(INK, t === T.DEEP ? 0.22 : 0.14);
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.ellipse(x + (rnd() - 0.5) * CELL, y + (rnd() - 0.5) * CELL, 2.2, 1.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (season === 'autumn') {
        ctx.fillStyle = rgba([180, 100, 50], 0.4);
        for (let k = 0; k < 3; k++) ctx.fillRect(x + (rnd() - 0.5) * CELL, y + (rnd() - 0.5) * CELL, 2, 1.2);
      }
      break;
    }
    case T.WASTE: {
      // the desert's gravel (戈壁): stones, dark and pale, strewn thick
      if (mapId() === 'ximo') {
        for (let k = 0; k < 7; k++) {
          ctx.fillStyle = rgba(k < 4 ? INK : [236, 224, 200], k < 4 ? 0.3 : 0.5);
          ctx.beginPath();
          ctx.ellipse(x + (rnd() - 0.5) * CELL, y + (rnd() - 0.5) * CELL, 0.9 + rnd() * 1.1, 0.6 + rnd() * 0.6, rnd() * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (r < 0.4) {
        ctx.strokeStyle = rgba(INK, 0.22);
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        let cx = x + (rnd() - 0.5) * CELL;
        let cy = y + (rnd() - 0.5) * CELL;
        ctx.moveTo(cx, cy);
        for (let k = 0; k < 3; k++) {
          cx += (rnd() - 0.5) * 12;
          cy += (rnd() - 0.5) * 8;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
      if (region === 'ancient_ruins' && r > 0.9) {
        ctx.fillStyle = rgba([120, 60, 50], 0.18);
        ctx.beginPath();
        ctx.ellipse(x, y, 10, 5, rnd(), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case T.SAND: {
      ctx.fillStyle = rgba(INK, 0.16);
      for (let k = 0; k < 4; k++) ctx.fillRect(x + (rnd() - 0.5) * CELL, y + (rnd() - 0.5) * CELL, 1.1, 1.1);
      break;
    }
    case T.DUNE: {
      // ripples the wind leaves: short strokes across it, a little bowed
      ctx.strokeStyle = rgba([150, 116, 70], 0.3);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      const n = 2 + Math.floor(r * 3);
      for (let k = 0; k < n; k++) {
        const rx = x + (rnd() - 0.5) * CELL;
        const ry = y + (rnd() - 0.5) * CELL;
        const len = 5 + rnd() * 7;
        ctx.moveTo(rx, ry - len);
        ctx.quadraticCurveTo(rx + 2.2, ry, rx, ry + len);
      }
      ctx.stroke();
      if (r > 0.93) {
        ctx.fillStyle = rgba(INK, 0.14);
        for (let k = 0; k < 3; k++) ctx.fillRect(x + (rnd() - 0.5) * CELL, y + (rnd() - 0.5) * CELL, 1.2, 1.2);
      }
      break;
    }
    case T.SNOW: {
      // the wind's ridges in the snow: a short curve here and there, blue-grey
      if (r < 0.45) {
        ctx.strokeStyle = rgba([140, 158, 182], 0.26);
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        const n = 1 + Math.floor(r * 4);
        for (let k = 0; k < n; k++) {
          const sx = x + (rnd() - 0.5) * CELL;
          const sy = y + (rnd() - 0.5) * CELL;
          const len = 6 + rnd() * 8;
          ctx.moveTo(sx - len, sy);
          ctx.quadraticCurveTo(sx, sy - 2.5, sx + len, sy + 0.5);
        }
        ctx.stroke();
      }
      break;
    }
    case T.THIN: {
      // the ice gone thin: the dark of the water showing through it, white cracks across
      if (r < 0.55) {
        ctx.fillStyle = rgba([64, 92, 120], 0.28);
        ctx.beginPath();
        ctx.ellipse(x + (rnd() - 0.5) * CELL * 0.6, y + (rnd() - 0.5) * CELL * 0.6, 5 + rnd() * 6, 2.5 + rnd() * 3, rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(236,246,255,0.55)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      let tx = x + (rnd() - 0.5) * CELL;
      let ty = y + (rnd() - 0.5) * CELL;
      ctx.moveTo(tx, ty);
      for (let k = 0; k < 3; k++) {
        tx += (rnd() - 0.5) * 14;
        ty += (rnd() - 0.5) * 8;
        ctx.lineTo(tx, ty);
      }
      ctx.stroke();
      break;
    }
    case T.ICE: {
      // cracks running through the ice, and a glint where it is clear
      if (r < 0.5) {
        ctx.strokeStyle = rgba([104, 138, 168], 0.34);
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        let cx = x + (rnd() - 0.5) * CELL;
        let cy = y + (rnd() - 0.5) * CELL;
        ctx.moveTo(cx, cy);
        for (let k = 0; k < 4; k++) {
          cx += (rnd() - 0.5) * 18;
          cy += (rnd() - 0.5) * 10;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      } else if (r > 0.9) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(x + (rnd() - 0.5) * CELL, y + (rnd() - 0.5) * CELL, 5, 1.2);
      }
      break;
    }
    case T.QUICK: {
      // smooth, with a slow whirl here and there where it is drawing something down
      if (r < 0.35) {
        ctx.strokeStyle = rgba([110, 84, 52], 0.28);
        ctx.lineWidth = 0.8;
        const cx = x + (rnd() - 0.5) * CELL * 0.6;
        const cy = y + (rnd() - 0.5) * CELL * 0.6;
        for (let k = 1; k <= 3; k++) {
          ctx.beginPath();
          ctx.ellipse(cx, cy, 3.5 * k, 2 * k, 0, rnd() * 2, rnd() * 2 + 4.2);
          ctx.stroke();
        }
      }
      break;
    }
    case T.PEAK:
    case T.CLIFF: {
      ctx.strokeStyle = rgba(INK, 0.3);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const sx = x + (rnd() - 0.5) * CELL;
        const sy = y + (rnd() - 0.5) * CELL;
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (rnd() - 0.5) * 4, sy + 6 + rnd() * 6);
      }
      ctx.stroke();
      break;
    }
    default:
      break;
  }
  if (season === 'winter' && (t === T.GRASS || t === T.HILL || t === T.FOREST || t === T.FARM) && r < 0.3) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.ellipse(x + (rnd() - 0.5) * CELL, y + (rnd() - 0.5) * CELL, 8 + rnd() * 8, 3 + rnd() * 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function nearBox(path, x0, y0, x1, y1, pad) {
  for (const [x, y] of path) if (x > x0 - pad && x < x1 + pad && y > y0 - pad && y < y1 + pad) return true;
  return false;
}

function strokePath(ctx, path, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function waterLayer(ctx, g, x0, y0, x1, y1, season, terrOf = (k) => g.terr[k]) {
  const wc = groundColor(T.WATER, season);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const r of g.rivers) {
    if (!nearBox(r.path, x0, y0, x1, y1, r.width + 60)) continue;
    strokePath(ctx, r.path, r.width + 6, rgba(INK, 0.32));
    strokePath(ctx, r.path, r.width, rgba(wc, 1));
    strokePath(ctx, r.path, r.width * 0.55, rgba([wc[0] - 14, wc[1] - 8, wc[2] - 4], 0.5));
  }
  // a sandbar out in the river: its sand laid back over the water, inked round the edge
  for (const A of AIRY) {
    if (A.kind !== 'isle') continue;
    const [cx, cy] = A.at;
    const [rx, ry] = A.r;
    if (cx + rx < x0 - 20 || cx - rx > x1 + 20 || cy + ry < y0 - 20 || cy - ry > y1 + 20) continue;
    ctx.fillStyle = rgba(groundColor(T.SAND, season), 1);
    ctx.strokeStyle = rgba(INK, 0.3);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      const wob = 1 + 0.08 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7);
      const px = cx + Math.cos(a) * (rx + 6) * wob;
      const py = cy + Math.sin(a) * (ry + 6) * wob;
      if (k) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // ripples on every water cell in view
  const rnd = stream(Math.floor(x0 * 3 + y0 * 5) + 11);
  ctx.strokeStyle = season === 'winter' ? 'rgba(255,255,255,0.5)' : rgba(INK, 0.16);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let j = Math.max(0, rowOf(y0) - 1); j <= Math.min(ROWS - 1, rowOf(y1) + 1); j++) {
    for (let i = Math.max(0, colOf(x0) - 1); i <= Math.min(COLS - 1, colOf(x1) + 1); i++) {
      if (terrOf(idxOf(i, j)) !== T.WATER) continue;
      for (let k = 0; k < 2; k++) {
        const x = cellX(i) + (rnd() - 0.5) * CELL;
        const y = cellY(j) + (rnd() - 0.5) * CELL;
        const len = 6 + rnd() * 12;
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + len / 2, y - 1.5, x + len, y);
      }
    }
  }
  ctx.stroke();
}

function roadLayer(ctx, g, x0, y0, x1, y1, season, rich = false) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const near = g.roads.filter((r) => r.kind !== 'pier' && nearBox(r.path, x0, y0, x1, y1, 80));
  // edges first, then the worn middles, so crossings join cleanly
  for (const r of near) {
    if (r.kind === 'road') strokePath(ctx, r.path, r.width * 1.25, rgba([176, 156, 116], 0.35));
    else if (r.kind === 'trail') strokePath(ctx, r.path, r.width * 0.9, rgba([188, 170, 132], 0.5));
    else if (r.kind === 'lane') strokePath(ctx, r.path, r.width + 2, rgba(INK, 0.12));
  }
  for (const r of near) {
    if (r.kind === 'road') strokePath(ctx, r.path, r.width * 0.95, rgba(season === 'winter' ? [214, 206, 190] : [204, 184, 144], 1));
    else if (r.kind === 'lane') strokePath(ctx, r.path, r.width, rgba([196, 190, 178], 1));
  }
  // ((3.1) in the rich picture: the ruts soft, and the road's edge worn into the grass bit by bit, no line along it)
  if (rich) {
    for (const r of near) {
      if (r.kind !== 'road' && r.kind !== 'trail') continue;
      const road = r.kind === 'road';
      const c = road ? (season === 'winter' ? [214, 206, 190] : [200, 180, 140]) : [188, 170, 132];
      for (let n = 1; n < r.path.length; n++) {
        const [ax, ay] = r.path[n - 1];
        const [bx, by] = r.path[n];
        const len = Math.hypot(bx - ax, by - ay) || 1;
        for (let d = 0; d < len; d += 9) {
          const x = ax + ((bx - ax) * d) / len;
          const y = ay + ((by - ay) * d) / len;
          if (x < x0 - 60 || x > x1 + 60 || y < y0 - 60 || y > y1 + 60) continue;
          for (const side of [-1, 1]) {
            const q = hash2(Math.round(x), Math.round(y), 51 + side);
            const off = side * r.width * ((road ? 0.44 : 0.34) + 0.2 * q);
            const px = x - ((by - ay) / len) * off;
            const py = y + ((bx - ax) / len) * off;
            const rr = r.width * (0.1 + 0.16 * hash2(Math.round(x), Math.round(y), 61 + side));
            ctx.globalAlpha = 0.7;
            ctx.drawImage(stamp(c), px - rr * 1.5, py - rr, rr * 3, rr * 2);
          }
        }
      }
      ctx.globalAlpha = 1;
      if (road) {
        for (const side of [-1, 1]) {
          strokePath(ctx, offsetPath(r.path, side * r.width * 0.19), r.width * 0.13, rgba([120, 96, 62], 0.13));
          strokePath(ctx, offsetPath(r.path, side * r.width * 0.19), r.width * 0.05, rgba([96, 76, 50], 0.16));
        }
      } else strokePath(ctx, r.path, r.width * 0.34, rgba([120, 96, 62], 0.12));
    }
  }
  for (const r of near) {
    if (rich) break;
    if (r.kind === 'road') {
      // (0.24) two ruts worn by the carts, broken where the ground is hard; the road's edge brushed
      // in a broken line, with pebbles kicked to the side
      ctx.setLineDash([16, 5, 9, 4]);
      strokePath(ctx, offsetPath(r.path, r.width * 0.18), 1.4, rgba(INK, 0.2));
      ctx.lineDashOffset = 7;
      strokePath(ctx, offsetPath(r.path, -r.width * 0.18), 1.4, rgba(INK, 0.2));
      ctx.setLineDash([10, 4, 3, 7, 18, 5]);
      ctx.lineDashOffset = 0;
      strokePath(ctx, offsetPath(r.path, r.width * 0.5), 1.3, rgba(INK, 0.28));
      ctx.lineDashOffset = 11;
      strokePath(ctx, offsetPath(r.path, -r.width * 0.5), 1.3, rgba(INK, 0.28));
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
      pebbles(ctx, r.path, r.width * 0.56, 11);
    } else if (r.kind === 'trail') {
      ctx.setLineDash([3, 7]);
      strokePath(ctx, r.path, 1.2, rgba(INK, 0.2));
      // its edges trodden ragged
      ctx.setLineDash([5, 6, 2, 9]);
      strokePath(ctx, offsetPath(r.path, r.width * 0.42), 1, rgba(INK, 0.18));
      ctx.lineDashOffset = 6;
      strokePath(ctx, offsetPath(r.path, -r.width * 0.42), 1, rgba(INK, 0.18));
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
    }
  }
  // bridges and piers: planks across the way wherever it runs over water
  for (const r of g.roads) {
    if (!nearBox(r.path, x0, y0, x1, y1, 80)) continue;
    const half = r.kind === 'road' ? r.width * 0.55 : r.width * 0.6;
    let over = false;
    for (let n = 1; n < r.path.length; n++) {
      const [ax, ay] = r.path[n - 1];
      const [bx, by] = r.path[n];
      const len = Math.hypot(bx - ax, by - ay);
      const ux = (bx - ax) / len;
      const uy = (by - ay) / len;
      for (let d = 0; d < len; d += 4) {
        const x = ax + ux * d;
        const y = ay + uy * d;
        const t = g.terr[idxOf(colOf(x), rowOf(y))];
        if (t !== T.BRIDGE) {
          over = false;
          continue;
        }
        const stone = r.kind === 'road';
        ctx.strokeStyle = stone ? rgba([170, 166, 156], 1) : rgba([132, 98, 64], 1);
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(x - uy * half, y + ux * half);
        ctx.lineTo(x + uy * half, y - ux * half);
        ctx.stroke();
        if (over || true) {
          ctx.strokeStyle = rgba(INK, 0.5);
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(x - uy * half + ux * 2, y + ux * half + uy * 2);
          ctx.lineTo(x + uy * half + ux * 2, y - ux * half + uy * 2);
          ctx.stroke();
        }
        // railings
        ctx.fillStyle = rgba(INK, 0.75);
        ctx.fillRect(x - uy * (half + 1) - 0.8, y + ux * (half + 1) - 0.8, 1.6, 1.6);
        ctx.fillRect(x + uy * (half + 1) - 0.8, y - ux * (half + 1) - 0.8, 1.6, 1.6);
        over = true;
      }
    }
  }
  // the lake pavilion's platform
  for (const st of STRUCTURES) {
    if (st.paint !== T.BRIDGE) continue;
    ctx.fillStyle = rgba([150, 116, 80], 1);
    ctx.fillRect(st.x - st.w / 2, st.y - st.h / 2, st.w, st.h);
    ctx.strokeStyle = rgba(INK, 0.4);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let x = st.x - st.w / 2; x < st.x + st.w / 2; x += 5) {
      ctx.moveTo(x, st.y - st.h / 2);
      ctx.lineTo(x, st.y + st.h / 2);
    }
    ctx.stroke();
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 1;
    ctx.strokeRect(st.x - st.w / 2, st.y - st.h / 2, st.w, st.h);
  }
}

/** Small stones along a way's edges, now one side, now the other (the same ones every time it is painted). */
function pebbles(ctx, path, half, every) {
  ctx.fillStyle = rgba(INK, 0.4);
  let n = 0;
  for (let k = 1; k < path.length; k++) {
    const [ax, ay] = path[k - 1];
    const [bx, by] = path[k];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const ux = (bx - ax) / len;
    const uy = (by - ay) / len;
    for (let d = 0; d < len; d += every) {
      n++;
      const h = hash2(Math.round(ax + ux * d), Math.round(ay + uy * d), 9);
      if (h < 0.35) continue;
      const side = (n & 1 ? 1 : -1) * (half + (h - 0.5) * 3);
      const x = ax + ux * d - uy * side;
      const y = ay + uy * d + ux * side;
      ctx.beginPath();
      ctx.ellipse(x, y, 1 + h * 1.1, 0.7 + h * 0.6, h * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function offsetPath(path, d) {
  const out = [];
  for (let n = 0; n < path.length; n++) {
    const a = path[Math.max(0, n - 1)];
    const b = path[Math.min(path.length - 1, n + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    out.push([path[n][0] - ((b[1] - a[1]) / len) * d, path[n][1] + ((b[0] - a[0]) / len) * d]);
  }
  return out;
}

// ── the cloud texture ──

function cloudTile() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#f1efe8';
  x.fillRect(0, 0, 256, 256);
  const rnd = stream(77);
  for (let i = 0; i < 46; i++) {
    const cx = rnd() * 256;
    const cy = rnd() * 256;
    const r = 18 + rnd() * 46;
    for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) {
      const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, r);
      const shade = rnd() < 0.5 ? [214, 212, 206] : [255, 255, 252];
      g.addColorStop(0, rgba(shade, 0.55));
      g.addColorStop(1, rgba(shade, 0));
      x.fillStyle = g;
      x.fillRect(cx + ox - r, cy + oy - r, r * 2, r * 2);
    }
  }
  // a few curling ink lines, like clouds in old paintings
  x.strokeStyle = 'rgba(150,146,138,0.35)';
  x.lineWidth = 1.2;
  for (let i = 0; i < 7; i++) {
    const cx = rnd() * 256;
    const cy = rnd() * 256;
    x.beginPath();
    x.arc(cx, cy, 8 + rnd() * 10, Math.PI * 0.2, Math.PI * 1.6);
    x.arc(cx + 14, cy - 2, 6 + rnd() * 6, Math.PI * 0.9, Math.PI * 2.1);
    x.stroke();
  }
  return c;
}

// ── the view ──

/**
 * opts.onFrame(dt) is called before each frame is drawn (the UI steps the
 * world there). Returns controls for the UI.
 */
export function createWorldView(canvas, { onFrame, idle } = {}) {
  const ctx = canvas.getContext('2d');
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let s = null;
  let W = 1;
  let H = 1;
  let dpr = 1;
  let zoom = 0.82;
  const cam = { x: 1060, y: 3200 };
  let season = 'spring';
  const theirs = ownTime();
  let raf = 0;
  let running = false;
  let last = 0;
  let t = 0;
  const chunks = new Map();
  let chunkQueue = [];
  let fogCanvas = null;
  let fogFor = null;
  let fogLayer = null;
  let cloudPattern = null;
  let cloudCanvas = null;
  let grainPattern = null;
  let particles = [];
  let particleKind = null;
  let highlight = null;
  let tapMark = null;
  let lastPos = null;
  let vel = { x: 0, y: 0 };
  let lastDraw = 0;

  function resize() {
    // (the canvas's own size: the page may be turned a quarter round on the screen)
    W = Math.max(1, canvas.clientWidth);
    H = Math.max(1, canvas.clientHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    fogLayer = document.createElement('canvas');
    fogLayer.width = canvas.width;
    fogLayer.height = canvas.height;
    particles = [];
    particleKind = null;
  }

  // ── chunks ──

  function chunkKey(cx, cy) {
    return `${cx},${cy},${season}`;
  }

  function getChunk(cx, cy) {
    const key = chunkKey(cx, cy);
    const c = chunks.get(key);
    if (c) {
      c.used = t;
      return c.canvas;
    }
    if (!chunkQueue.includes(key)) chunkQueue.push(key);
    return null;
  }

  function buildChunk(key) {
    const [cx, cy, sea] = key.split(',');
    const x0 = Number(cx) * CH;
    const y0 = Number(cy) * CH;
    const c = document.createElement('canvas');
    c.width = c.height = Math.round(CH * GROUND_RES);
    const g = c.getContext('2d');
    g.scale(GROUND_RES, GROUND_RES);
    g.translate(-x0, -y0);
    g.save();
    g.beginPath();
    g.rect(x0, y0, CH, CH);
    g.clip();
    paintGround(g, x0, y0, x0 + CH, y0 + CH, sea);
    g.restore();
    chunks.set(key, { canvas: c, used: t });
    // keep memory in check
    if (chunks.size > 16) {
      const old = [...chunks.entries()].sort((a, b) => a[1].used - b[1].used).slice(0, chunks.size - 16);
      for (const [k] of old) chunks.delete(k);
    }
  }

  // ── clouds ──

  function rebuildFog() {
    const f = fogOf(s);
    fogCanvas = document.createElement('canvas');
    fogCanvas.width = COLS * 2;
    fogCanvas.height = ROWS * 2;
    const g = fogCanvas.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, fogCanvas.width, fogCanvas.height);
    g.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < f.bits.length; k++) if (f.bits[k]) clearCell(g, k);
    f.recent.length = 0;
    fogFor = s.world;
  }

  const holeStamp = (() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(8, 8, 0, 8, 8, 8);
    gr.addColorStop(0, 'rgba(0,0,0,1)');
    gr.addColorStop(0.6, 'rgba(0,0,0,0.9)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 16, 16);
    return c;
  })();

  function clearCell(g, k) {
    const i = k % COLS;
    const j = (k - i) / COLS;
    g.drawImage(holeStamp, i * 2 - 1.6, j * 2 - 1.6, 5.2, 5.2);
  }

  function updateFog() {
    if (!fogCanvas || fogFor !== s.world) return rebuildFog();
    const f = fogOf(s);
    if (!f.recent.length) return;
    const g = fogCanvas.getContext('2d');
    g.globalCompositeOperation = 'destination-out';
    for (const k of f.recent) clearCell(g, k);
    f.recent.length = 0;
  }

  // ── transforms ──

  /** up: how far above the ground (world units), as a standing thing is drawn. */
  function worldToScreen(x, y, up = 0) {
    return [(x - cam.x) * zoom + W / 2, (y - up - cam.y) * zoom + H / 2];
  }

  function screenToWorld(sx, sy) {
    return [(sx - W / 2) / zoom + cam.x, (sy - H / 2) / zoom + cam.y];
  }

  function viewBox(pad = 0) {
    const hw = W / 2 / zoom + pad;
    const hh = H / 2 / zoom + pad;
    return [cam.x - hw, cam.y - hh, cam.x + hw, cam.y + hh];
  }

  function worldTransform() {
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (W / 2 - cam.x * zoom), dpr * (H / 2 - cam.y * zoom));
  }

  // ── frame ──

  function frame(now) {
    if (!running) return;
    // (asked for before anything else: whatever goes wrong below, the world goes on)
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    t += dt;
    onFrame?.(dt);
    // (the UI stopped the world as this frame was stepped: another map is coming; nothing more to draw here)
    if (!running) return;
    // while a sheet covers the world, a few frames a second are enough
    if (s && (!idle?.() || now - lastDraw > 180)) {
      draw(Math.min(0.2, (now - (lastDraw || now)) / 1000));
      lastDraw = now;
    }
  }

  // in a fight as you move: a little closer, and back after
  let cbtZoomFrom = null;
  let cbtZoomT = 0;
  // in sight of what is only seen from afar, a narrow picture: drawn back, and in again after (unless you set it yourself)
  let farZoomFrom = null;
  let ownZoom = false;

  function followCamera(dt, snap) {
    const w = s.world;
    const fighting = CB.inCombat(s);
    const far = fighting ? null : E.farSight(s);
    if (!far) ownZoom = false;
    const room = ownZoom ? Infinity : Math.max(0.45, roomFor(far, w.x, w.y, W, H));
    if (room < (farZoomFrom ?? zoom)) {
      farZoomFrom ??= zoom;
      zoom = snap ? room : zoom + (room - zoom) * (1 - Math.exp(-dt * 1.6));
    } else if (farZoomFrom !== null && !fighting) {
      zoom += (farZoomFrom - zoom) * (1 - Math.exp(-dt * 2));
      if (Math.abs(zoom - farZoomFrom) < 0.01) {
        zoom = farZoomFrom;
        farZoomFrom = null;
      }
    }
    if (fighting) {
      if (cbtZoomFrom === null) {
        cbtZoomFrom = farZoomFrom ?? zoom;
        farZoomFrom = null;
        cbtZoomT = 0;
      }
      cbtZoomT += dt;
      if (cbtZoomT < 1.5) zoom += (Math.max(cbtZoomFrom, 1.1) - zoom) * (1 - Math.exp(-dt * 4));
    } else if (cbtZoomFrom !== null) {
      zoom += (cbtZoomFrom - zoom) * (1 - Math.exp(-dt * 3));
      if (Math.abs(zoom - cbtZoomFrom) < 0.01) {
        zoom = cbtZoomFrom;
        cbtZoomFrom = null;
      }
    }
    if (lastPos && dt > 0) {
      const vx = (w.x - lastPos[0]) / dt;
      const vy = (w.y - lastPos[1]) / dt;
      vel.x += (vx - vel.x) * Math.min(1, dt * 4);
      vel.y += (vy - vel.y) * Math.min(1, dt * 4);
    }
    lastPos = [w.x, w.y];
    const lead = fighting ? 0.12 : 0.35;
    const [lx, ly] = leanTo(far, w.x, w.y, W / 2 / zoom, H / 2 / zoom);
    const tx = w.x + vel.x * lead + lx;
    const ty = w.y + vel.y * lead - 20 + ly;
    if (snap || Math.hypot(tx - cam.x, ty - cam.y) > 900) {
      cam.x = tx;
      cam.y = ty;
      vel = { x: 0, y: 0 };
    } else {
      const k = 1 - Math.exp(-dt * 5);
      cam.x += (tx - cam.x) * k;
      cam.y += (ty - cam.y) * k;
    }
    const [vx0, vy0, vx1, vy1] = [W / 2 / zoom, H / 2 / zoom, WORLD_W - W / 2 / zoom, WORLD_H - H / 2 / zoom];
    cam.x = Math.max(vx0, Math.min(vx1, cam.x));
    cam.y = Math.max(vy0, Math.min(vy1, cam.y));
  }

  function draw(dt, snap = false) {
    LOOKS.player = heroLook(s);
    readGates(s);
    const nowSeason = seasonLook(seasonOf(s.day));
    if (nowSeason !== season) {
      season = nowSeason;
      chunks.clear();
      chunkQueue = [];
    }
    followCamera(dt, snap);
    updateFog();
    // (3.0) under the eye in 天傾 everyone's shadow lies long, away from it
    if (LAMP) {
      const d = awayFrom(s.world.x, s.world.y);
      FIGURE.cast = { x: d.x, y: d.y, a: 1 - E.darkOf(s) };
    } else FIGURE.cast = null;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PAPER_BG[season];
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    worldTransform();
    const [x0, y0, x1, y1] = viewBox(10);
    // ground
    const cx0 = Math.max(0, Math.floor(x0 / CH));
    const cx1 = Math.min(CHX - 1, Math.floor(x1 / CH));
    const cy0 = Math.max(0, Math.floor(y0 / CH));
    const cy1 = Math.min(CHY - 1, Math.floor(y1 / CH));
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const c = getChunk(cx, cy);
        if (c) ctx.drawImage(c, cx * CH, cy * CH, CH, CH);
        else {
          // not painted yet: a quick low-detail wash
          ctx.save();
          ctx.beginPath();
          ctx.rect(cx * CH, cy * CH, CH, CH);
          ctx.clip();
          paintGround(ctx, cx * CH, cy * CH, cx * CH + CH, cy * CH + CH, season, 0);
          ctx.restore();
        }
      }
    }
    // (2.0) the tide coming in over the flats: the water washes over the sand, and covers it at high water — the
    // flats a small picture of the map (a pixel a cell), drawn once over the ground with the tide in its alpha
    if (SEA_REGION) {
      const tide = Math.max(0, Math.min(1, (tideAt(s.tod) - (COVERS - 0.2)) / 0.2));
      if (tide > 0.01) {
        ctx.save();
        ctx.globalAlpha = 0.9 * tide;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(flatsPicture(), 0, 0, COLS * CELL, ROWS * CELL);
        ctx.restore();
      }
      // (2.2) 海市's stones: under the sea but on the night of the full moon (world/tide.js sunkCovers) — the sea
      // painted over them as it is painted all round them
      if (world().sunk && sunkCovers(s)) {
        const p = sunkPicture();
        ctx.drawImage(p.c, p.x0, p.y0, p.w, p.h);
      }
    }
    // (2.2) 歸墟 (geo.js DEEP): the sea going down into the dark
    if (DEEP) drawDeep(x0, y0, x1, y1);
    // (2.3) the last of the 天河's water, down 墟底's slope (geo.js THREAD): the one bright thing in the dark
    if (THREAD) drawThread(x0, y0, x1, y1);
    // (2.2) 甲子七夕 (world/ferryman.js): the great river running backwards — what floats on it, drifting upstream
    if (EDGE_RIVER && riverBackwards(s)) drawRiverBack(x0, y0, x1, y1);
    // paint one or two waiting chunks per frame
    const budget = snap ? 9 : 2;
    for (let n = 0; n < budget && chunkQueue.length; n++) buildChunk(chunkQueue.shift());
    drawGroundFx();
    const above = drawStanding(x0, y0, x1, y1);
    drawLight();
    drawOver();
    // (3.0) the haze along the foot of the sky; the lightning over 雷澤 (over the dark: it is its own light)
    if (SKY) {
      const mx = (x0 + x1) / 2;
      const my = (y0 + y1) / 2;
      const dim = 1 - 0.7 * E.darkOf(s);
      for (const m of hemHaze(mx, my, (x1 - x0) / 2 + 160, t)) {
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
        g.addColorStop(0, `rgba(240,230,204,${m.a * dim})`);
        g.addColorStop(1, 'rgba(240,230,204,0)');
        ctx.fillStyle = g;
        ctx.fillRect(m.x - m.r, m.y - m.r, m.r * 2, m.r * 2);
      }
      for (const b of bolts(t, s.world.x, s.world.y, 1000)) drawBolt(ctx, (x, y, up) => [x, y - up], 1 / zoom, b, 300);
    }
    drawFog(x0, y0, x1, y1, above);
    drawScreenFx(dt);
  }

  /**
   * (2.2) 歸墟: ink let into water, not a whirlpool (docs/美術風格.md) — a wash deepening to black toward the middle
   * of where the sea goes down, and about its edge blots of ink that bloom out and fade, each in its own slow time;
   * strokes of the water's sheen drawn in toward the dark (what goes past the edge goes down).
   */
  function drawDeep(x0, y0, x1, y1) {
    const [cx, cy] = DEEP.at;
    const [rx, ry] = DEEP.r;
    if (x1 < cx - rx * 1.1 || x0 > cx + rx * 1.1 || y1 < cy - ry * 1.1 || y0 > cy + ry * 1.1) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    // dark almost from the edge in, so that from the rim's reefs you see it begin (stops are in the ellipse's own size)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, rgba(INK, 0.95));
    g.addColorStop(0.86, rgba(INK, 0.93));
    g.addColorStop(0.9, rgba(INK, 0.85));
    g.addColorStop(0.94, rgba(INK, 0.6));
    g.addColorStop(0.975, rgba(INK, 0.3));
    g.addColorStop(1, rgba(INK, 0));
    ctx.fillStyle = g;
    const k = rx / ry;
    ctx.fillRect(Math.max(x0, cx - rx * 1.1) - cx, (Math.max(y0, cy - ry * 1.1) - cy) * k, Math.min(x1, cx + rx * 1.1) - Math.max(x0, cx - rx * 1.1), (Math.min(y1, cy + ry * 1.1) - Math.max(y0, cy - ry * 1.1)) * k);
    ctx.restore();
    // the edge: blots of ink blooming out into the water and fading, and the sheen going in
    const n = 160;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash2(i, 3, 771) * 0.03;
      const e = 0.96 + hash2(i, 5, 771) * 0.1;
      const x = cx + Math.cos(a) * rx * e;
      const y = cy + Math.sin(a) * ry * e;
      if (x < x0 - 160 || x > x1 + 160 || y < y0 - 160 || y > y1 + 160) continue;
      const f = (t * 0.07 + hash2(i, 7, 771)) % 1;
      const r = 40 + 110 * f * (0.6 + hash2(i, 9, 771) * 0.6);
      const b = ctx.createRadialGradient(x, y, 0, x, y, r);
      b.addColorStop(0, rgba(INK, 0.34 * (1 - f)));
      b.addColorStop(0.6, rgba(INK, 0.16 * (1 - f)));
      b.addColorStop(1, rgba(INK, 0));
      ctx.fillStyle = b;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      // a stroke of the water's sheen, drawn in toward the dark
      const p = (t * 0.05 + hash2(i, 11, 771)) % 1;
      const ein = 1.08 - p * 0.3;
      const sx = cx + Math.cos(a + 0.02) * rx * ein;
      const sy = cy + Math.sin(a + 0.02) * ry * ein;
      const len = 26 + 20 * hash2(i, 13, 771);
      const ux = -Math.cos(a) * len;
      const uy = -Math.sin(a) * (ry / rx) * len;
      ctx.strokeStyle = `rgba(214,226,230,${0.32 * Math.sin(p * Math.PI)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + ux * 0.5 + uy * 0.15, sy + uy * 0.5 - ux * 0.15, sx + ux, sy + uy);
      ctx.stroke();
    }
  }

  /**
   * (2.3) A thread of silver water a hand deep (geo.js THREAD: 墟底's, the last of the 天河's), over the dark drawDeep
   * lays: a faint glow about it, the water, and its sheen running down — thinning to nothing where it runs out.
   */
  function drawThread(x0, y0, x1, y1) {
    const P = THREAD.pts;
    let bx0 = Infinity;
    let by0 = Infinity;
    let bx1 = -Infinity;
    let by1 = -Infinity;
    for (const [x, y] of P) {
      bx0 = Math.min(bx0, x);
      by0 = Math.min(by0, y);
      bx1 = Math.max(bx1, x);
      by1 = Math.max(by1, y);
    }
    const pad = THREAD.width * 3;
    if (bx1 < x0 - pad || bx0 > x1 + pad || by1 < y0 - pad || by0 > y1 + pad) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const n = P.length - 1;
    for (let k = 0; k < n; k++) {
      const [ax, ay] = P[k];
      const [bx, by] = P[k + 1];
      // thinner toward the end, where it runs out into the dark
      const thin = 1 - 0.75 * ((k + 0.5) / n);
      const w = THREAD.width * thin;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.strokeStyle = 'rgba(196,214,228,0.16)';
      ctx.lineWidth = w * 2.8;
      ctx.stroke();
      ctx.strokeStyle = `rgba(212,226,236,${0.5 + 0.3 * thin})`;
      ctx.lineWidth = w;
      ctx.stroke();
      ctx.setLineDash([8, 22]);
      ctx.lineDashOffset = -t * 16 - k * 13;
      ctx.strokeStyle = 'rgba(250,252,255,0.8)';
      ctx.lineWidth = Math.max(0.8, w * 0.32);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  /**
   * (2.2) 甲子七夕: the great river running backwards for a night (art/riverdrift.js) — strokes of the water's sheen,
   * pale on the dark, and river lanterns, all drifting upstream (the lanterns' light: drawLight).
   */
  function drawRiverBack(x0, y0, x1, y1) {
    const bits = riverDrift(t, [x0 - 40, y0 - 40, x1 + 40, y1 + 40]);
    if (!bits.length) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(236,240,244,0.7)';
    ctx.beginPath();
    for (const b of bits) {
      if (b.lamp) continue;
      // pointed the way it goes: up
      ctx.moveTo(b.x, b.y);
      ctx.quadraticCurveTo(b.x - b.ux * b.len * 0.5 + b.uy * 2.5, b.y - b.uy * b.len * 0.5 - b.ux * 2.5, b.x - b.ux * b.len, b.y - b.uy * b.len);
    }
    ctx.stroke();
    for (const b of bits) {
      if (!b.lamp) continue;
      // a paper lotus, its flame
      ctx.fillStyle = 'rgba(214,72,56,0.95)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,226,150,1)';
      ctx.fillRect(b.x - 1, b.y - 4, 2, 3);
    }
    ctx.restore();
  }

  /** (2.0) The map's tidal flats in the water's colour, a pixel a cell (made again for another map or season). */
  let flatsPic = null;
  function flatsPicture() {
    const g = world();
    if (flatsPic && flatsPic.g === g && flatsPic.season === season) return flatsPic.c;
    const c = document.createElement('canvas');
    c.width = COLS;
    c.height = ROWS;
    const x = c.getContext('2d');
    x.fillStyle = rgba(groundColor(T.WATER, season), 1);
    for (let k = 0; k < g.flat.length; k++) if (g.flat[k]) x.fillRect(k % COLS, (k - (k % COLS)) / COLS, 1, 1);
    flatsPic = { c, g, season };
    return c;
  }

  /** (2.2) The sea over the cells of the map that are under it but one night a month (海市), as the ground is painted. */
  let sunkPic = null;
  function sunkPicture() {
    const g = world();
    if (sunkPic && sunkPic.g === g && sunkPic.season === season) return sunkPic.p;
    sunkPic = { p: seaOver(g.sunk, season, GROUND_RES), g, season };
    return sunkPic.p;
  }

  // things on the ground that are not standing: rings, marks, miasma
  function drawGroundFx() {
    const w = s.world;
    const C = CB.combatOf(s);
    if (C.me || C.beasts) drawGroundMarks(ctx, s, C, CB.kitOf(s), zoom);
    if (highlight) {
      const r = 16 + Math.sin(t * 4) * 2;
      ctx.strokeStyle = 'rgba(168,50,42,0.7)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(highlight.x, highlight.y + 2, r, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const path = E.pathOf(s);
    if (path?.length) {
      const [gx, gy] = path[path.length - 1];
      ctx.fillStyle = 'rgba(168,50,42,0.75)';
      ctx.beginPath();
      ctx.ellipse(gx, gy, 6, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(168,50,42,0.4)';
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(w.x, w.y);
      for (const [px, py] of path.slice(0, 6)) ctx.lineTo(px, py);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (tapMark && t - tapMark.t < 0.6) {
      const k = (t - tapMark.t) / 0.6;
      ctx.strokeStyle = `rgba(168,50,42,${0.6 * (1 - k)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(tapMark.x, tapMark.y, 6 + k * 18, (6 + k * 18) * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // the player's mark, so you never lose yourself in the woods
    ctx.fillStyle = 'rgba(168,50,42,0.18)';
    ctx.beginPath();
    ctx.ellipse(w.x, w.y + 1, 11, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Everything that stands up, sorted by its foot. Returns the faint ones to draw above the clouds. */
  function drawStanding(x0, y0, x1, y1) {
    const idx = indexes();
    const f = fogOf(s);
    const seen = (x, y) => !!f.bits[idxOf(colOf(x), rowOf(y))];
    const list = [];
    const above = [];
    const push = (y, kind, a, b) => list.push({ y, kind, a, b });
    const qx0 = Math.max(0, Math.floor((x0 - 140) / CH));
    const qx1 = Math.min(CHX - 1, Math.floor((x1 + 140) / CH));
    const qy0 = Math.max(0, Math.floor((y0 - 40) / CH));
    const qy1 = Math.min(CHY - 1, Math.floor((y1 + 480) / CH));
    for (let cy = qy0; cy <= qy1; cy++) {
      for (let cx = qx0; cx <= qx1; cx++) {
        const k = cy * CHX + cx;
        for (const d of idx.decor[k]) {
          if (d.x < x0 - 60 || d.x > x1 + 60 || d.y < y0 - 10 || d.y > y1 + 130) continue;
          push(d.y, 'decor', d);
        }
        for (const m of idx.mountains[k]) {
          if (m.x + m.w / 2 < x0 || m.x - m.w / 2 > x1 || m.y < y0 || m.y - m.h > y1) continue;
          if (seen(m.x, m.y - 10)) push(m.y, 'mount', m);
          else above.push(m);
        }
        for (const wl of idx.walls[k]) {
          if (wl.x < x0 - 40 || wl.x > x1 + 40 || wl.y < y0 || wl.y > y1 + 70) continue;
          push(wl.y, 'wall', wl);
        }
      }
    }
    STRUCTURES.forEach((st, i) => {
      if (!st.sprite) return;
      const fy = st.y + st.h / 2;
      if (st.x + st.w < x0 - 40 || st.x - st.w > x1 + 40 || fy < y0 || fy - 300 > y1) return;
      if (st.landmark && !seen(st.x, st.y)) above.push({ st, i });
      push(fy, 'struct', st, i);
    });
    for (const p of POIS) {
      if (p.x < x0 - 120 || p.x > x1 + 120 || p.y < y0 - 40 || p.y > y1 + 160) continue;
      if (!E.poiVisible(s, p)) continue;
      const sprite = E.poiSprite(s, p);
      if (sprite) push(p.y - 1, 'prop', p, sprite);
      if (p.beast) push(p.y, 'lying', p);
      if (p.crowd?.(s)) for (let n = 0; n < 9; n++) push(p.y + (p.crowdAt?.[1] || 0) + 6 + hash2(n, 1, p.x) * 50, 'crowd', p, n);
      if (p.festive?.(s)) push(p.y + 2, 'festive', p);
      if (p.camp?.(s)) for (let n = 0; n < 4; n++) push(p.y + 40 + n * 12, 'camp', p, n);
    }
    for (const h of world().herbs) {
      if (h.x < x0 - 20 || h.x > x1 + 20 || h.y < y0 || h.y > y1 + 30) continue;
      if (E.herbReady(s, h)) push(h.y, 'herb', h);
    }
    const inFight = CB.fightingPeople(s);
    for (const n of E.peopleInWorld(s)) {
      if (n.x < x0 - 30 || n.x > x1 + 30 || n.y < y0 || n.y > y1 + 50 || inFight.has(n.id)) continue;
      // at home: they come to the door when you are close
      if (n.inside && Math.hypot(n.x - s.world.x, n.y - s.world.y) > E.DOOR) continue;
      push(n.y, 'npc', n);
    }
    for (const fk of E.folkInWorld(s)) {
      if (fk.x < x0 - 30 || fk.x > x1 + 30 || fk.y < y0 || fk.y > y1 + 50) continue;
      push(fk.y, 'folk', fk);
    }
    for (const sc of E.scenesInWorld(s)) {
      for (const ac of sc.actors) {
        if (ac.x < x0 - 60 || ac.x > x1 + 60 || ac.y < y0 || ac.y > y1 + 80) continue;
        if (ac.fought) continue;
        push(ac.y, 'scene', ac, sc);
      }
    }
    const mai = maiOf(s);
    if (mai && mai.x > x0 - 20 && mai.x < x1 + 20 && mai.y > y0 - 10 && mai.y < y1 + 20) push(mai.y, 'mai', mai);
    for (const c of E.wildInWorld(s)) {
      if (c.x < x0 - 30 || c.x > x1 + 30 || c.y < y0 || c.y > y1 + 60) continue;
      push(c.y, 'wild', c);
    }
    for (const b of CB.beastsInWorld(s)) {
      if (b.x < x0 - 40 || b.x > x1 + 40 || b.y < y0 || b.y > y1 + 60 || (b.state === 'hide' && b.R.lair !== 'rubble' && !CB.sensed(s, b))) continue;
      push(b.y, 'beast', b);
    }
    // (3.0) 燭陰's eye, in its rock
    const eye = eyeSpot();
    if (eye && eye.x + EYE_W / 2 > x0 && eye.x - EYE_W / 2 < x1 && eye.y > y0 && eye.y - EYE_H < y1) push(eye.y, 'eye', eye);
    const w = s.world;
    push(w.y, 'player', w);
    list.sort((a, b) => a.y - b.y);
    for (const it of list) drawItem(it);
    // show the player through anything tall in front of them
    ctx.globalAlpha = 0.3;
    drawItem({ kind: 'player', a: w });
    ctx.globalAlpha = 1;
    return above;
  }

  /** Names, a fight's blows and numbers: over the dark, not under it (as in the other view), so you can read them at night. */
  let hush = 0; // ((3.1) how far the world's own words have stepped back for a fight)
  let hushT = 0;
  function drawOver() {
    hush += ((CB.inCombat(s) ? 1 : 0) - hush) * Math.max(0, Math.min(1, (t - hushT) * 4));
    hushT = t;
    drawLabels();
    const C = CB.combatOf(s);
    if (C.beasts?.length || C.shots.length || C.fx.length || C.pops.length) drawCombatOverlay(ctx, (x, y, up) => [x, y - up], 1 / zoom, s, C, LOOKS.player, t, FONT);
  }

  function drawSprite(sp, x, y, w, h) {
    if (!sp) return;
    if (w) ctx.drawImage(sp.c, x - (sp.fx / sp.w) * w, y - (sp.fy / sp.h) * h, w, h);
    else ctx.drawImage(sp.c, x - sp.fx, y - sp.fy, sp.w, sp.h);
  }

  function drawItem(it) {
    switch (it.kind) {
      case 'decor': {
        const d = it.a;
        const sp = decorSprite(d.kind, d.v, season);
        drawSprite(sp, d.x, d.y, sp.w * d.s, sp.h * d.s);
        break;
      }
      case 'eye':
        ctx.save();
        ctx.translate(it.a.x, it.a.y);
        drawEye(ctx, t, eyeLid(s));
        ctx.restore();
        break;
      case 'mount': {
        const m = it.a;
        drawSprite(mountainSprite(m.kind, m.v, season), m.x, m.y, m.w, m.h);
        break;
      }
      case 'wall':
        drawSprite(wallSprite(it.a.dir, season, WALL_LOOK.mud), it.a.x, it.a.y);
        break;
      case 'struct': {
        const st = it.a;
        drawSprite(structureSprite(st, it.b, season), st.x, st.y + st.h / 2);
        break;
      }
      case 'prop': {
        const p = it.a;
        const sp = propSprite(it.b);
        drawSprite(sp, p.x, p.y);
        if (isLive(it.b)) {
          ctx.save();
          ctx.translate(p.x, p.y);
          liveProp(ctx, it.b, t + p.x * 0.01);
          ctx.restore();
        }
        if (it.b === 'sword_glint') sparkle(p.x + 1, p.y - 22, 1);
        if (it.b === 'lightning_tree' && Math.sin(t * 3 + p.x) > 0.7) {
          ctx.strokeStyle = 'rgba(150,190,255,0.9)';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(p.x - 2, p.y - 40);
          ctx.lineTo(p.x + 3, p.y - 30);
          ctx.lineTo(p.x - 1, p.y - 22);
          ctx.stroke();
        }
        if (it.b === 'girl') {
          // crying: little lines
          ctx.strokeStyle = 'rgba(80,110,160,0.6)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(p.x + 5, p.y - 20 + Math.sin(t * 6) * 1.5);
          ctx.lineTo(p.x + 9, p.y - 23);
          ctx.stroke();
        }
        break;
      }
      // (3.2) a beast that lies there and is taken for a stone; 脈望
      case 'lying': {
        const p = it.a;
        ctx.save();
        ctx.translate(p.x, p.y);
        drawBigBeast(ctx, p.beast, { t, face: (p.faces?.[0] ?? p.x + 1) < p.x ? -1 : 1, pose: LYING });
        ctx.restore();
        break;
      }
      case 'mai':
        ctx.save();
        ctx.translate(it.a.x, it.a.y);
        drawMai(ctx, it.a, t, { dark: !!it.a.dark });
        ctx.restore();
        break;
      case 'crowd': {
        const p = it.a;
        const n = it.b;
        const [cx, , way] = p.crowdAt || [0, 0, 0];
        const x = p.x + cx + (hash2(n, 2, p.x) - 0.5) * 120;
        const y = it.y;
        drawPerson(ctx, x, y, folkLook({ id: `c${p.id}${n}`, look: n }), { t: t + n, face: way || (x < p.x ? 1 : -1), back: crowdLooks(way, n) });
        break;
      }
      case 'festive': {
        const p = it.a;
        for (const dx of [-26, 26]) {
          ctx.strokeStyle = rgba(INK, 0.6);
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(p.x + dx, p.y - 30);
          ctx.lineTo(p.x + dx, p.y - 22);
          ctx.stroke();
          ctx.fillStyle = 'rgba(190,40,34,0.95)';
          ctx.beginPath();
          ctx.ellipse(p.x + dx, p.y - 18, 3.4, 4.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(190,40,34,0.9)';
        ctx.fillRect(p.x - 7, p.y - 34, 14, 10);
        ctx.fillStyle = 'rgba(240,210,120,1)';
        ctx.font = `700 8px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('囍', p.x, p.y - 29);
        break;
      }
      case 'camp': {
        const p = it.a;
        const n = it.b;
        const x = p.x + (n - 1.5) * 46 + (hash2(n, 3, 1) - 0.5) * 16;
        if (n % 2) drawPerson(ctx, x, it.y, folkLook({ id: `t${p.id}${n}`, look: 4 }), { t: t + n, face: n < 2 ? 1 : -1 });
        else {
          ctx.fillStyle = 'rgba(120,100,80,0.95)';
          ctx.beginPath();
          ctx.moveTo(x - 14, it.y);
          ctx.lineTo(x, it.y - 18);
          ctx.lineTo(x + 14, it.y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = rgba(INK, 0.7);
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
        break;
      }
      case 'herb': {
        const h = it.a;
        drawSprite(propSprite('herb'), h.x, h.y);
        sparkle(h.x, h.y - 13, 0.8 + 0.4 * Math.sin(t * 3 + h.id));
        break;
      }
      case 'npc': {
        const n = it.a;
        const look = lookOfAge(n.npc, s.day);
        const w = s.world;
        const dn = Math.hypot(n.x - w.x, n.y - w.y);
        // busy with something, they face their work; otherwise they turn to you
        const face = n.moving || n.fixed ? n.face : dn < 260 || n.face === undefined ? (n.x > w.x ? -1 : 1) : n.face;
        ctx.save();
        ctx.translate(n.x, n.y);
        drawPose(ctx, look, poseOf(n, E.isNight(s)), { t: theirs(t, E.hushed(s)) + n.x * 0.01, face, moving: n.moving, back: backOf(n.id, n.x, n.y, n.moving) });
        ctx.restore();
        if (n.id === 'hu_sanniang') glowDot(n.x, n.y - 20, [120, 170, 240], 28, 0.35);
        break;
      }
      case 'folk': {
        const fk = it.a;
        ctx.save();
        ctx.translate(fk.x, fk.y);
        drawPose(ctx, folkLook(fk), poseOf(fk, E.isNight(s)), { t: theirs(t, E.hushed(s)) + fk.line + fk.x * 0.01, moving: fk.moving, face: fk.face, back: backOf(`f${fk.id}`, fk.x, fk.y, fk.moving) });
        ctx.restore();
        break;
      }
      case 'wild': {
        const c = it.a;
        ctx.save();
        ctx.translate(c.x, c.y - c.fly * 34);
        drawActor(ctx, { a: 'beast', beast: c.kind, face: c.face, moving: c.moving, fly: c.fly, n: c.seed }, { t, alpha: 1 - c.fade });
        ctx.restore();
        break;
      }
      case 'scene': {
        const ac = it.a;
        ctx.save();
        ctx.translate(ac.x, ac.y);
        drawActor(ctx, ac, { t, alpha: Math.max(0, 1 - it.b.fade), back: ac.a === 'person' && backOf(`s${it.b.uid}:${ac.n}`, ac.x, ac.y, ac.moving), look: sceneLook(ac, it.b.uid) });
        ctx.restore();
        break;
      }
      case 'player': {
        const w = it.a;
        const sit = !!s.secl;
        if (sit) aura(ctx, w.x, w.y, t, 1);
        // up in the air (or mid-leap): drawn above your shadow, on what carries you
        const lift = E.liftOf(s);
        // ((2.0) in the sea: drawn where you are, the water up to your chest, rings spreading round you)
        const up = lift.swim || lift.sea ? 0 : lift.z * 0.75;
        const moving = E.liveOf(s).moving && !lift.by;
        const C = CB.combatOf(s);
        const me = C.me;
        const ready = C.on && !lift.by;
        if (ready || sit || lift.by || me?.act || s.pending) faceUs('player');
        const back = backOf('player', w.x, w.y, moving, true);
        if (lift.swim) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(w.x - 40, w.y - 80, 80, 66);
          ctx.clip();
        }
        if (up > 0.5) {
          const far = Math.min(1, lift.z / 260);
          ctx.fillStyle = `rgba(20,18,16,${0.22 * (1 - 0.6 * far)})`;
          ctx.beginPath();
          ctx.ellipse(w.x, w.y, 9 * (1 - 0.35 * far), 3.4 * (1 - 0.35 * far), 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (lift.by) drawRide(ctx, w.x, w.y - up, lift.by, t, w.face || 1);
        if (me && !sit) {
          ctx.save();
          ctx.translate(w.x, w.y - up);
          // 斂息: you are hardly there
          if (me.hidden > 0) ctx.globalAlpha *= 0.5;
          hurtHalo(Math.max(0, 1 - (C.t - me.flashT) / 0.22), 36);
          paintHero(ctx, LOOKS.player, { act: me.act, dash: me.dash, flashT: me.flashT, face: w.face || 1, moving, weapon: lift.by === 'sword' ? null : s.player.weapon, ready, back }, t, C.t, { tint: false });
          ctx.restore();
        } else drawPerson(ctx, w.x, w.y - up, LOOKS.player, { t, moving, face: w.face || 1, sit, back });
        // ((2.1) the gulls that come after you over the sea)
        if (lift.birds) drawGulls(ctx, w.x, w.y - up, t, lift.birds);
        if (lift.swim) {
          ctx.restore();
          ctx.strokeStyle = 'rgba(250,250,246,0.75)';
          ctx.lineWidth = 1.4;
          for (const k of [0, 0.5]) {
            const r = ((t * 0.8 + k) % 1) * 14 + 9;
            ctx.globalAlpha = 1 - ((t * 0.8 + k) % 1);
            ctx.beginPath();
            ctx.ellipse(w.x, w.y - 14, r, r * 0.38, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        break;
      }
      case 'beast': {
        const b = it.a;
        const C = CB.combatOf(s);
        ctx.save();
        ctx.translate(b.x, b.y);
        if (b.phantom && !fleshly(b)) {
          // a phantom: a cold blue haze about it (the 心魔: a haze of ink)
          const ink = mirrorOf(b);
          ctx.fillStyle = ink ? `rgba(20,14,24,${0.3 * (1 - (b.fade || 0))})` : `rgba(120,170,235,${0.18 * (1 - (b.fade || 0))})`;
          ctx.beginPath();
          ctx.ellipse(0, -12, 26, 16, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        hurtHalo(Math.max(0, 1 - (C.t - b.flashT) / 0.2), b.R.tall);
        // (the 心魔 is you, in ink: painted on a card of its own and washed there, as the 3D view does — washing it
        // on the world itself would darken the ground behind it too)
        if (mirrorOf(b)) inkCard(ctx, b, t, C.t);
        else paintBeast(ctx, b, t, C.t, { tint: false });
        ctx.restore();
        break;
      }
      default:
        break;
    }
  }

  /** A blow lands: a flash of red where they stand (on the flat map nothing can be washed red alone). */
  function hurtHalo(flash, tall) {
    if (!(flash > 0)) return;
    ctx.fillStyle = `rgba(214,40,30,${0.35 * flash})`;
    ctx.beginPath();
    ctx.ellipse(0, -tall * 0.45, 18, tall * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function sparkle(x, y, a) {
    const r = 3 + Math.sin(t * 5 + x) * 1;
    ctx.strokeStyle = `rgba(255,248,210,${0.85 * a})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y + r);
    ctx.stroke();
    glowDot(x, y, [255, 240, 190], 8, 0.35 * a);
  }

  function glowDot(x, y, c, r, a, on = ctx) {
    const g = on.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(c, a));
    g.addColorStop(1, rgba(c, 0));
    on.fillStyle = g;
    on.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /** (3.0) A small picture of the dark over all you see (a quarter of its size: everything in it is soft), to put lights in. */
  let darkCanvas = null;
  function darkSheet(night) {
    const k = 0.25;
    const w = Math.max(2, Math.ceil(W * k));
    const h = Math.max(2, Math.ceil(H * k));
    darkCanvas ||= document.createElement('canvas');
    if (darkCanvas.width !== w || darkCanvas.height !== h) Object.assign(darkCanvas, { width: w, height: h });
    const dc = darkCanvas.getContext('2d');
    dc.setTransform(1, 0, 0, 1, 0, 0);
    dc.globalCompositeOperation = 'source-over';
    dc.fillStyle = night;
    dc.fillRect(0, 0, w, h);
    // (screened, not added: two lights over one spot do not burn out its colour)
    dc.globalCompositeOperation = 'screen';
    dc.setTransform((w / W) * zoom, 0, 0, (h / H) * zoom, w / 2 - cam.x * (w / W) * zoom, h / 2 - cam.y * (h / H) * zoom);
    return dc;
  }

  /** Names over people close by, and over the thing you would act on. */
  function drawLabels() {
    const w = s.world;
    const labels = [];
    const said = [];
    // ((3.0) whoever is fighting has a name of their own over them, and is not where they would be)
    const inFight = CB.fightingPeople(s);
    const name = (x, y, text, a, kind) => labels.push({ x, y, text, a: a * (1 - (kind === 'who' || kind === 'this' ? 0.6 : 0.85) * hush), kind });
    for (const n of E.peopleInWorld(s)) {
      const d = Math.hypot(n.x - w.x, n.y - w.y);
      if ((n.inside && d > E.DOOR) || inFight.has(n.id)) continue;
      if (d < 230) name(n.x, n.y - 44, n.name, n.named ? 1 : 0.8, 'who');
      if (n.say) said.push([n.x, n.y - 54, n.say]);
    }
    for (const fk of E.folkInWorld(s)) {
      const say = E.sayingOf(s, fk);
      if (say) said.push([fk.x, fk.y - 50, say]);
    }
    if (highlight && highlight.kind !== 'npc' && highlight.kind !== 'folk') name(highlight.x, highlight.y - (highlight.kind === 'herb' ? 26 : 50), highlight.name, 1, 'this');
    for (const p of POIS) {
      if (!p.verb || highlight?.id === p.id) continue;
      const d = Math.hypot(p.x - w.x, p.y - w.y);
      if (d > 190 || !E.poiVisible(s, p)) continue;
      name(p.x, p.y - 44, E.poiName(s, p), 0.55, 'where');
    }
    // scenes: a name when close, a bubble from afar
    const bubbles = [];
    for (const sc of E.scenesInWorld(s)) {
      if (sc.state !== 'idle') continue;
      const d = Math.hypot(sc.x - w.x, sc.y - w.y);
      const lead = sc.actors.find((a) => a.a !== 'prop') || sc.actors[0];
      const named = d < 230 && sc.def.start === 'touch';
      if (named) name(lead.x, lead.y - 44, sc.def.name, 0.75, 'scene');
      if (sc.def.bubble && !named && d < 520 && d > 70) bubbles.push([lead.x, lead.y - 48 + Math.sin(t * 3 + sc.uid) * 2, sc.def.bubble]);
    }
    for (const [x, y, b] of bubbles) {
      ctx.fillStyle = 'rgba(250,246,236,0.95)';
      ctx.strokeStyle = 'rgba(35,32,27,0.55)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(x, y, 9, 7.5, 0, 0, Math.PI * 2);
      ctx.moveTo(x - 2.5, y + 6.5);
      ctx.lineTo(x, y + 11);
      ctx.lineTo(x + 2.5, y + 6.5);
      ctx.fill();
      ctx.stroke();
      ctx.font = `700 10px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = b === '！' ? 'rgba(168,50,42,0.95)' : 'rgba(35,32,27,0.9)';
      ctx.fillText(b, x, y + 0.5);
    }
    for (const [x, y, text] of said) drawSpeech(ctx, x, y, text, { font: FONT, size: 9 });
    drawNames(ctx, labels, { font: FONT, size: 10, h: 14 });
  }

  function drawLight() {
    const dark = E.darkOf(s);
    // (3.0) 天傾 has no sun to rise and set: its light is the eye's, the red of a lamp, and comes and goes at once
    const dusk = LAMP ? 0 : s.tod >= 16 && s.tod < 19.5 ? Math.sin(((s.tod - 16) / 3.5) * Math.PI) : s.tod >= 4.5 && s.tod < 7 ? Math.sin(((s.tod - 4.5) / 2.5) * Math.PI) * 0.6 : 0;
    const [x0, y0, x1, y1] = viewBox(20);
    if (LAMP && dark < 0.99) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = `rgba(255,226,196,${0.72 * (1 - dark)})`;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.globalCompositeOperation = 'source-over';
    }
    // ((3.0) before the eye itself: warm, a long way out)
    if (LAMP) {
      ctx.globalCompositeOperation = 'lighter';
      eyeGlow(ctx, s);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (dusk > 0.01) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = `rgba(255,${Math.round(214 - 40 * dusk)},${Math.round(180 - 70 * dusk)},${0.55 * dusk})`;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    if (dark > 0.01) {
      // (a night with neither moon nor stars is darker)
      const [nr, ng, nb] = LAMP ? [56, 58, 88] : [104, 116, 160];
      const r = Math.round(255 - (255 - nr) * dark);
      const g = Math.round(255 - (255 - ng) * dark);
      const b = Math.round(255 - (255 - nb) * dark);
      const night = `rgb(${r},${g},${b})`;
      // ((3.0) there, the lights are laid on the dark, and the dark on the land: what is lit shows its own colours)
      const sheet = LAMP ? darkSheet(night) : null;
      const shine = [];
      if (!sheet) {
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = night;
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
      ctx.globalCompositeOperation = 'lighter';
      const lamp = (x, y, c, rad, a) => {
        if (x < x0 - rad || x > x1 + rad || y < y0 - rad || y > y1 + rad) return;
        glowDot(x, y, c, rad, a * dark, sheet || ctx);
      };
      for (const st of STRUCTURES) {
        if (!st.sprite) continue;
        // windows and lanterns: small warm pools of light at the doors
        const lit = { mansion: 2, teahouse: 2, auction: 3, shop: 1, house: 1, farmhouse: 1, hall: 1, bighall: 2, tower: 1, teashed: 1, hut: 1, pavilion: 1, cabin: 1, smithy: 2, yurt: 1, stonehut: 1 }[st.sprite];
        if (lit) {
          const fy = st.y + st.h / 2;
          // ((3.0) 候門坡's stone houses: their doors are at the east end)
          if (st.sprite === 'stonehut') lamp(st.x + st.w / 2, fy - 8, [255, 168, 92], 34, 0.6);
          else if (lit > 1) for (const s2 of [-1, 1]) lamp(st.x + s2 * st.w * 0.3, fy - 14, [255, 160, 80], 22, 0.55);
          lamp(st.x, fy - 6, [255, 176, 100], 18 + st.w * 0.12, 0.42);
        }
        if (st.sprite === 'tent') lamp(st.x - st.w / 2 - 12, st.y + st.h / 2, [255, 150, 70], 50, 0.5);
        // (2.0) a lighthouse's lamp at the top, and its beam going round over the water
        if (st.beam) {
          const ly = st.y + st.h / 2 - st.beam * 0.88;
          lamp(st.x, ly, [255, 214, 140], 44, 0.9);
          const a = t * 0.5;
          for (let k = 1; k <= 10; k++) lamp(st.x + Math.cos(a) * k * 28, ly + Math.sin(a) * k * 14, [255, 226, 160], 22 + k * 3, 0.75 - k * 0.06);
        }
      }
      // (3.0) what shines in 天傾 with the eye shut: the fire, the stars that have light in them yet
      if (LAMP) {
        const far = Math.max(x1 - x0, y1 - y0) / 2 + 200;
        for (const l of skyLamps(s, (x0 + x1) / 2, (y0 + y1) / 2, far, t)) {
          lamp(l.x, l.y - 4, l.c, l.r * 1.15, 0.85 * l.a);
          // (and the thing itself, that shines)
          shine.push([l.x, l.y - l.up, l.c, 12 + l.r * 0.12, 0.55 * l.a * dark]);
          if (l.hole) shine.push([l.x, l.y - 30, l.c, 46, 0.9 * l.a * dark], [l.x, l.y - 30, l.c, 24, 0.9 * l.a * dark]);
        }
        // a blow about to fall on you in the dark: its mark shows
        const C = CB.combatOf(s);
        for (const b of C.beasts || []) {
          if (b.state !== 'windup' && b.state !== 'leap') continue;
          if (b.zones) for (const [zx, zy] of b.zones) lamp(zx, zy, [255, 176, 150], 74, 0.5);
          else lamp(b.x + (b.aim?.[0] || 0) * 44, b.y + (b.aim?.[1] || 0) * 44, [255, 176, 150], 120, 0.5);
        }
        for (const q of [...(C.pools || []), ...(C.bursts || [])]) lamp(q.x, q.y, q.jolt ? [196, 190, 255] : [255, 190, 170], q.r * 1.3, 0.4);
      }
      for (const p of POIS) {
        if (!E.poiVisible(s, p)) continue;
        // ((3.0) the fire, the holes in the pillar: lit just above)
        if (p.glow?.(s) && !p.fire && !p.lit) lamp(p.x, p.y - 14, p.region === 'fox_shrine' ? [110, 160, 255] : p.region === 'ancient_ruins' ? [150, 120, 255] : [240, 230, 190], 60, 0.55);
        // ((2.2) the lanterns a prop carries — 海市's: sprites.js PROP_LAMPS)
        const lamps = PROP_LAMPS[E.poiSprite(s, p)];
        if (lamps) for (const [dx, dy, k] of lamps) lamp(p.x + dx, p.y + dy, [255, 214, 150], 12 + 16 * k, 0.28 + 0.3 * k);
        if (p.camp?.(s)) lamp(p.x, p.y + 50, [255, 150, 70], 70, 0.55);
      }
      const w = s.world;
      // ((3.0) with a 星燈: whiter, and brighter — and nothing comes at you out of the dark, world/dark.js)
      if (LAMP) lamp(w.x, w.y - 12, hasLamp(s) ? [214, 228, 255] : [255, 220, 170], hasLamp(s) ? 200 : 180, hasLamp(s) ? 0.95 : 0.72);
      else lamp(w.x, w.y - 12, [255, 220, 170], 110 + 20 * Math.min(4, s.player.realm), 0.2);
      // lamps carried at night: the watchman's, and whoever comes to the door
      for (const fk of E.folkInWorld(s)) if (fk.act === 'gong') lamp(fk.x + fk.face * 12, fk.y - 15, [255, 170, 90], 40, 0.6);
      for (const n of E.peopleInWorld(s)) if (n.inside && Math.hypot(n.x - w.x, n.y - w.y) <= E.DOOR) lamp(n.x + (n.x > w.x ? -12 : 12), n.y - 15, [255, 170, 90], 38, 0.55);
      for (const h of world().herbs) if (E.herbReady(s, h)) lamp(h.x, h.y - 10, [210, 255, 210], 16, 0.4);
      // (2.2) 甲子七夕: the river lanterns going up the river
      if (EDGE_RIVER && riverBackwards(s)) for (const b of riverDrift(t, [x0 - 30, y0 - 30, x1 + 30, y1 + 30])) if (b.lamp) lamp(b.x, b.y - 2, [255, 184, 110], 26, 0.9);
      for (const sc of E.scenesInWorld(s)) {
        for (const ac of sc.actors) {
          if (ac.prop === 'wisp') lamp(ac.x, ac.y - 16, [130, 255, 190], 44, 0.6 * (1 - sc.fade));
          if (ac.prop === 'campfire') lamp(ac.x, ac.y - 6, [255, 150, 70], 60, 0.6 * (1 - sc.fade));
          if (ac.beast === 'fox') lamp(ac.x + (ac.face || 1) * 13, ac.y - 6, [110, 160, 255], 40, 0.6 * (1 - sc.fade));
        }
      }
      for (const c of E.wildInWorld(s)) {
        if (c.kind === 'fox') lamp(c.x + c.face * 13, c.y - 6, [110, 160, 255], 40, 0.6 * (1 - c.fade));
        if (c.kind === 'spirit_deer') lamp(c.x, c.y - 16, [190, 255, 230], 46, 0.5 * (1 - c.fade));
      }
      if (sheet) {
        ctx.globalCompositeOperation = 'multiply';
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(sheet.canvas, 0, 0, canvas.width, canvas.height);
        worldTransform();
        ctx.globalCompositeOperation = 'lighter';
        for (const d of shine) glowDot(...d);
      }
    } else {
      // daytime glows still show, softly
      for (const p of POIS) {
        if (!E.poiVisible(s, p) || !p.glow?.(s)) continue;
        if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue;
        ctx.globalCompositeOperation = 'lighter';
        glowDot(p.x, p.y - 14, [200, 210, 255], 40, 0.18);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    // miasma
    for (const p of POIS) {
      if (!p.zone || p.x < x0 - p.zone || p.x > x1 + p.zone || p.y < y0 - p.zone || p.y > y1 + p.zone) continue;
      for (let k = 0; k < 5; k++) {
        const a = t * 0.2 + k * 1.3;
        const x = p.x + Math.cos(a) * p.zone * 0.35;
        const y = p.y + Math.sin(a * 0.8) * p.zone * 0.2;
        const g = ctx.createRadialGradient(x, y, 0, x, y, p.zone * 0.7);
        g.addColorStop(0, 'rgba(130,90,150,0.22)');
        g.addColorStop(1, 'rgba(130,90,150,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - p.zone, y - p.zone, p.zone * 2, p.zone * 2);
      }
    }
  }

  function drawFog(x0, y0, x1, y1, above) {
    if (!fogCanvas) return;
    if (!cloudCanvas) {
      cloudCanvas = cloudTile();
    }
    const fc = fogLayer.getContext('2d');
    fc.setTransform(1, 0, 0, 1, 0, 0);
    fc.globalCompositeOperation = 'source-over';
    fc.clearRect(0, 0, fogLayer.width, fogLayer.height);
    fc.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (W / 2 - cam.x * zoom), dpr * (H / 2 - cam.y * zoom));
    fc.imageSmoothingEnabled = true;
    fc.drawImage(fogCanvas, 0, 0, WORLD_W, WORLD_H);
    // the clouds' own texture, drifting
    fc.globalCompositeOperation = 'source-in';
    if (!cloudPattern) cloudPattern = fc.createPattern(cloudCanvas, 'repeat');
    const drift = (t * 6) % 256;
    fc.save();
    fc.translate(drift, drift * 0.3);
    fc.scale(2.2, 2.2);
    fc.fillStyle = cloudPattern;
    fc.fillRect(x0 / 2.2 - 300, y0 / 2.2 - 300, (x1 - x0) / 2.2 + 600, (y1 - y0) / 2.2 + 600);
    fc.restore();
    // night darkens the clouds too
    const dark = E.darkOf(s);
    // ((3.0) 天傾's are the colour of old paper)
    if (LAMP) {
      fc.globalCompositeOperation = 'source-atop';
      fc.fillStyle = 'rgba(232,206,156,0.4)';
      fc.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    if (dark > 0.01) {
      fc.globalCompositeOperation = 'source-atop';
      fc.fillStyle = `rgba(70,80,116,${0.42 * dark})`;
      fc.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    // ((3.0) inside the pillar no cloud: the dark)
    if (POCKETS?.[s.player.loc]?.rock) {
      fc.globalCompositeOperation = 'source-atop';
      fc.fillStyle = 'rgba(38,35,38,0.94)';
      fc.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(fogLayer, 0, 0);
    // mountains and great buildings show faintly through the clouds
    worldTransform();
    ctx.globalAlpha = 0.32;
    above.sort((a, b) => (a.y ?? a.st.y) - (b.y ?? b.st.y));
    for (const m of above) {
      if (m.st) drawSprite(structureSprite(m.st, m.i, season), m.st.x, m.st.y + m.st.h / 2);
      else drawSprite(mountainSprite(m.kind, m.v, season), m.x, m.y, m.w, m.h);
    }
    ctx.globalAlpha = 1;
    // names of places you have heard of (on this map), written over the clouds
    const f = fogOf(s);
    ctx.font = `700 ${Math.round(18 / Math.max(0.6, zoom))}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [id, n] of Object.entries(NODES)) {
      if (!s.nodes[id]?.known || s.nodes[id]?.visited || mapOf(id) !== s.world.map) continue;
      const [lx, ly] = n.label || n.at || [];
      if (lx === undefined || lx < x0 - 200 || lx > x1 + 200 || ly < y0 - 100 || ly > y1 + 100) continue;
      if (f.bits[idxOf(colOf(lx), rowOf(ly))]) continue;
      ctx.fillStyle = 'rgba(80,72,62,0.55)';
      ctx.fillText(n.name, lx, ly);
      ctx.fillStyle = 'rgba(168,50,42,0.5)';
      ctx.fillText('？', lx, ly + 22 / Math.max(0.6, zoom));
    }
  }

  // (0.24) the region's own air (as the 3D view has it), eased in and out as you cross from one to the next
  const air = { tint: [1, 1, 1], amount: 0, dim: 1 };
  function regionAir(dt) {
    const m = moodOf(s.player.loc);
    const k = Math.min(1, dt * 0.8);
    for (let i = 0; i < 3; i++) air.tint[i] += ((m.amount ? m.tint[i] : air.tint[i]) - air.tint[i]) * k;
    air.amount += (m.amount - air.amount) * k;
    air.dim += ((m.dim ?? 1) - air.dim) * k;
    return m.motes;
  }

  function drawScreenFx(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const motes = regionAir(dt);
    // the air over the whole picture: a gentle cast of its colour (multiplied, so the darks stay dark),
    // dimmer where it is dim, and its colour gathering round the edges like a mist
    if (air.amount > 0.01 || air.dim < 0.99) {
      const a = Math.min(1, air.amount * 0.55);
      const d = Math.min(1, air.dim);
      const c = air.tint.map((v) => Math.round((1 - a + v * a) * d * 255));
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      const tint = air.tint.map((v) => Math.round(v * 255));
      const mist = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72);
      mist.addColorStop(0, rgba(tint, 0));
      mist.addColorStop(1, rgba(tint, Math.min(0.4, air.amount * 0.45)));
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, W, H);
    }
    // rain or snow when the weather brings it; else the region's own motes, or the season's petals and leaves
    const [fall, count] = fallOf(s, season);
    const wet = fall === 'rain' || fall === 'storm' || fall === 'snow' || fall === 'sand' || fall === 'blizzard';
    const kind = wet ? fall : motes || fall;
    if (!reduce && kind) {
      if (particleKind !== kind) {
        particleKind = kind;
        particles = makeParticles(kind, stream(5), W, H, kind === motes ? 26 : count);
      }
      drawParticles(ctx, kind, particles, W, H, dt * 1000, t * 1000, false);
    }
    drawSkyVeil(ctx, s, W, H, t, worldToScreen);
    if (!grainPattern) {
      const gc = document.createElement('canvas');
      gc.width = gc.height = 128;
      const g = gc.getContext('2d');
      const r = stream(9);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(80,60,30,0.05)' : 'rgba(255,255,255,0.06)';
        g.fillRect(r() * 128, r() * 128, 1, 1);
      }
      grainPattern = ctx.createPattern(gc, 'repeat');
    }
    ctx.fillStyle = grainPattern;
    ctx.fillRect(0, 0, W, H);
    // a soft vignette, like the edge of a scroll
    const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(60,48,30,0)');
    v.addColorStop(1, 'rgba(60,48,30,0.16)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }

  return {
    /** The time it draws by (the sound of what it shows keeps to it: audio/director.js). */
    clock: () => t,
    setState(next) {
      s = next;
      if (s) {
        E.ensureWorld(s);
        lastPos = null;
        fogFor = null;
        if (W > 1) {
          followCamera(0, true);
        }
      }
    },
    resize,
    start() {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    /** Draw once now (for a still frame, e.g. reduced motion). */
    redraw() {
      if (s) draw(0, true);
    },
    screenToWorld,
    worldToScreen,
    get zoom() {
      return zoom;
    },
    setZoom(z) {
      zoom = Math.max(0.45, Math.min(1.5, z));
      ownZoom = true;
      farZoomFrom = null;
    },
    setHighlight(tg) {
      highlight = tg;
    },
    markTap(x, y) {
      tapMark = { x, y, t };
    },
    snap() {
      if (s) followCamera(0, true);
    },
  };
}

// ── the whole map, small ──

/** Paint the entire world at a small scale (for the map and the minimap). */
export function paintWorldThumb(season, scale = 0.12) {
  const c = document.createElement('canvas');
  c.width = Math.round(WORLD_W * scale);
  c.height = Math.round(WORLD_H * scale);
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  const g = world();
  // ((2.2) 海市 is sea on the map: the night its stones come up is not a night a map is drawn on)
  paintGround(ctx, 0, 0, WORLD_W, WORLD_H, season, 0, g.sunk);
  // mountains as little inked peaks
  for (const m of [...g.mountains].sort((a, b) => a.y - b.y)) {
    const w = m.w * 0.8;
    const h = Math.min(m.h * 0.7, w * 0.8);
    ctx.fillStyle = rgba(INK, 0.38);
    ctx.beginPath();
    ctx.moveTo(m.x - w / 2, m.y);
    ctx.quadraticCurveTo(m.x - w * 0.1, m.y - h * 0.9, m.x, m.y - h);
    ctx.quadraticCurveTo(m.x + w * 0.1, m.y - h * 0.9, m.x + w / 2, m.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.6);
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  for (const d of g.decor) {
    if (d.kind === 'tuft' || d.kind === 'reed' || d.kind === 'bones' || d.kind === 'sword') continue;
    ctx.fillStyle = rgba(INK, d.kind === 'rock' ? 0.25 : 0.3);
    ctx.beginPath();
    ctx.arc(d.x, d.y - 10, d.kind === 'bush' ? 8 : 14, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const st of STRUCTURES) {
    if (!st.sprite || st.block === false) continue;
    ctx.fillStyle = rgba([150, 60, 46], 0.85);
    ctx.fillRect(st.x - st.w / 2, st.y - st.h / 2, st.w, st.h);
  }
  return c;
}

/**
 * (2.2) The sea painted over the cells a mask holds (海市's stones), as the ground round them is painted (pixels per
 * world unit: res), to lay over them: a cell's width more all round, and soft at that edge, so nothing of them shows.
 * Returns the picture and where it lies: { c, x0, y0, w, h }.
 */
function seaOver(mask, season, res) {
  const grown = new Uint8Array(mask.length);
  let i0 = COLS;
  let i1 = -1;
  let j0 = ROWS;
  let j1 = -1;
  for (let k = 0; k < mask.length; k++) {
    if (!mask[k]) continue;
    const i = k % COLS;
    const j = (k - i) / COLS;
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const a = i + di;
        const b = j + dj;
        if (a >= 0 && a < COLS && b >= 0 && b < ROWS) grown[b * COLS + a] = 1;
      }
    }
    i0 = Math.min(i0, i - 2);
    i1 = Math.max(i1, i + 2);
    j0 = Math.min(j0, j - 2);
    j1 = Math.max(j1, j + 2);
  }
  const x0 = Math.max(0, i0) * CELL;
  const y0 = Math.max(0, j0) * CELL;
  const x1 = (Math.min(COLS - 1, i1) + 1) * CELL;
  const y1 = (Math.min(ROWS - 1, j1) + 1) * CELL;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round((x1 - x0) * res));
  c.height = Math.max(1, Math.round((y1 - y0) * res));
  const ctx = c.getContext('2d');
  ctx.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
  paintGround(ctx, x0, y0, x1, y1, season, 1, grown);
  // keep only the grown cells, the outer half of the ring fading out (a pixel a cell, drawn large and smooth)
  const m = document.createElement('canvas');
  m.width = COLS;
  m.height = ROWS;
  const mc = m.getContext('2d');
  mc.fillStyle = '#000';
  for (let k = 0; k < grown.length; k++) if (grown[k]) mc.fillRect(k % COLS, (k - (k % COLS)) / COLS, 1, 1);
  ctx.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(m, 0, 0, COLS * CELL, ROWS * CELL);
  ctx.globalCompositeOperation = 'source-over';
  return { c, x0, y0, w: x1 - x0, h: y1 - y0 };
}
