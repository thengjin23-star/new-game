// (3.0.6) The title painting, alive. The picture was made beforehand (assets/title/), its cranes taken out of it; beside it lies a
// small map of what is near, what the wind moves and where the mist is. From these: the near cliff goes further than the far
// mountains when you look from another side, the pine and the robe stir, the mist drifts, the water falls; and the cranes, drawn
// here stroke by stroke, fly.

import { pictured } from './pictures.js';

export const TITLE = { pic: 'title/title-76a7.webp', map: 'title/title_map-8f81.png' };
/** Width to height of the painting. */
const SHAPE = 2048 / 1152;

const VERT = `#version 300 es
in vec2 a;
out vec2 v;
void main() { v = vec2(a.x, 1. - a.y); gl_Position = vec4(a * 2. - 1., 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v;
out vec4 o;
uniform sampler2D uPic;
uniform sampler2D uMap;
uniform vec4 uView;   // which part of the painting is seen: from where, how much
uniform vec2 uCam;    // from which side
uniform float uT;
uniform float uIn;    // the ink still coming up out of the paper, 0 … 1

// the map: above, what is near, what sways, where there is mist; below, the robe, the waterfall
vec3 upper(vec2 p) { return texture(uMap, vec2(p.x, clamp(p.y, .004, .996) * .5)).rgb; }
vec2 lower(vec2 p) { return texture(uMap, vec2(p.x, .5 + clamp(p.y, .004, .996) * .5)).rg; }
vec3 pic(vec2 p) { return texture(uPic, p).rgb; }

float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.3) * .28 + noise(p * 4.3 + 1.7) * .15 + noise(p * 8.7 + 3.1) * .07; }

void main() {
  vec2 p = uView.xy + v * uView.zw;
  // what is near is seen further over: looked for from where it would have come
  vec2 q = p;
  for (int i = 0; i < 3; i++) q = p + uCam * (upper(q).r - .3);
  vec3 m = upper(q);
  // the wind comes in gusts, over the picture from the left
  float gust = .55 + .45 * sin(uT * .31 - q.x * 3.) * sin(uT * .173 + 1.3);
  q += m.g * gust * vec2(sin(uT * 1.1 + q.x * 21. - q.y * 13.) * .0021 + sin(uT * 2.3 + q.x * 57. + q.y * 31.) * .0007, sin(uT * 1.4 + q.x * 33.) * .0011);
  vec2 l = lower(q);
  q += l.x * vec2(sin(uT * 2.7 - q.x * 210.) * .0009, sin(uT * 3.3 - q.x * 260. + q.y * 60.) * (.0016 + .0018 * gust));
  // mist: the painting itself drawn along, in two copies that take turns, so that neither is ever seen to jump
  vec2 way = vec2(-.017, .0012 * sin(q.x * 11.)) * m.b;
  float ph = fract(uT * .034);
  vec3 c = mix(pic(q + way * (ph - .5)), pic(q + way * (fract(ph + .5) - .5)), abs(ph * 2. - 1.));
  if (l.y > .02) {
    float f = fract(uT * .62);
    vec2 down = vec2(0., -.026) * l.y;
    vec3 w = mix(pic(q + down * (f - .5)), pic(q + down * (fract(f + .5) - .5)), abs(f * 2. - 1.));
    c = mix(c, w, smoothstep(.02, .5, l.y));
  }
  // …and thin clouds of our own, before the mountains and behind the cliff
  float open = (1. - smoothstep(.62, .95, m.r)) * smoothstep(.36, .62, q.y);
  float n = cloud(vec2(q.x * 5.2 + uT * .021, q.y * 13. - uT * .004)) * .62 + cloud(vec2(q.x * 9. + uT * .043, q.y * 22. + 5.)) * .38;
  c = mix(c, vec3(.957, .925, .855), open * smoothstep(.46, .72, n) * .62);
  // the sun breathes
  vec2 s = (q - vec2(.685, .172)) * vec2(${SHAPE.toFixed(4)}, 1.);
  c += vec3(.07, .022, -.008) * exp(-dot(s, s) * 42.) * (.5 + .5 * sin(uT * .5));
  // (at first there is only paper)
  float up = smoothstep(0., 1., uIn * 1.7 - cloud(p * vec2(5., 3.)) * .7);
  o = vec4(mix(vec3(.953, .917, .835), c, up), 1.);
}`;

function painter(canvas, img, map) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const make = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(prog, 0, 'a');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'program');
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['uPic', 'uMap', 'uView', 'uCam', 'uT', 'uIn'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  [img, map].forEach((from, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    // (the map is numbers, not colours: as it is written)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, i ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, from);
    if (!i) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  });
  gl.uniform1i(u.uPic, 0);
  gl.uniform1i(u.uMap, 1);
  return {
    get lost() {
      return gl.isContextLost();
    },
    draw(t, view, cam, up) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4f(u.uView, ...view);
      gl.uniform2f(u.uCam, ...cam);
      gl.uniform1f(u.uT, t);
      gl.uniform1f(u.uIn, up);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    end() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
    error: () => gl.getError(),
  };
}

/**
 * One crane, flying to the left, seen from the side: x, y the shoulder; k pixels to a unit (it is about 2.6 units from beak to
 * toe); beat −1 (wings down) … 1 (up).
 */
function crane(ctx, x, y, k, beat, fade) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.rotate(0.13);
  ctx.globalAlpha = fade;
  ctx.lineJoin = ctx.lineCap = 'round';
  const ink = 'rgba(44,42,44,0.92)';
  const white = 'rgb(251,248,240)';
  const fine = Math.max(0.035, 0.55 / k);
  /** A wing: from the shoulder up (or down) to the wrist and out to the tip; along its hinder edge the feathers end one by one, dark near the body. */
  const wing = (dx, much, shade) => {
    const a = 0.3 + beat * 0.85 * much;
    const b = a * 0.8 + (beat > 0 ? 0.16 : -0.16);
    const wx = dx - 0.02 + 0.2 * Math.cos(a);
    const wy = -0.06 - 0.6 * Math.sin(a);
    const tx = wx + 0.36 + 0.34 * Math.cos(b);
    const ty = wy - 0.98 * Math.sin(b);
    // (the front edge: a bend at the wrist; the hinder one as far behind it as the wing is broad there)
    const lead = (f) => {
      const g = 1 - f;
      const [sx, sy] = [dx - 0.16, -0.04];
      return [g * g * sx + 2 * f * g * (wx * 1.5 - (sx + tx) * 0.25) + f * f * tx, g * g * sy + 2 * f * g * (wy * 1.5 - (sy + ty) * 0.25) + f * f * ty];
    };
    const broad = (f) => 0.52 * Math.sqrt(1 - f * 0.94) * (1 - 0.25 * f);
    const hind = (f, k = 1) => {
      const [x0, y0] = lead(f);
      return [x0 + broad(f) * 0.94 * k, y0 + broad(f) * (0.34 - 0.2 * Math.sin(a)) * k];
    };
    ctx.beginPath();
    ctx.moveTo(...lead(0));
    for (let i = 1; i <= 10; i++) ctx.lineTo(...lead(i / 10));
    for (let i = 9; i >= 0; i--) {
      ctx.lineTo(...hind(i / 9.4 + 0.045, 1.07));
      ctx.lineTo(...hind(i / 9.4, 0.93));
    }
    ctx.closePath();
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.strokeStyle = 'rgba(62,58,58,0.7)';
    ctx.lineWidth = fine * 0.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(...hind(0, 0.98));
    for (let i = 1; i <= 6; i++) ctx.lineTo(...hind(i / 10, 1));
    for (let i = 5; i >= 0; i--) ctx.lineTo(...hind(i / 10, 0.62));
    ctx.closePath();
    ctx.fillStyle = 'rgba(52,50,54,0.72)';
    ctx.fill();
  };
  wing(0.02, 0.86, 'rgb(226,222,214)');
  // legs, neck, body
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(0.04, fine);
  ctx.beginPath();
  ctx.moveTo(0.5, 0.04);
  ctx.quadraticCurveTo(0.85, 0.08, 1.24, 0.05);
  ctx.moveTo(0.48, 0.07);
  ctx.quadraticCurveTo(0.8, 0.13, 1.18, 0.11);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-0.4, -0.02);
  ctx.bezierCurveTo(-0.62, -0.1, -0.8, -0.02, -1.0, -0.1);
  ctx.lineWidth = 0.085;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-0.46, -0.05);
  ctx.quadraticCurveTo(-0.1, -0.17, 0.3, -0.06);
  ctx.quadraticCurveTo(0.5, 0, 0.66, 0.05);
  ctx.quadraticCurveTo(0.2, 0.2, -0.2, 0.12);
  ctx.quadraticCurveTo(-0.4, 0.06, -0.46, -0.05);
  ctx.closePath();
  ctx.fillStyle = white;
  ctx.fill();
  ctx.lineWidth = fine;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-1.03, -0.11, 0.075, 0.055, 0.2, 0, 7);
  ctx.fillStyle = ink;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-1.08, -0.13);
  ctx.lineTo(-1.3, -0.075);
  ctx.lineTo(-1.08, -0.075);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-1.03, -0.15, 0.05, 0.028, 0.2, 0, 7);
  ctx.fillStyle = 'rgb(196,58,38)';
  ctx.fill();
  wing(-0.08, 1, white);
  ctx.restore();
}

/** Where each of the flock flies, from the one that leads (in the painting's own measure), how large, and when it beats. */
const FLOCK = [
  [0, 0, 1, 0],
  [0.052, 0.034, 0.94, 0.7],
  [0.036, -0.026, 0.72, 2.1],
  [0.1, 0.07, 1.04, 1.5],
  [0.077, -0.012, 0.66, 3.2],
  [0.148, 0.098, 0.92, 2.4],
];
/** They cross the sky in so many seconds, and then there is none for a while. */
const CROSS = 95;
const EMPTY = 14;

function flock(ctx, t, toX, toY, unit, w) {
  const f = (t % (CROSS + EMPTY)) / CROSS;
  if (f >= 1) return;
  const x = 0.57 - 0.33 * f;
  const y = 0.27 - 0.13 * f + 0.012 * Math.sin(t * 0.21);
  for (const [dx, dy, size, ph] of FLOCK) {
    const wave = t * 2.7 - ph;
    // a few beats, then they lie on the wind
    const work = 0.25 + 0.75 * Math.max(0, Math.sin(t * 0.33 - ph * 0.4)) ** 0.6;
    const beat = Math.sin(wave) * work + (1 - work) * 0.34;
    const px = toX(x + dx + 0.004 * Math.sin(t * 0.5 + ph));
    const py = toY(y + dy + 0.006 * Math.sin(t * 0.7 + ph * 2)) + unit * 0.05 * Math.cos(wave) * work;
    // (they come out of the light and go into it, and never through the words)
    const fade = Math.min(1, f * 9 - dx * 2, (1 - f) * 7) * Math.max(0, Math.min(1, (px / w - 0.33) * 16));
    if (fade > 0.01) crane(ctx, px, py, unit * size, beat, Math.min(1, fade) * 0.95);
  }
}

/**
 * box: an element behind the title's words. onReady(): the painting is there. Resolves nothing and throws nothing: if it cannot be
 * had, `failed` is called once and the box stays empty.
 */
export function createTitle(box, { easy = false, still = false, onReady = () => {}, failed = () => {} } = {}) {
  const make = () => {
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    return c;
  };
  let base = make();
  const sky = make();
  let art = null;
  let img = null;
  let map = null;
  let raf = 0;
  let going = false;
  let from = 0;
  let last = 0;
  let view = [0, 0, 1, 1];
  const cam = { x: 0, y: 0, tx: 0, ty: 0 };

  function begin() {
    base = make();
    box.replaceChildren(base, sky);
    try {
      art = painter(base, img, map);
    } catch (e) {
      console.warn('title', e);
      art = null;
    }
    fit();
  }

  function fit() {
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, easy ? 1.25 : 2);
    base.width = Math.round(w * dpr);
    base.height = Math.round(h * dpr);
    sky.width = base.width;
    sky.height = base.height;
    // the painting covers it all; what has to go goes on the left, where there is nothing, and above and below alike
    const a = w / h;
    const room = 0.965;
    const vw = room * Math.min(1, a / SHAPE);
    const vh = room * Math.min(1, SHAPE / a);
    view = [(1 - vw) * (vw < room ? 0.84 : 0.5), (1 - vh) * 0.5, vw, vh];
    if (!going || still) paint(1e3);
  }

  function paint(at) {
    if (!img || !base.width) return;
    const t = (at - from) / 1000;
    const up = still ? 1 : Math.min(1, t / 1.8);
    // (nobody holds the picture quite still)
    const look = [cam.x * 0.011 + Math.sin(t * 0.13) * 0.0035, cam.y * 0.007 + Math.sin(t * 0.17 + 2) * 0.0018];
    if (art) art.draw(t + 40, view, look, up);
    else {
      const c = base.getContext('2d');
      const [iw, ih] = [img.naturalWidth, img.naturalHeight];
      c.drawImage(img, view[0] * iw, view[1] * ih, view[2] * iw, view[3] * ih, 0, 0, base.width, base.height);
    }
    const g = sky.getContext('2d');
    g.clearRect(0, 0, sky.width, sky.height);
    const toX = (x) => ((x - view[0] + look[0] * 0.2) / view[2]) * sky.width;
    const toY = (y) => ((y - view[1] + look[1] * 0.2) / view[3]) * sky.height;
    flock(g, still ? 40 : t + 6, toX, toY, (sky.width / view[2]) * 0.0135, sky.width);
  }

  function frame(at) {
    raf = 0;
    if (!going || !base.isConnected) return;
    raf = requestAnimationFrame(frame);
    if (at - last < (easy ? 1000 / 20 : 1000 / 40) - 3) return;
    const dt = Math.min(0.1, (at - last) / 1000);
    last = at;
    cam.x += (cam.tx - cam.x) * (1 - Math.exp(-dt * 2.2));
    cam.y += (cam.ty - cam.y) * (1 - Math.exp(-dt * 2.2));
    if (art?.lost) begin();
    paint(at);
  }

  const onMove = (e) => {
    const r = box.getBoundingClientRect();
    cam.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    cam.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
  };

  return {
    async start() {
      going = true;
      [img, map] = await Promise.all([pictured(TITLE.pic), pictured(TITLE.map)]);
      if (!going) return;
      if (!img) return failed();
      if (map) begin();
      else {
        box.replaceChildren(base, sky);
        fit();
      }
      onReady();
      from = last = performance.now();
      window.addEventListener('pointermove', onMove, { passive: true });
      if (still) paint(from + 1e4);
      else raf ||= requestAnimationFrame(frame);
    },
    stop() {
      going = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      window.removeEventListener('pointermove', onMove);
      art?.end();
      art = null;
    },
    resize: fit,
    /** (for tests) */
    get moves() {
      return !!art;
    },
    error: () => art?.error() ?? 0,
  };
}
