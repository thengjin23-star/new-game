// 第三章's people and their days (2.2「擺渡人」, docs/2.2擺渡人做法.md 四; world/beats3.js, content/events/years3.js):
// 錢半仙 goes at eighty and leaves his last book at the 茶樓 (the fourth thing that tells who the ferryman is); the
// third of 林塵 and 葉孤寒's fights, by the river at 鶴歸渡 — as the book has it, or not; the letter that finds you when
// 王二 falls ill, and the system's waking (which may be turned off); 趙虎's night at the street corner; 阿土, out to sea
// to find you, and the line on your page: 「收徒。」 And old saves that come in past each of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as A from '../src/core/actions.js';
import { useMap } from '../src/world/atlas.js';
import { continueEvent, choose } from '../src/core/events.js';
import { ANNALS } from '../src/content/annals.js';
import { storiesOf } from '../src/content/stories.js';
import { checkFeats } from '../src/world/feats.js';
import { nextGoal } from '../src/world/guide.js';
import { hasClue } from '../src/world/ferryman.js';
import { fateLine } from '../src/world/ending.js';
import { BANXIAN_DAY, DUEL3_DAY, DUEL3_NOTICE, WANGER_ILL, ZHAO_DAY, ATU_DAY, ATU_WAIT, runBeats3 } from '../src/world/beats3.js';
import { openPage, lineOf, inkOf, pageCard } from '../src/world/page.js';
import { fresh, resolvePending, goToPoi, goTo, pickText, finish, waitUntil } from './helpers.js';

const heard = (s, text) => s.rumors.some((r) => r.text.includes(text));

/** Pick a choice, and go on past what it says. */
function go(s, text) {
  pickText(s, text);
  if (s.pending?.result) continueEvent(s);
}

/** Rest where you are until this card comes up (finishing whatever else comes first). */
function until(s, id, tries = 30) {
  for (let k = 0; k < tries && s.pending?.id !== id; k++) {
    if (s.pending) finish(s);
    else E.rest(s, 2);
  }
  assert.equal(s.pending?.id, id);
}

/** Through what comes first, one card at a time, up to this one. */
function upTo(s, id) {
  for (let k = 0; k < 20 && s.pending && s.pending.id !== id; k++) {
    if (s.pending.notice || s.pending.result) continueEvent(s);
    else choose(s, s.pending.choices.filter((c) => !c.disabled)[0].i);
  }
  assert.equal(s.pending?.id, id);
}

/** At a place, until this card comes up. */
function at(s, poi, id) {
  goToPoi(s, poi);
  resolvePending(s);
  E.interact(s, { kind: 'poi', id: poi });
  for (let k = 0; k < 5 && s.pending?.id !== id; k++) {
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: poi });
  }
  assert.equal(s.pending?.id, id);
}

/** 金丹, the night of the blood moon behind (in 青石鎮); the system at 五級; the people of 東荒 met. */
function later(seed, { realm = 3 } = {}) {
  const s = fresh(seed);
  s.flags.opening_done = true;
  Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true, blood_night_done: true });
  Object.assign(s.player, { realm, stage: 0, hp: 9999 });
  s.vars.night = { day: 3600, phase: 4, place: 'qingshi', ink: 0, landed: {}, blocked: 0, cut: 0, eaten: 0, held: {}, done: true };
  s.sys.bound = true;
  s.sys.lv = 5;
  for (const id of ['qian_banxian', 'wang_er', 'zhao_hu', 'lin_chen', 'ye_guhan']) s.npcs[id].met = true;
  s.tod = 10;
  return s;
}

test('錢半仙: at eighty he goes, the 茶樓 has no more of his tales; his last book waits there — the half he never told, and the fourth thing about the ferryman', () => {
  const s = later(5101);
  s.flags.banxian_past = true;
  waitUntil(s, BANXIAN_DAY);
  assert.ok(!s.npcs.qian_banxian.alive && s.flags.banxian_gone);
  assert.ok(heard(s, '錢半仙走了，八十歲'));
  const st0 = storiesOf(s).find((x) => x.id === 'banxian');
  assert.match(st0.next, /茶樓的夥計替他收著一本書/);
  assert.ok(!hasClue(s, 'swallow'), 'not on the night at 白鶴渡: no swirl seen');
  at(s, 'teahouse_market', 'yr_banxian_book');
  go(s, '翻開來看');
  assert.match(s.pending.text, /船頭站著一個人，手裡拿著一根竿子/);
  assert.match(s.pending.text, /扉頁上有一行小字/, 'one who believed him: a line for you');
  pickText(s, '把書收好');
  finish(s);
  assert.ok(s.player.items.banxian_book, 'the book');
  assert.ok(hasClue(s, 'swallow'), 'the fourth thing (for one not at 白鶴渡 that night)');
  assert.ok(ANNALS.find((a) => a.id === 'banxian_book').got(s));
  const st = storiesOf(s).find((x) => x.id === 'banxian');
  assert.match(st.end, /船頭站著一個撐竿的/);
  assert.match(fateLine(s, 'qian_banxian'), /最後一本書/);
  // the 茶樓 after him: no more of his tales
  for (let k = 0; k < 3; k++) {
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: 'teahouse_market' });
    assert.notEqual(s.pending?.id, 'market_storyteller');
  }
});

test('錢半仙: one the night of the blood moon took has no book; a save past 3031 has him gone and the book waiting', () => {
  const s = later(5102);
  s.npcs.qian_banxian.alive = false;
  s.npcs.qian_banxian.nightTorn = true;
  waitUntil(s, BANXIAN_DAY + 5);
  assert.ok(!s.flags.banxian_gone && !heard(s, '錢半仙走了'));
  assert.match(fateLine(s, 'qian_banxian'), /被撕掉了/);
  // an old save, opened in 3035
  const t = later(5103);
  t.day = BANXIAN_DAY + 4 * 360;
  runBeats3(t);
  assert.ok(!t.npcs.qian_banxian.alive && t.flags.banxian_gone, 'gone, as the years went');
  at(t, 'teahouse_market', 'yr_banxian_book');
});

/** 林塵 and 葉孤寒, the first two fought (the first 葉孤寒's, the second even, as the book has it). */
function twoFought(seed, more = {}) {
  const s = later(seed);
  Object.assign(s.flags, { lin_zz: true, lin_zz_met: true, duel_done: true, duel2_done: true }, more);
  s.vars.duel = 'ye';
  s.vars.duel2 = 'draw';
  return s;
}

/** Over the river to 中州, and down to 鶴歸渡 on the day. */
function toHeguidu(s) {
  s.world.cross = 'crane_ferry';
  E.step(s, 0.05, null);
  finish(s);
  assert.equal(s.world.map, 'zhongzhou');
  goTo(s, 'heguidu');
  E.step(s, 0.05, null);
  finish(s);
}

test('第三戰: put about three months ahead; at 鶴歸渡 on the day, the ink on 葉孤寒\'s wrist — watched, it is 林塵\'s, and the book has its three', () => {
  const s = twoFought(5201);
  try {
    const st0 = storiesOf(s).find((x) => x.id === 'lin');
    assert.match(st0.next, /三戰，還剩一戰/);
    waitUntil(s, DUEL3_NOTICE);
    assert.ok(heard(s, '第三場，要在水邊'));
    toHeguidu(s);
    waitUntil(s, DUEL3_DAY);
    until(s, 'yr_duel3');
    assert.match(s.pending.text, /老船夫的船泊在江心/);
    assert.match(s.pending.text, /像是有誰拉住了他的手腕/);
    assert.match(s.pending.text, /一縷很淡很淡的墨/, '五級: the ink seen');
    pickText(s, '看著');
    assert.match(s.pending.result.text, /三場，湊齊了/);
    finish(s);
    assert.equal(s.vars.duel3, 'lin');
    assert.match(fateLine(s, 'ye_guhan'), /三個字，都寫上了/);
    assert.match(fateLine(s, 'lin_chen'), /第三戰，勝/);
    const st = storiesOf(s).find((x) => x.id === 'lin');
    assert.match(st.end, /第三戰，他贏了/);
    // only once, and no word of it after (you were there)
    waitUntil(s, DUEL3_DAY + 5);
    assert.ok(!heard(s, '打了第三場'));
  } finally {
    useMap('donghuang');
  }
});

test('第三戰: the ink pushed off his wrist (a 化神\'s hand), it is even — the book\'s third word smudged; the ring in the river, even too', () => {
  const s = twoFought(5202);
  try {
    Object.assign(s.player, { realm: 5, stage: 8 });
    toHeguidu(s);
    waitUntil(s, DUEL3_DAY);
    until(s, 'yr_duel3');
    pickText(s, '出手');
    assert.ok(s.pending.result.check?.ok, 'pushed off');
    assert.match(s.pending.result.text, /這一筆，是你改的/);
    finish(s);
    assert.equal(s.vars.duel3, 'draw');
    assert.ok(s.flags.duel3_hand);
    assert.match(fateLine(s, 'ye_guhan'), /墨洇開了/);
  } finally {
    useMap('donghuang');
  }
  // 林塵 without the black ring: as they truly stand
  const t = twoFought(5203, { lin_ring_thrown: true });
  t.vars.duel2 = 'ye';
  try {
    toHeguidu(t);
    waitUntil(t, DUEL3_DAY);
    until(t, 'yr_duel3');
    assert.match(t.pending.text, /林塵的手上，空空的/);
    assert.match(t.pending.text, /這是第二次/);
    assert.ok(!t.pending.choices.some((c) => c.text.includes('出手')), 'no ink to push off');
    finish(t);
    assert.equal(t.vars.duel3, 'draw');
  } finally {
    useMap('donghuang');
  }
});

test('第三戰: gone by without you, as the book has it (word of it after); 林塵 dead, there is none; an old save past it hears of it once', () => {
  const s = twoFought(5204);
  waitUntil(s, DUEL3_DAY + 2);
  assert.equal(s.vars.duel3, 'lin');
  assert.ok(heard(s, '三場，湊齊了'));
  assert.ok(!s.sched.some((x) => x.ev === 'yr_duel3'), 'the day gone: nothing waits');
  const t = twoFought(5205);
  t.npcs.lin_chen.alive = false;
  waitUntil(t, DUEL3_DAY + 2);
  assert.ok(!t.flags.duel3_done && !heard(t, '第三場'));
  const u = twoFought(5206);
  u.day = DUEL3_DAY + 300;
  runBeats3(u);
  assert.equal(u.vars.duel3, 'lin');
  assert.equal(u.rumors.filter((r) => r.text.includes('打了第三場')).length, 1);
  assert.ok(!heard(u, '要在水邊'), 'no word ahead of a day long past');
});

test('王二 falls ill: the letter finds you (on the sea, by 上官家\'s boat); the system wakes you for it — or, turned off, does not', () => {
  const s = later(5301);
  s.flags.wanger_married = true;
  s.flags.taught_xiaoshi = true;
  waitUntil(s, WANGER_ILL - 1);
  A.startSeclusion(s, 60, 0);
  A.tickSeclusion(s, 1e12);
  assert.equal(s.day, WANGER_ILL, 'woken on the day');
  assert.ok(s.flags.wg_woken);
  assert.ok(s.flags.wanger_dying);
  A.endSeclusionEarly?.(s, 1e12);
  // (it comes before whatever can wait)
  upTo(s, 'yr_wanger_letter');
  assert.match(s.pending.text, /爺爺病了/);
  assert.match(s.pending.text, /——阿土/);
  assert.match(s.pending.text, /小石的字，是你教的/);
  finish(s);
  assert.ok(s.flags.wanger_letter2);
  assert.equal(nextGoal(s)?.key, 'wanger');
  // home, and your word to him
  goTo(s, 'qingshi_town');
  E.step(s, 0.05, null);
  upTo(s, 'town_wanger_deathbed');
  pickText(s, '我答應你');
  finish(s);
  assert.ok(s.flags.promise_atu && !s.npcs.wang_er.alive);
  assert.notEqual(nextGoal(s)?.key, 'wanger');
  const st = storiesOf(s).find((x) => x.id === 'wanger');
  assert.ok(st.steps.some((x) => /阿土的信/.test(x.label)));
  // turned off: the year goes by in seclusion, nobody wakes you
  const t = later(5302);
  t.flags.wanger_married = true;
  t.flags.wake_letters_off = true;
  waitUntil(t, WANGER_ILL - 1);
  A.startSeclusion(t, 60, 0);
  A.tickSeclusion(t, 1e12);
  assert.ok(t.day >= WANGER_ILL + 59, 'sat through');
  assert.ok(!t.flags.wg_woken);
  // at sea: 上官家's boat brings it
  const u = later(5303);
  u.flags.wanger_married = true;
  waitUntil(u, WANGER_ILL - 3);
  u.world.cross = 'crane_sea';
  E.step(u, 0.05, null);
  finish(u);
  try {
    assert.equal(u.world.map, 'wuhai');
    waitUntil(u, WANGER_ILL);
    until(u, 'yr_wanger_letter');
    assert.match(u.pending.text, /上官家的樓船/);
  } finally {
    useMap('donghuang');
  }
});

test('趙虎: changed, he goes old at the 豆花攤 and is seen to; not, the street corner — in 青石鎮 that night, the knife stopped or his body buried; elsewhere, as written', () => {
  const s = later(5401);
  s.flags.zhao_changed = true;
  waitUntil(s, ZHAO_DAY);
  assert.ok(!s.npcs.zhao_hu.alive);
  assert.equal(s.vars.zhao_end, 'old');
  assert.ok(heard(s, '豆花攤的人給他送的終'));
  assert.match(fateLine(s, 'zhao_hu'), /兩句都沒有兌現/);
  // in 青石鎮 that night: the knife stopped
  const t = later(5402);
  waitUntil(t, ZHAO_DAY - 1);
  goTo(t, 'qingshi_town');
  E.step(t, 0.05, null);
  finish(t);
  waitUntil(t, ZHAO_DAY);
  until(t, 'yr_zhao');
  assert.match(t.pending.text, /日子，是今夜/);
  pickText(t, '攔下那一刀');
  finish(t);
  assert.ok(t.npcs.zhao_hu.alive);
  assert.equal(t.vars.zhao_end, 'saved');
  waitUntil(t, ZHAO_DAY + 5);
  assert.ok(t.npcs.zhao_hu.alive, 'and the book does not come back for him');
  assert.match(fateLine(t, 'zhao_hu'), /那一夜你在街角/);
  checkFeats(t);
  assert.ok(t.vars.feats.zhao_end !== undefined);
  // not stopped, but buried
  const u = later(5403);
  waitUntil(u, ZHAO_DAY - 1);
  goTo(u, 'qingshi_town');
  E.step(u, 0.05, null);
  finish(u);
  waitUntil(u, ZHAO_DAY);
  until(u, 'yr_zhao');
  go(u, '不插手');
  pickText(u, '替他收屍');
  finish(u);
  assert.ok(!u.npcs.zhao_hu.alive);
  assert.equal(u.vars.zhao_end, 'buried');
  assert.match(fateLine(u, 'zhao_hu'), /收屍的是你/);
  // elsewhere: as written
  const v = later(5404);
  waitUntil(v, ZHAO_DAY + 3);
  assert.equal(v.vars.zhao_end, 'street');
  assert.ok(heard(v, '沒有人去收'));
  assert.match(fateLine(v, 'zhao_hu'), /這一行，寫完了/);
  // the night took him: nothing
  const w = later(5405);
  w.npcs.zhao_hu.alive = false;
  w.npcs.zhao_hu.nightTorn = true;
  waitUntil(w, ZHAO_DAY + 3);
  assert.ok(!w.vars.zhao_end);
});

/** Your word given to 王二; a page with its first stroke. */
function promised(seed) {
  const s = later(seed);
  Object.assign(s.flags, { wanger_married: true, promise_atu: true, page_first: true });
  s.npcs.wang_er.alive = false;
  openPage(s);
  s.sched = s.sched.filter((x) => x.ev !== 'pg_write');
  return s;
}

test('阿土: out to sea to find you, your page has 「收徒。」 — taken as your disciple (its ink), or given something and let go (no ink)', () => {
  const s = promised(5501);
  waitUntil(s, ATU_DAY);
  assert.ok(heard(s, '逢人就問一個名字'));
  assert.ok(lineOf(s, 'disciple') && !lineOf(s, 'disciple').how, 'the line on your page');
  assert.ok(pageCard(s).lines.some((l) => l.includes('收徒。') && l.includes('阿土來找你的時候')));
  const st0 = storiesOf(s).find((x) => x.id === 'wanger');
  assert.match(st0.next, /阿土在望潮城的碼頭上等你/);
  const ink = inkOf(s);
  s.world.cross = 'crane_sea';
  E.step(s, 0.05, null);
  try {
    until(s, 'yr_atu');
    assert.match(s.pending.text, /修仙，是為了什麼/);
    assert.match(s.pending.text, /有一行字亮了：「收徒。」/);
    pickText(s, '收他為徒');
    assert.match(s.pending.result.text, /師父/);
    finish(s);
    assert.equal(lineOf(s, 'disciple').how, 'follow');
    assert.equal(inkOf(s), ink + 1, 'its ink');
    assert.ok(s.flags.atu_disciple);
    checkFeats(s);
    assert.ok(s.vars.feats.atu !== undefined);
    assert.match(storiesOf(s).find((x) => x.id === 'wanger').end, /叫你師父/);
  } finally {
    useMap('donghuang');
  }
  // a word, and he goes his own way: the line not gone along with
  const t = promised(5502);
  waitUntil(t, ATU_DAY);
  const ink2 = inkOf(t);
  t.world.cross = 'crane_sea';
  E.step(t, 0.05, null);
  try {
    until(t, 'yr_atu');
    pickText(t, '給他一句話');
    assert.match(t.pending.result.text, /墨沒有落下去/);
    finish(t);
    assert.equal(lineOf(t, 'disciple').how, 'refuse');
    assert.equal(inkOf(t), ink2);
    assert.ok(t.flags.atu_met && !t.flags.atu_disciple);
  } finally {
    useMap('donghuang');
  }
});

test('阿土: not on the sea in his four months, he goes on to the islands; no word to 王二, only word of him; an old save past it, he comes a month or two on', () => {
  const s = promised(5601);
  waitUntil(s, ATU_DAY + ATU_WAIT + 2);
  assert.ok(s.vars.atu.left);
  assert.equal(lineOf(s, 'disciple').how, 'left');
  assert.ok(heard(s, '我來過'));
  assert.ok(!s.sched.some((x) => x.ev === 'yr_atu'));
  // never gave 王二 your word
  const t = later(5602);
  t.flags.wanger_married = true;
  waitUntil(t, ATU_DAY + 1);
  assert.ok(!t.vars.atu);
  assert.ok(heard(t, '要出海去找一個人'));
  // an old save, opened in 3064
  const u = promised(5603);
  u.day = ATU_DAY + 2 * 360;
  runBeats3(u);
  assert.ok(u.vars.atu && u.vars.atu.land >= u.day + 30 && u.vars.atu.land <= u.day + 60);
  assert.ok(!heard(u, '逢人就問一個名字'), 'not yet');
  waitUntil(u, u.vars.atu.land);
  assert.ok(heard(u, '逢人就問一個名字'));
});
