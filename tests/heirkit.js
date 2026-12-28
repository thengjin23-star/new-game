// (3.1) for the tests of 換代 and of those who came after: lives that have gone on long enough.
import { DAYS_PER_YEAR, dayAt } from '../src/core/calendar.js';
import { advance, newReport } from '../src/core/time.js';
import { HEIRS, heirComes } from '../src/world/heirs.js';
import { LIVES } from '../src/world/lives.js';
import { NAMED } from '../src/world/npcs.js';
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

/**
 * The world two hundred years on: everyone of 換代 gone (and those whose stories were over before that: 錢半仙, 王二, 趙虎),
 * and the gen-th of those who came after in every place. (what the story has settled on its own by then, settled)
 */
export function world(year = 200, { gen = 2, known = ALL, met = false } = {}) {
  const s = late(year, { known });
  for (const id of ['qian_banxian', 'wang_er', 'zhao_hu', ...ALL]) if (s.npcs[id]) Object.assign(s.npcs[id], { alive: false, diedDay: s.day - 360 });
  for (const id of Object.keys(HEIRS)) if (id !== 'a_tu') put(s, id, gen, { met });
  Object.assign(s.flags, { lg_side: 'xie_default', opening_done: true, chapter1_done: true, zhongzhou_crossed: true, chapter2_done: true, finger_done: true, finger_taken: true });
  return nightOver(s);
}

/** The night of the blood moon gone by (world/night.js), with nobody taken. */
export function nightOver(s) {
  s.flags.blood_night_done = true;
  s.vars.night = { day: dayAt(10, 7, 15), phase: 9, done: true, place: 'qingshi', ink: 0, landed: {}, inked: {}, total: 4, blocked: 4, cut: 0, eaten: 0, stoppedAt: null, fled: false, fell: 0, held: {}, fates: {} };
  return s;
}

/** The names of all of them who have gone. */
export const GONE_NAMES = [...ALL.map((id) => NAMED[id]?.name || '阿土'), '王二', '趙虎', '錢半仙', '松鶴', '孫長春', '康老大'];
