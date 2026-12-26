// Soft lights and hanging mists: lamp-light pooling at doors after dark,
// lanterns, the glow of spirit herbs, will-o'-wisps, the purple breath of
// a cursed place. Each is a soft round card turned to face the camera;
// lights add to what is behind them, mists lie over it.

import * as THREE from './three.js';
import { GLSL_NOISE } from './noise.js';

const VERT = /* glsl */ `
attribute vec3 aPos;
attribute vec4 aCol;
attribute float aSize;
varying vec2 vUv;
varying vec4 vCol;
void main() {
  vUv = position.xy;
  vCol = aCol;
  // face the camera: offset in view space
  vec4 mv = viewMatrix * vec4(aPos, 1.0);
  // ((3.1) drawn at its place and size, but in depth a little nearer the eye: the ground it hangs over does not cut it)
  vec4 at = projectionMatrix * vec4(mv.xy + position.xy * aSize, mv.zw);
  vec4 near = projectionMatrix * vec4(mv.xy, mv.z + aSize * 0.8, 1.0);
  gl_Position = vec4(at.xy, near.z / near.w * at.w, at.w);
}
`;

const FRAG = /* glsl */ `
uniform float uSoft;
varying vec2 vUv;
varying vec4 vCol;
void main() {
  float d = length(vUv);
  if (d > 1.0) discard;
  float a = pow(1.0 - d, uSoft) * vCol.a;
  gl_FragColor = vec4(vCol.rgb * a, a);
}
`;

// ((3.0.5) in the rich picture a mist lies low and long, and is drawn out in wisps that pass over one another)
const MIST_VERT = /* glsl */ `
attribute vec3 aPos;
attribute vec4 aCol;
attribute float aSize;
varying vec2 vUv;
varying vec4 vCol;
varying vec2 vAt;
void main() {
  vUv = position.xy;
  vCol = aCol;
  vAt = aPos.xz * 0.021;
#ifdef FX
  vec2 wide = vec2(1.45, 0.74) * aSize;
#else
  vec2 wide = vec2(aSize);
#endif
  vec4 mv = viewMatrix * vec4(aPos, 1.0);
  vec4 at = projectionMatrix * vec4(mv.xy + position.xy * wide, mv.zw);
  vec4 near = projectionMatrix * vec4(mv.xy, mv.z + aSize * 0.8, 1.0);
  gl_Position = vec4(at.xy, near.z / near.w * at.w, at.w);
}
`;

const MIST_FRAG = /* glsl */ `
${GLSL_NOISE}
uniform float uTime;
varying vec2 vUv;
varying vec4 vCol;
varying vec2 vAt;
void main() {
  float d = length(vUv);
  if (d > 1.0) discard;
  float a = pow(1.0 - d, 1.3) * vCol.a;
#ifdef FX
  vec2 p = vUv * vec2(1.9, 1.05) + vAt;
  float n = fbm2(p * 0.9 + vec2(uTime * 0.03, 0.0)) * 0.6 + vnoise(p * 2.3 - vec2(uTime * 0.05, 2.0)) * 0.4;
  a *= 0.3 + 1.45 * smoothstep(0.36, 0.66, n);
#endif
  gl_FragColor = vec4(vCol.rgb * a, a);
}
`;

const FLAT_VERT = /* glsl */ `
attribute vec3 aPos;
attribute vec4 aCol;
attribute float aSize;
varying vec2 vUv;
varying vec4 vCol;
void main() {
  vUv = position.xy;
  vCol = aCol;
  // lying flat on the ground
  vec3 p = aPos + vec3(position.x * aSize, 0.0, position.y * aSize * 0.55);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

function layer(max, additive, flat = false, env = null) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const aPos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  const aCol = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  const aSize = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
  for (const a of [aPos, aCol, aSize]) a.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aPos', aPos);
  geo.setAttribute('aCol', aCol);
  geo.setAttribute('aSize', aSize);
  geo.instanceCount = 0;
  const make = (o) => (env ? env.mat(o) : new THREE.ShaderMaterial(o));
  const mat = make({
    vertexShader: env ? MIST_VERT : flat ? FLAT_VERT : VERT,
    fragmentShader: env ? MIST_FRAG : FRAG,
    ...(env ? {} : { uniforms: { uSoft: { value: additive ? 1.8 : flat ? 0.9 : 1.3 } } }),
    side: flat ? THREE.DoubleSide : THREE.FrontSide,
    polygonOffset: flat,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    transparent: true,
    depthWrite: false,
    // lights add; mists are laid over (both premultiplied)
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: additive ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  let n = 0;
  return {
    mesh,
    begin() {
      n = 0;
    },
    add(x, y, z, size, r, g, b, a) {
      if (n >= max) return;
      aPos.setXYZ(n, x, y, z);
      aCol.setXYZW(n, r, g, b, a);
      aSize.setX(n, size);
      n++;
    },
    end() {
      geo.instanceCount = n;
      for (const a of [aPos, aCol, aSize]) a.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

export function createGlows(env) {
  const lights = layer(240, true);
  const mists = layer(160, false, false, env);
  // soft shadows at the feet of whatever moves about
  // ((3.0) under the eye in 天傾 each is a row of them, a long shadow: art/world3d.js)
  const shadows = layer(260, false, true);
  // (3.0) light lying on the ground (about you in the dark, about a fire, a fallen star): it is not cut off where a
  // standing card of light goes into the ground
  const pools = layer(120, true, true);
  pools.mesh.renderOrder = 2;
  lights.mesh.renderOrder = 30;
  mists.mesh.renderOrder = 9;
  shadows.mesh.renderOrder = 1;
  return { lights, mists, shadows, pools };
}
