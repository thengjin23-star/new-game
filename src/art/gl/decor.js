// Trees, rocks, reeds and the rest of the wild, as painted cards: every
// picture for the season packed into one atlas, every tree in the world in
// one instanced draw. The wind sways their tops a little.

import * as THREE from './three.js';
import { world, hash2, idxOf, colOf, rowOf, REGION_IDS } from '../../world/terrain.js';
import { T, CELL, COLS, ROWS } from '../../world/geo.js';
import { underMountain } from '../worldview.js';
import { heightAt } from '../../world/height.js';
import { decorSprite, structureSprite, SPRITE } from '../sprites.js';
import { STRUCTURES } from '../../world/places.js';
import { GLSL_COMMON, GLSL_LIGHT, GLSL_LIGHT_VERT } from './env.js';

/** Landmark trees (STRUCTURES): cards among the rest, not buildings. */
const GREAT_TREES = new Set(['bigtree', 'bigpoplar']);
const SWAY = { pine: 0.6, leaf: 1, dark: 0.7, dead: 0.3, bamboo: 1.4, willow: 1.6, bush: 0.5, tuft: 1.2, reed: 1.6, scarecrow: 0.2, poplar: 0.7, deadpoplar: 0.1, tamarisk: 1.1, thorn: 0.8 };

const VERT = /* glsl */ `
${GLSL_COMMON}
attribute vec3 aPos;
attribute vec4 aSize;
attribute vec4 aRect;
attribute vec2 aSway;
uniform float uStretch;
uniform vec3 uClear;
uniform vec3 uMe;
uniform float uCot;
#ifdef FX
${GLSL_LIGHT_VERT}
varying vec2 vC;
varying float vSun;
varying vec3 vLampL;
varying vec3 vLampR;
varying float vTall;
varying float vFoot;
varying vec3 vOwn;
#endif
varying vec2 vUv;
varying vec3 vWorld;
varying float vSeen;
varying float vShade;
varying float vClear;
void main() {
  vClear = uClear.z > 0.0 ? 1.0 - smoothstep(0.74, 1.0, distance(aPos.xz, uClear.xy) / uClear.z) : 0.0;
  // (0.24) a tree standing between you and the eye (south of you, tall enough to reach over you on the
  // screen, not far to the side) thins out, so you are not lost in a wood
#ifndef FX
  if (uMe.z > 0.5) {
    float dz = aPos.z - uMe.y;
    float reach = aSize.y * uStretch * uCot + 12.0;
    float side = abs(aPos.x - uMe.x) - aSize.x * 0.42;
    float near = smoothstep(-14.0, 0.0, dz) * (1.0 - smoothstep(reach * 0.75, reach, dz)) * (1.0 - smoothstep(0.0, 14.0, side));
    vClear = max(vClear, near * 0.9);
  }
#endif
  vec2 c = position.xy;
  vec3 p = aPos;
  float up = (c.y - aSize.w);
  p.x += (c.x - aSize.z) * aSize.x;
  p.y += up * aSize.y * uStretch;
  // (3.1) seen from above, what stands up leans outward toward its top the further it is to the side: right for a house,
  // wrong for a painted card. It is drawn standing straight on the screen
  float d0 = -(viewMatrix * vec4(aPos, 1.0)).z;
  float d1 = -(viewMatrix * vec4(aPos.x, p.y, aPos.z, 1.0)).z;
  p.x += (aPos.x - cameraPosition.x) * (d1 / d0 - 1.0) * 0.9;
  // wind: the top moves, the foot stays
  float bend = max(0.0, up) * max(0.0, up);
  p.x += sin(uTime * 1.3 + aSway.x) * aSway.y * 3.0 * bend + sin(uTime * 2.9 + aSway.x * 1.7) * aSway.y * 0.8 * bend;
  vUv = vec2(mix(aRect.x, aRect.z, c.x), mix(aRect.y, aRect.w, c.y));
  vWorld = p;
  vSeen = seenAt(aPos.xz);
  // the lower part of a tree is in its own shade
  vShade = 0.82 + 0.18 * smoothstep(0.0, 0.6, c.y);
#ifdef FX
  vC = vec2((c.x - aSize.z) * aSize.x, max(0.0, up) * aSize.y);
  vTall = (1.0 - aSize.w) * aSize.y;
  vFoot = aPos.z;
  // (no two trees quite the same green)
  float own = fract(aSway.x * 5.31);
  vOwn = mix(vec3(0.9, 0.98, 1.0), vec3(1.13, 1.05, 0.86), own) * (0.93 + 0.14 * fract(aSway.x * 11.7));
  float r = 6.0 + aSize.x * 0.12;
  vSun = sunOnce(vec3(aPos.x, p.y + 3.0, aPos.z) + uSunDir * r) * cloudShade(aPos);
  vLampL = lampAt(aPos.xz + vec2(-aSize.x * 0.35, 6.0));
  vLampR = lampAt(aPos.xz + vec2(aSize.x * 0.35, 6.0));
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const FRAG = /* glsl */ `
${GLSL_LIGHT}
uniform sampler2D uAtlas;
uniform float uClipY;
varying vec2 vUv;
varying vec3 vWorld;
varying float vSeen;
varying float vShade;
varying float vClear;
#ifdef FX
varying vec2 vC;
varying float vSun;
varying vec3 vLampL;
varying vec3 vLampR;
varying float vTall;
varying float vFoot;
varying vec3 vOwn;
#endif
void main() {
  if (vWorld.y < uClipY) discard;
  vec4 c = texture2D(uAtlas, vUv);
  // (the picture holds its colours already thinned by how solid they are, so no dark fringe creeps in as it shrinks)
  c.rgb /= max(c.a, 0.02);
  // (0.24) the edge eased over about a pixel of the screen, not cut: no staircase round a leaf or a trunk
  // (eased inward only: nothing shows that a hard cut-off hid — a faint shadow painted under a tree stays unseen)
  float w = clamp(fwidth(c.a), 0.03, 0.12);
  float edge = smoothstep(0.45, 0.45 + 1.5 * w, c.a);
  if (edge < 0.03 || vSeen < 0.25) discard;
  // on a fight's ground, or in front of you, only a ghost of the tree stays (thinned in a fine scatter:
  // what is left of it does not hide you, as a faded wash with depth would)
#ifdef FX
  // ((3.0.5) leaf by leaf, not point by point: some sprays of the crown are left, and the bare wood; what is low hides nobody)
  float gone = vClear * smoothstep(26.0, 46.0, vTall) * smoothstep(0.2, 0.34, vC.y / max(vTall, 1.0));
  if (gone > 0.0 && mix(vnoise((vC * 0.17 + vFoot) * 0.62) * 0.72 + vnoise((vC * 0.17 + vFoot) * 1.9 + 5.3) * 0.28, scatter(), 0.08) < gone * 0.66) discard;
#else
  if (vClear > 0.02 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < vClear * 0.78) discard;
#endif
  if (inTheWay(vWorld) > 0.5) discard;
#ifdef FX
  // (3.1) and about you the leaves part (a trunk less than the crown over it, what is low hardly at all)
  float upTo = vC.y / max(vTall, 1.0);
  if (parted(vWorld, vFoot, vC * 0.17 + vFoot, step(0.24, upTo), smoothstep(16.0, 44.0, vTall)) > 0.5) discard;
  // (3.1) a crown is round: lit on the side the light comes from, deep below and behind, its own paint giving the leaves
  float k = clamp(upTo, 0.0, 1.0);
  vec3 n = normalize(vec3(vC.x / max(vTall * 0.42, 8.0), (k - 0.52) * 1.7, 0.75));
  float relief = dot(c.rgb, vec3(0.3, 0.59, 0.11));
  float lit = smoothstep(-0.35, 0.95, dot(n, uSunDir) + (relief - 0.35) * 0.5);
  vec3 amb = mix(uBounce * 0.8, uAmbient, clamp(n.y * 0.5 + 0.55, 0.0, 1.0));
  vec3 lamp = mix(vLampL, vLampR, clamp(0.5 + n.x * 0.6, 0.0, 1.0)) * (1.0 - 0.85 * smoothstep(20.0, 120.0, vC.y));
  c.rgb *= mix(vec3(1.0), vOwn, smoothstep(0.2, 0.45, upTo));
  vec3 col = c.rgb * (amb * (0.74 + 0.26 * smoothstep(0.0, 0.5, k)) + uSunColor * lit * vSun * 1.12 + lamp);
#else
  vec3 col = c.rgb * (uAmbient + uSunColor * 0.9) * vShade;
#endif
  // (the edge goes to ink as it thins, and is nearly solid by halfway: drawn nearest first — so a wood
  // costs no more than before — an edge over a crown behind it shows as a fine ink line, not a pale one)
  col = mix(vec3(0.16, 0.16, 0.15), col, smoothstep(0.15, 0.85, edge));
  gl_FragColor = vec4(haze(col, vWorld), smoothstep(0.03, 0.45, edge));
}
`;

/** Shelf-pack rectangles (w, h in pixels) into a strip `width` wide. */
function pack(rects, width, gap = 8) {
  const order = rects.map((r, i) => i).sort((a, b) => rects[b].h - rects[a].h);
  let x = 0;
  let y = 0;
  let row = 0;
  const out = [];
  for (const i of order) {
    const r = rects[i];
    if (x + r.w > width) {
      x = 0;
      y += row + gap;
      row = 0;
    }
    out[i] = { x, y };
    x += r.w + gap;
    row = Math.max(row, r.h);
  }
  return { at: out, height: y + row };
}

/**
 * (3.1) A wood is laid out by the map thicker than it need be drawn: seen from this low a crown stood over every bit of
 * ground, and what waits under it. Some are left out (a tree stops nobody: it is only to look at).
 */
const TALL = new Set(['pine', 'leaf', 'dark', 'bamboo', 'willow', 'poplar']);
function thinned(g, d) {
  if (!TALL.has(d.kind)) return true;
  const t = g.terr[idxOf(colOf(d.x), rowOf(d.y))];
  const keep = t === T.DEEP ? 0.25 : t === T.FOREST ? 0.52 : 1;
  return keep === 1 || hash2(Math.round(d.x), Math.round(d.y), 907) < keep;
}

/** (3.1) Pines, bushes and rocks up on the mountains: nobody goes there, and nothing of them stops anyone (only to look at). */
const GREEN = new Set([T.GRASS, T.TALLGRASS, T.HILL, T.FOREST, T.DEEP]);
function onThePeaks(g) {
  const out = [];
  for (let j = 1; j < ROWS - 1; j++) {
    for (let i = 1; i < COLS - 1; i++) {
      const k = j * COLS + i;
      if (g.terr[k] !== T.PEAK) continue;
      const h = hash2(i, j, 921);
      if (h > 0.085 || !GREEN.has(underMountain(REGION_IDS[g.reg[k]]))) continue;
      const x = (i + 0.2 + 0.6 * hash2(i, j, 922)) * CELL;
      const y = (j + 0.2 + 0.6 * hash2(i, j, 923)) * CELL;
      // (it wants a ledge to stand on)
      if (Math.hypot(heightAt(x + 14, y) - heightAt(x - 14, y), heightAt(x, y + 14) - heightAt(x, y - 14)) > 20) continue;
      const kind = h < 0.05 ? 'pine' : h < 0.068 ? 'bush' : 'rock';
      out.push({ kind, x, y, s: 0.72 + 0.35 * hash2(i, j, 924), v: Math.floor(hash2(i, j, 925) * 8) });
    }
  }
  return out;
}

export function createDecor(env) {
  const g = world();
  // the trees of the wild, and the great trees that stand as landmarks
  const items = [...g.decor.filter((d) => thinned(g, d)), ...onThePeaks(g), ...STRUCTURES.map((st, i) => ({ st, i })).filter(({ st }) => GREAT_TREES.has(st.sprite)).map(({ st, i }) => ({ kind: 'big', v: i, st, x: st.x, y: st.y + st.h / 2, s: 1 }))];
  // near ones first (the camera looks north): what they hide is never painted (a wood's crowns stand deep)
  items.sort((a, b) => b.y - a.y);
  // (six of each kind are enough to the eye, and leave room to paint them finer)
  const keyOf = (d) => `${d.kind}:${d.kind !== 'big' && d.v > 5 ? d.v - 3 : d.v}`;
  const kinds = [...new Set(items.map(keyOf))];
  const index = new Map(kinds.map((k, n) => [k, n]));

  const canvas = document.createElement('canvas');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.premultiplyAlpha = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 2;

  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const n = items.length;
  // every one of them, as laid out; and what of it goes to the GPU: only those about the view (update)
  const WIDE = { aPos: 3, aSway: 2, aSize: 4, aRect: 4 };
  const all = {};
  const sent = {};
  for (const [name, w] of Object.entries(WIDE)) {
    all[name] = new Float32Array(n * w);
    sent[name] = new THREE.InstancedBufferAttribute(new Float32Array(n * w), w);
    sent[name].setUsage(THREE.DynamicDrawUsage);
    quad.setAttribute(name, sent[name]);
  }
  items.forEach((d, k) => {
    all.aPos.set([d.x, heightAt(d.x, d.y), d.y], k * 3);
    all.aSway.set([(d.x * 0.013 + d.y * 0.007) % 6.283, SWAY[d.kind] || 0], k * 2);
  });
  quad.instanceCount = 0;
  let has = null; // the ground whose trees were last sent: [x0, z0, x1, z1]

  function send(x0, z0, x1, z1) {
    let m = 0;
    for (let k = 0; k < n; k++) {
      const x = all.aPos[k * 3];
      const z = all.aPos[k * 3 + 2];
      if (z > z1) continue;
      if (z < z0) break; // (laid out from the south up)
      if (x < x0 || x > x1) continue;
      for (const name in WIDE) {
        const w = WIDE[name];
        const to = sent[name].array;
        const from = all[name];
        for (let c = 0; c < w; c++) to[m * w + c] = from[k * w + c];
      }
      m++;
    }
    for (const name in WIDE) {
      sent[name].clearUpdateRanges();
      sent[name].addUpdateRange(0, m * WIDE[name]);
      sent[name].needsUpdate = true;
    }
    quad.instanceCount = m;
    has = [x0, z0, x1, z1];
  }

  const material = env.mat({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: { uAtlas: { value: tex } },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: true,
  });
  const mesh = new THREE.Mesh(quad, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  let season = null;

  function build(next) {
    season = next;
    SPRITE.shadows = false;
    const sprites = kinds.map((k) => {
      const [kind, v] = k.split(':');
      if (kind === 'big') return structureSprite(STRUCTURES[Number(v)], Number(v), season);
      return decorSprite(kind, Number(v), season);
    });
    SPRITE.shadows = true;
    const rects = sprites.map((sp) => ({ w: sp.c.width, h: sp.c.height }));
    // (wide enough that the whole of it is not much taller than it is wide)
    const area = rects.reduce((a, r) => a + (r.w + 8) * (r.h + 8), 0);
    const width = area > 2048 * 1900 ? 4096 : 2048;
    const { at, height } = pack(rects, width);
    const tall = Math.min(4096, Math.ceil(height / 256) * 256);
    // (another size than before: the picture on the GPU is made anew)
    if (canvas.width !== width || canvas.height !== tall) tex.dispose();
    canvas.width = width;
    canvas.height = tall;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    sprites.forEach((sp, i) => ctx.drawImage(sp.c, at[i].x, at[i].y));
    tex.needsUpdate = true;
    const W = canvas.width;
    const H = canvas.height;
    items.forEach((d, k) => {
      const i = index.get(keyOf(d));
      const sp = sprites[i];
      const { x, y } = at[i];
      all.aSize.set([sp.w * d.s, sp.h * d.s, sp.fx / sp.w, 1 - sp.fy / sp.h], k * 4);
      all.aRect.set([x / W, 1 - (y + sp.c.height) / H, (x + sp.c.width) / W, 1 - y / H], k * 4);
    });
    has = null;
  }

  return {
    mesh,
    geo: quad,
    atlas: material.uniforms.uAtlas,
    /** x0…z1: the ground whose trees may be seen (or cast a shadow into view). True when what is drawn has changed. */
    update(next, x0, z0, x1, z1) {
      if (next !== season) build(next);
      if (has && has[0] <= x0 && has[1] <= z0 && has[2] >= x1 && has[3] >= z1 && (has[2] - has[0]) * (has[3] - has[1]) < 3.2 * (x1 - x0) * (z1 - z0)) return false;
      const M = 260;
      send(x0 - M, z0 - M, x1 + M, z1 + M);
      return true;
    },
    dispose() {
      quad.dispose();
      material.dispose();
      tex.dispose();
    },
  };
}
