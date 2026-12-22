// 歸墟 (2.3「歸墟」, docs/2.3歸墟做法.md 一; world/xu.js, content/events/xu.js, world/maps/guixu.js): the ferryman's
// last trip down — 「老人家，帶我下歸墟。」at any of his piers once he has told you who he is, 「最後一趟。」, a night
// down the river and over the rim, and down to 墟底: a place under the sea, walled in, where nothing flies; his boat
// waiting where it came down; up again by the reef where the old man sits, and in at the pier you boarded at. After
// that 歸墟 knows you: down from the rim's edge yourself, up the water on foot. And a 2.2 save comes in to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import { useMap, CROSSINGS } from '../src/world/atlas.js';
import { continueEvent } from '../src/core/events.js';
import { serialize, parseSave } from '../src/core/save.js';
import { storiesOf } from '../src/content/stories.js';
import { nextGoal } from '../src/world/guide.js';
import { NODES } from '../src/world/map.js';
import { POI_BY_ID } from '../src/world/places.js';
import { regionIdAt, regionAt, terrainAt, inDeep, findPath } from '../src/world/terrain.js';
import { DEEP, POCKETS, THREAD, TERRAIN } from '../src/world/geo.js';
import { XINMO_EDGE } from '../src/world/combat.js';
import { XU_BOAT, XU_END, XU_WATER } from '../src/world/maps/guixu.js';
import {
  xuOf, xuDown, xuKnows, boatWaits, inkSelfEdge, inkSelfThere, inkSelfBeaten, washPage, throwFinger, INK_SELF_TOP, INK_SELF_FAINT,
} from '../src/world/xu.js';
import { endPage, openPage } from '../src/world/page.js';
import { fresh, resolvePending, goToPoi, pickText, finish } from './helpers.js';

const tick = (s) => E.step(s, 0.05, null);
const has = (s, text) => s.pending.choices.some((c) => c.text.includes(text));
const hours = (s) => s.day * 24 + s.tod;
const PIERS = ['ferry_again', 'hg_cross', 'jk_ferry'];

/** Pick a choice, and go on past what it says (to the next step, the card it hands over to, or the end). */
function go(s, text) {
  pickText(s, text);
  if (s.pending?.result) continueEvent(s);
}

/** A 金丹 over the river long since, the night of the blood moon behind; the ferryman has told who he is; 系統五級. */
function told(seed, { realm = 3 } = {}) {
  const s = fresh(seed);
  s.flags.opening_done = true;
  Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true, blood_night_done: true, ferry_told: true });
  Object.assign(s.player, { realm, stage: 0, hp: 9999 });
  s.vars.night = { day: 3600, phase: 4, place: 'qingshi', ink: 0, landed: {}, blocked: 0, cut: 0, eaten: 0, held: {}, done: true };
  s.vars.ferry = { clues: { pole: 100 }, told: 120 };
  s.sys.bound = true;
  s.sys.lv = 5;
  s.tod = 10;
  return s;
}

/** Up to a place until the card comes up (what waits there the first time comes first). */
function atPoi(s, poi, ids) {
  goToPoi(s, poi);
  resolvePending(s);
  for (let k = 0; k < 5 && !ids.includes(s.pending?.id); k++) {
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: poi });
  }
  assert.ok(ids.includes(s.pending?.id), `the card at ${poi}: ${s.pending?.id}`);
}

/** Over a way, now. */
function over(s, way) {
  s.world.cross = way;
  tick(s);
}

/** At his pier: 「帶我下歸墟」, 「最後一趟。」, 「走吧。」— and the night down. */
function goDownFrom(s, poi) {
  atPoi(s, poi, PIERS);
  assert.ok(has(s, '帶我下歸墟'), 'told: he will take you down');
  go(s, '帶我下歸墟');
  assert.equal(s.pending?.id, 'xu_last');
  pickText(s, '走吧');
  const text = s.pending.result.text;
  continueEvent(s);
  assert.equal(s.pending, null);
  const t0 = hours(s);
  tick(s);
  assert.equal(s.world.map, 'guixu');
  assert.equal(regionAt(s, s.world.x, s.world.y), 'gx_xudi', 'down at 墟底');
  assert.ok(hours(s) - t0 >= 11.9, 'a night on the way');
  return text;
}

/** On his boat at 墟底, up by the reef, and in at his pier. Returns the reef's words and the last. */
function upOnHisBoat(s) {
  atPoi(s, 'xd_boat', ['xd_boat']);
  go(s, '上船');
  assert.equal(s.pending?.id, 'xu_reef', 'he puts in at the reef further in');
  const reef = s.pending.text;
  pickText(s, '走吧');
  const last = s.pending.result;
  continueEvent(s);
  tick(s);
  return { reef, last };
}

test('墟底 on the map: a place of its own at the bottom of 歸墟, walled in rock, a slope down to where the silver water runs out; nothing flies there', () => {
  useMap('guixu');
  try {
    assert.ok(POCKETS.gx_xudi, 'a place down under the sea, like 沉城');
    assert.equal(THREAD.region, 'gx_xudi');
    assert.equal(NODES.gx_xudi.map, 'guixu');
    assert.equal(NODES.gx_xudi.kind, 'cave', 'no strangers wander there, no rumor sends you');
    for (const id of ['xd_boat', 'xd_up', 'xd_water', 'xd_end']) {
      const p = POI_BY_ID[id];
      assert.equal(regionIdAt(p.x, p.y), 'gx_xudi', `${id} in 墟底`);
      assert.ok(TERRAIN[terrainAt(p.x, p.y)].pass, `${id} on ground you stand on`);
      assert.ok(inDeep(p.x, p.y), `${id} in the dark past the rim`);
    }
    assert.ok(TERRAIN[terrainAt(...NODES.gx_xudi.at)].pass && TERRAIN[terrainAt(...POCKETS.gx_xudi.at)].pass);
    for (const [x, y] of XU_WATER) assert.equal(regionIdAt(x, y), 'gx_xudi', 'the water runs down its slope');
    // from 歸墟's rim there is no walking in (nor out): only the ways down
    const s = told(5101);
    s.world.map = 'guixu';
    E.placeAt(s, ...NODES.gx_rim.at);
    resolvePending(s);
    assert.equal(findPath(s, NODES.gx_rim.at[0], NODES.gx_rim.at[1], XU_BOAT[0], XU_BOAT[1]), null, 'no path from the rim down to it');
    assert.ok(XU_END[0] > XU_BOAT[0], 'down to the east');
  } finally {
    useMap('donghuang');
  }
});

test('墨色的你, how strong against you: a faint shadow at 墨 0–2, as strong as the 心魔 of 結嬰 at 9 and over; there only for a page with words and not yet settled', () => {
  assert.equal(INK_SELF_TOP, XINMO_EDGE, 'at its strongest, the 心魔 of 結嬰');
  assert.equal(inkSelfEdge(0), INK_SELF_FAINT);
  assert.equal(inkSelfEdge(2), INK_SELF_FAINT);
  assert.ok(INK_SELF_FAINT < 1, 'weaker than you');
  assert.equal(inkSelfEdge(9), INK_SELF_TOP);
  assert.equal(inkSelfEdge(30), INK_SELF_TOP);
  for (let k = 2; k < 12; k++) assert.ok(inkSelfEdge(k + 1) >= inkSelfEdge(k), 'the more ink, the stronger');
  const s = told(5102);
  assert.ok(!inkSelfThere(s), 'no words on the page: nothing has its shape');
  s.flags.page_first = true;
  s.vars.page = { ink: 4, lines: [], wake: true, marks: {} };
  assert.ok(inkSelfThere(s));
  endPage(s, 'keep');
  assert.ok(!inkSelfThere(s), 'settled: not there any more');
});

test('his last trip, from 白鶴渡: not till he has told you; 「最後一趟。」; a night down; his boat waits at 墟底; up by the reef where the old man sits — 「……那是我。」— and in at 白鶴渡; then he goes down no more', () => {
  const s = told(5103);
  try {
    // not told: no such choice
    s.flags.ferry_told = false;
    s.vars.ferry.told = null;
    atPoi(s, 'ferry_pier', PIERS);
    assert.ok(!has(s, '帶我下歸墟'), 'not before he has said who he is');
    pickText(s, '改天吧');
    finish(s);
    s.flags.ferry_told = true;
    s.vars.ferry.told = 120;
    // 「改天吧」: nothing
    atPoi(s, 'ferry_pier', PIERS);
    go(s, '帶我下歸墟');
    assert.equal(s.pending.id, 'xu_last');
    assert.match(s.pending.text, /最後一趟/);
    assert.match(s.pending.text, /不看你是什麼境界/);
    assert.match(s.pending.text, /還沒有字/, 'no words on your page: nothing down there has your shape');
    assert.match(s.pending.text, /凝成了形的……沒有/, '系統五級: it can tell');
    pickText(s, '改天吧');
    finish(s);
    tick(s);
    assert.equal(s.world.map, 'donghuang');
    assert.equal(xuOf(s), null);
    // 「走吧」
    const text = goDownFrom(s, 'ferry_pier');
    assert.match(text, /白鶴渡的老柳樹/);
    assert.match(text, /回來的時候/, 'past the reef without stopping');
    assert.equal(s.pending?.id, 'xd_arrive', 'the first time down: where you are');
    assert.match(s.pending.text, /天河的水，到這裡就流盡了/);
    assert.match(s.pending.text, /老頭子在這裡等你/);
    finish(s);
    assert.ok(xuDown(s) && boatWaits(s) && !xuKnows(s));
    assert.equal(xuOf(s).from, 'crane_ferry');
    assert.equal(s.nodes.gx_xudi.visited, true);
    // nothing flies down here
    assert.equal(E.takeOff(s, 'sword'), false);
    assert.match(E.liveOf(s).feed.at(-1).text, /飛不起來/);
    assert.ok(E.poiVisible(s, POI_BY_ID.xd_boat) && !E.poiVisible(s, POI_BY_ID.xd_up), 'his boat; no way up the water yet');
    // the water, the end of it
    atPoi(s, 'xd_water', ['xd_water']);
    assert.match(s.pending.text, /一碰到這水，就散了/);
    finish(s);
    atPoi(s, 'xd_end', ['xd_end']);
    assert.match(s.pending.text, /黑裡什麼也沒有/, 'no words on the page: nothing in the dark');
    finish(s);
    // up: the reef, and 白鶴渡
    const { reef, last } = upOnHisBoat(s);
    assert.match(reef, /袖口上繡著星/);
    assert.match(reef, /……那是我/, 'the system knows him');
    assert.match(last.text, /白鶴渡的棧橋/);
    assert.match(last.text, /老頭子還得擺渡/);
    assert.ok(last.chips.some((c) => /歸墟認得你了/.test(c.text)));
    assert.equal(s.world.map, 'donghuang');
    assert.ok(Math.hypot(s.world.x - CROSSINGS.heguidu.at[0], s.world.y - CROSSINGS.heguidu.at[1]) < 120, 'in at 白鶴渡');
    assert.ok(xuKnows(s) && !boatWaits(s));
    assert.equal(xuOf(s).reef, 1);
    // he goes down no more; he still ferries
    atPoi(s, 'ferry_pier', PIERS);
    assert.ok(!has(s, '帶我下歸墟'), 'that was his last trip down');
    assert.ok(has(s, '上船，過江'), 'the river is still his to keep');
    pickText(s, '改天吧');
    finish(s);
    const st = storiesOf(s).find((x) => x.id === 'gx_ferryman');
    assert.ok(st.steps.some((x) => /最後一趟/.test(x.label)));
    assert.match(st.end, /歸墟認得你了/);
  } finally {
    useMap('donghuang');
  }
});

test('after that, 歸墟 knows you: down from the rim\'s edge yourself (no boat waiting), and up the water on foot to the rim', () => {
  const s = told(5104);
  try {
    goDownFrom(s, 'ferry_pier');
    finish(s);
    upOnHisBoat(s);
    // back out to 歸墟一帶, to the rim
    over(s, 'crane_sea');
    finish(s);
    over(s, 'wh_far');
    finish(s);
    assert.equal(s.world.map, 'guixu');
    atPoi(s, 'gr_edge', ['gr_down']);
    assert.match(s.pending.text, /像台階/);
    go(s, '下去');
    finish(s);
    assert.equal(regionAt(s, s.world.x, s.world.y), 'gx_xudi');
    assert.equal(xuOf(s).trips, 2);
    assert.ok(!boatWaits(s) && !E.poiVisible(s, POI_BY_ID.xd_boat), 'no boat: you came down yourself');
    assert.ok(E.poiVisible(s, POI_BY_ID.xd_up));
    assert.equal(E.takeOff(s, 'sword'), false, 'no flying out');
    atPoi(s, 'xd_up', ['xd_up']);
    go(s, '往上走');
    finish(s);
    assert.equal(regionAt(s, s.world.x, s.world.y), 'gx_rim', 'up on the rim');
    assert.equal(s.world.map, 'guixu');
  } finally {
    useMap('donghuang');
  }
});

test('from 鶴歸渡 and from 江口: down the same night, and in again at the pier you boarded at; his boat goes back without you if you walk up', () => {
  for (const [seed, poi, way, pier] of [[5105, 'hg_pier', 'crane_ferry', 'heguidu'], [5106, 'jk_pier', 'crane_sea', 'jiangkou']]) {
    const s = told(seed);
    try {
      over(s, way);
      finish(s);
      const text = goDownFrom(s, poi);
      assert.match(text, pier === 'heguidu' ? /鶴歸渡的那塊碑/ : /江口的燈火/);
      finish(s);
      assert.equal(xuOf(s).from, pier);
      const { last } = upOnHisBoat(s);
      assert.match(last.text, pier === 'heguidu' ? /鶴歸渡的棧橋/ : /江口蘆葦邊/);
      assert.equal(s.world.map, pier === 'heguidu' ? 'zhongzhou' : 'wuhai');
      assert.ok(Math.hypot(s.world.x - NODES[pier].at[0], s.world.y - NODES[pier].at[1]) < 400, `in at ${pier}`);
    } finally {
      useMap('donghuang');
    }
  }
  // down on his boat a second time? no — but one who walks up leaves him to go back alone
  const s = told(5107);
  try {
    goDownFrom(s, 'ferry_pier');
    finish(s);
    s.vars.xu.up = s.day; // as if 歸墟 knew you already (a way up the water)
    atPoi(s, 'xd_up', ['xd_up']);
    pickText(s, '往上走');
    assert.match(s.pending.result.text, /撐著船，順著那條水往上走了/);
    finish(s);
    assert.ok(!boatWaits(s));
    assert.equal(regionAt(s, s.world.x, s.world.y), 'gx_rim');
  } finally {
    useMap('donghuang');
  }
});

test('away from 墟底 another way (a 歸元符 to 鯨落): the trip not walked to its end, he takes you down again — 「上回那一趟，你沒走完。」', () => {
  const s = told(5108);
  try {
    goDownFrom(s, 'ferry_pier');
    finish(s);
    const town = E.returnTo(s, ['jingluo']);
    assert.equal(town, 'jingluo');
    finish(s);
    assert.ok(xuDown(s) && !xuKnows(s));
    // home on the bone ship, and to his pier on 東荒
    over(s, 'jingluo');
    finish(s);
    over(s, 'jiangkou');
    finish(s);
    assert.equal(s.world.map, 'donghuang');
    atPoi(s, 'ferry_pier', PIERS);
    go(s, '帶我下歸墟');
    assert.match(s.pending.text, /上回那一趟，你沒走完/);
    pickText(s, '走吧');
    finish(s);
    tick(s);
    assert.equal(regionAt(s, s.world.x, s.world.y), 'gx_xudi');
    assert.equal(xuOf(s).trips, 2);
    assert.ok(boatWaits(s));
  } finally {
    useMap('donghuang');
  }
});

test('系統五級 tells how strong what is down there is, by the ink on your page: a shadow you can beat; one as strong as you; one it would not have you meet; below 五級 nothing', () => {
  const at = (ink, lv = 5) => {
    const s = told(5109);
    s.sys.lv = lv;
    s.flags.page_first = true;
    s.vars.page = { ink, lines: [], wake: true, marks: {} };
    atPoi(s, 'ferry_pier', PIERS);
    go(s, '帶我下歸墟');
    const text = s.pending.text;
    pickText(s, '改天吧');
    finish(s);
    return text;
  };
  assert.match(at(1), /六成。本系統判斷：宿主打得過/);
  assert.match(at(1), /你那一頁上寫了些什麼/);
  assert.match(at(5), /一倍半/);
  assert.match(at(9), /兩倍半。本系統建議宿主：……本系統不建議/);
  assert.doesNotMatch(at(9, 4), /叮——/, 'below 五級: it cannot tell');
  // settled already: nothing of yours down there
  const s = told(5110);
  s.flags.page_first = true;
  s.vars.page = { ink: 5, lines: [], wake: true, marks: {} };
  endPage(s, 'wash');
  atPoi(s, 'ferry_pier', PIERS);
  go(s, '帶我下歸墟');
  assert.match(s.pending.text, /底下已經沒有你的樣子/);
  assert.doesNotMatch(s.pending.text, /叮——/);
});

test('a 2.2 save (told, never down): it loads with 墟底 among its places, unknown; his piers offer the trip; the 2.2 thread stays closed until you go', () => {
  const s0 = told(5111);
  const raw = JSON.parse(serialize(s0));
  delete raw.nodes.gx_xudi;
  delete raw.vars.xu;
  const s = parseSave(JSON.stringify(raw));
  assert.deepEqual(s.nodes.gx_xudi, { known: false, visited: false, explore: 0 });
  assert.equal(xuOf(s), null);
  const st = storiesOf(s).find((x) => x.id === 'gx_ferryman');
  assert.ok(st.done);
  assert.match(st.end, /等你準備好了/);
  try {
    atPoi(s, 'ferry_pier', PIERS);
    assert.ok(has(s, '帶我下歸墟'));
    pickText(s, '改天吧');
    finish(s);
    // and down, saved there, loaded again: the boat still waits
    goDownFrom(s, 'ferry_pier');
    finish(s);
    const back = parseSave(serialize(s));
    assert.ok(boatWaits(back) && xuDown(back));
    assert.equal(back.world.map, 'guixu');
  } finally {
    useMap('donghuang');
  }
});

test('墟底 is out of the way of what goes on above: the map page has no way to it, and the region is in the dark past the rim', () => {
  for (const k of ['xu_down_crane', 'xu_down_hg', 'xu_down_jk', 'xu_up_crane', 'xu_up_hg', 'xu_up_jk']) {
    assert.equal(CROSSINGS[k].show(), false, `${k}: only he goes that way`);
    assert.equal(CROSSINGS[k].hours, 12, 'a night');
  }
  useMap('guixu');
  try {
    assert.ok(inDeep(...CROSSINGS.xu_down_crane.at) && DEEP);
  } finally {
    useMap('donghuang');
  }
});

/** Out on the sea with the second chapter done, 望潮城's own business seen to, and the first line on your page. */
function atSeaWithPage(seed) {
  const s = told(seed, { realm: 4 });
  Object.assign(s.flags, {
    finger_done: true, wuhai_crossed: true, page_first: true, sea_sleep: true,
    chaoniang_met: true, dengsou_met: true, jk_paper_seen: true, dengsou_ink: true,
  });
  s.nodes.wangchao = { ...(s.nodes.wangchao || {}), known: true, visited: true };
  openPage(s);
  s.vars.page.ink = 3;
  s.vars.ferry = { clues: {}, told: null };
  over(s, 'crane_sea');
  finish(s);
  assert.equal(s.world.map, 'wuhai');
  return s;
}

test('the goal line of 第三章: the red cloth, the old ferryman, his last trip; at 墟底 what to do there, and up; down again if it is not settled; nothing more once it is', () => {
  const s = atSeaWithPage(5501);
  const key = () => nextGoal(s)?.key;
  try {
    s.nodes.longwang = { ...(s.nodes.longwang || {}), known: true };
    assert.equal(key(), 'xu:cloth', 'nothing yet that points to him: where there is something to see');
    s.vars.ferry.clues.statue = s.day;
    assert.equal(key(), 'xu:who', 'one thing seen: ask him');
    s.vars.ferry.told = s.day;
    assert.equal(key(), 'xu:last');
    assert.match(nextGoal(s).text, /帶我下歸墟/);
    goDownFrom(s, 'jk_pier');
    finish(s);
    assert.equal(key(), 'xu:ink');
    assert.match(nextGoal(s).why, /退到船邊/);
    // up again with nothing settled, and out at the rim: down again yourself
    upOnHisBoat(s);
    finish(s);
    assert.ok(xuKnows(s));
    assert.equal(key(), 'xu:again');
    over(s, 'wh_far');
    finish(s);
    assert.equal(s.world.map, 'guixu');
    assert.equal(key(), 'xu:again', 'out on its sea: before what else there is to see there');
    atPoi(s, 'gr_edge', ['gr_down']);
    go(s, '下去');
    finish(s);
    assert.match(nextGoal(s).why, /坡頂往上流的水邊/, 'no boat this time');
    // it beaten: how it is to be settled (with the finger on you, a line of your own as well)
    inkSelfBeaten(s);
    assert.equal(key(), 'xu:settle');
    assert.doesNotMatch(nextGoal(s).why, /手指/);
    s.flags.finger_taken = true;
    s.player.items.yuzhi = 1;
    assert.match(nextGoal(s).why, /那根手指蘸墨/);
    washPage(s);
    assert.equal(key(), 'xu:up');
    assert.match(nextGoal(s).why, /那根手指還在你身上/);
    throwFinger(s);
    assert.doesNotMatch(nextGoal(s).why, /手指/);
    atPoi(s, 'xd_up', ['xd_up']);
    go(s, '往上走');
    finish(s);
    assert.equal(regionAt(s, s.world.x, s.world.y), 'gx_rim');
    assert.ok(!/^xu:/.test(key()), `settled, and up: ${key()}`);
  } finally {
    useMap('donghuang');
  }
});

test('墟底 with nothing on your page: the goal line sends you up; the story says where the first line comes', () => {
  const s = told(5502);
  try {
    Object.assign(s.flags, { finger_done: true, wuhai_crossed: true });
    over(s, 'crane_sea');
    finish(s);
    goDownFrom(s, 'jk_pier');
    finish(s);
    assert.ok(!s.flags.page_first);
    assert.equal(nextGoal(s)?.key, 'xu:bare');
    s.nodes.wangchao = { ...(s.nodes.wangchao || {}), known: true, visited: true };
    assert.match(storiesOf(s).find((x) => x.id === 'main3').next, /在陸上待些日子，它會寫下第一筆/);
  } finally {
    useMap('donghuang');
  }
});

test('歸墟一帶 has a goal line of its own: never 南嶺\'s business (as it had been); 鯨落, its 拾骨人, the stair at low tide, the full moon\'s street', () => {
  const s = told(5503);
  try {
    Object.assign(s.flags, { finger_done: true, wuhai_crossed: true, gu_task: true, zhai_met: true });
    over(s, 'crane_sea');
    finish(s);
    over(s, 'wh_far');
    finish(s);
    assert.equal(s.world.map, 'guixu');
    const key = () => nextGoal(s)?.key;
    delete s.nodes.jingluo?.visited;
    assert.equal(key(), 'gx:jingluo');
    s.nodes.jingluo = { known: true, visited: true };
    assert.equal(key(), 'gx:shigu');
    s.flags.shigu_met = true;
    s.nodes.gx_shizhu = { known: true, visited: true };
    assert.equal(key(), 'gx:chen');
    s.flags.cc_been = true;
    s.flags.shigu_haishi = true;
    assert.equal(key(), 'gx:haishi');
    s.flags.hs_seen = true;
    assert.ok(!/^(gx|nl):/.test(key()), `none left: ${key()}`);
  } finally {
    useMap('donghuang');
  }
});
