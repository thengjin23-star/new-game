// (3.1) 重抄 (docs/3.1重抄做法.md 三): the breaking off before 林家's gate comes again, a hundred years on, word for word; and
// what the one ring, and the way your own page ended, do to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EVENTS } from '../src/content/index.js';
import { FIRST } from '../src/content/copied.js';
import { WINDOWS } from '../src/world/arcs.js';
import { HUNDRED, breakupDays, castOf, copyOf, faded, pactDays, playOf, recast, testDays } from '../src/world/copies.js';
import { pactAs, ringOn, runBeats4 } from '../src/world/beats4.js';
import { endPage, inkOf } from '../src/world/page.js';
import { linGate, pitied, shenGate } from '../src/world/houses.js';
import { nextGoal } from '../src/world/guide.js';
import { POI_BY_ID } from '../src/world/places.js';
import { boardText } from '../src/content/events/zhongzhou.js';
import { choose, continueEvent, pickEvent, startEvent } from '../src/core/events.js';
import { startSeclusion, tickSeclusion } from '../src/core/actions.js';
import { advance, newReport } from '../src/core/time.js';
import { migrate, serialize } from '../src/core/save.js';
import { DAYS_PER_YEAR, dayAt } from '../src/core/calendar.js';
import { NODES } from '../src/world/map.js';
import { late, nightOver } from './heirkit.js';
import { finish, pickText } from './helpers.js';
import { speakerOf } from '../src/world/speakers.js';
import { sitterOf } from '../src/art/portrait/sitters.js';
import { EVENT_LIST } from '../src/content/index.js';
import { folkChat } from '../src/world/people.js';
import { folkInWorld } from '../src/world/explore.js';
import { useMap } from '../src/world/atlas.js';

const BAD = /undefined|NaN|\[object|=>|\$\{|null/;
const T = 'qingshi_town';
/** The four ways a page can end, and the one where it has not. */
const WAYS = ['wash', 'keep', 'none', 'self', 'su'];
const RINGS = ['passed', 'kept', 'thrown', 'itself'];

/** A life at that day, the night long over, its page ended that way, the ring as said. */
function life(day, { way = 'wash', ring = 'passed', known = true, realm = 4, lv = 8 } = {}) {
  const s = nightOver(late(99, { realm }));
  s.day = day;
  s.arcIdx = 99;
  s.sys.lv = lv;
  s.flags.page_first = true;
  s.vars.page = { ink: 4, lines: [], wake: true, marks: [3] };
  if (way !== 'none') endPage(s, way === 'self' || way === 'su' ? 'write' : way, { who: way });
  Object.assign(s.npcs.lin_chen, { met: known, favor: known ? 30 : 0, loc: 'shangguan', title: '上官家客卿', realm: 4 });
  Object.assign(s.npcs.shen_qingge, { met: known, loc: 'qingyun_sect', hours: 'shen_up', title: '青雲宗外門長老' });
  Object.assign(s.flags, { shen_gone_up: true, lin_zz: true, lin_zz_met: known, wanger_married: true });
  if (ring === 'thrown') s.flags.lin_ring_thrown = true;
  if (ring === 'itself') Object.assign(s.npcs.lin_chen, { alive: false, diedDay: 100 });
  if (ring === 'passed' || ring === 'kept') s.vars.copy = { ring };
  Object.assign(s.world, { region: T });
  s.player.loc = T;
  s.sched = [];
  s.rumors = [];
  s.log = [];
  return s;
}

const at = (s, poi) => pickEvent(s, 'explore', T, { poi, auto: true });
/** Up to 林家's gate, on some day of the month it is broken off. */
function gate(k = 1, opts = {}) {
  const s = life(breakupDays(k)[0] + 9, opts);
  const id = at(s, 'lin_gate');
  assert.equal(id, 'cp_breakup');
  startEvent(s, id);
  return s;
}
function yard(k = 1, opts = {}, how = null) {
  const s = life(pactDays(k)[0] + 3, opts);
  Object.assign(playOf(s, k), { way: opts.way || 'wash', seen: !!how, how });
  const id = at(s, 'shen_gate');
  assert.equal(id, 'cp_pact');
  startEvent(s, id);
  return s;
}
/** Everything a card says to the end, always choosing the n-th thing there is to choose. */
function all(s, n = 0) {
  const out = [];
  let guard = 0;
  while (s.pending && guard++ < 20) {
    const p = s.pending;
    if (p.result) {
      // (one step straight into the next has nothing to say of itself)
      if (p.result.text || !p.result.next) out.push(p.result.text || '');
      continueEvent(s);
    } else {
      out.push(p.text);
      const open = p.choices.filter((c) => !c.disabled);
      choose(s, open[Math.min(n, open.length - 1)].i);
    }
  }
  return out;
}
/** The names put back as they were. */
const back = (t) => t.replaceAll('陸燃', '林塵').replaceAll('顧晚', '沈清歌').replaceAll('陸家', '林家').replaceAll('顧家', '沈家').replaceAll('陸浩', '林浩');
const paras = (t) => t.split('\n\n');
const OFF = EVENTS.town_breakup;
const PACT = EVENTS.town_lin_pact;
const PACT_TEXT = PACT.text({ flags: {} });

// ── the days, and the names ──

test('the days are the same days, a hundred years on, and every hundred years after', () => {
  assert.equal(HUNDRED, 100 * DAYS_PER_YEAR);
  for (const k of [0, 1, 2, 5]) {
    assert.deepEqual(breakupDays(k), WINDOWS.breakup.map((d) => d + k * HUNDRED));
    assert.deepEqual(pactDays(k), WINDOWS.pact.map((d) => d + k * HUNDRED));
    assert.deepEqual(testDays(k), [dayAt(0, 7), dayAt(0, 8)].map((d) => d + k * HUNDRED));
  }
  assert.deepEqual(breakupDays(1), [dayAt(100, 2), dayAt(100, 3)]);
  assert.equal(copyOf({ day: dayAt(99, 12, 30) }), 0);
  assert.equal(copyOf({ day: dayAt(100) }), 1);
  assert.equal(copyOf({ day: dayAt(212, 5) }), 2);
});

test('whoever is in it lives behind the gate it is played before', () => {
  for (const k of [1, 2, 3, 4]) {
    const s = { day: breakupDays(k)[0], flags: {}, npcs: {} };
    const who = castOf(k);
    assert.equal(who.his, linGate(s), `${k}: 林家大門`);
    assert.equal(who.hers, shenGate(s), `${k}: 沈家大門`);
    assert.equal(pitied({ ...s, day: s.day - 100 }), who.his, `${k}: who is pitied in the street`);
    assert.ok(who.boy.startsWith(who.his) && who.girl.startsWith(who.hers));
  }
  assert.deepEqual(castOf(1), { boy: '陸燃', girl: '顧晚', his: '陸', hers: '顧' });
  assert.deepEqual(castOf(2), castOf(0));
});

// ── word for word ──

test('the second time: the first one, letter for letter, but for the names — and what the system says of it', () => {
  const s = gate(1, { way: 'wash' });
  const [first, now] = [paras(OFF.text), paras(s.pending.text)];
  const words = paras(back(s.pending.text));
  assert.equal(words.length, first.length);
  assert.deepEqual(words.slice(0, -1), first.slice(0, -1));
  assert.ok(first.at(-1).startsWith('叮——檢測到異常的氣運波動。'), 'the line of the system is the last');
  assert.equal(now.at(-1), '叮——檢測到異常的氣運波動。……本系統，看過這一段。');
  assert.ok(!/林塵|沈清歌|林家|沈家/.test(s.pending.text), 'nobody of the first year is in it');
  assert.equal(back(s.pending.title), OFF.title);
  // and what can be done, and what comes of it, begins as it did
  assert.equal(s.pending.choices[0].text, OFF.choices[0].text);
  assert.equal(s.pending.choices[1].text, OFF.choices[1].text);
  for (const i of [0, 1]) {
    const x = gate(1, { way: 'wash' });
    choose(x, i);
    assert.ok(back(x.pending.result.text).startsWith(OFF.choices[i].out.text), `the words of choice ${i}`);
  }
});

test('the third time it does not trouble to change the names', () => {
  const s = gate(2, { way: 'wash' });
  assert.deepEqual(paras(s.pending.text).slice(0, -1), paras(OFF.text).slice(0, -1));
  assert.match(paras(s.pending.text).at(-1), /^叮——.*第三遍/);
});

test('and from the fourth on the ink runs out: letters go missing, more each time, and none ever comes back', () => {
  const plain = paras(OFF.text).slice(0, -1).join('\n\n');
  // (every other time it is the same names, so the same places)
  const before = {};
  let lost = 0;
  for (const k of [3, 4, 5, 6]) {
    const now = paras(gate(k, { way: 'wash' }).pending.text).slice(0, -1).join('\n\n');
    const whole = recast(plain, k);
    assert.equal(now.length, whole.length);
    const gone = [...now].filter((c) => c === '□').length;
    [...now].forEach((c, i) => {
      assert.ok(c === whole[i] || c === '□', 'what is there is what was there');
      if (before[k % 2]?.[i] === '□') assert.equal(c, '□', 'gone stays gone');
      if (/[「」。，！？—…\s]/.test(whole[i])) assert.equal(c, whole[i], 'the points stay');
    });
    assert.ok(gone > lost, `${k}: ${gone} > ${lost}`);
    lost = gone;
    before[k % 2] = now;
  }
  assert.equal(faded(plain, 1), plain);
  assert.equal(faded(plain, 2), plain);
});

test('the three years: the same sword, letter for letter, where nobody has done anything about it', () => {
  const s = yard(1, { way: 'wash', ring: 'passed' });
  const words = paras(back(s.pending.text));
  assert.deepEqual(words.slice(0, -1), paras(PACT_TEXT));
  assert.match(words.at(-1), /^叮——/);
  assert.equal(s.pending.choices[0].text, PACT.choices[0].text);
  const t = all(yard(2, { way: 'wash', ring: 'passed' }));
  assert.ok(t[0].startsWith(PACT_TEXT), 'the third time, in their own names');
});

test("and the clan's yard in the seventh month: he falls at your feet again", () => {
  const first = EVENTS.town_lin_test;
  const s = life(testDays(1)[0] + 5, { way: 'wash' });
  Object.assign(playOf(s, 1), { way: 'wash', seen: true, how: 'watch' });
  assert.equal(at(s, 'lin_gate'), 'cp_test');
  startEvent(s, 'cp_test');
  assert.ok(back(s.pending.text).startsWith(first.text));
  assert.ok(!/林/.test(s.pending.text));
  pickText(s, '扶他起來。');
  assert.match(s.pending.result.text, /黑戒指，似乎……閃了一下/);
  // (no ring on that hand: nothing to flash)
  const bare = life(testDays(1)[0] + 5, { way: 'wash', ring: 'kept' });
  startEvent(bare, 'cp_test');
  pickText(bare, '扶他起來。');
  assert.ok(!bare.pending.result.text.includes('閃了一下'));
  // (whoever has walked out of the play is not there to be knocked down)
  const gone = life(testDays(1)[0] + 5, { way: 'self' });
  Object.assign(playOf(gone, 1), { way: 'self', gone: true });
  assert.notEqual(at(gone, 'lin_gate'), 'cp_test');
});

// ── the four ways ──

test('washed: only you can see that it is the same play', () => {
  const s = gate(1, { way: 'wash' });
  assert.equal(s.pending.choices.length, 3);
  pickText(s, '冷眼旁觀');
  assert.match(s.pending.result.text, /沒有一個人覺得哪裡不對/);
  finish(s);
  assert.equal(inkOf(s), 0);
});

test('kept, or not settled: there is a part in it for you, and it is written out; say it, and it pays, and it stains', () => {
  for (const way of ['keep', 'none']) {
    const s = gate(1, { way });
    assert.match(s.pending.text, /前輩高人/);
    assert.match(s.pending.text, /莫欺少年窮/);
    assert.equal(s.pending.choices.length, 4);
    const ink = inkOf(s);
    const xw = s.player.xw;
    pickText(s, '照著說');
    assert.equal(inkOf(s), ink + 1, 'the ink of it');
    assert.ok(s.player.xw > xw, 'the good of it');
    finish(s);
    assert.equal(playOf(s, 1).how, 'line');
    // not saying it: he waits for it, and nothing sticks to you
    for (const say of ['跟著起鬨', '冷眼旁觀']) {
      const x = gate(1, { way });
      const before = inkOf(x);
      pickText(x, say);
      assert.match(x.pending.result.text, /等一句話/, say);
      finish(x);
      assert.equal(inkOf(x), before);
    }
  }
  // the system cannot read it yet: the words are on your tongue all the same
  const s = gate(1, { way: 'keep', lv: 3 });
  assert.ok(!s.pending.text.includes('命簿'));
  assert.ok(s.pending.choices.some((c) => c.text.includes('莫欺少年窮')));
});

test('your own line on your page: he says 「好。」 in the middle of it, and goes', () => {
  const s = gate(1, { way: 'self' });
  const words = back(s.pending.text);
  const half = OFF.text.slice(0, OFF.text.indexOf('這門') + 2);
  assert.ok(words.startsWith(half), 'as far as it goes, letter for letter');
  assert.match(s.pending.text, /「好。」/);
  assert.match(s.pending.text, /一介散修/);
  assert.ok(!s.pending.text.includes('嘶啦'), 'nothing is torn');
  assert.match(paras(s.pending.text).at(-1), /沒有看過這一段/);
  for (let n = 0; n < 3; n++) for (const t of all(gate(1, { way: 'self' }), n)) assert.ok(!BAD.test(t), t);
});

test("a next page given to 蘇清瑤: the back of the torn paper is blank, and the girl keeps it", () => {
  const s = gate(1, { way: 'su' });
  assert.equal(s.pending.choices.length, 3, 'your own page is as it was; the hand has learned something else');
  pickText(s, '冷眼旁觀');
  assert.match(s.pending.result.text, /空白/);
  assert.match(s.pending.result.text, /顧晚/);
});

// ── walking up ──

test('walking up: the street makes way for you; and three things to do there, each of which ends it', () => {
  for (let n = 0; n < 3; n++) {
    const s = gate(1, { way: 'wash' });
    pickText(s, '走上去');
    if (s.pending.result) continueEvent(s);
    assert.match(s.pending.text, /讓/);
    assert.match(s.pending.text, /「哪來的——」/);
    assert.equal(s.pending.choices.length, 3);
    choose(s, s.pending.choices[n].i);
    finish(s);
    const P = playOf(s, 1);
    assert.equal(P.how, 'up');
    assert.equal(P.up, ['her', 'him', 'paper'][n]);
  }
  // one who never got further than 煉氣 is an old man by now; they make way for his white hair
  const old = gate(1, { way: 'wash', realm: 1 });
  pickText(old, '走上去');
  if (old.pending.result) continueEvent(old);
  assert.match(old.pending.text, /老人家/);
});

// ── 沈清歌 ──

test('沈清歌 comes up the steps after it, and says what nobody told her; not if she is not there to', () => {
  for (const way of ['wash', 'keep', 'su']) {
    for (let n = 0; n < 3; n++) assert.ok(all(gate(1, { way }), n).some((t) => t.includes('撕不撕，') && t.includes('我都收你')), `${way} ${n}`);
  }
  assert.ok(all(gate(1, { way: 'self' })).some((t) => t.includes('不用撕了')), 'and where nothing was torn, that too');
  const s = life(breakupDays(1)[0] + 3);
  s.npcs.shen_qingge.alive = false;
  startEvent(s, 'cp_breakup');
  assert.ok(!all(s, 1).some((t) => t.includes('我都收你')));
  // she knows whom she is speaking to the third time
  assert.ok(all(gate(2)).some((t) => t.includes('「你叫什麼？」') && t.includes('「沈清歌。」')));
});

// ── 傳戒 ──

test('the autumn before: 林塵 finds you wherever you are, and the answer is where the ring is', () => {
  const to = { 傳: 'passed', 別傳: 'kept' };
  for (const [say, ring] of Object.entries(to)) {
    const s = life(dayAt(99, 9), { ring: null });
    delete s.vars.copy;
    runBeats4(s);
    assert.ok(s.sched.some((x) => x.ev === 'cp_ring'), 'he is on his way');
    startEvent(s, 'cp_ring');
    assert.match(s.pending.text, /傳戒/);
    pickText(s, `「${say}。」`);
    assert.ok(!BAD.test(s.pending.result.text));
    finish(s);
    assert.equal(s.vars.copy.ring, ring);
    assert.equal(ringOn(s), ring === 'passed');
  }
  // 「你自己決定。」: he does as the bond between you, and the third fight, have left him
  for (const [favor, hand, ring] of [[10, false, 'passed'], [70, false, 'kept'], [10, true, 'kept']]) {
    const s = life(dayAt(99, 10), { ring: null });
    delete s.vars.copy;
    s.npcs.lin_chen.favor = favor;
    if (hand) s.flags.duel3_hand = true;
    startEvent(s, 'cp_ring');
    pickText(s, '你自己決定');
    finish(s);
    assert.equal(s.vars.copy.ring, ring, `${favor} ${hand}`);
  }
});

test('the ring in the river: a line, and nothing to hand on; he dead: it finds its own way; strangers to you: you are not asked', () => {
  const none = life(dayAt(99, 9), { ring: 'thrown' });
  runBeats4(none);
  startEvent(none, 'cp_ring');
  assert.match(none.pending.text, /傳戒/);
  assert.ok(!none.pending.choices.some((c) => c.text === '「傳。」'));
  for (let n = 0; n < 2; n++) {
    const s = life(dayAt(99, 9), { ring: 'thrown' });
    startEvent(s, 'cp_ring');
    for (const t of all(s, n)) assert.ok(!BAD.test(t));
    assert.equal(ringOn(s), false);
  }
  const dead = life(dayAt(99, 9), { ring: 'itself' });
  runBeats4(dead);
  assert.ok(!dead.sched.some((x) => x.ev === 'cp_ring'));
  dead.day = breakupDays(1)[0];
  assert.equal(ringOn(dead), true);
  const strange = life(dayAt(99, 9), { ring: null, known: false });
  delete strange.vars.copy;
  runBeats4(strange);
  assert.ok(!strange.sched.some((x) => x.ev === 'cp_ring'));
  strange.day = breakupDays(1)[0];
  assert.equal(ringOn(strange), true, 'left to himself he does as he is told');
  // he came, and you were nowhere: he made up his own mind
  const away = life(dayAt(99, 9), { ring: null });
  delete away.vars.copy;
  runBeats4(away);
  away.sched = [];
  away.day = breakupDays(1)[0] + 1;
  runBeats4(away);
  assert.ok(['passed', 'kept'].includes(away.vars.copy.ring));
});

// ── the five ends ──

test('the five ends, in their order', () => {
  const end = (way, ring, how) => {
    const s = life(pactDays(1)[0], { way, ring });
    Object.assign(playOf(s, 1), { way, how, gone: way === 'self' });
    return pactAs(s, 1);
  };
  for (const ring of RINGS) for (const how of [null, 'saw', 'jeer', 'took']) assert.equal(end('self', ring, how), 'gone', `${ring} ${how}`);
  for (const way of ['wash', 'keep', 'none', 'su']) {
    for (const how of [null, 'jeer', 'watch', 'up', 'line']) {
      for (const ring of ['kept', 'thrown']) assert.equal(end(way, ring, how), 'bare', `${way} ${ring} ${how}`);
      for (const ring of ['passed', 'itself']) assert.equal(end(way, ring, how), { up: 'both', line: 'won' }[how] || 'copied', `${way} ${ring} ${how}`);
    }
  }
});

test('every way of it plays to its end: the four ways, the four rings, whatever you do, both times', () => {
  let cards = 0;
  for (const k of [1, 2, 3]) {
    for (const way of WAYS) {
      for (const ring of RINGS) {
        for (let n = 0; n < 4; n++) {
          const s = gate(k, { way, ring });
          const said = all(s, n);
          const P = playOf(s, k);
          assert.ok(P.seen && P.how, `${k} ${way} ${ring} ${n}`);
          const end = pactAs(s, k);
          s.day = pactDays(k)[0] + 2;
          runBeats4(s);
          s.pending = null;
          assert.equal(at(s, 'shen_gate'), 'cp_pact');
          startEvent(s, 'cp_pact');
          said.push(...all(s, n));
          assert.equal(P.pact, end);
          assert.equal(at(s, 'shen_gate') === 'cp_pact', false, 'once');
          assert.equal(at(s, 'lin_gate') === 'cp_breakup', false, 'once');
          for (const t of said) assert.ok(t && !BAD.test(t), `${k} ${way} ${ring} ${n}: ${t}`);
          if (k === 1) for (const t of said) if (!/林塵|沈清歌/.test(t)) assert.ok(!/林家|沈家/.test(t), t);
          cards++;
        }
      }
    }
  }
  assert.equal(cards, 3 * 5 * 4 * 4);
});

test('the won one turns round and thanks you, in the words 林塵 thanked you with', () => {
  const s = yard(1, { way: 'keep', ring: 'passed' }, 'line');
  pickText(s, '上前道賀');
  assert.ok(back(s.pending.result.text).startsWith(PACT.choices[1].out.text));
  // and only him: there is nobody to congratulate you for having stood there
  const x = yard(1, { way: 'keep', ring: 'passed' }, 'watch');
  assert.ok(!x.pending.choices.some((c) => c.text.includes('道賀')));
});

test('both of them let go of it: nobody on the stage, two bowls at the bean curd stall', () => {
  for (const [up, word] of [['her', '轎子'], ['him', '麵'], ['paper', '桌腳']]) {
    const s = life(pactDays(1)[0] + 3, { ring: 'passed' });
    Object.assign(playOf(s, 1), { way: 'wash', seen: true, how: 'up', up });
    startEvent(s, 'cp_pact');
    assert.match(s.pending.text, /一個人也沒有/);
    pickText(s, '過去坐下');
    assert.ok(s.pending.result.text.includes(word), up);
  }
});

test('no ring: he has learned a trade, and it is his own sword he brings', () => {
  for (const ring of ['kept', 'thrown']) {
    const s = yard(1, { ring }, 'watch');
    assert.match(s.pending.text, /打了三年鐵/);
    assert.match(s.pending.text, /無緣|空著手|兩手/, 'and who sent him to it');
  }
});

// ── not there ──

test('not there: word of it, the first one\'s own; each once; and nothing of what is long past', () => {
  const words = (s) => s.rumors.map((r) => r.text);
  const s = life(breakupDays(1)[1], { way: 'wash' });
  runBeats4(s);
  assert.ok(words(s).includes(recast(FIRST.breakup, 1)));
  assert.ok(words(s).some((t) => back(t) === FIRST.breakup));
  const n = words(s).length;
  runBeats4(s);
  assert.equal(words(s).length, n, 'once');
  s.day = pactDays(1)[1];
  runBeats4(s);
  assert.ok(words(s).includes(recast(FIRST.pact, 1)));
  // the other ends have their own word
  for (const [way, ring] of [['self', 'passed'], ['wash', 'kept']]) {
    const x = life(breakupDays(1)[1], { way, ring });
    runBeats4(x);
    x.day = pactDays(1)[1];
    runBeats4(x);
    assert.ok(!words(x).includes(recast(FIRST.pact, 1)), `${way} ${ring}`);
    assert.ok(words(x).some((t) => /三年之約/.test(t)), `${way} ${ring}`);
    for (const t of words(x)) assert.ok(!BAD.test(t));
  }
  // seen: nobody needs to tell you
  const seen = gate(1);
  finish(seen);
  seen.rumors = [];
  seen.day = breakupDays(1)[1];
  runBeats4(seen);
  assert.ok(!words(seen).includes(recast(FIRST.breakup, 1)));
  // a save that comes in thirty years late hears nothing of it, and the next one comes all the same
  const old = life(dayAt(130));
  delete old.vars.copy;
  runBeats4(old);
  assert.deepEqual(words(old), []);
  old.day = breakupDays(2)[0] + 2;
  runBeats4(old);
  assert.equal(at(old, 'lin_gate'), 'cp_breakup');
});

test('a life lived straight through a hundred and sixteen years: twice more, and no word of it twice', () => {
  const s = life(dayAt(99, 6));
  delete s.vars.copy;
  s.sched = [];
  const seen = [];
  const said = [];
  for (let i = 0; i < 116 * 36 && !s.dead; i++) {
    const before = new Set(s.rumors);
    advance(s, 10, 'travel', newReport());
    s.pending = null;
    s.player.born = s.day - 100 * DAYS_PER_YEAR;
    for (const r of s.rumors) if (!before.has(r) && /當眾退婚|三年之約！/.test(r.text)) said.push(r.text);
    const P = s.vars.copy?.plays || {};
    for (const k of Object.keys(P)) if (!seen.includes(k)) seen.push(k);
  }
  assert.deepEqual(seen, ['1', '2']);
  assert.equal(said.length, 4, said.join('\n'));
  assert.equal(new Set(said).size, 4);
  assert.ok(migrate(JSON.parse(serialize(s))).vars.copy.plays[2]);
});

// ── woken, and shown the way ──

test('in seclusion: woken three days before the first of them; once in a life; and not if that is turned off', () => {
  const sit = (day, days, opts = {}) => {
    const s = life(day, opts);
    s.flags.wake_letters_off = !!opts.off;
    s.npcs.a_lan.alive = false;
    s.vars.copy = { ring: 'passed', ...(opts.copy || {}) };
    startSeclusion(s, days, 0);
    assert.ok(s.secl, 'sitting');
    let out = null;
    for (let t = 1; t < 4000 && s.secl; t++) {
      if (tickSeclusion(s, s.secl.start + t * 30 * s.secl.msPerDay)) out = s.day;
    }
    return [s, out];
  };
  const [s, out] = sit(dayAt(99, 11), 1080);
  assert.equal(out, breakupDays(1)[0] - 3);
  assert.match(JSON.stringify(s.pending || s.rumors), /青石鎮/);
  const [, on] = sit(dayAt(99, 11), 1080, { copy: { woke: true } });
  assert.notEqual(on, breakupDays(1)[0] - 3);
  const [, off] = sit(dayAt(99, 11), 1080, { off: true });
  assert.notEqual(off, breakupDays(1)[0] - 3);
  const [, seen] = sit(dayAt(199, 11), 1080, { copy: { plays: { 1: { seen: true, how: 'watch' } } } });
  assert.notEqual(seen, breakupDays(2)[0] - 3, 'the first of them seen: the next is not news');
});

test('word of it a little before; the line at the top sends you there; a crowd before the gate', () => {
  const s = life(breakupDays(1)[0] - 20);
  runBeats4(s);
  assert.ok(s.rumors.some((r) => r.text.includes('陸家')), 'word from 青石鎮');
  const goal = nextGoal(s);
  assert.equal(goal?.key, 'copy:breakup');
  s.day = breakupDays(1)[0] + 5;
  assert.equal(nextGoal(s)?.key, 'copy:breakup');
  assert.ok(POI_BY_ID.lin_gate.crowd(s));
  startEvent(s, 'cp_breakup');
  finish(s);
  assert.notEqual(nextGoal(s)?.key, 'copy:breakup');
  assert.ok(!POI_BY_ID.lin_gate.crowd(s), 'and it goes home after');
  s.day = pactDays(1)[0] + 1;
  assert.equal(nextGoal(s)?.key, 'copy:pact');
  assert.ok(POI_BY_ID.shen_gate.crowd(s));
  finishAt(s, 'cp_pact');
  assert.ok(!POI_BY_ID.shen_gate.crowd(s));
  // (the first year's own are as they were)
  const first = { day: 40, flags: {}, npcs: {}, vars: {} };
  assert.ok(POI_BY_ID.lin_gate.crowd(first));
  assert.ok(!POI_BY_ID.lin_gate.crowd({ ...first, flags: { lin_breakup_seen: true } }));
});
function finishAt(s, id) {
  startEvent(s, id);
  finish(s);
}

// ── what is to be seen of it afterwards ──

test("臨江城's board: 陸燃 goes up it as 林塵 did, if he has the ring; never where there is none, or he has gone", () => {
  const on = (day, opts = {}, P = { way: 'wash', how: 'watch', seen: true }) => {
    const s = life(day, opts);
    Object.assign(playOf(s, 1), P);
    return boardText(s);
  };
  assert.ok(!on(dayAt(103, 1)).includes('陸燃'));
  assert.match(on(dayAt(104, 10)), /第九十一名：陸燃/);
  assert.match(on(dayAt(105, 8)), /第三十七名：陸燃/);
  const top = on(dayAt(106, 2));
  assert.match(top, /第三名：陸燃（上官家客卿）——名字後頭，有人用小字補了一句：東荒來的。/);
  assert.equal(top.split('\n').filter((l) => l.startsWith('第三名：')).length, 1, 'there is one third place');
  assert.ok(!on(dayAt(106, 2), { ring: 'kept' }).includes('陸燃'));
  assert.ok(!on(dayAt(106, 2), {}, { way: 'wash', how: 'up', seen: true }).includes('陸燃'), 'nor where he let go of it');
  const free = on(dayAt(106, 2), { way: 'self' }, { way: 'self', how: 'saw', seen: true, gone: true });
  assert.ok(!free.includes('陸燃'));
  assert.match(free, /空著/, 'half the names are gone from it');
  assert.ok(!on(dayAt(106, 2)).includes('空著'));
});

test('沈清歌, asked after the girl; 林塵, asked after the boy', () => {
  for (const way of ['wash', 'self']) {
    const s = life(pactDays(1)[1] + 40, { way });
    Object.assign(playOf(s, 1), { way, how: 'watch', seen: true, shen: true, gone: way === 'self' });
    s.flags.shen_elder_met = true;
    startEvent(s, 'shen_elder', { npcId: 'shen_qingge' });
    pickText(s, '顧晚');
    assert.ok(!BAD.test(s.pending.result.text));
    finish(s);
  }
  for (const ring of ['passed', 'kept', 'thrown']) {
    const s = life(pactDays(1)[1] + 40, { ring });
    Object.assign(playOf(s, 1), { way: 'wash', how: 'watch', seen: true });
    s.player.loc = 'shangguan';
    assert.equal(pickEvent(s, 'visit', 'shangguan', { npc: 'lin_chen' }), 'cp_lin');
    startEvent(s, 'cp_lin', { npcId: 'lin_chen' });
    for (const t of all(s)) assert.ok(!BAD.test(t));
    assert.notEqual(pickEvent(s, 'visit', 'shangguan', { npc: 'lin_chen' }), 'cp_lin', 'once');
  }
});

test("the first year's own cards, and the word of them, are as they were", () => {
  assert.equal(OFF.poi, 'lin_gate');
  assert.ok(OFF.text.endsWith('叮——檢測到異常的氣運波動。本系統等級不足，無法解析。'));
  assert.equal(FIRST.breakup, '林家少爺林塵被沈家當眾退婚。沈家小姐親手撕了婚書，說：「你如今，配不上我。」');
  assert.ok(FIRST.pact.startsWith('三年之約！林塵一劍敗沈清歌'));
  // (and arcs.js tells them from there: nothing written twice)
  const arcs = fs.readFileSync(new URL('../src/world/arcs.js', import.meta.url), 'utf8');
  assert.ok(!arcs.includes('配不上我'));
});

// ── to be seen, and met on the way ──

test('whoever is in it stands beside the card: the same two faces in other clothes; and after that, the very same', () => {
  const face = (s) => {
    const sp = speakerOf(s, s.pending);
    return { sp, who: sitterOf(s, sp) };
  };
  const young = (s, id) => sitterOf(s, { id }).pic.file;
  // the first time: other names, other cloth, and it is them
  {
    const s = yard(1, { way: 'wash' });
    const { sp, who } = face(s);
    assert.equal(sp.look, 'lu_ran');
    assert.equal(sp.name, '陸燃', 'the card knows what he is called');
    assert.equal(who.pic.file, young(s, 'lin_chen'));
    assert.ok(who.pic.dye, 'in clothes of another colour');
    const t = yard(1, { way: 'self' });
    assert.equal(face(t).sp.look, 'gu_wan');
    assert.equal(face(t).sp.name, '顧晚');
    assert.equal(face(t).who.pic.file, young(t, 'shen_qingge'));
    assert.ok(face(t).who.pic.dye);
  }
  // the second: it is not him who stands there, but one who has every hair of him — a hundred years younger
  {
    const s = yard(2, { way: 'wash' });
    s.npcs.lin_chen.born = s.day - 236 * DAYS_PER_YEAR;
    const { sp, who } = face(s);
    assert.notEqual(sp.id, 'lin_chen');
    assert.equal(sp.name, '林塵');
    assert.equal(who.pic.file, young(s, 'lin_chen'));
    assert.equal(who.pic.dye, null);
    assert.equal(who.pic.grey, 0);
  }
  // 沈清歌 herself, when she comes up the steps
  for (const k of [1, 2]) {
    const s = gate(k, { way: 'wash' });
    choose(s, 1);
    assert.equal(speakerOf(s, s.pending).id, 'shen_qingge', `${k}`);
  }
  // and nobody is missing a face, whichever way it goes
  for (const k of [1, 2]) for (const way of WAYS) for (const n of [0, 1, 2, 3]) for (const card of [gate, yard]) {
    const s = card(k, { way });
    for (let guard = 0; s.pending && guard < 9; guard++) {
      const sp = speakerOf(s, s.pending);
      if (sp) assert.ok(sitterOf(s, sp), `${card.name} ${k} ${way} ${n}: ${JSON.stringify(sp)}`);
      if (s.pending.result) continueEvent(s);
      else {
        const open = s.pending.choices.filter((c) => !c.disabled);
        choose(s, open[Math.min(n, open.length - 1)].i);
      }
    }
  }
});

test('since somebody walked out of it, there are more 散修: in the streets, with things of their own to say, and on the roads', () => {
  const freed = (s) => {
    s.vars.copy = { plays: { 1: { way: 'self', gone: true, seen: true, pactSeen: true } } };
    return s;
  };
  const street = (s, region) => {
    useMap(NODES[region].map || 'donghuang');
    s.tod = 12;
    return folkInWorld(s).filter((f) => f.region === region && !f.extra);
  };
  for (const region of ['luoxia_market', 'qingshi_town']) {
    const was = street(life(dayAt(116, 5)), region);
    const s = freed(life(dayAt(116, 5)));
    const now = street(s, region);
    const roam = (l) => l.filter((f) => f.look === 'sanxiu');
    assert.equal(roam(was).length, 0);
    assert.ok(roam(now).length >= 2, `${region}: ${roam(now).length}`);
    assert.equal(now.length, was.length + roam(now).length, 'and nobody else has gone');
    for (const f of roam(now)) assert.ok(!was.some((o) => Math.hypot(o.x - f.x, o.y - f.y) < 1), 'each has a place to stand');
    const said = new Set(roam(now).flatMap((f) => [folkChat(s, f), folkChat(s, f), folkChat(s, f)]));
    assert.ok(said.size >= 3);
    for (const line of said) {
      assert.match(line, /^「.*」$/s);
      assert.doesNotMatch(line, BAD);
    }
  }
  useMap('donghuang');
  // those one meets on the way: twice as often
  const plain = life(dayAt(116, 5));
  const s = freed(life(dayAt(116, 5)));
  const weigh = (ev, x) => (typeof ev.weight === 'function' ? ev.weight(x) : ev.weight ?? 10);
  const more = EVENT_LIST.filter((ev) => weigh(ev, s) === 2 * weigh(ev, plain)).map((ev) => ev.id);
  for (const id of ['travel_old_friend', 'forest_rival']) assert.ok(more.includes(id), id);
  assert.ok(more.length >= 5, more.join(' '));
  for (const ev of EVENT_LIST) if (!more.includes(ev.id)) assert.equal(weigh(ev, s), weigh(ev, plain), ev.id);
});
