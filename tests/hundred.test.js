// (3.1) A hundred years on, and more: whoever has gone is spoken of as gone, and whatever sends you to somebody sends you to
// whoever is there now — the line at the top of the screen, the story page, what is said in the street, what comes up on the
// road (docs/3.1重抄做法.md 二, 十一: every event tried once in 三千二百年).
import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS, EVENT_LIST } from '../src/content/index.js';
import { STORIES, storiesOf } from '../src/content/stories.js';
import { nextGoal } from '../src/world/guide.js';
import { copyGoal } from '../src/world/beats4.js';
import { startEvent, choose, continueEvent, endRealFight, resolve } from '../src/core/events.js';
import { POI_BY_ID } from '../src/world/places.js';
import { useMap } from '../src/world/atlas.js';
import { happenings } from '../src/world/happenings.js';
import { LIVES } from '../src/world/lives.js';
import { NAMED, PAST } from '../src/world/npcs.js';
import { bioOf, whoNow } from '../src/world/heirs.js';
import { ambientRumor } from '../src/world/rumors.js';
import { ANNALS } from '../src/content/annals.js';
import { chapter3Fates } from '../src/world/ending.js';
import { onwardDay } from '../src/world/onward.js';
import fs from 'node:fs';
import { NODES, descOf } from '../src/world/map.js';
import { fresh } from './helpers.js';
import { ALL, GONE_NAMES, NEEDS_DATA, SETTLED, everySay, late, nightOver, put, world } from './heirkit.js';
import { dayAt } from '../src/core/calendar.js';

const goneIn = (t, allowed = []) => GONE_NAMES.filter((n) => t.includes(n) && !allowed.includes(n));
const visited = (s, id) => Object.assign((s.nodes[id] ||= {}), { known: true, visited: true });

// ── the line at the top ──

/** [the land, what stands (flags; kill:…, item:…, been:…), the goal, whose place it is (null: nobody's), what may be named] */
const GOALS = [
  ['wuhai', 'been:wangchao chaoniang_met', 'wh:deng', 'h_ta'],
  ['guixu', 'been:jingluo', 'gx:shigu', 'h_mao', ['拾骨人']],
  ['guixu', 'been:jingluo shigu_met shigu_haishi', 'gx:haishi', null, ['拾骨人']],
  ['nanling', 'kill:gu_mother gu_nest_burned', 'nl:elder', 'h_zhai'],
  ['nanling', 'kill:gu_mother gu_nest_burned gu_cleared', 'nl:luo', 'h_gu'],
  ['nanling', 'gu_task', 'nl:ask', 'h_gu'],
  ['nanling', 'a_shui_lost', 'nl:shui', null],
  ['nanling', 'a_shui_lost a_shui_bones', 'nl:home', 'h_lie'],
  ['nanling', 'a_shui_lost a_shui_found', 'nl:shan', 'h_lie'],
  ['nanling', 'item:han_pack', 'nl:pack', 'h_ling', ['韓三']],
  ['nanling', 'zhai_met', 'nl:well', 'h_zhai'],
  ['ximo', 'kang_asked', 'xm:vulture', null],
  ['ximo', 'kang_asked vulture_done', 'xm:kang', 'h_tuo'],
  ['ximo', 'shatuo_task', 'xm:kuchan', null, ['了空']],
  ['ximo', 'shatuo_task kill:kuchan shatuo_rest', 'xm:liao', 'h_deng', ['了空']],
  ['ximo', 'been:yuequan', 'xm:caravan', 'h_tuo'],
  ['beiyuan', 'kill:silk_queen cocoons_cut', 'by:huo', 'h_bao'],
  ['beiyuan', 'mine_asked', 'by:deep', null],
  ['beiyuan', 'kun_seen bingsou_met', 'by:bingsou', 'h_ming'],
  ['beiyuan', 'bingsou_met', 'by:kun', null],
  ['beiyuan', 'item:alan_knife', 'by:alan', 'h_lang'],
  ['beiyuan', 'alan_asked', 'by:remains', null, ['阿蘭']],
  ['beiyuan', 'been:hantie_fort', 'by:fort', 'h_bao'],
  ['beiyuan', 'been:bailang_camp', 'by:camp', 'h_lang'],
  ['beiyuan', 'been:beiming', 'by:hut', 'h_ming'],
  ['donghuang', 'item:ge_invite', 'sun_invite', 'h_chun', ['孫掌櫃']],
  ['donghuang', 'laoqin_promise', 'xm:beacon', null],
];

function stand(s, map, things) {
  s.world.map = map;
  useMap(map);
  while (happenings(s, 6).length || copyGoal(s)) s.day += 7; // (a week with nothing else going on)
  for (const t of things.split(' ')) {
    const [k, v] = t.split(':');
    if (!v) s.flags[k] = true;
    else if (k === 'kill') (s.vars.kills ||= {})[v] = 1;
    else if (k === 'item') s.player.items[v] = 1;
    else visited(s, v);
  }
}

test('the line at the top sends you to whoever is there now', () => {
  for (const [map, things, key, who, allowed = []] of GOALS) {
    const s = world();
    s.vars.end = { how: 'wash', day: 100 };
    s.flags.finger_done = s.flags.wuhai_crossed = s.flags.zhongzhou_crossed = true;
    stand(s, map, things);
    const g = nextGoal(s);
    assert.equal(g?.key, key, `${map}, ${things}: ${JSON.stringify(g)}`);
    const t = `${g.text} ${g.why}`;
    if (who) assert.ok(t.includes(s.npcs[who].name), `${key} says who: ${t}`);
    assert.deepEqual(goneIn(t, allowed), [], `${key} speaks of nobody as if they were there: ${t}`);
    assert.doesNotMatch(t, /undefined|null|三年前|一個多月前/, key);
  }
  useMap('donghuang');
});

test('and as it always was while they are all there', () => {
  const by = { 'nl:elder': '岩伯', 'nl:luo': '阿蘿', 'nl:ask': '阿蘿', 'nl:shan': '阿山', 'nl:pack': '韓三', 'xm:kang': '康駝頭', 'xm:liao': '了空', 'by:huo': '霍堡主', 'by:bingsou': '冰叟', 'by:alan': '阿蘭', 'wh:deng': '燈叟', 'gx:shigu': '拾骨人', sun_invite: '孫掌櫃', 'xm:beacon': '老秦', 'nl:shui': '阿山' };
  for (const [map, things, key] of GOALS) {
    if (!by[key]) continue;
    const s = fresh(5);
    s.day = 900;
    s.player.realm = 1;
    s.flags.chapter1_done = s.flags.opening_done = true;
    stand(s, map, things);
    const g = nextGoal(s);
    if (g?.key !== key) continue; // (東荒 has other things for you in those years)
    assert.ok(`${g.text} ${g.why}`.includes(by[key]), `${key}: ${g.text} ${g.why}`);
  }
  useMap('donghuang');
});

test('nobody is looked for who cannot be found: 燈叟, once whoever keeps the lamp has been met; his word on the ink; 顧遠', () => {
  const s = world();
  stand(s, 'wuhai', 'been:wangchao chaoniang_met page_first finger_done wuhai_crossed');
  s.vars.end = { how: 'keep', day: 100 };
  s.npcs.h_ta.met = true;
  const g = nextGoal(s);
  assert.notEqual(g?.key, 'wh:deng');
  assert.notEqual(g?.key, 'wh:ink');
  const t = world();
  stand(t, 'beiyuan', 'mine_cleared guyuan_met');
  assert.notEqual(nextGoal(t)?.key, 'by:guyuan');
  useMap('donghuang');
});

// ── the story page ──

test('the story page: what you might do now is with whoever is there now', () => {
  const flagsIn = (f) => [...String(f).matchAll(/flags\.(\w+)|f\('(\w+)'\)/g)].map((m) => m[1] || m[2]);
  // (孫掌櫃's letter is still his, whoever opens it)
  // (… and 臨江城's teller of tales is told of 錢半仙)
  const allowed = { zz_baicao: ['孫掌櫃'], zz_tales: ['錢半仙'] };
  let looked = 0;
  for (const t of STORIES) {
    const fl = [...new Set([...flagsIn(t.next), ...flagsIn(t.end), ...flagsIn(t.start)])].slice(0, 9);
    for (let k = 0; k < 1 << fl.length; k++) {
      const s = world();
      if (k % 2) s.player.items.han_pack = s.player.items.ge_invite = 1;
      fl.forEach((x, i) => { if (k >> i & 1) s.flags[x] = true; });
      const page = storiesOf(s).find((x) => x.id === t.id);
      if (!page?.next) continue;
      looked++;
      assert.deepEqual(goneIn(page.next, allowed[t.id] || []), [], `${t.id}: ${page.next}`);
    }
  }
  assert.ok(looked > 60, `${looked}`);
});

// ── 阿水, whom nobody ever fetched ──

test('the white hollow, once 阿山 has gone: nobody to save any more, somebody to bring home', () => {
  const s = world(200, { gen: 1 });
  s.flags.a_shui_lost = true;
  assert.ok(!EVENTS.zl_a_shui.cond(s), 'not alive in there after two hundred years');
  const late = EVENTS.zl_a_shui_late;
  assert.ok(late?.cond(s));
  assert.equal(late.poi, 'web_hollow');
  assert.ok(POI_BY_ID.web_hollow.show(s), 'it is still there to be found');
  startEvent(s, 'zl_a_shui_late');
  assert.match(s.pending.text, /白絲/);
  choose(s, 0);
  if (s.rtFight) endRealFight(s, 'won');
  assert.ok(s.flags.a_shui_bones && !s.flags.a_shui_found);
  assert.match(s.pending.result?.text || s.pending.text, /笛/);
  assert.ok(!late.cond(s), 'once');
  assert.ok(!POI_BY_ID.web_hollow.show(s));
  // (as long as 阿山 lives there is his brother to save, as ever)
  const t = fresh(4);
  t.flags.a_shui_lost = true;
  assert.ok(EVENTS.zl_a_shui.cond(t) && !late.cond(t) && POI_BY_ID.web_hollow.show(t));
  // the story page tells it as it went
  const page = storiesOf(s).find((x) => x.id === 'nl_shui');
  assert.match(page.next, new RegExp(s.npcs.h_lie.name));
  s.flags.a_shui_home = true;
  assert.ok(storiesOf(s).find((x) => x.id === 'nl_shui').end);
});


// ── every event, tried once ──

/** Those that may name somebody who has gone: a memory, a page read, a trade that goes by the name; or only on a day of their own. */
/** What must never be read on a card: a number that is none, a thing for its name, the code itself. */
const NOT_WORDS = /undefined|NaN|\[object|=>|\$\{/;

const MAY_NAME = {
  temple_legacy: ['松鶴'], // (whose book it was)
  // remembered, or written somewhere
  sect_lin_visit: ['趙虎'], bc_mouth: ['孫掌櫃'], wc_board: ['王二'], ls_ge_read: ['孫掌櫃'], ls_star_read: 'all', lake_ge_grave: ['孫掌櫃', '孫長春'],
  zhai_inquire: ['岩伯'], xm_lost_merchant: [], ge_meet: ['孫長春'],
  // 拾骨人 is what they are all called there
  jl_arrive: ['拾骨人'], jl_ship: ['拾骨人'], ab_head: ['拾骨人'], hs_arrive: ['拾骨人'], hs_stall: ['拾骨人'],
  // whose name to write on a lantern: of those who have gone
  jz_again: 'all',
  // whose furnace it was
  dao_sun: ['孫掌櫃'],
  // on a day of their own (or a turn of one's own card), long before this
  zz_duel: 'all', night_boat: 'all', town_wanger_deathbed: 'all', yr_wanger_letter: 'all', yr_zhao: 'all', dengsou_name: 'all',
};

test('every event, two hundred years on: whoever has gone is not there to speak, nor spoken of as if they were', () => {
  const base = world();
  const wrong = [];
  for (const ev of EVENT_LIST) {
    if (/^(hv|lv)_/.test(ev.id) || NEEDS_DATA.has(ev.id) || MAY_NAME[ev.id] === 'all') continue;
    everySay(ev, base, (x, where) => {
      const names = goneIn(x, MAY_NAME[ev.id] || []);
      if (names.length) wrong.push(`${ev.id} ${where}: ${names.join('、')} — ${x.slice(Math.max(0, x.indexOf(names[0]) - 20), x.indexOf(names[0]) + 24).replace(/\n/g, ' ')}`);
      if (NOT_WORDS.test(x)) wrong.push(`${ev.id} ${where}: ${x.slice(0, 60)}`);
    }, SETTLED);
  }
  assert.deepEqual([...new Set(wrong)], []);
});

test('every event, whatever became of the finger: words, and nothing of how they were come by', () => {
  const wrong = new Set();
  for (const f of [['finger_destroyed'], ['finger_sealed', 'qintian_disbanded'], ['finger_taken'], ['finger_taken', 'finger_thrown'], ['finger_court']]) {
    const base = nightOver(late(12));
    for (const k of f) base.flags[k] = true;
    for (const ev of EVENT_LIST) {
      if (NEEDS_DATA.has(ev.id)) continue;
      everySay(ev, base, (x, where) => {
        if (typeof x !== 'string' || NOT_WORDS.test(x)) wrong.add(`${ev.id} ${where} (${f}): ${String(x).slice(0, 60)}`);
      }, SETTLED);
    }
  }
  assert.deepEqual([...wrong], []);
});

// ── what is over is over ──

const OVER = /等池子滿了|這一頁就撕下去|名單上的人，你想好了嗎|誰撤，誰躲|別站在東荒|別待在東荒|這兩年都在囤|那一夜，到底會發生什麼|整頁劃掉|你那一夜，在哪裡|七月十五，血月/;

test('the night of the blood moon gone by: nobody speaks of it as still to come', () => {
  for (const base of [nightOver(Object.assign(fresh(31), { day: dayAt(11, 3) })), world()]) {
    Object.assign(base.flags, { zhongzhou_crossed: true, chapter1_done: true, opening_done: true });
    base.npcs.su_qingyao.loc = 'qintianjian';
    const wrong = [];
    for (const ev of EVENT_LIST) {
      if (/^(hv|lv|night|sn)_/.test(ev.id) || NEEDS_DATA.has(ev.id) || (ev.trigger === 'scheduled' && !ev.npc)) continue;
      everySay(ev, base, (x, where) => { if (OVER.test(x)) wrong.push(`${ev.id} ${where}: ${x.match(OVER)[0]}`); }, ['blood_night_done']);
    }
    assert.deepEqual([...new Set(wrong)], []);
    // …nor does the line at the top send you to what was for before it
    for (const things of ['su_token zhongzhou_crossed', 'ty_roster zhongzhou_crossed', 'ty_roster sg_met zhongzhou_crossed']) {
      for (const map of ['zhongzhou', 'tianyan']) {
        const s = structuredClone(base);
        stand(s, map, things);
        const goal = nextGoal(s);
        assert.ok(!['zz:capital', 'ty:su', 'ty:roster', 'zz:boat'].includes(goal?.key), `${map} ${things}: ${goal?.key}`);
      }
    }
  }
});

// ── 臨江城's board ──

const boardAt = (year, change = null) => {
  const s = year < 53 ? nightOver(Object.assign(fresh(31), { day: dayAt(year, 5) })) : world(year);
  Object.assign(s.flags, { chapter1_done: true, zhongzhou_crossed: true, opening_done: true });
  change?.(s);
  startEvent(s, 'lj_board');
  return s;
};
const rowOf = (s, rank) => s.pending.text.split('\n').find((l) => l.startsWith(`第${rank}名`)) || '';

test("臨江城's board a hundred years on: the same houses at the same places, other names; two hundred years on, the first ones again", () => {
  const tenth = {};
  for (const [year, hundredth, fiftieth] of [[12, '石敢當', '南宮燕'], [60, '石不讓', '南宮鴻'], [110, '石肯接', '南宮鷺'], [170, '石還在', '南宮鳶'], [201, '石敢當', '南宮燕']]) {
    const s = boardAt(year);
    assert.match(rowOf(s, '一百'), new RegExp(`${hundredth}（散修）`), `${year}`);
    assert.match(rowOf(s, '五十'), new RegExp(`${fiftieth}（南宮家）`), `${year}`);
    // the one who takes you on up there is the one on the board
    s.player.realm = 4;
    choose(s, 0);
    continueEvent(s);
    const names = s.pending.choices.map((c) => c.text);
    assert.ok(names.includes(`第一百名：${hundredth}。`), `${year}: ${names}`);
    const f = EVENTS.lj_board.steps.duel.choices[s.pending.choices[0].i].fight;
    assert.equal((typeof f === 'function' ? f({}, s) : f).foes[0][2].name, hundredth);
    s.flags.bang_100 = s.flags.bang_50 = true;
    const c = EVENTS.lj_board.steps.duel.choices.find((x) => x.show?.(s) && /^第十名/.test(resolve(x.text, s)));
    tenth[year] = resolve(c.text, s);
  }
  assert.equal(tenth[12], '第十名：慕容長風。');
  assert.equal(tenth[201], tenth[12]);
  assert.equal(new Set(Object.values(tenth)).size, 4);
});

test('the sixty-seventh: 謝玄朗, and still 謝玄朗; the one after him struck the line out; 葉孤寒 gone, somebody else is first', () => {
  assert.equal(rowOf(boardAt(12), '六十七'), '第六十七名：謝玄朗（天劍宗外門・謝家）');
  const alive67 = boardAt(150, (s) => { Object.assign(s.npcs.xie_xuanlang, { alive: true }); delete s.npcs.h_xie; });
  assert.match(rowOf(alive67, '六十七'), /謝玄朗（謝家）——一百五十年了，還是第六十七。/);
  const after = boardAt(200, (s) => { delete s.npcs.h_xie; put(s, 'h_xie', 1); });
  assert.match(rowOf(after, '六十七'), /劃/);
  assert.ok(!rowOf(after, '六十七').includes('謝玄朗'));
  assert.match(rowOf(boardAt(12), '一'), /葉孤寒（天劍宗劍子）/);
  assert.match(rowOf(boardAt(110), '一'), /葉孤寒（天劍宗掌劍人）/);
  assert.ok(!boardAt(12, (s) => { s.npcs.ye_guhan.alive = false; }).pending.text.includes('葉孤寒'));
  // 欽天監 gone (the finger sealed): nobody sits under it, and it goes on changing
  const sealed = boardAt(110, (s) => Object.assign(s.flags, { finger_done: true, finger_sealed: true, qintian_disbanded: true })).pending.text;
  assert.ok(!/榜下坐著/.test(sealed), sealed);
  assert.match(sealed, /自己/);
});

// ── how long ago ──

/** [the event, step, choice (null: the step's own words), as it was told in the first years, as it is told in 三千二百一十二] */
const AGO = [
  ['shrine_visit', 'start', 0, '三百年前，這裡還沒有鎮子', '五百年前，這裡還沒有鎮子', 'hu_sanniang'],
  ['lm_hanyi', 'start', 0, '四十年前，我來這裡結嬰', '兩百四十年前，我來這裡結嬰', 'han_yi'],
  ['xiaoqi_talk', 'start', /胳膊/, '四十年前，雲夢大澤', '兩百四十年前，雲夢大澤', 'xiao_qi'],
  ['chaoniang_talk', 'start', /為什麼叫潮娘/, '在海上待了四十年', '在海上待了兩百四十年', 'chao_niang'],
  ['ge_meet', 'start', 0, '五十年前，他說要去東荒', '兩百五十年前，他說要去東荒', 'ge_yunheng'],
  ['zz_inq_docks', 'start', null, '三百年沒人見過', '五百年沒人見過'],
  ['sect_founding_stele', 'start', /./, '兩百五十年前', '四百五十年前'],
];
test('how long ago it was goes by the day you hear it', () => {
  for (const [id, step, which, then, now, npcId] of AGO) {
    const ev = EVENTS[id];
    const st = (ev.steps || { start: ev })[step];
    const said = (s) => {
      if (which === null) return resolve(st.text, s, {});
      const cs = typeof which === 'number' ? [st.choices[which]] : st.choices.filter((c) => which.test(resolve(c.text, s, {})));
      return cs.map((c) => resolve((c.ok || c.out)?.text || '', s, {})).join('|') + resolve(st.text, s, {});
    };
    const early = Object.assign(fresh(31), { day: 450 });
    assert.ok(said(early).includes(then), `${id}: ${said(early).slice(0, 200)}`);
    const late200 = world();
    late200.flags.ge_met = false;
    assert.ok(said(late200).includes(now), `${id}: ${said(late200).slice(0, 200)}`);
    if (npcId) assert.ok(late200.npcs[npcId].alive, npcId);
  }
});

/** (the year of a battle, a tree or a tale; how long somebody has to live yet) */
const SAME_YET = /三千年/;
test('those who go late: as long as they are there, what they tell of long ago lies further back each year', () => {
  const N = /(?<!幾)[兩一二三四五六七八九十百千]+多?年(?:前|了|來|沒)/g;
  const said = (id, year) => {
    const s = late(year);
    const out = {};
    for (const ev of EVENT_LIST) if (ev.npc === id && !ev.id.startsWith('lv_') && !NEEDS_DATA.has(ev.id)) everySay(ev, s, (x, where) => { for (const m of x.matchAll(N)) (out[`${ev.id} ${where}`] ||= new Set()).add(m[0]); });
    return out;
  };
  const wrong = [];
  for (const id of ALL.filter((x) => x !== 'a_tu')) {
    const then = said(id, 1);
    const now = said(id, LIVES[id].year - 3012 - 1);
    for (const k of Object.keys(now)) for (const m of now[k]) if (then[k]?.has(m) && !SAME_YET.test(m)) wrong.push(`${k}: ${m}`);
  }
  assert.deepEqual(wrong, []);
});

/** [the event, the choice, as told in 三千零一十三, the last year it can be told, and then] */
const STILL_THERE = [
  ['bm_bingsou', /釣了多少年/, '「七十年？八十年？」', 3064, '「一百二十年？一百三十年？」'],
  ['xm_laoqin', 0, '四十年前就撤了關', 3065, '九十年前就撤了關'],
  ['zhai_elder', /怎麼封住/, '那年我四十四', 3067, '那年我四十四'],
  ['xm_songfuzi', 0, '抄了三十年', 3068, '抄了九十年'],
  ['xm_liaokong', 0, '「六十年前，我是沙陀寺的小沙彌，九歲', 3070, '「一百二十年前，我是沙陀寺的小沙彌，九歲'],
  ['xm_yueniang', 0, '「十年前，我男人', 3073, '「七十年前，我男人'],
  ['ht_master', /怎麼來的/, '「六十年前，這裡是邊軍的一個哨所', 3075, '「一百二十年前，這裡是邊軍的一個哨所'],
  ['town_pharmacy', /發生了什麼事/, '三十年前，我煉氣二層', 3079, '一百年前，我煉氣二層'],
  ['temple_lesson', /年輕時/, '「六十年前，」他說', 3115, '「一百六十年前，」他說'],
  ['bl_alan', /這張弓/, '「三年前，他追一頭白狼王', 3112, '「一百年前，他追一頭白狼王'],
  ['shigu_talk', /怎麼稱呼/, '「十年前，上官家頭一回往鯨落派船', 3168, '「一百七十年前，上官家頭一回往鯨落派船'],
];
test('and these are their words', () => {
  for (const [id, which, then, last, now] of STILL_THERE) {
    const said = (year) => {
      const s = late(year - 3012);
      const ev = EVENTS[id];
      const ctx = { npcId: ev.npc, npc: s.npcs[ev.npc] };
      const c = typeof which === 'number' ? ev.choices[which] : ev.choices.find((x) => which.test(resolve(x.text, s, ctx)));
      assert.ok(c, `${id} ${which} in ${year}`);
      return resolve((c.ok || c.out).text, s, ctx);
    };
    assert.ok(said(3013).includes(then), `${id}: ${said(3013)}`);
    assert.ok(said(last).includes(now), `${id}: ${said(last)}`);
  }
});

test('阿蘭: a girl of eighteen or nineteen by the fire; and in forty years, and in ninety, she is as old as she is', () => {
  const seen = (year) => resolve(EVENTS.bl_alan.text, late(year), {});
  assert.match(seen(1), /^一個十八九歲的姑娘坐在營火邊削箭桿/);
  for (const y of [15, 45, 95]) assert.doesNotMatch(seen(y), /姑娘/, `${3012 + y}`);
  assert.equal(new Set([1, 15, 45, 95].map(seen)).size, 4);
  assert.match(seen(95), /一雙眼睛又黑又亮/);
});

test('the 人物 page: how long ago it was goes by the day there, too — who they are, and what you know of them', () => {
  const N = /[兩一二三四五六七八九十百千]+多?年(?:前|了|來)|等了[兩一二三四五六七八九十百千]+多?年|來了[兩一二三四五六七八九十百千]+多?年/g;
  const wrong = [];
  for (const id of Object.keys(NAMED)) {
    const last = LIVES[id] ? LIVES[id].year - 3012 - 1 : 200;
    const said = (year) => {
      const s = late(year);
      // (what somebody said, one day, stays said)
      return [bioOf(s.npcs[id], s), ...(PAST[id] || []).map(([, line]) => resolve(line, s))].join('\n').replace(/「[^」]*」/g, '').match(N) || [];
    };
    if (id === 'a_tu') continue;
    const then = said(1);
    for (const m of said(last)) if (then.includes(m) && !SAME_YET.test(m)) wrong.push(`${id}: ${m}`);
  }
  assert.deepEqual(wrong, []);
});

test('what a place is, on its card: words, by the day where they go by the day', () => {
  for (const year of [0, 200]) {
    const s = late(year);
    for (const id of Object.keys(NODES)) {
      const d = descOf(s, id);
      assert.equal(typeof d, 'string', id);
      assert.ok(d.length > 5 && !/=>|undefined|\$\{/.test(d), `${id}: ${d.slice(0, 40)}`);
    }
  }
  assert.match(descOf(late(0), 'houmen'), /下了八百年的棋/);
  assert.match(descOf(late(200), 'houmen'), /下了一千年的棋/);
  // …and it is asked for in no other way (the page once showed how it was worked out)
  const app = fs.readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');
  assert.ok(!/NODES\[[^\]]+\]\??\.desc|\bn\.desc\b/.test(app));
});

test('the papers in the river: since July of the year it was', () => {
  const said = (y, m) => resolve(EVENTS.jk_paper.text, Object.assign(nightOver(late(0)), { day: dayAt(y, m) }), {});
  for (const [y, m, words] of [[10, 9, '今年七月'], [11, 3, '去年七月'], [12, 3, '前年七月'], [60, 3, '那一年七月']]) assert.ok(said(y, m).includes(words), said(y, m));
});

test('sweeping the yard: 松鶴 is glad of it, or whoever has the temple after him — and if nobody has it, nobody', () => {
  const swept = (s) => {
    startEvent(s, 'temple_chores');
    choose(s, 0);
    s.pending = null;
    return s;
  };
  const a = swept(late(1));
  assert.equal(a.npcs.song_he.favor, 22);
  const b = world(200);
  const n = whoNow(b, 'song_he');
  const [was, his] = [n.favor, b.npcs.song_he.favor];
  swept(b);
  assert.equal(whoNow(b, 'song_he').favor, was + 2, n.name);
  assert.equal(b.npcs.song_he.favor, his, 'he is not there to be glad');
  const c = late(20);
  Object.assign(c.npcs.song_he, { alive: false, diedDay: c.day - 900 });
  const [d] = [c.npcs.song_he.favor];
  swept(c);
  assert.equal(c.npcs.song_he.favor, d);
});

test("松鶴's book, come for late: dust, and 「你來晚了」 — but once somebody sweeps there, it is they who have kept it", () => {
  const open = (s) => {
    s.flags.songhe_legacy = true;
    s.flags.legacy_taken = false;
    assert.ok(EVENTS.temple_legacy.cond(s));
    startEvent(s, 'temple_legacy');
    return s.pending;
  };
  const a = late(20);
  Object.assign(a.npcs.song_he, { alive: false, diedDay: a.day - 900 });
  const dust = open(a);
  assert.match(dust.text, /積滿了落葉[^]*你來晚了/);
  const b = world(200);
  const n = whoNow(b, 'song_he');
  const kept = open(b);
  assert.ok(!/積滿了落葉/.test(kept.text), kept.text);
  assert.ok(kept.text.includes(n.name), kept.text);
  assert.match(kept.text, /手札/);
  choose(b, 0);
  assert.equal(b.player.items.book_songhe, 1);
  assert.ok(b.flags.legacy_taken);
  assert.ok(!/關好觀門/.test(b.pending.result.text), b.pending.result.text);
});

test('the old scholar who has been copying steles for thirty years: talked about while he does', () => {
  const heard = (s) => {
    const out = [];
    for (let i = 0; i < 1200; i++) { s.rumors = []; ambientRumor(s); out.push(...s.rumors.map((r) => r.text)); }
    return out.filter((t) => t.includes('老書生'));
  };
  const a = late(1);
  assert.ok(heard(a).length > 0, 'in the first years he is spoken of');
  assert.ok(heard(late(50)).every((t) => t.includes('八十年')), 'and for as long as he has been at it');
  assert.equal(heard(world(200)).length, 0, 'and not when he has gone');
});

/** (a story that has not begun has nobody in it yet) */
const ifAny = (say) => {
  try {
    return say();
  } catch {
    return null;
  }
};

test('見聞: how long ago it was goes by the day in the annals and the stories as well', () => {
  const N = /(?<!幾)[兩一二三四五六七八九十百千]+多?年前|等了他[兩一二三四五六七八九十百千]+年/g;
  const said = (year) => {
    const s = year < 60 ? late(year) : world(year);
    for (const k of ['dengsou_name_read', 'yn_wait']) s.flags[k] = true;
    const out = {};
    for (const a of ANNALS) out[`annals ${a.id}`] = String(resolve(a.text, s));
    for (const t of STORIES) out[`story ${t.id}`] = [...(typeof t.steps === 'function' ? t.steps(s) : t.steps).map(([label]) => (typeof label === 'function' ? ifAny(() => label(s)) : label)), ifAny(() => t.end(s)), ifAny(() => t.next(s))].filter(Boolean).join('\n');
    return Object.fromEntries(Object.entries(out).map(([k, t]) => [k, t.replace(/「[^」]*」/g, '').match(N) || []]));
  };
  const [then, now] = [said(1), said(200)];
  const wrong = [];
  for (const k of Object.keys(now)) for (const m of now[k]) if (then[k]?.includes(m) && !SAME_YET.test(m) && !/等了他五十年/.test(m)) wrong.push(`${k}: ${m}`);
  assert.deepEqual(wrong, []);
});

test('the third chapter told two hundred years late: those who have gone are said to have gone', () => {
  const s = world(200, { met: true });
  for (const id of ['deng_sou', 'shangguan_jin', 'wang_er', 'lin_chen', 'su_qingyao', 'ye_guhan', 'xiao_qi', 'chao_niang', 'wei_changgeng', 'qian_banxian', 'zhao_hu']) s.npcs[id].met = true;
  s.vars.atu = { met: 1, gift: 'disciple' };
  put(s, 'a_tu', 1);
  s.npcs.a_tu.alive = false;
  for (const id of ['deng_sou', 'shangguan_jin']) s.npcs[id].diedDay = dayAt(LIVES[id].year - 3012, LIVES[id].month);
  const told = Object.fromEntries(chapter3Fates(s));
  assert.match(told.燈叟, /五百二十歲，走了/);
  assert.match(told.上官瑾, /兩百二十歲，走了/);
  assert.match(told.王二一家, /阿土，叫過你師父/);
  assert.doesNotMatch(told.蕭七, /走了/, 'he is still there');
  s.flags.dengsou_name_read = true;
  assert.match(Object.fromEntries(chapter3Fates(s)).燈叟, /走了[^]*有人這麼叫過他/);
  const early = late(30);
  for (const id of ['deng_sou', 'shangguan_jin']) early.npcs[id].met = true;
  const then = Object.fromEntries(chapter3Fates(early));
  assert.match(then.燈叟, /還在燈塔底下/);
  assert.match(then.上官瑾, /當家/);
});

test('the teahouse, once it is hers: she sits behind the story table; and the book 錢半仙 left you, she has kept', () => {
  const at = (s) => resolve(POI_BY_ID.teahouse_market.text, s);
  assert.equal(at(late(1)), '茶樓裡坐滿了人。');
  const now = world(200);
  onwardDay(now);
  assert.match(at(now), /說書的桌子後頭/);
  const open = (s) => {
    s.flags.banxian_gone = true;
    startEvent(s, 'yr_banxian_book');
    return s.pending.text;
  };
  const a = late(30);
  assert.match(open(a), /夥計認出了你/);
  const b = world(200);
  onwardDay(b);
  assert.ok(b.flags.su_home);
  const t = open(b);
  assert.match(t, /蘇清瑤/);
  assert.doesNotMatch(t, /夥計認出了你|年輕，嗓門大/);
  choose(b, 0);
  continueEvent(b);
  choose(b, 0);
  assert.equal(b.player.items.banxian_book, 1);
  assert.doesNotMatch(b.pending.result.text, /年輕的說書人/);
});
