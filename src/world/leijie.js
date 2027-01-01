// (3.2) 化神的雷劫 (docs/3.2化神做法.md 一). The odds come up at the gate of 化神 and the cloud gathers over you — and does not
// fall. It goes where you go, for seven days, and you say where; on the seventh it falls wherever you are standing. Out on the
// sea it does not follow (nothing written holds there): it waits on the shore.
//
// What the ground is makes a difference (groundAt); what the thunder does on each kind of it: world/thunder.js, on top of the
// fight as it always was (world/combat.js). What is told: content/events/leijie.js. What comes of it: core/jie.js.
//
// s.jie = { kind: 'leijie', day, until: the day it falls by itself, place: what the ground is where you said it may (so it falls),
//   cleared: the people of the place sent away first, away: you are out at sea, said: the last day a word was said of it, on: under way }
// s.vars.lj = the last one you stood under: { day, tries, how: 'won' | 'lost', ground, region, roofs, cleared, paid }

import { NODES, mapOf } from './map.js';
import { STRUCTURES } from './places.js';
import { T } from './geo.js';
import { collides, findPath, isReachable, isSea, regionAt, terrainAt, world } from './terrain.js';
import { nightDay, nightDone, seaNightDone } from './night.js';
import { yzNightDay, yzNightDone } from './finger.js';
import { HU_DAY } from './foxnight.js';
import { jiaziDay, jiaziNow, nextJiazi } from './ferryman.js';
import { DAYAN_DAY } from './dayan.js';
import { inkOf } from './page.js';
import { cnCount } from '../core/calendar.js';
import { applyEffects } from '../core/effects.js';

/** How many days it goes about with you before it falls by itself. */
export const WAIT = 7;

/** (2.1) The ink on your page at which the 劫雲 can find you. */
export const INK_FOUND = 6;
export const findsYou = (s) => inkOf(s) >= INK_FOUND;

/** Is the cloud over you, and not come down yet? */
export const cloudWaits = (s) => s.jie?.kind === 'leijie' && !s.jie.on && !s.jie.place;
/** How many days it will still wait (0: today). */
export const cloudDays = (s) => Math.max(0, (s.jie?.until ?? s.day + WAIT) - s.day);

/** Out on the open sea, and all about 歸墟: it does not come after you there. */
export function cloudAway(s) {
  const w = s.world;
  return w?.map === 'guixu' || !!w?.swim || NODES[s.player.loc]?.kind === 'sea' || (!!w && isSea(w.x, w.y));
}

// ── the ground ──

/** What people live in, or under. */
export const HOMES = new Set(['house', 'shop', 'teahouse', 'mansion', 'farmhouse', 'stall', 'hut', 'tent', 'yurt', 'cabin', 'adobe', 'smithy', 'auction', 'hall', 'bighall', 'tower', 'fort']);
/** Where there are people to live in them. */
const PEOPLED = new Set(['town', 'market', 'camp', 'ferry', 'farm', 'sect', 'palace', 'temple']);
const TREES = new Set(['pine', 'dark', 'leaf', 'bamboo', 'willow', 'dead', 'poplar', 'deadpoplar', 'tamarisk']);

/** So near the houses, a bolt that misses you is on somebody's roof. */
const TOWN = 300;
/** So near the water, it draws the thunder. */
const SHORE = 150;
/** So many trees so near, and it is among trees you stand. */
const WOOD = 170;
const WOOD_MANY = 7;

export function homesNear(x, y, r = TOWN) {
  let n = 0;
  for (const st of STRUCTURES) if (HOMES.has(st.sprite) && Math.hypot(st.x - x, st.y - y) < r) n++;
  return n;
}

const wet = (x, y) => terrainAt(x, y) === T.WATER;
/** The nearest water to (x, y), no farther than r: [x, y], or null. */
export function waterBy(x, y, r = SHORE) {
  if (wet(x, y)) return [x, y];
  for (let d = 20; d <= r; d += 20) {
    const n = Math.max(8, Math.round(d / 8));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const q = [x + Math.cos(a) * d, y + Math.sin(a) * d];
      if (wet(...q)) return q;
    }
  }
  return null;
}

function treesNear(x, y, r = WOOD) {
  let n = 0;
  for (const d of world().decor) if (Math.abs(d.x - x) < r && Math.abs(d.y - y) < r && TREES.has(d.kind) && Math.hypot(d.x - x, d.y - y) < r) n++;
  return n;
}

/** Among people's houses. */
const inTown = (region, x, y) => PEOPLED.has(NODES[region]?.kind) && homesNear(x, y) >= 2;

/** What the ground is at (x, y), to the thunder: 'marsh' (雷澤) | 'under' (stone overhead) | 'town' | 'water' | 'wood' | 'plain'. */
export function groundAt(s, x = s.world.x, y = s.world.y) {
  const region = regionAt(s, x, y);
  const kind = NODES[region]?.kind;
  if (region === 'leize') return 'marsh';
  if (kind === 'cave') return 'under';
  if (inTown(region, x, y)) return 'town';
  if (waterBy(x, y)) return 'water';
  if (treesNear(x, y) >= WOOD_MANY) return 'wood';
  return 'plain';
}

/** The nearest ground you can run to where there is nobody's roof to fall on: [x, y], or null. */
export function quietSpot(s) {
  const w = s.world;
  for (let r = 320; r <= 1500; r += 60) {
    const n = Math.round(r / 26);
    for (let k = 0; k < n; k++) {
      const a = ((k + (r % 7) / 7) / n) * Math.PI * 2;
      const x = w.x + Math.cos(a) * r;
      const y = w.y + Math.sin(a) * r;
      if (!isReachable(x, y) || isSea(x, y) || collides(s, x, y, 20) || inTown(regionAt(s, x, y), x, y)) continue;
      if (findPath(s, w.x, w.y, x, y)?.length) return [x, y];
    }
  }
  return null;
}

// ── the days it waits ──

/** A day that has a night of its own coming (or a night still going on from the day before): it does not fall on top of that. */
export function bigDay(s) {
  const on = (day) => day != null && (s.day === day || (s.day === day + 1 && s.tod < 6));
  return (!nightDone(s) && on(nightDay(s))) || (!seaNightDone(s) && on(s.vars.seaNightDay)) || (!yzNightDone(s) && on(yzNightDay(s)))
    || (on(HU_DAY) && !s.vars.hujie?.end) || on(DAYAN_DAY) || !!jiaziNow(s) || s.day === jiaziDay(nextJiazi(s));
}

/** What is to be seen of it, a day on. */
function dayLine(s) {
  const left = cloudDays(s);
  if (NODES[s.player.loc]?.kind === 'cave') return '頭頂上是石頭。你聽得見它，就在石頭上面，一直沒有走開。';
  if (left >= WAIT) return '劫雲壓在你頭頂上。你走一步，它跟一步。';
  if (left <= 1) return '雲裡的聲音連成了一片。它等不過明天了。';
  if (left === 2) return '雲低得快要碰到樹梢。風是往上吹的。';
  return [`雲又低了一點。還有${cnCount(left)}天。`, `你抬頭看了一眼。雲沒有動，是你在動。還有${cnCount(left)}天。`, `雲裡有什麼東西，翻了一個身。還有${cnCount(left)}天。`][left % 3];
}

/**
 * One frame with it over you (world/explore.js step). feed(kind, text): what is seen of it. Returns what it wants: 'down', you up
 * in the air and its days over; 'lj_due', the card that says it waits no longer; else null.
 */
export function cloudStep(s, feed) {
  const J = s.jie;
  // (a save of 3.1 with the odds come up and nothing fallen: it has its seven days from now)
  if (J.until == null) J.until = s.day + WAIT;
  const away = cloudAway(s);
  if (away && !J.away) {
    J.away = true;
    feed('sys', '劫雲跟到海邊，停住了。海上寫不住字。它在岸上等你。');
  } else if (!away && J.away) {
    delete J.away;
    J.until = Math.max(J.until, s.day + 1);
    feed('bad', '你一上岸，那朵雲就壓了過來。它一直在這裡等。');
  } else if (!away && J.said !== s.day) feed('bad', dayLine(s));
  J.said = s.day;
  if (away || s.day < J.until) return null;
  // (a night of its own first: it waits that out)
  if (bigDay(s)) {
    J.until = s.day + 1;
    return null;
  }
  return s.world.fly ? 'down' : 'lj_due';
}

/** Here, then: it falls where you are standing. */
export function callDown(s, { cleared = false } = {}) {
  s.jie.place = groundAt(s);
  if (cleared) s.jie.cleared = true;
}

/** What the thunder of 雷澤 leaves one who has come through it there. */
const MARROW = 4;

/**
 * It is over (core/jie.js jieOver): what there is to remember of it — and, in a town, what comes next (the roofs it came down
 * on). J: s.jie as it was. Returns a line to end on, or ''.
 */
export function cloudOver(s, how, J, { roofs = 0 } = {}, report = null) {
  const ground = J.place || 'plain';
  s.vars.lj = {
    day: s.day, tries: (s.vars.lj?.tries || 0) + 1, how, ground, region: s.player.loc,
    ...(ground === 'town' ? { roofs, cleared: !!J.cleared, paid: null } : {}),
  };
  if (ground === 'town' && roofs) s.queue.push('lj_town');
  if (ground === 'marsh' && how === 'won') {
    applyEffects(s, [['item', 'leisui', MARROW]], {}, report);
    // (what it scraped off lies there on the water, at your feet: content/events/leijie.js)
    if (!s.flags.lj_knife) s.queue.push('lj_knife');
    return '水面上浮著幾塊東西，還在亮。你伸手去撈，指尖麻了一下。是雷髓。別的地方的雷，落完了就沒有了；這裡的，會留下來。';
  }
  return '';
}

// ── the line at the top, and the street ──

export function jieGoal(s) {
  if (!cloudWaits(s)) return null;
  if (cloudAway(s)) return { key: 'jie', text: '劫雲在岸上等你', why: '海上寫不住字，它沒有跟來。可是它也沒有走：你一上岸，它就壓過來。' };
  const left = cloudDays(s);
  return {
    key: 'jie', text: `挑個地方渡劫（${left ? `還有${cnCount(left)}天` : '就是今天'}）`,
    why: '劫雲跟著你走，最多七天。空曠的地方最好躲；水會把雷引走，可是雷會貼著岸跑；林子會燒；城裡的雷，落在別人的屋頂上；雷澤最兇，留下來的東西也最多。走到了，按「渡劫」。',
  };
}

const UNDER_IT = ['那朵雲，是不是跟著他走的？', '收衣服！收衣服！', '娘，那個人頭上有一朵雲。', '他走，它也走。你看。', '別抬頭。把門關上。'];
const AFTER = {
  hands: ['是他。那年的屋頂，是他自己爬上去補的。', '今年的瓦還牢靠。那個人補的那幾間，最牢靠。'],
  ls: ['那朵雲是跟著他來的。後來他賠了錢，一塊沒少。', '我家那間屋頂是新的。雷劈的，神仙賠的。'],
  none: ['把孩子抱進去。是那個人。', '那年那朵雲，就是跟著他來的。', '他又來了。看看天上。'],
};
/** How long a street talks of it. */
const TALKED = 3600;

/** What is called out in the street with that over your head, or where it came down on their roofs (world/people.js; usual: on any other day). */
export function cloudCalls(s, region, usual) {
  if (cloudWaits(s) && !cloudAway(s)) return UNDER_IT;
  const J = s.vars?.lj;
  return J?.roofs && J.region === region && s.day - J.day < TALKED ? [...usual, ...AFTER[J.paid || 'none']] : usual;
}

/** Those you know who live where it came down. */
export const livedThere = (s, region) => Object.values(s.npcs).filter((n) => n.named && n.alive && n.met && n.loc === region && mapOf(region));
