// (3.1) 大衍的下場 (docs/3.1重抄做法.md 四): for three thousand years its emperors have read out what the copies of the 命簿 had
// for them. On 三月初一 of 三千一百五十年 the copies run out, or they give up looking for somebody, or the emperor writes two
// words of his own — by where the finger went. What becomes of the palace, of the city under it, of the last emperor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as A from '../src/core/actions.js';
import { useMap } from '../src/world/atlas.js';
import { choose, continueEvent, pickEvent, startEvent } from '../src/core/events.js';
import { advance, newReport } from '../src/core/time.js';
import { START_YEAR, dateOf, dayAt } from '../src/core/calendar.js';
import { migrate, serialize } from '../src/core/save.js';
import { EVENTS } from '../src/content/index.js';
import { ITEMS } from '../src/content/items.js';
import { annalsOf } from '../src/content/annals.js';
import { nextGoal } from '../src/world/guide.js';
import { canSecludeAt, descOf, mapOf } from '../src/world/map.js';
import { BEASTS, POIS, POI_BY_ID } from '../src/world/places.js';
import { callLines, folkChat, folkLines } from '../src/world/people.js';
import { nearestOpen } from '../src/world/terrain.js';
import { speakerOf } from '../src/world/speakers.js';
import { bioOf } from '../src/world/heirs.js';
import { pastOf } from '../src/world/npcs.js';
import { fateLine } from '../src/world/ending.js';
import { storiesOf } from '../src/content/stories.js';
import { postings } from '../src/world/quests.js';
import { bloodMoon } from '../src/world/weather.js';
import { isScheduled } from '../src/core/schedule.js';
import { FACTIONS } from '../src/world/factions.js';
import { flavorLines } from '../src/content/events/generic.js';
import { DAYAN_DAY, dayanDay, dayanOf, lastEmperor, lastLook, palaceEmpty, sameDay } from '../src/world/dayan.js';
import { pictureOfLook } from '../src/art/portrait/gallery.js';
import { PAINTED } from '../src/art/portrait/painted.js';
import { late, nightOver } from './heirkit.js';
import { pickText } from './helpers.js';

/** What became of the finger → the marks of it, where 衛長庚 went, and how 大衍 comes to its end by it. */
const WAYS = {
  destroyed: { marks: ['finger_destroyed'], wei: 'jingluo', how: 'mute' },
  sealed: { marks: ['finger_sealed', 'qintian_disbanded'], wei: 'wangchao', how: 'mute' },
  thrown: { marks: ['finger_taken', 'finger_thrown'], wei: 'qintianjian', how: 'mute' },
  taken: { marks: ['finger_taken'], wei: 'qintianjian', how: 'lost' },
  court: { marks: ['finger_court'], wei: 'qintianjian', how: 'same' },
};
const YEAR = 360;

const clear = (s) => {
  s.pending = null;
  s.queue = [];
  s.rtFight = null;
};
/** Days going by (whatever comes up let go by). */
function days(s, n) {
  for (let left = n; left > 0; left -= 10) {
    advance(s, Math.min(10, left), 'travel', newReport());
    clear(s);
  }
  return s;
}

/** A life that has got so far, the finger gone this way (null: it hangs over its pool still), on the capital's map. */
function life(way, day, { done = dayAt(11, 4, 3), seed = 77 } = {}) {
  const s = nightOver(late(Math.floor(day / YEAR), { seed }));
  Object.assign(s, { day, tod: 12, arcIdx: 99 });
  Object.assign(s.sys, { bound: true, lv: 5 });
  Object.assign(s.flags, { zhongzhou_crossed: true, ty_arrived: true, chapter2_done: true, wuhai_crossed: true, wei_met: true });
  Object.assign(s.vars, { copy: { ring: 'passed', woke: true }, hujie: { day: dayAt(100, 9, 9), end: 'none', how: 'torn' }, page: { ink: 0, lines: [], wake: true, marks: [3], end: { how: 'wash', who: 'self', day: 9000, ink: 0 } } });
  s.flags.page_first = true;
  Object.assign(s.seen, { ty_first: { n: 1, last: 0 } });
  s.npcs.wei_changgeng.met = true;
  s.player.hp = 99999;
  if (way) {
    for (const f of ['finger_done', ...WAYS[way].marks]) s.flags[f] = true;
    s.vars.finger_day = done;
    s.vars.finger = { at: done, wei: way === 'court' ? 'court' : way === 'taken' || way === 'thrown' ? 'land' : WAYS[way].wei };
    s.npcs.wei_changgeng.loc = WAYS[way].wei;
  }
  // (theirs: the ring was drawn round 望潮城 long ago)
  if (way === 'court') {
    Object.assign(s.flags, { sn_letter: true, sn_warned: true, sn_ring_gone: true });
    Object.assign(s.vars, { seaNightDay: dayAt(12, 7, 15), seaNight: { done: true } });
  }
  stand(s, 'tianyan', 2700, 3240);
  Object.assign(s, { day, tod: 12, sched: [], rumors: [], log: [] });
  return s;
}
/** On this day of that life: its end come and gone by so many days. */
const after = (way, n, more) => days(life(way, DAYAN_DAY - 2, more), n + 2);

/** Put down somewhere on any of the maps (whatever the walk there brings let go by). */
function stand(s, map, x, y, tod = 12) {
  clear(s);
  useMap(map);
  Object.assign(s.world, { map, x, y, region: null, fly: null, cross: null });
  E.ensureWorld(s);
  E.placeAt(s, x, y);
  clear(s);
  s.tod = tod;
  return s;
}
/** Walk up to a place at an hour and see to it: the card that comes up there, or null (its caption is said, and that is all). */
function see(s, id, tod = 12) {
  const p = POI_BY_ID[id];
  useMap(mapOf(p.region));
  stand(s, mapOf(p.region), ...(nearestOpen(s, p.x, p.y + 20) || [p.x, p.y + 20]), tod);
  E.interact(s, { kind: 'poi', id });
  return s.pending;
}
const caption = (s, id) => {
  const p = POI_BY_ID[id];
  return typeof p.text === 'function' ? p.text(s) : p.text;
};
/** Call on 衛長庚, or 衍九, wherever they are. */
function call(s, id) {
  clear(s);
  A.visit(s, id, { near: true });
  return s.pending;
}
const has = (s, text) => s.pending.choices.some((c) => c.text.includes(text));
/** Take a choice; what came of it (and on, if it leads somewhere). */
function take(s, text) {
  pickText(s, text);
  const said = s.pending?.result?.text || '';
  if (s.pending?.result) continueEvent(s);
  return said;
}
const heard = (s, re) => s.rumors.filter((r) => re.test(r.text));
const folk = (s, name) => E.folkInWorld(s).filter((f) => f.name === name);
/** Into the hall at an hour, once the first sight of it is behind you. */
const court = (s, tod) => see(s, 'hc_hall', tod).text;

// ── the day ──

test('三月初一 of 三千一百五十年: with no new ink the copies run out; with it on you they give up the search; with it theirs he writes for himself', () => {
  assert.deepEqual(dateOf(DAYAN_DAY), { year: 3150, month: 3, day: 1 });
  for (const [way, { how }] of Object.entries(WAYS)) {
    const s = life(way, DAYAN_DAY - 3);
    assert.equal(dayanDay(s), DAYAN_DAY, way);
    days(s, 2);
    assert.equal(dayanOf(s), null);
    assert.ok(!palaceEmpty(s) && !sameDay(s));
    days(s, 1);
    assert.deepEqual([dayanOf(s).how, dayanOf(s).day], [how, DAYAN_DAY], way);
    // (the court sits in the morning: he walks out of it at nine)
    s.tod = 6;
    assert.ok(!palaceEmpty(s));
    s.tod = 12;
    assert.equal(palaceEmpty(s), how !== 'same', way);
    assert.equal(sameDay(s), how === 'same', way);
  }
});

test('while the finger still hangs over its pool nothing comes to an end; then the first 三月初一 that is a hundred and fifty days after it is seen to', () => {
  const s = life(null, DAYAN_DAY - 3);
  assert.equal(dayanDay(s), null);
  days(s, 400);
  assert.equal(dayanOf(s), null);
  // seen to at the end of the ninth month: the next spring; three weeks later: the spring after that
  for (const [month, day, years] of [[9, 30, 1], [10, 20, 2]]) {
    const at = dayAt(150, month, day);
    const x = life('thrown', at, { done: at });
    assert.equal(dayanDay(x), dayAt(150 + years, 3, 1), `${month}/${day}`);
    days(x, dayanDay(x) - x.day - 1);
    assert.equal(dayanOf(x), null);
    days(x, 1);
    assert.equal(dayanOf(x).how, 'mute');
  }
});

test('with it on you, they look for a hundred years before they forget whom they are looking for; thrown into 歸墟 meanwhile, there is only the ink to run out', () => {
  const at = dayAt(120, 5, 5);
  const s = life('taken', at, { done: at });
  assert.equal(dayanDay(s), dayAt(221, 3, 1));
  days(s, dayAt(150) - at);
  assert.equal(dayanOf(s), null);
  s.flags.finger_thrown = true;
  // (that is less than a hundred and fifty days before the next one: the one after it)
  days(s, 430);
  assert.deepEqual([dayanOf(s).how, dateOf(dayanOf(s).day).month], ['mute', 3]);
});

test('a save that comes to it long after: it has not been yet; a 三月初一 at least a hundred and fifty days off, and then as for anyone', () => {
  const s = life('thrown', dayAt(180, 1, 10));
  days(s, 5);
  assert.equal(dayanOf(s), null);
  assert.equal(dayanDay(s), dayAt(181, 3, 1));
  assert.equal(heard(s, /大朝/).length, 0);
  // (kept, whatever is loaded in between)
  const t = migrate(JSON.parse(serialize(s)).s || JSON.parse(serialize(s)));
  assert.equal(dayanDay(t), dayAt(181, 3, 1));
  days(s, dayAt(181, 3, 1) - s.day);
  assert.deepEqual([dayanOf(s).how, dayanOf(s).day], ['mute', dayAt(181, 3, 1)]);
  assert.equal(heard(s, /大朝/).length, 1);
  assert.match(see(s, 'hc_hall').text, /冠冕/);
  assert.match(take(s, '翻一翻'), /天元三千一百九十三年二月三十/);
});

test('word of it: something is running out, then the day, then how the city gets on; nothing said twice; how it went is settled that day', () => {
  const WORD = {
    thrown: [/薄薄一冊/, /最後一頁/, /掃御階/, /把冠冕摘下來/, /米價/, /年號還用不用/, /修傘/],
    taken: [/薄薄一冊/, /新的尋人告示/, /掃御階/, /散了吧/, /米價/, /年號還用不用/, /修傘/],
    court: [/一枝筆/, /掃御階/, /兩個字：萬歲/, /今天的，已經送來了/, /第七下有點啞/],
  };
  for (const [way, list] of Object.entries(WORD)) {
    const s = life(way, DAYAN_DAY - 3 * YEAR);
    // (the list keeps only the last hundred and fifty: heard as they come)
    const all = new Set();
    for (let k = 0; k < 14 * 36; k++) {
      days(s, 10);
      for (const r of s.rumors) all.add(r);
    }
    const day = (re) => [...all].filter((r) => re.test(r.text)).map((r) => r.day);
    for (const re of list) assert.equal(day(re).length, 1, `${way} ${re}: ${day(re)}`);
    // in that order, but for the umbrellas (sooner or later)
    const order = list.filter((re) => !re.test('修傘')).map((re) => day(re)[0]);
    assert.deepEqual(order, order.slice().sort((a, b) => a - b), way);
  }
  // the finger thrown into 歸墟 afterwards brings nobody back to look for
  const s = after('taken', 20);
  s.flags.finger_thrown = true;
  days(s, 20);
  assert.equal(dayanOf(s).how, 'lost');
});

test('theirs: there is a ring to be drawn out at sea first (海上的血月); it is not before that is over; and no letter comes out of a palace that lives one day', () => {
  const at = dayAt(137, 9, 20);
  const s = life('court', at, { done: at });
  delete s.flags.sn_letter;
  delete s.vars.seaNightDay;
  delete s.vars.seaNight;
  // nobody knows yet when that will be: this is a long way off, and nothing is said of it
  assert.ok(dayanDay(s) - s.day > 500, `${dayanDay(s) - s.day}`);
  s.vars.seaNightDay = dayAt(138, 7, 15);
  assert.equal(dayanDay(s), dayAt(139, 3, 1));
  s.vars.seaNight = { done: true };
  assert.equal(dayanDay(s), dayAt(139, 3, 1));
  // the letter not sent when the day came: it is not sent
  const t = after('court', 40);
  delete t.flags.sn_letter;
  t.vars.seaNightDay = null;
  days(t, 60);
  assert.ok(!t.flags.sn_letter && !isScheduled(t, 'sn_letter'));
});

test('the small blood moons after the great one were 欽天監 trying its brush: none any more, once nobody is there to dip it', () => {
  const red = (s) => Array.from({ length: 240 }, (_, k) => bloodMoon(s, s.day - (s.day % 30) + 14 + 30 * k)).filter(Boolean).length;
  assert.ok(red(life('court', dayAt(60))) > 5);
  assert.equal(red(after('court', 40)), 0);
  assert.equal(red(after('thrown', 40)), 0);
});

// ── what an empty palace asks of anyone ──

test('an empty palace asks nobody for papers — the pass, the two arrays, the streets, the stair — and the sky over the city is anybody\'s', () => {
  const papers = (s) => {
    s.flags.ty_nopass = true;
    s.player.ls = 9999;
    const out = {};
    stand(s, 'zhongzhou', 4780, 2740);
    startEvent(s, 'gd_gate');
    out.pass = has(s, '過關');
    clear(s);
    startEvent(s, 'lj_array');
    out.array = has(s, '上陣') || has(s, '付靈石');
    clear(s);
    stand(s, 'tianyan', 2420, 2880);
    delete s.seen.ty_check;
    out.asked = pickEvent(s, 'arrive', 'waicheng') === 'ty_check';
    out.yamen = pickEvent(s, 'explore', 'waicheng', { poi: 'wc_yamen' }) === 'wc_pass';
    out.stair = pickEvent(s, 'arrive', 'huangcheng') === 'hc_guard';
    out.patrol = BEASTS.filter((b) => ['hc_patrol_a', 'qt_patrol_a'].includes(b.id) && b.cond(s)).length;
    return out;
  };
  const kept = { pass: false, array: false, asked: true, yamen: true, stair: true, patrol: 2 };
  const open = { pass: true, array: true, asked: false, yamen: false, stair: false, patrol: 0 };
  for (const way of ['destroyed', 'thrown', 'taken']) {
    assert.deepEqual(papers(life(way, DAYAN_DAY - 40)), kept, way);
    assert.deepEqual(papers(after(way, 40)), open, way);
  }
  // the palace that lives its one day still keeps the city's rules; only its own stair keeps nobody out any more
  assert.deepEqual(papers(after('court', 40)), { ...kept, stair: false, patrol: 0 });

  const sky = (s) => {
    s.player.items.feisuo = 1;
    stand(s, 'tianyan', 2700, 3000);
    s.player.mp = 9999;
    assert.ok(E.takeOff(s));
    for (let k = 0; k < 120 && !s.pending; k++) E.step(s, 0.1, null);
    return s.pending?.id || null;
  };
  assert.equal(sky(life('thrown', DAYAN_DAY - 40)), 'ty_nofly');
  assert.equal(sky(after('thrown', 40)), null);
  assert.equal(sky(after('court', 40)), 'ty_nofly');
});

test('nobody goes after the ink under the peak once there is none, or nobody to send', () => {
  const jars = (s) => {
    s.tod = 23;
    return BEASTS.find((b) => b.id === 'yz_jars_a').cond(s);
  };
  const face = (s) => {
    const p = see(s, 'hl_face', 23);
    return [/星衛提著瓦罐/.test(p.text), /往外滲/.test(p.text), has(s, '躲在柏樹後面')];
  };
  for (const way of ['destroyed', 'sealed', 'thrown', 'taken']) {
    const s = life(way, dayAt(20, 5, 5));
    assert.equal(jars(s), false, way);
    assert.deepEqual(face(s), [false, false, false], way);
  }
  // not seen to yet, or theirs: it seeps and they gather it; in the palace of the one day it only runs
  for (const way of [null, 'court']) {
    const s = life(way, dayAt(20, 5, 5));
    assert.equal(jars(s), true);
    assert.deepEqual(face(s), [true, true, true]);
  }
  const s = after('court', 40);
  assert.equal(jars(s), false);
  assert.deepEqual(face(s), [false, true, false]);
});

test('sitting down to it in the palace: not among the guards; not where every day is the same one; in an empty one, why not', () => {
  for (const id of ['huangcheng', 'qintianjian']) {
    assert.ok(canSecludeAt(life('thrown', DAYAN_DAY - 40), id), id);
    assert.match(canSecludeAt(after('court', 40), id), /每天過同一天/);
    assert.equal(canSecludeAt(after('thrown', 40), id), null);
  }
  const s = stand(after('taken', 40), 'tianyan', 2700, 1940);
  assert.equal(s.player.loc, 'huangcheng');
  assert.equal(A.seclusionBlocker(s), null);
});

test('the ladder up the peak: theirs, shut again but for a 客卿; the one day over, nobody sees who opens it; the palace empty, open; and what is at the top of it', () => {
  const words = (s) => {
    const foot = see(s, 'qt_stair').text;
    return [foot, see(s, 'yz_platform').text];
  };
  let [foot, top] = words(life('court', dayAt(40)));
  assert.match(foot, /「客卿。」/);
  assert.match(top, /「客卿。」/);
  const s = after('court', 40);
  [foot, top] = words(s);
  assert.match(foot, /看著你身後/);
  assert.match(top, /沒有人看見你/);
  dayanOf(s).free = s.day - 40;
  [foot, top] = words(s);
  assert.match(foot, /柵前沒有人了/);
  assert.match(top, /沒有人來舀了/);
  // on you; or thrown into 歸墟, and then not on you
  assert.match(words(life('taken', dayAt(40)))[1], /——在你身上。/);
  assert.match(words(life('thrown', dayAt(40)))[1], /也不在你身上/);
});

test('the board of the 京兆府 goes on; but nobody buys 星紋石 for 欽天監 or 紫芝 for the palace any more', () => {
  const jobs = (s) => {
    const all = new Map();
    for (let k = 0; k < 150; k++) for (const w of postings({ ...s, day: s.day + 10 * k }, 'tianyan')) all.set(w.id, w);
    return all;
  };
  const now = jobs(life('thrown', dayAt(40)));
  assert.match(now.get('t_star').text, /欽天監/);
  assert.match(now.get('t_zizhi').text, /宮裡/);
  assert.ok(!jobs(life('sealed', dayAt(40))).has('t_star'), 'closed when the finger was sealed back');
  for (const way of ['thrown', 'taken', 'court']) {
    const later = jobs(after(way, 40));
    assert.ok(!later.has('t_star') && later.size >= 6, way);
    for (const w of later.values()) {
      assert.equal(typeof w.text, 'string');
      if (way !== 'court') assert.ok(!/欽天監|宮裡|太監|令牌/.test(w.text) || /從前/.test(w.text), w.text);
    }
  }
});

test('what the city is, and what it holds against you, once there is nobody to hold it', () => {
  const said = (s) => `${FACTIONS.tianyan.desc(s)}${FACTIONS.tianyan.tiers[0][2]}`;
  assert.match(said(life('thrown', dayAt(40))), /大衍皇朝的都城。京城的人只認令牌和名號/);
  assert.match(FACTIONS.tianyan.desc(after('thrown', 40)), /從前是/);
  assert.match(FACTIONS.tianyan.desc(after('court', 40)), /大衍皇朝的都城/);
});

// ── that morning ──

/** That morning, standing there already when the hour comes: what comes up by itself. */
function morning(way, x, y, tod, map = 'tianyan') {
  const s = life(way, DAYAN_DAY - 1);
  days(s, 1);
  stand(s, map, x, y, tod);
  E.step(s, 0.05, null);
  return s;
}

test('mute: that morning he comes down the stair with nothing on his head, and he is hungry; on that day only, in the city or on the stair', () => {
  let s = morning('thrown', 2700, 2560, 6);
  assert.equal(s.pending, null, 'not before nine');
  s.tod = 9.5;
  E.step(s, 0.05, null);
  assert.equal(s.pending?.id, 'dy_walk');
  assert.match(s.pending.text, /御階上下來一個人/);
  assert.match(s.pending.text, /「餓。」他說。/);
  assert.equal(speakerOf(s, s.pending)?.look, 'last_emperor');
  assert.match(take(s, '給他一塊餅'), /欠你三文/);
  assert.ok(s.flags.dy_met && s.flags.dy_owes);
  E.step(s, 0.05, null);
  assert.equal(s.pending, null, 'once');
  // in the streets
  s = morning('thrown', 2700, 3240, 11);
  assert.equal(s.pending?.id, 'dy_walk');
  assert.ok(!/御階上下來/.test(s.pending.text));
  assert.match(take(s, '你想去哪裡'), /「不知道。」/);
  assert.ok(s.flags.dy_met && !s.flags.dy_owes);
  // after dark, out on the road, or the day after: nobody
  assert.equal(morning('thrown', 2700, 3240, 21).pending, null);
  assert.equal(morning('thrown', 720, 3180, 11).pending, null);
  s = morning('thrown', 2700, 3240, 6);
  days(s, 1);
  s.tod = 11;
  E.step(s, 0.05, null);
  assert.equal(s.pending, null);
});

test('lost: that morning they all come down with their hats under their arms', () => {
  const s = morning('taken', 2700, 3240, 10);
  assert.equal(s.pending?.id, 'dy_leave');
  assert.match(s.pending.text, /散了/);
  assert.match(take(s, '找到了嗎'), /「尋誰？」/);
  // (and nothing of the kind where he wrote his two words)
  assert.equal(morning('court', 2700, 3240, 10).pending, null);
});

// ── the hall ──

test('the empty hall: the crown on the chair, as the years go by; sit down on it; what is left lying about', () => {
  const s = after('thrown', 40);
  let p = see(s, 'hc_hall');
  assert.equal(p.id, 'dy_hall');
  assert.match(p.text, /還沒有落灰/);
  assert.equal(speakerOf(s, p), null);
  assert.match(take(s, '翻一翻'), /天元三千一百五十年二月三十/);
  see(s, 'hc_hall');
  const mind = s.player.mind;
  assert.match(take(s, '坐一會兒'), /一句也想不出來/);
  assert.ok(s.player.mind > mind || mind >= 100);
  see(s, 'hc_hall');
  assert.match(take(s, '坐一會兒'), /椅子還是很硬/);
  days(s, 3 * YEAR);
  assert.match(see(s, 'hc_hall').text, /灰/);
  days(s, 12 * YEAR);
  assert.match(see(s, 'hc_hall').text, /麻雀/);
  days(s, 50 * YEAR);
  p = see(s, 'hc_hall');
  assert.match(p.text, /「眾卿平身。」/);
  assert.match(take(s, '跪在最後'), /平了身/);

  const t = after('taken', 40);
  assert.match(see(t, 'hc_hall').text, /笏板/);
  assert.match(take(t, '翻過'), /下朝買魚/);
});

test('萬歲: the same day by the hour, to the letter, whatever day it is; nobody sees you', () => {
  const s = after('court', 40);
  const p = see(s, 'hc_hall', 7);
  assert.equal(p.id, 'dy_hall');
  assert.match(p.text, /相似度：百分之一百/);
  const once = [7, 12, 18, 22].map((h) => court(s, h));
  assert.match(once[0], /「衛監正呢？」/);
  assert.match(once[1], /知道了/);
  assert.match(once[2], /明天還是那條魚/);
  assert.match(once[3], /朕要去看海/);
  assert.equal(new Set(once).size, 4);
  days(s, 63 * YEAR + 17);
  assert.deepEqual([7, 12, 18, 22].map((h) => court(s, h)), once);
  assert.equal(new Set([take(s, '咳一聲'), (see(s, 'hc_hall', 22), take(s, '咳一聲'))]).size, 1);
});

test('萬歲: the two words have never dried; a hand laid over them stops the day; he asks what day it is; the page can be taken, or left', () => {
  const s = after('court', 63 * YEAR);
  see(s, 'hc_hall', 12);
  take(s, '走到案前');
  assert.equal(s.pending.step, 'desk');
  assert.match(s.pending.text, /萬歲/);
  const said = take(s, '蓋住');
  assert.match(said, /殿裡一下子靜了/);
  assert.equal(s.pending.step, 'wake');
  assert.match(s.pending.text, /今天是哪一天/);
  assert.equal(speakerOf(s, s.pending)?.look, 'huangdi');
  const { year } = dateOf(s.day);
  const told = take(s, '天元');
  assert.match(told, new RegExp(`六十${year - 3210 === 0 ? '' : '[一二三四]'}年`));
  assert.match(told, /原來是一天/);
  // he does not mind it so much
  assert.match(take(s, '留在這一天'), /朕本來明天要去看海/);
  assert.equal(s.pending.step, 'wake');
  assert.ok(!has(s, '留在這一天'));
  // left as it is
  assert.match(take(s, '把手拿開'), /接著/);
  assert.equal(s.pending, null);
  assert.ok(sameDay(s) && !s.player.items.wansui_page);
  // taken: and it goes on all the same
  see(s, 'hc_hall', 12);
  take(s, '走到案前');
  take(s, '蓋住');
  assert.match(take(s, '拿走'), /會有明天/);
  assert.equal(s.player.items.wansui_page, 1);
  assert.ok(ITEMS.wansui_page.keep);
  assert.ok(sameDay(s));
  assert.match(court(s, 7), /「衛監正呢？」/);
  // and may be put back
  take(s, '走到案前');
  assert.match(s.pending.text, /缺了一張/);
  take(s, '放回去');
  assert.ok(!s.player.items.wansui_page);
});

/** The page taken from the desk, in your bag. */
function withPage(n = 40, seed = 77) {
  const s = after('court', n, { seed });
  see(s, 'hc_hall', 12);
  take(s, '走到案前');
  take(s, '蓋住');
  take(s, '拿走');
  clear(s);
  assert.equal(s.player.items.wansui_page, 1);
  return s;
}

test('the great river washes ink: at any of its piers the page goes under and the day is over; or not yet, and the ferryman is there as ever', () => {
  for (const id of ['ferry_pier', 'hg_pier', 'jk_pier', 'isle_fisher']) {
    const s = withPage();
    let p = see(s, id, 12);
    assert.equal(p.id, 'dy_wash', id);
    assert.equal(speakerOf(s, p), null);
    if (has(s, '先不')) {
      take(s, '先不');
      assert.ok(s.pending && s.pending.id !== 'dy_wash', `${id}: ${s.pending?.id}`);
    } else assert.equal(id, 'isle_fisher');
    assert.ok(sameDay(s));
    p = see(s, id, 12);
    assert.match(take(s, '按進水裡'), /往東流/);
    assert.ok(!s.player.items.wansui_page);
    assert.equal(dayanOf(s).free, s.day);
    assert.ok(!sameDay(s));
    // (nothing of it at the pier after that)
    assert.notEqual(see(s, id, 12)?.id, 'dy_wash');
  }
});

test('washed: 三月初二 at last; a month of finding their shoes; then he goes to see the sea, and they go home', () => {
  const s = withPage(63 * YEAR);
  see(s, 'ferry_pier');
  take(s, '按進水裡');
  days(s, 5);
  assert.equal(heard(s, /三月初二/).length, 1);
  assert.ok(!sameDay(s) && !palaceEmpty(s));
  let p = see(s, 'hc_hall', 8);
  assert.equal(p.id, 'dy_hall');
  assert.match(p.text, /他笑了/);
  assert.equal(speakerOf(s, p)?.look, 'huangdi');
  clear(s);
  days(s, 32);
  assert.ok(palaceEmpty(s));
  assert.equal(heard(s, /看海/).length, 1);
  assert.match(heard(s, /太爺爺/)[0].text, /家門/);
  p = see(s, 'hc_hall', 8);
  assert.ok(!/冠冕/.test(p.text), 'he has it on');
  assert.ok(s.flags.qintian_disbanded);
});

// ── what became of him ──

test('by the sea, his crown on still: nobody has ever told him how it comes off; five and thirty years of days that are not the same; then a chair', () => {
  const s = withPage(63 * YEAR);
  assert.equal(see(s, 'ws_pier'), null);
  see(s, 'hg_pier');
  take(s, '按進水裡');
  days(s, 45);
  assert.equal(lastEmperor(s).at, 'sea');
  let p = see(s, 'ws_pier', 10);
  assert.equal(p.id, 'dy_sea');
  assert.equal(folk(s, '看海的人').length, 1);
  assert.equal(speakerOf(s, p)?.look, 'last_crowned');
  assert.match(take(s, '簪子'), /「這麼大。」/);
  assert.ok(s.flags.dy_crown_off);
  days(s, 30);
  p = see(s, 'ws_pier', 10);
  assert.equal(speakerOf(s, p)?.look, 'last_seer');
  clear(s);
  const said = new Set();
  for (let k = 0; k < 6; k++) {
    said.add(see(s, 'ws_pier', 10).text);
    clear(s);
    days(s, 40);
  }
  assert.ok(said.size >= 3, 'not the same from one day to the next');
  days(s, 36 * YEAR);
  assert.equal(lastEmperor(s), null);
  assert.equal(see(s, 'ws_pier', 10), null);
  assert.equal(folk(s, '看海的人').length, 0);
  assert.match(caption(s, 'ws_pier'), /椅子/);
});

test('in the field, the one crooked patch: he owes you three 文; or does not know you, and tells you of the sparrow; it stays crooked after him', () => {
  const s = life('thrown', DAYAN_DAY - 1);
  days(s, 1);
  stand(s, 'tianyan', 2700, 3240, 10);
  startEvent(s, 'dy_walk');
  take(s, '給他一塊餅');
  // (that spring he is only on his way)
  assert.equal(see(s, 'jj_field')?.id, undefined);
  days(s, 380);
  assert.equal(lastEmperor(s).at, 'field');
  let p = see(s, 'jj_field', 9);
  assert.equal(p.id, 'dy_field');
  assert.equal(folk(s, '插秧的人').length, 1);
  assert.equal(speakerOf(s, p)?.look, 'last_farmer');
  const ls = s.player.ls;
  assert.match(p.text, /一，二，三/);
  assert.equal(s.player.ls, ls, 'three 文 are not 靈石');
  assert.ok(!s.flags.dy_owes);
  clear(s);
  days(s, 20);
  assert.ok(!/一，二，三/.test(see(s, 'jj_field', 9).text), 'paid is paid');

  const t = after('destroyed', 400);
  p = see(t, 'jj_field', 9);
  assert.match(p.text, /替人念稿子/);
  assert.match(take(t, '怎麼不念了'), /那隻麻雀/);
  // not by night
  assert.equal(see(t, 'jj_field', 23), null);
  days(t, 27 * YEAR);
  assert.match(see(t, 'jj_field', 9).text, /老了/);
  days(t, 12 * YEAR);
  assert.equal(lastEmperor(t), null);
  assert.equal(see(t, 'jj_field', 9), null);
  assert.match(caption(t, 'jj_field'), /一直是歪的/);
});

test('lost: the old clerk puts up the last of the notices; it is you; the reward has been waiting since the year it was offered', () => {
  // from the year after, until that day, the notice is on the wall
  assert.ok(!/尋：/.test((life('taken', dayAt(11, 6, 1)), caption(life('taken', dayAt(11, 6, 1)), 'wc_yamen'))));
  assert.match(caption(life('taken', dayAt(13, 6, 1)), 'wc_yamen'), /天元三千零二十三年，上過玉指峰頂的人/);
  assert.ok(!/尋：/.test(caption(life('thrown', dayAt(13, 6, 1)), 'wc_yamen')));

  const s = after('taken', 40);
  let p = see(s, 'wc_yamen');
  assert.equal(p.id, 'dy_notice');
  assert.equal(speakerOf(s, p)?.look, 'clerk');
  assert.match(take(s, '不知道'), /我貼了四十年/);
  p = see(s, 'wc_yamen');
  assert.equal(p.id, 'dy_notice');
  const ls = s.player.ls;
  const said = take(s, '「我。」');
  assert.match(said, /是你啊/);
  assert.match(said, /天元三千零二十四年，朝廷撥下來的/);
  assert.equal(s.player.ls, ls + 1);
  assert.equal(see(s, 'wc_yamen'), null);
  assert.match(caption(s, 'wc_yamen'), /漿糊印子/);
  // or nobody ever tells him
  const t = after('taken', 12 * YEAR);
  assert.equal(see(t, 'wc_yamen'), null);
  assert.match(caption(t, 'wc_yamen'), /漿糊印子/);
});

test('lost: the one who had no home to go to mends umbrellas in the gateway: what he had said was that the notice should come down', () => {
  const s = after('taken', 10);
  let p = see(s, 'hc_gate', 10);
  assert.equal(p.id, 'dy_gate');
  assert.equal(speakerOf(s, p)?.look, 'last_emperor');
  assert.equal(folk(s, '坐在門洞裡的人').length, 1);
  assert.match(p.text, /「都走了。」/);
  take(s, '散了吧');
  assert.match(s.pending.text, /我說的是那張告示/);
  clear(s);
  days(s, 2 * YEAR);
  p = see(s, 'hc_gate', 10);
  assert.equal(speakerOf(s, p)?.look, 'last_mender');
  assert.equal(folk(s, '修傘的').length, 1);
  const ls = s.player.ls;
  assert.match(take(s, '修一把傘'), /國庫/);
  assert.equal(s.player.ls, ls - 1);
  days(s, 45 * YEAR);
  assert.equal(lastEmperor(s), null);
  p = see(s, 'hc_gate', 10);
  assert.match(p.text, /他從前當過皇帝/);
  assert.notEqual(speakerOf(s, p)?.look, 'last_mender');
  // mute: some ten years on, a mender of umbrellas like any other
  const t = after('thrown', 40);
  assert.equal(see(t, 'hc_gate', 10), null);
  days(t, 11 * YEAR);
  assert.equal(see(t, 'hc_gate', 10).id, 'dy_gate');
  assert.ok(!/皇帝/.test(t.pending.text));
  assert.equal(folk(t, '修傘的').length, 1);
});

// ── those who knew the house ──

test('衛長庚, wherever he went, has one thing to say of it; and to one who might, how the one day could be brought to an end', () => {
  const SAID = { destroyed: /萬歲/, sealed: /我沒有算到/, thrown: /辭官的摺子/, taken: /在他手上/, court: /告假/ };
  for (const [way, re] of Object.entries(SAID)) {
    const s = after(way, 60);
    stand(s, mapOf(WAYS[way].wei), ...{ jingluo: [2700, 2300], wangchao: [2575, 1935], qintianjian: [2660, 1700] }[WAYS[way].wei]);
    const p = call(s, 'wei_changgeng');
    assert.equal(p.id, 'wei_dayan', way);
    let all = p.text;
    for (let k = 0; k < 6 && s.pending?.id === 'wei_dayan'; k++) all += take(s, s.pending.choices[0].text) + (s.pending?.text || '');
    assert.match(all, re, way);
    // once
    assert.notEqual(call(s, 'wei_changgeng')?.id, 'wei_dayan', way);
  }
  const s = after('court', 60);
  stand(s, 'tianyan', 2660, 1700);
  call(s, 'wei_changgeng');
  let all = '';
  for (let k = 0; k < 6 && s.pending; k++) all += take(s, s.pending.choices[0].text) + (s.pending?.text || '');
  assert.match(all, /沒有乾/);
  // and once it is over: somebody turned round and looked at him
  s.player.items.wansui_page = 1;
  see(s, 'hg_pier');
  take(s, '按進水裡');
  days(s, 3);
  stand(s, 'tianyan', 2660, 1700);
  assert.match(call(s, 'wei_changgeng').text, /一個一個地回過頭來/);
});

test('衛長庚 afterwards: what you know of him, what the 命簿 has for him, the last step of his story', () => {
  const KNOWN = { destroyed: /自己走出去/, sealed: /沒有算到/, thrown: /辭官/, taken: /沒有一個人來問/, court: /告一次假/ };
  const known = (s) => pastOf(s, 'wei_changgeng').join('\n');
  const steps = (s) => storiesOf(s).find((x) => x.id === 'wei').steps.length;
  for (const [way, re] of Object.entries(KNOWN)) {
    const s = after(way, 60);
    assert.ok(!re.test(known(s)), way);
    const n = steps(s);
    dayanOf(s).wei = 1;
    assert.match(known(s), re, way);
    assert.ok(!/undefined|NaN/.test(known(s)));
    assert.equal(steps(s), n + 1, way);
  }
  assert.match(fateLine(after('court', 60), 'wei_changgeng'), /告假/);
  const s = after('court', 60);
  Object.assign(dayanOf(s), { free: s.day - 3, wei: 2 });
  assert.match(known(s), /回過頭來看他/);
  assert.match(fateLine(s, 'wei_changgeng'), /來了/);
  // his papers, handed in to you, or to himself
  const t = after('thrown', 60);
  assert.ok(!/准/.test(fateLine(t, 'wei_changgeng')));
  dayanOf(t).wei = 1;
  assert.match(fateLine(t, 'wei_changgeng'), /辭官。准。/);
});

test('衍九 hears of it: who was the first', () => {
  const CHOICE = { thrown: ['大衍沒有了', /他才是第一個/], taken: ['大衍沒有了', /你比我值錢/], court: ['同一天', /不用數/] };
  for (const [way, [text, re]] of Object.entries(CHOICE)) {
    const s = life(way, DAYAN_DAY - 5);
    s.flags.yj_copy = true;
    s.npcs.yan_jiu.met = true;
    s.npcs.yan_jiu.loc = 'houmen';
    assert.equal(call(s, 'yan_jiu').id, 'yj_visit');
    assert.ok(!has(s, text));
    clear(s);
    days(s, 10);
    call(s, 'yan_jiu');
    assert.match(take(s, text), re, way);
    call(s, 'yan_jiu');
    assert.ok(!has(s, text), 'told');
    if (way !== 'court') continue;
    dayanOf(s).free = s.day - 60;
    call(s, 'yan_jiu');
    assert.match(take(s, '看海'), /他會喜歡的/);
  }
});

// ── who stands where ──

test('the guards along the stair: there in every life; every other one gone once the finger was destroyed; not while they are out looking for you; not over an empty palace', () => {
  const guards = (s) => {
    stand(s, 'tianyan', 2700, 2300);
    return folk(s, '禁軍').length;
  };
  const all = guards(life(null, dayAt(9)));
  assert.ok(all >= 8, `${all}`);
  assert.equal(guards(life('sealed', dayAt(40))), all);
  assert.equal(guards(life('destroyed', dayAt(40))), all / 2);
  const s = life('thrown', dayAt(40));
  s.flags.hc_wanted = true;
  assert.equal(guards(s), 0);
  assert.equal(guards(after('thrown', 40)), 0);
  const t = after('court', 40);
  assert.equal(guards(t), all);
  dayanOf(t).free = t.day - 3;
  assert.equal(guards(t), all);
  dayanOf(t).free = t.day - 40;
  assert.equal(guards(t), 0);
  // the captain at the foot of it asks the empty place beside you; a little later, nobody; long after, he is not there
  const captain = (s) => {
    stand(s, 'tianyan', 2700, 2520);
    return E.folkInWorld(s).find((f) => f.id === 'hc_captain') || null;
  };
  assert.match(folkChat(life('court', dayAt(40)), captain(life('court', dayAt(40)))), /腰牌/);
  const u = after('court', 40);
  assert.match(folkChat(u, captain(u)), /那裡沒有人/);
  const v = after('thrown', 400);
  assert.equal(captain(v).name, '從前的校尉');
  assert.match(captain(v).chat.join('\n'), /說慣了/);
  days(v, 31 * YEAR);
  assert.equal(captain(v), null);
});

test('an empty stair: from the next year on, two children counting the steps, one up and one down, by day', () => {
  const kids = (s, tod) => {
    stand(s, 'tianyan', 2700, 2300, tod);
    return folk(s, '數台階的小孩').length;
  };
  const s = after('taken', 40);
  assert.equal(kids(s, 12), 0);
  days(s, 400);
  assert.equal(kids(s, 12), 2);
  assert.equal(kids(s, 23), 0);
  assert.equal(kids(after('court', 440), 12), 0);
});

test('up the stair of the one day: a spear comes down beside you, for somebody who is not there; once', () => {
  const s = after('court', 40);
  delete s.seen.dy_steps;
  useMap('tianyan');
  E.placeAt(s, 2700, 2300);
  assert.equal(s.pending?.id, 'dy_steps');
  assert.match(s.pending.text, /送菜的/);
  assert.equal(speakerOf(s, s.pending)?.look, 'imperial_guard');
  clear(s);
  E.placeAt(s, 2700, 3000);
  clear(s);
  E.placeAt(s, 2700, 2300);
  assert.notEqual(s.pending?.id, 'dy_steps');
});

// ── the words of the land ──

test('nothing said anywhere in the capital\'s land speaks of guards, papers or the shut sky as if they were there still, once they are not; and something is always said', () => {
  const REGIONS = ['ty_road', 'waicheng', 'huangcheng', 'qintianjian', 'yuzhi', 'jinyuan', 'jingjiao', 'ty_wilds'];
  const words = (s) => {
    useMap('tianyan');
    const out = [];
    for (const r of REGIONS) {
      out.push([`desc ${r}`, descOf(s, r)]);
      const lists = { ambient: E.ambientLines(s, r), flavor: flavorLines(s, r) };
      if (['ty_road', 'waicheng', 'jingjiao'].includes(r)) Object.assign(lists, { folk: folkLines(s, r), calls: r === 'ty_road' ? ['-'] : callLines(s, r) });
      for (const [k, list] of Object.entries(lists)) {
        assert.ok(list.length > 0, `${k} ${r}: nothing`);
        for (const t of list) out.push([`${k} ${r}`, t]);
      }
    }
    for (const p of POIS) if (REGIONS.includes(p.region) && !p.action) out.push([p.id, caption(s, p.id) || '']);
    stand(s, 'tianyan', 2700, 2560);
    for (const f of E.folkInWorld(s)) if (f.extra) for (const t of f.chat) out.push([f.id, t]);
    return out;
  };
  const THERE = /禁軍|星衛|戒嚴|令牌|禁空|星官們|翻紙的聲音/;
  const GONE = /從前|不用|沒有|不要|空的|爛|倒了/;
  for (const [way, n] of [['destroyed', 40], ['sealed', 400], ['thrown', 5 * YEAR], ['taken', 90 * YEAR]]) {
    for (const [where, t] of words(after(way, n))) if (THERE.test(t)) assert.match(t, GONE, `${way}: ${where}: ${t}`);
  }
  for (const n of [40, 80 * YEAR]) words(after('court', n));
  // 欽天監 gone since the finger was sealed back, the court still there: nobody copies in the star hall
  const s = life('sealed', dayAt(60));
  assert.ok(!/低著頭抄寫/.test(caption(s, 'qt_hall')));
  assert.match(caption(life('thrown', dayAt(60)), 'qt_hall'), /低著頭抄寫/);
  assert.match(bioOf(after('taken', 40).npcs.wei_changgeng, after('taken', 40)), /從前是欽天監的監正/);
});

// ── being told; what is kept of it ──

test('the goal line: ten days before, if it has been talked of; the hall, until you have seen it; and the page in your bag, where it can be washed', () => {
  const s = life('thrown', DAYAN_DAY - 200);
  const goal = () => {
    s.player.hp = 99999;
    clear(s);
    return nextGoal(s)?.key || '';
  };
  days(s, 170);
  assert.ok(!goal().startsWith('dayan'));
  days(s, 22);
  assert.equal(goal(), 'dayan:day');
  days(s, 20);
  const seen = new Set();
  for (let k = 0; k < 5; k++) {
    seen.add(goal());
    days(s, 10);
  }
  assert.ok([...seen].some((k) => k === 'dayan:hall') || nextGoal(s).key !== 'free', [...seen].join());
  see(s, 'hc_hall');
  clear(s);
  assert.notEqual(goal(), 'dayan:hall');

  const t = withPage();
  stand(t, 'zhongzhou', 900, 3870);
  t.player.hp = 99999;
  const g = nextGoal(t);
  assert.equal(g.key, 'dayan:page');
  assert.match(g.why, /洗得掉墨/);
});

test('the annals have how it ended; and a different end each way', () => {
  const texts = new Set();
  for (const way of ['thrown', 'taken', 'court']) {
    const s = life(way, DAYAN_DAY - 5);
    assert.ok(!annalsOf(s).have.some((a) => a.id === 'dayan_end'));
    days(s, 10);
    const a = annalsOf(s).have.find((x) => x.id === 'dayan_end');
    assert.ok(a, way);
    texts.add(a.text);
    if (way !== 'court') continue;
    dayanOf(s).free = s.day;
    const b = annalsOf(s).have.find((x) => x.id === 'dayan_end').text;
    assert.notEqual(b, a.text);
    texts.add(b);
  }
  assert.equal(texts.size, 4);
});

test('it is all kept in the save, and an older save has nothing of it', () => {
  const s = after('court', 40);
  const t = migrate(JSON.parse(serialize(s)).s || JSON.parse(serialize(s)));
  assert.deepEqual(t.vars.dayan, s.vars.dayan);
  assert.ok(sameDay(t));
  for (const x of [{}, { vars: {}, flags: {} }, { vars: {}, flags: { finger_done: true }, day: 9000, tod: 8 }]) {
    assert.equal(dayanOf(x), null);
    assert.ok(!palaceEmpty(x) && !sameDay(x) && !lastEmperor(x));
  }
});

test('what is left for later is not said', () => {
  const ALL = ['dy_walk', 'dy_leave', 'dy_hall', 'dy_wash', 'dy_sea', 'dy_field', 'dy_notice', 'dy_gate', 'dy_steps', 'wei_dayan'];
  for (const id of ALL) {
    assert.ok(EVENTS[id], id);
    const code = JSON.stringify(EVENTS[id], (_, v) => (typeof v === 'function' ? String(v) : v));
    assert.ok(!/劍仙|師徒|徒弟|紙的背面|飛升|天門|化神/.test(code), id);
  }
});

test('no year is written down that would be wrong in another life', () => {
  for (const id of ['dy_walk', 'dy_leave', 'dy_hall', 'dy_wash', 'dy_sea', 'dy_field', 'dy_notice', 'dy_gate', 'dy_steps', 'wei_dayan']) {
    const code = JSON.stringify(EVENTS[id], (_, v) => (typeof v === 'function' ? String(v) : v));
    assert.ok(!/天元三千[一零]/.test(code), id);
  }
  assert.equal(START_YEAR, 3012);
  assert.ok(typeof choose === 'function');
});

test('his face is one and the same wherever he gets to: painted with the crown and without; his robe loses its yellow, his skin takes the sun, his hair goes white', () => {
  const pic = (s) => pictureOfLook(lastLook(s));
  const [crowned, bare] = ['tianjiao', 'last_emperor'].map((k) => `faces/${PAINTED[k].file}`);
  const at = (way, years, crownOff) => {
    const s = after(way, 5);
    if (way === 'court') Object.assign(dayanOf(s), { free: s.day - 60 });
    if (crownOff) s.flags.dy_crown_off = true;
    s.day += years * YEAR;
    return s;
  };
  assert.deepEqual([pic(at('court', 2)).file, pic(at('court', 2, true)).file, pic(at('thrown', 2)).file, pic(at('taken', 2)).file], [crowned, bare, bare, bare]);
  // (dyed, each in his own way)
  const dyes = [['court', 2, true], ['thrown', 2], ['taken', 2], ['taken', 0]].map((x) => String(pic(at(...x)).dye));
  assert.equal(new Set(dyes).size, 4);
  assert.ok(pic(at('thrown', 2)).tan && pic(at('court', 2)).tan && !pic(at('taken', 2)).tan);
  for (const x of [['court', 27, true], ['court', 27], ['thrown', 27], ['taken', 27]]) assert.ok(pic(at(...x)).grey > 0.5 && !pic(at(x[0], 5, x[2])).grey, String(x));
});
