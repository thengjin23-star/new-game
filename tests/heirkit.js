// (3.1) for the tests of 換代 and of those who came after: lives that have gone on long enough.
import { DAYS_PER_YEAR, dayAt } from '../src/core/calendar.js';
import { advance, newReport } from '../src/core/time.js';
import { HEIRS, heirComes } from '../src/world/heirs.js';
import { LIVES } from '../src/world/lives.js';
import { fresh } from './helpers.js';

export const ALL = Object.keys(LIVES);

/** A life that lasts, on the first day of a year, knowing whom it knows (all of them, unless said) so well. */
export function late(year = 51, { seed = 31, known = ALL, favor = 20, realm = 5 } = {}) {
  const s = fresh(seed);
  Object.assign(s.flags, { opening_done: true, chapter1_done: true });
  Object.assign(s.player, { realm, stage: 0, ls: 500 });
  s.day = dayAt(year);
  for (const id of known) if (s.npcs[id]) Object.assign(s.npcs[id], { met: true, favor });
  s.sched = [];
  return s;
}

/** Days going by, ten at a time, whatever comes up let go by; each: something to look at on the way. */
export function years(s, n, each = null) {
  for (let i = 0; i < n * 36 && !s.dead; i++) {
    advance(s, 10, 'travel', newReport());
    s.pending = null;
    each?.(s);
  }
}

/** The gen-th to keep a place, put there at once: whoever was there before is gone, and nothing was said to you about it. */
export function put(s, id, gen = 1, { favor = 0, met = false, empty = false } = {}) {
  const of = s.npcs[HEIRS[id].of];
  if (of) Object.assign(of, { alive: false, diedDay: s.day - 30 });
  delete s.npcs[id];
  let n = null;
  for (let g = 1; g <= gen; g++) {
    if (n) Object.assign(n, { alive: false, diedDay: s.day - 10 });
    n = heirComes(s, id, { empty });
  }
  // (old enough to have been there a while, and with years to go)
  n.born = s.day - 40 * DAYS_PER_YEAR;
  n.until = s.day + 30 * DAYS_PER_YEAR;
  Object.assign(n, { favor, met });
  return n;
}
