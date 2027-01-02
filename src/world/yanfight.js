// (3.2) 衍九 in the third 重 of 化神's 雷劫, and whoever sits by for you (docs/3.2化神做法.md 二; who he is, when he comes, what
// becomes of him: world/yanjiu.js). combat.js runs the 劫 as it always has, and lends this its hands.
//
// There is more than one way through it, and none of them has to be this one:
//   strike him    he is a little stronger than you are; worn down, he owns himself beaten, and sits where he is
//   the thunder   he is in the book: one bolt of every volley is for him (and every other great one), and it bites far
//                 deeper than you do. He looks up, lets go of whatever he was about, and walks out from under it, as anyone
//                 would — but with you close to him he has eyes for nothing else
//   last it out   when the thunder stops it is over for him too
//   whoever you asked to sit by: those who can fight get up when he comes
//   his star      promise to take it through the gate (content/events/yanjiu.js yj_thunder): he sits down beside you, and half
//                 of what is left of the thunder goes to him
//
// His four moves (content/moves.js yj_*): a hand on the ground, three times over; four stones, three sides shut and the fourth
// for whoever is still in there (C.cage); the open hand that draws you in; and, worn down, the hand put out for you.
//
// C.jie.yan = { asked: his card has been read, came: he is or was here this time, him, by: who sits by, id: their id,
//   tea: the 重 the last bowl was poured in }
// C.cage = { x, y, r, open: the way out (radians), door: how far to either side of it, t0: since when, stones: the three of them }
// C.sip: when the last bowl was poured (to be seen: art/combatfx.js, gl/spells.js)

import { PLAYER_R, collides, nearestOpen } from './terrain.js';
import { BEAST_MOVES } from '../content/moves.js';
import { startEvent } from '../core/events.js';
import { npcRealm } from './npcs.js';
import { guardOf } from './guard.js';
import { YAN, yanComes, yanEnd, yanPower } from './yanjiu.js';
import { arm, beastStep, beastsOf, engage, openGround, phaseUp, pop, slide, spawn, untarget } from './combat.js';

/** The thunder has two names to get through with him there: at least so long, from his coming to the end of it (seconds). */
const LASTS = 32;
/** What a bolt takes of him (a share of his blood); a great pillar of it, so much more. */
const BOLT = 0.11;
const PILLAR = 1.4;
/** With you as near as this he looks at nothing else, not even up. */
const EYES = 130;
/** How much faster than he walks he gets out from under one. */
const HASTE = 1.5;
/** How far to either side of the way out the stones leave open (radians). */
const DOOR = 0.87;

/**
 * Those who would sit by: how each of them fights (up: what they say, getting up; none: they do not), what there is to see of
 * them from the start (sits); late: how much sooner you see where it will fall; tea: a bowl of it at the start of every 重.
 */
const BY = {
  su_qingyao: { kind: 'cultivator', up: '蘇清瑤站了起來，走到你前面。「這一段，」她說，「我沒有看過。」' },
  ye_guhan: { kind: 'swordsman', up: '葉孤寒站了起來。他一句話也沒有說，劍已經出了鞘。' },
  xiao_qi: { kind: 'swordsman', up: '蕭七把手裡的花生殼往地上一扔，站了起來。「要人的，」他說，「先過我這隻手。」' },
  bu_qiao: { kind: 'swordsman', rt: { weapon: 'long_sword' }, up: '不鞘站了起來。「下棋歸下棋。」他說。' },
  deng_sou: { kind: 'cultivator', late: 0.6, sits: '燈叟把燈舉高了一點。雷要落在哪裡，你早一點看得見。' },
  yun_niang: { kind: 'cultivator', tea: true, sits: '雲娘在一邊把爐子支了起來。雷聲裡，她在等水開。' },
};
/** One of them, as 戰力: this share of yours, and so much more blood than one at your side usually has. */
const BY_POWER = 0.8;
const BY_BLOOD = 2.2;
/** What her tea gives back. */
const TEA = { hp: 0.18, mp: 0.25 };

const GONE = new Set(['dead', 'gone', 'vanish', 'vanished', 'flee', 'yield', 'leave', 'down']);
const up = (b) => !!b && !GONE.has(b.state);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Said once a 劫. */
function once(C, io, key, kind, text) {
  if (C.jie.told?.[key]) return;
  (C.jie.told ||= {})[key] = true;
  io.feed(kind, text);
}

/** Where they are about you (radians): whoever sits by on your left; he comes from ahead, and sits down ahead of you too. (Not to your right, nor under you: there your own hands are in the way, on the screen.) */
const LEFT = Math.PI;
const AHEAD = -1.22;

/** Somebody, set down near you: def: what spawn needs of them besides. */
function setsDown(s, C, id, far, from, def, name = null) {
  const w = s.world;
  const n = s.npcs[id];
  const [x, y] = openGround(s, C.me, far, from) || openGround(s, C.me, far * 0.6, from) || nearestOpen(s, w.x + 50, w.y, 6) || [w.x + 20, w.y];
  const b = spawn(s, { id: `${id}_${++C.uid}`, who: [{ name: name || n.name, rank: npcRealm(n), tier: s.player.realm, npcId: id }], title: name || n.name, x, y, r: 10, phantom: true, flesh: true, loose: true, ...def });
  beastsOf(s, C).push(b);
  b.dir = [Math.sign(w.x - x) || 1, 0];
  b.face = b.dir[0];
  return b;
}

/** Sitting there: nobody strikes at them, and they strike at nobody. */
function sits(C, b) {
  Object.assign(b, { side: 'ally', state: 'sit', st: 0, aggro: false, moving: false, move: null, zones: null, kb: null, burn: null, chill: null, enraged: false, token: false, tgt: null });
  b.def.guarded = true;
  untarget(C, b);
}

// ── it begins ──

/** The thunder begins: whoever you asked sits down not far off (combat.js beginJie). */
export function yanBegins(s, C, io) {
  // (one of 3.1's, closed in the middle: as it was then, and you alone under it)
  if (s.jie.until == null) return;
  const Y = (C.jie.yan = { asked: false, came: false, him: null, by: null, id: null, tea: 0 });
  const id = guardOf(s);
  if (!id || !BY[id]) return;
  const G = BY[id];
  const b = setsDown(s, C, id, 130, LEFT, { kind: G.kind, side: 'ally', power: Math.round(C.me.P * BY_POWER), rt: G.rt || null });
  arm(s, C, b);
  sits(C, b);
  Object.assign(Y, { by: b, id });
  C.jie.foe.late = G.late || 0;
  io.feed('good', G.sits || `${b.name}在不遠的地方坐了下來。`);
}

/** One frame of it, before you have done anything in it (combat.js updateCombat). Returns how far you were dragged. */
export function yanTick(s, C, dt, io) {
  const Y = C.jie?.yan;
  if (!Y) return 0;
  const sky = C.jie.foe;
  const b = Y.him;
  // the thunder has stopped. So has he
  if (!up(sky)) {
    C.cage = null;
    if (up(b) && b.side === 'foe') settles(s, C, b);
    return 0;
  }
  if (sky.phase !== Y.tea && sky.state !== 'roar') {
    Y.tea = sky.phase;
    if (up(Y.by) && BY[Y.id].tea) tea(C, io);
  }
  if (!b && !Y.done && sky.phase >= 2 && sky.state !== 'roar') {
    const how = yanComes(s);
    if (how === 'ask') {
      if (!Y.asked) startEvent(s, 'yj_thunder', { npcId: YAN });
      Y.asked = true;
      return 0;
    }
    Y.done = true;
    if (how) comes(s, C, Y, how, io);
    return 0;
  }
  if (!up(b) || b.side !== 'foe') {
    C.cage = null;
    return 0;
  }
  looksUp(s, C, b, io);
  const M = b.state === 'windup' ? BEAST_MOVES[b.move] : null;
  if (M?.stones) C.cage ||= cageOf(s, C, b, M);
  else C.cage = null;
  if (M?.stones && C.cage) once(C, io, 'cage', 'bad', '四枚黑子，落下了三枚。三面都堵死了——還有一面！');
  return M?.drag ? drags(s, C, b, M, dt, io) : 0;
}

// ── he comes ──

function comes(s, C, Y, how, io) {
  const sky = C.jie.foe;
  const me = C.me;
  const fights = how === 'fight';
  const n = s.npcs[YAN];
  const b = setsDown(s, C, YAN, fights ? 150 : 84, fights ? AHEAD : -0.95, { kind: 'yan_jiu', side: fights ? 'foe' : 'ally', yields: fights, power: yanPower(s, Math.round(me.P)) }, n.met ? null : '從雲裡走下來的人');
  Object.assign(Y, { him: b, came: true });
  sky.also = b;
  arm(s, C, b);
  // (the thunder on either hand of him as he walks)
  for (const k of [-1, 1]) C.fx.push({ kind: 'thunder', x: b.x + k * 52, y: b.y - 8, r: 34, t0: C.t, dur: 0.6 });
  io.signal({ combat: 'comes', name: b.name, how });
  if (!fights) {
    sits(C, b);
    b.white = !!n.white;
    if (how === 'sit') sky.half = true;
    else sky.also = null;
    io.feed('good', how === 'sit' ? '衍九在你旁邊坐下來，擺開了棋盤。剩下的雷，有一半往他那裡去了。' : '衍九又來了。他走到你旁邊，坐下來，沒有動手。輸了就是輸了。');
    return;
  }
  (s.vars.met ||= {}).yan_jiu = true;
  Object.assign(b, { state: 'chase', st: 0, aggro: true, lostT: 0 });
  engage(s, C, b, io);
  sky.def.cloud = Math.max(sky.def.cloud, LASTS / (sky.hp / sky.maxHp));
  io.feed('bad', '雲裡的雷停了一下。它在書上，翻到了另一個名字。');
  if (up(Y.by) && BY[Y.id].up) getsUp(s, C, Y, io);
}

/** Whoever sat by, if they can fight. */
function getsUp(s, C, Y, io) {
  const g = Y.by;
  g.def.guarded = false;
  Object.assign(g, { maxHp: null, hp: null, armed: false });
  arm(s, C, g);
  g.maxHp = Math.round(g.maxHp * BY_BLOOD);
  Object.assign(g, { hp: g.maxHp, state: 'chase', st: 0, aggro: true });
  io.feed('good', BY[Y.id].up);
}

/** A bowl of it, pressed into your hand under the thunder. */
function tea(C, io) {
  const me = C.me;
  me.hp = Math.min(me.cap, me.hp + me.cap * TEA.hp);
  me.mp = Math.min(me.maxMp, me.mp + me.maxMp * TEA.mp);
  Object.assign(me, { numb: 0, slow: 0 });
  C.sip = C.t;
  io.feed('good', '雲娘從雷底下走過來，把一碗熱茶塞進你手裡，又走了回去。');
}

// ── what he does ──

/** Four stones about where you stand: three sides of it shut, and one that leads somewhere. */
function cageOf(s, C, b, M) {
  const [x, y] = b.zones?.[0] || [s.world.x, s.world.y];
  const r = M.radius;
  const a0 = b.rng() * Math.PI * 2;
  let open = a0;
  for (let k = 0; k < 8; k++) {
    const a = a0 + (k * Math.PI) / 4;
    if ([r, r + 34].some((q) => collides(s, x + Math.cos(a) * q, y + Math.sin(a) * q))) continue;
    open = a;
    break;
  }
  return { x, y, r, open, door: DOOR, t0: C.t, stones: [0.5, 1, 1.5].map((k) => [x + Math.cos(open + k * Math.PI) * r, y + Math.sin(open + k * Math.PI) * r]) };
}

/** Would that step take you through the side of it (world/explore.js, as you walk; combat.js, as you dash)? */
export function fenced(C, x0, y0, x1, y1) {
  const G = C?.cage;
  if (!G || Math.hypot(x0 - G.x, y0 - G.y) > G.r || Math.hypot(x1 - G.x, y1 - G.y) <= G.r) return false;
  const a = Math.atan2(y1 - G.y, x1 - G.x) - G.open;
  return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > DOOR;
}

/** His open hand, and you in front of it (stepping aside, or in the air, you are not). */
function drags(s, C, b, M, dt, io) {
  const w = s.world;
  const me = C.me;
  const d = dist(w, b);
  if ((b.tgt && b.tgt !== w) || me.dash || me.inv > 0 || w.fly || w.swim || d > M.pull + 60 || d < 30) return 0;
  once(C, io, 'drag', 'bad', '他把手攤開，掌心朝著你。你的腳，自己往前走了一步。——往外走！');
  return slide(s, w, (b.x - w.x) / d, (b.y - w.y) / d, Math.min(M.drag * dt, d - 30), PLAYER_R);
}

/** What is coming down out of the cloud that he could see coming (null: nothing; or you are so near that he sees nothing else). */
function comingDown(s, C, b) {
  const sky = C.jie?.foe;
  if (sky?.state !== 'windup' || !sky.zones || dist(s.world, b) < EYES) return null;
  const M = BEAST_MOVES[sky.move];
  return M.blind ? null : { sky, far: M.radius + b.R.body + 6 };
}

/** In the middle of something, and one is marked where he stands: he lets it go (and then he walks: yanAside). */
function looksUp(s, C, b, io) {
  if (b.state !== 'windup' && b.state !== 'recover') return;
  const q = comingDown(s, C, b);
  if (!q || !q.sky.zones.some(([x, y]) => Math.hypot(b.x - x, b.y - y) < q.far)) return;
  if (b.state === 'windup') {
    b.cds[b.move] = BEAST_MOVES[b.move].cd * 0.12;
    once(C, io, 'up', 'sys', '他抬頭看了一眼，把手收了回去，往旁邊走開。離你遠的時候，他看得見雷。');
  }
  Object.assign(b, { state: 'chase', st: 0, move: null, last: null, zones: null, combo: 0, pause: 0 });
}

/** He does not stand under it (combat.js chase). Is that all he does, this moment? */
export function yanAside(s, C, b, dt) {
  const q = comingDown(s, C, b);
  if (!q) return false;
  const { sky, far } = q;
  let x = 0;
  let y = 0;
  for (const [zx, zy] of sky.zones) {
    const d = Math.hypot(b.x - zx, b.y - zy);
    if (d >= far) continue;
    // (right in the middle of it: whichever way he was edging round you)
    const [ux, uy] = d > 2 ? [(b.x - zx) / d, (b.y - zy) / d] : [-b.dir[1] * b.strafe, b.dir[0] * b.strafe];
    x += ux * (far - d);
    y += uy * (far - d);
  }
  const n = Math.hypot(x, y);
  if (!(n > 0.01)) return false;
  b.moving = beastStep(s, b, x / n, y / n, b.speed * HASTE * dt) > 0.01;
  return true;
}

// ── what the thunder makes of him ──

/** Where a volley falls, with him there: one more of them, under his feet; he sitting beside you, half of them about him. The great ones fall on one of you at a time. */
export function alsoDrawn(sky, M, zones) {
  const b = sky.also;
  if (!up(b) || M.blind) return zones;
  if (zones.length < 2) return (sky.turns = !sky.turns) ? [[b.x, b.y]] : zones;
  if (!sky.half) return [...zones, [b.x, b.y]];
  const near = (k) => {
    const a = sky.rng() * Math.PI * 2;
    return k ? [b.x + Math.cos(a) * 46 * k, b.y + Math.sin(a) * 30 * k] : [b.x, b.y];
  };
  const his = Math.ceil(zones.length / 2);
  return zones.map((z, k) => (k >= zones.length - his ? near((k - (zones.length - his)) / his) : z));
}

/** One has come down at (x, y): and if it was on him (world/thunder.js landed)… */
export function thunderOn(s, C, sky, M, x, y, io) {
  const b = sky.also;
  if (!up(b) || M.blind || Math.hypot(b.x - x, b.y - y) > M.radius + b.R.body) return;
  // (one a volley)
  if (b.hitBy === sky.zones) return;
  b.hitBy = sky.zones;
  b.flashT = C.t;
  if (sky.half) return;
  const took = Math.round(b.maxHp * BOLT * (M.radius > 70 ? PILLAR : 1) * (0.9 + 0.2 * b.rng()));
  b.hp -= took;
  b.byThunder = (b.byThunder || 0) + took;
  b.hitT = C.t;
  b.hitDir = [0, 1];
  pop(C, b.x, b.y, String(took), 'ke', b.R.tall);
  once(C, io, 'struck', 'good', '雷落在他身上，落得又準又重。他在書上，雷認得他。——離他近一點，他的眼睛就只看著你！');
  if (b.hp > 0) phaseUp(s, C, b, io);
  // (most of it was your doing, or theirs who are at your side: then it is you he is beaten by, whoever had the last of him)
  else if ((b.byHand || 0) > b.byThunder) yanStops(s, C, b, io);
  else struckDown(s, C, b, io);
}

/** …and that was the one that was written nowhere. */
function struckDown(s, C, b, io) {
  Object.assign(b, { hp: 0, state: 'vanish', st: 0, aggro: false, moving: false, move: null, zones: null, kb: null, token: false });
  untarget(C, b);
  C.cage = null;
  C.jie.foe.also = null;
  C.fx.push({ kind: 'thunder', x: b.x, y: b.y, r: 90, t0: C.t, dur: 0.8 });
  s.jie.yj = 'stone';
  yanEnd(s, 'stone');
  standDown(C);
  io.feed('bad', `那道雷落下來的時候，${b.name}抬頭看了一眼，沒有走開。光散了以後，那裡沒有人了。`);
}

// ── beaten, or the thunder over ──

/** Beaten by hand (yours, or theirs who are at your side: combat.js hurtBeast): he says so, and sits down where he is. */
export function yanStops(s, C, b, io) {
  s.jie.yj = 'sat';
  settles(s, C, b);
  io.feed('good', `${b.name}停住了手。他看了看自己的掌心，慢慢地坐了下來。「我輸了。」他說。`);
}

function settles(s, C, b) {
  b.hp = Math.max(1, b.hp);
  sits(C, b);
  b.white = true;
  C.cage = null;
  if (C.jie.foe.also === b) C.jie.foe.also = null;
  standDown(C);
}

/** Nothing left for them to do but wait. */
function standDown(C) {
  const g = C.jie.yan.by;
  if (up(g) && !g.def.guarded) sits(C, g);
}

/** The 劫 is over and told: those who sat there get up, and go (combat.js updateCombat; what becomes of him: world/yanjiu.js yanOver). */
export function yanLeaves(s, C) {
  for (const b of beastsOf(s, C)) {
    if (!b.def.flesh || b.state === 'leave' || !up(b)) continue;
    // (one who is not there any more does not walk away)
    if (s.npcs[b.npcId]?.alive === false) b.state = 'vanished';
    else Object.assign(b, { state: 'leave', st: 0, aggro: false, moving: false, move: null });
  }
}
