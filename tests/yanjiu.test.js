// (3.2) 衍九 (docs/3.2化神做法.md 二): in the third 重 of 化神's 雷劫 there is a moment when nobody is in your body. He says
// beforehand that he will come for it then, and he comes. The rules: world/yanjiu.js; the fight: world/yanfight.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { BEAST_MOVES } from '../src/content/moves.js';
import { callDown, groundAt } from '../src/world/leijie.js';
import { canGuard } from '../src/world/guard.js';
import { yanPower } from '../src/world/yanjiu.js';
import { continueEvent, pickEvent, startEvent } from '../src/core/events.js';
import { migrate, serialize } from '../src/core/save.js';
import { nextGoal } from '../src/world/guide.js';
import { NODES } from '../src/world/map.js';
import { DT, atGate, cloudOf, fed, play } from './jiekit.js';
import { OUT, fighting, him, hush, inThunder, knows, makes, third, through, whole } from './yankit.js';
import { finish, pickText } from './helpers.js';

const BAD = /undefined|NaN|\[object|=>|\$\{|null/;
const words = (s) => [s.pending?.title, s.pending?.text, s.pending?.result?.text, ...(s.pending?.choices || []).map((c) => c.text)].filter(Boolean).join('\n');

// ── he tells you first ──

test('he says it beforehand: to one of 元嬰後期, once', () => {
  const s = knows(atGate({ region: 'houmen' }), { told: false });
  const call = () => pickEvent(s, 'visit', 'houmen', { npc: 'yan_jiu' });
  s.player.stage = 1;
  assert.equal(call(), 'yj_visit', '元嬰中期: not yet');
  s.player.stage = 2;
  assert.equal(call(), 'yj_told');
  startEvent(s, 'yj_told', { npcId: 'yan_jiu' });
  const read = [];
  while (s.pending && read.length < 8) {
    read.push(words(s));
    if (s.pending.result) continueEvent(s);
    else if (s.pending.choices.some((c) => /那你來/.test(c.text))) pickText(s, '那你來');
    else if (s.pending.choices.length) pickText(s, s.pending.choices[0].text);
    else continueEvent(s);
  }
  assert.match(read.join('\n'), /元嬰.*離/s);
  assert.match(read.join('\n'), /我會來/);
  assert.doesNotMatch(read.join('\n'), BAD);
  assert.equal(s.vars.yj.told, s.day);
  assert.equal(s.vars.yj.said, 'come');
  assert.equal(call(), 'yj_visit', 'he does not say it twice');
  const past = knows(atGate({ region: 'houmen' }), { told: false });
  past.player.realm = 5;
  past.player.stage = 0;
  assert.notEqual(pickEvent(past, 'visit', 'houmen', { npc: 'yan_jiu' }), 'yj_told');
});

test('there are three answers to it, and one of them is a promise', () => {
  const answer = (...picks) => {
    const s = knows(atGate({ region: 'houmen' }), { told: false });
    startEvent(s, 'yj_told', { npcId: 'yan_jiu' });
    for (let k = 0; k < 10 && s.pending; k++) {
      const next = picks.find((p) => !s.pending.result && s.pending.choices.some((c) => c.text.includes(p)));
      if (s.pending.result) continueEvent(s);
      else if (next) pickText(s, next);
      else if (s.pending.choices.length) pickText(s, s.pending.choices[0].text);
      else continueEvent(s);
      assert.doesNotMatch(words(s), BAD);
    }
    assert.equal(s.pending, null);
    return s.vars.yj;
  };
  assert.equal(answer('那你來').said, 'come');
  assert.equal(answer('請人守著').said, 'guard');
  const gate = answer('做什麼', '替你帶');
  assert.equal(gate.said, 'gate');
  assert.ok(gate.promise != null);
});

test('he has something to say to you: the line at the top says so, till he has', () => {
  const s = knows(atGate({ region: 'houmen' }), { told: false });
  s.player.xw = 0;
  s.player.stage = 2;
  const keys = (x) => {
    const g = nextGoal(x);
    return g.key;
  };
  assert.equal(keys(s), 'yj:told');
  s.vars.yj = { told: s.day, said: 'come' };
  assert.notEqual(keys(s), 'yj:told');
});

// ── he comes ──

test('he comes in the third 重, not before: a card, and everything stops', () => {
  const s = inThunder();
  let early = false;
  play(s, 60, () => null, (x) => {
    whole(x);
    if (x.pending) return true;
    if (him(x)) early = true;
    return false;
  });
  assert.ok(!early);
  assert.equal(s.pending?.id, 'yj_thunder');
  assert.equal(cloudOf(s).phase, 2);
  assert.match(s.pending.text, /我說過我會來/);
  assert.doesNotMatch(words(s), BAD);
  const [t, left] = [CB.combatOf(s).t, cloudOf(s).hp];
  play(s, 2);
  assert.deepEqual([CB.combatOf(s).t, cloudOf(s).hp], [t, left], 'the world waits');
});

test('down before the third: he was never there', () => {
  const s = inThunder();
  s.player.items = {};
  s.player.yyRest = s.day;
  CB.combatOf(s).me.hp = 1;
  play(s, 60, () => null, (x) => !x.jie);
  assert.equal(s.vars.lj.how, 'lost');
  assert.equal(s.vars.yj.n, undefined);
  assert.doesNotMatch(s.pending.text, /衍九/);
});

test('one he has never met he asks first — and goes, if you tell him so', () => {
  const s = third(inThunder({ met: false }));
  assert.equal(s.pending?.id, 'yj_thunder');
  assert.match(s.pending.text, /這副身子/);
  assert.doesNotMatch(s.pending.text, /衍九/, 'you do not know his name');
  pickText(s, '現在不行');
  assert.match(s.pending.result.text, /候門坡/);
  continueEvent(s);
  assert.equal(s.jie.yj, 'away');
  through(s);
  assert.equal(s.player.realm, 5);
  assert.equal(him(s), null);
  assert.notEqual(s.npcs.yan_jiu.alive, false);
  finish(s);
  assert.equal(s.vars.yj.end, undefined);
});

test('met, but never told: he says it there and then, with the thunder coming down', () => {
  const s = third(inThunder({ told: false }));
  assert.match(s.pending.text, /衍九/);
  assert.doesNotMatch(s.pending.text, /我說過我會來/);
  assert.doesNotMatch(words(s), BAD);
  assert.ok(s.pending.choices.some((c) => /做什麼/.test(c.text)), 'you can ask');
  pickText(s, '做什麼');
  continueEvent(s);
  assert.doesNotMatch(words(s), BAD);
  for (const t of ['來吧', '替你帶']) assert.ok(s.pending.choices.some((c) => c.text.includes(t)), t);
});

test('come to take it: a little stronger than you are, and no realm above you', () => {
  const s = fighting();
  const b = him(s);
  const P = CB.hero(s).P;
  assert.ok(b.aggro && b.side === 'foe');
  assert.equal(b.gap, 0);
  assert.ok(b.def.power > P && b.def.power <= P * 1.3, `${b.def.power} against ${P}`);
  assert.equal(CB.bossOf(s).name, '衍九');
  assert.ok(CB.fightingPeople(s).has('yan_jiu'), 'not standing at 候門坡 as well');
  assert.equal(s.jie.yj, 'fight');
  assert.equal(s.vars.yj.n, 1);
  // (weaker by a tenth for every time he has gone home hurt)
  assert.equal(yanPower({ vars: { yj: { lost: 1 } } }, 1000), Math.round(yanPower({ vars: {} }, 1000) * 0.9));
});

test('with him there it goes on longer, and no longer than that', () => {
  const s = fighting();
  const t0 = CB.combatOf(s).t;
  through(s);
  const took = CB.combatOf(s).t - t0;
  assert.ok(took > 26 && took < 40, `${took.toFixed(1)}s`);
  assert.equal(s.player.realm, 5);
});

// ── what the thunder makes of him ──

test('he is in the book, and the thunder knows him: one bolt of every volley is for where he stands; the great ones fall on one of you at a time', () => {
  const s = fighting();
  // (what was coming down already, when he came, was meant for you alone; and he has walked since)
  let seen = cloudOf(s).zones;
  let volleys = 0;
  const great = [];
  through(s, 30, (C) => {
    const c = cloudOf(s);
    const b = him(s);
    if (b?.side === 'foe') b.hp = b.maxHp;
    if (c?.state !== 'windup' || !c.zones || c.zones === seen || !b) return;
    seen = c.zones;
    volleys++;
    const M = BEAST_MOVES[c.move];
    const last = c.zones.at(-1);
    const his = Math.hypot(last[0] - b.x, last[1] - b.y) < 12;
    assert.ok(C.on);
    if (M.count > 1) {
      assert.equal(c.zones.length, M.count + 1, 'one more than there would have been');
      assert.ok(his, 'under his feet');
    } else {
      assert.equal(c.zones.length, 1);
      great.push(his ? 'his' : 'yours');
    }
  });
  assert.ok(volleys >= 6, `${volleys}`);
  assert.ok(great.length >= 3, `${great}`);
  great.forEach((g, k) => assert.equal(g, k % 2 ? 'yours' : 'his', `turn and turn about: ${great}`));
});

/** He is at it (his hand going up), and a bolt is marked where he stands; you so far off. Returns whether it got him. */
function caught(s, far) {
  const b = makes(s, 'yj_zhang');
  const w = s.world;
  const c = cloudOf(s);
  const a = Math.atan2(b.y - w.y, b.x - w.x);
  Object.assign(b, { x: w.x + Math.cos(a) * far, y: w.y + Math.sin(a) * far });
  const M = BEAST_MOVES.leiyu;
  Object.assign(c, { state: 'windup', st: 0, move: 'leiyu', wind: M.windup, zones: [[b.x, b.y]], rec: 1, enraged: false });
  const had = b.hp;
  const at = [b.x, b.y];
  const did = { stayed: true };
  play(s, M.windup + 0.2, () => null, (x) => {
    whole(x);
    if (Math.hypot(b.x - at[0], b.y - at[1]) > 20) did.stayed = false;
  });
  return { hit: b.hp < had, ...did };
}

test('you near him, he has eyes for nothing else: the bolt has him in the middle of it. You far off, he looks up, lets his hand drop, and walks', () => {
  const near = caught(fighting(), 90);
  assert.ok(near.hit && near.stayed, JSON.stringify(near));
  const s = fighting();
  E.takeFeed(s);
  const far = caught(s, 230);
  assert.ok(!far.hit && !far.stayed, JSON.stringify(far));
  assert.match(E.takeFeed(s).map((f) => f.text).join('\n'), /抬頭/, 'and you are told what you saw');
});

/** A bolt comes down on him: he cannot step out of it. Returns what it took, as a share of his blood. */
function struck(s) {
  const c = cloudOf(s);
  const b = him(s);
  for (const id of Object.keys(c.cds)) c.cds[id] = 0;
  Object.assign(c, { state: 'chase', st: 0, move: null, zones: null });
  const had = b.hp;
  play(s, 6, () => null, (x) => {
    whole(x);
    if (!him(x) || him(x).state === 'dead') return true;
    if (him(x).hp < had) return true;
    Object.assign(him(x), { state: 'stun', st: 0, stunT: 1, kb: null });
    return !!x.pending;
  });
  return (had - Math.max(0, b.hp)) / b.maxHp;
}

test('a bolt that lands on him takes far more than your hand does', () => {
  const s = fighting();
  const share = struck(s);
  const mine = (CB.hero(s).atk * him(s).taken) / him(s).maxHp;
  assert.ok(share > mine * 3, `${share.toFixed(3)} against ${mine.toFixed(3)}`);
  assert.ok(share < 0.25);
});

test('the thunder can kill him. The stone is all there is left', () => {
  const s = fighting();
  him(s).hp = 2;
  struck(s);
  assert.equal(s.vars.yj.end?.how, 'stone', 'there and then');
  assert.equal(s.npcs.yan_jiu.alive, false);
  through(s);
  assert.equal(s.player.realm, 5);
  assert.match(s.pending.title, /突破成功/);
  continueEvent(s);
  assert.equal(s.pending?.id, 'yj_stone');
  assert.doesNotMatch(words(s), BAD);
  finish(s);
  assert.equal(s.player.items.yan_stone, 1);
});

test('the thunder has the last of him, but most of it was your doing: he owns himself beaten by you', () => {
  for (const mine of [true, false]) {
    const s = fighting();
    const b = him(s);
    Object.assign(b, { maxHp: 9000, hp: 9000 });
    // (blows of your own, till he is down to this much)
    const to = mine ? 2500 : 7000;
    play(s, 30, () => null, (x) => {
      whole(x);
      hush(x);
      Object.assign(b, { state: 'stun', st: 0, stunT: 1, x: x.world.x + 24, y: x.world.y });
      CB.attackCmd(x);
      return b.hp <= to;
    });
    assert.ok(b.hp > 0 && b.hp <= to);
    play(s, 60, () => null, (x) => {
      whole(x);
      if (b.side !== 'foe' || !him(x)) return true;
      const c = cloudOf(x);
      if (c.state !== 'windup') for (const id of Object.keys(c.cds)) c.cds[id] = 0;
      c.hp = c.maxHp * 0.3;
      Object.assign(b, { state: 'stun', st: 0, stunT: 1, kb: null });
      CB.attackRelease(x);
      CB.combatOf(x).me.auto = false;
      return false;
    });
    if (mine) {
      assert.equal(b.state, 'sit');
      assert.equal(s.jie.yj, 'sat');
      assert.notEqual(s.npcs.yan_jiu.alive, false);
    } else assert.equal(s.vars.yj.end?.how, 'stone');
  }
});

/** Hit him, close to, till something comes of it. */
function strikeHim(s, secs = 6) {
  const done = () => him(s)?.state === 'sit' || him(s)?.state === 'dead' || !him(s);
  play(s, secs, () => null, (x) => {
    whole(x);
    hush(x);
    if (done()) return true;
    const b = him(x);
    Object.assign(b, { state: 'stun', st: 0, stunT: 1, x: x.world.x + 24, y: x.world.y, hp: Math.min(b.hp, 3) });
    CB.attackCmd(x);
    return false;
  });
}

test('by your hand he never dies: beaten, he sits down where he is, and the thunder goes on', () => {
  const s = fighting();
  strikeHim(s);
  const b = him(s);
  assert.equal(b.state, 'sit');
  assert.notEqual(s.npcs.yan_jiu.alive, false);
  assert.equal(s.jie.yj, 'sat');
  const left = cloudOf(s).hp;
  let blows = 0;
  play(s, 3, () => null, (x) => {
    whole(x);
    if (him(x)?.state === 'windup') blows++;
  });
  assert.equal(blows, 0, 'he is done');
  assert.ok(cloudOf(s).hp < left, 'the thunder is not');
  // (nor does it look for him any longer: he has nothing left that it wants)
  assert.equal(s.vars.yj.end, undefined);
  through(s);
  assert.equal(s.player.realm, 5);
  continueEvent(s);
  assert.equal(s.pending?.id, 'yj_sat');
});

test('stood out to the end of it: when the thunder stops he sits down', () => {
  const s = fighting();
  // (you keep well away from him, and the thunder does him no harm that lasts)
  const off = () => {
    const b = him(s);
    return b && Math.hypot(b.x - s.world.x, b.y - s.world.y) < 220 ? { x: s.world.x - b.x, y: s.world.y - b.y } : null;
  };
  through(s, 90, () => { if (him(s)?.side === 'foe') him(s).hp = him(s).maxHp; }, off);
  assert.equal(s.player.realm, 5);
  assert.match(s.pending.title, /突破成功/);
  assert.equal(him(s)?.state, 'sit', 'he sits there while it is told');
  continueEvent(s);
  assert.equal(s.pending?.id, 'yj_sat');
  assert.match(s.pending.text, /白/);
  assert.doesNotMatch(words(s), BAD);
  assert.equal(s.npcs.yan_jiu.white, true);
  finish(s);
  play(s, 3, () => null);
  assert.equal(him(s), null, 'and then he goes');
});

test('you fall, and his hand is nearly there: the thunder finds him first. He goes home hurt, and is weaker for it', () => {
  const s = fighting();
  s.player.items = {};
  s.player.yyRest = s.day;
  CB.combatOf(s).me.hp = 1;
  play(s, 60, () => null, (x) => !x.jie);
  assert.equal(s.player.realm, 4);
  assert.match(s.pending.text, /手/);
  assert.match(s.pending.text, /衍九/);
  assert.doesNotMatch(words(s), BAD);
  assert.equal(s.vars.yj.lost, 1);
  assert.notEqual(s.npcs.yan_jiu.alive, false);
  finish(s);
  assert.equal(s.vars.yj.end, undefined);
  // and he comes again
  Object.assign(s.player, { injury: 0, xw: 1400000 });
  s.jie = { kind: 'leijie', day: s.day, until: s.day + 7 };
  callDown(s);
  play(s, 0.5, () => null, (x) => void whole(x));
  third(s);
  assert.equal(s.pending?.id, 'yj_thunder');
  assert.match(s.pending.text, /上一回/);
  assert.doesNotMatch(words(s), BAD);
  pickText(s, '來吧');
  continueEvent(s);
  play(s, 0.2);
  assert.equal(him(s).def.power, yanPower(s, Math.round(CB.hero(s).P)));
  assert.ok(him(s).def.power < yanPower({ vars: {} }, Math.round(CB.hero(s).P)));
});

// ── the promise ──

test('promised: he comes and sits down beside you, and half the thunder is his', () => {
  const s = third(inThunder({ promised: true }));
  assert.equal(s.pending?.id, 'yj_thunder');
  assert.match(s.pending.text, /棋盤/);
  assert.doesNotMatch(words(s), BAD);
  pickText(s, s.pending.choices[0].text);
  continueEvent(s);
  play(s, 0.2, () => null, (x) => void whole(x));
  const b = him(s);
  assert.equal(b.side, 'ally');
  assert.equal(b.state, 'sit');
  assert.ok(Math.hypot(b.x - s.world.x, b.y - s.world.y) < 160, 'beside you');
  let his = 0;
  let all = 0;
  let seen = null;
  through(s, 90, () => {
    const c = cloudOf(s);
    if (him(s)) assert.equal(him(s).state, 'sit', 'he does nothing else');
    if (c?.state !== 'windup' || !c.zones || c.zones === seen || !him(s)) return;
    seen = c.zones;
    if (!BEAST_MOVES[c.move].count) return;
    assert.equal(c.zones.length, BEAST_MOVES[c.move].count, 'no more than there would have been');
    all += c.zones.length;
    his += c.zones.filter(([x, y]) => Math.hypot(x - b.x, y - b.y) < 90).length;
  });
  assert.ok(his / all >= 0.5, `${his} of ${all}`);
  assert.equal(s.player.realm, 5);
  continueEvent(s);
  assert.equal(s.pending?.id, 'yj_star');
  assert.doesNotMatch(words(s), BAD);
  finish(s);
  assert.equal(s.player.items.yan_star, 1);
  assert.equal(s.vars.yj.end.how, 'star');
  assert.equal(s.npcs.yan_jiu.alive, false);
});

test('promised there and then: the same', () => {
  const s = third(inThunder());
  pickText(s, '替你帶');
  continueEvent(s);
  play(s, 0.2, () => null, (x) => void whole(x));
  assert.equal(him(s).state, 'sit');
  assert.ok(s.vars.yj.promise != null);
  assert.equal(s.jie.yj, 'sit');
});

test('with him beside you, and you fall: it had him all the same, and his star is in your hand when you wake', () => {
  const s = third(inThunder({ promised: true }));
  pickText(s, s.pending.choices[0].text);
  continueEvent(s);
  play(s, 0.2);
  s.player.items = {};
  s.player.yyRest = s.day;
  CB.combatOf(s).me.hp = 1;
  play(s, 60, () => null, (x) => !x.jie);
  assert.equal(s.player.realm, 4);
  finish(s);
  assert.equal(s.vars.yj.end?.how, 'star');
  assert.equal(s.player.items.yan_star, 1);
});

// ── how he fights ──

test('the four stones: three sides shut and one open, and the fourth takes whoever is still in there', () => {
  for (const way of ['shut', 'open']) {
    const s = fighting();
    const b = makes(s, 'yj_wei');
    const C = CB.combatOf(s);
    const G = C.cage;
    assert.ok(G && Math.hypot(G.x - s.world.x, G.y - s.world.y) < 3, 'about where you stand');
    assert.equal(G.stones.length, 3);
    const a = way === 'open' ? G.open : G.open + Math.PI;
    const had = CB.hero(s).hp;
    let far = 0;
    let took = 0;
    play(s, 3, () => ({ x: Math.cos(a), y: Math.sin(a) }), (x) => {
      hush(x);
      // (thrown by it, when it has come down: that is not walking out)
      if (C.cage) far = Math.max(far, Math.hypot(x.world.x - G.x, x.world.y - G.y));
      took = had - CB.hero(x).hp;
      return b.state !== 'windup';
    });
    if (way === 'open') {
      assert.ok(far > G.r, 'out');
      assert.equal(took, 0);
    } else {
      assert.ok(far <= G.r + 0.5, `held in: ${far.toFixed(1)} of ${G.r}`);
      assert.ok(took > 0, 'and taken');
    }
    assert.equal(C.cage, null, 'and they are gone');
  }
});

test('a dash does not go through the stones; 瞬移 does', () => {
  const go = (cmd) => {
    const s = fighting();
    makes(s, 'yj_wei');
    const G = CB.combatOf(s).cage;
    const a = G.open + Math.PI;
    Object.assign(CB.hero(s), { cds: {} });
    assert.ok(cmd(s, [Math.cos(a), Math.sin(a)]));
    play(s, 0.6, () => null, hush);
    return Math.hypot(s.world.x - G.x, s.world.y - G.y) > G.r;
  };
  assert.equal(go(CB.dashCmd), false);
  assert.equal(go(CB.blinkCmd), true);
});

test('his open hand: it draws you in to him; walking hard away you hold your own', () => {
  const run = (away) => {
    const s = fighting();
    const b = makes(s, 'yj_xi');
    const d0 = Math.hypot(b.x - s.world.x, b.y - s.world.y);
    play(s, BEAST_MOVES.yj_xi.windup - 0.1, () => (away ? { x: s.world.x - b.x, y: s.world.y - b.y } : null), (x) => {
      whole(x);
      hush(x);
      return b.state !== 'windup';
    });
    return Math.hypot(b.x - s.world.x, b.y - s.world.y) - d0;
  };
  assert.ok(run(false) < -40, 'drawn in');
  assert.ok(run(true) > -10, 'held');
});

test('worn down, he reaches for it: the longest warning there is, and he stands quite still meanwhile', () => {
  const s = fighting();
  him(s).hp = him(s).maxHp * 0.32;
  struck(s);
  assert.equal(him(s).phase, 1);
  assert.match(fed(s), /掌心/);
  const b = makes(s, 'yj_shou', 8);
  assert.ok(b.wind >= 1.9, `${b.wind}`);
});

// ── who stands by ──

test('不鞘 and 雲娘 would sit by for you as well, if they think enough of you', () => {
  const s = knows(atGate({ region: 'houmen' }), { favor: 20 });
  assert.ok(!canGuard(s, 'bu_qiao') && !canGuard(s, 'yun_niang'));
  s.npcs.yun_niang.favor = 30;
  s.npcs.bu_qiao.favor = 40;
  assert.ok(canGuard(s, 'bu_qiao') && canGuard(s, 'yun_niang'));
  assert.ok(!canGuard(s, 'yan_jiu'), 'not he');
});

const by = (s, id) => (CB.combatOf(s).beasts || []).find((b) => b.npcId === id && b.state !== 'vanished');

test('whoever you asked sits by from the first 重; the thunder is not for them', () => {
  for (const id of ['su_qingyao', 'ye_guhan', 'xiao_qi', 'deng_sou', 'bu_qiao', 'yun_niang']) {
    const s = inThunder({ guard: id });
    const g = by(s, id);
    assert.ok(g, id);
    assert.equal(g.side, 'ally');
    assert.equal(g.state, 'sit');
    assert.ok(CB.fightingPeople(s).has(id), 'not drawn twice');
    const had = g.hp;
    through(s, 15);
    assert.equal(g.hp, had, `${id}: not touched`);
    assert.doesNotMatch(fed(s), BAD);
  }
});

test('when he comes, those who can fight stand up, and he has them to deal with', () => {
  for (const id of ['su_qingyao', 'ye_guhan', 'xiao_qi', 'bu_qiao']) {
    const s = fighting({ guard: id });
    const g = by(s, id);
    assert.notEqual(g.state, 'sit', `${id} is up`);
    assert.match(fed(s), new RegExp(s.npcs[id].name));
    const b = him(s);
    let held = 0;
    let n = 0;
    const had = b.hp;
    through(s, 14, () => {
      if (!him(s) || him(s).state === 'sit') return;
      n++;
      if (him(s).tgt && him(s).tgt !== s.world) held++;
    });
    assert.ok(held > n * 0.2, `${id}: kept him busy ${held} of ${n}`);
    assert.ok(b.hp < had, 'and hurt him');
  }
});

test('燈叟 holds his lamp up: you see where it will fall a little sooner. 雲娘 does not fight: she brings tea', () => {
  const wind = (guard) => {
    const s = inThunder({ guard });
    let got = 0;
    through(s, 12, () => {
      const c = cloudOf(s);
      if (c?.state === 'windup' && c.move === 'leiyu') got = c.wind;
    });
    return got;
  };
  assert.ok(wind('deng_sou') > wind(null) + 0.25);
  const s = inThunder({ guard: 'yun_niang' });
  const me = CB.hero(s);
  me.hp = me.cap * 0.5;
  me.numb = 9;
  const b = cloudOf(s);
  b.hp = b.maxHp * 0.67;
  play(s, 1.5, () => null, hush);
  assert.ok(me.hp > me.cap * 0.6, 'a bowl of it, at the start of a 重');
  assert.equal(me.numb, 0);
  assert.match(fed(s), /茶/);
  // and when he comes she stays where she is
  third(s);
  pickText(s, '來吧');
  continueEvent(s);
  play(s, 1, () => null, (x) => void whole(x));
  assert.equal(by(s, 'yun_niang').state, 'sit');
});

// ── the game closed in the middle; every ground ──

test('closed in the middle of it: the thunder begins again, and he comes again without asking twice', () => {
  const s = fighting();
  const t = migrate(JSON.parse(serialize(s)));
  E.ensureWorld(t);
  play(t, 0.5, () => null, (x) => void whole(x));
  assert.equal(cloudOf(t).phase, 0, 'from the first 重');
  assert.equal(him(t), null);
  third(t);
  assert.equal(t.pending, null, 'nothing is asked');
  play(t, 1, () => null, (x) => void whole(x));
  assert.ok(him(t)?.aggro);
  assert.equal(t.vars.yj.n, 1, 'the same time, not another');
});

test('on any ground: he comes, and there is an end of it', () => {
  for (const region of ['mirror_lake', 'black_forest', 'qingshi_town', 'leize', 'zhuxin', 'iron_mine']) {
    const s = fighting({ region, at: undefined });
    const b = him(s);
    assert.equal(s.vars.yj.n, 1, region);
    assert.ok(b.armed && b.aggro, `${region}: ${groundAt(s)}`);
    let moved = 0;
    let at = [b.x, b.y];
    through(s, 90, () => {
      moved += Math.hypot(b.x - at[0], b.y - at[1]);
      at = [b.x, b.y];
    });
    assert.equal(s.player.realm, 5, region);
    assert.ok(moved > 60, `${region}: he can move about (${moved.toFixed(0)})`);
    finish(s);
  }
  assert.ok(NODES.leize && DT > 0);
});
