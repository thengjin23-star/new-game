// (2.2) 甲子七夕 (world/ferryman.js): the great river running backwards for a night — what floats on it (short strokes
// on the water, and here and there a river lantern) drifting upstream, against the way it has always gone. Laid along
// the river's own course: the same things in the same places in the flat picture and the 3D one.

import { EDGE_RIVER } from '../world/geo.js';
import { world, hash2 } from '../world/terrain.js';

/** How many things float on the whole length of it (every ninth a lantern). */
export const RIVER_BITS = 160;
const LAMP_EVERY = 9;

let run = null;
/** The river's course, upstream end first, measured once a map. */
function course() {
  const g = world();
  if (run && run.g === g && run.id === EDGE_RIVER) return run;
  const r = EDGE_RIVER ? g.rivers.find((x) => x.id === EDGE_RIVER) : null;
  if (!r) return (run = { g, id: EDGE_RIVER, len: 0 });
  const pts = r.path;
  const at = [0];
  for (let k = 1; k < pts.length; k++) at.push(at[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  run = { g, id: EDGE_RIVER, pts, at, len: at[at.length - 1], width: r.width };
  return run;
}

/** A point d along the course from its upstream end, and the way downstream there. */
function along(R, d) {
  let lo = 0;
  let hi = R.at.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (R.at[mid] <= d) lo = mid;
    else hi = mid;
  }
  const a = R.pts[lo];
  const b = R.pts[hi];
  const seg = R.at[hi] - R.at[lo] || 1;
  const f = (d - R.at[lo]) / seg;
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, ux: (b[0] - a[0]) / seg, uy: (b[1] - a[1]) / seg };
}

/**
 * What floats on the river at t (seconds), within box [x0, y0, x1, y1] if one is given: where, the way downstream
 * there (ux, uy: they go the other way), whether it is a lantern, and a stroke's length.
 */
export function riverDrift(t, box = null) {
  const R = course();
  if (!R.len) return [];
  const out = [];
  const gap = R.len / RIVER_BITS;
  for (let k = 0; k < RIVER_BITS; k++) {
    const h = hash2(k * 7 + 3, 11);
    // upstream: the distance from the river's top grows smaller as time goes on
    const d = (((k * gap + h * gap - t * (26 + 18 * h)) % R.len) + R.len) % R.len;
    const p = along(R, d);
    const side = (hash2(k, 29) - 0.5) * R.width * 0.8;
    const x = p.x - p.uy * side;
    const y = p.y + p.ux * side;
    if (box && (x < box[0] || x > box[2] || y < box[1] || y > box[3])) continue;
    out.push({ x, y, ux: p.ux, uy: p.uy, lamp: k % LAMP_EVERY === 0, len: 12 + 20 * hash2(k, 5) });
  }
  return out;
}
