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

import { dayAt } from '../core/calendar.js';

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
/** From dusk on its day to dawn the next. */
export const JIAZI_DUSK = 19;
export const JIAZI_DAWN = 5;

/** Is it that night now? */
export function jiaziNight(s, day = s.day, tod = s.tod ?? 12) {
  return (day === JIAZI_DAY && tod >= JIAZI_DUSK) || (day === JIAZI_DAY + 1 && tod < JIAZI_DAWN);
}

/** Is the river running backwards (on the maps the river runs through: 東荒, 中州, 望潮一帶 — the painters ask)? */
export const riverBackwards = (s) => jiaziNight(s);

/** The shores of the river where it is seen that night: the ferry on either bank, the sandbar, the river's mouth. */
export const JIAZI_SHORES = {
  crane_ferry: '白鶴渡',
  heguidu: '鶴歸渡',
  river_isle: '江心洲',
  jiangkou: '江口',
};

/** Standing on a shore of the river that night, and not yet seen it (content/events/ferryman.js jz_river)? */
export function jiaziWants(s) {
  const w = s.world;
  if (!w || w.fly || w.swim || !jiaziNight(s)) return false;
  if (s.vars?.jiazi?.seen) return false;
  return !!JIAZI_SHORES[w.region ?? s.player?.loc];
}

/** Hours from now to that night's dawn (sat through on the shore). */
export function hoursToJiaziDawn(s) {
  const tod = s.tod ?? 12;
  return tod >= JIAZI_DUSK ? 24 - tod + JIAZI_DAWN : Math.max(0, JIAZI_DAWN - tod);
}
