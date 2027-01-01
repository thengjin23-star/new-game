// Saves made by the builds players have actually played (tests/fixtures: each made by playing the long-play
// test of that build — 1.3 「血月」, 2.0 「出海」, 2.1 「命中注定」 and 2.2 「擺渡人」 — and saving where it stopped), loaded into
// this one: what they are given on loading, and that they play on (walking about, sitting out days, saving and
// loading) with nothing thrown.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/world/explore.js';
import { parseSave, serialize } from '../src/core/save.js';
import { isScheduled } from '../src/core/schedule.js';
import { useMap, CROSSINGS, wayFrom } from '../src/world/atlas.js';
import { mapOf } from '../src/world/map.js';
import { firstStrokeDay, lineOf, WRITE_AFTER } from '../src/world/page.js';
import { shenOpen, shenKnown, shenChoices } from '../src/world/shentong.js';
import { checkFeats } from '../src/world/feats.js';
import { resolvePending, waitUntil, finish, pickText, goToPoi } from './helpers.js';
import { choose, continueEvent, endRealFight, reread } from '../src/core/events.js';
import { EVENTS } from '../src/content/index.js';
import { inkOf, pageEnd } from '../src/world/page.js';
import { doubleOf, doubleUp, xuKnows, inkSelfDown, inkSelfPower, INK_SELF_TOP, INK_SELF_FAINT } from '../src/world/xu.js';
import { fightPower } from '../src/core/cultivation.js';
import { NINTH } from '../src/content/fragments.js';
import { chapter3Self, chapter3Next, chapter3System } from '../src/world/ending.js';
import { storiesOf } from '../src/content/stories.js';
import { regionAt } from '../src/world/terrain.js';
import { BEATS3, BANXIAN_DAY } from '../src/world/beats3.js';
import { seaNightDone } from '../src/world/night.js';
import { heightAt } from '../src/world/height.js';
import { pools } from '../src/core/body.js';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

/** Play on a while: walk about, sit out some days, save and load now and then (as the long plays do). */
function playOn(s, steps, seed, until = () => false) {
  let r = seed * 7919;
  const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let k = 0; k < steps && !s.dead && !until(s); k++) {
    if (s.pending || s.rtFight) {
      resolvePending(s, (opts) => opts[Math.floor(rnd() * opts.length)], rnd() < 0.8 ? 'won' : 'lost');
      continue;
    }
    const q = rnd();
    if (q < 0.55) {
      const a = rnd() * Math.PI * 2;
      for (let f = 0; f < 45 && !s.pending && !s.dead; f++) E.step(s, 1 / 30, { x: Math.cos(a), y: Math.sin(a) });
    } else if (q < 0.85) {
      waitUntil(s, s.day + 3 + Math.floor(rnd() * 30));
      for (let f = 0; f < 5 && !s.pending && !s.dead; f++) E.step(s, 1 / 30, null);
    } else {
      s = parseSave(serialize(s));
      E.ensureWorld(s);
    }
  }
  return s;
}

test('a 1.3 save (天衍城, a 金丹 four years past the night, 3441 見聞): 七級 and its remembering the sea; the first stroke comes ashore, and the page opens with the line about the 元嬰 on it; it plays on', () => {
  let s = parseSave(fixture('save-1.3.json'));
  try {
    assert.ok(s, 'it loads');
    E.ensureWorld(s);
    assert.equal(s.world.map, 'tianyan');
    assert.equal(s.player.realm, 3);
    assert.ok(s.flags.blood_night_done);
    // 見聞 past 3200: 七級, its remembering on its way
    assert.equal(s.sys.lv, 7);
    assert.ok(isScheduled(s, 'sys_seven'));
    // nothing yet of the page; its first stroke long due
    assert.equal(s.vars.page, undefined);
    assert.ok(firstStrokeDay(s) <= s.day);
    // (成就, the first time asked: caught up quietly)
    assert.deepEqual(checkFeats(s), []);
    s = playOn(s, 120, 31, (x) => !!x.vars.page);
    assert.ok(s.flags.page_first, 'the first stroke came');
    assert.ok(s.vars.page, 'and the page opened');
    s = playOn(s, 60, 32, (x) => !!lineOf(x, 'ying'));
    const ying = lineOf(s, 'ying');
    assert.ok(ying && ying.due == null, 'a 金丹: the line about the 元嬰 is on the page, with no day of its own');
    s = playOn(s, 160, 33);
    assert.ok(!s.dead);
    assert.ok(s.flags.sys_seven_seen, 'the system remembered the sea');
  } finally {
    useMap('donghuang');
  }
});

test('a 2.0 save (an 元嬰 out on the sea, the first stroke on its page): the page opens on loading, its next line a month or two on; 神通格 open with 瞬移; ashore, the hand writes the first line; it plays on', () => {
  let s = parseSave(fixture('save-2.0.json'));
  try {
    assert.ok(s, 'it loads');
    E.ensureWorld(s);
    assert.equal(s.world.map, 'wuhai');
    assert.equal(s.player.realm, 4);
    assert.ok(s.flags.page_first);
    // the page's book-keeping, opened on loading: nothing written yet, the hand's next stroke a month or two on
    assert.ok(s.vars.page);
    assert.equal(s.vars.page.lines.length, 0);
    const w = s.sched.find((x) => x.ev === 'pg_write');
    assert.ok(w && w.due - s.day >= WRITE_AFTER[0] && w.due - s.day <= WRITE_AFTER[1], 'the next line on its way');
    // an 元嬰 from before there were 神通: the 格 is open, and 瞬移 came with the 元嬰
    assert.ok(shenOpen(s));
    assert.ok(shenKnown(s).includes('shunyi'));
    assert.ok(shenChoices(s).includes('shunyi'));
    assert.deepEqual(checkFeats(s), []);
    // up the river, ashore (the hand writes you at night, ashore)
    const way = Object.keys(CROSSINGS).find((id) => mapOf(wayFrom(id)) === 'wuhai' && CROSSINGS[id].to !== 'wuhai');
    resolvePending(s);
    assert.ok(E.crossTo(s, way), `up the river by ${way}`);
    E.step(s, 0.05, null);
    resolvePending(s);
    assert.notEqual(s.world.map, 'wuhai');
    s = playOn(s, 200, 41, (x) => x.vars.page.lines.length > 0);
    assert.ok(s.vars.page.lines.length > 0, 'the hand wrote a line');
    assert.ok(lineOf(s, 'manual')?.due > 0, 'the first line, 《潮生訣》, with its day');
    s = playOn(s, 160, 42);
    assert.ok(!s.dead);
  } finally {
    useMap('donghuang');
  }
});

/** Rest where you are (two hours at a time) until this card comes up, whatever else comes on the way seen to. */
function restUntil(s, id, tries = 600) {
  for (let k = 0; k < tries && s.pending?.id !== id; k++) {
    if (s.pending || s.rtFight) finish(s);
    else E.rest(s, 2);
  }
  return s.pending?.id === id;
}

test('a 2.1 save (a 金丹 in 3025, the finger given to the court, two lines on its page, out at 江口): 2.2 comes in — the court\'s letter within the month, 歸墟一帶 there and none of it known, the bone ship to it; the third chapter\'s years come as they should, on to 3063; it plays on', () => {
  let s = parseSave(fixture('save-2.1.json'));
  try {
    assert.ok(s, 'it loads');
    E.ensureWorld(s);
    assert.equal(s.world.map, 'wuhai');
    assert.equal(s.player.realm, 3);
    assert.ok(s.flags.finger_court && s.player.items.qintian_jinpai, 'the court\'s 客卿, with its gold plate');
    assert.ok(s.vars.page?.lines.length >= 2, 'its page written');
    // nothing of the third chapter's years before their day; 歸墟一帶's places there, none known
    assert.ok(s.day < BANXIAN_DAY);
    assert.deepEqual(s.vars.beats3 || [], []);
    for (const id of ['jingluo', 'fudao', 'aobei', 'gx_haishi', 'gx_shizhu', 'gx_chencheng', 'gx_rim', 'gx_sea']) assert.ok(!s.nodes[id]?.known, `${id} not known yet`);
    // 欽天監's letter within the month: the night, the next 七月十五 half a year off at the least
    const d0 = s.day;
    assert.ok(restUntil(s, 'sn_letter'), 'the letter');
    assert.ok(s.day - d0 <= 32, `within the month (${s.day - d0} days)`);
    pickText(s, '站到城那一邊');
    finish(s);
    assert.ok(s.vars.seaNightDay - s.day >= 170, 'half a year off at the least');
    // on to 歸墟一帶 by 上官家's bone ship, a while about 鯨落, and back
    assert.ok(E.crossTo(s, 'wp_guixu'), 'the bone ship from 望潮港');
    E.step(s, 0.05, null);
    resolvePending(s);
    assert.equal(s.world.map, 'guixu');
    s = playOn(s, 60, 71);
    if (s.world.map === 'guixu') {
      resolvePending(s);
      assert.ok(E.crossTo(s, 'jingluo'), 'back by the bone ship');
      E.step(s, 0.05, null);
      resolvePending(s);
    }
    assert.equal(s.world.map, 'wuhai');
    // the years: on to 3063, played a little each year (the sea night among them)
    for (let y = 0; y < 45 && s.day < 18400 && !s.dead; y++) {
      s = playOn(s, 25, 72 + y);
      waitUntil(s, s.day + 300);
    }
    assert.ok(!s.dead, 'alive');
    assert.ok(s.day >= 18400, 'on to 3063');
    for (const b of BEATS3) assert.ok((s.vars.beats3 || []).includes(b.id), `${b.id} came`);
    assert.ok(s.vars.seaNightDay < s.day && seaNightDone(s), 'the sea night has been, and dawn after it');
    s = playOn(s, 60, 120);
    assert.ok(!s.dead);
  } finally {
    useMap('donghuang');
  }
});

test('a 2.1 save out on the sea (a 金丹 at the gate of 元嬰 at 龍王廟, the finger sealed back): 衛長庚 goes to 望潮城\'s 酒肆, 葉孤寒\'s letter comes; off 外海\'s east edge the long way\'s card; it plays on', () => {
  let s = parseSave(fixture('save-2.1-sea.json'));
  try {
    assert.ok(s, 'it loads');
    E.ensureWorld(s);
    assert.equal(s.world.map, 'wuhai');
    assert.ok(s.flags.finger_sealed);
    // the finger's end, from the day it comes in: 衛長庚 down off the peak to the sea, 葉孤寒's letter a month or two on
    assert.ok(restUntil(s, 'fg_ye_letter', 900), '葉孤寒\'s letter');
    finish(s);
    assert.equal(s.vars.finger?.wei, 'wangchao', '衛長庚 in 望潮城');
    assert.equal(s.npcs.wei_changgeng.loc, 'wangchao');
    // off the east edge of 外海 on the sword: the long way's card
    E.placeAt(s, 5130, 2400);
    resolvePending(s);
    s.world.fly = { by: 'sword', z: heightAt(5130, 2400) + 60, state: 'air' };
    s.player.mp = pools(s).maxMp;
    for (let n = 0; n < 400 && !s.pending; n++) E.step(s, 0.1, { x: 1, y: 0 });
    assert.equal(s.pending?.id, 'wh_far', 'the long way\'s card');
    pickText(s, '回頭');
    finish(s);
    E.step(s, 0.05, null);
    assert.equal(s.world.map, 'wuhai');
    s = playOn(s, 200, 81);
    assert.ok(!s.dead);
  } finally {
    useMap('donghuang');
  }
});

/** Up to a place (as if walked there) and see to it, till its card comes up (whatever else comes on the way, seen to). */
function card(s, poi, id = poi) {
  goToPoi(s, poi);
  for (let k = 0; k < 6 && s.pending?.id !== id; k++) {
    finish(s);
    E.interact(s, { kind: 'poi', id: poi });
  }
  assert.equal(s.pending?.id, id, `${poi}: ${s.pending?.id}`);
}

/** At 白鶴渡: 「老人家，帶我下歸墟。」, 「走吧。」— and down at 墟底 (洇墨 kept off: the story is what is tested). */
function downFromCrane(s) {
  s.tod = 10;
  card(s, 'ferry_pier', 'ferry_again');
  pickText(s, '帶我下歸墟');
  continueEvent(s);
  assert.equal(s.pending?.id, 'xu_last', 'his last trip');
  const said = s.pending.text;
  pickText(s, '走吧');
  finish(s);
  E.step(s, 0.05, null);
  finish(s);
  assert.equal(s.world.map, 'guixu');
  assert.equal(regionAt(s, s.world.x, s.world.y), 'gx_xudi', 'down at 墟底');
  s.world.mobs ||= {};
  for (const id of ['yinmo_a', 'yinmo_b']) s.world.mobs[id] = s.day + 99;
  return said;
}

test('a 2.2 save (an 元嬰 six years past the night, the finger taken, 墨 9, the ferryman has told who he is, at 白鶴渡): 2.3 comes in — another you at night from the next day on; he takes you down; 墨色的你 at its strongest; a line of your own with the finger, and the finger thrown in; up by his boat, the ninth page on the reef, the third chapter\'s end; it plays on', () => {
  let s = parseSave(fixture('save-2.2.json'));
  try {
    assert.ok(s, 'it loads');
    E.ensureWorld(s);
    assert.equal(s.world.map, 'donghuang');
    assert.equal(s.player.loc, 'crane_ferry');
    assert.equal(s.player.realm, 4);
    assert.ok(s.flags.finger_taken && s.player.items.yuzhi, 'the finger, taken off the peak');
    assert.ok(s.flags.ferry_told, 'he has told who he is');
    assert.equal(inkOf(s), 9);
    // nothing of 2.3's yet: never down, nothing settled, no other you
    assert.equal(s.vars.xu, undefined);
    assert.equal(pageEnd(s), null);
    assert.equal(doubleOf(s), null);
    assert.ok(!s.sys.frags.includes(NINTH));
    assert.deepEqual(checkFeats(s), [], '(成就, the first time asked: caught up quietly)');
    // 墨 9 from before there was any of this: the day after, its first night is set
    waitUntil(s, s.day + 1);
    finish(s);
    assert.ok(doubleOf(s)?.next >= s.day, 'another you, on its way');
    // down on his last trip: 「你那一頁上寫了些什麼，底下就有些什麼。」
    assert.match(downFromCrane(s), /你那一頁上寫了些什麼/);
    // 墨色的你 at 墨 9: as strong as it comes
    card(s, 'xd_end');
    assert.equal(s.pending.title, '墨色的你');
    assert.equal(inkSelfPower(s), Math.round(Math.max(4, fightPower(s)) * INK_SELF_TOP));
    pickText(s, '動手');
    assert.ok(s.rtFight?.story, 'fought where it stands');
    endRealFight(s, 'won');
    finish(s);
    assert.ok(inkSelfDown(s), 'brought down');
    // a line of your own, with the finger dipped in its ink
    card(s, 'xd_end');
    pickText(s, '蘸這墨');
    continueEvent(s);
    pickText(s, '在自己那一頁寫');
    continueEvent(s);
    pickText(s, '寫');
    finish(s);
    assert.deepEqual([pageEnd(s)?.how, pageEnd(s)?.who], ['write', 'self']);
    assert.ok(s.flags.finger_dry);
    // and the finger, in where the water runs out
    card(s, 'xd_end');
    pickText(s, '把那根手指扔進去');
    continueEvent(s);
    pickText(s, '扔進去');
    finish(s);
    assert.ok(s.flags.finger_thrown && !s.player.items.yuzhi);
    // up on his boat: the reef, the ninth page in the old man's hand; in at 白鶴渡 — the third chapter's end
    card(s, 'xd_boat');
    pickText(s, '上船');
    continueEvent(s);
    assert.equal(s.pending?.id, 'xu_reef');
    pickText(s, '上礁石去');
    continueEvent(s);
    assert.ok(s.sys.frags.includes(NINTH), 'the ninth page');
    pickText(s, '回到船上');
    finish(s);
    assert.ok(s.flags.chapter3_done && s.flags.chapter3_ending, 'the third chapter\'s end, up on the screen');
    assert.match(chapter3Self(s).page, /一介散修/);
    assert.match(chapter3Next(s).at(-2), /沉進了歸墟/);
    assert.ok(storiesOf(s).find((x) => x.id === 'main3')?.done);
    delete s.flags.chapter3_ending;
    E.step(s, 0.05, null);
    finish(s);
    assert.equal(s.world.map, 'donghuang', 'in at 白鶴渡');
    s = playOn(s, 160, 91);
    assert.ok(!s.dead);
    assert.ok(!doubleUp(s), 'its page settled: no other you, ever');
  } finally {
    useMap('donghuang');
  }
});

test('a 2.2 save on 歸墟一帶 (an 元嬰 at the rim, the finger destroyed, 七級 with all eight pages 2.2 had, out on the sea since the night so no page yet, the ferryman never asked): 2.3 comes in — the rim\'s edge does not let you down; 8 / 9; ashore, the first stroke; he tells, and takes you down; the page kept; the ninth page on the reef, all nine — 「你恨我嗎？」; the third chapter\'s end; it plays on', () => {
  let s = parseSave(fixture('save-2.2-guixu.json'));
  try {
    assert.ok(s, 'it loads');
    E.ensureWorld(s);
    assert.equal(s.world.map, 'guixu');
    assert.equal(s.player.loc, 'gx_rim');
    assert.ok(s.flags.finger_destroyed);
    assert.ok(s.flags.sys_awakened && s.flags.sys_seven_seen);
    assert.equal(s.sys.frags.length, 8);
    assert.ok(!s.sys.frags.includes(NINTH));
    assert.match(chapter3System(s).line, /8 \/ 9/);
    assert.ok(!s.flags.page_first && !s.vars.page, 'no page yet: out on the sea since the night');
    assert.ok(!s.flags.ferry_told);
    assert.deepEqual(checkFeats(s), []);
    // the rim's edge: 歸墟 does not know you yet — no going down yourself
    assert.ok(!xuKnows(s));
    goToPoi(s, 'gr_edge');
    finish(s);
    E.interact(s, { kind: 'poi', id: 'gr_edge' });
    assert.notEqual(s.pending?.id, 'gr_down');
    finish(s);
    // back by 上官家's bone ship, up the river, ashore at 白鶴渡; the first stroke comes ashore
    for (const way of ['jingluo', 'jiangkou']) {
      finish(s);
      assert.ok(E.crossTo(s, way), way);
      E.step(s, 0.05, null);
      finish(s);
    }
    assert.equal(s.world.map, 'donghuang');
    s = playOn(s, 300, 95, (x) => !!x.vars.page);
    assert.ok(s.flags.page_first && s.vars.page, 'the first stroke, and the page open');
    // a clue seen (the pole in the water); asked at the pier, he tells who he is — then down
    finish(s);
    s.vars.ferry ||= { clues: {}, told: null };
    (s.vars.ferry.clues ||= {}).pole = s.day;
    s.tod = 10;
    card(s, 'ferry_pier', 'ferry_again');
    pickText(s, '你到底是誰');
    finish(s);
    assert.ok(s.flags.ferry_told);
    downFromCrane(s);
    // 墨色的你, faint: little on the page yet; reached out to, and the page is yours again
    card(s, 'xd_end');
    assert.equal(s.pending.title, '墨色的你');
    assert.ok(inkSelfPower(s) <= Math.round(Math.max(4, fightPower(s)) * (INK_SELF_FAINT + 0.6)), 'not yet like you');
    pickText(s, '伸手');
    continueEvent(s);
    pickText(s, '握住它');
    finish(s);
    assert.equal(pageEnd(s)?.how, 'keep');
    // up on his boat: the ninth page on the reef — all nine, and it remembers all of it: 「你恨我嗎？」
    card(s, 'xd_boat');
    pickText(s, '上船');
    continueEvent(s);
    pickText(s, '上礁石去');
    continueEvent(s);
    assert.equal(s.sys.frags.length, 9, 'all nine');
    assert.match(s.pending.text, /你恨我嗎/);
    pickText(s, '「不恨。」');
    continueEvent(s);
    pickText(s, '回到船上');
    finish(s);
    assert.equal(s.sys.hate, 'no');
    assert.ok(s.sys.whole != null);
    assert.ok(s.flags.chapter3_done && s.flags.chapter3_ending);
    assert.match(chapter3System(s).line, /9 \/ 9/);
    assert.match(chapter3System(s).truth, /玄微想起了全部/);
    delete s.flags.chapter3_ending;
    E.step(s, 0.05, null);
    finish(s);
    assert.equal(s.world.map, 'donghuang');
    s = playOn(s, 160, 97);
    assert.ok(!s.dead);
  } finally {
    useMap('donghuang');
  }
});

// The card of the pass, as 3.0.6 left it in a save when the game was closed over it (by night, with no papers). Since 3.1
// there is another choice before these, and each of them has another number.
const AT_THE_PASS = {
  id: 'gd_gate', title: '官道關', step: 'start', ctx: { data: null, npcId: null }, pre: null, text: '關門緊閉，關樓上的兵丁比從前多了一倍。',
  choices: [[1, '「令牌怎麼辦？」'], [2, '塞給守夜的校尉三百塊靈石。'], [3, '夜裡從關旁的山上繞過去。'], [4, '算了。']].map(([i, text]) => ({ i, text, hint: null, disabled: null, fight: false })),
  result: null, enterChips: [], toasts: [],
};

/** A save of 3.0.6 with that card open (or another), opened as the page opens it (ui/app.js adopt). */
function opened(pending) {
  const s = parseSave(JSON.stringify({ ...JSON.parse(fixture('save-3.0-tq.json')), tod: 21, pending }));
  s.player.ls = 1000;
  E.ensureWorld(s);
  reread(s);
  return s;
}

test('a card that stood open when an older build was closed: what a button says is what it does', () => {
  const press = (text) => {
    const s = opened(structuredClone(AT_THE_PASS));
    const c = s.pending.choices.find((x) => x.text === text);
    assert.ok(c && !c.disabled, `${text}: there, and to be pressed`);
    choose(s, c.i);
    return s;
  };
  try {
    let s = press('算了。');
    assert.ok(s.pending.result && !s.pending.result.check, 'nothing more than that');
    assert.equal(s.player.ls, 1000);
    s = press('夜裡從關旁的山上繞過去。');
    assert.equal(s.pending.result?.check?.kind, '機緣', 'over the mountain, if you are lucky');
    assert.equal(s.player.ls, 1000, 'and nobody is paid for it');
    s = press('塞給守夜的校尉三百塊靈石。');
    assert.equal(s.player.ls, 700);
    s = press('「令牌怎麼辦？」');
    assert.match(s.pending.result.text, /令牌/);
    assert.equal(s.player.ls, 1000);
  } finally {
    useMap('donghuang');
  }
});

test('…answered already, it stays as it was; and one that cannot be read any more is put away', () => {
  try {
    const answered = { ...structuredClone(AT_THE_PASS), result: { text: '你轉身走了。', check: null, chips: [], toasts: [], next: null, goto: null, saved: false, died: false } };
    let s = opened(answered);
    assert.equal(s.pending.result.text, '你轉身走了。');
    assert.deepEqual(s.pending.choices.map((c) => c.i), [1, 2, 3, 4]);
    s = opened({ notice: true, title: '出關', text: '三年過去了。', chips: [], toasts: [], pre: null, ok: null });
    assert.equal(s.pending.title, '出關');
    for (const gone of [{ id: 'no_such_card' }, { step: 'no_such_page' }]) assert.equal(opened({ ...structuredClone(AT_THE_PASS), ...gone }).pending, null);
    EVENTS._broken = { id: '_broken', title: '', steps: { start: { text: '', choices: [{ text: '好。', show: (x, ctx) => ctx.was.here, out: {} }] } } };
    assert.equal(opened({ ...structuredClone(AT_THE_PASS), id: '_broken' }).pending, null);
  } finally {
    delete EVENTS._broken;
    useMap('donghuang');
  }
});
