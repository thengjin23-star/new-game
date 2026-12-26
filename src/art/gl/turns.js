// (3.1) Turns, and the bending of a limb: what people (gl/motions.js) and beasts (gl/gaits.js) both move by. A turn is nine
// numbers, row by row; everything here works in place: nothing is made anew each frame.

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** Turned by yaw, then pitch, then roll. */
export function euler(o, yaw, pitch, roll) {
  const [cy, sy, cx, sx, cz, sz] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  // Ry · Rx · Rz
  o[0] = cy * cz + sy * sx * sz;
  o[1] = -cy * sz + sy * sx * cz;
  o[2] = sy * cx;
  o[3] = cx * sz;
  o[4] = cx * cz;
  o[5] = -sx;
  o[6] = -sy * cz + cy * sx * sz;
  o[7] = sy * sz + cy * sx * cz;
  o[8] = cy * cx;
  return o;
}
export function mul(o, a, b) {
  for (let r = 0; r < 3; r++) {
    const [x, y, z] = [a[r * 3], a[r * 3 + 1], a[r * 3 + 2]];
    o[r * 3] = x * b[0] + y * b[3] + z * b[6];
    o[r * 3 + 1] = x * b[1] + y * b[4] + z * b[7];
    o[r * 3 + 2] = x * b[2] + y * b[5] + z * b[8];
  }
  return o;
}
export function put(o, m, x, y, z) {
  o[0] = m[0] * x + m[1] * y + m[2] * z;
  o[1] = m[3] * x + m[4] * y + m[5] * z;
  o[2] = m[6] * x + m[7] * y + m[8] * z;
  return o;
}
const [HALF, REST, MID] = [new Float64Array(9), new Float64Array(9), new Float64Array(3)];
/**
 * The shortest turn that brings the way a to the way b (both of length 1). via: the way round, when they are all but opposite
 * (an arm that hung, flung up over the head).
 */
export function between(o, a, b, via = null) {
  let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (via && c < -0.94) {
    const s = via[0] * a[0] + via[1] * a[1] + via[2] * a[2];
    for (let i = 0; i < 3; i++) MID[i] = via[i] - a[i] * s;
    if (Math.hypot(MID[0], MID[1], MID[2]) > 0.05) {
      unit(MID);
      return mul(o, between(REST, MID, b), between(HALF, a, MID));
    }
  }
  c = Math.max(-0.985, c);
  const x = a[1] * b[2] - a[2] * b[1];
  const y = a[2] * b[0] - a[0] * b[2];
  const z = a[0] * b[1] - a[1] * b[0];
  const k = 1 / (1 + c);
  o[0] = c + x * x * k;
  o[1] = x * y * k - z;
  o[2] = x * z * k + y;
  o[3] = x * y * k + z;
  o[4] = c + y * y * k;
  o[5] = y * z * k - x;
  o[6] = x * z * k - y;
  o[7] = y * z * k + x;
  o[8] = c + z * z * k;
  return o;
}
export const unit = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  v[0] /= l;
  v[1] /= l;
  v[2] /= l;
  return v;
};

/** Two bones from S (l1, l2 long) to T, bent toward pole: E the joint between, W where it ends; d1, d2 the ways they go. */
export function reach(S, T, pole, l1, l2, E, W, d1, d2) {
  let [x, y, z] = [T[0] - S[0], T[1] - S[1], T[2] - S[2]];
  let d = Math.hypot(x, y, z) || 1e-3;
  x /= d;
  y /= d;
  z /= d;
  d = clamp(d, Math.abs(l1 - l2) + 0.4, (l1 + l2) * 0.998);
  const along = pole[0] * x + pole[1] * y + pole[2] * z;
  let [px, py, pz] = [pole[0] - x * along, pole[1] - y * along, pole[2] - z * along];
  let pl = Math.hypot(px, py, pz);
  if (pl < 1e-3) {
    [px, py, pz] = [z, 0, -x];
    pl = Math.hypot(px, py, pz) || 1;
  }
  const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const s = Math.sqrt(1 - c * c) / pl;
  d1[0] = x * c + px * s;
  d1[1] = y * c + py * s;
  d1[2] = z * c + pz * s;
  for (let i = 0; i < 3; i++) E[i] = S[i] + d1[i] * l1;
  W[0] = S[0] + x * d;
  W[1] = S[1] + y * d;
  W[2] = S[2] + z * d;
  for (let i = 0; i < 3; i++) d2[i] = (W[i] - E[i]) / l2;
  unit(d2);
}
