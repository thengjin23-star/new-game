// (3.1) Sitting down with whoever came after (docs/3.1重抄做法.md 二; the words: content/heirs.js): one card to a place, the
// same for each of the three who keep it in turn — what they are at, whatever the one before them still had for you, one
// question worth asking, a day's work beside them. The fourth is the first over again, and speaks the first one's own
// words, out of the first one's own card. And from 三一一二 on, once in a long while, a sentence of the first of them in
// the mouth of somebody who never heard it.

import { variant } from '../helpers.js';
import { DAYS_PER_YEAR, dayAt } from '../../core/calendar.js';
import { hashStr, rand } from '../../core/rng.js';
import { HEIRS, LINE, kinOf, sameAgain } from '../../world/heirs.js';
import { goneAs, livesOf } from '../../world/lives.js';
import { NAMED } from '../../world/npcs.js';
import { ECHO, ECHO_LET, ECHO_OF, ECHO_TOLD, HEARD, HEARD_OF, LAMP, SAID, SAID_OF, TALK, TOLD } from '../heirs.js';
import town from './town.js';
import temple from './temple.js';
import nanling from './nanling.js';
import ximo from './ximo.js';
import beiyuan from './beiyuan.js';
import zhongzhou from './zhongzhou.js';
import wuhai from './wuhai.js';
import guixuPlaces from './guixu_places.js';
import { askToStay } from './fan.js';
import { lookAgain } from './dao.js';

/**
 * Whose card each of these takes over, and which of its choices is the day's work: the fourth says it all again. (The
 * places are written out here, and nothing is asked of another table until a card is on the screen: the files are still
 * loading one another.)
 */
const VISITS = {
  h_ming: ['bm_bingsou', '陪他釣一天魚。'],
  h_bao: ['ht_master', '幫堡裡鏟一天雪。'],
  h_lang: ['bl_alan', '跟她去冰原上打一天獵。'],
  h_sui: ['xm_laoqin', '陪他坐一會兒。'],
  h_bei: ['xm_songfuzi', '幫他抄一天碑。'],
  h_deng: ['xm_liaokong', '陪他唸一會兒經。'],
  h_yi: ['xm_yueniang', '喝碗茶，歇歇腳。'],
  h_tuo: ['xm_kang', '幫駝隊卸一天貨。'],
  h_zhai: ['zhai_elder', '陪他坐一會兒。'],
  h_lie: ['zhai_shan', '跟阿山進山打獵。'],
  h_gu: ['zhai_luo', '幫她搗一天藥。'],
  h_ling: ['pass_han', '分他一口乾糧。'],
  h_chun: ['town_pharmacy', '幫忙曬藥，換點工錢。'],
  a_tu: [],
  h_guan: ['temple_lesson', '陪他下一盤棋。'],
  h_sg: ['shangguan_talk', '喝一杯茶。'],
  h_xie: ['xie_talk'],
  h_mao: ['shigu_talk', '「有活嗎？」'],
  h_ta: ['dengsou_talk', '陪他看一會兒燈。'],
};
/** Those of the first one's choices that no mark tells apart: by their words. */
const BY_TEXT = { sell: '把身上的凝氣草都賣給他。', han_pack_returned: '把包袱還給他。' };

const say = (x, s, n, ctx) => (typeof x === 'function' ? x(s, n, ctx) : x);
const join = (...parts) => parts.filter(Boolean).join('\n\n');
/** Which of the three (0, 1, 2; the fourth: 3). */
const nth = (n) => (n.gen - 1) % LINE;
/** One of a list, always the same one for the same somebody. */
const oneOf = (list, key) => list[Math.abs(hashStr(key)) % list.length];
/** One for each of them, or one for all. */
const each = (x, n) => (Array.isArray(x) ? x[Math.min(nth(n), x.length - 1)] : x);

// ── the first of them, for the fourth ──

let cards = null;
const original = (id) => {
  cards ||= Object.fromEntries([town, temple, nanling, ximo, beiyuan, zhongzhou, wuhai, guixuPlaces].flat().map((e) => [e.id, e]));
  return cards[VISITS[id][0]];
};
/** The first of them as they were the day you met, in a world where nothing had happened yet. */
function then(s, id) {
  const of = HEIRS[id].of;
  const n = { ...s.npcs[of], alive: true, met: false, favor: 0 };
  const as = { ...s, day: 7 + (s.day % 350), flags: {}, seen: {}, vars: { ...s.vars, kills: {} }, npcs: { ...s.npcs, [of]: n } };
  return [as, { npcId: of, npc: n }];
}
const firstWords = (s, id) => {
  const ev = original(id);
  return typeof ev.text === 'function' ? ev.text(...then(s, id)) : ev.text;
};
/** That choice of the first one's: the j-th that leaves this mark, or the one of these words. */
function choiceOf(id, key, j = 0) {
  const all = original(id)?.choices || [];
  if (BY_TEXT[key]) return asThen(all.find((c) => c.text === BY_TEXT[key]));
  return asThen(all.filter((c) => Array.isArray(c.out?.effects) && c.out.effects.some((e) => Array.isArray(e) && e[0] === 'flag' && e[1] === key))[j]);
}
/** That choice, asked and answered in the first year of all: 四十年前 is 四十年前 to the fourth, whatever the year. */
function asThen(c) {
  if (!c) return null;
  const at = (t) => (typeof t === 'function' ? (s, ...rest) => t({ ...s, day: 7 + (s.day % 350) }, ...rest) : t);
  return { ...c, text: at(c.text), out: c.out && { ...c.out, text: at(c.out.text) } };
}
const outOf = (c, s, n, ctx) => {
  const t = c?.out?.text;
  return typeof t === 'function' ? t(s, { ...ctx, npcId: n.id, npc: n }) : t;
};

// ── who you have sat down with, and what you have told them ──

const satWith = (s, id) => s.vars.lives?.sat?.[id] || [];
const toldTo = (s, n) => !!s.vars.lives?.said?.[n.id]?.includes(n.gen);
const tell = (s, n) => { const x = ((livesOf(s).said ||= {})[n.id] ||= []); if (!x.includes(n.gen)) x.push(n.gen); };
/** Did you know the one this one is over again? */
const metBefore = (s, n) => (n.gen > LINE ? satWith(s, n.id).includes(n.gen - LINE) : sameAgain(n) && !!s.npcs[HEIRS[n.id].of]?.met);
/** The one they have it from: their name (null: nobody left it to them), whether that one knew you well, and how you parted. */
function before(s, n) {
  if (n.empty) return null;
  if (n.gen > 1) {
    const p = (s.vars.lives?.past || []).find((x) => x.id === n.id && x.gen === n.gen - 1);
    return { name: kinOf(n.id, n.gen - 1).name, well: !!p };
  }
  const id = n.id === 'h_guan' && s.npcs.a_tu ? 'a_tu' : HEIRS[n.id].of;
  const g = goneAs(s, id);
  return { name: s.npcs[id]?.name || NAMED[id]?.name, well: !!g?.well, how: g?.how };
}

// ── the card ──

/** Going up to them: the first time with this one? (kept with the lives, so a place's next face starts afresh) */
const arrive = (who, gen) => (s, ctx) => {
  const x = ((livesOf(s).sat ||= {})[who] ||= []);
  const g = gen(s);
  ctx.first = !x.includes(g);
  if (ctx.first) x.push(g);
};

function opening(id, s, ctx) {
  const n = s.npcs[id];
  const T = TALK[id];
  if (sameAgain(n)) return toldTo(s, n) ? variant(s, TOLD)(s, n, T.echo) : firstWords(s, id);
  if (!ctx.first) return say(variant(s, each(T.again, n)), s, n);
  const from = before(s, n);
  if (T.knows && n.gen === 1 && (from?.how === 'with' || from?.how === 'bye')) return say(T.knows, s, n, from.how);
  return join(say(each(T.first, n), s, n), from?.well && id !== 'a_tu' ? heardOf(s, n, from.name) : null);
}
/** (the last of these is for somebody who grew up there) */
function heardOf(s, n, name) {
  const own = HEARD_OF[n.id + (nth(n) + 1)];
  if (own) return own(s, n, name);
  return oneOf(n.gen > 1 ? HEARD : HEARD.slice(0, -1), n.id + n.gen)(s, n, name);
}

const remember = (id, i) => (s) => {
  const did = (s.npcs[id].did ||= []);
  if (!did.includes(i)) did.push(i);
};

/** What the one before them still had for you. who: whose card it is, if not theirs whose words these are (林塵, at the lamp). */
function owedChoices(id, who = id) {
  const owed = TALK[id].owed;
  return owed.map((o, i) => {
    const j = owed.slice(0, i).filter((x) => x.key === o.key).length;
    // the fourth: their own words for it, or the first one's
    const again = (s) => {
      const n = s.npcs[who];
      if (!n.heir || !sameAgain(n)) return null;
      const own = TALK[id].same?.owed?.[o.key];
      return (Array.isArray(own) ? own[j] : own) || choiceOf(id, o.key, j);
    };
    return {
      text: (s) => {
        const n = s.npcs[who];
        const a = again(s);
        return a ? say(a.text, s, n) : say(each(o.text, n), s, n);
      },
      show: (s) => o.show(s, s.npcs[who]) && !(sameShown(s, who) && TALK[id].same.for === o.key),
      need: o.need ? (s) => o.need(s, s.npcs[who]) : undefined,
      out: {
        before: true,
        text: (s, ctx) => {
          const n = s.npcs[who];
          const a = again(s);
          return a ? (a.out?.text != null ? outOf(a, s, n, ctx) : say(a.out, s, n)) : say(each(o.out, n), s, n);
        },
        effects: (s) => {
          const n = s.npcs[who];
          // (settled with them, and not with the one it was about: content/stories.js)
          const more = [(x) => { (livesOf(x).late ||= {})[o.key] = x.day; }];
          if (o.past && n.heir) more.push(remember(who, i));
          if (again(s)?.told) more.push((x) => tell(x, x.npcs[who]));
          return [...say(o.effects, s, n), ...more];
        },
      },
    };
  });
}

/** The fourth, and you knew the first (or an earlier fourth), and have not said so yet. */
function sameShown(s, id) {
  const n = s.npcs[id];
  return !!n.heir && sameAgain(n) && metBefore(s, n) && !toldTo(s, n);
}

function choicesOf(id) {
  const T = TALK[id];
  return [
    ...owedChoices(id),
    // the fourth: that you have been here before
    {
      text: (s) => say(T.same.ask, s, s.npcs[id]),
      show: (s) => !!T.same && sameShown(s, id),
      out: {
        before: true,
        text: (s) => say(T.same.out, s, s.npcs[id]),
        effects: (s) => {
          const n = s.npcs[id];
          const o = T.owed.find((x) => x.key === T.same.for);
          return [
            (x) => tell(x, x.npcs[id]),
            ...(o?.show(s, n) ? say(o.effects, s, n) : []),
            ['mind', 2], ['insight', 1], ['sysexp', 15],
            ['log', `${n.title}${n.name}，跟很久以前的那一個，名字一樣，說的話也一樣`],
          ];
        },
      },
    },
    // the fifth, the sixth, the seventh: so has this one
    {
      text: '「你說過這句話。」',
      show: (s) => { const n = s.npcs[id]; return !sameAgain(n) && metBefore(s, n) && !toldTo(s, n); },
      out: {
        before: true,
        text: (s) => {
          const n = s.npcs[id];
          return (SAID_OF[id + (nth(n) + 1)] || oneOf(SAID, id + n.gen))(s, n);
        },
        effects: [(s) => tell(s, s.npcs[id]), ['mind', 1], ['sysexp', 5]],
      },
    },
    {
      text: (s) => say(each(T.ask, s.npcs[id])[0], s, s.npcs[id]),
      show: (s) => { const n = s.npcs[id]; return !sameAgain(n) && !n.asked; },
      out: {
        before: true,
        text: (s) => say(each(T.ask, s.npcs[id])[1], s, s.npcs[id]),
        effects: [(s) => { s.npcs[id].asked = true; }, ['favor', 'npc', 4], ['mind', 1], ['sysexp', 4]],
      },
    },
    workOf(id),
    ...(id === 'h_chun' ? [askToStay('yao'), lookAgain('sun')] : []),
    { text: '告辭。', out: {} },
  ];
}

/** A day (or an hour) beside them. */
function workOf(id) {
  const W = TALK[id].work;
  const first = () => (VISITS[id][1] ? asThen(original(id)?.choices.find((c) => c.text === VISITS[id][1])) : null);
  return {
    text: (s) => (sameAgain(s.npcs[id]) && first() ? say(first().text, s, s.npcs[id]) : W.text),
    show: W.show,
    out: {
      before: true,
      text: (s, ctx) => {
        const n = s.npcs[id];
        if (sameAgain(n)) return outOf(first(), s, n, ctx) || say(TALK[id].same.work, s, n);
        return say(each(W.out, n), s, n, ctx);
      },
      effects: (s, ctx) => {
        if (W.ore) ctx.ore = rand(s) < 0.25;
        return say(W.effects, s, s.npcs[id], ctx);
      },
    },
  };
}

/** (made when first looked at: the words are in another file, which may still be on its way in) */
const later = (ev, make) => {
  let made = null;
  return Object.defineProperty(ev, 'choices', { enumerable: true, get: () => (made ||= make()) });
};

const hub = (id) =>
  later(
    {
      id: `hv_${id}`,
      trigger: 'visit',
      npc: id,
      title: '{npc}',
      effects: [arrive(id, (s) => s.npcs[id].gen), ['meet', id]],
      text: (s, ctx) => opening(id, s, ctx),
    },
    () => choicesOf(id),
  );

/** 林塵, at the lamp (the ring thrown in the river, as 燈叟's was): what 燈叟 left is with him. */
const lamp = later(
  {
    id: 'hv_lamp',
    trigger: 'visit',
    npc: 'lin_chen',
    priority: 4,
    cond: (s) => s.npcs.lin_chen?.of === 'deng_sou',
    title: '{npc}',
    effects: [arrive('lin_chen', () => 1)],
    text: (s, ctx) => (ctx.first ? LAMP.first : variant(s, LAMP.again)),
  },
  () => [
    ...owedChoices('h_ta', 'lin_chen'),
    {
      text: LAMP.ask[0],
      show: (s) => !s.npcs.lin_chen.asked,
      out: { text: LAMP.ask[1], effects: [(s) => { s.npcs.lin_chen.asked = true; }, ['favor', 'npc', 4], ['mind', 2], ['sysexp', 8]] },
    },
    { text: LAMP.work.text, out: { text: LAMP.work.out[0], effects: LAMP.work.effects } },
    { text: '告辭。', out: {} },
  ],
);

// ── the echo ──

/** From the spring of 三一一二 on (the year it all begins again), at most four of them, three years apart. */
const ECHO_FROM = dayAt(100, 2, 1);
const ECHO_GAP = 3 * DAYS_PER_YEAR;

const echo = (id) => ({
  id: `hv_echo_${id}`,
  trigger: 'visit',
  npc: id,
  priority: 5,
  once: true,
  cond: (s) => {
    const n = s.npcs[id];
    if (s.day < ECHO_FROM || !n?.heir || n.gen < 2 || sameAgain(n) || !satWith(s, id).includes(n.gen)) return false;
    const heard = s.vars.lives.echo || [];
    return heard.length < 4 && (!heard.length || s.day - heard[heard.length - 1] >= ECHO_GAP);
  },
  title: '{npc}',
  effects: [(s) => { (livesOf(s).echo ||= []).push(s.day); }],
  text: (s) => {
    const n = s.npcs[id];
    return (ECHO_OF[id + (nth(n) + 1)] || oneOf(ECHO, id))(s, n, TALK[id].echo);
  },
  choices: [
    {
      text: '照樣說給對方聽。',
      out: {
        text: (s) => variant(s, ECHO_TOLD)(s, s.npcs[id]),
        effects: [['insight', 1], ['mind', 1], ['sysexp', 10]],
      },
    },
    { text: '「沒什麼。」', out: { text: (s) => ECHO_LET(s, s.npcs[id]), effects: [['mind', -1], ['sysexp', 10]] } },
  ],
});

const PLACES = Object.keys(VISITS);

export default [...PLACES.map(hub), lamp, ...PLACES.filter((id) => id !== 'a_tu').map(echo)];
