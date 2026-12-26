// Water in its bed: the great river and the mist beyond it, the lakes, and
// the stream ribboning down from 靈溪谷 to the lake. Clear in the shallows,
// dark where deep, with short ink ripples drifting on it and white water
// where the stream runs steep. (3.1) In the rich picture its face moves:
// it shows the sky and what stands about it (gl/mirror.js), glints where
// the sun catches it, and laps white along the shore.

import * as THREE from './three.js';
import { WORLD_W, WORLD_H, EDGE_RIVER, SEA_REGION, DEEP } from '../../world/geo.js';
import { heights, LEVEL } from '../../world/height.js';
import { GLSL_COMMON, GLSL_LIGHT } from './env.js';

const VERT = /* glsl */ `
attribute vec3 aFlow;
varying vec3 vPos;
varying vec3 vFlow;
void main() {
  vPos = position;
  vFlow = aFlow;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;

const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHT}
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform float uIce;
uniform float uRunning;
uniform vec2 uDrift;
uniform vec4 uAbyss;
#ifdef FX
uniform sampler2D uMirror;
uniform vec4 uMirrorOf;
uniform float uSea;
#endif
varying vec3 vPos;
varying vec3 vFlow;

// short ink strokes on the water, in loose rows, drifting
float ripples(vec2 p, float t) {
  vec2 g = p / vec2(28.0, 12.0);
  vec2 id = floor(g);
  vec2 f = fract(g);
  float r = hash12(id);
  if (r < 0.5) return 0.0;
  float cx = 0.25 + 0.5 * hash12(id + 7.1);
  float len = 0.22 + 0.2 * hash12(id + 3.7);
  float x = (f.x - cx) / len;
  if (abs(x) > 1.0) return 0.0;
  float yc = 0.5 + 0.18 * (x * x - 0.4);
  float d = abs(f.y - yc) * 12.0;
  float w = 0.55 * (1.0 - x * x) + 0.08;
  float fw = max(fwidth(d), 0.05);
  float line = 1.0 - smoothstep(w, w + fw * 1.5, d);
  return line * (0.55 + 0.45 * sin(t * 1.3 + r * 40.0));
}

void main() {
  float ground = groundAt(vPos.xz);
  float depth = vPos.y - ground;
  if (depth < -0.5) discard;
  vec3 col = mix(uShallow, uDeep, smoothstep(0.0, 22.0, depth));
  // (0.24) the deep is not one flat blue: slow darker currents, and the sky's pale streaks lying on it
  col *= 0.93 + 0.13 * vnoise(vPos.xz * 0.0065 + vec2(uTime * 0.012, 0.0));
  float sheen = smoothstep(0.52, 0.86, fbm2(vec2(vPos.x * 0.0035, vPos.z * 0.012) + vec2(uTime * 0.005, 0.0)));
  col = mix(col, uHaze * 1.03, sheen * 0.32 * (1.0 - uIce) * smoothstep(1.0, 6.0, depth));
  // (2.2) 歸墟 (geo.js DEEP): the sea going down into the dark — ink let into water, not a whirlpool
  // (docs/美術風格.md): black toward its middle, and at its edge the ink bleeding out, ragged, slowly moving
  if (uAbyss.z > 0.0) {
    float e = length((vPos.xz - uAbyss.xy) / uAbyss.zw);
    // (past 1.11 the noise can never bring the ink out: the rest of the sea skips it)
    if (e < 1.12) {
      float n = fbm2(vPos.xz * 0.0045 + vec2(uTime * 0.012, -uTime * 0.007));
      float ink = smoothstep(1.03, 0.84, e + (n - 0.5) * 0.16);
      col = mix(col, vec3(0.06, 0.07, 0.08), ink * 0.93);
    }
  }
  // along a stream the ripples run with the water; on still water they idle
  vec2 p = uRunning > 0.5 ? vec2(vFlow.x - uTime * 26.0, vFlow.y) : vPos.xz - uDrift * uTime;
#ifdef FX
  vec3 v = normalize(uCam - vPos);
  float px = length(fwidth(vPos.xz));
  // its small slopes: two sheets of waves crossing, a finer one over them (gone before it would only shimmer)
  float calm = 1.0 - 0.8 * uIce;
  vec2 lean = slopes(p * 0.021 + vec2(uTime * 0.05, uTime * 0.035)) * 0.6 + slopes(p.yx * 0.034 + vec2(-uTime * 0.045, uTime * 0.06)) * 0.4;
  vec2 fine = slopes(p * 0.09 + vec2(uTime * 0.13, -uTime * 0.1)) * (1.0 - smoothstep(1.2, 3.0, px));
  vec2 tilt = (lean * 0.8 + fine * 0.35) * calm;
  float still = 1.0 - uRunning * 0.75;
  // the light it takes in, and lets through to the bed
  float shine = sunAt(vPos, vec3(0.0, 1.0, 0.0)) * cloudShade(vPos);
  vec3 light = uAmbient * 0.95 + uSunColor * mix(0.55, 1.0, shine) * smoothstep(-0.12, 0.72, uSunDir.y) + lampAt(vPos.xz) * 0.45;
  vec3 body = col * light * (0.93 + 0.12 * (lean.x + lean.y));
  // the net of light on the bed where it is shallow
  float net = (1.0 - abs(2.0 * vnoise(p * 0.13 + lean * 0.5) - 1.0)) * (1.0 - abs(2.0 * vnoise(p.yx * 0.1 + 9.0 - lean * 0.6 + uTime * 0.06) - 1.0));
  body += uSunColor * smoothstep(0.5, 0.95, net) * 0.17 * shine * (1.0 - smoothstep(2.0, 9.0, depth)) * smoothstep(0.3, 1.6, depth) * calm;
  // what it shows: the sky (paler toward the far side), and what stands about it, broken by the waves
  float graze = 1.0 - max(v.y + (tilt.y * v.z + tilt.x * v.x) * 0.35, 0.0);
  float fres = 0.16 + 0.84 * graze * graze * graze;
  vec3 sky = mix(uAmbient * vec3(0.98, 1.06, 1.12) + uSunColor * 0.1, uHaze, smoothstep(0.2, 0.75, graze));
  vec2 at = gl_FragCoord.xy * uMirrorOf.zw + tilt * vec2(0.012, 0.03) * smoothstep(0.0, 5.0, depth);
  float level = uMirrorOf.y * (1.0 - smoothstep(1.5, 5.0, abs(vPos.y - uMirrorOf.x))) * still;
  vec4 m = texture2D(uMirror, clamp(at, 0.001, 0.999)) * level;
  col = mix(body, sky, clamp(fres * 1.05, 0.0, 0.85) * (1.0 - 0.35 * uRunning));
  col = mix(col, m.rgb / max(m.a, 0.02), m.a * (0.4 + 0.45 * fres) * (1.0 - 0.45 * uIce));
  // the sun caught on a thousand slopes
  // (here thick, there none, as the breeze goes over)
  vec3 h = normalize(normalize(v + uSunDir) * vec3(0.4, 1.0, 0.4) + vec3(tilt.x + fine.x * 0.5, 0.0, tilt.y + fine.y * 0.5) * 0.36);
  float glint = pow(max(h.y, 0.0), 420.0) * shine * smoothstep(0.5, 4.0, depth) * smoothstep(0.42, 0.78, vnoise(vPos.xz * 0.0085 + vec2(uTime * 0.03, uTime * 0.02)));
  col += uSunColor * glint * (1.5 + 1.2 * uSea) * calm;
  // short strokes of ink on it, fainter than on the flat map: the light does the rest
  col *= 1.0 - ripples(p, uTime) * 0.16 * (1.0 - uIce);
  // white water where the stream runs steep
  float steep = uRunning * smoothstep(0.04, 0.16, vFlow.z);
  float froth = steep * smoothstep(0.32, 0.7, vnoise(vec2(vFlow.x * 0.09 - uTime * 2.4, vFlow.y * 0.25)) * 0.65 + vnoise(vec2(vFlow.x * 0.27 - uTime * 5.0, vFlow.y * 0.6)) * 0.35);
  vec3 white = light * vec3(0.98, 1.0, 1.0);
  col = mix(col, white, froth * 0.75);
  // along the shore: a wet dark line, then white lapping in, broken, coming and going
  float wob = vnoise(vPos.xz * 0.045) * 2.0 + vnoise(vPos.xz * 0.13 + uTime * 0.12);
  float lap = sin(depth * (1.5 - 0.6 * uSea) + uTime * 1.15 + wob * 3.2);
  float surf = smoothstep(0.62, 0.97, lap) * (1.0 - smoothstep(1.2, 5.5 + 9.0 * uSea, depth)) * smoothstep(0.25, 0.6, vnoise(vPos.xz * 0.07 - uTime * 0.09)) * calm;
  float rim = 1.0 - smoothstep(0.15, 1.5, depth + (wob - 1.5) * 0.5);
  col = mix(col, white, clamp(surf * 0.6 + rim * 0.55, 0.0, 0.85) * still);
  col = mix(col, vec3(0.86, 0.9, 0.93) * light, uIce * 0.5);
  float a = mix(0.62, 0.96, smoothstep(0.0, 9.0, depth));
  a = max(a, max(rim, surf) * 0.8);
  if (uPour > 0.02) col += (uHaze * 0.3 + 0.1) * rainRings(p) * uPour * (1.0 - uIce);
  gl_FragColor = vec4(haze(col, vPos), a);
#else
  float rip = ripples(p, uTime);
  col = mix(col, vec3(0.16, 0.17, 0.18), rip * 0.32 * (1.0 - uIce));
  // white water where the stream runs steep
  float steep = uRunning * smoothstep(0.04, 0.16, vFlow.z);
  float froth = steep * smoothstep(0.3, 0.7, vnoise(vec2(vFlow.x * 0.09 - uTime * 2.4, vFlow.y * 0.25)));
  col = mix(col, vec3(0.95, 0.96, 0.95), froth * 0.7);
  // a pale rim where it laps the shore, and the bank inked in one line just inside it
  float edge = 1.0 - smoothstep(0.2, 3.0, depth);
  col = mix(col, vec3(0.93, 0.93, 0.88), edge * 0.55);
  float bank = 1.0 - smoothstep(0.6, 1.8, abs(depth - 1.6) / max(fwidth(depth), 1e-3));
  col = mix(col, vec3(0.2, 0.21, 0.22), bank * 0.42 * (1.0 - smoothstep(1800.0, 3200.0, distance(uCam, vPos))));
  // ice in winter on still water
  col = mix(col, vec3(0.86, 0.9, 0.93), uIce * 0.65);
  col *= uAmbient + uSunColor * 0.9;
  float a = mix(0.55, 0.9, smoothstep(0.0, 10.0, depth));
  gl_FragColor = vec4(haze(col, vPos), a);
#endif
}
`;

function material(env, running, drift = [0, 0]) {
  return env.mat({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uShallow: { value: new THREE.Color(0.56, 0.68, 0.7) },
      uDeep: { value: new THREE.Color(0.3, 0.42, 0.48) },
      uIce: { value: 0 },
      uRunning: { value: running ? 1 : 0 },
      // (the open sea: longer waves, more surf)
      uSea: { value: SEA_REGION && !running ? 1 : 0 },
      uDrift: { value: new THREE.Vector2(...drift) },
      uAbyss: { value: new THREE.Vector4(...(DEEP ? [DEEP.at[0], DEEP.at[1], DEEP.r[0], DEEP.r[1]] : [0, 0, 0, 0])) },
    },
    transparent: true,
    depthWrite: false,
  });
}

/** A flat sheet of water (x0..x1, y0..y1) at a level. */
function sheet(x0, y0, x1, y1, level) {
  const geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 1, 1);
  geo.rotateX(-Math.PI / 2);
  geo.translate((x0 + x1) / 2, level, (y0 + y1) / 2);
  geo.setAttribute('aFlow', new THREE.BufferAttribute(new Float32Array(12), 3));
  return geo;
}

/** An ellipse of water. */
function pond(cx, cy, rx, ry, level) {
  const geo = new THREE.CircleGeometry(1, 48);
  geo.rotateX(-Math.PI / 2);
  geo.scale(rx, 1, ry);
  geo.translate(cx, level, cy);
  geo.setAttribute('aFlow', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3));
  return geo;
}

/** A ribbon of water along a stream's course, following its falling surface. */
function ribbon(pts, half) {
  const n = pts.length;
  const pos = new Float32Array(n * 2 * 3);
  const flow = new Float32Array(n * 2 * 3);
  let s = 0;
  for (let k = 0; k < n; k++) {
    const a = pts[Math.max(0, k - 1)];
    const b = pts[Math.min(n - 1, k + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    const slope = Math.abs(b[2] - a[2]) / len;
    if (k) s += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    const [x, y, z] = pts[k];
    pos.set([x + nx * half, z, y + ny * half, x - nx * half, z, y - ny * half], k * 6);
    flow.set([s, half, slope, s, -half, slope], k * 6);
  }
  const idx = [];
  for (let k = 0; k < n - 1; k++) {
    const a = k * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aFlow', new THREE.BufferAttribute(flow, 3));
  geo.setIndex(idx);
  return geo;
}

export function createWater(env) {
  const H = heights();
  const group = new THREE.Group();
  group.name = 'water';
  const still = material(env, false, [1.5, 0.4]);
  const flowing = material(env, false, [0, 7]);
  const running = material(env, true);
  const mats = [still, flowing, running];

  // the great river, and the mist-hung water beyond it, to the world's edge and past it (a map whose edge is a river;
  // (2.0) on the sea, the sea too — the one sheet that the tide lifts and lets down)
  const river = H.streams.find((r) => r.id === EDGE_RIVER);
  let wide = null;
  let west = -1e9;
  if (river) {
    let minX = WORLD_W;
    for (const [x] of river.pts) minX = Math.min(minX, x);
    west = minX - river.width / 2 - 260;
    wide = new THREE.Mesh(sheet(minX - river.width / 2 - 260, -600, WORLD_W + 2400, WORLD_H + 1200, LEVEL.river), flowing);
    group.add(wide);
  } else if (SEA_REGION) {
    // ((2.2) a map that is sea on every side, with no river at all: 歸墟一帶)
    wide = new THREE.Mesh(sheet(-2400, -1200, WORLD_W + 2400, WORLD_H + 1200, LEVEL.river), flowing);
    group.add(wide);
  }
  for (const L of H.lakes) group.add(new THREE.Mesh(pond(L.cx, L.cy, L.rx * 1.3, L.ry * 1.3, L.level), still));
  for (const r of H.streams) {
    if (r.id === EDGE_RIVER) continue;
    group.add(new THREE.Mesh(ribbon(r.pts, r.width / 2 + 22), running));
  }
  for (const m of group.children) {
    m.renderOrder = 5;
    m.matrixAutoUpdate = false;
  }

  return {
    group,
    /** (3.1) The level the open water stands at now. */
    get open() {
      return wide ? LEVEL.river + wide.position.y : null;
    },
    /** … and whether there is any so far along the map. */
    openAt: (x) => (wide && x > west ? LEVEL.river + wide.position.y : null),
    /** (2.0) How far above (or below) its level the tide has the open water. */
    tide(dy) {
      if (!wide || Math.abs(wide.position.y - dy) < 0.01) return;
      wide.position.y = dy;
      wide.updateMatrix();
    },
    /** back: (2.2) 甲子七夕 (world/ferryman.js) — the great river runs backwards tonight: its ripples drift upstream. */
    update(season, back = false) {
      flowing.uniforms.uDrift.value.set(0, back ? -9 : 7);
      still.uniforms.uIce.value = season === 'winter' ? 1 : 0;
      const tint = { spring: [0.56, 0.68, 0.7], summer: [0.5, 0.66, 0.68], autumn: [0.56, 0.64, 0.66], winter: [0.66, 0.74, 0.8] }[season];
      for (const m of mats) m.uniforms.uShallow.value.setRGB(...tint);
    },
    dispose() {
      for (const m of group.children) m.geometry.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
