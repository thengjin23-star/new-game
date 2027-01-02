// 長玩 (3.1「重抄」S8, docs/3.1重抄做法.md 十一): lives of nearly three hundred years, from 3050 to 3330 — across 3112, 3212
// and 3312 — each with the finger gone one way and the page ended another; and old saves, taken up where they stopped (the
// 3.0 ones written by the code of 3.0.6: an 元嬰 in 天傾 in 3063, a 化神 in 3190). They do what the line at the top says, or anything else: sit for years, cross from land to land, live behind a counter, look at old things again, save
// and load. Nothing is thrown; nothing is said that is no words; nobody who has gone speaks; and at the end of it
// everything that was to come has come.
//   SOAK_ALL=1     all twenty-five, each way of the finger with each end of the page (five of them otherwise); every old save, thirteen more
//   SOAK_PART=0/3  …of these, every third, from the first on (to run three parts at once)
//   SOAK_LOG=1     says how each of them went
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/world/explore.js';
import * as A from '../src/core/actions.js';
import { startEvent, choose, continueEvent, endRealFight } from '../src/core/events.js';
import { parseSave, serialize } from '../src/core/save.js';
import { dayAt, yearNow } from '../src/core/calendar.js';
import { pools } from '../src/core/body.js';
import { SHOPS } from '../src/content/items.js';
import { storiesOf } from '../src/content/stories.js';
import { ANNALS } from '../src/content/annals.js';
import { NODES, descOf, mapOf } from '../src/world/map.js';
import { POIS } from '../src/world/places.js';
import { CROSSINGS, useMap, wayFrom } from '../src/world/atlas.js';
import { nextGoal } from '../src/world/guide.js';
import { checkFeats } from '../src/world/feats.js';
import { speakerOf } from '../src/world/speakers.js';
import { whoNow } from '../src/world/heirs.js';
import { heirOf } from '../src/world/lives.js';
import { NAMED } from '../src/world/npcs.js';
import { JIAZI_SHORES, jiaziDay } from '../src/world/ferryman.js';
import { HU_AT } from '../src/world/foxnight.js';
import { dayanDay, dayanHow } from '../src/world/dayan.js';
import { breakupDays, copyOf, pactDays } from '../src/world/copies.js';
import { wayOf } from '../src/world/beats4.js';
import { endPage } from '../src/world/page.js';
import { SPOTS, daoPage, wuOf } from '../src/world/dao.js';
import { LOOKS } from '../src/content/dao.js';
import { STALLS, mayStay } from '../src/world/fan.js';
import * as CB from '../src/world/combat.js';
import { jieFalls } from '../src/core/jie.js';
import { cloudWaits } from '../src/world/leijie.js';
import { afterNight, anything, dice, fightOut, go, reload } from './soakkit.js';
import { ALL, NOT_WORDS, SETTLED } from './heirkit.js';
import { goTo, goToPoi } from './helpers.js';

const FINGERS = ['destroyed', 'sealed', 'court', 'taken', 'thrown'];
const PAGES = ['none', 'wash', 'keep', 'self', 'su'];
const FROM = dayAt(38);
const UNTIL = dayAt(318);

/** 元嬰 (or more) in 3050, everyone known, the first three chapters behind them, the finger and the page seen to. */
function life(seed, finger, page) {
  const s = afterNight(seed, finger === 'thrown' ? 'taken' : finger);
  s.day = FROM;
  s.sched = [];
  s.arcIdx = 99;
  Object.assign(s.player, { realm: seed % 2 ? 4 : 5, stage: 0, ls: 5000 });
  for (const x of [...SETTLED, ...['nanling', 'ximo', 'beiyuan', 'zhongzhou', 'wuhai', 'tq'].map((m) => `${m}_crossed`)]) s.flags[x] = true;
  Object.assign(s.flags, { lg_side: 'xie_default', chapter2_done: true, page_first: true, ...(finger === 'thrown' && { finger_thrown: true }), ...(finger === 'sealed' && { qintian_disbanded: true }) });
  s.vars.page = { ink: 4, lines: [], wake: true, marks: [3] };
  if (page !== 'none') endPage(s, page === 'self' || page === 'su' ? 'write' : page, { who: page });
  const open = ['sword_scar_read', 'sword_stele_read', 'ye_zz_met', 'ge_met', 'hl_open', 'hl_seen', 'palace_open', 'palace_seen', 'gx_guard_down', 'gx_page', 'wanghe_read', 'sun_master_done', 'sun_out'];
  for (const x of open) s.flags[x] = true;
  for (const id of Object.keys(NAMED)) if (s.npcs[id]?.alive) Object.assign(s.npcs[id], { met: true, favor: 20 + (seed * 13 + id.length * 7) % 50 });
  for (const id of Object.keys(NODES)) if (NODES[id].at) Object.assign((s.nodes[id] ||= {}), { known: true, visited: true });
  s.npcs.hu_sanniang.loc = 'fox_shrine';
  E.ensureWorld(s);
  return s;
}

/** What is on the screen must be words, and nobody says it who has gone. */
function look(s, p, wrong) {
  const said = [p.title, p.text, p.pre, p.result?.text, ...(p.choices || []).map((c) => c.text), ...(p.chips || p.enterChips || []).map((c) => c.text ?? c)];
  for (const t of said) {
    const words = t == null || typeof t === 'string' ? t : JSON.stringify(t);
    if (words && NOT_WORDS.test(words)) wrong.add(`${p.id || p.title}: ${words.slice(0, 80)}`);
  }
  const who = speakerOf(s, p);
  const n = who?.id && s.npcs[who.id];
  // (the night they go in is the one in which they have gone)
  if (n && !n.alive && !who.dressed && p.id !== 'lv_night') wrong.add(`${p.id}/${p.step}: ${n.name}, gone, speaks`);
}

/** Whatever is on screen, chosen at random (wants: words of a choice to take if it is there), all of it looked at. */
function through(s, R, wants = null) {
  for (let k = 0; (s.pending || s.rtFight) && !s.dead; k++) {
    assert.ok(k < 500, `${s.pending?.id}: it goes on for ever`);
    if (s.rtFight) {
      endRealFight(s, R.rnd() < 0.8 ? 'won' : 'lost');
      continue;
    }
    const p = s.pending;
    if (p.id) R.seen.add(p.id);
    look(s, p, R.wrong);
    if (p.notice || p.result) {
      continueEvent(s);
      continue;
    }
    const all = p.choices.filter((c) => !c.disabled);
    const c = (wants && all.find((x) => wants.test(x.text))) || all[Math.floor(R.rnd() * all.length)];
    choose(s, c.i);
  }
  // (a life that ends on the way goes on all the same: it is the world's three hundred years that are looked at here)
  if (s.dead) {
    R.tally.deaths += 1;
    s.dead = null;
    s.pending = null;
    s.queue = [];
  }
  if (s.player.hp < 30) s.player.hp = pools(s).cap;
}

/** Over land and water to a region, whatever maps lie between. */
function travel(s, R, region) {
  const want = mapOf(region);
  for (let hop = 0; hop < 6 && s.world.map !== want; hop++) {
    // (the first step of the shortest way there)
    const from = { [s.world.map]: null };
    const list = [s.world.map];
    for (const m of list) {
      for (const id of Object.keys(CROSSINGS)) {
        if (CROSSINGS[id].swim || mapOf(wayFrom(id)) !== m || CROSSINGS[id].to in from || (CROSSINGS[id].show && !CROSSINGS[id].show(s))) continue;
        from[CROSSINGS[id].to] = [m, id];
        list.push(CROSSINGS[id].to);
      }
    }
    if (!from[want]) return false;
    let step = from[want];
    while (step[0] !== s.world.map) step = from[step[0]];
    s.world.fly = null;
    if (!E.crossTo(s, step[1])) return false;
    R.tally.crossings += 1;
    through(s, R);
  }
  if (s.world.map !== want) return false;
  goTo(s, region);
  through(s, R);
  return true;
}

/** Walk up to a place and press its button. */
function press(s, R, id, wants = null) {
  goToPoi(s, id);
  through(s, R);
  E.interact(s, { kind: 'poi', id });
  through(s, R, wants);
}

/** Wait about, where you are, until a day has come. */
function till(s, R, day) {
  for (let k = 0; k < 200 && s.day < day; k++) {
    E.rest(s, 6);
    through(s, R);
  }
}

/** At a gate: tried; and the 劫 it opens, fought for a while, then over one way or the other. */
function rise(s, R) {
  A.attemptBreakthrough(s);
  through(s, R);
  if (!s.jie) return;
  E.ensureWorld(s);
  s.world.fly = null;
  E.step(s, 0.05, null);
  through(s, R);
  // (3.2) (the thunder waits: letFall)
  if (!cloudWaits(s)) under(s, R);
}

/** In the middle of a 劫: fought for a while, then over one way or the other. */
function under(s, R) {
  const ground = s.jie?.place || s.jie?.kind;
  s.world.fly = null;
  // (kept on your feet, and it a little weaker all the time)
  for (let k = 0; k < 150 && s.jie && (!s.pending || s.pending.id === 'yj_thunder'); k++) {
    // (衍九, come in the third 重: whatever you answer him)
    if (s.pending) {
      through(s, R);
      R.grounds.push(`衍九:${s.jie?.yj}`);
    }
    if (!CB.inCombat(s)) E.step(s, 0.05, null);
    for (const b of CB.beastsInWorld(s)) if (b.phantom && b.maxHp) b.hp = Math.min(b.hp, Math.max(1, b.maxHp * (1 - k / 60)));
    if (R.rnd() < 0.9) CB.hero(s).hp = CB.hero(s).cap;
    fightOut(s, R.rnd, R.tally, 30);
  }
  assert.ok(!s.jie || s.pending, `a 劫 that does not end (${s.jie?.kind}, ${ground})`);
  R.tally.jie = (R.tally.jie || 0) + 1;
  R.grounds.push(ground);
  through(s, R);
}

/** (3.2) The 劫雲 that goes where you go: taken somewhere, or not, and let fall there. */
const GROUNDS = ['qingshi_town', 'linjiang', 'mirror_lake', 'black_forest', 'wilds', 'iron_mine', 'leize', 'luoxing'];
function letFall(s, R) {
  if (R.rnd() < 0.7) travel(s, R, GROUNDS[Math.floor(R.rnd() * GROUNDS.length)]);
  s.world.fly = null;
  if (!cloudWaits(s) || A.cloudHeld(s)) return;
  A.askCloud(s);
  through(s, R, R.rnd() < 0.3 ? /先叫大家走開/ : /就在這裡/);
}

/** Do what the line at the top says, where it is of these years. */
function follow(s, R) {
  const goal = nextGoal(s);
  if (!goal) return;
  for (const t of [goal.text, goal.why]) if (NOT_WORDS.test(t)) R.wrong.add(`${goal.key}: ${t}`);
  R.goals.add(goal.key.split(':')[0]);
  const [kind, what] = goal.key.split(':');
  if (kind === 'bt') rise(s, R);
  else if (kind === 'jie') letFall(s, R);
  else if (kind === 'life' || kind === 'left') {
    const n = kind === 'life' ? s.npcs[what] : whoNow(s, what);
    if (!travel(s, R, n.loc)) return;
    for (let k = 0; k < 2; k++) {
      A.visit(s, n.id, { near: true });
      through(s, R);
    }
  } else if (kind === 'copy') {
    if (!travel(s, R, 'qingshi_town')) return;
    till(s, R, (what === 'pact' ? pactDays : breakupDays)(copyOf(s))[0]);
    if (s.tod < 7 || s.tod > 17) s.tod = 9;
    press(s, R, what === 'pact' ? 'shen_gate' : 'lin_gate');
  } else if (kind === 'jiazi') {
    const shores = Object.keys(JIAZI_SHORES).sort((a, b) => (mapOf(b) === s.world.map) - (mapOf(a) === s.world.map));
    if (!travel(s, R, shores[R.rnd() < 0.5 && mapOf(shores[1]) === s.world.map ? 1 : 0])) return;
    const day = jiaziDay(Math.round((s.day - jiaziDay(0)) / (jiaziDay(1) - jiaziDay(0))));
    till(s, R, day);
    if (s.day === day && s.tod < 19.1) s.tod = 19.1;
    go(s, R.rnd, R.tally, null, 10);
    through(s, R);
  } else if (kind === 'fox') {
    if (!travel(s, R, 'fox_shrine')) return;
    till(s, R, s.vars.hujie.day);
    if (s.day === s.vars.hujie.day && s.tod < 19.1) s.tod = 19.1;
    E.placeAt(s, HU_AT[0], HU_AT[1] + 60);
    through(s, R);
    for (let k = 0; k < 40 && !s.vars.hujie.end; k++) {
      go(s, R.rnd, R.tally, null, 60);
      through(s, R);
      if (s.day > s.vars.hujie.day + 1) break;
    }
  } else if (kind === 'dayan') {
    if (what === 'page') {
      if (travel(s, R, 'crane_ferry')) press(s, R, 'ferry_pier');
      return;
    }
    if (!travel(s, R, 'huangcheng')) return;
    if (what === 'day') {
      till(s, R, dayanDay(s));
      s.tod = Math.max(s.tod, 9.1);
    }
    go(s, R.rnd, R.tally, null, 40);
    through(s, R);
    press(s, R, 'hc_hall');
  } else if (kind === 'dao') {
    const P = SPOTS[what];
    const region = P.region || s.npcs[Object.keys(s.vars.lives?.gone || {}).find((id) => s.npcs[id]?.wentAt)]?.wentAt;
    if (!region || region === 'hidden_cave' || !travel(s, R, region)) return;
    s.tod = P.when ? 21 : 10;
    const had = wuOf(s).length;
    for (let k = 0; k < 3 && !s.dead && wuOf(s).length === had; k++) {
      const whom = (AGAIN_WHOM[what] || []).find((id) => s.npcs[id]?.alive);
      if (whom) {
        A.visit(s, whom, { near: true });
        through(s, R, LOOK_AGAIN);
      } else press(s, R, P.poi || AGAIN_AT[what] || `gr_${Object.keys(s.npcs).find((id) => s.npcs[id].wentAt === region)}`, LOOK_AGAIN);
    }
    R.looks[wuOf(s).length > had ? 'got' : 'not'].push(what);
  } else {
    const at = what && NODES[what]?.at ? what : null;
    if (at && mapOf(at) === s.world.map) {
      E.walkTo(s, ...NODES[at].at);
      go(s, R.rnd, R.tally, null, 200, 1 / 30);
      through(s, R);
    } else {
      anything(s, R.rnd, R.tally);
      through(s, R);
    }
  }
}

/** What is looked at again with somebody, or at a pier (content/events/dao.js); and the words of those choices. */
const AGAIN_WHOM = { ye: ['ye_guhan'], buqiao: ['bu_qiao'], yunheng: ['ge_yunheng'], sun: ['sun_zg', 'h_chun'] };
const AGAIN_AT = { crane: 'ferry_pier', boat: 'ferry_pier' };
const LOOK_AGAIN = new RegExp(Object.values(LOOKS).filter((x) => x.ask).map((x) => x.ask.replace(/\{\w+\}/g, '.').replace(/[？。]/g, '.')).join('|'));

/** Where one is asked in (content/events/fan.js ASKED_AT). */
const ASKED = { tofu: 'tofu_stall', du: 'ferry_pier', cha: 'teahouse_market', tie: 'smithy_forge' };

/** Behind a counter for a while, like anybody. */
function stayOn(s, R) {
  const shop = Object.keys(STALLS)[Math.floor(R.rnd() * 5)];
  if (!mayStay(s, shop) || !travel(s, R, STALLS[shop].region)) return;
  E.placeAt(s, ...STALLS[shop].at);
  through(s, R);
  startEvent(s, 'fan_ask', shop === 'yao' ? { npcId: s.npcs.sun_zg?.alive ? 'sun_zg' : 'h_chun' } : { data: { poi: ASKED[shop] } });
  through(s, R, R.rnd() < 0.8 ? /留下/ : null);
  R.tally.stays += 1;
}

/** Every shop on this map: what it has can be bought, whoever keeps it. */
function shopping(s, R) {
  for (const p of POIS) {
    if (!p.shop || mapOf(p.region) !== s.world.map || !SHOPS[p.shop] || !E.poiVisible(s, p)) continue;
    goToPoi(s, p.id);
    through(s, R);
    const shop = A.shopHere(s);
    if (!shop) continue;
    if (NOT_WORDS.test(`${shop.name}${shop.keeper}`)) R.wrong.add(`${p.shop}: ${shop.name} ${shop.keeper}`);
    s.player.ls += 2000;
    for (const id of shop.stock.slice(0, 2)) A.buy(s, id);
    R.tally.shops += 1;
  }
}

/** All that can be read about it all: stories, annals, feats, places, the way. */
function reading(s, R) {
  const say = (t, where) => { if (t != null && NOT_WORDS.test(String(t))) R.wrong.add(`${where}: ${String(t).slice(0, 80)}`); };
  // (two of the old saves were given a night without its count, by hand, when they were made: in the game it has one always)
  for (const x of storiesOf(s)) if (x.id !== 'zz_bloodnight' || s.vars.night.total != null) say(JSON.stringify(x), `the story ${x.id}`);
  for (const x of ANNALS) if (x.got(s)) for (const t of [x.title, x.text]) say(typeof t === 'function' ? t(s) : t, `annals ${x.id}`);
  for (const id of Object.keys(NODES)) say(descOf(s, id), `the place ${id}`);
  for (const x of E.ambientLines(s, s.world.region || s.player.loc)) say(Array.isArray(x) ? x[0] : x, 'ambient');
  for (const r of s.rumors.slice(0, 12)) say(r.text, 'rumour');
  say(JSON.stringify(daoPage(s) || ''), 'the way');
  checkFeats(s);
}

/** from: an old save to take up (tests/fixtures), instead of a life of our own. */
function play(seed, finger, page, from = null) {
  const R = {
    rnd: dice(seed), seen: new Set(), goals: new Set(), wrong: new Set(), looks: { got: [], not: [] }, grounds: [], size: 0, sched: 0,
    tally: { casts: 0, fights: 0, travels: 0, saves: 0, crossings: 0, sits: 0, stays: 0, shops: 0, deaths: 0, steps: 0 },
  };
  let s = from ? parseSave(readFileSync(new URL(`./fixtures/${from}`, import.meta.url), 'utf8')) : life(seed, finger, page);
  useMap(s.world.map);
  E.ensureWorld(s);
  const first = s.day;
  let what = '';
  let read = 0;
  try {
    while (s.day < UNTIL) {
      assert.ok(++R.tally.steps < 6000, 'three hundred years take for ever');
      if (s.pending || s.rtFight || s.dead) through(s, R);
      // (what comes once in sixty years, or in a hundred, or once: mostly gone to see)
      const rare = /^(jiazi|fox|copy|dayan|life|left)/.test(nextGoal(s)?.key || '') && R.rnd() < 0.7;
      const roll = rare ? 0.5 : R.rnd();
      if (yearNow(s) >= read) {
        what = 'reading';
        reading(s, R);
        read = yearNow(s) + 12;
      }
      if (roll < 0.42) {
        what = 'a long seclusion';
        const days = A.SECLUSION_OPTIONS[1 + Math.floor(R.rnd() * 4)].days;
        if (A.seclusionBlocker(s)) {
          E.ensureWorld(s);
          s.world.swim = null;
          travel(s, R, 'qingshi_town');
          continue;
        }
        A.startSeclusion(s, days, 0);
        A.tickSeclusion(s, 1e13);
        R.tally.sits += 1;
      } else if (roll < 0.8) {
        what = `the goal ${nextGoal(s)?.key}`;
        follow(s, R);
      } else if (roll < 0.84) {
        what = 'behind a counter';
        stayOn(s, R);
      } else if (roll < 0.88) {
        what = 'saving and loading';
        R.size = Math.max(R.size, serialize(s).length);
        R.sched = Math.max(R.sched, s.sched.length);
        s = reload(s);
        R.tally.saves += 1;
      } else if (roll < 0.9) {
        what = 'the shops';
        shopping(s, R);
      } else {
        what = `about ${s.world.map}`;
        anything(s, R.rnd, R.tally);
      }
      what += `; then ${s.pending?.id || 'nothing'}`;
      through(s, R);
      // (the 劫 come down, by your leave or without it)
      if (jieFalls(s)) under(s, R);
    }
  } catch (e) {
    return { ...R, s, first, error: `seed ${seed} (${finger}, ${page}), ${yearNow(s)}, step ${R.tally.steps} (${what}): ${e.stack}` };
  }
  return { ...R, s, first, error: null };
}

test('長玩・重抄 3.1：3050 年活到 3330 年，跨過 3112、3212、3312 年。手指五種下場、命簿五種了結，舊存檔也接著活下去。照著目標走、久坐、過江過海、當凡人、再看一次、存讀檔：不出任何例外，走了的人不再開口，該來的都來過', () => {
  const lives = [];
  let seed = 3100;
  for (const [i, f] of FINGERS.entries()) for (const [j, p] of PAGES.entries()) { seed += 1; if (process.env.SOAK_ALL || i === j) lives.push([seed, f, p]); }
  for (const v of ['3.0-hs', '3.0-tq', ...(process.env.SOAK_ALL ? ['3.1-gate', '3.1-hs', '3.1-jie', '1.3', '2.0', '2.1-sea', '2.1', '2.2-guixu', '2.2', '2.3.1', '2.3.1-by'] : [])]) lives.push([seed += 1, null, v, `save-${v}.json`]);
  const [part, of] = (process.env.SOAK_PART || '0/1').split('/').map(Number);
  const sum = {};
  const goals = new Set();
  const done = { play: 0, thunder: 0, river: 0, looks: 0, shops: new Set() };
  try {
    for (const [n, [k, finger, page, from]] of lives.entries()) {
      if (n % of !== part) continue;
      const t0 = performance.now();
      const run = play(k, finger, page, from);
      const { s } = run;
      if (process.env.SOAK_LOG) console.log('CENTURIES', k, finger, page, 'thunder', run.grounds.join(), `${Math.round(performance.now() - t0)} ms`, yearNow(s), JSON.stringify(run.tally), 'save', run.size, 'sched', run.sched, 'goals', [...run.goals].join(' '), 'events', process.env.SOAK_LOG > 1 ? [...run.seen].sort().join(' ') : run.seen.size, JSON.stringify({ copy: s.vars.copy?.plays, dayan: s.vars.dayan, hu: s.vars.hujie, jiazi: s.vars.jiazi, dao: s.vars.dao?.way, wu: s.vars.dao?.wu?.length, fan: s.vars.fan?.sum }), 'looks', JSON.stringify(run.looks));
      const who = `${from || `${finger}, ${page}`} (seed ${k})`;
      assert.equal(run.error, null, run.error || '');
      assert.deepEqual([...run.wrong], [], who);
      assert.ok(run.size < 400000, `${who}: a save of ${run.size}`);
      assert.ok(run.sched < 80, `${who}: ${run.sched} things waiting to come`);
      // everyone of 換代 has gone, and somebody is there after them
      for (const id of ALL) {
        assert.ok(!s.npcs[id]?.alive, `${who}: ${id} has gone`);
        if (heirOf(s, id)) assert.ok(whoNow(s, id)?.alive, `${who}: somebody after ${id}`);
      }
      // the three plays at the gates, each time; the palace; her thunder; the nights of the river
      for (const n2 of [1, 2, 3]) {
        if (breakupDays(n2)[1] < run.first) continue;
        const P = s.vars.copy?.plays?.[n2];
        assert.ok(P?.way && P.pact, `${who}: the ${n2 + 1}th time (${JSON.stringify(P)})`);
        if (!from) assert.equal(P.way, wayOf(s), who);
      }
      // (the finger over its pool still: in the palace nothing has changed)
      if (dayanDay(s) != null) assert.equal(s.vars.dayan?.how, dayanHow(s), who);
      assert.ok(s.vars.hujie?.end, `${who}: 九月初九`);
      for (const [key, v] of Object.entries(run.tally)) sum[key] = (sum[key] || 0) + v;
      for (const g of run.goals) goals.add(g);
      done.play += Object.values(s.vars.copy.plays).filter((P) => P.seen).length;
      if (!['away', 'unmet', 'torn'].includes(s.vars.hujie.how)) done.thunder += 1;
      done.river += Object.keys(s.vars.jiazi?.later || {}).length;
      done.looks += run.looks.got.length;
      for (const shop of Object.keys(s.vars.fan?.sum || {})) done.shops.add(shop);
    }
    if (of > 1) return;
    for (const key of ['crossings', 'sits', 'saves', 'stays', 'shops', 'fights']) assert.ok(sum[key] > 0, `${key}: ${JSON.stringify(sum)}`);
    for (const g of ['life', 'left', 'copy', 'jiazi', 'fox', 'dao']) assert.ok(goals.has(g), `the line at the top said ${g} at some time (${[...goals].join(' ')})`);
    // (and somebody was there: at the gate, in the thunder, at the river, before the old things, behind more than one counter)
    assert.ok(done.play >= 2 && done.thunder >= 1 && done.river >= 3 && done.looks >= 3 && done.shops.size >= 3, JSON.stringify({ ...done, shops: [...done.shops] }));
  } finally {
    useMap('donghuang');
  }
});
