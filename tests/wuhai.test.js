// 無盡海・望潮一帶 (2.0「出海」, docs/第三章規劃.md): the sea map (its water, its flats, its isle only flown
// to), the ways there and back (the old ferryman down the river from either bank; 上官家's 樓船 once the river
// is open again after the night), and what the sea is like to stand by.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import { EVENT_LIST } from '../src/content/index.js';
import { NODES, mapOf } from '../src/world/map.js';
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
import * as A from '../src/core/actions.js';
import { weatherAt } from '../src/world/weather.js';
import { NPC_SPOTS, STRUCTURES } from '../src/world/places.js';
import { firstStrokeDay, pageLine } from '../src/world/page.js';
import { nextGoal } from '../src/world/guide.js';
import { FOES } from '../src/content/foes.js';
import { BEAST_MOVES } from '../src/content/moves.js';
import { BEAST_NOTES } from '../src/content/codex.js';
import { BIG_BEASTS } from '../src/art/scenery.js';
import { SHOPS, ITEMS } from '../src/content/items.js';
import { BEASTS } from '../src/world/places.js';
import { isReachable, collides } from '../src/world/terrain.js';
import { soundScene } from '../src/audio/director.js';
import { dayAt } from '../src/core/calendar.js';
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
    // no reed grows in salt: none on the flats or along the sea's edge (the river's mouth has its reeds)
    const col = (x) => Math.floor(x / CELL);
    const row = (y) => Math.floor(y / CELL);
    const bySea = (i, j) => [-1, 0, 1].some((dj) => [-1, 0, 1].some((di) => (di || dj) && g.sea[(j + dj) * COLS + i + di]));
    let reeds = 0;
    for (const d of g.decor) {
      if (d.kind !== 'reed') continue;
      reeds++;
      const i = col(d.x);
      const j = row(d.y);
      assert.ok(!g.flat[j * COLS + i] && !bySea(i, j), `a reed at (${Math.round(d.x)}, ${Math.round(d.y)}) by the sea`);
    }
    assert.ok(reeds > 0, 'reeds by the river');
    // the lighthouse keeps a lamp
    assert.ok(STRUCTURES.some((st) => st.name === '燈塔' && st.beam > 0));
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

// ── (2.0) the sea itself: the tide, swimming, falling in, the gale ──

/** 金丹, put in at 江口 by the old ferryman (on the sea map), the sky held clear. */
function atSea(seed) {
  const s = jindan(seed);
  s.world.cross = 'crane_sea';
  tick(s);
  finish(s);
  assert.equal(s.world.map, 'wuhai');
  return s;
}

/** Steps of the world, steering (or not), until a test holds (or a cap). */
function stepUntil(s, input, ok, max = 4000) {
  for (let n = 0; n < max; n++) {
    if (ok()) return n;
    E.step(s, 0.1, input);
    resolvePending(s);
  }
  return -1;
}

test('the tide: in over the flats twice a day — no path over them then; told before it comes; caught out on them, you are in the sea', () => {
  const s = atSea(2101);
  try {
    const port = NODES.wangchao_port.at;
    s.tod = 15;
    assert.ok(findPath(s, ...port, ...NODES.guyu.at), 'at low water the sand way runs out to 孤嶼');
    s.tod = 10;
    assert.equal(findPath(s, ...port, ...NODES.guyu.at), null, 'at high water there is no way over');
    // out on the flats as the tide turns: told once, then under it
    s.tod = 7;
    E.placeAt(s, 2640, 2620);
    resolvePending(s);
    E.takeFeed(s);
    tick(s);
    assert.ok(E.takeFeed(s).some((f) => /海水開始漲了/.test(f.text)), 'told the tide is coming in');
    assert.ok(!E.swimming(s));
    s.tod = 8.5;
    tick(s);
    assert.ok(E.swimming(s), 'the flat is under the tide: you are in the sea');
    assert.ok(E.takeFeed(s).some((f) => /潮水漫上來了/.test(f.text)));
  } finally {
    useMap('donghuang');
  }
});

test('in the sea: you swim (slowly, and it wears on you) — ashore you climb out; too long in the water and a fishing boat brings you in', () => {
  const s = atSea(2102);
  try {
    s.tod = 10;
    // just off the harbour beach, swimming for the shore
    E.placeAt(s, 2420, 2470);
    s.world.swim = { t: 0 };
    const hp0 = (s.player.hp = 900);
    const n = stepUntil(s, { x: 0, y: -1 }, () => !E.swimming(s));
    assert.ok(n > 0, `ashore after ${n} steps`);
    assert.ok(!E.swimming(s) && regionIdAt(s.world.x, s.world.y) !== 'wh_sea', 'out on the land');
    assert.ok(s.player.hp < hp0, 'the water took something out of you');
    // far out, not swimming anywhere: a boat finds you, and puts you ashore at the nearest landing
    E.placeAt(s, 2600, 4300);
    s.world.swim = { t: 0 };
    s.player.hp = 900;
    assert.ok(stepUntil(s, null, () => !E.swimming(s), 2000) > 0, 'brought in');
    assert.ok(['baisha', 'wangchao_port', 'guyu', 'jiangkou', 'chenchuan', 'dengta'].includes(s.player.loc), `put ashore at a landing (${s.player.loc})`);
    assert.ok(s.player.hp >= 0.2 * 900 - 1 || s.player.hp > 0, 'alive');
    assert.ok(!s.dead);
    // and in the sea you do not sit down to cultivate
    s.world.swim = { t: 0 };
    assert.match(A.seclusionBlocker(s) || '', /海裡/);
    s.world.swim = null;
  } finally {
    useMap('donghuang');
  }
});

test('out of 靈力 over the open sea, you come down in the water; near the shore, you glide in to it', () => {
  const s = atSea(2103);
  try {
    s.tod = 14;
    // far out
    E.placeAt(s, 3000, 4200);
    s.world.fly = { by: 'sword', z: heightAt(3000, 4200) + 60, state: 'air' };
    s.player.mp = 0;
    tick(s);
    assert.ok(E.swimming(s), 'into the sea');
    assert.ok(!s.world.fly);
    s.world.swim = null;
    // just off the harbour
    E.placeAt(s, 2700, 2460);
    s.world.fly = { by: 'sword', z: heightAt(2700, 2460) + 60, state: 'air' };
    s.player.mp = 0;
    stepUntil(s, null, () => !s.world.fly, 400);
    assert.ok(!E.swimming(s) && !s.world.fly, 'glided in and landed');
  } finally {
    useMap('donghuang');
  }
});

test('a gale off the sea: nothing goes up in it; caught in one up over open water, it beats you down into the sea', () => {
  const s = atSea(2104);
  try {
    s.tod = 14;
    s.vars.sky = 'gale';
    E.placeAt(s, 2800, 1700);
    resolvePending(s);
    E.takeFeed(s);
    s.player.mp = 260;
    assert.equal(E.takeOff(s, 'sword'), false, 'grounded');
    assert.ok(E.takeFeed(s).some((f) => /颶風/.test(f.text)));
    E.placeAt(s, 3000, 4200);
    s.world.fly = { by: 'sword', z: heightAt(3000, 4200) + 60, state: 'air' };
    tick(s);
    assert.ok(E.swimming(s), 'beaten down into the sea');
    // the sea's gales come in summer and autumn most, and never over 東荒
    delete s.vars.sky;
    let gales = 0;
    for (let h = 0; h < 360 * 24 * 2; h += 7) if (weatherAt(s, 'wh_sea', h) === 'gale') gales++;
    assert.ok(gales > 10, `gales at sea (${gales})`);
    for (let h = 0; h < 360 * 24 * 2; h += 7) assert.notEqual(weatherAt(s, 'qingshi_town', h), 'gale');
  } finally {
    useMap('donghuang');
  }
});

test('the sea sounds like the sea: the surf near it, gulls by day, no cricket out on the water; a gale pounds it; in the water the land goes dull', () => {
  const s = atSea(2105);
  try {
    s.vars.sky = 'clear';
    s.day = dayAt(10, 5, 10); // (summer: on land the crickets sing at night)
    const at = (loc, tod) => {
      s.player.loc = loc;
      s.tod = tod;
      return soundScene(s, { screen: 'world' });
    };
    // by day: the harbour busy over the surf; the open sea all swell and gulls; each shore its own
    let sc = at('wangchao_port', 14);
    assert.equal(sc.cue, 'port:day');
    assert.ok(sc.beds.surf > 0 && sc.beds.crowd > 0);
    sc = at('wh_sea', 14);
    assert.equal(sc.cue, 'sea:day');
    assert.ok(sc.beds.surf >= 1 && sc.ev.gulls > 0);
    for (const [loc, cue] of [['shenlou', 'mirage:day'], ['chenchuan', 'wreck:day'], ['dengta', 'cape:day'], ['jiaotan', 'shore:day'], ['baisha', 'fishing:day'], ['guyu', 'fishing:day']]) {
      assert.equal(at(loc, 14).cue, cue, loc);
    }
    assert.ok(at('baisha', 14).ev.conch > 0 && at('wangchao_port', 14).ev.conch > 0, 'a conch from the boats now and then');
    // at night: crickets in the village, none out on the water
    assert.ok(at('baisha', 23).beds.insects > 0, 'crickets ashore');
    assert.ok(!at('wh_sea', 23).beds.insects, 'none at sea');
    // a gale: the wind roars, the surf pounds, no gull flies
    const calm = at('wh_sea', 14);
    s.vars.sky = 'gale';
    const gale = at('wh_sea', 14);
    assert.ok(gale.beds.wind > calm.beds.wind && gale.beds.surf > calm.beds.surf, 'louder');
    assert.ok(!gale.ev.gulls, 'no gulls');
    s.vars.sky = 'clear';
    // in the water: the waves at your ears, the town far off and dull
    s.world.swim = { t: 0 };
    const wet = at('wangchao_port', 14);
    s.world.swim = null;
    const dry = at('wangchao_port', 14);
    assert.ok(wet.beds.surf > dry.beds.surf && wet.beds.crowd < dry.beds.crowd && wet.muffle < dry.muffle);
  } finally {
    useMap('donghuang');
  }
});

// ── (2.0) the people of the sea, the torn pages, the first stroke on your page ──

/** Go on (seeing to whatever else comes up, or resting an hour) until an event comes up; it is left open. */
function untilEvent(s, id, tries = 8) {
  for (let k = 0; k < tries && s.pending?.id !== id; k++) {
    if (s.pending) {
      // (see to it, but stop as soon as the one wanted is up)
      while (s.pending && s.pending.id !== id) finish(s);
    } else E.rest(s, 1);
  }
  assert.equal(s.pending?.id, id);
}

/** See to a person on the map you are on, at their spot, until their talk comes up. */
function visitNpc(s, id, region) {
  E.placeAt(s, ...NPC_SPOTS[id][region]);
  resolvePending(s);
  E.interact(s, { kind: 'npc', id });
  // (the first time, who they are comes up first)
  if (s.pending && !s.pending.id) {
    resolvePending(s);
    E.interact(s, { kind: 'npc', id });
  }
}

test('望潮城\'s master, the old man at the lighthouse, and the 鮫人 on her rocks by night: what each says, and when', () => {
  const s = atSea(2201);
  try {
    s.tod = 9;
    visitNpc(s, 'chao_niang', 'wangchao');
    assert.equal(s.pending?.id, 'chaoniang_talk');
    pickText(s, '我是');
    finish(s);
    assert.ok(s.flags.chaoniang_met && s.nodes.dengta.known && s.nodes.guyu.known, 'she points the way to the island and the lighthouse');
    // the old man: no name; three hundred years; and, the ink on you, he sees it
    visitNpc(s, 'deng_sou', 'dengta');
    assert.equal(s.pending?.id, 'dengsou_talk');
    pickText(s, '怎麼稱呼');
    finish(s);
    assert.ok(s.flags.dengsou_met);
    // (the stroke on your page; its night on the sea is told in its own test)
    Object.assign(s.flags, { page_first: true, sea_sleep: true });
    visitNpc(s, 'deng_sou', 'dengta');
    pickText(s, '怎麼了');
    assert.match(s.pending.result.text, /有人在寫你了/);
    finish(s);
    s.npcs.deng_sou.favor = 20;
    visitNpc(s, 'deng_sou', 'dengta');
    pickText(s, '你也被寫過');
    assert.match(s.pending.result.text, /戒指扔進了海裡/);
    finish(s);
    assert.ok(s.flags.dengsou_story);
    // 阿漣: not by day; by night, gone into the sea the first time — and she talks the next
    s.tod = 12;
    E.placeAt(s, ...NPC_SPOTS.a_lian.jiaoren);
    resolvePending(s);
    assert.equal(E.peopleInWorld(s).find((p) => p.id === 'a_lian')?.act, 'home', 'not on her rocks by day: in the sea');
    visitNpc(s, 'a_lian', 'jiaoren');
    assert.match(s.pending?.text || '', /只在夜裡上來/);
    finish(s);
    s.tod = 22;
    visitNpc(s, 'a_lian', 'jiaoren');
    assert.equal(s.pending?.id, 'alian_talk');
    pickText(s, '等');
    finish(s);
    visitNpc(s, 'a_lian', 'jiaoren');
    pickText(s, '字');
    assert.match(s.pending.result.text, /手心上一點點/, 'she sees the ink on your hand');
    finish(s);
    assert.ok(s.flags.alian_met);
    s.npcs.a_lian.favor = 25;
    visitNpc(s, 'a_lian', 'jiaoren');
    pickText(s, '聽她唱完');
    finish(s);
    assert.equal(s.player.items.jiaozhu, 1, 'a pearl');
  } finally {
    useMap('donghuang');
  }
});

test('the pages torn out that night come down the river to its mouth; where nobody was torn out, the paper is blank', () => {
  const s = atSea(2202);
  try {
    s.flags.blood_night_done = true;
    Object.assign(s.npcs.su_qingyao, { alive: false, nightTorn: true });
    atPoi(s, 'jk_nets', 'jk_paper');
    assert.match(s.pending.text, /蘇清瑤：兩段字跡疊在一起/);
    pickText(s, '收起來');
    finish(s);
    assert.ok(s.flags.jk_paper_seen && s.flags.torn_pages_kept);
    const t = atSea(2203);
    t.flags.blood_night_done = true;
    atPoi(t, 'jk_nets', 'jk_paper');
    assert.match(t.pending.text, /都是白的/);
    finish(t);
  } finally {
    useMap('donghuang');
  }
});

test('the first stroke on your page: half a year after the night (a quarter with the ink on you); out on the sea it waits for you ashore; and the first night on the sea after it', () => {
  const s = jindan(2204);
  try {
    s.flags.blood_night_done = true;
    s.vars.bloodNight = s.day;
    assert.equal(firstStrokeDay(s), s.day + 180);
    s.flags.night_ink_full = true;
    assert.equal(firstStrokeDay(s), s.day + 90, 'sooner with the ink on you');
    delete s.flags.night_ink_full;
    // out at sea when its day comes: it waits
    s.world.cross = 'crane_sea';
    tick(s);
    finish(s);
    waitUntil(s, s.vars.bloodNight + 181);
    E.rest(s, 2);
    resolvePending(s);
    assert.ok(!s.flags.page_first, 'out on the sea the ink will not hold');
    assert.equal(pageLine(s), null);
    // ashore, off the sea: it comes
    atPoi(s, 'jk_pier', 'jk_ferry');
    pickText(s, '回東荒');
    finish(s);
    tick(s);
    untilEvent(s, 'page_first');
    assert.equal(s.world.map, 'donghuang');
    assert.match(s.pending.text, /一隻手伸過來。只有四根指頭/);
    finish(s);
    assert.ok(s.flags.page_first);
    assert.match(pageLine(s) || '', /名字的第一筆|看不清/);
    // back down the river: the first night on the sea
    atPoi(s, 'ferry_pier', 'ferry_again');
    pickText(s, '順江而下');
    finish(s);
    tick(s);
    while (s.pending) finish(s);
    s.tod = 21;
    untilEvent(s, 'sea_sleep');
    assert.match(s.pending.text, /沒有那本書/);
    finish(s);
    assert.ok(s.flags.sea_sleep);
    assert.match(pageLine(s) || '', /淡了一點|看不清/);
  } finally {
    useMap('donghuang');
  }
});

test('an old save (1.3, the night long past): the sea\'s places and people are there, not known or met; down the river it goes; the page catches up', () => {
  const s0 = jindan(2210);
  // as 1.3 saved it: the night past in that build, two hundred days back; nothing of the sea in it
  Object.assign(s0.flags, { blood_night_done: true, finger_done: true });
  waitUntil(s0, 260);
  s0.vars.bloodNight = s0.day - 200;
  s0.vars.night = { done: true, day: s0.day - 200, fates: {} };
  const old = JSON.parse(serialize(s0));
  const SEA = Object.keys(NODES).filter((id) => mapOf(id) === 'wuhai');
  assert.ok(SEA.length >= 14);
  for (const id of SEA) delete old.nodes[id];
  for (const id of ['deng_sou', 'chao_niang', 'a_lian']) delete old.npcs[id];
  old.sched = old.sched.filter((x) => !['page_first', 'sea_sleep'].includes(x.ev));
  for (const f of Object.keys(old.flags)) if (/^(sea_|page_)/.test(f)) delete old.flags[f];
  const s = parseSave(JSON.stringify(old));
  try {
    for (const id of SEA) assert.ok(s.nodes[id] && !s.nodes[id].visited, `${id} is there`);
    for (const id of ['deng_sou', 'chao_niang', 'a_lian']) assert.ok(s.npcs[id] && !s.npcs[id].met, `${id} is there to meet`);
    // ashore, a day on: the stroke long due comes
    waitUntil(s, s.day + 1);
    untilEvent(s, 'page_first');
    finish(s);
    assert.ok(s.flags.page_first);
    // and down the river to the sea, as any save
    s.world.cross = 'crane_sea';
    tick(s);
    finish(s);
    assert.equal(s.world.map, 'wuhai');
    assert.ok(s.nodes.jiangkou.known);
  } finally {
    useMap('donghuang');
  }
});

test('the goals point out to sea once the second chapter is done, and about the sea once you are there', () => {
  const s = jindan(2205);
  try {
    Object.assign(s.flags, { blood_night_done: true, finger_done: true });
    s.vars.bloodNight = s.day - 400;
    s.vars.night = { done: true, day: s.vars.bloodNight, fates: {} };
    assert.equal(nextGoal(s)?.key, 'sea');
    s.world.cross = 'crane_sea';
    tick(s);
    finish(s);
    assert.equal(nextGoal(s)?.key, 'wh:city');
  } finally {
    useMap('donghuang');
  }
});

// ── (2.0) the sea's foes, its shops, the 蜃 ──

test('the beasts of the sea: an element or a person, a page in the 圖鑑, moves that exist, a drawing; each roams open ground out of the towns', () => {
  const NEW = ['sea_snake', 'reef_crab', 'drowned', 'sea_pirate', 'ghost_captain', 'shen', 'shark'];
  for (const kind of NEW) {
    const F = FOES[kind];
    assert.ok(F?.rt, kind);
    assert.ok(F.el || F.rt.person, `${kind}: an element or a person`);
    assert.ok(BEAST_NOTES[kind]?.note, `${kind}: a page in the 圖鑑`);
    assert.ok(F.rt.person || BIG_BEASTS.has(kind), `${kind}: drawn`);
    for (const id of [...F.rt.moves, ...(F.rt.phases || []).flatMap((p) => p.moves || [])]) assert.ok(BEAST_MOVES[id], `${kind}: ${id}`);
    for (const [, item] of F.loot || []) assert.ok(ITEMS[item], `${kind}: ${item}`);
  }
  for (const id of ['drownedcall', 'shen_mirage']) assert.ok(FOES[BEAST_MOVES[id].call.kind], `${id} calls up a foe`);
  try {
    useMap('wuhai');
    for (const def of BEASTS) {
      // ((2.1) a shark, out in the open sea)
      if (FOES[def.kind].rt.sea) assert.ok(isSea(def.x, def.y), `${def.id} out in the sea`);
      else assert.ok(isReachable(def.x, def.y) && !collides(null, def.x, def.y, 12), `${def.id} stands on open ground`);
      assert.ok(!['wangchao', 'wangchao_port', 'baisha', 'yantian'].includes(regionIdAt(def.x, def.y)), `${def.id} keeps out of the town`);
    }
  } finally {
    useMap('donghuang');
  }
});

test('the city\'s store and smith, 孤嶼\'s stall; a 避水丹 working, or a 蜃珠 worn, and the sea takes nothing out of you', () => {
  for (const shop of ['wangchao', 'wangchao_smith', 'guyu']) {
    assert.ok(SHOPS[shop]?.stock.length, shop);
    for (const id of SHOPS[shop].stock) assert.ok(ITEMS[id]?.price > 0, `${shop}: ${id} has a price`);
  }
  const s = atSea(2301);
  try {
    s.tod = 14;
    E.placeAt(s, 2600, 4300);
    s.world.swim = { t: 0 };
    s.player.hp = 800;
    s.player.buffs = { ...(s.player.buffs || {}), bishui: 1 };
    for (let k = 0; k < 300; k++) E.step(s, 0.1, null);
    assert.ok(E.swimming(s), 'still swimming, as long as you like');
    assert.equal(s.player.hp, 800, 'the sea took nothing');
  } finally {
    useMap('donghuang');
  }
});

test('蜃樓島: the 蜃 under the sand — beaten, its pearl; beaten by it, you are thrown into the sea', () => {
  const s = atSea(2302);
  try {
    s.tod = 14;
    E.placeAt(s, ...NODES.shenlou.at);
    resolvePending(s);
    atPoi(s, 'sl_ruins', 'sl_shen');
    assert.match(s.pending.text, /樓閣/);
    pickText(s, '動手');
    resolvePending(s, (o) => o[0], 'lost');
    assert.ok(E.swimming(s), 'in the sea');
    assert.ok(!s.flags.shen_beaten);
    s.world.swim = null;
    E.placeAt(s, ...NODES.shenlou.at);
    resolvePending(s);
    atPoi(s, 'sl_ruins', 'sl_shen');
    pickText(s, '動手');
    resolvePending(s);
    assert.ok(s.flags.shen_beaten);
    assert.equal(s.player.items.shen_pearl, 1, 'its pearl');
    assert.equal(ITEMS.shen_pearl.stats.water, 1);
  } finally {
    useMap('donghuang');
  }
});
