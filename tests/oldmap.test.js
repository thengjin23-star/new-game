// (3.1) The old map a hundred years on (docs/3.1重抄做法.md 二): whose name is over the gate, who ladles out the bean curd, who
// sits on the 陳 family's stone, what is said in the street; and where those who live on have got to by then.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hasProp } from '../src/art/sprites.js';
import { readFileSync } from 'node:fs';
import { EVENTS, EVENT_LIST } from '../src/content/index.js';
import { startEvent, choose, continueEvent } from '../src/core/events.js';
import { POI_BY_ID } from '../src/world/places.js';
import { poiSprite } from '../src/world/explore.js';
import { stallKeeper, linGate, shenGate, chenOf } from '../src/world/houses.js';
import { EXTRAS, extraNow, folkLines, callLines } from '../src/world/people.js';
import { onwardDay } from '../src/world/onward.js';
import { NAMED } from '../src/world/npcs.js';
import { LIVES } from '../src/world/lives.js';
import { runArcs, recurring } from '../src/world/arcs.js';
import { dayAt } from '../src/core/calendar.js';
import { fresh } from './helpers.js';
import { GONE_NAMES, NEEDS_DATA, SETTLED, everySay, late, nightOver, world } from './heirkit.js';

const at = (year, change = null) => {
  const s = year < 53 ? fresh(31) : world(year);
  s.day = dayAt(year, 5);
  change?.(s);
  return s;
};
const wordsOf = (s, id) => {
  const p = POI_BY_ID[id];
  return `${p.rename?.(s) || p.name}｜${typeof p.text === 'function' ? p.text(s) : p.text || ''}`;
};
const goneIn = (t, allowed = []) => GONE_NAMES.filter((n) => t.includes(n) && !allowed.includes(n));

// ── the gates ──

test('the two big gates of 青石鎮: 林 and 沈, from 3090 陸 and 顧, from 3190 林 and 沈 again', () => {
  for (const [y, lin, shen] of [[1, '林', '沈'], [77, '林', '沈'], [79, '陸', '顧'], [177, '陸', '顧'], [179, '林', '沈'], [279, '陸', '顧']]) {
    const s = at(y);
    assert.equal(linGate(s), lin, `${y}`);
    assert.equal(shenGate(s), shen, `${y}`);
    // (the sentence stands as it stood; only the name in it is another)
    assert.ok(wordsOf(s, 'lin_gate').startsWith(`${lin}家大門｜${lin}家的朱漆大門緊閉著，門前的石獅子缺了一隻耳朵。`), wordsOf(s, 'lin_gate'));
    assert.ok(wordsOf(s, 'shen_gate').startsWith(`${shen}家大門｜${shen}家的門楣`), wordsOf(s, 'shen_gate'));
  }
  assert.equal(wordsOf(at(1), 'lin_gate'), '林家大門｜林家的朱漆大門緊閉著，門前的石獅子缺了一隻耳朵。');
  assert.equal(wordsOf(at(1), 'shen_gate'), '沈家大門｜沈家的門楣比林家高出一截，門口兩個家丁斜眼看人。');
  assert.match(wordsOf(at(110), 'shen_gate'), /比陸家高出一截/);
});

// ── the bean curd ──

test('the bean curd stall: 老李頭, then 王二\'s family (or his own); a cup costs what it cost', () => {
  assert.equal(stallKeeper(at(1)).name, '老李頭');
  const wangs = [30, 80, 110, 200].map((y) => stallKeeper(at(y, (s) => { s.flags.promise_atu = true; })).name);
  assert.equal(wangs[0], '王小石');
  assert.ok(wangs.every((n) => n.startsWith('王')), wangs.join());
  const lis = [30, 80, 110, 200].map((y) => stallKeeper(at(y, (s) => { s.flags.wanger_married = false; })).name);
  assert.ok(lis.every((n) => n.startsWith('李')), lis.join());
  assert.equal(new Set(wangs.slice(0, 3)).size, 3);
  const x = EXTRAS.find((e) => e.id === 'tofu_li');
  for (const y of [1, 30, 80, 110, 200, 400]) {
    const s = at(y);
    const now = extraNow(s, x);
    assert.equal(now.name, stallKeeper(s).name);
    assert.ok(now.calls.includes('三文錢一碗，加糖不加錢！'), `${y}`);
    assert.ok(now.chat.length >= 2 && now.chat[0].includes('三文錢一碗，加糖不加錢'), `${y}`);
    assert.ok(wordsOf(s, 'tofu_stall').includes(`${now.name}的豆花，三文錢一碗，加糖不加錢。`), wordsOf(s, 'tofu_stall'));
  }
  // …and nobody turns it over any more once there is nobody to
  const s = at(30);
  s.seen.town_return = 1;
  assert.ok(!EVENTS.town_bully.cond(s));
  assert.ok(EVENTS.town_bully.cond(Object.assign(at(1), { seen: { town_return: 1 } })));
});

test('王二\'s yard: his; his family\'s; empty for a time, if there is none', () => {
  assert.equal(wordsOf(at(1), 'wanger_house'), '王二家｜王二家的院門開著，幾隻雞在院子裡踱步。');
  assert.match(wordsOf(at(100, (s) => { s.flags.promise_atu = true; }), 'wanger_house'), /^王家｜王家的院門開著，幾隻雞在院子裡踱步。/);
  const none = (y) => wordsOf(at(y, (s) => { s.flags.wanger_married = false; }), 'wanger_house');
  assert.ok(!/王/.test(none(60)) && /草/.test(none(60)), none(60));
  assert.ok(!/王/.test(none(200)) && /雞/.test(none(200)), none(200));
});

// ── the stone the 陳 family sits on ──

test('陳家: the child on the stone, a man, an old man, and then somebody who does not know what for', () => {
  const met = (y) => {
    const s = at(y);
    assert.ok(EVENTS.fl_chen.cond(s), `${y}`);
    startEvent(s, 'fl_chen');
    const said = s.pending.text;
    choose(s, 0);
    assert.ok(s.flags.chen_met);
    return `${said}\n${s.pending.result?.text || s.pending.text}`;
  };
  assert.deepEqual([1, 20, 60, 100].map((y) => chenOf(at(y))), ['child', 'man', 'old', 'after']);
  assert.match(met(1), /十來歲的孩子[\s\S]*小石，別煩人家[\s\S]*他爹三年前去了北邊/);
  for (const y of [20, 60, 100, 200]) assert.ok(!/十來歲的孩子|三年前|圍裙/.test(met(y)), `${y}: ${met(y)}`);
  assert.match(met(60), /過年就回來/);
  assert.match(met(100), /我們家的人，都坐這裡/);
  assert.ok(!met(200).includes('小石，'));
  // the letter: read, whoever is there to read it; and after it nobody sits there
  for (const y of [1, 20, 60, 100, 200]) {
    const s = at(y);
    s.player.items.frozen_letter = 1;
    startEvent(s, 'fl_chen_letter');
    choose(s, 0);
    const said = s.pending.result?.text || s.pending.text;
    assert.match(said, /小石：爹在這邊很好/, `${y}`);
    assert.ok(s.flags.chen_letter && !s.player.items.frozen_letter, `${y}`);
    if (y > 5) assert.ok(!/陳嫂|小石搶過去/.test(said), `${y}: ${said}`);
    const after = wordsOf(s, 'chen_house');
    assert.ok(y < 5 ? /小石在餵雞/.test(after) : !/孩子，望著北邊/.test(after), `${y}: ${after}`);
  }
});

test('he said he would go and fetch him home, and did: a grave in the yard, and an empty heap of stones in the snow', () => {
  const given = (y) => {
    const s = at(y);
    s.player.items.frozen_letter = 1;
    s.flags.frozen_found = true;
    startEvent(s, 'fl_chen_letter');
    choose(s, 0);
    s.pending = null;
    return s;
  };
  const s = given(1);
  assert.ok(!/墳/.test(wordsOf(s, 'chen_house')));
  assert.ok(!/空的/.test(wordsOf(s, 'frozen_man')));
  s.day = dayAt(12);
  assert.match(wordsOf(s, 'chen_house'), /墳/);
  assert.match(wordsOf(s, 'frozen_man'), /空的/);
  // brought to him when he is an old man: too late to go
  const t = given(60);
  t.day += 720;
  assert.ok(!/墳/.test(wordsOf(t, 'chen_house')), wordsOf(t, 'chen_house'));
  assert.ok(!/空的/.test(wordsOf(t, 'frozen_man')));
  // (an old save that gave it long ago has no day for it)
  const u = at(30);
  Object.assign(u.flags, { chen_letter: true, chen_met: true, frozen_found: true });
  assert.match(wordsOf(u, 'chen_house'), /墳/);
});

test('those of the town whom the stories name in passing are not there two hundred years on either', () => {
  const base = world();
  const MINOR = ['老李頭', '陳嫂', '趙大叔', '老周', '林家那個', '林家少爺', '沈家小姐'];
  // (read in the letter; or told of the past: whoever plays the old scene, the town's own memory)
  const FINE = { town_grave_visit: 'all' };
  const wrong = [];
  for (const ev of EVENT_LIST) {
    if (/^(hv|lv)_/.test(ev.id) || NEEDS_DATA.has(ev.id) || FINE[ev.id] || (ev.trigger === 'scheduled' && !ev.npc)) continue;
    const s = { ...base, seen: Object.fromEntries([...String(ev.cond).matchAll(/seen\.(\w+)/g)].map((m) => [m[1], 1])) };
    everySay(ev, s, (x, where) => { for (const n of MINOR) if (x.includes(n)) wrong.push(`${ev.id} ${where}: ${n}`); }, SETTLED);
  }
  assert.deepEqual([...new Set(wrong)], []);
});

// ── what is written on the places ──

const OLD_NEWS = /閒人止步|驗看令牌|奉監正令，封山|這兩年|去年/;

test('two hundred years on, no place speaks of somebody gone as if they were there, nor of the closed capital', () => {
  for (const [name, change] of [
    ['taken', () => {}],
    ['sealed', (s) => { delete s.flags.finger_taken; Object.assign(s.flags, { finger_sealed: true, qintian_disbanded: true }); }],
    ['destroyed', (s) => { delete s.flags.finger_taken; s.flags.finger_destroyed = true; }],
    ['settled', (s) => { for (const k of ['chen_letter', 'gu_cleared', 'mine_cleared', 'vulture_done', 'chen_met']) s.flags[k] = true; }],
  ]) {
    const s = world();
    change(s);
    const wrong = [];
    let seen = 0;
    for (const p of Object.values(POI_BY_ID)) {
      if (p.id.startsWith('gr_') || (p.show && !p.show(s))) continue;
      seen++;
      const t = `${wordsOf(s, p.id)}｜${p.treasure?.text || ''}`;
      // (拾骨人 is what they all are, out there; the old burial ground is where the names are)
      const names = p.id === 'town_graves' ? [] : goneIn(t, ['拾骨人']);
      if (names.length) wrong.push(`${p.id}: ${names.join('、')}`);
      if (OLD_NEWS.test(t)) wrong.push(`${p.id}: ${t.match(OLD_NEWS)[0]}`);
      if (/undefined|NaN|\[object/.test(t)) wrong.push(`${p.id}: ${t}`);
    }
    assert.ok(seen > 300, `${seen}`);
    assert.deepEqual(wrong, [], name);
  }
  // …while 欽天監 has the finger, the peak is shut again
  const court = world();
  delete court.flags.finger_taken;
  court.flags.finger_court = true;
  assert.match(wordsOf(court, 'qt_stair'), /封山/);
  assert.match(wordsOf(at(9), 'gd_gate'), /天衍城戒嚴，閒人止步/);
});

test('at the mouth of the town, from 3100 on, a stone; and behind it, the old burial ground', () => {
  assert.ok(!POI_BY_ID.lin_stone.show(at(60)) && POI_BY_ID.lin_stone.show(at(100)));
  assert.match(wordsOf(at(100), 'lin_stone'), /林塵故里/);
  assert.ok(!POI_BY_ID.town_graves.show(at(20)) && POI_BY_ID.town_graves.show(at(60)));
  const s = at(100, (x) => { x.npcs.wang_er.met = true; x.npcs.zhao_hu.met = true; x.flags.zhao_changed = true; });
  const t = wordsOf(s, 'town_graves');
  for (const n of ['老李頭', '王二', '趙虎', '觀棋不語']) assert.ok(t.includes(n), `${n}: ${t}`);
  // (whoever was torn out has no name on theirs)
  s.npcs.wang_er.nightTorn = true;
  assert.ok(!wordsOf(s, 'town_graves').includes('王二'), wordsOf(s, 'town_graves'));
});

// ── the street ──

const then = JSON.parse(readFileSync(new URL('./fixtures/street-3.0.json', import.meta.url), 'utf8'));

test('in the first years the street says what it always said', () => {
  const states = [at(0, (s) => { s.day = 10; }), at(6, (s) => { s.flags.lin_zz = s.flags.lin_zz_grown = true; }), at(9, (s) => { s.flags.lin_zz = s.flags.lin_zz_grown = true; })];
  for (const [region, lines] of Object.entries(then.folk)) for (const line of lines) {
    assert.ok(states.some((s) => folkLines(s, region).includes(line)), `${region}: ${line}`);
  }
  for (const [region, lines] of Object.entries(then.calls)) for (const line of lines) assert.ok(callLines(states[0], region).includes(line), `${region}: ${line}`);
  for (const x of then.extras) {
    const now = states.map((s) => extraNow(s, EXTRAS.find((e) => e.id === x.id)));
    assert.equal(now[0].name, x.name);
    for (const k of ['calls', 'chat']) if (Array.isArray(x[k])) for (const line of x[k]) assert.ok(now.some((n) => n[k].includes(line)), `${x.id}: ${line}`);
  }
});

test('two hundred years on the street speaks of who is there and what is so', () => {
  const over = /姓林的。$|去年還沒有他|這兩年都在囤|封山|戒嚴|今年的血月|白狼王回來|蟲，比往年多|最近有點苦|越來越凶|深巷封了|有人唱歌|不許再下深巷|喝悶酒|老太爺說了半天|歇了一個月|份子錢|摸魚|水苦了|那是有人在唱|令牌查得嚴/;
  const s = world();
  for (const k of ['gu_cleared', 'mine_cleared', 'vulture_done']) s.flags[k] = true;
  s.vars.kills = { ...s.vars.kills, bailang_king: 1 };
  const early = at(0, (x) => { x.day = 10; });
  for (const region of Object.keys(then.folk)) {
    const lines = folkLines(s, region);
    assert.ok(lines.length >= 3, `${region}: ${lines.length}`);
    for (const line of [...lines, ...callLines(s, region)]) {
      assert.deepEqual(goneIn(line, ['拾骨人']), [], line);
      assert.ok(!over.test(line), line);
      assert.ok(!/undefined|NaN|null/.test(line), line);
    }
    assert.ok(new Set(lines).size === lines.length, region);
  }
  for (const x of EXTRAS) {
    const n = extraNow(s, x);
    assert.ok(n.name && n.chat.length >= 1 && (n.calls === 'watch' || n.calls.length >= 1), x.id);
    for (const line of [...n.chat, ...(Array.isArray(n.calls) ? n.calls : [])]) {
      assert.deepEqual(goneIn(line, ['拾骨人']), [], `${x.id}: ${line}`);
      assert.ok(!over.test(line), `${x.id}: ${line}`);
    }
  }
  // …and there is something new to hear in most places
  const fresher = Object.keys(then.folk).filter((r) => folkLines(s, r).some((line) => !then.folk[r].includes(line)));
  assert.ok(fresher.length >= 14, fresher.join());
  assert.ok(folkLines(early, 'qingshi_town').every((line) => then.folk.qingshi_town.includes(line)));
});

test('that boy of theirs: said of 林家\'s before the breaking off, of 陸家\'s a hundred years later, of 林家\'s again', () => {
  const has = (s, name) => folkLines(s, 'qingshi_town').includes(`聽說${name}家那個少爺……唉，可惜了。`);
  assert.ok(has(at(0, (s) => { s.day = 10; }), '林'));
  assert.ok(!has(at(60), '林') && !has(at(60), '陸'));
  assert.ok(has(at(99), '陸') && !has(at(99), '林'));
  assert.ok(has(at(199), '林'));
});

// ── those who live on ──

const LIFE = [70, 120, 220, 520, 1020, 2500];

test('those who live on go up a layer at a time, and none is older than anyone of their 境界 can be', () => {
  const s = fresh(12);
  s.flags.opening_done = true;
  nightOver(s);
  s.arcIdx = 0;
  const seen = {};
  for (let y = 0; y < 848; y++) {
    s.day = dayAt(y, 6);
    runArcs(s);
    recurring(s);
    s.sched = [];
    s.pending = null;
    for (const id of Object.keys(NAMED)) {
      const n = s.npcs[id];
      if (LIVES[id] || !n.alive) continue;
      // (衍九's three hundred years are 3.3's; 胡三娘's thunder comes in 3112; whoever is born in the sea is in no book)
      if (['yan_jiu', 'hu_sanniang', 'a_lian', 'wang_er', 'zhao_hu', 'qian_banxian'].includes(id)) continue;
      const age = NAMED[id].age + y;
      assert.ok(age <= LIFE[n.realm], `${id} ${3012 + y}: ${age} at ${n.realm}`);
      const p = (seen[id] ||= [n.realm, n.stage]);
      assert.ok(n.realm > p[0] || (n.realm === p[0] && n.stage >= p[1]), `${id} ${3012 + y}: down`);
      seen[id] = [n.realm, n.stage];
      if (y < 3) assert.ok(n.realm <= Math.max(1, NAMED[id].realm), `${id}: no sooner than ever`);
    }
  }
});

test('葉孤寒 has the sword of his house from 3060; 沈清歌 sits among the elders, and nobody wrote that', () => {
  const s = nightOver(late(47));
  onwardDay(s);
  assert.equal(s.npcs.ye_guhan.title, '天劍宗劍子');
  s.day = dayAt(48, 6);
  s.rumors = [];
  onwardDay(s);
  assert.equal(s.npcs.ye_guhan.title, '天劍宗掌劍人');
  assert.equal(s.npcs.shen_qingge.title, '青雲宗外門長老');
  assert.equal(s.npcs.shen_qingge.loc, 'qingyun_sect');
  assert.ok(s.rumors.some((r) => /掌劍人/.test(r.text)) && s.rumors.some((r) => /長老/.test(r.text)));
  // an old save that comes to it a hundred years late is told nothing of what is long known
  const t = nightOver(late(150));
  t.rumors = [];
  onwardDay(t);
  assert.equal(t.npcs.ye_guhan.title, '天劍宗掌劍人');
  assert.equal(t.rumors.length, 0);
  // she can be called on up there
  s.npcs.shen_qingge.met = true;
  const ev = EVENTS.shen_elder;
  assert.equal(ev.npc, 'shen_qingge');
  assert.ok(ev.cond(s) && ev.nodes.includes('qingyun_sect'));
  startEvent(s, 'shen_elder', { npcId: 'shen_qingge' });
  assert.ok(s.pending.choices.length >= 3);
});

// ── the teahouse ──

test('蘇清瑤: a year after 欽天監 is no more, or by 3071, the teahouse in the market is hers', () => {
  const su = (s) => s.npcs.su_qingyao;
  const a = nightOver(late(12));
  Object.assign(a.flags, { finger_done: true, finger_sealed: true, qintian_disbanded: true });
  a.vars.finger_day = a.day - 200;
  su(a).loc = 'qintianjian';
  onwardDay(a);
  assert.equal(su(a).loc, 'qintianjian');
  a.vars.finger_day = a.day - 361;
  onwardDay(a);
  assert.equal(su(a).loc, 'luoxia_market');
  assert.ok(a.flags.su_home && a.rumors.some((r) => /茶樓/.test(r.text)));
  // from the sea as well, in her own time
  const b = nightOver(late(58));
  Object.assign(b.flags, { su_nopage_seen: true, su_at_sea: true });
  su(b).loc = 'wangchao';
  onwardDay(b);
  assert.equal(su(b).loc, 'wangchao');
  b.day = dayAt(59, 4);
  onwardDay(b);
  assert.equal(su(b).loc, 'luoxia_market');
  // …and not if she was torn out
  const c = nightOver(late(60));
  su(c).alive = false;
  onwardDay(c);
  assert.ok(!c.flags.su_home);
});

test('her stories: nobody can guess how they end; when she has told them all she asks for one of yours', () => {
  const s = world(100);
  s.npcs.su_qingyao.met = true;
  onwardDay(s);
  const ev = EVENTS.su_tea;
  assert.ok(ev.cond(s));
  assert.ok(!EVENTS.market_su_chat.cond || !EVENTS.market_su_chat.cond(s), 'she is not buying maps any more');
  const heard = new Set();
  for (let k = 0; k < 12 && !s.flags.su_told_all; k++) {
    s.day += 5;
    startEvent(s, 'su_tea', { npcId: 'su_qingyao' });
    const i = s.pending.choices.findIndex((c) => /說一段|後來呢/.test(c.text));
    assert.ok(i >= 0, s.pending.choices.map((c) => c.text).join());
    choose(s, s.pending.choices[i].i);
    if (s.pending?.result) continueEvent(s);
    const story = s.pending.text;
    assert.ok(!heard.has(story), 'another one every time');
    heard.add(story);
    // three guesses, and the end is none of them
    const guesses = s.pending.choices.map((c) => c.text);
    assert.equal(guesses.length, 3, story);
    choose(s, s.pending.choices[k % 3].i);
    const end = s.pending.result?.text || s.pending.text;
    for (const g of guesses) assert.ok(!end.includes(g.replace(/[「」。]/g, '')), `${g} — ${end}`);
    s.pending = null;
  }
  assert.ok(heard.size >= 6 && s.flags.su_told_all, `${heard.size}`);
  startEvent(s, 'su_tea', { npcId: 'su_qingyao' });
  assert.ok(s.pending.choices.some((c) => /你說一段|我說一段/.test(c.text)), s.pending.choices.map((c) => c.text).join());
});

test('everything that stands on the map to be looked at is drawn', () => {
  const missing = new Set();
  for (const year of [0, 60, 100, 140, 200]) {
    const s = world(year, { gen: 1 });
    for (const p of Object.values(POI_BY_ID)) {
      const kind = poiSprite(s, p);
      if (kind && !hasProp(kind)) missing.add(`${p.id}: ${kind}`);
    }
  }
  assert.deepEqual([...missing], []);
  const stone = (year) => poiSprite(world(year), POI_BY_ID.lin_stone);
  assert.deepEqual([100, 140, 200].map(stone), ['stele_gilt', 'stele_gilt_worn', 'stele_gilt'], 'the gold goes, and is gone over again');
});
