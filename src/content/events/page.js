// (2.1 命中注定, docs/2.1命中注定做法.md 一) Your page, a line at a time (world/page.js): the night the hand writes
// another line onto it (ashore — on the sea the ink will not hold), and a line's day come. Each line has, or will
// have, its own event for its day (2.1 R2–R3: world/page.js DUE_EVENT); this plain one stands in for any that has
// none yet: the line, and whether you go along with it.
import { night } from '../helpers.js';
import { fmtDate } from '../../core/calendar.js';
import { randInt } from '../../core/rng.js';
import { power } from '../../core/cultivation.js';
import { NODES } from '../../world/map.js';
import { atSea, writeNext, lineOf, STROKES, BROKEN_WORDS, lineDue, settle, bringForward } from '../../world/page.js';
import { makeRival, rivalOf, rivalPower, meetRival } from '../../world/rival.js';

/** What the system can read of a line just written: nothing below 五級; its words from 五級; from 七級 its day and what it costs. */
function readLine(s, L) {
  const lv = s.sys?.lv || 0;
  if (lv < 5) return '叮——偵測到命簿異動：與宿主有關。本系統……看不清。';
  if (L.how === 'broken') return `叮——命簿殘影：宿主那一頁，多了一行：「${BROKEN_WORDS}」\n\n寫到這裡，就沒有了。`;
  const S = STROKES[L.id];
  const said = `叮——命簿殘影：宿主那一頁，多了一行：「${S.words}」`;
  if (lv < 7) return said;
  return `${said}\n\n日子：${fmtDate(L.due)}前後。照著走：${S.gives}，墨 +${S.ink}。不照著走，或那幾天待在海上，墨寫不住。`;
}

export default [
  // ── the hand writes another line ──
  {
    id: 'pg_write',
    trigger: 'scheduled',
    // (at night, ashore: on the sea the ink will not hold, and it waits)
    cond: (s) => !atSea(s) && night(s),
    title: '你那一頁',
    steps: {
      start: {
        // (what was written this time, for the words below: nothing, if every line was written already)
        effects: [(x, c) => { c.data = { ...(c.data || {}), wrote: writeNext(x)?.id || null }; }],
        text: (s, ctx) => {
          const L = ctx.data?.wrote ? lineOf(s, ctx.data.wrote) : null;
          if (!L) return '夜裡，你手心那一點墨，熱了一下，又涼了。';
          const broken = L.how === 'broken';
          return [
            '夜裡，你手心那一點墨，又熱了起來。',
            `你夢見那本書。書頁翻到你那一頁，那隻只有四根指頭的手，又寫了一行。${broken ? '寫到一半，筆停了。它在硯台裡蘸了又蘸，蘸不出墨來。' : ''}`,
            readLine(s, L),
          ].filter(Boolean).join('\n\n');
        },
        choices: [{ text: '看著手心。', out: {} }],
      },
    },
  },

  // ── a line's day (the plain one, for a line with no event of its own yet) ──
  {
    id: 'pg_due',
    trigger: 'scheduled',
    cond: (s) => !atSea(s),
    title: '命中注定',
    text: (s, ctx) => {
      const id = ctx.data?.line;
      if (!lineDue(s, id)) return '你覺得好像有什麼事該發生，又沒有發生。';
      return [
        '命簿上那一行的日子，到了。',
        `「${STROKES[id].words}」`,
        (s.sys?.lv || 0) >= 5 ? '叮——命簿殘影：宿主那一頁的那一行，正在成真。' : '你手心那一點墨，燙得像一塊炭。',
      ].join('\n\n');
    },
    choices: [
      {
        text: '照著走。',
        show: (s, ctx) => lineDue(s, ctx.data?.line),
        out: { text: '你點了點頭。手心那一點墨，涼了下去，像是滲進了肉裡。', effects: [(x, c) => { settle(x, c.data.line, 'follow'); }] },
      },
      {
        text: '不照著走。',
        show: (s, ctx) => lineDue(s, ctx.data?.line),
        out: { text: '你搖了搖頭。手心那一點墨，燙了很久，才慢慢涼下來。', effects: [(x, c) => { settle(x, c.data.line, 'refuse'); }] },
      },
      { text: '……', show: (s, ctx) => !lineDue(s, ctx.data?.line), out: {} },
    ],
  },

  // ── the first line: 「得一部地品功法。」 — a dying old cultivator falls at your feet, wherever you are ──
  {
    id: 'pg_manual',
    trigger: 'scheduled',
    cond: (s) => !atSea(s),
    title: '命中注定',
    steps: {
      start: {
        text: (s) =>
          lineDue(s, 'manual')
            ? [
                `你在${here(s)}歇腳的時候，一個老修士踉踉蹌蹌地走過來，一身是血，倒在你腳邊。`,
                '他抓住你的袖子，喘著氣：「……命簿上說，我今天死在這裡。死之前，要把這本書，交給一個人。」',
                '他從懷裡摸出一卷書。封皮上三個字：潮生訣。',
                '「我等了三十年。」他看著你，「原來是你。」',
                (s.sys?.lv || 0) >= 5 ? '叮——偵測到地品功法。……本系統提醒宿主：這是命簿上，宿主那一頁的那一行。' : '你手心那一點墨，燙了起來。',
              ].join('\n\n')
            : '你覺得好像有什麼事該發生，又沒有發生。',
        choices: [
          { text: '先替他療傷。', show: (s) => lineDue(s, 'manual'), out: { text: '你蹲下來，把他扶了起來。', next: 'heal' } },
          ...manualChoices(),
          { text: '……', show: (s) => !lineDue(s, 'manual'), out: {} },
        ],
      },
      heal: {
        text: '你扶起他，渡了一口真元過去。他的傷口不流血了，臉色卻一點一點灰下去——像是有什麼東西，從他身上一行一行地被擦掉。\n\n「沒用的。」他笑了一下，「命簿上寫了。」\n\n他把那卷書，又往你手裡推了推。',
        choices: manualChoices(),
      },
    },
  },

  // ── the fifth line: 「宿敵。」 — the 天驕 the book wrote for you, the first time he comes; and each time after ──
  rivalEvent('pg_rival', true),
  rivalEvent('pg_rival_again', false),
];

/** Where you are, as the old man finds you. */
function here(s) {
  return NODES[s.player.loc]?.name || '路上';
}

/** Take the book (the book's way: its ink), or not (a young man in white picks it up: your rival, sooner). */
function manualChoices() {
  return [
    {
      text: '收下《潮生訣》。',
      show: (s) => lineDue(s, 'manual'),
      out: {
        text: '你接過那卷書。老修士的手鬆開了，眼睛還看著你，像是終於放下了一件事。\n\n你翻開第一頁。字是活的，一行一行地往你心裡流。\n\n手心那一點墨，涼涼地滲了進去。',
        effects: [['tech', 'chaosheng'], (x) => { settle(x, 'manual', 'follow'); }, ['sysexp', 20], ['log', '一個將死的老修士倒在面前，懷裡揣著《潮生訣》。你收下了：命簿上的那一行，成了']],
      },
    },
    {
      text: '「這書，我不要。」',
      show: (s) => lineDue(s, 'manual'),
      out: {
        text: '老修士愣了一下，像是沒聽懂。他的手垂下去的時候，書從指縫裡滑了出來，落在土裡。\n\n人群裡走出來一個年輕人，一身白衣，背著劍。他彎腰撿起那卷書，拍了拍上面的土，看了你一眼：「你不要，我要。」\n\n他走了。你忽然知道，你還會再見到他。',
        effects: [
          (x) => {
            makeRival(x, { manual: true });
            settle(x, 'manual', 'refuse');
            bringForward(x, 'rival', randInt(x, 60, 120));
          },
          ['sysexp', 20],
          ['log', '一個將死的老修士倒在面前，懷裡揣著《潮生訣》。你沒有收：一個白衣的年輕人撿走了它'],
        ],
      },
    },
  ];
}

/** How the last time went, as he puts it. */
function lastTime(R) {
  if (!R.won && !R.lost) return '上一回，你沒有拔劍';
  return R.won > R.lost ? '上一回，是你贏' : R.won < R.lost ? '上一回，是我贏' : '上一回，算是平手';
}

/**
 * Your rival comes (first: the line's own day; else a year or so after the last time). Fight him (the book's way:
 * its ink — he is a little stronger than you, and yields rather than dies), get away, or walk past him.
 */
function rivalEvent(id, first) {
  const done = (x, how) => {
    if (first) settle(x, 'rival', how === 'won' || how === 'lost' ? 'follow' : 'refuse');
    meetRival(x, how, { first });
  };
  const open = (s) => (first ? lineDue(s, 'rival') : !!rivalOf(s) && !rivalOf(s).done);
  return {
    id,
    trigger: 'scheduled',
    cond: (s) => !atSea(s),
    title: '宿敵',
    steps: {
      start: {
        effects: [(x, c) => { const R = makeRival(x); c.data = { ...(c.data || {}), rival: R.name, tier: x.player.realm }; }],
        text: (s) => {
          if (!open(s)) return '你回頭看了一眼。路上沒有人。';
          const R = rivalOf(s);
          const lines = first
            ? [
                '一個白衣的年輕人攔住了你的路。',
                `「我叫${R.name}。」他說，「命簿上說，你是我的宿敵。」`,
                '他的劍還沒出鞘，你就知道：他比你強一點。不多，就一點。',
              ]
            : [`${R.name}又來了，還是那一身白衣。`, `「${lastTime(R)}。」他說，「命簿上說，這一回……」他頓了一下，像是在看一行看不見的字，「你自己看吧。」`];
          if (R.manual) lines.push('他腰上掛著一卷書。封皮上三個字：潮生訣。');
          if ((s.sys?.lv || 0) >= 5) lines.push(`叮——命簿殘影：此人那一頁上寫著：「宿敵。」——和宿主那一頁上的，是同一筆。`);
          return lines.join('\n\n');
        },
        choices: [
          {
            text: '拔劍。',
            show: open,
            check: { kind: 'power', diff: (s) => rivalPower(s, power(s)) },
            fight: (ctx) => ({ foes: [['sudi', 1, { name: ctx.data?.rival || '宿敵', tier: ctx.data?.tier ?? 3 }]], close: true }),
            ok: {
              text: (s) => `${rivalOf(s).name}的劍脫了手。他看了你很久，把劍撿起來，插回鞘裡，笑了一下：「命簿上，沒寫這一筆。」\n\n他走了。${rivalOf(s).done ? '你知道，他不會再來了。' : '走之前，他說：「我還會再來。」'}`,
              effects: (s) => [(x) => { done(x, 'won'); }, ['ls', 60 * Math.max(1, s.player.realm)], ['insight', 2], ['sysexp', 15], ['log', `打贏了命簿寫給你的宿敵${rivalOf(s)?.name || ''}`]],
            },
            fail: {
              text: (s) => `你倒在地上。${rivalOf(s).name}的劍尖停在你喉嚨前面一寸，又收了回去。\n\n「命簿上說，我會贏。」他說，「它沒說，我要殺你。」`,
              effects: [(x) => { done(x, 'lost'); }, ['mind', -1]],
            },
            flee: {
              text: (s) => `你且戰且退，總算脫了身。${rivalOf(s).name}沒有追：「命簿上說，我們還會再見。」`,
              effects: [(x) => { done(x, 'fled'); }],
            },
          },
          {
            text: '不理他，從他身邊走過去。',
            show: open,
            out: {
              text: (s) => `你從他身邊走了過去。他沒有攔你，只是在你背後說：「我會再來的。命簿上寫了。」${(s.sys?.lv || 0) >= 5 ? '\n\n叮——本系統……贊成。' : ''}`,
              effects: [(x) => { done(x, 'ignored'); }],
            },
          },
          { text: '……', show: (s) => !open(s), out: {} },
        ],
      },
    },
  };
}
