// What the tests of 天傾 (3.0) share: a life late enough for it, gone over by its own ways, and a step of its world.
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import { nearestOpen } from '../src/world/terrain.js';
import { heightAt } from '../src/world/height.js';
import { pools } from '../src/core/body.js';
import { FRAGMENTS } from '../src/content/fragments.js';
import { openPage, writeLine, settle, endPage } from '../src/world/page.js';
import { fresh, finish, resolvePending } from './helpers.js';

export const DT = 1 / 30;
/** The world takes a step (a way over, taken, is gone over on the next one). */
export const tick = (s) => E.step(s, 0.05, null);

/** Over by a way (world/atlas.js CROSSINGS), whatever the first sight of the place says, said. */
export function over(s, way) {
  s.world.cross = way;
  tick(s);
  finish(s);
}

/** How a page can stand when you come here (world/page.js): no page at all, one still being written, or one of its ends. */
export const PAGES = [null, 'open', 'wash', 'keep', 'self', 'su'];

/**
 * Gone over into 天傾, on foot, by 雁回嶺 and round the foot of 不周山 (元嬰初期 with a plain sword as a rule).
 * awake: the system knows its name; page: how your page stands (PAGES). first: false leaves the first sights unsaid.
 */
export function atTianqing(seed = 3001, { realm = 4, stage = 0, awake = false, page = null, frags = null } = {}) {
  const s = fresh(seed);
  Object.assign(s.flags, { opening_done: true, chapter1_done: true, beiyuan_crossed: true });
  Object.assign(s.player, { realm, stage, hp: 99999, ls: 500, weapon: 'qinggang_sword' });
  s.sys.bound = true;
  s.sys.lv = awake ? 7 : 5;
  if (awake) s.flags.sys_awakened = true;
  if (frags) s.sys.frags = frags === 'all' ? Object.keys(FRAGMENTS) : [...frags];
  if (page) {
    Object.assign(s.flags, { blood_night_done: true, finger_done: true, page_first: true });
    openPage(s);
    writeLine(s, 'manual', 5);
    settle(s, 'manual', 'follow');
    if (page === 'wash' || page === 'keep') endPage(s, page);
    if (page === 'self' || page === 'su') endPage(s, 'write', { who: page });
  }
  over(s, 'yanhui_pass');
  assert.equal(s.world.map, 'beiyuan');
  over(s, 'duanyun_cliffs');
  assert.equal(s.world.map, 'tianqing');
  s.tod = 10;
  s.vars.sky = undefined;
  return s;
}

/** Stand on open ground near (x, y), what comes of getting there seen to. */
export function standAt(s, x, y) {
  const spot = nearestOpen(s, x, y, 6);
  assert.ok(spot, `open ground near ${x},${y}`);
  E.placeAt(s, ...spot);
  resolvePending(s);
}

/** Up in the air over (x, y), 靈力 full. */
export function aloft(s, x, y) {
  E.placeAt(s, x, y);
  resolvePending(s);
  s.world.fly = { by: 'sword', z: heightAt(x, y) + 60, state: 'air' };
  s.player.mp = pools(s).maxMp;
}

/** Play on for so many seconds; stops when done says so (true), or a card is up. */
export function play(s, secs, brain = () => null, done = () => false) {
  for (let k = 0; k < secs / DT; k++) {
    E.step(s, DT, brain(s));
    if (done(s)) return true;
    if (s.pending) return false;
  }
  return false;
}

/** Everything the world has said since it was last asked. */
export const heard = (s) => (E.takeFeed(s) || []).map((f) => f.text).join('\n');
