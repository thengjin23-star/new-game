// (3.1) The unevenness of things — washes of ink, the grain of rock, clouds,
// the small slopes of water — worked out once into one picture that tiles,
// and only looked up afterwards: a shader that worked it out at every point
// of the screen spent more on that than on everything else.

import * as THREE from './three.js';

const N = 512;

/** GLSL: vnoise (soft lumps, one to a unit) and fbm2 (lumps with smaller lumps on them), slopes (of water). */
export const GLSL_NOISE = /* glsl */ `
#ifndef HAS_NOISE
#define HAS_NOISE
uniform sampler2D uNoise;
float vnoise(vec2 p) {
  return textureLod(uNoise, p * ${(1 / 64).toFixed(8)}, 0.0).r;
}
float fbm2(vec2 p) {
  return textureLod(uNoise, p * ${(1 / 32).toFixed(8)}, 0.0).g;
}
/** Which way the surface of moving water leans (each about -1…1); one wave to a unit. */
vec2 slopes(vec2 p) {
  return textureLod(uNoise, p * ${(1 / 16).toFixed(8)}, 0.0).ba * 2.0 - 1.0;
}
#endif
`;

function lattice(L, seed) {
  const v = new Float32Array(L * L);
  let r = seed;
  for (let k = 0; k < v.length; k++) {
    r = (Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0;
    let q = Math.imul(r ^ (r >>> 13), 0x297a2d39);
    q ^= q >>> 16;
    v[k] = (q >>> 0) / 4294967296;
  }
  // soft lumps between the points, the far side joining the near
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * (3 - 2 * fx);
    const w = fy * fy * (3 - 2 * fy);
    const a = xi % L;
    const b = (xi + 1) % L;
    const c = (yi % L) * L;
    const d = ((yi + 1) % L) * L;
    const t = v[c + a] + (v[c + b] - v[c + a]) * u;
    return t + (v[d + a] + (v[d + b] - v[d + a]) * u - t) * w;
  };
}

let data = null;

function work() {
  if (data) return data;
  const d = new Uint8Array(N * N * 4);
  const one = lattice(64, 11);
  const o1 = lattice(32, 23);
  const o2 = lattice(64, 37);
  const o3 = lattice(128, 41);
  const w1 = lattice(16, 53);
  const w2 = lattice(32, 61);
  const w3 = lattice(64, 71);
  const wave = new Float32Array(N * N);
  for (let j = 0, k = 0; j < N; j++) {
    for (let i = 0; i < N; i++, k++) {
      const x = (i + 0.5) / N;
      const y = (j + 0.5) / N;
      d[k * 4] = one(x * 64, y * 64) * 255;
      d[k * 4 + 1] = (0.55 * o1(x * 32, y * 32) + 0.3 * o2(x * 64, y * 64) + 0.15 * o3(x * 128, y * 128)) * 255;
      wave[k] = w1(x * 16, y * 16) + 0.5 * w2(x * 32, y * 32) + 0.24 * w3(x * 64, y * 64);
    }
  }
  const S = 11; // (so that the slopes fill about -1…1)
  for (let j = 0, k = 0; j < N; j++) {
    for (let i = 0; i < N; i++, k++) {
      const gx = wave[j * N + ((i + 1) % N)] - wave[j * N + ((i + N - 1) % N)];
      const gy = wave[((j + 1) % N) * N + i] - wave[((j + N - 1) % N) * N + i];
      d[k * 4 + 2] = Math.max(0, Math.min(255, (gx * S * 0.5 + 0.5) * 255));
      d[k * 4 + 3] = Math.max(0, Math.min(255, (gy * S * 0.5 + 0.5) * 255));
    }
  }
  data = d;
  return d;
}

export function noiseTexture() {
  const tex = new THREE.DataTexture(work(), N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
