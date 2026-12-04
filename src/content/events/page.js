// (2.1 命中注定, docs/2.1命中注定做法.md 一) Your page, a line at a time (world/page.js): the night the hand writes
// another line onto it (ashore — on the sea the ink will not hold), and a line's day come. Each line has, or will
// have, its own event for its day (2.1 R2–R3: world/page.js DUE_EVENT); this plain one stands in for any that has
// none yet: the line, and whether you go along with it.
import { night } from '../helpers.js';
import { fmtDate } from '../../core/calendar.js';
import { atSea, writeNext, lineOf, STROKES, BROKEN_WORDS, lineDue, settle } from '../../world/page.js';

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
];
