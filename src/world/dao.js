// (3.1) 悟道 (docs/3.1重抄做法.md 六), the rules: from 元嬰 on, what the first three chapters showed you — the steles, the scars,
// the star charts, the furnaces, the boat, the graves — can be looked at once more, and every such look is a 「悟」. Three of
// them make a way; it is whichever most of the last three were of. The gate of 化神 is a fifth part surer to one who has it
// (core/cultivation.js). The same place counts again after ten years, so a way may be changed; and nothing is settled, or
// changed, unless you say so (content/events/dao.js: the cards; content/dao.js: the words).
//
// s.vars.dao = {
//   told: the day it was first spoken of (or you found it out by yourself), wu: [{ at (which of SPOTS; a grave: gr_<id>), way,
//   day, line }], at: { the same: { n, last (the day) } }, way: the way that is yours, since: the day it became so,
//   asked: how many 悟 there were when you last said 「還不是」, or kept the way you had }
// What 化凡 brought you (s.vars.fan.wu, world/mortal.js) counts with them, and is read from there.

import { DAYS_PER_YEAR, cnNum } from '../core/calendar.js';
import { hashStr } from '../core/rng.js';
import { isScheduled, schedule, unschedule } from '../core/schedule.js';
import { FAN_LINES } from '../content/dao.js';
import { atWork } from './fan.js';
import { ferryTold, jiaziNow } from './ferryman.js';
import { mapOf } from './map.js';
import { either, lives, mark, since } from './when.js';

export const WAYS = { jian: '劍', dan: '丹', zhen: '陣', xing: '星', du: '渡', ren: '人間' };
/** From which realm on you see more in a thing than there was: 元嬰. */
export const FROM_REALM = 4;
/** …and after how long there is something new in it again. */
export const AGAIN = 10 * DAYS_PER_YEAR;
/** What a way of your own is worth at the gate of 化神. */
export const EDGE = 0.2;

const been = (ev) => (s) => !!s.seen?.[ev];
const dark = (s) => (s.tod ?? 12) >= 19.5 || s.tod < 5;

/** Whom you saw off: you said goodbye, or were there that night (world/lives.js). */
export const seenOff = (s) => Object.entries(s.vars?.lives?.gone || {}).filter(([id, x]) => (x.how === 'with' || x.how === 'bye') && s.npcs?.[id]?.met).map(([id]) => id);
/** An earlier 甲子七夕 than the one there is now, that you saw. */
function jiaziBefore(s) {
  const J = s.vars?.jiazi;
  const n = jiaziNow(s)?.n ?? Infinity;
  return (!!J?.seen && n > 0) || Object.keys(J?.later || {}).some((k) => Number(k) < n);
}

/**
 * What there is to look at again. name: as the goal line and the list have it; poi, region: where it is (a card of its own
 * there; or, asked, a choice among the rest); seen: has it been shown to you, the first time; here: can it be looked at now
 * (somebody is there, something is going on); when: by night.
 */
export const SPOTS = {
  cleft: { way: 'jian', name: '斷劍峰的劍痕', poi: 'sword_cleft', region: 'sword_peak', seen: mark('sword_scar_read') },
  tomb: { way: 'jian', name: '古戰場的劍冢碑', poi: 'sword_tomb', region: 'ancient_ruins', seen: mark('sword_stele_read') },
  ye: { way: 'jian', name: '葉孤寒的劍', region: 'tianjian', seen: mark('ye_zz_met'), here: lives('ye_guhan') },
  buqiao: { way: 'jian', name: '不鞘的三劍', region: 'houmen', seen: (s) => (s.vars?.tq?.swords?.n || 0) > 0, here: lives('bu_qiao') },
  ge: { way: 'dan', name: '葛老的墳', poi: 'ge_grave', region: 'mirror_lake', seen: been('lake_ge_grave') },
  // (he lights it once he is out again, three months after)
  sun: { way: 'dan', name: '孫掌櫃的丹爐', region: 'qingshi_town', seen: mark('sun_out'), here: either(lives('sun_zg'), lives('h_chun')) },
  yunheng: { way: 'dan', name: '葛雲蘅的丹房', region: 'baicao', seen: mark('ge_met'), here: lives('ge_yunheng') },
  home: { way: 'zhen', name: '洞府的聚靈陣', region: 'hidden_cave', seen: (s) => (s.vars?.array || 0) >= 1, here: (s) => s.player.loc === 'hidden_cave' },
  dome: { way: 'zhen', name: '皇陵的穹頂', poi: 'hlg_coffin', region: 'hl_gong', seen: mark('hl_seen') },
  palace: { way: 'zhen', name: '古城地宮的星圖', poi: 'palace_bier', region: 'underpalace', seen: mark('palace_seen') },
  guanxing: { way: 'xing', name: '舊觀星台', poi: 'gx_platform', asked: true, region: 'guanxing', seen: mark('gx_page'), when: dark },
  wanghe: { way: 'xing', name: '望河臺的刻線', poi: 'wanghe_lines', region: 'wanghe_terrace', seen: mark('wanghe_read') },
  mirror: { way: 'xing', name: '天鏡峰的冰鏡', poi: 'tj_mirror', region: 'tianjing_peak', seen: been('tj_mirror') },
  luoxing: { way: 'xing', name: '落星原的空坑', poi: 'ls_own', asked: true, region: 'luoxing', seen: mark('ls_own_seen') },
  crane: { way: 'du', name: '白鶴渡的船', region: 'crane_ferry', seen: mark('zhongzhou_crossed') },
  jiazi: { way: 'du', name: '甲子七夕', region: 'crane_ferry', seen: jiaziBefore, here: (s) => !!jiaziNow(s) && s.player.loc !== 'river_isle' },
  boat: { way: 'du', name: '擺渡人的竹竿', region: 'crane_ferry', seen: ferryTold },
  fan: { way: 'ren', name: '凡人的店', seen: (s) => !!s.vars?.fan?.wu?.length, here: () => false },
  // (nobody's name: he may have been torn out of the book, that night)
  wanger: { way: 'ren', name: '鎮東的墳地', poi: 'town_graves', region: 'qingshi_town', seen: (s) => !!s.npcs?.wang_er?.met && !s.npcs.wang_er.alive, here: since(3060) },
  farewell: { way: 'ren', name: '送走的人', seen: (s) => seenOff(s).length > 0 },
};

const book = (s) => s?.vars?.dao || null;
/** The same, to write in. */
const pages = (s) => (s.vars.dao ||= { told: null, wu: [], at: {}, way: null, since: null, asked: 0 });

/** Was it shown to you, the first time? */
export const seen = (s, spot) => !!SPOTS[spot].seen(s);
/** How often you have looked at it since, and when: { n, last } (null: never). key: a grave has one of its own. */
export const looked = (s, key) => book(s)?.at?.[key] || null;
const rested = (s, key) => s.day - (looked(s, key)?.last ?? -Infinity) >= AGAIN;
/** Is there something in it for you now? (key: this very grave) */
export function mayLook(s, spot, key = spot) {
  const P = SPOTS[spot];
  if ((s?.player?.realm ?? 0) < FROM_REALM || !seen(s, spot) || (P.here && !P.here(s))) return false;
  if (spot !== 'farewell') return rested(s, key);
  const graves = seenOff(s).map((id) => `gr_${id}`);
  return key === 'farewell' ? graves.some((g) => rested(s, g)) : graves.includes(key) && rested(s, key);
}
/** …at this very hour? */
export const mayNow = (s, spot, key = spot) => mayLook(s, spot, key) && (!SPOTS[spot].when || SPOTS[spot].when(s));

const AT = Object.fromEntries(Object.entries(SPOTS).filter(([, P]) => P.poi).map(([id, P]) => [P.poi, id]));
/** The button there says so (world/explore.js). */
export const waitsAt = (s, poi) => !!AT[poi] && mayNow(s, AT[poi]);

// ── what you have of it ──

/** Every 悟 there has been, the earliest first. */
export function wuOf(s) {
  const own = book(s)?.wu || [];
  const among = (s?.vars?.fan?.wu || []).map((day, i) => ({ at: 'fan', way: 'ren', day, line: FAN_LINES[Math.min(i, FAN_LINES.length - 1)] }));
  return among.length ? [...own, ...among].sort((a, b) => a.day - b.day) : own;
}
export const lastThree = (s) => wuOf(s).slice(-3);
/** The way that is yours (null: none yet). */
export const daoOf = (s) => book(s)?.way || null;

/** Where the last three point: { way, all (all three of them) }, or { ways } (three different ones); null: there are not three. */
export function leaning(s) {
  const three = lastThree(s);
  if (three.length < 3) return null;
  const ways = three.map((x) => x.way);
  const way = ways.find((w, i) => ways.indexOf(w) !== i);
  return way ? { way, all: ways.every((w) => w === way) } : { ways };
}

/** Is there something to be asked of it: which card (null: nothing). */
export function asks(s) {
  const L = leaning(s);
  if (!L || s.player.realm < FROM_REALM || book(s)?.asked === wuOf(s).length) return null;
  if (!daoOf(s)) return 'dao_done';
  return L.way && L.way !== daoOf(s) ? 'dao_turn' : null;
}

/** It has come to you: written down; and if there are three, what is to be asked. */
export function gain(s, ctx, spot, key, line) {
  if (s.dead) return;
  const D = pages(s);
  D.told ??= s.day;
  unschedule(s, 'dao_first');
  D.at[key] = { n: (D.at[key]?.n || 0) + 1, last: s.day };
  D.wu.push({ at: key, way: SPOTS[spot].way, day: s.day, line });
  ctx.goto = asks(s) || undefined;
}
/** This is it. */
export function settle(s, way) {
  Object.assign(pages(s), { way, since: s.day, asked: wuOf(s).length });
}
/** Not this; or not any more than before. */
export function leaveIt(s) {
  pages(s).asked = wuOf(s).length;
}
/** It has been spoken of. */
export function told(s) {
  pages(s).told ??= s.day;
}

// ── the days ──

/** Some days after 元嬰 it is spoken of, once; what came to you in an apron is asked about when you are out of it. (recurring, world/arcs.js) */
export function runDao(s) {
  if (s.player.realm < FROM_REALM || atWork(s)) return;
  if (book(s)?.told == null) {
    if (!isScheduled(s, 'dao_first')) schedule(s, 'dao_first', 2, 6);
    return;
  }
  const id = asks(s);
  if (id && !isScheduled(s, id)) schedule(s, id, 0, 2);
}

/** Where a thing is: the region (somebody's grave: wherever it is). */
const regionOf = (s, spot) => SPOTS[spot].region || s.npcs[seenOff(s).find((id) => rested(s, `gr_${id}`))]?.wentAt || null;

/** Is it worth going to? (the cave's own array can be seen from nowhere else, and is; the river keeps its own days; at the pier he is asked about his pole after the boat) */
function waits(s, spot) {
  if (spot === 'home') return seen(s, 'home') && rested(s, 'home');
  return spot !== 'jiazi' && mayLook(s, spot) && !(spot === 'boat' && mayLook(s, 'crane'));
}
/**
 * What there is left to look at again, the nearest first: here, in this land, the rest. Of those as near as each other: what
 * is of a piece with the last thing you saw; otherwise each life has an order of its own (or everybody would be sent the
 * same way).
 */
export function leftToSee(s) {
  const here = s.world?.region ?? s.player.loc;
  const land = s.world?.map || mapOf(s.player.loc);
  const far = (spot) => {
    const r = regionOf(s, spot);
    return r === here ? 0 : r && mapOf(r) === land ? 1 : 2;
  };
  const last = wuOf(s).at(-1)?.way;
  const turn = (spot) => (SPOTS[spot].way === last ? 0 : 1);
  return Object.keys(SPOTS).filter((spot) => waits(s, spot))
    .map((spot) => [spot, far(spot), turn(spot), hashStr(`${s.seed}:${spot}`)])
    .sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3] - b[3]).map(([spot]) => spot);
}

/** The goal line: the nearest of them, until there is a way (world/guide.js). */
export function daoGoal(s) {
  if (s.player.realm < FROM_REALM || book(s)?.told == null || daoOf(s)) return null;
  const spot = leftToSee(s)[0];
  if (!spot) return null;
  const n = wuOf(s).length;
  return {
    key: `dao:${spot}`, text: `再看一次：${SPOTS[spot].name}`,
    why: `悟道：從前看過的碑、墳、船、星星，現在再看一次，看見的會不一樣。看過三回，就有一樣是你的${n ? `（已經有${cnNum(n)}回了）` : ''}。`,
  };
}

// ── the 修煉 page ──

const nameOf = (s, at) => SPOTS[at]?.name || `${s.npcs[at.slice(3)]?.name ?? '故人'}${at === 'gr_deng_sou' ? '坐過的石頭' : '的墳'}`;
/**
 * What it shows (null: there is nothing yet): { way, since, three: [the last three: { way, name, line }], ways: [{ name, waits:
 * what can be looked at once more, done: what has been, within these ten years }] }.
 */
export function daoPage(s) {
  const all = wuOf(s);
  if (s.player.realm < FROM_REALM && !all.length) return null;
  const of = (way) => Object.keys(SPOTS).filter((spot) => SPOTS[spot].way === way);
  const later = (spot) => spot === 'jiazi' && seen(s, spot) && rested(s, spot) && s.player.realm >= FROM_REALM;
  const done = (spot) => (spot === 'fan' ? seen(s, spot) : spot === 'farewell' ? all.some((x) => x.at.startsWith('gr_')) && !waits(s, spot) : !!looked(s, spot) && !rested(s, spot));
  return {
    way: WAYS[daoOf(s)] || null,
    since: book(s)?.since ?? null,
    three: lastThree(s).map((x) => ({ way: WAYS[x.way], name: nameOf(s, x.at), line: x.line })),
    ways: Object.keys(WAYS).map((way) => ({
      name: WAYS[way],
      waits: of(way).filter((spot) => waits(s, spot) || later(spot)).map((spot) => `${SPOTS[spot].name}${later(spot) && !mayLook(s, spot) ? '（等它來）' : ''}`),
      done: of(way).filter(done).map((spot) => SPOTS[spot].name),
    })),
  };
}
