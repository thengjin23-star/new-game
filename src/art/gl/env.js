// What every 3D material shares: the light of the hour, the haze, the
// clouds over ground you have not walked, the height of the ground. Each
// material reads the same uniform objects, so one change reaches them all.

import * as THREE from './three.js';
import { WORLD_W, WORLD_H, COLS, ROWS } from '../../world/geo.js';
import { heights, HW, HH, HS, sunkSamples, SUNK_FLOOR } from '../../world/height.js';
import { GLSL_NOISE, noiseTexture } from './noise.js';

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
${GLSL_NOISE}
/** Rings where the rain strikes standing water: two showers of them, each drop somewhere else than the last. */
uniform float uPour;
float rainRings(vec2 p) {
  float s = 0.0;
  for (float k = 0.0; k < 2.0; k += 1.0) {
    vec2 q = p / (13.0 + 5.0 * k) + k * 0.5;
    vec2 c = floor(q);
    float h = hash12(c + k * 17.3);
    float at = uTime * (1.05 + 0.3 * h) + h * 9.0;
    float n = floor(at);
    vec2 o = vec2(hash12(c + n * 0.71), hash12(c.yx + n * 1.37 + 4.0)) * 0.4 + 0.3;
    float d = length((fract(q) - o) * vec2(1.0, 1.0));
    float age = at - n;
    s += (1.0 - smoothstep(0.0, 0.055, abs(d - age * 0.3))) * (1.0 - age) * step(0.34, hash12(c * 1.9 + n));
  }
  return s;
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

/**
 * GLSL for lighting and haze (fragment shaders). With FX (精細): what the sun cannot see lies in shadow, clouds pass
 * over, lamps light what stands about them. Without (省電): the plain soft light only.
 */
const LIGHT_AT = /* glsl */ `
${GLSL_NOISE}
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uAmbient;
uniform vec3 uBounce;
uniform vec3 uHaze;
uniform vec3 uHazeSun;
uniform vec2 uHazeRange;
uniform vec3 uCam;
uniform float uDark;
#ifdef FX
precision highp sampler2DShadow;
uniform sampler2DShadow uShadow;
uniform mat4 uShadowMat;
uniform float uShadowTexel;
uniform float uShadowGrain;
uniform float uShadowOn;
uniform sampler2D uLamps;
uniform vec3 uLampRect;
uniform vec4 uPassing;
uniform sampler2D uFolk;
uniform vec4 uFolkRect;
/** The shadows of people on the ground (gl/figure.js lays them there): 0 none … 1 all of it. */
float folkAt(vec2 xz) {
  if (uFolkRect.w <= 0.0) return 0.0;
  vec2 q = (xz - uFolkRect.xy) * uFolkRect.z;
  vec2 e = min(q, 1.0 - q);
  if (min(e.x, e.y) <= 0.0) return 0.0;
  return textureLod(uFolk, q, 0.9).r * uFolkRect.w;
}
/** The shadow of the clouds going over (uPassing: which way they have drifted, how much, how thick). */
float cloudShade(vec3 p) {
  if (uPassing.z <= 0.0) return 1.0;
  vec2 q = (p.xz + uPassing.xy) * 0.0021;
  float n = vnoise(q) * 0.68 + vnoise(q * 2.3 + 7.7) * 0.32;
  return 1.0 - uPassing.z * smoothstep(uPassing.w, uPassing.w + 0.2, n);
}
/** How much of the sun reaches a point (n: which way its surface faces). */
float sunAt(vec3 p, vec3 n) {
  if (uShadowOn < 0.01) return 1.0;
  float lift = uShadowGrain * (1.1 + 1.9 * (1.0 - clamp(dot(n, uSunDir), 0.0, 1.0)));
  vec4 q = uShadowMat * vec4(p + n * lift, 1.0);
  vec2 e = min(q.xy, 1.0 - q.xy);
  float edge = min(e.x, e.y);
  if (edge <= 0.0 || q.z >= 1.0) return 1.0;
  float r = uShadowTexel * 1.35;
  // (five looks, each already four soft ones: enough for a brushed edge)
  float s = texture(uShadow, vec3(q.xy, q.z)) * 0.28;
  s += texture(uShadow, vec3(q.xy + vec2(-r, -r * 0.6), q.z)) * 0.18;
  s += texture(uShadow, vec3(q.xy + vec2(r * 0.6, -r), q.z)) * 0.18;
  s += texture(uShadow, vec3(q.xy + vec2(r, r * 0.6), q.z)) * 0.18;
  s += texture(uShadow, vec3(q.xy + vec2(-r * 0.6, r), q.z)) * 0.18;
  return mix(1.0, s, uShadowOn * smoothstep(0.0, 0.04, edge));
}
/** One look only: for a whole card at once. */
float sunOnce(vec3 p) {
  if (uShadowOn < 0.01) return 1.0;
  vec4 q = uShadowMat * vec4(p, 1.0);
  vec2 e = min(q.xy, 1.0 - q.xy);
  if (min(e.x, e.y) <= 0.0 || q.z >= 1.0) return 1.0;
  float r = uShadowTexel * 2.0;
  float s = texture(uShadow, vec3(q.xy + vec2(-r, 0.0), q.z)) + texture(uShadow, vec3(q.xy + vec2(r, 0.0), q.z)) + texture(uShadow, vec3(q.xy, q.z)) * 2.0;
  return mix(1.0, s * 0.25, uShadowOn);
}
/** The lamplight that falls at a point of the ground. */
vec3 lampAt(vec2 xz) {
  vec2 q = (xz - uLampRect.xy) / uLampRect.z;
  vec2 e = min(q, 1.0 - q);
  if (min(e.x, e.y) <= 0.0) return vec3(0.0);
  return texture(uLamps, q).rgb;
}
#endif
`;
/** What a vertex may ask of the light (the sun that reaches a point, the lamps about it): only with FX. */
export const GLSL_LIGHT_VERT = LIGHT_AT;
export const GLSL_LIGHT = /* glsl */ `
${LIGHT_AT}
/** Soft, painted light: no hard terminator, a little warmth in the lit side. up: how high above the ground (for lamplight). */
vec3 paintLight(vec3 col, vec3 n, vec3 p, float up) {
  float ndl = dot(n, uSunDir);
#ifdef FX
  float lit = smoothstep(-0.12, 0.72, ndl);
  if (lit > 0.0) lit *= sunAt(p, n) * cloudShade(p) * (1.0 - folkAt(p.xz) * (1.0 - smoothstep(3.0, 14.0, up)));
  vec3 amb = mix(uBounce, uAmbient, n.y * 0.5 + 0.5);
  vec3 lamp = lampAt(p.xz) * (1.0 - smoothstep(16.0, 92.0, up)) * (0.55 + 0.45 * abs(n.y - 0.2));
  return col * (amb + uSunColor * lit + lamp);
#else
  return col * (uAmbient + uSunColor * smoothstep(-0.3, 0.8, ndl));
#endif
}
vec3 haze(vec3 col, vec3 p) {
  vec3 d = p - uCam;
  float far = length(d);
  float k = smoothstep(uHazeRange.x, uHazeRange.y, far) * 0.92;
#ifdef FX
  // (warmer on the side the light comes from)
  vec3 h = mix(uHaze, uHazeSun, smoothstep(-0.2, 0.7, dot(d / far, uSunDir * vec3(1.0, 0.0, 1.0))));
  return mix(col, h, k);
#else
  return mix(col, uHaze, k);
#endif
}
/** A fine even scatter of the screen's points, for thinning what stands in the way. */
float scatter() {
  return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
}
/**
 * A tree's leaves parted about you: 1 over you, less further off. foot: where on the ground the tree stands;
 * at: where in its picture (its leaves break apart, not its shape on the screen); leafy: 1 the crown, 0 its bare wood,
 * which goes all at once (no stump left hanging in the gap). uPart: you (x, height, z), how wide; and the few
 * nearest things you ought to see: a beast, someone, something to be picked up.
 */
uniform vec4 uPart[4];
float parted(vec3 p, float foot, vec2 at, float leafy, float tall) {
  float open = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 q = uPart[i];
    if (q.w <= 0.0 || foot < q.z - 6.0) continue;
    float k = (uCam.y - q.y) / max(uCam.y - p.y, 1.0);
    vec2 g = mix(uCam.xz, p.xz, k) - q.xz;
    open = max(open, 1.0 - smoothstep(0.5, 1.0, length(g * vec2(1.0, g.y < 0.0 ? 0.8 : 1.15)) / q.w));
  }
  open *= tall;
  if (open <= 0.0) return 0.0;
  if (leafy < 0.5) return step(0.36 + 0.12 * scatter(), open);
#ifdef FX
  float leaf = vnoise(at * 0.62) * 0.74 + vnoise(at * 1.9 + 5.3) * 0.26;
#else
  float leaf = 0.5;
#endif
  return step(mix(leaf, scatter(), 0.1) * 0.62 + 0.14, open);
}
/** Between you and the eye, and over you on the screen: 1 where you must be seen through it. (The first is you; in a fight, the nearest foes too.) */
uniform vec4 uPeek[4];
float inTheWay(vec3 p) {
  float open = 0.0;
  float off = distance(uCam, p);
  for (int i = 0; i < 4; i++) {
    vec4 q = uPeek[i];
    if (q.z <= 0.0 || off > q.w) continue;
    open = max(open, 1.0 - smoothstep(0.62, 1.0, length((gl_FragCoord.xy - q.xy) * vec2(1.0, 0.86)) / q.z));
  }
  if (open <= 0.0) return 0.0;
  // (open with a ragged edge, as if the paper there had been left unpainted)
  return step(mix(vnoise((p.xz + p.y * vec2(0.7, 1.1)) * 0.2), scatter(), 0.16) * 0.84 + 0.08, open);
}
`;

// ambient + sun on flat ground comes to about 1: the painting's own colours
const DAY = { sun: [0.44, 0.42, 0.38], amb: [0.6, 0.6, 0.61], haze: [0.91, 0.9, 0.83] };
const DUSK = { sun: [0.56, 0.36, 0.22], amb: [0.58, 0.48, 0.49], haze: [0.93, 0.79, 0.68] };
const NIGHT = { sun: [0.12, 0.14, 0.22], amb: [0.2, 0.23, 0.34], haze: [0.13, 0.15, 0.21] };

// (3.1) with real shadows (精細) the light is stronger and the shade deeper and cooler; bounce: what comes back off the
// ground onto what faces down; hazeSun: the haze on the side the light comes from
const FX = {
  DAY: { sun: [0.62, 0.55, 0.42], amb: [0.5, 0.55, 0.65], bounce: [0.46, 0.44, 0.38], haze: [0.84, 0.87, 0.85], hazeSun: [0.95, 0.91, 0.79] },
  DUSK: { sun: [0.88, 0.45, 0.2], amb: [0.42, 0.385, 0.52], bounce: [0.42, 0.32, 0.29], haze: [0.7, 0.57, 0.63], hazeSun: [1.0, 0.71, 0.47] },
  NIGHT: { sun: [0.17, 0.25, 0.42], amb: [0.115, 0.15, 0.27], bounce: [0.08, 0.1, 0.16], haze: [0.085, 0.115, 0.19], hazeSun: [0.12, 0.16, 0.25] },
  EYE: { sun: [0.86, 0.5, 0.25], amb: [0.47, 0.44, 0.45], bounce: [0.42, 0.34, 0.27], haze: [0.86, 0.79, 0.65], hazeSun: [1.0, 0.78, 0.52] },
  EYE_SHUT: { sun: [0.03, 0.03, 0.06], amb: [0.115, 0.12, 0.2], bounce: [0.08, 0.08, 0.13], haze: [0.06, 0.06, 0.1], hazeSun: [0.07, 0.07, 0.11] },
};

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
    // (3.1) the light's finer half (精細): what comes back off the ground; the haze toward the sun; the shadows' picture
    // (gl/shadow.js), the lamps' (gl/lamps.js); the clouds passing over the sun; where you stand on the screen
    uBounce: { value: new THREE.Color(...FX.DAY.bounce) },
    uHazeSun: { value: new THREE.Color(...FX.DAY.hazeSun) },
    uShadow: { value: null },
    uShadowMat: { value: new THREE.Matrix4() },
    uShadowTexel: { value: 1 / 2048 },
    uShadowGrain: { value: 1 },
    uShadowOn: { value: 1 },
    uLamps: { value: null },
    uLampRect: { value: new THREE.Vector3(0, 0, 1) },
    uPassing: { value: new THREE.Vector4(0, 0, 0, 0.5) },
    uPour: { value: 0 },
    // the shadows of people: their picture, and where it lies (x0, z0, 1 / span, how strong)
    uFolk: { value: null },
    uFolkRect: { value: new THREE.Vector4(0, 0, 1, 0) },
    // how wet the ground is (0…1): darker, and water standing in its low places
    uWet: { value: 0 },
    uPeek: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) },
    uPart: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) },
    uMeadow: { value: null },
    uKinds: { value: null },
    uNoise: { value: noiseTexture() },
    // what the water shows (gl/mirror.js): the picture; at what level, whether there is one, and one point of the scene's
    uMirror: { value: null },
    uMirrorOf: { value: new THREE.Vector4(0, 0, 1, 1) },
    // (while that is taken: nothing under the water's face)
    uClipY: { value: -1e6 },
  };
  // every material that is lit goes through here, so that the picture can be made lighter or richer as it runs
  const mats = [];
  let fx = false;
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
    get fx() {
      return fx;
    },
    /** A material that reads the shared light. */
    mat(params) {
      const m = new THREE.ShaderMaterial({ ...params, uniforms: { ...u, ...params.uniforms }, defines: { ...params.defines, ...(fx ? { FX: 1 } : {}) } });
      mats.push(m);
      return m;
    },
    /** The finer light on or off: every material built again for it. */
    setFx(on) {
      if (on === fx) return;
      fx = on;
      for (const m of mats) {
        if (on) m.defines.FX = 1;
        else delete m.defines.FX;
        m.needsUpdate = true;
      }
    },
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
      if (!sunkAt || down === sunkNow) return false;
      sunkNow = down;
      u.uSink.value = down ? 1 : 0;
      const floor = THREE.DataUtils.toHalfFloat(SUNK_FLOOR);
      for (let k = 0; k < hdata.length; k++) if (sunkAt[k]) hdata[k] = down ? floor : THREE.DataUtils.toHalfFloat(H.h[k]);
      heightTex.needsUpdate = true;
      return true;
    },
    /** Let go of the textures (the world is being taken down: another map, or the flat picture). */
    dispose() {
      fogTex.dispose();
      heightTex.dispose();
      u.uNoise.value.dispose();
      markTex.dispose();
    },
    /** Set the light for an hour of the day (dark: 0 day … 1 night). */
    setLight(tod, dark, season, eye = null) {
      if (eye) {
        // (3.0) no sun here: the eye's light, from where it is (world/candle.js lightOf); shut, only what comes off the ground
        const [A, B] = fx ? [FX.EYE, FX.EYE_SHUT] : [EYE, EYE_SHUT];
        for (const [k, to] of [['sun', u.uSunColor], ['amb', u.uAmbient], ['haze', u.uHaze], ['bounce', u.uBounce], ['hazeSun', u.uHazeSun]]) if (A[k]) to.value.setRGB(...mix3(A[k], B[k], dark));
        u.uSunDir.value.set(...eye.dir).lerp(new THREE.Vector3(0, 1, 0.2), dark * 0.7).normalize();
        u.uShadowOn.value = 1 - Math.min(1, dark * 1.6);
        u.uDark.value = dark;
        u.uSnow.value = 0;
        return;
      }
      const dusk = tod >= 16 && tod < 19.5 ? Math.sin(((tod - 16) / 3.5) * Math.PI) : tod >= 4.5 && tod < 7 ? Math.sin(((tod - 4.5) / 2.5) * Math.PI) * 0.6 : 0;
      const [D, S, N] = fx ? [FX.DAY, FX.DUSK, FX.NIGHT] : [DAY, DUSK, NIGHT];
      for (const [k, to] of [['sun', u.uSunColor], ['amb', u.uAmbient], ['haze', u.uHaze], ['bounce', u.uBounce], ['hazeSun', u.uHazeSun]]) if (D[k]) to.value.setRGB(...mix3(mix3(D[k], S[k], dusk), N[k], dark));
      // the sun climbs from the east, stands in the south at noon, sets in the west
      // ((3.1) it keeps to the side: from straight behind the eye every shadow would hide behind what casts it)
      const h = tod - 12;
      const side = Math.max(-1, Math.min(1, h / 1.2));
      const a = (side * 52 + (Math.sign(h) * Math.max(0, Math.abs(h) - 1.2) * 42) / 4.8) * (Math.PI / 180);
      const el = (15 + 41 * Math.max(0, Math.sin((Math.PI * (tod - 6)) / 12))) * (Math.PI / 180);
      const sun = new THREE.Vector3(-Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el));
      // by night the moon hangs in the west, a little south
      const moon = new THREE.Vector3(-0.62, 0.7, 0.34).normalize();
      // (one light goes out as the other comes: the shadows do not sweep across the ground between them)
      const over = Math.max(0, Math.min(1, (dark - 0.4) / 0.2));
      u.uSunDir.value.copy(sun).lerp(moon, over * over * (3 - 2 * over)).normalize();
      u.uShadowOn.value = Math.max(0, Math.min(1, (Math.abs(dark - 0.5) - 0.1) * 5));
      u.uDark.value = dark;
      u.uSnow.value = season === 'winter' ? 1 : 0;
    },
  };
}
