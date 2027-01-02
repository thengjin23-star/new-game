// (3.1) What a spell is made of: many small painted things in the air — sparks, flames, dust, ice, leaves, the sweep of a
// blade, a bolt out of the sky — each a card with its shape worked out by the shader, hung anywhere in the world and turned
// any way, brighter than white where it burns. Hundreds of them go to the GPU as two lists: what lies on the ground (under
// people's feet), and what is in the air.
//
// Also the bits that fly off things: each is thrown once, and where it is at any moment is worked out from when it was
// thrown, by the fight's own clock (so that they too stop as a blow bites: ui/feel.js).

import * as THREE from './three.js';
import { GLSL_LIGHT_VERT } from './env.js';
import { GLSL_NOISE } from './noise.js';

/** The shapes. (more: what m0, m1, m2 are to each) */
export const SHAPE = {
  GLOW: 0, // a soft round of light
  STREAK: 1, // a stroke along U, its head at +U. m0: bent so far; m1: 1 = tapered at both ends, 2 = as wide all along; m2: drawn so far (0…1; 0: all of it); ph: how dry the brush was
  PUFF: 2, // smoke, dust, mist: comes apart as it goes on (ph)
  FLAME: 3, // up is +V
  RING: 4, // m0: how broad; m1: how much light within it; m2: broken strokes (0…1)
  ARC: 5, // the sweep of a blade about its middle, from -V round by +U to +V. m0: half the sweep (radians); m1: how broad; m2: 1 = red at the rim; ph below 0: a crescent, as it flies
  SHARD: 6, // a splinter, its point at +U. m0: 1 = ice (it shines), 0 = stone
  STAR: 7, // a glint of four long points and four short
  BOLT: 8, // lightning along U
  DROP: 9,
  LEAF: 10,
  ROCK: 11,
  INK: 12, // a blot, thrown; dries away with ph
  SWORD: 13, // its point at +U
  SHELL: 14, // a round shell of light. m0: a blow rippling over it (0…1)
  CIRCLE: 15, // a 法陣. m0: how far it has turned
  BEAM: 16, // a shaft of light from -U up to +U
  PALM: 17, // the print of a hand, its fingers at +V. m0: 1 = there are no lines in it
  HALO: 18, // a thin ring of light with rays, as behind the head of a figure in a temple
  BLAZE: 19, // a ball of fire: white-hot, then red, then smoke (ph)
  GO: 21, // a stone of the game, lying: a lens, black (c) and polished
  BRUSH: 20, // one stroke of a great brush from -U down to its tip at +U, dry above and wet where it is pressed. m0: 1 = cut off clean, no tip; m1: 1 = as broad all along; ph: how far it has been wiped away, from above
};

/** Numbers to one of them. */
const STRIDE = 21;

const VERT = /* glsl */ `
${GLSL_LIGHT_VERT}
attribute vec3 aAt;
attribute vec3 aU;
attribute vec3 aV;
attribute vec4 aCol;
attribute vec4 aHow;
attribute vec4 aMore;
varying vec2 vUv;
varying vec4 vCol;
varying vec3 vLit;
flat varying vec4 vHow;
flat varying vec4 vMore;
flat varying vec2 vLong;
flat varying float vNight;
void main() {
  vUv = position.xy;
  vCol = aCol;
  vHow = aHow;
  // (by day the ground is as pale as paper, and light added to it is lost: there what shines is laid over it, as paint is)
  vHow.y *= mix(0.4, 1.0, uDark);
  vNight = uDark;
  vMore = aMore;
  vLong = vec2(length(aU), length(aV));
  vec4 mv = viewMatrix * vec4(aAt + aU * position.x + aV * position.y, 1.0);
  gl_Position = projectionMatrix * mv;
  // (in depth a little nearer the eye than it is: what it lies on or hangs about does not cut into it)
  vec4 near = projectionMatrix * vec4(mv.xy, min(mv.z + aMore.w, -20.0), 1.0);
  gl_Position.z = near.z / near.w * gl_Position.w;
  // the light of the hour, on what does not shine of itself
  vLit = max(uAmbient + uSunColor * 0.75, vec3(0.34, 0.38, 0.47));
#ifdef FX
  vLit += lampAt(aAt.xz) * 0.6;
#endif
}
`;

const FRAG = /* glsl */ `
${GLSL_NOISE}
uniform float uTime;
varying vec2 vUv;
varying vec4 vCol;
varying vec3 vLit;
flat varying vec4 vHow;
flat varying vec4 vMore;
flat varying vec2 vLong;
flat varying float vNight;
const vec3 WHITE = vec3(1.0, 0.99, 0.96);
/** An edge as sharp as the screen allows: 1 inside (d > 0), 0 out. */
float edge(float d) {
  return clamp(d / max(fwidth(d), 1e-4) + 0.5, 0.0, 1.0);
}
float line(float d, float w) {
  float s = max(fwidth(d), 1e-4);
  return 1.0 - smoothstep(w, w + s * 1.4, abs(d));
}
float round_(vec2 p, vec2 c, vec2 r) {
  return 1.0 - length((p - c) / r);
}
/** The heart of a fire of this colour, and the dark edge of it (a fox's is blue). */
vec3 heart(vec3 c) {
  return c.b > c.r ? mix(c, vec3(0.78, 0.92, 1.0), 0.55) : mix(c, vec3(1.0, 0.9, 0.58), 0.72);
}
vec3 rimOf(vec3 c) {
  return c * (c.b > c.r ? vec3(0.32, 0.46, 0.86) : vec3(0.76, 0.34, 0.28));
}
void main() {
  int id = int(vHow.x + 0.5);
  float add = vHow.y;
  float ph = vHow.z;
  float seed = vHow.w;
  vec2 p = vUv;
  float r = length(p);
  vec3 col = vCol.rgb;
  float a = 0.0;
  if (id == ${SHAPE.GLOW}) {
    float d = max(0.0, 1.0 - r * r);
    a = d * d * (0.3 + 0.7 * d * d * d);
  } else if (id == ${SHAPE.STREAK}) {
    float b = vMore.x;
    float y = p.y * (1.0 + abs(b)) - b * (1.0 - 2.0 * p.x * p.x);
    float taper = vMore.y > 1.5 ? 1.0 : mix(1.0, sqrt(max(0.0, 1.0 - p.x * p.x)), vMore.y);
    float w = max(0.0, 1.0 - abs(y) / max(taper, 0.02));
    float l = mix(smoothstep(-1.0, 0.7, p.x) * (1.0 - smoothstep(0.78, 1.0, p.x)), 1.0, min(vMore.y, 1.0));
    if (ph > 0.0) l *= smoothstep(ph - 0.22, ph + 0.1, vnoise(vec2(p.x * 2.6 + seed * 30.0, y * 5.0 + seed * 11.0)) * 0.7 + 0.42 * w);
    if (vMore.z > 0.0) l *= 1.0 - smoothstep(vMore.z * 2.3 - 1.3, vMore.z * 2.3 - 1.05, p.x);
    a = mix(smoothstep(0.0, 0.5, w), w * w, add) * l;
    float core = smoothstep(0.5, 1.0, w) * l * add;
    col = mix(col * mix(vLit, vec3(1.0), add), WHITE, core * 0.75) * (1.0 + core * 1.3);
  } else if (id == ${SHAPE.PUFF}) {
    float n = fbm2(p * 1.1 + seed * 29.0) * 0.6 + vnoise(p * 3.1 + seed * 57.0 - vec2(0.0, ph * 0.8)) * 0.4;
    float d = 1.0 - r + (n - 0.5) * 0.85;
    a = smoothstep(0.02, 0.62, d - ph * 0.62) * smoothstep(1.0, 0.8, r);
    // lit from above and one side, as clouds are painted
    float shade = 0.84 + 0.3 * (p.y * 0.55 - p.x * 0.3) + 0.3 * (n - 0.5);
    col = mix(col * vLit * shade, col, add);
  } else if (id == ${SHAPE.FLAME}) {
    // round at the root, licking up to a point that is never still
    float y = p.y * 0.5 + 0.5;
    float n = vnoise(vec2(p.x * 1.3 + seed * 37.0, y * 1.7 - ph * 4.6 + seed * 13.0));
    float m = vnoise(vec2(p.x * 3.4 + seed * 91.0, y * 3.6 - ph * 8.0));
    float x = p.x + (n - 0.5) * 1.5 * y * y + (m - 0.5) * 0.36 * y;
    // broad at the root (which fades into what it burns), narrowing in two bends
    float w = 0.62 * mix(1.0 - 0.35 * y, pow(max(0.0, 1.0 - y), 0.9), smoothstep(0.1, 0.55, y)) + 0.02;
    float f = 1.0 - abs(x) / w;
    // (torn at the edges and the tip, where the air gets at it)
    float heat = f - y * (0.95 - 1.5 * m) * 0.62 - 0.06;
    float root = smoothstep(0.0, 0.2, y + 0.1 * (n - 0.5));
    a = smoothstep(0.0, 0.16, heat) * root;
    float k = heat * (1.18 - 0.75 * y) * mix(0.6, 1.0, root);
    vec3 c = mix(rimOf(col), col * 1.12, smoothstep(0.05, 0.3, k));
    col = mix(c, heart(col) * 1.45, smoothstep(0.46, 0.74, k));
  } else if (id == ${SHAPE.RING}) {
    float wide = vMore.x;
    float R = 1.0 - wide * 1.15;
    // (brushed round: the hairs of the brush run along it)
    vec2 dir = p / max(r, 1e-3);
    float n = vnoise(vec2(r * 22.0 + seed * 31.0, dir.x * 1.7 + seed * 7.0)) * 0.6 + vnoise(vec2(r * 49.0 + seed * 13.0, dir.y * 1.9 + 3.0)) * 0.4;
    float q = (r - R) / wide;
    float band = exp(-q * q * (q > 0.0 ? 5.0 : 1.6)) * smoothstep(1.0, 0.97, r);
    band *= mix(1.0, smoothstep(0.26, 0.66, n + 0.3 * (1.0 - abs(q))), vMore.z);
    float within = (1.0 - smoothstep(R - 0.02, R + 0.02, r)) * smoothstep(R * 0.25, R, r) * vMore.y * (0.55 + 0.6 * n);
    a = band * (0.7 + 0.5 * n) + within * 0.5;
    col *= 1.0 + band * 0.7 * add;
    col = mix(col * vLit, col, max(add, 0.35));
  } else if (id == ${SHAPE.ARC}) {
    float th = atan(p.y, p.x);
    float half_ = vMore.x;
    bool flies = ph < 0.0;
    float fast = 1.0 - pow(1.0 - clamp(ph / 0.4, 0.0, 1.0), 2.4);
    float head = mix(-half_, half_, fast);
    float along = flies ? 1.0 - abs(th) / half_ : (th + half_) / max(head + half_, 0.05);
    if (r > 1.0 || along < 0.0 || along > 1.0) discard;
    if (flies) ph = 0.0;
    float fat = flies ? vMore.y * pow(sin(along * 1.5708), 0.8) + 0.015
      : vMore.y * smoothstep(0.0, 0.55, along) * (1.0 - 0.92 * smoothstep(0.7, 1.0, along)) * (1.0 - 0.45 * smoothstep(0.4, 1.0, ph)) + 0.02;
    float in_ = (r - (0.985 - fat)) / fat; // 0 at its inner edge, 1 at the rim
    if (in_ < 0.0) discard;
    // brushed on dry: bare streaks along the way it went, more of them the longer ago
    float hair = vnoise(vec2(r * 21.0 + seed * 40.0, th * 1.3 + seed * 9.0)) * 0.65 + vnoise(vec2(r * 52.0, th * 2.2 + 4.0)) * 0.35;
    float gone = smoothstep(0.32, 1.0, ph);
    float dry = smoothstep(gone * 0.95 - 0.16, gone * 0.95 + 0.12, hair * (0.55 + 0.6 * in_) + 0.24 * along);
    float body = smoothstep(0.0, 0.34, in_) * (1.0 - smoothstep(0.95, 1.0, in_));
    float fade = flies ? smoothstep(0.0, 0.22, along) : pow(along, 0.85) * (1.0 - smoothstep(0.5, 1.0, ph));
    float rim = smoothstep(0.62, 0.95, in_);
    a = body * dry * fade;
    // the steel's own light at the rim and just behind the edge; a red lip to it, if it is meant for you
    vec3 hot = mix(col, WHITE, 0.85) * (1.35 + 0.7 * smoothstep(0.75, 1.0, along));
    // (by day the body of it is a stroke of the brush, its own colour gone deep, and the light runs along its edge)
    vec3 deep = col * mix(vec3(0.3, 0.38, 0.5), vec3(0.95), vNight);
    deep = mix(deep, col, 0.75 * smoothstep(0.2, 0.7, in_) * (0.6 + 0.4 * hair));
    a *= mix(mix(0.8, 1.0, smoothstep(0.3, 0.8, in_)), 1.0, vNight);
    col = mix(deep, hot, flies ? rim : max(rim, smoothstep(0.9, 1.0, along) * 0.8));
    float lip = smoothstep(0.88, 0.96, in_) * vMore.z;
    col = mix(col, vec3(0.9, 0.12, 0.07), lip);
  } else if (id == ${SHAPE.SHARD}) {
    // (m1: a tooth, broad at its root and bent a little; else a splinter, pointed at both ends)
    float up = p.x * 0.5 + 0.5;
    bool fang = vMore.y > 0.5;
    if (fang) p.y += 0.3 * up * up - 0.08;
    float w = fang ? 0.92 * pow(1.0 - up, 0.72) * smoothstep(0.0, 0.07, up) : p.x > -0.3 ? (1.0 - p.x) / 1.3 : (p.x + 1.0) / 0.7;
    float d = w - abs(p.y);
    a = edge(d);
    float glass = vMore.x;
    float face = p.y > -0.08 * w ? 1.16 : 0.7;
    float rim = 1.0 - smoothstep(0.05, 0.05 + 2.6 / max(vLong.y * 4.0, 3.0), d);
    vec3 stone = col * vLit * face * (0.9 + 0.2 * vnoise(p * vec2(2.0, 5.0) + seed * 50.0));
    stone = mix(stone, stone * 0.3, rim);
    vec3 ice = col * mix(vLit, vec3(1.0), 0.55) * (face * 0.95) + WHITE * smoothstep(0.1, 0.0, abs(p.y - 0.16 * w)) * 0.5;
    ice = mix(ice, mix(col * 0.45, WHITE * 1.25, step(0.0, p.y)), rim * 0.8);
    if (fang) stone *= mix(vec3(0.8, 0.6, 0.46), vec3(1.12), smoothstep(0.0, 0.55, up));
    col = mix(stone, ice, glass);
    a *= mix(1.0, 0.86, glass);
  } else if (id == ${SHAPE.STAR}) {
    vec2 q = abs(p);
    float s = 1.0 - (sqrt(q.x) + sqrt(q.y));
    vec2 t = abs(vec2(p.x + p.y, p.x - p.y)) * 1.25;
    float s2 = 1.0 - (sqrt(t.x) + sqrt(t.y));
    float d = max(0.0, 1.0 - r * 1.6);
    a = max(smoothstep(0.0, 0.22, s), smoothstep(0.0, 0.25, s2) * 0.8) + d * d * 0.6;
    col = mix(col, WHITE, smoothstep(0.1, 0.5, max(s, s2))) * (1.2 + 1.2 * smoothstep(0.0, 0.5, s));
    a = min(a, 1.0);
  } else if (id == ${SHAPE.BOLT}) {
    float hold = pow(max(0.0, 1.0 - p.x * p.x), 0.4);
    float c = (vnoise(vec2(p.x * 2.4 + seed * 91.0, 3.0)) - 0.5) * 1.05 + (vnoise(vec2(p.x * 7.5 + seed * 37.0, 9.0)) - 0.5) * 0.5 + (vnoise(vec2(p.x * 22.0 + seed * 17.0, 15.0)) - 0.5) * 0.2;
    float d = abs(p.y - c * hold * 0.8) * vLong.y;
    float w = vMore.x > 0.0 ? vMore.x : 1.6;
    float core = exp(-d * d / (w * w));
    float halo = exp(-d / (w * 4.5));
    float ends = smoothstep(1.0, 0.92, abs(p.x)) * smoothstep(1.0, 0.7, abs(p.y));
    a = min(1.0, core + halo * 0.5) * ends;
    col = mix(col, WHITE * 2.6, core);
  } else if (id == ${SHAPE.DROP}) {
    // round in front, and drawn out behind, if it flies
    float slim = mix(1.0, 0.18 + 0.82 * smoothstep(-1.0, 0.45, p.x), step(1.3, vLong.x / max(vLong.y, 0.01)));
    float d = 1.0 - length(vec2(p.x, p.y / slim));
    a = edge(d) * 0.94;
    col *= mix(vLit, vec3(1.0), max(add, 0.3)) * (0.78 + 0.5 * smoothstep(-0.8, 0.9, p.y));
    col += WHITE * smoothstep(0.34, 0.1, length(p - vec2(-0.3, 0.36))) * 0.6;
    col *= 0.6 + 0.4 * smoothstep(0.0, 0.3, d);
  } else if (id == ${SHAPE.LEAF}) {
    p.y += 0.22 * (p.x * p.x - 0.4);
    float w = 0.5 * (1.0 - p.x * p.x) * (1.0 - 0.3 * p.x);
    float d = w - abs(p.y);
    a = edge(d);
    float vein = 1.0 - smoothstep(0.03, 0.1, abs(p.y));
    col *= mix(vLit * (p.y > 0.0 ? 1.12 : 0.8), vec3(1.0), add);
    col = mix(col, col * 1.45, vein * 0.6);
    col *= 0.7 + 0.3 * smoothstep(0.0, 0.22, d);
  } else if (id == ${SHAPE.ROCK}) {
    float d = 9.0;
    float k = 0.0;
    for (int i = 0; i < 6; i++) {
      float an = float(i) * 1.047 + seed * 6.3;
      vec2 n = vec2(cos(an), sin(an));
      float h = 0.66 + 0.26 * fract(sin(float(i) * 12.9 + seed * 78.2) * 437.58) - dot(p, n);
      if (h < d) { d = h; k = n.y * 0.6 - n.x * 0.35; }
    }
    a = edge(d);
    float crown = smoothstep(0.28, 0.34, d);
    col *= vLit * mix(0.86 + 0.42 * k, 1.08, crown);
    col = mix(col * 0.32, col, smoothstep(0.02, 0.02 + 1.3 / max(vLong.x * 3.0, 4.0), d));
  } else if (id == ${SHAPE.INK}) {
    vec2 dir = p / max(r, 1e-3);
    float e = 0.56 + 0.3 * vnoise(dir * 1.3 + seed * 23.0) + 0.16 * vnoise(dir * 4.2 + seed * 5.0);
    float n = vnoise(p * 1.7 + seed * 41.0) * 0.7 + vnoise(p * 4.5 + seed * 13.0) * 0.3;
    a = smoothstep(e, e - 0.12, r) * smoothstep(ph * 1.35 - 0.4, ph * 1.35, n * 0.6 + 0.4 * (1.0 - r));
    col *= mix(vLit, vec3(1.0), add);
  } else if (id == ${SHAPE.SWORD}) {
    float blade = p.x > -0.42 ? 0.3 * min(1.0, (1.0 - p.x) / 0.2) - abs(p.y) : -1.0;
    float guard = min(0.05 - abs(p.x + 0.46), 0.78 - abs(p.y));
    float hilt = min(0.24 - abs(p.x + 0.72), 0.17 - abs(p.y));
    float knob = 0.12 - length((p + vec2(0.97, 0.0)) * vec2(2.4, 0.6));
    float d = max(max(blade, guard), max(hilt, knob));
    a = edge(d);
    vec3 steel = mix(vec3(0.74, 0.82, 0.88), col, 0.4) * (p.y > 0.0 ? 1.35 : 0.98);
    steel += WHITE * smoothstep(0.07, 0.0, abs(blade)) * 0.55;
    vec3 gold = vec3(0.86, 0.68, 0.32) * vLit;
    vec3 c = blade > 0.0 ? steel : (guard > 0.0 || knob > 0.0) ? gold : vec3(0.3, 0.2, 0.17) * vLit;
    col = mix(c * 0.3, c, smoothstep(0.0, 0.045, d));
  } else if (id == ${SHAPE.SHELL}) {
    if (r > 1.0) discard;
    float z = sqrt(1.0 - r * r);
    float rim = pow(1.0 - z, 1.9);
    float n = vnoise(vec2(p.x * 2.2 / (0.45 + z) + uTime * 0.22, p.y * 2.2 / (0.45 + z) - uTime * 0.34) + seed * 9.0);
    // clouds chased on it, as on the lid of a box
    float s = abs(fract(n * 4.0) - 0.5);
    float chase = smoothstep(0.13, 0.05, s) * (0.12 + 0.5 * rim);
    float high = pow(max(0.0, dot(vec3(p, z), normalize(vec3(-0.5, 0.66, 0.56)))), 60.0);
    a = rim * 0.86 + chase * 1.25 + 0.05 + high * 0.4;
    if (vMore.x > 0.0) {
      float w = r - vMore.x * 1.25;
      a += exp(-w * w * 90.0) * (1.0 - vMore.x) * 1.3;
    }
    a = min(a, 1.0) * edge(1.0 - r);
    col = mix(col, WHITE, min(1.0, high + rim * rim * mix(0.25, 0.5, vNight))) * (0.92 + mix(0.4, 0.75, vNight) * rim + high);
  } else if (id == ${SHAPE.CIRCLE}) {
    if (r > 1.0) discard;
    float c = cos(vMore.x);
    float s = sin(vMore.x);
    vec2 q = mat2(c, s, -s, c) * p;
    float l = max(line(r - 0.965, 0.014), max(line(r - 0.9, 0.006), line(r - 0.6, 0.009)));
    // the eight trigrams about it
    float th = atan(q.y, q.x) / 6.28318 * 8.0 + 8.0;
    float k = mod(floor(th), 8.0);
    float f = fract(th) - 0.5;
    if (r > 0.62 && r < 0.88) {
      for (int j = 0; j < 3; j++) {
        float bar = line(r - (0.68 + float(j) * 0.066), 0.016) * step(abs(f), 0.27);
        float whole = mod(floor(k / exp2(float(j))), 2.0);
        if (whole < 0.5) bar *= step(0.05, abs(f));
        l = max(l, bar);
      }
    }
    vec2 u = mat2(c, -s, s, c) * p;
    float sq = max(abs(u.x), abs(u.y));
    vec2 v = vec2(u.x + u.y, u.x - u.y) * 0.7071;
    l = max(l, max(line(sq - 0.4, 0.007), line(max(abs(v.x), abs(v.y)) - 0.4, 0.007)) * step(r, 0.6));
    l = max(l, line(r - 0.16, 0.012));
    a = l * 0.95 + 0.16 * (1.0 - r) + exp(-abs(r - 0.965) * 26.0) * 0.2;
    // (drawn on as it opens, wiped as it goes)
    a *= smoothstep(ph * 1.2 - 0.2, ph * 1.2, vnoise(p * 3.0 + seed * 20.0) * 0.6 + 0.4 * (1.0 - r));
    col *= 1.0 + l * mix(0.12, 0.6, vNight);
  } else if (id == ${SHAPE.BEAM}) {
    float w = 1.0 - abs(p.y);
    float n = 0.55 + 0.5 * vnoise(vec2(p.y * 4.0 + seed * 13.0, uTime * 0.7 + p.x * 0.6));
    a = w * w * n * (1.0 - smoothstep(-0.5, 1.0, p.x)) * smoothstep(-1.0, -0.94, p.x);
    col = mix(col, WHITE, smoothstep(0.6, 1.0, w) * 0.5) * (1.0 + 0.5 * w);
  } else if (id == ${SHAPE.PALM}) {
    float d = round_(p, vec2(0.02, -0.36), vec2(0.5, 0.46));
    d = max(d, round_(p, vec2(-0.33, 0.24), vec2(0.115, 0.42)));
    d = max(d, round_(p, vec2(-0.08, 0.36), vec2(0.12, 0.48)));
    d = max(d, round_(p, vec2(0.17, 0.32), vec2(0.115, 0.45)));
    d = max(d, round_(p, vec2(0.39, 0.16), vec2(0.1, 0.36)));
    vec2 t = mat2(0.8, 0.6, -0.6, 0.8) * (p - vec2(-0.56, -0.2));
    d = max(d, round_(t, vec2(0.0), vec2(0.13, 0.36)));
    a = smoothstep(0.0, 0.1, d);
    float rim = 1.0 - smoothstep(0.02, 0.34, d);
    float whorl = line(fract(length(p - vec2(0.0, -0.36)) * 6.0 - ph * 2.0) - 0.5, 0.1) * step(0.2, d) * (1.0 - vMore.x);
    a *= 0.62 + 0.38 * rim + 0.2 * whorl;
    vec3 deep = mix(col * vec3(0.92, 0.66, 0.42), col, max(vNight, vMore.x));
    col = mix(deep, WHITE, rim * mix(0.5, 0.6, vNight) + 0.2 * whorl) * (1.0 + rim * 0.9 * mix(0.4, 1.0, vNight));
  } else if (id == ${SHAPE.GO}) {
    a = edge(1.0 - r);
    float z = sqrt(max(0.0, 1.0 - r * r));
    vec3 n = normalize(vec3(p * 0.85, z + 0.18));
    float lit = max(0.0, dot(n, normalize(vec3(-0.34, 0.5, 0.8))));
    // (slate, rubbed smooth: a small hard light, a broad soft one about it, and the sky along its upper edge)
    float shine = pow(lit, 60.0) * 0.95 + pow(lit, 9.0) * 0.26;
    col = col * (0.5 + 1.1 * lit) * mix(vLit, vec3(1.0), 0.4);
    col *= 0.45 + 0.55 * smoothstep(0.0, 0.14, 1.0 - r);
    col += vec3(0.86, 0.92, 1.0) * mix(vLit, vec3(1.0), 0.5) * (shine + 0.22 * smoothstep(0.7, 0.93, r) * smoothstep(0.97, 0.9, r) * smoothstep(0.1, 0.9, p.y - p.x * 0.3));
  } else if (id == ${SHAPE.HALO}) {
    float th = atan(p.y, p.x);
    float ray = pow(abs(cos(th * 9.0 + seed * 3.0)), 14.0) * smoothstep(0.62, 0.7, r) * (1.0 - smoothstep(0.72, 1.0, r));
    a = line(r - 0.6, 0.022) + exp(-abs(r - 0.6) * 15.0) * 0.4 + ray * 0.7 + 0.1 * smoothstep(0.6, 0.0, r);
    col = mix(col, WHITE, line(r - 0.6, 0.014) * 0.7) * 1.4;
  } else if (id == ${SHAPE.BLAZE}) {
    float n = fbm2(p * 1.2 + seed * 29.0 + vec2(0.0, -ph * 0.5)) * 0.6 + vnoise(p * 3.2 + seed * 57.0 - vec2(0.0, ph * 1.6)) * 0.4;
    float d = 1.0 - r + (n - 0.5) * 1.05;
    a = smoothstep(0.08, 0.26, d - ph * 0.5) * smoothstep(1.0, 0.88, r) * (1.0 - 0.8 * smoothstep(0.5, 1.0, ph));
    float heat = d * 1.1 + (n - 0.5) * 0.8 - ph * 1.6 + 0.14;
    vec3 c = vec3(0.27, 0.22, 0.22) * mix(vLit, vec3(1.0), 0.15) * (0.9 + 0.45 * (p.y * 0.5 - p.x * 0.3) + 0.5 * (n - 0.5));
    c = mix(c, rimOf(col), smoothstep(-0.16, 0.06, heat));
    c = mix(c, col * 1.2, smoothstep(0.08, 0.32, heat));
    col = mix(c, heart(col) * 1.8, smoothstep(0.4, 0.8, heat));
  } else if (id == ${SHAPE.BRUSH}) {
    // (its hairs run the length of it: dry they leave the paper bare between them, 飛白; pressed, the ink runs together)
    float x = clamp(p.x * 0.5 + 0.5 + p.y * 0.022 * (1.0 - vMore.x), 0.0, 1.0);
    float side = p.y < 0.0 ? 3.0 : 8.0;
    float ragged = vnoise(vec2(x * 9.0 + seed * 19.0, side)) * 0.15 + vnoise(vec2(x * 31.0 + seed * 7.0, side * 2.0)) * 0.07;
    float press = mix(smoothstep(0.45, 0.93, x), 1.0, vMore.y);
    float q = max(0.0, (x - 0.9) / 0.1);
    float tip = mix(sqrt(max(0.0, 1.0 - q * q)), 1.0, vMore.x);
    float d = mix(0.52, 0.98, press) * tip - ragged - abs(p.y);
    float hair = vnoise(vec2(p.y * 11.0 + seed * 31.0, x * 1.7 + seed * 3.0)) * 0.6 + vnoise(vec2(p.y * 29.0 + seed * 5.0, x * 4.5)) * 0.4;
    float dry = mix(0.6, 0.02, smoothstep(0.56, 0.9, x)) + smoothstep(0.0, 0.7, ph * 1.7 - x) * 1.1;
    a = edge(d) * smoothstep(dry - 0.1, dry + 0.1, hair + 0.08) * smoothstep(0.0, 0.1, x);
    // wet ink is darkest where it stops
    float pool = 1.0 - smoothstep(0.0, 0.2, d);
    col = mix(col * (0.84 + 0.42 * hair) + vec3(0.05, 0.04, 0.03), col * vec3(0.66, 0.6, 0.6), pool * 0.7) * mix(vec3(1.0), vLit, 0.3);
  }
  a = min(a, 1.0) * vCol.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col * a, a * (1.0 - add));
}
`;

function layer(env, max, order) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const data = new Float32Array(max * STRIDE);
  const buf = new THREE.InstancedInterleavedBuffer(data, STRIDE, 1);
  buf.setUsage(THREE.DynamicDrawUsage);
  let at = 0;
  for (const [name, size] of [['aAt', 3], ['aU', 3], ['aV', 3], ['aCol', 4], ['aHow', 4], ['aMore', 4]]) {
    geo.setAttribute(name, new THREE.InterleavedBufferAttribute(buf, size, at));
    at += size;
  }
  geo.instanceCount = 0;
  const mat = env.mat({
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    // light adds to what is behind it, matter lies over it: both in one list, in the order they are given
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  return { geo, data, buf, mat, mesh, max, n: 0 };
}

const NONE = {};

export function createSparks(env, { over = 1300, under = 160, bits = 1100 } = {}) {
  const air = layer(env, over, 20);
  const floor = layer(env, under, 1.6);
  const group = new THREE.Group();
  group.add(floor.mesh, air.mesh);
  // which way the eye looks (set each frame): right, up, and toward it
  const R = [1, 0, 0];
  const V = [0, 1, 0];
  const F = [0, 0, 1];
  const live = [];

  /** One card: its middle, half of it one way and half the other. o: { add, ph, seed, m0, m1, m2, near } */
  function put(L, shape, x, h, y, ux, uh, uy, vx, vh, vy, c, a, o) {
    if (L.n >= L.max || !(a > 0.004)) return;
    const d = L.data;
    let i = L.n++ * STRIDE;
    d[i++] = x;
    d[i++] = h;
    d[i++] = y;
    d[i++] = ux;
    d[i++] = uh;
    d[i++] = uy;
    d[i++] = vx;
    d[i++] = vh;
    d[i++] = vy;
    d[i++] = c[0];
    d[i++] = c[1];
    d[i++] = c[2];
    d[i++] = a;
    d[i++] = shape;
    d[i++] = o.add ?? 0;
    d[i++] = o.ph ?? 0;
    d[i++] = o.seed ?? 0;
    d[i++] = o.m0 ?? 0;
    d[i++] = o.m1 ?? 0;
    d[i++] = o.m2 ?? 0;
    d[i] = o.near ?? 12;
  }

  /** Turned to the eye. size: half as wide as it is; tall: so many times as tall; turn: about its middle. */
  function face(shape, x, h, y, size, c, a, o = NONE) {
    const t = o.turn || 0;
    const [cs, sn] = t ? [Math.cos(t) * size, Math.sin(t) * size] : [size, 0];
    const k = o.tall ?? 1;
    put(air, shape, x, h, y,
      R[0] * cs + V[0] * sn, R[1] * cs + V[1] * sn, R[2] * cs + V[2] * sn,
      (V[0] * cs - R[0] * sn) * k, (V[1] * cs - R[1] * sn) * k, (V[2] * cs - R[2] * sn) * k, c, a, o);
  }

  /** Lying on the ground. (o.air: in with what is in the air, over people's feet) */
  function flat(shape, x, h, y, size, c, a, o = NONE) {
    const t = o.turn || 0;
    const [cs, sn] = [Math.cos(t) * size, Math.sin(t) * size];
    put(o.air ? air : floor, shape, x, h, y, cs, 0, sn, -sn, 0, cs, c, a, o.near === undefined ? { ...o, near: o.air ? 4 : 26 } : o);
  }

  /** Along a line from a to b ([x, height, y]), so wide (half of it), its side to the eye. */
  function along(shape, a, b, wide, c, al, o = NONE) {
    const ux = (b[0] - a[0]) / 2;
    const uh = (b[1] - a[1]) / 2;
    const uy = (b[2] - a[2]) / 2;
    let vx = uh * F[2] - uy * F[1];
    let vh = uy * F[0] - ux * F[2];
    let vy = ux * F[1] - uh * F[0];
    const l = Math.hypot(vx, vh, vy);
    if (l < 1e-4) return;
    const k = wide / l;
    vx *= k;
    vh *= k;
    vy *= k;
    // (what is "above" the line is above it on the screen)
    if (vx * V[0] + vh * V[1] + vy * V[2] < 0) {
      vx = -vx;
      vh = -vh;
      vy = -vy;
    }
    put(air, shape, a[0] + ux, a[1] + uh, a[2] + uy, ux, uh, uy, vx, vh, vy, c, al, o);
  }

  /** In any plane: half of it along u, half along v (each [x, height, y]). */
  const plane = (shape, x, h, y, u, v, c, a, o = NONE) => put(o.under ? floor : air, shape, x, h, y, u[0], u[1], u[2], v[0], v[1], v[2], c, a, o);

  /**
   * Something thrown. b: { at (when), life, x, h, y, vx, vh, vy (steps a second), drag, g (how fast it falls), floor (it
   * lies there when it comes down), r (how big, half), to (… and by the end), shape, c, c2 (the colour it goes to), a, add,
   * long (a streak along the way it goes: so many times as long as it is wide), turn, spin, tall, soft (comes in softly),
   * hold (stays as it is until so far through its life), seed, m0, m1, m2, near }
   */
  function toss(b) {
    if (live.length < bits) live.push(b);
  }

  const mixed = [0, 0, 0];
  function fly(now) {
    for (let i = 0; i < live.length;) {
      const b = live[i];
      const age = now - b.at;
      if (age >= b.life || age < -3) {
        live[i] = live[live.length - 1];
        live.pop();
        continue;
      }
      i++;
      if (age < 0) continue;
      const p = age / b.life;
      const k = b.drag || 0;
      const f = k > 0 ? (1 - Math.exp(-k * age)) / k : age;
      const slow = k > 0 ? Math.exp(-k * age) : 1;
      const x = b.x + (b.vx || 0) * f;
      const y = b.y + (b.vy || 0) * f;
      let h = b.h + (b.vh || 0) * f - 0.5 * (b.g || 0) * age * age;
      let lies = false;
      if (b.floor !== undefined && h < b.floor) {
        h = b.floor;
        lies = true;
      }
      const e = 1 - (1 - p) * (1 - p);
      const r = b.to === undefined ? b.r : b.r + (b.to - b.r) * e;
      const hold = b.hold || 0;
      let a = (b.a ?? 1) * (p < hold ? 1 : 1 - ((p - hold) / (1 - hold)) ** 1.6);
      if (b.soft) a *= Math.min(1, p / b.soft);
      let c = b.c;
      if (b.c2) {
        for (let q = 0; q < 3; q++) mixed[q] = b.c[q] + (b.c2[q] - b.c[q]) * p;
        c = mixed;
      }
      how.add = b.add ?? 0;
      how.ph = b.ph === undefined ? p : b.ph;
      how.seed = b.seed ?? 0;
      how.m0 = b.m0;
      how.m1 = b.m1;
      how.m2 = b.m2;
      how.near = b.near;
      how.tall = b.tall;
      how.turn = (b.turn || 0) + (b.spin && !lies ? b.spin * age : 0);
      if (b.long) {
        // along the way it goes
        let vx = (b.vx || 0) * slow;
        let vy = (b.vy || 0) * slow;
        let vh = lies ? 0 : (b.vh || 0) * slow - (b.g || 0) * age;
        const v = Math.hypot(vx, vy, vh) || 1;
        const l = Math.min(r * b.long, r * 1.2 + v * 0.045 * (b.trail || 1));
        vx = (vx / v) * l;
        vy = (vy / v) * l;
        vh = (vh / v) * l;
        A[0] = x - vx;
        A[1] = h - vh;
        A[2] = y - vy;
        Z[0] = x + vx;
        Z[1] = h + vh;
        Z[2] = y + vy;
        along(b.shape, A, Z, r, c, a, how);
      } else if (b.flat) flat(b.shape, x, h, y, r, c, a, { ...how });
      else face(b.shape, x, h, y, r, c, a, how);
    }
  }
  const how = {};
  const A = [0, 0, 0];
  const Z = [0, 0, 0];

  return {
    group,
    /** Which way the eye looks: right, up, and toward it. */
    right: R,
    up: V,
    eye: F,
    /** What is in the air this moment, thrown before. */
    live,
    toss,
    face,
    flat,
    along,
    plane,
    fly,
    begin(camera) {
      air.n = floor.n = 0;
      const m = camera.matrixWorld.elements;
      for (let k = 0; k < 3; k++) {
        R[k] = m[k];
        V[k] = m[4 + k];
        F[k] = m[8 + k];
      }
    },
    end() {
      for (const L of [air, floor]) {
        L.geo.instanceCount = L.n;
        L.mesh.visible = L.n > 0;
        if (!L.n) continue;
        L.buf.clearUpdateRanges();
        L.buf.addUpdateRange(0, L.n * STRIDE);
        L.buf.needsUpdate = true;
      }
    },
    get count() {
      return [air.n, floor.n, live.length];
    },
    dispose() {
      for (const L of [air, floor]) {
        L.geo.dispose();
        L.mat.dispose();
      }
    },
  };
}
