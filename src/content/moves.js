// 即時戰鬥的招式：你的普攻、法術、閃避，和敵人的撲咬、刀劍、暗算。
//
// aim — how a move is aimed:
//   'melee'  a swing in front of you: reach (world units), arc (radians, the whole fan)
//   'line'   flies straight out: range, width, speed; pierce: through everyone it meets
//   'ground' flies to a spot on the ground and bursts there: range, radius, speed
//   'dash'   you go along the line yourself (untouchable while you do): range, width;
//            first: you stop at the first one you meet, rather than cutting through them all
//   'around' all about you: radius
//   'seek'   count flames that find their own way to whoever is near: range, speed
//   'self'   on yourself
// mp: 靈力 it costs; cd: seconds before it can be used again; cast: seconds of
// casting before it goes off (you move slowly meanwhile); mult: damage as a
// multiple of a plain blow; burn: seconds it burns on; stun: seconds it leaves
// them reeling; push: how far it throws them; shield, heal, ward: a share of
// your blood held off (for last seconds), given back (over last seconds), or a
// share of every blow held off (for last seconds); cure: venom gone.
// el: its element of the 五行 (content/wuxing.js) — 相剋 on a foe, 相生 from
// the move before it; back: it flies out and comes back to your hand (striking
// again on the way); chill: [seconds, pace] — those it strikes move (and
// gather themselves) at that pace for a while; swords, radius, last: blades
// that circle you so long, striking whatever they touch.

/** Your plain blow, by what you hold. every: seconds between blows. */
export const STRIKES = {
  fists: { name: '拳腳', aim: 'melee', reach: 42, arc: 1.9, every: 0.45, windup: 0.08, mult: 0.75, fx: 'punch' },
  chaidao: { name: '劈砍', aim: 'melee', reach: 54, arc: 2.2, every: 0.6, windup: 0.11, mult: 1, fx: 'slash' },
  qinggang_sword: { name: '劍擊', aim: 'melee', reach: 62, arc: 2, every: 0.5, windup: 0.09, mult: 1.1, fx: 'slash' },
  hunting_bow: { name: '射箭', aim: 'line', range: 380, width: 8, speed: 720, every: 0.8, windup: 0.16, mult: 0.9, fx: 'arrow' },
};

/** The schools a move belongs to, in the order they are shown (法器: what a worn 法器 lets you do). */
export const SCHOOLS = ['通用', '劍修', '法修', '體修', '法器'];

/**
 * What you can call on in a fight, by school: 通用 anyone's, 劍修 the sword,
 * 法修 spells, 體修 the body. You carry a set of four into a fight, and
 * can change to another set in it (修煉 → 技能; world/skills.js).
 *
 * Who can use one — realm: the least realm it asks (a move of the body asks
 * none, and costs no 靈力: a 凡人 can learn to throw a man); then, if it names
 * any, one of: learn (an art or 功法 that teaches it), weapon (holding one of
 * these), gengu (a body this strong, 根骨). Every move of the body comes to
 * you at 築基, when the body is remade. arts + better: what it becomes once you
 * know one of those arts. relic: a 法器 you must be wearing (core/body.js).
 * holy: light that burns the things of spirit most of all.
 */
export const MOVES = {
  qi: {
    name: '靈力外放', school: '通用', aim: 'line', mp: 4, cd: 1.6, cast: 0.1, range: 260, width: 14, speed: 620, mult: 1.1, fx: 'qi',
    mastery: [[4, { pierce: true }]],
    desc: '把靈力打出去。煉氣士人人都會，又快又省。',
  },
  guard: {
    name: '護體', school: '通用', aim: 'self', mp: 10, cd: 12, cast: 0, shield: 0.3, last: 5, fx: 'shield',
    arts: ['xuanshui'], better: { name: '玄水盾', shield: 0.45, el: '水' },
    mastery: [[4, { last: 7 }]],
    desc: '靈力護住周身，擋下一部分傷害，維持五秒。',
  },
  swordqi: {
    name: '劍氣', school: '劍修', el: '金', aim: 'line', mp: 6, cd: 3, cast: 0.12, range: 300, width: 20, speed: 560, mult: 1.6, pierce: true, fx: 'swordqi',
    arts: ['qingyuan_sword', 'qingyun'], better: { mult: 2, range: 360 },
    mastery: [[4, { width: 30 }]],
    desc: '一道劍氣直直斬出，穿過途中所有敵人。',
  },
  swordstep: {
    name: '劍影', school: '劍修', el: '金', aim: 'dash', mp: 8, cd: 7, cast: 0.05, range: 150, width: 36, mult: 1.5, fx: 'swordstep',
    learn: ['qingyuan_sword'], weapon: ['qinggang_sword', 'hantie_sword', 'qingfeng_sword', 'duantian_sword', 'yanguang_sword'],
    desc: '人隨劍走，一閃而過，沿途的敵人各挨一劍。閃身之時，刀槍不入。',
  },
  feijian: {
    name: '飛劍', school: '劍修', el: '金', aim: 'line', mp: 10, cd: 4, cast: 0.15, range: 330, width: 22, speed: 720, mult: 1.3, pierce: true, back: true, fx: 'feijian', realm: 2,
    weapon: ['qinggang_sword', 'hantie_sword', 'qingfeng_sword', 'duantian_sword', 'yanguang_sword'],
    desc: '築基之後，劍能離手：飛劍直直射出，穿過途中所有敵人，再飛回你手上——回來的路上，再斬一次。',
  },
  // (1.1) your 本命法寶 at its third 重 (core/benming.js): it goes out by itself, and comes back
  benming: {
    name: '本命一擊', school: '法器', aim: 'line', mp: 20, cd: 12, cast: 0.3, range: 420, width: 40, speed: 760, mult: 2.6, pierce: true, back: true, fx: 'feijian', realm: 3,
    learn: ['benming'],
    desc: '養到第三重的本命法寶，自己會出手：化作一道光直直射出，穿過途中所有敵人，再飛回你身上。',
  },
  // (1.1) the stroke on the lone peak, learned at 天劍宗's sword pool with the old sword made whole again
  duantian: {
    name: '斷天', school: '劍修', el: '金', aim: 'line', mp: 22, cd: 14, cast: 0.45, range: 520, width: 34, speed: 1100, mult: 3.2, pierce: true, fx: 'swordqi', realm: 2, cuts: true,
    learn: ['duantian'],
    desc: '孤峰上的那一劍：一道很長、很直的劍光，斬過途中的一切——連天上還沒落下來的東西也斬得斷。古劍在劍池重鑄以後，才學得會。',
  },
  jianzhen: {
    name: '劍陣', school: '劍修', el: '金', aim: 'self', mp: 18, cd: 16, cast: 0.3, swords: 6, radius: 70, last: 6, mult: 0.45, fx: 'jianzhen', realm: 2,
    learn: ['jianzhen'],
    desc: '六道劍影繞身飛轉六息：碰上的敵人，每過半息挨一劍。圍上來的越多，挨的越多。',
  },
  fireball: {
    name: '火球', school: '法修', el: '火', aim: 'ground', mp: 8, cd: 5, cast: 0.28, range: 290, radius: 64, speed: 430, mult: 1.4, burn: 3, fx: 'fire',
    arts: ['lieyan'], better: { mult: 1.8, radius: 76 },
    mastery: [[4, { burn: 5 }], [5, { radius: 80 }]],
    desc: '火球飛向落點，炸開一片，燒著的敵人還會再灼傷一陣。',
  },
  foxfire: {
    name: '狐火', school: '法修', el: '火', aim: 'seek', mp: 9, cd: 6, cast: 0.2, range: 320, count: 3, speed: 280, mult: 0.8, burn: 1.5, fx: 'foxfire',
    learn: ['fox_fire'],
    desc: '三朵幽藍的狐火，自己找上身邊的敵人。專灼魂魄，對殘魂之類尤其管用。',
  },
  mend: {
    name: '回春術', school: '法修', el: '木', aim: 'self', mp: 12, cd: 14, cast: 0.3, heal: 0.3, last: 3, cure: true, fx: 'mend',
    learn: ['qingmu', 'songhe', 'baicao_jing'],
    mastery: [[4, { last: 2 }]],
    desc: '青木生機，止血生肌：三息之內回復三成氣血，也化去身上的毒。',
  },
  vine: {
    name: '藤縛', school: '法修', el: '木', aim: 'ground', mp: 9, cd: 7, cast: 0.25, range: 280, radius: 60, speed: 900, mult: 0.6, stun: 1.8, fx: 'vine',
    learn: ['qingmu'],
    desc: '青藤從落點的地底鑽出，纏住那一片的敵人，一時半刻動彈不得（首領掙得快些）。',
  },
  frost: {
    name: '玄冰刺', school: '法修', el: '水', aim: 'line', mp: 8, cd: 4.5, cast: 0.18, range: 300, width: 18, speed: 600, mult: 1.2, chill: [3, 0.55], fx: 'frost',
    learn: ['xuanshui'],
    mastery: [[4, { chill: [4.5, 0.5] }]],
    desc: '一道寒冰直刺而出：中了的敵人凍得手腳發僵，三息之內，走、撲、出招都慢上將近一半。',
  },
  thunder: {
    name: '掌心雷', school: '法修', el: '木', aim: 'bolt', mp: 10, cd: 6, cast: 0.4, range: 280, radius: 48, mult: 1.7, stun: 0.6, fx: 'thunder',
    learn: ['leifa'],
    mastery: [[4, { radius: 60 }], [5, { stun: 1 }]],
    desc: '掌心引來一道天雷，劈在指定的地方：一圈之內的敵人一起受傷，麻上片刻。雷屬木，接在水系招式之後是相生。',
  },
  dici: {
    name: '地刺', school: '法修', el: '土', aim: 'bolt', mp: 9, cd: 6, cast: 0.35, range: 260, radius: 50, mult: 1.5, stun: 0.8, fx: 'spikes',
    learn: ['houtu'],
    mastery: [[4, { radius: 60 }], [5, { stun: 1.2 }]],
    desc: '一掌按地，指定的地方石刺破土而出：一圈之內的敵人一起受傷、踉蹌片刻。屬土，剋水；接在火系招式之後是相生。',
  },
  sunwheel: {
    name: '大日輪', school: '法修', el: '火', aim: 'around', mp: 14, cd: 9, cast: 0.3, radius: 92, mult: 1.25, stun: 0.6, push: 30, holy: true, fx: 'sun',
    learn: ['dari'],
    mastery: [[4, { radius: 104 }], [5, { stun: 1 }]],
    desc: '身後升起一輪金色的大日，光往四面八方照出去：一圈之內的敵人一起受傷、踉蹌；陰屍鬼物被照中，傷得最重。屬火。',
  },
  hanyu: {
    name: '冰魄寒獄', school: '法修', el: '水', aim: 'bolt', mp: 12, cd: 8, cast: 0.35, range: 260, radius: 56, mult: 1.35, stun: 0.3, chill: [3.5, 0.5], fx: 'icespike',
    learn: ['hanpo'],
    mastery: [[4, { radius: 66 }], [5, { chill: [4.5, 0.45] }]],
    desc: '一掌按地，指定的地方冰刺破土而出：一圈之內的敵人一起受傷，凍得手腳發僵，三息多之內，走、撲、出招都慢上一半。屬水。',
  },
  sweep: {
    name: '掃腿', school: '體修', el: '土', aim: 'around', mp: 0, cd: 5, cast: 0.16, radius: 58, mult: 0.6, stun: 0.9, fx: 'sweep', realm: 0,
    learn: ['wild_boxing'], gengu: 6,
    desc: '鄉下打架的絆子，一腿掃一圈，把身邊的都絆個踉蹌。不耗靈力。',
  },
  charge: {
    name: '衝撞', school: '體修', el: '土', aim: 'dash', mp: 0, cd: 6, cast: 0.08, range: 170, width: 30, mult: 1.3, stun: 1.2, push: 60, first: true, fx: 'charge', realm: 0,
    gengu: 7,
    mastery: [[4, { stun: 1.8 }]],
    desc: '一肩撞過去：撞上的第一個被撞飛出去，半天爬不起來。不耗靈力。',
  },
  iron: {
    name: '金剛', school: '體修', el: '金', aim: 'self', mp: 0, cd: 16, cast: 0.2, ward: 0.5, last: 4, fx: 'iron', realm: 0,
    gengu: 8,
    desc: '一口氣沉下去，渾身筋骨繃得像鐵，四息之內受的傷減半。不耗靈力。',
  },
  mirror: {
    name: '照妖', school: '法器', aim: 'line', mp: 10, cd: 8, cast: 0.15, range: 300, width: 36, speed: 900, mult: 0.7, pierce: true, stun: 1.2, holy: true, fx: 'mirror',
    relic: 'zhaoyao_mirror',
    desc: '照妖鏡一照，一道鏡光直直射出：照到的都踉蹌；鬼物陰魂被照中，傷得最重。',
  },
  bell: {
    name: '金鐘', school: '法器', el: '金', aim: 'around', mp: 14, cd: 14, cast: 0.1, radius: 92, mult: 0.5, stun: 0.8, push: 50, shield: 0.25, last: 4, fx: 'bell',
    relic: 'zijin_bell',
    desc: '紫金鈴一搖：身邊的都被震開、踉蹌，一層金光護住你四息。',
  },
};

/** The order a set left to choose itself fills its places in (world/skills.js): the first of these you can use. */
export const KIT_ORDER = ['feijian', 'swordqi', 'fireball', 'frost', 'thunder', 'dici', 'guard', 'foxfire', 'vine', 'swordstep', 'jianzhen', 'charge', 'sweep', 'mend', 'iron', 'qi'];

/** What 戰鬥試煉 lends you (and what a 凡人 sees waiting, before 引氣入體). */
export const TRIAL_KIT = ['swordqi', 'fireball', 'guard'];

/** 閃避: a quick step aside, untouchable while it lasts. */
export const DASH = { name: '閃避', dist: 120, time: 0.18, inv: 0.24, cd: 2.2 };

/**
 * 丹藥: what you can swallow in the thick of it (one button takes the best
 * you have — poisoned, the one that clears it). heal: the share of your
 * blood it brings back at once; cure: it clears poison. One every PILL_CD seconds.
 */
export const PILLS = {
  heal_pill: { heal: 0.45 },
  blood_ginseng: { heal: 0.35 },
  zhixue_grass: { heal: 0.15 },
  detox_pill: { heal: 0.1, cure: true },
};
export const PILL_CD = 8;

/**
 * What those you fight can do. Every move is seen coming: windup is how long
 * it gathers itself (its mark on the ground filling) before it lands; recover
 * is how long it stands open afterwards — your moment.
 *
 * shape — the mark it leaves on the ground before it lands:
 *   'fan'  a blow in front of it: reach, arc (the whole fan); lunge: how far it steps into it
 *   'leap' a straight rush along a line: from min to max off, at speed, width wide, carrying on overshoot
 *   'shot' something loosed along a line: from min to max off, flying range at speed, width wide
 *          (count of them at once, fanned spread apart — in radians)
 *   'ring' a blow all round it, radius wide; push: how far it throws whoever it catches
 *   'zone' the ground where you stand (min to max off) bursts, radius wide (count of them: the rest
 *          spread about you); pool: what it leaves there
 *   'call' it calls others to it: call { kind, n, max (at once), share (of its strength), secs, line };
 *          first: how long into a fight before it first can
 *   'blink' gone from where it stood, and there, the other side of you (when you come within near;
 *          at: how far behind you it comes up, if not at its own distance)
 * mult: as a multiple of its plain blow. poison: [seconds, share of a blow each second] it leaves
 * in you; drain: the share of what it takes that it keeps as its own blood. fx: how the blow looks.
 * combo: it does it this many times running, each after the first gathered in again seconds.
 * pool: ground that hurts a while after — { secs, r, dps (share of a blow each second), kind:
 *   'venom' | 'fire' | 'blood', poison }; on a fan it lies along its reach.
 * trail: a rush that leaves the ground burning behind it ({ secs, width, dps }).
 * shell: shut up in its shell while it rushes — only this share of a blow gets through.
 * hold: a rush, a bite (or roots out of the ground: a zone) that, catching you, holds you fast — [seconds,
 *   share of a blow each half-second] (step aside to break free).
 * pool kind 'water': a whirlpool — it drags at your feet (you go slower while you stand in it).
 * fire: it is fire (what you wear against fire keeps some of it off).
 * stain: (2.3) ink where it touches you — for this many seconds your 靈力 does not come back.
 * pool kind 'mo': (2.3) the black ink of 歸墟's bottom — it drags at your feet, as a whirlpool does.
 * (3.0) numb: thunder in it — for this many seconds you cannot step aside (定雷丹 keeps it off);
 *   gnaw: what it bites at of your 護體 goes this many times as fast;
 *   rings: a zone about itself, not where you stand — [how far out, how many], one for each beat of its combo;
 *   dark: it can do this while you stand in the light ('only': and only then) — 天蠹's (world/combat.js balked);
 *   pool kind 'dark': it does not hurt; the light is gone from there a while.
 */
export const BEAST_MOVES = {
  // 妖狼 — 撕咬: a short lunge with the jaws
  bite: { shape: 'fan', reach: 54, arc: 1.5, windup: 0.4, recover: 0.45, cd: 1.15, mult: 1, lunge: 12, fx: 'bite' },
  // 撲擊: crouch, then a long straight leap
  pounce: { shape: 'leap', min: 95, max: 235, windup: 0.72, speed: 640, width: 36, overshoot: 46, recover: 0.85, cd: 5.5, mult: 1.8 },
  // 灰狼: smaller jaws, a shorter spring
  nip: { shape: 'fan', reach: 46, arc: 1.4, windup: 0.38, recover: 0.55, cd: 1.4, mult: 1, lunge: 10, fx: 'bite' },
  lunge: { shape: 'leap', min: 80, max: 185, windup: 0.66, speed: 560, width: 28, overshoot: 34, recover: 0.8, cd: 6, mult: 1.5 },
  // 青鱗蛇: from coiled, quick and short, and the venom stays in you
  strike: { shape: 'leap', min: 0, max: 125, windup: 0.36, speed: 780, width: 22, overshoot: 18, recover: 0.95, cd: 2.4, mult: 1, poison: [4, 0.2] },
  // 山賊: a cut of the blade; a running cut
  slash: { shape: 'fan', reach: 52, arc: 1.7, windup: 0.42, recover: 0.5, cd: 1.3, mult: 1, lunge: 8, fx: 'cut' },
  rush: { shape: 'leap', min: 90, max: 200, windup: 0.6, speed: 520, width: 30, overshoot: 30, recover: 0.75, cd: 6.5, mult: 1.4 },
  // 獨眼龍: the great blade swung two-handed
  cleave: { shape: 'fan', reach: 68, arc: 2.5, windup: 0.8, recover: 0.85, cd: 4.5, mult: 1.9, lunge: 6, fx: 'cut' },
  // 劫修: sword qi from afar
  qi: { shape: 'shot', min: 70, max: 300, range: 340, windup: 0.55, speed: 430, width: 18, recover: 0.4, cd: 2.8, mult: 1.1, fx: 'foeqi' },
  // 地痞: a fist
  punch: { shape: 'fan', reach: 40, arc: 1.4, windup: 0.36, recover: 0.5, cd: 1.2, mult: 1, lunge: 8, fx: 'punch' },
  // 鐵背熊: a swipe of the paw; a charge with its whole weight
  maul: { shape: 'fan', reach: 60, arc: 1.8, windup: 0.6, recover: 0.7, cd: 2.2, mult: 1.6, lunge: 10, fx: 'claw' },
  bearcharge: { shape: 'leap', min: 90, max: 220, windup: 0.8, speed: 520, width: 40, overshoot: 30, recover: 1, cd: 7, mult: 1.8 },
  // 殘魂: a slow bolt of cold that drinks what it takes; a clutch at your heart
  soul: { shape: 'shot', min: 40, max: 260, range: 300, windup: 0.62, speed: 230, width: 22, recover: 0.5, cd: 2.4, mult: 1, drain: 0.5, fx: 'soul' },
  grasp: { shape: 'fan', reach: 50, arc: 1.6, windup: 0.5, recover: 0.6, cd: 2, mult: 1.1, lunge: 16, drain: 0.5, fx: 'grasp' },

  // ── bosses ──
  // 狼王: the king's spring, three times running; a howl that brings the pack
  kingpounce: { shape: 'leap', min: 90, max: 240, windup: 0.75, speed: 680, width: 40, overshoot: 40, recover: 1.1, cd: 9, mult: 1.5, combo: 3, again: 0.42 },
  packcall: { shape: 'call', windup: 1, recover: 0.6, cd: 16, first: 5, fx: 'howl', call: { kind: 'wolf', n: 2, max: 3, share: 0.3, line: '狼王一聲長嚎，林子裡又竄出了狼！' } },
  // 靈溪蟒: the tail all round it; venom spat where you stand (it lies there a while); coils
  tail: { shape: 'ring', radius: 80, windup: 0.8, recover: 0.8, cd: 5, mult: 1.4, push: 60, fx: 'ring' },
  spit: { shape: 'zone', min: 60, max: 280, radius: 44, windup: 0.9, recover: 0.6, cd: 4.5, mult: 0.9, fx: 'venom', pool: { secs: 5, r: 44, dps: 0.3, kind: 'venom', poison: [3, 0.12] } },
  spitrain: { shape: 'zone', min: 0, max: 300, radius: 40, windup: 1, recover: 0.7, cd: 8, mult: 0.9, count: 3, spread: 80, fx: 'venom', pool: { secs: 5, r: 40, dps: 0.3, kind: 'venom', poison: [3, 0.12] } },
  constrict: { shape: 'leap', min: 30, max: 160, windup: 0.7, speed: 520, width: 34, overshoot: 20, recover: 1, cd: 9, mult: 0.8, hold: [1.6, 0.35] },
  // 骷髏將軍: the halberd all the way round; the ground where you stand split open; a charge
  whirl: { shape: 'ring', radius: 92, windup: 0.95, recover: 0.9, cd: 6, mult: 1.8, push: 70, fx: 'ring' },
  smash: { shape: 'zone', min: 0, max: 260, radius: 62, windup: 1.05, recover: 0.8, cd: 5, mult: 2.1, fx: 'quake' },
  bonecharge: { shape: 'leap', min: 100, max: 280, windup: 0.9, speed: 560, width: 46, overshoot: 40, recover: 1.1, cd: 8, mult: 1.9 },
  // 血袍人: blood qi that drinks what it takes (three at once, later); a ring of blood about him
  bloodqi: { shape: 'shot', min: 60, max: 300, range: 340, windup: 0.6, speed: 380, width: 20, recover: 0.45, cd: 2.6, mult: 1.1, drain: 0.5, fx: 'bloodqi' },
  bloodfan: { shape: 'shot', min: 40, max: 300, range: 340, windup: 0.75, speed: 380, width: 20, recover: 0.5, cd: 6, mult: 1, drain: 0.5, count: 3, spread: 0.32, fx: 'bloodqi' },
  bloodring: { shape: 'ring', radius: 115, windup: 1, recover: 0.8, cd: 9, mult: 1.3, push: 40, drain: 0.6, fx: 'bloodring' },
  // 胡三娘: fox fire, three at once; gone from where she stood; shadows of herself
  foxvolley: { shape: 'shot', min: 50, max: 300, range: 330, windup: 0.6, speed: 330, width: 18, recover: 0.4, cd: 3.2, mult: 1, count: 3, spread: 0.3, fx: 'foxfire' },
  foxbolt: { shape: 'shot', min: 50, max: 280, range: 300, windup: 0.7, speed: 300, width: 16, recover: 0.5, cd: 3.4, mult: 1, fx: 'foxfire' },
  blink: { shape: 'blink', near: 90, windup: 0.3, recover: 0.3, cd: 6, fx: 'blink' },
  phantoms: { shape: 'call', windup: 0.9, recover: 0.5, cd: 18, first: 2, fx: 'blink', call: { kind: 'fox_phantom', phantom: true, n: 2, max: 2, share: 0.35, secs: 14, line: '白衣女子的身影一晃，分出了兩個一模一樣的她！' } },
  // 赤炎妖虎: claws, three in a row; a spring that leaves the ground burning; a roar that throws you
  // back; fire from its jaws
  fireclaw: { shape: 'fan', reach: 62, arc: 1.7, windup: 0.5, recover: 0.75, cd: 3.2, mult: 1.05, lunge: 12, fx: 'claw', combo: 3, again: 0.26 },
  firepounce: { shape: 'leap', min: 100, max: 250, windup: 0.75, speed: 660, width: 40, overshoot: 40, recover: 0.9, cd: 6.5, mult: 1.6, fire: true, trail: { secs: 3.5, width: 30, dps: 0.3 } },
  roar: { shape: 'ring', radius: 130, windup: 0.8, recover: 0.7, cd: 10, mult: 0.6, push: 110, fx: 'roar' },
  breath: { shape: 'fan', reach: 150, arc: 0.85, windup: 0.95, recover: 1, cd: 8, mult: 1.8, lunge: 0, fire: true, fx: 'breath', pool: { secs: 3, r: 30, dps: 0.3, kind: 'fire' } },

  // ── 0.16 ──
  // 山魈: a swipe of the long arms; the ground stamped where you stand; a rock thrown from afar
  apeswipe: { shape: 'fan', reach: 52, arc: 1.7, windup: 0.42, recover: 0.5, cd: 1.4, mult: 1.1, lunge: 10, fx: 'claw' },
  stomp: { shape: 'zone', min: 0, max: 110, radius: 54, windup: 0.85, recover: 0.7, cd: 5.5, mult: 1.5, fx: 'quake' },
  rockthrow: { shape: 'shot', min: 90, max: 280, range: 320, windup: 0.62, speed: 360, width: 22, recover: 0.5, cd: 3, mult: 1.15, fx: 'rock' },
  // 木魅: a lash of vines; roots up out of the ground where you stand, holding you fast (step aside to
  // break free); spores that hang in the air and sicken
  vinewhip: { shape: 'fan', reach: 66, arc: 1.2, windup: 0.5, recover: 0.6, cd: 1.8, mult: 1, lunge: 0, fx: 'grasp' },
  rootgrab: { shape: 'zone', min: 0, max: 240, radius: 40, windup: 1, recover: 0.6, cd: 6, mult: 0.7, fx: 'vines', hold: [1.6, 0.3] },
  sporecloud: { shape: 'zone', min: 40, max: 220, radius: 50, windup: 0.9, recover: 0.6, cd: 7, mult: 0.5, fx: 'venom', pool: { secs: 4, r: 50, dps: 0.25, kind: 'venom', poison: [3, 0.12] } },
  // 玄龜: a snap of the beak; water spat in jets (three, later five, fanned out); a whirlpool where you
  // stand that drags at your feet; a wave all round it
  shellbite: { shape: 'fan', reach: 58, arc: 1.3, windup: 0.6, recover: 0.7, cd: 2.2, mult: 1.5, lunge: 8, fx: 'bite' },
  // (1.3) 守峰獬豸: the horn, a charge across the top of the peak, a stamp that throws you back
  xzhorn: { shape: 'fan', reach: 72, arc: 1.2, windup: 0.7, recover: 0.8, cd: 2.4, mult: 1.7, lunge: 14, fx: 'claw' },
  xzcharge: { shape: 'leap', min: 110, max: 340, windup: 0.95, speed: 700, width: 46, overshoot: 60, recover: 1.1, cd: 6, mult: 2 },
  xzstomp: { shape: 'ring', radius: 110, windup: 1, recover: 0.8, cd: 7, mult: 1.5, fx: 'quake', push: 30 },
  // (1.3) 衛長庚: 星落 (stars come down all about you — aimed by the 命簿, they cannot find you, only the ground you
  // stand on), 星芒 (a fan of starlight), 移星 (he is somewhere else)
  xingluo: { shape: 'zone', min: 0, max: 900, radius: 54, windup: 1.3, recover: 0.5, cd: 4.2, mult: 1.6, count: 7, scatter: 250, fx: 'starfall' },
  xingluo2: { shape: 'zone', min: 0, max: 900, radius: 54, windup: 1.15, recover: 0.45, cd: 3.4, mult: 1.6, count: 10, scatter: 240, fx: 'starfall' },
  xingmang: { shape: 'shot', min: 60, max: 420, range: 460, windup: 0.75, speed: 640, width: 18, recover: 0.5, cd: 3, mult: 1.2, count: 3, spread: 0.25, fx: 'star' },
  yixing: { shape: 'blink', near: 110, windup: 0.45, recover: 0.35, cd: 6, fx: 'blink' },
  // (1.3) 朱墨傀: a heavy arm of ink brought down; a gob of ink thrown at your feet (it spreads, and drags at you)
  inkslam: { shape: 'fan', reach: 62, arc: 1.7, windup: 1, recover: 0.9, cd: 2.8, mult: 1.35, lunge: 6, fx: 'claw' },
  inkspit: { shape: 'zone', min: 80, max: 300, radius: 46, windup: 1.15, recover: 0.7, cd: 6.5, first: 2.5, mult: 0.8, fx: 'quake', pool: { kind: 'ink', secs: 3.5, dps: 0.1, r: 40 } },
  jet: { shape: 'shot', min: 60, max: 300, range: 330, windup: 0.7, speed: 420, width: 20, recover: 0.5, cd: 3.2, mult: 1.05, count: 3, spread: 0.26, fx: 'water' },
  jetfan: { shape: 'shot', min: 50, max: 300, range: 330, windup: 0.8, speed: 420, width: 20, recover: 0.55, cd: 5, mult: 1, count: 5, spread: 0.24, fx: 'water' },
  // (2.1) 宿敵: 劍氣縱橫 — three blades of sword qi fanned out, quick off the hand
  qifan: { shape: 'shot', min: 50, max: 300, range: 360, windup: 0.6, speed: 520, width: 18, recover: 0.5, cd: 4.5, mult: 0.85, count: 3, spread: 0.26, fx: 'foeqi' },
  whirlpool: { shape: 'zone', min: 0, max: 280, radius: 48, windup: 1, recover: 0.6, cd: 5.5, mult: 0.9, fx: 'whirl', pool: { secs: 4.5, r: 48, dps: 0.25, kind: 'water' } },
  whirlrain: { shape: 'zone', min: 0, max: 300, radius: 44, windup: 1.05, recover: 0.7, cd: 8.5, mult: 0.9, count: 3, spread: 90, fx: 'whirl', pool: { secs: 4.5, r: 44, dps: 0.25, kind: 'water' } },
  // (3.2) 老黿: a neck as long again as its back, out of the shell and on you from further off than you would think — and
  // what it has bitten it does not let go of (「黿咬住了東西，打雷才放」: R.lets); and, shut up in its shell (hardly a
  // blow gets through: shell), it comes at you spinning, and back again
  yuan_bite: { shape: 'fan', reach: 88, arc: 0.62, windup: 0.8, recover: 0.9, cd: 6, mult: 1.3, lunge: 12, fx: 'snap', hold: [2.2, 0.28] },
  yuan_spin: { shape: 'leap', min: 70, max: 270, windup: 1, speed: 400, width: 60, overshoot: 70, recover: 1, cd: 8.5, mult: 1.5, combo: 2, again: 0.55, fx: 'spin', shell: 0.25 },
  tide: { shape: 'ring', radius: 120, windup: 0.95, recover: 0.8, cd: 9, mult: 1.2, push: 90, fx: 'ring' },

  // ── 0.21 南嶺 ──
  // 瘴林毒蛛: a bite that leaves venom; a web flung where you stand, holding you fast (step aside to
  // break free); a spring from the branches
  spiderbite: { shape: 'fan', reach: 44, arc: 1.4, windup: 0.34, recover: 0.5, cd: 1.3, mult: 0.95, lunge: 12, fx: 'bite', poison: [3, 0.12] },
  web: { shape: 'zone', min: 50, max: 230, radius: 36, windup: 0.75, recover: 0.6, cd: 6.5, mult: 0.4, fx: 'web', hold: [1.2, 0.25] },
  spiderleap: { shape: 'leap', min: 70, max: 170, windup: 0.5, speed: 600, width: 26, overshoot: 24, recover: 0.7, cd: 5, mult: 1.3, poison: [3, 0.12] },
  // 毒沼巨蟾: the tongue, long and narrow, from further off than a bite; venom spat where you stand
  // (it lies there a while); a hop that comes down on you
  tongue: { shape: 'fan', reach: 96, arc: 0.45, windup: 0.42, recover: 0.45, cd: 1.5, mult: 1.05, lunge: 0, fx: 'tongue' },
  toadspit: { shape: 'zone', min: 60, max: 260, radius: 42, windup: 0.85, recover: 0.6, cd: 4.5, mult: 0.85, fx: 'venom', pool: { secs: 5, r: 42, dps: 0.28, kind: 'venom', poison: [3, 0.12] } },
  hopslam: { shape: 'leap', min: 80, max: 210, windup: 0.7, speed: 520, width: 40, overshoot: 20, recover: 0.95, cd: 5, mult: 1.6 },
  // 毒蟾王: venom spat all about you; two hops running; a croak that throws you back
  toadrain: { shape: 'zone', min: 0, max: 300, radius: 40, windup: 1, recover: 0.7, cd: 8, mult: 0.85, count: 4, spread: 90, fx: 'venom', pool: { secs: 5, r: 40, dps: 0.28, kind: 'venom', poison: [3, 0.12] } },
  kinghop: { shape: 'leap', min: 80, max: 240, windup: 0.75, speed: 560, width: 50, overshoot: 20, recover: 1, cd: 8, mult: 1.6, combo: 2, again: 0.5 },
  croak: { shape: 'ring', radius: 125, windup: 0.85, recover: 0.7, cd: 9, mult: 0.7, push: 100, fx: 'croak' },
  // 蠱蟲群: stings all round its front; a dart straight at you, that leaves venom
  sting: { shape: 'fan', reach: 40, arc: 2.2, windup: 0.38, recover: 0.55, cd: 1.5, mult: 0.75, lunge: 14, fx: 'punch' },
  swarmdart: { shape: 'leap', min: 60, max: 200, windup: 0.5, speed: 700, width: 30, overshoot: 30, recover: 0.6, cd: 5.5, mult: 1, poison: [2, 0.08] },
  // 蠱母: its jaws; a rush the length of the valley floor; venom sprayed out in front (it lies along
  // the ground after); its brood called out of its shell; under the ground, and up the other side of you
  centbite: { shape: 'fan', reach: 62, arc: 1.4, windup: 0.5, recover: 0.6, cd: 1.8, mult: 1.25, lunge: 14, fx: 'bite', poison: [3, 0.12] },
  centcharge: { shape: 'leap', min: 100, max: 280, windup: 0.8, speed: 640, width: 44, overshoot: 50, recover: 1, cd: 7, mult: 1.7 },
  venomspray: { shape: 'fan', reach: 140, arc: 0.7, windup: 0.9, recover: 0.9, cd: 8, mult: 1.2, lunge: 0, fx: 'spray', poison: [3, 0.12], pool: { secs: 4, r: 30, dps: 0.25, kind: 'venom', poison: [3, 0.1] } },
  broodcall: { shape: 'call', windup: 1, recover: 0.6, cd: 18, first: 3, fx: 'howl', call: { kind: 'swarm', n: 2, max: 2, share: 0.25, line: '蠱母的殼縫一張，兩團蠱蟲嗡地湧了出來！' } },
  burrow: { shape: 'blink', near: 70, at: 64, windup: 0.6, recover: 0.4, cd: 11, fx: 'burrow' },

  // ── 0.22 西漠 ──
  // 沙蠍: the pincers, two snaps running; the tail brought over its back and down on you (the venom
  // stays in you); a scuttle at you
  pincer: { shape: 'fan', reach: 50, arc: 1.5, windup: 0.36, recover: 0.5, cd: 1.5, mult: 0.85, lunge: 10, fx: 'claw', combo: 2, again: 0.24 },
  stinger: { shape: 'fan', reach: 66, arc: 0.6, windup: 0.62, recover: 0.6, cd: 4.2, mult: 1.35, lunge: 6, fx: 'sting', poison: [4, 0.14] },
  scuttle: { shape: 'leap', min: 70, max: 180, windup: 0.45, speed: 620, width: 28, overshoot: 22, recover: 0.6, cd: 5, mult: 1.2 },
  // 沙盜: a curved blade; sand flung in your eyes (slow: for a moment you stumble, half blind)
  sabre: { shape: 'fan', reach: 56, arc: 1.8, windup: 0.4, recover: 0.5, cd: 1.3, mult: 1.05, lunge: 10, fx: 'cut' },
  sandthrow: { shape: 'fan', reach: 92, arc: 0.9, windup: 0.5, recover: 0.5, cd: 6, mult: 0.5, lunge: 0, fx: 'sand', slow: 1.4 },
  // 禿鷲: his great curved blade, three cuts running; a whirl of sand all round him
  vulturecut: { shape: 'fan', reach: 66, arc: 2.2, windup: 0.55, recover: 0.7, cd: 3.4, mult: 1.15, lunge: 10, fx: 'cut', combo: 3, again: 0.3 },
  sandwhirl: { shape: 'ring', radius: 110, windup: 0.9, recover: 0.8, cd: 8, mult: 1.2, push: 70, fx: 'sandring', slow: 1.2 },
  // 乾屍: dust breathed out of a dead mouth, that sickens (and a clutch that drinks: grasp)
  dustbreath: { shape: 'fan', reach: 84, arc: 0.9, windup: 0.7, recover: 0.7, cd: 6, mult: 0.8, lunge: 0, fx: 'sand', poison: [3, 0.1] },
  // 枯禪: a palm of gold; beads flung, five at once; a roar like a lion's that throws you back; the dead
  // monks called up off their cushions
  zenpalm: { shape: 'fan', reach: 74, arc: 1.3, windup: 0.6, recover: 0.6, cd: 2.4, mult: 1.35, lunge: 14, fx: 'zen' },
  beads: { shape: 'shot', min: 50, max: 300, range: 330, windup: 0.65, speed: 400, width: 16, recover: 0.5, cd: 4.5, mult: 0.85, count: 5, spread: 0.22, fx: 'beads' },
  lionroar: { shape: 'ring', radius: 140, windup: 0.9, recover: 0.8, cd: 10, mult: 0.8, push: 120, fx: 'roar' },
  monkcall: { shape: 'call', windup: 1, recover: 0.6, cd: 20, first: 4, fx: 'howl', call: { kind: 'mummy', n: 2, max: 2, share: 0.3, line: '枯禪的唇動了動。殿裡的蒲團上，兩具乾屍慢慢站了起來。' } },
  // 沙蛟: its jaws; the tail swept all round it; sand spouting up where you stand; down into the sand
  // and up behind you; the sand about it turned to quicksand (it drags at your feet)
  // (2.1) 鮫人衛: a trident driven out level, long and narrow (it keeps you at the end of it)
  trident: { shape: 'fan', reach: 78, arc: 0.8, windup: 0.5, recover: 0.55, cd: 1.5, mult: 1.15, lunge: 18, fx: 'cut' },
  // (2.1) 鯊: a bite as it comes past; a rush through the water at you from out where it was circling
  sharkbite: { shape: 'fan', reach: 56, arc: 1.3, windup: 0.42, recover: 0.6, cd: 1.5, mult: 1.15, lunge: 16, fx: 'bite' },
  sharkrush: { shape: 'leap', min: 90, max: 230, windup: 0.62, speed: 600, width: 30, overshoot: 44, recover: 0.85, cd: 5.5, mult: 1.5 },
  jiaobite: { shape: 'fan', reach: 66, arc: 1.3, windup: 0.5, recover: 0.6, cd: 1.8, mult: 1.35, lunge: 16, fx: 'bite' },
  tailsweep: { shape: 'ring', radius: 96, windup: 0.85, recover: 0.8, cd: 6, mult: 1.5, push: 80, fx: 'sandring' },
  sandspout: { shape: 'zone', min: 0, max: 280, radius: 52, windup: 1, recover: 0.7, cd: 5, mult: 1.6, fx: 'sandspout' },
  sandsink: { shape: 'blink', near: 70, at: 70, windup: 0.6, recover: 0.4, cd: 10, fx: 'burrow' },
  quickpool: { shape: 'zone', min: 0, max: 300, radius: 46, windup: 1, recover: 0.7, cd: 8.5, mult: 0.6, count: 3, spread: 90, fx: 'sandspout', pool: { secs: 5, r: 46, dps: 0.15, kind: 'sand' } },
  // 石傀: a stone fist on a long stone arm (and the ground stamped where you stand: stomp; a head-down charge: bearcharge)
  stonefist: { shape: 'fan', reach: 66, arc: 1.4, windup: 0.6, recover: 0.7, cd: 2, mult: 1.4, lunge: 12, fx: 'punch' },
  // 石翁仲: the halberd swept wide; starlight from its eyes, straight at you; the ground split where you
  // stand (smash); the stone guards called up
  halberd: { shape: 'fan', reach: 84, arc: 2.4, windup: 0.7, recover: 0.9, cd: 3.6, mult: 1.6, lunge: 8, fx: 'cut' },
  starbeam: { shape: 'shot', min: 60, max: 340, range: 380, windup: 0.9, speed: 720, width: 26, recover: 0.6, cd: 5, mult: 1.45, fx: 'star' },
  // (1.1) the 劍靈 of 天劍宗's sword pool: a cut with a blade of light; the pool's swords rained down where you stand
  jl_cut: { shape: 'fan', reach: 74, arc: 1.6, windup: 0.45, recover: 0.5, cd: 1.6, mult: 1.3, lunge: 18, fx: 'cut' },
  jl_rain: { shape: 'zone', min: 0, max: 600, radius: 46, windup: 1.1, recover: 0.4, cd: 4.5, mult: 1.3, count: 5, scatter: 200, fx: 'swordrain' },
  // (1.1) 謝家老祖 calls up his house's men
  xie_call: { shape: 'call', windup: 1.1, recover: 0.7, cd: 22, first: 6, fx: 'howl', call: { kind: 'xie_guard', n: 2, max: 2, share: 0.3, line: '謝家老祖一拂袖。兩個謝家的護衛，從石頭後面跳了出來。' } },
  stonecall: { shape: 'call', windup: 1.1, recover: 0.7, cd: 22, first: 6, fx: 'howl', call: { kind: 'stone_puppet', n: 2, max: 2, share: 0.3, line: '石翁仲把戟往地上一頓。兩旁的石傀，眼裡亮起了光。' } },
  // (2.0) 鬼船長: his crew up out of the shallows; 蜃: copies of itself in its breath
  drownedcall: { shape: 'call', windup: 1.1, recover: 0.7, cd: 22, first: 6, fx: 'howl', call: { kind: 'drowned', n: 2, max: 2, share: 0.3, line: '鬼船長吹了一聲哨子。淺水裡，兩個水鬼站了起來。' } },
  // (2.2) 海市之主: a likeness of himself under the lanterns about you (world/combat.js: struck, it takes your 靈力)
  hs_mirage: { shape: 'call', windup: 0.9, recover: 0.5, cd: 14, first: 4, fx: 'blink', call: { kind: 'haishi_ying', n: 2, max: 2, share: 0.3, secs: 16, line: '海市之主的身形晃了一晃——燈籠底下，又站出來兩個一模一樣的他！' } },
  hs_mirage2: { shape: 'call', windup: 0.8, recover: 0.45, cd: 10, first: 1, fx: 'blink', call: { kind: 'haishi_ying', n: 3, max: 3, share: 0.3, secs: 16, line: '一盞一盞燈籠底下，站出來三個海市之主，一個一個都在笑！' } },
  shen_mirage: { shape: 'call', windup: 0.9, recover: 0.5, cd: 16, first: 3, fx: 'blink', call: { kind: 'shen_ghost', phantom: true, n: 2, max: 3, share: 0.3, secs: 14, line: '蜃吐出一口白氣。白氣散開，沙灘上多了兩隻一模一樣的牠！' } },
  // ── 0.23 北原 ──
  // 冰原狼: a bite that leaves the cold in you (slow: for a moment your legs will not answer)
  frostbite: { shape: 'fan', reach: 52, arc: 1.4, windup: 0.42, recover: 0.5, cd: 3.4, mult: 1.05, lunge: 14, fx: 'frost', slow: 1 },
  // 雪豹: a long leap at you out of the snow; the claws raked across you, twice
  snowpounce: { shape: 'leap', min: 80, max: 250, windup: 0.5, speed: 760, width: 28, overshoot: 26, recover: 0.6, cd: 5, mult: 1.35 },
  rake: { shape: 'fan', reach: 50, arc: 1.5, windup: 0.36, recover: 0.5, cd: 2.2, mult: 0.8, lunge: 10, fx: 'claw', combo: 2, again: 0.22 },
  // 冰蠶: its jaws; frozen silk spat where you stand, that holds you fast (step aside to tear free)
  silkbite: { shape: 'fan', reach: 46, arc: 1.2, windup: 0.45, recover: 0.5, cd: 1.6, mult: 0.9, lunge: 8, fx: 'bite' },
  frostsilk: { shape: 'zone', min: 40, max: 220, radius: 36, windup: 0.8, recover: 0.6, cd: 6.5, mult: 0.4, fx: 'icesilk', hold: [1.2, 0.25] },
  // 雪猿: both fists brought down; a lump of ice heaved at you from afar (and the ground beaten: stomp)
  apeslam: { shape: 'fan', reach: 62, arc: 1.5, windup: 0.6, recover: 0.7, cd: 2.2, mult: 1.45, lunge: 12, fx: 'punch' },
  iceboulder: { shape: 'shot', min: 90, max: 320, range: 360, windup: 0.85, speed: 460, width: 30, recover: 0.6, cd: 5.5, mult: 1.4, fx: 'snowball' },
  // 雪魄: the touch of a drowned thing's cold (it slows); gone, and behind you
  chilltouch: { shape: 'fan', reach: 56, arc: 1.2, windup: 0.55, recover: 0.6, cd: 2.2, mult: 1.0, lunge: 12, fx: 'frost', slow: 1.2 },
  wraithblink: { shape: 'blink', near: 70, windup: 0.4, recover: 0.4, cd: 7, fx: 'blink' },
  // 白狼王: the howl that brings the pack; a roar that freezes the air about it (you go slow)
  wolfcall: { shape: 'call', windup: 1, recover: 0.6, cd: 18, first: 5, fx: 'howl', call: { kind: 'ice_wolf', n: 2, max: 2, share: 0.3, line: '白狼王仰天長嘯。冰原那頭，兩頭冰原狼應聲奔來。' } },
  frostroar: { shape: 'ring', radius: 120, windup: 0.85, recover: 0.8, cd: 9, mult: 0.9, push: 90, fx: 'frostring', slow: 1.4 },
  // 冰蠶母: frost sprayed out in front of her; ice spread where you stand (it drags at your feet); her brood called out of the rock
  frostspray: { shape: 'fan', reach: 120, arc: 0.8, windup: 0.75, recover: 0.7, cd: 5, mult: 1.1, lunge: 0, fx: 'frostbreath', slow: 1.2 },
  icepool: { shape: 'zone', min: 0, max: 280, radius: 46, windup: 0.95, recover: 0.7, cd: 8, mult: 0.6, count: 3, spread: 90, fx: 'icespike', pool: { secs: 5, r: 46, dps: 0.12, kind: 'ice' } },
  broodsilk: { shape: 'call', windup: 1, recover: 0.6, cd: 20, first: 5, fx: 'howl', call: { kind: 'ice_silkworm', n: 2, max: 3, share: 0.28, line: '冰蠶母的身子一陣抽搐，石縫裡爬出了兩條冰蠶。' } },
  // 雪猿王: the snow brought down off the slope where you stand; a roar and a beating of its chest that throws you back
  avalanche: { shape: 'zone', min: 0, max: 300, radius: 54, windup: 1.1, recover: 0.8, cd: 7, mult: 1.5, count: 3, spread: 100, fx: 'snowfall' },
  beatchest: { shape: 'ring', radius: 130, windup: 0.9, recover: 0.8, cd: 10, mult: 0.9, push: 120, fx: 'roar' },
  apecall: { shape: 'call', windup: 1, recover: 0.6, cd: 22, first: 6, fx: 'howl', call: { kind: 'snow_ape', n: 2, max: 2, share: 0.3, line: '雪猿王捶著胸膛嚎叫。山坡上，兩頭雪猿跳了下來。' } },
  // 冰麟: its horn; ice breathed in a long cone (you go slow); spikes of ice up out of the ground where
  // you stand; a charge; a ring of frost bursting out of it
  qilinhorn: { shape: 'fan', reach: 72, arc: 1.2, windup: 0.5, recover: 0.6, cd: 2, mult: 1.4, lunge: 16, fx: 'cut' },
  icebreath: { shape: 'fan', reach: 150, arc: 0.7, windup: 0.85, recover: 0.8, cd: 6, mult: 1.3, lunge: 0, fx: 'frostbreath', slow: 1.4 },
  icespikes: { shape: 'zone', min: 0, max: 320, radius: 44, windup: 1, recover: 0.7, cd: 5.5, mult: 1.5, count: 4, spread: 80, fx: 'icespike' },
  qilincharge: { shape: 'leap', min: 90, max: 300, windup: 0.6, speed: 760, width: 36, overshoot: 30, recover: 0.8, cd: 7, mult: 1.6 },
  frostnova: { shape: 'ring', radius: 140, windup: 1, recover: 0.8, cd: 10, mult: 1.2, push: 80, fx: 'frostring', slow: 1.6 },

  // (2.1) 夔: its one leg brought down — a ring of shock about it, the ground ringing like a drum; a hop onto you;
  // thunder out of the gale about you (the 雷劫's warning rings, but it can see you: one where you stand, the rest
  // round it); thicker once it is worn (kuibolt2)
  kuistomp: { shape: 'ring', radius: 125, windup: 0.85, recover: 0.8, cd: 6, mult: 1.35, push: 80, fx: 'drumring' },
  kuihop: { shape: 'leap', min: 100, max: 300, windup: 0.7, speed: 640, width: 40, overshoot: 24, recover: 0.95, cd: 6.5, mult: 1.6 },
  kuibolt: { shape: 'zone', min: 0, max: 380, radius: 46, windup: 1.15, recover: 0.5, cd: 5, mult: 1.3, count: 3, spread: 90, fx: 'thunder' },
  kuibolt2: { shape: 'zone', min: 0, max: 380, radius: 46, windup: 1.05, recover: 0.45, cd: 4, mult: 1.3, count: 5, spread: 110, fx: 'thunder' },

  // ── 0.26 劫 ──
  // 心魔: two shadows of you, that go to nothing at a touch
  xinmo_shades: { shape: 'call', windup: 0.9, recover: 0.5, cd: 18, first: 2, fx: 'blink', call: { kind: 'xinmo_shade', phantom: true, n: 2, max: 2, share: 0.3, secs: 14, line: '心魔的身影一晃，分出了兩個你。' } },
  // (2.3) 墨色的你: the ink about it stands up — two more of you
  moxin_shades: { shape: 'call', windup: 0.9, recover: 0.5, cd: 18, first: 2, fx: 'blink', call: { kind: 'moxin_shade', phantom: true, n: 2, max: 2, share: 0.3, secs: 14, line: '地上的墨一灘一灘立了起來——又是兩個你。' } },
  // (2.3) 洇墨: a tongue of itself put out at you; the whole lump of it thrown at you (stain: seconds your 靈力 does not
  // come back, where it touches you)
  yinmo_touch: { shape: 'fan', reach: 46, arc: 1.5, windup: 0.5, recover: 0.55, cd: 1.6, mult: 1, lunge: 14, fx: 'grasp', stain: 4 },
  yinmo_leap: { shape: 'leap', min: 70, max: 190, windup: 0.62, speed: 520, width: 30, overshoot: 24, recover: 0.8, cd: 5.5, mult: 1.25, stain: 4 },
  // ── 3.0 天傾 ──
  // 不鞘's three strokes (content/events/houmen.js bq_swords; FOES.bu_qiao rt.script: one after another, once each):
  // a thrust as long as the slope is wide (the one he learned at twenty: straight); a sweep that takes in half of what
  // is before him (at four hundred); and the one he learned waiting — he does nothing at all, for a long time, and then
  // there is nowhere within three hundred steps that it is not
  bq_one: { shape: 'shot', min: 0, max: 460, range: 480, windup: 1.35, speed: 1500, width: 44, recover: 1.1, cd: 99, mult: 1.6, fx: 'foeqi' },
  bq_two: { shape: 'fan', reach: 196, arc: 3.4, windup: 1.2, recover: 1.3, cd: 99, mult: 2.3, lunge: 0, fx: 'cut' },
  bq_three: { shape: 'ring', radius: 290, windup: 2.7, recover: 1.2, cd: 99, mult: 3.7, push: 60, fx: 'swordring' },
  // (3.2) 衍九 (world/yanfight.js): his palm on the ground where you stand, and on either side of you; the stones — three sides
  // shut, and the fourth stone for whoever has not left by the one that is open; the open hand (drag: how fast it draws you
  // in, from as far as pull), and whoever is near him when it closes is thrown; and, worn down, the hand put out for what is
  // yours: the slowest there is, and the widest
  yj_zhang: { shape: 'zone', min: 0, max: 360, radius: 74, windup: 1.2, recover: 0.75, cd: 3.2, mult: 1.3, count: 3, spread: 120, fx: 'palm' },
  yj_wei: { shape: 'zone', min: 0, max: 420, radius: 84, windup: 1.7, recover: 0.9, cd: 7.5, first: 1.5, mult: 2.2, fx: 'gostone', stones: true },
  yj_xi: { shape: 'ring', radius: 104, windup: 1.5, recover: 0.9, cd: 9, first: 4, mult: 1.5, push: 30, fx: 'ring', pull: 330, drag: 170 },
  yj_shou: { shape: 'zone', min: 0, max: 600, radius: 118, windup: 2.4, recover: 1.6, cd: 12, first: 0.6, mult: 3, fx: 'palm' },
  // 天蠹: a bite (it eats 護體 twice as fast); a dart out of the dark
  du_bite: { shape: 'fan', reach: 34, arc: 1.6, windup: 0.34, recover: 0.45, cd: 1.1, mult: 1, lunge: 12, fx: 'bite', gnaw: 2 },
  du_dart: { shape: 'leap', min: 60, max: 170, windup: 0.5, speed: 620, width: 20, overshoot: 26, recover: 0.7, cd: 4.5, mult: 1.2, gnaw: 2 },
  // 天蠹母: her jaws; the whole of her thrown down on you; her brood; and, when you stand in the light, she eats the
  // light away from about you
  dm_jaws: { shape: 'fan', reach: 74, arc: 1.5, windup: 0.62, recover: 0.7, cd: 2.2, mult: 1.4, lunge: 16, fx: 'bite', gnaw: 2 },
  dm_crush: { shape: 'leap', min: 90, max: 260, windup: 0.85, speed: 600, width: 46, overshoot: 30, recover: 1.1, cd: 7, mult: 1.7 },
  dm_brood: { shape: 'call', windup: 1, recover: 0.6, cd: 17, first: 4, fx: 'howl', dark: true, call: { kind: 'tian_du', n: 2, max: 4, share: 0.24, line: '天蠹母的肚子一鼓，縫裡爬出了幾隻小的。' } },
  dm_eat: { shape: 'zone', min: 0, max: 520, radius: 30, windup: 1.2, recover: 0.6, cd: 7.5, first: 1.2, mult: 0.5, fx: 'darkbite', dark: 'only', pool: { secs: 6.5, r: 132, dps: 0, kind: 'dark' } },
  dm_thrash: { shape: 'ring', radius: 104, windup: 0.8, recover: 0.8, cd: 8, mult: 1.2, push: 80, fx: 'ring' },
  // 星骸: a fist of star-iron brought down; shards of light that fall where you stand
  xh_fist: { shape: 'fan', reach: 62, arc: 1.7, windup: 0.85, recover: 0.9, cd: 2.2, mult: 1.6, lunge: 14, fx: 'punch' },
  xh_shards: { shape: 'zone', min: 90, max: 280, radius: 38, windup: 1.05, recover: 0.8, cd: 6, mult: 1.1, count: 3, spread: 72, fx: 'starfall' },
  // 雷蟒: up out of the mud at you, thunder in its teeth (numb: you cannot step aside a while); its tail; the water
  // about it struck white
  lm_bite: { shape: 'leap', min: 0, max: 170, windup: 0.5, speed: 700, width: 28, overshoot: 22, recover: 1, cd: 3.4, mult: 1.1, numb: 2.6 },
  lm_tail: { shape: 'ring', radius: 78, windup: 0.75, recover: 0.8, cd: 5, mult: 1.2, push: 50, fx: 'ring' },
  lm_bolt: { shape: 'zone', min: 40, max: 300, radius: 42, windup: 1.05, recover: 0.6, cd: 5.5, mult: 1.2, count: 2, spread: 76, fx: 'thunder' },
  // 石儡: both arms brought down before it; its foot; a stone out of its own body, thrown
  sl_arms: { shape: 'fan', reach: 66, arc: 1.5, windup: 0.8, recover: 0.95, cd: 2, mult: 1.8, lunge: 8, fx: 'punch' },
  sl_stamp: { shape: 'ring', radius: 72, windup: 1, recover: 0.9, cd: 6.5, mult: 1.2, push: 60, fx: 'quake' },
  sl_stone: { shape: 'shot', min: 120, max: 320, range: 340, windup: 0.9, speed: 380, width: 26, recover: 0.7, cd: 5, mult: 1.3, fx: 'stone' },
  // 雷獸 (「龍身而人頭，鼓其腹」): it beats its belly — a ring of thunder, and a wider one, and a wider one after that
  // (step into where the last one fell); its claws; its tail; thunder where you stand
  ls_drum: { shape: 'zone', min: 0, max: 420, radius: 40, windup: 1.15, again: 0.72, combo: 3, recover: 1, cd: 9, first: 3, mult: 1.35, rings: [[104, 8], [182, 14], [260, 20]], fx: 'thunder', numb: 1.6 },
  ls_claw: { shape: 'fan', reach: 78, arc: 1.7, windup: 0.6, recover: 0.7, cd: 2, mult: 1.4, lunge: 16, fx: 'claw' },
  ls_tail: { shape: 'ring', radius: 100, windup: 0.85, recover: 0.8, cd: 7, mult: 1.2, push: 90, fx: 'ring' },
  ls_bolt: { shape: 'zone', min: 60, max: 400, radius: 46, windup: 1.1, recover: 0.6, cd: 5.5, mult: 1.3, count: 3, spread: 88, fx: 'thunder' },
  ls_drum2: { shape: 'zone', min: 0, max: 420, radius: 40, windup: 1, again: 0.6, combo: 4, recover: 1, cd: 8, first: 1, mult: 1.35, rings: [[104, 8], [182, 14], [260, 20], [338, 26]], fx: 'thunder', numb: 1.6 },
  // 劫雲: thunder all over the ground about you (scatter: anywhere within that far of where you are —
  // it cannot find you, so it strikes all round); thicker in the second 重; now and then one great pillar
  // of it right where you stand
  leiyu: { shape: 'zone', min: 0, max: 900, radius: 50, windup: 1.15, recover: 0.35, cd: 2.4, mult: 1.4, count: 6, scatter: 230, fx: 'thunder' },
  leiyu2: { shape: 'zone', min: 0, max: 900, radius: 50, windup: 1.05, recover: 0.3, cd: 2, mult: 1.4, count: 8, scatter: 220, fx: 'thunder' },
  leizhu: { shape: 'zone', min: 0, max: 900, radius: 80, windup: 1.6, recover: 0.5, cd: 7.5, first: 4, mult: 2.2, fx: 'thunder' },
  // ((3.2) world/thunder.js) over 雷澤: thicker, and it numbs; under the ground: the hill coming down first, in great stones
  // (blind: a stone does not know your name, whatever the cloud can read)
  lz_yu: { shape: 'zone', min: 0, max: 900, radius: 50, windup: 1.1, recover: 0.3, cd: 2.1, mult: 1.4, count: 8, scatter: 230, fx: 'thunder', numb: 1 },
  lz_yu2: { shape: 'zone', min: 0, max: 900, radius: 50, windup: 1.05, recover: 0.3, cd: 1.9, mult: 1.4, count: 10, scatter: 235, fx: 'thunder', numb: 1 },
  luoshi: { shape: 'zone', min: 0, max: 900, radius: 84, windup: 1.6, recover: 0.5, cd: 2.8, mult: 2.1, count: 2, scatter: 190, fx: 'quake', blind: true },
  luoshi2: { shape: 'zone', min: 0, max: 900, radius: 84, windup: 1.5, recover: 0.45, cd: 2.5, mult: 2.1, count: 3, scatter: 200, fx: 'quake', blind: true },
};
