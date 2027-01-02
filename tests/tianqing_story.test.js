// 天傾's stories (3.0「天傾」, docs/3.0天傾做法.md 四～七): he asks to go back and knock once more; the three who wait at
// 候門坡 (衍九, 不鞘, 雲娘), their game, their fire; the gate on 不周山, and who answers; the stars on 落星原, a name
// each — your own dead among them; 天腳, where you put out your hand and it is paper. And every card of it opened under
// every way things can stand: the system asleep, awake, or none; your page as each of its ends left it, or none.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import { useMap } from '../src/world/atlas.js';
import { NODES } from '../src/world/map.js';
import { POIS, POI_BY_ID } from '../src/world/places.js';
import { NAMED } from '../src/world/npcs.js';
import { EVENTS } from '../src/content/index.js';
import TIANQING from '../src/content/events/tianqing.js';
import LUOXING from '../src/content/events/luoxing.js';
import HOUMEN from '../src/content/events/houmen.js';
import { startEvent, choose, continueEvent, endRealFight, pickEvent, takeDue } from '../src/core/events.js';
import { dayAt, dateOf } from '../src/core/calendar.js';
import { isScheduled } from '../src/core/schedule.js';
import { LOOKS } from '../src/art/figures.js';
import { hasProp } from '../src/art/sprites.js';
import { SHOPS } from '../src/content/items.js';
import {
  tqOf, tqState, callDue, callDays, knocks, gateListens, KNOCK_GAP, yanjiuLeft, YAN_JIU_LEFT_3060, boardMoves, boardTurn, skyTouched, ownPit, cnWhole, cnCount,
} from '../src/world/tianqing.js';
import { starsOf, starAt, STAR_SLOTS } from '../src/world/stars.js';
import { darkAt } from '../src/world/dark.js';
import { serialize, parseSave } from '../src/core/save.js';
import { resolvePending, goToPoi, goTo, pickText, finish } from './helpers.js';
import { atTianqing, over, tick, standAt, PAGES } from './tq.js';

after(() => useMap('donghuang'));

const ALL = [...TIANQING, ...LUOXING, ...HOUMEN];

/** Up to a place and see to it (whatever the first visit says, first). */
function at(s, poi, want) {
  goToPoi(s, poi);
  resolvePending(s);
  for (let k = 0; k < 6 && s.pending?.id !== want; k++) {
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: poi });
  }
  assert.equal(s.pending?.id, want, `${want} at ${poi}`);
}

/** A person of the story, met, and gone: how, and when. */
function gone(s, id, how = 'age', day = 3000, more = {}) {
  Object.assign(s.npcs[id], { met: true, metDay: 10, alive: false, diedDay: day, ...(how === 'torn' ? { nightTorn: true } : { went: how }), ...more });
}

/** Someone met on the road (not of the story), and gone. */
function stranger(s, id, name, how, { favor = 0, day = 4000, at: where = 'qingshi_town' } = {}) {
  s.npcs[id] = { id, name, title: '行商', gender: '男', age: 50, realm: 1, stage: 2, loc: where, alive: false, met: true, metDay: 200, metAt: 'qingshi_town', favor, diedDay: day, went: how, wentAt: where };
}

// ── every card, however things stand ──

/** What is wrong with a piece of text, if anything. */
function bad(text, { empty = false } = {}) {
  if (typeof text !== 'string') return `not text: ${String(text)}`;
  if (!text.trim()) return empty ? null : 'nothing in it';
  if (/undefined|null|NaN|\[object|function|=>/.test(text)) return 'a hole in it';
  if (/\{\w+\}/.test(text)) return 'a name not put in';
  if (/\n{3,}|^\s|\s$/.test(text)) return 'a gap in it';
  if (/[，。、；：]{2,}|「」|^[，。]/.test(text)) return 'its marks are wrong';
  if (/[,;!?](?![0-9])/.test(text)) return 'half-width marks';
  for (const [a, b] of ['「」', '『』', '《》', '（）']) if (text.split(a).length !== text.split(b).length) return `${a} without ${b}`;
  return null;
}

/** Open a card and go down every way through it; say(text, where) for all there is to read. */
function crawl(s, id, opts, say) {
  const seen = new Set();
  const walk = (t, path) => {
    const p = t.pending;
    if (!p) return;
    const key = `${p.id}.${p.step}.${p.choices.map((c) => c.i).join()}`;
    if (seen.has(key) || path.length > 9) return;
    seen.add(key);
    const where = [...path, `${p.id}.${p.step}`].join(' > ');
    say(p.title, `${where} title`);
    say(p.text, where);
    const words = p.choices.map((c) => c.text);
    for (const w of words) say(w, `${where} a choice`);
    assert.equal(new Set(words).size, words.length, `${where}: two choices the same`);
    assert.ok(p.choices.some((c) => !c.disabled && !c.fallback), `${where}: nothing to press`);
    for (const c of p.choices) {
      if (c.disabled) {
        say(c.disabled, `${where} [${c.text}] why not`);
        continue;
      }
      // (what chance decides, both ways: a few tries of the same)
      const tries = EVENTS[p.id].steps ? 1 : [].concat(EVENTS[p.id].choices || [])[c.i]?.check ? 4 : 1;
      for (let n = 0; n < tries; n++) {
        const u = structuredClone(t);
        u.rng = ((u.rng || 1) + n * 7919) >>> 0;
        choose(u, c.i);
        const ends = u.rtFight ? ['won', 'lost', 'fled'].map((how) => {
          const v = structuredClone(u);
          endRealFight(v, how);
          return v;
        }) : [u];
        for (const v of ends) {
          const r = v.pending?.result;
          assert.ok(r, `${where} [${c.text}] comes to something`);
          say(r.text || '', `${where} [${c.text}] →`, { empty: true });
          for (const line of (v.life || []).slice(-3)) say(line.text ?? '。', `${where} [${c.text}] the life's log`);
          assert.ok(Number.isFinite(v.player.hp) && Number.isFinite(v.tod) && Number.isFinite(v.day), `${where} [${c.text}]: numbers`);
          assert.ok(!v.dead, `${where} [${c.text}]: nobody dies of a card here`);
          continueEvent(v);
          walk(v, [...path, `${p.id}.${p.step}[${c.text.slice(0, 6)}]`]);
        }
      }
    }
  };
  const t = structuredClone(s);
  startEvent(t, id, opts);
  walk(t, []);
}

/** Late in the story, everything here half told, so that every choice there is shows. */
function late(s) {
  Object.assign(s.flags, {
    hm_met: true, tq_called: true, xl_stone_back: true, yj_copy: true, bq_rule: true, bq_wait: true, yn_wait: true, hu_story_crack: true, hu_story_founder: true,
    tj_ancestors_seen: true, sun_past: true, lin_breakup_seen: true, hl_seen: true, hanyi_story: true, hanyi_met: true, gate_go_home: true,
  });
  Object.assign(tqState(s), { sky: s.day - 5, looked: 'x' });
  s.vars.met = { ...s.vars.met, shi_lei: 3, tian_du: 3 };
  s.vars.kills = { ...s.vars.kills, lei_shou: 1 };
  s.nodes.duxue.visited = true;
  s.npcs.ye_guhan.met = true;
  s.npcs.han_yi.met = true;
  gone(s, 'wang_er', 'age', 3000);
  gone(s, 'song_he', 'torn', 3100);
  gone(s, 'zhao_hu', 'age', 3200);
  gone(s, 'qian_banxian', 'age', 3300);
  gone(s, 'lin_chen', 'road', null);
  stranger(s, 'x1', '周大', 'age', { favor: 50 });
  stranger(s, 'x2', '吳三', 'road', { favor: -30 });
  stranger(s, 'x3', '鄭六', 'you', { day: null });
  stranger(s, 'x4', '王五', 'age', { favor: 14 });
  return s;
}

const ENDS = ['finger_thrown', 'finger_destroyed', 'finger_sealed', 'finger_taken', 'finger_court'];

for (const awake of [false, true]) {
  test(`every card of 天傾, the system ${awake ? 'awake' : 'asleep (and with none at all)'}, your page as each of its ends left it: nothing blank, nothing broken`, () => {
    const wrong = [];
    let read = 0;
    const base = atTianqing(3100 + (awake ? 1 : 0), { awake, frags: ['frag_snow'] });
    PAGES.forEach((page, k) => {
      for (const when of ['new', 'late']) {
        const s = page || awake ? atTianqing(3110 + k * 2 + (awake ? 1 : 0), { awake, page, frags: awake ? 'all' : ['frag_snow'] }) : structuredClone(base);
        if (when === 'late') {
          late(s);
          s.flags[ENDS[k % ENDS.length]] = true;
          if (k % 2) s.player.items.duantian_sword = 1;
          if (k === 2) s.vars.zhao_end = 'old';
          if (k === 3) s.vars.zhao_end = 'buried';
          if (k === 4) s.flags.promise_atu = true;
          if (k === 5) s.flags.songhe_saved = true;
        }
        // (nobody in your head: only when nothing of him ever was)
        const unbound = !awake && k === 1 && when === 'new';
        if (unbound) s.sys.bound = false;
        for (const [tod, days] of when === 'late' ? [[12, 0], [23, 1], [8, 2]] : [[12, 0], [23, 1]]) {
          s.tod = tod;
          s.day += days;
          for (const ev of ALL) {
            if (ev.id === 'yn_seventh' && when === 'new') continue;
            // (these two need him, or a system to be asked by)
            if (unbound && ev.id === 'tq_call') continue;
            const pois = !ev.poi ? [null] : [].concat(ev.poi).filter((id) => !/^ls_star_/.test(id) || starAt(s, +id.slice(8)));
            for (const poi of pois) {
              crawl(s, ev.id, { data: poi ? { poi } : null, npcId: ev.npc || null }, (text, where, how) => {
                read++;
                const why = bad(text, how);
                if (why) wrong.push(`${why} — ${page || 'no page'} ${when} ${tod}h: ${where}: ${JSON.stringify(text)?.slice(0, 160)}`);
              });
            }
          }
        }
      }
    });
    assert.ok(read > 8000, `${read} pieces of text read`);
    assert.deepEqual([...new Set(wrong)].slice(0, 12), []);
  });
}

// ── he asks ──

test('he asks once, to go back and knock: with the page he left there read, the gate not yet knocked at, and chapter 3 behind you (or its years)', () => {
  const s = atTianqing(3201, { awake: true });
  assert.ok(!callDue(s), 'not without the page from under the gate');
  s.sys.frags = ['frag_snow'];
  assert.ok(!callDue(s), 'nor in the first years, your page still open');
  s.day = dayAt(48, 1, 3);
  assert.ok(callDue(s), 'in 三〇六〇 he does, whatever became of your page');
  const t = atTianqing(3202, { awake: false, page: 'wash', frags: ['frag_snow'] });
  assert.ok(callDue(t), 'or as soon as it is settled');
  callDays(t);
  callDays(t);
  assert.ok(isScheduled(t, 'tq_call'));
  assert.equal(t.sched.filter((x) => x.ev === 'tq_call').length, 1, 'once');
  t.day += 8;
  assert.equal(takeDue(t, t.player.loc)?.id, 'tq_call');
  startEvent(t, 'tq_call');
  assert.match(t.pending.text, /^叮——/, 'the system does not know who set it');
  pickText(t, '不去');
  finish(t);
  assert.ok(t.flags.tq_called && !callDue(t), 'and that is all: he does not ask twice');
  startEvent(s, 'tq_call');
  assert.match(s.pending.text, /我想求你一件事/);
  s.pending = null;
  // (nobody in your head: nobody asks)
  s.sys.bound = false;
  assert.ok(!callDue(s));
});

// ── the gate ──

test('the gate answers: once, and then not for sixty days; year by year he asks his few things, and in the end he knocks back', () => {
  const s = atTianqing(3203, { frags: ['frag_snow'] });
  resolvePending(s);
  s.flags.hm_met = false;
  over(s, 'houmen');
  assert.equal(s.world.region, 'buzhou');
  at(s, 'bz_gate', 'bz_knock');
  assert.ok(!s.pending.text.includes('他'), 'a shut gate, and nobody said to be behind it');
  pickText(s, '敲門');
  continueEvent(s);
  assert.match(s.pending.text, /「又來一個。」/);
  assert.equal(knocks(s), 1);
  pickText(s, '你是誰');
  assert.match(s.pending.result.text, /「看門的。」/);
  finish(s);
  assert.ok(s.flags.bz_knocked && !gateListens(s));
  const knock = () => {
    at(s, 'bz_gate', 'bz_knock');
    pickText(s, knocks(s) && s.pending.choices.some((c) => /輕輕地/.test(c.text)) ? '輕輕地' : '敲門');
    continueEvent(s);
    const step = s.pending.step;
    finish(s);
    return step;
  };
  assert.equal(knock(), 'silent', 'the same day: nobody answers');
  const order = [];
  for (let n = 0; n < 6; n++) {
    s.day += KNOCK_GAP;
    order.push(knock());
  }
  assert.deepEqual(order, ['year', 'snow', 'play', 'sleep', 'hand', 'silent'], 'what he says of those on the slope waits until you have met them');
  s.flags.hm_met = true;
  s.day += KNOCK_GAP;
  assert.equal(knock(), 'five');
  assert.ok(s.flags.gate_go_home);
  assert.equal(knock(), 'back', 'everything said: he knocks back, on any day');
  s.day += KNOCK_GAP;
  assert.equal(knock(), 'back');
  // 玄微, with his name back since: he speaks up himself, once
  s.flags.sys_awakened = true;
  s.day += KNOCK_GAP;
  assert.equal(knock(), 'him');
  assert.ok(s.flags.bz_him);
  s.day += KNOCK_GAP;
  assert.equal(knock(), 'back');
});

test('knocked at first with 玄微 awake, it is he who answers', () => {
  const s = atTianqing(3204, { awake: true, frags: 'all' });
  over(s, 'houmen');
  at(s, 'bz_gate', 'bz_knock');
  pickText(s, '敲門');
  continueEvent(s);
  assert.equal(s.pending.step, 'him');
  assert.match(s.pending.text, /「又來一個。」/);
  assert.match(s.pending.text, /「是我。」/);
  assert.match(s.pending.text, /「……你怎麼還在敲。」/);
});

// ── 候門坡 ──

test('候門坡: the three, met once, as you walk up; 「你還有多少年？」; carried there first, you come out of the stone house', () => {
  const s = atTianqing(3205);
  goTo(s, 'houmen');
  assert.equal(s.pending?.id, 'hm_first');
  assert.match(s.pending.text, /^坡上有三間石屋/);
  assert.match(s.pending.text, /「你還有多少年？」$/);
  finish(s);
  for (const id of ['yan_jiu', 'bu_qiao', 'yun_niang']) assert.ok(s.npcs[id].met, NAMED[id].name);
  goTo(s, 'xilu');
  resolvePending(s);
  goTo(s, 'houmen');
  assert.notEqual(s.pending?.id, 'hm_first', 'once');
  // found out there before ever coming here
  const t = atTianqing(3206);
  standAt(t, 2620, 2120);
  t.world.carried = true;
  tick(t);
  for (let k = 0; k < 40 && !t.pending; k++) E.step(t, 0.05, { x: 1, y: 0 });
  assert.equal(t.pending?.id, 'hm_first');
  assert.match(t.pending.text, /^你掀開披風/);
});

test('衍九 knows to the year how long he has; the game of eight hundred years goes on by itself, a move every three or four', () => {
  const s = atTianqing(3207);
  s.day = dayAt(48, 1, 1);
  assert.equal(yanjiuLeft(s), YAN_JIU_LEFT_3060);
  const n = NAMED.yan_jiu;
  assert.equal(n.age + 48 + YAN_JIU_LEFT_3060, 2500, 'his age, and a 化神\'s span');
  const m = boardMoves(s);
  assert.equal(m, 217);
  s.day = dayAt(58, 1, 1);
  assert.equal(yanjiuLeft(s), YAN_JIU_LEFT_3060 - 10);
  assert.equal(boardMoves(s) - m, 2);
  assert.notEqual(boardTurn({ day: dayAt(48, 1, 1) }), boardTurn({ day: dayAt(52, 1, 1) }), 'turn about');
  s.day = dayAt(48 + 500, 1, 1);
  // ((3.2) and then it is that year: tests/yanless.test.js)
  assert.equal(yanjiuLeft(s), 0, 'never under none');
  assert.deepEqual([2, 12, 20, 200, 341, 2000, 2500].map(cnCount), ['兩', '十二', '二十', '兩百', '三百四十一', '兩千', '兩千五百']);
  assert.deepEqual([3060, 3100, 3105, 2969].map(cnWhole), ['三千零六十', '三千一百', '三千一百零五', '二千九百六十九']);
});

test('a game with 衍九: three days, a little understanding, and he wants two months to think it over; not won in a hurry', () => {
  const s = atTianqing(3208);
  goTo(s, 'houmen');
  resolvePending(s);
  s.player.attrs.wuxing = 30;
  let won = 0;
  for (let k = 0; k < 9; k++) {
    startEvent(s, 'yj_visit', { npcId: 'yan_jiu' });
    const again = s.pending.choices.find((c) => /下一盤/.test(c.text));
    assert.ok(!again.disabled, `game ${k + 1}`);
    pickText(s, '下一盤');
    continueEvent(s);
    assert.equal(s.pending.id, 'yj_game');
    const day = s.day;
    pickText(s, '請');
    assert.ok(s.day >= day + 3);
    if (/你贏了/.test(s.pending.result.text)) won++;
    if (k < 4) assert.equal(won, 0, 'nobody beats him in the first four');
    continueEvent(s);
    assert.equal(tqOf(s).game.n, k + 1);
    startEvent(s, 'yj_visit', { npcId: 'yan_jiu' });
    assert.ok(s.pending.choices.find((c) => /下一盤/.test(c.text)).disabled, 'he is still thinking of the last');
    s.pending = null;
    s.day += 60;
  }
  assert.ok(won > 0 && s.flags.yj_won);
});

test('what he sees when he looks at you is what became of your page — and he looks again when that has changed', () => {
  for (const [page, re] of [[null, /是白的/], ['wash', /沒有字/], ['keep', /『飛升』/], ['self', /一介散修/], ['su', /『飛升』/], ['open', /還是濕的/]]) {
    const s = atTianqing(3209, { page });
    s.flags.yj_copy = true;
    startEvent(s, 'yj_visit', { npcId: 'yan_jiu' });
    pickText(s, '你在看我什麼');
    assert.match(s.pending.result.text, re, String(page));
    continueEvent(s);
    startEvent(s, 'yj_visit', { npcId: 'yan_jiu' });
    assert.ok(!s.pending.choices.some((c) => /你在看我什麼/.test(c.text)));
    s.pending = null;
    tqState(s).looked = 'something else';
    startEvent(s, 'yj_visit', { npcId: 'yan_jiu' });
    assert.ok(s.pending.choices.some((c) => /你在看我什麼/.test(c.text)));
    s.pending = null;
  }
});

test('雲娘: on 七月初七 she walks the plain for one star, and you may walk with her; the line she wrote on the sky, and what is by it', () => {
  const s = atTianqing(3210);
  goTo(s, 'houmen');
  resolvePending(s);
  assert.notEqual(pickEvent(s, 'visit', 'houmen', { npc: 'yun_niang' }), 'yn_seventh');
  s.day = dayAt(20, 7, 7);
  assert.equal(pickEvent(s, 'visit', 'houmen', { npc: 'yun_niang' }), 'yn_seventh');
  assert.equal(pickEvent(s, 'explore', 'houmen', { poi: 'hm_stove' }), 'yn_seventh');
  startEvent(s, 'yn_seventh', { npcId: 'yun_niang' });
  pickText(s, '我陪你走');
  assert.match(s.pending.result.text, /「沒有。」雲娘說。/);
  finish(s);
  assert.ok(s.flags.yn_walked);
  assert.notEqual(pickEvent(s, 'visit', 'houmen', { npc: 'yun_niang' }), 'yn_seventh', 'once a year');
  // the letter
  assert.ok(!E.poiVisible(s, POI_BY_ID.tj_letter));
  Object.assign(s.flags, { yn_wait: true });
  tqState(s).sky = s.day;
  startEvent(s, 'yn_visit', { npcId: 'yun_niang' });
  pickText(s, '我去摸了天');
  finish(s);
  assert.ok(E.poiVisible(s, POI_BY_ID.tj_letter));
  at(s, 'tj_letter', 'tj_letter_read');
  assert.match(s.pending.text, /「水還熱著。」/);
  pickText(s, '看看旁邊');
  finish(s);
  startEvent(s, 'yn_visit', { npcId: 'yun_niang' });
  pickText(s, '你寫的那一行');
  assert.match(s.pending.result.text, /它每年，都深一點/);
});

test('雲娘\'s shelf sells what you need out there', () => {
  const S = SHOPS.houmen;
  assert.ok(S && S.stock.length >= 4);
  assert.equal(POI_BY_ID.hm_shelf.shop, 'houmen');
});

// ── 落星原 ──

test('the stars of those you knew: one for each who is gone, the earliest first; a pit for one the night tore out, and a name put back in it', () => {
  const s = atTianqing(3211);
  assert.equal(starsOf(s).length, 0);
  assert.ok(!POIS.some((p) => /^ls_star_/.test(p.id) && E.poiVisible(s, p)), 'nobody gone: none');
  gone(s, 'wang_er', 'age', 3000);
  gone(s, 'song_he', 'torn', 3100);
  stranger(s, 'x1', '周大', 'age', { favor: 50, day: 3500 });
  stranger(s, 'x2', '吳三', 'road', { day: 3600 });
  stranger(s, 'x3', '鄭六', 'you', { day: 3700 });
  s.npcs.x4 = { ...s.npcs.x1, id: 'x4', name: '沒見過', met: false };
  assert.deepEqual(starsOf(s).map((x) => x.id), ['wang_er', 'song_he', 'x1', 'x2', 'x3']);
  assert.equal(POIS.filter((p) => /^ls_star_/.test(p.id) && E.poiVisible(s, p)).length, 5);
  const read = (i) => {
    at(s, `ls_star_${i}`, 'ls_star_read');
    const t = `${s.pending.title}\n${s.pending.text}`;
    pickText(s, '在旁邊坐一會兒');
    finish(s);
    return t;
  };
  assert.match(read(0), /王二的星[^]*平安終老[^]*掏鳥窩/);
  assert.match(read(2), /周大的星[^]*壽終[^]*我認識他/);
  assert.match(read(3), /死在青石鎮/);
  assert.match(read(4), /後面的字看不清/);
  // the pit: no light in it by night (a star's keeps 天蠹 off)
  s.tod = 23;
  const pit = POI_BY_ID.ls_star_1;
  const lit = POI_BY_ID.ls_star_0;
  assert.equal(E.poiSprite(s, pit), 'star_pit');
  assert.equal(E.poiSprite(s, lit), 'star');
  assert.ok(!darkAt(s, lit.x, lit.y + 30));
  assert.ok(darkAt(s, pit.x, pit.y + 30));
  s.tod = 12;
  at(s, 'ls_star_1', 'ls_star_read');
  assert.equal(s.pending.title, '一個坑');
  pickText(s, '刻上「松鶴道人」');
  assert.match(s.pending.result.text, /刻上四個字：松鶴道人。/);
  finish(s);
  at(s, 'ls_star_1', 'ls_star_read');
  assert.match(s.pending.text, /石頭上刻著：松鶴道人/);
  assert.ok(!s.pending.choices.some((c) => /刻上/.test(c.text)), 'once is enough');
});

test('more of them than there is room for: the story\'s own always, then those you knew best', () => {
  const s = atTianqing(3212);
  const many = STAR_SLOTS + 8;
  for (let k = 0; k < many; k++) stranger(s, `y${k}`, `路人${k}`, 'age', { favor: k, day: 1000 + k });
  gone(s, 'wang_er', 'age', 9000);
  const S = starsOf(s);
  assert.equal(S.length, STAR_SLOTS);
  assert.equal(S[S.length - 1].id, 'wang_er');
  assert.ok(!S.some((x) => x.id === 'y0') && S.some((x) => x.id === `y${many - 1}`));
  assert.equal(starAt(s, STAR_SLOTS), null);
});

test('the frosted star: for whoever has met 寒衣, taken to her in 北原; for anyone else, put back', () => {
  const s = atTianqing(3213);
  at(s, 'ls_snow', 'ls_snow_read');
  assert.equal(s.pending.choices.length, 1);
  finish(s);
  Object.assign(s.flags, { hanyi_met: true, hanyi_story: true });
  s.npcs.han_yi.met = true;
  at(s, 'ls_snow', 'ls_snow_read');
  pickText(s, '有一個人在找他');
  finish(s);
  assert.equal(s.player.items.xing_xuelian, 1);
  assert.ok(!E.poiVisible(s, POI_BY_ID.ls_snow), 'it is with you now');
  const t = parseSave(serialize(s));
  assert.equal(t.player.items.xing_xuelian, 1);
});

// ── 天腳, and what follows from it ──

test('天腳: you put out your hand. It is paper. What you find of your own page is what became of it; and those at 候門坡 have something to say of it', () => {
  for (const [page, re] of [[null, /還是一頁白紙/], ['wash', /一點墨也沒有/], ['keep', /「飛升」/], ['self', /「一介散修」/], ['su', /「飛升」/], ['open', /往外洇/]]) {
    const s = atTianqing(3214, { page, awake: page === 'wash' });
    at(s, 'tj_sky', 'tj_sky_touch');
    assert.equal(skyTouched(s), null);
    let own = '';
    for (let k = 0; k < 12 && s.pending; k++) {
      if (s.pending.step === 'own') own = s.pending.text;
      if (s.pending.result) continueEvent(s);
      else choose(s, s.pending.choices[0].i);
    }
    assert.match(own, re, String(page));
    assert.equal(ownPit(s), page === 'su' ? 'keep' : page === 'self' ? 'write' : page || 'none');
    assert.equal(skyTouched(s) != null, true);
    assert.ok(s.flags.tq_sky);
    at(s, 'tj_sky', 'tj_sky_again');
    finish(s);
    for (const [ev, who] of [['yj_visit', 'yan_jiu'], ['bq_visit', 'bu_qiao']]) {
      startEvent(s, ev, { npcId: who });
      assert.ok(s.pending.choices.some((c) => /我去摸了天/.test(c.text)), ev);
      s.pending = null;
    }
    // and what the pit's wall is about, and the rings inside the pillar, can be told now
    at(s, 'bt_wall', 'bt_wall_read');
    pickText(s, '是在補紙');
    assert.match(s.pending.result.text, /雌黃/);
    finish(s);
    at(s, 'zx_rings', 'zx_rings_look');
    pickText(s, '捲在上面');
    assert.match(s.pending.result.text, /軸/);
    finish(s);
  }
});

test('the stones that measure the sky: a line of your own, once in twenty years, and it is nearer every time', () => {
  const s = atTianqing(3215);
  s.day = dayAt(48, 3, 1);
  at(s, 'dh_marks', 'dh_marks_read');
  pickText(s, '量一量');
  finish(s);
  assert.deepEqual(tqOf(s).marks, [3060]);
  at(s, 'dh_marks', 'dh_marks_read');
  assert.match(s.pending.text, /「天元三千零六十年，七里二百九十四步。」|「天元三千零六十年，[^。]+。」——這一行，是你刻的。/);
  assert.ok(s.pending.choices.find((c) => /量一量/.test(c.text)).disabled);
  finish(s);
  s.day = dayAt(48 + 40, 3, 1);
  at(s, 'dh_marks', 'dh_marks_read');
  pickText(s, '量一量');
  assert.match(s.pending.result.text, /一行比一行近/);
  finish(s);
  assert.equal(tqOf(s).marks.length, 2);
});

// ── what it is drawn with ──

test('everything here has a drawing: each place that names one, in every state it can be in; and every person of the story, everywhere, a look of their own', () => {
  const s = atTianqing(3216, { awake: true });
  late(s);
  for (const p of POIS) {
    for (const flags of [{}, { ls_warm_up: true }]) {
      const t = { ...s, flags: { ...s.flags, ...flags } };
      const kind = E.poiSprite(t, p);
      if (kind) assert.ok(hasProp(kind), `${p.id}: ${kind}`);
    }
  }
  const same = Object.keys(NAMED).filter((id) => !LOOKS[id]);
  assert.deepEqual(same, [], 'drawn as a stranger');
});

test('nothing said here gives away what is kept for later: who keeps the gate, whose hand it is, what is behind the paper', () => {
  const src = [...ALL].map((ev) => JSON.stringify(ev, (k, v) => (typeof v === 'function' ? String(v) : v))).join('\n');
  for (const word of ['劍仙', '飛升的那', '抄到頭', '終章', '背面的人', '書刀']) assert.ok(!src.includes(word), word);
  assert.equal(dateOf(dayAt(48, 7, 7)).year, 3060);
  assert.ok(NODES.houmen && NODES.tianjiao);
});
