// The shape of the land you are on. Every map is one continuous painted world
// of the same size (WORLD_W × WORLD_H); what is drawn on it — regions,
// mountains, rivers, roads — belongs to the map. These are 東荒・青石一帶's;
// crossing into another map (world/atlas.js useMap) puts that map's in their
// place (the bindings below are live: whoever imported them sees the change).
// Units are world units; one grid cell is CELL units square.

export const WORLD_W = 5200;
export const WORLD_H = 4600;
export const CELL = 40;
export const COLS = WORLD_W / CELL; // 130
export const ROWS = WORLD_H / CELL; // 115

/** Terrain kinds. pass: can walk; speed: walking speed multiplier. */
export const T = {
  VOID: 0,
  GRASS: 1,
  ROAD: 2,
  FARM: 3,
  FOREST: 4,
  DEEP: 5,
  HILL: 6,
  PEAK: 7,
  CLIFF: 8,
  WATER: 9,
  SAND: 10,
  WASTE: 11,
  PAVED: 12,
  BRIDGE: 13,
  WALL: 14,
  GATE: 15,
  TRAIL: 16,
  TALLGRASS: 17,
  DUNE: 18,
  QUICK: 19,
  SNOW: 20,
  ICE: 21,
  THIN: 22,
  PAPER: 23,
};

export const TERRAIN = {
  [T.VOID]: { name: '雲霧', pass: false, speed: 0 },
  [T.GRASS]: { name: '草地', pass: true, speed: 1 },
  [T.ROAD]: { name: '官道', pass: true, speed: 1.3 },
  [T.FARM]: { name: '田野', pass: true, speed: 0.9 },
  [T.FOREST]: { name: '樹林', pass: true, speed: 0.75 },
  [T.DEEP]: { name: '密林', pass: true, speed: 0.55 },
  [T.HILL]: { name: '山坡', pass: true, speed: 0.8 },
  [T.PEAK]: { name: '山峰', pass: false, speed: 0 },
  [T.CLIFF]: { name: '峭壁', pass: false, speed: 0 },
  [T.WATER]: { name: '水', pass: false, speed: 0 },
  [T.SAND]: { name: '河灘', pass: true, speed: 0.85 },
  [T.WASTE]: { name: '荒原', pass: true, speed: 0.9 },
  [T.PAVED]: { name: '石板路', pass: true, speed: 1.15 },
  [T.BRIDGE]: { name: '橋', pass: true, speed: 1.2 },
  [T.WALL]: { name: '牆', pass: false, speed: 0 },
  [T.GATE]: { name: '山門', pass: true, speed: 1 },
  [T.TRAIL]: { name: '小徑', pass: true, speed: 1.1 },
  [T.TALLGRASS]: { name: '荒草', pass: true, speed: 0.8 },
  // the desert's (西漠, 0.22): dunes the wind shapes, and sand that swallows what stands on it
  [T.DUNE]: { name: '沙丘', pass: true, speed: 0.8 },
  [T.QUICK]: { name: '流沙', pass: true, speed: 0.55 },
  // the north's (北原, 0.23): snow lying deep, and the ice of a lake frozen to the bottom
  [T.SNOW]: { name: '雪地', pass: true, speed: 0.78 },
  [T.ICE]: { name: '冰面', pass: true, speed: 1.05 },
  // (北冥) ice gone thin and dark over moving water: you can walk on it — till it gives
  [T.THIN]: { name: '薄冰', pass: true, speed: 0.95 },
  // (3.0, 天傾) where the sky has come down on the ground, and lies there in folds: nobody walks in under it
  [T.PAPER]: { name: '天', pass: false, speed: 0 },
};

/**
 * Regions, in priority order: the first shape containing a cell owns it.
 * `requires` hides a region until a story flag is set (it reads as the
 * region around it until then).
 */
export let REGION_SHAPES = [
  { id: 'hidden_cave', circle: [1176, 2590, 70], requires: 'cave_found' },
  // up where no road goes (see AIRY)
  { id: 'crane_peak', ellipse: [1620, 2212, 96, 60] },
  { id: 'sword_peak', ellipse: [3620, 425, 92, 70] },
  { id: 'river_isle', ellipse: [4862, 2150, 62, 165] },
  { id: 'qingshi_town', poly: [[1820, 2860], [2700, 2850], [2760, 3420], [1860, 3440], [1760, 3200]] },
  { id: 'luoxia_market', poly: [[3600, 2240], [4320, 2240], [4320, 2880], [3600, 2880]] },
  { id: 'qingxu_temple', poly: [[760, 2960], [1380, 2940], [1420, 3470], [800, 3490]] },
  { id: 'fox_shrine', poly: [[2860, 2820], [3340, 2820], [3360, 3210], [2880, 3230]] },
  { id: 'mirror_lake', poly: [[2880, 3420], [3660, 3420], [3680, 4060], [2880, 4080]] },
  { id: 'crane_ferry', poly: [[4200, 3600], [4700, 3560], [4760, 4320], [4220, 4340]] },
  // the pass over the southern hills, to 南嶺
  { id: 'south_pass', poly: [[2440, 4180], [2800, 4180], [2820, 4600], [2420, 4600]] },
  // the gap in the western mountains, past 古戰場: to 西漠
  { id: 'west_pass', poly: [[0, 380], [420, 380], [440, 760], [0, 760]] },
  // the ridge in the northern mountains, past 斷石門 and under 斷劍峰: to 北原
  { id: 'yanhui_pass', poly: [[2860, 0], [3280, 0], [3270, 330], [2870, 330]] },
  { id: 'farmland', poly: [[1650, 3420], [2880, 3400], [2880, 3990], [1700, 4000]] },
  { id: 'lingxi_valley', ellipse: [600, 1820, 420, 460] },
  { id: 'qingyun_sect', poly: [[3780, 560], [4720, 600], [4740, 1760], [3820, 1790]] },
  { id: 'ancient_ruins', poly: [[1740, 240], [3460, 210], [3780, 700], [3360, 1130], [1940, 1130], [1580, 700]] },
  { id: 'black_forest', poly: [[940, 1130], [1700, 1070], [3360, 1140], [3520, 1660], [3160, 2090], [2150, 2060], [1140, 2010]] },
  { id: 'qingshi_hill', poly: [[640, 2040], [2060, 2050], [2160, 2840], [1700, 2900], [1360, 2950], [700, 2950]] },
  { id: 'great_river', fromTerrain: T.WATER, river: 'great' },
  { id: 'wilds', default: true },
];

/**
 * Impassable mountain masses inside the playable world: [cx, cy, rx, ry]. ((2.2) a fifth, 'pillar': no mountain, but a
 * stone pillar standing there — too slight to rise as a mountain, it would not be seen in three dimensions.)
 */
export let PEAKS = [
  // 青石山
  [1000, 2300, 170, 120],
  [1180, 2470, 110, 90],
  [1620, 2200, 160, 110],
  [1780, 2380, 110, 90],
  [880, 2720, 130, 110],
  [1500, 2800, 90, 70],
  [1960, 2600, 90, 80],
  // 西北群山（靈溪谷外）
  [260, 1100, 220, 260],
  [1050, 1500, 140, 220],
  [300, 2500, 200, 240],
  [520, 2950, 160, 180],
  // 古戰場與青雲宗之間
  [3620, 420, 180, 200],
  // 南方丘陵
  [1250, 4200, 220, 140],
  [2050, 4300, 260, 120],
  [3050, 4300, 200, 120],
  [3900, 4150, 180, 160],
  [600, 3900, 220, 260],
  // 東荒野地裡零星的山頭
  [3350, 1950, 120, 100],
  [2700, 2350, 110, 90],
  [3850, 3300, 120, 110],
];

/**
 * Places no road goes: the flat tops of two peaks, and a sandbar out in the
 * great river. You get there through the air — a 飛行法器 reaches the lower
 * peak and the sandbar, only a flying sword the higher peak — or, to the
 * sandbar, on 踏雲步's long leaps over the water. Each matches its shape in
 * REGION_SHAPES. level: how high a summit's ground stands.
 */
export let AIRY = [
  { id: 'crane_peak', kind: 'summit', at: [1620, 2212], r: [96, 60], level: 248 },
  { id: 'sword_peak', kind: 'summit', at: [3620, 425], r: [92, 70], level: 384 },
  { id: 'river_isle', kind: 'isle', at: [4862, 2150], r: [62, 165] },
];

/** The cliff of 斷魂崖, as a thick line. */
export let CLIFF_LINES = [[[1230, 2625], [1480, 2660], 34]];

/** 靈溪谷 is ringed by cliffs, open only where its stream leaves (the gorge). */
export let VALLEY = { cx: 600, cy: 1820, rx: 420, ry: 460, ring: 0.14, gorge: [1000, 2010], gorgeHalf: 0.24 };

/**
 * 青雲宗: a mountain massif with a plateau on top and stairs up the south face. name: whose 護山大陣 keeps
 * the air over it; member: the flag of those it lets through (another map's sect has its own).
 */
export let SECT = {
  massif: [[3800, 600], [4700, 640], [4720, 1720], [3840, 1760]],
  plateau: [4300, 1080, 330, 240],
  gateY: 1420,
  gateX: [4200, 4320],
  name: '青雲宗',
  member: 'sect_member',
};

/**
 * The great river and the stream 靈溪. width in world units. from: the lake
 * (index) a stream runs out of; to: the level it runs down to (the low water,
 * height.js LEVEL.lake, if not given).
 */
export let RIVERS = [
  { id: 'great', width: 380, pts: [[4920, -40], [4830, 900], [4880, 1900], [4800, 2900], [4760, 3700], [4860, 4640]] },
  { id: 'lingxi', width: 52, from: 1, pts: [[560, 1770], [780, 1890], [950, 2010], [1050, 2110], [1150, 2230], [1260, 2380], [1420, 2560], [1600, 2720], [1740, 2900], [1790, 3120], [1850, 3400], [2300, 3600], [2700, 3650], [2960, 3690]] },
];

/** Lakes: [cx, cy, rx, ry, level?] (a level of its own; else just under the ground it lies in). */
export let LAKES = [
  [3270, 3740, 320, 230, 3],
  [560, 1760, 95, 62],
];

/** Roads (官道) and trails (小徑). Water crossings become bridges. */
export let ROADS = [
  { kind: 'road', width: 56, pts: [[1060, 3240], [1400, 3220], [1650, 3180], [1840, 3150], [2740, 3140], [2980, 3120], [3250, 3020], [3450, 2800], [3600, 2580]] },
  { kind: 'road', width: 56, pts: [[3600, 2560], [4320, 2560]] },
  { kind: 'road', width: 56, pts: [[3960, 2240], [3960, 2880]] },
  { kind: 'road', width: 52, pts: [[3960, 2240], [4020, 2050], [4130, 1880], [4190, 1760], [4235, 1600], [4260, 1440], [4290, 1330]] },
  { kind: 'road', width: 52, pts: [[3960, 2880], [4000, 3150], [4200, 3450], [4450, 3800], [4590, 3950]] },
  { kind: 'trail', width: 34, pts: [[2150, 2860], [1950, 2760], [1700, 2620], [1460, 2480], [1340, 2300], [1300, 2100], [1500, 1900], [1800, 1750], [2150, 1550], [2450, 1300], [2560, 1130], [2600, 900], [2600, 700]] },
  { kind: 'trail', width: 30, pts: [[1310, 2160], [1180, 2080], [1060, 1990], [900, 1880], [750, 1780]] },
  { kind: 'trail', width: 30, pts: [[2150, 1550], [2700, 1500], [3200, 1650], [3500, 1900], [3800, 2100], [3960, 2240]] },
  { kind: 'trail', width: 26, pts: [[2740, 3140], [2900, 3080], [3040, 3030]] },
  { kind: 'trail', width: 26, pts: [[2980, 3120], [3150, 3300], [3260, 3470]] },
  { kind: 'trail', width: 26, pts: [[2250, 3420], [2250, 3920]] },
  // on south, up over the hills to the pass (and 南嶺 beyond)
  { kind: 'trail', width: 30, pts: [[2250, 3920], [2390, 4060], [2550, 4230], [2600, 4400], [2614, 4570]] },
  // 西陲古道: on west from 古戰場, half buried, to the gap in the mountains (and 西漠 beyond)
  { kind: 'trail', width: 28, pts: [[2600, 700], [2250, 640], [1900, 600], [1560, 500], [1100, 470], [650, 520], [300, 560], [20, 560]] },
  // 北嶺古道: on north from 斷石門, up over the ridge (and 北原 beyond)
  { kind: 'trail', width: 28, pts: [[2600, 700], [2760, 560], [2920, 400], [3040, 240], [3070, 20]] },
  { kind: 'trail', width: 26, pts: [[1760, 3800], [2860, 3790]] },
  { kind: 'trail', width: 24, pts: [[1400, 3220], [1450, 2980], [1700, 2780]] },
  { kind: 'trail', width: 24, pts: [[1060, 3240], [1060, 3120]] },
  { kind: 'trail', width: 24, pts: [[3600, 2580], [3380, 2420], [3100, 2380], [2860, 2300]] },
  // 鎮南的小巷
  { kind: 'lane', width: 30, pts: [[1900, 3303], [2700, 3298]] },
  // 渡口的棧橋，湖心亭的木橋
  { kind: 'pier', width: 28, pts: [[4545, 3935], [4690, 3975]] },
  { kind: 'pier', width: 26, pts: [[3260, 3455], [3260, 3570]] },
];

/** 落霞坊市的城牆: the ring of cells just inside this rectangle. Roads make the gates. */
export let MARKET_WALL = [3600, 2240, 4320, 2880];
/** How that wall is built (another map's may be of mud), and the name over its gate. */
export let WALL_LOOK = { mud: false, name: '落霞坊' };

/**
 * The world's edge: mountains to the north, west and south (and east, if
 * `east`), the river to the east. gaps: passes through the mountains to the
 * next map ({ side, at: where along that side, half: half its width, depth:
 * how far the mountains stand back there }).
 */
export let BORDER = {
  north: 170, west: 150, south: 4370, eastRiver: 'great',
  gaps: [{ side: 'south', at: 2610, half: 170, depth: 360 }, { side: 'west', at: 560, half: 170, depth: 360 }, { side: 'north', at: 3070, half: 170, depth: 360 }],
};

/** The river whose far bank is the edge of the world (beyond it only mist and water), and its region. */
export let EDGE_RIVER = 'great';
export let RIVER_REGION = 'great_river';
/** (1.0) Which side of the map the river edge is on (the mist lies beyond it), and what you are told if you would fly into it. */
export let EDGE_SIDE = 'east';
export let MIST_SAY = '江那邊雲霧太濃，辨不清方向。要過江，得到白鶴渡坐船。';
/** (1.0) The sky over a walled city that is not to be flown ({ region, name, event? }: 中州's 臨江城, 天衍城; world/explore.js cityWatch). */
export let NO_FLY = null;
/** (1.0) A map's own colours for what it builds (art/gl/buildings.js COL names → [r, g, b]): 中州's white stone, deep tile. */
export let BUILD_PALETTE = null;

/**
 * (2.0) A map on the sea (無盡海): the region the open water belongs to (its cells are all water; with the water
 * joined to it, it is 'the sea': world/terrain.js g.sea, height.js), and what you are told at the edge of the world
 * on each side ({ north, west, south, east }: the sea's edge is not a range of mountains).
 */
export let SEA_REGION = null;
export let EDGE_SAY = null;
/** (2.0) Where a fishing boat puts ashore one it pulled out of the sea (the nearest of these places). */
export let RESCUE = [];

/**
 * (2.2) A map of islands (無盡海・歸墟一帶):
 * - ISLES: every shore a swimmer could climb out on is ground a foot can be on (world/terrain.js reachable floods out
 *   from each of them, not only from REACH_FROM);
 * - DEEP: where the sea goes down into the dark ({ at, r: an ellipse, say }): nothing flies or swims in past its rim;
 * - POCKETS: the places down under the sea, reached only by the way down ({ region: { at: a spot surely in it, say:
 *   what you are told if you would fly up out of it; (3.0) rock: [x0, y0, x1, y1] — shut in on every side by rock, no
 *   mountain stands over it, and there is no cloud over what you have not walked of it, only the dark } });
 * - SUNK: ground the sea gives up only on some nights ({ region, when }: 海市, on the night of the full moon);
 * - FAR: the edge you fly off over the open sea to another map ({ side, event });
 * - RESCUE_SAY: who pulls you out of the sea there, if not the fishermen;
 * - CARRY_SAY: (3.0) who finds you, where one who falls on land is carried home to RESCUE's place (a function of the state).
 * (2.3) THREAD: a thread of water a hand deep over ground you walk on ({ region, pts, width }: 墟底's, the last of the
 * 天河's water — drawn by art/worldview.js; its bed is sand in the grid).
 */
export let ISLES = false;
export let DEEP = null;
export let POCKETS = null;
export let SUNK = null;
export let FAR = null;
export let RESCUE_SAY = null;
export let CARRY_SAY = null;
export let THREAD = null;

/**
 * (3.0) 天傾, where the pillar of 不周山 fell and the sky came down after it:
 * - RIDGES: a stone pillar lying on the land, that you can walk along the top of ({ a, b: from its foot to its head;
 *   top: half the width of its crown (walked on); side: how wide its sheer side is; back: how much further the rubble
 *   lies along its north foot (behind it, where the view does not reach); height; pieces: [from, to, ramp, ramp] along
 *   it — it broke when it fell, and at each broken end the rubble makes a slope up }): world/terrain.js ridgeAt;
 * - SKY: how low the sky hangs ({ a, b: the line where it touches the ground (the land lies to the right of a → b);
 *   low: its height at that line; rise: how much higher it is for every step away from there; say }): nothing flies
 *   through it (world/air.js), and past the line the ground is under it (T.PAPER);
 * - LAMP: the eye that is the light there, for want of a sun ({ at, high: how high in its rock, holes: where the sky is
 *   eaten through and the dark comes down, [x, y, r] }: world/candle.js).
 */
export let RIDGES = [];
export let SKY = null;
export let LAMP = null;

/** The region a cell belongs to when no shape claims it. */
export let HOME_REGION = 'wilds';

/** Where the ground anyone can walk to is flooded out from (a spot certainly on it). */
export let REACH_FROM = [1060, 3205];

/** The lie of the wild land (height.js): [x, y, height, reach]. */
export let UPLAND = [
  // the north-west uplands and the old battlefield
  [700, 600, 205, 450], [1500, 550, 195, 400], [2600, 650, 170, 450], [3500, 700, 160, 350], [4150, 350, 140, 300], [4550, 350, 30, 220],
  // the ridge over to 北原 climbs out of the battlefield
  [3060, 60, 236, 330],
  // 黑風林
  [1250, 1500, 150, 350], [2300, 1550, 125, 380], [3200, 1600, 95, 350],
  // 靈溪谷 and the high side of 青石山
  [600, 1820, 150, 260], [1000, 2150, 135, 220], [1350, 2350, 118, 220], [1800, 2300, 100, 250],
  // the low side of 青石山, under 斷魂崖
  [1300, 2820, 50, 180], [850, 2850, 58, 220], [2000, 2700, 40, 180],
  // the open wilds, falling east to the river
  [2600, 2250, 55, 300], [3200, 2350, 40, 300], [3700, 1950, 48, 300], [4300, 1950, 40, 260], [4650, 1200, 60, 260],
  [4500, 2900, 18, 300], [3800, 3300, 20, 280], [4700, 420, 5, 260],
  // west and south
  [350, 3500, 75, 350], [1300, 3700, 30, 300], [2400, 4150, 15, 300], [3500, 4200, 12, 300], [4500, 4300, 8, 300],
];

// ── which map's shape this is ──

/** 東荒・青石一帶, as above (what a map file gives for its own land). */
export const DONGHUANG_GEO = {
  REGION_SHAPES, PEAKS, AIRY, CLIFF_LINES, VALLEY, SECT, RIVERS, LAKES, ROADS, MARKET_WALL, WALL_LOOK, BORDER,
  EDGE_RIVER, RIVER_REGION, EDGE_SIDE, MIST_SAY, HOME_REGION, REACH_FROM, UPLAND,
};

/** Put another map's land in place (world/atlas.js). A map leaves out what it does not have (no sect, no walled market…). */
export function setGeo(g) {
  REGION_SHAPES = g.REGION_SHAPES;
  PEAKS = g.PEAKS || [];
  AIRY = g.AIRY || [];
  CLIFF_LINES = g.CLIFF_LINES || [];
  VALLEY = g.VALLEY || null;
  SECT = g.SECT || null;
  RIVERS = g.RIVERS || [];
  LAKES = g.LAKES || [];
  ROADS = g.ROADS || [];
  MARKET_WALL = g.MARKET_WALL || null;
  WALL_LOOK = g.WALL_LOOK || { mud: false, name: '' };
  BORDER = g.BORDER;
  EDGE_RIVER = g.EDGE_RIVER || null;
  RIVER_REGION = g.RIVER_REGION || null;
  EDGE_SIDE = g.EDGE_SIDE || 'east';
  MIST_SAY = g.MIST_SAY || '雲霧太濃，辨不清方向。';
  NO_FLY = g.NO_FLY || null;
  BUILD_PALETTE = g.BUILD_PALETTE || null;
  SEA_REGION = g.SEA_REGION || null;
  EDGE_SAY = g.EDGE_SAY || null;
  RESCUE = g.RESCUE || [];
  ISLES = !!g.ISLES;
  DEEP = g.DEEP || null;
  POCKETS = g.POCKETS || null;
  SUNK = g.SUNK || null;
  FAR = g.FAR || null;
  RESCUE_SAY = g.RESCUE_SAY || null;
  CARRY_SAY = g.CARRY_SAY || null;
  THREAD = g.THREAD || null;
  RIDGES = g.RIDGES || [];
  SKY = g.SKY || null;
  LAMP = g.LAMP || null;
  HOME_REGION = g.HOME_REGION;
  REACH_FROM = g.REACH_FROM;
  UPLAND = g.UPLAND || [];
}
