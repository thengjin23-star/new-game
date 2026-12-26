// (3.0.4) The half figures beside the talking cards: everyone the story can put there can be painted, however they turn and
// whatever they feel, and however old they have grown; the one who stands there is the one who speaks; and nobody stands
// there when nobody does.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS, EVENT_LIST } from '../src/content/index.js';
import { startEvent } from '../src/core/events.js';
import { NAMED, genNpc } from '../src/world/npcs.js';
import { SCENES, SCENE_OF_EVENT } from '../src/world/scenes.js';
import { useMap } from '../src/world/atlas.js';
import { CALLINGS, HERE, TOLD, speakerOf, voices } from '../src/world/speakers.js';
import { LOOKS, FOLK_LOOKS } from '../src/art/figures.js';
import { SCENE_LOOKS } from '../src/art/scenery.js';
import { looksOld, yearsOn, greyLook, lookOfAge, strangerLook } from '../src/art/wardrobe.js';
import { HEIRS, kinOf } from '../src/world/heirs.js';
import { FACES, named, someone, withYears } from '../src/art/portrait/faces.js';
import { SITTERS, heirSitter, heroSitter, knownSitter, sitterOf } from '../src/art/portrait/sitters.js';
import { PAPER, paintBust, fadeFoot } from '../src/art/portrait/bust.js';
import { createActor, moodOf, speechOf } from '../src/art/portrait/acting.js';
import { paintWash, toneOf } from '../src/art/portrait/wash.js';
import { fresh } from './helpers.js';
import { fakeContext, withCanvas } from './canvas.js';

after(() => useMap('donghuang'));

const MOODS = [
  {},
  { open: 0 },
  { open: 1.12, lift: 1, mouth: 0.6 },
  { smile: 1, mouth: 0.62, open: 0.56 },
  { knit: 1, purse: 1, cock: 1 },
  { open: 0.3, look: [1, -1] },
];

/** Painted turned every way it can turn, in every mood; the canvas throws at anything a browser's would refuse. */
function sits(who, what, thorough = true) {
  for (const yaw of thorough ? [-0.6, -0.24, 0, 0.3] : [0]) {
    for (const mood of thorough ? MOODS : MOODS.slice(0, 1)) {
      const g = fakeContext({ width: PAPER.w, height: PAPER.h });
      try {
        paintBust(g, who, { t: 3.7, turn: { yaw, nod: yaw * 0.4, tilt: -yaw * 0.3 }, mood, breath: 0.5 });
        fadeFoot(g, PAPER.w, PAPER.h);
      } catch (e) {
        assert.fail(`${what} cannot be painted (turned ${yaw}, ${JSON.stringify(mood)}): ${e.message}`);
      }
      assert.equal(g.depth, 0, `${what}: what is saved is restored`);
    }
  }
}

test('everyone with a name can be painted, young and old', () => withCanvas(() => {
  for (const id of Object.keys(NAMED)) {
    assert.ok(FACES[id], `${NAMED[id].name} has a face written down`);
    const who = named(id, LOOKS[id]);
    sits(who, NAMED[id].name);
    for (const k of [0.25, 0.5, 1]) sits(withYears(who, k), `${NAMED[id].name}, years on (${k})`, false);
  }
}));

test('so can those of no name: of every calling, every scene of the road, every passer-by', () => withCanvas(() => {
  for (const [key, { L, still, ...own }] of Object.entries(SITTERS)) sits(someone(L, own, key), key);
  for (const [key, L] of Object.entries(SCENE_LOOKS)) sits(someone(L, {}, key), key, false);
  for (const i of FOLK_LOOKS.keys()) sits(someone(FOLK_LOOKS[i], {}, `folk${i}`), `folk ${i}`, false);
}));

test('so can whoever you meet by chance, and you yourself', () => withCanvas(() => {
  const s = fresh(9);
  for (const role of ['sanxiu', 'hunter', 'merchant', 'robber', 'disciple', 'doctor']) {
    for (let i = 0; i < 6; i++) {
      const n = genNpc(s, role);
      for (const years of [0, 40]) {
        s.day += years * 360;
        sits(knownSitter(s, n.id), `${n.title}${n.name}`, i === 0);
        s.day -= years * 360;
      }
    }
  }
  for (const gender of ['男', '女']) {
    s.player.gender = gender;
    for (const realm of [0, 1, 2, 3, 4]) {
      s.player.realm = realm;
      sits(heroSitter(s), `you (${gender}, ${realm})`, false);
    }
  }
}));

test('whoever comes after them has a face too; the fourth of a line has the first’s', () => withCanvas(() => {
  for (const [id, H] of Object.entries(HEIRS)) {
    const faces = new Set();
    for (const gen of H.once ? [1] : [1, 2, 3, 4]) {
      const n = { id, gen, heir: true, of: H.of, gender: kinOf(id, gen).gender, realm: H.realm, born: 0 };
      for (const age of [9, 24, 60]) {
        const who = heirSitter(n, age * 360);
        sits(who, `${kinOf(id, gen).name} at ${age}`, age === 24);
        if (age === 24) faces.add(JSON.stringify([who.F, who.L.robe, who.hairCol]));
        if (gen === 4) assert.equal(who, heirSitter({ ...n, gen: 8 }, age * 360), `${id}: the fourth, the eighth, the same`);
      }
    }
    assert.equal(faces.size, H.once ? 1 : 4, `${id}: each of them another face`);
  }
}));

test('a page that says who stands there names somebody there is', () => {
  const looks = new Set([...Object.keys(SITTERS), ...Object.keys(SCENE_LOOKS)]);
  for (const [key, who] of Object.entries(TOLD)) {
    const [id, step] = key.split('/');
    assert.ok(EVENTS[id], `${key}: there is such an event`);
    if (step) assert.ok(EVENTS[id].steps?.[step], `${key}: it has such a page`);
    if (typeof who === 'function' || !who) continue;
    const at = typeof who === 'string' ? { id: who } : who;
    if (at.id) assert.ok(NAMED[at.id], `${key}: ${at.id} is somebody`);
    else assert.ok(looks.has(at.look), `${key}: ${at.look} can be painted`);
  }
  for (const [id, m] of Object.entries(HERE)) {
    assert.ok(EVENTS[id], `${id}: there is such an event`);
    for (const look of Object.values(m)) assert.ok(looks.has(look), `${id}: ${look} can be painted`);
  }
  for (const [re, look] of CALLINGS) assert.ok(looks.has(look), `${re}: ${look} can be painted`);
});

test('whoever you go to see is the one who stands there', () => {
  const s = fresh(3);
  let n = 0;
  for (const ev of EVENT_LIST) {
    if (!ev.npc) continue;
    const people = [].concat(ev.npc);
    for (const id of people) {
      if (!s.npcs[id]) continue; // (whoever comes after someone is not there yet)
      const pend = { id: ev.id, step: 'start', text: '「你來了。」', ctx: { npcId: id } };
      const sp = speakerOf(s, pend);
      if (TOLD[ev.id] !== undefined || TOLD[`${ev.id}/start`] !== undefined) continue;
      assert.equal(sp?.id, id, ev.id);
      n += 1;
    }
  }
  assert.ok(n > 40, `${n} visits`);
});

test('in a scene of the road whoever speaks looks as they do standing there', () => withCanvas(() => {
  const s = fresh(4);
  let faces = 0;
  for (const sc of SCENES) {
    s.pending = null;
    const n = genNpc(s, 'sanxiu');
    try {
      startEvent(s, sc.event, { npcId: sc.id === 'old_friend' || sc.id === 'old_foe' ? n.id : null, data: { scene: sc.id, uid: 77 } });
    } catch {
      continue; // (it needs something this life has not got)
    }
    const sp = speakerOf(s, s.pending, { scene: SCENE_OF_EVENT[sc.event] });
    if (!sp) continue;
    faces += 1;
    if (sp.scene) assert.ok(sc.actors.some((a) => a.a === 'person' && a.look === sp.scene.look), `${sc.id}: ${sp.scene.look} stands there`);
    const who = sitterOf(s, sp);
    assert.ok(who, `${sc.id}: ${JSON.stringify(sp)} can be painted`);
    sits(who, sc.id, false);
  }
  assert.ok(faces >= 8, `${faces} scenes have someone who speaks`);
}));

test('nobody stands beside a notice, a letter, or the system’s voice; nor someone who is gone', () => {
  const s = fresh(5);
  assert.equal(speakerOf(s, { notice: true, id: 'x', text: '王二說：「走吧。」' }), null);
  assert.equal(speakerOf(s, null), null);
  const says = (text) => speakerOf(s, { id: 'nothing_told', step: 'start', text, ctx: {} });
  assert.equal(says('你找到一封信。信上寫著：「不必來找我。」'), null);
  assert.equal(says('叮——「命簿殘影：此人不可信。」'), null);
  assert.equal(says('石碑上刻著四個字：「到此為止。」'), null);
  assert.equal(says('山上很靜。'), null);
  assert.equal(says('王二笑著說：「你可來了。」')?.id, 'wang_er');
  s.npcs.wang_er.alive = false;
  assert.equal(says('王二笑著說：「你可來了。」'), null);
  assert.equal(speakerOf(s, { id: 'town_lin_test', step: 'start', text: '人群靜了下來。', ctx: {} })?.id, 'lin_chen');
  s.npcs.lin_chen.alive = false;
  assert.equal(speakerOf(s, { id: 'town_lin_test', step: 'start', text: '人群靜了下來。', ctx: {} }), null);
});

test('who speaks is read out of the words', () => {
  const who = (t, before) => voices(t, [], before)[0]?.who;
  assert.equal(who('掌櫃的擦著杯子。\n\n「客官要點什麼？」')?.look, 'keeper');
  assert.equal(who('「讓開。」獨眼龍說。')?.look, 'one_eyed');
  assert.equal(who('你問孫掌櫃：「這藥怎麼賣？」'), undefined, 'what you say yourself is nobody’s portrait');
  assert.equal(who('老乞丐看了你一眼：「坐。」\n\n「你也是來看熱鬧的？」')?.look, 'beggar');
  assert.equal(who('她搖搖頭：「不必了。」', { look: 'lady', sex: '女' })?.look, 'lady');
});

test('the years show on those of the story, and on a wanderer, by how long they have to live', () => {
  const s = fresh(6);
  const at = (id, year) => yearsOn(s.npcs[id], (year - 3012) * 360);
  for (const id of Object.keys(NAMED)) assert.equal(at(id, 3012), 0, `${NAMED[id].name} is drawn as they are when it begins`);
  assert.ok(at('wang_er', 3056) >= 0.75, '王二 at sixty is an old man');
  assert.ok(at('wang_er', 3016) === 0, 'at twenty he is not');
  assert.ok(at('zhao_hu', 3050) >= 0.5);
  s.npcs.lin_chen.realm = 2; // (as he is by then)
  assert.equal(at('lin_chen', 3050), 0, 'a cultivator keeps their face');
  const n = genNpc(s, 'sanxiu');
  n.realm = 1;
  n.born = s.day - 20 * 360;
  assert.ok(!looksOld(n));
  assert.ok(yearsOn(n, s.day + 70 * 360) > yearsOn(n, s.day));
  n.born = s.day - 112 * 360;
  n.metDay = s.day;
  assert.ok(looksOld(n), 'a 散修 of a hundred and twelve is met as an old one');
  // the 鮫人 do not grow old as people do
  const fish = LOOKS.a_lian;
  assert.equal(greyLook(fish, 1), fish);
  // from one frame to the next it is the same look (a card or a figure is kept by it)
  const w = s.npcs.wang_er;
  assert.equal(lookOfAge(w, 44 * 360), lookOfAge(w, 44 * 360));
  assert.notEqual(lookOfAge(w, 44 * 360), LOOKS.wang_er);
  assert.ok(strangerLook(n));
});

test('what the words say of a face is on it', () => {
  assert.ok(moodOf('他笑了笑，沒有說話。').mood.smile > 0 || moodOf('他笑了笑。').mood.smile > 0);
  assert.ok(moodOf('她皺起眉。').mood.knit > 0.5);
  assert.equal(moodOf('他搖了搖頭。').act, 'shake');
  assert.equal(moodOf('老人點點頭。').act, 'nod');
  assert.deepEqual(moodOf('你笑了。').mood, {}, 'what you do is not on their face');
  assert.deepEqual(moodOf('他說：「她笑起來真好看。」').mood, {}, 'nor what is only spoken of');
  assert.equal(speechOf('山上很靜。'), 0);
  assert.ok(speechOf('「走。」') > 0.4 && speechOf(`「${'長'.repeat(400)}」`) <= 2.2);
});

test('someone standing there breathes, blinks and speaks, in numbers that are numbers', () => {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const a = createActor(named('sun_zg'), { rand });
  a.page('孫掌櫃點點頭：「你要的藥，我這裡有。坐下來慢慢說。」', true);
  let blinks = 0;
  let spoke = 0;
  let shut = false;
  for (let t = 0; t < 30; t += 1 / 30) {
    if (Math.abs(t - 12) < 0.02) a.look(1, -1);
    const p = a.step(1 / 30);
    for (const v of [p.t, p.breath, ...Object.values(p.turn), ...Object.values(p.mood).flat()]) assert.ok(Number.isFinite(v));
    assert.ok(Math.abs(p.turn.yaw) < 0.5 && Math.abs(p.turn.nod) < 0.5, 'a head turns no further than a neck lets it');
    if (p.mood.open < 0.3 && !shut) blinks += 1;
    shut = p.mood.open < 0.3;
    if (t < 3 && p.mood.mouth > 0.2) spoke += 1;
  }
  assert.ok(blinks >= 4 && blinks <= 20, `${blinks} blinks in half a minute`);
  assert.ok(spoke > 5, 'the mouth moves while there is speaking');
  // one who has asked for no motion gets a picture
  const b = createActor(named('sun_zg'), { still: true, rand });
  b.page('「坐。」', true);
  assert.deepEqual(b.step(0.1), b.step(5));
});

test('behind them is the country they stand in, by its hour', () => withCanvas(() => {
  const tones = new Set();
  for (const map of ['donghuang', 'nanling', 'ximo', 'beiyuan', 'zhongzhou', 'tianyan', 'wuhai', 'guixu', 'tianqing', 'nowhere']) {
    for (const hour of [0, 5.5, 12, 18.5, 23]) {
      const tone = toneOf(hour);
      tones.add(tone.id);
      const g = fakeContext({ width: 660, height: 744 });
      paintWash(g, 660, 744, { tint: [90, 60, 60], seed: 12, k: 2, map, tone });
      assert.equal(g.depth, 0, map);
    }
  }
  assert.equal(tones.size, 4, 'night, dawn, day and dusk');
}));
