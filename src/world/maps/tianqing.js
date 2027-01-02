// 天傾・大荒之隅 (3.0「天傾」, docs/3.0天傾做法.md 第一節): west of 北原, round the foot of 不周山 — where the pillar of
// the sky fell when it broke, and the sky came down after it. The stump of 不周山 stands at the east edge (what you
// climbed in 北原 is its other side), and at its foot, by what is left of the pillar's lower end, three people wait for
// the gate to open (候門坡). From there the pillar lies across the whole map to the north-west, broken in three; the sky
// comes lower and lower along it, and where its head lies the sky has come down on the ground (天腳). South of it a
// plain where the stars come down (落星原); north of it a pit walled with cliffs, with five heaps of coloured stones in
// it (補天坑), a marsh with lightning walking on the water (雷澤), and a place where something has eaten holes in the sky
// (蠹穴). In the west a canyon, and in the canyon an eye (燭陰谷): there is no sun here — that is the light. And inside
// the pillar, which is hollow, the stair people once climbed to the sky (柱心).
//
// Laid down once, here, with what 3.1–3.3 would need. (What is behind the gate is not on this map: 3.3's own.)
// Region ids are this map's own.

import { ago } from '../../core/calendar.js';
import { T } from '../geo.js';
import { fbm } from '../noise.js';
import { STAR_SLOTS, starAt } from '../stars.js';
import { yanAtBoard, yanEndOf, yanWaits } from '../yanjiu.js';
import { isDark, lidAt } from '../candle.js';

// ── the land ──

/** The fallen pillar, from its foot (by the stump) to its head (where the sky lies on it). */
const FOOT = [4480, 3150];
const HEAD = [740, 760];
const LONG = Math.hypot(HEAD[0] - FOOT[0], HEAD[1] - FOOT[1]);
const UX = (HEAD[0] - FOOT[0]) / LONG;
const UY = (HEAD[1] - FOOT[1]) / LONG;
/** A spot by the pillar: so far along it from its foot, so far off to its north side (−: to its south). */
export const onPillar = (along, across = 0) => [Math.round(FOOT[0] + UX * along - UY * across), Math.round(FOOT[1] + UY * along + UX * across)];
/** Where it broke: two gaps, about two hundred paces wide each, the ways between the south of the map and the north. */
export const BREAKS = [[1410, 1610], [2920, 3120]];
const PILLAR = {
  a: FOOT, b: HEAD, top: 60, side: 46, back: 40, height: 96,
  pieces: [[0, BREAKS[0][0], 230, 210], [BREAKS[0][1], BREAKS[1][0], 210, 220], [BREAKS[1][1], LONG, 220, 700]],
};

/** The line where the sky touches the ground: across the north-west corner. */
const SKY = {
  a: [0, 1500], b: [1500, 0], low: 48, rise: 0.16,
  say: '你的頭頂碰到了什麼。很輕，沙的一聲，像碰到了紙。再往前，就得用走的了。',
  up: '天就在你頭頂上，踮起腳就碰得到。這裡飛不起來。',
};

/** 補天坑: the pit, its cliffs open on the south-west. */
const PIT = [4150, 2150];
/** 燭陰's eye, in the face of the rock across the canyon (it looks south, down the canyon). */
export const EYE = [520, 2372];
/** 蠹穴: the holes eaten in the sky there. Under each the dark lies on the ground, round, with a star or two in it. */
export const HOLES = [
  [1740, 440, 150], [1930, 560, 100], [2130, 430, 90], [2290, 590, 100], [2060, 720, 95], [1850, 760, 70], [2200, 820, 80],
  [2380, 420, 60], [1700, 610, 60], [2010, 330, 60], [2350, 770, 55], [1960, 900, 50],
];
/** The widest of them, out at the west end: what lies under it is 天蠹母's. */
const DEN = HOLES[0];
/** 柱心, the inside of the pillar (in the south-west corner, behind the mountains, out of reach of everything but the holes in the pillar): a long tunnel; in at its east end, out at its west. */
const CORE = { x0: 210, x1: 1330, y: 4200, half: 78 };
export const CORE_IN = [CORE.x1 - 70, CORE.y + 14];
export const CORE_OUT = [CORE.x0 + 70, CORE.y + 14];

/** Regions, in priority order (the first shape containing a cell owns it). */
const REGION_SHAPES = [
  { id: 'zhuxin', poly: [[0, 3930], [1470, 3930], [1470, 4600], [0, 4600]] },
  // where the sky comes down: a band along its foot (and what lies under it)
  { id: 'tianjiao', poly: [[0, 0], [2080, 0], [0, 2080]] },
  { id: 'daozhu', band: [...FOOT, ...HEAD, 126] },
  { id: 'houmen', poly: [[4440, 2840], [5200, 2840], [5200, 3640], [4260, 3640], [4260, 3280]] },
  { id: 'xilu', poly: [[4260, 3640], [5200, 3640], [5200, 4600], [4200, 4600]] },
  { id: 'butian', ellipse: [PIT[0], PIT[1], 360, 280] },
  { id: 'duxue', ellipse: [2020, 560, 480, 420] },
  { id: 'leize', poly: [[2640, 300], [4820, 300], [4860, 1460], [3900, 1600], [2700, 1420]] },
  { id: 'zhuyin', poly: [[300, 3560], [1000, 3560], [1060, 2500], [1000, 1080], [500, 1580], [300, 2200]] },
  { id: 'luoxing', poly: [[1330, 2560], [2280, 2360], [3020, 2700], [3860, 3170], [4180, 3420], [4140, 4310], [1600, 4310], [1400, 3700]] },
  { id: 'dahuang', default: true },
];

/** Rock: [cx, cy, rx, ry]. Black, all of it: what the pillar was cut from. */
const PEAKS = [
  // 不周山: the stump, seen from the west
  [5070, 3150, 270, 300],
  [5130, 2760, 170, 160],
  // 燭陰谷: the canyon's west wall, the face of rock across it (the eye is in that), and its east wall
  [290, 3250, 210, 310],
  [270, 2660, 230, 330],
  [480, 2200, 260, 160],
  [250, 1950, 180, 220],
  [240, 2330, 190, 160],
  [1050, 3220, 230, 330],
  [1160, 2640, 230, 340],
  [1160, 2030, 210, 330],
  // the mountains north of the inside of the pillar (nothing that walks or flies comes near it)
  [250, 3730, 330, 270],
  [760, 3830, 330, 210],
  [1240, 3860, 290, 210],
  [1620, 4160, 190, 280],
  // round 補天坑, and between it and the stump
  [4690, 2370, 185, 170],
  [4640, 1880, 150, 130],
  // out on the waste, north of the pillar and south of it
  [3300, 1790, 130, 100],
  [2340, 1120, 140, 100],
  [2560, 1560, 110, 80],
  [1980, 2040, 130, 100],
  [3080, 3640, 110, 80],
  [2140, 3180, 100, 76],
  [4560, 4280, 150, 110],
];

/** 補天坑's ring of cliffs (geo.js VALLEY). */
const VALLEY = { cx: PIT[0], cy: PIT[1], rx: 360, ry: 280, ring: 0.18, gorge: [3990, 2420], gorgeHalf: 0.3 };

/** 雷澤: pools of shallow water, mud round them. [cx, cy, rx, ry] */
const LAKES = [
  [3020, 620, 150, 90], [3420, 520, 130, 80], [3800, 640, 170, 100], [4240, 560, 140, 90], [4600, 720, 110, 100],
  [2900, 960, 120, 100], [3260, 900, 150, 90], [3640, 980, 210, 130], [4080, 940, 130, 80], [4440, 1060, 150, 100],
  [3060, 1250, 130, 80], [3420, 1310, 110, 70], [3880, 1290, 140, 80], [4240, 1330, 120, 80],
];

/** Paths: few come here. What there is was trodden by those who wait at 候門坡 (雲娘 walks the plain once a year). */
const ROADS = [
  // round the mountain's foot from 北原, up to 候門坡
  { kind: 'trail', width: 28, pts: [[5196, 4010], [4980, 3990], [4800, 3900], [4680, 3700], [4640, 3440]] },
  // west along the south of the pillar, out onto the plain and across it to the canyon's mouth
  { kind: 'trail', width: 26, pts: [[4640, 3440], [4360, 3420], [4020, 3440], [3600, 3380], [3000, 3340], [2500, 3420], [1900, 3480], [1420, 3560], [900, 3620], [640, 3540], [600, 3300]] },
  // up the canyon, past the eye
  { kind: 'trail', width: 26, pts: [[600, 3300], [640, 3000], [660, 2700], [720, 2520], [840, 2400], [860, 2200], [820, 1960], [760, 1720], [800, 1480], [860, 1240]] },
  // through the first break to the north: 補天坑, and 雷澤's edge
  { kind: 'trail', width: 24, pts: [[3600, 3380], [3420, 2900], [3240, 2480], [3190, 2290], [3260, 2120], [3560, 2360], [3820, 2500], [3990, 2430], [4080, 2280]] },
  { kind: 'trail', width: 24, pts: [[3260, 2120], [3080, 1880], [3120, 1620], [3220, 1450]] },
];

/** The edge: mountains all round (pressed flat where the sky is low); the way in from the east, round the foot of 不周山. */
const BORDER = {
  north: 150, west: 150, south: 4370, east: 5060,
  gaps: [{ side: 'east', at: 4010, half: 190, depth: 360 }],
};

/** The lie of the land: 候門坡 highest, at the foot of the stump; everything going down to the north-west, after the sky. */
const UPLAND = [
  [4700, 3300, 150, 430], [4850, 4080, 118, 420], [4760, 2700, 120, 340],
  [2700, 3500, 64, 900], [PIT[0], PIT[1], 40, 330], [3700, 900, 44, 780], [2300, 2000, 66, 520],
  [2020, 560, 36, 430], [640, 2700, 42, 640], [900, 1050, 28, 460], [800, 4200, 40, 320],
];

export const TIANQING_GEO = {
  REGION_SHAPES,
  PEAKS, AIRY: [], CLIFF_LINES: [], VALLEY, SECT: null, RIVERS: [], LAKES, ROADS,
  MARKET_WALL: null, BORDER,
  EDGE_RIVER: null, RIVER_REGION: null, HOME_REGION: 'dahuang', REACH_FROM: [4640, 3440], UPLAND,
  RIDGES: [PILLAR],
  SKY,
  // the light there is: the eye — and where something has eaten through the sky, the dark that comes down (蠹穴) [x, y, r]
  LAMP: { at: EYE, high: 130, holes: HOLES },
  // in by the hole in the broken end of the pillar's first piece, out by the one near its head (content/events/tianqing.js)
  POCKETS: { zhuxin: { at: CORE_IN, rock: [60, 3930, 1470, 4390], say: '頭頂上也是石頭。這根柱子是空的，可是沒有空到飛得起來。' } },
  // whoever falls here is brought back to 候門坡
  RESCUE: ['houmen'],
  CARRY_SAY: (s) => `醒過來的時候，你躺在一間石屋裡，身上蓋著一件舊披風，門外有水燒開的聲音。\n\n「撿回來的。」${s.flags.hm_met ? '雲娘' : '一個女人'}把一碗茶放在你手邊，「這一帶倒下的人，都是我撿。${s.flags.hm_met ? '你又重了。' : '你算輕的。'}」`,
  EDGE_SAY: { east: '再往東，是不周山。山太高了，飛不過去；往北原的路，在山腳下。' },
  // the houses at 候門坡 are built of what came off the pillar: black stone, roofed with slabs of it
  BUILD_PALETTE: { plaster: [128, 124, 122], wallCream: [140, 134, 128], tile: [66, 64, 70], tile2: [78, 76, 80], stone: [104, 102, 106], stoneDark: [72, 70, 76] },
};

// ── what lies on it, and how (by region; merged into the tables kept elsewhere) ──

/** Is (x, y) inside the pillar (its hollow)? The walls are worn a little in and out. */
const inCore = (x, y) => x > CORE.x0 && x < CORE.x1 && Math.abs(y - CORE.y) < CORE.half;

/** The ground of each region (terrain.js BASE). */
const ground = {
  xilu: (x, y) => {
    const n = fbm(x / 140, y / 140, 1410);
    return n > 0.6 ? T.HILL : n < 0.4 ? T.WASTE : T.GRASS;
  },
  houmen: (x, y) => (fbm(x / 120, y / 120, 1411) > 0.62 ? T.HILL : T.GRASS),
  daozhu: (x, y) => (fbm(x / 90, y / 90, 1412) > 0.6 ? T.HILL : T.WASTE),
  // the plain: short dry grass, and stones wherever stars have come down
  luoxing: (x, y) => {
    const n = fbm(x / 200, y / 200, 1413);
    return n > 0.66 ? T.HILL : n < 0.46 ? T.WASTE : T.GRASS;
  },
  butian: (x, y) => (fbm(x / 90, y / 90, 1414) > 0.64 ? T.HILL : T.WASTE),
  // the marsh: tussocks, mud between them (its pools: LAKES)
  leize: (x, y) => {
    const n = fbm(x / 80, y / 80, 1415);
    return n > 0.5 ? T.TALLGRASS : n < 0.38 ? T.SAND : T.GRASS;
  },
  duxue: (x, y) => (fbm(x / 110, y / 110, 1416) > 0.6 ? T.GRASS : T.WASTE),
  zhuyin: (x, y) => (fbm(x / 110, y / 110, 1417) > 0.6 ? T.HILL : T.WASTE),
  tianjiao: (x, y) => (fbm(x / 150, y / 150, 1418) > 0.5 ? T.GRASS : T.WASTE),
  zhuxin: (x, y) => (inCore(x, y) ? T.PAVED : T.CLIFF),
  dahuang: (x, y) => {
    const n = fbm(x / 260, y / 260, 1419);
    const m = fbm(x / 130, y / 130, 1420);
    if (m > 0.66) return T.HILL;
    return n < 0.5 ? T.WASTE : T.GRASS;
  },
};

/** Which trees (terrain.js TREE_MIX): what trees there are, are dead, and lean east. */
const DEAD = [['dead', 100]];
const trees = {
  xilu: [['dead', 70], ['pine', 30]], houmen: [['pine', 70], ['dead', 30]], daozhu: DEAD, luoxing: DEAD, butian: DEAD, leize: DEAD, duxue: DEAD,
  zhuyin: DEAD, tianjiao: DEAD, zhuxin: DEAD, dahuang: DEAD,
};

/** Settled ground sits level (height.js SETTLED): [height, roll]. */
const settled = { zhuxin: [40, 0.6] };

/** How much wild ground rolls (height.js ROLL). */
const roll = { xilu: 18, houmen: 8, daozhu: 14, luoxing: 13, butian: 4, leize: 5, duxue: 8, zhuyin: 8, tianjiao: 6, dahuang: 18 };

/** Under a mountain, the ground is the land's (art/worldview.js). */
const under = {
  xilu: T.WASTE, houmen: T.WASTE, daozhu: T.WASTE, luoxing: T.WASTE, butian: T.WASTE, leize: T.WASTE, duxue: T.WASTE, zhuyin: T.WASTE,
  tianjiao: T.WASTE, zhuxin: T.PAVED, dahuang: T.WASTE,
};

/** Nothing green grows here (terrain.js BARREN): where a bush would be, camel-thorn. */
const barren = Object.fromEntries(['xilu', 'houmen', 'daozhu', 'luoxing', 'butian', 'leize', 'duxue', 'zhuyin', 'tianjiao', 'zhuxin', 'dahuang'].map((id) => [id, true]));

/** A dead tree now and then in the open (terrain.js GROVE). */
const grove = { xilu: 0.02, houmen: 0.02, daozhu: 0.004, luoxing: 0.004, butian: 0.004, leize: 0.012, duxue: 0.01, zhuyin: 0.006, tianjiao: 0.002, dahuang: 0.012 };

/** What each region sounds like (audio/director.js PLACE). */
const sound = {
  xilu: 'lowsky', houmen: 'waitgate', daozhu: 'pillar', luoxing: 'starfall', butian: 'mendpit', leize: 'leize', duxue: 'duxue', zhuyin: 'zhuyin',
  tianjiao: 'skyfoot', zhuxin: 'pillarheart', dahuang: 'lowsky',
};

export const TIANQING_LAND_BASE = { ground, trees, settled, roll, under, grove, barren, sound };

/** This corner's own colours (art/worldview.js): everything a little yellow, under a sky the colour of old paper. */
export const TIANQING_PALETTE = {
  [T.GRASS]: { all: [196, 184, 146] },
  [T.TALLGRASS]: { all: [170, 162, 118] },
  [T.HILL]: { all: [176, 164, 142] },
  [T.WASTE]: { all: [164, 153, 138] },
  [T.SAND]: { all: [132, 124, 114] },
  [T.WATER]: { all: [98, 106, 122] },
  [T.PAVED]: { all: [92, 88, 90] },
  [T.TRAIL]: { all: [208, 194, 158] },
};

// ── places ──

/** The regions as places (map.js NODES). */
export const TIANQING_NODES = {
  xilu: {
    name: '不周西麓', kind: 'pass', qi: 1.3, danger: 2, secludeRisk: 0.25, at: [4860, 3950], label: [4800, 4130],
    desc: '不周山西邊的山腳。路從斷雲崖繞過來，到這裡就快沒有了。再往西，天一點一點低下去，顏色發黃，像放久了的紙。',
  },
  houmen: {
    name: '候門坡', kind: 'camp', qi: 2.1, danger: 0, at: [4640, 3420], label: [4650, 3560],
    desc: (s) => `斷柱腳下的一片緩坡。三間石屋，一爐茶，一盤下了${ago(s, 800)}年的棋，一堆不滅的火。住在這裡的人，都在等山頂上那道門開。`,
  },
  daozhu: {
    name: '倒柱脊', kind: 'ruins', qi: 1.8, danger: 3, secludeRisk: 0.3, at: onPillar(700), label: onPillar(2250, 230),
    desc: '倒下來的半截天柱。從候門坡腳下，一直躺到天邊，斷成三截。石頭是黑的，摸上去是溫的；柱身寬得能走車。',
  },
  luoxing: {
    name: '落星原', kind: 'plain', qi: 1.5, danger: 3, secludeRisk: 0.3, at: [2700, 3340], label: [2560, 3720],
    desc: '斷柱南邊的一大片平原，滿地都是石頭。這一帶的夜裡，天上沒有星，因為星都在地上：有的還亮著，有的只剩一個坑。',
  },
  butian: {
    name: '補天坑', kind: 'valley', qi: 2.0, danger: 3, secludeRisk: 0.25, at: [4080, 2290], label: [4150, 1800],
    desc: '一個四面是崖的大坑，只有西南邊有個口子。坑底堆著五堆石頭，青、赤、黃、白、黑，堆得整整齊齊，像是有人打算回來接著用。',
  },
  leize: {
    name: '雷澤', kind: 'marsh', qi: 1.9, danger: 4, secludeRisk: 0.5, at: [3230, 1440], label: [3700, 780],
    desc: '北邊的一片沼澤。水很淺，草墩子一個一個立在水裡。水面上一直有電光在走；悶悶的雷聲，是從水底下傳上來的。',
  },
  duxue: {
    name: '蠹穴', kind: 'ruins', qi: 1.7, danger: 4, secludeRisk: 0.5, at: [2160, 800], label: [2020, 300],
    desc: '天在這裡被什麼東西蛀穿了，一個洞挨著一個洞。洞裡漏下來的不是光，是夜：一塊一塊圓圓的黑，落在地上。',
  },
  zhuyin: {
    name: '燭陰谷', kind: 'valley', qi: 2.3, danger: 1, secludeRisk: 0.15, at: [660, 2700], label: [660, 3100],
    desc: '西邊的一道峽谷，南北走。走到中段，前面整面山壁上，是一隻眼睛。這一帶沒有太陽：牠睜著眼，就是白天；牠閉上眼，就是夜。',
  },
  tianjiao: {
    name: '天腳', kind: 'plain', qi: 2.6, danger: 1, secludeRisk: 0.1, at: [900, 1090], label: [1130, 1180],
    desc: '倒下的天柱，柱頭就在這裡。天跟著它一起下來，在這裡碰到了地。最後的一段路飛不過去，誰都得自己走。',
  },
  zhuxin: {
    name: '柱心', kind: 'cave', qi: 2.4, danger: 3, secludeRisk: 0.3, at: CORE_IN,
    desc: '倒下的天柱裡面是空的。石階鑿在右手邊的牆上，一級一級，橫著往前去：這根柱子立著的時候，人是從這裡走上天的。',
  },
  dahuang: {
    name: '大荒隅', kind: 'wilds', qi: 1.4, danger: 3, secludeRisk: 0.35, at: [3080, 1900], label: [2720, 1900],
    desc: '大荒的角落。石頭，短草，風。地上的影子全往東倒，又長又淡；往哪邊走，都看得見那根倒下的石柱橫在天底下，像一道山。',
  },
};

/** Buildings, places to walk up to (places.js STRUCTURES / POIS, for this map). */
const STRUCTURES = [
  // 不周西麓: the stone where the way begins
  { x: 4920, y: 3930, w: 18, h: 8, sprite: 'stele', block: false, name: '往西天低', landmark: true },
  // 候門坡: three houses of black stone, between the stump and the pillar's broken end
  { x: 4540, y: 3290, w: 72, h: 42, sprite: 'stonehut' },
  { x: 4690, y: 3264, w: 76, h: 44, sprite: 'stonehut', name: '候門坡', landmark: true },
  { x: 4816, y: 3344, w: 66, h: 40, sprite: 'stonehut' },
];

/** 候門坡: the fire, and about it the game of 圍棋 and the stove (and where those who sit at them sit). */
const FIRE = [4650, 3396];
const BOARD = [4556, 3408];
const STOVE = [4742, 3402];

/**
 * 落星原: where the stars you can read lie (the rest of the plain's have no names left: ../fallen.js).
 * Those of the people you knew, the earliest gone first; and out among them the few that tell a story.
 */
const STARS = [
  [2900, 3260], [2660, 3540], [2420, 3250], [2980, 3860], [2240, 3650], [3330, 3600],
  [3380, 3240], [1880, 3330], [2560, 3980], [3560, 3960], [1960, 3890], [2080, 2760],
  // (3.1: in a hundred years and more there are many of them)
  [3020, 3540], [2100, 3080], [3120, 2880], [1800, 3620], [2820, 4220], [3400, 4220], [2760, 2700], [1740, 2880], [4020, 3440],
  [1500, 3680], [2300, 2480], [3740, 4220], [1460, 3120], [4060, 3760], [1820, 2560], [1580, 3400], [1440, 2640], [4060, 4220],
];

/** Places you can walk up to (places.js POIS, for this map). What happens at each: content/events/tianqing.js. */
const POIS = [
  // 不周西麓: the way back to 北原, the stone
  { id: 'xl_road', region: 'xilu', x: 5140, y: 4006, name: '山腳的路', verb: '回北原', text: '路繞過不周山的腳，往東，是斷雲崖。' },
  { id: 'xl_stone', region: 'xilu', x: 4920, y: 3962, name: '路口的石頭', verb: '查看' },
  // 候門坡: the fire, the board, the stove, the room to rest in, the stump
  {
    id: 'hm_fire', region: 'houmen', x: FIRE[0], y: FIRE[1], name: '不滅的火', verb: '烤火', rest: true, auto: 170, sprite: 'hm_fire', glow: () => true, fire: true,
    text: (s) => `火堆裡沒有柴，也沒有炭，就是火。${yanAtBoard(s) ? '三個人裡來得最早的衍九說，他來的時候，它就在這裡了。' : '來得最早的那一個說過，他來的時候，它就在這裡了。'}`,
  },
  { id: 'hm_board', region: 'houmen', x: BOARD[0], y: BOARD[1], name: '棋盤', verb: '看棋', sprite: 'hm_board' },
  { id: 'hm_stove', region: 'houmen', x: STOVE[0], y: STOVE[1], name: '茶爐', verb: '查看', sprite: 'hm_stove' },
  {
    id: 'hm_shelf', region: 'houmen', x: 4816, y: 3392, name: '雲娘的架子', verb: '看看', action: 'shop', shop: 'houmen', sprite: 'hm_shelf',
    text: '石屋簷下的一排木架子，擺著幾樣丹藥，一捆傘骨，一疊粗陶碗。雲娘說，要什麼自己拿，靈石放在架子上就好。',
  },
  { id: 'hm_stump', region: 'houmen', x: 4770, y: 3180, name: '斷柱', verb: '往上看' },
  // 倒柱脊: the hole in the broken end of its first piece (in to 柱心)
  { id: 'dz_hole', region: 'daozhu', x: onPillar(BREAKS[0][0] + 34)[0], y: onPillar(BREAKS[0][0] + 34)[1], name: '斷面上的洞', verb: '走進去', sprite: 'pillar_hole' },
  { id: 'dz_top', region: 'daozhu', x: onPillar(760)[0], y: onPillar(760)[1], name: '柱身', verb: '查看' },
  // 落星原: the stars you can read (those of your own dead: as many as have gone, up to thirty) …
  ...STARS.slice(0, STAR_SLOTS).map(([x, y], i) => ({
    id: `ls_star_${i}`, region: 'luoxing', x, y, verb: '撿起來',
    name: '落星', rename: (s) => (starAt(s, i)?.torn ? '一個坑' : null),
    sprite: (s) => (starAt(s, i)?.torn ? 'star_pit' : 'star'),
    show: (s) => !!starAt(s, i), lit: (s) => !starAt(s, i)?.torn,
  })),
  // … your own place among them; and the ones that tell a story
  { id: 'ls_own', region: 'luoxing', x: 2700, y: 2990, name: '一個空坑', verb: '查看', sprite: 'star_own' },
  { id: 'ls_ge', region: 'luoxing', x: 3130, y: 4060, name: '有藥味的星', verb: '撿起來', sprite: 'star_burnt', lit: () => true },
  { id: 'ls_qing', region: 'luoxing', x: 2470, y: 2790, name: '一顆青色的星', verb: '查看', sprite: 'star_tall', lit: () => true },
  { id: 'ls_village', region: 'luoxing', x: 1800, y: 4090, name: '一片坑', verb: '查看', sprite: 'star_pits' },
  { id: 'ls_warm', region: 'luoxing', x: 3700, y: 3480, name: '還溫的星', verb: '查看', sprite: (s) => (s.flags.ls_warm_up ? 'star_ledge' : 'star_warm'), lit: (s) => !s.flags.ls_warm_up },
  { id: 'ls_snow', region: 'luoxing', x: 2240, y: 4120, name: '結霜的星', verb: '撿起來', sprite: 'star_frost', show: (s) => !s.flags.snow_star, lit: () => true },
  // 補天坑: the five heaps, and what is cut in the wall of the pit
  { id: 'bt_heaps', region: 'butian', x: 4160, y: 2170, name: '五堆石頭', verb: '查看', sprite: 'five_heaps' },
  { id: 'bt_wall', region: 'butian', x: 4240, y: 2010, name: '坑壁上的字', verb: '查看', sprite: 'wall_words' },
  // 雷澤: what drifts in to its shore
  { id: 'lz_drift', region: 'leize', x: 3390, y: 1436, name: '水邊的黑屑', verb: '查看', sprite: 'ink_drift' },
  // 大荒隅: the stones that measure the sky
  { id: 'dh_marks', region: 'dahuang', x: 2820, y: 1700, name: '量天的石頭', verb: '查看', sprite: 'sky_marks' },
  // 燭陰谷: before the eye
  { id: 'zy_eye', region: 'zhuyin', x: EYE[0] + 60, y: EYE[1] + 96, name: '眼睛', verb: '查看', auto: 150 },
  // 天腳: the sky; the hole near the pillar's head (out of 柱心, and in again)
  { id: 'tj_sky', region: 'tianjiao', x: 640, y: 950, name: '天', verb: '伸手' },
  { id: 'tj_hole', region: 'tianjiao', x: onPillar(4080, -132)[0], y: onPillar(4080, -132)[1], name: '柱身上的洞', verb: '走進去', sprite: 'pillar_crack' },
  { id: 'tj_letter', region: 'tianjiao', x: 742, y: 852, name: '正著的字', verb: '查看', show: (s) => !!s.flags.yn_letter },
  // 柱心: its two ends
  { id: 'zx_in', region: 'zhuxin', x: CORE.x1 - 40, y: CORE.y, name: '洞口', verb: '走出去', sprite: 'light_hole', glow: () => true, lit: () => true },
  { id: 'zx_names', region: 'zhuxin', x: 960, y: CORE.y - 40, name: '牆上的石階', verb: '查看', sprite: 'stair_names' },
  { id: 'zx_rings', region: 'zhuxin', x: 560, y: CORE.y - 40, name: '一圈一圈的印子', verb: '查看', sprite: 'wall_rings' },
  { id: 'zx_out', region: 'zhuxin', x: CORE.x0 + 40, y: CORE.y, name: '透光的洞', verb: '走出去', sprite: 'light_hole', glow: () => true, lit: () => true },
];

/** Out in the open and dark: the eye shut (by night, or in a blink). By night alone. (Inside the pillar the plain is far off.) */
const outInTheDark = (s) => isDark(s) && s.player?.loc !== 'zhuxin';
const byNight = (s) => lidAt(s.tod ?? 12) < 0.4 && s.player?.loc !== 'zhuxin';

/**
 * What is out here (content/foes.js). 天蠹 are always in the dark that comes down through the holes of 蠹穴, and in the
 * hollow of the pillar; elsewhere only while the eye is shut (and wherever you are when it blinks, some may find you:
 * world/explore.js). The heaps of stone on the pillar and in 補天坑 are only heaps until you come close.
 */
const BEASTS = [
  { id: 'tq_du_a', kind: 'tian_du', n: 3, title: '天蠹', x: 2290, y: 590, r: 74, respawn: 6, power: 1950 },
  { id: 'tq_du_b', kind: 'tian_du', n: 2, title: '天蠹', x: 2130, y: 430, r: 66, respawn: 6, power: 1250 },
  { id: 'tq_du_c', kind: 'tian_du', n: 2, title: '天蠹', x: 2070, y: 740, r: 66, respawn: 6, power: 1250 },
  { id: 'tq_du_e', kind: 'tian_du', n: 3, title: '天蠹', x: 800, y: 4200, r: 60, respawn: 6, power: 1700 },
  { id: 'tq_du_f', kind: 'tian_du', n: 2, title: '天蠹', x: 440, y: 4200, r: 50, respawn: 6, power: 1250 },
  { id: 'tq_du_g', kind: 'tian_du', n: 3, title: '天蠹', x: 3080, y: 2960, r: 150, respawn: 4, power: 1900, cond: outInTheDark },
  { id: 'tq_du_h', kind: 'tian_du', n: 3, title: '天蠹', x: 2240, y: 3060, r: 150, respawn: 4, power: 1900, cond: outInTheDark },
  { id: 'tq_du_i', kind: 'tian_du', n: 3, title: '天蠹', x: 1400, y: 1500, r: 150, respawn: 4, power: 1900, cond: outInTheDark },
  { id: 'tq_du_j', kind: 'tian_du', n: 3, title: '天蠹', x: 2620, y: 2120, r: 150, respawn: 4, power: 1900, cond: outInTheDark },
  { id: 'tq_dumu', kind: 'du_mu', title: '天蠹母', x: DEN[0], y: DEN[1], r: 40, respawn: 90, power: 3700 },
  { id: 'tq_xh_a', kind: 'xing_hai', n: 2, title: '星骸', x: 2200, y: 2620, r: 110, respawn: 5, power: 3000, cond: byNight },
  { id: 'tq_xh_b', kind: 'xing_hai', title: '星骸', x: 2840, y: 2720, r: 110, respawn: 5, power: 2400, cond: byNight },
  { id: 'tq_xh_c', kind: 'xing_hai', title: '星骸', x: 3680, y: 3740, r: 110, respawn: 5, power: 2400, cond: byNight },
  { id: 'tq_xh_d', kind: 'xing_hai', title: '星骸', x: 1700, y: 3640, r: 110, respawn: 5, power: 2400, cond: byNight },
  { id: 'tq_xh_e', kind: 'xing_hai', title: '星骸', x: 2720, y: 3780, r: 110, respawn: 5, power: 2400, cond: byNight },
  { id: 'tq_lm_a', kind: 'lei_mang', title: '雷蟒', x: 3420, y: 1406, r: 30, respawn: 8, power: 2500 },
  { id: 'tq_lm_b', kind: 'lei_mang', title: '雷蟒', x: 3060, y: 1356, r: 30, respawn: 8, power: 2500 },
  { id: 'tq_lm_c', kind: 'lei_mang', title: '雷蟒', x: 3880, y: 1396, r: 30, respawn: 8, power: 2500 },
  { id: 'tq_lm_d', kind: 'lei_mang', title: '雷蟒', x: 2752, y: 962, r: 30, respawn: 8, power: 2500 },
  { id: 'tq_lm_e', kind: 'lei_mang', title: '雷蟒', x: 4260, y: 680, r: 30, respawn: 8, power: 2500 },
  { id: 'tq_leishou', kind: 'lei_shou', title: '雷獸', x: 4580, y: 1440, r: 60, respawn: 90, power: 3900 },
  { id: 'tq_sl_a', kind: 'shi_lei', title: '石儡', x: 2020, y: 1580, r: 20, respawn: 8, power: 1600 },
  { id: 'tq_sl_b', kind: 'shi_lei', title: '石儡', x: 3140, y: 2420, r: 20, respawn: 8, power: 1600 },
  { id: 'tq_sl_c', kind: 'shi_lei', title: '石儡', x: 3380, y: 2300, r: 20, respawn: 8, power: 1600 },
  { id: 'tq_sl_d', kind: 'shi_lei', title: '石儡', x: 4240, y: 2360, r: 20, respawn: 8, power: 1600, loot: [[0.8, 'wuseshi', 1]] },
  { id: 'tq_sl_e', kind: 'shi_lei', title: '石儡', x: 3950, y: 2190, r: 20, respawn: 8, power: 1600, loot: [[0.8, 'wuseshi', 1]] },
];

export const TIANQING_PLACES = { STRUCTURES, POIS, BEASTS };

// ── who lives here ──

/** The people of 天傾 (world/npcs.js NAMED). */
export const TIANQING_PEOPLE = {
  yan_jiu: {
    name: '衍九', title: '退了位的皇帝', gender: '男', age: 2111, realm: 5, stage: 3, loc: 'houmen',
    // ((3.2) at the board; by the water of 雷澤, waiting for you; or gone: world/yanjiu.js)
    bio: (s) => {
      const end = yanEndOf(s);
      const who = '大衍第九個皇帝。在位五十年，忽然有一天沒有去上朝，往西走了。';
      if (end) return `${who}他在候門坡等門開，等了${ago({ day: end.day }, 1400)}年。${{ star: '門還沒有開，他先走了，走在一個書上沒有寫的日子。', stone: '你渡化神雷劫的那一天，他從雲裡走下來，沒有走回去。', old: '三千四百零一年五月，門還沒有開，他自己的那一天先到了。' }[end.how]}`;
      if (yanWaits(s)) return `${who}他在候門坡等門開，等了${ago(s, 1400)}年。現在他不等門了。他在雷澤的水邊，等一道雷，和你。`;
      return `${who}他在候門坡等門開，等了${ago(s, 1400)}年。知道自己還剩多少年，一年也不差。`;
    },
  },
  bu_qiao: {
    name: '不鞘', title: '天劍宗的太上長老', gender: '男', age: 1452, realm: 5, stage: 1, loc: 'houmen',
    bio: (s) => `天劍宗輩分最高的人，宗裡已經沒有人記得他還活著。他的劍沒有鞘。在候門坡等了${ago(s, 900)}年，一步棋要想三年。`,
  },
  yun_niang: {
    name: '雲娘', title: '煮茶的人', gender: '女', age: 712, realm: 5, stage: 0, loc: 'houmen',
    bio: (s) => `候門坡煮茶的女人，來了${ago(s, 300)}多年。倒在這一帶的人，都是她撿回來的。她在等一個從天上的縫裡走進去的人。`,
  },
};

// ── the rest of how it lives (by region; merged into the tables kept elsewhere) ──

/** Which herbs grow where, and how many spots (places.js GATHER). */
const gather = {
  xilu: { n: 4, give: [[70, 'xueshen', 1, 2], [30, 'ningqi_grass', 1, 2]] },
  dahuang: { n: 8, give: [[70, 'ningqi_grass', 2, 3], [30, 'longxu_grass', 1, 2]] },
  leize: { n: 6, give: [[60, 'longxu_grass', 1, 2], [40, 'ningqi_grass', 2, 3]] },
};

/** How far you walk before something may happen, and how likely it is (world/explore.js ENCOUNTER). */
const encounter = {
  xilu: [1300, 0.3], houmen: [1600, 0.3], daozhu: [1100, 0.35], luoxing: [1200, 0.4], butian: [1100, 0.3], leize: [1100, 0.4], duxue: [1000, 0.4],
  zhuyin: [1200, 0.3], tianjiao: [1200, 0], zhuxin: [1000, 0.3], dahuang: [1200, 0.4],
};

/** What you notice as you walk (world/explore.js; by region, before the lines kept by kind of place). */
const ambient = {
  xilu: ['你的影子拖在身後，很長，一直拖回你來的那條路上。', '風從西邊吹過來，帶著一點點舊書的味道。', '往西看，天一點一點低下去。'],
 houmen: [['棋盤那邊，兩個人都沒有動。', yanAtBoard], ['不鞘看著棋盤。他對面的那塊石頭，空著。', (s) => !yanAtBoard(s)], '爐上的水開了。雲娘沒有起身，水自己靜了下來。', '火堆裡沒有柴。火還在燒。'],
  daozhu: ['腳下的石頭是溫的。', '風吹過柱身上的凹槽，嗚嗚地響，一節一節地遠了。', '石頭上有一道一道鑿過的痕跡，順著柱身，一直往西北去。'],
  luoxing: ['腳邊有一塊石頭，半埋在土裡，灰撲撲的。', '你踩到一個淺坑。坑是空的，邊上的土還是鬆的。', '風從平原上吹過去，沒有聲音。'],
  butian: ['五堆石頭，青、赤、黃、白、黑。黃的那一堆，剩得最少。', '坑壁上有字，很淺，被人用手摸過很多遍。', '石頭滾了一塊下來，自己停住了。'],
  leize: ['電光在水面上走，走到草墩子邊上，拐了個彎。', '悶悶的一聲，是從水底下傳上來的。', '水面上漂著一層黑屑，風一吹，聚成一小片，又散了。'],
  duxue: ['頭頂上沙沙地響，像有很多很小的嘴，在咬東西。', '一片薄薄的東西飄下來，落在你肩上。你伸手去拿，它碎了。', '你走進一塊圓圓的黑裡，抬頭，看見一顆星。'],
  zhuyin: ['光迎面照過來，你瞇起了眼。', '風一進一出，很慢。這條峽谷，好像在喘氣。', '山壁被照得發紅，連石縫裡的草都是紅的。'],
  tianjiao: ['天就在前面，近得不像天。', '有一點聲音，沙沙的，像有人在很遠的地方翻書。', '地上有幾片碎掉的天，黃黃的，邊上捲了起來。'],
  zhuxin: ['你的腳步聲往前走，走了很久才回來。', '牆上的石階橫著往前去，一級一級，磨得中間凹了下去。', '黑的地方，有很小很小的聲音，在咬東西。'],
  dahuang: ['石頭的影子都往東倒，又長又淡。', '風很大，草貼著地面，沒有一根是直的。', '遠遠的，那根倒下的石柱橫在天底下，像一道山。'],
};

/** Where the three of 候門坡 are through the day (world/people.js ROUTINES): two at the board, one at the stove. */
/** (3.2) Where 衍九 waits for you, if it comes to that: a dry place by the water of 雷澤, a few steps from the black scales. */
const WATER_SIDE = [3430, 1476];
const routines = {
  yan_jiu: { houmen: [[0, [4604, 3300], 'home'], [5, [BOARD[0] - 30, BOARD[1] + 2], 'sit'], [20.5, [FIRE[0] - 34, FIRE[1] + 6], 'sit'], [23, [4604, 3300], 'home']], leize: [[0, WATER_SIDE, 'sit']] },
  bu_qiao: { houmen: [[0, [BOARD[0] + 30, BOARD[1] + 2], 'sit'], [20.5, [FIRE[0] + 6, FIRE[1] + 30], 'sit'], [23, [BOARD[0] + 30, BOARD[1] + 2], 'sit']] },
  yun_niang: { houmen: [[0, [4746, 3278], 'home'], [5, [STOVE[0] - 30, STOVE[1] + 4], 'sit'], [20.5, [FIRE[0] + 36, FIRE[1] + 4], 'sit'], [23, [4746, 3278], 'home']] },
};
const spots = {
  yan_jiu: { houmen: [BOARD[0] - 30, BOARD[1] + 2], leize: WATER_SIDE },
  bu_qiao: { houmen: [BOARD[0] + 30, BOARD[1] + 2] },
  yun_niang: { houmen: [STOVE[0] - 30, STOVE[1] + 4] },
};

/** Looking around properly (content/events/generic.js): what you find, by region. */
const flavor = {
  xilu: ['你在山腳下坐了一會兒。回頭看，不周山黑沉沉地立在東邊，斷口朝天。從這一面看，它不像一座山，像一根柱子的根。'],
  houmen: ['你在坡上走了一圈。三間石屋的門都朝著東邊開，朝著斷柱，朝著山頂上那道看不見的門。'],
  daozhu: ['你在柱身上走了一段。這根柱子倒下來以前，是立著的。你現在走的這一段路，本來是往上的。'],
  luoxing: ['你蹲下來看一塊石頭。它很普通，灰的，邊上有一圈燒過的痕跡。你把手放上去，它是涼的，涼得像已經放了很久。'],
  butian: ['你繞著坑底走了一圈。每一堆石頭旁邊，都有一個淺淺的窩，是磨出來的。有人在這裡，磨過很多很多石頭。'],
  leize: ['你在草墩子上站了一會兒。電光從你腳邊游過去，像一條很細的蛇，沒有理你。'],
  duxue: ['你抬頭看了很久。洞的邊上毛毛的，一層一層，像是被撕開的。洞後面是黑的，黑裡有幾點星。'],
  zhuyin: ['你靠著山壁坐下。石頭是暖的，貼著背，一起一伏。你數了數：它一起一伏一次，你喘了二十口氣。'],
  tianjiao: ['你在這裡站了很久，沒有再往前走。天太近了，近得你不敢大聲說話。'],
  zhuxin: ['你沿著牆上的石階往前走了一段。石階很窄，只站得下半隻腳。它不是讓人走著往前去的，是讓人爬著往上去的。'],
  dahuang: ['你在大石頭背後找到一個避風的地方。石頭上有人刻過一道一道的記號，數到一百多，就沒有了。'],
};
const loot = {
  xilu: [['maybe', 0.3, [['item', 'xueshen', 1]]]],
  houmen: [['mind', 2]],
  daozhu: [['insight', 1]],
  luoxing: [['insight', 1]],
  butian: [['insight', 1]],
  leize: [['maybe', 0.3, [['item', 'longxu_grass', 1]]]],
  duxue: [['insight', 1]],
  zhuyin: [['mind', 2]],
  tianjiao: [['insight', 2]],
  zhuxin: [['insight', 1]],
  dahuang: [['maybe', 0.3, [['item', 'ningqi_grass', 1]]]],
};

/** The air of each region in the 3D world (art/world3d.js MOODS): all of it yellowed; dark by 蠹穴, black inside the pillar. */
const moods = {
  xilu: { tint: [0.96, 0.9, 0.76], amount: 0.22, dim: 1, motes: null },
  houmen: { tint: [0.98, 0.89, 0.74], amount: 0.2, dim: 1.02, motes: null },
  daozhu: { tint: [0.93, 0.87, 0.75], amount: 0.24, dim: 0.99, motes: null },
  luoxing: { tint: [0.93, 0.87, 0.78], amount: 0.26, dim: 0.98, motes: null },
  butian: { tint: [0.92, 0.86, 0.76], amount: 0.24, dim: 0.98, motes: null },
  leize: { tint: [0.74, 0.76, 0.85], amount: 0.36, dim: 0.9, motes: null },
  duxue: { tint: [0.66, 0.62, 0.6], amount: 0.42, dim: 0.8, motes: 'ash' },
  zhuyin: { tint: [1, 0.78, 0.58], amount: 0.34, dim: 1.04, motes: 'dust' },
  tianjiao: { tint: [0.98, 0.93, 0.8], amount: 0.36, dim: 1.05, motes: null },
  zhuxin: { tint: [0.34, 0.31, 0.33], amount: 0.6, dim: 0.52, sun: 0.3, motes: 'dust' },
  dahuang: { tint: [0.94, 0.88, 0.75], amount: 0.24, dim: 1, motes: null },
};

/** (world/weather.js) No rain falls here, no snow: the sky is too low to hold any. Over 雷澤, always lightning. */
const still = { ...Object.fromEntries(Object.keys(TIANQING_NODES).map((id) => [id, true])), leize: 'thunder' };

/** Where its breath does not reach you (world/explore.js): by the fire at 候門坡, inside the pillar. (And in the pillar's lee.) */
const shelter = { houmen: true, zhuxin: true };

/** What you notice by night here (world/explore.js): there is no moon, and no owl. */
const nightAmbient = Object.fromEntries(Object.keys(TIANQING_NODES).filter((id) => id !== 'zhuxin').map((id) => [id, [
  '天上什麼也沒有。沒有月亮，也沒有星。',
  '遠處的地上有一點光，過了一會兒，又有一點。',
  '黑的地方，有東西沙沙地在動。',
  '風停了。牠睡著了。',
]]));

export const TIANQING_LAND = { ...TIANQING_LAND_BASE, gather, routines, spots, encounter, ambient, nightAmbient, flavor, loot, moods, still, shelter };
