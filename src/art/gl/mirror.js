// (3.1) What the water shows of what stands about it: houses, trees and
// people drawn once more, small, as seen from under the surface looking up.
// Only while there is still water in view, and one level of water at a time
// (the nearest).

import * as THREE from './three.js';

/** Things drawn on this layer as well are seen in the water. */
export const IN_WATER = 1;

export function createMirror(renderer, env) {
  let rt = null;
  const cam = new THREE.PerspectiveCamera();
  cam.matrixAutoUpdate = false;
  cam.matrixWorldAutoUpdate = false;
  cam.layers.set(IN_WATER);
  const flip = new THREE.Matrix4();
  const colour = new THREE.Color();
  const peek = [0, 0, 0, 0];
  const part = [0, 0, 0, 0];
  return {
    /** w × h: the points of the picture it will be seen in. */
    resize(w, h) {
      const k = Math.min(0.5, 720 / Math.max(w, 1));
      const W = Math.max(8, Math.round(w * k));
      const H = Math.max(8, Math.round(h * k));
      if (rt && rt.width === W && rt.height === H) return;
      rt?.dispose();
      rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: true, stencilBuffer: false });
      rt.texture.colorSpace = THREE.NoColorSpace;
      env.u.uMirror.value = rt.texture;
      env.u.uMirrorOf.value.z = 1 / Math.max(w, 1);
      env.u.uMirrorOf.value.w = 1 / Math.max(h, 1);
    },
    /** Nothing in the water this frame. */
    off() {
      env.u.uMirrorOf.value.y = 0;
    },
    /** The scene as the eye would see it from as far under the water (at `level`) as it is over it. */
    render(scene, eye, level) {
      const U = env.u;
      flip.set(1, 0, 0, 0, 0, -1, 0, 2 * level, 0, 0, 1, 0, 0, 0, 0, 1);
      cam.projectionMatrix.copy(eye.projectionMatrix);
      cam.projectionMatrixInverse.copy(eye.projectionMatrixInverse);
      cam.matrixWorld.multiplyMatrices(flip, eye.matrixWorld);
      cam.matrixWorldInverse.multiplyMatrices(eye.matrixWorldInverse, flip);
      const was = renderer.getRenderTarget();
      renderer.getClearColor(colour);
      const alpha = renderer.getClearAlpha();
      U.uPeek.value.forEach((q, k) => {
        peek[k] = q.z;
        q.z = 0;
      });
      U.uPart.value.forEach((q, k) => {
        part[k] = q.w;
        q.w = 0;
      });
      U.uClipY.value = level - 0.5;
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, cam);
      renderer.setRenderTarget(was);
      renderer.setClearColor(colour, alpha);
      U.uClipY.value = -1e6;
      U.uPeek.value.forEach((q, k) => (q.z = peek[k]));
      U.uPart.value.forEach((q, k) => (q.w = part[k]));
      U.uMirrorOf.value.x = level;
      U.uMirrorOf.value.y = 1;
    },
    dispose() {
      rt?.dispose();
    },
  };
}
