// 元嬰之一 (2.1「命中注定」, docs/2.1命中注定做法.md 四、五): 結嬰丹 at the gate of 元嬰 (燈叟's 丹方); a guardian
// keeping watch (a great gate a little easier, no beast breaking in on a seclusion); a pill of the kind that builds you
// up doing less when taken again within thirty days (清心丹, 培嬰丹); 龍涎 at the 龍王廟, a 靈根 a grade purer (twice in
// a life); the system's 七級 (3200 見聞) and its 殘卷推演 — 玄水真經 worked out whole.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as A from '../src/core/actions.js';
import { EVENTS } from '../src/content/index.js';
import { RECIPES } from '../src/content/crafts.js';
import { REALMS, breakthroughInfo, stageReq, ROOTS } from '../src/core/cultivation.js';
import { canGuard, guardsFor, guardOf, setGuard, GUARD_EDGE } from '../src/world/guard.js';
import { levelFor, sysGain, SYS_LEVELS, SYS_FEATURES } from '../src/world/system.js';
import { startEvent } from '../src/core/events.js';
import { useMap } from '../src/world/atlas.js';
import { fresh, resolvePending, finish, pickText, goToPoi, waitUntil } from './helpers.js';

/** At the gate of a realm, its 修為 full. */
function atGate(s, realm) {
  const last = REALMS[realm].stages.length - 1;
  Object.assign(s.player, { realm, stage: last, xw: REALMS[realm].req[last], injury: 0 });
  return s;
}

test('結嬰丹: at the gate of 元嬰, a little each (two at most), swallowed when you go for it; 燈叟\'s 丹方 for it — 海芙蓉, a 鮫人\'s tear, the 夔\'s horn', () => {
  const s = atGate(fresh(3501), 3);
  s.player.items.jieying_pill = 3;
  const none = breakthroughInfo(s);
  const two = breakthroughInfo(s, { pills: 3 });
  assert.ok(two.parts.some(([k, v]) => k === '結嬰丹 ×2' && Math.abs(v - 0.24) < 1e-9), 'two at most');
  assert.ok(Math.abs(two.chance - Math.min(0.95, none.chance + 0.24)) < 1e-9);
  A.attemptBreakthrough(s, 2);
  finish(s);
  assert.equal(s.player.items.jieying_pill, 1, 'two swallowed');
  const R = RECIPES.jieying_pill;
  assert.deepEqual(Object.keys(R.in).sort(), ['haifurong', 'jiaozhu', 'kui_horn']);
  assert.equal(R.known, 'recipe_jieying');
  // 燈叟 gives it to one at 金丹 who asks
  const t = fresh(3502);
  Object.assign(t.player, { realm: 3, stage: 0 });
  Object.assign(t.flags, { dengsou_met: true });
  startEvent(t, 'dengsou_talk');
  pickText(t, '結嬰的時候');
  assert.match(t.pending.result.text, /夔的角/);
  finish(t);
  assert.ok(t.flags.recipe_jieying);
});

test('a guardian: one who thinks well enough of you keeps watch — a great gate a little easier; a seclusion no beast breaks in on; the 心魔劫 still yours alone', () => {
  const s = atGate(fresh(3503), 3);
  const D = s.npcs.deng_sou;
  Object.assign(D, { met: false, favor: 30 });
  assert.ok(!canGuard(s, 'deng_sou'), 'not one you have not met');
  D.met = true;
  assert.ok(canGuard(s, 'deng_sou'));
  Object.assign(s.npcs.ye_guhan, { met: true, favor: 10, alive: true });
  assert.ok(!guardsFor(s).includes('ye_guhan'), 'not one who thinks little of you');
  const before = breakthroughInfo(s).chance;
  setGuard(s, 'deng_sou');
  assert.equal(guardOf(s), 'deng_sou');
  const info = breakthroughInfo(s);
  assert.ok(info.parts.some(([k, v]) => k === `${D.name}護法` && v === GUARD_EDGE));
  assert.ok(Math.abs(info.chance - Math.min(0.95, before + GUARD_EDGE)) < 1e-9);
  assert.equal(info.jie, 'xinmo', 'the 劫 still to come, alone');
  D.favor = 5;
  assert.equal(guardOf(s), null, 'no longer, if they think less of you');
  // a long seclusion in the old battlefield, weak: a beast breaks in — unless someone keeps watch
  const lone = fresh(3504);
  Object.assign(lone.player, { realm: 1, stage: 0 });
  lone.flags.opening_done = true;
  lone.player.loc = 'ancient_ruins';
  A.startSeclusion(lone, 3000, 0);
  A.tickSeclusion(lone, 1e12);
  assert.ok(lone.day < 3000 + 10, 'interrupted');
  const kept = fresh(3504);
  Object.assign(kept.player, { realm: 1, stage: 0 });
  kept.flags.opening_done = true;
  kept.player.loc = 'ancient_ruins';
  Object.assign(kept.npcs.deng_sou, { met: true, favor: 30 });
  setGuard(kept, 'deng_sou');
  A.startSeclusion(kept, 3000, 0);
  A.tickSeclusion(kept, 1e12);
  finish(kept);
  assert.ok(kept.stats.seclDays >= 3000, 'sat it all out');
});

test('丹藥遞減: the same 清心丹 again within thirty days — seven tenths, then a half, then three tenths; thirty days without, as much as ever (counted from 2.1 on)', () => {
  const s = fresh(3505);
  s.player.mind = 20;
  s.player.items.qingxin_pill = 5;
  const gains = [];
  for (let k = 0; k < 4; k++) {
    const m = s.player.mind;
    A.useItem(s, 'qingxin_pill');
    finish(s);
    gains.push(s.player.mind - m);
  }
  assert.deepEqual(gains, [15, 11, 8, 5]);
  waitUntil(s, s.day + 31);
  const m = s.player.mind;
  A.useItem(s, 'qingxin_pill');
  finish(s);
  assert.equal(s.player.mind - m, 15, 'as much as ever');
});

test('培嬰丹: too strong short of 元嬰 (not taken); at 元嬰 a share of the stage\'s 修為, less the second time running', () => {
  const s = fresh(3506);
  Object.assign(s.player, { realm: 3, stage: 0, xw: 0 });
  s.player.items.peiying_pill = 3;
  A.useItem(s, 'peiying_pill');
  assert.match(s.pending.text, /受不住/);
  finish(s);
  assert.equal(s.player.items.peiying_pill, 3, 'not taken');
  Object.assign(s.player, { realm: 4, stage: 0, xw: 0 });
  const need = stageReq(s);
  A.useItem(s, 'peiying_pill');
  finish(s);
  assert.equal(s.player.xw, Math.round(need * 0.08));
  const xw = s.player.xw;
  A.useItem(s, 'peiying_pill');
  finish(s);
  assert.equal(s.player.xw - xw, Math.round(need * 0.08 * 0.7));
});

test('龍涎: a 靈根 a grade purer (an element fewer, the one your 功法 is of kept); twice in a life at most; none past 單靈根', () => {
  const s = fresh(3507);
  s.player.root = { type: 'four', els: ['金', '木', '水', '火'] };
  s.player.techs = ['xuanshui'];
  s.player.tech = 'xuanshui';
  s.player.items.longxian = 3;
  A.useItem(s, 'longxian');
  finish(s);
  assert.equal(s.player.root.type, 'three');
  assert.equal(s.player.root.els.length, 3);
  assert.ok(s.player.root.els.includes('水'), 'its 功法\'s element kept');
  A.useItem(s, 'longxian');
  finish(s);
  assert.equal(s.player.root.type, 'dual');
  A.useItem(s, 'longxian');
  finish(s);
  assert.equal(s.player.root.type, 'dual', 'twice at most');
  assert.equal(s.player.rootWash, 2);
  assert.ok(ROOTS.dual.mult > ROOTS.four.mult);
});

test('龍王廟: at 金丹 or past it, a drop of 龍涎 at the corner of the god\'s mouth — once', () => {
  const s = fresh(3508);
  try {
    Object.assign(s.flags, { opening_done: true, chapter1_done: true, zhongzhou_crossed: true });
    Object.assign(s.player, { realm: 3, stage: 0, hp: 99999 });
    s.world.cross = 'crane_sea';
    E.step(s, 0.05, null);
    finish(s);
    assert.ok(EVENTS.lw_longxian.cond(s));
    startEvent(s, 'lw_longxian');
    pickText(s, '接下來');
    finish(s);
    assert.equal(s.player.items.longxian, 1);
    assert.ok(!EVENTS.lw_longxian.cond(s), 'once');
  } finally {
    useMap('donghuang');
  }
});

test('系統七級: 3200 見聞 — your page in full and 殘卷推演; it remembers a boat and the sea; month by month it works 玄水真經 out whole', () => {
  assert.equal(SYS_LEVELS[6], 3200);
  assert.equal(levelFor(3199), 6);
  assert.equal(levelFor(3200), 7);
  assert.ok(SYS_FEATURES.filter((f) => f.lv === 7).map((f) => f.name).includes('殘卷推演'));
  const s = fresh(3509);
  Object.assign(s.sys, { bound: true, exp: 3190, lv: 6 });
  s.flags.sys_awakened = true;
  sysGain(s, 20);
  assert.equal(s.sys.lv, 7);
  assert.ok(s.sched.some((x) => x.ev === 'sys_seven'));
  startEvent(s, 'sys_seven');
  assert.match(s.pending.text, /一條船/);
  finish(s);
  assert.ok(s.flags.sys_seven_seen);
  // the 殘卷, six months of it
  Object.assign(s.player, { realm: 3, stage: 0, techs: ['xuanshui'], tech: 'xuanshui' });
  for (let k = 0; k < 6; k++) {
    s.sys.lastDeduce = s.day - 30;
    A.deduce(s);
    if (k < 5) assert.match(s.pending.text, /殘卷推演/);
    finish(s);
  }
  assert.ok(s.player.techs.includes('xuanshui_full'));
  assert.equal(s.player.tech, 'xuanshui_full', 'worth more, taken up');
});
