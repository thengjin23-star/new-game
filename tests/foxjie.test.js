// (3.1) 胡三娘's 雷劫 (docs/3.1重抄做法.md 四): she tells you in the spring; on the ninth of the ninth month nine bolts come down
// before the shrine, for her. You stand beside her: it is keeping watch, not a fight — and what the thunder makes of you is
// how your own page ended.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS } from '../src/content/index.js';
import { BOLTS, HU, HU_AT, HU_DAY, boltsOf, foxGoal, foxNight, foxShuns, foxWake, foxWants, huDay, runFox } from '../src/world/foxjie.js';
import * as CB from '../src/world/combat.js';
import * as E from '../src/world/explore.js';
import { startSeclusion, tickSeclusion, visit } from '../src/core/actions.js';
import { choose, continueEvent, pickEvent, startEvent } from '../src/core/events.js';
import { advance, newReport } from '../src/core/time.js';
import { migrate, serialize } from '../src/core/save.js';
import { dateOf, dayAt } from '../src/core/calendar.js';
import { endPage } from '../src/world/page.js';
import { nextGoal } from '../src/world/guide.js';
import { weatherAt } from '../src/world/weather.js';
import { fateLine } from '../src/world/ending.js';
import { bioOf } from '../src/world/heirs.js';
import { pastOf } from '../src/world/npcs.js';
import { storiesOf } from '../src/content/stories.js';
import { POI_BY_ID } from '../src/world/places.js';
import { speakerOf } from '../src/world/speakers.js';
import { late, nightOver } from './heirkit.js';
import { finish, pickText } from './helpers.js';

const DT = 1 / 30;
const X = 'fox_shrine';
const BAD = /undefined|NaN|\[object|=>|\$\{|null/;
/** The four ways a page can end, and the one where it has not. */
const WAYS = ['wash', 'keep', 'none', 'self', 'su'];

/** A life in that year, knowing her, its own page ended that way. */
function life(day, { way = 'keep', favor = 30, met = true, realm = 4, seed = 31 } = {}) {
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
const hers = (s) => s.vars.hujie;
const heard = (s) => s.rumors.map((r) => r.text).join('\n');
/** Before the shrine, so far from where she sits. */
function stand(s, dx = 0, dy = 60) {
  E.ensureWorld(s);
  E.placeAt(s, HU_AT[0] + dx, HU_AT[1] + dy);
  return s;
}
/** That night, there, her thunder about to come; told of it in the spring. */
function eve(opts = {}) {
  const s = life(HU_DAY, opts);
  s.vars.hujie = { day: HU_DAY, told: 'visit', ...opts.with };
  s.tod = 19.2;
  return stand(s, ...(opts.at || []));
}
/** Days going by one at a time, everything that comes up let go by. */
function days(s, n, mode = 'travel') {
  for (let i = 0; i < n && !s.dead; i++) {
    advance(s, 1, mode, newReport());
    s.pending = null;
    s.queue = [];
  }
}
const texts = (s) => [s.pending?.title, s.pending?.text, s.pending?.result?.text, ...(s.pending?.choices || []).map((c) => c.text)].filter(Boolean).join('\n');

// ── the day ──

test('the day the book has for her: the ninth of the ninth month of 三一一二', () => {
  assert.deepEqual([dateOf(HU_DAY).year, dateOf(HU_DAY).month, dateOf(HU_DAY).day], [3112, 9, 9]);
  assert.equal(huDay(life(dayAt(50))), HU_DAY);
});

test('before that year nothing is said or kept of it', () => {
  const s = life(HU_DAY - 250);
  days(s, 20);
  assert.equal(hers(s), undefined);
  assert.equal(foxGoal(s), null);
  assert.equal(foxWake(s), null);
});

test('in the spring she tells you herself, if you come by', () => {
  const s = life(dayAt(100, 3, 1));
  s.tod = 21;
  days(s, 1);
  stand(s);
  s.tod = 21;
  visit(s, HU, { near: true });
  assert.equal(s.pending?.id, 'hl_tell');
  assert.match(s.pending.text, /雷/);
  assert.match(texts(s), /九月初九/);
  finish(s);
  assert.equal(hers(s).told, 'visit');
  // said once: after that, she is there to be brought things
  visit(s, HU, { near: true });
  assert.equal(s.pending?.id, 'hl_bring');
});

test('if you do not come by, there is a note on your table under a white hair, wherever you are', () => {
  const s = life(dayAt(100, 3, 1));
  Object.assign(s.player, { loc: 'linjiang' });
  days(s, 28);
  assert.equal(hers(s).told, undefined);
  assert.ok(!s.sched.some((x) => x.ev === 'hl_note'));
  days(s, 4);
  const due = s.sched.find((x) => x.ev === 'hl_note');
  assert.ok(due && due.node === null, 'it finds you anywhere');
  startEvent(s, 'hl_note');
  assert.match(s.pending.text, /狐毛/);
  assert.match(s.pending.text, /三娘/);
  assert.match(texts(s), /九月初九/);
  finish(s);
  assert.equal(hers(s).told, 'note');
});

test('one who had to run from the shrine is back in it that spring', () => {
  const s = life(dayAt(100, 2, 25));
  s.flags.fox_fled = true;
  s.npcs[HU].loc = null;
  days(s, 10);
  assert.equal(s.npcs[HU].loc, X);
  days(s, 30);
  startEvent(s, 'hl_note');
  assert.match(s.pending.text, /回來/);
});

test('a save that comes to it late does not lose her to a day gone by: the thunder is late too, and you are told in time', () => {
  for (const day of [dayAt(100, 8, 20), dayAt(103, 2, 2), dayAt(140, 9, 8), dayAt(190, 9, 30)]) {
    const s = life(day);
    days(s, 1);
    const d = huDay(s);
    assert.deepEqual([dateOf(d).month, dateOf(d).day], [9, 9]);
    assert.ok(d - s.day >= 150 && d - s.day < 520, `${d - s.day} days off`);
    assert.ok(!hers(s).end);
    days(s, d - s.day - 158 + 40);
    assert.ok(s.sched.some((x) => x.ev === 'hl_note'), 'told');
    startEvent(s, 'hl_note');
    assert.match(s.pending.text, /遲/, 'she says it is late');
  }
});

// ── those she will not be seen by ──

test('sold or attacked, she is not to be found at the shrine any more', () => {
  for (const flag of ['fox_betrayed', 'fox_attacked']) {
    const s = life(dayAt(20), { favor: flag === 'fox_betrayed' ? -100 : -60 });
    s.flags[flag] = true;
    s.tod = 22;
    stand(s, 0, -40);
    assert.ok(foxShuns(s));
    assert.equal(E.peopleInWorld(s).filter((p) => p.id === HU).length, 0, flag);
    // (one who made it up with her again, in a life begun before she kept away, is let be)
    s.npcs[HU].favor = 4;
    assert.ok(!foxShuns(s));
    assert.equal(E.peopleInWorld(s).filter((p) => p.id === HU).length, 1);
  }
});

test('one who sold her is told nothing; she gets through it alone, and is not seen again', () => {
  const s = life(dayAt(100, 2, 20), { favor: -100 });
  s.flags.fox_betrayed = true;
  days(s, 60);
  assert.ok(!hers(s).told && !s.sched.some((x) => x.ev === 'hl_note'));
  assert.equal(foxWake(s), null);
  assert.equal(foxGoal(s), null);
  days(s, HU_DAY + 3 - s.day);
  assert.equal(hers(s).end, 'won');
  assert.equal(hers(s).how, 'enemy');
  assert.equal(s.npcs[HU].loc, null);
  assert.ok(s.npcs[HU].alive);
  assert.match(heard(s), /狐仙廟/);
  assert.doesNotMatch(heard(s), BAD);
});

test('…and if they come by that night, they are not let near', () => {
  const s = eve({ favor: -100 });
  s.flags.fox_betrayed = true;
  assert.ok(foxWants(s));
  E.step(s, DT, null);
  assert.equal(s.pending?.id, 'hl_shun');
  finish(s);
  assert.equal(hers(s).how, 'enemy');
  assert.ok(!foxWants(s));
});

test('one torn out of the book on the night of the blood moon: the thunder finds nobody', () => {
  const s = life(dayAt(100, 2, 20));
  Object.assign(s.npcs[HU], { alive: false, nightTorn: true, diedDay: dayAt(10, 7, 15) });
  days(s, 60);
  assert.ok(!s.sched.some((x) => x.ev === 'hl_note'));
  days(s, HU_DAY + 3 - s.day);
  assert.equal(hers(s).end, 'none');
  assert.match(heard(s), /一道也沒有落下來/);
  assert.ok(!s.flags.hu_fox && !s.flags.hu_whole);
});

// ── being told of it ──

test('the last weeks have a line at the top; it goes when it is over', () => {
  const s = life(HU_DAY - 60);
  s.vars.hujie = { day: HU_DAY, told: 'note' };
  stand(s);
  assert.equal(foxGoal(s), null);
  s.day = HU_DAY - 20;
  assert.match(foxGoal(s).text, /狐仙廟/);
  assert.match(foxGoal(s).text + foxGoal(s).why, /九月初九/);
  assert.equal(nextGoal(s).key, 'fox:day');
  s.day = HU_DAY;
  s.tod = 21;
  assert.equal(nextGoal(s).key, 'fox:day');
  hers(s).end = 'won';
  assert.equal(foxGoal(s), null);
});

test('in seclusion you are woken three days before, once; the switch turns it off', () => {
  const run = (off) => {
    const s = life(HU_DAY - 40);
    s.vars.hujie = { day: HU_DAY, told: 'visit' };
    if (off) s.flags.wake_letters_off = true;
    s.player.loc = 'hidden_cave';
    startSeclusion(s, 360, 0);
    assert.ok(s.secl, 'sat down');
    const ms = s.secl.msPerDay;
    let day = null;
    for (let k = 1; k <= 362 && s.secl; k++) {
      tickSeclusion(s, k * ms);
      day = s.day;
    }
    return { s, day };
  };
  const { s, day } = run(false);
  assert.equal(day, HU_DAY - 3);
  assert.match(texts(s), /九月初九/);
  assert.ok(hers(s).woke);
  assert.equal(foxWake(s), null);
  const off = run(true);
  assert.ok(off.day > HU_DAY + 100, 'sat through it');
  assert.equal(hers(off.s).end, 'lost');
});

// ── what you can bring her ──

test('between the spring and the day you can bring her three things, each once', () => {
  const s = life(HU_DAY - 90);
  s.vars.hujie = { day: HU_DAY, told: 'visit' };
  s.tod = 21;
  stand(s);
  Object.assign(s.player.items, { dinglei_pill: 2, lightning_wood: 1 });
  s.player.ls = 100;
  for (const [say, key, item] of [['定雷丹', 'pill', 'dinglei_pill'], ['雷擊木', 'wood', 'lightning_wood'], ['燒雞', 'meal', null]]) {
    const had = item ? s.player.items[item] : s.player.ls;
    visit(s, HU, { near: true });
    assert.equal(s.pending.id, 'hl_bring');
    pickText(s, say);
    assert.doesNotMatch(texts(s), BAD);
    finish(s);
    assert.ok(hers(s)[key], say);
    assert.ok((item ? s.player.items[item] || 0 : s.player.ls) < had, 'it is hers now');
  }
  visit(s, HU, { near: true });
  for (const say of ['定雷丹', '雷擊木']) assert.ok(!s.pending.choices.some((c) => c.text.includes(say)), `${say}: once`);
});

// ── the night ──

test('that night she is out on the grass, and the storm is over the whole of 東荒', () => {
  const s = eve();
  assert.ok(foxNight(s));
  const at = E.peopleInWorld(s).find((p) => p.id === HU);
  assert.deepEqual([at.x, at.y], HU_AT);
  assert.equal(at.act, 'sit');
  delete s.vars.sky;
  assert.equal(weatherAt(s, X), 'storm');
  assert.equal(weatherAt(s, 'qingshi_town'), 'storm');
  assert.notEqual(weatherAt(s, 'wangchao'), 'storm');
  s.day = HU_DAY - 1;
  assert.ok(!foxNight(s));
  assert.notDeepEqual(E.peopleInWorld(s).filter((p) => p.id === HU).map((p) => [p.x, p.y]), [HU_AT]);
});

test('come near and it begins to be told: what the thunder will make of you is how your page ended', () => {
  const said = {};
  for (const way of WAYS) {
    const s = eve({ way });
    E.step(s, DT, null);
    assert.equal(s.pending?.id, 'hl_night', way);
    assert.doesNotMatch(texts(s), BAD);
    said[way] = s.pending.text;
  }
  assert.match(said.wash, /找不到你/);
  assert.match(said.keep, /找你/);
  assert.match(said.self, /停/);
  assert.match(said.su, /兩道/);
  assert.equal(said.keep, said.none);
  assert.equal(new Set(Object.values(said)).size, 4);
});

test('put off, the card does not come up again by itself, but she can be spoken to', () => {
  const s = eve();
  E.step(s, DT, null);
  pickText(s, '等一下');
  finish(s);
  assert.ok(!foxWants(s));
  E.step(s, DT, null);
  assert.equal(s.pending, null);
  visit(s, HU, { near: true });
  assert.equal(s.pending?.id, 'hl_night');
});

test('someone who never met her can come upon it that night', () => {
  const s = eve({ met: false, with: { told: undefined } });
  E.step(s, DT, null);
  assert.equal(s.pending?.id, 'hl_night');
  assert.match(s.pending.text, /白衣/);
  pickText(s, '站在這裡');
  assert.ok(s.npcs[HU].met);
});

test('nine bolts, three by three, each heavier; seven, if somebody has a page more', () => {
  assert.equal(BOLTS.length, 9);
  assert.deepEqual(BOLTS.map((b) => b.round), [1, 1, 1, 2, 2, 2, 3, 3, 3]);
  assert.ok(BOLTS.every((b, k) => !k || b.w > BOLTS[k - 1].w));
  assert.equal(boltsOf('su').length, 7);
  assert.deepEqual([...new Set(boltsOf('su').map((b) => b.round))], [1, 2, 3]);
  for (const way of ['wash', 'keep', 'none', 'self']) assert.equal(boltsOf(way).length, 9);
});

// ── standing by her (world/foxfight.js) ──

/** One frame after another; brain(s, G): where to go ({x, y}, or null to stand). */
function run(s, brain = () => null, secs = 150) {
  let k = 0;
  for (; k < secs / DT && !s.pending && !s.dead; k++) {
    const G = CB.combatOf(s).guard;
    E.step(s, DT, G ? brain(s, G) : null);
  }
  return k * DT;
}
/** Begin it: the card, 「我站在這裡」, and the first frames (at: where you have got to by then). */
function begin({ at = [0, 60], ...opts } = {}) {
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
const to = (s, x, y, near = 6) => {
  const dx = x - s.world.x;
  const dy = y - s.world.y;
  const d = Math.hypot(dx, dy);
  return d < near ? null : { x: dx / d, y: dy / d };
};
const her = (s) => CB.beastsInWorld(s).find((b) => b.npcId === HU);

test('it begins: she sits in the middle with her blood shown, bolts to come across the top, and you can do as in a fight', () => {
  const s = begin();
  assert.ok(CB.inCombat(s));
  assert.equal(her(s).side, 'ally');
  assert.equal(her(s).state, 'sit');
  assert.deepEqual([her(s).x, her(s).y], HU_AT);
  const bar = CB.bossOf(s);
  assert.equal(bar.maxHp, 9);
  assert.equal(bar.hp, 9);
  assert.ok(CB.fightingPeople(s).has(HU), 'and is not drawn a second time');
  // nothing there to strike at (a turtle of the lake may be going by, a good way off)
  assert.ok(!CB.beastTargets(s).some((t) => Math.hypot(t.x - HU_AT[0], t.y - HU_AT[1]) < 400));
});

/** So far off that no bolt minds you. */
const OFF = [0, 640];

test('nobody in the way, a bolt crawls up to her and comes down on her, and she is the less for it', () => {
  const s = begin({ at: OFF });
  const G = CB.combatOf(s).guard;
  const hp0 = her(s).hp;
  let first = null;
  run(s, () => {
    first ||= G.bolts[0] && { ...G.bolts[0] };
    return null;
  }, 8);
  assert.ok(Math.hypot(first.x - HU_AT[0], first.y - HU_AT[1]) > 200, 'from a way off');
  assert.ok(her(s).hp < hp0);
  assert.equal(CB.bossOf(s).hp < 9, true);
  assert.equal(s.player.hp, CB.hero(s).cap, 'and you not hurt');
});

test('standing in the ring with her, you take it, and none of it is counted against her', () => {
  const s = begin({ at: [0, 12] });
  const hp0 = her(s).hp;
  const mine = s.player.hp;
  const G = CB.combatOf(s).guard;
  run(s, () => (G.done >= 1 ? { x: 0, y: 1 } : to(s, HU_AT[0], HU_AT[1] + 12)), 6.5);
  assert.ok(G.done >= 1);
  assert.equal(her(s).hp, hp0);
  assert.ok(s.player.hp < mine);
  assert.equal(hers(s).caught, 1);
});

test('a shield takes it, and bracing takes part of it', () => {
  const lost = (set) => {
    const s = begin({ at: [0, 12], seed: 5 });
    const me = CB.hero(s);
    const G = CB.combatOf(s).guard;
    const hp0 = me.hp;
    run(s, () => {
      if (!G.done) set(me);
      return G.done ? { x: 0, y: 1 } : to(s, HU_AT[0], HU_AT[1] + 12);
    }, 6.5);
    assert.equal(hers(s).caught, 1);
    return hp0 - me.hp;
  };
  const bare = lost(() => {});
  assert.ok(bare > 0);
  assert.equal(lost((me) => Object.assign(me, { shield: 1e6, shieldT: 9 })), 0);
  assert.ok(lost((me) => { me.ward = { k: 0.5, left: 9 }; }) < bare * 0.75);
});

test('stepped out of in a dash, it comes down on her after all', () => {
  const s = begin({ at: [0, 12] });
  const G = CB.combatOf(s).guard;
  const hp0 = her(s).hp;
  const mine = s.player.hp;
  run(s, () => {
    CB.hero(s).inv = 0.3;
    return to(s, HU_AT[0], HU_AT[1] + 12);
  }, 6);
  assert.ok(G.done >= 1);
  assert.ok(her(s).hp < hp0);
  assert.equal(s.player.hp, mine);
});

test('a page washed clean: the thunder cannot find you, and with you standing before her it cannot see her', () => {
  const s = begin({ way: 'wash', at: [0, 12] });
  const G = CB.combatOf(s).guard;
  const hp0 = her(s).hp;
  let lost = 0;
  run(s, () => {
    const b = G.bolts.find((x) => !x.done);
    if (!b) return null;
    if (b.state === 'lost') lost++;
    // between it and her, a good way before her — and out of it when it comes down where it is
    if (b.state === 'fall') return to(s, HU_AT[0], HU_AT[1]);
    const d = Math.hypot(b.x - HU_AT[0], b.y - HU_AT[1]) || 1;
    const k = Math.min(70, d * 0.6);
    return to(s, HU_AT[0] + ((b.x - HU_AT[0]) / d) * k, HU_AT[1] + ((b.y - HU_AT[1]) / d) * k, 3);
  }, 14);
  assert.ok(lost > 10, 'it gropes about');
  assert.ok(G.done >= 1);
  assert.equal(her(s).hp, hp0, 'and strikes the empty ground');
  assert.ok(hers(s).lost >= 1);
  assert.ok(s.player.hp >= CB.hero(s).cap * 0.98);
});

test('a page with words on it: the thunder comes after you when you are the nearer, and can be led away', () => {
  for (const way of ['keep', 'none']) {
    const s = begin({ way, at: [0, 200] });
    const G = CB.combatOf(s).guard;
    const hp0 = her(s).hp;
    let after = 0;
    run(s, () => {
      const b = G.bolts.find((x) => !x.done);
      if (!b) return null;
      if (b.who === 'you') after++;
      const d = Math.hypot(b.x - s.world.x, b.y - s.world.y) || 1;
      // up to it, then away from her with it behind you; and out of the ring when it stops
      if (b.who !== 'you') return to(s, b.x, b.y);
      if (b.state === 'fall') return { x: -(b.y - s.world.y) / d || 1, y: (b.x - s.world.x) / d };
      const hx = s.world.x - HU_AT[0];
      const hy = s.world.y - HU_AT[1];
      const hd = Math.hypot(hx, hy) || 1;
      return { x: hx / hd, y: hy / hd };
    }, 12);
    assert.ok(after > 10, `${way}: it follows`);
    assert.ok(hers(s).led >= 1, `${way}: and comes down where she is not`);
    assert.ok(her(s).hp >= hp0 - BOLTS[1].w * 2, way);
  }
});

test('a line of your own: half way it stops, as if reading; met there, it is half as strong', () => {
  const s = begin({ way: 'self', at: [0, 200] });
  const G = CB.combatOf(s).guard;
  let read = 0;
  let where = null;
  run(s, () => {
    const b = G.bolts.find((x) => !x.done);
    if (b?.state === 'read') {
      read += DT;
      where ||= [b.x, b.y];
    }
    return null;
  }, 5);
  assert.ok(read > 1, 'long enough to run up to it');
  const d = Math.hypot(where[0] - HU_AT[0], where[1] - HU_AT[1]);
  assert.ok(d > 90 && d < 220);
  // taken there, or at her side
  const took = (there) => {
    const x = begin({ way: 'self', at: [0, 12], seed: 9 });
    const g = CB.combatOf(x).guard;
    const hp0 = x.player.hp;
    run(x, () => {
      const b = g.bolts.find((q) => !q.done);
      if (!b || g.done) return null;
      return there && b.state === 'read' ? to(x, b.x, b.y, 4) : there ? to(x, b.x + (HU_AT[0] - b.x) * 0.5, b.y + (HU_AT[1] - b.y) * 0.5, 4) : to(x, HU_AT[0], HU_AT[1] + 12);
    }, 8);
    assert.equal(hers(x).caught, 1);
    assert.equal(her(x).hp, her(x).maxHp);
    return hp0 - x.player.hp;
  };
  assert.ok(took(true) < took(false) * 0.7);
});

test('a page more for somebody else: seven of them come', () => {
  const s = begin({ way: 'su', at: [0, 300] });
  assert.equal(CB.bossOf(s).maxHp, 7);
});

test('what was brought her: the pill makes her last, the wood takes a bolt of the last round', () => {
  assert.ok(her(begin({ with: { pill: true } })).maxHp > her(begin()).maxHp);
  let struck = 0;
  for (let seed = 1; seed < 8 && !struck; seed++) {
    const s = begin({ at: OFF, seed, with: { wood: true } });
    const G = CB.combatOf(s).guard;
    run(s, () => {
      struck ||= G.woodTook ? 1 : 0;
      return null;
    });
    if (struck) assert.equal(hers(s).wood, 'burnt');
  }
  assert.ok(struck, 'the wood was struck');
});

test('nobody doing anything, she gets through about half the time; with somebody in earnest, nine times in ten — whatever your page', () => {
  const N = 14;
  const won = (way, brain, at) => {
    let n = 0;
    for (let k = 0; k < N; k++) {
      const s = begin({ way, at, seed: 100 + k * 7 });
      run(s, brain);
      assert.ok(hers(s).end, `${way}: it ends`);
      if (hers(s).end === 'won') n++;
    }
    return n;
  };
  const idle = won('keep', () => null, OFF);
  assert.ok(idle >= 3 && idle <= 11, `idle: ${idle} of ${N}`);
  // the plainest way of all: at her side, in the ring with her, as long as your blood lasts
  const plain = (s) => {
    const me = CB.hero(s);
    return me.hp < me.cap * 0.42 ? to(s, HU_AT[0], HU_AT[1] + 170) : to(s, HU_AT[0], HU_AT[1] + 14);
  };
  for (const way of ['wash', 'keep', 'self', 'su']) {
    const n = won(way, plain, [0, 20]);
    assert.ok(n >= N - 3, `${way}: ${n} of ${N}`);
  }
});

test('when the last has come down the card tells how it went, she is whole, and the sky lets go', () => {
  const s = begin({ at: OFF });
  her(s).hp = her(s).maxHp = 9999;
  run(s);
  assert.equal(s.pending?.id, 'hl_after');
  assert.equal(hers(s).end, 'won');
  assert.equal(hers(s).how, 'you');
  assert.ok(!CB.inCombat(s) && !CB.combatOf(s).guard);
  assert.doesNotMatch(texts(s), BAD);
  assert.match(s.pending.text, /痣/);
  finish(s);
  assert.ok(s.flags.hu_whole);
  assert.ok(s.npcs[HU].realm >= 3);
  E.step(s, DT, null);
  assert.equal(CB.beastsInWorld(s).filter((b) => b.npcId === HU && b.side === 'ally' && b.state === 'sit').length, 0);
  delete s.vars.sky;
  s.day += 9;
  assert.equal(foxNight(s), false);
});

test('too much for her: she is a white fox again, and does not know you', () => {
  const s = begin({ at: OFF });
  her(s).hp = 1;
  run(s);
  assert.equal(s.pending?.id, 'hl_after');
  assert.equal(hers(s).end, 'lost');
  assert.match(s.pending.text, /白狐/);
  assert.doesNotMatch(texts(s), BAD);
  finish(s);
  assert.ok(s.flags.hu_fox && s.npcs[HU].alive);
});

test('gone down, or walked away from it: what is left comes down on her without you', () => {
  let fell = begin({ at: [0, 12] });
  fell.player.hp = 2;
  run(fell, () => to(fell, HU_AT[0], HU_AT[1] + 12));
  assert.equal(fell.pending?.id, 'hl_after');
  assert.equal(hers(fell).how, 'fell');
  assert.ok(['won', 'lost'].includes(hers(fell).end));
  assert.ok(fell.player.hp > 0 && fell.player.injury > 0);
  assert.doesNotMatch(texts(fell), BAD);
  const left = begin({ at: [0, 60] });
  // (north-east, where the grass goes on)
  run(left, () => ({ x: Math.SQRT1_2, y: -Math.SQRT1_2 }));
  assert.equal(left.pending?.id, 'hl_after');
  assert.equal(hers(left).how, 'left');
  assert.doesNotMatch(texts(left), BAD);
});

test('the game closed in the middle of it: it begins again', () => {
  const s = begin();
  const t = migrate(JSON.parse(serialize(s)).s || JSON.parse(serialize(s)));
  assert.ok(!hers(t).end);
  for (let k = 0; k < 6; k++) E.step(t, DT, null);
  assert.ok(CB.combatOf(t).guard);
  assert.equal(CB.bossOf(t).hp, 9);
});

test('only watching: the dice say; it is over either way', () => {
  const ends = new Set();
  for (let seed = 1; seed <= 16; seed++) {
    const s = eve({ seed });
    E.step(s, DT, null);
    pickText(s, '旁邊看著');
    assert.equal(hers(s).how, 'watched');
    ends.add(hers(s).end);
    assert.doesNotMatch(texts(s), BAD);
    finish(s);
  }
  assert.deepEqual([...ends].sort(), ['lost', 'won']);
});

test('not there: as the book has it, she does not get through, whatever you brought her', () => {
  const s = life(HU_DAY - 3);
  s.vars.hujie = { day: HU_DAY, told: 'visit', pill: true, wood: true };
  s.player.loc = 'linjiang';
  s.tod = 12;
  days(s, 6);
  assert.equal(hers(s).end, 'lost');
  assert.equal(hers(s).how, 'away');
  assert.ok(s.flags.hu_fox);
  assert.match(heard(s), /白狐/);
  const t = life(HU_DAY - 3, { met: false });
  t.vars.hujie = { day: HU_DAY };
  days(t, 6);
  assert.equal(hers(t).end, 'lost');
  assert.match(heard(t), /狐仙廟/);
});

// ── afterwards ──

/** The night over, that way, so many days ago. */
function after(end, { how = 'you', ago = 40, ...opts } = {}) {
  const s = life(HU_DAY + ago, opts);
  s.vars.hujie = { day: HU_DAY, told: 'visit', end, how, over: HU_DAY, caught: 4 };
  s.flags[end === 'won' ? 'hu_whole' : 'hu_fox'] = true;
  if (end === 'won') Object.assign(s.npcs[HU], { realm: 3, stage: 0 });
  return stand(s, 0, -40);
}

test('through it, she is there by day as well, and there is something new to say', () => {
  const s = after('won');
  s.tod = 11;
  assert.equal(E.peopleInWorld(s).filter((p) => p.id === HU).length, 1);
  const said = new Set();
  for (let k = 0; k < 8; k++) {
    s.day += 60;
    visit(s, HU, { near: true });
    assert.equal(s.pending?.id, 'hl_visit');
    assert.doesNotMatch(texts(s), BAD);
    assert.doesNotMatch(texts(s), /紅痣一/, 'she has no mole now');
    said.add(s.pending.text);
    finish(s);
  }
  assert.ok(said.size >= 4, `${said.size} ways to find her`);
});

test('a white fox keeps the shrine at night after that: it can be fed, and comes a step nearer each time', () => {
  const s = after('lost');
  s.player.ls = 500;
  s.tod = 22;
  assert.equal(E.peopleInWorld(s).filter((p) => p.id === HU).length, 0);
  const poi = POI_BY_ID.hu_fox;
  assert.ok(poi && E.targetsNear(s, 200).some((t) => t.name === poi.name));
  s.tod = 12;
  assert.ok(!E.targetsNear(s, 200).some((t) => t.name === poi.name), 'not by day');
  s.tod = 22;
  const said = [];
  for (let k = 0; k < 6; k++) {
    assert.equal(pickEvent(s, 'explore', X, { poi: 'hu_fox' }), 'hl_fox');
    startEvent(s, 'hl_fox');
    said.push(s.pending.text);
    assert.doesNotMatch(texts(s), BAD);
    const feed = s.pending.choices.find((c) => c.text.includes('燒雞') && !c.disabled);
    if (feed) choose(s, feed.i);
    finish(s);
    s.day += 40;
  }
  assert.ok(new Set(said).size >= 4, 'it is not the same each time');
  assert.ok(hers(s).fed >= 3);
});

test('the first meeting at the shrine, the hunters and the gift do not come any more once it is over', () => {
  for (const end of ['won', 'lost']) {
    const s = after(end);
    s.npcs[HU].met = false;
    s.tod = 22;
    assert.notEqual(pickEvent(s, 'explore', X, { poi: 'fox_shrine_poi', auto: true }), 'shrine_meet');
    assert.ok(!EVENTS.fox_hunters.cond(s));
    if (end === 'lost') assert.ok(!EVENTS.fox_gift.cond(s));
  }
});

test('what is written of her afterwards: the people page, her line in the book, her story', () => {
  const was = life(dayAt(30));
  for (const [end, how] of [['won', 'you'], ['won', 'fell'], ['lost', 'you'], ['lost', 'away'], ['won', 'enemy']]) {
    const s = after(end, { how });
    if (how === 'enemy') Object.assign(s.flags, { fox_betrayed: true });
    const line = fateLine(s, HU);
    assert.match(line, /^命簿：/);
    if (how !== 'enemy') {
      assert.notEqual(line, fateLine(was, HU), `${end} ${how}`);
      assert.notEqual(bioOf(s.npcs[HU], s), bioOf(was.npcs[HU], was));
      assert.ok(pastOf(s, HU).some((x) => /雷/.test(x)), `${end} ${how}: past`);
    }
    const st = storiesOf(s).find((x) => x.id === 'hu');
    assert.ok(st, 'her story');
    assert.doesNotMatch([line, bioOf(s.npcs[HU], s), ...pastOf(s, HU), st.end, st.next, ...st.steps.map((x) => x.label)].filter((x) => typeof x === 'string').join('\n'), BAD);
  }
});

test('who stands beside these pages: she does, except where there is nobody', () => {
  const s = eve();
  E.step(s, DT, null);
  assert.equal(speakerOf(s, s.pending)?.id, HU);
  const a = after('lost');
  startEvent(a, 'hl_fox');
  assert.equal(speakerOf(a, a.pending), null);
  const n = life(HU_DAY - 100);
  n.vars.hujie = { day: HU_DAY };
  startEvent(n, 'hl_note');
  assert.equal(speakerOf(n, n.pending), null);
});

test('every way it can go, over every way a page can end, has its card, and nothing in it is code', () => {
  for (const way of WAYS) {
    for (const end of ['won', 'lost']) {
      for (const how of ['you', 'fell', 'left', 'watched']) {
        for (const caught of [0, 1, 5]) {
          const s = eve({ way });
          Object.assign(hers(s), { caught, end, how, over: s.day });
          startEvent(s, 'hl_after', { data: { end, how } });
          assert.ok(s.pending.text.length > 40, `${way} ${end} ${how}`);
          assert.doesNotMatch(texts(s), BAD);
          finish(s);
        }
      }
    }
  }
  for (const id of ['hl_tell', 'hl_note', 'hl_bring', 'hl_night', 'hl_after', 'hl_visit', 'hl_fox', 'hl_shun']) assert.ok(EVENTS[id], id);
});

test('the days of it leave the rest of the world alone: a life that never went near her goes on the same', () => {
  const s = life(dayAt(100, 1, 1), { met: false });
  runFox(s);
  assert.equal(hers(s), undefined);
  days(s, 400);
  assert.ok(!s.dead);
  assert.equal(foxGoal(s), null);
  assert.equal(foxWake(s), null);
});
