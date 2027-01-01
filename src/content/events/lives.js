// (3.1) 換代's cards (docs/3.1重抄做法.md 一): the first night the book stirs, the letters, the goodbye, the last night,
// what is handed on, the graves, and 「這些年」 when you come out after years. The words of each of them are in
// content/lives.js; who goes and when is world/lives.js.

import { flag } from '../helpers.js';
import { DAYS_PER_YEAR, cnNum, dateOf } from '../../core/calendar.js';
import { byeDay, dyingNow, goes, goneAs, leftFor, livesOf, openWith } from '../../world/lives.js';
import { HEIRS, whoNow } from '../../world/heirs.js';
import { cnCount, ownOf, placeName, yearWords } from '../../world/tianqing.js';
import { lampLin, lastWord, letterFrom, letterLines } from '../lives.js';
import { atWork, keeper } from '../../world/fan.js';
import { DESK } from '../fan.js';
import { lookAgain } from './dao.js';

/**
 * Everyone who goes, and who may have something of theirs to hand you afterwards. (Written out here: nothing may be asked
 * of the other tables while the files are still loading one another. tests/heirs.test.js holds them together.)
 */
export const WHO = {
  bing_sou: ['h_ming'], huo_bao: ['h_bao'], a_lan: ['h_lang'], gu_yuan: [],
  lao_qin: ['h_sui'], song_fuzi: ['h_bei'], liao_kong: ['h_deng'], yue_niang: ['h_yi'], kang_tuotou: ['h_tuo'],
  yan_bo: ['h_zhai'], a_shan: ['h_lie'], a_luo: ['h_gu'], han_san: ['h_ling'],
  sun_zg: ['h_chun'], song_he: ['a_tu', 'h_guan'], a_tu: ['h_guan'],
  shangguan_jin: ['h_sg'], xie_xuanlang: ['h_xie'], shigu: ['h_mao'], deng_sou: ['h_ta', 'lin_chen'],
};

const awake = (s) => flag(s, 'sys_awakened');
const voice = (s, plain, his) => (!s.sys?.bound ? '' : awake(s) ? his : plain);
const join = (...parts) => parts.flat().filter(Boolean).join('\n\n');
const nameOf = (s, id) => s.npcs[id].name;
/** Until six in the morning, from now. */
const toDawn = (s) => (30 - (s.tod ?? 20)) % 24 || 24;

/** What they put in your hand: kept (the people page says so), and whatever goes with it. */
const handed = (s, id) => {
  const gift = lastWord(s, id, 'gift') || [];
  const what = lastWord(s, id, 'keep');
  return [['chip', `留給你的：${what}`, 'good'], (x) => { livesOf(x).keep[id] = what; }, ...gift];
};

// ── the first of them all ──

const FIRST = {
  id: 'lv_first',
  trigger: 'scheduled',
  once: true,
  title: '停了很久的字',
  steps: {
    start: {
      text: (s) =>
        join(
          '夜裡，你忽然醒了。',
          '沒有聲音吵醒你。只是覺得哪裡不一樣了：像一間住了很多年的屋子，牆角有一座停了的鐘，你早就不記得它在那裡。剛才，它走了一下。',
          voice(
            s,
            '叮——檢測到命簿異動：有幾行停了很久的字，開始往下走了。\n\n叮——補充：那幾行，寫的都是「等」。',
            '叮——檢測到命簿異動：有幾行停了很久的字，開始往下走了。\n\n叮——補充：那幾行，寫的都是「等」。\n\n「它想起來了。」玄微說。\n\n「想起什麼？」\n\n「想起來，有些人早就該走了。」'
          ),
          voice(
            s,
            '叮——說明：寫他們在等，等的那件事卻一直沒有演到，他們就一直走不了。如今這幾行，要一行一行走到底了。\n\n叮——說明：宿主認得的人，會一個一個老去。一次一個。走以前，會有消息來。',
            '「它寫了他們在等，」他說，「等的那件事一直沒有演到，他們就一直走不了。現在它要把這幾行，一行一行走完。」\n\n「都是些什麼人？」\n\n「你認得的人。」他說，「一次一個。誰的那一行快到底了，他自己心裡有數，會給你消息。」'
          ),
        ),
      choices: [
        {
          text: '「攔得住嗎？」',
          out: {
            text: (s) =>
              voice(
                s,
                '叮——攔不住。\n\n叮——補充：老去不是命簿寫的。命簿只是一直忘了讓他們老。',
                '「攔不住。」玄微說，「老，不是它寫的。它只是一直忘了讓他們老。」\n\n他想了想，又說：「這一回，不算它害人。算它還帳。」'
              ),
            next: 'after',
          },
        },
        {
          text: '「我該做什麼？」',
          out: {
            text: (s) =>
              voice(
                s,
                '叮——無任務。\n\n叮——建議：去坐一坐。',
                '「沒有什麼該做的。」玄微說，「來得及，就去坐一坐。來不及，也沒有人會怪你。」\n\n「跟你有事沒做完的，會多等你一陣子。」他說，「別讓人家等太久。」'
              ),
            next: 'after',
          },
        },
      ],
    },
    after: {
      text: '你躺了一會兒，睡不著，坐了起來。\n\n天快亮了。遠處有人家的雞在叫。',
      choices: [
        {
          text: '等天亮。',
          out: { effects: [['sysexp', 30], ['log', '命簿上停了很久的幾行字，開始往下走了：認得的人會一個一個老去，走以前會有消息來']] },
        },
      ],
    },
  },
};

// ── the letters ──

/** Who puts it in your hand, by where you are. */
const BRINGS = {
  donghuang: '一個貨郎在路上攔住你，從擔子底下翻出一封信：「你的。換過四個人的手了，總算沒有丟。」',
  nanling: '一個揹竹簍的採藥人朝你招手，從簍子裡摸出一封信：「上頭說，交給一個不怕瘴氣的。我看就是你了。」',
  ximo: '一隊駱駝從旁邊走過去。最後那個駝夫回過頭，朝你丟來一個油紙包：「你的信！」人已經走遠了。',
  beiyuan: '一個獵人踩著雪走過來，從皮襖裡掏出一封信。信是溫的。「揣著走的。」他說，「不然墨會凍住。」',
  zhongzhou: '上官商棧的一個夥計找到你，手裡捏著一封信：「託了三個人，才找到你。」',
  tianyan: '上官商棧的一個夥計在街上找到你，手裡捏著一封信：「託了三個人，才找到你。」',
  wuhai: '一條漁船從旁邊過去，船上的人拿竹竿挑著一封信，遞了過來：「在船上壓了半個月了！」',
  guixu: '一條小船靠過來，船上的人把一封信塞給你，看了看四周的海，一刻也不肯多待，掉頭就走了。',
  tianqing: '送信的人只肯走到這裡。他把信壓在一塊石頭底下，遠遠地朝你喊了一聲，轉身就跑了。',
};
function brings(s, from = null) {
  // (3.1) …or to the shop you work in (world/fan.js): from the very one who keeps it, he hands it to you himself
  const shop = atWork(s);
  if (shop) {
    const k = keeper(s, shop);
    if (from && k.id === from) return `${k.name}從袖子裡摸出一封信。「寫給你的。」${k.ta}說，「寫完了才想起來，你就在前頭。」`;
    return `有人把一封信擱在${DESK[shop]}：「你的。換過四個人的手了，總算沒有丟。」`;
  }
  return BRINGS[s.world?.map || 'donghuang'] || BRINGS.donghuang;
}

const LETTER = {
  id: 'lv_letter',
  trigger: 'scheduled',
  title: (s, ctx) => letterFrom(s, ctx.data.id),
  text: (s, ctx) => {
    const { id } = ctx.data;
    const n = s.npcs[id];
    if (!n.alive) {
      return join(
        brings(s),
        letterLines(s, id),
        `信在路上走了太久。\n\n送信的人說，寫信的人，已經走了。`,
      );
    }
    return join(
      brings(s, id),
      letterLines(s, id),
      `署名是${n.name}。`.replace('是燈叟', '的地方沒有字'),
      openWith(s, id)
        ? voice(s, `叮——已記下：${placeName(n.loc)}，${n.name}。你們之間還有一件事沒有做完，對方會等。最久三年。`, `「${n.name}還在等你做完一件事。」玄微說，「那就不只一年。三年。再久，等不了了。」`)
        : voice(s, `叮——已記下：${placeName(n.loc)}，${n.name}。這一行，還有一年左右。`, `「還有一年左右。」玄微說，「它寫得不快。」`),
    );
  },
  choices: [
    {
      text: '把信收好。',
      out: {
        effects: (s, ctx) => [['mind', 1], ['log', `${letterFrom(s, ctx.data.id)}：${nameOf(s, ctx.data.id)}的那一行，快要走到底了`]],
      },
    },
  ],
};

// ── the goodbye: one card for each (they are visited as they always were) ──

const sat = (s, id) => byeDay(s, id) != null;

const byeOf = (id) => ({
  id: `lv_bye_${id}`,
  trigger: 'visit',
  npc: id,
  priority: 60,
  cond: (s) => dyingNow(s) === id,
  title: (s) => lastWord(s, id, 'title'),
  steps: {
    start: {
      text: (s, ctx) => {
        if (ctx.sat) {
          return join(
            `你們又坐了一會兒。${nameOf(s, id)}沒有趕你走，也沒有留你。`,
            openWith(s, id) ? '' : voice(s, '叮——這一行，快走到底了。宿主若是留下，就是今晚。', '「快走到底了。」玄微說，「你要是留下，就是今晚。」'),
          );
        }
        return lastWord(s, id, s.seen[`lv_bye_${id}`].n > 1 ? 'again' : 'first');
      },
      choices: [
        {
          text: (s) => lastWord(s, id, 'ask'),
          show: (s) => !sat(s, id),
          out: {
            text: (s) => lastWord(s, id, 'talk'),
            effects: (s, ctx) => [
              ...handed(s, id),
              (x) => {
                livesOf(x).bye[id] = x.day;
                ctx.sat = true;
              },
              ['favor', id, 5], ['mind', 3], ['sysexp', 30],
              ['log', `去見了${nameOf(s, id)}`],
            ],
            // (read as it was while you sat there: some of it hangs on what you have, and have not, brought)
            before: true,
            next: 'start',
          },
        },
        {
          text: '今晚不走了。',
          show: (s) => sat(s, id),
          need: (s) => (openWith(s, id) ? lastWord(s, id, 'todo') : null),
          out: { goto: 'lv_night' },
        },
        { text: '說點別的。', other: true, out: {} },
        { text: '改天再來。', out: {} },
      ],
    },
  },
});

/** Their last night: you stayed (or were called, and came). */
const NIGHT = {
  id: 'lv_night',
  trigger: 'scheduled',
  title: (s, ctx) => lastWord(s, ctx.npcId, 'title'),
  steps: {
    start: {
      text: (s, ctx) => {
        const id = ctx.npcId;
        return join(
          // (you had not come before tonight: what they meant to give you, they give you now)
          livesOf(s).keep[id] ? '' : `${nameOf(s, id)}看見你來了，沒有問你怎麼這麼晚。\n\n有一樣東西，早就擱在手邊了，放到了你的手裡：${lastWord(s, id, 'keep')}。`,
          lastWord(s, id, 'last'),
        );
      },
      choices: [
        {
          text: '天亮了。',
          out: {
            text: (s, ctx) => lastWord(s, ctx.npcId, 'dawn'),
            effects: (s, ctx) => {
              const id = ctx.npcId;
              return [
                ...(livesOf(s).keep[id] ? [] : handed(s, id)),
                (x) => { goes(x, id, 'with'); },
                ['hours', toDawn(s)],
                ['mind', 5], ['insight', 1], ['sysexp', 40],
                ['log', `陪${nameOf(s, id)}坐了一夜。天亮的時候，人走了`],
              ];
            },
          },
        },
      ],
    },
  },
};

/** You are there, on the day itself. */
const CALLED = {
  id: 'lv_called',
  trigger: 'scheduled',
  cond: (s) => !!dyingNow(s),
  title: '有人來找你',
  text: (s, ctx) => {
    const n = s.npcs[ctx.data.id];
    return `有人跑著來找你，跑得喘不過氣。\n\n「${n.name}……」那人扶著膝蓋，「${n.name}說，就是今天晚上了。問你要不要過去坐坐。」`;
  },
  choices: [
    {
      text: '跟著去。',
      out: { effects: [(s, ctx) => { ctx.npcId = ctx.data.id; ctx.goto = s.npcs[ctx.data.id].alive ? 'lv_night' : null; }] },
    },
    {
      text: '「替我說一聲，我不過去了。」',
      out: { text: '那人看了你一會兒，點點頭，走了。\n\n那天夜裡沒有風。' },
    },
  ],
};

// ── you did not come: whoever is there now has it for you ──

const lateOf = (id, by) => ({
  id: `lv_late_${id}${by === WHO[id][0] ? '' : `_${by}`}`,
  trigger: 'visit',
  npc: by,
  priority: 55,
  cond: (s) => leftFor(s, id) && (by !== 'lin_chen' || (lampLin(s) && s.npcs.lin_chen.of === 'deng_sou')),
  title: '留給你的',
  text: (s) => {
    const n = s.npcs[by];
    // (whoever it was given to has gone in their turn: it has come down from hand to hand)
    if (n.heir && n.gen > 1) {
      return join(
        `${n.name}從櫃子最裡面找出一個布包，上頭積了一層灰。`,
        `「這是上一個人交給我的。」${n.name}說，「上一個人說，是再上一個人交代的：有一個人要是來了，把這個給他。」`,
        `「我問，怎麼知道是哪一個。」\n\n${n.name}看了看你的臉，又看了看布包。\n\n「說是，來了你就知道。」`,
        `布包裡是${lastWord(s, id, 'keep')}。`,
      );
    }
    return lastWord(s, id, 'late');
  },
  choices: [
    {
      text: '收下。',
      out: { effects: (s) => [...handed(s, id), ['mind', 2], ['sysexp', 15], ['log', `${s.npcs[by].name}把${nameOf(s, id)}留下的東西給了你`]] },
    },
  ],
});

// ── the graves ──

const POURED = [
  '你倒了一杯酒在地上。土很乾，一下子就喝完了。',
  '你把墳上的草拔了幾根，又覺得長著也好，就沒有再拔。',
  '你站了一會兒，說了幾句話。都是些不要緊的話。',
  '你想了想，還有什麼話沒有說。好像都說過了。',
  '你蹲下來，把歪了的木牌扶正。過了一會兒，它又歪了回去。',
];
/** Those who kept the place after them, and lie here too. */
const beside = (s, id) => {
  const names = WHO[id].flatMap((h) => (s.vars.lives?.kin?.[h] || []));
  if (!names.length || HEIRS[WHO[id][0]]?.realm === 2) return '';
  return `旁邊又多了${cnCount(names.length)}座，新一點：${names.slice(-4).join('，')}。`;
};
// (the two who might have gone from either of two places have a grave in each: maps/ximo.js, maps/beiyuan.js, places.js)
const TWICE = { gr_liao_kong_yq: 'liao_kong', gr_gu_yuan_ht: 'gu_yuan' };
export const grOf = (ctx) => TWICE[ctx.data.poi] || ctx.data.poi.slice(3);

const GRAVE = {
  id: 'lv_grave',
  trigger: 'explore',
  poi: [...Object.keys(WHO).map((id) => `gr_${id}`), ...Object.keys(TWICE)],
  title: (s, ctx) => lastWord(s, grOf(ctx), 'graveName') || `${nameOf(s, grOf(ctx))}的墳`,
  text: (s, ctx) => {
    const id = grOf(ctx);
    return join(lastWord(s, id, 'grave'), id === 'deng_sou' ? '' : beside(s, id));
  },
  choices: [
    {
      text: (s, ctx) => `${lastWord(s, grOf(ctx), 'graveVerb') || '祭拜'}。`,
      show: (s, ctx) => livesOf(s).wept?.[grOf(ctx)] == null,
      out: {
        text: (s, ctx) => {
          const id = grOf(ctx);
          if (id === 'deng_sou') return '海上有一條船，走得很慢。你看著它，從左邊走到右邊，走了一個下午。';
          return join(ownOf(id, POURED), goneAs(s, id)?.how === 'none' ? '你來晚了。可是這裡的人，好像也不急。' : '');
        },
        effects: (s, ctx) => [
          (x) => { (livesOf(x).wept ||= {})[grOf(ctx)] = x.day; },
          ['mind', 3], ['sysexp', 10],
          ['log', `在${placeName(s.player.loc)}，看了${nameOf(s, grOf(ctx))}`],
        ],
      },
    },
    // (3.1) from 元嬰 on, whom you saw off: their face (events/dao.js)
    lookAgain('farewell'),
    { text: '站一會兒，走開。', out: {} },
  ],
};

// ── 「這些年」 ──

/** One line of what happened while you sat. */
function yearLine(s, x) {
  if (x.kind === 'turn') return `${HEIRS[x.id].post}的${x.name}走了，換成了${x.next}。`;
  if (x.kind === 'gone') {
    const now = whoNow(s, x.id);
    const post = HEIRS[now?.id]?.post;
    return `${nameOf(s, x.id)}走了。${post ? `現在${post}的，是${now.name}。` : now?.of === x.id ? `現在點燈的，是${now.name}。` : ''}`;
  }
  return x.text || '';
}

const YEARS = {
  id: 'lv_years',
  trigger: 'scheduled',
  title: '這些年',
  steps: {
    start: {
      text: (s, ctx) => {
        const { from, days, letters } = ctx.data;
        const log = livesOf(s).log.filter((x) => x.day > from);
        const n = Math.floor(days / DAYS_PER_YEAR);
        const shown = log.slice(-9);
        return join(
          `你在裡面坐了${cnCount(n)}年。`,
          log.length ? '這些年——' : '',
          shown.map((x) => `・${yearWords(dateOf(x.day).year).replace('天元', '')}，${yearLine(s, x)}`).join('\n'),
          log.length > shown.length ? `（更早的，還有${cnNum(log.length - shown.length)}件，在見聞的傳聞裡。）` : '',
          letters.length ? `門縫底下塞著${letters.length === 1 ? '一封信' : `${cnCount(letters.length)}封信，最底下的一封已經發黃了`}。` : '',
        );
      },
      choices: [
        { text: '把信拆開看。', show: (s, ctx) => ctx.data.letters.length > 0, out: { effects: [(s, ctx) => { ctx.at = 0; }], next: 'letter' } },
        { text: '走出去看看。', out: { effects: [['mind', 1]] } },
      ],
    },
    letter: {
      text: (s, ctx) => {
        const id = ctx.data.letters[ctx.at];
        const n = s.npcs[id];
        return join(
          `${letterFrom(s, id)}。`,
          letterLines(s, id),
          n.alive ? `信上的日子，是${since(s, id)}。` : `信上的日子，是${since(s, id)}。${n.name}已經走了。`,
        );
      },
      choices: [
        { text: '下一封。', show: (s, ctx) => ctx.at < ctx.data.letters.length - 1, out: { effects: [(s, ctx) => { ctx.at += 1; }], next: 'letter' } },
        {
          text: '把信收起來。',
          show: (s, ctx) => ctx.at >= ctx.data.letters.length - 1,
          out: { effects: (s, ctx) => [['mind', 2], ['log', `閉關出來，門縫底下有${cnCount(ctx.data.letters.length)}封信`]] },
        },
      ],
    },
  },
};
/** How long ago a letter was written. */
function since(s, id) {
  const at = livesOf(s).letters.find((x) => x.id === id)?.day ?? s.day;
  const y = Math.floor((s.day - at) / DAYS_PER_YEAR);
  return y < 1 ? '這幾個月的' : `${cnCount(y)}年前的`;
}

export default [
  FIRST,
  LETTER,
  ...Object.keys(WHO).map(byeOf),
  NIGHT,
  CALLED,
  ...Object.entries(WHO).flatMap(([id, by]) => by.map((h) => lateOf(id, h))),
  GRAVE,
  YEARS,
];
