// (3.2 T2) After 衍九 has come into your 雷劫, or has not (docs/3.2化神做法.md 二; world/yanjiu.js, content/events/yanjiu.js): sent home with
// his hair white; gone ahead to 雷澤, to wait for you by the water; a star in your sleeve; a stone that stays hot; a star on the plain.
// And 候門坡 with one fewer at the fire: whatever is said there has to be as true without him as with him.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { atGate, clouded, play } from './jiekit.js';
import { NOT_WORDS, everySay } from './heirkit.js';
import { finish, pickText } from './helpers.js';
import * as E from '../src/world/explore.js';
import { EVENTS, EVENT_LIST } from '../src/content/index.js';
import { continueEvent, pickEvent, resolve, startEvent } from '../src/core/events.js';
import { advance, newReport } from '../src/core/time.js';
import { dayAt, yearNow } from '../src/core/calendar.js';
import { migrate } from '../src/core/save.js';
import { jieOver } from '../src/core/jie.js';
import { nextGoal } from '../src/world/guide.js';
import { starsOf } from '../src/world/stars.js';
import { bioOf } from '../src/world/heirs.js';
import { pastOf } from '../src/world/npcs.js';
import { fateLine } from '../src/world/ending.js';
import { annalsOf } from '../src/content/annals.js';
import { POI_BY_ID } from '../src/world/places.js';
import { HIS_DAY, yanAtBoard, yanEnd, yanPromise, yanWaits, yjState } from '../src/world/yanjiu.js';
import { boardMoves, yanjiuLeft } from '../src/world/tianqing.js';

const BAD = /undefined|NaN|\[object|劍仙|師徒|徒弟|紙的背面|飛升/;
const words = (s) => [s.pending?.title, s.pending?.text, s.pending?.result?.text, ...(s.pending?.choices || []).map((c) => c.text)].filter(Boolean).join('\n');
const day = (s, n = 1) => { for (let k = 0; k < n; k++) { advance(s, 1, 'travel', newReport()); s.pending = null; } };

/** One of 化神 on 候門坡, who knows the three of them (met: false: nobody there yet). */
function there({ met = true, realm = 5, region = 'houmen', ...opts } = {}) {
  const s = atGate({ region, ...opts });
  Object.assign(s.player, { realm, stage: realm === 5 ? 0 : 3, xw: 0 });
  // (set down there, one has walked in on them: as if one had not)
  s.flags.hm_met = met;
  delete s.seen.hm_first;
  for (const id of ['yan_jiu', 'bu_qiao', 'yun_niang']) Object.assign(s.npcs[id], met ? { met: true, favor: 45, metDay: s.day - 3600 } : { met: false, favor: 0, metDay: null });
  return s;
}
/** …and it is over with him, one way or another: 'star' (in your sleeve), 'stone', 'old' (his day came round), or he waits at 雷澤 ('walk'). */
const WAYS = ['star', 'stone', 'old', 'walk'];
function without(how, opts = {}) {
  const s = there(opts);
  if (how === 'old') s.day = HIS_DAY + 3;
  Object.assign(yjState(s), { told: s.day - 900, said: 'come', why: s.day - 900, n: 1 });
  if (how === 'walk') {
    yjState(s).beat = s.day - 20;
    yanPromise(s);
  } else yanEnd(s, how);
  if (how === 'star') s.player.items.yan_star = 1;
  if (how === 'stone') s.player.items.yan_stone = 1;
  return s;
}

// ── sent home, or gone ahead ──

/** The thunder over, and you through it: he sits there with his hair white. */
function beaten({ met = true } = {}) {
  const s = clouded({ region: 'wilds' });
  if (met) {
    s.flags.hm_met = true;
    for (const id of ['yan_jiu', 'bu_qiao', 'yun_niang']) Object.assign(s.npcs[id], { met: true, favor: 45, metDay: s.day - 3600 });
  }
  s.vars.yj = { told: met ? s.day - 20 : undefined, n: 1 };
  s.jie = { ...s.jie, on: true, place: 'plain', yj: 'sat' };
  jieOver(s, 'won', newReport(), 'leijie', { came: true });
  continueEvent(s);
  assert.equal(s.pending?.id, 'yj_sat');
  return s;
}

test('beaten, and sent home: he is at the board again, white-haired, and you can still promise him', () => {
  const s = beaten();
  pickText(s, '雲娘的水開了');
  finish(s);
  assert.ok(yanAtBoard(s));
  assert.equal(s.npcs.yan_jiu.white, true);
  assert.ok(s.vars.yj.beat != null);
  assert.equal(pickEvent(s, 'visit', 'houmen', { npc: 'yan_jiu' }), 'yj_visit', 'nothing that comes too late to say');
  // on another day, at the board: what he wanted it for, and your word
  startEvent(s, 'yj_visit', { npcId: 'yan_jiu' });
  pickText(s, '做什麼');
  assert.ok(s.vars.yj.why != null);
  finish(s);
  startEvent(s, 'yj_visit', { npcId: 'yan_jiu' });
  pickText(s, '替你帶');
  assert.match(s.pending.result.text, /雷澤/);
  finish(s);
  assert.ok(yanWaits(s));
  startEvent(s, 'yj_visit', { npcId: 'bu_qiao' });
});

test('beaten, and you promise him then and there: he goes ahead to 雷澤, and waits for you by the water', () => {
  for (const met of [true, false]) {
    const s = beaten({ met });
    assert.doesNotMatch(words(s), BAD);
    if (!met) assert.match(s.pending.text, /衍九/, 'he says what he is called');
    pickText(s, '做什麼');
    continueEvent(s);
    pickText(s, '替你帶');
    assert.match(s.pending.result.text, /水邊/);
    finish(s);
    assert.ok(s.npcs.yan_jiu.met);
    assert.ok(yanWaits(s));
    assert.equal(nextGoal(s).key === 'yj:leize' || nextGoal({ ...s, world: { ...s.world, map: 'tianqing' } }).key === 'yj:leize', true, 'the line at the top knows it');
  }
});

test('he waits there as long as it takes, and is where you would look for him; and then he goes, on a day he chose', () => {
  const s = without('walk', { region: 'leize' });
  const he = () => E.peopleInWorld(s).find((n) => n.id === 'yan_jiu');
  assert.ok(he(), 'by the water');
  day(s, 400);
  assert.ok(he(), 'a year on as well');
  assert.equal(pickEvent(s, 'visit', 'leize', { npc: 'yan_jiu' }), 'yj_leize');
  // not yet
  startEvent(s, 'yj_leize', { npcId: 'yan_jiu' });
  pickText(s, '再等等');
  finish(s);
  assert.ok(yanWaits(s));
  // and then
  startEvent(s, 'yj_leize', { npcId: 'yan_jiu' });
  assert.doesNotMatch(words(s), BAD);
  pickText(s, '坐下來');
  continueEvent(s);
  assert.match(s.pending.text, /雲娘/);
  assert.match(s.pending.text, /不鞘/);
  pickText(s, '不是今天');
  assert.match(s.pending.result.text, /掌心/);
  finish(s);
  assert.equal(s.player.items.yan_star, 1);
  assert.equal(s.npcs.yan_jiu.alive, false);
  assert.equal(s.vars.yj.end.how, 'star');
  assert.ok(!he());
  assert.ok(!starsOf(s).some((x) => x.id === 'yan_jiu'), 'a star in your hand does not lie on the plain as well');
});

// ── too late ──

test('past the thunder already (a save of 3.1, or you told him 「現在不行」): he says he is a step too late, once', () => {
  const s = there();
  assert.equal(pickEvent(s, 'visit', 'houmen', { npc: 'yan_jiu' }), 'yj_late');
  startEvent(s, 'yj_late', { npcId: 'yan_jiu' });
  assert.match(s.pending.text, /晚了一步/);
  assert.doesNotMatch(words(s), BAD);
  pickText(s, '幸好');
  finish(s);
  assert.equal(pickEvent(s, 'visit', 'houmen', { npc: 'yan_jiu' }), 'yj_visit');
  const t = there();
  s.vars.yj = null;
  Object.assign(yjState(t), { n: 1, sent: t.day - 100 });
  assert.equal(pickEvent(t, 'visit', 'houmen', { npc: 'yan_jiu' }), 'yj_late');
  assert.equal(nextGoal(t).key, 'yj:late');
  startEvent(t, 'yj_late', { npcId: 'yan_jiu' });
  assert.match(t.pending.text, /現在不行/);
  assert.doesNotMatch(t.pending.text, /晚了一步/);
  pickText(t, '做什麼');
  continueEvent(t);
  pickText(t, '替你帶');
  finish(t);
  assert.ok(yanWaits(t));
  assert.notEqual(nextGoal(t).key, 'yj:late');
  // one of 元嬰 is not too late for anything
  const u = there({ realm: 4 });
  assert.notEqual(pickEvent(u, 'visit', 'houmen', { npc: 'yan_jiu' }), 'yj_late');
});

// ── his own day ──

test('天元三千四百零一年五月: he goes, at the board, on the day that is written; you hear of it, if you knew him', () => {
  for (const met of [true, false]) {
    const s = there({ met, region: 'wilds' });
    s.day = HIS_DAY - 3;
    s.npcs.yan_jiu.met = met;
    day(s);
    assert.ok(yanAtBoard(s));
    day(s, 3);
    assert.equal(s.npcs.yan_jiu.alive, false);
    assert.equal(s.vars.yj.end.how, 'old');
    assert.equal(s.npcs.yan_jiu.went, 'age');
    const said = s.rumors.filter((r) => r.ref === 'yan_jiu');
    assert.equal(said.length, met ? 1 : 0);
    if (met) assert.match(said[0].text, /候門坡/);
    day(s, 40);
    assert.equal(s.rumors.filter((r) => r.ref === 'yan_jiu').length, met ? 1 : 0, 'once');
  }
});

test('the years he has left run out as they should: one in the last year but one, none in the last', () => {
  const s = there();
  s.day = dayAt(388, 6, 1);
  assert.equal(yearNow(s), 3400);
  assert.equal(yanjiuLeft(s), 1);
  s.day = dayAt(389, 2, 1);
  assert.equal(yanjiuLeft(s), 0);
  const seen = new Set();
  for (let k = 0; k < 60; k++) {
    s.day = dayAt(389, 1, 1) + k;
    seen.add(resolve(EVENTS.yj_visit.text, s, { npcId: 'yan_jiu', npc: s.npcs.yan_jiu }));
  }
  for (const t of seen) {
    assert.match(t, /零/);
    assert.doesNotMatch(t, NOT_WORDS);
  }
  // and whoever meets him first in that year is not told 「零年，零四個月」
  const first = EVENTS.hm_first.steps;
  s.flags.hm_met = false;
  for (const k of ['said', 'back', 'mum']) assert.doesNotMatch(resolve(first[k].text, s, { data: {} }), /零年/, k);
});

// ── 候門坡, one fewer ──

const COPY = new Set(EVENT_LIST.filter((ev) => [].concat(ev.nodes || []).includes('houmen') || /^(hm|yj|bq|yn)_/.test(ev.id) || ev.id === 'bz_knock').map((ev) => ev.id));
/** His own pages: nobody reads them once he is gone. */
const HIS = new Set(['yj_told', 'yj_visit', 'yj_game', 'yj_late', 'yj_thunder', 'yj_sat', 'yj_star', 'yj_stone', 'yj_leize']);
/** He is spoken of as being there: saying, doing, or counted in. */
const HE_IS = /衍九(說|捏|落|看|坐|笑|抬|連|把|正|搬|也|和|在|問|沒有動)|和衍九|三個人(一起|都|互相)|你們三個|兩個人(都|一起)(看|抬|沒)|棋盤兩邊|正著放的(有)?四隻|有四隻|四隻碗|輪到衍九|「衍九。」穿|穿袍子的|三名化神|三個化神|坡下有三個/;
/** …of these it may be said all the same: what he did, in words of somebody else. */
const MAY = /^(hm_first|hm_less|bq_visit|yn_visit)$/;

test('with him gone, or waiting at 雷澤: nothing anybody says on 候門坡 has him sitting there', () => {
  const wrong = new Set();
  const names = new Set();
  let read = 0;
  for (const how of WAYS) {
    for (const over of [{}, { hm_less: true }]) {
      if (how === 'walk' && over.hm_less) continue;
      const s = without(how);
      Object.assign(s.flags, over);
      for (const tod of [10, 21]) {
        for (let d = 0; d < 7; d++) {
          const t = { ...s, tod, day: s.day + d };
          for (const ev of EVENT_LIST) {
            if (!COPY.has(ev.id) || HIS.has(ev.id)) continue;
            everySay(ev, t, (x, where) => {
              read++;
              if (NOT_WORDS.test(x)) wrong.add(`${how} ${ev.id}/${where}: ${x}`);
              if (HE_IS.test(x)) wrong.add(`${how} ${ev.id}/${where}: ${x.match(HE_IS)[0]} …${x.slice(0, 60)}`);
              if (/衍九/.test(x)) names.add(ev.id);
            }, ['hm_less', 'hm_met']);
          }
        }
      }
    }
  }
  assert.ok(read > 3000, `${read}`);
  assert.deepEqual([...wrong], []);
  for (const id of names) assert.match(id, MAY, `${id} speaks of him by name`);
});

test('…nor does anything there to look at, or to hear as you walk by', () => {
  for (const how of WAYS) {
    const s = without(how);
    for (const id of ['hm_fire', 'hm_board', 'hm_stove', 'hm_shelf', 'hm_stump']) {
      const t = resolve(POI_BY_ID[id].text || '', s);
      assert.doesNotMatch(t, HE_IS, `${how} ${id}`);
    }
    for (const n of ['bu_qiao', 'yun_niang']) assert.doesNotMatch(bioOf(s.npcs[n], s), HE_IS);
    for (const a of annalsOf(s).have) assert.doesNotMatch(a.text, /現在等著的是三個/, `${how} ${a.id}`);
    // (the game goes on: 不鞘 puts down his stones for him)
    assert.ok(boardMoves(s) >= 217);
  }
});

test('coming back to the fire the first time after: 雲娘 turns a bowl over, and pours three cups all the same', () => {
  for (const how of ['star', 'stone', 'old']) {
    const s = without(how);
    const fire = () => pickEvent(s, 'explore', 'houmen', { poi: 'hm_fire' });
    assert.equal(fire(), 'hm_less', how);
    startEvent(s, 'hm_less');
    assert.match(s.pending.text, /二十四/);
    assert.match(s.pending.text, /三碗/);
    assert.match(s.pending.text, { star: /袖子/, stone: /黑子/, old: /零/ }[how]);
    assert.doesNotMatch(words(s), BAD);
    pickText(s, '喝');
    finish(s);
    assert.notEqual(fire(), 'hm_less', 'once');
    s.flags.hm_bowls = true;
    const stove = resolve(EVENTS.hm_stove_look.text, s, {});
    assert.match(stove, /三隻/);
    assert.match(stove, /二十四/);
  }
  const s = without('walk');
  assert.notEqual(pickEvent(s, 'explore', 'houmen', { poi: 'hm_fire' }), 'hm_less', 'not while he sits by the water');
  const t = there();
  assert.notEqual(pickEvent(t, 'explore', 'houmen', { poi: 'hm_fire' }), 'hm_less', 'nor while he is there');
});

// ── the first time at the fire, for one who met him elsewhere, or never will ──

/** Through the first page at the fire, by one answer: all that was read. */
function first(s, answer) {
  startEvent(s, 'hm_first');
  const read = [];
  for (let k = 0; k < 20 && s.pending; k++) {
    read.push(words(s));
    if (s.pending.result || !s.pending.choices.length) continueEvent(s);
    else if (read.length === 1) pickText(s, answer(s));
    else pickText(s, s.pending.choices[0].text);
  }
  return read.join('\n');
}
const ANSWERS = [(s) => s.pending.choices[0].text, () => '你呢', () => '不答'];

test('the first time at the fire, for one he came to in the thunder: he knows you, and asks what he always asks', () => {
  for (const answer of ANSWERS) {
    const s = there({ met: false });
    Object.assign(yjState(s), { n: 1, sent: s.day - 100 });
    const t = first(s, answer);
    assert.match(t, /見過/);
    assert.match(t, /還有多少年/);
    assert.match(t, /三個人/);
    assert.doesNotMatch(t, NOT_WORDS);
    assert.ok(s.flags.hm_met);
    for (const id of ['yan_jiu', 'bu_qiao', 'yun_niang']) assert.ok(s.npcs[id].met, id);
  }
});

test('the first time at the fire, with him already gone: there are two of them, and she asks it for him', () => {
  for (const how of WAYS) {
    for (const answer of ANSWERS) {
      const s = without(how, { met: false });
      if (how !== 'old') s.npcs.yan_jiu.met = true;
      const t = first(s, answer);
      assert.match(t, /還有多少年/, how);
      assert.doesNotMatch(t, HE_IS, how);
      assert.doesNotMatch(t, NOT_WORDS);
      assert.ok(s.flags.hm_met);
      assert.ok(s.npcs.bu_qiao.met && s.npcs.yun_niang.met);
      assert.equal(!!s.npcs.yan_jiu.met, how !== 'old', 'nobody you could still meet');
      const next = pickEvent(s, 'explore', 'houmen', { poi: 'hm_fire' });
      assert.equal(next === 'hm_less', how === 'star' || how === 'stone', `${how}: what you have of him, you show her afterwards`);
    }
  }
});

// ── what is written ──

test('his star: on the plain if it was not put in your hand; and it can be taken along from there', () => {
  for (const how of ['stone', 'old']) {
    const s = without(how, { region: 'luoxing' });
    const lies = () => starsOf(s).findIndex((x) => x.id === 'yan_jiu');
    assert.ok(lies() >= 0, how);
    startEvent(s, 'ls_star_read', { data: { poi: `ls_star_${lies()}` } });
    assert.match(s.pending.text, /三千四百零一年/);
    assert.match(s.pending.text, /是我笑的/);
    assert.doesNotMatch(words(s), BAD);
    pickText(s, '袖子');
    finish(s);
    assert.equal(s.player.items.yan_star, 1);
    assert.equal(lies(), -1, 'and is not there any more');
    assert.ok(s.vars.yj.end.taken != null);
  }
  assert.equal(starsOf(without('star')).some((x) => x.id === 'yan_jiu'), false);
});

test('what is kept of him says how it ended', () => {
  const lines = new Set();
  for (const how of ['star', 'stone', 'old']) {
    const s = without(how);
    s.sys.lv = 7;
    const past = pastOf(s, 'yan_jiu').join('\n');
    const fate = fateLine(s, 'yan_jiu');
    for (const t of [past, fate, bioOf(s.npcs.yan_jiu, s)]) assert.doesNotMatch(t, BAD);
    assert.match(fate, /^命簿：天元三千四百零一年，歿。/);
    lines.add(past).add(fate);
  }
  assert.equal(lines.size, 6, 'each of them another way');
  assert.match(fateLine(there(), 'yan_jiu'), /他自己讀過很多遍了/);
  const w = without('walk');
  assert.match(bioOf(w.npcs.yan_jiu, w), /雷澤/);
});

// ── saves ──

test('a save in any of these states comes back as it was', () => {
  for (const how of WAYS) {
    const s = without(how);
    const t = migrate(JSON.parse(JSON.stringify(s)));
    assert.deepEqual(t.vars.yj, s.vars.yj);
    assert.deepEqual(t.npcs.yan_jiu, s.npcs.yan_jiu);
    play(t, 2);
  }
  // …and one that never heard of any of this has nothing made up for it
  const raw = JSON.parse(fs.readFileSync(new URL('./fixtures/save-3.1-hs.json', import.meta.url), 'utf8'));
  const old = migrate(raw.s || raw);
  E.ensureWorld(old);
  play(old, 2);
  assert.equal(old.vars.yj, undefined);
  assert.ok(yanAtBoard(old));
});
