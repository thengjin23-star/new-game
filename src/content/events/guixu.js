// 無盡海・歸墟一帶 (2.2「擺渡人」, docs/2.2擺渡人做法.md 一・3): the ways there and back — 上官家's bone ship from
// 望潮港's west pier to 鯨落 and back, five days (a storm on the way, a day more; or pirates waiting off 鯨落); or
// flying it yourself off 外海's east edge, or back off 歸墟一帶's west: two days and two nights of open sea, the long
// way's card (how much 靈力 it takes — the higher the system, the surer the card is of it — what you carry to eat on
// the way, a night on a reef halfway, turning back; or going on without enough, and down into the sea). Nothing bars
// the way: whoever comes too soon takes what comes. And the stair down from 石柱圈 into 沉城 at low water, and up
// again. (The places, people and stories of the map: 2.2's next steps.)
import { flag, variant, needLs } from '../helpers.js';
import { power } from '../../core/cultivation.js';
import { pools, gearStats } from '../../core/body.js';
import { rand } from '../../core/rng.js';
import { ITEMS } from '../items.js';
import { seaRoute } from '../../world/searoute.js';
import { weatherNow } from '../../world/weather.js';
import { FLIGHT, flyMeans, flyCost } from '../../world/air.js';
import { tideCovers } from '../../world/tide.js';
import { shipFree } from './wuhai.js';

const WP = ['wangchao_port'];
const JL = ['jingluo'];

// ── the bone ship: 望潮港 ↔ 鯨落 ──

/** What the bone ship costs (上官家's, and her rule: one she thinks well of goes free). */
export const BONE_FARE = 200;

/**
 * How the five days out go (rolled as you board, kept for the card's text): calm; a storm (a day more); or pirates
 * waiting off 鯨落 (a fight there, as you come in: s.vars.gx_pirates till then).
 */
const board = (fare) => (s, ctx) => {
  const r = rand(s);
  ctx.voyage = r < 0.25 ? 'storm' : r < 0.5 ? 'pirates' : 'calm';
  return [
    ...(fare ? [['ls', -fare]] : []),
    ...(ctx.voyage === 'storm' ? [['hours', 24]] : []),
    ...(ctx.voyage === 'pirates' ? [(x) => (x.vars.gx_pirates = true)] : []),
    ['cross', 'wp_guixu'],
  ];
};

const VOYAGE = {
  calm: '你上了鯨骨船。船往東走，一連走了五天。海一天比一天深，顏色一天比一天暗，到後來，船底下的水黑得像墨。\n\n第五天傍晚，前面的海面上冒出來一排白色的東西，一根一根，像一圈籬笆。\n\n是肋骨。鯨落到了。',
  storm: '你上了鯨骨船。第三天夜裡，海上起了風暴：浪頭比桅杆還高，船在浪裡打了一夜的轉，艙裡的鯨骨撞得乒乓響。\n\n等風停了，船已經偏出去老遠，多走了一天，才看見前面的海面上冒出來一排白色的東西，一根一根，像一圈籬笆。\n\n是肋骨。鯨落到了。',
  pirates: '你上了鯨骨船。船往東走，一連走了五天，風平浪靜。\n\n第五天傍晚，前面的海面上冒出來一排白色的東西，一根一根，像一圈籬笆——是肋骨。管事卻沒有笑。他盯著肋骨底下的陰影看了很久：「這一陣子，鯨落外頭不太平。」',
};

/** The bone ship's way out (only while 上官家's ships go to sea: seaRoute), paid for or as her guest. */
const boneChoices = [
  {
    text: `付船錢上船（${BONE_FARE} 靈石）。`,
    show: (s) => seaRoute(s) && !shipFree(s),
    need: needLs(BONE_FARE),
    out: { text: (s, ctx) => VOYAGE[ctx.voyage] || VOYAGE.calm, effects: board(BONE_FARE) },
  },
  {
    text: '上船（上官當家交代過，你的船錢免了）。',
    show: (s) => seaRoute(s) && shipFree(s),
    out: { text: (s, ctx) => VOYAGE[ctx.voyage] || VOYAGE.calm, effects: board(0) },
  },
  { text: '改天吧。', show: (s) => seaRoute(s), out: {} },
];

/** Home again: the bone ship, or (before 上官家's ships go to sea) the 拾骨人's own leaky boat — always some way back. */
const BACK = (s) =>
  seaRoute(s)
    ? '你上了鯨骨船。艙裡一捆一捆全是鯨骨，夜裡船一晃，骨頭就咯咯地響，像有什麼東西在底下翻身。\n\n船往西走了五天。第五天早上，望潮城的城牆從海面上浮了起來。'
    : '上官家的船沒有來。拾骨人有一條自己的破船，隔一陣子就載一船鋸好的骨頭，回望潮城去賣。你跟著上了船，一路往西舀水。\n\n五天以後，望潮城的城牆從海面上浮了起來。';

/** Arriving at 鯨落 off the ship, and nobody has yet told you where you are: the next thing. */
const thenArrive = (s) => {
  if (!s.seen.jl_arrive) s.queue.push('jl_arrive');
};

const SHIP_EVENTS = [
  // ── 望潮港: the bone ship at the west pier ──
  {
    id: 'wp_bone',
    trigger: 'explore',
    poi: 'wp_bone',
    nodes: WP,
    priority: 10,
    title: '鯨骨船',
    text: (s) =>
      seaRoute(s)
        ? [
            variant(s, [
              '西邊的棧橋旁泊著一條黑船。船身是黑的，船舷上卻釘著一排白骨頭，一根比人還粗。夥計們正往船上搬米和淡水。',
              '黑色的鯨骨船剛靠岸，夥計們把一捆一捆的白骨頭從艙裡扛出來，在棧橋上堆成一座小山。管事坐在骨頭堆上記帳。',
            ]),
            flag(s, 'wp_bone_seen')
              ? '管事看見你：「往鯨落？五天。」'
              : '管事說，這是上官家的鯨骨船：「往東五天，海上有一座骨頭堆成的島，叫鯨落。上官家在那裡收骨頭——鯨骨煉器，比鐵還好使。」\n\n「再往東呢？」\n\n他頓了一下。「再往東，海就往下流了。」',
          ].join('\n\n')
        : '西邊的棧橋上堆著幾根白骨頭，一根比人還粗。漁民說那是鯨骨，從東邊很遠很遠的地方漂來的。「上官家說了，等江上的戒嚴解了，船多了，也要往東邊跑一趟。」',
    choices: [
      ...boneChoices.map((c, i) => (i < 2 ? { ...c, out: { ...c.out, effects: (s, ctx) => [['flag', 'wp_bone_seen'], ...c.out.effects(s, ctx)] } } : c)),
      { text: '看了一會兒。', show: (s) => !seaRoute(s), out: { effects: [['mind', 1]] } },
    ],
  },

  // ── 鯨落: off the ship, and back ──
  {
    id: 'jl_pirates',
    trigger: 'arrive',
    nodes: JL,
    priority: 30,
    cond: (s) => !!s.vars.gx_pirates,
    title: '鯨落',
    text: '船剛靠上棧橋，肋骨底下的陰影裡衝出來三條快船。船上的人一手拿刀，一手甩著鉤繩，鉤子一搭上船舷，人就跟著翻了上來。\n\n管事臉都白了：「是海狗子——專等鯨骨船靠岸的時候下手！」',
    choices: [
      {
        text: '動手。',
        check: { kind: 'power', diff: (s) => Math.max(300, Math.round(power(s) * 0.8)) },
        fight: { foes: [['sea_pirate', 3]], close: true },
        ok: {
          text: '最後一個海狗子跳回了快船，三條船頭也不回地划進了肋骨的陰影裡。\n\n管事擦著汗，硬塞給你一包靈石：「上官家的規矩，護船的有賞。」',
          effects: [(s) => delete s.vars.gx_pirates, ['ls', [60, 120]], ['sysexp', 12], thenArrive],
        },
        fail: {
          text: '你被一腳踹下了船舷，撞在棧橋的骨頭樁子上。等你爬起來，海狗子已經搬走了半船的貨，連你的錢袋也摸走了一個。',
          effects: [(s) => delete s.vars.gx_pirates, ['wound', 0.2], (s) => { s.player.ls = Math.floor(s.player.ls * 0.8); }, thenArrive],
        },
        flee: {
          text: '你跳上棧橋，躲進了肋骨底下。等海狗子搬夠了貨走了，你才出來。管事看了你一眼，什麼也沒說。',
          effects: [(s) => delete s.vars.gx_pirates, thenArrive],
        },
      },
      {
        text: '躲進船艙，讓船上的人去對付。',
        out: {
          text: '艙板上面乒乒乓乓響了一陣，有人慘叫，有人落水。等你出來，海狗子已經走了，搬走了半船的貨。管事坐在甲板上，一句話也不說。',
          effects: [(s) => delete s.vars.gx_pirates, ['mind', -1], thenArrive],
        },
      },
    ],
  },
  {
    id: 'jl_arrive',
    trigger: 'arrive',
    nodes: JL,
    once: true,
    priority: 20,
    title: '鯨落',
    text: '一座島，是一頭鯨魚。\n\n不知道多少年前，牠沉了下去。肉早就爛光了，骨頭從海裡撐出來，一根一根，比城牆還高。肋骨底下搭著一排棚子，棚子前晾著網，網上掛著魚乾，也掛著骨頭。\n\n拾骨的人光著膀子，拿大鋸子鋸骨頭。鋸下來的骨頭一車一車推到棧橋邊，等上官家的船來拉。\n\n一個老拾骨人抬頭看了你一眼：「又來一個。你們這些修仙的，都是來看歸墟的吧？」他朝東邊努了努嘴。「往東去，海是往下流的。看看就好，別靠太近——掉下去的，沒有一個上來過。」',
    choices: [{ text: '看了一會兒。', out: { effects: [['discover', 'fudao'], ['discover', 'aobei'], ['discover', 'gx_rim'], ['sysexp', 12], ['log', '坐船到了無盡海東邊，骨頭堆成的島：鯨落']] } }],
  },
  {
    id: 'jl_ship',
    trigger: 'explore',
    poi: 'jl_pier',
    nodes: JL,
    priority: 10,
    title: '棧橋',
    text: (s) =>
      seaRoute(s)
        ? variant(s, [
            '上官家的鯨骨船泊在棧橋邊，艙裡一捆一捆全是鯨骨，用草繩綁著。管事蹲在跳板上算帳：「回望潮？五天。」',
            '鯨骨船剛靠岸，拾骨人一窩蜂地圍上去搬米搬水。管事扯著嗓子喊：「先卸貨！回望潮的，明天一早開船！」',
          ])
        : '棧橋邊拴著一條破船，船底的縫用魚膠糊著。拾骨人說，上官家的船好一陣子沒來了，他們自己隔一陣子載一船骨頭回望潮去賣：「要搭船？船錢照算。」',
    choices: [
      { text: `付船錢上船（${BONE_FARE} 靈石）。`, show: (s) => !shipFree(s), need: needLs(BONE_FARE), out: { text: BACK, effects: [['ls', -BONE_FARE], ['cross', 'jingluo']] } },
      { text: '上船（上官當家交代過，你的船錢免了）。', show: (s) => shipFree(s), out: { text: BACK, effects: [['cross', 'jingluo']] } },
      {
        text: '身上的錢不夠：幫拾骨人鋸三天骨頭，抵船錢。',
        show: (s) => !shipFree(s) && s.player.ls < BONE_FARE,
        out: { text: (s) => `三天裡，你跟著拾骨人鋸骨頭、搬骨頭，手上磨出了一層繭。拾骨人拍拍你的肩膀：「行，船錢抵了。」\n\n${BACK(s)}`, effects: [['days', 3], ['cross', 'jingluo']] },
      },
      { text: '改天吧。', out: {} },
    ],
  },
];

// ── the long way, flown ──

/** 靈力 the two days and nights over the open sea take, on a sword (another way of flying: as much more as it costs a second). */
export const FAR_NEED = 440;
/** What you might carry that gives 靈力 back, eaten on the way, cheapest first (no pills: 2.1's 丹藥遞減 does not count them). */
export const FAR_FOOD = ['ningqi_grass', 'haizao', 'longxu_grass', 'golden_carp'];
const shareOf = (id) => ITEMS[id].use.effects.find((e) => Array.isArray(e) && e[0] === 'mp')[1];

/** How you would fly the long way: as you are flying (a 御風符 carries no one two days: your own way then, if you have one). */
function farBy(s) {
  const by = s.world?.fly?.by;
  if (by && by !== 'wind') return by;
  return flyMeans(s).by || null;
}

/** A storm over the sea: thunder; or a gale, unless something you carry turns its wind aside. */
function rough(s) {
  const wx = weatherNow(s);
  return !!wx.thunder || (!!wx.gust && gearStats(s).wind < 1);
}

/** 靈力 the whole of the long way takes, flown as you would fly it now (Infinity: you have nothing to fly it by). */
export function farNeed(s) {
  const by = farBy(s);
  if (!by) return Infinity;
  return Math.round(((FAR_NEED * flyCost(s, by)) / FLIGHT.sword.mp) * (rough(s) ? 1.5 : 1));
}

/** 靈力 all you carry to eat on the way would give back. */
function farFood(s) {
  const V = pools(s);
  return Math.round(FAR_FOOD.reduce((n, id) => n + (s.player.items[id] || 0) * shareOf(id) * V.maxMp, 0));
}

/**
 * A stretch of the long way (frac: of the whole), flown now: whether you reach its end — eating what you carry as you
 * need to if you would (cheapest first; not enough, and all of it) — and what is left of your 靈力.
 */
export function farLeg(s, frac, eat) {
  const V = pools(s);
  const need = farNeed(s) * frac;
  let have = V.mp;
  const ate = {};
  if (eat && need < Infinity) {
    for (const id of FAR_FOOD) {
      while (have < need && (s.player.items[id] || 0) > (ate[id] || 0)) {
        ate[id] = (ate[id] || 0) + 1;
        have += shareOf(id) * V.maxMp;
      }
    }
  }
  return { ok: have >= need, ate, left: Math.max(0, Math.round(have - need)) };
}

/** What the card can tell you of the way ahead (frac: of it left): the higher the system, the surer. */
function farSay(s, frac) {
  const by = farBy(s);
  if (!by) return '御風符撐不了兩天兩夜。你身上，也沒有別的東西載得動你飛這麼遠。';
  const lv = s.sys?.bound ? s.sys.lv || 0 : 0;
  const need = Math.round(farNeed(s) * frac);
  const have = Math.round(pools(s).mp);
  const food = farFood(s);
  const storm = rough(s) ? '海上起了風暴，飛起來不穩，耗的靈力要多一半。' : '';
  if (lv >= 5) {
    const short = need - have;
    return [
      `系統：這一程要 ${need} 點靈力。你現在有 ${have}${short > 0 ? `，還差 ${short}` : '，夠了'}。`,
      food ? `帶著的回靈力的東西，路上吃完，還能回 ${food}${short > 0 ? (food >= short ? '——吃著飛，夠。' : '——全吃了，也不夠。') : '。'}` : '',
      storm,
    ].filter(Boolean).join('\n');
  }
  if (lv >= 3) {
    const lo = Math.floor((need * 0.85) / 10) * 10;
    const hi = Math.ceil((need * 1.15) / 10) * 10;
    return [`系統：這一程，估計要 ${lo}～${hi} 點靈力。你現在有 ${have}。`, food ? `帶著的東西，路上吃完，大約還能回 ${Math.round(food / 50) * 50 || food}。` : '', storm].filter(Boolean).join('\n');
  }
  // (the system still dim: only a feel for it)
  const r = have / need;
  const rf = (have + food) / need;
  return [
    `你掂量了一下丹田裡的靈力：${r >= 1.2 ? '夠了。' : r >= 0.85 ? '夠不夠，說不準。' : '怕是撐不到。'}`,
    food && r < 1.2 ? `帶著的東西都吃了，${rf >= 1.2 ? '應該夠。' : rf >= 0.85 ? '也說不準。' : '怕也不夠。'}` : '',
    storm,
  ].filter(Boolean).join('\n');
}

/** Down into the sea halfway (east of 外海 or west of 歸墟一帶, the sea runs east, into 歸墟: it takes you with it). */
const ADRIFT = [240, 1900];
const FALL_TEXT = (s) =>
  `飛到第二天，丹田裡的靈力一絲也不剩了。${s.world?.fly?.by === 'talang' ? '腳底下的浪托不住你，' : '腳底下一空，'}你一頭栽進了海裡。\n\n海水是往東流的。你在水裡漂了不知道多久，醒過來的時候，身上全是傷，四面都是海。遠處的海面上，有一座島。`;
/** The 靈力 gone and down into the sea: wounded, empty, and in the water at 歸墟一帶's west, 40 hours on. */
function fallFx(from) {
  return [
    (s) => {
      s.player.mp = 0;
    },
    ['wound', 0.3],
    ['flag', 'gx_far_fell'],
    ...(from === 'wuhai'
      ? [['cross', 'wh_far_sea']]
      : [
          ['hours', 40],
          (s) => {
            Object.assign(s.world, { x: ADRIFT[0], y: ADRIFT[1], fly: null, swim: { t: 0 }, region: null, moved: true });
            s.vars.swam = true;
          },
        ]),
  ];
}

/** What you ate on the way, gone; your 靈力 what is left. */
function legFx(leg) {
  return [
    ...Object.entries(leg.ate).map(([id, n]) => ['item', id, -n]),
    (s) => {
      s.player.mp = leg.left;
    },
  ];
}
const ateSay = (leg) => {
  const list = Object.entries(leg.ate).map(([id, n]) => `${ITEMS[id].name}${n > 1 ? ` ${n} 份` : ''}`);
  return list.length ? `路上，你把${list.join('、')}一口一口嚼了下去。` : '';
};

/** Where the long way off each map goes, and what it is called from there. */
const FAR = {
  wuhai: { way: 'wh_far', dir: '東', land: '一座長滿了樹的島', back: -200 },
  guixu: { way: 'gx_far', dir: '西', land: '望潮一帶的海岸，岬頭上有一座燈塔', back: 200 },
};

/** Fly the rest of the way (frac of it) — over, or down into the sea. ctx.far keeps how it went, for the card's text. */
function goFx(from, frac, eat) {
  return (s, ctx) => {
    const leg = farLeg(s, frac, eat);
    ctx.far = { ok: leg.ok, ate: ateSay(leg) };
    if (!leg.ok) return [...legFx({ ...leg, left: 0 }), ...fallFx(from)];
    return [...legFx(leg), ['flag', from === 'wuhai' ? 'gx_far_over' : 'gx_far_back'], ['cross', FAR[from].way]];
  };
}
const goText = (from) => (s, ctx) =>
  ctx.far?.ok
    ? `${ctx.far.ate ? `${ctx.far.ate}\n\n` : ''}兩天兩夜，底下只有海。白天，太陽從海裡升起來，又落回海裡；夜裡，天上的星星多得嚇人，海裡也有。\n\n第三天天亮的時候，前面的海面上浮起來${FAR[from].land}。你落了下去。`
    : `${ctx.far?.ate ? `${ctx.far.ate}\n\n` : ''}${FALL_TEXT(s)}`;

/** Back the way you came (the edge you flew out past, behind you again). */
const turnBack = (from) => (s) => {
  if (s.world) s.world.x += FAR[from].back;
};

/** The night on a reef halfway: the rest of the way's 靈力 back — and what else the night brings. */
const REEF = {
  calm: '礁上很安靜，只有浪聲。你盤腿坐了一夜，丹田裡的靈力一點一點漲了回來。',
  storm: '半夜起了風暴。浪頭一個接一個打上礁來，你抱著礁石過了一夜，一口氣也沒能調勻。天亮的時候，靈力只回來了一半，身上也多了幾道口子。',
  pirates: '半夜，礁石那頭靠過來一條船。船上下來幾個人，手裡提著刀，嘴裡罵罵咧咧：「這塊礁，是我們歇腳的地方。」\n\n是海盜。',
};

function farCard(from) {
  const id = from === 'wuhai' ? 'wh_far' : 'gx_far';
  const intro = from === 'wuhai'
    ? '再往東，是兩天兩夜的海，沒有地方落腳。\n\n望潮城的人說，往東飛兩天兩夜，海上有骨頭堆成的島；再往東，海就往下流了。'
    : '再往西，是兩天兩夜的海，沒有地方落腳。過了這片海，才是望潮一帶。';
  const way = from === 'wuhai' ? '一路飛過去。' : '一路飛回去。';
  return {
    id,
    // (never picked: started by world/explore.js, as you fly out past the edge — geo.js FAR)
    trigger: 'scheduled',
    title: '外海',
    steps: {
      start: {
        text: (s) => `${intro}\n\n${farSay(s, 1)}`,
        choices: [
          { text: (s) => (s.world?.fly?.by === 'talang' ? '踏著浪過去。' : way), out: { effects: goFx(from, 1, false), text: goText(from) } },
          { text: '邊飛邊吃帶著的回靈力的東西。', show: (s) => farFood(s) > 0, out: { effects: goFx(from, 1, true), text: goText(from) } },
          {
            text: '先飛到半路，找一塊礁石歇一夜再走（多一天）。',
            out: {
              effects: (s, ctx) => {
                const leg = farLeg(s, 0.5, true);
                ctx.far = { ok: leg.ok, ate: ateSay(leg) };
                if (!leg.ok) return [...legFx({ ...leg, left: 0 }), ...fallFx(from)];
                const r = rand(s);
                ctx.reef = r < 0.4 ? 'calm' : r < 0.7 ? 'storm' : 'pirates';
                return [...legFx(leg), ['hours', 24]];
              },
              text: (s, ctx) => (ctx.far?.ok ? `${ctx.far.ate ? `${ctx.far.ate}\n\n` : ''}飛了一天，海上冒出來一塊礁石，比一間屋子大不了多少。你落了下去。\n\n${REEF[ctx.reef]}` : goText(from)(s, ctx)),
              next: (s, ctx) => (!ctx.far?.ok ? null : ctx.reef === 'pirates' ? 'pirates' : 'rested'),
            },
          },
          { text: '回頭。', out: { text: '你掉轉了方向。', effects: [turnBack(from)] } },
        ],
      },
      // the night on the reef, as it went: the 靈力 back (all, or half in a storm), and on
      rested: {
        effects: [
          (s, ctx) => {
            const V = pools(s);
            s.player.mp = Math.max(s.player.mp, ctx.reef === 'calm' ? V.maxMp : V.maxMp * 0.5);
          },
          (s, ctx) => {
            if (ctx.reef === 'storm') {
              const V = pools(s);
              const n = Math.min(Math.round(V.cap * 0.12), Math.floor(s.player.hp) - 1);
              if (n > 0) s.player.hp -= n;
            }
          },
        ],
        text: (s) => `天亮了。\n\n${farSay(s, 0.5)}`,
        choices: [
          { text: '飛完剩下的路。', out: { effects: goFx(from, 0.5, true), text: goText(from) } },
          {
            text: '回頭，飛回出發的地方。',
            out: {
              effects: (s, ctx) => {
                const leg = farLeg(s, 0.5, true);
                ctx.far = { ok: leg.ok, ate: ateSay(leg) };
                if (!leg.ok) return [...legFx({ ...leg, left: 0 }), ...fallFx(from)];
                return [...legFx(leg), ['hours', 24], turnBack(from)];
              },
              text: (s, ctx) => (ctx.far?.ok ? `${ctx.far.ate ? `${ctx.far.ate}\n\n` : ''}你又飛了一天，回到了出發的地方。` : `${ctx.far?.ate ? `${ctx.far.ate}\n\n` : ''}${FALL_TEXT(s)}`),
            },
          },
        ],
      },
      // pirates on the reef: off the map, out in the open sea — it goes as it goes (no ground here to fight it out on)
      pirates: {
        text: '領頭的海盜提著刀走過來，上上下下打量你：「一個人？飛到這裡，靈力也該見底了吧。」',
        choices: [
          {
            text: '動手。',
            check: { kind: 'power', diff: (s) => Math.max(300, Math.round(power(s) * 0.8)) },
            ok: {
              text: '你一個人把他們全趕下了礁。海盜們跳回船上，划得比來的時候還快，連一包靈石都忘在了礁石上。',
              effects: [['ls', [40, 100]], (s, ctx) => (ctx.reef = 'calm'), ['sysexp', 8]],
              next: 'rested',
            },
            fail: {
              text: '他們人多。你被一刀砍在肩上，滾下了礁石，在海裡泡到天亮，等他們走了才爬上來。錢袋輕了一些。',
              effects: [['wound', 0.2], (s) => { s.player.ls = Math.floor(s.player.ls * 0.8); }, (s, ctx) => (ctx.reef = 'robbed')],
              next: 'rested',
            },
          },
          {
            text: '給他們買路錢（50 靈石）。',
            need: needLs(50),
            out: { text: '領頭的掂了掂錢袋，咧嘴一笑：「懂規矩。」他們在礁石那頭生了一堆火，喝了一夜的酒，沒再來找你。', effects: [['ls', -50], (s, ctx) => (ctx.reef = 'calm')], next: 'rested' },
          },
        ],
      },
    },
  };
}

const FAR_EVENTS = [farCard('wuhai'), farCard('guixu')];

// ── 石柱圈 ↔ 沉城: the stair down at low water, and up ──

const SZ = ['gx_shizhu'];
const CC = ['gx_chencheng'];

const STAIR_EVENTS = [
  {
    id: 'sz_down',
    trigger: 'explore',
    poi: 'sz_stair',
    nodes: SZ,
    priority: 10,
    cond: (s) => !tideCovers(s),
    title: '石柱圈',
    text: (s) =>
      flag(s, 'cc_been')
        ? '退潮了。石柱圈中間的沙灘上，那道台階又露了出來，一級一級往下，伸進黑裡。'
        : '退潮了。海水從石柱之間退出去，石柱圈中間露出一片濕漉漉的沙灘。\n\n沙灘正中間，有一道台階。台階是石頭砌的，一級一級往下，伸進黑裡。台階上長滿了海草，海草底下，還看得見刻著的花紋。\n\n底下有風往上吹。風是乾的。',
    choices: [
      { text: '走下去。', out: { text: '台階很長。你走了很久很久，頭頂上的天光越來越小，最後看不見了。\n\n台階的盡頭，是一座城。', effects: [['flag', 'cc_been'], ['move', 'gx_chencheng']] } },
      { text: '先不下去。', out: {} },
    ],
  },
  {
    id: 'cc_up',
    trigger: 'explore',
    poi: 'cc_stair',
    nodes: CC,
    priority: 10,
    title: '台階',
    text: '往上的台階。台階很長，盡頭是石柱圈。',
    choices: [
      {
        text: '走上去。',
        out: {
          text: (s) => (tideCovers(s) ? '你走了很久，台階的盡頭是一層水——漲潮了。你屏住氣，從水裡鑽了出去，爬上了石柱圈的石頭。' : '你走了很久，台階的盡頭是石柱圈中間的沙灘。天光照在臉上，你眯起了眼睛。'),
          effects: [['move', 'gx_shizhu']],
        },
      },
      { text: '再待一會兒。', out: {} },
    ],
  },
];

export default [...SHIP_EVENTS, ...FAR_EVENTS, ...STAIR_EVENTS];
