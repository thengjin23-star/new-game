// (3.2) for the tests of 化神's 雷劫 and of what comes after it: lives at its gate, set down where they are wanted.
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { BEAST_MOVES } from '../src/content/moves.js';
import { NODES } from '../src/world/map.js';
import { nearestOpen } from '../src/world/terrain.js';
import { REALMS } from '../src/core/cultivation.js';
import { openJie } from '../src/core/jie.js';
import { continueEvent } from '../src/core/events.js';
import { dayAt } from '../src/core/calendar.js';
import { endPage } from '../src/world/page.js';
import { late, nightOver } from './heirkit.js';
import { pickText, resolvePending } from './helpers.js';

export const DT = 1 / 30;

/** Set down in a region of any map (at: a spot in it; else where one usually comes in), before the world has begun to move. */
export function setDown(s, region, at = NODES[region].at) {
  s.world = null;
  s.player.loc = region;
  E.ensureWorld(s);
  const [x, y] = nearestOpen(s, ...at, 8) || at;
  E.placeAt(s, x, y);
  resolvePending(s);
  s.queue = [];
  return s;
}

/**
 * A life at the gate of 化神: full, whole, a sword in hand, and nothing of its own about to come up. way: how its page ended
 * ('none': it has not; page null: there never was one).
 */
export function atGate({ seed = 41, day = dayAt(145, 2, 1), way = 'none', page = true, region = 'wilds', at, weapon = 'qinggang_sword' } = {}) {
  const s = nightOver(late(99, { known: [], seed }));
  s.day = day;
  s.tod = 10;
  s.arcIdx = 99;
  s.sys.bound = true;
  s.sys.lv = 7;
  Object.assign(s.flags, { zhongzhou_crossed: true, wuhai_crossed: true, chapter2_done: true, finger_done: true, page_first: page, shengtie: true });
  if (page) {
    s.vars.page = { ink: 4, lines: [], wake: true, marks: [3] };
    if (way !== 'none') endPage(s, way === 'self' || way === 'su' ? 'write' : way, { who: way });
    if (way === 'keep') s.vars.page.ink = 9;
  }
  Object.assign(s.player, { realm: 4, stage: REALMS[4].stages.length - 1, injury: 0, mind: 70, weapon, hp: 99999, mp: 99999 });
  s.player.xw = REALMS[4].req[s.player.stage];
  s.vars.copy = { ring: 'passed', woke: true };
  s.vars.hujie = { day: dayAt(100, 9, 9), end: 'won' };
  Object.assign(s, { sched: [], rumors: [], log: [], queue: [] });
  return setDown(s, region, at);
}

/** The odds have come up, and you have read what that means. */
export function clouded(opts = {}) {
  const s = atGate(opts);
  openJie(s, 'leijie');
  let guard = 0;
  while (s.pending && guard++ < 5) continueEvent(s);
  return s;
}

/** The world goes on so many seconds (brain: which way you push the stick); until done says so. */
export function play(s, secs, brain = () => null, done = () => false) {
  for (let k = 0; k < secs / DT; k++) {
    E.step(s, DT, brain(s));
    if (done(s)) return true;
  }
  return false;
}
/** The cloud over you now (not the one of the last time, still breaking up). */
export const cloudOf = (s) => CB.combatOf(s).jie?.foe || (CB.combatOf(s).beasts || []).find((b) => b.kind === 'jieyun' && b.state !== 'vanished') || null;
/** In the third 重 衍九 comes, with a question first (tests/yanjiu.test.js). Asked to go, he goes: it is you and the thunder again. */
export function alone(s) {
  if (s.pending?.id !== 'yj_thunder') return;
  pickText(s, '現在不行');
  continueEvent(s);
}
/** What has been said in the world since last asked. */
export const fed = (s) => E.takeFeed(s).map((f) => f.text).join('\n');

/** One who sees where it will fall, and steps out of it (near: how close he lets it come). */
export const dodger = (near = 30) => (s) => {
  const w = s.world;
  let x = 0;
  let y = 0;
  for (const b of CB.combatOf(s).beasts || []) {
    if (b.state !== 'windup' || !b.zones) continue;
    const r = BEAST_MOVES[b.move]?.radius || 50;
    for (const [zx, zy] of b.zones) {
      const d = Math.hypot(w.x - zx, w.y - zy) || 1;
      if (d < r + near) {
        x += ((w.x - zx) / d) * (1 + (r + near - d) / 20);
        y += ((w.y - zy) / d) * (1 + (r + near - d) / 20);
      }
    }
  }
  return x || y ? { x, y } : null;
};
