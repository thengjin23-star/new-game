// (2.1) 新的對手 (docs/2.1命中注定做法.md 六、十·9): the gulls that come after you over the sea; the sharks in
// it; 鮫人礁's night guards; the 大比 that goes as the 命簿 says; and 夔 up out of the gale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as AR from '../src/world/arts.js';
import { useMap } from '../src/world/atlas.js';
import { isSea } from '../src/world/terrain.js';
import { heightAt } from '../src/world/height.js';
import { pools } from '../src/core/body.js';
import { flyCost } from '../src/world/air.js';
import * as C from '../src/world/combat.js';
import { DASH } from '../src/content/moves.js';
import { NODES } from '../src/world/map.js';
import { FOES } from '../src/content/foes.js';
import { openPage, writeLine } from '../src/world/page.js';
import { continueEvent } from '../src/core/events.js';
import { EVENTS } from '../src/content/index.js';
import { KUI_BACK } from '../src/content/events/wuhai.js';
import { fresh, resolvePending, finish, pickText, goToPoi, waitUntil } from './helpers.js';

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

const said = (s, re) => E.takeFeed(s).some((f) => re.test(f.text));

test('海鳥: by day out on the open sea a flock comes after you and pecks at your 靈力, then has had enough; no fight', () => {
  const s = atSea(7101, 4);
  try {
    s.tod = 14;
    s.vars.sky = 'clear';
    s.flags.talang_learned = true;
    E.placeAt(s, 3000, 4200);
    s.world.swim = { t: 0 };
    s.player.mp = undefined;
    assert.ok(AR.castArt(s, 'talang'));
    E.takeFeed(s);
    const n = stepUntil(s, null, () => !!s.world.fly?.birds, (E.BIRDS.every[1] + 1) * 10);
    assert.ok(n > E.BIRDS.every[0] * 10 - 2, `not at once, and not never (${n})`);
    assert.ok(said(s, /海鳥從浪頭上追了上來/));
    assert.equal(s.vars.pecked, 1);
    assert.ok(E.liftOf(s).birds < 0.5, 'the painters: only just coming in');
    stepUntil(s, null, () => false, 15);
    assert.equal(E.liftOf(s).birds, 1, 'all about you');
    // what they cost you: more than standing on the waves does, but only a little
    const before = pools(s).mp;
    const left = s.world.fly.birds.left;
    assert.ok(stepUntil(s, null, () => !s.world.fly?.birds, 120) > 0, 'they go');
    const lost = before - pools(s).mp;
    const base = flyCost(s, 'talang') * left;
    assert.ok(lost > base + 3 * E.BIRDS.min, `pecked: ${lost.toFixed(1)} against ${base.toFixed(1)} for the waves`);
    assert.ok(lost < base + pools(s).maxMp * 0.12, 'a little');
    assert.ok(said(s, /啄夠了/));
    assert.ok(s.world.fly && E.liftOf(s).birds === 0);
    // a while yet before the next
    assert.ok(stepUntil(s, null, () => !!s.world.fly?.birds, E.BIRDS.every[0] * 10 - 5) < 0);
  } finally {
    useMap('donghuang');
  }
});

test('海鳥: none by night, none over the land; down on the shore they scatter', () => {
  const s = atSea(7102, 4);
  try {
    s.vars.sky = 'clear';
    s.flags.talang_learned = true;
    // night out on the waves
    s.tod = 21;
    E.placeAt(s, 3000, 4200);
    s.world.swim = { t: 0 };
    s.player.mp = undefined;
    assert.ok(AR.castArt(s, 'talang'));
    assert.ok(stepUntil(s, null, () => !!s.world.fly?.birds, (E.BIRDS.every[1] + 5) * 10) < 0, 'none by night');
    assert.ok(s.world.fly && isSea(s.world.x, s.world.y), 'still out on the waves');
    // by day, a sword over the land
    s.tod = 14;
    s.world.fly = null;
    E.placeAt(s, 2800, 1700);
    resolvePending(s);
    s.player.mp = undefined;
    s.world.fly = { by: 'sword', z: heightAt(2800, 1700) + 80, state: 'air' };
    assert.ok(!isSea(s.world.x, s.world.y));
    assert.ok(stepUntil(s, null, () => !!s.world.fly?.birds, (E.BIRDS.every[1] + 5) * 10) < 0, 'none over the land');
    assert.ok(s.world.fly?.by === 'sword', 'still up');
    // by day on the waves off the harbour beach: they come; a step ashore and they are gone
    s.world.fly = null;
    E.placeAt(s, 2420, 2470);
    s.world.swim = { t: 0 };
    s.player.mp = undefined;
    assert.ok(AR.castArt(s, 'talang'));
    assert.ok(stepUntil(s, null, () => !!s.world.fly?.birds, (E.BIRDS.every[1] + 1) * 10) >= 0, 'they come by the harbour too');
    E.takeFeed(s);
    assert.ok(stepUntil(s, { x: 0, y: -1 }, () => !s.world.fly, 200) > 0, 'stepped ashore');
    assert.ok(!E.liftOf(s).birds);
    // and a flock that sees the sun go down goes with it
    E.placeAt(s, 3000, 4200);
    s.world.swim = { t: 0 };
    s.player.mp = undefined;
    assert.ok(AR.castArt(s, 'talang'));
    assert.ok(stepUntil(s, null, () => !!s.world.fly?.birds, (E.BIRDS.every[1] + 1) * 10) >= 0);
    E.takeFeed(s);
    s.tod = 19.5;
    stepUntil(s, null, () => false, 2);
    assert.ok(!s.world.fly.birds);
    assert.ok(said(s, /海鳥叫了幾聲，散了/));
  } finally {
    useMap('donghuang');
  }
});

const DT = 1 / 30;

/** The sharks of a group, by its id (wherever they are now). */
function sharksOf(s, id) {
  return C.beastsInWorld(s, 9000).filter((b) => b.def.id === id);
}

test('鯊群: out on the open sea, only in it — they never see one on a sword over them, come for one swimming, and never leave the water', () => {
  const s = atSea(7201, 3);
  try {
    s.tod = 14;
    s.vars.sky = 'clear';
    const def = sharksOf(s, 'sharks_c')[0].def;
    // on a sword over them: nothing
    E.placeAt(s, def.x + 150, def.y);
    s.player.mp = undefined;
    s.world.fly = { by: 'sword', z: heightAt(def.x, def.y) + 120, state: 'air' };
    for (let k = 0; k < 5 / DT; k++) E.step(s, DT, null);
    assert.ok(!C.inCombat(s), 'not a look at one up in the air');
    // in the water among them: they come
    s.world.fly = null;
    E.placeAt(s, def.x + 230, def.y);
    s.world.swim = { t: 0 };
    s.player.hp = undefined;
    E.takeFeed(s);
    let came = -1;
    let dry = 0;
    for (let k = 0; k < 12 / DT; k++) {
      E.step(s, DT, null);
      resolvePending(s);
      if (came < 0 && C.inCombat(s)) came = k * DT;
      for (const b of sharksOf(s, 'sharks_c')) if (!isSea(b.x, b.y)) dry++;
      if (!E.swimming(s)) break;
    }
    assert.ok(came >= 0 && came < 3, `they came (${came})`);
    assert.equal(dry, 0, 'never out of the water');
    assert.ok(said(s, /鯊魚/));
  } finally {
    useMap('donghuang');
  }
});

test('鯊群: swim ashore and they can do nothing — they turn back to the open sea', () => {
  const s = atSea(7202, 3);
  try {
    s.tod = 14;
    s.vars.sky = 'clear';
    // (one of them brought in close to the shore by 鹽田, the better to see it)
    const [b] = sharksOf(s, 'sharks_c');
    Object.assign(b, { x: 1980, y: 2620, home: [1980, 2620], tx: 1980, ty: 2620 });
    E.placeAt(s, 1980, 2420);
    s.world.swim = { t: 0 };
    s.player.hp = undefined;
    let came = false;
    for (let k = 0; k < 4 / DT && !came; k++) {
      E.step(s, DT, null);
      resolvePending(s);
      came = C.inCombat(s);
    }
    assert.ok(came, 'it comes for you');
    // up the beach
    let out = false;
    for (let k = 0; k < 6 / DT && !out; k++) {
      E.step(s, DT, { x: 0, y: -1 });
      resolvePending(s);
      out = !E.swimming(s);
    }
    assert.ok(out, 'ashore');
    for (let k = 0; k < 5 / DT; k++) {
      E.step(s, DT, null);
      resolvePending(s);
    }
    assert.ok(!C.inCombat(s), 'it gave up');
    assert.ok(isSea(b.x, b.y), 'and it is in the sea still');
  } finally {
    useMap('donghuang');
  }
});

test('鯊群: in the water a dash is a burst of swimming — not so far, and not up onto the land', () => {
  const s = atSea(7203, 3);
  try {
    s.tod = 14;
    s.vars.sky = 'clear';
    // out of the way of every fin
    E.placeAt(s, 3000, 4200);
    s.world.swim = { t: 0 };
    C.hero(s);
    const x0 = s.world.x;
    assert.ok(C.dashCmd(s, [1, 0]));
    for (let k = 0; k < 0.5 / DT; k++) E.step(s, DT, null);
    const went = s.world.x - x0;
    assert.ok(went > DASH.dist * C.SWIM_DASH * 0.75 && went < DASH.dist * C.SWIM_DASH * 1.15, `${went.toFixed(0)} of ${DASH.dist}`);
    assert.ok(E.swimming(s) && isSea(s.world.x, s.world.y));
    // at the beach by 鹽田: it stops at the water's edge
    E.placeAt(s, 1980, 2420);
    s.world.swim = { t: 0 };
    C.combatOf(s).me.cds.dash = 0;
    assert.ok(C.dashCmd(s, [0, -1]));
    for (let k = 0; k < 0.5 / DT; k++) E.step(s, DT, null);
    assert.ok(isSea(s.world.x, s.world.y), 'still in the water');
  } finally {
    useMap('donghuang');
  }
});

test('鯊群: gone under in the water (nothing to make the fishermen come sooner) — they pull you out and put you ashore', () => {
  const s = atSea(7204, 3);
  try {
    s.tod = 14;
    s.vars.sky = 'clear';
    // a 避水丹 working: the sea takes nothing out of you, and no boat comes for one swimming so well
    s.player.buffs = { ...(s.player.buffs || {}), bishui: 1 };
    const def = sharksOf(s, 'sharks_c')[0].def;
    E.placeAt(s, def.x + 230, def.y);
    s.world.swim = { t: 0 };
    C.hero(s);
    s.player.hp = pools(s).cap * 0.12;
    let fell = false;
    for (let k = 0; k < 30 / DT && !fell; k++) {
      E.step(s, DT, null);
      fell = s.pending?.title === '倒下' || C.combatOf(s).outcome === 'fell';
    }
    assert.ok(fell, 'bitten down');
    assert.ok(/鯊魚/.test(JSON.stringify(s.pending || '')), 'the sharks\' own words');
    resolvePending(s);
    E.step(s, DT, null);
    resolvePending(s);
    assert.ok(!E.swimming(s), 'out of the water');
    const home = Object.keys(NODES).find((id) => NODES[id].at && Math.hypot(NODES[id].at[0] - s.world.x, NODES[id].at[1] - s.world.y) < 60);
    assert.ok(home, `put ashore at a landing (${Math.round(s.world.x)}, ${Math.round(s.world.y)})`);
    assert.ok(said(s, /漁船/));
    assert.ok(!s.dead);
  } finally {
    useMap('donghuang');
  }
});

/** The guards on the west end of 鮫人礁. */
const guardsOf = (s) => C.beastsInWorld(s, 9000).filter((b) => b.def.id === 'jiaoren_wei_a');

/** On the sand of the reef's west end, a little way off the guards (the crabs by her rocks kept out of it). */
function onReef(seed, favor) {
  const s = atSea(seed, 3);
  s.vars.sky = 'clear';
  s.world.mobs ||= {};
  s.world.mobs.reef_crabs_a = s.day + 30;
  assert.ok(s.npcs.a_lian, '阿漣 is someone you can know');
  s.npcs.a_lian.favor = favor;
  s.tod = 22;
  E.placeAt(s, 3540, 3420);
  resolvePending(s);
  E.takeFeed(s);
  C.hero(s);
  return s;
}

function stepFor(s, secs, until = () => false) {
  for (let k = 0; k < secs / DT; k++) {
    E.step(s, DT, null);
    resolvePending(s);
    if (until()) return true;
  }
  return false;
}

test('鮫人衛: by night on the west end of 鮫人礁 they come for anyone who is not 阿漣\'s friend; by day they are not there', () => {
  const s = onReef(7301, 0);
  try {
    assert.equal(guardsOf(s).length, 3, 'three of them by night');
    assert.ok(stepFor(s, 5, () => C.inCombat(s)), 'they come');
    assert.ok(said(s, /夜裡不許上礁/));
    assert.ok(guardsOf(s).every((b) => b.aggro));
    // 阿漣's own rocks are out of their sight
    const g = guardsOf(s)[0];
    assert.ok(Math.hypot(3740 - g.def.x, 3420 - g.def.y) > 270, 'her rocks are well away from them');
    const t = atSea(7302, 3);
    t.tod = 14;
    assert.equal(guardsOf(t).length, 0, 'by day the reef is the crabs\' and the gulls\'');
  } finally {
    useMap('donghuang');
  }
});

test('鮫人衛: for 阿漣\'s friend they stand aside; strike one that did and they all come — and she thinks the less of you', () => {
  const s = onReef(7303, 25);
  try {
    assert.ok(!stepFor(s, 5, () => C.inCombat(s)), 'they let you be');
    const feed = E.takeFeed(s).filter((f) => /讓開了/.test(f.text));
    assert.equal(feed.length, 1, 'said once');
    // up to one of them, and a blow
    const g = guardsOf(s)[0];
    E.placeAt(s, g.x - 36, g.y);
    resolvePending(s);
    C.hero(s);
    let struck = false;
    for (let k = 0; k < 4 / DT && !struck; k++) {
      C.attackCmd(s);
      E.step(s, DT, null);
      resolvePending(s);
      struck = s.vars.jrStruck === s.day;
    }
    assert.ok(struck, 'struck one that stood aside');
    assert.equal(s.npcs.a_lian.favor, 15, 'she hears of it');
    assert.ok(said(s, /再沒有人讓路了/));
    assert.ok(stepFor(s, 3, () => guardsOf(s).filter((b) => b.aggro).length === 3), 'all of them, now');
    assert.ok(C.inCombat(s));
  } finally {
    useMap('donghuang');
  }
});

/** 金丹 past the night of the blood moon, gone along with the 大比 line, at 臨江城's 擂台 for the round asked (its fight begun). */
function onStage(seed, round) {
  const s = fresh(seed);
  Object.assign(s.flags, { opening_done: true, blood_night_done: true, finger_done: true, page_first: true, sea_sleep: true, chapter1_done: true, zhongzhou_crossed: true });
  Object.assign(s.player, { realm: 3, stage: 0, hp: 99999 });
  s.vars.bloodNight = s.day;
  s.vars.night = { done: true, day: s.day, fates: {} };
  s.vars.page_first = s.day;
  openPage(s);
  s.sched = s.sched.filter((x) => x.ev !== 'pg_write');
  waitUntil(s, writeLine(s, 'contest', 3).due);
  for (let k = 0; k < 30 && s.pending?.id !== 'pg_contest'; k++) {
    if (s.pending) while (s.pending && s.pending.id !== 'pg_contest') finish(s);
    else E.rest(s, 1);
  }
  pickText(s, '去臨江城');
  finish(s);
  s.world.cross = 'crane_ferry';
  E.step(s, 0.05, null);
  finish(s);
  s.vars.contest.round = round;
  s.tod = 14;
  goToPoi(s, 'lj_board');
  finish(s);
  for (let k = 0; k < 6 && s.pending?.id !== 'lj_board'; k++) {
    finish(s);
    E.interact(s, { kind: 'poi', id: 'lj_board' });
  }
  pickText(s, '上擂台');
  continueEvent(s);
  s.player.hp = undefined;
  C.hero(s);
  pickText(s, `大比・第${['一', '二', '三'][round]}輪`);
  assert.ok(s.rtFight, 'fought out on the stage');
  E.step(s, DT, null);
  return s;
}

/** Stand there and do nothing until the story has something to say (or the time is up): the one you faced. */
function standThere(s, secs = 90) {
  const foe = C.beastsInWorld(s, 3000).find((b) => b.story);
  for (let t = 0; t < secs && !s.pending; t += DT) E.step(s, DT, null);
  return foe;
}

test('大比: the 命簿\'s line — they slip at just the wrong moment, weaker each time, till they put the blade down: even one who only stands there wins; the stage at sea reads no book', () => {
  assert.ok(FOES.dabi.rt.slip, 'the 大比\'s');
  assert.equal(FOES.swordsman.rt.slip, undefined, '散修會館\'s (and the 天驕榜\'s own bouts): as they truly go');
  try {
    const s = onStage(3371, 2);
    const foe = C.beastsInWorld(s, 3000).find((b) => b.story);
    const dmg0 = foe.dmg;
    let pulled = false;
    for (let t = 0; t < 90 && !s.pending; t += DT) {
      E.step(s, DT, null);
      pulled ||= C.combatOf(s).fx.some((f) => f.kind === 'inkpull');
    }
    assert.match(s.pending?.result?.text || '', /執事把魁首的彩頭捧了上來/, 'won the last round, standing there');
    assert.equal(foe.slips, FOES.dabi.rt.slip.out);
    assert.equal(foe.state, 'yield');
    assert.ok(Math.abs(foe.dmg - dmg0 * FOES.dabi.rt.slip.fade ** foe.slips) < 1e-9, 'weaker each time it slipped');
    assert.ok(pulled, 'a thread of ink to its wrist');
    const feed = E.takeFeed(s).map((f) => f.text).join('\n');
    assert.match(feed, /把兵器放下了：「……這一場，不是我的。」/);
    assert.ok(pools(s).hp > pools(s).cap * 0.5, 'hardly touched');
    // without the book's hand, the same one standing there loses
    const slip = FOES.dabi.rt.slip;
    delete FOES.dabi.rt.slip;
    try {
      const u = onStage(3371, 2);
      standThere(u);
      assert.match(u.pending?.result?.text || '', /你輸了/);
    } finally {
      FOES.dabi.rt.slip = slip;
    }
  } finally {
    useMap('donghuang');
  }
});

/** Walk out onto 龍王廟's cape (from up by the temple, so as to come to it): what comes up, if anything. */
function ontoTheCape(s) {
  E.placeAt(s, 3440, 2330);
  E.step(s, DT, null);
  resolvePending(s);
  E.placeAt(s, 3495, 2505);
  for (let k = 0; k < 5 && !s.pending; k++) E.step(s, DT, null);
  return s.pending?.id || null;
}

test('夔: up onto 龍王廟\'s cape out of the gale — walk out onto it in a gale (or a storm) and it comes up at you; on a fair day, nothing; fiercer in a gale; 廟祝 tells of it', () => {
  try {
    const s = atSea(3381);
    assert.equal(ontoTheCape(s), null, 'a fair day: only the waves');
    s.vars.sky = 'gale';
    assert.equal(ontoTheCape(s), 'lw_kui');
    assert.match(s.pending.text, /鼓聲/);
    assert.match(s.pending.text, /一頭蒼色的獸，像牛，只有一條腿/);
    assert.match(s.pending.text, /颶風裡，牠的鼓聲格外響/);
    const c = EVENTS.lw_kui.choices.find((x) => x.fight);
    const gale = c.check.diff(s);
    s.vars.sky = 'storm';
    assert.ok(gale > c.check.diff(s), 'more in a gale than in a storm');
    pickText(s, '退回廟裡去');
    finish(s);
    assert.ok(s.flags.kui_seen);
    s.vars.sky = 'storm';
    assert.equal(ontoTheCape(s), 'lw_kui', 'a storm brings it too');
    assert.match(s.pending.text, /浪裡又響起了鼓聲/);
    finish(s);
    // 廟祝, for one not yet at 金丹 (at it, the god's drop comes first)
    const u = atSea(3382, 2);
    goToPoi(u, 'lw_shrine');
    finish(u);
    E.interact(u, { kind: 'poi', id: 'lw_shrine' });
    assert.equal(u.pending?.id, 'lw_kui_hint');
    assert.match(u.pending.text, /一隻腳的雷獸/);
    finish(u);
    assert.ok(u.flags.lw_kui_hint);
  } finally {
    useMap('donghuang');
  }
});

test('夔: beaten — its horn (結嬰丹\'s); none comes up for a month even in a gale, then another does; one who does nothing is thrown off the cape into the sea', () => {
  try {
    const s = atSea(3383);
    s.vars.sky = 'gale';
    assert.equal(ontoTheCape(s), 'lw_kui');
    pickText(s, '迎上去');
    assert.ok(s.rtFight, 'fought out on the cape');
    resolvePending(s, undefined, 'won');
    assert.equal(s.player.items.kui_horn, 1);
    assert.ok(s.flags.kui_beaten);
    assert.equal(s.vars.kui_day, s.day);
    assert.ok(s.rumors.some((r) => r.text.includes('一隻腳的雷獸')));
    assert.equal(ontoTheCape(s), null, 'not again so soon, gale or no gale');
    waitUntil(s, s.day + KUI_BACK);
    s.vars.sky = 'gale';
    assert.equal(ontoTheCape(s), 'lw_kui');
    assert.match(s.pending.text, /不只一頭夔/);
    pickText(s, '迎上去');
    resolvePending(s, undefined, 'won');
    assert.equal(s.player.items.kui_horn, 2, 'enough for the two pills a body can take');
    // stand there and do nothing: its leg comes down, and you go into the sea
    const u = atSea(3384);
    u.vars.sky = 'gale';
    u.player.hp = undefined;
    C.hero(u);
    assert.equal(ontoTheCape(u), 'lw_kui');
    pickText(u, '迎上去');
    for (let t = 0; t < 90 && !u.pending; t += DT) E.step(u, DT, null);
    assert.match(u.pending?.result?.text || '', /一起掉進了海裡/);
    finish(u);
    assert.ok(u.world.swim, 'in the water off the cape');
    assert.ok(!u.player.items.kui_horn);
  } finally {
    useMap('donghuang');
  }
});
