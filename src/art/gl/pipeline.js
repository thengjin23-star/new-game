// What happens to the picture between the world and the glass: the scene is
// drawn into a deep picture of its own (light can be brighter than white in
// it), then what shines is let bleed a little (泛光), what is well in front
// of you or far beyond is let go soft (移軸景深: the look of a small model
// lit on a table), the hour's colours are graded, and the paper's grain and
// darker corners laid over. A blow can ring outward through it (震波).
// Off altogether in the lighter picture (省電).

import * as THREE from './three.js';

const FS_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** Half the size: four soft taps. */
const DOWN = /* glsl */ `
uniform sampler2D uTex;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec4 o = uTexel.xyxy * vec4(-0.75, -0.75, 0.75, 0.75);
  vec3 c = texture2D(uTex, vUv + o.xy).rgb + texture2D(uTex, vUv + o.zy).rgb + texture2D(uTex, vUv + o.xw).rgb + texture2D(uTex, vUv + o.zw).rgb;
  gl_FragColor = vec4(min(c * 0.25, vec3(12.0)), 1.0);
}
`;

/** What shines: only what is brighter than paper in full sun. */
const BRIGHT = /* glsl */ `
uniform sampler2D uTex;
uniform vec2 uTexel;
uniform float uThreshold;
varying vec2 vUv;
vec3 only(vec3 c) {
  float l = max(c.r, max(c.g, c.b));
  float k = max(0.0, l - uThreshold) / max(l, 1e-3);
  // (one hot spark among many cool points must not flicker)
  return c * k / (1.0 + 0.25 * l);
}
void main() {
  vec4 o = uTexel.xyxy * vec4(-1.0, -1.0, 1.0, 1.0);
  vec3 c = only(texture2D(uTex, vUv + o.xy).rgb) + only(texture2D(uTex, vUv + o.zy).rgb) + only(texture2D(uTex, vUv + o.xw).rgb) + only(texture2D(uTex, vUv + o.zw).rgb);
  gl_FragColor = vec4(c * 0.25, 1.0);
}
`;

/** Back up, each size laid softly over the next. */
const UP = /* glsl */ `
uniform sampler2D uTex;
uniform sampler2D uOver;
uniform vec2 uTexel;
uniform float uMix;
varying vec2 vUv;
void main() {
  vec4 o = uTexel.xyxy * vec4(-1.0, -1.0, 1.0, 1.0);
  vec3 c = texture2D(uTex, vUv).rgb * 4.0;
  c += (texture2D(uTex, vUv + vec2(o.x, 0.0)).rgb + texture2D(uTex, vUv + vec2(o.z, 0.0)).rgb + texture2D(uTex, vUv + vec2(0.0, o.y)).rgb + texture2D(uTex, vUv + vec2(0.0, o.w)).rgb) * 2.0;
  c += texture2D(uTex, vUv + o.xy).rgb + texture2D(uTex, vUv + o.zy).rgb + texture2D(uTex, vUv + o.xw).rgb + texture2D(uTex, vUv + o.zw).rgb;
  gl_FragColor = vec4(texture2D(uOver, vUv).rgb + c / 16.0 * uMix, 1.0);
}
`;

const FINAL = /* glsl */ `
uniform sampler2D uTex;
uniform highp sampler2D uDepth;
uniform sampler2D uHalf;
uniform sampler2D uQuarter;
uniform sampler2D uBloom;
uniform sampler2D uGrain;
uniform vec2 uTexel;
uniform vec2 uOut;
uniform vec2 uNearFar;
uniform vec3 uFocus;      // how far off you are; how much before it starts to soften in front, and behind
uniform float uSoft;      // how much of the softening (a fight: less)
uniform float uGlow;
uniform float uBlinding;  // a flash over everything (0..1)
uniform vec3 uShadowTint;
uniform vec3 uLightTint;
uniform vec4 uGrade;      // contrast, saturation, lift, vignette
uniform vec4 uWaves[4];   // a blow ringing outward: where (uv), how far out, how strong
uniform float uSharp;
varying vec2 vUv;

float farOff(vec2 uv) {
  float z = texture2D(uDepth, uv).r * 2.0 - 1.0;
  return 2.0 * uNearFar.x * uNearFar.y / (uNearFar.y + uNearFar.x - z * (uNearFar.y - uNearFar.x));
}

void main() {
  vec2 uv = vUv;
  float ring = 0.0;
  float aspect = uOut.x / uOut.y;
  for (int i = 0; i < 4; i++) {
    vec4 w = uWaves[i];
    if (w.w <= 0.0) continue;
    // (lying on the ground: a ring seen from above and behind is wider than it is tall)
    vec2 d = (vUv - w.xy) * vec2(aspect, 1.45);
    float r = length(d);
    float band = exp(-pow((r - w.z) / (0.018 + w.z * 0.09), 2.0));
    vec2 dir = d / max(r, 1e-4);
    uv -= dir * vec2(1.0 / aspect, 0.7) * band * w.w * 0.017 * smoothstep(0.0, 0.05, w.z);
    ring += band * w.w;
  }
  vec3 c = texture2D(uTex, uv).rgb;
#ifdef SHARP
  // the lines a little crisper (never a halo: held between its neighbours)
  vec3 n1 = texture2D(uTex, uv + vec2(uTexel.x, 0.0)).rgb;
  vec3 n2 = texture2D(uTex, uv - vec2(uTexel.x, 0.0)).rgb;
  vec3 n3 = texture2D(uTex, uv + vec2(0.0, uTexel.y)).rgb;
  vec3 n4 = texture2D(uTex, uv - vec2(0.0, uTexel.y)).rgb;
  vec3 lo = min(c, min(min(n1, n2), min(n3, n4)));
  vec3 hi = max(c, max(max(n1, n2), max(n3, n4)));
  c = clamp(c + (c - (n1 + n2 + n3 + n4) * 0.25) * uSharp, lo, hi);
#endif
  float d = farOff(uv);
  float near = smoothstep(uFocus.y, uFocus.y * 2.4, uFocus.x - d);
  float far = smoothstep(uFocus.z, uFocus.z * 3.2, d - uFocus.x);
  float blur = max(near * 0.9, far) * uSoft;
  if (blur > 0.01) {
    vec3 h = texture2D(uHalf, uv).rgb;
    vec3 q = texture2D(uQuarter, uv).rgb;
    c = mix(c, h, smoothstep(0.0, 0.4, blur));
    c = mix(c, q, smoothstep(0.35, 1.0, blur) * 0.85);
  }
  c += texture2D(uBloom, uv).rgb * uGlow;
  c += ring * 0.07;
  // the hour's colours: what is dark leans one way, what is light another
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, uGrade.y);
  c *= mix(uShadowTint, uLightTint, smoothstep(0.08, 0.78, l));
  // ((3.0.5) deeper below the middle, but never cut off: a straight line made everything in the dark one black)
  c = max(c, vec3(0.0));
  c = mix(0.5 * pow(c * 2.0, vec3(uGrade.x)), (c - 0.5) * uGrade.x + 0.5, step(0.5, c)) + uGrade.z;
  // brighter than paper rolls off softly, never clips
  vec3 over = max(c - 0.78, vec3(0.0));
  c = min(c, vec3(0.78)) + 0.22 * (1.0 - exp(-over / 0.22));
  c = mix(c, vec3(1.0, 0.99, 0.96), uBlinding);
  // the darker corners, the grain of the paper
  vec2 e = (vUv - 0.5) * vec2(min(1.0, aspect * 0.75), min(1.0, 1.3 / aspect) );
  float corner = smoothstep(0.32, 0.86, length(e) * 1.42);
  c *= 1.0 - uGrade.w * corner * vec3(0.82, 0.92, 1.0);
  c *= 0.965 + 0.07 * texture2D(uGrain, gl_FragCoord.xy / 256.0).r;
  gl_FragColor = vec4(c, 1.0);
}
`;

/** The grain: a paper's fibres and flecks, once, small, laid side by side. */
function paperGrain() {
  const N = 256;
  const d = new Uint8Array(N * N);
  let r = 1234567;
  const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const f = new Float32Array(N * N).fill(0.5);
  for (let k = 0; k < f.length; k++) f[k] += (rnd() - 0.5) * 0.36;
  // fibres: short, faint, lying every way
  for (let n = 0; n < 900; n++) {
    let x = rnd() * N;
    let y = rnd() * N;
    const a = rnd() * Math.PI * 2;
    const len = 4 + rnd() * 14;
    const v = (rnd() - 0.45) * 0.3;
    const bend = (rnd() - 0.5) * 0.2;
    for (let k = 0; k < len; k++) {
      const i = (Math.floor(y) & (N - 1)) * N + (Math.floor(x) & (N - 1));
      f[i] += v;
      x += Math.cos(a + bend * k);
      y += Math.sin(a + bend * k);
    }
  }
  for (let k = 0; k < f.length; k++) d[k] = Math.max(0, Math.min(255, f[k] * 255));
  const tex = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Can this device draw into a picture deeper than the glass? */
export function canPipe(renderer) {
  const gl = renderer.getContext();
  return !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
}

export function createPipeline(renderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const pass = (frag, uniforms, defines = {}) => {
    const mat = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, defines, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const mesh = new THREE.Mesh(tri, mat);
    mesh.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(mesh);
    return { mat, u: uniforms, scene };
  };
  const v2 = () => ({ value: new THREE.Vector2() });
  const down = pass(DOWN, { uTex: { value: null }, uTexel: v2() });
  const bright = pass(BRIGHT, { uTex: { value: null }, uTexel: v2(), uThreshold: { value: 1.02 } });
  const up = pass(UP, { uTex: { value: null }, uOver: { value: null }, uTexel: v2(), uMix: { value: 1 } });
  const grain = paperGrain();
  const F = {
    uTex: { value: null }, uDepth: { value: null }, uHalf: { value: null }, uQuarter: { value: null }, uBloom: { value: null }, uGrain: { value: grain },
    uTexel: v2(), uOut: v2(), uNearFar: v2(),
    uFocus: { value: new THREE.Vector3(1000, 200, 400) }, uSoft: { value: 1 }, uGlow: { value: 1 }, uBlinding: { value: 0 },
    uShadowTint: { value: new THREE.Vector3(1, 1, 1) }, uLightTint: { value: new THREE.Vector3(1, 1, 1) },
    uGrade: { value: new THREE.Vector4(1, 1, 0, 0.2) },
    uWaves: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uSharp: { value: 0.35 },
  };
  const final = pass(FINAL, F, { SHARP: 1 });

  let full = null; // the scene, deep
  let soft = []; // 1/2, 1/4 of it
  let glow = []; // what shines: 1/8 … 1/64
  let rise = [];
  let W = 0;
  let H = 0;

  const target = (w, h, opts = {}) => {
    const t = new THREE.WebGLRenderTarget(Math.max(2, w), Math.max(2, h), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false, ...opts });
    t.texture.colorSpace = THREE.NoColorSpace;
    return t;
  };

  function free() {
    for (const t of [full, ...soft, ...glow, ...rise]) t?.dispose();
    full?.depthTexture?.dispose();
    full = null;
    soft = [];
    glow = [];
    rise = [];
  }

  function draw(p, to) {
    renderer.setRenderTarget(to);
    renderer.render(p.scene, cam);
  }

  return {
    /** The deep picture w × h points (samples: each point looked at that many times over: smoother edges). */
    resize(w, h, samples = 0) {
      w = Math.max(16, Math.round(w));
      h = Math.max(16, Math.round(h));
      if (full && w === W && h === H && full.samples === samples) return;
      free();
      W = w;
      H = h;
      // (with a stencil: what shows of people behind a roof is laid on once: gl/figure.js)
      const depth = new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type, undefined, undefined, undefined, THREE.NearestFilter, THREE.NearestFilter, undefined, THREE.DepthStencilFormat);
      full = target(w, h, { depthBuffer: true, stencilBuffer: true, samples });
      full.depthTexture = depth;
      soft = [target(w >> 1, h >> 1), target(w >> 2, h >> 2)];
      for (let k = 3; k <= 6; k++) glow.push(target(w >> k, h >> k));
      for (let k = 3; k <= 5; k++) rise.push(target(w >> k, h >> k));
    },
    get target() {
      return full;
    },
    get size() {
      return [W, H];
    },
    /** What the picture is given (see FINAL): set by the view each frame. */
    look: F,
    /** From the deep picture to the glass (outW × outH points). */
    finish(camera, outW, outH) {
      const t = (p, tex, w, h) => {
        p.u.uTex.value = tex;
        p.u.uTexel.value.set(1 / w, 1 / h);
      };
      t(down, full.texture, W, H);
      draw(down, soft[0]);
      t(down, soft[0].texture, soft[0].width, soft[0].height);
      draw(down, soft[1]);
      t(bright, soft[1].texture, soft[1].width, soft[1].height);
      draw(bright, glow[0]);
      for (let k = 1; k < glow.length; k++) {
        t(down, glow[k - 1].texture, glow[k - 1].width, glow[k - 1].height);
        draw(down, glow[k]);
      }
      let from = glow[glow.length - 1];
      for (let k = rise.length - 1; k >= 0; k--) {
        t(up, from.texture, from.width, from.height);
        up.u.uOver.value = glow[k].texture;
        up.u.uMix.value = 0.92;
        draw(up, rise[k]);
        from = rise[k];
      }
      F.uTex.value = full.texture;
      F.uDepth.value = full.depthTexture;
      F.uHalf.value = soft[0].texture;
      F.uQuarter.value = soft[1].texture;
      F.uBloom.value = rise[0].texture;
      F.uTexel.value.set(1 / W, 1 / H);
      F.uOut.value.set(outW, outH);
      F.uNearFar.value.set(camera.near, camera.far);
      draw(final, null);
    },
    dispose() {
      free();
      tri.dispose();
      grain.dispose();
      for (const p of [down, bright, up, final]) p.mat.dispose();
    },
  };
}
