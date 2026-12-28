// (3.1) what the ones who came after say (content/heirs.js, content/events/heirs.js): each their own words; whatever the
// first of them still had for you, from any of them; and the fourth, who is the first over again, to the letter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAYS_PER_YEAR, dayAt } from '../src/core/calendar.js';
import { choose, continueEvent, resolve, startEvent } from '../src/core/events.js';
import * as A from '../src/core/actions.js';
import { EVENTS } from '../src/content/index.js';
import { TALK } from '../src/content/heirs.js';
import { HEIRS, LINE, kinOf } from '../src/world/heirs.js';
import { livesOf } from '../src/world/lives.js';
import { NAMED } from '../src/world/npcs.js';
import { ALL, late, put } from './heirkit.js';
import { fresh } from './helpers.js';

const PLACES = Object.keys(TALK);
/** Whose visit each of these takes over. */
const FIRSTS = {
  h_zhai: 'zhai_elder', h_gu: 'zhai_luo', h_lie: 'zhai_shan', h_ling: 'pass_han', h_sui: 'xm_laoqin', h_tuo: 'xm_kang',
  h_yi: 'xm_yueniang', h_bei: 'xm_songfuzi', h_deng: 'xm_liaokong', h_bao: 'ht_master', h_lang: 'bl_alan', h_ming: 'bm_bingsou',
  h_chun: 'town_pharmacy', h_guan: 'temple_lesson', h_sg: 'shangguan_talk', h_xie: 'xie_talk', h_mao: 'shigu_talk', h_ta: 'dengsou_talk',
};

/** No echoes, please: they have a test of their own. */
const hush = (s) => { livesOf(s).echo = [0, 0, 0, 0]; return s; };
/** Go up to them and say something. */
function sit(s, id) {
  s.pending = null;
  s.sched = [];
  A.visit(s, id, { near: true });
  return s.pending;
}
const has = (s, text) => s.pending.choices.find((c) => c.text === text && !c.disabled);
/** Take the choice of these words; what came of it. */
function say(s, text) {
  const c = has(s, text);
  assert.ok(c, `「${text}」 in ${s.pending.id}: ${s.pending.choices.map((x) => x.text).join(' / ')}`);
  choose(s, c.i);
  return s.pending.result;
}
/** What changed hands: marks, things, 靈石. */
function got(s, act) {
  const flags = { ...s.flags };
  const items = { ...s.player.items };
  const ls = s.player.ls;
  const r = act();
  const more = {};
  for (const k of new Set([...Object.keys(items), ...Object.keys(s.player.items)])) {
    const d = (s.player.items[k] || 0) - (items[k] || 0);
    if (d) more[k] = d;
  }
  return { r, flags: Object.keys(s.flags).filter((k) => s.flags[k] && !flags[k]).sort(), items: more, ls: s.player.ls - ls };
}

test('every place has somebody to talk to', () => {
  assert.deepEqual([...PLACES].sort(), Object.keys(HEIRS).sort(), 'words for everyone who may come after');
  for (const id of PLACES) {
    const T = TALK[id];
    const line = HEIRS[id].once ? 1 : LINE - 1;
    for (const k of ['first', 'again', 'ask']) assert.equal(T[k].length, line, `${id}.${k}: one for each`);
    assert.equal(T.work.out.length, line, `${id}.work`);
    assert.ok(EVENTS[`hv_${id}`], `a card for ${id}`);
    for (let gen = 1; gen <= line; gen++) {
      const s = late(120);
      const n = put(s, id, gen);
      sit(s, id);
      assert.equal(s.pending?.id, `hv_${id}`, `${n.name}: ${s.pending?.title}`);
      assert.equal(s.pending.title, n.name);
      assert.ok(s.npcs[id].met, `${n.name} knows you from then on`);
    }
  }
});

test('the first time, one thing; after that, others; and a new face starts again', () => {
  for (const id of PLACES) {
    const s = late(120);
    const n = put(s, id, 1);
    const first = sit(s, id).text;
    assert.ok(first.includes(resolve(TALK[id].first[0], s, {}) || '') || typeof TALK[id].first[0] === 'function', `${n.name}: ${first}`);
    const later = new Set();
    for (let d = 0; d < 6; d++) {
      s.day += 1;
      later.add(sit(s, id).text);
    }
    assert.ok(!later.has(first), `${n.name} does not say it all over again`);
    assert.ok(later.size >= 2, `${n.name} has more than one other thing to say: ${later.size}`);
    if (HEIRS[id].once) continue;
    s.npcs[id].alive = false;
    const two = put(s, id, 2);
    const again = sit(s, id).text;
    assert.notEqual(again, first);
    assert.ok(!later.has(again), `${two.name}: words of their own`);
  }
});

test('one question for each of them, answered once', () => {
  for (const id of PLACES) {
    for (let gen = 1; gen <= (HEIRS[id].once ? 1 : LINE - 1); gen++) {
      const s = hush(late(120));
      const n = put(s, id, gen);
      sit(s, id);
      const q = resolve(TALK[id].ask[gen - 1][0], s, {});
      const r = say(s, q);
      assert.ok(r.text.length > 20, `${n.name}: ${r.text}`);
      assert.ok(n.favor > 0, `${n.name} thinks the better of you`);
      sit(s, id);
      assert.ok(!has(s, q), `${n.name}: asked and answered`);
    }
  }
});

test('they remember who was there when the one before them went', () => {
  for (const id of PLACES) {
    if (!TALK[id].knows) continue;
    for (const how of ['with', 'bye']) {
      const s = late(120);
      const of = id === 'h_guan' ? 'song_he' : HEIRS[id].of;
      put(s, id, 1, { met: true, favor: 5 });
      livesOf(s).gone[of] = { day: s.day - 40, how, well: true };
      livesOf(s).keep[of] = '（給過了）';
      const text = sit(s, id).text;
      assert.ok(!text.includes(resolve(TALK[id].first[0], s, {})) || typeof TALK[id].first[0] === 'function');
      const want = typeof TALK[id].knows === 'function' ? TALK[id].knows(s, s.npcs[id], how) : TALK[id].knows;
      assert.ok(text.startsWith(want), `${id} ${how}: ${text}`);
    }
  }
});

test('one who had heard of you says so (the one before them knew you well)', () => {
  for (const id of PLACES) {
    if (HEIRS[id].once) continue;
    const s = late(120);
    put(s, id, 2);
    const plain = sit(s, id).text;
    const t = late(120);
    put(t, id, 2);
    (livesOf(t).past ||= []).push({ id, name: kinOf(id, 1).name, gen: 1, day: t.day - 5, favor: 40 });
    const known = sit(t, id).text;
    assert.ok(known.length > plain.length, `${id}: ${known}`);
    assert.ok(known.startsWith(plain.slice(0, 20)), `${id}: ${known}`);
  }
});

// ── what the first of them had for you ──

/** key: how things stand when it is yours to ask for (s, whoever keeps the place). */
const STANDS = {
  gu_task: () => {},
  yanbo_story: (s) => { s.flags.gu_task = true; },
  yanbo_cave: (s) => { s.flags.houtu_read = true; },
  gu_nest_told: (s) => { s.flags.gu_task = true; s.vars.kills = { gu_mother: 1 }; },
  gu_cleared: (s) => { Object.assign(s.flags, { gu_task: true, gu_nest_burned: true }); s.vars.kills = { gu_mother: 1 }; },
  luo_told: (s) => { s.flags.well_seen = true; },
  bizhang_gu: (s) => { s.flags.gu_cleared = true; },
  recipe_bizhang: (s) => { s.player.items.zhangling_zhi = 2; },
  a_shui_lost: () => {},
  a_shui_saved: (s) => { Object.assign(s.flags, { a_shui_lost: true, a_shui_found: true }); },
  han_told: () => {},
  laoqin_story: () => {},
  laoqin_promise: (s) => { s.flags.laoqin_story = true; },
  laoqin_beacon: (s) => { Object.assign(s.flags, { laoqin_story: true, laoqin_promise: true, west_beacon_lit: true }); },
  kang_asked: () => {},
  kang_paid: [
    (s) => { Object.assign(s.flags, { kang_asked: true, vulture_done: true, vulture_spared: true }); },
    (s) => { Object.assign(s.flags, { kang_asked: true, vulture_done: true, vulture_killed: true }); },
  ],
  kang_west: (s, id) => { s.npcs[id].favor = 12; },
  yue_story: () => {},
  yue_closure: [
    (s) => { Object.assign(s.flags, { yue_story: true, vulture_killed: true }); },
    (s) => { Object.assign(s.flags, { yue_story: true, vulture_spared: true }); },
  ],
  song_story: () => {},
  song_told: (s) => { Object.assign(s.flags, { song_story: true, read_stele_city: true }); },
  song_last: (s) => { Object.assign(s.flags, { song_story: true, song_told: true, read_stele_farewell: true }); },
  liaokong_story: () => {},
  liaokong_told: (s) => { Object.assign(s.flags, { liaokong_story: true, shatuo_task: true, shatuo_rest: true }); },
  sarira_given: (s) => { Object.assign(s.flags, { shatuo_rest: true, liaokong_told: true }); s.player.items.sarira = 1; },
  sarira_kept: (s) => { Object.assign(s.flags, { shatuo_rest: true, liaokong_told: true }); s.player.items.sarira = 1; },
  mine_asked: () => {},
  mine_cleared: (s) => { s.flags.mine_asked = true; s.vars.kills = { silk_queen: 1 }; },
  huo_chen: (s) => { s.flags.chen_met = true; },
  alan_asked: () => {},
  alan_closure: (s) => { s.flags.alan_asked = true; s.player.items.alan_knife = 1; },
  bingsou_met: () => {},
  bingsou_told: (s) => { s.flags.kun_seen = true; },
  sun_past: (s, id) => { s.flags.sun_revealed = true; s.npcs[id].favor = 15; },
  sun_master_done: (s) => { Object.assign(s.flags, { sun_revealed: true, sun_past: true }); s.player.items.ge_letter = 1; },
  sg_met: () => {},
  shigu_met: () => {},
  shigu_whale: (s) => { s.flags.shigu_met = true; },
  shigu_aobei: (s) => { s.flags.shigu_met = true; },
  shigu_haishi: (s) => { s.flags.shigu_met = true; },
  recipe_jieying: (s) => { Object.assign(s.flags, { dengsou_met: true }); s.player.realm = 3; },
};
/** Those with no counterpart: new, or gone about another way (each has a test of its own). */
const OTHERWISE = ['sell', 'a_shui_home', 'chun_invite', 'han_pack_returned', 'dengsou_story', 'dengsou_name_done', 'chenchuan', 'sg_sea'];

test('whatever the first of them had for you, any who came after gives you: the same marks, the same things', () => {
  for (const id of PLACES) {
    const T = TALK[id];
    for (const o of T.owed) {
      if (OTHERWISE.includes(o.key)) continue;
      const stands = STANDS[o.key];
      assert.ok(stands, `${id}.${o.key}: how things stand`);
      // (two ways to the same thing: the one this choice is for)
      const same = T.owed.filter((x) => x.key === o.key);
      const setup = Array.isArray(stands) ? stands[same.indexOf(o)] : stands;
      // from the first of them, in their own day
      const s = fresh(5);
      const of = HEIRS[id].of;
      s.npcs[of].met = true;
      setup(s, of);
      startEvent(s, FIRSTS[id], { npcId: of });
      const ev = EVENTS[FIRSTS[id]];
      const c = s.pending.choices.find((x) => {
        const out = ev.choices[x.i].out;
        return !x.disabled && Array.isArray(out?.effects) && out.effects.some((e) => e[0] === 'flag' && e[1] === o.key);
      });
      assert.ok(c, `${of} has ${o.key}`);
      const theirs = got(s, () => choose(s, c.i));
      // and from each of those who came after
      for (let gen = 1; gen <= 5; gen++) {
        const t = hush(late(200, { known: [] }));
        const n = put(t, id, gen);
        setup(t, id);
        const before = n.favor;
        sit(t, id);
        // (whatever they call it: the choice that leaves the mark — the j-th of them, where there are two ways to it)
        const kept = JSON.stringify(t);
        const by = t.pending.choices.filter((x) => {
          if (x.disabled) return false;
          const u = JSON.parse(kept);
          choose(u, x.i);
          return u.flags[o.key] && !t.flags[o.key];
        });
        assert.equal(by.length, 1, `${n.name} (${gen}) has ${o.key}: ${t.pending.choices.map((x) => x.text).join(' / ')}`);
        const ours = got(t, () => say(t, by[0].text));
        assert.deepEqual(ours.flags, theirs.flags, `${n.name} (${gen}): the marks of ${o.key}`);
        assert.deepEqual(ours.items, theirs.items, `${n.name} (${gen}): the things of ${o.key}`);
        assert.equal(ours.ls, theirs.ls, `${n.name} (${gen}): the 靈石 of ${o.key}`);
        assert.ok(t.npcs[id].favor >= before, o.key);
        assert.ok(ours.r.text.length > 20, `${n.name}: ${ours.r.text}`);
        if (o.key === 'gu_nest_told') continue; // (said for as long as the nest is there, as it was by the first of them)
        sit(t, id);
        assert.ok(!t.pending.choices.some((x) => !x.disabled && x.text === by[0].text), `${n.name}: ${o.key} is settled`);
      }
    }
  }
});

test('韓三’s pack, 阿水 brought home at last, a letter for 孫掌櫃, and what 燈叟 left written', () => {
  // the pack: the book for whoever has not learnt it, 靈石 for whoever has
  for (const knows of [false, true]) {
    const s = late(120);
    put(s, 'h_ling', 2);
    s.player.items.han_pack = 1;
    if (knows) s.player.techs = [...(s.player.techs || []), 'lianxi'];
    sit(s, 'h_ling');
    const g = got(s, () => say(s, '把那個繡著「韓」字的包袱拿出來。'));
    assert.deepEqual(g.items, knows ? { han_pack: -1 } : { han_pack: -1, book_lianxi: 1 });
    assert.equal(g.ls, knows ? 60 : 0);
    assert.ok(s.flags.han_pack_returned);
  }
  // 孫掌櫃's invitation, come too late for him
  const s = late(120);
  put(s, 'h_chun', 1);
  s.player.items.ge_invite = 1;
  sit(s, 'h_chun');
  const g = got(s, () => say(s, '「百草谷的谷主，有一封信給孫掌櫃。」'));
  assert.deepEqual(g.items, { ge_invite: -1 });
  assert.ok(s.flags.chun_invite && !s.flags.sun_to_baicao, 'he does not go to 百草谷 from where he is');
  // the book of the lamp: everything he might have told you
  const t = late(190);
  put(t, 'h_ta', 1);
  sit(t, 'h_ta');
  say(t, '「從前守燈的那個人，有沒有留下什麼？」');
  for (const f of ['dengsou_met', 'dengsou_ink', 'dengsou_story']) assert.ok(t.flags[f], f);
  sit(t, 'h_ta');
  say(t, '「西邊那個海灣，怎麼那麼多破船？」');
  assert.ok(t.nodes.chenchuan?.known, '沉船灣');
  t.player.items.dengsou_name = 1;
  sit(t, 'h_ta');
  const h = got(t, () => say(t, '「我在海市，找到了他的名字。」'));
  assert.deepEqual(h.items, { dengsou_name: -1 });
  assert.ok(t.flags.dengsou_name_done && t.flags.dengsou_name_sea);
});

test('what you did for the one before, with their help, stays on their page', async () => {
  const { heirPast } = await import('../src/content/heirs.js');
  const s = late(120);
  const n = put(s, 'h_ming', 1);
  assert.deepEqual(heirPast(s, n), []);
  s.flags.kun_seen = true;
  sit(s, 'h_ming');
  say(s, '「冰底下的那條魚，我看見了。」');
  assert.equal(heirPast(s, n).length, 1);
  assert.match(heirPast(s, n)[0], /真的有/);
  assert.equal(n.favor, 20);
  assert.equal(s.player.items.peng_feather, 1);
});

test('a day beside them: the days, the pay, their thanks', () => {
  for (const id of PLACES) {
    const s = late(120);
    const n = put(s, id, 1);
    const day = s.day;
    sit(s, id);
    const r = say(s, TALK[id].work.text);
    assert.ok(r.text.length > 20, `${n.name}: ${r.text}`);
    assert.ok(n.favor > 0, n.name);
    const eff = typeof TALK[id].work.effects === 'function' ? [['days', 3]] : TALK[id].work.effects;
    const days = eff.find((e) => e[0] === 'days')?.[1] || 0;
    assert.equal(s.day - day, days, `${n.name}: ${days} days of it`);
  }
  // 鯨落's work comes round once in a while, not every day
  const s = late(120);
  put(s, 'h_mao', 2);
  sit(s, 'h_mao');
  say(s, '有沒有活？');
  sit(s, 'h_mao');
  assert.ok(!has(s, '有沒有活？'));
  s.day += 30;
  sit(s, 'h_mao');
  assert.ok(has(s, '有沒有活？'));
});

// ── the fourth ──

test('the fourth says what the first of them said when you met, to the letter — every time, until you tell them', () => {
  for (const id of PLACES) {
    if (HEIRS[id].once) continue;
    const of = HEIRS[id].of === 'a_tu' ? 'song_he' : HEIRS[id].of;
    const ev = EVENTS[FIRSTS[id]];
    // as it was, the first time ever
    const then = fresh(5);
    then.day = 7;
    startEvent(then, FIRSTS[id], { npcId: of });
    const words = then.pending.text;
    // two hundred years on, everything between you and the first long settled
    const s = hush(late(230));
    for (const f of Object.keys(STANDS)) s.flags[f] = true;
    s.day = Math.ceil(s.day / 7) * 7; // (whatever turns with the day, as it stood then)
    const n = put(s, id, LINE);
    assert.equal(n.name, NAMED[of].name);
    const d = s.day;
    s.day = 7;
    const as = resolve(ev.text, { ...then, day: d }, { npcId: of, npc: then.npcs[of] });
    s.day = d;
    const text = sit(s, id).text;
    assert.ok(text === words || text === as, `${n.name}:\n${text}\n— and then:\n${words}`);
    s.day += 40;
    const next = sit(s, id).text;
    assert.ok(next.length > 10);
    const r = say(s, resolve(TALK[id].same.ask, s, { npcId: id, npc: n }));
    assert.ok(r.text.length > 30, `${n.name}: ${r.text}`);
    s.day += 40;
    const told = sit(s, id).text;
    assert.notEqual(told, text, `${n.name}: told, they stop at it`);
    assert.ok(!s.pending.choices.some((c) => c.text === resolve(TALK[id].same.ask, s, {})), 'said once');
  }
});

/** [the place, the mark its question leaves, the year it was, the way the first of them said it in 三千零一十二] */
const AS_IT_WAS = [
  ['h_ming', '釣了多少年', '七十年？八十年？'], ['h_sui', '烽燧', '四十年前就撤了關'], ['h_bei', '認得', '抄了三十年'],
  ['h_deng', '為誰', '「六十年前，我是沙陀寺的小沙彌'], ['h_chun', '三十年前', '「我師父姓葛，叫葛雲山'],
];
test('how many years ago it was, the fourth says as the first of them said it when you met: four hundred years on it is still forty', () => {
  for (const [id, asked, words] of AS_IT_WAS) {
    const s = hush(late(400));
    put(s, id, LINE);
    sit(s, id);
    const all = s.pending.choices.map((c) => c.text);
    const c = s.pending.choices.find((x) => x.text.includes(asked) && !x.disabled) || s.pending.choices.find((x) => !x.disabled);
    assert.ok(c, `${id}: ${all}`);
    choose(s, c.i);
    assert.ok(s.pending.result.text.includes(words), `${id} 「${c.text}」 of ${all}: ${s.pending.result.text}`);
  }
});

test('and the fifth is the second over again: heard before, you may say so', () => {
  for (const id of PLACES) {
    if (HEIRS[id].once) continue;
    const s = late(200);
    put(s, id, 1);
    const once = sit(s, id).text;
    s.npcs[id].alive = false;
    // (nothing was handed on to them about you, this time: a name in a line of names)
    const five = put(s, id, LINE + 1);
    assert.equal(five.name, kinOf(id, 1).name);
    const text = sit(s, id).text;
    assert.equal(text, once, `${five.name}: to the letter`);
    const r = say(s, '「你說過這句話。」');
    assert.ok(r.text.length > 5, r.text);
    sit(s, id);
    assert.ok(!has(s, '「你說過這句話。」'));
    // someone who never met the one before them has nothing to say of it
    const t = late(200);
    put(t, id, LINE + 1);
    sit(t, id);
    assert.ok(!has(t, '「你說過這句話。」'), five.name);
  }
});

test('from the second century on, a sentence of the first of them, in another mouth — rarely', () => {
  const s = late(99);
  put(s, 'h_ming', 2);
  for (let i = 0; i < 3; i++) assert.equal(sit(s, 'h_ming').id, 'hv_h_ming', 'not yet');
  s.npcs.h_ming.alive = false;
  livesOf(s).sat = {};
  s.day = dayAt(101);
  // (not the first time you sit down with them)
  const heard = [];
  for (const id of PLACES) {
    if (HEIRS[id].once) continue;
    put(s, id, 2);
    sit(s, id);
    assert.ok(!s.pending.id.startsWith('hv_echo'), 'the first time they are only themselves');
  }
  for (let y = 0; y < 40; y++) {
    for (const id of PLACES) {
      if (HEIRS[id].once) continue;
      s.day += 7;
      sit(s, id);
      if (!s.pending.id.startsWith('hv_echo')) continue;
      heard.push([id, s.day]);
      assert.ok(s.pending.text.includes(TALK[id].echo), `${id}: ${s.pending.text}`);
      choose(s, s.pending.choices[0].i);
      continueEvent(s);
    }
    s.day += 200;
  }
  assert.ok(heard.length >= 2 && heard.length <= 4, `${heard.length} of them`);
  assert.equal(new Set(heard.map((x) => x[0])).size, heard.length, 'once to a place');
  for (let i = 1; i < heard.length; i++) assert.ok(heard[i][1] - heard[i - 1][1] >= 3 * DAYS_PER_YEAR, 'years apart');
});

test('林塵, if it is he who keeps the lamp', () => {
  const s = late(190);
  Object.assign(s.flags, { lin_ring_thrown: true });
  Object.assign(s.npcs.deng_sou, { alive: false, diedDay: s.day - 10 });
  Object.assign(s.npcs.lin_chen, { alive: true, loc: 'dengta', of: 'deng_sou', met: true, favor: 30 });
  assert.equal(sit(s, 'lin_chen').id, 'hv_lamp');
  assert.match(s.pending.text, /點燈/);
  const again = sit(s, 'lin_chen');
  assert.equal(again.id, 'hv_lamp');
  assert.doesNotMatch(again.text, /問我會不會點燈/);
  say(s, '「打算守到什麼時候？」');
  sit(s, 'lin_chen');
  say(s, '「從前守燈的那個人，有沒有留下什麼？」');
  assert.ok(s.flags.dengsou_story);
  // anywhere else he is himself
  Object.assign(s.npcs.lin_chen, { loc: 'linjiang' });
  delete s.npcs.lin_chen.of;
  sit(s, 'lin_chen');
  assert.notEqual(s.pending.id, 'hv_lamp');
});

test('every word of theirs can be said, however things stand between you', () => {
  const bad = /undefined|NaN|\[object|null|\{|\}|function/;
  const marks = [...new Set(PLACES.flatMap((id) => TALK[id].owed.map((o) => o.key)))].filter((k) => k !== 'sell');
  const ways = [
    ['nothing', () => {}],
    ['all begun', (s) => { for (const f of ['gu_task', 'luo_told', 'a_shui_lost', 'kang_asked', 'yue_story', 'song_story', 'liaokong_story', 'shatuo_task', 'mine_asked', 'alan_asked', 'bingsou_met', 'sg_met', 'shigu_met', 'laoqin_story', 'laoqin_promise']) s.flags[f] = true; }],
    ['all done', (s) => { for (const f of marks) s.flags[f] = true; Object.assign(s.flags, { sys_awakened: true, a_shui_found: true, vulture_done: true, shatuo_rest: true, miner_saved: true }); }],
    ['all to give', (s) => {
      Object.assign(s.flags, { gu_nest_burned: true, houtu_read: true, a_shui_found: true, west_beacon_lit: true, vulture_done: true, vulture_killed: true, yue_story: true, read_stele_city: true, read_stele_farewell: true, shatuo_rest: true, liaokong_told: true, chen_met: true, kun_seen: true, sg_met: true, shigu_met: true });
      s.vars.kills = { gu_mother: 1, silk_queen: 1 };
      Object.assign(s.player.items, { han_pack: 1, sarira: 1, alan_knife: 1, ge_letter: 1, ge_invite: 1, dengsou_name: 1, zhangling_zhi: 4, ningqi_grass: 5 });
    }],
  ];
  let said = 0;
  for (const id of PLACES) {
    for (let gen = 1; gen <= (HEIRS[id].once ? 1 : 8); gen++) {
      for (const [w, way] of ways) {
        for (const empty of id === 'h_guan' || id === 'h_chun' ? [false, true] : [false]) {
          const s = hush(late(230, { known: w === 'nothing' ? [] : ALL }));
          way(s);
          const n = put(s, id, gen, { empty: empty && gen === 1, favor: w === 'nothing' ? 0 : 15 });
          for (const later of [false, true]) {
            sit(s, id);
            const at = `${n.name} (${gen}, ${w}${later ? ', later' : ''})`;
            assert.equal(s.pending.id, `hv_${id}`, at);
            assert.ok(s.pending.text.length > 5 && !bad.test(s.pending.text), `${at}: ${s.pending.text}`);
            said++;
            const kept = JSON.stringify(s);
            for (const c of s.pending.choices) {
              assert.ok(c.text.length > 1 && !bad.test(c.text), `${at}: ${c.text}`);
              if (c.disabled) continue;
              const t = JSON.parse(kept);
              choose(t, c.i);
              const r = t.pending.result;
              assert.ok(!bad.test(r.text), `${at} → ${c.text}: ${r.text}`);
              if (r.text) said++;
              continueEvent(t);
            }
          }
        }
      }
    }
  }
  assert.ok(said > 1500, `${said}`);
});
