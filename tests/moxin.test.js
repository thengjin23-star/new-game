// 墨色的你, the whirl, and 洇墨 (2.3 Q3, docs/2.3歸墟做法.md 二、三; world/xu.js, world/combat.js, content/events/xu.js
// xd_end): at 墟底's deepest place, while your page has words and is not settled, you stand there in ink — holding
// what you hold, as strong as your page has ink, saying your page. Half gone, the water about it turns. Back at the
// boat you are out of its reach; brought down by it, the old man hooks you out; bring it down, and it lies there, ink.
// And on the slope down, the 洇墨: struck and not brought down, a blob of ink comes apart in two.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { useMap } from '../src/world/atlas.js';
import { choose, continueEvent } from '../src/core/events.js';
import { fightPower } from '../src/core/cultivation.js';
import { endPage } from '../src/world/page.js';
import { collides, nearestOpen, regionAt, regionIdAt } from '../src/world/terrain.js';
import { FOES } from '../src/content/foes.js';
import { BEAST_MOVES } from '../src/content/moves.js';
import { ITEMS } from '../src/content/items.js';
import { BEAST_NOTES, NOT_IN_BOOK } from '../src/content/codex.js';
import { XU_BOAT, XU_END, GUIXU_PLACES } from '../src/world/maps/guixu.js';
import { goDown, xuOf, inkSelfUp, inkSelfDown, inkSelfPower, inkSelfFight, inkWords, INK_SELF_TOP, SAFE_R, TETHER_R, WHIRL_R } from '../src/world/xu.js';
import { NODES } from '../src/world/map.js';
import { fresh, resolvePending, goToPoi } from './helpers.js';

const DT = 1 / 30;

/**
 * Down at 墟底 on his boat (boat: false — as if you had come down yourself), a 元嬰 with ink on the page; the 洇墨 on
 * the slope elsewhere for now unless wild (they would come too).
 */
function down(seed, { realm = 4, stage = 1, ink = 6, boat = true, wild = false } = {}) {
  const s = fresh(seed);
  s.flags.opening_done = true;
  Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true, blood_night_done: true, ferry_told: true, page_first: true });
  Object.assign(s.player, { realm, stage, weapon: 'qinggang_sword', injury: 0 });
  s.vars.page = { ink, lines: [], wake: false, marks: {} };
  s.vars.ferry = { clues: { pole: 100 }, told: 120 };
  s.sys.bound = true;
  s.sys.lv = 5;
  s.tod = 10;
  s.world.cross = goDown(s, 'crane_ferry');
  E.step(s, 0.05, null);
  resolvePending(s);
  assert.equal(regionAt(s, s.world.x, s.world.y), 'gx_xudi', 'down at 墟底');
  if (!boat) Object.assign(s.vars.xu, { boat: false, from: null });
  s.world.mobs ||= {};
  if (!wild) for (const id of ['yinmo_a', 'yinmo_b']) s.world.mobs[id] = s.day + 99;
  full(s);
  return s;
}

function full(s) {
  const me = CB.hero(s);
  me.hp = me.cap;
  me.mp = me.maxMp;
  return me;
}

/** Up to the deepest place: its card. */
function atEnd(s) {
  goToPoi(s, 'xd_end');
  resolvePending(s);
  for (let k = 0; k < 4 && s.pending?.id !== 'xd_end'; k++) {
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: 'xd_end' });
  }
  assert.equal(s.pending?.id, 'xd_end');
  return s.pending;
}

/** 「動手。」: the fight on, and it in front of you. */
function fight(s) {
  const c = s.pending.choices.find((x) => x.text.includes('動手'));
  assert.ok(c, 'it waits for you');
  choose(s, c.i);
  E.step(s, DT, null);
  const b = CB.combatOf(s).beasts.find((x) => x.kind === 'moxin');
  assert.ok(b && CB.inCombat(s), 'the fight is on');
  return b;
}

function play(s, secs, brain = () => null, done = () => false) {
  for (let k = 0; k < secs / DT; k++) {
    E.step(s, DT, brain(s));
    if (done(s)) return true;
  }
  return false;
}

/** Hold it still, open, a long while (so a test is not at the mercy of what it would do next). */
const hold = (b) => Object.assign(b, { state: 'recover', st: 0, rec: 99, moving: false, move: null });
const said = (s, re) => E.takeFeed(s).some((f) => re.test(f.text));
const toward = (s, [x, y]) => {
  const d = Math.hypot(x - s.world.x, y - s.world.y) || 1;
  return { x: (x - s.world.x) / d, y: (y - s.world.y) / d };
};

/** Put it right in front of you (d away), on open ground. */
function before(s, b, d = 40) {
  const w = s.world;
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const x = w.x + Math.cos(a) * d;
    const y = w.y + Math.sin(a) * d;
    if (!collides(s, x, y, 14)) return Object.assign(b, { x, y });
  }
  throw new Error('no room');
}

/** Strike it till a blow lands (then stop). */
function strikeOnce(s, b) {
  const f0 = b.flashT;
  CB.strikeAt(s, b.uid);
  const hit = play(s, 2, () => null, () => b.flashT !== f0 || b.state === 'dead');
  CB.stopStriking(s);
  assert.ok(hit, 'struck');
}

test('墨色的你 at the deepest place: you, in ink, holding what you hold, its 戰力 what the ink on your page makes it, saying your page; it does not leave the deepest place', () => {
  const s = down(7301, { ink: 9 });
  try {
    const card = atEnd(s);
    assert.equal(card.title, '墨色的你');
    assert.ok(card.text.includes(inkWords(s).cry), 'it says your page');
    assert.ok(inkSelfUp(s) && !inkSelfDown(s));
    assert.equal(inkSelfPower(s), Math.round(fightPower(s) * INK_SELF_TOP), 'at 墨 9, as strong as the 心魔 of 結嬰');
    const spec = inkSelfFight(s);
    assert.ok(spec.phantom && spec.mirror);
    assert.equal(spec.foes[0][2].tier, s.player.realm, 'of your own realm: no realm\'s weight either way');
    E.takeFeed(s);
    const b = fight(s);
    assert.ok(b.phantom, 'not a thing of flesh: it leaves nothing');
    assert.ok(b.weaponSet, 'holding what you hold');
    assert.equal(b.def.title, '墨色的你');
    assert.ok(b.K.boss);
    assert.deepEqual(b.R.tether, [XU_END[0], XU_END[1], TETHER_R]);
    assert.equal(CB.whirlOf(s), null, 'the water still, at first');
    assert.ok(said(s, /^墨色的你：/), 'it speaks as it comes');
    // stand off, out past where it may go (not so far as the boat): it comes no further out after you
    const [x, y] = nearestOpen(s, XU_BOAT[0] + SAFE_R + 70, XU_BOAT[1], 6);
    assert.ok(Math.hypot(x - XU_END[0], y - XU_END[1]) > TETHER_R + 30);
    E.placeAt(s, x, y);
    let far = 0;
    play(s, 10, (u) => {
      full(u);
      far = Math.max(far, Math.hypot(b.x - XU_END[0], b.y - XU_END[1]));
      return null;
    });
    assert.ok(CB.inCombat(s), 'still on: you are in its reach');
    assert.ok(far <= TETHER_R + 1, `no further out than its edge (${Math.round(far)})`);
  } finally {
    useMap('donghuang');
  }
});

test('half gone, the water about the deepest place turns: a ring on the ground first, then a pull toward the middle — slow enough to walk out against, none on one stepping aside or outside the ring; deep ink in the middle', () => {
  const s = down(7302, { ink: 6 });
  try {
    atEnd(s);
    const b = fight(s);
    const C = CB.combatOf(s);
    before(s, b, 40);
    hold(b);
    b.hp = Math.ceil(b.maxHp * 0.5) + 1;
    E.takeFeed(s);
    strikeOnce(s, b);
    const W = CB.whirlOf(s);
    assert.ok(W, 'turning');
    assert.deepEqual(W.at, XU_END);
    assert.equal(W.r, WHIRL_R);
    assert.equal(W.state, 'calm');
    assert.ok(said(s, /水轉起來了/), 'you are told');
    // (it held where it is, so only the water does anything)
    const keep = (u) => {
      hold(b);
      full(u);
      return null;
    };
    assert.ok(play(s, CB.WHIRL.first + 0.5, keep, () => W.state === 'warn'), 'a ring on the ground first');
    assert.ok(said(s, /走出圈外/), 'told how to keep out of it');
    // standing inside the ring as it begins to pull
    const inside = nearestOpen(s, XU_END[0] - 200, XU_END[1], 6);
    E.placeAt(s, ...inside);
    assert.ok(play(s, CB.WHIRL.warn + 0.5, keep, () => W.state === 'pull'), 'then the pull');
    assert.ok(C.pools.some((p) => p.kind === 'mo' && Math.hypot(p.x - XU_END[0], p.y - XU_END[1]) < 5), 'deep ink in the middle');
    const dist = () => Math.hypot(s.world.x - XU_END[0], s.world.y - XU_END[1]);
    let d0 = dist();
    let most = 0;
    play(s, 0.6, (u) => {
      const d = dist();
      most = Math.max(most, d0 - d);
      d0 = d;
      return keep(u);
    });
    const pulled = Math.hypot(inside[0] - XU_END[0], inside[1] - XU_END[1]) - dist();
    assert.ok(pulled > CB.WHIRL.speed * 0.6 * 0.6, `dragged toward the middle (${Math.round(pulled)})`);
    assert.ok(most <= CB.WHIRL.speed * DT + 0.5, 'no faster than it turns');
    // walking out against it, you get out
    const before0 = dist();
    play(s, 0.5, (u) => {
      keep(u);
      const t = toward(u, XU_END);
      return { x: -t.x, y: -t.y };
    });
    assert.ok(dist() > before0 + 40, 'you can walk out against it');
    // stepping aside: not dragged while you do (the step goes its whole way)
    E.placeAt(s, ...inside);
    C.me.cds.dash = 0;
    const away = toward(s, XU_END);
    const d1 = dist();
    CB.dashCmd(s, [-away.x, -away.y]);
    play(s, 0.24, keep);
    assert.ok(dist() - d1 > 105, `not dragged while stepping aside (${Math.round(dist() - d1)})`);
    // outside the ring: nothing
    const out = nearestOpen(s, XU_END[0] - WHIRL_R - 40, XU_END[1] - 20, 6);
    E.placeAt(s, ...out);
    const d2 = dist();
    play(s, 0.4, keep);
    assert.ok(Math.abs(dist() - d2) < 1, 'outside the ring, it does not reach you');
    // and still again after a while; then again
    assert.ok(play(s, CB.WHIRL.pull + 1, keep, () => W.state === 'calm'), 'still again');
    assert.ok(W.next - C.t >= CB.WHIRL.every[0] - 1.5, 'a while before it turns again');
    assert.ok(play(s, CB.WHIRL.every[1] + 1, keep, () => W.state === 'warn'), 'and again');
    assert.equal(W.n, 2);
  } finally {
    useMap('donghuang');
  }
});

test('back at the boat (or the water going up beside it), you are out of its reach: the fight is over, it goes back into the dark, the water stills — and the next time it is there again', () => {
  const s = down(7303, { ink: 6 });
  try {
    atEnd(s);
    const b = fight(s);
    // half gone (the water turning, its likenesses called up), then away to the boat
    before(s, b, 40);
    hold(b);
    b.hp = Math.ceil(b.maxHp * 0.5) + 1;
    strikeOnce(s, b);
    assert.ok(CB.whirlOf(s));
    const home = (u) => {
      full(u);
      return toward(u, XU_BOAT);
    };
    assert.ok(play(s, 12, home, (u) => !!u.pending?.result), 'away');
    assert.ok(Math.hypot(s.world.x - XU_BOAT[0], s.world.y - XU_BOAT[1]) <= SAFE_R + 5, 'at the boat');
    assert.match(s.pending.result.text, /跨了上去/);
    assert.ok(!CB.inCombat(s));
    assert.equal(CB.whirlOf(s), null, 'the water stills');
    assert.ok(['vanish', 'gone', 'vanished'].includes(b.state) || b.fade > 0 || !CB.combatOf(s).beasts.includes(b), `it goes back into the dark (${b.state})`);
    continueEvent(s);
    assert.ok(!s.dead && (s.player.injury || 0) === 0, 'nothing more to it than that');
    assert.ok(inkSelfUp(s) && xuOf(s).beat == null, 'not brought down: still there');
    const card = atEnd(s);
    assert.ok(card.choices.some((c) => c.text.includes('動手')), 'there again');
  } finally {
    useMap('donghuang');
  }
});

test('brought down by it, it does not kill you: 「你還不是我。」— hurt, and the old man hooks you out of the ink; on his boat up by the reef, or (come down yourself) set on the rim', () => {
  for (const boat of [true, false]) {
    const s = down(boat ? 7304 : 7305, { ink: 9, boat });
    try {
      atEnd(s);
      const b = fight(s);
      assert.ok(b);
      const fall = (u) => {
        CB.combatOf(u).me.hp = 1;
        return null;
      };
      assert.ok(play(s, 40, fall, (u) => !!u.pending?.result), 'brought down');
      const text = s.pending.result.text;
      assert.match(text, /你還不是我/);
      assert.match(text, /竹竿/);
      assert.ok(!s.dead, 'not dead');
      assert.equal(s.player.injury, 1, 'hurt');
      continueEvent(s);
      if (boat) {
        assert.equal(s.pending?.id, 'xu_reef', 'on his boat, up by the reef');
        resolvePending(s);
      } else {
        resolvePending(s);
        E.step(s, 0.05, null);
        assert.equal(s.world.map, 'guixu');
        assert.equal(regionAt(s, s.world.x, s.world.y), 'gx_rim', 'set on the rim');
      }
      assert.ok(xuOf(s).up != null, '歸墟 knows you');
      assert.ok(inkSelfUp(s), 'it is still there');
      assert.equal(CB.whirlOf(s), null);
    } finally {
      useMap('donghuang');
    }
  }
});

test('bring it down: it kneels, and melts — 「你會回來的。」; it lies there, ink, every time down till your page is settled, and no fight; once the page is settled, nothing there', () => {
  const s = down(7306, { ink: 3 });
  try {
    atEnd(s);
    const b = fight(s);
    before(s, b, 40);
    hold(b);
    b.hp = 1;
    strikeOnce(s, b);
    assert.ok(play(s, 4, () => null, (u) => !!u.pending?.result), 'down');
    const text = s.pending.result.text;
    assert.match(text, /你會回來的/);
    assert.match(text, /系統說/);
    assert.equal(xuOf(s).beat, s.day);
    assert.equal(xuOf(s).beats, 1);
    assert.ok(E.takeFeed(s).some((f) => f.text.includes('膝蓋化開了')), 'it kneels, ink');
    continueEvent(s);
    assert.equal(CB.whirlOf(s), null);
    assert.ok(inkSelfDown(s) && !inkSelfUp(s));
    // up the slope and back down to it
    goToPoi(s, 'xd_water');
    resolvePending(s);
    const card = atEnd(s);
    assert.equal(card.title, '水流盡的地方');
    assert.match(card.text, /地上那一灘墨還在/);
    assert.ok(!card.choices.some((c) => c.text.includes('動手')), 'no fight');
    resolvePending(s);
    // settled: nothing there any more
    endPage(s, 'keep');
    goToPoi(s, 'xd_water');
    resolvePending(s);
    const after = atEnd(s);
    assert.ok(!inkSelfDown(s) && !inkSelfUp(s));
    assert.ok(!after.choices.some((c) => c.text.includes('動手')));
  } finally {
    useMap('donghuang');
  }
});

test('what it says is your page: the lines you went along with (not those turned down), the voice\'s gifts, the finger at your wrist; none gone along with, still your name on it', () => {
  const s = fresh(7307);
  s.flags.page_first = true;
  s.vars.page = { ink: 4, lines: [], wake: false, marks: {} };
  let w = inkWords(s);
  assert.match(w.cry, /一行也沒有照著走/);
  assert.match(w.at, /還是有字/);
  assert.match(w.last, /我才是你該成為的樣子/);
  s.vars.page.lines = [
    { id: 'manual', how: 'follow' },
    { id: 'rival', how: 'refuse' },
  ];
  s.flags.finger_taken = true;
  w = inkWords(s);
  assert.match(w.cry, /那部功法/);
  assert.match(w.at, /手指/);
  assert.ok(!/宿敵/.test(w.cry + w.at), 'not a line you turned down');
  s.flags.finger_thrown = true;
  w = inkWords(s);
  assert.ok(!/手指/.test(w.cry + w.at), 'thrown away: not at your wrist');
  assert.match(w.at, /不照著走/);
  for (const t of [w.cry, w.at, w.last]) assert.ok(t.startsWith('墨色的你：'));
  // what it says half gone, and a quarter: its marks
  const P = inkSelfFight(s).rt.phases;
  assert.equal(P[0].line, w.at);
  assert.ok(P[0].whirl);
  assert.equal(P[1].line, w.last);
  assert.ok(P[1].enrage);
});

test('洇墨: struck and not brought down, it comes apart in two, flung apart — each half of what it had, smaller, quicker; twice over, no more, nor when a blow leaves it near done; water washes it out', () => {
  const s = down(7308, { wild: true });
  try {
    const def = GUIXU_PLACES.BEASTS.find((d) => d.id === 'yinmo_b');
    assert.equal(regionIdAt(def.x, def.y), 'gx_xudi', 'on the slope down');
    s.world.mobs.yinmo_a = s.day + 99;
    E.placeAt(s, ...nearestOpen(s, def.x - 90, def.y, 6));
    resolvePending(s);
    const blob = CB.beastsInWorld(s, 3000).find((b) => b.def.id === 'yinmo_b');
    assert.ok(blob, 'there');
    const C = CB.combatOf(s);
    const inks = () => C.beasts.filter((b) => b.kind === 'yinmo' && b.hp > 0 && !['dead', 'vanish', 'flee'].includes(b.state));
    before(s, blob, 40);
    hold(blob);
    E.takeFeed(s);
    strikeOnce(s, blob);
    let all = inks();
    assert.equal(all.length, 2, 'two of it');
    const half = all.find((b) => b !== blob);
    assert.ok(half.summon && half.master === half, 'the other half: in the fight with it, gone with it');
    assert.equal(blob.gen, 1);
    assert.equal(half.gen, 1);
    assert.ok(Math.abs(blob.hp - half.hp) <= 1, 'half of what it had each');
    assert.equal(half.maxHp, blob.maxHp);
    assert.ok(half.speed > FOES.yinmo.rt.speed * 0.9 * 1.05, 'quicker');
    assert.ok(said(s, /裂開/), 'you see it come apart');
    play(s, 0.4, (u) => {
      hold(blob);
      hold(half);
      full(u);
      return null;
    });
    assert.ok(Math.hypot(blob.x - half.x, blob.y - half.y) > 50, 'flung apart, not in a heap');
    // again: a half comes apart in two
    hold(half);
    half.hp = half.maxHp;
    before(s, half, 40);
    hold(blob);
    blob.x += 400;
    strikeOnce(s, half);
    all = inks();
    assert.equal(all.length, 3);
    const small = all.find((b) => b.gen === 2 && b !== half);
    assert.ok(small && half.gen === 2);
    // twice over: no more
    for (const b of all) hold(b);
    small.hp = small.maxHp;
    before(s, small, 40);
    for (const b of all) if (b !== small) b.x += 500;
    strikeOnce(s, small);
    assert.equal(inks().length, 3, 'no more than twice over');
    // a blow that leaves it near done: it does not come apart
    blob.x = s.world.x + 40;
    blob.y = s.world.y;
    hold(blob);
    blob.hp = Math.floor(blob.maxHp * 0.2);
    small.x += 500;
    strikeOnce(s, blob);
    assert.equal(inks().length, blob.hp > 0 ? 3 : 2, 'near done: no more of it');
    // water washes it out
    const target = inks().find((b) => b.hp > 0);
    hold(target);
    const soak = (el) => {
      target.hp = target.maxHp;
      target.burn = { dps: 80, left: 0.4, tick: 0, el };
      hold(target);
      play(s, 0.3, (u) => {
        full(u);
        return null;
      });
      return target.maxHp - target.hp;
    };
    const plain = soak(null);
    const wet = soak('水');
    assert.ok(plain > 0 && wet >= plain * 1.4, `water bites the deeper (${wet} against ${plain})`);
    assert.equal(inks().length, all.length - (blob.hp > 0 ? 0 : 1), 'what burns on it does not split it');
  } finally {
    useMap('donghuang');
  }
});

test('洇墨\'s touch stains you: 靈力 does not come back while the ink is on you, and comes back once it wears off; run from them, and the one that came apart is one again', () => {
  const s = down(7309, { wild: true });
  try {
    const def = GUIXU_PLACES.BEASTS.find((d) => d.id === 'yinmo_b');
    s.world.mobs.yinmo_a = s.day + 99;
    E.placeAt(s, ...nearestOpen(s, def.x - 90, def.y, 6));
    resolvePending(s);
    const blob = CB.beastsInWorld(s, 3000).find((b) => b.def.id === 'yinmo_b');
    const C = CB.combatOf(s);
    before(s, blob, 30);
    hold(blob);
    strikeOnce(s, blob);
    assert.equal(blob.gen, 1);
    const half = C.beasts.find((b) => b.kind === 'yinmo' && b !== blob && b.hp > 0);
    hold(half);
    half.x += 300;
    // its touch, at you
    const me = full(s);
    const d = Math.hypot(s.world.x - blob.x, s.world.y - blob.y) || 1;
    Object.assign(blob, { state: 'windup', st: 0, move: 'yinmo_touch', wind: 0.1, moving: false, aim: [(s.world.x - blob.x) / d, (s.world.y - blob.y) / d], from: [blob.x, blob.y], combo: 0, kb: null });
    E.takeFeed(s);
    assert.ok(play(s, 1.5, () => null, () => me.stain > 0), 'stained');
    assert.ok(said(s, /擦不掉/), 'you are told what it does');
    hold(blob);
    hold(half);
    me.mp = Math.round(me.maxMp * 0.5);
    const mp0 = me.mp;
    play(s, 1, (u) => {
      hold(blob);
      hold(half);
      return null;
    });
    assert.ok(me.mp <= mp0, '靈力 does not come back');
    assert.ok(play(s, BEAST_MOVES.yinmo_touch.stain + 1, (u) => {
      hold(blob);
      hold(half);
      return null;
    }, () => !(me.stain > 0)), 'it wears off');
    const mp1 = me.mp;
    play(s, 1, (u) => {
      hold(blob);
      hold(half);
      return null;
    });
    assert.ok(me.mp > mp1, 'and 靈力 comes back');
    // (墟底 is walled in: no outrunning them there) up out of it, away from them — and the one that came apart is
    // one again, the other half gone
    for (const b of [blob, half]) Object.assign(b, { state: 'chase', st: 0, rec: 0 });
    E.placeAt(s, ...NODES.gx_rim.at);
    assert.ok(play(s, 8, (u) => void full(u), (u) => !(blob.gen > 0) && !CB.inCombat(u)), 'one again, and out of the fight');
    play(s, 1);
    assert.ok(!half.aggro && half.state !== 'chase', 'the other half gone');
    // (whole again — sized afresh when it next comes at you: struck, it comes apart from the first again, each half
    // as big as the first halves were)
    E.placeAt(s, ...nearestOpen(s, blob.x - 60, blob.y, 6));
    hold(blob);
    strikeOnce(s, blob);
    assert.equal(blob.gen, 1, 'whole again: it comes apart from the first');
    assert.ok(Math.abs(blob.maxHp - half.maxHp) <= 1, `each half as big as before (${blob.maxHp} against ${half.maxHp})`);
    assert.ok(!half.aggro && half.state !== 'chase', 'the other half gone');
  } finally {
    useMap('donghuang');
  }
});

test('the new ones are whole: their moves, what 洇墨 leaves and its page in the 圖鑑; 墨色的你 no beast for the 圖鑑; each 洇墨 on open ground in 墟底', () => {
  for (const id of ['moxin', 'moxin_shade', 'yinmo']) {
    const K = FOES[id];
    assert.ok(K, id);
    for (const m of K.rt.moves) assert.ok(BEAST_MOVES[m], `${id}: ${m}`);
    for (const ph of K.rt.phases || []) for (const m of ph.moves || []) assert.ok(BEAST_MOVES[m], `${id}: ${m}`);
  }
  for (const ph of inkSelfFight(fresh(7310)).rt.phases) for (const m of ph.moves || []) assert.ok(BEAST_MOVES[m], m);
  assert.ok(FOES.moxin.boss);
  assert.ok(NOT_IN_BOOK.has('moxin') && NOT_IN_BOOK.has('moxin_shade'), 'you, in ink: not a beast');
  assert.ok(BEAST_NOTES.yinmo, '洇墨 in the 圖鑑');
  assert.ok(FOES.yinmo.wash > 1, 'water washes it out');
  assert.ok(FOES.yinmo.rt.split >= 2);
  assert.ok(FOES.yinmo.loot.some(([p, item]) => item === 'xumo' && p > 0));
  assert.ok(ITEMS.xumo && ITEMS.xumo.sell > 0);
  assert.ok(BEAST_MOVES.yinmo_touch.stain > 0 && BEAST_MOVES.yinmo_leap.stain > 0);
  const s = down(7311);
  try {
    const ink = GUIXU_PLACES.BEASTS.filter((d) => d.kind === 'yinmo');
    assert.ok(ink.length >= 2);
    for (const d of ink) {
      assert.equal(regionIdAt(d.x, d.y), 'gx_xudi', d.id);
      assert.ok(!collides(s, d.x, d.y, 14), `${d.id} on open ground`);
      assert.ok(Math.hypot(d.x - XU_BOAT[0], d.y - XU_BOAT[1]) > 180, `${d.id}: not on top of the boat`);
    }
  } finally {
    useMap('donghuang');
  }
});
