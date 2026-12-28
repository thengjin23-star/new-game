// (3.1) 胡三娘's 雷劫 (docs/3.1重抄做法.md 四), the light half: which day it is on, whether it is that night now, where she is,
// what became of her. It imports only the calendar, so the maps and the sky can ask it. What happens: foxjie.js; standing
// by her: foxfight.js; the cards: content/events/foxjie.js.
//
// s.vars.hujie = {
//   day, late (put off, for a save that came to it late), back (she had run, and came back for it),
//   told: 'visit' | 'note', note (left on your table), woke,
//   pill, wood (true; 'burnt' once struck), meal: what you brought her,
//   put (you said 「等一下」), on (under way: begun again if the game was closed in the middle),
//   caught, lost, led (bolts you took; that lost sight of her; that you led away), at (how many had come down when it ended),
//   end: 'won' | 'lost' | 'none', how: 'you' | 'fell' | 'left' | 'watched' | 'away' | 'unmet' | 'enemy' | 'torn', over, overAt,
//   fed, fedDay, sat (the white fox), talked }
// and the flags hu_whole (through it), hu_fox (a white fox again).

import { dayAt } from '../core/calendar.js';

export const HU = 'hu_sanniang';
/** 天元三千一百一十二年九月初九 (「再修行一百年，渡雷劫。」). */
export const HU_DAY = dayAt(100, 9, 9);
/** From dark on its day to first light on the next. */
export const HU_DUSK = 19;
export const HU_DAWN = 5;
/** The clouds gather over 東荒 from the afternoon on. */
const GATHERS = 16;
/** Where she sits that night: out on the open grass before the shrine. */
export const HU_AT = [3090, 3130];

export const huState = (s) => s.vars?.hujie || null;
/** Her day, in this life (put off for a save that came to it late: foxjie.js runFox). */
export const huDay = (s) => s.vars?.hujie?.day ?? HU_DAY;
/** Over, one way or another? */
export const huOver = (s) => !!s.vars?.hujie?.end;
/** Through it, and in a body that lasts. */
export const huWhole = (s) => !!s.flags?.hu_whole;
/** A white fox again, that does not know you. */
export const huFox = (s) => !!s.flags?.hu_fox;

/** Sold to the hunters, or gone for with a weapon in your hand, and not made up with since: she is not to be found, not by you. */
export function foxShuns(s) {
  const f = s.flags || {};
  return !!(f.fox_betrayed || f.fox_attacked) && (s.npcs?.[HU]?.favor || 0) < 0;
}

/** Is it that night now, and still to come (or under way)? */
export function foxNight(s, day = s.day, tod = s.tod ?? 12) {
  const H = huState(s);
  if (!H || H.end) return false;
  return (day === H.day && tod >= HU_DUSK) || (day === H.day + 1 && tod < HU_DAWN);
}

/** Has it gone by, with nobody having said how it went? */
export function foxPast(s) {
  const H = huState(s);
  if (!H || H.end) return false;
  return s.day > H.day + 1 || (s.day === H.day + 1 && (s.tod ?? 12) >= HU_DAWN);
}

/** Is she sitting out there now, waiting for it? */
export const foxSits = (s) => foxNight(s) && !!s.npcs?.[HU]?.alive && s.npcs[HU].loc === 'fox_shrine' && !foxShuns(s);

/** The storm over 東荒: from the afternoon of that day until it is over (hour: counted from the first morning, world/weather.js). */
export function foxStorm(s, hour) {
  const H = huState(s);
  if (!H) return false;
  return hour >= H.day * 24 + GATHERS && hour < (H.overAt ?? (H.day + 1) * 24 + HU_DAWN);
}
