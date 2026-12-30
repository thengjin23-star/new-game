// (3.1) When a thing is still said, or still so: by the year, by who is there, by what is settled. (Only the state and the
// calendar: the maps' own lists use these — world/maps/*.js, people.js — and must not reach back into the world.)
import { START_YEAR, dayAt } from '../core/calendar.js';
import { officeShut } from './dayan.js';

const day = (year, month = 1) => dayAt(year - START_YEAR, month);
export const until = (year, month) => (s) => s.day < day(year, month);
export const since = (year, month) => (s) => s.day >= day(year, month);
export const lives = (id) => (s) => !!s.npcs?.[id]?.alive;
export const mark = (key) => (s) => !!s.flags?.[key];
export const not = (f) => (s) => !f(s);
export const either = (...fs) => (s) => fs.some((f) => f(s));
export const both = (...fs) => (s) => fs.every((f) => f(s));
/** The night of the blood moon is behind everyone (world/night.js). */
export const afterNight = (s) => !!s.vars?.night?.done;
/** 欽天監 is no more (the finger sealed back: content/events/finale.js) — (3.1) or nobody comes out of it any more (world/dayan.js). */
export const noOffice = officeShut;
/**
 * Words with the name in them of whoever has a place now: the first of a line while they live, by the name people call
 * them; then the one who came after (world/heirs.js). Nobody there: not said.
 */
export const about = (first, called, heir, words) => (s) => {
  const name = s.npcs?.[first]?.alive ? called : s.npcs?.[heir]?.alive ? s.npcs[heir].name : null;
  return name && words(name, s);
};

/**
 * The lines of a list that hold now. A line: words; or (s) => words, or nothing; or [either, (s) => whether].
 */
export function said(s, lines) {
  const out = [];
  for (const x of lines || []) {
    const [line, when] = Array.isArray(x) ? x : [x, null];
    if (when && !when(s)) continue;
    const t = typeof line === 'function' ? line(s) : line;
    if (t) out.push(t);
  }
  return out;
}
