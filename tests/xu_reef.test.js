// The reef further in at 歸墟 (2.3 Q5, docs/2.3歸墟做法.md 四; content/events/xu.js xu_reef, sys_whole; world/xu.js;
// world/system.js): coming back up, his boat puts in where 玄微's body sits. Climb up to him and the ninth page is in
// his hand — or, taken in a life before, his hand is empty: 「……我們來過這裡。」 The nine found, it remembers all of
// it: 「你恨我嗎？」(or 「這一世，你恨我嗎？」), there or wherever you are once it can; what you answer changes how it
// talks to you from then on, and nothing else. The answers go with you into the next life.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import { useMap } from '../src/world/atlas.js';
import { continueEvent, startEvent, takeDue } from '../src/core/events.js';
import { applyEffects } from '../src/core/effects.js';
import { newReport } from '../src/core/time.js';
import { isScheduled } from '../src/core/schedule.js';
import { deduce } from '../src/core/actions.js';
import { newGame, rollFate } from '../src/core/state.js';
import { regionAt, regionIdAt } from '../src/world/terrain.js';
import { POI_BY_ID } from '../src/world/places.js';
import { FRAGMENTS, FRAGMENT_TOTAL, NINTH, fragmentText } from '../src/content/fragments.js';
import { EVENTS } from '../src/content/index.js';
import { goDown, xuOf, climbedReef, askDue, askDays, ninthHere } from '../src/world/xu.js';
import {
  DEDUCE, DEDUCE_FALLBACK_HIS, HATE, fragsAll, wholeDue, hateOf, pastHate, answerHim, sysSay, trySubstitute,
} from '../src/world/system.js';
import { leanTo, roomFor } from '../src/art/lean.js';
import { fresh, resolvePending, goToPoi, pickText } from './helpers.js';

/** The eight pages before this one. */
const EIGHT = Object.keys(FRAGMENTS).filter((f) => f !== NINTH);

/**
 * Down at 墟底 on his boat (from 白鶴渡). sys: 'asleep' (bound, not yet awake), 'awake' (五級, its name), 'seven'
 * (七級: the boat and the sea remembered); frags: the pages already found.
 */
function down(seed, { sys = 'seven', frags = EIGHT, hates = null } = {}) {
  const s = fresh(seed);
  Object.assign(s.flags, { opening_done: true, chapter1_done: true, zhongzhou_crossed: true, wuhai_crossed: true, ferry_told: true });
  Object.assign(s.player, { realm: 4, stage: 1, injury: 0 });
  s.vars.ferry = { clues: { pole: 100 }, told: 120 };
  s.sys.bound = true;
  s.sys.lv = sys === 'asleep' ? 4 : sys === 'awake' ? 6 : 7;
  if (sys !== 'asleep') s.flags.sys_awakened = true;
  if (sys === 'seven') s.flags.sys_seven_seen = true;
  s.sys.frags = [...frags];
  if (hates) s.meta.hates = [...hates];
  s.tod = 10;
  s.world.cross = goDown(s, 'crane_ferry');
  E.step(s, 0.05, null);
  resolvePending(s);
  assert.equal(regionAt(s, s.world.x, s.world.y), 'gx_xudi', 'down at 墟底');
  return s;
}

/** On his boat, up: he puts in at the reef further in. */
function upToReef(s) {
  goToPoi(s, 'xd_boat');
  for (let k = 0; k < 4 && s.pending?.id !== 'xd_boat'; k++) {
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: 'xd_boat' });
  }
  assert.equal(s.pending?.id, 'xd_boat');
  pickText(s, '上船');
  continueEvent(s);
  assert.equal(s.pending?.id, 'xu_reef', 'he puts in at the reef');
  return s.pending;
}

/** Up on the reef: the card of what you find, and (continued) beside him. */
function climb(s) {
  pickText(s, '上礁石去');
  const found = s.pending.result;
  assert.equal(found.next, 'him');
  continueEvent(s);
  assert.equal(s.pending.step, 'him');
  return found;
}

/** Back on the boat, and in at 白鶴渡. */
function home(s, text = '回到船上') {
  pickText(s, text);
  const last = s.pending.result;
  continueEvent(s);
  E.step(s, 0.05, null);
  resolvePending(s);
  assert.equal(s.world.map, 'donghuang', 'in at his pier');
  return last;
}

const has = (s, re) => s.pending.choices.some((c) => re.test(c.text));

test('the ninth page: the last of nine, in his own hand — and it answers what the eight, the ferryman and the system left open', () => {
  assert.equal(Object.keys(FRAGMENTS).length, FRAGMENT_TOTAL, 'nine pages, as there always were to be');
  const page = FRAGMENTS[NINTH];
  assert.equal(page.title, '殘頁・墟');
  const t = page.text;
  assert.match(t, /他不問我去哪裡，我也沒有說/, 'the boat, as it came back to the system at 七級');
  assert.match(t, /天河最後的一點水，在這裡流盡/);
  assert.match(t, /身子留給這塊礁石/);
  assert.match(t, /合上的那一頁，那隻手不會再翻開/, 'why one about to die: the page closes');
  assert.match(t, /所以我等的，是一個快死的人/);
  assert.match(t, /照著抄下去/, 'as 殘頁・星 has it: the hand copies');
  assert.match(t, /替我去問天/, 'what he never said');
  assert.match(t, /他會恨我嗎？/, '殘頁・江\'s question, owned');
  assert.match(FRAGMENTS.frag_river.text, /他會恨我嗎？/);
  assert.match(t, /他沒有說，別人接不接得上/, 'and on to 第四章: what the gatekeeper did not say');
  assert.match(FRAGMENTS.frag_snow.text, /也不是我接得上的/);
  assert.equal(fragmentText({ flags: {} }, NINTH), t);
});

test('up from 墟底 on his boat: he puts in at the reef; climb up — his hand lets go of the page; the system (七級, eight found): 百分之五十八, 「還有一頁，不在這裡。」; back on the boat, in at 白鶴渡', () => {
  const s = down(7501, { frags: EIGHT.filter((f) => f !== 'frag_moon') });
  try {
    const card = upToReef(s);
    assert.match(card.text, /手裡攥著一頁紙/);
    assert.match(card.text, /……那是我/);
    assert.match(card.text, /玄微很久沒有說話/, 'awake: it is 玄微 who says it');
    assert.ok(has(s, /上礁石去/) && has(s, /走吧/));
    const found = climb(s);
    assert.match(found.text, /他的手，自己鬆開了/);
    assert.ok(found.text.includes(FRAGMENTS[NINTH].text), 'the page, read there');
    assert.ok(found.toasts.some((x) => /檢測到系統殘頁/.test(x)));
    assert.ok(s.sys.frags.includes(NINTH) && !ninthHere(s) && climbedReef(s));
    assert.match(s.pending.text, /百分之五十八/);
    assert.match(s.pending.text, /還有一頁，不在這裡/);
    assert.ok(!has(s, /恨/), 'it cannot ask yet');
    const last = home(s);
    assert.match(last.text, /白鶴渡的棧橋/);
    assert.match(last.text, /老頭子還得擺渡/);
    assert.equal(xuOf(s).reef, 1);
    assert.equal(s.sys.whole, undefined, 'not all of it');
    assert.equal(hateOf(s), null);
  } finally {
    useMap('donghuang');
  }
});

test('what the system says beside him goes by how far it has come: not yet awake, the percentages break off; awake but short of 七級, 「……就是這裡。」; never a number going backwards', () => {
  for (const [sys, re, not] of [
    ['asleep', /記憶校正：百分之……/, /玄微/],
    ['awake', /……就是這裡/, /百分之/],
  ]) {
    const s = down(sys === 'asleep' ? 7502 : 7503, { sys });
    try {
      startEvent(s, 'xu_reef');
      if (sys === 'asleep') assert.match(s.pending.text, /系統很久沒有說話。\n\n然後它說：「……那是我。」/);
      climb(s);
      assert.match(s.pending.text, re);
      assert.doesNotMatch(s.pending.text, not);
      assert.ok(fragsAll(s), 'all nine now');
      assert.ok(!wholeDue(s) && !has(s, /恨/), 'all nine — but not yet');
      home(s);
    } finally {
      useMap('donghuang');
    }
  }
});

test('all nine, at 七級: 百分之百 — it remembers all of it, and asks 「你恨我嗎？」; four answers, no numbers; each has its reply, and the way it talks from then on', () => {
  const REPLY = { yes: /恨著，路上就不是一個人了/, no: /這是你第一次聽見他笑[\s\S]*那我就放心了/, unsure: /那我們就一起，慢慢想吧/, silent: /這種事，問了也是白問/ };
  HATE.forEach((a, k) => {
    const s = down(7510 + k);
    try {
      startEvent(s, 'xu_reef');
      climb(s);
      assert.match(s.pending.text, /百分之百/);
      assert.match(s.pending.text, /「我想起來了。」他說，「全部。」/);
      assert.match(s.pending.text, /這塊礁石/);
      assert.match(s.pending.text, /「你恨我嗎？」/);
      assert.doesNotMatch(s.pending.text, /這一世/);
      assert.deepEqual(s.pending.choices.map((c) => c.text), ['「恨。」', '「不恨。」', '「不知道。」', '……']);
      const before = { insight: s.player.insight, mind: s.player.mind, xw: s.player.xw, ls: s.player.ls, exp: s.sys.exp, ink: s.vars.page?.ink };
      pickText(s, ['「恨。」', '「不恨。」', '「不知道。」', '……'][k]);
      const r = s.pending.result;
      assert.match(r.text, REPLY[a]);
      assert.equal(r.next, 'back');
      assert.equal(hateOf(s), a);
      assert.equal(s.sys.whole, s.day);
      assert.deepEqual({ insight: s.player.insight, mind: s.player.mind, xw: s.player.xw, ls: s.player.ls, exp: s.sys.exp, ink: s.vars.page?.ink }, before, 'no numbers');
      assert.ok(r.chips.some((c) => /玄微想起了全部/.test(c.text)));
      continueEvent(s);
      assert.equal(s.pending.step, 'back');
      const last = home(s);
      assert.match(last.text, /白鶴渡/);
      assert.ok(s.log.some((L) => /玄微想起了全部/.test(L.text)), 'in the log');
      // not asked again; the next time up, beside him, it says something else
      assert.ok(!wholeDue(s) && !askDue(s));
      askDays(s);
      assert.ok(!isScheduled(s, 'sys_whole'));
    } finally {
      useMap('donghuang');
    }
  });
});

test('eight found when you stood by him: when the last is found it asks — anywhere, when nothing else is going on; not before you have been up on the reef this life', () => {
  const s = down(7520, { frags: EIGHT.filter((f) => f !== 'frag_moon') });
  try {
    startEvent(s, 'xu_reef');
    climb(s);
    assert.ok(!has(s, /恨/));
    home(s);
    askDays(s);
    assert.ok(!isScheduled(s, 'sys_whole'), 'eight of nine');
    // the blood moon's page, found later
    applyEffects(s, [['frag', 'frag_moon']], {}, newReport());
    assert.ok(fragsAll(s) && askDue(s));
    askDays(s);
    assert.ok(isScheduled(s, 'sys_whole'), 'set to come');
    // (due within a day, tied to no place: whatever else is waiting goes first)
    const x = s.sched.find((e) => e.ev === 'sys_whole');
    assert.ok(x.node == null && !EVENTS.sys_whole.nodes && x.due <= s.day + 1, 'wherever you are');
    s.sched = [{ ...x, due: s.day }];
    assert.equal(takeDue(s, s.player.loc)?.id, 'sys_whole');
    startEvent(s, 'sys_whole');
    assert.equal(s.pending.title, '玄微');
    assert.match(s.pending.text, /百分之百/);
    assert.match(s.pending.text, /那塊礁石/, 'not there: 「那塊」');
    assert.match(s.pending.text, /「你恨我嗎？」/);
    pickText(s, '不知道');
    assert.match(s.pending.result.text, /慢慢想吧/);
    assert.equal(s.pending.result.next, null, 'and that is all');
    continueEvent(s);
    assert.equal(s.pending, null);
    assert.equal(hateOf(s), 'unsure');
    assert.ok(!EVENTS.sys_whole.cond(s), 'once');
  } finally {
    useMap('donghuang');
  }
  // all nine (carried over), never up on the reef this life: it does not ask
  const t = fresh(7521);
  t.sys.bound = true;
  t.sys.lv = 7;
  Object.assign(t.flags, { sys_awakened: true, sys_seven_seen: true });
  t.sys.frags = Object.keys(FRAGMENTS);
  assert.ok(wholeDue(t) && !askDue(t));
  askDays(t);
  assert.ok(!isScheduled(t, 'sys_whole'), 'not till you have stood by him, this life');
});

test('「走吧。」: the boat goes on without your climbing up — the page stays in his hand, and he is there the next time up', () => {
  const s = down(7530);
  try {
    startEvent(s, 'xu_reef');
    const last = home(s, '走吧');
    assert.match(last.text, /老船夫等了一會兒/);
    assert.ok(ninthHere(s) && !climbedReef(s));
    assert.equal(xuOf(s).reef, 1);
    // next time up (by boat again): told shorter; still there to climb
    xuOf(s).from = 'crane_ferry';
    xuOf(s).boat = true;
    startEvent(s, 'xu_reef');
    assert.match(s.pending.text, /礁石上的人還是那樣坐著/);
    assert.match(s.pending.text, /手裡攥著一頁紙/);
    assert.doesNotMatch(s.pending.text, /那是我/);
    assert.ok(has(s, /上礁石去/));
  } finally {
    useMap('donghuang');
  }
});

test('a life after the one that took it: his hand is empty — 「……我們來過這裡。」; asked before, 「這一世，你恨我嗎？」, and it remembers what you said then', () => {
  for (const [ans, echo] of [
    ['no', /上一世，你也是這麼說的/],
    ['yes', /上一世，你不是這麼說的/],
    ['silent', /上一世，你不是這麼說的/],
  ]) {
    const s = down(7540 + HATE.indexOf(ans), { frags: Object.keys(FRAGMENTS), hates: [null, 'no'] });
    try {
      assert.equal(pastHate(s), 'no');
      assert.ok(!ninthHere(s), 'the page came with you');
      startEvent(s, 'xu_reef');
      assert.match(s.pending.text, /兩隻手攏在膝上，攥著/);
      assert.doesNotMatch(s.pending.text, /手裡攥著一頁紙/);
      const found = climb(s);
      assert.match(found.text, /手心裡是空的/);
      assert.ok(!found.toasts.some((x) => /檢測到系統殘頁/.test(x)), 'nothing new found');
      assert.match(s.pending.text, /「……我們來過這裡。」/);
      assert.match(s.pending.text, /百分之百/);
      assert.match(s.pending.text, /上一世，我問過你一句話/);
      assert.match(s.pending.text, /「這一世，你恨我嗎？」/);
      pickText(s, { no: '「不恨。」', yes: '「恨。」', silent: '……' }[ans]);
      assert.match(s.pending.result.text, echo);
      if (ans === 'no') assert.doesNotMatch(s.pending.result.text, /第一次聽見他笑/, 'not the first time');
      assert.equal(hateOf(s), ans);
    } finally {
      useMap('donghuang');
    }
  }
});

test('into the next life: what you answered him goes with you (one a life; null where he never asked), with the pages and the system\'s 見聞', () => {
  const meta = { sysExp: 900, frags: Object.keys(FRAGMENTS), life: 2, past: [{}, {}], hates: [null, 'unsure'] };
  const s = newGame({ name: '測試', gender: '男', origin: 'farmer', fate: rollFate(7550), seed: 7550, meta });
  assert.deepEqual(s.meta.hates, [null, 'unsure']);
  assert.equal(pastHate(s), 'unsure');
  assert.ok(s.sys.frags.includes(NINTH));
  assert.equal(hateOf(s), null, 'not asked yet, this life');
  // (a first life, or a save from before 2.3: none)
  const t = fresh(7551);
  assert.equal(pastHate(t), null);
  assert.equal(pastHate({ meta: { life: 3, past: [] } }), null);
});

test('after he has asked, it talks as 玄微: saved from death, the 推演 that finds nothing, the bottom\'s words — by what you answered; before, as it always has', () => {
  const s = fresh(7560);
  s.sys.bound = true;
  const plain = newReport();
  s.sys.subs = 2;
  trySubstitute(s, plain);
  assert.ok(plain.toasts.includes('叮——替死已觸發。宿主存活。替死需重新凝聚。'));
  answerHim(s, 'yes');
  const his = newReport();
  trySubstitute(s, his);
  assert.ok(his.toasts.some((x) => /恨著我也好，活著就好/.test(x)));
  assert.ok(!his.toasts.some((x) => /宿主/.test(x)));
  answerHim(s, 'no');
  assert.equal(sysSay(s, 'a', { yes: 'b', no: 'c' }), 'c');
  assert.equal(sysSay(s, 'a', 'd'), 'd');
  assert.equal(sysSay(s, 'a', (h) => h), 'no');
  assert.equal(sysSay({ sys: {} }, 'a', 'd'), 'a', 'not asked: as always');
  // a 推演 that finds nothing
  s.sys.lv = 7;
  s.sys.frags = Object.keys(FRAGMENTS);
  s.sys.lastDeduce = -9999;
  const saved = DEDUCE.map((d) => d.cond);
  try {
    for (const d of DEDUCE) d.cond = () => false;
    deduce(s);
    assert.ok(DEDUCE_FALLBACK_HIS.some((x) => s.pending.text.includes(x)), s.pending.text);
  } finally {
    DEDUCE.forEach((d, i) => (d.cond = saved[i]));
  }
});

test('天機感應 (五級): with the sea reached, the 推演 tells where the ninth page is — a reef no one walks or flies to; only a boat puts in', () => {
  const s = fresh(7570);
  s.sys.bound = true;
  s.sys.lv = 5;
  s.sys.frags = [...EIGHT];
  assert.ok(!DEDUCE.find((d) => d.id === NINTH).cond(s), 'not before the sea');
  s.flags.wuhai_crossed = true;
  const hint = DEDUCE.find((d) => d.cond(s));
  assert.equal(hint.id, NINTH);
  assert.match(hint.text, /歸墟邊上，更裡面還有一塊礁石/);
  s.sys.frags.push(NINTH);
  assert.ok(!DEDUCE.find((d) => d.id === NINTH).cond(s));
});

test('from the rim you can see him: a figure on the reef further in, the page in his hand till it is yours — only seen, never walked up to', () => {
  useMap('guixu');
  try {
    const p = POI_BY_ID.gx_xuanwei;
    const q = POI_BY_ID.gx_xuanwei_empty;
    for (const x of [p, q]) {
      assert.ok(x.afar && !x.verb, 'only seen');
      assert.equal(regionIdAt(x.x, x.y), 'gx_sea');
    }
    assert.equal(p.sprite, 'xuanwei');
    assert.equal(q.sprite, 'xuanwei_empty');
    const s = fresh(7580);
    s.sys.frags = [];
    assert.ok(E.poiVisible(s, p) && !E.poiVisible(s, q));
    s.sys.frags = [NINTH];
    assert.ok(!E.poiVisible(s, p) && E.poiVisible(s, q), 'his hands empty');
    // a stone's throw past the rim's edge: never to be gone to
    const edge = POI_BY_ID.gr_edge;
    assert.ok(Math.hypot(p.x - edge.x, p.y - edge.y) < 600);
  } finally {
    useMap('donghuang');
  }
});

test('and the picture shows it: near the rim the view leans toward him (a narrow one draws back too), so both of you are in it; away from there, or anywhere else, it stays on you', () => {
  try {
    const s = fresh(7581);
    s.sys.frags = [];
    s.world.map = 'guixu';
    useMap('guixu');
    const p = POI_BY_ID.gx_xuanwei;
    const edge = POI_BY_ID.gr_edge;
    Object.assign(s.world, { x: edge.x, y: edge.y + 40 });
    const far = E.farSight(s);
    assert.deepEqual([far.x, far.y], [p.x, p.y]);
    assert.ok(far.d < p.afar && far.k > 0 && far.k <= 1);
    // a phone on its side, one upright, a wide window: half of what each takes in
    for (const [W, H] of [[844, 390], [667, 375], [390, 844], [320, 640], [1280, 800]]) {
      const zoom = Math.max(0.45, Math.min(1, roomFor(far, s.world.x, s.world.y, W, H)));
      const [hw, hh] = [W / 2 / zoom, H / 2 / zoom];
      const [lx, ly] = leanTo(far, s.world.x, s.world.y, hw, hh);
      const him = [(far.x - s.world.x - lx) / hw, (far.y - s.world.y - ly) / hh];
      const you = [-lx / hw, -ly / hh];
      for (const [who, at] of [['him', him], ['you', you]]) {
        assert.ok(Math.abs(at[0]) < 0.9 && Math.abs(at[1]) < 0.9, `${who} in the picture at ${W}×${H}: ${at.map((v) => v.toFixed(2))}`);
      }
      assert.ok(W >= 1280 ? zoom === 1 : zoom < 1, `${W}×${H}: ${zoom}`);
    }
    // it comes on as you come near, not all at once; past his sight, nothing
    s.world.x = p.x - (p.afar - 30);
    s.world.y = p.y;
    const faint = E.farSight(s);
    assert.ok(faint.k > 0.4 && faint.k < 0.6);
    assert.equal(roomFor(faint, s.world.x, s.world.y, 390, 844), Infinity, 'drawn back only once he is well in sight');
    s.world.x = p.x - p.afar - 5;
    assert.equal(E.farSight(s), null);
    assert.deepEqual(leanTo(null, s.world.x, s.world.y, 400, 200), [0, 0]);
    assert.equal(roomFor(null, 0, 0, 390, 844), Infinity);
    // nothing of the kind on 東荒
    useMap('donghuang');
    const d = fresh(7582);
    assert.equal(E.farSight(d), null);
  } finally {
    useMap('donghuang');
  }
});
