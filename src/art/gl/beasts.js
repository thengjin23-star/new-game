// (3.1) The beasts, shaped: what the painted ones are (scenery.js, skybeasts.js), made round, as people are in gl/body.js.
// Feet at y 0, facing +z, their left +x; the size is the world's own. Each kind of body has a file of its own.

import { QUADS } from './quads.js';
import { LONGS } from './longs.js';
import { CRAWLERS } from './crawlers.js';
import { UPRIGHTS } from './uprights.js';

/**
 * Every kind made round so far, by its id. Of each: make(S) → its shape and bones; size; top (how high its head stands,
 * before its size); foot (how wide a shade it casts); and what gl/creatures.js wants to know of it: hover, lift, level, turn,
 * wary, graze, ink, scaleOf(b).
 */
export const SPECIES = { ...QUADS, ...LONGS, ...CRAWLERS, ...UPRIGHTS };

/** A beast's shape and bones: S, what it is (SPECIES). */
export const shapeBeast = (S) => S.make(S);
