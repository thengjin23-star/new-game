// Pictures that stand up in the world, like painted cards set on a model:
// people, beasts and odd things are drawn with the same brushes as the 2D
// map onto a canvas atlas, and each frame's cards are laid out at their
// feet. Cards face the camera's way and are drawn a little taller to make
// up for the camera looking down on them.

import * as THREE from './three.js';
import { GLSL_COMMON, GLSL_LIGHT } from './env.js';

const VERT = /* glsl */ `
${GLSL_COMMON}
attribute vec3 aPos;
attribute vec4 aSize;
attribute vec4 aRect;
attribute float aAlpha;
uniform float uStretch;
varying vec2 vUv;
varying float vAlpha;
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
  vec4 c = texture2D(uAtlas, vUv);
  float a = c.a * vAlpha;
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
  float rim = 0.0;
  if (uRim > 0.0) {
    vec2 o = uTexel * 1.6;
    float nb = max(max(texture2D(uAtlas, vUv + vec2(o.x, 0.0)).a, texture2D(uAtlas, vUv - vec2(o.x, 0.0)).a), max(texture2D(uAtlas, vUv + vec2(0.0, o.y)).a, texture2D(uAtlas, vUv - vec2(0.0, o.y)).a));
    rim = smoothstep(0.35, 0.7, nb) * (1.0 - body) * vAlpha * uRim;
  }
  float cover = edge + rim * (1.0 - edge);
  if (cover < 0.03 || vSeen < 0.3) discard;
#ifdef FX
  vec3 col = lightCard(c.rgb);
#else
  vec3 col = c.rgb * (uAmbient + uSunColor * 0.9);
#endif
  col = (col * edge + vec3(0.17, 0.16, 0.16) * rim * (1.0 - edge)) / cover;
  gl_FragColor = vec4(haze(col, vWorld), cover);
}
`;

/**
 * A layer of cards drawn from one atlas. Slots are slot×slot pixels; at
 * `res` pixels per world unit a slot holds (slot/res)² world units.
 */
export function createCards(env, renderer, { size = 1024, rows = 0, slot = 128, res = 2, max = 64 } = {}) {
  // the atlas starts empty; each slot is painted on a small canvas of its
  // own and copied straight into the texture, so a moving figure costs one
  // small upload, not the whole atlas
  const canvas = document.createElement('canvas');
  // `size` wide; `rows` slots tall (or square)
  const height = rows ? rows * slot : size;
  canvas.width = size;
  canvas.height = height;
  const slotCanvas = document.createElement('canvas');
  slotCanvas.width = slotCanvas.height = slot;
  const ctx = slotCanvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.premultiplyAlpha = false;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  const per = Math.floor(size / slot);
  const slotRows = Math.floor(height / slot);
  const unit = slot / res; // world units per slot side

  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const aPos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  const aSize = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  const aRect = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  const aAlpha = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
  for (const a of [aPos, aSize, aRect, aAlpha]) a.setUsage(THREE.DynamicDrawUsage);
  quad.setAttribute('aPos', aPos);
  quad.setAttribute('aSize', aSize);
  quad.setAttribute('aRect', aRect);
  quad.setAttribute('aAlpha', aAlpha);
  quad.instanceCount = 0;

  const material = env.mat({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: { uAtlas: { value: tex }, uGhost: { value: 0 }, uTexel: { value: new THREE.Vector2(1 / size, 1 / height) } },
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
    uniforms: { uAtlas: material.uniforms.uAtlas, uGhost: { value: 1 }, uTexel: material.uniforms.uTexel },
    side: THREE.DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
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
  const free = Array.from({ length: per * slotRows }, (_, n) => n);
  let frame = 0;
  let items = [];
  let ready = false;
  const pending = [];

  /** Copy the slot canvas into slot n of the texture. */
  function upload(n) {
    const gl = renderer.getContext();
    const glTex = renderer.properties.get(tex).__webglTexture;
    if (!glTex) return false;
    const sx = (n % per) * slot;
    const sy = Math.floor(n / per) * slot;
    renderer.state.activeTexture(gl.TEXTURE0);
    renderer.state.bindTexture(gl.TEXTURE_2D, glTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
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
    unit,
    geo: quad,
    atlas: material.uniforms.uAtlas,
    begin() {
      frame++;
      items = [];
    },
    /**
     * A card this frame. draw(ctx) paints it with its foot at (0, 0) in
     * world units (the slot is `unit` wide; the foot sits at its bottom
     * middle, `footPad` units up). animated: repaint every frame. scale:
     * shown that much larger than its slot ((2.1) for one too big for it,
     * drawn that much smaller into it: as large as it is, nothing cut off).
     */
    add(key, x, ground, y, draw, { animated = false, fps = 30, alpha = 1, ghost: seeThrough = false, w = unit, h = unit, footPad = 6, scale = 1 } = {}) {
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
        // before the texture exists on the GPU, paint into the atlas itself
        if (!ready || !upload(sl.n)) {
          canvas.getContext('2d').clearRect((sl.n % per) * slot, Math.floor(sl.n / per) * slot, slot, slot);
          canvas.getContext('2d').drawImage(slotCanvas, (sl.n % per) * slot, Math.floor(sl.n / per) * slot);
          tex.needsUpdate = true;
          pending.push(sl.n);
        }
        sl.drawn = true;
      }
      items.push({ sl, x, ground, y, alpha, seeThrough, w, h, footPad, scale });
    },
    /** After the GPU lost its memory: paint every card again from scratch. */
    reset() {
      for (const sl of slots.values()) sl.drawn = false;
      ready = false;
    },
    /** Lay out this frame's cards (call once all are added). */
    end() {
      // once the atlas is on the GPU, slots go up one by one
      if (!ready && renderer.properties.get(tex).__webglTexture && !tex.needsUpdate) ready = true;
      pending.length = 0;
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
        if (it.seeThrough) {
          gPos.setXYZ(ghosts, it.x, it.ground, it.y);
          gSize.setXYZW(ghosts, unit * it.scale, unit * it.scale, 0.5, it.footPad / unit);
          gRect.setXYZW(ghosts, r0, r1, r2, r3);
          gAlpha.setX(ghosts, it.alpha);
          ghosts++;
        }
      }
      for (const a of [aPos, aSize, aRect, aAlpha, gPos, gSize, gRect, gAlpha]) a.needsUpdate = true;
      quad.instanceCount = n;
      ghostGeo.instanceCount = ghosts;
    },
    dispose() {
      quad.dispose();
      ghostGeo.dispose();
      material.dispose();
      ghostMat.dispose();
      tex.dispose();
    },
  };
}
