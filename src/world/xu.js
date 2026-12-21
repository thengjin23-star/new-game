// 歸墟 (2.3「歸墟」, docs/2.3歸墟做法.md 一): going down. The ferryman, once he has told you who he is (world/ferryman.js),
// takes you down on his boat from any of his piers — 「最後一趟。」 — down the river, out to sea, and in one night over
// 歸墟's rim and down to 墟底 (world/maps/guixu.js), where his boat waits where it came down: whenever you will, you
// are on it and away. Coming back up he puts in at the reef further in (2.3: 玄微), and then at the pier you boarded
// at; he has a river to keep. After the first time 歸墟 knows you: from the rim's edge you go down yourself, and walk
// back up the water.
//
// s.vars.xu: { down: the day you first went down (null: never), up: the day you first came back up (歸墟 knows you),
// trips: how many times down, from: the pier you boarded his boat at this time (null: you came down yourself), boat:
// his boat waiting at 墟底, beat: the day you first brought 墨色的你 down (null: not yet), beats: how many times }.
// (2.3 Q4) How your page ends down there (world/page.js endPage): reach out to it and it is yours again (keep); bring
// it down, and walk into the last of the 天河's water (wash); or, the finger with you, write a line yourself with it
// (write). And the finger, thrown in where the water runs out. On land, at 墨 9, another you at night (s.vars.inkDouble).
// (2.3 Q5) At the reef on the way back up, 玄微's body: climb up to him (s.vars.xu.climb: the day, this life), and the
// ninth page is in his hand — or, taken in a life before, his hand is empty. The nine found, and it remembers all of
// it: 「你恨我嗎？」(world/system.js answerHim) — there, or wherever you are once it can.

import { pageEnd, pageOf, inkOf, endPage, atSea } from './page.js';
import { fightPower } from '../core/cultivation.js';
import { rand } from '../core/rng.js';
import { schedule, isScheduled } from '../core/schedule.js';
import { rumor } from './rumors.js';
import { wholeDue } from './system.js';
import { NINTH } from '../content/fragments.js';
import { XU_BOAT, XU_END } from './maps/guixu.js';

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

/** Brought down, your page not yet settled: it lies at the deepest place, ink, till you say what becomes of the page. */
export const inkSelfDown = (s) => xuOf(s)?.beat != null && !pageEnd(s);
/** Standing at the deepest place, waiting for you. */
export const inkSelfUp = (s) => inkSelfThere(s) && !inkSelfDown(s);

/** Its 戰力: yours, as a fight measures you (before what wounds take off), by the ink on your page. */
export function inkSelfPower(s) {
  return Math.round(Math.max(4, fightPower(s)) * inkSelfEdge(inkOf(s)));
}

/** How far about the deepest place the water turns, once it has begun to (world/combat.js whirl). */
export const WHIRL_R = 300;
/** Back at the boat — or the water going up, beside it: out of its reach (the fight is over: you got away). */
export const SAFE_R = 90;
/** It does not leave the deepest place: no further out from it than this (so a fight never runs on to the boat by itself). */
export const TETHER_R = 330;

/**
 * The words on your page, as it would say them (docs/2.3歸墟做法.md 二): the lines you went along with, the old voice's
 * gifts you took, a face taken, the finger at your wrist, the ink of that night. (None gone along with: none.)
 */
export function pageWords(s) {
  const f = s.flags || {};
  const v = s.vars || {};
  const did = (id) => !!pageOf(s)?.lines?.some((L) => L.id === id && L.how === 'follow');
  const lines = [];
  if (did('manual')) lines.push('「那部功法，是寫給我的。你翻開第一頁的時候，我就在了。」');
  if (did('match') || f.match_won) lines.push('「三年之約那一天，所有人都在看。他們看的，是我。」');
  if (did('contest') || f.contest_won) lines.push('「大比的台子上，站著的是我。你只是穿著我的衣裳。」');
  if (did('secret')) lines.push('「秘境裡那件東西，擺在那裡等的，是我。」');
  if (did('rival')) lines.push('「宿敵那一行，寫的是一輩子。你打的每一場，都是替我打的。」');
  if (did('ying') || f.ying_fate) lines.push('「結嬰那一天，天降異象。那異象，是為我降的。」');
  if (did('disciple')) lines.push('「那孩子叫你師父。他叫的，是我。」');
  if (v.voice?.took?.length) lines.push('「那個聲音給的，你都收下了。收下的，都是我。」');
  if (f.duoshe_done) lines.push(`「你這張臉，是${v.duoshe?.name || '別人'}的。你看——我也戴得上。」`);
  if (f.finger_taken && !f.finger_thrown) lines.push('「你帶走了那根手指。你手腕上那一點紅，就是我。」');
  if (f.night_ink_full) lines.push('「血月那一夜，那一筆落在你身上。從那一夜起，我就在了。」');
  return lines;
}

/**
 * What it says (docs/2.3歸墟做法.md 二): the words on your page — and last, what it is. cry: as it comes; at: half gone
 * (the water about it turning); last: a quarter, and a rage.
 */
export function inkWords(s) {
  const lines = pageWords(s);
  // (nothing you went along with: still, the page has your name on it)
  if (!lines.length) lines.push('「你一行也沒有照著走。」它的聲音很淡，像隔著一層水。', '「可你那一頁上，還是有字。有字，就有我。」');
  if (lines.length < 2) lines.push('「你以為不照著走，那些字就不是你的了？」');
  return { cry: `墨色的你：${lines[0]}`, at: `墨色的你：${lines[1]}`, last: '墨色的你：「我才是你該成為的樣子。」' };
}

/**
 * The fight at the deepest place (content/events/xu.js xd_end; world/combat.js beginStory): you, in ink, holding what
 * you hold, of your own realm (no realm's weight either way: 「底下的東西，不看你是什麼境界。」), saying your page;
 * half gone, the water about the deepest place turns; back at the boat, you are out of its reach.
 */
export function inkSelfFight(s) {
  const say = inkWords(s);
  return {
    foes: [['moxin', 1, { tier: s.player.realm }]],
    title: '墨色的你',
    phantom: true,
    mirror: true,
    rt: {
      cry: say.cry,
      tether: [XU_END[0], XU_END[1], TETHER_R],
      gone: '墨色的你跪了下去——它的膝蓋化開了，化成了墨。',
      phases: [
        { at: 0.5, moves: ['blink', 'moxin_shades', 'slash', 'bloodfan'], whirl: true, line: say.at },
        { at: 0.25, enrage: true, line: say.last },
      ],
    },
    whirl: { at: [...XU_END], r: WHIRL_R },
    safe: [[XU_BOAT[0], XU_BOAT[1], SAFE_R]],
  };
}

/** Brought down: it lies there, ink — and is still lying there the next time down, till your page is settled. */
export function inkSelfBeaten(s) {
  const X = xuState(s);
  X.beat ??= s.day;
  X.beats = (X.beats || 0) + 1;
}

// ── (2.3 Q5) the reef further in: 玄微 (docs/2.3歸墟做法.md 四) ──

/** The ninth page still in his hand: not yours yet, in this life or one before. */
export const ninthHere = (s) => !(s.sys?.frags || []).includes(NINTH);
/** Up on the reef beside him, this life. */
export const climbedReef = (s) => xuOf(s)?.climb != null;

/** Up on the reef. Returns what you find: 'page' (in his hand, and yours now), 'empty' (taken in a life before), 'again'. */
export function climbReef(s) {
  const X = xuState(s);
  const first = X.climb == null;
  X.climb ??= s.day;
  if (!first) return 'again';
  return ninthHere(s) ? 'page' : 'empty';
}

/** He can ask now: all of it remembered, and you have been up on the reef beside him this life. */
export const askDue = (s) => wholeDue(s) && climbedReef(s);

/** (daily: world/arcs.js) Once he can ask and has not at the reef: wherever you are, when nothing else is going on. */
export function askDays(s) {
  if (askDue(s) && !isScheduled(s, 'sys_whole') && s.pending?.id !== 'xu_reef') schedule(s, 'sys_whole', 0, 1, { expire: 3600 });
}

// ── (2.3 Q4) how your page ends, at the bottom (docs/2.3歸墟做法.md 三) ──

/** The finger with you, still (taken off the peak, not yet thrown in down here). */
export const fingerWith = (s) => !!s.flags?.finger_taken && !s.flags?.finger_thrown;
/** Thrown in where the water runs out: any time at 墟底, the finger with you (and its matter on the peak settled). */
export const canThrow = (s) => fingerWith(s) && !!s.flags?.finger_done;
/** Written with it, a line of your own: the finger with you, and 墨色的你 brought down (lying there, ink). */
export const canWrite = (s) => fingerWith(s) && !!s.flags?.finger_done && inkSelfDown(s);
/** 蘇清瑤's page, for a line: she lives, and has looked at her own page (no next one: content/events/page.js su_nopage). */
export const suPageOpen = (s) => !!s.npcs?.su_qingyao?.alive && !!s.flags?.su_nopage_seen;
/** Washed out: 墨色的你 brought down, into the last of the 天河's water. */
export const canWash = (s) => inkSelfDown(s);

/** Keep it: reach out to it (standing, or lying there as ink), and it goes back into you. */
export function keepPage(s) {
  return endPage(s, 'keep');
}

/** Wash it out, in the last of the 天河's water. */
export function washPage(s) {
  return endPage(s, 'wash');
}

/**
 * A line of your own, written with the finger dipped in 墟底's ink: on your own page (「一介散修。」— closed to the hand)
 * or on 蘇清瑤's (her next page; yours kept as it was). Once: after it, the red at the finger's tip is dry.
 */
export function writePage(s, who) {
  if (!endPage(s, 'write', { who: who === 'su' ? 'su' : 'self' })) return false;
  s.flags.finger_dry = true;
  if (who === 'su') s.flags.su_next_page = true;
  return true;
}

/** The finger thrown in where the water runs out: the red at your wrist goes; the hand will never have it back. */
export function throwFinger(s) {
  if (!canThrow(s)) return false;
  s.flags.finger_thrown = true;
  xuState(s).thrown = s.day;
  return true;
}

// ── (2.3 Q4) 墨到 9: on land, at night, another you (docs/2.3歸墟做法.md 二.5) ──

/** From this much ink on your page. */
export const INK_DOUBLE = 9;
/** The first time, some days after the ink comes to it (or a save already there is loaded); after that, a month or two between. */
export const DOUBLE_FIRST = [3, 10];
export const DOUBLE_GAP = [30, 60];
/** How long it stands there, once seen (game hours): it can be walked up to so long. */
export const DOUBLE_STAYS = 3;
/**
 * How strong, against your own 戰力: as strong as you (so the system reads it: 勢均力敵) — and weaker than the one at
 * 歸墟's bottom (INK_SELF_TOP at 墨 9, a boss's body, and what it does half gone). Its body and its blows are a share over
 * a match of yours (content/foes.js moxin_night): a small fight, one who only stands and strikes comes out of it with
 * half or more left.
 */
export const DOUBLE_EDGE = 1;

/** { next: the day it may next be seen, up: till when (in hours) it stands where it was seen, seen, met, beat }. */
export const doubleOf = (s) => s.vars?.inkDouble || null;
const hoursNow = (s) => s.day * 24 + (s.tod ?? 12);
const isNight = (s) => (s.tod ?? 12) >= 19.5 || (s.tod ?? 12) < 5;
const between = (s, [a, b]) => a + Math.floor(rand(s) * (b - a + 1));

/** Is your page there yet (墨 9, and not settled)? */
export const doubleInk = (s) => inkOf(s) >= INK_DOUBLE && !pageEnd(s);

/** (each day) The ink come to 9: the first time it may be seen. */
export function doubleDays(s) {
  if (!doubleInk(s)) return;
  s.vars.inkDouble ||= { next: null, up: 0, seen: 0, met: 0, beat: 0 };
  const D = s.vars.inkDouble;
  if (D.next == null) D.next = s.day + between(s, DOUBLE_FIRST);
}

/** Out there now, to be seen (or still standing where it was): on land, at night, its day come. */
export function doubleUp(s) {
  const D = doubleOf(s);
  // (not on the sea, where ink does not hold; nor down at 歸墟, where the one that is yours stands already)
  if (!D || !doubleInk(s) || atSea(s) || s.world?.map === 'guixu' || !isNight(s)) return false;
  return hoursNow(s) < (D.up || 0) || (D.next != null && s.day >= D.next);
}

/** Seen, far off (world/director.js: its scene set out): it stands there a while; the next time, a month or two on. */
export function doubleSeen(s) {
  const D = doubleOf(s);
  if (!D) return;
  D.seen += 1;
  D.up = hoursNow(s) + DOUBLE_STAYS;
  D.next = s.day + between(s, DOUBLE_GAP);
}

/** Walked up to: it says its line, and goes. The first time, word of it gets about. */
export function doubleMet(s) {
  const D = doubleOf(s);
  if (!D) return;
  D.met += 1;
  D.up = 0;
  // (come on it without seeing it first — no ground to set it out on: the next time is a month or two on all the same)
  if (D.next == null || D.next <= s.day) D.next = s.day + between(s, DOUBLE_GAP);
  if (D.met === 1) rumor(s, '有人在夜裡看見兩個一模一樣的人。', 'world');
}

/** Its 戰力: yours, as a fight measures you. */
export function doublePower(s) {
  return Math.round(Math.max(4, fightPower(s)) * DOUBLE_EDGE);
}

/** What it says: a line off your page, in your voice. */
export function doubleWords(s) {
  const lines = pageWords(s);
  // (nothing gone along with: still, the page has your name on it — as the one at the bottom says)
  if (!lines.length) return '「你一行也沒有照著走。可你那一頁上，還是有字。有字，就有我。」';
  return lines[Math.floor(rand(s) * lines.length)];
}

/**
 * Going at it (a small fight: weaker than the one at the bottom, no water turning; you can run — it does not follow
 * far). Brought down, it goes up in ink, and comes again.
 */
export function doubleFight(s, say) {
  return {
    foes: [['moxin_night', 1, { tier: s.player.realm }]],
    title: '另一個你',
    phantom: true,
    mirror: true,
    rt: { cry: `另一個你：${say}`, gone: '另一個你散了，散成一陣墨色的煙。' },
  };
}

/** Brought down: it will come again. */
export function doubleBeaten(s) {
  const D = doubleOf(s);
  if (D) D.beat += 1;
}

