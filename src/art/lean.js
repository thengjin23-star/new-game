// The view leaning toward what is only ever seen from afar (world/explore.js farSight: 玄微 on the reef in 歸墟, from the
// rim of it): both you and it in the picture, and it clear of what is under the right thumb. Shared by both views.

/** How far from the middle it comes to stand, and how far from the middle you may be left, of half the picture. */
const SHOW = 0.55;
const KEEP = 0.55;

/** How far the view moves off you, toward it. far: farSight's; (x, y): you; hw, hh: half of what the view takes in. */
export function leanTo(far, x, y, hw, hh) {
  if (!far) return [0, 0];
  const one = (d, h) => Math.sign(d) * Math.min(Math.max(0, Math.abs(d) - SHOW * h), KEEP * h) * far.k;
  return [one(far.x - x, hw), one(far.y - y, hh)];
}

/** The zoom at which both of you are in the picture (W, H: its size at zoom 1); a wide picture has room as it is. */
export function roomFor(far, x, y, W, H) {
  if (!far || far.k < 1) return Infinity;
  const need = Math.max(Math.abs(far.x - x) / (W / 2), Math.abs(far.y - y) / (H / 2)) / (SHOW + KEEP);
  return need > 0 ? 1 / need : Infinity;
}
