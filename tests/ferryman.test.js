// 擺渡人 and 甲子七夕 (2.2「擺渡人」, docs/2.2擺渡人做法.md 二; world/ferryman.js, content/events/ferryman.js): the four
// things that tell who the old ferryman is — the old fisher's pole in his boat, the 鰲 under the red cloth of 龍王廟,
// the river running backwards on the night of 甲子七夕, the swirl that ate the brush on the night of the blood moon;
// asking him straight out with one of them, and his telling it himself with three; the night itself — word of it, the
// system waking you, the river and the ferryman at his bow, his pier that night, and the word of it after for one who
// was not there (or a save that comes in long past it).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as A from '../src/core/actions.js';
import { useMap } from '../src/world/atlas.js';
import { choose, continueEvent } from '../src/core/events.js';
import { ANNALS, annalsOf } from '../src/content/annals.js';
import { storiesOf } from '../src/content/stories.js';
import { checkFeats } from '../src/world/feats.js';
import { nextGoal } from '../src/world/guide.js';
import { cluesOf, hasClue, gainClue, ferryTold, JIAZI_DAY, jiaziNight, riverBackwards, JIAZI_SHORES } from '../src/world/ferryman.js';
import { runBeats3 } from '../src/world/beats3.js';
import { NODES } from '../src/world/map.js';
import { fresh, resolvePending, goToPoi, pickText, finish, waitUntil } from './helpers.js';

/** The world takes a step (a way over, taken, is gone over on the next one). */
const tick = (s) => E.step(s, 0.05, null);
const has = (s, text) => s.pending.choices.some((c) => c.text.includes(text));
const PIERS = ['ferry_again', 'hg_cross', 'jk_ferry'];

/** Pick a choice, and go on past what it says (to the next step, or the end). */
function go(s, text) {
  pickText(s, text);
  if (s.pending?.result) continueEvent(s);
}

/**
 * 金丹, over the river long since, the night of the blood moon behind (stood at 白鶴渡 — the old one under the river
 * swallowed two — or in 青石鎮); the system at 五級.
 */
function afterNight(seed, { ferry = true, realm = 3 } = {}) {
  const s = fresh(seed);
  s.flags.opening_done = true;
  Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true, blood_night_done: true });
  Object.assign(s.player, { realm, stage: 0, hp: 9999 });
  s.vars.night = { day: 3600, phase: 4, place: ferry ? 'ferry' : 'qingshi', ink: 0, landed: {}, blocked: 0, cut: 0, eaten: ferry ? 2 : 0, held: {}, done: true };
  s.sys.bound = true;
  s.sys.lv = 5;
  s.tod = 10;
  return s;
}

/** Up to his pier, until his card comes up (the first time at a place, what waits there comes first). */
function atPier(s, poi) {
  goToPoi(s, poi);
  resolvePending(s);
  E.interact(s, { kind: 'poi', id: poi });
  for (let k = 0; k < 4 && !PIERS.includes(s.pending?.id); k++) {
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: poi });
  }
  assert.ok(PIERS.includes(s.pending?.id), `his card at ${poi}: ${s.pending?.id}`);
}

/** Up to 龍王廟's altar until this card comes up. */
function atShrine(s, id) {
  goToPoi(s, 'lw_shrine');
  resolvePending(s);
  E.interact(s, { kind: 'poi', id: 'lw_shrine' });
  for (let k = 0; k < 4 && s.pending?.id !== id; k++) {
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: 'lw_shrine' });
  }
  assert.equal(s.pending?.id, id);
}

/** Down the river to 望潮一帶. */
function toTheSea(s) {
  s.world.cross = 'crane_sea';
  tick(s);
  finish(s);
  assert.equal(s.world.map, 'wuhai');
}

test('擺渡人: the old fisher\'s pole in the ferryman\'s boat; with one of the four, ask him — the river, the 3721, the night it broke, 玄微 and the page he kept for you; told, nothing more to ask', () => {
  const s = afterNight(4401, { ferry: false });
  try {
    s.flags.isle_fisher_met = true;
    assert.deepEqual(cluesOf(s), [], 'in 青石鎮 that night: no swirl seen');
    atPier(s, 'ferry_pier');
    assert.equal(s.pending.id, 'ferry_again');
    assert.ok(!has(s, '你到底是誰'), 'nothing seen yet: nothing to ask');
    pickText(s, '上船，過江');
    assert.match(s.pending.result.text, /青竹/, 'the old fisher\'s pole, in his boat');
    assert.ok(hasClue(s, 'pole'));
    continueEvent(s);
    assert.equal(s.pending, null, 'one of four: he says nothing');
    tick(s);
    finish(s);
    assert.equal(s.world.map, 'zhongzhou');
    // the pole is seen once; now he can be asked
    atPier(s, 'hg_pier');
    assert.equal(s.pending.id, 'hg_cross');
    assert.ok(has(s, '你到底是誰'));
    go(s, '你到底是誰');
    assert.equal(s.pending?.id, 'ferry_tells');
    assert.match(s.pending.text, /你看見那根竿子了/);
    assert.match(s.pending.text, /江心洲上，那個釣魚的老翁/);
    assert.match(s.pending.text, /我是擺渡的。」他說，「原本，擺的是天河/);
    go(s, '天河');
    assert.match(s.pending.text, /天河斷下來的那一截/);
    assert.match(s.pending.text, /洗得掉墨/);
    go(s, '江底下那隻眼睛');
    assert.match(s.pending.text, /一頭鰲/);
    go(s, '你渡過誰');
    assert.match(s.pending.text, /三千七百二十一/);
    assert.match(s.pending.text, /只渡有道的人/);
    go(s, '天河斷的那一夜');
    assert.match(s.pending.text, /渡不過去了/);
    go(s, '三千年');
    assert.match(s.pending.text, /玄微/);
    assert.match(s.pending.text, /油布小包/, 'the page he kept: not yours yet');
    go(s, '後來呢');
    assert.match(s.pending.text, /歸墟/);
    assert.match(s.pending.text, /只是個擺渡的/, 'what he will not say');
    assert.ok(has(s, '我記下了'), 'on the pier, not on the river');
    pickText(s, '我記下了');
    finish(s);
    assert.ok(ferryTold(s) && s.flags.ferry_told);
    assert.ok(s.sys.frags.includes('frag_river'), 'the page 玄微 left with him');
    assert.equal(s.world.map, 'zhongzhou', 'asked on the pier: nowhere gone');
    // told: nothing more to ask
    atPier(s, 'hg_pier');
    assert.ok(!has(s, '你到底是誰'));
    pickText(s, '再待一陣');
    finish(s);
    // the book, the story, the feat
    for (const id of ['ferryman', 'riverpiece', 'guixu']) assert.ok(ANNALS.find((a) => a.id === id).got(s), `史冊：${id}`);
    const st = storiesOf(s).find((x) => x.id === 'gx_ferryman');
    assert.ok(st?.done, 'the thread is closed');
    assert.equal(st.steps.length, 2, 'the pole, and what he said');
    checkFeats(s);
    assert.ok(s.vars.feats.ferryman !== undefined, '成就：擺渡人');
  } finally {
    useMap('donghuang');
  }
});

test('擺渡人: with three of the four, on his boat he says it himself — at 江心, the boat standing still — and then puts in where it was going', () => {
  const s = afterNight(4402);
  try {
    s.flags.isle_fisher_met = true;
    gainClue(s, 'statue');
    assert.deepEqual(cluesOf(s), ['statue', 'swallow'], 'the cloth lifted; the swirl seen that night at 白鶴渡');
    const st = storiesOf(s).find((x) => x.id === 'gx_ferryman');
    assert.ok(st && !st.done && /直接問他/.test(st.next));
    atPier(s, 'ferry_pier');
    pickText(s, '順江而下');
    assert.match(s.pending.result.text, /青竹/);
    continueEvent(s);
    assert.equal(s.pending?.id, 'ferry_tells', 'the third: he says it himself');
    assert.match(s.pending.text, /船到江心/);
    assert.match(s.pending.text, /紅布，你掀了/);
    assert.match(s.pending.text, /血月那一夜，你在白鶴渡/);
    go(s, '等他說下去');
    assert.match(s.pending.text, /你看見了。那支筆落到江上，落一筆，它吞一筆/);
    finish(s);
    assert.ok(ferryTold(s));
    assert.ok(s.world.cross, 'the boat still to put in');
    tick(s);
    finish(s);
    assert.equal(s.world.map, 'wuhai', 'and it puts in at the river\'s mouth');
    // only once
    assert.ok(!hasClue(s, 'jiazi'));
  } finally {
    useMap('donghuang');
  }
});

test('龍王廟: under the red cloth a 鰲, not a dragon — lifted when the god is only a god (a month on, if you left it), or before the 龍涎 is taken, the drop still at its mouth', () => {
  const s = afterNight(4403, { realm: 2 });
  try {
    toTheSea(s);
    atShrine(s, 'lw_statue');
    pickText(s, '不動它');
    finish(s);
    assert.ok(!hasClue(s, 'statue'));
    E.interact(s, { kind: 'poi', id: 'lw_shrine' });
    assert.notEqual(s.pending?.id, 'lw_statue', 'not again so soon');
    resolvePending(s);
    s.day += 30;
    atShrine(s, 'lw_statue');
    pickText(s, '掀開紅布');
    assert.match(s.pending.result.text, /是一頭鰲/);
    assert.match(s.pending.result.text, /頭朝著西邊/);
    finish(s);
    assert.ok(hasClue(s, 'statue'));
    E.interact(s, { kind: 'poi', id: 'lw_shrine' });
    assert.notEqual(s.pending?.id, 'lw_statue', 'lifted once');
    resolvePending(s);
  } finally {
    useMap('donghuang');
  }
  const t = afterNight(4404, { realm: 3 });
  try {
    toTheSea(t);
    atShrine(t, 'lw_longxian');
    go(t, '先掀開紅布');
    assert.equal(t.pending.step, 'cloth');
    assert.match(t.pending.text, /是一頭鰲/);
    assert.match(t.pending.text, /還掛在它的嘴角上/);
    assert.ok(hasClue(t, 'statue'));
    pickText(t, '用瓶子接下來');
    finish(t);
    assert.equal(t.player.items.longxian, 1, 'and the drop taken after all');
    assert.ok(t.flags.lw_longxian);
  } finally {
    useMap('donghuang');
  }
});

test('甲子七夕: word of it five days ahead; sitting in seclusion, woken three days before; at dusk on a shore the river runs backwards — the ferryman at his bow, looking west; sat through, a little more 悟性; his pier will not row', () => {
  const s = afterNight(4405);
  s.flags.isle_fisher_met = true;
  s.day = JIAZI_DAY - 20;
  waitUntil(s, JIAZI_DAY - 5);
  assert.ok(s.rumors.some((r) => r.text.includes('大江要倒著流')), 'word of it');
  resolvePending(s);
  A.startSeclusion(s, 30, 0);
  assert.ok(s.secl, 'sat down');
  A.tickSeclusion(s, 1e12);
  assert.equal(s.secl, null);
  assert.equal(s.day, JIAZI_DAY - 3, 'woken three days before');
  assert.ok(s.flags.jz_warned);
  assert.match(s.pending?.text || '', /大江水氣異常/);
  resolvePending(s);
  assert.equal(nextGoal(s)?.key, 'jiazi');
  // to the river, by day
  s.tod = 10;
  goToPoi(s, 'ferry_pier');
  resolvePending(s);
  assert.equal(s.world.region, 'crane_ferry');
  s.day = JIAZI_DAY;
  s.tod = 18.5;
  tick(s);
  assert.equal(s.pending, null, 'not before dusk');
  assert.ok(!riverBackwards(s));
  s.tod = 19.2;
  assert.ok(jiaziNight(s) && riverBackwards(s));
  tick(s);
  assert.equal(s.pending?.id, 'jz_river');
  assert.match(s.pending.text, /倒著流/);
  assert.match(s.pending.text, /望著西邊/);
  assert.match(s.pending.text, /朝著上游睜著/);
  assert.match(s.pending.text, /同一個/, 'not yet told: he gives himself away');
  const wx = s.player.attrs.wuxing;
  pickText(s, '在江邊坐一夜');
  finish(s);
  assert.ok(hasClue(s, 'jiazi'));
  assert.equal(s.player.attrs.wuxing, Math.min(10, wx + 1), '悟性 a little more');
  assert.equal(s.day, JIAZI_DAY + 1);
  assert.ok(s.tod >= 5 && s.tod < 6, 'sat till dawn');
  assert.ok(!jiaziNight(s) && !riverBackwards(s));
  // seen once only
  s.day = JIAZI_DAY;
  s.tod = 22;
  tick(s);
  assert.notEqual(s.pending?.id, 'jz_river');
  // his pier, that night: he will not row
  E.interact(s, { kind: 'poi', id: 'ferry_pier' });
  assert.equal(s.pending?.id, 'jz_pier');
  assert.match(s.pending.text, /今夜不渡/);
  assert.ok(!has(s, '上船'));
  pickText(s, '陪他站一會兒');
  finish(s);
  // after: no word of it for one who was there; the book has it, and the feat
  s.day = JIAZI_DAY + 1;
  s.tod = 8;
  waitUntil(s, JIAZI_DAY + 4);
  assert.ok(!s.rumors.some((r) => r.text.includes('大江倒著流了一夜')));
  assert.ok(ANNALS.find((a) => a.id === 'jiazi').got(s));
  checkFeats(s);
  assert.ok(s.vars.feats.jiazi !== undefined, '成就：甲子七夕');
  const st = storiesOf(s).find((x) => x.id === 'gx_ferryman');
  assert.ok(st.steps.some((x) => /甲子七夕/.test(x.label)));
});

test('甲子七夕: told already, he says it to you — every sixty years it wants to go back, and so does he; not there, it is a rumor; a save long past it hears of it once (and not of what was to come)', () => {
  const s = afterNight(4406);
  try {
    s.vars.ferry = { clues: { pole: 100 }, told: 120 };
    s.flags.ferry_told = true;
    toTheSea(s);
    goToPoi(s, 'jk_pier');
    resolvePending(s);
    assert.ok(JIAZI_SHORES[s.world.region], '江口 is a shore of it');
    s.day = JIAZI_DAY;
    s.tod = 23;
    tick(s);
    assert.equal(s.pending?.id, 'jz_river');
    assert.match(s.pending.text, /黃的江水和青的海水/);
    assert.match(s.pending.text, /每六十年，它都想回去一次/);
    assert.match(s.pending.text, /我也是/);
    pickText(s, '看了一會兒');
    finish(s);
    assert.ok(hasClue(s, 'jiazi'));
    // the book, to one he has told: why it runs back
    assert.match(annalsOf(s).have.find((a) => a.id === 'jiazi').text, /斷下來的那一截/);
  } finally {
    useMap('donghuang');
  }
  // away from the river that night: word of it after
  const t = afterNight(4407);
  t.day = JIAZI_DAY - 1;
  waitUntil(t, JIAZI_DAY + 3);
  assert.ok(t.rumors.some((r) => r.text.includes('大江倒著流了一夜')));
  assert.ok(!hasClue(t, 'jiazi'), 'heard of, not seen');
  assert.ok(ANNALS.find((a) => a.id === 'jiazi').got(t), 'the book has it from the word of it');
  // (and, the ferryman not yet heard, what the old fishermen say: not why — that is his to tell)
  const said = annalsOf(t).have.find((a) => a.id === 'jiazi').text;
  assert.ok(!/天河|斷下來/.test(said) && /老漁民/.test(said), said);
  // a save that comes in long past it: the word of it, once; not the word ahead of it
  const u = afterNight(4408);
  u.day = JIAZI_DAY + 400;
  delete u.vars.beats3;
  const before = u.rumors.length;
  runBeats3(u);
  runBeats3(u);
  const heard = u.rumors.slice(0, u.rumors.length - before);
  assert.equal(heard.filter((r) => r.text.includes('大江倒著流了一夜')).length, 1);
  assert.ok(!heard.some((r) => r.text.includes('大江要倒著流')));
  // the shores are places of the river on its three maps
  for (const id of Object.keys(JIAZI_SHORES)) assert.ok(NODES[id] || ['heguidu', 'jiangkou'].includes(id), id);
});
