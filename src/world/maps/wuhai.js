// 無盡海・望潮一帶 (2.0「出海」): where the 大江 runs out into the sea. The river comes down the west of the
// map out of the north and beyond it is mist (東荒's coast, seen from here); at its mouth, on the east bank, the
// reeds and mud of 江口, where the old ferryman puts in and the fishermen pull up what floats down. Along the
// coast to the east: a fishing village on stilts (白沙村), the salt pans, and the port the 散修 and the merchants
// run between them (望潮城: walls and four gates, no 皇朝 officials, and nobody keeps the sky), its harbour and
// piers below its south wall; on a headland past it the fishermen's 龍王廟, then a bay where three thousand
// years of ships came ashore (沉船灣), and at the far end a cape with its lighthouse (燈塔). Out on the sea, a
// sandy way bare at low water (礁灘) runs from the harbour to the island the 散修 keep (孤嶼); past it, the reefs
// of the 鮫人; and far out to the south-east, an island that is sometimes there (蜃樓島), reached only by air.
// The land is laid down once, here (2.0), with everything that will stand on it. Region ids are this map's own.

import { ago } from '../../core/calendar.js';
import { T } from '../geo.js';
import { fbm } from '../noise.js';
import { jiaziCrowd, lookingWest } from '../ferryman.js';
import { dayanOf, emperorGone, lastEmperor, lastLook } from '../dayan.js';
import { liesHere } from '../stars.js';
import { since, until } from '../when.js';

// ── the land ──

/** 望潮城's walls: [x0, y0, x1, y1] (the ring of cells just inside it is wall; the lanes make its four gates). */
const CITY = [2420, 1320, 3180, 2040];

/** The coast, west to east (the land lies north of it): the mouth, the beaches, the harbour, the headland, the bay, the cape. */
const COAST = [
  [-100, 2700], [700, 2650], [1000, 2560], [1180, 2440], [1400, 2400], [1650, 2380], [1900, 2360], [2150, 2340],
  [2420, 2330], [2700, 2350], [3000, 2350], [3220, 2330], [3320, 2420], [3360, 2560], [3500, 2580], [3580, 2420],
  [3680, 2200], [3850, 2040], [4050, 2000], [4250, 2060], [4380, 2220], [4470, 2420], [4560, 2640], [4720, 2680],
  [4820, 2520], [4950, 2320], [5100, 2250], [5300, 2240],
];

/** The open sea: south of the coast, to the edge of the world. */
const SEA = [...COAST, [5300, 4700], [-100, 4700]];

/**
 * Regions, in priority order (the first shape containing a cell owns it): the isles and the reefs out on the
 * water first, then the open sea, then the land along the coast (whose shapes run on into the sea, which has
 * already claimed it).
 */
const REGION_SHAPES = [
  { id: 'shenlou', ellipse: [4500, 3950, 300, 230] },
  { id: 'guyu', ellipse: [2700, 3330, 430, 300] },
  { id: 'jiaoren', poly: [[3120, 3150], [4280, 3150], [4300, 3700], [3120, 3640]] },
  { id: 'jiaotan', poly: [[2470, 2360], [2980, 2360], [2980, 3060], [2470, 3060]] },
  { id: 'wh_sea', poly: SEA },
  { id: 'wangchao', poly: [[CITY[0], CITY[1]], [CITY[2], CITY[1]], [CITY[2], CITY[3]], [CITY[0], CITY[3]]] },
  { id: 'wangchao_port', poly: [[2400, 2040], [3240, 2040], [3240, 2800], [2400, 2800]] },
  { id: 'jiangkou', poly: [[600, 1400], [1300, 1400], [1300, 2800], [600, 2800]] },
  { id: 'baisha', poly: [[1300, 1750], [1820, 1750], [1820, 2800], [1300, 2800]] },
  { id: 'yantian', poly: [[1820, 1550], [2400, 1550], [2400, 2800], [1820, 2800]] },
  { id: 'longwang', poly: [[3240, 2000], [3640, 2000], [3640, 2800], [3240, 2800]] },
  { id: 'chenchuan', poly: [[3640, 1650], [4420, 1650], [4420, 2800], [3640, 2800]] },
  { id: 'dengta', poly: [[4420, 1800], [5300, 1800], [5300, 2900], [4420, 2900]] },
  { id: 'wh_river', fromTerrain: T.WATER, river: 'great' },
  { id: 'wh_wilds', default: true },
];

/** Rock: [cx, cy, rx, ry]. The hills inland; the north-east, shut in by them; stacks standing in the reef and the bay. */
const PEAKS = [
  [1500, 850, 230, 150],
  [2350, 620, 200, 120],
  [3500, 950, 260, 160],
  [4350, 800, 240, 160],
  [5130, 1050, 200, 950],
  [5150, 2080, 150, 150],
  [3720, 3370, 36, 28],
  [3960, 3480, 44, 30],
  [4050, 2160, 40, 30],
];

/** Up where no walk goes: 蜃樓島, far out on the water. */
const AIRY = [{ id: 'shenlou', kind: 'isle', at: [4500, 3950], r: [230, 160] }];

/** The 大江, coming down out of the north to the sea (the same river 東荒 and 中州 look across). */
const RIVERS = [{ id: 'great', width: 380, pts: [[300, -40], [360, 700], [470, 1350], [650, 1850], [860, 2250], [1000, 2520]] }];

/** Roads, lanes, trails, piers; and (2.0) the tidal flats (flat): sand over the sea, bare at low water. */
const ROADS = [
  // off the old ferryman's boat at 江口, along the coast past the village and the salt pans to the west gate
  { kind: 'trail', width: 32, pts: [[1120, 2150], [1300, 2080], [1550, 2120], [1800, 2020], [2100, 1860], [2350, 1700], [2420, 1700]] },
  { kind: 'pier', width: 26, pts: [[1120, 2150], [880, 2150]] },
  // the city's streets, gate to gate, and the lanes between the blocks
  { kind: 'lane', width: 40, pts: [[2350, 1700], [2800, 1700], [3250, 1700]] },
  { kind: 'lane', width: 40, pts: [[2800, 1250], [2800, 1700], [2800, 2200]] },
  { kind: 'lane', width: 30, pts: [[2460, 1500], [3140, 1500]] },
  { kind: 'lane', width: 30, pts: [[2460, 1880], [3140, 1880]] },
  { kind: 'lane', width: 30, pts: [[2610, 1360], [2610, 2000]] },
  { kind: 'lane', width: 30, pts: [[2990, 1360], [2990, 2000]] },
  // the quay along the harbour under the south wall, and its piers
  { kind: 'lane', width: 34, pts: [[2440, 2220], [2800, 2220], [3200, 2210]] },
  { kind: 'pier', width: 28, pts: [[2560, 2240], [2560, 2440]] },
  { kind: 'pier', width: 28, pts: [[2800, 2240], [2800, 2470]] },
  { kind: 'pier', width: 30, pts: [[3080, 2230], [3080, 2450]] },
  // out of the east gate to the 龍王廟 on its headland, and on round the bay to the lighthouse
  { kind: 'trail', width: 30, pts: [[3250, 1700], [3330, 1820], [3420, 2050], [3440, 2340]] },
  { kind: 'trail', width: 28, pts: [[3330, 1820], [3600, 1760], [3900, 1790], [4150, 1830], [4400, 2000], [4600, 2250], [4680, 2420]] },
  // north out of the city, into the hills
  { kind: 'trail', width: 28, pts: [[2800, 1250], [2760, 1000], [2620, 760]] },
  // the 礁灘: from the harbour's beach out to 孤嶼 (and a bar that runs off to nowhere), and on from 孤嶼 to the reefs
  { kind: 'flat', width: 100, pts: [[2660, 2320], [2620, 2560], [2720, 2800], [2680, 3140]] },
  { kind: 'flat', width: 80, pts: [[2640, 2640], [2860, 2760], [2900, 2980]] },
  { kind: 'flat', width: 90, pts: [[3060, 3320], [3300, 3370], [3560, 3420], [3780, 3420]] },
];

/** The edge: hills to the north; the river and the mist to the west; the sea to the south and east. */
const BORDER = { north: 170, south: 99999, westRiver: 'great', gaps: [] };

/**
 * The lie of the land: the coast low, the city on a rise above its harbour, the headland and the cape standing
 * up out of the sea; the hills inland, higher to the north; 孤嶼 a low hump of an island, the reefs barely out of
 * the water.
 */
const UPLAND = [
  [1000, 2000, 6, 400], [1550, 2100, 6, 350], [2100, 2000, 5, 350], [2800, 1700, 14, 500], [2800, 2200, 8, 300],
  [3450, 2300, 22, 200], [4000, 1900, 8, 300], [4700, 2350, 30, 260],
  [1200, 900, 70, 450], [2200, 900, 60, 450], [3300, 1000, 90, 450], [4300, 1100, 80, 450],
  [2600, 300, 160, 500], [4200, 400, 150, 500], [1200, 400, 140, 400],
  [2700, 3330, 14, 320], [3820, 3420, -6, 280],
  // the river's east bank, low all the way down to the water (as 中州's is)
  [560, 300, 6, 300], [600, 900, 6, 300], [700, 1500, 6, 300],
];

export const WUHAI_GEO = {
  REGION_SHAPES,
  PEAKS, AIRY, CLIFF_LINES: [], VALLEY: null, SECT: null, RIVERS, LAKES: [], ROADS,
  MARKET_WALL: CITY, WALL_LOOK: { mud: false, name: '望潮城' }, BORDER,
  EDGE_RIVER: 'great', RIVER_REGION: 'wh_river', EDGE_SIDE: 'west',
  MIST_SAY: '江那邊雲霧太濃，辨不清方向。那邊是東荒的海岸；要回去，到江口坐老船夫的船。',
  SEA_REGION: 'wh_sea',
  // a boat that pulls you out of the sea puts you ashore at the nearest of these (world/explore.js)
  RESCUE: ['baisha', 'wangchao_port', 'guyu', 'jiangkou', 'chenchuan', 'dengta'],
  EDGE_SAY: {
    south: '再往外，是望不到頭的海。風一陣比一陣大，你不敢再往外飛了。',
    east: '再往外，是望不到頭的海。',
    north: '再往外，是望不到頭的群山。山那邊是中州。',
  },
  // (2.2) off the east edge, on over the open sea to 歸墟一帶 (content/events/guixu.js wh_far)
  FAR: { side: 'east', event: 'wh_far' },
  // a port on the sea builds in lime plaster under grey tile, its stone weathered pale by the salt (art/gl/buildings.js)
  BUILD_PALETTE: { plaster: [232, 228, 216], wallCream: [226, 220, 206], tile: [66, 70, 78], tile2: [76, 78, 84], stone: [196, 190, 178], stoneDark: [150, 146, 138] },
  HOME_REGION: 'wh_wilds', REACH_FROM: [2800, 1700], UPLAND,
};

// ── what lies on it, and how (by region; merged into the tables kept elsewhere) ──

/** The ground of each region (terrain.js BASE): out on the water it is water, but for the isles and the reefs. */
const ground = {
  shenlou: () => T.WATER,
  guyu: (x, y) => {
    const e = Math.hypot((x - 2700) / 430, (y - 3330) / 300);
    if (e > 0.78 + 0.2 * fbm(x / 120, y / 120, 941)) return T.WATER;
    const n = fbm(x / 90, y / 90, 942);
    return n > 0.6 ? T.FOREST : n > 0.45 ? T.TALLGRASS : T.GRASS;
  },
  jiaoren: (x, y) => (Math.hypot((x - 3820) / 380, (y - 3420) / 200) < 1 && fbm(x / 110, y / 110, 951) > 0.5 ? T.SAND : T.WATER),
  jiaotan: () => T.WATER,
  wh_sea: () => T.WATER,
  // inside the walls: flagstones, and the yards of the houses
  wangchao: (x, y) => (fbm(x / 70, y / 70, 943) > 0.66 ? T.GRASS : T.PAVED),
  wangchao_port: (x, y) => (fbm(x / 80, y / 80, 944) > 0.6 ? T.SAND : T.WASTE),
  jiangkou: (x, y) => {
    const n = fbm(x / 90, y / 90, 945);
    return n > 0.55 ? T.TALLGRASS : n < 0.32 ? T.SAND : T.GRASS;
  },
  baisha: (x, y) => (fbm(x / 80, y / 80, 946) > 0.62 ? T.TALLGRASS : T.SAND),
  // the pans are laid out like fields (their colour is salt's: WUHAI_PALETTE)
  yantian: (x, y) => (fbm(x / 200, y / 200, 947) > 0.8 ? T.WASTE : T.FARM),
  longwang: (x, y) => (fbm(x / 100, y / 100, 948) > 0.55 ? T.HILL : T.GRASS),
  chenchuan: (x, y) => (fbm(x / 90, y / 90, 949) > 0.6 ? T.TALLGRASS : T.SAND),
  dengta: (x, y) => {
    const n = fbm(x / 100, y / 100, 950);
    return n > 0.6 ? T.HILL : n < 0.35 ? T.WASTE : T.GRASS;
  },
  wh_river: () => T.WATER,
  wh_wilds: (x, y) => {
    const n = fbm(x / 260, y / 260, 952);
    const m = fbm(x / 150, y / 150, 953);
    if (n > 0.66) return T.FOREST;
    if (m > 0.68) return T.HILL;
    return n < 0.32 ? T.TALLGRASS : T.GRASS;
  },
};

/** Which trees (terrain.js TREE_MIX). */
const trees = {
  shenlou: [['dead', 100]],
  guyu: [['pine', 60], ['leaf', 40]],
  jiaoren: [['dead', 100]],
  jiaotan: [['dead', 100]],
  wh_sea: [['dead', 100]],
  wangchao: [['leaf', 60], ['willow', 40]],
  wangchao_port: [['willow', 100]],
  jiangkou: [['willow', 80], ['dead', 20]],
  baisha: [['willow', 50], ['leaf', 50]],
  yantian: [['willow', 100]],
  longwang: [['pine', 70], ['leaf', 30]],
  chenchuan: [['dead', 70], ['pine', 30]],
  dengta: [['pine', 100]],
  wh_river: [['willow', 100]],
  wh_wilds: [['pine', 50], ['leaf', 50]],
};

/** Settled ground sits level (height.js SETTLED): [height, roll]. */
const settled = { wangchao: [14, 2], wangchao_port: [9, 1], baisha: [7, 1], yantian: [5, 0] };

/** How much wild ground rolls (height.js ROLL). */
const roll = { wh_wilds: 20, jiangkou: 4, chenchuan: 6, dengta: 12, longwang: 10, guyu: 8 };

/** Under a mountain, the ground is the land's (art/worldview.js). */
const under = {
  shenlou: T.SAND, guyu: T.GRASS, jiaoren: T.SAND, jiaotan: T.SAND, wh_sea: T.SAND, wangchao: T.PAVED, wangchao_port: T.WASTE,
  jiangkou: T.GRASS, baisha: T.SAND, yantian: T.FARM, longwang: T.HILL, chenchuan: T.SAND, dengta: T.HILL, wh_river: T.SAND, wh_wilds: T.GRASS,
};

/** Woods in the open (terrain.js GROVE): a tree now and then. */
const grove = { wh_wilds: 0.03, guyu: 0.02, dengta: 0.015, jiangkou: 0.01, longwang: 0.02 };

/** What each region sounds like (audio/director.js PLACE). */
const sound = {
  shenlou: 'mirage', guyu: 'fishing', jiaoren: 'sea', jiaotan: 'shore', wh_sea: 'sea', wangchao: 'city', wangchao_port: 'port',
  jiangkou: 'river', baisha: 'fishing', yantian: 'farm', longwang: 'shrine', chenchuan: 'wreck', dengta: 'cape', wh_river: 'river', wh_wilds: 'hill',
};

export const WUHAI_LAND_BASE = { ground, trees, settled, roll, under, grove, sound };

/** The sea's own colours (art/worldview.js): the salt pans white, the beaches pale, the water a deeper green-blue than a river's. */
export const WUHAI_PALETTE = {
  [T.FARM]: { all: [226, 226, 218] },
  [T.SAND]: { all: [226, 214, 182] },
  [T.WATER]: { spring: [118, 156, 170], summer: [106, 148, 164], autumn: [118, 148, 160], winter: [148, 172, 186] },
};

// ── places ──

/** The regions as places (map.js NODES). You know the name of the sea and nothing else; where you put in is what you see first. */
export const WUHAI_NODES = {
  jiangkou: {
    name: '江口', kind: 'ferry', qi: 0.9, danger: 1, at: [1180, 2110], label: [1060, 1820],
    desc: '大江出海的地方。江水是黃的，海水是青的，在這裡分成兩種顏色，好一陣子才混在一起。東岸的蘆葦裡泊著幾條漁船，老船夫的船有時也在。',
  },
  baisha: {
    name: '白沙村', kind: 'town', qi: 0.9, danger: 0, at: [1560, 2170], label: [1560, 1880],
    desc: '江口東邊的漁村，房子都架在木樁上，退潮時底下是一片白沙。家家門口曬著網，風裡全是魚腥味。',
  },
  yantian: {
    name: '鹽田', kind: 'farm', qi: 0.9, danger: 1, at: [2100, 1900], label: [2100, 1680],
    desc: '海邊一格一格的鹽田，引海水進來曬，曬乾了就是一層白。曬鹽的人戴著斗笠，在田埂上走來走去，腳底下嘎吱嘎吱地響。',
  },
  wangchao: {
    name: '望潮城', kind: 'town', qi: 1.2, danger: 0, at: [2800, 1700], label: [2800, 1260],
    desc: '海邊的一座城，城牆是拿珊瑚石砌的。城裡沒有皇朝的官，城主是散修們推出來的；城門上掛著一塊木牌：「不問來歷。」城上的天，誰都可以飛。',
  },
  wangchao_port: {
    name: '望潮港', kind: 'market', qi: 1.0, danger: 0, at: [2800, 2160], label: [2800, 2000],
    desc: '望潮城南牆底下的港口。三條棧橋伸進海裡，漁船、貨船、上官家的樓船擠在一起；退潮的時候，港外露出一條沙路，一直通到海裡。',
  },
  wh_sea: {
    name: '外海', kind: 'sea', qi: 1.3, danger: 3, at: [3080, 2430],
    desc: '棧橋的盡頭，再往外就是海了。海水一直鋪到天邊，天邊的雲壓得很低。漁民說，海上的事，上了岸就不算數。',
  },
  longwang: {
    name: '龍王廟', kind: 'shrine', qi: 1.3, danger: 1, at: [3440, 2470], label: [3440, 2100],
    desc: '港口東邊伸進海裡的一道岬角，岬上一座小廟。漁民出海前都來這裡上一炷香。廟裡供的那一尊神像，說是龍王，可是看上去一點也不像龍。',
  },
  chenchuan: {
    name: '沉船灣', kind: 'ruins', qi: 1.4, danger: 3, secludeRisk: 0.3, at: [4000, 1890], label: [4000, 1700],
    desc: '一道彎彎的海灣，灘上、淺水裡橫七豎八躺著沉船，有的還看得出船的樣子，有的只剩幾根肋骨。漁民說，三千年來，往外海去的船，有一半最後都漂到了這裡。',
  },
  dengta: {
    name: '燈塔', kind: 'temple', qi: 1.4, danger: 1, at: [4680, 2440], label: [4700, 2200],
    desc: '最東邊的一道岬角，岬頭上立著一座老燈塔。塔上的燈夜夜都亮著，看燈的是一個老頭，沒有人知道他叫什麼。',
  },
  guyu: {
    name: '孤嶼', kind: 'town', qi: 1.3, danger: 1, at: [2700, 3200], label: [2700, 3520],
    desc: '港外的一座小島，退潮時走得過去。島上只住散修，搭著棚子、蓋著草屋，沒有宗門，也沒有城主。島上的規矩只有兩條：不問名字，不問來歷。',
  },
  jiaotan: {
    name: '礁灘', kind: 'lake', qi: 1.0, danger: 2, at: [2640, 2620], label: [2860, 2620],
    desc: '退潮才露出來的沙路，從港口一直通到孤嶼。路兩邊是礁石和淺水，水裡有蟹，也有比蟹大的東西。漲潮的時候，整條路都在水底下。',
  },
  jiaoren: {
    name: '鮫人礁', kind: 'lake', qi: 1.4, danger: 2, at: [3760, 3420], label: [3820, 3220],
    desc: '孤嶼東邊的一片礁石，大半泡在水裡。月亮好的晚上，礁石上有人唱歌，聲音不像是人的。漁民說那是鮫人，哭出來的眼淚是珠子。',
  },
  shenlou: {
    name: '蜃樓島', kind: 'isle', air: true, qi: 1.6, danger: 0, at: [4480, 3990],
    desc: '東南外海上的一座島，有時候看得見，有時候看不見。看得見的時候，島上像是有樓閣；飛近了，只剩一片白沙和幾堵斷牆。',
  },
  wh_river: {
    name: '大江', kind: 'river', qi: 0.8, danger: 2, at: [930, 2140],
    desc: '大江到了這裡，寬得像海。江水從北邊一直流下來，流進海裡，就不見了。',
  },
  wh_wilds: {
    name: '海邊野地', kind: 'wilds', qi: 1.0, danger: 2, secludeRisk: 0.25, at: [2300, 1150], label: [2300, 1050],
    desc: '海邊往北的丘陵，風大，樹都往一邊長。山那頭就是中州，可是這裡的人說起中州，像在說另一個天下。',
  },
};

/** Buildings, places to walk up to (places.js STRUCTURES / POIS, for this map). */
const STRUCTURES = [
  // 江口: the stele, the old ferryman's boat at his pier, the fishermen's hut
  { x: 1160, y: 2060, w: 18, h: 8, sprite: 'stele', block: false, name: '江口', landmark: true },
  { x: 940, y: 2190, w: 60, h: 18, sprite: 'boat', block: false },
  { x: 1210, y: 1950, w: 52, h: 36, sprite: 'hut' },
  // 白沙村: houses up on their stilts, boats drawn up on the sand, the village well
  { x: 1440, y: 2040, w: 80, h: 50, sprite: 'stilt_house' },
  { x: 1600, y: 1990, w: 80, h: 50, sprite: 'stilt_house' },
  { x: 1730, y: 2090, w: 80, h: 50, sprite: 'stilt_house' },
  { x: 1480, y: 2260, w: 56, h: 40, sprite: 'stilt_hut' },
  { x: 1690, y: 2260, w: 56, h: 40, sprite: 'stilt_hut' },
  { x: 1580, y: 2140, w: 18, h: 18, sprite: 'well', block: false },
  { x: 1500, y: 2340, w: 60, h: 18, sprite: 'boat', block: false },
  { x: 1660, y: 2350, w: 60, h: 18, sprite: 'boat', block: false },
  // 鹽田: the salt-makers' huts, a stall where the salt is weighed
  { x: 2000, y: 1740, w: 52, h: 36, sprite: 'hut' },
  { x: 2260, y: 2150, w: 52, h: 36, sprite: 'hut' },
  { x: 2150, y: 1800, w: 40, h: 20, sprite: 'stall', block: false },
  // 望潮城 — the gate towers over the four gates
  { x: 2420, y: 1700, w: 26, h: 26, sprite: 'tower', block: false, landmark: true },
  { x: 3180, y: 1700, w: 26, h: 26, sprite: 'tower', block: false, landmark: true },
  { x: 2800, y: 1320, w: 26, h: 26, sprite: 'tower', block: false, landmark: true },
  { x: 2800, y: 2040, w: 26, h: 26, sprite: 'tower', block: false, landmark: true },
  // the north-west block: 望潮樓, where the city's master sits; small houses
  { x: 2700, y: 1420, w: 160, h: 80, sprite: 'bighall', name: '望潮樓', landmark: true },
  { x: 2520, y: 1590, w: 60, h: 40, sprite: 'house' },
  { x: 2700, y: 1600, w: 60, h: 40, sprite: 'house' },
  // the north-east block: the hall of the 散修 (the bounties), houses
  { x: 2900, y: 1420, w: 110, h: 56, sprite: 'hall', name: '散修會館' },
  { x: 3080, y: 1420, w: 60, h: 40, sprite: 'house' },
  { x: 3080, y: 1600, w: 60, h: 40, sprite: 'house' },
  { x: 2900, y: 1600, w: 60, h: 40, sprite: 'house' },
  // the south-west block: the inn, the tavern, the office that lets the caves
  { x: 2520, y: 1780, w: 90, h: 50, sprite: 'teahouse', name: '客棧' },
  { x: 2710, y: 1780, w: 80, h: 44, sprite: 'shop', name: '洞府行' },
  { x: 2540, y: 1960, w: 90, h: 50, sprite: 'teahouse', name: '酒肆', landmark: true },
  { x: 2710, y: 1960, w: 60, h: 40, sprite: 'house' },
  // the south-east block: the store, the smith, the stalls of the 海市 by day
  { x: 2900, y: 1780, w: 90, h: 50, sprite: 'shop', name: '百貨' },
  { x: 3080, y: 1780, w: 80, h: 44, sprite: 'smithy' },
  { x: 2880, y: 1950, w: 40, h: 20, sprite: 'stall', block: false },
  { x: 2960, y: 1960, w: 40, h: 20, sprite: 'stall', block: false },
  { x: 3070, y: 1950, w: 40, h: 20, sprite: 'stall', block: false },
  { x: 2760, y: 1650, w: 18, h: 18, sprite: 'well', block: false },
  // 望潮港: the shipyard, 上官家's house of trade, the fish stalls on the quay, boats at the piers (her 樓船 the biggest)
  { x: 2510, y: 2110, w: 120, h: 50, sprite: 'hall', name: '船塢' },
  { x: 3020, y: 2110, w: 140, h: 60, sprite: 'auction', name: '上官商行', landmark: true },
  { x: 2660, y: 2150, w: 40, h: 20, sprite: 'stall', block: false },
  { x: 2720, y: 2150, w: 40, h: 20, sprite: 'stall', block: false },
  { x: 2610, y: 2410, w: 70, h: 20, sprite: 'boat', block: false },
  { x: 2860, y: 2420, w: 60, h: 18, sprite: 'boat', block: false },
  { x: 3150, y: 2390, w: 140, h: 38, sprite: 'boat', block: false, landmark: true },
  // 龍王廟 on its headland, a stele at the path's end
  { x: 3440, y: 2390, w: 90, h: 60, sprite: 'shrine', name: '龍王廟', landmark: true },
  { x: 3370, y: 2460, w: 18, h: 8, sprite: 'stele', block: false },
  // 沉船灣: hulls drawn up the beach and lying in the shallows; the beachcomber's hut
  { x: 3880, y: 1970, w: 110, h: 30, sprite: 'boat', block: false, landmark: true },
  { x: 4170, y: 1960, w: 90, h: 26, sprite: 'boat', block: false },
  { x: 3760, y: 2160, w: 80, h: 24, sprite: 'boat', block: false },
  { x: 4000, y: 1800, w: 52, h: 36, sprite: 'hut' },
  { x: 4290, y: 1990, w: 90, h: 20, sprite: 'ruinwall' },
  // 燈塔: the lighthouse at the cape's head, its keeper's cottage
  // (beam: how high its lamp burns, art/world3d.js and art/worldview.js — lit at night, its beam going round)
  { x: 4700, y: 2510, w: 50, h: 50, sprite: 'pagoda', name: '燈塔', landmark: true, beam: 123 },
  { x: 4590, y: 2400, w: 52, h: 36, sprite: 'hut' },
  // 孤嶼: the 散修's huts and sheds, the pavilion where they meet, two stalls, a stele by the landing
  { x: 2700, y: 3110, w: 18, h: 8, sprite: 'stele', block: false },
  { x: 2540, y: 3260, w: 52, h: 36, sprite: 'hut' },
  { x: 2640, y: 3200, w: 52, h: 36, sprite: 'hut' },
  { x: 2820, y: 3250, w: 52, h: 36, sprite: 'hut' },
  { x: 2900, y: 3360, w: 52, h: 36, sprite: 'cabin' },
  { x: 2580, y: 3420, w: 52, h: 36, sprite: 'hut' },
  { x: 2720, y: 3330, w: 44, h: 44, sprite: 'pavilion', landmark: true },
  { x: 2780, y: 3440, w: 40, h: 20, sprite: 'stall', block: false },
  { x: 2850, y: 3450, w: 40, h: 20, sprite: 'stall', block: false },
  // 蜃樓島: broken walls in the sand, the bones of a pavilion
  { x: 4440, y: 3900, w: 90, h: 20, sprite: 'ruinwall' },
  { x: 4560, y: 3980, w: 44, h: 44, sprite: 'pavilion' },
];

/** Places you can walk up to (places.js POIS, for this map). */
const POIS = [
  // (3.1) the graves of those who have gone (world/lives.js; content/events/lives.js lv_grave)
  { id: 'gr_deng_sou', region: 'dengta', x: 4766, y: 2560, name: '燈叟坐過的石頭', verb: '坐一會兒', sprite: 'seat_stone', show: liesHere('deng_sou'), text: '風吹過去，草動了一下。' },
  // 江口
  { id: 'jk_pier', region: 'jiangkou', x: 1080, y: 2150, name: '渡口', verb: '坐船', crowd: jiaziCrowd, crowdAt: [70, -20, -1], text: '蘆葦叢邊一道短短的棧橋。老船夫的船有時泊在這裡，有時不在。' },
  { id: 'jk_nets', region: 'jiangkou', x: 1210, y: 2350, name: '漁網', verb: '查看', text: '幾個漁民在灘上收網，網裡有魚、有蝦，也有從江上漂下來的東西：斷木、破鞋、一隻空酒罈。' },
  { id: 'jk_reeds', region: 'jiangkou', x: 1080, y: 1650, name: '蘆葦蕩', verb: '查看', text: '東岸的蘆葦比人還高，風一吹，嘩啦啦地響。江水在蘆葦根底下慢慢地流。' },
  // 白沙村
  { id: 'bs_village', region: 'baisha', x: 1560, y: 2190, name: '漁家', verb: '打聽', action: 'inquire' },
  { id: 'bs_racks', region: 'baisha', x: 1400, y: 2180, name: '曬網場', verb: '查看', crowd: (s) => s.tod >= 6 && s.tod < 17, text: '沙灘上一排一排的竹竿，竿上曬著漁網，網眼裡卡著幾片碎貝殼。幾個老婆婆坐在網底下補網，手快得看不清。' },
  { id: 'bs_boats', region: 'baisha', x: 1580, y: 2310, name: '漁船', verb: '查看', text: '幾條漁船倒扣在沙灘上，船底塗著黑漆。船頭都畫著一隻眼睛。' },
  // 鹽田
  { id: 'yt_pans', region: 'yantian', x: 2100, y: 1990, name: '鹽田', verb: '查看', text: '一格一格的鹽田裡，海水曬得只剩一層白。曬鹽的人用木耙把鹽堆成一座一座的小山。' },
  // 望潮城
  { id: 'wh_hall', region: 'wangchao', x: 2700, y: 1480, name: '望潮樓', verb: '拜訪', text: '望潮樓是城裡最高的房子，樓上看得見整片海。樓下的人說，城主每天早上都在樓上看潮。' },
  { id: 'wh_guild', region: 'wangchao', x: 2900, y: 1466, name: '散修會館', verb: '看榜', text: '會館的牆上貼滿了告示：誰要找人護船，誰要買海獸的內丹，誰家的船在外海沒回來。底下都沒有落款。' },
  { id: 'wh_inn', region: 'wangchao', x: 2520, y: 1822, name: '客棧', verb: '歇腳', rest: true, text: '客棧的掌櫃頭也不抬：「住店？三塊靈石一晚。名字不用報。」' },
  { id: 'wh_tavern', region: 'wangchao', x: 2540, y: 1910, name: '酒肆', verb: '打聽', action: 'inquire', glow: (s) => s.tod >= 17 || s.tod < 2 },
  { id: 'wh_shop', region: 'wangchao', x: 2900, y: 1822, name: '百貨', verb: '購物', action: 'shop', shop: 'wangchao', text: '百貨的架子上擺著漁網、魚油、避水的丹、曬乾的海貨，還有一些你叫不出名字的東西。' },
  { id: 'wh_smith', region: 'wangchao', x: 3080, y: 1820, name: '兵器鋪', verb: '購物', action: 'shop', shop: 'wangchao_smith', text: '兵器鋪裡掛的都是短刀和魚叉。鐵匠說，海上打架，長兵器施展不開。' },
  { id: 'wh_market', region: 'wangchao', x: 2960, y: 1920, name: '海市', verb: '逛逛', crowd: (s) => s.tod >= 6 && s.tod < 14, text: (s) => (s.tod >= 6 && s.tod < 14 ? '一早出海的船回來了，海市上擺滿了剛撈上來的東西，還在攤子上跳。' : '海市散了，地上只剩下一灘一灘的水和幾片魚鱗。') },
  // 望潮港
  { id: 'wp_pier', region: 'wangchao_port', x: 3080, y: 2280, name: '樓船', verb: '查看', text: '上官家的樓船泊在最東邊的棧橋旁，船頭雕著一隻鷁鳥。船上的人說，從臨江城順江出海，一趟要三天。' },
  // (2.2) 上官家's bone ship, at the west pier: out to 鯨落 and back (content/events/guixu.js)
  { id: 'wp_bone', region: 'wangchao_port', x: 2560, y: 2320, name: '鯨骨船', verb: '查看' },
  { id: 'wp_dock', region: 'wangchao_port', x: 2510, y: 2160, name: '船塢', verb: '查看', text: '船塢裡架著一條造了一半的船，船肋像一副魚骨頭。幾個木匠在上面敲敲打打。' },
  { id: 'wp_fish', region: 'wangchao_port', x: 2690, y: 2190, name: '魚市', verb: '逛逛', crowd: (s) => s.tod >= 5 && s.tod < 11, text: '碼頭上的魚市，天不亮就開，太陽一高就散。賣魚的扯著嗓子喊，每一條魚都說是今早才撈上來的。' },
  { id: 'wp_charter', region: 'wangchao_port', x: 2600, y: 2300, name: '船家', verb: '打聽', action: 'inquire' },
  // 外海
  { id: 'ws_pier', region: 'wh_sea', x: 3080, y: 2420, name: '棧橋盡頭', verb: '查看', text: (s) =>
    // (3.1) after the last emperor of 大衍, who had wanted to see it (content/events/dayan.js)
    emperorGone(s) && dayanOf(s).how === 'same'
      ? '棧橋的盡頭放著一把椅子，面朝著海，木頭的，很舊。\n\n「有個老人天天坐在那裡。」補網的人說，「來的時候戴著一頂金的冠，拿它跟我爺爺換了這把椅子。」\n\n「換虧了。」\n\n「他說不虧。」'
      : '棧橋的盡頭。再往外，就只有海了。海風很大，吹得人站不穩。' },
  // 龍王廟
  { id: 'lw_shrine', region: 'longwang', x: 3440, y: 2446, name: '龍王廟', verb: '上香', text: '廟很小，香火卻很旺。神像擺在正中，身上披著紅布，看不清是什麼。供桌上擺著魚，還有一碗酒。' },
  { id: 'lw_cliff', region: 'longwang', x: 3500, y: 2520, name: '岬頭', verb: '查看', auto: 90, text: '岬頭的石頭被浪打得千瘡百孔。往下看，海水一下一下地撞上來，碎成白沫。' },
  // 沉船灣
  { id: 'cc_wreck', region: 'chenchuan', x: 3980, y: 1950, name: '沉船', verb: '查看', text: '一條大船半埋在沙裡，船身裂成兩半，裂口裡長滿了藤壺。船頭的字被海水泡得認不出來了。' },
  { id: 'cc_hut', region: 'chenchuan', x: 4000, y: 1850, name: '拾荒人的棚子', verb: '查看', text: '一間拿船板搭的棚子，門口堆著撿來的東西：鏽了的錨、斷了的槳、一面裂了的銅鏡。' },
  // 燈塔
  { id: 'dt_tower', region: 'dengta', x: 4700, y: 2570, name: '燈塔', verb: '拜訪', text: '燈塔的門開著，裡頭一道窄窄的石階繞著往上走。塔頂上的燈，白天也點著。' },
  { id: 'dt_cottage', region: 'dengta', x: 4590, y: 2440, name: '小屋', verb: '查看', text: '燈塔底下一間小屋，門口曬著幾條魚乾，一雙草鞋。屋裡沒有人。' },
  // 孤嶼
  { id: 'gy_rule', region: 'guyu', x: 2700, y: 3140, name: '規矩碑', verb: '查看', text: '沙灘上插著一塊木板，板上刻著兩行字：「不問名字。不問來歷。」底下有人用刀添了一行小字：「上了岸的事，上了岸再說。」' },
  { id: 'gy_folk', region: 'guyu', x: 2720, y: 3390, name: '散修', verb: '打聽', action: 'inquire' },
  { id: 'gy_stall', region: 'guyu', x: 2820, y: 3480, name: '攤子', verb: '看貨', action: 'shop', shop: 'guyu', text: '兩個攤子，一個賣丹藥，一個賣符。賣丹藥的說，他的丹藥不問來歷，所以也別問他是誰煉的。' },
  { id: 'gy_shore', region: 'guyu', x: 2520, y: 3360, name: '島西', verb: '查看', text: '島的西邊，礁石一塊一塊伸進海裡。站在這裡往北看，望潮城的燈火一點一點的，像是隔了很遠很遠。' },
  // 礁灘
  { id: 'jt_flats', region: 'jiaotan', x: 2640, y: 2620, name: '灘路', verb: '查看', text: '腳底下的沙是濕的，一腳踩下去就是一個水窩。兩邊的礁石上爬滿了蟹，看見人就一哄而散。漁民說，漲潮的時候別在這裡。' },
  // 鮫人礁
  { id: 'jr_rocks', region: 'jiaoren', x: 3760, y: 3420, name: '礁石', verb: '查看', text: '礁石上濕漉漉的，長著一層滑溜溜的海藻。石縫裡有一顆小小的、亮晶晶的東西，你伸手去拿，它就滾進水裡了。' },
  // 蜃樓島
  { id: 'sl_ruins', region: 'shenlou', x: 4480, y: 3960, name: '斷牆', verb: '查看', text: '幾堵斷牆立在白沙裡，牆上刻著花紋，像是樓閣的窗。你繞到牆後面，後面什麼也沒有。' },
  // 大江
  { id: 'wr_river', region: 'wh_river', x: 930, y: 2140, name: '大江', verb: '查看', text: '棧橋的盡頭，江面寬得像海。江水底下，好像有什麼東西慢慢地翻了個身。' },
  // 海邊野地
  { id: 'ww_post', region: 'wh_wilds', x: 2780, y: 1080, name: '路標', verb: '查看', text: '路邊一根石柱，刻著兩行字：南，望潮城；北，中州。刻「中州」的那一行，被人拿刀劃了一道。' },
];

const dark = (s) => s.tod >= 19.5 || s.tod < 5;
const killed = (s, kind) => (s.vars.kills?.[kind] || 0) > 0;

/** (2.1) How much 阿漣 must think of you for her people's guards to stand aside for you (as she gives you a 鮫珠). */
export const GUARD_FAVOR = 20;
/** …and not on a night you struck one of them when they had. */
const alianFriend = (s) => (s.npcs?.a_lian?.favor ?? 0) >= GUARD_FAVOR && s.vars.jrStruck !== s.day;

/**
 * What roams (places.js BEASTS, for this map): sea snakes on 孤嶼's shore and in the bay; crabs on the reef and the
 * mud at the river's mouth; 海盜 on the coast road east of the city and in the hills; (2.1) sharks out on the open sea;
 * after dark, the drowned in the bay, and once, their captain; (2.1) and 鮫人礁's guards (蜃樓島's 蜃 is a story's fight:
 * content/events/wuhai.js sl_shen).
 */
const BEASTS = [
  { id: 'sea_snakes_a', kind: 'sea_snake', n: 2, title: '海蛇', x: 2500, y: 3380, r: 140, respawn: 30, power: 380 },
  { id: 'sea_snakes_b', kind: 'sea_snake', n: 2, title: '海蛇', x: 3760, y: 1960, r: 140, respawn: 30, power: 400 },
  { id: 'reef_crabs_a', kind: 'reef_crab', n: 3, title: '礁蟹', x: 3700, y: 3420, r: 110, respawn: 30, power: 420 },
  { id: 'reef_crabs_b', kind: 'reef_crab', n: 2, title: '礁蟹', x: 1220, y: 2400, r: 120, respawn: 30, power: 360 },
  { id: 'sea_pirates_a', kind: 'sea_pirate', n: 3, title: '海盜', x: 3620, y: 1760, r: 150, respawn: 40, power: 460 },
  { id: 'sea_pirates_b', kind: 'sea_pirate', n: 2, title: '海盜', x: 2560, y: 800, r: 150, respawn: 40, power: 440 },
  { id: 'drowned_a', kind: 'drowned', n: 3, title: '水鬼', x: 4080, y: 1900, r: 130, respawn: 20, power: 450, cond: dark },
  // (2.1) by night on the west end of 鮫人礁: 阿漣's people's guards, up out of the sea (peace: they stand aside)
  { id: 'jiaoren_wei_a', kind: 'jiaoren_wei', n: 3, title: '鮫人衛', x: 3420, y: 3400, r: 50, respawn: 10, power: 460, cond: dark, peace: alianFriend },
  // (2.1) out on the open sea: sharks (they see only one who is in the water with them)
  { id: 'sharks_a', kind: 'shark', n: 2, title: '鯊群', x: 1500, y: 3600, r: 260, respawn: 20, power: 460 },
  { id: 'sharks_b', kind: 'shark', n: 3, title: '鯊群', x: 4300, y: 3000, r: 260, respawn: 20, power: 490 },
  { id: 'sharks_c', kind: 'shark', n: 2, title: '鯊群', x: 2100, y: 4500, r: 240, respawn: 20, power: 480 },
  { id: 'ghost_captain_a', kind: 'ghost_captain', title: '鬼船長', x: 3940, y: 1880, r: 150, respawn: 999, power: 640, cond: (s) => dark(s) && !killed(s, 'ghost_captain') },
];

export const WUHAI_PLACES = { STRUCTURES, POIS, BEASTS };

// ── who lives here ──

/** The people of the sea (world/npcs.js NAMED). Nobody here asks your name. */
export const WUHAI_PEOPLE = {
  deng_sou: {
    name: '燈叟', title: '燈塔的老人', gender: '男', age: 340, realm: 3, stage: 3, loc: 'dengta',
    bio: (s) => `燈塔底下的老人。沒有人知道他叫什麼，他自己也不記得了。塔上的燈，他點了${ago(s, 300)}年。`,
  },
  chao_niang: {
    name: '潮娘', title: '望潮城的城主', gender: '女', age: 76, realm: 3, stage: 1, loc: 'wangchao',
    bio: '望潮城的城主，是城裡的散修推出來的。她說她不姓潮，大家叫久了，就這麼叫了。每天早上，她都在望潮樓上看潮。',
  },
  a_lian: {
    name: '阿漣', title: '鮫人礁的鮫人', gender: '女', age: 120, realm: 2, stage: 2, loc: 'jiaoren',
    bio: '鮫人礁的鮫人，只在夜裡上礁石唱歌。她生在海裡，命簿上沒有她。',
  },
};

// ── the rest of how it lives (by region; merged into the tables kept elsewhere) ──

/** Which herbs grow where, and how many spots (places.js GATHER). */
const gather = {
  wh_wilds: { n: 12, give: [[70, 'longxu_grass', 1, 2], [30, 'ningqi_grass', 1, 2]] },
  jiangkou: { n: 6, give: [[60, 'jiangli', 1, 2], [40, 'haizao', 1, 2]] },
  guyu: { n: 6, give: [[60, 'haizao', 1, 2], [40, 'longxu_grass', 1, 1]] },
  jiaoren: { n: 3, give: [[100, 'haizao', 2, 3]] },
  dengta: { n: 4, give: [[70, 'haizao', 1, 2], [30, 'haifurong', 1, 1]] },
  longwang: { n: 3, give: [[60, 'haizao', 1, 1], [40, 'haifurong', 1, 1]] },
  chenchuan: { n: 4, give: [[100, 'haizao', 1, 2]] },
};

/** How many people walk about (places.js WANDERERS), what they say, and what they call out (world/people.js). */
const wanderers = { wangchao: 8, wangchao_port: 5, baisha: 3, guyu: 3, yantian: 2 };
const folk = {
  wangchao: [
    '城主昨天又在望潮樓上看了一整天的潮。', '上官家的樓船這個月來了兩趟，來的貨比走的多。', '在這裡問人名字，是要挨揍的。',
    '外海那邊的天，這幾年越來越怪了。', '中州來的？中州那一套，在這裡沒用。', '散修會館又貼了一張找人的告示，找的是一條船。',
    ['城南那個穿白衣裳的女子，天天站在那裡看海。問她數什麼，她說，數不一樣的。', (s) => s.npcs.su_qingyao?.alive && s.npcs.su_qingyao.loc === 'wangchao'],
    ['望潮樓的樓梯，最上頭那一級，被城主踩出了兩個腳印。', since(3070)],
  ],
  wangchao_port: [
    '退潮了，礁灘上又有人去撿蟹。', ['別在漲潮前上灘，上一個不聽的，到現在還沒找到。', until(3080)], '上官家的船，船頭那隻鳥，是鷁。', '老船夫有時候順江下來，送幾個人到江口。',
    ['別在漲潮前上灘。從前有一個不聽的，後來找到了，是他孫子撿蟹的時候撿到的。', since(3080)],
  ],
  baisha: ['今天的網沉，八成又撈到了什麼東西。', '我們白沙村的人，死了都要往海裡送。', '這幾年江上漂下來的紙特別多。', ['我曾祖母也在這裡補網。她那張網，現在還在用。', since(3070)]],
  guyu: ['你是誰？——算了，不問。', '這島上住了十幾年的人，我也不知道他叫什麼。', '上了岸的事，上了岸再說。'],
  yantian: ['今年的鹽好，海水鹹。', '曬鹽靠天，天不好，什麼都沒有。', ['鹽這東西，放一百年也不會壞。曬鹽的人不行。', since(3060)]],
};
const calls = {
  wangchao: ['海貨——剛上岸的海貨——', '讓一讓！', '避水符，十文一張！', '找人護船——金丹以上——'],
  wangchao_port: ['起——帆——', '慢點！那是上官家的貨！', '去孤嶼的，等退潮！'],
  baisha: ['收網嘍——', '（海螺嗚嗚地響）'],
};

/** People with a place and an hour of their own (world/people.js EXTRAS). */
const extras = [
  {
    id: 'jk_ferryman', region: 'jiangkou', name: '老船夫', look: 'fisher', at: [1070, 2190], face: -1, hours: [0, 24], act: 'sit', who: lookingWest,
    calls: ['（磕了磕旱煙）'],
    chat: ['老船夫吐了個煙圈：「江到這裡，就到頭了。」他看著江水和海水分開的那一道線，「江到頭了，水可沒到頭。」'],
  },
  {
    id: 'bs_netmender', region: 'baisha', name: '補網的婆婆', look: 'villager_f', at: [1400, 2210], face: 1, hours: [6, 17], act: 'sit',
    calls: ['（手指飛快）'],
    chat: ['婆婆頭也不抬：「江上漂下來的紙？撈到了就曬乾，曬乾了就燒。紙上有字，字是給天上看的，不是給我們看的。」'],
  },
  {
    id: 'wp_boatman', region: 'wangchao_port', name: '船家', look: 'porter', at: [2640, 2290], face: 1, hours: [5, 20], act: 'stand',
    calls: ['去哪裡？', '等退潮——'],
    chat: ['船家說：「去孤嶼？退潮了走過去就行，省一塊靈石。」他指了指東南邊，「去更遠的？那得看天。」'],
  },
  // (3.1) he had said for so long that he would go and see it tomorrow
  {
    id: 'ws_seer', region: 'wh_sea', name: '看海的人', look: 'last_emperor', at: [3080, 2445], face: 1, hours: [6, 19], act: 'sit',
    calls: ['（看著海）'], chat: ['他看著海，沒有聽見你。'],
    who: (s) => ({ look: lastLook(s) }),
    when: (s) => lastEmperor(s)?.at === 'sea',
  },
];

/** The small lives of each region (world/wildlife.js WILDLIFE). */
const wildlife = {
  jiangkou: { n: 4, kinds: [['egret', 4, 'day', 'water', [1, 3]], ['crane', 2, 'day', 'water', [1, 2]]] },
  baisha: { n: 3, kinds: [['egret', 3, 'day', 'water', [1, 2]], ['crow', 2, 'day', 'wild', [1, 2]]] },
  yantian: { n: 2, kinds: [['egret', 4, 'day', 'water', [1, 3]]] },
  chenchuan: { n: 3, kinds: [['crow', 4, 'day', 'any', [2, 4]], ['egret', 2, 'day', 'water', [1, 2]]] },
  dengta: { n: 2, kinds: [['crane', 2, 'day', 'any', [1, 2]], ['crow', 2, 'day', 'any', [1, 2]]] },
  guyu: { n: 3, kinds: [['egret', 3, 'day', 'water', [1, 2]], ['rabbit', 2, 'any', 'wild', [1, 2]]] },
  wh_wilds: { n: 4, kinds: [['rabbit', 4, 'any', 'wild', [1, 2]], ['crow', 3, 'day', 'wild', [2, 3]], ['deer', 2, 'day', 'wild', [1, 2]]] },
};

/** How far you walk before something may happen, and how likely it is (world/explore.js ENCOUNTER). */
const encounter = {
  shenlou: [1400, 0.2], guyu: [1400, 0.3], jiaoren: [1000, 0.4], jiaotan: [1000, 0.35], wh_sea: [1200, 0],
  wangchao: [1500, 0.3], wangchao_port: [1500, 0.25], jiangkou: [1200, 0.3], baisha: [1600, 0.25], yantian: [1500, 0.25],
  longwang: [1400, 0.3], chenchuan: [1000, 0.45], dengta: [1200, 0.35], wh_river: [1200, 0], wh_wilds: [1200, 0.4],
};

/** What you notice as you walk (world/explore.js; by region, before the lines kept by kind of place). */
const ambient = {
  jiangkou: ['江水是黃的，海水是青的，兩種顏色在你腳邊分開。', '蘆葦裡驚起一隻水鳥。', '漁民在灘上收網，網一收上來就有人圍過去看。'],
  baisha: ['風裡全是魚腥味。', '吊腳樓底下，幾個小孩在沙裡挖蛤蜊。', '有人站在海邊吹海螺，嗚嗚的。'],
  yantian: ['鹽田白得刺眼。', '腳底下的鹽嘎吱嘎吱地響。'],
  wangchao: ['頭頂上一道劍光掠過，城牆上沒有人抬頭。', '街上的人說話，十句裡有三句你聽不懂。', '一個穿著破袍子的人和你擦肩而過，看了你一眼，什麼也沒問。'],
  wangchao_port: ['棧橋底下，海水一下一下地拍著木樁。', '一條船進港，船上的人往碼頭上扔纜繩。', '海鳥在桅杆上叫成一片。'],
  wh_sea: ['海風很大，帶著鹹味。', '浪一個接著一個，看不到頭。'],
  longwang: ['廟裡飄出一股香火的味道，混著海腥。', '浪打在岬頭底下，轟的一聲。'],
  chenchuan: ['沙灘上一根船肋骨斜斜地戳向天。', '退潮的水窪裡，有東西一閃就不見了。', '風從破船的裂縫裡穿過去，嗚嗚地響，像有人在哭。'],
  dengta: ['風把燈塔上的燈吹得一晃一晃。', '岬頭上的草都伏在地上，往一個方向倒。'],
  guyu: ['島上的人各做各的事，沒有人跟你打招呼。', '一個散修坐在礁石上打坐，浪打到他腳邊，他動也不動。'],
  jiaotan: ['腳底下的沙一踩一個水窩。', '礁石上的蟹看見你，一哄而散。', '遠處的海水，好像比剛才近了一點。'],
  jiaoren: ['礁石縫裡，有什麼東西亮了一下。', '海水在礁石之間嘩嘩地進出。'],
  shenlou: ['白沙細得像粉，腳印一踩下去，風一吹就沒了。'],
  wh_river: ['江水嘩嘩地流進海裡。'],
  wh_wilds: ['風很大，樹都往一邊長。', '從坡上往南看，海一直鋪到天邊。'],
};

/** Looking around properly (content/events/generic.js): what you find, by region. */
const flavor = {
  jiangkou: ['你在江口站了一會兒。江水從北邊流下來，流過東荒、流過中州，到這裡，流進了海裡。'],
  baisha: ['你在漁村裡轉了一圈。家家門口都掛著一串貝殼，風一吹叮叮噹噹地響。'],
  yantian: ['你在鹽田邊上走了一段。鹽田的水面上映著天，天上的雲一朵一朵地漂過去。'],
  wangchao: ['你在望潮城的街上走了半天。賣東西的、看熱鬧的、御劍的、補網的——沒有一個人問你是誰。', '你在酒肆門口站了一會兒。裡頭的人在說外海的事，說得很小聲。'],
  wangchao_port: ['你在港口看了一會兒船。一條船卸下來的貨，有一半你叫不出名字。'],
  wh_sea: ['你在棧橋盡頭站了很久。海上什麼也沒有，可是你總覺得，海那邊有什麼在看著這邊。'],
  longwang: ['你在廟裡看了一會兒神像。紅布底下露出一截，像是石頭，又像是殼。'],
  chenchuan: ['你在沉船之間走了一段。有一條船的船板上刻著字，字是接天城那邊的寫法。', '你在沙裡踢到一個東西，撿起來一看，是一枚生了綠鏽的銅錢，上面的字你一個也不認得。'],
  dengta: ['你在燈塔底下坐了一會兒。塔上的燈轉過來，照著海，又轉過去。'],
  guyu: ['你在島上轉了一圈。有人在曬衣服，有人在磨刀，有人在睡覺。島上的人看起來都很累，又好像都很自在。'],
  jiaotan: ['你在灘路上撿到一個海螺，放在耳邊，裡頭是嗚嗚的風聲。'],
  jiaoren: ['你在礁石上坐了一會兒。海裡有歌聲，你一回頭，就停了。'],
  shenlou: ['你在斷牆之間走了一圈。牆上的花紋，繞到後面，就變成了別的樣子。'],
  wh_wilds: ['你在坡上坐了一會兒。往北是山，山那邊是中州；往南是海，海那邊，沒有人知道是什麼。'],
};
const loot = {
  jiangkou: [['maybe', 0.3, [['item', 'jiangli', 1]]]],
  baisha: [['mind', 1]],
  yantian: [['mind', 1]],
  wangchao: [['mind', 1]],
  wangchao_port: [['mind', 1]],
  wh_sea: [['insight', 1]],
  longwang: [['insight', 1]],
  chenchuan: [['maybe', 0.3, [['ls', 8]]]],
  dengta: [['mind', 1]],
  guyu: [['mind', 1]],
  jiaotan: [['maybe', 0.2, [['ls', 4]]]],
  jiaoren: [['insight', 1]],
  shenlou: [['insight', 1]],
  wh_wilds: [['maybe', 0.3, [['item', 'longxu_grass', 1]]]],
};

/** The air of each region in the 3D world (art/world3d.js MOODS). */
const moods = {
  shenlou: { tint: [0.94, 0.94, 0.96], amount: 0.36, dim: 1.04, motes: 'mote' },
  guyu: { tint: [0.9, 0.93, 0.92], amount: 0.2, dim: 1.02, motes: null },
  jiaoren: { tint: [0.86, 0.92, 0.94], amount: 0.26, dim: 1, motes: null },
  jiaotan: { tint: [0.9, 0.93, 0.94], amount: 0.22, dim: 1.02, motes: null },
  wh_sea: { tint: [0.88, 0.92, 0.95], amount: 0.28, dim: 1.02, motes: null },
  wangchao: { tint: [0.95, 0.93, 0.88], amount: 0.14, dim: 1.03, motes: null },
  wangchao_port: { tint: [0.93, 0.92, 0.9], amount: 0.16, dim: 1.02, motes: null },
  jiangkou: { tint: [0.9, 0.9, 0.86], amount: 0.24, dim: 1, motes: null },
  baisha: { tint: [0.96, 0.94, 0.9], amount: 0.14, dim: 1.04, motes: null },
  yantian: { tint: [0.98, 0.97, 0.94], amount: 0.12, dim: 1.08, motes: null },
  longwang: { tint: [0.9, 0.9, 0.9], amount: 0.2, dim: 1, motes: 'ash' },
  chenchuan: { tint: [0.84, 0.86, 0.86], amount: 0.3, dim: 0.94, motes: null },
  dengta: { tint: [0.9, 0.92, 0.94], amount: 0.24, dim: 1.02, motes: null },
  wh_river: { tint: [0.9, 0.9, 0.88], amount: 0.28, dim: 1, motes: null },
  wh_wilds: { tint: [0.92, 0.94, 0.9], amount: 0.16, dim: 1.02, motes: null },
};

/** (world/weather.js) The whole of the map is sea country (a gale may come in off the water); the open water and the reefs keep their mists. */
const salt = Object.fromEntries(Object.keys(WUHAI_NODES).map((id) => [id, true]));
const misty = { wh_sea: 0.12, jiaotan: 0.1, jiaoren: 0.12, shenlou: 0.2, chenchuan: 0.08, jiangkou: 0.08, wh_river: 0.1 };

/** Their days (world/people.js ROUTINES): [from hour, [x, y], what they do]. 阿漣 is on her rocks only after dark ('home': in the sea). */
const routines = {
  su_qingyao: {
    wangchao: [
      [0, [2620, 1780], 'home'],
      [7, [2760, 1990], 'stand'],
      [17, [2700, 1640], 'stand'],
      [21, [2620, 1780], 'home'],
    ],
  },
  deng_sou: {
    dengta: [
      [0, [4600, 2450], 'home'],
      [6, [4640, 2470], 'stand'],
      [18, [4690, 2600], 'stand'],
    ],
  },
  chao_niang: {
    wangchao: [
      [0, [2700, 1490], 'home'],
      [5, [2700, 1490], 'stand'],
      [20, [2700, 1490], 'home'],
    ],
  },
  a_lian: {
    jiaoren: [
      [0, [3740, 3420], 'stand'],
      [5, [3740, 3420], 'home'],
      [19.5, [3740, 3420], 'stand'],
    ],
  },
  // (2.2) 衛長庚, the finger sealed back (world/finger.js): a 散修 now, at the 酒肆 from morning till late
  wei_changgeng: {
    wangchao: [
      [0, [2520, 1822], 'home'],
      [9, [2575, 1905], 'drink'],
      [23, [2520, 1822], 'home'],
    ],
  },
};

/** Where they stand, by the region they are in (places.js NPC_SPOTS). */
const spots = {
  // (2.1) 蘇清瑤, if she came out to sea with you (content/events/page.js su_nopage): by the south gate, looking at the harbour
  su_qingyao: { wangchao: [2760, 1990] },
  deng_sou: { dengta: [4640, 2470] },
  chao_niang: { wangchao: [2700, 1490] },
  a_lian: { jiaoren: [3740, 3420] },
  wei_changgeng: { wangchao: [2575, 1905] },
};

export const WUHAI_LAND = { ...WUHAI_LAND_BASE, gather, wanderers, folk, calls, extras, wildlife, encounter, ambient, flavor, loot, routines, spots, moods, salt, misty };
