// 長玩 (3.0「天傾」R7, docs/3.0天傾做法.md 十一): years lived on 天傾 at random (three each with SOAK_YEARS=3), and not
// one exception whatever comes up —
// - over by foot from 斷雲崖 or down from the top of 不周山, back by either, and over again; into the pillar at one end
//   and out at the other; up in the air under a low sky, and down;
// - every place on it seen to, the three who wait talked with, their game played and the three strokes stood, things
//   bought and made of what its beasts leave; the gate knocked at, sixty days between;
// - its light by day and by night, its blinks and what comes out in them, its breath; fights fought at random where they
//   are met (won, lost, run from, closed in the middle); whoever goes down is carried home;
// - rests, seclusions, days sat out; saved and loaded all the way through;
// by nine lives, from a 築基 who has no business there to a 化神, the system asleep or awake, the page every way it can
// stand, the third chapter over or not begun, the people you knew alive, dead, or torn out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import * as SV from '../src/core/save.js';
import * as A from '../src/core/actions.js';
import * as N from '../src/world/night.js';
import { choose, continueEvent, endRealFight } from '../src/core/events.js';
import { NODES, mapOf } from '../src/world/map.js';
import { useMap } from '../src/world/atlas.js';
import { pools } from '../src/core/body.js';
import { REALMS } from '../src/core/cultivation.js';
import { POIS, NPC_SPOTS } from '../src/world/places.js';
import { TIANQING_PLACES } from '../src/world/maps/tianqing.js';
import { ITEMS } from '../src/content/items.js';
import { EVENT_LIST } from '../src/content/index.js';
import { collides, nearestOpen, skyAt } from '../src/world/terrain.js';
import { blinkOf } from '../src/world/candle.js';
import { tqOf } from '../src/world/tianqing.js';
import { nextGoal } from '../src/world/guide.js';
import { storiesOf } from '../src/content/stories.js';
import { annalsOf } from '../src/content/annals.js';
import { pastOf } from '../src/world/npcs.js';
import { fateLine } from '../src/world/ending.js';
import { checkFeats } from '../src/world/feats.js';
import { dateOf } from '../src/core/calendar.js';
import { waitUntil, goToPoi } from './helpers.js';
import { atTianqing, DT } from './tq.js';

/** How long each life stays: a year as a rule (nine lives: nine years of it); SOAK_YEARS=3 for the long one. */
const YEARS = Number(process.env.SOAK_YEARS) || 1;
/** Other lives than the usual nine (SOAK_SEED=100, 200, …). */
const SHIFT = Number(process.env.SOAK_SEED) || 0;
/** 天傾's own beasts, by id. */
const BEASTS_HERE = TIANQING_PLACES.BEASTS;
const WAITERS = ['yan_jiu', 'bu_qiao', 'yun_niang'];

// What is only for the eye goes by Math.random: seeded too, each run from its own seed, so a run can be played again.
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

/** Nothing a player reads may be half made. */
function readable(text, where) {
  if (text == null) return;
  assert.doesNotMatch(String(text), /undefined|NaN|\[object|null|=>/, `${where}: ${String(text).slice(0, 160)}`);
}

/** The world takes so many steps; what it says is read; a fight met on the way is fought. */
function go(s, rnd, tally, input, steps, dt = DT) {
  for (let f = 0; f < steps && !s.pending && !s.dead && !s.rtFight; f++) {
    if (CB.inCombat(s)) {
      tally.fights++;
      fightOut(s, rnd, tally);
      continue;
    }
    E.step(s, dt, typeof input === 'function' ? input() : input);
    tally.steps++;
    const n = blinkOf(s).n;
    if (n > (tally.at || 0)) tally.blinks += n - (tally.at || 0);
    tally.at = n;
  }
  hear(s, tally);
}

function hear(s, tally) {
  for (const f of E.takeFeed(s) || []) {
    readable(f.text, 'the world says');
    if (/你的靈力轉得慢了|你的靈力提不太起來/.test(f.text)) tally.breath++;
    if (/——天蠹！/.test(f.text)) tally.packs++;
    if (/像碰到了紙/.test(f.text)) tally.ceiling++;
  }
}

/** A breath of a fight, fought at random: a blow, a cast, a dash, a pill — or just moving. */
function blow(s, rnd, tally) {
  const q = rnd();
  const moves = CB.kitOf(s).filter((m) => !m.locked);
  if (q < 0.05 && moves.length) CB.castCmd(s, moves[Math.floor(rnd() * moves.length)].id);
  else if (q < 0.08) CB.dashCmd(s, [rnd() - 0.5, rnd() - 0.5]);
  else if (q < 0.25) CB.attackCmd(s);
  else if (q < 0.26) CB.pillCmd(s);
  else if (q < 0.262) CB.shenCmd(s, [rnd() - 0.5, rnd() - 0.5]);
  E.step(s, DT, rnd() < 0.3 ? { x: rnd() - 0.5, y: rnd() - 0.5 } : null);
  tally.steps++;
}

/** A fight in the world, fought out at random a while (and, still going, walked away from). */
function fightOut(s, rnd, tally, frames = 420) {
  for (const b of CB.beastsInWorld(s, 700)) if (b.aggro) tally.kinds.add(b.def.kind);
  for (let f = 0; f < frames && CB.inCombat(s) && !s.dead && !s.pending; f++) blow(s, rnd, tally);
  if (!CB.inCombat(s) || s.pending || s.dead) return;
  const a = rnd() * Math.PI * 2;
  for (let f = 0; f < 420 && CB.inCombat(s) && !s.dead && !s.pending; f++) E.step(s, DT, { x: Math.cos(a), y: Math.sin(a) });
  tally.ran++;
}

/** A fight of the story's, where you stand: fought, or closed in the middle, or ended one way or another. */
function fightIt(s, rnd, tally) {
  if (rnd() < 0.5) for (let f = 0; f < 1200 && s.rtFight && !s.pending && !s.dead; f++) blow(s, rnd, tally);
  if (!s.rtFight || s.pending || s.dead) return s;
  if (rnd() < 0.15) {
    const t = reload(s);
    E.step(t, DT, null);
    tally.saves++;
    return t;
  }
  const q = rnd();
  endRealFight(s, q < 0.6 ? 'won' : q < 0.85 ? 'lost' : 'fled');
  return s;
}

/** Whatever card is up: read, and answered at random. */
function handle(s, rnd, tally, seen) {
  if (s.rtFight) return fightIt(s, rnd, tally);
  const P = s.pending;
  if (P.id) seen.add(P.step && P.step !== 'start' ? `${P.id}.${P.step}` : P.id);
  readable(P.title, `${P.id} title`);
  readable(P.text, `${P.id}.${P.step}`);
  if (P.result) readable(P.result.text, `${P.id}.${P.step} result`);
  if (P.notice || P.result) {
    continueEvent(s);
    return s;
  }
  for (const c of P.choices) readable(c.text, `${P.id}.${P.step} choice`);
  const opts = P.choices.filter((c) => !c.disabled);
  assert.ok(opts.length && !opts.some((c) => c.fallback), `a usable choice in ${P.id}.${P.step}`);
  choose(s, opts[Math.floor(rnd() * opts.length)].i);
  return s;
}

/** Up to a place (as if walked there), and see to it. */
function visit(s, poi) {
  goToPoi(s, poi);
  if (!s.pending && !s.rtFight) E.interact(s, { kind: 'poi', id: poi });
}

/** What there is to do on 天傾: each a turn of it. */
const DO = {
  // a walk with no end in view, day or night
  wander: [22, (s, rnd, tally) => {
    const a = rnd() * Math.PI * 2;
    go(s, rnd, tally, { x: Math.cos(a), y: Math.sin(a) }, 200 + Math.floor(rnd() * 300));
  }],
  // off to somewhere known on this map, on foot
  trek: [12, (s, rnd, tally) => {
    const known = Object.keys(NODES).filter((id) => s.nodes[id]?.known && NODES[id].at && mapOf(id) === s.world.map && id !== 'zhuxin');
    if (!known.length) return;
    E.walkTo(s, ...NODES[known[Math.floor(rnd() * known.length)]].at);
    go(s, rnd, tally, null, 900);
  }],
  // to any of its places, and see to it
  see: [24, (s, rnd, tally) => {
    const list = POIS.filter((p) => mapOf(p.region) === s.world.map && E.poiVisible(s, p) && !p.hidden);
    const p = list[Math.floor(rnd() * list.length)];
    if (p) visit(s, p.id);
    E.takeSignals(s);
  }],
  // 雲娘's shelf
  shelf: [4, (s, rnd, tally) => {
    visit(s, 'hm_shelf');
    if (E.takeSignals(s).some((sig) => sig.open === 'shop')) trade(s, rnd, tally);
  }],
  // a word with one of the three
  talk: [12, (s, rnd) => {
    const id = WAITERS[Math.floor(rnd() * WAITERS.length)];
    const at = Object.values(NPC_SPOTS[id] || {})[0];
    if (!at) return;
    const spot = nearestOpen(s, at[0], at[1] + 24, 6);
    if (spot) E.placeAt(s, ...spot);
    if (!s.pending) E.interact(s, { kind: 'npc', id });
  }],
  // where its beasts are (one kind as likely as another)
  hunt: [9, (s, rnd, tally) => {
    const kinds = [...new Set(BEASTS_HERE.map((b) => b.kind))];
    const kind = kinds[Math.floor(rnd() * kinds.length)];
    const those = BEASTS_HERE.filter((b) => b.kind === kind);
    const m = those[Math.floor(rnd() * those.length)];
    if (m.kind === 'xing_hai' || rnd() < 0.3) s.tod = 22;
    const spot = nearestOpen(s, m.x + 60 * (rnd() - 0.5), m.y + 60 * (rnd() - 0.5), 8);
    if (!spot) return;
    E.placeAt(s, ...spot);
    go(s, rnd, tally, null, 90);
  }],
  fly: [8, (s, rnd, tally) => {
    if (!E.takeOff(s)) return;
    tally.flights++;
    const a = rnd() * Math.PI * 2;
    go(s, rnd, tally, { x: Math.cos(a), y: Math.sin(a) }, 260);
    if (!s.pending && s.world.fly) {
      const z = s.world.fly.z;
      assert.ok(Number.isFinite(z), 'a height');
      const top = skyAt(s.world.x, s.world.y);
      assert.ok(top == null || z <= top + 1, `under the sky (${Math.round(z)} of ${Math.round(top)})`);
      E.land(s);
      go(s, rnd, tally, null, 240);
    }
  }],
  // a night by a fire or on the ground; days sat out; a seclusion
  rest: [12, (s, rnd) => {
    E.rest(s, ['dusk', 'night', 'dawn', 2][Math.floor(rnd() * 4)]);
  }],
  days: [10, (s, rnd) => {
    waitUntil(s, s.day + 2 + Math.floor(rnd() * 20));
  }],
  // 七月初七 with 雲娘
  seventh: [1, (s) => {
    const d = dateOf(s.day);
    const to = (((7 - d.month) * 30 + 7 - d.day) % 360 + 360) % 360;
    waitUntil(s, Math.floor(s.day) + (to || 360));
    if (s.pending) return;
    s.tod = 19;
    const spot = nearestOpen(s, Object.values(NPC_SPOTS.yun_niang)[0][0], Object.values(NPC_SPOTS.yun_niang)[0][1] + 24, 6);
    E.placeAt(s, ...spot);
    if (!s.pending) E.interact(s, { kind: 'npc', id: 'yun_niang' });
  }],
  seclude: [5, (s, rnd) => {
    if (A.seclusionBlocker(s)) return;
    A.startSeclusion(s, 5 + Math.floor(rnd() * 50), 0);
    A.tickSeclusion(s, 1e13);
  }],
  // back over to 北原 for a while: the gate, the cliffs
  home: [6, (s, rnd, tally) => {
    const way = rnd() < 0.5 ? 'xilu' : 'houmen';
    E.placeAt(s, ...NODES[way].at);
    if (s.pending) return;
    if (E.crossTo(s, way)) tally.crossings++;
  }],
};

/** On 北原 again: the gate knocked at, west looked at, and over once more. */
const NORTH = {
  gate: [4, (s) => visit(s, 'bz_gate')],
  west: [3, (s) => visit(s, 'bz_west')],
  road: [3, (s, rnd, tally) => {
    const way = rnd() < 0.5 ? 'duanyun_cliffs' : 'buzhou';
    E.placeAt(s, ...NODES[way].at);
    if (!s.pending && E.crossTo(s, way)) tally.crossings++;
  }],
  days: [2, (s, rnd) => waitUntil(s, s.day + 5 + Math.floor(rnd() * 25))],
};

/** At 雲娘's shelf: something bought, something made of what you have. */
function trade(s, rnd, tally) {
  const shop = A.shopHere(s);
  if (!shop) return;
  s.player.ls = Math.max(s.player.ls, 3000);
  const id = shop.stock[Math.floor(rnd() * shop.stock.length)];
  if (typeof id === 'string') A.buy(s, id);
  if (s.player.items.xingdeng && rnd() < 0.7) {
    A.equip(s, 'xingdeng');
    tally.lamp++;
  }
  // (what it takes, as if brought back from out there; made: a card says so)
  const r = shop.recipes[Math.floor(rnd() * shop.recipes.length)];
  for (const [m, n] of Object.entries(ITEMS[r].craft.items)) if ((s.player.items[m] || 0) < n && rnd() < 0.8) s.player.items[m] = n;
  if (!A.canCraft(s, r)) return;
  A.craft(s, r);
  assert.ok(s.pending && s.player.items[r] > 0, `${r} made, and a word said of it`);
  tally.made.add(r);
}

function pickOf(table, rnd) {
  const all = Object.values(table).reduce((n, [w]) => n + w, 0);
  let q = rnd() * all;
  for (const [name, [w, f]] of Object.entries(table)) if ((q -= w) < 0) return [name, f];
  return Object.entries(table).map(([name, [, f]]) => [name, f])[0];
}

/** What has to hold at every turn. */
function invariants(s, was) {
  const w = s.world;
  assert.ok(['tianqing', 'beiyuan'].includes(w.map), `on 天傾 or by it (${w.map})`);
  assert.ok(NODES[s.player.loc], `in a known region (${s.player.loc})`);
  assert.equal(mapOf(s.player.loc), w.map, 'where you are is on the map you are on');
  assert.ok(Number.isFinite(w.x) && Number.isFinite(w.y) && w.x >= 0 && w.y >= 0, 'somewhere');
  if (!w.fly && !s.pending) assert.ok(!collides(s, w.x, w.y, 2), `not in the rock (${Math.round(w.x)},${Math.round(w.y)} ${s.player.loc})`);
  const p = s.player;
  assert.ok(p.hp > 0 && (p.mp ?? 0) >= 0 && p.ls >= 0, `hp ${p.hp} mp ${p.mp} ls ${p.ls}`);
  assert.ok(p.realm < REALMS.length && s.tod >= 0 && s.tod < 24, 'sane');
  for (const [id, n] of Object.entries(p.items)) assert.ok(n > 0 && ITEMS[id], `item ${id} × ${n}`);
  const t = tqOf(s) || {};
  assert.ok((t.knock?.n || 0) >= was.knock, 'the gate knocked at no fewer times than before');
  if (was.sky != null) assert.equal(t.sky, was.sky, 'the day you touched the sky stays that day');
  if (was.won) assert.ok(t.swords?.won, 'the three strokes, stood once, stay stood');
  if (w.map === 'tianqing') {
    const stars = POIS.filter((q) => q.id.startsWith('ls_star_') && E.poiVisible(s, q));
    assert.ok(stars.length <= 12, `no more than twelve stars (${stars.length})`);
    for (const q of stars) readable(E.poiName(s, q), q.id);
  }
  if (!s.secl && !s.dead) {
    const goal = nextGoal(s);
    assert.ok(goal?.key && goal.text && goal.why, `the goal line (${w.map})`);
    readable(goal.text + goal.why, goal.key);
  }
  return { knock: t.knock?.n || 0, sky: t.sky ?? null, won: !!t.swords?.won };
}

/** Now and then the pages of 見聞 are opened: they have to have something to say for any life. */
function pages(s) {
  for (const x of storiesOf(s)) {
    readable(x.title, 'story');
    for (const st of x.steps || []) readable(st.label ?? st.title ?? st.text ?? (typeof st === 'string' ? st : ''), `story ${x.id}`);
    readable(x.next, `story ${x.id} next`);
    readable(x.end, `story ${x.id} end`);
  }
  for (const x of annalsOf(s).have) readable(x.text, `annal ${x.id}`);
  for (const id of WAITERS) {
    for (const l of pastOf(s, id)) readable(l, id);
    readable(fateLine(s, id), `fate of ${id}`);
  }
  checkFeats(s);
}

/** A life come to 天傾: as it is described, by the way it says. */
function begin(p) {
  const s = atTianqing(p.seed, p);
  Object.assign(s.player, { injury: 0, techs: ['qingmu', 'xuanshui', 'fox_fire', 'jianzhen'] });
  Object.assign(s.player.items, { qinggang_sword: 1, heal_pill: 4, fire_talisman: 3 });
  if (p.third) Object.assign(s.flags, { zhongzhou_crossed: true, wuhai_crossed: true, blood_night_done: true, finger_done: true, finger_taken: true, chapter3_done: true });
  if (p.night) {
    N.openNight(s, 'away');
    N.missNight(s, 'away');
    N.settle(s);
    s.flags.blood_night_done = true;
  }
  // (those you knew who have gone: their stars are here)
  for (const [id, back] of p.gone || []) {
    const n = s.npcs[id];
    if (n?.alive) Object.assign(n, { alive: false, diedDay: s.day - back, met: true });
  }
  delete s.vars.sky;
  s.sched = [];
  if (p.by === 'air') {
    s.world.cross = 'houmen';
    E.step(s, 0.05, null);
  }
  return s;
}

function soak(p) {
  seedEye(p.seed);
  const rnd = dice(p.seed + 1);
  let s = begin(p);
  const end = s.day + 360 * (p.years || YEARS);
  const tally = {
    steps: 0, fights: 0, ran: 0, saves: 0, crossings: 0, flights: 0, blinks: 0, packs: 0, breath: 0, ceiling: 0, carried: 0, lamp: 0, turns: 0,
    made: new Set(), kinds: new Set(), did: {},
  };
  const seen = new Set();
  let was = { knock: 0, sky: null, won: false };
  let what = '';
  let k = 0;
  try {
    for (k = 0; k < 2600 && s.day < end && !s.dead; k++) {
      tally.turns++;
      what = 'what holds';
      was = invariants(s, was);
      if (s.pending || s.rtFight) {
        what = `the event ${s.pending?.id || 'fight'}.${s.pending?.step || ''}`;
        if (s.pending?.notice && /撿回來的/.test(s.pending.text || '')) tally.carried++;
        s = handle(s, rnd, tally, seen);
        continue;
      }
      if (s.world.cross) {
        what = `over by ${s.world.cross}`;
        E.step(s, 0.05, null);
        continue;
      }
      // (kept on their feet between fights: the places are what is being played, not the dying of wounds)
      if (s.player.injury >= 2) s.player.injury = 0;
      if (s.player.hp < pools(s).cap * 0.3) s.player.hp = pools(s).cap;
      if (rnd() < 0.05) {
        what = 'saving and loading';
        s = reload(s);
        tally.saves++;
        tally.at = 0;
        continue;
      }
      if (k % 40 === 0) {
        what = 'the pages of 見聞';
        pages(s);
      }
      const [name, f] = pickOf(s.world.map === 'tianqing' ? DO : NORTH, rnd);
      what = `${name} (${s.world.map}, ${s.player.loc})`;
      tally.did[name] = (tally.did[name] || 0) + 1;
      f(s, rnd, tally);
      hear(s, tally);
    }
  } catch (e) {
    return { error: `seed ${p.seed} ${JSON.stringify(p)}, turn ${k} (${what}), day ${s.day}, ${s.world.map} ${Math.round(s.world.x)},${Math.round(s.world.y)}: ${e.stack}`, tally, s, seen };
  }
  return { error: null, tally, s, seen, end };
}

const GONE = [['song_he', 900], ['wang_er', 400], ['qian_banxian', 200], ['zhao_hu', 90], ['shen_qingge', 30]];
/** The lives: nine, in three tests (so they can run side by side with the rest). */
const LIVES = [
  { seed: 3001, realm: 2, stage: 3, years: 1 },
  { seed: 3002, realm: 3, stage: 3, awake: false, by: 'foot' },
  { seed: 3003, realm: 4, stage: 0, awake: true, frags: 'all', page: 'wash', third: true, gone: GONE },
  { seed: 3004, realm: 4, stage: 0, awake: false, page: 'open', by: 'air', night: true },
  { seed: 3005, realm: 4, stage: 1, awake: true, page: 'keep', third: true, by: 'air', gone: GONE.slice(0, 3) },
  { seed: 3006, realm: 4, stage: 2, awake: true, frags: 'all', page: 'self', third: true, night: true, gone: GONE },
  { seed: 3007, realm: 4, stage: 3, awake: true, page: 'su', by: 'air' },
  { seed: 3008, realm: 5, stage: 0, awake: true, frags: 'all', page: 'keep', third: true, gone: GONE },
  { seed: 3009, realm: 3, stage: 2, awake: true, page: 'open', by: 'air', gone: GONE.slice(0, 1) },
];

const ALL = { sum: {}, seen: new Set(), kinds: new Set(), made: new Set(), sky: 0 };

function soakAll(lives) {
  try {
    for (const life of lives) {
      const p = { ...life, seed: life.seed + SHIFT };
      const t0 = performance.now();
      const run = soak(p);
      const { s, tally } = run;
      if (process.env.SOAK_LOG) {
        const { made, kinds, did, ...n } = tally;
        console.log('TQ', p.seed, REALMS[s.player.realm].name, s.player.stage, 'day', Math.round(s.day), s.world.map, `${((performance.now() - t0) / 1000).toFixed(1)}s`, JSON.stringify(n), [...made].join(' '), [...kinds].join(' '), JSON.stringify(did), JSON.stringify(tqOf(s)));
      }
      assert.equal(run.error, null, run.error || '');
      assert.ok(!s.dead, `alive (${JSON.stringify(s.dead)})`);
      assert.ok(s.day >= run.end, `the years gone by (${JSON.stringify({ ...tally, made: 0, kinds: 0 })})`);
      for (const [key, n] of Object.entries(tally)) if (typeof n === 'number') ALL.sum[key] = (ALL.sum[key] || 0) + n;
      for (const id of run.seen) ALL.seen.add(id);
      for (const id of tally.kinds) ALL.kinds.add(id);
      for (const id of tally.made) ALL.made.add(id);
      if (tqOf(s)?.sky != null) ALL.sky++;
    }
  } finally {
    useMap('donghuang');
    Math.random = realRandom;
  }
}

test('長玩・天傾 3.0：築基、金丹、元嬰初期——在天傾住三年：走動、過夜、打架、三個等門的人、敲門、柱心、低空飛、回北原再來', () => {
  soakAll(LIVES.slice(0, 3));
});

test('長玩・天傾 3.0：元嬰初期到後期——系統醒著睡著、那一頁各種了結、血月過後、認識的人走了幾個', () => {
  soakAll(LIVES.slice(3, 6));
});

test('長玩・天傾 3.0：元嬰圓滿、化神、金丹後期——同上', () => {
  soakAll(LIVES.slice(6));
});

/** What must have come about in one life or another, and has not yet. */
function missing() {
  const { sum, seen, kinds, made, sky } = ALL;
  const long = YEARS >= 3;
  const out = [];
  for (const key of ['blinks', 'packs', 'breath', 'ceiling', 'carried', 'crossings', 'saves', 'flights', 'fights', 'ran', 'lamp']) if (!(sum[key] > 0)) out.push(key);
  for (const k of ['tian_du', 'du_mu', 'xing_hai', 'lei_mang', 'shi_lei', 'lei_shou']) if (!kinds.has(k)) out.push(`${k} fought`);
  for (const r of ['xingdeng', 'tianyi', 'buzhou_sword']) if (!made.has(r)) out.push(`${r} made`);
  if (sky < (long ? 6 : 3)) out.push(`the sky touched in ${sky} lives only`);
  // what 3.0 has to tell: all of it met by one or another (but for what is met before you come, or once in a year)
  const own = EVENT_LIST.map((e) => e.id).filter((id) => /^(hm|yj|bq|xl|zy|lz|dz|zx|dh|dx|ls)_/.test(id) || ['yn_visit', 'tq_blink', 'tq_qi', 'tj_sky_touch', 'tj_sky_again', 'tj_hole_in', 'tj_letter_read', 'bt_heaps_look', 'bt_wall_read', 'bz_knock', 'bz_west_look'].includes(id));
  const missed = own.filter((id) => !seen.has(id));
  if (missed.length > (long ? 4 : 12)) out.push(`met: ${own.length - missed.length} of ${own.length}; not ${missed.join(' ')}`);
  return out;
}

test('長玩・天傾 3.0 合起來看：眨眼、黑裡來的天蠹、呼吸、碰到天、被撿回候門坡、來回、存讀檔都有過；每一種對手都遇過；3.0 的事件大多都看過', () => {
  // (what nine lives meet with is luck: as many more as it takes, up to twice as many)
  let more = 0;
  for (; more < 18 && missing().length; more++) soakAll([{ ...LIVES[more % 9], seed: LIVES[more % 9].seed + 50 + more }]);
  if (process.env.SOAK_LOG) console.log('TQ ALL', more, JSON.stringify(ALL.sum), [...ALL.kinds].join(' '), [...ALL.made].join(' '), ALL.sky, [...ALL.seen].join(' '));
  assert.deepEqual(missing(), [], `after ${more} lives more: ${JSON.stringify(ALL.sum)}`);
});
