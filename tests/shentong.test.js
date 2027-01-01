// (2.1) 元嬰之二 (docs/2.1命中注定做法.md 四): the 神通格 and what goes in it — 瞬移, 法相, and 踏浪 out over the
// sea; 奪舍 when the body is gone; what the 心魔 has to say of your page; and a 雷劫 that can see you.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as C from '../src/world/combat.js';
import * as AR from '../src/world/arts.js';
import { shenKnown, shenChoices, shenOf, setShen } from '../src/world/shentong.js';
import { SHENTONG } from '../src/content/shentong.js';
import { BEASTS } from '../src/world/places.js';
import { NODES } from '../src/world/map.js';
import { useMap } from '../src/world/atlas.js';
import { isSea, collides, nearestOpen } from '../src/world/terrain.js';
import { LEVEL } from '../src/world/height.js';
import { openJie } from '../src/core/jie.js';
import { REALMS } from '../src/core/cultivation.js';
import { continueEvent } from '../src/core/events.js';
import { openPage, inkOf, addInk } from '../src/world/page.js';
import { DUOSHE_FIT } from '../src/content/events/page.js';
import { fresh, resolvePending, finish, pickText, MEADOW } from './helpers.js';

const DT = 1 / 30;

/** A 元嬰, the sky clear, on open ground. */
function yuanying(seed, extra = {}) {
  const s = fresh(seed);
  s.flags.opening_done = true;
  Object.assign(s.player, { realm: 4, stage: 0, weapon: 'qinggang_sword', injury: 0, hp: undefined, mp: undefined }, extra);
  s.tod = 12;
  E.placeAt(s, ...MEADOW);
  resolvePending(s);
  C.hero(s);
  return s;
}

/** Run the world for up to secs: brain(s) steers (and presses buttons); stop when done(s). */
function play(s, secs, brain = () => null, done = () => false) {
  for (let k = 0; k < secs / DT; k++) {
    E.step(s, DT, brain(s));
    if (done(s)) return true;
  }
  return false;
}

/** A way from where you stand with nothing in it for len. */
function openWay(s, len) {
  const w = s.world;
  for (let k = 0; k < 32; k++) {
    const a = (k / 32) * Math.PI * 2;
    let clear = true;
    for (let r = 0; r <= len && clear; r += 8) if (collides(s, w.x + Math.cos(a) * r, w.y + Math.sin(a) * r, 16)) clear = false;
    if (clear) return [Math.cos(a), Math.sin(a)];
  }
  throw new Error('no open ground here');
}

/** The system's phantom wolf (as strong as you; it does not run from a 元嬰), and the fight under way. */
function trial(s) {
  assert.ok(C.startTrial(s));
  assert.ok(play(s, 6, () => null, (x) => C.inCombat(x)), 'it comes for you');
  return C.combatOf(s).beasts.find((b) => b.phantom && b.kind === 'demon_wolf');
}

test('神通格: shut below 元嬰; 瞬移 comes with it, 法相 with 《潮生訣》, 踏浪 from 阿漣 — and which goes in the 格 is yours to say', () => {
  const s = yuanying(6101, { realm: 3, stage: 3 });
  assert.deepEqual(shenKnown(s), []);
  assert.equal(shenOf(s), null, 'shut below 元嬰');
  s.player.realm = 4;
  s.player.stage = 0;
  assert.deepEqual(shenKnown(s), ['shunyi']);
  assert.equal(shenOf(s), 'shunyi');
  s.player.techs = [...(s.player.techs || []), 'chaosheng'];
  assert.deepEqual(shenChoices(s), ['shunyi', 'faxiang']);
  assert.equal(shenOf(s), 'shunyi', 'the first, till you choose');
  setShen(s, 'faxiang');
  assert.equal(shenOf(s), 'faxiang');
  s.flags.talang_learned = true;
  assert.deepEqual(shenKnown(s), ['shunyi', 'faxiang', 'talang']);
  assert.deepEqual(shenChoices(s), ['shunyi', 'faxiang'], '踏浪 is not a thing of a fight');
  setShen(s, 'talang');
  assert.equal(shenOf(s), 'faxiang', 'it cannot go in the 格');
  // as you go (the 術 menu): 瞬移 and 踏浪; 法相 shows only in a fight
  const ids = AR.artsOf(s).map((a) => a.id);
  assert.ok(ids.includes('shunyi') && ids.includes('talang') && !ids.includes('faxiang'), ids.join(','));
  // 《潮生訣》 given up: the 格 holds what it still can
  s.player.techs = s.player.techs.filter((t) => t !== 'chaosheng');
  assert.equal(shenOf(s), 'shunyi');
  // 踏浪 is 阿漣's to teach, not the 元嬰's to give: a 金丹 who learned it walks the waves, the 格 still shut
  s.player.realm = 3;
  assert.deepEqual(shenKnown(s), ['talang']);
  assert.equal(shenOf(s), null);
  assert.ok(AR.artsOf(s).some((a) => a.id === 'talang'));
  assert.ok(!AR.artsOf(s).some((a) => a.id === 'shunyi'));
});

test('瞬移: two hundred and forty paces in a breath, untouchable while it lasts; 靈力 and eight breaths\' wait; the same out in the world as in a fight', () => {
  const s = yuanying(6102);
  const me = C.hero(s);
  const [ux, uy] = openWay(s, 300);
  const x0 = s.world.x;
  const y0 = s.world.y;
  const mp0 = me.mp;
  assert.ok(C.shenCmd(s, [ux, uy]), 'G, out in the world');
  assert.ok(me.dash?.k?.blink, 'there and gone');
  assert.equal(Math.round(mp0 - me.mp), SHENTONG.shunyi.mp);
  assert.equal(me.cds.shen, SHENTONG.shunyi.cd);
  assert.ok(me.inv >= 0.3, 'nothing touches you while it lasts');
  play(s, 0.3);
  assert.equal(me.dash, null);
  const went = Math.hypot(s.world.x - x0, s.world.y - y0);
  assert.ok(went > 230 && went < 245, `went ${went.toFixed(1)}`);
  assert.ok((s.world.x - x0) * ux + (s.world.y - y0) * uy > went * 0.98, 'the way you steered');
  assert.equal(C.combatOf(s).fx.filter((f) => f.kind === 'blink').length, 2, 'a flicker where you were and where you are');
  // not again till it has waited; the 術 menu says so, and shares the wait
  assert.equal(C.shenCmd(s, [-ux, -uy]), false);
  assert.equal(AR.artsOf(s).find((a) => a.id === 'shunyi').why, '還在調息');
  play(s, SHENTONG.shunyi.cd + 0.2);
  assert.ok(!(me.cds.shen > 0));
  assert.ok(AR.castArt(s, 'shunyi'), 'from the 術 menu, the way you face');
  play(s, 0.3);
  // no 靈力, no 瞬移
  play(s, SHENTONG.shunyi.cd + 0.2);
  me.mp = 5;
  assert.equal(C.shenCmd(s, [ux, uy]), false);
  assert.equal(AR.artsOf(s).find((a) => a.id === 'shunyi').why, '靈力不足');
  // in a fight: through the wolf, not a hair of it touched
  const t = yuanying(6103);
  const b = trial(t);
  const tm = C.hero(t);
  const hp0 = b.hp;
  const d0 = Math.hypot(b.x - t.world.x, b.y - t.world.y);
  const ux2 = (b.x - t.world.x) / d0;
  const uy2 = (b.y - t.world.y) / d0;
  assert.ok(C.shenCmd(t, [ux2, uy2]));
  play(t, 0.15);
  assert.equal(b.hp, hp0, 'it strikes nothing on the way');
  assert.ok(tm.inv > 0, 'and nothing can strike you yet');
});

test('法相: only in a fight; ten breaths of a golden form behind you — four tenths more to what you do, three tenths less to what is done to you, and nothing throws you back', () => {
  const s = yuanying(6104, { techs: ['chaosheng'] });
  setShen(s, 'faxiang');
  assert.equal(shenOf(s), 'faxiang');
  const me = C.hero(s);
  const mp0 = me.mp;
  assert.equal(C.shenCmd(s), false, 'not out of a fight');
  assert.equal(me.mp, mp0, 'nothing spent');
  assert.ok(C.combatOf(s).notes.some((n) => /法相要在鬥法/.test(n.text)), 'and told why');

  // the same fight twice (the same dice), once with it behind you: the first blow you land, and the first you take
  const first = (fa, strike) => {
    const t = yuanying(6105, { techs: ['chaosheng'] });
    setShen(t, 'faxiang');
    const b = trial(t);
    const m = C.hero(t);
    if (fa) {
      assert.ok(C.shenCmd(t));
      assert.equal(C.faxiangLeft(t), SHENTONG.faxiang.last);
      assert.equal(m.cds.shen, SHENTONG.faxiang.cd);
    }
    let bp = b.hp;
    let mp = m.hp;
    let dealt = 0;
    let taken = 0;
    play(t, 8, (x) => {
      if (strike) C.attackCmd(x);
      return null;
    }, () => {
      if (strike && b.hp < bp) dealt = bp - b.hp;
      if (!strike && m.hp < mp) taken = mp - m.hp;
      bp = b.hp;
      mp = m.hp;
      return dealt || taken;
    });
    return { dealt, taken, kb: m.kb, t };
  };
  const a = first(false, true);
  const f = first(true, true);
  assert.ok(a.dealt > 0 && f.dealt > 0);
  assert.ok(Math.abs(f.dealt / a.dealt - (1 + SHENTONG.faxiang.dmg)) < 0.05, `struck for ${a.dealt}, with it ${f.dealt}`);
  const a2 = first(false, false);
  const f2 = first(true, false);
  assert.ok(a2.taken > 0 && f2.taken > 0);
  assert.equal(f2.taken, Math.max(1, Math.round(a2.taken * (1 - SHENTONG.faxiang.guard))), `took ${a2.taken}, with it ${f2.taken}`);
  assert.equal(f2.kb, null, 'not thrown back');
  // ten breaths, then gone (kept on your feet the while); a minute before it can stand again
  const t = f2.t;
  const m = C.hero(t);
  const alive = (x) => {
    C.hero(x).hp = C.hero(x).cap;
    return null;
  };
  assert.ok(play(t, SHENTONG.faxiang.last, alive, (x) => C.faxiangLeft(x) < 0.3));
  assert.ok(C.inCombat(t), 'the fight still on');
  play(t, 0.5, alive);
  assert.equal(m.faxiang, null);
  assert.ok(E.takeFeed(t).some((n) => /散成了點點金光/.test(n.text)), 'and you are told');
  assert.ok(m.cds.shen > 40);
  assert.ok(t.vars.shenUsed >= 1);
  // the fight over: it goes within a breath
  const u = f.t;
  const b = C.combatOf(u).beasts.find((x) => x.phantom && x.kind === 'demon_wolf');
  b.hp = 1;
  assert.ok(play(u, 6, (x) => {
    C.attackCmd(x);
    return null;
  }, (x) => !C.inCombat(x)), 'won');
  const was = C.faxiangLeft(u);
  play(u, DT * 2);
  assert.ok(was > 2 && C.faxiangLeft(u) > 0 && C.faxiangLeft(u) <= C.FAXIANG_FADE, `${was.toFixed(1)} → ${C.faxiangLeft(u).toFixed(2)}`);
  play(u, C.FAXIANG_FADE + 0.1);
  assert.equal(C.faxiangLeft(u), 0);
});

/** 金丹 (or more), done with 第一章 and over the river, put in at 江口 by the old ferryman on the sea map. */
function atSea(seed, realm = 3) {
  const s = fresh(seed);
  s.flags.opening_done = true;
  Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true });
  Object.assign(s.player, { realm, stage: 0, hp: 9999 });
  s.world.cross = 'crane_sea';
  E.step(s, 0.05, null);
  finish(s);
  assert.equal(s.world.map, 'wuhai');
  return s;
}

function stepUntil(s, input, ok, max = 4000, dt = 0.1) {
  for (let n = 0; n < max; n++) {
    if (ok()) return n;
    E.step(s, dt, input);
    resolvePending(s);
  }
  return -1;
}

test('踏浪: from the sea or its very edge out onto the waves (on them, not over them), quicker than swimming, 靈力 every breath; ashore it ends; given out far out, into the sea', () => {
  const s = atSea(6106);
  try {
    s.tod = 14;
    s.player.mp = undefined;
    assert.equal(AR.castArt(s, 'talang'), false, 'not learned');
    s.flags.talang_learned = true;
    // inland: no wave to step on
    E.placeAt(s, 2800, 1700);
    resolvePending(s);
    E.takeFeed(s);
    assert.equal(AR.castArt(s, 'talang'), false);
    assert.ok(E.takeFeed(s).some((f) => /踩不到浪頭/.test(f.text)));
    // far out, swimming: how far two seconds of it takes you
    E.placeAt(s, 3000, 4200);
    s.world.swim = { t: 0 };
    let [x0, y0] = [s.world.x, s.world.y];
    stepUntil(s, { x: 1, y: 0 }, () => false, 20);
    const swum = Math.hypot(s.world.x - x0, s.world.y - y0);
    // up onto the waves out of the water
    s.player.mp = 400;
    assert.ok(AR.castArt(s, 'talang'));
    assert.equal(s.world.fly?.by, 'talang');
    assert.ok(!E.swimming(s));
    [x0, y0] = [s.world.x, s.world.y];
    const mp0 = s.player.mp;
    stepUntil(s, { x: -1, y: 0 }, () => false, 20);
    const walked = Math.hypot(s.world.x - x0, s.world.y - y0);
    assert.ok(walked > swum * 2, `on the waves ${walked.toFixed(0)}, swimming ${swum.toFixed(0)}`);
    assert.ok(isSea(s.world.x, s.world.y));
    assert.ok(Math.abs(s.world.fly.z - (LEVEL.river + 2)) < 1.5, `on the water (z ${s.world.fly.z.toFixed(1)})`);
    assert.ok(mp0 - s.player.mp > SHENTONG.talang.mp * 1.5, '靈力 every breath');
    assert.equal(AR.artsOf(s).find((a) => a.id === 'talang').why, '已在浪上');
    // back in to the harbour beach: onto the sand, and walking
    E.placeAt(s, 2420, 2470);
    s.world.fly = null;
    s.world.swim = { t: 0 };
    assert.ok(AR.castArt(s, 'talang'));
    E.takeFeed(s);
    assert.ok(stepUntil(s, { x: 0, y: -1 }, () => !s.world.fly, 200) > 0, 'stepped ashore');
    assert.ok(!E.swimming(s) && !isSea(s.world.x, s.world.y), 'out on the land');
    assert.ok(E.takeFeed(s).some((f) => /踏上了岸/.test(f.text)));
    // from the edge of it, standing on the beach: out you go
    assert.ok(AR.castArt(s, 'talang'), 'from the water\'s edge');
    stepUntil(s, { x: 0, y: 1 }, () => isSea(s.world.x, s.world.y), 100);
    assert.ok(s.world.fly && isSea(s.world.x, s.world.y));
    // far out with nothing left: into the sea
    E.placeAt(s, 3000, 4200);
    s.world.fly = { by: 'talang', z: LEVEL.river + 2, state: 'air' };
    s.player.mp = 0.01;
    stepUntil(s, null, () => !s.world.fly, 40);
    assert.ok(E.swimming(s), 'given out: into the water');
    // a city's watch does not mind one who walks on the water by its harbour
    E.placeAt(s, 2600, 2560);
    s.world.swim = null;
    s.world.fly = { by: 'talang', z: LEVEL.river + 2, state: 'air' };
    s.player.mp = 400;
    E.takeFeed(s);
    stepUntil(s, null, () => false, 30);
    assert.ok(!E.takeFeed(s).some((f) => /禁空|巡城/.test(f.text)));
  } finally {
    useMap('donghuang');
  }
});

/** A wolf (made too strong to run from a 元嬰), up and coming for you. */
function strongWolf(s) {
  const def = BEASTS.find((b) => b.id === 'demon_wolf_a');
  const [x, y] = nearestOpen(s, def.x + 200, def.y + 60, 6);
  E.placeAt(s, x, y);
  resolvePending(s);
  const b = C.beastsInWorld(s, 5000).find((w) => w.uid === def.id);
  b.def = { ...b.def, power: 3000 };
  const ok = play(s, 14, (x2) => {
    if (C.inCombat(x2)) return null;
    const dx = b.x - x2.world.x;
    const dy = b.y - x2.world.y;
    const d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d };
  }, (x2) => C.inCombat(x2));
  assert.ok(ok, 'it came');
  return b;
}

/** A 元嬰 near death in a fight: the body goes. down: one who robbed for a living just killed (else none). */
function bodyGoes(seed, down) {
  const s = yuanying(seed, { injury: 3 });
  Object.assign(s.flags, { blood_night_done: true, finger_done: true, page_first: true, sea_sleep: true });
  s.vars.page_first = s.day;
  openPage(s);
  s.sys.subs = 0;
  s.player.xw = 5000;
  strongWolf(s);
  const Cs = C.combatOf(s);
  if (down) Cs.down = { name: down, kind: 'sea_pirate', t: Cs.t - (down === 'late' ? 61 : 2) };
  C.hero(s).hp = 1;
  play(s, 20, () => null, (x) => !!x.pending || x.dead);
  assert.ok(!s.dead, 'the 元嬰 got away');
  assert.equal(s.pending?.title, '倒下');
  return s;
}

test('奪舍: the body gone, and one who robbed for a living dead close by — take it (nothing lost; the book has it, and so will the 心魔), or grow your own', () => {
  assert.ok(C.DUOSHE_KINDS.has('sea_pirate') && C.DUOSHE_KINDS.has('jie_xiu') && C.DUOSHE_KINDS.has('bandit'));
  assert.ok(!C.DUOSHE_KINDS.has('demon_wolf') && !C.DUOSHE_KINDS.has('wolf'), 'a beast\'s body is not to be had');
  // take it
  const s = bodyGoes(6107, '獨眼海盜');
  const E0 = s.vars.escape;
  assert.ok(E0.lost > 0 && E0.down?.name === '獨眼海盜');
  const xw = s.player.xw;
  const life = s.player.lifeBonus || 0;
  const ink = inkOf(s);
  continueEvent(s);
  assert.equal(s.pending?.id, 'duoshe');
  assert.match(s.pending.text, /獨眼海盜/);
  pickText(s, '奪舍。');
  assert.equal(s.player.xw, xw + E0.lost, '修為 not lost after all');
  assert.equal(s.player.lifeBonus || 0, life + E0.years, 'nor the years');
  assert.equal(s.player.injury, 2, 'a body not your own: hurt, not near death');
  assert.equal(s.player.buffs.reborn, DUOSHE_FIT);
  assert.equal(inkOf(s), ink + 3, 'the book has it');
  assert.ok(s.flags.duoshe_done);
  finish(s);
  assert.match(C.demonWords(s).at, /獨眼海盜/, 'and the 心魔 says it first');
  // or not
  const t = bodyGoes(6108, '劫修');
  const xw2 = t.player.xw;
  continueEvent(t);
  assert.equal(t.pending?.id, 'duoshe');
  pickText(t, '我自己長');
  assert.equal(t.player.xw, xw2, 'the 修為 stays lost');
  assert.equal(t.player.injury, 3);
  assert.ok(t.flags.duoshe_refused && !t.flags.duoshe_done);
  finish(t);
  // none close by, or long cold: nothing to take
  for (const [seed, down] of [[6109, null], [6110, 'late']]) {
    const u = bodyGoes(seed, down);
    assert.ok(!u.queue.includes('duoshe'), `${down}: no 奪舍`);
    continueEvent(u);
    assert.notEqual(u.pending?.id, 'duoshe');
  }
});

test('心魔劫: what your page wrote and you took is what it says first', () => {
  const s = yuanying(6111);
  const plain = C.demonWords(s);
  assert.match(plain.at, /你不是主角/);
  s.flags.match_won = true;
  assert.match(C.demonWords(s).at, /三年之約/);
  s.vars.voice = { n: 2, took: ['a', 'b'] };
  s.flags.contest_won = true;
  const w = C.demonWords(s);
  assert.match(w.at, /三年之約/);
  assert.match(w.last, /大比/);
  s.flags.duoshe_done = true;
  s.vars.duoshe = { name: '獨眼海盜', kind: 'sea_pirate', day: 1 };
  assert.match(C.demonWords(s).at, /獨眼海盜/);
});

test('雷劫 with ink to 6 on your page: the cloud can see you — the first bolt where you stand, the rest close about it', () => {
  const zonesAt = (ink) => {
    const s = fresh(6112);
    s.tod = 12;
    E.placeAt(s, ...NODES.qingxu_temple.at);
    resolvePending(s);
    Object.assign(s.flags, { opening_done: true, blood_night_done: true, finger_done: true, page_first: true, sea_sleep: true });
    s.vars.page_first = s.day;
    openPage(s);
    if (ink) addInk(s, ink - inkOf(s));
    Object.assign(s.player, { realm: 4, stage: REALMS[4].stages.length - 1, weapon: 'qinggang_sword', injury: 0 });
    s.player.xw = REALMS[4].req[s.player.stage];
    openJie(s, 'leijie');
    resolvePending(s);
    // ((3.2) on the open ground: what water or stone does with them is in tests/leijie.test.js)
    s.jie.place = 'plain';
    const cloudOf = (x) => (C.combatOf(x).beasts || []).find((y) => y.kind === 'jieyun');
    const feed = [];
    assert.ok(play(s, 8, () => null, (x) => {
      feed.push(...E.takeFeed(x).map((f) => f.text));
      const b = cloudOf(x);
      return !!(b && b.state === 'windup' && b.zones);
    }), 'the first bolt gathers');
    const b = cloudOf(s);
    return { found: b.found, zones: b.zones, at: [s.world.x, s.world.y], feed };
  };
  const blind = zonesAt(0);
  assert.equal(blind.found, false);
  const seen = zonesAt(C.INK_FOUND);
  assert.equal(seen.found, true);
  const [x, y] = seen.zones[0];
  assert.ok(Math.hypot(x - seen.at[0], y - seen.at[1]) < 12, 'the first where you stand');
  const far = Math.max(...seen.zones.map(([zx, zy]) => Math.hypot(zx - x, zy - y)));
  const farBlind = Math.max(...blind.zones.map(([zx, zy]) => Math.hypot(zx - blind.zones[0][0], zy - blind.zones[0][1])));
  assert.ok(far <= 230 * 0.45 + 0.5, `close about it (${far.toFixed(0)})`);
  assert.ok(farBlind > far, `blind, all over (${farBlind.toFixed(0)})`);
  assert.ok(seen.feed.some((t) => /看得見你了/.test(t)), seen.feed.join(' / '));
});
