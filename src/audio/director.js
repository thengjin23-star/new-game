// What the sound should be, from what is going on: which music, which of a
// place's sounds and how loud, whether a fight's drums are in, the music
// lowered under a story. soundScene() is a plain function of the game (so
// it can be tested); frame() puts it into effect, and picks up what just
// happened in a fight (each new blow, spell, cry) and your footsteps.

import * as CB from '../world/combat.js';
import * as E from '../world/explore.js';
import { terrainAt } from '../world/terrain.js';
import { T, SKY, LAMP } from '../world/geo.js';
import { weatherNow, skySigns, still } from '../world/weather.js';
import { underEye, blinkOf, isDark, lidAt } from '../world/candle.js';
import { bolts } from '../art/skylive.js';
import { seasonOf } from '../core/calendar.js';
import { landTable } from '../world/maps/index.js';
import { sunkCovers } from '../world/tide.js';
import { maiOf } from '../world/maiwang.js';
import { jiaziNight, JIAZI_SHORES } from '../world/ferryman.js';
import { breakupNow, pactNow, testNow } from '../world/copies.js';
import { palaceNow } from '../world/dayan.js';
import { seasonLook } from '../world/atlas.js';
import { endingOpen } from '../world/ending.js';
import { ctx, unlockOn, onReady, duck, muffle, setLight } from './engine.js';
import { setCue, setFight, wake } from './music.js';
import { setBeds, happen } from './ambience.js';
import * as FX from './sfx.js';

/** Which music a region has (its kind of place). */
export const PLACE = {
  qingshi_town: 'town',
  luoxia_market: 'market',
  qingxu_temple: 'temple',
  qingshi_hill: 'hill',
  wilds: 'hill',
  farmland: 'farm',
  mirror_lake: 'lake',
  black_forest: 'forest',
  lingxi_valley: 'valley',
  ancient_ruins: 'ruins',
  qingyun_sect: 'sect',
  fox_shrine: 'shrine',
  crane_ferry: 'river',
  great_river: 'river',
  river_isle: 'river',
  hidden_cave: 'cave',
  crane_peak: 'peak',
  sword_peak: 'peak',
  south_pass: 'hill',
  west_pass: 'hill',
  yanhui_pass: 'snowpass',
  // the other maps' regions
  ...landTable('sound'),
};

/** The sounds of each kind of place (beds 0–1), and what happens there now and then (odds a second). */
const SOUNDS = {
  town: { beds: { wind: 0.2, crowd: 0.8 }, day: { birds: 0.05 }, night: { clapper: 0.012 } },
  market: { beds: { wind: 0.15, crowd: 1.1 }, day: { birds: 0.02 }, night: { clapper: 0.008 } },
  temple: { beds: { wind: 0.4, leaves: 0.3 }, day: { birds: 0.1, chimes: 0.035 }, night: { chimes: 0.03, owl: 0.008 } },
  hill: { beds: { wind: 0.6, leaves: 0.25 }, day: { birds: 0.08 }, night: { owl: 0.01, howl: 0.005 } },
  farm: { beds: { wind: 0.3, stream: 0.25 }, day: { birds: 0.12 }, night: { frogs: 0.05 } },
  lake: { beds: { wind: 0.35, stream: 0.3 }, day: { birds: 0.06 }, night: { frogs: 0.04 } },
  forest: { beds: { wind: 0.35, leaves: 0.8 }, day: { birds: 0.04 }, night: { owl: 0.015, howl: 0.008 } },
  valley: { beds: { wind: 0.25, stream: 0.9, leaves: 0.3 }, day: { birds: 0.08 }, night: { owl: 0.008 } },
  ruins: { beds: { wind: 0.9, drone: 0.4 }, day: {}, night: { howl: 0.006 } },
  sect: { beds: { wind: 0.5, leaves: 0.2 }, day: { birds: 0.06, bell: 0.012 }, night: { bell: 0.006 } },
  shrine: { beds: { wind: 0.35, leaves: 0.4 }, day: { birds: 0.05, chimes: 0.02 }, night: { chimes: 0.04, owl: 0.01 } },
  river: { beds: { wind: 0.5, river: 0.9 }, day: { birds: 0.03 }, night: {} },
  cave: { beds: { drone: 0.25 }, day: { drip: 0.35 }, night: { drip: 0.35 } },
  peak: { beds: { wind: 1.2 }, day: {}, night: {} },
  // 南嶺
  village: { beds: { wind: 0.3, leaves: 0.45, crowd: 0.3 }, day: { birds: 0.08 }, night: { frogs: 0.03, owl: 0.006 } },
  jungle: { beds: { leaves: 0.9, wind: 0.2, drone: 0.12 }, day: { birds: 0.05 }, night: { owl: 0.012, howl: 0.004 } },
  marsh: { beds: { wind: 0.25, stream: 0.15 }, day: { frogs: 0.05, birds: 0.03 }, night: { frogs: 0.09 } },
  gu: { beds: { wind: 0.4, drone: 0.35, leaves: 0.3 }, day: {}, night: { owl: 0.008 } },
  falls: { beds: { river: 1.1, wind: 0.3 }, day: { birds: 0.05 }, night: {} },
  nanwilds: { beds: { wind: 0.5, leaves: 0.35 }, day: { birds: 0.08 }, night: { owl: 0.01, howl: 0.004 } },
  // 西漠: wind and sand, a caravan's bells far off; at the spring, people and water
  fort: { beds: { wind: 0.95, sand: 0.2 }, day: { camelbell: 0.006 }, night: { howl: 0.006 } },
  oasis: { beds: { wind: 0.3, crowd: 0.45, stream: 0.12, leaves: 0.2 }, day: { birds: 0.05, camelbell: 0.02 }, night: { frogs: 0.02, camelbell: 0.006 } },
  gobi: { beds: { wind: 0.85, sand: 0.25 }, day: { camelbell: 0.005 }, night: { howl: 0.008 } },
  desert: { beds: { wind: 0.7, sand: 0.35 }, day: {}, night: { howl: 0.004 } },
  lostcity: { beds: { wind: 0.8, sand: 0.2, drone: 0.35 }, day: {}, night: { howl: 0.004 } },
  deadtemple: { beds: { wind: 0.6, drone: 0.25 }, day: { chimes: 0.015 }, night: { chimes: 0.02, bell: 0.004 } },
  tomb: { beds: { drone: 0.4 }, day: { drip: 0.08 }, night: { drip: 0.08 } },
  // 北原: the wind, and under it the snow's hiss; the town's hammers and talk; the mine's drip; wolves far off on the ice
  snowpass: { beds: { wind: 1, sand: 0.15 }, day: {}, night: { howl: 0.006 } },
  minetown: { beds: { wind: 0.45, crowd: 0.55 }, day: { bell: 0.004 }, night: { howl: 0.004 } },
  // 中州 (1.0): the great city loud all day; the docks with the river under the voices; the sword
  // sect's bell; the night market quiet by day and murmuring after dark
  city: { beds: { wind: 0.12, crowd: 1.3 }, day: { birds: 0.02, bell: 0.004 }, night: { clapper: 0.012 } },
  docks: { beds: { wind: 0.3, river: 0.6, crowd: 0.8 }, day: { birds: 0.03 }, night: { clapper: 0.006 } },
  swordsect: { beds: { wind: 0.6, leaves: 0.15 }, day: { bell: 0.014 }, night: { bell: 0.006 } },
  nightmarket: { beds: { wind: 0.25, crowd: 0.35 }, day: { birds: 0.03 }, night: { clapper: 0.004 } },
  // 天衍城 (1.2): the palace terrace hushed, the wind down off the peak, the 午門's bell; 欽天監 under the
  // cliff, wind and a drone, a chime now and then as the hours are kept
  palace: { beds: { wind: 0.55, crowd: 0.15 }, day: { bell: 0.01, birds: 0.02 }, night: { bell: 0.006 } },
  starhall: { beds: { wind: 0.45, drone: 0.12 }, day: { chimes: 0.012 }, night: { chimes: 0.016 } },
  mine: { beds: { drone: 0.45 }, day: { drip: 0.25 }, night: { drip: 0.25 } },
  icesea: { beds: { wind: 0.75, drone: 0.18 }, day: {}, night: { howl: 0.005 } },
  tundra: { beds: { wind: 0.95, sand: 0.18 }, day: {}, night: { howl: 0.012 } },
  camp: { beds: { wind: 0.5, crowd: 0.35 }, day: {}, night: { howl: 0.008 } },
  rift: { beds: { wind: 0.3, drone: 0.3, stream: 0.2 }, day: { chimes: 0.01 }, night: { chimes: 0.012 } },
  highland: { beds: { wind: 1.1 }, day: {}, night: { howl: 0.004 } },
  snowpeak: { beds: { wind: 1.15, sand: 0.12 }, day: {}, night: { howl: 0.006 } },
  pillar: { beds: { wind: 1, drone: 0.4 }, day: {}, night: {} },
  // 無盡海 (2.0): the surf under everything near the sea. Out on it, the wind and the long swell and the
  // gulls; on the flats the waves a little way off; the fishing villages' few voices, a conch from the boats by
  // day, their timbers at night; the harbour loud by day and creaking after dark; the bay of wrecks, its hulks groaning in the
  // wind; the lighthouse cape all wind, its bell at night; 蜃樓島 humming to itself over the water
  sea: { beds: { wind: 0.6, surf: 1 }, day: { gulls: 0.045 }, night: {} },
  shore: { beds: { wind: 0.4, surf: 0.65 }, day: { gulls: 0.04, birds: 0.02 }, night: { frogs: 0.01 } },
  fishing: { beds: { wind: 0.3, surf: 0.45, crowd: 0.3 }, day: { gulls: 0.035, birds: 0.03, conch: 0.006 }, night: { creak: 0.015, clapper: 0.004 } },
  port: { beds: { wind: 0.3, surf: 0.45, crowd: 0.8 }, day: { gulls: 0.03, bell: 0.003, conch: 0.004 }, night: { creak: 0.03, clapper: 0.006 } },
  wreck: { beds: { wind: 0.75, surf: 0.6, drone: 0.3 }, day: { gulls: 0.01, creak: 0.02 }, night: { creak: 0.03, howl: 0.004 } },
  cape: { beds: { wind: 0.95, surf: 0.55 }, day: { gulls: 0.04 }, night: { bell: 0.004 } },
  mirage: { beds: { surf: 0.6, wind: 0.25, shimmer: 0.45 }, day: { chimes: 0.01 }, night: { moonbell: 0.01 } },
  // (2.2) 歸墟一帶: the open sea darker and lower than the west's, few gulls, and now and then a whale's song from far
  // down; 鯨落, the island of bones, its timbers and its whales; 歸墟邊上, the low sound of the sea going down and
  // little else; 海市 on its night, a murmur of voices and bells of shell (any other night or day, it is the sea)
  guixu: { beds: { wind: 0.55, surf: 0.85, drone: 0.12 }, day: { gulls: 0.015, whale: 0.006 }, night: { whale: 0.012 } },
  whalefall: { beds: { wind: 0.6, surf: 0.6, drone: 0.2 }, day: { gulls: 0.02, creak: 0.012, whale: 0.02 }, night: { creak: 0.02, whale: 0.028 } },
  rim: { beds: { abyss: 1, wind: 0.3, surf: 0.25 }, day: {}, night: {} },
  // (2.3) 墟底: the sea far overhead going down, the thread of the 天河's last water, a glint of its silver; no wind
  xudi: { beds: { abyss: 0.8, stream: 0.3, shimmer: 0.45 }, day: { drip: 0.05 }, night: { drip: 0.05 } },
  seamarket: { beds: { surf: 0.5, crowd: 0.4, shimmer: 0.3 }, day: {}, night: { shellbell: 0.06, moonbell: 0.01 } },
  // (3.0) 天傾: nothing sings here, by day or by night. The wind, and now and then, far off, the loose edge of the sky; on
  // 候門坡 a fire, and a stone laid on a board; 落星原 by night, a note here and there out of the grass; in 補天坑 and in the
  // pillar, small stones still coming down; 雷澤's water (its thunder comes with its lightning: frame, below); 蠹穴, a
  // rustle overhead; 燭陰谷, the breath of it; 天腳, the wind stops — and there is the paper
  lowsky: { beds: { wind: 0.85, drone: 0.08 }, day: { paper: 0.018 }, night: { paper: 0.018 } },
  waitgate: { beds: { wind: 0.5 }, day: { ember: 0.5, chess: 0.02, paper: 0.006 }, night: { ember: 0.7, chess: 0.012 } },
  starfall: { beds: { wind: 0.7 }, day: { paper: 0.01 }, night: { starbell: 0.16 } },
  mendpit: { beds: { wind: 0.4, drone: 0.3 }, day: { rubble: 0.022 }, night: { rubble: 0.022 } },
  leize: { beds: { wind: 0.4, stream: 0.22, drone: 0.12 }, day: { spark: 0.16 }, night: { spark: 0.2 } },
  duxue: { beds: { wind: 0.22, drone: 0.38 }, day: { gnaw: 0.12, paper: 0.03 }, night: { gnaw: 0.3, paper: 0.03 } },
  zhuyin: { beds: { wind: 0.25, breath: 1, drone: 0.15 }, day: { rubble: 0.008 }, night: { rubble: 0.008 } },
  skyfoot: { beds: { wind: 0.16, breath: 0.12 }, day: { paper: 0.12 }, night: { paper: 0.12 } },
  pillarheart: { beds: { drone: 0.32, breath: 0.16 }, day: { rubble: 0.035, gnaw: 0.05 }, night: { rubble: 0.035, gnaw: 0.05 } },
  // (3.1) 天衍城's palace, by how it stands (world/dayan.js): with nobody in it, the wind through the halls, sparrows, a door somewhere;
  // in the one day that will not end, the bell, and the bell
  emptypalace: { beds: { wind: 0.85 }, day: { birds: 0.09, creak: 0.014 }, night: { creak: 0.018, owl: 0.008 } },
  sameday: { beds: { wind: 0.4, crowd: 0.2 }, day: { bell: 0.035 }, night: { bell: 0.035 } },
};

/** Out on the water, no cricket sings. */
const NO_INSECTS = new Set(['peak', 'cave', 'ruins', 'sea', 'mirage', 'wreck', 'guixu', 'whalefall', 'rim', 'seamarket', 'xudi',
  'lowsky', 'waitgate', 'starfall', 'mendpit', 'leize', 'duxue', 'zhuyin', 'skyfoot', 'pillarheart', 'pillar']);

/** (2.3) The cards that are only water: on the reef beside 玄微, and all of it remembered (content/events/xu.js). */
const ONLY_WATER = new Set(['xu_reef', 'sys_whole']);
/** (3.1) At a grave; and the evening somebody goes (content/events/lives.js). Their tune is not put as far back as another's. */
const GRAVES = new Set(['lv_grave', 'dao_farewell', 'dao_wanger']);
const leaving = (id) => id === 'lv_night' || id === 'lv_called' || id.startsWith('lv_bye_');
/** (3.1) The anvil of 百煉坊, as far as it is heard, and its hours (world/people.js smith_han). */
const ANVIL = { region: 'luoxia_market', x: 4244, y: 2653, r: 380, hours: [6, 19.5] };
/** (2.3) The fights with your own ink: 墨色的你 at 歸墟's bottom, and the other you at night on land (world/xu.js). */
const INK_FOES = new Set(['moxin', 'moxin_night']);

/**
 * The sound of the moment. view: { screen: 'title' | 'create' | 'world' |
 * 'death', sheet, cbtReady }. Returns { cue, beds, ev, muffle, fight,
 * rage, low, duck }.
 */
export function soundScene(s, view = {}) {
  const quiet = { cue: null, beds: { wind: 0.25 }, ev: {}, muffle: 18000, fight: 'none', rage: false, low: false, duck: 1 };
  if (view.screen === 'title' || view.screen === 'create') return { ...quiet, cue: 'title' };
  if (!s || !s.world) return quiet;
  if (view.screen === 'death' || (s.dead && !s.pending)) return { ...quiet, cue: 'death', beds: { wind: 0.3 } };
  // (2.3) a chapter's ending: its own tune (the third's, with the silver of the 天河's last water in it)
  if (endingOpen(s) && !s.pending) return { ...quiet, cue: s.flags.chapter3_ending ? 'ending3' : 'ending', beds: { wind: 0.15 } };
  // (2.3) the ninth page, and 「你恨我嗎？」: no music; the sea, and the water going down
  if (s.pending && ONLY_WATER.has(s.pending.id)) return { ...quiet, beds: { surf: 0.5, abyss: 0.35 }, muffle: 9000 };
  // (3.1) the whole street has stopped to think (world/twice.js): not a sound but the wind
  if (!s.pending && E.hushed(s)) return { ...quiet, beds: { wind: 0.12 } };
  const region = s.player.loc;
  let place = PLACE[region] || 'hill';
  // ((2.2) 海市: a market only on the night of the full moon — any other time it is under the sea, and sounds as the sea)
  if (place === 'seamarket' && sunkCovers(s)) place = 'guixu';
  // ((3.1) the palace with nobody in it, or with one day in it)
  if (place === 'palace') place = { empty: 'emptypalace', same: 'sameday' }[palaceNow(s)] || place;
  // ((3.0) over 天傾 it is night when 燭陰's eye is shut)
  const night = underEye() ? lidAt(s.tod ?? 8) < 0.5 : (s.tod ?? 8) < 5 || (s.tod ?? 8) >= 19;
  const season = seasonOf(s.day);
  const wx = weatherNow(s);
  const signs = skySigns(s);
  const up = E.airborne(s);
  const S = SOUNDS[place];
  // the music
  let cue = `${place}:${night ? 'night' : 'day'}`;
  if (place === 'shrine' && !night) cue = null; // (the shrine by day is quiet)
  // ((2.2) 甲子七夕: on a shore of the river the night it runs backwards, its own tune)
  if (jiaziNight(s) && JIAZI_SHORES[region]) cue = 'jiazi';
  // (3.1) 青石鎮 in the months that are copied; at a grave; the evening somebody goes
  if (region === 'qingshi_town' && !night && (breakupNow(s) || testNow(s) || pactNow(s))) cue = 'town:copied';
  const card = s.pending?.id || '';
  const theirs = GRAVES.has(card) ? 'grave' : leaving(card) ? 'farewell' : null;
  if (theirs) cue = theirs;
  if (up) cue = 'sky';
  if (s.vars?.realmRun) cue = 'realm';
  if (s.secl) cue = 'secl';
  // the place's sounds
  const beds = { ...S.beds };
  const ev = { ...(night ? S.night : S.day) };
  // ((3.1) 老韓 at his anvil: louder the nearer you stand)
  if (region === ANVIL.region && (s.tod ?? 8) >= ANVIL.hours[0] && (s.tod ?? 8) < ANVIL.hours[1] && !up && !s.secl) {
    const near = 1 - Math.hypot(s.world.x - ANVIL.x, s.world.y - ANVIL.y) / ANVIL.r;
    if (near > 0) ev.anvil = 0.3 * near;
  }
  if (night) {
    // (海市 is a market of the night: its murmur does not die down)
    if (beds.crowd && place !== 'seamarket') beds.crowd *= 0.2;
    if (seasonLook(season) !== 'winter' && !NO_INSECTS.has(place)) beds.insects = season === 'spring' ? 0.4 : 0.8;
    delete ev.birds;
  }
  if (seasonLook(season) === 'winter') {
    delete ev.birds;
    delete ev.frogs;
    if (beds.leaves) beds.leaves *= 0.4;
  }
  let cut = 18000;
  if (wx.wet) {
    beds.rain = wx.thunder ? 1.15 : 0.75;
    beds.wind = Math.max(beds.wind || 0, wx.thunder ? 0.8 : 0.45);
    delete ev.birds;
    delete ev.gulls;
    if (wx.thunder) ev.thunder = 0.035;
    if (beds.crowd) beds.crowd *= 0.4;
  }
  // (2.0) a gale off the sea: the wind roars, the surf pounds, nothing flies
  if (wx.gust) {
    beds.wind = Math.max(beds.wind || 0, 1.2);
    if (beds.surf) beds.surf = Math.min(1.5, beds.surf * 1.5);
    delete ev.gulls;
    if (ev.creak) ev.creak *= 2;
  }
  if (wx.snow) {
    beds.wind = Math.max(beds.wind || 0, 0.5);
    cut = 2400;
  }
  if (wx.fog) {
    cut = Math.min(cut, 4500);
    if (beds.wind) beds.wind *= 0.6;
  }
  // a sandstorm, a blizzard, roars and hisses and drowns the rest; a burning noon is very still
  if (wx.sand || wx.blizzard) {
    beds.wind = 1.25;
    beds.sand = 1;
    delete ev.birds;
    delete ev.camelbell;
    if (beds.crowd) beds.crowd *= 0.3;
    cut = Math.min(cut, 6000);
  }
  if (wx.heat) {
    if (beds.wind) beds.wind *= 0.5;
    delete ev.birds;
  }
  // the sky's signs, at night ((3.0) none over 天傾, that has no moon)
  if (!still(region)) {
    if (night && signs.includes('bloodmoon')) beds.drone = Math.max(beds.drone || 0, 0.7);
    if (night && signs.includes('fullmoon')) ev.moonbell = 0.02;
    if (signs.includes('tide')) beds.shimmer = 0.8;
  }
  // (3.0) 燭陰 blowing out, or breathing in: all of 天傾 hears it
  if (wx.breath) {
    beds.breath = Math.max(beds.breath || 0, 0.42);
    beds.wind = Math.max(beds.wind || 0, 0.8);
  }
  // (2.0) in the sea: the waves at your ears, the land's sounds far off and dulled
  if (E.swimming(s)) {
    for (const k of Object.keys(beds)) beds[k] *= 0.4;
    beds.surf = 1.3;
    cut = Math.min(cut, 5000);
    delete ev.birds;
  }
  // up in the air the ground is far: wind, and the rest faint
  if (up) {
    for (const k of Object.keys(beds)) beds[k] *= 0.35;
    beds.wind = 1.15;
    delete ev.drip;
  }
  if (s.secl) {
    for (const k of Object.keys(beds)) beds[k] *= 0.5;
    cut = Math.min(cut, 3000);
  }
  // a fight: its layers
  const C = CB.combatOf(s);
  let fight = 'none';
  let rage = false;
  let low = false;
  let ink = false;
  if (C.on && !s.pending) {
    const boss = CB.bossOf(s);
    fight = boss ? 'boss' : 'fight';
    rage = !!boss?.enraged;
    // (2.3) your own ink: an 二胡 over the drums instead of the 嗩吶
    ink = INK_FOES.has(boss?.kind) || CB.beastsInWorld(s, 900).some((b) => INK_FOES.has(b.kind) && b.aggro && b.state !== 'dead');
    const me = CB.hero(s, C);
    low = me.hp < me.cap * 0.3;
  } else if (view.cbtReady && !s.pending && !s.secl) fight = 'tense';
  // under a story, the music steps back; under a page from the menu, a little
  let duckTo = theirs === 'grave' ? 0.6 : theirs ? 0.7 : s.pending ? 0.45 : view.sheet ? 0.75 : 1;
  // (3.0) its eye shut by day, a few breaths long: the wind drops, the music is far away, and there is a rustling
  if (underEye() && blinkOf(s).phase === 'shut' && !night) {
    for (const k of Object.keys(beds)) if (k !== 'breath') beds[k] *= 0.45;
    if (isDark(s) && !s.pending) ev.gnaw = Math.max(ev.gnaw || 0, 0.7);
    cut = Math.min(cut, 1500);
    duckTo = Math.min(duckTo, 0.3);
  }
  if (s.pending) for (const k of Object.keys(beds)) beds[k] *= 0.7;
  return { cue, beds, ev, muffle: cut, fight, rage, low, ink, duck: duckTo };
}

// ── putting it into effect ──

const D = { screen: 'title', acc: 0, eye: 'open', bolts: new Set(), s: null, seen: new WeakSet(), walked: 0, stepAt: 0, up: false, secl: false, dead: false, stage: null, pending: null, lift: false, birds: false };

/** On the first touch the sound comes on; button presses tick. */
export function init(root) {
  unlockOn(window);
  onReady(() => {
    wake();
    D.acc = 99;
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest?.('button');
    if (!b || b.closest('.cbt-pad') || b.closest('.actbar') || b.classList.contains('choice')) return;
    FX.tap();
  }, true);
}

/** Which screen is up: the title, making a character, the world, a death. */
export function screen(name) {
  D.screen = name;
  if (name !== 'world') apply(soundScene(null, { screen: name }));
}

function apply(sc) {
  setCue(sc.cue);
  setFight(sc.fight, { rage: sc.rage, low: sc.low, ink: !!sc.ink });
  setBeds(sc.beds);
  muffle(sc.muffle);
  duck('music', sc.duck);
  D.ev = sc.ev;
}

/** Each frame of the world. view: { sheet, cbtReady }. */
export function frame(s, dt, view = {}) {
  if (!ctx()) return;
  D.acc += dt;
  if (D.acc > 0.25) {
    apply(soundScene(s, { ...view, screen: D.screen }));
    D.acc = 0;
  }
  if (D.ev) happen(D.ev, dt);
  if (!s?.world) return;
  if (D.s !== s) {
    // a different life (or a load): start counting from here
    D.s = s;
    D.walked = s.world.walked || 0;
    D.stage = `${s.player.realm}:${s.player.stage}`;
    D.up = E.airborne(s);
    D.secl = !!s.secl;
    D.dead = !!s.dead;
    D.eye = 'open';
  }
  fightSounds(s);
  feet(s);
  changes(s);
  birdCries(s, dt);
  ringRolls(s);
  if (underEye()) eyeSounds(s, view.clock);
}

/** (3.0) Over 天傾: the sigh before its eye shuts, out of the west; the eye shut, and open; the thunder of each stroke of lightning you see. clock: the view's own time. */
function eyeSounds(s, clock) {
  const w = s.world;
  const side = (x) => Math.max(-0.8, Math.min(0.8, (x - w.x) / 700));
  const now = blinkOf(s).phase;
  if (now !== D.eye) {
    const d = Math.hypot(LAMP.at[0] - w.x, LAMP.at[1] - w.y);
    if (now === 'sigh') FX.sigh(side(LAMP.at[0]) * 0.7, Math.max(0.55, 1 - d / 7000));
    else if (now === 'shut') FX.lid(false);
    else if (D.eye === 'shut') FX.lid(true);
    D.eye = now;
  }
  if (!SKY || clock === undefined || s.secl) return;
  for (const b of bolts(clock, w.x, w.y, 1000)) {
    if (D.bolts.has(b.seed)) continue;
    if (D.bolts.size > 40) D.bolts.clear();
    D.bolts.add(b.seed);
    FX.bolt(b.d, side(b.x));
  }
}

/** (2.1) The gulls that come after you over the sea: a cry as they come, and now and then while they stay. */
function birdCries(s, dt) {
  const on = !!s.world.fly?.birds;
  if (on && !D.birds) happen({ gulls: 1e3 }, 1);
  else if (on) happen({ gulls: 0.9 }, dt);
  D.birds = on;
}

/** (3.2) 脈望 about somewhere: it ticks as it goes round on the stone, and rings when the light has it (world/maiwang.js). */
function ringRolls(s) {
  const m = maiOf(s);
  const was = D.mai;
  D.mai = m ? { m, state: m.state, turn: m.turn } : null;
  if (!m || was?.m !== m) return;
  const [dx, dy] = [m.x - s.world.x, m.y - s.world.y];
  const d = Math.hypot(dx, dy);
  if (d > 460) return;
  const pan = Math.max(-0.85, Math.min(0.85, dx / 300));
  const near = 1 / (1 + d / 150);
  if (m.state !== was.state) {
    if (m.state === 'stiff') FX.mai('stiff', pan, near);
    else if (m.state === 'dart' || was.state === 'stiff') FX.mai('off', pan, near);
  } else if (Math.floor(m.turn / 46) !== Math.floor(was.turn / 46)) FX.mai('tick', pan, near);
}

/** Each new thing in a fight, once: a blow, a cry, a spell, something loosed or left burning. */
function fightSounds(s) {
  const C = CB.combatOf(s);
  if (!C.fx.length && !C.pops.length && !C.shots.length && !C.pools.length && !C.cage) return;
  const w = s.world;
  const pan = (x) => Math.max(-0.85, Math.min(0.85, (x - w.x) / 520));
  // ((3.2) 衍九's stones about you: world/yanfight.js)
  if (C.cage && !D.seen.has(C.cage)) {
    D.seen.add(C.cage);
    FX.stones(pan(C.cage.x));
  }
  const near = (x, y) => 1 / (1 + Math.hypot(x - w.x, y - w.y) / 600);
  for (const f of C.fx) {
    if (D.seen.has(f)) continue;
    D.seen.add(f);
    FX.effect(f.kind, pan(f.x), near(f.x, f.y), f.by);
  }
  for (const p of C.pops) {
    if (D.seen.has(p)) continue;
    D.seen.add(p);
    const pp = pan(p.x);
    if (p.kind === 'dmg' || p.kind === 'crit' || p.kind === 'heavy' || p.kind === 'weak') FX.hit(p.kind, pp, near(p.x, p.y));
    // 五行: a blow that overcomes it lands like a crit; a run of 相生 rings out
    else if (p.kind === 'ke') FX.hit('crit', pp, near(p.x, p.y));
    else if (p.kind === 'sheng') FX.sheng();
    else if (p.kind === 'hurt' || p.kind === 'poison') FX.hurt(pp);
    else if (p.kind === 'miss') FX.dodge(pp);
    else if (p.kind === 'block') FX.block(pp);
    else if (p.kind === 'heal') FX.heal();
    else if (p.kind === 'ally') FX.hit('weak', pp, near(p.x, p.y) * 0.7);
  }
  for (const sh of C.shots) {
    if (D.seen.has(sh)) continue;
    D.seen.add(sh);
    FX.shot(sh.kind, !!sh.foe, pan(sh.x), near(sh.x, sh.y));
  }
  for (const p of C.pools) {
    if (D.seen.has(p)) continue;
    D.seen.add(p);
    FX.pool(p.poison ? 'poison' : p.kind, pan(p.x));
  }
}

/** What is underfoot. */
function groundAt(s, x, y) {
  const t = terrainAt(x, y);
  if (t === T.WATER) return 'water';
  if (t === T.BRIDGE) return 'wood';
  if (t === T.PAVED || t === T.WALL || t === T.GATE || t === T.ICE || t === T.THIN) return 'stone';
  if (t === T.SNOW || seasonLook(seasonOf(s.day)) === 'winter') return 'snow';
  if (t === T.HILL || t === T.PEAK || t === T.CLIFF) return 'stone';
  if (t === T.FOREST || t === T.DEEP) return 'leaves';
  if (t === T.SAND || t === T.DUNE || t === T.QUICK) return 'sand';
  if (t === T.ROAD || t === T.TRAIL || t === T.WASTE) return 'dirt';
  return 'grass';
}

/** A step every so far you walk (not in the air, not mid-leap). */
function feet(s) {
  const w = s.world;
  const walked = w.walked || 0;
  const moved = walked - D.walked;
  D.walked = walked;
  const lift = E.liftOf(s);
  if (lift.leap && !D.lift) FX.leap();
  if (!lift.leap && D.lift) FX.landing();
  D.lift = !!lift.leap;
  if (moved <= 0 || moved > 200 || E.airborne(s) || lift.leap) return;
  D.stepAt += moved;
  if (D.stepAt < 66) return;
  D.stepAt = 0;
  FX.step(groundAt(s, w.x, w.y), (Math.random() - 0.5) * 0.2);
}

/** Changes worth a sound: up into the air and down, a seclusion begun or ended, a step up, a death. */
function changes(s) {
  const up = E.airborne(s);
  if (up && !D.up) FX.takeoff(s.world.fly?.by);
  if (!up && D.up) FX.landing();
  D.up = up;
  const secl = !!s.secl;
  if (secl !== D.secl) FX.seclusion(secl);
  D.secl = secl;
  const stage = `${s.player.realm}:${s.player.stage}`;
  if (stage !== D.stage) {
    const [r0, g0] = D.stage.split(':').map(Number);
    const up2 = s.player.realm > r0 || (s.player.realm === r0 && s.player.stage > g0);
    if (up2) (s.player.realm > r0 ? FX.breakthrough(true) : FX.stageUp());
    D.stage = stage;
  }
  if (s.dead && !D.dead) FX.death();
  D.dead = !!s.dead;
  const pend = s.pending ? `${s.pending.id || s.pending.title}:${s.pending.step}` : null;
  if (pend && pend !== D.pending && !s.pending.result) {
    // (3.0) the gate of heaven, knocked at (content/events/houmen.js bz_knock: every page of it after the first is a knock); 候門坡's board
    if (pend.startsWith('bz_knock:') && s.pending.step !== 'start') FX.knock(s.pending.step === 'back');
    else if (pend.startsWith('hm_board_look:') || pend.startsWith('yj_game:')) FX.chess();
    else FX.page();
  }
  D.pending = pend;
}

/** Word on the screen (a toast), by its kind. */
export function toast(kind) {
  if (kind === 'find') FX.find();
  else if (kind === 'sys') FX.ding();
  else if (kind === 'good') FX.good();
  else if (kind === 'bad') FX.bad();
}

/** A fight's turns. */
export function signal(sig) {
  if (sig.combat === 'start') FX.fightStart();
  else if (sig.combat === 'won') FX.fightWon();
  else if (sig.combat === 'phase' && sig.enraged) FX.rage();
  else if (sig.combat === 'escaped') FX.escaped();
  else if (sig.combat === 'comes') FX.comes(sig.how === 'fight');
}

/** The outcome of a choice in a story. */
export function result(r) {
  if (!r) return;
  if (r.check) (r.check.ok ? FX.good : FX.bad)();
  else if (r.chips?.some((c) => c.tone === 'good')) FX.good();
}

/** A breakthrough tried: made, or not (made is heard by the step up itself). */
export function tried(ok) {
  if (!ok) FX.breakthrough(false);
}

export const ui = { open: FX.open, close: FX.close, choose: FX.choose, pill: FX.pill, talisman: FX.talisman, good: FX.good, flame: FX.flame, fireMark: FX.fireMark, brush: FX.brush };

/** A slow phone: lighter sound (no reverb). */
export function light(on) {
  setLight(on);
}
