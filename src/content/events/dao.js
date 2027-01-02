// (3.1) 悟道's cards (docs/3.1重抄做法.md 六), made out of the words of content/dao.js: one for each thing to look at again —
// some come up where it stands, others are asked for among what there is to do there (lookAgain) — and the three that ask
// what it all comes to: that it can be done; that this is it; that it is something else now. The rules: world/dao.js.

import { goneAs, livesOf } from '../../world/lives.js';
import { atWork } from '../../world/fan.js';
import { ferryTold } from '../../world/ferryman.js';
import { ta } from '../../world/heirs.js';
import { yanAtBoard } from '../../world/yanjiu.js';
import { SPOTS, WAYS, asks, daoOf, gain, lastThree, leaning, leaveIt, leftToSee, looked, mayLook, mayNow, settle, told } from '../../world/dao.js';
import { grOf } from './lives.js';
import { DAYS, DONE, DONE_SAYS, FIRST, LOOKS, SAME_AS_HIS, TURN, WAY_WORDS } from '../dao.js';

const flag = (s, k) => !!s.flags?.[k];
const awake = (s) => !!s.sys?.bound && flag(s, 'sys_awakened');
const join = (...parts) => parts.flat().filter(Boolean).join('\n\n');
const does = (f) => [(s, ctx, report) => { f(s, ctx, report); }];

// ── the words, filled in ──

/** What they hang on (content/dao.js): who there is to ask, whose stone it is, what you carry of theirs. */
function wordsOf(s, ctx, spot) {
  const sun = s.npcs?.sun_zg;
  const w = {
    awake: awake(s), night: s.tod >= 19.5 || s.tod < 5, realm: s.player.realm,
    sunGone: !!goneAs(s, 'sun_zg'), sunTorn: !!sun?.nightTorn,
    sheath: flag(s, 'bq_sheath'), yan: yanAtBoard(s), torn: !!s.npcs?.wang_er?.nightTorn, told: ferryTold(s),
  };
  if (spot === 'sun') {
    const n = sun?.alive ? sun : s.npcs?.h_chun || sun;
    Object.assign(w, { sun: !!sun?.alive, k: n?.name, ta: ta(n) });
  }
  if (spot === 'farewell') {
    const n = s.npcs[grOf(ctx)];
    // (a persimmon does not keep)
    const keep = n.id === 'a_tu' ? null : livesOf(s).keep?.[n.id];
    Object.assign(w, { name: n.name, ta: ta(n), keep: keep ? keep.replace(/^一/, '那') : null });
  }
  return w;
}
const fill = (t, w) =>
  String((typeof t === 'function' ? t(w) : t) ?? '')
    .replaceAll('／', '\n\n')
    .replace(/\{(\w+)\}/g, (_, k) => w[k] ?? '');
/** What the system makes of it: 「叮」, or 玄微, once he remembers who he is; or nobody does. */
const voice = (s, says, w) => (!says || !s.sys?.bound ? '' : fill(says[awake(s) ? 1 : 0], w));
/** A text of the tables, as the engine takes it. */
const said = (t, spot) => (s, ctx) => fill(t, wordsOf(s, ctx, spot));

// ── a thing to look at again ──

/** What is kept under it: every grave is one of its own. */
const keyOf = (spot, ctx) => (spot === 'farewell' ? `gr_${grOf(ctx)}` : spot);
/** What it is called in the book of your life. */
const inTheLog = (s, ctx, spot, line) => (spot === 'farewell' ? `在${s.npcs[grOf(ctx)].name}旁邊坐了一會兒：${line}` : `又看了一次${SPOTS[spot].name}：${line}`);
/** What goes out with it, ten years on: a star put back. */
const COSTS = { palace: (s) => (s.player.ls >= 1 ? [['ls', -1]] : []) };

function taken(spot, n, again) {
  const L = LOOKS[spot];
  const time = L.hours ? ['hours', L.hours[n]] : ['days', again ? 1 : (L.days || DAYS)[n]];
  return (s, ctx) => {
    const line = fill(L.line, wordsOf(s, ctx, spot));
    const key = keyOf(spot, ctx);
    return [
      time, ...(again ? COSTS[spot]?.(s) || [] : []),
      ['insight', again ? 1 : 3], ['mind', again ? 1 : 2], ['sysexp', again ? 10 : 40],
      ['chip', `悟・${WAYS[SPOTS[spot].way]}：${line}`, 'good'], ['log', inTheLog(s, ctx, spot, line)],
      (x, c) => gain(x, c, spot, key, line),
    ];
  };
}

function card(spot) {
  const L = LOOKS[spot];
  const P = SPOTS[spot];
  const own = P.poi && !P.asked;
  const first = (f) => (s, ctx) => !ctx.again && (!f || f(wordsOf(s, ctx, spot)));
  return {
    id: `dao_${spot}`,
    ...(own ? { trigger: 'explore', poi: P.poi, nodes: [P.region], priority: 4, cond: (s) => mayNow(s, spot) } : { trigger: 'scheduled' }),
    title: said(L.title, spot),
    steps: {
      start: {
        effects: does((s, ctx) => { ctx.again = (looked(s, keyOf(spot, ctx))?.n || 0) > 0; }),
        text: (s, ctx) => fill(ctx.again ? L.again[0] : L.text, wordsOf(s, ctx, spot)),
        choices: [
          ...L.ways.map(([text, right, show]) => ({
            text: said(text, spot),
            show: first(show),
            out: {
              before: true,
              text: (s, ctx) => {
                const w = wordsOf(s, ctx, spot);
                return join(right === true ? '' : fill(right, w), fill(L.got, w), voice(s, L.says, w));
              },
              effects: taken(spot, right === true ? 0 : 1, false),
            },
          })),
          { text: said(L.again[1], spot), show: (s, ctx) => !!ctx.again, out: { before: true, text: said(L.again[2], spot), effects: taken(spot, 0, true) } },
          ...(own ? [{ text: '看看別的。', other: true, out: {} }] : []),
          { text: L.off || '走開。', out: {} },
        ],
      },
    },
  };
}

/**
 * The same, asked for: a choice among the rest of what there is to do there (葉孤寒, 不鞘, 葛雲蘅, 回春堂, the piers, the star
 * platform, the empty pit, a grave). after: not while that other one is still to be had here (the card is long enough).
 */
export function lookAgain(spot, after = null) {
  return {
    text: (s, ctx) => fill(LOOKS[spot].ask, wordsOf(s, ctx, spot)),
    show: (s, ctx) => mayNow(s, spot, keyOf(spot, ctx)) && !(after && mayLook(s, after)),
    out: { goto: `dao_${spot}` },
  };
}

// ── what it comes to ── (none of it in an apron: that is a life of its own, world/mortal.js)

/** The three lines, one under the other. */
const threeLines = (s) => lastThree(s).map((x) => x.line).join('／');
/** Which it may be: the one most of them are of; or any of the three. */
const waysNow = (s) => {
  const L = leaning(s);
  return !L ? [] : L.way ? [L.way] : L.ways;
};
/** It is yours from now on. */
function becomes(way, more) {
  const X = WAYS[way];
  return [(s) => settle(s, way), ...more, ['chip', `悟道：${X}`, 'good'], ['log', `悟道：${X}`]];
}

const SPOKEN = {
  id: 'dao_first',
  trigger: 'scheduled',
  cond: (s) => s.player.realm >= 4 && s.vars.dao?.told == null && !atWork(s),
  title: FIRST.title,
  text: (s) => fill(FIRST.text[!s.sys?.bound ? 2 : awake(s) ? 1 : 0], { spot: SPOTS[leftToSee(s)[0]]?.name || FIRST.nowhere }),
  // (what came to you in an apron counts: there may be three of them already)
  choices: [{ text: FIRST.ok, out: { effects: does((s, ctx) => { told(s); ctx.goto = asks(s) || undefined; }) } }],
};

const THIS = {
  id: 'dao_done',
  trigger: 'scheduled',
  cond: (s) => asks(s) === 'dao_done' && !atWork(s),
  title: DONE.title,
  text: (s) => {
    const L = leaning(s);
    return fill(DONE.text, { lines: threeLines(s), all: !!L?.all, most: !!L?.way });
  },
  choices: [
    ...[0, 1, 2].map((k) => ({
      text: (s) => `是${WAYS[waysNow(s)[k]]}。`,
      show: (s) => !!waysNow(s)[k],
      out: {
        before: true,
        text: (s) => {
          const way = waysNow(s)[k];
          return join(fill(WAY_WORDS[way], {}), voice(s, way === 'xing' ? [DONE_SAYS[0], SAME_AS_HIS] : DONE_SAYS, {}));
        },
        effects: (s) => becomes(waysNow(s)[k], [['insight', 2], ['mind', 5], ['sysexp', 60]]),
      },
    })),
    { text: DONE.not, out: { effects: does(leaveIt) } },
  ],
};

const OTHER = {
  id: 'dao_turn',
  trigger: 'scheduled',
  cond: (s) => asks(s) === 'dao_turn' && !atWork(s),
  title: TURN.title,
  text: (s) => fill(TURN.text, { lines: threeLines(s), old: WAYS[daoOf(s)] }),
  choices: [
    {
      text: (s) => `是${WAYS[waysNow(s)[0]]}。`,
      out: {
        before: true,
        text: (s) => join(fill(TURN.changed, { words: fill(WAY_WORDS[waysNow(s)[0]], {}) })),
        effects: (s) => becomes(waysNow(s)[0], [['insight', 1], ['mind', 3], ['sysexp', 20]]),
      },
    },
    { text: (s) => `還是${WAYS[daoOf(s)]}。`, out: { before: true, text: fill(TURN.kept, {}), effects: [...does(leaveIt), ['mind', 1]] } },
  ],
};

export default [...Object.keys(LOOKS).map(card), SPOKEN, THIS, OTHER];
