// 故事裡的戰鬥: fought out where you stand, with those the story names, and
// the story picks up the way the fight went.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { startEvent, choose, continueEvent } from '../src/core/events.js';
import { serialize, parseSave, migrate } from '../src/core/save.js';
import { stageScene, meetScene } from '../src/world/director.js';
import { FOES } from '../src/content/foes.js';
import { BEAST_MOVES, PILL_CD } from '../src/content/moves.js';
import { ITEMS } from '../src/content/items.js';
import { EVENT_LIST } from '../src/content/index.js';
import { useMap } from '../src/world/atlas.js';
import { BEASTS } from '../src/world/places.js';
import { nearestOpen } from '../src/world/terrain.js';
import { fresh, resolvePending } from './helpers.js';

const DT = 1 / 30;
const MEADOW = [1426, 3782];

/** A cultivator on open ground by day, with nothing on screen. */
function ready(seed, realm = 1, stage = 6) {
  const s = fresh(seed);
  Object.assign(s.player, { realm, stage, weapon: 'chaidao', arts: [], tech: null, injury: 0 });
  E.placeAt(s, ...MEADOW);
  resolvePending(s);
  s.tod = 14;
  CB.hero(s).hp = CB.hero(s).cap;
  return s;
}

/** Fight on — striking at whoever is nearest, or standing there — until the story has something to say. */
function fightOn(s, secs = 90, strike = true) {
  for (let t = 0; t < secs && !s.pending && !s.dead; t += DT) {
    if (strike) CB.attackCmd(s);
    E.step(s, DT, null);
  }
}

/** Start an event and choose to fight; the first frame after puts them in front of you. */
function fight(s, id) {
  startEvent(s, id);
  const c = s.pending.choices.find((x) => x.fight);
  assert.ok(c && !c.disabled, `${id} has a fight to choose`);
  choose(s, c.i);
  assert.equal(s.pending, null, 'no dice: the card goes, and it is fought');
  assert.ok(s.rtFight?.story);
  E.step(s, DT, null);
  return CB.beastsInWorld(s, 2000).filter((b) => b.story);
}

test('every fight in the stories is fought where you stand: those in it exist and can fight, and it ends either way', () => {
  let n = 0;
  const S = fresh(1);
  for (const ev of EVENT_LIST) {
    const steps = ev.steps || { start: { choices: ev.choices } };
    for (const [sid, st] of Object.entries(steps)) {
      for (const c of st.choices || []) {
        if (!c.fight) continue;
        n++;
        const where = `${ev.id}.${sid} 「${c.text}」`;
        assert.equal(c.check?.kind, 'power', `${where} keeps its 戰力 difficulty`);
        assert.ok(c.ok && c.fail, `${where} has both endings`);
        // (a fight may be made as it starts, from what the story knows: 2.1's rival, by his name; (2.3) 墨色的你, from
        // your page as it stands)
        const spec = typeof c.fight === 'function' ? c.fight({ data: {} }, S) : c.fight;
        for (const [kind] of [...spec.foes, ...(spec.allies || [])]) {
          assert.ok(FOES[kind]?.rt, `${where}: ${kind} fights in real time`);
          for (const m of FOES[kind].rt.moves) assert.ok(BEAST_MOVES[m], `${kind}: ${m}`);
        }
      }
    }
  }
  // (23 from the story; 3 more, the rounds of the sect's 大比; 3 in each 秘境; a 獸潮 and a treasure out of the sky;
  // 南嶺's: 阿水 in the 白絲洞; 西漠's: 沙盜 on the caravan road, 禿鷲 in his fort, the 石翁仲 at the 星門;
  // and 北原's: the 冰麟 on the knot of the veins; 中州's (1.0): three on the 天驕榜's 擂台, 蘇清瑤's reckoning,
  // the stone beast of the old observatory, the watch that brings you down out of the sky over 臨江城;
  // 1.1: 龍脊嶺's mine — what crawls in the gallery, either house's men at the 靈眼, and 謝家老祖; 天劍宗's
  // gatekeeper for a 客卿, the 試劍崖, and the 劍靈 of the sword pool; 1.2: the 關兵 on the hills round 官道關,
  // the 禁軍 who bring you down out of the capital's sky, the 禁軍 on the 御階 (through them, or caught by them in
  // the dark), the 星衛 at the 抄本閣 and at the top of the peak, the 皇陵's 贔屭, the 京兆府's men asking for papers;
  // 1.3: up 玉指峰 on the night of the blood moon — the 禁軍 on the 御階, the 星衛 and a 朱墨傀 before 欽天監, the 星衛 on the 天梯;
  // and on its top after: the 獬豸 that keeps it, and 衛長庚; 2.0: the 蜃 on 蜃樓島; 2.1: the rival the 命簿
  // wrote for you, the first time and each time after, the 三年之約, the 大比's three rounds, the stone man in the
  // 秘境 the book opens, and the three on 散修會館's stage; and the 夔 on 龍王廟's cape in a gale or a storm;
  // 2.2: the pirates waiting off 鯨落 for the bone ship, and the 海市之主 on the night of the full moon; and
  // 玉指峰那一夜 — the 朱墨傀 out of the three strokes, 葉孤寒 at your side; 2.3: 墨色的你, at 歸墟's bottom; and at
  // 墨 9, another you, on land at night; 3.0: 不鞘's three strokes, at 候門坡;
  // 3.1: the 白絲洞 again, long after, with nobody left in it to save; 3.2: the old 黿 by the lotus of 雲夢大澤)
  assert.equal(n, 85);
  for (const f of Object.values(FOES)) for (const [, item] of f.loot || []) assert.ok(ITEMS[item], `loot ${item}`);
});

test('choose to fight, and they are in front of you; win, and the story goes on as won', () => {
  const s = ready(5, 1, 7);
  const foes = fight(s, 'zhao_revenge');
  assert.equal(foes.length, 2);
  assert.ok(CB.inCombat(s), 'it comes to blows at once');
  assert.ok(foes.every((b) => b.aggro && b.side !== 'ally'));
  assert.ok(foes.some((b) => b.name === '陰沉的中年人'), 'named as the story names them');
  const w = s.world;
  assert.ok(foes.every((b) => Math.hypot(b.x - w.x, b.y - w.y) < 220), 'up close, as the story has it');
  // the bully you know is the one you fight: not also standing about in town
  assert.ok(CB.fightingPeople(s).has('zhao_hu'));
  fightOn(s);
  const r = s.pending?.result;
  assert.equal(r?.check?.fight, 'win');
  assert.ok(r.check.ok);
  continueEvent(s);
  for (let k = 0; k < 150; k++) E.step(s, DT, null);
  assert.ok(!CB.fightingPeople(s).has('zhao_hu'), 'and when it is over they go on their way');
});

test('lose, and the story goes on as lost: you come to, hurt, not dead', () => {
  const s = ready(6, 0, 0);
  const foes = fight(s, 'town_bully');
  assert.equal(foes.length, 3);
  fightOn(s, 120, false);
  const r = s.pending?.result;
  assert.equal(r?.check?.fight, 'lose');
  assert.ok(!s.dead);
  assert.ok(CB.hero(s).hp >= 1);
});

test('a fight that breaks out where you meet it: the people there are the ones fighting, and yours fight beside you', () => {
  const s = ready(3, 1, 7);
  s.tod = 10;
  // on the road south of the market
  E.placeAt(s, 4010, 3180);
  resolvePending(s);
  const L = E.liveOf(s);
  L.heading = [0.55, 0.85];
  const sc = stageScene(s, L, 'travel_escort');
  assert.ok(sc, 'there was room on the road');
  assert.ok(meetScene(s, L, sc));
  choose(s, s.pending.choices.find((c) => c.fight).i);
  E.step(s, DT, null);
  const all = CB.beastsInWorld(s, 3000).filter((b) => b.story);
  const foes = all.filter((b) => b.side !== 'ally');
  const allies = all.filter((b) => b.side === 'ally');
  assert.equal(foes.length, 3);
  assert.equal(allies.length, 2);
  const people = sc.actors.filter((ac) => ac.side);
  for (const b of all) assert.ok(people.some((ac) => Math.hypot(b.x - ac.x, b.y - ac.y) < 30), `${b.name} stands where one of the scene stood`);
  assert.ok(people.every((ac) => ac.fought), 'and the scene no longer draws them');
  // you stand back: the guards go for the thieves on their own
  fightOn(s, 3, false);
  assert.ok(foes.some((b) => b.hp < b.maxHp), 'the guards land blows');
  fightOn(s);
  assert.equal(s.pending?.result?.check?.fight, 'win');
  // knocked down or not, they are on their feet when it is over
  assert.ok(allies.every((b) => b.state === 'talk'));
});

test('sparring is not to the death: beaten, you are bested (and only the bruise the story tells of); winning, they yield', () => {
  const s = ready(8, 0, 0);
  const [lin] = fight(s, 'town_lin_visit');
  assert.ok(lin && lin.def.spar);
  const said = [];
  for (let t = 0; t < 120 && !s.pending; t += DT) {
    E.step(s, DT, null);
    said.push(...E.takeFeed(s).map((f) => f.text));
  }
  assert.equal(s.pending?.result?.check?.fight, 'lose');
  assert.ok(said.includes('你輸了這一場。'), 'bested, not felled');
  assert.equal(s.player.injury, 1, 'the one bruise the story gives, no more');
  assert.ok(!s.dead);
  const t = ready(9, 1, 6);
  const [lin2] = fight(t, 'town_lin_visit');
  fightOn(t);
  assert.equal(t.pending?.result?.check?.fight, 'win');
  assert.ok(['yield', 'talk'].includes(lin2.state), 'he gives way, alive');
  assert.ok(lin2.hp > 0);
});

test('close the game in the middle of a story fight, and it ends as if you had got away', () => {
  const s = ready(4, 1, 6);
  fight(s, 'valley_cultivators');
  for (let k = 0; k < 20; k++) E.step(s, DT, null);
  assert.ok(CB.inCombat(s));
  const t = parseSave(serialize(s));
  assert.ok(t.rtFight?.on, 'the fight was on when it was saved');
  E.step(t, DT, null);
  assert.equal(t.rtFight, null);
  assert.equal(t.pending?.result?.check?.fight, 'flee');
});

test('a save from when fights were taken in turns: the story waits on the choice again', () => {
  const s = ready(2);
  startEvent(s, 'valley_cultivators');
  const old = JSON.parse(serialize(s));
  old.battle = { units: [], turn: 'me' };
  old.pending.fight = 0;
  const t = migrate(old);
  assert.equal(t.battle, undefined);
  assert.equal(t.pending.fight, null);
  assert.ok(t.pending.choices.some((c) => c.fight && !c.disabled), 'you can choose to fight again');
});

test('a pill in the thick of it: the best you have, used up, one every few breaths; poisoned, the one that clears it', () => {
  const s = ready(7);
  s.player.items = { heal_pill: 2, zhixue_grass: 1, detox_pill: 1 };
  const me = CB.hero(s);
  assert.equal(CB.pillCmd(s), false, 'not while you are whole');
  me.hp = Math.round(me.cap * 0.3);
  assert.equal(CB.pillOf(s), 'heal_pill');
  assert.ok(CB.pillCmd(s));
  assert.equal(s.player.items.heal_pill, 1);
  assert.ok(me.hp > me.cap * 0.7, 'most of your blood back at once');
  me.hp = 10;
  assert.equal(CB.pillCmd(s), false, 'not again so soon');
  for (let t = 0; t < PILL_CD + 0.1; t += DT) E.step(s, DT, null);
  me.poison = { left: 5, dps: 2, tick: 0.5 };
  assert.equal(CB.pillOf(s), 'detox_pill');
  assert.ok(CB.pillCmd(s));
  assert.equal(me.poison, null);
  assert.equal(s.player.items.detox_pill, undefined, 'the last one gone');
});

test('(3.0) one story at a time: in the middle of a story\'s fight nothing else is opened over it (a place, a person); after it, as ever', () => {
  const s = ready(31, 2, 3);
  const inn = E.targetsNear(s, 4000).find((t) => t.kind === 'poi');
  fight(s, 'town_bully');
  assert.ok(s.rtFight?.story && CB.inCombat(s));
  E.takeSignals(s);
  for (const t of [inn, { kind: 'npc', id: 'wang_er' }]) {
    E.interact(s, t);
    assert.equal(s.pending, null, 'no card over the fight');
    assert.equal(E.takeSignals(s).length, 0);
  }
  assert.ok(s.rtFight?.story, 'and the fight still its own');
  s.player.realm = 4;
  fightOn(s, 60);
  assert.ok(s.pending?.result, 'told, as it went');
  resolvePending(s);
  E.interact(s, { kind: 'npc', id: 'wang_er' });
  assert.ok(s.pending, 'and now there is time for him');
});

test('(3.0) a way over that you said yes to is taken, whatever is after you: it is left behind on the bank', () => {
  const s = ready(32, 1, 3);
  // a wolf of the wild, after you
  const def = BEASTS.find((b) => b.id === 'demon_wolf_a');
  E.placeAt(s, ...nearestOpen(s, def.x + 60, def.y + 20, 6));
  resolvePending(s);
  for (let k = 0; k < 600 && !CB.inCombat(s) && !s.pending; k++) {
    const b = CB.beastsInWorld(s, 3000).find((x) => x.uid === def.id);
    E.step(s, DT, b ? { x: b.x - s.world.x, y: b.y - s.world.y } : null);
  }
  assert.ok(CB.inCombat(s), 'a fight on');
  assert.equal(E.crossTo(s, 'crane_ferry'), false, '(no wandering off through it on your own)');
  s.world.cross = 'crane_ferry';
  s.pending = null;
  E.step(s, DT, null);
  assert.notEqual(s.world.map, 'donghuang', 'over');
  assert.ok(!CB.inCombat(s));
  resolvePending(s);
  for (let k = 0; k < 30; k++) E.step(s, DT, { x: 1, y: 0 });
  assert.ok(!s.dead);
  useMap('donghuang');
});
