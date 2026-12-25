// (3.1) What is written over a fight, in both views: who each of them is and how much blood it has left, and the numbers
// that fly off a blow. A fight is small on the screen and quick: words must not lie over each other, nor over you.
//
//   named     — of a pack only one has its name over it (you know the rest by it); whoever you are after always has.
//   placeTags — where each name and bar goes, so that no two lie on each other and none on you.
//   Numbers fly off to the side away from you, up and over, each in a lane of its own.

import { rankOf } from '../world/combat.js';

const PAPER = 'rgba(250,246,236,0.92)';
const BAR = 42;

/** Of these, whose name is written: whoever you are after, people with names of their own, whoever leads; and one of every other kind. */
export function named(list, target = null) {
  const out = new Set(list.filter((b) => b.uid === target || b.npcId || b.lead || b.K?.boss));
  const known = new Set([...out].map((b) => b.name));
  for (const b of list) {
    if (known.has(b.name)) continue;
    known.add(b.name);
    out.add(b);
  }
  return out;
}

const ASIDE = [0, -12, 12, -24, 24];
const UP = [0, 7, 14, 21, 28, 35];

/**
 * list: { x, y (the middle of it), w, h, first (whoever you are after) }. Whoever you are after first, then those in front;
 * each as near to where it belongs as there is room, up or aside; with none, where it was. → for each, [dx, dy], in the
 * order they came. you: where you are on the screen, { x, y, w, h }.
 */
export function placeTags(list, you = null) {
  const set = you ? [you] : [];
  const out = list.map(() => [0, 0]);
  const order = list.map((r, i) => i).sort((i, j) => (list[j].first ? 1 : 0) - (list[i].first ? 1 : 0) || list[j].y - list[i].y || list[i].x - list[j].x);
  for (const i of order) {
    const r = list[i];
    const free = (x, y) => set.every((q) => Math.abs(q.x - x) * 2 >= q.w + r.w || Math.abs(q.y - y) * 2 >= q.h + r.h);
    let best = null;
    for (const up of UP) {
      for (const dx of ASIDE) {
        const cost = Math.abs(dx) + up * 1.2;
        if ((!best || cost < best.cost) && free(r.x + dx, r.y - up)) best = { dx, dy: -up, cost };
      }
    }
    if (best) out[i] = [best.dx, best.dy];
    set.push({ x: r.x + out[i][0], y: r.y + out[i][1], w: r.w, h: r.h });
  }
  return out;
}

export function nameTag(ctx, x, y, text, col, px, font, size = 11) {
  ctx.font = `700 ${size * px}px ${font}`;
  ctx.lineWidth = 3 * px;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PAPER;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = col;
  ctx.fillText(text, x, y);
}

/** A bar of blood: what was just lost pales before it goes. */
function bar(ctx, x, y, wide, high, frac, was, col, px) {
  ctx.fillStyle = 'rgba(28,23,20,0.72)';
  ctx.beginPath();
  ctx.roundRect(x - wide / 2 - px, y - high / 2 - px, wide + 2 * px, high + 2 * px, high / 2 + px);
  ctx.fill();
  const part = (q, c) => {
    if (q <= 0.005) return;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.roundRect(x - wide / 2, y - high / 2, Math.max(high, wide * q), high, high / 2);
    ctx.fill();
  };
  if (was > frac + 0.004) part(was, 'rgba(255,224,176,0.95)');
  part(frac, col);
}

/** How each tag stands now (it goes to its place smoothly): b → { dx, dy, was, t }. */
const at = new WeakMap();

/**
 * Names and bars. foes: [{ b, x, y (over its head, on the screen), ally }]; you: placeTags.
 */
export function drawTags(ctx, foes, { px, font, now, target = null, you = null }) {
  const names = named(foes.filter((q) => !q.ally).map((q) => q.b), target);
  for (const q of foes) {
    const { b } = q;
    const rank = q.ally ? '' : rankOf(b);
    q.text = q.ally ? b.name : names.has(b) ? (rank ? `${b.name}・${rank}` : b.name) : '';
    ctx.font = `700 ${11 * px}px ${font}`;
    q.w = Math.max(BAR * px + 4 * px, q.text ? ctx.measureText(q.text).width + 6 * px : 0);
    q.h = (q.text ? 21 : 8) * px;
  }
  const to = placeTags(foes.map((q) => ({ x: q.x / px, y: q.y / px - (q.text ? 6.5 : 0), w: q.w / px, h: q.h / px, first: q.b.uid === target })), you && { x: you.x / px, y: you.y / px, w: you.w / px, h: you.h / px });
  foes.forEach((q, i) => {
    const { b } = q;
    const frac = Math.max(0, Math.min(1, b.hp / b.maxHp));
    let A = at.get(b);
    if (!A || now < A.t || now - A.t > 1) at.set(b, (A = { dx: to[i][0], dy: to[i][1], was: frac, t: now, hit: now }));
    const dt = now - A.t;
    const k = Math.min(1, dt * 9);
    A.dx += (to[i][0] - A.dx) * k;
    A.dy += (to[i][1] - A.dy) * k;
    A.was = Math.max(frac, A.was - (A.was - frac > 0.001 ? Math.max(0.35, (A.was - frac) * 2.2) * dt : 0));
    A.t = now;
    const x = q.x + A.dx * px;
    const y = q.y + A.dy * px;
    bar(ctx, x, y, (q.ally ? 36 : BAR) * px, 4.4 * px, frac, A.was, q.ally ? 'rgba(66,132,110,1)' : 'rgba(204,50,38,1)', px);
    if (q.text) nameTag(ctx, x, y - 10.5 * px, q.text, q.ally ? 'rgba(40,92,76,1)' : b.gap > 0 ? 'rgba(176,28,22,1)' : 'rgba(96,30,24,1)', px, font);
    if (q.ally) return;
    let bx = x + (BAR / 2 + 7.5) * px;
    for (const [on, ch, col] of [[b.burn, '灼', 'rgba(206,96,30,1)'], [b.chill, '凍', 'rgba(62,122,186,1)'], [b.enraged, '怒', 'rgba(190,36,26,1)']]) {
      if (!on) continue;
      ctx.fillStyle = PAPER;
      ctx.beginPath();
      ctx.arc(bx, y, 5.6 * px, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.font = `700 ${8.5 * px}px ${font}`;
      ctx.fillText(ch, bx, y + 0.5 * px);
      bx += 12 * px;
    }
  });
}

// ── numbers ──

const POP = {
  dmg: ['rgba(204,42,32,1)', 14, '800'],
  heavy: ['rgba(182,26,20,1)', 17, '900'],
  crit: ['rgba(226,34,26,1)', 21, '900'],
  burn: ['rgba(214,104,34,1)', 11.5, '700'],
  hurt: ['rgba(150,20,20,1)', 15, '800'],
  miss: ['rgba(40,36,32,1)', 14, '700'],
  block: ['rgba(52,110,174,1)', 13, '700'],
  poison: ['rgba(64,128,58,1)', 13, '700'],
  status: ['rgba(64,128,58,1)', 12.5, '800'],
  heal: ['rgba(44,128,96,1)', 13, '700'],
  ally: ['rgba(120,84,60,1)', 12, '700'],
  weak: ['rgba(120,112,104,1)', 12, '700'],
  // a blow of the element that overcomes it (五行相剋); a run of 相生 (木生火…) over you
  ke: ['rgba(30,112,82,1)', 17, '900'],
  sheng: ['rgba(170,106,18,1)', 14, '900'],
};
/** Numbers that are blood lost. */
const MINUS = new Set(['dmg', 'heavy', 'burn', 'hurt', 'poison', 'weak', 'ally', 'ke']);
/** Said, not thrown: these go straight up. */
const WORDS = new Set(['miss', 'status', 'sheng', 'heal', 'block']);

/** pop → { lane, side }: given once, so that a number does not jump when an older one goes. */
const lanes = new WeakMap();

function laneOf(pops, pp, w) {
  let L = lanes.get(pp);
  if (L) return L;
  const taken = new Set();
  const said = WORDS.has(pp.kind);
  for (const q of pops) {
    const M = lanes.get(q);
    if (M && q !== pp && M.said === said && pp.t0 - q.t0 < 0.34 && Math.hypot(q.x - pp.x, q.y - pp.y) < 30) taken.add(M.lane);
  }
  let lane = 0;
  while (taken.has(lane)) lane++;
  // off to the side away from you
  L = { lane, said, side: pp.x - w.x < -4 ? -1 : 1 };
  lanes.set(pp, L);
  return L;
}

/** proj(x, y, up) → where that is on the screen; you: { x, y } on the map. */
export function drawPops(ctx, proj, px, pops, now, font, you) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const pp of pops) {
    const age = now - pp.t0;
    const crit = pp.kind === 'crit';
    const life = crit ? 1.05 : 0.85;
    if (age < 0 || age >= life) continue;
    const { lane, side, said } = laneOf(pops, pp, you);
    const [col, size, weight] = POP[pp.kind] || POP.dmg;
    const q = age / life;
    const up = 1 - (1 - Math.min(1, q * 1.5)) ** 3;
    // said: straight up over the name. Struck: off the body, out to the side of the name and its bar, up, and a little
    // down again; several at once, to one side and the other, one over another
    const [sx, sy] = proj(pp.x, pp.y, said ? pp.up + 9 : pp.up * 0.62);
    const s1 = side * (lane % 2 ? -1 : 1);
    const x = sx + (said ? 0 : s1 * (31 + 13 * up + 5 * q)) * px;
    const y = sy - (said ? 25 + 15 * up + lane * 14 : 2 + 21 * up - 9 * q * q + (lane >> 1) * 15) * px;
    const grow = crit ? 1 + 1.7 * Math.max(0, 0.22 - age) : pp.kind === 'heavy' || pp.kind === 'ke' ? 1 + 1.5 * Math.max(0, 0.16 - age) : 1 + 1.2 * Math.max(0, 0.1 - age);
    const text = pp.kind === 'heal' ? `+${pp.text}` : MINUS.has(pp.kind) ? `-${pp.text}` : pp.text;
    ctx.globalAlpha = Math.max(0, Math.min(1, (life - age) / 0.3));
    ctx.font = `${weight} ${size * grow * px}px ${font}`;
    ctx.lineWidth = 2.8 * px;
    ctx.strokeStyle = 'rgba(252,248,238,0.95)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = col;
    ctx.fillText(text, x, y);
    if (crit) {
      // (a small seal beside it)
      const wide = ctx.measureText(text).width;
      const r = 6.4 * px * grow;
      const cx = x - s1 * (wide / 2 + r * 1.4);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(cx - r, y - r, r * 2, r * 2, 2 * px);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,246,230,1)';
      ctx.font = `800 ${9 * grow * px}px ${font}`;
      ctx.fillText('暴', cx, y + 0.4 * px);
    }
  }
  ctx.globalAlpha = 1;
}
