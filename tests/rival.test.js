// 命簿的第一行與第五行 (2.1「命中注定」, docs/2.1命中注定做法.md 一、二): 「得一部地品功法。」— a dying old
// cultivator falls at your feet with 《潮生訣》 (a 地品 manual at its full only from 元嬰中期); take it (the book's
// way: its ink), or not (a young man in white picks it up: your rival, sooner and stronger). 「宿敵。」— the 天驕 the
// book wrote for you, a little stronger than you each time, up to five times a year or so apart, yielding rather
// than dying; beat him twice and his line is done.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import { TECHS } from '../src/content/techniques.js';
import { FOES } from '../src/content/foes.js';
import { techMult, rateParts } from '../src/core/cultivation.js';
import { learnTech } from '../src/core/effects.js';
import { newReport } from '../src/core/time.js';
import { power } from '../src/core/cultivation.js';
import { openPage, writeLine, lineOf, inkOf, STROKES } from '../src/world/page.js';
import { rivalOf, makeRival, rivalPower, RIVAL_EDGE, RIVAL_EDGE_MANUAL, RIVAL_GAP } from '../src/world/rival.js';
import { boardText } from '../src/content/events/zhongzhou.js';
import { continueEvent } from '../src/core/events.js';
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

/** A line written today with its day a few days off, and that day come. */
function lineDueNow(s, id) {
  const L = writeLine(s, id, 3);
  waitUntil(s, L.due);
  return L;
}

test('《潮生訣》: a 地品 manual of water — short of 元嬰中期 about what a 玄品 gives, at its full from then; no worse a choice than what you had', () => {
  const t = TECHS.chaosheng;
  assert.equal(t.grade, '地品下');
  const p = { realm: 3, stage: 3 };
  assert.equal(techMult(p, t), t.under);
  assert.equal(techMult({ realm: 4, stage: 0 }, t), t.under);
  assert.equal(techMult({ realm: 4, stage: 1 }, t), t.mult);
  assert.equal(techMult({ realm: 1, stage: 0 }, TECHS.qingyun), TECHS.qingyun.mult, 'the old manuals as they were');
  // learnt with 青雲心法 in practice: taken up (worth more now); with 玄水真經（殘）, as good for now: kept as it was
  const s = fresh(3201);
  Object.assign(s.player, { realm: 3, stage: 0, techs: ['qingyun'], tech: 'qingyun' });
  learnTech(s, 'chaosheng', newReport());
  assert.equal(s.player.tech, 'chaosheng');
  assert.equal(rateParts(s).tech, techMult(s.player, t) + (s.player.root.els.includes('水') ? t.elemBonus : 0));
  const u = fresh(3202);
  Object.assign(u.player, { realm: 3, stage: 0, techs: ['xuanshui'], tech: 'xuanshui' });
  learnTech(u, 'chaosheng', newReport());
  assert.equal(u.player.tech, 'xuanshui', 'no better yet');
});

test('the first line\'s day: an old cultivator falls at your feet with 《潮生訣》 — heal him and he dies all the same; take the book and its ink is on you', () => {
  const s = paged(3203);
  lineDueNow(s, 'manual');
  untilEvent(s, 'pg_manual');
  assert.match(s.pending.text, /潮生訣/);
  assert.match(s.pending.text, /命簿上說，我今天死在這裡/);
  pickText(s, '先替他療傷');
  continueEvent(s);
  assert.match(s.pending.text, /沒用的/);
  pickText(s, '收下');
  finish(s);
  assert.equal(lineOf(s, 'manual').how, 'follow');
  assert.equal(inkOf(s), STROKES.manual.ink);
  assert.ok(s.player.techs.includes('chaosheng'));
  assert.equal(rivalOf(s), null, 'no rival yet');
});

test('not taken: a young man in white picks the book up — your rival, sooner (in two to four months) and a little stronger, with your manual', () => {
  const s = paged(3204);
  lineDueNow(s, 'manual');
  untilEvent(s, 'pg_manual');
  pickText(s, '不要');
  finish(s);
  assert.equal(lineOf(s, 'manual').how, 'refuse');
  assert.equal(inkOf(s), 0);
  assert.ok(!s.player.techs.includes('chaosheng'));
  const R = rivalOf(s);
  assert.ok(R && R.manual, 'he has it');
  const L = lineOf(s, 'rival');
  assert.ok(L && L.due - s.day >= 60 && L.due - s.day <= 120, 'the rival\'s line, brought forward');
  const P = power(s);
  assert.equal(rivalPower(s, P), Math.round(P * RIVAL_EDGE_MANUAL));
  waitUntil(s, L.due);
  untilEvent(s, 'pg_rival');
  assert.match(s.pending.text, /潮生訣/, 'the book at his belt');
});

test('the rival: a little stronger than you each time; fight him (its ink), walk past him (none); he yields rather than dies; on the 天驕榜 once he has come; beaten twice, his line is done', () => {
  const s = paged(3205);
  assert.ok(FOES.sudi.rt.yield > 0, 'he yields');
  lineDueNow(s, 'rival');
  untilEvent(s, 'pg_rival');
  const R = rivalOf(s);
  assert.ok(R.name);
  assert.match(s.pending.text, new RegExp(`我叫${R.name}`));
  assert.equal(rivalPower(s, 1000), Math.round(1000 * RIVAL_EDGE));
  // fought, and beaten: the line's ink; he comes again in a year or so
  pickText(s, '拔劍');
  resolvePending(s, undefined, 'won');
  assert.equal(R.won, 1);
  assert.equal(lineOf(s, 'rival').how, 'follow');
  assert.equal(inkOf(s), STROKES.rival.ink);
  assert.match(boardText(s), new RegExp(`第九十名：${R.name}`), 'on the board');
  const x = s.sched.find((e) => e.ev === 'pg_rival_again');
  assert.ok(x && x.due - s.day >= RIVAL_GAP[0] && x.due - s.day <= RIVAL_GAP[1]);
  // the next time: walked past — no ink
  waitUntil(s, x.due);
  untilEvent(s, 'pg_rival_again');
  assert.match(s.pending.text, /上一回，是你贏/);
  pickText(s, '不理他');
  finish(s);
  assert.equal(R.met, 2);
  assert.equal(inkOf(s), STROKES.rival.ink);
  // and again: fought, lost — ink; again: fought, won — twice beaten, his line done
  for (const how of ['lost', 'won']) {
    const y = s.sched.find((e) => e.ev === 'pg_rival_again');
    waitUntil(s, y.due);
    untilEvent(s, 'pg_rival_again');
    pickText(s, '拔劍');
    resolvePending(s, undefined, how);
  }
  assert.equal(R.won, 2);
  assert.equal(R.lost, 1);
  assert.equal(inkOf(s), STROKES.rival.ink + 2);
  assert.ok(R.done && s.flags.rival_done);
  assert.ok(!s.sched.some((e) => e.ev === 'pg_rival_again'), 'he does not come again');
  assert.ok(s.rumors.some((r) => r.text.includes(`${R.name}，好些年沒有人見過他出手了`)));
});

test('the rival comes at most five times; on the sea he cannot find you (he comes when you are ashore)', () => {
  const s = paged(3206);
  makeRival(s);
  lineDueNow(s, 'rival');
  untilEvent(s, 'pg_rival');
  pickText(s, '不理他');
  finish(s);
  for (let k = 0; k < 4; k++) {
    const y = s.sched.find((e) => e.ev === 'pg_rival_again');
    assert.ok(y, `he comes again (${k + 2})`);
    waitUntil(s, y.due);
    untilEvent(s, 'pg_rival_again');
    pickText(s, '不理他');
    finish(s);
  }
  assert.equal(rivalOf(s).met, 5);
  assert.ok(rivalOf(s).done, 'five times: written out');
  assert.equal(inkOf(s), 0, 'never fought him: no ink');
});
