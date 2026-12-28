// (3.1) What is seen of 胡三娘's 雷劫 (docs/3.1重抄做法.md 四): the rings of thunder on the ground, she in the middle of them, and
// how she looks once she is through it. (The rules of it: foxjie.test.js.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { HU, HU_AT, HU_DAY, endFox } from '../src/world/foxjie.js';
import * as CB from '../src/world/combat.js';
import * as E from '../src/world/explore.js';
import { migrate, serialize } from '../src/core/save.js';
import { drawCombatOverlay, drawGroundMarks, paintBeast, personLook } from '../src/art/combatfx.js';
import { LOOKS } from '../src/art/figures.js';
import { drawPose } from '../src/art/scenery.js';
import { lookFor, lookOfAge } from '../src/art/wardrobe.js';
import { knownSitter } from '../src/art/portrait/sitters.js';
import { createPeople } from '../src/art/gl/people.js';
import { fakeContext, withCanvas } from './canvas.js';
import { DT, WAYS, begin, her, life, to } from './foxkit.js';
import { stage } from './stage.js';

const OFF = [0, 640];

/** A canvas that keeps what is drawn on it: calls, every one; rings and lines, with the colour they were put down in; words. */
function noting() {
  const g = fakeContext();
  const calls = [];
  const rings = [];
  const lines = [];
  const words = [];
  let path = [];
  const put = (how, col) => {
    for (const p of path) if (p.r) rings.push({ how, x: p.x, y: p.y, r: p.r, col });
    if (how === 'stroke' && path.length > 1 && !path[0].r) lines.push({ from: path[0], to: path[path.length - 1], col });
  };
  const own = {
    beginPath: () => { path = []; },
    arc: (x, y, r) => { path.push({ x, y, r }); },
    moveTo: (x, y) => { path.push({ x, y }); },
    lineTo: (x, y) => { path.push({ x, y }); },
    stroke: () => put('stroke', g.strokeStyle),
    fill: () => put('fill', g.fillStyle),
    fillText: (w) => { words.push(w); },
  };
  const ctx = new Proxy(g, {
    get(o, k) {
      const f = own[k] || o[k];
      return typeof f !== 'function' ? f : (...a) => {
        calls.push([k, ...a.map((x) => (typeof x === 'number' ? Math.round(x * 100) / 100 : typeof x === 'string' ? x : '·'))]);
        return f(...a);
      };
    },
    set(o, k, v) {
      calls.push([`${String(k)}=`, typeof v === 'object' ? '·' : v]);
      o[k] = v;
      return true;
    },
  });
  return { ctx, calls, rings, lines, words };
}
const marks = (s, round = false) => {
  const N = noting();
  drawGroundMarks(N.ctx, s, CB.combatOf(s), CB.kitOf(s), 1, { round });
  return N;
};
const at = (q, x, y, d = 0.01) => Math.hypot(q.x - x, q.y - y) <= d;
const rgb = (col) => String(col).match(/[\d.]+/g).map(Number);
/** 朱: the red of a warning. */
const red = (col) => {
  const [r, g, b] = rgb(col);
  return r > 140 && g < 90 && b < 90;
};
/** Let it go on until f says so (brain: which way you walk). */
function until(s, f, brain = () => null, secs = 60) {
  for (let k = 0; k < secs / DT && !s.pending; k++) {
    const G = CB.combatOf(s).guard;
    if (G && f(G)) return G;
    E.step(s, DT, G ? brain(s, G) : null);
  }
  return null;
}
const near = (b) => Math.hypot(b.x - HU_AT[0], b.y - HU_AT[1]);

test('a ring lies on the ground where it is, as wide as it strikes, in the colour of thunder; when it has come down it is gone', () => {
  for (const round of [false, true]) {
    const s = begin({ at: OFF });
    assert.equal(marks(s, round).rings.filter((q) => q.how === 'stroke' && at(q, ...HU_AT, 400)).length, 0, 'none is out yet');
    let seen = 0;
    until(s, (G) => {
      const N = marks(s, round);
      for (const b of G.bolts) {
        const mine = N.rings.filter((q) => q.how === 'stroke' && at(q, b.x, b.y) && Math.abs(q.r - b.r) < 0.01);
        assert.equal(!b.done, mine.length > 0, `${b.state} ${b.st}`);
        if (b.done || b.state !== 'crawl') continue;
        seen++;
        // (雷紫白)
        assert.ok(mine.some((q) => rgb(q.col)[2] > rgb(q.col)[1] + 20 && rgb(q.col)[2] >= 200), mine.map((q) => q.col).join(' '));
        assert.ok(!mine.some((q) => red(q.col)), 'not a warning yet');
      }
      return G.done >= 3;
    });
    assert.ok(seen > 50);
  }
});

test('about to come down, it is a warning, as every other blow about to land: a red rim, filling', () => {
  const s = begin({ at: OFF });
  const G = until(s, (g) => g.bolts.some((b) => b.state === 'fall' && b.st > 0.3));
  const b = G.bolts.find((q) => q.state === 'fall');
  const N = marks(s);
  assert.ok(N.rings.some((q) => q.how === 'stroke' && at(q, b.x, b.y) && Math.abs(q.r - b.r) < 0.01 && red(q.col)));
  const full = (n) => Math.max(...n.rings.filter((q) => q.how === 'fill' && at(q, b.x, b.y) && q.r < b.r - 0.01).map((q) => q.r));
  const before = full(N);
  E.step(s, DT, null);
  if (!b.done) assert.ok(full(marks(s)) > before, 'filling');
});

test('whom it goes for: a line toward her, or toward you', () => {
  const s = begin({ way: 'keep', at: [0, 60] });
  const lead = (x, G) => {
    const b = G.bolts.find((q) => !q.done);
    return b && b.who !== 'you' ? to(x, b.x, b.y) : null;
  };
  const toward = (N, b, [x, y]) => N.lines.some((l) => at(l.from, b.x, b.y, b.r + 4) && Math.abs(Math.atan2(l.to.y - l.from.y, l.to.x - l.from.x) - Math.atan2(y - b.y, x - b.x)) < 0.12);
  let G = until(s, (g) => g.bolts.some((b) => b.state === 'crawl' && b.who === 'her' && near(b) > 200));
  let b = G.bolts.find((q) => q.who === 'her');
  assert.ok(toward(marks(s), b, HU_AT));
  G = until(s, (g) => g.bolts.some((q) => q.state === 'crawl' && q.who === 'you'), lead);
  b = G.bolts.find((q) => q.who === 'you');
  assert.ok(toward(marks(s), b, [s.world.x, s.world.y]));
});

test('stopped to read, or with nothing to see, it is not the ring that comes on', () => {
  const looks = (s, b) => marks(s).calls.filter((c) => c[0] !== 'arc' && c[0] !== 'moveTo' && c[0] !== 'lineTo').length && marks(s).rings.filter((q) => at(q, b.x, b.y)).map((q) => `${q.how}${q.col}`).join('|');
  const s = begin({ way: 'self', at: OFF });
  const coming = until(s, (g) => g.bolts.some((b) => b.state === 'crawl')).bolts[0];
  const first = looks(s, coming);
  const G = until(s, (g) => g.bolts.some((b) => b.state === 'read'));
  const b = G.bolts.find((q) => q.state === 'read');
  const reading = [];
  for (let k = 0; k < 12; k++) {
    reading.push(looks(s, b));
    E.step(s, DT, null);
  }
  assert.ok(!reading.includes(first));
  assert.ok(new Set(reading).size > 3, 'bright and dark by turns');
  // (your page washed: it sways before you, its rim broken)
  const t = begin({ way: 'wash', at: [0, 40] });
  const stand = (x, g) => {
    const q = g.bolts.find((y) => !y.done);
    if (!q) return null;
    const d = near(q) || 1;
    return to(x, HU_AT[0] + ((q.x - HU_AT[0]) / d) * 90, HU_AT[1] + ((q.y - HU_AT[1]) / d) * 90, 3);
  };
  assert.ok(until(t, (g) => g.bolts.some((q) => q.state === 'lost'), stand));
  assert.ok(marks(t).calls.some((c) => c[0] === 'setLineDash'), 'broken');
});

test('she sits in the middle of it, flesh and blood, in both views', () => withCanvas(() => {
  const s = begin();
  const b = her(s);
  const C = CB.combatOf(s);
  // as cards
  const sat = noting();
  drawPose(sat.ctx, personLook(b).look, 'sit', { t: 2, face: b.face });
  const N = noting();
  paintBeast(N.ctx, b, 2, C.t);
  const all = N.calls.map(String).join('\n');
  const names = (n) => n.calls.map((c) => c[0]).join(' '); // (when they breathe is their own)
  assert.ok(sat.calls.length > 20 && names(N).includes(names(sat)), 'sitting');
  assert.ok(!all.includes('fillStyle=,rgba(120,170,235,0.42)'), 'no phantom');
  // in the round
  const put = [];
  const people = createPeople({ add: (...a) => (put.push(a), null), at: () => [0, 0, 0] });
  people.begin?.();
  people.foe(b, 0, s.world, { t: 2, dt: DT, now: C.t });
  const o = put[0][5];
  assert.equal(o.sit, true);
  assert.equal(o.tint, null);
  assert.equal(o.alpha, 1);
  // her name and her blood over her; the sky's are across the top, not over the grass
  const top = noting();
  drawCombatOverlay(top.ctx, (x, y, up = 0) => [x - s.world.x + 200, y - up - s.world.y + 150], 1, s, C, LOOKS.player, 2, 'serif');
  assert.ok(top.words.includes('胡三娘'), top.words.join());
  assert.ok(!top.words.some((w) => /天雷/.test(w)), top.words.join());
}));

test('all of it can be shown, from the first bolt to the last, whatever your page', () => withCanvas(() => {
  for (const way of WAYS) {
    const s = begin({ way, at: [0, 18] });
    const S = stage(s);
    let n = 0;
    until(s, () => {
      if (n++ % 5) return false;
      const C = CB.combatOf(s);
      assert.doesNotThrow(() => S.frame(`${way} at ${C.t.toFixed(2)}`, 5 * DT), `${way} at ${C.t.toFixed(2)}`);
      const g = fakeContext();
      drawGroundMarks(g, s, C, CB.kitOf(s), 1, { round: n % 2 > 0 });
      drawCombatOverlay(g, (x, y, up = 0) => [x - s.world.x + 200, y - up - s.world.y + 150], 1, s, C, LOOKS.player, C.t, 'serif');
      for (const b of CB.beastsInWorld(s, 2000)) paintBeast(g, b, C.t, C.t);
      assert.equal(g.depth, 0);
      return false;
    });
    assert.ok(s.pending, 'to the end');
    assert.ok(n > 600);
  }
}));

test('through it she has neither the mole nor the tail, wherever she is seen', () => {
  const s = life(HU_DAY);
  s.vars.hujie = { day: HU_DAY };
  const n = s.npcs[HU];
  assert.ok(lookFor(n).mole && lookFor(n).tail);
  const before = knownSitter(s, HU);
  assert.equal(before.pic.key, 'hu_sanniang');
  assert.ok(before.F.mole);
  endFox(s, 'won', 'you');
  // (it is written in the save)
  const t = migrate(JSON.parse(serialize(s)).s || JSON.parse(serialize(s)));
  for (const x of [s, t]) {
    const m = x.npcs[HU];
    const L = lookOfAge(m, x.day);
    assert.ok(!L.mole && !L.tail);
    const { mole, tail, ...rest } = LOOKS.hu_sanniang;
    assert.ok(mole && tail);
    for (const [k, v] of Object.entries(rest)) assert.deepEqual(L[k], v, k);
    const now = knownSitter(x, HU);
    assert.equal(now.pic?.key, 'hu_whole');
    assert.ok(!now.F.mole);
    assert.equal(now.F.irisCol[0], before.F.irisCol[0]);
  }
  // and not she who never got there, nor she who did not get through
  const u = life(HU_DAY);
  u.vars.hujie = { day: HU_DAY };
  endFox(u, 'lost', 'away');
  assert.ok(lookFor(u.npcs[HU]).mole);
});
