// (2.1) 神通格 (docs/2.1命中注定做法.md 四): which 神通 you know, and which one is in the 神通格. The 格 opens at 元嬰;
// 瞬移 comes with it, 法相 with 《潮生訣》, 踏浪 from 阿漣 (whom the sea taught). The moves themselves: world/combat.js
// (瞬移, 法相 in a fight; 瞬移 out in the world too) and world/explore.js (踏浪).

import { SHENTONG, SHEN_ORDER } from '../content/shentong.js';

/** The realm the 神通格 opens at (元嬰). */
export const SHEN_REALM = 4;

/** Do you know this 神通? */
export function knowsShen(s, id) {
  const p = s.player;
  if (id === 'shunyi') return p.realm >= SHEN_REALM;
  if (id === 'faxiang') return p.realm >= SHEN_REALM && ((p.techs || []).includes('chaosheng') || p.tech === 'chaosheng');
  if (id === 'talang') return !!s.flags?.talang_learned;
  return false;
}

/** The 神通 you know, in order. */
export function shenKnown(s) {
  return SHEN_ORDER.filter((id) => knowsShen(s, id));
}

/** Is the 神通格 open (元嬰 and past)? */
export function shenOpen(s) {
  return s.player.realm >= SHEN_REALM;
}

/** Those you could put in the 神通格 (the ones of a fight). */
export function shenChoices(s) {
  return shenOpen(s) ? shenKnown(s).filter((id) => SHENTONG[id].fight) : [];
}

/** What is in the 神通格: the one you chose, if you still can; else the first you know (null: the 格 is shut). */
export function shenOf(s) {
  const list = shenChoices(s);
  if (!list.length) return null;
  return list.includes(s.player.shen) ? s.player.shen : list[0];
}

/** Put one in the 神通格. */
export function setShen(s, id) {
  if (shenChoices(s).includes(id)) s.player.shen = id;
}
