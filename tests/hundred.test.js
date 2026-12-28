// (3.1) A hundred years on, and more: whoever has gone is spoken of as gone, and whatever sends you to somebody sends you to
// whoever is there now — the line at the top of the screen, the story page, what is said in the street, what comes up on the
// road (docs/3.1重抄做法.md 二, 十一: every event tried once in 三千二百年).
import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS, EVENT_LIST } from '../src/content/index.js';
import { STORIES, storiesOf } from '../src/content/stories.js';
import { nextGoal } from '../src/world/guide.js';
import { startEvent, choose, continueEvent, endRealFight, resolve } from '../src/core/events.js';
import { POI_BY_ID } from '../src/world/places.js';
import { useMap } from '../src/world/atlas.js';
import { happenings } from '../src/world/happenings.js';
import { fresh } from './helpers.js';
import { GONE_NAMES, nightOver, put, world } from './heirkit.js';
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
  while (happenings(s, 6).length) s.day += 7; // (a week with nothing else going on)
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
const MAY_NAME = {
  // remembered, or written somewhere
  sect_lin_visit: ['趙虎'], bc_mouth: ['孫掌櫃'], wc_board: ['王二'], ls_ge_read: ['孫掌櫃'], ls_star_read: 'all', lake_ge_grave: ['孫掌櫃', '孫長春'],
  zhai_inquire: ['岩伯'], xm_lost_merchant: [], ge_meet: ['孫長春'],
  // 拾骨人 is what they are all called there
  jl_arrive: ['拾骨人'], jl_ship: ['拾骨人'], ab_head: ['拾骨人'], hs_arrive: ['拾骨人'], hs_stall: ['拾骨人'],
  // on a day of their own (or a turn of one's own card), long before this
  zz_duel: 'all', night_boat: 'all', town_wanger_deathbed: 'all', yr_wanger_letter: 'all', yr_zhao: 'all', dengsou_name: 'all',
};
const text = (f) => (typeof f === 'function' ? String(f) : '');
const marksIn = (t) => [...t.matchAll(/(?:flag|f)\(s, '([^']+)'\)|flags\.(\w+)|flags\[?'(\w+)'/g)].map((m) => m[1] || m[2] || m[3]);

/** Everything ev could say in the world of s, over the marks it looks at: say(what is said, where). */
function everySay(ev, base, say, fixed = []) {
  const steps = ev.steps || { start: { text: ev.text, choices: ev.choices } };
  const all = new Set(marksIn(text(ev.cond)));
  const things = [...text(ev.cond).matchAll(/has\(s, '([^']+)'/g)].map((m) => m[1]);
  for (const st of Object.values(steps)) {
    for (const x of marksIn(text(st.text))) all.add(x);
    for (const c of st.choices || []) for (const x of marksIn(text(c.show) + text(c.text) + text(c.out?.text))) all.add(x);
  }
  const some = [...all].slice(0, 9);
  for (let k = 0; k < 1 << some.length; k++) {
    const s = { ...base, flags: { ...base.flags }, player: { ...base.player, items: { ...base.player.items } }, vars: { ...base.vars, kills: { ...base.vars.kills } } };
    for (const x of [...all].slice(9)) s.flags[x] = true;
    some.forEach((x, i) => { s.flags[x] = !!(k >> i & 1); });
    for (const x of fixed) s.flags[x] = base.flags[x];
    for (const it of things) s.player.items[it] = 5;
    if (ev.cond && !ev.cond(s)) continue;
    const n = ev.npc ? s.npcs[ev.npc] : null;
    if (ev.npc && !n?.alive) return false;
    const ctx = { data: {}, npcId: ev.npc, npc: n };
    const tell = (t, where) => { const x = resolve(t, s, ctx); if (typeof x === 'string') say(x, where); };
    for (const [id, st] of Object.entries(steps)) {
      tell(st.text, id);
      (st.choices || []).forEach((c, i) => {
        if (c.show && !c.show(s, ctx)) return;
        tell(c.text, `${id}.${i}`);
        for (const o of [c.out, c.ok, c.fail]) if (o?.text) tell(o.text, `${id}.${i}`);
      });
    }
  }
  return true;
}
/** (cards that cannot be read without what they were called up with) */
const NEEDS_DATA = new Set(['night_rise', 'night_watch', 'hs_stall', 'pg_match_break', 'lv_letter', 'lv_night', 'lv_grave', 'lv_years']);

test('every event, two hundred years on: whoever has gone is not there to speak, nor spoken of as if they were', () => {
  const base = world();
  const wrong = [];
  for (const ev of EVENT_LIST) {
    if (/^(hv|lv)_/.test(ev.id) || NEEDS_DATA.has(ev.id) || MAY_NAME[ev.id] === 'all') continue;
    everySay(ev, base, (x, where) => {
      const names = goneIn(x, MAY_NAME[ev.id] || []);
      if (names.length) wrong.push(`${ev.id} ${where}: ${names.join('、')} — ${x.slice(Math.max(0, x.indexOf(names[0]) - 20), x.indexOf(names[0]) + 24).replace(/\n/g, ' ')}`);
      if (/undefined|NaN|\[object/.test(x)) wrong.push(`${ev.id} ${where}: ${x.slice(0, 60)}`);
    });
  }
  assert.deepEqual([...new Set(wrong)], []);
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
