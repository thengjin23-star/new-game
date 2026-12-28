// (3.0.3) The figures in the round (gl/figure.js), and what plays about them in a fight (gl/spells.js), worked out as they
// are for a frame, without a graphics card to paint them: every beast can be shaped and stands as high as it is said to;
// every foe can be posed in every state, every blow, yours and theirs, followed to its end; everyone has a body.
// In 3.0.1 a wayfarer no body had been made for stopped the whole world.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { useMap } from '../src/world/atlas.js';
import { FOES } from '../src/content/foes.js';
import { BEAST_MOVES, MOVES } from '../src/content/moves.js';
import { ITEMS } from '../src/content/items.js';
import { LOOKS, FOLK_LOOKS } from '../src/art/figures.js';
import { SCENE_LOOKS, lookOf } from '../src/art/scenery.js';
import { SPECIES, shapeBeast } from '../src/art/gl/beasts.js';
import { shapeBody } from '../src/art/gl/body.js';
import { hollows } from '../src/art/gl/hollows.js';
import { fresh, resolvePending } from './helpers.js';
import { withCanvas } from './canvas.js';
import { DT, stage } from './stage.js';

after(() => useMap('donghuang'));

function out(seed = 5) {
  const s = fresh(seed);
  Object.assign(s.player, { realm: 4, stage: 1, injury: 0 });
  s.tod = 12;
  resolvePending(s);
  return s;
}

const sound = (geo, name) => {
  const p = geo.attributes.position.array;
  let [lo, hi] = [Infinity, -Infinity];
  for (let i = 0; i < p.length; i++) {
    if (!Number.isFinite(p[i])) assert.fail(`${name}: a point that is nowhere`);
    if (i % 3 === 1) {
      lo = Math.min(lo, p[i]);
      hi = Math.max(hi, p[i]);
    }
  }
  return [lo, hi];
};

test('every beast can be shaped, and none of it stands up through the name written over it', () => {
  for (const [id, S] of Object.entries(SPECIES)) {
    const { clay, frame } = shapeBeast(S);
    const geo = clay.done();
    const [, hi] = sound(geo, id);
    const most = geo.index.count / 3;
    assert.ok(most > 60 && most < 14000, `${id}: ${most} triangles`);
    // (a snake is shaped lying out straight: its head goes up as it rears)
    assert.ok(hi <= S.top + 6, `${id}: ${hi.toFixed(1)} high, its name at ${S.top}`);
    for (const a of frame.auras || []) for (const v of a.p) assert.ok(Number.isFinite(v), `${id}: where its ${a.kind || 'aura'} sits`);
  }
  // (two clouds and a book in the sky have none; people have bodies of their own)
  const flat = Object.keys(FOES).filter((k) => !SPECIES[k] && !CB_person(k));
  assert.deepEqual(flat.sort(), ['jieyun', 'mingbu', 'tianlei']);
});

/** Whether a kind of foe is a person. */
function CB_person(kind) {
  const s = CB_person.s || (CB_person.s = out(3));
  CB.combatOf(s).beasts = [];
  return !!CB.setDown(s, kind, s.world.x + 60, s.world.y).R.person;
}

test('everyone has a body: the people with names, those on the street, those who stand in a scene', () => {
  const looks = [...Object.entries(LOOKS), ...Object.entries(FOLK_LOOKS), ...Object.keys(SCENE_LOOKS).map((id) => [id, lookOf(id)])];
  for (const [id, look] of looks) {
    if (!look) continue;
    const { clay } = shapeBody(look, {});
    const [lo, hi] = sound(clay.done(), id);
    assert.ok(lo > -4 && hi > 24 && hi < 72, `${id}: from ${lo.toFixed(1)} to ${hi.toFixed(1)}`);
  }
});

test('every foe can be posed in every state it can be in', () => withCanvas(() => {
  const STATES = ['idle', 'notice', 'chase', 'windup', 'leap', 'hop', 'recover', 'howl', 'roar', 'stun', 'flinch', 'hide', 'flee', 'return', 'yield', 'down', 'vanish', 'dead'];
  const s = out();
  const S = stage(s);
  for (const kind of Object.keys(FOES)) {
    const C = CB.combatOf(s);
    C.beasts = [];
    const b = CB.setDown(s, kind, s.world.x + 60, s.world.y - 10);
    const move = [].concat(b.R.moves || b.K.moves || 'bite').find((m) => BEAST_MOVES[m]) || 'bite';
    for (const state of STATES) for (const st of [0, 0.4, 1.3]) {
      Object.assign(b, { state, st, wind: 0.6, went: 30, len: 60, aim: [-0.8, 0.6], face: -1, move, enraged: st > 1, hitT: C.t - 0.05 });
      assert.doesNotThrow(() => S.frame(`${kind}, ${state}`), `${kind}, ${state} at ${st}`);
    }
  }
}));

/** One try: set up, let it run, and work out every frame of it. */
function follow(s, S, name, secs, begin) {
  const C = CB.combatOf(s);
  C.fx.length = C.shots.length = 0;
  C.pools.length = 0;
  C.beasts = [];
  const me = CB.hero(s, C);
  let b;
  for (let k = 0; k < secs / DT; k++) {
    if (!k) b = begin(C, me);
    me.hp = me.cap;
    me.mp = 1e4;
    b.hp = b.maxHp = 1e6;
    E.step(s, DT, null);
    s.pending = null;
    s.dead = null;
    assert.doesNotThrow(() => S.frame(`${name} at ${(k * DT).toFixed(2)}`), `${name} at ${(k * DT).toFixed(2)}`);
  }
}

test('every blow of theirs can be shown in the round, from the first of it to the last', () => withCanvas(() => {
  const s = out(7);
  const S = stage(s);
  const whose = {};
  for (const kind of Object.keys(FOES)) {
    CB.combatOf(s).beasts = [];
    const b = CB.setDown(s, kind, s.world.x + 60, s.world.y - 10);
    for (const m of [].concat(b.R.moves || [], b.K.moves || [], b.R.rage?.moves || [])) if (BEAST_MOVES[m]) whose[m] ||= kind;
  }
  for (const [id, M] of Object.entries(BEAST_MOVES)) {
    follow(s, S, id, (M.windup || 0.5) + 1.6, () => {
      const b = CB.setDown(s, whose[id] || 'wolf', s.world.x + 60, s.world.y - 10);
      const w = s.world;
      Object.assign(b, { aggro: true, state: 'windup', st: 0, move: id, wind: M.windup || 0.5, moving: false, aim: [-0.986, 0.164], zones: M.shape === 'zone' ? [[w.x, w.y], [w.x + 40, w.y + 10]] : null, len: Math.min(M.reach || M.range || 80, 200) });
      return b;
    });
  }
}));

test('every move of yours can be shown in the round, whatever is in your hand', () => withCanvas(() => {
  const s = out(9);
  const S = stage(s);
  const p = s.player;
  p.arts = [...new Set(Object.values(MOVES).flatMap((m) => m.learn || []))];
  p.attrs.gengu = 30;
  for (const [id, m] of Object.entries(MOVES)) {
    if (m.relic) (p.gear ||= {}).relic = m.relic;
    p.weapon = m.weapon?.[0] || 'qinggang_sword';
    const k = CB.movesOf(s).find((x) => x.id === id) || { id, ...m };
    follow(s, S, id, (k.cast || 0.1) + 2, (C, me) => {
      const b = CB.setDown(s, 'wolf', s.world.x + 60, s.world.y - 10);
      me.act = { kind: 'cast', id, k, t: 0, at: k.cast || 0.1, dur: (k.cast || 0.1) + 0.16, ux: 0.98, uy: -0.16, pt: [b.x, b.y], done: false };
      me.target = b.uid;
      return b;
    });
  }
  for (const weapon of [null, ...Object.keys(ITEMS).filter((id) => ITEMS[id].kind === 'weapon')]) {
    p.weapon = weapon;
    follow(s, S, `a blow with ${weapon || 'bare hands'}`, 1.2, (C, me) => {
      const b = CB.setDown(s, 'wolf', s.world.x + 40, s.world.y - 6);
      me.cds.strike = 0;
      CB.strikeAt(s, b.uid);
      return b;
    });
  }
}));

test('the hollows of a shape: open where nothing is near, dark in a corner', () => {
  // a floor with a wall on it: a point far out on the floor, and one at the wall's foot
  const pos = [];
  const idx = [];
  const nor = [];
  const quad = (a, b, c, d, n) => {
    const at = pos.length / 3;
    for (const p of [a, b, c, d]) {
      pos.push(...p);
      nor.push(...n.map((v) => v * 127), 0);
    }
    idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
  };
  const N = 12;
  for (let i = 0; i < N; i++) quad([-20, 0, i * 3], [20, 0, i * 3], [20, 0, i * 3 + 3], [-20, 0, i * 3 + 3], [0, 1, 0]);
  for (let i = 0; i < 6; i++) quad([-20, i * 3, 0], [20, i * 3, 0], [20, i * 3 + 3, 0], [-20, i * 3 + 3, 0], [0, 0, 1]);
  const all = pos.length / 3;
  // (points in the middle of the floor, to be asked about)
  quad([-0.5, 0, 0.6], [0.5, 0, 0.6], [0.5, 0, 1.6], [-0.5, 0, 1.6], [0, 1, 0]);
  quad([-0.5, 0, 30], [0.5, 0, 30], [0.5, 0, 31], [-0.5, 0, 31], [0, 1, 0]);
  const open = hollows(Float32Array.from(pos), idx, pos.length / 3, nor);
  const corner = open[all];
  const out_ = open[all + 4];
  assert.ok(out_ > 0.9, `far out: ${out_}`);
  assert.ok(corner < out_ - 0.2, `at the wall's foot: ${corner}`);
  for (const v of open) assert.ok(v >= 0 && v <= 1);
  assert.deepEqual([...hollows(new Float32Array(0), [], 0, [])], []);
});
