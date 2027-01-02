// (3.2) 衍九 in the thunder, to look at and to hear: flesh and blood, white-haired once he has owned himself beaten; three stones
// and the one side that is open; a hand on the ground with no lines in it; a bowl of tea; how long the thunder still lasts.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { BEAST_MOVES } from '../src/content/moves.js';
import { GUARDS, guardAtThunder } from '../src/world/guard.js';
import { LOOKS } from '../src/art/figures.js';
import { drawCombatOverlay, drawGroundMarks, fleshly, paintBeast, personLook } from '../src/art/combatfx.js';
import { lookOfAge, yearsOn } from '../src/art/wardrobe.js';
import { knownSitter } from '../src/art/portrait/sitters.js';
import { createEnv } from '../src/art/gl/env.js';
import { createSpells } from '../src/art/gl/spells.js';
import { continueEvent } from '../src/core/events.js';
import { callDown } from '../src/world/leijie.js';
import { atGate, clouded, cloudOf, play } from './jiekit.js';
import { fakeContext, withCanvas } from './canvas.js';
import { pickText } from './helpers.js';
import { DT, stage } from './stage.js';
import { OUT, fighting, him, hush, inThunder, knows, makes, third, whole } from './yankit.js';

/** A canvas that keeps every round thing and every line drawn on it: [what, x, y, r, in what colour]. */
function noted() {
  const g = fakeContext();
  const seen = [];
  const keep = (k, n) => {
    const was = g[k];
    g[k] = (...a) => {
      was?.(...a);
      seen.push([k, ...a.slice(0, n)]);
    };
  };
  keep('ellipse', 3);
  keep('arc', 3);
  keep('moveTo', 2);
  keep('lineTo', 2);
  return { g, seen };
}
const marks = (s) => {
  const { g, seen } = noted();
  const C = CB.combatOf(s);
  drawGroundMarks(g, s, C, CB.kitOf(s), 1);
  return seen;
};
const overlay = (s) => {
  const { g, seen } = noted();
  const C = CB.combatOf(s);
  drawCombatOverlay(g, (x, y, up = 0) => [x - s.world.x + 200, y - up - s.world.y + 150], 1, s, C, LOOKS.player, 1, 'serif');
  return seen;
};

// ── who is there ──

test('he is flesh and blood, and so is whoever sits by: not a phantom, thin and blue', () => withCanvas(() => {
  const s = fighting({ guard: 'xiao_qi' });
  const two = CB.combatOf(s).beasts.filter((b) => b.npcId === 'yan_jiu' || b.npcId === 'xiao_qi');
  assert.equal(two.length, 2);
  for (const b of two) assert.ok(b.phantom && fleshly(b), b.name);
  const ghost = CB.setDown(s, 'fox_phantom', s.world.x + 90, s.world.y);
  assert.ok(!fleshly(ghost));
  // (nothing thins them out as they are painted)
  for (const b of two) {
    const g = fakeContext();
    const thin = [];
    const own = new Proxy(g, { set: (o, k, v) => (k === 'globalAlpha' && thin.push(v), (o[k] = v), true) });
    paintBeast(own, { ...b, state: 'chase', fade: 0 }, 1, 1);
    assert.ok(!thin.some((v) => v > 0.7 && v < 0.95), `${b.name}: ${thin.slice(0, 4)}`);
  }
}));

test('beaten, his hair is white: there and then, at the board afterwards, and in his picture', () => {
  const s = fighting();
  const b = him(s);
  assert.ok(!personLook(b).look.white);
  b.hp = 1;
  CB.combatOf(s).cage = null;
  play(s, 30, () => null, (x) => {
    whole(x);
    hush(x);
    const z = him(x);
    if (z.side === 'foe') CB.strikeAt(x, z.uid);
    return z.side === 'ally';
  });
  const z = him(s);
  assert.equal(z.state, 'sit');
  assert.ok(personLook(z).look.white, 'there and then');
  const n = { ...s.npcs.yan_jiu, white: true };
  assert.ok(lookOfAge(n, s.day).white, 'at the board');
  assert.deepEqual(lookOfAge(n, s.day).robe, LOOKS.yan_jiu.robe, 'in the robe he always wore');
  assert.equal(yearsOn(n, s.day), 1);
  const t = { ...s, npcs: { ...s.npcs, yan_jiu: { ...s.npcs.yan_jiu, white: false } } };
  assert.equal(knownSitter(t, 'yan_jiu').pic.key, 'yan_jiu');
  t.npcs = { ...s.npcs, yan_jiu: n };
  const now = knownSitter(t, 'yan_jiu');
  assert.equal(now.pic?.key, 'yan_white', 'and in his picture');
  assert.ok(Math.min(...now.hairCol) > 200, `and where there is no painting: ${now.hairCol}`);
  assert.ok(!lookOfAge(s.npcs.yan_jiu, 0).white);
});

// ── what he does ──

test('three stones about you, and nothing where the way out is but what shows it', () => withCanvas(() => {
  const s = fighting();
  makes(s, 'yj_wei');
  for (let k = 0; k < 9; k++) E.step(s, DT, null);
  const C = CB.combatOf(s);
  const G = C.cage;
  assert.ok(G && G.stones.length === 3);
  const round = marks(s).filter(([k, , , r]) => (k === 'ellipse' || k === 'arc') && r > 8 && r < 24);
  for (const [x, y] of G.stones) assert.ok(round.some(([, a, b]) => Math.hypot(a - x, b - y) < 4), 'a stone that can be seen');
  const out = [G.x + Math.cos(G.open) * G.r, G.y + Math.sin(G.open) * G.r];
  assert.ok(!round.some(([, a, b]) => Math.hypot(a - out[0], b - out[1]) < 30), 'none in the way out');
  // the shut sides are drawn, and arrows lead out by the open one
  const lines = marks(s).filter(([k]) => k === 'lineTo');
  assert.ok(lines.some(([, x, y]) => Math.hypot(x - G.x, y - G.y) > G.r - 6 && Math.abs(Math.atan2(Math.sin(Math.atan2(y - G.y, x - G.x) - G.open), Math.cos(Math.atan2(y - G.y, x - G.x) - G.open))) < 0.4), 'the way out is shown');
  // and all of it goes with them
  C.cage = null;
  const after = marks(s).filter(([k, , , r]) => (k === 'ellipse' || k === 'arc') && r > 8 && r < 24);
  for (const [x, y] of G.stones) assert.ok(!after.some(([, a, b]) => Math.hypot(a - x, b - y) < 4));
}));

test('a hand on the ground, and the fourth stone: each has a look of its own, in both pictures', () => withCanvas(() => {
  const S = createSpells(createEnv());
  for (const kind of ['palm', 'gostone']) {
    assert.ok(S.knows(kind), `${kind}, in the round`);
    const s = atGate(OUT);
    play(s, 0.1);
    const C = CB.combatOf(s);
    CB.hero(s, C);
    const before = overlay(s).length + marks(s).length;
    C.fx = [{ kind, x: s.world.x, y: s.world.y, r: 80, t0: C.t - 0.15, dur: 0.6 }];
    assert.ok(overlay(s).length + marks(s).length > before + 4, `${kind}, on paper`);
  }
}));

test('all of it can be shown from first to last: his four moves, the bowl, the one who gets up, the one who sits down', () => withCanvas(() => {
  const s = fighting({ guard: 'ye_guhan' });
  const S = stage(s);
  for (const move of ['yj_zhang', 'yj_wei', 'yj_xi', 'yj_shou']) {
    makes(s, move);
    for (let k = 0; k < (BEAST_MOVES[move].windup + 1.5) / DT; k++) {
      E.step(s, DT, null);
      whole(s);
      hush(s);
      const b = him(s);
      if (b) b.hp = Math.max(b.hp, b.maxHp * 0.5);
      assert.doesNotThrow(() => S.frame(move), `${move} at ${(k * DT).toFixed(2)}`);
      assert.doesNotThrow(() => overlay(s), `${move} at ${(k * DT).toFixed(2)}, on paper`);
      assert.doesNotThrow(() => marks(s));
    }
  }
  for (const opts of [{ promised: true }, { guard: 'yun_niang' }]) {
    const q = third(inThunder(opts));
    if (q.pending) {
      pickText(q, opts.promised ? '一人一半' : '來吧');
      continueEvent(q);
    }
    const Q = stage(q);
    play(q, 6, () => null, (x) => {
      whole(x);
      assert.doesNotThrow(() => Q.frame('sits'));
      assert.doesNotThrow(() => overlay(x));
      return !x.jie;
    });
  }
}));

test('a bowl of tea is seen: steam over your hands for a moment', () => withCanvas(() => {
  const s = third(inThunder({ guard: 'yun_niang' }));
  const C = CB.combatOf(s);
  assert.ok(C.sip !== undefined, 'one for every 重 you have come through');
  const at = (t) => {
    const was = C.t;
    C.t = t;
    const n = overlay(s).length;
    C.t = was;
    return n;
  };
  assert.ok(at(C.sip + 0.4) > at(C.sip + 9), 'and it does not go on for ever');
}));

// ── how long it still lasts; who will sit by; and what it sounds like ──

test('under the thunder the line beneath your name says which 重 it is, and how many breaths are left of it', () => {
  const s = inThunder();
  const b = cloudOf(s);
  assert.match(CB.jieLine(s), /^一重雷・\d+息$/);
  const left = () => +CB.jieLine(s).match(/(\d+)息/)[1];
  const n = left();
  assert.ok(n > 30 && n <= 60, `${n}`);
  play(s, 5, () => null, (x) => void whole(x));
  assert.ok(Math.abs(n - 5 - left()) <= 1, 'a breath is a second');
  third(s);
  assert.match(CB.jieLine(s), /^三重雷・/);
  b.hp = 0.0001;
  assert.match(CB.jieLine(s), /・1息$/);
  // nothing of the kind anywhere else
  assert.equal(CB.jieLine(atGate(OUT)), '');
  assert.equal(CB.jieLine(clouded(OUT)), '', 'not while it only waits');
});

test('he comes with a word on the screen, and under a name you know him by', () => {
  for (const met of [true, false]) {
    const s = clouded(OUT);
    if (met) knows(s);
    callDown(s);
    play(s, 0.5, () => null, (x) => void whole(x));
    third(s);
    pickText(s, '來吧');
    continueEvent(s);
    const L = E.liveOf(s);
    L.signals.length = 0;
    play(s, 0.2, () => null, (x) => void whole(x));
    const sig = L.signals.find((x) => x.combat === 'comes');
    assert.ok(sig, 'said on the screen');
    assert.equal(sig.name, met ? '衍九' : '從雲裡走下來的人');
    assert.equal(sig.how, 'fight');
  }
});

test('the one who sits by is on your left, and he comes from ahead: neither of them behind your own hands on the screen', () => {
  for (const seed of [41, 42, 43, 44]) {
    const s = inThunder({ guard: 'ye_guhan', seed });
    const w = s.world;
    const g = CB.combatOf(s).jie.yan.by;
    assert.ok(g.x < w.x - 60, `${g.x - w.x}`);
    third(s);
    pickText(s, '來吧');
    continueEvent(s);
    play(s, 0.1, () => null, (x) => void whole(x));
    const b = him(s);
    assert.ok(b.y < w.y - 60 && Math.abs(b.x - w.x) < 110, `${[b.x - w.x, b.y - w.y].map(Math.round)}`);
  }
  const q = third(inThunder({ promised: true }));
  pickText(q, '一人一半');
  continueEvent(q);
  play(q, 0.1, () => null, (x) => void whole(x));
  const b = him(q);
  assert.ok(b.y < q.world.y - 30 && b.x > q.world.x && b.x < q.world.x + 70, `${[b.x - q.world.x, b.y - q.world.y].map(Math.round)}`);
});

test('whoever can be asked to keep watch has something to do under the thunder, and it is said beforehand', () => {
  for (const id of Object.keys(GUARDS)) {
    const t = guardAtThunder(id);
    assert.match(t, /雷/, id);
    const s = inThunder({ guard: id });
    assert.ok(CB.combatOf(s).beasts.some((b) => b.npcId === id && b.state === 'sit'), `${id} sits by`);
  }
});

test('every blow that lands has a sound', () => {
  const src = fs.readFileSync(new URL('../src/audio/sfx.js', import.meta.url), 'utf8');
  const effect = src.slice(src.indexOf('export function effect('), src.indexOf('export function shot('));
  const shown = (M) => (M.shape === 'fan' ? M.fx || 'bite' : M.shape === 'ring' ? M.fx || 'ring' : M.shape === 'zone' ? M.fx || 'quake' : null);
  for (const [id, M] of Object.entries(BEAST_MOVES)) {
    const k = shown(M);
    if (k) assert.ok(effect.includes(`case '${k}':`), `${id}: ${k}`);
  }
  assert.ok(effect.includes("case 'sun':"), '大日輪');
});
