// 天時: the weather over the land, hour by hour, and the signs in the sky.
// It comes from the save's seed, not from chance: the same save at the
// same hour always has the same sky. A front passes over the whole of
// 青石一帶 at once, though the valley, the lake and the river keep their
// mists longer, and the high peaks stand above the clouds.

import { seasonOf, dateOf, dayAt, DAYS_PER_YEAR } from '../core/calendar.js';
import { NODES, mapOf } from './map.js';
import { foxStorm } from './foxnight.js';
import { landTable } from './maps/index.js';
import { nightDay } from './night.js';
import { dayanOf } from './dayan.js';

/**
 * Kinds of weather. walk: how fast you go on foot in it; see: how far you
 * (and anything looking for you) can see; dim: how much it darkens the day;
 * wet: fire burns weaker in it; thunder: lightning finds what flies.
 */
export const WEATHER = {
  clear: { name: '晴', walk: 1, see: 1, dim: 0 },
  cloudy: { name: '陰', walk: 1, see: 0.95, dim: 0.14 },
  rain: { name: '雨', walk: 0.92, see: 0.8, dim: 0.28, wet: true },
  storm: { name: '雷雨', walk: 0.86, see: 0.65, dim: 0.42, wet: true, thunder: true },
  fog: { name: '霧', walk: 0.97, see: 0.55, dim: 0.12, fog: true },
  snow: { name: '雪', walk: 0.88, see: 0.8, dim: 0.16, snow: true },
  // dry country's (西漠, 0.22): a noon sun that burns, a wind that is all sand (nothing flies in it)
  heat: { name: '烈日', walk: 0.94, see: 0.94, dim: 0, heat: true },
  sandstorm: { name: '沙暴', walk: 0.7, see: 0.4, dim: 0.36, sand: true },
  // the frozen country's (北原, 0.23): a wind full of snow, where you cannot see your hand or keep to the air
  blizzard: { name: '暴風雪', walk: 0.66, see: 0.38, dim: 0.34, snow: true, blizzard: true },
  // (2.0) the sea's (無盡海): a gale off the water, rain driven flat by it (nothing keeps to the air in it)
  gale: { name: '颶風', walk: 0.8, see: 0.55, dim: 0.42, wet: true, gust: true },
  // (3.0) under the eye (天傾, world/candle.js) nothing falls from the sky: it is too low to hold any. What there is, is
  // the eye open, or shut; and its breath, 「吹為冬，呼為夏」 — cold as it blows (of a morning), hot as it breathes out
  // (of an afternoon). Over 雷澤 the lightning is always there: on the water, and looking for what flies
  candle: { name: '燭照', walk: 1, see: 1, dim: 0 },
  shut: { name: '閉目', walk: 1, see: 0.9, dim: 0 },
  chui: { name: '吹氣', walk: 0.97, see: 1, dim: 0.06, breath: 'cold' },
  hu: { name: '呼氣', walk: 0.97, see: 1, dim: 0, breath: 'hot' },
  dianguang: { name: '電光', walk: 1, see: 0.92, dim: 0.12, thunder: true },
};

/** Signs in the sky. */
export const SIGNS = {
  fullmoon: { name: '月圓', desc: '十五的月亮。月華如水，打坐的人覺得靈氣格外清透；陰物也格外躁動。' },
  bloodmoon: { name: '血月', desc: '月亮邊上一圈血紅。老人們說這不是好兆頭：山裡的東西今夜都紅了眼。' },
  tide: { name: '靈潮', desc: '天地靈氣漲潮的日子，一年兩回。這幾天修煉，事半功倍。' },
};

function h1(seed, n) {
  let h = Math.imul(n | 0, 374761393) ^ Math.imul(seed | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Smooth noise along one line (time). */
function noise1(seed, x) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return h1(seed, i) + (h1(seed, i + 1) - h1(seed, i)) * u;
}

/** How each season leans: wetter or drier, how much of its rain is storm, how misty. */
const LEAN = {
  spring: { wet: 0.02, storm: 0.25, fog: 0.02 },
  summer: { wet: 0.02, storm: 0.6, fog: -0.02 },
  autumn: { wet: -0.04, storm: 0.12, fog: 0.04 },
  winter: { wet: 0.02, storm: 0, fog: 0.03 },
};

/** Places that keep their mists. */
const MISTY = { lingxi_valley: 0.12, mirror_lake: 0.1, black_forest: 0.05, river_isle: 0.12, great_river: 0.12, crane_ferry: 0.08, ...landTable('misty') };

/** Dry country (another map's, world/maps/): no rain and no mist there. */
const ARID = landTable('arid');
/** Frozen country (another map's): no rain there, only snow, and in a hard wind a blizzard. */
const FRIGID = landTable('frigid');
/** (2.0) Sea country (another map's): where a front would storm, a gale comes in off the water (most in summer and autumn). */
const SALT = landTable('salt');
/** (3.0) The eye's country (another map's: 天傾): no weather of the sky's at all ('thunder': the lightning marsh). */
const STILL = landTable('still');
const GALE = { spring: 0.8, summer: 0.74, autumn: 0.76, winter: 0.84 };

/** Is this frozen country (it is cold there whatever the weather)? */
export function frigid(region) {
  return !!FRIGID[region];
}

/** Is this dry country (no petals drift there, no leaves: only sand)? */
export function arid(region) {
  return !!ARID[region];
}

/** The hour of the world, counted from the first morning. */
const hourOf = (s) => s.day * 24 + (s.tod ?? 8);

/** The weather over a region at an hour (now, here, if not said). */
export function weatherAt(s, region = s.player?.loc, hour = hourOf(s)) {
  // (tools and tests can hold the sky still)
  if (s.vars?.sky && WEATHER[s.vars.sky]) return s.vars.sky;
  // (0.26) a 雷劫 under way: the 劫雲 over everything — dark, the rain, the thunder
  if (s.jie?.on && s.jie.kind === 'leijie') return 'storm';
  // (3.1) …and over 東荒, on the night 胡三娘's comes down
  if (foxStorm(s, hour) && mapOf(region) === 'donghuang') return 'storm';
  if (STILL[region]) return eyeWeather(STILL[region], ((hour % 24) + 24) % 24);
  const seed = (s.seed | 0) ^ 0x5bd1e995;
  const day = Math.floor(hour / 24);
  // the first three days of a life are fair (a first look at the world should be a clear one)
  if (day < 3) return 'clear';
  const season = seasonOf(day);
  const L = LEAN[season];
  // up on a high peak you stand above it all
  if (NODES[region]?.kind === 'peak') return 'clear';
  const wet = noise1(seed, hour / 14) * 0.7 + noise1(seed + 7, hour / 5) * 0.3 + L.wet;
  if (ARID[region]) return dryWeather(seed, hour, wet, season);
  if (FRIGID[region]) return frozenWeather(seed, hour, wet, season);
  if (SALT[region] && wet > GALE[season]) return 'gale';
  if (wet > 0.66) {
    if (season === 'winter') return 'snow';
    return wet > 0.72 && noise1(seed + 29, hour / 6) < L.storm ? 'storm' : 'rain';
  }
  const tod = ((hour % 24) + 24) % 24;
  const morning = tod >= 4 && tod < 10 ? 0.1 : 0;
  if (noise1(seed + 41, hour / 9) + (MISTY[region] || 0) + L.fog + morning > 0.9) return 'fog';
  if (noise1(seed + 13, hour / 20) > 0.7 || wet > 0.6) return 'cloudy';
  return 'clear';
}

/** (3.0) Is this the eye's country (no moon there, no stars: they are on the ground)? */
export function still(region) {
  return !!STILL[region];
}

/** (3.0) Under the eye: open or shut, its breath out cold of a morning and hot of an afternoon, every day the same. */
function eyeWeather(kind, tod) {
  if (kind === 'thunder') return 'dianguang';
  if (tod >= 19.5 || tod < 5) return 'shut';
  if (tod >= 7 && tod < 10.5) return 'chui';
  if (tod >= 13 && tod < 16.5) return 'hu';
  return 'candle';
}

/**
 * Over dry country the same front brings no rain: where it would rain hard
 * the wind gets up and fills with sand; a little less, and the sky is only
 * dull with dust. A clear day burns from late morning to the middle of the
 * afternoon (not in winter: the desert's winter sun is thin).
 */
function dryWeather(seed, hour, wet, season) {
  if (wet > 0.8) return 'sandstorm';
  if (wet > 0.72 || noise1(seed + 13, hour / 20) > 0.8) return 'cloudy';
  const tod = ((hour % 24) + 24) % 24;
  if (tod >= 11 && tod < 16 && season !== 'winter') return 'heat';
  return 'clear';
}

/**
 * Over frozen country the same front brings snow instead of rain, and where
 * it would storm the wind gets up into a blizzard (more often in winter);
 * between fronts the sky is hard and clear.
 */
function frozenWeather(seed, hour, wet, season) {
  if (wet > (season === 'winter' ? 0.74 : 0.8)) return 'blizzard';
  if (wet > 0.6) return 'snow';
  if (noise1(seed + 13, hour / 20) > 0.74 || wet > 0.55) return 'cloudy';
  return 'clear';
}

/** The weather now, with what it does. */
export function weatherNow(s, region) {
  const id = weatherAt(s, region);
  return { id, ...WEATHER[id] };
}

/** How many hours until it stops raining (or snowing, or blowing sand) here: at most a day. */
export function hoursToClear(s, region = s.player?.loc) {
  const h0 = hourOf(s);
  for (let k = 1; k <= 24; k++) {
    const w = WEATHER[weatherAt(s, region, h0 + k)];
    if (!w.wet && !w.snow && !w.sand) return k;
  }
  return 24;
}

/** Is it a 靈潮 day (twice a year: the tenth to the twelfth of the third and ninth months)? */
export function inTide(day) {
  const { month, day: d } = dateOf(day);
  return (month === 3 || month === 9) && d >= 10 && d <= 12;
}

/**
 * (1.3) After the night of the blood moon: the small ones go on — until the finger on 玉指峰 is seen to. Destroyed,
 * sealed back, or taken (the ink on you): no more. Given to the court: rarer, but they come — (3.1) as long as there is anybody
 * in 欽天監 to dip the brush.
 */
function afterTheNight(s) {
  if (!s.flags?.finger_done) return 0.3;
  return s.flags.finger_court && !dayanOf(s) ? 0.12 : 0;
}

/** Is the full moon tonight a blood moon? (Only now and then, and only from the sixth year: a sign of what is to come.) */
export function bloodMoon(s, day = s.day) {
  // (1.0) 天元三千零二十二年七月十五 (world/night.js; a save that came to 1.3 past it: the next 七月十五): red, whatever else is so
  if (day === nightDay(s)) return true;
  // (2.2) 海上的血月 (world/night.js SEA): red, whatever else is so
  if (day === s.vars?.seaNightDay) return true;
  if (day < dayAt(5, 9) || dateOf(day).day !== 15) return false;
  // (1.2) 欽天監 trying its brush: the nearer 3022 comes, the oftener (one month in five in 3017; by 3022, three in four)
  const y = Math.floor(day / DAYS_PER_YEAR);
  const odds = y <= 5 ? 0.2 : y >= 10 ? (day < nightDay(s) ? 0.75 : afterTheNight(s)) : [0.25, 0.32, 0.42, 0.58][y - 6];
  return h1((s.seed | 0) + 77, Math.floor(day / 30)) < odds;
}

/**
 * Signs in the sky today: the full moon (the fifteenth; a blood moon, now
 * and then, in later years), a 靈潮. night: only those that show at night
 * are moons.
 */
export function skySigns(s, day = s.day) {
  const out = [];
  if (dateOf(day).day === 15) out.push(bloodMoon(s, day) ? 'bloodmoon' : 'fullmoon');
  if (inTide(day)) out.push('tide');
  return out;
}

/** Is it night under a moon of this kind ('fullmoon' or 'bloodmoon')? */
export function moonTonight(s, kind) {
  // (3.0) under the eye there is no moon to be seen, full or red
  if (still(s.player?.loc)) return false;
  const night = s.tod >= 18.5 || s.tod < 5;
  // (the small hours belong to the night before)
  const day = s.tod < 5 ? s.day - 1 : s.day;
  return night && skySigns(s, day).includes(kind);
}

/** The next time a sign comes, from today: { sign, day }, for each sign (within a year). */
export function nextSigns(s) {
  const out = {};
  for (let d = s.day; d < s.day + 360 && Object.keys(out).length < 3; d++) {
    for (const k of skySigns(s, d)) if (!out[k]) out[k] = d;
  }
  return out;
}
