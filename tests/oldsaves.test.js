// Saves made by the builds players have actually played (tests/fixtures: each made by playing the long-play
// test of that build — 1.3 「血月」 and 2.0 「出海」 — and saving where it stopped), loaded into this one: what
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
import { resolvePending, waitUntil } from './helpers.js';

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
