import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../src/core/actions.js';
import * as E from '../src/world/explore.js';
import { atBottleneck, realmLabel } from '../src/core/cultivation.js';
import { dayAt } from '../src/core/calendar.js';
import { choose, startEvent, takeDue } from '../src/core/events.js';
import { exportCode, importCode, migrate } from '../src/core/save.js';
import { schedule } from '../src/core/schedule.js';
import { DUEL3_DAY } from '../src/world/beats3.js';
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

test('(3.1) the time a choice takes is told once: so many days, so many hours', () => {
  const s = fresh(3);
  s.pending = null;
  const told = () => s.pending.result.chips.map((c) => c.text).filter((t) => /^(耗時|經過)/.test(t));
  startEvent(s, 'town_pharmacy', { npcId: 'sun_zg' });
  choose(s, s.pending.choices.find((c) => c.text.includes('曬藥')).i);
  assert.deepEqual(told(), ['耗時 3 天']);
  // some hours, over midnight
  const t = fresh(4);
  Object.assign(t, { pending: null, day: dayAt(48, 7, 7), tod: 23 });
  t.player.loc = 'crane_ferry';
  startEvent(t, 'jz_pier', { data: { poi: 'ferry_pier' } });
  choose(t, t.pending.choices.find((c) => c.text.includes('陪他站')).i);
  assert.deepEqual(t.pending.result.chips.map((c) => c.text).filter((x) => /^(耗時|經過)/.test(x)), ['耗時 1 個時辰']);
});

test('(3.1) two things due on one day: first what there is only today for, then what can wait', () => {
  const s = fresh(5);
  Object.assign(s, { pending: null, sched: [] });
  s.player.realm = 4;
  s.flags.duel2_done = true;
  s.day = DUEL3_DAY;
  // (long due, and it keeps; three days left; this very day)
  schedule(s, 'dao_first', -20);
  schedule(s, 'yr_wanger_letter', -2, -2, { expire: 5 });
  schedule(s, 'yr_duel3', 0, 0, { node: 'heguidu', expire: 0 });
  const taken = [];
  for (let k = 0; k < 3; k++) taken.push(takeDue(s, 'heguidu')?.id);
  assert.deepEqual(taken, ['yr_duel3', 'yr_wanger_letter', 'dao_first']);
  // what cannot come here or now does not stand in the way of the rest
  schedule(s, 'yr_duel3', 0, 0, { node: 'heguidu', expire: 0 });
  schedule(s, 'dao_first', -20);
  assert.equal(takeDue(s, 'qingshi_town')?.id, 'dao_first');
  assert.equal(s.sched.length, 1, 'the other is still to come');
});
