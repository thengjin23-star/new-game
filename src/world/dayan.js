// (3.1) 大衍的下場 (docs/3.1重抄做法.md 四), the light half: which day it is, how it went, whether the palace stands empty or
// lives its one day over, what has become of the last emperor. It imports only the calendar, so the maps, the streets and
// the board can ask it. What happens: palace.js; the cards: content/events/dayan.js.
//
// For three thousand years its emperors have read out what the copies of the 命簿 had for them. Where the finger went:
//   'mute'  destroyed, sealed back, or thrown into 歸墟: no new ink; the copies run out, and he sits there with nothing to say
//   'lost'  on you still: they have looked for it so long that nobody knows any more whom they are looking for; they go home
//   'same'  theirs: he writes two words for himself, 萬歲, and the palace lives that day again, and again, till somebody
//           washes them off
//
// s.vars.dayan = {
//   from (put off, for a save that came to it long after: not before this day),
//   said: [what has gone round of it already],
//   how, day (settled on that day, by where the finger was then),
//   free (same: the day the two words were washed off),
//   hall (the day you first saw the hall after it), wei (what 衛長庚 has told you of it: 1, and 2 once they were free) }
// and the flags dy_met (you met him, that morning), dy_owes (three 文), dy_sat, dy_crown_off, dy_sparrow, dy_meant, dy_found.

import { DAYS_PER_YEAR, START_YEAR, dateOf, dayAt } from '../core/calendar.js';

/** 天元三千一百五十年三月初一, a day of great court. The copies kept in the palace end the day before. */
export const DAYAN_DAY = dayAt(138, 3, 1);
/** The finger seen to so late that it would fall sooner than this many days after: the next 三月初一 but one. */
const REST = 150;
/** On you: they look for so many years before nobody knows any more whom for. */
const SOUGHT = 100;
/** Theirs: they have a ring to draw round 望潮城 first (海上的血月, night.js SEA); while nobody knows yet when, it is at least so far off. */
const RING = 450;
/** He gets up and goes in the middle of the morning; that day they are in the streets till dark. */
export const WALKS = 9;
const DARK = 20;
/** Washed off, it takes them a month to find their shoes; then they go home. */
export const LEAVES = 30;

/** The first 三月初一 on or after a day. */
function courtFrom(day) {
  const y = dateOf(day).year - START_YEAR;
  const d = dayAt(y, 3, 1);
  return d >= day ? d : dayAt(y + 1, 3, 1);
}

/** The day it is on, in this life (null: the finger hangs over its pool still, and somebody dips a brush in what it drips). */
export function dayanDay(s) {
  const d = s.vars?.dayan;
  if (d?.day != null) return d.day;
  if (!s.flags?.finger_done) return null;
  const done = s.vars.finger_day ?? 0;
  const how = dayanHow(s);
  return courtFrom(
    Math.max(
      DAYAN_DAY,
      d?.from ?? 0,
      done + (how === 'lost' ? SOUGHT * DAYS_PER_YEAR : REST),
      how === 'same' ? (s.vars.seaNightDay ?? s.day + RING) + REST : 0,
    ),
  );
}

/** How it would go, as things stand. */
export const dayanHow = (s) => (s.flags.finger_court ? 'same' : s.flags.finger_taken && !s.flags.finger_thrown ? 'lost' : 'mute');

/** Once it has come (null: not yet). */
export const dayanOf = (s) => (s.vars?.dayan?.day != null ? s.vars.dayan : null);

/** How it went, by the way there: 'ash', 'sealed', 'thrown' (mute); 'lost'; 'same', and 'free' once it was washed off. Null: not yet. */
export function endWay(s) {
  const d = dayanOf(s);
  if (!d) return null;
  if (d.how === 'same') return d.free != null ? 'free' : 'same';
  if (d.how === 'lost') return 'lost';
  return s.flags.finger_destroyed ? 'ash' : s.flags.finger_sealed ? 'sealed' : 'thrown';
}
/** For how many years they had looked for it, by then (at least one). */
export const soughtFor = (s) => Math.max(1, Math.round((dayanDay(s) - (s.vars.finger_day ?? dayanDay(s))) / DAYS_PER_YEAR));

/** The day the palace was left (null: they are in it). */
export function leftDay(s) {
  const d = dayanOf(s);
  if (!d) return null;
  return d.how !== 'same' ? d.day : d.free != null ? d.free + LEAVES : null;
}

/** Is there nobody in the palace any more? (On the day itself: from the middle of the morning.) */
export function palaceEmpty(s) {
  const L = leftDay(s);
  return L != null && (s.day > L || (s.day === L && (s.tod ?? 12) >= WALKS));
}
/** For how many years there has been nobody (0 … ; -1: there is). */
export const emptyYears = (s) => (palaceEmpty(s) ? (s.day - leftDay(s)) / DAYS_PER_YEAR : -1);

/** Do they live that one day over, in there? */
export function sameDay(s) {
  const d = dayanOf(s);
  return !!d && d.how === 'same' && d.free == null;
}
/** Free of it, and still in there: the month before they go. */
export const freed = (s) => dayanOf(s)?.free != null && !palaceEmpty(s);

/**
 * Nobody comes out of 欽天監 any more: it was closed when the finger was sealed back (content/events/finale.js), or it is shut
 * up in the one day, or they have all gone home.
 */
export const officeShut = (s) => !!s.flags?.qintian_disbanded || sameDay(s) || palaceEmpty(s);

/** How long that one day has lasted (till now, or till it was washed off), in days. */
export function dayLasted(s) {
  const d = dayanOf(s);
  return d?.how === 'same' ? (d.free ?? s.day) - d.day : 0;
}

/** Standing in the city that morning, or up by the palace: what comes down the stair (once); null: nothing. */
export function dayanWants(s) {
  const d = dayanOf(s);
  const w = s.world;
  if (!d || d.how === 'same' || s.day !== d.day || s.tod < WALKS || s.tod >= DARK) return null;
  if (!w || w.fly || w.map !== 'tianyan' || !['waicheng', 'huangcheng', 'qintianjian'].includes(w.region)) return null;
  const id = d.how === 'mute' ? 'dy_walk' : 'dy_leave';
  return s.seen?.[id] ? null : id;
}

// ── the last of them ──

/** Where he gets to: [the place, how many days after the palace was left he is there, and until how many years after it]. He is about thirty when he goes. */
const PLACE = {
  mute: ['field', DAYS_PER_YEAR, 37],
  lost: ['gate', 0, 40],
  same: ['sea', 10, 36],
};
/** From here on he looks old, and says so. */
const OLD = 25;

/** Where he lives now, and for how many years he has been about his own business; null: nowhere (yet, or any more). */
export function lastEmperor(s) {
  const L = leftDay(s);
  if (L == null || !palaceEmpty(s)) return null;
  const [at, after, years] = PLACE[dayanOf(s).how];
  const on = (s.day - L) / DAYS_PER_YEAR;
  return s.day >= L + after && on < years ? { at, years: on, old: on >= OLD } : null;
}
/** (Gone for good: not only not there yet.) */
export function emperorGone(s) {
  const L = leftDay(s);
  return L != null && (s.day - L) / DAYS_PER_YEAR >= PLACE[dayanOf(s).how][2];
}

/** Somebody mends umbrellas in the gateway: he does (lost), from the next year on; else anybody, some ten years later. */
export const menderThere = (s) => (dayanOf(s)?.how === 'lost' ? emptyYears(s) >= 1 : emptyYears(s) >= 10);
/**
 * Who sits in the gateway (午門): 'sits', he, that first year, with nothing in his hands; 'mends', he with his umbrellas;
 * 'after', whoever has them from him; 'anybody'; null: nobody.
 */
export const gateSitter = (s) =>
  lastEmperor(s)?.at === 'gate' ? (menderThere(s) ? 'mends' : 'sits') : dayanOf(s)?.how === 'lost' && emperorGone(s) ? 'after' : menderThere(s) ? 'anybody' : null;

/** How he looks (scenery.js SCENE_LOOKS): with his crown on still, or bare-headed; dressed for the field; in patches; and, in time, white-haired. */
export function lastLook(s) {
  const he = lastEmperor(s);
  if (!he || (he.at === 'gate' && !menderThere(s))) return 'last_emperor';
  const look = he.at === 'field' ? 'last_farmer' : he.at === 'gate' ? 'last_mender' : s.flags?.dy_crown_off ? 'last_seer' : 'last_crowned';
  return he.old ? `${look}_old` : look;
}

// ── the search ──

/** The notice on the 京兆府's wall: from the year after the finger went down the mountain on you, as long as it is on you and they are there to look. */
export const sought = (s) => !!s.flags?.finger_taken && !s.flags.finger_thrown && s.vars?.finger_day != null && s.day >= s.vars.finger_day + DAYS_PER_YEAR && !dayanOf(s);
/** The last of the notices goes up all the same, for so many years after; and then the wall is bare. */
export const lastNotice = (s) => dayanOf(s)?.how === 'lost' && palaceEmpty(s) && !s.flags.dy_found && emptyYears(s) < 10;

// ── who stands where ──

/** For somebody who keeps an eye on it (the streets, once a day): how the palace stands, in a word. */
export const palaceNow = (s) => (palaceEmpty(s) ? 'empty' : sameDay(s) ? 'same' : freed(s) ? 'freed' : 'as ever');
/** One of several things, by how the palace stands: { usual, same, freed, empty }; what is not given is as usual. (s) => …: worked out. */
export const byPalace = (of) => (s) => {
  const t = of[{ empty: 'empty', same: 'same', freed: 'freed' }[palaceNow(s)]] ?? of.usual;
  return typeof t === 'function' ? t(s) : t;
};

/** The guards at the foot of the stair and before the hall: not over an empty palace, not while they are all out after you. */
export const guardsStand = (s) => !palaceEmpty(s) && !s.flags?.hc_wanted && !(s.flags?.hc_in && !s.flags.huangcheng_pass);
/** Once the finger was destroyed every other one of them was gone in the morning. */
export const everyOther = (s) => !!s.flags?.finger_destroyed;
