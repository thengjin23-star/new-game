import { SAVE_VERSION } from './state.js';
import { EXITS } from '../world/map.js';
import { nightDay, nightDone, postponed } from '../world/night.js';
import { schedule } from './schedule.js';
import { levelFor, awaken, sixth, seventh } from '../world/system.js';
import { hotbarState } from '../world/skills.js';
import { NODES } from '../world/map.js';
import { NAMED } from '../world/npcs.js';
import { DAYS_PER_YEAR } from './calendar.js';
import { syncFog } from '../world/fog.js';
import { openPage } from '../world/page.js';

const KEY = 'yijie-sanxiu/save';
const META_KEY = 'yijie-sanxiu/meta';

/** Storage backend; swapped for the artifact host when it offers one. */
export const storage = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* storage unavailable */
    }
  },
};

/** Fill in anything a save from an older build is missing. */
export function migrate(s) {
  if (!s || typeof s !== 'object' || !s.player) throw new Error('不是有效的存檔');
  s.v = SAVE_VERSION;
  s.flags ||= {};
  s.vars ||= { npcSeq: 1 };
  s.seen ||= {};
  s.sched ||= [];
  s.queue ||= [];
  s.rumors ||= [];
  s.log ||= [];
  s.arcIdx ||= 0;
  s.stats ||= { explores: 0, events: 0, travels: 0, seclDays: 0, breakthroughs: 0 };
  s.tod ??= 8;
  // a fight from the days when fights were taken in turns: the story waits on the choice again (fights are fought out in the world now)
  delete s.battle;
  if (s.pending && s.pending.fight !== undefined) s.pending.fight = null;
  if (s.world) {
    s.world.found ||= {};
    s.world.taken ||= {};
    s.world.herbs ||= {};
    s.world.mobs ||= {};
    // more than one map (0.21, save v2): a save from before is on 東荒, and has been nowhere else
    s.world.map ||= 'donghuang';
    s.world.away ||= {};
  }
  s.player.buffs ||= {};
  // (0.26) a 金丹 formed before cores had grades: a 中品 one
  if (s.player.realm >= 3 && s.player.core === undefined) s.player.core = 1;
  // what you wear besides a weapon (blood and 靈力 fill themselves the first time they are asked for)
  s.player.gear ||= {};
  s.player.arts ||= [];
  s.player.techs ||= [];
  // the sets you carry into a fight (0.19): the three chosen before, the first of them
  hotbarState(s);
  // (the 劍痕 read before 0.16 left its 劍陣 in you all the same)
  if (s.flags.sword_scar_read && !s.player.arts.includes('jianzhen')) s.player.arts.push('jianzhen');
  // where the factions stand with you; the work you have taken from the boards
  s.rep ||= {};
  s.quests ||= [];
  s.sys.known ||= {};
  s.sys.frags ||= [];
  s.sys.lv = Math.max(s.sys.lv || 1, levelFor(s.sys.exp || 0));
  if (s.sys.bound && s.sys.lv >= 5) awaken(s);
  if (s.sys.lv >= 4) s.sys.subsMax = Math.max(s.sys.subsMax || 1, 2);
  for (const id of Object.keys(NODES)) {
    s.nodes[id] ||= { known: !!NODES[id].start, visited: false, explore: 0 };
  }
  // (1.2) the 龍脊靈髓 taken from under 龍脊嶺 (1.1) was kept under 北原's 靈髓's id: one of them is the marrow
  if (s.flags.lg_took_marrow && !s.flags.longji_sui_moved && (s.player.items.lingsui || 0) > 0) {
    s.player.items.lingsui -= 1;
    if (!s.player.items.lingsui) delete s.player.items.lingsui;
    s.player.items.longji_sui = (s.player.items.longji_sui || 0) + 1;
    s.flags.longji_sui_moved = true;
  }
  // (1.3) the night of the blood moon: its day worked out for this save — one that comes here with it already
  // behind it (in a build where the stroke never fell) has it put off to the next 七月十五, and is told so; the
  // old omen is no longer waited on
  s.sched = s.sched.filter((x) => x.ev !== 'blood_moon_omen');
  if (s.vars.bloodNight == null) {
    nightDay(s);
    if (postponed(s) && !nightDone(s) && !s.flags.night_delay_told && !s.sched.some((x) => x.ev === 'night_delayed')) schedule(s, 'night_delayed', 0, 0);
  }
  // (1.2) the ways out of 東荒 are known to everyone from the start (the 白鶴渡, the passes south, west and north)
  for (const id of EXITS) if (s.nodes[id]) s.nodes[id].known = true;
  // (1.2) a save already past 1600 見聞: its 六級 remembering comes
  if (s.sys.bound && s.sys.lv >= 6) sixth(s);
  // (2.1) a save already past 3200 見聞: its 七級 remembering comes
  if (s.sys.bound && s.sys.lv >= 7) seventh(s);
  for (const [id, d] of Object.entries(NAMED)) {
    s.npcs[id] ||= {
      id, name: d.name, title: d.title, gender: d.gender,
      born: -Math.round(d.age * DAYS_PER_YEAR), realm: d.realm, stage: d.stage,
      loc: d.loc, alive: true, met: false, favor: 0, luck: !!d.luck, named: true,
    };
  }
  // (1.0) those who went to 中州 before there was a 中州 to go to: 蘇清瑤 at the 榜樓 of 臨江城, 葉孤寒 at his sect
  const su = s.npcs.su_qingyao;
  if (su?.alive && s.flags.su_left && !su.loc) su.loc = 'linjiang';
  const ye = s.npcs.ye_guhan;
  if (ye?.alive && !ye.loc) ye.loc = 'tianjian';
  // (2.1) a save with the first stroke already on its page (2.0): the page's book-keeping, the next line on its way
  if (s.flags.page_first) openPage(s);
  return s;
}

/** Serialize, leaving out the live NPC reference an open event keeps (it is rebuilt from npcId). */
export function serialize(s) {
  syncFog(s);
  return JSON.stringify(s, (k, v) => (k === 'npc' && v && typeof v === 'object' && v.id ? undefined : v));
}

/** Save locally; returns the serialized save so it can also go to the cloud. */
export function saveGame(s) {
  s.savedAt = Date.now();
  const json = serialize(s);
  storage.set(KEY, json);
  return json;
}

export function parseSave(json) {
  try {
    return migrate(JSON.parse(json));
  } catch {
    return null;
  }
}

export function loadGame() {
  const raw = storage.get(KEY);
  if (!raw) return null;
  try {
    return migrate(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearGame() {
  storage.remove(KEY);
}

/** Carried across lives: system 見聞 and fragments, the list of past lives. */
export function saveMeta(meta) {
  storage.set(META_KEY, JSON.stringify(meta));
}

export function loadMeta() {
  try {
    return JSON.parse(storage.get(META_KEY) || 'null');
  } catch {
    return null;
  }
}

function toBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function fromBase64(b64) {
  const bin = atob(b64.trim());
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function exportCode(s) {
  return 'YJSX1:' + toBase64(serialize(s));
}

export function importCode(code) {
  const body = code.trim().replace(/^YJSX1:/, '');
  return migrate(JSON.parse(fromBase64(body)));
}
