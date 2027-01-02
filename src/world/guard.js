// (2.1) 護法 (docs/2.1命中注定做法.md 四; 修煉體系.md 「護法與同修」): one who trusts you enough sits outside while you
// sit inside — 蘇清瑤 (alive after the night), 葉孤寒, 蕭七, 燈叟, (3.2) 不鞘 and 雲娘 of 候門坡. With one keeping watch, a
// great gate goes a little easier (+6%), and no beast breaks in on your seclusion. The 心魔劫 you still fight alone; (3.2) under
// the 雷劫 they sit by, and when 衍九 comes, those who can fight get up (world/yanfight.js). (北原's 寒衣, at the knot of the
// veins, is as she always was: core/cultivation.js.)

/** Who can keep watch for you, how much they must think of you; jie: what they will do under 化神's 雷劫 (how it is done: world/yanfight.js). */
export const GUARDS = {
  su_qingyao: { favor: 40, jie: '雷劫的時候，她坐在你旁邊。有人走過來，她會站起來。' },
  ye_guhan: { favor: 40, jie: '雷劫的時候，他坐在你旁邊。有人走過來，他的劍先出鞘。' },
  xiao_qi: { favor: 30, jie: '雷劫的時候，他坐在你旁邊剝花生。有人走過來，先過他那隻手。' },
  deng_sou: { favor: 20, jie: '雷劫的時候，他替你舉著燈。雷要落在哪裡，你早一點看得見。' },
  bu_qiao: { favor: 40, jie: '雷劫的時候，他坐在你旁邊。走過來的要是熟人，他也會站起來。' },
  yun_niang: { favor: 30, jie: '雷劫的時候，她在一邊燒水。每過一重雷，有一碗熱茶。' },
};

/** (3.2) What this one would do under the 雷劫, said beforehand (ui/app.js guardCard). */
export const guardAtThunder = (id) => GUARDS[id]?.jie || '';

/** How much a guardian adds at a great gate. */
export const GUARD_EDGE = 0.06;

/** Can this one keep watch for you now (met, alive, thinking well enough of you)? */
export function canGuard(s, id) {
  const G = GUARDS[id];
  const n = s.npcs?.[id];
  return !!G && !!n && n.alive !== false && !!n.met && (n.favor || 0) >= G.favor;
}

/** Those who would keep watch for you now. */
export function guardsFor(s) {
  return Object.keys(GUARDS).filter((id) => canGuard(s, id));
}

/** The one you asked to keep watch, if they still would (null: nobody). */
export function guardOf(s) {
  const id = s.vars?.guard;
  return id && canGuard(s, id) ? id : null;
}

/** Ask one to keep watch (null: nobody). */
export function setGuard(s, id) {
  s.vars.guard = id && canGuard(s, id) ? id : null;
}
