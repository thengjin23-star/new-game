// What is in the air, hung in the world itself and not laid flat on the
// glass: petals and leaves coming down among the houses, snow, rain and the
// rings it strikes from the ground, blown sand, spirit motes, dust that only
// shows where the sun falls, and the shafts of light that come down through a
// wood of a morning. What is near you is large and soft, what is far off
// small, and a wall hides what is behind it.
//
// None of it is kept track of: where each one is comes from the hour and its
// own number, in a box that goes with you.

import * as THREE from './three.js';
import { GLSL_COMMON, GLSL_LIGHT_VERT } from './env.js';

const FLAKE = 0; // flat, turning over as it comes down
const ROUND = 1; // a soft round
const STREAK = 2; // a stroke along the way it goes

/**
 * n: how many in a box the size of a phone's picture; size: how large, and how much that differs; go: which way (x, up,
 * z; units a second); sway, spin; col: from one colour to another; a: how solid. shine: gives light of its own; sunlit:
 * seen only where the sun falls on it; long: a streak's length; form: 0 petal, 1 leaf, 2 paper.
 */
const KINDS = {
  petal: { is: FLAKE, n: 210, size: [3.1, 1.4], go: [11, -15, 4], sway: 14, spin: 1.5, col: [[1.0, 0.7, 0.75], [1.0, 0.92, 0.93]], a: 0.95, form: 0 },
  leaf: { is: FLAKE, n: 170, size: [3.9, 1.7], go: [14, -19, 5], sway: 17, spin: 1.3, col: [[0.8, 0.33, 0.1], [0.95, 0.72, 0.2]], a: 0.96, form: 1 },
  darkleaf: { is: FLAKE, n: 100, size: [3.4, 1.5], go: [7, -14, 3], sway: 15, spin: 1.1, col: [[0.2, 0.29, 0.17], [0.4, 0.47, 0.24]], a: 0.95, form: 1 },
  paper: { is: FLAKE, n: 90, size: [4.2, 2.2], go: [9, -13, 2], sway: 20, spin: 0.9, col: [[0.93, 0.87, 0.72], [0.99, 0.96, 0.86]], a: 0.97, form: 2 },
  ash: { is: FLAKE, n: 120, size: [1.5, 0.8], go: [6, -6, 2], sway: 11, spin: 1.2, col: [[0.4, 0.38, 0.36], [0.62, 0.6, 0.57]], a: 0.85, form: 0 },
  seed: { is: ROUND, n: 80, size: [2, 0.9], go: [9, -2.4, 3], sway: 22, spin: 0, col: [[0.98, 0.97, 0.92], [1, 1, 0.98]], a: 0.85 },
  snow: { is: ROUND, n: 620, size: [1.7, 1], go: [12, -46, 5], sway: 9, spin: 0, col: [[0.97, 0.985, 1], [1, 1, 1]], a: 0.96 },
  mote: { is: ROUND, n: 120, size: [3.4, 1.6], go: [2, 6, 0.5], sway: 13, spin: 0, col: [[0.42, 0.95, 0.78], [0.8, 1, 0.9]], a: 0.85, shine: 1.25 },
  dust: { is: ROUND, n: 170, size: [2.6, 1.3], go: [4, 1.2, 1.5], sway: 15, spin: 0, col: [[1, 0.9, 0.7], [1, 0.97, 0.86]], a: 0.9, shine: 1.25, sunlit: 1 },
  rain: { is: STREAK, n: 1050, size: [0.62, 0.24], go: [70, -560, 26], long: 46, sway: 0, spin: 0, col: [[0.86, 0.91, 1], [1, 1.04, 1.1]], a: 0.62 },
  storm: { is: STREAK, n: 1500, size: [0.7, 0.28], go: [190, -620, 50], long: 54, sway: 0, spin: 0, col: [[0.86, 0.91, 1], [1, 1.04, 1.1]], a: 0.66 },
  blizzard: { is: STREAK, n: 1000, size: [1.5, 0.8], go: [430, -84, 70], long: 13, sway: 12, spin: 0, col: [[0.95, 0.97, 1], [1, 1, 1]], a: 0.85 },
  sand: { is: STREAK, n: 760, size: [0.7, 0.4], go: [470, -16, 40], long: 30, sway: 8, spin: 0, col: [[0.72, 0.53, 0.3], [0.9, 0.73, 0.48]], a: 0.5 },
};
const MAX = 2000;

const VERT = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHT_VERT}
attribute vec4 aSeed;
uniform vec3 uMid;
uniform vec3 uBox;
uniform vec3 uGone;   // how far the air has carried them
uniform vec3 uWay;    // which way they go
uniform vec4 uHow;    // size, how much it differs, sway, spin
uniform vec4 uIs;     // flake 0, round 1, streak 2; a streak's length; gives light; seen only in the sun
uniform vec3 uColA;
uniform vec3 uColB;
uniform float uSolid;
uniform float uAmt;
uniform float uEye;   // how far off you are from the eye
varying vec2 vC;
varying vec4 vCol;
varying float vSoft;
varying float vPick;
void main() {
  float pick = fract(aSeed.x * 7.13 + aSeed.y * 3.71 + aSeed.z * 5.37);
  vPick = pick;
  float own = 0.7 + 0.6 * aSeed.w;
  vec3 p = aSeed.xyz * uBox + uGone * own;
  vec2 lo = uMid.xz - uBox.xz * vec2(0.5, 0.6);
  p.xz = lo + mod(p.xz - lo, uBox.xz);
  float h = mod(p.y, uBox.y);
  float ph = aSeed.x * 41.0 + aSeed.z * 17.0;
  p.x += sin(uTime * (0.6 + aSeed.w * 0.9) + ph) * uHow.z;
  p.z += cos(uTime * (0.5 + aSeed.y * 0.8) + ph * 1.3) * uHow.z * 0.6;
  p.y = groundAt(p.xz) + h;
  float d = distance(cameraPosition, p);
  // (just before the eye: larger and softer, then gone)
  float near = 1.0 - smoothstep(0.3, 0.72, d / uEye);
  vSoft = near;
  float size = uHow.x + uHow.y * (aSeed.w * 2.0 - 1.0);
  float a = uSolid * smoothstep(0.0, 7.0, h) * (1.0 - smoothstep(0.82, 1.0, h / uBox.y)) * smoothstep(0.1, 0.24, d / uEye);
  if (pick > uAmt || seenAt(p.xz) < 0.4) a = 0.0;
  size *= 1.0 + near * (uIs.x > 1.5 ? 0.6 : 1.5);
  a *= 1.0 - near * 0.62;
  // (never less than about a point of the screen: thinner, not smaller, further off)
  float least = d * 0.0013;
  a *= min(1.0, size / least);
  size = max(size, least);
  vec3 q = p;
  float face = 1.0;
  vC = position.xy;
  if (uIs.x < 0.5) {
    float s = uTime * uHow.w * (0.7 + aSeed.y) + ph;
    vec3 u = normalize(vec3(cos(s), 0.55 * sin(s * 0.83), 0.8 * sin(s)));
    vec3 w = normalize(cross(u, vec3(sin(s * 0.61 + ph), 1.3, cos(s * 0.47))));
    face = abs(dot(cross(u, w), normalize(vec3(0.3, 0.8, 0.5))));
    q += (u * position.x + w * position.y) * size;
  } else if (uIs.x < 1.5) {
    q += (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * position.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * position.y) * size;
  } else {
    vec3 way = normalize(uWay);
    vec3 side = normalize(cross(way, p - cameraPosition));
    q += side * position.x * size - way * (position.y * 0.5 + 0.5) * uIs.y * own;
  }
  vec3 col = mix(uColA, uColB, fract(aSeed.w * 5.3 + aSeed.x * 3.1));
  if (uIs.z > 0.0) {
    // what shines of itself comes and goes; what only shows in the sun, where the sun is
    float beat = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (0.7 + aSeed.y) + ph * 3.0), 2.0);
    col *= uIs.z * beat;
    if (uIs.w > 0.5) col *= uSunColor * 1.7 * sunOnce(p) * cloudShade(p);
  } else {
    col *= uAmbient * 1.06 + uSunColor * (0.45 + 0.6 * face) * sunOnce(p) + lampAt(p.xz) * (1.0 - smoothstep(20.0, 110.0, h));
  }
  // (light adds to what is behind it; the rest covers it)
  vCol = vec4(col * a, uIs.z > 0.0 ? 0.0 : a);
  if (a <= 0.003) q = vec3(0.0, -1e5, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
}
`;

const FRAG = /* glsl */ `
uniform vec4 uIs;
uniform float uForm;
varying vec2 vC;
varying vec4 vCol;
varying float vSoft;
varying float vPick;
void main() {
  float a = 0.0;
  float dark = 0.0;
  if (uIs.x < 0.5) {
    float soft = 0.1 + 0.45 * vSoft;
    if (uForm > 1.5) {
      vec2 e = 1.0 - abs(vC * vec2(1.0, 1.35));
      a = smoothstep(0.0, soft, min(e.x, e.y));
      // (something was written on some of them)
      dark = step(0.62, vPick) * step(abs(fract(vC.x * 2.4) - 0.5), 0.2) * step(abs(vC.y), 0.42) * 0.5;
    } else if (uForm > 0.5) {
      float w = (1.0 - vC.x * vC.x) * (0.5 - 0.12 * vC.x);
      a = 1.0 - smoothstep(w - soft * 0.7, w + 0.02, abs(vC.y));
      dark = 0.35 * exp(-abs(vC.y) * 16.0);
    } else {
      float w = sqrt(max(0.0, 1.0 - vC.x * vC.x)) * (0.56 + 0.2 * vC.x);
      a = 1.0 - smoothstep(w - soft * 0.8, w + 0.02, abs(vC.y));
      dark = 0.14 * smoothstep(0.2, -1.0, vC.x);
    }
  } else if (uIs.x < 1.5) {
    float d = length(vC);
    a = uIs.z > 0.0 ? pow(max(0.0, 1.0 - d), 2.0) : 1.0 - smoothstep(0.5 - 0.35 * vSoft, 1.0, d);
  } else {
    float along = vC.y * 0.5 + 0.5;
    a = (1.0 - smoothstep(0.25, 1.0, abs(vC.x))) * (1.0 - along) * smoothstep(0.0, 0.08, along + 0.02);
    a = min(1.0, a * 1.4);
  }
  if (a < 0.01) discard;
  gl_FragColor = vec4(vCol.rgb * (1.0 - dark), vCol.a) * a;
}
`;

const premixed = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

/** A box of them. order: when it is drawn. */
function layer(env, seeds, order) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('aSeed', seeds);
  geo.instanceCount = 0;
  const U = {
    uMid: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(1300, 320, 900) }, uGone: { value: new THREE.Vector3() }, uWay: { value: new THREE.Vector3(0, -1, 0) },
    uHow: { value: new THREE.Vector4() }, uIs: { value: new THREE.Vector4() }, uColA: { value: new THREE.Color() }, uColB: { value: new THREE.Color() },
    uSolid: { value: 1 }, uAmt: { value: 0 }, uForm: { value: 0 }, uEye: { value: 700 },
  };
  const mat = env.mat({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, side: THREE.DoubleSide, ...premixed });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  mesh.visible = false;
  let is = null;
  let amt = 0;
  return {
    mesh,
    /** What is in it now (null: nothing), how much of it (1: as many as the table says), and the wind. */
    update(dt, want, much, wind, box) {
      // one thing gone before the next comes
      const to = want && want === is ? 1 : 0;
      amt += Math.max(-dt * 1.4, Math.min(dt * 0.7, to - amt));
      if (!dt) amt = to;
      if (amt <= 0 && want !== is) {
        is = want;
        const K = KINDS[is];
        if (K) {
          U.uHow.value.set(K.size[0], K.size[1], K.sway, K.spin);
          U.uIs.value.set(K.is, K.long || 0, K.shine || 0, K.sunlit || 0);
          U.uColA.value.setRGB(...K.col[0]);
          U.uColB.value.setRGB(...K.col[1]);
          U.uSolid.value = K.a;
          U.uForm.value = K.form || 0;
        }
        if (!dt && K) amt = 1;
      }
      const K = KINDS[is];
      mesh.visible = !!K && amt > 0;
      if (!mesh.visible) return;
      const [vx, vy, vz] = K.go;
      const w = K.is === STREAK ? 0.75 + 0.25 * wind : wind;
      U.uWay.value.set(vx * w, vy, vz * w);
      U.uGone.value.x += vx * w * dt;
      U.uGone.value.y += vy * dt;
      U.uGone.value.z += vz * w * dt;
      // (the box goes with you; near enough as many to a stretch of ground on any screen)
      U.uMid.value.set(box.x, 0, box.z);
      U.uBox.value.set(box.w, box.h, box.d);
      U.uEye.value = box.eye;
      geo.instanceCount = Math.min(MAX, Math.round(K.n * much * Math.max(0.6, Math.min(2.4, (box.w * box.d) / 1.17e6))));
      U.uAmt.value = amt;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

// ── where the rain strikes ──

const SPLASH_VERT = /* glsl */ `
${GLSL_COMMON}
attribute vec4 aSeed;
uniform vec3 uMid;
uniform vec3 uBox;
uniform float uAmt;
uniform vec3 uAmbient;
uniform vec3 uHaze;
varying vec2 vC;
varying float vAge;
varying vec3 vCol;
void main() {
  float life = 0.4 + 0.3 * aSeed.w;
  float k = uTime / life + aSeed.z * 9.0;
  float n = floor(k);
  vAge = fract(k);
  vec2 r = vec2(hash12(aSeed.xy * 913.0 + n * 0.37), hash12(aSeed.yx * 577.0 + n * 0.73 + 3.1));
  vec2 g = floor(uMid.xz / 64.0) * 64.0 + (r - vec2(0.5, 0.6)) * uBox.xz;
  vec3 p = vec3(g.x, groundAt(g) + 0.7, g.y);
  float size = (2.2 + 4.6 * aSeed.w) * (0.3 + 0.7 * vAge);
  p.xz += position.xy * size;
  vC = position.xy;
  vCol = uHaze * 0.7 + uAmbient * 0.75;
  if (aSeed.x > uAmt || seenAt(g) < 0.5) p = vec3(0.0, -1e5, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;
const SPLASH_FRAG = /* glsl */ `
varying vec2 vC;
varying float vAge;
varying vec3 vCol;
void main() {
  float d = length(vC);
  float ring = smoothstep(0.5, 0.86, d) * (1.0 - smoothstep(0.86, 1.0, d));
  float a = ring * (1.0 - vAge) * 0.75 + (1.0 - smoothstep(0.0, 0.34, d)) * (1.0 - smoothstep(0.0, 0.3, vAge)) * 0.85;
  if (a < 0.02) discard;
  gl_FragColor = vec4(vCol * a, a);
}
`;

// ── shafts of light ──

const BEAM_VERT = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHT_VERT}
attribute vec3 aPos;
attribute vec3 aHow; // its own number, how long, how wide
uniform float uAmt;
varying vec2 vC;
varying float vA;
varying float vOwn;
void main() {
  vec3 at = aPos;
  float t = position.y;
  // (never so low that it is lost among the crowns it comes through)
  vec2 lean = uSunDir.xz / max(length(uSunDir.xz), 0.01) * min(length(uSunDir.xz), 0.62);
  vec3 up = normalize(vec3(lean.x, 1.0, lean.y));
  vec3 mid = at + up * aHow.y * 0.5;
  vec3 side = normalize(cross(up, mid - cameraPosition));
  vec3 q = at + up * (t * aHow.y) + side * position.x * aHow.z * (1.0 - 0.25 * t);
  vC = vec2(position.x * 2.0, t);
  vOwn = aHow.x;
  float d = distance(cameraPosition, mid);
  vA = uAmt * (0.62 + 0.38 * sin(uTime * 0.23 + aHow.x * 37.0)) * (0.45 + 0.55 * sunOnce(at + vec3(0.0, 6.0, 0.0))) * smoothstep(120.0, 420.0, d) * step(0.5, seenAt(at.xz));
  if (vA < 0.01) q = vec3(0.0, -1e5, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
  // (in depth a little nearer the eye: the leaves it brushes past do not cut it off)
  vec4 near = projectionMatrix * viewMatrix * vec4(q + normalize(cameraPosition - q) * 60.0, 1.0);
  gl_Position.z = near.z / near.w * gl_Position.w;
}
`;
const BEAM_FRAG = /* glsl */ `
${GLSL_COMMON}
uniform vec3 uSunColor;
varying vec2 vC;
varying float vA;
varying float vOwn;
void main() {
  float across = max(0.0, 1.0 - vC.x * vC.x);
  float ray = 0.62 + 0.38 * vnoise(vec2(vC.x * 2.6 + vOwn * 31.0, uTime * 0.07 + vOwn * 11.0));
  float a = across * across * ray * smoothstep(0.0, 0.25, vC.y) * (1.0 - smoothstep(0.45, 1.0, vC.y)) * vA;
  gl_FragColor = vec4(uSunColor * a, 0.0);
}
`;

export function createAir(env) {
  let r = 20250101;
  const rnd = () => ((r = (r * 1664525 + 1013904223) >>> 0) / 4294967296);
  const seeds = new THREE.InstancedBufferAttribute(Float32Array.from({ length: MAX * 4 }, rnd), 4);
  const group = new THREE.Group();
  group.name = 'air';
  const falls = layer(env, seeds, 12);
  const dust = layer(env, seeds, 11);
  group.add(falls.mesh, dust.mesh);

  // rings where the rain strikes
  const SPLASHES = 900;
  const sGeo = new THREE.InstancedBufferGeometry();
  sGeo.setAttribute('position', falls.mesh.geometry.getAttribute('position'));
  sGeo.setIndex([0, 1, 2, 0, 2, 3]);
  sGeo.setAttribute('aSeed', seeds);
  sGeo.instanceCount = SPLASHES;
  const sU = { uMid: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(1300, 320, 900) }, uAmt: { value: 0 } };
  const sMat = env.mat({ vertexShader: SPLASH_VERT, fragmentShader: SPLASH_FRAG, uniforms: sU, side: THREE.DoubleSide, ...premixed, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 });
  const splash = new THREE.Mesh(sGeo, sMat);
  splash.frustumCulled = false;
  splash.renderOrder = 8;
  splash.visible = false;
  group.add(splash);

  // the shafts
  const BEAMS = 48;
  const bGeo = new THREE.InstancedBufferGeometry();
  bGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
  bGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const aPos = new THREE.InstancedBufferAttribute(new Float32Array(BEAMS * 3), 3);
  const aHow = new THREE.InstancedBufferAttribute(new Float32Array(BEAMS * 3), 3);
  for (const a of [aPos, aHow]) a.setUsage(THREE.DynamicDrawUsage);
  bGeo.setAttribute('aPos', aPos);
  bGeo.setAttribute('aHow', aHow);
  bGeo.instanceCount = 0;
  const bU = { uAmt: { value: 0 } };
  const bMat = env.mat({ vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, uniforms: bU, side: THREE.DoubleSide, ...premixed });
  const beams = new THREE.Mesh(bGeo, bMat);
  beams.frustumCulled = false;
  beams.renderOrder = 13;
  beams.visible = false;
  group.add(beams);

  return {
    group,
    /**
     * falling: what comes down (a kind, or null); motes: how much dust hangs in the light (0…1); rain: how hard it strikes
     * (0…1); shafts: how strong they are; wind; box: { x, z, w, d, h, eye } the ground it goes about.
     */
    update(dt, { falling, much = 1, motes = 0, rain = 0, shafts = 0, wind = 1 }, box) {
      falls.update(dt, falling, much, wind, box);
      dust.update(dt, motes > 0.02 ? 'dust' : null, motes, wind, box);
      sU.uAmt.value += (rain - sU.uAmt.value) * (dt ? Math.min(1, dt * 1.2) : 1);
      splash.visible = sU.uAmt.value > 0.02;
      sU.uMid.value.set(box.x, 0, box.z);
      sU.uBox.value.set(box.w, box.h, box.d);
      bU.uAmt.value += (shafts - bU.uAmt.value) * (dt ? Math.min(1, dt * 0.8) : 1);
      beams.visible = bU.uAmt.value > 0.01 && bGeo.instanceCount > 0;
    },
    /** Where the shafts stand: [x, height, z, its own number, how long, how wide] each. */
    light(list) {
      const n = Math.min(BEAMS, list.length);
      for (let k = 0; k < n; k++) {
        const [x, y, z, own, long, wide] = list[k];
        aPos.setXYZ(k, x, y, z);
        aHow.setXYZ(k, own, long, wide);
      }
      aPos.needsUpdate = aHow.needsUpdate = true;
      bGeo.instanceCount = n;
    },
    dispose() {
      falls.dispose();
      dust.dispose();
      sGeo.dispose();
      sMat.dispose();
      bGeo.dispose();
      bMat.dispose();
    },
  };
}
