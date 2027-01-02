// 脈望 (3.2, docs/3.2化神做法.md 六): 「蠹魚三食神仙字，則化為此物。」 A ring as if plaited of one hair, that rolls. It lies in
// the dark under one of the holes of 蠹穴, and goes from whoever comes near — along the dark: it will not come into the light of
// itself. In the dark there is no laying hold of it (a handful of hair); in the light it goes stiff, and lies there till it
// gets over it. So: from the inside out. Come at it from the middle of the hole, and there is nowhere left for it but the light.
// (By night everything is dark, and it cannot be caught — but by whoever carries a light: 星燈. And the eye opening after a
// blink catches it wherever it was.)
//
// It is no beast: nothing strikes it and it strikes nobody. Live only, like the small lives of the wild (wildlife.js): what is
// kept is the day you last picked one up (s.vars.hsd.mai). Drawn by art/maiwang.js.

import { HOLES } from './maps/tianqing.js';
import { darkAt } from './dark.js';
import { collides, isReachable } from './terrain.js';
import { hash2 } from './noise.js';
import { MAI_AGAIN, maiHere } from './huashen.js';

export { maiHere };
/**
 * near: how close you come before it is off; far: how far off it lies down again; roll, dart, back: how fast it goes (from you;
 * slipping by your hand; out of the light again); grab: you would have it, if it were not dark; press: closer than this, with
 * nowhere dark to go that is not toward you, it goes into the light; lit: this long in the light and it is stiff; stiff: for
 * so long; leash: how far from its hole it strays by night; reach: to pick it up; again: days until there is another.
 */
export const MAI = { near: 130, far: 210, roll: 235, dart: 430, back: 170, grab: 26, press: 66, lit: 0.3, stiff: 7, leash: 260, reach: 46, again: MAI_AGAIN };

const live = new WeakMap();
/** The one that is about now: { x, y, state: 'lie' | 'roll' | 'dart' | 'stiff' | 'back', t, dir, turn (how far it has rolled), lit, dark (is it, there?) }. null: none here. */
export const maiOf = (s) => live.get(s) || null;
/** (crossing to another map: world/explore.js) */
export const maiGone = (s) => live.delete(s);

/** Which hole it lies under: the same one until it is caught; never 天蠹母's, and not the one you are standing by. */
function lay(s) {
  const w = s.world;
  const list = HOLES.slice(1);
  const n0 = Math.floor(hash2((s.seed | 0) & 0xffff, s.vars.hsd?.mai ?? 0, 3201) * list.length);
  for (let k = 0; k < list.length; k++) {
    const [hx, hy, r] = list[(n0 + k) % list.length];
    if (Math.hypot(hx - w.x, hy - w.y) < r + 110) continue;
    for (let i = 0; i < 12; i++) {
      const a = hash2(n0 + k, i, 3202) * Math.PI * 2;
      const d = r * (0.25 + 0.4 * hash2(n0 + k, i, 3203));
      const [x, y] = [hx + Math.cos(a) * d, hy + Math.sin(a) * d];
      if (isReachable(x, y) && !collides(s, x, y, 7)) return { x, y, home: [hx, hy], r, state: 'lie', t: 0, dir: [1, 0], turn: 0, lit: 0, seen: false };
    }
  }
  return null;
}

/** Can it lie there? dark: in the dark it must be, too. */
const open = (s, m, x, y, dark) =>
  isReachable(x, y) && !collides(s, x, y, 6) && Math.hypot(x - m.home[0], y - m.home[1]) < m.r + MAI.leash && (!dark || darkAt(s, x, y));

/** The best way to go: from you (ux, uy), and on the way it was going; null: there is none. least: how much of it must be away from you. */
function wayOut(s, m, ux, uy, { dark = true, least = 0.34 } = {}) {
  let best = null;
  let top = -Infinity;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const away = dx * ux + dy * uy;
    if (away < least) continue;
    if (!open(s, m, m.x + dx * 9, m.y + dy * 9, dark) || !open(s, m, m.x + dx * 20, m.y + dy * 20, dark)) continue;
    const score = away + 0.35 * (dx * m.dir[0] + dy * m.dir[1]);
    if (score > top) {
      top = score;
      best = [dx, dy];
    }
  }
  return best;
}

/** A moment of it. say(kind, text): for you to hear. */
export function maiStep(s, dt, say) {
  const w = s.world;
  let m = live.get(s);
  const here = w.map === 'tianqing' && !w.fly && maiHere(s) && (w.region === 'duxue' || (m && Math.hypot(m.x - w.x, m.y - w.y) < 500));
  if (!here) {
    if (m && !(w.fly && w.map === 'tianqing')) live.delete(s);
    return;
  }
  if (!m) {
    m = lay(s);
    if (!m) return;
    live.set(s, m);
  }
  m.t += dt;
  const dx = m.x - w.x;
  const dy = m.y - w.y;
  const d = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / d, dy / d];
  const dark = (m.dark = darkAt(s, m.x, m.y));
  m.lit = dark ? 0 : m.lit + dt;
  const turnTo = (state) => Object.assign(m, { state, t: 0 });
  const go = (dir, speed) => {
    const step = speed * dt;
    const [nx, ny] = [m.x + dir[0] * step, m.y + dir[1] * step];
    m.dir = dir;
    if (!open(s, m, nx, ny, false)) return false;
    m.x = nx;
    m.y = ny;
    m.turn += step;
    return true;
  };

  if (m.state === 'stiff') {
    // the light is off it again (the eye shut, or you went off with your lamp): it is up and away
    if (dark && m.t > 0.25) turnTo('roll');
    else if (m.t > MAI.stiff) {
      turnTo('back');
      m.lit = 0;
      if (d < 420) say('ambient', '脈望抖了一下，又滾回了黑裡。');
    }
    return;
  }
  // in the light too long: it goes stiff where it is (on its way back out of it, it has a little longer)
  if (m.lit > (m.state === 'back' ? 1.6 : MAI.lit)) {
    turnTo('stiff');
    if (d < 420) say('find', '脈望滾到了光裡，一下子硬了，躺在地上不動。');
    return;
  }
  if (m.state === 'back') {
    if (dark) turnTo('lie');
    else {
      const [hx, hy] = [m.home[0] - m.x, m.home[1] - m.y];
      const h = Math.hypot(hx, hy) || 1;
      go([hx / h, hy / h], MAI.back);
    }
    return;
  }
  if (m.state === 'dart') {
    if (m.t > 0.34 || !go(m.dir, MAI.dart)) turnTo('roll');
    return;
  }
  // your hand on it, in the dark: a handful of hair
  if (dark && d < MAI.grab) {
    const past = wayOut(s, m, ux, uy, { least: -1 }) || [ux, uy];
    m.dir = past;
    turnTo('dart');
    if (!m.slipped || m.slipped < 3) say('sys', m.slipped ? '又滑走了。' : '你的手碰到了牠——像抓了一把頭髮。牠從指縫裡溜走了。');
    m.slipped = (m.slipped || 0) + 1;
    return;
  }
  if (m.state === 'lie') {
    if (d > MAI.near) return;
    if (!m.seen) {
      m.seen = true;
      say('ambient', '黑裡有一個東西滾了過去。圓的，很小，像一枚銅錢。');
    }
    turnTo('roll');
  }
  if (d > MAI.far) {
    turnTo('lie');
    return;
  }
  const way = wayOut(s, m, ux, uy);
  if (way) go(way, MAI.roll);
  // nowhere dark that is not toward you: it waits till the last — and goes into the light
  else if (d < MAI.press) go(wayOut(s, m, ux, uy, { dark: false, least: 0.2 }) || [ux, uy], MAI.roll);
}

/** In the light, and stiff: what there is to pick up (world/explore.js targetsNear). */
export function maiTarget(s) {
  const m = live.get(s);
  return m?.state === 'stiff' ? { kind: 'mai', id: 'mai', x: m.x, y: m.y, name: '脈望', verb: '撿起來', reach: MAI.reach } : null;
}
