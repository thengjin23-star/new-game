// How your page ends, at 歸墟's bottom (2.3 Q4, docs/2.3歸墟做法.md 二.4–5、三; content/events/xu.js xd_end, xd_water,
// xu_double; world/xu.js): reach out to 墨色的你 and it goes back into you (keep); bring it down and walk into the last of
// the 天河's water (wash); the finger with you, write a line with it — yours, or 蘇清瑤's next page; and the finger,
// thrown in where the water runs out. Each set out with what it costs before you choose; chosen, it stays chosen.
// And on land, at 墨 9, another you at night.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { useMap } from '../src/world/atlas.js';
import { choose, continueEvent, startEvent, endRealFight, pickEvent } from '../src/core/events.js';
import { advance, newReport } from '../src/core/time.js';
import { pageEnd, pageKept, pageClosed, luckOf, KEPT_LUCK, inkOf, pace, startInk, boardRank } from '../src/world/page.js';
import { regionAt, collides } from '../src/world/terrain.js';
import { meetScene, sceneUp, scenesOf } from '../src/world/director.js';
import { SCENE_OF_EVENT } from '../src/world/scenes.js';
import { FOES } from '../src/content/foes.js';
import { NOT_IN_BOOK } from '../src/content/codex.js';
import { storiesOf } from '../src/content/stories.js';
import { chapter2Fates, chapter2Next, fateLine } from '../src/world/ending.js';
import { INK_FOUND } from '../src/world/combat.js';
import {
  goDown, inkSelfUp, inkSelfDown, inkSelfBeaten, canThrow, canWrite, canWash, pageWords,
  doubleOf, doubleUp, doubleDays, doublePower, doubleWords, INK_DOUBLE, DOUBLE_FIRST, DOUBLE_GAP, DOUBLE_STAYS, DOUBLE_EDGE, INK_SELF_TOP,
} from '../src/world/xu.js';
import { fightPower } from '../src/core/cultivation.js';
import { NODES } from '../src/world/map.js';
import { fresh, resolvePending, goToPoi, pickText } from './helpers.js';

const DT = 1 / 30;

/** Down at 墟底 on his boat, a 元嬰 whose page has words (and, with finger, the finger at the wrist, its matter settled). */
function down(seed, { ink = 6, finger = false, lines = [] } = {}) {
  const s = fresh(seed);
  Object.assign(s.flags, { opening_done: true, chapter1_done: true, zhongzhou_crossed: true, blood_night_done: true, ferry_told: true, page_first: true });
  Object.assign(s.player, { realm: 4, stage: 1, weapon: 'qinggang_sword', injury: 0 });
  s.vars.page = { ink, lines: lines.map((L) => ({ ...L })), wake: false, marks: {} };
  s.vars.ferry = { clues: { pole: 100 }, told: 120 };
  s.sys.bound = true;
  s.sys.lv = 5;
  s.tod = 10;
  if (finger) {
    Object.assign(s.flags, { finger_done: true, finger_taken: true });
    s.player.items.yuzhi = 1;
  }
  s.world.cross = goDown(s, 'crane_ferry');
  E.step(s, 0.05, null);
  resolvePending(s);
  assert.equal(regionAt(s, s.world.x, s.world.y), 'gx_xudi', 'down at 墟底');
  s.world.mobs ||= {};
  for (const id of ['yinmo_a', 'yinmo_b']) s.world.mobs[id] = s.day + 99;
  return s;
}

/** Up to a place at 墟底 (xd_end: the deepest; xd_water: the last of the 天河's water): its card. */
function at(s, poi) {
  resolvePending(s);
  goToPoi(s, poi === 'xd_end' ? 'xd_water' : 'xd_end');
  goToPoi(s, poi);
  for (let k = 0; k < 4 && s.pending?.id !== poi; k++) {
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: poi });
  }
  assert.equal(s.pending?.id, poi);
  return s.pending;
}

const has = (s, re) => s.pending.choices.some((c) => re.test(c.text));
/** A choice that only leads on to the next part of the card: there. */
function go(s, text) {
  pickText(s, text);
  assert.ok(s.pending.result?.next, `${text} leads on`);
  continueEvent(s);
}
const result = (s) => s.pending.result;

test('reach out to it, standing: what keeping costs is on the card first; take your hand back and nothing is settled; take its hand, and your page is yours again — ink and all', () => {
  const s = down(7401, { ink: 6 });
  try {
    const card = at(s, 'xd_end');
    assert.equal(card.title, '墨色的你');
    assert.ok(has(s, /^動手/) && has(s, /^伸手。$/) && has(s, /往回走/));
    assert.ok(!has(s, /收回來/), 'not lying there');
    assert.ok(!has(s, /手指/), 'no finger, no finger');
    go(s, '伸手。');
    assert.equal(s.pending.step, 'keep');
    assert.match(s.pending.text, /【留著】/);
    assert.match(s.pending.text, /天驕榜/);
    assert.match(s.pending.text, /雷劫照舊找得到你/);
    assert.match(s.pending.text, /代價：命簿抄不到化神以上。天上那道縫，你過不去。/);
    assert.match(s.pending.text, /選了，就不能改/);
    // not yet
    pickText(s, '把手收回來');
    continueEvent(s);
    assert.equal(s.pending.step, 'start', 'back where you were');
    assert.equal(pageEnd(s), null);
    go(s, '伸手。');
    pickText(s, '握住它');
    assert.match(result(s).text, /走進了你的身子裡/);
    assert.match(result(s).text, /本系統，記住了/);
    const E0 = pageEnd(s);
    assert.equal(E0.how, 'keep');
    assert.equal(E0.day, s.day);
    assert.ok(pageKept(s) && !pageClosed(s) && s.flags.page_end_keep);
    assert.equal(inkOf(s), 6, 'not a line less');
    assert.equal(luckOf(s), KEPT_LUCK);
    assert.equal(boardRank(s), 88, 'it climbs');
    continueEvent(s);
    assert.equal(s.pending, null);
    // nothing there now, and nothing more to choose
    const after = at(s, 'xd_end');
    assert.match(after.text, /黑裡什麼也沒有/);
    assert.deepEqual(after.choices.map((c) => c.text), ['往回走。']);
    const water = at(s, 'xd_water');
    assert.ok(!water.choices.some((c) => /走進水裡/.test(c.text)), 'washing is not to be had');
  } finally {
    useMap('donghuang');
  }
});

test('brought down, it lies there, ink: reach out to it, and it runs up your fingers and into you (keep)', () => {
  const s = down(7402, { ink: 4 });
  try {
    inkSelfBeaten(s);
    const card = at(s, 'xd_end');
    assert.equal(card.title, '水流盡的地方');
    assert.match(card.text, /地上那一灘墨還在/);
    assert.match(card.text, /洗得掉墨/);
    assert.ok(!has(s, /^動手/) && !has(s, /^伸手。$/));
    go(s, '伸手，把它收回來');
    assert.equal(s.pending.step, 'keep');
    assert.match(s.pending.text, /蹲了下來/);
    pickText(s, '讓它淌上來');
    assert.match(result(s).text, /淌進了你的身子裡/);
    assert.ok(pageKept(s));
    assert.equal(inkOf(s), 4);
  } finally {
    useMap('donghuang');
  }
});

test('the last of the 天河\'s water: while it stands it will not be washed out; brought down, walk in — the cost on the card first — and your page is washed: no ink, the unwritten never written, the thunder cannot find you', () => {
  const s = down(7403, { ink: 7, lines: [{ id: 'manual', how: 'follow' }, { id: 'secret' }] });
  try {
    let card = at(s, 'xd_water');
    assert.match(card.text, /它不肯被洗掉/);
    assert.ok(!has(s, /走進水裡/), 'not while it stands');
    assert.ok(!canWash(s));
    resolvePending(s);
    assert.equal(pageEnd(s), null, 'taking your hand back settles nothing');
    inkSelfBeaten(s);
    card = at(s, 'xd_water');
    assert.ok(canWash(s));
    go(s, '走進水裡');
    assert.equal(s.pending.step, 'wash');
    assert.match(s.pending.text, /【洗掉】墨歸零/);
    assert.match(s.pending.text, /天驕榜上你那一格，空了；雷劫找不到你；那個蒼老的聲音，不再來；還沒結嬰的，心魔弱一點/);
    assert.match(s.pending.text, /拿到的好處都還在/);
    assert.match(s.pending.text, /還是一介散修/);
    pickText(s, '再想想');
    continueEvent(s);
    assert.equal(s.pending.step, 'start');
    assert.equal(pageEnd(s), null);
    go(s, '走進水裡');
    pickText(s, '走進去');
    assert.match(result(s).text, /乾乾淨淨/);
    assert.match(result(s).text, /本系統……也讀不到宿主了/);
    assert.equal(pageEnd(s).how, 'wash');
    assert.ok(pageClosed(s) && !pageKept(s) && s.flags.page_end_wash);
    assert.equal(inkOf(s), 0);
    assert.ok(inkOf(s) < INK_FOUND, 'the thunder cannot read your name');
    assert.equal(boardRank(s), null, 'off the board');
    assert.equal(s.vars.page.lines.find((L) => L.id === 'secret').how, 'washed', 'the unwritten, never to be');
    assert.equal(s.vars.page.lines.find((L) => L.id === 'manual').how, 'follow', 'what was gone along with, was');
    continueEvent(s);
    const end = at(s, 'xd_end');
    assert.ok(!inkSelfDown(s) && !inkSelfUp(s));
    assert.deepEqual(end.choices.map((c) => c.text), ['往回走。']);
    // the water still washes your hands
    const w = at(s, 'xd_water');
    assert.ok(!w.choices.some((c) => /走進水裡/.test(c.text)));
  } finally {
    useMap('donghuang');
  }
});

test('the finger with you: thrown any time down there; written with only once it is brought down — on your own page 「一介散修。」, and the page closes; you may throw it after, not write after throwing', () => {
  const s = down(7404, { ink: 7, finger: true });
  try {
    assert.equal(pace(s), 0.7, 'the finger on you: the hand writes you faster');
    let card = at(s, 'xd_end');
    assert.match(card.text, /手腕上那一點紅，跳了一下/);
    assert.ok(has(s, /把那根手指扔進去/), 'thrown any time');
    assert.ok(!has(s, /蘸這墨/), 'not written with while it stands');
    resolvePending(s, (o) => o.find((c) => c.text === '往回走。'));
    inkSelfBeaten(s);
    card = at(s, 'xd_end');
    assert.ok(canWrite(s) && canThrow(s));
    go(s, '蘸這墨');
    assert.equal(s.pending.step, 'write');
    assert.match(s.pending.text, /只能寫一行/);
    assert.match(s.pending.text, /代價：那隻手只會抄舊的，寫不出新的命/);
    assert.ok(!has(s, /蘇清瑤/), 'her page is not open to you (she has not looked at it)');
    go(s, '在自己那一頁寫');
    assert.equal(s.pending.step, 'write_self');
    assert.match(s.pending.text, /【自己寫】/);
    assert.match(s.pending.text, /天上那道縫，擋不住你/);
    assert.match(s.pending.text, /只能寫一次/);
    pickText(s, '寫。');
    assert.match(result(s).text, /一介散修/);
    assert.match(result(s).text, /指尖的紅，乾了/);
    const P = pageEnd(s);
    assert.equal(P.how, 'write');
    assert.equal(P.who, 'self');
    assert.ok(pageClosed(s) && !pageKept(s));
    assert.equal(inkOf(s), 0);
    assert.ok(s.flags.finger_dry);
    continueEvent(s);
    // only once; and it may still be thrown in
    assert.ok(!canWrite(s) && canThrow(s));
    card = at(s, 'xd_end');
    assert.ok(!has(s, /蘸這墨/));
    go(s, '把那根手指扔進去');
    assert.ok(!/扔了，就不能用它寫字了/.test(s.pending.text), 'written already: nothing to lose by it');
    pickText(s, '扔進去');
    assert.ok(s.flags.finger_thrown);
    assert.equal(s.player.items.yuzhi, undefined, 'out of your things');
  } finally {
    useMap('donghuang');
  }
});

test('or a next page for 蘇清瑤 (alive, and she has looked at hers): your own page goes as if kept; her line in the book and her story say so', () => {
  const s = down(7405, { ink: 5, finger: true });
  try {
    const su = s.npcs.su_qingyao;
    Object.assign(su, { alive: true, met: true });
    s.flags.su_nopage_seen = true;
    const favor = su.favor;
    inkSelfBeaten(s);
    at(s, 'xd_end');
    go(s, '蘸這墨');
    go(s, '在蘇清瑤那一頁');
    assert.equal(s.pending.step, 'write_su');
    assert.match(s.pending.text, /你自己那一頁，照「留著」算/);
    assert.match(s.pending.text, /天上那道縫，你過不去/);
    pickText(s, '寫。');
    assert.match(result(s).text, /多了一頁/);
    const P = pageEnd(s);
    assert.equal(P.how, 'write');
    assert.equal(P.who, 'su');
    assert.ok(pageKept(s) && !pageClosed(s), 'yours, kept');
    assert.equal(inkOf(s), 5);
    assert.equal(luckOf(s), KEPT_LUCK);
    assert.ok(s.flags.su_next_page && s.flags.finger_dry);
    assert.equal(su.favor, favor + 10);
    continueEvent(s);
    s.sys.lv = 5;
    su.named = true;
    assert.match(fateLine(s, 'su_qingyao'), /後面多了一頁/);
    const st = storiesOf(s).find((x) => x.id === 'su');
    assert.ok(st.steps.some((x) => /下一頁，是你寫的/.test(x.label)));
    assert.match(st.end, /多了一頁/);
  } finally {
    useMap('donghuang');
  }
});

test('the finger thrown in where the water runs out (the cost on the card first): the red at your wrist gone, never to be written with; the hand writes you at its usual pace; 衛長庚\'s line, his story and the chapter\'s say so', () => {
  const s = down(7406, { ink: 6, finger: true });
  try {
    const W = s.npcs.wei_changgeng;
    Object.assign(W, { alive: true, met: true, named: true });
    s.flags.wei_taken_talk = true;
    const ink0 = startInk(s);
    at(s, 'xd_end');
    go(s, '把那根手指扔進去');
    assert.equal(s.pending.step, 'throw');
    assert.match(s.pending.text, /【扔掉手指】手腕上那一點紅，洗掉；那隻手，再也拿不回它/);
    assert.match(s.pending.text, /扔了，就不能用它寫字了/);
    pickText(s, '再想想');
    continueEvent(s);
    assert.equal(s.pending.step, 'start');
    assert.ok(!s.flags.finger_thrown);
    go(s, '把那根手指扔進去');
    pickText(s, '扔進去');
    assert.match(result(s).text, /握了一下拳/);
    assert.ok(s.flags.finger_thrown);
    assert.equal(s.player.items.yuzhi, undefined);
    assert.ok(s.rumors.some((r) => /一個人笑/.test(r.text)), 'word of him');
    continueEvent(s);
    assert.equal(pageEnd(s), null, 'your page is not settled by it');
    assert.ok(inkSelfUp(s), 'it still stands there');
    assert.equal(pace(s), 1);
    assert.equal(startInk(s), ink0 - 3);
    assert.ok(!pageWords(s).some((L) => /手指/.test(L)), 'it does not say the finger any more');
    // brought down: nothing to write with, nothing to throw
    inkSelfBeaten(s);
    at(s, 'xd_end');
    assert.ok(!has(s, /蘸這墨/) && !has(s, /扔進去/));
    assert.ok(!canWrite(s) && !canThrow(s));
    resolvePending(s, (o) => o.find((c) => c.text === '往回走。'));
    assert.match(fateLine(s, 'wei_changgeng'), /「尋人」，劃掉了/);
    assert.match(chapter2Fates(s).find(([who]) => who === '衛長庚')[1], /有人替他把一件事做完了/);
    assert.match(chapter2Next(s), /歸墟洗掉了/);
    const st = storiesOf(s).find((x) => x.id === 'wei');
    assert.ok(st.steps.some((x) => /扔進了歸墟/.test(x.label)));
    assert.match(st.end, /一個人笑/);
  } finally {
    useMap('donghuang');
  }
});

test('衛長庚 come looking for you after it is thrown in already: he sees the wrist, and laughs', () => {
  const s = fresh(7407);
  Object.assign(s.flags, { finger_done: true, finger_taken: true, finger_thrown: true });
  s.npcs.wei_changgeng.alive = true;
  startEvent(s, 'fg_wei_taken');
  assert.match(s.pending.text, /那一點紅，不見了/);
  assert.match(s.pending.text, /衛長庚笑了/);
  assert.deepEqual(s.pending.choices.map((c) => c.text), ['「扔下去了。」']);
  pickText(s, '扔下去了');
  assert.match(result(s).text, /我本來想求你這件事的/);
  assert.ok(s.flags.wei_taken_talk && !s.flags.wei_taken_keep);
});

/** On land, in the wilds, at night, the ink come to 9. */
function inked(seed, { ink = 9, lines = [{ id: 'manual', how: 'follow' }, { id: 'rival', how: 'follow' }] } = {}) {
  const s = fresh(seed);
  Object.assign(s.flags, { opening_done: true, blood_night_done: true, page_first: true });
  Object.assign(s.player, { realm: 3, stage: 2, weapon: 'qinggang_sword', injury: 0 });
  s.vars.page = { ink, lines: lines.map((L) => ({ ...L })), wake: false, marks: {} };
  s.sys.bound = true;
  E.placeAt(s, ...NODES.wilds.at);
  resolvePending(s);
  return s;
}

test('墨 9: the first time some days on, then a month or two apart; only at night, only on land, and never once your page is settled', () => {
  const s = inked(7410, { ink: INK_DOUBLE - 1 });
  doubleDays(s);
  assert.equal(doubleOf(s), null, 'not under 9');
  s.vars.page.ink = INK_DOUBLE;
  // the days go by: (world/arcs.js recurring) it is set
  advance(s, 1, 'rest', newReport());
  const D = doubleOf(s);
  assert.ok(D, 'set');
  assert.ok(D.next >= s.day - 1 + DOUBLE_FIRST[0] && D.next <= s.day + DOUBLE_FIRST[1], `first time ${D.next - s.day} days on`);
  s.tod = 22;
  assert.ok(!doubleUp(s), 'not yet');
  s.day = D.next;
  s.tod = 12;
  assert.ok(!doubleUp(s), 'not by day');
  s.tod = 22;
  assert.ok(doubleUp(s), 'its night come');
  assert.equal(pickEvent(s, ['explore', 'travel'], 'wilds'), 'xu_double', 'what the road has for you that night');
  // not on the sea (the ink does not hold there), nor down at 歸墟
  const map = s.world.map;
  s.world.map = 'wuhai';
  assert.ok(!doubleUp(s));
  s.world.map = 'guixu';
  assert.ok(!doubleUp(s));
  s.world.map = map;
  // settled, it does not come again
  s.vars.page.end = { how: 'keep', day: s.day, ink: 9 };
  assert.ok(!doubleUp(s));
  delete s.vars.page.end;
  assert.ok(doubleUp(s));
  // a save at 墨 9 from before there was any of this: set on its next day
  const old = inked(7411);
  assert.equal(doubleOf(old), null);
  advance(old, 1, 'rest', newReport());
  assert.ok(doubleOf(old)?.next > old.day);
});

test('seen far off at night: it stands there a while, the next time a month or two on, and not twice at once; walk up to it and it says a line off your page in your voice, and goes — word gets about, the first time', () => {
  const s = inked(7412);
  doubleDays(s);
  s.day = doubleOf(s).next;
  s.tod = 22;
  const L = E.liveOf(s);
  const sc = E.stage(s, 'xu_double');
  assert.ok(sc, 'set out where you can see it');
  assert.equal(sc.def, SCENE_OF_EVENT.xu_double);
  assert.equal(sc.actors[0].look, 'ink_you');
  assert.equal(sc.actors[0].side, 'foe');
  assert.ok(!collides(s, sc.x, sc.y, 8));
  const D = doubleOf(s);
  assert.equal(D.seen, 1);
  assert.ok(D.next >= s.day + DOUBLE_GAP[0] && D.next <= s.day + DOUBLE_GAP[1], 'next time, a month or two on');
  assert.ok(doubleUp(s), 'still standing there');
  assert.ok(sceneUp(L, 'xu_double'), 'out there');
  assert.equal(E.stage(s, 'xu_double'), null, 'not a second one');
  assert.equal(scenesOf(L).filter((x) => x.def === sc.def).length, 1);
  // left be, it is gone a while after (seen at 22:00, it stands till past 1:00)
  const day0 = s.day;
  s.day = day0 + 1;
  s.tod = 22 + DOUBLE_STAYS - 24 - 0.01;
  assert.ok(doubleUp(s), 'still standing there');
  s.tod = 22 + DOUBLE_STAYS - 24 + 0.01;
  assert.ok(!doubleUp(s), 'left be, it is gone');
  // walked up to, while it stands there
  s.day = day0;
  s.tod = 22;
  assert.ok(meetScene(s, L, sc));
  assert.equal(s.pending.id, 'xu_double');
  assert.equal(s.pending.title, '另一個你');
  assert.match(s.pending.text, /它的臉是你的臉/);
  const words = pageWords(s);
  assert.ok(words.some((w) => s.pending.text.includes(w)), 'a line off your page');
  assert.match(s.pending.text, /兩個宿主。本系統，分不出來/);
  assert.equal(D.met, 1);
  assert.ok(!doubleUp(s), 'gone');
  assert.ok(D.next > s.day);
  const rumors = () => s.rumors.filter((r) => r.text === '有人在夜裡看見兩個一模一樣的人。').length;
  assert.equal(rumors(), 1);
  const mind = s.player.mind;
  pickText(s, '看著它散去');
  assert.match(result(s).text, /那雙眼睛還在看你/);
  assert.equal(s.player.mind, Math.min(100, mind + 1));
  continueEvent(s);
  // met again, a month or two on: no more word than before
  s.day = D.next;
  startEvent(s, 'xu_double');
  assert.equal(D.met, 2);
  assert.equal(rumors(), 1);
  assert.ok(D.next > s.day, 'met without being seen first: still a month or two on');
  resolvePending(s, (o) => o.find((c) => c.text === '看著它散去。'));
  // nothing for it to say: it says so
  s.vars.page.lines = [];
  assert.match(doubleWords(s), /一行也沒有照著走/);
});

test('go at it: a small fight, as strong as you are (weaker than the one at the bottom), you in ink; brought down it goes up in smoke and comes again; too much, and you come to hurt, not dead; or walk away', () => {
  const s = inked(7413);
  doubleDays(s);
  s.day = doubleOf(s).next;
  s.tod = 22;
  // what it is
  const F = FOES.moxin_night;
  assert.ok(F.rt && !F.boss, 'a foe that fights where you stand, not a boss');
  assert.ok(F.hp < FOES.moxin.hp && F.atk < FOES.moxin.atk, 'weaker than the one at the bottom');
  assert.ok(NOT_IN_BOOK.has('moxin_night'));
  assert.equal(doublePower(s), Math.round(Math.max(4, fightPower(s)) * DOUBLE_EDGE));
  assert.ok(DOUBLE_EDGE < INK_SELF_TOP, 'weaker than the one at 歸墟\'s bottom at 墨 9');
  assert.ok(F.rt.share > 1, 'its body and blows a share over yours');
  // won — the system reads it as you: an even match
  s.sys.lv = 3;
  startEvent(s, 'xu_double');
  assert.equal(s.pending.choices.find((c) => c.text === '動手。').hint.label, '勢均力敵');
  pickText(s, '動手');
  assert.ok(s.rtFight?.story);
  const spec = s.rtFight.spec;
  assert.deepEqual(spec.foes[0].slice(0, 2), ['moxin_night', 1]);
  assert.ok(spec.phantom && spec.mirror);
  assert.match(spec.rt.cry, /^另一個你：「/);
  assert.equal(s.rtFight.diff, doublePower(s));
  endRealFight(s, 'won');
  assert.match(result(s).text, /是被你打散的/);
  assert.equal(doubleOf(s).beat, 1);
  continueEvent(s);
  // lost
  s.day = doubleOf(s).next;
  startEvent(s, 'xu_double');
  pickText(s, '動手');
  endRealFight(s, 'lost');
  assert.match(result(s).text, /你還不是我/);
  assert.ok(!s.dead);
  assert.equal(s.player.injury, 1);
  continueEvent(s);
  // near the end of what a body takes, it takes no more
  s.player.injury = 3;
  s.day = doubleOf(s).next;
  startEvent(s, 'xu_double');
  pickText(s, '動手');
  endRealFight(s, 'lost');
  assert.ok(!s.dead);
  assert.equal(s.player.injury, 3);
  continueEvent(s);
  s.player.injury = 0;
  // walked away
  s.day = doubleOf(s).next;
  startEvent(s, 'xu_double');
  pickText(s, '動手');
  endRealFight(s, 'escaped');
  assert.match(result(s).text, /再回頭，就不見了/);
  continueEvent(s);
});

test('fought where you stand: it is there where it stood, you in ink with what you hold; brought down, it goes up in smoke', () => {
  const s = inked(7414);
  doubleDays(s);
  s.day = doubleOf(s).next;
  s.tod = 22;
  const L = E.liveOf(s);
  const sc = E.stage(s, 'xu_double');
  assert.ok(sc);
  meetScene(s, L, sc);
  pickText(s, '動手');
  E.step(s, DT, null);
  assert.ok(CB.inCombat(s), 'the fight is on');
  const b = CB.combatOf(s).beasts.find((x) => x.kind === 'moxin_night');
  assert.ok(b, 'it is there');
  assert.ok(b.phantom, 'a likeness, not flesh');
  assert.ok(b.weaponSet, 'holding what you hold');
  assert.ok(Math.hypot(b.x - sc.actors[0].x, b.y - sc.actors[0].y) < 120, 'where it stood');
  // brought down
  b.hp = 1;
  const me = CB.hero(s);
  me.hp = me.cap;
  let k = 0;
  for (; k < 30 * 20 && !s.pending?.result; k++) {
    if (b.state !== 'dead') {
      b.x = s.world.x + 30;
      b.y = s.world.y;
      CB.strikeAt(s, b.uid);
    }
    E.step(s, DT, null);
  }
  assert.ok(s.pending?.result, 'over');
  assert.match(s.pending.result.text, /是被你打散的/);
  assert.ok(E.takeFeed(s).some((f) => /另一個你散了/.test(f.text)), 'it goes up in smoke');
});

test('one that fights from afar with a wall between you comes round to where it can reach you — it does not stand behind the wall for good', () => {
  const s = inked(7415);
  // in the wilds by the farmhouses: you on the lane, it the other side of a house
  E.placeAt(s, 2813, 2299);
  resolvePending(s);
  s.tod = 22;
  startEvent(s, 'xu_double');
  pickText(s, '動手');
  E.step(s, DT, null);
  const b = CB.combatOf(s).beasts.find((x) => x.kind === 'moxin_night');
  assert.ok(b);
  Object.assign(b, { x: 2727, y: 2249, state: 'chase', st: 0, moving: false, move: null, cds: {} });
  s.world.x = 2813;
  s.world.y = 2299;
  const me = CB.hero(s);
  let went = false;
  for (let k = 0; k < 8 / DT && !went; k++) {
    me.hp = me.cap;
    E.step(s, DT, null);
    if (b.state === 'windup') went = true;
  }
  assert.ok(went, 'it came round and went at you');
});
