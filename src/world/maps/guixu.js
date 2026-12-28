// 無盡海・歸墟一帶 (2.2「擺渡人」, docs/2.2擺渡人做法.md 第一節): far out on the sea, east of 望潮一帶 — a map that
// is sea on every side. In the north-west the 浮島, a scatter of wooded isles whose trees walk; in the north 鯨落,
// where a whale the size of a town sank and its bones came up as an island (上官家's bone-pickers camp under the
// ribs; the 樓船 from 望潮港 puts in at their pier); in the middle 鰲背島, the forest grown on the back of a sleeping
// 鰲, its head to the east and the sea at its mouth always turning; south of it a ring of stone pillars standing out
// of the water (石柱圈), and in their middle, at low water, a stair going down — to 沉城, the city that sank on its
// way to 歸墟. In the south-west, open sea that on the night of the full moon is not (海市). And in the east, 歸墟:
// where the sea goes down into the dark. A rim of reefs round it can be walked; past them nothing flies or swims
// (world/air.js, explore.js: DEEP), and the reef further in, where someone sits, is 2.3's.
//
// Laid down once, here, with what 2.3 would need (歸墟's rim, the reef in the dark, the dark itself); (2.3「歸墟」,
// docs/2.3歸墟做法.md 一) and 墟底, at the bottom of it: a place down under the sea like 沉城, in the dark where no eye
// from the rim reaches — only the ferryman's boat goes down to it, and after that, you yourself from the rim's edge.
// Region ids are this map's own.

import { T } from '../geo.js';
import { fbm } from '../noise.js';
import { liesHere } from '../stars.js';
import { ago } from '../../core/calendar.js';
import { about, since } from '../when.js';

// ── the land ──

/** Where the sea goes down into the dark: an ellipse, its middle out past the east edge of the world. */
const DEEP = {
  at: [5300, 2300],
  r: [1500, 2700],
  say: '海水在這裡往下流——不是往前，是往下，流進一片黑裡。一股往下拉的力道把你推了回來，像大江推回想飛過去的人。',
};
/** The rim of reefs round 歸墟: out to this many times its size. */
const RIM = 1.12;
/** Where the reefs of the rim surely stand (its landing), and the reef further in (2.3: someone sits on it). */
const RIM_AT = [3690, 2300];
const INNER = [4250, 2300];
/** 沉城, down under the sea (in the dark, out of sight of the rim): its middle, and its stair up. */
const CHEN = [4880, 1500];
/**
 * (2.3) 墟底, at the bottom of 歸墟 (in the dark, out of sight of the rim): a long slope of black going down to the
 * east, where the last of the 天河's water runs out. Where the ferryman's boat comes down (and waits), and the deepest
 * place, where the water runs out (墨色的你: content/events/xu.js).
 */
const XUDI = [4800, 3205];
export const XU_BOAT = [4540, 3170];
export const XU_END = [5060, 3235];
/** Its ground, as lobes [cx, cy, rx, ry]: where the boat comes down, the slope, the deepest place. */
const XU_LOBES = [[4560, 3172, 118, 90], [4820, 3205, 300, 118], [XU_END[0], XU_END[1], 110, 100]];
/**
 * The last of the 天河's water: a shallow thread of silver down the slope, from where the boat comes down to where it
 * runs out (geo.js THREAD; art/worldview.js draws it; you walk in it — it is a hand deep).
 */
export const XU_WATER = [[4500, 3168], [4566, 3176], [4640, 3208], [4720, 3220], [4810, 3206], [4900, 3228], [4990, 3236], [5040, 3238]];
/** 海市: the open sea that on its night is not. */
const SHI = [1250, 3350];
/** 石柱圈: the ring of stone pillars south of 鰲背島, the stair in their middle. */
const RING = [2300, 3120];
/**
 * (2.2) 鰲背島's warm spring, the breath of the 鰲 under it (content/events/guixu_places.js ab_spring): sit within
 * this of it, and the 靈氣 is this much the thicker (world/map.js nodeQi).
 */
export const AOBEI_SPRING = { at: [2150, 2390], r: 180, qi: 0.4 };

/** The isles, each as lobes [cx, cy, rx, ry] (its shore wanders a little in and out of them). */
const FUDAO = [[1050, 1100, 330, 230], [600, 760, 150, 100], [1520, 780, 160, 110], [700, 1520, 170, 120], [1450, 1480, 140, 100]];
const JINGLUO = [[2600, 650, 480, 150], [2110, 630, 170, 150], [3130, 660, 110, 60]];
/** 鰲背島: its shell (the forest), the neck and the head to the east, four flippers, a tail. */
const SHELL = [2300, 2300, 640, 400];
const AOBEI = [SHELL, [2900, 2295, 160, 95], [3060, 2290, 190, 120], [1820, 2000, 210, 120], [1820, 2600, 210, 120], [2760, 1960, 210, 115], [2760, 2640, 210, 115], [1600, 2310, 130, 70]];

const ellE = (cx, cy, rx, ry, x, y) => Math.hypot((x - cx) / rx, (y - cy) / ry);

/** How far (x, y) is from a line of points. */
function lineDist(pts, x, y) {
  let d = Infinity;
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1];
    const [bx, by] = pts[k];
    const L2 = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2));
    d = Math.min(d, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
  }
  return d;
}

/** Is (x, y) on one of the lobes of an isle (its shore wobbling by wob)? */
function onIsle(lobes, x, y, seed, wob = 0.18) {
  let e = Infinity;
  for (const [cx, cy, rx, ry] of lobes) e = Math.min(e, ellE(cx, cy, rx, ry, x, y));
  return e < 1 - wob / 2 + wob * fbm(x / 110, y / 110, seed);
}

/**
 * Regions, in priority order (the first shape containing a cell owns it): down under the sea first, then the
 * ring of pillars and the market's sea, the isles, the rim of 歸墟 (a band round it), and the open sea — which
 * is everything else, 歸墟 itself with it.
 */
const REGION_SHAPES = [
  { id: 'gx_chencheng', circle: [CHEN[0], CHEN[1], 300] },
  { id: 'gx_xudi', ellipse: [XUDI[0], XUDI[1], 480, 260] },
  { id: 'gx_shizhu', circle: [RING[0], RING[1], 230] },
  { id: 'gx_haishi', circle: [SHI[0], SHI[1], 330] },
  { id: 'jingluo', ellipse: [2550, 640, 760, 380] },
  { id: 'fudao', ellipse: [1050, 1150, 760, 620] },
  { id: 'aobei', ellipse: [2420, 2300, 1060, 560] },
  { id: 'gx_rim', ring: [DEEP.at[0], DEEP.at[1], DEEP.r[0], DEEP.r[1], RIM] },
  { id: 'gx_sea', default: true },
];

/** Rock: [cx, cy, rx, ry, 'pillar']. The pillars of 石柱圈, standing up out of their ring; stacks off 鰲背島's head and in the rim. */
const PEAKS = [
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => [RING[0] + 168 * Math.cos((k * Math.PI) / 4 + 0.3), RING[1] + 168 * Math.sin((k * Math.PI) / 4 + 0.3), 20, 16, 'pillar']),
  [3330, 2160, 30, 24, 'pillar'],
  [3600, 1700, 34, 26, 'pillar'],
  [3610, 2900, 30, 24, 'pillar'],
];

/** The tidal flats (flat: sand over the sea, bare at low water): from 鰲背島's south beach out to the pillars, and inside their ring. */
const ROADS = [
  { kind: 'flat', width: 90, pts: [[2300, 2690], [2310, 2850], [2300, 3000]] },
  { kind: 'flat', width: 210, pts: [[2250, 3120], [2350, 3120]] },
  // 鯨落: the bone-pickers' pier, where the 樓船 ties up; a trail along the spine
  { kind: 'pier', width: 28, pts: [[2560, 790], [2560, 1000]] },
  { kind: 'trail', width: 26, pts: [[2140, 640], [2400, 660], [2700, 640], [3000, 660]] },
  // 鰲背島: from the west beach in under the trees to the warm spring, and on to the head
  { kind: 'trail', width: 24, pts: [[1660, 2310], [1950, 2290], [2250, 2240], [2450, 2230], [2750, 2280], [3000, 2290], [3150, 2290]] },
];

/** The edge: none of the world's — sea on every side (and in the east, 歸墟). */
const BORDER = { north: -9999, south: 99999, gaps: [] };

/**
 * The lie of the land: 鰲背島's shell a long low dome, its head lifted; 鯨落 a hump of bone; the 浮島 low and
 * wooded; the reefs barely out of the water.
 */
const UPLAND = [
  [2300, 2300, 70, 480], [3060, 2290, 34, 190], [1820, 2000, 12, 160], [1820, 2600, 12, 160], [2760, 1960, 14, 160], [2760, 2640, 14, 160],
  [2600, 650, 16, 380], [2110, 630, 22, 160],
  [1050, 1100, 26, 280], [600, 760, 12, 150], [1520, 780, 14, 160], [700, 1520, 12, 160], [1450, 1480, 10, 140],
  [RIM_AT[0], RIM_AT[1], -6, 500], [4300, 600, -6, 600], [4300, 4000, -6, 600], [INNER[0], INNER[1], -4, 200],
  [600, 2500, -4, 300], [SHI[0], SHI[1], -6, 400], [RING[0], RING[1], -6, 260],
  // (2.3) 墟底: down to the east, where the water runs out
  [XU_LOBES[0][0], XU_LOBES[0][1], -0.5, 130], [XU_LOBES[1][0] - 120, XU_LOBES[1][1], -2.5, 110], [XU_LOBES[1][0] + 120, XU_LOBES[1][1], -4.5, 110], [XU_END[0], XU_END[1], -6.5, 130],
];

export const GUIXU_GEO = {
  REGION_SHAPES,
  PEAKS, AIRY: [], CLIFF_LINES: [], VALLEY: null, SECT: null, RIVERS: [], LAKES: [], ROADS,
  MARKET_WALL: null, BORDER,
  SEA_REGION: 'gx_sea',
  ISLES: true,
  DEEP,
  // 沉城: in by the stair at 石柱圈, out by it (content/events/guixu.js); the whole of the sea over your head —
  // (2.3) and 墟底: down on the ferryman's boat, or (歸墟 knowing you) yourself from the rim's edge (content/events/xu.js)
  POCKETS: {
    gx_chencheng: { at: CHEN, say: '頭頂上是整片海。你飛不出去。' },
    gx_xudi: { at: [XU_BOAT[0] + 70, XU_BOAT[1] + 6], say: '頭頂上，海水一層一層往下流。你飛不起來：它把什麼都往下帶。' },
  },
  // (2.3) the last of the 天河's water, down 墟底's slope
  THREAD: { region: 'gx_xudi', pts: XU_WATER, width: 12 },
  // 海市: its stones bare only on the night of the full moon (world/tide.js sunkCovers)
  SUNK: { region: 'gx_haishi', when: 'fullmoon' },
  // off the west edge, back over the open sea to 望潮一帶 (content/events/guixu.js gx_far)
  FAR: { side: 'west', event: 'gx_far' },
  // nobody fishes here: whoever is pulled out of the sea is pulled out by the bone-pickers
  RESCUE: ['jingluo'],
  RESCUE_SAY: '你眼前一黑。……醒過來的時候，你躺在一條小船的船底，身上壓著幾根鯨骨。拾骨人把你從海裡撈了上來，送回了鯨落。「海上撿到的東西都歸我，」他說，「人除外。」',
  EDGE_SAY: {
    north: '再往外，是望不到頭的海。',
    south: '再往外，是望不到頭的海。風一陣比一陣大，你不敢再往外飛了。',
    east: '再往外，是望不到頭的海。',
  },
  // the bone-pickers build of driftwood and bone, under tarred sailcloth (art/gl/buildings.js)
  BUILD_PALETTE: { plaster: [222, 218, 206], wallCream: [214, 208, 194], tile: [58, 60, 66], tile2: [70, 70, 74], stone: [204, 200, 188], stoneDark: [140, 138, 132] },
  HOME_REGION: 'gx_sea', REACH_FROM: [2600, 650], UPLAND,
};

// ── what lies on it, and how (by region; merged into the tables kept elsewhere) ──

/** The ground of each region (terrain.js BASE): out on the water it is water, but for the isles and the reefs. */
const ground = {
  // 沉城: its streets, and the rock the sea pressed in round it
  gx_chencheng: (x, y) => (Math.hypot(x - CHEN[0], y - CHEN[1]) < 235 ? (fbm(x / 60, y / 60, 1316) > 0.66 ? T.WASTE : T.PAVED) : T.CLIFF),
  // (2.3) 墟底: bare black ground sloping east, rock round it; the bed of the 天河's last water, sand
  gx_xudi: (x, y) => {
    if (!onIsle(XU_LOBES, x, y, 1323, 0.16)) return T.CLIFF;
    if (lineDist(XU_WATER, x, y) < 22) return T.SAND;
    return fbm(x / 64, y / 64, 1324) > 0.64 ? T.SAND : T.WASTE;
  },
  // 石柱圈: a ring of reef round a pool (the pool a flat at low water: ROADS)
  gx_shizhu: (x, y) => {
    const d = Math.hypot(x - RING[0], y - RING[1]);
    return d >= 120 && d < 200 ? T.SAND : T.WATER;
  },
  // 海市: flagstones, worn smooth (bare only on its night: SUNK)
  gx_haishi: (x, y) => (Math.hypot(x - SHI[0], y - SHI[1]) < 250 + 30 * fbm(x / 60, y / 60, 1314) ? (fbm(x / 50, y / 50, 1315) > 0.7 ? T.WASTE : T.PAVED) : T.WATER),
  // 鯨落: bone, and the grass that has taken hold between the bones
  jingluo: (x, y) => (onIsle(JINGLUO, x, y, 1312, 0.14) ? (fbm(x / 80, y / 80, 1313) > 0.62 ? T.TALLGRASS : T.WASTE) : T.WATER),
  fudao: (x, y) => {
    if (!onIsle(FUDAO, x, y, 1310)) return T.WATER;
    const n = fbm(x / 90, y / 90, 1311);
    return n > 0.5 ? T.FOREST : n > 0.38 ? T.TALLGRASS : T.GRASS;
  },
  aobei: (x, y) => {
    if (!onIsle(AOBEI, x, y, 1318, 0.12)) return T.WATER;
    const n = fbm(x / 100, y / 100, 1319);
    if (ellE(...SHELL, x, y) < 0.82) return n > 0.62 ? T.DEEP : n > 0.36 ? T.FOREST : T.GRASS;
    return n > 0.6 ? T.HILL : n > 0.42 ? T.TALLGRASS : T.GRASS;
  },
  // 歸墟's rim: reefs wherever the noise runs high, and surely at its landing
  gx_rim: (x, y) => {
    if (Math.hypot(x - RIM_AT[0], y - RIM_AT[1]) < 100 + 40 * fbm(x / 50, y / 50, 1321)) return T.SAND;
    return fbm(x / 70, y / 70, 1317) > 0.58 ? T.SAND : T.WATER;
  },
  // the open sea: water — but a lone reef out west, where a flier coming in might stand; and the reef in the dark
  gx_sea: (x, y) => {
    if (Math.hypot(x - 620, y - 2500) < 70 + 24 * fbm(x / 40, y / 40, 1320)) return T.SAND;
    if (Math.hypot(x - INNER[0], y - INNER[1]) < 76) return T.HILL;
    return T.WATER;
  },
};

/** Which trees (terrain.js TREE_MIX). */
const trees = {
  gx_chencheng: [['dead', 100]],
  gx_xudi: [['dead', 100]],
  gx_shizhu: [['dead', 100]],
  gx_haishi: [['dead', 100]],
  jingluo: [['dead', 100]],
  fudao: [['leaf', 55], ['pine', 45]],
  aobei: [['pine', 45], ['leaf', 35], ['bamboo', 20]],
  gx_rim: [['dead', 100]],
  gx_sea: [['dead', 100]],
};

/**
 * Settled ground sits level (height.js SETTLED): [height, roll]. 海市's stones lie just over the highest tide (the sea's
 * sheet goes up to −8.6: on their night not a wave on them; any other time they lie down on the sea floor, art/gl/env.js
 * sink, and in the flat picture the sea is painted over them); 石柱圈's sand; 沉城's streets.
 */
const settled = { gx_haishi: [-8, 0], gx_shizhu: [-7, 0], gx_chencheng: [-4, 1] };

/** How much wild ground rolls (height.js ROLL). */
const roll = { fudao: 8, aobei: 10, jingluo: 4, gx_rim: 2, gx_sea: 2, gx_xudi: 1.5 };

/** Under a mountain, the ground is the land's (art/worldview.js). */
const under = {
  gx_chencheng: T.PAVED, gx_shizhu: T.SAND, gx_haishi: T.PAVED, jingluo: T.WASTE, fudao: T.GRASS, aobei: T.GRASS, gx_rim: T.SAND, gx_sea: T.SAND,
  gx_xudi: T.WASTE,
};

/** Woods in the open (terrain.js GROVE): a tree now and then. */
const grove = { fudao: 0.03, aobei: 0.025 };

/**
 * What each region sounds like (audio/director.js PLACE): (2.2 Q7) the sea of 歸墟一帶 its own, darker and lower;
 * 鯨落 with its whales; 歸墟邊上 the low sound of the sea going down; 海市 a market only on its night. (2.3) 墟底
 * its own: lower still, and the thread of silver water.
 */
const sound = {
  gx_chencheng: 'cave', gx_shizhu: 'ruins', gx_haishi: 'seamarket', jingluo: 'whalefall', fudao: 'forest', aobei: 'forest', gx_rim: 'rim', gx_sea: 'guixu',
  gx_xudi: 'xudi',
};

export const GUIXU_LAND_BASE = { ground, trees, settled, roll, under, grove, sound };

/** The far sea's colours (art/worldview.js): the water darker than 望潮一帶's, the bone white, the reefs pale. */
export const GUIXU_PALETTE = {
  [T.WASTE]: { all: [228, 224, 212] },
  [T.SAND]: { all: [214, 206, 182] },
  [T.WATER]: { spring: [96, 134, 152], summer: [88, 128, 148], autumn: [96, 128, 144], winter: [124, 150, 166] },
};

// ── places ──

/** The regions as places (map.js NODES). Whichever way you come, 鯨落 is what you hear of first. */
export const GUIXU_NODES = {
  jingluo: {
    name: '鯨落', kind: 'town', qi: 1.5, danger: 2, at: [2600, 700], label: [2600, 380],
    desc: '一頭比城還大的鯨沉了下去，骨頭露出海面，成了一座島。肋骨一根一根拱在天上，底下搭著拾骨人的棚子。上官家的樓船，靠的就是這裡。',
  },
  fudao: {
    name: '浮島', kind: 'forest', qi: 1.7, danger: 3, secludeRisk: 0.3, at: [1050, 1120], label: [1050, 840],
    desc: '西北邊的一群小島，島上的林子很密。望潮城的人說「島上的樹會走路」，你原本當是醉話。',
  },
  aobei: {
    name: '鰲背島', kind: 'forest', qi: 1.9, danger: 2, secludeRisk: 0.25, at: [2450, 2240], label: [2300, 1960],
    desc: '這一帶最大的島，一整座林子。林子底下的地，一起一伏，像在喘氣。島的東頭伸出去一塊，像一個頭；頭前面的海水，一直在轉。',
  },
  gx_haishi: {
    name: '海市', kind: 'market', qi: 1.6, danger: 1, at: [SHI[0], SHI[1]], label: [SHI[0], SHI[1] - 330],
    desc: '鰲背島西南的一片海。平常什麼也沒有；拾骨人說，月圓的夜裡，海面上會浮起一座市集。',
  },
  gx_shizhu: {
    name: '石柱圈', kind: 'ruins', qi: 1.7, danger: 2, at: [RING[0], RING[1] - 160], label: [RING[0] + 260, RING[1]],
    desc: '鰲背島南邊，一圈石柱立在海裡，柱子上刻著看不懂的字。退潮的時候，柱子圈著的那一池水退乾了，底下有台階，一級一級往下走。',
  },
  gx_chencheng: {
    name: '沉城', kind: 'cave', qi: 2.0, danger: 4, secludeRisk: 0.4, at: [CHEN[0], CHEN[1] + 160],
    desc: '石柱圈底下的台階，一直走到海底。這裡是一座城：街道、房子、城門，都在；頭頂上是整片海，海水不往下掉。',
  },
  // (2.3) at the bottom of 歸墟 (content/events/xu.js): the 靈氣 goes down with the water, and nothing stays
  gx_xudi: {
    name: '墟底', kind: 'cave', qi: 0.8, danger: 5, secludeRisk: 0.6, at: [XU_BOAT[0] + 70, XU_BOAT[1] + 6],
    desc: '歸墟的底。一大片往下斜的黑，頭頂上的海水往下流，流到一半就看不見了。天河最後的一點水，順著坡往東流，在最深的地方流盡。',
  },
  gx_rim: {
    name: '歸墟邊上', kind: 'lake', qi: 2.2, danger: 3, at: [RIM_AT[0], RIM_AT[1]], label: [RIM_AT[0] - 120, RIM_AT[1] - 240],
    desc: '東邊的海，到這裡往下流，流進一片黑裡。邊上一圈礁石，站得住。再往裡，誰也過不去。更裡面有一塊礁石，礁石上，好像坐著一個人。',
  },
  gx_sea: {
    name: '外海', kind: 'sea', qi: 1.4, danger: 3, at: [620, 2500], label: [620, 2380],
    desc: '歸墟一帶的海，比望潮那邊的深，顏色也暗。西邊一塊孤零零的礁石，飛過來的人，常在這裡落腳喘口氣。',
  },
};

/** Buildings, places to walk up to (places.js STRUCTURES / POIS, for this map). */
const STRUCTURES = [
  // 鯨落: a stele by the pier; the bone-pickers' huts under the ribs
  { x: 2600, y: 760, w: 18, h: 8, sprite: 'stele', block: false, name: '鯨落', landmark: true },
  { x: 2480, y: 620, w: 52, h: 36, sprite: 'hut' },
  { x: 2760, y: 610, w: 52, h: 36, sprite: 'hut' },
  { x: 2620, y: 1000, w: 120, h: 34, sprite: 'boat', block: false },
  // (2.2 Q3) the 拾骨人's stall under the ribs
  { x: 2740, y: 676, w: 40, h: 20, sprite: 'stall', block: false },
  // 沉城: houses with their doors open, and what is left of the walls (the stair up comes in at the south)
  { x: 4740, y: 1580, w: 60, h: 40, sprite: 'house' },
  { x: 5020, y: 1580, w: 60, h: 40, sprite: 'house' },
  { x: 4720, y: 1420, w: 60, h: 24, sprite: 'ruinwall' },
  { x: 5040, y: 1420, w: 60, h: 24, sprite: 'ruinwall' },
];

/** Places you can walk up to (places.js POIS, for this map). */
const POIS = [
  // (3.1) the graves of those who have gone (world/lives.js; content/events/lives.js lv_grave)
  { id: 'gr_shigu', region: 'jingluo', x: 2404, y: 722, name: '拾骨人的墳', verb: '祭拜', sprite: 'grave_saw', show: liesHere('shigu'), text: '風吹過去，草動了一下。' },
  // 鯨落: the pier, where the 樓船 to 望潮港 ties up
  { id: 'jl_pier', region: 'jingluo', x: 2600, y: 790, name: '棧橋', verb: '查看', text: '拿鯨骨和船板拼起來的棧橋，一直伸到深水裡。上官家的樓船隔幾天來一趟，載走鯨骨，送來米和淡水。' },
  // 石柱圈: the stair down (bare only at low water), and the pillars
  { id: 'sz_stair', region: 'gx_shizhu', x: RING[0], y: RING[1], name: '台階', verb: '走下去', lowTide: true },
  { id: 'sz_pillar', region: 'gx_shizhu', x: RING[0], y: RING[1] - 160, name: '石柱', verb: '查看', text: '石柱比人還高，被海水泡得發黑。柱子上刻著字，一個也不認得；可是有一根柱子上，刻著一條船。' },
  // 沉城: the stair up
  { id: 'cc_stair', region: 'gx_chencheng', x: CHEN[0], y: CHEN[1] + 200, name: '台階', verb: '走上去' },
  // 歸墟邊上
  { id: 'gr_edge', region: 'gx_rim', x: RIM_AT[0] + 60, y: RIM_AT[1], name: '礁石邊', verb: '查看', text: '礁石的另一邊，海水不是往前流，是往下流。水面一層一層地矮下去，矮到最後，是黑的。\n\n黑的邊上，更裡面，還有一塊礁石。上面好像坐著一個人，一動也不動。' },
  // ── (2.3) 墟底 (content/events/xu.js): the ferryman's boat where it came down (while it waits: s.vars.xu.boat — the
  // checks are world/xu.js's, written out here as this file is read before it), the way back up the water (歸墟
  // knowing you: s.vars.xu.up), the last of the 天河's water, the place where it runs out ──
  { id: 'xd_boat', region: 'gx_xudi', x: XU_BOAT[0], y: XU_BOAT[1], name: '擺渡人的船', verb: '上船', sprite: 'skiff', show: (s) => !!s.vars?.xu?.boat },
  { id: 'xd_up', region: 'gx_xudi', x: XU_BOAT[0] - 20, y: XU_BOAT[1] - 62, name: '往上的水', verb: '往上走', show: (s) => s.vars?.xu?.up != null },
  { id: 'xd_water', region: 'gx_xudi', x: 4990, y: 3236, name: '天河最後的水', verb: '查看' },
  { id: 'xd_end', region: 'gx_xudi', x: XU_END[0] + 44, y: XU_END[1] + 4, name: '水流盡的地方', verb: '查看' },
  // ── (2.3) the reef further in: 玄微, sitting (content/events/xu.js xu_reef): seen from the rim, never walked to
  // (afar: from how far off he is seen — from the rim's reefs — with nothing to do there but look: no verb); the page in
  // his hand till it is yours (frag_xu: content/fragments.js NINTH) ──
  { id: 'gx_xuanwei', region: 'gx_sea', x: INNER[0], y: INNER[1] - 6, name: '礁石上的人', afar: 640, sprite: 'xuanwei', show: (s) => !(s.sys?.frags || []).includes('frag_xu') },
  { id: 'gx_xuanwei_empty', region: 'gx_sea', x: INNER[0], y: INNER[1] - 6, name: '礁石上的人', afar: 640, sprite: 'xuanwei_empty', show: (s) => (s.sys?.frags || []).includes('frag_xu') },
  // 外海: the lone reef
  { id: 'gs_reef', region: 'gx_sea', x: 620, y: 2500, name: '孤礁', verb: '查看', text: '一塊孤零零的礁石，比一張床大不了多少。石頭上有幾道刻痕，像是有人在這裡數過日子。' },
  // ── (2.2 Q3) the map's places and what they keep (content/events/guixu_places.js) ──
  // 鯨落: the 拾骨人's stall (bone, sea-iron; the armour he makes)
  { id: 'jl_stall', region: 'jingluo', x: 2740, y: 706, name: '骨頭攤子', verb: '看貨', action: 'shop', shop: 'jingluo', text: '一塊鯨骨當桌子，上面擺著鋸好的骨頭、一塊一塊黑色的礦、曬乾的海藻。拾骨人說，買骨頭的按斤，買礦的按塊，買海藻的，看他高興。' },
  // 浮島: the one tree that does not walk
  { id: 'fd_stump', region: 'fudao', x: 1190, y: 1050, name: '不走的樹', verb: '查看' },
  // 鰲背島: the warm spring (its breath), and its head
  { id: 'ab_spring', region: 'aobei', x: AOBEI_SPRING.at[0], y: AOBEI_SPRING.at[1], name: '溫泉', verb: '查看' },
  { id: 'ab_head', region: 'aobei', x: 3120, y: 2290, name: '鰲頭', verb: '查看' },
  // 沉城: the gate, the wall of pictures, the city lord's house, the wall at the city's end
  { id: 'cc_gate', region: 'gx_chencheng', x: 4880, y: 1640, name: '城門', verb: '查看', text: '城門是石頭的，門洞裡長滿了貝殼。門楣上只刻著一個字：溯。' },
  { id: 'cc_mural', region: 'gx_chencheng', x: 4790, y: 1500, name: '壁畫', verb: '查看' },
  { id: 'cc_notes', region: 'gx_chencheng', x: 4975, y: 1490, name: '城主的屋子', verb: '查看' },
  { id: 'cc_deep', region: 'gx_chencheng', x: 4880, y: 1335, name: '城盡頭的石壁', verb: '查看' },
  // 海市 (only on its night: under the sea the rest of the time)
  { id: 'hs_stalls', region: 'gx_haishi', x: 1170, y: 3330, name: '攤子', verb: '看貨', sunk: true, sprite: 'sea_stalls' },
  { id: 'hs_names', region: 'gx_haishi', x: 1340, y: 3400, name: '名字攤', verb: '查看', sunk: true, sprite: 'name_stall' },
];

/**
 * (2.2 Q7) What roams (places.js BEASTS, for this map; docs/2.2擺渡人做法.md 六): 浮島's 走樹, on whichever side of the
 * isle the month has brought them round to (they walk after the sun: the east in its first ten days, the south in
 * the next ten, the west in the last); 骨魚 in 鯨落's water; sharks off the west, out past where one who falls out of
 * the sky comes to; 沉城's empty armor, on the way in to the wall at its end, and by the houses (back the next day).
 * Their strength (power) as the plan sets the places: 鯨落 金丹後期 to 元嬰初期, 浮島 元嬰初期, 沉城 元嬰中期.
 * (2.3) 墟底's 洇墨 (docs/2.3歸墟做法.md 五), off either side of the 天河's last water, a way in from where the boat
 * comes down — 元嬰中期, as 沉城; ink keeps running down, and they are back in a couple of days.
 */
const monthPart = (s) => Math.floor((((s.day % 30) + 30) % 30) / 10);
export const WALK_TREES = [[1240, 1150], [1000, 1280], [820, 1050]];
const BEASTS = [
  ...WALK_TREES.map(([x, y], k) => ({ id: `walk_trees_${k}`, kind: 'walk_tree', n: 2, title: '走樹', x, y, r: 110, respawn: 10, power: 1150, cond: (s) => monthPart(s) === k })),
  { id: 'bone_fish_a', kind: 'bone_fish', n: 3, title: '骨魚', x: 2380, y: 960, r: 220, respawn: 10, power: 900 },
  { id: 'bone_fish_b', kind: 'bone_fish', n: 3, title: '骨魚', x: 2000, y: 960, r: 200, respawn: 10, power: 860 },
  { id: 'gx_sharks_a', kind: 'shark', n: 2, title: '鯊群', x: 520, y: 2250, r: 260, respawn: 20, power: 820 },
  { id: 'sunk_armor_a', kind: 'sunk_armor', n: 2, title: '沉甲', x: 4880, y: 1400, r: 50, respawn: 1, power: 2100 },
  { id: 'sunk_armor_b', kind: 'sunk_armor', n: 1, title: '沉甲', x: 4930, y: 1560, r: 30, respawn: 1, power: 1300 },
  { id: 'yinmo_a', kind: 'yinmo', n: 2, title: '洇墨', x: 4800, y: 3250, r: 50, respawn: 2, power: 2200 },
  { id: 'yinmo_b', kind: 'yinmo', n: 1, title: '洇墨', x: 4880, y: 3140, r: 30, respawn: 2, power: 1500 },
];

export const GUIXU_PLACES = { STRUCTURES, POIS, BEASTS };

// ── who lives here ──

/** The people of 歸墟一帶 (world/npcs.js NAMED). Out here nobody has a name to ask. */
export const GUIXU_PEOPLE = {
  shigu: {
    name: '拾骨人', title: '鯨落的老拾骨人', gender: '男', age: 63, realm: 2, stage: 1, loc: 'jingluo',
    bio: '上官家的老人。十年前，上官家頭一趟鯨骨船到鯨落，當家的親自坐在船上，他是船上鋸骨頭的；後來船走了，他沒走。他說鯨骨會說話，只是說得很慢。',
  },
};

// ── the rest of how it lives (by region; merged into the tables kept elsewhere) ──

/** Which herbs grow where, and how many spots (places.js GATHER). */
const gather = {
  fudao: { n: 8, give: [[60, 'longxu_grass', 1, 2], [40, 'ningqi_grass', 1, 2]] },
  aobei: { n: 8, give: [[50, 'haizao', 1, 2], [35, 'longxu_grass', 1, 2], [15, 'haifurong', 1, 1]] },
  jingluo: { n: 3, give: [[100, 'haizao', 1, 2]] },
};

/** How many people walk about (places.js WANDERERS), what they say, and what they call out (world/people.js). */
const wanderers = { jingluo: 4 };
const folk = {
  jingluo: [
    (s) => `這根肋骨，我們鋸了${ago(s, 3)}年，還沒鋸到一半。`, '上官家的船，這個月該來了。', '晚上別往東邊看太久。',
    about('shigu', '老頭子', 'h_mao', (name) => `鰲背島又往東挪了，${name}天天去量。`), '月圓那一夜，西南邊的海上有燈。', '鋸到黑的，就是海鐵。鋸子崩了也值。',
    ['這裡的人，墳都不朝海。朝骨頭。', since(3060)],
  ],
};
const calls = {
  jingluo: ['鋸——', '骨頭來嘍——', '（鋸子吱吱地響）'],
};

/** Their days (world/people.js ROUTINES): [from hour, [x, y], what they do]. The 拾骨人 under his ribs. */
const routines = {
  shigu: {
    jingluo: [
      [0, [2480, 650], 'home'],
      [6, [2560, 690], 'stand'],
      [19, [2480, 650], 'home'],
    ],
  },
};

/** Where they stand, by the region they are in (places.js NPC_SPOTS). */
const spots = {
  shigu: { jingluo: [2560, 690] },
  // (2.2) 衛長庚, the finger destroyed (world/finger.js): on a rib of the whale, watching the black drift east
  wei_changgeng: { jingluo: [2700, 640] },
};

/** How far you walk before something may happen, and how likely it is (world/explore.js ENCOUNTER). */
const encounter = {
  gx_chencheng: [900, 0.4], gx_xudi: [1000, 0], gx_shizhu: [1200, 0.3], gx_haishi: [1500, 0.2], jingluo: [1400, 0.25], fudao: [1100, 0.4], aobei: [1200, 0.35], gx_rim: [1000, 0.35], gx_sea: [1200, 0],
};

/** What you notice as you walk (world/explore.js; by region, before the lines kept by kind of place). */
const ambient = {
  jingluo: ['風從鯨骨中間穿過去，嗚嗚地響。', '肋骨的影子一根一根橫在地上，像一道一道的門檻。', '拾骨人的鋸子聲，從骨頭底下傳出來。'],
  fudao: ['林子裡有東西在動。你回頭看，只有樹。', '你記得那棵樹剛才不在這裡。', '海風吹過，滿林子的葉子一起往東邊倒。'],
  aobei: ['腳底下的地，一起一伏，很慢。', '林子裡很暖，暖得不像在海上。', '島的東頭，海水嘩嘩地轉。'],
  gx_haishi: ['腳底下的石板濕漉漉的，縫裡夾著海草。', '燈籠的光照在海面上，海面底下，好像也有一座燈火通明的市集。'],
  gx_shizhu: ['海水從石柱中間進進出出。', '石柱上的字，被浪打得發亮。'],
  gx_chencheng: ['頭頂上隔著一層水，水外面是天。', '街上沒有聲音，連你的腳步聲都被吞掉了。', '一條魚從你頭頂上游過去，影子落在石板上。'],
  gx_xudi: ['腳底下的地往東斜，一直斜進黑裡。', '頭頂上，海水一層一層往下流，流到一半就看不見了。', '地上有一灘墨，動了一下。你再看，它不動了。', '這裡很靜，靜得聽得見水一點一點流走的聲音。'],
  gx_rim: ['腳下的礁石在抖，很輕。', '往東看，海一層一層地矮下去。', '水聲很低，低得像是從地底下傳上來的。'],
  gx_sea: ['海是暗的，比望潮那邊的暗。', '浪一個接著一個，看不到頭。'],
};

/** Looking around properly (content/events/generic.js): what you find, by region. */
const flavor = {
  jingluo: ['你在鯨骨底下走了一圈。最大的一根肋骨上，有人刻了一行字：「某年某月，上官家第一船，到此。」字被風磨得只剩一半。'],
  fudao: ['你在林子邊上坐了一會兒。等你站起來，你坐的那棵樹，好像往東挪了一步。'],
  aobei: ['你在林子裡走了很久。地上的土很薄，扒開來，底下是一片一片的硬殼，像龜甲。'],
  gx_haishi: ['你在石板上站了一會兒。石板上刻著格子，一格一格，像是攤位。'],
  gx_shizhu: ['你繞著石柱走了一圈。八根柱子，每一根上都刻著字；只有一根上刻的是畫：一條船，船上站著一個撐竿的人。'],
  gx_chencheng: ['你在城裡走了一段。家家戶戶的門都開著，桌上的碗筷還擺著，像是人剛走。'],
  gx_xudi: ['你在坡上走了一段。地上的墨一灘一灘，有的乾了，有的還濕著。濕的那幾灘裡，映著你的臉——你一眨眼，它慢了一下才眨。'],
  gx_rim: ['你在礁石上坐了很久。海水從你腳邊流過去，往下，流進黑裡。你一直盯著看，到後來，好像是那片黑在看你。'],
  gx_sea: ['你在孤礁上站了一會兒。往西，是你來的地方；往東，海的顏色一路暗下去。'],
};
const loot = {
  jingluo: [['mind', 1]],
  fudao: [['insight', 1]],
  aobei: [['insight', 1]],
  gx_haishi: [['insight', 1]],
  gx_shizhu: [['insight', 1]],
  gx_chencheng: [['maybe', 0.3, [['ls', 12]]]],
  gx_xudi: [['insight', 2]],
  gx_rim: [['insight', 2]],
  gx_sea: [['mind', 1]],
};

/** The air of each region in the 3D world (art/world3d.js MOODS). */
const moods = {
  gx_chencheng: { tint: [0.72, 0.82, 0.9], amount: 0.5, dim: 0.8, motes: 'mote' },
  gx_xudi: { tint: [0.56, 0.6, 0.68], amount: 0.6, dim: 0.62, motes: 'mote' },
  gx_shizhu: { tint: [0.86, 0.9, 0.92], amount: 0.24, dim: 0.98, motes: null },
  gx_haishi: { tint: [0.9, 0.9, 0.98], amount: 0.3, dim: 1, motes: 'mote' },
  jingluo: { tint: [0.96, 0.96, 0.94], amount: 0.16, dim: 1.04, motes: null },
  fudao: { tint: [0.88, 0.95, 0.88], amount: 0.2, dim: 1, motes: null },
  aobei: { tint: [0.88, 0.94, 0.88], amount: 0.22, dim: 1, motes: 'mote' },
  gx_rim: { tint: [0.78, 0.82, 0.86], amount: 0.34, dim: 0.9, motes: null },
  gx_sea: { tint: [0.84, 0.89, 0.93], amount: 0.3, dim: 0.98, motes: null },
};

/** (world/weather.js) All of it is sea country; the open water and the rim keep their mists. */
const salt = Object.fromEntries(Object.keys(GUIXU_NODES).map((id) => [id, true]));
const misty = { gx_sea: 0.14, gx_rim: 0.2, fudao: 0.1, gx_haishi: 0.15, gx_shizhu: 0.1 };

export const GUIXU_LAND = { ...GUIXU_LAND_BASE, gather, wanderers, folk, calls, encounter, ambient, flavor, loot, routines, spots, moods, salt, misty };
