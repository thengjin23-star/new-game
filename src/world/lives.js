// (3.1) 換代 (docs/3.1重抄做法.md 一): from 天元三〇六五 on, the people of the first three chapters grow old, and go —
// one at a time, each telling you a year ahead, each with a farewell if you come for it, a grave, a star, and someone
// after them who keeps the shop, the pass, the light.
//
// Why only now: the 命簿 had written most of them down as waiting (for a beacon, a fish, someone who could read), and a
// line that has not been played cannot be left. It is near the end of its copy; before it turns back to the first page
// it clears the old lines away.
//
// What is kept: s.vars.lives = { since, next, now, gone, bye, keep, letters, log, kin, past } (see livesOf). Only added
// to: nobody goes on loading a save, and the first notice of all comes half a year or more after that (a save that comes
// in late). Those whose story with you is not finished come last, and wait — three years at the most; then whoever comes
// after them has it to give (world/heirs.js, content/events/heirs.js). Those you never met go quietly, out of the line.
// What each of them says: content/lives.js.
//
// (The maps' data asks a save what it needs of this straight out of s.vars.lives — world/stars.js liesHere — and must not
// import this file: it would pull the whole world in before there is a map.)

import { DAYS_PER_YEAR, START_YEAR, dayAt } from '../core/calendar.js';
import { randInt } from '../core/rng.js';
import { schedule } from '../core/schedule.js';
import { mapOf } from './map.js';
import { rumor } from './rumors.js';
import { heirComes, heirDays, taught } from './heirs.js';
import { goneWord, lampLin, toldWord, wangFamily } from '../content/lives.js';

/** The first day anyone can be told of (a year before the first of them goes). */
export const LIVES_FROM = dayAt(52);

/** How long before they go you hear of it; how long one waits for you, at most, from that day. */
export const NOTICE_DAYS = DAYS_PER_YEAR;
export const WAIT_DAYS = 3 * DAYS_PER_YEAR;
/** Between one going and the next being told of. */
const GAP = [120, 300];
/** A save that comes in late: this long from the first day it is run, before the first word. */
const LATE_GAP = [180, 360];

const has = (s, id) => (s.player.items[id] || 0) > 0;
const f = (s, k) => !!s.flags[k];

/**
 * Who, and when: year, month (about when in that year), what is still open between you (open: something they are waiting on
 * you for, or have for you) and who comes after (heir: world/heirs.js; none: nobody needs to).
 */
export const LIVES = {
  bing_sou: { year: 3065, month: 11, heir: 'h_ming', open: (s) => f(s, 'bingsou_met') && !f(s, 'bingsou_told') },
  lao_qin: { year: 3066, month: 9, heir: 'h_sui', open: (s) => f(s, 'laoqin_promise') && !f(s, 'laoqin_beacon') },
  yan_bo: { year: 3068, month: 3, heir: 'h_zhai', open: (s) => f(s, 'gu_task') && !f(s, 'gu_cleared') },
  song_fuzi: { year: 3069, month: 5, heir: 'h_bei', open: (s) => f(s, 'song_story') && (!f(s, 'song_told') || (f(s, 'read_stele_farewell') && !f(s, 'song_last'))) },
  liao_kong: { year: 3071, month: 12, heir: 'h_deng', open: (s) => (f(s, 'shatuo_task') && !f(s, 'liaokong_told')) || has(s, 'sarira') },
  a_shan: { year: 3072, month: 8, heir: 'h_lie', open: (s) => f(s, 'a_shui_lost') && !f(s, 'a_shui_saved') },
  yue_niang: { year: 3074, month: 10, heir: 'h_yi', open: (s) => f(s, 'yue_story') && !f(s, 'yue_closure') },
  huo_bao: { year: 3076, month: 1, heir: 'h_bao', open: (s) => f(s, 'mine_asked') && !f(s, 'mine_cleared') },
  sun_zg: { year: 3080, month: 4, heir: 'h_chun', open: (s) => has(s, 'ge_letter') || has(s, 'ge_invite') },
  kang_tuotou: { year: 3082, month: 6, heir: 'h_tuo', open: (s) => f(s, 'kang_asked') && !f(s, 'kang_paid') },
  han_san: { year: 3091, month: 2, heir: 'h_ling', open: (s) => has(s, 'han_pack') },
  a_luo: { year: 3094, month: 7, heir: 'h_gu', open: (s) => (f(s, 'luo_told') || f(s, 'gu_cleared')) && !f(s, 'bizhang_gu') },
  a_lan: { year: 3113, month: 11, heir: 'h_lang', open: (s) => f(s, 'alan_asked') && !f(s, 'alan_closure') },
  // (松鶴道人, only if his second try at 築基 was the one. 阿土 has been there with him since 三〇九〇, if 王二's family
  // lived: heirs.js TEMPLE_DAY; 阿土 himself goes a hundred years later if he was taught)
  song_he: { year: 3116, month: 3, heir: (s) => (wangFamily(s) ? 'a_tu' : 'h_guan'), open: () => false },
  a_tu: { year: 3164, month: 10, heir: 'h_guan', open: () => false, more: (s) => (taught(s) ? 100 : 0) },
  shigu: { year: 3169, month: 9, heir: 'h_mao', open: () => false },
  // (林塵 keeps the lamp, if he threw his ring in the river as 燈叟 once threw his: content/lives.js lampLin)
  deng_sou: { year: 3192, month: 7, heir: (s) => (lampLin(s) ? null : 'h_ta'), open: (s) => has(s, 'dengsou_name') },
  shangguan_jin: { year: 3198, month: 5, heir: 'h_sg', open: (s) => f(s, 'lg_job_sg') && !s.flags.lg_side },
  xie_xuanlang: { year: 3208, month: 9, heir: 'h_xie', open: (s) => f(s, 'lg_job_xie') && !s.flags.lg_side },
  gu_yuan: { year: 3210, month: 2, heir: null, open: (s) => f(s, 'guyuan_met') && !f(s, 'guyuan_done') },
};

/** Those who outlive their year where an empty page was left behind 蘇清瑤's (docs 三: 給蘇清瑤下一頁): years more. */
const SPARE_PAGE = { a_lan: 40, kang_tuotou: 30, sun_zg: 30, han_san: 40, shangguan_jin: 60, yue_niang: 20 };

/** Has this one a line written past their last (your page given to 蘇清瑤)? */
export const pastTheirLine = (s, id) => !!SPARE_PAGE[id] && s.vars.end?.how === 'write_su';

/** The day one of them is due, as things stand (null: not one who goes). */
export function dueDay(s, id) {
  const L = LIVES[id];
  if (!L) return null;
  return dayAt(L.year - START_YEAR + (pastTheirLine(s, id) ? SPARE_PAGE[id] : 0) + (L.more?.(s) || 0), L.month, 1);
}

/**
 * The book-keeping of it all (made the first day it is run): since (that day), next (nobody is told of before this), now
 * (who is on their last year: { id, told, due, letter?, woke?, called? }), gone ({ day, how, well }), bye (the day you said
 * goodbye), keep (what they left you), letters, log (for 「這些年」), quiet (the last to go unmet); and of those after them,
 * kin (the names of each line that have gone) and past (those of them you knew well).
 */
export function livesOf(s) {
  return (s.vars.lives ||= { since: s.day, next: s.day, quiet: 0, now: null, gone: {}, bye: {}, keep: {}, letters: [], log: [], kin: {}, past: [] });
}

/** Who is on their last year (null: nobody). */
export const dyingNow = (s) => s.vars.lives?.now?.id || null;
/** Gone by this reckoning (not by an earlier story's): { day, how } or null. */
export const goneAs = (s, id) => s.vars.lives?.gone?.[id] || null;
/** Said goodbye to: the day, or null. */
export const byeDay = (s, id) => s.vars.lives?.bye?.[id] ?? null;
/** Is something still open between you and them? */
export const openWith = (s, id) => !!LIVES[id]?.open(s);

/** They are gone, and left you something you have not had yet (whoever is there now has it for you). */
export const leftFor = (s, id) => !!goneAs(s, id)?.well && !s.vars.lives.keep[id];

/** Who comes after them (null: nobody needs to). */
export const heirOf = (s, id) => {
  const h = LIVES[id]?.heir;
  return (typeof h === 'function' ? h(s) : h) || null;
};

/** Do they write to you (a letter), or do you only hear of it (word), or neither (never met)? */
export function knownAs(s, id) {
  const n = s.npcs[id];
  if (!n?.met) return 'unknown';
  return (n.favor || 0) >= 10 || openWith(s, id) ? 'well' : 'little';
}

/** Something for the 「這些年」 card (content/events/lives.js lv_years). */
export function noteYears(s, kind, id, more = {}) {
  const L = livesOf(s);
  L.log.push({ day: s.day, kind, id, ...more });
  if (L.log.length > 160) L.log.splice(0, L.log.length - 160);
}

/** Whose turn it is next: of those you know who are due within the year, first the ones with nothing left open, then by their year. */
function nextOf(s) {
  const out = [];
  for (const id of Object.keys(LIVES)) {
    const n = s.npcs[id];
    if (!n?.alive || !n.met || livesOf(s).gone[id]) continue;
    const at = dueDay(s, id);
    if (s.day < at - NOTICE_DAYS) continue;
    out.push({ id, at, open: openWith(s, id) });
  }
  out.sort((a, b) => a.open - b.open || a.at - b.at);
  return out[0] || null;
}

/** Those you never met: on their day, without a word, and not two of them in the same weeks. */
function quietly(s) {
  const L = livesOf(s);
  if (s.day < L.quiet) return;
  for (const id of Object.keys(LIVES)) {
    const n = s.npcs[id];
    if (!n?.alive || n.met || L.gone[id] || s.day < dueDay(s, id)) continue;
    L.quiet = s.day + 20;
    goes(s, id, 'unknown');
    return;
  }
}

/** Their last year begins: you are told — by a letter, or by word of it. */
function tell(s, id, at) {
  const L = livesOf(s);
  L.now = { id, told: s.day, due: Math.max(at, s.day + NOTICE_DAYS) };
  // (only news that comes while you sit in seclusion has you to wake)
  if (!s.secl) L.now.woke = true;
  // the first of them all: the book has stirred (content/events/lives.js lv_first)
  if (!s.flags.lives_begun) {
    s.flags.lives_begun = true;
    schedule(s, 'lv_first', 0, 0);
  }
  if (knownAs(s, id) === 'well') {
    L.now.letter = true;
    L.letters.push({ id, day: s.day });
    schedule(s, 'lv_letter', 0, 0, { data: { id } });
  } else rumor(s, toldWord(s, id), 'life', id);
}

/** Take back a letter not yet delivered (read on coming out of a long seclusion, or there is nobody left to go to). */
export function unletter(s, id) {
  s.sched = s.sched.filter((x) => !(x.ev === 'lv_letter' && x.data?.id === id));
}

/** Drop a call to someone's last night that was not answered. */
function uncall(s, id) {
  s.sched = s.sched.filter((x) => !(x.ev === 'lv_called' && x.data?.id === id));
}

/** Is this one before you, in something not finished being said? */
export const inTheRoom = (s, id) => s.pending?.ctx?.npcId === id || s.rtFight?.npcId === id;

/**
 * They go. how: 'with' (you were there) | 'bye' (you had said goodbye) | 'none' (you knew, and did not come) | 'unknown'
 * (you never met). The word of it goes round if you knew them; whoever comes after is in their place the same day.
 */
export function goes(s, id, how = null) {
  const n = s.npcs[id];
  const L = livesOf(s);
  if (!n?.alive || L.gone[id]) return;
  how ||= !n.met ? 'unknown' : L.bye[id] != null ? 'bye' : 'none';
  const well = knownAs(s, id) === 'well';
  n.alive = false;
  n.diedDay = s.day;
  n.went = 'age';
  n.wentAt = n.loc;
  L.gone[id] = { day: s.day, how, well };
  uncall(s, id);
  if (L.now?.id === id) L.now = null;
  if (n.met) {
    L.next = s.day + randInt(s, ...GAP);
    rumor(s, goneWord(s, id, how), 'life', id);
    noteYears(s, 'gone', id, { how });
  }
  // (you had come: whoever was sitting there with them knows your face)
  const heir = heirOf(s, id);
  if (heir) heirComes(s, heir, { after: id, met: how === 'with' || how === 'bye', warm: how === 'with' ? 15 : how === 'bye' ? 8 : 0 });
  // 林塵, to the lighthouse
  if (id === 'deng_sou' && lampLin(s)) Object.assign(s.npcs.lin_chen, { loc: n.wentAt, of: 'deng_sou' });
}

/**
 * Long enough away (five years and more in seclusion), and something to tell of it: what the card 「這些年」 is about
 * (content/events/lives.js lv_years); null: nothing. The letters it opens for you do not come again on their own.
 */
export function yearsAway(s, from, days) {
  const L = s.vars.lives;
  if (!L || !(days >= 5 * DAYS_PER_YEAR)) return null;
  const letters = L.letters.filter((x) => x.day > from).map((x) => x.id);
  if (!letters.length && !L.log.some((x) => x.day > from)) return null;
  for (const id of letters) unletter(s, id);
  return { from, days, letters };
}

/** From when those you never met may go: at once; a save that came in late, a year and a half from the first day it is run. */
const quietFrom = (L) => (L.since > LIVES_FROM + 30 ? L.since + 540 : LIVES_FROM);

/** A day of it (world/arcs.js recurring). */
export function livesDay(s) {
  if (s.day < LIVES_FROM) return;
  const fresh = !s.vars.lives;
  const L = livesOf(s);
  if (fresh && s.day > LIVES_FROM + 30) L.next = s.day + randInt(s, ...LATE_GAP);
  heirDays(s);
  if (s.day >= quietFrom(L)) quietly(s);
  const now = L.now;
  if (now) {
    const n = s.npcs[now.id];
    // (gone some other way before their day: a story's)
    if (!n?.alive) {
      L.now = null;
      L.next = s.day + randInt(s, ...GAP);
      return;
    }
    if (s.day < now.due || inTheRoom(s, now.id)) return;
    // what is open between you is waited on
    if (openWith(s, now.id) && s.day < now.told + WAIT_DAYS) return;
    // you are there: someone comes for you (content/events/lives.js lv_called)
    if (!now.called && !s.secl && n.loc && s.player.loc === n.loc && mapOf(n.loc) === (s.world?.map || 'donghuang')) {
      now.called = s.day;
      schedule(s, 'lv_called', 0, 0, { node: n.loc, expire: 2, data: { id: now.id } });
      return;
    }
    if (now.called && s.day < now.called + 2) return;
    goes(s, now.id);
    return;
  }
  if (s.day < L.next) return;
  const next = nextOf(s);
  if (next) tell(s, next.id, next.at);
}

/** What the system wakes you from seclusion for (core/actions.js wakers): a letter from one you care for, or have something open with. */
export function lifeWake(s) {
  const now = s.vars.lives?.now;
  if (!now?.letter || now.woke || s.day > now.told + 30) return null;
  const n = s.npcs[now.id];
  if (!n?.alive || ((n.favor || 0) < 30 && !openWith(s, now.id))) return null;
  return { at: now.told, until: now.told + 30, id: now.id, mark: () => { now.woke = true; } };
}
