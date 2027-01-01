// (3.1) 化凡 (docs/3.1重抄做法.md 五): from 金丹 on you may ask to be kept on in one of five shops of 東荒 — the bean curd stall,
// 回春堂, the ferry, the teahouse, 百煉坊 — and live there a season at a time as anybody would: no 靈力, no 修為. A season is one
// small thing; once in every shop something is not small. What you did there is remembered, and what it comes to is 「人間」.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as A from '../src/core/actions.js';
import { useMap } from '../src/world/atlas.js';
import { choose, continueEvent, resolve } from '../src/core/events.js';
import { advance, newReport } from '../src/core/time.js';
import { cnCount, cnWhole, dateOf, dayAt } from '../src/core/calendar.js';
import { migrate, serialize } from '../src/core/save.js';
import { schedule } from '../src/core/schedule.js';
import { EVENTS, EVENT_LIST } from '../src/content/index.js';
import { ITEMS } from '../src/content/items.js';
import { RECIPES } from '../src/content/crafts.js';
import { zoneOf } from '../src/world/crafts.js';
import { mapOf } from '../src/world/map.js';
import { POI_BY_ID } from '../src/world/places.js';
import { extraNow, EXTRAS } from '../src/world/people.js';
import { collides, isReachable, nearestOpen, regionIdAt } from '../src/world/terrain.js';
import { speakerOf } from '../src/world/speakers.js';
import { heroLook } from '../src/art/wardrobe.js';
import { breakupDays } from '../src/world/copies.js';
import { jiaziDay } from '../src/world/ferryman.js';
import { nightDay } from '../src/world/night.js';
import { livesOf } from '../src/world/lives.js';
import { CRAFTS, STALLS, atWork, craftsOf, hasCraft, keeper, mayStay, perilOf, seasonsAt, seasonsIn } from '../src/world/fan.js';
import { NOT_HERE, fanWants } from '../src/world/mortal.js';
import { late, nightOver, put, world } from './heirkit.js';
import { fresh, pickText } from './helpers.js';

const YEAR = 360;
const SEASON = 90;
const SHOPS = ['tofu', 'yao', 'du', 'cha', 'tie'];

/** A life in years when nobody is due to go and nothing is copied: 三千一百二十三年, the third month. */
function life({ day = dayAt(111, 3, 10), realm = 4, gender = '男', attrs = 10 } = {}) {
  const s = world(Math.floor(day / YEAR), { gen: 1 });
  Object.assign(s, { day, tod: 10, sched: [], rumors: [], log: [] });
  Object.assign(s.sys, { bound: true, lv: 4 });
  Object.assign(s.player, { realm, gender, attrs: { gengu: attrs, wuxing: attrs, xinxing: attrs, jiyuan: attrs }, mind: 50 });
  Object.assign(s.vars, {
    copy: { ring: 'passed', woke: true }, hujie: { day: dayAt(100, 9, 9), end: 'none', how: 'torn' }, jiazi: { woke: 1, before: 1, after: 1 },
  });
  pageSettled(s);
  // (錢半仙's last book, taken off the teahouse's table long ago)
  s.seen.yr_banxian_book = { n: 1, last: dayAt(20) };
  s.vars.lives = { since: 0, next: s.day + 90 * YEAR, quiet: s.day + 90 * YEAR, now: null, gone: {}, bye: {}, keep: {}, letters: [], log: [], kin: {}, past: [] };
  return s;
}
const clear = (s) => Object.assign(s, { pending: null, queue: [], rtFight: null });
/** Your own page looked at, and settled (or the first word of it would come in the middle of everything). */
function pageSettled(s) {
  s.vars.page = { ink: 0, lines: [], wake: true, marks: [3], end: { how: 'wash', who: 'self', day: 9000, ink: 0 } };
  s.flags.page_first = true;
  return s;
}

/** Put down somewhere of 東荒 (whatever the walk there brings, let go by). */
function stand(s, x, y, tod = 10) {
  clear(s);
  useMap('donghuang');
  Object.assign(s.world ||= {}, { map: 'donghuang', x, y, region: null, fly: null, cross: null });
  E.ensureWorld(s);
  E.placeAt(s, ...(nearestOpen(s, x, y) || [x, y]));
  clear(s);
  s.tod = tod;
  return s;
}
function see(s, id, tod = 10) {
  const p = POI_BY_ID[id];
  assert.ok(p, id);
  stand(s, p.x, p.y + 20, tod);
  E.interact(s, { kind: 'poi', id });
  return s.pending;
}
function call(s, id) {
  A.visit(s, id, { near: true });
  return s.pending;
}
/** Go in and up to whoever keeps it. */
const DOOR = {
  tofu: (s) => see(s, 'tofu_stall'),
  yao: (s) => { stand(s, ...STALLS.yao.at); return call(s, s.npcs.sun_zg?.alive ? 'sun_zg' : 'h_chun'); },
  du: (s) => see(s, 'ferry_pier'),
  cha: (s) => see(s, 'teahouse_market'),
  tie: (s) => see(s, 'smithy_forge'),
};
const STAY = '我想留下來';
const offered = (s) => !!s.pending?.choices.some((c) => c.text.includes(STAY));

/** Take a choice (by its words, or the k-th there is), and go on to whatever comes of it; what was said of it on the way. */
function take(s, what = 0) {
  if (typeof what === 'string') pickText(s, what);
  else {
    const c = s.pending.choices[what];
    assert.ok(c && !c.disabled, `${s.pending.id}/${s.pending.step} has a choice ${what}`);
    choose(s, c.i);
  }
  const said = s.pending?.result?.text || '';
  if (s.pending?.result) continueEvent(s);
  return said;
}
/** Asked, and taken on: the first morning. */
function start(s, shop) {
  DOOR[shop](s);
  take(s, STAY);
  assert.equal(s.pending?.id, 'fan_ask');
  take(s, 0);
  return s;
}
const ON = '再過';
const OFF = '收攤';
/** (after ten years it is not you who says so) */
const LAST = '第二天早上';
const has = (s, words) => s.pending.choices.some((c) => c.text.includes(words));
/** Is this the card of the thing that is not small? */
const inPeril = (s) => s.pending?.id.endsWith('_peril');
/** A season (or a year) of it: the k-th choice; a danger that comes up in the middle of it seen to without 靈力; to where you may go on. */
function season(s, k = 0) {
  const words = [s.pending.text];
  take(s, k);
  for (let guard = 0; !has(s, ON) && !has(s, OFF) && !has(s, LAST) && guard < 12; guard++) {
    words.push(s.pending.text);
    if (inPeril(s) && s.pending.step === 'start') take(s, 1);
    else if (inPeril(s) && s.pending.step === 'last') take(s, 1);
    else take(s, 0);
  }
  words.push(s.pending.text);
  return words;
}
/** So many seasons of it, one after another, up to the choice after the last. */
function seasons(s, n) {
  const ids = [];
  const from = seasonsAt(s, atWork(s));
  for (let guard = 0; guard < 80; guard++) {
    ids.push(s.pending.id);
    season(s);
    if (seasonsAt(s, atWork(s)) - from >= n) break;
    take(s, ON);
    if (s.pending.id === 'fan_wu') take(s, 0);
  }
  return ids;
}
const reload = (s) => { const t = JSON.parse(serialize(s)); return migrate(t.s || t); };

// ── asking ──

test('from 金丹 on you can ask to be kept on, in five shops of 東荒; before that nobody thinks of it; what else was to be had there still is', () => {
  assert.deepEqual(Object.keys(STALLS), SHOPS);
  for (const shop of SHOPS) {
    for (const realm of [2, 3, 4]) {
      const s = life({ realm });
      DOOR[shop](s);
      assert.equal(offered(s), realm >= 3, `${shop}, realm ${realm}`);
      assert.equal(mayStay(s, shop), realm >= 3);
    }
    const s = life();
    DOOR[shop](s);
    assert.ok(s.pending.choices.length >= 2, `${shop}: something else to choose as well`);
  }
  // 白鶴渡's boat, 回春堂's work and the smith's wares are where they were
  const s = life();
  DOOR.du(s);
  assert.ok(has(s, '上船') && has(s, '順江而下') && has(s, '改天'));
  DOOR.yao(s);
  assert.ok(has(s, '告辭') || has(s, '隨便看看'));
});

test('孫掌櫃, 錢半仙 and 蘇清瑤 in their time: asked of whoever has the shop then; and the teahouse on the days when nobody tells a story', () => {
  const s = nightOver(late(20, { realm: 3 }));
  Object.assign(s, { arcIdx: 99, sched: [] });
  s.npcs.qian_banxian.alive = true;
  DOOR.yao(s);
  assert.equal(s.pending.ctx.npcId, 'sun_zg');
  assert.ok(offered(s));
  assert.equal(keeper(s, 'yao').name, '孫掌櫃');
  DOOR.cha(s);
  assert.equal(s.pending.id, 'market_storyteller');
  assert.ok(offered(s));
  take(s, '站在門口');
  clear(s);
  DOOR.cha(s);
  assert.notEqual(s.pending?.id, 'market_storyteller', 'he has told it: not again for a while');
  assert.ok(offered(s), 'and still one may ask');
  // 蘇清瑤's teahouse
  const t = life();
  Object.assign(t.npcs.su_qingyao, { alive: true, met: true, loc: 'luoxia_market' });
  Object.assign(t.flags, { su_home: true, su_left_market: true });
  stand(t, ...STALLS.cha.at);
  call(t, 'su_qingyao');
  assert.equal(t.pending.id, 'su_tea');
  assert.ok(offered(t));
  assert.equal(keeper(t, 'cha').name, '蘇清瑤');
  take(t, STAY);
  assert.match(t.pending.text, /蘇清瑤/);
});

test('asked: the answer first, and the rules of it in a line, the first time; thought better of, it has cost nothing', () => {
  for (const shop of SHOPS) {
    const s = life();
    DOOR[shop](s);
    take(s, STAY);
    assert.equal(s.pending.id, 'fan_ask', shop);
    assert.match(s.pending.text, /不用法術/, 'the rules are said');
    assert.match(s.pending.text, /隨時/);
    const day = s.day;
    take(s, s.pending.choices.length - 1);
    assert.equal(s.pending, null);
    assert.equal(s.day, day);
    assert.equal(atWork(s), null);
    assert.equal(s.vars.fan?.sum?.[shop], undefined, 'nothing is written down of it');
  }
});

test('not while a 劫 waits on you, or the brush is out, or somebody else\'s thunder: said, and not to be pressed', () => {
  const why = (f) => {
    const s = life();
    DOOR.tofu(s);
    clear(s);
    f(s);
    const c = EVENTS.fan_door_tofu.choices.find((x) => resolve(x.text, s).includes(STAY));
    return c.need(s, { data: {} });
  };
  assert.equal(why(() => {}), null);
  assert.ok(why((s) => { s.jie = { kind: 'x' }; }));
  assert.ok(why((s) => { s.vars.night = { ...s.vars.night, done: false }; }));
  assert.ok(why((s) => { s.vars.hujie = { on: true }; }));
});

test('taken on: the next morning, at the hour the work begins, standing where one stands in that shop, in an apron', () => {
  for (const shop of SHOPS) {
    for (const gender of ['男', '女']) {
      const s = life({ gender });
      const [day, usual] = [s.day, heroLook(s)];
      start(s, shop);
      assert.equal(atWork(s), shop);
      assert.equal(s.day, day + 1);
      assert.match(s.pending.id, new RegExp(`^fan_${shop}_`));
      const [x, y] = STALLS[shop].at;
      assert.deepEqual([s.world.x, s.world.y], [x, y]);
      assert.ok(!collides(null, x, y, 12) && isReachable(x, y), `${shop}: open ground`);
      assert.equal(regionIdAt(x, y), STALLS[shop].region);
      assert.equal(s.player.loc, STALLS[shop].region);
      const look = heroLook(s);
      assert.notEqual(look, usual);
      assert.ok(look.apron, 'an apron');
      assert.ok(!look.sword && !look.crown);
      assert.equal(!!look.fem, gender === '女');
      assert.equal(heroLook(s), look, 'one and the same from frame to frame');
    }
  }
  const s = start(life(), 'tofu');
  assert.ok(s.tod < 6, 'up at three in the morning, at the mill');
});

// ── a season ──

test('a season: ninety days, not a grain of 修為, one thing that happened and what came of it', () => {
  for (const shop of SHOPS) {
    const s = start(life(), shop);
    const { day } = s;
    const { xw, stage, realm } = s.player;
    const [first, ...rest] = season(s);
    assert.equal(s.day, day + SEASON, shop);
    assert.deepEqual([s.player.xw, s.player.stage, s.player.realm], [xw, stage, realm]);
    assert.equal(seasonsAt(s, shop), 1);
    assert.equal(seasonsIn(s), 1);
    assert.ok(first.length > 30 && rest.at(-1).length > 15);
    assert.ok(has(s, ON) && has(s, OFF));
    take(s, ON);
    assert.match(s.pending.id, new RegExp(`^fan_${shop}_`));
  }
  // (days gone by in any other way are what they were)
  const s = life();
  const { xw } = s.player;
  advance(s, 30, 'travel', newReport());
  assert.ok(s.player.xw > xw);
});

test('spring, summer, autumn, winter by the calendar, whichever you come in; four different things', () => {
  const NAMES = ['spring', 'summer', 'autumn', 'winter'];
  for (const [i, month] of [2, 5, 8, 11].entries()) {
    const s = start(life({ day: dayAt(111, month, 10) }), 'tofu');
    const ids = seasons(s, 4);
    assert.deepEqual(ids, [0, 1, 2, 3].map((k) => `fan_tofu_${NAMES[(i + k) % 4]}`));
  }
  const words = new Set();
  for (const shop of SHOPS) for (const x of NAMES) words.add(resolve(EVENTS[`fan_${shop}_${x}`].steps.start.text, life(), { data: null }));
  assert.equal(words.size, 20);
});

test('put the apron down after any of them: by the shop, on that very day, what you did is kept; and come back for more', () => {
  const s = start(life(), 'yao');
  season(s);
  take(s, ON);
  season(s);
  const { day } = s;
  take(s, OFF);
  assert.equal(s.pending.id, 'fan_leave');
  assert.ok(s.pending.text.length > 20);
  take(s, 0);
  assert.equal(s.pending, null);
  assert.equal(atWork(s), null);
  assert.equal(s.day, day);
  assert.equal(seasonsAt(s, 'yao'), 2);
  assert.ok(!heroLook(s).apron, 'in your own clothes again');
  E.step(s, 0.05, null);
  assert.equal(s.pending, null, 'and nobody calls you back');
  advance(s, 40, 'travel', newReport());
  clear(s);
  start(s, 'yao');
  season(s);
  assert.equal(seasonsAt(s, 'yao'), 3);
  // the same time of the year over again: no longer news
  const t = start(life(), 'tofu');
  season(t);
  take(t, OFF);
  take(t, 0);
  advance(t, 3 * SEASON, 'travel', newReport());
  clear(t);
  start(t, 'tofu');
  assert.equal(t.pending.id, 'fan_quiet');
});

test('with a little 靈力 it is easily done; the choice says what that costs: this season is not counted', () => {
  for (const shop of SHOPS) {
    const list = ['spring', 'summer', 'autumn', 'winter'].map((x) => EVENTS[`fan_${shop}_${x}`].steps.start.choices);
    const cheats = list.flat().filter((c) => /靈力|神識/.test(resolve(c.text, life(), { data: null })));
    assert.equal(cheats.length, 1, `${shop}: once in the year`);
    assert.match(resolve(cheats[0].text, life(), { data: null }), /不算/);
  }
  const s = start(life({ day: dayAt(111, 2, 10) }), 'tofu');
  const k = s.pending.choices.findIndex((c) => /不算/.test(c.text));
  const { day } = s;
  season(s, k);
  assert.equal(s.day, day + SEASON, 'it goes by all the same');
  assert.equal(seasonsAt(s, 'tofu'), 0);
  assert.ok(has(s, ON), 'and nobody sends you away');
  take(s, ON);
  season(s);
  assert.equal(seasonsAt(s, 'tofu'), 1);
});

// ── years ──

test('a year of it in one shop: the craft is yours, the system has no column for it; and from then on a year goes by at a time', () => {
  for (const shop of SHOPS) {
    const s = start(life(), shop);
    assert.ok(!hasCraft(s, shop));
    seasons(s, 3);
    assert.ok(!hasCraft(s, shop));
    take(s, ON);
    season(s);
    assert.ok(hasCraft(s, shop), CRAFTS[shop]);
    assert.ok(s.pending.toasts.some((x) => x.includes(CRAFTS[shop])), 'the system says so');
    assert.deepEqual(craftsOf(s), [CRAFTS[shop]]);
    take(s, ON);
    assert.equal(s.pending.id, 'fan_wu');
    take(s, 0);
    const { day } = s;
    season(s);
    assert.equal(s.day, day + YEAR);
    assert.equal(seasonsAt(s, shop), 8);
  }
});

test('ten years: nothing happens twice; then whoever keeps it sends you off for good; the other shops will still have you', () => {
  for (const shop of SHOPS) {
    const s = start(life(), shop);
    const ids = seasons(s, 40);
    assert.equal(ids.length, 13, `${shop}: four seasons, nine years`);
    assert.equal(new Set(ids.filter((x) => x !== 'fan_quiet')).size, ids.filter((x) => x !== 'fan_quiet').length);
    assert.ok(ids.filter((x) => x === 'fan_quiet').length <= 1, ids.join(' '));
    assert.equal(seasonsAt(s, shop), 40);
    assert.ok(!has(s, ON), 'no eleventh year');
    take(s, LAST);
    if (s.pending.id === 'fan_wu') take(s, 0);
    assert.equal(s.pending.id, `fan_${shop}_end`);
    assert.match(s.pending.text, shop === 'du' ? /櫓/ : /文/);
    take(s, 0);
    assert.equal(s.pending, null);
    assert.equal(atWork(s), null);
    assert.ok(!mayStay(s, shop));
    advance(s, 30, 'travel', newReport());
    clear(s);
    DOOR[shop](s);
    assert.ok(!s.pending || !offered(s));
    for (const x of SHOPS) assert.equal(mayStay(s, x), x !== shop);
  }
});

test('人間: after a year of it, three, ten, all the shops together; once each; whether you go on or go', () => {
  const s = life();
  const { insight, mind } = s.player;
  const days = () => (s.vars.fan.wu || []).length;
  start(s, 'tofu');
  season(s); take(s, ON); season(s);
  assert.equal(days(), 0);
  take(s, OFF); take(s, 0);
  start(s, 'du');
  season(s); take(s, ON); season(s);
  assert.equal(seasonsIn(s), 4);
  take(s, OFF);
  assert.equal(s.pending.id, 'fan_wu', 'on the way out too');
  assert.equal(days(), 1);
  assert.ok(s.player.insight > insight && s.player.mind > mind);
  take(s, 0);
  assert.equal(s.pending.id, 'fan_leave');
  take(s, 0);
  start(s, 'tie');
  seasons(s, 8);
  take(s, ON);
  assert.equal(s.pending.id, 'fan_wu');
  assert.equal(days(), 2);
  const second = s.pending.text;
  take(s, 0);
  seasons(s, 28);
  take(s, ON);
  assert.equal(s.pending.id, 'fan_wu');
  assert.equal(days(), 3);
  assert.notEqual(s.pending.text, second);
  take(s, 0);
  take(s, 0);
  // no fourth
  assert.equal(days(), 3);
});

// ── what is not small ──

/** Three seasons in, up to that day. */
function toPeril(shop, more) {
  const s = start(life(more), shop);
  season(s); take(s, ON); season(s); take(s, ON);
  assert.equal(seasonsAt(s, shop), 2);
  assert.equal(perilOf(s, shop), null);
  take(s, 0);
  assert.ok(!inPeril(s), 'first what came of the small one');
  take(s, 0);
  assert.equal(s.pending.id, `fan_${shop}_peril`);
  return s;
}

test('in the third season something is not small: lift a hand, and everyone is saved; this time does not count, they say 您, and it is over', () => {
  for (const shop of SHOPS) {
    const s = toPeril(shop);
    assert.match(s.pending.choices[0].text, /出手/);
    assert.match(s.pending.choices[0].text, /不算/);
    take(s, 0);
    assert.equal(perilOf(s, shop), 'broke');
    assert.equal(seasonsAt(s, shop), 0);
    const words = s.pending.text;
    assert.ok(words.length > 60, shop);
    take(s, 0);
    assert.equal(s.pending, null);
    assert.equal(atWork(s), null);
    // they know; and will have you all the same; it does not come again
    advance(s, 60, 'travel', newReport());
    clear(s);
    assert.ok(mayStay(s, shop));
    start(s, shop);
    const ids = [];
    for (let i = 0; i < 4; i++) { ids.push(s.pending.id); season(s); if (i < 3) take(s, ON); }
    assert.equal(seasonsAt(s, shop), 4);
    assert.ok(!ids.some((x) => x.endsWith('_peril')));
  }
  // what was earned in other shops, and before, stays
  const s = life();
  start(s, 'yao');
  season(s); take(s, ON); season(s); take(s, OFF); take(s, 0);
  start(s, 'tie');
  season(s); take(s, OFF); take(s, 0);
  assert.equal(seasonsIn(s), 3);
  start(s, 'yao');
  take(s, 0);
  take(s, 0);
  assert.equal(s.pending.id, 'fan_yao_peril');
  take(s, 0);
  assert.equal(seasonsAt(s, 'yao'), 2, 'only this stay is taken off');
  assert.equal(seasonsAt(s, 'tie'), 1);
});

test('without it there are two ways, harder ones; done, the season goes on, and counts', () => {
  for (const shop of SHOPS) {
    for (const way of [1, 2]) {
      let s;
      for (let i = 0; i < 12; i++) {
        s = toPeril(shop);
        s.rng = (s.rng || 1) + i * 7919;
        assert.ok(s.pending.choices[way].hint, 'how it would go is said');
        take(s, way);
        if (s.pending.step !== 'last') break;
      }
      assert.notEqual(s.pending.step, 'last', `${shop}/${way}`);
      assert.equal(perilOf(s, shop), 'saved');
      assert.equal(seasonsAt(s, shop), 3);
      assert.ok(has(s, ON) && has(s, OFF));
    }
  }
});

test('and when that fails: one more chance to lift a hand; and if you do not, somebody pays for it, and it counts', () => {
  for (const shop of SHOPS) {
    const fail = () => {
      for (let i = 0; i < 40; i++) {
        const s = toPeril(shop, { attrs: 1 });
        s.rng = (s.rng || 1) + i * 104729;
        take(s, 1);
        if (s.pending.step === 'last') return s;
      }
      return assert.fail(`${shop}: never fails`);
    };
    const a = fail();
    assert.match(a.pending.choices[0].text, /出手/);
    take(a, 0);
    assert.equal(perilOf(a, shop), 'broke');
    assert.equal(seasonsAt(a, shop), 0);
    const b = fail();
    const { mind } = b.player;
    take(b, 1);
    assert.equal(perilOf(b, shop), 'lost');
    assert.equal(seasonsAt(b, shop), 3);
    assert.ok(b.player.mind < mind);
    assert.ok(b.pending.text.length > 60);
  }
});

test('what became of it that night is there in the years after', () => {
  const said = (peril) => {
    const s = life();
    s.vars.fan = { at: 'tofu', from: s.day, n: 4, now: null, sum: { tofu: { n: 4, seen: [], peril, perilDay: s.day - 200 } }, wu: [s.day], seen: [] };
    return resolve(EVENTS.fan_tofu_y2.steps.after.text, s, { data: null, pick: 0 });
  };
  assert.match(said('saved'), /婆婆/);
  assert.doesNotMatch(said('lost'), /婆婆/);
  assert.match(said('lost'), /小豁子/);
});

// ── the world outside ──

test('called away: the day the book is to be copied again: three days off, free on that very day; or stay, and it goes by without you', () => {
  const at = breakupDays(1)[0];
  const upTo = () => {
    const s = life({ day: at - 60 });
    s.vars.copy = { ring: 'passed' };
    start(s, 'tie');
    take(s, 0);
    assert.equal(s.day, at - 3);
    assert.match(s.pending.text, /叮——/);
    assert.ok(!/出關/.test(s.pending.text), 'you are not in any cave');
    assert.ok(!has(s, ON));
    return s;
  };
  const s = upTo();
  assert.ok(s.vars.copy.woke, 'told once');
  take(s, 0);
  assert.equal(s.pending.id, 'fan_leave');
  take(s, 0);
  assert.equal(s.pending, null);
  assert.equal(s.day, at - 3);
  assert.equal(atWork(s), null);
  assert.equal(seasonsAt(s, 'tie'), 1, 'more than half of the season was done');
  const t = upTo();
  take(t, 1);
  assert.ok(has(t, ON));
  assert.equal(seasonsAt(t, 'tie'), 1);
  assert.ok(t.day > at);
  assert.equal(t.vars.copy.done?.breakup, 1, 'it was played without you');
  // half a season, or less than that
  const u = life({ day: at - 20 });
  u.vars.copy = { ring: 'passed' };
  start(u, 'tie');
  take(u, 0);
  take(u, 0);
  assert.equal(seasonsAt(u, 'tie'), 0);
  // with the switch off nobody calls
  const v = life({ day: at - 60 });
  v.vars.copy = { ring: 'passed' };
  v.flags.wake_letters_off = true;
  start(v, 'tie');
  take(v, 0);
  assert.ok(has(v, ON));
});

test('the night of the blood moon: told three days before; worked through, it was missed, as one sat through in a cave is', () => {
  const s = fresh(5);
  Object.assign(s.flags, { opening_done: true, chapter1_done: true });
  Object.assign(s.player, { realm: 3, stage: 0 });
  Object.assign(s, { day: nightDay(s) - 30, arcIdx: 99, sched: [], tod: 10 });
  start(s, 'yao');
  const night = nightDay(s);
  take(s, 0);
  assert.equal(s.day, night - 3);
  take(s, 1);
  for (let i = 0; i < 9 && !has(s, ON); i++) take(s, 0);
  assert.ok(s.vars.night?.done);
  assert.ok(s.day > night);
});

test('甲子七夕: elsewhere, a word three days before; at the ferry the old man hauls his boat out on the day itself, and you are nobody\'s hand that night', () => {
  const s = life({ day: jiaziDay(1) - 40 });
  s.vars.jiazi = {};
  start(s, 'tofu');
  take(s, 0);
  assert.equal(s.day, jiaziDay(1) - 3);
  const t = life({ day: jiaziDay(1) - 40 });
  t.vars.jiazi = {};
  start(t, 'du');
  take(t, 0);
  assert.equal(t.day, jiaziDay(1));
  assert.match(t.pending.text, /今天不開/);
  assert.equal(t.pending.choices.length, 1);
  take(t, 0);
  if (t.pending) take(t, 0);
  assert.equal(atWork(t), null);
  for (let i = 0; i < 3 && !t.pending; i++) E.step(t, 0.05, null);
  assert.equal(t.pending?.id, 'jz_again');
});

test('whoever has something to say to you finds you at work, and then the work goes on; whoever has come for a fight waits till you are out of the apron', () => {
  const s = life();
  s.flags.crane_saved = true;
  schedule(s, 'crane_return', 20, 20);
  schedule(s, 'zhao_revenge', 25, 25);
  start(s, 'cha');
  const { day } = s;
  take(s, 0);
  assert.equal(s.day, day + 19);
  assert.ok(!has(s, ON));
  take(s, 0);
  assert.equal(s.pending.id, 'crane_return');
  for (let i = 0; i < 6 && s.pending.id === 'crane_return'; i++) take(s, 0);
  assert.equal(s.pending?.id, 'fan_on', 'back behind the tables');
  take(s, 0);
  assert.equal(s.day, day + SEASON);
  assert.ok(has(s, ON));
  assert.equal(seasonsAt(s, 'cha'), 1);
  assert.ok(s.sched.some((x) => x.ev === 'zhao_revenge'), 'he waits');
  // whatever is scheduled anywhere and has a fight in it, or takes you off somewhere, is on the list of those that wait
  const listOf = (e) => Object.values(e.steps || { start: e }).flatMap((x) => x.choices || []);
  for (const e of EVENT_LIST) {
    if (!(Array.isArray(e.trigger) ? e.trigger.includes('scheduled') : e.trigger === 'scheduled') || e.id.startsWith('fan_')) continue;
    if (listOf(e).some((c) => c.fight || c.run)) assert.ok(NOT_HERE.has(e.id), e.id);
  }
  for (const id of NOT_HERE) assert.ok(EVENTS[id], id);
});

test('a letter comes to the shop; and one from the man you work for, he hands you himself', () => {
  const s = pageSettled(nightOver(late(67, { realm: 3, known: ['sun_zg'] })));
  Object.assign(s, { day: dayAt(67, 3, 1), arcIdx: 99, sched: [], tod: 10 });
  s.vars.hujie = { day: 0, end: 'none', how: 'torn' };
  const L = livesOf(s);
  Object.assign(L, { since: 0, next: s.day + 30 * YEAR, quiet: s.day + 30 * YEAR });
  s.flags.lives_begun = true;
  start(s, 'yao');
  schedule(s, 'lv_letter', 10, 10, { data: { id: 'sun_zg' } });
  L.now = { id: 'sun_zg', told: s.day + 10, due: s.day + 370, letter: true, woke: true };
  take(s, 0);
  take(s, 0);
  assert.equal(s.pending.id, 'lv_letter');
  assert.match(s.pending.text, /孫掌櫃/);
  assert.doesNotMatch(s.pending.text, /貨郎/, 'nobody has to carry it over the hills');
  const elsewhere = resolve(EVENTS.lv_letter.text, Object.assign(late(67, { known: ['sun_zg'] }), {}), { data: { id: 'sun_zg' } });
  assert.match(elsewhere, /貨郎/);
});

test('the one you work for dies while you are there: somebody comes for you; and his successor has you on the list of what he was left', () => {
  const s = pageSettled(nightOver(late(68, { realm: 3, known: ['sun_zg'] })));
  Object.assign(s, { day: dayAt(68, 1, 10), arcIdx: 99, sched: [], tod: 10 });
  s.vars.hujie = { day: 0, end: 'none', how: 'torn' };
  const L = livesOf(s);
  Object.assign(L, { since: 0, next: s.day, quiet: s.day + 30 * YEAR, now: { id: 'sun_zg', told: s.day - 330, due: s.day + 30, letter: true, woke: true } });
  s.flags.lives_begun = true;
  // (he has said goodbye, and talks of other things)
  DOOR.yao(s);
  assert.equal(s.pending.id, 'lv_bye_sun_zg');
  take(s, '說點別的');
  take(s, STAY);
  take(s, 0);
  take(s, 0);
  take(s, 0);
  assert.equal(s.pending.id, 'lv_called');
  for (let i = 0; i < 12 && s.pending && !s.pending.id.startsWith('fan_'); i++) take(s, 0);
  assert.equal(s.pending?.id, 'fan_on');
  for (let i = 0; i < 6 && !has(s, ON); i++) take(s, 0);
  assert.equal(s.npcs.sun_zg.alive, false);
  take(s, ON);
  assert.match(s.pending.text, /孫掌櫃/);
  assert.match(s.pending.text, /是你/);
  assert.equal(keeper(s, 'yao').name, '阿椿');
  const now = s.pending.text;
  season(s);
  take(s, ON);
  assert.notEqual(s.pending.text, now);
  assert.doesNotMatch(s.pending.text, /孫掌櫃/, 'said once');
});

test('old age finds you there as anywhere', () => {
  const s = start(life({ realm: 3 }), 'tofu');
  s.player.lifeBonus = 0;
  const born = s.player.born ?? 0;
  assert.ok(Number.isFinite(born));
  s.player.lifeBonus = -100000;
  take(s, 0);
  assert.ok(s.dead);
  assert.ok(s.pending.result?.died);
  assert.match(s.dead.cause, /鋪子|店|攤/);
});

test('what they say across the counter: news of the world while you are at it', () => {
  const s = start(life(), 'cha');
  s.rumors = [];
  s.rumors.unshift({ day: s.day + 1, text: '某地出了一件大事。', kind: 'world', ref: null, read: false });
  take(s, 0);
  assert.match(s.pending.text, /某地出了一件大事/);
});

// ── who keeps it ──

test('who keeps each of them, by the day: 老李頭 and the 王 family; 孫掌櫃 and those after him; the old ferryman, always; 老韓, always, and never the same one', () => {
  const at = (year) => { const s = life({ day: dayAt(year - 3012, 3, 10) }); return s; };
  assert.equal(keeper(at(3123), 'tofu').name, '王石頭');
  assert.equal(keeper(at(3140), 'tofu').name, '王小石');
  assert.equal(keeper(at(3123), 'yao').name, '阿椿');
  for (const y of [3040, 3123, 3260]) {
    const k = keeper(at(y), 'du');
    assert.equal(k.name, '老船夫');
    assert.equal(k.key, keeper(at(3123), 'du').key);
  }
  assert.equal(keeper(at(3123), 'cha').name, '掌櫃的');
  const hans = [3030, 3080, 3123, 3170, 3210].map((y) => keeper(at(y), 'tie'));
  assert.ok(hans.every((k) => k.name === '老韓'));
  assert.equal(new Set(hans.map((k) => k.key)).size, 5);
  for (const shop of SHOPS) for (const y of [3030, 3123, 3210]) {
    const k = keeper(at(y), shop);
    assert.match(k.ta, /^[他她]$/);
    assert.ok(k.look || k.id, `${shop} has a face`);
  }
});

test('百煉坊 has somebody at its fire at last: 老韓 stands there by day, an anvil beside him; his wares are where they were', () => {
  const x = EXTRAS.find((e) => e.id === 'smith_han');
  assert.ok(x);
  assert.equal(x.region, 'luoxia_market');
  assert.equal(EXTRAS.find((e) => e.id === 'smith_boy')?.name, '小釘子', 'and the boy at the bellows');
  const now = extraNow(life(), x);
  assert.equal(now.name, '鐵匠老韓');
  assert.ok(now.chat.length >= 2);
  assert.equal(POI_BY_ID.smithy_stall.shop, 'smithy');
  const s = see(life({ realm: 1 }), 'smithy_forge');
  assert.ok(!s || !s.choices.some((c) => c.text.includes(STAY)));
});

test('come back: the same one knows you; one who has come since has heard of you; after what you did with a lifted hand they never saw a thing', () => {
  // (蘇清瑤's teahouse; and anybody's)
  for (const su of [true, false]) {
    const there = () => { const s = life(); s.flags.su_home = su; return s; };
    const asked = (s, shop) => { DOOR[shop](s); take(s, STAY); return s.pending.text; };
    const back = (shop, years, more = {}) => {
      const s = there();
      start(s, shop);
      season(s);
      take(s, OFF);
      take(s, 0);
      Object.assign(s.vars.fan.sum[shop], more);
      s.day += years * YEAR;
      if (shop === 'yao' && years > 20) put(s, 'h_chun', 2);
      return asked(s, shop);
    };
    for (const shop of SHOPS) {
      const first = asked(there(), shop);
      const same = back(shop, 1);
      const later = back(shop, 45);
      const broke = back(shop, 1, { peril: 'broke', perilDay: life().day });
      assert.equal(new Set([first, same, later, broke]).size, 4, `${shop} ${su}`);
      assert.doesNotMatch(same, /不用法術/, 'the rules are not said again');
      if (shop === 'cha' && su) assert.match(later, /四十五年/, 'she has counted');
    }
  }
});

test('years later there is another child with a tooth missing, another 阿順; and the boy at the bellows is 老韓 now', () => {
  const again = (shop) => {
    const s = life();
    start(s, shop);
    season(s);
    take(s, OFF);
    take(s, 0);
    s.day += 45 * YEAR;
    DOOR[shop](s);
    take(s, STAY);
    return s.pending.text;
  };
  assert.match(again('tofu'), /小豁子/);
  assert.match(again('cha'), /阿順/);
  assert.match(again('tie'), /小釘子/);
});

// ── the crafts ──

test('抓藥: the moment of the fire is a little wider', () => {
  const s = life();
  const id = Object.keys(RECIPES)[0];
  const plain = zoneOf(s, id);
  s.vars.fan = { at: null, sum: { yao: { n: 4, seen: [] } }, wu: [] };
  assert.ok(zoneOf(s, id) > plain);
  assert.ok(zoneOf(s, id) <= 0.5);
});

test('打鐵: what is made or bettered at a smith\'s costs a fifth less', () => {
  const s = life();
  const id = Object.keys(ITEMS).find((k) => ITEMS[k].craft?.ls >= 50);
  const plain = A.craftCost(id, s).ls;
  s.vars.fan = { at: null, sum: { tie: { n: 4, seen: [] } }, wu: [] };
  assert.equal(A.craftCost(id, s).ls, Math.round(plain * 0.8));
  assert.deepEqual(A.craftCost(id, s).items, ITEMS[id].craft.items);
  assert.equal(A.craftCost(id).ls, plain, 'as it is written, asked without anybody');
});

test('沏茶: asking round takes half the time', () => {
  const took = (n) => {
    const s = life();
    s.vars.fan = { at: null, sum: { cha: { n, seen: [] } }, wu: [] };
    stand(s, 3960, 2620, 9);
    A.inquire(s, 'luoxia_market');
    return s.tod - 9;
  };
  assert.equal(took(3), 2);
  assert.equal(took(4), 1);
});

test('點豆花: a night\'s rest does more for the heart, and up to eighty', () => {
  const after = (n, mind) => {
    let sum = 0;
    for (let i = 0; i < 40; i++) {
      const s = life();
      s.rng = 1000 + i * 7919;
      s.vars.fan = { at: null, sum: { tofu: { n, seen: [] } }, wu: [] };
      stand(s, ...STALLS.tofu.at);
      s.player.mind = mind;
      E.rest(s, 'dawn');
      sum += s.player.mind - mind;
    }
    return sum;
  };
  assert.equal(after(0, 70), 0);
  assert.ok(after(4, 70) > 5);
  assert.ok(after(4, 40) > after(0, 40));
  assert.equal(after(4, 80), 0);
});

test('搖櫓: the water carries you a quarter faster, and tires you less', () => {
  const s = life();
  const plain = E.swimPace(s);
  s.vars.fan = { at: null, sum: { du: { n: 4, seen: [] } }, wu: [] };
  const more = E.swimPace(s);
  assert.ok(Math.abs(more.speed / plain.speed - 1.25) < 1e-9);
  assert.ok(Math.abs(more.drain / plain.drain - 0.75) < 1e-9);
});

// ── kept, and told ──

test('saved in the middle of it and opened again: at the same card, in the same apron; a card lost is brought back', () => {
  const s = start(life(), 'du');
  season(s);
  take(s, ON);
  const t = reload(s);
  assert.equal(atWork(t), 'du');
  assert.deepEqual(t.vars.fan, JSON.parse(JSON.stringify(s.vars.fan)));
  assert.equal(t.pending.id, s.pending.id);
  season(t);
  assert.equal(seasonsAt(t, 'du'), 2);
  const u = reload(s);
  u.pending = null;
  assert.equal(fanWants(u), 'fan_on');
  E.step(u, 0.05, null);
  assert.equal(u.pending?.id, 'fan_on');
  take(u, 0);
  assert.ok(has(u, ON));
  assert.equal(seasonsAt(u, 'du'), 2);
  assert.equal(fanWants(life()), null);
  assert.equal(fanWants({ vars: {} }), null);
});

/** Everything a card may say, whoever keeps the shop. */
const FAN = EVENT_LIST.filter((e) => e.id.startsWith('fan_'));
function* everything(s, ctxs) {
  for (const e of FAN) {
    const steps = e.steps || { start: { text: e.text, choices: e.choices } };
    for (const ctx of ctxs) {
      yield [e.id, resolve(e.title, s, { ...ctx })];
      for (const [id, st] of Object.entries(steps)) {
        yield [`${e.id}/${id}`, resolve(st.text, s, { ...ctx })];
        for (const c of st.choices || []) {
          yield [`${e.id}/${id} choice`, resolve(c.text, s, { ...ctx })];
          for (const o of [c.out, c.ok, c.fail]) if (o?.text) yield [`${e.id}/${id} out`, resolve(o.text, s, { ...ctx })];
        }
      }
    }
  }
}

test('every word of it, in every year, for whoever has the shop: nothing left open, nobody of the wrong sex, nothing told that is for later', () => {
  assert.ok(FAN.length >= 50, `${FAN.length} cards`);
  const ctxs = [0, 1, 2].map((pick) => ({ data: null, pick }));
  for (const y of [3030, 3060, 3085, 3123, 3140, 3260]) {
    for (const at of [null, ...SHOPS]) {
      const s = life({ day: dayAt(y - 3012, 3, 10) });
      if (y < 3080) Object.assign(s.npcs.sun_zg, { alive: true });
      if (at) s.vars.fan = { at, from: s.day - 100, n: 2, now: { id: `fan_${at}_spring`, days: 90, left: 0, want: 'on' }, sum: { [at]: { n: 6, seen: [], peril: 'lost', perilDay: s.day - 90 } }, wu: [1], seen: [] };
      for (const [where, t] of everything(s, ctxs)) {
        assert.equal(typeof t, 'string', where);
        assert.ok(t.length, where);
        assert.doesNotMatch(t, /undefined|NaN|null|\{|\}|=>|\[object/, where);
        assert.doesNotMatch(t, /劍仙|師徒|紙的背面|飛升|天門/, where);
        // (she keeps it: no 他 for her)
        if (at && where.startsWith(`fan_${at}`) && keeper(s, at).ta === '她') assert.doesNotMatch(t, new RegExp(`${keeper(s, at).name}[^。」]*他[說把站坐]`), where);
      }
    }
  }
});

test('the face beside the card: whoever keeps the shop then, or the one it is about; never one who is gone', () => {
  for (const shop of SHOPS) {
    const s = start(life(), shop);
    let faces = 0;
    for (let i = 0; i < 6; i++) {
      const sp = speakerOf(s, s.pending);
      if (sp) faces += 1;
      if (sp?.id) assert.ok(s.npcs[sp.id].alive, `${s.pending.id}: ${sp.id}`);
      if (has(s, ON)) take(s, ON);
      else if (inPeril(s) && s.pending.step === 'start') take(s, 1);
      else take(s, s.pending.choices.length > 1 && inPeril(s) ? 1 : 0);
    }
    assert.ok(faces >= 3, `${shop}: ${faces}`);
  }
  const s = start(life({ day: dayAt(111, 8, 10) }), 'tofu');
  assert.equal(speakerOf(s, s.pending)?.look, 'blind_granny');
});

test('dates: a stay goes by the calendar of the world', () => {
  const s = start(life({ day: dayAt(111, 3, 10) }), 'tie');
  season(s);
  assert.equal(dateOf(s.day).month, 6);
  assert.equal(mapOf(s.player.loc), 'donghuang');
});

test('the wages of ten years are more than nine thousand nine hundred and ninety-nine, and are said in full', () => {
  for (const [n, whole, count] of [[9999, '九千九百九十九', '九千九百九十九'], [10000, '一萬', '一萬'], [10800, '一萬零八百', '一萬零八百'], [10010, '一萬零一十', '一萬零一十'], [14400, '一萬四千四百', '一萬四千四百'], [18000, '一萬八千', '一萬八千'], [21600, '二萬一千六百', '兩萬一千六百'], [100000, '十萬', '十萬'], [120005, '十二萬零五', '十二萬零五'], [200000, '二十萬', '二十萬']]) {
    assert.equal(cnWhole(n), whole, `${n}`);
    assert.equal(cnCount(n), count, `${n}, counted`);
  }
  const ten = { tofu: '一萬零八百文', yao: '一萬八千文', cha: '一萬四千四百文', tie: '兩萬一千六百文' };
  for (const [shop, words] of Object.entries(ten)) {
    const s = life();
    pageSettled(s);
    start(s, shop);
    seasons(s, 40);
    take(s, LAST);
    if (s.pending.id === 'fan_wu') take(s, 0);
    const end = s.pending;
    assert.equal(end?.id, `fan_${shop}_end`, shop);
    assert.ok(end.text.includes(words), `${shop}: ${end.text}`);
  }
});
