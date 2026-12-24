// 天下輿圖: the maps of the world, and which one you are on. Every map is the
// same size; only one is loaded at a time. Crossing into another (world/
// explore.js crossTo) puts its land, buildings, places and beasts where the
// last map's were (geo.js, places.js: live bindings), and everything built
// from them — the terrain grid, the heights, the fog, the painted world —
// is built again for it, or taken from what was built the last time you
// were there. Whatever keeps such a thing registers with onMapChange.

import { DONGHUANG_GEO, setGeo } from './geo.js';
import { seaRoute } from './searoute.js';
import { DONGHUANG_PLACES, setPlaces } from './places.js';
import { LANDS } from './maps/index.js';

export { seaRoute };

/**
 * Every map. home: where you are put down if nowhere else will do (and where a 歸元符 takes you, failing a
 * town); realm: what it is a match for (the map page says so; nothing stops you going sooner).
 */
export const MAPS = {
  donghuang: { id: 'donghuang', name: '東荒', title: '東荒・青石一帶', realm: '凡人～築基', geo: DONGHUANG_GEO, places: DONGHUANG_PLACES, home: 'qingxu_temple' },
  ...Object.fromEntries(LANDS.map((m) => [m.id, m])),
};

/**
 * The ways from one map to another, by the region you set off from: where
 * they lead (to), where you come out (at, on that map), and how many hours
 * the way takes. (2.0) A way may name the region it sets off from (from), so
 * one landing has more than one; and may be there only some of the time (show).
 */
export const CROSSINGS = {
  south_pass: { to: 'nanling', at: [2614, 210], hours: 6 },
  ling_pass: { to: 'donghuang', at: [2610, 4400], hours: 6 },
  west_pass: { to: 'ximo', at: [5080, 1650], hours: 10 },
  luori_pass: { to: 'donghuang', at: [120, 560], hours: 10 },
  yanhui_pass: { to: 'beiyuan', at: [2600, 4500], hours: 12 },
  xueling_kou: { to: 'donghuang', at: [3070, 60], hours: 12 },
  // (1.0) over the 大江 by the old ferryman's boat: 白鶴渡 ↔ 鶴歸渡 (by: how the map page says it is gone)
  crane_ferry: { to: 'zhongzhou', at: [800, 3900], hours: 8, by: 'boat' },
  heguidu: { to: 'donghuang', at: [4440, 3800], hours: 8, by: 'boat' },
  // (1.2) the 官道 east from 官道關 to 天衍城, three days on the road (papers at the pass: content/events/zhongzhou.js gd_gate)
  guandao_guan: { to: 'tianyan', at: [330, 2930], hours: 72, by: 'road' },
  ty_road: { to: 'zhongzhou', at: [4700, 2700], hours: 72, by: 'road' },
  // (1.2) the 傳送陣 between 臨江城 and 天衍城's 外城: a moment, for 靈石 (and, the capital being shut, papers going in)
  linjiang: { to: 'tianyan', at: [2430, 3150], hours: 1, by: 'array' },
  waicheng: { to: 'zhongzhou', at: [1380, 2630], hours: 1, by: 'array' },
  // (2.0) out to sea: down the 大江 with the old ferryman, from either bank, to its mouth (築基 and up — his rule:
  // content/events/ferry.js, zhongzhou.js), and back up it (slower, against the water); or 上官家's 樓船 from 臨江碼頭
  // to 望潮港 and back, three days each way (content/events/wuhai.js)
  crane_sea: { from: 'crane_ferry', to: 'wuhai', at: [1100, 2100], hours: 24, by: 'boat' },
  heguidu_sea: { from: 'heguidu', to: 'wuhai', at: [1100, 2100], hours: 20, by: 'boat' },
  jiangkou: { to: 'donghuang', at: [4440, 3800], hours: 30, by: 'boat' },
  jiangkou_zz: { from: 'jiangkou', to: 'zhongzhou', at: [800, 3900], hours: 26, by: 'boat' },
  linjiang_docks: { to: 'wuhai', at: [3080, 2290], hours: 72, by: 'ship', show: seaRoute },
  wangchao_port: { to: 'zhongzhou', at: [800, 2900], hours: 72, by: 'ship' },
  // (2.2) on to 歸墟一帶 (content/events/guixu.js): 上官家's bone ship from 望潮港's west pier to 鯨落 and back, five
  // days each way; or flying it yourself, off 外海's east edge or 歸墟一帶's west (the long way's card), two days —
  // and, the 靈力 run out halfway, down into the sea (swim: you come out in the water, at its west; the sea runs east,
  // into 歸墟, and takes you with it whichever way you were going: never on the map page)
  wp_guixu: { from: 'wangchao_port', to: 'guixu', at: [2600, 760], hours: 120, by: 'ship', show: seaRoute },
  jingluo: { to: 'wuhai', at: [2560, 2300], hours: 120, by: 'ship' },
  wh_far: { from: 'wh_sea', to: 'guixu', at: [880, 1120], hours: 48, by: 'fly' },
  wh_far_sea: { from: 'wh_sea', to: 'guixu', at: [240, 1900], hours: 40, by: 'fly', swim: true, show: () => false },
  gx_far: { from: 'gx_sea', to: 'wuhai', at: [4700, 2440], hours: 48, by: 'fly' },
  // (2.3) down into 歸墟 on the ferryman's boat, from any of his piers (content/events/xu.js): down the river, out to
  // sea, and in one night over the rim and down — the 天河's water takes the boat, not the oar — to 墟底; and back up
  // the same way, to the pier you boarded at. Never on the map page (show): only he goes that way.
  xu_down_crane: { from: 'crane_ferry', to: 'guixu', at: [4610, 3176], hours: 12, by: 'boat', show: () => false },
  xu_down_hg: { from: 'heguidu', to: 'guixu', at: [4610, 3176], hours: 12, by: 'boat', show: () => false },
  xu_down_jk: { from: 'jiangkou', to: 'guixu', at: [4610, 3176], hours: 12, by: 'boat', show: () => false },
  xu_up_crane: { from: 'gx_xudi', to: 'donghuang', at: [4440, 3800], hours: 12, by: 'boat', show: () => false },
  xu_up_hg: { from: 'gx_xudi', to: 'zhongzhou', at: [800, 3900], hours: 12, by: 'boat', show: () => false },
  xu_up_jk: { from: 'gx_xudi', to: 'wuhai', at: [1100, 2100], hours: 12, by: 'boat', show: () => false },
  // (3.0) 天傾, west of 北原 (content/events/tianqing.js): on foot from 斷雲崖, round the foot of 不周山, half a day; or
  // from the top of 不周山, west of its gate, flying down to 候門坡 at the foot of the stump — and back up along it
  duanyun_cliffs: { to: 'tianqing', at: [5090, 4000], hours: 6 },
  xilu: { to: 'beiyuan', at: [250, 836], hours: 6 },
  buzhou: { to: 'tianqing', at: [4680, 3450], hours: 2, by: 'fly' },
  houmen: { to: 'beiyuan', at: [900, 506], hours: 2, by: 'fly' },
};

/** (2.0) The region a way sets off from (its own key, unless it names one). */
export function wayFrom(key) {
  return CROSSINGS[key]?.from || key;
}

let current = 'donghuang';
const hooks = [];

/** The map you are on (the one loaded). */
export function mapId() {
  return current;
}

/** The season the map you are on looks like (the north is winter to look at, whatever the month; 天傾 is autumn). */
export function seasonLook(season) {
  return MAPS[current]?.winter ? 'winter' : MAPS[current]?.look || season;
}

/** Call fn(id) whenever another map is put in place (to drop what was built for the last one). */
export function onMapChange(fn) {
  hooks.push(fn);
}

/** Put a map in place (if it is not already). Returns whether anything changed. */
export function useMap(id) {
  if (!MAPS[id]) id = 'donghuang';
  if (id === current) return false;
  current = id;
  setGeo(MAPS[id].geo);
  setPlaces(MAPS[id].places);
  for (const fn of hooks) fn(id);
  return true;
}
