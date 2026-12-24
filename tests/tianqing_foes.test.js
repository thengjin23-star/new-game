// (3.0) 天傾's foes (docs/3.0天傾做法.md 八; content/foes.js, world/maps/tianqing.js): each goes by a rule of its own,
// and the rule is a way to win — 天蠹 will not set foot in the light; 天蠹母 is hard in the dark and soft in the light;
// 石儡 is stone in front and open behind, and turns slowly; 星骸 goes out all at once when it is down; 雷蟒's bite numbs
// your legs; 雷獸's thunder falls in three rings; 不鞘 makes three strokes and puts up his sword.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { useMap } from '../src/world/atlas.js';
import { collides } from '../src/world/terrain.js';
import { FOES } from '../src/content/foes.js';
import { BEAST_MOVES } from '../src/content/moves.js';
import { ITEMS, SHOPS } from '../src/content/items.js';
import { BEAST_NOTES } from '../src/content/codex.js';
import { CORE_IN, HOLES, TIANQING_PLACES } from '../src/world/maps/tianqing.js';
import { POI_BY_ID } from '../src/world/places.js';
import { darkAt } from '../src/world/dark.js';
import { startEvent } from '../src/core/events.js';
import { craft, canCraft } from '../src/core/actions.js';
import { serialize, parseSave } from '../src/core/save.js';
import { resolvePending, pickText } from './helpers.js';
import { DT, atTianqing, standAt, tick, heard } from './tq.js';

after(() => useMap('donghuang'));

const { BEASTS } = TIANQING_PLACES;
/** Under the widest of the holes: hers. */
const DEN = HOLES[0].slice(0, 2);
const NEW = ['bu_qiao', 'tian_du', 'du_mu', 'xing_hai', 'lei_mang', 'shi_lei', 'lei_shou'];

/** The world goes on for so long (or till done says so: true). */
function play(s, secs, done = () => false, brain = () => null) {
  for (let k = 0; k < secs / DT; k++) {
    E.step(s, DT, brain(s));
    if (done(s)) return true;
  }
  return false;
}

const all = (s, id) => CB.beastsInWorld(s, 4000).filter((b) => b.def.id === id);
/** Hold it still, open, a long while. */
const hold = (b) => Object.assign(b, { state: 'recover', st: 0, rec: 99, move: null, kb: null });
/** Everyone else stays away. */
function alone(s, id) {
  for (const def of BEASTS) if (def.id !== id) s.world.mobs[def.id] = s.day + 999;
}

/** Put it d away from you, toward (ux, uy) or wherever there is room. */
function before(s, b, d = 40, want = null) {
  const w = s.world;
  for (let k = 0; k < 24; k++) {
    const a = (want ?? 0) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12);
    const x = w.x + Math.cos(a) * d;
    const y = w.y + Math.sin(a) * d;
    if (!collides(s, x, y, 14)) return Object.assign(b, { x, y, home: [x, y] });
  }
  throw new Error('no room');
}

/** So much blood that neither of you is done with before the test is. */
function sturdy(s, b = null) {
  CB.hero(s);
  const me = CB.combatOf(s).me;
  me.hp = me.maxHp = 1e6;
  if (b) b.hp = b.maxHp = 1e6;
  return me;
}

/** Strike it n times with it held as `set` puts it: what they came to, one with another. */
function blows(s, b, n, set) {
  let sum = 0;
  // (the first one sizes it up: world/combat.js arm)
  for (let k = -1; k < n; k++) {
    sturdy(s, b.armed ? b : null);
    set(b);
    const hp = b.armed ? b.hp : 0;
    CB.strikeAt(s, b.uid);
    const land = () => (hp ? b.hp < hp : b.armed);
    assert.ok(play(s, 0.9, land, () => { set(b); return null; }), 'a blow lands');
    if (k >= 0) sum += hp - b.hp;
    b.burn = null;
    CB.stopStriking(s);
    play(s, 0.5, () => false, () => { set(b); return null; });
  }
  return sum / n;
}

test('the seven are whole: their moves, what they leave, their page in the 圖鑑; every group of them stands on open ground', () => {
  const s = atTianqing(3301);
  for (const id of NEW) {
    const K = FOES[id];
    assert.ok(K, id);
    const moves = [...K.rt.moves, ...(K.rt.phases || []).flatMap((p) => p.moves || []), ...(K.rt.script || [])];
    for (const m of moves) assert.ok(BEAST_MOVES[m], `${id}: ${m}`);
    for (const [p, item, n] of K.loot || []) assert.ok(ITEMS[item] && p > 0 && n > 0, `${id}: ${item}`);
    assert.ok(BEAST_NOTES[id]?.note, `${id}: a page in the 圖鑑`);
  }
  for (const def of BEASTS) {
    assert.ok(FOES[def.kind], def.id);
    assert.ok(!collides(s, def.x, def.y, 12), `${def.id}: on its feet`);
    for (const [p, item, n] of def.loot || []) assert.ok(ITEMS[item] && p > 0 && n > 0, `${def.id}: ${item}`);
  }
  // those that keep to the dark by day stand where it is always dark: under a hole in the sky, or inside the pillar
  const always = BEASTS.filter((def) => FOES[def.kind].rt.darkling && !def.cond);
  for (const def of always.filter((d) => d.y < 4000)) assert.ok(darkAt(s, def.x, def.y), `${def.id}: in the dark`);
  E.placeAt(s, ...CORE_IN);
  for (const def of always.filter((d) => d.y > 4000)) assert.ok(darkAt(s, def.x, def.y), `${def.id}: in the dark`);
});

// ── 天蠹 ──

test('天蠹 keep to the dark: they come at you under a hole, by day; step out into the light and they go round outside a while, and give it up', () => {
  const s = atTianqing(3302);
  alone(s, 'tq_du_a');
  const def = BEASTS.find((d) => d.id === 'tq_du_a');
  // out in the light, close by: they do not so much as look up
  const hole = HOLES.reduce((a, h) => (Math.hypot(h[0] - def.x, h[1] - def.y) < Math.hypot(a[0] - def.x, a[1] - def.y) ? h : a));
  let out = null;
  for (let k = 0; k < 48 && !out; k++) {
    const a = (k / 48) * Math.PI * 2;
    const x = hole[0] + Math.cos(a) * (hole[2] + 42);
    const y = hole[1] + Math.sin(a) * (hole[2] + 42);
    if (!collides(s, x, y, 14) && !darkAt(s, x, y)) out = [x, y];
  }
  assert.ok(out, 'a place in the light by it');
  standAt(s, ...out);
  assert.ok(!darkAt(s, s.world.x, s.world.y));
  play(s, 6);
  assert.ok(!CB.inCombat(s), 'you stand in the light: nothing comes');
  // in under it
  standAt(s, def.x, def.y);
  sturdy(s);
  assert.ok(darkAt(s, s.world.x, s.world.y));
  assert.ok(play(s, 5, () => CB.inCombat(s)), 'in the dark, they come');
  // and out again: they will not step into the light, and after a while they are gone back
  E.placeAt(s, ...out);
  let inLight = 0;
  assert.ok(play(s, 14, () => {
    for (const b of all(s, 'tq_du_a')) if (b.aggro && !darkAt(s, b.x, b.y)) inLight++;
    return !CB.inCombat(s);
  }), 'they give it up');
  assert.equal(inLight, 0, 'not one of them out in the light after you');
  assert.match(heard(s), /在光的外面轉了幾圈/);
});

test('天蠹 come upon you out of the dark; the light come back, they scatter — not beaten: nothing gained; and one left to the map is back with the next dark', () => {
  const s = atTianqing(3303);
  s.tod = 23;
  standAt(s, 3080, 2960);
  alone(s, 'tq_du_g');
  sturdy(s);
  const [b] = all(s, 'tq_du_g');
  assert.ok(b, 'about, by night');
  const { home } = b;
  before(s, b, 60);
  b.home = home;
  assert.ok(play(s, 5, () => CB.inCombat(s)));
  const kills = s.vars.kills?.tian_du || 0;
  s.tod = 9;
  play(s, 1);
  for (const x of CB.beastsInWorld(s, 900)) if (x.def.id === 'tq_du_g') assert.ok(['flee', 'gone'].includes(x.state) || x.fade > 0, `${x.state}: off into the stones`);
  play(s, 5);
  assert.equal(all(s, 'tq_du_g').length, 0, 'none by day');
  assert.equal(s.vars.kills?.tian_du || 0, kills, 'nobody beat them');
  assert.ok(!(s.world.mobs.tq_du_g > s.day), 'not away for the day');
  // (when it has had time to go round, and not before your eyes)
  E.placeAt(s, s.world.x + 420, s.world.y);
  s.tod = 22;
  sturdy(s);
  assert.ok(play(s, 20, () => all(s, 'tq_du_g').length > 0), 'back with the dark');
});

test('天蠹\'s jaws go through 護體 like paper: what they bite at of it goes twice as fast as what it keeps off you', () => {
  const s = atTianqing(3304);
  alone(s, 'tq_du_a');
  const def = BEASTS.find((d) => d.id === 'tq_du_a');
  standAt(s, def.x, def.y);
  const me = sturdy(s);
  const [b] = all(s, 'tq_du_a');
  for (const x of all(s, 'tq_du_a')) if (x !== b) hold(before(s, x, 150));
  Object.assign(me, { shield: 100000, shieldMax: 100000, shieldT: 999 });
  play(s, 1);
  const C = CB.combatOf(s);
  let kept = 0;
  let spent = 0;
  play(s, 12, () => {
    me.shieldT = 999;
    return spent > 0 && kept > 0 && C.told.gnaw && spent > 4;
  }, () => {
    if (b.state !== 'windup' && b.state !== 'recover') before(s, b, 26);
    const held = C.pops.filter((p) => /^擋/.test(p.text) && p.t0 > (me.seen ?? -1));
    if (held.length) {
      me.seen = Math.max(...held.map((p) => p.t0));
      kept += held.reduce((n, p) => n + Number(p.text.slice(2)), 0);
      spent = 100000 - me.shield;
    }
    return null;
  });
  assert.ok(C.told.gnaw, 'told so');
  assert.ok(kept > 0 && Math.abs(spent / kept - 2) < 0.1, `${spent} of it gone for ${kept} kept off`);
  assert.equal(me.hp, me.maxHp, 'and none of it on you');
});

// ── 天蠹母 ──

test('天蠹母: hard as a wall in the dark, soft in the light; and fire drives her', () => {
  const s = atTianqing(3305);
  alone(s, 'tq_dumu');
  standAt(s, ...DEN);
  const [b] = all(s, 'tq_dumu');
  assert.ok(b && FOES.du_mu.boss);
  const put = (x) => hold(x);
  before(s, b, 60);
  assert.ok(darkAt(s, b.x, b.y), 'in her hole');
  play(s, 0.1);
  heard(s);
  const inDark = blows(s, b, 8, put);
  assert.match(heard(s), /硬得像城牆/);
  // the same, out in the daylight, on the open plain
  standAt(s, 2700, 3340);
  before(s, b, 60);
  assert.ok(!darkAt(s, b.x, b.y));
  const inLight = blows(s, b, 8, put);
  assert.match(heard(s), /皮一下子軟了/);
  const [lo, hi] = FOES.du_mu.rt.glare;
  const want = hi / lo;
  assert.ok(inLight / inDark > want * 0.75 && inLight / inDark < want * 1.3, `${inLight.toFixed(0)} against ${inDark.toFixed(0)}: about ${want.toFixed(2)} times`);
  // fire: her plates curl, and she is thrown back from it
  put(b);
  s.player.weapon = 'qinggang_sword';
  const at = [b.x, b.y];
  const me = CB.combatOf(s).me;
  me.mp = 1e6;
  s.player.arts = [...new Set([...(s.player.arts || []), 'fireball'])];
  assert.ok(CB.castCmd(s, 'fireball', at), 'a ball of fire at her');
  play(s, 1.6, () => false, () => { if (b.state !== 'recover') put(b); return null; });
  const gone = Math.hypot(b.x - at[0], b.y - at[1]);
  assert.ok(gone > 30, `driven back ${gone.toFixed(0)}`);
  assert.match(heard(s), /背上的硬片就一張一張捲了起來——牠怕火/);
});

test('stand in the light, and 天蠹母 eats it away from about you: a dark place where you stood, that closes again', () => {
  const s = atTianqing(3306);
  alone(s, 'tq_dumu');
  standAt(s, ...DEN);
  sturdy(s);
  const [b] = all(s, 'tq_dumu');
  assert.ok(play(s, 4, () => CB.inCombat(s)), 'she rises');
  // to the light nearest her hole
  const h = HOLES.reduce((a, x) => (Math.hypot(x[0] - DEN[0], x[1] - DEN[1]) < Math.hypot(a[0] - DEN[0], a[1] - DEN[1]) ? x : a));
  let out = null;
  for (let k = 0; k < 48 && !out; k++) {
    const a = (k / 48) * Math.PI * 2;
    const [x, y] = [h[0] + Math.cos(a) * (h[2] + 60), h[1] + Math.sin(a) * (h[2] + 60)];
    if (!collides(s, x, y, 14) && !darkAt(s, x, y)) out = [x, y];
  }
  E.placeAt(s, ...out);
  const C = CB.combatOf(s);
  const eaten = () => C.pools.filter((p) => p.kind === 'dark');
  assert.ok(play(s, 14, () => eaten().length > 0), 'a bite out of the light');
  const [p] = eaten();
  assert.ok(Math.hypot(p.x - out[0], p.y - out[1]) < 60, 'where you stood');
  assert.ok(!darkAt(s, p.x, p.y) && darkAt(s, p.x, p.y, eaten()), 'dark while it lasts, and only there');
  b.cds.dm_eat = 99;
  assert.ok(play(s, 9, () => !eaten().length), 'and it closes');
});

// ── 石儡 ──

test('石儡: next to nothing on its front, and more than whole on its back; it turns slowly, and you can be round behind it first', () => {
  const s = atTianqing(3307);
  alone(s, 'tq_sl_b');
  const def = BEASTS.find((d) => d.id === 'tq_sl_b');
  standAt(s, def.x + 50, def.y);
  const [b] = all(s, 'tq_sl_b');
  assert.ok(b);
  before(s, b, 46);
  play(s, 0.1);
  heard(s);
  const facing = (k) => (x) => {
    hold(x);
    const d = Math.hypot(s.world.x - x.x, s.world.y - x.y) || 1;
    x.dir = [(k * (s.world.x - x.x)) / d, (k * (s.world.y - x.y)) / d];
  };
  const front = blows(s, b, 10, facing(1));
  assert.match(heard(s), /正面打不動/);
  const back = blows(s, b, 10, facing(-1));
  assert.match(heard(s), /背後/);
  const { front: f, back: k } = FOES.shi_lei.rt.armor;
  assert.ok(back / front > (k / f) * 0.75 && back / front < (k / f) * 1.3, `${back.toFixed(0)} against ${front.toFixed(0)}`);
  // turning: after you, but no faster than it can
  facing(-1)(b);
  Object.assign(b, { state: 'chase', st: 0, aggro: true, rec: 0, cds: Object.fromEntries(b.R.moves.map((m) => [m, 99])) });
  const off = () => {
    const d = Math.hypot(s.world.x - b.x, s.world.y - b.y) || 1;
    return Math.acos(Math.max(-1, Math.min(1, ((s.world.x - b.x) * b.dir[0] + (s.world.y - b.y) * b.dir[1]) / d)));
  };
  const a0 = off();
  assert.ok(a0 > 3, 'its back to you');
  play(s, 0.5);
  assert.ok(a0 - off() < FOES.shi_lei.rt.turn * 0.5 + 0.12, 'half a second: not half round yet');
  play(s, 2.4);
  assert.ok(off() < 0.5, 'and then it has you before it');
});

test('石儡 lies there a heap of stones till you come near — and it is not afraid of anyone', () => {
  const s = atTianqing(3308, { realm: 5, stage: 2 });
  alone(s, 'tq_sl_b');
  const def = BEASTS.find((d) => d.id === 'tq_sl_b');
  standAt(s, def.x + 260, def.y + 40);
  play(s, 1);
  const [b] = all(s, 'tq_sl_b');
  assert.equal(b.state, 'hide');
  standAt(s, def.x + 60, def.y + 10);
  sturdy(s);
  assert.ok(play(s, 5, () => CB.inCombat(s)), 'up it gets, whoever you are');
  assert.match(heard(s), /石儡！/);
  assert.notEqual(b.state, 'flee');
});

// ── 星骸 ──

test('星骸 are up only by night; brought down, the star in one goes out all at once — whoever is by it is burnt, its own kind too', () => {
  for (const stay of [true, false]) {
    const s = atTianqing(3309);
    assert.equal(all(s, 'tq_xh_a').length, 0, 'by day: stones');
    s.tod = 22;
    alone(s, 'tq_xh_a');
    standAt(s, 2200, 2620);
    const [b, o] = all(s, 'tq_xh_a');
    assert.ok(b && o, 'two of them, by night');
    before(s, b, 40, 0);
    before(s, o, 40, 0.9);
    const me = sturdy(s);
    play(s, 0.1);
    assert.ok(play(s, 6, () => CB.inCombat(s) && b.armed && o.armed));
    sturdy(s, b);
    hold(o);
    o.hp = o.maxHp = 1e6;
    const at = [s.world.x, s.world.y];
    heard(s);
    b.hp = 1;
    CB.strikeAt(s, b.uid);
    assert.ok(play(s, 3, () => b.state === 'dead', () => { hold(b); hold(o); before(s, b, 40, 0); before(s, o, 40, 0.9); return null; }), 'down');
    CB.stopStriking(s);
    assert.match(heard(s), /要炸了，走開！/);
    const C = CB.combatOf(s);
    assert.equal(C.bursts.length, 1);
    if (stay) E.placeAt(s, ...at);
    else E.placeAt(s, at[0], at[1] + 220);
    hold(o);
    me.hp = me.maxHp;
    const [mine, its] = [me.hp, o.hp];
    play(s, FOES.xing_hai.rt.burst.after + 0.3, () => !C.bursts.length, () => { hold(o); return null; });
    assert.ok(!C.bursts.length, 'and out it goes');
    assert.equal(me.hp < mine, stay, stay ? 'you stood by it' : 'you had walked off');
    assert.ok(o.hp < its, 'the other is burnt by it');
  }
});

test('星骸 at daybreak are stones again: nobody beat them, and they are up again the next night', () => {
  const s = atTianqing(3310);
  s.tod = 23;
  alone(s, 'tq_xh_b');
  standAt(s, 2840, 2800);
  sturdy(s);
  const [b] = all(s, 'tq_xh_b');
  before(s, b, 60);
  assert.ok(play(s, 6, () => CB.inCombat(s)));
  heard(s);
  s.day += 1;
  s.tod = 8;
  play(s, 1);
  assert.equal(b.state, 'dead');
  assert.match(heard(s), /又是一堆石頭/);
  assert.ok(!(s.vars.kills?.xing_hai > 0));
  assert.ok(!CB.combatOf(s).bursts.length, 'nothing goes out: it only lies down');
  play(s, 5);
  assert.equal(all(s, 'tq_xh_b').length, 0);
  s.tod = 22;
  play(s, 2);
  assert.equal(all(s, 'tq_xh_b').length, 1);
});

// ── 雷澤 ──

test('雷蟒\'s bite numbs your legs: no stepping aside for a while — unless you have taken a 定雷丹', () => {
  for (const pill of [false, true]) {
    const s = atTianqing(3311);
    alone(s, 'tq_lm_a');
    const def = BEASTS.find((d) => d.id === 'tq_lm_a');
    standAt(s, def.x, def.y);
    const me = sturdy(s);
    const [b] = all(s, 'tq_lm_a');
    assert.ok(b);
    if (pill) {
      s.player.items.dinglei_pill = 1;
      s.player.buffs = { ...(s.player.buffs || {}), dinglei: 3 };
    }
    before(s, b, 80);
    assert.ok(play(s, 6, () => CB.inCombat(s)), 'up out of the mud');
    heard(s);
    let bit = false;
    play(s, 20, () => {
      bit ||= me.hp < me.maxHp && b.last === 'lm_bite';
      return bit && (pill || me.numb > 0);
    }, () => {
      if (!['windup', 'leap', 'recover'].includes(b.state)) b.cds = Object.fromEntries(Object.keys(b.cds).map((m) => [m, m === 'lm_bite' ? 0 : 99]));
      me.hp = me.maxHp;
      return null;
    });
    if (pill) {
      assert.ok(!(me.numb > 0));
      assert.match(heard(s), /定雷丹的藥力還在/);
      play(s, 1);
      assert.ok(CB.dashCmd(s, [1, 0]), 'you can still step aside');
    } else {
      assert.ok(me.numb > 0);
      assert.match(heard(s), /閃不開了/);
      me.kb = null;
      assert.ok(!CB.dashCmd(s, [1, 0]), 'your legs will not');
      hold(b);
      play(s, 4, () => !(me.numb > 0), () => { hold(b); return null; });
      assert.ok(!(me.numb > 0), 'it passes');
      assert.ok(CB.dashCmd(s, [1, 0]));
    }
  }
});

test('雷獸 beats its belly: a ring of thunder about it, then a wider, then a wider — each all the way round, none where the last one fell', () => {
  const s = atTianqing(3312);
  alone(s, 'tq_leishou');
  const def = BEASTS.find((d) => d.id === 'tq_leishou');
  standAt(s, def.x - 60, def.y);
  const me = sturdy(s);
  const [b] = all(s, 'tq_leishou');
  assert.ok(play(s, 5, () => CB.inCombat(s)));
  b.maxHp = b.hp = 1e6;
  const rings = [];
  play(s, 30, () => rings.length >= 3, () => {
    me.hp = me.maxHp;
    if (!['windup', 'recover', 'roar'].includes(b.state)) b.cds = Object.fromEntries([...new Set([...Object.keys(b.cds), ...(b.moves || b.R.moves)])].map((m) => [m, m === 'ls_drum' ? 0 : 99]));
    if (b.state === 'windup' && b.move === 'ls_drum' && b.zones && b.zones !== rings.last) {
      rings.last = b.zones;
      rings.push(b.zones.map(([x, y]) => Math.hypot(x - b.x, y - b.y)));
    }
    return null;
  });
  const M = BEAST_MOVES.ls_drum;
  assert.deepEqual(rings.map((r) => r.length), M.rings.map(([, n]) => n));
  rings.forEach((r, k) => { for (const d of r) assert.ok(Math.abs(d - M.rings[k][0]) < 1, `ring ${k + 1}`); });
  // (a step from one to the next: where the last fell is out of the next one's reach)
  for (let k = 1; k < M.rings.length; k++) assert.ok(M.rings[k][0] - M.radius > M.rings[k - 1][0] - M.radius + 60, 'room between');
  // no gap in a ring wide enough to stand in
  for (const [far, n] of M.rings) assert.ok(2 * far * Math.sin(Math.PI / n) < M.radius * 2 + 24, `a ring of ${n} at ${far}`);
});

// ── 不鞘 ──

/** Into the three strokes with him. */
function swords(seed, setup = () => {}) {
  const s = atTianqing(seed, { realm: 4, stage: 4 });
  standAt(s, 4640, 3420);
  Object.assign(s.flags, { hm_met: true });
  s.npcs.bu_qiao.met = true;
  setup(s);
  startEvent(s, 'bq_swords', { npcId: 'bu_qiao' });
  pickText(s, '請');
  assert.ok(s.rtFight, 'a fight, out on the slope');
  E.step(s, DT, null);
  const b = CB.combatOf(s).beasts.find((x) => x.kind === 'bu_qiao');
  assert.ok(b);
  return { s, b, C: CB.combatOf(s) };
}

test('不鞘 makes three strokes, once each and in their order, and puts up his sword: still on your feet, you have taken them', () => {
  const { s, b } = swords(3313);
  sturdy(s);
  const made = [];
  const done = play(s, 40, () => !!s.pending, () => {
    CB.combatOf(s).me.inv = 1;
    if (b.state === 'windup' && made[made.length - 1] !== b.move) made.push(b.move);
    return null;
  });
  assert.ok(done, 'over');
  assert.deepEqual(made, ['bq_one', 'bq_two', 'bq_three']);
  assert.match(s.pending.result.text, /第三劍過去了/);
  assert.match(heard(s), /不鞘把劍放了下來/);
  resolvePending(s);
  assert.ok(s.vars.tq.swords.won);
  assert.ok(s.npcs.bu_qiao.alive);
});

test('not up to them: you find yourself sitting down — a spar, and what is lost stays lost, whatever you strike after', () => {
  const { s, b, C } = swords(3314);
  const me = CB.combatOf(s).me;
  me.hp = 5;
  assert.ok(play(s, 20, () => !C.on || !!s.pending), 'over');
  assert.ok(!s.dead);
  // (going on hitting him, in the breath before the card)
  for (let k = 0; k < 40 && !s.pending; k++) {
    CB.strikeAt(s, b.uid);
    CB.attackCmd(s);
    tick(s);
  }
  assert.ok(s.pending);
  assert.match(s.pending.result.text, /第幾劍？/);
  resolvePending(s);
  assert.ok(!s.vars.tq.swords.won && s.player.hp > 0);
});

test('not 不鞘\'s to be hurt: most of a blow is turned aside; and you may walk out of his reach, and that is that', () => {
  const { s, b } = swords(3315);
  sturdy(s);
  assert.ok(FOES.bu_qiao.rt.parry < 0.5);
  const before0 = b.hp;
  CB.strikeAt(s, b.uid);
  play(s, 0.8);
  assert.ok(b.hp > before0 * 0.6 && b.hp <= before0);
  E.placeAt(s, s.world.x - 20, s.world.y + 700);
  assert.ok(play(s, 12, () => !!s.pending), 'he does not come after you');
  assert.ok(/退出了他的劍能到的地方|第三劍過去了/.test(s.pending.result.text), s.pending.result.text);
});

// ── the dead, and what comes of them ──

test('one brought down keels over and fades — not there one moment and gone the next; and comes back after its days', () => {
  const s = atTianqing(3316);
  alone(s, 'tq_sl_b');
  const def = BEASTS.find((d) => d.id === 'tq_sl_b');
  standAt(s, def.x + 50, def.y);
  const [b] = all(s, 'tq_sl_b');
  before(s, b, 44);
  play(s, 0.2);
  sturdy(s, b);
  hold(b);
  b.hp = 1;
  CB.strikeAt(s, b.uid);
  assert.ok(play(s, 3, () => b.state === 'dead', () => { if (b.state !== 'dead') hold(b); return null; }));
  CB.stopStriking(s);
  play(s, 0.4);
  assert.equal(all(s, 'tq_sl_b').length, 1, 'still to be seen');
  play(s, 4);
  assert.equal(all(s, 'tq_sl_b').length, 0, 'gone');
  assert.ok(s.world.mobs.tq_sl_b > s.day);
  const t = parseSave(serialize(s));
  assert.equal(t.world.mobs.tq_sl_b, s.world.mobs.tq_sl_b);
  s.day += def.respawn + 1;
  play(s, 1);
  assert.equal(all(s, 'tq_sl_b').length, 1, 'back after its days');
});

test('what they leave makes something: 星燈, 蠹絲天衣, 不周, and 定雷丹 — what each asks can be had here', () => {
  const here = new Set();
  for (const def of BEASTS) for (const [, item] of def.loot || FOES[def.kind].loot || []) here.add(item);
  for (const id of ['xingsha', 'dusi', 'leisui', 'zhushi', 'wuseshi']) assert.ok(here.has(id), `${id}: something leaves it`);
  for (const id of ['xingdeng', 'tianyi', 'buzhou_sword']) {
    assert.ok(SHOPS.houmen.recipes.includes(id), `${id}: made at 雲娘's shelf`);
    const s = atTianqing(3317);
    standAt(s, POI_BY_ID.hm_shelf.x, POI_BY_ID.hm_shelf.y + 30);
    const need = ITEMS[id].craft;
    s.player.ls = need.ls;
    assert.ok(!canCraft(s, id), 'not out of nothing');
    for (const [k, n] of Object.entries(need.items)) {
      assert.ok(here.has(k), `${id}: ${k}`);
      s.player.items[k] = n;
    }
    assert.ok(canCraft(s, id), `${id}: ready`);
    craft(s, id);
    assert.equal(s.player.items[id] ?? 0, 1, `${id}: made`);
    assert.equal(s.player.ls, 0);
    for (const k of Object.keys(need.items)) assert.ok(!(s.player.items[k] > 0));
  }
  assert.ok(SHOPS.houmen.stock.includes('dinglei_pill'));
});
