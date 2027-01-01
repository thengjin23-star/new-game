// (3.1) 換代 (docs/3.1重抄做法.md 一): who goes, when, and what you are told; who comes after them, and what is handed on.
// These are the promises made to whoever has an old save: nobody is gone when it is opened; one at a time, each told of
// long before; what is not finished between you is waited for, and then handed to you; the shops go on; nothing you have
// is taken.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DAYS_PER_YEAR, dayAt } from '../src/core/calendar.js';
import { parseSave, serialize } from '../src/core/save.js';
import { advance, newReport } from '../src/core/time.js';
import { startEvent } from '../src/core/events.js';
import * as A from '../src/core/actions.js';
import { ITEMS, SHOPS } from '../src/content/items.js';
import { EVENTS } from '../src/content/index.js';
import { LAST } from '../src/content/lives.js';
import { WHO } from '../src/content/events/lives.js';
import { HEIRS, LINE, bioOf, kinOf, sameAgain, saysOf, whoNow } from '../src/world/heirs.js';
import { LIVES, LIVES_FROM, NOTICE_DAYS, WAIT_DAYS, heirOf, knownAs, leftFor, livesOf, openWith } from '../src/world/lives.js';
import { NAMED } from '../src/world/npcs.js';
import { NODES, mapOf } from '../src/world/map.js';
import { POIS } from '../src/world/places.js';
import { useMap } from '../src/world/atlas.js';
import { nextGoal } from '../src/world/guide.js';
import { keeperOf, KEEPERS } from '../src/world/speakers.js';
import { fresh, resolvePending, waitUntil } from './helpers.js';
import { put } from './heirkit.js';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const SAVES = ['1.3', '2.0', '2.1-sea', '2.1', '2.2-guixu', '2.2', '2.3.1', '2.3.1-by', '3.0-tq', '3.0-hs'];
const ALL = Object.keys(LIVES);

/** A life that lasts, on the first day of a year, knowing whom it knows (all of them, unless said) so well. */
function late(year = 51, { seed = 31, known = ALL, favor = 20, realm = 5 } = {}) {
  const s = fresh(seed);
  Object.assign(s.flags, { opening_done: true, chapter1_done: true });
  Object.assign(s.player, { realm, stage: 0, ls: 500 });
  s.day = dayAt(year);
  for (const id of known) if (s.npcs[id]) Object.assign(s.npcs[id], { met: true, favor });
  s.sched = [];
  return s;
}
/** Days going by, ten at a time, whatever comes up let go by; each: something to look at on the way. */
function years(s, n, each = null) {
  for (let i = 0; i < n * 36 && !s.dead; i++) {
    advance(s, 10, 'travel', newReport());
    s.pending = null;
    each?.(s);
  }
}
const alive = (s) => Object.values(s.npcs).filter((n) => n.named && !n.heir && n.alive).map((n) => n.id).sort();

test('the tables hold together: who goes, who comes after, and what is said of each', () => {
  for (const id of ALL) {
    assert.ok(NAMED[id] || id === 'a_tu', id);
    const L = LAST[id];
    for (const k of ['from', 'title', 'letter', 'told', 'first', 'again', 'ask', 'talk', 'keep', 'todo', 'last', 'dawn', 'gone', 'grave', 'star']) {
      if (k === 'todo' && ['song_he', 'a_tu', 'shigu'].includes(id)) continue; // (nothing is ever left open with these)
      assert.ok(L[k], `${id}.${k}`);
    }
    assert.ok(EVENTS[`lv_bye_${id}`], `a goodbye for ${id}`);
    // whoever may come after them is who may hand you what they left
    const after = Object.keys(HEIRS).filter((h) => HEIRS[h].of === id);
    if (id === 'a_tu') after.push('h_guan');
    if (id === 'deng_sou') after.push('lin_chen');
    assert.deepEqual([...WHO[id]].sort(), after.sort(), `${id}: whoever comes after`);
    for (const by of WHO[id]) {
      assert.ok(EVENTS[`lv_late_${id}${by === WHO[id][0] ? '' : `_${by}`}`], `${by} has something of ${id}'s to give`);
      assert.ok(L.late, `${id}.late`);
    }
  }
  assert.deepEqual(Object.keys(WHO).sort(), [...ALL].sort());
  // three to a line, and the fourth is the first over again, to the letter
  for (const [h, H] of Object.entries(HEIRS)) {
    const line = H.once ? 1 : LINE - 1;
    const names = [];
    for (let g = 1; g <= line; g++) {
      const k = kinOf(h, g);
      names.push(k.name);
      assert.ok(k.bio && ['男', '女'].includes(k.gender), `${h}#${g}`);
      assert.ok(saysOf({ id: h, gen: g, heir: true, of: H.of }) || H.once, `${k.name} has something to say in passing`);
    }
    assert.equal(new Set(names).size, names.length, `${h}: no two of one name`);
    if (H.once) continue;
    const again = kinOf(h, LINE);
    assert.equal(again.name, NAMED[H.of].name);
    assert.equal(again.title, NAMED[H.of].title);
    const said = NAMED[H.of].bio;
    assert.equal(bioOf({ id: h, gen: LINE, heir: true, of: H.of }, { day: 90000 }), typeof said === 'function' ? said({ day: 0 }) : said);
    assert.equal(kinOf(h, LINE + 1).name, names[0], 'and round again');
    assert.ok(sameAgain({ id: h, gen: LINE, heir: true }) && !sameAgain({ id: h, gen: 2, heir: true }));
  }
  // no name twice in all the lines, nor one of the people who are there already
  const every = Object.keys(HEIRS).flatMap((h) => HEIRS[h].kin.map((k) => k[0]));
  assert.equal(new Set(every).size, every.length);
  const theirs = new Set(Object.values(NAMED).map((n) => n.name));
  for (const x of every) assert.ok(!theirs.has(x) || x === '阿土', x);
});

test('an old save opened: nobody is gone, and nobody goes for a year and a half', () => {
  for (const v of SAVES) {
    for (const year of [null, 60, 120, 200]) {
      const s = parseSave(fixture(`save-${v}.json`));
      Object.assign(s.player, { realm: 5, stage: 0 });
      s.pending = null;
      s.secl = null;
      if (year != null) s.day = Math.max(s.day, dayAt(year));
      useMap(s.world?.map || 'donghuang');
      const before = alive(s);
      const items = JSON.stringify(s.player.items);
      const was = s.day;
      assert.equal(s.vars.lives, undefined, 'the opening itself starts nothing');
      const letters = [];
      years(s, 1.5, (x) => { if (x.vars.lives?.now) letters.push(x.day); });
      // (the stories of before go on as they went: 松鶴 may fail at 築基, and that is another matter)
      const gone = before.filter((id) => s.vars.lives?.gone[id]);
      if (was > LIVES_FROM + 30) {
        assert.deepEqual(gone, [], `${v} in year ${year}: nobody yet`);
        assert.ok(!before.some((id) => s.npcs[id].went === 'age'), v);
        if (letters.length) assert.ok(letters[0] - was >= 170, 'half a year at least before the first word');
      }
      for (const [id, n] of Object.entries(JSON.parse(items))) assert.ok(id === 'x' || (s.player.items[id] || 0) >= n, `${v}: ${ITEMS[id]?.name} is still there`);
    }
  }
});

test('one at a time, each told of a year before, months between them; and somebody in every place the same day', () => {
  const s = late(51);
  const told = {};
  const order = [];
  let last = null;
  years(s, 170, () => {
    const L = s.vars.lives;
    if (!L) return assert.ok(s.day <= LIVES_FROM + 10);
    if (L.now && !told[L.now.id]) {
      told[L.now.id] = L.now.told;
      order.push(L.now.id);
      if (last) assert.ok(L.now.told - last >= 110, `${L.now.id}: not on the heels of the one before`);
      assert.ok(s.npcs[L.now.id].alive, 'told while they are here');
    }
    for (const [id, g] of Object.entries(L.gone)) {
      if (id === 'a_tu' && g.how === 'unknown') continue; // (never met here: he came to the temple on his own)
      assert.ok(told[id] != null, `${id} did not go unsaid`);
      assert.ok(g.day - told[id] >= NOTICE_DAYS, `${id}: a year's notice`);
      if (g.day > (last || 0)) last = g.day;
    }
  });
  for (const id of ALL) assert.ok(!s.npcs[id]?.alive, `${id} has gone by 3233`);
  assert.equal(order[0], 'bing_sou');
  assert.equal(order.at(-1), 'gu_yuan');
  // everyone near the year the tables say (what is late is late by months, not decades)
  for (const id of order) {
    const by = dayAt(LIVES[id].year - 3012, LIVES[id].month);
    assert.ok(s.vars.lives.gone[id].day >= by - 1 && s.vars.lives.gone[id].day <= by + 3 * DAYS_PER_YEAR, `${id}: ${s.vars.lives.gone[id].day - by} days after their day`);
  }
  // somebody keeps every place that needs keeping
  for (const id of ALL) {
    if (!heirOf(s, id)) continue;
    const n = whoNow(s, id);
    assert.ok(n?.alive && n.loc, `${id}: ${n?.name}`);
    assert.ok(NODES[n.loc], n.loc);
  }
});

test('those you never met go without a word, and whoever is there when you come has always been there', () => {
  const s = late(51, { known: [] });
  years(s, 32);
  const L = s.vars.lives;
  assert.ok(L.gone.bing_sou && L.gone.lao_qin && L.gone.kang_tuotou);
  for (const [id, g] of Object.entries(L.gone)) assert.equal(g.how, 'unknown', id);
  assert.equal(L.now, null);
  assert.equal(L.letters.length, 0);
  for (const id of Object.keys(L.gone)) assert.ok(!s.rumors.some((r) => r.kind === 'life' && r.ref === id), `no talk of ${id}`);
  assert.equal(s.flags.lives_begun, undefined, 'and the book has not stirred for you');
  // not all in one week
  const days = Object.values(L.gone).map((g) => g.day).sort((a, b) => a - b);
  for (let i = 1; i < days.length; i++) assert.ok(days[i] - days[i - 1] >= 20);
});

test('what is not finished between you is waited for, three years and no more; and those with nothing open go first', () => {
  const s = late(51, { known: ['bing_sou', 'lao_qin'], favor: 0 });
  s.flags.bingsou_met = true; // (冰叟 wants to hear of the fish)
  assert.ok(openWith(s, 'bing_sou'));
  assert.equal(knownAs(s, 'bing_sou'), 'well', 'something open is reason enough to write');
  let toldAt = null;
  years(s, 8, () => { if (s.vars.lives?.now?.id === 'bing_sou') toldAt ??= s.vars.lives.now.told; });
  const g = s.vars.lives.gone;
  assert.ok(g.bing_sou.day - toldAt >= WAIT_DAYS && g.bing_sou.day - toldAt <= WAIT_DAYS + 12, `${g.bing_sou.day - toldAt}`);
  assert.equal(g.bing_sou.how, 'none');

  // done in time, he goes on his own day
  const t = late(51, { known: ['bing_sou'], favor: 0 });
  t.flags.bingsou_met = true;
  years(t, 2, () => { if (t.vars.lives?.now) t.flags.bingsou_told = true; });
  years(t, 1.2);
  assert.ok(t.vars.lives.gone.bing_sou, 'nothing left to wait for');

  // a late save, with one waited on and others not: he is the last of them
  const u = late(200, { known: ['bing_sou', 'kang_tuotou', 'han_san'] });
  u.flags.kang_asked = true;
  const order = [];
  years(u, 12, () => { const id = u.vars.lives?.now?.id; if (id && order.at(-1) !== id) order.push(id); });
  assert.deepEqual(order, ['bing_sou', 'han_san', 'kang_tuotou']);
});

test('the letter, the visit, the night: said goodbye to, stayed with, gone', () => {
  const x = late(52, { known: ['yue_niang'], favor: 40 });
  // nothing left open with her
  Object.assign(x.flags, { yue_story: true, yue_closure: true });
  while (!x.vars.lives?.now && x.day < dayAt(70)) {
    advance(x, 1, 'travel', newReport());
    if (!x.vars.lives?.now) x.pending = null;
  }
  assert.equal(x.vars.lives.now.id, 'yue_niang');
  assert.ok(x.vars.lives.now.letter);
  assert.ok(x.sched.some((e) => e.ev === 'lv_letter'), 'her letter is on its way');
  startEvent(x, 'lv_letter', { data: { id: 'yue_niang' } });
  assert.match(x.pending.text, /月娘/);
  resolvePending(x);
  // the top of the screen says where to go
  x.sched = [];
  assert.match(nextGoal(x).key, /^life:yue_niang$/);
  assert.match(nextGoal(x).text, /月娘/);
  // go and sit with her
  startEvent(x, 'lv_bye_yue_niang', { npcId: 'yue_niang' });
  const ask = x.pending.choices.find((c) => !/今晚|說點別的|改天/.test(c.text));
  assert.ok(ask, 'something to say');
  assert.ok(!x.pending.choices.some((c) => c.text.includes('今晚不走了')), 'not before you have sat down');
  resolvePending(x, (o) => o.find((c) => c.text === ask.text) || o.find((c) => c.text.includes('今晚不走了')) || o[0]);
  assert.ok(!x.npcs.yue_niang.alive, 'that night was hers');
  assert.equal(x.vars.lives.gone.yue_niang.how, 'with');
  assert.ok(x.vars.lives.keep.yue_niang, 'she gave you something');
  assert.ok(!leftFor(x, 'yue_niang'), 'and nothing is waiting anywhere');
  const heir = whoNow(x, 'yue_niang');
  assert.equal(heir.name, '月牙');
  assert.ok(heir.met && heir.favor > 10, 'whoever sat there with you knows your face');
});

test('you did not go: it is handed to you afterwards, by whoever is there, however many hands it has been through', () => {
  for (const wait of [1, 140]) {
    const s = late(51, { known: ['yan_bo'], favor: 30, realm: 6 });
    s.player.realm = 5;
    Object.assign(s.flags, { gu_task: true, gu_cleared: true });
    years(s, 20 + wait);
    assert.ok(leftFor(s, 'yan_bo'));
    const heir = whoNow(s, 'yan_bo');
    assert.equal(heir.gen > 1, wait > 100, heir.name);
    // the guide knows of it, once nothing else presses
    Object.assign(s.world, { map: mapOf(heir.loc) });
    s.player.loc = heir.loc;
    s.sched = [];
    s.pending = null;
    A.visit(s, heir.id, { near: true });
    assert.ok(s.pending, 'there is something to say');
    let guard = 0;
    while (s.pending && s.pending.id !== 'lv_late_yan_bo' && guard++ < 6) {
      resolvePending(s);
      A.visit(s, heir.id, { near: true });
    }
    assert.equal(s.pending?.id, 'lv_late_yan_bo', `${heir.name} hands it over`);
    resolvePending(s);
    assert.ok(s.vars.lives.keep.yan_bo && !leftFor(s, 'yan_bo'));
    useMap('donghuang');
  }
});

test('every shop has its wares still, whoever stands behind the counter', () => {
  const s = late(51);
  const stock = JSON.stringify(Object.fromEntries(Object.entries(SHOPS).map(([k, v]) => [k, [v.stock, v.recipes]])));
  for (const [shop, k] of Object.entries(KEEPERS)) if (typeof k === 'string') assert.equal(keeperOf(s, shop)?.id, k);
  years(s, 170);
  assert.equal(JSON.stringify(Object.fromEntries(Object.entries(SHOPS).map(([k, v]) => [k, [v.stock, v.recipes]]))), stock);
  for (const [shop, k] of Object.entries(KEEPERS)) {
    const now = keeperOf(s, shop);
    assert.ok(now, `${shop}: somebody`);
    if (typeof k !== 'string' || !LIVES[k]) continue;
    assert.equal(HEIRS[now.id].of, k, `${shop}: whoever came after ${NAMED[k].name}`);
    assert.ok(s.npcs[now.id].alive);
  }
});

test('…and the shop says who that is: over its wares, and when something is made for you', () => {
  const at = (s, map, shop) => {
    s.world.map = map;
    useMap(map);
    const p = POIS.find((x) => x.action === 'shop' && (x.shop || NODES[x.region]?.shop) === shop);
    Object.assign(s.world, { x: p.x, y: p.y });
    s.vars.sky = 'clear';
  };
  const make = (s, id) => {
    const c = ITEMS[id].craft;
    s.player.ls = 99999;
    for (const [k, n] of Object.entries(c.items)) s.player.items[k] = n;
    s.pending = null;
    A.craft(s, id);
    return s.pending.text;
  };
  for (const [map, shop, id, first, piece] of [['nanling', 'qingzhu', 'h_gu', '阿蘿', 'silk_vest'], ['ximo', 'yuequan', 'h_yi', '月娘'], ['ximo', 'caravan', 'h_tuo', '康駝頭', 'jiao_armor'], ['guixu', 'jingluo', 'h_mao', '拾骨人', 'jinggu_armor']]) {
    const s = late(30);
    at(s, map, shop);
    assert.equal(A.keeperHere(s), first, `${shop}: as it was`);
    for (const gen of [1, 2, 3, 4]) {
      const x = late(200);
      put(x, id, gen);
      at(x, map, shop);
      const n = x.npcs[id];
      assert.equal(A.keeperHere(x), n.name, `${shop}, ${gen}`);
      if (!piece) continue;
      const t = make(x, piece);
      assert.ok(t.includes(n.name), t);
      if (gen < 4) assert.ok(!t.includes(first), t); // (the fourth is called as the first was)
      assert.doesNotMatch(t.replace(/老人[^，。]*|他的鞍子/g, ''), n.gender === '女' ? /他/ : /她/, `${n.name} (${n.gender}): ${t}`);
      assert.doesNotMatch(t, /[{}]|undefined/);
    }
  }
  // those of no name are who they always were
  const s = late(200);
  useMap('donghuang');
  s.world.map = 'donghuang';
  const p = POIS.find((x) => x.action === 'shop');
  Object.assign(s.world, { x: p.x, y: p.y });
  assert.equal(A.keeperHere(s), A.shopHere(s).keeper);
});

test('the guide: a letter first of all for a few days, then in its turn, and again in the last month', () => {
  const s = late(52, { known: ['han_san'], favor: 30 });
  Object.assign(s.flags, { nanling_crossed: true, ximo_crossed: true, beiyuan_crossed: true, zhongzhou_crossed: true });
  while (!s.vars.lives?.now) {
    advance(s, 1, 'travel', newReport());
    s.pending = null;
  }
  s.sched = [];
  assert.equal(nextGoal(s).key, 'life:han_san');
  assert.match(nextGoal(s).text, /^南嶺・.*韓三/);
  assert.match(nextGoal(s).why, /一年左右/);
  const { due, told } = s.vars.lives.now;
  // (work taken on goes before it, while there is time)
  s.day = due - 20;
  assert.equal(nextGoal(s).key, 'life:han_san');
  assert.match(nextGoal(s).why, /一個月不到/);
  // said goodbye, with nothing open: no more of it
  livesOf(s).bye.han_san = told + 5;
  assert.notEqual(nextGoal(s).key, 'life:han_san');
  // …but with his bundle still in your bag there is
  s.player.items.han_pack = 1;
  s.day = told + 2;
  assert.equal(nextGoal(s).key, 'life:han_san');
  assert.match(nextGoal(s).why, /還有一件事沒有做完/);
});

test('news of them still comes round when the list of rumours has long been full; and 「這些年」 when you come out after years', () => {
  const s = late(64, { known: ['yan_bo', 'song_fuzi', 'liao_kong'], favor: 30 });
  s.rumors = Array.from({ length: 150 }, (_, i) => ({ day: s.day - 10, text: `舊聞${i}`, kind: 'misc' }));
  livesOf(s).next = s.day; // (some years into it)
  const from = s.day;
  waitUntil(s, from + 9 * DAYS_PER_YEAR);
  assert.equal(s.rumors.length <= 150, true);
  assert.ok(s.rumors.some((r) => r.kind === 'life' && r.day > from), 'the newest of them is there');
  const L = s.vars.lives;
  assert.ok(L.log.some((x) => x.kind === 'gone' && x.day > from));
  startEvent(s, 'lv_years', { data: { from, days: s.day - from, letters: L.letters.map((x) => x.id) } });
  assert.match(s.pending.text, /你在裡面坐了九年/);
  assert.match(s.pending.text, /走了。/);
  resolvePending(s);
});

test('a save in the middle of it is written, read, and goes on the same', () => {
  const s = late(52);
  years(s, 30);
  const t = parseSave(serialize(s));
  assert.deepEqual(t.vars.lives, s.vars.lives);
  assert.deepEqual(Object.keys(t.npcs).sort(), Object.keys(s.npcs).sort());
  for (const [id, n] of Object.entries(s.npcs)) if (n.heir) assert.deepEqual(t.npcs[id], n);
  years(s, 40);
  years(t, 40);
  assert.deepEqual(t.vars.lives.gone, s.vars.lives.gone);
});

test('every word of it can be said, whatever was done and not done', () => {
  const flags = ['bingsou_told', 'mine_cleared', 'alan_closure', 'yue_closure', 'kang_paid', 'gu_cleared', 'a_shui_saved', 'bizhang_gu', 'song_told', 'song_last', 'liaokong_told', 'laoqin_beacon', 'han_pack_returned', 'sun_revealed', 'sun_master_done', 'sys_awakened', 'ring_touched', 'lin_ring_thrown', 'lg_side', 'shigu_whale', 'dengsou_story'];
  for (const some of [[], flags, flags.filter((_, i) => i % 2), flags.filter((_, i) => i % 3 === 0)]) {
    const s = late(60, { favor: 40 });
    s.sys.bound = true;
    for (const f of some) s.flags[f] = true;
    for (const id of ALL) {
      if (!s.npcs[id]) continue;
      for (const ev of [`lv_bye_${id}`, 'lv_night', 'lv_letter', 'lv_called']) {
        const t = parseSave(serialize(s));
        livesOf(t).now = { id, told: t.day, due: t.day + 360, letter: true };
        startEvent(t, ev, { npcId: id, data: { id } });
        assert.ok(t.pending.title && !/undefined|\[object|NaN/.test(t.pending.title + t.pending.text), `${ev} ${id}: ${t.pending.text}`);
        resolvePending(t, (o) => o[0]);
      }
      const t = parseSave(serialize(s));
      Object.assign(t.npcs[id], { alive: false, diedDay: t.day, went: 'age', wentAt: t.npcs[id].loc });
      livesOf(t).gone[id] = { day: t.day, how: 'none', well: true };
      startEvent(t, 'lv_grave', { data: { poi: `gr_${id}` } });
      assert.ok(!/undefined|\[object|NaN/.test(t.pending.title + t.pending.text), `${id}'s grave: ${t.pending.text}`);
      resolvePending(t);
    }
  }
});
