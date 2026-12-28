// (2.1 命中注定, docs/2.1命中注定做法.md 一) Your page, a line at a time (world/page.js): the night the hand writes
// another line onto it (ashore — on the sea the ink will not hold), and a line's day come. Each line has, or will
// have, its own event for its day (2.1 R2–R3: world/page.js DUE_EVENT); this plain one stands in for any that has
// none yet: the line, and whether you go along with it.
import { night, flag } from '../helpers.js';
import { fmtDate } from '../../core/calendar.js';
import { randInt } from '../../core/rng.js';
import { power } from '../../core/cultivation.js';
import { NODES } from '../../world/map.js';
import { schedule } from '../../core/schedule.js';
import { rumor } from '../../world/rumors.js';
import { stageReq, INJURY } from '../../core/cultivation.js';
import { atSea, pageClosed, writeNext, lineOf, STROKES, BROKEN_WORDS, lineDue, settle, bringForward, enterContest, CONTEST_DAYS, CONTEST_WINNER, addInk, VOICE_GAP, VOICE_OFFERS } from '../../world/page.js';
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
    // (at night, ashore: on the sea the ink will not hold, and it waits; (2.3) never once your page is closed to the hand)
    cond: (s) => !atSea(s) && night(s) && !pageClosed(s),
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

  // ── the second line: 「訂下一門親事，三年後被退婚。」 — 慕容家 come asking; three years on they break it off; three
  // years after that, the 三年之約 ──
  {
    id: 'pg_match',
    trigger: 'scheduled',
    cond: (s) => !atSea(s),
    title: '命中注定',
    text: (s) =>
      lineDue(s, 'match')
        ? [
            `一個穿綢衫的管事，帶著兩個家丁，在${here(s)}找到了你。`,
            `「慕容家家主，」他拱了拱手，「想替府上的${match(s).who}，說一門親事。」`,
            `他遞上一張紅帖。帖子上，${match(s).name}的生辰八字，和你的，寫在一起——你的那一行是剛寫上去的，墨還沒乾。`,
            (s.sys?.lv || 0) >= 5 ? `叮——命簿殘影：宿主那一頁的那一行：「${STROKES.match.words}」` : '你手心那一點墨，燙了起來。',
          ].join('\n\n')
        : '你覺得好像有什麼事該發生，又沒有發生。',
    choices: [
      {
        text: '訂下。',
        show: (s) => lineDue(s, 'match'),
        out: {
          text: (s) => `你在紅帖上按了手印。管事笑得眼睛都瞇了起來：「慕容家，等著喝你的喜酒。」\n\n他走了以後，你又看了一眼那張帖子。${match(s).name}的名字旁邊，有一行小字，你剛才沒看見：三年。`,
          effects: [
            (x) => {
              settle(x, 'match', 'follow');
              x.vars.match = { name: match(x).name, who: match(x).who, engaged: x.day, over: null };
              schedule(x, 'pg_match_break', 1080);
            },
            ['rep', 'linjiang', 5],
            ['log', '慕容家來說親。你訂下了：命簿上的那一行，成了一半'],
          ],
        },
      },
      {
        text: '「這門親事，我不應。」',
        show: (s) => lineDue(s, 'match'),
        out: {
          text: '管事的臉一下子沉了下去。他把紅帖收回袖子裡，一句話也沒說，帶著家丁走了。\n\n你知道，慕容家記住你了。',
          effects: [(x) => { settle(x, 'match', 'refuse'); }, ['rep', 'linjiang', -10], ['flag', 'murong_grudge'], ['rumor', '慕容家去說親，被人當面回絕了。臨江城的茶客們都在猜，是誰這麼大的膽子。'], ['log', '慕容家來說親。你沒有應']],
        },
      },
      { text: '……', show: (s) => !lineDue(s, 'match'), out: {} },
    ],
  },
  {
    id: 'pg_match_break',
    trigger: 'scheduled',
    cond: (s) => !atSea(s) && !s.vars.match?.over,
    title: '退婚',
    text: (s) =>
      [
        `慕容家的人又來了。這一回，是${s.vars.match.name}自己。`,
        `${pron(s)}把那張紅帖放在你面前，當著你的面，撕成了兩半：「三年了。命簿上說，這門親事，三年就斷。」`,
        `${pron(s)}看著你，像是在念一行早就寫好的字：「你，配不上慕容家。」`,
        '圍著看熱鬧的人，有人笑出了聲。',
      ].join('\n\n'),
    choices: [
      {
        text: '「三年之後，擂台上見。」',
        out: {
          text: (s) => `${s.vars.match.name}愣了一下，嘴角動了動，像是要笑，又沒笑出來：「好。三年之後。」\n\n${pron(s)}走了。你看著地上那兩半紅帖，忽然覺得，這幾句話，你好像不是第一次說。`,
          effects: [(x) => { x.vars.match.pact = x.day; schedule(x, 'pg_match_duel', 1080); }, ['log', '慕容家來退婚。你說：三年之後，擂台上見']],
        },
      },
      {
        text: '「也好。」',
        out: {
          text: (s) => `${s.vars.match.name}像是沒想到你會這麼說，站了一會兒，才轉身走了。\n\n你把地上的紅帖撿起來，扔進了灶膛。火苗一下子竄得老高。`,
          effects: [(x) => { x.vars.match.over = 'let'; }, ['mind', 2], ['log', '慕容家來退婚。你說：也好']],
        },
      },
    ],
  },
  {
    id: 'pg_match_duel',
    trigger: 'scheduled',
    cond: (s) => !atSea(s) && !!s.vars.match?.pact && !s.vars.match.over,
    title: '三年之約',
    text: (s) =>
      [
        '三年之約的日子，到了。',
        `慕容家的少主慕容長風找到了你。他背著劍，身後跟著一大群看熱鬧的人：「${s.vars.match.who === '小姐' ? '家妹' : '舍弟'}的事，慕容家欠你一個交代。今天，我替慕容家接這一戰。」`,
        '他拔劍的時候，你看見他的手抖了一下——像是有什麼東西，在替你推他的手。',
      ].join('\n\n'),
    choices: [
      {
        text: '應戰。',
        check: { kind: 'power', diff: (s) => Math.round(power(s) * 0.9) },
        fight: { foes: [['swordsman', 1, { name: '慕容長風', tier: 3, rank: '慕容家少主' }]], spar: true },
        ok: {
          text: '慕容長風的劍落在地上。他看了你很久，對著你，長長地作了一個揖。\n\n台下靜了一會兒，然後炸開了。「三年之約」四個字，第二天就傳遍了臨江城。\n\n慕容家的管事又來了一次，這一回，手裡捧著一個錦盒：「家主說，慕容家看走了眼。這塊流雲佩，是賠禮。」',
          effects: [(x) => { x.vars.match.over = 'won'; x.flags.match_won = true; }, ['item', 'liuyun_pei', 1], ['rep', 'linjiang', 20], ['ls', 600], ['insight', 3], ['sysexp', 30], ['rumor', '三年之約，慕容家的少主輸了。臨江城的說書人連夜編了一段新書，叫「莫欺少年窮」。'], ['log', '三年之約：打贏了慕容長風。名聲與機緣都來了，像命簿上寫的一樣']],
        },
        fail: {
          text: '你輸了。慕容長風收了劍，沒有看你，轉身走了。\n\n看熱鬧的人散了。你坐在地上，想不通：命簿上，明明不是這麼寫的。',
          effects: [(x) => { x.vars.match.over = 'lost'; }, ['mind', -2], ['log', '三年之約：輸給了慕容長風']],
        },
      },
      {
        text: '「算了。」',
        out: {
          text: '你搖了搖頭，從人群裡走了出去。慕容長風在你背後站了很久。\n\n第二天，臨江城的人都說，那個三年之約，有一個人沒有來。',
          effects: [(x) => { x.vars.match.over = 'declined'; }, ['mind', 1], ['log', '三年之約：你沒有應戰']],
        },
      },
    ],
  },

  // ── the third line: 「大比，奪魁。」 — an invitation to 臨江城's 大比, your name already on it (the rounds are fought at
  // its 擂台: content/events/zhongzhou.js) ──
  {
    id: 'pg_contest',
    trigger: 'scheduled',
    cond: (s) => !atSea(s),
    title: '命中注定',
    text: (s) =>
      lineDue(s, 'contest')
        ? [
            `一張燙金的帖子送到了你手上：臨江城天驕榜大比，${CONTEST_DAYS} 天後散場，三輪定魁首。`,
            '帖子上，你的名字已經寫好了。你不記得自己報過名。',
            (s.sys?.lv || 0) >= 5 ? `叮——命簿殘影：宿主那一頁的那一行：「${STROKES.contest.words}」` : '你手心那一點墨，燙了起來。',
          ].join('\n\n')
        : '你覺得好像有什麼事該發生，又沒有發生。',
    choices: [
      {
        text: '去臨江城。',
        show: (s) => lineDue(s, 'contest'),
        out: { text: `你把帖子收了起來。\n\n（${CONTEST_DAYS} 天之內，到臨江城榜樓前的擂台，打三輪。）`, effects: [(x) => { enterContest(x); }, ['log', '一張大比的帖子送到手上，名字已經寫好了。你說：去']] },
      },
      {
        text: '不去。',
        show: (s) => lineDue(s, 'contest'),
        out: {
          text: '你把帖子扔進了火裡。燙金的字燒得很慢，一個一個，像是不甘心。',
          effects: [(x) => { settle(x, 'contest', 'refuse'); }, ['rumor', `臨江城的大比，魁首是一個叫${CONTEST_WINNER}的年輕人，誰也沒聽過他。`], ['log', '一張大比的帖子送到手上。你沒有去']],
        },
      },
      { text: '……', show: (s) => !lineDue(s, 'contest'), out: {} },
    ],
  },

  // ── the fourth line: 「秘境開啟，得一件靈寶。」 — a 秘境 opens beside you, wherever you are, a stone man keeping it ──
  {
    id: 'pg_secret',
    trigger: 'scheduled',
    cond: (s) => !atSea(s),
    title: '命中注定',
    steps: {
      start: {
        text: (s) =>
          lineDue(s, 'secret')
            ? [
                `${here(s)}附近，一道光從天上落了下來。`,
                '地上裂開一道口子，口子裡有光——一座秘境，偏偏在你身邊開了。',
                (s.sys?.lv || 0) >= 5 ? `叮——命簿殘影：宿主那一頁的那一行：「${STROKES.secret.words}」` : '你手心那一點墨，燙了起來。',
                '那道口子，看起來撐不了幾天。',
              ].join('\n\n')
            : '你覺得好像有什麼事該發生，又沒有發生。',
        choices: [
          { text: '走進去。', show: (s) => lineDue(s, 'secret'), out: { text: '你走了進去。', next: 'inside' } },
          { text: '不進去。', show: (s) => lineDue(s, 'secret'), out: { text: '你轉身走了。身後那道光，又亮了很久。', effects: secretGone('你沒有進去') } },
          { text: '……', show: (s) => !lineDue(s, 'secret'), out: {} },
        ],
      },
      inside: {
        text: '秘境不大。一條石廊走到底，是一座石台。台前站著一個石人，手裡握著一把石劍。\n\n它轉過頭來看你。石頭的臉上，沒有表情。',
        choices: [
          {
            text: '動手。',
            check: { kind: 'power', diff: (s) => Math.round(power(s)) },
            fight: { foes: [['shiyong', 1, { name: '守寶的石人', tier: 3 }]], close: true },
            ok: { text: '石人碎成了一地石頭。石劍落在地上，斷成了三截。', next: 'treasure' },
            fail: { text: '石人一劍把你拍出了秘境。你在地上滾了好幾圈，爬起來的時候，那道口子已經合上了。', effects: secretGone('你沒打過守寶的石人') },
          },
          { text: '退出去。', out: { text: '你退了出去。那道口子在你身後，慢慢合上了。', effects: secretGone('你退了出來') } },
        ],
      },
      treasure: {
        text: '石台上擺著一塊玉，溫溫的，像是在等你。\n\n玉上刻著兩個字：天命。',
        choices: [
          {
            text: '拿起來。',
            out: {
              text: '你把玉握在手裡。它暖了一下，像是認得你。\n\n你手心那一點墨，涼涼地滲了進去。',
              effects: [['item', 'tianming_yu', 1], (x) => { settle(x, 'secret', 'follow'); }, ['sysexp', 25], ['log', '命簿開的秘境裡，拿到了一塊刻著「天命」的玉']],
            },
          },
          {
            text: '「不是我的。」',
            out: { text: '你把手收了回來。轉身的時候，石台上的玉，暗了下去。', effects: secretGone('你沒有拿那塊玉') },
          },
        ],
      },
    },
  },

  // ── (2.1) the old voice: once your page has lines on it, at night, three times a year or so apart — 修為灌頂, 神功秘籍,
  // 無敵天賦, the three the system began by saying it would not give you. Each taken is real, and is ink. ──
  {
    id: 'pg_voice',
    trigger: 'scheduled',
    // ((2.3) your page washed out, or your own line on it: it has nothing more to say to you)
    cond: (s) => !atSea(s) && night(s) && !pageClosed(s),
    title: '蒼老的聲音',
    text: (s) => {
      const k = voiceAt(s);
      const sys = (s.sys?.lv || 0) >= 5;
      const lin = !!s.npcs?.lin_chen?.met && !!s.npcs.lin_chen.alive;
      if (k === 0)
        return [
          '夜裡，你快睡著的時候，有人在你耳邊說話。',
          '是一個很老的聲音，老得像是從地底下傳上來的：「孩子，你這樣修，要修到什麼時候？」',
          '「我替你灌一口修為。不要錢，也不要你做什麼。」它笑了一聲，「命簿上寫了，你今天該得的。」',
          lin ? '「林家那個小子，也是我這樣一口一口喂大的。」' : '',
          sys ? '叮——警告：偵測到不明意識接觸宿主。……本系統不提供修為灌頂。本系統，也不喜歡它提供。' : '',
        ].filter(Boolean).join('\n\n');
      if (k === 1)
        return [
          '那個蒼老的聲音又來了。',
          `「${voiceTook(s, 0) ? '上一回的修為，好用嗎？' : '上一回你不要，我不怪你。'}」它說，「這一回，我這裡有一門神功，叫九霄。練起來一點也不難。」`,
          sys ? '叮——本系統不提供神功秘籍。……本系統的開場白，宿主還記得嗎？' : '',
        ].filter(Boolean).join('\n\n');
      return [
        '那個蒼老的聲音，最後一次來了。',
        '「最後一樣，」它說，「我給你一副天下無雙的根骨，一顆一點就透的心。命簿上的人，都有。」',
        sys ? '叮——本系統不提供無敵天賦。……本系統只提供：選擇。' : '',
      ].filter(Boolean).join('\n\n');
    },
    choices: [
      {
        text: '「好。」',
        out: {
          // (read after it is given: the one just answered)
          text: (s) =>
            [
              '一股熱流從頭頂灌下來，一直灌到丹田。你一夜沒睡，修為漲了一大截。',
              '你腦子裡多了一門功法，一招一式，清清楚楚，像是你自己想出來的。',
              '你的骨頭裡響了一陣，像是有人把它們一根一根拆下來，又裝了回去。你看什麼，都比從前清楚。',
            ][voiceJust(s)] + '\n\n手心那一點墨，又深了一點。',
          effects: (s) => [...VOICE_GIFT[VOICE_OFFERS[voiceAt(s)]](s), (x) => { voiceDone(x, true); }],
        },
      },
      {
        text: '「不要。」',
        out: {
          text: (s) =>
            voiceJust(s) < 2
              ? '那個聲音沒有生氣：「我還會再來的。」\n\n它走了。屋子裡靜得能聽見你自己的心跳。'
              : `那個聲音嘆了一口氣：「三千年了，你是頭一個${voiceTookAny(s) ? '沒有全要' : '一樣都不要'}的。」\n\n它再也沒有來過。${(s.sys?.lv || 0) >= 5 && !voiceTookAny(s) ? '\n\n叮——……本系統，以宿主為榮。' : ''}`,
          effects: (s) => [(x) => { voiceDone(x, false); }, ...(voiceAt(s) === 2 && !voiceTookAny(s) ? [['mind', 5]] : [])],
        },
      },
    ],
  },

  // ── (2.1) 蘇清瑤, alive after the night: she has looked at her own page, and comes to tell you ──
  {
    id: 'su_nopage',
    trigger: 'scheduled',
    cond: (s) => !!s.npcs?.su_qingyao?.alive && !flag(s, 'su_nopage_seen'),
    title: '蘇清瑤',
    // ((3.1) from her teahouse, if it is hers by now: world/onward.js)
    text: (s) => [
      flag(s, 'su_home') ? '蘇清瑤來找你。茶樓交給夥計看著，她的袖子還是用帶子紮起來的。' : '蘇清瑤來找你。她瘦了一點，眼睛卻比從前亮。',
      `「${flag(s, 'su_home') ? '我託人把我的那一頁抄了出來。' : '我去欽天監，偷看了自己的那一頁。'}」她說，「舊的那一段，字跡淡得快看不見了。新的那一段……只寫到三〇二二年。」`,
      '她笑了一下，像是卸下了一副很重的擔子：「我沒有下一頁了。從今以後，我和你一樣，不知道明天。」',
    ].join('\n\n'),
    choices: [
      {
        text: '「跟我出海吧。海上，墨寫不住。」',
        show: (s) => !flag(s, 'su_home'),
        out: {
          text: '她想了一會兒，點了點頭：「好。我還沒看過海。」\n\n半個月以後，望潮城的碼頭上，多了一個看海的女子。',
          effects: [(x) => { x.npcs.su_qingyao.loc = 'wangchao'; }, ['flag', 'su_nopage_seen'], ['flag', 'su_at_sea'], ['favor', 'su_qingyao', 5], ['log', '蘇清瑤說，她沒有下一頁了。她跟你出了海，住在望潮城']],
        },
      },
      {
        text: '「那很好。」',
        out: {
          text: (s) => `「是很好。」她說，「我從來沒有這麼想睡覺過。」\n\n她走的時候，腳步很輕。${flag(s, 'su_home') ? '走到路口，她又回過頭來：「明天，我也不知道要說哪一段。你來聽。」' : ''}`,
          effects: [['flag', 'su_nopage_seen'], ['flag', 'su_free'], ['favor', 'su_qingyao', 3], ['log', '蘇清瑤說，她沒有下一頁了']],
        },
      },
    ],
  },

  // ── (2.1) 系統七級: 玄微 remembers a little of where he went at the end — a boat, an old ferryman, the sea ──
  {
    id: 'sys_seven',
    trigger: 'scheduled',
    cond: (s) => s.sys.bound && s.sys.lv >= 7 && flag(s, 'sys_awakened') && !flag(s, 'sys_seven_seen'),
    title: '玄微',
    text: (s) =>
      [
        '叮——問道系統升至七級。記憶校正……百分之四十九。',
        '玄微很久沒有說話。再開口的時候，他的聲音裡，像是有水聲。',
        '「我想起一條船。」他說，「一條很舊的船，一個搖櫓的老人。他不問我去哪裡，我也沒有說。船順著江往下走，走到江沒有了的地方。」',
        `「然後是海。」${flag(s, 'wuhai_crossed') ? '他停了一下，「就是你去過的那一片。」' : ''}`,
        '「再往後的，我還想不起來。」',
      ].join('\n\n'),
    choices: [
      { text: '「那個老人，是誰？」', out: { text: '「我不知道。」他說，「我只記得，他的手很穩。」\n\n叮——解鎖：你那一頁、殘卷推演。', effects: [['flag', 'sys_seven_seen'], ['log', '問道系統七級：玄微想起了一條船，和一片海']] } },
      { text: '「慢慢想。」', out: { text: '玄微沒有回答。過了很久，「叮」了一聲。\n\n叮——解鎖：你那一頁、殘卷推演。', effects: [['flag', 'sys_seven_seen'], ['log', '問道系統七級：玄微想起了一條船，和一片海']] } },
    ],
  },

  // ── (2.1) 奪舍 (docs/2.1命中注定做法.md 四, the least of it): the body gone, the 元嬰 out — and one who robbed for a
  // living dead close by, still warm (world/combat.js fallen). Take that body, and the 修為 and years are not lost; but
  // you wear a bad man's skin, the book has it (墨 +3), and the 心魔 will remember. Or grow your own, as 0.26 had it. ──
  {
    id: 'duoshe',
    trigger: 'scheduled',
    cond: (s) => !!s.vars.escape?.down && s.vars.escape.day === s.day && !s.vars.escape.done,
    title: '奪舍',
    text: (s) => {
      const D = s.vars.escape.down;
      return [
        '肉身碎了。你的元嬰從血肉裡掙出來，只有拳頭大小，冷得發抖。',
        `離你不到十步，${D.name}倒在那裡——剛死的，身子還是熱的。他這輩子劫過多少人，你不知道。你只知道，那具身子空著。`,
        '奪舍，就不必重塑肉身：修為、壽元，一樣都不用賠。可是往後你要穿著一個惡人的皮過日子；這一筆，天上那本書會記下來，心魔也會記得。',
        (s.sys?.lv || 0) >= 3 && s.sys?.bound ? '叮——偵測到可奪舍之軀殼。代價：命簿墨 +3。本系統……不予建議。' : '',
      ].filter(Boolean).join('\n\n');
    },
    choices: [
      {
        text: '奪舍。',
        out: {
          text: '你鑽進了那具身子。\n\n醒過來的時候，你躺在地上。摸了摸臉：鬍子是硬的，手上有刀繭，虎口上一道疤。不是你的手。\n\n過了很久，你才站起來。一個月以後，那張臉慢慢長成了你的樣子；虎口上那道疤，一直沒有消。',
          effects: [
            (x, c, report) => {
              const E = x.vars.escape;
              const p = x.player;
              p.xw += E.lost || 0;
              p.lifeBonus = (p.lifeBonus || 0) + (E.years || 0);
              p.injury = 2;
              p.injuryDays = INJURY[2].days;
              // (a body not your own takes a season to fit, not a year to grow)
              p.buffs.reborn = DUOSHE_FIT;
              if (E.lost) report?.chips.push({ text: `修為 +${E.lost}（不必賠了）`, tone: 'good' });
              if (E.years) report?.chips.push({ text: `壽元 +${E.years} 年（不必賠了）`, tone: 'good' });
              x.vars.duoshe = { name: E.down.name, kind: E.down.kind, day: x.day };
              x.flags.duoshe_done = true;
              E.done = true;
              addInk(x, 3);
            },
            ['log', '元嬰出竅，奪了一個惡人的舍'],
          ],
        },
      },
      {
        text: '不。這具身子，我自己長。',
        out: {
          text: '你看了那具身子一眼，轉過頭去。\n\n元嬰縮回碎掉的血肉裡，一點一點，把自己的身子長回來。很慢，很疼。可是長出來的，是你自己。',
          effects: [(x) => { x.vars.escape.done = true; x.flags.duoshe_refused = true; }, ['mind', 3], ['log', '元嬰出竅，沒有奪舍，自己重塑了肉身']],
        },
      },
    ],
  },
];

/** (2.1) 奪舍: how long a taken body takes to fit you (days of cultivating slowly, as a body grown again does for a year). */
export const DUOSHE_FIT = 90;

/** Which of its three the old voice is offering now (0, 1, 2); and, once answered, which it was. */
const voiceAt = (s) => Math.min(2, s.vars.voice?.n || 0);
const voiceJust = (s) => Math.max(0, Math.min(2, (s.vars.voice?.n || 1) - 1));
/** Whether you took its offer k; whether you took any. */
const voiceTook = (s, k) => !!s.vars.voice?.took?.includes(VOICE_OFFERS[k]);
const voiceTookAny = (s) => !!s.vars.voice?.took?.length;

/** What each of its offers gives (as effects). */
const VOICE_GIFT = {
  guanding: (s) => [['xw', Math.round(stageReq(s) * 0.5)]],
  shengong: () => [['tech', 'jiuxiao']],
  tianfu: () => [['attr', 'wuxing', 3], ['attr', 'gengu', 3]],
};

/** An offer answered (taken: its ink); it comes again a year or so on, three times in all. */
function voiceDone(x, took) {
  const V = (x.vars.voice ||= { n: 0, took: [] });
  if (took) {
    V.took.push(VOICE_OFFERS[V.n]);
    addInk(x, 2);
  }
  x.flags.voice_met = true;
  V.n += 1;
  if (V.n < VOICE_OFFERS.length) schedule(x, 'pg_voice', ...VOICE_GAP);
  else x.flags.voice_done = true;
}

/** Who 慕容家 would have you wed (a daughter, or for a woman, a son) and their name. */
function match(s) {
  return s.player.gender === '女' ? { who: '公子', name: '慕容軒' } : { who: '小姐', name: '慕容雪' };
}

/** 她 or 他, as the match is. */
const pron = (s) => (s.vars.match?.who === '公子' ? '他' : '她');

/** The secret realm's treasure not taken: the line goes by (someone else's, by the talk after). */
function secretGone(why) {
  return [(x) => { settle(x, 'secret', 'refuse'); }, (x) => { rumor(x, `${here(x)}附近開過一座秘境。聽說裡面的靈寶，被一個路過的年輕人拿走了。`, 'arc'); }, ['log', `命簿開的秘境：${why}`]];
}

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
    // ((2.3) his line goes with yours, washed out)
    cond: (s) => !atSea(s) && !pageClosed(s),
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
