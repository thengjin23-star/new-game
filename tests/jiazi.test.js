// (3.1) 甲子七夕, the times after the first (docs/3.1重抄做法.md 四): every sixty years, and longer each time. (The first, in
// 三〇六〇, is as it was: ferryman.test.js, and the clock of it here.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as A from '../src/core/actions.js';
import { useMap } from '../src/world/atlas.js';
import { choose, continueEvent } from '../src/core/events.js';
import { advance, newReport } from '../src/core/time.js';
import { dateOf, dayAt } from '../src/core/calendar.js';
import { migrate, serialize } from '../src/core/save.js';
import { annalsOf } from '../src/content/annals.js';
import { checkFeats } from '../src/world/feats.js';
import { nextGoal } from '../src/world/guide.js';
import { soundScene } from '../src/audio/director.js';
import { JIAZI_DAY, JIAZI_SHORES, hasClue, hoursToJiaziDawn, jiaziDay, jiaziHours, jiaziNight, jiaziNow, jiaziStops, lastJiazi, riverBackwards } from '../src/world/ferryman.js';
import { runJiazi } from '../src/world/jiazi.js';
import { folkChat, folkNow } from '../src/world/people.js';
import { speakerOf } from '../src/world/speakers.js';
import { late, nightOver } from './heirkit.js';
import { finish, goToPoi, pickText, resolvePending } from './helpers.js';

const tick = (s) => E.step(s, 0.05, null);
const has = (s, text) => s.pending.choices.some((c) => c.text.includes(text));
const go = (s, text) => {
  pickText(s, text);
  if (s.pending?.result) continueEvent(s);
};

/** A life that has got so far, at one of his piers (poi), the ferryman known for who he is (told) or not. */
function life(day, { told = true, poi = 'ferry_pier', known = ['wang_er', 'song_he', 'a_luo'], seed = 77 } = {}) {
  const s = nightOver(late(Math.floor(day / 360), { known, seed }));
  s.day = day;
  s.arcIdx = 99;
  s.sys.bound = true;
  s.sys.lv = 5;
  s.flags.page_first = true;
  s.vars.copy = { ring: 'passed', woke: true };
  if (told) {
    s.vars.ferry = { clues: { pole: 100 }, told: 120 };
    s.flags.ferry_told = true;
  }
  s.tod = 12;
  E.ensureWorld(s);
  goToPoi(s, poi);
  resolvePending(s);
  Object.assign(s, { day, tod: 12, sched: [], rumors: [], log: [], queue: [], pending: null });
  return s;
}
/** At his pier when it begins (hours after dusk of its day), the card up. */
function onShore(n, { gone = 0.2, ...more } = {}) {
  const s = life(jiaziDay(n), more);
  const t = 19 + gone;
  s.day = jiaziDay(n) + Math.floor(t / 24);
  s.tod = t % 24;
  tick(s);
  return s;
}
/** Everything a card has to say as it stands, and what each choice has. */
const page = (s) => s.pending.text;

test('the first is as it was, to the minute: dusk of 三〇六〇/7/7 to first light', () => {
  assert.equal(jiaziDay(0), JIAZI_DAY);
  assert.equal(jiaziHours(0), 10);
  for (let day = JIAZI_DAY - 2; day <= JIAZI_DAY + 4; day++) {
    for (let tod = 0; tod < 24; tod += 0.25) {
      const was = (day === JIAZI_DAY && tod >= 19) || (day === JIAZI_DAY + 1 && tod < 5);
      assert.equal(jiaziNight({}, day, tod), was, `${day - JIAZI_DAY} ${tod}`);
      if (was) assert.ok(Math.abs(hoursToJiaziDawn({ day, tod }) - (tod >= 19 ? 24 - tod + 5 : 5 - tod)) < 1e-9);
    }
  }
});

test('then every sixty years, from dusk on the same day: sixteen hours, a day and a night, half a day more each time, three days at the most', () => {
  const lasts = [10, 16, 24, 36, 48, 60, 72, 72, 72];
  for (let n = 0; n < lasts.length; n++) {
    const D = dateOf(jiaziDay(n));
    assert.deepEqual([D.year, D.month, D.day], [3060 + 60 * n, 7, 7]);
    assert.equal(jiaziHours(n), lasts[n]);
    let hours = 0;
    for (let q = -40; q < 480; q++) {
      const t = 19 + q / 4;
      const [day, tod] = [jiaziDay(n) + Math.floor(t / 24), ((t % 24) + 24) % 24];
      const now = jiaziNow({ day, tod });
      assert.equal(!!now, q >= 0 && q / 4 < lasts[n], `${n}: ${q / 4}`);
      if (now) {
        hours += 0.25;
        assert.equal(now.n, n);
        assert.ok(Math.abs(now.gone - q / 4) < 1e-9 && Math.abs(now.gone + now.left - lasts[n]) < 1e-9);
      }
    }
    assert.equal(hours, lasts[n]);
  }
  // nor in the years between
  for (const y of [49, 78, 107, 109, 169]) assert.ok(!jiaziNight({}, dayAt(y, 7, 7), 22));
  assert.equal(lastJiazi({ day: JIAZI_DAY - 1 }), -1);
  assert.equal(lastJiazi({ day: jiaziDay(2) }), 2);
});

test('word of it goes round before, and after if you were not there; each time another; a save that comes late hears nothing of it', () => {
  const heard = new Set();
  for (const n of [1, 2, 3, 4, 5]) {
    const s = life(jiaziDay(n) - 9);
    advance(s, 20, 'travel', newReport());
    const say = s.rumors.map((r) => r.text).filter((t) => /大江/.test(t) && /倒著流/.test(t));
    assert.equal(say.length, 2, say.join('\n'));
    for (const t of say) {
      assert.ok(!heard.has(t));
      heard.add(t);
    }
    // there, and nobody needs to tell you
    const t = life(jiaziDay(n) - 1);
    t.vars.jiazi = { later: { [n]: { at: 'crane_ferry', day: jiaziDay(n) } } };
    advance(t, 12, 'travel', newReport());
    assert.ok(!t.rumors.some((r) => /大江倒著流/.test(r.text)));
  }
  const u = life(jiaziDay(1) + 1000);
  for (let k = 0; k < 5; k++) runJiazi(u);
  assert.equal(u.rumors.length, 0);
});

test('sitting in seclusion, you are woken three days before, each time; the goal says where to go, until you have been', () => {
  const s = life(jiaziDay(1) - 20);
  s.player.loc = 'hidden_cave';
  for (const n of [1, 2]) {
    s.day = jiaziDay(n) - 20;
    s.pending = null;
    s.queue = [];
    A.startSeclusion(s, 30, 0);
    assert.ok(s.secl);
    A.tickSeclusion(s, 1e12);
    assert.equal(s.secl, null);
    assert.equal(s.day, jiaziDay(n) - 3, `woken, ${n}`);
    assert.match(s.pending?.text || '', /大江水氣異常/);
    s.pending = null;
    s.queue = [];
    const g = nextGoal(s);
    assert.equal(g?.key, 'jiazi');
    assert.match(g.text, /甲子七夕/);
    assert.match(g.why, n === 1 ? /一夜/ : /第二天中午/);
    // sat on after that: not twice
    A.startSeclusion(s, 30, 0);
    A.tickSeclusion(s, 1e12);
    assert.equal(s.day, jiaziDay(n) + 27);
  }
  const t = onShore(1);
  assert.equal(t.pending.id, 'jz_again');
  go(t, '看了一會兒');
  t.pending = null;
  assert.notEqual(nextGoal(t)?.key, 'jiazi');
  // while it lasts, there is still time
  const u = life(jiaziDay(2) + 1);
  u.tod = 9;
  assert.equal(nextGoal(u)?.key, 'jiazi');
  u.tod = 20;
  assert.notEqual(nextGoal(u)?.key, 'jiazi');
});

test('on the shore: he says one thing more each time, to one he has told; the first of what he says is the first’s, and stays so', () => {
  const said = [];
  for (const n of [1, 2, 3, 4, 5, 6, 7]) {
    const s = onShore(n);
    assert.equal(s.pending?.id, 'jz_again', `${n}`);
    const text = page(s);
    assert.match(text, /望著西邊/);
    assert.match(text, /眼睛/);
    assert.ok(!/undefined|NaN|null/.test(text), text);
    assert.ok(!/每六十年，它都想回去一次/.test(text));
    // what he says is in quotes, after he has not turned round
    const his = text.split('他沒有回頭。')[1].split('\n\n叮——')[0];
    assert.ok(!said.includes(his), his);
    said.push(his);
    assert.ok(hasClue(s, 'jiazi'));
  }
  // not told: he gives nothing away but where he looks
  const t = onShore(2, { told: false });
  assert.match(page(t), /同一個/);
  assert.ok(!said.some((x) => page(t).includes(x.slice(0, 20))));
});

test('come upon by day, the river is still going the wrong way: in the picture, in the music, and in what is said of it', () => {
  for (const [n, gone] of [[1, 13], [2, 16], [3, 15], [6, 40]]) {
    const s = onShore(n, { gone });
    assert.ok(s.tod > 6 && s.tod < 18, `${s.tod}`);
    assert.ok(riverBackwards(s));
    assert.equal(s.pending?.id, 'jz_again');
    assert.ok(!/天黑下來/.test(page(s)), page(s));
    assert.match(page(s), /還在往西流|往西流/);
    s.pending = null;
    assert.equal(soundScene(s, { screen: 'world' }).cue, 'jiazi');
    // his pier: not by day either
    E.interact(s, { kind: 'poi', id: 'ferry_pier' });
    assert.equal(s.pending?.id, 'jz_pier');
    assert.match(page(s), /今天不渡/);
    assert.ok(!has(s, '上船'));
  }
  // once it has stopped, he takes you over as ever
  const s = life(jiaziDay(1) + 1);
  s.tod = 11.2;
  tick(s);
  assert.equal(s.pending, null);
  E.interact(s, { kind: 'poi', id: 'ferry_pier' });
  assert.equal(s.pending?.id, 'ferry_again');
});

test('sat through to the end: the hours go by till it stops, and not one more', () => {
  for (const n of [1, 2, 3, 6]) {
    const s = onShore(n, { gone: 1.5 });
    const { wuxing } = s.player.attrs;
    pickText(s, '坐到它停');
    const t = 19 + jiaziHours(n);
    assert.equal(s.day, jiaziDay(n) + Math.floor(t / 24), `${n}`);
    assert.equal(s.day, jiaziStops(n));
    assert.ok(Math.abs(s.tod - (t % 24)) < 0.01, `${n}: ${s.tod}`);
    assert.ok(!riverBackwards(s));
    assert.equal(s.player.attrs.wuxing, Math.min(10, wuxing + 1));
    assert.ok(!/undefined|NaN/.test(s.pending.result.text));
    finish(s);
    assert.ok(s.vars.jiazi.later[n].sat);
  }
});

test('once a time: gone away and come back, the card does not come up again; at his pier you may still sit it out', () => {
  const s = onShore(2);
  go(s, '看了一會兒');
  tick(s);
  assert.equal(s.pending, null);
  E.interact(s, { kind: 'poi', id: 'ferry_pier' });
  assert.equal(s.pending?.id, 'jz_pier');
  assert.match(page(s), /今夜不渡/);
  pickText(s, '坐到它停');
  finish(s);
  assert.equal(s.day, jiaziStops(2));
});

test('a lantern with a name on it: of those who have gone, the ones you were nearest to; it goes up the river, and he has it for you after', () => {
  const s = life(jiaziDay(1));
  for (const [id, favor] of [['wang_er', 50], ['song_he', 80], ['a_luo', 5]]) Object.assign(s.npcs[id], { alive: false, met: true, favor, diedDay: s.day - 900 });
  s.tod = 19.4;
  tick(s);
  go(s, '放一盞河燈');
  assert.equal(s.pending.step, 'lamp');
  const names = s.pending.choices.map((c) => c.text);
  assert.ok(names[0].includes('松鶴') && names[1].includes('王二'), names.join());
  assert.ok(names.some((t) => t.includes('不寫')));
  pickText(s, '王二');
  assert.match(s.pending.result.text, /往西漂/);
  continueEvent(s);
  // back on the shore, and no second one
  assert.equal(s.pending?.id, 'jz_again');
  assert.ok(!has(s, '河燈'));
  pickText(s, '坐到它停');
  finish(s);
  // (kept with the save)
  const t = migrate(JSON.parse(serialize(s)).s || JSON.parse(serialize(s)));
  assert.equal(t.vars.jiazi.later[1].lamp.name, '王二');
  for (const x of [s, t]) {
    useMap('donghuang');
    E.ensureWorld(x);
    x.tod = 12;
    E.interact(x, { kind: 'poi', id: 'ferry_pier' });
    assert.equal(x.pending?.id, 'ferry_again', 'not the day after');
    x.pending = null;
    x.day += 40;
    E.interact(x, { kind: 'poi', id: 'ferry_pier' });
    assert.equal(x.pending?.id, 'jz_lamp');
    assert.match(page(x), /「王二」/);
    pickText(x, x === s ? '收著' : '再放一次');
    finish(x);
    E.interact(x, { kind: 'poi', id: 'ferry_pier' });
    assert.equal(x.pending?.id, 'ferry_again', 'once');
  }
  // nobody gone, or no name wanted: an empty one
  const u = onShore(3, { known: [] });
  for (const n of Object.values(u.npcs)) n.met = false;
  go(u, '放一盞河燈');
  assert.deepEqual(u.pending.choices.length, 1);
  pickText(u, '不寫');
  continueEvent(u);
  assert.equal(u.vars.jiazi.later[3].lamp.name, null);
  u.pending = null;
  Object.assign(u, { day: jiaziStops(3) + 60, tod: 10 });
  E.interact(u, { kind: 'poi', id: 'ferry_pier' });
  assert.equal(u.pending?.id, 'jz_lamp');
  assert.match(page(u), /沒有字/);
});

test('on each of its four shores: what is there is what is there', () => {
  const at = { crane_ferry: 'ferry_pier', heguidu: 'hg_pier', river_isle: 'isle_fisher', jiangkou: 'jk_pier' };
  assert.deepEqual(Object.keys(at).sort(), Object.keys(JIAZI_SHORES).sort());
  const maps = { heguidu: 'zhongzhou', jiangkou: 'wuhai' };
  try {
    for (const n of [1, 2, 3, 4, 6]) {
      const seen = new Set();
      for (const [loc, poi] of Object.entries(at)) {
        const s = life(jiaziDay(n));
        if (maps[loc]) {
          s.world.map = maps[loc];
          useMap(maps[loc]);
          s.flags[maps[loc] === 'zhongzhou' ? 'zhongzhou_crossed' : 'wuhai_crossed'] = true;
        }
        goToPoi(s, poi);
        s.pending = null;
        s.queue = [];
        Object.assign(s, { day: jiaziDay(n), tod: 19.3 });
        tick(s);
        assert.equal(s.pending?.id, 'jz_again', `${n} ${loc}: ${s.pending?.id}`);
        assert.equal(s.vars.jiazi.later[n].at, loc);
        assert.match(page(s), loc === 'river_isle' ? /老翁/ : /老船夫/);
        // (one is on a sandbar: nobody sells anything there)
        if (loc === 'river_isle') assert.ok(!/棚子|賣茶|孩子/.test(page(s)), page(s));
        seen.add(page(s).split('\n\n').slice(0, 2).join());
        useMap('donghuang');
      }
      assert.ok(seen.size >= (n < 4 ? 3 : 2), `${n}: ${seen.size}`);
    }
  } finally {
    useMap('donghuang');
  }
});

test('the book has it, each time after the other; and one who missed the first has the feat of a later one', () => {
  const s = onShore(1);
  go(s, '看了一會兒');
  s.pending = null;
  checkFeats(s);
  assert.ok(s.vars.feats.jiazi !== undefined);
  s.day = jiaziDay(1) + 30;
  let text = annalsOf(s).have.find((a) => a.id === 'jiazi').text;
  assert.match(text, /三千零六十年/);
  assert.match(text, /三千一百二十年/);
  assert.ok(!/三千一百八十年/.test(text));
  s.day = jiaziDay(2) - 8;
  advance(s, 20, 'travel', newReport());
  text = annalsOf(s).have.find((a) => a.id === 'jiazi').text;
  assert.match(text, /三千一百八十年/);
  assert.match(text, /一天一夜/);
});

test('a crowd at the piers while it is still something to look at; later on, nobody', async () => {
  const { POI_BY_ID } = await import('../src/world/places.js');
  for (const id of ['ferry_pier', 'hg_pier', 'jk_pier']) {
    const crowd = (n, gone = 1) => {
      const t = 19 + gone;
      return !!POI_BY_ID[id].crowd({ day: jiaziDay(n) + Math.floor(t / 24), tod: t % 24, flags: {}, vars: {} });
    };
    assert.ok(!crowd(0), 'the first took everyone by surprise');
    assert.ok(crowd(1) && crowd(2));
    assert.ok(!crowd(1, 20) && !crowd(3) && !crowd(6));
  }
});

test('who stands beside these pages: the ferryman, whoever else has something to say on the shore; the old woman with the lanterns while there is one', () => {
  for (const n of [1, 2, 3, 5]) {
    for (const told of [true, false]) {
      for (const gone of [0.3, 13.5]) {
        const s = onShore(n, { told, gone });
        assert.equal(speakerOf(s, s.pending)?.look, 'boatman', `${n} ${told} ${gone}`);
        go(s, '放一盞河燈');
        assert.equal(speakerOf(s, s.pending)?.look, n <= 2 ? 'granny' : undefined);
        pickText(s, '不寫');
        continueEvent(s);
        assert.equal(speakerOf(s, s.pending), null);
        pickText(s, '坐到它停');
        assert.equal(speakerOf(s, s.pending)?.look, 'boatman');
        finish(s);
        Object.assign(s, { day: s.day + 30, tod: 10 });
        E.interact(s, { kind: 'poi', id: 'ferry_pier' });
        assert.equal(s.pending.id, 'jz_lamp');
        assert.equal(speakerOf(s, s.pending)?.look, 'boatman');
      }
    }
  }
  const s = life(jiaziDay(2), { poi: 'isle_fisher' });
  s.tod = 19.4;
  tick(s);
  assert.equal(speakerOf(s, s.pending)?.look, 'isle_fisher');
  go(s, '放一盞河燈');
  assert.equal(speakerOf(s, s.pending), null);
});

test('sitting by his boat in the street, he is on his feet that night, looking west, and says nothing; the next noon he is as ever', () => {
  const s = life(jiaziDay(1), { poi: 'ferry_pier' });
  try {
    Object.assign(s.world, { map: 'zhongzhou', x: 760, y: 3950 });
    useMap('zhongzhou');
    const L = E.ensureWorld(s);
    const him = () => folkNow(s, L).find((f) => f.name === '老船夫');
    s.tod = 18;
    assert.equal(him().act, 'sit');
    assert.match(folkChat(s, him()), /一條江兩個名字/);
    s.tod = 20;
    assert.equal(him().act, 'stand');
    assert.equal(him().face, -1);
    assert.equal(him().calls.length, 0);
    assert.match(folkChat(s, him()), /望著西邊/);
    s.day += 1;
    s.tod = 10;
    assert.match(folkChat(s, him()), /望著西邊/);
    s.tod = 11.5;
    assert.equal(him().act, 'sit');
    assert.match(folkChat(s, him()), /一條江兩個名字/);
  } finally {
    useMap('donghuang');
  }
});

test('what is left for later is not said', () => {
  for (const n of [1, 2, 3, 4, 5, 6, 7]) {
    for (const lv of [5, 7]) {
      const s = life(jiaziDay(n));
      s.sys.lv = lv;
      if (lv === 7) s.flags.sys_awakened = true;
      s.tod = 19.2;
      tick(s);
      assert.ok(!/劍仙|師父|師徒|徒弟|紙的背面|飛升|接回去|接得上/.test(page(s)), page(s));
    }
  }
});
