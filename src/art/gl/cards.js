// Pictures that stand up in the world, like painted cards set on a model:
// people, beasts and odd things are drawn with the same brushes as the 2D
// map onto a canvas atlas, and each frame's cards are laid out at their
// feet. Cards face the camera's way and are drawn a little taller to make
// up for the camera looking down on them.

import * as THREE from './three.js';
import { GLSL_COMMON, GLSL_LIGHT, GLSL_LIGHT_VERT } from './env.js';

const VERT = /* glsl */ `
${GLSL_COMMON}
attribute vec3 aPos;
attribute vec4 aSize;
attribute vec4 aRect;
attribute float aAlpha;
attribute float aMark;
uniform float uStretch;
varying vec2 vUv;
varying float vAlpha;
varying float vMark;
varying vec3 vWorld;
varying float vSeen;
varying vec3 vFoot;
varying vec2 vUnit;
void main() {
  vec2 c = position.xy;
  vec3 p = aPos;
  p.x += (c.x - aSize.z) * aSize.x;
  p.y += (c.y - aSize.w) * aSize.y * uStretch;
  // (3.1) seen from above, what stands up leans outward toward its top the further it is to the side: right for a house,
  // wrong for a painted card. It is drawn standing straight on the screen
  float d0 = -(viewMatrix * vec4(aPos, 1.0)).z;
  float d1 = -(viewMatrix * vec4(aPos.x, p.y, aPos.z, 1.0)).z;
  p.x += (aPos.x - cameraPosition.x) * (d1 / d0 - 1.0) * 0.9;
  vFoot = aPos;
  // how much of the atlas one step of the world is, on this card
  vUnit = vec2((aRect.z - aRect.x) / aSize.x, (aRect.w - aRect.y) / aSize.y);
  vUv = vec2(mix(aRect.x, aRect.z, c.x), mix(aRect.y, aRect.w, c.y));
  vAlpha = aAlpha;
  vMark = aMark;
  vWorld = p;
  vSeen = seenAt(aPos.xz);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const FRAG = /* glsl */ `
${GLSL_LIGHT}
uniform sampler2D uAtlas;
uniform float uGhost;
uniform float uRim;
uniform float uClipY;
uniform vec2 uTexel;
varying vec2 vUv;
varying float vAlpha;
varying float vMark;
varying vec3 vWorld;
varying float vSeen;
varying vec3 vFoot;
varying vec2 vUnit;
float inkAt(vec2 d) {
  return texture2D(uAtlas, vUv + d * vUnit).a;
}
#ifdef FX
/**
 * (3.1) A painted card lit as if what is on it were round: which way it faces at each point is read off its own
 * outline, near and a little wider; the side toward the light bright, the far side deep, a fine bright line along the
 * edge the light comes over; it goes into the shadow of a wall or a tree from the feet up as you would.
 */
vec3 lightCard(vec3 col) {
  vec2 g = vec2(inkAt(vec2(1.6, 0.0)) - inkAt(vec2(-1.6, 0.0)), inkAt(vec2(0.0, 1.6)) - inkAt(vec2(0.0, -1.6)));
  g += vec2(inkAt(vec2(4.2, 0.0)) - inkAt(vec2(-4.2, 0.0)), inkAt(vec2(0.0, 4.2)) - inkAt(vec2(0.0, -4.2)));
  vec3 n = normalize(vec3(-g.x * 0.85, 0.22 - g.y * 0.6, 0.95));
  float up = max(0.0, vWorld.y - vFoot.y);
  vec3 at = vec3(vFoot.x, vWorld.y, vFoot.z) + uSunDir * 9.0;
  float sun = sunOnce(at) * cloudShade(vFoot);
  float lit = smoothstep(-0.25, 0.85, dot(n, uSunDir));
  vec2 to = normalize(vec2(uSunDir.x, abs(uSunDir.y) * 0.8) + 1e-4);
  float rim = (1.0 - inkAt(to * 1.5)) * (1.0 - smoothstep(0.3, 0.9, inkAt(to * 3.4)) * 0.5);
  vec3 amb = mix(uBounce, uAmbient, n.y * 0.5 + 0.5) * (0.86 + 0.14 * smoothstep(0.0, 9.0, up));
  // lamplight from whichever side it falls
  vec3 left = lampAt(vFoot.xz + vec2(-13.0, 5.0));
  vec3 right = lampAt(vFoot.xz + vec2(13.0, 5.0));
  vec3 lamp = mix(left, right, clamp(0.5 + n.x * 0.75, 0.0, 1.0)) * (1.0 - 0.75 * smoothstep(14.0, 95.0, up));
  vec3 light = amb + uSunColor * sun * (lit + rim * 0.75) + lamp * (0.95 + rim * 0.5);
  return col * light + uSunColor * rim * sun * 0.13;
}
#endif
void main() {
  if (vWorld.y < uClipY) discard;
  // (the atlas keeps its colours already multiplied by how solid they are: no dark fringe where a figure ends)
  vec4 c = texture2D(uAtlas, vUv);
  c.rgb /= max(c.a, 0.004);
  if (uGhost > 0.5) {
    // seen through whatever stands in front: a faint ink silhouette
    if (c.a < 0.35) discard;
    gl_FragColor = vec4(mix(c.rgb, vec3(0.16, 0.15, 0.14), 0.55), 0.42 * vAlpha);
    return;
  }
  // (0.24) the edge eased over about a pixel of the screen, not cut (no staircase round a figure); a card
  // fading out (vAlpha) fades, not breaks up
  // (eased inward only: nothing shows that a hard cut-off hid — a faint shadow painted under a tree stays unseen)
  float w = clamp(fwidth(c.a), 0.03, 0.12);
  float body = smoothstep(0.42, 0.42 + 1.5 * w, c.a);
  float edge = body * vAlpha;
  // (0.24) on snow, an ink rim just outside each figure, so a white wolf is not lost on white ground
  // ((3.1) and round whatever is after you, a pale one: a grey wolf in a dark wood)
  float rim = 0.0;
  float line = max(uRim, vMark);
  if (line > 0.0) {
    vec2 o = uTexel * mix(1.6, 2.2, vMark);
    float nb = max(max(texture2D(uAtlas, vUv + vec2(o.x, 0.0)).a, texture2D(uAtlas, vUv - vec2(o.x, 0.0)).a), max(texture2D(uAtlas, vUv + vec2(0.0, o.y)).a, texture2D(uAtlas, vUv - vec2(0.0, o.y)).a));
    rim = smoothstep(0.35, 0.7, nb) * (1.0 - body) * vAlpha * line;
  }
  float cover = edge + rim * (1.0 - edge);
  if (cover < 0.03 || vSeen < 0.3) discard;
#ifdef FX
  vec3 col = lightCard(c.rgb);
#else
  vec3 col = c.rgb * (uAmbient + uSunColor * 0.9);
#endif
  col *= 1.0 + 0.32 * vMark;
  vec3 pale = max((uAmbient + uSunColor * 0.5) * vec3(1.0, 0.95, 0.84), vec3(0.42, 0.42, 0.44));
  col = (col * edge + mix(vec3(0.17, 0.16, 0.16), pale, vMark) * rim * (1.0 - edge)) / cover;
  gl_FragColor = vec4(haze(col, vWorld), cover);
}
`;

// (3.1) the shadow a card throws: the same picture laid down on the ground away from the light, drawn out as the light is
// low, soft toward its head. It only takes from the ground what the sun gave it: what is in the shade already gets none
const CAST_VERT = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHT_VERT}
attribute vec3 aPos;
attribute vec4 aSize;
attribute vec4 aRect;
attribute float aAlpha;
varying vec2 vUv;
varying float vDark;
varying vec3 vLeft;
varying vec2 vUnit;
varying float vSoft;
varying vec3 vAt;
void main() {
  vec2 c = position.xy;
  float flat_ = max(uSunDir.y, 0.24);
  vec2 away = -uSunDir.xz / flat_;
  vec2 across = normalize(vec2(uSunDir.z, -uSunDir.x) + vec2(1e-5, 0.0));
  float up = (c.y - aSize.w) * aSize.y * 1.1;
  float lift = max(0.0, aPos.y - groundAt(aPos.xz));
  vec2 g = aPos.xz + across * (c.x - aSize.z) * aSize.x + away * (up + lift);
  vec3 p = vec3(g.x, groundAt(g) + 0.9, g.y);
  vUv = vec2(mix(aRect.x, aRect.z, c.x), mix(aRect.y, aRect.w, c.y));
  vUnit = vec2((aRect.z - aRect.x) / aSize.x, (aRect.w - aRect.y) / aSize.y);
  vSoft = 0.35 + max(0.0, up + lift) * 0.03;
  vec3 foot = vec3(aPos.x, aPos.y + 10.0, aPos.z);
  vDark = aAlpha * uShadowOn * sunOnce(foot + uSunDir * 8.0) * cloudShade(aPos) * (1.0 - smoothstep(60.0, 260.0, lift)) * step(0.3, seenAt(aPos.xz));
  vec3 full = uAmbient + uSunColor * smoothstep(-0.12, 0.72, uSunDir.y);
  vLeft = uAmbient / full;
  vAt = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;
const CAST_FRAG = /* glsl */ `
${GLSL_LIGHT}
uniform sampler2D uAtlas;
varying vec2 vUv;
varying float vDark;
varying vec3 vLeft;
varying vec2 vUnit;
varying float vSoft;
varying vec3 vAt;
void main() {
  if (vDark < 0.02) discard;
  vec2 r = vUnit * vSoft * 1.6;
  float a = texture2D(uAtlas, vUv).a * 0.28 + (texture2D(uAtlas, vUv + r * vec2(1.0, 0.4)).a + texture2D(uAtlas, vUv + r * vec2(-1.0, -0.4)).a + texture2D(uAtlas, vUv + r * vec2(-0.4, 1.0)).a + texture2D(uAtlas, vUv + r * vec2(0.4, -1.0)).a) * 0.18;
  a *= vDark;
  if (a < 0.02) discard;
  gl_FragColor = vec4(mix(vec3(1.0), vLeft, a), 1.0);
}
`;

/**
 * A layer of cards drawn from one atlas: `per` × `rows` slots, each `unit`
 * world units a side, painted at `res` pixels a unit ((3.1) and that can be
 * changed: finer in the rich picture, coarser in the light one).
 */
export function createCards(env, renderer, { per = 12, rows = 11, unit = 64, res = 2, max = 64 } = {}) {
  // the atlas starts empty; each slot is painted on a small canvas of its
  // own and copied straight into the texture, so a moving figure costs one
  // small upload, not the whole atlas
  let slot = 0;
  let size = 0;
  let height = 0;
  const slotCanvas = document.createElement('canvas');
  const ctx = slotCanvas.getContext('2d');
  let tex = null;
  const uAtlas = { value: null };
  const uTexel = { value: new THREE.Vector2(1, 1) };
  function measure(r) {
    res = r;
    slot = Math.round(unit * res);
    size = per * slot;
    height = rows * slot;
    slotCanvas.width = slotCanvas.height = slot;
    uTexel.value.set(1 / size, 1 / height);
    tex?.dispose();
    tex = new THREE.DataTexture(null, size, height, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.colorSpace = THREE.NoColorSpace;
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    uAtlas.value = tex;
  }
  measure(res);

  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const aPos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  const aSize = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  const aRect = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  const aAlpha = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
  const aMark = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
  for (const a of [aPos, aSize, aRect, aAlpha, aMark]) a.setUsage(THREE.DynamicDrawUsage);
  quad.setAttribute('aPos', aPos);
  quad.setAttribute('aSize', aSize);
  quad.setAttribute('aRect', aRect);
  quad.setAttribute('aAlpha', aAlpha);
  quad.setAttribute('aMark', aMark);
  quad.instanceCount = 0;

  const material = env.mat({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: { uAtlas, uGhost: { value: 0 }, uTexel },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: true,
  });
  const mesh = new THREE.Mesh(quad, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;

  // the same cards again, drawn through anything in front of them
  const ghostMat = env.mat({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: { uAtlas, uGhost: { value: 1 }, uTexel },
    side: THREE.DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  // what they cast: the same cards, on strips that follow the lie of the ground
  const castGeo = new THREE.InstancedBufferGeometry();
  {
    const N = 6;
    const pos = [];
    const idx = [];
    for (let k = 0; k <= N; k++) pos.push(0, k / N, 0, 1, k / N, 0);
    for (let k = 0; k < N; k++) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 2, k * 2 + 1, k * 2 + 3);
    castGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    castGeo.setIndex(idx);
  }
  for (const [name, a] of [['aPos', aPos], ['aSize', aSize], ['aRect', aRect], ['aAlpha', aAlpha]]) castGeo.setAttribute(name, a);
  castGeo.instanceCount = 0;
  const castMat = env.mat({
    vertexShader: CAST_VERT,
    fragmentShader: CAST_FRAG,
    uniforms: { uAtlas },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -8,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const cast = new THREE.Mesh(castGeo, castMat);
  cast.frustumCulled = false;
  cast.renderOrder = 0.3;
  cast.visible = false;

  // (its own copy of the see-through few: the main draw goes far to near, whoever they are)
  const ghostGeo = new THREE.InstancedBufferGeometry();
  ghostGeo.index = quad.index;
  ghostGeo.setAttribute('position', quad.getAttribute('position'));
  const gPos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  const gSize = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  const gRect = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  const gAlpha = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
  for (const a of [gPos, gSize, gRect, gAlpha]) a.setUsage(THREE.DynamicDrawUsage);
  ghostGeo.setAttribute('aPos', gPos);
  ghostGeo.setAttribute('aSize', gSize);
  ghostGeo.setAttribute('aRect', gRect);
  ghostGeo.setAttribute('aAlpha', gAlpha);
  ghostGeo.instanceCount = 0;
  const ghost = new THREE.Mesh(ghostGeo, ghostMat);
  ghost.frustumCulled = false;
  ghost.renderOrder = 50;

  const slots = new Map(); // key → { n, used, drawn }
  const free = Array.from({ length: per * rows }, (_, n) => n);
  let frame = 0;
  let items = [];

  /** The atlas itself, empty, on the GPU (its blank page is not kept). */
  function open() {
    tex.image.data = new Uint8Array(size * height * 4);
    tex.needsUpdate = true;
    renderer.initTexture(tex);
    tex.image.data = null;
    return renderer.properties.get(tex).__webglTexture;
  }

  /** Copy the slot canvas into slot n of the texture. */
  function upload(n) {
    const gl = renderer.getContext();
    const glTex = renderer.properties.get(tex).__webglTexture || open();
    if (!glTex) return false;
    const sx = (n % per) * slot;
    const sy = Math.floor(n / per) * slot;
    renderer.state.activeTexture(gl.TEXTURE0);
    renderer.state.bindTexture(gl.TEXTURE_2D, glTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, sx, height - sy - slot, gl.RGBA, gl.UNSIGNED_BYTE, slotCanvas);
    return true;
  }

  function slotFor(key) {
    let sl = slots.get(key);
    if (sl) return sl;
    if (!free.length) {
      // reuse the slot unused the longest
      let oldest = null;
      for (const [k, v] of slots) if (v.used < frame && (!oldest || v.used < oldest[1].used)) oldest = [k, v];
      if (!oldest) return null;
      slots.delete(oldest[0]);
      free.push(oldest[1].n);
    }
    sl = { n: free.pop(), used: frame, drawn: false };
    slots.set(key, sl);
    return sl;
  }

  return {
    mesh,
    ghost,
    /** What they cast on the ground (精細 only: shown by the view). */
    cast,
    unit,
    /** How finely they are painted: pixels a unit. All of them are painted again. */
    setRes(r) {
      if (r === res) return;
      measure(r);
      for (const sl of slots.values()) sl.drawn = false;
    },
    begin() {
      frame++;
      items = [];
    },
    /**
     * A card this frame. draw(ctx) paints it with its foot at (0, 0) in
     * world units (the slot is `unit` wide; the foot sits at its bottom
     * middle, `footPad` units up). animated: repaint every frame. scale:
     * shown that much larger than its slot ((2.1) for one too big for it,
     * drawn that much smaller into it: as large as it is, nothing cut off). mark: 0…1, a pale line about it ((3.1)
     * whatever is after you).
     */
    add(key, x, ground, y, draw, { animated = false, fps = 30, alpha = 1, ghost: seeThrough = false, w = unit, h = unit, footPad = 6, scale = 1, mark = 0 } = {}) {
      const sl = slotFor(key);
      if (!sl) return;
      sl.used = frame;
      // a figure standing still needs repainting less often than one walking
      const now = performance.now();
      if (!sl.drawn || (animated && now - (sl.at || 0) >= 1000 / fps)) {
        sl.at = now;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, slot, slot);
        ctx.save();
        ctx.setTransform(res, 0, 0, res, slot / 2, slot - footPad * res);
        draw(ctx);
        ctx.restore();
        sl.drawn = upload(sl.n);
      }
      items.push({ sl, x, ground, y, alpha, seeThrough, w, h, footPad, scale, mark });
    },
    /** After the GPU lost its memory: paint every card again from scratch. */
    reset() {
      for (const sl of slots.values()) sl.drawn = false;
    },
    /** Lay out this frame's cards (call once all are added). */
    end() {
      const n = Math.min(max, items.length);
      // far ones first (the camera looks north): a soft edge falls on what stands behind it
      // (more than the layer holds: the see-through ones — you, those beside you — are kept)
      if (items.length > max) {
        items.sort((a, b) => b.seeThrough - a.seeThrough);
        items.length = max;
      }
      items.sort((a, b) => a.y - b.y);
      let ghosts = 0;
      for (let k = 0; k < n; k++) {
        const it = items[k];
        const sx = (it.sl.n % per) * slot;
        const sy = Math.floor(it.sl.n / per) * slot;
        const r0 = sx / size;
        const r1 = 1 - (sy + slot) / height;
        const r2 = (sx + slot) / size;
        const r3 = 1 - sy / height;
        aPos.setXYZ(k, it.x, it.ground, it.y);
        // the whole slot is the card; its foot is footPad up from the bottom middle
        aSize.setXYZW(k, unit * it.scale, unit * it.scale, 0.5, it.footPad / unit);
        aRect.setXYZW(k, r0, r1, r2, r3);
        aAlpha.setX(k, it.alpha);
        aMark.setX(k, it.mark);
        if (it.seeThrough) {
          gPos.setXYZ(ghosts, it.x, it.ground, it.y);
          gSize.setXYZW(ghosts, unit * it.scale, unit * it.scale, 0.5, it.footPad / unit);
          gRect.setXYZW(ghosts, r0, r1, r2, r3);
          gAlpha.setX(ghosts, it.alpha);
          ghosts++;
        }
      }
      for (const a of [aPos, aSize, aRect, aAlpha, aMark, gPos, gSize, gRect, gAlpha]) a.needsUpdate = true;
      quad.instanceCount = n;
      castGeo.instanceCount = n;
      ghostGeo.instanceCount = ghosts;
    },
    dispose() {
      quad.dispose();
      ghostGeo.dispose();
      castGeo.dispose();
      castMat.dispose();
      material.dispose();
      ghostMat.dispose();
      tex.dispose();
    },
  };
}
