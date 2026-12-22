// 勝算 (world/odds.js): the word beside a 戰 choice, worked out from what the fight itself is made of — the realm between
// you, how many they are, a boss's own blood, who stands with you, how you are now — and that it goes as it says. And
// (core/events.js takeChoice) a choice with nothing to say for itself leaves no empty card behind.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { startEvent, choose, takeChoice, continueEvent, endRealFight } from '../src/core/events.js';
import { fightPower } from '../src/core/cultivation.js';
import { oddsOf } from '../src/world/odds.js';
import { EVENT_LIST } from '../src/content/index.js';
import { FOES } from '../src/content/foes.js';
import { fresh, resolvePending, pickText } from './helpers.js';

const DT = 1 / 30;
const MEADOW = [1426, 3782];
const ORDER = ['凶多吉少', '落下風', '勢均力敵', '佔上風', '穩操勝券'];

/** A cultivator on open ground by day, whole, with nothing on screen; the 系統 at level two or more reads the odds. */
function ready(seed, realm = 1, stage = 5) {
  const s = fresh(seed);
  Object.assign(s.player, { realm, stage, weapon: 'chaidao', arts: [], tech: null, injury: 0 });
  s.player.items.chaidao = 1;
  s.sys.lv = 3;
  E.placeAt(s, ...MEADOW);
  resolvePending(s);
  s.tod = 14;
  const h = CB.hero(s);
  h.hp = h.cap;
  return s;
}

const one = (kind) => ({ foes: [[kind, 1]] });
const margin = (s, spec, diff) => oddsOf(s, spec, diff).margin;
/** One of the same strength as you, of this realm (someone the story made up on the spot). */
const man = (tier) => ({ foes: [['swordsman', 1, { name: '某人', tier }]] });

test('the odds: more against you, worse; a realm above, a boss, many of them, worse; a wound, little blood left, worse; one at your side, a bout only till one has had enough, better', () => {
  const s = ready(8101, 2, 1);
  const P = fightPower(s);
  // the harder it is, the worse the word, all the way down
  let last = Infinity;
  const words = [];
  for (const k of [0.3, 0.7, 1, 1.6, 3, 6, 20, 80]) {
    const o = oddsOf(s, man(2), P * k);
    assert.ok(o.margin < last, `×${k}`);
    last = o.margin;
    if (words.at(-1) !== o.word) words.push(o.word);
  }
  assert.deepEqual(words, [...ORDER].reverse(), 'every word, from the best down');
  // one of your own strength and realm: about as long as you
  const even = margin(s, man(2), P);
  assert.ok(even > 0.7 && even < 1.6, `even: ${even}`);
  // realms
  assert.ok(margin(s, man(1), P) > even, 'one below you');
  assert.ok(margin(s, man(3), P) < even / 3, 'one above you, as strong on paper: far worse');
  assert.ok(margin(s, man(4), P) < margin(s, man(3), P) / 3);
  // a boss, and a group
  const boss = Object.keys(FOES).find((k) => FOES[k].boss && (FOES[k].rt?.tier ?? 1) === 2);
  assert.ok(margin(s, one(boss), P) < even * 0.7, `${boss}: a boss`);
  assert.ok(margin(s, { foes: [['bandit', 3]] }, P) < margin(s, { foes: [['bandit', 1]] }, P), 'three of them, each as strong as a share of it');
  // as you are now
  const h = CB.hero(s);
  h.hp = h.cap * 0.4;
  assert.ok(margin(s, man(2), P) < even * 0.5, 'four tenths of your blood');
  h.hp = h.cap;
  s.player.injury = 2;
  assert.ok(margin(s, man(2), P) < even * 0.8, 'badly wounded');
  s.player.injury = 0;
  // at your side; a bout
  assert.ok(margin(s, { ...man(2), allies: [['cultivator', 1]] }, P) >= even, 'one at your side');
  assert.ok(margin(s, { ...man(2), spar: true }, P) > even, 'only till one has had enough');
});

test('the card says it: the word (系統 二級 up; below, only 吉／平／凶), and when they are a realm above you, that as well', () => {
  const hint = (s, id) => {
    startEvent(s, id);
    const h = s.pending.choices.find((c) => c.fight).hint;
    s.pending = null;
    return h;
  };
  // 禿鷲 (a person, 築基) and the 石翁仲 (a thing, of the same 階), to a 煉氣; to a 築基
  const s = ready(8102, 1, 5);
  assert.deepEqual([hint(s, 'xm_vulture').label, hint(s, 'xm_vulture').kind, hint(s, 'xm_vulture').over], ['凶多吉少', 'bad', '高你一境']);
  assert.equal(hint(s, 'xm_star_gate').over, '高你一階');
  const t = ready(8103, 2, 6);
  assert.equal(hint(t, 'xm_vulture').over, undefined, 'no one above you');
  assert.notEqual(hint(t, 'xm_vulture').label, '凶多吉少');
  // the 系統 not up to it yet: 凶, and no more; not awake at all: nothing
  s.sys.lv = 1;
  assert.deepEqual([hint(s, 'xm_vulture').label, hint(s, 'xm_vulture').over], ['凶', undefined]);
  s.sys.bound = false;
  assert.equal(hint(s, 'xm_vulture'), null);
});

test('every fight in the stories can be told, whoever you are: a word that gets no worse as you grow, no matter whose fight it is', () => {
  const at = [[1, 2], [1, 8], [2, 2], [3, 1], [4, 1]].map(([realm, stage], i) => ready(8110 + i, realm, stage));
  let n = 0;
  for (const ev of EVENT_LIST) {
    for (const st of Object.values(ev.steps || { start: { choices: ev.choices } })) {
      for (const c of st.choices || []) {
        if (!c.fight || typeof c.fight === 'function' || typeof c.check.diff === 'function') continue;
        n++;
        let last = -1;
        for (const s of at) {
          const o = oddsOf(s, c.fight, c.check.diff);
          assert.ok(ORDER.includes(o.word) && o.margin > 0 && Number.isFinite(o.margin), `${ev.id} 「${c.text}」: ${o.word} ${o.margin}`);
          assert.ok(ORDER.indexOf(o.word) >= last, `${ev.id} 「${c.text}」: no worse for growing stronger`);
          last = ORDER.indexOf(o.word);
        }
      }
    }
  }
  assert.ok(n > 30, `${n} fights`);
});

/** Stand there and strike at whoever is nearest till it is over; did you win? */
function stand(s, spec, diff) {
  s.rtFight = { story: true, spec: { ...spec, close: true }, choice: 0, run: false, diff, npcId: null, scene: null, pend: { id: 'town_bully', step: 'start', ctx: {}, choices: [], text: '', title: '' } };
  for (let t = 0; t < 90 && !s.pending && !s.dead && s.rtFight; t += DT) {
    CB.attackCmd(s);
    E.step(s, DT, null);
  }
  return !s.dead && s.pending?.result?.check?.fight === 'win';
}

test('and it goes as it says: 穩操勝券 is won only standing there and striking; 凶多吉少 is lost that way — for any kind of fight', () => {
  const fights = [
    [1, 5, { foes: [['bandit', 1]] }], [1, 5, { foes: [['wolf', 3]] }],
    [2, 2, man(2)], [2, 2, { foes: [[Object.keys(FOES).find((k) => FOES[k].boss && FOES[k].rt?.tier === 2), 1]] }],
  ];
  let won = 0;
  let lost = 0;
  let n = 0;
  fights.forEach(([realm, stage, spec], i) => {
    for (let k = 0; k < 3; k++) {
      n++;
      for (const [want, word] of [[1.5, '穩操勝券'], [0.09, '凶多吉少']]) {
        const s = ready(8120 + i * 10 + k, realm, stage);
        // (what it would have to ask of you for it to stand so)
        let lo = 0.02;
        let hi = 80;
        const P = fightPower(s);
        for (let q = 0; q < 30; q++) {
          const m = Math.sqrt(lo * hi);
          if (margin(s, spec, P / m) < want) lo = m;
          else hi = m;
        }
        const diff = P / Math.sqrt(lo * hi);
        assert.equal(oddsOf(s, spec, diff).word, word);
        const w = stand(s, spec, diff);
        if (want > 1) won += w;
        else lost += !w;
      }
    }
  });
  assert.ok(won >= n - 2, `穩操勝券: won ${won} of ${n}`);
  assert.ok(lost >= n - 1, `凶多吉少: lost ${lost} of ${n}`);
});

test('the 大比: each of the three harder than the last, of your own realm (no more than a disciple\'s), and never beyond you', () => {
  for (const [realm, stage] of [[1, 3], [1, 8], [2, 1], [3, 0]]) {
    const s = ready(8140 + realm * 10 + stage, realm, stage);
    s.flags.sect_disciple = true;
    startEvent(s, 'sect_tourney');
    const words = [];
    pickText(s, '報名');
    continueEvent(s);
    for (const round of ['r1', 'r2', 'r3']) {
      assert.equal(s.pending.step, round);
      const c = s.pending.choices[0];
      assert.equal(c.hint.over, undefined, 'no one above your realm on the stage');
      words.push(ORDER.indexOf(c.hint.label));
      choose(s, c.i);
      const { tier } = s.rtFight.spec.foes[0][2];
      assert.equal(tier, Math.min(realm, round === 'r3' ? 3 : 2));
      endRealFight(s, 'won');
      continueEvent(s);
    }
    assert.ok(words[0] >= words[1] && words[1] >= words[2] && words[0] > words[2], `${words}`);
    assert.ok(words[2] >= ORDER.indexOf('勢均力敵'), `the last is a fair match: ${ORDER[words[2]]}`);
  }
});

test('a choice with nothing to say for itself (「離開。」, or only on to the next page) goes straight on; one with something to read waits to be read', () => {
  const s = ready(8150);
  // on to the next page
  startEvent(s, 'sect_tourney');
  takeChoice(s, s.pending.choices.find((c) => c.text.includes('報名')).i);
  assert.equal(s.pending.step, 'r1');
  assert.ok(!s.pending.result, 'no empty card between');
  // (as a test, or a story, takes it, step by step: the card is there to be put away)
  s.pending = null;
  startEvent(s, 'sect_tourney');
  choose(s, s.pending.choices.find((c) => c.text.includes('報名')).i);
  assert.ok(s.pending.result && !s.pending.result.text);
  s.pending = null;
  // one with something to read
  startEvent(s, 'sect_tourney');
  takeChoice(s, s.pending.choices.find((c) => c.text.includes('看熱鬧')).i);
  assert.match(s.pending.result.text, /看別人打/);
  continueEvent(s);
  assert.equal(s.pending, null);
  // nothing said, and the end of it: gone at once — and what waits behind it comes up
  const quiet = EVENT_LIST.find((ev) => !ev.steps && ev.trigger === 'explore' && !ev.npc && (ev.choices || []).some((c) => c.out && !c.check && !c.out.text && !c.out.effects && !c.out.next && !c.show && !c.cond && !c.require));
  assert.ok(quiet, 'there are such choices');
  const t = ready(8151);
  startEvent(t, quiet.id);
  const c = quiet.choices.findIndex((x) => x.out && !x.check && !x.out.text && !x.out.effects && !x.out.next && !x.show && !x.cond && !x.require);
  t.queue.push('sect_tourney');
  takeChoice(t, c);
  assert.equal(t.pending?.id, 'sect_tourney');
});
