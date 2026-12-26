// The shadows: the land about you seen once from where the light is, as
// depths; whatever the light cannot see lies in shadow. Hills, houses,
// trees and people all cast, and all are fallen on. The cards (trees,
// people) are turned to face the light for it, or a sun at the side would
// find them edge-on and cast a line.
//
// It is taken of a little more than is in view, and kept: only when you have
// walked out of it, or the sun has moved on, is it taken again. Whoever moves
// casts a shadow of their own over it (gl/cards.js).

import * as THREE from './three.js';

const SOLID_VERT = /* glsl */ `
#ifdef SUNK
attribute float aSunk;
uniform float uSink;
#endif
void main() {
  vec3 p = position;
#ifdef SUNK
  p.y = mix(p.y, SUNK, uSink * aSunk);
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;
const SOLID_FRAG = /* glsl */ `
void main() { gl_FragColor = vec4(1.0); }
`;
const CARD_VERT = /* glsl */ `
attribute vec3 aPos;
attribute vec4 aSize;
attribute vec4 aRect;
#ifdef FADES
attribute float aAlpha;
varying float vAlpha;
#endif
uniform vec2 uAcross;
varying vec2 vUv;
#ifdef LEAVES
varying vec3 vAt;
#endif
void main() {
  vec2 c = position.xy;
  vec3 p = aPos;
  p.xz += uAcross * ((c.x - aSize.z) * aSize.x);
  p.y += (c.y - aSize.w) * aSize.y * 1.12;
#ifdef LEAVES
  vAt = vec3((c.x - aSize.z) * aSize.x + aPos.x * 1.7, (c.y - aSize.w) * aSize.y + aPos.z * 1.3, (c.y - aSize.w) * aSize.y);
#endif
  vUv = vec2(mix(aRect.x, aRect.z, c.x), mix(aRect.y, aRect.w, c.y));
#ifdef FADES
  vAlpha = aAlpha;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;
const CARD_FRAG = /* glsl */ `
uniform sampler2D uAtlas;
varying vec2 vUv;
#ifdef FADES
varying float vAlpha;
#endif
#ifdef LEAVES
varying vec3 vAt;
float h2(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float spots(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), u.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), u.x), u.y);
}
#endif
void main() {
  float a = texture2D(uAtlas, vUv).a;
#ifdef LEAVES
  // (light finds its way through a crown, in spots)
  if (vAt.z > 24.0 && spots(vAt.xy * 0.14) > 0.63) discard;
#endif
#ifdef FADES
  a *= smoothstep(0.35, 0.75, vAlpha);
#endif
  if (a < 0.5) discard;
  gl_FragColor = vec4(1.0);
}
`;

export function createShadow(renderer, env, size = 2048) {
  const rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: true, stencilBuffer: false, format: THREE.RedFormat, type: THREE.UnsignedByteType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false });
  const depth = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
  depth.compareFunction = THREE.LessEqualCompare;
  depth.minFilter = depth.magFilter = THREE.LinearFilter;
  rt.depthTexture = depth;
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  cam.matrixAutoUpdate = false;
  const across = { value: new THREE.Vector2(1, 0) };
  const offset = { polygonOffset: true, polygonOffsetFactor: 2.2, polygonOffsetUnits: 6 };
  const mats = [];
  const solid = (defines = {}, side = THREE.DoubleSide) => {
    const m = new THREE.ShaderMaterial({ vertexShader: SOLID_VERT, fragmentShader: SOLID_FRAG, uniforms: { ...env.u }, defines, side, colorWrite: false, ...offset });
    mats.push(m);
    return m;
  };
  /** fades: cards that come and go (people); leaves: crowns, with the light coming through in spots. */
  const card = (tex, { fades = false, leaves = false } = {}) => {
    const m = new THREE.ShaderMaterial({ vertexShader: CARD_VERT, fragmentShader: CARD_FRAG, uniforms: { ...env.u, uAtlas: tex, uAcross: across }, defines: { ...(fades ? { FADES: 1 } : {}), ...(leaves ? { LEAVES: 1 } : {}) }, side: THREE.DoubleSide, colorWrite: false, ...offset });
    mats.push(m);
    return m;
  };
  const add = (geo, mat, cull = false) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = cull;
    scene.add(mesh);
    return mesh;
  };
  const m4 = new THREE.Matrix4();
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const X = new THREE.Vector3();
  const Y = new THREE.Vector3();
  const Z = new THREE.Vector3();
  const v = new THREE.Vector3();
  env.u.uShadow.value = depth;
  env.u.uShadowTexel.value = 1 / size;
  const MARGIN = 170;
  const held = { on: false, sun: new THREE.Vector3(), box: [0, 0, 0, 0, 0, 0] };
  let taken = false;

  return {
    solid,
    card,
    add,
    scene,
    /** What casts has changed: take it again. */
    stale() {
      held.on = false;
    },
    /**
     * (3.0.5) Is there a picture at all? Until one has been taken there is nothing behind the sampler, and GL then draws
     * none of what asks it (which is everything that stands): the first is taken whether or not anything casts a shadow.
     */
    get ready() {
      return taken;
    },
    /** The GPU was taken away and given back: what it held is gone. */
    lost() {
      held.on = false;
      taken = false;
    },
    /**
     * Take the picture from the light, if the one held will not do. corners: points of the ground the eye takes in (and
     * what stands over them); the picture is fitted about them, and moved only by whole points of itself (no crawling edges).
     */
    render(corners) {
      const sun = env.u.uSunDir.value;
      // (the light it was taken by, while the sun is still nearly there)
      if (held.on && held.sun.dot(sun) < 0.99997) held.on = false;
      // the light's own axes: across, up, toward the light. Across lies level, so an upright card stands upright in it
      Z.copy(held.on ? held.sun : sun);
      X.set(Z.z, 0, -Z.x);
      if (X.lengthSq() < 1e-6) X.set(1, 0, 0);
      X.normalize();
      Y.crossVectors(Z, X).normalize();
      across.value.set(X.x, X.z);
      let x0 = Infinity;
      let x1 = -Infinity;
      let y0 = Infinity;
      let y1 = -Infinity;
      let z1 = -Infinity;
      let z0 = Infinity;
      for (const [a, b, c] of corners) {
        v.set(a, b, c);
        const px = v.dot(X);
        const py = v.dot(Y);
        const pz = v.dot(Z);
        x0 = Math.min(x0, px);
        x1 = Math.max(x1, px);
        y0 = Math.min(y0, py);
        y1 = Math.max(y1, py);
        z0 = Math.min(z0, pz);
        z1 = Math.max(z1, pz);
      }
      const B = held.box;
      if (held.on && x0 >= B[0] && x1 <= B[1] && y0 >= B[2] && y1 <= B[3] && z0 >= B[4] && z1 <= B[5] && (B[1] - B[0]) * (B[3] - B[2]) < 3 * (x1 - x0) * (y1 - y0)) return false;
      if (!held.on) held.sun.copy(sun);
      held.on = true;
      x0 -= MARGIN;
      x1 += MARGIN;
      y0 -= MARGIN;
      y1 += MARGIN;
      z0 -= 260;
      z1 += 260;
      held.box = [x0, x1, y0, y1, z0, z1];
      // sizes in steps, places in whole points
      const STEP = 96;
      const w = Math.ceil((x1 - x0) / STEP + 0.5) * STEP;
      const h = Math.ceil((y1 - y0) / STEP + 0.5) * STEP;
      const tx = w / size;
      const ty = h / size;
      const cx = Math.round((x0 + x1) / 2 / tx) * tx;
      const cy = Math.round((y0 + y1) / 2 / ty) * ty;
      const top = z1 + 1100; // whatever stands between the light and what you see
      cam.left = -w / 2;
      cam.right = w / 2;
      cam.top = h / 2;
      cam.bottom = -h / 2;
      cam.near = 0;
      cam.far = top - z0 + 200;
      cam.updateProjectionMatrix();
      cam.matrix.makeBasis(X, Y, Z);
      v.copy(X).multiplyScalar(cx).addScaledVector(Y, cy).addScaledVector(Z, top);
      cam.matrix.setPosition(v);
      cam.matrixWorld.copy(cam.matrix);
      cam.matrixWorldInverse.copy(cam.matrix).invert();
      cam.matrixWorldNeedsUpdate = false;
      env.u.uShadowMat.value.copy(bias).multiply(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      // how much of the world a point of the picture is: the softening and the lift off the surface go by it
      env.u.uShadowGrain.value = Math.max(tx, ty);
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(rt);
      renderer.render(scene, cam);
      renderer.setRenderTarget(was);
      taken = true;
      return true;
    },
    dispose() {
      rt.dispose();
      depth.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
