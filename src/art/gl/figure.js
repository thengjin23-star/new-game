// (3.1) People as they stand in the world: round, turned whichever way they go, the light on them and their shadow on the
// ground. Each has a body shaped once for how they are dressed (gl/body.js), hung on bones moved each frame
// (gl/motions.js); all the bones of all of them go to the GPU in one small picture, a row for each.
//
// Painted, not modelled, to look at: two tones with a brushed edge between them, the pigment gathered darker toward the
// outline, and round the outline a line of ink — the same skin turned inside out and pushed a little outward.

import * as THREE from './three.js';
import { GLSL_COMMON, GLSL_LIGHT } from './env.js';
import { shapeBody, B, BONES } from './body.js';
import { IN_WATER } from './mirror.js';
import { POSE, Q, stand, ease, walk, sit, strideOf, solve, CARRIES, DOES } from './motions.js';
import { shapeBeast } from './beasts.js';
import { BEAST_POSE, GAITS, solveBeast } from './gaits.js';

const TEXELS = 64; // three to a bone, and four more of what else is to be known of them
const MORE = BONES * 3;
/** How big they stand beside the houses. */
const SIZE = 0.82;

const SKIN = /* glsl */ `
${GLSL_COMMON}
uniform highp sampler2D uBones;
attribute vec4 aNor;
attribute vec4 aCol;
attribute vec4 aBone;
attribute vec4 aWt;
int rowOf() {
  return int(modelMatrix[0][0] + 0.5) - 1;
}
/** Where a point of the body is (about the feet), and which way it faces. */
void pose(int row, out vec3 p, out vec3 n, out float full) {
  vec4 q = vec4(position, 1.0);
  p = vec3(0.0);
  n = vec3(0.0);
  float level = 0.0;
  full = 0.0;
  for (int i = 0; i < 3; i++) {
    float w = i == 0 ? aWt.x : i == 1 ? aWt.y : aWt.z;
    if (w < 0.002) continue;
    int b = int((i == 0 ? aBone.x : i == 1 ? aBone.y : aBone.z) + 0.5) * 3;
    vec4 r0 = texelFetch(uBones, ivec2(b, row), 0);
    vec4 r1 = texelFetch(uBones, ivec2(b + 1, row), 0);
    vec4 r2 = texelFetch(uBones, ivec2(b + 2, row), 0);
    p += w * vec3(dot(r0, q), dot(r1, q), dot(r2, q));
    n += w * vec3(dot(r0.xyz, aNor.xyz), dot(r1.xyz, aNor.xyz), dot(r2.xyz, aNor.xyz));
    // (how level the forearm is, for the sleeve that hangs from it)
    float l = length(vec3(r0.y, r1.y, r2.y));
    full += w * l;
    if (i == 1) level = 1.0 - abs(r1.y) / max(l, 0.001);
  }
  n = normalize(n);
  float loose = aWt.w;
  if (loose > 0.003) {
    vec4 A = texelFetch(uBones, ivec2(${MORE}, row), 0);
    vec4 L = texelFetch(uBones, ivec2(${MORE + 1}, row), 0);
    float size = A.x;
    if (aCol.w > 5.5 && aCol.w < 6.5) {
      // a wide sleeve: its lower side falls from a forearm held level
      float under = smoothstep(0.45, -0.75, aNor.w < -0.5 ? -n.y : n.y);
      p.y -= loose * level * under * 9.0 * size;
      p.xz += L.xy * loose * 0.45;
      p.xz += loose * 0.35 * size * vec2(sin(uTime * 1.9 + A.w), cos(uTime * 1.6 + A.w)) * under;
    } else {
      // what hangs loose trails behind, and stirs in the air
      float k = loose * loose;
      p.xz += L.xy * k;
      p.y += dot(L.xy, L.xy) * 0.02 * k;
      float f = sin(uTime * (2.1 + L.z * 2.0) + position.y * 0.32 + position.x * 0.2 + A.w * 6.0);
      p.xz += vec2(0.55, 0.3) * f * k * (0.5 + L.z) * size;
    }
  }
}
`;

const VERT = /* glsl */ `
${SKIN}
uniform float uLine;
varying vec3 vN;
varying vec3 vWorld;
varying vec4 vCol;
varying vec3 vRest;
varying vec4 vWho;
varying vec4 vTint;
varying vec3 vFoot;
varying float vInk;
varying float vOpen;
void main() {
  int row = rowOf();
  vec3 p, n;
  float full;
  pose(row, p, n, full);
  vec3 foot = modelMatrix[3].xyz;
  // (toward the sides of the picture everything upright leans outward: a house may, but someone standing would look about
  // to fall. They are held nearly straight.)
  vec4 at = viewMatrix * vec4(foot, 1.0);
  p.x += p.y * 0.82 * viewMatrix[1][2] * at.x / max(-at.z, 1.0) * projectionMatrix[2][3];
  vec3 w = p + foot;
  vInk = aNor.w;
  if (vInk > 0.5) {
    // the brush line: as wide on the screen near and far, a little uneven along its way
    float d = distance(cameraPosition, w);
    float wide = clamp(uLine * d, 0.26, 0.95) * (0.55 + 0.9 * vnoise(position.xy * 0.33 + position.z * 0.27));
    w += n * wide * min(1.0, full * 1.4);
  }
  vec4 v = viewMatrix * vec4(w, 1.0);
  // (set back a little: a line where one thing stands before another, not in every crease)
  if (vInk > 0.5) v.xyz *= 1.0 + 0.7 / max(-v.z, 1.0);
  vN = n;
  vWorld = w;
  vCol = vec4(aCol.rgb / 255.0, aCol.w);
  vRest = position;
  vOpen = aBone.w / 255.0;
  vFoot = foot;
  vWho = texelFetch(uBones, ivec2(${MORE}, row), 0);
  vTint = texelFetch(uBones, ivec2(${MORE + 2}, row), 0);
  gl_Position = projectionMatrix * v;
}
`;

const FRAG = /* glsl */ `
${GLSL_LIGHT}
uniform float uClipY;
varying vec3 vN;
varying vec3 vWorld;
varying vec4 vCol;
varying vec3 vRest;
varying vec4 vWho;
varying vec4 vTint;
varying vec3 vFoot;
varying float vInk;
varying float vOpen;
uniform float uHollow;
float position1(vec3 p) {
  return p.x * 0.5 + p.y * 0.3;
}
#ifdef BEAST
uniform float uTime;
/** What is painted on a hide (KIND, gl/clay.js): p, where on it, as it was shaped; col: its colour there. fur: how the strokes of the hair lie. */
vec3 painted(float kind, vec3 p, vec3 col, inout float gloss, inout float glow, out float fur) {
  bool down = kind > 16.5 && kind < 17.5;
  // the hair: long strokes the way it lies (back along the body, down the legs)
  vec2 q = down ? vec2(p.x * 1.3 + p.z * 1.5, p.y * 0.26) : vec2(p.x * 1.1 + p.y * 1.4, p.z * 0.24);
  fur = vnoise(q) * 0.62 + vnoise(q * 2.3 + 5.0) * 0.38;
  if (kind < 8.5 || down) return col * (0.8 + 0.4 * fur);
  if (kind < 9.5) {
    // a tiger's stripes: across the back, round the legs
    float leg = (1.0 - smoothstep(8.6, 9.6, p.y)) * step(-11.4, p.z);
    float w = vnoise(vec2(p.y * 0.3 + 2.0, p.z * 0.16)) * 3.2;
    float wide = 0.3 + 0.36 * vnoise(vec2(p.z * 0.4 + 7.0, p.y * 0.5));
    float s = abs(fract((p.z * 0.95 + w + abs(p.x) * 0.25) * 0.33) - 0.5) * 2.0;
    float r = abs(fract((p.y * 1.3 + vnoise(p.xz * 0.5) * 1.6) * 0.36) - 0.5) * 2.0;
    float ink = mix(1.0 - smoothstep(wide - 0.07, wide + 0.05, s), (1.0 - smoothstep(wide - 0.12, wide, r)) * 0.9, leg);
    return mix(col * (0.84 + 0.32 * fur), vec3(0.11, 0.08, 0.09), ink * smoothstep(0.3, 0.42, wide));
  }
  if (kind < 10.5) {
    // rings, broken, the middle of them darker (gold ones and snowy ones alike)
    vec3 g = p / 2.5;
    vec3 c = floor(g - 0.5);
    float d = 9.0;
    for (int i = 0; i < 8; i++) {
      vec3 e = c + vec3(float(i & 1), float((i >> 1) & 1), float(i >> 2));
      vec2 h = e.xy * 1.7 + e.z * vec2(3.1, 5.3);
      vec3 o = e + 0.5 + 0.5 * (vec3(vnoise(h), vnoise(h + 11.0), vnoise(h + 23.0)) - 0.5);
      d = min(d, distance(g, o));
    }
    float ring = smoothstep(0.17, 0.23, d) * (1.0 - smoothstep(0.34, 0.41, d)) * smoothstep(0.28, 0.45, vnoise(p.xz * 1.3 + p.y));
    vec3 b = mix(col, col * vec3(0.84, 0.74, 0.62), 1.0 - smoothstep(0.17, 0.23, d));
    return mix(b * (0.86 + 0.28 * fur), vec3(0.14, 0.11, 0.12), ring * 0.92);
  }
  if (kind < 11.5) {
    // scales, one row over the next
    vec2 u = vec2(p.z, (3.2 - atan(abs(p.x), p.y - 13.4)) * 3.6) / 1.35;
    float r = floor(u.y);
    vec2 c = vec2(fract(u.x + 0.5 * mod(r, 2.0)) - 0.5, fract(u.y));
    float d = length(c * vec2(1.0, 0.92));
    gloss = max(gloss, 0.5);
    return col * (0.84 + 0.3 * smoothstep(0.62, 0.1, d)) * (1.0 - 0.42 * smoothstep(0.42, 0.5, d) * (1.0 - smoothstep(0.52, 0.66, d)));
  }
  if (kind < 12.5) {
    // a snake: its scales lie slantwise; the body is shaped about the line y = 0, along z
    float a = atan(p.x, p.y);
    float r = length(p.xy);
    vec2 u = vec2(p.z * 0.95, a * max(r, 1.0) * 1.1);
    vec2 c = abs(fract(vec2(u.x + u.y, u.x - u.y) * 0.5) - 0.5);
    float e = max(c.x, c.y);
    gloss = max(gloss, 0.8);
    // dark saddles along the back, a broken light line down the middle of it
    float s = abs(fract(p.z * 0.16) - 0.5) * 2.0;
    float back = 1.0 - smoothstep(0.45, 1.0, abs(a) + s * 0.55);
    col = mix(col, col * 0.52, back);
    col = mix(col, col * 1.5 + 0.16, (1.0 - smoothstep(0.13, 0.2, abs(p.x) / max(r, 0.5))) * step(0.0, p.y) * smoothstep(0.3, 0.42, s));
    return col * (1.06 - 0.34 * smoothstep(0.34, 0.48, e));
  }
  if (kind < 13.5) {
    // shell and horn: long scratches, worn at the edges
    float s = vnoise(vec2(p.x * 0.9 + p.y * 0.7, p.z * 0.9)) * 0.6 + vnoise(p.xz * 2.6 + p.y) * 0.4;
    gloss = max(gloss, 0.7);
    return col * (0.8 + 0.4 * s);
  }
  if (kind < 14.5) {
    // stone: speckled, chipped, cracked
    float g = vnoise(p.xy * 1.6 + p.z * 1.3);
    float s = vnoise(p.xy * 0.4 + p.z * 0.37);
    float k = abs(vnoise(p.xy * 0.24 + p.z * 0.21 + 3.0) - 0.5);
    col *= 0.76 + 0.3 * g + 0.22 * s;
    return mix(col, col * 0.42, (1.0 - smoothstep(0.008, 0.028, k)) * smoothstep(0.4, 0.55, vnoise(p.xz * 0.3 + p.y * 0.22 + 9.0)));
  }
  if (kind < 15.5) {
    // bark: ridges running up
    float a = atan(p.x, p.z);
    float s = vnoise(vec2(a * 5.0 + vnoise(p.xy * 0.2) * 2.0, p.y * 0.16));
    float t = vnoise(vec2(a * 11.0, p.y * 0.34 + 4.0));
    return mix(col * (0.72 + 0.5 * s + 0.16 * t), col * 0.36, smoothstep(0.36, 0.24, s));
  }
  if (kind < 16.5) {
    // written over, column by column
    vec2 u = vec2((p.x + p.z) * 0.9, p.y * 0.9);
    vec2 c = floor(u);
    vec2 f = fract(u) - 0.5;
    float ink = step(0.52, vnoise(u * vec2(3.2, 4.6) + c * 3.7)) * step(max(abs(f.x) * 1.3, abs(f.y) * 1.15), 0.44) * step(0.16, vnoise(c * 5.3));
    return mix(col * (0.9 + 0.2 * fur), vec3(0.16, 0.14, 0.17), ink * 0.8);
  }
  if (kind > 22.5) {
    // a leaf of a book: column by column from the middle of the back down; the body lies about y = 0, along z
    float a = atan(p.x, p.y);
    vec2 u = vec2(p.z * 1.75, a * max(length(p.xy), 1.0) * 1.25);
    vec2 c = floor(u);
    vec2 f = fract(u) - 0.5;
    float ink = step(0.5, vnoise(u * vec2(4.2, 3.4) + c * 3.7)) * step(max(abs(f.x) * 1.45, abs(f.y) * 1.2), 0.46) * step(0.2, vnoise(c * 5.3));
    ink *= 1.0 - smoothstep(1.5, 1.7, abs(a));
    return mix(col * (0.88 + 0.24 * vnoise(p.xz * 0.7 + p.y)), vec3(0.17, 0.14, 0.16), ink * 0.82);
  }
  if (kind > 21.5) {
    // dark stone, light in its cracks (the colour given is the light's)
    float g = vnoise(p.xy * 1.6 + p.z * 1.3);
    float k = abs(vnoise(p.xy * 0.3 + p.z * 0.27 + 3.0) - 0.5);
    float j = abs(vnoise(p.zy * 0.34 + p.x * 0.23 + 8.0) - 0.5);
    float lit = max(1.0 - smoothstep(0.01, 0.036, k), (1.0 - smoothstep(0.006, 0.024, j)) * 0.6) * smoothstep(0.24, 0.42, vnoise(p.xy * 0.16 + p.z * 0.2 + 5.0));
    glow = lit * (0.8 + 0.35 * sin(uTime * 1.7 + p.y * 0.4));
    return mix(vec3(0.27, 0.26, 0.33) * (0.7 + 0.5 * g), col, lit);
  }
  if (kind > 20.5) {
    // a turtle's back: plates with six sides, each with the rings of its years
    vec2 h = p.xz / 4.7;
    vec2 r = vec2(1.0, 1.7320508);
    vec2 a = mod(h + 0.5 * r, r) - 0.5 * r;
    vec2 b = mod(h, r) - 0.5 * r;
    vec2 g = dot(a, a) < dot(b, b) ? a : b;
    float d = max(dot(abs(g), vec2(0.5, 0.8660254)), abs(g.x));
    gloss = max(gloss, 0.75);
    col *= 0.9 + 0.16 * sin(d * 46.0) * smoothstep(0.1, 0.3, d) + 0.24 * (vnoise(p.xz * 1.1 + p.y) - 0.5);
    col = mix(col * 1.2, col, smoothstep(0.0, 0.34, d));
    return mix(col, col * 0.34, smoothstep(0.425, 0.465, d));
  }
  if (kind > 19.5) {
    // a dragon's: rows of scales one over the next, broad plates across the belly; the body lies about y = 0, along z
    float a = atan(p.x, p.y);
    float r = max(length(p.xy), 1.0);
    vec2 u = vec2(p.z, abs(a) * r) / 1.15;
    float k = floor(u.y);
    vec2 c = vec2(fract(u.x + 0.5 * mod(k, 2.0)) - 0.5, fract(u.y));
    float d = length(c * vec2(1.0, 0.92));
    float belly = smoothstep(2.0, 2.25, abs(a));
    float plate = abs(fract(p.z * 0.42) - 0.5) * 2.0;
    gloss = max(gloss, 0.75);
    vec3 s = col * (0.82 + 0.34 * smoothstep(0.62, 0.1, d)) * (1.0 - 0.45 * smoothstep(0.42, 0.5, d) * (1.0 - smoothstep(0.52, 0.66, d)));
    return mix(s, col * (1.06 - 0.4 * smoothstep(0.82, 0.96, plate)), belly);
  }
  if (kind > 18.5) {
    // a fawn's white flecks, along the back only
    vec3 g = p / vec3(1.7, 1.7, 2.1);
    vec3 c = floor(g);
    vec2 h = c.xy * 1.7 + c.z * vec2(3.1, 5.3);
    vec3 o = c + 0.5 + 0.4 * (vec3(vnoise(h), vnoise(h + 11.0), vnoise(h + 23.0)) - 0.5);
    float d = distance(g, o);
    return mix(col * (0.84 + 0.32 * fur), vec3(0.97, 0.94, 0.86), (1.0 - smoothstep(0.2, 0.32, d)) * smoothstep(13.4, 14.6, p.y) * (1.0 - smoothstep(17.0, 18.5, p.y)) * 0.85);
  }
  // a bare hide: a little mottled
  gloss = max(gloss, 0.35);
  return col * (0.86 + 0.28 * vnoise(p.xy * 0.7 + p.z * 0.6));
}
#endif
void main() {
  if (vWorld.y < uClipY) discard;
  if (vWho.y < 0.995 && scatter() > vWho.y) discard;
  vec3 col = vCol.rgb;
  float kind = floor(vCol.w + 0.5);
  float up = max(0.0, vWorld.y - vFoot.y);
  vec3 full = uAmbient + uSunColor * 0.8;
  if (vInk > 0.5) {
    vec3 ink = mix(col * 0.2, vec3(0.13, 0.11, 0.15), 0.62);
    ink = mix(ink, vTint.rgb * 0.35, vTint.a);
    gl_FragColor = vec4(haze(ink * full + lampAt(vFoot.xz) * 0.05, vWorld), 1.0);
    return;
  }
  vec3 n = normalize(vN);
  vec3 v = normalize(uCam - vWorld);
  float nv = clamp(dot(n, v), 0.0, 1.0);
  // the wash: pigment lies unevenly, and gathers toward the edge of what it fills
  float wash = vnoise(vRest.xy * 0.42 + vRest.z * 0.31);
  float fine = vnoise(vRest.xy * 1.5 + vRest.z * 1.1 + 3.7);
  float gloss = 0.0;
  float glow = 0.0;
  float fur = 0.5;
  vec3 raw = col;
#ifdef BEAST
  if (kind > 6.5) {
    col = painted(kind, vRest, col, gloss, glow, fur);
    kind = 7.0;
  }
#endif
  bool cloth = kind < 0.5 || (kind > 5.5 && kind < 7.5);
  if (cloth) {
    col *= 0.93 + 0.13 * wash;
    float edge = pow(1.0 - nv, 2.2);
    col = mix(col, col * mix(vec3(0.62, 0.6, 0.72), col, 0.4), 0.55 * edge);
  }
  // in a hollow (under the chin, inside an elbow, between the folds) the pigment gathers, and less light comes
  float open = (kind > 3.5 && kind < 5.5) || glow > 0.5 ? 1.0 : mix(1.0, smoothstep(0.08, 0.86, vOpen), uHollow);
  // (on skin it is only a blush of shade)
  if (kind > 0.5 && kind < 1.5) {
    open = 0.45 + 0.55 * open;
    col *= mix(vec3(0.74, 0.55, 0.52), vec3(1.0), open);
  } else col *= mix(vec3(0.56, 0.5, 0.62), vec3(1.0), open);
  float ndl = dot(n, uSunDir);
  float sun = sunAt(vWorld + uSunDir * 3.0, n) * cloudShade(vWorld);
  // (the edge between the tones brushed downward, as folds fall)
  float brush = cloth ? (vnoise(vec2(vRest.x * 0.55 + vRest.z * 0.5, vRest.y * 0.1)) - 0.5) * 0.2 + (fine - 0.5) * 0.08 : 0.0;
#ifdef BEAST
  // (on fur: broken along the hairs)
  brush = (fur - 0.5) * 0.7 * (1.0 - gloss) + (fine - 0.5) * 0.1;
#endif
  float lit = smoothstep(-0.02, 0.2, ndl + brush) * 0.84 + smoothstep(0.5, 0.86, ndl + brush * 0.6) * 0.2;
  lit *= mix(0.72, 1.0, open);
  vec3 amb = mix(uBounce, uAmbient, n.y * 0.5 + 0.5) * mix(0.74, 1.0, open);
  if (kind > 0.5 && kind < 1.5) {
    // skin: never harsh; the shade on it warm
    lit = mix(lit, 0.86, 0.42);
    col = mix(col * vec3(1.0, 0.9, 0.87), col, smoothstep(0.0, 1.0, lit));
    amb *= 1.12;
  } else if (kind > 3.5 && kind < 4.5) {
    lit = 0.85;
    amb = uAmbient * 1.1;
  }
  vec3 light = amb + uSunColor * lit * sun;
  // lamplight from whichever side it falls
  vec3 lamp = lampAt(vFoot.xz + n.xz * 11.0);
  light += lamp * (1.0 - 0.7 * smoothstep(18.0, 90.0, up)) * (0.7 + 0.3 * n.z);
  vec3 c = col * light;
  // a fine bright edge on the side the light comes over
  float rim = pow(1.0 - nv, 3.0) * smoothstep(0.0, 0.55, ndl + 0.25) * sun;
  c += uSunColor * rim * (0.28 + 0.4 * col);
  if ((kind > 1.5 && kind < 2.5) || kind > 7.5) {
    // hair: light lies on it in a band, broken by the strands
    float round_ = kind > 7.5 ? position1(vRest) : atan(vRest.x, vRest.z);
    float b = dot(n, normalize(v * 0.9 + vec3(0.0, 1.0, 0.0)));
    float strand = smoothstep(0.3, 0.75, vnoise(vec2(round_ * 9.0, vRest.y * 0.1 + 2.0)));
    float at = 0.8 + 0.045 * (vnoise(vec2(round_ * 5.0, 4.0)) - 0.5);
    float sheen = kind > 7.5 ? smoothstep(0.8, 1.0, b) * 0.4 : smoothstep(at - 0.055, at, b) * (1.0 - smoothstep(at + 0.05, at + 0.1, b));
    c += sheen * strand * (uAmbient * 0.34 + uSunColor * sun * 0.42) * mix(vec3(0.42, 0.46, 0.62), vec3(1.0), dot(col, vec3(0.4)));
  } else if (kind > 2.5 && kind < 3.5) {
    vec3 h = normalize(v + uSunDir);
    float s = pow(max(dot(n, h), 0.0), 30.0);
    c += (uSunColor * sun * 1.2 + uAmbient * 0.35) * s * (0.4 + col);
    c += col * uAmbient * smoothstep(0.55, 0.95, n.y * 0.6 + nv * 0.5) * 0.35;
  } else if (kind > 4.5 && kind < 5.5) c = col * 1.7;
#ifdef BEAST
  c = mix(c, raw * 1.7, min(glow, 1.0));
  if (gloss > 0.0) {
    // wet, or hard and smooth: a band of light along the top of it
    float h = pow(max(dot(n, normalize(v + uSunDir)), 0.0), 22.0);
    c += (uSunColor * sun * 0.7 + uAmbient * 0.16) * h * gloss * (0.35 + 0.65 * col);
  }
#endif
  // (white hair, a white robe in the sun: as white as paper, and no whiter)
  if (kind < 2.5 || kind > 5.5) {
    float m = max(c.r, max(c.g, c.b));
    if (m > 0.78) c *= (0.78 + 0.2 * (1.0 - exp((0.78 - m) / 0.2))) / m;
  }
  c = mix(c, vTint.rgb * (0.55 + 0.45 * light), vTint.a);
  // (struck: red for a moment)
  c = mix(c, vec3(1.0, 0.36, 0.28) * (0.5 + 0.7 * light), vWho.z);
  gl_FragColor = vec4(haze(c, vWorld), 1.0);
}
`;

// Someone made of light (法相; what a dash leaves behind it): no ink, no shadow; the edge of them the brightest, and light
// running up over them as smoke does.
const LIGHT = /* glsl */ `
${GLSL_LIGHT}
uniform float uTime;
varying vec3 vN;
varying vec3 vWorld;
varying vec4 vCol;
varying vec3 vRest;
varying vec4 vWho;
varying vec4 vTint;
varying vec3 vFoot;
varying float vInk;
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(uCam - vWorld);
  float nv = clamp(dot(n, v), 0.0, 1.0);
  float rim = pow(1.0 - nv, 1.6);
  float flow = vnoise(vec2(vRest.x * 0.3 + vRest.z * 0.26, vRest.y * 0.15 - uTime * 0.7)) * 0.65 + vnoise(vec2(vRest.x * 0.9 + 5.0, vRest.y * 0.5 - uTime * 1.6)) * 0.35;
  float folds = 0.72 + 0.4 * smoothstep(-0.2, 0.8, dot(n, normalize(vec3(-0.4, 0.8, 0.5))));
  float a = min(1.0, (0.42 + 0.62 * rim) * (0.62 + 0.6 * flow)) * vTint.a * vWho.y;
  // (its feet are hardly there)
  a *= smoothstep(-2.0, 20.0, vRest.y);
  // (what is dark on them is dark in the light too: a face, folds, hair)
  float ink = dot(vCol.rgb, vec3(0.33));
  vec3 c = mix(vTint.rgb * mix(0.42, 1.05, smoothstep(0.1, 0.75, ink)) * mix(0.8, 1.0, uDark), vec3(1.0, 0.98, 0.9), rim * mix(0.35, 0.45, uDark)) * folds * (0.95 + 0.45 * rim);
  if (vInk > 0.5) {
    // their lines: by day drawn in the deep of their own colour, by night in light
    c = mix(vTint.rgb * vec3(0.5, 0.34, 0.3), vTint.rgb * 0.7 + 0.45, uDark);
    a = min(1.0, vTint.a * 1.15) * vWho.y;
  }
  gl_FragColor = vec4(c * a, a * mix(0.92, 0.62, uDark));
}
`;

// Behind a house, a tree, a hill: the shape of them only, washed thin over what hides them (only what stands well before
// them counts, not the grass they stand in), each point of the picture once however many lie on it; and round it, drawn
// after, one line.
const GHOST_VERT = /* glsl */ `
${SKIN}
varying float vA;
varying float vFoe;
varying vec3 vFoot;
varying float vEdge;
void main() {
  int row = rowOf();
  vec3 p, n;
  float full;
  pose(row, p, n, full);
  vec3 foot = modelMatrix[3].xyz;
  vEdge = step(0.5, aNor.w);
  if (vEdge > 0.5) p += n * clamp(0.0011 * distance(cameraPosition, foot), 0.5, 1.5) * min(1.0, full * 1.4);
  vec4 at = viewMatrix * vec4(foot, 1.0);
  p.x += p.y * 0.82 * viewMatrix[1][2] * at.x / max(-at.z, 1.0) * projectionMatrix[2][3];
  vec4 v = viewMatrix * vec4(p + foot, 1.0);
  vec4 q = projectionMatrix * v;
  vec4 near = projectionMatrix * vec4(v.xy, min(v.z + 30.0, -1.0), 1.0);
  q.z = near.z / near.w * q.w;
  vec4 how = texelFetch(uBones, ivec2(${MORE + 3}, row), 0);
  vA = texelFetch(uBones, ivec2(${MORE}, row), 0).y * how.x;
  vFoe = how.y;
  vFoot = foot;
  gl_Position = q;
}
`;
const GHOST_FRAG = /* glsl */ `
${GLSL_LIGHT}
varying float vA;
varying float vFoe;
varying vec3 vFoot;
varying float vEdge;
void main() {
  if (vA < 0.01) discard;
  vec3 c = (uAmbient * 1.05 + uSunColor * 0.4 + lampAt(vFoot.xz) * 0.4) * vec3(0.94, 0.98, 1.05) + 0.06;
  c = mix(c, vec3(0.9, 0.27, 0.19) * (0.55 + 0.6 * max(c.r, c.g)), vFoe * 0.85);
  gl_FragColor = vec4(c * (0.95 + 0.15 * vEdge), vA * mix(0.42, 1.3, vEdge));
}
`;

// Their shadows on the ground: each laid flat along the light into one picture of the ground from above, which the
// ground (and the grass) reads. The darkest where they stand.
const SHADE_VERT = /* glsl */ `
${SKIN}
uniform vec3 uShadeRect;
uniform vec2 uLay;
varying float vK;
void main() {
  int row = rowOf();
  vec3 p, n;
  float full;
  pose(row, p, n, full);
  vec4 L = texelFetch(uBones, ivec2(${MORE + 1}, row), 0);
  float h = max(0.0, p.y) + L.w;
  vec2 g = modelMatrix[3].xz + p.xz - uLay * h;
  vK = (1.0 - 0.34 * smoothstep(4.0, 58.0, h)) * texelFetch(uBones, ivec2(${MORE}, row), 0).y * (1.0 - smoothstep(30.0, 230.0, L.w));
  gl_Position = vec4((g - uShadeRect.xy) / uShadeRect.z * 2.0 - 1.0, 0.0, 1.0);
}
`;
const SHADE_FRAG = /* glsl */ `
varying float vK;
void main() {
  gl_FragColor = vec4(vK, 0.0, 0.0, 1.0);
}
`;
const SHADE = 1024; // points across
const SHADE_SPAN = 1536; // … so much ground

let nil = 0;

export function createFigures(env, { max = 72 } = {}) {
  const data = new Float32Array(TEXELS * 4 * max);
  const tex = new THREE.DataTexture(data, TEXELS, max, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  const uBones = { value: tex };
  const uLine = { value: 0.00072 };
  const uHollow = { value: 1 };
  const body = env.mat({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uBones, uLine, uHollow }, side: THREE.FrontSide });
  // (beasts: the same, with what is painted on a hide)
  const hide = env.mat({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uBones, uLine, uHollow }, side: THREE.FrontSide, defines: { BEAST: 1 } });
  const ghostly = env.mat({
    vertexShader: GHOST_VERT, fragmentShader: GHOST_FRAG, uniforms: { uBones }, side: THREE.FrontSide,
    depthFunc: THREE.GreaterDepth, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp,
  });
  const lit = env.mat({
    vertexShader: VERT, fragmentShader: LIGHT, uniforms: { uBones, uLine }, side: THREE.FrontSide, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const group = new THREE.Group();
  group.matrixAutoUpdate = false;

  // their shadows' own picture
  const uShadeRect = { value: new THREE.Vector3(0, 0, SHADE_SPAN) };
  const uLay = { value: new THREE.Vector2(0, 0) };
  const flat = env.mat({ vertexShader: SHADE_VERT, fragmentShader: SHADE_FRAG, uniforms: { uBones, uShadeRect, uLay }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const shades = new THREE.Scene();
  shades.matrixWorldAutoUpdate = false;
  const over = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const black = new THREE.Color(0, 0, 0);
  const oldColour = new THREE.Color();
  let rt = null;

  // how each of them is dressed: shaped once, kept while there is room
  const shapes = new Map();
  let ids = 0;
  const named = new WeakMap();
  const nameOf = (look) => {
    if (!named.has(look)) named.set(look, ++ids);
    return named.get(look);
  };
  const dressed = (look, o) => shape(`${nameOf(look)}|${o.sit ? 's' : ''}|${o.arm || ''}${o.nock ? '!' : ''}${o.blade || ''}|${o.tool || ''}|${o.toolL || ''}|${o.drawn ? 'd' : ''}|${o.ride || ''}`, () => shapeBody(look, o), o.now);
  function shape(key, make, now) {
    let g = shapes.get(key);
    if (!g) {
      // (a crowd coming into view is shaped one or two at a time: no frame waits for all of them)
      if (made > 0 && !now && !all) return null;
      made++;
      const { clay, frame } = make();
      const geo = clay.done();
      // (the body alone, without its ink: for the shadow, and for what shows through a roof)
      const bare = new THREE.BufferGeometry();
      for (const [name, a] of Object.entries(geo.attributes)) bare.setAttribute(name, a);
      bare.setIndex(geo.index);
      bare.setDrawRange(0, geo.userData.solid);
      // (… and the ink alone, for the line about that)
      const line = new THREE.BufferGeometry();
      for (const [name, a] of Object.entries(geo.attributes)) line.setAttribute(name, a);
      line.setIndex(geo.index);
      line.setDrawRange(geo.userData.solid, Infinity);
      g = { geo, bare, line, frame, key };
      shapes.set(key, g);
      if (shapes.size > 140) {
        // (the one longest unused goes)
        for (const [k, v] of shapes) if (!v.used || v.used < frame_ - 600) {
          v.geo.dispose();
          v.bare.dispose();
          v.line.dispose();
          shapes.delete(k);
          break;
        }
      }
    }
    g.used = frame_;
    return g;
  }

  const people = new Map();
  const spare = [];
  let frame_ = 0;
  let n = 0;
  let made = 0;
  let all = false;

  function mesh(mat, order) {
    const m = new THREE.Mesh(undefined, mat);
    m.matrixAutoUpdate = false;
    // (what would be its place in the world carries which row is its own instead: set in add, left alone by the scene)
    m.updateMatrixWorld = () => {};
    m.frustumCulled = false;
    m.renderOrder = order;
    return m;
  }
  function meet(key, size) {
    let m = spare.pop();
    if (!m) {
      m = mesh(body, 2);
      m.layers.enable(IN_WATER);
      m.ghost = mesh(ghostly, 1.9);
      m.edge = mesh(ghostly, 1.91);
      m.shade = mesh(flat, 0);
      m.ghost.matrixWorld = m.edge.matrixWorld = m.shade.matrixWorld = m.matrixWorld;
    }
    group.add(m, m.ghost, m.edge);
    shades.add(m.shade);
    const st = { key, mesh: m, q: new Float32Array(size), old: new Float32Array(size), want: new Float32Array(size), mix: 1, over: 0.2, doing: null, head: null, x: 0, y: 0, v: 0, ph: 0, lag: [0, 0], lagV: [0, 0], seed: ((nil += 0.618) % 1) * 10, blink: 0, seen: frame_, born: all ? 1 : 0 };
    people.set(key, st);
    return st;
  }

  const wrap = (a) => {
    a = (a + Math.PI) % (Math.PI * 2);
    return (a < 0 ? a + Math.PI * 2 : a) - Math.PI;
  };
  /** Put a shape on one of them. */
  function wear(st, g, o, mat) {
    if (st.mesh.geometry !== g.geo) {
      st.mesh.geometry = g.geo;
      st.mesh.ghost.geometry = st.mesh.shade.geometry = g.bare;
      st.mesh.edge.geometry = g.line;
    }
    st.mesh.material = o.light ? lit : mat;
    st.mesh.renderOrder = o.light ? 19 : 2;
  }
  /** Where one of them has gone since the last frame, how fast, and which way they are turned. size: how large. stride: the ground a whole stride covers. */
  const M = { fresh: false, dx: 0, dy: 0, gone: 0, jump: false, step: 0 };
  function follow(st, x, y, o, size, stride) {
    const { dt = 0.016 } = o;
    st.born = Math.min(1, st.born + dt * 4);
    const fresh = st.seen < frame_ - 1 || st.head === null;
    const [dx, dy] = fresh ? [0, 0] : [x - st.x, y - st.y];
    const gone = Math.hypot(dx, dy);
    const jump = gone > 60;
    if (dt > 0) st.v += ((jump ? 0 : gone / dt) - st.v) * (1 - Math.exp(-dt * 12));
    st.x = x;
    st.y = y;
    st.seen = frame_;
    const want = o.heading ?? (gone > 0.05 && !jump ? Math.atan2(dx, dy) : st.head ?? 0);
    if (st.head === null) st.head = want;
    const step = wrap(want - st.head) * (1 - Math.exp(-dt * (o.turn || 11)));
    st.head = wrap(st.head + step);
    // the stride goes by the ground covered (backward, if they give ground with their face to you); the feet the way
    // they go, whichever way the breast is turned
    if (gone > 0.05 && !jump) st.way = Math.atan2(dx, dy);
    let rel = o.heading != null && st.way !== undefined ? wrap(st.way - st.head) : 0;
    let fro = 1;
    if (Math.abs(rel) > 1.9) {
      fro = -1;
      rel = wrap(rel - Math.PI);
    }
    st.rel = (st.rel || 0) + (rel - (st.rel || 0)) * (1 - Math.exp(-dt * 10));
    if (!jump) st.ph = (st.ph + (fro * gone) / size / stride(st.v / size) + 1) % 1;
    M.fresh = fresh;
    M.dx = dx;
    M.dy = dy;
    M.jump = jump;
    M.step = step;
    return M;
  }
  /** From what they were doing into what they do now: st.want into st.q. */
  function settle(st, named_, fresh, over_, dt) {
    const q = st.want;
    if (st.doing !== named_) {
      if (st.doing !== null && !fresh) {
        st.old.set(st.q);
        st.mix = 0;
        st.over = over_;
      } else st.mix = 1;
      st.doing = named_;
    }
    if (st.mix < 1) {
      st.mix = Math.min(1, st.mix + dt / st.over);
      const k = st.mix * st.mix * (3 - 2 * st.mix);
      for (let i = 0; i < q.length; i++) st.q[i] = st.old[i] + (q[i] - st.old[i]) * k;
    } else st.q.set(q);
  }
  /** What else the GPU is to know of one of them, and where they are. */
  function write(st, F, size, x, ground, y, o, m) {
    const { dt = 0.016 } = o;
    // what hangs loose: pulled back as they go, thrown outward as they turn, swinging to rest
    const [vx, vy] = dt > 0 && !m.jump ? [m.dx / dt, m.dy / dt] : [0, 0];
    const pull = Math.min(1, 7.5 / Math.max(1, Math.hypot(vx, vy) * 0.052));
    const side = dt > 0 ? Math.max(-3, Math.min(3, m.step / dt)) * 1.1 : 0;
    const to = [-vx * 0.052 * pull - Math.cos(st.head) * side, -vy * 0.052 * pull + Math.sin(st.head) * side];
    const h = Math.min(dt, 0.033);
    for (let i = 0; i < 2; i++) {
      st.lagV[i] += ((to[i] - st.lag[i]) * 120 - st.lagV[i] * 13) * h;
      st.lag[i] += st.lagV[i] * h;
    }
    const o4 = (n * TEXELS + MORE) * 4;
    const T = o.tint;
    data[o4] = size;
    data[o4 + 1] = (o.alpha ?? 1) * st.born;
    data[o4 + 2] = o.hurt || 0;
    data[o4 + 3] = st.seed;
    data[o4 + 4] = st.lag[0];
    data[o4 + 5] = st.lag[1];
    data[o4 + 6] = o.wind || 0;
    data[o4 + 7] = o.lift || 0;
    data[o4 + 8] = T ? T[0] / 255 : 0;
    data[o4 + 9] = T ? T[1] / 255 : 0;
    data[o4 + 10] = T ? T[2] / 255 : 0;
    data[o4 + 11] = T ? T[3] ?? 1 : 0;
    data[o4 + 12] = (o.ghost ?? 0) * (st.born < 1 ? st.born : 1);
    data[o4 + 13] = o.foe ? 1 : 0;
    const e = st.mesh.matrixWorld.elements;
    e.fill(0);
    e[0] = n + 1;
    e[5] = e[10] = e[15] = 1;
    e[12] = x;
    e[13] = ground + (o.lift || 0);
    e[14] = y;
    st.mesh.visible = true;
    st.mesh.shade.visible = !o.light;
    st.mesh.ghost.visible = st.mesh.edge.visible = !o.light && o.ghost > 0.01;
    st.row = n++;
    st.frame = F;
    st.size = size;
    return st;
  }

  return {
    group,
    mat: body,
    uLine,
    uHollow,
    shapes,
    /** at_once: everyone shaped in this frame, however long it takes (coming into the world). */
    begin(at_once = false) {
      frame_++;
      n = 0;
      made = 0;
      all = at_once;
    },
    /**
     * Someone this frame. o: { t, dt, pose, moving, heading (or null: by the way they go), sit, scale, alpha, hurt, tint, wind,
     * arm (the weapon in hand), nock, tool, toolL, drawn, ride, lift (how high above the ground), ghost (how clearly they show
     * through what hides them, 0…1), act(q, F, st): a last word on how they hold themselves, light: made of light (of the
     * colour of tint), not of flesh }.
     */
    add(key, x, ground, y, look, o = {}) {
      if (n >= max) return null;
      const st = people.get(key) || meet(key, POSE);
      const { t = 0, dt = 0.016 } = o;
      const D = DOES[o.pose];
      const seated = o.sit || !!D?.sit || !!look.fish;
      // what they carry about, if their hands are not busy
      const bears = D?.tool || o.arm || o.tool || seated || o.free ? null : look.cane ? 'cane' : look.lamp ? 'lamp' : look.fan ? 'fan' : look.whisk ? 'whisk' : null;
      const bare = look.bare && !o.arm && !D && !seated;
      const g = dressed(look, { sit: seated, arm: o.arm || (bare ? 'long_sword' : null), nock: o.nock, tool: o.tool || D?.tool || bears, toolL: o.toolL || D?.toolL, drawn: o.drawn, ride: o.ride, blade: o.blade, now: o.now });
      if (!g) return null;
      const F = g.frame;
      wear(st, g, o, body);
      const size = SIZE * F.scale * (o.scale || 1);
      const m = follow(st, x, y, o, size, strideOf);
      // the pose wanted
      const q = st.want;
      const moving = o.moving && st.v > 4;
      const doing = seated ? o.pose || 'sit' : moving ? 'go' : o.pose || 'stand';
      if (seated) sit(q, F, t, st.seed, { calm: o.calm });
      else {
        stand(q, F, look, t, st.seed);
        const stance = o.stance ?? look.stance ?? (F.fem ? 'front' : 'side');
        if (moving) {
          walk(q, F, st.ph, st.v / size, { stance: stance === 'side' || stance === 'pray' ? null : stance });
          if (Math.abs(st.rel) > 0.04) {
            const [c, s] = [Math.cos(st.rel), Math.sin(st.rel)];
            for (const f of [Q.FOOT_L, Q.FOOT_R]) {
              const [fx, fz] = [q[f], q[f + 2]];
              q[f] = fx * c + fz * s;
              q[f + 2] = fz * c - fx * s;
            }
            q[Q.OUT_L] += st.rel;
            q[Q.OUT_R] += st.rel;
            q[Q.HIP_YAW] += st.rel * 0.6;
            q[Q.CHEST_YAW] -= st.rel * 0.6;
          }
        }
        else ease(q, F, stance, t, st.seed);
      }
      if (bears) CARRIES[bears](q, F, t + st.seed, moving ? st.ph : 0);
      else if (bare) {
        q[Q.TOOL_R] = -0.12;
        q[Q.TOOL_R + 1] = -0.45;
        q[Q.TOOL_R + 2] = -0.88;
      }
      if (D?.pose) D.pose(q, F, t + st.seed);
      const named_ = o.act?.(q, F, st, t, moving) || doing;
      // the eyes follow whom they are turned to
      const look_ = o.gaze != null && !moving ? Math.max(-1, Math.min(1, wrap(o.gaze - st.head - q[Q.HIP_YAW] - q[Q.CHEST_YAW]))) : 0;
      st.gaze = (st.gaze || 0) + (look_ - (st.gaze || 0)) * (1 - Math.exp(-dt * 5));
      q[Q.HEAD_YAW] += st.gaze * 0.85;
      settle(st, named_, m.fresh, o.over ?? (doing === 'go' ? 0.16 : 0.24), dt);
      // a blink now and then
      const bl = (t * 0.27 + st.seed) % 1;
      if (bl < 0.035) st.q[Q.SHUT] = Math.max(st.q[Q.SHUT], Math.sin((bl / 0.035) * Math.PI));
      solve(st.q, F, st.head, size, data, n * TEXELS * 4);
      return write(st, F, size, x, ground, y, o, m);
    },
    /**
     * A beast this frame. S: what it is (gl/beasts.js SPECIES); o as for a person, and: gaze (whom its head is turned to),
     * slope (how the ground rises the way it faces), rest ('graze'), act(q, F, st, t, moving): what it does besides standing
     * and going, by name.
     */
    beast(key, x, ground, y, S, o = {}) {
      if (n >= max) return null;
      const g = shape(`beast|${nameOf(S)}`, () => shapeBeast(S), o.now);
      if (!g) return null;
      const st = people.get(key) || meet(key, BEAST_POSE);
      const { t = 0, dt = 0.016 } = o;
      const F = g.frame;
      const G = GAITS[F.plan];
      wear(st, g, o, hide);
      const size = F.scale * (o.scale || 1);
      const m = follow(st, x, y, o, size, (v) => G.stride(F, v));
      const q = st.want;
      q.fill(0);
      const moving = !!o.moving && st.v > 3;
      const v = st.v / size;
      const gait = moving ? G.gait(F, v) : null;
      if (moving) G.go(q, F, st.ph, v, gait, t, st);
      else (o.rest && G[o.rest] ? G[o.rest] : G.rest)(q, F, t + st.seed, st.seed);
      const named_ = o.act?.(q, F, st, t, moving) || gait || o.rest || 'rest';
      const look_ = o.gaze != null ? Math.max(-1.25, Math.min(1.25, wrap(o.gaze - st.head))) : 0;
      st.gaze = (st.gaze || 0) + (look_ - (st.gaze || 0)) * (1 - Math.exp(-dt * 6));
      if (Math.abs(st.gaze) > 0.01) G.gaze?.(q, F, st.gaze);
      settle(st, named_, m.fresh, o.over ?? (moving ? 0.18 : 0.2), dt);
      const lean = Math.max(-0.6, Math.min(0.6, o.slope || 0));
      st.lean = m.fresh ? lean : (st.lean || 0) + (lean - (st.lean || 0)) * (1 - Math.exp(-dt * 8));
      if (G.solve) {
        G.track?.(st, F, m.jump ? 0 : Math.hypot(m.dx, m.dy) / size, dt, m.fresh);
        G.solve(st.q, F, st, st.lean, size, data, n * TEXELS * 4);
      } else solveBeast(st.q, F, st.head, st.lean, size, data, n * TEXELS * 4);
      return write(st, F, size, x, ground, y, o, m);
    },
    /** A beast shaped before it is seen, if it has not been yet (it takes a moment: one at a time). Was there anything to do? */
    foresee(S) {
      const key = `beast|${nameOf(S)}`;
      if (shapes.has(key)) return false;
      shape(key, () => shapeBeast(S), true);
      return true;
    },
    /** Where something about a figure is in the world this frame: p, a point of a bone (as the body is shaped). */
    at(st, bone, p = (st.frame.rest || st.frame.bones)[bone]) {
      const o = (st.row * TEXELS + bone * 3) * 4;
      const e = st.mesh.matrixWorld.elements;
      return [0, 1, 2].map((k) => data[o + k * 4] * p[0] + data[o + k * 4 + 1] * p[1] + data[o + k * 4 + 2] * p[2] + data[o + k * 4 + 3] + e[12 + k]);
    },
    end() {
      for (const [k, st] of people) {
        if (st.seen === frame_) continue;
        st.mesh.visible = st.mesh.ghost.visible = st.mesh.edge.visible = st.mesh.shade.visible = false;
        if (st.seen < frame_ - 90) {
          group.remove(st.mesh, st.mesh.ghost, st.mesh.edge);
          shades.remove(st.mesh.shade);
          spare.push(st.mesh);
          people.delete(k);
        }
      }
      tex.needsUpdate = true;
    },
    /** Their shadows laid on the ground about (x, z). */
    shade(renderer, x, z) {
      const F = env.u.uFolkRect.value;
      const on = env.u.uShadowOn.value;
      F.w = 0;
      if (!n || on < 0.02) return;
      if (!rt) {
        rt = new THREE.WebGLRenderTarget(SHADE, SHADE, { depthBuffer: false, stencilBuffer: false, type: THREE.UnsignedByteType, format: THREE.RedFormat, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
        rt.texture.colorSpace = THREE.NoColorSpace;
        env.u.uFolk.value = rt.texture;
      }
      const g = SHADE_SPAN / SHADE;
      const x0 = Math.round((x - SHADE_SPAN / 2) / g) * g;
      const z0 = Math.round((z - SHADE_SPAN / 2) / g) * g;
      uShadeRect.value.set(x0, z0, SHADE_SPAN);
      const S = env.u.uSunDir.value;
      let [lx, lz] = [S.x / Math.max(S.y, 0.2), S.z / Math.max(S.y, 0.2)];
      const l = Math.hypot(lx, lz);
      if (l > 2.4) [lx, lz] = [(lx / l) * 2.4, (lz / l) * 2.4];
      uLay.value.set(lx, lz);
      const was = renderer.getRenderTarget();
      renderer.getClearColor(oldColour);
      const alpha = renderer.getClearAlpha();
      renderer.setClearColor(black, 1);
      renderer.setRenderTarget(rt);
      renderer.render(shades, over);
      renderer.setRenderTarget(was);
      renderer.setClearColor(oldColour, alpha);
      F.set(x0, z0, 1 / SHADE_SPAN, on);
    },
    /** Seen in the water, left and right change places: what faced the eye faces away. */
    mirrored(on) {
      body.side = hide.side = lit.side = on ? THREE.BackSide : THREE.FrontSide;
    },
    dispose() {
      for (const g of shapes.values()) {
        g.geo.dispose();
        g.bare.dispose();
        g.line.dispose();
      }
      shapes.clear();
      tex.dispose();
      body.dispose();
      hide.dispose();
      ghostly.dispose();
      lit.dispose();
      flat.dispose();
      rt?.dispose();
      env.u.uFolkRect.value.w = 0;
      env.u.uFolk.value = null;
    },
  };
}
void B;
