// 天傾's own record (3.0「天傾」, docs/3.0天傾做法.md), and what the story asks of it: when you first came, who you
// have met at 候門坡 and what you told them, how often you have knocked at the gate, how the game of 圍棋 there stands,
// which stars you have picked up on 落星原, whether you have touched the sky.
//
// All of it is in s.vars.tq, made the first time it is needed and only ever added to; a save from before has none, and
// nothing here gives it one by being asked.

import { DAYS_PER_YEAR, dateOf } from '../core/calendar.js';
import { yearsLeft } from '../core/cultivation.js';
import { NODES } from './map.js';
import { pageEnd, pageOf } from './page.js';
import { hash2 } from './noise.js';
import { schedule, isScheduled } from '../core/schedule.js';

/** What is kept of 天傾 in this life (null: nothing yet). */
export const tqOf = (s) => s.vars?.tq || null;
/** The same, to write in. */
export function tqState(s) {
  return (s.vars.tq ||= {});
}

/** The day you first set foot here (null: never). */
export const tqDay = (s) => tqOf(s)?.day ?? null;

/** Your hand on the sky, at 天腳 (null: not yet). */
export const skyTouched = (s) => tqOf(s)?.sky ?? null;

/** The year now, as people say it: 三千零六十二. */
export const yearNow = (s) => dateOf(s.day).year;
const DIGIT = '零一二三四五六七八九';
/** A year in full: 天元三千零六十二年. */
export const yearWords = (y) => `天元${cnWhole(y)}年`;
/** Any whole number up to 9999, in words (三千零六十二). */
export function cnWhole(n) {
  n = Math.floor(n);
  if (n === 0) return '零';
  const units = [[1000, '千'], [100, '百'], [10, '十'], [1, '']];
  let out = '';
  let gap = false;
  let begun = false;
  for (const [u, name] of units) {
    const d = Math.floor(n / u) % 10;
    if (!d) {
      if (begun) gap = true;
      continue;
    }
    if (gap) out += '零';
    gap = false;
    out += u === 10 && d === 1 && !begun ? name : DIGIT[d] + name;
    begun = true;
  }
  return out;
}

/** The same as a count of something, the way it is said aloud: 兩年, 兩百年, 兩千五百年 (never of a year's own name). */
export const cnCount = (n) => (Math.floor(n) === 2 ? '兩' : cnWhole(n).replace(/^二(?=[百千])/, '兩'));

// ── 候門坡 ──

/** 衍九: how many years he has left. He has always known, to the year: it is written, and he has read it. */
export const YAN_JIU_LEFT_3060 = 341;
export const yanjiuLeft = (s) => Math.max(1, YAN_JIU_LEFT_3060 - (yearNow(s) - 3060));

/** Your own years left, as you would say them (at least one). */
export const yourYears = (s) => Math.max(1, Math.floor(yearsLeft(s)));

/** The game on the board at 候門坡: moves played, one every three or four years, for eight hundred of them. */
export const boardMoves = (s) => 217 + Math.max(0, Math.floor((yearNow(s) - 3060) / 3.7));
/** Whose move it is now. */
export const boardTurn = (s) => (boardMoves(s) % 2 ? 'bu_qiao' : 'yan_jiu');

// ── the gate on 不周山 (content/events/houmen.js) ──

/** Days between one word through the gate and the next. */
export const KNOCK_GAP = 60;
/** How many times he has answered you (the first counts). */
export const knocks = (s) => tqOf(s)?.knock?.n || 0;
/** Would he answer now? */
export const gateListens = (s) => {
  const k = tqOf(s)?.knock;
  return !k || s.day - k.last >= KNOCK_GAP;
};
export function knocked(s) {
  const t = tqState(s);
  t.knock = { n: (t.knock?.n || 0) + 1, first: t.knock?.first ?? s.day, last: s.day };
  return t.knock.n;
}

/**
 * He would like to go back and knock once more (content/events/tianqing.js tq_call): the page he left there read, the
 * gate not knocked at yet, and chapter 3 behind you (your page settled) or its years gone by. Once in a life.
 */
export const CALL_YEAR = 3060;
export const callDue = (s) =>
  !!s.sys?.bound && (s.sys.frags || []).includes('frag_snow') && !knocks(s) && !s.flags?.tq_called && (!!pageEnd(s) || yearNow(s) >= CALL_YEAR);
/** (daily: world/arcs.js) */
export function callDays(s) {
  if (callDue(s) && !isScheduled(s, 'tq_call') && s.pending?.id !== 'tq_call') schedule(s, 'tq_call', 1, 6, { expire: 3600 });
}

// ── 落星原: the people you knew, who are gone ──

// (who they are, and how they went: stars.js)
export { STAR_SLOTS, wentHow, goneOf, starsOf, starAt } from './stars.js';

/** Have you read it? */
export const starRead = (s, id) => tqOf(s)?.stars?.[id] != null;
export function readStar(s, id) {
  const t = tqState(s);
  t.stars ||= {};
  const first = t.stars[id] == null;
  t.stars[id] ??= s.day;
  return first;
}

/** Your own place on the plain, by what became of your page: 'wash' | 'keep' | 'write' | 'open' (not settled yet). */
export function ownPit(s) {
  const E = pageEnd(s);
  if (!E) return pageOf(s)?.lines?.length ? 'open' : 'none';
  return E.how === 'write' && E.who === 'su' ? 'keep' : E.how;
}

/** What place a person was met in, as you would say it. */
export const placeName = (id) => NODES[id]?.name || '路上';

/** One of a list for good (a person's own, whatever the day). */
export const ownOf = (id, list) => {
  let h = 0;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) | 0;
  return list[Math.floor(hash2(h & 0xffff, list.length, 3003) * list.length) % list.length];
};

/** Years between a day and now. */
export const yearsSince = (s, day) => Math.max(0, Math.floor((s.day - day) / DAYS_PER_YEAR));
