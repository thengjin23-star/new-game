// (3.1) Which way people are seen: their back to you while they walk up the
// picture, their face the rest of the time. Told from where they were a moment
// ago, so nothing in the world has to know of it.

const went = new Map();

/**
 * Whether we see the back of whoever (id) is now at (x, y). keep: they stay as
 * they stopped (you do; the others turn round to whoever is near).
 */
export function backOf(id, x, y, moving, keep = false) {
  let w = went.get(id);
  if (!w) {
    if (went.size > 400) went.clear();
    went.set(id, (w = { x, y, back: false }));
    return false;
  }
  const dx = x - w.x;
  const dy = y - w.y;
  const d = Math.abs(dx) + Math.abs(dy);
  if (d > 90) {
    // (carried off, or set down somewhere else)
    w.back = false;
    w.x = x;
    w.y = y;
  } else if (d > 1.2) {
    // up and to the side: it takes more to turn away than to stay so
    const up = -dy / (Math.abs(dx) + 1e-6);
    w.back = up > (w.back ? 0.55 : 1.05);
    w.x = x;
    w.y = y;
  } else if (!moving && !keep) w.back = false;
  return w.back;
}

/** Of a crowd in front of a place (the n-th of them), who has their eyes on it, their back to us. way: they all look that way instead. */
export const crowdLooks = (way, n) => !way && n % 4 !== 2;

/** They turn to face you (a blow, a word, sitting down). */
export function faceUs(id) {
  const w = went.get(id);
  if (w) w.back = false;
}
