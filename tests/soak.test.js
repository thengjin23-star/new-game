// 長玩 (0.18): random play over a few lives — walking every way, travelling to
// places you know, poking at whatever is near, seclusion, practice fights with
// casts, dashes and blows thrown about, the 推演, the 技能 page (0.19: moves put
// in places and taken out, sets chosen, 心法 held and put down), and saving
// and loading again — and not one exception, whatever comes up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import * as SV from '../src/core/save.js';
import * as A from '../src/core/actions.js';
import * as SK from '../src/world/skills.js';
import { NODES, mapOf } from '../src/world/map.js';
import { fresh, resolvePending, waitUntil, goToPoi, pickText } from './helpers.js';
import { BLOOD_DAY, nightDone, nightOf } from '../src/world/night.js';
import { setPlan } from '../src/world/roster.js';
import { isSea } from '../src/world/terrain.js';
import { useMap, CROSSINGS, wayFrom } from '../src/world/atlas.js';
import { firstStrokeDay, openPage, writeLine } from '../src/world/page.js';
import * as AR from '../src/world/arts.js';

const ORIGINS = ['farmer', 'hunter', 'scholar', 'apprentice', 'orphan'];

function soak(seed, steps, cultivated, away = null) {
  let r = seed * 7919;
  const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  let s = fresh(seed, ORIGINS[seed % ORIGINS.length]);
  if (away === 'nanling') {
    // (0.21) over the pass: the whole of it played on 南嶺
    Object.assign(s.player, { realm: 1, stage: 6 });
    goToPoi(s, 'south_pass_gate', -40);
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: 'south_pass_gate' });
    pickText(s, '翻過去');
    resolvePending(s);
    E.step(s, 0.05, null);
    resolvePending(s);
    assert.equal(s.world.map, 'nanling');
  }
  if (away === 'ximo') {
    // (0.22) out through 西風口, under the desert's own sky (its noon sun, its sandstorms)
    Object.assign(s.player, { realm: 2, stage: 0 });
    goToPoi(s, 'west_pass_gate', 0);
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: 'west_pass_gate' });
    pickText(s, '出關');
    resolvePending(s);
    E.step(s, 0.05, null);
    resolvePending(s);
    assert.equal(s.world.map, 'ximo');
    delete s.vars.sky;
  }
  if (away === 'beiyuan') {
    // (0.23) over 雁回嶺, into the north's own cold (its blizzards, its thin ice, its snow off the slopes)
    Object.assign(s.player, { realm: 2, stage: 2 });
    goToPoi(s, 'yanhui_gate', 0);
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: 'yanhui_gate' });
    pickText(s, '翻過去');
    resolvePending(s);
    E.step(s, 0.05, null);
    resolvePending(s);
    assert.equal(s.world.map, 'beiyuan');
    delete s.vars.sky;
  }
  if (away === 'zhongzhou_late') {
    // (1.1) the years gone by to the summer of the 生死約戰, a 金丹 over the river: 林塵 at 上官家, the duel's day near
    s.flags.opening_done = true;
    waitUntil(s, 8 * 360 + 8 * 30);
    Object.assign(s.player, { realm: 3, stage: 0, hp: 99999 });
    Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true });
    s.world.cross = 'crane_ferry';
    E.step(s, 0.05, null);
    resolvePending(s);
    assert.equal(s.world.map, 'zhongzhou');
    delete s.vars.sky;
  }
  if (away === 'zhongzhou') {
    // (1.0) over the great river at 白鶴渡: the chapter's ending, then the boat puts in at 鶴歸渡
    Object.assign(s.player, { realm: 2, stage: 1 });
    s.flags.opening_done = true;
    goToPoi(s, 'ferry_pier');
    resolvePending(s);
    for (let k = 0; k < 4 && s.pending?.id !== 'ferry_cross'; k++) {
      resolvePending(s);
      E.interact(s, { kind: 'poi', id: 'ferry_pier' });
    }
    pickText(s, '踏上中州');
    resolvePending(s);
    delete s.flags.chapter1_ending;
    E.step(s, 0.05, null);
    resolvePending(s);
    assert.equal(s.world.map, 'zhongzhou');
    delete s.vars.sky;
  }
  if (away === 'tianyan') {
    // (1.2) over the river and three days east to the capital: a 金丹 in 天衍城 in 3021, the peak sealed
    s.flags.opening_done = true;
    waitUntil(s, 9 * 360 + 60);
    Object.assign(s.player, { realm: 3, stage: 0, hp: 99999 });
    Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true, ty_roster: true });
    s.world.cross = 'crane_ferry';
    E.step(s, 0.05, null);
    resolvePending(s);
    s.world.cross = 'guandao_guan';
    E.step(s, 0.05, null);
    resolvePending(s);
    assert.equal(s.world.map, 'tianyan');
    delete s.vars.sky;
  }
  if (away === 'bloodnight') {
    // (1.3) the night of the blood moon in 青石鎮: a 金丹, the 名冊 written (the boat, the fox's hill, a charm), those who
    // said yes at your side, the old one under the river awake; dusk an hour off
    s.flags.opening_done = true;
    waitUntil(s, BLOOD_DAY - 5);
    resolvePending(s);
    Object.assign(s.player, { realm: 3, stage: 1, hp: 99999 });
    Object.assign(s.flags, { ty_roster: true, roster_boat: true, roster_lin: true, roster_tj: true, roster_xiao: true, roster_fox: true, isle_fisher_met: true });
    s.player.items.hushen_fu = 2;
    setPlan(s, 'shen_qingge', 'evacuate');
    setPlan(s, 'wang_er', 'fox');
    setPlan(s, 'qian_banxian', 'charm');
    waitUntil(s, BLOOD_DAY);
    resolvePending(s);
    E.placeAt(s, ...NODES.qingshi_town.at);
    resolvePending(s);
    s.tod = 18.5;
    delete s.vars.sky;
  }
  if (away === 'bloodpeak') {
    // (1.3) the night of the blood moon in 天衍城: up 玉指峰 (or not), and the top of it after
    s.flags.opening_done = true;
    waitUntil(s, BLOOD_DAY - 8);
    resolvePending(s);
    Object.assign(s.player, { realm: 3, stage: 2, hp: 99999 });
    Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true, ty_roster: true, su_archive: true, night_warned: true });
    s.world.cross = 'crane_ferry';
    E.step(s, 0.05, null);
    resolvePending(s);
    s.world.cross = 'guandao_guan';
    E.step(s, 0.05, null);
    resolvePending(s);
    assert.equal(s.world.map, 'tianyan');
    waitUntil(s, BLOOD_DAY);
    resolvePending(s);
    E.placeAt(s, 2700, 3240);
    resolvePending(s);
    s.tod = 18.5;
    delete s.vars.sky;
  }
  if (away === 'wuhai') {
    // (2.0) the night over, a 金丹 down the river to the sea with the old ferryman: 望潮城, the flats and the tide, the
    // gales, the open water (into it when the 靈力 gives out; swum out of, or brought in by a boat), the sea's beasts, the
    // first stroke on your page half a year after the night
    s.flags.opening_done = true;
    waitUntil(s, 130);
    resolvePending(s);
    Object.assign(s.player, { realm: 3, stage: 1, hp: 99999 });
    Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true, blood_night_done: true, finger_done: true });
    // (the night four months back: the stroke on your page is due two months in)
    s.vars.bloodNight = s.day - 120;
    s.vars.night = { done: true, day: s.day - 120, fates: {} };
    s.world.cross = 'crane_sea';
    E.step(s, 0.05, null);
    resolvePending(s);
    assert.equal(s.world.map, 'wuhai');
    delete s.vars.sky;
  }
  const page21 = away === 'page21' || away === 'page21ying' || away === 'page21land';
  if (page21) {
    // (2.1) the hand writing your page a line at a time — for an 元嬰 (神通, 踏浪 from 阿漣) or a 金丹 at the gate of
    // 元嬰 (the line about it written for when you come to it), going between the land and the sea: each line's day
    // (gone along with, turned down, passed by at sea, sat through), the old voice, the rival, 夔 in a gale
    s.flags.opening_done = true;
    waitUntil(s, 130);
    resolvePending(s);
    Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true, blood_night_done: true, finger_done: true, page_first: true });
    if (away !== 'page21ying') s.flags.talang_learned = true;
    s.vars.bloodNight = s.day - 400;
    s.vars.night = { done: true, day: s.day - 400, fates: {} };
    // (the first line's day three weeks on; the hand writes the next a month or two after it is settled)
    openPage(s);
    s.sched = s.sched.filter((x) => x.ev !== 'pg_write');
    writeLine(s, 'manual', away === 'page21land' ? 40 : 20);
    // (one of them begins ashore in 東荒, the others out on the sea)
    if (away !== 'page21land') {
      s.world.cross = 'crane_sea';
      E.step(s, 0.05, null);
      resolvePending(s);
      assert.equal(s.world.map, 'wuhai');
    }
    delete s.vars.sky;
  }
  // (1.3: the night is what is being played — no sitting through it)
  const nightly = away === 'bloodnight' || away === 'bloodpeak';
  if (cultivated) {
    // a 築基 cultivator with a sword, a few arts and things to burn: every kind of move gets thrown
    const core = away === 'zhongzhou_late' || away === 'tianyan' || away === 'wuhai' || nightly || page21;
    Object.assign(s.player, { realm: away === 'page21' || away === 'page21land' ? 4 : core ? 3 : 2, stage: away === 'beiyuan' ? 2 : away === 'page21ying' ? 3 : core ? 0 : 1, weapon: 'qinggang_sword' });
    s.player.items.qinggang_sword = 1;
    s.player.items.fire_talisman = 5;
    s.player.items.heal_pill = 3;
    s.player.techs = ['qingmu', 'xuanshui', 'fox_fire', 'jianzhen'];
    s.player.arts = [...new Set([...(s.player.arts || []), 'jianzhen'])];
  }
  const tally = { casts: 0, fights: 0, saves: 0, travels: 0, skills: 0, swims: 0, crossings: 0, shen: 0, waves: 0, kui: 0 };
  let what = '';
  let k = 0;
  try {
    for (k = 0; k < steps && !s.dead; k++) {
      if (s.pending || s.rtFight) {
        what = `the event ${s.pending?.id || 'fight'}`;
        // (1.3: on the night, mostly standing to it — the first choice: 守住, 接著守, up the peak)
        const stand = nightly && /^(night_|fz_)/.test(s.pending?.id || '');
        resolvePending(s, (opts) => (stand && rnd() < 0.85 ? opts[0] : opts[Math.floor(rnd() * opts.length)]), rnd() < 0.8 ? 'won' : 'lost');
        continue;
      }
      // (1.3) the night under way: mostly fought (a watch is a minute and a half), now and then saved and loaded (which
      // begins the watch again)
      if (nightly && nightOf(s) && !nightDone(s)) {
        if (rnd() < 0.88) {
          what = `the night (watch ${nightOf(s).phase})`;
          for (let f = 0; f < 600 && !s.pending && !s.dead; f++) {
            if (CB.inCombat(s) && rnd() < 0.3) CB.attackCmd(s);
            E.step(s, 1 / 30, rnd() < 0.25 ? { x: rnd() - 0.5, y: rnd() - 0.5 } : null);
          }
        } else {
          what = 'saving and loading in the night';
          s = SV.migrate(SV.parseSave(SV.serialize(s)));
          E.ensureWorld(s);
          tally.saves++;
        }
        continue;
      }
      // (2.0) the page's day come while out on the sea, back up the river (the stroke waits till you are ashore); and,
      // the stroke written, down to the sea again (the first night out on it after)
      if (away === 'wuhai' && !s.flags.sea_sleep && rnd() < 0.4) {
        const atSea = s.world.map === 'wuhai';
        const due = !s.flags.page_first && s.day >= firstStrokeDay(s);
        const way = atSea && due ? Object.keys(CROSSINGS).find((id) => mapOf(wayFrom(id)) === 'wuhai' && CROSSINGS[id].to !== 'wuhai')
          : !atSea && s.flags.page_first ? Object.keys(CROSSINGS).find((id) => CROSSINGS[id].to === 'wuhai' && mapOf(wayFrom(id)) === s.world.map)
          : null;
        if (way) {
          what = `over by ${way}`;
          if (E.crossTo(s, way)) tally.crossings++;
          continue;
        }
      }
      // (2.1) between the land and the sea as you please (a line's day may find you on either); 瞬移 out in the world;
      // 踏浪 out from the harbour beach till the 靈力 gives out; in a gale, out onto 龍王廟's cape to meet 夔
      if (page21) {
        const q = rnd();
        const atSea = s.world.map === 'wuhai';
        if (q < 0.1) {
          const ways = Object.keys(CROSSINGS).filter((id) => mapOf(wayFrom(id)) === s.world.map && (atSea ? CROSSINGS[id].to !== 'wuhai' : CROSSINGS[id].to === 'wuhai'));
          if (ways.length) {
            const way = ways[Math.floor(rnd() * ways.length)];
            what = `over by ${way}`;
            if (E.crossTo(s, way)) tally.crossings++;
            continue;
          }
        } else if (q < 0.15 && s.player.realm >= 4) {
          what = '瞬移 out in the world';
          if (AR.castArt(s, 'shunyi')) tally.shen++;
          for (let f = 0; f < 10 && !s.pending && !s.dead; f++) E.step(s, 1 / 30, null);
          continue;
        } else if (q < 0.2 && atSea && s.flags.talang_learned) {
          what = '踏浪';
          // (not in the middle of a fight — a practice phantom still after you, say: see it off first)
          for (let f = 0; f < 900 && CB.inCombat(s) && !s.pending && !s.dead; f++) {
            if (f % 6 === 0) CB.attackCmd(s);
            E.step(s, 1 / 30, null);
          }
          resolvePending(s, (opts) => opts[Math.floor(rnd() * opts.length)], rnd() < 0.8 ? 'won' : 'lost');
          E.placeAt(s, 2420, 2470);
          resolvePending(s, (opts) => opts[Math.floor(rnd() * opts.length)], rnd() < 0.8 ? 'won' : 'lost');
          s.player.mp = Math.max(s.player.mp || 0, 60);
          if (AR.castArt(s, 'talang')) tally.waves++;
          const a = Math.PI / 2 + (rnd() - 0.5) * 1.2;
          for (let f = 0; f < 900 && !s.pending && !s.dead && s.world.fly; f++) E.step(s, 1 / 30, { x: Math.cos(a), y: Math.sin(a) });
          if (E.swimming(s)) tally.swims++;
          for (let f = 0; f < 1500 && !s.pending && !s.dead && E.swimming(s); f++) E.step(s, 0.1, { x: -Math.cos(a), y: -Math.sin(a) });
          continue;
        } else if (q < 0.24 && atSea) {
          what = 'out onto the cape in a gale';
          s.vars.sky = 'gale';
          E.placeAt(s, 3440, 2330);
          resolvePending(s, (opts) => opts[Math.floor(rnd() * opts.length)], rnd() < 0.8 ? 'won' : 'lost');
          E.placeAt(s, 3495, 2505);
          for (let f = 0; f < 5 && !s.pending; f++) E.step(s, 1 / 30, null);
          if (s.pending?.id === 'lw_kui') tally.kui++;
          resolvePending(s, (opts) => opts[Math.floor(rnd() * opts.length)], rnd() < 0.6 ? 'won' : 'lost');
          delete s.vars.sky;
          continue;
        }
      }
      const roll = rnd();
      if (s.world.map === 'wuhai' && roll < 0.08) {
        // (2.0) out over the water on the sword, and down into it when the 靈力 gives out; then swim for it (or not)
        what = 'out over the sea';
        s.player.mp = Math.max(s.player.mp, 120);
        if (!E.takeOff(s)) continue;
        const [sx, sy] = NODES.wh_sea.at;
        const a = Math.atan2(sy + 1600 * rnd() - s.world.y, sx + 1200 * (rnd() - 0.5) - s.world.x);
        // (on until well out over the water: past where one could glide in to the shore)
        let out = 0;
        for (let f = 0; f < 600 && !s.pending && !s.dead && s.world.fly && out < 45; f++) {
          E.step(s, 1 / 30, { x: Math.cos(a), y: Math.sin(a) });
          if (isSea(s.world.x, s.world.y)) out++;
        }
        s.player.mp = 0;
        for (let f = 0; f < 120 && !s.pending && !s.dead && s.world.fly; f++) E.step(s, 1 / 30, null);
        if (E.swimming(s)) tally.swims++;
        const home = rnd() < 0.6;
        for (let f = 0; f < 1500 && !s.pending && !s.dead && E.swimming(s); f++) E.step(s, 0.1, home ? { x: -Math.cos(a), y: -Math.sin(a) } : null);
      } else if (roll < 0.4) {
        what = 'walking';
        const a = rnd() * Math.PI * 2;
        for (let f = 0; f < 45 && !s.pending && !s.dead; f++) E.step(s, 1 / 30, { x: Math.cos(a), y: Math.sin(a) });
      } else if (roll < 0.52) {
        what = 'travelling';
        const known = Object.keys(NODES).filter((id) => s.nodes[id]?.known && NODES[id].at && mapOf(id) === s.world.map);
        E.walkTo(s, ...NODES[known[Math.floor(rnd() * known.length)]].at);
        for (let f = 0; f < 300 && !s.pending && !s.dead; f++) E.step(s, 1 / 30, null);
        tally.travels++;
      } else if (roll < 0.64) {
        what = 'looking at what is near';
        const t = E.nearestTarget(s);
        if (t) E.interact(s, t);
        for (let f = 0; f < 5 && !s.pending; f++) E.step(s, 1 / 30, null);
      } else if (roll < 0.72) {
        // (1.3: before dusk on the night's day, no sitting through it)
        if (nightly && !nightDone(s)) continue;
        what = 'seclusion';
        if (page21) {
          // (2.1) sat down for real: the system wakes you three days before a line's day (world/page.js pageWake) —
          // then, mostly, wait those days out and meet it; now and then sit down again and through it
          const days = 5 + Math.floor(rnd() * 90);
          if (A.seclusionBlocker(s)) continue;
          A.startSeclusion(s, days, 0);
          A.tickSeclusion(s, 1e12);
          resolvePending(s, (opts) => opts[Math.floor(rnd() * opts.length)], rnd() < 0.8 ? 'won' : 'lost');
          const L = (s.vars.page?.lines || []).find((l) => l.woke && !l.how && l.due >= s.day);
          if (L && rnd() < 0.75) {
            what = `waiting for the line ${L.id}`;
            waitUntil(s, L.due);
            for (let f = 0; f < 30 && !s.pending && !s.dead; f++) E.step(s, 1 / 30, null);
          }
        } else waitUntil(s, s.day + 5 + Math.floor(rnd() * 90));
      } else if (roll < 0.88) {
        what = 'a practice fight';
        if (!CB.startTrial(s)) continue;
        tally.fights++;
        // (the phantom comes at you first: the fight is on a moment after it is called up)
        for (let f = 0; f < 300 && (CB.combatOf(s).trial || CB.inCombat(s)) && !s.dead && !s.pending; f++) {
          const q = rnd();
          const kit = CB.kitOf(s).filter((m) => !m.locked);
          if (q < 0.05 && kit.length) {
            if (CB.castCmd(s, kit[Math.floor(rnd() * kit.length)].id)) tally.casts++;
          } else if (q < 0.07) CB.dashCmd(s, [rnd() - 0.5, rnd() - 0.5]);
          else if (q < 0.09) CB.strikeAt(s, null);
          else if (q < 0.095) CB.talismanCmd(s);
          else if (q < 0.1) CB.pillCmd(s);
          else if (q < 0.105) CB.useSetCmd(s);
          // (2.1) the 神通 in its 格: 瞬移 or 法相
          else if (q < 0.11 && page21) {
            if (CB.shenCmd(s, [rnd() - 0.5, rnd() - 0.5])) tally.shen++;
          }
          E.step(s, 1 / 30, rnd() < 0.3 ? { x: rnd() - 0.5, y: rnd() - 0.5 } : null);
        }
      } else if (roll < 0.91) {
        what = 'the 技能 page';
        const lib = SK.libraryOf(s);
        const sets = SK.setsOpen(s);
        const q = rnd();
        if (q < 0.45) SK.assignSlot(s, Math.floor(rnd() * sets), Math.floor(rnd() * SK.SLOTS), rnd() < 0.2 ? null : lib.moves[Math.floor(rnd() * lib.moves.length)].id);
        else if (q < 0.6) SK.autoSet(s, Math.floor(rnd() * sets));
        else if (q < 0.8) SK.useSet(s, Math.floor(rnd() * sets));
        else SK.holdPassive(s, lib.passives[Math.floor(rnd() * lib.passives.length)].id, rnd() < 0.7);
        tally.skills++;
      } else if (roll < 0.94) {
        what = 'the 推演';
        if (A.deduceReady(s)) A.deduce(s);
      } else {
        what = 'saving and loading';
        s = SV.migrate(SV.parseSave(SV.serialize(s)));
        E.ensureWorld(s);
        tally.saves++;
      }
    }
  } catch (e) {
    return { error: `seed ${seed}, step ${k} (${what}), day ${s.day}: ${e.stack}`, tally };
  }
  return { error: null, tally, s };
}

test('長玩：隨機走動、趕路、互動、閉關、戰鬥、推演與存讀檔，不出任何例外', () => {
  let casts = 0;
  for (const [seed, cultivated] of [[21, false], [22, true], [23, true]]) {
    const run = soak(seed, 110, cultivated);
    assert.equal(run.error, null, run.error || '');
    casts += run.tally.casts;
  }
  assert.ok(casts > 0, 'the cultivated ones did cast');
});

test('長玩・南嶺：翻過山隘之後的隨機遊玩（瘴氣、毒蛛、蠱蟲、存讀檔），不出任何例外', () => {
  for (const seed of [24, 25]) {
    const run = soak(seed, 110, true, 'nanling');
    assert.equal(run.error, null, run.error || '');
    assert.equal(mapOf(run.s.player.loc), run.s.world.map, 'where you are is on the map you are on');
  }
});

test('長玩・西漠：出了西風口之後的隨機遊玩（烈日、沙暴、流沙、沙蠍、乾屍、存讀檔），不出任何例外', () => {
  for (const seed of [26, 27]) {
    const run = soak(seed, 110, true, 'ximo');
    assert.equal(run.error, null, run.error || '');
    assert.equal(mapOf(run.s.player.loc), run.s.world.map, 'where you are is on the map you are on');
  }
});

test('長玩・中州：渡江之後的隨機遊玩（臨江城、鬼市、擂台、青蟒、木精、劫修、存讀檔），不出任何例外', () => {
  for (const seed of [30, 31]) {
    const run = soak(seed, 110, true, 'zhongzhou');
    assert.equal(run.error, null, run.error || '');
    assert.equal(mapOf(run.s.player.loc), run.s.world.map, 'where you are is on the map you are on');
  }
});

test('長玩・中州 1.1：生死約戰那年的金丹在中州隨機遊玩（林塵、龍脊嶺、天劍宗、百草谷、本命、存讀檔），不出任何例外', () => {
  for (const seed of [32, 33]) {
    const run = soak(seed, 110, true, 'zhongzhou_late');
    assert.equal(run.error, null, run.error || '');
    assert.equal(mapOf(run.s.player.loc), run.s.world.map, 'where you are is on the map you are on');
  }
});

test('長玩・天衍城 1.2：金丹在京城隨機遊玩（外城、御階與禁軍、欽天監、皇陵的石俑、禁苑、名冊、存讀檔），不出任何例外', () => {
  for (const seed of [34, 35]) {
    const run = soak(seed, 110, true, 'tianyan');
    assert.equal(run.error, null, run.error || '');
    assert.equal(mapOf(run.s.player.loc), run.s.world.map, 'where you are is on the map you are on');
  }
});

test('長玩・血月 1.3：那一夜在青石鎮（名冊、隊友、紅了眼的獸、朱筆、朱墨傀、中途存讀檔），到天亮以後，不出任何例外', () => {
  // (played at random, a watch is held to its end in about every other life)
  let held = 0;
  for (const seed of [41, 42, 43]) {
    const run = soak(seed, 200, true, 'bloodnight');
    assert.equal(run.error, null, run.error || '');
    const n = nightOf(run.s);
    assert.ok(n?.done, 'the night came, and dawn after it');
    held += Object.keys(n.held).length;
  }
  assert.ok(held >= 1, 'a watch was fought to its end');
});

test('長玩・血月 1.3：那一夜在天衍城（闖玉指峰、或看著天），到天亮以後，不出任何例外', () => {
  for (const seed of [43, 44]) {
    const run = soak(seed, 160, true, 'bloodpeak');
    assert.equal(run.error, null, run.error || '');
    const n = nightOf(run.s);
    assert.ok(n?.done, 'the night came, and dawn after it');
    assert.equal(n.place, 'peak');
    assert.equal(mapOf(run.s.player.loc), run.s.world.map, 'where you are is on the map you are on');
  }
});

test('長玩・北原：翻過雁回嶺之後的隨機遊玩（嚴寒、暴風雪、薄冰、雪崩、冰原狼、雪猿、存讀檔），不出任何例外', () => {
  for (const seed of [28, 29]) {
    const run = soak(seed, 110, true, 'beiyuan');
    assert.equal(run.error, null, run.error || '');
    assert.equal(mapOf(run.s.player.loc), run.s.world.map, 'where you are is on the map you are on');
  }
});

test('長玩・無盡海 2.0：那一夜之後，金丹順江出海隨機遊玩（望潮城、礁灘與潮水、颶風、落水與漁船、海上的妖獸、命簿上的第一筆、存讀檔），不出任何例外', () => {
  let swims = 0;
  let pages = 0;
  try {
    for (const seed of [45, 46]) {
      const run = soak(seed, 130, true, 'wuhai');
      assert.equal(run.error, null, run.error || '');
      assert.equal(mapOf(run.s.player.loc), run.s.world.map, 'where you are is on the map you are on');
      swims += run.tally.swims;
      if (run.s.flags.page_first) pages++;
    }
    assert.ok(swims > 0, 'into the sea now and then');
    assert.ok(pages > 0, 'the first stroke on your page came, half a year on, once ashore');
  } finally {
    useMap('donghuang');
  }
});

test('長玩・命中注定 2.1：命簿一行一行地寫你，元嬰（或結嬰前的金丹）在陸上與海上來回（每一行的日子、閉關叫醒、蒼老的聲音、宿敵、神通與踏浪、颶風天岬頭上的夔、存讀檔），不出任何例外', () => {
  const sum = { settled: 0, met: 0, shen: 0, waves: 0, kui: 0, crossings: 0 };
  // (to be there on the day is a matter of luck, one life in four or so: others are lived until one is)
  const more = Array.from({ length: 12 }, (_, k) => [50 + k, 'page21land']);
  try {
    for (const [seed, mode] of [[47, 'page21'], [48, 'page21ying'], [49, 'page21land'], ...more]) {
      if (seed > 49 && sum.met) break;
      const run = soak(seed, 220, true, mode);
      if (process.env.SOAK_LOG) console.log('RUN', mode, run.s?.day, JSON.stringify(run.tally), JSON.stringify(run.s?.vars.page?.lines), JSON.stringify(run.s?.vars.voice), JSON.stringify(run.s?.vars.rival));
      assert.equal(run.error, null, run.error || '');
      assert.equal(mapOf(run.s.player.loc), run.s.world.map, 'where you are is on the map you are on');
      sum.settled += (run.s.vars.page?.lines || []).filter((l) => l.how).length;
      sum.met += (run.s.vars.page?.lines || []).filter((l) => l.how === 'follow' || l.how === 'refuse').length;
      for (const k of ['shen', 'waves', 'kui', 'crossings']) sum[k] += run.tally[k];
    }
    assert.ok(sum.settled > 0, `a line came and was settled, one way or another (${JSON.stringify(sum)})`);
    assert.ok(sum.met > 0, `woken for a line, and met it ashore (${JSON.stringify(sum)})`);
    assert.ok(sum.shen > 0 && sum.waves > 0 && sum.crossings > 0, JSON.stringify(sum));
  } finally {
    useMap('donghuang');
  }
});
