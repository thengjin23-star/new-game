// The ground in three dimensions: the height grid cut into tiles of mesh,
// each wearing the painted ground of the map as its skin. Tiles near the
// camera get a painting of their own; the rest share one small painting of
// the whole world. Steep ground shows bare rock brushed in long strokes.

import * as THREE from './three.js';
import { WORLD_W, WORLD_H, T, RIDGES, SKY } from '../../world/geo.js';
import { heights, HS, HW, HH, sunkSamples, SUNK_FLOOR } from '../../world/height.js';
import { world } from '../../world/terrain.js';
import { STRUCTURES } from '../../world/places.js';
import { paintGround } from '../worldview.js';
import { MAPS, mapId } from '../../world/atlas.js';
import { GLSL_COMMON, GLSL_LIGHT } from './env.js';

export const TILE = 640;
const TQ = TILE / HS;
const TX = Math.ceil(WORLD_W / TILE);
const TY = Math.ceil(WORLD_H / TILE);
const PAINT_RES = 1.25;
const GLOBAL_RES = 0.25;

const VERT = /* glsl */ `
attribute float aCav;
varying vec3 vPos;
varying vec3 vNor;
varying vec2 vUv;
varying float vCav;
void main() {
  vPos = position;
  vNor = normal;
  vUv = uv;
  vCav = aCav;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;

// (2.2) on a map with ground the sea takes back by day (海市's stones): that ground goes down to the sea floor while
// uSink is on (a map without any keeps the shader above, untouched)
const VERT_SUNK = /* glsl */ `
attribute float aCav;
attribute float aSunk;
uniform float uSink;
varying vec3 vPos;
varying vec3 vNor;
varying vec2 vUv;
varying float vCav;
void main() {
  vec3 p = position;
  p.y = mix(p.y, ${SUNK_FLOOR.toFixed(1)}, uSink * aSunk);
  vPos = p;
  vNor = normal;
  vUv = uv;
  vCav = aCav;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHT}
uniform sampler2D uPaint;
uniform sampler2D uGlobal;
uniform float uPainted;
uniform float uSnow;
uniform sampler2D uMarks;
uniform vec4 uMarkRect;
uniform vec3 uRock;
uniform float uFine;
#ifdef FX
uniform sampler2D uMeadow;
uniform sampler2D uKinds;
uniform float uWet;
#endif
#ifdef TIANQING
uniform vec4 uPillar;
uniform vec2 uPillarSize;
uniform vec3 uHem;
#endif
varying vec3 vPos;
varying vec3 vNor;
varying vec2 vUv;
varying float vCav;
void main() {
  vec2 wuv = vPos.xz / uWorld;
  vec3 far = texture2D(uGlobal, vec2(wuv.x, 1.0 - wuv.y)).rgb;
  vec3 paint = mix(far, texture2D(uPaint, vUv).rgb, uPainted);
  vec3 n = normalize(vNor);
  float steep = 1.0 - n.y;
  float camD = distance(uCam, vPos);
  // (0.24) the ground is not one flat wash: blotches of deeper and paler ink some tens of paces across
  // (gentler on snow, which would only look dirty), and near you the grain of the paper
  float lum = dot(paint, vec3(0.299, 0.587, 0.114));
  float wash = 0.65 * vnoise(vPos.xz * 0.011 + 3.7) + 0.35 * vnoise(vPos.xz * 0.023 + 9.1);
  float wet = smoothstep(0.28, 0.72, wash);
  // (dry patches a little warmer and paler, damp ones deeper and cooler)
  paint *= mix(vec3(1.0), mix(vec3(1.05, 1.04, 1.0), vec3(0.92, 0.945, 0.945), wet), 1.0 - 0.6 * smoothstep(0.8, 0.92, lum));
#ifdef FX
  // (3.1) where grass grows thick the ground under it lies in its shade, greener and deeper; worn paler between
  vec4 mead = texture2D(uMeadow, wuv);
  float lush = smoothstep(0.1, 0.8, mead.r * (0.7 + 0.6 * vnoise(vPos.xz * 0.034 + 21.0))) * (1.0 - smoothstep(0.8, 0.92, lum));
  paint *= mix(vec3(1.02, 1.0, 0.98), vec3(0.8, 0.885, 0.76), lush);
#endif
  float px = length(fwidth(vPos.xz));
  float fine = uFine * (1.0 - smoothstep(0.7, 1.8, px));
  if (fine > 0.0) {
    float g = vnoise(vPos.xz * 0.42) * 0.6 + vnoise(vPos.xz * 1.13 + 7.1) * 0.4;
    paint *= 1.0 + (g - 0.5) * 0.1 * fine;
  }
#ifdef FX
  // (3.1) near you the ground shows what it is made of: slabs of dressed stone, the wind's marks in sand, grit on a road
  vec4 made = texture2D(uKinds, wuv);
  float close = 1.0 - smoothstep(0.55, 1.7, px);
  float sparkle = 0.0;
  if (made.r > 0.45 && close > 0.0) {
    // laid in rows, each row set over by half: a joint between, one edge of each catching the light
    vec2 b = vPos.xz / vec2(25.0, 15.0);
    float row = floor(b.y);
    b.x += 0.5 * mod(row, 2.0) + (hash12(vec2(row, 3.0)) - 0.5) * 0.3;
    vec2 f = fract(b);
    vec2 slab = vec2(floor(b.x), row);
    vec2 e = min(f, 1.0 - f) * vec2(25.0, 15.0) + (vnoise(vPos.xz * 0.16) - 0.5) * 0.5;
    float joint = 1.0 - smoothstep(0.1, 0.1 + max(px * 1.3, 0.6), min(e.x, e.y));
    float lip = (1.0 - smoothstep(0.5, 2.0, f.x * 25.0)) * step(0.0, uSunDir.x) + (1.0 - smoothstep(0.5, 2.0, (1.0 - f.x) * 25.0)) * step(uSunDir.x, 0.0) + (1.0 - smoothstep(0.5, 2.0, f.y * 15.0));
    float on = smoothstep(0.45, 0.6, made.r) * close;
    float worn = vnoise(vPos.xz * 0.06 + slab * 3.7);
    // (some joints filled and worn away)
    joint *= 0.35 + 0.65 * smoothstep(0.3, 0.62, vnoise(vPos.xz * 0.021 + 13.0));
    paint *= mix(vec3(1.0), vec3(0.93, 0.935, 0.95), on) * (1.0 + on * ((hash12(slab) - 0.5) * 0.12 + (worn - 0.5) * 0.12 - joint * 0.2 - lip * 0.045 * (1.0 - joint)));
  }
  if (made.g > 0.3 && close > 0.0) {
    float warp = vnoise(vPos.xz * 0.018) * 7.0 + vnoise(vPos.xz * 0.06) * 1.6;
    float rib = sin(vPos.z * 0.62 + vPos.x * 0.16 + warp);
    paint *= 1.0 + smoothstep(0.3, 0.75, made.g) * close * (rib * 0.045 - 0.05 * smoothstep(0.5, 1.0, -rib)) * smoothstep(0.25, 0.6, vnoise(vPos.xz * 0.013 + 5.0));
  }
  if (made.b > 0.3) {
    // snow: blue in its hollows, and here and there a grain that flashes as you move
    float drift = fbm2(vPos.xz * 0.02);
    paint *= mix(vec3(1.0), mix(vec3(0.9, 0.95, 1.03), vec3(1.03, 1.025, 1.01), drift), made.b);
    vec2 g = floor(vPos.xz * 0.9);
    sparkle = step(0.985, hash12(g + floor(uCam.xz * 0.05))) * made.b * close;
  }
  // rain: the ground darker for it (sand most, grass least), and water standing where it lies low and level
  float pool = 0.0;
  if (uWet > 0.01) {
    float low = vnoise(vPos.xz * vec2(0.012, 0.021) + 31.0) * 0.66 + vnoise(vPos.xz * vec2(0.036, 0.06) + 4.0) * 0.34;
    pool = smoothstep(0.64, 0.7, low + 0.05 * made.r + 0.05 * made.a - 0.1 * lush - 0.2 * made.g - 0.3 * made.b) * (1.0 - smoothstep(0.015, 0.06, steep)) * uWet;
    paint *= 1.0 - uWet * (0.17 + 0.09 * max(made.r, max(made.a, made.g))) * (1.0 - 0.6 * made.b);
    paint *= 1.0 - 0.12 * pool;
  }
  if (made.a > 0.4 && close > 0.0) {
    float grit = vnoise(vPos.xz * 0.55) * vnoise(vPos.xz * 0.21 + 3.0);
    paint *= 1.0 + smoothstep(0.4, 0.8, made.a) * close * (0.1 * smoothstep(0.42, 0.62, grit) - 0.09 * smoothstep(0.2, 0.06, grit));
  }
#endif
  // ink gathers in the hollows and at the foot of a slope; ridges and brows are paler
  paint *= 1.0 - 0.13 * smoothstep(0.04, 0.7, vCav);
  paint = mix(paint, min(paint * 1.06 + 0.02, vec3(1.0)), 0.6 * smoothstep(0.06, 0.6, -vCav));
  // 皴: where the ground is steep, bare rock — long strokes down the face (斧劈皴), deeper at its foot
  float grain = vnoise(vPos.xz * 0.045 + vPos.y * 0.02);
#ifdef FX
  // ((3.1) bare in patches with an edge to them, not a grey veil over the whole slope)
  float r = smoothstep(0.2, 0.27, steep + (grain - 0.5) * 0.2 + (vnoise(vPos.xz * 0.16 + vPos.y * 0.05) - 0.5) * 0.12);
#else
  float r = smoothstep(0.14, 0.4, steep + (grain - 0.5) * 0.14);
#endif
#ifdef TIANQING
  // (3.0) the pillar that fell is worked stone, not bare rock: its own paint shows down its sides. And the sky lying on
  // the ground is no stone at all, however steep its folds
  vec2 fromFoot = vPos.xz - uPillar.xy;
  float along = dot(fromFoot, uPillar.zw);
  float aside = abs(dot(fromFoot, vec2(-uPillar.w, uPillar.z)));
  float onPillar = (1.0 - smoothstep(uPillarSize.y - 2.0, uPillarSize.y + 12.0, aside)) * step(0.0, along) * step(along, uPillarSize.x);
  float sheet = smoothstep(6.0, 26.0, -dot(vec3(vPos.xz, 1.0), uHem));
  r *= (1.0 - 0.72 * onPillar) * (1.0 - sheet);
#endif
  vec3 col = paint;
  // (only where there is rock to show: most of the ground is not steep, and skips all this)
  if (r > 0.0) {
#ifdef FX
    // (3.1) its strokes laid on from the front and from the side, whichever way it faces more (so they lie still where
    // the face turns); big planes hewn flat, light and dark; long cuts down them, and cracks; each cut catching the light
    float ww = n.x * n.x / max(n.x * n.x + n.z * n.z, 1e-4);
    ww = smoothstep(0.3, 0.7, ww);
    vec2 u = mix(vec2(vPos.x, 3.0), vec2(vPos.z, 71.0), step(0.5, ww));
    float turn = 1.0 - 0.75 * (1.0 - smoothstep(0.0, 0.16, abs(ww - 0.5)));
    float big = vnoise(vec2(u.x * 0.02 + u.y, vPos.y * 0.012 + u.x * 0.004));
    float s1 = vnoise(vec2(u.x * 0.072 + u.y, vPos.y * 0.011 + big * 0.9));
    float s2 = vnoise(vec2(u.x * 0.2 + u.y, vPos.y * 0.026 + big * 1.6));
    float cut = smoothstep(0.42, 0.52, big * 0.7 + s1 * 0.3);
    float strokes = (smoothstep(0.54, 0.7, s1) * 0.55 + smoothstep(0.58, 0.78, s2) * 0.45) * turn;
    float crack = (1.0 - smoothstep(0.0, 0.02 + 0.012 * px, abs(s1 - 0.47))) * smoothstep(0.42, 0.6, s2) * turn;
    vec3 rock = mix(vec3(0.47, 0.465, 0.45), vec3(0.76, 0.74, 0.69), cut * 0.6 + grain * 0.4);
    rock *= 1.0 - strokes * 0.26;
    rock *= 1.0 - crack * 0.42;
    float layers = abs(fract(vPos.y / 13.0 + vnoise(vPos.xz * 0.012) * 1.6) - 0.5);
    rock *= 1.0 - (1.0 - smoothstep(0.02, 0.09, layers)) * (0.04 + 0.16 * smoothstep(1.05, 1.2, uRock.x)) * turn;
    // (moss and grass hold on where it is not so steep)
    rock = mix(rock, paint * vec3(0.74, 0.8, 0.72), smoothstep(0.52, 0.8, n.y + (s2 - 0.5) * 0.5) * 0.45);
    // (a sheer face takes less of the sky than the ground does: it stands out dark, however the sun falls on it)
    rock *= 1.0 - 0.2 * smoothstep(0.3, 0.75, steep);
    n = normalize(n + vec3(-n.z, 0.0, n.x) * ((s1 - 0.5) * 1.15 + (s2 - 0.5) * 0.5) * r * turn);
    rock *= 0.82 + 0.18 * smoothstep(0.6, -0.4, vCav);
    rock *= uRock;
    col = mix(paint, rock, r);
#else
    vec2 down = n.xz / max(length(n.xz), 1e-4);
    float across = dot(vPos.xz, vec2(-down.y, down.x));
    float s1 = vnoise(vec2(across * 0.075, vPos.y * 0.018 + grain * 0.6));
    float s2 = vnoise(vec2(across * 0.19 + 5.3, vPos.y * 0.035 + 1.7));
    float strokes = smoothstep(0.55, 0.8, s1) * 0.65 + smoothstep(0.62, 0.86, s2) * 0.35;
    vec3 rock = mix(vec3(0.47, 0.46, 0.43), vec3(0.68, 0.66, 0.61), grain);
    rock *= 1.0 - strokes * 0.42;
    // the layers in the stone (the desert's sandstone shows them most)
    float layers = abs(fract(vPos.y / 9.0 + vnoise(vPos.xz * 0.015) * 1.3) - 0.5);
    rock *= 1.0 - (1.0 - smoothstep(0.02, 0.1, layers)) * (0.05 + 0.13 * smoothstep(1.05, 1.2, uRock.x));
    rock *= 0.8 + 0.2 * smoothstep(0.6, -0.4, vCav);
    // (each map's own stone: grey in 東荒, sandstone in the desert)
    rock *= uRock;
    col = mix(paint, rock, r);
#endif
  }
  // high ground is paler, as if seen through more air
  col = mix(col, vec3(0.7, 0.71, 0.7), smoothstep(260.0, 520.0, vPos.y) * 0.35);
  // snow on the heights in winter
  float snow = uSnow * smoothstep(170.0, 250.0, vPos.y + grain * 50.0) * (1.0 - smoothstep(0.4, 0.65, steep));
  col = mix(col, vec3(0.95, 0.95, 0.96), snow);
  col = paintLight(col, n, vPos, 0.0);
#ifdef FX
  col += uSunColor * sparkle * 0.9 * (1.0 - r);
  if (uWet > 0.01) {
    // (it gives back the grey of the sky, broken by the drops that strike it; wet stone shines a little all over)
    vec3 v = normalize(vPos - uCam);
    vec2 sl = slopes(vPos.xz * 0.011 + vec2(uTime * 0.05, -uTime * 0.04)) * 0.7 + slopes(vPos.xz * 0.034 - vec2(uTime * 0.11, uTime * 0.06)) * 0.3;
    float graze = pow(1.0 - clamp(-v.y + sl.x * 0.1, 0.0, 1.0), 2.0);
    vec3 skyc = mix(uHaze, uHazeSun, 0.3) * (0.86 + 0.16 * sl.y) + lampAt(vPos.xz + vec2(sl.x * 6.0, -16.0)) * 0.7;
    // (paler than the ground about it, as the sky is: darker, seen from above, it was a blot of ink)
    vec3 held = mix(col * vec3(0.97, 1.02, 1.07), skyc * vec3(0.93, 0.98, 1.04), 0.42 + 0.4 * graze) * (1.0 + 0.1 * sl.x);
    if (uPour > 0.02 && pool > 0.1) held += (skyc * 0.24 + 0.04) * rainRings(vPos.xz) * uPour;
    col = mix(col, held, pool * 0.72 * (1.0 - r));
    col += skyc * uWet * (0.05 + 0.13 * made.r * graze) * (1.0 - pool) * (1.0 - r) * (1.0 - lush);
  }
#endif
  // ink contours on the slopes, every so high
  float hz = vPos.y / 22.0;
  float line = abs(fract(hz) - 0.5) / max(fwidth(hz), 1e-4);
  // (not on the sheer walls, where the strokes are: there they would only crosshatch it)
  float contour = (1.0 - smoothstep(0.0, 1.1, line)) * smoothstep(0.1, 0.32, steep) * (1.0 - smoothstep(0.42, 0.62, steep));
#ifdef TIANQING
  contour *= 1.0 - 0.7 * sheet;
#endif
#ifdef FX
  // (real light tells how the ground lies: only a hint of them)
  contour *= 0.35 * (1.0 - r);
#endif
  col = mix(col, vec3(0.15, 0.14, 0.13), contour * 0.22);
  // the brow of a cliff inked in one line, where the ground breaks over into rock
  float edge = abs(r - 0.5) / max(fwidth(r), 1e-3);
#ifdef FX
  // (3.1) (a brush gone soft and dry in places: the light already shows where it breaks)
  float brow = (1.0 - smoothstep(0.4, 3.4, edge)) * smoothstep(0.05, 0.3, -vCav) * (1.0 - smoothstep(1600.0, 3000.0, camD)) * smoothstep(0.34, 0.66, vnoise(vPos.xz * 0.035));
  col = mix(col, vec3(0.15, 0.14, 0.13), brow * 0.24);
#else
  float brow = (1.0 - smoothstep(0.5, 1.6, edge)) * smoothstep(0.02, 0.22, -vCav) * (1.0 - smoothstep(1600.0, 3000.0, camD));
  col = mix(col, vec3(0.15, 0.14, 0.13), brow * 0.6);
#endif
  // marks on the ground near you: a beast's coming blow, where your spell will go
  if (uMarkRect.w > 0.5) {
    vec2 muv = (vPos.xz - uMarkRect.xy) / uMarkRect.z;
    if (muv.x > 0.0 && muv.x < 1.0 && muv.y > 0.0 && muv.y < 1.0) {
      vec4 m = texture2D(uMarks, muv);
      col = mix(col, m.rgb, m.a);
    }
  }
  // ground you have not seen fades to grey under the clouds
  float seen = seenAt(vPos.xz);
  vec3 grey = vec3(dot(col, vec3(0.299, 0.587, 0.114)));
  col = mix(mix(grey, col, 0.3) * 0.92 + 0.05, col, seen);
  gl_FragColor = vec4(haze(col, vPos), 1.0);
}
`;

// the ground looked at round each point, for its hollows and brows: two steps out, and the diagonals
const RING = [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [1, -1], [-1, 1], [-1, -1]];

function tileGeometry(tx, ty, H) {
  const i0 = tx * TQ;
  const j0 = ty * TQ;
  const ni = Math.min(TQ, HW - 1 - i0);
  const nj = Math.min(TQ, HH - 1 - j0);
  const nv = (ni + 1) * (nj + 1);
  const pos = new Float32Array(nv * 3);
  const nor = new Float32Array(nv * 3);
  const uv = new Float32Array(nv * 2);
  const cav = new Float32Array(nv);
  const hAt = (i, j) => H.h[Math.max(0, Math.min(HH - 1, j)) * HW + Math.max(0, Math.min(HW - 1, i))];
  let k = 0;
  for (let j = 0; j <= nj; j++) {
    for (let i = 0; i <= ni; i++) {
      const gi = i0 + i;
      const gj = j0 + j;
      pos[k * 3] = gi * HS;
      pos[k * 3 + 1] = hAt(gi, gj);
      pos[k * 3 + 2] = gj * HS;
      const nx = (hAt(gi - 1, gj) - hAt(gi + 1, gj)) / (2 * HS);
      const nz = (hAt(gi, gj - 1) - hAt(gi, gj + 1)) / (2 * HS);
      const len = Math.hypot(nx, 1, nz);
      nor[k * 3] = nx / len;
      nor[k * 3 + 1] = 1 / len;
      nor[k * 3 + 2] = nz / len;
      uv[k * 2] = i / TQ;
      uv[k * 2 + 1] = 1 - j / TQ;
      // (0.24) how far the ground around sits above it (+: a hollow, the foot of a slope) or below (-: a brow)
      let around = 0;
      for (const [di, dj] of RING) around += hAt(gi + di, gj + dj);
      cav[k] = Math.max(-1, Math.min(1, (around / RING.length - pos[k * 3 + 1]) / 24));
      k++;
    }
  }
  const idx = new Uint32Array(ni * nj * 6);
  let n = 0;
  for (let j = 0; j < nj; j++) {
    for (let i = 0; i < ni; i++) {
      const a = j * (ni + 1) + i;
      const b = a + 1;
      const c = a + ni + 1;
      const d = c + 1;
      // split each quad along its flatter diagonal
      if (Math.abs(pos[a * 3 + 1] - pos[d * 3 + 1]) < Math.abs(pos[b * 3 + 1] - pos[c * 3 + 1])) idx.set([a, c, d, a, d, b], n);
      else idx.set([a, c, b, b, c, d], n);
      n += 6;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aCav', new THREE.BufferAttribute(cav, 1));
  // (2.2) which of its points go down with 海市's stones by day
  const sunkAt = sunkSamples();
  if (sunkAt) {
    const sunk = new Float32Array(nv);
    let q = 0;
    for (let j = 0; j <= nj; j++) for (let i = 0; i <= ni; i++) sunk[q++] = sunkAt[(j0 + j) * HW + i0 + i];
    geo.setAttribute('aSunk', new THREE.BufferAttribute(sunk, 1));
  }
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  return geo;
}

/** Soft shadows painted into the ground under trees, rocks and buildings. */
function paintShadows(ctx, x0, y0, x1, y1, k = 1) {
  const g = world();
  const blob = (x, y, rx, ry, a) => {
    if (x < x0 - rx || x > x1 + rx || y < y0 - ry || y > y1 + ry) return;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, rx);
    gr.addColorStop(0, `rgba(30,28,24,${a * k})`);
    gr.addColorStop(0.6, `rgba(30,28,24,${a * k * 0.55})`);
    gr.addColorStop(1, 'rgba(30,28,24,0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.translate(-x, -y);
    ctx.fillStyle = gr;
    ctx.fillRect(x - rx, y - rx, rx * 2, rx * 2);
    ctx.restore();
  };
  const SIZE = { pine: [15, 0.26], leaf: [19, 0.26], dark: [21, 0.32], dead: [12, 0.2], bamboo: [14, 0.24], willow: [22, 0.26], bush: [13, 0.24], rock: [16, 0.26], pillar: [10, 0.24], scarecrow: [7, 0.2] };
  for (const d of g.decor) {
    const sz = SIZE[d.kind];
    if (sz) blob(d.x, d.y - 2, sz[0] * d.s, sz[0] * d.s * 0.62, sz[1]);
  }
  for (const st of STRUCTURES) {
    if (!st.sprite || st.paint === T.BRIDGE) continue;
    const [fw, fh] = st.rot % 180 ? [st.h, st.w] : [st.w, st.h];
    blob(st.x, st.y + 2, fw * 0.62 + 10, fh * 0.62 + 8, 0.22);
  }
}

/** (3.0) What 天傾's ground asks of the shader (geo.js RIDGES, SKY): where the pillar lies, and the line the sky came down on. */
function tianqingLand() {
  const r = RIDGES[0];
  if (!r || !SKY) return { defines: {}, uniforms: {} };
  const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
  const [ax, ay] = SKY.a;
  const [bx, by] = SKY.b;
  const L = Math.hypot(bx - ax, by - ay);
  return {
    defines: { TIANQING: 1 },
    uniforms: {
      uPillar: { value: new THREE.Vector4(r.a[0], r.a[1], (r.b[0] - r.a[0]) / len, (r.b[1] - r.a[1]) / len) },
      uPillarSize: { value: new THREE.Vector2(len, r.top + r.side) },
      uHem: { value: new THREE.Vector3((ay - by) / L, (bx - ax) / L, ((by - ay) * ax - (bx - ax) * ay) / L) },
    },
  };
}

export function createTerrain(renderer, env) {
  const H = heights();
  const group = new THREE.Group();
  group.name = 'terrain';
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // one small painting of everything, for far tiles
  const globalCanvas = document.createElement('canvas');
  globalCanvas.width = 4;
  globalCanvas.height = 4;
  const globalTex = new THREE.CanvasTexture(globalCanvas);
  globalTex.colorSpace = THREE.NoColorSpace;
  let globalSeason = null;

  const vert = sunkSamples() ? VERT_SUNK : VERT;
  const own = tianqingLand();
  const shared = { uGlobal: { value: globalTex }, uRock: { value: new THREE.Vector3(...(MAPS[mapId()]?.rock || [1, 1, 1])) }, ...own.uniforms };

  const tiles = [];
  for (let ty = 0; ty < TY; ty++) {
    for (let tx = 0; tx < TX; tx++) {
      // a material per tile for its own painting; everything else is shared
      // by reference (cloning would copy every texture's data, per tile)
      const mat = env.mat({
        vertexShader: vert,
        fragmentShader: FRAG,
        defines: own.defines,
        uniforms: { ...shared, uPaint: { value: null }, uPainted: { value: 0 } },
      });
      const mesh = new THREE.Mesh(tileGeometry(tx, ty, H), mat);
      mesh.matrixAutoUpdate = false;
      mesh.frustumCulled = true;
      // (the last of what is solid: ground under a house or a clump of grass is never worked out)
      mesh.renderOrder = 0.8;
      group.add(mesh);
      tiles.push({ tx, ty, mesh, mat, tex: null, season: null, used: 0, fade: 0 });
    }
  }

  function paintGlobal(season) {
    globalCanvas.width = Math.round(WORLD_W * GLOBAL_RES);
    globalCanvas.height = Math.round(WORLD_H * GLOBAL_RES);
    const ctx = globalCanvas.getContext('2d');
    ctx.scale(GLOBAL_RES, GLOBAL_RES);
    paintGround(ctx, 0, 0, WORLD_W, WORLD_H, season, 0, null, false);
    globalTex.needsUpdate = true;
    globalSeason = season;
  }

  // (3.1) in the rich picture: no strokes painted for what stands there for real, and the shadows at the feet lighter
  // (the sun casts its own)
  let rich = false;
  const keyOf = (season) => (rich ? `${season}+` : season);

  function paintTile(t, season) {
    const x0 = t.tx * TILE;
    const y0 = t.ty * TILE;
    const c = t.tex?.image || document.createElement('canvas');
    c.width = c.height = Math.round(TILE * PAINT_RES);
    const ctx = c.getContext('2d');
    ctx.setTransform(PAINT_RES, 0, 0, PAINT_RES, -x0 * PAINT_RES, -y0 * PAINT_RES);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, TILE, TILE);
    ctx.clip();
    paintGround(ctx, x0, y0, x0 + TILE, y0 + TILE, season, 1, null, false, rich);
    paintShadows(ctx, x0, y0, x0 + TILE, y0 + TILE, rich ? 0.55 : 1);
    ctx.restore();
    if (!t.tex) {
      t.tex = new THREE.CanvasTexture(c);
      t.tex.colorSpace = THREE.NoColorSpace;
      t.tex.anisotropy = aniso;
      t.tex.minFilter = THREE.LinearMipmapLinearFilter;
      t.tex.generateMipmaps = true;
      t.mat.uniforms.uPaint.value = t.tex;
    }
    t.tex.needsUpdate = true;
    t.season = keyOf(season);
  }

  function unpaint(t) {
    t.tex?.dispose();
    t.tex = null;
    t.season = null;
    t.fade = 0;
    t.mat.uniforms.uPaint.value = null;
    t.mat.uniforms.uPainted.value = 0;
  }

  const MAX_PAINTED = 14;

  return {
    group,
    tiles,
    set rich(on) {
      rich = on;
    },
    /** The small painting of the whole map (the grass takes its colours from it). */
    whole: shared.uGlobal,
    /**
     * Keep the tiles around (x, y) painted for this season. budget: how many
     * tiles may be painted now. Returns true while some still wait.
     */
    update(x, y, season, dt, budget = 1, reach = 1500) {
      if (globalSeason !== season) paintGlobal(season);
      const want = tiles
        .map((t) => {
          const cx = Math.max(t.tx * TILE, Math.min((t.tx + 1) * TILE, x));
          const cy = Math.max(t.ty * TILE, Math.min((t.ty + 1) * TILE, y - 250));
          return [t, Math.hypot(cx - x, (cy - (y - 250)) * 0.75)];
        })
        .filter(([, d]) => d < reach)
        .sort((a, b) => a[1] - b[1])
        .slice(0, MAX_PAINTED);
      const keep = new Set(want.map(([t]) => t));
      let waiting = false;
      for (const [t] of want) {
        if (t.season !== keyOf(season)) {
          if (budget > 0) {
            paintTile(t, season);
            budget--;
          } else waiting = true;
        }
      }
      for (const t of tiles) {
        if (!keep.has(t) && t.tex && tiles.filter((o) => o.tex).length > MAX_PAINTED) unpaint(t);
        const target = t.season === keyOf(season) && t.tex ? 1 : 0;
        t.fade += (target - t.fade) * Math.min(1, dt * 4);
        if (target === 0) t.fade = 0;
        t.mat.uniforms.uPainted.value = t.fade;
      }
      return waiting;
    },
    dispose() {
      for (const t of tiles) {
        t.mesh.geometry.dispose();
        t.mat.dispose();
        t.tex?.dispose();
      }
      globalTex.dispose();
    },
  };
}
