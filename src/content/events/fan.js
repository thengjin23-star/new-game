// (3.1) 化凡's cards (docs/3.1重抄做法.md 五), made out of the words of content/fan.js: the asking; four seasons, three years
// and one bad night to a shop, six years common to all of them, the quiet ones; being called away, being visited; 人間; the
// leaving. How the days go by, and what they stop for: world/mortal.js.

import { hashStr } from '../../core/rng.js';
import { DAYS_PER_YEAR, cnCount } from '../../core/calendar.js';
import { FULL, SEASON_DAYS, STALLS, YEAR_SEASONS, keeper, mayStay, seasonsAt, sumOf, teller } from '../../world/fan.js';
import * as M from '../../world/mortal.js';
import { ferryTold } from '../../world/ferryman.js';
import {
  AT_THE_DOOR, BACK_TO_WORK, BY_ITSELF, CALLED, DAWN, DIED, DUSK, FEW, FROM_KEEPER, NOTICED, QUIET, QUIET_AGAIN, RULES, RULES_SAYS, SHOP, STILL_THERE, TIDE, TORN,
  WU, WU_SAYS, YEARS,
} from '../fan.js';

const flag = (s, k) => !!s.flags?.[k];
const needs = (n) => (s) => (s.player.ls >= n ? null : `靈石不足（需 ${n}）`);
const awake = (s) => flag(s, 'sys_awakened');
/** What the system makes of it: 「叮」, or 玄微, once he remembers who he is. */
const voice = (s, [ding, his]) => (!s.sys?.bound ? '' : awake(s) ? his : ding);
const NAME = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
/** After so long the small people there are others of the same name. */
const LONG_AWAY = 12 * DAYS_PER_YEAR;
/** What a bad night cost is looked at for as long. */
const HURTS = 12 * DAYS_PER_YEAR;

// ── the words, filled in ──

/** Which shop you are asked in: by whoever you asked, or where. */
const ASKED_AT = { tofu_stall: 'tofu', ferry_pier: 'du', teahouse_market: 'cha', smithy_forge: 'tie', sun_zg: 'yao', h_chun: 'yao', su_qingyao: 'cha', qian_banxian: 'cha' };
const shopOf = (s, ctx) => ctx?.shop || s.vars?.fan?.at || ASKED_AT[ctx?.npcId] || ASKED_AT[ctx?.data?.poi] || s.vars?.fan?.last || 'tofu';

/** What the texts hang on: who keeps the shop (as it was when this card was laid), who tells the stories, what is owed. */
function wordsOf(s, ctx, shop = shopOf(s, ctx)) {
  const F = s.vars?.fan;
  const now = keeper(s, shop);
  const who = F?.at === shop && F.who ? F.who : now;
  const S = sumOf(s, shop);
  const half = flag(s, 'su_enemy') && who.key === 'su' ? 0.5 : 1;
  return {
    shop,
    words: SHOP[shop],
    k: who.name,
    ta: who.ta,
    su: who.key === 'su',
    t: teller(s).name,
    old: ctx?.turn?.name || '從前那一個',
    wen: ctx?.n ? cnCount(Math.round((ctx.n * STALLS[shop].wage * half) / 10) * 10) : '幾',
    lost: S?.peril === 'lost' && s.day - (S.perilDay ?? 0) < HURTS,
    long: seasonsAt(s, shop) >= FULL / 2,
    away: !!S && s.day - (S.last ?? s.day) > LONG_AWAY,
    gone: cnCount(Math.max(1, Math.floor((s.day - (S?.last ?? s.day)) / DAYS_PER_YEAR))),
    friend: ctx?.friend || F?.now?.friend || null,
    town: STALLS[shop].region === 'qingshi_town',
  };
}
const fill = (t, w) =>
  String((typeof t === 'function' ? t(w) : t) ?? '')
    .replaceAll('／', '\n\n')
    .replaceAll('{k}', w.k)
    .replaceAll('{ta}', w.ta)
    .replaceAll('{t}', w.t)
    .replaceAll('{old}', w.old)
    .replaceAll('{wen}', w.wen)
    .replaceAll('{gone}', w.gone);
const join = (...parts) => parts.flat().filter(Boolean).join('\n\n');
/** A text of the tables, as the engine takes it. */
const told = (t, shop) => (s, ctx) => fill(t, wordsOf(s, ctx, shop));

/** Whoever kept it is not there any more: said once, before anything else. */
function turnWords(s, ctx, w) {
  if (!ctx?.turn) return '';
  return fill(ctx.turn.torn ? TORN : w.words.changed || '', { ...w, old: ctx.turn.name });
}

// ── what the days bring ──

/** What they have stopped for. */
function stopWords(s, w, stop) {
  const { why, of, id, data } = stop;
  if (why === 'called') return join(fill(CALLED[of] || CALLED.bloodmoon, w), fill(NOTICED, w));
  if (why === 'door') return fill((data?.id && data.id === keeper(s, w.shop).id && FROM_KEEPER[id]) || AT_THE_DOOR, w);
  if (why === 'night') return BY_ITSELF;
  if (why === 'dusk') return fill(DUSK, w);
  if (why === 'dawn') return fill(DAWN[id] || DAWN.night_dawn, w);
  if (why === 'river') return fill(SHOP.du.river.text, w);
  return '';
}
/** What came of it (once), what was in between, what is being said; and why the days stand still, if they do. */
function after(s, ctx, came, shop) {
  const w = wordsOf(s, ctx, shop);
  if (s.dead) return fill(DIED, w);
  const stop = s.vars?.fan?.now?.stop;
  const again = !!ctx?.again;
  return join(
    came && !again ? fill(came, w) : !stop ? fill(ctx?.days ? w.words.more : STILL_THERE, w) : '',
    ctx?.tide && fill(TIDE, w),
    ctx?.heard?.length ? `${w.words.heard}\n${ctx.heard.map((x) => `・${x}`).join('\n')}` : '',
    stop && stopWords(s, w, stop),
  );
}

// ── the choices there are, once the days have stopped ──

const now = (s) => s.vars?.fan?.now;
const at = (s) => s.vars?.fan?.at;
const stopped = (why) => (s) => !!at(s) && now(s)?.stop?.why === why;
const over = (s) => !!at(s) && !now(s)?.stop;
const does = (f) => [(s, ctx, report) => { f(s, ctx, report); }];

const GO_ON = [
  { text: (s) => `再過${at(s) ? M.cardLong(s) : '一季'}。`, show: (s) => over(s) && mayStay(s, at(s)), out: { effects: does((s, ctx, r) => M.wants(s, ctx, r, 'on')) } },
  { text: '收攤，走人。', show: (s) => over(s) && mayStay(s, at(s)), out: { effects: does((s, ctx, r) => M.wants(s, ctx, r, 'leave')) } },
  // ten years: it is not you who says so
  { text: '第二天早上。', show: (s) => over(s) && !mayStay(s, at(s)), out: { effects: does((s, ctx, r) => M.wants(s, ctx, r, 'end')) } },
  // the system, three days before
  { text: '把圍裙解下來，去。', show: stopped('called'), out: { effects: does((s, ctx, r) => M.wants(s, ctx, r, 'leave', 'away')) } },
  { text: '手上的活還沒做完。', show: stopped('called'), out: { effects: does(M.resume), next: 'after' } },
  // somebody at the door; or nobody
  { text: '擦擦手，出去看看。', show: stopped('door'), out: { effects: does(M.goesOut) } },
  { text: '披衣坐起來。', show: stopped('night'), out: { effects: does(M.goesOut) } },
  { text: (s) => (now(s)?.stop?.id === 'sn_dawn' ? '聽他們說。' : '把門打開。'), show: stopped('dawn'), out: { effects: does(M.goesOut) } },
  // the night of the blood moon, over this very street
  { text: '進去，跟他們一起把門頂住。', show: stopped('dusk'), out: { effects: does(M.staysIn), next: 'after' } },
  { text: '把圍裙解下來，留在外頭。', show: stopped('dusk'), out: { text: told('{k}喊了你一聲。你沒有回頭。'), effects: does(M.goesToMeetIt) } },
  // 甲子七夕, at the ferry
  { text: SHOP.du.river.go, show: stopped('river'), out: { text: told(SHOP.du.river.out), effects: does(M.boatHauledOut) } },
  // what is not small
  { text: (s) => SHOP[at(s) || 'tofu'].peril.call, show: stopped('peril'), out: { effects: does((s, ctx) => { ctx.npcId = null; ctx.data = null; ctx.goto = `fan_${at(s)}_peril`; }) } },
];
const lives = does(M.live);

/** A card of so many days: something happens; what you do; what comes of it. */
function card(id, title, x, shop) {
  return {
    id,
    trigger: 'scheduled',
    title,
    steps: {
      start: {
        effects: does((s, ctx) => M.opens(s, ctx, id, x.tod)),
        text: (s, ctx) => {
          const w = wordsOf(s, ctx, shop);
          return join(turnWords(s, ctx, w), fill(x.text, w));
        },
        choices: x.choices.map(([what, , more], k) => ({
          text: (s, ctx) => {
            const t = fill(what, wordsOf(s, ctx, shop));
            return more?.m ? `${t.replace(/。$/, '')}（動一點靈力，這一${seasonsAt(s, shopOf(s, ctx)) < YEAR_SEASONS ? '季' : '年'}不算）` : t;
          },
          out: { effects: does((s, ctx) => M.takesUp(s, ctx, k, !!more?.m)), next: 'after' },
        })),
      },
      after: { effects: lives, text: (s, ctx) => after(s, ctx, x.choices[Math.min(ctx?.pick ?? 0, x.choices.length - 1)][1], shop), choices: GO_ON },
    },
  };
}

/** The one night in each shop. */
function peril(shop) {
  const P = SHOP[shop].peril;
  const ACT = '出手。（這一回，就不算數了）';
  const broke = { text: ACT, tag: 'safe', out: { next: 'broke' } };
  const story = (t) => (s, ctx) => after(s, { ...ctx, again: false }, t, shop);
  return {
    id: `fan_${shop}_peril`,
    trigger: 'scheduled',
    title: P.title,
    steps: {
      start: {
        effects: does((s) => { if (at(s)) s.tod = P.tod; }),
        text: told(P.text, shop),
        choices: [
          broke,
          ...P.ways.map(([what, check, came]) => ({
            text: told(what, shop),
            check,
            ok: { text: told(came, shop), effects: does((s, ctx, r) => { ctx.told = true; M.perilEnds(s, 'saved', r); }), next: 'after' },
            fail: { text: told(P.last[0], shop), next: 'last' },
          })),
        ],
      },
      last: { text: told(P.last[1], shop), choices: [broke, { text: told(P.no[0], shop), out: { next: 'lost' } }] },
      broke: { effects: does(M.breaks), text: told(P.act, shop), choices: [{ text: '把圍裙解下來。', out: {} }] },
      lost: { effects: [(s, ctx, r) => { M.perilEnds(s, 'lost', r); }, ...lives], text: story(P.no[1]), choices: GO_ON },
      after: { effects: lives, text: (s, ctx) => after(s, ctx, null, shop), choices: GO_ON },
    },
  };
}

const yearTitle = (shop) => (s, ctx) => `${STALLS[shop || shopOf(s, ctx)].name}・${M.yearWords(s)}`;

const SHOPS = Object.keys(STALLS).flatMap((shop) => [
  ...Object.keys(NAME).map((x) => card(`fan_${shop}_${x}`, `${STALLS[shop].name}・${NAME[x]}`, SHOP[shop][x], shop)),
  peril(shop),
  ...SHOP[shop].years.map((x, i) => card(`fan_${shop}_y${i + 1}`, yearTitle(shop), x, shop)),
  // ten years: they are the ones who say it
  {
    id: `fan_${shop}_end`,
    trigger: 'scheduled',
    title: STALLS[shop].name,
    steps: {
      start: {
        effects: does((s, ctx, r) => { ctx.n = s.vars?.fan?.n; M.leaves(s, ctx, r, 'end'); }),
        text: told(SHOP[shop].end, shop),
        choices: [{ text: SHOP[shop].bye || '走了。', out: {} }],
      },
    },
  },
]);

const COMMON = Object.entries(YEARS).map(([k, x]) => card(`fan_y_${k}`, yearTitle(), x));

// ── asked ──

/**
 * To be asked wherever one of the five is kept (events/town.js, heirs.js, ferry.js, market.js, onward.js: a function, and
 * nothing read here outside it — those files may be read before this one).
 */
export function askToStay(shop) {
  return { text: '「我想留下來。」', show: (s) => mayStay(s, shop), need: (s) => M.whyNot(s), out: { goto: 'fan_ask' } };
}

/** What they say to it: a stranger's answer; to one they know; to one they have heard of; after what you did there once. */
function answer(s, ctx) {
  const w = wordsOf(s, ctx);
  const T = w.words;
  const S = sumOf(s, w.shop);
  if (!S) {
    const first = !Object.keys(s.vars?.fan?.sum || {}).length;
    return join(fill(w.shop === 'du' && ferryTold(s) ? T.told : T.ask, w), first && [voice(s, RULES_SAYS), RULES]);
  }
  const k = keeper(s, w.shop);
  const long = w.away;
  // (蘇清瑤 has not forgotten you, however long it was; only her 阿順 is another)
  if (k.key === 'su') return join(fill(S.who && S.who !== 'su' ? T.ask : S.peril === 'broke' && !S.hushed ? T.broke : T.same, w), long && fill(T.cast, w));
  if (S.who && S.who !== k.key) {
    if (w.shop === 'cha') return join(fill(T.later, w), fill(T.cast, w));
    // (the smith's boy has the hammer now)
    if (w.shop === 'tie' && Number(k.key.slice(4)) - Number(S.who.slice(4)) === 1) return fill(T.next, w);
    return join(fill(T.later, w), long && fill(T.cast || '', w));
  }
  if (long) return join(fill(w.shop === 'du' || w.shop === 'cha' ? T.later : T.same, w), fill(T.cast || '', w));
  return fill(S.peril === 'broke' && !S.hushed ? T.broke : T.same, w);
}

const ASK = {
  id: 'fan_ask',
  trigger: 'scheduled',
  title: (s, ctx) => STALLS[shopOf(s, ctx)].name,
  steps: {
    start: {
      effects: does((s, ctx) => { ctx.shop = shopOf(s, ctx); }),
      text: answer,
      choices: [
        {
          text: (s, ctx) => SHOP[shopOf(s, ctx)].yes,
          need: (s) => M.whyNot(s),
          out: {
            effects: does((s, ctx, report) => {
              M.begin(s, ctx.shop, report);
              ctx.npcId = null;
              ctx.data = null;
              if (!s.dead) ctx.goto = M.nextCard(s);
            }),
          },
        },
        { text: '再想想。', out: {} },
      ],
    },
  },
};

/** The stall, the teahouse, the fire: with nothing else to see to there, somebody to ask. (A hair's weight: whatever else there is comes first.) */
const door = (shop, poi, hours) => {
  const D = SHOP[shop].door;
  return {
    id: `fan_door_${shop}`,
    trigger: 'explore',
    poi,
    nodes: [STALLS[shop].region],
    weight: 1e-6,
    cond: (s) => mayStay(s, shop) && (s.tod ?? 12) >= hours[0] && (s.tod ?? 12) < hours[1],
    title: STALLS[shop].name,
    text: told(D.text, shop),
    choices: [
      { text: D.do[0], need: D.ls ? needs(D.ls) : undefined, out: { text: told(D.do[1], shop), effects: D.ls ? [['ls', -D.ls]] : [] } },
      askToStay(shop),
      { text: '走了。', out: {} },
    ],
  };
};

// ── the rest of it ──

/** Back from whoever it was; or the card you were at was lost. */
const ON = {
  id: 'fan_on',
  trigger: 'scheduled',
  title: (s, ctx) => STALLS[shopOf(s, ctx)].name,
  steps: {
    start: {
      text: (s, ctx) => {
        const w = wordsOf(s, ctx);
        // (whoever was at the counter this morning is not there any more)
        return keeper(s, w.shop).key === (s.vars?.fan?.who?.key ?? keeper(s, w.shop).key) ? fill(BACK_TO_WORK, w) : STILL_THERE;
      },
      choices: [
        { text: '接著幹活。', out: { next: 'after' } },
        { text: '收攤，走人。', out: { effects: does((s, ctx, r) => M.wants(s, ctx, r, 'leave')) } },
      ],
    },
    after: { effects: lives, text: (s, ctx) => after(s, ctx, null), choices: GO_ON },
  },
};

/** Nothing new: a season that has been, a year like the last. */
const STILL = {
  id: 'fan_quiet',
  trigger: 'scheduled',
  title: (s, ctx) => (seasonsAt(s, shopOf(s, ctx)) < YEAR_SEASONS ? STALLS[shopOf(s, ctx)].name : yearTitle()(s, ctx)),
  steps: {
    start: {
      effects: does((s, ctx) => M.opens(s, ctx, 'fan_quiet', 8)),
      text: (s, ctx) => {
        const w = wordsOf(s, ctx);
        const list = seasonsAt(s, w.shop) < YEAR_SEASONS ? QUIET_AGAIN.season : QUIET_AGAIN.year;
        return join(turnWords(s, ctx, w), fill(list[Math.floor(s.day / SEASON_DAYS) % list.length], w));
      },
      choices: [{ text: '接著幹活。', out: { effects: does((s, ctx) => M.takesUp(s, ctx, 0)), next: 'after' } }],
    },
    after: { effects: lives, text: (s, ctx) => after(s, ctx, QUIET[Math.abs(hashStr(`${shopOf(s, ctx)}|${s.vars?.fan?.now?.from ?? s.day}`)) % QUIET.length]), choices: GO_ON },
  },
};

const LEAVE = {
  id: 'fan_leave',
  trigger: 'scheduled',
  title: (s, ctx) => (ctx?.how === 'away' || s.vars?.fan?.how === 'away' ? '告假' : '收攤'),
  steps: {
    start: {
      effects: does((s, ctx, r) => M.leaves(s, ctx, r)),
      text: (s, ctx) => {
        const w = wordsOf(s, ctx);
        const T = w.words;
        return join(turnWords(s, ctx, w), fill(ctx?.how === 'away' ? T.away : ctx?.n === 0 ? FEW[w.shop] : T.leave, w));
      },
      choices: [{ text: '走了。', out: {} }],
    },
  },
};

const RENJIAN = {
  id: 'fan_wu',
  trigger: 'scheduled',
  title: (s, ctx) => `人間・${WU[Math.min(s.vars?.fan?.at ? s.vars.fan.wu.length : ctx?.nth ?? 0, WU.length - 1)].title}`,
  steps: {
    start: {
      effects: does(M.wakes),
      text: (s, ctx) => {
        const n = ctx?.nth ?? 0;
        return join(fill(WU[n].text, wordsOf(s, ctx)), voice(s, WU_SAYS[n]));
      },
      choices: [{ text: '起來。', out: { effects: does(M.afterWaking) } }],
    },
  },
};

export default [
  ASK, ON, STILL, LEAVE, RENJIAN,
  door('tofu', 'tofu_stall', [5, 20]), door('cha', 'teahouse_market', [7, 23]), door('tie', 'smithy_forge', [6, 20]),
  ...SHOPS, ...COMMON,
];
