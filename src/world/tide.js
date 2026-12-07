// (2.0) The tide, on a map on the sea (無盡海): in twice a day and out twice — high water at the fourth hour
// before noon and before midnight (巳時、亥時), low water six hours after. While it is in, the tidal flats
// (world/terrain.js g.flat: the sandy way out to 孤嶼, the bars among the reefs) are under the sea: no path goes
// over them, and one standing on them is in the water (world/explore.js). Only a state that keeps a clock has a
// tide (a bare one, in a tool or a test, has none).
//
// (2.2) And the other ground the sea keeps under it (geo.js SUNK: 海市, 歸墟一帶): bare only on its night (the full
// moon's), from dusk to the small hours; then the sea has it back, and whoever stands on it. A bare state (no clock),
// like the flats, has no sea over it.
import { SEA_REGION, SUNK } from './geo.js';
import { moonTonight } from './weather.js';

/** The hours of high water. */
export const HIGH_WATER = [10, 22];

/** How high the tide stands at an hour of the day: 0 at low water, 1 at high. */
export function tideAt(tod) {
  return 0.5 + 0.5 * Math.cos((2 * Math.PI * (tod - HIGH_WATER[0])) / 12);
}

/** How high the tide stands over the flats before they are under it. */
export const COVERS = 0.6;

/** Is the tide in over the flats now (on a map on the sea)? */
export function tideCovers(s) {
  return !!SEA_REGION && typeof s?.tod === 'number' && tideAt(s.tod) > COVERS;
}

/** Hours from an hour of the day till the tide is in over the flats (0 if it is). */
export function hoursToCover(tod) {
  for (let h = 0; h <= 12; h += 0.05) if (tideAt((tod + h) % 24) > COVERS) return h;
  return 12;
}

/** Hours from an hour of the day till the flats are bare again (0 if they are). */
export function hoursToBare(tod) {
  for (let h = 0; h <= 12; h += 0.05) if (tideAt((tod + h) % 24) <= COVERS) return h;
  return 12;
}

/** (2.2) Is the sea over the ground it gives up only on its night (海市) now? (No such ground, or no clock: no.) */
export function sunkCovers(s) {
  if (!SUNK || typeof s?.tod !== 'number' || typeof s?.day !== 'number') return false;
  return !moonTonight(s, SUNK.when || 'fullmoon');
}
