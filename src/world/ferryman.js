// (2.2「擺渡人」, docs/2.2擺渡人做法.md 二) The old ferryman of 白鶴渡, the old man fishing on 江心洲, and the eye
// under the river bigger than a boat are one and the same: the ferryman of the 天河. Four things point to it — the pole
// in his boat (the old fisher's own), the god under the red cloth in 龍王廟 (a 鰲), the river running backwards on the
// night of 甲子七夕, and the swirl that swallowed the brush on the night of the blood moon (not there that night: 錢半仙's
// last book tells it). With three of them, the next time you are on his boat he tells you himself; with any one, you
// can ask him (content/events/ferryman.js).
//
// s.vars.ferry: { clues: { pole, statue, jiazi, book: the day each was come by }, told: the day he told you }. The
// swirl on the river that night is read from the night itself (s.vars.night: where you stood, how many it swallowed).
//
// 甲子七夕 (天元三千零六十年七月初七): the 天河 used to come down over 西海 every sixty years; the piece of it that broke
// off and fell (the 大江) wants to go back on that night, and runs backwards from dusk to dawn. s.vars.jiazi: { seen:
// where you saw it from (a shore of the river that night) }.
//
// (3.1) …and every sixty years after that, longer each time (docs/3.1重抄做法.md 四): the clock of it here, which the maps
// and the painters can ask; word of it, being woken for it, and what else there is to it: jiazi.js. What you saw of the
// later ones: s.vars.jiazi.later = { the time (1: 三一二〇, …): { at, day, sat, lamp: { name, id, back } } }.

import { DAYS_PER_YEAR, cnWhole, dateOf, dayAt } from '../core/calendar.js';

/** The four things that point to who he is, in the order the story page lists them. */
export const FERRY_CLUES = ['pole', 'statue', 'jiazi', 'swallow'];
/** As the story page has them. */
export const CLUE_NAME = {
  pole: '他船上那根竿子，和江心洲老翁的魚竿一模一樣',
  statue: '龍王廟的紅布底下，是一頭鰲',
  jiazi: '甲子七夕那一夜，他站在船頭望著西邊',
  swallow: '血月那一夜，江面上吞筆的漩渦',
};

/** Blood-moon night at 白鶴渡, with the old one under the river awake: it swallowed strokes where you stood. */
export function sawSwallow(s) {
  const n = s.vars?.night;
  return !!n && n.place === 'ferry' && (n.eaten || 0) > 0;
}

/** Have you come by this one? (the swirl: seen that night, or read of in 錢半仙's last book) */
export function hasClue(s, k) {
  const c = s.vars?.ferry?.clues || {};
  if (k === 'swallow') return sawSwallow(s) || c.book != null;
  return c[k] != null;
}

/** The ones you have. */
export const cluesOf = (s) => FERRY_CLUES.filter((k) => hasClue(s, k));

/** Set one down (the day it was come by). */
export function gainClue(s, k) {
  const f = (s.vars.ferry ||= { clues: {}, told: null });
  f.clues ||= {};
  if (f.clues[k] == null) f.clues[k] = s.day;
}

/** Has he told you who he is? */
export const ferryTold = (s) => s.vars?.ferry?.told != null;

/** With three, the next time you are on his boat, he says it himself. */
export const TELLS_AT = 3;
/** Should this ride be the one? */
export const ferryTells = (s) => !ferryTold(s) && cluesOf(s).length >= TELLS_AT;
/** May you ask him straight out (any one of them seen)? */
export const mayAsk = (s) => !ferryTold(s) && cluesOf(s).length >= 1;

// ── 甲子七夕 ──

/** 天元三千零六十年七月初七. */
export const JIAZI_DAY = dayAt(48, 7, 7);
/** It begins at dusk on its day; the first time it stopped at dawn. */
export const JIAZI_DUSK = 19;

// (3.1) the times after the first: n = 0 is 三〇六〇, 1 三一二〇, and so on
const SIXTY_YEARS = 60 * DAYS_PER_YEAR;
/** How long each lasts, in hours: a night; till noon; a day and a night; then half a day more each time — three days at the most. */
const LASTS = [10, 16];
const LONGEST = 72;

/** The day the n-th begins. */
export const jiaziDay = (n) => JIAZI_DAY + n * SIXTY_YEARS;
/** How many hours it lasts. */
export const jiaziHours = (n) => LASTS[n] ?? Math.min(LONGEST, 24 + 12 * (n - 2));

/** Is it under way? { n, gone (hours since it began), left (hours until it stops) }; null: no. */
export function jiaziNow(s, day = s.day, tod = s.tod ?? 12) {
  const n = Math.floor((day - JIAZI_DAY) / SIXTY_YEARS);
  if (n < 0) return null;
  const gone = (day - jiaziDay(n)) * 24 + tod - JIAZI_DUSK;
  const left = jiaziHours(n) - gone;
  return gone >= 0 && left > 0 ? { n, gone, left } : null;
}

/** The last one to have come (its day reached); -1: none yet. */
export const lastJiazi = (s) => Math.max(-1, Math.floor((s.day - JIAZI_DAY) / SIXTY_YEARS));
/** The next to come, or the one whose day it is. */
export const nextJiazi = (s) => Math.max(0, Math.ceil((s.day - JIAZI_DAY) / SIXTY_YEARS));
/** The day the n-th stops on. */
export const jiaziStops = (n) => jiaziDay(n) + Math.floor((JIAZI_DUSK + jiaziHours(n)) / 24);
/** How many have come and gone. */
const doneJiazi = (s) => lastJiazi(s) + (jiaziNow(s) || s.day === jiaziDay(lastJiazi(s)) ? 0 : 1);

/** How long the n-th lasts, in words. */
const LONG = ['一夜', '一夜又半天', '一天一夜', '兩夜一天', '兩天兩夜', '三夜兩天', '三天三夜'];
/** Every one that is over, as they write it down: 「三千一百二十年，一夜又半天」 (from the seventh on they are all alike: only the first of those). */
export const jiaziList = (s) => LONG.slice(0, doneJiazi(s)).map((long, n) => `${cnWhole(dateOf(jiaziDay(n)).year)}年，${long}`);
/** …and has there been more of the same after the last on the list? */
export const jiaziMore = (s) => doneJiazi(s) > LONG.length;

/** Is it that night now (or, the later ones, the day after)? */
export const jiaziNight = (s, day = s.day, tod = s.tod ?? 12) => !!jiaziNow(s, day, tod);

/** Is the river running backwards (on the maps the river runs through: 東荒, 中州, 望潮一帶 — the painters ask)? */
export const riverBackwards = (s) => jiaziNight(s);

/** The shores of the river where it is seen that night: the ferry on either bank, the sandbar, the river's mouth. */
export const JIAZI_SHORES = {
  crane_ferry: '白鶴渡',
  heguidu: '鶴歸渡',
  river_isle: '江心洲',
  jiangkou: '江口',
};

/** What you saw of the n-th (null: nothing; the first is kept as it always was). */
export const jiaziSeen = (s, n) => (n ? s.vars?.jiazi?.later?.[n] || null : s.vars?.jiazi?.seen ? s.vars.jiazi : null);

/** Standing on a shore of the river while it lasts, and not yet seen it: the card for it (content/events/ferryman.js, jiazi.js); null: no. */
export function jiaziWants(s) {
  const w = s.world;
  if (!w || w.fly || w.swim || !JIAZI_SHORES[w.region ?? s.player?.loc]) return null;
  const J = jiaziNow(s);
  if (!J || jiaziSeen(s, J.n)) return null;
  return J.n ? 'jz_again' : 'jz_river';
}

/** Hours from now till it stops (sat through on the shore). */
export const hoursToJiaziDawn = (s) => jiaziNow(s)?.left ?? 0;

/** The ferryman by his boat in the street (the maps' extras), while it lasts: on his feet, looking west, and nothing to say. */
export const lookingWest = (s) => (jiaziNow(s) ? { act: 'stand', face: -1, calls: [], chat: ['老船夫站著，望著西邊。你說的話，他沒有聽見。'] } : { act: 'sit' });

/** People come to look, the second time and the third; after that they know better, and are gone to higher ground. */
export function jiaziCrowd(s) {
  const J = jiaziNow(s);
  return !!J && (J.n === 1 || J.n === 2);
}
