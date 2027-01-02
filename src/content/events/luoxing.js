// 落星原 (3.0, docs/3.0天傾做法.md 五): a star is a name; when its person is gone, it comes down, and here is where it
// comes down. Pick one up and it lights in your hand: on its face, the line the book wrote; and on its back, in small
// writing, what they remembered themselves. The people you knew who are gone are here (world/tianqing.js starsOf), told
// by how each of them really went; those the night of the blood moon tore out left no star, only a pit. Your own place is
// here too. And a few that tell a story: a maker of pills, a founder of a sect, a whole village; one still warm; and one
// with frost on it, that somebody in 北原 has been looking for these forty years and more (寒衣: content/events/beiyuan.js).
import { flag, variant, night, alive } from '../helpers.js';
import { STAR_SLOTS, starAt, starsOf, starRead, readStar, wentHow, placeName, ownOf, ownPit, tqState, yearWords, cnCount } from '../../world/tianqing.js';
import { ago, dateOf } from '../../core/calendar.js';
import { HEIRS, LINE, starBack } from '../../world/heirs.js';
import { YAN, yanCarried, yjOf, yjState } from '../../world/yanjiu.js';
import { goneAs } from '../../world/lives.js';
import { LAST, lastWord } from '../lives.js';
import { lookAgain } from './dao.js';

const LX = ['luoxing'];
const awake = (s) => flag(s, 'sys_awakened');
const voice = (s, plain, his) => (!s.sys?.bound ? '' : awake(s) ? his : plain);
const join = (parts) => parts.filter(Boolean).join('\n\n');
/** What a star says: its face, and its back. */
const star = (face, back) => join([`「${face}」`, `你把它翻過來。背面還有一行小字：\n\n「${back}」`]);

/** What people whose names are gone remembered (nobody you knew; and those you knew too little of to say more). */
export const SMALL = [
  '那年的麥子，長得真好。', '她回頭了。', '娘做的那雙新鞋，一次也沒有捨得穿。', '其實是我偷的。', '雨停了，街上有人在賣杏花。',
  '還欠老周三文錢。', '那條魚，真的有那麼大。', '我沒有怕。……怕了一點。', '孩子睡著了。', '早知道，就多看一眼。', '那天的麵裡，臥了兩個蛋。',
  '原來海是這個樣子。', '他說等我。我就等了。', '桂花開的時候，窗子要開著睡。', '鐘響了，散學了。', '這輩子，就吃過一次那種糖。',
];

// ── the people you knew ──

/** The day someone went, as the book writes it. */
const wentYear = (x) => yearWords(dateOf(x.day).year);

/** Those of the story, each by how they went: [the line on its face, the line on its back]. */
const NAMED_STAR = {
  song_he: (s, x) =>
    flag(s, 'songhe_saved')
      ? [`天元三千零一十六年，坐化於清虛觀。`, '這一次，沒有分心。', `這一行，被一道濕墨劃掉了。旁邊添了一行：「${wentYear(x)}，再衝築基，不成。」`]
      : ['天元三千零一十六年，坐化於清虛觀。', flag(s, 'songhe_legacy') ? '等了一會兒。沒有等到。也好。' : flag(s, 'legacy_taken') ? '走的時候，有人在。' : '她出嫁那天，滿山的松花都開了。'],
  wang_er: (s) => ['平安終老。臨終前，一直望著門口。', flag(s, 'promise_atu') ? '門開了。是他。' : '掏鳥窩那年，他在上頭，我在下頭接著。'],
  qian_banxian: () => ['八十歲，壽終於落霞坊市。', '說到一半，說累了。明天接著說。'],
  zhao_hu: (s) =>
    s.vars.zhao_end === 'old'
      ? ['橫死街頭，無人收屍。', '每天的頭一碗豆花，是給我的。', '兩句都沒有兌現。墨淡得快要看不見了。']
      : s.vars.zhao_end === 'buried'
        ? ['橫死街頭，無人收屍。', '他走過來了。沒有繞開。', '後面四個字，被劃掉了。']
        : ['橫死街頭，無人收屍。', '小時候，我也排過隊，買豆花。'],
  lin_chen: (s) => ['與葉孤寒三戰，', flag(s, 'lin_saved') ? '欠他一次。還沒有還。' : '三年。', '後面的字，被血洇開了，認不出來。'],
  // (3.2) 衍九, if it is not in your sleeve (world/yanjiu.js): the line he had read so often — and the one he had only wondered about
  yan_jiu: (s, x) => ['天元三千四百零一年，歿。', '那一天早上，是我笑的。', dateOf(x.day).year < 3401 ? `字是對的，日子不對。他走的那一天，是${wentYear(x)}。` : '一天也不差。'],
};

/** Those the night tore out: what is left to say, at the edge of the pit. */
const TORN_SAID = {
  wang_er: '他在等一個朋友。等到那一夜。',
  sun_zg: '回春堂的帳，他還沒有算完。',
  shen_qingge: '她說過，她要自己寫。',
  song_he: '觀裡那盞油燈，是他每天夜裡點的。',
  qian_banxian: '他說的書，還有一半沒有說。',
  hu_sanniang: '三百年，她守著一家人。沒有人守著她。',
  su_qingyao: '她知道自己是哪一天死的。這一頁上，連那一天也沒有留下來。',
  lin_chen: '他在鎮口，站到了天亮。',
  zhao_hu: '「無人收屍」四個字，也沒有了。',
};

/** Someone met on the road, by how they went, and how they thought of you. */
function roadStar(s, x) {
  const { n } = x;
  const who = `${n.title || ''}${n.name}`;
  const how = wentHow(s, n);
  if (how === 'you') return [`${who}，死於`, '他也在發抖。', '後面的字看不清。不是墨糊了，是你不想看。'];
  const word = (s.rumors || []).find((r) => r.ref === n.id && /死在了/.test(r.text))?.text.match(/死在了([^。]+)/)?.[1];
  const face = how === 'road' ? `${who}，${wentYear(x)}，死在${n.wentAt ? placeName(n.wentAt) : word || '路上'}。` : `${who}，${wentYear(x)}，壽終。`;
  const f = n.favor || 0;
  const back =
    f >= 40 ? `路上遇見過一個人，叫${s.player.name}。我跟別人說，我認識他。`
    : f >= 12 ? `在${placeName(n.metAt)}，跟一個叫${s.player.name}的人說過話。那天風很大。`
    : f <= -15 ? `${s.player.name}那個人。我一直想找他，說清楚。`
    : ownOf(n.id, SMALL);
  return [face, back];
}

/** (3.1) Those whose time came (world/lives.js): by how they went, and what there was between you (content/lives.js). */
const lifeStar = (s, x) => (goneAs(s, x.id) && LAST[x.id]?.star ? lastWord(s, x.id, 'star', goneAs(s, x.id)) : null);

/**
 * (3.1) Those who kept their places after them (world/heirs.js), of whom the book had written nothing: their name, and the
 * day. On the back, the last thing you heard them say as you went by. But the fourth of a line is the first over again,
 * and so is their star, to the letter.
 */
function heirStar(s, x) {
  if (!x.gen) return null;
  const H = HEIRS[x.n.id];
  if (!H) return null;
  if (!H.once && x.gen % LINE === 0) {
    const [face, back] = lastWord(s, H.of, 'star', { how: null });
    return [face, back, null, starRead(s, H.of) ? '你見過這一顆。\n\n正面，背面，一個字也沒有變。可是前面那一顆，還在那邊躺著。' : null];
  }
  return [`${x.n.title || ''}${x.n.name}，${wentYear(x)}，壽終。`, starBack(x.n.id, x.gen)];
}

/** What a star of yours says when you pick it up (torn: what the pit does). */
export function starText(s, x) {
  if (x.torn) {
    return join([
      '這裡沒有星，只有一個坑。',
      '別的坑，是砸出來的，邊上的土往外濺。這一個，是撕出來的：邊上毛毛的，往上翻著。',
      `你知道這是誰的。${TORN_SAID[x.id] || ''}`,
      tqState(s).named?.[x.id] != null ? `坑裡放著一塊石頭，石頭上刻著：${x.n.name}。` : null,
    ]);
  }
  const [face, back, note, after] = heirStar(s, x) || lifeStar(s, x) || NAMED_STAR[x.id]?.(s, x) || roadStar(s, x);
  return join([
    starRead(s, x.id) ? null : '石頭很輕。你把它放在手心裡，它亮了一下。',
    `${x.n.name}。`,
    note ? `「${face}」\n\n${note}\n\n你把它翻過來。背面還有一行小字：\n\n「${back}」` : star(face, back),
    after,
  ]);
}

const SLOTS = Array.from({ length: STAR_SLOTS }, (_, i) => `ls_star_${i}`);
/** The star at the place you walked up to. */
const here = (s, ctx) => starAt(s, SLOTS.indexOf(ctx.data?.poi)) || starsOf(s)[0] || null;

/** Your own place on the plain (docs/3.0天傾做法.md 五): what became of your page. */
const OWN = {
  wash: (s) => join(['現在，坑裡積了一點水，很清，照得見你的臉。', voice(s, '叮——這一片平原上，沒有宿主的名字。', '「洗乾淨了，就落不下來了。」玄微說。')]),
  keep: (s) => join(['你在四周找了很久，沒有找到自己的那一顆。', voice(s, '叮——宿主的那一顆，還在天上。它最近亮了一點。', '「還在天上。」玄微說，「寫滿了，亮得很。」')]),
  write: () => '現在，坑底有一行字，寫在土裡：\n\n「一介散修。」\n\n是你的筆跡。你不記得自己來過這裡。',
  open: () => '現在，坑裡的土是鬆的，還在一點一點往下陷，像是有什麼東西，正在上面往這裡壓。',
  none: (s) => join(['現在，坑裡長了草。', voice(s, '叮——本系統……不記得了。', '「它落到一半，」玄微說，「被我接住了。」')]),
};

export default [
  {
    id: 'ls_arrive',
    trigger: 'arrive',
    nodes: LX,
    once: true,
    priority: 10,
    title: '落星原',
    text: (s) =>
      join([
        night(s)
          ? '平原上，滿地都是光。\n\n一點一點的，有的亮，有的快要滅了，一直鋪到看不見的地方。天上什麼也沒有，黑得像一塊布。你站了一會兒，分不清自己是站在地上，還是站在天上。'
          : '平原上，滿地都是石頭。灰的，半埋在土裡，大的像磨盤，小的像拳頭。每一塊底下，都有一個砸出來的坑。',
        '你撿起了腳邊的一塊。它在你手心裡，亮了一下。',
        '「……年生。……年，歿。」\n\n中間的字，都磨平了。',
        voice(s, '叮——檢測結果：這是一顆星。\n\n叮——補充：這是一個人。', '「星是名字。」玄微說，「天上的每一顆星，都是一個人的名字。」\n\n「人走了，名字就從天上掉下來。」') || '你想起老人們說的話：地上走一個人，天上就掉一顆星。',
      ]),
    choices: [
      {
        text: '把它翻過來看看。',
        out: {
          text: (s) =>
            join([
              '背面還有一行字，很小，像是怕被人看見：',
              '「那年的麥子，長得真好。」',
              voice(s, '叮——正面的字，與命簿筆跡相符。\n\n叮——背面的字，不相符。', '玄微很久沒有說話。\n\n「正面，是它寫的。」他說。\n\n「背面呢？」\n\n「背面……是他自己記得的。」') || '正面的字，跟背面的字，不是同一隻手寫的。',
              '你把它放回了坑裡，擺正。',
            ]),
          effects: [['insight', 2], ['mind', 3], ['sysexp', 40], ['log', '到了落星原：人走了，名字就從天上掉下來。背面有一行小字，是他自己記得的']],
        },
      },
    ],
  },
  {
    // nobody you knew: pick one up
    id: 'ls_nameless',
    trigger: 'explore',
    nodes: LX,
    cooldown: 4,
    title: '一顆星',
    text: (s) => (night(s) ? '腳邊有一顆，還亮著，一閃一閃的，像是快要睡著了。' : '你踢到了一塊石頭。它滾了兩圈，亮了一下。'),
    choices: [
      {
        text: '撿起來看看。',
        out: {
          text: (s) => `正面的字磨平了，只剩一個「歿」字。\n\n背面還看得清：\n\n「${variant(s, SMALL, s.stats.events)}」\n\n你把它放回原來的地方。`,
          effects: [['mind', 1]],
        },
      },
      { text: '讓它睡。', out: {} },
    ],
  },
  {
    id: 'ls_star_read',
    trigger: 'explore',
    poi: SLOTS,
    nodes: LX,
    priority: 5,
    title: (s, ctx) => {
      const x = here(s, ctx);
      return !x ? '落星' : x.torn ? '一個坑' : `${x.n.name}的星`;
    },
    text: (s, ctx) => {
      const x = here(s, ctx);
      return x ? starText(s, x) : '土裡只有一個淺淺的坑。';
    },
    choices: [
      {
        text: '在旁邊坐一會兒。',
        out: {
          text: (s, ctx) => (here(s, ctx)?.torn ? '你在坑邊坐了一會兒。風把邊上的土，一點一點往裡吹。' : '你把它擺正，在旁邊坐了一會兒。\n\n它亮了很久，才慢慢地暗下去。'),
          effects: (s, ctx) => {
            const x = here(s, ctx);
            if (!x) return [];
            const first = readStar(s, x.id);
            return [['hours', 1], ...(first ? [['mind', x.n.named ? 4 : 2], ['insight', x.n.named ? 2 : 1], ['sysexp', x.n.named ? 20 : 8], ['log', x.torn ? `在落星原，找到了${x.n.name}留下的坑` : `在落星原，找到了${x.n.name}的星`]] : [['mind', 1]])];
          },
        },
      },
      {
        // torn out: a name can be put back in (nobody else could: docs/第四章規劃.md 二.6)
        text: (s, ctx) => `找一塊石頭，刻上「${here(s, ctx)?.n.name || ''}」，放進坑裡。`,
        show: (s, ctx) => !!here(s, ctx)?.torn && tqState(s).named?.[here(s, ctx).id] == null,
        out: {
          text: (s, ctx) =>
            join([
              `你找了一塊石頭，磨平了一面，刻上${cnCount((here(s, ctx)?.n.name || '').length)}個字：${here(s, ctx)?.n.name}。\n\n你把它放進坑裡，擺正。`,
              '它沒有亮。它只是一塊石頭。',
              voice(s, '叮——命簿上沒有這一行。\n\n叮——地上有了。', '「那隻手撕掉的，」玄微說，「你又寫回來了。」'),
            ]),
          effects: (s, ctx) => {
            const x = here(s, ctx);
            if (!x) return [];
            const first = readStar(s, x.id);
            (tqState(s).named ||= {})[x.id] = s.day;
            return [['hours', 2], ['mind', 6], ['insight', 2], ['sysexp', first ? 30 : 15], ['log', `在落星原，替${x.n.name}刻了一塊石頭`]];
          },
        },
      },
      // (3.2) 衍九's can be taken along: there is somewhere it wanted to go
      {
        text: '放進袖子裡，帶走。',
        show: (s, ctx) => here(s, ctx)?.id === YAN && !yanCarried(s),
        out: {
          before: true,
          text: (s) => `你把它放進袖子裡。它比一枚棋子還小，一點聲音也沒有。${yjOf(s)?.why != null || flag(s, 'yj_wait') ? '\n\n門開的時候，它走得進去。' : ''}`,
          effects: (s, ctx) => {
            readStar(s, here(s, ctx).id);
            return [(x) => { yjState(x).end.taken = x.day; }, ['item', 'yan_star', 1], ['mind', 4], ['insight', 2], ['sysexp', 25], ['log', '在落星原找到衍九的星，把它收進了袖子裡']];
          },
        },
      },
      {
        text: '走開。',
        out: {
          effects: (s, ctx) => {
            const x = here(s, ctx);
            return x && readStar(s, x.id) ? [['mind', 1], ['sysexp', x.n.named ? 12 : 5]] : [];
          },
        },
      },
    ],
  },
  {
    id: 'ls_own_look',
    trigger: 'explore',
    poi: 'ls_own',
    nodes: LX,
    title: '一個空坑',
    text: (s) =>
      join([
        '這個坑是空的，很淺。邊上的土早就硬了：很多年以前，有什麼東西要落在這裡，落到一半，又沒有落下來。',
        flag(s, 'ls_own_seen') ? null : '你躺進去試了試。\n\n大小剛剛好。',
        OWN[ownPit(s)](s),
      ]),
    choices: [
      {
        text: '站起來，拍拍身上的土。',
        out: {
          effects: (s) => (flag(s, 'ls_own_seen') ? [['mind', 1]] : [['flag', 'ls_own_seen'], ['insight', 3], ['mind', 3], ['sysexp', 30], ['log', '在落星原，找到了自己的坑：它落到一半，沒有落下來']]),
        },
      },
      // (3.1) from 元嬰 on, once more (events/dao.js)
      lookAgain('luoxing'),
    ],
  },

  // ── the ones that tell a story ──
  {
    id: 'ls_ge_read',
    trigger: 'explore',
    poi: 'ls_ge',
    nodes: LX,
    title: '有藥味的星',
    text: (s) =>
      join([
        '這一顆落下來有些年頭了，半邊燻得漆黑。你拿起來，聞到一股很淡的藥味。',
        star('葛雲山，天元二千九百八十二年，丹爐炸，歿於落霞坊市。', '不是他的錯。'),
        flag(s, 'sun_master_done') ? '你把那張字條交給孫掌櫃的時候，字條上寫的，也是這個意思。' : flag(s, 'sun_past') ? '你想起了回春堂的孫掌櫃。三十年，他一次也沒有煉過丹。' : null,
      ]),
    choices: [
      {
        text: '把它擦乾淨，放回去。',
        out: { effects: (s) => (flag(s, 'ls_ge_seen') ? [['mind', 1]] : [['flag', 'ls_ge_seen'], ['mind', 3], ['insight', 1], ['sysexp', 15], ['log', '在落星原找到葛雲山的星：「不是他的錯。」']]) },
      },
    ],
  },
  {
    id: 'ls_qing_read',
    trigger: 'explore',
    poi: 'ls_qing',
    nodes: LX,
    title: '一顆青色的星',
    text: (s) =>
      join([
        '這一顆比別的都大，青的，方方正正，像一塊碑。',
        star('青雲子，天元二千七百六十三年，開山於青雲峰。', '那隻雞，真香。'),
        flag(s, 'hu_story_founder') || flag(s, 'sect_stele_read') ? '你想起了狐仙廟的供桌。\n\n胡三娘說過：這事，你可別往外說。' : null,
      ]),
    choices: [
      {
        text: '放回去，擺正。',
        out: { effects: (s) => (flag(s, 'ls_qing_seen') ? [['mind', 1]] : [['flag', 'ls_qing_seen'], ['mind', 4], ['insight', 1], ['sysexp', 15], ['log', '在落星原找到青雲子的星：「那隻雞，真香。」']]) },
      },
    ],
  },
  {
    // the village struck out, the first time the brush came down (天機殘頁・月)
    id: 'ls_village_look',
    trigger: 'explore',
    poi: 'ls_village',
    nodes: LX,
    title: '一片坑',
    text: (s) =>
      join([
        '這裡的坑，一個挨著一個，擠得密密的，像是一家一家住在一起。',
        '一顆星也沒有。每一個坑的邊上，都是毛的，往上翻著。',
        flag(s, 'ls_village_seen') ? '一百三十七個。' : '你數了數。一百三十七個。',
      ]),
    choices: [
      {
        text: '繞著走一圈。',
        out: {
          text: (s) =>
            join([
              '有一個坑特別小，挨著一個大一點的，邊上的土，是連在一起的。',
              awake(s)
                ? '玄微一直沒有出聲。走完一圈，你問他：你認得這裡？\n\n「七月十五。」他說，「他們拿著那根手指，劃了一筆。說是墨不夠了，要寫新的，就得劃掉舊的。」\n\n「我站在旁邊。」\n\n他停了很久。\n\n「我教過他們看星星。」他說，「我沒有教過他們，每一顆星，都是一個人。」'
                : voice(s, '叮——撕除痕跡。年代：約三千年前。\n\n叮——這是一個村子。', '') || '這是一個村子。',
            ]),
          effects: (s) => (flag(s, 'ls_village_seen') ? [['mind', 1]] : [['flag', 'ls_village_seen'], ['insight', 3], ['mind', 2], ['sysexp', 30], ['log', '落星原上有一百三十七個坑，挨在一起：那是被劃掉的一個村子']]),
        },
      },
      { text: '走開。', out: {} },
    ],
  },
  {
    // still warm: not all the way down yet (what becomes of it: 3.1)
    id: 'ls_warm_look',
    trigger: 'explore',
    poi: 'ls_warm',
    nodes: LX,
    title: '還溫的星',
    text: (s) =>
      flag(s, 'ls_warm_up')
        ? '那塊高高的石頭上，空空的。\n\n它回去了。'
        : '這一顆不是灰的，是紅的，像一塊剛從爐子裡夾出來的炭。你把手伸過去，是溫的。\n\n它一亮一暗，一亮一暗，很慢，像有人在喘氣。\n\n正面的字還沒有寫完，寫到一個「歿」字的左半邊，停住了。',
    choices: [
      {
        text: '翻過來看看。',
        show: (s) => !flag(s, 'ls_warm_up') && !flag(s, 'ls_warm_back'),
        out: { text: '背面是空的。\n\n他還沒有想好，要記住什麼。', effects: [['flag', 'ls_warm_back'], ['insight', 1], ['sysexp', 8]] },
      },
      {
        text: '把它放到高一點的地方。',
        show: (s) => !flag(s, 'ls_warm_up'),
        out: {
          text: (s) =>
            join([
              '你用兩隻手把它捧起來，走到平原上最高的那塊石頭旁邊，踮起腳，放了上去。\n\n它一亮一暗，一亮一暗。',
              '過了很久，它好像輕了一點，慢慢地，離開了石頭，往天上去了。\n\n你一直看著，看到看不見為止。',
              voice(s, '叮——命簿某頁，一字撤回。\n\n叮——本系統不知道這是誰。', '「是誰？」你問。\n\n「不知道。」玄微說，「在很遠的地方，有一個人，剛剛咳了一聲，醒過來了。」'),
            ]),
          effects: [['hours', 2], ['flag', 'ls_warm_up'], ['mind', 8], ['insight', 3], ['sysexp', 40], ['log', '在落星原，把一顆還沒有落完的星，放回了高處']],
        },
      },
      { text: '走開。', out: {} },
    ],
  },
  {
    // 寒衣's: 天元二千九百六十九年
    id: 'ls_snow_read',
    trigger: 'explore',
    poi: 'ls_snow',
    nodes: LX,
    title: '結霜的星',
    text: () =>
      join([
        '這一顆上面，結著一層霜。四周都是乾的，只有它，涼得黏手。',
        star('天元二千九百六十九年冬，入北原，採雪蓮一朵。未歸。', '聽說守著靈脈的那一隻，喜歡吃花。她結嬰的時候，用得上。'),
      ]),
    choices: [
      {
        text: '（靈脈裂谷的石洞裡，有一個人在找他。）',
        show: (s) => (flag(s, 'hanyi_story') || flag(s, 'hanyi_met')) && alive(s, 'han_yi') && !flag(s, 'snow_star'),
        out: {
          text: (s) => `你把它用布包好，收進懷裡。隔著幾層衣服，還是涼的。\n\n${flag(s, 'hanyi_story') ? '她說過：他死在北原的雪裡，我來找他，找了一路，找到這裡。\n\n他沒有走遠。他在這裡。' : `你想起了那個頭髮全白的道姑。她在石洞裡坐了${ago(s, 40)}年，每天看著的，就是那一隻冰麟。`}`,
          effects: [['item', 'xing_xuelian', 1], ['flag', 'snow_star'], ['mind', 3], ['insight', 1], ['sysexp', 25], ['log', '在落星原，找到了寒衣要找的那個人的星']],
        },
      },
      {
        text: '放回去。',
        out: { effects: (s) => (flag(s, 'ls_snow_seen') ? [] : [['flag', 'ls_snow_seen'], ['mind', 2], ['sysexp', 10], ['log', '落星原上有一顆結霜的星：入北原，採雪蓮一朵，未歸']]) },
      },
    ],
  },
  {
    // by night, one comes down
    id: 'ls_falling',
    trigger: 'explore',
    nodes: LX,
    cooldown: 20,
    cond: (s) => night(s),
    title: '落下來的',
    text: '天上忽然亮了一下。\n\n一點光，從很高很高的地方落下來，沒有聲音。落到一半，它拐了一個彎，像是還想再看一眼什麼。\n\n然後，它落在了離你不遠的地方。輕輕的一聲，像有人把一隻碗，放在了桌上。',
    choices: [
      {
        text: '走過去。',
        out: {
          text: (s) => `坑還是熱的。\n\n正面的墨還沒有乾。你沒有去看是誰，只把它翻了過來：\n\n「${variant(s, SMALL, s.stats.events + 5)}」\n\n你在旁邊坐著，等它涼下來。`,
          effects: [['hours', 1], ['mind', 3], ['insight', 1], ['item', 'xingsha', 1]],
        },
      },
      { text: '遠遠地站著，等它暗下去。', out: { effects: [['mind', 2]] } },
    ],
  },
];
