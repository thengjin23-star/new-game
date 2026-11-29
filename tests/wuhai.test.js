// 無盡海・望潮一帶 (2.0「出海」, docs/第三章規劃.md): the sea map (its water, its flats, its isle only flown
// to), the ways there and back (the old ferryman down the river from either bank; 上官家's 樓船 once the river
// is open again after the night), and what the sea is like to stand by.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import { EVENT_LIST } from '../src/content/index.js';
import { NODES } from '../src/world/map.js';
import { useMap, CROSSINGS, wayFrom, MAPS } from '../src/world/atlas.js';
import { seaRoute } from '../src/world/searoute.js';
import { serialize, parseSave } from '../src/core/save.js';
import { DONGHUANG_PLACES } from '../src/world/places.js';
import { LANDS } from '../src/world/maps/index.js';
import { world, findPath, isSea, isFlat, terrainAt, regionIdAt } from '../src/world/terrain.js';
import { heightAt, waterAt, LEVEL } from '../src/world/height.js';
import { flyBlocked } from '../src/world/air.js';
import { T, COLS, ROWS, CELL } from '../src/world/geo.js';
import { SHIP_FARE } from '../src/content/events/wuhai.js';
import { fresh, resolvePending, goToPoi, pickText, finish, waitUntil } from './helpers.js';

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

/** 金丹, done with 第一章 and over the river once, at 白鶴渡. */
function jindan(seed) {
  const s = fresh(seed);
  s.flags.opening_done = true;
  Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true });
  Object.assign(s.player, { realm: 3, stage: 0, hp: 9999 });
  return s;
}

test('every place, person and story has an id of its own (on every map)', () => {
  const ids = (list) => {
    const seen = {};
    for (const x of list) seen[x.id] = (seen[x.id] || 0) + 1;
    return Object.entries(seen).filter(([, n]) => n > 1).map(([id]) => id);
  };
  assert.deepEqual(ids([...DONGHUANG_PLACES.POIS, ...LANDS.flatMap((m) => m.places.POIS)]), [], 'places');
  assert.deepEqual(ids(LANDS.flatMap((m) => m.land.extras || [])), [], 'people with an hour of their own');
  assert.deepEqual(ids(EVENT_LIST), [], 'stories');
});

test('the sea: its water under the surface, the beaches coming down to it, a sandy way out over it to 孤嶼, and an isle only flown to', () => {
  try {
    useMap('wuhai');
    const g = world();
    let sea = 0;
    for (let k = 0; k < COLS * ROWS; k++) {
      if (!g.sea[k]) continue;
      const x = ((k % COLS) + 0.5) * CELL;
      const y = (Math.floor(k / COLS) + 0.5) * CELL;
      assert.equal(g.terr[k], T.WATER);
      assert.equal(waterAt(x, y), LEVEL.river, 'the sea is at the river\'s level');
      assert.ok(heightAt(x, y) < LEVEL.river, `the sea bed at (${x}, ${y}) is under the water`);
      sea++;
    }
    assert.ok(sea > 4000, `a sea (${sea} cells)`);
    assert.ok(isSea(3000, 4200) && !isSea(2800, 1700), 'the open water is sea, the city is not');
    // the flats: sand out over the sea, a hand's breadth above the water
    assert.ok(isFlat(2640, 2620) && terrainAt(2640, 2620) === T.SAND);
    assert.ok(heightAt(2640, 2620) > LEVEL.river && heightAt(2640, 2620) < LEVEL.river + 3);
    // 孤嶼 is walked to from the city, over the flats; the reef beyond it too; 蜃樓島 by no walk at all
    const from = NODES.wangchao.at;
    assert.ok(findPath({ flags: {} }, ...from, ...NODES.guyu.at), 'to 孤嶼 on foot');
    assert.ok(findPath({ flags: {} }, ...from, ...NODES.jiaoren.at), 'and on to the reef');
    assert.equal(findPath({ flags: {} }, ...from, ...NODES.shenlou.at), null, '蜃樓島 is not walked to');
    assert.equal(regionIdAt(...NODES.shenlou.at), 'shenlou');
    // flown to the edge: the sea's sides say the sea, the north the hills
    assert.match(flyBlocked({ flags: {} }, 2600, 4590, 'sword'), /海/);
    assert.match(flyBlocked({ flags: {} }, 5190, 3600, 'sword'), /海/);
    assert.match(flyBlocked({ flags: {} }, 2600, 60, 'sword'), /群山/);
    assert.equal(flyBlocked({ flags: {} }, 3000, 3000, 'sword'), null, 'over the open sea you may fly');
  } finally {
    useMap('donghuang');
  }
});

test('down the river with the old ferryman, from 白鶴渡 or 鶴歸渡, to its mouth; and back up it to either bank', () => {
  const s = jindan(2001);
  try {
    atPoi(s, 'ferry_pier', 'ferry_again');
    pickText(s, '順江而下');
    finish(s);
    const day = s.day;
    const tod = s.tod;
    tick(s);
    assert.equal(s.world.map, 'wuhai', 'out to the sea');
    assert.ok((s.day - day) * 24 + (s.tod - tod) >= CROSSINGS.crane_sea.hours - 0.01, 'a day and a night down the river');
    assert.equal(s.player.loc, 'jiangkou');
    assert.equal(s.pending?.id, 'jk_arrive', 'the mouth says what it is like');
    assert.match(s.pending.text, /江到這裡，就到頭了/);
    finish(s);
    assert.ok(s.flags.wuhai_crossed && s.nodes.wangchao?.known, 'the city is in sight');
    // a save made here comes back here
    const back = parseSave(serialize(s));
    assert.equal(back.world.map, 'wuhai');
    assert.equal(back.player.loc, 'jiangkou');
    // back up the river to 中州
    atPoi(s, 'jk_pier', 'jk_ferry');
    pickText(s, '到中州');
    finish(s);
    tick(s);
    assert.equal(s.world.map, 'zhongzhou');
    assert.equal(s.player.loc, 'heguidu');
    resolvePending(s);
    // and from 鶴歸渡 down again, and home to 東荒 from the mouth
    atPoi(s, 'hg_pier', 'hg_cross');
    pickText(s, '順江而下');
    finish(s);
    tick(s);
    assert.equal(s.world.map, 'wuhai');
    assert.equal(s.player.loc, 'jiangkou');
    resolvePending(s);
    atPoi(s, 'jk_pier', 'jk_ferry');
    pickText(s, '回東荒');
    finish(s);
    tick(s);
    assert.equal(s.world.map, 'donghuang');
    assert.equal(s.player.loc, 'crane_ferry');
  } finally {
    useMap('donghuang');
  }
});

test('上官家\'s 樓船: not while the river is shut; after the night, from 臨江碼頭 to 望潮港 for its fare (free to one she thinks well of), and back', () => {
  const s = jindan(2002);
  try {
    // over to 中州, at the docks
    s.world.cross = 'crane_ferry';
    tick(s);
    resolvePending(s);
    atPoi(s, 'ld_wharf', 'ld_wharf');
    finish(s);
    assert.ok(!seaRoute(s), 'no sea route before the night');
    // the night is past; two months on, the 戒嚴 is lifted
    s.flags.blood_night_done = true;
    s.vars.bloodNight = s.day;
    waitUntil(s, s.day + 76);
    assert.ok(seaRoute(s));
    assert.ok(s.rumors.some((r) => /改走海路/.test(r.text)), 'the docks hear of it');
    s.player.ls = 500;
    atPoi(s, 'ld_wharf', 'ld_seaship');
    pickText(s, '付船錢');
    finish(s);
    assert.equal(s.player.ls, 500 - SHIP_FARE);
    tick(s);
    assert.equal(s.world.map, 'wuhai', 'three days down the river and out to sea');
    assert.equal(s.player.loc, 'wangchao_port');
    resolvePending(s);
    // home on her ship again, free this time
    s.npcs.shangguan_jin.favor = 50;
    atPoi(s, 'wp_pier', 'wp_ship');
    pickText(s, '船錢免了');
    finish(s);
    tick(s);
    assert.equal(s.world.map, 'zhongzhou');
    assert.equal(s.player.loc, 'linjiang_docks');
    assert.equal(s.player.ls, 500 - SHIP_FARE, 'not a stone more');
  } finally {
    useMap('donghuang');
  }
});

test('the map page can name every way, and where each sets off from', () => {
  for (const [key, way] of Object.entries(CROSSINGS)) {
    assert.ok(NODES[wayFrom(key)], `${key} sets off from a place`);
    assert.ok(MAPS[way.to], `${key} leads to a map`);
  }
  assert.equal(MAPS.wuhai.home, 'wangchao');
  assert.ok(NODES.wangchao.at);
});
