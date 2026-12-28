// (3.1) 胡三娘's 雷劫 (docs/3.1重抄做法.md 四): 「再修行一百年，渡雷劫。」 In the spring she tells you — or, if you do not come by, there
// is a note on your table. On the ninth of the ninth month nine bolts come down for her before the shrine. Whoever is there
// can stand by her (foxfight.js); with nobody there it goes as the book has it, and she does not get through. The days and
// what is asked everywhere: foxnight.js. The cards: content/events/foxjie.js.

import { START_YEAR, dateOf, dayAt } from '../core/calendar.js';
import { schedule } from '../core/schedule.js';
import { rand } from '../core/rng.js';
import { rumor } from './rumors.js';
import { wayOf } from './beats4.js';
import { HU, HU_AT, HU_DAY, foxNight, foxPast, foxShuns, foxSits, huState } from './foxnight.js';

export * from './foxnight.js';

// ── the bolts ──

/**
 * What comes down on her, one after another in three 重. w: what it takes of her (of ENDURE), roughly; mult: what it takes
 * of you (an eighth of your blood, before what you wear); crawl: how many seconds its ring takes to get to her; r: how wide;
 * after: how long after the one before it starts.
 */
export const BOLTS = [
  { round: 1, w: 6, mult: 1.4, crawl: 3.6, r: 44, after: 1.2 },
  { round: 1, w: 7, mult: 1.5, crawl: 3.6, r: 44, after: 5 },
  { round: 1, w: 8, mult: 1.7, crawl: 3.5, r: 44, after: 5 },
  { round: 2, w: 10, mult: 1.9, crawl: 3, r: 46, after: 6.6 },
  { round: 2, w: 11, mult: 2, crawl: 3, r: 46, after: 3.6 },
  { round: 2, w: 12, mult: 2.2, crawl: 2.9, r: 46, after: 3.6 },
  { round: 3, w: 14, mult: 2.4, crawl: 2.7, r: 48, after: 6.6 },
  { round: 3, w: 15, mult: 2.6, crawl: 2.7, r: 48, after: 1 },
  { round: 3, w: 19, mult: 3.4, crawl: 3.8, r: 78, after: 6.4 },
];
/** With a page more behind her line (your page went to 蘇清瑤: 'su'), two fewer — and what is left of it, heavier. */
const FEWER = { skip: [2, 5], w: 1.2, mult: 1.15 };

/** The bolts that come, for one whose own page ended that way (beats4.js wayOf). */
export function boltsOf(way) {
  if (way !== 'su') return BOLTS;
  return BOLTS.filter((b, k) => !FEWER.skip.includes(k)).map((b) => ({ ...b, w: b.w * FEWER.w, mult: b.mult * FEWER.mult }));
}

/** What she can take, all told; and how much more with a 定雷丹 in her. */
export const ENDURE = 100;
export const PILL = 10;
export const endureOf = (s) => ENDURE + (huState(s)?.pill ? PILL : 0);

/** What a bolt takes of her, as it falls (thunder is not even-handed). */
export const lossOf = (s, b) => b.w * (0.35 + 1.3 * rand(s));

/** The wood brought her is struck instead of her: one bolt of the last round, once. */
export function woodTakes(s, b) {
  const H = huState(s);
  if (H?.wood !== true || b.round !== 3) return false;
  H.wood = 'burnt';
  return true;
}

/** The rest of them come down on her with nobody beside her, from the k-th on: what is left of her (0: too much). */
export function fallRest(s, k = 0, left = endureOf(s)) {
  const all = boltsOf(wayOf(s));
  const H = huState(s);
  for (let i = k; i < all.length && left > 0; i++) {
    H.at = i + 1;
    if (!woodTakes(s, all[i])) left -= lossOf(s, all[i]);
  }
  return Math.max(0, left);
}

// ── the days ──

/** From the first of the third month she speaks of it; on the first of the fourth, if you have not been, the note. */
const SPRING = 188;
const NOTE = 158;
/** A save that comes to it with less than this many days to go: the thunder is late as well, by at least LEAD days. */
const LATEST = 90;
const LEAD = 150;

/** The next 九月初九, that day or later. */
function nextNinth(day) {
  const y = dateOf(day).year - START_YEAR;
  const d = dayAt(y, 9, 9);
  return d >= day ? d : dayAt(y + 1, 9, 9);
}

/** What is said of it afterwards, in the town and beyond. */
const WORD = {
  won: '狐仙廟前那塊空地燒焦了一大圈。去看過的人說，圈子中間那一塊，草還是綠的。',
  enemy: '九月初九夜裡，狐仙廟前落了九道雷。天亮以前，有人看見一個白衣女子從焦土裡走出來，往南去了，一次也沒有回頭。',
  lost: '九月初九夜裡，雷在狐仙廟前落了半夜，忽然停了。第二天有人去看，供桌上蹲著一隻白狐，看見人也不說話，只是看著。',
  torn: '九月初九夜裡，雷在狐仙廟頂上轉了半夜，一道也沒有落下來，像是找不到人。',
};

/** It is over: how it ended for her, and by what way. */
export function endFox(s, end, how) {
  const H = (s.vars.hujie ||= { day: s.day });
  const n = s.npcs[HU];
  Object.assign(H, { end, how, over: s.day, overAt: s.day * 24 + (s.tod ?? 12) });
  delete H.on;
  if (end === 'won' && how !== 'enemy') {
    s.flags.hu_whole = true;
    // (化形圓滿: what the thunder leaves of a 妖 that gets through it)
    // (whole: neither tail nor mole any more — art/wardrobe.js lookFor, art/portrait/sitters.js)
    n.whole = true;
    if (n.realm < 3) Object.assign(n, { realm: 3, stage: 0 });
  }
  if (end === 'lost') s.flags.hu_fox = true;
  if (how === 'enemy') n.loc = null;
  if (how !== 'torn' || n?.met) rumor(s, WORD[how] || WORD[end], 'arc', HU);
}

/** The night went by without you (or you went off in the middle of it). */
function settle(s) {
  const H = huState(s);
  const n = s.npcs[HU];
  if (H.on) endFox(s, fallRest(s, H.at || 0) > 0 ? 'won' : 'lost', 'left');
  else if (!n?.alive) endFox(s, 'none', 'torn');
  else if (foxShuns(s)) endFox(s, 'won', 'enemy');
  else endFox(s, 'lost', n.met ? 'away' : 'unmet');
}

/** Every day (arcs.js recurring). */
export function runFox(s) {
  let H = huState(s);
  if (H?.end || !s.npcs?.[HU]) return;
  if (!H) {
    if (s.day < HU_DAY - SPRING) return;
    H = s.vars.hujie = { day: HU_DAY };
    if (s.day > HU_DAY - LATEST) Object.assign(H, { day: nextNinth(s.day + LEAD), late: true });
  }
  if (foxPast(s)) return settle(s);
  const n = s.npcs[HU];
  if (!n.alive || foxShuns(s) || s.day < H.day - SPRING) return;
  // one who had to run from the shrine: back in it, for this
  if (n.loc == null) {
    n.loc = 'fox_shrine';
    H.back = true;
  }
  if (n.met && !H.told && !H.note && s.day >= H.day - NOTE && s.day < H.day) {
    H.note = true;
    schedule(s, 'hl_note', 0, 0, { expire: H.day - s.day });
  }
}

/** May she tell you herself, if you come by now? */
export function foxTells(s) {
  const H = huState(s);
  return !!H && !H.end && !H.told && s.day >= H.day - SPRING && !foxNight(s) && !foxPast(s) && !foxShuns(s);
}
/** Told, and still some days to go: she is there to be brought things. */
export function foxWaits(s) {
  const H = huState(s);
  return !!H?.told && !H.end && !foxNight(s) && !foxPast(s) && !foxShuns(s);
}

// ── that night ──

/** So near to where she sits, the card comes up. */
const NEAR = 260;

/** Come upon her that night (world/explore.js step): the card that opens, if any. */
export function foxWants(s) {
  const w = s.world;
  if (!foxNight(s) || !w || w.fly || w.swim || w.map !== 'donghuang') return null;
  const H = huState(s);
  const n = s.npcs?.[HU];
  if (H.on || H.put || !n?.alive || Math.hypot(w.x - HU_AT[0], w.y - HU_AT[1]) > NEAR) return null;
  if (foxShuns(s)) return 'hl_shun';
  return foxSits(s) ? 'hl_night' : null;
}

/** Still by her, once you have said you would be (foxfight.js)? */
const FIELD_R = 900;
export const byHer = (s) => s.world?.map === 'donghuang' && Math.hypot(s.world.x - HU_AT[0], s.world.y - HU_AT[1]) <= FIELD_R;

/** Every step of the world (explore.js): the night gone by without you, or you gone from it; else the card that opens, if any. */
export function foxStep(s) {
  const H = huState(s);
  if (!H || H.end) return null;
  if (!foxPast(s) && (!H.on || byHer(s))) return foxWants(s);
  settle(s);
  return null;
}

/** You said you would stand there: the bolts begin (world/combat.js). */
export function foxBegins(s) {
  huState(s).on = true;
}

// ── being told ──

const cares = (s) => {
  const n = s.npcs?.[HU];
  return !!n?.alive && n.met && !foxShuns(s);
};

/** In seclusion (core/actions.js wakers): woken three days before, once. */
export function foxWake(s) {
  const H = huState(s);
  if (!H || H.end || H.woke || !cares(s)) return null;
  return { at: H.day - 3, until: H.day, mark: () => { H.woke = true; } };
}

/** The line at the top (guide.js), in the last month of it and that night. */
export function foxGoal(s) {
  const H = huState(s);
  if (!H || H.end || !H.told || !cares(s) || foxPast(s)) return null;
  const left = H.day - s.day;
  if (left > 30) return null;
  if (foxNight(s)) return { key: 'fox:day', text: '狐仙廟：雷就要落下來了', why: '九月初九。三娘坐在廟前的空地上。你不在，就照命簿寫的來。' };
  return { key: 'fox:day', text: '九月初九入夜：狐仙廟', why: `${left > 0 ? `還有${left}天。` : '就是今天。'}三娘的雷劫，在廟前的空地上。帶一顆定雷丹、一截雷擊木，她能多撐一會兒。` };
}
