// Light and dark on the ground of 天傾 (3.0, docs/3.0天傾做法.md 三): what only comes out in the dark (天蠹: content/foes.js
// R.darkling) keeps to it. By day the eye's light lies on everything but the ground under the holes eaten in the sky
// (蠹穴). With the eye shut — by night, in a blink — or inside the pillar, there is light only by the fire at 候門坡, by
// a star on the ground that still has some, by the holes in the pillar, and about whoever carries a 星燈.
//
// Asked by world/combat.js (where one of them will step) and world/explore.js (whether they come for you at all).

import { LAMP } from './geo.js';
import { POIS } from './places.js';
import { isDark, inHole } from './candle.js';
import { byStar } from './fallen.js';
import { gearOf } from '../core/body.js';
import { ITEMS } from '../content/items.js';

/** How far each kind of light reaches over the ground. */
export const LIGHT = { fire: 190, lit: 78, lamp: 118 };

/** Do you carry a light of your own (星燈)? */
export const hasLamp = (s) => !!ITEMS[gearOf(s).relic]?.stats?.starlight;

/** Is it dark at (x, y), for what only comes out in the dark? patches: spots just now eaten out of the light ({ x, y, r }). */
export function darkAt(s, x, y, patches = null) {
  if (!LAMP) return false;
  if (patches?.some((p) => Math.hypot(p.x - x, p.y - y) < p.r)) return true;
  if (!isDark(s) && !inHole(x, y)) return false;
  // the dark: is there any light by it?
  if (hasLamp(s) && s.world && Math.hypot(s.world.x - x, s.world.y - y) < LIGHT.lamp) return false;
  for (const p of POIS) {
    const r = p.fire ? LIGHT.fire : p.lit ? LIGHT.lit : 0;
    if (!r || Math.abs(p.x - x) > r || Math.hypot(p.x - x, p.y - y) > r) continue;
    if (p.show && !p.show(s)) continue;
    if (p.fire || p.lit(s)) return false;
  }
  return !byStar(x, y);
}
