// 長玩 (2.3「歸墟」Q7, docs/2.3歸墟做法.md 十二): random play over what 2.3 added, and not one exception whatever
// comes up —
// - down on the ferryman's last trip from each of his three piers (or put off for another day); 墟底 walked about at
//   random (洇墨, sat a while); 墨色的你 at the deepest place, fought where it stands at random (won, lost, run from back
//   to the boat, the game closed in the middle of it), the water turning about it;
// - your page settled each way it can be — kept (it standing, or lying there as ink), washed out in the last of the
//   天河's water, a line of your own with the finger, 蘇清瑤's next page — and the finger thrown in where the water
//   runs out (before or after), or kept;
// - up again by his boat (the reef: 玄微's body, the ninth page or his empty hand, 「你恨我嗎？」 — or 「這一世」) or on
//   foot up the water; gone up before it was settled and come down again yourself from the rim's edge; the third
//   chapter's end shown once, read, and closed — and down again after it, nothing of yours left there, no second end;
// - at 墨 9, before it is settled, another you on land at night;
// every way it can go: the four ends of the finger × how the page is settled (a line written only with the finger) ×
// much ink and little × 金丹 and 元嬰 — 40 runs, each saved and loaded in the middle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import * as SV from '../src/core/save.js';
import * as A from '../src/core/actions.js';
import * as N from '../src/world/night.js';
import { choose, continueEvent, endRealFight } from '../src/core/events.js';
import { NODES, mapOf } from '../src/world/map.js';
import { useMap, CROSSINGS, wayFrom } from '../src/world/atlas.js';
import { pools } from '../src/core/body.js';
import { openPage, pageEnd } from '../src/world/page.js';
import {
  xuOf, xuKnows, inXudi, boatWaits, inkSelfUp, inkSelfDown, canThrow, canWrite, canWash, doubleOf, doubleInk, doubleUp,
} from '../src/world/xu.js';
import { FRAGMENTS, NINTH } from '../src/content/fragments.js';
import { chapter3Self, chapter3Fates, chapter3System, chapter3Next } from '../src/world/ending.js';
import { storiesOf } from '../src/content/stories.js';
import { nextGoal } from '../src/world/guide.js';
import { scenesOf } from '../src/world/director.js';
import { SCENE_OF_EVENT } from '../src/world/scenes.js';
import { fresh, resolvePending, waitUntil, goToPoi } from './helpers.js';

const DT = 1 / 30;
const EIGHT = Object.keys(FRAGMENTS).filter((f) => f !== NINTH);
/** His three piers, and the place to see to at each. */
const PIER_POI = { crane_ferry: 'ferry_pier', heguidu: 'hg_pier', jiangkou: 'jk_pier' };

/**
 * What is only for the eye goes by Math.random (where a scene is set out, the critters, the folk walking about): seeded
 * here too, each run from its own seed, so a run plays out the same each time (and a failure can be played again).
 */
const realRandom = Math.random;
function seedEye(seed) {
  let r = seed * 104729;
  Math.random = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

/** A run's own dice. */
function dice(seed) {
  let r = seed * 7919;
  return () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

/** Saved and loaded again (a new save comes back). */
function reload(s) {
  const t = SV.migrate(SV.parseSave(SV.serialize(s)));
  E.ensureWorld(t);
  return t;
}

/** Kitted out: a sword, a few arts, things to burn. */
function kit(s) {
  Object.assign(s.player, { weapon: 'qinggang_sword', hp: 99999 });
  s.player.items.qinggang_sword = 1;
  s.player.items.fire_talisman = 5;
  s.player.items.heal_pill = 3;
  s.player.techs = ['qingmu', 'xuanshui', 'fox_fire', 'jianzhen'];
  s.player.arts = [...new Set([...(s.player.arts || []), 'jianzhen'])];
}

/** A breath of a fight, fought at random: a blow, a cast, a dash, a talisman or a pill — or just moving. */
function blow(s, rnd, tally) {
  const q = rnd();
  const moves = CB.kitOf(s).filter((m) => !m.locked);
  if (q < 0.05 && moves.length) {
    if (CB.castCmd(s, moves[Math.floor(rnd() * moves.length)].id)) tally.casts++;
  } else if (q < 0.07) CB.dashCmd(s, [rnd() - 0.5, rnd() - 0.5]);
  else if (q < 0.25) CB.attackCmd(s);
  else if (q < 0.255) CB.talismanCmd(s);
  else if (q < 0.26) CB.pillCmd(s);
  E.step(s, DT, rnd() < 0.3 ? { x: rnd() - 0.5, y: rnd() - 0.5 } : null);
  // (墨色的你 half gone: the water about the deepest place turning — and pulling at you)
  const W = CB.whirlOf(s);
  if (W) tally.whirled = (tally.whirled || 0) + 1;
  if (W?.state === 'pull') tally.pulled = (tally.pulled || 0) + 1;
}

/** A fight in the world, fought out at random. */
function fightOut(s, rnd, tally, frames = 300) {
  for (let f = 0; f < frames && (CB.combatOf(s).trial || CB.inCombat(s)) && !s.dead && !s.pending; f++) blow(s, rnd, tally);
}

/** Steps of the world (steering, or not) until something comes up; a fight met on the way is fought. */
function go(s, rnd, tally, input, steps, dt = 0.1) {
  for (let f = 0; f < steps && !s.pending && !s.dead && !s.rtFight; f++) {
    if (CB.inCombat(s)) {
      tally.fights++;
      fightOut(s, rnd, tally);
      continue;
    }
    E.step(s, dt, typeof input === 'function' ? input() : input);
  }
}

/** What anyone does anywhere: walk about, go somewhere known, see to what is near, sit a while. */
function anything(s, rnd, tally) {
  const roll = rnd();
  if (roll < 0.35) {
    const a = rnd() * Math.PI * 2;
    go(s, rnd, tally, { x: Math.cos(a), y: Math.sin(a) }, 45, DT);
  } else if (roll < 0.55) {
    const known = Object.keys(NODES).filter((id) => s.nodes[id]?.known && NODES[id].at && mapOf(id) === s.world.map);
    if (!known.length) return;
    E.walkTo(s, ...NODES[known[Math.floor(rnd() * known.length)]].at);
    go(s, rnd, tally, null, 300, DT);
  } else if (roll < 0.75) {
    const t = E.nearestTarget(s);
    if (t) E.interact(s, t);
    go(s, rnd, tally, null, 5, DT);
  } else {
    if (A.seclusionBlocker(s)) return;
    A.startSeclusion(s, 2 + Math.floor(rnd() * 40), 0);
    A.tickSeclusion(s, 1e12);
  }
}

/** The fewest crossings from one map to another (none swum; none down into 歸墟 or up out of it). */
function route(from, to) {
  const ways = Object.keys(CROSSINGS).filter((id) => !CROSSINGS[id].swim && !id.startsWith('xu_'));
  const prev = { [from]: null };
  const queue = [from];
  while (queue.length) {
    const m = queue.shift();
    if (m === to) break;
    for (const id of ways) {
      const t = CROSSINGS[id].to;
      if (mapOf(wayFrom(id)) !== m || t in prev) continue;
      prev[t] = [m, id];
      queue.push(t);
    }
  }
  if (!(to in prev)) return null;
  const path = [];
  for (let m = to; prev[m]; m = prev[m][0]) path.unshift(prev[m][1]);
  return path;
}

/** One crossing on the way to a map. */
function travel(s, tally, to) {
  const path = route(s.world.map, to);
  assert.ok(path?.length, `a way from ${s.world.map} to ${to}`);
  if (E.crossTo(s, path[0])) {
    tally.crossings++;
    E.step(s, 0.05, null);
  }
}

/** Up to a place (as if walked there), and see to it: whatever it has for you comes up. */
function visit(s, poi) {
  goToPoi(s, poi);
  if (!s.pending && !s.rtFight) E.interact(s, { kind: 'poi', id: poi });
}

const find = (opts, re) => opts.find((c) => re.test(c.text));

/**
 * What the run would have on the cards where it matters (the plan: how it means to settle the page, whether it means
 * to throw the finger in): never settles the page by chance, any other way, or anywhere else. Null: anything will do.
 */
function will(s, rnd, p, opts, tally) {
  const P = s.pending;
  const settled = !!pageEnd(s);
  // (a while about 墟底 first, if the plan says so: till then, nothing settled — fights and all the rest go on)
  const want = (tally.below || 0) >= (p.linger || 0) ? p.end : 'none';
  // (the finger thrown in: any time, if the page is not to be written with it first)
  const throwNow = p.throwIt && canThrow(s) && (settled || !p.end.startsWith('write'));
  switch (P.id) {
    case 'ferry_again':
    case 'hg_cross':
    case 'jk_ferry': {
      const down = find(opts, /帶我下歸墟/);
      if (down && rnd() < 0.9) return down;
      return find(opts, /改天/) || null;
    }
    case 'xu_last':
      if (rnd() < 0.85) return find(opts, /走吧/);
      tally.putOff++;
      return find(opts, /改天/);
    case 'gr_down':
      return rnd() < 0.9 ? find(opts, /^下去/) : find(opts, /再看/);
    case 'xd_boat':
    case 'xd_up': {
      const first = find(opts, /先去把那根手指扔了/);
      if (first) tally.throwFirst++;
      if (first && p.throwIt) return first;
      // (up, settled — or now and then before, to come down again another day)
      if ((settled && !throwNow) || rnd() < 0.06) return find(opts, /上船|往上走/);
      return find(opts, /再待/);
    }
    case 'xd_water':
      if (P.step === 'start') return want === 'wash' && canWash(s) && rnd() < 0.85 ? find(opts, /走進水裡/) : find(opts, /把手收回來/);
      if (P.step === 'wash') return rnd() < 0.8 ? find(opts, /^走進去/) : find(opts, /再想想/);
      break;
    case 'xd_end':
      if (P.step === 'start') {
        if (throwNow && rnd() < 0.7) return find(opts, /扔進去/);
        if (settled || rnd() < 0.15) return find(opts, /往回走/);
        if (want === 'none' && rnd() < 0.2) return find(opts, /^伸手/);
        if (want === 'keep' && rnd() < (inkSelfUp(s) ? 0.3 : 0.7)) return find(opts, /^伸手/);
        if (want.startsWith('write') && canWrite(s)) return find(opts, /蘸這墨/);
        if (inkSelfUp(s)) return find(opts, /^動手/);
        return find(opts, /往回走/);
      }
      if (P.step === 'keep') return (want === 'keep' && rnd() < 0.8 && find(opts, /握住它|讓它淌上來/)) || find(opts, /把手收回來/);
      if (P.step === 'write') {
        const mine = want === 'write_self' ? find(opts, /自己那一頁/) : want === 'write_su' ? find(opts, /蘇清瑤/) : null;
        return (rnd() < 0.85 && mine) || find(opts, /再想想/);
      }
      if (P.step === 'write_self' || P.step === 'write_su') return rnd() < 0.8 ? find(opts, /^寫/) : find(opts, /再想想/);
      if (P.step === 'throw') return p.throwIt && rnd() < 0.85 ? find(opts, /扔進去/) : find(opts, /再想想/);
      break;
    case 'xu_reef':
      if (P.step === 'start') return rnd() < 0.75 ? find(opts, /上礁石/) : find(opts, /走吧/);
      break;
    case 'xu_double':
      return rnd() < 0.5 ? find(opts, /動手/) : find(opts, /散去/);
    default:
  }
  return null;
}

/** A fight going on where you stand: fought out at random a while, or ended one way or another (or closed mid-way). */
function fightIt(s, rnd, tally) {
  const ink = s.rtFight?.spec?.title === '墨色的你';
  if (rnd() < 0.5) {
    // (fought where you stand: the first breath sets them in front of you)
    if (ink) tally.inkFought = (tally.inkFought || 0) + 1;
    for (let f = 0; f < 1800 && s.rtFight && !s.pending && !s.dead; f++) blow(s, rnd, tally);
  }
  if (!s.rtFight || s.pending || s.dead) return s;
  if (rnd() < 0.12) {
    // the game closed in the middle of it: as if you had got away
    const t = reload(s);
    E.step(t, DT, null);
    tally.saves++;
    if (ink) tally.inkCut++;
    return t;
  }
  const q = rnd();
  endRealFight(s, q < 0.6 ? 'won' : q < 0.85 ? 'lost' : 'flee');
  return s;
}

/** Whatever is on screen: the run's will where it has one, at random elsewhere. */
function handle(s, rnd, p, tally, seen) {
  if (s.rtFight) return fightIt(s, rnd, tally);
  const P = s.pending;
  if (P.id) seen.add(P.step && P.step !== 'start' ? `${P.id}.${P.step}` : P.id);
  (tally.trail ||= []).push(`${P.id}.${P.step || ''}${P.result ? ':' + (P.result.check?.fight || 'r') : ''}@${s.player.injury}`);
  if (tally.trail.length > 12) tally.trail.shift();
  if (P.notice || P.result) {
    const f = P.result?.check?.fight;
    if (f && P.id === 'xd_end') tally[`ink_${f}`] = (tally[`ink_${f}`] || 0) + 1;
    if (f && P.id === 'xu_double') tally.doubleFights++;
    continueEvent(s);
    return s;
  }
  const opts = P.choices.filter((c) => !c.disabled);
  assert.ok(opts.length && !opts.some((c) => c.fallback), `a usable choice in ${P.id}.${P.step}`);
  const c = will(s, rnd, p, opts, tally) || opts[Math.floor(rnd() * opts.length)];
  choose(s, c.i);
  return s;
}

/** Down: on his boat from the plan's pier, the first time; after that, yourself, from the rim's edge. */
function getDown(s, rnd, p, tally) {
  if (!xuKnows(s)) {
    const map = mapOf(p.pier);
    if (s.world.map !== map) travel(s, tally, map);
    else visit(s, PIER_POI[p.pier]);
    return;
  }
  if (s.world.map !== 'guixu') travel(s, tally, 'guixu');
  else visit(s, 'gr_edge');
}

/** At 墟底: about it at random — or, the page settled (and the finger seen to, if it is to go in), up and away. */
function bottom(s, rnd, p, tally) {
  tally.below = (tally.below || 0) + 1;
  if (pageEnd(s) && !(p.throwIt && canThrow(s))) {
    visit(s, boatWaits(s) ? 'xd_boat' : 'xd_up');
    return;
  }
  const roll = rnd();
  if (roll < 0.3) {
    tally.wanders++;
    const a = rnd() * Math.PI * 2;
    go(s, rnd, tally, { x: Math.cos(a), y: Math.sin(a) }, 90, DT);
  } else if (roll < 0.7) visit(s, 'xd_end');
  else if (roll < 0.85) visit(s, 'xd_water');
  else if (roll < 0.93) visit(s, boatWaits(s) ? 'xd_boat' : 'xd_up');
  else E.rest(s, 1);
}

/** Down once more when it is all over: nothing of yours left there. About it, and up again. */
function again(s, rnd, p, tally) {
  if (!inXudi(s)) {
    getDown(s, rnd, p, tally);
    return;
  }
  tally.again++;
  const roll = rnd();
  visit(s, roll < 0.4 ? 'xd_end' : roll < 0.7 ? 'xd_water' : boatWaits(s) ? 'xd_boat' : 'xd_up');
}

/** A night out on land at 墨 9: its day waited for; walked about, and up to it if it is out there. */
function nightOut(s, rnd, tally) {
  // (its first day set the day after the ink comes to 9: world/xu.js doubleDays)
  if (!doubleOf(s)) waitUntil(s, s.day + 1);
  const D = doubleOf(s);
  const standing = s.day * 24 + s.tod < (D?.up || 0);
  if (D?.next != null && D.next > s.day && !standing) waitUntil(s, D.next);
  if (s.pending) return;
  // (a night walked: the same night again if something came up on the way, the evening if the night is over)
  tally.nights++;
  if (s.tod > 5 && s.tod < 19.5) s.tod = 21;
  for (let n = 0; n < 16 && !s.pending && !s.dead && !s.rtFight; n++) {
    const sc = scenesOf(E.liveOf(s)).find((x) => x.def === SCENE_OF_EVENT.xu_double);
    if (sc && rnd() < 0.85) {
      // seen far off: walked up to (and, the way there blocked, gone round to it)
      tally.doubleSeen++;
      E.walkTo(s, sc.x, sc.y);
      go(s, rnd, tally, null, 300, DT);
      if (!s.pending && !s.rtFight && scenesOf(E.liveOf(s)).includes(sc)) {
        E.placeAt(s, sc.x + 24, sc.y);
        go(s, rnd, tally, { x: -1, y: 0 }, 30, DT);
      }
    } else {
      // (on the road at night: somewhere known on this map, the long way round)
      const known = Object.keys(NODES).filter((id) => s.nodes[id]?.known && NODES[id].at && mapOf(id) === s.world.map);
      if (known.length) E.walkTo(s, ...NODES[known[Math.floor(rnd() * known.length)]].at);
      go(s, rnd, tally, null, 240, DT);
    }
  }
}

/** What has to hold at every turn. Returns the page's end as it is now (it was: as it was the turn before). */
function invariants(s, was) {
  const end = pageEnd(s);
  if (was) assert.deepEqual([end?.how, end?.who ?? null], [was.how, was.who ?? null], 'a page settled stays as it was settled');
  if (s.flags.chapter3_done) assert.ok(end && xuKnows(s), 'the chapter done only with the page settled, and up again');
  if (end) {
    assert.ok(!inkSelfUp(s) && !inkSelfDown(s), 'settled: no 墨色的你 at the bottom');
    assert.ok(!doubleUp(s), 'nor another you at night');
    if (end.how !== 'keep') assert.ok(xuOf(s).beat != null, 'washed, or written: 墨色的你 brought down first');
  }
  if (end?.how === 'write') assert.ok(s.flags.finger_dry, 'written with: the finger dry');
  if (end?.who === 'su') assert.ok(s.flags.su_next_page, '蘇清瑤\'s next page');
  if (s.flags.finger_thrown) assert.ok(s.flags.finger_taken && !s.player.items.yuzhi, 'thrown: not in the bag');
  if (s.vars.xu?.boat) assert.ok(s.vars.xu.from, 'his boat waits only for one who came down on it');
  // the line at the top: something to say of where you are, and nothing left to do with a page once it is settled
  const goal = nextGoal(s);
  if (!s.secl && !s.dead) assert.ok(goal?.key && goal.text && goal.why, `the goal line (${s.world.map})`);
  if (s.world.map === 'guixu') assert.doesNotMatch(goal?.key || '', /^nl:/, 'not 南嶺\'s, on the sea');
  if (end && !inXudi(s)) assert.doesNotMatch(goal?.key || '', /^xu:/, 'settled, and up');
  return end ? { ...end } : null;
}

/** The third chapter's end, read as the screen reads it. */
function readEnding(s) {
  const me = chapter3Self(s);
  assert.ok(me.line && me.more, 'you');
  const how = pageEnd(s).how;
  assert.match(me.page, { wash: /洗掉了/, keep: /留著|留了下來/, write: /一介散修|蘇清瑤/ }[how], 'how your page ended');
  const fates = chapter3Fates(s);
  assert.ok(fates.length >= 4, `those you met (${fates.length})`);
  for (const [who, line] of fates) assert.ok(who && line, `${who}: ${line}`);
  const sys = chapter3System(s);
  assert.ok(sys.line && sys.truth, 'the system');
  const next = chapter3Next(s);
  if (s.flags.finger_thrown) assert.match(next[1], /沉進了歸墟/);
  else if (s.flags.finger_taken) assert.match(next[1], /手腕上那一點紅，還在/);
  else assert.equal(next.length, 2);
  // (3.0) and where the next chapter lies
  assert.match(next.at(-1), /天往西北倒/);
  const main3 = storiesOf(s).find((x) => x.id === 'main3');
  assert.ok(main3?.done, 'the story of the third chapter, done');
}

/** After the night of the blood moon (seen from afar), the finger seen to as the plan says: at the plan's pier's map. */
function before(p) {
  const rnd = dice(p.seed);
  const s = fresh(p.seed);
  s.flags.opening_done = true;
  Object.assign(s.player, { realm: p.realm, stage: Math.floor(rnd() * 4), injury: 0 });
  kit(s);
  waitUntil(s, N.BLOOD_DAY + 3);
  resolvePending(s);
  s.sched = [];
  s.queue = [];
  s.pending = null;
  N.openNight(s, 'away');
  N.missNight(s, 'away');
  N.settle(s);
  Object.assign(s.flags, {
    chapter1_done: true, zhongzhou_crossed: true, wuhai_crossed: true, blood_night_done: true, finger_done: true,
    [`finger_${p.finger}`]: true, ferry_told: true, page_first: true,
  });
  s.vars.finger_day = s.day;
  if (p.finger === 'court') s.player.items.qintian_jinpai = 1;
  if (p.finger === 'taken') s.player.items.yuzhi = 1;
  for (const id of ['lin_chen', 'ye_guhan', 'wei_changgeng', 'su_qingyao']) s.npcs[id].met = true;
  s.npcs.wei_changgeng.loc = { destroyed: 'yuzhi', sealed: null, taken: 'yuzhi', court: 'qintianjian' }[p.finger];
  if (p.su) s.flags.su_nopage_seen = true;
  s.vars.ferry = { clues: { pole: s.day - 200 }, told: s.day - 100 };
  s.vars.wh_first = s.day - 400;
  // the page: open, and as much ink on it as the plan says (the hand goes on writing as the days go by)
  openPage(s);
  s.vars.page.ink = p.ink;
  // the system: asleep (四級), awake (六級, its name), or all of the boat and the sea remembered (七級), with its pages
  s.sys.bound = true;
  s.sys.lv = { asleep: 4, awake: 6, seven: 7 }[p.sys];
  // (awake: a little short of 七級 — come to it on the way, it remembers the rest wherever you are by then)
  s.sys.exp = { asleep: 500, awake: 3050, seven: 3300 }[p.sys];
  if (p.sys !== 'asleep') s.flags.sys_awakened = true;
  if (p.sys === 'seven') s.flags.sys_seven_seen = true;
  s.sys.frags = p.frags === 'all' ? [...EIGHT, NINTH] : p.frags === 'eight' ? [...EIGHT] : EIGHT.slice(0, 3);
  if (p.hates) s.meta.hates = [...p.hates];
  delete s.vars.sky;
  s.tod = 10;
  const map = mapOf(p.pier);
  if (s.world.map !== map) {
    s.world.cross = route(s.world.map, map)[0];
    E.step(s, 0.05, null);
    resolvePending(s);
  }
  return s;
}

const STEPS = 700;
/** Played on a little after it is over. */
const AFTER = 24;

function soak(p) {
  seedEye(p.seed);
  const rnd = dice(p.seed + 1);
  let s = before(p);
  const tally = {
    fights: 0, casts: 0, saves: 0, crossings: 0, wanders: 0, putOff: 0, throwFirst: 0, nights: 0, doubleSeen: 0, doubleFights: 0, inkCut: 0, endings: 0, after: 0, again: 0,
  };
  const seen = new Set();
  let was = null;
  let what = '';
  let k = 0;
  try {
    for (k = 0; k < STEPS && !s.dead; k++) {
      what = 'what holds';
      was = invariants(s, was);
      if (s.flags.chapter3_ending) {
        what = 'the third chapter\'s end';
        tally.endings++;
        readEnding(s);
        delete s.flags.chapter3_ending;
        continue;
      }
      if (s.pending || s.rtFight) {
        what = `the event ${s.pending?.id || 'fight'}.${s.pending?.step || ''}`;
        s = handle(s, rnd, p, tally, seen);
        continue;
      }
      // (a way over waiting: the world's next step takes it, as the game's next frame would)
      if (s.world.cross) {
        what = `over by ${s.world.cross}`;
        E.step(s, 0.05, null);
        continue;
      }
      // (kept on their feet: the places are what is being played, not the dying — hurt badly, they would sit and heal)
      if (s.player.hp < 30) s.player.hp = pools(s).cap;
      if (s.player.injury >= 2) s.player.injury = 0;
      if (rnd() < 0.05) {
        what = 'saving and loading';
        s = reload(s);
        tally.saves++;
        continue;
      }
      if (s.flags.chapter3_done) {
        if (tally.after++ >= AFTER) break;
        what = `after, about ${s.world.map}`;
        if (p.again && tally.after <= AFTER / 2) again(s, rnd, p, tally);
        else anything(s, rnd, tally);
        continue;
      }
      if (inXudi(s)) {
        what = '墟底';
        bottom(s, rnd, p, tally);
      } else if (doubleInk(s) && tally.nights < 8 && !['wuhai', 'guixu'].includes(s.world.map)) {
        what = 'a night out at 墨 9';
        nightOut(s, rnd, tally);
      } else {
        what = `on the way down (${s.world.map})`;
        getDown(s, rnd, p, tally);
      }
    }
  } catch (e) {
    return { error: `seed ${p.seed} ${JSON.stringify(p)}, step ${k} (${what}), day ${s.day}: ${e.stack}`, tally, s, seen };
  }
  return { error: null, tally, s, seen };
}

const FINGERS = ['destroyed', 'sealed', 'court', 'taken'];

/** The runs of one end of the finger: each way the page can be settled × much ink and little × 金丹 and 元嬰. */
function plans(finger) {
  const out = [];
  for (const end of finger === 'taken' ? ['wash', 'keep', 'write_self', 'write_su'] : ['wash', 'keep']) {
    for (const ink of [1, 9]) {
      for (const realm of [3, 4]) {
        const i = out.length;
        out.push({
          seed: 2300 + FINGERS.indexOf(finger) * 20 + i,
          finger,
          ink,
          realm,
          end,
          // (the finger, taken: thrown in by the 金丹, kept by the 元嬰)
          throwIt: finger === 'taken' && realm === 3,
          su: end === 'write_su' || i % 2 === 1,
          pier: ['crane_ferry', 'heguidu', 'jiangkou'][(i + FINGERS.indexOf(finger)) % 3],
          sys: ['seven', 'awake', 'seven', 'asleep'][(i + (i >> 2)) % 4],
          frags: ['eight', 'eight', 'all', 'few'][(i + (i >> 2)) % 4],
          hates: i % 4 === 2 ? ['silent'] : null,
          linger: i % 2 ? 0 : 30,
          again: i % 3 === 0,
        });
      }
    }
  }
  return out;
}

/** What all the runs came through, together (the last test looks it over). */
const ALL = { sum: {}, seen: new Set() };

/** Each run: over, its page settled as it meant to, the end shown once; and together, what the runs came through. */
function soakAll(finger) {
  const sum = {};
  const seenAll = new Set();
  try {
    for (const p of plans(finger)) {
      const run = soak(p);
      if (process.env.SOAK_LOG) console.log('XU', finger, p.end, p.ink, p.realm, run.s?.day, run.s?.world.map, JSON.stringify(run.tally), JSON.stringify(run.s?.vars.xu), [...run.seen].filter((id) => /^(xd_|xu_|gr_|sys_whole)/.test(id)).join(' '));
      assert.equal(run.error, null, run.error || '');
      const { s, tally } = run;
      assert.ok(!s.dead, `${p.end}: alive (${JSON.stringify(s.dead)}; ${tally.trail?.join(' ')})`);
      assert.ok(s.flags.chapter3_done, `${finger} ${p.end} (墨 ${p.ink}, realm ${p.realm}): over (${JSON.stringify(tally)})`);
      assert.equal(tally.endings, 1, 'the end shown once');
      const end = pageEnd(s);
      assert.equal(end.how, p.end.startsWith('write') ? 'write' : p.end, 'settled as it meant to be');
      if (p.end === 'write_su') assert.equal(end.who, 'su');
      if (p.end === 'write_self') assert.equal(end.who, 'self');
      assert.equal(!!s.flags.finger_thrown, !!p.throwIt, 'the finger thrown in, or kept, as it meant to');
      assert.equal(mapOf(s.player.loc), s.world.map, 'where you are is on the map you are on');
      for (const [key, n] of Object.entries(tally)) {
        if (typeof n !== 'number') continue;
        sum[key] = (sum[key] || 0) + n;
        ALL.sum[key] = (ALL.sum[key] || 0) + n;
      }
      for (const id of run.seen) {
        seenAll.add(id);
        ALL.seen.add(id);
      }
    }
  } finally {
    useMap('donghuang');
    Math.random = realRandom;
  }
  return { sum, seen: seenAll };
}

test('長玩・歸墟 2.3：手指毀了——墨少墨多、金丹元嬰；從三個渡口下去、墟底隨機走動與打、墨色的你（打贏、打輸、退回船邊、打到一半關掉）、洗掉或留著、礁石或往上的水、結局一次，不出任何例外', () => {
  const { sum, seen } = soakAll('destroyed');
  for (const id of ['xu_last', 'xd_arrive', 'xd_end', 'xd_water']) assert.ok(seen.has(id), `${id}: ${[...seen].join(' ')}`);
  assert.ok(sum.saves > 0 && sum.crossings > 0, JSON.stringify(sum));
});

test('長玩・歸墟 2.3：手指封回去了——同上', () => {
  const { sum } = soakAll('sealed');
  assert.equal(sum.endings, plans('sealed').length, JSON.stringify(sum));
});

test('長玩・歸墟 2.3：手指交給了朝廷——同上，再加上礁石上的玄微、第九頁、「你恨我嗎？」', () => {
  const { sum, seen } = soakAll('court');
  assert.ok(seen.has('xu_reef'), `the reef: ${[...seen].join(' ')}`);
  assert.equal(sum.endings, plans('court').length, JSON.stringify(sum));
});

test('長玩・歸墟 2.3：手指帶走了——四種了結（自己寫、洗掉、給蘇清瑤寫、留著），扔進去或留在身上，上去以前的提醒', () => {
  const { sum, seen } = soakAll('taken');
  for (const id of ['xd_end.write', 'xd_end.write_self', 'xd_end.write_su', 'xd_end.throw']) assert.ok(seen.has(id), `${id}: ${[...seen].join(' ')}`);
  assert.ok(sum.throwFirst > 0, `the finger, still on you on the way up: ${JSON.stringify(sum)}`);
});

test('長玩・歸墟 2.3 合起來看：墨到 9 的夜裡遇過另一個你；墨色的你打贏、打輸、退回船邊、打到一半關掉都有；漩渦轉起來過；從礁石邊自己下去過；船夫那一趟改天過；結局以後又下去過；不在礁石上，玄微也想起了全部', () => {
  const { sum, seen } = ALL;
  if (process.env.SOAK_LOG) console.log('XU ALL', JSON.stringify(sum), [...seen].filter((id) => /^(xd_|xu_|gr_|sys_whole)/.test(id)).join(' '));
  assert.ok(seen.has('xu_double'), `the other you at night: ${JSON.stringify(sum)}`);
  for (const key of ['ink_win', 'ink_lose', 'ink_flee', 'inkCut', 'whirled', 'putOff', 'again', 'saves', 'crossings', 'fights', 'casts']) assert.ok(sum[key] > 0, `${key}: ${JSON.stringify(sum)}`);
  for (const id of ['gr_down', 'xd_up', 'xd_boat', 'xu_reef.him', 'xu_reef.back', 'xd_water.wash', 'xd_end.keep', 'sys_whole']) assert.ok(seen.has(id), `${id}: ${[...seen].join(' ')}`);
});
