// What the long plays (soak22, soak31) are made of: a run's own dice, what anyone does anywhere, a life just past the night
// of the blood moon.
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import * as SV from '../src/core/save.js';
import * as A from '../src/core/actions.js';
import * as N from '../src/world/night.js';
import { NODES, mapOf } from '../src/world/map.js';
import { fresh, resolvePending, waitUntil } from './helpers.js';

/** A run's own dice. */
export function dice(seed) {
  let r = seed * 7919;
  return () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

/** Saved and loaded again (a new save comes back). */
export function reload(s) {
  const t = SV.migrate(SV.parseSave(SV.serialize(s)));
  E.ensureWorld(t);
  return t;
}

/** Whatever is on screen, chosen at random (fights mostly won). */
export function settle(s, rnd, seen = null) {
  resolvePending(s, (opts) => {
    if (seen && s.pending?.id) seen.add(s.pending.id);
    return opts[Math.floor(rnd() * opts.length)];
  }, rnd() < 0.8 ? 'won' : 'lost');
}

/** A fight in the world, fought at random: blows, casts, dashes, a talisman or a pill. */
export function fightOut(s, rnd, tally, frames = 300) {
  for (let f = 0; f < frames && (CB.combatOf(s).trial || CB.inCombat(s)) && !s.dead && !s.pending; f++) {
    const q = rnd();
    const kit = CB.kitOf(s).filter((m) => !m.locked);
    if (q < 0.05 && kit.length) {
      if (CB.castCmd(s, kit[Math.floor(rnd() * kit.length)].id)) tally.casts++;
    } else if (q < 0.07) CB.dashCmd(s, [rnd() - 0.5, rnd() - 0.5]);
    else if (q < 0.13) CB.attackCmd(s);
    else if (q < 0.135) CB.talismanCmd(s);
    else if (q < 0.14) CB.pillCmd(s);
    E.step(s, 1 / 30, rnd() < 0.3 ? { x: rnd() - 0.5, y: rnd() - 0.5 } : null);
  }
}

/** Steps of the world (steering, or not) until something comes up; a fight met on the way is fought. */
export function go(s, rnd, tally, input, steps, dt = 0.1) {
  for (let f = 0; f < steps && !s.pending && !s.dead; f++) {
    if (CB.inCombat(s)) {
      tally.fights++;
      fightOut(s, rnd, tally);
      continue;
    }
    E.step(s, dt, typeof input === 'function' ? input() : input);
  }
}

/** What anyone does anywhere: walk about, go somewhere known, see to what is near, sit a while, a practice fight. */
export function anything(s, rnd, tally) {
  const roll = rnd();
  if (roll < 0.3) {
    const a = rnd() * Math.PI * 2;
    go(s, rnd, tally, { x: Math.cos(a), y: Math.sin(a) }, 45, 1 / 30);
  } else if (roll < 0.5) {
    const known = Object.keys(NODES).filter((id) => s.nodes[id]?.known && NODES[id].at && mapOf(id) === s.world.map);
    if (!known.length) return;
    E.walkTo(s, ...NODES[known[Math.floor(rnd() * known.length)]].at);
    go(s, rnd, tally, null, 300, 1 / 30);
    tally.travels++;
  } else if (roll < 0.7) {
    const t = E.nearestTarget(s);
    if (t) E.interact(s, t);
    go(s, rnd, tally, null, 5, 1 / 30);
  } else if (roll < 0.85) {
    if (A.seclusionBlocker(s)) return;
    A.startSeclusion(s, 2 + Math.floor(rnd() * 20), 0);
    A.tickSeclusion(s, 1e12);
  } else if (CB.startTrial(s)) {
    tally.fights++;
    fightOut(s, rnd, tally);
  }
}

/** Kitted out: a sword, a few arts, things to burn. */
export function kit(s) {
  Object.assign(s.player, { weapon: 'qinggang_sword', hp: 99999 });
  s.player.items.qinggang_sword = 1;
  s.player.items.fire_talisman = 5;
  s.player.items.heal_pill = 3;
  s.player.techs = ['qingmu', 'xuanshui', 'fox_fire', 'jianzhen'];
  s.player.arts = [...new Set([...(s.player.arts || []), 'jianzhen'])];
}

/** 元嬰, three days after the night of the blood moon (seen from afar), the finger seen to one of its four ways. */
export function afterNight(seed, how) {
  const s = fresh(seed);
  s.flags.opening_done = true;
  Object.assign(s.player, { realm: 4, stage: 0, injury: 0 });
  kit(s);
  waitUntil(s, N.BLOOD_DAY + 3);
  resolvePending(s);
  s.sched = [];
  s.queue = [];
  s.pending = null;
  N.openNight(s, 'away');
  N.missNight(s, 'away');
  N.settle(s);
  Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true, blood_night_done: true, finger_done: true, [`finger_${how}`]: true });
  s.vars.finger_day = s.day;
  if (how === 'court') s.player.items.qintian_jinpai = 1;
  for (const id of ['lin_chen', 'ye_guhan', 'wei_changgeng']) s.npcs[id].met = true;
  s.npcs.wei_changgeng.loc = { destroyed: 'yuzhi', sealed: null, taken: 'yuzhi', court: 'qintianjian' }[how];
  s.sys.bound = true;
  s.sys.lv = 5;
  delete s.vars.sky;
  return s;
}
