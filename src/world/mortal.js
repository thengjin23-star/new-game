// (3.1) 化凡, the heavy half (docs/3.1重抄做法.md 五): being taken on, the days of it, what stops them, what comes next, and
// being sent off. The state and the shops: fan.js; the words: content/fan.js; the cards that ask for all this:
// content/events/fan.js.
//
// A card is a season (from a shop's second year on: a year). What you do in it is chosen, and then its days go by one at a
// time (live), as everybody else's do: no 靈力, not a grain of 修為. Whatever would find you in the world finds you here: they
// stop, it is told, and you go on from that day. It counts once half of it is behind you, and never with 靈力 in it.

import { DAYS_PER_YEAR, cnCount, cnNum, seasonOf } from '../core/calendar.js';
import { newReport, advance } from '../core/time.js';
import { applyEffects, logLife } from '../core/effects.js';
import { restore } from '../core/body.js';
import { takeDue } from '../core/events.js';
import { wakers } from '../core/actions.js';
import { BLOOD, DUSK, NIGHTS, missNight, pastNight } from './night.js';
import { jiaziDay, lastJiazi } from './ferryman.js';
import { tideNight } from './happenings.js';
import { CRAFTS, FULL, SEASON_DAYS, STALLS, YEAR_SEASONS, hasCraft, keeper, seasonsIn } from './fan.js';
import { GOOD_FOR, LEARNT, ORDER } from '../content/fan.js';

export { fanWants } from './fan.js';

/** 人間 comes to you after so many seasons, all the shops together: a year, three, ten. */
export const WU_AT = [4, 12, 40];
const WU_GIVES = [
  [['insight', 2], ['mind', 5]],
  [['insight', 3], ['mind', 8]],
  [['insight', 5], ['mind', 10], ['attr', 'xinxing', 1]],
];

/**
 * What may fall due anywhere, and is not let in: whoever has come for a fight, and what takes you off somewhere. They wait
 * until you are out of the apron. (The rest finds you at work.)
 */
export const NOT_HERE = new Set([
  'zhao_revenge', 'bandit_purge', 'xuesha_return', 'fox_hunters', 'lj_nofly', 'ty_nofly', 'night_climb', 'fg_yz_night', 'pg_rival', 'pg_rival_again',
  'pg_match_duel', 'pg_secret', 'bq_swords', 'world_beast_tide', 'wh_far', 'gx_far', 'xu_last', 'xu_reef',
  // (he sits by the road, and has looked for you for three months)
  'fg_wei_taken',
]);
/** What nobody brings: it comes in the night, by itself. */
const BY_NIGHT = /^(sys_|pg_|sn_|night_|lv_first$|page_first$|fox_revenge$|tq_call$|hl_note$)/;

const at = (s) => s.vars.fan.sum[s.vars.fan.at];

/** Though they would have you: why not just now (null: nothing is in the way). */
export function whyNot(s) {
  if (s.jie) return '劫在等你。先把它渡過去。';
  if (NIGHTS.some((T) => s.vars?.[T.key] && !s.vars[T.key].done)) return '天上還有一支筆。不是時候。';
  if (s.vars?.hujie?.on) return '雷還沒有落完。';
  return null;
}

// ── taken on ──

/** You are kept on: it is the next morning, and you stand where one stands there. */
export function begin(s, shop, report) {
  const day = newReport();
  advance(s, 1, 'mortal', day);
  report.toasts.push(...day.toasts);
  if (s.dead) return;
  const F = (s.vars.fan ||= { sum: {}, wu: [], seen: [] });
  const S = (F.sum[shop] ||= { n: 0, seen: [], did: {}, peril: null, first: s.day });
  // (they have said once what they think of that night)
  if (S.peril === 'broke') S.hushed = true;
  const { key, name, ta } = keeper(s, shop);
  Object.assign(F, { at: shop, last: shop, from: s.day, n: 0, who: { key, name, ta }, now: null, want: 'on', how: null });
  const { region, at: [x, y] } = STALLS[shop];
  applyEffects(s, [['move', region]], {}, newReport());
  if (s.world) Object.assign(s.world, { x, y, fly: null });
  logLife(s, `在${STALLS[shop].name}當起了夥計`);
}

/** Someone who would stop in front of the shop, and know you: whichever of them you are closest to. */
export function friendOf(s) {
  const list = ['ye_guhan', 'shen_qingge', 'lin_chen'].map((id) => s.npcs?.[id]).filter((n) => n?.alive && n.met && (n.favor ?? 0) >= 0);
  return list.sort((a, b) => (b.favor ?? 0) - (a.favor ?? 0))[0]?.id || null;
}

/** The card that is next: the season it is; from the second year on, one thing out of the whole of it; nothing new: a quiet one. */
export function nextCard(s) {
  const F = s.vars.fan;
  const S = at(s);
  if (S.n < YEAR_SEASONS) {
    const id = `fan_${F.at}_${seasonOf(s.day)}`;
    return S.seen.includes(id) ? 'fan_quiet' : id;
  }
  for (const k of ORDER[F.at]) {
    const own = /^y\d$/.test(k);
    const id = own ? `fan_${F.at}_${k}` : `fan_y_${k}`;
    if ((own ? S.seen : F.seen).includes(id) || (k === 'friend' && !friendOf(s))) continue;
    return id;
  }
  return 'fan_quiet';
}

/** How many seasons the card that is next takes: one; a year, or what is left of the ten. */
export const cardSeasons = (s) => (at(s).n < YEAR_SEASONS ? 1 : Math.min(YEAR_SEASONS, FULL - at(s).n));
const LONG = [null, '一季', '半年', '三季', '一年'];
export const cardLong = (s) => LONG[cardSeasons(s)] || '一季';
/** So many seasons, in words: 三季, 一年, 兩年半. */
export function seasonsWords(n) {
  const y = Math.floor(n / YEAR_SEASONS);
  const rest = n % YEAR_SEASONS;
  if (!y) return LONG[rest] || '幾日';
  return `${cnCount(y)}年${['', '又一季', '半', '又三季'][rest]}`;
}
/** The year of it you are in there: 第二年. */
export const yearWords = (s) => `第${cnNum(Math.floor((s?.vars?.fan?.sum?.[s.vars.fan.at]?.n || 0) / YEAR_SEASONS) + 1)}年`;

/** Whoever has the shop now is not who had it at the last card: { name, torn } of the one before (told once). */
function turned(s, ctx) {
  const F = s.vars.fan;
  const { key, name, ta } = keeper(s, F.at);
  const was = F.who;
  if (was?.key === key) return;
  F.who = { key, name, ta };
  if (was) ctx.turn = { name: was.name, torn: !!s.npcs[was.key]?.nightTorn };
}

/** A card is on the table: a season begins (or a year). */
export function opens(s, ctx, id, tod) {
  const F = s.vars?.fan;
  if (!F?.at) return;
  turned(s, ctx);
  const days = cardSeasons(s) * SEASON_DAYS;
  F.now = { id, days, left: days, m: false, done: false, stop: null, from: s.day };
  if (id === 'fan_y_friend') F.now.friend = ctx.friend = friendOf(s);
  s.tod = tod;
}

/** …and that is what you do in it; m: with a little 靈力. */
export function takesUp(s, ctx, k, m = false) {
  const F = s.vars?.fan;
  ctx.pick = k;
  if (!F?.now) return;
  F.now.m = m;
  const S = at(s);
  (S.did ||= {})[F.now.id] = k;
  const list = F.now.id.startsWith('fan_y_') ? F.seen : S.seen;
  if (F.now.id !== 'fan_quiet' && !list.includes(F.now.id)) list.push(F.now.id);
}

// ── the days ──

function pass(s, F, N, report) {
  const r = newReport();
  advance(s, 1, 'mortal', r);
  report.toasts.push(...r.toasts);
  N.left -= 1;
  // (a 獸潮, in 青石鎮: lived through as anybody would; told once)
  if (STALLS[F.at].region === 'qingshi_town' && !F.tide && tideNight(s, Math.floor(s.day / DAYS_PER_YEAR)) === s.day) {
    F.tide = s.day;
    N.tide = true;
  }
}

/** What the days stop for, on the day it is (null: nothing). */
function stops(s, F, N) {
  // a night of the brush gone by with you behind the door: its dawn is told first
  for (const T of NIGHTS) {
    if (!s.vars?.[T.key] && T.day(s) != null && pastNight(s, T)) missNight(s, 'shop', T);
    if (s.vars?.[T.key] && !s.vars[T.key].done) return { why: 'dawn', id: T.cards.dawn };
  }
  // the blood moon comes up over the very street
  if (!s.vars?.night && s.day === BLOOD.day(s)) return { why: 'dusk' };
  // 甲子七夕, at the ferry: he hauls out his boat
  if (F.at === 'du' && s.day === jiaziDay(Math.max(0, lastJiazi(s)))) return { why: 'river' };
  for (const w of wakers(s)) {
    if (s.day < w.at || s.day > w.until) continue;
    w.mark();
    // (a letter comes by itself; and what the river is up to, nobody has to tell you there)
    if (w.why !== 'letter' && !(w.why === 'jiazi' && F.at === 'du')) return { why: 'called', of: w.why };
  }
  // (whoever comes on the first morning, comes on the second)
  if (N.left < N.days || !N.left) {
    const due = takeDue(s, s.player.loc, (id) => !NOT_HERE.has(id));
    if (due) return { why: BY_NIGHT.test(due.id) ? 'night' : 'door', id: due.id, data: due.data || null };
  }
  // once in every shop, in the middle of the third season
  if (!at(s).peril && at(s).n === 2 && !N.m && N.days === SEASON_DAYS && N.left <= SEASON_DAYS / 2) return { why: 'peril' };
  return null;
}

/** What has been said out there meanwhile: the two that matter most, as they came. */
function heard(s, from, most = 2) {
  const rank = (r) => (r.kind === 'arc' || r.kind === 'life' ? 0 : 1);
  return s.rumors.filter((r) => r.day > from)
    .map((r, i) => [r, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).slice(0, most)
    .sort((a, b) => b[1] - a[1]).map(([r]) => r.text);
}

/** The days go by, until it is over or something stops them. (ctx.again: what came of what you did has been told already.) */
export function live(s, ctx, report) {
  ctx.again = !!ctx.told;
  ctx.told = true;
  const F = s.vars?.fan;
  const N = F?.now;
  ctx.heard = ctx.tide = null;
  if (!F?.at || !N || N.done || N.stop) return;
  s.tod = 8;
  const from = s.day;
  while (!s.dead) {
    N.stop = stops(s, F, N);
    if (N.stop || N.left <= 0) break;
    pass(s, F, N, report);
  }
  if (s.dead) {
    s.dead.cause = F.at === 'du' ? '壽元耗盡，走在一間凡人的鋪子裡——那間鋪子，是一條渡船' : '壽元耗盡，走在一間凡人的鋪子裡';
    return;
  }
  ctx.days = s.day - from;
  restore(s, 1, 1);
  if (N.tide) {
    ctx.tide = true;
    N.tide = false;
  }
  if (N.stop) return;
  ctx.heard = heard(s, N.heard ?? N.from, N.days > SEASON_DAYS ? 3 : 2);
  N.heard = s.day;
  counts(s, report);
}

/** What has been lived of it is counted: a season once half of it is behind you; none with 靈力 in it. */
export function counts(s, report) {
  const F = s.vars?.fan;
  const N = F?.now;
  if (!F?.at || !N || N.done) return 0;
  const S = at(s);
  const whole = N.left <= 0;
  const n = N.m ? 0 : Math.floor((N.days - N.left + SEASON_DAYS / 2) / SEASON_DAYS);
  const had = hasCraft(s, F.at);
  N.done = true;
  S.n += n;
  F.n += n;
  S.last = s.day;
  if (whole) report.chips.push({ text: `過了${LONG[N.days / SEASON_DAYS]}`, tone: 'neutral' });
  if (N.m) report.chips.push({ text: '這一回不算', tone: 'bad' });
  if (!n) return 0;
  if (S.n > n || !whole) report.chips.push({ text: `前後${seasonsWords(S.n)}了`, tone: 'neutral' });
  const k = keeper(s, F.at);
  applyEffects(s, [['mind', n > 1 ? 2 : 1], ...(k.id ? [['favor', k.id, 2 * n]] : [])], {}, report);
  if (!had && hasCraft(s, F.at)) {
    report.toasts.push(LEARNT(CRAFTS[F.at]), `叮——備註：${GOOD_FOR[F.at]}。`);
    logLife(s, `在${STALLS[F.at].name}做滿了一年，學會了${CRAFTS[F.at]}`);
  }
  return n;
}

/** What stood in the way is seen to. */
export function resume(s) {
  if (s.vars?.fan?.now) s.vars.fan.now.stop = null;
}

/** Whoever is at the door: you go out to them (and are back in the apron after: core/events.js, fanWants). */
export function goesOut(s, ctx) {
  const N = s.vars?.fan?.now;
  const x = N?.stop;
  if (!x?.id) return;
  N.stop = null;
  ctx.npcId = null;
  ctx.data = x.data || null;
  ctx.goto = x.id;
}

/** The night of the blood moon, sat out behind the door with everybody else. */
export function staysIn(s, ctx, report) {
  const F = s.vars?.fan;
  if (!F?.now) return;
  F.now.stop = null;
  missNight(s, 'shop', BLOOD);
  pass(s, F, F.now, report);
}

// ── on, or off ──

/** Has 人間 something to say to you first? */
const wuDue = (s) => {
  const { wu } = s.vars.fan;
  return wu.length < WU_AT.length && seasonsIn(s) >= WU_AT[wu.length];
};
const onward = (s) => {
  const F = s.vars.fan;
  return F.want === 'leave' ? 'fan_leave' : F.want === 'end' ? `fan_${F.at}_end` : nextCard(s);
};
/** What you want of it now: 'on' (another season, another year), 'leave', 'end' (they are the ones who say so). how: 'away', if you were called. */
export function wants(s, ctx, report, want, how = null) {
  const F = s.vars?.fan;
  if (!F?.at) return;
  if (want !== 'on') counts(s, report);
  Object.assign(F, { want, how });
  if (F.now) F.now.stop = null;
  ctx.npcId = null;
  ctx.data = null;
  ctx.goto = wuDue(s) ? 'fan_wu' : onward(s);
}

/** 人間: it has come to you. */
export function wakes(s, ctx, report) {
  const F = s.vars?.fan;
  if (!F?.at) return;
  ctx.nth = Math.min(F.wu.length, WU_AT.length - 1);
  F.wu.push(s.day);
  s.tod = 4;
  applyEffects(s, [...WU_GIVES[ctx.nth], ['sysexp', 30], ['log', ['在凡人的店裡做滿一年，有一天早上，自己醒了', '前後做了三年的凡人，有人問路，你指給他看', '前後做了十年的凡人'][ctx.nth]]], {}, report);
}
export function afterWaking(s, ctx) {
  if (s.vars?.fan?.at) ctx.goto = onward(s);
}

/** Out of the apron: what is owed you, and what they will remember. */
export function leaves(s, ctx, report, how = null) {
  const F = s.vars?.fan;
  if (!F?.at) return;
  counts(s, report);
  turned(s, ctx);
  const S = at(s);
  Object.assign(ctx, { shop: F.at, n: F.n, how: how || F.how });
  S.last = s.day;
  S.who = F.who?.key;
  s.tod = 8;
  if (ctx.how !== 'broke') logLife(s, F.n ? `在${STALLS[F.at].name}做了${seasonsWords(F.n)}，收攤走人` : `在${STALLS[F.at].name}做了幾日，收攤走人`);
  Object.assign(F, { at: null, now: null, who: null, want: null, how: null });
}

// ── what is not small ──

/** It is over: 'saved', and the season goes on; 'lost': somebody paid for it, and it goes on. */
export function perilEnds(s, how, report) {
  const F = s.vars?.fan;
  if (!F?.at) return;
  const S = at(s);
  S.peril = how;
  S.perilDay = s.day;
  if (F.now) F.now.stop = null;
  applyEffects(s, how === 'saved' ? [['mind', 3], ['insight', 1]] : [['mind', -5]], {}, report);
  logLife(s, `${STALLS[F.at].name}出了事。${how === 'saved' ? '你沒有用靈力，人都救下來了' : '你沒有用靈力，沒有全救下來'}`);
}

/** You lifted a hand: everybody is saved, and this stay is none. */
export function breaks(s, ctx, report) {
  const F = s.vars?.fan;
  if (!F?.at) return;
  const S = at(s);
  S.peril = 'broke';
  S.perilDay = s.day;
  S.hushed = false;
  S.n -= F.n;
  F.n = 0;
  if (F.now) F.now.done = true;
  report.chips.push({ text: '這一回不算了', tone: 'bad' });
  logLife(s, `${STALLS[F.at].name}出了事。你出了手，人都救下來了，這一回不算數`);
  leaves(s, ctx, report, 'broke');
}

/** The night the blood moon rises, out of the apron and into the street. */
export function goesToMeetIt(s, ctx, report) {
  leaves(s, ctx, report, 'dusk');
  s.tod = DUSK;
}
/** 甲子七夕, at the ferry: nobody's hand tonight. */
export function boatHauledOut(s, ctx, report) {
  leaves(s, ctx, report, 'river');
  s.tod = DUSK;
}
