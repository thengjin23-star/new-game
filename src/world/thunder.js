// (3.2) What the thunder of 化神 does on each kind of ground (docs/3.2化神做法.md 一; which ground it is: world/leijie.js groundAt).
// combat.js runs the 劫雲 as it always has; this says how thick it is there (cloudOn), where the bolts go that were meant for
// the ground about you (drawn), and what is left where one has come down (landed).
//
//   plain   as it always was
//   water   draws them: every other bolt near it goes in, and the one that looks for you goes half way — but one in the water
//           runs along the shore, and bites whoever stands at the edge
//   wood    burns a while where they fall: less and less ground to stand on
//   town    a bolt that misses you is on somebody's roof (C.jie.roofs: which; content/events/leijie.js lj_town)
//   marsh   雷澤: four 重 where everywhere else has three, each thicker, and it numbs
//   under   stone overhead: the thunder has to split the hill first — great stones, few of them

import { STRUCTURES } from './places.js';
import { T } from './geo.js';
import { terrainAt } from './terrain.js';
import { HOMES, waterBy } from './leijie.js';
import { pool } from './combat.js';
import { alsoDrawn, thunderOn } from './yanfight.js';

/** In how many seconds the cloud has poured itself out, and what it does: where that is not as on the plain. */
const LAND = {
  marsh: {
    cloud: 76,
    rt: {
      moves: ['lz_yu', 'leizhu'],
      phases: [
        { at: 0.75, moves: ['lz_yu2', 'leizhu'], line: '第二重雷：水面上的雷全醒了，跟天上的一起，往你這裡走！' },
        { at: 0.5, moves: ['lz_yu2', 'leizhu', 'lz_yu'], line: '第三重雷：上面是雷，底下也是雷。分不出哪一邊是天了！' },
        { at: 0.25, moves: ['lz_yu2', 'leizhu', 'lz_yu'], enrage: true, line: '第四重雷——別的地方，只有三重。' },
      ],
    },
  },
  under: {
    cloud: 60,
    rt: {
      moves: ['luoshi'],
      phases: [
        { at: 0.66, moves: ['luoshi2'], line: '第二重雷：頭頂裂開了。石頭一塊一塊往下掉！' },
        { at: 0.33, moves: ['luoshi2', 'leizhu'], enrage: true, line: '第三重雷：石頭劈穿了。雷自己下來了——最後一重！' },
      ],
    },
  },
};
const FIRST = {
  plain: '劫雲壓頂。第一重雷，落下來了！',
  water: '劫雲壓頂。第一重雷落下來了，有一半往水裡去！',
  wood: '劫雲壓頂。第一重雷，落進了林子裡！',
  town: '劫雲壓在屋頂上。第一重雷，落下來了！',
  marsh: '雲和水之間，一下子全亮了。第一重雷！',
  under: '頭頂上悶悶地響了一聲。第一重雷，正在劈石頭！',
};

/** The cloud as it is over this ground: { ground, cloud (its seconds), rt (what of its way is its own there), line }. */
export function cloudOn(s) {
  // (one of 3.1's, closed in the middle: as it was then, whatever it stands on)
  s.jie.place ||= 'plain';
  const ground = s.jie.place;
  return { ground, cloud: 60, rt: null, ...LAND[ground], line: FIRST[ground] || FIRST.plain };
}

// ── where they go ──

/** So near water, a bolt may go to it. */
const DRAW = 150;

/** The spots a volley was meant for (the first of them for where you stand, if it can find you or is one great pillar), as the water leaves them — and as 衍九 does, if he is there (yanfight.js). */
export const drawn = (b, M, zones) => alsoDrawn(b, M, byWater(b, M, zones));

function byWater(b, M, zones) {
  if (b.ground !== 'water' || M.fx !== 'thunder') return zones;
  return zones.map(([x, y], k) => {
    const q = waterBy(x, y, DRAW);
    if (!q) return [x, y];
    if (k === 0 && (b.found || !M.scatter)) return [(x + q[0]) / 2, (y + q[1]) / 2];
    if (b.rng() >= 0.5) return [x, y];
    // (a little way in, not on the very edge of it)
    const d = Math.hypot(q[0] - x, q[1] - y) || 1;
    const far = [q[0] + ((q[0] - x) / d) * 26, q[1] + ((q[1] - y) / d) * 26];
    return terrainAt(...far) === T.WATER ? far : q;
  });
}

// ── what is left ──

/** Said once a fight. */
function once(C, io, key, kind, text) {
  if (C.jie.told?.[key]) return;
  (C.jie.told ||= {})[key] = true;
  io.feed(kind, text);
}

/** A bolt in the water: along the shore on either hand, one little one after another, farther and later. */
const SPARK = { r: 30, mult: 0.7, far: 190, apart: 48, most: 5, all: 14 };
function alongShore(C, b, x, y, io) {
  const land = [];
  for (let d = 24; d <= SPARK.far; d += 16) {
    const n = Math.max(8, Math.round(d / 5));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const q = [x + Math.cos(a) * d, y + Math.sin(a) * d];
      if (terrainAt(...q) === T.WATER || !waterBy(...q, 20)) continue;
      if (land.some(([px, py]) => Math.hypot(px - q[0], py - q[1]) < SPARK.apart)) continue;
      land.push([...q, d]);
      if (land.length >= SPARK.most) d = Infinity;
      if (land.length >= SPARK.most) break;
    }
  }
  for (const [sx, sy, d] of land) {
    if (C.bursts.length >= SPARK.all) return;
    C.bursts.push({ x: sx, y: sy, r: SPARK.r, mult: SPARK.mult, t0: C.t, at: C.t + 0.45 + d / 240, by: b, jolt: true });
  }
  if (land.length) once(C, io, 'shore', 'bad', '雷進了水，貼著岸跑了過來！離水邊遠一點！');
}

/** …in a wood: the ground it fell on burns. */
const FIRE = { r: 34, secs: 7, dps: 0.5 };
const FIRES = 14;
function burns(C, b, x, y, io) {
  if (C.pools.length >= FIRES) C.pools.shift();
  pool(C, b, x, y, FIRE);
  once(C, io, 'fire', 'bad', '落過雷的地方燒了起來。站得住腳的地方，越來越少。');
}

/** …in a town: whose roof was it. */
const ROOF = 84;
function onRoof(s, C, x, y, io) {
  const J = C.jie;
  J.roofs ||= new Set();
  let best = null;
  let bd = ROOF;
  STRUCTURES.forEach((st, i) => {
    if (!HOMES.has(st.sprite) || J.roofs.has(i)) return;
    const d = Math.hypot(Math.max(0, Math.abs(st.x - x) - st.w / 2), Math.max(0, Math.abs(st.y - y) - st.h / 2));
    if (d < bd) [best, bd] = [i, d];
  });
  if (best == null) return;
  J.roofs.add(best);
  const st = STRUCTURES[best];
  C.fx.push({ kind: 'quake', x: st.x, y: st.y + st.h / 2 + 6, r: 52, t0: C.t, dur: 0.7 });
  once(C, io, 'roof', 'bad', s.jie?.cleared ? '一道雷落在屋頂上，瓦片飛了起來。屋子裡沒有人。' : '一道雷落在屋頂上，瓦片飛了起來。屋子裡有人叫了一聲。');
}

/** One of them has come down at (x, y) (took: what it took of you; null: it missed). */
export function landed(s, C, b, M, x, y, io, took) {
  if (!C.jie) return;
  thunderOn(s, C, b, M, x, y, io);
  if (b.ground === 'water' && terrainAt(x, y) === T.WATER) alongShore(C, b, x, y, io);
  else if (b.ground === 'wood' && M.fx === 'thunder') burns(C, b, x, y, io);
  else if (b.ground === 'town' && took == null) onRoof(s, C, x, y, io);
}
