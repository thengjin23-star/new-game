// (3.0) Names over people and places, for both views: none lies over another (候門坡 has three people and seven things
// round one fire, and a name half under another cannot be read).

const ORDER = { this: 0, who: 1, scene: 2, where: 3 };

/** How far aside a name may be moved, and how many lines up: further, and you would not know whose it is. */
const ASIDE = 30;
const UP = 2;

/**
 * Where each name goes. list: { x, y (the middle of it), w, text, a (how plain), kind } — kind: 'this' (what the act
 * button is on), 'who' (a person), 'scene', 'where' (a place). They are set down in that order, whoever is in front
 * first. One that would lie on another is moved as little as will do: aside, or up a line or two. With no room even
 * then, a place's is left out (walk up to it, and it is 'this'); anyone else's stays where it was. Nothing in the order
 * hangs on how far off you are, so names do not change places as you walk.
 * ((3.1) you: where you are on the screen, { x, y (the middle), w, h } — no name lies over you either: it goes beside,
 * or over your head.)
 */
export function placeNames(list, h, you = null) {
  const out = [];
  const onYou = (x, y, w) => you && Math.abs(x - you.x) * 2 < you.w + w && Math.abs(y - you.y) * 2 < you.h + h;
  const sorted = [...list].sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || b.y - a.y || a.x - b.x);
  for (const r of sorted) {
    let best = null;
    for (let k = 0; k <= UP; k++) {
      const y = r.y - k * (h + 1);
      const row = out.filter((q) => Math.abs(q.y - y) < h);
      const free = (x) => row.every((q) => Math.abs(q.x - x) * 2 >= q.w + r.w);
      // where it was, or just beside whatever is in the way
      const spots = [r.x, ...row.flatMap((q) => [q.x - (q.w + r.w) / 2 - 1, q.x + (q.w + r.w) / 2 + 1])];
      for (const x of spots) {
        const cost = Math.abs(x - r.x) + k * (h + 8);
        if (Math.abs(x - r.x) <= ASIDE && (!best || cost < best.cost) && free(x) && !onYou(x, y, r.w)) best = { x, y, cost };
      }
    }
    if (!best && onYou(r.x, r.y, r.w)) best = { x: r.x, y: you.y - (you.h + h) / 2 - 1, cost: 1 };
    if (best) out.push(best.cost ? { ...r, x: best.x, y: best.y } : r);
    else if (r.kind !== 'where') out.push(r);
  }
  return out;
}

/** Draw them: ink on a slip of paper. size: of the letters; h: of the slip. */
export function drawNames(ctx, list, { font, size, h, pad = 8, line = 0.6, paper = 0.82, you = null }) {
  ctx.font = `700 ${size}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const r of list) r.w = ctx.measureText(r.text).width + pad;
  for (const { x, y, w, text, a } of placeNames(list, h, you)) {
    ctx.fillStyle = `rgba(239,233,219,${paper * a})`;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeStyle = `rgba(35,32,27,${0.35 * a})`;
    ctx.lineWidth = line;
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = `rgba(35,32,27,${a})`;
    ctx.fillText(text, x, y + 0.5);
  }
}
