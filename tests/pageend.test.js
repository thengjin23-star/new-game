// 你那一頁的了結 (2.3「歸墟」, docs/2.3歸墟做法.md 三): at 歸墟's bottom your page ends, once — washed out in the last of
// the 天河's water, kept as it was, or (the finger taken) a line written with it: 「一介散修。」 on your own page (closed,
// as a washed one is), or a next page for 蘇清瑤 (yours kept). This is the book-keeping only (Q1): what each end does
// to what 2.1 built on the page — the ink, the lines still to come, the old voice, the rival, the 天驕榜, the 劫 and
// the sea night's brush finding you, the 心魔 — and that a page with no end goes on exactly as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as C from '../src/world/combat.js';
import { REALMS } from '../src/core/cultivation.js';
import { openJie } from '../src/core/jie.js';
import { NODES } from '../src/world/map.js';
import { serialize, parseSave } from '../src/core/save.js';
import {
  pageOf, openPage, lineOf, addInk, inkOf, pageCard, writeLine, writeNext, nextToWrite, writeUndated, settle,
  endPage, pageEnd, pageClosed, pageKept, luckOf, KEPT_LUCK, boardRank, pageDays,
} from '../src/world/page.js';
import { makeRival, meetRival } from '../src/world/rival.js';
import { NIGHTS } from '../src/world/night.js';
import { demonWords, WASHED_XINMO } from '../src/world/combat.js';
import { boardText, notInBook } from '../src/content/events/zhongzhou.js';
import { boardBottom } from '../src/content/events/tianyan.js';
import { fresh, resolvePending, waitUntil } from './helpers.js';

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

/** A page with some writing on it: two lines followed (the manual, the contest), one written and still to come, the voice begun, a rival who has come. */
function written(seed, flags = {}) {
  const s = paged(seed, flags);
  writeLine(s, 'manual', 5);
  settle(s, 'manual', 'follow');
  writeLine(s, 'match', 300);
  makeRival(s);
  meetRival(s, 'won', { first: true });
  addInk(s, 6);
  return s;
}

const SEA = NIGHTS.find((n) => n.id === 'sea');

test('a page with no end goes on as it did: nothing kept, nothing closed, no luck, the board at 101 once the ink is 3', () => {
  const s = written(3601);
  assert.equal(pageEnd(s), null);
  assert.ok(!pageClosed(s) && !pageKept(s));
  assert.equal(luckOf(s), 1);
  assert.ok(inkOf(s) >= 3);
  assert.equal(boardRank(s), 101);
  assert.match(boardText(s), /第一百零一名：/);
  assert.ok(nextToWrite(s));
  // (a fresh page, its ink under 3: not on the board)
  assert.equal(boardRank(paged(3602)), null);
});

test('washed: the ink gone (what it was, kept in the end), the lines still to come washed out, nothing more written, no ink holds — and the old voice, the hand\'s next line and the rival do not come again', () => {
  const s = written(3603);
  const ink = inkOf(s);
  s.flags.voice_started = true;
  s.sched.push({ ev: 'pg_voice', due: s.day + 100, expire: 9999 }, { ev: 'pg_rival_again', due: s.day + 200, expire: 9999 });
  assert.ok(s.sched.some((x) => x.ev === 'pg_match'));
  assert.ok(endPage(s, 'wash'));
  assert.deepEqual({ ...pageEnd(s) }, { how: 'wash', day: s.day, ink });
  assert.ok(s.flags.page_end_wash);
  assert.ok(pageClosed(s) && !pageKept(s));
  assert.equal(inkOf(s), 0);
  assert.equal(lineOf(s, 'manual').how, 'follow', 'what was, was');
  assert.equal(lineOf(s, 'match').how, 'washed');
  assert.ok(!s.sched.some((x) => ['pg_write', 'pg_voice', 'pg_rival_again', 'pg_match'].includes(x.ev)), 'nothing of it to come');
  assert.ok(s.vars.rival.done && s.vars.rival.washed);
  assert.ok(s.rumors.some((r) => r.text.includes('第九十名那一格空了')));
  // nothing more takes
  addInk(s, 5);
  assert.equal(inkOf(s), 0);
  assert.equal(nextToWrite(s), null);
  assert.equal(writeNext(s), null);
  assert.equal(writeLine(s, 'secret', 10), null);
  assert.equal(writeUndated(s, 'disciple'), null);
  // (at 金丹, the line about 元嬰 is never written)
  s.player.realm = 3;
  pageDays(s);
  assert.equal(lineOf(s, 'ying'), null);
  // once only
  assert.ok(!endPage(s, 'keep'));
  assert.equal(pageEnd(s).how, 'wash');
});

test('washed: the 天驕榜 has no name for you, nor the rival; the 星官 cannot find you; the card says what became of it and has nothing to wake you for', () => {
  const s = written(3604);
  assert.match(boardText(s), /第九十名：/);
  endPage(s, 'wash');
  assert.equal(boardRank(s), null);
  const b = boardText(s);
  assert.ok(!b.includes(s.player.name));
  assert.ok(!b.includes('第九十名'), 'the rival\'s name gone with yours');
  assert.match(notInBook(s), /查無此人/);
  assert.ok(!boardBottom(s).includes(s.player.name));
  // the card, at any level of the system
  for (const lv of [3, 7]) {
    s.sys.lv = lv;
    const c = pageCard(s);
    assert.equal(c.wake, null);
    assert.equal(c.lines.length, 1);
    assert.match(c.lines[0], /洗掉了/);
  }
});

test('washed: the 劫 cannot find you, nor the sea night\'s brush (墨到 6 or not); the 心魔 a little weaker, with nothing of your page to say', () => {
  const s = written(3605);
  s.flags.match_won = true;
  assert.ok(inkOf(s) >= C.INK_FOUND);
  assert.ok(s.flags.page_ink6);
  assert.ok(SEA.findsYou(s));
  assert.match(demonWords(s).at, /三年之約/, 'before: the 心魔 has your page to say');
  endPage(s, 'wash');
  assert.ok(inkOf(s) < C.INK_FOUND, 'the 雷劫 reads the ink: none');
  assert.ok(!SEA.findsYou(s), 'the flag stays, the brush does not find you');
  const words = demonWords(s);
  assert.ok(![words.at, words.last].some((w) => /三年之約|老修士|那塊玉|那個聲音|大比/.test(w)));
  assert.ok(WASHED_XINMO < 1);
});

/** At the gate of 元嬰 with the 心魔劫 come: the 心魔's 戰力. */
function demonPower(s) {
  s.tod = 12;
  E.placeAt(s, ...NODES.qingxu_temple.at);
  resolvePending(s);
  Object.assign(s.player, { realm: 3, stage: 3, xw: REALMS[3].req[3], injury: 0, weapon: 'qinggang_sword' });
  openJie(s, 'xinmo');
  resolvePending(s);
  for (let k = 0; k < 30 && !C.beastsInWorld(s, 2000).some((b) => b.kind === 'xinmo'); k++) E.step(s, 0.05, null);
  const demon = C.beastsInWorld(s, 2000).find((b) => b.kind === 'xinmo');
  assert.ok(demon);
  return demon.def.power;
}

test('the 心魔劫 with your page washed out: the 心魔 a little weaker than with it as it was', () => {
  const a = written(3606);
  const b = written(3606);
  endPage(b, 'wash');
  const pa = demonPower(a);
  const pb = demonPower(b);
  assert.ok(pb < pa, `${pb} < ${pa}`);
  assert.ok(Math.abs(pb / pa - WASHED_XINMO) < 0.05);
});

test('kept: as it was — the ink, the lines still to come, the 劫 and the brush find you — and a little luck, the name climbing the board as the ink does, its ink dry', () => {
  const s = written(3607);
  const ink = inkOf(s);
  assert.ok(endPage(s, 'keep'));
  assert.ok(pageKept(s) && !pageClosed(s));
  assert.equal(inkOf(s), ink);
  assert.equal(lineOf(s, 'match').how, null, 'still to come');
  assert.ok(s.sched.some((x) => x.ev === 'pg_match'));
  assert.ok(nextToWrite(s));
  addInk(s, 3);
  assert.equal(inkOf(s), ink + 3);
  assert.ok(SEA.findsYou(s));
  assert.equal(luckOf(s), KEPT_LUCK);
  assert.ok(KEPT_LUCK > 1);
  // the board: up off the bottom, among the others, in order
  const r = boardRank(s);
  assert.ok(r < 101 && r >= 51, `rank ${r}`);
  const b = boardText(s).split('\n');
  const mine = b.findIndex((row) => row.includes(s.player.name));
  assert.ok(mine > 0);
  assert.match(b[mine], /墨跡乾了/);
  const ranks = b.map((row) => row.match(/^第(.+?)名/)[1]);
  assert.equal(new Set(ranks).size, ranks.length, 'no two on one place');
  assert.match(boardBottom(s), /往上挪了好幾格/);
  // the card says so
  s.sys.lv = 7;
  const c = pageCard(s);
  assert.match(c.lines[c.lines.length - 1], /留了下來/);
  assert.notEqual(c.wake, null);
});

test('kept: however much ink, the name never climbs past the board\'s own (into the forties), nor lands on a place someone holds', () => {
  const s = written(3608);
  endPage(s, 'keep');
  for (const ink of [9, 13, 20, 40]) {
    pageOf(s).ink = ink;
    const rows = boardText(s).split('\n');
    const ranks = rows.map((row) => row.match(/^第(.+?)名/)[1]);
    assert.equal(new Set(ranks).size, ranks.length, `ink ${ink}`);
    assert.ok(boardRank(s) >= 51);
  }
});

test('written, on your own page (「一介散修。」): closed as a washed one is — and the board\'s blank says so; the card has the one line', () => {
  const s = written(3609, { finger_taken: true, bang_blank: true });
  assert.ok(endPage(s, 'write', { who: 'self' }));
  assert.equal(pageEnd(s).who, 'self');
  assert.ok(s.flags.page_end_write);
  assert.ok(pageClosed(s));
  assert.equal(inkOf(s), 0);
  assert.equal(nextToWrite(s), null);
  assert.match(boardText(s), /一介散修/);
  assert.match(boardBottom(s), /一介散修/);
  const c = pageCard(s);
  assert.equal(c.lines.length, 1);
  assert.match(c.lines[0], /「一介散修。」/);
  assert.equal(c.wake, null);
});

test('written on 蘇清瑤\'s page: your own kept as it was', () => {
  const s = written(3610, { finger_taken: true });
  const ink = inkOf(s);
  assert.ok(endPage(s, 'write', { who: 'su' }));
  assert.equal(pageEnd(s).who, 'su');
  assert.ok(pageKept(s) && !pageClosed(s));
  assert.equal(inkOf(s), ink);
  assert.equal(luckOf(s), KEPT_LUCK);
  s.sys.lv = 7;
  assert.match(pageCard(s).lines.at(-1), /蘇清瑤那一頁，多了一頁/);
});

test('no page, no end: before the first stroke there is nothing to end; nor an end of a kind there is not', () => {
  const s = fresh(3611);
  assert.ok(!endPage(s, 'wash'));
  assert.equal(pageEnd(s), null);
  const t = paged(3612);
  assert.ok(!endPage(t, 'burn'));
  assert.equal(pageEnd(t), null);
});

test('the end is kept in the save: a washed page loads washed (nothing written after it), a kept one kept', () => {
  const s = written(3613);
  endPage(s, 'wash');
  const t = parseSave(serialize(s));
  assert.equal(pageEnd(t).how, 'wash');
  assert.ok(pageClosed(t));
  waitUntil(t, t.day + 120);
  assert.equal(inkOf(t), 0);
  assert.ok(!t.sched.some((x) => x.ev === 'pg_write'));
  const k = written(3614);
  endPage(k, 'keep');
  const u = parseSave(serialize(k));
  assert.ok(pageKept(u));
  assert.equal(inkOf(u), inkOf(k));
});
