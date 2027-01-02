// Walking the world: movement, the passing of the day, the clouds, and
// everything you run into on the way — places, people, beasts, herbs, the
// road itself. The UI feeds it input every frame; it changes the save and
// starts events, and leaves notes (toasts, banners) for the UI to show.

import { world, regionAt, collides, speedAt, findPath, nearestOpen, canStand, isSea, isFlat, isSunk, inDeep, terrainAt, ridgeAt, skyAt } from './terrain.js';
import { RIVER_REGION, NO_FLY, RESCUE, RESCUE_SAY, DEEP, POCKETS, SKY, T, TERRAIN } from './geo.js';
import { heightAt, LEVEL } from './height.js';
import { tideCovers, hoursToCover, sunkCovers } from './tide.js';
import { POIS, POI_BY_ID, GATHER, GATHER_RESPAWN } from './places.js';
import { NODES, mapOf } from './map.js';
import { MAPS, CROSSINGS, mapId, useMap, wayFrom } from './atlas.js';
import { landTable } from './maps/index.js';
import { bioOf } from './heirs.js';
import { reveal, fogOf, syncFog, forgetFog } from './fog.js';
import { stageScene, updateScenes, sceneTargets, sceneByUid, meetScene, scenesOf, sceneUp } from './director.js';
import { peopleNow, folkNow, folkChat, speak, updatePeople } from './people.js';
import { STILL, twiceStep } from './twice.js';
import { updateWild, wildNow, spawnCritter } from './wildlife.js';
import { maiGone, maiStep, maiTarget } from './maiwang.js';
import { sysGain } from './system.js';
import { ITEMS, displayItem } from '../content/items.js';
import { TWICE } from '../content/copied.js';
import { pickEvent, startEvent, takeDue, notice, enqueue } from '../core/events.js';
import { updateCombat, beastTargets, beastsInWorld, fightingPeople, comeUpon, strikeAt, FIGHT_HOURS, combatOf, inCombat, leaveMap, nightFight } from './combat.js';
import { bodyArt, leapLanding, leapTo, leapShape, leapRules, FLIGHT, flyMeans, flyBlocked, farEdge, landingNear, flyCost } from './air.js';
import { weatherNow, frigid } from './weather.js';
import { nightWants, openNight, missNight, tonight, placeOf } from './night.js';
import { jiaziWants } from './ferryman.js';
import { HU, foxStep } from './foxjie.js';
import { cloudStep, cloudWaits } from './leijie.js';
import { fenced } from './yanfight.js';
import { dayanWants } from './dayan.js';
import { fanWants, hasCraft } from './fan.js';
import { said } from './when.js';
import { underEye, eyeDark, stepBlink, blinkOf, lidAt, isDark } from './candle.js';
import { darkAt } from './dark.js';
import { waitsAt } from './dao.js';
import { power } from '../core/cultivation.js';
import { TECHS } from '../content/techniques.js';
import { inquire, visit } from '../core/actions.js';
import { spendHours, newReport } from '../core/time.js';
import { applyEffects, logLife } from '../core/effects.js';
import { rested, gearStats, pools, spendMp } from '../core/body.js';
import { passiveStats } from './skills.js';
import { rand, chance, pickWeighted } from '../core/rng.js';
import { hash2 } from './noise.js';
import { fmtDuration } from '../core/calendar.js';

export const WALK_SPEED = 150; // world units per second, on grass, as a mortal
export const UNITS_PER_HOUR = 375; // a full day of walking covers 9000 units
export const REACH = { poi: 70, npc: 60, herb: 48, folk: 52 };
/** Someone at home comes to the door when you are this close. */
export const DOOR = 150;

export const isNight = (s) => s.tod >= 19.5 || s.tod < 5;

/** 時辰 for an hour of the day. */
export function shichen(tod) {
  const names = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  return names[Math.floor(((tod + 1) % 24) / 2)] + '時';
}

/** How the light falls: 0 full day … 1 deep night, with dusk/dawn in between. */
export function darkness(tod) {
  if (tod >= 6.5 && tod < 17.5) return 0;
  if (tod >= 17.5 && tod < 20) return (tod - 17.5) / 2.5;
  if (tod >= 20 || tod < 4.5) return 1;
  return 1 - (tod - 4.5) / 2;
}

/** How dark it is now, where you are: by the hour — or ((3.0) 天傾) by whether the eye there is open (world/candle.js). */
export const darkOf = (s) => (underEye() ? eyeDark(s) : darkness(s.tod));

// ── the save's world part ──

/** Make sure a save has its place in the world (new games and old saves alike), on the map it is on. */
export function ensureWorld(s) {
  if (s.tod === undefined || s.tod === null) s.tod = 8;
  if (s.world) {
    s.world.map ||= 'donghuang';
    useMap(s.world.map);
    const L = liveOf(s);
    if (!L.settled) {
      // a save made mid-leap (over the water), or on ground that is no longer there: come down somewhere
      L.settled = true;
      const w = s.world;
      if (!w.fly && !canStand(s, w.x, w.y)) {
        const spot = landingNear(s, w.x, w.y, 2000) || nearestOpen(s, w.x, w.y, 30);
        if (spot) [w.x, w.y] = spot;
      }
    }
    return s.world;
  }
  const loc = NODES[s.player.loc]?.at ? s.player.loc : 'qingxu_temple';
  const [x, y] = NODES[loc].at;
  const map = mapOf(loc);
  s.world = { map, x, y, face: 1, fog: '', found: {}, taken: {}, herbs: {}, mobs: {}, walked: 0, enc: 0, region: loc, away: {} };
  s.player.loc = loc;
  useMap(map);
  // a save from before the world was open: you have seen the places you have been
  for (const [id, n] of Object.entries(s.nodes)) if (n.visited && NODES[id]?.at && mapOf(id) === map) reveal(s, NODES[id].at[0], NODES[id].at[1], 420);
  reveal(s, x, y, revealRadius(s));
  return s.world;
}

// ── live state (never saved) ──

const LIVE = new WeakMap();

export function liveOf(s) {
  let L = LIVE.get(s);
  if (!L) {
    L = { t: 0, path: null, then: null, stuck: 0, lastReveal: null, inAuto: new Set(), folk: null, feed: [], signals: [], banner: null, moving: false, dayTurned: false, npcCache: new Map() };
    LIVE.set(s, L);
  }
  return L;
}

function busy(s) {
  return !!(s.pending || s.secl || s.dead);
}

/** Toasts and stage-ups from time passing go to the feed. */
function flush(s, L, report) {
  for (const t of report.toasts) L.feed.push({ kind: 'sys', text: t });
  for (const u of report.stageUps) L.feed.push({ kind: 'good', text: `境界提升：${u}` });
  for (const c of report.chips) if (c.tone === 'good' || c.tone === 'bad') L.feed.push({ kind: c.tone, text: c.text });
  if (L.feed.length > 30) L.feed.splice(0, L.feed.length - 30);
}

/** Notes for the UI: toasts since last asked. */
export function takeFeed(s) {
  const L = liveOf(s);
  const out = L.feed;
  L.feed = [];
  return out;
}

/** Things the UI should do (open the shop, show a caption) since last asked. */
export function takeSignals(s) {
  const L = liveOf(s);
  const out = L.signals;
  L.signals = [];
  return out;
}

/** Let time pass (a pill brewed, a 符 drawn): hours, as when resting, but without the rest. */
export function passTime(s, hours) {
  return passHours(s, liveOf(s), hours);
}

function passHours(s, L, hours) {
  const report = newReport();
  const days = spendHours(s, hours, report);
  if (days) L.dayTurned = true;
  flush(s, L, report);
  return report;
}

export function walkMult(s) {
  const p = s.player;
  let m = 1;
  if (p.realm === 1) m = 1.08 + p.stage * 0.015;
  else if (p.realm === 2) m = 1.6;
  else if (p.realm >= 3) m = 2;
  // (a 神行符 burning: half as fast again; a 輕功: a little faster always)
  const swift = combatOf(s).me?.swift > 0 ? 1.5 : 1;
  const art = bodyArt(s);
  // (rain, snow and mud slow you a little; a sandstorm a lot, unless you carry what turns the wind)
  const sky = windproof(s) ? 1 : weatherNow(s).walk;
  return m * [1, 0.9, 0.75, 0.6][p.injury || 0] * (1 + gearStats(s).speed + passiveStats(s).speed) * swift * (1 + (art?.walk || 0)) * sky;
}

/** How fast the ground here lets you go: rough ground (woods, slopes, tall grass) holds a 輕功 back less. */
function footing(s, x, y) {
  const sp = speedAt(x, y);
  const art = sp < 1 && bodyArt(s);
  return art ? sp + (1 - sp) * art.rough : sp;
}

function revealRadius(s) {
  const base = isNight(s) ? 170 : 260;
  // up in the air you see further (the higher, the further)
  const up = s.world?.fly ? (s.world.fly.by === 'sword' ? 1.6 : 1.3) : 1;
  // (in fog or rain you see less; in blown sand, less still)
  return (base + 20 * Math.min(4, s.player.realm)) * up * (windproof(s) ? Math.max(0.8, weatherNow(s).see) : weatherNow(s).see);
}

/** A hard wind: a sandstorm, a blizzard (it slows you, hides the way, beats down whatever flies). */
export function gale(wx) {
  return !!(wx.sand || wx.blizzard || wx.gust);
}

/** What a hard wind does to one who would go up into it, or is up in it (by kind of wind). */
const GALE_SAY = {
  up: (wx) => (wx.gust ? '颶風從海上壓過來，雨橫著打，風一陣一陣地把你往地上按——飛不起來。' : wx.blizzard ? '暴風雪裡什麼也看不見，風一陣一陣地把你往地上按——飛不起來。' : '沙暴裡睜不開眼，風一陣一陣地把你往地上按——飛不起來。'),
  down: (wx) => (wx.gust ? '颶風撲過來，浪頭和雨一起往天上捲，你在風裡翻了好幾個身，被壓了下去。' : wx.blizzard ? '暴風雪撲過來，雪片打得你睜不開眼，連天和地都分不清了。你被風壓了下去。' : '沙暴撲過來，風裡全是沙子，打得你睜不開眼。你被風壓了下去。'),
};

/** A gale, and what you carry turns its wind aside (a 定風珠): it slows you no more, and hides little. */
export function windproof(s) {
  return gale(weatherNow(s)) && gearStats(s).wind >= 1;
}

/** The noon sun cannot touch you: what you wear keeps you cool (寒玉佩, 蛟鱗甲), a 冰心丹 is still working, or you are past heat and cold (金丹). */
export function sunproof(s) {
  return s.player.realm >= 3 || gearStats(s).cool >= 1 || (s.player.buffs?.bingxin || 0) > 0;
}

/**
 * How fast the cold of the north gets into you (0: it does not): more by night and in a blizzard;
 * nothing past 金丹 (寒暑不侵) or while a 暖身丹 is working; fur or a warm charm keeps it off but for a
 * blizzard's (half); a cultivator of fire feels it less, one of 寒魄訣 far less; one not yet past 築基 feels it more.
 */
export function coldRate(s, wx = weatherNow(s)) {
  const p = s.player;
  if (p.realm >= 3 || (p.buffs?.nuanshen || 0) > 0) return 0;
  let r = wx.blizzard ? 2.4 : wx.snow ? 1.3 : 1;
  if (isNight(s)) r *= 1.5;
  if (gearStats(s).warm >= 1) r *= wx.blizzard ? 0.5 : 0;
  if (TECHS[p.tech]?.element === '火') r *= 0.6;
  if (p.tech === 'hanpo') r *= 0.3;
  if (p.realm < 2) r *= 1.6;
  return r;
}

/**
 * Out on the open sand (西漠, 0.22) the noon sun and a sandstorm wear on you as you go, and out in
 * the north (北原, 0.23) the cold does, whatever the weather: so far, and you are warned; further,
 * and something comes of it (a 'sky' event, content/events/ximo.js, beiyuan.js). Not where there is
 * shade or shelter (a town, a fort, a canyon, a fire, under the ground: the land's 'shade' and
 * 'shelter' tables), not with what keeps it off; there, and once it lets up, it wears off again.
 */
const EXPOSED = { heat: 1400, sandstorm: 700 };
/** (3.0) So far in 燭陰's breath, and it is in your bones: hours your 靈力 and 氣血 are slow to come back. */
const BREATH_NEED = 1500;
const BREATH_HOURS = 5;
const COLD_NEED = 1500;
const SHELTER = { ...landTable('shade'), ...landTable('shelter') };
function exposure(s, L, moved) {
  const w = s.world;
  const sky = weatherNow(s);
  if (sky.breath) return breathOn(s, L, moved, sky.breath);
  const cold = frigid(w.region);
  const need = cold ? COLD_NEED : EXPOSED[sky.id];
  const rate = !need || SHELTER[w.region] ? 0 : cold ? coldRate(s, sky) : (sky.heat ? sunproof(s) : windproof(s)) ? 0 : s.player.realm < 2 ? 1.6 : 1;
  if (!rate) {
    if (w.exposed) w.exposed = Math.max(0, w.exposed - moved * 2);
    return false;
  }
  const was = w.exposed || 0;
  w.exposed = was + moved * rate;
  if (was < need * 0.6 && w.exposed >= need * 0.6) {
    const warn = cold
      ? sky.blizzard ? '雪片打在臉上像刀子，眼前白茫茫的一片，寒氣一直往骨頭縫裡鑽。' : '寒氣一陣一陣地往骨頭裡鑽，手指頭已經沒有知覺了。該找個地方烤烤火了。'
      : sky.heat ? '日頭毒得像火，你的嘴唇乾裂了，頭一陣一陣地發暈。該找個陰涼地方，或者喝口水了。' : '沙子打在臉上生疼，眼睛睜不開，腳下的路也快看不清了。';
    L.feed.push({ kind: 'bad', text: warn });
  }
  if (w.exposed < need) return false;
  w.exposed = 0;
  const id = pickEvent(s, 'sky', w.region);
  if (!id) return false;
  stopWalking(L);
  startEvent(s, id);
  return true;
}

/** (3.0) Behind the pillar (its side away from the eye), its breath goes over you. */
function inLee(x, y) {
  const r = ridgeAt(x, y);
  return !!r && r.across > 0 && r.across < 260;
}

/**
 * (3.0) 燭陰's breath (天傾, world/candle.js): cold of a morning, hot of an afternoon. No heat or cold of the world's
 * touches one past 金丹 — this does, but lightly: walked in long enough, 靈力 and 氣血 are slow to come back for some
 * hours. It never lays you out. (One not yet 金丹 it hurts a little besides.) What keeps the north's cold off, or the
 * desert's sun, keeps this off; so does the fire at 候門坡, the inside of the pillar, and the pillar's lee.
 */
function breathOn(s, L, moved, kind) {
  const w = s.world;
  const p = s.player;
  const G = gearStats(s);
  const kept = kind === 'cold' ? G.warm >= 1 || (p.buffs?.nuanshen || 0) > 0 : G.cool >= 1 || (p.buffs?.bingxin || 0) > 0;
  if (SHELTER[w.region] || kept || inLee(w.x, w.y)) {
    if (w.exposed) w.exposed = Math.max(0, w.exposed - moved * 2);
    return false;
  }
  const was = w.exposed || 0;
  w.exposed = was + moved;
  if (was < BREATH_NEED * 0.6 && w.exposed >= BREATH_NEED * 0.6) {
    L.feed.push({ kind: 'bad', text: kind === 'cold' ? '風從西邊來，冷得不像風。它不往皮膚上刮，直往經脈裡鑽。' : '風從西邊來，是熱的，又悶又重，像有人對著你呵氣。' });
  }
  if (w.exposed < BREATH_NEED) return false;
  w.exposed = 0;
  w.numb = { kind, till: s.day * 24 + s.tod + BREATH_HOURS };
  let text = kind === 'cold' ? '寒氣進了經脈。你的靈力轉得慢了，得過幾個時辰才化得開。' : '熱氣悶在胸口。你的靈力提不太起來，得過幾個時辰才散得掉。';
  if (p.realm < 3) {
    const V = pools(s);
    p.hp = Math.max(1, p.hp - V.cap * 0.15);
    text += '你的修為還擋不住它，傷了一點氣血。';
  }
  L.feed.push({ kind: 'bad', text });
  return false;
}

/**
 * (3.0) 天蠹 out in the open: where a pack of them may find you (not by the fire at 候門坡, nor in the eye's canyon;
 * inside the pillar and under the holes they have their own ground: maps/tianqing.js BEASTS), how many, how strong.
 * As a rule (chance) one comes just after it blinks; by night, one after so many seconds of walking (every).
 */
const DU_LAND = new Set(['luoxing', 'dahuang', 'duxue', 'daozhu', 'leize', 'butian', 'tianjiao']);
const DU = { n: 3, power: 1700, chance: 0.7, soon: 0.9, first: 22, every: [50, 90], crowd: 4, fear: 2.2 };

/**
 * (3.0) In the dark, with no light by you, 天蠹 come for you. One who stands by a fire or a star with some light left
 * in it, or carries a 星燈, or is up in the air, is let be; so is one far too strong for them.
 */
function duStep(s, L, dt, now, fight) {
  const w = s.world;
  const D = (L.du ||= { wait: DU.first, soon: 0, n: 0 });
  // (not in the very first blink: that one is only dark)
  if (now === 'shut' && s.vars.tq?.blink && hash2((s.seed | 0) & 0xffff, blinkOf(s).n, 3201) < DU.chance) D.soon = DU.soon;
  if (now === 'open') D.soon = 0;
  if (fight || w.fly || !DU_LAND.has(w.region) || !darkAt(s, w.x, w.y)) return;
  if (D.soon > 0) D.soon -= dt;
  else if (lidAt(s.tod) < 0.4 && L.moving) D.wait -= dt;
  else return;
  if (D.soon > 0 || (D.wait > 0 && lidAt(s.tod) < 0.4)) return;
  D.soon = 0;
  D.wait = DU.every[0] + (DU.every[1] - DU.every[0]) * hash2((s.seed | 0) & 0xffff, ++D.n, 3202);
  if (power(s) >= DU.power * DU.fear) return;
  // (hurt already: not now)
  const me = combatOf(s).me;
  if (me && me.hp < me.cap * 0.4) return;
  if (beastsInWorld(s, 420).filter((b) => b.kind === 'tian_du').length >= DU.crowd) return;
  comeUpon(s, { kind: 'tian_du', n: DU.n, power: DU.power, cond: isDark });
}

/** (3.0) The eye over its country: a blink begins (a sigh), it is dark, it is light again. The first one is told. */
function eyeStep(s, L, dt, fight) {
  const now = stepBlink(s, dt, { moving: L.moving, fight });
  duStep(s, L, dt, now, fight);
  if (!now) return false;
  if (now === 'sigh') L.feed.push({ kind: 'ambient', text: '西邊傳來一聲嘆息，很長，很慢。' });
  if (now !== 'open') return false;
  const T = (s.vars.tq ||= {});
  if (T.blink || fight) return false;
  T.blink = s.day;
  stopWalking(L);
  L.moving = false;
  startEvent(s, 'tq_blink');
  return true;
}

// ── the frame step ──

/**
 * Advance the world by dt seconds. input: {x, y} from the stick (any length,
 * clamped to 1) or null; with no input the player follows a path if one is set.
 */
export function step(s, dt, input) {
  const w = ensureWorld(s);
  const L = liveOf(s);
  dt = Math.min(dt, 0.1);
  L.t += dt;
  if (busy(s)) {
    L.moving = false;
    return;
  }
  // a way over into another map, taken (an event's choice): over you go
  if (w.cross) {
    const id = w.cross;
    w.cross = null;
    // ((3.0) whatever was after you when you said yes is left behind on the bank)
    crossTo(s, id, true);
    L.moving = false;
    return;
  }
  // (3.0) 天傾: gone down out there, you were found, and carried home (world/combat.js fallen)
  if (w.carried) {
    delete w.carried;
    carriedHome(s, L);
    return;
  }
  // (3.0) a story set you down somewhere else: you are there now, before you take a step (its name, its light, the
  // clouds over it parted) — what waits for you there comes with the first one (afterMove)
  if (w.region == null && !w.swim) {
    L.lastReveal = [w.x, w.y];
    clearClouds(s, L, w.x, w.y, revealRadius(s));
    seeAfar(s, L);
    enterRegion(s, L, regionAt(s, w.x, w.y), true);
  }
  // (1.3) the night of the blood moon (world/night.js): at dusk on its day it opens, wherever you are; slept or
  // rested through, its dawn is told (and if the clock ran past it some other way, dawn is reckoned) — (2.2) and so
  // tonight's, whichever night of the brush it is
  const T = tonight(s);
  const night = nightWants(s, T);
  if (night && (night !== 'dawn' || !nightFight(s))) {
    stopWalking(L);
    L.moving = false;
    if (night === 'rise') openNight(s, placeOf(s, T), T);
    if (night === 'missed') missNight(s, 'slept', T);
    startEvent(s, night === 'rise' ? T.cards.rise : T.cards.dawn);
    return;
  }
  // (2.2) 甲子七夕 (world/ferryman.js): on a shore of the river that night, it is running backwards ((3.1) and every
  // sixty years after)
  const back = inCombat(s) ? null : jiaziWants(s);
  if (back) {
    stopWalking(L);
    L.moving = false;
    startEvent(s, back);
    return;
  }
  // (3.1) come upon 胡三娘 on the night of her 雷劫, or that night gone by without you (world/foxjie.js)
  const fox = inCombat(s) ? null : foxStep(s);
  if (fox) {
    stopWalking(L);
    L.moving = false;
    startEvent(s, fox, { npcId: HU });
    return;
  }
  // (3.1) in the capital on 大衍's last morning (world/dayan.js): what comes down the stair
  const last = inCombat(s) ? null : dayanWants(s);
  if (last) {
    stopWalking(L);
    L.moving = false;
    startEvent(s, last);
    return;
  }
  // (3.1) in the apron of one of the five shops, and no card up (one was lost): back to work (world/fan.js)
  const work = fanWants(s);
  if (work) {
    stopWalking(L);
    L.moving = false;
    startEvent(s, work);
    return;
  }
  // (3.2) the 劫雲 that goes where you go (world/leijie.js): its days over, here it falls (from the air: it presses you down first)
  const cloud = cloudWaits(s) && !inCombat(s) ? cloudStep(s, (kind, text) => L.feed.push({ kind, text })) : null;
  if (cloud === 'down') pressedDown(s, L);
  else if (cloud) {
    stopWalking(L);
    L.moving = false;
    startEvent(s, cloud);
    return;
  }
  // (3.1) one of those who walk by, with a sentence for you; and, when that is over, a street that stands still (world/twice.js)
  if (w.hush) {
    delete w.hush;
    L.hush = L.t + STILL;
  }
  if (L.hush && L.t >= L.hush) {
    L.hush = 0;
    L.feed.push({ kind: 'ambient', text: TWICE.on });
  }
  updatePeople(s, L, dt);
  const twice = inCombat(s) ? null : twiceStep(s, L, dt, folkNow(s, L), (f, words, secs) => speak(L, f, words, secs));
  if (twice) {
    stopWalking(L);
    L.moving = false;
    startEvent(s, 'cp_twice', { data: twice });
    return;
  }
  updateWild(s, L, dt);
  maiStep(s, dt, (kind, text) => L.feed.push({ kind, text }));
  // a fight goes on in the world as it is: the beasts out there, on this ground, on this clock
  const fight = updateCombat(s, dt, { input, feed: (kind, text) => L.feed.push({ kind, text }), signal: (x) => L.signals.push(x), scene: (id) => scenesOf(L).find((sc) => sc.def.id === id) || null });
  if (busy(s)) {
    // you went down
    stopWalking(L);
    L.moving = false;
    return;
  }
  // (a story's fight, over but its story not yet told — the beat before what comes of it: still the fight)
  const inFight = fight.on || !!s.rtFight;
  if (inFight) {
    // while it lasts, time runs at the fight's pace, and nothing else comes up
    L.fightHours = (L.fightHours || 0) + dt * FIGHT_HOURS;
    if (L.fightHours >= 0.02) {
      passHours(s, L, L.fightHours);
      L.fightHours = 0;
      if (busy(s)) return;
    }
    L.fought = true;
  } else {
    if (L.fought) {
      // over: what was waiting for you in this place can come now
      L.fought = false;
      if (afterFight(s, L)) return;
    }
    if (updateScenes(s, L, dt)) {
      stopWalking(L);
      L.moving = false;
      return;
    }
  }
  // (3.0) 天傾: its eye, and now and then a blink
  if (underEye() && eyeStep(s, L, dt, inFight)) return;
  // (2.0) in the sea, that is how you move now; and standing out on a flat when the tide comes in, you are in it
  // ((2.1) swimming up to whoever you went for, as you would walk up to them)
  if (w.swim) return swimStep(s, L, dt, fight.steer ? { x: fight.steer[0], y: fight.steer[1] } : input);
  if (!w.fly && !L.leap && !fight.on && isFlat(w.x, w.y)) {
    if (tideCovers(s)) {
      intoSea(s, L, 'tide');
      return;
    }
    // the tide on its way in: told once, while there is still time to get off the flats
    if (!L.tideSaid && hoursToCover(s.tod) < 0.6) {
      L.tideSaid = true;
      L.feed.push({ kind: 'bad', text: '海水開始漲了。灘路兩邊的水，一點一點往中間合。' });
    }
  } else if (L.tideSaid && !isFlat(w.x, w.y)) L.tideSaid = false;
  // (2.2) on 海市's ground when its night is over: the sea has it back, and you with it
  if (!w.fly && !L.leap && !fight.on && isSunk(w.x, w.y) && sunkCovers(s)) {
    intoSea(s, L, 'sunk');
    return;
  }
  // up in the air, or in the middle of a leap: that is how you move now
  if (w.fly) return flyStep(s, L, dt, input);
  if (L.leap) return leapStep(s, L, dt);
  if (fight.hold) {
    // a dash or a blow is carrying you
    L.moving = fight.moved > 0.01;
    if (fight.moved > 0) afterMove(s, L, fight.moved, fight.on || !!s.rtFight);
    return;
  }
  let dx = 0;
  let dy = 0;
  let mag = 0;
  // (no further in one step than to where the path turns: fast, and at few frames a second, you went past it and back for ever)
  let most = Infinity;
  if (fight.steer) {
    // walking up to whoever you went for
    L.path = null;
    L.then = null;
    [dx, dy] = fight.steer;
    mag = 1;
  } else if (input && (input.x || input.y)) {
    L.path = null;
    L.then = null;
    L.resume = null;
    L.chase = 0;
    const len = Math.hypot(input.x, input.y);
    mag = Math.min(1, len);
    dx = input.x / len;
    dy = input.y / len;
  } else if (L.path?.length) {
    const [tx, ty] = L.path[0];
    const d = Math.hypot(tx - w.x, ty - w.y);
    // the path leaps here: from where you stand, if it carries that far
    if (L.path[0].leap && !fight.on && d >= 7 && leapTo(s, w.x, w.y, tx, ty)) {
      if (startLeap(s, L, tx, ty)) {
        L.path.shift();
        if (!L.path.length) L.path = [[tx, ty]];
        return;
      }
      stopWalking(L);
      return;
    }
    if (d < 7) {
      L.path.shift();
      if (!L.path.length) {
        L.path = null;
        L.moving = false;
        arrive(s, L);
        return;
      }
    } else {
      dx = (tx - w.x) / d;
      dy = (ty - w.y) / d;
      mag = 1;
      most = d;
    }
  }
  if (!mag) {
    L.moving = false;
    if (fight.moved > 0) afterMove(s, L, fight.moved, fight.on || !!s.rtFight);
    return;
  }
  const want = Math.min(most, WALK_SPEED * footing(s, w.x, w.y) * walkMult(s) * mag * dt * climb(w.x, w.y, dx, dy) * fight.mult);
  // pushing on into water, a cliff or a wall you could leap: a moment's push, and over you go
  if (!fight.on && !fight.steer && !L.path && mag > 0.5 && collides(s, w.x + dx * 8, w.y + dy * 8)) {
    const to = bodyArt(s) && leapLanding(s, w.x, w.y, dx, dy);
    const same = to && L.leapAim && dx * L.leapAim[0] + dy * L.leapAim[1] > 0.9;
    L.leapPush = to ? (same ? L.leapPush + dt : 0) : 0;
    L.leapAim = to ? [dx, dy] : null;
    if (to && L.leapPush >= 0.12) {
      L.leapPush = 0;
      if (startLeap(s, L, to[0], to[1])) return;
    }
  } else L.leapPush = 0;
  const n = Math.max(1, Math.ceil(want / 5));
  let moved = 0;
  // ((3.2) 衍九's stones about you: three sides of it shut — world/yanfight.js)
  const C = combatOf(s);
  const stops = (x, y) => collides(s, x, y) || (C.cage && fenced(C, w.x, w.y, x, y));
  for (let k = 0; k < n; k++) {
    const sx = (dx * want) / n;
    const sy = (dy * want) / n;
    if (!stops(w.x + sx, w.y + sy)) {
      w.x += sx;
      w.y += sy;
      moved += Math.hypot(sx, sy);
    } else if (sx && !stops(w.x + sx, w.y)) {
      w.x += sx;
      moved += Math.abs(sx);
    } else if (sy && !stops(w.x, w.y + sy)) {
      w.y += sy;
      moved += Math.abs(sy);
    } else break;
  }
  if (Math.abs(dx) > 0.2) w.face = dx < 0 ? -1 : 1;
  L.moving = moved > 0.01;
  // which way you are going (the director sets scenes ahead of you)
  if (L.moving) {
    const h = L.heading || [dx, dy];
    L.heading = [h[0] * 0.9 + dx * 0.1, h[1] * 0.9 + dy * 0.1];
  }
  if (L.path) {
    if (moved < want * 0.25) {
      L.stuck += dt;
      if (L.stuck > 0.6) repath(s, L);
    } else L.stuck = 0;
  }
  if (moved + fight.moved > 0) afterMove(s, L, moved + fight.moved, fight.on || !!s.rtFight);
}

// ── 輕功: a leap ──

/** Leap from where you stand to (x, y) (a 輕功's 靈力 paid). Returns whether you are off. */
function startLeap(s, L, x, y) {
  const art = bodyArt(s);
  const w = s.world;
  if (!art) return false;
  if (!spendMp(s, art.mp)) {
    if (L.t - (L.saidT || -9) > 4) {
      L.saidT = L.t;
      L.feed.push({ kind: 'bad', text: '靈力不足，躍不過去。' });
    }
    return false;
  }
  const { dur, arc } = leapShape(w.x, w.y, x, y);
  L.leap = { x0: w.x, y0: w.y, x1: x, y1: y, z0: heightAt(w.x, w.y), z1: heightAt(x, y), t: 0, dur, arc };
  if (Math.abs(x - w.x) > 2) w.face = x < w.x ? -1 : 1;
  L.moving = true;
  return true;
}

function leapStep(s, L, dt) {
  const w = s.world;
  const J = L.leap;
  J.t += dt;
  const k = Math.min(1, J.t / J.dur);
  const x = J.x0 + (J.x1 - J.x0) * k;
  const y = J.y0 + (J.y1 - J.y0) * k;
  const moved = Math.hypot(x - w.x, y - w.y);
  w.x = x;
  w.y = y;
  L.moving = true;
  if (k >= 1) {
    L.leap = null;
    L.moving = false;
  }
  if (moved > 0) afterMove(s, L, moved);
}

// ── flight ──

/** Are you up in the air? */
export function airborne(s) {
  return !!s.world?.fly;
}

const UP_TEXT = {
  sword: '你一踏劍身，劍鳴一聲，載著你衝天而起。',
  boat: '飛梭迎風漲大，你踏上去，它便輕輕離了地。',
  wind: '御風符一燃，四下風起，托著你飄上了半空。',
  talang: '你一腳踩上浪頭。海水在腳底下一沉，又托住了你。',
};
const DOWN_TEXT = {
  sword: '你收了劍光，落在地上。',
  boat: '飛梭落了地，縮回巴掌大小。',
  wind: '風停了，你落回地上。',
  talang: '你踏上了岸，腳下的浪頭嘩地退了回去。',
};

/** (2.1) Where 踏浪 steps onto the waves from (x, y): right here in the sea, or the nearest water at the very edge of it (null: none). */
function seaStep(s, x, y, r = 48) {
  if (swimmable(s, x, y)) return [x, y];
  for (const d of [r / 2, r]) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d;
      if (swimmable(s, px, py)) return [px, py];
    }
  }
  return null;
}

/** Go up into the air: on a sword, a 飛行法器, or a 御風符's wind (by). Returns whether you are up. */
export function takeOff(s, by = flyMeans(s).by) {
  const w = ensureWorld(s);
  const L = liveOf(s);
  if (busy(s) || !by || !FLIGHT[by] || w.fly || L.leap || inCombat(s)) return false;
  // (2.2) down under the sea (沉城): the whole of it is over your head
  const under = POCKETS?.[regionAt(s, w.x, w.y)];
  if (under) {
    L.feed.push({ kind: 'bad', text: under.say });
    return false;
  }
  const F = FLIGHT[by];
  // (3.0) under a sky too low to fly in (天腳)
  if (SKY && heightAt(w.x, w.y) + F.clear > skyAt(w.x, w.y)) {
    L.feed.push({ kind: 'ambient', text: SKY.up });
    return false;
  }
  if (F.mp && pools(s).mp < 4) {
    L.feed.push({ kind: 'bad', text: '靈力不足，飛不起來。' });
    return false;
  }
  if (gale(weatherNow(s)) && !windproof(s)) {
    L.feed.push({ kind: 'bad', text: GALE_SAY.up(weatherNow(s)) });
    return false;
  }
  // (2.1) 踏浪: only from the sea, or from the very edge of it (a step, and you are out on the waves)
  const step = F.sea && !w.swim ? seaStep(s, w.x, w.y) : null;
  if (F.sea && !w.swim && !step) {
    L.feed.push({ kind: 'bad', text: '這裡踩不到浪頭。踏浪要在海邊，或是人已經在海裡。' });
    return false;
  }
  if (step) [w.x, w.y] = step;
  stopWalking(L);
  L.resume = null;
  // ((2.0) up out of the sea, if you were in it)
  const z0 = w.swim ? LEVEL.river : F.sea ? Math.max(heightAt(w.x, w.y), LEVEL.river) : heightAt(w.x, w.y);
  w.swim = null;
  w.fly = { by, z: z0, state: 'up' };
  if (F.last) w.fly.left = F.last;
  s.vars.flownBy ||= {};
  s.vars.flownBy[by] = true;
  L.feed.push({ kind: 'sys', text: UP_TEXT[by] });
  if (weatherNow(s).thunder) L.feed.push({ kind: 'bad', text: '雷雨天飛上天，怕是會招雷。' });
  return true;
}

/** Come down: here if you can stand here, else at the nearest spot you can. Returns whether you are on your way down. */
export function land(s) {
  const w = s.world;
  if (!w?.fly || busy(s)) return false;
  return comeDown(s, liveOf(s), false);
}

/** Start down (forced: the 靈力 or the wind has given out — any ground will do, however far). */
function comeDown(s, L, forced) {
  const w = s.world;
  const F = w.fly;
  const spot = landingNear(s, w.x, w.y, forced ? 6000 : 700);
  // (2.0) over the open sea with nothing left to hold you up, and no shore within a glide: into the water
  if (forced && isSea(w.x, w.y) && (!spot || Math.hypot(spot[0] - w.x, spot[1] - w.y) > GLIDE)) {
    intoSea(s, L, 'fall');
    return true;
  }
  if (!spot) {
    if (L.t - (L.saidT || -9) > 3) {
      L.saidT = L.t;
      L.feed.push({ kind: 'ambient', text: '下面無處落腳。' });
    }
    return false;
  }
  L.path = null;
  if (forced) F.forced = true;
  if (Math.hypot(spot[0] - w.x, spot[1] - w.y) < 6) {
    // ((2.1) 踏浪 right at the water's edge: a step, and you are on the shore)
    if (FLIGHT[F.by]?.sea) {
      [w.x, w.y] = spot;
      F.z = heightAt(w.x, w.y);
      touchDown(s, L);
      return true;
    }
    F.state = 'down';
    L.landing = null;
  } else L.landing = spot;
  return true;
}

/** (3.2) The 劫雲 will wait no longer, and you are up in the air: down with you, wherever there is ground. */
function pressedDown(s, L) {
  const F = s.world.fly;
  if (F.forced || F.state === 'down') return;
  L.feed.push({ kind: 'bad', text: '雲壓了下來，把你往地上按。' });
  comeDown(s, L, true);
}

function flyStep(s, L, dt, input) {
  const w = s.world;
  const F = w.fly;
  const mode = FLIGHT[F.by] || FLIGHT.boat;
  // what holds you up — 靈力, or the wind of a 符 — until it gives out
  if (F.state !== 'down' && !F.forced) {
    if (mode.mp) {
      const p = s.player;
      pools(s);
      p.mp = Math.max(0, p.mp - flyCost(s, F.by) * dt);
      if (p.mp <= 0) {
        L.feed.push({ kind: 'bad', text: '靈力將盡，你只得落下。' });
        comeDown(s, L, true);
      }
    } else if (F.left !== undefined) {
      F.left -= dt;
      if (F.left <= 8 && !F.warned) {
        F.warned = true;
        L.feed.push({ kind: 'sys', text: '御風符快燒完了。' });
      }
      if (F.left <= 0) {
        L.feed.push({ kind: 'bad', text: '符燒盡了，風托不住你。' });
        comeDown(s, L, true);
      }
    }
  }
  // which way: where you are coming down, the way you steer, or straight to where you tapped
  let dx = 0;
  let dy = 0;
  let mag = 0;
  const steer = input && (input.x || input.y) && !F.forced;
  if (steer) {
    L.path = null;
    L.then = null;
    L.landing = null;
    if (F.state === 'down') F.state = 'air';
    const len = Math.hypot(input.x, input.y);
    mag = Math.min(1, len);
    dx = input.x / len;
    dy = input.y / len;
  } else if (F.state !== 'down') {
    const target = L.landing || L.path?.[0];
    if (target) {
      const d = Math.hypot(target[0] - w.x, target[1] - w.y);
      if (d < 6) {
        if (L.landing) {
          L.landing = null;
          F.state = 'down';
        } else {
          L.path.shift();
          if (!L.path.length) {
            L.path = null;
            // flew to someone or something: come down by it, and see to it there
            if (L.then) {
              L.thenAfter = L.then;
              L.then = null;
              comeDown(s, L, false);
            }
          }
        }
      } else {
        dx = (target[0] - w.x) / d;
        dy = (target[1] - w.y) / d;
        mag = Math.min(1, d / 30);
      }
    }
  }
  // along: as fast as it flies (a little slower while still rising)
  let moved = 0;
  let ashore = false;
  if (mag > 0) {
    const want = WALK_SPEED * mode.speed * mag * dt * (F.state === 'up' ? 0.6 : 1);
    const n = Math.max(1, Math.ceil(want / 8));
    for (let k = 0; k < n; k++) {
      const nx = w.x + (dx * want) / n;
      const ny = w.y + (dy * want) / n;
      // (2.1) 踏浪: the sea holds you, and nothing else — a step onto the shore and you are walking, where a swimmer
      // would climb out (beside a quay, the nearest open spot to it); a rock in the way, no further
      if (mode.sea && !swimmable(s, nx, ny)) {
        if (climbable(s, nx, ny)) {
          [w.x, w.y] = nearestOpen(s, nx, ny, 3) || [nx, ny];
          moved += want / n;
          ashore = true;
        }
        break;
      }
      // (2.2) out past the edge you could fly on from, over the open sea to another map: the long way (its card)
      const far = !F.forced && farEdge(nx, ny);
      if (far) {
        L.path = null;
        L.landing = null;
        startEvent(s, far.event);
        break;
      }
      // (gliding down with nothing left to hold you up, a high ridge on the way is no bar)
      const why = flyBlocked(s, nx, ny, F.forced ? 'sword' : F.by);
      if (why) {
        // ((2.2) 歸墟 throws you back out over its rim)
        if (inDeep(nx, ny)) {
          w.x -= dx * 14;
          w.y -= dy * 14;
        }
        if (L.t - (L.saidT || -9) > 3) {
          L.saidT = L.t;
          L.feed.push({ kind: 'ambient', text: why });
        }
        L.path = null;
        if (F.forced) {
          // nothing for it: down here, and to the nearest ground from here
          L.landing = null;
          F.state = 'down';
        }
        break;
      }
      w.x = nx;
      w.y = ny;
      moved += want / n;
    }
    if (Math.abs(dx) > 0.2) w.face = dx < 0 ? -1 : 1;
  }
  // up: over the ground by as much as it flies, rising before a slope ahead; or down to it ((2.1) 踏浪: on the water)
  const ground = heightAt(w.x, w.y);
  let zT = ground;
  if (mode.sea) zT = Math.max(ground, LEVEL.river) + (F.state !== 'down' ? mode.clear : 0);
  else if (F.state !== 'down') {
    zT = ground + mode.clear;
    if (mag > 0) for (const a of [40, 90, 150]) zT = Math.max(zT, heightAt(w.x + dx * a, w.y + dy * a) + mode.clear);
    // ((3.0) never higher than the sky, where it is low: there is no going over that hill)
    zT = Math.min(zT, Math.max(ground + mode.clear, skyAt(w.x, w.y) - 4));
  }
  F.z += (zT - F.z) * (1 - Math.exp(-dt * (zT > F.z ? 4 : F.state === 'down' ? 3.2 : 1.6)));
  F.z = Math.max(F.z, ground);
  if (F.state === 'up' && F.z > zT - 8) F.state = 'air';
  L.moving = moved > 0.01;
  if (moved > 0) afterFlight(s, L, moved, mode);
  // (2.1) stepped up onto the shore off the waves: walking again; given out over open water with nowhere to go: into it
  if (ashore && w.fly && !s.pending) {
    F.z = heightAt(w.x, w.y);
    touchDown(s, L);
    return;
  }
  if (mode.sea && w.fly && F.forced && F.state === 'down' && swimmable(s, w.x, w.y)) {
    intoSea(s, L, 'fall');
    return;
  }
  if (w.fly) riverWatch(s, L, dt);
  if (w.fly) cityWatch(s, L, dt);
  if (w.fly) thunderWatch(s, L, dt);
  if (w.fly) birdWatch(s, L, dt);
  if (w.fly) boneFishWatch(s, L, dt);
  if (w.fly) sandWatch(s, L);
  if (w.fly && F.state === 'down' && F.z - ground < 2.5) touchDown(s, L);
}

/** A sandstorm or a blizzard comes up while you are in the air: it beats you down (unless the wind turns aside from you). */
function sandWatch(s, L) {
  const w = s.world;
  const wx = weatherNow(s);
  if (w.fly.state === 'down' || w.fly.forced || !gale(wx) || windproof(s)) return;
  L.feed.push({ kind: 'bad', text: GALE_SAY.down(wx) });
  comeDown(s, L, true);
}

/** In a thunderstorm the lightning looks for what stands highest; up in the air, that is you. */
function thunderWatch(s, L, dt) {
  const w = s.world;
  if (w.fly.state === 'down' || w.fly.forced || !weatherNow(s).thunder) {
    L.thunderT = 0;
    return;
  }
  L.thunderT = (L.thunderT || 0) + dt;
  if (L.thunderT < 5) return;
  L.thunderT = 0;
  // one in three: struck (the sky is not always so sure of its aim)
  if (rand(s) > 0.34) return;
  const p = s.player;
  const V = pools(s);
  p.hp = Math.max(1, p.hp - V.cap * 0.3);
  L.flash = L.t;
  L.feed.push({ kind: 'bad', text: '一道雷劈在你身邊，渾身一麻，你從半空裡栽了下來。' });
  comeDown(s, L, true);
}

/**
 * (2.1) 海鳥 (docs/2.1命中注定做法.md 十·9): by day, up over the open sea (on a sword, or on the waves), now and then a
 * flock of gulls comes after you and pecks — a little 靈力 a peck. No fight: they leave you be once you are down, over
 * land, the sun is down, or they have had enough. every: seconds over the sea between flocks (the least and the most);
 * last: how long a flock stays; peck: seconds between pecks; bite: the share of your 靈力 a peck takes (at least min).
 */
export const BIRDS = { every: [22, 40], last: 7, peck: 1.1, bite: 0.012, min: 2 };

function birdWatch(s, L, dt) {
  const w = s.world;
  const F = w.fly;
  const day = s.tod >= 5.5 && s.tod < 19;
  if (!day || F.state === 'down' || F.forced || !isSea(w.x, w.y)) {
    if (F.birds) {
      F.birds = null;
      L.feed.push({ kind: 'ambient', text: '海鳥叫了幾聲，散了。' });
    }
    return;
  }
  if (!F.birds) {
    F.birdIn = (F.birdIn ?? birdWait(s)) - dt;
    if (F.birdIn > 0) return;
    F.birdIn = undefined;
    F.birds = { left: BIRDS.last, next: 0.6, pecks: 0 };
    s.vars.pecked = (s.vars.pecked || 0) + 1;
    L.feed.push({ kind: 'bad', text: '一群海鳥從浪頭上追了上來，繞著你打轉，一隻接一隻往下撲。' });
    return;
  }
  const B = F.birds;
  B.left -= dt;
  B.next -= dt;
  if (B.next <= 0) {
    B.next = BIRDS.peck;
    const V = pools(s);
    s.player.mp = Math.max(0, V.mp - Math.max(BIRDS.min, V.maxMp * BIRDS.bite));
    if (++B.pecks === 2) L.feed.push({ kind: 'bad', text: '海鳥啄了你一口，又一口——護身的靈力被啄散了一點。' });
  }
  if (B.left <= 0) {
    F.birds = null;
    L.feed.push({ kind: 'ambient', text: '海鳥啄夠了，叫著飛回浪頭上去了。' });
  }
}

/**
 * (2.2) 骨魚 (content/foes.js bone_fish; docs/2.2擺渡人做法.md 六): over the water round 鯨落 (歸墟一帶), flying —
 * on a sword, on a 符, on the waves, all of it low over the sea — now and then one leaps up out of it at you: a bite,
 * and back down it goes. No fight (it is gone before you could turn). at, r: their water; every: seconds over it
 * between leaps (the least and the most); bite: the share of your blood a bite takes; low: how high over the water
 * one can be and still be reached.
 */
export const BONE_FISH = { at: [2600, 760], r: 760, every: [6, 14], bite: 0.06, low: 90 };

function boneFishWatch(s, L, dt) {
  const w = s.world;
  const F = w.fly;
  const over = (w.map || 'donghuang') === 'guixu' && F.state !== 'down' && !F.forced && isSea(w.x, w.y) &&
    Math.hypot(w.x - BONE_FISH.at[0], w.y - BONE_FISH.at[1]) < BONE_FISH.r && F.z - Math.max(heightAt(w.x, w.y), LEVEL.river) < BONE_FISH.low;
  if (!over) {
    F.fishIn = undefined;
    return;
  }
  F.fishIn = (F.fishIn ?? fishWait(s)) - dt;
  if (F.fishIn > 0) return;
  F.fishIn = fishWait(s) + 2;
  const V = pools(s);
  s.player.hp = Math.max(1, s.player.hp - Math.max(1, Math.round(V.cap * BONE_FISH.bite)));
  s.vars.boneBit = (s.vars.boneBit || 0) + 1;
  L.feed.push({
    kind: 'bad',
    text: s.vars.boneBit === 1 ? '腳底下的海裡白光一閃——一條只剩骨頭的魚躍出水面，一口咬在你腿上，又落回了海裡。在牠們的水面上飛，搆得著你。' : '一條骨魚躍出水面，咬了你一口，又落回了海裡。',
  });
}

/** How long over their water before the next leaps (as with the birds: the same for the same stretch of time). */
function fishWait(s) {
  const [a, b] = BONE_FISH.every;
  return a + (b - a) * hash2(s.day, Math.floor((s.tod || 0) * 10), 409);
}

/** How long over the sea before the next flock comes (the same for the same stretch of sky: no dice spent on it). */
function birdWait(s) {
  const [a, b] = BIRDS.every;
  return a + (b - a) * hash2(s.day, Math.floor((s.tod || 0) * 10), 401);
}

/** When the last lightning struck near you (for the painters' flash), in live seconds. */
export function flashOf(s) {
  return liveOf(s).flash ?? -99;
}

/**
 * Over the great river something old lives under the water, and does not
 * like what flies over its head (the ferryman at 白鶴渡 warned of it): stay
 * out over the open river too long and it comes up for you. The sandbar is
 * out of its way.
 */
function riverWatch(s, L, dt) {
  const w = s.world;
  // (the river of the map you are on: 東荒's 大江 — or the same river, seen from 中州)
  if (w.fly.state === 'down' || !RIVER_REGION || regionAt(s, w.x, w.y) !== RIVER_REGION) {
    L.riverT = Math.max(0, (L.riverT || 0) - dt * 2);
    if (!L.riverT) L.riverSaid = false;
    return;
  }
  L.riverT = (L.riverT || 0) + dt;
  if (L.riverT > 2.5 && !L.riverSaid) {
    L.riverSaid = true;
    L.feed.push({ kind: 'bad', text: '江面下，一道比船還長的黑影跟上了你。' });
  }
  if (L.riverT < 6.5) return;
  L.riverT = 0;
  L.riverSaid = false;
  // it comes up: thrown from the air onto the nearest bank, hurt
  const p = s.player;
  const V = pools(s);
  p.hp = Math.max(1, p.hp - V.cap * (p.realm >= 2 ? 0.25 : 0.45));
  const report = newReport();
  if (p.realm < 2) applyEffects(s, [['hurt', 1]], {}, report);
  const spot = landingNear(s, w.x, w.y, 6000);
  if (spot) placeAt(s, spot[0], spot[1]);
  else w.fly = null;
  L.feed.push({ kind: 'bad', text: '江水猛地炸開，一張比船還大的嘴從你腳下咬上來——浪頭把你掀翻，摔到了岸上。' });
  flush(s, L, report);
  passHours(s, L, 0.5);
}

/**
 * (1.0) The sky over a walled city (the map's NO_FLY: 中州's 臨江城) belongs to its watch. Not a wall
 * in the air — fly over if you like; but stay up there and the watch on the walls calls out, and then
 * comes up after you and brings you down (content/events/zhongzhou.js lj_nofly: pay, fight, or run;
 * (1.2) a city may have its own: 天衍城's 禁軍, content/events/tianyan.js ty_nofly; (3.1) off: when there is nobody left to).
 */
function cityWatch(s, L, dt) {
  const w = s.world;
  // ((2.1) 踏浪, down on the water by the harbour: nothing over the city's wall)
  if (!NO_FLY || NO_FLY.off?.(s) || w.fly.state === 'down' || w.fly.forced || FLIGHT[w.fly.by]?.sea || regionAt(s, w.x, w.y) !== NO_FLY.region) {
    L.cityT = Math.max(0, (L.cityT || 0) - dt * 2);
    if (!L.cityT) L.citySaid = false;
    return;
  }
  L.cityT = (L.cityT || 0) + dt;
  if (L.cityT > 1.5 && !L.citySaid) {
    L.citySaid = true;
    L.feed.push({ kind: 'bad', text: `${NO_FLY.name}的城頭上，有人吹起了哨子：「城上禁空！下來！」` });
  }
  if (L.cityT < 6) return;
  L.cityT = 0;
  L.citySaid = false;
  // they come up for you: down onto the street, and the watch around you
  const spot = landingNear(s, w.x, w.y, 2000);
  if (spot) placeAt(s, spot[0], spot[1]);
  else w.fly = null;
  const ev = NO_FLY.event || 'lj_nofly';
  if (s.pending) s.queue.push(ev);
  else startEvent(s, ev);
}

/** Flying on: the day goes by (slower than on foot), the clouds part wide, you pass over regions (what waits there waits till you land). */
function afterFlight(s, L, moved, mode) {
  const w = s.world;
  w.walked += moved;
  passHours(s, L, moved / (UNITS_PER_HOUR * mode.time));
  if (s.dead) return;
  if (!L.lastReveal || Math.hypot(w.x - L.lastReveal[0], w.y - L.lastReveal[1]) > 30) {
    L.lastReveal = [w.x, w.y];
    clearClouds(s, L, w.x, w.y, revealRadius(s));
  }
  const region = regionAt(s, w.x, w.y);
  if (region !== w.region) enterRegion(s, L, region, true);
  findHidden(s, L, 1.3);
}

/** On the ground again: what waited for you here comes now; and if you flew to someone, you see to them. */
function touchDown(s, L) {
  const w = s.world;
  const by = w.fly.by;
  w.fly = null;
  L.landing = null;
  L.moving = false;
  if (!canStand(s, w.x, w.y)) {
    const spot = landingNear(s, w.x, w.y, 6000) || nearestOpen(s, w.x, w.y, 30);
    if (spot) [w.x, w.y] = spot;
  }
  L.feed.push({ kind: 'ambient', text: DOWN_TEXT[by] || '你落回地上。' });
  const then = L.thenAfter;
  L.thenAfter = null;
  const to = L.arriveLater;
  L.arriveLater = null;
  if (to && to === w.region) {
    arrivals(s, L, to);
    if (s.pending) return;
  }
  findHidden(s, L, 1);
  L.inAuto.clear();
  if (autoTriggers(s, L)) return;
  L.dayTurned = false;
  if (fireDue(s, L)) return;
  if (then) {
    const t = whereNow(s, L, then);
    if (!t) return;
    if (Math.hypot(t.x - w.x, t.y - w.y) <= t.reach + 24) interact(s, t);
    else walkTo(s, t.x, t.y, t);
  }
}

/** How far above the ground under you to draw you (a leap's arc, or how high you fly), and on what. */
// ── (2.0) in the sea ──

/** How far a glide carries you down to the shore when nothing holds you up; further out than this, it is the water. */
export const GLIDE = 320;
/**
 * In the water: how fast you swim (of a walk), how deep you sit in it (for the painters), how it wears on you
 * (of your 氣血 a second, never below the floor), and how long (seconds) before a fishing boat finds you.
 */
export const SWIM = { speed: 0.35, sink: 7, drain: 0.006, floor: 0.2, rescue: 120 };

/** …and how you swim: a year at the oar of 白鶴渡 (3.1), and the water carries you further, and wears less. */
export function swimPace(s) {
  const row = hasCraft(s, 'du');
  return { speed: SWIM.speed * (row ? 1.25 : 1), drain: SWIM.drain * (row ? 0.75 : 1) };
}

/** Are you in the sea? */
export function swimming(s) {
  return !!s.world?.swim;
}

/**
 * Water you can swim in: the sea, and a tidal flat while the tide is over it (the great river is the old one's);
 * (2.2) 海市's ground while the sea is over it — but not in past 歸墟's rim, where the sea goes down into the dark.
 */
function swimmable(s, x, y) {
  if (inDeep(x, y)) return false;
  return isSea(x, y) || (isFlat(x, y) && tideCovers(s)) || (isSunk(x, y) && sunkCovers(s));
}

/** Out of the water here: ground that will take you — not up a rock, into the great river, or out past the edge of the world. */
function climbable(s, x, y) {
  const t = terrainAt(x, y);
  return !!TERRAIN[t]?.pass && t !== T.VOID && !flyBlocked(s, x, y, 'sword');
}

/** How you came to be in the sea. */
const INTO_SEA = {
  fall: '你一頭栽進了海裡。海水又冷又鹹，灌了你一嘴。',
  tide: '潮水漫上來了。腳底下的沙一下子沒了，你一腳踩空，整個人掉進了海裡。',
  // (2.2) 海市, when its night is over
  sunk: '天邊亮了。腳底下的石板一軟，像是浮在水上的一層油——攤子、燈籠、人，一下子全沉了下去。你也跟著掉進了海裡。',
};

/** Into the sea: fallen out of the air, or caught out on a flat by the tide ((2.2) or on 海市's ground at dawn). */
function intoSea(s, L, why) {
  const w = s.world;
  stopWalking(L);
  w.fly = null;
  L.landing = null;
  L.leap = null;
  w.swim = { t: 0 };
  s.vars.swam = true;
  L.feed.push({ kind: 'bad', text: INTO_SEA[why] || INTO_SEA.fall });
}

function swimStep(s, L, dt, input) {
  const w = s.world;
  const S = w.swim;
  const p = s.player;
  const V = pools(s);
  // ((2.1) no fishing boat comes near a fight: the clock for one runs only while there is none — the sea's cold, still)
  if (!inCombat(s)) S.t += dt;
  // ((2.1) gone under in a fight — a shark's: the fishermen find you)
  if (S.out) return rescued(s, L);
  // the sea wears on you: cold, and the swell, and what brushes past your legs in the dark water — unless the water is
  // held off you (a 避水丹 working, or something worn that turns it: 蜃珠, 鮫人紗衣); then you swim as long as you like
  const dry = (p.buffs?.bishui || 0) > 0 || gearStats(s).water >= 1;
  if (!dry) {
    p.hp = Math.max(Math.min(p.hp, V.cap * SWIM.floor), p.hp - V.cap * swimPace(s).drain * dt);
    if (S.t > SWIM.rescue || p.hp <= V.cap * SWIM.floor + 1e-6) return rescued(s, L);
  }
  if (S.t > 20 && !S.said) {
    S.said = true;
    L.feed.push({ kind: 'bad', text: '你的手腳越來越沉。海水底下，有什麼東西擦過你的腿，又游開了。' });
  }
  let dx = 0;
  let dy = 0;
  let mag = 0;
  let most = Infinity;
  if (input && (input.x || input.y)) {
    L.path = null;
    L.then = null;
    const len = Math.hypot(input.x, input.y);
    mag = Math.min(1, len);
    dx = input.x / len;
    dy = input.y / len;
  } else if (L.path?.length) {
    const [tx, ty] = L.path[L.path.length - 1];
    const d = Math.hypot(tx - w.x, ty - w.y);
    if (d < 6) L.path = null;
    else {
      dx = (tx - w.x) / d;
      dy = (ty - w.y) / d;
      mag = 1;
      most = d;
    }
  }
  if (!mag) {
    L.moving = false;
    return;
  }
  const want = Math.min(most, WALK_SPEED * swimPace(s).speed * (dry ? 1.7 : 1) * mag * dt);
  const nx = w.x + dx * want;
  const ny = w.y + dy * want;
  if (Math.abs(dx) > 0.2) w.face = dx < 0 ? -1 : 1;
  if (!swimmable(s, nx, ny)) {
    // (2.2) at 歸墟's rim: the water pulls down, and throws back whatever comes at it — back the way you came
    if (inDeep(nx, ny)) {
      const back = want * 0.6;
      if (swimmable(s, w.x - dx * back, w.y - dy * back)) {
        w.x -= dx * back;
        w.y -= dy * back;
      }
      L.moving = false;
      if (L.t - (L.saidT || -9) > 3) {
        L.saidT = L.t;
        L.feed.push({ kind: 'bad', text: DEEP.say });
      }
      return;
    }
    if (climbable(s, nx, ny)) return ashore(s, L, nx, ny);
    L.moving = false;
    if (RIVER_REGION && regionAt(s, nx, ny) === RIVER_REGION && L.t - (L.saidT || -9) > 3) {
      L.saidT = L.t;
      L.feed.push({ kind: 'bad', text: '江口的水往外衝，你游不進去。' });
    }
    return;
  }
  w.x = nx;
  w.y = ny;
  L.moving = true;
  w.walked += want;
  passHours(s, L, want / (UNITS_PER_HOUR * 0.5));
  if (s.dead) return;
  if (!L.lastReveal || Math.hypot(w.x - L.lastReveal[0], w.y - L.lastReveal[1]) > 30) {
    L.lastReveal = [w.x, w.y];
    clearClouds(s, L, w.x, w.y, revealRadius(s));
  }
  const region = regionAt(s, w.x, w.y);
  if (region !== w.region) enterRegion(s, L, region, true);
}

/** Out of the sea, onto the ground at (x, y) (or the nearest open spot to it). */
function ashore(s, L, x, y) {
  const w = s.world;
  const spot = nearestOpen(s, x, y, 3) || [x, y];
  w.swim = null;
  [w.x, w.y] = spot;
  L.path = null;
  L.moving = false;
  L.feed.push({ kind: 'good', text: '你爬上了岸，渾身濕透，吐出了一大口海水。' });
  const region = regionAt(s, w.x, w.y);
  if (region !== w.region) enterRegion(s, L, region, true);
  const to = L.arriveLater;
  L.arriveLater = null;
  if (to && to === w.region) arrivals(s, L, to);
}

/** (3.0) 天傾: gone down out there on land, you were found, and carried home (geo.js CARRY_SAY says by whom): you wake at RESCUE's place. */
function carriedHome(s, L) {
  const home = (RESCUE || []).find((id) => NODES[id]?.at && mapOf(id) === s.world.map);
  if (!home) return;
  L.moving = false;
  if (!s.flags.hm_met) s.flags.tq_carried = true;
  placeAt(s, ...NODES[home].at);
}

/** Too long in the water, or too weak to swim on: a fishing boat pulls you out, and puts you ashore at the nearest landing. */
function rescued(s, L) {
  const w = s.world;
  w.swim = null;
  const homes = (RESCUE || []).filter((id) => NODES[id]?.at && mapOf(id) === w.map);
  const home = homes.sort((a, b) => Math.hypot(NODES[a].at[0] - w.x, NODES[a].at[1] - w.y) - Math.hypot(NODES[b].at[0] - w.x, NODES[b].at[1] - w.y))[0];
  passHours(s, L, 3);
  if (s.dead) return;
  if (home) placeAt(s, ...NODES[home].at);
  else {
    const spot = landingNear(s, w.x, w.y, 6000) || nearestOpen(s, w.x, w.y, 30);
    if (spot) placeAt(s, spot[0], spot[1]);
  }
  // ((2.2) far out on the sea there are no fishermen: the map says who it is)
  L.feed.push({ kind: 'bad', text: RESCUE_SAY || `你眼前一黑。……醒過來的時候，你躺在一條漁船的船底，身上蓋著一張破網。漁民把你送上了岸${home ? `：${NODES[home].name}` : ''}。「海上的事，」他說，「上了岸就不算數了。」` });
}

export function liftOf(s) {
  const w = s.world;
  if (!w) return { z: 0, by: null };
  // (2.0) in the sea: at the water, sunk to the chest in it (the painters draw the rest)
  if (w.swim) return { z: LEVEL.river - SWIM.sink - heightAt(w.x, w.y), by: null, swim: true };
  // ((2.1) 踏浪: on the water, as a swimmer is in it — sea: the painters draw you at its face)
  // ((2.1) birds: how thick the gulls are about you, 0 to 1 — coming in, and going)
  if (w.fly) {
    const B = w.fly.birds;
    const birds = B ? Math.max(0, Math.min(1, (BIRDS.last - B.left) / 0.8, B.left / 0.8)) : 0;
    return { z: Math.max(0, w.fly.z - heightAt(w.x, w.y)), by: w.fly.by, state: w.fly.state, sea: !!FLIGHT[w.fly.by]?.sea, birds };
  }
  const J = liveOf(s).leap;
  if (J) {
    const k = Math.min(1, J.t / J.dur);
    const z = J.z0 + (J.z1 - J.z0) * k + 4 * J.arc * k * (1 - k);
    return { z: Math.max(0, z - heightAt(w.x, w.y)), by: null, leap: true };
  }
  return { z: 0, by: null };
}

/** Going uphill is slower: a long stair takes its toll; downhill is no faster. */
export function climb(x, y, dx, dy) {
  const grade = (heightAt(x + dx * 10, y + dy * 10) - heightAt(x, y)) / 10;
  return grade > 0 ? Math.max(0.6, 1 / (1 + grade * 0.9)) : 1;
}

/** After moving: the clouds part, places come into view; and (unless you are fighting) time passes and things happen. */
function afterMove(s, L, moved, fighting = false) {
  const w = s.world;
  w.walked += moved;
  if (!fighting) passHours(s, L, moved / UNITS_PER_HOUR);
  if (s.dead) return;
  if (!L.lastReveal || Math.hypot(w.x - L.lastReveal[0], w.y - L.lastReveal[1]) > 16) {
    L.lastReveal = [w.x, w.y];
    clearClouds(s, L, w.x, w.y, revealRadius(s));
    seeAfar(s, L);
  }
  const region = regionAt(s, w.x, w.y);
  if (region !== w.region) {
    enterRegion(s, L, region, fighting);
    if (s.pending) return;
  }
  findHidden(s, L, 1);
  // ((3.1) somebody in the street is in the middle of telling you something, or the whole street stands still: whatever
  // else there is waits until that is over)
  if (fighting || L.twice || hushed(s)) return;
  if (L.arriveLater) {
    const to = L.arriveLater;
    L.arriveLater = null;
    if (to === w.region) arrivals(s, L, to);
    if (s.pending) return;
  }
  if (autoTriggers(s, L)) return;
  if (exposure(s, L, moved)) return;
  if (L.dayTurned) {
    L.dayTurned = false;
    if (fireDue(s, L)) return;
  }
  encounter(s, L, moved);
}

/** How much about what is seen from afar comes clear (places.js afar). */
const AFAR_R = 90;

/**
 * (2.3) What is only ever seen from afar, never walked up to (places.js afar: how far off it can be seen — 玄微 on the
 * reef in 歸墟, from the rim): from within that far, the clouds over it part.
 */
function seeAfar(s, L) {
  const w = s.world;
  for (const p of POIS) {
    if (!p.afar || !poiVisible(s, p) || Math.hypot(p.x - w.x, p.y - w.y) > p.afar) continue;
    clearClouds(s, L, p.x, p.y, AFAR_R);
  }
}

/** What is seen only from afar, and near enough to see now: { x, y, d (how far), k (0 at the edge of its sight, 1 well within) }, for the view to lean to (art/lean.js). */
export function farSight(s) {
  const w = s.world;
  let best = null;
  for (const p of POIS) {
    if (!p.afar || !poiVisible(s, p)) continue;
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    if (d < p.afar && (!best || d < best.d)) best = { x: p.x, y: p.y, d, k: Math.min(1, (p.afar - d) / 60) };
  }
  return best;
}

function clearClouds(s, L, x, y, r) {
  const res = reveal(s, x, y, r);
  for (const id of res.done) {
    const report = newReport();
    sysGain(s, 8, report);
    L.feed.push({ kind: 'sys', text: `叮——${NODES[id].name}已探索完畢。` });
    flush(s, L, report);
  }
}

/** Into another region. quiet: in the middle of a fight — what waits here comes once it is over. */
function enterRegion(s, L, to, quiet = false) {
  const w = s.world;
  w.region = to;
  s.player.loc = to;
  // (1.2) what a map keeps track of as you go from place to place (天衍城: one who got into the 皇城 unbidden is out of it again)
  MAPS[w.map]?.onRegion?.(s, to);
  const node = NODES[to];
  const n = s.nodes[to];
  if (!node || !n) return;
  const report = newReport();
  let first = false;
  if (!n.known) {
    n.known = true;
    sysGain(s, 10, report);
  }
  if (!n.visited) {
    n.visited = true;
    first = true;
    s.stats.travels += 1;
    sysGain(s, 5, report);
    logLife(s, `初到${node.name}`);
  }
  if (!L.banner || L.banner.id !== to || L.t - L.banner.t > 20) L.banner = { id: to, name: node.name, first, t: L.t };
  flush(s, L, report);
  if (quiet) {
    L.arriveLater = to;
    return;
  }
  arrivals(s, L, to);
}

/** What waits for you on arriving somewhere: something scheduled, something that happens here. */
function arrivals(s, L, to) {
  const queue = [];
  const due = takeDue(s, to);
  if (due) queue.push(due);
  const aid = pickEvent(s, 'arrive', to);
  if (aid) queue.push({ id: aid });
  if (queue.length) {
    stopWalking(L);
    startEvent(s, queue[0].id, { data: queue[0].data || null });
    for (const q of queue.slice(1)) enqueue(s, q.id, { data: q.data });
  }
}

/** A fight is over: if you came somewhere new while it lasted, what waits there comes now. */
function afterFight(s, L) {
  const to = L.arriveLater;
  L.arriveLater = null;
  if (!to || to !== s.world.region) return false;
  arrivals(s, L, to);
  return !!s.pending;
}

function fireDue(s, L) {
  const due = takeDue(s, s.player.loc);
  if (!due) return false;
  stopWalking(L);
  startEvent(s, due.id, { data: due.data });
  return true;
}

function stopWalking(L) {
  // something got in the way of a long walk: remember where we were going
  if (L.path?.length && L.goal) L.resume = { goal: L.goal, then: L.then };
  L.path = null;
  L.then = null;
  L.moving = false;
}

/** After an event interrupted an auto-walk, carry on to where we were going. */
export function resume(s) {
  const L = liveOf(s);
  dropIfMoved(s, L);
  const r = L.resume;
  L.resume = null;
  if (!r || busy(s)) return false;
  return walkTo(s, r.goal[0], r.goal[1], r.then);
}

export function canResume(s) {
  const L = liveOf(s);
  dropIfMoved(s, L);
  return !!L.resume;
}

/** (1.2) A story that set you down somewhere else (world.moved) ends the walk it broke into: you do not set off back up the stair you were turned away from. */
function dropIfMoved(s, L) {
  if (!s.world?.moved) return;
  delete s.world.moved;
  L.resume = null;
  stopWalking(L);
}

// ── places ──

export function poiVisible(s, p) {
  const w = s.world;
  if (p.hidden && !(p.id in w.found)) return false;
  if (p.treasure && p.id in w.taken) return false;
  if (p.show && !p.show(s)) return false;
  // ((2.2) under the sea but at low water: 石柱圈's stair; or only on its night: 海市's stalls)
  if (p.lowTide && tideCovers(s)) return false;
  if (p.sunk && sunkCovers(s)) return false;
  return true;
}

export function poiName(s, p) {
  return p.rename?.(s) || p.name;
}

/** What a place is drawn as now (art/sprites.js PROPS; null: nothing of its own). */
export function poiSprite(s, p) {
  if (p.spriteIf && !p.spriteIf(s)) return null;
  return (typeof p.sprite === 'function' ? p.sprite(s) : p.sprite) || null;
}

function hiddenRange(s, p) {
  return p.hidden.r * (1 + 0.12 * Math.min(4, s.player.realm));
}

/** Notice hidden things close by (searching looks further). */
function findHidden(s, L, mult) {
  const w = s.world;
  for (const p of POIS) {
    if (!p.hidden || p.id in w.found) continue;
    if (p.hidden.cond && !p.hidden.cond(s)) continue;
    if (Math.hypot(p.x - w.x, p.y - w.y) > hiddenRange(s, p) * mult) continue;
    w.found[p.id] = s.day;
    const report = newReport();
    sysGain(s, 2, report);
    L.feed.push({ kind: 'find', text: `發現：${poiName(s, p)}` });
    flush(s, L, report);
  }
}

/**
 * 神識 over everything within r: the hidden places in it are found (each
 * once), the clouds over it part. Returns the names of what was found.
 */
export function senseAround(s, r) {
  const w = ensureWorld(s);
  const L = liveOf(s);
  const out = [];
  for (const p of POIS) {
    if (!p.hidden || p.id in w.found) continue;
    if (p.hidden.cond && !p.hidden.cond(s)) continue;
    if (Math.hypot(p.x - w.x, p.y - w.y) > r) continue;
    w.found[p.id] = s.day;
    const report = newReport();
    sysGain(s, 2, report);
    out.push(poiName(s, p));
    flush(s, L, report);
  }
  clearClouds(s, L, w.x, w.y, r);
  return out;
}

/** A 歸元符: back to the nearest town you have been to, on this map (an hour on the way). Returns where, or null. */
export function returnTo(s, towns) {
  const w = ensureWorld(s);
  const L = liveOf(s);
  let best = null;
  let bd = Infinity;
  towns = [...towns.filter((id) => mapOf(id) === w.map), MAPS[w.map].home];
  for (const id of towns) {
    if (!s.nodes[id]?.visited || !NODES[id]?.at) continue;
    const [x, y] = NODES[id].at;
    const d = Math.hypot(x - w.x, y - w.y);
    if (d < bd) {
      bd = d;
      best = id;
    }
  }
  best ||= towns[towns.length - 1];
  const spot = nearestOpen(s, ...NODES[best].at) || NODES[best].at;
  stopWalking(L);
  placeAt(s, spot[0], spot[1]);
  passHours(s, L, 1);
  return best;
}

function autoTriggers(s, L) {
  const w = s.world;
  for (const p of POIS) {
    if (!p.auto) continue;
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    if (d > p.auto * 1.2) {
      L.inAuto.delete(p.id);
      continue;
    }
    if (d > p.auto || L.inAuto.has(p.id)) continue;
    L.inAuto.add(p.id);
    if (!poiVisible(s, p)) continue;
    const id = pickEvent(s, 'explore', p.region, { poi: p.id, auto: true });
    if (id) {
      stopWalking(L);
      startEvent(s, id);
      return true;
    }
  }
  return false;
}

// ── the road ──

const ENCOUNTER = {
  qingshi_hill: [1300, 0.5],
  black_forest: [1000, 0.55],
  wilds: [1500, 0.45],
  farmland: [1900, 0.3],
  mirror_lake: [1800, 0.35],
  fox_shrine: [1700, 0.3],
  crane_ferry: [2000, 0.3],
  ancient_ruins: [1600, 0.25],
  lingxi_valley: [1700, 0.25],
  qingshi_town: [1500, 0.5],
  luoxia_market: [1400, 0.4],
  // up where no road goes, nothing comes along; only the wind
  crane_peak: [700, 0],
  sword_peak: [700, 0],
  river_isle: [900, 0],
  ...landTable('encounter'),
};
const ON_THE_ROAD = new Set(['wilds', 'farmland', 'mirror_lake', 'crane_ferry', 'fox_shrine']);

function encounterPick(s, region) {
  return pickEvent(s, ON_THE_ROAD.has(region) ? ['explore', 'travel'] : 'explore', region);
}

function encounter(s, L, moved) {
  const w = s.world;
  const conf = ENCOUNTER[w.region];
  if (!conf) return;
  w.enc += moved;
  if (w.enc < conf[0]) return;
  w.enc = -rand(s) * conf[0] * 0.5;
  if (!chance(s, conf[1] * (isNight(s) ? 1.2 : 1))) {
    ambient(s, L);
    return;
  }
  const id = encounterPick(s, w.region);
  if (!id) return ambient(s, L);
  // something out there: if it can be seen, set it ahead of you and let you choose
  if (stageScene(s, L, id)) return;
  // (its scene is out there already, waiting to be come up to: not a second one out of nowhere)
  if (sceneUp(L, id)) return ambient(s, L);
  stopWalking(L);
  startEvent(s, id);
}

const AMBIENT = {
  town: ['巷子裡飄來飯菜的香味。', '幾個小孩追著一隻狗跑過去。', '有人在吵架，為了一隻雞。'],
  mountain: ['松濤一陣一陣地響。', '遠處傳來幾聲獵犬的叫聲。', '一隻松鼠從你腳邊竄過。', '山風很涼。'],
  forest: ['林子裡有東西在看你。', '一根枯枝在你身後斷了。', '樹葉沙沙響，可是沒有風。'],
  wilds: ['風吹過荒草，像海浪一樣。', '天上有一隻鷹在盤旋。', '路邊有一座無名的墳。', '遠處有炊煙，不知是哪個村子。'],
  farm: ['田裡的稻子低著頭。', '一個農夫直起腰，朝你點了點頭。', '青蛙叫成一片。'],
  lake: ['湖面上有魚跳了一下。', '一隻白鷺從蘆葦叢裡飛起來。'],
  ruins: ['風從劍林裡穿過，像有人在哭。', '你踩到了什麼東西。是一截白骨。'],
  valley: ['溪水叮咚。', '霧氣在谷裡慢慢地流。'],
  shrine: ['荒草裡有一雙發亮的眼睛，一眨就不見了。'],
  ferry: ['江風很大。'],
  peak: ['山風很大，吹得衣袍獵獵作響。', '雲從腳下流過去。', '一隻鷹在你腳下盤旋。', '往下看，青石鎮小得像一把撒在地上的米。'],
  isle: ['江水從兩邊流過去，嘩嘩地響。', '蘆葦叢裡飛起一隻水鳥。', '江霧漫上來，又退下去。'],
  marsh: ['死水上冒起一個泡，啵的一聲破了。', '蘆葦沙沙地響。'],
  pass: ['山風從隘口灌過來。', '路邊的石頭上刻著幾道記號，像是給後來的人指路。'],
};
/** A region's own (another map's, world/maps/): before the lines kept by kind of place. */
const REGION_AMBIENT = landTable('ambient');
/** (3.0) And its own for the night, where the night is not like others'. */
const REGION_NIGHT = landTable('nightAmbient');
const NIGHT_AMBIENT = ['夜很靜。你聽得見自己的腳步聲。', '月亮被雲遮住了。', '遠處有一點燈火。', '貓頭鷹叫了兩聲。'];

/** What there is to notice in a region now ((3.1) of its own lines those that hold still; else its kind of place's). night: of the dark. */
export function ambientLines(s, region, night = false) {
  const own = said(s, (night ? REGION_NIGHT : REGION_AMBIENT)[region]);
  return own.length ? own : night ? NIGHT_AMBIENT : AMBIENT[NODES[region]?.kind] || [];
}

function ambient(s, L) {
  if (!chance(s, 0.5)) return;
  const list = ambientLines(s, s.world.region, isNight(s) && chance(s, 0.5));
  if (list.length) L.feed.push({ kind: 'ambient', text: list[Math.floor(rand(s) * list.length)] });
}

// ── people ──

/** Everyone standing somewhere in the world right now (at home, behind their door, too). */
export function peopleInWorld(s) {
  return peopleNow(s, liveOf(s));
}

/** (3.1) Has the whole street stopped, for a moment? */
export const hushed = (s) => liveOf(s).hush > liveOf(s).t;

/** What someone (a person or a passer-by) is saying right now, if anything. */
export function sayingOf(s, ent) {
  if (ent.sayUntil === undefined) return ent.say || null; // already worked out (peopleInWorld)
  return ent.sayUntil > liveOf(s).t ? ent.say : null;
}

// ── herbs ──

export function herbReady(s, h) {
  const t = s.world.herbs[h.id];
  return t === undefined || s.day - t >= GATHER_RESPAWN;
}

// ── townsfolk ──

export function folkInWorld(s) {
  return folkNow(s, liveOf(s));
}

// ── the wild ──

/** Deer, hares, birds and the rest around you now (for drawing). */
export function wildInWorld(s) {
  return wildNow(liveOf(s));
}

/** Set a creature down near you (tools and tests; the wild does this itself). */
export function addCritter(s, kind, x, y, n = 1) {
  return spawnCritter(liveOf(s), kind, x, y, n);
}

// ── what is in reach ──

/** Everything you could interact with, nearest first, each with its distance. */
export function targetsNear(s, radius = 160) {
  const w = s.world;
  const out = [];
  const add = (t) => {
    t.d = Math.hypot(t.x - w.x, t.y - w.y);
    if (t.d <= radius) out.push(t);
  };
  for (const p of POIS) {
    if (!p.verb || !poiVisible(s, p)) continue;
    if (Math.abs(p.x - w.x) > radius || Math.abs(p.y - w.y) > radius) continue;
    add({ kind: 'poi', id: p.id, x: p.x, y: p.y, name: poiName(s, p), verb: p.treasure ? '查看' : waitsAt(s, p.id) ? '再看一次' : p.verb, reach: REACH.poi });
  }
  const fighting = fightingPeople(s);
  for (const n of peopleInWorld(s)) {
    // (whoever is fighting is out there with their sword, not where they would be)
    if (Math.abs(n.x - w.x) > radius || Math.abs(n.y - w.y) > radius || fighting.has(n.id)) continue;
    add({ kind: 'npc', id: n.id, x: n.x, y: n.y, name: n.name, verb: n.met ? '拜訪' : '上前', reach: REACH.npc });
  }
  for (const h of world().herbs) {
    if (Math.abs(h.x - w.x) > radius || Math.abs(h.y - w.y) > radius || !herbReady(s, h)) continue;
    add({ kind: 'herb', id: h.id, x: h.x, y: h.y, name: '靈草', verb: '採集', reach: REACH.herb });
  }
  for (const f of folkNow(s, liveOf(s))) {
    if (Math.abs(f.x - w.x) > radius || Math.abs(f.y - w.y) > radius) continue;
    add({ kind: 'folk', id: f.id, x: f.x, y: f.y, name: f.name || '路人', verb: '搭話', reach: REACH.folk, folk: f });
  }
  for (const t of sceneTargets(s, liveOf(s))) add(t);
  const mai = maiTarget(s);
  if (mai) add(mai);
  for (const t of beastTargets(s)) add(t);
  out.sort((a, b) => a.d / a.reach - b.d / b.reach);
  return out;
}

/** The one thing the act button would act on, if any (none from up in the air). */
export function nearestTarget(s) {
  if (s.world?.fly) return null;
  const list = targetsNear(s, 120);
  return list.find((t) => t.d <= t.reach) || null;
}

// ── doing things ──

/** Walk (by path) to a point; `then` is a target to act on when you get there. */
export function walkTo(s, x, y, then = null) {
  if (busy(s)) return false;
  const w = ensureWorld(s);
  const L = liveOf(s);
  if (w.fly) {
    // in the air you go straight there
    if (w.fly.forced) return false;
    if (w.fly.state === 'down') w.fly.state = 'air';
    L.landing = null;
    L.path = [[x, y]];
    L.then = then;
    L.goal = [x, y];
    L.resume = null;
    return true;
  }
  if (L.leap) return false;
  // (2.0) in the sea you swim straight for it
  if (w.swim) {
    L.path = [[x, y]];
    L.then = then;
    L.goal = [x, y];
    L.resume = null;
    return true;
  }
  const path = findPath(s, w.x, w.y, x, y, leapRules(s));
  if (!path || !path.length) {
    L.feed.push({ kind: 'ambient', text: '那邊過不去。' });
    return false;
  }
  if (then) {
    // stop at arm's length rather than on top of it
    const last = path[path.length - 1];
    const d = Math.hypot(last[0] - then.x, last[1] - then.y);
    if (d < 4) {
      const prev = path.length > 1 ? path[path.length - 2] : [w.x, w.y];
      const back = Math.hypot(prev[0] - last[0], prev[1] - last[1]) || 1;
      const k = Math.min(1, (then.reach * 0.6) / back);
      const stop = [last[0] + (prev[0] - last[0]) * k, last[1] + (prev[1] - last[1]) * k];
      if (!collides(s, stop[0], stop[1])) path[path.length - 1] = stop;
    }
  }
  L.path = path;
  L.then = then;
  L.stuck = 0;
  L.goal = [x, y];
  L.resume = null;
  return true;
}

function repath(s, L) {
  L.stuck = 0;
  const w = s.world;
  const goal = L.goal || L.path?.[L.path.length - 1];
  if (!goal) return stopWalking(L);
  const path = findPath(s, w.x, w.y, goal[0], goal[1], leapRules(s));
  if (!path || (L.path && path.length >= L.path.length + 3 && L.repaths > 2)) return stopWalking(L);
  L.repaths = (L.repaths || 0) + 1;
  L.path = path;
}

function arrive(s, L) {
  const then = L.then;
  L.then = null;
  L.repaths = 0;
  L.goal = null;
  if (!then) return;
  const w = s.world;
  // people move: act on them where they are now, or follow a little way
  const t = whereNow(s, L, then);
  if (!t) return;
  const d = Math.hypot(t.x - w.x, t.y - w.y);
  if (d <= t.reach + 24) interact(s, t);
  else if ((L.chase = (L.chase || 0) + 1) <= 3 && d < 600) walkTo(s, t.x, t.y, t);
}

/** A target as it is now (a person who has walked on, a scene that has moved). */
function whereNow(s, L, t) {
  if (t.kind === 'npc') {
    const n = peopleInWorld(s).find((p) => p.id === t.id);
    return n ? { ...t, x: n.x, y: n.y } : null;
  }
  if (t.kind === 'folk') return t.folk && folkNow(s, L).includes(t.folk) ? { ...t, x: t.folk.x, y: t.folk.y } : null;
  if (t.kind === 'scene') {
    const sc = sceneByUid(L, t.id);
    return sc && sc.state === 'idle' ? { ...t, x: sc.x, y: sc.y } : null;
  }
  return t;
}

export function stop(s) {
  stopWalking(liveOf(s));
}

// ── another map ──

/**
 * Over into another map, by a way (CROSSINGS) — from the region you set off
 * from. What you leave keeps (where you stood, what you saw, which herbs
 * you took) for when you come back; nobody and nothing from there comes
 * along. Hours pass on the way. The UI is told ({ map }) so it can paint the
 * new land. Returns whether you went.
 */
export function crossTo(s, from, told = false) {
  const way = CROSSINGS[from];
  const w = ensureWorld(s);
  const L = liveOf(s);
  if (!way || mapOf(wayFrom(from)) !== w.map || busy(s) || (inCombat(s) && !told)) return false;
  syncFog(s);
  w.away ||= {};
  w.away[w.map] = { x: Math.round(w.x), y: Math.round(w.y), face: w.face, region: w.region, fog: w.fog, herbs: w.herbs };
  const back = w.away[way.to] || null;
  delete w.away[way.to];
  forgetFog(s);
  w.map = way.to;
  w.fog = back?.fog || '';
  w.herbs = back?.herbs || {};
  w.fly = null;
  w.swim = null;
  w.region = null;
  w.enc = 0;
  useMap(way.to);
  leaveMap(s);
  // the live things of the last map: gone
  stopWalking(L);
  Object.assign(L, {
    resume: null, goal: null, leap: null, landing: null, lastReveal: null, inAuto: new Set(), banner: null, heading: null, arriveLater: null,
    walkers: null, folk: null, critters: null, scenes: null, peopleClock: undefined, settled: true, leapPush: 0, chase: 0,
  });
  maiGone(s);
  L.signals.push({ map: way.to });
  passHours(s, L, way.hours);
  if (s.dead) return true;
  // (2.2) a way that ends in the sea (the long way flown, the 靈力 gone halfway): in the water where it comes out,
  // swimming — what waits where you come ashore waits until you do
  if (way.swim) {
    w.x = way.at[0];
    w.y = way.at[1];
    w.swim = { t: 0 };
    s.vars.swam = true;
    L.lastReveal = [w.x, w.y];
    clearClouds(s, L, w.x, w.y, revealRadius(s));
    const region = regionAt(s, w.x, w.y);
    if (region !== w.region) enterRegion(s, L, region, true);
    return true;
  }
  const spot = nearestOpen(s, way.at[0], way.at[1], 6) || way.at;
  placeAt(s, spot[0], spot[1]);
  return true;
}

/** Put the player somewhere as if they had just walked there (tools, tests). */
export function placeAt(s, x, y) {
  const w = ensureWorld(s);
  const L = liveOf(s);
  stopWalking(L);
  // on your feet, wherever it is
  w.fly = null;
  L.leap = null;
  L.landing = null;
  w.x = x;
  w.y = y;
  L.lastReveal = [x, y];
  clearClouds(s, L, x, y, revealRadius(s));
  const region = regionAt(s, x, y);
  if (region !== w.region) {
    enterRegion(s, L, region);
    if (s.pending) return;
  }
  findHidden(s, L, 1);
  autoTriggers(s, L);
}

/**
 * Act on a target (from targetsNear). Starts events, or leaves a signal for
 * the UI: { caption: {title, text, rest?} } or { open: 'shop' }.
 */
export function interact(s, t) {
  if (busy(s) || !t || s.world?.fly) return;
  const L = liveOf(s);
  stopWalking(L);
  L.resume = null;
  L.chase = 0;
  // (3.0) in the middle of a story's fight, its own story first: another card opened over it could set another fight in
  // its place, and what this one was about would never be told (the wild's fights are nobody's story: those can wait)
  if (s.rtFight && ['poi', 'npc', 'folk', 'scene'].includes(t.kind)) {
    L.feed.push({ kind: 'ambient', text: '先顧眼前這一場。' });
    return;
  }
  if (t.kind === 'poi') return usePoi(s, L, POI_BY_ID[t.id]);
  if (t.kind === 'npc') return meetNpc(s, L, t.id);
  if (t.kind === 'herb') return gather(s, L, world().herbs[t.id]);
  if (t.kind === 'folk') return chatFolk(s, L, t.folk);
  if (t.kind === 'scene') return meetScene(s, L, sceneByUid(L, t.id));
  if (t.kind === 'beast') return strikeAt(s, t.id);
  // (3.2) 脈望, stiff in the light
  if (t.kind === 'mai' && maiTarget(s)) {
    maiGone(s);
    return startEvent(s, 'mai_got');
  }
}

/** Set an event's scene near you (tools and tests; the director does this as you walk). */
export function stage(s, eventId, around = true) {
  return stageScene(s, liveOf(s), eventId, { around });
}

/** The scenes out in the world right now (for drawing). */
export function scenesInWorld(s) {
  return scenesOf(liveOf(s));
}

function usePoi(s, L, p) {
  if (!p || !poiVisible(s, p)) return;
  if (p.treasure) {
    const report = newReport();
    s.world.taken[p.id] = s.day;
    applyEffects(s, p.treasure.effects, {}, report);
    logLife(s, `在${NODES[p.region]?.name || '野外'}發現了${p.name}`);
    sysGain(s, 3, report);
    notice(s, p.name, p.treasure.text, { chips: report.chips, toasts: report.toasts });
    return;
  }
  if (p.action === 'shop') {
    L.signals.push({ open: 'shop', poi: p.id });
    return;
  }
  if (p.action === 'board') {
    // (something going on there first: the sect's 大比 in front of the 任務堂)
    const ev = pickEvent(s, 'explore', p.region, { poi: p.id });
    if (ev) return startEvent(s, ev);
    L.signals.push({ open: 'board', board: p.board, poi: p.id });
    return;
  }
  if (p.action === 'inquire') return inquire(s, p.region);
  const id = pickEvent(s, 'explore', p.region, { poi: p.id });
  if (id) {
    passHours(s, L, 0.5);
    if (s.dead) return;
    // (which place it was: (3.0) one event may serve many — the stars on 落星原)
    startEvent(s, id, { data: { poi: p.id } });
    return;
  }
  // the cave, once found: your 洞府 (or yours to make so)
  if (p.id === 'cave_entrance' && s.flags.cave_found) {
    L.signals.push({ open: 'home', poi: p.id });
    return;
  }
  const text = typeof p.text === 'function' ? p.text(s) : p.text;
  L.signals.push({ caption: { title: poiName(s, p), text: text || '這裡沒什麼特別的。', rest: !!p.rest } });
}

function meetNpc(s, L, id) {
  const npc = s.npcs[id];
  if (!npc?.alive) return;
  if (npc.named && !npc.met) {
    const report = newReport();
    applyEffects(s, [['meet', id]], {}, report);
    notice(s, npc.name, `${npc.title}，${npc.name}。\n\n${bioOf(npc, s)}`, { chips: report.chips, toasts: report.toasts });
    return;
  }
  visit(s, id, { near: true });
}

function gather(s, L, h) {
  if (!h || !herbReady(s, h)) return;
  const conf = GATHER[h.region];
  passHours(s, L, 1);
  if (s.dead) return;
  s.world.herbs[h.id] = s.day;
  const report = newReport();
  const [, item, lo, hi] = pickWeighted(s, conf.give, (g) => g[0]);
  const n = lo + Math.floor(rand(s) * (hi - lo + 1));
  applyEffects(s, [['item', item, n]], {}, report);
  L.feed.push({ kind: 'good', text: `採得${displayItem(s, item).name}${n > 1 ? ' ×' + n : ''}` });
}

function chatFolk(s, L, f) {
  L.signals.push({ caption: { title: f.name || '路人', text: folkChat(s, f) } });
}

/** Look around properly: two hours, a wide look, maybe something turns up. */
export function search(s) {
  if (busy(s) || s.world?.fly) return;
  const w = ensureWorld(s);
  const L = liveOf(s);
  stopWalking(L);
  const report = passHours(s, L, 2);
  if (s.dead) return;
  s.stats.explores += 1;
  clearClouds(s, L, w.x, w.y, revealRadius(s) + 180);
  findHidden(s, L, 2.4);
  if (fireDue(s, L)) return;
  const pre = report.days ? { days: report.days, xw: Math.round(report.xw), stageUps: report.stageUps, toasts: [] } : null;
  if (ENCOUNTER[w.region] && chance(s, 0.45)) {
    const id = encounterPick(s, w.region);
    if (id && stageScene(s, L, id, { around: true })) {
      L.feed.push({ kind: 'find', text: '附近好像有動靜。' });
      return;
    }
    if (id && !sceneUp(L, id)) return startEvent(s, id, { pre });
  }
  startEvent(s, 'generic_explore', { pre });
}

/** Sit and let time pass until 'dusk', 'night', 'dawn', or for n hours. */
export function rest(s, until) {
  if (busy(s) || s.world?.fly || s.world?.swim) return;
  const L = liveOf(s);
  stopWalking(L);
  const target = { dusk: 18, night: 21, dawn: 6 }[until];
  const hours = typeof until === 'number' ? until : (target - s.tod + 24) % 24 || 24;
  passHours(s, L, hours);
  if (s.dead) return;
  // ((3.1) whoever has made bean curd for a year knows how to sit still)
  const calm = hasCraft(s, 'tofu');
  if (s.player.mind < (calm ? 80 : 60) && chance(s, calm ? 0.6 : 0.3)) s.player.mind += 1;
  L.feed.push({ kind: 'ambient', text: until === 'dawn' ? '天亮了。' : until === 'dusk' ? '太陽落山了。' : until === 'night' ? '夜深了。' : '你歇了一會兒。' });
  // blood and 靈力 come back as you rest
  const [hp, mp] = rested(s, hours);
  if (hp > 0 || mp > 0) L.feed.push({ kind: 'good', text: [hp > 0 && `氣血 +${hp}`, mp > 0 && `靈力 +${mp}`].filter(Boolean).join('、') });
  L.dayTurned = false;
  fireDue(s, L);
}

/** The banner to show for the region you just walked into (and when). */
export function bannerOf(s) {
  return liveOf(s).banner;
}

export function pathOf(s) {
  return liveOf(s).path;
}

export { fmtDuration };
