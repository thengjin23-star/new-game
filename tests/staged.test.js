// (3.1) The play before the gate, as it stands in the street while it waits for you (world/copies.js onStage): the steward on the
// steps, the chair with its curtain down, the boy at the foot of them — on the same spots every time; and, three years
// on, the two of them before the other gate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { breakupDays, castOf, onStage, pactDays, playOf, copyBook } from '../src/world/copies.js';
import { EXTRAS, extraNow } from '../src/world/people.js';
import { POI_BY_ID, STRUCTURES } from '../src/world/places.js';
import { overGate, readGates } from '../src/art/plaques.js';
import { collides, isReachable } from '../src/world/terrain.js';
import { MAPS, useMap } from '../src/world/atlas.js';
import { SCENE_LOOKS, lookOf } from '../src/art/scenery.js';
import { LOOKS } from '../src/art/figures.js';
import * as E from '../src/world/explore.js';
import { late, nightOver } from './heirkit.js';
import { fresh } from './helpers.js';
import { dayAt } from '../src/core/calendar.js';

const T = 'qingshi_town';
const GATE = POI_BY_ID.lin_gate;
const PACT = POI_BY_ID.shen_gate;

/** In 青石鎮 that day, at ten, some way down the street from a gate (too far for its story to begin). */
function there(s, day, gate = GATE) {
  useMap('donghuang');
  s.day = day;
  s.tod = 10;
  s.pending = null;
  s.queue = [];
  s.sched = [];
  s.player.loc = T;
  Object.assign(s.world, { map: 'donghuang', x: gate.x + 40, y: gate.y + 190, region: T, tx: null });
  E.ensureWorld(s);
  E.step(s, 0.05, null);
  return s;
}
/** The k-th time, a hundred years and more on. */
const again = (k, day = breakupDays(k)[0] + 9) => there(nightOver(late(100 * k, { realm: 4 })), day);
/** The first year's own. */
function first(day = breakupDays(0)[0] + 9) {
  const s = fresh(5);
  Object.assign(s.flags, { opening_done: true });
  return there(s, day);
}
const staged = (s) => E.folkInWorld(s).filter((f) => f.extra && /^cp_/.test(f.id));
const named = (s, name) => staged(s).find((f) => f.name === name);
const chair = (s) => E.poiVisible(s, POI_BY_ID.copy_jiao);

test('which time it is: the first year\'s, the second, the third; over as soon as you have seen it', () => {
  const s = first();
  assert.equal(onStage(s, 'lin_gate'), 0);
  assert.equal(onStage(s, 'shen_gate'), null);
  s.flags.lin_breakup_seen = true;
  assert.equal(onStage(s, 'lin_gate'), null);
  s.day = pactDays(0)[0] + 2;
  assert.equal(onStage(s, 'shen_gate'), 0);
  s.flags.pact_seen = true;
  assert.equal(onStage(s, 'shen_gate'), null);
  for (const k of [1, 2, 3]) {
    const u = again(k);
    assert.equal(onStage(u, 'lin_gate'), k);
    u.day = breakupDays(k)[1] + 1;
    assert.equal(onStage(u, 'lin_gate'), null, 'the month is over');
    u.day = breakupDays(k)[0] - 1;
    assert.equal(onStage(u, 'lin_gate'), null, 'not yet');
    u.day = breakupDays(k)[0] + 1;
    playOf(u, k).seen = true;
    assert.equal(onStage(u, 'lin_gate'), null);
    u.day = pactDays(k)[0] + 1;
    assert.equal(onStage(u, 'shen_gate'), k);
    playOf(u, k).pactSeen = true;
    assert.equal(onStage(u, 'shen_gate'), null);
  }
});

test('the steward, two with a chair to carry, and the boy; whose they are changes; nobody before the month, nobody once it is seen', () => {
  for (const k of [1, 2, 3]) {
    const s = again(k);
    const { boy, hers } = castOf(k);
    assert.ok(named(s, `${hers}家管事`), `${k}: ${staged(s).map((f) => f.name)}`);
    assert.ok(named(s, boy));
    assert.equal(staged(s).filter((f) => f.name === '轎夫').length, 2);
    assert.ok(chair(s));
    assert.equal(E.poiName(s, POI_BY_ID.copy_jiao), `${hers}家的轎子`);
    assert.ok(GATE.crowd(s));
    playOf(s, k).seen = true;
    E.step(s, 0.05, null);
    assert.deepEqual(staged(s).map((f) => f.name), []);
    assert.ok(!chair(s));
    const before = again(k, breakupDays(k)[0] - 3);
    assert.deepEqual(staged(before).map((f) => f.name), []);
    assert.ok(!chair(before));
  }
});

test('the first time it was the very same: the same spots, and himself at the foot of the steps', () => {
  const s = first();
  const u = again(1);
  const at = (f) => [Math.round(f.x), Math.round(f.y)].join();
  assert.equal(at(named(s, '沈家管事')), at(named(u, '顧家管事')));
  assert.ok(chair(s));
  assert.equal(E.poiName(s, POI_BY_ID.copy_jiao), '沈家的轎子');
  // (there are not two of him)
  assert.equal(named(s, '林塵'), undefined);
  const he = E.peopleInWorld(s).find((n) => n.id === 'lin_chen');
  assert.equal(at(he), at(named(u, '陸燃')));
  // and when it is over, he is where he always was
  s.flags.lin_breakup_seen = true;
  s.day = breakupDays(0)[1] + 5;
  E.step(s, 0.05, null);
  assert.ok(E.peopleInWorld(s).some((n) => n.id === 'lin_chen'));
});

test('all of them on open ground, in front of the gate, out of each other\'s way; the lookers-on behind', () => {
  const s = again(1);
  const all = [...staged(s), { ...POI_BY_ID.copy_jiao, name: '轎子' }];
  for (const f of all) {
    assert.ok(isReachable(f.x, f.y) && (f.sprite || !collides(s, f.x, f.y, 9)), `${f.name} ${f.x},${f.y}`);
    assert.ok(Math.hypot(f.x - GATE.x, f.y - GATE.y) < 130, f.name);
  }
  const people = staged(s);
  for (const a of people) for (const b of people) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 20, `${a.name} ${b.name}`);
  const nearest = GATE.y + GATE.crowdAt[1] + 6;
  assert.ok(people.every((f) => f.y < nearest), 'nobody stands in the crowd');
});

test('what the steward calls out is what was written, with the names changed', () => {
  const say = (s, name) => named(s, name).calls;
  const one = say(first(), '沈家管事');
  const two = say(again(1), '顧家管事');
  assert.ok(one.some((t) => t.includes('作罷')));
  assert.deepEqual(two, one.map((t) => t.replaceAll('林家', '陸家').replaceAll('沈家', '顧家')));
  assert.ok(say(again(4), '沈家管事').join('').includes('□'), 'from the fourth on, the letters go');
});

test('the three years: the two of them face to face; if he walked off, she alone; if you walked up to them, over two bowls of bean curd', () => {
  const who = (u) => { E.step(u, 0.05, null); u.pending = null; return staged(u).map((f) => f.name).sort(); };
  // (who is there is looked at again when the day turns)
  let s = null;
  const on2 = (more, ring = 'passed') => {
    s = there(nightOver(late(103, { realm: 4 })), pactDays(1)[0] + 4, PACT);
    Object.assign(copyBook(s), { ring });
    Object.assign(playOf(s, 1), { seen: true, way: 'wash', how: 'watch', ...more });
    s.day += 1;
    who(s);
    return s;
  };
  const on = (more, ring) => who(on2(more, ring));
  assert.deepEqual(on({}), ['陸燃', '顧晚'].sort());
  assert.deepEqual(on({}, 'kept'), ['陸燃', '顧晚'].sort(), 'he comes, with a sword of his own making');
  assert.deepEqual(on({ way: 'self', gone: true, how: 'saw' }), ['顧晚']);
  assert.deepEqual(on({ pactSeen: true }), [], 'and once you have seen it, they go');
  // where they are, and which way they look
  const near = (f, id, d) => Math.hypot(f.x - POI_BY_ID[id].x, f.y - POI_BY_ID[id].y) < d;
  const two = (more, ring) => { const [a, b] = staged(on2(more, ring)); assert.equal(a.face, -b.face, 'face to face'); return [a, b]; };
  for (const f of two({})) assert.ok(near(f, 'shen_gate', 80));
  for (const f of two({ how: 'up', up: 'him' })) assert.ok(near(f, 'tofu_stall', 40) && f.act === 'sit', f.name);
  const smith = staged(on2({}, 'kept')).find((f) => f.name === '陸燃');
  assert.ok(lookOf(smith.look).apron, 'three years at the forge');
  // the first time, they were people with days of their own
  assert.deepEqual(who(there(first(), pactDays(0)[0] + 4, PACT)), []);
  for (const how of ['watch', 'up']) for (const f of staged(on2({ how }))) assert.ok(isReachable(f.x, f.y) && !collides(s, f.x, f.y, 9), `${f.name} ${f.x},${f.y}`);
  assert.ok(staged(on2({})).every((f) => f.y < PACT.y + PACT.crowdAt[1] + 6), 'nobody stands in the crowd');
});

test('each of them can be drawn, and has something to say at any time', () => {
  const looks = new Set();
  for (const k of [0, 1, 2]) {
    const s = k ? again(k) : first();
    for (const f of staged(s)) looks.add(f.look);
    there(s, pactDays(k)[0] + 4, PACT);
    for (const f of staged(s)) looks.add(f.look);
  }
  for (const look of looks) assert.ok(SCENE_LOOKS[look] || LOOKS[look], `${look}: unknown`);
  assert.notDeepEqual(lookOf('lu_ran').robe, lookOf('lin_again').robe);
  const s = nightOver(late(200, { realm: 4 }));
  for (const x of EXTRAS.filter((e) => /^cp_/.test(e.id))) {
    const now = extraNow(s, x);
    assert.ok(now.name && now.calls.length && now.chat.length, x.id);
    assert.ok(!/undefined|NaN|null/.test(JSON.stringify([now.name, now.calls, now.chat])), x.id);
  }
  assert.equal(dayAt(0, 2), breakupDays(0)[0]);
});

test('the boards over the two big gates say whose they are by now; every other big house has a name of its own', () => {
  const two = () => ['lin', 'shen'].map((gate) => overGate(STRUCTURES.find((st) => st.gate === gate)));
  useMap('donghuang');
  const s = late(0);
  readGates(s);
  assert.deepEqual(two(), ['林府', '沈府']);
  assert.equal(readGates(s), false, 'nothing to paint again');
  s.day = dayAt(3100 - 3012);
  assert.equal(readGates(s), true);
  assert.deepEqual(two(), ['陸府', '顧府']);
  s.day = dayAt(3200 - 3012);
  assert.equal(readGates(s), true);
  assert.deepEqual(two(), ['林府', '沈府']);
  for (const map of Object.keys(MAPS)) {
    useMap(map);
    for (const st of STRUCTURES) if (st.sprite === 'mansion') assert.ok(overGate(st), `${map} ${st.x},${st.y}: nobody's`);
    if (map !== 'donghuang') assert.ok(!STRUCTURES.some((st) => /^[林沈陸顧]府$/.test(overGate(st))), `${map}: 青石鎮's names`);
  }
  useMap('donghuang');
});
