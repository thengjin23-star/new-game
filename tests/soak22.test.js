// 長玩 (2.2「擺渡人」Q8, docs/2.2擺渡人做法.md 十二): random play over what 2.2 added, and not one exception whatever
// comes up —
// - 歸墟一帶: the long way there (or not: eaten through, a night on a reef, turned back, down into the sea halfway), the
//   rim that throws you back, low over 鯨落's water and in it (骨魚), 沉城's stair at low water and the armor under the
//   sea, 海市 on the night of the full moon, the walking trees, back west over the edge and in again by the bone ship;
// - a life across the third chapter's years (3022 to 3062: 錢半仙's book, the third fight, 王二 ill, 趙虎, 甲子七夕,
//   阿土), each of the finger's four ends, between the land and both seas, sat through in long seclusions;
// - 海上的血月, each of the three answers to the letter, the watch fought at random, saved and loaded in the middle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import * as SV from '../src/core/save.js';
import * as A from '../src/core/actions.js';
import * as N from '../src/world/night.js';
import { NODES, mapOf } from '../src/world/map.js';
import { useMap, CROSSINGS, wayFrom } from '../src/world/atlas.js';
import { heightAt } from '../src/world/height.js';
import { pools } from '../src/core/body.js';
import { skySigns } from '../src/world/weather.js';
import { tideCovers } from '../src/world/tide.js';
import { inDeep, isSea } from '../src/world/terrain.js';
import { DEEP } from '../src/world/geo.js';
import { WALK_TREES } from '../src/world/maps/guixu.js';
import { BONE_FISH } from '../src/world/explore.js';
import { FAR_NEED } from '../src/content/events/guixu.js';
import { BEATS3, ATU_DAY, ATU_WAIT } from '../src/world/beats3.js';
import { JIAZI_DAY, JIAZI_SHORES } from '../src/world/ferryman.js';
import { fresh, resolvePending, waitUntil, finish, goToPoi, goTo, pickText } from './helpers.js';

const EAST = { x: 1, y: 0 };
const WEST = { x: -1, y: 0 };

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

/** Whatever is on screen, chosen at random (fights mostly won). */
function settle(s, rnd, seen = null) {
  resolvePending(s, (opts) => {
    if (seen && s.pending?.id) seen.add(s.pending.id);
    return opts[Math.floor(rnd() * opts.length)];
  }, rnd() < 0.8 ? 'won' : 'lost');
}

/** A fight in the world, fought at random: blows, casts, dashes, a talisman or a pill. */
function fightOut(s, rnd, tally, frames = 300) {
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
function go(s, rnd, tally, input, steps, dt = 0.1) {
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
function anything(s, rnd, tally) {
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
function kit(s) {
  Object.assign(s.player, { weapon: 'qinggang_sword', hp: 99999 });
  s.player.items.qinggang_sword = 1;
  s.player.items.fire_talisman = 5;
  s.player.items.heal_pill = 3;
  s.player.techs = ['qingmu', 'xuanshui', 'fox_fire', 'jianzhen'];
  s.player.arts = [...new Set([...(s.player.arts || []), 'jianzhen'])];
}

// ── 歸墟一帶 ──

/** Up in the air over (x, y) on the sword, 靈力 full. */
function aloft(s, rnd, x, y) {
  E.placeAt(s, x, y);
  settle(s, rnd);
  s.world.fly = { by: 'sword', z: heightAt(x, y) + 60, state: 'air' };
  s.world.swim = null;
  s.player.mp = pools(s).maxMp;
}

/** A spot of open sea within r of (x, y) (or none). */
function seaNear(rnd, x, y, r) {
  for (let k = 0; k < 40; k++) {
    const a = rnd() * Math.PI * 2;
    const d = r * Math.sqrt(rnd());
    const px = x + Math.cos(a) * d;
    const py = y + Math.sin(a) * d;
    if (isSea(px, py) && !inDeep(px, py)) return [px, py];
  }
  return null;
}

/** Off one edge of a sea map on the sword, the long way's card met, and something said to it. */
function theLongWay(s, rnd, tally, from) {
  if (from === 'wuhai') aloft(s, rnd, 5130, 1900 + rnd() * 1000);
  else aloft(s, rnd, 70, 1500 + rnd() * 1000);
  // (now and then short of what it takes: eaten through, or a night on a reef, or down into the sea)
  if (rnd() < 0.5) s.player.mp = Math.floor(FAR_NEED * (0.2 + rnd() * 0.9));
  if (rnd() < 0.3) s.player.items.ningqi_grass = 1 + Math.floor(rnd() * 3);
  go(s, rnd, tally, from === 'wuhai' ? EAST : WEST, 400);
  if (s.pending?.id === 'wh_far' || s.pending?.id === 'gx_far') tally.longWays++;
  settle(s, rnd);
  E.step(s, 0.05, null);
  settle(s, rnd);
  // (down into the sea halfway: in the water, and swum or carried in)
  if (E.swimming(s)) {
    tally.fell = (tally.fell || 0) + 1;
    go(s, rnd, tally, () => (rnd() < 0.5 ? { x: rnd() - 0.5, y: rnd() - 0.5 } : null), 600);
  }
}

/** One of the things to do on 歸墟一帶. */
function guixu(s, rnd, tally) {
  const roll = rnd();
  if (roll < 0.1) {
    // flown at the rim: thrown back, never in past it
    const y = DEEP.at[1] + (rnd() - 0.5) * DEEP.r[1] * 0.9;
    const x = DEEP.at[0] - DEEP.r[0] * Math.sqrt(1 - ((y - DEEP.at[1]) / DEEP.r[1]) ** 2);
    aloft(s, rnd, x - 150, y);
    for (let f = 0; f < 60 && !s.pending && !s.dead && s.world.fly; f++) {
      E.step(s, 0.1, EAST);
      assert.ok(!inDeep(s.world.x, s.world.y), `in past the rim at ${Math.round(s.world.x)},${Math.round(s.world.y)}`);
    }
    tally.rim++;
  } else if (roll < 0.2) {
    // low over 鯨落's water, or in it: the bone fish
    const at = seaNear(rnd, BONE_FISH.at[0], BONE_FISH.at[1], BONE_FISH.r * 0.9);
    if (!at) return;
    const bit = s.vars.boneBit || 0;
    if (rnd() < 0.5) {
      aloft(s, rnd, ...at);
      go(s, rnd, tally, () => (rnd() < 0.3 ? { x: rnd() - 0.5, y: rnd() - 0.5 } : null), 200);
    } else {
      E.placeAt(s, ...at);
      settle(s, rnd);
      Object.assign(s.world, { fly: null, swim: { t: 0 } });
      s.vars.swam = true;
      tally.swims++;
      go(s, rnd, tally, () => (rnd() < 0.5 ? { x: rnd() - 0.5, y: rnd() - 0.5 } : null), 300);
    }
    if ((s.vars.boneBit || 0) > bit) tally.bites++;
  } else if (roll < 0.28) {
    // 沉城: down the stair at low water, a while among its streets (the armor), up again
    for (let k = 0; k < 12 && tideCovers(s) && !s.pending; k++) E.rest(s, 1);
    settle(s, rnd);
    if (tideCovers(s)) return;
    goToPoi(s, 'sz_stair');
    settle(s, rnd);
    for (let k = 0; k < 4 && s.pending?.id !== 'sz_down'; k++) {
      settle(s, rnd);
      E.interact(s, { kind: 'poi', id: 'sz_stair' });
    }
    if (s.pending?.id !== 'sz_down') return;
    pickText(s, '走下去');
    settle(s, rnd);
    if (s.player.loc !== 'gx_chencheng') return;
    tally.chencheng++;
    E.walkTo(s, 4880, 1360);
    go(s, rnd, tally, null, 600, 1 / 30);
    settle(s, rnd);
    if (rnd() < 0.8 && s.player.loc === 'gx_chencheng') {
      goToPoi(s, 'cc_stair');
      settle(s, rnd);
      for (let k = 0; k < 4 && s.pending?.id !== 'cc_up'; k++) {
        settle(s, rnd);
        E.interact(s, { kind: 'poi', id: 'cc_stair' });
      }
      if (s.pending?.id === 'cc_up') pickText(s, '走上去');
      settle(s, rnd);
    }
  } else if (roll < 0.34) {
    // 海市, on the night of the full moon: its stalls, its stall of names, its lord
    let full = s.day + 1;
    while (!skySigns(s, full).includes('fullmoon')) full++;
    waitUntil(s, full);
    settle(s, rnd);
    s.tod = 21.5;
    goTo(s, 'gx_haishi');
    settle(s, rnd);
    tally.haishi++;
    for (let k = 0; k < 4; k++) {
      const t = E.nearestTarget(s);
      if (t) E.interact(s, t);
      settle(s, rnd);
      const a = rnd() * Math.PI * 2;
      go(s, rnd, tally, { x: Math.cos(a), y: Math.sin(a) }, 30, 1 / 30);
      settle(s, rnd);
    }
  } else if (roll < 0.42) {
    // 浮島: where the month has brought the walking trees round to
    const [tx, ty] = WALK_TREES[Math.floor((s.day % 30) / 10)];
    E.placeAt(s, tx + 140, ty + 40);
    settle(s, rnd);
    go(s, rnd, tally, { x: -1, y: -0.3 }, 150);
    tally.trees++;
  } else if (roll < 0.47) {
    // off the west edge and back to 望潮一帶 (or not)
    theLongWay(s, rnd, tally, 'guixu');
  } else anything(s, rnd, tally);
}

function soakGuixu(seed, steps) {
  const rnd = dice(seed);
  let s = fresh(seed);
  s.flags.opening_done = true;
  Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true, blood_night_done: true, finger_done: true });
  Object.assign(s.player, { realm: 4, stage: 0 });
  kit(s);
  s.world.cross = 'crane_sea';
  E.step(s, 0.05, null);
  finish(s);
  s.sys.bound = true;
  s.sys.lv = 5;
  s.tod = 10;
  // the long way, flown straight
  theLongWay(s, rnd, { longWays: 0 }, 'wuhai');
  if (s.world.map !== 'guixu') {
    s.world.cross = 'wh_far';
    E.step(s, 0.05, null);
    finish(s);
  }
  assert.equal(s.world.map, 'guixu');
  delete s.vars.sky;
  const tally = { casts: 0, fights: 0, travels: 0, saves: 0, rim: 0, swims: 0, bites: 0, chencheng: 0, haishi: 0, trees: 0, longWays: 0, ships: 0 };
  let what = '';
  let k = 0;
  try {
    for (k = 0; k < steps && !s.dead; k++) {
      if (s.pending || s.rtFight) {
        what = `the event ${s.pending?.id || 'fight'}`;
        settle(s, rnd);
        continue;
      }
      // (kept on their feet: the places are what is being played, not the dying)
      if (s.player.hp < 30) s.player.hp = pools(s).cap;
      if (rnd() < 0.06) {
        what = 'saving and loading';
        s = reload(s);
        tally.saves++;
      } else if (s.world.map === 'guixu') {
        what = 'on 歸墟一帶';
        guixu(s, rnd, tally);
      } else if (s.world.map === 'wuhai' && rnd() < 0.5) {
        // back east: by 上官家's bone ship, or the long way
        what = 'back to 歸墟一帶';
        if (rnd() < 0.5 && E.crossTo(s, 'wp_guixu')) tally.ships++;
        else theLongWay(s, rnd, tally, 'wuhai');
      } else {
        what = `about ${s.world.map}`;
        anything(s, rnd, tally);
      }
    }
  } catch (e) {
    return { error: `seed ${seed}, step ${k} (${what}), day ${s.day}: ${e.stack}`, tally, s };
  }
  return { error: null, tally, s };
}

test('長玩・歸墟一帶 2.2：長途飛去與回來（吃藥、礁石過夜、回頭、半路落海）、被歸墟推回、鯨落的骨魚、沉城的台階與沉甲、月圓夜的海市、走樹、拾骨人的船、存讀檔，不出任何例外', () => {
  const sum = {};
  try {
    for (const seed of [2251, 2252, 2253]) {
      const run = soakGuixu(seed, 160);
      if (process.env.SOAK_LOG) console.log('GUIXU', seed, run.s?.day, run.s?.world.map, JSON.stringify(run.tally));
      assert.equal(run.error, null, run.error || '');
      assert.equal(mapOf(run.s.player.loc), run.s.world.map, 'where you are is on the map you are on');
      for (const [key, n] of Object.entries(run.tally)) sum[key] = (sum[key] || 0) + n;
    }
    for (const key of ['rim', 'swims', 'chencheng', 'haishi', 'trees', 'longWays', 'fell', 'fights', 'saves']) assert.ok(sum[key] > 0, `${key}: ${JSON.stringify(sum)}`);
  } finally {
    useMap('donghuang');
  }
});

// ── 第三章的年月 ──

/** 元嬰, three days after the night of the blood moon (seen from afar), the finger seen to one of its four ways. */
function afterNight(seed, how) {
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

function soakYears(seed, how, until) {
  const rnd = dice(seed);
  let s = afterNight(seed, how);
  const tally = { casts: 0, fights: 0, travels: 0, saves: 0, crossings: 0, sits: 0, shores: 0 };
  const seen = new Set();
  let what = '';
  let k = 0;
  try {
    for (k = 0; k < 4000 && s.day < until && !s.dead; k++) {
      if (s.pending || s.rtFight) {
        what = `the event ${s.pending?.id || 'fight'}`;
        settle(s, rnd, seen);
        continue;
      }
      if (s.player.hp < 30) s.player.hp = pools(s).cap;
      // (甲子七夕: word of it come, or woken for it, mostly down to a shore of the river by dusk to see it run backwards —
      // over from wherever you are, if there is no shore of it there)
      if (!tally.shores && !s.vars.jiazi?.seen && s.day >= JIAZI_DAY - 5 && s.day <= JIAZI_DAY && rnd() < 0.85) {
        what = '甲子七夕, to the river';
        tally.shores++;
        const shoresHere = () => Object.keys(JIAZI_SHORES).filter((id) => NODES[id]?.at && mapOf(id) === s.world.map);
        for (let n = 0; n < 3 && !shoresHere().length && !s.pending; n++) {
          const ways = Object.keys(CROSSINGS).filter((id) => mapOf(wayFrom(id)) === s.world.map && !CROSSINGS[id].swim);
          const near = ways.find((id) => ['donghuang', 'zhongzhou', 'wuhai'].includes(CROSSINGS[id].to)) || ways[0];
          if (!near || !E.crossTo(s, near)) break;
          settle(s, rnd, seen);
        }
        const shores = shoresHere();
        if (!shores.length || s.day > JIAZI_DAY) continue;
        waitUntil(s, JIAZI_DAY);
        settle(s, rnd, seen);
        if (s.tod > 18.8) continue;
        what = '甲子七夕, at the river';
        goTo(s, shores[Math.floor(rnd() * shores.length)]);
        settle(s, rnd, seen);
        s.tod = 18.8;
        go(s, rnd, tally, null, 40);
        settle(s, rnd, seen);
        continue;
      }
      const roll = rnd();
      if (roll < 0.4) {
        // a long sit: the years go by (and the system wakes you for what is due)
        what = 'a long seclusion';
        if (A.seclusionBlocker(s)) {
          anything(s, rnd, tally);
          continue;
        }
        A.startSeclusion(s, 30 + Math.floor(rnd() * 330), 0);
        A.tickSeclusion(s, 1e12);
        tally.sits++;
      } else if (roll < 0.55) {
        // over to another map: the land, the river, the sea, the far sea
        const ways = Object.keys(CROSSINGS).filter((id) => mapOf(wayFrom(id)) === s.world.map && !CROSSINGS[id].swim);
        if (!ways.length) continue;
        const way = ways[Math.floor(rnd() * ways.length)];
        what = `over by ${way}`;
        if (E.crossTo(s, way)) tally.crossings++;
      } else if (roll < 0.6) {
        what = 'saving and loading';
        s = reload(s);
        tally.saves++;
      } else {
        what = `about ${s.world.map}`;
        anything(s, rnd, tally);
      }
    }
  } catch (e) {
    return { error: `seed ${seed} (${how}), step ${k} (${what}), day ${s.day}: ${e.stack}`, tally, s, seen };
  }
  return { error: null, tally, s, seen };
}

test('長玩・第三章的年月 2.2：從血月之後一路過到 3062 年（錢半仙的書、第三戰、王二病了、趙虎、甲子七夕、阿土），手指的四種後續，陸上與兩片海之間來回、長閉關被叫醒、存讀檔，不出任何例外', () => {
  const until = ATU_DAY + ATU_WAIT + 40;
  const sum = { jiazi: 0 };
  // (to be at the river that night is a matter of luck, one life in four or so: others are lived until one is)
  const more = Array.from({ length: 12 }, (_, k) => [2265 + k, ['destroyed', 'sealed', 'court', 'taken'][k % 4]]);
  try {
    for (const [seed, how] of [[2261, 'destroyed'], [2262, 'sealed'], [2263, 'court'], [2264, 'taken'], ...more]) {
      if (seed > 2264 && sum.jiazi) break;
      const run = soakYears(seed, how, until);
      if (process.env.SOAK_LOG) console.log('YEARS', how, run.s?.day, run.s?.world.map, JSON.stringify(run.tally), JSON.stringify(run.s?.vars.beats3), [...(run.seen || [])].filter((id) => /^(yr_|fm_|fg_|sn_|jz|atu|wanger)/.test(id)).join(' '));
      assert.equal(run.error, null, run.error || '');
      assert.ok(run.s.dead || run.s.day >= until, `lived on to the spring of 3062 and past it (day ${run.s.day})`);
      assert.equal(mapOf(run.s.player.loc), run.s.world.map, 'where you are is on the map you are on');
      const done = new Set(run.s.vars.beats3 || []);
      for (const b of BEATS3) assert.ok(done.has(b.id), `${how}: ${b.id} came (${[...done].join(' ')})`);
      if (run.s.vars.jiazi?.seen) sum.jiazi++;
      for (const [key, n] of Object.entries(run.tally)) sum[key] = (sum[key] || 0) + n;
    }
    assert.ok(sum.crossings > 0 && sum.sits > 0 && sum.saves > 0, JSON.stringify(sum));
    assert.ok(sum.jiazi > 0, `the river seen running backwards at least once (${JSON.stringify(sum)})`);
  } finally {
    useMap('donghuang');
  }
});

// ── 海上的血月 ──

/** Sit about (two hours at a time) until a card comes up (others on the way chosen at random). */
function sitUntil(s, rnd, id, tries = 40) {
  for (let k = 0; k < tries && s.pending?.id !== id; k++) {
    if (s.pending || s.rtFight) settle(s, rnd);
    else E.rest(s, 2);
  }
  return s.pending?.id === id;
}

function soakSeaNight(seed, said, where) {
  const rnd = dice(seed);
  let s = afterNight(seed, 'court');
  s.world.cross = 'crane_sea';
  E.step(s, 0.05, null);
  finish(s);
  assert.equal(s.world.map, 'wuhai');
  const due = s.sched.find((x) => x.ev === 'sn_letter')?.due ?? s.day + N.SEA_LETTER_AFTER;
  waitUntil(s, due);
  assert.ok(sitUntil(s, rnd, 'sn_letter'), 'the letter');
  pickText(s, { court: '我替你們畫', city: '站到城那一邊', aside: '不回信' }[said]);
  finish(s);
  // the night's day, a little before dusk, in the city (or out on the sea)
  waitUntil(s, s.vars.seaNightDay);
  settle(s, rnd);
  s.sched = [];
  goTo(s, where);
  settle(s, rnd);
  s.tod = 18.9;
  const tally = { casts: 0, fights: 0, saves: 0, steps: 0 };
  const seen = new Set();
  let what = '';
  let k = 0;
  try {
    for (k = 0; k < 9000 && !s.dead && !seen.has('sn_after'); k++) {
      if (s.pending || s.rtFight) {
        what = `the event ${s.pending?.id || 'fight'}`;
        settle(s, rnd, seen);
        continue;
      }
      // (mostly kept on their feet; now and then left to it)
      if (rnd() < 0.02) s.player.hp = Math.max(s.player.hp, Math.round((CB.hero(s).cap || 1000) * 0.6));
      // (closed in the middle of the watch, it begins again: once or twice a night, not so often it never ends)
      if (tally.saves < 2 && rnd() < 0.002) {
        what = 'saving and loading in the night';
        s = reload(s);
        tally.saves++;
        continue;
      }
      what = `the night (${s.tod.toFixed(2)})`;
      if (CB.inCombat(s)) {
        const q = rnd();
        const kit = CB.kitOf(s).filter((m) => !m.locked);
        if (q < 0.04 && kit.length) {
          if (CB.castCmd(s, kit[Math.floor(rnd() * kit.length)].id)) tally.casts++;
        } else if (q < 0.06) CB.dashCmd(s, [rnd() - 0.5, rnd() - 0.5]);
        else if (q < 0.4) CB.attackCmd(s);
      }
      E.step(s, 0.1, rnd() < 0.3 ? { x: rnd() - 0.5, y: rnd() - 0.5 } : null);
      tally.steps++;
    }
  } catch (e) {
    return { error: `seed ${seed} (${said}, ${where}), step ${k} (${what}), day ${s.day}: ${e.stack}`, tally, s, seen };
  }
  return { error: null, tally, s, seen };
}

test('長玩・海上的血月 2.2：交給皇朝的三種回信（替欽天監畫、站到城那一邊、不回信），那一夜在城裡或海上隨機打、中途存讀檔，到天亮以後，不出任何例外', () => {
  try {
    for (const [seed, said, where] of [[2271, 'court', 'wangchao'], [2272, 'city', 'wangchao'], [2273, 'aside', 'wangchao'], [2274, 'city', 'wh_sea'], [2275, 'court', 'wangchao']]) {
      const run = soakSeaNight(seed, said, where);
      if (process.env.SOAK_LOG) console.log('SEA', said, where, run.s?.day, JSON.stringify(run.tally), [...(run.seen || [])].join(' '), JSON.stringify(run.s?.vars.seaNight && { ring: run.s.vars.seaNight.ring, side: run.s.vars.seaNight.side, done: run.s.vars.seaNight.done }));
      assert.equal(run.error, null, run.error || '');
      assert.ok(run.seen.has('sn_rise'), `${said}: the moon rose`);
      assert.ok(run.s.dead || N.seaNightDone(run.s), `${said} (${where}): dawn came`);
      assert.equal(mapOf(run.s.player.loc), run.s.world.map, 'where you are is on the map you are on');
    }
  } finally {
    useMap('donghuang');
  }
});
