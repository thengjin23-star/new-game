// 無盡海・歸墟一帶 (2.2「擺渡人」, docs/2.2擺渡人做法.md 一): the second sea map — how you get there and back (上官家's
// bone ship from 望潮港's west pier to 鯨落; or flying it yourself, the long way's card: over, eating what you carry, a
// night on a reef, turning back, or down into the sea halfway), and what the map does that no other does: 歸墟's rim
// throws back whatever comes at it, 沉城 is under the sea (no flying out of it), its stair is bare only at low water,
// and 海市's stones bear you only on the night of the full moon.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import { NODES, mapOf } from '../src/world/map.js';
import { useMap, CROSSINGS, wayFrom, MAPS } from '../src/world/atlas.js';
import { regionIdAt, inDeep, isSunk, isSea, world, idxOf, colOf, rowOf } from '../src/world/terrain.js';
import { heightAt, sunkSamples, SUNK_FLOOR, LEVEL, HW } from '../src/world/height.js';
import { flyBlocked, canLand } from '../src/world/air.js';
import { DEEP, FAR, PEAKS, COLS, T } from '../src/world/geo.js';
import { skySigns } from '../src/world/weather.js';
import { tideCovers } from '../src/world/tide.js';
import { POI_BY_ID } from '../src/world/places.js';
import { pools } from '../src/core/body.js';
import { serialize, parseSave } from '../src/core/save.js';
import { BONE_FARE, FAR_NEED, farNeed } from '../src/content/events/guixu.js';
import { continueEvent } from '../src/core/events.js';
import { atSea as pageAtSea } from '../src/world/page.js';
import { fresh, resolvePending, goToPoi, pickText, finish } from './helpers.js';

/** The world takes a step (a way over, taken, is gone over on the next one). */
const tick = (s) => E.step(s, 0.05, null);

/** Up to a place and see to it, until the event wanted comes up (what the first visit says comes first). */
function atPoi(s, poi, want) {
  goToPoi(s, poi);
  resolvePending(s);
  for (let k = 0; k < 6 && s.pending?.id !== want; k++) {
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: poi });
  }
  assert.equal(s.pending?.id, want, `${want} at ${poi}`);
}

/** Of a realm and stage, done with the second chapter (上官家's ships at sea), down the river to 望潮一帶. */
function atSea(seed, realm = 4, stage = 0) {
  const s = fresh(seed);
  s.flags.opening_done = true;
  Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true });
  Object.assign(s.player, { realm, stage, hp: 9999 });
  s.world.cross = 'crane_sea';
  tick(s);
  finish(s);
  assert.equal(s.world.map, 'wuhai');
  s.sys.bound = true;
  s.sys.lv = 5;
  s.tod = 10;
  return s;
}

/** Up in the air over (x, y), 靈力 full. */
function aloft(s, x, y) {
  E.placeAt(s, x, y);
  resolvePending(s);
  s.world.fly = { by: 'sword', z: heightAt(x, y) + 60, state: 'air' };
  s.player.mp = pools(s).maxMp;
}

/** Fly on, steering, until a card comes up (or a cap). */
function flyUntilCard(s, input, max = 400) {
  for (let n = 0; n < max && !s.pending; n++) E.step(s, 0.1, input);
  return s.pending?.id || null;
}

/** Steps of the world, steering (or not), until a test holds (or a cap); whatever comes up is seen to. */
function stepUntil(s, input, ok, max = 4000) {
  for (let n = 0; n < max; n++) {
    if (ok()) return n;
    E.step(s, 0.1, input);
    resolvePending(s);
  }
  return -1;
}

const EAST = { x: 1, y: 0 };
const WEST = { x: -1, y: 0 };

test('the map: registered, its places where they belong; the ways there and back, and the map page names them (never the fall)', () => {
  assert.ok(MAPS.guixu, 'a map of its own');
  for (const id of ['jingluo', 'fudao', 'aobei', 'gx_haishi', 'gx_shizhu', 'gx_chencheng', 'gx_rim', 'gx_sea']) assert.equal(mapOf(id), 'guixu', id);
  assert.equal(mapOf(wayFrom('wp_guixu')), 'wuhai', 'the bone ship sets off from 望潮港');
  assert.equal(CROSSINGS.wp_guixu.to, 'guixu');
  assert.equal(mapOf(wayFrom('jingluo')), 'guixu');
  assert.equal(CROSSINGS.jingluo.to, 'wuhai');
  assert.equal(CROSSINGS.wh_far.by, 'fly');
  assert.equal(CROSSINGS.gx_far.by, 'fly');
  assert.equal(CROSSINGS.wh_far_sea.show(), false, 'falling into the sea is never a way on the map page');
  assert.ok(CROSSINGS.wh_far_sea.swim);
  try {
    useMap('wuhai');
    assert.equal(FAR?.side, 'east', '外海 flies on east');
    useMap('guixu');
    assert.equal(FAR?.side, 'west', '歸墟一帶 flies on west');
    assert.ok(DEEP, 'and has its 歸墟');
  } finally {
    useMap('donghuang');
  }
});

test('the long way, flown with 靈力 enough (元嬰初期): its card says what it takes, and two days on you come down on 浮島', () => {
  const s = atSea(2201, 4, 0);
  try {
    aloft(s, 5130, 2400);
    assert.equal(farNeed(s), FAR_NEED, 'on a sword, in fair weather');
    assert.equal(flyUntilCard(s, EAST), 'wh_far', 'out past the east edge: the card');
    assert.ok(/兩天兩夜/.test(s.pending.text));
    assert.ok(s.pending.text.includes(`要 ${FAR_NEED} 點靈力`), 'the system (5) says exactly what it takes');
    const day = s.day;
    pickText(s, '一路飛過去');
    finish(s);
    tick(s);
    assert.equal(s.world.map, 'guixu');
    assert.equal(regionIdAt(s.world.x, s.world.y), 'fudao', 'down on the first isle from the west');
    assert.ok(!E.swimming(s) && !s.world.fly);
    assert.ok(s.day >= day + 2, 'two days and two nights');
    assert.ok(s.flags.gx_far_over);
  } finally {
    useMap('donghuang');
  }
});

test('not enough (金丹後期) and flown anyway: down into the sea halfway — wounded, empty, in the water at 歸墟一帶\'s west; the bone-pickers bring you in', () => {
  const s = atSea(2202, 3, 2);
  try {
    aloft(s, 5130, 2400);
    assert.equal(flyUntilCard(s, EAST), 'wh_far');
    assert.ok(s.pending.text.includes('還差 100'), s.pending.text);
    const hp = s.player.hp;
    pickText(s, '一路飛過去');
    finish(s);
    tick(s);
    assert.equal(s.world.map, 'guixu');
    assert.ok(E.swimming(s), 'in the sea');
    assert.deepEqual([s.world.x, s.world.y], CROSSINGS.wh_far_sea.at);
    assert.equal(s.player.mp, 0);
    assert.ok(s.player.hp < hp, 'hurt');
    assert.ok(s.flags.gx_far_fell);
    // too weak to swim far: the bone-pickers pull you out, at 鯨落
    E.takeFeed(s);
    assert.ok(stepUntil(s, null, () => !E.swimming(s), 3000) >= 0, 'out of the water in the end');
    assert.equal(s.player.loc, 'jingluo');
    assert.ok(s.seen.jl_arrive, '鯨落 is told the first time you are there');
  } finally {
    useMap('donghuang');
  }
});

test('eating on the way what you carry: 金丹後期 makes it, the cheapest first, and no more than it takes', () => {
  const s = atSea(2203, 3, 2);
  try {
    Object.assign(s.player.items, { ningqi_grass: 3, golden_carp: 1 });
    aloft(s, 5130, 2400);
    assert.equal(flyUntilCard(s, EAST), 'wh_far');
    assert.ok(/吃著飛，夠/.test(s.pending.text), s.pending.text);
    pickText(s, '邊飛邊吃');
    finish(s);
    tick(s);
    assert.equal(s.world.map, 'guixu');
    assert.ok(!E.swimming(s));
    assert.equal(s.player.items.ningqi_grass, 2, 'one 凝氣草 (0.3 of 340: the 100 short)');
    assert.equal(s.player.items.golden_carp, 1, 'the dearest left alone');
  } finally {
    useMap('donghuang');
  }
});

test('a night on a reef halfway: 金丹初期 makes it in two (a day more) — whatever the night brings; or turns back from the reef', () => {
  for (const [seed, back] of [[2204, false], [2205, false], [2206, true]]) {
    const s = atSea(seed, 3, 0);
    try {
      s.player.ls = 500;
      s.player.items.ningqi_grass = 2;
      aloft(s, 5130, 2400);
      assert.equal(flyUntilCard(s, EAST), 'wh_far');
      assert.ok(s.pending.text.includes('還差'), '260 is not 440');
      const day = s.day;
      pickText(s, '先飛到半路');
      for (let k = 0; k < 8 && s.pending; k++) {
        if (s.pending.result) continueEvent(s);
        else if (s.pending.step === 'pirates') pickText(s, '買路錢');
        else if (s.pending.step === 'rested') pickText(s, back ? '回頭' : '飛完剩下的路');
        else break;
      }
      finish(s);
      tick(s);
      if (back) {
        assert.equal(s.world.map, 'wuhai', 'back where you set off');
        assert.ok(s.world.fly, 'still in the air');
        assert.ok(s.world.x < 5000);
      } else {
        assert.equal(s.world.map, 'guixu', `over (seed ${seed})`);
        assert.ok(!E.swimming(s), 'not in the sea');
        assert.ok(s.day >= day + 3, 'a day more than flying it straight');
      }
    } finally {
      useMap('donghuang');
    }
  }
});

test('turning back at the edge: it is behind you again, and you are still in the air', () => {
  const s = atSea(2207, 3, 0);
  try {
    aloft(s, 5130, 2400);
    assert.equal(flyUntilCard(s, EAST), 'wh_far');
    const x = s.world.x;
    pickText(s, '回頭');
    finish(s);
    tick(s);
    assert.equal(s.world.map, 'wuhai');
    assert.ok(s.world.fly, 'in the air still');
    assert.ok(s.world.x < x - 150, 'back from the edge');
    assert.equal(s.pending, null, 'no card till you fly out past it again');
  } finally {
    useMap('donghuang');
  }
});

test('back the other way, off 歸墟一帶\'s west edge: to the lighthouse cape of 望潮一帶 — or, short, the sea takes you back east', () => {
  const s = atSea(2208, 4, 0);
  try {
    s.world.cross = 'wh_far';
    tick(s);
    finish(s);
    assert.equal(s.world.map, 'guixu');
    aloft(s, 70, 1900);
    assert.equal(flyUntilCard(s, WEST), 'gx_far', 'out past the west edge: the card');
    pickText(s, '一路飛回去');
    finish(s);
    tick(s);
    assert.equal(s.world.map, 'wuhai');
    assert.equal(regionIdAt(s.world.x, s.world.y), 'dengta', 'at the lighthouse');
    // and with too little: the sea runs east, into 歸墟, and takes you with it
    s.world.cross = 'wh_far';
    tick(s);
    finish(s);
    aloft(s, 70, 1900);
    s.player.mp = 100;
    assert.equal(flyUntilCard(s, WEST), 'gx_far');
    const day = s.day;
    pickText(s, '一路飛回去');
    finish(s);
    tick(s);
    assert.equal(s.world.map, 'guixu', 'carried back');
    assert.ok(E.swimming(s));
    assert.ok(s.day > day, 'days lost to it');
  } finally {
    useMap('donghuang');
  }
});

test('歸墟\'s rim: nothing flies or swims in past it — it throws you back; nowhere past it to come down', () => {
  const s = atSea(2209, 4, 0);
  try {
    s.world.cross = 'wh_far';
    tick(s);
    finish(s);
    const [x, y] = [DEEP.at[0] - DEEP.r[0] + 60, DEEP.at[1]];
    assert.ok(inDeep(x, y));
    assert.equal(flyBlocked(s, x, y, 'sword'), DEEP.say);
    assert.equal(canLand(s, x, y), false, 'no coming down past the rim');
    // flown at: thrown back
    aloft(s, DEEP.at[0] - DEEP.r[0] - 140, DEEP.at[1]);
    E.takeFeed(s);
    for (let n = 0; n < 60; n++) {
      E.step(s, 0.1, EAST);
      assert.ok(!inDeep(s.world.x, s.world.y), 'never in past the rim');
    }
    assert.ok(E.takeFeed(s).some((f) => f.text === DEEP.say), 'told why');
    // swum at: pushed back
    s.world.fly = null;
    let at = null;
    for (let px = DEEP.at[0] - DEEP.r[0] - 300; px < DEEP.at[0] - DEEP.r[0] && !at; px += 10) {
      for (const py of [2100, 2500, 2700]) if (!at && isSea(px, py) && !inDeep(px + 40, py) && isSea(px + 40, py)) at = [px, py];
    }
    assert.ok(at, 'open water by the rim');
    s.world.x = at[0];
    s.world.y = at[1];
    s.world.swim = { t: 0 };
    s.vars.swam = true;
    for (let n = 0; n < 120; n++) {
      E.step(s, 0.1, EAST);
      assert.ok(!inDeep(s.world.x, s.world.y), 'never swum in past it');
      if (!E.swimming(s)) break;
    }
  } finally {
    useMap('donghuang');
  }
});

test('沉城: down the stair at low water (at high water it is under the sea); under it, nothing flies; up the stair again', () => {
  const s = atSea(2210, 4, 0);
  try {
    s.world.cross = 'wh_far';
    tick(s);
    finish(s);
    let low = null;
    let high = null;
    for (let t = 0; t < 24; t += 0.5) {
      s.tod = t;
      if (tideCovers(s)) high ??= t;
      else low ??= t;
    }
    assert.ok(low != null && high != null);
    s.tod = high;
    assert.equal(E.poiVisible(s, POI_BY_ID.sz_stair), false, 'under the sea at high water');
    s.tod = low;
    assert.ok(E.poiVisible(s, POI_BY_ID.sz_stair));
    atPoi(s, 'sz_stair', 'sz_down');
    pickText(s, '走下去');
    finish(s);
    assert.equal(s.player.loc, 'gx_chencheng');
    assert.equal(regionIdAt(s.world.x, s.world.y), 'gx_chencheng');
    E.takeFeed(s);
    assert.equal(E.takeOff(s, 'sword'), false, 'no flying out from under the sea');
    assert.ok(E.takeFeed(s).some((f) => /頭頂上是整片海/.test(f.text)));
    atPoi(s, 'cc_stair', 'cc_up');
    pickText(s, '走上去');
    finish(s);
    assert.equal(s.player.loc, 'gx_shizhu');
    assert.equal(regionIdAt(s.world.x, s.world.y), 'gx_shizhu');
  } finally {
    useMap('donghuang');
  }
});

test('海市: its stones bear you only on the night of the full moon — any other time it is open sea to swim over, and nowhere to come down', () => {
  const s = atSea(2211, 4, 0);
  try {
    s.world.cross = 'wh_far';
    tick(s);
    finish(s);
    const SHI = NODES.gx_haishi.at;
    assert.ok(isSunk(...SHI));
    s.tod = 12;
    assert.equal(canLand(s, ...SHI), false, 'by day: the sea');
    let full = s.day;
    while (!skySigns(s, full).includes('fullmoon')) full++;
    s.day = full;
    s.tod = 22;
    assert.ok(canLand(s, ...SHI), 'on the night of the full moon: stones under your feet');
    // swimming at it by day: over it you swim; on its night, you climb out onto it
    s.day = full + 3;
    s.tod = 12;
    const start = [SHI[0] - 380, SHI[1]];
    assert.ok(isSea(...start));
    s.world.x = start[0];
    s.world.y = start[1];
    s.world.swim = { t: 0 };
    s.world.fly = null;
    for (let n = 0; n < 110 && E.swimming(s); n++) E.step(s, 0.1, EAST);
    assert.ok(E.swimming(s), 'nothing to climb out on by day');
    s.day = full;
    s.tod = 22;
    s.world.x = start[0];
    s.world.y = start[1];
    s.world.swim = { t: 0 };
    stepUntil(s, EAST, () => !E.swimming(s), 200);
    assert.ok(!E.swimming(s), 'up onto its stones');
    assert.equal(regionIdAt(s.world.x, s.world.y), 'gx_haishi');
  } finally {
    useMap('donghuang');
  }
});

test('how it is drawn: 海市\'s stones bare of anything standing, and every height point of them goes down by day; 石柱圈\'s pillars stand as pillars, not mountains', () => {
  useMap('guixu');
  try {
    const g = world();
    const onSunk = (x, y) => !!g.sunk[idxOf(colOf(x), rowOf(y))];
    assert.equal(g.decor.filter((d) => onSunk(d.x, d.y)).length, 0, 'nothing stands on the stones');
    // every height point a cell of them touches goes down with them (none left standing out of the sea), and their
    // floor lies under the lowest tide
    const at = sunkSamples();
    for (let k = 0; k < g.sunk.length; k++) {
      if (!g.sunk[k]) continue;
      const i = k % COLS;
      const j = (k - i) / COLS;
      for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]]) assert.equal(at[(j * 2 + dj * 2) * HW + i * 2 + di * 2], 1);
    }
    assert.ok(SUNK_FLOOR < LEVEL.river - 2.6 - 4, 'well under the sea at the lowest tide');
    // the pillars: one for each slight rock marked so, and no mountain drawn where any of them is
    const marked = PEAKS.filter((p) => p[4] === 'pillar');
    assert.equal(marked.length, 11);
    const pillars = g.decor.filter((d) => d.kind === 'pillar');
    assert.equal(pillars.length, marked.length);
    for (const [cx, cy, rx, ry] of marked) {
      assert.ok(pillars.some((d) => Math.abs(d.x - cx) < 1 && Math.abs(d.y - cy - ry * 0.5) < 1));
      assert.ok(!g.mountains.some((m) => m.kind === 'mount' && Math.hypot(m.x - cx, m.y - cy) < rx + 20), 'no mountain over a pillar');
      // still rock underfoot: no walking through it
      assert.equal(world().terr[idxOf(colOf(cx), rowOf(cy))], T.PEAK);
    }
    // and on another map, nothing of this
    useMap('donghuang');
    assert.equal(sunkSamples(), null);
  } finally {
    useMap('donghuang');
  }
});

test('上官家\'s bone ship: from 望潮港\'s west pier to 鯨落 for its fare, and back; with no money, three days\' work for the passage', () => {
  const s = atSea(2212, 4, 0);
  try {
    // not before 上官家's ships go to sea
    atPoi(s, 'wp_bone', 'wp_bone');
    assert.ok(!s.pending.choices.some((c) => /上船/.test(c.text)), 'no sailing yet');
    finish(s);
    Object.assign(s.flags, { blood_night_done: true });
    s.vars.bloodNight = s.day - 100;
    s.player.ls = 1000;
    atPoi(s, 'wp_bone', 'wp_bone');
    pickText(s, '付船錢');
    const day = s.day;
    finish(s);
    tick(s);
    finish(s);
    assert.equal(s.world.map, 'guixu');
    assert.equal(s.player.loc, 'jingluo');
    assert.ok(s.day >= day + 5, 'five days');
    assert.ok(s.player.ls <= 1000 - BONE_FARE + 120, 'the fare paid');
    assert.ok(s.seen.jl_arrive, 'and 鯨落 is told');
    // back, with nothing to pay with: three days sawing bones
    s.player.ls = 10;
    atPoi(s, 'jl_pier', 'jl_ship');
    pickText(s, '鋸三天骨頭');
    finish(s);
    tick(s);
    assert.equal(s.world.map, 'wuhai');
    assert.equal(s.player.loc, 'wangchao_port');
    assert.equal(s.player.ls, 10);
  } finally {
    useMap('donghuang');
  }
});

test('an old save (2.1, out on the sea): 歸墟一帶\'s places are there, none known; it loads and the long way is open', () => {
  const s0 = atSea(2213, 4, 0);
  try {
    const old = JSON.parse(serialize(s0));
    const GX = Object.keys(NODES).filter((id) => mapOf(id) === 'guixu');
    assert.ok(GX.length >= 8);
    for (const id of GX) delete old.nodes[id];
    const s = parseSave(JSON.stringify(old));
    for (const id of GX) assert.ok(s.nodes[id] && !s.nodes[id].known, `${id} is there, unknown`);
    s.sys.lv = 5;
    aloft(s, 5130, 2400);
    assert.equal(flyUntilCard(s, EAST), 'wh_far');
    pickText(s, '一路飛過去');
    finish(s);
    tick(s);
    assert.equal(s.world.map, 'guixu');
  } finally {
    useMap('donghuang');
  }
});

test('歸墟一帶 is the sea as your page has it: the book\'s ink will not hold there either (a line coming due passes you by)', () => {
  const s = fresh(2214);
  try {
    assert.ok(!pageAtSea(s), 'ashore in 東荒');
    s.world.map = 'wuhai';
    assert.ok(pageAtSea(s), '望潮一帶');
    s.world.map = 'guixu';
    assert.ok(pageAtSea(s), '歸墟一帶 too');
  } finally {
    useMap('donghuang');
  }
});
