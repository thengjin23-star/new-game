// (3.1) The beasts, shaped: what the painted ones are (scenery.js, skybeasts.js), made round, as people are in gl/body.js.
// Feet at y 0, facing +z, their left +x; the size is the world's own. Each kind of body has a file of its own.

import { QUADS } from './quads.js';
import { LONGS } from './longs.js';
import { CRAWLERS } from './crawlers.js';
import { UPRIGHTS } from './uprights.js';
import { ODDITIES } from './oddities.js';

/**
 * Every kind made round so far, by its id. Of each: make(S) → its shape and bones; size; top (how high its head stands,
 * before its size); foot (how wide a shade it casts); and what gl/creatures.js wants to know of it: hover, lift, level, turn,
 * wary, graze, ink, scaleOf(b), sheer (how solid it is), auras (what plays about it: gl/spells.js "nature").
 */
export const SPECIES = { ...QUADS, ...LONGS, ...CRAWLERS, ...UPRIGHTS, ...ODDITIES };

/** Where on it an aura has its seat (as it was shaped): up, on its back above that joint; tip, at the far end; else the joint. */
function seatOf(k, F, { bone, up, tip }) {
  const J = F.bones[bone].slice(0, 3);
  if (!up && !tip) return J;
  const [pos, bones, wt] = [k.h.pos, k.h.bone, k.h.wt];
  let best = J;
  let far = -1e9;
  for (let i = 0; i < k.n; i++) {
    if (bones[i * 4] !== bone || wt[i * 4] < 128) continue;
    const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    if (up && Math.abs(p[2] - J[2]) > 2.5) continue;
    const d = tip ? Math.hypot(p[0] - J[0], p[1] - J[1], p[2] - J[2]) : p[1];
    if (d > far) {
      far = d;
      best = p;
    }
  }
  return up ? [0, best[1], J[2]] : [...best];
}

/** A beast's shape and bones: S, what it is (SPECIES). */
export function shapeBeast(S) {
  const g = S.make(S);
  if (S.auras) g.frame.auras = S.auras.map((a) => ({ ...a, p: seatOf(g.clay, g.frame, a) }));
  return g;
}
