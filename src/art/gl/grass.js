// (3.1) What grows underfoot about you: tufts of grass painted blade by blade,
// flowers in the warm months, ferns under the trees, pebbles where nothing
// grows. Every tuft takes the colour of the ground it stands on, leans as
// the wind goes over in waves, and gives way round your feet. Only near the
// eye, and only where such things would be (a small picture of the map says
// where, how thick and how tall). The tufts are laid on a grid that follows
// you, each always at the same spot of the world: walking on brings new
// ones without moving the old.

import * as THREE from './three.js';
import { T, CELL, COLS, ROWS, SECT } from '../../world/geo.js';
import { world, hash2, REGION_IDS, rowOf, colOf } from '../../world/terrain.js';
import { underMountain } from '../worldview.js';
import { STRUCTURES } from '../../world/places.js';
import { stream, hashStr } from '../../core/rng.js';
import { GLSL_COMMON, GLSL_LIGHT, GLSL_LIGHT_VERT } from './env.js';

const GAP = 11.5; // a tuft to every so many steps
const CW = 128; // a cell of the picture of tufts, in its own points
const CH = 96;
const PER = 8; // cells to a row: grass, grass in flower, and the rest (three pebbles, three ferns, two of dry stalks)
const ROWS_OF = 3;

const VERT = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHT_VERT}
attribute vec2 aCell;
uniform vec2 uGrid;
uniform vec2 uMid;
uniform float uReach;
uniform float uStretch;
uniform float uBloom;
uniform float uThick;
uniform float uSnow;
uniform vec3 uMe;
uniform vec3 uClear;
uniform sampler2D uMeadow;
uniform sampler2D uGlobal;
uniform vec2 uGust;
varying vec2 vUv;
varying vec3 vDeep;
varying vec3 vTip;
varying vec3 vFlower;
varying vec3 vWorld;
void main() {
  // this tuft's own spot of the world
  vec2 cell = floor(uGrid) + aCell;
  float h1 = hash12(cell + 3.1);
  float h2 = hash12(cell * 1.7 + 11.3);
  vec2 root = (cell + 0.5 + (vec2(h1, h2) - 0.5) * 1.1) * ${GAP.toFixed(1)};
  vec4 m = texture2D(uMeadow, root / uWorld);
  m.r *= uThick;
  // (under snow: little of it stands out, and that is straw, white at the tips)
  vec3 ground = texture2D(uGlobal, vec2(root.x / uWorld.x, 1.0 - root.y / uWorld.y)).rgb;
  float frost = smoothstep(0.78, 0.89, dot(ground, vec3(0.299, 0.587, 0.114)));
  m.r *= 1.0 - 0.7 * frost;
  float h3 = hash12(cell * 0.7 + 29.0);
  float fade = 1.0 - smoothstep(uReach * 0.72, uReach, length((root - uMid) * vec2(0.78, 1.0)));
  // (nothing grows here, or it is too far off, or never seen: no more work)
  bool stone = h3 > m.r && h1 < m.b;
  if ((h3 > m.r && !stone) || fade < 0.02 || seenAt(root) < 0.45) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  // (nor on a face too steep to hold it)
  float slope = length(vec2(groundAt(root + vec2(8.0, 0.0)) - groundAt(root - vec2(8.0, 0.0)), groundAt(root + vec2(0.0, 8.0)) - groundAt(root - vec2(0.0, 8.0)))) / 16.0;
  if (slope > 0.34 + 0.3 * h2) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  float h4 = hash12(cell * 2.3 + 7.0);
  float pick = floor(h4 * 7.99);
  float row = 0.0;
  bool fern = !stone && h2 < m.a;
  // (flowers come in drifts)
  bool flower = !stone && !fern && vnoise(root * 0.006 + 41.0) > 0.52 && h1 < uBloom * 0.58;
  if (stone) { row = 2.0; pick = floor(h4 * 2.99); }
  else if (fern) { row = 2.0; pick = 3.0 + floor(h4 * 2.99); }
  else if (flower) row = 1.0;
  float size = (stone ? 0.55 + 0.4 * h2 : 0.62 + 0.62 * h2 * (0.4 + m.g)) * fade;
  vec2 wh = vec2(26.0, 19.5) * size * (stone ? vec2(1.0) : vec2(1.0, 0.72 + 0.75 * m.g));
  float flip = h1 > 0.5 ? 1.0 : -1.0;
  vec2 c = position.xy;
  float g = groundAt(root);
  vec3 p = vec3(root.x + c.x * wh.x * flip, g - 0.8, root.y);
  // the wind goes over in waves; your step presses the grass down and aside
  float wave = vnoise(root * 0.0105 - uGust * uTime * 0.6);
  vec2 off = root - uMe.xy;
  float near = (1.0 - smoothstep(6.0, 21.0, length(off * vec2(1.0, 1.25)))) * uMe.z;
  float tall = wh.y * uStretch * (1.0 - near * 0.45);
  if (!stone) {
    vec2 lean = uGust * (smoothstep(0.35, 0.85, wave) * 0.42 + 0.05 * sin(uTime * 2.7 + h3 * 6.28 + root.x * 0.05)) + normalize(off + 0.001) * near * 0.75;
    p.x += lean.x * c.y * tall;
    p.z += lean.y * c.y * tall * 0.6;
  }
  p.y += c.y * tall;
  vUv = vec2((pick + 0.5 + c.x * 0.94) / ${PER.toFixed(1)}, 1.0 - (row + 1.0 - c.y * 0.97 - 0.015) / ${ROWS_OF.toFixed(1)});
  // its colours: the ground's own, deep at the root, paler at the tip
  float dry = h1 * 0.7 + 0.3 * wave;
  vDeep = ground * mix(vec3(0.6, 0.72, 0.6), vec3(0.66, 0.7, 0.54), dry);
  vTip = ground * mix(vec3(1.0, 1.1, 0.8), vec3(1.2, 1.12, 0.78), dry) + 0.015;
  vDeep = mix(vDeep, mix(vec3(0.42, 0.36, 0.27), vec3(0.52, 0.45, 0.34), dry), frost * 0.9);
  vTip = mix(vTip, mix(vec3(0.76, 0.68, 0.53), vec3(0.88, 0.85, 0.8), h2), frost * 0.9);
  if (fern) { vDeep *= vec3(0.72, 0.88, 0.78); vTip *= vec3(0.78, 1.0, 0.8); }
  if (stone) { vDeep = mix(ground, vec3(0.5, 0.49, 0.46), 0.6) * 0.62; vTip = mix(ground, vec3(0.8, 0.78, 0.73), 0.65) * 1.08; }
  vTip = mix(vTip, vec3(1.0, 1.0, 1.02), uSnow * 0.5);
  float hue = hash12(floor(root / 90.0));
  vFlower = hue < 0.3 ? vec3(0.98, 0.96, 0.92) : hue < 0.52 ? vec3(0.96, 0.66, 0.74) : hue < 0.74 ? vec3(0.98, 0.82, 0.36) : hue < 0.9 ? vec3(0.66, 0.62, 0.9) : vec3(0.93, 0.42, 0.34);
  float sun = sunOnce(vec3(root.x, g + 5.0, root.y) + uSunDir * 4.0) * cloudShade(p) * smoothstep(-0.12, 0.72, uSunDir.y) * (1.0 - 0.85 * folkAt(root));
  vec3 amb = uAmbient;
  vec3 lamp = lampAt(root);
  // (a blade lets the light through: a touch brighter toward the tip)
  vec3 light = amb * (0.86 + 0.14 * c.y) + uSunColor * sun * (0.8 + 0.32 * c.y + 0.12 * wave * c.y) + lamp * 0.8;
  vDeep *= light;
  vTip *= light;
  vFlower *= light;
  vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const FRAG = /* glsl */ `
${GLSL_LIGHT}
uniform sampler2D uTufts;
varying vec2 vUv;
varying vec3 vDeep;
varying vec3 vTip;
varying vec3 vFlower;
varying vec3 vWorld;
void main() {
  vec4 c = texture2D(uTufts, vUv);
  if (c.a < 0.4) discard;
  c.rgb /= c.a;
  vec3 col = mix(vDeep, vTip, c.r);
  col = mix(col, vFlower * (0.62 + 0.45 * c.b), c.g);
  gl_FragColor = vec4(haze(col, vWorld), 1.0);
}
`;

/** The tufts, painted in tones (red: root to tip; green: a flower, blue: how light it is), coloured where they stand. */
function paintTufts() {
  const canvas = document.createElement('canvas');
  canvas.width = CW * PER;
  canvas.height = CH * ROWS_OF;
  const ctx = canvas.getContext('2d');
  const tone = (t, f = 0, b = 0) => `rgb(${Math.round(255 * Math.max(0, Math.min(1, t)))},${Math.round(255 * f)},${Math.round(255 * b)})`;
  const K = 4.6; // points to a step
  const blade = (x, y, h, lean, t0, t1, w) => {
    const g = ctx.createLinearGradient(0, y, 0, y - h);
    g.addColorStop(0, tone(t0));
    g.addColorStop(1, tone(t1));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x - w * 0.3 + lean * 0.22, y - h * 0.62, x + lean, y - h);
    ctx.quadraticCurveTo(x + w * 0.55 + lean * 0.22, y - h * 0.55, x + w / 2, y);
    ctx.fill();
  };
  const cell = (row, i, draw) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(i * CW + 1, row * CH + 1, CW - 2, CH - 2);
    ctx.clip();
    ctx.translate((i + 0.5) * CW, (row + 1) * CH - 4);
    ctx.scale(K, K);
    draw(stream(hashStr(`tuft:${row}:${i}`)), i);
    ctx.restore();
  };
  const grass = (rnd, n, tall = 1) => {
    const all = Array.from({ length: n }, (_, i) => ({ k: (i + 0.5) / n - 0.5, d: rnd() }));
    all.sort((a, b) => a.d - b.d);
    // (the far blades deep, the near ones paler: a tuft has an inside)
    for (const { k, d } of all) {
      const h = (8 + 9 * rnd()) * (1 - Math.abs(k) * 0.75) * tall;
      blade(k * 17 + (rnd() - 0.5) * 1.6, 0, h, k * 9 + (rnd() - 0.5) * 3.4, 0.02 + d * 0.22, 0.38 + d * 0.62, 1.25 + rnd() * 0.5);
    }
  };
  for (let i = 0; i < PER; i++) {
    cell(0, i, (rnd) => grass(rnd, 17 + (i % 3) * 3, i % 4 === 3 ? 0.72 : 1));
    cell(1, i, (rnd) => {
      grass(rnd, 13, 0.8);
      const heads = 2 + Math.floor(rnd() * 3);
      for (let k = 0; k < heads; k++) {
        const x = (rnd() - 0.5) * 15;
        const h = 8 + rnd() * 8;
        blade(x * 0.6, 0, h, x * 0.4, 0.2, 0.55, 0.7);
        const r = 1.35 + rnd() * 0.5;
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * 6.283 + rnd() * 0.4;
          ctx.fillStyle = tone(0.8, 1, 0.65 + rnd() * 0.35);
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * r * 0.75, -h + Math.sin(a) * r * 0.6, r * 0.72, r * 0.55, a, 0, 6.283);
          ctx.fill();
        }
        ctx.fillStyle = tone(1, 0.35, 0.2);
        ctx.beginPath();
        ctx.arc(x, -h, r * 0.4, 0, 6.283);
        ctx.fill();
      }
    });
  }
  // pebbles: a lit top, a dark foot, a blade or two beside
  for (let i = 0; i < 3; i++) {
    cell(2, i, (rnd) => {
      for (let k = 0; k < 2 + i; k++) {
        const x = (rnd() - 0.5) * 14;
        const r = 2 + rnd() * 2.6;
        const g = ctx.createLinearGradient(0, -r * 1.35, 0, 0.4);
        g.addColorStop(0, tone(0.95));
        g.addColorStop(0.55, tone(0.55));
        g.addColorStop(1, tone(0.05));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x - r * 1.15, 0.3);
        ctx.quadraticCurveTo(x - r * 1.2, -r * 0.8, x - r * 0.3, -r * 1.25);
        ctx.quadraticCurveTo(x + r * 0.8, -r * 1.3, x + r * 1.15, -r * 0.35);
        ctx.quadraticCurveTo(x + r * 1.3, 0.2, x + r, 0.4);
        ctx.fill();
      }
    });
  }
  // ferns: fronds arching out from one root, their leaflets getting shorter to the tip
  for (let i = 3; i < 6; i++) {
    cell(2, i, (rnd) => {
      const n = 6 + (i % 2);
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) / n - 0.5;
        const len = 11 + rnd() * 5;
        const d = 0.25 + rnd() * 0.75;
        for (let q = 1; q < 11; q++) {
          const u = q / 11;
          const x = s * len * 1.7 * u;
          const y = -len * (u * 1.25 - u * u * (0.55 + Math.abs(s) * 0.9));
          const l = 3.1 * (1 - u) + 0.6;
          for (const side of [-1, 1]) {
            ctx.fillStyle = tone((0.1 + 0.8 * u) * d + (side < 0 ? 0.12 : 0));
            ctx.beginPath();
            ctx.ellipse(x + side * l * 0.45, y + 0.4, l * 0.62, 0.62, side * (0.5 - u * 0.2) + s, 0, 6.283);
            ctx.fill();
          }
        }
      }
    });
  }
  for (let i = 6; i < 8; i++) cell(2, i, (rnd) => { for (let k = 0; k < 9; k++) blade((rnd() - 0.5) * 14, 0, 6 + rnd() * 9, (rnd() - 0.5) * 9, 0.35, 0.95, 0.75); });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.premultiplyAlpha = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  return tex;
}

/** What grows where, one point to a cell of the map. r: how thick; g: how tall; b: pebbles; a: ferns among it. */
export function meadowMap() {
  const g = world();
  const GROWS = {
    [T.GRASS]: [0.62, 0.42, 0.03, 0], [T.TALLGRASS]: [0.98, 1, 0.02, 0.02], [T.FOREST]: [0.6, 0.55, 0.05, 0.22], [T.DEEP]: [0.62, 0.72, 0.05, 0.42],
    [T.FARM]: [0.5, 0.3, 0.02, 0], [T.HILL]: [0.36, 0.32, 0.12, 0.03], [T.WASTE]: [0.12, 0.3, 0.1, 0], [T.SAND]: [0.05, 0.3, 0.035, 0], [T.DUNE]: [0.012, 0.4, 0.01, 0],
    [T.SNOW]: [0.035, 0.4, 0.02, 0], [T.ROAD]: [0.02, 0.1, 0.045, 0], [T.TRAIL]: [0.1, 0.2, 0.05, 0], [T.CLIFF]: [0.05, 0.3, 0.05, 0],
  };
  const d = new Uint8Array(COLS * ROWS * 4);
  const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const k = j * COLS + i;
      // (a mountain, where it is not too steep: what grows on the ground it is made of, thinner, with more stones)
      const peak = g.terr[k] === T.PEAK;
      let [thick, tall, stones, ferns] = GROWS[peak ? underMountain(REGION_IDS[g.reg[k]]) : g.terr[k]] || [0, 0, 0, 0];
      if (peak) [thick, stones] = [thick * 0.75, stones + 0.05];
      // in drifts: thick here, thin there
      const n = 0.45 + 0.75 * hash2(i >> 2, j >> 2, 78) + 0.35 * hash2(i >> 1, j >> 1, 77);
      d[k * 4] = byte(thick * Math.min(1.35, n));
      d[k * 4 + 1] = byte(tall * (0.65 + 0.7 * hash2(i >> 1, j >> 1, 80)));
      d[k * 4 + 2] = byte(stones);
      d[k * 4 + 3] = byte(ferns);
    }
  }
  // nothing grows through a floor, and little where people walk about their doors
  for (const st of STRUCTURES) {
    if (!st.w || st.sprite === 'bigtree' || st.sprite === 'bigpoplar') continue;
    const [w, h] = st.rot % 180 ? [st.h, st.w] : [st.w, st.h];
    const R = 44;
    for (let j = Math.floor((st.y - h / 2 - R) / CELL); j <= (st.y + h / 2 + R) / CELL; j++) {
      for (let i = Math.floor((st.x - w / 2 - R) / CELL); i <= (st.x + w / 2 + R) / CELL; i++) {
        if (i < 0 || j < 0 || i >= COLS || j >= ROWS) continue;
        const x = (i + 0.5) * CELL;
        const y = (j + 0.5) * CELL;
        const out = Math.hypot(Math.max(0, Math.abs(x - st.x) - w / 2), Math.max(0, Math.abs(y - st.y) - h / 2));
        const k = (j * COLS + i) * 4;
        d[k] = out < CELL * 0.6 ? 0 : Math.min(d[k], byte(0.2 + 0.4 * (out / R)));
        if (out < CELL * 0.6) d[k + 2] = 0;
      }
    }
  }
  // nor on a stair people climb (buildings.js stair)
  const to = SECT?.stair || { endY: 1330, footY: 1800 };
  for (const r of SECT ? g.roads : []) {
    if (r.pts[r.pts.length - 1][1] !== to.endY) continue;
    for (const [x, y] of r.path) {
      if (y > to.footY + CELL) continue;
      for (let j = rowOf(y - 34); j <= rowOf(y + 34); j++) for (let i = colOf(x - 34); i <= colOf(x + 34); i++) d.fill(0, (j * COLS + i) * 4, (j * COLS + i) * 4 + 3);
    }
  }
  const tex = new THREE.DataTexture(d, COLS, ROWS, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** What the ground is made of, one point to a cell. r: dressed stone; g: sand; b: snow; a: trodden earth. */
export function groundKinds() {
  const { terr } = world();
  const IS = { [T.PAVED]: 0, [T.SAND]: 1, [T.DUNE]: 1, [T.SNOW]: 2, [T.ICE]: 2, [T.ROAD]: 3, [T.TRAIL]: 3, [T.FARM]: 3 };
  const d = new Uint8Array(COLS * ROWS * 4);
  for (let k = 0; k < COLS * ROWS; k++) {
    const c = IS[terr[k]];
    if (c !== undefined) d[k * 4 + c] = 255;
  }
  const tex = new THREE.DataTexture(d, COLS, ROWS, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** How freely flowers come, season by season. */
const BLOOM = { spring: 1, summer: 0.7, autumn: 0.3, winter: 0 };

export function createGrass(env, globalTex, meadow, { across = 108, deep = 96 } = {}) {
  const tufts = paintTufts();
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const cells = new Float32Array(across * deep * 2);
  // (near ones first: what they hide is not painted)
  for (let j = 0, n = 0; j < deep; j++) for (let i = 0; i < across; i++, n++) cells.set([i - across / 2, deep / 2 - j], n * 2);
  geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 2));
  geo.instanceCount = across * deep;
  const grid = { value: new THREE.Vector2() };
  const mid = { value: new THREE.Vector2() };
  const gust = { value: new THREE.Vector2(0.95, 0.25) };
  const bloom = { value: 1 };
  const thick = { value: 1 };
  const mat = env.mat({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: { uGrid: grid, uMid: mid, uReach: { value: (Math.min(across * 0.78, deep) / 2) * GAP }, uMeadow: { value: meadow }, uGlobal: globalTex, uGust: gust, uBloom: bloom, uThick: thick, uTufts: { value: tufts } },
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 0.5;
  return {
    mesh,
    /** The grid follows the middle of what the eye takes in (x, z), by whole tufts. */
    /** blooms, grows: how freely flowers come and how thick it stands here (1: as the season and the map have it). */
    update(x, z, season, wind = 1, blooms = 1, grows = 1) {
      grid.value.set(Math.floor(x / GAP), Math.floor(z / GAP));
      mid.value.set(x, z);
      gust.value.set(0.95 * wind, 0.25 * wind);
      bloom.value = (BLOOM[season] ?? 0) * blooms;
      thick.value = grows;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      tufts.dispose();
    },
  };
}
