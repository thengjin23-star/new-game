// (3.1) 重抄 (docs/3.1重抄做法.md 三): the days of it, who is in it, and how the words are copied. The book has come to the end
// of what it can copy, and copies the same page again: the breaking off before 林家's gate, the clan's yard, the three years,
// on the same days, a hundred years on, and every hundred years after that — the second time with other names; the third it
// does not trouble to change them; from the fourth on its ink runs out.
//
// Only days and words here, and what a save remembers of it: the maps' own data asks it whether there is a crowd before a
// gate, so it must not import the world (what happens on those days: beats4.js).
import { DAYS_PER_YEAR, dayAt } from '../core/calendar.js';

export const HUNDRED = 100 * DAYS_PER_YEAR;

/** Which time this is: 0 the first year itself; 1 from 三一一二 on, 2 from 三二一二 … */
export const copyOf = (s) => Math.floor(s.day / HUNDRED);

// (the first year's own: world/arcs.js WINDOWS, content/events/town.js)
const later = (days) => (k) => days.map((d) => d + k * HUNDRED);
export const breakupDays = later([dayAt(0, 2), dayAt(0, 3)]);
export const testDays = later([dayAt(0, 7), dayAt(0, 8)]);
export const pactDays = later([dayAt(3, 2, 20), dayAt(3, 3, 15)]);

const inside = (s, [a, b]) => s.day >= a && s.day < b;
const turn = (days) => (s) => {
  const k = copyOf(s);
  return k >= 1 && inside(s, days(k)) ? k : 0;
};
/** Is it the month of the breaking off (the clan's yard; the three years) now? Which time: 0 no. */
export const breakupNow = turn(breakupDays);
export const testNow = turn(testDays);
export const pactNow = turn(pactDays);

const CASTS = [
  { boy: '林塵', girl: '沈清歌', his: '林', hers: '沈' },
  { boy: '陸燃', girl: '顧晚', his: '陸', hers: '顧' },
];
/** What those in it look like, in the street and beside their words (art/scenery.js SCENE_LOOKS): the same faces every time. */
export const PLAYERS = { 林塵: 'lin_again', 沈清歌: 'shen_again', 陸燃: 'lu_ran', 顧晚: 'gu_wan' };
/** Who is in it that time (whoever lives behind the two gates by then: houses.js). */
export const castOf = (k) => CASTS[k % 2];

/**
 * The letters gone from it by the k-th time: more each time, and none ever comes back. The points stay. (A name goes
 * whole or not at all: whosever it is, the same letters round it are gone.)
 */
export function faded(text, k) {
  if (k < 3) return text;
  const lost = Math.min(0.85, (k - 2) * 0.16);
  let i = 0;
  return text.replace(/沈清歌|顧晚|林塵|陸燃|[\u4e00-\u9fff]/g, (c) => {
    i += 1;
    const h = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return h - Math.floor(h) < lost ? '□'.repeat(c.length) : c;
  });
}

/** The first year's words, as they are the k-th time: whose they are changed, and nothing else. */
export function recast(text, k) {
  if (!(k % 2)) return text;
  const { boy, girl, his, hers } = castOf(k);
  return text.replaceAll('林塵', boy).replaceAll('沈清歌', girl).replaceAll('林浩', `${his}浩`).replaceAll('林家', `${his}家`).replaceAll('沈家', `${hers}家`);
}
/** …and as they are read: with what has gone from them gone. */
export const copied = (text, k) => faded(recast(text, k), k);

/** What a save keeps of it: { ring, plays: { k: … }, done: { a day's name: the last time it was done }, woke }. */
export const copyBook = (s) => (s.vars.copy ||= {});
/** The k-th time, as it went: { seen, way, how, up, shen, gone, test, pact }. */
export const playOf = (s, k) => ((copyBook(s).plays ||= {})[k] ||= {});
/** …only looked at (null: nothing is known of it). */
export const playSeen = (s, k) => s.vars?.copy?.plays?.[k] || null;

/** Has anybody ever walked out of it? (names are gone from 臨江城's board since, and there are more 散修 in the streets and on the roads) */
export const setFree = (s) => Object.values(s.vars?.copy?.plays || {}).some((P) => P.gone);

/**
 * Which time it stands ready before that gate ('lin_gate' | 'shen_gate'), waiting for you to come upon it: the steward on the
 * steps, the chair with its curtain down, the boy (world/people.js, places.js copy_jiao). 0: the first year's own; null: it
 * does not (not its days, or you have seen it).
 */
export function onStage(s, gate) {
  const k = copyOf(s);
  const pact = gate === 'shen_gate';
  if (!inside(s, (pact ? pactDays : breakupDays)(k))) return null;
  const seen = k ? playSeen(s, k)?.[pact ? 'pactSeen' : 'seen'] : s.flags[pact ? 'pact_seen' : 'lin_breakup_seen'];
  return seen ? null : k;
}

/** Is there a crowd before that gate now? It goes home once you have seen what it came for. */
export function copyCrowd(s, gate) {
  if (onStage(s, gate)) return true;
  if (gate === 'shen_gate' || breakupNow(s)) return false;
  const P = testNow(s) ? playSeen(s, testNow(s)) : null;
  return !!testNow(s) && !P?.gone && !P?.test && P?.how !== 'up';
}
