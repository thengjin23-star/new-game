// 命簿的第二、三、四、六行 (2.1「命中注定」, docs/2.1命中注定做法.md 一): 「訂下一門親事，三年後被退婚。」(慕容家;
// three years on they break it off; three years after that, the 三年之約), 「大比，奪魁。」(臨江城's 大比: they slip at
// just the wrong moment; or give it up), 「秘境開啟，得一件靈寶。」(a 秘境 beside you, a stone man keeping it),
// 「結嬰，天降異象。」(at the gate of 元嬰: let the book help you, or not). And out at sea, 散修會館's stage, where no
// book is read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as A from '../src/core/actions.js';
import { useMap } from '../src/world/atlas.js';
import { REALMS, breakthroughInfo } from '../src/core/cultivation.js';
import { YING_FATE } from '../src/world/combat.js';
import { openPage, writeLine, lineOf, inkOf, contestOn, STROKES, CONTEST_DAYS, CONTEST_WINNER } from '../src/world/page.js';
import { continueEvent } from '../src/core/events.js';
import { fresh, resolvePending, waitUntil, finish, pickText, goToPoi } from './helpers.js';

/** A 金丹 past the night of the blood moon, the first stroke on their page today. */
function paged(seed, gender = '男') {
  const s = fresh(seed);
  Object.assign(s.flags, { opening_done: true, blood_night_done: true, finger_done: true, page_first: true, sea_sleep: true, chapter1_done: true, zhongzhou_crossed: true });
  Object.assign(s.player, { realm: 3, stage: 0, hp: 99999, gender });
  s.vars.bloodNight = s.day;
  s.vars.night = { done: true, day: s.day, fates: {} };
  s.vars.page_first = s.day;
  openPage(s);
  s.sched = s.sched.filter((x) => x.ev !== 'pg_write');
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

/** A line written today with its day a few days off, and that day come. */
function lineDueNow(s, id) {
  const L = writeLine(s, id, 3);
  waitUntil(s, L.due);
  return L;
}

/** Come to a place on the map you are on and see to it, until the event wanted comes up. */
function atPoi(s, poi, want) {
  goToPoi(s, poi);
  finish(s);
  for (let k = 0; k < 6 && s.pending?.id !== want; k++) {
    finish(s);
    E.interact(s, { kind: 'poi', id: poi });
  }
  assert.equal(s.pending?.id, want, `${want} at ${poi}`);
}

const tick = (s) => E.step(s, 0.05, null);

test('the match: 慕容家 come asking (a daughter, or for a woman a son); taken, its ink; three years on they tear the contract; three years after, the 三年之約 — won, the name and the luck the book promised', () => {
  const s = paged(3301);
  lineDueNow(s, 'match');
  untilEvent(s, 'pg_match');
  assert.match(s.pending.text, /慕容家家主/);
  assert.match(s.pending.text, /小姐/);
  pickText(s, '訂下');
  finish(s);
  assert.equal(lineOf(s, 'match').how, 'follow');
  assert.equal(inkOf(s), STROKES.match.ink);
  assert.equal(s.vars.match.name, '慕容雪');
  // three years on
  const brk = s.sched.find((x) => x.ev === 'pg_match_break');
  assert.ok(brk && brk.due - s.day === 1080);
  waitUntil(s, brk.due);
  untilEvent(s, 'pg_match_break');
  assert.match(s.pending.text, /配不上慕容家/);
  pickText(s, '三年之後');
  finish(s);
  const duel = s.sched.find((x) => x.ev === 'pg_match_duel');
  assert.ok(duel && duel.due - s.day === 1080);
  waitUntil(s, duel.due);
  untilEvent(s, 'pg_match_duel');
  assert.match(s.pending.text, /慕容長風/);
  const rep = s.rep.linjiang || 0;
  pickText(s, '應戰');
  resolvePending(s, undefined, 'won');
  assert.equal(s.vars.match.over, 'won');
  assert.ok(s.flags.match_won);
  assert.equal(s.player.items.liuyun_pei, 1);
  assert.equal((s.rep.linjiang || 0) - rep, 20);
  assert.ok(s.rumors.some((r) => r.text.includes('莫欺少年窮')));
  // for a woman, a son
  const t = paged(3302, '女');
  lineDueNow(t, 'match');
  untilEvent(t, 'pg_match');
  assert.match(t.pending.text, /公子/);
});

test('the match not taken: 慕容家 remember it; taken, and let go when they break it off — no 三年之約', () => {
  const s = paged(3303);
  lineDueNow(s, 'match');
  untilEvent(s, 'pg_match');
  pickText(s, '不應');
  finish(s);
  assert.equal(lineOf(s, 'match').how, 'refuse');
  assert.equal(inkOf(s), 0);
  assert.ok(s.flags.murong_grudge);
  assert.equal(s.rep.linjiang, -10);
  assert.ok(!s.sched.some((x) => x.ev === 'pg_match_break'));
  const t = paged(3304);
  lineDueNow(t, 'match');
  untilEvent(t, 'pg_match');
  pickText(t, '訂下');
  finish(t);
  waitUntil(t, t.sched.find((x) => x.ev === 'pg_match_break').due);
  untilEvent(t, 'pg_match_break');
  pickText(t, '也好');
  finish(t);
  assert.equal(t.vars.match.over, 'let');
  assert.ok(!t.sched.some((x) => x.ev === 'pg_match_duel'));
});

test('the 大比: an invitation, your name already on it; at 臨江城\'s 擂台, three rounds where they slip at the wrong moment — taken, its ink and the 魁首劍; or given up, the book\'s other one takes it; or never gone to', () => {
  const s = paged(3305);
  try {
    lineDueNow(s, 'contest');
    untilEvent(s, 'pg_contest');
    assert.match(s.pending.text, /你的名字已經寫好了/);
    pickText(s, '去臨江城');
    finish(s);
    assert.equal(lineOf(s, 'contest').how, 'follow');
    assert.equal(inkOf(s), 0, 'its ink when you take it');
    assert.ok(contestOn(s));
    // over the river, to the 擂台
    s.world.cross = 'crane_ferry';
    tick(s);
    finish(s);
    assert.equal(s.world.map, 'zhongzhou');
    for (let k = 0; k < 3; k++) {
      atPoi(s, 'lj_board', 'lj_board');
      pickText(s, '上擂台');
      continueEvent(s);
      pickText(s, `大比・第${['一', '二', '三'][k]}輪`);
      resolvePending(s, undefined, 'won');
    }
    assert.equal(s.vars.contest.over, 'won');
    assert.ok(s.flags.contest_won);
    assert.equal(inkOf(s), STROKES.contest.ink);
    assert.equal(s.player.items.kuishou_sword, 1);
    assert.equal(contestOn(s), null);
    // given up
    const t = paged(3306);
    lineDueNow(t, 'contest');
    untilEvent(t, 'pg_contest');
    pickText(t, '去臨江城');
    finish(t);
    t.world.cross = 'crane_ferry';
    tick(t);
    finish(t);
    atPoi(t, 'lj_board', 'lj_board');
    pickText(t, '上擂台');
    continueEvent(t);
    pickText(t, '認輸');
    finish(t);
    assert.equal(t.vars.contest.over, 'conceded');
    assert.equal(inkOf(t), 0);
    assert.ok(t.rumors.some((r) => r.text.includes(CONTEST_WINNER)));
    // said you would, never went: over without you
    const u = paged(3307);
    lineDueNow(u, 'contest');
    untilEvent(u, 'pg_contest');
    pickText(u, '去臨江城');
    finish(u);
    waitUntil(u, u.day + CONTEST_DAYS + 2);
    assert.equal(u.vars.contest.over, 'missed');
    assert.equal(inkOf(u), 0);
  } finally {
    useMap('donghuang');
  }
});

test('the secret realm: it opens beside you; in, past the stone man keeping it, the jade on the stone — taken, its ink; or not gone into (someone else has it, by the talk)', () => {
  const s = paged(3308);
  lineDueNow(s, 'secret');
  untilEvent(s, 'pg_secret');
  assert.match(s.pending.text, /一座秘境，偏偏在你身邊開了/);
  pickText(s, '走進去');
  continueEvent(s);
  assert.match(s.pending.text, /石人/);
  pickText(s, '動手');
  resolvePending(s, () => ({ i: s.pending.choices.findIndex((c) => c.text.includes('拿起來')) }), 'won');
  assert.equal(lineOf(s, 'secret').how, 'follow');
  assert.equal(inkOf(s), STROKES.secret.ink);
  assert.equal(s.player.items.tianming_yu, 1);
  const t = paged(3309);
  lineDueNow(t, 'secret');
  untilEvent(t, 'pg_secret');
  pickText(t, '不進去');
  finish(t);
  assert.equal(lineOf(t, 'secret').how, 'refuse');
  assert.ok(t.rumors.some((r) => r.text.includes('被一個路過的年輕人拿走了')));
});

test('「結嬰，天降異象。」: at the gate of 元嬰, the first time — let the book help (+15%, the 心魔 a fifth weaker, every time after; its ink), or form it yourself (never asked again)', () => {
  const s = paged(3310);
  const last = REALMS[3].stages.length - 1;
  Object.assign(s.player, { stage: last, xw: REALMS[3].req[last] });
  waitUntil(s, s.day + 1);
  assert.ok(lineOf(s, 'ying'));
  const plain = breakthroughInfo(s);
  const helped = breakthroughInfo(s, { fate: true });
  assert.ok(helped.parts.some(([k, v]) => k === '命簿助你' && v === 0.15));
  assert.ok(Math.abs(helped.chance - Math.min(0.95, plain.chance + 0.15)) < 1e-9);
  A.attemptBreakthrough(s, 0, { fate: true });
  finish(s);
  assert.equal(lineOf(s, 'ying').how, 'follow');
  assert.equal(inkOf(s), STROKES.ying.ink);
  assert.ok(s.flags.ying_fate);
  assert.equal(YING_FATE, 0.8);
  // (whatever came of it: back at the gate, the book still helps, unasked)
  Object.assign(s.player, { realm: 3, stage: last, xw: REALMS[3].req[last] });
  s.jie = null;
  assert.ok(breakthroughInfo(s).parts.some(([k]) => k === '命簿助你'));
  // formed yourself: the line goes by, and never helps
  const t = paged(3311);
  Object.assign(t.player, { stage: last, xw: REALMS[3].req[last] });
  waitUntil(t, t.day + 1);
  A.attemptBreakthrough(t, 0);
  finish(t);
  assert.equal(lineOf(t, 'ying').how, 'refuse');
  Object.assign(t.player, { realm: 3, stage: last, xw: REALMS[3].req[last] });
  t.jie = null;
  assert.ok(!breakthroughInfo(t, { fate: true }).parts.some(([k]) => k === '命簿助你'), 'asked only once');
});

test('望潮城\'s 散修會館: a stage where nobody asks your name and no book is read — three bouts, one after another, as they truly go', () => {
  const s = paged(3312);
  try {
    s.world.cross = 'crane_sea';
    tick(s);
    finish(s);
    assert.equal(s.world.map, 'wuhai');
    atPoi(s, 'wh_guild', 'wh_guild');
    assert.match(s.pending.text, /不問名字，不看命簿/);
    assert.ok(!s.pending.choices.some((c) => c.text.includes('獨眼')), 'one at a time');
    pickText(s, '阮七');
    resolvePending(s, undefined, 'won');
    assert.ok(s.flags.wh_guild_1);
    atPoi(s, 'wh_guild', 'wh_guild');
    assert.ok(s.pending.choices.some((c) => c.text.includes('獨眼的老舵手')));
  } finally {
    useMap('donghuang');
  }
});
