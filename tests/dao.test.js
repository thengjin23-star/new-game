// (3.1) 悟道 (docs/3.1重抄做法.md 六): from 元嬰 on, the steles, the scars, the star charts of the first three chapters can be
// looked at once more, and every such look is a 「悟」. Three of them make a way: whichever most of the last three were of.
// With a way of your own, the gate of 化神 is a fifth part surer. Looked at again after ten years, it counts again, and so a
// way may be changed; nothing changes unless you say so.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as A from '../src/core/actions.js';
import { useMap } from '../src/world/atlas.js';
import { choose, continueEvent, resolve, startEvent, takeDue } from '../src/core/events.js';
import { breakthroughInfo, stageReq } from '../src/core/cultivation.js';
import { advance, newReport } from '../src/core/time.js';
import { dayAt } from '../src/core/calendar.js';
import { migrate, serialize } from '../src/core/save.js';
import { EVENTS } from '../src/content/index.js';
import { LOOKS, WAY_WORDS } from '../src/content/dao.js';
import { mapOf } from '../src/world/map.js';
import { POI_BY_ID } from '../src/world/places.js';
import { nearestOpen } from '../src/world/terrain.js';
import { speakerOf } from '../src/world/speakers.js';
import { nextGoal } from '../src/world/guide.js';
import { jiaziDay } from '../src/world/ferryman.js';
import { AGAIN, EDGE, SPOTS, WAYS, daoOf, daoPage, lastThree, leaning, mayLook, seen, wuOf } from '../src/world/dao.js';
import { late, nightOver, put, world } from './heirkit.js';
import { fresh, pickText } from './helpers.js';

const YEAR = 360;
const WAY_IDS = ['jian', 'dan', 'zhen', 'xing', 'du', 'ren'];

afterEach(() => useMap('donghuang'));

/** A life at 元嬰 in a quiet year (三千一百二十三年), nobody due to go, nothing of it seen yet. */
function life({ day = dayAt(111, 3, 10), realm = 4, lv = 4, awake = false, bound = true } = {}) {
  const s = world(Math.floor(day / YEAR), { gen: 1 });
  Object.assign(s, { day, tod: 10, sched: [], rumors: [], log: [] });
  Object.assign(s.sys, { bound, lv });
  if (awake) s.flags.sys_awakened = true;
  Object.assign(s.player, { realm, stage: 3, mind: 50, insight: 0, ls: 500, attrs: { gengu: 8, wuxing: 8, xinxing: 8, jiyuan: 8 } });
  Object.assign(s.vars, {
    copy: { ring: 'passed', woke: true }, hujie: { day: dayAt(100, 9, 9), end: 'none', how: 'torn' }, jiazi: { woke: 1, before: 1, after: 1 },
    page: { ink: 0, lines: [], wake: true, marks: [3], end: { how: 'wash', who: 'self', day: 9000, ink: 0 } },
    lives: { since: 0, next: day + 90 * YEAR, quiet: day + 90 * YEAR, now: null, gone: {}, bye: {}, keep: {}, letters: [], log: [], kin: {}, past: [] },
  });
  s.flags.page_first = true;
  s.seen.yr_banxian_book = { n: 1, last: dayAt(20) };
  // (you have met 葉孤寒 at the scar, long ago; and have not been over the river)
  s.seen.air_ye_guhan = { n: 1, last: dayAt(3) };
  delete s.flags.zhongzhou_crossed;
  // (and nothing of this has been said to you)
  delete s.vars.dao;
  return s;
}
const clear = (s) => Object.assign(s, { pending: null, queue: [], rtFight: null });

/** What marks each of them as seen, the first time. */
const SEE = {
  cleft: (s) => { s.flags.sword_scar_read = true; },
  tomb: (s) => { s.flags.sword_stele_read = true; s.seen.ruins_sword_tomb = { n: 1, last: 100 }; },
  ye: (s) => { s.flags.ye_zz_met = true; Object.assign(s.npcs.ye_guhan, { alive: true, met: true, loc: 'tianjian' }); },
  buqiao: (s) => { s.flags.hm_met = true; (s.vars.tq ||= {}).swords = { n: 1, last: 100, won: true }; Object.assign(s.npcs.bu_qiao, { alive: true, met: true }); },
  ge: (s) => { Object.assign(s.flags, { sun_past: true, ge_letter_found: true }); s.seen.lake_ge_grave = { n: 1, last: 100 }; },
  sun: (s) => { s.flags.sun_master_done = true; s.flags.sun_out = true; },
  yunheng: (s) => { s.flags.ge_met = true; Object.assign(s.npcs.ge_yunheng, { alive: true, met: true }); },
  home: (s) => { Object.assign(s.flags, { cave_found: true, home_claimed: true }); s.vars.array = 2; s.player.loc = 'hidden_cave'; },
  dome: (s) => { Object.assign(s.flags, { hl_open: true, hl_seen: true }); s.seen.hlg_coffin = { n: 1, last: 100 }; },
  palace: (s) => { Object.assign(s.flags, { palace_open: true, palace_seen: true }); },
  guanxing: (s) => { Object.assign(s.flags, { gx_guard_down: true, gx_page: true }); },
  wanghe: (s) => { s.flags.wanghe_read = true; },
  mirror: (s) => { s.seen.tj_mirror = { n: 1, last: 100 }; },
  luoxing: (s) => { s.flags.ls_own_seen = true; },
  crane: (s) => { s.flags.zhongzhou_crossed = true; },
  jiazi: (s) => { s.vars.jiazi = { ...s.vars.jiazi, seen: true, day: jiaziDay(0) }; },
  boat: (s) => { s.flags.ferry_told = true; s.vars.ferry = { clues: { pole: 100 }, told: 120 }; },
  wanger: (s) => { Object.assign(s.npcs.wang_er, { alive: false, met: true, nightTorn: undefined, diedDay: dayAt(45) }); },
  farewell: (s) => {
    Object.assign(s.npcs.bing_sou, { alive: false, met: true, diedDay: dayAt(53, 11) });
    Object.assign(s.vars.lives, { gone: { bing_sou: { day: dayAt(53, 11), how: 'with', well: true } }, bye: { bing_sou: dayAt(53, 9) }, keep: { bing_sou: '一枚沒有倒鉤的魚鉤' } });
  },
};
/** Where it is looked at: a place tapped; or somebody called on; or a card that is up. */
const WHERE = {
  cleft: 'sword_cleft', tomb: 'sword_tomb', ge: 'ge_grave', dome: 'hlg_coffin', palace: 'palace_bier', wanghe: 'wanghe_lines', mirror: 'tj_mirror', wanger: 'town_graves',
  guanxing: 'gx_platform', luoxing: 'ls_own', crane: 'ferry_pier', boat: 'hg_pier', jiazi: 'ferry_pier', farewell: 'gr_bing_sou',
};
const WHOM = { ye: 'ye_guhan', buqiao: 'bu_qiao', yunheng: 'ge_yunheng', sun: 'h_chun' };
/** (asked for among what there is to do there, not a card that comes of itself) */
const ASKED = ['ye', 'buqiao', 'yunheng', 'sun', 'guanxing', 'luoxing', 'crane', 'boat', 'jiazi', 'farewell'];
const HERE = Object.keys(SEE);

function see(s, poi, tod = s.tod) {
  const p = POI_BY_ID[poi];
  assert.ok(p, poi);
  clear(s);
  const map = mapOf(p.region);
  useMap(map);
  Object.assign(s.world ||= {}, { map, x: p.x, y: p.y + 20, region: null, fly: null, cross: null });
  E.ensureWorld(s);
  E.placeAt(s, ...(nearestOpen(s, p.x, p.y + 20) || [p.x, p.y + 20]));
  s.player.loc = p.region;
  (s.world.found ||= {})[poi] = true;
  clear(s);
  s.tod = tod;
  E.interact(s, { kind: 'poi', id: poi });
  return s.pending;
}
/** Go there; the card that is up (whatever it is). */
function go(s, spot) {
  if (spot === 'jiazi' && !E.peopleInWorld) assert.fail();
  if (spot === 'jiazi') s.day = jiaziDay(1);
  if (spot === 'home') {
    clear(s);
    s.player.loc = 'hidden_cave';
    if (mayLook(s, 'home')) startEvent(s, 'dao_home');
    return s.pending;
  }
  if (WHOM[spot]) {
    clear(s);
    A.visit(s, WHOM[spot], { near: true });
    return s.pending;
  }
  return see(s, WHERE[spot], spot === 'guanxing' ? 23 : spot === 'jiazi' ? 22 : 10);
}
/** The choice there that looks at it once more. */
const asks = (s, spot) => s.pending?.choices.find((c) => EVENTS[s.pending.id]?.steps?.[s.pending.step]?.choices?.[c.i]?.out?.goto === `dao_${spot}`
  || EVENTS[s.pending.id]?.choices?.[c.i]?.out?.goto === `dao_${spot}`);
/** Stand before it, the question asked. */
function before(s, spot) {
  go(s, spot);
  if (ASKED.includes(spot)) {
    const c = asks(s, spot);
    assert.ok(c, `${spot}: asked for at ${s.pending?.id}: ${s.pending?.choices.map((x) => x.text).join(' / ')}`);
    choose(s, c.i);
    if (s.pending.result) continueEvent(s);
  }
  assert.equal(s.pending?.id, `dao_${spot}`);
  return s.pending;
}
/** Say it: 'right', 'wrong' (the first there is), or leave it. Returns what was said of it. */
function answer(s, spot, how = 'right') {
  const list = s.pending.choices.filter((c) => c.i < LOOKS[spot].ways.length);
  const c = list.find((x) => (how === 'right') === (LOOKS[spot].ways[x.i][1] === true));
  assert.ok(c, `${spot}: ${how}`);
  choose(s, c.i);
  const said = s.pending?.result?.text || '';
  return said;
}
/** Look at it once more, and understand it: a 悟 (and whatever comes of it is up). */
function wu(s, spot, how = 'right') {
  if (!seen(s, spot)) SEE[spot](s);
  before(s, spot);
  const said = answer(s, spot, how);
  continueEvent(s);
  return said;
}

// ── the rules ──

test('six ways, and for each of them three places or more that the first three chapters have shown you', () => {
  assert.deepEqual(Object.keys(WAYS), WAY_IDS);
  for (const w of WAY_IDS) assert.ok(Object.values(SPOTS).filter((x) => x.way === w).length >= 3, w);
  for (const [id, x] of Object.entries(SPOTS)) {
    assert.ok(WAYS[x.way], id);
    assert.ok(x.name && x.name.length <= 9, `${id}: ${x.name}`);
  }
  assert.deepEqual(Object.keys(SPOTS).filter((x) => x !== 'fan').sort(), [...HERE].sort());
});

test('not before 元嬰; not of what you have not seen; then once, and again after ten years', () => {
  for (const spot of HERE) {
    const s = life();
    if (spot === 'jiazi') Object.assign(s, { day: jiaziDay(1), tod: 22 });
    if (spot === 'wanger') s.npcs.wang_er.met = false;
    assert.ok(!seen(s, spot) && !mayLook(s, spot), `${spot}: never seen`);
    SEE[spot](s);
    assert.ok(seen(s, spot), spot);
    s.player.realm = 3;
    assert.ok(!mayLook(s, spot), `${spot}: 金丹`);
    for (const realm of [4, 5]) {
      s.player.realm = realm;
      assert.ok(mayLook(s, spot), `${spot}: ${realm}`);
    }
  }
  const s = life();
  wu(s, 'cleft');
  assert.ok(!mayLook(s, 'cleft'));
  s.day += AGAIN - 10;
  assert.ok(!mayLook(s, 'cleft'));
  s.day += 20;
  assert.ok(mayLook(s, 'cleft'));
  assert.equal(AGAIN, 10 * YEAR);
});

test('what has never been looked at is as it was: the first time is the first time', () => {
  // (and a 金丹 who has seen it all gets what he always got)
  const s = life({ realm: 3 });
  SEE.cleft(s);
  assert.equal(see(s, 'sword_cleft'), null, 'its caption');
  const t = life();
  assert.equal(see(t, 'sword_cleft')?.id, 'air_sword_scar');
  assert.equal(see(t, 'sword_tomb')?.id, 'ruins_sword_tomb');
  assert.equal(see(t, 'wanghe_lines')?.id, 'xm_wanghe');
  t.flags.palace_open = true;
  assert.equal(see(t, 'palace_bier')?.id, 'xm_palace');
  t.flags.hl_open = true;
  assert.equal(see(t, 'hlg_coffin')?.id, 'hlg_coffin');
  assert.equal(see(t, 'tj_mirror')?.id, 'tj_mirror');
});

test('each of them: there is something to see that was not seen before, one small question, and a line that is yours', () => {
  const lines = new Set();
  for (const spot of HERE) {
    for (const how of ['right', 'wrong']) {
      const s = life();
      SEE[spot](s);
      const p = before(s, spot);
      assert.ok(p.text.length > 40, spot);
      const list = p.choices.filter((c) => c.i < LOOKS[spot].ways.length);
      assert.ok(list.length >= 2 && list.length <= 3, `${spot}: ${list.length}`);
      assert.equal(list.filter((c) => LOOKS[spot].ways[c.i][1] === true).length, 1, `${spot}: one of them is right`);
      assert.ok(p.choices.some((c) => /^走開。$|^改天/.test(c.text)), `${spot}: one may go`);
      const [day, tod, insight, mind] = [s.day, s.tod, s.player.insight, s.player.mind];
      const said = answer(s, spot, how);
      assert.ok(said.length > 40, spot);
      const went = s.day - day + (s.tod - tod) / 24;
      if (how === 'right') assert.ok(went <= 10, `${spot}: ${went}`);
      else if (spot === 'jiazi') assert.ok(went > 0.2 && went < 0.9, `${spot}: ${went}`);
      else assert.ok(went >= 29, `${spot}: ${went}`);
      assert.equal(s.player.insight - insight, 3, spot);
      assert.ok(s.player.mind > mind, spot);
      const all = wuOf(s);
      assert.equal(all.length, 1, spot);
      assert.equal(all[0].way, SPOTS[spot].way);
      const line = all[0].line;
      assert.ok(line && line.length <= 14, `${spot}: ${line}`);
      assert.ok(said.includes(line.replace(/。$/, '')) || said.length > 60, spot);
      if (how === 'right') lines.add(line);
      continueEvent(s);
      assert.equal(s.pending, null, `${spot}: ${s.pending?.id}`);
      assert.ok(!mayLook(s, spot), spot);
    }
  }
  assert.equal(lines.size, HERE.length, 'no two of them say the same');
});

test('going away is going away: nothing is counted, and it is there the next time', () => {
  for (const spot of ['cleft', 'ye', 'home', 'boat']) {
    const s = life();
    SEE[spot](s);
    before(s, spot);
    const day = s.day;
    choose(s, s.pending.choices.find((c) => /^走開。$|^改天/.test(c.text)).i);
    if (s.pending?.result) continueEvent(s);
    assert.equal(s.pending, null);
    assert.equal(wuOf(s).length, 0);
    assert.ok(s.day - day < 1);
    assert.ok(mayLook(s, spot));
  }
});

test('where there is something else to do as well, that is not in the way of it', () => {
  // (the snow lotus by the ice mirror; the letter still under 葛老\'s board)
  const s = life();
  SEE.mirror(s);
  see(s, 'tj_mirror');
  assert.equal(s.pending.id, 'dao_mirror');
  const other = s.pending.choices.find((c) => c.text === '看看別的。');
  assert.ok(other);
  choose(s, other.i);
  if (s.pending?.result) continueEvent(s);
  assert.equal(s.pending?.id, 'tj_mirror');
  const t = life();
  t.flags.sun_past = true;
  t.seen.lake_ge_grave = { n: 1, last: 100 };
  see(t, 'ge_grave');
  assert.equal(t.pending.id, 'dao_ge');
  choose(t, t.pending.choices.find((c) => c.text === '看看別的。').i);
  if (t.pending?.result) continueEvent(t);
  assert.equal(t.pending?.id, 'lake_ge_grave');
  // and where there is nothing else, it is not said that there is
  const u = life();
  SEE.cleft(u);
  see(u, 'sword_cleft');
  assert.ok(!u.pending.choices.some((c) => c.text === '看看別的。'));
});

test('ten years on: something has changed, a little; it is short, and it counts', () => {
  for (const spot of HERE) {
    const s = life();
    wu(s, spot);
    clear(s);
    const insight = s.player.insight;
    s.day = spot === 'jiazi' ? jiaziDay(1) : s.day + AGAIN + 5;
    if (spot === 'jiazi') {
      // (the next of them, sixty years later)
      s.day = jiaziDay(2);
      s.vars.jiazi.later = { 1: { day: jiaziDay(1) } };
      clear(s);
      see(s, 'ferry_pier', 22);
      choose(s, asks(s, spot).i);
      if (s.pending.result) continueEvent(s);
    } else before(s, spot);
    assert.equal(s.pending.id, `dao_${spot}`);
    const list = s.pending.choices.filter((c) => !c.disabled && c.text !== '看看別的。');
    assert.equal(list.length, 2, `${spot}: nothing is asked any more: ${list.map((c) => c.text)}`);
    choose(s, list[0].i);
    const said = `${s.pending?.text}${s.pending?.result?.text || ''}`;
    assert.ok(said.length > 15 && said.length < 260, `${spot}: ${said.length}`);
    assert.equal(wuOf(s).length, 2, spot);
    assert.equal(s.player.insight - insight, 1, spot);
  }
});

// ── three of them ──

test('three of one way: it is asked whether that is yours; and then it is', () => {
  const s = life();
  wu(s, 'cleft');
  assert.equal(s.pending, null);
  assert.equal(leaning(s), null);
  wu(s, 'tomb');
  assert.equal(s.pending, null);
  wu(s, 'ye');
  assert.equal(s.pending?.id, 'dao_done', 'at the third');
  for (const x of wuOf(s)) assert.ok(s.pending.text.includes(x.line), x.line);
  assert.deepEqual(s.pending.choices.map((c) => c.text), ['是劍。', '還不是。再看看。']);
  assert.equal(daoOf(s), null, 'not until you say so');
  const mind = s.player.mind;
  pickText(s, '是劍');
  assert.ok(s.pending.result.text.includes(WAY_WORDS.jian.split('／')[0]), s.pending.result.text);
  continueEvent(s);
  assert.equal(s.pending, null);
  assert.equal(daoOf(s), 'jian');
  assert.ok(s.player.mind > mind);
  assert.ok(s.log.some((x) => /悟道/.test(x.text || x)), 'written down in your life');
});

test('two of the three will do; the last three are what counts', () => {
  const s = life();
  wu(s, 'cleft');
  wu(s, 'ge');
  wu(s, 'tomb');
  assert.equal(s.pending?.id, 'dao_done');
  assert.deepEqual(s.pending.choices.map((c) => c.text), ['是劍。', '還不是。再看看。']);
  pickText(s, '還不是');
  if (s.pending?.result) continueEvent(s);
  assert.equal(s.pending, null);
  assert.equal(daoOf(s), null);
  // asked again at the next, and of the last three: 丹、劍、丹
  wu(s, 'sun');
  assert.equal(s.pending?.id, 'dao_done');
  assert.deepEqual(lastThree(s).map((x) => x.way), ['dan', 'jian', 'dan']);
  assert.deepEqual(s.pending.choices.map((c) => c.text), ['是丹。', '還不是。再看看。']);
});

test('three of three ways: which of them it is, is yours to say', () => {
  for (const [k, way] of [[0, 'zhen'], [1, 'xing'], [2, 'du']]) {
    const s = life();
    wu(s, 'home');
    wu(s, 'wanghe');
    wu(s, 'crane');
    assert.equal(s.pending?.id, 'dao_done');
    assert.deepEqual(s.pending.choices.map((c) => c.text), ['是陣。', '是星。', '是渡。', '還不是。再看看。']);
    choose(s, s.pending.choices[k].i);
    continueEvent(s);
    assert.equal(daoOf(s), way);
  }
});

test('with a way of your own, the gate of 化神 is a fifth part surer, and no other gate', () => {
  const s = life();
  s.player.xw = stageReq(s);
  const plain = breakthroughInfo(s);
  assert.equal(plain.kind, 'major');
  assert.ok(!plain.parts.some(([label]) => /^道/.test(label)));
  for (const way of WAY_IDS) {
    (s.vars.dao ||= { wu: [], at: {} }).way = way;
    const info = breakthroughInfo(s);
    const part = info.parts.find(([label]) => label === `道・${WAYS[way]}`);
    assert.ok(part && Math.abs(part[1] - EDGE) < 1e-9, way);
    assert.ok(Math.abs(info.chance - Math.min(0.95, plain.chance + EDGE)) < 1e-9);
  }
  assert.equal(EDGE, 0.2);
  for (const [realm, stage] of [[3, 3], [4, 1], [5, 1], [2, 3]]) {
    Object.assign(s.player, { realm, stage });
    s.player.xw = stageReq(s);
    assert.ok(!breakthroughInfo(s).parts.some(([label]) => /^道/.test(label)), `${realm}/${stage}`);
  }
});

test('a way may be changed: when most of the last three are of another, it is asked; kept, it is not asked again until there is more to ask about', () => {
  const s = life();
  for (const x of ['cleft', 'tomb', 'ye']) wu(s, x);
  pickText(s, '是劍');
  continueEvent(s);
  wu(s, 'wanghe');
  assert.equal(s.pending, null, 'one of another');
  wu(s, 'palace');
  assert.equal(s.pending, null, 'three different ones: no matter');
  wu(s, 'mirror');
  assert.equal(s.pending?.id, 'dao_turn');
  assert.deepEqual(s.pending.choices.map((c) => c.text), ['是星。', '還是劍。']);
  pickText(s, '還是劍');
  if (s.pending?.result) continueEvent(s);
  assert.equal(daoOf(s), 'jian');
  assert.equal(s.pending, null);
  s.tod = 23;
  wu(s, 'guanxing');
  assert.equal(s.pending?.id, 'dao_turn', 'there is more to ask about');
  pickText(s, '是星');
  assert.ok(s.pending.result.text.length > 30);
  continueEvent(s);
  assert.equal(daoOf(s), 'xing');
  // and one more of the same is only one more
  wu(s, 'luoxing');
  assert.equal(s.pending, null);
});

// ── 人間 ──

test('what 化凡 brought you counts as 悟 of 人間, before 元嬰 too; a way comes only from 元嬰 on', () => {
  const s = life({ realm: 3 });
  s.vars.fan = { at: null, sum: {}, wu: [dayAt(60), dayAt(70), dayAt(80)], seen: [] };
  assert.deepEqual(wuOf(s).map((x) => x.way), ['ren', 'ren', 'ren']);
  assert.ok(wuOf(s).every((x) => x.line));
  for (let i = 0; i < 20; i++) advance(s, 1, 'travel', newReport());
  assert.ok(!s.sched.some((x) => /^dao_/.test(x.ev)), 'nothing said at 金丹');
  s.player.realm = 4;
  for (let i = 0; i < 20 && !s.sched.some((x) => x.ev === 'dao_first'); i++) advance(s, 1, 'travel', newReport());
  assert.ok(s.sched.some((x) => x.ev === 'dao_first'));
  startEvent(s, 'dao_first');
  choose(s, s.pending.choices[0].i);
  if (s.pending?.result) continueEvent(s);
  assert.equal(s.pending?.id, 'dao_done', 'there are three of them already');
  pickText(s, '是人間');
  continueEvent(s);
  assert.equal(daoOf(s), 'ren');
});

test('in the apron: the third time 人間 comes to you, the way is asked about when you are out of it', () => {
  // (nor is anything of it said there: it waits until you have taken the apron off)
  for (const ev of ['dao_first', 'dao_done', 'dao_turn']) {
    const x = life();
    x.vars.dao = { told: ev === 'dao_first' ? null : 1, wu: ev === 'dao_first' ? [] : [1, 2, 3].map((day) => ({ at: 'cleft', way: 'jian', day, line: 'x' })), at: {}, way: ev === 'dao_turn' ? 'dan' : null };
    x.sched = [{ ev, due: x.day - 1 }];
    x.vars.fan = { at: 'tofu', sum: {}, wu: [], seen: [] };
    assert.equal(takeDue(x, x.player.loc), null, `${ev}: in the shop`);
    x.vars.fan.at = null;
    assert.equal(takeDue(x, x.player.loc)?.id, ev, `${ev}: out of it`);
  }
  const s = life();
  s.vars.dao = { told: s.day, wu: [], at: {} };
  s.vars.fan = { at: 'tofu', n: 40, sum: { tofu: { n: 40, seen: [], did: {} } }, wu: [dayAt(60), dayAt(70)], seen: [], from: s.day - 900, who: { key: 'x', name: '小李', ta: '他' }, now: null, want: 'on' };
  startEvent(s, 'fan_wu');
  assert.equal(wuOf(s).length, 3);
  choose(s, s.pending.choices[0].i);
  if (s.pending?.result) continueEvent(s);
  assert.notEqual(s.pending?.id, 'dao_done');
});

test('王二: what he would say; torn out of the book that night, there is somebody you cannot name who would say it', () => {
  const s = life();
  SEE.wanger(s);
  before(s, 'wanger');
  assert.match(s.pending.text, /王二/);
  const said = answer(s, 'wanger');
  assert.match(said, /那你吃飯了沒有/);
  const t = life();
  SEE.wanger(t);
  t.npcs.wang_er.nightTorn = true;
  assert.ok(mayLook(t, 'wanger'));
  before(t, 'wanger');
  assert.doesNotMatch(t.pending.text, /王二/);
  const said2 = answer(t, 'wanger');
  assert.match(said2, /那你吃飯了沒有/);
  assert.doesNotMatch(said2, /王二/);
  // nobody you knew
  const u = life();
  Object.assign(u.npcs.wang_er, { alive: false, met: false });
  assert.ok(!seen(u, 'wanger'));
});

test('somebody you saw off: each grave is one of its own; not of one you did not go to', () => {
  const s = life();
  SEE.farewell(s);
  Object.assign(s.npcs.lao_qin, { alive: false, met: true, diedDay: dayAt(54, 9) });
  Object.assign(s.npcs.yue_niang, { alive: false, met: true, diedDay: dayAt(62, 10) });
  Object.assign(s.vars.lives.gone, { lao_qin: { day: dayAt(54, 9), how: 'bye', well: false }, yue_niang: { day: dayAt(62, 10), how: 'none', well: true } });
  s.vars.lives.bye.lao_qin = dayAt(54, 3);
  before(s, 'farewell');
  assert.match(s.pending.text, /冰叟/);
  // what they left you is what does it
  const right = s.pending.choices.find((c) => LOOKS.farewell.ways[c.i]?.[1] === true);
  assert.match(right.text, /沒有倒鉤的魚鉤/);
  choose(s, right.i);
  continueEvent(s);
  // nothing was left you by this one: the words do
  see(s, 'gr_lao_qin');
  const c = asks(s, 'farewell');
  assert.ok(c, 'another of them, the same year');
  choose(s, c.i);
  if (s.pending.result) continueEvent(s);
  assert.match(s.pending.text, /老秦/);
  assert.equal(s.pending.choices.filter((x) => LOOKS.farewell.ways[x.i]?.[1] === true).length, 1);
  choose(s, s.pending.choices.find((x) => LOOKS.farewell.ways[x.i]?.[1] === true).i);
  continueEvent(s);
  assert.equal(wuOf(s).length, 2);
  see(s, 'gr_bing_sou');
  assert.ok(!asks(s, 'farewell'), 'looked at this year');
  see(s, 'gr_yue_niang');
  assert.ok(s.pending?.id === 'lv_grave' && !asks(s, 'farewell'), 'you were not there');
});

// ── people ──

test('葉孤寒, 葛雲蘅, 不鞘: as long as they are there', () => {
  for (const [spot, id] of [['ye', 'ye_guhan'], ['yunheng', 'ge_yunheng'], ['buqiao', 'bu_qiao']]) {
    const s = life();
    SEE[spot](s);
    assert.ok(mayLook(s, spot));
    before(s, spot);
    assert.equal(speakerOf(s, s.pending)?.id, id, `${spot}: whoever it is stands beside it`);
    s.npcs[id].alive = false;
    assert.ok(!mayLook(s, spot), spot);
  }
});

test('孫掌櫃的最後一爐: shown by him; after him, by whoever keeps the shop', () => {
  const s = life();
  SEE.sun(s);
  before(s, 'sun');
  const k = s.npcs.h_chun;
  assert.ok(s.pending.text.includes(k.name), k.name);
  assert.equal(speakerOf(s, s.pending)?.id, 'h_chun');
  assert.match(answer(s, 'sun'), /咳/);
  const t = late(40, { known: ['sun_zg'], realm: 4 });
  nightOver(t);
  SEE.sun(t);
  t.sys.bound = true;
  A.visit(t, 'sun_zg', { near: true });
  while (t.pending && !asks(t, 'sun')) {
    choose(t, t.pending.choices.at(-1).i);
    if (t.pending?.result) continueEvent(t);
    if (!t.pending) A.visit(t, 'sun_zg', { near: true });
  }
  choose(t, asks(t, 'sun').i);
  if (t.pending.result) continueEvent(t);
  assert.equal(t.pending.id, 'dao_sun');
  assert.match(t.pending.text, /孫掌櫃/);
  assert.equal(speakerOf(t, t.pending)?.id, 'sun_zg');
});

test('甲子七夕: not the first you see of it; on the next his boat has not moved', () => {
  const s = life({ day: dayAt(107, 3, 1) });
  Object.assign(s, { day: jiaziDay(1), tod: 22 });
  assert.ok(!mayLook(s, 'jiazi'), 'the first of it for you');
  s.vars.jiazi.seen = true;
  assert.ok(mayLook(s, 'jiazi'));
  s.day += 20;
  assert.ok(!mayLook(s, 'jiazi'), 'only while it lasts');
});

// ── the cave ──

test('the array you drew: looked at where you drew it', () => {
  const s = life();
  SEE.home(s);
  assert.ok(mayLook(s, 'home'));
  s.player.loc = 'qingshi_town';
  assert.ok(!mayLook(s, 'home'), 'not from the street');
  assert.ok(seen(s, 'home'));
  s.player.loc = 'hidden_cave';
  s.vars.array = 0;
  assert.ok(!seen(s, 'home'));
});

// ── being told of it ──

test('some days after 元嬰 it is said to you once, of a place you have really been; the goal line says where; old saves too', () => {
  for (const awake of [false, true]) {
    const s = life({ awake, lv: awake ? 7 : 4 });
    SEE.wanghe(s);
    SEE.tomb(s);
    for (let i = 0; i < 20 && !s.sched.some((x) => x.ev === 'dao_first'); i++) advance(s, 1, 'travel', newReport());
    const x = s.sched.find((y) => y.ev === 'dao_first');
    assert.ok(x, 'on its way');
    startEvent(s, 'dao_first');
    assert.ok(s.pending.text.includes(SPOTS.tomb.name) || s.pending.text.includes(SPOTS.wanghe.name), s.pending.text);
    assert.doesNotMatch(s.pending.text, new RegExp(SPOTS.cleft.name));
    assert.match(s.pending.text, awake ? /玄微/ : /叮——/);
    choose(s, s.pending.choices[0].i);
    if (s.pending?.result) continueEvent(s);
    assert.equal(s.pending, null);
    s.sched = [];
    for (let i = 0; i < 30; i++) advance(s, 1, 'travel', newReport());
    assert.ok(!s.sched.some((y) => y.ev === 'dao_first'), 'once');
    s.sched = [];
    s.flags.chapter3_done = true;
    see(s, 'sword_tomb');
    clear(s);
    const g = nextGoal(s);
    assert.ok(g, 'a goal');
  }
  // with nothing to send you to, it is said all the same
  const t = life({ bound: false });
  startEvent(t, 'dao_first');
  assert.ok(t.pending.text.length > 30);
  assert.doesNotMatch(t.pending.text, /叮|玄微/);
});

test('the goal line: a place near by first; how many there are; gone once there is a way', async () => {
  const { daoGoal } = await import('../src/world/dao.js');
  const s = life();
  s.vars.dao = { told: s.day, wu: [], at: {} };
  for (const x of ['wanghe', 'tomb', 'crane']) SEE[x](s);
  see(s, 'sword_tomb');
  clear(s);
  const g = daoGoal(s);
  assert.ok(g.text.includes(SPOTS.tomb.name) || g.text.includes(SPOTS.crane.name), g.text);
  assert.ok(g.text.length <= 18, g.text);
  assert.match(g.why, /三回/);
  wu(s, 'tomb');
  assert.ok(daoGoal(s).text.includes(SPOTS.crane.name), daoGoal(s).text);
  assert.match(daoGoal(s).why, /一回/);
  wu(s, 'crane');
  assert.ok(daoGoal(s).text.includes(SPOTS.wanghe.name));
  s.vars.dao.way = 'jian';
  assert.equal(daoGoal(s), null);
  // not yet told of it: not a word
  const t = life();
  SEE.tomb(t);
  assert.equal(daoGoal(t), null);
});

test('the goal line sends different lives different ways; and goes on with what has been begun, if that is no further off', async () => {
  const { leftToSee } = await import('../src/world/dao.js');
  const first = {};
  let on = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const s = life();
    s.seed = seed * 104729;
    for (const x of Object.keys(SEE)) SEE[x](s);
    see(s, 'temple_hall');
    clear(s);
    s.vars.dao = { told: s.day, wu: [], at: {} };
    // (the one seen off lies in 北原)
    const here = (spot) => !!SPOTS[spot].region && mapOf(SPOTS[spot].region) === 'donghuang';
    const [a] = leftToSee(s);
    assert.ok(here(a), `${a}: in this land`);
    first[SPOTS[a].way] = (first[SPOTS[a].way] || 0) + 1;
    wu(s, a);
    see(s, 'temple_hall');
    clear(s);
    const [b, ...rest] = leftToSee(s);
    const same = [b, ...rest].filter((x) => SPOTS[x].way === SPOTS[a].way && here(x));
    if (same.length && SPOTS[b].region !== s.world.region) {
      on += 1;
      assert.equal(SPOTS[b].way, SPOTS[a].way, `seed ${seed}: after ${a}, ${b}`);
    }
    // (and the same life is told the same again)
    assert.deepEqual(leftToSee(s), [b, ...rest]);
  }
  assert.ok(Object.keys(first).length >= 4, `the first place, by its way: ${JSON.stringify(first)}`);
  assert.ok(Object.values(first).every((n) => n <= 24), `no way for most of them: ${JSON.stringify(first)}`);
  assert.ok(on > 10, `${on}`);
});

test('what the goal line names can be asked for where it sends you: his pole only after the boat itself', async () => {
  const { leftToSee } = await import('../src/world/dao.js');
  const s = life();
  for (const x of ['crane', 'boat']) SEE[x](s);
  s.vars.dao = { told: s.day, wu: [], at: {} };
  for (const want of ['crane', 'boat']) {
    see(s, 'ferry_pier');
    assert.ok(asks(s, want), `${want}: on the card at the pier`);
    clear(s);
    assert.deepEqual(leftToSee(s), [want]);
    wu(s, want);
  }
  assert.deepEqual(leftToSee(s), []);
});

test('the button says so where there is one to look at again', () => {
  const s = life();
  see(s, 'sword_cleft');
  clear(s);
  const verb = () => E.targetsNear(s, 200).find((t) => t.id === 'sword_cleft')?.verb;
  assert.equal(verb(), '參悟');
  SEE.cleft(s);
  assert.equal(verb(), '再看一次');
  wu(s, 'cleft');
  clear(s);
  see(s, 'sword_cleft');
  assert.equal(verb(), '參悟');
});

// ── the words ──

test('every card of it, whoever speaks in your head: whole sentences, and nothing said that is not to be said yet', () => {
  const NOT_YET = /劍仙|師徒|紙的背面|飛升|天門|化神|領域/;
  const BAD = /undefined|NaN|null|\{|\}|／|\[object/;
  const check = (t, where) => {
    assert.ok(typeof t === 'string' && t.trim(), where);
    assert.doesNotMatch(t, BAD, where);
    assert.doesNotMatch(t, NOT_YET, where);
    assert.doesNotMatch(t, /\n\n\n|^\n|\n$/, where);
  };
  for (const [bound, awake] of [[true, false], [true, true], [false, false]]) {
    for (const spot of HERE) {
      for (const how of ['right', 'wrong', 'again']) {
        for (const realm of [4, 5]) {
          const s = life({ bound, awake, realm, lv: awake ? 7 : 4 });
          SEE[spot](s);
          if (how === 'again') {
            s.vars.dao = { told: 1, wu: [{ at: spot, way: SPOTS[spot].way, day: 400, line: 'x。' }], at: { [spot]: { n: 1, last: 400 } } };
            if (spot === 'farewell') s.vars.dao.at['gr_bing_sou'] = { n: 1, last: 400 };
            if (spot === 'jiazi') s.vars.jiazi.later = {};
          }
          before(s, spot);
          const where = `${spot} ${how} ${bound}/${awake}/${realm}`;
          check(resolve(EVENTS[`dao_${spot}`].title, s, s.pending.ctx), where);
          check(s.pending.text, where);
          for (const c of s.pending.choices) check(c.text, where);
          const said = how === 'again' ? (choose(s, s.pending.choices[0].i), s.pending?.result?.text) : answer(s, spot, how);
          if (said) check(said, where);
          if (!bound) assert.doesNotMatch(`${s.pending?.text}${said}`, /叮——|玄微/, where);
          if (awake) assert.doesNotMatch(`${said}`, /叮——/, where);
        }
      }
    }
    for (const way of WAY_IDS) {
      const s = life({ bound, awake, lv: awake ? 7 : 4 });
      const at = Object.keys(SPOTS).find((x) => SPOTS[x].way === way);
      s.vars.dao = { told: 1, wu: [1, 2, 3].map((i) => ({ at, way, day: 400 + i, line: `第${i}句。` })), at: {} };
      startEvent(s, 'dao_done');
      check(s.pending.text, way);
      choose(s, s.pending.choices[0].i);
      check(s.pending.result.text, way);
      const t = life({ bound, awake, lv: awake ? 7 : 4 });
      t.vars.dao = { told: 1, way: way === 'jian' ? 'dan' : 'jian', wu: s.vars.dao.wu.map((x) => ({ ...x })), at: {} };
      for (const k of [0, 1]) {
        startEvent(t, 'dao_turn');
        check(t.pending.text, way);
        choose(t, t.pending.choices[k].i);
        if (t.pending?.result) check(t.pending.result.text, way);
        clear(t);
      }
    }
  }
});

test('the pictures beside them: nobody beside a stone; whoever speaks beside the rest', () => {
  for (const spot of ['cleft', 'tomb', 'ge', 'dome', 'palace', 'guanxing', 'wanghe', 'mirror', 'luoxing', 'home', 'wanger', 'farewell']) {
    const s = life();
    SEE[spot](s);
    before(s, spot);
    assert.equal(speakerOf(s, s.pending), null, spot);
  }
  for (const spot of ['crane', 'boat', 'jiazi']) {
    const s = life();
    SEE[spot](s);
    before(s, spot);
    assert.equal(speakerOf(s, s.pending)?.look, 'boatman', spot);
  }
});

test('what the 修煉 page shows of it: nothing before there is anything; then the way, the last three, what waits', () => {
  const s = life({ realm: 3 });
  assert.equal(daoPage(s), null);
  s.player.realm = 4;
  SEE.cleft(s);
  SEE.tomb(s);
  const at = (n) => daoPage(s).ways.find((w) => w.name === n);
  assert.deepEqual(daoPage(s).ways.map((w) => w.name), Object.values(WAYS));
  assert.equal(daoPage(s).way, null);
  assert.deepEqual(daoPage(s).three, []);
  assert.deepEqual([at('劍').waits, at('劍').done], [['斷劍峰的劍痕', '古戰場的劍冢碑'], []]);
  assert.deepEqual([at('星').waits, at('星').done], [[], []]);
  wu(s, 'cleft');
  assert.deepEqual([at('劍').waits, at('劍').done], [['古戰場的劍冢碑'], ['斷劍峰的劍痕']]);
  assert.deepEqual(daoPage(s).three, [{ way: '劍', name: '斷劍峰的劍痕', line: '先站住。' }]);
  // the array is waited for wherever you are; the river keeps its own days
  s.vars.array = 1;
  s.player.loc = 'qingshi_town';
  s.vars.jiazi.seen = true;
  assert.deepEqual([at('陣').waits, at('渡').waits], [['洞府的聚靈陣'], ['甲子七夕（等它來）']]);
  wu(s, 'tomb');
  wu(s, 'ye');
  pickText(s, '是劍');
  continueEvent(s);
  assert.equal(daoPage(s).way, '劍');
  assert.equal(daoPage(s).since, s.day);
  assert.equal(daoPage(s).three.length, 3);
  // an apron's worth of it at 金丹 is shown as well
  const t = life({ realm: 3 });
  t.vars.fan = { at: null, sum: {}, wu: [dayAt(60)], seen: [] };
  assert.deepEqual(daoPage(t).three, [{ way: '人間', name: '凡人的店', line: '該起來了。' }]);
});

test('kept in the save; a save from before has none of it and is none the worse', () => {
  const s = life();
  for (const x of ['cleft', 'tomb', 'ye']) wu(s, x);
  pickText(s, '是劍');
  continueEvent(s);
  const raw = JSON.parse(serialize(s));
  const t = migrate(raw.s || raw);
  assert.equal(daoOf(t), 'jian');
  assert.deepEqual(wuOf(t), wuOf(s));
  assert.ok(!mayLook(t, 'cleft'));
  const old = fresh(5);
  assert.deepEqual(wuOf(old), []);
  assert.equal(daoOf(old), null);
  assert.equal(leaning(old), null);
  for (const spot of HERE) assert.ok(!mayLook(old, spot), spot);
  put(late(90), 'h_chun', 1);
});
