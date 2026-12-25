// (3.1) People as they stand in the world: round, turned whichever way they go, the light on them and their shadow on the
// ground. Each has a body shaped once for how they are dressed (gl/body.js), hung on bones moved each frame
// (gl/motions.js); all the bones of all of them go to the GPU in one small picture, a row for each.
//
// Painted, not modelled, to look at: two tones with a brushed edge between them, the pigment gathered darker toward the
// outline, and round the outline a line of ink — the same skin turned inside out and pushed a little outward.

import * as THREE from './three.js';
import { GLSL_COMMON, GLSL_LIGHT } from './env.js';
import { shapeBody, B, BONES } from './body.js';
import { POSE, Q, stand, ease, walk, sit, strideOf, solve, CARRIES, DOES } from './motions.js';

const TEXELS = 64; // three to a bone, and four more of what else is to be known of them
const MORE = BONES * 3;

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
void main() {
  int row = rowOf();
  vec3 p, n;
  float full;
  pose(row, p, n, full);
  vec3 foot = modelMatrix[3].xyz;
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
float position1(vec3 p) {
  return p.x * 0.5 + p.y * 0.3;
}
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
  bool cloth = kind < 0.5 || (kind > 5.5 && kind < 7.5);
  if (cloth) {
    col *= 0.93 + 0.13 * wash;
    float edge = pow(1.0 - nv, 2.2);
    col = mix(col, col * mix(vec3(0.62, 0.6, 0.72), col, 0.4), 0.55 * edge);
  }
  float ndl = dot(n, uSunDir);
  float sun = sunAt(vWorld + uSunDir * 3.0, n) * cloudShade(vWorld);
  // (the edge between the tones brushed downward, as folds fall)
  float brush = cloth ? (vnoise(vec2(vRest.x * 0.55 + vRest.z * 0.5, vRest.y * 0.1)) - 0.5) * 0.2 + (fine - 0.5) * 0.08 : 0.0;
  float lit = smoothstep(-0.02, 0.2, ndl + brush) * 0.84 + smoothstep(0.5, 0.86, ndl + brush * 0.6) * 0.2;
  vec3 amb = mix(uBounce, uAmbient, n.y * 0.5 + 0.5);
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
  c = mix(c, vTint.rgb * (0.55 + 0.45 * light), vTint.a);
  // (struck: red for a moment)
  c = mix(c, vec3(1.0, 0.36, 0.28) * (0.5 + 0.7 * light), vWho.z);
  gl_FragColor = vec4(haze(c, vWorld), 1.0);
}
`;

let nil = 0;

export function createFigures(env, { max = 56 } = {}) {
  const data = new Float32Array(TEXELS * 4 * max);
  const tex = new THREE.DataTexture(data, TEXELS, max, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  const uBones = { value: tex };
  const uLine = { value: 0.00072 };
  const body = env.mat({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uBones, uLine }, side: THREE.FrontSide });
  const group = new THREE.Group();
  group.matrixAutoUpdate = false;

  // how each of them is dressed: shaped once, kept while there is room
  const shapes = new Map();
  let ids = 0;
  const named = new WeakMap();
  const nameOf = (look) => {
    if (!named.has(look)) named.set(look, ++ids);
    return named.get(look);
  };
  function shape(look, o) {
    const key = `${nameOf(look)}|${o.sit ? 's' : ''}|${o.arm || ''}${o.nock ? '!' : ''}|${o.tool || ''}|${o.toolL || ''}|${o.drawn ? 'd' : ''}|${o.ride || ''}`;
    let g = shapes.get(key);
    if (!g) {
      const { clay, frame } = shapeBody(look, o);
      g = { geo: clay.done(), frame, key };
      shapes.set(key, g);
      if (shapes.size > 140) {
        // (the one longest unused goes)
        for (const [k, v] of shapes) if (!v.used || v.used < frame_ - 600) {
          v.geo.dispose();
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

  function meet(key) {
    const m = spare.pop() || new THREE.Mesh(undefined, body);
    m.matrixAutoUpdate = false;
    // (what would be its place in the world carries which row is its own instead: set in add, left alone by the scene)
    m.updateMatrixWorld = () => {};
    m.frustumCulled = false;
    m.renderOrder = 2;
    group.add(m);
    const st = { key, mesh: m, q: new Float32Array(POSE), old: new Float32Array(POSE), want: new Float32Array(POSE), mix: 1, over: 0.2, doing: null, head: null, x: 0, y: 0, v: 0, ph: 0, lag: [0, 0], lagV: [0, 0], seed: ((nil += 0.618) % 1) * 10, blink: 0, seen: frame_ };
    people.set(key, st);
    return st;
  }

  const wrap = (a) => {
    a = (a + Math.PI) % (Math.PI * 2);
    return (a < 0 ? a + Math.PI * 2 : a) - Math.PI;
  };

  return {
    group,
    mat: body,
    uLine,
    shapes,
    begin() {
      frame_++;
      n = 0;
    },
    /**
     * Someone this frame. o: { t, dt, pose, moving, heading (or null: by the way they go), sit, scale, alpha, hurt, tint, wind,
     * arm (the weapon in hand), nock, tool, toolL, drawn, ride, act(q, F, st): a last word on how they hold themselves }.
     */
    add(key, x, ground, y, look, o = {}) {
      if (n >= max) return null;
      const st = people.get(key) || meet(key);
      const { t = 0, dt = 0.016 } = o;
      const D = DOES[o.pose];
      const seated = o.sit || !!D?.sit;
      // what they carry about, if their hands are not busy
      const bears = D?.tool || o.arm || o.tool || seated || o.free ? null : look.cane ? 'cane' : look.lamp ? 'lamp' : look.fan ? 'fan' : look.whisk ? 'whisk' : null;
      const bare = look.bare && !o.arm && !D && !seated;
      const g = shape(look, { sit: seated, arm: o.arm || (bare ? 'long_sword' : null), nock: o.nock, tool: o.tool || D?.tool || bears, toolL: o.toolL || D?.toolL, drawn: o.drawn, ride: o.ride });
      const F = g.frame;
      if (st.mesh.geometry !== g.geo) st.mesh.geometry = g.geo;
      const size = F.scale * (o.scale || 1);
      // how fast they go, which way
      const fresh = st.seen < frame_ - 1 || st.head === null;
      const [dx, dy] = fresh ? [0, 0] : [x - st.x, y - st.y];
      const gone = Math.hypot(dx, dy);
      const jump = gone > 60;
      if (dt > 0) st.v += ((jump ? 0 : gone / dt) - st.v) * (1 - Math.exp(-dt * 12));
      st.x = x;
      st.y = y;
      st.seen = frame_;
      let want = o.heading ?? (gone > 0.05 && !jump ? Math.atan2(dx, dy) : st.head ?? 0);
      if (st.head === null) st.head = want;
      const turn = wrap(want - st.head);
      const step = turn * (1 - Math.exp(-dt * (o.turn || 11)));
      st.head = wrap(st.head + step);
      // the stride goes by the ground covered
      if (!jump) st.ph = (st.ph + gone / size / strideOf(st.v / size)) % 1;
      // the pose wanted
      const q = st.want;
      const moving = o.moving && st.v > 4;
      const doing = seated ? o.pose || 'sit' : moving ? 'go' : o.pose || 'stand';
      if (seated) sit(q, F, t, st.seed, { calm: o.calm });
      else {
        stand(q, F, look, t, st.seed);
        const stance = o.stance ?? look.stance ?? (F.fem ? 'front' : 'side');
        if (moving) walk(q, F, st.ph, st.v / size, { stance: stance === 'side' || stance === 'pray' ? null : stance });
        else ease(q, F, stance, t, st.seed);
      }
      if (bears) CARRIES[bears](q, F, t + st.seed, moving ? st.ph : 0);
      else if (bare) {
        q[Q.TOOL_R] = -0.12;
        q[Q.TOOL_R + 1] = -0.45;
        q[Q.TOOL_R + 2] = -0.88;
      }
      if (D?.pose) D.pose(q, F, t + st.seed);
      const named_ = o.act?.(q, F, st, t) || doing;
      // from what they were doing into this
      if (st.doing !== named_) {
        if (st.doing !== null && !fresh) {
          st.old.set(st.q);
          st.mix = 0;
          st.over = o.over ?? (doing === 'go' ? 0.16 : 0.24);
        } else st.mix = 1;
        st.doing = named_;
      }
      if (st.mix < 1) {
        st.mix = Math.min(1, st.mix + dt / st.over);
        const k = st.mix * st.mix * (3 - 2 * st.mix);
        for (let i = 0; i < POSE; i++) st.q[i] = st.old[i] + (q[i] - st.old[i]) * k;
      } else st.q.set(q);
      // a blink now and then
      const bl = (t * 0.27 + st.seed) % 1;
      if (bl < 0.035) st.q[Q.SHUT] = Math.max(st.q[Q.SHUT], Math.sin((bl / 0.035) * Math.PI));
      solve(st.q, F, st.head, size, data, n * TEXELS * 4);
      // what hangs loose: pulled back as they go, thrown outward as they turn, swinging to rest
      const [vx, vy] = dt > 0 && !jump ? [dx / dt, dy / dt] : [0, 0];
      const pull = Math.min(1, 7.5 / Math.max(1, Math.hypot(vx, vy) * 0.052));
      const side = dt > 0 ? Math.max(-3, Math.min(3, step / dt)) * 1.1 : 0;
      const to = [-vx * 0.052 * pull - Math.cos(st.head) * side, -vy * 0.052 * pull + Math.sin(st.head) * side];
      const h = Math.min(dt, 0.033);
      for (let i = 0; i < 2; i++) {
        st.lagV[i] += ((to[i] - st.lag[i]) * 120 - st.lagV[i] * 13) * h;
        st.lag[i] += st.lagV[i] * h;
      }
      const o4 = (n * TEXELS + MORE) * 4;
      const T = o.tint;
      data[o4] = size;
      data[o4 + 1] = o.alpha ?? 1;
      data[o4 + 2] = o.hurt || 0;
      data[o4 + 3] = st.seed;
      data[o4 + 4] = st.lag[0];
      data[o4 + 5] = st.lag[1];
      data[o4 + 6] = o.wind || 0;
      data[o4 + 7] = 0;
      data[o4 + 8] = T ? T[0] / 255 : 0;
      data[o4 + 9] = T ? T[1] / 255 : 0;
      data[o4 + 10] = T ? T[2] / 255 : 0;
      data[o4 + 11] = T ? T[3] ?? 1 : 0;
      const e = st.mesh.matrixWorld.elements;
      e.fill(0);
      e[0] = n + 1;
      e[5] = e[10] = e[15] = 1;
      e[12] = x;
      e[13] = ground + (o.lift || 0);
      e[14] = y;
      st.mesh.visible = true;
      st.row = n++;
      st.frame = F;
      return st;
    },
    end() {
      for (const [k, st] of people) {
        if (st.seen === frame_) continue;
        st.mesh.visible = false;
        if (st.seen < frame_ - 90) {
          group.remove(st.mesh);
          spare.push(st.mesh);
          people.delete(k);
        }
      }
      tex.needsUpdate = true;
    },
    dispose() {
      for (const g of shapes.values()) g.geo.dispose();
      shapes.clear();
      tex.dispose();
      body.dispose();
    },
  };
}
void B;
