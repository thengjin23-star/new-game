// (3.2) 化神的雷劫 (docs/3.2化神做法.md 一): the cloud does not fall at once. It goes where you go for seven days; you choose the
// ground, and the ground makes a difference.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS } from '../src/content/index.js';
import { openJie, jieFalls } from '../src/core/jie.js';
import { WAIT, callDown, cloudAway, cloudDays, cloudWaits, groundAt, waterBy } from '../src/world/leijie.js';
import { BEAST_MOVES } from '../src/content/moves.js';
import { callLines } from '../src/world/people.js';
import { repOf } from '../src/world/factions.js';
import { T } from '../src/world/geo.js';
import { collides, isReachable, terrainAt } from '../src/world/terrain.js';
import * as CB from '../src/world/combat.js';
import * as E from '../src/world/explore.js';
import { seclusionBlocker } from '../src/core/actions.js';
import { continueEvent, pickEvent, startEvent } from '../src/core/events.js';
import { migrate, serialize } from '../src/core/save.js';
import { dayAt } from '../src/core/calendar.js';
import { nightDay } from '../src/world/night.js';
import { nextGoal } from '../src/world/guide.js';
import { weatherNow } from '../src/world/weather.js';
import { NODES } from '../src/world/map.js';
import { DT, alone, atGate, clouded, cloudOf, fed, play, setDown } from './jiekit.js';
import { MEADOW, finish, pickText } from './helpers.js';

const BAD = /undefined|NaN|\[object|=>|\$\{|null/;
const texts = (s) => [s.pending?.title, s.pending?.text, s.pending?.result?.text, ...(s.pending?.choices || []).map((c) => c.text)].filter(Boolean).join('\n');
/** On the plain, well away from anything. */
const OUT = { region: 'wilds', at: MEADOW };

// ── it waits ──

test('the odds have come up: the cloud gathers over you, and does not fall', () => {
  const s = atGate(OUT);
  openJie(s, 'leijie');
  assert.match(s.pending.text, /跟/, 'it is said to come after you');
  continueEvent(s);
  assert.equal(s.pending, null);
  assert.ok(cloudWaits(s));
  assert.equal(s.jie.until, s.day + WAIT);
  assert.equal(cloudDays(s), WAIT);
  play(s, 12, () => ({ x: 1, y: 0.3 }));
  assert.ok(!CB.inCombat(s) && !cloudOf(s), 'nothing has come down');
  assert.ok(cloudWaits(s));
  delete s.vars.sky;
  assert.notEqual(weatherNow(s).id, 'storm', 'and it does not rain yet');
});

test('the 心魔劫 is as it was: it begins at once', () => {
  const s = atGate(OUT);
  Object.assign(s.player, { realm: 3, stage: 3 });
  openJie(s, 'xinmo');
  assert.ok(jieFalls(s));
  finish(s);
  play(s, 1);
  assert.ok(CB.combatOf(s).jie);
});

test('it goes where you go, over a pass into another land as well, and its days go by', () => {
  const s = clouded({ region: 'yanhui_pass' });
  s.world.cross = 'yanhui_pass';
  E.step(s, DT, null);
  finish(s);
  assert.equal(s.world.map, 'beiyuan');
  assert.ok(cloudWaits(s));
  const left = cloudDays(s);
  E.rest(s, 24);
  finish(s);
  assert.equal(cloudDays(s), left - 1);
  play(s, 2);
  assert.ok(!CB.inCombat(s));
});

test('while it waits you live as you did; only you cannot shut yourself away', () => {
  const s = clouded(OUT);
  assert.match(seclusionBlocker(s), /劫在等你/);
  const day = s.day;
  E.rest(s, 30);
  assert.ok(s.day > day, 'you can rest');
});

test('the line at the top says so, before anything else', () => {
  const s = clouded(OUT);
  const g = nextGoal(s);
  assert.equal(g.key, 'jie');
  assert.match(g.text + g.why, /劫/);
  assert.match(g.why, /七天|雷/);
});

// ── the ground ──

test('what the ground is, to the thunder', () => {
  const at = (region, spot) => {
    const s = setDown(atGate(), region, spot);
    return groundAt(s);
  };
  assert.equal(at('wilds', MEADOW), 'plain');
  assert.equal(at('qingshi_town'), 'town');
  assert.equal(at('linjiang'), 'town');
  assert.equal(at('bailang_camp'), 'town');
  assert.equal(at('black_forest'), 'wood');
  assert.equal(at('leize'), 'marsh');
  assert.equal(at('zhuxin'), 'under');
  assert.equal(at('iron_mine'), 'under');
  assert.equal(at('bingyuan'), 'plain');
  // (three of them and a kettle are not a town)
  assert.notEqual(at('houmen'), 'town');
});

test('by the water is another matter than in the fields', () => {
  const s = setDown(atGate(), 'mirror_lake');
  // somewhere on the lake's shore
  let shore = 0;
  for (let a = 0; a < 24; a++) for (let r = 60; r <= 520; r += 20) {
    const x = NODES.mirror_lake.at[0] + Math.cos((a * Math.PI) / 12) * r;
    const y = NODES.mirror_lake.at[1] + Math.sin((a * Math.PI) / 12) * r;
    if (groundAt(s, x, y) === 'water') shore++;
  }
  assert.ok(shore > 5, `${shore} spots`);
});

// ── you say where ──

test('「就在這裡渡」: what the place is like is told first; then it falls there', () => {
  const s = clouded(OUT);
  startEvent(s, 'lj_here');
  assert.match(s.pending.text, /空|平/);
  pickText(s, '換個地方');
  finish(s);
  play(s, 1);
  assert.ok(cloudWaits(s) && !CB.inCombat(s), 'another place, then');
  startEvent(s, 'lj_here');
  pickText(s, '就在這裡');
  finish(s);
  assert.equal(s.jie.place, 'plain');
  assert.ok(!cloudWaits(s) && jieFalls(s));
  play(s, 1);
  assert.ok(cloudOf(s), 'it is over you');
  assert.ok(CB.inCombat(s) && s.jie.on);
  delete s.vars.sky;
  assert.equal(weatherNow(s).id, 'storm');
});

test('the card has its own words for every kind of ground, and for how the thunder finds you', () => {
  const seen = new Set();
  for (const [region, at, kind] of [['wilds', MEADOW, 'plain'], ['qingshi_town', undefined, 'town'], ['black_forest', undefined, 'wood'], ['leize', undefined, 'marsh'], ['zhuxin', undefined, 'under']]) {
    for (const way of ['wash', 'keep', 'none', 'self', 'su']) {
      const s = clouded({ region, at, way });
      startEvent(s, 'lj_here');
      assert.equal(s.pending.ctx.data.ground ?? groundAt(s), kind);
      assert.doesNotMatch(texts(s), /undefined|NaN|\[object|=>|\$\{|null/);
      seen.add(s.pending.text);
    }
  }
  assert.ok(seen.size >= 15, `${seen.size} different ones`);
});

test('flying, you are told to come down first', () => {
  const s = clouded(OUT);
  s.world.fly = { by: 'sword', z: 200, state: 'air' };
  startEvent(s, 'lj_here');
  const c = s.pending.choices.find((x) => x.text.includes('就在這裡'));
  assert.ok(c?.disabled, 'not from up there');
});

// ── the seventh day ──

test('on the seventh day it waits no longer: where you are is where it falls', () => {
  const s = clouded(OUT);
  s.day = s.jie.until;
  play(s, 1, () => null, (x) => !!x.pending);
  assert.equal(s.pending?.id, 'lj_due');
  finish(s);
  play(s, 1);
  assert.ok(CB.combatOf(s).jie && s.jie.on);
  assert.equal(s.jie.place, 'plain');
});

test('up in the air on the seventh day, it presses you down', () => {
  const s = clouded(OUT);
  s.world.fly = { by: 'sword', z: 300, state: 'air' };
  s.day = s.jie.until;
  const heard = [];
  play(s, 25, () => ({ x: 1, y: 0 }), (x) => {
    heard.push(fed(x));
    return !!x.pending;
  });
  assert.equal(s.world.fly, null);
  assert.equal(s.pending?.id, 'lj_due');
  assert.match(heard.join('\n'), /雲/);
});

test('in a town on the seventh day, you may still run out of it', () => {
  const s = clouded({ region: 'qingshi_town' });
  s.day = s.jie.until;
  play(s, 1, () => null, (x) => !!x.pending);
  assert.equal(s.pending?.id, 'lj_due');
  pickText(s, '往');
  finish(s);
  assert.notEqual(groundAt(s), 'town');
  play(s, 1);
  assert.ok(CB.combatOf(s).jie, 'and there it falls');
});

test('out on the sea, and all about 歸墟, it does not come after you: it waits on the shore, and gives you a day', () => {
  const s = clouded({ region: 'jingluo' });
  assert.ok(cloudAway(s));
  s.day = s.jie.until + 30;
  const heard = [];
  play(s, 3, () => null, (x) => {
    heard.push(fed(x));
    return !!x.pending;
  });
  assert.equal(s.pending, null);
  assert.ok(cloudWaits(s), 'still waiting, a month too late');
  assert.match(heard.join('\n'), /海|跟/);
  // back where things are written down
  const t = setDown(s, 'wangchao');
  assert.ok(!cloudAway(t));
  play(t, 1);
  assert.equal(t.pending, null, 'not on the quay');
  assert.ok(cloudDays(t) >= 1);
  t.day = t.jie.until;
  play(t, 1, () => null, (x) => !!x.pending);
  assert.equal(t.pending?.id, 'lj_due');
});

test('it does not come down on a day that has a night of its own coming', () => {
  const s = clouded({ region: 'qingshi_town', day: dayAt(10, 7, 9) });
  delete s.flags.blood_night_done;
  delete s.vars.night;
  s.flags.night_warned = true;
  s.jie.until = nightDay(s);
  s.day = nightDay(s);
  s.tod = 9;
  play(s, 1);
  assert.notEqual(s.pending?.id, 'lj_due');
  assert.ok(cloudWaits(s));
});

// ── what the thunder does there ──

/** Under way on that ground, the first bolt not yet down. */
function under(opts) {
  const s = clouded(opts);
  callDown(s, { cleared: !!opts.cleared });
  play(s, 1);
  assert.ok(cloudOf(s), 'over you');
  return s;
}
/** Go through it untouched (you cannot be killed here), and give what each step of it shows to see. */
function through(s, secs, see, brain = () => null) {
  const C = CB.combatOf(s);
  play(s, secs, brain, () => {
    alone(s);
    if (C.me) Object.assign(C.me, { hp: C.me.cap, shield: 0 });
    see?.(C);
    return !C.jie;
  });
}

test('on the plain it is as it always was: three 重, a minute of it', () => {
  const s = under(OUT);
  const b = cloudOf(s);
  assert.equal(b.ground, 'plain');
  assert.equal(b.def.cloud, 60);
  assert.equal(b.R.phases.length, 2);
  let pools = 0;
  through(s, 20, (C) => { pools = Math.max(pools, C.pools.length); });
  assert.equal(pools, 0, 'nothing burns');
});

test('in the wood it burns a while where it fell, and never the whole wood at once', () => {
  const s = under({ region: 'black_forest' });
  assert.equal(cloudOf(s).ground, 'wood');
  let most = 0;
  const spots = new Set();
  through(s, 30, (C) => {
    most = Math.max(most, C.pools.length);
    for (const p of C.pools) {
      assert.equal(p.kind, 'fire');
      spots.add(`${Math.round(p.x)},${Math.round(p.y)}`);
    }
  });
  assert.ok(most >= 6 && most <= 14, `${most} at once`);
  assert.ok(spots.size > most, 'and new ones after them');
  through(s, 60);
  assert.equal(CB.combatOf(s).pools.length, 0, 'all out when it is over');
});

/** A spot on the lake's shore, so far from the water. */
function shore(s, far) {
  const [cx, cy] = NODES.mirror_lake.at;
  for (let r = 60; r <= 700; r += 10) for (let a = 0; a < 40; a++) {
    const x = cx + Math.cos((a * Math.PI) / 20) * r;
    const y = cy + Math.sin((a * Math.PI) / 20) * r;
    if (groundAt(s, x, y) === 'water' && !waterBy(x, y, far - 20) && waterBy(x, y, far + 20) && isReachable(x, y) && !collides(s, x, y, 20)) return [x, y];
  }
  return null;
}

test('by the water half of it goes in; and what goes in runs along the shore', () => {
  const dry = { in: 0, all: 0 };
  const wet = { in: 0, all: 0, jolts: 0, onLand: 0 };
  const count = (into) => (C) => {
    const b = C.beasts.find((x) => x.kind === 'jieyun');
    if (b?.state === 'windup' && b.zones && b.zones !== into.last) {
      into.last = b.zones;
      for (const [x, y] of b.zones) {
        into.all++;
        if (terrainAt(x, y) === T.WATER) into.in++;
      }
    }
    for (const q of C.bursts) if (q.jolt && !(into.seen ||= new Set()).has(q)) {
      into.seen.add(q);
      into.jolts++;
      if (terrainAt(q.x, q.y) !== T.WATER && waterBy(q.x, q.y, 30)) into.onLand++;
    }
  };
  const a = atGate({ region: 'mirror_lake' });
  const spot = shore(a, 80);
  assert.ok(spot, 'a shore to stand on');
  const s = under({ region: 'mirror_lake', at: spot });
  assert.equal(cloudOf(s).ground, 'water');
  through(s, 30, count(wet));
  // (the same spot, were it the plain)
  const u = clouded({ region: 'mirror_lake', at: spot });
  u.jie.place = 'plain';
  play(u, 1);
  through(u, 30, count(dry));
  const share = (x) => x.in / x.all;
  assert.ok(share(wet) > share(dry) + 0.15, `${share(wet).toFixed(2)} of them, against ${share(dry).toFixed(2)}`);
  assert.ok(wet.jolts > 4 && wet.onLand === wet.jolts, `${wet.jolts} along the shore, ${wet.onLand} where one can stand`);
  assert.equal(dry.jolts || 0, 0);
});

test('with a page it can read, water at your back is half the thunder turned aside', () => {
  const near = (place) => {
    const a = atGate({ region: 'mirror_lake', way: 'keep' });
    const spot = shore(a, 110);
    const s = clouded({ region: 'mirror_lake', at: spot, way: 'keep' });
    s.jie.place = place;
    play(s, 1);
    assert.ok(cloudOf(s).found, 'it knows your name');
    const first = [];
    through(s, 25, (C) => {
      const b = C.beasts.find((x) => x.kind === 'jieyun');
      if (b?.state === 'windup' && b.zones && b.zones !== b.seenZones) {
        b.seenZones = b.zones;
        first.push(Math.hypot(b.zones[0][0] - s.world.x, b.zones[0][1] - s.world.y));
      }
    });
    return first.reduce((n, d) => n + d, 0) / first.length;
  };
  assert.ok(near('plain') < 4, 'right where you stand');
  assert.ok(near('water') > 30, 'half way to the water');
});

test('in a town a bolt that misses you is on somebody’s roof; sent away first, nobody is under it', () => {
  for (const cleared of [false, true]) {
    const s = under({ region: 'qingshi_town', cleared });
    assert.equal(cloudOf(s).ground, 'town');
    s.npcs.wang_er.met = true;
    const heard = [];
    through(s, 70, () => heard.push(fed(s)));
    const J = s.vars.lj;
    assert.equal(J.how, 'won');
    assert.equal(J.ground, 'town');
    assert.ok(J.roofs >= 3, `${J.roofs} roofs`);
    assert.equal(J.cleared, cleared);
    assert.match(heard.join('\n'), cleared ? /屋子裡沒有人/ : /有人叫了一聲/);
    assert.match(s.pending.title, /突破成功/);
    continueEvent(s);
    assert.equal(s.pending?.id, 'lj_town', 'and then there are the roofs');
    assert.match(s.pending.text, cleared ? /沒有人受傷/ : /一個老人/);
  }
});

test('over 雷澤: four 重, thicker, and it numbs; what it leaves is left to you', () => {
  const s = under({ region: 'leize' });
  const b = cloudOf(s);
  assert.equal(b.ground, 'marsh');
  assert.equal(b.R.phases.length, 3);
  assert.ok(b.def.cloud > 60);
  const had = s.player.items.leisui || 0;
  const heard = [];
  through(s, b.def.cloud + 12, () => heard.push(fed(s)));
  assert.match(heard.join('\n'), /第四重/);
  assert.equal(s.player.realm, 5);
  assert.ok((s.player.items.leisui || 0) >= had + 3, '雷髓');
  assert.match(s.pending.text, /雷髓/);
  // it numbs, as a 雷獸 does
  const u = under({ region: 'leize' });
  const C = CB.combatOf(u);
  CB.hurtMe(u, C, cloudOf(u), 0.1, { feed: () => {}, signal: () => {} }, [1, 0, 1], BEAST_MOVES[cloudOf(u).R.moves[0]]);
  assert.ok(C.me.numb > 0);
});

test('with stone overhead it is the stone that comes down first: few of them, and great', () => {
  const s = under({ region: 'zhuxin', way: 'keep' });
  const b = cloudOf(s);
  assert.equal(b.ground, 'under');
  assert.ok(b.found);
  let most = 0;
  let close = 0;
  let volleys = 0;
  through(s, 18, (C) => {
    const c = C.beasts.find((x) => x.kind === 'jieyun');
    if (c?.state === 'windup' && c.zones && c.zones !== c.seenZones) {
      c.seenZones = c.zones;
      volleys++;
      most = Math.max(most, c.zones.length);
      if (Math.hypot(c.zones[0][0] - s.world.x, c.zones[0][1] - s.world.y) < 2) close++;
      assert.ok(BEAST_MOVES[c.move].radius > 70, 'great ones');
    }
  });
  assert.ok(volleys > 3 && most <= 3, `${volleys} volleys of at most ${most}`);
  assert.equal(close, 0, 'a stone cannot read your name');
});

test('something else come into it does not keep it from being over: you have come through, and that goes on', () => {
  for (const stays of [true, false]) {
    const s = under({ region: 'leize' });
    const C = CB.combatOf(s);
    const b = CB.setDown(s, 'lei_mang', s.world.x + 120, s.world.y);
    let over = 0;
    through(s, 100, () => {
      Object.assign(b, { hp: b.maxHp, state: b.state === 'flee' ? 'chase' : b.state });
      // (and if it loses you just as the cloud goes: you did not run from the thunder)
      if (!cloudOf(s) || cloudOf(s).hp < cloudOf(s).maxHp * 0.01) over++;
      if (!stays && over) Object.assign(b, { state: 'return', aggro: false });
    });
    assert.equal(s.player.realm, 5, stays ? 'with it still at you' : 'with it gone off');
    assert.equal(s.vars.lj.how, 'won');
    if (stays) assert.ok(C.on, 'and the other fight is not over');
  }
});

test('every kind of ground can be come through, and lost on: the cost is what it was', () => {
  for (const region of ['wilds', 'mirror_lake', 'black_forest', 'qingshi_town', 'leize', 'zhuxin']) {
    const at = region === 'wilds' ? MEADOW : region === 'mirror_lake' ? shore(atGate({ region }), 80) : undefined;
    const won = under({ region, at });
    through(won, 95);
    assert.equal(won.player.realm, 5, `${region}: come through`);
    assert.equal(won.jie, null);
    assert.equal(won.vars.lj.how, 'won');
    const lost = under({ region, at });
    const xw = lost.player.xw;
    // (nothing that would catch you: the thunder lands)
    lost.player.items = {};
    lost.player.yyRest = lost.day;
    lost.vars.escape = lost.day;
    CB.combatOf(lost).me.hp = 1;
    play(lost, 90, () => null, (x) => !x.jie);
    finishing(lost);
    assert.equal(lost.player.realm, 4, `${region}: lost`);
    assert.ok(lost.player.xw < xw && lost.player.injury >= 1, `${region}: it costs`);
    assert.equal(lost.vars.lj.how, 'lost');
    assert.match(lost.lostText, /雷劫|醒來/);
  }
});
/** What it said, and the cards after it seen to. */
function finishing(s) {
  s.lostText = s.pending?.text || '';
  let guard = 0;
  while (s.pending && guard++ < 8) {
    if (s.pending.id === 'lj_town') pickText(s, '走開');
    else continueEvent(s);
  }
}

// ── a town afterwards ──

test('the roofs: money, or your own two hands, or your back turned — and the street remembers which', () => {
  const after = (how, { cleared = false } = {}) => {
    const s = under({ region: 'linjiang', cleared });
    for (const n of Object.values(s.npcs)) if (n.loc === 'linjiang') Object.assign(n, { met: true, favor: 20 });
    s.player.ls = 99999;
    through(s, 70);
    continueEvent(s);
    assert.equal(s.pending.id, 'lj_town');
    const before = { day: s.day, ls: s.player.ls, rep: repOf(s, 'linjiang') };
    pickText(s, { ls: '賠錢', hands: '自己', none: '走開' }[how]);
    const out = { days: s.day - before.day, ls: before.ls - s.player.ls, rep: repOf(s, 'linjiang') - before.rep, s };
    finish(s);
    assert.equal(s.vars.lj.paid, how);
    return out;
  };
  const ls = after('ls');
  const hands = after('hands');
  const none = after('none');
  const kind = after('ls', { cleared: true });
  assert.ok(ls.ls > 0 && ls.days === 0);
  assert.ok(hands.days >= 4 && hands.ls === 0);
  assert.ok(none.rep < ls.rep && ls.rep < hands.rep, `${none.rep} ${ls.rep} ${hands.rep}`);
  assert.ok(kind.ls < ls.ls, 'nobody was under them: cheaper');
  // what is called out there from now on
  const calls = (x) => callLines(x.s, 'linjiang').join();
  assert.notEqual(calls(ls), calls(hands));
  assert.notEqual(calls(none), calls(hands));
  none.s.day += 360 * 12;
  hands.s.day += 360 * 12;
  assert.equal(calls(none), calls(hands), 'twelve years on it is forgotten');
});

test('with that over your head the street looks up at it; when it has gone, it does not', () => {
  const s = clouded({ region: 'qingshi_town' });
  assert.match(callLines(s, 'qingshi_town').join(), /雲/);
  s.jie = null;
  assert.doesNotMatch(callLines(s, 'qingshi_town').join(), /那朵雲/);
});

// ── what it is ──

test('at the water of 雷澤, once you have been through it: what the thunder is', () => {
  for (const [awake, way] of [[false, 'none'], [true, 'wash'], [true, 'keep'], [true, 'self'], [true, 'none']]) {
    const s = atGate({ region: 'leize', way });
    if (awake) s.flags.sys_awakened = true;
    assert.notEqual(pickEvent(s, 'explore', 'leize', { poi: 'lz_drift' }), 'lj_knife', 'not before');
    Object.assign(s.player, { realm: 5, stage: 0, xw: 0 });
    assert.equal(pickEvent(s, 'explore', 'leize', { poi: 'lz_drift' }), 'lj_knife');
    startEvent(s, 'lj_knife');
    assert.match(s.pending.text, /書刀/);
    assert.match(s.pending.text, /改錯字/);
    assert.doesNotMatch(texts(s), BAD);
    assert.doesNotMatch(texts(s), /劍仙|師徒|徒弟|紙的背面|飛升/);
    pickText(s, '放回水上');
    finish(s);
    assert.ok(s.flags.lj_knife);
    assert.notEqual(pickEvent(s, 'explore', 'leize', { poi: 'lz_drift' }), 'lj_knife', 'once');
  }
});

test('come through at 雷澤 itself, you are told there and then; and not a second time', () => {
  const s = under({ region: 'leize' });
  s.flags.sys_awakened = true;
  through(s, 95);
  assert.equal(s.player.realm, 5);
  const next = () => { let n = 0; while (s.pending && s.pending.id !== 'lj_knife' && n++ < 8) continueEvent(s); return s.pending?.id; };
  assert.equal(next(), 'lj_knife');
  pickText(s, '放回水上');
  finish(s);
  assert.ok(s.flags.lj_knife);
  assert.notEqual(pickEvent(s, 'explore', 'leize', { poi: 'lz_drift' }), 'lj_knife');
  // (who has not come through it has seen nothing yet)
  const t = under({ region: 'leize' });
  Object.assign(t.player, { items: {}, yyRest: t.day });
  t.vars.escape = t.day;
  CB.combatOf(t).me.hp = 1;
  play(t, 90, () => null, (x) => !x.jie);
  let n = 0;
  while (t.pending && n++ < 8) {
    assert.notEqual(t.pending.id, 'lj_knife');
    continueEvent(t);
  }
  assert.ok(!t.flags.lj_knife);
});

// ── saves ──

test('a save of 3.1: one under way begins again where it stands; one not begun is given its seven days', () => {
  const on = atGate(OUT);
  on.jie = { kind: 'leijie', day: on.day, on: true };
  const a = migrate(JSON.parse(serialize(on)));
  E.ensureWorld(a);
  play(a, 1);
  assert.ok(CB.combatOf(a).jie && cloudOf(a));
  const off = atGate(OUT);
  off.jie = { kind: 'leijie', day: off.day };
  const b = migrate(JSON.parse(serialize(off)));
  E.ensureWorld(b);
  play(b, 1);
  assert.ok(!CB.combatOf(b).jie);
  assert.equal(b.jie.until, b.day + WAIT);
});

test('closed while it waits, or in the middle: it waits, or begins again, where you chose', () => {
  const s = clouded(OUT);
  const a = migrate(JSON.parse(serialize(s)));
  E.ensureWorld(a);
  play(a, 1);
  assert.ok(cloudWaits(a) && !CB.combatOf(a).jie);
  callDown(a);
  play(a, 3);
  assert.ok(CB.combatOf(a).jie);
  const b = migrate(JSON.parse(serialize(a)));
  E.ensureWorld(b);
  play(b, 1);
  assert.ok(CB.combatOf(b).jie, 'from the first bolt again');
  assert.equal(b.jie.place, 'plain');
});

test('the cards of it are there, and only its own to call', () => {
  for (const id of ['lj_here', 'lj_due', 'lj_town']) assert.ok(EVENTS[id], id);
  for (const id of ['lj_here', 'lj_due', 'lj_town']) assert.equal(EVENTS[id].trigger, 'scheduled');
});
