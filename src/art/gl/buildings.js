// Every building in the world, built in three dimensions from the same
// plans the flat map paints: stone platforms, timber-framed plaster walls,
// red pillars, curved tile roofs with upturned eaves, painted doors, lattice
// windows and name boards; the market's walls and gates; the bridges and
// piers. All of it is one still mesh with an ink outline.

import * as THREE from './three.js';
import { CELL, T, MARKET_WALL, WALL_LOOK, BUILD_PALETTE, SECT } from '../../world/geo.js';
import { world, idxOf, colOf, rowOf, hash2 } from '../../world/terrain.js';
import { STRUCTURES } from '../../world/places.js';
import { heights, heightAt, waterAt } from '../../world/height.js';
import { stream } from '../../core/rng.js';
import { Kit, K, roof, pieces } from './kit.js';
import { createDecals } from './decals.js';
import { boardOf, clothOf } from '../plaques.js';
import { GLSL_COMMON, GLSL_LIGHT } from './env.js';
import { IN_WATER } from './mirror.js';

const C = (r, g, b) => [r / 255, g / 255, b / 255];
const COL = {
  plaster: C(236, 230, 214),
  // the south's (南嶺): bamboo and timber walls gone brown, a thatch dark with damp
  bamboo: C(166, 140, 96),
  thatch: C(140, 122, 84),
  warm: C(218, 190, 140),
  wallCream: C(226, 214, 188),
  wood: C(98, 66, 44),
  red: C(156, 52, 40),
  tile: C(70, 76, 84),
  tile2: C(88, 84, 80),
  tileRed: C(150, 60, 46),
  straw: C(182, 154, 100),
  stone: C(164, 158, 146),
  stoneDark: C(128, 124, 116),
  gold: C(206, 166, 82),
  mud: C(198, 172, 130),
  earth: C(194, 162, 118),
  earthDark: C(160, 128, 90),
  bronze: C(86, 120, 104),
  canvas: C(156, 126, 90),
  ink: C(46, 42, 38),
  water: C(30, 34, 40),
  // the north's (北原): logs gone grey, planks, felt, rope, mine timber, iron, the black stone of 不周山
  log: C(150, 118, 84),
  logDark: C(118, 90, 62),
  plank: C(92, 76, 62),
  felt: C(222, 216, 202),
  feltRoof: C(206, 200, 188),
  rope: C(126, 96, 64),
  timber: C(112, 84, 58),
  iron: C(66, 68, 72),
  blackstone: C(50, 50, 58),
  // 天傾 (3.0): the same stone, in the light of the eye
  basalt: C(78, 76, 88),
  slab: C(124, 120, 126),
};

const VERT = /* glsl */ `
attribute vec3 aCol;
attribute vec2 aUv;
attribute float aKind;
varying vec3 vCol;
varying vec3 vNor;
varying vec3 vPos;
varying vec2 vUv;
varying float vKind;
void main() {
  vCol = aCol;
  vNor = normal;
  vPos = position;
  vUv = aUv;
  vKind = aKind;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;

const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHT}
uniform float uSnow;
uniform float uClipY;
varying vec3 vCol;
varying vec3 vNor;
varying vec3 vPos;
varying vec2 vUv;
varying float vKind;
void main() {
  if (vPos.y < uClipY) discard;
  vec3 col = vCol;
  vec3 n = normalize(vNor);
  int k = int(vKind + 0.5);
  if (k == 1) {
    // plaster between timber posts, a beam along the top, a dark plinth
    float pu = min(fract(vUv.x), 1.0 - fract(vUv.x));
    float aa = fwidth(vUv.x) * 1.2;
    float post = 1.0 - smoothstep(0.045, 0.045 + aa, pu);
    float beam = smoothstep(0.86, 0.87, vUv.y) + (1.0 - smoothstep(0.07, 0.08, vUv.y));
    col = mix(col, vec3(0.36, 0.25, 0.17), clamp(max(post, beam), 0.0, 1.0));
    col *= 0.94 + 0.08 * vnoise(vPos.xz * 0.2 + vPos.y * 0.3);
  } else if (k == 2) {
    // rows of tiles running down the slope
    float g = abs(fract(vUv.x / 2.8) - 0.5);
    col *= 0.78 + 0.3 * smoothstep(0.06, 0.28, g);
    col *= 0.92 + 0.12 * vUv.y / 7.0;
  } else if (k == 3) {
    col *= 0.8 + 0.28 * vnoise(vec2(vUv.x * 0.9 + vPos.y * 0.2, vPos.y * 1.6));
  } else if (k == 4) {
    vec2 b = vec2(vPos.x / 7.0 + vPos.z / 7.0 + floor(vPos.y / 3.6) * 0.5, vPos.y / 3.6);
    vec2 f = abs(fract(b) - 0.5);
    float joint = smoothstep(0.43, 0.48, max(f.x, f.y));
    col *= 0.9 - joint * 0.16 + (hash12(floor(b)) - 0.5) * 0.12;
  } else if (k == 5) {
    col *= 0.88 + 0.14 * vnoise(vec2(vUv.x * 0.5, vUv.y * 1.5));
  } else if (k == 6) {
    col *= 0.92 + 0.1 * vnoise(vPos.xz * 0.4);
  } else if (k == 7) {
    // rammed earth: the layers it was beaten in, weathered unevenly
    float layer = abs(fract(vPos.y / 4.6) - 0.5);
    col *= 0.9 + 0.08 * smoothstep(0.32, 0.48, layer) + 0.1 * (vnoise(vec2(vPos.x + vPos.z, vPos.y * 3.0) * 0.18) - 0.5);
  }
  // snow settles on whatever faces the sky
  col = mix(col, vec3(0.95, 0.95, 0.97), uSnow * smoothstep(0.5, 0.85, n.y) * (k == 2 || k == 3 ? 0.92 : 0.7));
  // (a bridge's planks, the deck of a landing: as good as ground to whoever casts a shadow on them)
  col = paintLight(col, n, vPos, k == 5 && n.y > 0.92 ? 0.0 : vPos.y - groundAt(vPos.xz));
  if (inTheWay(vPos) > 0.5) discard;
  float seen = seenAt(vPos.xz);
  col = mix(mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 0.3) * 0.95 + 0.04, col, seen);
  gl_FragColor = vec4(haze(col, vPos), 1.0);
}
`;

const HULL_VERT = /* glsl */ `
varying vec3 vPos;
void main() {
  vPos = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;

const HULL_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHT}
varying vec3 vPos;
void main() {
  if (inTheWay(vPos) > 0.5) discard;
  float seen = seenAt(vPos.xz);
  vec3 ink = mix(vec3(0.55, 0.54, 0.52), vec3(0.14, 0.13, 0.12), seen);
#ifdef FX
  ink *= 1.0 - 0.6 * uDark;
#endif
  gl_FragColor = vec4(haze(ink, vPos), 1.0);
}
`;

const DECAL_VERT = /* glsl */ `
attribute vec2 aUv;
attribute float aGlow;
varying vec2 vUv;
varying float vGlow;
varying vec3 vPos;
void main() {
  vUv = aUv;
  vGlow = aGlow;
  vPos = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;

const DECAL_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHT}
uniform sampler2D uDecals;
uniform float uClipY;
varying vec2 vUv;
varying float vGlow;
varying vec3 vPos;
void main() {
  if (vPos.y < uClipY) discard;
  vec4 c = texture2D(uDecals, vUv);
  if (c.a < 0.5) discard;
  if (inTheWay(vPos) > 0.5) discard;
#ifdef FX
  vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
  if (dot(n, uCam - vPos) < 0.0) n = -n;
  vec3 col = paintLight(c.rgb, n, vPos, vPos.y - groundAt(vPos.xz));
  // lit windows and lanterns after dark: brighter than the paper, so that they shine
  col = mix(col, (c.rgb * vec3(1.25, 0.95, 0.6) + vec3(0.35, 0.2, 0.05)) * 1.5, vGlow * uDark);
#else
  vec3 col = c.rgb * (uAmbient + uSunColor * 0.85);
  // lit windows and lanterns after dark
  col = mix(col, c.rgb * vec3(1.25, 0.95, 0.6) + vec3(0.35, 0.2, 0.05), vGlow * uDark);
#endif
  float seen = seenAt(vPos.xz);
  col = mix(mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 0.3) * 0.95 + 0.04, col, seen);
  gl_FragColor = vec4(haze(col, vPos), 1.0);
}
`;

// ── the builders: one per kind of building, in its own frame (front = +z) ──

function platform(kit, w, d, h, col = COL.stone) {
  kit.box(0, 0, 0, w, h, d, col, K.STONE);
}

function walls(kit, y, w, d, h, col = COL.plaster, pillar = 18, z = 0) {
  kit.box(0, y, z, w, h, d, col, K.WALL, { pillar, top: false });
}

function posts(kit, xs, z, y, h, col = COL.red, r = 1.5) {
  for (const x of xs) kit.cylinder(x, y, z, r, h, col, K.WOOD, 8);
}

function spread(n, half) {
  return Array.from({ length: n }, (_, k) => -half + (2 * half * k) / (n - 1));
}

function steps(kit, w, h, depth, z) {
  const n = Math.max(2, Math.round(h / 2));
  for (let k = 0; k < n; k++) kit.box(0, 0, z + depth / 2 - ((k + 0.5) * depth) / n, w, ((k + 1) * h) / n, depth / n, COL.stone, K.STONE, { hull: k === 0 });
}

// the lacquer of a name board: black for most, red, a temple's, a great hall's
const LACQUER = { black: [40, 36, 34], red: [120, 30, 24], brown: [90, 40, 30], blue: [40, 50, 70] };

/**
 * (3.1) The board with the house's name (plaques.js; none: nothing). A real one hangs up under the eaves, where the roof
 * would hide it from above: here it is hung out at their very edge, leaning back a little, to be read from where the camera
 * stands. eave: how high they are, as drawn (o.up: the board's foot so much above them); z: how far out; h: how tall it is;
 * max: as wide as it may be.
 */
function board(kit, dc, st, { eave, z, h = 9, up = -2.6, lean = 0.34, lacquer = 'black', max = Infinity, back = false }) {
  const words = boardOf(st);
  if (!words) return;
  const n = [...words].length;
  const tall = Math.min(h, max / (n * 0.86 + 0.5));
  const wide = tall * (n * 0.86 + 0.5);
  const bg = LACQUER[lacquer];
  // (its own measures: what makes walls and doors taller is not for the letters)
  const keep = [kit.oy, kit.low, kit.tall];
  [kit.oy, kit.low, kit.tall] = [kit.up(eave) + up, 0, 1];
  const face = kit.slab(0, 0, z, wide, tall, 1.3, lean, bg.map((v) => v / 255), K.WOOD);
  const rect = dc.plaque(st.gate ? () => boardOf(st) : words, wide, tall, bg);
  kit.card(rect, ...face);
  // (and on its other side, for whoever comes from there)
  if (back) kit.card(rect, ...face.map(([x, y, zz]) => [-x, y, zz - 1.8]));
  [kit.oy, kit.low, kit.tall] = keep;
}

export const BUILD = {
  house(kit, dc, st, rnd) {
    const w = st.w - 4;
    const d = st.h - 4;
    platform(kit, w + 4, d + 4, 2);
    walls(kit, 2, w, d, 24);
    kit.decal(dc.door(15, 17), rnd() < 0.5 ? 0 : -w * 0.18, 2, d / 2 + 0.25, 15, 17);
    if (w > 54) kit.decal(dc.window(9, 8), w * 0.27, 11, d / 2 + 0.25, 9, 8, 1);
    roof(kit, { w, d, y: 26, rise: d * 0.42 + 5, over: 6, col: rnd() < 0.5 ? COL.tile : COL.tile2, gable: rnd() < 0.55, lift: 3 });
  },
  shop(kit, dc, st, rnd) {
    BUILD.house(kit, dc, st, rnd);
    const w = st.w - 4;
    const d = st.h - 4;
    board(kit, dc, st, { eave: 26, z: d / 2 + 6.6, h: 8.5 });
    kit.beam([w / 2 + 6, 0, d / 2 + 2], [w / 2 + 6, 44, d / 2 + 2], 1.6, COL.wood);
    kit.beam([w / 2 + 6, 42, d / 2 + 2], [w / 2 - 2, 42, d / 2 + 2], 1.2, COL.wood);
    kit.decal(dc.banner(clothOf(st), 7, 18), w / 2 + 2, 23, d / 2 + 2.4, 7, 18);
  },
  mansion(kit, dc, st) {
    const W = st.w;
    const D = st.h;
    const gw = W * 0.4;
    const th = 4;
    // the courtyard wall, broken at the front by the gatehouse
    const seg = (x0, x1, z0, z1) => {
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      kit.box(cx, 0, cz, Math.abs(x1 - x0) || th, 16, Math.abs(z1 - z0) || th, COL.wallCream, K.WALL, { pillar: 0, top: false });
      kit.box(cx, 16, cz, (Math.abs(x1 - x0) || th) + 3, 2.6, (Math.abs(z1 - z0) || th) + 3, COL.tile, K.TILE);
    };
    seg(-W / 2, -gw / 2, D / 2 - th / 2, D / 2 - th / 2);
    seg(gw / 2, W / 2, D / 2 - th / 2, D / 2 - th / 2);
    seg(-W / 2, W / 2, -D / 2 + th / 2, -D / 2 + th / 2);
    seg(-W / 2 + th / 2, -W / 2 + th / 2, -D / 2, D / 2);
    seg(W / 2 - th / 2, W / 2 - th / 2, -D / 2, D / 2);
    // the main hall behind
    const hw = W * 0.64;
    const hd = D * 0.36;
    const hz = -D * 0.2;
    kit.box(0, 0, hz, hw + 8, 4, hd + 12, COL.stone, K.STONE);
    walls(kit, 4, hw, hd, 26, COL.plaster, 16, hz);
    posts(kit, spread(6, hw / 2 - 2), hz + hd / 2 + 4, 4, 26);
    kit.decal(dc.door(18, 20, [150, 48, 36]), 0, 4, hz + hd / 2 + 0.25, 18, 20);
    for (const s of [-1, 1]) kit.decal(dc.window(10, 10), s * hw * 0.3, 12, hz + hd / 2 + 0.25, 10, 10, 1);
    roofAt(kit, 0, hz, { w: hw, d: hd + 8, y: 30, rise: hd * 0.5 + 10, over: 6, col: COL.tile, lift: 6, ornament: COL.gold });
    // the gatehouse in front
    const gd = 16;
    const gz = D / 2 - gd / 2 - 2;
    kit.box(0, 0, gz, gw + 6, 4, gd + 6, COL.stone, K.STONE);
    walls(kit, 4, gw, gd, 24, COL.plaster, 12, gz);
    posts(kit, [-gw / 2 + 2, -9, 9, gw / 2 - 2], gz + gd / 2 + 1.5, 4, 24);
    kit.decal(dc.door(20, 19, [150, 48, 36]), 0, 4, gz + gd / 2 + 0.3, 20, 19);
    board(kit, dc, st, { eave: 28, z: gz + gd / 2 + 6.6, h: 9.5 });
    for (const s of [-1, 1]) kit.decal(dc.lantern(), s * 12, 16, gz + gd / 2 + 2.2, 4, 6, 1);
    roofAt(kit, 0, gz, { w: gw, d: gd, y: 28, rise: 13, over: 6, col: COL.tile, lift: 5, ornament: COL.gold });
  },
  teahouse(kit, dc, st) {
    const w = st.w - 4;
    const d = st.h - 4;
    platform(kit, w + 4, d + 4, 2);
    walls(kit, 2, w, d, 22, COL.plaster, 14);
    posts(kit, spread(5, w / 2 - 1), d / 2 + 1.5, 2, 22);
    kit.decal(dc.door(17, 17), 0, 2, d / 2 + 0.25, 17, 17);
    for (const s of [-1, 1]) kit.decal(dc.window(11, 9), s * w * 0.3, 10, d / 2 + 0.25, 11, 9, 1);
    roofAt(kit, 0, 0, { w: w + 2, d: d + 2, y: 24, rise: 7, over: 7, col: COL.tile, lift: 4 });
    const uw = w * 0.76;
    const ud = d * 0.7;
    walls(kit, 29, uw, ud, 18, COL.plaster, 12);
    for (const x of spread(3, uw * 0.3)) kit.decal(dc.window(9, 8), x, 34, ud / 2 + 0.25, 9, 8, 1);
    board(kit, dc, st, { eave: 24, z: d / 2 + 8.6, h: 9 });
    for (const s of [-1, 1]) kit.decal(dc.lantern(), s * (w / 2 - 3), 15, d / 2 + 6, 4, 6, 1);
    roofAt(kit, 0, 0, { w: uw, d: ud, y: 47, rise: ud * 0.5 + 6, over: 7, col: COL.tile, lift: 6, ornament: COL.gold });
  },
  auction(kit, dc, st) {
    platform(kit, st.w, st.h, 6);
    let y = 6;
    let w = st.w - 8;
    let d = st.h - 10;
    for (let k = 0; k < 3; k++) {
      const h = k ? 17 : 24;
      walls(kit, y, w, d, h, COL.plaster, 14);
      posts(kit, spread(6, w / 2 - 1), d / 2 + 1.4, y, h);
      if (!k) {
        kit.decal(dc.door(21, 20, [150, 46, 36]), 0, y, d / 2 + 0.25, 21, 20);
        board(kit, dc, st, { eave: y + h, z: d / 2 + 6.6, h: 10, lacquer: 'red' });
        for (const s of [-1, 1]) kit.decal(dc.lantern(), s * (w / 2 - 4), y + 12, d / 2 + 3, 4, 6, 1);
      } else for (const x of spread(4, w * 0.36)) kit.decal(dc.window(8, 8), x, y + 5, d / 2 + 0.25, 8, 8, 1);
      const last = k === 2;
      roofAt(kit, 0, 0, { w, d, y: y + h, rise: last ? d * 0.55 + 8 : 7, over: last ? 7 : 6, col: COL.tile, lift: last ? 7 : 4, ornament: last ? COL.gold : null });
      y += h + 6;
      w *= 0.82;
      d *= 0.82;
    }
  },
  farmhouse(kit, dc, st) {
    const w = st.w - 6;
    const d = st.h - 6;
    walls(kit, 0, w, d, 18, COL.mud, 0);
    kit.decal(dc.door(12, 14), -w * 0.18, 0, d / 2 + 0.25, 12, 14);
    kit.decal(dc.window(8, 6), w * 0.2, 7, d / 2 + 0.25, 8, 6, 1);
    roofAt(kit, 0, 0, { w: w + 2, d, y: 18, rise: d * 0.62, over: 7, col: COL.straw, kind: K.STRAW, gable: true, lift: 1 });
    // a little fence
    for (let x = -w / 2 - 22; x <= -w / 2 - 4; x += 6) kit.beam([x, 0, d / 2 + 8], [x, 9, d / 2 + 8], 1.1, COL.wood);
    kit.beam([-w / 2 - 23, 6, d / 2 + 8], [-w / 2 - 3, 6, d / 2 + 8], 0.9, COL.wood);
  },
  hut(kit, dc, st) {
    BUILD.farmhouse(kit, dc, st);
  },
  shrine_small(kit, dc, st) {
    platform(kit, st.w - 8, st.h - 6, 3);
    walls(kit, 3, st.w - 18, st.h - 14, 13, COL.wallCream, 0);
    kit.decal(dc.door(9, 10, [70, 46, 34]), 0, 3, (st.h - 14) / 2 + 0.25, 9, 10);
    roofAt(kit, 0, 0, { w: st.w - 16, d: st.h - 12, y: 16, rise: 9, over: 5, col: COL.tileRed, lift: 4 });
    kit.cylinder(0, 0, st.h / 2 + 3, 2.6, 5, COL.ink, K.PLAIN, 8);
  },
  shrine(kit, dc, st) {
    const w = st.w - 12;
    const d = st.h - 10;
    platform(kit, st.w - 4, st.h - 2, 4);
    walls(kit, 4, w, d, 20, C(206, 192, 168), 0);
    posts(kit, spread(3, w / 2 - 1), d / 2 + 1.4, 4, 20, C(150, 72, 58));
    kit.decal(dc.door(16, 15, [70, 46, 34]), 0, 4, d / 2 + 0.25, 16, 15);
    board(kit, dc, st, { eave: 24, z: d / 2 + 7.6, h: 8.5, lacquer: 'brown' });
    roofAt(kit, 0, 0, { w: w + 4, d: d + 2, y: 24, rise: d * 0.5 + 6, over: 6, col: COL.tileRed, lift: 7 });
  },
  hall(kit, dc, st) {
    const w = st.w - 12;
    const d = st.h - 16;
    platform(kit, st.w, st.h - 4, 6);
    steps(kit, 20, 6, 8, st.h / 2 + 2);
    walls(kit, 6, w, d, 30, COL.warm, 18);
    posts(kit, spread(6, w / 2 - 1), d / 2 + 4, 6, 30);
    kit.decal(dc.door(21, 22, [140, 46, 34]), 0, 6, d / 2 + 0.25, 21, 22);
    for (const s of [-1, 1]) kit.decal(dc.window(11, 11), s * w * 0.3, 15, d / 2 + 0.25, 11, 11, 1);
    board(kit, dc, st, { eave: 36, z: d / 2 + 12.6, h: 10 });
    roofAt(kit, 0, 0, { w: w + 2, d: d + 8, y: 36, rise: d * 0.55 + 12, over: 8, col: COL.tile, lift: 8, ornament: COL.gold });
  },
  bighall(kit, dc, st) {
    const w = st.w - 10;
    const d = st.h - 14;
    platform(kit, st.w + 8, st.h, 10);
    steps(kit, 30, 10, 14, st.h / 2 + 5);
    walls(kit, 10, w, d, 30, C(224, 198, 152), 16);
    posts(kit, spread(8, w / 2 - 1), d / 2 + 4, 10, 30);
    kit.decal(dc.door(26, 24, [150, 42, 32]), 0, 10, d / 2 + 0.25, 26, 24);
    for (const x of [-w * 0.3, -w * 0.16, w * 0.16, w * 0.3]) kit.decal(dc.window(10, 12), x, 18, d / 2 + 0.25, 10, 12, 1);
    roofAt(kit, 0, 0, { w: w + 4, d: d + 8, y: 40, rise: 9, over: 9, col: COL.tile, lift: 6 });
    const uw = w * 0.72;
    const ud = d * 0.66;
    walls(kit, 47, uw, ud, 18, C(224, 198, 152), 14);
    posts(kit, spread(6, uw / 2 - 1), ud / 2 + 1.4, 47, 18);
    // (between its two roofs, standing on the lower one)
    board(kit, dc, st, { eave: 47, up: -1, z: ud / 2 + 5.5, h: 12, lean: 0.26, lacquer: 'blue' });
    roofAt(kit, 0, 0, { w: uw, d: ud, y: 65, rise: ud * 0.6 + 12, over: 9, col: COL.tile, lift: 10, ornament: COL.gold });
  },
  pagoda(kit, dc, st) {
    platform(kit, st.w + 10, st.w + 10, 5);
    let y = 5;
    let r = st.w * 0.4;
    for (let k = 0; k < 7; k++) {
      const h = k ? 14 : 20;
      kit.cylinder(0, y, 0, r, h, C(232, 224, 206), K.PLAIN, 8);
      if (!k) kit.decal(dc.door(9, 12, [120, 44, 34]), 0, y, r * 0.93 + 0.3, 9, 12);
      else kit.decal(dc.window(4, 5), 0, y + 4, r * 0.93 + 0.3, 4, 5, 1);
      const top = k === 6;
      roofAt(kit, 0, 0, { w: r * 2, d: r * 2, y: y + h, rise: top ? 18 : 3.5, over: r * 0.18 + 3, col: C(112, 122, 120), lift: 4, sides: 8, finial: top, ornament: COL.gold });
      y += h + 3.5;
      r *= 0.88;
    }
  },
  tower(kit, dc, st) {
    kit.box(0, 0, 0, st.w + 6, 26, st.h + 6, COL.stoneDark, K.STONE);
    walls(kit, 26, st.w - 4, st.h - 4, 14, COL.plaster, 0);
    kit.decal(dc.window(8, 7), 0, 30, (st.h - 4) / 2 + 0.25, 8, 7, 1);
    roofAt(kit, 0, 0, { w: st.w - 4, d: st.h - 4, y: 40, rise: 12, over: 6, col: COL.tile, lift: 5 });
  },
  /** (3.1) A palace's own (天衍城's 午門): a red terrace across the way, a deep gateway through it, a hall on top of it. */
  palace_tower(kit, dc, st) {
    const OPEN = 21; // half of what one walks through
    const PIER = 30;
    const D = 30;
    const [LOW, TOP] = [46, 57];
    const wall = C(156, 62, 48);
    const W = (OPEN + PIER) * 2;
    for (const s of [-1, 1]) {
      const x = s * (OPEN + PIER / 2);
      // (its foot far down: it stands where the stair comes up out of the rock)
      kit.box(x, -24, 0, PIER, 31, D + 4, COL.stone, K.STONE);
      kit.box(x, 7, 0, PIER, TOP - 7, D, wall, K.CLOTH, { top: false });
      // the door's two leaves, folded back against the walls of the gateway
      kit.box(s * (OPEN - 1), 0, -4, 1.6, LOW - 2, 17, C(124, 38, 30), K.WOOD);
      kit.decal(dc.lantern(5, 8), s * (OPEN + 7), 30, D / 2 + 2.4, 5, 8, 1);
    }
    kit.box(0, LOW, 0, OPEN * 2, TOP - LOW, D, wall, K.CLOTH, { top: false, bottom: true });
    // white stone round the gateway, and along the terrace's edge
    for (const s of [-1, 1]) kit.box(s * (OPEN + 1.2), 7, D / 2 + 0.5, 2.4, LOW - 5, 1, COL.stone, K.PLAIN, { hull: false });
    kit.box(0, LOW - 0.6, D / 2 + 0.5, OPEN * 2 + 4.8, 2.6, 1, COL.stone, K.PLAIN, { hull: false });
    kit.box(0, TOP, 0, W + 3, 2.4, D + 5, COL.stone, K.STONE);
    for (const x of spread(9, W / 2)) kit.box(x, TOP + 2.4, D / 2 + 1.4, 2, 4.4, 2, COL.stone, K.STONE, { hull: false });
    kit.box(0, TOP + 5, D / 2 + 1.4, W, 1.3, 1.3, COL.stone, K.STONE, { hull: false });
    // the hall
    const [w, d, y] = [W - 24, 17, TOP + 2.4];
    walls(kit, y, w, d, 13, COL.plaster, 11);
    posts(kit, spread(6, w / 2 - 1), d / 2 + 1.4, y, 13);
    for (const x of spread(4, w * 0.3)) kit.decal(dc.window(8, 8), x, y + 3, d / 2 + 0.25, 8, 8, 1);
    roofAt(kit, 0, 0, { w, d: d + 2, y: y + 13, rise: 12, over: 7, col: COL.tile, lift: 7, ornament: COL.gold });
    board(kit, dc, st, { eave: y + 13, z: d / 2 + 8.6, h: 10.5, lacquer: 'blue' });
  },
  well(kit) {
    kit.cylinder(0, 0, 0, 11, 6, COL.stone, K.STONE, 12);
    kit.cylinder(0, 5.4, 0, 8.6, 0.8, COL.water, K.PLAIN, 12, false);
    for (const s of [-1, 1]) kit.beam([s * 11, 4, 0], [s * 10, 26, 0], 1.5, COL.wood);
    kit.beam([-13, 25, 0], [13, 25, 0], 1.6, COL.wood);
    kit.box(2, 12, 0, 4, 4, 4, COL.wood, K.WOOD);
  },
  tent(kit, dc, st) {
    const w = st.w * 0.84;
    const d = st.h;
    const hgt = 26;
    const a = [-w / 2, 0, d / 2];
    const b = [w / 2, 0, d / 2];
    const c = [w / 2, 0, -d / 2];
    const e = [-w / 2, 0, -d / 2];
    const ta = [0, hgt, d / 2 + 2];
    const tb = [0, hgt, -d / 2 - 2];
    kit.quad(b, c, tb, ta, COL.canvas, K.CLOTH);
    kit.quad(e, a, ta, tb, COL.canvas, K.CLOTH);
    kit.tri(a, b, ta, C(140, 112, 80), K.CLOTH);
    kit.tri(c, e, tb, C(140, 112, 80), K.CLOTH);
    kit.tri([-6, 0, d / 2 + 0.3], [6, 0, d / 2 + 0.3], [0, 17, d / 2 + 1.4], COL.ink, K.PLAIN);
    kit.hullQuad([b[0] + 1, -0.5, b[2] + 1], [c[0] + 1, -0.5, c[2] - 1], [tb[0], tb[1] + 1, tb[2] - 1], [ta[0], ta[1] + 1, ta[2] + 1]);
    kit.hullQuad([e[0] - 1, -0.5, e[2] - 1], [a[0] - 1, -0.5, a[2] + 1], [ta[0], ta[1] + 1, ta[2] + 1], [tb[0], tb[1] + 1, tb[2] - 1]);
    // drying rack with a pelt, and the fire ring
    const rx = w / 2 + 14;
    for (const s of [-8, 8]) kit.beam([rx + s, 0, 4], [rx + s, 24, 4], 1.2, COL.wood);
    kit.beam([rx - 10, 23, 4], [rx + 10, 23, 4], 1.1, COL.wood);
    kit.box(rx, 9, 4, 14, 13, 1.4, C(140, 110, 80), K.CLOTH);
    for (let k = 0; k < 7; k++) {
      const an = (k / 7) * Math.PI * 2;
      kit.box(-w / 2 - 14 + Math.cos(an) * 6, 0, d / 2 + 4 + Math.sin(an) * 6, 2.6, 2, 2.6, COL.stone, K.STONE, { hull: false });
    }
  },
  stall(kit, dc, st, rnd) {
    const w = st.w;
    const d = st.h;
    kit.box(0, 0, 4, w, 9, d * 0.5, COL.wood, K.WOOD);
    // (the awning higher than anybody's hat, and over the back only: whoever stands at the stall is seen under it, face and all)
    const back = -d / 2 - 13;
    const [front, low, high] = [-2, 47.5, 54];
    for (const sx of [-1, 1]) for (const [z, h] of [[back + 1, high - 0.7], [front - 1, low + 0.2]]) kit.beam([sx * (w / 2 - 1), 0, z], [sx * (w / 2 - 1), h, z], 1.1, COL.wood);
    const cloth = [C(70, 100, 130), C(160, 70, 56), C(190, 170, 120)][Math.floor(rnd() * 3)];
    const fringe = cloth.map((v) => v * 0.78);
    kit.quad([-w / 2 - 3, low, front], [w / 2 + 3, low, front], [w / 2 + 2, high, back - 1], [-w / 2 - 2, high, back - 1], cloth, K.CLOTH);
    for (let k = 0; k < 7; k++) {
      const [x0, x1] = [-w / 2 - 3 + ((w + 6) * k) / 7, -w / 2 - 3 + ((w + 6) * (k + 1)) / 7];
      kit.tri([x0, low, front + 0.1], [(x0 + x1) / 2, low - 4.4, front + 0.5], [x1, low, front + 0.1], k % 2 ? fringe : cloth, K.CLOTH);
    }
    kit.hullQuad([-w / 2 - 4, low - 0.6, front + 1], [w / 2 + 4, low - 0.6, front + 1], [w / 2 + 3, high + 0.6, back - 2], [-w / 2 - 3, high + 0.6, back - 2]);
    for (let k = 0; k < 5; k++) {
      const c = [C(170, 80, 60), C(200, 180, 120), C(90, 120, 90)][k % 3];
      kit.box(-w / 2 + 5 + rnd() * (w - 10), 9, 4 + (rnd() - 0.5) * d * 0.3, 3, 2.4, 3, c, K.PLAIN, { hull: false });
    }
  },
  paifang(kit, dc, st) {
    const span = Math.max(st.w, st.h);
    // (the middle way wide enough for two, however small the gate)
    const mid = Math.max(span * 0.18, 17);
    const xs = [-span / 2, -mid, mid, span / 2];
    // ((3.1) its middle a good deal higher than its sides: the board between its two beams is read over the side roofs, and
    // under its own)
    xs.forEach((x, k) => {
      kit.box(x, 0, 0, 7, 5, 7, COL.stone, K.STONE);
      kit.cylinder(x, 0, 0, 2.2, k % 3 ? 54 : 36, COL.red, K.WOOD, 8);
    });
    const wing = span / 2 - mid;
    for (const s of [-1, 1]) kit.box(s * (mid + wing / 2), 32, 0, wing + 4, 3, 3.2, COL.red, K.WOOD);
    for (const y of [37, 51]) kit.box(0, y, 0, mid * 2 + 7, 3.2, 3.4, COL.red, K.WOOD);
    board(kit, dc, st, { eave: 40.6, up: 0, z: 3, h: 9.6, lean: 0, lacquer: 'blue', max: mid * 2 + 7, back: true });
    for (const s of [-1, 1]) roofAt(kit, s * (mid + wing / 2), 0, { w: wing * 0.94, d: 6, y: 35.5, rise: 6, over: 4, col: COL.tile, lift: 3 });
    roofAt(kit, 0, 0, { w: mid * 2 + 9, d: 7, y: 56, rise: 9, over: 4, col: COL.tile, lift: 4, ornament: COL.gold });
  },
  stonegate(kit, dc, st, rnd) {
    for (const s of [-1, 1]) {
      const x = s * st.w * 0.32;
      const hgt = s < 0 ? 72 : 48;
      kit.box(x, 0, 0, 18, hgt, 14, COL.stoneDark, K.STONE);
      kit.box(x, hgt, 0, 20, 4, 16, COL.stoneDark, K.STONE);
    }
    kit.beam([st.w * 0.32 - 4, 50, 0], [st.w * 0.05, 2, 12], 11, COL.stoneDark, K.STONE);
    for (let k = 0; k < 6; k++) kit.box((rnd() - 0.5) * st.w, 0, (rnd() - 0.3) * 30, 6 + rnd() * 8, 3 + rnd() * 4, 6 + rnd() * 6, COL.stone, K.STONE);
  },
  stele(kit, dc, st) {
    // a name stone on a low plinth, the name cut down its face
    kit.box(0, 0, 0, 22, 5, 12, COL.stone, K.STONE);
    kit.box(0, 5, 0, 15, 34, 5, C(140, 136, 128), K.STONE);
    kit.box(0, 39, 0, 17, 3, 6, COL.stoneDark, K.STONE);
    kit.decal(dc.stele(st.name || '', 10, 28), 0, 8.5, 2.65, 10, 28);
  },
  torii(kit, dc, st) {
    const red = C(166, 62, 46);
    for (const s of [-1, 1]) kit.cylinder(s * st.w * 0.36, 0, 0, 1.8, 36, red, K.WOOD, 8);
    kit.box(0, 34, 0, st.w + 12, 3, 3.4, red, K.WOOD);
    for (const s of [-1, 1]) kit.beam([s * (st.w / 2 + 5), 35.5, 0], [s * (st.w / 2 + 9), 38, 0], 2.6, red);
    kit.box(0, 27, 0, st.w, 2, 2.4, red, K.WOOD);
  },
  boat(kit) {
    kit.box(0, -3, 0, 46, 4, 12, COL.wood, K.WOOD);
    for (const s of [-1, 1]) kit.beam([s * 23, -1, 0], [s * 31, 3, 0], 7, COL.wood);
    kit.quad([-8, 1, 6], [8, 1, 6], [8, 10, 0], [-8, 10, 0], C(60, 50, 40), K.CLOTH);
    kit.quad([8, 1, -6], [-8, 1, -6], [-8, 10, 0], [8, 10, 0], C(60, 50, 40), K.CLOTH);
    kit.beam([-18, 1, 0], [-26, 28, 2], 0.9, COL.wood);
    kit.cylinder(16, 1, 0, 2.4, 8, C(50, 46, 42), K.PLAIN, 6);
    roofAt(kit, 16, 0, { w: 7, d: 7, y: 9, rise: 4, over: 1, col: COL.straw, kind: K.STRAW, sides: 6, lift: 0, finial: false });
  },
  pavilion(kit, dc, st) {
    platform(kit, st.w - 6, st.h - 4, 4);
    const r = Math.min(st.w, st.h) * 0.42;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      kit.cylinder(Math.cos(a) * r, 4, Math.sin(a) * r, 1.8, 26, COL.red, K.WOOD, 8);
      const b = ((k + 1) / 6) * Math.PI * 2 + Math.PI / 6;
      if (k !== 1) kit.beam([Math.cos(a) * r, 11, Math.sin(a) * r], [Math.cos(b) * r, 11, Math.sin(b) * r], 1.4, COL.wood);
    }
    roofAt(kit, 0, 0, { w: r * 2.2, d: r * 2.2, y: 30, rise: 24, over: 8, col: COL.tile, lift: 6, sides: 6, ornament: COL.gold });
  },
  // ── the desert's (西漠) ──
  /** 烽燧: rammed earth in three tapering lifts, a ladder up one side, brushwood on top. */
  beacon(kit, dc, st) {
    const w = st.w;
    kit.box(0, 0, 0, w, 24, w, COL.earth, K.EARTH);
    kit.box(0, 24, 0, w * 0.82, 22, w * 0.82, COL.earth, K.EARTH);
    kit.box(0, 46, 0, w * 0.66, 18, w * 0.66, COL.earth, K.EARTH);
    for (const s of [-1, 1]) kit.beam([-w / 2 - 3, 0, s * 3], [-w * 0.33 - 3, 62, s * 3], 1, COL.wood);
    for (let y = 6; y < 60; y += 7) {
      const t = y / 64;
      const x = -w / 2 - 3 + (w * 0.17) * t;
      kit.beam([x, y, -3], [x, y, 3], 0.7, COL.wood);
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      kit.beam([Math.cos(a) * 3, 64, Math.sin(a) * 3], [Math.cos(a) * 6, 72, Math.sin(a) * 6], 1.1, C(96, 70, 44));
    }
  },
  /** 土房: mud-brick walls, a flat roof with a parapet, beam ends, a rug in the door. */
  adobe(kit, dc, st, rnd) {
    const w = st.w - 2;
    const d = st.h - 2;
    const H = 20;
    kit.box(0, 0, 0, w, H, d, COL.earth, K.EARTH);
    kit.box(0, H, 0, w + 2, 1.5, d + 2, COL.earthDark, K.EARTH, { hull: false });
    for (const [x, z, sx, sz] of [[0, d / 2, w + 2, 2], [0, -d / 2, w + 2, 2], [w / 2, 0, 2, d], [-w / 2, 0, 2, d]]) kit.box(x, H + 1.5, z, sx, 3, sz, COL.earth, K.EARTH, { hull: false });
    for (let x = -w / 2 + 4; x < w / 2 - 2; x += 7) kit.box(x, H - 3, d / 2 + 1.5, 1.6, 1.6, 3, COL.wood, K.WOOD, { hull: false });
    const rug = [C(150, 52, 40), C(60, 92, 120), C(176, 132, 52)][Math.floor(rnd() * 3)];
    kit.box(0, 0, d / 2 + 0.6, 9, 14, 0.8, rug, K.CLOTH, { hull: false });
    if (w > 40) kit.decal(dc.window(5, 5), -w * 0.28, 10, d / 2 + 0.25, 5, 5, 1);
  },
  // ── 北原 (0.23) ──
  /** 木屋: walls of logs laid crosswise at the corners, a steep plank roof (the snow lies on it), a stone chimney, firewood by the wall. */
  cabin(kit, dc, st) {
    const w = st.w - 4;
    const d = st.h - 4;
    const H = 15.6;
    for (let y = 0, k = 0; y < H; y += 2.6, k++) kit.box(0, y, 0, w + (k % 2 ? 2.4 : 0), 2.5, d + (k % 2 ? 0 : 2.4), k % 2 ? COL.log : COL.logDark, K.WOOD, { hull: k === 0 });
    kit.decal(dc.door(11, 12, [70, 50, 36]), -w * 0.18, 0, d / 2 + 1.35, 11, 12);
    kit.decal(dc.window(6, 5), w * 0.2, 7, d / 2 + 1.35, 6, 5, 1);
    roofAt(kit, 0, 0, { w: w + 5, d: d + 3, y: H, rise: d * 0.68, over: 6, col: COL.plank, kind: K.WOOD, gable: true, lift: 0 });
    kit.box(w * 0.26, H, -d * 0.12, 6, d * 0.68 + 6, 6, COL.stone, K.STONE);
    for (let k = 0; k < 4; k++) kit.box(-w / 2 - 6, k * 2.2, 0, 4, 2, 11, COL.logDark, K.WOOD, { hull: false });
  },
  /**
   * (3.0) 石屋, 候門坡's: blocks of what fell off the pillar, three courses, each a little in from the one below, and
   * two slabs for a roof with stones set on them. The door is at its east end, toward the stump: a porch of three
   * stones, light coming out of it; to the south, a slit of a window.
   */
  stonehut(kit, dc, st, rnd) {
    const w = st.w - 14;
    const d = st.h - 6;
    const cx = -5;
    for (let k = 0; k < 3; k++) kit.box(cx, k * 5.2, 0, w - k * 1.8, 5.3, d - k * 1.6, COL.basalt, K.STONE, { hull: k === 0 });
    kit.box(cx, 15.6, 0, w + 6, 3.2, d + 8, COL.slab, K.STONE);
    kit.box(cx - w * 0.12, 18.8, -1.5, w * 0.62, 2.4, d * 0.72, COL.slab, K.STONE);
    for (let k = 0; k < 5; k++) kit.box(cx + (rnd() - 0.5) * w * 0.9, k < 3 ? 18.8 : 21.2, (rnd() - 0.5) * d * (k < 3 ? 0.9 : 0.5), 4 + rnd() * 2, 2.4 + rnd(), 3.6 + rnd() * 2, COL.basalt, K.STONE, { hull: false });
    const px = cx + w / 2;
    kit.box(px + 0.3, 0, 0, 0.8, 11.6, 9, C(214, 140, 74), K.PLAIN, { hull: false });
    for (const s of [-1, 1]) kit.box(px + 6, 0, s * 7, 5, 12, 3.4, COL.basalt, K.STONE);
    kit.box(px + 5, 12, 0, 12, 2.8, 20, COL.slab, K.STONE);
    kit.decal(dc.window(6, 4), cx - w * 0.2, 7, d / 2 + 0.25, 6, 4, 1);
  },
  /**
   * (0.24) 吊腳樓, 南嶺's way: the house up on timber stilts out of the damp, a plank deck along its
   * front with a railing, a ladder down to the ground, plank walls and a steep, deep-eaved thatch.
   * opts: floor height, wall height, how much of the footprint it takes.
   */
  stilt_house(kit, dc, st, rnd, o = {}) {
    const FH = o.fh ?? 12;
    const WH = o.wh ?? 13;
    const w = (st.w - 8) * (o.part ?? 1);
    const d = (st.h - 8) * (o.part ?? 1);
    const zb = -2; // the house sits a little back on its deck
    // the stilts, sunk a little into the slope, and two braces across the front
    for (const fx of [-0.5, 0, 0.5]) {
      for (const fz of [-0.5, 0.5]) kit.beam([fx * (w - 2), -3, zb + fz * (d - 2)], [fx * (w - 2), FH, zb + fz * (d - 2)], 2.2, COL.timber);
    }
    for (const fx of [-0.5, 0, 0.5]) kit.beam([fx * (w - 2), -3, zb + d / 2 + 12], [fx * (w - 2), FH, zb + d / 2 + 12], 1.8, COL.timber);
    for (const sx of [-1, 1]) kit.beam([sx * (w / 2 - 1), 1, zb + d / 2 + 12], [0, FH - 1, zb + d / 2 + 12], 0.9, COL.timber);
    // the deck, running out in front
    const deckD = d + 14;
    kit.box(0, FH, zb + 7, w + 5, 2, deckD, COL.plank, K.WOOD);
    // plank walls
    kit.box(0, FH + 2, zb, w, WH, d, COL.bamboo, K.WOOD, { top: false });
    const front = zb + d / 2 + 0.25;
    kit.decal(dc.door(12, 13, [84, 60, 40]), -w * 0.16, FH + 2, front, 12, 13);
    if (w > 40) kit.decal(dc.window(8, 6), w * 0.24, FH + 7, front, 8, 6, 1);
    // the railing along the deck's front edge
    const zf = zb + 7 + deckD / 2 - 0.8;
    kit.beam([-w / 2 - 2, FH + 6.5, zf], [w / 2 + 2, FH + 6.5, zf], 0.8, COL.timber);
    for (const x of spread(7, w / 2 + 1.5)) if (x > -w / 2 + 8) kit.beam([x, FH + 2, zf], [x, FH + 6.5, zf], 0.6, COL.timber);
    // a ladder down from the deck's left end
    const lx = -w / 2 + 3.5;
    for (const sx of [-2.4, 2.4]) kit.beam([lx + sx, -1, zf + 9], [lx + sx, FH + 2, zf], 0.8, COL.timber);
    for (let k = 1; k <= 4; k++) {
      const t = k / 5;
      kit.beam([lx - 2.4, t * (FH + 2), zf + 9 * (1 - t)], [lx + 2.4, t * (FH + 2), zf + 9 * (1 - t)], 0.6, COL.timber);
    }
    // the thatch: steep, its eaves deep over the deck
    roofAt(kit, 0, zb, { w: w + 4, d: d - 2, y: FH + 2 + WH, rise: d * 0.5 + 3, over: 5, col: COL.thatch, kind: K.STRAW, gable: true, lift: 2 });
    return { FH, WH, w, d, zb };
  },
  stilt_hut(kit, dc, st, rnd) {
    BUILD.stilt_house(kit, dc, st, rnd, { fh: 9, wh: 11 });
  },
  stilt_shop(kit, dc, st, rnd) {
    const { FH, WH, w, d, zb } = BUILD.stilt_house(kit, dc, st, rnd, { wh: 15 });
    board(kit, dc, st, { eave: FH + 2 + WH, z: zb + d / 2 + 4.6, h: 8.5 });
    kit.beam([w / 2 + 6, -1, zb + d / 2 + 8], [w / 2 + 6, FH + WH + 14, zb + d / 2 + 8], 1.4, COL.timber);
    kit.decal(dc.banner(clothOf(st), 7, 18), w / 2 + 2, FH + WH - 4, zb + d / 2 + 8.4, 7, 18);
  },
  /** The headman's: a bigger 吊腳樓 with a second roof over the middle, inside a bamboo fence. */
  stilt_mansion(kit, dc, st, rnd) {
    const { FH, WH, w, d, zb } = BUILD.stilt_house(kit, dc, st, rnd, { fh: 13, wh: 16, part: 0.62 });
    const top = FH + 2 + WH;
    kit.box(0, top + d * 0.3, zb, w * 0.42, 9, d * 0.42, COL.bamboo, K.WOOD, { top: false });
    roofAt(kit, 0, zb, { w: w * 0.42 + 4, d: d * 0.42 + 2, y: top + d * 0.3 + 9, rise: d * 0.32 + 3, over: 7, col: COL.thatch, kind: K.STRAW, gable: true, lift: 3 });
    board(kit, dc, st, { eave: FH + 2 + WH, z: zb + d / 2 + 4.6, h: 9 });
    // the fence round its yard, open in front
    const W = st.w / 2 - 2;
    const D = st.h / 2 - 2;
    const rail = (a, b) => {
      kit.beam([a[0], 7, a[1]], [b[0], 7, b[1]], 0.8, COL.bamboo);
      kit.beam([a[0], 3.5, a[1]], [b[0], 3.5, b[1]], 0.8, COL.bamboo);
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
      for (let k = 0; k <= n; k++) kit.beam([a[0] + ((b[0] - a[0]) * k) / n, -1, a[1] + ((b[1] - a[1]) * k) / n], [a[0] + ((b[0] - a[0]) * k) / n, 9, a[1] + ((b[1] - a[1]) * k) / n], 0.9, COL.bamboo);
    };
    rail([-W, -D], [W, -D]);
    rail([-W, -D], [-W, D]);
    rail([W, -D], [W, D]);
    rail([-W, D], [-W * 0.3, D]);
    rail([W * 0.3, D], [W, D]);
  },
  /** 鐵匠鋪: a log shop with its front opened on the forge (lit at night), an anvil before it. */
  smithy(kit, dc, st) {
    BUILD.cabin(kit, dc, st);
    const w = st.w - 4;
    const d = st.h - 4;
    kit.decal(dc.window(14, 9), -w * 0.06, 2, d / 2 + 1.4, 14, 9, 1);
    kit.box(w * 0.22, 0, d / 2 + 8, 4, 4.4, 4, COL.iron, K.STONE);
    kit.box(w * 0.22, 4.4, d / 2 + 8, 9, 2.4, 4.4, COL.iron, K.STONE);
  },
  /** 氈帳: a drum of felt, a low dome on it, ropes round it, a coloured door-flap, the crown ring of wood. */
  yurt(kit, dc, st, rnd) {
    const r = st.w * 0.46;
    kit.cylinder(0, 0, 0, r, 13, COL.felt, K.CLOTH, 14);
    for (let k = 0; k < 4; k++) kit.cylinder(0, 13 + k * 2.4, 0, r * (1 - k * 0.22) + 1, 2.4, COL.feltRoof, K.CLOTH, 14, k === 0);
    kit.cylinder(0, 22.6, 0, r * 0.2, 2, COL.wood, K.WOOD, 8, false);
    for (const y of [4.5, 9]) kit.cylinder(0, y, 0, r + 0.3, 0.7, COL.rope, K.PLAIN, 14, false);
    const flap = [C(150, 52, 40), C(60, 92, 120), C(176, 132, 52)][Math.floor(rnd() * 3)];
    kit.box(0, 0, r - 0.3, 8, 11, 1.4, flap, K.CLOTH, { hull: false });
  },
  /** 石堆: stones heaped round a pole, lines of cloth strips running from its top down to the ground. */
  cairn(kit, dc, st, rnd) {
    for (let k = 0; k < 5; k++) kit.cylinder(0, k * 4, 0, st.w * 0.44 * (1 - k * 0.17), 4.2, k % 2 ? COL.stone : COL.stoneDark, K.STONE, 9, k === 0);
    kit.beam([0, 18, 0], [0, 48, 0], 1.3, COL.wood);
    const cloth = [C(176, 64, 52), C(70, 110, 150), C(226, 222, 210), C(190, 160, 70), C(80, 130, 90)];
    for (let a = 0; a < 4; a++) {
      const an = (a / 4) * Math.PI * 2 + 0.4 + rnd() * 0.3;
      const ex = Math.cos(an) * st.w * 0.62;
      const ez = Math.sin(an) * st.w * 0.62;
      kit.beam([0, 46, 0], [ex, 4, ez], 0.25, COL.ink, K.PLAIN);
      for (let k = 1; k < 6; k++) {
        const f = k / 6;
        kit.box(ex * f, 46 - 42 * f - 3, ez * f, 2.2, 3.2, 0.5, cloth[(a + k) % 5], K.CLOTH, { hull: false });
      }
    }
  },
  /** 礦口: a frame of rough timber at the way into the mountain, braced, a lantern hung on it. */
  minegate(kit, dc, st) {
    const w = st.w;
    for (const s of [-1, 1]) kit.box(s * (w / 2 - 2), 0, 0, 4, 26, 4, COL.timber, K.WOOD);
    kit.box(0, 26, 0, w + 4, 4, 5, COL.timber, K.WOOD);
    for (const s of [-1, 1]) kit.beam([s * (w / 2 - 2), 18, 0], [s * (w / 2 - 10), 26, 0], 1.4, COL.timber);
    kit.beam([w / 2 - 6, 26, 2], [w / 2 - 6, 21, 2], 0.3, COL.ink, K.PLAIN);
    kit.box(w / 2 - 6, 18, 2, 2.8, 3.4, 2.8, COL.red, K.PLAIN, { hull: false });
  },
  /** 天門: two pillars of black stone and a lintel standing alone; between them a pale shimmer, not the snow behind. */
  skygate(kit, dc, st) {
    const w = st.w;
    for (const s of [-1, 1]) kit.box(s * (w / 2 - 5), 0, 0, 10, 58, 10, COL.blackstone, K.STONE);
    kit.box(0, 58, 0, w + 14, 8, 12, COL.blackstone, K.STONE);
    kit.box(0, 66, 0, w * 0.62, 4, 9, COL.blackstone, K.STONE);
    kit.box(0, 0, 0, w - 20, 57, 0.4, C(200, 214, 240), K.PLAIN, { hull: false });
  },
  /** 關城: a gate of rammed earth with crenellations and an arch, a tiled gate-tower on top. */
  fort(kit, dc, st) {
    const w = st.w;
    const d = st.h;
    const H = 38;
    for (const s of [-1, 1]) kit.box(s * (w / 4 + 6), 0, 0, w / 2 - 12, H, d, COL.earth, K.EARTH);
    kit.box(0, 24, 0, 24, H - 24, d, COL.earth, K.EARTH);
    kit.box(0, 0, -d / 2 + 4, 24, 24, 8, COL.ink, K.PLAIN, { hull: false });
    for (let x = -w / 2 + 4; x < w / 2 - 2; x += 10) kit.box(x, H, d / 2 - 2, 6, 5, 4, COL.earth, K.EARTH, { hull: false });
    const tw = w * 0.46;
    walls(kit, H, tw, d * 0.5, 16, C(214, 196, 160), 12);
    posts(kit, spread(4, tw / 2 - 1), d * 0.25 + 1.2, H, 16);
    board(kit, dc, st, { eave: H - 12, up: 0, z: d / 2 + 1.4, h: 9.5, lean: 0 });
    roofAt(kit, 0, 0, { w: tw + 2, d: d * 0.5 + 2, y: H + 16, rise: 12, over: 7, col: COL.tile, lift: 6, ornament: COL.gold });
  },
  /** A stretch of buried city wall: rammed earth, its top broken unevenly. */
  ruinwall(kit, dc, st, rnd) {
    const w = st.w;
    const d = st.h;
    const n = Math.max(3, Math.round(w / 14));
    for (let k = 0; k < n; k++) {
      const seg = w / n;
      const h = rnd() < 0.15 ? 6 + rnd() * 4 : 16 + rnd() * 16;
      kit.box(-w / 2 + seg * (k + 0.5), -2, 0, seg + 0.5, h + 2, d, COL.earth, K.EARTH, { hull: k === 0 || k === n - 1 || h > 20 });
    }
  },
  /** 觀星台: three stone terraces, a stair up the front, a broken armillary of bronze on top. */
  observatory(kit, dc, st) {
    let w = st.w;
    let d = st.h;
    let y = 0;
    for (let k = 0; k < 3; k++) {
      kit.box(0, y, 0, w, 12, d, COL.stone, K.STONE);
      // the stair up its front, from this terrace's foot to its top
      for (let n = 0; n < 4; n++) kit.box(0, y, d / 2 + 4 - n * 2.5, 14, ((n + 1) * 12) / 4, 2.5, COL.stone, K.STONE, { hull: n === 0 });
      y += 12;
      w *= 0.74;
      d *= 0.74;
    }
    const cy = y + 16;
    const ring = (r, tilt, from = 0, to = Math.PI * 2) => {
      const n = 16;
      let prev = null;
      for (let k = 0; k <= n; k++) {
        const a = from + ((to - from) * k) / n;
        const p = [Math.cos(a) * r, cy + Math.sin(a) * r * Math.cos(tilt), Math.sin(a) * r * Math.sin(tilt)];
        if (prev) kit.beam(prev, p, 1.4, COL.bronze);
        prev = p;
      }
    };
    ring(13, 0);
    ring(13, Math.PI / 2);
    ring(12, 1.1, 0.4, Math.PI * 1.4);
    kit.beam([0, y, 0], [0, cy - 13, 0], 1.8, COL.bronze);
  },
  teashed(kit, dc, st) {
    const w = st.w - 4;
    const d = st.h - 4;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.beam([sx * (w / 2 - 2), 0, sz * (d / 2 - 2)], [sx * (w / 2 - 2), 22, sz * (d / 2 - 2)], 1.6, COL.wood);
    roofAt(kit, 0, 0, { w: w + 2, d, y: 22, rise: d * 0.5, over: 6, col: COL.straw, kind: K.STRAW, gable: true, lift: 1 });
    kit.box(0, 0, 2, 22, 8, 10, COL.wood, K.WOOD);
    for (const s of [-1, 1]) kit.box(0, 0, 2 + s * 10, 20, 4, 3, COL.wood, K.WOOD, { hull: false });
    kit.beam([w / 2 + 6, 0, d / 2], [w / 2 + 6, 40, d / 2], 1.4, COL.wood);
    kit.decal(dc.banner('茶', 7, 17, [150, 60, 46]), w / 2 + 2, 20, d / 2 + 0.6, 7, 17);
  },
};

/**
 * (3.1) How much taller walls and doors stand than they are drawn above, by kind of building: [up to what height, how many
 * times]. Someone standing at a door should look as if they could go in.
 */
const TALL = {
  house: [26, 1.75], shop: [26, 1.75], mansion: [30, 1.46], teahouse: [24, 1.75], auction: [30, 1.32], farmhouse: [18, 2.1], hut: [18, 2.1],
  shrine_small: [16, 2.1], shrine: [24, 1.7], hall: [36, 1.28], bighall: [40, 1.14], pagoda: [25, 1.7], tent: [26, 1.6], pavilion: [30, 1.45],
  adobe: [20, 1.95], cabin: [15.6, 2.2], smithy: [15.6, 2.2], stonehut: [15.6, 2.1], stilt_house: [27, 1.5], stilt_hut: [22, 1.6], stilt_shop: [29, 1.48], stilt_mansion: [31, 1.46],
  yurt: [22.6, 1.8], teashed: [22, 1.75], minegate: [26, 1.6], torii: [34, 1.3], paifang: [34, 1.2],
};

/** ((3.1) how high something stands that is drawn `y` up a building of this kind: a lantern by its door.) */
export function upOn(sprite, y) {
  const [low, tall] = TALL[sprite] || [0, 1];
  return y < low ? y * tall : y + low * (tall - 1);
}

/** A roof whose centre is offset (x, z) in the building's frame. */
function roofAt(kit, x, z, o) {
  const keep = [kit.ox, kit.oy, kit.oz, kit.rc, kit.rs];
  // move the frame to the roof's centre
  kit.ox += x * kit.rc + z * kit.rs;
  kit.oz += -x * kit.rs + z * kit.rc;
  const top = roof(kit, { ...o, ornament: o.finial === false ? null : o.ornament });
  [kit.ox, kit.oy, kit.oz, kit.rc, kit.rs] = keep;
  return top;
}

// ── the market's walls and gates ──

export function marketWalls(kit, dc) {
  // (a map with no walled market)
  if (!MARKET_WALL) return;
  const g = world();
  const [x0, y0, x1, y1] = MARKET_WALL;
  const mud = !!WALL_LOOK.mud;
  const sides = [
    { fixed: rowOf(y0 + 1), along: 'x', from: colOf(x0 + 1), to: colOf(x1 - 1), outward: -1 },
    { fixed: rowOf(y1 - 1), along: 'x', from: colOf(x0 + 1), to: colOf(x1 - 1), outward: 1 },
    { fixed: colOf(x0 + 1), along: 'y', from: rowOf(y0 + 1), to: rowOf(y1 - 1), outward: -1 },
    { fixed: colOf(x1 - 1), along: 'y', from: rowOf(y0 + 1), to: rowOf(y1 - 1), outward: 1 },
  ];
  const H = 32;
  const TH = 20;
  // (3.1) how much higher a gate stands than its wall: one walks through it with one's head up
  const G = 16;
  for (const sd of sides) {
    const isWall = (n) => {
      const k = sd.along === 'x' ? idxOf(n, sd.fixed) : idxOf(sd.fixed, n);
      return g.terr[k] === T.WALL;
    };
    // runs of wall, and the gaps between them where roads pass
    const runs = [];
    let start = null;
    for (let n = sd.from; n <= sd.to + 1; n++) {
      const w = n <= sd.to && isWall(n);
      if (w && start === null) start = n;
      if (!w && start !== null) {
        runs.push([start, n - 1]);
        start = null;
      }
    }
    const fixedC = (sd.fixed + 0.5) * CELL;
    const place = (a, b) => {
      // centre and length of cells a..b along the side
      const c0 = a * CELL;
      const c1 = (b + 1) * CELL;
      return sd.along === 'x' ? { x: (c0 + c1) / 2, z: fixedC, len: c1 - c0, rot: 0 } : { x: fixedC, z: (c0 + c1) / 2, len: c1 - c0, rot: 90 };
    };
    for (const [a, b] of runs) {
      const p = place(a, b);
      const ground = Math.min(heightAt(p.x, p.z), ...[-0.45, 0.45].map((f) => (p.rot ? heightAt(p.x, p.z + f * p.len) : heightAt(p.x + f * p.len, p.z))));
      kit.at(p.x, ground - 2, p.z, p.rot);
      kit.box(0, 0, 0, p.len, H + 2, TH, mud ? COL.earth : COL.stoneDark, mud ? K.EARTH : K.STONE);
      // battlements on the outer side
      const outer = sd.outward * (TH / 2 - 1.5);
      for (let x = -p.len / 2 + 5; x < p.len / 2 - 3; x += 11) kit.box(x, H + 2, outer, 6, 5, 3, mud ? COL.earth : COL.stoneDark, mud ? K.EARTH : K.STONE, { hull: false });
      kit.box(0, H + 2, 0, p.len, 1, TH - 3, mud ? COL.earthDark : COL.stone, mud ? K.EARTH : K.STONE, { hull: false });
    }
    // a gatehouse over each gap
    for (let r = 0; r < runs.length - 1; r++) {
      const a = runs[r][1] + 1;
      const b = runs[r + 1][0] - 1;
      const p = place(a, b);
      const ground = heightAt(p.x, p.z);
      kit.at(p.x, ground - 2, p.z, p.rot);
      for (const s of [-1, 1]) kit.box(s * (p.len / 2 + 8), 0, 0, 18, H + G, TH + 8, mud ? COL.earth : COL.stoneDark, mud ? K.EARTH : K.STONE);
      kit.box(0, H + G - 1, 0, p.len + 34, 9, TH + 8, mud ? COL.earth : COL.stoneDark, mud ? K.EARTH : K.STONE, { bottom: true });
      // (a bandits' fort has a plank lookout over its gate, not a hall)
      if (mud) {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.beam([sx * (p.len / 2 + 2), H + G + 8, sz * (TH / 2 - 2)], [sx * (p.len / 2 + 2), H + G + 22, sz * (TH / 2 - 2)], 1.2, COL.wood);
        kit.box(0, H + G + 21, 0, p.len + 8, 1.6, TH, COL.wood, K.WOOD);
        if (!p.rot) board(kit, dc, WALL_LOOK, { eave: H + G - 1.5, up: 0, z: TH / 2 + 5.4, h: 9.5, lean: 0 });
        continue;
      }
      walls(kit, H + G + 8, p.len + 20, TH, 13, COL.plaster, 12);
      posts(kit, spread(4, (p.len + 20) / 2 - 1), TH / 2 + 1.2, H + G + 8, 13);
      if (!p.rot) board(kit, dc, WALL_LOOK, { eave: H + G + 21, z: TH / 2 + 8.6, h: 11 });
      roofAt(kit, 0, 0, { w: p.len + 22, d: TH + 2, y: H + G + 21, rise: 13, over: 7, col: COL.tile, lift: 7, ornament: COL.gold });
    }
  }
}

// ── bridges and piers ──

function bridges(kit) {
  const stone = (kind) => kind === 'road' || kind === 'lane';
  for (const b of heights().bridges) {
    const pts = b.pts;
    if (pts.length < 2) continue;
    const half = (b.width * (stone(b.kind) ? 0.62 : 0.56));
    const deckCol = stone(b.kind) ? COL.stone : COL.wood;
    const kind = stone(b.kind) ? K.STONE : K.WOOD;
    kit.at(0, 0, 0, 0);
    const side = (k) => {
      const a = pts[Math.max(0, k - 1)];
      const c = pts[Math.min(pts.length - 1, k + 1)];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      return [-(c[1] - a[1]) / len, (c[0] - a[0]) / len];
    };
    for (let k = 0; k < pts.length - 1; k++) {
      const [ax, ay, az] = pts[k];
      const [bx, by, bz] = pts[k + 1];
      const [nax, nay] = side(k);
      const [nbx, nby] = side(k + 1);
      const L = (x, y, nx, ny, s, z) => [x + nx * s, z, y + ny * s];
      const t = stone(b.kind) ? 5 : 2.2;
      // deck top, and its two edges
      kit.quad(L(ax, ay, nax, nay, -half, az), L(bx, by, nbx, nby, -half, bz), L(bx, by, nbx, nby, half, bz), L(ax, ay, nax, nay, half, az), deckCol, kind, [[0, k * 20], [0, (k + 1) * 20], [half * 2, (k + 1) * 20], [half * 2, k * 20]]);
      for (const s of [-1, 1]) {
        kit.quad(L(ax, ay, nax, nay, s * half, az - t), L(bx, by, nbx, nby, s * half, bz - t), L(bx, by, nbx, nby, s * half, bz), L(ax, ay, nax, nay, s * half, az), deckCol, kind);
        kit.hullQuad(L(ax, ay, nax, nay, s * (half + 0.9), az - t - 0.5), L(bx, by, nbx, nby, s * (half + 0.9), bz - t - 0.5), L(bx, by, nbx, nby, s * (half + 0.9), bz + 0.9), L(ax, ay, nax, nay, s * (half + 0.9), az + 0.9));
      }
      // parapets (stone) or rails (wood)
      for (const s of [-1, 1]) {
        if (stone(b.kind)) {
          const h = 5;
          kit.quad(L(ax, ay, nax, nay, s * (half - 1.2), az), L(bx, by, nbx, nby, s * (half - 1.2), bz), L(bx, by, nbx, nby, s * (half - 1.2), bz + h), L(ax, ay, nax, nay, s * (half - 1.2), az + h), COL.stone, K.STONE);
          kit.quad(L(ax, ay, nax, nay, s * half, az + h), L(bx, by, nbx, nby, s * half, bz + h), L(bx, by, nbx, nby, s * (half - 2.4), bz + h), L(ax, ay, nax, nay, s * (half - 2.4), az + h), COL.stone, K.STONE);
        } else if (b.kind !== 'pier') {
          kit.beam(L(ax, ay, nax, nay, s * (half - 0.8), az + 7), L(bx, by, nbx, nby, s * (half - 0.8), bz + 7), 0.8, COL.wood);
        }
      }
    }
    // posts: rail posts on wooden bridges, legs under piers, piers under stone bridges
    for (let k = 0; k < pts.length; k++) {
      const [x, y, z] = pts[k];
      const [nx, ny] = side(k);
      const bed = heightAt(x, y);
      if (b.kind === 'pier' || (!stone(b.kind) && k % 1 === 0)) {
        for (const s of [-1, 1]) {
          const px = x + nx * s * (half - 0.8);
          const py = y + ny * s * (half - 0.8);
          kit.beam([px, Math.min(bed, z) - 2, py], [px, z + (b.kind === 'pier' ? 2 : 8), py], 1.3, COL.wood);
        }
      } else if (stone(b.kind) && k > 0 && k < pts.length - 1 && z - bed > 3) {
        kit.at(x, bed - 2, y, (Math.atan2(-ny, nx) * 180) / Math.PI);
        kit.box(0, 0, 0, half * 2 - 2, z - bed - 2, 6, COL.stoneDark, K.STONE);
        kit.at(0, 0, 0, 0);
      }
    }
  }
}

/**
 * The stone stair up to 青雲宗 ((3.1) and 天衍城's 御階): a step every six paces, each with its riser standing clear of
 * the hill, a sloping stone down either side (垂帶), a post on it every so often.
 */
function stair(kit) {
  const to = SECT?.stair || { endY: 1330, footY: 1800 };
  const road = SECT && world().roads.find((r) => r.pts[r.pts.length - 1][1] === to.endY);
  if (!road) return;
  const PITCH = 6;
  const HALF = 22;
  // (where each step lies, and how high the ground is under all of it)
  const at = [];
  let carried = 0;
  for (let k = 1; k < road.path.length; k++) {
    const [ax, ay] = road.path[k - 1];
    const [bx, by] = road.path[k];
    const len = Math.hypot(bx - ax, by - ay);
    const ux = (bx - ax) / len;
    const uy = (by - ay) / len;
    let d = carried;
    for (; d < len; d += PITCH) {
      const x = ax + ux * d;
      const y = ay + uy * d;
      if (y > to.footY - 10) continue;
      const ground = (s, f) => heightAt(x - uy * s + ux * f, y + ux * s + uy * f);
      let high = -Infinity;
      for (const s of [-1, -0.5, 0, 0.5, 1]) high = Math.max(high, ground(s * HALF, PITCH / 2), ground(s * HALF, -PITCH / 2));
      at.push({ x, y, ux, uy, high });
    }
    carried = d - len;
  }
  if (at.length < 3) return;
  // (an even climb: no step lower than the one before it)
  for (let k = 1; k < at.length; k++) at[k].high = Math.max(at[k].high, at[k - 1].high);
  const tread = COL.stone.map((v) => Math.min(1, v * 1.1));
  const riser = COL.stoneDark.map((v) => v * 0.8);
  const curb = COL.stone.map((v) => v * 0.93);
  at.forEach((p, n) => {
    const top = p.high + 0.5;
    const below = n ? at[n - 1].high + 0.5 : top - 4;
    kit.at(p.x, 0, p.y, (Math.atan2(-p.ux, -p.uy) * 180) / Math.PI);
    kit.box(0, below - 1.5, 0, HALF * 2, top - below + 1.5, PITCH + 0.5, riser, K.PLAIN, { hull: false, top: false });
    // (the slab laid on it, its lip out over the riser)
    kit.box(0, top - 1.1, 0.35, HALF * 2, 1.1, PITCH + 0.9, tread, K.STONE, { hull: false });
    if (n % 7 === 0) {
      for (const s of [-1, 1]) {
        kit.box(s * (HALF + 3), top - 2, 0, 5.4, 11, 5.4, curb, K.STONE);
        kit.box(s * (HALF + 3), top + 9, 0, 6.8, 1.6, 6.8, curb, K.STONE, { hull: false });
        kit.box(s * (HALF + 3), top + 10.6, 0, 3.6, 2.6, 3.6, curb, K.STONE);
      }
    }
  });
  // the stones down its sides, sloping with it
  kit.at(0, 0, 0, 0);
  const side = (p, s, h) => [p.x - p.uy * s, p.high + h, p.y + p.ux * s];
  for (let k = 0; k < at.length - 1; k++) {
    const p = at[k];
    const q = at[k + 1];
    for (const s of [-1, 1]) {
      const [i, o] = [s * HALF, s * (HALF + 5)];
      const uv = [[0, k * PITCH], [0, (k + 1) * PITCH], [5, (k + 1) * PITCH], [5, k * PITCH]];
      const top = [side(p, i, 3), side(q, i, 3), side(q, o, 3), side(p, o, 3)];
      kit.quad(...(s > 0 ? top : [top[3], top[2], top[1], top[0]]), curb, K.STONE, uv);
      kit.quad(side(p, o, -14), side(q, o, -14), side(q, o, 3), side(p, o, 3), curb, K.STONE);
      kit.quad(side(p, i, -4), side(q, i, -4), side(q, i, 3), side(p, i, 3), curb, K.STONE);
      kit.hullQuad(side(p, o + s * 0.8, -14), side(q, o + s * 0.8, -14), side(q, o + s * 0.8, 3.8), side(p, o + s * 0.8, 3.8));
    }
  }
}

/** (1.0) Build with a map's own colours (geo.js BUILD_PALETTE): COL's entries swapped while it is built, then put back. */
function withPalette(pal, build) {
  if (!pal) return build();
  const saved = {};
  for (const [k, rgb] of Object.entries(pal)) {
    saved[k] = COL[k];
    COL[k] = C(...rgb);
  }
  try {
    return build();
  } finally {
    Object.assign(COL, saved);
  }
}

/** One house (places.js STRUCTURES), where the kit's frame stands, as tall as it is in the world. False: nothing to build. */
export function putUp(kit, dc, st, rnd) {
  // (the towers over the gates of a walled city: here the wall itself has one over each, marketWalls)
  if (st.sprite === 'tower' && st.block === false && !st.look) return false;
  // (0.24) a place's own way of building (南嶺's 吊腳樓): the same kind of house, built otherwise
  const kind = st.look && BUILD[`${st.look}_${st.sprite}`] ? `${st.look}_${st.sprite}` : st.sprite;
  if (!BUILD[kind]) return false;
  [kit.low, kit.tall] = TALL[kind] || [0, 1];
  BUILD[kind](kit, dc, st, rnd);
  [kit.low, kit.tall] = [0, 1];
  return true;
}

export function createBuildings(env) {
  return withPalette(BUILD_PALETTE, () => buildAll(env));
}

function buildAll(env) {
  const kit = new Kit();
  const dc = createDecals();
  const boxes = [];
  STRUCTURES.forEach((st, i) => {
    // what stands on water stands at the water's surface: a boat floats, a pavilion is up on its deck
    let ground = heightAt(st.x, st.y);
    const wl = waterAt(st.x, st.y);
    if (wl !== null && ground < wl + 2) ground = wl + (st.sprite === 'boat' ? 0 : 4);
    if (st.paint === T.BRIDGE && wl !== null) {
      // a wooden deck on stilts, out over the water
      kit.at(st.x, 0, st.y, 0);
      kit.box(0, wl + 1, 0, st.w, 3, st.h, COL.wood, K.WOOD);
      for (const fx of [-0.45, 0, 0.45]) {
        for (const fz of [-0.42, 0.42]) {
          const x = fx * st.w;
          const z = fz * st.h;
          kit.beam([x, heightAt(st.x + x, st.y + z) - 2, z], [x, wl + 1.5, z], 2.4, COL.wood);
        }
      }
    }
    kit.at(st.x, ground, st.y, st.rot || 0);
    const from = kit.P.n;
    if (putUp(kit, dc, st, stream(Math.floor(hash2(i, 7, 911) * 1e9)))) boxes.push(kit.boxFrom(from));
  });
  marketWalls(kit, dc);
  bridges(kit);
  stair(kit);
  const { main, hull, decals } = kit.build();

  const mat = env.mat({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide });
  const hullMat = env.mat({ vertexShader: HULL_VERT, fragmentShader: HULL_FRAG, side: THREE.BackSide });
  const decalMat = env.mat({
    vertexShader: DECAL_VERT,
    fragmentShader: DECAL_FRAG,
    uniforms: { uDecals: { value: dc.tex } },
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const group = new THREE.Group();
  group.name = 'buildings';
  const SPAN = 620;
  const solid = pieces(main, SPAN);
  const meshes = [...solid.map((g) => new THREE.Mesh(g, mat)), ...pieces(hull, SPAN).map((g) => new THREE.Mesh(g, hullMat)), ...pieces(decals, SPAN).map((g) => new THREE.Mesh(g, decalMat))];
  for (const m of meshes) {
    m.matrixAutoUpdate = false;
    // (seen in the water as well, all but their ink outline: gl/mirror.js)
    if (m.material !== hullMat) m.layers.enable(IN_WATER);
    group.add(m);
  }
  return {
    group,
    solid,
    /** What each building takes up: [x0, y0, z0, x1, y1, z1]. */
    boxes,
    /** The names over the gates have changed: paint those boards again. */
    reletter: dc.reletter,
    dispose() {
      for (const m of meshes) m.geometry.dispose();
      mat.dispose();
      hullMat.dispose();
      decalMat.dispose();
      dc.dispose();
    },
  };
}
