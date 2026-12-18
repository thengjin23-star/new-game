// 生死約戰 (1.1): 天元三千零二十年九月十五, outside the gate of 天劍宗 — 葉孤寒,
// first on the 天驕榜, and 林塵, third, under a 生死狀 that 謝家 put up. 謝家's
// tea is poisoned. The 命簿 has written it already: 林塵 loses, 葉孤寒 will not
// kill him (the first of their three fights). 沈清歌's letter, there in time,
// or a word to him of the 軟筋散 bought at the 鬼市, and he does not drink —
// a fair bout, and it is even. And there is a way to see him dead (content/
// events/zhongzhou.js zz_duel; offscreen, world/arcs.js recurring).

/** How it went: 'draw' (he did not drink), 'ye' (as the 命簿 has it), 'lin_dead' (it did not stop at the 命簿). */
export function resolveDuel(s, how) {
  if (s.flags.duel_done) return;
  s.flags.duel_done = true;
  s.vars.duel = how;
  const lin = s.npcs.lin_chen;
  if (how === 'lin_dead' && lin) {
    lin.alive = false;
    lin.loc = null;
    s.flags.lin_dead = true;
  }
}

/** How it went (null: not yet, or never). */
export const duelOf = (s) => (s.flags.duel_done ? s.vars.duel || 'ye' : null);

/**
 * (2.1) The second of their three fights: 天元三千零二十六年九月十五, by 天劍宗's 劍池. The 命簿 has 葉孤寒's page
 * as 「與林塵三戰，一勝、一負、一平」: the first was his (or, if you changed it, even) — so the book has the second
 * even, or, the first having gone even, 葉孤寒's. 林塵 without the black ring (he threw it into the river at your
 * word) fights it as they truly stand: 葉孤寒's. how: 'draw' | 'ye'.
 */
export function duel2As(s) {
  if (s.flags.lin_ring_thrown) return 'ye';
  return duelOf(s) === 'draw' ? 'ye' : 'draw';
}

/** Is there a second fight to be had (both alive, the first fought between them)? */
export function duel2Due(s) {
  const first = duelOf(s);
  return (first === 'ye' || first === 'draw') && !!s.npcs.lin_chen?.alive && !!s.npcs.ye_guhan?.alive && !s.flags.duel2_done;
}

/** The second fight, settled. */
export function resolveDuel2(s, how) {
  if (s.flags.duel2_done) return;
  s.flags.duel2_done = true;
  s.vars.duel2 = how;
}

/**
 * (2.2) The third of their three fights: 天元三千零四十年九月十五, on the bank at 鶴歸渡, where the book's ink and the
 * river's water meet (docs/2.2擺渡人做法.md 四). The book fills in what the first two left of 「一勝、一負、一平」 —
 * as a rule 林塵's win: what was changed in the first two, it makes up here.
 */
export function duel3Book(s) {
  const got = [duelOf(s), s.vars.duel2];
  return ['lin', 'ye', 'draw'].find((x) => !got.includes(x)) || 'lin';
}

/**
 * As the two of them truly stand that day, no ink on either wrist: even. (The second, 林塵 without the ring, went
 * 葉孤寒's by half a move; fourteen years of his own work on, he has made up the half.)
 */
export function duel3True() {
  return 'draw';
}

/**
 * How it goes: as the book has it; or, 林塵 without the black ring (or the ink pushed off 葉孤寒's wrist by your
 * hand), as they truly stand. how: 'lin' | 'ye' | 'draw'.
 */
export function duel3As(s, { hand = false } = {}) {
  return s.flags.lin_ring_thrown || hand ? duel3True() : duel3Book(s);
}

/** Is there a third fight to be had (the second fought, both alive)? */
export function duel3Due(s) {
  return !!s.flags.duel2_done && !!s.npcs.lin_chen?.alive && !!s.npcs.ye_guhan?.alive && !s.flags.duel3_done;
}

/** The third fight, settled (hand: you pushed the ink off). */
export function resolveDuel3(s, how, { hand = false } = {}) {
  if (s.flags.duel3_done) return;
  s.flags.duel3_done = true;
  s.vars.duel3 = how;
  if (hand) s.flags.duel3_hand = true;
}
