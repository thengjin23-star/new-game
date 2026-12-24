import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../src/core/actions.js';
import * as E from '../src/world/explore.js';
import { atBottleneck, realmLabel } from '../src/core/cultivation.js';
import { exportCode, importCode, migrate } from '../src/core/save.js';
import { NODES } from '../src/world/map.js';
import { resolvePending, fresh } from './helpers.js';
import { livesOf } from './lives.js';

test('opening binds the system, teaches 長春功, and leaves you at the temple', () => {
  const s = fresh();
  assert.equal(s.sys.bound, true);
  assert.equal(s.player.tech, 'changchun');
  assert.equal(s.player.loc, 'qingxu_temple');
  assert.equal(s.npcs.song_he.met, true);
  assert.deepEqual([s.world.x, s.world.y], NODES.qingxu_temple.at);
});

test('first seclusion leads to 煉氣一層', () => {
  const s = fresh(7, 'orphan');
  assert.equal(A.seclusionBlocker(s), null);
  A.startSeclusion(s, 30, 0);
  const ended = A.tickSeclusion(s, 30 * A.MS_PER_DAY + 5);
  assert.equal(ended, true);
  assert.ok(s.pending?.notice, 'shows 出關 notice');
  resolvePending(s);
  assert.equal(s.day, 30);
  assert.ok(atBottleneck(s), 'mortal stage filled after a guided month');
  A.attemptBreakthrough(s);
  resolvePending(s);
  assert.equal(realmLabel(s.player), '煉氣一層');
});

test('seclusion progresses partially and can end early', () => {
  const s = fresh(3);
  A.startSeclusion(s, 360, 1000);
  assert.equal(A.tickSeclusion(s, 1000 + 50 * A.MS_PER_DAY), false);
  assert.equal(s.secl.done, 50);
  A.endSeclusionEarly(s, 1000 + 60 * A.MS_PER_DAY);
  assert.equal(s.secl, null);
  assert.equal(s.day, 60);
});

test('export and import round-trip a save', () => {
  const s = fresh(11);
  E.search(s);
  resolvePending(s);
  const back = importCode(exportCode(s));
  assert.deepEqual(back.player, s.player);
  assert.equal(back.day, s.day);
  assert.equal(back.world.x, s.world.x);
  assert.throws(() => migrate({}));
});

test('random lives in the open world never break the engine', () => livesOf(1, 8));
