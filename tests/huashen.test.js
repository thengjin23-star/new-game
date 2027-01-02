// 化神丹 (3.2, docs/3.2化神做法.md 六): the 丹方 under 雲娘's kettle; the lotus that flowers once in a hundred years, and
// what lies beside it; the ring that fears the light; the furnace; and what two of them are worth at the gate of 化神.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import * as A from '../src/core/actions.js';
import { startEvent, continueEvent, choose, pickEvent, endRealFight } from '../src/core/events.js';
import { breakthroughInfo } from '../src/core/cultivation.js';
import { dateOf, dayAt, yearNow } from '../src/core/calendar.js';
import { migrate, serialize } from '../src/core/save.js';
import { brew, brewWhy, recipesKnown, zoneOf } from '../src/world/crafts.js';
import { RECIPES } from '../src/content/crafts.js';
import { ITEMS } from '../src/content/items.js';
import { POI_BY_ID } from '../src/world/places.js';
import { terrainAt, isReachable, collides, regionIdAt } from '../src/world/terrain.js';
import { T } from '../src/world/geo.js';
import { useMap } from '../src/world/atlas.js';
import { NODES } from '../src/world/map.js';
import { darkAt } from '../src/world/dark.js';
import { HOLES } from '../src/world/maps/tianqing.js';
import { nextGoal } from '../src/world/guide.js';
import { storiesOf } from '../src/content/stories.js';
import { LOTUS, bloomAt, bloomOf, nextBloom, hsdEaten } from '../src/world/huashen.js';
import { MAI, maiOf, maiHere } from '../src/world/maiwang.js';
import { atGate, setDown, DT } from './jiekit.js';
import { pickText, resolvePending, finish } from './helpers.js';
import { NOT_WORDS } from './heirkit.js';

const has = (s, id) => s.player.items[id] || 0;
/** What is said on the card that is up, all of it. */
const said = (s) => [s.pending?.pre, s.pending?.text, s.pending?.result?.text].filter(Boolean).join('\n');
const open = (s) => s.pending.choices.filter((c) => !c.disabled).map((c) => c.text);
const on = (s) => { while (s.pending?.result) continueEvent(s); };
/** The first summer on or after this year with a lotus in flower (bloomOf), by its year. */
const summer = (s, from = yearNow(s)) => { for (let y = from; ; y++) if (bloomOf(s, y) != null) return y; };
const dayIn = (year, month, d = 10) => dayAt(year - 3012, month, d);

/** At the gate of 化神, in 雲夢大澤, the summer there is one in flower; known: has read the 丹方. */
function inSummer({ seed = 41, known = true, month = 7, ...o } = {}) {
  const s = atGate({ seed, ...o });
  s.day = dayIn(summer(s, yearNow(s) + 1), month);
  setDown(s, 'yunmeng');
  if (known) s.flags.recipe_huashen = true;
  s.tod = 10;
  return s;
}
/** …standing on the bank by it. */
function byLotus(opts) {
  const s = inSummer(opts);
  const k = bloomAt(s);
  const [x, y] = LOTUS[k].bank;
  E.placeAt(s, x, y);
  resolvePending(s);
  s.queue = [];
  return s;
}
const look = (s) => {
  E.interact(s, { kind: 'poi', id: `ym_lotus_${bloomAt(s)}` });
  assert.equal(s.pending?.id, 'ym_lotus');
};

// ── the 丹方 ──

test('the 丹方 is under 雲娘\'s kettle: ask her, once you are 元嬰, and she turns it over; and she tells you where the three things are', () => {
  const s = atGate({ region: 'houmen' });
  Object.assign(s.flags, { hm_met: true });
  assert.ok(!recipesKnown(s).includes('huashen_pill'));
  startEvent(s, 'yn_visit', { npcId: 'yun_niang' });
  pickText(s, '化神這一關');
  const t = said(s);
  for (const w of ['壺', '九葉玄蓮', '脈望', '五色石', '第三顆是水']) assert.ok(t.includes(w), `${w}: ${t}`);
  assert.ok(s.flags.recipe_huashen);
  assert.ok(recipesKnown(s).includes('huashen_pill'));
  on(s);
  // asked again, she does not turn it over twice; but where are they to be had?
  startEvent(s, 'yn_visit', { npcId: 'yun_niang' });
  assert.ok(!open(s).some((c) => c.includes('化神這一關')));
  pickText(s, '這三樣');
  for (const w of ['雲夢大澤', '打魚', '蠹穴', '光', '補天坑']) assert.ok(said(s).includes(w), w);
  on(s);
  startEvent(s, 'yn_visit', { npcId: 'yun_niang' });
  assert.ok(!open(s).some((c) => c.includes('這三樣')));
});

test('not for one who is not yet 元嬰; and one who is past it already may read it all the same', () => {
  const s = atGate({ region: 'houmen' });
  s.flags.hm_met = true;
  s.player.realm = 3;
  startEvent(s, 'yn_visit', { npcId: 'yun_niang' });
  assert.ok(!s.pending.choices.some((c) => c.text.includes('化神這一關') || c.text.includes('壺底')));
  finish(s);
  s.player.realm = 5;
  s.player.stage = 0;
  startEvent(s, 'yn_visit', { npcId: 'yun_niang' });
  pickText(s, '壺底');
  assert.ok(said(s).includes('九葉玄蓮') && s.flags.recipe_huashen);
});

// ── the lotus ──

test('one summer in every three years a lotus is in flower, somewhere in the marsh: always the same for the same life, not for another', () => {
  const s = atGate();
  const where = new Set();
  for (let b = 1010; b < 1110; b++) {
    const years = [0, 1, 2].map((k) => b * 3 + k).filter((y) => bloomOf(s, y) != null);
    assert.equal(years.length, 1, `block ${b}: ${years}`);
    where.add(bloomOf(s, years[0]));
  }
  assert.equal(where.size, LOTUS.length, 'every one of the places has its turn');
  const other = atGate({ seed: 77 });
  const list = (x) => Array.from({ length: 300 }, (_, k) => bloomOf(x, 3100 + k));
  assert.deepEqual(list(s), list(migrate(JSON.parse(serialize(s)))));
  assert.notDeepEqual(list(s), list(other));
});

test('it is open from the sixth month to the eighth, and then it is over', () => {
  const s = atGate();
  const y = summer(s, 3160);
  for (let m = 1; m <= 12; m++) {
    for (const d of [1, 30]) {
      s.day = dayIn(y, m, d);
      assert.equal(bloomAt(s) != null, m >= 6 && m <= 8, `month ${m}, day ${d}`);
    }
  }
  assert.equal(dateOf(dayIn(y, 6, 1)).month, 6);
});

test('each place it grows in is in the water, an arm\'s length from a bank one can walk to, with room on it to fight; and the old one lies on that bank', () => {
  useMap('zhongzhou');
  const s = inSummer();
  for (const [k, L] of LOTUS.entries()) {
    const p = POI_BY_ID[`ym_lotus_${k}`];
    assert.deepEqual([p.x, p.y], L.at, `${k}`);
    assert.equal(regionIdAt(...L.at), 'yunmeng');
    assert.equal(terrainAt(...L.at), T.WATER, `${L.name}: in the water`);
    assert.ok(isReachable(...L.bank) && !collides(s, ...L.bank, 14), `${L.name}: the bank`);
    assert.ok(Math.hypot(L.bank[0] - L.at[0], L.bank[1] - L.at[1]) <= 64, `${L.name}: within reach`);
    assert.ok(isReachable(...L.yuan) && terrainAt(...L.yuan) !== T.WATER, `${L.name}: where it lies`);
    const far = Math.hypot(L.yuan[0] - L.at[0], L.yuan[1] - L.at[1]);
    assert.ok(far > 30 && far < 90, `${L.name}: beside the flower (${far})`);
    let room = 0;
    for (let a = 0; a < 6.28; a += 0.4) for (const r of [60, 120]) if (!collides(s, L.bank[0] + Math.cos(a) * r, L.bank[1] + Math.sin(a) * r, 12)) room += 1;
    assert.ok(room >= 15, `${L.name}: room to fight (${room})`);
  }
});

test('only the one in flower is there to see, with the old one by it; the rest of the year there is nothing', () => {
  const s = byLotus();
  const seen = () => LOTUS.map((_, k) => k).filter((k) => E.poiVisible(s, POI_BY_ID[`ym_lotus_${k}`]));
  const old = () => LOTUS.map((_, k) => k).filter((k) => E.poiVisible(s, POI_BY_ID[`ym_yuan_${k}`]));
  assert.deepEqual(seen(), [bloomAt(s)]);
  assert.deepEqual(old(), [bloomAt(s)]);
  assert.ok(E.targetsNear(s).some((t) => t.id === `ym_lotus_${bloomAt(s)}` && t.d <= t.reach), 'it can be reached from the bank');
  s.day = dayIn(yearNow(s), 11);
  assert.deepEqual(seen(), []);
  assert.deepEqual(old(), []);
});

// ── the fisherman's wall ──

test('the family that fishes the marsh has kept count: they tell you this year\'s, or the next, and where, and never one that is past', () => {
  const s = inSummer({ month: 7 });
  const y = yearNow(s);
  const ask = () => {
    s.flags.ym_heard = true;
    s.seen.ym_hut = { n: 1, last: 0 };
    assert.equal(pickEvent(s, 'explore', 'yunmeng', { poi: 'ym_hut' }), 'ym_wall');
    startEvent(s, 'ym_wall', { data: { poi: 'ym_hut' } });
    const t = said(s);
    finish(s);
    return t;
  };
  const name = LOTUS[bloomAt(s)].name;
  const first = ask();
  assert.ok(first.includes('今年') && first.includes(name), 'in flower now');
  // (the first time they tell you what the wall is, and who it is that lies by it; after that they know you)
  assert.ok(first.includes('三十三株') && first.includes('不是石頭') && !first.includes('又來數了'), first);
  assert.ok(ask().includes('又來數了'), 'they know you');
  s.day = dayIn(y, 2);
  assert.ok(ask().includes('今年夏天') && ask().includes(name), 'this summer');
  // the year gone by: the next one, by its year
  s.day = dayIn(y, 10);
  const n = nextBloom(s);
  assert.ok(n.year > y && bloomOf(s, n.year) === n.spot);
  const t = ask();
  assert.ok(!t.includes('今年') && t.includes(LOTUS[n.spot].name), t);
  // and the one you have picked is not offered again
  s.day = dayIn(y, 7);
  s.vars.hsd = { got: y };
  assert.ok(ask().includes(LOTUS[n.spot].name));
});

// ── the old one ──

test('beat it back: the flower is yours, and it is not killed — it goes into the water', () => {
  const s = byLotus();
  look(s);
  assert.ok(said(s).includes('石頭'));
  pickText(s, '拔劍');
  assert.ok(s.rtFight);
  endRealFight(s, 'won');
  on(s);
  // it looks on while you choose how to pick it
  assert.equal(s.pending?.step, 'won');
  pickText(s, '一起摘走');
  on(s);
  assert.equal(has(s, 'xuanlian_hua'), 1);
  assert.ok(has(s, 'jiuye_lotus') >= 1, 'and its leaves');
  assert.equal(bloomAt(s), null, 'there is no more of it this summer');
  assert.equal(s.vars.hsd.yuan, 'fought');
});

test('beaten by it, you wake in the mud, hurt; the flower is still there, and so is it', () => {
  const s = byLotus();
  look(s);
  pickText(s, '拔劍');
  endRealFight(s, 'lost');
  assert.ok(s.player.injury >= 1);
  on(s);
  finish(s);
  assert.equal(has(s, 'xuanlian_hua'), 0);
  assert.ok(bloomAt(s) != null);
});

test('share it: the petals are yours, the heart of it is what it wants; and it gives you something for it', () => {
  const s = byLotus();
  look(s);
  assert.ok(said(s).includes('蓮蓬'), 'you can see what it is looking at');
  const mind = s.player.mind;
  pickText(s, '指一指花瓣');
  assert.ok(s.pending.result.text.includes('一直看到天黑'), 'begun by day, it is till nightfall');
  on(s);
  assert.equal(has(s, 'xuanlian_hua'), 1);
  assert.equal(has(s, 'xuan_lianzi'), 1);
  assert.equal(has(s, 'jiuye_lotus'), 0);
  assert.ok(s.player.mind > mind);
  assert.equal(s.vars.hsd.yuan, 'shared');
  assert.equal(bloomAt(s), null);
  const late = byLotus();
  late.tod = 22;
  look(late);
  pickText(late, '指一指花瓣');
  assert.ok(late.pending.result.text.includes('一直看到天亮') && late.tod === 6, 'and by night, till morning');
});

test('wait till it goes: at noon it does; and then how you pick it is between you and the flower', () => {
  for (const [how, mark] of [['只摘花瓣', 'shared'], ['一起摘走', 'took'], ['不摘', undefined]]) {
    const s = byLotus();
    s.tod = 15;
    const day = s.day;
    look(s);
    pickText(s, '等牠走開');
    on(s);
    assert.equal(s.pending?.step, 'alone', how);
    assert.ok(s.day === day + 1 && s.tod >= 11.5 && s.tod < 14, `${how}: noon of the next day (${s.day - day}, ${s.tod})`);
    const mind = s.player.mind;
    pickText(s, how);
    on(s);
    assert.equal(s.vars.hsd?.yuan, mark, how);
    assert.equal(has(s, 'xuanlian_hua'), mark ? 1 : 0, how);
    assert.equal(Math.sign(s.player.mind - mind), mark === 'shared' ? 1 : mark === 'took' ? -1 : 0, `${how}: ${s.player.mind - mind}`);
    assert.equal(bloomAt(s) != null, !mark, how);
  }
});

test('walk away, and nothing has changed; take your time over it, too: till the eighth month is out', () => {
  const s = byLotus();
  const before = JSON.stringify(s.player.items);
  look(s);
  choose(s, s.pending.choices.find((c) => c.text === '走開。').i);
  on(s);
  assert.equal(JSON.stringify(s.player.items), before);
  assert.ok(bloomAt(s) != null);
  look(s);
  assert.ok(open(s).length >= 4);
});

test('it remembers: shared with once, it makes room by itself; robbed once, it does not go into the water again, and wants you to sit with it seven days', () => {
  const next = (s) => {
    s.day = dayIn(summer(s, yearNow(s) + 1), 7);
    s.tod = 10;
    E.placeAt(s, ...LOTUS[bloomAt(s)].bank);
    resolvePending(s);
    s.queue = [];
    look(s);
  };
  const friend = byLotus();
  friend.vars.hsd = { yuan: 'shared', got: yearNow(friend) };
  next(friend);
  assert.ok(said(friend).includes('認得'));
  assert.ok(!open(friend).some((c) => c.includes('等牠')));
  pickText(friend, '摘花瓣');
  on(friend);
  assert.equal(has(friend, 'xuanlian_hua'), 1);
  for (const how of ['took', 'fought']) {
    const s = byLotus();
    s.vars.hsd = { yuan: how, got: yearNow(s) };
    next(s);
    assert.ok(!open(s).some((c) => c.includes('等牠')), how);
    assert.ok(open(s).some((c) => c.includes('拔劍')), how);
    const day = s.day;
    pickText(s, '指一指花瓣');
    assert.ok(s.pending.result.text.includes('第七天早上'), `${how}: the words for it`);
    on(s);
    assert.equal(s.day, day + 7, how);
    assert.equal(has(s, 'xuanlian_hua'), 1, how);
    assert.equal(s.vars.hsd.yuan, 'shared', `${how}: and that is that`);
  }
});

test('the flower takes no 丹方 to pick, and no realm either: a child of 煉氣 may share it', () => {
  const s = byLotus({ known: false });
  s.player.realm = 1;
  s.player.stage = 2;
  look(s);
  pickText(s, '指一指花瓣');
  on(s);
  assert.equal(has(s, 'xuanlian_hua'), 1);
});

test('the fight itself: it bites and holds, it spins at you in its shell; and it is beaten, not killed', () => {
  const s = byLotus();
  look(s);
  pickText(s, '拔劍');
  on(s);
  const C = CB.combatOf(s);
  let him = null;
  const moves = new Set();
  let held = false;
  for (let k = 0; k < 120 / DT && !s.pending; k++) {
    s.player.hp = 99999;
    E.step(s, DT, null);
    him ||= CB.beastsInWorld(s, 900).find((b) => b.kind === 'lao_yuan');
    if (him?.move) moves.add(him.move);
    if (C.me.held) held = true;
    if (him && him.hp < him.maxHp * 0.45 && k < 60 / DT) him.hp = him.maxHp * 0.45;
    if (him && k > 60 / DT) him.hp = Math.min(him.hp, him.maxHp * 0.05);
    if (him && k % 10 === 0) CB.strikeAt(s, him.uid);
  }
  assert.ok(him, 'it is in the fight');
  assert.ok(moves.has('yuan_bite') && moves.has('yuan_spin'), [...moves].join());
  assert.ok(held, 'its bite holds');
  assert.equal(s.pending?.step, 'start');
  assert.ok(said(s).length > 10);
  assert.notEqual(him.state, 'dead');
  on(s);
  assert.equal(s.pending?.step, 'won');
});

// ── 脈望 ──

/** In 蠹穴 by day, a little way off the hole it lies in. */
function atHoles({ tod = 10, ...o } = {}) {
  const s = atGate({ region: 'duxue', ...o });
  s.tod = tod;
  s.flags.recipe_huashen = true;
  // (nothing of the place's own about: what eats the sky is for another test)
  CB.combatOf(s).beasts = [];
  E.step(s, DT, null);
  return s;
}
const ring = (s) => maiOf(s);
const holeOf = (m) => HOLES.reduce((a, h) => (Math.hypot(h[0] - m.x, h[1] - m.y) < Math.hypot(a[0] - m.x, a[1] - m.y) ? h : a));
const toward = (s, x, y) => {
  const dx = x - s.world.x;
  const dy = y - s.world.y;
  const d = Math.hypot(dx, dy);
  return d < 3 ? null : { x: dx / d, y: dy / d };
};
/** From the inside out: between it and the middle of the dark it lies in, and then at it. */
function herd(s) {
  const m = ring(s);
  if (!m) return null;
  const [hx, hy] = holeOf(m);
  const r = Math.hypot(m.x - hx, m.y - hy) || 1;
  const [ux, uy] = [(m.x - hx) / r, (m.y - hy) / r];
  const mine = (s.world.x - hx) * ux + (s.world.y - hy) * uy;
  if (mine > r - 12 && r > 20) return toward(s, hx, hy);
  return toward(s, m.x, m.y);
}
function play(s, secs, brain = () => null, done = () => false) {
  for (let k = 0; k < secs / DT; k++) {
    s.player.hp = 99999;
    E.step(s, DT, brain(s));
    if (done(s)) return true;
    if (s.pending) return false;
  }
  return false;
}

test('it lies in the dark under one of the holes, and runs from you along the dark: in there you cannot lay hold of it', () => {
  const s = atHoles();
  const m = ring(s);
  assert.ok(m, 'there is one');
  const [hx, hy, hr] = holeOf(m);
  assert.ok(Math.hypot(m.x - hx, m.y - hy) < hr && darkAt(s, m.x, m.y));
  // (left alone it stays)
  const at = [m.x, m.y];
  play(s, 4);
  assert.ok(Math.hypot(ring(s).x - at[0], ring(s).y - at[1]) < 60);
  // come near: it is off; and while it is in the dark there is nothing to pick up
  let moved = 0;
  let was = [m.x, m.y];
  play(s, 12, (x) => toward(x, ring(x).x, ring(x).y), (x) => {
    const q = ring(x);
    moved += Math.hypot(q.x - was[0], q.y - was[1]);
    was = [q.x, q.y];
    if (darkAt(x, q.x, q.y)) assert.ok(!E.targetsNear(x).some((t) => t.kind === 'mai'), 'not in the dark');
    return false;
  });
  assert.ok(moved > 150, `it has run (${moved})`);
});

test('driven out into the light it goes stiff, and can be picked up; and there is not another for three years', () => {
  const s = atHoles();
  const can = (x) => E.targetsNear(x).some((t) => t.kind === 'mai' && t.d <= t.reach);
  assert.ok(play(s, 60, herd, can), 'herded from the inside out, it ends in the light');
  const m = ring(s);
  assert.ok(!darkAt(s, m.x, m.y));
  E.interact(s, E.targetsNear(s).find((t) => t.kind === 'mai'));
  assert.equal(has(s, 'maiwang'), 1);
  assert.ok(said(s).includes('神仙'), said(s));
  finish(s);
  assert.equal(ring(s), null);
  play(s, 3);
  assert.equal(ring(s), null);
  assert.ok(!maiHere(s));
  s.day += MAI.again - 2;
  play(s, 1);
  assert.equal(ring(s), null);
  s.day += 3;
  E.placeAt(s, ...NODES.duxue.at);
  resolvePending(s);
  play(s, 1);
  assert.ok(ring(s), 'another has eaten the two words three times');
});

test('let it lie in the light and it gets over it: it rolls back into the dark', () => {
  const s = atHoles();
  assert.ok(play(s, 60, herd, (x) => ring(x)?.state === 'stiff'));
  // (stand off)
  E.placeAt(s, ...NODES.duxue.at);
  resolvePending(s);
  assert.ok(play(s, 30, () => null, (x) => darkAt(x, ring(x).x, ring(x).y)), 'back in the dark');
});

test('by night it is dark everywhere, and there is no catching it — unless you carry a light of your own', () => {
  // (the night goes by as you run about in it: 元嬰's feet are quick)
  const s = atHoles({ tod: 20 });
  assert.ok(ring(s));
  const can = (x) => E.targetsNear(x).some((t) => t.kind === 'mai');
  assert.ok(!play(s, 8, (x) => toward(x, ring(x).x, ring(x).y), can), 'not without a light');
  assert.ok(s.tod >= 20 || s.tod < 5, 'still night');
  const lamp = Object.keys(ITEMS).find((id) => ITEMS[id].stats?.starlight);
  s.player.items[lamp] = 1;
  s.player.gear = { ...s.player.gear, relic: lamp };
  assert.ok(play(s, 40, (x) => toward(x, ring(x).x, ring(x).y), can), 'with one: as soon as its light falls on it');
});

test('it is only ever in 蠹穴; it is no beast to fight, and it is not in the save', () => {
  const s = atHoles();
  assert.ok(ring(s));
  assert.ok(!CB.beastsInWorld(s, 2000).some((b) => b.kind === 'maiwang'));
  assert.ok(!serialize(s).includes('"stiff"'));
  E.placeAt(s, ...NODES.luoxing.at);
  resolvePending(s);
  play(s, 0.5);
  assert.equal(ring(s), null);
  const east = atGate();
  play(east, 0.5);
  assert.equal(ring(east), null);
});

// ── the furnace ──

const stocked = (s) => Object.assign(s.player.items, { danlu: 1, xuanlian_hua: 1, maiwang: 1, wuseshi: 3 });

test('the furnace: one flower, one ring, three stones, a small fire; spoiled, the flower is gone — the ring and the stones do not burn', () => {
  const R = RECIPES.huashen_pill;
  assert.deepEqual(R.in, { xuanlian_hua: 1, maiwang: 1, wuseshi: 3 });
  const s = atGate();
  s.flags.recipe_huashen = true;
  stocked(s);
  assert.equal(brewWhy(s, 'huashen_pill'), null);
  assert.ok(zoneOf(s, 'huashen_pill') < Math.min(...Object.entries(RECIPES).filter(([id]) => id !== 'huashen_pill').map(([id]) => zoneOf(s, id))), 'the smallest fire of them all');
  for (const hits of [0, 1]) {
    stocked(s);
    s.player.mp = 99999;
    brew(s, 'huashen_pill', hits);
    assert.equal(has(s, 'huashen_pill'), 0);
    assert.deepEqual([has(s, 'xuanlian_hua'), has(s, 'maiwang'), has(s, 'wuseshi')], [0, 1, 3], `${hits} of three`);
    assert.ok(said(s).includes('脈望'), said(s));
    finish(s);
  }
  stocked(s);
  s.player.mp = 99999;
  brew(s, 'huashen_pill', 2);
  assert.equal(has(s, 'huashen_pill'), 1);
  assert.deepEqual([has(s, 'xuanlian_hua'), has(s, 'maiwang'), has(s, 'wuseshi')], [0, 0, 0]);
  finish(s);
  stocked(s);
  s.player.mp = 99999;
  brew(s, 'huashen_pill', 3);
  assert.equal(has(s, 'huashen_pill'), 3, 'held well throughout: two');
});

// ── at the gate ──

const odds = (s) => breakthroughInfo(s).parts.filter(([w]) => w.includes('化神丹'));

test('each is one in ten more at the gate of 化神, for good; the third is water, and is not wasted on you', () => {
  const s = atGate();
  s.player.items.huashen_pill = 3;
  // (each settles the heart a little, too: here there is no more of that to be had)
  s.player.mind = 100;
  assert.deepEqual(odds(s), []);
  const before = breakthroughInfo(s).chance;
  A.useItem(s, 'huashen_pill');
  finish(s);
  assert.equal(hsdEaten(s), 1);
  assert.deepEqual(odds(s).map(([, v]) => v), [0.1]);
  A.useItem(s, 'huashen_pill');
  finish(s);
  assert.deepEqual(odds(s).map(([, v]) => v), [0.2]);
  assert.ok(Math.abs(breakthroughInfo(s).chance - Math.min(0.95, before + 0.2)) < 1e-9);
  A.useItem(s, 'huashen_pill');
  assert.ok(said(s).includes('水'));
  finish(s);
  assert.equal(has(s, 'huashen_pill'), 1, 'still in your bag');
  assert.equal(hsdEaten(s), 2);
  // tried and failed: they still count
  s.player.xw = 0;
  assert.deepEqual(odds(s).map(([, v]) => v), [0.2]);
  assert.deepEqual(odds(migrate(JSON.parse(serialize(s)))).map(([, v]) => v), [0.2]);
});

test('below 元嬰 it is too strong; past the gate already, it is 修為', () => {
  const s = atGate();
  s.player.items.huashen_pill = 2;
  s.player.realm = 3;
  A.useItem(s, 'huashen_pill');
  finish(s);
  assert.equal(has(s, 'huashen_pill'), 2);
  s.player.realm = 5;
  s.player.stage = 0;
  s.player.xw = 0;
  A.useItem(s, 'huashen_pill');
  finish(s);
  assert.equal(has(s, 'huashen_pill'), 1);
  assert.ok(s.player.xw > 100000, `${s.player.xw}`);
  assert.equal(hsdEaten(s), 1, 'and it is one of your two');
});

// ── what you are told to do next ──

test('the guide: at the gate it says where the 丹方 is; with it read, what there is to do in the land you are in — and nothing once you have had your two', () => {
  const s = atGate();
  const bt = nextGoal(s);
  assert.equal(bt.key, 'bt');
  assert.ok(bt.why.includes('化神丹') && bt.why.includes('雲娘'), bt.why);
  const m = inSummer();
  assert.equal(nextGoal(m).key, 'hsd:lotus');
  assert.ok(nextGoal(m).why.includes(LOTUS[bloomAt(m)].name));
  m.day = dayIn(yearNow(m), 11);
  assert.equal(nextGoal(m).key, 'hsd:wall');
  m.flags.ym_wall = true;
  assert.equal(nextGoal(m).key, 'bt', 'nothing to do here before the next summer');
  const d = atHoles();
  assert.equal(nextGoal(d).key, 'hsd:mai');
  d.player.items.maiwang = 1;
  assert.equal(nextGoal(d).key, 'hsd:stone');
  d.player.items.wuseshi = 3;
  assert.equal(nextGoal(d).key, 'bt');
  d.player.items.xuanlian_hua = 1;
  assert.equal(nextGoal(d).key, 'hsd:brew');
  d.player.items = { huashen_pill: 1 };
  assert.equal(nextGoal(d).key, 'hsd:eat');
  d.player.items = {};
  d.vars.hsd = { eaten: 2 };
  assert.equal(nextGoal(d).key, 'bt');
  assert.ok(!nextGoal(d).why.includes('雲娘'), 'you have had your two');
});

test('the story of it is in the journal once you have read the 丹方, step by step', () => {
  const s = atGate();
  const mine = () => storiesOf(s).find((x) => x.id === 'hs_pill');
  assert.equal(mine(), undefined);
  s.flags.recipe_huashen = true;
  const now = mine();
  assert.ok(now && now.group === '化神');
  s.vars.hsd = { eaten: 2, yuan: 'shared' };
  s.vars.brewed = 1;
  assert.ok(mine().end, 'done');
});

test('a letter when it opens, if you asked for one: it wakes you from 閉關, once for each; and not when you have no more use for it', () => {
  const s = inSummer({ month: 2 });
  const lotus = () => A.wakers(s).filter((w) => w.why === 'lotus');
  assert.deepEqual(lotus(), []);
  s.flags.ym_heard = true;
  s.seen.ym_hut = { n: 1, last: 0 };
  startEvent(s, 'ym_wall', { data: { poi: 'ym_hut' } });
  pickText(s, '捎個信');
  finish(s);
  const [w] = lotus();
  assert.ok(w && w.at <= dayIn(yearNow(s), 6, 1) && w.at >= s.day, JSON.stringify(w));
  assert.ok(w.say.length > 4);
  w.mark();
  assert.ok(lotus().every((x) => x.at > w.until), 'the next is the next one');
  s.vars.hsd = { ...s.vars.hsd, eaten: 2 };
  assert.deepEqual(lotus(), []);
  // and it can be taken back
  delete s.vars.hsd.eaten;
  startEvent(s, 'ym_wall', { data: { poi: 'ym_hut' } });
  pickText(s, '不用再');
  finish(s);
  assert.deepEqual(lotus(), []);
});

test('no words of the code in any of it, and none that 3.2 keeps to itself', () => {
  const texts = [];
  for (const yuan of [undefined, 'shared', 'took', 'fought']) {
    for (const tod of [10, 22]) {
      for (const realm of [1, 4, 5]) {
        const s = byLotus();
        s.tod = tod;
        s.player.realm = realm;
        s.player.stage = 0;
        if (yuan) s.vars.hsd = { yuan };
        for (let pick = 0; pick < 5; pick++) {
          const x = migrate(JSON.parse(serialize(s)));
          E.ensureWorld(x);
          startEvent(x, 'ym_lotus', { data: { poi: `ym_lotus_${bloomAt(x)}` } });
          for (let guard = 0; x.pending && guard < 12; guard++) {
            texts.push(said(x), ...(x.pending.choices || []).map((c) => c.text));
            if (x.rtFight) break;
            if (x.pending.result || x.pending.notice) continueEvent(x);
            else {
              const list = x.pending.choices.filter((c) => !c.disabled);
              const c = list[Math.min(pick, list.length - 1)];
              pickText(x, c.text);
              if (x.rtFight) endRealFight(x, pick % 2 ? 'won' : 'lost');
            }
          }
        }
      }
    }
  }
  for (const id of ['xuanlian_hua', 'maiwang', 'xuan_lianzi', 'huashen_pill']) texts.push(ITEMS[id].name, ITEMS[id].desc);
  assert.ok(texts.length > 200);
  for (const t of texts) {
    assert.ok(!NOT_WORDS.test(t), t);
    assert.ok(!/劍仙|師徒|徒弟|紙的背面|飛升/.test(t), t);
  }
});
