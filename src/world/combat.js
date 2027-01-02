// 即時戰鬥: a fight that happens where you stand, while you move. A beast
// that sees you comes for you; it gathers itself before it strikes (you can
// see it on the ground) and stands open after; you strike, cast, step aside.
// If it is too much for you, you run — far enough, into thick wood, into a
// town — and it gives up. All in world units and seconds, on the same ground
// and the same clock as walking: explore.js runs it every frame, and the
// beast you fight is the beast that was out there, not a copy of it.
//
// What roams comes alone or in a group: a pack takes turns at you and
// circles while it waits, and breaks once enough of it is down; a snake lies
// hidden and strikes first; robbers and the restless dead come up to have a
// word (their event) — and if you choose to fight, or to run, it plays out
// here, and the story ends the way the fight did (core/events.js).

import { collides, speedAt, terrainAt, regionAt, isReachable, isAiry, isSea, findPath, nearestOpen, world, PLAYER_R } from './terrain.js';
import { T, CARRY_SAY } from './geo.js';
import { BEASTS } from './places.js';
import { NODES, nodeQi } from './map.js';
import { npcRealm } from './npcs.js';
import { FOES } from '../content/foes.js';
import { EVENTS } from '../content/index.js';
import { MOVES, STRIKES, DASH, PILLS, PILL_CD, BEAST_MOVES } from '../content/moves.js';
import * as SK from './skills.js';
import { TALISMANS } from '../content/arts.js';
import { SHENG, KE_MULT, CHAIN, ROOT_MULT, keOf, shengWord, keWord } from '../content/wuxing.js';
import { TECHS } from '../content/techniques.js';
import { ITEMS } from '../content/items.js';
import { power } from '../core/cultivation.js';
import { pools, gearOf } from '../core/body.js';
import { applyEffects, addItem } from '../core/effects.js';
import { notice, startEvent, choose, fightChoice, endRealFight, resolve } from '../core/events.js';
import { jieFalls, jieOver } from '../core/jie.js';
import { newReport, spendHours } from '../core/time.js';
import { rand } from '../core/rng.js';
import { weatherNow, moonTonight } from './weather.js';
import { watchOn, nightOf, fieldOf, pastNight, watchBegins, strokeLanded, helpersAt, scarredAt, hillHolds, tonight, INK_MAX, WATCH_SECONDS, STROKE_FIRST, RING_CORNER, RING_KNOT_AT } from './night.js';
import { onBeaten, banditsHostile } from './factions.js';
import { SHENTONG } from '../content/shentong.js';
import { shenOf, knowsShen } from './shentong.js';
import { luckOf, pageClosed } from './page.js';
import { GAP, SHARE, ALLY_SHARE, ALLY_LIFT, BOSS_HP, biteOver, takenOver } from './odds.js';
import { darkAt } from './dark.js';
import { hash2 } from './noise.js';
// ((3.1) it and this file lend each other a hand: only ever called while a fight runs, never as they load)
import { beginGuard, boltsNow, endGuard, guardFell, guardOn, guardTick } from './foxfight.js';
// ((3.2) the 劫雲: where it falls, and what it does there)
import { INK_FOUND, findsYou } from './leijie.js';
import { cloudOn, drawn, landed } from './thunder.js';
// ((3.2) 衍九, who comes for your body in the middle of it, and whoever sits by for you: again hand in hand)
import { fenced, yanAside, yanBegins, yanLeaves, yanStops, yanTick } from './yanfight.js';

/** A beast of your own strength falls to about this many plain blows… */
const HITS = 18;
/** …and fells you with about this many bites, if you never get out of the way. */
const BITES = 8;
/** Far stronger than a beast, and it runs. */
const FAR_STRONGER = 2.2;
/** Further off than this, a beast rests at home and is not thought about. */
const AWAKE = 1700;
/** Ground a beast will not follow you onto. */
const REFUGE = new Set(['town', 'market', 'sect', 'temple']);
/** (2.1) In the sea, a dash is a burst of swimming: this share as far (and only through the water). */
export const SWIM_DASH = 0.6;
/** The fight's clock: game hours that pass for each second of fighting (walking passes far more). */
export const FIGHT_HOURS = 1 / 120;
/** A beast's 境界, as it is named. */
export const TIER_NAME = ['凡獸', '一階', '二階', '三階', '四階', '五階'];
/** A person's, likewise. */
const PERSON_RANK = ['凡人', '煉氣', '築基', '金丹', '元嬰', '化神'];

/** What a beast is doing that means it is after you. */
const HUNTING = new Set(['chase', 'windup', 'leap', 'recover', 'hop', 'howl', 'roar', 'stun', 'flinch']);
/**
 * Out of the fight: dead and fading, gone until it comes back, running off,
 * on its knees, on its way (the matter settled).
 */
const DOWN = new Set(['dead', 'gone', 'vanish', 'flee', 'yield', 'leave', 'down']);

/** The cold's moves: what they slow, they freeze stiff (北原). */
const FROSTY = new Set(['frost', 'frostring', 'frostbreath', 'icesilk', 'icespike']);

const FALL_TEXT = {
  // (2.1) 外海: you go under; the fishermen find you (world/explore.js rescued)
  shark: '鯊魚咬住你的腿，把你往水底下拖。海水灌進了你的口鼻，四周一下子全黑了——',
  demon_wolf: '妖狼把你撲倒在地。牠的牙擦過你的喉嚨，眼前一黑——\n\n醒來時，天色已經變了。那頭狼不見了，大概是嫌你不好吃。你身上多了好幾道血口。',
  fire_tiger: '赤炎妖虎把你撲倒在地，一股熱浪燎得你睜不開眼——\n\n醒來時，你躺在焦土邊上，衣衫燒得破破爛爛，渾身是傷。那頭大虎早已不見蹤影。',
  toad_king: '毒蟾王的舌頭把你捲倒在泥水裡，一口毒漿噴在你臉上——\n\n醒來時，你趴在沼邊的蘆葦裡，渾身腫得發亮，喉嚨火辣辣的。',
  gu_mother: '蠱母的毒鉗夾住了你，一股麻從腳底竄上頭頂——\n\n醒來時，你倒在谷口的亂石間，渾身青紫，嘴裡一股腥甜。蠱母沒有追出來：牠從不出谷。',
  // 西漠 (0.22)
  scorpion: '沙蠍的尾巴扎進你的肩頭，一股火燒似的疼往心口鑽——\n\n醒來時，你躺在沙窩裡，半邊身子還是麻的。那些沙蠍早鑽回沙子底下了。',
  sand_wolf: '沙狼把你撲倒在沙地上，熱沙灌了你一嘴——\n\n醒來時，風已經把狼的足跡抹平了。你身上多了幾道血口，水囊也被咬破了。',
  vulture: '禿鷲的彎刀架上了你的脖子。他沒有砍下去，只是笑了笑，一刀柄砸在你的後腦上——\n\n醒來時，你被扔在戈壁邊上，身上的東西被翻過一遍。風裡還有他的笑聲。',
  kuchan: '一記金色的掌印印在你的胸口，耳邊轟的一聲，像有人撞響了一口大鐘——\n\n醒來時，你躺在峽谷口的沙地上，不知道是怎麼出來的。寺裡的唸經聲，還在一遍一遍地響。',
  sand_jiao: '沙蛟把你拖進了流沙，沙子灌進你的口鼻——\n\n醒來時，你趴在流沙邊上的硬地上，不知道是怎麼爬出來的。身後的沙地平得像什麼也沒發生過。',
  stone_general: '石戟掃中了你，你飛出去，撞在殘牆上——\n\n醒來時，天已經黑了。星門前的石翁仲又站回了原處，一動不動，好像從來沒有動過。',
  ice_wolf: '冰原狼把你撲倒在雪裡，一口咬住了你的肩——\n\n醒來時，你半個身子埋在雪堆裡，凍得嘴唇發紫。狼走了，雪地上只剩一攤凍住的血。',
  snow_leopard: '雪豹從背後撲上來，你連牠的影子都沒看清——\n\n醒來時，你倒在岩石底下，背上三道爪痕，血已經凍住了。',
  snow_ape: '雪猿的拳頭像一塊冰石，砸在你胸口——\n\n醒來時，你躺在雪坡底下，肋骨疼得喘不過氣。山坡上傳來雪猿的怪叫，越來越遠。',
  bailang_king: '白狼王一口咬住你，把你甩了出去——\n\n醒來時，風雪已經停了。你躺在冰原上，身邊一圈狼的爪印，牠們圍著你轉了很久，最後走了。',
  silk_queen: '冰蠶絲把你從頭到腳裹了起來，冷得像沉進了冰河——\n\n醒來時，你躺在巷道口，渾身的霜慢慢化成了水。你不知道是誰把你拖出來的。',
  ape_king: '雪猿王把你舉過頭頂，往雪坡下一扔——\n\n醒來時，你被埋在一堆雪裡，只露出一張臉。費了好大的勁，才把自己挖了出來。',
  ice_qilin: '冰麟的角挑中了你，寒氣順著傷口一直灌進心口——\n\n醒來時，你躺在裂谷口外的雪地上。冰麟沒有追出來；牠只是把你扔出了牠的地方。',
  snow_wraith: '那個白影子貼上你的背，你只覺得一陣徹骨的冷——\n\n醒來時，你趴在冰面上，嘴裡全是冰碴子，天已經亮了。',
  beast: '你倒下了，眼前一黑——\n\n醒來時，天色已經變了。四下無人，只剩一身的傷。',
  // (3.0) 天傾: how you went down; who found you is the map's to say (geo.js CARRY_SAY)
  tian_du: '牠們從四面八方爬上來，一隻疊著一隻。你聽見身上有很多張嘴，在一頁一頁地翻——',
  du_mu: '天蠹母的身子壓了下來，像一本合上的書——',
  xing_hai: '那一拳落下來的時候，是燙的。你飛出去，撞在一塊石頭上，那塊石頭還亮著——',
  lei_mang: '麻從小腿一路竄到舌根。你想喊，嘴張不開，一頭栽進了泥水裡——',
  shi_lei: '石頭的影子蓋住了你。你舉起手，什麼也沒有擋住——',
  lei_shou: '你聽見一聲鼓響，在肚子裡響的，是你自己的肚子。然後什麼聲音也沒有了——',
};

// ── the fight's own state (never saved: a fight does not outlast closing the game) ──

const LIVE = new WeakMap();

export function combatOf(s) {
  let C = LIVE.get(s);
  if (!C) {
    C = {
      on: false, t: 0, me: null, beasts: null, shots: [], fx: [], pops: [], pools: [], hits: [], preview: null, notes: [], signals: [],
      beaten: 0, foes: new Set(), quiet: 0, outcome: null, trial: null, jie: null, night: null, guard: null, rt: null, heard: {}, told: {}, uid: 0, bursts: [], cage: null,
    };
    LIVE.set(s, C);
  }
  return C;
}

/** Are you in a fight right now? */
export function inCombat(s) {
  return combatOf(s).on;
}

/** You crossed into another map: its beasts are another lot, and nothing from the last one is in the air. */
export function leaveMap(s) {
  const C = combatOf(s);
  Object.assign(C, { on: false, beasts: null, shots: [], fx: [], pops: [], pools: [], hits: [], preview: null, foes: new Set(), trial: null, jie: null, guard: null, outcome: null, whirl: null, bursts: [], cage: null });
  if (C.me) Object.assign(C.me, { act: null, dash: null, kb: null, target: null, auto: false, hold: false, press: 0, steer: null, trail: [] });
}

// ── you ──

/**
 * You in a fight: cooldowns, what you are doing, what is on you. Your blood
 * and 靈力 are the ones in the save (core/body.js), worked on where they are,
 * so what a fight takes you carry away from it.
 */
export function hero(s, C = combatOf(s)) {
  const p = s.player;
  const V = pools(s);
  const maxMp = Math.max(V.maxMp, C.trial?.lend || 0);
  let me = C.me;
  if (!me) {
    me = C.me = {
      cds: {}, act: null, dash: null, kb: null, inv: 0, shield: 0, shieldT: 0, poison: null, regen: null, ward: null,
      hurtT: -99, flashT: -99, target: null, auto: false, hold: false, press: 0, steer: null, dir: [1, 0], trail: [],
    };
    Object.defineProperty(me, 'hp', { get: () => p.hp, set: (v) => { p.hp = v; }, enumerable: true });
    Object.defineProperty(me, 'mp', { get: () => p.mp, set: (v) => { p.mp = v; }, enumerable: true });
  }
  // grown stronger (a breakthrough, a wound healed, 靈力 lent): the new room comes filled
  if (me.cap > 0 && V.cap > me.cap) me.hp += V.cap - me.cap;
  if (maxMp > (me.maxMp ?? maxMp)) me.mp += maxMp - me.maxMp;
  me.P = V.P;
  me.baseHp = V.baseHp;
  me.maxHp = V.maxHp;
  me.cap = V.cap;
  me.maxMp = maxMp;
  me.gear = V.G;
  me.atk = 1.5 + 0.5 * V.P;
  me.crit = 0.05 + (p.attrs.jiyuan ?? 5) * 0.008 + V.G.crit;
  me.realm = p.realm;
  if (me.hp > V.cap) me.hp = V.cap;
  if (me.mp > maxMp) me.mp = maxMp;
  return me;
}

/** Your plain blow, by what you hold. */
export function strikeOf(s) {
  const w = s.player.weapon;
  return STRIKES[w] || STRIKES[ITEMS[w]?.strike] || STRIKES.fists;
}

/** What your weapon looks like in your hand (one that borrows another's swing looks like it too). */
export function weaponLook(s) {
  const w = s.player.weapon;
  return (w && !STRIKES[w] && ITEMS[w]?.strike) || w;
}

// What is yours, the sets you carry, 心法 and practice: world/skills.js.
export const movesOf = SK.movesOf;

/**
 * What you can cast now: the set in hand (修煉 → 技能), its places in order,
 * the empty ones left out (a move out of reach stays, to say why). 戰鬥試煉
 * lends you its own three.
 */
export function kitOf(s) {
  return SK.hotbarOf(s, undefined, !!combatOf(s).trial).filter(Boolean);
}

/** The set in hand place by place (null: an empty place), for the buttons. */
export function hotbarOf(s) {
  return SK.hotbarOf(s, undefined, !!combatOf(s).trial);
}

/** Choose the first set's moves (null: let it choose itself) — as before there were sets. */
export function setKit(s, ids) {
  if (!ids || !ids.length) return SK.autoSet(s, 0);
  for (let i = 0; i < SK.SLOTS; i++) SK.assignSlot(s, 0, i, ids[i] && MOVES[ids[i]] ? ids[i] : null);
  return true;
}

/** The set Tab (or the 組 button) would bring to hand: the next with a move you can use in it (null: there is none, or this is the 試煉). */
export function nextSetOf(s) {
  if (combatOf(s).trial) return null;
  const cur = SK.hotbarState(s).cur;
  const open = SK.setsOpen(s);
  for (let k = 1; k < open; k++) {
    const set = (cur + k) % open;
    if (SK.hotbarOf(s, set).some((m) => m && !m.locked)) return set;
  }
  return null;
}

/**
 * Bring another set to hand in a fight (to: a set, or the next worth having):
 * not halfway through a cast, nor in the 試煉 (it lends its own). Cooldowns
 * go with the moves, not the set: changing sets does not cool anything sooner.
 */
export function useSetCmd(s, to = null) {
  const C = combatOf(s);
  const me = hero(s, C);
  if (C.trial || (me.act?.kind === 'cast' && !me.act.done)) return false;
  const next = to === null ? nextSetOf(s) : to;
  if (next === null || next === SK.hotbarState(s).cur) return false;
  return SK.useSet(s, next);
}

/** How soon you can step aside again: quicker as your cultivation deepens. */
export function dashCd(s) {
  const p = s.player;
  const base = p.realm === 0 ? 2.6 : p.realm === 1 ? DASH.cd - p.stage * 0.03 : p.realm === 2 ? 1.7 : 1.4;
  // (踏雲身 and its like)
  return base * (1 + SK.passiveStats(s).dashCd);
}

// ── the beasts ──

function seedOf(def, k) {
  return (Math.abs(Math.round(def.x * 7919 + def.y * 104729 + k * 7177)) % 2147483646) + 1;
}

/** Where it rests when it is not after anyone: a snake lies hidden in the grass. */
function homeState(b) {
  return b.R.ambush ? 'hide' : 'idle';
}

/**
 * One of a group (k: which; the first is its leader, if it has one). A group
 * from a story names each of its own: kinds, who (name, realm, the person they
 * are), at (where each stands); side: 'ally' for those who fight beside you.
 */
export function spawn(s, def, k = 0) {
  const kind = def.kinds?.[k] ?? (k === 0 && def.lead ? def.lead : def.kind);
  const K = FOES[kind];
  const n = def.n || 1;
  // a group stands about its ground, not on one spot
  let x = def.x;
  let y = def.y;
  if (def.at?.[k]) [x, y] = def.at[k];
  else if (n > 1) {
    const a = (k / n) * Math.PI * 2 + 0.7;
    const nx = def.x + Math.cos(a) * def.r * 0.3;
    const ny = def.y + Math.sin(a) * def.r * 0.3;
    if (!(K.rt?.sea ? seaHit : collides)(s, nx, ny, 12)) [x, y] = [nx, ny];
  }
  const R = { ...K.rt, ...(def.rt || null) };
  const who = def.who?.[k] || null;
  const b = {
    uid: n > 1 ? `${def.id}:${k}` : def.id, k, def, kind, K, R, phantom: !!def.phantom, story: !!def.story, summon: !!def.summon, side: def.side || 'foe',
    // (the 黑風寨 does not stop to talk with someone who has spilled that much of its blood)
    lead: k === 0 && !!(def.lead || def.leader), talker: !!(R.talk && def.event && !def.story) && !(def.kind === 'bandit' && banditsHostile(s)), cond: (def.event && !def.story && EVENTS[def.event]?.cond) || def.cond || null,
    baseName: who?.name || (k === 0 && def.name) || K.name, baseRank: who?.rank || null, baseTier: who?.tier ?? null, npcId: who?.npcId || null,
    home: [x, y], x, y, vx: 0, vy: 0, face: 1, dir: [1, 0], moving: false,
    state: 'idle', st: 0, wait: 1 + k * 0.7, tx: x, ty: y, cds: {}, hp: null, maxHp: null, armed: false, aggro: false,
    strafe: k % 2 ? -1 : 1, lostT: 0, calm: 0, flashT: -99, burn: null, enraged: false, howled: false, fade: 0,
    token: false, rest: 0, pause: 0, stay: false, seed: seedOf(def, k),
  };
  // its own dice for how it moves and what it tries (the save's dice are left for the story)
  b.rng = () => (b.seed = (b.seed * 16807) % 2147483647) / 2147483647;
  reset(b);
  return b;
}

export function beastsOf(s, C = combatOf(s)) {
  if (!C.beasts) C.beasts = BEASTS.flatMap((def) => Array.from({ length: def.n || 1 }, (_, k) => spawn(s, def, k)));
  return C.beasts;
}

/** It and the rest of its group. */
function groupOf(s, C, b) {
  return beastsOf(s, C).filter((x) => x.def === b.def);
}

/**
 * Out there now: not killed (or run off) and waiting to come back, and its
 * story could happen now (the season for snakes; robbers who have not taken
 * you in). Those you are dealing with stay until the matter is settled.
 */
function present(s, b) {
  if (b.phantom || b.stay || b.story || b.summon) return true;
  // (down, or running off: there till it has faded — not gone between one moment and the next)
  if ((b.state === 'dead' || b.state === 'flee') && b.fade < 1) return true;
  const m = s.world.mobs || {};
  if (s.day < (m[b.def.id] ?? -1)) return false;
  if (b.uid !== b.def.id && s.day < (m[b.uid] ?? -1)) return false;
  return !b.cond || !!b.cond(s);
}

/** Keep it away for a while (the longer of what is already set and this). */
function away(s, key, days) {
  const m = s.world.mobs;
  m[key] = Math.max(m[key] ?? 0, s.day + days);
}

const alive = (b) => !DOWN.has(b.state) && b.state !== 'vanished';
/** One of the map's own: not a likeness, nor one of a story's, nor one called into a fight. */
const wild = (b) => !b.phantom && !b.story && !b.summon && !b.stay;
/** One that has no place of its own to come back to (a story's, one called in, (3.0) one that came upon you out of the dark): once gone, gone for good. */
const passing = (b) => b.story || b.summon || !!b.def.loose;
/** Alive, and not hidden: something you can see to go for. */
// (the 劫雲 is the sky: never seen, never aimed at)
const seen = (b) => alive(b) && b.state !== 'hide' && !b.def?.cloud;
const hunting = (b) => b.side !== 'ally' && b.aggro && HUNTING.has(b.state);
/** Against you (not one of those at your side). */
const foe = (b) => b.side !== 'ally';

/** The beasts near you, for drawing and for picking whom to strike (the dead fade out among them). */
export function beastsInWorld(s, radius = 1400) {
  const w = s.world;
  // (the 劫雲 is the sky over you, not a thing in the world: nothing draws it or points at it)
  return beastsOf(s).filter((b) => b.state !== 'gone' && b.state !== 'vanished' && !b.def.cloud && present(s, b) && Math.abs(b.x - w.x) < radius && Math.abs(b.y - w.y) < radius);
}

/** The people (by id) in a fight the story started, or still standing there after it ((3.1) or whom you stand by, (3.2) or who came into your 劫): drawn as fighters, not where they would be. */
export function fightingPeople(s) {
  return new Set(beastsOf(s).filter((b) => (b.story || b.def.guarded || b.def.flesh) && b.npcId && b.state !== 'vanished').map((b) => b.npcId));
}

/** (3.2) Under the 雷劫: which 重 of it this is, and how many breaths are left of it (for the line beneath your name). */
export function jieLine(s) {
  const b = combatOf(s).jie?.foe;
  if (!b?.def.cloud || !alive(b)) return '';
  return `${'一二三四'[b.phase] || '四'}重雷・${Math.max(1, Math.ceil((b.hp / b.maxHp) * b.def.cloud))}息`;
}

/** The boss you are fighting, if it is one (for the bar across the top): its blood, the marks where it changes, its rage. */
export function bossOf(s) {
  const C = combatOf(s);
  if (!C.on) return null;
  const w = s.world;
  let best = null;
  let bd = Infinity;
  for (const b of beastsOf(s, C)) {
    if (!b.K.boss || !foe(b) || !b.aggro || !b.armed || !alive(b) || !present(s, b)) continue;
    const d = Math.hypot(b.x - w.x, b.y - w.y);
    // (one left far behind is not the one in front of you)
    if (d > AWAKE) continue;
    // ((3.2) whoever comes at you out of the 劫雲 is who you are fighting, not the cloud)
    const far = d + (C.jie && b.def.cloud ? AWAKE : 0);
    if (far < bd) {
      bd = far;
      best = b;
    }
  }
  if (!best) return null;
  return { uid: best.uid, name: best.name, el: best.K.el || null, rank: rankOf(best), hp: best.hp, maxHp: best.maxHp, marks: (best.R.phases || []).map((p) => p.at), phase: best.phase, enraged: !!best.enraged, gap: best.gap };
}

/** Beasts you could go for (they show the act button: 出手). */
export function beastTargets(s) {
  return beastsInWorld(s, 700)
    .filter((b) => seen(b) && foe(b))
    .map((b) => ({ kind: 'beast', id: b.uid, x: b.x, y: b.y, name: b.name, verb: '出手', reach: 300 }));
}

function tierOf(b) {
  return b.tierSet ?? b.def.tier ?? b.R.tier ?? 1;
}

/** What it is, as a fighter: a beast's 階, a person's realm. */
export function rankOf(b) {
  if (b.phantom) return '';
  return b.rank || b.R.rank || (b.R.person ? PERSON_RANK : TIER_NAME)[tierOf(b)] || '';
}

/** Back home and calm, as if nothing happened (and as it was before any story touched it). */
function reset(b) {
  Object.assign(b, {
    x: b.home[0], y: b.home[1], tx: b.home[0], ty: b.home[1], state: homeState(b), st: 0, wait: 1, aggro: false,
    hp: b.maxHp, armed: false, burn: null, enraged: false, howled: false, fade: 0, lostT: 0, calm: 0, move: null, moving: false,
    token: false, rest: 0, pause: 0, stay: false, Dset: null, tierSet: b.baseTier, rank: b.baseRank, name: b.baseName, tgt: null,
    phase: 0, moves: null, combo: 0, zones: null, holding: false, lowDone: false, wary: false, poise: 0, dodgeT: 0, gen: 0,
    step: 0, balk: 0, shy: false, turned: 0, caught: false, litYou: false,
  });
  // a leap or a shot takes a moment to come: it does not open with one (nor with a call to others)
  b.cds = Object.fromEntries((b.R.moves || []).map((id) => [id, BEAST_MOVES[id].first ?? (BEAST_MOVES[id].shape === 'fan' ? 0 : 1.2)]));
}

/** What it can do now (a boss worn past a mark fights another way). */
function movesNow(b) {
  return b.moves || b.R.moves || [];
}

/**
 * Size a beast against you as you are now: its blood, its bite, its pace, and
 * the gap between your realms. A group shares out what a fight with all of it
 * asks of you (its leader a larger part), as the old fights did.
 */
export function arm(s, C, b) {
  if (b.side === 'ally') return armAlly(b);
  const me = hero(s, C);
  const K = b.K;
  const R = b.R;
  const def = b.def;
  const n = def.n || 1;
  const mean = def.lead && n > 1 ? (n + 0.5) / n : 1;
  const D = ((b.Dset ?? def.power ?? 20) * (b.lead ? 1.5 : 1)) / mean;
  const share = SHARE[Math.min(n, SHARE.length - 1)] * (R.share ?? 1);
  const shape = Math.sqrt(K.hp * K.atk);
  const rel = Math.pow(D / me.P, GAP) * share;
  const tier = tierOf(b);
  const gap = tier - me.realm;
  const frac = b.maxHp ? Math.max(0.05, b.hp / b.maxHp) : 1;
  b.D = D;
  b.tier = tier;
  b.gap = gap;
  b.maxHp = Math.max(6, Math.round(((me.atk * HITS * rel * K.hp) / shape) * (K.boss ? BOSS_HP : 1)));
  b.hp = Math.max(1, Math.round(b.maxHp * frac));
  // 境界壓制: a realm above yours bites harder, moves faster, and shrugs off most of what you do
  // (one below yours, a little the other way)
  b.dmg = ((((me.baseHp ?? me.maxHp) / BITES) * rel * K.atk) / shape) * biteOver(gap);
  // under a blood moon, everything out there has red eyes
  if (!b.story && moonTonight(s, 'bloodmoon')) b.dmg *= 1.15;
  // (1.3) about a place struck hard on the night of the blood moon, for a year after: red-eyed still
  if (!b.story && !b.phantom && scarredAt(s, b.home[0], b.home[1])) {
    b.dmg *= 1.2;
    b.maxHp = Math.round(b.maxHp * 1.15);
    b.hp = Math.max(1, Math.round(b.maxHp * frac));
  }
  b.speed = R.speed * (gap > 0 ? 1 + 0.08 * gap : 1);
  b.taken = takenOver(gap) * (R.parry ?? 1);
  b.armed = true;
}

/** Someone at your side: a fighter of their own strength (a share of what the fight asks), like you in the making. */
function armAlly(b) {
  const p = (b.Dset ?? b.def.power ?? 20) * ALLY_SHARE;
  const frac = b.maxHp ? Math.max(0.05, b.hp / b.maxHp) : 1;
  b.D = p;
  b.tier = tierOf(b);
  b.gap = 0;
  b.maxHp = Math.round(20 + 2.6 * p);
  b.hp = Math.max(1, Math.round(b.maxHp * frac));
  b.dmg = 1.5 + 0.5 * p;
  b.speed = b.R.speed;
  b.taken = 1;
  b.armed = true;
}

/** Trees hide you: in a wood a beast sees you later and loses you sooner. */
function cover(s) {
  const t = terrainAt(s.world.x, s.world.y);
  return t === T.DEEP ? 0.65 : t === T.FOREST ? 0.8 : 1;
}

/** How far off a beast sees you: further in its hunting hours, less when it dozes at noon (the dead walk by night). */
function sightOf(s, b) {
  // up in the air, nothing on the ground can get at you
  if (s.world?.fly) return 0;
  // (2.1) one of the sea's own (a shark): only one in the water with it
  if (b.R.sea && !s.world?.swim) return 0;
  // ((3.0) what only comes out in the dark has no eyes for one who stands in the light)
  if (b.R.darkling && !darkAt(s, s.world.x, s.world.y)) return 0;
  const R = b.R;
  const night = s.tod >= 19.5 || s.tod < 5;
  const noon = s.tod >= 10.5 && s.tod < 14.5;
  const me = combatOf(s).me;
  // 斂息: it has to come right up to you; 驅邪: the dead will not look your way
  const hush = me?.hidden > 0 ? 0.3 : 1;
  if (me?.exorcise > 0 && b.K.spirit) return 0;
  // rain and fog hide you a little; the full moon stirs the dead, a blood moon stirs everything
  const sky = Math.pow(weatherNow(s).see, 0.8) * (moonTonight(s, 'bloodmoon') ? 1.4 : b.K.spirit && moonTonight(s, 'fullmoon') ? 1.3 : 1);
  return R.sight * (night ? R.night ?? 1.2 : (noon ? R.noon ?? 1 : 1) * (R.day ?? 1)) * cover(s) * hush * sky;
}

/** Inside a town (a temple, a sect), you are out of a beast's reach. */
function refuge(s, x, y) {
  return REFUGE.has(NODES[regionAt(s, x, y)]?.kind);
}

/** Where you are now, can it get at you? Not in a town, not up in the air; (2.1) one of the sea's own, not out of the water. */
function outOfReach(s, b = null) {
  return !!s.world.fly || refuge(s, s.world.x, s.world.y) || (!!b?.R.sea && !s.world.swim);
}

/** (2.1) What stops one of the sea's own (a shark): anything that is not the sea, about it as far as its body. */
function seaHit(s, x, y, r) {
  const k = r * 0.7;
  return !isSea(x, y) || !isSea(x + k, y) || !isSea(x - k, y) || !isSea(x, y + k) || !isSea(x, y - k);
}

/** What stops it moving: rock, walls, the water (for one of the sea's own, the land). */
function hitOf(b) {
  return b.R.sea ? seaHit : collides;
}

/**
 * Move something (with x, y) along (ux, uy) by len, sliding along whatever it bumps into (hit: what stops it, if not
 * the usual). Returns how far it went.
 */
export function slide(s, o, ux, uy, len, r, hit = collides) {
  if (!(len > 0)) return 0;
  const n = Math.max(1, Math.ceil(len / 6));
  let moved = 0;
  for (let k = 0; k < n; k++) {
    const sx = (ux * len) / n;
    const sy = (uy * len) / n;
    if (!hit(s, o.x + sx, o.y + sy, r)) {
      o.x += sx;
      o.y += sy;
      moved += Math.hypot(sx, sy);
    } else if (sx && !hit(s, o.x + sx, o.y, r)) {
      o.x += sx;
      moved += Math.abs(sx);
    } else if (sy && !hit(s, o.x, o.y + sy, r)) {
      o.y += sy;
      moved += Math.abs(sy);
    } else break;
  }
  return moved;
}

/** A beast's pace over this ground: thick wood slows a big body more than it slows you. */
function paceOf(b) {
  return Math.pow(speedAt(b.x, b.y), b.R.bulk ?? 1);
}

export function beastStep(s, b, ux, uy, len) {
  // it will not come into a town after you (people from a story go where they please)
  if (!b.phantom && !b.story && refuge(s, b.x + ux * Math.min(len + 14, 30), b.y + uy * Math.min(len + 14, 30))) return 0;
  // ((3.0) what only comes out in the dark will not set foot in the light; one caught out in it may go where it likes)
  if (b.R.darkling && len > 0) {
    const holes = eaten(combatOf(s));
    if (!darkAt(s, b.x + ux * (len + 8), b.y + uy * (len + 8), holes) && darkAt(s, b.x, b.y, holes)) return 0;
  }
  const x0 = b.x;
  const y0 = b.y;
  const moved = slide(s, b, ux, uy, len, b.R.body * 0.65, hitOf(b));
  if (Math.abs(ux) > 0.15 && !b.R.turn) b.face = ux < 0 ? -1 : 1;
  return tethered(b, x0, y0) ? 0 : moved;
}

/**
 * (2.3) One bound to a place — 墨色的你, to the deepest place of 墟底 (R.tether: [x, y, r]): it goes no further out from
 * it than r (a step that would take it further is not taken). Returns whether it was held back.
 */
function tethered(b, x0, y0) {
  const T = b.R.tether;
  if (!T) return false;
  const d = Math.hypot(b.x - T[0], b.y - T[1]);
  if (d <= T[2] || d <= Math.hypot(x0 - T[0], y0 - T[1])) return false;
  b.x = x0;
  b.y = y0;
  return true;
}

function look(b, ux, uy) {
  // ((3.0) one of stone turns slowly, so far and no further in a moment: you can get round behind it)
  if (b.R.turn) [ux, uy] = turned(b, ux, uy);
  b.dir = [ux, uy];
  if (Math.abs(ux) > 0.15) b.face = ux < 0 ? -1 : 1;
}

/** (3.0) How far round toward (ux, uy) it has got by now (R.turn: radians a second; b.turned: what is left of this moment's). */
function turned(b, ux, uy) {
  const a0 = Math.atan2(b.dir[1], b.dir[0]);
  const da = Math.atan2(Math.sin(Math.atan2(uy, ux) - a0), Math.cos(Math.atan2(uy, ux) - a0));
  const k = Math.min(Math.abs(da), b.turned || 0);
  b.turned = (b.turned || 0) - k;
  const a = a0 + Math.sign(da) * k;
  return [Math.cos(a), Math.sin(a)];
}

/**
 * (3.0) Where a blow lands on one armoured in front (石儡: R.armor { front, side, back }): how much of it tells, by
 * where it comes from.
 */
function plateOf(b, from) {
  const d = Math.hypot(from.x - b.x, from.y - b.y) || 1;
  const c = ((from.x - b.x) * b.dir[0] + (from.y - b.y) * b.dir[1]) / d;
  return c > 0.3 ? b.R.armor.front : c < -0.3 ? b.R.armor.back : b.R.armor.side;
}

/** (3.0) Where the light has just been eaten away (天蠹母: a pool of the kind 'dark'). */
const eaten = (C) => (C.pools.some((p) => p.kind === 'dark') ? C.pools.filter((p) => p.kind === 'dark') : null);

/** Is (px, py) inside the fan of a blow from (x, y) toward dir? */
export function inFan(x, y, dir, reach, arc, px, py) {
  const dx = px - x;
  const dy = py - y;
  const d = Math.hypot(dx, dy);
  if (d > reach) return false;
  if (d < 1) return true;
  return (dx * dir[0] + dy * dir[1]) / d >= Math.cos(arc / 2);
}

/** How close a point comes to a stretch of line. */
function segDist(x0, y0, x1, y1, px, py) {
  const vx = x1 - x0;
  const vy = y1 - y0;
  const L2 = vx * vx + vy * vy;
  const k = L2 ? Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / L2)) : 0;
  return Math.hypot(px - (x0 + vx * k), py - (y0 + vy * k));
}

/** Nothing in the way of a leap (or a run straight at you). */
function clearPath(s, b, ux, uy, d) {
  const hit = hitOf(b);
  for (let k = 12; k < d; k += 12) if (hit(s, b.x + ux * k, b.y + uy * k, b.R.body * 0.6)) return false;
  return true;
}

/** What stops a shot: rock, a cliff, a wall, a building. (It flies over water and between trees.) */
function stopsShot(x, y) {
  const t = terrainAt(x, y);
  if (t === T.PEAK || t === T.CLIFF || t === T.WALL || t === T.VOID) return true;
  for (const r of world().solids) if (x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) return true;
  return false;
}

/** Could a shot get from one point to the other? */
function clearShot(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  for (let k = 14; k < d; k += 14) if (stopsShot(x0 + ((x1 - x0) * k) / d, y0 + ((y1 - y0) * k) / d)) return false;
  return true;
}

export function pop(C, x, y, text, kind, up) {
  C.pops.push({ x, y, up, text, kind, t0: C.t });
}

/**
 * 手感 (0.20): what landed, and how hard — for the screen, not the fight. A
 * moment's stop, a shake, the world slowing as the last of them falls are
 * the screen's own business (ui/feel.js reads these; the fight never does).
 * kind: strike | heavy | crit | skill | array — your blows; kill; hurt | block
 * | dodge — at you; phase — a boss gathering itself. share: of its blood (or
 * yours) the blow took.
 */
function hit(C, kind, x, y, more = null) {
  C.hits.push({ kind, x, y, t0: C.t, ...more });
}

/**
 * 受擊 (0.20): your blow checks it — a moment's pause, its footing lost, a step
 * back; a heavy one (the third of a run, or a telling blow) breaks off what it
 * was gathering itself for. Not a boss; and not again at once (it steadies
 * itself: no holding one down with blow on blow). Only as it comes at you: a
 * beast spent after its own blow is open already, and this does not shorten that.
 */
const FLINCH = { secs: 0.16, every: 0.9, push: 7, broke: 0.35, brokeEvery: 3 };

function flinch(C, b, blow, crit, ux, uy) {
  // ((3.0) R.steady: nothing you do breaks off what this one has begun — 不鞘)
  if (b.K.boss || b.R.steady || !alive(b) || C.t < (b.poise || 0)) return;
  if (b.state === 'windup' && (crit || blow === 'heavy')) {
    stagger(b, FLINCH.broke, [ux, uy, FLINCH.push * 1.5]);
    b.poise = C.t + FLINCH.brokeEvery;
    return;
  }
  if (b.state !== 'chase') return;
  Object.assign(b, { state: 'flinch', st: 0, moving: false });
  b.kb = { ux, uy, left: FLINCH.push };
  // (a heavy beast is checked less often: R.poise)
  b.poise = C.t + (b.R.poise ?? FLINCH.every);
}

/**
 * 血少 (0.20, R.low: { at, mode, line }): worn down to a share of its blood,
 * it fights another way. rage — it comes on quicker and harder; wary — it
 * keeps its distance, springs back after every blow, and sees your shots
 * coming more often. (A pack has its own ways already: one falls and the rest
 * turn savage; more than half down, and the rest run.)
 */
function lowBlood(s, C, b, io) {
  const L = b.R.low;
  b.lowDone = true;
  if (L.mode === 'rage') {
    b.enraged = true;
    if (!b.R.person) C.fx.push({ kind: 'howl', x: b.x, y: b.y, t0: C.t, dur: 0.9, by: b.kind || b.def?.kind });
  } else if (L.mode === 'wary') b.wary = true;
  if (L.line) io.feed('bad', L.line.replaceAll('{name}', b.name));
}

/**
 * A shot of yours coming at it (R.dodge: how often it sees one in time — more
 * often, wary): a quick spring aside, the shorter way out of its line. It
 * looks only so often (once in a while, not every moment a shot is near).
 */
function dodgeShot(C, b) {
  for (const sh of C.shots) {
    if (sh.foe || sh.done) continue;
    const dx = b.x - sh.x;
    const dy = b.y - sh.y;
    const d = Math.hypot(dx, dy);
    if (d > 130 || d < 1 || (dx * sh.ux + dy * sh.uy) / d < 0.8) continue;
    b.dodgeT = C.t + 2.5;
    if (b.rng() >= (b.R.dodge || 0) + (b.wary ? 0.25 : 0)) return;
    const side = dx * -sh.uy + dy * sh.ux >= 0 ? 1 : -1;
    Object.assign(b, { state: 'hop', st: 0, hopDir: [-sh.uy * side, sh.ux * side], moving: false });
    return;
  }
}

// ── blows ──

/** You land a blow (or a spell) on a beast. kind: 'phys' | 'fire' | 'spirit' | 'burn'. */
/** (2.2) What a false likeness (a foe with K.fake) takes of your 靈力 when you strike it: a share of all you hold. */
export const FAKE_DRAIN = 0.12;

function hurtBeast(s, C, b, base, io, { kind = 'phys', by = null, el = null, blow = 'skill', of = null } = {}) {
  if (!alive(b) || !foe(b) || b.def.cloud) return false;
  // ((3.0) the story's fight is decided, and it is about to pick up again: what you strike now changes nothing — beaten
  // in a spar, you could go on hitting for a moment, and win it after all)
  if (C.rt?.how && C.tale?.includes(b)) return false;
  // it turns on whoever struck it
  if (kind !== 'burn') {
    b.tgt = by || s.world;
    b.tgtT = C.t;
  }
  // caught unaware, it takes the first blow full
  const sneak = b.state === 'idle' || b.state === 'hide';
  // going for those who came to talk (or were coming to): it comes to blows, and the story goes the way of the fight
  if (b.talker && !b.phantom && !C.rt && !s.rtFight && !provoke(s, C, b, io)) return false;
  // ((2.1) one who had stood aside for you)
  if (!b.aggro && b.def.peace?.(s)) betrayed(s, C, b, io);
  if (!b.armed) arm(s, C, b);
  const me = C.me;
  const crit = kind !== 'burn' && rand(s) < me.crit;
  const roll = kind === 'burn' ? 1 : 0.85 + rand(s) * 0.3;
  // a thing of spirit: a blade goes through it; fire and 靈力 do not
  const spirit = b.K.spirit ? (kind === 'phys' ? 0.5 : kind === 'holy' ? 2.2 : kind === 'fox' ? 1.5 : kind === 'fire' || kind === 'burn' ? 1.3 : 1.15) : 1;
  // fire burns weaker in the rain
  const wet = (kind === 'fire' || kind === 'burn') && weatherNow(s).wet ? 0.75 : 1;
  // 五行: a blow of the element that overcomes it bites deeper; of one it overcomes, shallower
  const ke = keOf(el, b.K.el);
  const wx = ke ? KE_MULT[ke] : 1;
  // (2.1) 法相 behind you: what you do, it does too
  const fa = !by && me.faxiang ? 1 + SHENTONG.faxiang.dmg : 1;
  // ((2.2) one that fire takes — 浮島's 走樹: a blow of fire, and what burns on it, bite the deeper)
  const tinder = b.K.burns && (kind === 'fire' || kind === 'burn' || el === '火') ? b.K.burns : 1;
  // ((2.3) ink, that water washes out — 墟底's 洇墨: a blow of 水 bites the deeper)
  const wash = b.K.wash && el === '水' ? b.K.wash : 1;
  // ((3.0) stone in front, open behind — 石儡; and 天蠹母, hard in the dark, soft in the light)
  const plate = b.R.armor && kind !== 'burn' ? plateOf(b, by || s.world) : 1;
  const glare = b.R.glare ? b.R.glare[darkAt(s, b.x, b.y, eaten(C)) ? 0 : 1] : 1;
  // ((3.2) shut up in its shell, and coming at you: 老黿)
  const shut = b.state === 'leap' ? BEAST_MOVES[b.move]?.shell ?? 1 : 1;
  const dmg = Math.max(1, Math.round(base * roll * (crit ? 1.6 : 1) * b.taken * spirit * wet * wx * (sneak ? 1.5 : 1) * fa * tinder * wash * plate * glare * shut));
  b.hp -= dmg;
  b.flashT = C.t;
  // ((3.2) whose doing it is, when he goes down: world/yanfight.js)
  if (b.def.yields) b.byHand = (b.byHand || 0) + dmg;
  // ((2.2) one of the 海市之主's likenesses under a lantern: struck by your hand, it goes up in smoke — and takes some
  // of your 靈力 with it)
  if (b.K.fake && !by && kind !== 'burn') {
    const lost = Math.min(me.mp, Math.round(me.maxMp * FAKE_DRAIN));
    me.mp -= lost;
    b.hp = Math.min(b.hp, 0);
    C.fx.push({ kind: 'blink', x: b.x, y: b.y, t0: C.t, dur: 0.5 });
    io.feed('bad', `打中的是假的——它散成一陣煙，你的靈力被抽走了 ${lost}。`);
  }
  // the way the blow came (from you, or whoever struck it): it reels back along it
  const from = by || s.world;
  const fd = Math.hypot(b.x - from.x, b.y - from.y) || 1;
  const ux = (b.x - from.x) / fd;
  const uy = (b.y - from.y) / fd;
  const mine = !by;
  if (kind !== 'burn') {
    b.hitT = C.t;
    b.hitDir = [ux, uy];
    C.fx.push({ kind: 'hitfx', x: b.x, y: b.y, tall: b.R.tall, t0: C.t, dur: crit ? 0.42 : 0.3, el, of, blow: mine ? blow : 'ally', crit, dir: [ux, uy] });
    if (mine) hit(C, crit ? 'crit' : blow, b.x, b.y, { el, share: dmg / b.maxHp, boss: !!b.K.boss });
  }
  pop(C, b.x, b.y, String(dmg), crit ? 'crit' : kind === 'burn' ? 'burn' : spirit < 1 || ke === 'under' || plate < 0.5 || glare < 1 || shut < 1 ? 'weak' : ke === 'over' || plate > 1 || glare > 1 ? 'ke' : mine && blow === 'heavy' ? 'heavy' : 'dmg', b.R.tall);
  if (spirit < 1 && !C.told.spirit) {
    C.told.spirit = true;
    io.feed('sys', `兵刃從${b.name}身上穿了過去，傷不了它多少——法術才管用。`);
  }
  if (tinder > 1 && !C.told.tinder) {
    C.told.tinder = true;
    io.feed('good', `火一沾上${b.name}，${b.K.burnSay || '牠身上就劈劈啪啪地燒了起來'}——牠怕火。`);
  }
  if (wash > 1 && !C.told.wash) {
    C.told.wash = true;
    io.feed('good', `水一沖上${b.name}，墨就化開了一大片——水洗得掉墨。`);
  }
  if (plate < 0.5 && !C.told.plate) {
    C.told.plate = true;
    io.feed('sys', `打在${b.name}身上，只崩下一點石屑——正面打不動。牠轉身很慢，繞到背後去！`);
  }
  if (plate > 1 && !C.told.back) {
    C.told.back = true;
    io.feed('good', `打中了${b.name}的背後，石縫嘩啦一聲裂開了一大塊！`);
  }
  if (shut < 1 && !C.told.shut) {
    C.told.shut = true;
    io.feed('sys', `${b.name}整個縮在殼裡，刀劍砍上去只有一個白印。等牠停下來！`);
  }
  // ((3.2) 「咬住了東西，打雷才放」)
  if (b.R.lets && of === 'thunder' && C.me.held?.by === b) {
    C.me.held = null;
    b.rec = Math.min(b.rec, b.st + 0.9);
    io.feed('good', b.R.lets);
  }
  if (glare < 1 && !C.told.dim) {
    C.told.dim = true;
    io.feed('sys', `黑地裡，${b.name}的皮硬得像城牆。得把牠弄到亮的地方去——火能把牠往外逼。`);
  }
  if (glare > 1 && !C.told.glare) {
    C.told.glare = true;
    io.feed('good', `光照在${b.name}身上，牠縮成了一團，皮一下子軟了！`);
  }
  // ((3.0) and fire drives it: thrown back from the flame, dark or light)
  if (b.R.shoo && (kind === 'fire' || el === '火') && kind !== 'burn' && !b.kb) b.kb = { ux, uy, left: b.R.shoo };
  if (ke && kind !== 'burn' && !C.told[`ke:${el}${b.K.el}`]) {
    C.told[`ke:${el}${b.K.el}`] = true;
    io.feed(ke === 'over' ? 'good' : 'sys', ke === 'over' ? `${keWord(el, b.K.el)}：這一招打在${b.name}身上，格外見效。` : `${keWord(el, b.K.el)}：${b.name}屬${b.K.el}，剋住了這一招，傷不了牠多少。`);
  }
  // a spar is not to the death
  if (b.hp <= 0 && b.def.spar) b.hp = 1;
  // ((3.2) 衍九: no hand of yours can end him — it is written when he ends. He owns himself beaten)
  if (b.hp <= 0 && b.def.yields) {
    yanStops(s, C, b, io);
    killed(s, C, b, true);
    return true;
  }
  if (b.hp <= 0) {
    fell(s, C, b, io);
    killed(s, C, b);
    return true;
  }
  const R = b.R;
  if (R.yield && b.hp <= b.maxHp * R.yield) {
    giveUp(s, C, b, io, b.def.spar ? null : R.done);
    killed(s, C, b, true);
    return true;
  }
  if (R.flee && b.hp <= b.maxHp * R.flee) {
    rout(s, C, b, io, `${b.name}捂著傷口逃了！`);
    morale(s, C, b, io);
    killed(s, C, b, true);
    return true;
  }
  // ((2.3) 洇墨: it comes apart in two)
  if (R.split && (b.gen || 0) < R.split && kind !== 'burn' && b.hp >= b.maxHp * SPLIT_LEFT) splitInk(s, C, b, io);
  if (sneak) {
    // it reels a moment, then it is on you
    b.state = 'recover';
    b.st = 0;
    b.rec = 0.7;
    b.move = null;
    engage(s, C, b, io, '你搶先出手！');
  } else if (!HUNTING.has(b.state)) {
    b.state = 'chase';
    b.st = 0;
    engage(s, C, b, io);
  }
  if (R.phases) phaseUp(s, C, b, io);
  if (R.low && !b.lowDone && b.hp <= b.maxHp * R.low.at && HUNTING.has(b.state)) lowBlood(s, C, b, io);
  if (mine && kind !== 'burn') flinch(C, b, blow, crit, ux, uy);
  return true;
}

/**
 * It is down (or beaten — on its knees, or running: soft): the moment for the
 * eye — a burst where it fell (not for one that only gave up), and whether it
 * was the last of them (the screen slows as the last falls).
 */
function killed(s, C, b, soft = false) {
  const last = !beastsOf(s, C).some((x) => x !== b && hunting(x));
  if (!soft) C.fx.push({ kind: 'fell', x: b.x, y: b.y, tall: b.R.tall, t0: C.t, dur: b.K.boss ? 1.1 : 0.7, boss: !!b.K.boss, spirit: !!b.K.spirit });
  hit(C, 'kill', b.x, b.y, { boss: !!b.K.boss, last, soft });
}

/**
 * A boss worn down past a mark (R.phases: { at: its share of blood, moves,
 * enrage, line }): it gathers itself with a roar, and comes on another way —
 * near the end, in a rage.
 */
export function phaseUp(s, C, b, io) {
  const P = b.R.phases;
  let up = false;
  while (b.phase < P.length && b.hp <= b.maxHp * P[b.phase].at) {
    const ph = P[b.phase];
    b.phase += 1;
    if (ph.moves) {
      b.moves = ph.moves;
      // what it has newly come to, it comes to soon (not all at once)
      for (const id of ph.moves) if (!(id in b.cds)) b.cds[id] = BEAST_MOVES[id].first ?? 0.8;
    }
    if (ph.enrage) b.enraged = true;
    if (ph.line) io.feed('bad', ph.line);
    // ((2.3) 墨色的你, half gone: the water about the deepest place begins to turn)
    if (ph.whirl && C.rt?.spec?.whirl && !C.whirl) whirlOn(s, C, b, C.rt.spec.whirl, io);
    up = true;
  }
  if (!up) return;
  Object.assign(b, { state: 'roar', st: 0, moving: false, move: null, combo: 0, zones: null, kb: null });
  C.fx.push({ kind: 'roar', x: b.x, y: b.y, t0: C.t, dur: 0.9, by: b.kind || b.def?.kind });
  hit(C, 'phase', b.x, b.y, { boss: true });
  io.signal({ combat: 'phase', name: b.name, phase: b.phase, enraged: b.enraged });
}

/**
 * A blow reaches you — unless you are not there to take it. push: [ux, uy,
 * distance] it knocks you; M: the move (its venom, what it drinks). Returns
 * the blood it took, or -1 if you stepped out of it.
 */
export function hurtMe(s, C, b, mult, io, push = null, M = null) {
  const me = C.me;
  const w = s.world;
  if (!b.armed) arm(s, C, b);
  if (me.inv > 0) {
    pop(C, w.x, w.y, '閃', 'miss', 40);
    hit(C, 'dodge', w.x, w.y);
    return -1;
  }
  // what you wear keeps some of it off (fire, what keeps fire off; a pool of venom, what keeps venom off)
  const G = me.gear;
  const kept = G ? (1 - G.def) * (M?.fire ? 1 - G.fire : 1) * (M?.venom ? 1 - (G.venom || 0) : 1) : 1;
  let dmg = Math.max(1, Math.round(b.dmg * mult * (0.85 + rand(s) * 0.3) * (b.enraged ? 1.2 : 1) * kept));
  // 金剛: braced, the body takes only part of it ((2.1) and the 法相 behind you takes its share)
  if (me.ward) dmg = Math.max(1, Math.round(dmg * (1 - me.ward.k)));
  if (me.faxiang) dmg = Math.max(1, Math.round(dmg * (1 - SHENTONG.faxiang.guard)));
  if (me.shield > 0) {
    // ((3.0) 天蠹's jaws: what they bite at of a 護體 goes twice as fast)
    const gnaw = M?.gnaw || 1;
    const spentOn = Math.min(me.shield, dmg * gnaw);
    const held = gnaw > 1 ? Math.min(dmg, Math.ceil(spentOn / gnaw)) : spentOn;
    me.shield -= spentOn;
    dmg -= held;
    pop(C, w.x + 10, w.y, `擋 ${held}`, 'block', 46);
    if (gnaw > 1 && !C.told.gnaw) {
      C.told.gnaw = true;
      io.feed('bad', '牠們咬的是你的護體——一口一口，像在吃紙。');
    }
    C.fx.push({ kind: 'shieldhit', x: w.x, y: w.y, t0: C.t, dur: 0.4, broke: me.shield <= 0 });
    if (dmg <= 0) hit(C, 'block', w.x, w.y, { share: held / me.maxHp });
    if (me.shield <= 0) {
      me.shield = 0;
      me.shieldT = 0;
    }
  }
  if (dmg > 0) {
    me.hp -= dmg;
    me.hurtT = C.t;
    me.flashT = C.t;
    pop(C, w.x, w.y, String(dmg), 'hurt', 40);
    hit(C, 'hurt', w.x, w.y, { share: dmg / me.maxHp, boss: !!b.K.boss });
    if (M?.poison) {
      if (!me.poison) pop(C, w.x - 12, w.y, '中毒', 'status', 52);
      me.poison = { left: M.poison[0], dps: b.dmg * M.poison[1] * (1 - (G?.venom || 0)), tick: 0.5 };
    }
    if (M?.drain && alive(b)) {
      const back = Math.max(1, Math.round(dmg * M.drain));
      b.hp = Math.min(b.maxHp, b.hp + back);
      pop(C, b.x, b.y, String(back), 'heal', b.R.tall);
    }
    // ((2.3) 洇墨: ink where it touched you — your 靈力 does not come back a while)
    if (M?.stain) {
      if (!(me.stain > 0)) pop(C, w.x - 12, w.y, '墨漬', 'status', 52);
      me.stain = Math.max(me.stain || 0, M.stain);
      if (!C.told.stain) {
        C.told.stain = true;
        io.feed('bad', '墨沾在你身上，擦不掉——靈力不往回走了。過一陣子，墨乾了，才會好。');
      }
    }
    // ((3.0) thunder in its bite — 雷澤's: numb, you cannot step aside a while; 定雷丹 keeps it off)
    if (M?.numb) {
      if ((s.player.buffs?.dinglei || 0) > 0) {
        if (!C.told.dinglei) {
          C.told.dinglei = true;
          io.feed('good', '麻到了手腕就散了——定雷丹的藥力還在。');
        }
      } else {
        if (!(me.numb > 0)) pop(C, w.x + 12, w.y, '麻', 'status', 52);
        me.numb = Math.max(me.numb || 0, M.numb);
        if (!C.told.numb) {
          C.told.numb = true;
          io.feed('bad', '一股麻從傷口竄了上來，腿不聽使喚——這一會兒，閃不開了。');
        }
      }
    }
    // sand in your eyes: you stumble a moment
    if (M?.slow) {
      if (!(me.slow > 0)) pop(C, w.x + 12, w.y, M.fx === 'sand' ? '迷眼' : FROSTY.has(M.fx) ? '凍僵' : '遲滯', 'status', 52);
      me.slow = Math.max(me.slow || 0, M.slow);
    }
  }
  if (push && !me.dash && !me.faxiang) me.kb = { ux: push[0], uy: push[1], left: push[2] };
  if (me.hp <= 0) {
    if (b.def.spar) bested(s, C, io);
    else {
      me.hp = 0;
      fallen(s, C, b, io);
    }
  }
  return dmg;
}

/** A blow lands on one of those at your side: they turn on whoever struck them; enough, and they are down. */
function hurtAlly(s, C, a, b, mult, io, M = null) {
  // ((3.1) nothing but the thunder touches whoever sits under it; (3.2) and yours is for nobody but you)
  if (!alive(a) || a.def.guarded || (C.jie && b.def.cloud)) return;
  if (!b.armed) arm(s, C, b);
  const dmg = Math.max(1, Math.round(b.dmg * mult * (0.85 + rand(s) * 0.3) * (b.enraged ? 1.2 : 1)));
  a.hp -= dmg;
  a.flashT = C.t;
  a.tgt = b;
  a.tgtT = C.t;
  pop(C, a.x, a.y, String(dmg), 'ally', a.R.tall);
  if (M?.drain && alive(b)) b.hp = Math.min(b.maxHp, b.hp + Math.max(1, Math.round(dmg * M.drain)));
  if (a.hp > 0) return;
  a.hp = 0;
  Object.assign(a, { state: 'down', st: 0, moving: false, move: null, token: false, burn: null });
  io.feed('bad', `${a.name}倒下了！`);
}

/** It is no longer the one you were going for. */
export function untarget(C, b) {
  if (C.me?.target !== b.uid) return;
  C.me.target = null;
  C.me.auto = false;
  C.me.steer = null;
}

/** It goes down: what it leaves, what you learn from it. */
function fell(s, C, b, io) {
  Object.assign(b, { hp: 0, state: 'dead', st: 0, burn: null, moving: false, aggro: false, token: false, fellOn: s.day });
  C.beaten += 1;
  untarget(C, b);
  // ((3.0) 星骸: the star in it goes out all at once, a breath after)
  if (b.R.burst) {
    C.bursts.push({ x: b.x, y: b.y, r: b.R.burst.r, mult: b.R.burst.mult, t0: C.t, at: C.t + b.R.burst.after, by: b });
    if (!C.told.burst) {
      C.told.burst = true;
      io.feed('bad', `${b.name}倒了下去，身上的裂縫一條一條亮起來——要炸了，走開！`);
    }
  }
  if (b.phantom && b.def.nightPack) {
    // (no spoils off the night's beasts: what is learned of a fight is all)
    const report = newReport();
    applyEffects(s, [['xw', Math.max(1, Math.round(b.D * 0.25))]], {}, report);
    const n = nightOf(s);
    if (n) n.kills = (n.kills || 0) + 1;
    io.feed('good', `${b.name}倒下了。`);
    // (2.2) the knot the ring gathered into, brought down: that corner of it is broken
    if (b.def.knot && n) {
      n.knotDown = true;
      io.feed('good', '大朱墨傀轟的一聲塌成了一灘墨——圈上那一角，斷了！');
    }
    return;
  }
  if (b.phantom) {
    io.feed('good', b.def.night ? fieldNow(s).turned(tonight(s), b.def.night, s) : b.def.cloud ? '最後一道雷落下，劫雲散了。' : b.R.gone || `${b.name}散成了一縷青煙。`);
    return;
  }
  if (b.summon) {
    io.feed('good', b.R.down || `${b.name}倒下了。`);
    return;
  }
  // ((2.2) 沉甲: knocked apart, it lies where it fell and comes together again — it never goes away; what it leaves,
  // it leaves once in its respawn's days (the rest of the times it is only plates and water))
  if (b.R.reform) {
    b.reformAt = C.t + b.R.reform;
    const spent = `${b.uid}:spoils`;
    if (s.day < (s.world.mobs[spent] ?? -1)) {
      io.feed('good', `${b.name}又散成了一地甲片，甲縫裡的水淌了出來。`);
      morale(s, C, b, io);
      return;
    }
    away(s, spent, b.def.respawn ?? 10);
  } else if (!passing(b)) away(s, b.uid, b.def.respawn ?? 10);
  // (2.1) one who lived by robbing others, dead here: a body, for a while, that a 元嬰 could take (奪舍)
  if (DUOSHE_KINDS.has(b.kind || b.def.kind)) C.down = { name: b.name, kind: b.kind || b.def.kind, t: C.t };
  const report = newReport();
  tally(s, b, report);
  const gains = [['xw', Math.max(1, Math.round(b.D * (b.K.boss ? 0.4 : 0.25)))]];
  // ((2.3) a page kept at 歸墟's bottom: a little luck — what it leaves, a little more often)
  const luck = luckOf(s);
  for (const [p, item, n] of b.def.loot || b.K.loot || []) if (rand(s) < p * luck) gains.push(['item', item, n]);
  gains.push(['sysexp', b.K.boss ? 3 : 1]);
  applyEffects(s, gains, {}, report);
  // (R.down: what one looks like brought down, if not the usual — 墟底's 洇墨)
  io.feed('good', b.R.down || (b.K.spirit ? `${b.name}化為飛灰。` : `${b.name}倒下了。`));
  for (const c of report.chips) io.feed(c.tone === 'bad' ? 'bad' : 'good', c.text);
  for (const t of report.toasts) io.feed('sys', t);
  morale(s, C, b, io);
}

/**
 * (2.2) 沉甲 (FOES.sunk_armor rt.reform): the water in the heap gathers, and stands the plates up again where they
 * lay — not whole (six tenths of its blood), and slow to look about it.
 */
function reform(s, C, b, io) {
  Object.assign(b, { hp: Math.round(b.maxHp * 0.6), state: 'idle', st: 0, fade: 0, calm: 0.8, reformAt: null, aggro: false, moving: false, move: null });
  C.beaten = Math.max(0, C.beaten - 1);
  C.fx.push({ kind: 'blink', x: b.x, y: b.y, t0: C.t, dur: 0.6 });
  io.feed('bad', `地上那一堆甲片裡的水聚了起來，一片一片把甲撐了起來——${b.name}又站起來了。`);
}

// ── (2.3) 歸墟's bottom: 洇墨 that comes apart; the whirl about the deepest place; getting back to the boat ──

/** 洇墨 comes apart only while it has this much of its blood left (less, and a blow just finishes it sooner). */
const SPLIT_LEFT = 0.2;
/** Each time it comes apart, what each half's blow comes to (of what the whole one's was), and how much quicker it goes. */
const SPLIT_DMG = 0.62;
const SPLIT_PACE = 1.1;
/** How far the half that comes away is flung (and the other thrown back half as far, the other way). */
const SPLIT_FLING = 70;

/**
 * (2.3) 洇墨 (R.split: how many times over): struck and not brought down, it comes apart in two — it and another
 * beside it, each with half of what it had left, smaller, quicker, its blow lighter. The other half is one called into
 * the fight (master: itself), gone with it when the fight is: what it leaves, the whole one leaves.
 */
function splitInk(s, C, b, io) {
  const gen = (b.gen || 0) + 1;
  const half = Math.max(1, Math.floor(b.hp / 2));
  // (the halves are flung apart, across the way the blow came — not left in a heap for one sweep to take them all)
  const from = b.tgt || s.world;
  const a0 = Math.atan2(b.y - from.y, b.x - from.x);
  const side = b.rng() < 0.5 ? 1 : -1;
  const a = a0 + side * (Math.PI / 2 + (b.rng() - 0.5) * 0.6);
  const [x, y] = nearestOpen(s, b.x + Math.cos(a) * SPLIT_FLING, b.y + Math.sin(a) * SPLIT_FLING, 4) || [b.x, b.y];
  b.kb = { ux: -Math.cos(a), uy: -Math.sin(a), left: SPLIT_FLING * 0.5 };
  const def = { id: `${b.uid}~${++C.uid}`, kind: b.kind, n: 1, x, y, r: 40, power: b.D, story: b.story, summon: true };
  const o = spawn(s, def, 0);
  arm(s, C, o);
  const maxHp = Math.max(2, Math.round(b.maxHp / 2));
  Object.assign(o, { gen, maxHp, hp: half, dmg: b.dmg * SPLIT_DMG, speed: b.speed * SPLIT_PACE, taken: b.taken, tier: b.tier, gap: b.gap, master: null });
  o.master = o;
  Object.assign(b, { gen, maxHp, hp: Math.max(1, b.hp - half), dmg: b.dmg * SPLIT_DMG, speed: b.speed * SPLIT_PACE });
  Object.assign(o, { state: 'chase', st: 0, aggro: true, lostT: 0, pause: 0.35, tgt: b.tgt, tgtT: C.t });
  beastsOf(s, C).push(o);
  C.foes.add(o.uid);
  C.fx.push({ kind: 'blink', x, y, t0: C.t, dur: 0.5 });
  if (!C.told.split) {
    C.told.split = true;
    io.feed('bad', `${b.name}被打得一晃，從中間裂開——變成了兩團！`);
  }
}

/**
 * The whirl about 墟底's deepest place (a story's fight's spec.whirl: { at, r }): every so often the water turns —
 * a ring on the ground first (warn), then for a few breaths it drags whoever is inside it toward the middle (pull,
 * no faster than speed: you can walk out against it, slowly; stepping aside, you are not dragged), and in the middle
 * the ink lies deep (a pool of it, core wide: it hurts, and holds you back).
 */
export const WHIRL = { warn: 1.4, pull: 3.2, every: [7.5, 10.5], first: 1.2, speed: 115, core: 56, dps: 0.4 };

function whirlOn(s, C, b, spec, io) {
  C.whirl = { at: [...spec.at], r: spec.r, by: b, state: 'calm', next: C.t + WHIRL.first, until: 0, warn: WHIRL.warn, pull: WHIRL.pull, n: 0 };
  io.feed('bad', '腳底下的墨水開始往東淌，越淌越快——最深的那個地方，水轉起來了。');
}

/** The whirl turning (or about to): where it is, how far it reaches, and what it is doing (for the screen). */
export function whirlOf(s) {
  return combatOf(s).whirl || null;
}

/** The whirl, a step on: from still to the ring on the ground, to the pull, and still again. Returns how far it dragged you. */
function whirlTick(s, C, dt, io) {
  const W = C.whirl;
  if (!W) return 0;
  if (!C.on || !alive(W.by)) {
    C.whirl = null;
    return 0;
  }
  const [cx, cy] = W.at;
  if (W.state === 'calm') {
    if (C.t < W.next) return 0;
    W.state = 'warn';
    W.until = C.t + W.warn;
    W.n += 1;
    if (W.n === 1) io.feed('bad', '地上起了一個圈——圈裡的水要往中間轉了！走出圈外，或者閃開！');
    return 0;
  }
  if (W.state === 'warn') {
    if (C.t < W.until) return 0;
    W.state = 'pull';
    W.until = C.t + W.pull;
    pool(C, W.by, cx, cy, { kind: 'mo', secs: W.pull + 1.2, dps: WHIRL.dps, r: WHIRL.core });
    C.fx.push({ kind: 'whirl', x: cx, y: cy, r: W.r * 0.6, t0: C.t, dur: 1.2 });
    return 0;
  }
  if (C.t >= W.until) {
    W.state = 'calm';
    W.next = C.t + WHIRL.every[0] + (WHIRL.every[1] - WHIRL.every[0]) * W.by.rng();
    return 0;
  }
  // the pull: not on one who is stepping aside, or up in the air
  const w = s.world;
  const me = C.me;
  if (me.dash || me.inv > 0 || w.fly) return 0;
  const dx = cx - w.x;
  const dy = cy - w.y;
  const d = Math.hypot(dx, dy);
  if (d > W.r || d < 4) return 0;
  return slide(s, w, dx / d, dy / d, Math.min(d - 2, WHIRL.speed * dt), PLAYER_R, collides);
}

/**
 * (a story's fight's spec.safe: [[x, y, r], …]) Back where it cannot follow — 墟底: the boat, the water going up —
 * the fight is over: you got away. What came for you goes back into the dark.
 */
function safeTick(s, C, io) {
  const w = s.world;
  if (!C.rt?.spec?.safe?.some(([x, y, r]) => Math.hypot(w.x - x, w.y - y) <= r)) return;
  for (const b of beastsOf(s, C)) {
    if (!C.foes.has(b.uid) || !alive(b)) continue;
    if (b.phantom || b.summon) Object.assign(b, { state: 'vanish', st: 0, aggro: false, moving: false, move: null, token: false });
    else calmDown(b);
  }
  Object.assign(C, { on: false, pools: [], whirl: null, outcome: 'escaped' });
  C.shots = C.shots.filter((sh) => !sh.foe);
  Object.assign(C.me, { held: null, auto: false, hold: false, press: 0, target: null, steer: null });
  io.signal({ combat: 'escaped' });
  C.rt.how = 'escaped';
  C.taleAt = C.t + 0.8;
}

/** It throws down its blade and begs: beaten, though it lives (line: what it says, if not the usual). */
function giveUp(s, C, b, io, line = null) {
  Object.assign(b, { state: 'yield', st: 0, aggro: false, moving: false, move: null, burn: null, token: false });
  C.beaten += 1;
  untarget(C, b);
  io.feed('good', line || (b.def.spar ? `${b.name}收了手：「好，到此為止。」` : `${b.name}扔下了刀，跪地求饒！`));
  if (!b.def.spar) {
    const report = newReport();
    tally(s, b, report);
    for (const c of report.chips) io.feed(c.tone === 'bad' ? 'bad' : 'good', c.text);
    for (const t of report.toasts) io.feed('sys', t);
  }
  morale(s, C, b, io);
}

/** One more of its kind beaten by your hand (bounties and sect tasks count them); and what the factions make of it. */
function tally(s, b, report) {
  if (b.phantom || b.summon || b.side === 'ally') return;
  const kind = b.kind || b.def.kind;
  s.vars.kills ||= {};
  s.vars.kills[kind] = (s.vars.kills[kind] || 0) + 1;
  if (!b.story) onBeaten(s, kind, report);
}

/** Beaten in a spar: you are bested, not felled — it stops there. */
function bested(s, C, io) {
  const me = C.me;
  me.hp = 1;
  Object.assign(me, { act: null, dash: null, kb: null, auto: false, hold: false, press: 0, steer: null, target: null, poison: null, held: null });
  for (const b of beastsOf(s, C)) if (hunting(b)) Object.assign(b, { state: 'talk', st: 0, aggro: false, moving: false, move: null });
  C.shots = [];
  C.pools = [];
  C.bursts = [];
  C.on = false;
  C.outcome = 'fell';
  io.signal({ combat: 'spar' });
  io.feed('bad', '你輸了這一場。');
  if (!C.rt) return;
  C.rt.how = 'lost';
  C.taleAt = C.t + 1.2;
}

/** It runs for it. Beaten, if it was in the fight. */
function rout(s, C, b, io, line = null) {
  if (b.aggro) C.beaten += 1;
  Object.assign(b, { state: 'flee', st: 0, aggro: false, moving: false, move: null, burn: null, token: false });
  untarget(C, b);
  if (line) io.feed('good', line);
}

/** Knocked reeling (whatever it was gathering itself for comes to nothing); push: thrown back along (ux, uy). */
function stagger(b, secs, push = null) {
  if (!alive(b) || b.state === 'talk' || b.state === 'roar') return;
  if (push) b.kb = { ux: push[0], uy: push[1], left: push[2] * (b.K.boss ? 0.35 : 1) };
  if (!(secs > 0)) return;
  Object.assign(b, { state: 'stun', st: 0, stunT: secs * (b.K.boss ? 0.5 : 1), move: null, moving: false });
}

/**
 * One of a group is down: with its leader gone, or more than half a pack,
 * the rest give up and run; a pack that loses one of its own turns savage.
 */
function morale(s, C, b, io) {
  // (1.3) red-eyed on the night of the blood moon: they do not break, and they do not run
  if (b.def.nightPack) return;
  const rest = groupOf(s, C, b).filter((x) => x !== b && alive(x) && x.aggro);
  if (!rest.length) return;
  if (b.lead || (b.R.pack && rest.length * 2 < (b.def.n || 1))) {
    for (const x of rest) rout(s, C, x, io);
    io.feed('good', b.R.broke || '剩下的一哄而散。');
    return;
  }
  if (!b.R.mourn) return;
  let howled = false;
  for (const x of rest) {
    if (x.enraged || x.state === 'leap') continue;
    Object.assign(x, { state: 'howl', st: 0, moving: false, howled: true, move: null });
    C.fx.push({ kind: 'howl', x: x.x, y: x.y, t0: C.t, dur: 0.9 });
    howled = true;
  }
  if (howled) io.feed('bad', '狼群一陣長嚎，眼睛都紅了！');
}

/** You go down. The beasts lose interest; you wake later, hurt (and the story, if there is one, says how). */
function fallen(s, C, b, io) {
  const me = C.me;
  Object.assign(me, { act: null, dash: null, kb: null, auto: false, hold: false, press: 0, steer: null, target: null, shield: 0, shieldT: 0, poison: null, regen: null, ward: null, held: null, faxiang: null });
  for (const x of beastsOf(s, C)) if (hunting(x) || x.state === 'notice') calmDown(x, true);
  C.shots = [];
  C.pools = [];
  C.bursts = [];
  C.on = false;
  C.outcome = 'fell';
  io.signal({ combat: 'fell' });
  if (C.jie) return endJie(s, C, io, 'fell');
  if (C.guard) return guardFell(s, C);
  if (C.trial) return endTrial(s, C, io, 'fell');
  if (C.night) return nightFell(s, C, io);
  hero(s, C);
  me.hp = Math.max(1, Math.round(me.cap * 0.5));
  me.mp = Math.round(me.maxMp * 0.5);
  if (C.rt) return endTale(s, C, 'lost');
  // ((2.1) gone under in the sea: the fishermen pull you out — world/explore.js rescued)
  if (s.world.swim) s.world.swim.out = true;
  const report = newReport();
  // you lie there a while
  spendHours(s, 3, report);
  // what it did to you, as its story tells it (the wolves on the hill, the snake in the grass)
  const ev = b?.def.event ? EVENTS[b.def.event] : null;
  const fail = ev ? fightOf(ev)?.fail : null;
  const hurt = fail ? (typeof fail.effects === 'function' ? fail.effects(s, {}) : fail.effects || []) : [['hurt', (b?.gap || 0) > 0 ? 2 : 1]];
  applyEffects(s, hurt, {}, report);
  if (s.dead) return;
  hero(s, C);
  me.hp = Math.max(1, Math.round(me.cap * 0.5));
  // ((3.0) 天傾: whoever goes down out there is found, and carried home — world/explore.js carriedHome)
  const carried = CARRY_SAY && !s.world.swim;
  if (carried) s.world.carried = true;
  const text = fail?.text ? resolve(fail.text, s) : carried ? `${FALL_TEXT[b?.kind] || '你倒下了，眼前一黑——'}\n\n${CARRY_SAY(s)}` : FALL_TEXT[b?.kind] || FALL_TEXT.beast;
  notice(s, '倒下', text, { chips: report.chips, toasts: report.toasts });
  // (2.1) the body gone and the 元嬰 out of it — and one who robbed for a living lying dead close by, still warm: 奪舍?
  const down = C.down;
  C.down = null;
  if (report.escaped && down && C.t - down.t <= DUOSHE_SECS && s.vars.escape) {
    s.vars.escape.down = { name: down.name, kind: down.kind };
    s.queue.push('duoshe');
  }
}

/**
 * (2.1) 奪舍 (docs/2.1命中注定做法.md 四): those it can be — who lived by robbing others (海盜, 劫修, 山賊, 沙盜 and
 * their like), dead in the fight you fell in, within DUOSHE_SECS of your falling.
 */
export const DUOSHE_KINDS = new Set(['bandit', 'bandit_chief', 'masked', 'blood_robe', 'sand_bandit', 'vulture', 'jie_xiu', 'gs_assassin', 'sea_pirate']);
export const DUOSHE_SECS = 60;

/** The fight in an event's first step, if it has one. */
function fightOf(ev) {
  const st = ev.steps ? ev.steps.start : ev;
  return (st.choices || []).find((c) => c.fight) || null;
}

// ── the fight begins and ends ──

/** It (and its whole group) is after you now. */
export function engage(s, C, b, io, line = null) {
  const start = !C.on;
  if (start) {
    C.on = true;
    C.slipSeen = false;
    C.beaten = 0;
    C.quiet = 0;
    C.outcome = null;
    C.foes = new Set();
  }
  for (const x of groupOf(s, C, b)) {
    if (!alive(x) || !present(s, x)) continue;
    if (!x.armed) arm(s, C, x);
    x.aggro = true;
    x.lostT = 0;
    C.foes.add(x.uid);
    // (met, for the 圖鑑)
    if (!x.phantom && !x.summon && x.side !== 'ally') {
      s.vars.met ||= {};
      s.vars.met[x.kind || x.def.kind] = true;
    }
    if (x !== b && !HUNTING.has(x.state)) {
      x.state = 'chase';
      x.st = -x.rng() * 0.3;
    }
  }
  if (!start) return;
  io.signal({ combat: 'start', name: b.def.title || b.name, rank: rankOf(b), tier: b.tier, gap: b.gap, phantom: b.phantom, jie: !!C.jie });
  io.feed('bad', (line || b.R.cry || '{name}盯上了你！').replaceAll('{name}', b.name));
  if (b.gap > 0) {
    const [who, him] = b.R.person ? ['對方', '他'] : b.K.spirit ? ['它', '它'] : ['牠', '牠'];
    io.feed('bad', `境界壓制：${who}高出你一個大境界，你的攻擊很難傷到${him}。`);
  }
}

/** It gives up on you and goes home (and its wounds close as it goes). */
function calmDown(b, heal = false) {
  // ((3.0) come upon you out of the dark: it has no ground of its own to go back to — back into the dark)
  if (b.def.loose) return scurry(b);
  Object.assign(b, { state: 'return', st: 0, aggro: false, calm: 4, move: null, burn: null, enraged: false, howled: false, lostT: 0, token: false, pause: 0, phase: 0, moves: null, combo: 0, zones: null, holding: false, lowDone: false, wary: false });
  // ((2.3) 洇墨 that came apart: what is left of it runs back together, whole again in size (sized afresh next time))
  if (b.gen) Object.assign(b, { gen: 0, armed: false });
  if (heal && b.maxHp) b.hp = b.maxHp;
}

function finish(s, C, io) {
  C.on = false;
  C.pools = [];
  C.bursts = [];
  C.me.held = null;
  // won: you beat at least one of them, and none of those you fought is still standing
  const standing = beastsOf(s, C).some((b) => C.foes.has(b.uid) && alive(b) && present(s, b));
  const won = C.jie ? !alive(C.jie.foe) : C.beaten > 0 && !standing;
  C.outcome = won ? 'won' : 'escaped';
  Object.assign(C.me, { auto: false, hold: false, press: 0, target: null, steer: null });
  io.signal({ combat: C.outcome });
  if (C.jie) return endJie(s, C, io, C.outcome);
  if (C.guard) return endGuard(s, C);
  if (C.night) return endNight(s, C, io);
  if (C.trial) return endTrial(s, C, io, C.outcome);
  if (C.rt) {
    // a moment to see how it ended (on his knees, the rest of them running) before the story picks up
    C.rt.how = C.outcome;
    C.taleAt = C.t + 1.2;
    return;
  }
  io.feed(won ? 'good' : 'sys', won ? '戰鬥結束。' : '已脫離戰鬥。');
}

// ── the story: those who come to talk, and the fights that come of it ──

/** Close enough for a word: they stop in front of you, and their event begins. */
function parley(s, C, b) {
  for (const x of groupOf(s, C, b)) {
    if (!alive(x) || !present(s, x)) continue;
    Object.assign(x, { state: 'talk', st: 0, moving: false, stay: true, aggro: false });
    look(x, s.world.x - x.x, s.world.y - x.y);
  }
  // whatever comes of it, they will not be back for a while
  away(s, b.def.id, b.def.respawn ?? 10);
  startEvent(s, b.def.event, { data: { beast: b.def.id } });
}

/** You went for them before a word was said: the event begins as a fight (as if you had chosen to fight). */
function provoke(s, C, b, io) {
  for (const x of groupOf(s, C, b)) if (alive(x) && present(s, x)) x.stay = true;
  away(s, b.def.id, b.def.respawn ?? 10);
  startEvent(s, b.def.event, { data: { beast: b.def.id, first: 'me' } });
  const pend = s.pending;
  const c = pend?.choices.find((x) => !x.disabled && fightChoice(pend, x.i));
  if (!c) {
    for (const x of groupOf(s, C, b)) x.stay = false;
    return false;
  }
  choose(s, c.i);
  if (!s.rtFight) return false;
  beginTale(s, C, io, true);
  return true;
}

/**
 * The fight (or the run) you chose in their event begins: they are what the
 * story said they were (as strong as it asked, named as it named them).
 */
function beginTale(s, C, io, first = false) {
  const f = s.rtFight;
  if (f.story) return beginStory(s, C, io);
  const group = beastsOf(s, C).filter((b) => b.def.id === f.beast && alive(b) && present(s, b));
  if (!group.length) return endRealFight(s, 'escaped');
  f.on = true;
  C.rt = f;
  const npc = f.npcId ? s.npcs[f.npcId] : null;
  for (const b of group) {
    b.stay = true;
    if (f.diff) b.Dset = f.diff;
    if (npc && b.k === 0 && b.R.person) {
      b.name = npc.name;
      b.rank = npcRealm(npc);
      b.tierSet = npc.realm;
    }
    b.armed = false;
    b.maxHp = null;
    arm(s, C, b);
    // running for it: a moment before they see what you are about
    Object.assign(b, { state: 'chase', st: 0, lostT: 0, calm: 0, pause: f.run ? 0.8 : 0, cds: { ...b.cds } });
  }
  const lead = group[0];
  engage(s, C, lead, io, first ? '你搶先出手！' : f.run ? `你轉身就跑——${lead.name}追了上來！` : lead.R.cry);
}

/**
 * A fight from a story (not with what roams the wild): those against you —
 * and any at your side — are there as the story says, as strong as it asked
 * (made stronger for each at your side), and it starts where you stand.
 */
function beginStory(s, C, io) {
  const f = s.rtFight;
  const spec = f.spec;
  const foes = [];
  const allies = [];
  for (const [kind, n = 1, who = null] of spec.foes) for (let i = 0; i < n; i++) foes.push({ kind, who: whoIs(s, f, kind, who) });
  for (const [kind, n = 1, who = null] of spec.allies || []) for (let i = 0; i < n; i++) allies.push({ kind, who: whoIs(s, f, kind, who) });
  const at = placeTale(s, C, io, f, foes.length, allies.length);
  const D = (f.diff || 20) * (spec.spar ? 1 : 1 + ALLY_LIFT * Math.sqrt(allies.length));
  // a leader with followers: once the first is down, the rest give up
  const leader = spec.foes.length > 1 && (spec.foes[0][1] ?? 1) === 1;
  const group = (side, list, power, extra) => ({
    id: `tale${++C.uid}${side}`, story: true, side, kind: list[0].kind, kinds: list.map((x) => x.kind), who: list.map((x) => x.who), n: list.length,
    at: at[side === 'ally' ? 'allies' : 'foes'], x: 0, y: 0, r: 140, power, ...extra,
  });
  // ((2.3) a story's own: what they say and how they come on (rt), a likeness that is not flesh (phantom), its name
  // over the bar (title))
  const fdef = group('foe', foes, D, { leader, spar: !!spec.spar, rt: spec.spar ? { yield: FOES[foes[0].kind].rt.script ? 0 : 0.25, flee: 0 } : spec.rt || null, phantom: !!spec.phantom, title: spec.title || null });
  const made = foes.map((_, k) => spawn(s, fdef, k));
  // ((2.3) 墨色的你: you, in ink — holding what you hold)
  if (spec.mirror) for (const b of made) b.weaponSet = weaponLook(s);
  if (allies.length) {
    const adef = group('ally', allies, f.diff || 20, {});
    made.push(...allies.map((_, k) => spawn(s, adef, k)));
  }
  for (const b of made) {
    arm(s, C, b);
    Object.assign(b, { state: 'chase', st: 0, aggro: true });
    beastsOf(s, C).push(b);
  }
  f.on = true;
  C.rt = f;
  C.tale = made;
  C.whirl = null;
  const lead = made[0];
  const line = spec.spar && !lead.R.script ? `${lead.name}拱了拱手：「請。」` : lead.R.cry || `${lead.name}動手了！`;
  engage(s, C, lead, io, line);
}

/** Who one in a story's fight is: the event's person ('npc'), a named person (their id), or { name }. */
function whoIs(s, f, kind, who) {
  if (!who) return null;
  const person = FOES[kind]?.rt?.person && !FOES[kind].boss;
  const n = who === 'npc' ? (f.npcId ? s.npcs[f.npcId] : null) : typeof who === 'string' ? s.npcs[who] : null;
  if (n) return { name: who === 'npc' || n.met ? n.name : n.title, rank: person ? npcRealm(n) : null, tier: person ? n.realm : null, npcId: n.id };
  // (1.0) or { name, tier, rank }: one of the story's own, as strong as the story says (the 天驕榜's)
  return typeof who === 'object' ? { name: who.name || null, tier: who.tier ?? null, rank: who.rank || null } : null;
}

/**
 * Where those in a story's fight stand as it begins: in the places of the
 * people of the scene it came from (those it names as fighting), else before
 * you (close: right in front of you), spread across the open way, with those
 * at your side beside you.
 */
function placeTale(s, C, io, f, nFoes, nAllies) {
  const w = s.world;
  const me = hero(s, C);
  const sc = f.scene && io.scene ? io.scene(f.scene) : null;
  const out = { foes: [], allies: [] };
  for (const ac of sc?.actors || []) {
    const list = ac.side === 'foe' ? out.foes : ac.side === 'ally' ? out.allies : null;
    if (!list || list.length >= (ac.side === 'foe' ? nFoes : nAllies)) continue;
    list.push([ac.x, ac.y]);
    ac.fought = true;
  }
  // ((3.2) …or the story says where they are: [[x, y], …])
  if (f.spec.at) out.foes.push(...f.spec.at);
  const dist = f.spec.close ? 75 : 165;
  // the way they come from: the scene, else where you face — whichever way is open
  const a0 = sc ? Math.atan2(sc.y - w.y, sc.x - w.x) : Math.atan2(me.dir[1], me.dir[0]);
  let ux = Math.cos(a0);
  let uy = Math.sin(a0);
  for (let k = 0; k < 12; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 6);
    let clear = true;
    for (let r = 20; r <= dist && clear; r += 15) if (collides(s, w.x + Math.cos(a) * r, w.y + Math.sin(a) * r, 12)) clear = false;
    if (clear) {
      [ux, uy] = [Math.cos(a), Math.sin(a)];
      break;
    }
  }
  const spot = (x, y) => (collides(s, x, y, 12) ? nearestOpen(s, x, y, 4) : null) || [x, y];
  for (let k = out.foes.length; k < nFoes; k++) {
    const side = (k - (nFoes - 1) / 2) * 46;
    out.foes.push(spot(w.x + ux * (dist + Math.abs(side) * 0.3) - uy * side, w.y + uy * (dist + Math.abs(side) * 0.3) + ux * side));
  }
  for (let k = out.allies.length; k < nAllies; k++) {
    const side = (k % 2 ? 1 : -1) * 44;
    out.allies.push(spot(w.x - ux * 18 - uy * side, w.y - uy * 18 + ux * side));
  }
  return out;
}

/** The fight the story started is over: they wait on what comes of it (and then go), and the story picks up. */
function endTale(s, C, how) {
  const f = C.rt;
  C.rt = null;
  C.whirl = null;
  const tale = C.tale || [];
  C.tale = null;
  for (const b of beastsOf(s, C)) {
    if (!(f.story ? tale.includes(b) : b.def.id === f.beast)) continue;
    // (one of yours who was knocked down gets up)
    if (!alive(b) && b.state !== 'down') continue;
    Object.assign(b, { state: 'talk', st: 0, aggro: false, moving: false, move: null, burn: null, token: false });
  }
  C.shots = C.shots.filter((sh) => !sh.foe);
  endRealFight(s, how);
}

/** On their way, the matter settled. */
function leave(b) {
  Object.assign(b, { state: 'leave', st: 0, aggro: false, moving: false, move: null, token: false });
}

// ── the frame ──

const STILL = { on: false, moved: 0, hold: false, mult: 1, steer: null };

/**
 * One frame of fighting (explore.step calls it while the world runs).
 * io: { input, feed(kind, text), signal(x) }. Returns:
 *   on — whether you are in a fight;
 *   moved — how far the fight itself moved you (a dash, a blow that knocked you back);
 *   hold — the fight is moving you this frame (walking waits);
 *   mult — how fast you can walk (slower while casting or swinging);
 *   steer — which way to go if you are walking up to whoever you went for.
 */
export function updateCombat(s, dt, io) {
  const C = combatOf(s);
  C.t += dt;
  for (const n of C.notes.splice(0)) io.feed(n.kind, n.text);
  for (const g of C.signals.splice(0)) io.signal(g);
  const me = hero(s, C);
  const w = s.world;
  const list = beastsOf(s, C);
  // a fight (or a run) chosen in an event; one from before the game was closed is long over
  if (s.rtFight) {
    if (!s.rtFight.on) beginTale(s, C, io, s.rtFight.pend?.ctx?.data?.first === 'me');
    else if (C.rt !== s.rtFight) endRealFight(s, s.rtFight.how || 'escaped');
    else if (C.rt.how && C.t >= C.taleAt) endTale(s, C, C.rt.how);
    if (s.pending || s.dead) return STILL;
  }
  // (0.26) a 劫 waiting on you (the odds came up at the gate, and you have read what that means): it
  // begins where you stand, once you are on the ground (and if the game was closed in the middle of one,
  // it begins again) ((3.2) the 劫雲 goes about with you until you say where: core/jie.js jieFalls)
  const falls = jieFalls(s);
  if (falls && !C.jie && !C.on && !s.pending && !s.rtFight && !s.secl && !w.fly) beginJie(s, C, io);
  // (1.3) the night of the blood moon: a watch of it where you stand (world/night.js); if the game was closed in the
  // middle of one, that watch begins again
  if (!C.night && watchOn(s) && !C.on && !s.pending && !s.rtFight && !s.secl && !w.fly && !falls) beginNight(s, C, io);
  if (C.night) nightTick(s, C, dt, io);
  // (3.1) somebody else's 雷劫, and you beside them (foxfight.js; the game closed in the middle: from the first bolt again)
  if (!C.guard && guardOn(s) && !C.on && !s.pending && !s.rtFight && !s.secl && !w.fly && !w.swim && !falls) beginGuard(s, C, io);
  if (C.guard) guardTick(s, C, dt, io);
  if (s.pending || s.dead) return STILL;
  const steering = !!(io.input && (io.input.x || io.input.y));
  me.press = Math.max(0, me.press - dt);
  // taking the stick yourself ends walking up to someone
  if (steering && !me.hold && me.press <= 0) {
    me.auto = false;
    me.steer = null;
  }
  C.allies = list.filter((b) => b.side === 'ally' && alive(b) && !b.def.guarded).length;
  const heard = new Set();
  for (const b of list) {
    // (days gone by since it went down — you slept, or read: it lies there no longer)
    if (wild(b) && b.state === 'dead' && b.reformAt == null && s.day > (b.fellOn ?? Infinity) + 1) b.state = 'gone';
    // ((3.0) its hours over — the eye open again: it does not go out like a lamp)
    if (b.R.dawn && !present(s, b)) dawnOn(s, C, b, io);
    if (!present(s, b)) {
      b.state = b.def.loose ? 'vanished' : 'gone';
      continue;
    }
    if (b.state === 'gone') {
      // ((3.0) one that ran from the light is back when it has had time to go round — and not before your eyes)
      if (b.shy && (C.t < (b.backAt || 0) || Math.hypot(b.home[0] - w.x, b.home[1] - w.y) < 150)) continue;
      reset(b);
    }
    // the matter settled (you paid, they spoke, the fight is over): on their way
    if ((b.stay || b.story) && (b.state === 'talk' || b.state === 'yield') && !s.rtFight && !C.rt) leave(b);
    if (!b.phantom && !b.stay && !b.story && !b.summon && !hunting(b) && Math.hypot(b.x - w.x, b.y - w.y) > AWAKE) {
      if (b.def.loose) b.state = 'vanished';
      else if (b.state !== homeState(b) || b.x !== b.home[0]) reset(b);
      continue;
    }
    if (!heard.has(b.def) && (b.state === 'idle' || b.state === 'hide')) {
      heard.add(b.def);
      hearing(s, C, b, io);
    }
    const x0 = b.x;
    const y0 = b.y;
    // chilled (玄冰): it moves, and gathers itself, at a crawl a while
    if (b.chill && (b.chill.left -= dt) <= 0) b.chill = null;
    think(s, C, b, b.chill ? dt * b.chill.k : dt, io);
    // (1.3) a 朱墨傀 leaves ink where it walks
    if (b.R.inkTrail && alive(b) && b.aggro) inkTrail(C, b);
    if (dt > 0) {
      b.vx += ((b.x - x0) / dt - b.vx) * Math.min(1, dt * 8);
      b.vy += ((b.y - y0) / dt - b.vy) * Math.min(1, dt * 8);
    }
    if (s.pending || s.dead) return STILL;
  }
  // phantoms that are done, gone
  if (list.some((b) => b.state === 'vanished')) C.beasts = list.filter((b) => b.state !== 'vanished');
  // ((3.2) 衍九 in the middle of your 雷劫: his card, his coming, his stones about you, his hand that draws you in — before
  // you have moved)
  let moved = yanTick(s, C, dt, io);
  if (s.pending || s.dead) return STILL;
  if (!C.jie) yanLeaves(s, C);
  moved += heroTick(s, C, dt, io);
  if (s.pending || s.dead) return STILL;
  // ((2.3) 墟底: the water about the deepest place turning; the boat, out of its reach)
  if (C.whirl) moved += whirlTick(s, C, dt, io);
  if (C.on && C.rt?.spec?.safe) safeTick(s, C, io);
  flyShots(s, C, dt, io);
  if (s.pending || s.dead) return STILL;
  poolsTick(s, C, dt, io);
  if (s.pending || s.dead) return STILL;
  if (C.bursts.length) burstTick(s, C, io);
  if (s.pending || s.dead) return STILL;
  C.fx = C.fx.filter((f) => C.t - f.t0 < (f.dur || 0.6));
  C.pops = C.pops.filter((p) => C.t - p.t0 < 1.1);
  C.hits = C.hits.filter((h) => C.t - h.t0 < 0.6);
  if (C.on) {
    const still = C.bursts.length > 0 || beastsOf(s, C).some((b) => hunting(b) && present(s, b));
    C.quiet = still ? 0 : C.quiet + dt;
    // ((3.2) a 劫 is over when what it is has gone, whatever else has wandered into it: that fight goes on)
    const J = C.jie;
    if (J && !alive(J.foe)) J.down = (J.down || 0) + dt;
    if (C.quiet > 0.6) finish(s, C, io);
    else if (J?.down > 0.6) endJie(s, C, io, 'won');
    if (s.pending || s.dead) return STILL;
  }
  const act = me.act;
  // (slower while casting or swinging; dragged at by a whirlpool, quicksand; sand in your eyes)
  const mult = (act && !act.done ? (act.kind === 'cast' ? 0.35 : 0.55) : act ? 0.75 : 1) * (me.slow > 0 ? 0.55 : 1);
  return { on: C.on, moved, hold: !!(me.dash || me.kb || me.held), mult, steer: me.auto ? me.steer : null };
}

/**
 * (3.0) The light come back on what only comes out without it (R.dawn), and near enough to see: 天蠹 scurry off into
 * what dark there is ('flee'); 星骸, a star's husk, stops where it stands and is stones again ('fall').
 */
function dawnOn(s, C, b, io) {
  if (!alive(b) || Math.hypot(b.x - s.world.x, b.y - s.world.y) > 900) return;
  const was = b.aggro;
  if (b.R.dawn === 'fall') Object.assign(b, { state: 'dead', st: 0, hp: 0, aggro: false, moving: false, move: null, burn: null, token: false, bare: true });
  else scurry(b);
  untarget(C, b);
  const key = `dawn:${b.def.id}`;
  if (!was || C.t - (C.heard[key] ?? -99) < 20) return;
  C.heard[key] = C.t;
  if (b.R.dawnSay) io.feed('ambient', b.R.dawnSay);
}

/** (3.0) Off it goes, out of the light (not beaten, not gone for the day: back with the dark). */
function scurry(b) {
  Object.assign(b, { state: 'flee', st: 0, fade: 0, aggro: false, moving: false, move: null, burn: null, token: false, shy: true });
}

/** You hear them before they come (once, as you draw near a group). */
function hearing(s, C, b, io) {
  const R = b.R;
  if (!R.warn || b.phantom) return;
  const w = s.world;
  let near = Infinity;
  for (const x of groupOf(s, C, b)) if (alive(x)) near = Math.min(near, Math.hypot(x.x - w.x, x.y - w.y));
  const sight = sightOf(s, b);
  if (near < sight + 160) {
    if (!C.heard[b.def.id]) {
      C.heard[b.def.id] = true;
      // (two groups of the same about you: you hear it once)
      if (C.t - (C.heard[R.warn] ?? -99) > 20) io.feed('ambient', R.warn);
      C.heard[R.warn] = C.t;
    }
  } else if (near > sight + 400) C.heard[b.def.id] = false;
}

// ── what a beast does ──

function think(s, C, b, dt, io) {
  const w = s.world;
  const R = b.R;
  b.st += dt;
  if (R.turn) b.turned = R.turn * (b.enraged ? 1.3 : 1) * dt;
  // one called into the fight: gone with whoever called it (or when its time is up)
  if (b.summon && alive(b) && (!alive(b.master) || !b.master.aggro || (b.until && C.t > b.until))) {
    Object.assign(b, { state: b.phantom ? 'vanish' : 'flee', st: 0, aggro: false, moving: false, move: null, token: false });
    untarget(C, b);
  }
  for (const k of Object.keys(b.cds)) b.cds[k] = Math.max(0, b.cds[k] - dt);
  // (0.26) the 劫雲: it pours itself out in thunder (its blood is what is left of it), and keeps over you
  // wherever you run
  if (b.def.cloud && !b.def.guard && alive(b) && b.armed && b.aggro) {
    b.hp -= (b.maxHp / b.def.cloud) * dt;
    phaseUp(s, C, b, io);
    if (b.hp <= 0) return fell(s, C, b, io);
    const dd = Math.hypot(w.x - b.x, w.y - b.y);
    // (the 劫雲 keeps over you; the book of the blood moon, over the place it is writing on)
    if (dd > 520 && !b.def.fixed) {
      b.x = w.x + ((b.x - w.x) / dd) * 420;
      b.y = w.y + ((b.y - w.y) / dd) * 420;
    }
  }
  if (b.burn && alive(b)) {
    b.burn.left -= dt;
    b.burn.tick -= dt;
    if (b.burn.tick <= 0) {
      b.burn.tick = 0.5;
      hurtBeast(s, C, b, b.burn.dps * 0.5, io, { kind: 'burn', el: b.burn.el || null });
    }
    if (b.burn && b.burn.left <= 0) b.burn = null;
  }
  // thrown back by a blow
  if (b.kb) {
    const want = Math.min(b.kb.left, 360 * dt);
    const [x0, y0] = [b.x, b.y];
    const went = slide(s, b, b.kb.ux, b.kb.uy, want, b.R.body * 0.65, hitOf(b));
    b.kb.left -= want;
    if (b.kb.left <= 0.5 || went < want * 0.3 || tethered(b, x0, y0)) b.kb = null;
  }
  // whom it is after: you, as a rule (with others at your side in it, whoever of you is nearest; for one of them, the nearest against you)
  const tg = b.side === 'ally' || C.allies ? targetFor(s, C, b) : w;
  const at = tg || w;
  const dx = at.x - b.x;
  const dy = at.y - b.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d;
  const uy = dy / d;
  if (b.state === 'chase' && (R.dodge || b.wary) && foe(b) && C.t >= (b.dodgeT || 0)) dodgeShot(C, b);
  switch (b.state) {
    case 'idle':
    case 'hide': {
      // (a snake lies still in the grass: you see it only when it moves)
      if (b.state === 'idle') {
        if (!b.def.loose) wander(s, b, dt);
        else if (!stalk(s, C, b, dt, d, ux, uy)) break;
      }
      if (b.calm > 0) {
        b.calm -= dt;
        break;
      }
      if (d < sightOf(s, b) && (b.phantom || !outOfReach(s, b))) {
        // ((2.1) those who stand aside for you — 鮫人衛, for 阿漣's friend: a look, and they let you be)
        if (b.def.peace?.(s)) letBy(C, b, io, ux, uy);
        else spotted(s, C, b, io, d, ux, uy);
      }
      break;
    }
    case 'notice': {
      // it has seen you: a long look, then it comes
      look(b, ux, uy);
      b.moving = false;
      if (d > sightOf(s, b) * 1.5 || (!b.phantom && outOfReach(s, b))) {
        b.state = homeState(b);
        b.st = 0;
        break;
      }
      if (b.st >= (R.notice ?? 0.5)) {
        b.st = 0;
        if (b.talker && !C.rt) b.state = 'approach';
        else {
          b.state = 'chase';
          engage(s, C, b, io);
        }
      }
      break;
    }
    case 'approach': {
      // coming up to have a word with you (while you are fighting something else, they hang back and watch)
      look(b, ux, uy);
      if (lost(s, b, d, dt)) {
        calmDown(b);
        break;
      }
      if (C.on || s.rtFight) {
        b.moving = false;
        break;
      }
      if (d <= R.talk) {
        parley(s, C, b);
        break;
      }
      const [gx, gy] = route(s, C, b, d, ux, uy);
      b.moving = beastStep(s, b, gx, gy, Math.min(d - R.talk * 0.9, (R.walk || 40) * 2.6 * paceOf(b) * dt)) > 0.01;
      break;
    }
    case 'talk':
    case 'yield': {
      // waiting on what you will do (or, on its knees, on what you will do with it)
      b.moving = false;
      look(b, ux, uy);
      break;
    }
    case 'chase':
      // one at your side with no one left to fight: stands by
      if (b.side === 'ally' && !tg) {
        b.moving = false;
        break;
      }
      chase(s, C, b, dt, io, d, ux, uy);
      break;
    case 'down': {
      // knocked down: out of it until the fight is over
      b.moving = false;
      break;
    }
    case 'windup': {
      if (b.st < b.wind) break;
      const M = BEAST_MOVES[b.move];
      // (2.1) one the 命簿 has written to lose to you: the blow slips, just as it would have landed
      if (R.slip && slipped(s, C, b, M, io)) break;
      if (M.shape === 'fan') {
        // the blow lands: a short lunge into it, and whoever is in the fan is caught
        beastStep(s, b, b.aim[0], b.aim[1], M.lunge || 0);
        C.fx.push({ kind: M.fx || 'bite', x: b.x, y: b.y, dir: b.aim, reach: M.reach, arc: M.arc, t0: C.t, dur: M.pool ? 0.5 : 0.3, foe: foe(b) });
        spent(b, M);
        const took = strikeFan(s, C, b, M, io);
        if (M.pool) poolsAlong(C, b, M);
        // ((3.2) 老黿: what it has bitten, it holds)
        if (M.hold && took >= 0 && !s.pending && !s.dead) {
          hold(C, b, M, false, b.R.lets && weatherNow(s).thunder ? 0.3 : 1);
          b.holding = false;
          b.rec = Math.max(b.rec, C.me.held.left + 0.15);
          break;
        }
      } else if (M.shape === 'leap') {
        Object.assign(b, { state: 'leap', st: 0, went: 0, hit: false, hitSet: new Set(), from: [b.x, b.y], trailAt: 0 });
        if (M.fx === 'spin') C.fx.push({ kind: M.fx, x: b.x, y: b.y, dir: b.aim, r: M.width, t0: C.t, dur: 0.5, foe: foe(b) });
        break;
      } else if (M.shape === 'ring') {
        // all round it at once
        C.fx.push({ kind: M.fx || 'ring', x: b.x, y: b.y, r: M.radius, t0: C.t, dur: 0.55 });
        spent(b, M);
        strikeAround(s, C, b, M, b.x, b.y, M.radius, io, M.push || 0);
      } else if (M.shape === 'zone') {
        // the ground bursts where it marked (where you stood)
        spent(b, M);
        for (const [zx, zy] of b.zones || []) {
          C.fx.push({ kind: M.fx || 'quake', x: zx, y: zy, r: M.radius, t0: C.t, dur: M.hold ? M.hold[0] : M.fx === 'snowfall' ? 0.9 : 0.6 });
          const took = strikeAround(s, C, b, M, zx, zy, M.radius, io);
          if (s.pending || s.dead) return;
          if (b.ground) landed(s, C, b, M, zx, zy, io, took);
          // roots up out of the ground: held fast where you stand
          if (M.hold && took >= 0) hold(C, b, M, true);
          if (M.pool) pool(C, b, zx, zy, M.pool);
        }
        b.zones = null;
      } else if (M.shape === 'call') {
        spent(b, M);
        summon(s, C, b, M, io);
      } else if (M.shape === 'blink') {
        spent(b, M);
        blinkAway(s, C, b, at, M);
      } else {
        // loosed (one, or several fanned out): it flies on its own now (one of yours: at them)
        const n = M.count || 1;
        const a0 = Math.atan2(b.aim[1], b.aim[0]);
        for (let k = 0; k < n; k++) {
          const a = a0 + (k - (n - 1) / 2) * (M.spread || 0);
          const [vx, vy] = [Math.cos(a), Math.sin(a)];
          const sh = { kind: M.fx, by: b, move: M, x: b.x + vx * 12, y: b.y + vy * 12, ux: vx, uy: vy, speed: M.speed, left: M.range, r: M.width / 2, mult: M.mult };
          if (foe(b)) sh.foe = true;
          else Object.assign(sh, { dmg: b.dmg * M.mult, hurt: 'spirit', by: b });
          shoot(C, sh);
        }
        spent(b, M);
      }
      if (s.pending || s.dead) break;
      if (b.state === 'recover') again(b, M, ux, uy, d);
      break;
    }
    case 'leap': {
      const M = BEAST_MOVES[b.move];
      const want = Math.min(M.speed * dt, b.len - b.went);
      const x0 = b.x;
      const y0 = b.y;
      const went = slide(s, b, b.aim[0], b.aim[1], want, R.body * 0.65, hitOf(b));
      b.went += went;
      b.moving = true;
      strikeLine(s, C, b, M, x0, y0, io);
      if (s.pending || s.dead) break;
      // a rush that sets the ground alight behind it
      if (M.trail && b.went - b.trailAt >= 24) {
        b.trailAt = b.went;
        pool(C, b, b.x, b.y, M.trail, M.trail.width / 2);
      }
      if (b.state === 'leap' && (b.went >= b.len - 0.5 || went < want * 0.3)) {
        spent(b, M);
        b.moving = false;
        C.fx.push({ kind: 'land', x: b.x, y: b.y, t0: C.t, dur: 0.45 });
        // coiled about you: it holds on, where it is, for as long as it has you
        if (b.holding) {
          b.rec = Math.max(b.rec, M.hold[0] + 0.15);
          b.holding = false;
        } else again(b, M, ux, uy, d);
      }
      break;
    }
    case 'recover': {
      // spent: open to you for a moment
      b.moving = false;
      if (b.st >= b.rec) {
        const M = BEAST_MOVES[b.last];
        // its turn is over: it falls back and lets another of the pack go
        if (b.token) {
          b.token = false;
          b.rest = 0.5 + b.rng() * 0.8;
        }
        if (M?.shape === 'fan' && b.rng() < (b.wary ? 0.9 : R.hop ?? 0)) {
          b.state = 'hop';
          b.hopDir = [-ux, -uy];
        } else b.state = 'chase';
        b.st = 0;
        b.last = null;
      }
      break;
    }
    case 'hop': {
      // a quick spring back out of your reach, still facing you
      b.moving = beastStep(s, b, b.hopDir[0], b.hopDir[1], 300 * dt) > 0.01;
      look(b, ux, uy);
      if (b.st >= 0.26) {
        b.state = 'chase';
        b.st = 0;
        b.strafe = b.rng() < 0.5 ? 1 : -1;
      }
      break;
    }
    case 'stun': {
      // reeling: it can do nothing, for a moment
      b.moving = false;
      if (b.st >= b.stunT) {
        b.state = 'chase';
        b.st = 0;
      }
      break;
    }
    case 'flinch': {
      // checked by your blow: a moment's pause, then on again
      b.moving = false;
      look(b, ux, uy);
      if (b.st >= FLINCH.secs) {
        b.state = 'chase';
        b.st = 0;
      }
      break;
    }
    case 'howl': {
      b.moving = false;
      if (b.st >= 0.9) {
        b.enraged = true;
        b.state = 'chase';
        b.st = 0;
      }
      break;
    }
    case 'roar': {
      // worn past a mark: it gathers itself, and comes on another way
      b.moving = false;
      if (b.st >= 0.85) {
        b.state = 'chase';
        b.st = 0;
      }
      break;
    }
    case 'return': {
      const hx = b.home[0] - b.x;
      const hy = b.home[1] - b.y;
      const hd = Math.hypot(hx, hy);
      if (b.maxHp) b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.08 * dt);
      if (b.calm > 0) b.calm -= dt;
      if (b.phantom) {
        b.state = 'vanish';
        b.st = 0;
        break;
      }
      if (hd < (b.def.r ?? 120) * 0.5 || (b.st > 12 && !b.moving)) {
        Object.assign(b, { state: homeState(b), st: 0, wait: 1, tx: b.x, ty: b.y, moving: false });
        break;
      }
      b.moving = beastStep(s, b, hx / hd, hy / hd, Math.min(hd, (R.walk || 40) * 2.2 * dt)) > 0.01;
      // seeing you again on its way home, once its temper has cooled
      if (b.calm <= 0 && d < sightOf(s, b) * 0.8 && !outOfReach(s, b)) {
        b.state = 'notice';
        b.st = 0;
      }
      break;
    }
    case 'flee': {
      b.moving = beastStep(s, b, -ux, -uy, R.speed * 1.1 * dt) > 0.01;
      if (!b.moving) b.moving = beastStep(s, b, -uy * b.strafe, ux * b.strafe, R.speed * dt) > 0.01;
      if (b.st > 1.6) b.fade = Math.min(1, b.fade + dt * 1.5);
      if (b.fade >= 1) {
        // gone for the day (one from a story, or called in, for good)
        // ((3.0) one that only ran from the light: back when it is dark again)
        if (!passing(b) && !b.shy) away(s, b.def.id, 1);
        if (b.shy) b.backAt = C.t + 14;
        b.stay = false;
        b.state = passing(b) ? 'vanished' : 'gone';
      }
      break;
    }
    case 'leave': {
      b.moving = beastStep(s, b, -ux, -uy, (R.walk || 40) * 1.6 * dt) > 0.01;
      if (b.st > 1.2) b.fade = Math.min(1, b.fade + dt * 1.2);
      if (b.fade >= 1) {
        b.stay = false;
        b.state = passing(b) ? 'vanished' : 'gone';
      }
      break;
    }
    case 'dead': {
      b.moving = false;
      // ((2.2) 沉甲: a heap of plates in a puddle, until the water gathers them up again)
      if (b.reformAt != null) {
        if (C.t >= b.reformAt) reform(s, C, b, io);
        break;
      }
      if (b.st > 0.9) b.fade = Math.min(1, b.fade + dt * 1.2);
      if (b.fade >= 1) {
        b.stay = false;
        b.state = b.phantom || passing(b) ? 'vanished' : 'gone';
      }
      break;
    }
    case 'vanish': {
      b.moving = false;
      b.fade = Math.min(1, b.fade + dt * 1.8);
      if (b.fade >= 1) b.state = 'vanished';
      break;
    }
    default:
      break;
  }
}

// ── (3.0) out of the dark ──

/** How long one that has come after you out of the dark keeps at it before it loses heart (seconds), and at what pace. */
const STALK = 14;
const STALK_PACE = 0.62;

/**
 * (3.0) A few of a kind, from somewhere round about in the dark, coming for you: in 天傾, 天蠹 (world/explore.js duStep
 * says when). n of them, as strong as power, there as long as cond holds; far: how far off. Was there anywhere for
 * them to come from?
 */
export function comeUpon(s, { kind, n = 3, power: D, cond = null, far = [260, 340] }) {
  const C = combatOf(s);
  const w = s.world;
  const id = `loose_${++C.uid}`;
  const a0 = hash2(Math.floor(C.t * 10), C.uid, 3101) * Math.PI * 2;
  for (let k = 0; k < 12; k++) {
    const a = a0 + k * 2.4;
    const r = far[0] + (far[1] - far[0]) * hash2(k, C.uid, 3102);
    const x = w.x + Math.cos(a) * r;
    const y = w.y + Math.sin(a) * r;
    if (collides(s, x, y, 14) || !isReachable(x, y) || refuge(s, x, y) || !darkAt(s, x, y)) continue;
    const def = { id, kind, n, x, y, r: 70, power: D, loose: true, cond };
    beastsOf(s, C).push(...Array.from({ length: n }, (_, j) => spawn(s, def, j)));
    return true;
  }
  return false;
}

/** One of a kind set down at x, y as the world would make it (tools and tests: nothing in the game asks for it). */
export function setDown(s, kind, x, y, power = 60) {
  const C = combatOf(s);
  const b = spawn(s, { id: `set_${++C.uid}`, kind, n: 1, x, y, r: 70, power, loose: true }, 0);
  beastsOf(s, C).push(b);
  return b;
}

/** On its way to you through the dark, quietly (it will not step into a light): is it still coming? */
function stalk(s, C, b, dt, d, ux, uy) {
  if (b.st > STALK || !darkAt(s, b.x, b.y)) {
    scurry(b);
    return false;
  }
  const [gx, gy] = route(s, C, b, d, ux, uy);
  b.moving = beastStep(s, b, gx, gy, b.R.speed * STALK_PACE * dt) > 0.01;
  look(b, ux, uy);
  return true;
}

/** It has seen you (and its group with it) — or, far too strong for it, it runs; or, lying in wait, it strikes. */
function spotted(s, C, b, io, d, ux, uy) {
  const group = groupOf(s, C, b).filter((x) => alive(x) && present(s, x));
  // ((2.2) what has nothing in it to be afraid with — 沉城's empty armor — does not run: rt.fearless)
  if (!b.phantom && !b.R.fearless && power(s) >= (b.def.power ?? 20) * FAR_STRONGER) {
    for (const x of group) Object.assign(x, { state: 'flee', st: 0, moving: false, aggro: false });
    const sc = b.R.scared;
    io.feed('good', Array.isArray(sc) ? sc[group.length > 1 ? 1 : 0] : sc || `${b.name}看了你一眼，夾著尾巴跑了。`);
    return;
  }
  if (b.R.ambush) {
    // it was waiting for you: it strikes before you know it is there
    b.state = 'chase';
    b.dir = [ux, uy];
    if (Math.abs(ux) > 0.15) b.face = ux < 0 ? -1 : 1;
    if (b.R.rise) C.fx.push({ kind: b.R.rise, x: b.x, y: b.y, r: b.R.body * 2, t0: C.t, dur: 0.8 });
    engage(s, C, b, io);
    const move = movesNow(b)[0];
    if (move) windup(b, move, ux, uy, d, 0.75);
    return;
  }
  for (const x of group) {
    if (x.state !== 'idle' && x.state !== 'hide' && x.state !== 'return') continue;
    // the rest of them look up a moment later
    Object.assign(x, { state: 'notice', st: x === b ? 0 : -x.rng() * 0.3, moving: false });
    look(x, s.world.x - x.x, s.world.y - x.y);
  }
}

/** (2.1) It sees you, and stands aside (said once, for the group): it will not look your way again for a while. */
function letBy(C, b, io, ux, uy) {
  look(b, ux, uy);
  b.calm = 6;
  const key = `by:${b.def.id}`;
  if (C.heard[key] && C.t - C.heard[key] < 60) return;
  C.heard[key] = C.t;
  if (b.R.letBy) io.feed('ambient', b.R.letBy);
}

/** (2.1) Struck when it had stood aside for you (阿漣's people): it fights now — and she hears of it. */
function betrayed(s, C, b, io) {
  s.vars.jrStruck = s.day;
  applyEffects(s, [['favor', 'a_lian', -10]], {}, newReport());
  io.feed('bad', '那個鮫人衛愣了一下，接著長長地吹了一聲螺號。礁石那頭，再沒有人讓路了。（阿漣會知道的。）');
}

/** After you: closing in, waiting its turn, striking. */
function chase(s, C, b, dt, io, d, ux, uy) {
  const R = b.R;
  look(b, ux, uy);
  // ((3.0) 不鞘's three strokes, and no more: made, he puts up his sword)
  if (R.script && b.step >= R.script.length) {
    giveUp(s, C, b, io, R.done);
    killed(s, C, b, true);
    return;
  }
  // lost you (if it was after you: one busy with those at your side fights on)
  if (foe(b) && (!b.tgt || b.tgt === s.world) && lost(s, b, d, dt)) {
    calmDown(b);
    return;
  }
  if (foe(b) && b.K.spirit && C.me?.exorcise > 0 && d < 170 && !b.story) {
    rout(s, C, b, io, `${b.name}畏懼符上的光，退走了。`);
    return;
  }
  if (R.darkling && balked(s, C, b, dt, io)) return;
  // ((3.2) 衍九, out from under a bolt)
  if (b.def.yields && yanAside(s, C, b, dt)) return;
  if (b.pause > 0) {
    // a moment before it sees what you are about
    b.pause -= dt;
    b.moving = false;
    return;
  }
  if (R.howl && !b.howled && b.hp <= b.maxHp * R.howl) {
    Object.assign(b, { howled: true, state: 'howl', st: 0, moving: false });
    io.feed('bad', `${b.name}仰天長嚎，眼睛紅了！`);
    C.fx.push({ kind: 'howl', x: b.x, y: b.y, t0: C.t, dur: 0.9 });
    return;
  }
  if (b.rest > 0) b.rest -= dt;
  // in a group, only so many go at you at once: the rest circle, waiting their turn
  if (R.tokens && !b.token && b.rest <= 0 && turnFree(s, C, b)) b.token = true;
  const may = !R.tokens || b.token;
  const move = may ? pickMove(s, C, b, d, ux, uy, dt) : null;
  if (move) {
    windup(b, move, ux, uy, d);
    return;
  }
  const [near, far] = standOff(b, may);
  // ((2.3) one that fights from afar, a wall between you: what it throws cannot reach you from there — it comes round
  // to where it can, rather than stand there behind the wall for good)
  const blind = !!R.keep && d <= far && (!b.tgt || b.tgt === s.world) && !clearShot(b.x, b.y, s.world.x, s.world.y);
  if (d > far || blind) {
    const pace = b.speed * paceOf(b) * (b.enraged ? 1.15 : 1);
    const [gx, gy] = route(s, C, b, d, ux, uy);
    b.moving = beastStep(s, b, gx, gy, blind ? pace * dt : Math.min(d - far + 1, pace * dt)) > 0.01;
  } else if (d < near) {
    // too close for how it fights: it backs off, still facing you
    b.moving = beastStep(s, b, -ux, -uy, b.speed * 0.7 * dt) > 0.01;
    if (!b.moving) b.moving = beastStep(s, b, -uy * b.strafe, ux * b.strafe, 60 * dt) > 0.01;
    look(b, ux, uy);
  } else {
    // where it wants to be: it edges round you ((3.0) one slow to turn stands, and turns)
    b.moving = !R.turn && beastStep(s, b, -uy * b.strafe, ux * b.strafe, (may ? 46 : 64) * dt) > 0.01;
    if (!b.moving) b.strafe = -b.strafe;
    look(b, ux, uy);
  }
}

/** (3.0) How long 天蠹 go round outside a light you stand in before they lose heart (seconds); how long the light holds 天蠹母 where it catches her. */
const BALK = 4;
const GLARE_STUN = 1.5;
/** (3.0) How far she keeps from one who stands in the light, between one bite of it and the next. */
const DEN_BACK = 170;

/**
 * (3.0) What only comes out in the dark (R.darkling), after you: caught out in the light itself, it makes for the dark
 * (the small ones scatter; 天蠹母 drags herself back to her hole, open to you as she goes); and while it is you who
 * stand in the light, it will not come in — it goes round outside a while, and then gives it up (天蠹母 does not: she
 * eats the light away, b.litYou). Returns whether that is all it does this moment.
 */
function balked(s, C, b, dt, io) {
  const holes = eaten(C);
  if (!darkAt(s, b.x, b.y, holes)) {
    b.balk = 0;
    if (!b.K.boss) {
      scurry(b);
      untarget(C, b);
      return true;
    }
    // (the light come back over her — what she ate of it closed again, or driven out into it: she cannot move, a breath)
    if (!b.caught) {
      b.caught = true;
      stagger(b, GLARE_STUN * 2);
      C.fx.push({ kind: 'glare', x: b.x, y: b.y, tall: b.R.tall, t0: C.t, dur: 0.9 });
      if (C.t - (C.heard.caught ?? -99) > 8) {
        C.heard.caught = C.t;
        io.feed('good', `光照了下來——${b.name}僵在光裡，縮成了一團！`);
      }
      return true;
    }
    const dx = b.home[0] - b.x;
    const dy = b.home[1] - b.y;
    const d = Math.hypot(dx, dy) || 1;
    look(b, dx / d, dy / d);
    b.moving = beastStep(s, b, dx / d, dy / d, b.speed * 0.8 * dt) > 0.01;
    return true;
  }
  b.caught = false;
  b.litYou = (!b.tgt || b.tgt === s.world) && !darkAt(s, s.world.x, s.world.y, holes);
  if (!b.litYou) {
    b.balk = 0;
    return false;
  }
  if (b.K.boss) {
    // (she does not lie at the edge of it to be struck from the light: back into the dark, out of reach, till she has eaten her way to you)
    const w = s.world;
    const d = Math.hypot(b.x - w.x, b.y - w.y) || 1;
    const eat = movesNow(b).find((id) => BEAST_MOVES[id].dark === 'only');
    if (d < DEN_BACK && (b.cds[eat] || 0) > 0) {
      const [ax, ay] = [(b.x - w.x) / d, (b.y - w.y) / d];
      b.moving = beastStep(s, b, ax, ay, b.speed * 0.9 * dt) > 0.01;
      look(b, (w.x - b.x) / d, (w.y - b.y) / d);
      return true;
    }
    // (you have gone off into the light, and are not coming back: she lies down again)
    b.balk = d > DEN_BACK * 1.7 ? b.balk + dt : 0;
    if (b.balk > BALK * 1.5) {
      calmDown(b);
      return true;
    }
    return false;
  }
  b.balk += dt;
  if (b.balk < BALK) return false;
  for (const x of groupOf(s, C, b)) if (hunting(x)) calmDown(Object.assign(x, { balk: 0 }));
  if (C.t - (C.heard.balk ?? -99) > 12) {
    C.heard.balk = C.t;
    io.feed('ambient', `${b.name}在光的外面轉了幾圈，一隻一隻地散了。`);
  }
  return true;
}

/** Is there a turn free in its group (fewer than its tokens of them at you)? */
function turnFree(s, C, b) {
  let n = 0;
  for (const x of groupOf(s, C, b)) if (x !== b && x.token && hunting(x)) n++;
  return n < b.R.tokens;
}

/** How far off it wants to be: on you (its shortest reach), at its ring while it waits, or at its distance if it fights from afar. */
function standOff(b, may) {
  const R = b.R;
  if (R.keep) return R.keep;
  if (!may) return [R.ring - 14, R.ring + 14];
  let reach = Infinity;
  for (const id of movesNow(b)) if (BEAST_MOVES[id].shape === 'fan') reach = Math.min(reach, BEAST_MOVES[id].reach);
  return [0, reach < Infinity ? reach - 12 : 30];
}

/** What it can do from where it stands, if anything (its moves, tried in order). */
function pickMove(s, C, b, d, ux, uy, dt) {
  const w = s.world;
  for (const id of b.R.script ? [b.R.script[b.step]] : movesNow(b)) {
    const M = BEAST_MOVES[id];
    if ((b.cds[id] || 0) > 0) continue;
    // ((3.0) you stand in the light, and it will not come in: only what reaches you from the dark — and what is for
    // that alone, only then)
    if (b.R.darkling && (b.litYou ? !M.dark : M.dark === 'only')) continue;
    if (M.shape === 'fan') {
      // ((3.0) one slow to turn strikes only what is in front of it)
      if (b.R.turn && ux * b.dir[0] + uy * b.dir[1] < Math.cos(M.arc / 2)) continue;
      if (d <= M.reach + PLAYER_R * 0.4) return id;
    } else if (M.shape === 'leap') {
      if (d >= M.min && d <= M.max && b.rng() < dt * 2.4 && clearPath(s, b, ux, uy, d)) return id;
    } else if (M.shape === 'ring') {
      // ((3.2) one that draws you in first: from further off)
      if (d <= (M.pull ?? M.radius * 0.8) && b.rng() < dt * 3) return id;
    } else if (M.shape === 'zone') {
      if (d >= M.min && d <= M.max + 40 && b.rng() < dt * 1.6) return id;
    } else if (M.shape === 'call') {
      if (calledBy(s, C, b) < M.call.max && b.rng() < dt) return id;
    } else if (M.shape === 'blink') {
      if (d < M.near && b.rng() < dt * 4) return id;
    } else if (d >= M.min && d <= M.max && b.rng() < dt * 2 && clearShot(b.x, b.y, w.x, w.y)) return id;
  }
  return null;
}

/** How many it has called into the fight that are still in it. */
function calledBy(s, C, b) {
  let n = 0;
  for (const x of beastsOf(s, C)) if (x.master === b && alive(x)) n++;
  return n;
}

/** Ambling about its own ground. */
function wander(s, b, dt) {
  if (b.wait > 0) {
    b.wait -= dt;
    b.moving = false;
    return;
  }
  const dx = b.tx - b.x;
  const dy = b.ty - b.y;
  const d = Math.hypot(dx, dy);
  if (d < 4 || !b.R.walk) {
    const a = b.rng() * Math.PI * 2;
    const r = Math.sqrt(b.rng()) * (b.def.r ?? 120);
    b.tx = b.home[0] + Math.cos(a) * r;
    b.ty = b.home[1] + Math.sin(a) * r;
    b.wait = 1.5 + b.rng() * 3.5;
    b.moving = false;
    return;
  }
  b.moving = beastStep(s, b, dx / d, dy / d, Math.min(d, b.R.walk * dt)) > 0.01;
  if (!b.moving) {
    b.tx = b.x;
    b.ty = b.y;
  }
}

/**
 * It gathers itself for a move (quick: a share of the usual time, for one that
 * was lying in wait; more: the next of a run of blows, which comes quicker).
 */
function windup(b, move, ux, uy, d, quick = 1, more = false) {
  const M = BEAST_MOVES[move];
  Object.assign(b, { state: 'windup', st: 0, move, moving: false, aim: [ux, uy] });
  look(b, ux, uy);
  if (b.R.turn) b.aim = [...b.dir];
  if (!more) b.combo = M.combo || 0;
  // ((3.2) b.late: 燈叟's lamp held up, and you see sooner where it will fall)
  b.wind = (more ? M.again : M.windup) * (b.enraged ? 0.82 : 1) * quick + (b.late || 0);
  b.from = [b.x, b.y];
  if (M.shape === 'leap') b.len = Math.min(M.max + M.overshoot, d + M.overshoot);
  else if (M.shape === 'shot') b.len = M.range;
  else if (M.shape === 'zone') b.zones = drawn(b, M, zonesOf(b, M, ux, uy, d));
}

/** One of a run of blows (or springs): straight into the next, turned to whoever it is after. */
function again(b, M, ux, uy, d) {
  if (!(b.combo > 1)) {
    b.combo = 0;
    return;
  }
  b.combo -= 1;
  windup(b, b.last, ux, uy, d, 1, true);
}

/** Where the ground will burst: where whoever it is after stands (as far as it reaches), and the rest round about. */
function zonesOf(b, M, ux, uy, d) {
  const r = Math.min(d, M.max);
  const x = b.x + ux * r;
  const y = b.y + uy * r;
  // ((3.0) 雷獸's belly: a ring of thunder about it, and with each beat of it (the move's combo) a wider one)
  if (M.rings) {
    const [far, k] = M.rings[Math.max(0, Math.min(M.rings.length - 1, (M.combo || 1) - (b.combo || 1)))];
    const a0 = b.rng() * Math.PI * 2;
    return Array.from({ length: k }, (_, i) => [b.x + Math.cos(a0 + (i / k) * Math.PI * 2) * far, b.y + Math.sin(a0 + (i / k) * Math.PI * 2) * far]);
  }
  // (0.26) scattered over all the ground about where you are (the 劫雲 cannot find you, so it strikes
  // all round), not one of them meant for where you stand. (2.1) Unless it can (b.found: ink 6 on your page):
  // the first right where you stand, the rest close about it ((3.2) a stone cannot read: M.blind)
  if (M.scatter) {
    const found = b.found && !M.blind;
    const out = found ? [[x, y]] : [];
    const spread = found ? M.scatter * FOUND_SPREAD : M.scatter;
    while (out.length < (M.count || 1)) {
      const a = b.rng() * Math.PI * 2;
      const q = Math.sqrt(b.rng()) * spread;
      out.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
    }
    return out;
  }
  const out = [[x, y]];
  const n = M.count || 1;
  const a0 = b.rng() * Math.PI * 2;
  for (let k = 1; k < n; k++) {
    const a = a0 + ((k - 1) / (n - 1)) * Math.PI * 2;
    out.push([x + Math.cos(a) * M.spread, y + Math.sin(a) * M.spread]);
  }
  return out;
}

/**
 * Whom it is after. One against you: you — or, with others at your side in
 * the fight, whichever of you is nearest (it keeps to one for a while, and
 * would rather have you). One at your side: the nearest against you.
 */
function targetFor(s, C, b) {
  const w = s.world;
  const keep = b.tgt && C.t - (b.tgtT ?? -9) < 2;
  if (b.side === 'ally') {
    if (keep && b.tgt !== w && alive(b.tgt) && foe(b.tgt) && present(s, b.tgt)) return b.tgt;
    let best = null;
    let bd = Infinity;
    for (const x of beastsOf(s, C)) {
      if (!foe(x) || !alive(x) || !present(s, x) || !x.aggro) continue;
      const d = Math.hypot(x.x - b.x, x.y - b.y);
      if (d < bd) {
        bd = d;
        best = x;
      }
    }
    b.tgt = best;
    b.tgtT = C.t;
    return best;
  }
  if (keep && (b.tgt === w || alive(b.tgt))) return b.tgt;
  let best = w;
  let bd = Math.hypot(w.x - b.x, w.y - b.y) * 0.85;
  for (const a of beastsOf(s, C)) {
    if (a.side !== 'ally' || !alive(a) || a.def.guarded) continue;
    // ((3.2) 衍九: whoever gets up for you stands in his way)
    const d = Math.hypot(a.x - b.x, a.y - b.y) * (b.def.yields ? 0.65 : 1);
    if (d < bd) {
      bd = d;
      best = a;
    }
  }
  b.tgt = best;
  b.tgtT = C.t;
  return best;
}

/** A blow in a fan lands on whoever is in it: you and those at your side (or, from one of yours, those against you). → what you lost by it (−1: nothing landed on you). */
function strikeFan(s, C, b, M, io) {
  const w = s.world;
  for (const x of beastsOf(s, C)) {
    if (!alive(x) || !present(s, x) || x === b || foe(x) === foe(b)) continue;
    if (!inFan(b.x, b.y, b.aim, M.reach + x.R.body, M.arc, x.x, x.y)) continue;
    if (foe(b)) hurtAlly(s, C, x, b, M.mult, io, M);
    else hurtBeast(s, C, x, b.dmg * M.mult, io, { by: b });
    if (s.pending || s.dead) return -1;
  }
  if (foe(b) && inFan(b.x, b.y, b.aim, M.reach + PLAYER_R, M.arc, w.x, w.y)) return hurtMe(s, C, b, M.mult, io, M.hold ? null : [b.aim[0], b.aim[1], 16], M);
  return -1;
}

/** A rush along a line catches whoever it passes (each once). */
function strikeLine(s, C, b, M, x0, y0, io) {
  const w = s.world;
  for (const x of beastsOf(s, C)) {
    if (!alive(x) || !present(s, x) || x === b || foe(x) === foe(b) || b.hitSet.has(x.uid)) continue;
    if (segDist(x0, y0, b.x, b.y, x.x, x.y) > b.R.body + x.R.body) continue;
    b.hitSet.add(x.uid);
    if (foe(b)) hurtAlly(s, C, x, b, M.mult, io, M);
    else hurtBeast(s, C, x, b.dmg * M.mult, io, { by: b });
    if (s.pending || s.dead) return;
  }
  if (foe(b) && !b.hit && segDist(x0, y0, b.x, b.y, w.x, w.y) <= b.R.body + PLAYER_R) {
    b.hit = true;
    const took = hurtMe(s, C, b, M.mult, io, M.hold ? null : [b.aim[0], b.aim[1], 34], M);
    if (M.hold && took >= 0 && !s.pending && !s.dead) hold(C, b, M);
  }
}

/** Coiled about you: you cannot go anywhere, and it squeezes — until you step aside out of it. share: of the time it would hold you else. */
function hold(C, b, M, root = false, share = 1) {
  const web = M.fx === 'web';
  const ice = M.fx === 'icesilk';
  C.me.held = { left: M.hold[0] * share, tick: 0.5, mult: M.hold[1], by: b, root, web, ice, jaws: M.fx === 'snap' };
  C.me.kb = null;
  if (!root) {
    b.holding = true;
    b.went = b.len;
  }
  say(C, 'bad', web ? '蛛網兜頭罩下，黏住了你！快閃避掙脫！' : ice ? '冰絲罩下來，連腳帶腿凍在地上！快閃避掙脫！' : root ? '藤蔓從地下鑽出來，纏住了你的腳！快閃避掙脫！' : M.fx === 'snap' ? `${b.name}咬住了你，不放！快閃避掙脫！` : `${b.name}纏住了你！快閃避掙脫！`);
}

/** Everyone against it within r of (x, y) is caught (and you thrown out from there by push). */
function strikeAround(s, C, b, M, x, y, r, io, push = 12) {
  const w = s.world;
  for (const o of beastsOf(s, C)) {
    if (!alive(o) || !present(s, o) || o === b || foe(o) === foe(b)) continue;
    if (Math.hypot(o.x - x, o.y - y) > r + o.R.body) continue;
    if (foe(b)) hurtAlly(s, C, o, b, M.mult, io, M);
    else hurtBeast(s, C, o, b.dmg * M.mult, io, { by: b });
    if (s.pending || s.dead) return;
  }
  const d = Math.hypot(w.x - x, w.y - y);
  if (!foe(b) || d > r + PLAYER_R) return null;
  const [ux, uy] = d > 1 ? [(w.x - x) / d, (w.y - y) / d] : b.aim;
  return hurtMe(s, C, b, M.mult, io, push ? [ux, uy, push] : null, M);
}

// ── what a boss does besides ──

/** Ground that hurts a while: venom where it was spat, fire where it burned. */
export function pool(C, b, x, y, P, r = P.r) {
  C.pools.push({ x, y, r, kind: P.kind || 'fire', t0: C.t, until: C.t + P.secs, mult: P.dps * 0.5, poison: P.poison || null, by: b, tick: 0.25 });
}

/** A fan that leaves the ground burning: along its reach. */
function poolsAlong(C, b, M) {
  for (const f of [0.35, 0.65, 0.95]) pool(C, b, b.x + b.aim[0] * M.reach * f, b.y + b.aim[1] * M.reach * f, M.pool);
}

/** Whoever stands in it is hurt every half second (stepping through it in a dash, you are not). */
function poolsTick(s, C, dt, io) {
  if (!C.pools.length) return;
  C.pools = C.pools.filter((p) => p.until > C.t);
  const me = C.me;
  const w = s.world;
  for (const p of C.pools) {
    // ((3.0) only dark, where the light was)
    if (p.kind === 'dark') continue;
    p.tick -= dt;
    if (p.tick > 0) continue;
    p.tick = 0.5;
    for (const a of beastsOf(s, C)) {
      if (a.side !== 'ally' || !alive(a) || Math.hypot(a.x - p.x, a.y - p.y) > p.r + a.R.body * 0.5) continue;
      hurtAlly(s, C, a, p.by, p.mult, io);
    }
    if (!C.on || me.dash || me.inv > 0 || Math.hypot(w.x - p.x, w.y - p.y) > p.r + PLAYER_R * 0.5) continue;
    // (a whirlpool, quicksand: dragged at)
    if (p.kind === 'water' || p.kind === 'sand' || p.kind === 'ice' || p.kind === 'ink' || p.kind === 'mo') me.slow = Math.max(me.slow || 0, 0.7);
    hurtMe(s, C, p.by, p.mult, io, null, p.kind === 'fire' ? { fire: true } : p.kind === 'venom' ? { venom: true, poison: p.poison } : p.poison ? { poison: p.poison } : null);
    if (s.pending || s.dead) return;
  }
}

/**
 * (3.0) 星骸 brought down (R.burst: { after, r, mult }): the star in it goes out all at once — the ring on the ground
 * (art/combatfx.js), then the light. Whoever is in it is struck by it, its own kind as well.
 */
function burstTick(s, C, io) {
  if (!C.bursts.some((q) => C.t >= q.at)) return;
  const due = C.bursts.filter((q) => C.t >= q.at);
  C.bursts = C.bursts.filter((q) => C.t < q.at);
  const w = s.world;
  for (const q of due) {
    // ((3.2) thunder that ran along a shore: a little bolt, and it is for you)
    if (q.jolt) {
      C.fx.push({ kind: 'thunder', x: q.x, y: q.y, r: q.r, t0: C.t, dur: 0.5 });
      strikeAround(s, C, q.by, { mult: q.mult }, q.x, q.y, q.r, io);
      if (s.pending || s.dead) return;
      continue;
    }
    C.fx.push({ kind: 'starburst', x: q.x, y: q.y, r: q.r, t0: C.t, dur: 0.7 });
    for (const o of beastsOf(s, C)) {
      if (o === q.by || !foe(o) || !alive(o) || !present(s, o) || !o.armed || Math.hypot(o.x - q.x, o.y - q.y) > q.r + o.R.body) continue;
      hurtBeast(s, C, o, C.me.atk * BURST_HITS, io, { kind: 'burn' });
      if (s.pending || s.dead) return;
    }
    const d = Math.hypot(w.x - q.x, w.y - q.y);
    if (w.fly || d > q.r + PLAYER_R) continue;
    hurtMe(s, C, q.by, q.mult, io, d > 1 ? [(w.x - q.x) / d, (w.y - q.y) / d, 40] : null);
    if (s.pending || s.dead) return;
  }
}

/** (3.0) What a star going out does to another of its kind beside it: so many of your plain blows' worth. */
const BURST_HITS = 5;

/** It calls others into the fight: they come in from about it (no more than max of them at once). */
function summon(s, C, b, M, io) {
  const K = M.call;
  const list = beastsOf(s, C);
  const n = Math.min(K.n, K.max - calledBy(s, C, b));
  if (n <= 0) return;
  for (let k = 0; k < n; k++) {
    const a = b.rng() * Math.PI * 2;
    const [x, y] = nearestOpen(s, b.x + Math.cos(a) * 150, b.y + Math.sin(a) * 150, 6) || [b.x, b.y];
    const def = { id: `${b.uid}~${++C.uid}`, kind: K.kind, n: 1, x, y, r: 60, power: b.D, story: b.story, summon: true, phantom: !!K.phantom, rt: { share: K.share ?? 0.3 } };
    const x2 = spawn(s, def, 0);
    Object.assign(x2, { master: b, until: K.secs ? C.t + K.secs : null, npcId: K.phantom ? b.npcId : null });
    // ((2.2) a likeness that is false: the system, from 五級, sees which)
    if (x2.K.fake && s.sys?.bound && (s.sys.lv || 0) >= 5) x2.baseName = x2.name = `${x2.K.name}・假`;
    arm(s, C, x2);
    Object.assign(x2, { state: 'chase', st: 0, aggro: true, pause: 0.35 + k * 0.2 });
    list.push(x2);
    C.foes.add(x2.uid);
    C.fx.push({ kind: K.phantom ? 'blink' : 'land', x, y, t0: C.t, dur: 0.6 });
  }
  C.fx.push({ kind: M.fx || 'howl', x: b.x, y: b.y, t0: C.t, dur: 0.9, by: b.kind || b.def?.kind });
  if (K.line) io.feed('bad', K.line);
}

/**
 * Gone from where it stood, and there: the other side of whoever it is after, at its distance (or
 * the move's own: at) — in a puff of fox fire; or, one that goes under the ground, the earth broken
 * where it went down and came up.
 */
function blinkAway(s, C, b, at, M = null) {
  const far = M?.at ?? (b.R.keep?.[1] ?? 200) * 0.85;
  const mark = (x, y) => C.fx.push(M?.fx === 'burrow' ? { kind: 'quake', x, y, r: b.R.body * 1.6, t0: C.t, dur: 0.7 } : { kind: 'blink', x, y, t0: C.t, dur: 0.5 });
  const a0 = Math.atan2(b.y - at.y, b.x - at.x) + Math.PI;
  // (1.3) up where only the flying come (the top of 玉指峰): only somewhere else on that same top, not out onto the
  // rock below it, where it could never get back to you
  const island = isAiry(at.x, at.y) ? regionAt(s, at.x, at.y) : null;
  for (let k = 0; k < 9; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5 + (b.rng() - 0.5) * 0.4;
    const x = at.x + Math.cos(a) * far;
    const y = at.y + Math.sin(a) * far;
    if (collides(s, x, y, 12)) continue;
    if (island ? !isAiry(x, y) || regionAt(s, x, y) !== island : !isReachable(x, y)) continue;
    // ((2.3) one bound to a place: not out past its edge)
    if (b.R.tether && Math.hypot(x - b.R.tether[0], y - b.R.tether[1]) > b.R.tether[2]) continue;
    mark(b.x, b.y);
    Object.assign(b, { x, y, kb: null, path: null });
    mark(x, y);
    return;
  }
}

/** Its move is spent: open to you for a moment, and the move must wait to come again. */
function spent(b, M) {
  b.cds[b.move] = M.cd;
  if (b.R.script) b.step += 1;
  b.state = 'recover';
  b.st = 0;
  b.rec = M.recover;
  b.last = b.move;
}

/** (2.1) What it says when one the 命簿 has written to lose to you slips (by the shape of the blow; at the last, saving you). */
const SLIP_LINES = {
  fan: ['{name}的劍明明到了，忽然一滑——他自己都愣住了。', '{name}的手腕一僵，劍偏了三寸，從你身邊擦了過去。'],
  leap: ['{name}衝到半途，腳下一絆，差一點摔在台上。', '{name}撲到一半，膝蓋一軟，自己停住了。'],
  shot: ['{name}的劍氣出手就散了，像一陣風。', '{name}一掌拍過來，掌風到了半途，散了。'],
  save: ['{name}的劍停在你喉前三寸，再也遞不進去——像是有誰拉住了他的手腕。', '{name}這一下本該要了你的命。他的手卻自己鬆開了，兵器噹的一聲落在台上。'],
};

/**
 * (2.1) One the 命簿 has written to lose to you (the 大比's, content/foes.js dabi; rt.slip): a blow it was about to
 * land slips — more often with every blow it tries, all but always when you are near beaten — and it staggers, open
 * to you, and is a little weaker after, each time (越打越弱); at the last (P.out times) it puts its blade down. Even
 * one who only stands there wins (上場就贏: the book's promise). Was it so?
 */
function slipped(s, C, b, M, io) {
  const P = b.R.slip;
  const me = hero(s, C);
  b.tries = (b.tries || 0) + 1;
  const low = me.hp < me.maxHp * P.low;
  const chance = Math.min(P.max, P.base + P.grow * (b.tries - 1) + (low ? P.save : 0));
  if (b.rng() >= chance) return false;
  spent(b, M);
  b.rec = Math.max(b.rec, P.stagger);
  b.combo = 0;
  b.slips = (b.slips || 0) + 1;
  b.dmg *= P.fade;
  b.speed *= P.slow;
  C.fx.push({ kind: 'inkpull', x: b.x, y: b.y, t0: C.t, dur: 1.1 });
  C.fx.push({ kind: 'land', x: b.x, y: b.y, t0: C.t, dur: 0.45 });
  // the first time in the fight, the system has seen it (from its fifth level: it reads the book)
  if (!C.slipSeen && (s.sys?.lv || 0) >= 5) {
    C.slipSeen = true;
    io.feed('sys', '叮——偵測到命簿干涉：此戰，與命簿相符。');
  }
  if (b.slips >= P.out) {
    giveUp(s, C, b, io, `${b.name}看著自己的手，看了很久，把兵器放下了：「……這一場，不是我的。」`);
    killed(s, C, b, true);
    return true;
  }
  const lines = SLIP_LINES[low ? 'save' : M.shape === 'leap' ? 'leap' : M.shape === 'fan' ? 'fan' : 'shot'];
  io.feed(low ? 'good' : 'ambient', lines[b.slips % lines.length].replace('{name}', b.name));
  return true;
}

/**
 * Which way to run at you: straight, if nothing is in between; else along a
 * way round (worked out again every little while, as you move).
 */
function route(s, C, b, d, ux, uy) {
  const w = s.world;
  if (clearPath(s, b, ux, uy, d) || b.R.sea) {
    b.path = null;
    b.noWay = false;
    return [ux, uy];
  }
  if (!b.path || C.t - b.pathT > 0.6) {
    b.path = findPath(s, b.x, b.y, w.x, w.y);
    b.pathT = C.t;
    b.noWay = !b.path;
  }
  while (b.path?.length && Math.hypot(b.path[0][0] - b.x, b.path[0][1] - b.y) < 10) b.path.shift();
  if (!b.path?.length) return [ux, uy];
  const dx = b.path[0][0] - b.x;
  const dy = b.path[0][1] - b.y;
  const n = Math.hypot(dx, dy) || 1;
  return [dx / n, dy / n];
}

/** Has it lost you: too far for too long, out of its reach, or too far from home? */
function lost(s, b, d, dt) {
  const R = b.R;
  const away = d > R.lose * cover(s) || b.noWay || (!b.phantom && !b.story && outOfReach(s, b));
  b.lostT = away ? b.lostT + dt : 0;
  const strayed = !b.phantom && Math.hypot(b.x - b.home[0], b.y - b.home[1]) > (R.leash ?? 900);
  return b.lostT > (R.loseT ?? 1.4) || strayed;
}

// ── what you do ──

function heroTick(s, C, dt, io) {
  const me = C.me;
  const w = s.world;
  for (const k of Object.keys(me.cds)) me.cds[k] = Math.max(0, me.cds[k] - dt);
  me.inv = Math.max(0, me.inv - dt);
  // (2.1) 法相: for as long as it stands behind you (the fight over, it goes within a breath)
  if (me.faxiang) {
    if (!C.on) me.faxiang.left = Math.min(me.faxiang.left, FAXIANG_FADE);
    me.faxiang.left -= dt;
    if (me.faxiang.left <= 0) {
      me.faxiang = null;
      say(C, 'sys', '身後的法相散成了點點金光。');
    }
  }
  // what a 符 or a 術 gave you, wearing off: faster on foot, hidden, the dead kept away
  for (const k of ['swift', 'hidden', 'exorcise', 'slow', 'stain', 'numb']) if (me[k] > 0) me[k] = Math.max(0, me[k] - dt);
  if (me.shieldT > 0) {
    me.shieldT -= dt;
    if (me.shieldT <= 0) {
      me.shield = 0;
      me.shieldT = 0;
    }
  }
  // venom in you: it eats at you a while (it will not finish you, but it leaves you little)
  if (me.poison) {
    const P = me.poison;
    P.left -= dt;
    P.tick -= dt;
    if (P.tick <= 0) {
      P.tick = 0.5;
      const dmg = Math.min(me.hp - 1, Math.max(1, Math.round(P.dps * 0.5)));
      if (dmg > 0) {
        me.hp -= dmg;
        me.hurtT = C.t;
        pop(C, w.x, w.y, String(dmg), 'poison', 40);
      }
    }
    if (P.left <= 0) me.poison = null;
  }
  // coiled about: nothing to do but take it — or break free with a step aside
  if (me.held) {
    const H = me.held;
    H.left -= dt;
    H.tick -= dt;
    if (H.tick <= 0 && H.left > 0 && alive(H.by)) {
      H.tick = 0.5;
      hurtMe(s, C, H.by, H.mult, io);
      if (s.pending || s.dead) return 0;
    }
    if (me.held && (H.left <= 0 || !alive(H.by) || (!H.root && H.by.state !== 'recover'))) me.held = null;
  }
  // 回春: blood coming back a little at a time; 金剛: braced, for a while
  if (me.regen) {
    me.hp = Math.min(me.cap, me.hp + me.regen.hps * Math.min(dt, me.regen.left));
    me.regen.left -= dt;
    if (me.regen.left <= 0) me.regen = null;
  }
  if (me.ward) {
    me.ward.left -= dt;
    if (me.ward.left <= 0) me.ward = null;
  }
  // 劍陣: the blades go round you, and cut whatever they touch (each at most every half breath)
  if (me.array) {
    const A = me.array;
    A.left -= dt;
    A.ang += dt * 4.2;
    for (let i = 0; i < A.n && A.left > 0; i++) {
      const an = A.ang + (i / A.n) * Math.PI * 2;
      const bx = w.x + Math.cos(an) * A.r;
      const by = w.y + Math.sin(an) * A.r;
      for (const b of beastsOf(s, C)) {
        if (!alive(b) || !foe(b) || !present(s, b) || (A.hits[b.uid] ?? -9) > C.t) continue;
        if (Math.hypot(b.x - bx, b.y - by) > b.R.body + 12) continue;
        A.hits[b.uid] = C.t + 0.5;
        hurtBeast(s, C, b, A.dmg, io, { el: A.el, blow: 'array', of: 'jianzhen' });
        if (s.pending || s.dead) return 0;
        C.fx.push({ kind: 'spark', x: bx, y: by, t0: C.t, dur: 0.25, of: 'feijian' });
      }
    }
    if (A.left <= 0) me.array = null;
  }
  // 靈力 comes back a little in a fight, and as you go (quicker where 靈氣 gathers); blood only once it is
  // over, and slowly — rest (歇息), a pill or 回春 brings it back faster
  const G = me.gear;
  const qi = C.on ? 1 : (C.qi ??= nodeQi(s, s.player.loc));
  if (!C.on && C.t - (C.qiT ?? -9) > 2) {
    C.qi = nodeQi(s, s.player.loc);
    C.qiT = C.t;
  }
  // (not while it is holding you up in the air; (2.0) in the sea, slowly — and no blood comes back while the water is taking it)
  // ((2.3) ink on you (洇墨): none at all, until it dries)
  if (!w.fly && !(me.stain > 0)) me.mp = Math.min(me.maxMp, me.mp + me.maxMp * (C.on ? 0.03 : 0.012 * qi * (1 + G.mpRegen)) * (w.swim ? 0.5 : 1) * (w.numb && s.day * 24 + s.tod < w.numb.till ? 0.5 : 1) * dt);
  if (!C.on && !w.swim && C.t - me.hurtT > 3 && me.hp < me.cap) me.hp = Math.min(me.cap, me.hp + me.cap * 0.006 * (1 + G.regen) * dt);
  // (長春護體: blood back even while you fight)
  const regenFight = C.on ? SK.passiveStats(s).regenFight : 0;
  if (regenFight && me.hp > 0 && me.hp < me.cap) me.hp = Math.min(me.cap, me.hp + me.cap * regenFight * dt);
  let moved = 0;
  if (me.dash) {
    const D = me.dash;
    const x0 = w.x;
    const y0 = w.y;
    // ((2.1) in the sea: a burst of swimming, through the water and only so far)
    const want = Math.min((D.dist / D.time) * dt * (w.swim ? SWIM_DASH : 1), D.dist - D.went);
    const went = slide(s, w, D.ux, D.uy, want, PLAYER_R, D.k?.blink ? collides : stopsYou(C, w));
    D.went += went;
    D.t += dt;
    moved += went;
    if (!D.k?.blink) me.trail.push({ x: w.x, y: w.y, t0: C.t });
    // a move that carries you: it strikes what you pass (or the first you meet)
    if (D.k && !D.k.blink) dashHits(s, C, D, x0, y0, io);
    if (s.pending || s.dead) return moved;
    if (me.dash && (D.t >= D.time || D.went >= D.dist - 0.5 || went < want * 0.2)) me.dash = null;
    if (!me.dash && D.k?.fx === 'swordstep') C.fx.push({ kind: 'slashline', x: D.from[0], y: D.from[1], to: [w.x, w.y], t0: C.t, dur: 0.45 });
    if (!me.dash && D.k?.blink) C.fx.push({ kind: 'blink', x: w.x, y: w.y, t0: C.t, dur: 0.5 });
  } else if (me.kb) {
    const want = Math.min(me.kb.left, 280 * dt);
    const went = slide(s, w, me.kb.ux, me.kb.uy, want, PLAYER_R, stopsYou(C, w));
    me.kb.left -= want;
    moved += went;
    if (me.kb.left <= 0.5 || went < want * 0.3) me.kb = null;
  }
  if (me.trail.length) me.trail = me.trail.filter((p) => C.t - p.t0 < 0.3);
  if (me.act) {
    const a = me.act;
    a.t += dt;
    if (!a.done && a.t >= a.at) {
      a.done = true;
      release(s, C, a, io);
      if (s.pending || s.dead) return moved;
    }
    if (a.t >= a.dur) me.act = null;
  }
  if (me.auto) keepStriking(s, C);
  return moved;
}

/** What stops you, going fast: rock and walls (in the sea, the land); (3.2) 衍九's stones, if they are about you (瞬移 is not stopped by them). */
function stopsYou(C, w) {
  const hit = w.swim ? seaHit : collides;
  return C.cage ? (s, x, y, r) => hit(s, x, y, r) || fenced(C, w.x, w.y, x, y) : hit;
}

function faceTo(s, me, ux, uy) {
  me.dir = [ux, uy];
  if (Math.abs(ux) > 0.15) s.world.face = ux < 0 ? -1 : 1;
}

function targetOf(s, C) {
  const id = C.me.target;
  return id ? beastsOf(s, C).find((b) => b.uid === id && seen(b) && present(s, b)) || null : null;
}

/** Walk up to whoever you went for, and strike whenever they are in reach. */
function keepStriking(s, C) {
  const me = C.me;
  const w = s.world;
  const b = targetOf(s, C);
  if (!b) {
    me.auto = false;
    me.steer = null;
    return;
  }
  const S = strikeOf(s);
  const dx = b.x - w.x;
  const dy = b.y - w.y;
  const d = Math.hypot(dx, dy) || 1;
  const reach = S.aim === 'melee' ? S.reach + b.R.body * 0.5 : S.range * 0.92;
  if (d > 650) {
    me.auto = false;
    me.steer = null;
    return;
  }
  if (d <= reach) {
    me.steer = null;
    if (!me.act && !me.dash && !(me.cds.strike > 0)) startStrike(s, C, dx / d, dy / d);
    return;
  }
  // straight up to it — unless something is in between (then it is for you to find a way)
  for (let k = 14; k < d - reach; k += 14) {
    if (collides(s, w.x + (dx / d) * k, w.y + (dy / d) * k, PLAYER_R * 0.8)) {
      me.auto = false;
      me.steer = null;
      return;
    }
  }
  me.steer = [dx / d, dy / d];
}

function startStrike(s, C, ux, uy) {
  const me = C.me;
  const S = strikeOf(s);
  // 三連擊: blow on blow without a pause, and the third lands heavier
  me.run = C.t - (me.runT ?? -9) <= S.every + 0.45 ? (me.run || 0) + 1 : 1;
  me.runT = C.t;
  const heavy = me.run >= RUN;
  if (heavy) me.run = 0;
  me.act = { kind: 'strike', id: 'strike', t: 0, at: S.windup * (heavy ? 1.3 : 1), dur: Math.max(S.windup + 0.14, S.every * 0.7), ux, uy, done: false, heavy, run: heavy ? RUN : me.run };
  me.cds.strike = S.every;
  faceTo(s, me, ux, uy);
}

/** The moment a swing lands or a spell leaves your hand. */
function release(s, C, a, io) {
  const me = C.me;
  const w = s.world;
  if (a.kind === 'strike') {
    const S = strikeOf(s);
    // the heavy third of a run: further and harder, and it shoves them back a step
    const H = a.heavy ? HEAVY : null;
    if (S.aim === 'melee') {
      const reach = S.reach * (H ? H.reach : 1);
      C.fx.push({ kind: S.fx, x: w.x, y: w.y, dir: [a.ux, a.uy], reach, arc: S.arc, t0: C.t, dur: H ? 0.32 : 0.24, heavy: !!H });
      for (const b of beastsOf(s, C)) {
        if (alive(b) && foe(b) && present(s, b) && inFan(w.x, w.y, [a.ux, a.uy], reach + b.R.body, S.arc, b.x, b.y)) {
          hurtBeast(s, C, b, me.atk * S.mult * (H ? H.mult : 1), io, { blow: H ? 'heavy' : 'strike', of: 'strike' });
          if (H && alive(b)) stagger(b, H.stun, [a.ux, a.uy, H.push]);
        }
        if (s.pending || s.dead) return;
      }
    } else {
      shoot(C, { kind: 'arrow', x: w.x + a.ux * 10, y: w.y + a.uy * 10, ux: a.ux, uy: a.uy, speed: S.speed, left: S.range, r: S.width / 2, dmg: me.atk * S.mult * (H ? H.mult : 1), stun: H ? H.stun : 0, blow: H ? 'heavy' : 'strike' });
    }
    return;
  }
  const k = a.k;
  // practice: a cast in earnest (not in the system's 試煉) teaches you the move a little better
  if (!C.trial) {
    const up = SK.practise(s, k.id);
    if (up) io.feed('good', `${k.name}熟練度提升：${up}`);
  }
  // 五行: your 靈根, and the move before this one
  const boost = wuxingBoost(s, C, k, io);
  const el = k.el || null;
  if (k.aim === 'line') {
    shoot(C, {
      kind: k.fx, x: w.x + a.ux * 12, y: w.y + a.uy * 12, ux: a.ux, uy: a.uy, speed: k.speed, left: k.range, r: k.width / 2, dmg: me.atk * k.mult * boost,
      pierce: !!k.pierce, hurt: k.holy ? 'holy' : 'spirit', stun: k.stun || 0, el, back: !!k.back, chill: k.chill || null, cuts: !!k.cuts,
    });
  } else if (k.aim === 'ground') {
    const dx = a.pt[0] - w.x;
    const dy = a.pt[1] - w.y;
    const d = Math.max(20, Math.hypot(dx, dy));
    const fire = k.fx === 'fire';
    shoot(C, {
      kind: k.fx, x: w.x + (dx / d) * 10, y: w.y + (dy / d) * 10, ux: dx / d, uy: dy / d, speed: k.speed, left: d - 10, r: 10, dmg: me.atk * k.mult * boost, radius: k.radius,
      burn: k.burn ? me.atk * 0.22 : 0, burnT: k.burn || 0, boom: true, hurt: fire ? 'fire' : 'spirit', el, stun: k.stun || 0,
    });
  } else if (k.aim === 'self') {
    if (k.shield) {
      me.shield = Math.round(me.maxHp * k.shield * boost);
      me.shieldT = k.last;
    }
    if (k.heal) me.regen = { left: k.last, hps: (me.cap * k.heal * boost) / k.last };
    // 劍陣: blades that circle you a while
    if (k.swords) me.array = { left: k.last, n: k.swords, r: k.radius, dmg: me.atk * k.mult * boost, ang: 0, hits: {}, el };
    if (k.cure && me.poison) {
      me.poison = null;
      pop(C, w.x - 12, w.y, '解毒', 'status', 52);
    }
    if (k.ward) me.ward = { left: k.last, k: k.ward };
    C.fx.push({ kind: k.fx, x: w.x, y: w.y, t0: C.t, dur: 0.6 });
  } else if (k.aim === 'dash') {
    startDash(s, C, a.ux, a.uy, { ...k, boost });
  } else if (k.aim === 'around') {
    // a sweep all round you (or a bell rung): whoever is in it is caught, and reels
    C.fx.push({ kind: k.fx === 'bell' || k.fx === 'sun' ? k.fx : 'sweep', x: w.x, y: w.y, r: k.radius, t0: C.t, dur: k.fx === 'bell' ? 0.6 : k.fx === 'sun' ? 0.7 : 0.4 });
    for (const b of beastsOf(s, C)) {
      const d = Math.hypot(b.x - w.x, b.y - w.y) || 1;
      if (!alive(b) || !foe(b) || !present(s, b) || d > k.radius + b.R.body) continue;
      if (k.only === 'spirit' && !b.K.spirit) continue;
      hurtBeast(s, C, b, me.atk * k.mult * boost, io, { kind: k.holy ? 'holy' : 'phys', el, of: k.fx });
      if (s.pending || s.dead) return;
      stagger(b, k.stun, [(b.x - w.x) / d, (b.y - w.y) / d, k.push ?? 18]);
    }
    if (k.shield) {
      me.shield = Math.round(me.maxHp * k.shield * boost);
      me.shieldT = k.last;
    }
  } else if (k.aim === 'bolt') {
    // 天雷 (or 地刺): struck where you aimed, all at once — whoever is within its reach is hurt, and reels
    const [px, py] = a.pt;
    C.fx.push({ kind: k.fx, x: px, y: py, r: k.radius, t0: C.t, dur: 0.6 });
    for (const b of beastsOf(s, C)) {
      if (!alive(b) || !foe(b) || !present(s, b)) continue;
      const d = Math.hypot(b.x - px, b.y - py) || 1;
      if (d > k.radius + b.R.body) continue;
      hurtBeast(s, C, b, me.atk * k.mult * boost, io, { kind: k.fx === 'thunder' ? 'spirit' : 'phys', el, of: k.fx });
      if (s.pending || s.dead) return;
      if (alive(b)) stagger(b, k.stun || 0, [(b.x - px) / d, (b.y - py) / d, k.push ?? 8]);
      // (冰魄寒獄) frozen where it stood: slow a while
      if (k.chill && alive(b)) chill(C, b, k.chill);
    }
  } else if (k.aim === 'seek') {
    // flames fanning out, each finding its own way
    const a0 = Math.atan2(a.uy, a.ux);
    for (let n = 0; n < k.count; n++) {
      const an = a0 + (n - (k.count - 1) / 2) * 0.7;
      shoot(C, { kind: k.fx, x: w.x + Math.cos(an) * 12, y: w.y + Math.sin(an) * 12, ux: Math.cos(an), uy: Math.sin(an), speed: k.speed, left: k.range, r: 9, dmg: me.atk * k.mult * boost, hurt: 'fox', seek: n, burn: k.burn ? me.atk * 0.15 : 0, burnT: k.burn || 0, el });
    }
  }
}

/** 三連擊: the blow of a run that lands heavier (the third), and how much heavier. */
const RUN = 3;
const HEAVY = { mult: 1.5, reach: 1.1, stun: 0, push: 18 };

/**
 * 五行 at the moment a move goes (content/wuxing.js): of an element your
 * 靈根 holds, it comes easier (the purer the 靈根, the more so); following
 * from the one before it within a few breaths (相生), stronger — and a run
 * of them stronger still. A move of no element breaks the run.
 */
function wuxingBoost(s, C, k, io) {
  const me = C.me;
  const el = k.el || null;
  const prev = me.chain && C.t - me.chain.t <= CHAIN.secs ? me.chain : null;
  if (!el) {
    me.chain = null;
    return 1;
  }
  const flows = !!prev && SHENG[prev.el] === el;
  const n = flows ? prev.n + 1 : 1;
  me.chain = { el, n, t: C.t };
  const root = s.player.root;
  let m = root?.els?.includes(el) ? ROOT_MULT[root.type] || 1 : 1;
  if (flows) {
    m *= CHAIN.mult[Math.min(CHAIN.mult.length - 1, n)] + SK.passiveStats(s).chain;
    pop(C, s.world.x, s.world.y, n >= 3 ? `${shengWord(prev.el, el)}・${n}連` : shengWord(prev.el, el), 'sheng', 60);
    s.vars.chainBest = Math.max(s.vars.chainBest || 0, n);
    if (!C.told.sheng) {
      C.told.sheng = true;
      io.feed('good', `${shengWord(prev.el, el)}：順著上一招的勢頭出手，威力更強。五行相生，一招接一招，就是連招。`);
    }
  }
  return m;
}

/**
 * The run of 相生 you are on (for the buttons): the element of the last move,
 * how many in a row, and the element that would carry it on — while there is
 * still time to. null: none.
 */
export function chainOf(s) {
  const C = combatOf(s);
  const ch = C.me?.chain;
  if (!ch || C.t - ch.t > CHAIN.secs) return null;
  return { el: ch.el, n: ch.n, next: SHENG[ch.el], left: CHAIN.secs - (C.t - ch.t) };
}

/**
 * You go along a line, fast (a step aside, or a move that carries you: k). Untouchable while you do. (2.1) 瞬移
 * (k.blink): there and gone — no trail, nothing struck on the way, and a breath more of being nowhere.
 */
function startDash(s, C, ux, uy, k = null) {
  const me = C.me;
  const dist = k ? k.range : DASH.dist;
  const time = k?.blink ? 0.12 : k ? Math.max(0.16, dist / 850) : DASH.time;
  me.dash = { ux, uy, t: 0, went: 0, dist, time, k, hit: new Set(), from: [s.world.x, s.world.y] };
  me.inv = k?.blink ? time + 0.2 : k ? time + 0.08 : DASH.inv;
  me.kb = null;
  faceTo(s, me, ux, uy);
  C.fx.push(k?.blink ? { kind: 'blink', x: s.world.x, y: s.world.y, t0: C.t, dur: 0.5 } : { kind: 'dash', x: s.world.x, y: s.world.y, dir: [ux, uy], t0: C.t, dur: 0.35 });
}

/** What a move that carries you strikes on the way: everyone it passes, or (first) the first, thrown back. */
function dashHits(s, C, D, x0, y0, io) {
  const k = D.k;
  const w = s.world;
  for (const b of beastsOf(s, C)) {
    if (!alive(b) || !foe(b) || !present(s, b) || D.hit.has(b.uid)) continue;
    if (segDist(x0, y0, w.x, w.y, b.x, b.y) > k.width / 2 + b.R.body) continue;
    D.hit.add(b.uid);
    hurtBeast(s, C, b, C.me.atk * k.mult * (k.boost || 1), io, { el: k.el || null, of: k.fx });
    if (s.pending || s.dead) return;
    C.fx.push({ kind: k.first ? 'impact' : 'spark', x: b.x, y: b.y, t0: C.t, dur: 0.35, of: k.fx });
    stagger(b, k.stun, k.push ? [D.ux, D.uy, k.push] : null);
    if (k.first) {
      C.me.dash = null;
      return;
    }
  }
}

function shoot(C, sh) {
  sh.t0 = C.t;
  sh.went = 0;
  sh.hit = new Set();
  sh.done = false;
  C.shots.push(sh);
}

function flyShots(s, C, dt, io) {
  if (!C.shots.length) return;
  const w = s.world;
  const list = beastsOf(s, C);
  for (const sh of C.shots) {
    if (sh.done) continue;
    if (sh.seek !== undefined) seek(s, C, sh, dt);
    // 飛劍 on its way back: it turns after you as you move, and is in your hand again
    if (sh.home) {
      const dx = w.x - sh.x;
      const dy = w.y - sh.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 22) {
        sh.done = true;
        continue;
      }
      sh.ux = dx / d;
      sh.uy = dy / d;
      sh.left = sh.went + d;
    }
    const step = Math.min(sh.speed * dt, Math.max(0, sh.left - sh.went));
    const n = Math.max(1, Math.ceil(step / 8));
    const outbound = sh.back && !sh.home;
    for (let k = 0; k < n && !sh.done; k++) {
      sh.x += (sh.ux * step) / n;
      sh.y += (sh.uy * step) / n;
      sh.went += step / n;
      // into rock, a cliff, a wall (a flying sword turns back from it, and flies over it home)
      if (!sh.home && stopsShot(sh.x, sh.y)) {
        if (sh.back) turnBack(sh);
        else {
          burst(s, C, sh, io);
          break;
        }
      }
      if (sh.foe) {
        // theirs: at those at your side as much as at you
        const ally = list.find((a) => a.side === 'ally' && alive(a) && Math.hypot(a.x - sh.x, a.y - sh.y) <= sh.r + a.R.body);
        if (ally && sh.by) {
          hurtAlly(s, C, ally, sh.by, sh.mult, io, sh.move);
          sh.done = true;
          C.fx.push({ kind: 'spark', x: sh.x, y: sh.y, t0: C.t, dur: 0.25, of: sh.kind });
          continue;
        }
        // at you: step out of its way, and it flies on past
        if (sh.missed || !C.on || Math.hypot(w.x - sh.x, w.y - sh.y) > sh.r + PLAYER_R) continue;
        const took = hurtMe(s, C, sh.by, sh.mult, io, [sh.ux, sh.uy, 12], sh.move);
        if (took < 0) sh.missed = true;
        else {
          sh.done = true;
          C.fx.push({ kind: 'spark', x: sh.x, y: sh.y, t0: C.t, dur: 0.25, of: sh.kind });
        }
        if (s.pending || s.dead) return;
        continue;
      }
      // (1.3) 斷天 through a ring of the red brush: the stroke cut in the air
      if (sh.cuts && C.night) cutStrokes(s, C, sh, io);
      for (const b of list) {
        if (sh.done || !alive(b) || !foe(b) || b.def.cloud || !present(s, b) || sh.hit.has(b.uid)) continue;
        if (Math.hypot(b.x - sh.x, b.y - sh.y) > sh.r + b.R.body) continue;
        if (sh.boom) {
          burst(s, C, sh, io);
          break;
        }
        sh.hit.add(b.uid);
        hurtBeast(s, C, b, sh.dmg, io, { kind: sh.hurt || 'phys', by: sh.by || null, el: sh.el || null, blow: sh.blow || 'skill', of: sh.kind });
        if (s.pending || s.dead) return;
        if (sh.burn && alive(b)) b.burn = { left: sh.burnT, tick: 0.5, dps: sh.burn, el: sh.el || null };
        if (sh.stun && alive(b)) stagger(b, sh.stun);
        if (sh.chill && alive(b)) chill(C, b, sh.chill);
        C.fx.push({ kind: 'spark', x: sh.x, y: sh.y, t0: C.t, dur: 0.25, of: sh.kind });
        if (!sh.pierce) sh.done = true;
      }
      if (s.pending || s.dead) return;
    }
    if (!sh.done && sh.went >= sh.left - 0.01) {
      if (sh.boom) burst(s, C, sh, io);
      // (a flying sword at the end of its way out turns for home — even if a wall turned it a moment ago)
      else if (outbound) {
        if (!sh.home) turnBack(sh);
      } else sh.done = true;
    }
    if (s.pending || s.dead) return;
  }
  C.shots = C.shots.filter((x) => !x.done);
}

/** A flame that finds its own way: it turns toward whoever is nearest (each of a handful to a different one, if it can). */
function seek(s, C, sh, dt) {
  if (!sh.tgt || !alive(sh.tgt)) {
    const live = beastsOf(s, C)
      .filter((b) => seen(b) && foe(b) && present(s, b) && Math.hypot(b.x - sh.x, b.y - sh.y) < 380)
      .sort((a, b) => Math.hypot(a.x - sh.x, a.y - sh.y) - Math.hypot(b.x - sh.x, b.y - sh.y));
    sh.tgt = live.length ? live[sh.seek % live.length] : null;
  }
  if (!sh.tgt) return;
  const cur = Math.atan2(sh.uy, sh.ux);
  let da = Math.atan2(sh.tgt.y - sh.y, sh.tgt.x - sh.x) - cur;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;
  const turn = Math.max(-7 * dt, Math.min(7 * dt, da));
  sh.ux = Math.cos(cur + turn);
  sh.uy = Math.sin(cur + turn);
}

/** A shot comes to its end: a fireball bursts over everyone near; anything else just stops. */
function burst(s, C, sh, io) {
  sh.done = true;
  if (!sh.boom) {
    C.fx.push({ kind: 'spark', x: sh.x, y: sh.y, t0: C.t, dur: 0.25, of: sh.kind });
    return;
  }
  C.fx.push({ kind: sh.kind === 'vine' ? 'vines' : 'boom', x: sh.x, y: sh.y, r: sh.radius, t0: C.t, dur: sh.kind === 'vine' ? Math.max(0.8, sh.stun || 0) : 0.6 });
  for (const b of beastsOf(s, C)) {
    if (!alive(b) || !foe(b) || !present(s, b) || Math.hypot(b.x - sh.x, b.y - sh.y) > sh.radius + b.R.body) continue;
    hurtBeast(s, C, b, sh.dmg, io, { kind: sh.hurt || 'fire', el: sh.el || null, of: sh.kind });
    if (s.pending || s.dead) return;
    if (sh.burn && alive(b)) b.burn = { left: sh.burnT, tick: 0.5, dps: sh.burn, el: sh.el || null };
    // 藤縛: held fast where it stands
    if (sh.stun && alive(b)) stagger(b, sh.stun);
  }
}

/** A flying sword at the end of its flight: back it comes, and may strike again on the way. */
function turnBack(sh) {
  sh.home = true;
  sh.hit = new Set();
}

/** 玄冰: it moves (and gathers itself) at this pace a while — a boss shakes it off sooner. */
function chill(C, b, [secs, k]) {
  b.chill = { left: secs * (b.K.boss ? 0.6 : 1), k };
  pop(C, b.x - 10, b.y, '凍', 'status', b.R.tall + 10);
}

// ── commands (from the buttons, keys, taps) ──

/** A word for the feed — not again and again while a button is held down. */
function say(C, kind, text) {
  if (C.t - (C.told[text] ?? -9) < 1.5) return;
  C.told[text] = C.t;
  C.notes.push({ kind, text });
}

function free(s) {
  return !(s.pending || s.dead || s.secl);
}

/** Who a blow or a spell should go for: near the aim, or whoever you are after, or the nearest. */
function pickTarget(s, C, aim = null, range = 320) {
  const w = s.world;
  const live = beastsInWorld(s, 900).filter((b) => seen(b) && foe(b));
  if (aim) {
    let best = null;
    let bd = 90;
    for (const b of live) {
      const d = Math.hypot(b.x - aim[0], b.y - aim[1]);
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
    if (best) return best;
  }
  const cur = targetOf(s, C);
  if (cur && Math.hypot(cur.x - w.x, cur.y - w.y) < range * 1.3) return cur;
  let best = null;
  let bd = range;
  for (const b of live) {
    const d = Math.hypot(b.x - w.x, b.y - w.y);
    if (d < bd) {
      bd = d;
      best = b;
    }
  }
  return best;
}

/**
 * 普攻. With someone near, you go for them (walking up if you must) and keep
 * striking while you hold it, or until you move off; with no one, a swing at
 * the air in front of you. aim: a point of the ground (the mouse), if any.
 */
export function attackCmd(s, aim = null, hold = true) {
  if (!free(s)) return false;
  const C = combatOf(s);
  const me = hero(s, C);
  const w = s.world;
  me.hidden = 0;
  const b = pickTarget(s, C, aim);
  me.hold = hold;
  if (b) {
    me.target = b.uid;
    me.auto = true;
    me.press = 0.5;
    keepStriking(s, C);
    return true;
  }
  if (me.act || me.dash || me.cds.strike > 0) return false;
  let [ux, uy] = me.dir;
  if (aim) {
    const d = Math.hypot(aim[0] - w.x, aim[1] - w.y);
    if (d > 1) [ux, uy] = [(aim[0] - w.x) / d, (aim[1] - w.y) / d];
  }
  startStrike(s, C, ux, uy);
  return true;
}

/** Let go of the attack button: carry on only if you were not steering. */
export function attackRelease(s) {
  const me = combatOf(s).me;
  if (me) me.hold = false;
}

/** A tap on a beast: go for it. */
export function strikeAt(s, uid) {
  if (!free(s)) return false;
  const C = combatOf(s);
  const me = hero(s, C);
  const b = beastsOf(s, C).find((x) => x.uid === uid && seen(x));
  if (!b) return false;
  me.hidden = 0;
  me.target = b.uid;
  me.auto = true;
  me.hold = false;
  me.press = 0.6;
  keepStriking(s, C);
  return true;
}

/** Stop going for anyone (you walked off somewhere). */
export function stopStriking(s) {
  const me = combatOf(s).me;
  if (me) Object.assign(me, { auto: false, hold: false, press: 0, steer: null });
}

/**
 * Where a spell aimed for you goes: at whoever you are after (a little ahead of them, if they are
 * moving — by as long as the move takes to gather and to get there), else straight ahead.
 */
export function autoAim(s, k) {
  const C = combatOf(s);
  const me = hero(s, C);
  const w = s.world;
  const range = k.range || 140;
  const b = pickTarget(s, C, null, range * 1.4);
  if (!b) return [w.x + me.dir[0] * range, w.y + me.dir[1] * range];
  const d = Math.hypot(b.x - w.x, b.y - w.y);
  const lead = ((k.cast || 0) + (k.speed ? d / k.speed : 0)) * 0.8;
  return [b.x + b.vx * lead, b.y + b.vy * lead];
}

/** Cast one of your three. aim: a point of the ground, or null to let it find its mark. */
export function castCmd(s, id, aim = null) {
  if (!free(s)) return false;
  const C = combatOf(s);
  const me = hero(s, C);
  const w = s.world;
  const k = kitOf(s).find((x) => x.id === id);
  if (!k) return false;
  if (k.locked) {
    say(C, 'sys', `${k.name}：${k.locked}`);
    return false;
  }
  if (me.dash || (me.cds[id] || 0) > 0) return false;
  if (me.mp < k.mp) {
    say(C, 'bad', '靈力不足。');
    return false;
  }
  if (me.act?.kind === 'cast' && !me.act.done) return false;
  const pt = aim || autoAim(s, k);
  let [ux, uy] = me.dir;
  const dx = pt[0] - w.x;
  const dy = pt[1] - w.y;
  const d = Math.hypot(dx, dy);
  if (d > 1) [ux, uy] = [dx / d, dy / d];
  const reach = Math.min(d, k.range || 0);
  if (aim || k.aim !== 'self') {
    const t = pickTarget(s, C, pt, k.range || 300);
    if (t) me.target = t.uid;
  }
  me.mp -= k.mp;
  me.cds[id] = k.cd;
  me.hidden = 0;
  faceTo(s, me, ux, uy);
  me.act = { kind: 'cast', id, k, t: 0, at: k.cast, dur: k.cast + 0.16, ux, uy, pt: [w.x + ux * reach, w.y + uy * reach], done: false };
  return true;
}

// ── 符 in a fight ──

/** The 符 you would burn in a fight: the one you carry at hand (隨身), else the first you have. */
export function talismanOf(s) {
  const items = s.player.items;
  const ready = s.player.ready;
  if (ready && TALISMANS[ready]?.fight && items[ready] > 0) return ready;
  return Object.keys(TALISMANS).find((id) => TALISMANS[id].fight && items[id] > 0) || null;
}

/** Burn a 符 in a fight: it goes off like a move of its own (no 靈力; the 符 is gone). */
export function talismanCmd(s, aim = null) {
  if (!free(s)) return false;
  const C = combatOf(s);
  const me = hero(s, C);
  const w = s.world;
  const id = talismanOf(s);
  if (!id || me.dash || (me.cds.talisman || 0) > 0 || (me.act?.kind === 'cast' && !me.act.done)) return false;
  const k = { ...TALISMANS[id].fight, id, mp: 0 };
  const pt = aim || autoAim(s, k);
  let [ux, uy] = me.dir;
  const dx = pt[0] - w.x;
  const dy = pt[1] - w.y;
  const d = Math.hypot(dx, dy);
  if (d > 1) [ux, uy] = [dx / d, dy / d];
  const reach = Math.min(d, k.range || 0);
  addItem(s, id, -1, newReport());
  me.cds.talisman = TALISMAN_CD;
  me.hidden = 0;
  faceTo(s, me, ux, uy);
  me.act = { kind: 'cast', id, k, t: 0, at: k.cast, dur: k.cast + 0.16, ux, uy, pt: [w.x + ux * reach, w.y + uy * reach], done: false };
  say(C, 'sys', `你燒了一張${ITEMS[id].name}。`);
  return true;
}

/** Seconds between one 符 and the next. */
export const TALISMAN_CD = 3;

// ── 術 and 符 out in the world (world/arts.js) ──

/** Something a 符 or a 術 gives you for a while (seconds): swift, hidden, exorcise. */
export function bless(s, kind, secs) {
  const me = hero(s);
  me[kind] = Math.max(me[kind] || 0, secs);
}

/** 回春 out in the world: blood back over a few breaths, and the venom gone. */
export function mendSelf(s, share = 0.3, secs = 3) {
  const C = combatOf(s);
  const me = hero(s, C);
  me.regen = { left: secs, hps: (me.cap * share) / secs };
  if (me.poison) me.poison = null;
  C.fx.push({ kind: 'mend', x: s.world.x, y: s.world.y, t0: C.t, dur: 0.6 });
}

/** 神識 passes over whatever lies hidden within r: it shows for a while. Returns their names. */
export function senseBeasts(s, r) {
  const C = combatOf(s);
  const w = s.world;
  const out = [];
  for (const b of beastsOf(s, C)) {
    if (b.state !== 'hide' || !present(s, b) || Math.hypot(b.x - w.x, b.y - w.y) > r) continue;
    b.sensedT = C.t + 15;
    out.push(b.name);
  }
  C.fx.push({ kind: 'sense', x: w.x, y: w.y, r, t0: C.t, dur: 1.1 });
  return out;
}

/** Is it showing to your 神識 just now (one lying hidden)? */
export function sensed(s, b) {
  return b.sensedT > combatOf(s).t;
}

/**
 * (2.1) The 神通 in its 格 (G, or its button): 瞬移 (in a fight or out of one: the way you are steering, else the way
 * you face), or 法相 (only in a fight). Returns whether it went off.
 */
export function shenCmd(s, dir = null) {
  if (!free(s)) return false;
  const id = shenOf(s);
  if (!id) return false;
  const C = combatOf(s);
  const me = hero(s, C);
  if (id === 'shunyi') return blinkCmd(s, dir);
  if (!C.on) {
    say(C, 'sys', '法相要在鬥法的時候才顯得出來。');
    return false;
  }
  const K = SHENTONG[id];
  if ((me.cds.shen || 0) > 0 || me.faxiang) return false;
  if (me.mp < K.mp) {
    say(C, 'bad', '靈力不足。');
    return false;
  }
  me.mp -= K.mp;
  me.cds.shen = K.cd;
  me.faxiang = { left: K.last };
  me.kb = null;
  C.fx.push({ kind: 'faxiang', x: s.world.x, y: s.world.y, t0: C.t, dur: 0.9 });
  say(C, 'good', '法相天地——你身後立起一尊金色的法相！');
  s.vars.shenUsed = (s.vars.shenUsed || 0) + 1;
  return true;
}

/** (2.1) 瞬移: two hundred and forty paces in a breath, the way you are steering (else the way you face). In a fight or out of one. */
export function blinkCmd(s, dir = null) {
  if (!free(s)) return false;
  const C = combatOf(s);
  const me = hero(s, C);
  const K = SHENTONG.shunyi;
  if (!knowsShen(s, 'shunyi') || s.world?.fly || s.world?.swim || me.dash || (me.cds.shen || 0) > 0) return false;
  if (me.mp < K.mp) {
    say(C, 'bad', '靈力不足。');
    return false;
  }
  let [ux, uy] = dir && (dir[0] || dir[1]) ? dir : me.dir;
  const n = Math.hypot(ux, uy) || 1;
  ux /= n;
  uy /= n;
  me.mp -= K.mp;
  me.cds.shen = K.cd;
  // (held fast: nothing holds a 元嬰 that is not there)
  if (me.held) me.held = null;
  if (me.act && !me.act.done) me.act = null;
  Object.assign(me, { auto: false, hold: false, press: 0, steer: null });
  startDash(s, C, ux, uy, { range: K.range, blink: true });
  s.vars.shenUsed = (s.vars.shenUsed || 0) + 1;
  return true;
}

/** (2.1) 法相: how long it takes to go once the fight is over (seconds; as long as it is drawn fading out). */
export const FAXIANG_FADE = 1.2;

/** (2.1) 法相: how long it has left to stand behind you (seconds; 0: none). */
export function faxiangLeft(s) {
  return combatOf(s).me?.faxiang?.left || 0;
}

/** Step aside: a quick dash (where you are steering, else where you face), untouchable while it lasts. */
export function dashCmd(s, dir = null) {
  if (!free(s)) return false;
  const C = combatOf(s);
  const me = hero(s, C);
  if (me.dash || (me.cds.dash || 0) > 0) return false;
  // ((3.0) numb — 雷澤's: your legs do not answer)
  if (me.numb > 0) {
    if (C.t - (me.numbT ?? -9) > 1) {
      me.numbT = C.t;
      pop(C, s.world.x, s.world.y, '麻', 'status', 52);
    }
    return false;
  }
  let [ux, uy] = dir && (dir[0] || dir[1]) ? dir : me.dir;
  const n = Math.hypot(ux, uy) || 1;
  ux /= n;
  uy /= n;
  me.cds.dash = dashCd(s);
  // held fast: a step aside breaks free (and it is slow to come at you again)
  if (me.held) {
    const H = me.held.by;
    if (H.state === 'recover') H.rec = Math.min(H.rec, H.st + 0.5);
    me.held = null;
    say(C, 'good', '你掙脫了！');
  }
  // a dash cuts off what you were only starting
  if (me.act && !me.act.done) me.act = null;
  Object.assign(me, { auto: false, hold: false, press: 0, steer: null });
  startDash(s, C, ux, uy);
  return true;
}

/** The pill you would take now: poisoned, the one that clears it (if you have it); else the strongest you have. */
export function pillOf(s) {
  const items = s.player.items;
  if (combatOf(s).me?.poison && items.detox_pill > 0) return 'detox_pill';
  return Object.keys(PILLS).find((id) => items[id] > 0) || null;
}

/** Swallow a pill: it is used up, and your blood comes back at once (and the poison goes, if it clears it). */
export function pillCmd(s) {
  if (!free(s)) return false;
  const C = combatOf(s);
  const me = hero(s, C);
  const id = pillOf(s);
  if (!id || (me.cds.pill || 0) > 0) return false;
  const P = PILLS[id];
  // nothing for it to mend
  if (me.hp >= me.cap && !(P.cure && me.poison)) return false;
  addItem(s, id, -1, newReport());
  me.cds.pill = PILL_CD;
  const w = s.world;
  const back = Math.min(me.cap - me.hp, Math.round(me.cap * P.heal));
  me.hp += back;
  if (back > 0) pop(C, w.x, w.y, String(back), 'heal', 52);
  if (P.cure && me.poison) {
    me.poison = null;
    pop(C, w.x - 12, w.y, '解毒', 'status', 64);
  }
  C.fx.push({ kind: 'mend', x: w.x, y: w.y, t0: C.t, dur: 0.6 });
  return true;
}

/** What you are aiming, for the picture (the UI sets it while you drag a button or move the mouse). */
export function setPreview(s, p) {
  combatOf(s).preview = p;
}

// ── 戰鬥試煉: the system conjures a beast for you to practise on ──

/**
 * A phantom demon wolf, as strong as you, a little way off. It cannot hurt you
 * for real, and leaves nothing behind; the system lends you its three moves
 * (and 靈力, if you have none yet) for as long as it lasts.
 */
export function startTrial(s) {
  if (!free(s)) return false;
  const C = combatOf(s);
  if (C.on || C.trial) return false;
  const w = s.world;
  const me = hero(s, C);
  const spot = openGround(s, me, 190);
  if (!spot) {
    C.notes.push({ kind: 'sys', text: '這裡太窄，施展不開。換個空曠的地方吧。' });
    return false;
  }
  C.trial = { lend: 30 };
  hero(s, C);
  me.hp = me.cap;
  me.mp = me.maxMp;
  me.cds = {};
  Object.assign(me, { poison: null, regen: null, ward: null });
  const def = { id: `trial_${++C.uid}`, kind: 'demon_wolf', name: '幻影妖狼', x: spot[0], y: spot[1], r: 100, power: Math.max(4, Math.round(me.P)), tier: s.player.realm, phantom: true, rt: { lose: 560 } };
  const b = spawn(s, def);
  b.state = 'notice';
  look(b, w.x - b.x, w.y - b.y);
  beastsOf(s, C).push(b);
  C.notes.push({ kind: 'sys', text: '叮——戰鬥試煉。系統在你面前幻化出一頭妖狼。' });
  if (!s.player.realm) C.notes.push({ kind: 'sys', text: '系統暫借你三十點靈力，和三門法術。' });
  return true;
}

/** Open ground this far off, with nothing between it and you (the way you face first; or that way: a0), or null. */
export function openGround(s, me, dist, a0 = Math.atan2(me.dir[1], me.dir[0])) {
  const w = s.world;
  for (let k = 0; k < 16; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8);
    const x = w.x + Math.cos(a) * dist;
    const y = w.y + Math.sin(a) * dist;
    let clear = isReachable(x, y) && !collides(s, x, y, 16);
    for (let r = 14; clear && r < dist; r += 14) if (collides(s, w.x + Math.cos(a) * r, w.y + Math.sin(a) * r, 12)) clear = false;
    if (clear) return [x, y];
  }
  return null;
}

// ── 劫 (0.26): 結嬰's 心魔劫 and 化神's 雷劫 (core/jie.js) ──

/**
 * What your 心魔 says: that you were meant to die at the foot of the cliff, then what this life of yours
 * has given it to say (those you let down, those you did not come back for), and last what it says to
 * anyone it is the 心魔 of.
 */
export function demonWords(s) {
  const f = s.flags;
  const n = s.npcs || {};
  const lines = [];
  if (f.fox_betrayed) lines.push('心魔：「胡三娘信過你。你還記得她最後看你的那一眼嗎？」');
  if (n.song_he && !n.song_he.alive && !f.songhe_saved) lines.push('心魔：「清虛觀那盞油燈滅的時候，你在哪裡？」');
  if (n.wang_er && !n.wang_er.alive) lines.push('心魔：「王二到死都望著門口。他等的是你。」');
  if ((n.lin_chen?.favor ?? 0) <= -30) lines.push('心魔：「林塵說他不恨你。你信嗎？」');
  if (f.su_rival_end) lines.push('心魔：「蘇清瑤說得對。你搶來的東西，從來就不是你的。」');
  const kills = Object.values(s.vars?.kills || {}).reduce((a, k) => a + k, 0);
  if (kills >= 150) lines.push(`心魔：「${kills} 條命。你以為命簿上沒有你，就沒有人記得？」`);
  lines.push('心魔：「你不是主角。你從來都不是。」', '心魔：「沒有人在等你。命簿上，連你的名字都沒有。」');
  // (2.1) your page: what you took of what it wrote you, and who did not live through the night — first of all
  lines.unshift(...pageWords(s));
  return { cry: '心魔：「你本來就該死在崖底。」', at: lines[0], last: lines[1] };
}

/**
 * (2.1) The 心魔's lines from your page (docs/2.1命中注定做法.md 四): the strokes you followed, the voice, a body taken.
 * (2.3) Your page washed out at 歸墟's bottom (or your own line on it): what the book wrote you, it has no more to say.
 */
function pageWords(s) {
  const f = s.flags;
  const v = s.vars || {};
  const out = [];
  if (f.duoshe_done) out.push(`心魔：「你現在這張臉，是${v.duoshe?.name || '誰'}的。你照過鏡子嗎？」`);
  const dead = Object.entries(v.night?.fates || {}).filter(([, F]) => F?.fate === 'dead').map(([id, F]) => (id.startsWith('helper:') ? s.npcs?.[id.slice(7)]?.name || F.who : s.npcs?.[id]?.name)).filter(Boolean);
  if (pageClosed(s)) {
    if (dead.length) out.push(`心魔：「血月那一夜，${dead[0]}沒有熬過去。那時候你在哪裡？」`);
    return out;
  }
  if (f.match_won) out.push('心魔：「三年之約，是你自己打贏的嗎？」');
  if (f.contest_won) out.push('心魔：「大比的時候，他們一個一個剛好失手。你真的不知道為什麼？」');
  if (v.page?.lines?.some((L) => L.id === 'manual' && L.how === 'follow')) out.push('心魔：「那個老修士剛好死在你面前，剛好把功法給了你。你連他叫什麼都沒問。」');
  if (v.page?.lines?.some((L) => L.id === 'secret' && L.how === 'follow')) out.push('心魔：「那塊玉是你找到的，還是有人擺在那裡等你？」');
  if (v.voice?.took?.length) out.push(`心魔：「那個聲音給的，你收下了${v.voice.took.length > 1 ? `${'一二三'[v.voice.took.length - 1]}樣` : ''}。你跟林塵，又有什麼不一樣？」`);
  if (dead.length) out.push(`心魔：「血月那一夜，${dead[0]}沒有熬過去。那時候你在哪裡？」`);
  return out;
}

/** How much stronger than you your 心魔 is (as 戰力: by simulation, one who only stands and strikes loses to it, one who fights well wins). */
export const XINMO_EDGE = 2.5;
/** (2.1) With the 命簿's help at the gate of 元嬰 (「結嬰，天降異象。」), the 心魔 is a fifth weaker. */
export const YING_FATE = 0.8;
/** (2.3) Your page washed out at 歸墟's bottom before the gate (or your own line on it): the 心魔 a little weaker too. */
export const WASHED_XINMO = 0.85;

/** The 劫 begins where you stand: the 心魔 a little way off (as strong as you are, and then some), or the 劫雲 over you. */
function beginJie(s, C, io) {
  const kind = s.jie.kind;
  const w = s.world;
  const me = hero(s, C);
  C.jie = { kind };
  // (under way: for the 雷劫, the sky turns to storm — world/weather.js)
  s.jie.on = true;
  Object.assign(me, { poison: null, held: null });
  const power = Math.max(4, Math.round(me.P));
  let b;
  if (kind === 'xinmo') {
    const spot = openGround(s, me, 170) || openGround(s, me, 100) || [w.x + 90, w.y];
    const say = demonWords(s);
    const phases = [
      { at: 0.5, moves: ['blink', 'xinmo_shades', 'slash', 'bloodfan'], line: say.at },
      { at: 0.25, enrage: true, line: say.last },
    ];
    // (it knows every move you know before you make it: as strong as you, and then some)
    b = spawn(s, { id: `jie_${++C.uid}`, kind: 'xinmo', name: '心魔', title: '心魔劫', x: spot[0], y: spot[1], r: 100, power: Math.round(power * XINMO_EDGE * (s.flags.ying_fate ? YING_FATE : 1) * (pageClosed(s) ? WASHED_XINMO : 1)), tier: s.player.realm, phantom: true, rt: { cry: say.cry, phases } });
    b.weaponSet = weaponLook(s);
  } else {
    const a = Math.atan2(me.dir[1], me.dir[0]);
    // (3.2) as thick, and as many 重, as it is over this ground (thunder.js)
    const over = cloudOn(s);
    b = spawn(s, {
      id: `jie_${++C.uid}`, kind: 'jieyun', name: '劫雲', title: '雷劫', x: w.x - Math.cos(a) * 420, y: w.y - Math.sin(a) * 420, r: 50, power, tier: s.player.realm,
      phantom: true, cloud: over.cloud, rt: over.rt,
    });
    b.ground = over.ground;
    Object.assign(C.jie, { roofs: new Set(), line: over.line });
    // (2.1) ink enough on your page (墨 6): the sky can read your name now, and the thunder comes for where you stand
    b.found = findsYou(s);
  }
  C.jie.foe = b;
  look(b, w.x - b.x, w.y - b.y);
  beastsOf(s, C).push(b);
  arm(s, C, b);
  Object.assign(b, { state: 'chase', st: 0, aggro: true, lostT: 0 });
  engage(s, C, b, io, kind === 'xinmo' ? b.R.cry : C.jie.line);
  if (b.found) io.feed('bad', '劫雲裡像是睜開了一隻眼睛。它不再往四下亂劈——它看得見你了。');
  if (kind === 'leijie') yanBegins(s, C, io);
}

/** (2.1) The ink on your page at which the 劫雲 can find you (leijie.js), and how close about you its thunder comes then. */
export { INK_FOUND };
const FOUND_SPREAD = 0.45;

/** The 劫 is over: what is left of it goes, and you come into the realm — or what failing costs, you pay. */
function endJie(s, C, io, how) {
  const { kind, roofs, yan } = C.jie;
  C.jie = null;
  C.cage = null;
  for (const b of beastsOf(s, C)) if (b.phantom && b.state !== 'dead') {
    // ((3.2) whoever sat there sits there still, while it is told: yanfight.js yanLeaves)
    if (b.def.flesh && b.state === 'sit' && how === 'won') continue;
    b.state = 'vanish';
    b.st = 0;
  }
  C.shots = [];
  C.pools = [];
  C.bursts = [];
  const report = newReport();
  jieOver(s, how === 'won' ? 'won' : 'lost', report, kind, { roofs: roofs?.size || 0, came: !!yan?.came });
  if (s.dead) return;
  const me = hero(s, C);
  Object.assign(me, { shield: 0, shieldT: 0, poison: null, regen: null, ward: null });
  if (how === 'won') {
    me.hp = me.cap;
    me.mp = me.maxMp;
  } else me.hp = Math.max(1, Math.min(me.hp, Math.round(me.cap * 0.25)));
}

// ── (1.3) the night of the blood moon (world/night.js; content/events/bloodnight.js) ──

/** How far from the middle of the field you may go before you have left it (the night goes on without you). */
const FIELD_R = 900;
/** Seconds out past the field's edge before it counts as leaving it. */
const FIELD_GRACE = 4;
/** Seconds between the packs that come down out of the hills, by watch; and how many come in each. */
const WAVE_EVERY = [null, 20, 16, 13];
const WAVE_SIZE = [null, 2, 3, 3];
/** A wave waits while more than this many of the last are still on the field. */
const WAVE_ROOM = 2;
/** What comes down on each place: the beasts of its own hills, red-eyed (青石山's wolves and snakes, the 妖狼 of the wilds). */
const NIGHT_KINDS = {
  qingshi: ['wolf', 'demon_wolf', 'snake'], qingxu: ['wolf', 'snake', 'wolf'], fox: ['demon_wolf', 'snake', 'wolf'],
  luoxia: ['demon_wolf', 'wolf'], ferry: ['wolf', 'snake', 'demon_wolf'],
};
/** No more of the night's beasts on the field at once than this (朱墨傀 counted). */
const NIGHT_MAX = 6;
/** Red-eyed, they do not lose you, nor go home. */
const NIGHT_RT = { lose: 99999, loseT: 99, leash: 99999, sight: 1200 };
/** A stroke come down on the page: what the chance is that something crawls up out of the ink (no more than two of them about at once). */
const KUI_CHANCE = 0.5;
const KUI_MAX = 2;
/** A stroke come down on one at your side: this much of their blood (they are in the book). */
const ALLY_INK = 0.45;
/**
 * (2.2) What each night of the brush (world/night.js tonight) is like on the field: what comes down on each place,
 * and by watch how often and how many; the book over the field; what is said as a watch opens, as each pack comes
 * down, as the page turns.
 */
const FIELD = {
  blood: {
    kinds: (s, place) => NIGHT_KINDS[place] || NIGHT_KINDS.qingshi,
    waveEvery: WAVE_EVERY,
    waveSize: WAVE_SIZE,
    pack: () => '紅眼的獸',
    book: '天上的書',
    open: (T, phase) => (phase === 1 ? '天上的書攤開了。月亮紅得像血——山裡的東西，紅著眼睛下來了！' : `${T.watchName[phase]}。天上的書又翻開了一頁。`),
    wave: (k) => (k === 1 ? '山坡上一雙一雙紅色的眼睛亮了起來——狼群衝下來了！' : '又一群紅了眼的東西，從黑暗裡撲了出來！'),
    turned: (T, phase) => `${T.watchName[phase]}過去了。天上的書，翻過了一頁。`,
  },
  // (2.2) 海上的血月 over 望潮城: with the city, 欽天監's 星衛 and the ink off the ring come at you, and as the watch
  // runs out the great 朱墨傀 gathers on the ring (the knot: bring it down and the ring breaks); drawing the ring for
  // 欽天監, it is the city's 散修 who come
  sea: {
    kinds: (s) => (s.vars.seaPath === 'court' ? ['swordsman', 'cultivator', 'swordsman'] : ['xingwei', 'xingwei', 'zhumo_kui']),
    waveEvery: [null, 18],
    waveSize: [null, 3],
    pack: (s) => (s.vars.seaPath === 'court' ? '城裡的散修' : '欽天監的人'),
    book: '朱墨的圈',
    open: (T, phase, s) =>
      s.vars.seaPath === 'court'
        ? '星官把筆遞到你手裡。城外的海面上，那道紅線亮了起來，一點一點地往兩頭爬——'
        : '城外的海面上，一道紅線亮了起來，一點一點地往兩頭爬。屋頂上，星官們舉起了筆——',
    wave: (k, s) =>
      s.vars.seaPath === 'court'
        ? (k === 1 ? '巷子裡衝出來幾個散修，刀都出了鞘：「欽天監的狗！」' : '又有散修從屋頂上跳了下來！')
        : (k === 1 ? '屋頂上落下來幾道人影，劍上亮著星光——欽天監的星衛！' : '又一隊星衛，從圈上走了下來！'),
    turned: (T, phase, s) => (nightOf(s)?.knotDown ? '一更過去了。圈上缺了一角，再也合不攏。' : '一更過去了。朱墨的圈，合上了。'),
    knot: (s) => s.vars.seaPath === 'city',
  },
};
/** Tonight's, on the field. */
const fieldNow = (s) => FIELD[tonight(s).id] || FIELD.blood;

/**
 * A watch begins: the book is open over the field (a sky you cannot strike, as the 劫雲 is; its blood is the
 * time left in the watch), and the first of what comes down out of the hills is on its way.
 */
function beginNight(s, C, io) {
  const T = tonight(s);
  const FD = fieldNow(s);
  const n = nightOf(s);
  const F = fieldOf(s);
  const me = hero(s, C);
  const phase = n.phase;
  watchBegins(s);
  C.night = {
    // (its own dice: a life's seed may be any 32 bits — kept positive, or the dice come up negative)
    phase, next: C.t + 2.5, waves: 0, ending: false, fled: false, seed: (((s.seed >>> 0) * 31 + phase * 977 + 7) % 2147483647) || 1,
    strokes: [], nextStroke: C.t + STROKE_FIRST, warn: (s.sys?.lv || 0) >= 6,
  };
  Object.assign(me, { poison: null, held: null });
  const book = spawn(s, { id: `night_${++C.uid}`, kind: 'mingbu', name: `${T.watchName[phase]}・${FD.book}`, title: T.watchName[phase], x: F.at[0], y: F.at[1] - 60, r: 40, power: Math.max(4, Math.round(me.P)), tier: s.player.realm, phantom: true, cloud: WATCH_SECONDS, fixed: true, night: phase });
  beastsOf(s, C).push(book);
  arm(s, C, book);
  Object.assign(book, { state: 'chase', st: 0, aggro: true, lostT: 0 });
  engage(s, C, book, io, FD.open(T, phase, s));
  // those who said they would be there, at your side
  const helpers = helpersAt(s, n.place);
  if (helpers.length) {
    const who = helpers.map((h) => {
      const p = typeof h.who === 'string' ? s.npcs?.[h.who] : null;
      return p ? { name: p.met ? p.name : p.title, rank: npcRealm(p), tier: p.realm, npcId: p.id } : h.who;
    });
    const w = s.world;
    const adef = {
      id: `night_allies_${++C.uid}`, side: 'ally', kinds: helpers.map((h) => h.kind), who, n: helpers.length, title: '並肩的人', x: w.x, y: w.y, r: 110,
      power: Math.max(8, Math.round(me.P * 0.75)), phantom: true, nightAlly: true,
    };
    const made = helpers.map((h, k) => Object.assign(spawn(s, adef, k), { helper: h.id }));
    for (const a of made) {
      if (collides(s, a.x, a.y, 12)) [a.x, a.y] = nearestOpen(s, a.x, a.y, 6) || [w.x, w.y];
      beastsOf(s, C).push(a);
      arm(s, C, a);
      Object.assign(a, { state: 'chase', st: 0, aggro: true });
    }
    if (phase === 1) io.feed('good', `${[...new Set(made.map((a) => a.name))].join('、')}在你身邊。`);
  }
}

/** The night's beasts on the field now (the red-eyed, and what crawled up out of the ink). */
function nightFoes(s, C) {
  return beastsOf(s, C).filter((b) => b.def.nightPack && alive(b) && b.state !== 'vanish').length;
}

/** A watch goes on: packs out of the hills, and whether you are still on the field. */
function nightTick(s, C, dt, io) {
  const FD = fieldNow(s);
  const N = C.night;
  const n = nightOf(s);
  const F = fieldOf(s);
  const w = s.world;
  const me = hero(s, C);
  if (!n || N.ending) return;
  // dawn came in the middle of it (a watch begun late): the book closes
  if (pastNight(s)) {
    N.dawn = true;
    closeWatch(s, C);
    return;
  }
  const book = beastsOf(s, C).find((b) => b.def.night && b.def.night === N.phase);
  // you left the field (a few seconds out past its edge: a chase that carried you over it is not leaving): the
  // night goes on without you
  if (Math.hypot(w.x - F.at[0], w.y - F.at[1]) > FIELD_R) {
    if (!N.out) io.feed('bad', `再往外走，就離開${F.name}了。`);
    N.out = (N.out || 0) + dt;
    if (N.out >= FIELD_GRACE) {
      N.fled = true;
      leftAt(s, C, N);
      closeWatch(s, C);
      io.feed('bad', '你離開了戰場。身後，天上的筆一筆一筆落下去，沒有人擋。');
      return;
    }
  } else N.out = 0;
  // the book has turned its page: what is still out there goes back up into the hills
  if (!book || !alive(book)) {
    closeWatch(s, C);
    return;
  }
  strokeTick(s, C, N, n, book, io);
  if (s.pending || s.dead || N.ending) return;
  // (2.2) the ring, half drawn: as the watch runs out, the great 朱墨傀 gathers on it
  if (FD.knot?.(s) && !N.knot && book.maxHp && book.hp / book.maxHp <= RING_KNOT_AT) knotRises(s, C, N, io);
  // one wave after another: the next comes down when its time is up, and only once most of the last are down
  const left = nightFoes(s, C);
  if (C.t < N.next || left > WAVE_ROOM) return;
  N.next = C.t + FD.waveEvery[N.phase];
  const kinds = FD.kinds(s, n.place);
  const size = Math.min(FD.waveSize[N.phase], NIGHT_MAX - left);
  if (size <= 0) return;
  N.waves += 1;
  N.seed = (N.seed * 16807) % 2147483647;
  const a = (N.seed / 2147483647) * Math.PI * 2;
  let at = null;
  for (let k = 0; k < 12 && !at; k++) {
    const r = 380 + k * 10;
    const x = F.at[0] + Math.cos(a + k * 0.5) * r;
    const y = F.at[1] + Math.sin(a + k * 0.5) * r;
    if (isReachable(x, y) && !collides(s, x, y, 16)) at = [x, y];
  }
  if (!at) return;
  const off = N.waves % kinds.length;
  const def = {
    id: `nightpack_${++C.uid}`, kinds: Array.from({ length: size }, (_, k) => kinds[(k + off) % kinds.length]), n: size, title: FD.pack(s), x: at[0], y: at[1], r: 90,
    power: Math.max(8, Math.round(me.P * (0.45 + 0.08 * (N.phase - 1)))), phantom: true, nightPack: true, rt: NIGHT_RT,
  };
  const pack = Array.from({ length: size }, (_, k) => spawn(s, def, k));
  for (const b of pack) beastsOf(s, C).push(b);
  for (const b of pack) {
    arm(s, C, b);
    // red-eyed (the blood moon makes them bite harder already: world/combat.js arm)
    Object.assign(b, { state: 'chase', st: 0, aggro: true, lostT: 0, redEyes: true });
  }
  engage(s, C, pack[0], io, FD.wave(N.waves, s));
}

/** (2.2) The great 朱墨傀 the ring gathers into, at the city's east corner (bring it down, and the ring breaks). */
function knotRises(s, C, N, io) {
  const me = hero(s, C);
  N.knot = true;
  const [x, y] = nearestOpen(s, RING_CORNER[0], RING_CORNER[1], 6) || RING_CORNER;
  const def = { id: `zhumo_big_${++C.uid}`, kind: 'zhumo_big', n: 1, x, y, r: 50, power: Math.max(10, Math.round(me.P * 0.8)), phantom: true, nightPack: true, knot: true, rt: NIGHT_RT };
  const b = spawn(s, def, 0);
  beastsOf(s, C).push(b);
  arm(s, C, b);
  Object.assign(b, { state: 'chase', st: 0, aggro: true, lostT: 0, pause: 1.2 });
  C.foes.add(b.uid);
  C.fx.push({ kind: 'zhumo', x, y, r: 60, t0: C.t, dur: 10 });
  io.feed('bad', '城東那一角，畫到一半的圈上，朱墨一層一層堆了起來——堆成了一個比屋子還高的東西！');
}

/** The watch is over (the page turned, or you left the field): all of it that is the night's goes. */
function closeWatch(s, C) {
  C.night.ending = true;
  // (the page turned: what was gathering on it is gone)
  C.night.strokes = [];
  for (const b of beastsOf(s, C)) {
    if (!b.phantom || (!b.def.night && !b.def.nightPack && !b.def.nightAlly) || b.state === 'dead' || b.state === 'vanished') continue;
    // (one at your side who went down: hurt, and not in the next watch)
    if (b.def.nightAlly && b.state === 'down' && nightOf(s)) (nightOf(s).down ||= {})[b.helper] = true;
    Object.assign(b, { state: 'vanish', st: 0, aggro: false, moving: false, move: null, token: false });
    untarget(C, b);
  }
  C.shots = [];
  C.pools = [];
}

/** The watch is done with: the card between watches (or dawn), or — you left — the night without you. */
function endNight(s, C, io) {
  const N = C.night;
  C.night = null;
  const me = hero(s, C);
  Object.assign(me, { shield: 0, shieldT: 0, poison: null, ward: null });
  const n = nightOf(s);
  if (!n) return;
  const T = tonight(s);
  if (N.fled) {
    n.fled = true;
    startEvent(s, T.cards.fled);
    return;
  }
  n.held[N.phase] = true;
  startEvent(s, N.dawn || N.phase >= T.watches ? T.cards.dawn : T.cards.watch);
}

// ── 朱筆: where it comes down, standing in its way, the ink, the stroke cut in the air ──

/** How long a ring reddens before the stroke falls, and how much sooner the system's 朱筆預警 shows it (how often they come: tonight's strokeEvery, by the place's density — world/night.js). */
const STROKE_WIND = 2;
const STROKE_WARN = 0.6;
const STROKE_R = 44;
/** The ink full, the book has begun to write you: a stroke you stand in finds a word now — yours. This much of your blood. */
const INK_HURT = 0.3;
/** (白鶴渡) How many of the strokes the old one under the river swallows as they come over the water. */
const EATEN = 0.5;

/** The brush: a ring reddening on a mark, then the stroke; stood in, it finds no word and is gone (at the cost of ink). */
function strokeTick(s, C, N, n, book, io) {
  const T = tonight(s);
  const marks = T.marks[n.place] || [];
  if (!marks.length) return;
  if (C.t >= N.nextStroke) {
    N.seed = (N.seed * 16807) % 2147483647;
    const r1 = N.seed / 2147483647;
    N.seed = (N.seed * 16807) % 2147483647;
    const r2 = N.seed / 2147483647;
    // (not on a mark that is reddening already)
    const free = marks.filter((m) => !N.strokes.some((k) => k.mark === m.id));
    const pool = free.length ? free : marks;
    const m = pool[Math.min(pool.length - 1, Math.floor(r1 * pool.length))];
    const wind = STROKE_WIND + (N.warn ? STROKE_WARN : 0);
    // (2.2) a night whose brush can find you (墨到 6): every other stroke comes down where you stand
    if (T.findsYou?.(s) && (N.made = (N.made || 0) + 1) % 2 === 0) {
      N.strokes.push({ id: ++C.uid, mark: 'you', name: '你', x: s.world.x, y: s.world.y, r: STROKE_R, t0: C.t, at: C.t + wind, wind, done: false });
    } else N.strokes.push({ id: ++C.uid, mark: m.id, name: m.name, x: m.at[0], y: m.at[1], r: STROKE_R, t0: C.t, at: C.t + wind, wind, done: false });
    N.nextStroke = C.t + (T.strokeEvery[N.phase] / (T.density[n.place] || 1)) * (0.75 + 0.5 * r2);
  }
  for (const k of N.strokes) {
    if (k.done || C.t < k.at) continue;
    k.done = true;
    strokeFalls(s, C, n, k, book, io);
    if (s.pending || s.dead) return;
  }
  N.strokes = N.strokes.filter((k) => !k.done);
}

/** A stroke comes down: over the river, the old one under it may swallow it first; on you, standing in its way; else on the page. */
function strokeFalls(s, C, n, k, book, io) {
  const w = s.world;
  const me = hero(s, C);
  // (2.2) come down where you stood (this night's brush can find you): still in it, it finds your word; out of it, nothing
  if (k.mark === 'you') {
    if (!w.fly && Math.hypot(w.x - k.x, w.y - k.y) <= k.r + PLAYER_R * 0.5) {
      C.fx.push({ kind: 'zhubi', x: k.x, y: k.y, r: k.r, t0: C.t, dur: 0.8, held: true, onMe: true });
      io.feed('bad', '朱筆落在你身上——這一夜的筆，找得到你的字。');
      hurtMe(s, C, book, (me.cap * INK_HURT) / Math.max(1, book.dmg), io, null);
    } else {
      C.fx.push({ kind: 'zhubi', x: k.x, y: k.y, r: k.r, t0: C.t, dur: 0.7 });
      io.feed('good', '朱筆落在你剛才站的地方，落了個空。');
    }
    return;
  }
  // (狐仙廟) 胡三娘's hill: half of what comes down on it turned aside
  if (n.place === 'fox' && hillHolds(s)) {
    const N = C.night;
    N.seed = (N.seed * 16807) % 2147483647;
    if (N.seed / 2147483647 < 0.5) {
      n.turned = (n.turned || 0) + 1;
      C.fx.push({ kind: 'zhubi_cut', x: k.x, y: k.y, r: k.r, t0: C.t, dur: 0.8, ux: 0.7, uy: -0.7 });
      io.feed('good', n.turned === 1 ? '那一筆落到半空，被什麼東西撥了一下，偏開了——胡三娘的山，三百年沒讓那支筆碰過。' : '胡三娘的山，又撥開了一筆。');
      return;
    }
  }
  // (白鶴渡) the old one under the river, woken (you met the old man on the 江心洲): a mouthful, over the water
  if (n.place === 'ferry' && s.flags.isle_fisher_met) {
    const N = C.night;
    N.seed = (N.seed * 16807) % 2147483647;
    if (N.seed / 2147483647 < EATEN) {
      n.eaten += 1;
      C.fx.push({ kind: 'gulp', x: k.x, y: k.y, r: k.r, t0: C.t, dur: 1.1 });
      io.feed('good', n.eaten === 1 ? '江面上翻起一個漩渦——江底的老前輩張開嘴，把那一筆吞了下去。' : '江底的老前輩又吞了一筆。');
      return;
    }
  }
  if (!w.fly && Math.hypot(w.x - k.x, w.y - k.y) <= k.r + PLAYER_R * 0.5) {
    n.blocked += 1;
    if (n.ink < INK_MAX) {
      n.ink += 1;
      C.fx.push({ kind: 'zhubi', x: k.x, y: k.y, r: k.r, t0: C.t, dur: 0.7, held: true });
      pop(C, w.x, w.y, `墨 ${n.ink}/${INK_MAX}`, 'status', 56);
      if (n.ink >= INK_MAX) io.feed('bad', '那一筆在你身上停了一停。叮——墨滿。……命簿上，開始有你的名字了。');
      else io.feed('good', `那一筆落在你身上，找不到字，散了。${k.name}，保住了。（沾墨 ${n.ink}／${INK_MAX}）`);
      return;
    }
    // the book has begun to write you: it finds a word now
    C.fx.push({ kind: 'zhubi', x: k.x, y: k.y, r: k.r, t0: C.t, dur: 0.8, held: true, onMe: true });
    io.feed('bad', `朱筆落在你身上——這一回，它找到了字。${k.name}，保住了。`);
    hurtMe(s, C, book, (me.cap * INK_HURT) / Math.max(1, book.dmg), io, null);
    return;
  }
  // nobody in its way: it falls on the page
  strokeLanded(s, n.place, k.mark);
  C.fx.push({ kind: 'zhubi', x: k.x, y: k.y, r: k.r, t0: C.t, dur: 0.9 });
  C.fx.push({ kind: 'zhumo', x: k.x, y: k.y, r: k.r * 0.85, t0: C.t, dur: 45 });
  io.feed('bad', `朱筆落在${k.name}。`);
  // those at your side are in the book: it finds them
  for (const a of beastsOf(s, C)) {
    if (a.side !== 'ally' || !alive(a) || Math.hypot(a.x - k.x, a.y - k.y) > k.r + a.R.body * 0.5) continue;
    inkOnAlly(s, C, a, io);
  }
  // something crawls up out of the ink
  const N = C.night;
  N.seed = (N.seed * 16807) % 2147483647;
  const kuis = beastsOf(s, C).filter((b) => b.kind === 'zhumo_kui' && alive(b) && b.state !== 'vanish').length;
  if (N.seed / 2147483647 < KUI_CHANCE && kuis < KUI_MAX && nightFoes(s, C) < NIGHT_MAX) kuiRises(s, C, k, io);
}

/** A stroke came down on one at your side (林塵, a 天劍宗 disciple…): they are in the book, and it finds them. */
function inkOnAlly(s, C, a, io) {
  const dmg = Math.max(1, Math.round(a.maxHp * ALLY_INK));
  a.hp -= dmg;
  a.flashT = C.t;
  pop(C, a.x, a.y, String(dmg), 'ally', a.R.tall);
  const n = nightOf(s);
  if (n) (n.inked ||= {})[a.helper] = ((n.inked ||= {})[a.helper] || 0) + 1;
  io.feed('bad', `朱筆落在${a.name}身上——命簿上有他的名字。`);
  if (a.hp > 0) return;
  a.hp = 0;
  Object.assign(a, { state: 'down', st: 0, moving: false, move: null, token: false, burn: null });
  io.feed('bad', `${a.name}倒下了！`);
}

/** 朱墨傀: up out of the ink where a stroke came down — slow, hard, leaving ink where it walks. */
function kuiRises(s, C, k, io) {
  const me = hero(s, C);
  const N = C.night;
  const [x, y] = nearestOpen(s, k.x, k.y, 6) || [k.x, k.y];
  const def = { id: `zhumo_${++C.uid}`, kind: 'zhumo_kui', n: 1, x, y, r: 40, power: Math.max(8, Math.round(me.P * (0.42 + 0.06 * (N.phase - 1)))), phantom: true, nightPack: true, rt: NIGHT_RT };
  const b = spawn(s, def, 0);
  beastsOf(s, C).push(b);
  arm(s, C, b);
  Object.assign(b, { state: 'chase', st: 0, aggro: true, lostT: 0, pause: 0.8 });
  C.foes.add(b.uid);
  C.fx.push({ kind: 'zhumo', x, y, r: 30, t0: C.t, dur: 8 });
  io.feed('bad', `${k.name}的朱墨裡，爬出了一個東西。`);
}

/** Where a 朱墨傀 has walked: a smear of ink on the ground, that drags at you and stings. */
function inkTrail(C, b) {
  if (b.inkAt && Math.hypot(b.x - b.inkAt[0], b.y - b.inkAt[1]) < 26) return;
  b.inkAt = [b.x, b.y];
  pool(C, b, b.x, b.y, b.R.inkTrail, b.R.inkTrail.r);
}

/** 斷天's light passing through a ring that has not yet come down: the stroke is cut in the air (no ink). */
function cutStrokes(s, C, sh, io) {
  const N = C.night;
  const n = nightOf(s);
  if (!N || !n || N.ending) return;
  for (const k of N.strokes) {
    if (k.done || Math.hypot(k.x - sh.x, k.y - sh.y) > k.r + sh.r) continue;
    k.done = true;
    n.cut += 1;
    C.fx.push({ kind: 'zhubi_cut', x: k.x, y: k.y, r: k.r, t0: C.t, dur: 0.8, ux: sh.ux, uy: sh.uy });
    io.feed('good', `劍光穿過紅圈——那一筆在半空斷了。${k.name}，保住了。`);
  }
}

/** You left the field in the middle of a watch: how much of it was still to come (the dawn reckons the rest without you). */
function leftAt(s, C, N) {
  const n = nightOf(s);
  const book = beastsOf(s, C).find((b) => b.def.night && b.def.night === N.phase);
  if (n) n.left = { place: n.place, phase: N.phase, frac: book && book.maxHp ? Math.max(0, Math.min(1, book.hp / book.maxHp)) : 1 };
}

/** The rings reddening on the field now (for the screen: the ground, the map; with the system's 朱筆預警, sooner). */
export function strokesOf(s) {
  return (combatOf(s).night?.strokes || []).filter((k) => !k.done);
}
/** (3.1) …and the rings of thunder about whoever you stand by. */
export const boltsOut = (s) => boltsNow(combatOf(s));

/** You went down in the middle of a watch: the rest of the night goes on without you (you come to at dawn, hurt). */
function nightFell(s, C, io) {
  const N = C.night;
  leftAt(s, C, N);
  closeWatch(s, C);
  C.night = null;
  const me = hero(s, C);
  me.hp = Math.max(1, Math.round(me.cap * 0.5));
  me.mp = Math.round(me.maxMp * 0.5);
  const n = nightOf(s);
  if (!n) return;
  n.fled = true;
  n.fell = N.phase;
  const report = newReport();
  applyEffects(s, [['hurt', 2]], {}, report);
  if (s.dead) return;
  hero(s, C);
  me.hp = Math.max(1, Math.round(me.cap * 0.5));
  startEvent(s, tonight(s).cards.fell);
}

/** Is a watch of the blood moon's night being fought now (for the screen)? */
export function nightFight(s) {
  const C = combatOf(s);
  if (!C.night) return null;
  const n = nightOf(s);
  return { phase: C.night.phase, name: tonight(s).watchName[C.night.phase], ink: n?.ink || 0, inkMax: INK_MAX, warn: !!C.night.warn };
}

function endTrial(s, C, io, how) {
  C.trial = null;
  for (const b of beastsOf(s, C)) if (b.phantom && b.state !== 'dead') {
    b.state = 'vanish';
    b.st = 0;
  }
  const me = hero(s, C);
  Object.assign(me, { hp: me.cap, mp: me.maxMp, shield: 0, shieldT: 0, poison: null, regen: null, ward: null });
  io.feed('sys', { won: '叮——試煉完成。系統：「不錯。」', escaped: '叮——你甩掉了幻影。系統：「逃得掉，也是本事。」', fell: '叮——試煉失敗。好在只是幻影，你毫髮無傷。' }[how]);
}
