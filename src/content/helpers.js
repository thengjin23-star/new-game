// Small readers for writing event conditions. They only read state.

import { pools } from '../core/body.js';
import { setFree } from '../world/copies.js';

/** 靈力 you have now. */
export const mpNow = (s) => pools(s).mp;

export const has = (s, id, n = 1) => (s.player.items[id] || 0) >= n;
export const flag = (s, k) => !!s.flags[k];
export const favor = (s, id) => s.npcs[id]?.favor ?? 0;
export const alive = (s, id) => !!s.npcs[id]?.alive;
export const met = (s, id) => !!s.npcs[id]?.met;
export const within = (s, [a, b]) => s.day >= a && s.day < b;
export const known = (s, node) => !!s.nodes[node]?.known;
/** On that map now (world/atlas.js): a thing seen or heard in 東荒 is not seen or heard from 南嶺. */
export const onMap = (s, id) => (s.world?.map || 'donghuang') === id;
export const realmAtLeast = (s, realm, stage = 0) =>
  s.player.realm > realm || (s.player.realm === realm && s.player.stage >= stage);

/** For a choice's `need`: returns a reason string when the player lacks 靈石. */
export const needLs = (n) => (s) => (s.player.ls >= n ? null : `靈石不足（需 ${n}）`);
export const needItem = (id, label) => (s) => (has(s, id) ? null : `需要${label}`);

/** How often somebody of no house is met on the way: (3.1) twice as often, since one of them walked out of a story (world/copies.js). */
export const roaming = (weight) => (s) => weight * (setFree(s) ? 2 : 1);

/** 戰力 a procedural NPC brings to a fight. */
export const npcPower = (npc) => (npc ? 10 + 6 * (npc.stage + 1) + (npc.realm >= 2 ? 80 : 0) : 30);

export const season = (s) => {
  const m = Math.floor((s.day % 360) / 30) + 1;
  return m <= 3 ? 'spring' : m <= 6 ? 'summer' : m <= 9 ? 'autumn' : 'winter';
};

/** 夜裡（戌時以後、寅時以前）. */
export const night = (s) => (s.tod ?? 12) >= 19.5 || (s.tod ?? 12) < 5;

/** Deterministic variant for flavor text, so a reload shows the same words. */
export const variant = (s, list, salt = 0) => list[Math.abs((s.day * 7 + salt * 13) | 0) % list.length];
