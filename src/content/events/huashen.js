// (3.2) What goes into 化神丹 (docs/3.2化神做法.md 六; the rules: world/huashen.js): the lotus of 雲夢大澤, in flower one
// summer in three, and the old 黿 that lies by it (ym_lotus); the fisher's wall, where each of those summers is cut (ym_wall);
// and the ring of hair picked up out of the light in 蠹穴 (mai_got: world/maiwang.js). The 丹方 is under 雲娘's kettle
// (events/houmen.js).
//
// The 黿 wants what is in the middle of the flower. Every lotus in the marsh is one it has planted — it eats the seeds, and
// walks off. So there is a way to part with it for each way of picking: driven off; waited out; or the petals yours, the heart
// of it its own. And it remembers which it was.

import { flag } from '../helpers.js';
import { bloomAt, bloomWords, hsdState, LOTUS, pickBloom } from '../../world/huashen.js';

const YM = ['yunmeng'];
const join = (...parts) => parts.flat().filter(Boolean).join('\n\n');
const night = (s) => s.tod >= 19.5 || s.tod < 5;
const voice = (s, plain, his) => (!s.sys?.bound ? '' : flag(s, 'sys_awakened') ? his : plain);

/** How you and it parted the last time: 'shared' | 'took' | 'fought' (undefined: you have never met). */
const last = (s) => s.vars.hsd?.yuan;
const friend = (s) => last(s) === 'shared';
const wary = (s) => last(s) === 'took' || last(s) === 'fought';

/** Hours from now to the next time it is h o'clock. */
const until = (s, h) => (((h - s.tod) % 24) + 24) % 24 || 24;
/** …to the next noon but one's own: the day after this, in the middle of it. */
const noonNext = (s) => 24 - s.tod + 12;

const FLOWER = ['item', 'xuanlian_hua', 1];
const LEAVES = ['item', 'jiuye_lotus', 3];
const picks = (how) => (s) => pickBloom(s, how);
/** The petals, and its heart left standing. */
const petals = (mind, ...more) => [picks('shared'), FLOWER, ['mind', mind], ['sysexp', 25], ...more];
/** All of it. */
const all = (how, mind, ...more) => [picks(how), FLOWER, LEAVES, ['mind', mind], ['sysexp', 15], ...more];

const FLOWERING = (s) => `黑的水面上，開著一朵花。\n\n九片葉子平平地貼著水，黑得發亮。花是白的，${night(s) ? '自己亮著，照得見水底下的泥' : '白得不像是長在泥裡的'}。整個岸邊都是香的。`;

const PETALS_ONLY = '只摘花瓣。蓮蓬留給牠。';
const ALL_OF_IT = '連葉子帶蓮蓬，一起摘走。';
const LEAVE_IT = '不摘了。';

const ymLotus = {
  id: 'ym_lotus',
  trigger: 'explore',
  poi: LOTUS.map((_, k) => `ym_lotus_${k}`),
  nodes: YM,
  priority: 10,
  cond: (s) => bloomAt(s) != null,
  title: '開花的玄蓮',
  steps: {
    start: {
      text: (s) =>
        join(
          FLOWERING(s),
          friend(s)
            ? '花旁邊那塊大石頭，睜開了一隻眼睛。牠認得你。\n\n牠往旁邊挪了一步。'
            : wary(s)
              ? '那塊大石頭，這一回沒有伏在旁邊。牠整個橫在花和你的中間，兩隻眼睛都睜著。\n\n牠也記得你。'
              : '花旁邊伏著一塊大石頭，背上長著青苔，還長著一棵很小的柳樹。\n\n你走近一步。石頭睜開了眼睛。\n\n牠看了你一眼，又轉回去看花。牠看的不是花瓣。是花心裡，那個青青的蓮蓬。',
          last(s)
            ? ''
            : voice(s, '叮——九葉玄蓮，盛開。旁邊的石頭，有心跳。', '「……還是牠。」他說，「我來的那一年，牠只有臉盆那麼大。」'),
        ),
      choices: [
        {
          text: '拔劍，把牠趕走。',
          show: (s) => !friend(s),
          check: { kind: 'power', diff: 2000 },
          fight: (ctx, s) => ({ foes: [['lao_yuan', 1]], at: bloomAt(s) == null ? undefined : [LOTUS[bloomAt(s)].yuan] }),
          ok: {
            text: '水一直漫到牠背上那棵柳樹的樹根。牠停了一下，回頭看了一眼花。\n\n然後水合上了。',
            next: 'won',
          },
          fail: {
            text: '你醒來的時候，半個人陷在泥裡。\n\n老黿還伏在原來的地方，看著花。牠背上那棵柳樹，一片葉子也沒有掉。',
            effects: [['hurt', 2, '死在雲夢大澤的老黿嘴裡'], ['log', '在雲夢大澤，被守著玄蓮的老黿打進了泥裡']],
          },
        },
        {
          text: '指一指花瓣，再指一指蓮蓬。',
          show: (s) => !friend(s),
          out: {
            before: true,
            text: (s) =>
              wary(s)
                ? '你在牠對面坐了下來。\n\n第一天，牠看著你。第二天，牠看著你。第三天下了一場雨，牠沒有動，你也沒有動。\n\n第七天早上，牠轉過頭去，看花了。\n\n你摘了花瓣。蓮蓬，你沒有碰。'
                : `你指了指花瓣，又指了指自己。你指了指蓮蓬，又指了指牠。\n\n老黿看著你的手指，一直看到${night(s) ? '天亮' : '天黑'}。\n\n牠往旁邊挪了一步。\n\n你把花瓣一片一片摘下來，放進盒子裡。蓮蓬立在水上，光禿禿的。老黿伸長了脖子，把它整個咬了下來，慢慢地嚼。\n\n嚼到一半，牠停住，吐出一顆蓮子，用鼻子推到你腳邊。`,
            effects: (s) =>
              wary(s)
                ? [['days', 7], ...petals(4, ['log', '在老黿對面坐了七天。花瓣歸你，蓮蓬歸牠'])]
                : [['hours', until(s, night(s) ? 6 : 20)], ...petals(5, ['item', 'xuan_lianzi', 1], ...(flag(s, 'yuan_seed') ? [] : [['flag', 'yuan_seed'], ['attr', 'xinxing', 1]]), ['log', '雲夢大澤的玄蓮開了。花瓣歸你，蓮蓬歸那隻老黿'])],
          },
        },
        {
          text: '等牠走開。',
          show: (s) => !last(s),
          out: {
            text: '你在岸上坐了下來。牠看花，你看牠。\n\n第二天中午，太陽曬透了牠的背。牠打了一個呵欠，嘴裡是粉紅色的。牠慢慢地轉過身，走進水裡去了。\n\n水面合上了。岸上只剩下你，和一朵花。',
            effects: (s) => [['hours', noonNext(s)]],
            next: 'alone',
          },
        },
        {
          text: '摘花瓣。',
          show: (s) => friend(s),
          out: {
            text: '你把花瓣一片一片摘下來。老黿在旁邊等著。\n\n你摘完了，牠才伸長了脖子，把蓮蓬咬下來，慢慢地嚼。嚼到一半，牠停住，吐出一顆，用鼻子推到你腳邊。\n\n跟上一回一樣。',
            effects: [['hours', 2], ...petals(3, ['item', 'xuan_lianzi', 1], ['log', '又跟老黿分了一朵玄蓮'])],
          },
        },
        {
          text: ALL_OF_IT,
          show: (s) => friend(s),
          out: {
            text: '你連花帶葉，連蓮蓬，一起摘了下來。\n\n老黿沒有動。牠伏在那裡，看著你手裡的蓮蓬。\n\n你走出很遠，回頭看了一眼。牠還朝著那塊空了的水。',
            effects: all('took', -6, ['hours', 1], ['log', '當著老黿的面，把玄蓮連蓮蓬一起摘走了']),
          },
        },
        { text: '走開。', out: {} },
      ],
    },
    won: {
      text: '花還開著。打了這麼久，一片花瓣也沒有掉。\n\n水底下有兩個亮點，隔得很開，朝著你這邊。',
      choices: [
        {
          text: ALL_OF_IT,
          out: {
            text: '你連花帶葉，連蓮蓬，一起摘了下來。\n\n水底下那兩個亮點，過了很久才暗下去。',
            effects: all('fought', -3, ['log', '打退了雲夢大澤的老黿，摘走了牠守著的玄蓮']),
          },
        },
        {
          text: PETALS_ONLY,
          out: {
            text: '你把花瓣一片一片摘下來。蓮蓬立在水上，光禿禿的。\n\n水底下那兩個亮點，動了一下。',
            effects: petals(3, ['log', '打退了老黿，只摘了花瓣，把蓮蓬留給了牠']),
          },
        },
        { text: LEAVE_IT, out: { text: '你收了劍，走開了。\n\n走出一段路，身後有水聲。牠又爬上來了。' } },
      ],
    },
    alone: {
      text: '蓮蓬在花心裡，青青的。你數了數，三十三顆。\n\n你知道牠會回來。',
      choices: [
        {
          text: PETALS_ONLY,
          out: {
            text: '你把花瓣一片一片摘下來。蓮蓬立在水上，光禿禿的。\n\n走出一段路，你聽見身後有水聲。然後是嚼東西的聲音，嚼得很慢。',
            effects: petals(4, ['log', '等老黿走開，摘了玄蓮的花瓣，把蓮蓬留給了牠']),
          },
        },
        {
          text: ALL_OF_IT,
          out: {
            text: '你連花帶葉，連蓮蓬，一起摘了下來。\n\n走出很遠，你回頭看了一眼。水邊多了一塊石頭，朝著原來有花的地方。',
            effects: all('took', -4, ['log', '等老黿走開，把玄蓮連蓮蓬一起摘走了']),
          },
        },
        { text: LEAVE_IT, out: { text: '你沒有碰它，走開了。\n\n走出一段路，身後有水聲。牠回來了。' } },
      ],
    },
  },
};

/** You have been shown the wall before (s.seen counts this time too). */
const known = (s) => (s.seen.ym_wall?.n || 0) > 1;

const ymWall = {
  id: 'ym_wall',
  trigger: 'explore',
  poi: 'ym_hut',
  nodes: YM,
  cond: (s) => flag(s, 'ym_heard'),
  title: '漁屋',
  text: (s) => {
    const b = bloomWords(s);
    return join(
      known(s)
        ? '補網的人看見你，往屋裡指了指：「又來數了？」'
        : '「往裡走的人，有問蛟的，有問花的。」補網的人看了你一眼，「問花的，進來看。」\n\n屋裡的牆是黑的，煙燻的。從地上到梁上，刻滿了道道，一道旁邊一個字：北、南、東、西。\n\n「玄蓮開花的年份。」那個人說，「我們家，一半是打魚，一半是數這個。一株一百年開一回。澤裡一共三十三株，算下來，三年輪到一株。」',
      b.now
        ? `「${b.when}這一株，在${b.where}，現在就開著。」那個人說，「八月底謝。」`
        : b.when === '今年'
          ? `「今年夏天，${b.where}，有一株。」那個人說，「六月開，八月底謝。」`
          : `那個人用指頭順著牆摸過去，停在一道新的刻痕上。「下一株，${b.when}夏天，${b.where}。六月開，八月底謝。」`,
      known(s)
        ? ''
        : `「旁邊有一塊石頭。」那個人又說，「不是石頭。」\n\n「牠守著花？」\n\n「牠等蓮子。」那個人低下頭，接著補網，「澤裡的玄蓮，都是牠種的。吃了蓮子，走到哪裡，拉到哪裡。過一百年，那裡就開花。」`,
    );
  },
  effects: [['flag', 'ym_wall']],
  choices: [
    {
      text: '「開的時候，給我捎個信。」',
      show: (s) => !flag(s, 'ym_letter'),
      out: {
        text: '「捎到哪裡？」\n\n「不一定。」\n\n那個人想了想，朝水邊吹了一聲口哨。一隻水鳥走過來，歪著頭，把你從頭到腳看了一遍。\n\n「行了。」那個人說，「牠認得你了。」',
        effects: [['flag', 'ym_letter'], ['log', '託雲夢大澤的漁家：玄蓮要開的時候，給你捎個信']],
      },
    },
    {
      text: '「不用再捎信了。」',
      show: (s) => flag(s, 'ym_letter'),
      out: { text: '「行。」那個人朝水邊看了一眼，「牠正嫌遠。」', effects: [['unflag', 'ym_letter']] },
    },
    { text: '記下了。', out: {} },
  ],
};

/** The ring, in your hand (world/maiwang.js). */
const maiGot = {
  id: 'mai_got',
  trigger: 'scheduled',
  nodes: [],
  title: '脈望',
  text: (s) =>
    join(
      '你蹲下來，把牠撿了起來。\n\n一個圈，比銅錢大一點，像一根頭髮盤成的，找不到頭，也找不到尾。拿近了看，圈裡有兩個很淡的字，疊在一起，寫了三遍：神仙。\n\n牠在你手心裡轉了半圈，不動了。',
      voice(
        s,
        '叮——脈望。蠹魚三食「神仙」字，化為此物。古書云：夜持此物向天中星，星使立降，可求丹。本系統未能證實。',
        '「書上說，夜裡拿牠對著天上的星星照，星使就會下來，送你一顆丹。」他說，「我試過。」\n\n「下來了嗎？」\n\n「下來一隻鳥。」',
      ),
    ),
  effects: [
    ['item', 'maiwang', 1], ['mind', 2], ['insight', 1], ['sysexp', 20], ['log', '在蠹穴的光裡，撿起了一枚脈望'],
    (s) => { hsdState(s).mai = s.day; },
  ],
  choices: [{ text: '收好。', out: {} }],
};

export default [ymLotus, ymWall, maiGot];
