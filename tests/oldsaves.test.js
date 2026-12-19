// Saves made by the builds players have actually played (tests/fixtures: each made by playing the long-play
// test of that build — 1.3 「血月」, 2.0 「出海」 and 2.1 「命中注定」 — and saving where it stopped), loaded into this one: what
// they are given on loading, and that they play on (walking about, sitting out days, saving and loading) with
// nothing thrown.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/world/explore.js';
import { parseSave, serialize } from '../src/core/save.js';
import { isScheduled } from '../src/core/schedule.js';
import { useMap, CROSSINGS, wayFrom } from '../src/world/atlas.js';
import { mapOf } from '../src/world/map.js';
import { firstStrokeDay, lineOf, WRITE_AFTER } from '../src/world/page.js';
import { shenOpen, shenKnown, shenChoices } from '../src/world/shentong.js';
import { checkFeats } from '../src/world/feats.js';
import { resolvePending, waitUntil, finish, pickText } from './helpers.js';
import { BEATS3, BANXIAN_DAY } from '../src/world/beats3.js';
import { seaNightDone } from '../src/world/night.js';
import { heightAt } from '../src/world/height.js';
import { pools } from '../src/core/body.js';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

/** Play on a while: walk about, sit out some days, save and load now and then (as the long plays do). */
function playOn(s, steps, seed, until = () => false) {
  let r = seed * 7919;
  const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let k = 0; k < steps && !s.dead && !until(s); k++) {
    if (s.pending || s.rtFight) {
      resolvePending(s, (opts) => opts[Math.floor(rnd() * opts.length)], rnd() < 0.8 ? 'won' : 'lost');
      continue;
    }
    const q = rnd();
    if (q < 0.55) {
      const a = rnd() * Math.PI * 2;
      for (let f = 0; f < 45 && !s.pending && !s.dead; f++) E.step(s, 1 / 30, { x: Math.cos(a), y: Math.sin(a) });
    } else if (q < 0.85) {
      waitUntil(s, s.day + 3 + Math.floor(rnd() * 30));
      for (let f = 0; f < 5 && !s.pending && !s.dead; f++) E.step(s, 1 / 30, null);
    } else {
      s = parseSave(serialize(s));
      E.ensureWorld(s);
    }
  }
  return s;
}

test('a 1.3 save (天衍城, a 金丹 four years past the night, 3441 見聞): 七級 and its remembering the sea; the first stroke comes ashore, and the page opens with the line about the 元嬰 on it; it plays on', () => {
  let s = parseSave(fixture('save-1.3.json'));
  try {
    assert.ok(s, 'it loads');
    E.ensureWorld(s);
    assert.equal(s.world.map, 'tianyan');
    assert.equal(s.player.realm, 3);
    assert.ok(s.flags.blood_night_done);
    // 見聞 past 3200: 七級, its remembering on its way
    assert.equal(s.sys.lv, 7);
    assert.ok(isScheduled(s, 'sys_seven'));
    // nothing yet of the page; its first stroke long due
    assert.equal(s.vars.page, undefined);
    assert.ok(firstStrokeDay(s) <= s.day);
    // (成就, the first time asked: caught up quietly)
    assert.deepEqual(checkFeats(s), []);
    s = playOn(s, 120, 31, (x) => !!x.vars.page);
    assert.ok(s.flags.page_first, 'the first stroke came');
    assert.ok(s.vars.page, 'and the page opened');
    s = playOn(s, 60, 32, (x) => !!lineOf(x, 'ying'));
    const ying = lineOf(s, 'ying');
    assert.ok(ying && ying.due == null, 'a 金丹: the line about the 元嬰 is on the page, with no day of its own');
    s = playOn(s, 160, 33);
    assert.ok(!s.dead);
    assert.ok(s.flags.sys_seven_seen, 'the system remembered the sea');
  } finally {
    useMap('donghuang');
  }
});

test('a 2.0 save (an 元嬰 out on the sea, the first stroke on its page): the page opens on loading, its next line a month or two on; 神通格 open with 瞬移; ashore, the hand writes the first line; it plays on', () => {
  let s = parseSave(fixture('save-2.0.json'));
  try {
    assert.ok(s, 'it loads');
    E.ensureWorld(s);
    assert.equal(s.world.map, 'wuhai');
    assert.equal(s.player.realm, 4);
    assert.ok(s.flags.page_first);
    // the page's book-keeping, opened on loading: nothing written yet, the hand's next stroke a month or two on
    assert.ok(s.vars.page);
    assert.equal(s.vars.page.lines.length, 0);
    const w = s.sched.find((x) => x.ev === 'pg_write');
    assert.ok(w && w.due - s.day >= WRITE_AFTER[0] && w.due - s.day <= WRITE_AFTER[1], 'the next line on its way');
    // an 元嬰 from before there were 神通: the 格 is open, and 瞬移 came with the 元嬰
    assert.ok(shenOpen(s));
    assert.ok(shenKnown(s).includes('shunyi'));
    assert.ok(shenChoices(s).includes('shunyi'));
    assert.deepEqual(checkFeats(s), []);
    // up the river, ashore (the hand writes you at night, ashore)
    const way = Object.keys(CROSSINGS).find((id) => mapOf(wayFrom(id)) === 'wuhai' && CROSSINGS[id].to !== 'wuhai');
    resolvePending(s);
    assert.ok(E.crossTo(s, way), `up the river by ${way}`);
    E.step(s, 0.05, null);
    resolvePending(s);
    assert.notEqual(s.world.map, 'wuhai');
    s = playOn(s, 200, 41, (x) => x.vars.page.lines.length > 0);
    assert.ok(s.vars.page.lines.length > 0, 'the hand wrote a line');
    assert.ok(lineOf(s, 'manual')?.due > 0, 'the first line, 《潮生訣》, with its day');
    s = playOn(s, 160, 42);
    assert.ok(!s.dead);
  } finally {
    useMap('donghuang');
  }
});

/** Rest where you are (two hours at a time) until this card comes up, whatever else comes on the way seen to. */
function restUntil(s, id, tries = 600) {
  for (let k = 0; k < tries && s.pending?.id !== id; k++) {
    if (s.pending || s.rtFight) finish(s);
    else E.rest(s, 2);
  }
  return s.pending?.id === id;
}

test('a 2.1 save (a 金丹 in 3025, the finger given to the court, two lines on its page, out at 江口): 2.2 comes in — the court\'s letter within the month, 歸墟一帶 there and none of it known, the bone ship to it; the third chapter\'s years come as they should, on to 3063; it plays on', () => {
  let s = parseSave(fixture('save-2.1.json'));
  try {
    assert.ok(s, 'it loads');
    E.ensureWorld(s);
    assert.equal(s.world.map, 'wuhai');
    assert.equal(s.player.realm, 3);
    assert.ok(s.flags.finger_court && s.player.items.qintian_jinpai, 'the court\'s 客卿, with its gold plate');
    assert.ok(s.vars.page?.lines.length >= 2, 'its page written');
    // nothing of the third chapter's years before their day; 歸墟一帶's places there, none known
    assert.ok(s.day < BANXIAN_DAY);
    assert.deepEqual(s.vars.beats3 || [], []);
    for (const id of ['jingluo', 'fudao', 'aobei', 'gx_haishi', 'gx_shizhu', 'gx_chencheng', 'gx_rim', 'gx_sea']) assert.ok(!s.nodes[id]?.known, `${id} not known yet`);
    // 欽天監's letter within the month: the night, the next 七月十五 half a year off at the least
    const d0 = s.day;
    assert.ok(restUntil(s, 'sn_letter'), 'the letter');
    assert.ok(s.day - d0 <= 32, `within the month (${s.day - d0} days)`);
    pickText(s, '站到城那一邊');
    finish(s);
    assert.ok(s.vars.seaNightDay - s.day >= 170, 'half a year off at the least');
    // on to 歸墟一帶 by 上官家's bone ship, a while about 鯨落, and back
    assert.ok(E.crossTo(s, 'wp_guixu'), 'the bone ship from 望潮港');
    E.step(s, 0.05, null);
    resolvePending(s);
    assert.equal(s.world.map, 'guixu');
    s = playOn(s, 60, 71);
    if (s.world.map === 'guixu') {
      resolvePending(s);
      assert.ok(E.crossTo(s, 'jingluo'), 'back by the bone ship');
      E.step(s, 0.05, null);
      resolvePending(s);
    }
    assert.equal(s.world.map, 'wuhai');
    // the years: on to 3063, played a little each year (the sea night among them)
    for (let y = 0; y < 45 && s.day < 18400 && !s.dead; y++) {
      s = playOn(s, 25, 72 + y);
      waitUntil(s, s.day + 300);
    }
    assert.ok(!s.dead, 'alive');
    assert.ok(s.day >= 18400, 'on to 3063');
    for (const b of BEATS3) assert.ok((s.vars.beats3 || []).includes(b.id), `${b.id} came`);
    assert.ok(s.vars.seaNightDay < s.day && seaNightDone(s), 'the sea night has been, and dawn after it');
    s = playOn(s, 60, 120);
    assert.ok(!s.dead);
  } finally {
    useMap('donghuang');
  }
});

test('a 2.1 save out on the sea (a 金丹 at the gate of 元嬰 at 龍王廟, the finger sealed back): 衛長庚 goes to 望潮城\'s 酒肆, 葉孤寒\'s letter comes; off 外海\'s east edge the long way\'s card; it plays on', () => {
  let s = parseSave(fixture('save-2.1-sea.json'));
  try {
    assert.ok(s, 'it loads');
    E.ensureWorld(s);
    assert.equal(s.world.map, 'wuhai');
    assert.ok(s.flags.finger_sealed);
    // the finger's end, from the day it comes in: 衛長庚 down off the peak to the sea, 葉孤寒's letter a month or two on
    assert.ok(restUntil(s, 'fg_ye_letter', 900), '葉孤寒\'s letter');
    finish(s);
    assert.equal(s.vars.finger?.wei, 'wangchao', '衛長庚 in 望潮城');
    assert.equal(s.npcs.wei_changgeng.loc, 'wangchao');
    // off the east edge of 外海 on the sword: the long way's card
    E.placeAt(s, 5130, 2400);
    resolvePending(s);
    s.world.fly = { by: 'sword', z: heightAt(5130, 2400) + 60, state: 'air' };
    s.player.mp = pools(s).maxMp;
    for (let n = 0; n < 400 && !s.pending; n++) E.step(s, 0.1, { x: 1, y: 0 });
    assert.equal(s.pending?.id, 'wh_far', 'the long way\'s card');
    pickText(s, '回頭');
    finish(s);
    E.step(s, 0.05, null);
    assert.equal(s.world.map, 'wuhai');
    s = playOn(s, 200, 81);
    assert.ok(!s.dead);
  } finally {
    useMap('donghuang');
  }
});
