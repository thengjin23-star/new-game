// (3.1) What the journal has of 「重抄」 (docs/3.1重抄做法.md 八): its stories (content/stories.js), the marks of it
// (world/feats.js), the annals (content/annals.js), and the page of 玩法 about those who go (content/guide.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS, storiesOf } from '../src/content/stories.js';
import { FEATS, checkFeats } from '../src/world/feats.js';
import { ANNALS, annalsOf } from '../src/content/annals.js';
import { GUIDE } from '../src/content/guide.js';
import { breakupDays, copyBook, copyOf, pactDays, playOf } from '../src/world/copies.js';
import { runBeats4 } from '../src/world/beats4.js';
import { endPage } from '../src/world/page.js';
import { STALLS } from '../src/world/fan.js';
import { SPOTS, WAYS } from '../src/world/dao.js';
import { LIVES, LIVES_FROM, goes, livesOf } from '../src/world/lives.js';
import { NAMED } from '../src/world/npcs.js';
import { late, nightOver, world } from './heirkit.js';

const BAD = /undefined|NaN|\[object|=>|\$\{|null/;
// (what belongs to later chapters is not said here)
const LATER = /劍仙|師徒|徒弟|紙的背面|飛升|化神|領域/;

/** A life in the k-th hundred years: the day is so many days after the month of its breaking off (before it: minus). */
function life(k = 1, after = 200, opts = {}) {
  const s = nightOver(late(100 * k, { realm: 4, ...opts }));
  s.day = breakupDays(k)[1] + after;
  s.arcIdx = 99;
  s.rumors = [];
  delete s.vars.copy;
  return s;
}
const story = (s, id) => storiesOf(s).find((t) => t.id === id) || null;
const labels = (s, id) => (story(s, id)?.steps || []).map((x) => x.label);
/** Everything a story says, in order; nothing in it is broken or out of its time. */
function told(s, id) {
  const t = story(s, id);
  if (!t) return '';
  const all = [t.title, ...t.steps.map((x) => x.label), t.end, t.next].filter((x) => x != null);
  for (const x of all) {
    assert.equal(typeof x, 'string', `${id}: ${x}`);
    assert.ok(!BAD.test(x), `${id}: ${x}`);
    assert.ok(!LATER.test(x), `${id} 說溜了嘴：${x}`);
  }
  assert.ok(GROUPS.includes(t.group), t.group);
  return all.join('\n');
}
/** The days of the copy going by, from this day on, with nobody there. */
function pass(s, to) {
  for (; s.day < to; s.day += 1) runBeats4(s);
}

test('一字不差: seen, or only heard of; nothing before that', () => {
  const s = life(1, -60);
  assert.equal(story(s, 'copy'), null, 'not yet');
  s.day = breakupDays(1)[0] + 3;
  Object.assign(playOf(s, 1), { seen: true, way: 'wash', how: 'watch' });
  assert.match(told(s, 'copy'), /陸家門前.*一個字也沒有變/);
  assert.equal(story(s, 'copy').group, '重抄');
  assert.equal(story(s, 'copy').done, false);
  assert.match(story(s, 'copy').next, /三千一百一十五年二月底.*顧家演武場/);
  const u = life(1, -60);
  pass(u, breakupDays(1)[1] + 5);
  assert.match(told(u, 'copy'), /聽說陸家/);
});

test('一字不差: what you did there is a step of it', () => {
  const at = (P) => {
    const s = life(1, 5);
    Object.assign(playOf(s, 1), { seen: true, way: 'wash', ...P });
    return labels(s, 'copy');
  };
  assert.equal(at({ how: 'watch' }).length, 1);
  assert.match(at({ how: 'up', up: 'her' })[1], /你自己，想撕嗎/);
  assert.match(at({ how: 'up', up: 'him' })[1], /吃過飯沒有/);
  assert.match(at({ how: 'up', up: 'paper' })[1], /墨還是濕的/);
  assert.match(at({ how: 'line', way: 'keep' })[1], /莫欺少年窮/);
  assert.match(at({ how: 'took', way: 'self', gone: true })[1], /那一格/);
  assert.match(at({ how: 'saw', way: 'self', gone: true })[0], /「好」/);
});

test('一字不差: the yard and the three years, each way it may go; then it is over — until the next hundred years', () => {
  const ends = new Set();
  const play = (P, before = () => {}) => {
    const s = life(1, 1);
    before(s);
    Object.assign(playOf(s, 1), { seen: true, ...P });
    Object.assign(copyBook(s), { ring: copyBook(s).ring || 'passed', done: { ring: 1, hint: 1, given: 1 } });
    pass(s, pactDays(1)[1] + 2);
    const t = told(s, 'copy');
    assert.ok(story(s, 'copy').done, t);
    ends.add(story(s, 'copy').end);
    return [s, t];
  };
  const [wash, text] = play({ way: 'wash', how: 'watch' });
  assert.match(text, /族比/);
  assert.match(text, /一劍/);
  play({ way: 'self', gone: true, how: 'saw' }, (s) => endPage(s, 'write', { who: 'self' }));
  play({ way: 'wash', how: 'watch' }, (s) => { copyBook(s).ring = 'kept'; });
  const [up, both] = play({ way: 'wash', how: 'up', up: 'him' });
  assert.doesNotMatch(both, /族比/, 'there was none: the two of them had gone off');
  assert.equal(up.vars.copy.plays[1].pact, 'both');
  assert.equal(ends.size, 4, [...ends].join(' | '));
  // (who said the line at the gate is thanked for it — if there to be thanked)
  const [line] = play({ way: 'keep', how: 'line' });
  const heard = story(line, 'copy').end;
  line.vars.copy.plays[1].pactSeen = true;
  assert.notEqual(story(line, 'copy').end, heard);
  assert.match(told(line, 'copy'), /謝/);
  // a hundred years more: open again, and another step; and a hundred more
  const n = labels(wash, 'copy').length;
  wash.day = breakupDays(2)[0] + 2;
  Object.assign(playOf(wash, 2), { seen: true, way: 'wash', how: 'watch' });
  assert.equal(labels(wash, 'copy').length, n + 1);
  assert.match(told(wash, 'copy'), /連名字也沒有換/);
  assert.equal(story(wash, 'copy').done, false);
  assert.match(story(wash, 'copy').next, /沈家演武場/);
  playOf(wash, 2).pact = 'copied';
  wash.day = breakupDays(3)[0] + 2;
  Object.assign(playOf(wash, 3), { seen: true, way: 'wash', how: 'watch' });
  assert.match(told(wash, 'copy'), /字/);
  assert.equal(labels(wash, 'copy').length, n + 2);
  assert.equal(story(wash, 'copy').steps.length <= story(wash, 'copy').of, true);
});

test('一字不差: a life that came in late knows only of the third', () => {
  const s = life(2, 5);
  assert.equal(copyOf(s), 2);
  Object.assign(playOf(s, 2), { seen: true, way: 'wash', how: 'watch' });
  assert.match(told(s, 'copy'), /林家門前/);
  assert.equal(labels(s, 'copy').length, 1);
});

test('傳戒: he came to you with it; what became of it; and what he said of it afterwards', () => {
  const s = life(1, -100);
  assert.equal(story(s, 'copy_ring'), null);
  s.seen.cp_ring = { n: 1, last: s.day };
  copyBook(s).ring = 'passed';
  assert.match(told(s, 'copy_ring'), /傳戒[\s\S]*給了/);
  assert.equal(story(s, 'copy_ring').done, false);
  const ends = new Set();
  for (const [ring, thrown, pact] of [['passed', false, 'copied'], ['kept', false, 'bare'], ['kept', true, 'bare'], ['kept', false, 'gone'], ['kept', false, 'both']]) {
    const u = life(1, -100);
    if (thrown) u.flags.lin_ring_thrown = true;
    u.seen.cp_ring = { n: 1, last: u.day };
    Object.assign(copyBook(u), { ring });
    const before = told(u, 'copy_ring');
    assert.equal(/指/.test(before), true);
    u.day = pactDays(1)[1] + 20;
    Object.assign(playOf(u, 1), { seen: true, way: pact === 'gone' ? 'self' : 'wash', gone: pact === 'gone', how: pact === 'both' ? 'up' : 'watch', up: pact === 'both' ? 'him' : undefined, pact });
    assert.match(story(u, 'copy_ring').next, /林塵/);
    copyBook(u).lin = 1;
    told(u, 'copy_ring');
    assert.ok(story(u, 'copy_ring').done);
    ends.add(story(u, 'copy_ring').end);
  }
  assert.equal(ends.size, 5);
  // (林塵 gone from the book: nobody sends you to him)
  s.day = pactDays(1)[1] + 20;
  s.npcs.lin_chen.alive = false;
  assert.equal(story(s, 'copy_ring').next, null);
});

test('化凡: shop by shop, and the years of it', () => {
  const s = life();
  assert.equal(story(s, 'fan'), null);
  s.vars.fan = { at: 'tofu', from: s.day, n: 0, sum: { tofu: { n: 0, seen: [], did: {} } }, wu: [], seen: [] };
  assert.ok(story(s, 'fan'), 'the first day already');
  assert.equal(labels(s, 'fan').length, 0);
  told(s, 'fan');
  s.vars.fan.at = null;
  s.vars.fan.sum.tofu.n = 3;
  assert.match(told(s, 'fan'), /豆花攤：三季/);
  assert.match(story(s, 'fan').next, /回春堂.*白鶴渡.*茶樓.*百煉坊/);
  s.vars.fan.sum.tofu.n = 4;
  assert.match(labels(s, 'fan').join(), /豆花攤：一年.*一年凡人/);
  Object.assign(s.vars.fan.sum, { cha: { n: 9 } });
  assert.match(labels(s, 'fan').join(), /茶樓：兩年零一季/);
  assert.equal(story(s, 'fan').done, false);
  for (const shop of Object.keys(STALLS)) s.vars.fan.sum[shop] = { n: 8 };
  assert.ok(story(s, 'fan').done);
  assert.match(labels(s, 'fan').join(), /十年/);
  told(s, 'fan');
});

test('悟道: each thing looked at once more; the way that is yours; what is still to be seen', () => {
  const s = life();
  s.vars.dao = null;
  delete s.vars.dao;
  assert.equal(story(s, 'dao'), null);
  Object.assign(s.flags, { sword_scar_read: true, sword_stele_read: true });
  s.vars.dao = { told: s.day, wu: [], at: {}, way: null, since: null, asked: 0 };
  assert.match(story(s, 'dao').next, /斷劍峰的劍痕/);
  s.vars.dao.wu.push({ at: 'cleft', way: 'jian', day: s.day, line: '一' });
  s.vars.dao.at.cleft = { n: 1, last: s.day };
  assert.match(labels(s, 'dao').join(), /斷劍峰的劍痕：劍/);
  assert.equal(story(s, 'dao').done, false);
  const ends = new Set();
  for (const way of Object.keys(WAYS)) {
    s.vars.dao.way = way;
    told(s, 'dao');
    assert.ok(story(s, 'dao').done);
    assert.match(story(s, 'dao').steps.at(-1).label, new RegExp(WAYS[way]));
    ends.add(story(s, 'dao').end);
  }
  assert.equal(ends.size, 6);
  assert.equal(story(s, 'dao').of, Object.keys(SPOTS).length + 1);
  // (a grave of somebody you saw off, and an apron)
  s.vars.dao.at.gr_lao_qin = { n: 1, last: s.day };
  s.vars.fan = { at: null, sum: { tofu: { n: 4 } }, wu: [s.day], seen: [] };
  assert.match(labels(s, 'dao').join(), /送走的人/);
  assert.match(labels(s, 'dao').join(), /凡人的店/);
});

test('走了的人: of those you knew, one after another, and whether you were there', () => {
  const s = late(51, { known: ['bing_sou', 'lao_qin', 'yan_bo'] });
  s.npcs.song_he.met = false; // (everybody's first acquaintance)
  assert.equal(story(s, 'gone'), null, 'nobody has gone');
  s.day = LIVES_FROM + 900;
  livesOf(s);
  goes(s, 'bing_sou', 'with');
  assert.match(labels(s, 'gone').join(), /冰叟/);
  assert.equal(story(s, 'gone').of, 3);
  goes(s, 'lao_qin', 'none');
  goes(s, 'song_fuzi');
  const t = told(s, 'gone');
  assert.match(t, /老秦/);
  assert.doesNotMatch(t, /宋夫子/, 'never met');
  assert.equal(new Set(labels(s, 'gone').map((x) => x.split('：')[1])).size, 2, 'there, or not');
  livesOf(s).now = { id: 'yan_bo', told: s.day, due: s.day + 360 };
  assert.match(story(s, 'gone').next, /岩伯/);
  goes(s, 'yan_bo', 'bye');
  assert.ok(story(s, 'gone').done);
  told(s, 'gone');
  for (const id of Object.keys(LIVES)) assert.ok(NAMED[id] || id === 'a_tu', id);
});

test('天門: the second breaking off, and what somebody in the street says, belong to the chapter', () => {
  const s = life(1, 5);
  Object.assign(s.flags, { tq_called: true, bz_knocked: true, tq_crossed: true, hm_met: true });
  const before = labels(s, 'main5');
  Object.assign(playOf(s, 1), { seen: true, way: 'wash', how: 'watch' });
  const after = labels(s, 'main5');
  assert.equal(after.length, before.length + 1);
  assert.match(after.at(-1), /退婚/);
  const mid = story(s, 'main5').next;
  copyBook(s).said = { day: s.day, at: 'qingshi_town', told: 'yes' };
  assert.match(labels(s, 'main5').at(-1), /是不是說過這句話/);
  assert.equal(story(s, 'main5').done, false, 'the gate is not open');
  assert.ok(typeof mid === 'string');
  told(s, 'main5');
});

// ── the marks of it ──

test('eleven marks: none of them before its time, each when it has come', () => {
  const ids = ['send_off', 'these_years', 'again', 'steps_up', 'ring_word', 'hu_thunder', 'fan_year', 'fan_ten', 'dao_way', 'dayan_last', 'egg'];
  const of = Object.fromEntries(FEATS.map((f) => [f.id, f]));
  const fresh = life(1, -60);
  for (const id of ids) {
    assert.ok(of[id], id);
    assert.ok(!of[id].test(fresh), `${id} 太早`);
    assert.ok(!BAD.test(of[id].name + of[id].desc) && !LATER.test(of[id].name + of[id].desc), id);
  }
  assert.equal(new Set(FEATS.map((f) => f.name)).size, FEATS.length, 'no two have one name');
  const when = {
    send_off: (s) => { livesOf(s).gone.lao_qin = { day: s.day, how: 'with', well: true }; },
    these_years: (s) => { s.seen.lv_years = { n: 1, last: s.day }; },
    again: (s) => Object.assign(playOf(s, 1), { seen: true, way: 'wash', how: 'watch' }),
    steps_up: (s) => Object.assign(playOf(s, 1), { seen: true, way: 'wash', how: 'up', up: 'her' }),
    ring_word: (s) => { s.seen.cp_ring = { n: 1, last: s.day }; copyBook(s).ring = 'kept'; },
    hu_thunder: (s) => { s.vars.hujie = { day: s.day, end: 'won', how: 'you' }; },
    fan_year: (s) => { s.vars.fan = { at: null, sum: { tofu: { n: 2 }, tie: { n: 2 } }, wu: [], seen: [] }; },
    fan_ten: (s) => { s.vars.fan = { at: null, sum: { tofu: { n: 20 }, tie: { n: 20 } }, wu: [], seen: [] }; },
    dao_way: (s) => { s.vars.dao = { told: 1, wu: [], at: {}, way: 'ren', since: s.day, asked: 0 }; },
    dayan_last: (s) => { s.vars.dayan = { day: s.day, how: 'mute' }; s.seen.dy_leave = { n: 1, last: s.day }; },
    egg: (s) => { copyBook(s).said = { day: s.day, at: 'linjiang', told: 'no' }; },
  };
  for (const id of ids) {
    const s = life(1, -60);
    checkFeats(s);
    when[id](s);
    assert.ok(checkFeats(s).some((f) => f.id === id), id);
  }
  // (heard of is not seen; gone off in the middle, or not there, is not beside her)
  const s = life(1, 5);
  Object.assign(playOf(s, 1), { way: 'wash' });
  assert.ok(!of.again.test(s));
  for (const how of ['left', 'away', 'none', 'unmet', 'enemy']) {
    s.vars.hujie = { day: s.day, end: how === 'left' ? 'won' : 'lost', how };
    assert.ok(!of.hu_thunder.test(s), how);
  }
});

// ── the annals ──

test('the annals: the same page again, as far as it has gone', () => {
  const s = life(1, -60);
  const entry = () => annalsOf(s).have.find((a) => a.id === 'copied_out') || null;
  assert.equal(entry(), null);
  assert.ok(ANNALS.some((a) => a.id === 'copied_out'));
  s.day = breakupDays(1)[1] + 5;
  playOf(s, 1).way = 'wash';
  const one = entry().text;
  assert.match(one, /三千一百一十二年/);
  assert.match(one, /三千零一十二年/);
  s.flags.ty_book_seen = true;
  const two = entry().text;
  assert.notEqual(two, one);
  assert.match(two, /翻回/);
  copyBook(s).said = { day: s.day, at: 'linjiang', told: 'no' };
  const three = entry().text;
  assert.notEqual(three, two);
  playOf(s, 2).way = 'wash';
  const four = entry().text;
  assert.match(four, /三千二百一十二年/);
  playOf(s, 1).gone = true;
  const five = entry().text;
  assert.match(five, /「好」/);
  for (const t of [one, two, three, four, five]) {
    assert.ok(!BAD.test(t), t);
    assert.ok(!LATER.test(t), t);
  }
  // (and it can be read with nothing known: every entry is, by other tests)
  delete s.vars.copy;
  assert.equal(typeof ANNALS.find((a) => a.id === 'copied_out').text(s), 'string');
});

// ── 玩法 ──

test('玩法 in the game: a page about those who go, once it has begun; one about the shops and the second look, from 金丹 on', () => {
  const page = (s, words) => GUIDE.find((g) => g.title.includes(words) && (!g.when || g.when(s)));
  const young = nightOver(late(20, { realm: 2 }));
  assert.ok(!page(young, '換代'));
  assert.ok(!page(young, '化凡'));
  const s = nightOver(late(60, { realm: 4 }));
  livesOf(s);
  const gone = page(s, '換代');
  assert.ok(gone);
  // (what was promised: it can be said no to beforehand, and nobody comes back)
  assert.match(gone.text, /回不來/);
  assert.match(gone.text, /匯出存檔/);
  assert.match(gone.text, /三年/);
  const way = page(s, '化凡');
  assert.ok(way);
  assert.match(way.text, /我想留下來/);
  for (const g of [gone, way]) assert.ok(!LATER.test(g.text.replace('化神', '')), g.text);
});

test('the whole of it once, two hundred years on, every thread open: nothing broken, nothing out of its time', () => {
  const s = world(200, { met: true });
  s.day = breakupDays(2)[1] + 30;
  s.vars.dao = { told: 1, wu: [], at: {}, way: null, since: null, asked: 0 };
  Object.assign(playOf(s, 1), { seen: true, way: 'wash', how: 'watch', pact: 'copied' });
  Object.assign(playOf(s, 2), { way: 'wash' });
  s.seen.cp_ring = { n: 1, last: 1 };
  copyBook(s).ring = 'passed';
  s.vars.fan = { at: null, sum: { du: { n: 5 } }, wu: [s.day - 50], seen: [] };
  for (const id of ['copy', 'copy_ring', 'fan', 'dao']) assert.ok(told(s, id), id);
  const ids = storiesOf(s).map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
});
