// (2.1) 護法 (docs/2.1命中注定做法.md 四; 修煉體系.md 「護法與同修」): one who trusts you enough sits outside while you
// sit inside — 蘇清瑤 (alive after the night), 葉孤寒, 蕭七, 燈叟. With one keeping watch, a great gate goes a little
// easier (+6%), and no beast breaks in on your seclusion. The 心魔劫 you still fight alone. (北原's 寒衣, at the knot of
// the veins, is as she always was: core/cultivation.js.)

/** Who can keep watch for you, and how much they must think of you. */
export const GUARDS = {
  su_qingyao: { favor: 40 },
  ye_guhan: { favor: 40 },
  xiao_qi: { favor: 30 },
  deng_sou: { favor: 20 },
};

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
