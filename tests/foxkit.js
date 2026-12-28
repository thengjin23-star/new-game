// Lives and nights for the tests of 胡三娘's 雷劫 (foxjie.test.js, foxlook.test.js).
import assert from 'node:assert/strict';
import { HU, HU_AT, HU_DAY } from '../src/world/foxjie.js';
import * as CB from '../src/world/combat.js';
import * as E from '../src/world/explore.js';
import { continueEvent } from '../src/core/events.js';
import { advance, newReport } from '../src/core/time.js';
import { endPage } from '../src/world/page.js';
import { late, nightOver } from './heirkit.js';
import { pickText } from './helpers.js';

export const DT = 1 / 30;
/** The four ways a page can end, and the one where it has not. */
export const WAYS = ['wash', 'keep', 'none', 'self', 'su'];

/** A life in that year, knowing her, its own page ended that way. */
export function life(day, { way = 'keep', favor = 30, met = true, realm = 4, seed = 31 } = {}) {
  const s = nightOver(late(99, { known: [HU], realm, seed }));
  s.day = day;
  s.arcIdx = 99;
  s.sys.lv = 8;
  s.flags.page_first = true;
  s.vars.page = { ink: 4, lines: [], wake: true, marks: [3] };
  if (way !== 'none') endPage(s, way === 'self' || way === 'su' ? 'write' : way, { who: way });
  Object.assign(s.npcs[HU], { met, favor });
  s.vars.copy = { ring: 'passed', woke: true };
  s.sched = [];
  s.rumors = [];
  s.log = [];
  s.queue = [];
  return s;
}
export const hers = (s) => s.vars.hujie;
export const heard = (s) => s.rumors.map((r) => r.text).join('\n');
/** Before the shrine, so far from where she sits. */
export function stand(s, dx = 0, dy = 60) {
  E.ensureWorld(s);
  E.placeAt(s, HU_AT[0] + dx, HU_AT[1] + dy);
  return s;
}
/** That night, there, her thunder about to come; told of it in the spring. */
export function eve(opts = {}) {
  const s = life(HU_DAY, opts);
  s.vars.hujie = { day: HU_DAY, told: 'visit', ...opts.with };
  s.tod = 19.2;
  return stand(s, ...(opts.at || []));
}
/** Days going by one at a time, everything that comes up let go by. */
export function days(s, n, mode = 'travel') {
  for (let i = 0; i < n && !s.dead; i++) {
    advance(s, 1, mode, newReport());
    s.pending = null;
    s.queue = [];
  }
}

/** Begin it: the card, 「我站在這裡」, and the first frames (at: where you have got to by then). */
export function begin({ at = [0, 60], ...opts } = {}) {
  const s = eve(opts);
  E.step(s, DT, null);
  pickText(s, '站在這裡');
  let guard = 0;
  while (s.pending && guard++ < 6) continueEvent(s);
  stand(s, ...at);
  for (let k = 0; k < 10; k++) E.step(s, DT, null);
  assert.ok(CB.combatOf(s).guard, 'under way');
  return s;
}
export const to = (s, x, y, near = 6) => {
  const dx = x - s.world.x;
  const dy = y - s.world.y;
  const d = Math.hypot(dx, dy);
  return d < near ? null : { x: dx / d, y: dy / d };
};
export const her = (s) => CB.beastsInWorld(s).find((b) => b.npcId === HU);
