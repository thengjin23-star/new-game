// (3.0.3) Whatever a fight puts on the field can be drawn: every foe in every state it can be in, and every blow of theirs
// from the first of it to the last, by the painted means (the round ones need a graphics card: they are tried by hand).
// 劍靈's rain of swords could not be, from 1.1 to 3.0.1, and the whole world stopped when it came down.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { useMap } from '../src/world/atlas.js';
import { FOES } from '../src/content/foes.js';
import { BEAST_MOVES, MOVES } from '../src/content/moves.js';
import { ITEMS } from '../src/content/items.js';
import { LOOKS } from '../src/art/figures.js';
import { paintBeast, paintHero, drawGroundMarks, drawCombatOverlay } from '../src/art/combatfx.js';
import { fresh, resolvePending } from './helpers.js';
import { fakeContext, withCanvas } from './canvas.js';

after(() => useMap('donghuang'));

const DT = 1 / 20;

/** A foe of a kind beside you, who wants you. */
function facing(s, kind) {
  const C = CB.combatOf(s);
  CB.hero(s, C);
  return { C, b: CB.setDown(s, kind, s.world.x + 60, s.world.y - 10) };
}

/** Everything of the fight as it is now, on a canvas. */
function picture(s, C, t) {
  const g = fakeContext();
  drawGroundMarks(g, s, C, CB.kitOf(s), 1);
  drawCombatOverlay(g, (x, y, up = 0) => [x - s.world.x + 200, y - up - s.world.y + 150], 1, s, C, LOOKS.player, t, 'serif');
  for (const b of CB.beastsInWorld(s, 2000)) paintBeast(g, b, t, C.t);
  assert.equal(g.depth, 0, 'what is saved is restored');
}

/** A life of its own for each thing tried: at peace, sturdy, in the open. */
function out(seed = 5) {
  const s = fresh(seed);
  Object.assign(s.player, { realm: 4, stage: 1, injury: 0 });
  s.tod = 12;
  resolvePending(s);
  return s;
}

test('every foe can be painted in every state it can be in', () => withCanvas(() => {
  const STATES = ['idle', 'notice', 'chase', 'windup', 'leap', 'hop', 'recover', 'howl', 'roar', 'stun', 'flinch', 'hide', 'flee', 'return', 'yield', 'down', 'vanish', 'dead'];
  const s = out();
  for (const kind of Object.keys(FOES)) {
    const C = CB.combatOf(s);
    C.beasts = [];
    const { b } = facing(s, kind);
    const move = [].concat(b.R.moves || b.K.moves || 'bite').find((m) => BEAST_MOVES[m]) || 'bite';
    for (const state of STATES) for (const st of [0, 0.3, 1.2]) for (const enraged of [false, true]) {
      Object.assign(b, { state, st, wind: 0.6, went: 30, len: 60, aim: [-0.8, 0.6], face: -1, move, enraged, hitT: C.t - 0.05 });
      assert.doesNotThrow(() => paintBeast(fakeContext(), b, 3.3, C.t), `${kind}, ${state} at ${st}`);
    }
  }
}));

test('every blow of theirs can be drawn, from the gathering of it to the last of what it leaves', () => withCanvas(() => {
  for (const [id, M] of Object.entries(BEAST_MOVES)) {
    const s = out(7);
    const { C, b } = facing(s, 'wolf');
    const me = C.me;
    const w = s.world;
    me.hp = me.maxHp = me.cap = 1e6;
    b.hp = b.maxHp = 1e6;
    const d = Math.hypot(w.x - b.x, w.y - b.y) || 1;
    Object.assign(b, { aggro: true, state: 'windup', st: 0, move: id, wind: M.windup || 0.5, moving: false, aim: [(w.x - b.x) / d, (w.y - b.y) / d], zones: M.shape === 'zone' ? [[w.x, w.y], [w.x + 40, w.y + 10]] : null, len: Math.min(M.reach || M.range || 80, 200) });
    let seen = 0;
    for (let k = 0; k < ((M.windup || 0.5) + 1.4) / DT; k++) {
      E.step(s, DT, null);
      s.pending = null;
      s.dead = null;
      me.hp = 1e6;
      b.hp = 1e6;
      seen += C.fx.length + C.shots.length + (C.pools?.length || 0);
      assert.doesNotThrow(() => picture(s, C, k * DT), `${id} (${M.shape}, ${M.fx}) at ${(k * DT).toFixed(2)}`);
    }
    if (M.shape !== 'leap' && M.shape !== 'call' && M.shape !== 'blink' && M.shape !== 'burrow') assert.ok(seen > 0, `${id} is seen`);
  }
}));

test('every move of yours can be drawn, whatever is in your hand', () => withCanvas(() => {
  const s = out(9);
  const p = s.player;
  p.arts = [...new Set(Object.values(MOVES).flatMap((m) => m.learn || []))];
  p.attrs.gengu = 30;
  const C = CB.combatOf(s);
  const try_ = (name, act, secs) => {
    C.fx.length = C.shots.length = 0;
    C.pools.length = 0;
    C.beasts = [];
    const b = CB.setDown(s, 'wolf', s.world.x + 60, s.world.y - 10);
    const me = CB.hero(s, C);
    for (let k = 0; k < secs / DT; k++) {
      me.hp = me.cap;
      me.mp = 1e4;
      b.hp = b.maxHp = 1e6;
      if (!k) act(me, b);
      E.step(s, DT, null);
      s.pending = null;
      s.dead = null;
      assert.doesNotThrow(() => picture(s, C, k * DT), `${name} at ${(k * DT).toFixed(2)}`);
      assert.doesNotThrow(() => paintHero(fakeContext(), LOOKS.player, { act: me.act, dash: me.dash, flashT: me.flashT, face: 1, moving: false, weapon: p.weapon, ready: true, back: k % 2 === 0 }, k * DT, C.t), `you, at ${name}, ${(k * DT).toFixed(2)}`);
    }
  };
  for (const [id, m] of Object.entries(MOVES)) {
    if (m.relic) (p.gear ||= {}).relic = m.relic;
    p.weapon = m.weapon?.[0] || 'qinggang_sword';
    const k = CB.movesOf(s).find((x) => x.id === id) || { id, ...m };
    try_(id, (me, b) => {
      me.act = { kind: 'cast', id, k, t: 0, at: k.cast || 0.1, dur: (k.cast || 0.1) + 0.16, ux: 0.98, uy: -0.16, pt: [b.x, b.y], done: false };
      me.target = b.uid;
    }, (k.cast || 0.1) + 2);
  }
  for (const weapon of [null, ...Object.keys(ITEMS).filter((id) => ITEMS[id].kind === 'weapon')]) {
    p.weapon = weapon;
    try_(`a blow with ${weapon || 'bare hands'}`, (me, b) => {
      me.cds.strike = 0;
      CB.strikeAt(s, b.uid);
    }, 1.2);
  }
}));
