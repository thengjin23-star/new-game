// (3.2) 衍九 in the third 重 of the thunder, set up for a test (yanjiu.test.js: what he does; yanlook.test.js: how it looks and sounds).
import assert from 'node:assert/strict';
import * as CB from '../src/world/combat.js';
import { callDown } from '../src/world/leijie.js';
import { setGuard } from '../src/world/guard.js';
import { continueEvent } from '../src/core/events.js';
import { clouded, cloudOf, play } from './jiekit.js';
import { MEADOW, pickText } from './helpers.js';

export const OUT = { region: 'wilds', at: MEADOW };
const THREE = ['yan_jiu', 'bu_qiao', 'yun_niang'];

/** You have sat at their fire (told: and he has said what he means to do; promised: and you, that you will take his star through). */
export function knows(s, { told = true, promised = false, favor = 45 } = {}) {
  s.flags.hm_met = true;
  for (const id of THREE) Object.assign(s.npcs[id], { met: true, named: true, favor, metDay: s.day - 3600 });
  if (told || promised) s.vars.yj = { told: s.day - 30, said: promised ? 'gate' : 'come', ...(promised ? { promise: s.day - 30 } : {}) };
  return s;
}
export const him = (s) => (CB.combatOf(s).beasts || []).find((b) => b.npcId === 'yan_jiu' && b.state !== 'vanished') || null;
/** Nothing that happens to you lasts. */
export const whole = (s) => {
  const me = CB.combatOf(s).me;
  if (me) Object.assign(me, { hp: me.cap, shield: 0, numb: 0, poison: null });
};
/** Under the thunder (met, told, promised: what there is between you and him; guard: who sits by; before: done to the life before it falls). */
export function inThunder({ met = true, told = true, promised = false, guard = null, before = null, ...opts } = OUT) {
  const s = clouded({ ...OUT, ...opts });
  if (met) knows(s, { told, promised });
  if (guard) {
    Object.assign(s.npcs[guard], { alive: true, met: true, favor: 90 });
    setGuard(s, guard);
  }
  before?.(s);
  callDown(s);
  play(s, 0.5, () => null, (x) => void whole(x));
  assert.ok(cloudOf(s), 'over you');
  return s;
}
/** The first two 重 behind you: he comes, or he does not. */
export function third(s) {
  const b = cloudOf(s);
  b.hp = Math.min(b.hp, b.maxHp * (b.R.phases[1].at + 0.01));
  play(s, 6, () => null, (x) => {
    whole(x);
    return !!x.pending || cloudOf(x).hp < cloudOf(x).maxHp * (b.R.phases[1].at - 0.07);
  });
  return s;
}
/** He has come, and it has come to blows. */
export function fighting(opts = {}) {
  const s = third(inThunder(opts));
  assert.equal(s.pending?.id, 'yj_thunder');
  pickText(s, '來吧');
  continueEvent(s);
  play(s, 0.2, () => null, (x) => void whole(x));
  assert.ok(him(s), 'there he is');
  return s;
}
/** On to the end of it, unhurt. */
export function through(s, secs = 90, see = null, brain = () => null) {
  play(s, secs, brain, (x) => {
    whole(x);
    see?.(CB.combatOf(x));
    return !x.jie || !!x.pending;
  });
}
/** The cloud does nothing for now. */
export const hush = (s) => {
  const b = cloudOf(s);
  for (const id of Object.keys(b.cds)) b.cds[id] = 99;
  if (b.state === 'windup') Object.assign(b, { state: 'chase', st: 0, move: null, zones: null });
};
/** He does this next, and only this. */
export function makes(s, move, secs = 4) {
  const b = him(s);
  b.moves = [move];
  b.cds = { [move]: 0 };
  Object.assign(b, { state: 'chase', st: 0, move: null, zones: null });
  const ok = play(s, secs, () => null, (x) => {
    whole(x);
    hush(x);
    return him(x)?.state === 'windup' && him(x).move === move;
  });
  assert.ok(ok, `${move}: he does not`);
  return him(s);
}
