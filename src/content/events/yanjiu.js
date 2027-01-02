// (3.2) 衍九 (docs/3.2化神做法.md 二): he tells you beforehand (yj_told), comes in the third 重 of your 雷劫 (yj_thunder), and there
// are as many ends to it as there are ways through it: he owns himself beaten (yj_sat), leaves a star in your hand (yj_star), or
// a stone on the ground (yj_stone); promised his star taken through the gate after all that, he goes ahead to 雷澤 and waits for
// you there by the water (yj_leize). To one who is past the thunder already: 「晚了一步。」 (yj_late). And 候門坡 with one fewer at the
// fire (hm_less; if you never saw him there: events/houmen.js hm_first). The rules: world/yanjiu.js; the fight: world/yanfight.js.
//
// What he wants is not to live. He was fifty years an emperor who read each morning what he would say that day; he read 「帝笑」,
// and laughed, and has wondered since who that was. Behind the gate nothing is written: if he laughs there, it is he.

import { flag, met } from '../helpers.js';
import { cnCount, yanjiuLeft, yearNow, yearWords, ownPit } from '../../world/tianqing.js';
import { YAN, yanAtBoard, yanEnd, yanEndOf, yanLives, yanPromise, yanWouldTell, yjOf, yjState } from '../../world/yanjiu.js';

const HM = ['houmen'];
const join = (...parts) => parts.flat().filter(Boolean).join('\n\n');
const Y = (s) => yjOf(s) || {};
/** 衍九, to one who knows who that is. */
const he = (s, other = '他') => (met(s, YAN) ? '衍九' : other);
/** When his body stops, as he says it. */
const when = (s) => (yanjiuLeft(s) > 0 ? `${cnCount(yanjiuLeft(s))}年以後` : '今年五月');

const IT_ENDS = yearWords(3401);
/** You say you will. */
const PROMISE = '「你那顆星，我替你帶過門去。」';
/** …and it sits beside you, or (the thunder behind you) goes on ahead to 雷澤. */
const promised = [
  (x) => yanPromise(x),
  ['favor', YAN, 20], ['mind', 4], ['insight', 2], ['sysexp', 40], ['log', '答應衍九，把他的那顆星，帶過天門去'],
];
const GOES = `他想了很久。\n\n「它不會笑。」他說。\n\n「你怎麼知道？」\n\n他沒有回答。過了一會兒，他撐著膝蓋，站了起來。\n\n「書上寫的，是${IT_ENDS}。」他說，「要早一點走，只有雷改得動。雷澤的雷，夠多。」\n\n「我陪你去。」\n\n「我走得慢，先去了。」他說，「你來的時候，往水邊找。」`;
/** The same word given before the thunder has come for you: he comes all the same, and sits down in it with you. */
const COMES_ANYWAY = '他那兩根手指停在半空，沒有收回去。\n\n「星？」\n\n「放得進袖子裡。」你說，「門開的時候，我帶著它走進去。」\n\n他想了很久。不鞘的一步棋，大概也沒有想過這麼久。\n\n「它不會笑。」他說。\n\n「你怎麼知道？」\n\n衍九張了張嘴，沒有說出話來。\n\n「……那我還是要來。」過了一會兒，他說，「雷總要有人接。我替你接一半。」';
/** What he wants it for. */
const WHY = '「走進去，」他說，「站一會兒。看看我會不會笑。」\n\n你沒有聽懂。\n\n「這邊的，都是寫好的。」他說，「我笑一下，也要回頭想一想，是誰在笑。那邊沒有人寫。我要是笑了，就是我。」';
/** …and if he cannot: two fingers, held so far apart. */
const STAR = '「一顆星，」他朝平原那邊看了一眼，「落在那裡。這麼小。」\n\n他用兩根手指比了一下，比一枚棋子還小。';

/** At the board, on any other day (events/houmen.js yj_visit): what he came for, or said he would; and your word. */
export const WHAT_FOR = {
  text: '「你要我的身子，做什麼？」',
  show: (s) => (Y(s).told != null || !!Y(s).n || Y(s).late != null) && Y(s).why == null,
  out: {
    text: (s) => `${WHY}\n\n「走不進去呢？」你問，「你這一副，到了那一天呢？」\n\n「${when(s)}。」他說。他一向記得很清楚。\n\n${STAR}`,
    effects: [(x) => { yjState(x).why = x.day; }, ['insight', 2], ['mind', 1], ['sysexp', 20], ['log', '衍九想走進門裡，看看自己會不會笑']],
  },
};
export const GIVE_HIM = {
  text: PROMISE,
  show: (s) => Y(s).why != null && Y(s).promise == null,
  out: { text: (s) => (s.player.realm >= 5 ? GOES : COMES_ANYWAY), effects: promised },
};

// ── he says so beforehand ──

/** What he says of that body of yours, by what is written on your page. */
const YOURS = {
  wash: '「上面一個字也沒有。」他說，「誰在裡面，都沒有人管。」',
  none: '「你那一頁是白的。」他說，「誰在裡面，都沒有人管。」',
  keep: '「上面寫著，門開的那一天，它走得進去。」他說，「裡面是誰，沒有寫。」',
  write: '「上面只有一行，是你自己寫的。」他說，「那隻手，管不到它。」',
  open: '「上面的字還是濕的。」他說，「換一個人接著寫，也看不出來。」',
};

const told = {
  id: 'yj_told',
  trigger: 'visit',
  npc: YAN,
  nodes: HM,
  once: true,
  priority: 40,
  cond: (s) => flag(s, 'hm_met') && yanWouldTell(s),
  title: '衍九',
  steps: {
    start: {
      text: (s) =>
        join(
          '衍九今天沒有報數。\n\n他把手裡的黑子放回罐子裡，蓋上了蓋子。不鞘抬起頭，看了他一眼。',
          Y(s).n ? '「上一回，我沒有先說。」衍九說，「這一回，先說好。」' : '「你快要渡劫了。」衍九說。\n\n「看得出來？」\n\n「看得出來。」他說，「我先告訴你一件事。下棋也要先說好，誰執黑。」',
        ),
      choices: [{ text: '「什麼事？」', out: { next: 'what' } }],
    },
    what: {
      effects: [(x) => { yjState(x).told = x.day; }],
      text: (s) =>
        join(
          `「我這副身子，書上寫了哪一天停。」他說，「${when(s)}。早一天不行，晚一天也不行。我試過。」\n\n「門不會在那以前開。」他說，「我走不進去了。」`,
          '他看著你，看了一會兒。\n\n「你這一副，不一樣。」',
          YOURS[ownPit(s)],
          '你等他說下去。',
          '「渡化神這一關，到了第三重雷，元嬰要離了身子，上去接。」他說，「有那麼一會兒，身子是空的。」\n\n雲娘手裡的壺，停了一下。\n\n「我會來。」衍九說。',
        ),
      choices: [
        {
          text: '「那你來。」',
          out: {
            text: '「好。」他說。他好像鬆了一口氣。\n\n「我怕你說，讓我等一等。」',
            effects: [(x) => { yjState(x).said = 'come'; }, ['favor', YAN, 4], ['mind', 2], ['insight', 1], ['sysexp', 25], ['log', '衍九先告訴你：第三重雷的時候，他會來']],
          },
        },
        {
          text: '「我會請人守著。」',
          out: {
            text: '「應該的。」他說，「請個好一點的。」\n\n不鞘咳嗽了一聲。',
            effects: [(x) => { yjState(x).said = 'guard'; }, ['favor', YAN, 2], ['insight', 1], ['sysexp', 25], ['log', '衍九先告訴你：第三重雷的時候，他會來']],
          },
        },
        { text: '「你要我的身子，做什麼？」', out: { next: 'why' } },
      ],
    },
    why: {
      effects: [(x) => { Object.assign(yjState(x), { said: 'gate', why: x.day }); }, ['insight', 2], ['sysexp', 25], ['log', '衍九先告訴你：第三重雷的時候，他會來。他想走進門裡，看看自己會不會笑']],
      text: `${WHY}\n\n雲娘把壺提了起來，沒有倒。\n\n「走不進去呢？」你問，「你這一副，到了那一天呢？」\n\n「跟大家一樣。」他說。\n\n${STAR}`,
      choices: [
        {
          text: PROMISE,
          out: {
            text: COMES_ANYWAY,
            effects: promised,
          },
        },
        { text: '「那也不能給你。」', out: { text: '「我知道。」他說，「我就是先告訴你一聲。」\n\n他打開棋罐，把那枚黑子又拿了出來。', effects: [['favor', YAN, 3], ['mind', 2]] } },
      ],
    },
  },
};

// ── in the third 重 ──

/** What there is between you, as he walks up: a promise; a time before; his word that he would; nothing said yet; nobody you know. */
function between(s) {
  const y = Y(s);
  return y.promise != null ? 'keeps' : y.lost ? 'again' : y.told != null ? 'told' : met(s, YAN) ? 'late' : 'stranger';
}
const asks = (s) => ['late', 'stranger'].includes(between(s));

const EMPTY = '你的元嬰已經離了身子，正要往上去。你低頭看了一眼：你的身子站在原地，眼睛睜著，裡面沒有人。';
const COMES = {
  told: () => ['「我說過我會來。」衍九說。', EMPTY, '「就是這一刻。」他說。'],
  late: () => [EMPTY, '「下棋要先說好，誰執黑。」衍九說，「我沒有先告訴你。所以我問你一句。」\n\n他看著你的身子。\n\n「這一副，你還要不要？」'],
  stranger: () => [EMPTY, '「我想問你一句話。」他說。\n\n「這副身子，你還要不要？」'],
  again: (s) => [`他的一隻袖子焦了，走路的時候，有一條腿慢了半拍。`, `「又是這一刻。」${he(s)}說，「上一回，只差這麼一點。」\n\n他用兩根手指比了一下。\n\n你的身子又空了。`],
  keeps: () => ['他走到你旁邊，坐下來，從袖子裡拿出一張棋盤，擺在膝上。', '「你上去吧。」衍九說，「身子，我替你看著。」\n\n「雷呢？」\n\n「一人一半。」'],
};

/** It is settled, for this 劫: how he is there. */
const now = (how) => (x) => { if (x.jie) x.jie.yj = how; };
const FIGHT = { text: '「來吧。」', show: (s) => between(s) !== 'keeps', out: { text: '「好。」他說。\n\n他把兩隻袖子往上捲了一捲，捲得很整齊。', effects: [now('fight')] } };
const NOT_NOW = {
  text: '「要。現在不行。」',
  show: asks,
  out: {
    text: (s) =>
      join(
        met(s, YAN) ? '「好。」衍九說。他好像早就猜到了。' : '「好。」他說。\n\n他等了一下，像是怕自己聽錯了。',
        met(s, YAN) ? '「那我回去下棋。」他說，「過了這一關，來候門坡，告訴我一聲。」' : '「那我回去了。」他說，「我在候門坡，下棋。你過了這一關，來找我。」',
        '他轉過身，沿著來的路，走回雲裡去了。雷還是落在他左邊，落在他右邊。',
      ),
    effects: [now('away'), (x) => { yjState(x).sent = x.day; }, ['favor', YAN, 3], ['log', (s) => `第三重雷的時候，${he(s, '有人從雲裡走下來，')}問你那副身子還要不要。你說，現在不行。他就走了`]],
  },
};
const GIVE = {
  text: PROMISE,
  out: {
    text: (s) => `他停住了。雷也停了一下，像是也在等。\n\n「星？」\n\n「放得進袖子裡。」你說，「門開的時候，我帶著它走進去。」\n\n他低下頭，看了看自己的手，把它收回了袖子裡。\n\n「它不會笑。」他說。\n\n「你怎麼知道？」\n\n${he(s, '那個人')}很久沒有說話。然後他在你旁邊坐下來，從袖子裡拿出一張棋盤，擺在膝上。\n\n「上去吧。」他說，「雷，一人一半。」`,
    effects: [...promised, now('sit')],
  },
};

const thunder = {
  id: 'yj_thunder',
  trigger: 'scheduled',
  title: '第三重雷',
  steps: {
    start: {
      effects: [(x) => { const y = yjState(x); y.n = (y.n || 0) + 1; }],
      text: (s) =>
        join(
          '第三重雷落下來的時候，有人從雲裡走了過來。\n\n他走得不快。雷落在他左邊，落在他右邊，他連頭也沒有偏。',
          between(s) === 'again' ? '' : met(s, YAN) ? '袖口上那一點金線，一亮一亮的。是衍九。' : '是一個你沒有見過的老人。袍子舊得看不出顏色，袖口上還剩一點金線，一亮一亮的。',
          COMES[between(s)](s),
        ),
      choices: [
        { text: '「那就一人一半。」', show: (s) => between(s) === 'keeps', out: { text: '你往上去的時候，聽見他在底下，落了一子。', effects: [now('sit')] } },
        {
          text: '「你不自己走進去了？」',
          show: (s) => between(s) === 'keeps',
          out: { text: '「想。」他說，「想了一千多年。」\n\n他落了一子。\n\n「可是你說，你會帶。」他說，「你說的這句話，書上沒有。」', effects: [now('sit'), ['mind', 2]] },
        },
        FIGHT,
        NOT_NOW,
        { text: '「你要它做什麼？」', show: (s) => between(s) !== 'keeps' && Y(s).why == null, out: { next: 'why' } },
        { ...GIVE, show: (s) => ['told', 'again'].includes(between(s)) },
      ],
    },
    why: {
      effects: [(x) => { yjState(x).why = x.day; }],
      text: (s) =>
        join(
          `「${when(s)}，我這一副就停了。」他說，「書上寫的，一天也不差。門不會在那以前開。」`,
          '「你要走進門裡去？」\n\n「站一會兒。」他說，「看看我會不會笑。」',
          '雷在你們頭頂上滾。他說得很慢，好像一點也不趕。\n\n「這邊的，都是寫好的。我笑一下，也要回頭想一想，是誰在笑。」他說，「那邊沒有人寫。我要是笑了，就是我。」',
          '「走不進去呢？」\n\n「一顆星，落在西邊的平原上。」他用兩根手指比了一下，比一枚棋子還小，「這麼小。」',
        ),
      choices: [FIGHT, GIVE, NOT_NOW],
    },
  },
};

// ── afterwards ──

const sat = {
  id: 'yj_sat',
  trigger: 'scheduled',
  title: (s) => he(s, '從雲裡走下來的人'),
  steps: {
    start: {
      text: (s) =>
        join(
          '雲散了。',
          `${he(s, '那個人')}坐在地上。他的頭髮全白了。剛才還不是。`,
          met(s, YAN) ? '' : '「衍九。」他說，「我的名字。贏了棋，總要知道贏的是誰。」',
          '「下棋要認輸，」他說，「得說一聲。我輸了。」',
        ),
      choices: [
        {
          text: (s) => (flag(s, 'hm_met') ? '「回去吧。雲娘的水開了。」' : '「你走吧。」'),
          out: {
            text: '「也好。」他撐著膝蓋站起來，站了兩次，才站穩，「我還有一盤棋，沒有下完。」\n\n他往西走了幾步，又回過頭來。\n\n「那副身子，」他說，「你好好用。」',
            effects: [['meet', YAN], ['favor', YAN, 10], ['mind', 4], ['insight', 2], ['sysexp', 40], ['log', '衍九認輸了。他的頭髮全白了']],
          },
        },
        { text: '「你要它做什麼？」', show: (s) => Y(s).why == null, out: { next: 'why' } },
        { text: PROMISE, show: (s) => Y(s).why != null, out: { text: GOES, effects: [['meet', YAN], ...promised] } },
      ],
    },
    why: {
      effects: [(x) => { yjState(x).why = x.day; }, ['meet', YAN]],
      text: (s) => `「走進門裡去，」他說，「站一會兒。看看我會不會笑。」\n\n「這邊的，都是寫好的。我笑一下，也要回頭想一想，是誰在笑。那邊沒有人寫。我要是笑了，就是我。」\n\n他看了看自己的手。\n\n「${when(s)}，我這一副就停了。門不會在那以前開。」他說，「一顆星，落在西邊的平原上。這麼小。」\n\n他用兩根手指比了一下，比一枚棋子還小。`,
      choices: [
        { text: PROMISE, out: { text: GOES, effects: promised } },
        { text: '扶他起來。', out: { text: '他很輕，輕得像一件衣裳。\n\n「我還有一盤棋，沒有下完。」他說。\n\n他往西走了。走出去很遠，你還看得見那一頭白髮。', effects: [['favor', YAN, 10], ['mind', 4], ['insight', 1], ['sysexp', 40], ['log', '衍九認輸了。他的頭髮全白了']] } },
      ],
    },
  },
};

/** The day he went, and the day that was written. */
const notThen = (s) => (yearNow(s) < 3401 ? `書上寫的，是${IT_ENDS}。今年是${yearWords(yearNow(s))}。` : '');

const star = {
  id: 'yj_star',
  trigger: 'scheduled',
  title: '一顆很小的星',
  text: (s) =>
    join(
      s.vars.lj?.how === 'lost'
        ? '你醒來的時候，一隻手是握著的。\n\n你旁邊那塊地方，空著。棋盤還擺在那裡，他接一道雷，落一子，擺得整整齊齊的。'
        : '雲散了。\n\n你旁邊那塊地方，空著。棋盤還擺在那裡，他接一道雷，落一子，擺得整整齊齊的。',
      s.vars.lj?.how === 'lost' ? '你鬆開手指。掌心裡有一點光，很輕，涼涼的，比一枚棋子還小。是一顆星。' : '有什麼東西，落在你的掌心裡。很輕，涼涼的，比一枚棋子還小。是一顆星。',
      '你沒有去讀它。',
      notThen(s),
      '這一天，是他自己挑的。',
    ),
  choices: [
    {
      text: '收進袖子裡。',
      out: {
        text: '它在袖子裡，一點聲音也沒有。',
        effects: [['meet', YAN], ['item', 'yan_star', 1], ['mind', 6], ['insight', 3], ['sysexp', 60], ['log', '衍九替你接了一半的雷。他的星，在你的袖子裡']],
      },
    },
  ],
};

const stone = {
  id: 'yj_stone',
  trigger: 'scheduled',
  title: '一枚黑子',
  text: (s) =>
    join(
      s.vars.lj?.how === 'lost' ? '你坐起來的時候，看見地上有一個焦黑的圈。' : '雲散了。地上有一個焦黑的圈。',
      `${he(s, '那個人')}沒有了。圈子的中間，有一枚黑子。`,
      '你撿了起來。還是燙的。',
      '西邊的天上，有什麼東西落了下去，很小，一下子就看不見了。',
      notThen(s),
    ),
  choices: [
    {
      text: '收起來。',
      out: {
        text: '過了很久，它才涼。也沒有全涼。',
        effects: [['meet', YAN], ['item', 'yan_stone', 1], ['mind', 2], ['insight', 2], ['sysexp', 40], ['log', '衍九死在你的雷劫裡。他留下了一枚黑子']],
      },
    },
  ],
};

// ── 雷澤, by the water ──

const leize = {
  id: 'yj_leize',
  trigger: 'visit',
  npc: YAN,
  nodes: ['leize'],
  priority: 40,
  title: '水邊',
  steps: {
    start: {
      text: '水邊有一塊乾的地方。衍九坐在那裡，膝上擺著一張空棋盤。雷一道一道落在水面上，離他最近的那一道，只有三步遠。\n\n「你來了。」他說。\n\n「你一直在等？」\n\n「這裡的雷，一天要落好幾回。」他說，「我都讓它先過去。」\n\n「怕什麼？」\n\n「怕沒有人撿。」',
      choices: [
        { text: '在他旁邊坐下來。', out: { next: 'last' } },
        { text: '「再等等。」', out: { text: '「不急。」他說，「這裡的雷，天天都有。」' } },
      ],
    },
    last: {
      text: (s) => `你們看著水，看了很久。\n\n「雲娘那裡，」他說，「碗，扣過來就好。」\n\n「嗯。」\n\n「棋，讓不鞘替我下。」他說，「他知道我下一步要走哪裡。」\n\n雲低了下來。水面上的電光，一條一條，往這邊走。\n\n衍九抬起頭，看著它。\n\n「書上那一行，寫的是${yearNow(s) < 3401 ? yearWords(3401) : '今年'}，五月，早上，坐在棋盤前面。」\n\n他忽然笑了一聲。\n\n「不是今天。」他說。`,
      choices: [
        {
          text: '「不是今天。」',
          out: {
            text: '雷落下來了。\n\n你沒有閉眼。光很亮，亮得什麼也看不見。然後水面上靜了，一圈一圈的紋往外走，走遠了。\n\n棋盤還在。上面有一枚黑子，不知道是什麼時候落的。\n\n有一點光從他坐過的地方浮起來，飄到你面前，停住了。\n\n你伸出手。它落在你的掌心裡，比一枚棋子還小。',
            effects: [(x) => yanEnd(x, 'star'), ['item', 'yan_star', 1], ['hours', 3], ['mind', 8], ['insight', 4], ['sysexp', 60], ['log', '在雷澤的水邊，陪衍九等到了那一道雷。他的星，在你的袖子裡']],
          },
        },
      ],
    },
  },
};

// ── too late ──

const late = {
  id: 'yj_late',
  trigger: 'visit',
  npc: YAN,
  nodes: HM,
  priority: 40,
  cond: (s) => flag(s, 'hm_met') && s.player.realm >= 5 && yanAtBoard(s) && Y(s).late == null && Y(s).beat == null && Y(s).promise == null,
  title: '衍九',
  steps: {
    start: {
      effects: [(x) => { yjState(x).late = x.day; }],
      text: (s) =>
        Y(s).sent != null
          ? '衍九抬起頭，看了看你，又看了看你身後的天。\n\n「過了。」他說。\n\n「過了。」\n\n「嗯。」他把棋罐往旁邊挪了挪，空出一塊地方，「坐。」\n\n過了一會兒，他說：「你說『現在不行』的時候，我其實，鬆了一口氣。」'
          : '衍九看了你一眼，把手裡的黑子放下了。\n\n「晚了一步。」他說。\n\n「什麼晚了？」\n\n「你渡劫的時候，有一刻，身子是空的。」他說，「我本來想去。」\n\n「怎麼沒有去？」\n\n「不鞘那一步，想了三年，正好在那一天落下來。」他說，「我看了一會兒棋。抬起頭，雲已經散了。」\n\n雲娘在爐子那邊說：「他懊惱了好幾天。」',
      choices: [
        { text: '「你要它做什麼？」', show: (s) => Y(s).why == null, out: { next: 'why' } },
        { text: PROMISE, show: (s) => Y(s).why != null, out: { text: GOES, effects: promised } },
        { text: '「幸好。」', out: { text: '「嗯。」他說，「幸好。」\n\n他想了想，又補了一句：「不知道是誰在說『幸好』。」', effects: [['favor', YAN, 3], ['mind', 3], ['sysexp', 25], ['log', '衍九說，你渡劫的那一刻，他本來想來']] } },
      ],
    },
    why: {
      effects: [(x) => { yjState(x).why = x.day; }, ['insight', 2], ['sysexp', 25], ['log', '衍九想走進門裡，看看自己會不會笑']],
      text: (s) => `「走進門裡去，」他說，「站一會兒。看看我會不會笑。」\n\n「這邊的，都是寫好的。我笑一下，也要回頭想一想，是誰在笑。那邊沒有人寫。我要是笑了，就是我。」\n\n「你自己那一副呢？」\n\n「${when(s)}就停了。門不會在那以前開。」他朝平原那邊看了一眼，「一顆星，落在那裡。這麼小。」\n\n他用兩根手指比了一下，比一枚棋子還小。`,
      choices: [
        { text: PROMISE, out: { text: GOES, effects: promised } },
        { text: '「那就把這盤棋，慢慢下完。」', out: { text: '「好。」他說。\n\n他把那枚黑子又拿了起來，想了一想，這一回，想了很久。', effects: [['favor', YAN, 4], ['mind', 3]] } },
      ],
    },
  },
};

// ── 候門坡, one fewer ──

/** What you have of him to show them (after his star in your hand, or the stone; or nothing: his day came round). */
const howGone = (s) => yanEndOf(s)?.how || 'old';
const SHOWN = {
  star: (s) => `你把袖子打開一點，讓她看。\n\n雲娘低下頭，看了很久。\n\n「這麼小。」她說。\n\n${Y(s).walk != null ? '「他說，碗扣過來就好。」' : '「他替我接了一半的雷。」你說。'}`,
  stone: () => '你把那枚黑子放在棋盤邊上。它還是燙的。\n\n雲娘看了看它，又看了看你。\n\n「他自己要去的。」她說，「我給他裝了一壺茶。他沒有帶。」',
  // (by the water, waiting for you; or here)
  old: (s) =>
    Y(s).walk != null
      ? '「他去雷澤以前，」雲娘說，「跟我說，你會來的。他怕你找不到，還說了兩遍：水邊，水邊。」\n\n你沒有說話。\n\n「後來他那一天到了。」她說，「雷還沒有挑好。」'
      : '「那天早上，」雲娘說，「他出來，報了一個『零』。落了一子，就坐在那裡。」\n\n「我倒了茶，他沒有喝。我才知道。」',
};

const less = {
  id: 'hm_less',
  trigger: ['arrive', 'explore'],
  poi: 'hm_fire',
  auto: true,
  nodes: HM,
  once: true,
  priority: 16,
  // (not where you never saw them but as two: 雲娘 had turned his bowl over long before: houmen.js hm_first)
  cond: (s) => flag(s, 'hm_met') && !flag(s, 'hm_less') && !!yanEndOf(s) && !yanLives(s),
  title: '候門坡',
  text: (s) =>
    join(
      '火還是那堆火。棋盤邊上，只坐著一個人。\n\n不鞘看著棋盤。他對面的那塊石頭，空著。',
      SHOWN[howGone(s)](s),
      '她走到爐子邊上，從正著放的那幾隻碗裡，拿起一隻乾的，擦了擦，扣了過去。\n\n二十四隻。\n\n然後她開始倒茶。倒了三碗，才停下來。第三碗前面，沒有人。',
      '「他下一步，」不鞘忽然開口，「走這裡。」\n\n他伸手到對面的罐子裡，拿出一枚黑子，落了下去。',
    ),
  choices: [
    { text: '喝那第三碗。', out: { text: '茶很苦。喝到第三口，還是苦的。', effects: [['flag', 'hm_less'], ['hours', 1], ['mind', 4], ['favor', 'yun_niang', 5], ['favor', 'bu_qiao', 3], ['sysexp', 25], ['log', '候門坡少了一個人。雲娘還是倒三碗茶']] } },
    { text: '把它留在那裡。', out: { text: '茶涼了，雲娘就把它倒掉，再倒一碗熱的。\n\n「習慣了。」她說。', effects: [['flag', 'hm_less'], ['hours', 1], ['mind', 3], ['favor', 'yun_niang', 4], ['favor', 'bu_qiao', 3], ['sysexp', 25], ['log', '候門坡少了一個人。雲娘還是倒三碗茶']] } },
  ],
};

export default [told, thunder, sat, star, stone, leize, late, less];
