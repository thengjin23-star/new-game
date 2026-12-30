// (3.1) 大衍的下場 (docs/3.1重抄做法.md 四; which day, and how the palace stands: world/dayan.js; the word of it: world/palace.js).
// That morning, in the city: he comes down the stair and is hungry; or they all come down, with their hats under their
// arms. After it the hall: empty, for as long as you come back to it; or full, and always on the same day — till a hand is
// laid over two words that never dried, the page taken off the desk, and washed in the great river. And what became of the
// last of them: in the one crooked patch of a field, in the gateway with a box of needles, at the end of a pier.

import { cnCount, yearNow, yearWords, dateOf, DAYS_PER_YEAR } from '../../core/calendar.js';
import { flag, has, needLs, season } from '../helpers.js';
import { wayOf } from '../../world/beats4.js';
import { ferryTold, riverBackwards } from '../../world/ferryman.js';
import { lastPage, monthDay } from '../../world/palace.js';
import { dayLasted, dayanOf, emptyYears, endWay, soughtFor, freed, gateSitter, lastEmperor, lastNotice, menderThere, palaceEmpty, sameDay } from '../../world/dayan.js';

const HC = ['huangcheng'];
const join = (parts) => parts.flat().filter(Boolean).join('\n\n');
/** One after another, by how often you have been. */
const turn = (s, id, list) => list[Math.max(0, (s.seen[id]?.n || 1) - 1) % list.length];
const D = (s) => dayanOf(s) || {};
const light = (s) => (s.tod ?? 12) >= 6 && (s.tod ?? 12) < 19;

/** How long the one day has lasted, as one would say it. */
function lasted(s) {
  const n = dayLasted(s);
  const years = Math.floor(n / DAYS_PER_YEAR);
  return years >= 1 ? `${cnCount(years)}年` : n >= 60 ? `${cnCount(Math.floor(n / 30))}個月` : `${cnCount(Math.max(1, n))}天`;
}

// ── that morning ──

const MET = [['flag', 'dy_met'], ['insight', 2], ['mind', 2], ['sysexp', 15], ['log', '三月初一，天衍城：一個沒有戴冠的人從御階上走了下來。他說，餓']];
const byStair = (s) => (s.world?.y ?? 3000) < 2700;

const WALK = {
  id: 'dy_walk',
  trigger: 'scheduled',
  title: '三月初一',
  text: (s) =>
    join([
      byStair(s)
        ? '御階上下來一個人。\n\n三十來歲，穿著黃袍，頭上什麼也沒戴。兩邊的禁軍看著他走下來，沒有一個人動：冊子上沒有寫該怎麼辦。'
        : '街上的聲音，從北邊開始，一截一截地沒有了。\n\n一個人順著大街走過來。三十來歲，穿著黃袍，頭上什麼也沒戴。沒有轎子，沒有人喝道。兩邊的人不知道該不該跪，跪了一半的，就停在那裡。',
      '他走到你面前，停住了，張了張嘴。\n\n「餓。」他說。\n\n說完，他自己也愣了一下，好像在等誰告訴他，下一句是什麼。',
    ]),
  choices: [
    {
      text: '給他一塊餅。',
      out: {
        text: '他接過去，咬了一口，嚼了很久。\n\n「這是什麼？」\n\n「燒餅。三文錢。」\n\n「朕……」他停了一下，「我，有三文錢嗎？」\n\n他身上沒有。他把玉帶解下來要給你，你沒有要。\n\n「那我欠你三文。」他說。他看上去很高興：他從來沒有欠過誰什麼。',
        effects: [...MET, ['flag', 'dy_owes']],
      },
    },
    {
      text: '「你想去哪裡？」',
      out: {
        text: '「不知道。」他說。\n\n他把這三個字又說了一遍，慢一點，像試一件新衣服：「不知道。」\n\n他往南邊走了。走出幾步，又往西拐了拐，又往南。沒有人告訴過他，街是可以斜著走的。',
        effects: MET,
      },
    },
    {
      text: '往旁邊讓一步。',
      out: {
        text: (s) => `他從你身邊走過去，走得很慢，看每一樣東西：${byStair(s) ? '下馬碑，石板縫裡的草，一隻狗。' : '賣糖人的，牆上的告示，一隻狗。'}\n\n身後，午門開著。沒有人去關。`,
        effects: MET,
      },
    },
  ],
};

const SEEN_OFF = [['flag', 'dy_met'], ['insight', 2], ['mind', 2], ['sysexp', 15], ['log', '三月初一，天衍城：滿朝文武從御階上走了下來，各自回家了']];

const LEAVE = {
  id: 'dy_leave',
  trigger: 'scheduled',
  title: '三月初一',
  text: '御階上下來很多人。文的，武的，有的把官帽夾在胳肢窩底下，有的還端著笏板。沒有人說話，也沒有人排隊。走到街口，一個往東，一個往西。\n\n「怎麼了？」賣餅的問。\n\n「散了。」\n\n「明天呢？」\n\n那個人想了想，把笏板往腰裡一插：「明天，我去釣魚。」',
  choices: [
    {
      text: '「你們在尋的那個人，找到了嗎？」',
      out: { text: '「尋誰？」他問。\n\n你看著他。他是真的不知道。\n\n「沒什麼。」你說。', effects: SEEN_OFF },
    },
    {
      text: '看著他們走遠。',
      out: {
        text: '最後下來的是一個老太監，懷裡抱著一摞摺子，抱得很高，只露出一雙眼睛。\n\n「這些，往哪裡送？」他問你。\n\n你說不知道。\n\n他想了想，把摺子放在牆根，找了一塊石頭壓住，拍拍手，也走了。',
        effects: SEEN_OFF,
      },
    },
  ],
};

// ── the hall, with nobody in it ──

/** Children play at court in there, some sixty years on; by day. */
const playing = (s) => emptyYears(s) >= 60 && light(s);
const nesting = (s) => emptyYears(s) >= 5 && emptyYears(s) < 60;
/** He left it lying there; or (when it was the sea he wanted to see) nobody had told him how it comes off. */
const crown = (s) => D(s).how !== 'same';

function emptyHall(s) {
  const y = emptyYears(s);
  const { how } = D(s);
  if (y >= 60) {
    return light(s)
      ? `殿頂漏了一塊，地磚縫裡長了草。幾個孩子在裡頭玩上朝：大的坐在椅子上，小的跪了一排${how === 'lost' ? '，一人舉著一塊笏板' : ''}。大的那個頭上扣著${crown(s) ? '一頂冠冕' : '一頂紙糊的冠'}，太大了，滑到了鼻子上。\n\n「眾卿平身。」\n\n「平了身幹什麼？」\n\n「不知道。再來一次。」`
      : '殿頂漏了一塊，月光正好照在椅子上。地磚縫裡長了草。椅子前面的地上擺著兩排小石子，左一排，右一排，擺得很整齊。是誰家的孩子，白天擺在這裡的。';
  }
  if (y >= 5) {
    const spring = ['spring', 'summer'].includes(season(s));
    const where = crown(s) ? '椅子上那頂冠冕裡' : '椅背的龍頭上';
    return join([
      `殿門掉了一扇。${where}${spring ? '有一窩麻雀。你走近的時候，牠們一齊把嘴張開了。' : '有一個麻雀窩，墊著乾草和羽毛，空的。'}`,
      how === 'mute' ? '殿角的案上，那一冊抄本還攤著，紙黃了。' : how === 'lost' ? '笏板還擺在地上，一塊一塊。少了幾塊，讓人撿去墊了桌腳。' : '',
    ]);
  }
  if (y >= 1) {
    return join([
      crown(s) ? '太極殿的門還開著。椅子上的冠冕落了一層灰。有人來看過，地上有腳印；沒有人碰它。' : '太極殿的門還開著。椅子上落了一層灰。有人來看過，地上有腳印；沒有人坐過。',
      how === 'mute' ? '殿角的案上，攤著一冊抄本。' : how === 'lost' ? '笏板還擺在地上，一塊一塊，從殿門口排到椅子前面，是從前站人的地方。' : '',
    ]);
  }
  return join([
    crown(s)
      ? '太極殿的門開著。殿裡沒有人。正中一張很大的椅子，椅子上放著一頂冠冕，珠串垂下來，還沒有落灰。'
      : '太極殿的門開著。殿裡沒有人。正中一張很大的椅子，椅子上什麼也沒有。案上的筆洗乾淨了，擱在筆架上。',
    how === 'mute' ? '殿角的案上，攤著一冊抄本。' : how === 'lost' ? '地上擺著笏板，一塊一塊，從殿門口排到椅子前面，是從前站人的地方。' : '',
  ]);
}

const EMPTY_HALL = [
  {
    text: '在那張椅子上坐一會兒。',
    show: (s) => palaceEmpty(s) && !playing(s),
    out: {
      before: true,
      text: (s) =>
        flag(s, 'dy_sat')
          ? '椅子還是很硬。你坐了一會兒，就下來了。'
          : `${nesting(s) && crown(s) ? '那窩麻雀佔著正中間，你在邊上坐了一點點。' : ''}椅子很硬，也很高，腳踩不到地。從這裡看出去，殿門、廣場、午門、御階、城，全在一條線上。\n\n你想說一句什麼。\n\n想了半天，一句也想不出來。`,
      effects: (s) => (flag(s, 'dy_sat') ? [['hours', 1], ['mind', 1]] : [['hours', 1], ['flag', 'dy_sat'], ['insight', 2], ['mind', 2], ['sysexp', 10], ['log', '在大衍的那張椅子上坐了一會兒，一句話也想不出來']]),
    },
  },
  {
    text: '翻一翻那冊抄本。',
    show: (s) => palaceEmpty(s) && D(s).how === 'mute' && emptyYears(s) < 60,
    out: {
      text: (s) => `翻到最後一頁：\n\n「${lastPage(D(s).day)}，帝視朝，退，早寢。」\n\n再往後，是白的。你往後翻了翻。白的，一直到封底。`,
      effects: [['insight', 1]],
    },
  },
  {
    text: '翻過一塊笏板來看。',
    show: (s) => palaceEmpty(s) && D(s).how === 'lost' && emptyYears(s) < 60,
    out: {
      text: '笏板背面貼著一張小紙條：「下朝買魚。」\n\n你又翻過一塊：「別睡著。」\n\n再一塊：「第三個奏。奏完，看右邊的人。」\n\n你一塊一塊，把它們都翻了回去。',
      effects: [['mind', 1]],
    },
  },
  {
    text: '跪在最後一個。',
    show: playing,
    out: {
      text: '「眾卿平身。」\n\n你就平了身。\n\n「今天有什麼事？」大的問。\n\n「沒有——」小的們一齊說。\n\n「退朝！」\n\n殿裡一下子跑空了。椅子上，那頂冠還在轉。',
      effects: [['mind', 2]],
    },
  },
  {
    text: '「那張椅子，讓我坐一下。」',
    show: (s) => playing(s) && !flag(s, 'dy_sat'),
    out: {
      text: '大的那個很為難，想了想，往旁邊挪了挪：「一個人只能坐一下。」\n\n你坐了一下。椅子很硬，也很高，腳踩不到地。\n\n「好了。」他說。',
      effects: [['flag', 'dy_sat'], ['insight', 2], ['mind', 2], ['sysexp', 10], ['log', '在大衍的那張椅子上坐了一下。只能坐一下']],
    },
  },
];

// ── the hall, always on the same day ──

/** What hour it is in there (it is the hour outside; only the day is not). */
const hourOf = (s) => (s.tod >= 5 && s.tod < 9 ? 'court' : s.tod >= 9 && s.tod < 17 ? 'day' : s.tod >= 17 && s.tod < 20.5 ? 'feast' : 'night');

const SAME = {
  court: '殿門開著。滿朝文武站得整整齊齊，沒有一個人回頭看你。\n\n「眾卿平身。」\n\n「衛監正呢？」椅子上的人問。\n\n「告假。」\n\n「今日有什麼事？」\n\n「天下太平。」\n\n「退朝。」',
  day: '椅子上的人在批摺子。每一本都只寫三個字：知道了。批完一本，放到左邊；左邊的堆滿了，太監把它們抱走，從右邊的門出去，又從左邊的門抱進來。',
  feast: '殿裡擺了宴。「萬歲！」滿殿的人舉起杯子。椅子上的人也舉起杯子，笑得很好看。\n\n席上有一道魚，每個人都夾了一筷子。明天還是那條魚。',
  night: '殿裡只剩一盞燈。椅子上的人還坐著，太監在替他摘冠。\n\n「明天，」他說，「朕要去看海。」\n\n「是。」太監說。\n\n燈滅了。',
};
const COUGH = {
  court: '沒有人回頭。\n\n你走到一個大臣面前，伸手在他眼前晃了晃。他打了個哈欠，打到一半，忍住了。',
  day: '沒有人抬頭。\n\n你走到案前，把他手邊那一本摺子往旁邊挪了一寸。他伸手去拿，拿了個空，在空的地方批了三個字，放到左邊。',
  feast: '沒有人理你。\n\n你從席上拿走一個杯子。坐在那裡的人伸手去端，端起一隻空的手，仰起頭，喝完了，還擦了擦嘴。',
  night: '黑裡頭，太監停了一停，轉過身來，往你這邊走了兩步。\n\n他伸手，把你肩膀後面的窗關上了。',
};
const STOPPED = {
  court: '一個大臣的腳懸在門檻上，沒有落下去。',
  day: '抱著摺子的太監停在門檻上，一隻腳在裡面，一隻腳在外面。',
  feast: '滿殿的杯子停在半空。一滴酒掛在誰的鬍子上，沒有落下來。',
  night: '太監的手停在他的冠上。燈上的火苗不動了。',
};
/** Your hand on that ink: as your own page ended (beats4.js wayOf). */
const HAND = {
  wash: '墨沾不上你的手。那兩個字，只是被你蓋住了。',
  keep: '墨沾了你一手，涼的，往指縫裡鑽。',
  self: '你的手底下有一點燙。那本書裡，有一行也是人自己寫上去的。',
  su: '墨在你的手底下轉了一圈，像在認人。它沒有認出來。',
  none: '墨往你的指縫裡爬，爬到一半，停住了。',
};

/** The first time: what they are looking at, in there. */
const FIRST = (s) =>
  (s.seen.dy_hall?.n || 0) > 1
    ? ''
    : join([
      '叮——檢測到重複文本。相似度：百分之一百。',
      flag(s, 'sys_awakened') ? '「我跟衍說過，」玄微說，「多寫一行，它會照著抄。」\n\n他停了一下。\n\n「這一個，只寫了兩個字。它就只抄這兩個字。」' : '',
    ]);

const pageOut = (s) => has(s, 'wansui_page');

const HALL = {
  id: 'dy_hall',
  trigger: 'explore',
  poi: 'hc_hall',
  nodes: HC,
  priority: 10,
  cond: (s) => palaceEmpty(s) || freed(s) || (sameDay(s) && s.day > D(s).day),
  title: '太極殿',
  steps: {
    start: {
      effects: [(s) => { dayanOf(s).hall ??= s.day; }],
      text: (s) =>
        palaceEmpty(s)
          ? emptyHall(s)
          : freed(s)
            ? hourOf(s) === 'court'
              ? '早朝。滿朝文武站得歪歪扭扭，一半的人在小聲地問旁邊的人：今天初幾？\n\n「今日有什麼事？」椅子上的人問。\n\n底下沒有一個人答得上來。\n\n他笑了：「朕也不知道。」'
              : '殿裡很亂。有人在找鞋，有人蹲在門口，拿手指量門檻有多高。椅子上的人看見了你。\n\n「今天的魚，」他說，「跟昨天的不一樣。」\n\n他笑了。'
            : join([SAME[hourOf(s)], FIRST(s)]),
      choices: [
        ...EMPTY_HALL,
        { text: '咳一聲。', show: sameDay, out: { text: (s) => COUGH[hourOf(s)] } },
        { text: '走到案前去。', show: sameDay, out: { next: 'desk' } },
        {
          text: '「明天呢？」',
          show: freed,
          out: { text: '「明天去看海。」他說，「說了好久了。」\n\n他想了想，招手叫你走近一點。\n\n「海邊，」他小聲問，「要穿什麼？」', effects: [['mind', 1]] },
        },
        { text: '轉身出去。', out: {} },
      ],
    },
    desk: {
      text: (s) =>
        pageOut(s)
          ? '案上那冊書還攤著，皇帝那一頁的地方缺了一張。\n\n椅子上的人提起筆，在缺了的地方寫了兩個字。筆尖是濕的，案上什麼也沒有。'
          : '案上攤著一冊書，翻到皇帝那一頁。一行一行的小字，墨都乾了；最底下兩個字是新的，濕的，紅得發亮：\n\n萬歲。\n\n你在那裡站了很久，它也沒有乾。',
      choices: [
        {
          text: '伸手，蓋住那兩個字。',
          show: (s) => !pageOut(s),
          out: { text: (s) => `${HAND[wayOf(s)]}\n\n殿裡一下子靜了。${STOPPED[hourOf(s)]}\n\n椅子上的人慢慢地轉過頭來，看著你。`, next: 'wake' },
        },
        {
          text: '把那一頁放回去。',
          show: pageOut,
          out: { text: '你把那一頁放了回去。邊上的毛碴一根一根地對上了，看不出來撕過。\n\n椅子上的人提起筆，照著那兩個字，又描了一遍。', effects: [['item', 'wansui_page', -1]] },
        },
        { text: '走開。', out: {} },
      ],
    },
    wake: {
      text: (s, ctx) => (ctx.data?.spoke ? '殿裡還是靜的。他看著你，沒有動。' : '「你不是這一天的人。」他說。\n\n「今天是哪一天？」'),
      choices: [
        {
          text: (s) => `「${yearWords(yearNow(s))}，${monthDay(s.day)}。」`,
          show: (s, ctx) => !ctx.data?.date,
          out: {
            text: (s) => `他算了很久。\n\n「${lasted(s)}。」他說。\n\n他又算了一遍。\n\n「朕寫的時候，以為萬歲，是很多天。」他說，「原來是一天。」`,
            effects: [(s, ctx) => { ctx.data = { ...ctx.data, spoke: true, date: true }; }, ['insight', 1]],
            next: 'wake',
          },
        },
        {
          text: '「你想留在這一天嗎？」',
          show: (s, ctx) => !ctx.data?.stay,
          out: {
            text: '他看了看殿裡。\n\n「這一天不壞。」他說，「沒有人死。沒有人造反。魚是鮮的。」\n\n他想了想。\n\n「朕本來明天要去看海。」',
            effects: [(s, ctx) => { ctx.data = { ...ctx.data, spoke: true, stay: true }; }],
            next: 'wake',
          },
        },
        {
          text: '把那一頁拿走。',
          out: {
            text: '「你把它拿走，」他說，「會怎麼樣？」\n\n「會有明天。」\n\n他把這兩個字念了一遍，像念一個很生的字。\n\n「那拿走吧。」他說，「快一點。朕的手要動了。」\n\n你把那一頁揭了下來。\n\n殿裡的人動了起來，接在剛才停下的地方。他轉了回去，沒有再看你。',
            effects: [['item', 'wansui_page', 1], ['insight', 2], ['sysexp', 20], ['log', '從太極殿的案上揭下了皇帝的那一頁。底下兩個字，還是濕的']],
          },
        },
        { text: '把手拿開。', out: { text: '那兩個字又亮了。\n\n殿裡的人接著動了起來，接在剛才停下的地方。他轉了回去，沒有再看你。' } },
      ],
    },
  },
};

/** Up the stair, the first time: that day nobody else came up it. */
const STEPS = {
  id: 'dy_steps',
  trigger: 'arrive',
  nodes: HC,
  once: true,
  priority: 30,
  cond: (s) => sameDay(s) && s.day > D(s).day && (s.world?.y ?? 0) > 2080,
  title: '御階',
  text: '御階兩邊站著禁軍，跟從前一樣，一動不動。沒有風，槍纓卻都往西邊飄。\n\n校尉的槍橫了過來，停在你旁邊的空地上。\n\n「腰牌。」他對著那裡說。\n\n那裡沒有人。\n\n他等了一會兒，點了點頭：「送菜的？過去吧。」\n\n槍收了回去。',
  choices: [{ text: '往上走。', out: { effects: [['insight', 1], ['sysexp', 10], ['log', '天衍城的皇城裡，每天過同一天']] } }],
};

// ── the page, washed ──

/** (Not while the river runs the wrong way: it would carry the ink home.) */
const WASH = {
  id: 'dy_wash',
  trigger: 'explore',
  poi: ['ferry_pier', 'hg_pier', 'jk_pier', 'isle_fisher'],
  priority: 12,
  cond: (s) => sameDay(s) && pageOut(s) && !riverBackwards(s),
  title: '「萬歲」那一頁',
  text: '皇帝的那一頁還在你懷裡，濕的，隔著衣裳都覺得涼。\n\n江水就在腳底下。',
  choices: [
    {
      text: '把它按進水裡。',
      out: {
        text: '你蹲下來，把那一頁按進水裡。\n\n那兩個字先化開了，一筆一筆，往東流。紙在你手裡越來越白，後來連紙也沒有了。\n\n江水還是那個顏色。\n\n你聽了一會兒。什麼聲音也沒有。太遠了。',
        effects: [['item', 'wansui_page', -1], (s) => { dayanOf(s).free = s.day; }, ['insight', 3], ['mind', 3], ['sysexp', 60], ['log', '在大江裡，把「萬歲」兩個字洗掉了']],
      },
    },
    { text: '先不。找船家說話。', other: true, out: {} },
    { text: '收好它，走開。', out: {} },
  ],
};

// ── what became of him ──

const gray = (s) => lastEmperor(s)?.old;

const SEA_TALK = [
  '「今天的，跟昨天的不一樣。」他說。\n\n「哪裡不一樣？」\n\n「都不一樣。」',
  (s) => `他在吃魚。一條很小的魚，烤焦了半邊。\n\n「那一條，」他說，「我吃了${lasted(s)}。」\n\n「好吃嗎？」\n\n「今天這一條好吃。」`,
  '「明天，」他說到一半，停了下來。\n\n「明天怎麼樣？」\n\n「不知道。」他笑了，「就是想說一說這兩個字。」',
  '他在數浪。數到一百二十七，忘了，從頭數起。\n\n「不要緊。」他說，「它又沒有等我。」',
  '兩個小孩蹲在他旁邊，問他從前是做什麼的。\n\n「上朝的。」\n\n「上朝做什麼？」\n\n他想了很久。\n\n「坐著。」他說。',
];

const SEA = {
  id: 'dy_sea',
  trigger: 'explore',
  poi: 'ws_pier',
  priority: 10,
  cond: (s) => lastEmperor(s)?.at === 'sea' && light(s),
  title: '棧橋盡頭',
  text: (s) => {
    if (!flag(s, 'dy_crown_off')) {
      return (s.seen.dy_sea?.n || 0) > 1
        ? '那個人還坐在棧橋盡頭，一隻手按著頭上的冠。\n\n「還是不知道怎麼摘。」他說。'
        : '棧橋盡頭坐著一個人，袍子是黃的，曬得發白了。頭上還戴著冠。\n\n海風很大，他用一隻手按著。\n\n「不知道怎麼摘。」他看見你在看，說，「每天都是別人替朕摘的。——替我。」';
    }
    if (gray(s) && s.seen.dy_sea.n % 2) return '他的頭髮白了，白得跟浪頭一樣。\n\n「你看，」他摸著自己的臉，很高興，「老了。」';
    const t = turn(s, 'dy_sea', SEA_TALK);
    return `那個人坐在棧橋盡頭，看海。\n\n${typeof t === 'function' ? t(s) : t}`;
  },
  choices: [
    {
      text: '替他把簪子抽出來。',
      show: (s) => !flag(s, 'dy_crown_off'),
      out: {
        text: '你把簪子抽了出來。冠冕比你想的重。\n\n他接過去，放在旁邊的木板上，像放一個瓜。\n\n海風把他的頭髮吹亂了。他伸手去摸，摸了半天。\n\n「這麼大。」他說。\n\n你以為他說的是風。他在看海。',
        effects: [['flag', 'dy_crown_off'], ['insight', 2], ['mind', 3], ['sysexp', 20], ['log', '望潮城的棧橋盡頭，替一個看海的人摘下了頭上的冠']],
      },
    },
    { text: '陪他看一會兒。', out: { text: '你在他旁邊坐下。一個浪，又一個浪。沒有兩個是一樣的。', effects: [['hours', 1], ['mind', 1]] } },
    { text: '走開。', out: {} },
  ],
};

/** What stands in the rows, by the season; and in his. */
const rows = (s) => ({ spring: '秧', summer: '稻子', autumn: '稻子', winter: '稻茬' })[season(s)];

const FIELD_TALK = [
  '「今年要下雨嗎？」\n\n「不知道。」他說得很順。',
  '他在田埂上吃飯，餅是自己烙的，焦了。他掰了半塊給你。\n\n「三文。」他說。你去摸錢，他笑了起來，笑得把餅都噴了出來。',
  '一群麻雀落在他那塊田裡。別人的田裡都插著草人，他沒有插。\n\n「都是牠們家的親戚。」他說。',
  '「從前有個人告訴我，街可以斜著走。」他說，「田也可以。」',
];

const FIELD = {
  id: 'dy_field',
  trigger: 'explore',
  poi: 'jj_field',
  priority: 10,
  cond: (s) => lastEmperor(s)?.at === 'field' && light(s),
  title: '皇莊的田',
  steps: {
    start: {
      effects: [
        (s, ctx) => {
          if (!s.flags.dy_owes) return;
          delete s.flags.dy_owes;
          ctx.data = { ...ctx.data, paid: true };
        },
      ],
      text: (s, ctx) => {
        const field = `田裡的${rows(s)}一行一行，像用尺量過。只有一塊是歪的。`;
        if (ctx.data?.paid) return `${field}\n\n那塊田裡的人直起腰來，看見了你，在身上摸了半天，摸出三文錢。\n\n「欠你的。」他說，一枚一枚數給你，「一，二，三。」\n\n數完了，他看著空了的手，有點捨不得。`;
        if (!flag(s, 'dy_sparrow')) {
          return `${field}\n\n那塊田裡的人直起腰來，臉曬得很黑。${flag(s, 'dy_met') ? '你認得他。' : ''}\n\n「歪是歪了一點。」他說，語氣很得意，「都是我插的。」\n\n「你從前是做什麼的？」\n\n「替人念稿子。」他說。\n\n「念得好嗎？」\n\n「一個字也沒有錯過。」${gray(s) ? '\n\n他老了，腰彎得剛好，不用再彎。' : ''}`;
        }
        if (gray(s)) return `${field}\n\n他老了，腰彎得剛好，不用再彎。\n\n${turn(s, 'dy_field', ['「歪的，」他指著那塊田，「也長得好。」', ...FIELD_TALK])}`;
        return `${field}\n\n${turn(s, 'dy_field', FIELD_TALK)}`;
      },
      choices: [
        {
          text: '「後來怎麼不念了？」',
          show: (s, ctx) => !flag(s, 'dy_sparrow') && !ctx.data?.paid,
          out: {
            text: '「那天早上，底下沒有字了。」他說，「我坐著等。滿屋子的人都看著我。等到有一隻麻雀飛進來，落在柱子上，叫了兩聲。\n\n「沒有人寫過那隻麻雀。」\n\n他彎下腰，又插了一棵，插歪了。\n\n「我就跟著牠出去了。」',
            effects: [['flag', 'dy_sparrow'], ['insight', 3], ['mind', 2], ['sysexp', 20], ['log', '京郊的田裡，有一塊是歪的。種田的人從前替人念稿子，一個字也沒有錯過']],
          },
        },
        { text: '幫他插一行。', show: (s) => season(s) === 'spring', out: { text: '你插得比他還歪。\n\n他看了看，沒有說什麼，在你那一行旁邊又插了一行，陪著它歪。', effects: [['hours', 2], ['mind', 2]] } },
        { text: '走開。', out: {} },
      ],
    },
  },
};

/** The year the reward was sent down: the one after somebody went up the peak. */
const offered = (s) => yearWords(dateOf(s.vars.finger_day ?? s.day).year + 1);

const NOTICE = {
  id: 'dy_notice',
  trigger: 'explore',
  poi: 'wc_yamen',
  priority: 10,
  cond: lastNotice,
  title: '京兆府',
  text: '京兆府的照壁前，一個老書吏在貼告示。漿糊刷了三遍，紙撫得平平的。\n\n「皇上都走了，」你說，「還貼？」\n\n「明天就不貼了。」他說，「還剩這一張，不貼可惜。」\n\n他退後兩步看了看，問你：「你說，這是在尋誰？」',
  choices: [
    {
      text: '「我。」',
      out: {
        text: (s) => `他看著你，看了很久，又看了看告示。\n\n「是你啊。」他說。\n\n他從懷裡摸出一個布包，一層一層打開，裡頭是一塊靈石。\n\n「賞的。」他說，「${offered(s)}，朝廷撥下來的。我師父交給我，他師父交給他。」\n\n他把靈石放在你手裡，長長地出了一口氣。\n\n「好了。」他說，「完事了。」\n\n他把剛貼上去的那一張，又揭了下來。`,
        effects: (s) => [['flag', 'dy_found'], ['ls', 1], ['insight', 2], ['mind', 3], ['sysexp', 20], ['log', `京兆府貼了${cnCount(years(s))}年的尋人告示，尋的是你。領到了賞：一塊靈石`]],
      },
    },
    { text: '「不知道。」', out: { text: '「我也不知道。」他說，「我貼了四十年，就想有個人告訴我。」' } },
    { text: '走開。', out: {} },
  ],
};

/** Whoever learned it from whoever learned it from him. */
const masters = (s) => Math.max(0, Math.floor((emptyYears(s) - 40) / 40));

const GATE_TALK = [
  '「下雨天生意好。」他說，「沒下雨，他們也來，來聽我說從前上朝的事。沒有人信。」',
  '「我補的第一把傘，是我自己的。」他指了指頭頂。那把傘掛在門洞裡，上頭全是補丁，看不出原來是什麼顏色。',
  '他在數匣子裡的靈石。\n\n「國庫裡有七塊。」他小聲說，「你別說出去。」',
];

const GATE = {
  id: 'dy_gate',
  trigger: 'explore',
  poi: 'hc_gate',
  priority: 10,
  cond: (s) => light(s) && !!gateSitter(s),
  title: '午門',
  steps: {
    start: {
      text: (s) => {
        const who = gateSitter(s);
        if (who === 'sits') return '門洞裡坐著一個人，穿著黃袍，頭上什麼也沒戴。門洞裡有風，他把兩隻手攏在袖子裡。\n\n「都走了。」他說，「他們都有家。」';
        if (who === 'after') {
          return `午門的門洞裡擺著一個修傘的攤子。修傘的是個年輕人。\n\n「我師父${'的師父'.repeat(masters(s))}說，他從前當過皇帝。」他說。\n\n「你信嗎？」\n\n「${masters(s) ? '信不信，修一把傘都是一塊靈石。' : '他傘補得不好。'}」他說。`;
        }
        if (who === 'anybody') return '午門的門洞裡擺著一個修傘的攤子。\n\n「下雨天生意好。」修傘的說，「沒下雨，這裡涼快。」\n\n「沒有人趕你？」\n\n「誰趕？」他往裡頭看了看。裡頭是空的。';
        const old = gray(s) && s.seen.dy_gate.n % 2;
        return `午門的門洞裡擺著一個修傘的攤子。修傘的人低著頭穿線，穿了三回，沒有穿進去。\n\n${
          (s.seen.dy_gate?.n || 0) <= 1 && !flag(s, 'dy_meant')
            ? '他抬起頭來。他的袍子是黃的，補了好幾塊，洗得快看不出是黃的了。\n\n「修傘？」他說。'
            : old ? '他的頭髮白了，手倒是穩了，補得一點也不歪。\n\n「補正了，」他說，「反而沒有人來看了。」' : turn(s, 'dy_gate', GATE_TALK)
        }`;
      },
      choices: [
        { text: '「『散了吧』，是你說的？」', show: (s) => lastEmperor(s)?.at === 'gate' && !flag(s, 'dy_meant'), out: { next: 'meant' } },
        {
          text: '修一把傘。（一塊靈石）',
          show: menderThere,
          need: needLs(1),
          out: {
            text: (s) =>
              gateSitter(s) === 'mends'
                ? gray(s)
                  ? '他對著光看了看，補了一塊，補得很正。\n\n「一塊靈石。」他說。\n\n他把靈石收進一個匣子裡。匣子上貼著一張紙，紙黃了，還看得清兩個字：國庫。'
                  : '他對著光看了看，補了一塊，補歪了。\n\n「一塊靈石。」他說。\n\n他把靈石收進一個匣子裡。匣子上貼著一張紙，寫著兩個字：國庫。'
                : '他補得很快，針腳一行一行，密密的。\n\n「一塊靈石。」他說。',
            effects: [['ls', -1], ['mind', 1]],
          },
        },
        { text: '走開。', out: {} },
      ],
    },
    meant: {
      text: '「是我說的。」他說，「我說的是那張告示。」\n\n「他們都聽錯了？」\n\n「都聽錯了。」\n\n他想了想，笑了。\n\n「我沒有說破。」',
      choices: [{ text: '「為什麼不說破？」', out: { text: '「你沒有看見他們的臉。」他說。', effects: [['flag', 'dy_meant'], ['insight', 2], ['mind', 2], ['sysexp', 20], ['log', '午門的門洞裡，最後一個皇帝說：「散了吧」，說的是那張告示']] } }],
    },
  },
};

// ── 衛長庚 ──

const W = 'wei_changgeng';
const years = soughtFor;
/** (as one says it) how long ago it was. */
const when = (s) => {
  const n = yearNow(s) - dateOf(D(s).day).year;
  return n <= 0 ? '今年' : n === 1 ? '去年' : n === 2 ? '前年' : `${cnCount(n)}年前`;
};
/** What it was that came of the finger, as he sees it. */
const WEI_SAYS = {
  ash: '衛長庚還坐在那根肋骨上。海面上的黑少了，只剩下一縷一縷舊的，淡得像煙。\n\n「新的沒有了。」他說，「這些，是從前的。」\n\n他拿鯨骨撥了撥。\n\n「朝上喊了三千年的『萬歲』，也從這裡漂過去了。」他說，「你看，沒有比別的字重。」',
  sealed: (s) => `衛長庚在酒肆裡剝花生。\n\n「大衍沒有了。」你說。\n\n他剝到一半，停住了。\n\n「哪一年的事？」\n\n「${when(s)}。三月初一。」\n\n他蘸著酒，在桌上算了很久，把桌子擦了。\n\n「我沒有算到。」他說。\n\n他笑了，把花生推過來一點：「我沒有算到。」`,
  thrown: '衛長庚坐在星官署的台階上。監正的官服疊得整整齊齊，放在一旁，上頭壓著一本摺子。\n\n「辭官的摺子。」他說，「那根手指扔下去那一年寫的。一直沒有遞。」\n\n「現在呢？」\n\n「現在沒有人收了。」\n\n他看了看你，把摺子拿起來。\n\n「遞給你吧。」',
  lost: (s) => `衛長庚坐在星官署的台階上，剝一個橘子。\n\n「他們貼了${cnCount(years(s))}年的告示，」他說，「『知情來報者，賞』。沒有一個人來問過我。」`,
  same: (s) => `衛長庚站在山壁底下，背著手，聽皇城的鐘。\n\n「那天我告假。」他說，「${cnCount(Math.max(200, Math.round((200 + yearNow(s) - 3012) / 10) * 10))}年，頭一回。」`,
  free: (s) => `衛長庚站在山壁底下，臉朝著皇城那一邊。\n\n「${palaceEmpty(s) ? '那天' : '今天'}早上，他們又問了：衛監正呢？」他說。\n\n「你怎麼說？」\n\n「我說：來了。」\n\n他停了很久。\n\n「他們回過頭來看我。一屋子的人，一個一個地回過頭來。」`,
};

const heardIt = (n) => [(s) => { dayanOf(s).wei = n; }];

const WEI = {
  id: 'wei_dayan',
  trigger: 'visit',
  npc: W,
  priority: 12,
  cond: (s) => {
    const d = dayanOf(s);
    return !!d && s.day > d.day && (d.wei == null || (d.free != null && s.day > d.free && d.wei < 2));
  },
  title: '衛長庚',
  steps: {
    start: {
      text: (s) => { const t = WEI_SAYS[endWay(s)]; return typeof t === 'function' ? t(s) : t; },
      choices: [
        // in his own words: 'ash'
        {
          text: '「最後那一個，是自己走的。」',
          show: (s) => endWay(s) === 'ash',
          out: {
            text: (s) => (flag(s, 'dy_met') ? '「我聽說了。」他說，「他說了一個字，是不是？」\n\n「餓。」\n\n他點了點頭，看著海，看了很久。\n\n「三千年，」他說，「他們自己說的第一個字。」' : '「我聽說了。」他說，「坐了兩炷香，一句話也沒有說。」\n\n他想了想。\n\n「三千年，」他說，「那是他們頭一回，沒有照著念。」'),
            effects: [...heardIt(1), ['favor', W, 4], ['insight', 2], ['sysexp', 20]],
          },
        },
        { text: '陪他喝一杯。', show: (s) => endWay(s) === 'sealed', out: { text: '你們喝了一杯，又一杯。他一直在笑。', effects: [...heardIt(1), ['hours', 1], ['favor', W, 4], ['mind', 3], ['sysexp', 20]] } },
        { text: '「准了。」', show: (s) => endWay(s) === 'thrown', out: { text: '他站起來，朝你拱了拱手，拱得很正。\n\n「謝道友。」他說。', effects: [...heardIt(1), ['favor', W, 8], ['mind', 3], ['sysexp', 20], ['log', '准了衛長庚辭官的摺子']] } },
        { text: '「你自己准。」', show: (s) => endWay(s) === 'thrown', out: { text: '他想了想，從袖子裡摸出筆，在摺子底下寫了兩個字，吹了吹。\n\n「准了。」他說。', effects: [...heardIt(1), ['favor', W, 8], ['mind', 3], ['sysexp', 20], ['log', '衛長庚准了自己辭官的摺子']] } },
        {
          text: '「問你，你會說嗎？」',
          show: (s) => endWay(s) === 'lost',
          out: {
            text: (s) => `「會。」他說，「我會說：在他手上。」\n\n他看了看你的手腕${flag(s, 'finger_thrown') ? '。那裡什麼也沒有了。\n\n「現在，」他說，「我會說：不在了。」\n\n' : '，又低下頭去剝橘子。\n\n'}「我每天都等著人來問。」他說，「官服都沒敢換。」\n\n他把橘子掰開，給了你一半。`,
            effects: [...heardIt(1), ['favor', W, 6], ['mind', 3], ['sysexp', 20]],
          },
        },
        { text: '「為什麼告假？」', show: (s) => endWay(s) === 'same', out: { next: 'why' } },
        { text: '陪他站一會兒。', show: (s) => endWay(s) === 'free', out: { text: '你們站了一會兒。皇城那邊，有人在笑，有人在吵架，有人在問誰拿了他的鞋。', effects: [...heardIt(2), ['favor', W, 10], ['mind', 3], ['sysexp', 20]] } },
      ],
    },
    why: {
      text: '「想知道，不去，會怎麼樣。」他說。\n\n鐘響了。他數到第七下，等了等，才往下數。\n\n「現在知道了。」他說，「他們每天早上問一遍：衛監正呢？有人答：告假。我就站在旁邊。」',
      choices: [
        {
          text: '「有辦法嗎？」',
          out: {
            text: (s) => `「那兩個字，寫下去就沒有乾。」他說，「我碰不到。在那一天，我告了假。」\n\n他看了看你。\n\n「你從來就不在裡頭。」他說，「沒有乾的東西，洗得掉。」\n\n「歸墟那麼遠。」\n\n「不用歸墟。乾了的，才要歸墟。」他往東邊指了指，「${ferryTold(s) ? '你認得那個擺渡的。他腳底下就是。' : '大江就夠了。'}」`,
            effects: [...heardIt(1), ['favor', W, 4], ['insight', 2], ['sysexp', 20], ['log', '衛長庚說，太極殿案上那兩個字一直沒有乾。沒有乾的墨，大江的水就洗得掉']],
          },
        },
      ],
    },
  },
};

export default [WALK, LEAVE, HALL, STEPS, WASH, SEA, FIELD, NOTICE, GATE, WEI];
