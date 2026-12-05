// 你那一頁 (2.1「命中注定」, docs/2.1命中注定做法.md 一): after the first stroke, the hand writes your page a line at
// a time — at night, ashore; each line has its day, and on it the world makes it so wherever you are on land. You go
// along with it (its ink is on you), or not; out on the sea through its days, it passes you by; sat through in
// seclusion, too (the system wakes you three days before, unless you turned that off). The ink adds up: at 3 the
// 天驕榜 has your name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as A from '../src/core/actions.js';
import { useMap } from '../src/world/atlas.js';
import { serialize, parseSave } from '../src/core/save.js';
import {
  pageOf, openPage, lineOf, openLine, settle, addInk, inkOf, pageCard, setPageWake, writeLine, writeNext, nextToWrite,
  STROKES, ORDER, GAP, WINDOW, LAST_WORDS, BROKEN_WORDS,
} from '../src/world/page.js';
import { boardText, notInBook } from '../src/content/events/zhongzhou.js';
import { boardBottom } from '../src/content/events/tianyan.js';
import { fresh, resolvePending, waitUntil, finish, pickText } from './helpers.js';

/** A life past the night of the blood moon, the first stroke on its page today (flags: anything else to set). */
function paged(seed, flags = {}) {
  const s = fresh(seed);
  Object.assign(s.flags, { opening_done: true, blood_night_done: true, finger_done: true, page_first: true, sea_sleep: true }, flags);
  s.vars.bloodNight = s.day;
  s.vars.night = { done: true, day: s.day, fates: {} };
  s.vars.page_first = s.day;
  openPage(s);
  return s;
}

/** Go on an hour at a time (seeing to whatever else comes up) until an event comes up; it is left open. */
function untilEvent(s, id, tries = 30) {
  for (let k = 0; k < tries && s.pending?.id !== id; k++) {
    if (s.pending) {
      while (s.pending && s.pending.id !== id) finish(s);
    } else E.rest(s, 1);
  }
  assert.equal(s.pending?.id, id);
}

/** The night the hand writes the next line: come to it, see it through. Returns the line written. */
function writeNight(s) {
  const x = s.sched.find((e) => e.ev === 'pg_write');
  assert.ok(x, 'the next line is coming');
  waitUntil(s, x.due);
  s.tod = 21;
  untilEvent(s, 'pg_write');
  const text = s.pending.text;
  finish(s);
  const L = openLine(s) || pageOf(s).lines[pageOf(s).lines.length - 1];
  return { L, text };
}

const tick = (s) => E.step(s, 0.05, null);

test('the page opens with the first stroke: the ink of the night and the finger on it already; the next line written a month or two on, at night, ashore — its day about a year after', () => {
  const s = paged(3101);
  const P = pageOf(s);
  assert.equal(P.ink, 0);
  assert.deepEqual(P.lines, []);
  const x = s.sched.find((e) => e.ev === 'pg_write');
  assert.ok(x && x.due - s.day >= 30 && x.due - s.day <= 60, 'written a month or two on');
  // the ink of the night (墨滿) and the finger kept: 5, and the 天驕榜 has your name already
  const t = paged(3102, { night_ink_full: true, finger_taken: true });
  assert.equal(inkOf(t), 5);
  assert.ok(t.flags.page_ink3);
  // not by day: the hand writes at night
  waitUntil(s, x.due);
  s.tod = 10;
  E.rest(s, 1);
  resolvePending(s);
  assert.ok(!lineOf(s, 'manual'), 'not by day');
  const { L, text } = writeNight(s);
  assert.equal(L.id, 'manual');
  assert.match(text, /又寫了一行/);
  assert.match(text, /看不清/, 'below 五級 the system cannot read it');
  assert.ok(L.due - L.writ >= GAP.first[0] && L.due - L.writ <= GAP.first[1], 'its day about a year on');
  assert.ok(s.sched.some((e) => e.data?.line === 'manual'), 'its day waiting for it');
});

test('a line\'s day, ashore: it comes to you; go along with it and its ink is on you — or do not; either way the hand writes the next a month or two on', () => {
  const s = paged(3103);
  s.flags.voice_started = true; // (the old voice's ink kept out of this one: tests/voice.test.js)
  s.sys.lv = 5;
  const { L, text } = writeNight(s);
  assert.match(text, /得一部地品功法/, 'from 五級 the system reads the words');
  waitUntil(s, L.due);
  untilEvent(s, 'pg_manual');
  assert.match(s.pending.text, /潮生訣/);
  pickText(s, '收下');
  finish(s);
  assert.equal(lineOf(s, 'manual').how, 'follow');
  assert.equal(inkOf(s), STROKES.manual.ink);
  assert.ok(s.player.techs.includes('chaosheng'), 'the manual is yours');
  // the next: not gone along with — no ink
  const n = writeNight(s);
  assert.equal(n.L.id, 'match');
  assert.ok(n.L.due - n.L.writ >= GAP.next[0] && n.L.due - n.L.writ <= GAP.next[1], 'one to two years on');
  waitUntil(s, n.L.due);
  untilEvent(s, 'pg_match');
  pickText(s, '不應');
  finish(s);
  assert.equal(lineOf(s, 'match').how, 'refuse');
  assert.equal(inkOf(s), STROKES.manual.ink, 'no ink for it');
  assert.ok(s.sched.some((e) => e.ev === 'pg_write'), 'and the next is coming');
});

test('out on the sea on a line\'s day and the ten days after, it passes you by; come ashore within the ten days and it finds you', () => {
  const s = paged(3104);
  try {
    Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true });
    Object.assign(s.player, { realm: 3, stage: 0, hp: 9999 });
    const { L } = writeNight(s);
    // down the river before its day
    waitUntil(s, L.due - 5);
    s.world.cross = 'crane_sea';
    tick(s);
    finish(s);
    assert.equal(s.world.map, 'wuhai');
    waitUntil(s, L.due + WINDOW + 1);
    assert.equal(lineOf(s, 'manual').how, 'sea', 'the ink did not hold');
    assert.equal(inkOf(s), 0);
    assert.ok(!s.sched.some((e) => e.data?.line === 'manual'), 'its day is gone');
    // the next is written only ashore: still on the sea, the hand waits
    const x = s.sched.find((e) => e.ev === 'pg_write');
    waitUntil(s, x.due + 3);
    s.tod = 21;
    E.rest(s, 2);
    resolvePending(s);
    assert.ok(!lineOf(s, 'match'), 'not written on the sea');
    // back up the river: written; its day comes while you are on the sea again — ashore four days after, it finds you
    s.world.cross = 'jiangkou';
    tick(s);
    finish(s);
    assert.equal(s.world.map, 'donghuang');
    const { L: M } = writeNight(s);
    assert.equal(M.id, 'match');
    waitUntil(s, M.due - 2);
    s.world.cross = 'crane_sea';
    tick(s);
    finish(s);
    waitUntil(s, M.due + 4);
    s.world.cross = 'jiangkou';
    tick(s);
    // (it is there on landing)
    untilEvent(s, 'pg_match');
    assert.match(s.pending.text, /親事/);
    finish(s);
    assert.ok(lineOf(s, 'match').how);
  } finally {
    useMap('donghuang');
  }
});

test('in seclusion: the system wakes you three days before a line\'s day; sit down again and you sit through it — and with the waking turned off, it never wakes you', () => {
  const s = paged(3105);
  s.sys.lv = 5;
  const { L } = writeNight(s);
  s.sched = s.sched.filter((e) => e.ev !== 'sea_sleep');
  A.startSeclusion(s, 600, 0);
  assert.ok(s.secl);
  A.tickSeclusion(s, 1e12);
  assert.equal(s.secl, null);
  assert.equal(s.day, L.due - 3, 'woken three days before');
  assert.ok(lineOf(s, 'manual').woke);
  assert.equal(s.pending?.title, '出關');
  assert.match(s.pending.text, /得一部地品功法/);
  assert.match(s.pending.text, /被迫中止/);
  finish(s);
  // sit down again: not woken again; its days go by
  A.startSeclusion(s, 30, 0);
  A.tickSeclusion(s, 1e12);
  finish(s);
  assert.equal(lineOf(s, 'manual').how, 'secl');
  assert.equal(inkOf(s), 0);
  // the waking off: the next goes by without a word
  setPageWake(s, false);
  assert.equal(pageCard(s).wake, false);
  const { L: M } = writeNight(s);
  A.startSeclusion(s, 900, 0);
  A.tickSeclusion(s, 1e12);
  assert.ok(s.day > M.due + WINDOW, 'sat through it');
  finish(s);
  assert.equal(lineOf(s, 'match').how, 'secl');
});

test('with the finger in your keeping, the hand writes you faster; destroyed, slower — and with old ink one line runs dry halfway', () => {
  const quick = paged(3106, { finger_taken: true });
  const { L } = writeNight(quick);
  assert.ok(L.due - L.writ <= Math.round(GAP.first[1] * 0.7), 'faster');
  const slow = paged(3107, { finger_destroyed: true });
  const { L: S } = writeNight(slow);
  assert.ok(S.due - S.writ >= Math.round(GAP.first[0] * 1.5), 'slower');
  // through the lines to the one that runs dry
  for (const id of ['manual', 'match', 'contest']) {
    if (!lineOf(slow, id)) writeLine(slow, id);
    settle(slow, id, 'refuse');
  }
  const D = writeNext(slow);
  assert.equal(D.id, 'secret');
  assert.equal(D.how, 'broken');
  assert.ok(pageCard({ ...slow, sys: { lv: 5 } }).lines.some((t) => t.includes(BROKEN_WORDS)));
  assert.ok(slow.sched.some((e) => e.ev === 'pg_write'), 'the next after it');
});

test('ink 3: the 天驕榜 at 臨江城 has your name in the blank under the hundredth, and the 星官 finds you in the book; the capital\'s board too — by no one\'s hand, if 欽天監 is gone', () => {
  const s = paged(3108);
  assert.ok(!/第一百零一名：.*散修/.test(boardText(s)));
  assert.match(notInBook(s), /查無此人/);
  addInk(s, 2);
  assert.ok(!s.flags.page_ink3);
  addInk(s, 1);
  assert.ok(s.flags.page_ink3);
  assert.ok(s.rumors.some((r) => /第一百名下面那一格空白，有字了/.test(r.text)));
  assert.match(boardText(s), new RegExp(`第一百零一名：${s.player.name}`));
  assert.match(notInBook(s), /找到了/);
  assert.match(boardBottom(s), /有字了/);
  s.flags.finger_sealed = true;
  assert.match(boardBottom(s), /自己浮出來一行字/);
});

test('the line about forming your 元嬰: on your page once you are 金丹, with no day of its own; never, once you are past it', () => {
  const s = paged(3109);
  s.player.realm = 2;
  waitUntil(s, s.day + 1);
  assert.ok(!lineOf(s, 'ying'));
  s.player.realm = 3;
  waitUntil(s, s.day + 1);
  const Y = lineOf(s, 'ying');
  assert.ok(Y && Y.due === null && !Y.how);
  assert.ok(!openLine(s) || openLine(s).id !== 'ying', 'not a dated line');
  const t = paged(3110);
  t.player.realm = 4;
  waitUntil(t, t.day + 1);
  assert.ok(!lineOf(t, 'ying'));
});

test('what the system can read of your page: only how many lines below 五級; the words from 五級; from 七級 the day, where and what it costs; the last line when all are written', () => {
  const s = paged(3111);
  writeLine(s, 'manual');
  s.player.realm = 3;
  waitUntil(s, s.day + 1);
  s.sys.lv = 4;
  let c = pageCard(s);
  assert.equal(c.ink, null);
  assert.ok(c.lines.some((t) => /又寫了 2 行/.test(t)));
  assert.ok(!c.lines.some((t) => t.includes(STROKES.manual.words)));
  s.sys.lv = 5;
  c = pageCard(s);
  assert.equal(c.ink, 0);
  assert.ok(c.lines.some((t) => t.includes(STROKES.manual.words) && t.includes('日子還沒到')));
  s.sys.lv = 7;
  c = pageCard(s);
  assert.ok(c.lines.some((t) => t.includes(STROKES.manual.words) && /天元\d+年/.test(t) && /墨 \+1/.test(t)));
  assert.ok(c.lines.some((t) => t.includes(STROKES.ying.words) && t.includes('不排日子')));
  // all of them written and settled: the last line, with nothing under it
  for (const id of ORDER) {
    if (!lineOf(s, id)) writeLine(s, id);
    settle(s, id, 'refuse');
  }
  assert.equal(nextToWrite(s), null);
  assert.ok(pageCard(s).lines.some((t) => t.includes(LAST_WORDS)));
});

test('a 2.0 save with the first stroke on its page: its page opens on loading, the next line written a month or two on', () => {
  const s = fresh(3112);
  Object.assign(s.flags, { opening_done: true, blood_night_done: true, page_first: true, sea_sleep: true });
  s.vars.page_first = s.day;
  const old = JSON.parse(serialize(s));
  delete old.vars.page;
  old.sched = old.sched.filter((x) => x.ev !== 'pg_write');
  const t = parseSave(JSON.stringify(old));
  assert.ok(pageOf(t), 'opened');
  assert.equal(inkOf(t), 0);
  assert.ok(t.sched.some((x) => x.ev === 'pg_write'));
  // and one without it: nothing
  const u = parseSave(serialize(fresh(3113)));
  assert.equal(pageOf(u), null);
});

test('the plain event for a line with no event of its own: its words; go along with it, or not', async () => {
  const { startEvent } = await import('../src/core/events.js');
  const s = paged(3114);
  const L = writeLine(s, 'manual', 2);
  waitUntil(s, L.due);
  s.pending = null;
  startEvent(s, 'pg_due', { data: { line: 'manual' } });
  assert.match(s.pending.text, /得一部地品功法/);
  pickText(s, '照著走');
  finish(s);
  assert.equal(lineOf(s, 'manual').how, 'follow');
  assert.equal(inkOf(s), STROKES.manual.ink);
});
