// 無盡海・歸墟一帶's places, its people and what they keep (2.2「擺渡人」, docs/2.2擺渡人做法.md 一・4;
// content/events/guixu_places.js): the 拾骨人 and his stall at 鯨落 (and the sea's standing, which the sea's shops
// now price by); the walking trees of 浮島; 鰲背島's spring and, on a 靈潮 day, its mouth (a second 龍涎); 沉城's
// pictures, its lord's notes and 溯流訣; 海市 on the night of the full moon — true goods and false, the stall of
// names, the 海市之主 and his likenesses — and 燈叟's name, brought back to him.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { NODES, nodeQi } from '../src/world/map.js';
import { useMap } from '../src/world/atlas.js';
import { POI_BY_ID, NPC_SPOTS } from '../src/world/places.js';
import { skySigns, inTide } from '../src/world/weather.js';
import { startEvent, choose, continueEvent, endRealFight } from '../src/core/events.js';
import { priceOf } from '../src/core/actions.js';
import { techMult } from '../src/core/cultivation.js';
import { SHOPS, ITEMS } from '../src/content/items.js';
import { TECHS } from '../src/content/techniques.js';
import { FOES } from '../src/content/foes.js';
import { ANNALS } from '../src/content/annals.js';
import { STORIES } from '../src/content/stories.js';
import { BEAST_NOTES, NOT_IN_BOOK } from '../src/content/codex.js';
import { AOBEI_SPRING } from '../src/world/maps/guixu.js';
import { hsOffers, HS_GOODS, HS_OFFERS, NAME_PRICE, marketNight, SHIGU_WORK_EVERY, aobeiOpens } from '../src/content/events/guixu_places.js';
import { fresh, resolvePending, goToPoi, pickText, finish, MEADOW } from './helpers.js';
import { spokenOf } from './heirkit.js';

const DT = 1 / 30;
/** The world takes a step (a way over, taken, is gone over on the next one). */
const tick = (s) => E.step(s, 0.05, null);
const has = (s, text) => s.pending.choices.some((c) => c.text.includes(text));

/** Of a realm and stage, done with the second chapter, flown the long way over to 歸墟一帶 (system at 五級). */
function atGuixu(seed, realm = 4, stage = 0) {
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
  s.vars.dao = spokenOf();
  s.tod = 10;
  s.world.cross = 'wh_far';
  tick(s);
  finish(s);
  assert.equal(s.world.map, 'guixu');
  return s;
}

/** See to a person at their spot, until their talk comes up. */
function visitNpc(s, id, region) {
  E.placeAt(s, ...NPC_SPOTS[id][region]);
  resolvePending(s);
  E.interact(s, { kind: 'npc', id });
  if (s.pending && !s.pending.id) {
    resolvePending(s);
    E.interact(s, { kind: 'npc', id });
  }
  assert.equal(s.pending?.id, `${id}_talk`);
}

/** Pick a choice and see it through (never the first choice that happens to be up: that might buy, or fight). */
function pickOut(s, text) {
  pickText(s, text);
  finish(s);
}

/** Pick a choice, and go on past what it says (to the next step, or the end). */
function go(s, text) {
  pickText(s, text);
  if (s.pending?.result) continueEvent(s);
}

/** The first day from `from` on that is a 靈潮 day. */
function tideDay(from) {
  let d = from;
  while (!inTide(d)) d++;
  return d;
}

test('鯨落: the 拾骨人 — who he is, what he knows (鰲背島, 海市), three days\' work a month for the sea\'s standing; his stall, and the sea\'s shops priced by that standing', () => {
  const s = atGuixu(2301);
  try {
    assert.ok(NODES.jingluo && s.npcs.shigu, 'he is one of the named');
    s.tod = 9;
    visitNpc(s, 'shigu', 'jingluo');
    pickText(s, '怎麼稱呼');
    assert.match(s.pending.result.text, /上官家/);
    finish(s);
    assert.ok(s.flags.shigu_met && s.npcs.shigu.met);
    visitNpc(s, 'shigu', 'jingluo');
    pickText(s, '鰲背島');
    assert.match(s.pending.result.text, /靈潮那三天/);
    finish(s);
    assert.ok(s.nodes.aobei.known);
    visitNpc(s, 'shigu', 'jingluo');
    pickText(s, '西南邊的海上有燈');
    finish(s);
    assert.ok(s.flags.shigu_haishi && s.nodes.gx_haishi.known);
    // a month's work: three days, the sea's word of you; not again within the month
    const sea = s.rep?.sea || 0;
    const day = s.day;
    visitNpc(s, 'shigu', 'jingluo');
    pickText(s, '有活嗎');
    finish(s);
    assert.ok(s.day >= day + 3);
    assert.equal(s.rep.sea, sea + 4);
    s.tod = 9;
    visitNpc(s, 'shigu', 'jingluo');
    assert.ok(!has(s, '有活嗎'), 'not again so soon');
    finish(s);
    s.day += SHIGU_WORK_EVERY;
    s.tod = 9;
    visitNpc(s, 'shigu', 'jingluo');
    assert.ok(has(s, '有活嗎'), 'a month on, again');
    finish(s);
    // his stall: bone and sea-iron; the armour he makes of them; the smith's fork
    assert.ok(SHOPS.jingluo.stock.includes('jinggu') && SHOPS.jingluo.stock.includes('haitie'));
    assert.deepEqual(SHOPS.jingluo.recipes, ['jinggu_armor']);
    assert.ok(SHOPS.wangchao_smith.recipes.includes('haitie_cha'));
    for (const id of ['jinggu_armor', 'haitie_cha']) for (const m of Object.keys(ITEMS[id].craft.items)) assert.ok(ITEMS[m], `${id} takes ${m}`);
    s.tod = 12;
    goToPoi(s, 'jl_stall');
    resolvePending(s);
    Object.assign(s.rep, { sea: 0, market: 0 });
    assert.equal(priceOf(s, 'jinggu'), 160);
    s.rep.sea = 70;
    assert.equal(priceOf(s, 'jinggu'), Math.round(160 * 0.9), 'the sea\'s standing');
    s.rep.sea = 140;
    assert.equal(priceOf(s, 'jinggu'), Math.round(160 * 0.85));
    Object.assign(s.rep, { sea: 0, market: 140 });
    assert.equal(priceOf(s, 'jinggu'), Math.round(160 * 0.85), 'or the 坊市\'s, whichever does you more good');
    Object.assign(s.rep, { sea: -30, market: 0 });
    assert.equal(priceOf(s, 'jinggu'), Math.round(160 * 1.1), 'turned away from: a tenth more');
  } finally {
    useMap('donghuang');
  }
});

test('浮島 and 鰲背島: the one tree that does not walk gives its heart once; the spring heals once a day and thickens the 靈氣 about it', () => {
  const s = fresh(2302);
  startEvent(s, 'fd_stump');
  pickText(s, '樹心取出來');
  finish(s);
  assert.equal(s.player.items.lingmu, 2);
  startEvent(s, 'fd_stump');
  assert.ok(!has(s, '樹心取出來'), 'once');
  finish(s);
  s.player.injury = 1;
  s.player.injuryDays = 10;
  startEvent(s, 'ab_spring');
  pickText(s, '泡一會兒');
  finish(s);
  assert.equal(s.player.injury, 0, 'the wound eased');
  startEvent(s, 'ab_spring');
  assert.ok(!has(s, '泡一會兒'), 'once a day');
  finish(s);
  // the 靈氣 by the spring, on the map
  const t = atGuixu(2303);
  try {
    E.placeAt(t, ...AOBEI_SPRING.at);
    resolvePending(t);
    assert.equal(t.player.loc, 'aobei');
    assert.ok(Math.abs(nodeQi(t, 'aobei') - (NODES.aobei.qi + AOBEI_SPRING.qi)) < 1e-9, 'by the spring');
    E.placeAt(t, POI_BY_ID.ab_head.x - 40, POI_BY_ID.ab_head.y);
    resolvePending(t);
    assert.ok(Math.abs(nodeQi(t, 'aobei') - NODES.aobei.qi) < 1e-9, 'away from it');
  } finally {
    useMap('donghuang');
  }
});

test('鰲背島\'s head: on a 靈潮 day it opens its mouth for one at 金丹 — a second 龍涎; none before 金丹, none on another day, and once turned from, not again this tide', () => {
  const s = fresh(2304);
  Object.assign(s.player, { realm: 2, stage: 3 });
  s.day = tideDay(s.day + 1);
  startEvent(s, 'ab_head');
  assert.ok(!has(s, '接下來'), 'not for one short of 金丹');
  assert.match(s.pending.text, /沒有張嘴/);
  finish(s);
  s.player.realm = 3;
  s.day += 30;
  assert.ok(!inTide(s.day));
  startEvent(s, 'ab_head');
  assert.ok(!has(s, '接下來'), 'not on another day');
  finish(s);
  // turned from: not again this tide; the next, again
  s.day = tideDay(s.day);
  startEvent(s, 'ab_head');
  pickText(s, '不碰');
  finish(s);
  assert.ok(!aobeiOpens(s));
  s.day = tideDay(s.day + 10);
  assert.ok(aobeiOpens(s), 'the next 靈潮');
  s.flags.lw_longxian = true;
  startEvent(s, 'ab_head');
  assert.match(s.pending.text, /龍王廟的神像/, 'the god under the red cloth: this');
  pickText(s, '接下來');
  finish(s);
  assert.equal(s.player.items.longxian, 1);
  assert.ok(s.flags.ab_longxian);
  startEvent(s, 'ab_head');
  assert.ok(!has(s, '接下來'), 'once');
  assert.match(s.pending.text, /乾乾淨淨/);
  finish(s);
  assert.equal(STORIES.find((x) => x.id === 'gx_aobei').end(s), '龍王廟那尊披著紅布的神像，刻的是牠。');
});

test('沉城: its pictures, its lord\'s notes (into the 史冊), and 溯流訣 at the city\'s end — learned at any realm, at its full only from 元嬰後期', () => {
  const s = fresh(2305);
  Object.assign(s.player, { realm: 3, stage: 1 });
  const insight = s.player.insight || 0;
  startEvent(s, 'cc_mural');
  assert.match(s.pending.text, /撐篙的人/);
  pickText(s, '看完了');
  finish(s);
  assert.ok(s.flags.cc_mural_seen);
  startEvent(s, 'cc_notes');
  go(s, '讀下去');
  assert.equal(s.pending.step, 'read');
  assert.match(s.pending.text, /城在沉。我們在往上走/);
  finish(s);
  assert.ok(s.flags.cc_notes_read);
  assert.ok(ANNALS.find((a) => a.id === 'chencheng').got(s), 'in the 史冊');
  if ('insight' in s.player) assert.ok(s.player.insight > insight);
  // 溯流訣: seven days at the wall
  const day = s.day;
  startEvent(s, 'cc_deep');
  pickText(s, '一個字一個字讀完');
  assert.match(s.pending.result.text, /流不過去/, 'short of its realm: it says so');
  finish(s);
  assert.ok(s.day >= day + 7);
  assert.ok(s.player.techs.includes('suliu'));
  const T = TECHS.suliu;
  assert.equal(techMult(s.player, T), T.under, 'short of 元嬰後期: the lesser share');
  Object.assign(s.player, { realm: 4, stage: 2 });
  assert.equal(techMult(s.player, T), T.mult, 'at 元嬰後期: all of it');
  assert.ok(!T.element, 'any 靈根 will do');
  startEvent(s, 'cc_deep');
  assert.ok(!has(s, '讀完'), 'read once');
  finish(s);
  assert.equal(STORIES.find((x) => x.id === 'gx_chencheng').end(s), '水往下，他們往上。');
});

test('海市: only on the night of the full moon — tonight\'s goods the same however often you look; some false (a handful of sea), named so by the system at 五級; its 龍涎 never true', () => {
  const s = atGuixu(2306);
  try {
    let full = s.day + 1;
    while (!skySigns(s, full).includes('fullmoon')) full++;
    s.day = full + 5;
    s.tod = 22;
    assert.equal(E.poiVisible(s, POI_BY_ID.hs_stalls), false, 'not its night: under the sea');
    assert.equal(E.poiVisible(s, POI_BY_ID.hs_names), false);
    s.day = full;
    assert.ok(E.poiVisible(s, POI_BY_ID.hs_stalls), 'its night');
    assert.ok(E.poiVisible(s, POI_BY_ID.hs_names));
    // the small hours are the night before's
    s.tod = 2;
    s.day = full + 1;
    assert.equal(marketNight(s), full);
  } finally {
    useMap('donghuang');
  }
  // the goods: four, the same on a second look, never a true 龍涎
  const t = fresh(2307);
  t.tod = 22;
  for (let d = 0; d < 400; d++) {
    t.day = d;
    const o = hsOffers(t);
    assert.equal(o.length, HS_OFFERS);
    assert.equal(new Set(o.map((x) => x.id)).size, HS_OFFERS);
    assert.deepEqual(hsOffers(t), o);
    for (const x of o) {
      assert.ok(ITEMS[x.id]);
      if (x.id === 'longxian') assert.ok(x.fake, 'the dearest thing on the street is never true');
    }
  }
  assert.ok(HS_GOODS.every(([id]) => ITEMS[id]));
  // a night with something true and something false on it
  let d = 0;
  for (; d < 400; d++) {
    t.day = d;
    const o = hsOffers(t);
    if (o.some((x) => x.fake) && o.some((x) => !x.fake)) break;
  }
  t.day = d;
  const o = hsOffers(t);
  t.player.ls = 99999;
  t.sys.bound = true;
  t.sys.lv = 5;
  startEvent(t, 'hs_stall');
  for (const x of o) {
    const c = t.pending.choices.find((y) => y.text.includes(`買下${ITEMS[x.id].name}`));
    assert.ok(c);
    assert.equal(/此物為假/.test(c.text), x.fake, 'the system names the false');
  }
  pickOut(t, '走開');
  t.sys.lv = 3;
  startEvent(t, 'hs_stall');
  assert.ok(!t.pending.choices.some((c) => /此物為假/.test(c.text)), 'short of 五級, it cannot tell');
  for (const x of o) {
    const before = t.player.items[x.id] || 0;
    const ls = t.player.ls;
    if (!t.pending || t.pending.result) {
      finish(t);
      startEvent(t, 'hs_stall');
    }
    pickText(t, `買下${ITEMS[x.id].name}`);
    assert.equal(t.player.ls, ls - x.cost);
    assert.equal(t.player.items[x.id] || 0, before + (x.fake ? 0 : 1), x.fake ? 'a handful of sea' : 'true');
    assert.match(t.pending.result.text, x.fake ? /一捧海水/ : /是真的/);
    finish(t);
    startEvent(t, 'hs_stall');
  }
  assert.ok(!t.pending.choices.some((c) => c.text.includes('買下')), 'each once a night');
  assert.ok(t.flags.hs_fooled);
  finish(t);
  t.day += 30;
  startEvent(t, 'hs_stall');
  assert.ok(t.pending.choices.some((c) => c.text.includes('買下')), 'another night, other goods');
  pickOut(t, '走開');
});

test('the stall of names: 燈叟\'s name — bought, or taken off the 海市之主; brought to 燈叟, kept, given back to the sea, or (a friend of his) read', () => {
  const s = fresh(2308);
  startEvent(s, 'hs_names');
  assert.ok(!has(s, '燈塔底下'), 'not before you know him');
  finish(s);
  s.flags.dengsou_met = true;
  s.player.ls = 100;
  startEvent(s, 'hs_names');
  go(s, '燈塔底下');
  assert.equal(s.pending.step, 'found');
  assert.ok(s.pending.choices.find((c) => c.text.includes('買下來')).disabled, `${NAME_PRICE} 靈石`);
  pickOut(s, '再想想');
  s.player.ls = NAME_PRICE + 50;
  startEvent(s, 'hs_names');
  go(s, '燈塔底下');
  pickText(s, '買下來');
  finish(s);
  assert.equal(s.player.ls, 50);
  assert.equal(s.player.items.dengsou_name, 1);
  startEvent(s, 'hs_names');
  assert.ok(!has(s, '燈塔底下'), 'found');
  finish(s);
  // brought to him: kept for him (the shell stays with you)
  startEvent(s, 'dengsou_talk');
  go(s, '找到了一個名字');
  assert.equal(s.pending.id, 'dengsou_name');
  assert.ok(!has(s, '看一眼'), 'not one he does not trust so far');
  pickText(s, '替你收著');
  finish(s);
  assert.ok(s.flags.dengsou_name_done && s.flags.dengsou_name_kept);
  assert.equal(s.player.items.dengsou_name, 1);
  startEvent(s, 'dengsou_talk');
  assert.ok(!has(s, '找到了一個名字'), 'done with');
  finish(s);
  // given back to the sea
  const t = fresh(2309);
  Object.assign(t.flags, { dengsou_met: true });
  t.player.items.dengsou_name = 1;
  startEvent(t, 'dengsou_talk');
  go(t, '找到了一個名字');
  pickText(t, '回海裡去');
  finish(t);
  assert.ok(!t.player.items.dengsou_name);
  assert.ok(t.flags.dengsou_name_sea && t.flags.dengsou_name_done);
  // read, by a friend's asking
  const u = fresh(2310);
  Object.assign(u.flags, { dengsou_met: true });
  u.npcs.deng_sou.met = true;
  u.npcs.deng_sou.favor = 30;
  u.player.items.dengsou_name = 1;
  startEvent(u, 'dengsou_talk');
  go(u, '找到了一個名字');
  go(u, '看一眼');
  assert.equal(u.pending.step, 'read');
  assert.match(u.pending.text, /我記得了/);
  finish(u);
  assert.ok(u.flags.dengsou_name_read && !u.player.items.dengsou_name);
  assert.ok(u.npcs.deng_sou.favor > 30);
  assert.match(STORIES.find((x) => x.id === 'wh_dengsou').end(u), /燈座底下/);
});

test('海市之主: as strong as an 元嬰 at the least; his likenesses — struck by your hand, one goes up in smoke and takes some of your 靈力 (the system at 五級 names them); beaten, the name is yours', () => {
  const s = fresh(2311);
  Object.assign(s.player, { realm: 2, stage: 3, weapon: 'chaidao', arts: [], tech: null, injury: 0 });
  E.placeAt(s, ...MEADOW);
  resolvePending(s);
  s.tod = 14;
  s.flags.dengsou_met = true;
  s.sys.bound = true;
  s.sys.lv = 5;
  startEvent(s, 'hs_names');
  go(s, '燈塔底下');
  go(s, '台子上那位');
  assert.equal(s.pending.step, 'lord');
  choose(s, s.pending.choices.find((c) => c.fight).i);
  assert.ok(s.rtFight.diff >= 1100, 'an 元嬰\'s first steps at the least');
  E.step(s, DT, null);
  const lord = CB.beastsInWorld(s, 2000).find((b) => b.K.boss);
  assert.ok(lord && lord.kind === 'haishi_zhu' && CB.inCombat(s));
  // he puts his likenesses about you
  const w = s.world;
  const d = Math.hypot(w.x - lord.x, w.y - lord.y) || 1;
  Object.assign(lord, { state: 'windup', st: 0, move: 'hs_mirage', wind: 0.15, moving: false, aim: [(w.x - lord.x) / d, (w.y - lord.y) / d], from: [lord.x, lord.y], combo: 0, kb: null });
  for (let t = 0; t < 0.4 && !s.pending; t += DT) E.step(s, DT, null);
  const fakes = CB.beastsInWorld(s, 2000).filter((b) => b.summon && b.K.fake);
  assert.equal(fakes.length, 2);
  assert.ok(fakes.every((b) => b.name === '海市之主・假'), 'the system names them');
  // strike one: smoke, and your 靈力 with it
  const me = CB.hero(s);
  const fake = fakes[0];
  E.placeAt(s, fake.x + 30, fake.y);
  me.mp = me.maxMp;
  E.takeFeed(s);
  for (let t = 0; t < 4 && fake.hp > 0 && !s.pending; t += DT) {
    CB.strikeAt(s, fake.uid);
    me.hp = me.cap;
    E.step(s, DT, null);
  }
  assert.ok(fake.hp <= 0, 'gone up in smoke');
  assert.ok(me.maxMp - me.mp >= Math.round(me.maxMp * CB.FAKE_DRAIN) - 2, 'some of your 靈力 with it');
  assert.ok(E.takeFeed(s).some((f) => /打中的是假的/.test(f.text)));
  // won: the name, the sea's word of it
  const sea = s.rep?.sea || 0;
  endRealFight(s, 'won');
  finish(s);
  assert.equal(s.player.items.dengsou_name, 1);
  assert.ok(s.flags.hs_lord_beaten);
  assert.equal(s.rep.sea, sea + 10);
  // without the system so far, no telling which
  const t = fresh(2312);
  E.placeAt(t, ...MEADOW);
  resolvePending(t);
  t.flags.dengsou_met = true;
  startEvent(t, 'hs_names');
  go(t, '燈塔底下');
  go(t, '台子上那位');
  choose(t, t.pending.choices.find((c) => c.fight).i);
  E.step(t, DT, null);
  const lord2 = CB.beastsInWorld(t, 2000).find((b) => b.K.boss);
  const w2 = t.world;
  Object.assign(lord2, { state: 'windup', st: 0, move: 'hs_mirage', wind: 0.15, moving: false, aim: [1, 0], from: [lord2.x, lord2.y], combo: 0, kb: null });
  for (let k = 0; k < 12 && !t.pending; k++) E.step(t, DT, null);
  const f2 = CB.beastsInWorld(t, 2000).filter((b) => b.summon && b.K.fake);
  assert.ok(f2.length && f2.every((b) => b.name === '海市之主'), `${w2.x}`);
  endRealFight(t, 'lost');
  finish(t);
});

test('in the book: the 海市之主 has his note (his likenesses never alone); the map\'s threads on the story page; old saves take the new places as they are', () => {
  assert.ok(BEAST_NOTES.haishi_zhu?.note);
  assert.ok(NOT_IN_BOOK.has('haishi_ying'));
  assert.ok(FOES.haishi_ying.fake && !FOES.haishi_zhu.fake);
  for (const id of ['gx_shigu', 'gx_fudao', 'gx_aobei', 'gx_chencheng', 'gx_haishi']) assert.ok(STORIES.find((x) => x.id === id), id);
  const s = fresh(2313);
  for (const x of STORIES.filter((y) => y.id.startsWith('gx_'))) assert.ok(!x.start(s), `${x.id} not before you are there`);
  assert.ok(s.npcs.shigu, 'the 拾骨人 is in a new life too');
});
