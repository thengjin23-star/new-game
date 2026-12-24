// 落星原's nameless stars (3.0「天傾」, docs/3.0天傾做法.md 五): the plain is strewn with them. Whose they were nobody
// can read any more. Some still have light in them, and by night (and while 燭陰 blinks) the plain shines with those —
// 天蠹 keep out of that light, and one who goes from star to star over the plain is let be. Most are only stones by
// now; and some places there is only the pit.
//
// Laid out once from the map itself, the same for everyone (nothing of it is saved). What draws them: art/worldview.js
// (the ground), and their light by night (art/worldview.js, art/world3d.js); what asks for their light: dark.js darkAt.

import { hash2 } from './noise.js';
import { world, regionIdAt, idxOf, colOf, rowOf } from './terrain.js';
import { SKY, T, TERRAIN } from './geo.js';
import { POIS } from './places.js';

const cache = new WeakMap();
const NONE = [];

/** How far apart they lie, more or less. */
const STEP = 118;
/** How far the light of one that still has any reaches. */
export const STAR_LIGHT = 62;

/** The nameless stars of the map in use: { x, y, r (how big), kind: 'bright' | 'stone' | 'pit', turn }. None on a map without them. */
export function fallenStars() {
  if (!SKY) return NONE;
  const W = world();
  let out = cache.get(W);
  if (out) return out;
  out = [];
  const named = POIS.filter((p) => p.region === 'luoxing');
  for (let gy = 2360; gy < 4310; gy += STEP) {
    for (let gx = 1330; gx < 4190; gx += STEP) {
      const h = (n) => hash2(gx, gy, 3100 + n);
      // (thinner toward the plain's edges and here and there: they did not fall evenly)
      if (h(0) > 0.72) continue;
      const x = gx + (h(1) - 0.5) * STEP * 0.9;
      const y = gy + (h(2) - 0.5) * STEP * 0.9;
      if (regionIdAt(x, y) !== 'luoxing') continue;
      const k = idxOf(colOf(x), rowOf(y));
      const t = W.terr[k];
      if (!TERRAIN[t].pass || t === T.ROAD || t === T.TRAIL || W.solidCell[k]) continue;
      if (named.some((p) => Math.hypot(p.x - x, p.y - y) < 74)) continue;
      const q = h(3);
      const kind = q < 0.36 ? 'bright' : q < 0.82 ? 'stone' : 'pit';
      out.push({ x, y, r: 5 + h(4) * h(4) * 9, kind, turn: h(5) * Math.PI * 2, seed: Math.floor(h(6) * 1e6) });
    }
  }
  cache.set(W, out);
  return out;
}

/** Is (x, y) in the light of one of them? */
export function byStar(x, y) {
  for (const st of fallenStars()) if (st.kind === 'bright' && Math.abs(st.x - x) < STAR_LIGHT && Math.hypot(st.x - x, st.y - y) < STAR_LIGHT) return true;
  return false;
}
