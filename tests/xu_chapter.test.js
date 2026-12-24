// 第三章「無盡海」, done (2.3 Q6, docs/2.3歸墟做法.md 六、七; content/events/xu.js; world/ending.js; ui/app.js): your page
// settled at 歸墟's bottom, the first time you come up out of it — by his boat (the reef, then his pier) or up the water
// on foot — the chapter's ending comes up. You and how your page ended; those you came to know; 玄微 and what you
// answered him; the last lines by how your page ended and the finger you took. Once; then from 生平 as often as you
// like. Going up with the finger still on you, the boat and the water say so first, and you can go back down for it.
// And the threads, the 史冊, the 成就, the sound.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import { useMap } from '../src/world/atlas.js';
import { continueEvent, startEvent } from '../src/core/events.js';
import { pageEnd } from '../src/world/page.js';
import { goDown, xuOf, inkSelfBeaten, keepPage, washPage, writePage, throwFinger } from '../src/world/xu.js';
import { answerHim, HATE } from '../src/world/system.js';
import * as END from '../src/world/ending.js';
import { storiesOf } from '../src/content/stories.js';
import { annalsOf } from '../src/content/annals.js';
import { FEATS } from '../src/world/feats.js';
import { FRAGMENTS } from '../src/content/fragments.js';
import { soundScene } from '../src/audio/director.js';
import { cueFor } from '../src/audio/music.js';
import { regionAt } from '../src/world/terrain.js';
import { fresh, resolvePending, goToPoi, pickText } from './helpers.js';

/** Down at 墟底 on his boat (from 白鶴渡): a 元嬰 three years out on the sea, whose page has words; finger: taken off the peak. */
function down(seed, { finger = false } = {}) {
  const s = fresh(seed);
  Object.assign(s.flags, {
    opening_done: true, chapter1_done: true, chapter2_done: true, zhongzhou_crossed: true, wuhai_crossed: true, blood_night_done: true,
    ferry_told: true, page_first: true, sys_awakened: true,
  });
  Object.assign(s.player, { realm: 4, stage: 1, weapon: 'qinggang_sword', injury: 0 });
  s.vars.page = { ink: 6, lines: [], wake: false, marks: {} };
  s.vars.ferry = { clues: { pole: 100 }, told: 120 };
  s.vars.wh_first = Math.max(0, s.day - 3 * 360);
  s.sys.bound = true;
  s.sys.lv = 5;
  s.tod = 10;
  if (finger) {
    Object.assign(s.flags, { finger_done: true, finger_taken: true });
    s.player.items.yuzhi = 1;
  }
  s.world.cross = goDown(s, 'crane_ferry');
  E.step(s, 0.05, null);
  resolvePending(s);
  assert.equal(regionAt(s, s.world.x, s.world.y), 'gx_xudi', 'down at 墟底');
  s.world.mobs ||= {};
  for (const id of ['yinmo_a', 'yinmo_b']) s.world.mobs[id] = s.day + 99;
  return s;
}

/** Settle your page as it can be settled ('wash' | 'keep' | 'keep_standing' | 'write_self' | 'write_su'). */
function settle(s, how) {
  if (how !== 'keep_standing') inkSelfBeaten(s);
  if (how === 'wash') washPage(s);
  else if (how === 'write_self') writePage(s, 'self');
  else if (how === 'write_su') writePage(s, 'su');
  else keepPage(s);
  assert.ok(pageEnd(s), `settled: ${how}`);
}

/** At one of 墟底's places: its card. */
function at(s, poi) {
  resolvePending(s);
  goToPoi(s, poi);
  for (let k = 0; k < 4 && s.pending?.id !== poi; k++) {
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: poi });
  }
  assert.equal(s.pending?.id, poi);
  return s.pending;
}

/** Up on his boat, past the reef (「走吧。」), and in at 白鶴渡: the last card's result, while the ending waits behind it. */
function upByBoat(s) {
  at(s, 'xd_boat');
  pickText(s, '上船');
  continueEvent(s);
  assert.equal(s.pending?.id, 'xu_reef');
  pickText(s, '走吧');
  return s.pending.result;
}

const has = (s, re) => s.pending.choices.some((c) => re.test(c.text));
const fates = (s) => Object.fromEntries(END.chapter3Fates(s));

test('up from 墟底 by his boat, your page settled: in at his pier, the third chapter\'s ending comes up over the last card — once; the world waits behind it', () => {
  const s = down(7601);
  try {
    settle(s, 'wash');
    const last = upByBoat(s);
    assert.match(last.text, /白鶴渡的棧橋/);
    assert.ok(s.flags.chapter3_done && s.flags.chapter3_ending, 'the chapter is done, its ending up');
    assert.ok(END.endingOpen(s), 'the world waits (ui/app.js: idle, paused, the layer)');
    assert.ok(s.log.some((L) => /第三章「無盡海」，完/.test(L.text)));
    continueEvent(s);
    // the boat puts in once the ending is closed: still on the way over, the button says where to
    assert.equal(s.world.cross, 'xu_up_crane');
    delete s.flags.chapter3_ending;
    assert.ok(!END.endingOpen(s));
    E.step(s, 0.05, null);
    resolvePending(s);
    assert.equal(s.world.map, 'donghuang', 'in at 白鶴渡');
    // the next time down and up: not again
    s.world.cross = goDown(s, 'crane_ferry');
    E.step(s, 0.05, null);
    resolvePending(s);
    upByBoat(s);
    assert.ok(!s.flags.chapter3_ending, 'once');
  } finally {
    useMap('donghuang');
  }
});

test('up the water on foot (歸墟 knows you) with your page settled: the ending comes up on the rim; not settled, nothing — the chapter is not done', () => {
  const s = down(7602);
  try {
    xuOf(s).up = s.day - 30;
    at(s, 'xd_up');
    pickText(s, '往上走');
    assert.ok(!s.flags.chapter3_done, 'your page not settled: up you go, the chapter goes on');
    continueEvent(s);
    resolvePending(s);
    // back down on your own, and this time settled
    const t = down(7603);
    xuOf(t).up = t.day - 30;
    settle(t, 'keep_standing');
    at(t, 'xd_up');
    pickText(t, '往上走');
    assert.ok(t.flags.chapter3_done && t.flags.chapter3_ending);
    continueEvent(t);
    assert.equal(t.player.loc, 'gx_rim');
  } finally {
    useMap('donghuang');
  }
});

test('the finger still on you, your page settled: the boat and the water up say so, and offer to go back down for it first; thrown, or the chapter done, not again', () => {
  const s = down(7604, { finger: true });
  try {
    settle(s, 'keep');
    let card = at(s, 'xd_boat');
    assert.match(card.text, /你手腕上那一點紅，跳了一下。那根手指，還在你身上。/);
    assert.ok(has(s, /先去把那根手指扔了/));
    pickText(s, '先去把那根手指扔了');
    assert.match(s.pending.result.text, /水流盡的地方，在坡底下/);
    assert.ok(!s.flags.chapter3_done, 'not up yet');
    continueEvent(s);
    xuOf(s).up = s.day - 30;
    card = at(s, 'xd_up');
    assert.match(card.text, /那根手指，還在你身上/);
    assert.ok(has(s, /先去把那根手指扔了/));
    pickText(s, '再待一會兒');
    continueEvent(s);
    throwFinger(s);
    card = at(s, 'xd_boat');
    assert.doesNotMatch(card.text, /那根手指，還在你身上/);
    assert.ok(!has(s, /先去把那根手指扔了/), 'thrown: nothing to go back for');
    // (not settled: nothing said — you are not on your way out of it)
    const t = down(7605, { finger: true });
    at(t, 'xd_boat');
    assert.ok(!has(t, /先去把那根手指扔了/));
  } finally {
    useMap('donghuang');
  }
});

test('the ending: you — years on the sea, how your page ended; the last lines by how it ended (washed, kept, your own line, 蘇清瑤\'s next page), and the finger you took, thrown or not', () => {
  const LAST = {
    wash: /命簿上，你那一頁還是空的。天河的那一頭，有一道門。/,
    keep: /命簿上，你那一頁寫滿了。最後一行是「飛升」，底下是空的。/,
    keep_standing: /最後一行是「飛升」/,
    write_self: /你那一頁只有一行，是你自己寫的。天外，那隻手學會了一行新的字。/,
    write_su: /蘇清瑤那一頁後面，多了一頁。[\s\S]*那隻手學會了一行新的字/,
  };
  const PAGE = {
    wash: /走進了天河最後的水/,
    keep: /打倒了墨色的你，又伸手把它收了回來/,
    keep_standing: /你沒有跟它動手。你伸出手/,
    write_self: /寫了一行：「一介散修。」/,
    write_su: /給蘇清瑤寫了下一頁/,
  };
  let seed = 7610;
  for (const how of Object.keys(LAST)) {
    const s = fresh(seed++);
    Object.assign(s.flags, { page_first: true, finger_done: true, finger_taken: true });
    s.vars.page = { ink: 7, lines: [], wake: false, marks: {} };
    s.vars.wh_first = s.day;
    s.day += 3 * 360;
    if (how === 'write_su') Object.assign(s.flags, { su_nopage_seen: true, su_at_sea: true });
    settle(s, how);
    const me = END.chapter3Self(s);
    assert.match(me.more, /在海上 3 年/);
    assert.match(me.more, new RegExp(`\\d+ / ${FEATS.length} 個成就`));
    assert.match(me.page, PAGE[how]);
    const next = END.chapter3Next(s);
    assert.match(next[0], LAST[how], how);
    assert.match(next[1], /你手腕上那一點紅，還在。天外，那隻手還在找它/, 'the finger with you');
    if (how !== 'write_self' && how !== 'write_su') {
      throwFinger(s);
      assert.match(END.chapter3Next(s)[1], /那根手指，沉進了歸墟。天外，那隻手再也拿不回它了/);
    }
  }
  // the finger never taken (destroyed, sealed back, given to the court): no line for it
  const t = fresh(7619);
  Object.assign(t.flags, { page_first: true, finger_destroyed: true });
  t.vars.page = { ink: 2, lines: [], wake: false, marks: {} };
  settle(t, 'wash');
  assert.equal(END.chapter3Next(t).length, 2);
  // ((3.0) the last line of all, whichever way it went: where the next chapter lies)
  assert.match(END.chapter3Next(t)[1], /天往西北倒。北原的斷雲崖再往西/);
});

test('those you came to know, and only those: 蘇清瑤, 林塵, 葉孤寒 (玉指峰那一夜, the third fight), 衛長庚 (the finger), 王二 and 阿土, 錢半仙, 趙虎, 燈叟, 潮娘 (and her city\'s night), 阿漣, 上官瑾, 蕭七, the ferryman', () => {
  const s = fresh(7620);
  for (const id of Object.keys(s.npcs)) s.npcs[id].met = false;
  assert.deepEqual(END.chapter3Fates(s), [], 'no one you did not know');
  const meet = (...ids) => ids.forEach((id) => Object.assign(s.npcs[id] ||= { alive: true }, { met: true }));
  meet('su_qingyao', 'lin_chen', 'ye_guhan', 'wei_changgeng', 'wang_er', 'qian_banxian', 'zhao_hu', 'deng_sou', 'chao_niang', 'shangguan_jin', 'xiao_qi');
  Object.assign(s.flags, {
    su_nopage_seen: true, su_next_page: true, finger_done: true, finger_taken: true, finger_thrown: true, wei_taken_talk: true,
    dengsou_name_done: true, dengsou_name_read: true, chaoniang_name: true, alian_met: true, talang_learned: true, xiaoqi_arm: true,
    banxian_gone: true, banxian_book: true, lin_ring_thrown: true, duel_done: true, duel2_done: true, duel3_done: true, atu_met: true, atu_disciple: true,
  });
  s.npcs.qian_banxian.alive = false;
  s.npcs.wang_er.alive = false;
  s.vars.duel3 = 'draw';
  s.vars.finger = { held: 'together' };
  s.vars.atu = { met: s.day, gift: 'disciple' };
  s.vars.zhao_end = 'saved';
  s.vars.seaNight = { done: true, ring: 'broken' };
  s.vars.xu = { down: s.day };
  s.flags.lg_side = 'shangguan';
  const F = fates(s);
  assert.match(F['蘇清瑤'], /後面多了一頁，字跡不是那隻手的/);
  assert.match(F['林塵'], /與葉孤寒三戰，打完了。他說，第三場是他們自己打的/);
  assert.match(F['葉孤寒'], /玉指峰那一夜，你們一起守到了天亮/);
  assert.match(F['葉孤寒'], /第三個字的地方，墨洇開了/);
  assert.match(F['衛長庚'], /他求你的那件事，你做完了/);
  assert.match(F['王二一家'], /王二過完了他的一生。他的孫子阿土，叫你師父/);
  assert.match(F['錢半仙'], /最後一本書在你這裡/);
  assert.match(F['趙虎'], /攔下了那一刀。他還活著/);
  assert.match(F['燈叟'], /放進了燈座底下/);
  assert.match(F['潮娘'], /她原本叫什麼，她記得，可是她不說/);
  assert.match(F['望潮城'], /圈，斷了/);
  assert.match(F['阿漣'], /是她教你踏浪的/);
  assert.match(F['上官瑾'], /上官家的樓船，欠你一回/);
  assert.match(F['蕭七'], /換回一條狗/);
  assert.match(F['擺渡人'], /「最後一趟」以後，他照舊在大江上擺渡/);
  // the finger kept on you; 衛長庚 asked you to throw it
  delete s.flags.finger_thrown;
  assert.match(fates(s)['衛長庚'], /他說過：把它扔下去。那根手指，還在你身上/);
  // the third fight not yet fought (3040): what is still to come
  delete s.vars.duel3;
  delete s.flags.lin_ring_thrown;
  assert.match(fates(s)['林塵'], /還有一戰：三〇四〇年九月十五/);
  // 阿土 came and you were not found
  s.vars.atu = { landed: s.day - 200, left: s.day - 80 };
  assert.match(fates(s)['王二一家'], /等了四個月，沒有等到/);
  // the rival the book wrote for you, gone with a page washed out
  s.vars.rival = { name: '雲逸塵', met: 2, washed: true, done: true };
  assert.match(fates(s)['雲逸塵'], /那一格空了/);
});

test('玄微 at the end: not awake, awake and short of pages, all nine but not stood by him this life — and all of it remembered, with what you answered', () => {
  const s = fresh(7630);
  s.sys.bound = true;
  s.sys.frags = ['frag_cliff'];
  assert.match(END.chapter3System(s).truth, /它還沒想起自己是誰/);
  s.flags.sys_awakened = true;
  s.sys.frags = Object.keys(FRAGMENTS).slice(0, 7);
  assert.match(END.chapter3System(s).truth, /天機殘頁還差 2 頁/);
  assert.match(END.chapter3System(s).line, /天機殘頁 7 \/ 9/);
  s.sys.frags = Object.keys(FRAGMENTS);
  assert.match(END.chapter3System(s).truth, /你這一世還沒有去看他/);
  s.vars.xu = { climb: s.day };
  assert.match(END.chapter3System(s).truth, /還有一段，玄微沒有想起來/);
  const SAID = { yes: /你說：「恨。」[\s\S]*恨著，路上就不是一個人了/, no: /你說：「不恨。」他笑了一聲/, unsure: /你說：「不知道。」[\s\S]*慢慢想吧/, silent: /你沒有說話。他輕輕地「嗯」了一聲/ };
  for (const a of HATE) {
    answerHim(s, a);
    const t = END.chapter3System(s).truth;
    assert.match(t, /玄微想起了全部/);
    assert.match(t, SAID[a]);
  }
});

test('the threads close: 無盡海 「第三章，完」; 命中注定 by how your page ended; and 玄微\'s own thread, from his name to 「你恨我嗎？」', () => {
  const s = down(7640);
  try {
    settle(s, 'wash');
    upByBoat(s);
    const th = Object.fromEntries(storiesOf(s).map((t) => [t.id, t]));
    assert.equal(th.main3.end, '第三章「無盡海」，完。');
    assert.ok(th.main3.steps.some((x) => /最後一趟/.test(x.label)));
    assert.ok(th.main3.steps.some((x) => /天河最後的水：你那一頁，洗掉了/.test(x.label)));
    assert.match(th.main4.end, /洗掉了。命簿上，你那一頁又是一片空白/);
    assert.ok(th.xuanwei, 'his own thread, once he has a name');
    assert.ok(!th.xuanwei.done);
    s.flags.sys_six_seen = true;
    s.flags.sys_seven_seen = true;
    s.sys.frags = Object.keys(FRAGMENTS);
    s.vars.xu.climb = s.day;
    answerHim(s, 'no');
    const X = storiesOf(s).find((t) => t.id === 'xuanwei');
    assert.ok(X.done);
    assert.equal(X.steps.length, X.of);
    assert.match(X.end, /他笑了一聲/);
  } finally {
    useMap('donghuang');
  }
  const t = fresh(7641);
  assert.ok(!storiesOf(t).some((x) => x.id === 'xuanwei'), 'no name yet, no thread');
});

test('史冊: 歸墟底, 墨的去處, 第九頁 — each as you come to it; 成就: the last trip down, 墨色的你, washed / kept / your own line, 「你恨我嗎」, the finger thrown', () => {
  const s = fresh(7650);
  const ids = () => new Set(annalsOf(s).have.map((a) => a.id));
  assert.ok(!['xu_bottom', 'ink_end', 'ninth'].some((id) => ids().has(id)));
  s.vars.xu = { down: s.day };
  assert.ok(ids().has('xu_bottom') && !ids().has('ink_end'));
  s.vars.xu.beat = s.day;
  assert.ok(ids().has('ink_end'));
  s.sys.frags = ['frag_xu'];
  assert.ok(ids().has('ninth'));
  assert.match(annalsOf(s).have.find((a) => a.id === 'ninth').text, /所以他等的，是一個快死的人/);
  const feat = (id) => FEATS.find((f) => f.id === id);
  for (const id of ['xu_last', 'ink_self', 'page_wash', 'page_keep', 'page_write', 'xu_whole', 'finger_xu']) assert.ok(feat(id), id);
  assert.ok(feat('xu_last').test(s) && feat('ink_self').test(s));
  assert.ok(!feat('page_wash').test(s));
  s.vars.page = { end: { how: 'write', who: 'self' } };
  assert.ok(feat('page_write').test(s) && !feat('page_keep').test(s) && !feat('page_wash').test(s));
  assert.ok(!feat('xu_whole').test(s));
  answerHim(s, 'silent');
  assert.ok(feat('xu_whole').test(s), 'he asked — however you answered');
  s.flags.finger_thrown = true;
  assert.ok(feat('finger_xu').test(s));
});

test('the sound: 墟底 its own (lower than the rim, the thread of water, a glint of silver); on the reef with 玄微 only the water; a chapter\'s ending its own tune', () => {
  const s = fresh(7660);
  s.tod = 10;
  s.player.loc = 'gx_xudi';
  let sc = soundScene(s, { screen: 'world' });
  assert.equal(sc.cue, 'xudi:day');
  assert.ok(cueFor('xudi:night'), 'its night plays its day');
  assert.ok(sc.beds.abyss > 0 && sc.beds.stream > 0 && sc.beds.shimmer > 0);
  assert.ok(!sc.beds.insects && !sc.beds.wind);
  // on the reef beside him, and when he asks: no music — the sea, and the water going down
  s.player.loc = 'gx_rim';
  for (const id of ['xu_reef', 'sys_whole']) {
    s.pending = { id, step: 'start' };
    sc = soundScene(s, { screen: 'world' });
    assert.equal(sc.cue, null, id);
    assert.ok(sc.beds.surf > 0 && sc.beds.abyss > 0);
  }
  s.pending = null;
  // the endings
  s.flags.chapter3_ending = true;
  assert.equal(soundScene(s, { screen: 'world' }).cue, 'ending3');
  delete s.flags.chapter3_ending;
  s.flags.chapter2_ending = true;
  assert.equal(soundScene(s, { screen: 'world' }).cue, 'ending');
  assert.ok(cueFor('ending') && cueFor('ending3'));
  // under the ending's last card: the card first
  s.pending = { id: 'xu_reef', step: 'start' };
  assert.notEqual(soundScene(s, { screen: 'world' }).cue, 'ending');
  // a fight with your own ink: an 二胡 over the drums (the director says so; music.js plays it)
  assert.equal(soundScene(fresh(7661), { screen: 'world' }).ink, false);
});
