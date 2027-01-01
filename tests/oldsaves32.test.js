// (3.2) Saves written by 3.1 as it was online (tests/fixtures/save-3.1-*.json), opened with this one: the thunder they were in
// the middle of, the gate they stand before, and the 化神 they already are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { attemptBreakthrough } from '../src/core/actions.js';
import { continueEvent } from '../src/core/events.js';
import { parseSave, serialize } from '../src/core/save.js';
import { WAIT, callDown, cloudWaits } from '../src/world/leijie.js';
import { cloudOf, play } from './jiekit.js';
import { resolvePending } from './helpers.js';

const fixture = (name) => parseSave(readFileSync(new URL(`./fixtures/save-3.1-${name}.json`, import.meta.url), 'utf8'));
function open(name) {
  const s = fixture(name);
  E.ensureWorld(s);
  return s;
}
/** Stand it out, unhurt. */
const through = (s, secs) => play(s, secs, () => null, (x) => {
  const me = CB.combatOf(x).me;
  if (me) Object.assign(me, { hp: me.cap, shield: 0 });
  return !x.jie;
});

test('closed in the middle of the 雷劫: it begins again where it stood, under the rules it began with', () => {
  const s = open('jie');
  assert.ok(s.jie.on && !s.jie.place);
  play(s, 1);
  const b = cloudOf(s);
  assert.ok(b, 'over you again');
  // (青石鎮 — but nobody had told you then that there would be roofs)
  assert.equal(b.ground, 'plain');
  assert.equal(b.def.cloud, 60);
  through(s, 90);
  assert.equal(s.player.realm, 5);
  continueEvent(s);
  assert.notEqual(s.pending?.id, 'lj_town', 'no roofs to answer for');
});

test('before the gate of 化神, in 候門坡: the odds come up, and the cloud goes with you', () => {
  const s = open('gate');
  play(s, 0.5);
  resolvePending(s);
  // (until they do)
  for (let k = 0; k < 40 && !s.jie; k++) {
    Object.assign(s.player, { stage: 3, xw: 1400000, injury: 0 });
    attemptBreakthrough(s, 0);
    resolvePending(s);
  }
  assert.ok(cloudWaits(s));
  assert.equal(s.jie.until, s.day + WAIT);
  const t = parseSave(serialize(s));
  E.ensureWorld(t);
  play(t, 1);
  assert.ok(cloudWaits(t) && !CB.combatOf(t).jie);
  callDown(t);
  play(t, 1);
  assert.ok(cloudOf(t));
});

test('already 化神: it opens, and plays on', () => {
  const s = open('hs');
  for (let k = 0; k < 20; k++) {
    play(s, 1, () => ({ x: 1, y: 0.4 }));
    resolvePending(s);
  }
  assert.equal(s.player.realm, 5);
  assert.ok(!s.dead);
});
