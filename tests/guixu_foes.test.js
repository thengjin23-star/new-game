// (2.2 Q7) 歸墟一帶's other foes (docs/2.2擺渡人做法.md 六; content/foes.js, world/maps/guixu.js): 浮島's 走樹, that
// walk round the isle after the sun and burn the deeper for fire; 鯨落's 骨魚, in the water, and up out of it at one
// who flies low over it; 沉城's 沉甲, empty armor that, knocked apart, stands itself up again where it lay (and leaves
// nothing the second time). And the feats 2.2 adds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import * as AR from '../src/world/arts.js';
import { useMap } from '../src/world/atlas.js';
import { isSea, collides, nearestOpen } from '../src/world/terrain.js';
import { pools } from '../src/core/body.js';
import { power } from '../src/core/cultivation.js';
import { FOES } from '../src/content/foes.js';
import { BEAST_MOVES } from '../src/content/moves.js';
import { ITEMS } from '../src/content/items.js';
import { BEAST_NOTES } from '../src/content/codex.js';
import { FEATS, checkFeats } from '../src/world/feats.js';
import { GUIXU_PLACES, WALK_TREES } from '../src/world/maps/guixu.js';
import { fresh, resolvePending, finish } from './helpers.js';

const DT = 1 / 30;
const NEW = ['walk_tree', 'bone_fish', 'sunk_armor'];

/** Of a realm and stage, done with the second chapter, flown the long way over to 歸墟一帶 (system at 五級). */
function atGuixu(seed, realm = 4, stage = 0) {
  const s = fresh(seed);
  s.flags.opening_done = true;
  Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true });
  Object.assign(s.player, { realm, stage, hp: 9999 });
  s.world.cross = 'crane_sea';
  E.step(s, 0.05, null);
  finish(s);
  assert.equal(s.world.map, 'wuhai');
  s.sys.bound = true;
  s.sys.lv = 5;
  s.tod = 10;
  s.world.cross = 'wh_far';
  E.step(s, 0.05, null);
  finish(s);
  assert.equal(s.world.map, 'guixu');
  return s;
}

function play(s, secs, brain = () => null, done = () => false) {
  for (let k = 0; k < secs / DT; k++) {
    E.step(s, DT, brain(s));
    if (done(s)) return true;
  }
  return false;
}

/** Stand on open ground near (x, y). */
function standAt(s, x, y) {
  E.placeAt(s, ...nearestOpen(s, x, y, 6));
  resolvePending(s);
}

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

/** Hold it still, open, a long while (so a test is not at the mercy of what it would do next). */
const hold = (b) => Object.assign(b, { state: 'recover', st: 0, rec: 99 });
const said = (s, re) => E.takeFeed(s).some((f) => re.test(f.text));
/** The first day from `from` on in the given third of the month (0: its first ten days; 1: the next; 2: the last). */
const dayIn = (from, part) => {
  let d = from;
  while (Math.floor((d % 30) / 10) !== part) d++;
  return d;
};

test('the three are whole: their moves, what they leave, their page in the 圖鑑; and each stands where it can', () => {
  for (const id of NEW) {
    const K = FOES[id];
    assert.ok(K, id);
    for (const m of K.rt.moves) assert.ok(BEAST_MOVES[m], `${id}: ${m}`);
    for (const [p, item, n] of K.loot) assert.ok(ITEMS[item] && p > 0 && n > 0, `${id}: ${item}`);
    assert.ok(BEAST_NOTES[id], `${id} in the 圖鑑`);
  }
  assert.equal(FOES.walk_tree.el, '木');
  assert.ok(FOES.walk_tree.burns > 1, 'a tree burns');
  assert.ok(FOES.bone_fish.rt.sea, 'a fish keeps to the water');
  assert.ok(FOES.sunk_armor.rt.reform > 0, 'the armor stands up again');
  const s = atGuixu(7201);
  try {
    for (const def of GUIXU_PLACES.BEASTS) {
      const K = FOES[def.kind];
      assert.ok(K, def.id);
      if (K.rt.sea) assert.ok(isSea(def.x, def.y), `${def.id}: in the water`);
      else assert.ok(!collides(s, def.x, def.y, 14), `${def.id}: on its feet`);
    }
  } finally {
    useMap('donghuang');
  }
});

test('浮島\'s 走樹 walk after the sun: the east of the isle in the month\'s first ten days, the south the next, the west the last', () => {
  const s = atGuixu(7202);
  try {
    standAt(s, 1050, 1150);
    for (const part of [0, 1, 2, 0]) {
      s.day = dayIn(s.day + 1, part);
      const here = new Set(CB.beastsInWorld(s, 3000).filter((b) => b.kind === 'walk_tree').map((b) => b.def.id));
      assert.deepEqual([...here], [`walk_trees_${part}`], `day ${s.day}`);
    }
    // east, then south, then west: round the isle as the sun goes
    const [[ex], [, sy], [wx]] = WALK_TREES;
    assert.ok(ex > wx && sy > WALK_TREES[0][1], 'east → south → west');
  } finally {
    useMap('donghuang');
  }
});

test('a 走樹 burns: fire bites it the deeper, and you are told so the first time', () => {
  const s = atGuixu(7203);
  try {
    s.day = dayIn(s.day + 1, 0);
    const [tx, ty] = WALK_TREES[0];
    standAt(s, tx + 150, ty + 40);
    const tree = CB.beastsInWorld(s, 3000).find((b) => b.def.id === 'walk_trees_0');
    assert.ok(tree, 'out on its ground');
    before(s, tree, 60);
    hold(tree);
    E.takeFeed(s);
    // what burns on it: once as it is, once as if it were not wood
    const burnOnce = () => {
      const hp0 = tree.hp ?? null;
      tree.burn = { dps: 60, left: 0.4, tick: 0, el: null };
      hold(tree);
      play(s, 0.1);
      return hp0 === null ? null : hp0 - tree.hp;
    };
    burnOnce(); // (it is sized up the first time anything touches it)
    tree.hp = tree.maxHp;
    const burnt = burnOnce();
    assert.ok(said(s, /怕火/), 'told it fears fire');
    const K = tree.K;
    tree.K = { ...K, burns: 0 };
    tree.hp = tree.maxHp;
    const plain = burnOnce();
    tree.K = K;
    assert.ok(burnt > 0 && plain > 0);
    assert.ok(burnt >= plain * 1.4, `fire bites deeper (${burnt} against ${plain})`);
    // and no more telling after the first
    tree.hp = tree.maxHp;
    burnOnce();
    assert.ok(!said(s, /怕火/), 'once is enough');
  } finally {
    useMap('donghuang');
  }
});

test('骨魚: fly over 鯨落\'s water (over the sea, all flying is low) and now and then one leaps up and bites; away from it, none', () => {
  const s = atGuixu(7204);
  try {
    s.tod = 14;
    s.vars.sky = 'clear';
    s.flags.talang_learned = true;
    const at = [E.BONE_FISH.at[0] - 220, E.BONE_FISH.at[1] + 200];
    assert.ok(isSea(...at), 'their water');
    E.placeAt(s, ...at);
    finish(s);
    s.world.swim = { t: 0 };
    s.player.mp = undefined;
    s.player.hp = pools(s).cap;
    assert.ok(AR.castArt(s, 'talang'), 'up on the waves');
    assert.ok(s.world.fly);
    E.takeFeed(s);
    const hp0 = s.player.hp;
    const bit = () => s.vars.boneBit || 0;
    let n = 0;
    for (; n < (E.BONE_FISH.every[1] + 3) / 0.1 && !bit(); n++) {
      s.player.mp = pools(s).maxMp;
      E.step(s, 0.1, null);
      resolvePending(s);
    }
    assert.ok(bit() === 1, 'one leapt up');
    assert.ok(n * 0.1 >= E.BONE_FISH.every[0] - 0.5, `not at once (${(n * 0.1).toFixed(1)}s)`);
    assert.ok(s.player.hp < hp0, 'and bit');
    assert.ok(E.takeFeed(s).some((f) => f.kind === 'bad' && /骨頭的魚/.test(f.text)), 'you see what it was');
    assert.ok(!CB.inCombat(s), 'no fight: it is gone before you can turn');
    // far from 鯨落: the open sea west of it has none
    s.vars.boneBit = 0;
    const far = [3800, 900];
    assert.ok(isSea(...far) && Math.hypot(far[0] - E.BONE_FISH.at[0], far[1] - E.BONE_FISH.at[1]) > E.BONE_FISH.r);
    s.world.x = far[0];
    s.world.y = far[1];
    let k = 0;
    for (; k < (E.BONE_FISH.every[1] + 3) / 0.1 && s.world.fly; k++) {
      s.player.mp = pools(s).maxMp;
      E.step(s, 0.1, null);
      resolvePending(s);
    }
    assert.ok(k > E.BONE_FISH.every[1] / 0.1, 'still out on the waves the while');
    assert.equal(bit(), 0, 'none out there');
  } finally {
    useMap('donghuang');
  }
});

test('沉甲: knocked apart it lies there, a heap of plates, then the water stands it up again — and it leaves nothing the second time', () => {
  const s = atGuixu(7206, 5);
  try {
    const def = GUIXU_PLACES.BEASTS.find((d) => d.id === 'sunk_armor_b');
    // (the two on the way in to the wall: elsewhere for now — they would come too)
    s.world.mobs.sunk_armor_a = s.day + 99;
    standAt(s, def.x, def.y - 90);
    const armor = CB.beastsInWorld(s, 3000).find((b) => b.def.id === def.id);
    assert.ok(armor, 'there, by the houses');
    before(s, armor, 40);
    hold(armor);
    CB.strikeAt(s, armor.uid);
    play(s, 0.4);
    CB.stopStriking(s);
    assert.ok(armor.maxHp > 0, 'sized up');
    const items = () => JSON.stringify(s.player.items);
    // down the first time: what it leaves
    hold(armor);
    armor.hp = 1;
    CB.strikeAt(s, armor.uid);
    assert.ok(play(s, 2, () => null, () => armor.state === 'dead'), 'down');
    CB.stopStriking(s);
    const feed1 = E.takeFeed(s).map((f) => f.text);
    assert.ok(feed1.some((t) => t.includes('倒下了')), feed1.join(' / '));
    assert.ok(s.world.mobs[`${armor.uid}:spoils`] > s.day, 'what it leaves, left');
    assert.ok(!(s.world.mobs[armor.uid] > s.day), 'it does not go away');
    const left = items();
    // it lies there a while: a heap, not fading
    play(s, FOES.sunk_armor.rt.reform - 2);
    assert.equal(armor.state, 'dead');
    assert.ok(!(armor.fade > 0), 'a heap of plates, still there');
    assert.ok(CB.beastsInWorld(s, 3000).includes(armor), 'drawn where it lies');
    // then it stands up again, not whole
    assert.ok(play(s, 4, () => null, () => armor.state !== 'dead'), 'up again');
    assert.ok(armor.hp > 0 && armor.hp <= Math.round(armor.maxHp * 0.6), 'not whole');
    assert.ok(E.takeFeed(s).some((f) => f.text.includes('又站起來了')), 'you see it gather itself');
    // down again: nothing more off it
    hold(armor);
    armor.hp = 1;
    before(s, armor, 40);
    CB.strikeAt(s, armor.uid);
    assert.ok(play(s, 2, () => null, () => armor.state === 'dead'), 'down again');
    CB.stopStriking(s);
    assert.ok(E.takeFeed(s).some((f) => f.text.includes('又散成了一地甲片')));
    assert.equal(items(), left, 'nothing the second time');
    // the next day it leaves something again
    assert.equal(def.respawn, 1);
    assert.ok(play(s, FOES.sunk_armor.rt.reform + 2, () => null, () => armor.state !== 'dead'), 'up a third time');
    s.day += 1;
    hold(armor);
    armor.hp = 1;
    before(s, armor, 40);
    E.takeFeed(s);
    CB.strikeAt(s, armor.uid);
    assert.ok(play(s, 2, () => null, () => armor.state === 'dead'));
    CB.stopStriking(s);
    assert.ok(E.takeFeed(s).some((f) => f.text.includes('倒下了')), 'a new day: it leaves what it has');
    assert.ok(s.world.mobs[`${armor.uid}:spoils`] > s.day);
  } finally {
    useMap('donghuang');
  }
});

test('沉甲 has nothing in it to be afraid with: one far stronger comes near, and it stands up and comes at them all the same', () => {
  const s = atGuixu(7209, 5);
  try {
    s.world.mobs.sunk_armor_a = s.day + 99;
    const def = GUIXU_PLACES.BEASTS.find((d) => d.id === 'sunk_armor_b');
    assert.ok(power(s) >= def.power * 2.2, 'far stronger than it: anything else would run');
    standAt(s, def.x, def.y + 150);
    const armor = CB.beastsInWorld(s, 3000).find((b) => b.def.id === def.id);
    assert.ok(armor);
    const met = play(s, 6, () => null, () => CB.inCombat(s));
    assert.ok(met, 'it came at you');
    assert.notEqual(armor.state, 'flee');
  } finally {
    useMap('donghuang');
  }
});

test('2.2\'s feats: 海往下流, 沉城, 名字, 海上血月 — each on what it says', () => {
  const ids = ['guixu', 'chencheng', 'name', 'sea_night'];
  for (const id of ids) assert.ok(FEATS.find((f) => f.id === id), id);
  assert.equal(new Set(FEATS.map((f) => f.id)).size, FEATS.length, 'no two alike');
  const s = fresh(7207);
  checkFeats(s);
  assert.deepEqual(checkFeats(s).map((f) => f.id), []);
  assert.ok(!FEATS.find((f) => f.id === 'guixu').test(s));
  s.nodes.jingluo = { ...(s.nodes.jingluo || {}), visited: true };
  s.flags.cc_deep_seen = true;
  s.flags.dengsou_name_done = true;
  s.vars.seaNight = { done: true, place: 'wangchao' };
  const got = checkFeats(s).map((f) => f.id);
  for (const id of ['guixu', 'chencheng', 'name', 'sea_night']) assert.ok(got.includes(id), `${id} in ${got.join(',')}`);
  const t = fresh(7208);
  t.vars.seaNight = { done: true, place: 'sea' };
  checkFeats(t);
  assert.ok(!checkFeats(t).some((f) => f.id === 'sea_night'), 'not out on the sea');
});
