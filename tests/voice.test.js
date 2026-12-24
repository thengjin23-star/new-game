// 命中注定 (2.1, docs/2.1命中注定做法.md 二、三): the old voice — 修為灌頂, 神功秘籍, 無敵天賦, three times a year or
// so apart once your page has a line settled on it; each taken real, and ink. 林塵's black ring (the same voice):
// thrown into the 大江 at your word, if he trusts you enough. 葉孤寒 and 林塵's second fight, by the 劍池 on 天元三千
// 零二十六年九月十五 (the book's way, or as they truly stand). 蘇清瑤, alive after the night: no next page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import { EVENTS } from '../src/content/index.js';
import { startEvent } from '../src/core/events.js';
import { dayAt } from '../src/core/calendar.js';
import { openPage, writeLine, settle, inkOf, VOICE_FIRST, VOICE_GAP } from '../src/world/page.js';
import { duel2As, duel2Due } from '../src/world/duel.js';
import { fateLine } from '../src/world/ending.js';
import { fresh, resolvePending, waitUntil, finish, pickText } from './helpers.js';

/** A 金丹 past the night of the blood moon, the first stroke on their page today. */
function paged(seed) {
  const s = fresh(seed);
  Object.assign(s.flags, { opening_done: true, blood_night_done: true, finger_done: true, page_first: true, sea_sleep: true });
  Object.assign(s.player, { realm: 3, stage: 0, hp: 99999 });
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

/** The old voice's next coming: wait for it, at night. */
function voiceNight(s) {
  const x = s.sched.find((e) => e.ev === 'pg_voice');
  assert.ok(x, 'it is coming');
  waitUntil(s, x.due);
  s.tod = 21;
  untilEvent(s, 'pg_voice');
}

test('the old voice: once a line on your page is settled, it comes at night — 修為灌頂, 神功秘籍, 無敵天賦, a year or so apart; each taken is real, and ink; then it comes no more', () => {
  const s = paged(3401);
  s.sys.lv = 5;
  writeLine(s, 'manual', 1);
  settle(s, 'manual', 'refuse');
  const x = s.sched.find((e) => e.ev === 'pg_voice');
  assert.ok(x && x.due - s.day >= VOICE_FIRST[0] && x.due - s.day <= VOICE_FIRST[1]);
  // the first: 修為灌頂 — taken
  voiceNight(s);
  assert.match(s.pending.text, /灌一口修為/);
  assert.match(s.pending.text, /本系統不提供修為灌頂/);
  const xw = s.player.xw;
  pickText(s, '「好。」');
  assert.match(s.pending.result.text, /修為漲了一大截/);
  finish(s);
  assert.ok(s.player.xw > xw);
  assert.equal(inkOf(s), 2);
  assert.ok(s.flags.voice_met);
  const y = s.sched.find((e) => e.ev === 'pg_voice');
  assert.ok(y && y.due - s.day >= VOICE_GAP[0] && y.due - s.day <= VOICE_GAP[1]);
  // the second: 神功秘籍 — not taken
  voiceNight(s);
  assert.match(s.pending.text, /九霄/);
  pickText(s, '「不要。」');
  assert.match(s.pending.result.text, /我還會再來的/);
  finish(s);
  assert.ok(!s.player.arts.includes('jiuxiao'));
  assert.equal(inkOf(s), 2);
  // the third: 無敵天賦 — taken; and no more
  const wu = s.player.attrs.wuxing;
  voiceNight(s);
  assert.match(s.pending.text, /最後一次/);
  pickText(s, '「好。」');
  finish(s);
  assert.equal(s.player.attrs.wuxing, Math.min(10, wu + 3));
  assert.equal(inkOf(s), 4);
  assert.ok(s.flags.voice_done);
  assert.ok(!s.sched.some((e) => e.ev === 'pg_voice'));
});

test('the old voice refused all three times: it goes, and the system is proud of you', () => {
  const s = paged(3402);
  s.sys.lv = 5;
  writeLine(s, 'manual', 1);
  settle(s, 'manual', 'refuse');
  let mind;
  for (let k = 0; k < 3; k++) {
    voiceNight(s);
    // (resting while you wait settles it a little too: so it is measured right here)
    mind = s.player.mind;
    pickText(s, '「不要。」');
    if (k === 2) assert.match(s.pending.result.text, /以宿主為榮/);
    finish(s);
  }
  assert.equal(inkOf(s), 0);
  assert.ok(s.flags.voice_done);
  assert.equal(s.player.mind, Math.min(100, mind + 5));
});

test('林塵\'s black ring: told of the voice, he owns to it; trusting you little, he will not throw it away — enough, and it goes into the 大江 (his fights after go as they truly stand)', () => {
  const s = paged(3403);
  const lin = s.npcs.lin_chen;
  Object.assign(lin, { alive: true, met: true, loc: 'shangguan', favor: 30 });
  Object.assign(s.flags, { lin_zz_met: true });
  assert.ok(!EVENTS.lin_ring.cond(s), 'not before the voice has come to you');
  s.flags.voice_met = true;
  assert.ok(EVENTS.lin_ring.cond(s));
  startEvent(s, 'lin_ring');
  assert.match(s.pending.text, /被退婚那年/);
  pickText(s, '扔進大江');
  assert.match(s.pending.result.text, /沒有它，我在青石鎮就死了/);
  finish(s);
  assert.ok(s.flags.lin_ring_asked && !s.flags.lin_ring_thrown);
  assert.ok(!EVENTS.lin_ring.cond(s), 'not asked again till he trusts you more');
  lin.favor = 70;
  assert.ok(EVENTS.lin_ring.cond(s));
  startEvent(s, 'lin_ring');
  pickText(s, '扔進大江');
  assert.match(s.pending.result.text, /江底很深很深的地方/);
  finish(s);
  assert.ok(s.flags.lin_ring_thrown);
  assert.ok(!EVENTS.lin_ring.cond(s));
  s.sys.lv = 5;
  assert.match(fateLine(s, 'lin_chen'), /被水洇開了/);
});

test('the second fight by the 劍池: the book has it even (or, the first gone even, 葉孤寒\'s); the ring in the river, as they truly stand — put about three months ahead, and gone by without you as it went', () => {
  const s = paged(3404);
  Object.assign(s.flags, { duel_done: true });
  s.vars.duel = 'ye';
  assert.ok(duel2Due(s));
  assert.equal(duel2As(s), 'draw');
  s.vars.duel = 'draw';
  assert.equal(duel2As(s), 'ye');
  s.flags.lin_ring_thrown = true;
  assert.equal(duel2As(s), 'ye');
  delete s.flags.lin_ring_thrown;
  s.vars.duel = 'lin_dead';
  assert.ok(!duel2Due(s), 'no second fight with him dead');
  // by the calendar
  s.vars.duel = 'ye';
  waitUntil(s, dayAt(14, 6, 16));
  assert.ok(s.flags.duel2_notice);
  assert.ok(s.sched.some((x) => x.ev === 'zz_duel2' && x.node === 'tianjian'));
  waitUntil(s, dayAt(14, 9, 16));
  assert.equal(s.vars.duel2, 'draw');
  assert.ok(s.rumors.some((r) => r.text.includes('劍池邊') && r.text.includes('平手')));
  s.sys.lv = 5;
  assert.match(fateLine(s, 'lin_chen'), /第二戰，平/);
  assert.match(fateLine(s, 'ye_guhan'), /兩個字/);
});

test('seen by the 劍池 with your own eyes: the fight, and the book\'s line for it', () => {
  const s = paged(3405);
  Object.assign(s.flags, { duel_done: true });
  s.vars.duel = 'draw';
  s.sys.lv = 5;
  startEvent(s, 'zz_duel2');
  assert.match(s.pending.text, /劍池/);
  assert.match(s.pending.text, /這一筆，它要我還回來/);
  finish(s);
  assert.equal(s.vars.duel2, 'ye');
});

test('蘇清瑤, alive after the night: she comes to tell you she has no next page; out to sea with you, she lives in 望潮城', () => {
  const s = paged(3406);
  const su = s.npcs.su_qingyao;
  Object.assign(su, { alive: true, met: true, loc: 'linjiang' });
  waitUntil(s, s.day + 1);
  const x = s.sched.find((e) => e.ev === 'su_nopage');
  assert.ok(x && x.due - s.day >= 59 && x.due - s.day <= 120);
  waitUntil(s, x.due);
  untilEvent(s, 'su_nopage');
  assert.match(s.pending.text, /我沒有下一頁了/);
  pickText(s, '跟我出海');
  finish(s);
  assert.equal(su.loc, 'wangchao');
  assert.ok(s.flags.su_at_sea && s.flags.su_nopage_seen);
  s.sys.lv = 5;
  assert.match(fateLine(s, 'su_qingyao'), /寫到三〇二二年，就沒有了/);
  // dead on the night: she never comes
  const t = paged(3407);
  t.npcs.su_qingyao.alive = false;
  waitUntil(t, t.day + 200);
  assert.ok(!t.flags.su_nopage_sched);
});
