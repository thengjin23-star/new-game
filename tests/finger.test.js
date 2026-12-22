// 手指的後續 (2.2「擺渡人」, docs/2.2擺渡人做法.md 三; world/finger.js, content/events/finger.js): as the finger on
// 玉指峰 was left — destroyed: 衛長庚 at 鯨落, watching the ink drift east; sealed back: 衛長庚 a 散修 in 望潮城's 酒肆,
// and 葉孤寒's letter, the night of the next 初一 on the peak (held with him, thrown down, or not there at all); taken:
// 衛長庚 finds you once, ashore. Old saves come in long after the peak. And the shadows in the sky (art/sky.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as A from '../src/core/actions.js';
import * as CB from '../src/world/combat.js';
import { continueEvent, endRealFight } from '../src/core/events.js';
import { NPC_SPOTS } from '../src/world/places.js';
import { useMap } from '../src/world/atlas.js';
import { regionIdAt } from '../src/world/terrain.js';
import { storiesOf } from '../src/content/stories.js';
import { ANNALS } from '../src/content/annals.js';
import { checkFeats } from '../src/world/feats.js';
import { nextGoal } from '../src/world/guide.js';
import { fateLine } from '../src/world/ending.js';
import { dateOf } from '../src/core/calendar.js';
import { WEI_AFTER, YE_LETTER_AFTER, nextNewMoon, yzNightDay, fingerDays } from '../src/world/finger.js';
import { handInCrack, fourFingers, deepNight } from '../src/art/sky.js';
import { fresh, resolvePending, pickText, finish, waitUntil } from './helpers.js';

const heard = (s, text) => s.rumors.some((r) => r.text.includes(text));
/** The world takes a step. */
const tick = (s) => E.step(s, 0.05, null);

/** 金丹, the night of the blood moon behind, the finger seen to this way today (system at 五級; the people met). */
function seenTo(seed, how) {
  const s = fresh(seed);
  s.flags.opening_done = true;
  Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true, blood_night_done: true, finger_done: true, [`finger_${how}`]: true });
  Object.assign(s.player, { realm: 3, stage: 2, hp: 9999 });
  s.vars.night = { day: 3600, phase: 4, place: 'qingshi', ink: 0, landed: {}, blocked: 0, cut: 0, eaten: 0, held: {}, done: true };
  s.vars.finger_day = s.day;
  s.sys.bound = true;
  s.sys.lv = 5;
  for (const id of ['lin_chen', 'ye_guhan', 'wei_changgeng']) s.npcs[id].met = true;
  // as the peak leaves him (content/events/finale.js)
  s.npcs.wei_changgeng.loc = { destroyed: 'yuzhi', sealed: null, taken: 'yuzhi', court: 'qintianjian' }[how];
  s.tod = 10;
  return s;
}

/** Rest where you are until this card comes up (finishing whatever else comes first). */
function until(s, id, tries = 40) {
  for (let k = 0; k < tries && s.pending?.id !== id; k++) {
    if (s.pending || s.rtFight) finish(s);
    else E.rest(s, 2);
  }
  assert.equal(s.pending?.id, id);
}

/** Over the water to 望潮一帶 (and, far, on to 歸墟一帶). */
function toSea(s, far = false) {
  s.world.cross = 'crane_sea';
  tick(s);
  finish(s);
  assert.equal(s.world.map, 'wuhai');
  if (!far) return;
  s.world.cross = 'wh_far';
  tick(s);
  finish(s);
  assert.equal(s.world.map, 'guixu');
}

/** Over the river and up the 官道 to 天衍城. */
function toTianyan(s) {
  s.world.cross = 'crane_ferry';
  tick(s);
  finish(s);
  s.world.cross = 'guandao_guan';
  finish(s);
  tick(s);
  finish(s);
  assert.equal(s.world.map, 'tianyan');
}

/** See to someone where they stand, until this card comes up. */
function visit(s, id, region, ev) {
  E.placeAt(s, ...NPC_SPOTS[id][region]);
  resolvePending(s);
  E.interact(s, { kind: 'npc', id });
  if (s.pending && s.pending.id !== ev) {
    resolvePending(s);
    E.interact(s, { kind: 'npc', id });
  }
  assert.equal(s.pending?.id, ev);
}

test('destroyed: 衛長庚 goes down off the peak a month and a half on; at 鯨落 he watches the ink drift east (歸墟 is where it washes out)', () => {
  const s = seenTo(6101, 'destroyed');
  try {
    const d0 = s.day;
    waitUntil(s, d0 + WEI_AFTER - 2);
    assert.equal(s.npcs.wei_changgeng.loc, 'yuzhi', 'still on the peak');
    waitUntil(s, d0 + WEI_AFTER + 1);
    assert.equal(s.npcs.wei_changgeng.loc, 'jingluo');
    assert.ok(heard(s, '站在一條鯨魚的骨頭上'));
    const st0 = storiesOf(s).find((x) => x.id === 'wei');
    assert.match(st0.next, /鯨魚的骨頭/);
    toSea(s, true);
    visit(s, 'wei_changgeng', 'jingluo', 'fg_wei_jingluo');
    assert.match(s.pending.text, /墨最後，都流到這裡/);
    pickText(s, '流到這裡以後呢');
    assert.match(s.pending.result.text, /歸墟/);
    finish(s);
    assert.ok(s.flags.wei_jl_met && s.flags.wei_guixu);
    assert.ok(ANNALS.find((a) => a.id === 'ink_east').got(s), 'the 見聞: 墨往東流');
    const st = storiesOf(s).find((x) => x.id === 'wei');
    assert.ok(st.steps.find((x) => /鯨落/.test(x.label)).done);
    assert.match(st.end, /歸墟/);
    assert.match(fateLine(s, 'wei_changgeng'), /他在海上，墨寫不住/);
    // again: he is still there
    visit(s, 'wei_changgeng', 'jingluo', 'fg_wei_jingluo');
    assert.ok(!s.pending.choices.some((c) => c.text.includes('流到這裡以後呢')));
    pickText(s, '走了');
    finish(s);
  } finally {
    useMap('donghuang');
  }
});

test('sealed back: 衛長庚 drinks in 望潮城\'s 酒肆, a 散修 where no page holds its ink', () => {
  const s = seenTo(6102, 'sealed');
  try {
    assert.equal(s.npcs.wei_changgeng.loc, null, 'gone down off the peak');
    waitUntil(s, s.day + WEI_AFTER + 1);
    assert.equal(s.npcs.wei_changgeng.loc, 'wangchao');
    assert.ok(heard(s, '在酒肆裡喝酒'));
    finish(s);
    toSea(s);
    visit(s, 'wei_changgeng', 'wangchao', 'fg_wei_wangchao');
    assert.match(s.pending.text, /這裡沒有人叫我監正/);
    pickText(s, '好過嗎');
    assert.match(s.pending.result.text, /不知道/);
    finish(s);
    assert.ok(s.flags.wei_wc_met);
    assert.match(storiesOf(s).find((x) => x.id === 'wei').end, /不知道明天/);
    assert.match(fateLine(s, 'wei_changgeng'), /望潮城，墨寫不住/);
  } finally {
    useMap('donghuang');
  }
});

test('sealed back: 葉孤寒\'s letter a month or two on; the night is the next 初一 on the peak; the system wakes you three days before; the guide points there', () => {
  const s = seenTo(6103, 'sealed');
  const d0 = s.day;
  waitUntil(s, d0 + YE_LETTER_AFTER - 1);
  assert.ok(!s.sched.some((x) => x.ev === 'fg_ye_letter'), 'not yet');
  waitUntil(s, d0 + YE_LETTER_AFTER + 31);
  assert.equal(s.vars.finger.letter, 'sent');
  until(s, 'fg_ye_letter');
  const night = yzNightDay(s);
  assert.equal(night, nextNewMoon(s.day));
  assert.equal(dateOf(night).day, 1, 'the 初一: no moon');
  assert.ok(night >= s.day + 8, 'a week at the least to get there');
  assert.match(s.pending.text, /只有四根指頭/);
  assert.match(s.pending.text, /天上裂開一道縫/, 'the crack closed that night: it opens for this');
  pickText(s, '我會去');
  finish(s);
  assert.ok(s.flags.yz_promise);
  const zz = storiesOf(s).find((x) => x.id === 'zz_yzhand');
  assert.ok(zz, 'the story: 玉指峰那一夜');
  assert.match(zz.next, /玉指峰頂/);
  // in seclusion: woken three days before
  A.startSeclusion(s, 60, 0);
  A.tickSeclusion(s, 1e12);
  assert.equal(s.day, night - 3, 'woken three days before');
  assert.ok(s.flags.yz_warned);
  A.endSeclusionEarly?.(s, 1e12);
  finish(s);
  assert.equal(nextGoal(s)?.key, 'yuzhi');
});

/** Sealed back, the letter read, in 天衍城 on the night itself, after dusk: up on the peak, the night's card up. */
function onTheNight(seed, { crack = false } = {}) {
  const s = seenTo(seed, 'sealed');
  if (crack) s.vars.night_crack = 'open';
  waitUntil(s, s.day + YE_LETTER_AFTER + 31);
  until(s, 'fg_ye_letter');
  finish(s);
  toTianyan(s);
  waitUntil(s, yzNightDay(s));
  s.tod = 20;
  s.pending = null;
  s.queue = [];
  E.placeAt(s, 2700, 1290);
  tick(s);
  for (let k = 0; k < 5 && s.pending?.id !== 'fg_yz_night'; k++) {
    finish(s);
    E.rest(s, 1);
  }
  assert.equal(s.pending?.id, 'fg_yz_night');
  assert.equal(regionIdAt(s.world.x, s.world.y), 'yuzhi');
  return s;
}

test('玉指峰那一夜: hold it with 葉孤寒 till dawn — the line the book had for him struck out; the feat 初一', () => {
  const s = onTheNight(6104, { crack: true });
  try {
    assert.match(s.pending.text, /東邊天上那道縫亮了/);
    assert.match(s.pending.text, /三筆/);
    pickText(s, '守');
    assert.ok(s.rtFight, 'a fight, out on the peak');
    endRealFight(s, 'won');
    assert.match(s.pending.result.text, /下一回，」他說，「我還在/);
    finish(s);
    assert.equal(s.vars.finger.held, 'together');
    assert.ok(s.flags.yz_held && !s.flags.yz_ye_hurt);
    checkFeats(s);
    assert.ok(s.vars.feats?.yz_held, 'the feat: 初一');
    assert.match(fateLine(s, 'ye_guhan'), /被人劃掉了/);
    assert.match(storiesOf(s).find((x) => x.id === 'zz_yzhand').end, /我還在/);
    // nothing more comes of it after
    waitUntil(s, s.day + 5);
    assert.ok(!heard(s, '一個人守在池邊'));
  } finally {
    useMap('donghuang');
  }
});

test('玉指峰那一夜: thrown down the stair (he holds it alone, and is hurt); or gone down it (the same, and it is said after)', () => {
  try {
    const s = onTheNight(6105);
    pickText(s, '守');
    endRealFight(s, 'lost');
    assert.match(s.pending.result.text, /劍斷了半截/);
    finish(s);
    assert.equal(s.vars.finger.held, 'thrown');
    assert.ok(s.flags.yz_ye_hurt);
    assert.notEqual(regionIdAt(s.world.x, s.world.y), 'yuzhi', 'down off the peak');
    assert.match(fateLine(s, 'ye_guhan'), /初一夜，斷劍。」/);
    const t = onTheNight(6106);
    pickText(t, '走');
    continueEvent(t);
    finish(t);
    assert.equal(t.vars.finger.held, 'alone');
    assert.ok(t.flags.yz_ye_hurt && heard(t, '一個人守在池邊'));
    // broke off the fight and got away: the same
    const u = onTheNight(6107);
    pickText(u, '守');
    endRealFight(u, 'fled');
    finish(u);
    assert.equal(u.vars.finger.held, 'alone');
    assert.ok(u.flags.yz_ye_hurt);
  } finally {
    useMap('donghuang');
  }
});

test('玉指峰那一夜, not there: it goes by; 葉孤寒 holds it alone and is hurt, and you hear of it', () => {
  const s = seenTo(6108, 'sealed');
  waitUntil(s, s.day + YE_LETTER_AFTER + 31);
  until(s, 'fg_ye_letter');
  pickText(s, '把信收好');
  finish(s);
  const night = yzNightDay(s);
  waitUntil(s, night + 3);
  assert.equal(s.vars.finger.held, 'alone');
  assert.ok(s.flags.yz_ye_hurt);
  assert.ok(heard(s, '一個人守在池邊'));
  // up on the peak after: nothing (its night is gone), and in a month nothing is left waiting
  assert.ok(!s.sched.some((x) => x.ev === 'fg_yz_night' && x.expire >= s.day), 'its day gone by');
  waitUntil(s, night + 40);
  assert.ok(!s.sched.some((x) => x.ev === 'fg_yz_night'), 'nothing left waiting');
  assert.match(storiesOf(s).find((x) => x.id === 'zz_yzhand').end, /那一夜你不在/);
  assert.notEqual(nextGoal(s)?.key, 'yuzhi');
});

/** Up on the peak at this hour of a day so far from the night's, and nothing on screen. */
function upThere(s, off, tod) {
  waitUntil(s, yzNightDay(s) + off);
  s.tod = tod;
  s.pending = null;
  s.queue = [];
  E.placeAt(s, 2700, 1290);
  tick(s);
  finish(s);
}
/** 葉孤寒, as the map has him now (null: not on it). */
const yeHere = (s) => E.peopleInWorld(s).find((p) => p.id === 'ye_guhan') || null;

test('葉孤寒 is up there for it: from the day before, sitting by the pool, facing it; call on him, and wait with him for the dark; the night comes', () => {
  const s = seenTo(6120, 'sealed');
  try {
    waitUntil(s, s.day + YE_LETTER_AFTER + 31);
    until(s, 'fg_ye_letter');
    finish(s);
    toTianyan(s);
    assert.equal(s.npcs.ye_guhan.loc, 'tianjian', 'at home till then');
    upThere(s, -2, 10);
    assert.equal(yeHere(s), null, 'not yet');
    upThere(s, -1, 10);
    const him = yeHere(s);
    assert.ok(him && him.act === 'sit' && him.fixed && him.face < 0, 'sitting there, his face to the pool');
    assert.equal(regionIdAt(him.x, him.y), 'yuzhi');
    A.visit(s, 'ye_guhan', { near: true });
    assert.equal(s.pending?.id, 'fg_ye_peak');
    assert.match(s.pending.text, /「明天。」/);
    assert.ok(!s.pending.choices.some((c) => c.text.includes('等到天黑')), 'not a day early');
    finish(s);
    // in the dark he is on his feet: so the card says
    upThere(s, -1, 22);
    assert.equal(yeHere(s).act, 'stand');
    A.visit(s, 'ye_guhan', { near: true });
    assert.match(s.pending.text, /^葉孤寒站在池邊/);
    finish(s);
    // the day itself: wait it out with him
    upThere(s, 0, 11);
    A.visit(s, 'ye_guhan', { near: true });
    assert.match(s.pending.text, /「今晚。」/);
    const favor = s.npcs.ye_guhan.favor;
    pickText(s, '等到天黑');
    assert.ok(s.tod >= 19 && s.tod < 20, `after dusk (${s.tod})`);
    assert.equal(s.day, yzNightDay(s));
    assert.equal(s.npcs.ye_guhan.favor, favor + 3);
    continueEvent(s);
    for (let k = 0; k < 6 && s.pending?.id !== 'fg_yz_night'; k++) {
      finish(s);
      E.rest(s, 0.5);
    }
    assert.equal(s.pending?.id, 'fg_yz_night');
    // in the fight he is at your side: not by the pool as well
    pickText(s, '守');
    tick(s);
    assert.ok(CB.fightingPeople(s).has('ye_guhan'));
    endRealFight(s, 'won');
    finish(s);
    // the morning after, and the day after that
    upThere(s, 1, 9);
    A.visit(s, 'ye_guhan', { near: true });
    assert.match(s.pending.text, /「你該睡一覺。」/);
    assert.ok(!s.pending.choices.some((c) => c.text.includes('療傷丹')), 'not hurt');
    finish(s);
    upThere(s, 2, 9);
    assert.equal(yeHere(s), null, 'gone home');
    assert.equal(s.npcs.ye_guhan.loc, 'tianjian');
  } finally {
    useMap('donghuang');
  }
});

test('the morning after a night you were not there for: he sits by the pool, hurt; a 療傷丹 left by his hand; what you saw yourself is not told you again', () => {
  const s = seenTo(6121, 'sealed');
  try {
    waitUntil(s, s.day + YE_LETTER_AFTER + 31);
    until(s, 'fg_ye_letter');
    finish(s);
    toTianyan(s);
    upThere(s, 1, 9);
    assert.equal(s.vars.finger.held, undefined, 'nothing set down of it yet');
    s.player.items.heal_pill = 2;
    A.visit(s, 'ye_guhan', { near: true });
    assert.equal(s.pending?.id, 'fg_ye_peak');
    assert.match(s.pending.text, /「守住了。」他說。\n\n他沒有問你昨夜去了哪裡。/);
    assert.equal(s.vars.finger.held, 'alone');
    assert.ok(s.flags.yz_ye_hurt);
    const favor = s.npcs.ye_guhan.favor;
    pickText(s, '療傷丹');
    assert.match(s.pending.result.text, /欠你一顆/);
    assert.equal(s.player.items.heal_pill, 1);
    assert.equal(s.npcs.ye_guhan.favor, favor + 5);
    continueEvent(s);
    A.visit(s, 'ye_guhan', { near: true });
    assert.ok(!s.pending.choices.some((c) => c.text.includes('療傷丹')), 'once');
    finish(s);
    waitUntil(s, yzNightDay(s) + 4);
    assert.ok(!heard(s, '一個人守在池邊'), 'you were there to see it');
    assert.equal(s.npcs.ye_guhan.loc, 'tianjian', 'home again');
  } finally {
    useMap('donghuang');
  }
});

test('taken: 衛長庚 finds you once — ashore only, never on the sea — and asks you to throw it into 歸墟', () => {
  const s = seenTo(6109, 'taken');
  try {
    toSea(s);
    waitUntil(s, s.day + WEI_AFTER + 40);
    assert.equal(s.vars.finger.wei, 'land');
    for (let k = 0; k < 6; k++) {
      if (s.pending || s.rtFight) finish(s);
      else E.rest(s, 2);
    }
    assert.ok(!s.flags.wei_taken_talk, 'not out on the sea');
    assert.ok(s.sched.some((x) => x.ev === 'fg_wei_taken'), 'still waiting for you');
    // ashore again (the old ferryman's boat home, as a test has it)
    s.world.map = 'donghuang';
    useMap('donghuang');
    E.placeAt(s, 1426, 3782);
    tick(s);
    for (let k = 0; k < 5 && s.pending && s.pending.id !== 'fg_wei_taken'; k++) continueEvent(s);
    if (s.pending?.id !== 'fg_wei_taken') until(s, 'fg_wei_taken');
    assert.match(s.pending.text, /把它扔下去/);
    pickText(s, '它在我身上');
    finish(s);
    assert.ok(s.flags.wei_taken_talk && s.flags.wei_taken_keep && s.flags.wei_guixu);
    assert.match(fateLine(s, 'wei_changgeng'), /尋人/);
    assert.match(storiesOf(s).find((x) => x.id === 'wei').end, /別想太久/);
  } finally {
    useMap('donghuang');
  }
});

test('an old save, come in long after the peak: 衛長庚 is already where he went; 葉孤寒\'s letter a month or two from now, not at once', () => {
  const s = seenTo(6110, 'sealed');
  s.vars.finger_day = s.day - 700;
  delete s.vars.finger;
  fingerDays(s);
  assert.ok(s.vars.finger.old);
  assert.equal(s.npcs.wei_changgeng.loc, 'wangchao');
  assert.ok(!s.vars.finger.letter, 'no letter yet');
  const d0 = s.day;
  waitUntil(s, d0 + YE_LETTER_AFTER - 1);
  assert.ok(!s.vars.finger.letter);
  waitUntil(s, d0 + YE_LETTER_AFTER + 1);
  assert.equal(s.vars.finger.letter, 'sent');
  // given to the court: nothing of this (海上的血月 is its own)
  const c = seenTo(6111, 'court');
  waitUntil(c, c.day + WEI_AFTER + 60);
  assert.equal(c.vars.finger.wei, 'court');
  assert.ok(!c.sched.some((x) => /^fg_/.test(x.ev)));
  // not yet up the peak: nothing at all
  const n = seenTo(6112, 'sealed');
  delete n.flags.finger_done;
  delete n.flags.finger_sealed;
  waitUntil(n, n.day + 200);
  assert.equal(n.vars.finger, undefined);
});

test('the sky: through the crack over 東荒, now and then deep in the night, a hand\'s fingertips; on a night your page has writing, four fingers\' shadow — never at sea', () => {
  assert.equal(deepNight(20), 0);
  assert.equal(deepNight(23), 1);
  assert.equal(deepNight(2), 1);
  assert.equal(deepNight(4), 0);
  const base = { seed: 77, vars: { night_crack: 'open' }, flags: { page_first: true }, world: { map: 'donghuang' } };
  let hand = 0;
  let four = 0;
  for (let d = 2000; d < 2400; d++) {
    if (handInCrack({ ...base, day: d, tod: 23 }) > 0) hand++;
    if (fourFingers({ ...base, day: d, tod: 23 }) > 0) four++;
    // the same night before and after midnight
    assert.equal(handInCrack({ ...base, day: d, tod: 23 }) > 0, handInCrack({ ...base, day: d + 1, tod: 1 }) > 0);
    assert.equal(handInCrack({ ...base, day: d, tod: 12 }), 0, 'never by day');
  }
  assert.ok(hand > 60 && hand < 140, `the hand on about one night in four (${hand} / 400)`);
  assert.ok(four > 45 && four < 120, `four fingers on about one night in five (${four} / 400)`);
  for (let d = 2000; d < 2100; d++) {
    assert.equal(handInCrack({ ...base, day: d, tod: 23, vars: { night_crack: 'closed' } }), 0, 'no crack, no hand');
    assert.equal(handInCrack({ ...base, day: d, tod: 23, world: { map: 'tianyan' } }), 0, 'only over 東荒');
    assert.equal(fourFingers({ ...base, day: d, tod: 23, world: { map: 'wuhai' } }), 0, 'not at sea');
    assert.equal(fourFingers({ ...base, day: d, tod: 23, flags: {} }), 0, 'not before your page has writing');
  }
});
