// 落星原 (3.0, docs/3.0天傾做法.md 五): a star is a name; when its person is gone it comes down, and it comes down here.
// Who of the people you knew has gone, and how: read out of the save as it stands, nothing kept of its own.
//
// Imports next to nothing: the map's own data asks it which stars lie where (world/maps/tianqing.js), before the rest of
// the world is there to be asked.

import { dayAt } from '../core/calendar.js';
import { YAN, yanCarried } from './yanjiu.js';

/** How many stars you can find of your own dead (maps/tianqing.js: ls_star_0 …), the earliest gone first. */
export const STAR_SLOTS = 30;

/**
 * (3.1) The graves of the people of the story (world/lives.js): is this one's to be seen here? Only if you knew them; and
 * where they went (one who might have been in either of two places lies in the one he went from).
 */
export const liesHere = (id, at = null) => (s) => {
  const n = s.npcs?.[id];
  return !!(s.vars?.lives?.gone?.[id] && n?.met && (!at || n.wentAt === at));
};

/** Where a save has no day for it, about when a named one went (their stories did not always write it down). */
const GONE_DAY = {
  // (坐化 in the spring of 三〇一六; or, given twenty more years, at his second try at 築基 two or three years on)
  song_he: (s) => dayAt(s.flags.songhe_saved ? 7 : 4, 4, 1),
  wang_er: () => dayAt(45, 1, 1),
  // (生死約戰: 三〇二〇年九月十五, world/arcs.js WINDOWS.duel)
  lin_chen: () => dayAt(8, 9, 15),
};

/** How someone went who is not of the story: 'age' | 'road' | 'you' — kept on them since 3.0; before that, read out of the word of it. */
export function wentHow(s, n) {
  if (n.went) return n.went;
  const word = (s.rumors || []).find((r) => r.ref === n.id && /壽元耗盡|死在了/.test(r.text));
  if (word) return /壽元耗盡/.test(word.text) ? 'age' : 'road';
  // (no day kept, no word of it: by your own hand, on the road — content/events/forest.js)
  return n.diedDay == null ? 'you' : 'age';
}

/**
 * The people you knew who are gone, the earliest first: [{ id, n (the person), day, torn, gen }]. torn: struck out on the
 * night of the blood moon — no star of theirs ever fell; there is only a pit. (3.1) gen: those who kept a place after
 * someone of the story, and have gone in their turn (world/heirs.js: known well, they are remembered) — which of the line.
 */
export function goneOf(s) {
  const out = [];
  for (const [id, n] of Object.entries(s.npcs || {})) {
    if (n.alive || !n.met) continue;
    // ((3.2) a star in your sleeve does not lie on the plain)
    if (id === YAN && yanCarried(s)) continue;
    out.push({ id, n, day: n.diedDay ?? (n.named ? GONE_DAY[id]?.(s) : n.metDay) ?? 0, torn: !!n.nightTorn });
  }
  for (const x of s.vars?.lives?.past || []) {
    out.push({ id: `${x.id}#${x.gen}`, n: { ...x, alive: false, met: true, went: 'age' }, day: x.day, torn: false, gen: x.gen });
  }
  return out.sort((a, b) => a.day - b.day || (a.id < b.id ? -1 : 1));
}

/** Those of them you can find here: the named always, the rest by how well you knew them, up to the slots there are. */
export function starsOf(s) {
  const all = goneOf(s);
  if (all.length <= STAR_SLOTS) return all;
  const kept = new Set(
    [...all]
      .sort((a, b) => !!b.n.named - !!a.n.named || Math.abs(b.n.favor || 0) - Math.abs(a.n.favor || 0) || b.day - a.day)
      .slice(0, STAR_SLOTS)
      .map((x) => x.id)
  );
  return all.filter((x) => kept.has(x.id));
}

/** The star in slot i (null: nothing there). */
export const starAt = (s, i) => starsOf(s)[i] || null;
