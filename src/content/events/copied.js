// (3.1) 重抄 (docs/3.1重抄做法.md 三): the breaking off before the gate, the clan's yard and the three years, played again a
// hundred years on, and every hundred years. The words are the first year's own cards' (town.js), read here and not
// written out a second time: only whose names they are is changed (world/copies.js recast; from the fourth time on some of
// the letters are gone). What is new is what the system says of it, what became of your page (world/beats4.js wayOf) — and
// what you do. Whether there is a ring: beats4.js ringOn; how the three years end: pactAs.

import { flag, has, met } from '../helpers.js';
import { cnNum, yearNow } from '../../core/calendar.js';
import { REALMS } from '../../core/cultivation.js';
import { HUNDRED, breakupNow, castOf, copied, copyBook, copyOf, pactDays, pactNow, playOf, playSeen, testNow } from '../../world/copies.js';
import { RING_OWN, pactAs, ringByHim, ringOn, walkedOff, wayOf } from '../../world/beats4.js';
import { addInk, atSea, pageOf } from '../../world/page.js';
import { EGG, HUSH, TWICE } from '../copied.js';
import { NODES } from '../../world/map.js';
import town from './town.js';

const T = ['qingshi_town'];
/** The first year's card. (Asked for only once a card is on the screen: the files are still loading one another.) */
const first = (id) => town.find((e) => e.id === id);
const PLAIN = { flags: {}, npcs: {}, player: { items: {} } };
const textOf = (ev) => (typeof ev.text === 'function' ? ev.text(PLAIN) : ev.text);

const join = (...parts) => parts.flat().filter(Boolean).join('\n\n');
const who = (s) => castOf(copyOf(s));
const play = (s) => playOf(s, copyOf(s));
/** The first year's words, as they are now. */
const now = (s, text) => copied(text, copyOf(s));

/** What one does there is kept in the play itself. */
const did = (more) => (x) => { Object.assign(playOf(x, copyOf(x)), more); };
const seen = (fx = []) => [['sysexp', 10], ...fx];

// ── the system's word on it ──

const SYSTEM = '叮——檢測到異常的氣運波動。';
const NEW = '……本系統，沒有看過這一段。';
function readBefore(k) {
  if (k === 1) return '……本系統，看過這一段。';
  if (k === 2) return '……第三遍。這一回，它連名字都懶得換了。';
  return `……第${cnNum(k + 1)}遍。它的墨，快沒有了。`;
}

// ── 沈清歌 (up on the mountain since: world/onward.js) ──

const shenHere = (s) => !!s.npcs.shen_qingge?.alive && flag(s, 'shen_gone_up');
/** She comes up the steps when it is done with: what nobody told her. (up: you have gone up them first) */
function shenSays(s, up = false) {
  if (!play(s).shen) return null;
  const k = copyOf(s);
  const c = who(s);
  const stood = up
    ? '你走上去的時候，人群最後頭也有一個人動了。她一身長老的衣裳，低頭看了看自己的腳，好像剛剛才想起來怎麼用。'
    : '人散了大半，才看得見最後頭站著的那個人。她一身長老的衣裳，兩隻腳像是長在了地上。過了很久，她才動了一下。';
  if (k >= 3) {
    return join(
      '沈清歌這一回站在最前頭。紙撕到一半，她的腳就動了：墨，淡得多了。',
      `「撕不撕，我都收你。」她對${c.girl}說。\n\n說完，她自己動手，把剩下的那一半也撕了。`,
    );
  }
  if (k === 2) {
    return join(
      stood,
      '沈清歌走上台階，在那個小姑娘面前站住，看了她很久。',
      '「你叫什麼？」\n\n「沈清歌。」\n\n她過了一會兒，才說：「我也是。」',
      '「有一句話，我那年沒有等到。」她說，「撕不撕，我都收你。」',
    );
  }
  return join(
    stood,
    '沈清歌走上台階，在那個小姑娘面前站住。',
    '「看中你的那個長老，是我。」她說，「有一句話，我三天前就想告訴你。到了這裡，腳不聽我的。」',
    '她看了一眼地上的碎紙。',
    '「撕不撕，」她說，「我都收你。」',
  );
}
/** …and where nothing was torn. */
const shenUntorn = (s) => (play(s).shen
  ? join(
    `「不用撕了。」人群後頭有人說。\n\n沈清歌走上台階。走到一半，她低頭看了看自己的腳，好像沒有想到走得動。`,
    `「看中你的那個長老，是我。」她對${who(s).girl}說，「跟那張紙，沒有關係。」`,
  )
  : null);
/** (whom you had not met: you have now) */
const meets = (s) => (play(s).shen ? [['meet', 'shen_qingge'], ['favor', 'shen_qingge', 2]] : []);

// ── the breaking off ──

/** Up to where the system speaks. */
const scene = (ev) => textOf(ev).split('\n\n叮——')[0];

/** The part the page has for you (kept, or not settled yet): the system reads it out, if it can read the page by now. */
function partFor(s) {
  if (!['keep', 'none'].includes(play(s).way)) return null;
  return pageOf(s) && s.sys.lv >= 5
    ? '命簿上，你那一頁多了一行，墨是濕的：路過的前輩高人，說：「莫欺少年窮。」'
    : '你張了張嘴。有一句話自己到了舌頭上，熟得像背過，該是哪一位前輩高人說的：「莫欺少年窮。」';
}

/** Your own line on your page: he has one of his own. (The second time, and after: he does not come at all.) */
function walks(s) {
  const k = copyOf(s);
  const c = who(s);
  const words = scene(first('town_breakup'));
  if (k === 1) {
    return join(
      `${now(s, words.slice(0, words.indexOf('這門') + 2))}——」`,
      '「好。」',
      '說話的是台階底下那個少年。他的拳頭是鬆開的。',
      '管事張著嘴。下一句已經到了嘴邊，沒有地方放。轎簾掀開了一角，也停在那裡。',
      '「你……」管事把那張紙翻過來，又翻回去，「那你今後，打算當什麼？」',
      '「不當什麼。」少年想了想，「一介散修。」',
      '他轉過身，從人群裡走了出去。走到巷口，他跑了起來。',
      `${SYSTEM}${NEW}`,
    );
  }
  const [crowd, steward] = words.split('\n\n');
  return join(
    now(s, crowd),
    now(s, steward),
    '人群裡響起一陣哄笑，笑到一半，停了。台階底下沒有人。',
    '管事等了一會兒，把婚書又唸了一遍。',
    `「${c.boy}在豆花攤。」有個小孩說，「第五碗了。」`,
    `${SYSTEM}${NEW}`,
  );
}

/** He waits for a sentence that is yours to say, and it does not come. */
const waits = (s, text) => (['keep', 'none'].includes(play(s).way) ? text : null);
/** A next page for 蘇清瑤: the back of it is blank. */
const blank = (s) => (play(s).way === 'su'
  ? `有一片紙落在你腳邊，背面朝上。空白的。\n\n${who(s).girl}走下台階，把它撿了起來。她翻過來，又翻過去，看了很久，折好，收進了袖子裡。`
  : null);
/** You were broken off with yourself, once (page.js pg_match_break). */
const jilted = (s) => !!(s.vars.match?.pact || s.vars.match?.over === 'let');
/** Whoever shouted it the last time felt it too. */
const jeeredBefore = (s) => (copyOf(s) === 1 ? flag(s, 'lin_mocked') : playSeen(s, copyOf(s) - 1)?.how === 'jeer');

const BREAKUP = {
  id: 'cp_breakup',
  trigger: 'explore',
  poi: 'lin_gate',
  auto: true,
  nodes: T,
  priority: 10,
  cond: (s) => !!breakupNow(s) && !playSeen(s, breakupNow(s))?.seen,
  title: (s) => now(s, first('town_breakup').title),
  steps: {
    start: {
      effects: [(s) => {
        const P = play(s);
        P.seen = true;
        P.way = wayOf(s);
        P.gone = P.way === 'self';
        P.shen = shenHere(s);
      }],
      text: (s) => (play(s).gone ? walks(s) : join(now(s, scene(first('town_breakup'))), `${SYSTEM}${readBefore(copyOf(s))}`, partFor(s))),
      get choices() {
        const { choices } = first('town_breakup');
        const written = (s) => !play(s).gone;
        const free = (s) => play(s).gone;
        return [
          // as it was
          {
            text: choices[0].text,
            karma: true,
            show: written,
            out: {
              text: (s) => join(
                now(s, choices[0].out.text),
                jeeredBefore(s) ? '一百年前，你的後頸也這樣涼過一下。' : '這一下，好像不是衝著你來的。它本來就寫在那裡，誰喊了那一句，就輪到誰。',
                waits(s, '他沒有轉回去。他又往人群裡看了看，像是在等一句話。沒有人說。他愣了一下，低下頭，去撿地上的紙。'),
                blank(s),
                shenSays(s),
              ),
              effects: (s) => seen([did({ how: 'jeer' }), ...meets(s), ['mind', -1], ['log', `一百年以後，又在${who(s).his}家門前看了一場退婚。跟著起了鬨`]]),
            },
          },
          {
            text: choices[1].text,
            show: written,
            out: {
              text: (s) => join(
                now(s, choices[1].out.text),
                play(s).way === 'wash' && '他們一面走一面議論，說的都是頭一回聽見的新鮮事。沒有一個人覺得哪裡不對。',
                waits(s, '他走出幾步，又回過頭來，像是在等一句話。沒有人說。他站了一會兒，想不起來自己在等什麼，走了。'),
                blank(s),
                shenSays(s),
              ),
              effects: (s) => seen([did({ how: 'watch' }), ...meets(s), ['insight', 1], ['log', `一百年以後，又在${who(s).his}家門前看了一場退婚，一個字也沒有變`]]),
            },
          },
          // your part
          {
            text: '照著說：「莫欺少年窮。」',
            show: (s) => written(s) && ['keep', 'none'].includes(play(s).way),
            out: {
              text: (s) => join(
                '「莫欺少年窮。」你說。',
                '你的聲音很洪亮，比你平常說話洪亮得多。街上一下子靜了。管事的臉，白得正是時候。',
                `${who(s).boy}轉過頭來，眼眶紅了。他走到你面前，端端正正，朝你行了一個大禮。`,
                '有什麼東西落在你肩上，很暖，也很沉。你低下頭，手背上多了一點墨。',
                shenSays(s),
              ),
              effects: (s) => seen([did({ how: 'line' }), ...meets(s), ['insight', 2], ['xw_frac', 0.06], (x) => addInk(x, 1), ['log', `在${who(s).his}家門前說了一句：「莫欺少年窮。」那句話是寫好的`]]),
            },
          },
          // not yours, and nobody's
          { text: '走上去。', show: written, out: { next: 'up' } },
          // he has walked off
          {
            text: (s) => (copyOf(s) === 1 ? '看著他走。' : '看著台階底下那塊空地。'),
            show: free,
            out: {
              text: (s) => join(
                '沒有一個人笑。該笑的地方，已經過去了。',
                `轎簾掀開，${who(s).girl}走了出來，手伸在半空，等著接一張紙。她看看台階底下，又看看管事。`,
                '「還撕嗎？」她問。\n\n管事不知道。',
                shenUntorn(s),
              ),
              effects: (s) => seen([did({ how: 'saw' }), ...meets(s), ['insight', 2], ['mind', 2], ['log', `${who(s).his}家的少年說了一聲「好」，走了。這一場，沒有退成`]]),
            },
          },
          {
            text: choices[0].text,
            karma: true,
            show: free,
            out: {
              text: (s) => join(
                '你喊完了，才發現前頭沒有人。那句話沒有地方落，在台階上滾了兩級，停住了。',
                '旁邊的人看著你，往兩邊讓了讓。',
                shenUntorn(s),
              ),
              effects: (s) => seen([did({ how: 'jeer' }), ...meets(s), ['mind', -1], ['log', `在${who(s).his}家門前起了一聲鬨，前頭沒有人`]]),
            },
          },
          {
            text: '走上去，把那紙婚書接過來。',
            show: free,
            out: {
              text: (s) => join(
                '管事巴不得有人接。',
                '寫名字的那一格，墨正往下淌。淌到紙邊，在石階上滴了一滴。等你把紙遞到轎子跟前，那一格已經空了。',
                `「這個人呢？」${who(s).girl}指著那一格，問。\n\n「${copyOf(s) === 1 ? '走了' : '吃豆花去了'}。」你說。`,
                shenUntorn(s),
              ),
              effects: (s) => seen([did({ how: 'took' }), ...meets(s), ['insight', 2], ['mind', 2], ['log', `接過${who(s).hers}家的婚書，寫名字的那一格，空了`]]),
            },
          },
        ];
      },
    },
    up: {
      text: (s) => join(
        '你往前走了一步。',
        s.player.realm >= 2
          ? '前頭的人回過頭，看清了你，往兩邊讓。一個讓一個，整條街都讓開了。'
          : '前頭的人回過頭，看見一頭白髮，伸手扶了你一把：「老人家，小心台階。」一個讓一個，整條街都讓開了。',
        `${who(s).hers}家的管事斜眼看過來：「哪來的——」\n\n後面三個字，他看見你走上來，嚥了回去。`,
        '那兩個人都停在原來的地方，一個攥著拳頭，一個捏著撕成兩半的紙。往下該誰說話，好像忽然沒有人知道了。',
        jilted(s) && '這段話，你也聽過一遍。那一回，是衝著你說的。',
      ),
      choices: [
        {
          text: '問她：「你自己，想撕嗎？」',
          out: {
            text: (s) => join(
              `${who(s).girl}低頭看著自己的手，像是才看見手裡有東西。`,
              '「不想。」她說。過了一會兒，又說：「也不想嫁。我在轎子裡想了一路，要怎麼說，才不傷他。簾子一掀，話就自己出來了。」',
              `台階底下，${who(s).boy}的拳頭鬆開了。\n\n「我也不想娶。」他說，「我不知道，可以說。」`,
              shenSays(s, true),
            ),
            effects: (s) => seen([did({ how: 'up', up: 'her' }), ...meets(s), ['mind', 3], ['insight', 2], ['log', `走上${who(s).his}家門前的台階，問她：你自己，想撕嗎？她說，不想，也不想嫁`]]),
          },
        },
        {
          text: '問他：「吃過飯沒有？」',
          out: {
            text: (s) => join(
              `${who(s).boy}看著你。這一整天，好像頭一回有人問了他一句他答得上來的話。`,
              '「沒有。」他說，「早上一起來，就往這裡走。走到門口，拳頭就攥上了。」',
              `街口有一家麵攤。他吃到第二碗，${who(s).girl}也來了，在對面坐下，把那兩半婚書往桌上一擱。\n\n「我也沒吃。」她說。`,
              shenSays(s, true),
            ),
            effects: (s) => seen([did({ how: 'up', up: 'him' }), ...meets(s), ['mind', 3], ['insight', 2], ['log', `走上${who(s).his}家門前的台階，問他：吃過飯沒有？後來兩個人都吃了麵`]]),
          },
        },
        {
          text: '從她手裡，把那兩半紙接過來。',
          out: {
            text: (s) => join(
              '墨是濕的，沾了你一手。',
              '「這張婚書，是哪一年寫的？」你問。\n\n「十六年前。」管事答得很快，「兩家老太爺的親筆。」',
              `你把手攤開給他看。他張了張嘴。${who(s).boy}和${who(s).girl}也湊過來，看你那一手的墨。`,
              '她先笑了一下，很短。他也笑了。兩個人都像是忽然想起來，自己今天本來是要去做別的事的。',
              shenSays(s, true),
            ),
            effects: (s) => seen([did({ how: 'up', up: 'paper' }), ...meets(s), ['mind', 3], ['insight', 2], ['log', `走上${who(s).his}家門前的台階。十六年前寫的婚書，墨還是濕的`]]),
          },
        },
      ],
    },
  },
};

// ── the clan's yard ──

const TEST = {
  id: 'cp_test',
  trigger: 'explore',
  poi: 'lin_gate',
  auto: true,
  nodes: T,
  priority: 8,
  cond: (s) => {
    const k = testNow(s);
    if (!k || walkedOff(s, k)) return false;
    const P = playSeen(s, k);
    return !P?.test && P?.how !== 'up';
  },
  title: (s) => now(s, first('town_lin_test').title),
  text: (s) => join(now(s, first('town_lin_test').text), `叮——落點，與${copyOf(s) === 1 ? '一百年前' : '上一回'}相同，分毫不差。本系統量過。`),
  get choices() {
    const { choices } = first('town_lin_test');
    // (the last of it is about the ring)
    const help = choices[0].out.text.split('\n\n');
    return [
      {
        text: choices[0].text,
        out: {
          text: (s) => join(now(s, help.slice(0, -1).join('\n\n')), ringOn(s) ? now(s, help.at(-1)) : '他手上什麼也沒有。他把手往袖子裡縮了縮，好像覺得應該有。'),
          effects: [did({ test: 'help' }), ['mind', 1], ['sysexp', 5]],
        },
      },
      {
        text: choices[1].text,
        show: (s) => has(s, 'zhixue_grass'),
        out: { text: (s) => now(s, choices[1].out.text), effects: [['item', 'zhixue_grass', -1], did({ test: 'grass' }), ['mind', 1], ['sysexp', 5]] },
      },
      { text: choices[2].text, out: { text: (s) => now(s, choices[2].out.text), effects: [did({ test: 'left' })] } },
    ];
  },
};

// ── 傳戒 ──

/** How long the voice in the ring has been silent (since the third fight, 三〇四〇), as one would say it. */
const silent = (s) => `${cnNum(Math.max(1, Math.round((yearNow(s) - 3040) / 10)) * 10)}年`;
/** Whose turn it is: he comes the autumn before. */
const next = (s) => castOf(Math.round(s.day / HUNDRED));

function ringLine(s) {
  if (!pageOf(s) || s.sys.lv < 5) return null;
  return atSea(s)
    ? '叮——林塵那一頁，末尾多了一行。海上的字淡，只認得出兩個：傳戒。'
    : `叮——林塵那一頁，末尾多了一行：傳戒於青石鎮${next(s).boy}。`;
}
/** (the boy it is meant for has his own name, every other time) */
const named = (s) => (next(s).boy === s.npcs.lin_chen.name ? '「那孩子叫什麼？」\n\n「林塵。」他說。\n\n你們都沒有說話。' : null);

const keptFx = (text) => [(x) => { copyBook(x).ring = 'kept'; }, ['favor', 'lin_chen', 5], ['mind', 2], ['sysexp', 15], ['log', text]];
const RING = {
  id: 'cp_ring',
  trigger: 'scheduled',
  cond: (s) => !!s.npcs.lin_chen?.alive && met(s, 'lin_chen') && !copyBook(s).ring,
  title: '傳戒',
  text: (s) => (flag(s, 'lin_ring_thrown')
    ? join(
      '林塵在等你。他把兩隻手攤開給你看：空的。',
      `「戒指在江底，躺了${cnNum(Math.max(1, Math.round((yearNow(s) - 3035) / 10)) * 10)}年。」他說，「前天夜裡，我還是聽見它說了兩個字。」`,
      '「哪兩個字？」\n\n「傳戒。」',
      ringLine(s),
      named(s),
      '他笑了一下。你很少看見他笑。\n\n「它要我把一樣我沒有的東西，」他說，「傳給一個我不認識的人。」',
    )
    : join(
      '林塵在等你。他沒有坐，站在那裡，轉著手上的黑戒指。',
      `「它${silent(s)}沒有出過聲了。」他說，「前天夜裡，說了兩個字。」`,
      '「哪兩個字？」\n\n「傳戒。」',
      ringLine(s),
      `「青石鎮，姓${next(s).his}的一個孩子，明年二月，要被人退婚。」他說，「它說，那孩子用得著。」`,
      named(s),
      '他把戒指又轉了一圈。「你說呢？」',
    )),
  choices: [
    {
      text: '「傳。」',
      show: (s) => !flag(s, 'lin_ring_thrown'),
      out: {
        text: '「嗯。」他說。\n\n他把戒指褪了下來。戴得太久，那一圈皮膚比別處白。\n\n「奇怪。」林塵說，「輕了。」\n\n他走的時候，那隻手一直半抬著，像是不知道該放在哪裡。',
        effects: [(x) => { copyBook(x).ring = 'passed'; }, ['favor', 'lin_chen', 2], ['sysexp', 15], ['log', '林塵問你，戒指傳不傳。你說，傳']],
      },
    },
    {
      text: '「別傳。」',
      show: (s) => !flag(s, 'lin_ring_thrown'),
      out: {
        text: (s) => join(
          '「它會不高興。」林塵說。\n\n「它七十年沒有出聲，你高興嗎？」'.replace('七十年', silent(s)),
          '他想了很久。他把戒指往指根推了推，戴緊了。',
          '「那孩子呢？」他說，「我不能空著手去，叫他等三年。」他低頭看著自己的手，「我小時候想學打鐵。坊市的百煉坊，我路過一回，站了一下午。」\n\n「那就告訴他這個。」你說。',
        ),
        effects: keptFx('林塵問你，戒指傳不傳。你說，別傳。他說他小時候想學打鐵'),
      },
    },
    {
      text: '「你自己決定。」',
      show: (s) => !flag(s, 'lin_ring_thrown'),
      out: {
        before: true,
        text: (s) => {
          const own = flag(s, 'duel3_hand');
          if (!own && s.npcs.lin_chen.favor < RING_OWN) return '「我自己決定。」他把這五個字唸了一遍，像唸一句別人的話。\n\n他把戒指褪了下來，看了一會兒，收進懷裡。\n\n「它說得對的時候，比較多。」林塵說。';
          return join(
            own ? '林塵把戒指褪到一半，停住了。\n\n「第三場，是我們自己打的。」他說，「它那天，也沒有出聲。」' : '林塵把戒指褪到一半，停住了。\n\n「它天天叫我做什麼，」他說，「你一次也沒有。」',
            '他又把它戴了回去。',
            '「我去看看那孩子。」他說，「空著手去。」',
          );
        },
        effects: (s) => [ringByHim, ['favor', 'lin_chen', 3], ['mind', 1], ['sysexp', 15], ['log', `林塵問你，戒指傳不傳。你說，你自己決定。${flag(s, 'duel3_hand') || s.npcs.lin_chen.favor >= RING_OWN ? '他又把它戴了回去' : '他把它褪了下來'}`]],
      },
    },
    {
      text: '「那你去不去？」',
      show: (s) => flag(s, 'lin_ring_thrown'),
      out: {
        text: '「去。」林塵說，「去看看他。」\n\n「帶什麼去？」\n\n他把兩隻手又看了一遍。\n\n「那年要是有個人來看看我，」他說，「不用帶東西。」',
        effects: keptFx('江底的戒指說，傳戒。林塵空著手，去看青石鎮的那個孩子'),
      },
    },
    {
      text: '「傳點別的。」',
      show: (s) => flag(s, 'lin_ring_thrown'),
      out: {
        text: '「我有什麼？」他問得很認真。\n\n他想了一會兒。「我小時候想學打鐵。坊市的百煉坊，我路過一回，站了一下午。」\n\n「就傳這個。」你說。',
        effects: keptFx('江底的戒指說，傳戒。林塵沒有戒指，他要去問那個孩子，想不想學打鐵'),
      },
    },
  ],
};

// ── the three years ──

const NEVER = `${SYSTEM}${NEW}`;
/** The first two lines of it, up to the crowd. */
const crowd = (s) => {
  const [head, stand] = textOf(first('town_lin_pact')).split('\n\n');
  return [now(s, head), now(s, stand.slice(0, stand.indexOf('。') + 1))];
};
/** Who came to see the boy without a ring, three years ago. */
function visitor(s) {
  const lin = s.npcs.lin_chen;
  if (!lin?.alive) return `他沒有師父，也沒有戒指。坊市的百煉坊缺一個學徒，他兩手空空，去打了三年鐵。`;
  return who(s).boy === lin.name
    ? '三年前有個人來找他，說自己也叫林塵，兩手空空，只問了他一句話：想不想學打鐵。他去了坊市的百煉坊，打了三年鐵。'
    : '三年前有個中州口音的人來找他，兩手空空，只問了他一句話：想不想學打鐵。他去了坊市的百煉坊，打了三年鐵。';
}

const PACT_AS = {
  copied: (s) => join(
    now(s, textOf(first('town_lin_pact'))),
    copyOf(s) === 1 ? '叮——這一劍，本系統也看過。' : copyOf(s) === 2 ? '叮——第三遍了。本系統，已經會背了。' : '叮——看不清的字，本系統替宿主補上了。它會背。',
  ),
  won: (s) => join(
    now(s, textOf(first('town_lin_pact'))),
    '他收了劍，朝人群裡望，一個一個看過去。看到你，停住了。',
    copyOf(s) === 1 ? '叮——這一劍，本系統也看過。' : '叮——這一劍，本系統已經會背了。',
  ),
  gone: (s) => join(
    crowd(s),
    '台下該站著一個人的地方，空著。',
    `${who(s).girl}站在台上，手按著劍。她從早上站到中午。影子縮到腳底下的時候，她把手放了下來。`,
    '「他不來了。」她說。\n\n底下沒有人接話。她想了想，又問：「那我今天做什麼？」',
    NEVER,
  ),
  bare: (s) => join(
    crowd(s),
    `${who(s).boy}來了。他沒有穿青衣，胳膊比三年前粗了一圈，圍裙還繫在身上。`,
    visitor(s),
    '他把懷裡的布包打開，是一把劍。\n\n「我打不過你。」他說，「這是我打的。廢了四十多把，這一把，還可以。」',
    `${who(s).girl}接過去，抽出來看了很久，又看了看自己腰上那一把。\n\n「……比我那把好。」`,
    NEVER,
  ),
  both: (s) => join(
    crowd(s),
    '台上一個人也沒有。等到中午，人散了一半，賣糖葫蘆的也收了攤。',
    '你在豆花攤上看見了他們。一人一碗，正在爭一件事：豆花該放糖，還是該放鹽。',
    NEVER,
  ),
};

const bowls = {
  her: (s) => `${who(s).boy}往旁邊挪了挪，給你騰出半條板凳。\n\n「那頂轎子，我拆了。」${who(s).girl}說，「木頭正好打這條板凳。」\n\n她拍了拍你坐的地方。「坐在轎子裡，話會自己出來。」她說，「坐在這裡，就不會。」`,
  him: (s) => `${who(s).boy}看見你，站了起來。「那天的麵，是你付的錢。」他朝攤上喊：「再來一碗，算我的。」\n\n「三文。」\n\n他摸了半天，摸出兩文。${who(s).girl}看也不看，把剩下的一文擱在了桌上。`,
  paper: (s) => `桌子有一點晃。${who(s).girl}彎下腰，把墊在桌腳底下的一疊紙，又塞緊了一點。\n\n是那兩半婚書，折成了小小的一塊。\n\n「這個厚。」她說，「剛剛好。」`,
};

const is = (...ends) => (s) => ends.includes(play(s).pact);
const saw = (fx = []) => [did({ pactSeen: true }), ['sysexp', 10], ...fx];
const PACT_CARD = {
  id: 'cp_pact',
  trigger: 'explore',
  poi: 'shen_gate',
  auto: true,
  nodes: T,
  priority: 10,
  cond: (s) => !!pactNow(s) && !playSeen(s, pactNow(s))?.pactSeen,
  title: (s) => now(s, first('town_lin_pact').title),
  steps: {
    start: {
      effects: [(s) => { play(s).pact = pactAs(s, copyOf(s)); }],
      text: (s) => PACT_AS[play(s).pact](s),
      get choices() {
        const { choices } = first('town_lin_pact');
        const [look, thank, hide] = choices;
        const tells = (s) => ['log', `又看了一回三年之約：${who(s).boy}只出了一劍`];
        return [
          // as it was
          {
            text: look.text,
            show: is('copied', 'won'),
            check: look.check,
            ok: { text: (s) => now(s, look.ok.text), effects: (s) => saw([['insight', 2], tells(s)]) },
            fail: {
              text: (s) => join(now(s, look.fail.text), s.player.realm >= 2 && `你是${REALMS[s.player.realm].name}。一個煉氣的少年出劍，你沒有看清。紙上寫的，是看不清。`),
              effects: (s) => saw([tells(s)]),
            },
          },
          {
            text: thank.text,
            show: is('won'),
            out: {
              text: (s) => join(
                now(s, thank.out.text),
                flag(s, 'lin_advice') ? '一百年前，有一個人站在同一塊地方，跟你說過這句話，一個字也不差。' : s.player.realm >= 2 ? `他煉氣六層。你是${REALMS[s.player.realm].name}。他說這句話的時候，一點也不覺得哪裡奇怪。` : null,
                '他從懷裡捧出一個瓷瓶，雙手遞給你：「在崖底下撿的。撿到的時候，我就知道，是給前輩的。」',
              ),
              effects: (s) => saw([['item', s.player.realm >= 4 ? 'peiying_pill' : 'juqi_pill', 1], ['insight', 1], ['log', `${who(s).boy}贏了三年之約，來謝你三年前說的那一句話`]]),
            },
          },
          {
            text: hide.text,
            show: (s) => is('copied')(s) && play(s).how === 'jeer',
            out: { text: (s) => now(s, hide.out.text), effects: saw([['mind', -3]]) },
          },
          {
            text: '看輸了的那一個。',
            show: is('copied', 'won'),
            out: {
              text: (s) => (play(s).shen
                ? `${who(s).girl}的劍落在地上。她沒有去撿，站在那裡，像是在等人告訴她，接下來該做什麼。\n\n沈清歌走上台，把劍撿起來，拿袖子擦了擦，遞給她。\n\n「輸了。」${who(s).girl}說。\n\n「輸了。」沈清歌說，「回去吃飯。」`
                : `${who(s).girl}的劍落在地上。過了一會兒，她自己彎下腰，把劍撿起來，拿袖子擦了擦，走了。\n\n沒有人看見。大家都在看贏的那一個。`),
              effects: (s) => saw([['mind', 2], ['insight', 1], ...(play(s).shen ? [['favor', 'shen_qingge', 2]] : []), ['log', `又一回三年之約。你看的，是輸了的那一個`]]),
            },
          },
          // he did not come
          {
            text: '「什麼都可以。」',
            show: is('gone'),
            out: {
              text: (s) => join(
                '「什麼都可以。」她把這幾個字唸了一遍，好像頭一回看見它們擺在一起。',
                play(s).shen ? '「那就先回山。」沈清歌在台下說，「今天輪到你挑水。」\n\n她跳下台，走得很快。' : '她跳下台，往街上走。走了幾步，又折回來問你：「豆花攤，往哪一邊？」',
              ),
              effects: (s) => saw([['mind', 2], ['insight', 1], ['log', `三年之約，${who(s).boy}沒有來。${who(s).girl}問：那我今天做什麼？`]]),
            },
          },
          {
            text: '陪她站一會兒。',
            show: is('gone'),
            out: {
              text: '等不到熱鬧，人一個一個走了。最後只剩你們兩個。\n\n「其實，」她說，「我的劍練得很好。」\n\n她在空台上自己練了一趟。真的很好。練完了，沒有人喝采，她也沒有等，把劍一收，跳下台去了。',
              effects: (s) => saw([['mind', 2], ['insight', 2], ['log', `三年之約，${who(s).boy}沒有來。${who(s).girl}在空台上，自己練了一趟劍`]]),
            },
          },
          // a sword of his own making
          {
            text: '「那這算誰贏？」',
            show: is('bare'),
            out: {
              text: (s) => `底下也有人這麼問。\n\n${who(s).girl}把那把劍繫在腰上，把自己原來那一把解下來，遞給他：「你看看，哪裡打得不好。」\n\n${who(s).boy}拿指頭彈了一下，皺起眉：「淬火淬早了。」\n\n兩個人就站在台上，說起淬火來。人群等了一會兒，等不到別的，慢慢散了。`,
              effects: (s) => saw([['mind', 2], ['insight', 1], ['log', `三年之約，${who(s).boy}帶了一把自己打的劍去，${who(s).girl}說，比她那把好`]]),
            },
          },
          {
            text: '「好劍。」',
            show: is('bare'),
            out: {
              text: '「還差一點。」他說。\n\n「差哪裡？」\n\n他拿袖子把劍身上的指印擦掉，想了想。「差三十年。」',
              effects: (s) => saw([['insight', 2], ['log', `三年之約，${who(s).boy}帶了一把自己打的劍去。他說，還差三十年`]]),
            },
          },
          // two bowls
          {
            text: '過去坐下。',
            show: is('both'),
            out: {
              text: (s) => (bowls[play(s).up] || bowls.her)(s),
              effects: (s) => saw([['mind', 3], ['insight', 1], ['log', `三年之約，台上沒有人。${who(s).boy}和${who(s).girl}在豆花攤上，一人一碗`]]),
            },
          },
          {
            text: '不打擾他們。',
            show: is('both'),
            out: {
              text: '你從攤子後頭繞了過去。走出很遠，還聽得見他們在爭。\n\n「加糖不加錢。」攤上的人說。\n\n「那加鹽呢？」',
              effects: (s) => saw([['mind', 3], ['log', `三年之約，台上沒有人。${who(s).boy}和${who(s).girl}在豆花攤上，爭該放糖還是放鹽`]]),
            },
          },
        ];
      },
    },
  },
};

// ── 林塵, afterwards ──

/** The last of them that is over (its three years, and the month of them). */
export function lastPlay(s) {
  for (let k = copyOf(s); k >= 1; k--) if (playSeen(s, k) && s.day >= pactDays(k)[1]) return k;
  return 0;
}

const LIN_AFTER = {
  copied: () => join(
    '林塵坐在院子裡。他左手的手指上，有一圈比別處白。',
    '「我去看了。」他說，「站在最後面。」',
    '「怎麼樣？」\n\n「一劍。」林塵說，「他收劍的時候，我的手也動了一下。」',
    '他把那隻手翻過來，看了看。「那一劍，我練了三年。」他說，「我一直以為，是我的。」',
  ),
  won: (s) => join(
    '林塵坐在院子裡。他左手的手指上，有一圈比別處白。',
    '「我去看了。」他說，「站在最後面。他贏了，回頭去謝一個人，說那個人三年前，替他說過一句話。」',
    flag(s, 'lin_defended') ? '他看著你。\n\n「那年也有一個人，替我說過話。」他說，「是你，還是寫在紙上的？」' : '他想了一會兒。\n\n「那年沒有人替我說話。」他說，「我一直在想，那個位置，是不是本來該有人的。」',
  ),
  bare: (s) => (flag(s, 'lin_ring_thrown')
    ? join(
      '林塵坐在門檻上，削一根木頭。',
      '「他給我寫了信。」他說，「問淬火的事。」\n\n「你懂淬火？」\n\n「不懂。」林塵說，「我回信說不懂。過了一個月，他又寫了一封來，說他想通了。」',
      '他把木頭翻了一面。「我大概，」他說，「就是他師父了。」',
    )
    : join(
      '林塵坐在院子裡，手上的黑戒指戴得很緊。',
      '「我去看了。」他說，「她把那把劍抽出來的時候，我在底下想：原來，還可以這樣。」',
      '「它呢？」你看著那枚戒指。\n\n「生氣了。」林塵說，「三年沒有跟我說話。」\n\n他好像覺得，這樣很好。',
    )),
  gone: () => join(
    '林塵坐在院子裡，看著自己的手。',
    '「他沒有去。」他說。\n\n「沒有。」',
    '他想了很久。\n\n「我那時候，」林塵說，「從來沒有想過，可以不去。」',
  ),
  both: () => join(
    '林塵坐在院子裡。',
    '「他們在吃豆花。」他說，「我去看了，站在巷子口。」\n\n他很久沒有說話。',
    '「青石鎮的豆花，」他忽然問，「還是三文？」\n\n「三文。」\n\n「那我請得起。」林塵說。',
  ),
};

const LIN = {
  id: 'cp_lin',
  trigger: 'visit',
  npc: 'lin_chen',
  priority: 8,
  cond: (s) => !!lastPlay(s) && (copyBook(s).lin || 0) < lastPlay(s),
  title: '林塵',
  steps: {
    start: {
      effects: [(s, ctx) => { ctx.end = pactAs(s, lastPlay(s)); copyBook(s).lin = lastPlay(s); }],
      text: (s, ctx) => LIN_AFTER[ctx.end](s),
      choices: [
        {
          text: '「是我。」',
          show: (s, ctx) => ctx.end === 'won' && flag(s, 'lin_defended'),
          out: { text: '他點了點頭。\n\n「那就好。」林塵說。', effects: [['favor', 'lin_chen', 8], ['mind', 2], ['sysexp', 8], ['log', '林塵問，那年替他說話的，是你，還是寫在紙上的。你說，是我']] },
        },
        {
          text: '陪他坐一會兒。',
          out: { text: '你們坐著，看院子裡的影子一點一點移過去。誰也沒有急著說下一句。', effects: [['favor', 'lin_chen', 3], ['mind', 1], ['insight', 1], ['sysexp', 6], ['log', '跟林塵說起青石鎮的那一場']] },
        },
        { text: '走了。', out: { effects: [['favor', 'lin_chen', 1]] } },
      ],
    },
  },
};

// ── 沈清歌, afterwards (a question more on her card: onward.js) ──

const SHEN_AFTER = {
  copied: '「在後山。」沈清歌說。\n\n「練劍？」\n\n「挑水。」她說，「輸了那天，她問我，那些話是誰教她說的。我說，我也想問。」\n\n她往後山看了一眼。「後來她不問了。她說，下一句，她自己想。」',
  bare: '「天天擦那把劍。」沈清歌說，「我問她，是不是捨不得用。」\n\n「她怎麼說？」\n\n「她說，不是。是還沒有看見什麼值得砍的。」\n\n她想了想，又說：「我也沒有看見。」',
  gone: '「那天回來，她問我做什麼。我說挑水。」沈清歌說，「第二天又問，我又說挑水。第七天，她沒有問，自己把水挑了。」\n\n「後來呢？」\n\n「第八天，她說今天不想挑。」沈清歌說，「這個弟子，我收對了。」',
  both: '「初一十五下山，吃豆花。」沈清歌說。\n\n「一個人？」\n\n「兩碗。」她說。',
};
/** 「顧晚呢？」 */
export const askGirl = {
  text: (s) => (castOf(lastPlay(s)).girl === '沈清歌' ? '「另外那個沈清歌呢？」' : `「${castOf(lastPlay(s)).girl}呢？」`),
  show: (s) => !!playSeen(s, lastPlay(s))?.shen && (copyBook(s).girl || 0) < lastPlay(s),
  out: {
    text: (s) => SHEN_AFTER[{ won: 'copied' }[pactAs(s, lastPlay(s))] || pactAs(s, lastPlay(s))],
    effects: [(x) => { copyBook(x).girl = lastPlay(x); }, ['favor', 'shen_qingge', 3], ['mind', 1], ['insight', 1], ['sysexp', 6], ['log', '跟沈清歌說起她收的那個弟子']],
  },
};

// ── and at the end of it, a sentence ── (played out in the street first: world/twice.js)

const voice = (s) => (s.sys?.bound ? TWICE.voice[flag(s, 'sys_awakened') ? 1 : 0] : null);
const taOf = (ctx) => (ctx?.data?.look === 'woman' ? '她' : '他');
const EGGS = {
  id: 'cp_twice',
  trigger: 'scheduled',
  title: TWICE.title,
  text: (s, ctx) => TWICE.text(taOf(ctx)),
  choices: TWICE.says.map(([text, answer, told]) => ({
    text: (s, ctx) => text(taOf(ctx)),
    out: {
      text: (s, ctx) => join(answer(taOf(ctx)), `${TWICE.still}${HUSH[s.player.loc] || ''}${TWICE.think}`, voice(s)),
      effects: (s) => [
        (x) => {
          copyBook(x).said = { day: x.day, at: x.player.loc, told };
          // (and for some seconds so they do)
          x.world.hush = true;
        },
        ['insight', 3], ['mind', 3], ['sysexp', 30],
        ['log', `${NODES[s.player.loc]?.name || ''}的街上，一個不認識的人把同一句話說了兩遍，自己發現了：「${EGG}」`],
      ],
    },
  })),
};

export default [BREAKUP, TEST, RING, PACT_CARD, LIN, EGGS];
