// (3.1) Standing by 胡三娘 while her 雷劫 comes down (docs/3.1重抄做法.md 四; the rules: foxjie.js). It goes on in the world as a
// fight does (world/combat.js runs it, and lends it its hands), but there is nothing to strike: rings of thunder come crawling
// up to where she sits, one after another, and fall. Whoever stands in the ring when it falls takes it for her — body, 護體,
// 金剛, what they wear — and what they take is not counted against her.
//
// What the thunder makes of you is how your own page ended (beats4.js wayOf), for it goes by the book:
//   'wash'           it cannot find you: stand before her, and it cannot see her either. It gropes, and strikes where it is.
//   'keep', 'none'   it finds you too: the nearer of the two it goes for. It can be led away, and stepped out of.
//   'self'           half way it stops, as if reading: met there, it is half as strong.
//   'su'             two fewer of them, the rest heavier.
// (For 'self' and 'su' a ring met on its way takes hold of you there, the lighter the farther out; stepped out of, it goes on.)
//
// C.guard = { way, list (what is to come), k (how many have started), done (how many have come down), nextAt, round,
//   bolts: [{ …foxjie.js BOLTS, x, y, state: 'crawl' | 'lost' | 'read' | 'hold' | 'fall', who: 'her' | 'you', far, st, age }],
//   she, sky (its blood: the bolts left), over: 'won' | 'lost' | 'left' | null, woodTook, told }

import { PLAYER_R } from './terrain.js';
import { hashStr, rand } from '../core/rng.js';
import { applyEffects } from '../core/effects.js';
import { newReport } from '../core/time.js';
import { startEvent } from '../core/events.js';
import { npcRealm } from './npcs.js';
import { wayOf } from './beats4.js';
import { HU, HU_AT, boltsOf, byHer, endFox, endureOf, fallRest, huState, lossOf, woodTakes } from './foxjie.js';
import { arm, beastsOf, engage, hero, hurtMe, pop, spawn, untarget } from './combat.js';

/** How far from her a ring starts. */
const FROM = 290;
/** Come up to whoever it goes for, it stands so long before it falls; so long, taking hold of you on its way. */
const FALL = 0.55;
const HOLD = 0.5;
/** Your own hand on your page: how long it stops to read, and how soon it falls on one who stands in it then. */
const READ = 1.6;
const READ_HOLD = 0.35;
/** Your page washed clean: how long it gropes with you in the way before it strikes where it is; how wide you are to it. */
const GROPE = 1.5;
const SHADE = 32;
/** It goes for you when you are nearer than she is, and no farther than this; and tires of it after so many of its crawls. */
const FINDS = 250;
const TIRES = 2.4;
/** Out of the field (foxjie.js byHer) for longer than a few seconds, and you have left her there. */
const GRACE = 4;
const MOST = 2;

const dist = (a, b, x, y) => Math.hypot(a - x, b - y);

/** Is she waiting under it, and you beside her (or was the game closed in the middle)? */
export const guardOn = (s) => !!huState(s)?.on && !huState(s).end && byHer(s);

export function beginGuard(s, C, io) {
  const H = huState(s);
  const me = hero(s, C);
  const way = wayOf(s);
  const list = boltsOf(way);
  const n = s.npcs[HU];
  const [x, y] = HU_AT;
  Object.assign(me, { poison: null, held: null });
  Object.assign(H, { caught: 0, lost: 0, led: 0, at: 0 });
  // the sky: not to be struck, its blood the bolts there are left (a mark where each 重 ends)
  const marks = [2, 3].map((r) => ({ at: list.filter((b) => b.round >= r).length / list.length }));
  const sky = spawn(s, {
    id: `tianlei_${++C.uid}`, kind: 'tianlei', name: '天雷・第一重', title: '胡三娘的雷劫', x, y: y - 60, r: 40, power: Math.max(4, Math.round(me.P)), tier: s.player.realm,
    phantom: true, cloud: 1, fixed: true, guard: true, rt: { phases: marks },
  });
  beastsOf(s, C).push(sky);
  arm(s, C, sky);
  Object.assign(sky, { state: 'chase', st: 0, aggro: true, lostT: 0, maxHp: list.length, hp: list.length });
  // and she: she does nothing but sit there
  const she = spawn(s, {
    id: `hu_${++C.uid}`, side: 'ally', kind: 'fox_spirit', who: [{ name: n.name, rank: npcRealm(n), tier: n.realm, npcId: HU }], title: n.name, x, y, r: 10, power: 10, phantom: true, guarded: true,
  });
  beastsOf(s, C).push(she);
  Object.assign(she, { state: 'sit', armed: true, maxHp: endureOf(s), hp: endureOf(s), dmg: 0, tier: n.realm, gap: 0, taken: 1, speed: 0, npcId: HU });
  C.guard = { way, list, k: 0, done: 0, nextAt: C.t + list[0].after, round: 0, bolts: [], she, sky, over: null, out: 0, told: {}, turn: (Math.abs(hashStr(`${s.seed}:hu`)) % 628) / 100 };
  engage(s, C, sky, io, '雲裡亮了一下，沒有聲音。第一重雷，落下來了！');
}

/** Said the first time only. */
function once(G, io, key, kind, text) {
  if (G.told[key]) return;
  G.told[key] = true;
  io.feed(kind, text);
}

const FIRST = {
  wash: '一個雷圈往三娘那邊爬過去了。站到它和她中間，它就看不見她。',
  keep: '一個雷圈爬過來了。你離它比她近，它就先找你：引開它，或者站住，替她接。',
  self: '一個雷圈往三娘那邊爬過去了。等它停下來認字，站進圈裡，它只剩一半的力道。',
  su: '一個雷圈往三娘那邊爬過去了。站進圈裡，替她接。',
};

/** The next of them starts: from where, and what is said. */
function starts(s, C, G, io) {
  const D = G.list[G.k++];
  // each from another side; two together, from opposite ones
  G.turn += D.after <= 1 ? Math.PI * (0.85 + 0.3 * rand(s)) : 1.7 + 1.6 * rand(s);
  const b = { ...D, id: ++C.uid, n: G.k, x: HU_AT[0] + Math.cos(G.turn) * FROM, y: HU_AT[1] + Math.sin(G.turn) * FROM, state: 'crawl', st: 0, age: 0, far: 0, who: 'her', grope: 0, read: false, t0: C.t, done: false };
  G.bolts.push(b);
  const next = G.list[G.k];
  G.nextAt = next ? C.t + next.after : Infinity;
  if (D.round !== G.round) {
    G.round = D.round;
    G.sky.name = `天雷・第${'一二三'[D.round - 1]}重`;
    if (D.round === 2) io.feed('bad', '第二重雷。一道還沒有落，下一道已經來了。');
    if (D.round === 3) io.feed('bad', '第三重雷。兩道一起，從兩邊來！');
  }
  if (!next) io.feed('bad', '最後一道了。整片天都是亮的。');
  once(G, io, 'first', 'sys', FIRST[G.way] || FIRST.keep);
}

/** (wind: how long until it is down, for whoever draws it) */
function set(b, state) {
  b.state = state;
  b.st = 0;
  b.wind = state === 'fall' ? FALL : state === 'hold' ? HOLD : 0;
}

/** Do you stand between it and her (a good way before her, and not in the middle of it)? */
function between(w, b) {
  const [hx, hy] = HU_AT;
  const dx = b.x - hx;
  const dy = b.y - hy;
  const d = Math.hypot(dx, dy) || 1;
  const along = ((w.x - hx) * dx + (w.y - hy) * dy) / d;
  const off = Math.abs((w.x - hx) * dy - (w.y - hy) * dx) / d;
  return along >= 34 && along <= d - 14 && off <= SHADE;
}

/** One ring, one frame of it. */
function crawl(s, C, G, b, dt, io) {
  const w = s.world;
  const [hx, hy] = HU_AT;
  b.st += dt;
  b.age += dt;
  const mine = dist(b.x, b.y, w.x, w.y);
  const hers = dist(b.x, b.y, hx, hy);
  const inIt = (k = 0.9) => !w.fly && mine <= b.r * k;
  if (b.state === 'fall') return b.st >= FALL ? lands(s, C, G, b, io) : undefined;
  if (b.state === 'hold') {
    if (!inIt(1)) return set(b, 'crawl');
    return b.st >= HOLD ? lands(s, C, G, b, io) : undefined;
  }
  if (b.state === 'read') {
    b.stood = inIt() ? (b.stood || 0) + dt : 0;
    if (b.stood >= READ_HOLD) return lands(s, C, G, b, io, 0.5);
    if (b.st >= READ) set(b, 'crawl');
    return undefined;
  }
  if (G.way === 'wash' && between(w, b)) {
    // it cannot find you, and you are all there is to see
    if (b.state !== 'lost') {
      b.state = 'lost';
      once(G, io, 'lost', 'good', '雷圈到了你面前，停住了，左右晃著，像是找不到路。');
    }
    b.grope += dt;
    b.x += Math.cos(b.age * 5.3 + b.n) * 34 * dt;
    b.y += Math.sin(b.age * 4.1 + b.n) * 34 * dt;
    if (b.grope >= GROPE) {
      b.blind = true;
      set(b, 'fall');
    }
    return undefined;
  }
  if (b.state === 'lost') b.state = 'crawl';
  // half way: your own hand is on your page, and it has never read the like
  if (G.way === 'self' && !b.read && hers <= FROM * 0.5) {
    b.read = true;
    set(b, 'read');
    once(G, io, 'read', 'good', '雷圈停在半路上，一明一暗的，像在認字。');
    return undefined;
  }
  // whom it goes for
  const words = G.way === 'keep' || G.way === 'none';
  if (words) {
    const you = !w.fly && mine < FINDS && mine < hers * (b.who === 'you' ? 1.25 : 1);
    if (you && b.who !== 'you') once(G, io, 'turned', 'bad', '雷圈轉了個彎，朝你來了。');
    b.who = you ? 'you' : 'her';
  } else if (inIt(0.6) && hers > b.r * 0.7) {
    // met on its way: it takes hold of you there
    if (G.way !== 'wash') return set(b, 'hold');
  }
  const [tx, ty] = b.who === 'you' ? [w.x, w.y] : [hx, hy];
  const d = dist(b.x, b.y, tx, ty);
  const go = Math.min(d, (FROM / b.crawl) * dt);
  if (d > 0.01) {
    b.x += ((tx - b.x) / d) * go;
    b.y += ((ty - b.y) / d) * go;
  }
  b.far = Math.max(b.far, Math.min(1, 1 - dist(b.x, b.y, hx, hy) / FROM));
  if (d - go <= 6 || (b.who === 'you' && b.age >= b.crawl * TIRES)) set(b, 'fall');
  return undefined;
}

/** It falls. In the ring you take it for her; else she does, if it has come so far; else the ground. */
function lands(s, C, G, b, io, share = 1) {
  const H = huState(s);
  const w = s.world;
  const [hx, hy] = HU_AT;
  b.done = true;
  G.done += 1;
  H.at = G.done;
  G.sky.hp = Math.max(0, G.list.length - G.done);
  C.fx.push({ kind: 'thunder', x: b.x, y: b.y, r: b.r, t0: C.t, dur: 0.6 });
  if (!w.fly && dist(b.x, b.y, w.x, w.y) <= b.r + PLAYER_R * 0.5) {
    const k = b.blind ? 0.5 : share < 1 ? share : b.who === 'you' ? 1 : 0.55 + 0.45 * b.far;
    const took = hurtMe(s, C, G.sky, b.mult * k, io);
    if (took >= 0) {
      H.caught += 1;
      if (s.pending || s.dead || !C.guard) return;
      io.feed('good', took ? '這一道，你替她接了。' : '護體上炸開一片白光。這一道，你替她接了。');
      return;
    }
    if (dist(b.x, b.y, hx, hy) <= b.r + 8) io.feed('bad', '你閃開了。');
  }
  if (dist(b.x, b.y, hx, hy) > b.r + 8) {
    H[b.blind ? 'lost' : 'led'] += 1;
    io.feed('good', b.blind ? '它什麼也看不清，落在了空地上。' : '雷落在空地上，草燒掉了一圈。三娘一動也沒有動。');
    return;
  }
  if (woodTakes(s, b)) {
    G.woodTook = true;
    io.feed('good', '那道雷拐了一下，劈在她身旁的雷擊木上。木頭燒成了灰。');
    return;
  }
  const loss = Math.max(1, Math.round(lossOf(s, b)));
  const she = G.she;
  she.hp = Math.max(0, she.hp - loss);
  she.flashT = C.t;
  pop(C, hx, hy, String(loss), 'ally', she.R.tall);
  const left = she.hp / she.maxHp;
  io.feed('bad', left <= 0 ? '雷落下去，圈子中間的人影晃了一下，不見了。' : left < 0.25 ? '雷落在三娘身上。她的影子晃了一下，變小了，又大了回來。' : left < 0.5 ? '雷落在三娘身上。她吐出一口白煙。' : '雷落在三娘身上。她沒有出聲。');
}

/** One frame of it (combat.js updateCombat). */
export function guardTick(s, C, dt, io) {
  const G = C.guard;
  const w = s.world;
  if (G.over) return;
  if (!byHer(s)) {
    if (!G.out) io.feed('bad', '再往外走，就只剩她一個人了。');
    G.out += dt;
    if (G.out >= GRACE) return closes(s, C, G, 'left');
  } else G.out = 0;
  if (G.k < G.list.length && C.t >= G.nextAt && G.bolts.length < MOST) starts(s, C, G, io);
  for (const b of G.bolts) {
    if (!b.done) crawl(s, C, G, b, dt, io);
    if (s.pending || s.dead || !C.guard) return;
    if (G.she.hp <= 0) break;
  }
  G.bolts = G.bolts.filter((b) => !b.done);
  if (G.she.hp <= 0) closes(s, C, G, 'lost');
  else if (G.done >= G.list.length) closes(s, C, G, 'won');
}

/** The last of it: the sky goes, and she is no longer drawn as one under it (what is told comes a breath after: endGuard). */
function closes(s, C, G, over) {
  G.over = over;
  G.bolts = [];
  for (const b of [G.sky, G.she]) {
    Object.assign(b, { state: 'vanish', st: 0, aggro: false, moving: false, move: null, token: false });
    untarget(C, b);
  }
  if (over === 'won') C.beaten += 1;
}

/** The card that tells it. */
function told(s, end, how) {
  endFox(s, end, how);
  startEvent(s, 'hl_after', { npcId: end === 'won' ? HU : null, data: { end, how } });
}

/** The fight is over (combat.js finish): how it ended for her. */
export function endGuard(s, C) {
  const G = C.guard;
  C.guard = null;
  Object.assign(hero(s, C), { shield: 0, shieldT: 0, poison: null, ward: null });
  if (G.over === 'left') return told(s, fallRest(s, G.done, G.she.hp) > 0 ? 'won' : 'lost', 'left');
  return told(s, G.over === 'won' ? 'won' : 'lost', 'you');
}

/** You went down beside her: the rest of it comes down on her alone. */
export function guardFell(s, C) {
  const G = C.guard;
  closes(s, C, G, 'fell');
  C.guard = null;
  const me = hero(s, C);
  const half = () => {
    me.hp = Math.max(1, Math.round(me.cap * 0.5));
    me.mp = Math.round(me.maxMp * 0.5);
  };
  half();
  applyEffects(s, [['hurt', 2]], {}, newReport());
  if (s.dead) return;
  hero(s, C);
  half();
  told(s, fallRest(s, G.done, G.she.hp) > 0 ? 'won' : 'lost', 'fell');
}

/** The rings on the ground now (for the little map; art/combatfx.js draws them from C.guard). */
export function boltsNow(C) {
  return C.guard ? C.guard.bolts.filter((b) => !b.done) : [];
}
