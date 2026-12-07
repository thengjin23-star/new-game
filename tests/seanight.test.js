// 海上的血月 (2.2「擺渡人」, docs/2.2擺渡人做法.md 四「交給皇朝的」): only for the one who gave the finger to the court —
// 欽天監's letter twenty days on (and the night, the next 七月十五 half a year off at the least); three days before,
// the warning (it wakes you out of a seclusion); at dusk, wherever you are, the moon red over the sea and the ring
// begun round 望潮城 — in the city, one watch, and the side you take: stand with the city (潮娘, 燈叟 and its 散修 at
// your side, 欽天監's 星衛 and the ink coming at you, and as the watch runs out the great 朱墨傀 the ring gathers into:
// bring it down and the ring breaks), draw it for them (the city's 散修 come at you), or keep out of it; dawn; and
// what the court and the city make of you. Drawn, for a year the ink holds in the city (one in it is not hiding on
// the sea); one the city will not forgive finds nobody who will talk to them, the arena shut and the shops dearer.
// 墨到 6, the brush finds you that night. And 1.3's night is still 1.3's: the 名冊 reads it as it did.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as C from '../src/world/combat.js';
import * as A from '../src/core/actions.js';
import * as N from '../src/world/night.js';
import { serialize, parseSave, migrate } from '../src/core/save.js';
import { startEvent, continueEvent, pickEvent } from '../src/core/events.js';
import { dateOf } from '../src/core/calendar.js';
import { atSea as pageAtSea, openPage, pageOf } from '../src/world/page.js';
import { repOf, seaShuns } from '../src/world/factions.js';
import { ITEMS, SHOPS } from '../src/content/items.js';
import { storiesOf } from '../src/content/stories.js';
import { fresh, resolvePending, finish, waitUntil, pickText, goTo, goToPoi } from './helpers.js';

const DT = 0.1;

/** The world takes steps (brain: what you do each one; done: stop when it says so). */
function play(s, secs, brain = () => null, done = () => false) {
  for (let k = 0; k < secs / DT; k++) {
    E.step(s, DT, brain(s));
    if (done(s)) return true;
  }
  return false;
}

/** What is on screen, played through without choosing (a result, a notice). */
function onward(s) {
  for (let k = 0; k < 10 && (s.pending?.result || s.pending?.notice); k++) continueEvent(s);
}

/** One who stands and strikes, and is kept on their feet (the night is what is being tested, not the fighting). */
function stand(x) {
  x.player.hp = C.hero(x).cap;
  if (C.inCombat(x)) C.attackCmd(x);
  return null;
}

/** 元嬰, three days after the night of the blood moon (seen from afar), with what more is so (the finger's end). */
function afterBlood(seed, more = {}) {
  const s = fresh(seed);
  s.flags.opening_done = true;
  Object.assign(s.player, { realm: 4, stage: 0, injury: 0, weapon: 'qinggang_sword', hp: 99999 });
  waitUntil(s, N.BLOOD_DAY + 3);
  resolvePending(s);
  s.sched = [];
  s.queue = [];
  s.pending = null;
  N.openNight(s, 'away');
  N.missNight(s, 'away');
  N.settle(s);
  Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true }, more);
  if (s.flags.finger_court) s.player.items.qintian_jinpai = 1;
  return s;
}

/** Down the river to 望潮一帶. */
function toSea(s) {
  s.world.cross = 'crane_sea';
  E.step(s, 0.05, null);
  finish(s);
  assert.equal(s.world.map, 'wuhai');
  return s;
}

/** Sit about (two hours at a time) until a card comes up. */
function until(s, id, tries = 40) {
  for (let k = 0; k < tries && s.pending?.id !== id; k++) {
    if (s.pending) finish(s);
    E.rest(s, 2);
  }
  assert.equal(s.pending?.id, id);
}

/** The court's 客卿 at sea, the letter come and answered (what you said), the night's day set. */
function answered(seed, said) {
  const s = toSea(afterBlood(seed, { finger_court: true }));
  const due = s.sched.find((x) => x.ev === 'sn_letter')?.due ?? s.day + N.SEA_LETTER_AFTER;
  waitUntil(s, due);
  until(s, 'sn_letter');
  pickText(s, { court: '我替你們畫', city: '站到城那一邊', aside: '不回信' }[said]);
  finish(s);
  return s;
}

/** On the night's day a little before dusk, in a region of the sea map (or put somewhere else first). */
function onTheNight(s, region = 'wangchao') {
  waitUntil(s, s.vars.seaNightDay);
  resolvePending(s);
  s.sched = [];
  if (region) goTo(s, region);
  resolvePending(s);
  s.tod = 18.9;
  return s;
}

/** Dusk: the moon rises. */
function dusk(s) {
  play(s, 1);
  assert.ok(!s.pending, 'not yet');
  s.tod = 19.05;
  play(s, 1, () => null, (x) => !!x.pending);
  assert.equal(s.pending?.id, 'sn_rise', 'the moon rises');
}

/** The watch, stood through to its end (bringing down the knot, or keeping away from it). */
function standWatch(s, { knot = false } = {}) {
  let big = null;
  play(s, 120, stand, (x) => {
    big = C.combatOf(x).beasts.find((b) => b.def.knot);
    return !!big || !!x.pending;
  });
  if (big && knot) {
    // (the rest of what is on the field put out of the way: the knot is what is being tested)
    for (const b of C.combatOf(s).beasts) if (b.def.nightPack && !b.def.knot) Object.assign(b, { state: 'dead', hp: 0 });
    big.hp = 1;
    play(s, 8, (x) => {
      x.world.x = big.x + 30;
      x.world.y = big.y;
      return stand(x);
    }, () => big.state === 'dead' || !!s.pending);
  }
  play(s, 120, (x) => {
    // (kept off the knot, if it is not to come down)
    if (!knot) for (const b of C.combatOf(x).beasts) if (b.def.knot) b.hp = b.maxHp;
    return stand(x);
  }, (x) => !!x.pending);
  return big;
}

/** Dawn, and the card after it: what came of the night. */
function toAfter(s) {
  assert.equal(s.pending?.id, 'sn_dawn');
  pickText(s, '天亮了');
  onward(s);
  assert.equal(s.pending?.id, 'sn_after');
  return s.vars.seaNight;
}

test('only the court\'s 客卿 has a sea night: no letter for one who took the finger, or never went up the peak — and the night of the brush is 1.3\'s', () => {
  const s = toSea(afterBlood(911, { finger_taken: true }));
  waitUntil(s, s.day + 60);
  E.rest(s, 2);
  finish(s);
  assert.ok(!s.sched.some((x) => x.ev === 'sn_letter'));
  assert.equal(s.vars.seaNightDay ?? null, null);
  assert.equal(N.tonight(s), N.BLOOD);
  assert.equal(N.nightOf(s), s.vars.night);
  // (and the 七月十五 after it comes and goes like any other day)
  waitUntil(s, N.seaNightAfter(s.day));
  s.tod = 19.5;
  play(s, 1, () => null, (x) => !!x.pending);
  assert.ok(!s.pending?.id?.startsWith('sn_'));
  assert.equal(s.vars.seaNight ?? null, null);
});

test('the letter, twenty days on (at sea as on land): the next 七月十五 half a year off at the least; three days before, the system wakes you out of a seclusion — sit down again and you sit through it', () => {
  const s = toSea(afterBlood(912, { finger_court: true }));
  const sched = s.sched.find((x) => x.ev === 'sn_letter');
  assert.ok(sched, 'on its way');
  assert.ok(sched.due - s.day <= N.SEA_LETTER_AFTER);
  waitUntil(s, sched.due);
  until(s, 'sn_letter');
  const sd = N.seaNightAfter(s.day);
  assert.match(s.pending.text, /衛長庚/);
  assert.match(s.pending.text, /把望潮城那一頁，補回去/);
  assert.ok(s.pending.text.includes(`${N.yearText(dateOf(sd).year)}年七月十五`), 'the day, in the letter');
  assert.deepEqual(s.pending.choices.map((c) => c.text), ['回信：到時候，我替你們畫。', '回信說好——到時候，站到城那一邊去。', '不回信。']);
  pickText(s, '我替你們畫');
  finish(s);
  assert.equal(s.vars.seaSaid, 'court');
  assert.equal(s.vars.seaNightDay, sd);
  assert.ok(sd - s.day >= 180, 'half a year off at the least');
  assert.deepEqual([dateOf(sd).month, dateOf(sd).day], [7, 15]);
  assert.equal(N.seaNightDate(s), `天元${N.yearText(dateOf(sd).year)}年七月十五`);
  // one letter
  waitUntil(s, s.day + 40);
  E.rest(s, 2);
  finish(s);
  assert.ok(!s.sched.some((x) => x.ev === 'sn_letter'));
  assert.equal(s.vars.seaNightDay, sd, 'the day stays put');
  assert.match(storiesOf(s).find((x) => x.id === 'wh_seanight')?.next || '', /七月十五戌時/);
  // three days before: woken
  waitUntil(s, sd - 20);
  resolvePending(s);
  s.sched = s.sched.filter((x) => x.ev.startsWith('sn_'));
  A.startSeclusion(s, 60, 0);
  assert.ok(s.secl, 'sat down');
  A.tickSeclusion(s, 1e12);
  assert.equal(s.secl, null);
  assert.equal(s.day, sd - 3, 'woken three days before');
  assert.ok(s.flags.sn_warned);
  assert.match(s.pending?.text || '', /天象異常/);
  continueEvent(s);
  assert.equal(s.pending?.id, 'sn_warn', 'and what it is, after');
  assert.match(s.pending.text, /海上/);
  finish(s);
  // sit down again: no waking this time, and you sit through it
  A.startSeclusion(s, 30, 0);
  A.tickSeclusion(s, 1e12);
  assert.equal(s.secl, null);
  assert.ok(s.day > sd + 1, 'sat through it');
  assert.equal(s.vars.seaNight?.place, 'secl');
  finish(s);
  play(s, 1);
  assert.equal(s.pending?.id, 'sn_dawn');
  assert.match(s.pending.text, /出關的時候/);
  const n = toAfter(s);
  assert.equal(n.ring, 'drawn', 'nobody broke it');
  assert.match(s.pending.text, /消息是從望潮城傳出來的/);
  finish(s);
  assert.ok(N.seaNightDone(s));
  assert.ok(s.flags.sea_night_done);
  assert.equal(N.tonight(s), N.BLOOD, 'and the night of the brush is 1.3\'s again');
  assert.equal(repOf(s, 'sea'), 0, 'kept out of it: nothing more');
  assert.equal(s.player.items.qintian_jinpai, 1);
});

test('with the city: 潮娘, 燈叟 and its 散修 at your side, 星衛 and 朱墨傀 at you; as the watch runs out the great 朱墨傀 gathers at the city\'s east corner — bring it down and the ring breaks: the gold plate taken back, the court\'s standing down, the city\'s up', () => {
  const s = onTheNight(answered(913, 'city'));
  assert.equal(N.placeOf(s, N.SEA), 'wangchao');
  dusk(s);
  assert.equal(N.tonight(s), N.SEA);
  assert.match(s.pending.text, /一道紅線/);
  assert.match(s.pending.text, /衛長庚/);
  assert.deepEqual(s.pending.choices.filter((c) => !c.disabled).map((c) => c.text), ['站到城那一邊去，守城東那一角。', '接過筆，替欽天監畫。', '不動手。']);
  pickText(s, '站到城那一邊');
  onward(s);
  assert.equal(N.nightOf(s).phase, 1);
  assert.equal(N.nightOf(s).took, 'city');
  assert.match(A.seclusionBlocker(s) || '', /血月當空/);
  play(s, 2, stand);
  assert.equal(C.nightFight(s)?.name, '一更');
  assert.match(C.bossOf(s)?.name || '', /朱墨的圈/);
  const allies = C.combatOf(s).beasts.filter((b) => b.side === 'ally' && b.def.nightAlly);
  assert.deepEqual(allies.map((a) => a.helper).sort(), ['chao_niang', 'deng_sou', 'sx1', 'sx2']);
  const kinds = new Set();
  play(s, 20, (x) => {
    for (const b of C.combatOf(x).beasts) if (b.def.nightPack) kinds.add(b.kind);
    return stand(x);
  });
  assert.ok(kinds.has('xingwei'), `欽天監's 星衛 (${[...kinds]})`);
  const big = standWatch(s, { knot: true });
  assert.ok(big, 'the knot gathered');
  assert.equal(big.name, '大朱墨傀');
  assert.equal(big.kind, 'zhumo_big');
  assert.ok(Math.hypot(big.x - N.RING_CORNER[0], big.y - N.RING_CORNER[1]) < 200, 'at the east corner');
  assert.ok(N.nightOf(s).knotDown, 'brought down');
  const n = toAfter(s);
  assert.equal(n.ring, 'broken');
  assert.match(s.pending.text, /這一回，是你替我擱的筆/);
  assert.match(s.pending.text, /一個穿灰布衣裳的女人/, 'not met: her name is not given away');
  finish(s);
  assert.ok(!s.player.items.qintian_jinpai, 'the gold plate, taken back');
  assert.ok(s.flags.court_token_revoked && s.flags.sn_ring_broken);
  assert.equal(repOf(s, 'tianyan'), -40);
  assert.equal(repOf(s, 'sea'), 40);
  assert.equal(s.vars.wangchao_ink_until ?? null, null, 'no ring: the ink holds nowhere');
  assert.ok(pageAtSea(s), 'in the city is at sea, as before');
  // its story
  const story = storiesOf(s).find((x) => x.id === 'wh_seanight');
  assert.ok(story?.done);
  assert.deepEqual(story.steps.map((x) => x.label), ['欽天監的信：把望潮城那一頁補回去', '月亮紅在海上', '站在望潮城那一邊', '城東那一角：打倒大朱墨傀，圈斷了', '天亮']);
  assert.match(story.end, /圈斷了/);
});

test('with the city, and the knot not brought down: the ring closes all the same — the gold plate taken back, and the city thinks a little better of you', () => {
  const s = onTheNight(answered(914, 'city'));
  dusk(s);
  pickText(s, '站到城那一邊');
  onward(s);
  standWatch(s, { knot: false });
  const n = toAfter(s);
  assert.equal(n.ring, 'drawn');
  assert.ok(!n.knotDown);
  finish(s);
  assert.ok(s.flags.court_token_revoked);
  assert.equal(repOf(s, 'tianyan'), -40);
  assert.equal(repOf(s, 'sea'), 15);
  assert.ok(s.vars.wangchao_ink_until > s.day);
});

test('for the court: the city\'s 散修 come at you; held, the court\'s reward (周天星盤), ink on your page — and the city will not forgive it: nobody talks, 潮娘 turns away, the arena is shut and the shops a tenth dearer; drawn, for a year one in the city is not hiding on the sea; then the sea washes it off', () => {
  const s = onTheNight(answered(915, 'court'));
  // (the page open, as it will be by then)
  s.flags.page_first = true;
  openPage(s);
  const ink0 = pageOf(s).ink;
  s.flags.chaoniang_met = true;
  s.npcs.chao_niang.met = true;
  dusk(s);
  assert.match(s.pending.text, /客卿，監正等你/);
  pickText(s, '替欽天監畫');
  onward(s);
  play(s, 2, stand);
  const allies = C.combatOf(s).beasts.filter((b) => b.side === 'ally' && b.def.nightAlly);
  assert.deepEqual(allies.map((a) => a.helper).sort(), ['xw1', 'xw2'], '星衛 at your side');
  const kinds = new Set();
  play(s, 20, (x) => {
    for (const b of C.combatOf(x).beasts) if (b.def.nightPack) kinds.add(b.kind);
    return stand(x);
  });
  assert.ok(!kinds.has('xingwei') && [...kinds].some((k) => ['swordsman', 'cultivator'].includes(k)), `the city's 散修 (${[...kinds]})`);
  const big = standWatch(s);
  assert.equal(big, undefined, 'no knot, drawing it');
  assert.ok(N.nightOf(s).held[1]);
  const ls0 = s.player.ls;
  const n = toAfter(s);
  assert.equal(n.ring, 'drawn');
  assert.ok(n.dead >= 2, 'those who came at you, and did not get up');
  assert.match(s.pending.text, /周天星盤/);
  finish(s);
  assert.equal(s.player.items.xingpan, 1);
  assert.equal(ITEMS.xingpan.slot, 'relic');
  assert.equal(s.player.ls, ls0 + 2000);
  assert.equal(pageOf(s).ink, ink0 + 2, '墨 +2');
  assert.equal(repOf(s, 'tianyan'), 30);
  assert.ok(repOf(s, 'sea') <= -40);
  assert.ok(seaShuns(s));
  assert.equal(s.player.items.qintian_jinpai, 1, 'still the court\'s 客卿');
  // nobody talks: the tavern, 孤嶼; 潮娘 turns away; the arena is shut; the shops a tenth dearer
  assert.equal(pickEvent(s, 'inquire', 'wangchao'), 'sn_shunned');
  assert.equal(pickEvent(s, 'inquire', 'guyu'), 'sn_shunned');
  assert.equal(pickEvent(s, 'visit', 'wangchao', { npc: 'chao_niang' }), 'chaoniang_cold');
  goToPoi(s, 'wh_guild');
  resolvePending(s);
  E.interact(s, { kind: 'poi', id: 'wh_guild' });
  assert.equal(s.pending?.id, 'wh_guild');
  assert.match(s.pending.text, /也不給替欽天監畫圈的人上/);
  assert.deepEqual(s.pending.choices.filter((c) => !c.disabled).map((c) => c.text), ['看完了。'], 'the arena shut');
  finish(s);
  const share = SHOPS.wangchao.share(s);
  s.rep.sea = 0;
  assert.ok(Math.abs(share / SHOPS.wangchao.share(s) - 1.1) < 1e-9, 'a tenth dearer');
  assert.notEqual(pickEvent(s, 'inquire', 'wangchao'), 'sn_shunned');
  s.rep.sea = -60;
  // drawn: for a year the ink holds in the city (in it is not at sea; at the port it is)
  assert.ok(N.ringHolds(s));
  assert.ok(!pageAtSea(s), 'in the city: not hiding on the sea');
  goTo(s, 'wangchao_port');
  resolvePending(s);
  assert.ok(pageAtSea(s), 'at the port: at sea');
  // a year on, the sea has washed it off — and the city's grudge some way out with it
  waitUntil(s, s.vars.wangchao_ink_until + 1);
  resolvePending(s);
  goTo(s, 'wangchao');
  resolvePending(s);
  assert.ok(s.flags.sn_ring_gone);
  assert.ok(!N.ringHolds(s));
  assert.ok(pageAtSea(s));
  assert.equal(repOf(s, 'sea'), -35);
  assert.ok(seaShuns(s), 'not forgiven all at once');
});

test('the court\'s pen taken, and the watch not held: the city\'s grudge, and no reward', () => {
  const s = onTheNight(answered(916, 'court'));
  dusk(s);
  pickText(s, '替欽天監畫');
  onward(s);
  play(s, 5, stand);
  // out of the city, a few seconds past its edge
  const F = N.SEA_PLACES.wangchao;
  E.placeAt(s, F.at[0] - 1200, F.at[1] + 300);
  play(s, 10, () => null, (x) => !!x.pending);
  assert.equal(s.pending?.id, 'sn_fled');
  finish(s);
  const n = s.vars.seaNight;
  assert.ok(n.done && n.fled && !n.held[1]);
  assert.equal(n.ring, 'drawn');
  assert.ok(!s.player.items.xingpan);
  assert.equal(repOf(s, 'sea'), -40);
  assert.equal(repOf(s, 'tianyan'), 10);
});

test('keep out of it in the city: the ring is drawn, and nothing else comes of it; come in from the sea, an hour; come after the watch, all there is is to wait for dawn', () => {
  const s = onTheNight(answered(917, 'court'));
  dusk(s);
  pickText(s, '不動手');
  onward(s);
  const n = toAfter(s);
  assert.equal(n.ring, 'drawn');
  assert.equal(s.vars.seaPath, 'aside', 'what you did, not what you said');
  assert.match(s.pending.text, /你沒有動手/);
  finish(s);
  assert.equal(repOf(s, 'sea'), 0);
  assert.equal(repOf(s, 'tianyan'), 0);
  // out on the sea: run back to the city (an hour), and choose there
  const t = onTheNight(answered(918, 'aside'), 'yantian');
  assert.equal(N.placeOf(t, N.SEA), 'sea');
  dusk(t);
  assert.match(t.pending.text, /望潮城的方向/);
  assert.deepEqual(t.pending.choices.filter((c) => !c.disabled).map((c) => c.text), ['趕回望潮城。', '看著，直到天亮。']);
  pickText(t, '趕回望潮城');
  onward(t);
  assert.equal(t.pending?.id, 'sn_rise');
  assert.equal(N.nightOf(t).place, 'wangchao');
  assert.ok(N.nightOf(t).late);
  pickText(t, '站到城那一邊');
  onward(t);
  assert.equal(N.nightOf(t).phase, 1);
  play(t, 1, stand);
  assert.ok(C.nightFight(t), 'fought in the city');
  assert.ok(Math.hypot(t.world.x - N.SEA_PLACES.wangchao.at[0], t.world.y - N.SEA_PLACES.wangchao.at[1]) < 300);
  // in the city after the watch is over: wait for dawn
  const u = onTheNight(answered(919, 'city'));
  u.tod = 22.5;
  play(u, 1, () => null, (x) => !!x.pending);
  assert.equal(u.pending?.id, 'sn_rise');
  assert.match(u.pending.text, /已經合上了/);
  assert.deepEqual(u.pending.choices.filter((c) => !c.disabled).map((c) => c.text), ['等天亮。']);
  finish(u);
  assert.equal(u.vars.seaNight.ring, 'drawn');
});

test('anywhere else, all there is to do is watch; slept through, you hear of it at dawn', () => {
  // in 東荒 (the letter come there, not at sea)
  const s = afterBlood(920, { finger_court: true });
  const due = s.sched.find((x) => x.ev === 'sn_letter')?.due ?? s.day + N.SEA_LETTER_AFTER;
  waitUntil(s, due);
  until(s, 'sn_letter');
  pickText(s, '不回信');
  finish(s);
  onTheNight(s, null);
  assert.equal(N.placeOf(s, N.SEA), 'away');
  dusk(s);
  assert.match(s.pending.text, /海的那一邊/);
  assert.deepEqual(s.pending.choices.filter((c) => !c.disabled).map((c) => c.text), ['看著，直到天亮。']);
  finish(s);
  assert.ok(N.seaNightDone(s));
  assert.equal(s.vars.seaNight.place, 'away');
  // slept through it, at sea
  const t = onTheNight(answered(921, 'city'));
  t.tod = 17;
  E.rest(t, 'dawn');
  play(t, 1, () => null, (x) => !!x.pending);
  assert.equal(t.pending?.id, 'sn_dawn');
  assert.match(t.pending.text, /你醒過來的時候/);
  assert.equal(t.vars.seaNight.place, 'slept');
  finish(t);
  assert.equal(t.vars.seaNight.ring, 'drawn');
  assert.ok(t.player.items.qintian_jinpai, 'said yes and never came: nothing taken back');
});

test('closed in the middle of the watch, it begins again; and 墨到 6, the brush finds you that night — every other stroke comes down where you stand', () => {
  const s = onTheNight(answered(922, 'city'));
  dusk(s);
  pickText(s, '站到城那一邊');
  onward(s);
  play(s, 10, stand);
  const back = parseSave(serialize(s));
  assert.ok(back);
  assert.equal(back.vars.seaNight.phase, 1);
  assert.equal(C.nightFight(back), null, 'nothing of the fight is saved');
  play(back, 1, stand);
  assert.equal(C.nightFight(back)?.phase, 1, 'the watch begins again');
  // 墨到 6
  const t = onTheNight(answered(923, 'city'));
  t.flags.page_ink6 = true;
  dusk(t);
  pickText(t, '站到城那一邊');
  onward(t);
  const marks = [];
  play(t, 60, (x) => {
    for (const k of C.strokesOf(x)) if (!marks.some((m) => m.id === k.id)) marks.push({ id: k.id, mark: k.mark, x: k.x, y: k.y, me: [x.world.x, x.world.y] });
    return stand(x);
  }, () => marks.length >= 4 || !!t.pending);
  assert.ok(marks.length >= 2, `strokes (${marks.length})`);
  const mine = marks.filter((m) => m.mark === 'you');
  assert.ok(mine.length >= 1, `one of them on you (${marks.map((m) => m.mark)})`);
  for (const m of mine) assert.ok(Math.hypot(m.x - m.me[0], m.y - m.me[1]) < 40, 'where you stood');
  // not 墨到 6: never on you
  const u = onTheNight(answered(924, 'city'));
  dusk(u);
  pickText(u, '站到城那一邊');
  onward(u);
  const theirs = [];
  play(u, 60, (x) => {
    for (const k of C.strokesOf(x)) if (!theirs.some((m) => m.id === k.id)) theirs.push(k.mark);
    return stand(x);
  }, () => theirs.length >= 4 || !!u.pending);
  assert.ok(theirs.length >= 2 && !theirs.includes('you'), `${theirs}`);
});

test('an old save (2.1) that had given the finger to the court gets the letter within the month; 1.3\'s night is still what the 名冊 and the dawn after it read', () => {
  const s = toSea(afterBlood(925, { finger_court: true }));
  const old = JSON.parse(serialize(s));
  old.sched = old.sched.filter((x) => !x.ev.startsWith('sn_'));
  delete old.flags.sn_letter;
  const back = migrate(old);
  const d0 = back.day;
  waitUntil(back, d0 + 30);
  until(back, 'sn_letter');
  assert.ok(back.day - d0 <= 32);
  finish(back);
  assert.ok(back.vars.seaNightDay > back.day);
  // the sea night over: 1.3's is the one read
  const blood = JSON.stringify(back.vars.night);
  onTheNight(back);
  dusk(back);
  pickText(back, '不動手');
  finish(back);
  assert.ok(N.seaNightDone(back));
  assert.equal(N.nightOf(back), back.vars.night);
  assert.ok(N.nightDone(back));
  assert.equal(JSON.stringify(back.vars.night), blood, '1.3\'s night untouched');
});
