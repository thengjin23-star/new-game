// (3.0.6) A painted half figure, moved. The picture was made beforehand (assets/faces/); where its eyes, brows and mouth are is
// known (gallery.js), and that is enough to let it breathe, turn its head, blink, look about and speak: the sheet is a net of
// small squares drawn out of place a little (the head as the ball it is, so that what is near goes further than what is far),
// and in each point of it is asked which point of the painting belongs there now.
//
// All lengths are the card's units, as in bust.js: the paper is 330 by 372.

const W = 330;
const H = 372;
/** How high the painted sheet is in its file, and the map of the hair under it (those who can go grey have one). */
export const SHEET = 892;
export const MAP = 112;
const SHEET_W = 792;
/** The lines of old age: so many points to a unit; where they begin beside the map of the hair, how wide and how high; the row at which they are cut in two. */
export const LINES = { scale: 1.85, x: 204, w: 207, h: 222, cut: 111 };
const NX = 44;
const NY = 50;
/** At most this many loose things (a ribbon, long hair) stir by themselves. */
export const LOOSE = 5;

const VERT = `#version 300 es
in vec2 a;
uniform vec4 uHead;   // the head's middle; from ear to ear; from hair to chin
uniform vec3 uChin;   // the chin; how far under it the neck still follows
uniform vec3 uFacing; // sine and cosine of the way the face is painted; how much of the head's own turn a thing far to the side takes
uniform vec2 uNose;
uniform vec3 uTurn;   // yaw, nod, tilt
uniform float uBreath;
uniform vec4 uLoose[${LOOSE}];
uniform vec2 uStir[${LOOSE}];
uniform float uT;
uniform float uLag;
out vec2 v;
void main() {
  vec2 p = a * vec2(${W}., ${H}.);
  v = p;
  vec2 at = p;
  // what hangs loose stirs, its end more than its root
  for (int i = 0; i < ${LOOSE}; i++) {
    vec4 e = uLoose[i];
    if (e.z <= 0.) continue;
    vec2 q = (p - e.xy) / e.zw;
    float r = dot(q, q);
    if (r >= 1.) continue;
    float w = (1. - r) * (1. - r) * smoothstep(-1., .7, q.y);
    float s = sin(uT * 1.25 + uStir[i].y - q.y * 1.5) + .45 * sin(uT * 2.3 + uStir[i].y * 2.1 - q.y * 2.4);
    at += w * vec2(uStir[i].x * s - uLag * uStir[i].x * 7., uStir[i].x * .18 * s);
  }
  // the head: a ball, with a nose on it
  vec2 d = p - uHead.xy;
  vec2 rad = vec2(uHead.z * .6, uHead.w * .72);
  float q = dot(d / rad, d / rad);
  float z = sqrt(max(0., 1. - q)) * uHead.z * .56;
  vec2 dn = (p - uNose) / (uHead.z * .13);
  z += uHead.z * .13 * exp(-dot(dn, dn));
  float w = 1. - smoothstep(-.12 * uHead.w, uChin.z, p.y - uChin.y);
  w *= 1. - uFacing.z * smoothstep(1.5, 2.5, abs(d.x) / rad.x);
  vec2 piv = vec2(uHead.x - uHead.z * .06, uChin.y + uHead.w * .04);
  vec2 r = p - piv;
  float ahead = r.x * uFacing.x + z * uFacing.y;
  vec2 go = vec2(0.);
  go.x += uTurn.x * z - r.x * uTurn.x * uTurn.x * .5;
  go += uTurn.y * vec2(-r.y * uFacing.x * .8, ahead);
  go += uTurn.z * vec2(-r.y, r.x);
  at += go * w;
  // breath: the shoulders come up, and the head with them
  float up = clamp((${H}. - p.y) / (${H}. - uChin.y), 0., 1.);
  at.y -= uBreath * 1.5 * pow(up, .8);
  at.x += uBreath * .006 * (p.x - 160.) * smoothstep(uChin.y, uChin.y + 60., p.y);
  vec2 c = at / vec2(${W}., ${H}.) * 2. - 1.;
  gl_Position = vec4(c.x, -c.y, 0., 1.);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v;
out vec4 o;
uniform sampler2D uPic;
uniform vec4 uEye[2];    // the middle, and along
uniform vec2 uEyeS[2];   // half its width; from the lid to the brow
uniform vec3 uUp[2];     // the lids, as arches between the corners
uniform vec3 uLo[2];
uniform vec3 uLids;      // how far open: both; and each one's own share
uniform vec2 uGaze;
uniform vec4 uMouth;     // the middle, and along
uniform vec4 uMouthS;    // half its width; down to the chin; up to the nose; how far open now
uniform float uMu[7];
uniform float uMl[7];
uniform vec4 uPull[8];   // brows and corners of the mouth: where, and how far they are drawn
uniform float uReach[8];
uniform vec3 uTone;
uniform vec4 uRim;       // light from one side: its colour, how much
uniform vec2 uRimAt;
uniform vec2 uGrey;      // hair gone grey: how much; whether there is a map of the hair under the picture
uniform vec2 uFace;      // where on the picture the lines of old age belong, which are kept beside that map
uniform vec3 uFit;       // how much of the file's height is the picture; where in it the map of the hair begins, and how high it is
uniform float uShade;    // the shadow behind
uniform float uInk;      // made of ink, not of paint
uniform vec4 uDye;       // what the clothes are dyed with; from how far down
uniform vec4 uTan;       // what the sun has done to the skin; as far down as this

vec2 uvOf(vec2 p) { return vec2(p.x / ${W}., p.y / ${H}. * uFit.x); }

float line(float a, float b, float c, float d, float t) {
  return b + .5 * t * (c - a + t * (2. * a - 5. * b + 4. * c - d + t * (3. * (b - c) + d - a)));
}
int at7(float X, out float t) {
  float k = (clamp(X, -1., 1.) + 1.) * 3.;
  int i = int(min(floor(k), 5.));
  t = k - float(i);
  return i;
}
#define ALONG(arr, off, X, res) { float t_; int i_ = at7(X, t_); res = line(arr[off + max(i_ - 1, 0)], arr[off + i_], arr[off + i_ + 1], arr[off + min(i_ + 2, 6)], t_); }

float arch(vec3 k, float X) { return max(0., 1. - X * X) * (k.x + X * (k.y + X * k.z)); }

/** Where the edge of a lid runs through a point of the screen: what is on its other side, and how much of that shows. */
vec2 past = vec2(0.);
float over = 0.;
vec2 eye(vec2 p, int e) {
  vec2 ax = uEye[e].zw;
  vec2 n = vec2(-ax.y, ax.x);
  vec2 d = p - uEye[e].xy;
  float hw = uEyeS[e].x;
  float X = dot(d, ax) / hw;
  if (abs(X) > 1.) return p;
  float Y = dot(d, n);
  float u = arch(uUp[e], X);
  float l = arch(uLo[e], X);
  float E = max(l - u, 0.);
  float shut = 1. - uLids.x * (e == 0 ? uLids.y : uLids.z);
  float bell = 1. - X * X;
  // (shut, the lid comes down on the lower one, not only to it)
  float D = shut * E + max(0., shut) * shut * (.05 * hw + .35) * bell;
  float U = u + D;
  float Hh = uEyeS[e].y;
  float t = clamp((Y - (u - Hh)) / max(U - (u - Hh), .01), 0., 1.);
  float lid = Y - D * t * t * (3. - 2. * t);
  float X2 = X;
  float Y2 = Y;
  if (Y2 < l) {
    if (D < 0.) Y2 = u + clamp((Y - U) / max(l - U, .01), 0., 1.) * E;
    float in_ = clamp((Y2 - u) / max(E, .01), 0., 1.);
    X2 -= uGaze.x * .24 * bell * smoothstep(0., .25, in_) * smoothstep(1., .8, in_);
    Y2 -= uGaze.y * E * .2 * bell * 4. * in_ * (1. - in_);
  }
  float w = fwidth(Y) * .75 + .12;
  float k = smoothstep(-w, w, Y - U); // 0: the lid; 1: the eye under it
  if (k >= 1.) return uEye[e].xy + ax * X2 * hw + n * Y2;
  vec2 q = uEye[e].xy + ax * X * hw + n * lid;
  if (k > 0. && abs(D) > .05) {
    past = uEye[e].xy + ax * X2 * hw + n * max(Y2, u + .01);
    over = k;
  }
  return q;
}

/** The mouth: x, how much of what is seen here is the dark inside it; y, how far down in it. */
vec2 inside = vec2(0.);
vec2 mouth(vec2 p) {
  float m = uMouthS.w;
  if (m < .004) return p;
  vec2 ax = uMouth.zw;
  vec2 n = vec2(-ax.y, ax.x);
  vec2 d = p - uMouth.xy;
  float hw = uMouthS.x;
  float X = dot(d, ax) / hw;
  if (abs(X) > 2.6) return p;
  float Y = dot(d, n);
  float u, l;
  ALONG(uMu, 0, X, u)
  ALONG(uMl, 0, X, l)
  l = max(l, u);
  float G = m * hw * .62;
  float g = G * pow(max(0., 1. - X * X), .62);
  float a = g * .2;
  float b = g * .8;
  float top = u - a;
  float bot = l + b;
  if (Y > bot) {
    float chin = uMouthS.y;
    float J = G * .8 * (1. - smoothstep(.5, 2.4, abs(X)));
    float under = Y - bot;
    float go = mix(b, J, smoothstep(0., chin * .55, under)) * (1. - smoothstep(chin * .7, chin * 1.9, under));
    Y -= go;
  } else if (Y < top) {
    Y += a * (1. - smoothstep(0., uMouthS.z, top - Y));
  } else {
    float y1 = u + (Y - top);
    float past = Y - top - (l - u);
    float k = smoothstep(-.2, .55, past) * smoothstep(-.1, .5, bot - Y) * smoothstep(.15, .7, g);
    inside = vec2(k, (Y - top) / max(bot - top, .01));
    Y = min(y1, l);
  }
  return uMouth.xy + ax * X * hw + n * Y;
}

void main() {
  vec2 p = v;
  // brows and the corners of the mouth: drawn a little, and the skin near them
  vec2 pull = vec2(0.);
  for (int i = 0; i < 8; i++) {
    vec2 d = (p - uPull[i].xy) / uReach[i];
    pull += uPull[i].zw * exp(-dot(d, d));
  }
  p -= pull;
  p = mouth(p);
  p = eye(eye(p, 0), 1);
  // (how fine a copy of the picture to look at: from the sheet itself, not from where the lid has jumped to)
  vec2 g = fwidth(v) * vec2(textureSize(uPic, 0)) * vec2(1., uFit.x) / vec2(${W}., ${H}.);
  float lod = max(0., log2(max(g.x, g.y)) - .6);
  vec4 c = textureLod(uPic, uvOf(p), lod);
  if (over > 0.) c = mix(c, textureLod(uPic, uvOf(past), lod), over);
  if (inside.x > 0.) {
    vec3 dark = mix(vec3(.2, .075, .07), vec3(.44, .17, .16), smoothstep(.45, 1., inside.y));
    c.rgb = mix(c.rgb, dark * c.a, inside.x);
  }
  if (uGrey.y > 0. && uGrey.x > 0.) {
    // (the map says about where; what of it is hair, its colour says: dark, hardly coloured, and not the blue of a ribbon)
    float hair = textureLod(uPic, vec2(p.x / ${W}. * .25, uFit.y + uFit.z * clamp(p.y / ${H}., .006, .994)), 0.).r;
    vec3 q = c.rgb / max(c.a, .01);
    float lum = dot(q, vec3(.3, .55, .15));
    hair *= 1. - smoothstep(.45, .72, lum);
    hair *= 1. - smoothstep(.17, .3, max(q.r, max(q.g, q.b)) - min(q.r, min(q.g, q.b)));
    hair *= 1. - smoothstep(.05, .1, q.b - q.r);
    c.rgb = mix(c.rgb, min(vec3(.86, .86, .85) * (.54 + 1.1 * lum), vec3(1.)) * c.a, hair * uGrey.x);
    // the lines of the face: how much darker each point of it grows (its upper and its lower half beside each other)
    vec2 f = (p - uFace) * ${LINES.scale};
    if (f.x > .5 && f.y > .5 && f.x < ${LINES.w - 0.5} && f.y < ${LINES.h - 0.5}) {
      float low = step(${LINES.cut}., f.y);
      vec2 q = vec2(${LINES.x}. + f.x + low * ${LINES.w}., ${SHEET + 4}. + f.y - low * ${LINES.cut - 1}.) / vec2(${SHEET_W}., ${SHEET + 4 + MAP}.);
      float r = min(1., textureLod(uPic, q, min(lod, 1.5)).r / .902);
      c.rgb *= 1. - (1. - r) * uGrey.x * vec3(.92, 1., 1.06);
    }
  }
  if (uInk > 0.) {
    float lum = dot(c.rgb, vec3(.3, .55, .15)) / max(c.a, .01);
    c.rgb = mix(c.rgb, mix(vec3(.03, .03, .045), vec3(.4, .41, .46), pow(lum, 1.7)) * c.a, uInk);
  }
  // (cloth, not skin: from the collar down, and hardly where it is the colour of skin)
  if (uDye.a > 0.) c.rgb *= mix(vec3(1.), uDye.rgb, smoothstep(uDye.a, uDye.a + 26., v.y) * (1. - .7 * smoothstep(.12, .3, (c.r - c.b) / max(c.a, .01)) * smoothstep(.5, .7, c.r / max(c.a, .01))));
  // (a face that has been out in the sun: pale and warm, not the gold on the head, nor the white of an eye)
  if (uTan.a > 0.) {
    vec3 k = c.rgb / max(c.a, .01);
    float warm = k.r - k.b;
    c.rgb *= mix(vec3(1.), uTan.rgb, smoothstep(.4, .68, k.r) * smoothstep(.015, .06, warm) * (1. - smoothstep(.32, .44, warm)) * (1. - smoothstep(uTan.a, uTan.a + 26., v.y)));
  }
  c.rgb *= uTone;
  if (uRim.a > 0.) {
    float open = 1. - textureLod(uPic, uvOf(p + uRimAt), 1.5).a;
    c.rgb += uRim.rgb * uRim.a * open * c.a;
  }
  if (uShade > 0.) {
    float s = textureLod(uPic, uvOf(v + vec2(7., -3.)), 4.5).a * .6 + textureLod(uPic, uvOf(v + vec2(4., -1.)), 3.).a * .4;
    c.a += (1. - c.a) * s * uShade;
  }
  vec2 e = min(v, vec2(${W}., 1e4) - v);
  o = c * smoothstep(0., 3., min(e.x, v.y));
}`;

/** The gentle bend from one number to another of what a figure is painted with; what is missing keeps still. */
const NONE = Object.freeze({ open: 1, smile: 0, mouth: 0, purse: 0, lift: 0, knit: 0, cock: 0, look: [0, 0] });

/** null, when there is no drawing this way here. */
export function createStage(canvas) {
  let gl = null;
  try {
    gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  } catch {
    /* none */
  }
  if (!gl) return null;
  let lost = false;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
  });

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
  const at = {};
  const u = (name) => (at[name] ??= gl.getUniformLocation(prog, name));

  const grid = new Float32Array((NX + 1) * (NY + 1) * 2);
  const index = new Uint16Array(NX * NY * 6);
  for (let y = 0, i = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) [grid[i++], grid[i++]] = [x / NX, y / NY];
  for (let y = 0, i = 0; y < NY; y++) {
    for (let x = 0; x < NX; x++) {
      const k = y * (NX + 1) + x;
      for (const j of [k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1]) index[i++] = j;
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, grid, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1i(u('uPic'), 0);
  gl.clearColor(0, 0, 0, 0);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND); // (one sheet, nothing under it)

  const tex = gl.createTexture();
  let P = null;

  return {
    get lost() {
      return lost || gl.isContextLost();
    },
    /** img: the picture (premultiplied when it is taken up); facts: gallery.js. Throws where the page may not read the picture. */
    show(img, facts) {
      P = facts;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const [hx, hy, hw, hh] = P.head;
      gl.uniform4f(u('uHead'), hx, hy, hw, hh);
      gl.uniform3f(u('uChin'), P.chin[0], P.chin[1], hh * (P.neck ?? 0.55));
      gl.uniform3f(u('uFacing'), Math.sin(P.yaw), Math.cos(P.yaw), P.side ?? 1);
      gl.uniform2f(u('uNose'), P.nose[0], P.nose[1]);
      gl.uniform4fv(u('uEye'), P.eyes.flatMap((e) => e.slice(0, 4)));
      gl.uniform2fv(u('uEyeS'), P.eyes.flatMap((e) => e.slice(4, 6)));
      gl.uniform3fv(u('uUp'), P.eyes.flatMap((e) => e.slice(6, 9)));
      gl.uniform3fv(u('uLo'), P.eyes.flatMap((e) => e.slice(9, 12)));
      gl.uniform4fv(u('uMouth'), P.mouth.slice(0, 4));
      gl.uniform1fv(u('uMu'), P.mouth.slice(7, 14));
      gl.uniform1fv(u('uMl'), P.mouth.slice(14, 21));
      const loose = new Float32Array(LOOSE * 4);
      const stir = new Float32Array(LOOSE * 2);
      (P.loose || []).slice(0, LOOSE).forEach(([x, y, rx, ry, amp, ph = 0], i) => {
        loose.set([x, y, rx, ry], i * 4);
        stir.set([amp, ph], i * 2);
      });
      gl.uniform4fv(u('uLoose'), loose);
      gl.uniform2fv(u('uStir'), stir);
      // (the map of the hair lies under the picture: SHEET rows of paint, four of nothing, MAP of the map)
      const all = SHEET + 4 + MAP;
      gl.uniform2f(u('uFace'), ...(P.old || [1e4, 1e4]));
      gl.uniform3f(u('uFit'), P.hair ? SHEET / all : 1, P.hair ? (SHEET + 4) / all : 1, P.hair ? MAP / all : 0);
    },
    /**
     * p: { t, breath, turn: { yaw, nod, tilt }, mood }, as from acting.js; how: { tone: [r, g, b], rim: [r, g, b, a], from: [x, y],
     * grey: 0 … 1, shade, lag, dye (the clothes) and tan (the skin): [r, g, b], low: how far under the chin the one ends and the other begins }.
     */
    draw(p, how = {}) {
      if (!P) return;
      const { t = 0, breath = 0, turn = {}, mood = {} } = p;
      const m = { ...NONE, ...mood };
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u('uT'), t);
      gl.uniform1f(u('uBreath'), breath);
      gl.uniform1f(u('uLag'), how.lag || 0);
      gl.uniform3f(u('uTurn'), turn.yaw || 0, turn.nod || 0, turn.tilt || 0);
      const [oneL, oneR] = P.lids || [1, 1];
      gl.uniform3f(u('uLids'), Math.max(0, Math.min(1.18, P.shut ? 1 : m.open)), oneL, oneR);
      gl.uniform2f(u('uGaze'), P.shut ? 0 : m.look[0], P.shut ? 0 : m.look[1]);
      gl.uniform4f(u('uMouthS'), P.mouth[4], P.mouth[5], -P.mouth[6], Math.max(0, m.mouth) * (P.speaks ?? 1));
      // the brows: [inner, middle, outer] of each; the corners of the mouth
      const [A, B] = P.brows;
      const s = P.head[2] / 77; // (bigger faces, bigger looks)
      const { lift, knit, cock, smile, purse } = m;
      const pulls = [
        [A[0], A[1], 1.1 * knit, -2.4 * lift + 1.9 * knit, 7],
        [A[2], A[3], 0.3 * knit, -1.5 * lift + 0.7 * knit - 1.9 * cock, 8],
        [A[4], A[5], 0, -0.4 * lift - 1.2 * cock, 7],
        [B[0], B[1], -0.9 * knit, -2.4 * lift + 1.9 * knit, 6],
        [B[2], B[3], 0, -1.4 * lift + 0.7 * knit, 6.5],
        [B[4], B[5], 0, -0.4 * lift, 5.5],
        [P.corners[0], P.corners[1], -1.1 * smile + 0.8 * purse, -1.9 * smile + 0.9 * purse, 7.5],
        [P.corners[2], P.corners[3], 0.8 * smile - 0.6 * purse, -1.7 * smile + 0.8 * purse, 6.5],
      ];
      gl.uniform4fv(u('uPull'), pulls.flatMap(([x, y, dx, dy]) => [x, y, dx * s, dy * s]));
      gl.uniform1fv(u('uReach'), pulls.map((q) => q[4] * s));
      gl.uniform3fv(u('uTone'), how.tone || [1, 1, 1]);
      gl.uniform4fv(u('uRim'), how.rim || [0, 0, 0, 0]);
      gl.uniform2fv(u('uRimAt'), how.from || [-2.5, -1.5]);
      gl.uniform2f(u('uGrey'), P.hair ? how.grey || 0 : 0, P.hair ? 1 : 0);
      gl.uniform1f(u('uShade'), how.shade ?? 0.26);
      gl.uniform1f(u('uInk'), how.ink || 0);
      const collar = P.chin[1] + (how.low ?? 4);
      gl.uniform4f(u('uDye'), ...(how.dye || [1, 1, 1]), how.dye ? collar : 0);
      gl.uniform4f(u('uTan'), ...(how.tan || [1, 1, 1]), how.tan ? collar : 0);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
    },
    /** What the last drawing went wrong with, if it did (asked in tests). */
    error: () => gl.getError(),
    clear() {
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
  };
}
