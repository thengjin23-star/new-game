// What every 3D material shares: the light of the hour, the haze, the
// clouds over ground you have not walked, the height of the ground. Each
// material reads the same uniform objects, so one change reaches them all.

import * as THREE from './three.js';
import { WORLD_W, WORLD_H, COLS, ROWS } from '../../world/geo.js';
import { heights, HW, HH, HS, sunkSamples, SUNK_FLOOR } from '../../world/height.js';

/** GLSL helpers every shader may include. */
export const GLSL_COMMON = /* glsl */ `
uniform sampler2D uFog;
uniform sampler2D uHeight;
uniform vec2 uWorld;
uniform float uTime;
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm2(vec2 p) {
  return 0.55 * vnoise(p) + 0.3 * vnoise(p * 2.07 + 11.3) + 0.15 * vnoise(p * 4.13 + 5.7);
}
/** How much of the ground at a point you have seen (0..1). */
float seenAt(vec2 xz) {
  return texture2D(uFog, xz / uWorld).r;
}
/** The height of the ground at a point. */
float groundAt(vec2 xz) {
  return texture2D(uHeight, (xz / ${HS.toFixed(1)} + 0.5) / vec2(${HW.toFixed(1)}, ${HH.toFixed(1)})).r;
}
`;

/** GLSL for lighting and haze (fragment shaders). */
export const GLSL_LIGHT = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uAmbient;
uniform vec3 uHaze;
uniform vec2 uHazeRange;
uniform vec3 uCam;
uniform float uDark;
/** Soft, painted light: no hard terminator, a little warmth in the lit side. */
vec3 paintLight(vec3 col, vec3 n) {
  float ndl = dot(normalize(n), uSunDir);
  float lit = smoothstep(-0.3, 0.8, ndl);
  return col * (uAmbient + uSunColor * lit);
}
vec3 haze(vec3 col, vec3 p) {
  float d = distance(uCam, p);
  return mix(col, uHaze, smoothstep(uHazeRange.x, uHazeRange.y, d) * 0.9);
}
`;

// ambient + sun on flat ground comes to about 1: the painting's own colours
const DAY = { sun: [0.44, 0.42, 0.38], amb: [0.6, 0.6, 0.61], haze: [0.91, 0.9, 0.83] };
const DUSK = { sun: [0.56, 0.36, 0.22], amb: [0.58, 0.48, 0.49], haze: [0.93, 0.79, 0.68] };
const NIGHT = { sun: [0.12, 0.14, 0.22], amb: [0.2, 0.23, 0.34], haze: [0.13, 0.15, 0.21] };

// (3.0) 天傾's: the light of the eye, red and low, over ground the colour of old paper; and its night, with no moon
const EYE = { sun: [0.5, 0.36, 0.24], amb: [0.63, 0.59, 0.54], haze: [0.9, 0.84, 0.71] };
const EYE_SHUT = { sun: [0.06, 0.06, 0.1], amb: [0.19, 0.2, 0.29], haze: [0.085, 0.085, 0.125] };

const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function createEnv() {
  const fogData = new Uint8Array(COLS * ROWS);
  const fogTex = new THREE.DataTexture(fogData, COLS, ROWS, THREE.RedFormat, THREE.UnsignedByteType);
  fogTex.magFilter = THREE.LinearFilter;
  fogTex.minFilter = THREE.LinearFilter;
  fogTex.needsUpdate = true;

  const H = heights();
  const hdata = new Uint16Array(HW * HH);
  for (let k = 0; k < hdata.length; k++) hdata[k] = THREE.DataUtils.toHalfFloat(H.h[k]);
  const heightTex = new THREE.DataTexture(hdata, HW, HH, THREE.RedFormat, THREE.HalfFloatType);
  heightTex.magFilter = THREE.LinearFilter;
  heightTex.minFilter = THREE.LinearFilter;
  heightTex.needsUpdate = true;

  const u = {
    uSunDir: { value: new THREE.Vector3(0.3, 0.85, 0.45).normalize() },
    uSunColor: { value: new THREE.Color(...DAY.sun) },
    uAmbient: { value: new THREE.Color(...DAY.amb) },
    uHaze: { value: new THREE.Color(...DAY.haze) },
    uHazeRange: { value: new THREE.Vector2(1500, 4400) },
    uCam: { value: new THREE.Vector3() },
    uTime: { value: 0 },
    uFog: { value: fogTex },
    uHeight: { value: heightTex },
    uWorld: { value: new THREE.Vector2(WORLD_W, WORLD_H) },
    uDark: { value: 0 },
    // (0.24) the finer brushwork (the paper's grain on the ground): off in the lighter picture
    uFine: { value: 1 },
    uSnow: { value: 0 },
    uStretch: { value: 1.5 },
    // a fight's ground (x, z, radius): trees standing in it fade back so the fighters can be seen
    uClear: { value: new THREE.Vector3(0, 0, 0) },
    uCot: { value: 0.8 },
    // (0.24) where you stand (x, z, on): crowns between you and the eye thin out so you can be seen
    uMe: { value: new THREE.Vector3(0, 0, 0) },
    // (0.24) how dark a rim to ink round the figures (on snow: so the white ones stand out)
    uRim: { value: 0 },
    // marks painted on the ground near you (a beast's coming blow, where your spell will go):
    // the picture, and where it lies (x0, z0, span, on)
    uMarks: { value: null },
    uMarkRect: { value: new THREE.Vector4(0, 0, 1, 0) },
    // (2.2) 海市's stones gone down under the sea (1), or up on the night of the full moon (0)
    uSink: { value: 0 },
  };
  const sunkAt = sunkSamples();
  let sunkNow = false;

  // the marks are drawn on a small canvas each frame, laid on the ground around you
  const MARK_PX = 512;
  const MARK_SPAN = 1024;
  const markCanvas = document.createElement('canvas');
  markCanvas.width = markCanvas.height = MARK_PX;
  const markTex = new THREE.CanvasTexture(markCanvas);
  markTex.flipY = false;
  markTex.magFilter = THREE.LinearFilter;
  markTex.minFilter = THREE.LinearFilter;
  markTex.generateMipmaps = false;
  u.uMarks.value = markTex;
  let marksOn = false;

  return {
    u,
    fogData,
    fogTex,
    /**
     * Paint the ground marks around (cx, cz): paint(g, u) draws in world units
     * (u: pixels per world unit). With nothing to paint, the ground goes back to bare.
     */
    groundMarks(cx, cz, paint) {
      if (!paint) {
        if (marksOn) {
          marksOn = false;
          u.uMarkRect.value.w = 0;
        }
        return;
      }
      const g = markCanvas.getContext('2d');
      const k = MARK_PX / MARK_SPAN;
      const x0 = Math.round(cx - MARK_SPAN / 2);
      const z0 = Math.round(cz - MARK_SPAN / 2);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, MARK_PX, MARK_PX);
      g.setTransform(k, 0, 0, k, -x0 * k, -z0 * k);
      paint(g, k);
      markTex.needsUpdate = true;
      u.uMarkRect.value.set(x0, z0, MARK_SPAN, 1);
      marksOn = true;
    },
    /**
     * (2.2) 海市's stones under the sea or up out of it: the ground drops (terrain/water read it from the height
     * picture and uSink), and the open sea closes over it as over any other deep water.
     */
    sink(down) {
      if (!sunkAt || down === sunkNow) return;
      sunkNow = down;
      u.uSink.value = down ? 1 : 0;
      const floor = THREE.DataUtils.toHalfFloat(SUNK_FLOOR);
      for (let k = 0; k < hdata.length; k++) if (sunkAt[k]) hdata[k] = down ? floor : THREE.DataUtils.toHalfFloat(H.h[k]);
      heightTex.needsUpdate = true;
    },
    /** Let go of the textures (the world is being taken down: another map, or the flat picture). */
    dispose() {
      fogTex.dispose();
      heightTex.dispose();
      markTex.dispose();
    },
    /** Set the light for an hour of the day (dark: 0 day … 1 night). */
    setLight(tod, dark, season, eye = null) {
      if (eye) {
        // (3.0) no sun here: the eye's light, from where it is (world/candle.js lightOf); shut, only what comes off the ground
        u.uSunColor.value.setRGB(...mix3(EYE.sun, EYE_SHUT.sun, dark));
        u.uAmbient.value.setRGB(...mix3(EYE.amb, EYE_SHUT.amb, dark));
        u.uHaze.value.setRGB(...mix3(EYE.haze, EYE_SHUT.haze, dark));
        u.uSunDir.value.set(...eye.dir).lerp(new THREE.Vector3(0, 1, 0.2), dark * 0.7).normalize();
        u.uDark.value = dark;
        u.uSnow.value = 0;
        return;
      }
      const dusk = tod >= 16 && tod < 19.5 ? Math.sin(((tod - 16) / 3.5) * Math.PI) : tod >= 4.5 && tod < 7 ? Math.sin(((tod - 4.5) / 2.5) * Math.PI) * 0.6 : 0;
      let c = { sun: mix3(DAY.sun, DUSK.sun, dusk), amb: mix3(DAY.amb, DUSK.amb, dusk), haze: mix3(DAY.haze, DUSK.haze, dusk) };
      c = { sun: mix3(c.sun, NIGHT.sun, dark), amb: mix3(c.amb, NIGHT.amb, dark), haze: mix3(c.haze, NIGHT.haze, dark) };
      u.uSunColor.value.setRGB(...c.sun);
      u.uAmbient.value.setRGB(...c.amb);
      u.uHaze.value.setRGB(...c.haze);
      // the sun climbs from the east, stands in the south at noon, sets in the west;
      // by night the moon hangs high in the south-west
      const a = ((tod - 12) / 12) * Math.PI;
      const el = (12 + 50 * Math.max(0, Math.sin((Math.PI * (tod - 6)) / 12))) * (Math.PI / 180);
      const sun = new THREE.Vector3(-Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el));
      const moon = new THREE.Vector3(-0.35, 0.8, 0.5).normalize();
      u.uSunDir.value.copy(sun.lerp(moon, dark).normalize());
      u.uDark.value = dark;
      u.uSnow.value = season === 'winter' ? 1 : 0;
    },
  };
}
