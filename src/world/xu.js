// 歸墟 (2.3「歸墟」, docs/2.3歸墟做法.md 一): going down. The ferryman, once he has told you who he is (world/ferryman.js),
// takes you down on his boat from any of his piers — 「最後一趟。」 — down the river, out to sea, and in one night over
// 歸墟's rim and down to 墟底 (world/maps/guixu.js), where his boat waits where it came down: whenever you will, you
// are on it and away. Coming back up he puts in at the reef further in (2.3: 玄微), and then at the pier you boarded
// at; he has a river to keep. After the first time 歸墟 knows you: from the rim's edge you go down yourself, and walk
// back up the water.
//
// s.vars.xu: { down: the day you first went down (null: never), up: the day you first came back up (歸墟 knows you),
// trips: how many times down, from: the pier you boarded his boat at this time (null: you came down yourself), boat:
// his boat waiting at 墟底 }. (Q3–Q5 add what happens at the bottom.)

import { pageEnd } from './page.js';

/** His piers (content/events/ferry.js, zhongzhou.js, wuhai.js), as he names them. */
export const XU_PIERS = { crane_ferry: '白鶴渡', heguidu: '鶴歸渡', jiangkou: '江口' };
/** The way down from each, and back up to it (world/atlas.js CROSSINGS). */
export const XU_DOWN = { crane_ferry: 'xu_down_crane', heguidu: 'xu_down_hg', jiangkou: 'xu_down_jk' };
export const XU_UP = { crane_ferry: 'xu_up_crane', heguidu: 'xu_up_hg', jiangkou: 'xu_up_jk' };

/** What there is of it (null: never been down). */
export const xuOf = (s) => s.vars?.xu || null;
/** Have you been down? */
export const xuDown = (s) => xuOf(s)?.down != null;
/** 歸墟 knows you (down, and back up): you go down yourself from the rim's edge, and walk back up the water. */
export const xuKnows = (s) => xuOf(s)?.up != null;
/** His boat, waiting at 墟底 where it came down. */
export const boatWaits = (s) => !!xuOf(s)?.boat;
/** In 墟底 now? */
export const inXudi = (s) => s.world?.map === 'guixu' && (s.world.region || s.player?.loc) === 'gx_xudi';

function xuState(s) {
  s.vars.xu ||= { down: null, up: null, trips: 0, from: null, boat: false };
  return s.vars.xu;
}

// ── 墨色的你 (docs/2.3歸墟做法.md 二) ──

/** As strong as the 心魔 of 結嬰 (world/combat.js XINMO_EDGE): what it comes to at 墨 9 and over. */
export const INK_SELF_TOP = 2.5;
/** At 墨 0–2: a faint shadow, weaker than you. */
export const INK_SELF_FAINT = 0.6;

/** Is there one down there? Your page has its words (the first stroke come), and is not yet settled one way or another. */
export const inkSelfThere = (s) => !!s.flags?.page_first && !pageEnd(s);

/** How strong it is, against your own 戰力: the more ink, the more like you, and the stronger. */
export function inkSelfEdge(ink) {
  if (ink <= 2) return INK_SELF_FAINT;
  return Math.min(INK_SELF_TOP, INK_SELF_FAINT + ((ink - 2) * (INK_SELF_TOP - INK_SELF_FAINT)) / 7);
}

/**
 * Going down: on his boat from one of his piers (returns the way over, world/atlas.js CROSSINGS), or yourself from the
 * rim's edge (pier null: returns null — the story moves you).
 */
export function goDown(s, pier = null) {
  const X = xuState(s);
  X.down ??= s.day;
  X.trips = (X.trips || 0) + 1;
  X.from = XU_DOWN[pier] ? pier : null;
  X.boat = !!X.from;
  return X.from ? XU_DOWN[X.from] : null;
}

/**
 * Coming back up: on his boat (returns the way over to the pier you boarded at), or on foot up the water to the rim
 * (walk: null — and his boat, if it waited, goes). Either way, 歸墟 knows you from now on.
 */
export function goUp(s, { walk = false } = {}) {
  const X = xuState(s);
  X.up ??= s.day;
  const way = !walk && X.boat && X.from ? XU_UP[X.from] : null;
  X.boat = false;
  X.from = null;
  return way;
}
