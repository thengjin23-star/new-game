// (3.0) Every old save there is (tests/fixtures: made by the builds players have played, 1.3 to 2.3.1), opened in 3.0:
// nothing of its own world is changed by the opening — nobody aged, moved, gone or come; nothing of 天傾 given to it —
// and from wherever it stopped it can go to 天傾 and come home again: over by its own ways to 北原, west round the foot
// of 不周山, the three at 候門坡, the sky touched, the gate knocked at, and back to the very map it was on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/world/explore.js';
import { parseSave, serialize } from '../src/core/save.js';
import { useMap, CROSSINGS, wayFrom } from '../src/world/atlas.js';
import { mapOf } from '../src/world/map.js';
import { checkFeats } from '../src/world/feats.js';
import { nextGoal } from '../src/world/guide.js';
import { regionAt } from '../src/world/terrain.js';
import { starsOf } from '../src/world/stars.js';
import { XU_UP } from '../src/world/xu.js';
import { tqOf, skyTouched, knocks, callDue } from '../src/world/tianqing.js';
import { pageEnd } from '../src/world/page.js';
import { POIS } from '../src/world/places.js';
import { continueEvent } from '../src/core/events.js';
import { resolvePending, waitUntil, finish, pickText, goToPoi, goTo } from './helpers.js';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const NEW_PEOPLE = ['yan_jiu', 'bu_qiao', 'yun_niang'];

/** The fewest crossings from one map to another (none swum; none down into 歸墟 or up out of it). */
function route(from, to) {
  const ways = Object.keys(CROSSINGS).filter((id) => !CROSSINGS[id].swim && !id.startsWith('xu_'));
  const prev = { [from]: null };
  const queue = [from];
  while (queue.length) {
    const m = queue.shift();
    if (m === to) break;
    for (const id of ways) {
      const t = CROSSINGS[id].to;
      if (mapOf(wayFrom(id)) !== m || t in prev) continue;
      prev[t] = [m, id];
      queue.push(t);
    }
  }
  const path = [];
  for (let m = to; prev[m]; m = prev[m][0]) path.unshift(prev[m][1]);
  return path;
}

/** Over to a map, whatever comes up on the way seen to. */
function travel(s, to) {
  for (let k = 0; k < 12 && s.world.map !== to; k++) {
    resolvePending(s);
    s.player.hp = 99999;
    const way = route(s.world.map, to)[0];
    assert.ok(way, `a way from ${s.world.map} to ${to}`);
    E.crossTo(s, way);
    E.step(s, 0.05, null);
    resolvePending(s);
  }
  assert.equal(s.world.map, to, `come to ${to}`);
}

/** Up to a place, and see to it, till its own card comes up. */
function card(s, poi, id) {
  goToPoi(s, poi);
  for (let k = 0; k < 6 && s.pending?.id !== id; k++) {
    finish(s);
    E.interact(s, { kind: 'poi', id: poi });
  }
  assert.equal(s.pending?.id, id, `${poi}: ${s.pending?.id}`);
}

/** The people a save already knew: alive or not, where they live, how high they have come. */
const people = (npcs, known) => Object.fromEntries(Object.entries(npcs).filter(([id]) => id in known).map(([id, n]) => [id, [n.alive, n.loc ?? null, n.realm, n.stage, n.favor, !!n.met, n.diedDay ?? null]]));

const SAVES = [
  { file: 'save-1.3.json', map: 'tianyan', what: '天衍城, a 金丹 two years past the night' },
  { file: 'save-2.0.json', map: 'wuhai', what: 'an 元嬰 at 鮫人礁, the page not yet begun' },
  { file: 'save-2.1-sea.json', map: 'wuhai', what: 'a 金丹 at 龍王廟' },
  { file: 'save-2.1.json', map: 'wuhai', what: '江口, six of the named dead' },
  { file: 'save-2.2-guixu.json', map: 'guixu', what: 'at 歸墟\'s rim, 七級' },
  { file: 'save-2.2.json', map: 'donghuang', what: '白鶴渡, 墨 9' },
  { file: 'save-2.3.1.json', map: 'guixu', what: 'down at 墟底, the third chapter over, a line of its own on the page' },
  { file: 'save-2.3.1-by.json', map: 'beiyuan', what: '斷雲崖, a 築基, where the new road begins' },
];

for (const { file, map, what } of SAVES) {
  test(`${file} (${what}): opened, its world is as it was; to 天傾 and home again`, () => {
    let s = parseSave(fixture(file));
    try {
      const raw = JSON.parse(fixture(file));
      assert.ok(s, 'it loads');
      E.ensureWorld(s);
      // as it was: the day, the place, the people (none gone, none moved), the bag, the page
      assert.equal(s.world.map, map);
      assert.equal(s.day, raw.day);
      assert.deepEqual([Math.round(s.world.x), Math.round(s.world.y)], [Math.round(raw.world.x), Math.round(raw.world.y)], 'where it stood');
      assert.deepEqual(people(s.npcs, raw.npcs), people(raw.npcs, raw.npcs), 'nobody aged, moved or gone');
      assert.deepEqual(s.player.items, raw.player.items);
      // nothing of 3.0 given to it; the three of 候門坡 are in the world, not met
      assert.equal(tqOf(s), null);
      assert.ok(!Object.keys(s.flags).some((f) => /^(tq_|hm_|ls_|tj_)/.test(f)), 'none of its flags');
      for (const id of NEW_PEOPLE) assert.ok(s.npcs[id]?.alive && !s.npcs[id].met, id);
      for (const id of ['xilu', 'houmen', 'luoxing', 'tianjiao']) assert.ok(!s.nodes[id]?.known, `${id} not known`);
      assert.deepEqual(checkFeats(s), [], '(成就, the first time asked: caught up quietly)');
      assert.ok(nextGoal(s)?.text, 'something to do next');
      // up out of 歸墟, if it stopped down there: by the way it says itself
      if (regionAt(s, s.world.x, s.world.y) === 'gx_xudi') {
        resolvePending(s);
        assert.ok(E.crossTo(s, XU_UP.crane_ferry));
        E.step(s, 0.05, null);
        resolvePending(s);
        assert.notEqual(regionAt(s, s.world.x, s.world.y), 'gx_xudi', 'up');
      }
      const dead = Object.values(s.npcs).filter((n) => n.named && !n.alive).length;
      // over to 北原, and west (one far too weak for it is told so, and goes)
      travel(s, 'beiyuan');
      goTo(s, 'duanyun_cliffs');
      resolvePending(s);
      travel(s, 'tianqing');
      assert.ok(tqOf(s).day != null, 'the day it came');
      // 候門坡: who are you; how many years have you left
      goTo(s, 'houmen');
      assert.equal(s.pending?.id, 'hm_first', `the three: ${s.pending?.id}`);
      finish(s);
      assert.ok(s.flags.hm_met);
      // 落星原: a star for each of those it knew who are gone, none for the living
      goTo(s, 'luoxing');
      finish(s);
      const stars = starsOf(s);
      assert.ok(stars.length <= 12);
      for (const st of stars) assert.ok(st.id === undefined || !s.npcs[st.id]?.alive || !NEW_PEOPLE.includes(st.id));
      assert.equal(POIS.filter((p) => p.id.startsWith('ls_star_') && E.poiVisible(s, p)).length, stars.length, 'each of them there to be found');
      // 天腳: the sky, by what became of its page
      card(s, 'tj_sky', 'tj_sky_touch');
      pickText(s, s.pending.choices[0].text);
      const told = [];
      for (let k = 0; k < 20 && s.pending; k++) {
        told.push(s.pending.text);
        if (s.pending.result || s.pending.notice) continueEvent(s);
        else pickText(s, s.pending.choices.find((c) => !c.disabled).text);
      }
      assert.ok(skyTouched(s) != null, 'touched');
      assert.match(told.join('\n'), /紙/);
      if (pageEnd(s)?.who === 'self') assert.match(told.join('\n'), /一介散修/, 'its own line there');
      // saved out here, opened again out here
      s = parseSave(serialize(s));
      E.ensureWorld(s);
      assert.equal(s.world.map, 'tianqing');
      assert.ok(skyTouched(s) != null && s.flags.hm_met);
      // the gate, on the way home: (the page first, if it was never taken) then a knock, and a word
      travel(s, 'beiyuan');
      if (!s.sys.frags.includes('frag_snow')) {
        card(s, 'bz_gate', 'bz_gate');
        finish(s);
      }
      card(s, 'bz_gate', 'bz_knock');
      pickText(s, '敲');
      finish(s);
      assert.equal(knocks(s), 1, 'knocked');
      // and home, to the map it was on; a season there, saved and loaded
      if (map !== 'beiyuan') travel(s, map);
      waitUntil(s, s.day + 90);
      resolvePending(s);
      s = parseSave(serialize(s));
      E.ensureWorld(s);
      for (let k = 0; k < 60 && !s.pending; k++) E.step(s, 1 / 30, { x: 1, y: 0 });
      resolvePending(s);
      assert.equal(s.world.map, map);
      assert.ok(!s.dead);
      assert.ok(nextGoal(s)?.text);
      // (nobody leaves in 3.0 for having been away: only those whose day the story has long had set)
      const now = Object.values(s.npcs).filter((n) => n.named && !n.alive).length;
      assert.ok(now - dead <= 2, `${now - dead} of the named gone meanwhile`);
    } finally {
      useMap('donghuang');
    }
  });
}

test('the save from after the third chapter\'s end: within the week the gate is asked for, once; the goal leads up to it', () => {
  const s = parseSave(fixture('save-2.3.1.json'));
  try {
    E.ensureWorld(s);
    assert.ok(callDue(s), 'owed the call');
    // (whatever is up: told, and seen to; what is the call, kept)
    let calls = [];
    const see = () => {
      // (a walk about: what is due is told as you go)
      for (let k = 0; k < 90; k++) {
        if (s.pending?.id === 'tq_call') calls.push(s.pending.text);
        if (s.pending || s.rtFight) resolvePending(s);
        else E.step(s, 1 / 30, { x: k % 60 < 30 ? 1 : -1, y: 0.2 });
      }
    };
    see();
    s.world.cross = XU_UP.crane_ferry;
    E.step(s, 0.05, null);
    assert.equal(s.world.map, 'donghuang', 'up, at his pier');
    see();
    const from = s.day;
    for (let d = 0; d < 12 && !calls.length; d++) {
      E.rest(s, 'dawn');
      see();
    }
    assert.equal(calls.length, 1, 'the call');
    assert.match(calls[0], /敲/);
    assert.ok(s.day - from <= 10);
    assert.ok(s.flags.tq_called && !callDue(s));
    // (what lasts only a few days comes first — a 秘境 open, a 獸潮 — and then: up to the gate)
    let goal = null;
    for (let d = 0; d < 40 && goal !== 'tq:knock'; d++) {
      goal = nextGoal(s)?.key;
      if (goal !== 'tq:knock') waitUntil(s, s.day + 1);
    }
    assert.equal(goal, 'tq:knock');
    // not again, in a year
    calls = [];
    for (let d = 0; d < 12; d++) {
      waitUntil(s, s.day + 29);
      E.rest(s, 'dawn');
      see();
    }
    assert.equal(calls.length, 0);
  } finally {
    useMap('donghuang');
  }
});

test('the 築基 stopped at the west end of 斷雲崖: on open ground, not in the rock; a few steps west and there is the road, with a word of warning — and it goes', () => {
  const s = parseSave(fixture('save-2.3.1-by.json'));
  try {
    E.ensureWorld(s);
    resolvePending(s);
    assert.equal(s.player.loc, 'duanyun_cliffs');
    // it can move from where it stopped (on 斷雲崖's own ledge), and walks over to the gap in the rock
    const [x0, y0] = [s.world.x, s.world.y];
    s.tod = 10;
    for (let k = 0; k < 60 && !s.pending; k++) E.step(s, 1 / 30, { x: 0.8, y: -0.6 });
    resolvePending(s);
    assert.ok(Math.hypot(s.world.x - x0, s.world.y - y0) > 40, 'not stuck');
    const over = () => {
      const gap = E.targetsNear(s, 900).find((t) => t.id === 'dy_west');
      assert.ok(gap, 'the gap in the rock, near by');
      assert.ok(E.walkTo(s, gap.x, gap.y, gap), 'and a way to it');
    };
    over();
    for (let k = 0; k < 900 && s.pending?.id !== 'dy_west_way'; k++) {
      if (s.pending) {
        finish(s);
        over();
      }
      E.step(s, 1 / 30, null);
    }
    assert.equal(s.pending?.id, 'dy_west_way', `the road west: ${s.pending?.id} ${Math.round(s.world.x)},${Math.round(s.world.y)}`);
    const go = s.pending.choices.filter((c) => !c.disabled);
    assert.ok(go.length >= 2, 'to go, or not');
    pickText(s, go[0].text);
    finish(s);
    E.step(s, 0.05, null);
    finish(s);
    assert.equal(s.world.map, 'tianqing', 'over there, weak as it is');
    assert.ok(!s.dead);
  } finally {
    useMap('donghuang');
  }
});
