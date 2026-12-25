// Lamplight that falls on things: every lamp, fire and spell near you is
// laid as a round of light into one small picture of the ground from above,
// and the ground, the walls, the trees and the people about it read their
// light from there. As many lights as you like, for the price of one look.

import * as THREE from './three.js';

const VERT = /* glsl */ `
attribute vec3 aAt;
attribute vec3 aGlow;
uniform vec3 uRect;
varying vec2 vD;
varying vec3 vGlow;
void main() {
  vD = position.xy;
  vGlow = aGlow;
  vec2 p = (aAt.xy + position.xy * aAt.z - uRect.xy) / uRect.z;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;
const FRAG = /* glsl */ `
varying vec2 vD;
varying vec3 vGlow;
void main() {
  float d = dot(vD, vD);
  if (d > 1.0) discard;
  float k = 1.0 - d;
  // near the lamp bright, then a long soft fall
  gl_FragColor = vec4(vGlow * (0.5 * k * k + 0.9 * exp(-d * 11.0) * k), 1.0);
}
`;

export function createLamps(renderer, env, { size = 256, span = 2048, max = 220 } = {}) {
  const rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, stencilBuffer: false, type: THREE.HalfFloatType, format: THREE.RGBAFormat, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  rt.texture.colorSpace = THREE.NoColorSpace;
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const aAt = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  const aGlow = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  for (const a of [aAt, aGlow]) a.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aAt', aAt);
  geo.setAttribute('aGlow', aGlow);
  geo.instanceCount = 0;
  const rect = { value: new THREE.Vector3(0, 0, span) };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uRect: rect }, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const black = new THREE.Color(0, 0, 0);
  const old = new THREE.Color();
  let n = 0;
  let had = true;
  env.u.uLamps.value = rt.texture;

  return {
    begin() {
      n = 0;
    },
    /** A round of light about (x, z), so wide, of a colour (as bright as you like: 1 is daylight). */
    add(x, z, r, red, green, blue) {
      if (n >= max) return;
      aAt.setXYZ(n, x, z, r);
      aGlow.setXYZ(n, red, green, blue);
      n++;
    },
    /** Lay them down about (x, z). */
    end(x, z) {
      // (nothing lit, and nothing was: leave it dark)
      if (!n && !had) return;
      had = n > 0;
      const g = span / size;
      const x0 = Math.round((x - span / 2) / g) * g;
      const z0 = Math.round((z - span / 2) / g) * g;
      rect.value.set(x0, z0, span);
      env.u.uLampRect.value.set(x0, z0, span);
      geo.instanceCount = n;
      aAt.needsUpdate = aGlow.needsUpdate = true;
      const was = renderer.getRenderTarget();
      renderer.getClearColor(old);
      const oldA = renderer.getClearAlpha();
      renderer.setClearColor(black, 1);
      renderer.setRenderTarget(rt);
      renderer.render(scene, cam);
      renderer.setRenderTarget(was);
      renderer.setClearColor(old, oldA);
    },
    dispose() {
      rt.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
