// (3.1) The end of 「重抄」 (docs/3.1重抄做法.md 七): on a street, somebody you do not know says a most ordinary thing to you; you
// go on a few steps, and they say it again, to the letter — and wonder. Then the whole street stands still for a moment.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS } from '../src/content/index.js';
import { EGG, HUSH } from '../src/content/copied.js';
import { STREETS, twiceDue } from '../src/world/twice.js';
import { breakupDays, copyBook, playOf } from '../src/world/copies.js';
import { choose, continueEvent, resolve, startEvent } from '../src/core/events.js';
import { migrate, serialize } from '../src/core/save.js';
import { NODES, mapOf } from '../src/world/map.js';
import { mapId, useMap } from '../src/world/atlas.js';
import { POIS } from '../src/world/places.js';
import { regionAt } from '../src/world/terrain.js';
import { soundScene } from '../src/audio/director.js';
import { speakerOf } from '../src/world/speakers.js';
import { sitterOf } from '../src/art/portrait/sitters.js';
import { folkChat, speak } from '../src/world/people.js';
import { ownTime } from '../src/art/scenery.js';
import * as E from '../src/world/explore.js';
import { late, nightOver } from './heirkit.js';
import { finish } from './helpers.js';

const BAD = /undefined|NaN|\[object|=>|\$\{|null/;
const LAST = breakupDays(1)[1];
const DT = 0.05;

/** A life so many days after the month of the second breaking off, standing in the street of a town, at ten in the morning. */
function life(town = 'qingshi_town', { after = 200, way = 'watch', bound = true, awake = false } = {}) {
  const s = nightOver(late(100, { realm: 4 }));
  s.day = LAST + after;
  s.tod = 10;
  s.arcIdx = 99;
  s.sys.bound = bound;
  s.sys.lv = bound ? 4 : 0;
  if (awake) s.flags.sys_awakened = true;
  if (way) Object.assign(playOf(s, 1), { way: 'wash', seen: way !== 'heard', how: way });
  Object.assign(copyBook(s), { ring: 'passed', done: { ring: 1, hint: 1, given: 1, breakup: 1, test: 1 } });
  s.sched = [];
  s.rumors = [];
  s.log = [];
  stand(s, town);
  return s;
}
/** In the middle of a town, as one who has just come. */
function stand(s, town) {
  s.world.map = mapOf(town);
  useMap(s.world.map);
  s.player.loc = s.world.region = town;
  E.placeAt(s, ...NODES[town].at);
  s.player.loc = s.world.region = town;
  s.nodes[town] = { ...(s.nodes[town] || {}), known: true, visited: true };
}
/** One step in the street; whatever else comes up there is let go by. True: it has come to the card. */
function pace(s, dir) {
  if (s.pending && s.pending.id !== 'cp_twice') finish(s);
  if (s.pending) return true;
  E.step(s, DT, dir);
  return s.pending?.id === 'cp_twice';
}
/** So many seconds in the street, standing still. Ends with the card. */
function wait(s, seconds) {
  for (let t = 0; t < seconds && !pace(s, null); t += DT);
}
/** From one place to the next in the town, as one does (and the day is not let run out over it). */
function stroll(s, t) {
  if (s.tod >= 18.4 || s.tod < 6.6) s.tod = 7;
  const n = Math.round(t / DT);
  if (n % 120) return null;
  const spots = POIS.filter((p) => !p.hidden && regionAt(s, p.x, p.y) === s.player.loc);
  const p = spots[(n / 120 * 5 + 3) % spots.length];
  if (!s.pending) E.walkTo(s, p.x, p.y + 30);
  return null;
}
/** Everything said over anybody's head while you walk about there: [[who, what, when it began]]. */
function listen(s, seconds, dir = stroll) {
  const said = [];
  const last = new Map();
  for (let t = 0; t < seconds; t += DT) {
    if (pace(s, typeof dir === 'function' ? dir(s, t) : dir)) break;
    for (const f of E.folkInWorld(s)) {
      const now = E.sayingOf(s, f) ? `${f.say}@${f.sayUntil.toFixed(2)}` : null;
      if (now && last.get(f.id) !== now) said.push([f, f.say, t]);
      last.set(f.id, now);
    }
  }
  return said;
}
const eggs = (said) => said.filter(([, text]) => text === EGG);
/** Walk about until somebody says it to you; who. */
function told(s) {
  for (let t = 0; t < 60; t += DT) {
    pace(s, stroll(s, t));
    const f = E.folkInWorld(s).find((x) => x.say === EGG && E.sayingOf(s, x));
    if (f) return f;
  }
  return assert.fail('nobody said it');
}

test('when: half a year and more after it, seen or heard of; in a street of four towns; by day; once', () => {
  try {
    assert.deepEqual(STREETS, ['qingshi_town', 'luoxia_market', 'linjiang', 'wangchao']);
    for (const town of STREETS) assert.ok(twiceDue(life(town)), NODES[town].name);
    assert.ok(twiceDue(life('qingshi_town', { way: 'heard' })), 'heard of is enough');
    assert.ok(!twiceDue(life('qingshi_town', { after: 170 })), 'too soon');
    assert.ok(!twiceDue(life('qingshi_town', { way: null })), 'a save that came in late has not heard of it');
    assert.ok(!twiceDue(life('qingyun_sect')), 'no street');
    assert.ok(!twiceDue(life('farmland')), 'no street');
    const night = life();
    night.tod = 20;
    assert.ok(!twiceDue(night), 'nobody about');
    const said = life();
    copyBook(said).said = { day: said.day, at: 'qingshi_town' };
    assert.ok(!twiceDue(said), 'once');
    const apron = life();
    apron.vars.fan = { at: 'tofu', sum: {}, wu: [], seen: [] };
    assert.ok(!twiceDue(apron), 'one of them yourself');
  } finally {
    useMap('donghuang');
  }
});

test('in every one of the four: somebody says it as you pass; a few steps on, the same one says it again, to the letter; then the card', () => {
  for (const town of STREETS) {
    try {
      const s = life(town);
      const said = eggs(listen(s, 90));
      assert.equal(s.pending?.id, 'cp_twice', `${town}: ${JSON.stringify(said.map(([f, , t]) => [f.id, t]))}`);
      assert.equal(said.length, 2, `${town}: twice`);
      assert.equal(said[0][0].id, said[1][0].id, 'the same one');
      assert.ok(!said[0][0].extra && said[0][0].name === '路人', 'nobody you know');
      assert.ok(said[1][2] - said[0][2] > 2, 'not in one breath');
      // (and it stands where messages do, for who did not look up)
      assert.equal(E.takeFeed(s).filter((x) => x.text.includes(EGG)).length, 2);
      assert.equal(mapId(), mapOf(town));
    } finally {
      useMap('donghuang');
    }
  }
});

test('standing still does as well; and nobody else talks across it', () => {
  const s = life();
  told(s);
  const said = listen(s, 20, null);
  assert.equal(s.pending?.id, 'cp_twice');
  const i = said.findIndex(([, text]) => text === EGG);
  const j = said.findLastIndex(([, text]) => text === EGG);
  assert.deepEqual(said.slice(i, j + 1).map(([, text]) => text), [EGG, EGG], 'nothing in between');
});

test('it is not begun while somebody else is still speaking', () => {
  const s = life();
  const who = told(s);
  // (the same street, the same place to stand: but this time another has just said something)
  const u = life();
  E.step(u, DT, null);
  const other = E.folkInWorld(u).find((f) => f.region === u.player.loc && f.id !== who.id);
  Object.assign(u.world, { x: who.x + 20, y: who.y });
  const L = E.liveOf(u);
  L.twice = null;
  speak(L, other, '回來吃飯——');
  L.lastSpeaker = other;
  const until = other.sayUntil;
  while (!L.twice && L.t < until + 2) {
    E.step(u, DT, null);
    if (L.t < until) assert.equal(L.twice, null);
  }
  assert.ok(L.twice, 'then it is');
});

test('nor does anything else come up before it is said to the end', () => {
  for (const seed of [1, 2, 3]) {
    const s = life();
    s.rng = seed * 7919;
    told(s);
    for (let t = 0; t < 12 && !s.pending; t += DT) E.step(s, DT, stroll(s, t));
    assert.equal(s.pending?.id, 'cp_twice');
  }
});

test('said the first time, they stay where they are and look at you; speak to them, and it is the same sentence', () => {
  const s = life();
  const who = told(s);
  const at = [who.x, who.y];
  for (let t = 0; t < 1.5; t += DT) E.step(s, DT, null);
  assert.deepEqual([who.x, who.y], at, 'does not walk off');
  assert.equal(who.face, s.world.x < who.x ? -1 : 1);
  assert.equal(folkChat(s, who), `「${EGG}」`);
  assert.equal(folkChat(s, who), `「${EGG}」`);
});

test('gone off in the middle of it: it is not lost, and begins again with somebody else', () => {
  const s = life();
  told(s);
  stand(s, 'luoxia_market');
  wait(s, 1);
  assert.notEqual(s.pending?.id, 'cp_twice', 'not out of nowhere');
  listen(s, 90);
  assert.equal(s.pending?.id, 'cp_twice');
});

/** With the card up. */
function up(town = 'qingshi_town', opts = {}, kind = 'villager') {
  const s = life(town, opts);
  startEvent(s, 'cp_twice', { data: { who: `${town}:1`, look: kind } });
  return s;
}

test('the card: whatever you say, the street falls silent; who you hear of it from; it is written down; nothing is said that is not known yet', () => {
  const seen = new Set();
  for (const town of STREETS) {
    for (const opts of [{ bound: false }, {}, { awake: true }]) {
      for (const k of [0, 1, 2]) {
        try {
          const s = up(town, opts);
          assert.match(s.pending.text, new RegExp(EGG));
          assert.match(s.pending.text, /是不是說過這句話/);
          assert.equal(s.pending.choices.length, 3);
          choose(s, s.pending.choices[k].i);
          const r = s.pending.result.text;
          assert.match(r, /每一個人都停了下來/);
          assert.ok(r.includes(HUSH[town]), 'of this street');
          const all = `${s.pending.title}${s.pending.text}${r}`;
          assert.doesNotMatch(all, BAD);
          assert.doesNotMatch(all, /劍仙|師徒|徒弟|紙的背面|飛升|天門|化神|一百年/);
          assert.equal(/玄微/.test(r), !!opts.awake);
          assert.equal(/叮/.test(r), opts.bound !== false && !opts.awake);
          seen.add(r);
          assert.deepEqual([s.vars.copy.said.at, s.vars.copy.said.day], [town, s.day]);
          assert.ok(s.log.some((x) => x.text.includes(NODES[town].name) && x.text.includes('兩遍')));
          continueEvent(s);
          assert.equal(s.pending, null);
          assert.ok(!twiceDue(s), 'once');
        } finally {
          useMap('donghuang');
        }
      }
    }
  }
  assert.equal(seen.size, 4 * 3 * 3);
});

test('after it: for some seconds nobody in the street moves or speaks, and there is no sound; then they go on', () => {
  const s = up();
  wait(s, 1);
  choose(s, 0);
  continueEvent(s);
  const town = () => E.folkInWorld(s).filter((f) => f.region === 'qingshi_town');
  const where = () => JSON.stringify([...town().map((f) => [f.x, f.y]), ...E.peopleInWorld(s).map((n) => [n.x, n.y])]);
  E.step(s, DT, null);
  const then = where();
  const still = soundScene(s, {});
  assert.equal(still.cue, null, 'no music');
  assert.ok(!still.beds.crowd && !Object.keys(still.ev).length, 'not a voice, not a bird');
  wait(s, 5);
  assert.equal(where(), then, 'nobody has moved');
  assert.ok(town().every((f) => !f.moving && !E.sayingOf(s, f)));
  // you can, though
  const x = s.world.x;
  for (let t = 0; t < 1; t += DT) E.step(s, DT, { x: 1, y: 0 });
  assert.ok(s.world.x > x + 50);
  wait(s, 12);
  assert.notEqual(where(), then, 'they go on');
  assert.notEqual(soundScene(s, {}).cue, null);
  assert.ok(E.takeFeed(s).some((f) => /繼續走/.test(f.text)));
});

test('saved with the card up and opened again: the same card; saved between the two sayings: it begins again', () => {
  const s = up();
  const t = migrate(JSON.parse(serialize(s)));
  assert.equal(t.pending.id, 'cp_twice');
  choose(t, 1);
  continueEvent(t);
  assert.ok(t.vars.copy.said);
  const u = life();
  told(u);
  const v = migrate(JSON.parse(serialize(u)));
  listen(v, 90);
  assert.equal(v.pending?.id, 'cp_twice');
});

test('beside the card stands whoever it was: a man, a woman, an old man, a child', () => {
  for (const look of ['villager', 'woman', 'elder', 'child']) {
    const s = up('qingshi_town', {}, look);
    const sp = speakerOf(s, s.pending, {});
    assert.equal(sp?.look, look);
    assert.ok(sitterOf(s, sp), look);
  }
});

test('and afterwards it is talked of: in the streets, in the taverns', () => {
  const s = life();
  const lines = () => {
    const out = new Set();
    for (const f of E.folkInWorld(s).filter((x) => x.region === 'qingshi_town' && !x.extra)) for (let i = 0; i < 80; i++) out.add(folkChat(s, f));
    return [...out].join('\n');
  };
  assert.doesNotMatch(lines(), /說過/);
  copyBook(s).said = { day: s.day - 1, at: 'qingshi_town' };
  s.day += 3;
  const t = migrate(JSON.parse(serialize(s)));
  Object.assign(s, t);
  assert.match(lines(), /說過/);
  // (told everywhere: whatever street you come to)
  assert.ok(EVENTS.cp_twice);
  assert.ok(resolve(EVENTS.cp_twice.title, s, {}));
  finish(s);
});

test('their own clock: it stops with the street, and goes on from where it stopped', () => {
  const at = ownTime();
  assert.equal(at(1, false), 1);
  assert.equal(at(2, true), 2);
  assert.equal(at(5, true), 2);
  assert.equal(at(9, false), 2);
  assert.equal(at(10.5, false), 3.5);
  assert.equal(at(11, true), 4);
  assert.equal(at(13, true), 4);
  assert.equal(at(14, false), 4);
});
