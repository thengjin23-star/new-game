// (3.2) How 化神丹's three things are seen and heard (docs/3.2化神做法.md 六): the old 黿 — its neck, in its shell and out of it
// again longer than you would think, and as long as it holds on; shut up and spinning — in the round and flat; the lotus on
// the water; the ring that rolls (art/maiwang.js); and a sound for each.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as CB from '../src/world/combat.js';
import { BEAST_MOVES } from '../src/content/moves.js';
import { heightAt, waterAt } from '../src/world/height.js';
import { LOTUS } from '../src/world/huashen.js';
import { POI_BY_ID } from '../src/world/places.js';
import { paintBeast, drawGroundMarks, drawCombatOverlay } from '../src/art/combatfx.js';
import { hasProp } from '../src/art/sprites.js';
import { isLive, liveProp } from '../src/art/skyprops.js';
import { seatOf } from '../src/world/height.js';
import { drawMai, maiLook } from '../src/art/maiwang.js';
import { LOOKS } from '../src/art/figures.js';
import { SPECIES } from '../src/art/gl/beasts.js';
import { createSpells } from '../src/art/gl/spells.js';
import { createEnv } from '../src/art/gl/env.js';
import { fakeContext, withCanvas } from './canvas.js';
import { atGate } from './jiekit.js';
import { stage } from './stage.js';

const DT = 1 / 30;
const [CHEST, HEAD, FOOT] = [1, 4, 10];
const BITE = BEAST_MOVES.yuan_bite;
const SPIN = BEAST_MOVES.yuan_spin;

/** The old one before you on the bank, and a stage to look at it on. */
function there() {
  const s = atGate({ region: 'yunmeng', at: LOTUS[0].bank });
  const C = CB.combatOf(s);
  C.beasts = [];
  CB.hero(s, C);
  const b = CB.setDown(s, 'lao_yuan', LOTUS[0].yuan[0], LOTUS[0].yuan[1]);
  Object.assign(b, { aggro: true, aim: [-1, 0], face: -1, moving: false });
  const S = stage(s);
  let t = 0;
  /** Held like this for so many frames; then: how far its head is out before its breast, where its head is, and its feet. */
  const held = (o, n = 10, each = null) => {
    let st;
    for (let k = 0; k < n; k++) {
      Object.assign(b, o, each?.(k));
      t += DT;
      S.figs.begin(true);
      S.beasts.begin();
      st = S.beasts.foe(b, heightAt(b.x, b.y), s.world, { t, dt: DT, now: t, wind: 0 });
      S.figs.end();
    }
    const at = (bone) => S.figs.at(st, bone);
    const [h, c, f] = [at(HEAD), at(CHEST), at(FOOT)];
    return { out: Math.hypot(h[0] - c[0], h[2] - c[2]), way: Math.atan2(h[0] - c[0], h[2] - c[2]), reach: Math.hypot(h[0] - b.x, h[2] - b.y), foot: f[1] - heightAt(b.x, b.y) };
  };
  return { s, C, b, held };
}

const at_rest = { state: 'idle', st: 2, move: null, last: null };
const gathering = (move, p) => ({ state: 'windup', move, wind: BEAST_MOVES[move].windup, st: BEAST_MOVES[move].windup * p });
const after = (move, st, rec = BEAST_MOVES[move].recover) => ({ state: 'recover', move: null, last: move, st, rec });

test('its neck: into the shell as it gathers itself; out as far as it bites; its teeth in you, as long as it holds on; and back', () => withCanvas(() => {
  const { s, b, held } = there();
  const rest = held(at_rest, 20).out;
  const drawn = held(gathering('yuan_bite', 0.95), 12).out;
  assert.ok(drawn < rest * 0.62, `in the shell: ${drawn.toFixed(1)} of ${rest.toFixed(1)}`);
  const bit = held({}, 4, (k) => after('yuan_bite', k * DT));
  assert.ok(bit.out > rest * 1.9, `out at once: ${bit.out.toFixed(1)}`);
  assert.ok(bit.reach > BITE.reach * 0.68, `its head is where its teeth are: ${bit.reach.toFixed(1)} of ${BITE.reach}`);
  // (held: combat.js makes the time it stands there as long as it holds you)
  const long = BITE.recover + BITE.hold[0];
  const holds = held({}, 30, (k) => after('yuan_bite', 0.15 + k * DT, long));
  const [you, teeth] = [Math.hypot(s.world.x - b.x, s.world.y - b.y), holds.reach + SPECIES.lao_yuan.gait.snout * SPECIES.lao_yuan.size];
  assert.ok(Math.abs(teeth - you) < 12, `it does not let go: its teeth at ${teeth.toFixed(1)}, you at ${you.toFixed(1)}`);
  assert.ok(holds.out > drawn * 1.8, 'and its neck is out');
  const over = held({}, 60, (k) => after('yuan_bite', long - 1.2 + k * DT * 0.6, long));
  assert.ok(over.out < rest * 1.35, `and back: ${over.out.toFixed(1)}`);
}));

test('shut in its shell it turns like a top: no neck, no legs, faster and faster — and it comes out again', () => withCanvas(() => {
  const { held } = there();
  const rest = held(at_rest, 20);
  const shut = held({}, 14, (k) => ({ ...gathering('yuan_spin', 0.4 + k * 0.03) }));
  assert.ok(shut.out < rest.out * 0.5, 'its head is in');
  assert.ok(shut.foot > rest.foot + 1, 'and its feet');
  // (on its way: round and round)
  let turned = 0;
  let was = null;
  for (let k = 0; k < 12; k++) {
    const { way } = held({ state: 'leap', move: 'yuan_spin', st: k * DT, went: k * 12, len: 160 }, 1);
    if (was !== null) turned += Math.abs(((way - was + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    was = way;
  }
  assert.ok(turned > 4.5, `turned by ${turned.toFixed(1)} in ${(12 * DT).toFixed(1)} s`);
  const out = held({}, 40, (k) => after('yuan_spin', k * DT, SPIN.recover + 0.6));
  assert.ok(out.out > rest.out * 0.8 && out.foot < rest.foot + 0.6, 'out again');
}));

/** How far before its feet something of it is painted (flat), the way it faces. */
function front(b) {
  let far = -Infinity;
  const see = (...xs) => { far = Math.max(far, ...xs); };
  const WATCH = { moveTo: (x) => see(x), lineTo: (x) => see(x), quadraticCurveTo: (a, c, x) => see(x), bezierCurveTo: (a, c, d, e, x) => see(x), ellipse: (x, y, rx) => see(x + rx * 0.6), arc: (x, y, r) => see(x + r * 0.6) };
  const g = fakeContext();
  const ctx = new Proxy(g, { get: (o, k) => (k in WATCH ? (...a) => { WATCH[k](...a); return o[k](...a); } : o[k]), set: (o, k, v) => ((o[k] = v), true) });
  paintBeast(ctx, b, 3.3, 3.3, { tint: false });
  assert.equal(g.depth, 0);
  return far;
}

test('flat, it is the same: in, out, holding, shut', () => withCanvas(() => {
  const { b } = there();
  Object.assign(b, at_rest);
  const rest = front(b);
  assert.ok(front(Object.assign(b, gathering('yuan_bite', 1))) < rest - 8, 'in');
  assert.ok(front(Object.assign(b, after('yuan_bite', 0.1))) > rest + 20, 'out');
  assert.ok(front(Object.assign(b, after('yuan_bite', 1.6, 3.1))) > rest + 20, 'holding');
  assert.ok(front(Object.assign(b, after('yuan_bite', 0.88))) < rest + 6, 'back');
  assert.ok(front(Object.assign(b, { state: 'leap', move: 'yuan_spin', went: 50, len: 160, st: 0.1 })) < rest - 8, 'shut');
}));

test('its bite and its spinning have a look of their own in both views, and a sound', () => withCanvas(() => {
  const { s, C, b } = there();
  const spells = createSpells(createEnv());
  const src = fs.readFileSync(new URL('../src/audio/sfx.js', import.meta.url), 'utf8');
  for (const fx of [BITE.fx, SPIN.fx]) {
    assert.ok(spells.knows(fx), `${fx} in the round`);
    assert.ok(src.includes(`case '${fx}'`), `${fx} is heard`);
  }
  // (flat: drawn at every moment of it, with nothing that is no number)
  for (const f of [
    { kind: 'snap', x: b.x, y: b.y, dir: [-1, 0], reach: BITE.reach, arc: BITE.arc, t0: 0, dur: 0.4, foe: true },
    { kind: 'spin', x: b.x, y: b.y, dir: [-1, 0], r: 60, t0: 0, dur: 0.5, foe: true },
  ]) for (const p of [0, 0.2, 0.6, 0.98]) {
    C.fx = [f];
    C.t = f.dur * p;
    const g = fakeContext();
    drawGroundMarks(g, s, C, CB.kitOf(s), 1);
    drawCombatOverlay(g, (x, y, up = 0) => [x - s.world.x + 200, y - up - s.world.y + 150], 1, s, C, LOOKS.player, C.t, 'serif');
    assert.equal(g.depth, 0);
  }
}));

test('it is larger than the tortoise of the lake', () => {
  const [old, lake] = [SPECIES.lao_yuan, SPECIES.xuan_turtle];
  assert.ok(old.size > lake.size * 1.25);
});

test('the lotus lies on the water, and shines: in the round it stands at the height of the water, not on the mud', () => {
  assert.ok(hasProp('lotus_bloom'));
  assert.ok(isLive('lotus_bloom'), 'its light comes and goes');
  const g = fakeContext();
  for (const t of [0, 1.3, 7]) liveProp(g, 'lotus_bloom', t);
  assert.equal(g.depth, 0);
  LOTUS.forEach((L, k) => {
    const p = POI_BY_ID[`ym_lotus_${k}`];
    const wet = waterAt(...L.at);
    assert.ok(wet !== null && wet !== undefined, `${L.name}: in the water`);
    assert.ok(seatOf(p) >= wet, `${L.name}: ${seatOf(p)} on water at ${wet}`);
    // (and everything else stands where it did)
    const other = POI_BY_ID.ym_shore;
    assert.equal(seatOf(other), heightAt(other.x, other.y));
  });
});

test('the ring: on its edge as it rolls, thin when it comes at you, round when it goes by; flat on the ground when it is stiff', () => {
  const m = { x: 0, y: 0, home: [0, 0], r: 90, state: 'roll', t: 0.5, dir: [1, 0], turn: 40, lit: 0 };
  const by = maiLook(m);
  const at = maiLook({ ...m, dir: [0, 1] });
  assert.ok(by.wide > at.wide * 2, `${by.wide} by, ${at.wide} at you`);
  assert.ok(Math.abs(by.tall - at.tall) < 0.01, 'as high either way');
  const flat = maiLook({ ...m, state: 'stiff' });
  assert.ok(flat.tall < flat.wide && flat.up < by.up, 'lying');
  for (const state of ['lie', 'roll', 'dart', 'stiff', 'back']) for (const dir of [[1, 0], [0, 1], [-0.7, 0.7]]) for (const dark of [true, false]) {
    const g = fakeContext();
    assert.doesNotThrow(() => drawMai(g, { ...m, state, dir }, 2.2, { dark }), `${state}`);
    assert.equal(g.depth, 0);
  }
});
