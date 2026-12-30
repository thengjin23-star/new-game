// 歸墟 (2.3「歸墟」, docs/2.3歸墟做法.md 一; world/xu.js): the ferryman's last trip down. At any of his piers, once he
// has told you who he is, 「老人家，帶我下歸墟。」(content/events/ferryman.js DOWN) — he puts the oar down: 「最後一趟。」
// The river takes the boat down to the sea and, in one night, over 歸墟's rim and down to 墟底 (world/maps/guixu.js).
// There his boat waits where it came down: whenever you will, you are on it and away. Coming back up he puts in at
// the reef further in, where an old man sits (玄微: 2.3's next steps), and then at the pier you boarded at. After the
// first time 歸墟 knows you: from the rim's edge you walk down the water yourself, and back up it.
//
// No realm bars the way: 「底下的東西，不看你是什麼境界。」 From 系統五級 it can tell you how bad it is down there.
// (墨色的你, the 洇墨, the last of the 天河's water and what it washes out: 2.3's next steps.)
import { flag, variant } from '../helpers.js';
import { ferryTold } from '../../world/ferryman.js';
import { inkOf, pageEnd } from '../../world/page.js';
import {
  XU_PIERS, xuOf, xuDown, xuKnows, boatWaits, goDown, goUp, inkSelfThere, inkSelfEdge, inkSelfUp, inkSelfDown, inkSelfPower, inkSelfFight, inkSelfBeaten, inkWords,
  canWash, canWrite, canThrow, suPageOpen, keepPage, washPage, writePage, throwFinger,
  doubleUp, doubleMet, doubleWords, doublePower, doubleFight, doubleBeaten,
  ninthHere, climbedReef, climbReef, askDue,
} from '../../world/xu.js';
import { HATE, answerHim, hateOf, pastHate, sysSay } from '../../world/system.js';
import { FRAGMENTS, FRAGMENT_TOTAL, NINTH } from '../fragments.js';
import { cnNum } from '../../core/calendar.js';
import { palaceEmpty } from '../../world/dayan.js';

const XD = ['gx_xudi'];
const RIM = ['gx_rim'];

/** How far the system has come (0: none bound). */
const sysLv = (s) => (s.sys?.bound ? s.sys.lv || 0 : 0);
/** Awake: the system knows its name, and speaks as 玄微 (content/events/chapter.js sys_awaken). */
const awake = (s) => !!s.flags?.sys_awakened;
/**
 * The system's words (none bound: none); once it remembers all of it and has asked you 「你恨我嗎？」, 玄微's
 * (world/system.js sysSay: 只改……它之後說話的口氣).
 */
const says = (s, plain, his) => (s.sys?.bound ? sysSay(s, plain, his) : '');
const join = (parts) => parts.filter(Boolean).join('\n\n');
/** The pier you are at (one of his), else 白鶴渡. */
const pierHere = (s) => (XU_PIERS[s.player.loc] ? s.player.loc : 'crane_ferry');

/**
 * What each way of ending your page comes to, set out before you choose (docs/2.3歸墟做法.md 三: 「選之前，卡上把代價寫
 * 清楚」). Chosen, it stays chosen.
 */
const KEEP_COST = [
  '【留著】墨照舊，一行也不少。天驕榜上，你的名字會往上爬；運氣好一點，打倒的東西，掉的寶略多；雷劫照舊找得到你。',
  '代價：命簿抄不到化神以上。天上那道縫，你過不去。',
  '選了，就不能改——至少，現在不能。',
].join('\n\n');
const WASH_COST = [
  '【洗掉】墨歸零。寫了的那幾行，洗掉；還沒寫的，不再寫。天驕榜上你那一格，空了；雷劫找不到你；那個蒼老的聲音，不再來；還沒結嬰的，心魔弱一點。',
  '拿到的好處都還在——那些是真的。只是命簿上，從此沒有你：還是一介散修。',
  '選了，就不能改——至少，現在不能。',
].join('\n\n');
const WRITE_COST = '代價：那隻手只會抄舊的，寫不出新的命。你寫了一行新的，它就學會了一行。';
const WRITE_SELF_COST = [
  '【自己寫】那隻手再也寫不了你：你那一頁上的墨洗掉，命簿上，你那一頁只有這一行。那一頁不是空的，也就沒有「飛升」底下那一塊空白：天上那道縫，擋不住你。',
  WRITE_COST,
  '只能寫一次。選了，就不能改。',
].join('\n\n');
const WRITE_SU_COST = [
  '【給她下一頁】她那一頁，會多出一頁。你自己那一頁，照「留著」算：墨照舊，運氣好一點；天上那道縫，你過不去。',
  WRITE_COST,
  '只能寫一次。選了，就不能改。',
].join('\n\n');
const THROW_COST = '【扔掉手指】手腕上那一點紅，洗掉；那隻手，再也拿不回它。';

/** 系統五級 and up: what is down there, against you. */
function sysSays(s) {
  if (sysLv(s) < 5 || pageEnd(s)) return '';
  if (hateOf(s)) return hisScan(s);
  if (!inkSelfThere(s)) return '叮——下方掃描完畢。墨，很多，一灘一灘，有幾灘還在動。凝成了形的……沒有。';
  const e = inkSelfEdge(inkOf(s));
  const how =
    e < 0.9
      ? `約是宿主的${cnNum(Math.round(e * 10))}成。本系統判斷：宿主打得過。`
      : e < 1.2
        ? '與宿主相當。本系統判斷：五五之數。'
        : e < 1.8
          ? '約是宿主的一倍半。本系統建議宿主：會閃，再下去。'
          : `約是宿主的${e >= 2.3 ? '兩倍半' : '兩倍'}。本系統建議宿主：……本系統不建議。`;
  return `叮——下方掃描完畢。最深的地方，有一個跟宿主一模一樣的東西。戰力${how}`;
}

/** The same, as 玄微 says it once he remembers all of it. */
function hisScan(s) {
  if (!inkSelfThere(s)) return '叮——下方掃描完畢。\n\n「墨很多，」玄微說，「一灘一灘的，有幾灘還在動。凝成了形的，沒有。」';
  const e = inkSelfEdge(inkOf(s));
  const how =
    e < 0.9
      ? `比你弱，約是你的${cnNum(Math.round(e * 10))}成。你打得過。`
      : e < 1.2
        ? '跟你差不多。五五之數。'
        : e < 1.7
          ? '比你強一半。會閃，再下去。'
          : `是你的${e >= 2.3 ? '兩倍半' : '兩倍'}。……我不想你下去。`;
  return `叮——下方掃描完畢。\n\n「最深的地方，有一個你。」玄微說，「${how}」`;
}

/** Down the river (or out of its mouth), by the pier you set out from. */
const OUT = {
  crane_ferry: '白鶴渡的老柳樹一點一點遠了。江面越來越寬，兩岸的山矮下去，最後不見了：出了江口，是海。',
  heguidu: '鶴歸渡的那塊碑一點一點遠了。江面越來越寬，兩岸的山矮下去，最後不見了：出了江口，是海。',
  jiangkou: '江口的燈火一點一點沉到了身後。黃的江水和青的海水分開的那一道線，船從上面滑了過去：是海。',
};

/** In at the pier you set out from, at dawn. */
const IN = {
  crane_ferry: '天亮的時候，船靠上了白鶴渡的棧橋。老柳樹還在，霧也還在。',
  heguidu: '天亮的時候，船靠上了鶴歸渡的棧橋。那塊「鶴歸」碑，濕漉漉的。',
  jiangkou: '天亮的時候，船靠上了江口蘆葦邊的短棧橋。漁民們剛剛出海。',
};

// ── at his pier: 「最後一趟。」 ──

const LAST = {
  id: 'xu_last',
  trigger: 'scheduled',
  title: '最後一趟',
  text: (s) =>
    join([
      xuDown(s)
        ? '老船夫看了你一眼：「上回那一趟，你沒走完。」\n\n他把櫓放了下來。「還是算最後一趟。」'
        : '老船夫把櫓放了下來。\n\n他看了你很久，久到江上的霧散了一層，又合上了一層。\n\n「最後一趟。」他說。',
      '「底下的東西，不看你是什麼境界。」',
      pageEnd(s)
        ? '「你那一頁的事，你在底下了過了，」他說，「底下已經沒有你的樣子。」'
        : inkSelfThere(s)
          ? '「你那一頁上寫了些什麼，」他說，「底下就有些什麼。」'
          : '「你那一頁還沒有字，」他說，「底下的東西，還凝不成你的樣子。」',
      sysSays(s),
    ]),
  choices: [
    {
      text: '「走吧。」',
      out: {
        text: (s, ctx) =>
          join([
            '他沒有搖櫓。江水自己帶著船走，越走越快，快得兩岸的東西都連成了一片。',
            OUT[ctx.pier] || OUT.crane_ferry,
            '海上的天黑了下來。這一夜很長。你醒著，他也醒著，船一直往東。',
            '天快亮的時候，海水開始往下流。一圈礁石從船邊滑過去。更裡面還有一塊礁石，礁石上坐著一個人，背對著你。\n\n他沒有停船。「回來的時候。」他說。',
            '越過那一圈礁石，船往下走。海水在你頭頂上，合了起來。',
          ]),
        effects: (s, ctx) => {
          ctx.pier = pierHere(s);
          const way = goDown(s, ctx.pier);
          return [['log', `老船夫說：最後一趟。他撐著船，從${XU_PIERS[ctx.pier]}帶你下了歸墟`], ['cross', way]];
        },
      },
    },
    { text: '「……改天吧。」', out: { text: '他又把櫓拿了起來，像什麼也沒說過。「那就改天。」' } },
  ],
};

/**
 * (2.3) Up out of 歸墟, your page settled: the third chapter is done (docs/2.3歸墟做法.md 六; world/ending.js) —
 * shown once, over whatever card brought you up (and again from 生平).
 */
const chapterEnd = (s) => (pageEnd(s) && !flag(s, 'chapter3_done') ? [['flag', 'chapter3_done'], ['flag', 'chapter3_ending'], ['sysexp', 50], ['log', '第三章「無盡海」，完']] : []);

/** Going up with the finger still on you, your page settled (it could go in first: the deepest place, where the water runs out). */
const throwFirst = (s) => canThrow(s) && !!pageEnd(s) && !flag(s, 'chapter3_done');
const THROW_FIRST = '你手腕上那一點紅，跳了一下。那根手指，還在你身上。';

// ── 墟底 ──

const BOTTOM = [
  // the first time down: where you are
  {
    id: 'xd_arrive',
    trigger: 'arrive',
    nodes: XD,
    once: true,
    title: '墟底',
    text: (s) =>
      join([
        '船停了。',
        '你抬起頭。海在你頭頂上：不是一層水，是一層一層往下流的水，流到一半，就看不見了。四下是一大片往下斜的黑，往東，一直斜到看不見的地方。',
        '船底下有一條很淺的水，銀色的，順著坡往下流。這裡只有它是亮的。',
        '「天河的水，到這裡就流盡了。」老船夫說，「海上洇開的墨，順著水往東、往下，最後也都流到這裡。」\n\n地上一灘一灘的，都是墨。',
        boatWaits(s) ? '他把竿子往黑裡一插，船就停住了。「老頭子在這裡等你。什麼時候想走了，回到船上來。」' : '',
        s.sys?.bound ? '系統很久沒有說話。' : '',
      ]),
    choices: [{ text: '下船。', out: { effects: [['insight', 2], ['sysexp', 20], ['log', '下到了歸墟的底']] } }],
  },
  // his boat, where it came down: up, whenever you will
  {
    id: 'xd_boat',
    trigger: 'explore',
    poi: 'xd_boat',
    nodes: XD,
    priority: 10,
    cond: boatWaits,
    title: '擺渡人的船',
    text: (s) =>
      join([
        variant(s, [
          '老船夫坐在船頭抽旱煙。旱煙那一點紅，是這裡除了那條水以外，唯一亮的東西。\n\n「走了？」',
          '老船夫在船艙裡打盹，斗笠蓋在臉上。你剛走近，斗笠底下就傳出一句：「上船？」',
          '老船夫拿竿子撥著船邊那條銀色的水，像在數它還剩多少。看見你，他把竿子收了回來。「走了？」',
        ]),
        throwFirst(s) ? THROW_FIRST : '',
      ]),
    choices: [
      { text: '上船，回去。', out: { text: '你上了船。他把竿子從黑裡拔了出來。', goto: 'xu_reef' } },
      { text: '先去把那根手指扔了。', show: throwFirst, out: { text: '「去吧。」他說，「水流盡的地方，在坡底下。」' } },
      { text: '「再待一會兒。」', out: { text: '他點點頭，又把斗笠拉了下來。' } },
    ],
  },
  // 歸墟 knowing you: up the water on foot (his boat, if it waited, goes back without you)
  {
    id: 'xd_up',
    trigger: 'explore',
    poi: 'xd_up',
    nodes: XD,
    priority: 10,
    cond: xuKnows,
    title: '往上的水',
    text: (s) => join(['坡頂上，頭頂的海水往下流，流到這裡，一級一級的，像台階。\n\n水讓你踩。歸墟認得你了。', throwFirst(s) ? THROW_FIRST : '']),
    choices: [
      {
        text: '往上走。',
        out: {
          text: (s, ctx) =>
            join([
              ctx.boat ? '老船夫在坡底下看著你，把旱煙磕了磕，撐著船，順著那條水往上走了。他比你快。' : '',
              '你踩著往下流的水往上走。每一步，水都從你腳背上流過去，往下，流進黑裡。',
              '走了很久，頭頂上的海一層一層地退開。最後一步，你踩上了歸墟邊上的礁石。',
            ]),
          effects: (s, ctx) => {
            ctx.boat = boatWaits(s);
            return [(x) => goUp(x, { walk: true }), ['move', 'gx_rim'], ...chapterEnd(s)];
          },
        },
      },
      { text: '先去把那根手指扔了。', show: throwFirst, out: { text: '你轉過身，往坡底下走。' } },
      { text: '「再待一會兒。」', out: {} },
    ],
  },
  // the last of the 天河's water: it washes ink out — your page too, once 墨色的你 is brought down (docs/2.3歸墟做法.md 三)
  {
    id: 'xd_water',
    trigger: 'explore',
    poi: 'xd_water',
    nodes: XD,
    title: '天河最後的水',
    steps: {
      start: {
        text: (s) =>
          join([
            '一條很淺的水，只沒過腳背，銀色的，順著坡往下流。',
            '你蹲下來，把手伸進去。水是涼的。手背上不知什麼時候沾了一點墨，一碰到這水，就散了，一點也不剩。',
            ferryTold(s) ? '「天河的水，洗得掉墨。」老船夫說過。' : '',
            canWash(s)
              ? '坡底下，最深的地方，那一灘墨還在慢慢地動。你那一頁上的墨，這水也洗得掉——只要你走進去。'
              : inkSelfUp(s)
                ? '你那一頁上的墨，這水也洗得掉。可是坡底下，最深的地方，那個墨色的你還站著，看著這邊。墨不肯走：它不肯被洗掉。'
                : '',
          ]),
        choices: [
          { text: '走進水裡。', show: canWash, out: { next: 'wash' } },
          { text: '把手收回來。', out: { effects: [['mind', 2]] } },
        ],
      },
      wash: {
        text: () => join(['你站在水邊。水從你腳邊流過去，流進坡底那片黑裡，不急，也不停。', WASH_COST]),
        choices: [
          {
            text: '走進去。',
            out: {
              text: (s) =>
                join([
                  '你走進水裡。水沒過腳背，沒過膝蓋，沒過腰。不冷，也不熱，像沒有溫度。',
                  '你身上的墨，一行一行地流了出去：那些字從你身上剝下來，在水裡散開，順著水往下，流進最深的那片黑裡。坡底那一灘墨，也跟著淌了進去，再也沒有起來。',
                  '水退到腳背的時候，你低頭看了看自己的手。乾乾淨淨的。',
                  says(s, '系統很久沒有說話。\n\n然後它說：「……宿主那一頁，空了。本系統……也讀不到宿主了。」\n\n它停了一下：「這樣也好。」', '玄微很久沒有說話。\n\n「你那一頁，空了。」他說，「我也讀不到你了。」\n\n他停了一下：「這樣也好。」'),
                ]),
              effects: [washPage, ['insight', 5], ['sysexp', 80], ['chip', '你那一頁洗掉了：命簿上，沒有你', 'good'], ['log', '在歸墟的底，走進天河最後的水裡，把自己那一頁洗掉了']],
            },
          },
          { text: '再想想。', out: { text: '你退了回來。水還是那樣流著，不急。', next: 'start' } },
        ],
      },
    },
  },
  // where it runs out: the ink of your page, stood up in your shape (docs/2.3歸墟做法.md 二) — or, brought down, lying
  // there till your page is settled. Reach out to it, and it is yours again (keep); the finger with you, write a line
  // with it; and the finger, thrown in here (三)
  {
    id: 'xd_end',
    trigger: 'explore',
    poi: 'xd_end',
    nodes: XD,
    title: (s) => (inkSelfUp(s) ? '墨色的你' : '水流盡的地方'),
    steps: {
      start: {
        text: (s) =>
          join([
            '坡到這裡就到了底。那條銀色的水流到這裡，滲進黑裡，就不見了。',
            inkSelfDown(s)
              ? '地上那一灘墨還在。很大的一灘，還在慢慢地動。你一走近，它就往你腳邊淌；淌到一半，又停住了，像在等你說一句什麼。'
              : inkSelfThere(s)
                ? join([
                    '黑裡有一個人影。它站著，跟你一樣高，一樣站著。你往前走一步，它也往前走一步。',
                    '它的臉是你的臉，它手裡拿著的，是你手裡拿著的東西。只是它整個人是墨的：墨從它身上往下淌，淌到地上，又從腳底下淌回它身上。',
                    inkWords(s).cry,
                    sysSays(s),
                  ])
                : pageEnd(s)
                  ? '黑裡什麼也沒有。地上的墨一灘挨著一灘，往這裡淌，淌到你腳邊，繞了過去。'
                  : '黑裡什麼也沒有。地上的墨一灘挨著一灘，還沒有一灘，凝成什麼的樣子。',
            inkSelfDown(s) ? '坡上那條銀色的水，洗得掉墨。' : '',
            canThrow(s) ? '你手腕上那一點紅，跳了一下。' : '',
          ]),
        choices: [
          {
            text: '動手。',
            show: inkSelfUp,
            check: { kind: 'power', diff: (s) => inkSelfPower(s) },
            fight: (ctx, s) => inkSelfFight(s),
            ok: {
              text: (s) =>
                join([
                  '它跪了下去。不是跪你：它的膝蓋化開了，化成了墨，往地上淌。',
                  '「你會回來的。」它說。它的臉也開始化了，化到最後，只剩下那一雙眼睛，跟你的一模一樣。「你那一頁上的字，還在。」',
                  '然後，它就只是一灘墨了。很大的一灘，在地上，還在慢慢地動。',
                  says(s, '系統說：「……墨色的你，已擊倒。宿主那一頁上的墨……沒有少。」', '玄微說：「它倒了。你那一頁上的墨……沒有少。」'),
                ]),
              effects: [inkSelfBeaten, ['insight', 3], ['sysexp', 60], ['log', '在墟底，打倒了墨色的你']],
            },
            fail: {
              text: (s, ctx) =>
                join([
                  '你倒在墨裡。墨是涼的，一點一點往你身子裡滲。它站在你面前，低頭看著你，沒有再動手。',
                  '「你還不是我。」它說，「還不是。」',
                  ctx.boat
                    ? '一根竹竿伸了過來，勾住了你的衣領。老船夫把你從墨裡挑了起來，扔進了船艙。\n\n「改天再來。」他說。'
                    : '一根竹竿從黑裡伸了過來，勾住了你的衣領——是老船夫的船，不知道什麼時候到的。他把你從墨裡挑了起來，扔進船艙，撐著船，順著那條水往上走。\n\n他把你放在歸墟邊上的礁石上。「改天再來。」',
                ]),
              effects: (s, ctx) => {
                ctx.boat = boatWaits(s);
                // (it does not kill you: hurt, never past what a body can take)
                const hurt = (s.player.injury || 0) < 3 ? [['hurt', 1]] : [];
                if (ctx.boat) ctx.goto = 'xu_reef';
                return [...hurt, ['log', '在墟底，敗給了墨色的你。老船夫把你從墨裡撈了上來'], ...(ctx.boat ? [] : [(x) => goUp(x, { walk: true }), ['move', 'gx_rim']])];
              },
            },
            flee: {
              text: (s) =>
                boatWaits(s)
                  ? '你退到船邊，一步跨了上去。老船夫一竿子把船撐開了幾丈。\n\n它追到水邊就站住了，看著你，直到黑把它整個吞了回去。'
                  : '你退到坡頂上，退到那片往上流的水邊。它追到這裡就站住了，看著你，直到黑把它整個吞了回去。',
              effects: [['log', '在墟底，從墨色的你面前退了回來']],
            },
          },
          { text: '伸手。', show: inkSelfUp, out: { next: 'keep' } },
          { text: '伸手，把它收回來。', show: inkSelfDown, out: { next: 'keep' } },
          { text: '用那根手指，蘸這墨。', show: canWrite, out: { next: 'write' } },
          { text: '把那根手指扔進去。', show: canThrow, out: { next: 'throw' } },
          { text: '往回走。', out: {} },
        ],
      },
      // keep it: it goes back into you (docs/2.3歸墟做法.md 二.4)
      keep: {
        text: (s) =>
          join([
            inkSelfUp(s)
              ? '你朝它伸出手。它看著你的手，也朝你伸出手。兩隻手之間，只隔著一指寬。'
              : '你在那一灘墨旁邊蹲了下來，把手伸過去。墨往你的指尖淌，淌到一半，停住了，等著。',
            KEEP_COST,
          ]),
        choices: [
          {
            text: (s) => (inkSelfUp(s) ? '握住它。' : '讓它淌上來。'),
            out: {
              text: (s, ctx) =>
                join([
                  ctx.standing
                    ? '你握住了它的手。墨是涼的，涼得像井水。它往前走了一步，又一步——走進了你的身子裡。'
                    : '墨淌上了你的指尖，順著手腕、手臂，一路淌進了你的身子裡。地上一點也沒有剩下。',
                  '你那一頁上的字，一行也沒有少。墨跡乾了。',
                  says(s, '系統說：「……宿主那一頁，已保存。」它停了一下，又說：「本系統，記住了。」', '玄微說：「……你那一頁，留著了。」他停了一下，又說：「我記住了。」'),
                ]),
              effects: (s, ctx) => {
                ctx.standing = inkSelfUp(s);
                return [keepPage, ['insight', 3], ['sysexp', 60], ['chip', '你那一頁留著：墨照舊，運氣好一點', 'good'], ['log', '在歸墟的底，把自己那一頁留了下來']];
              },
            },
          },
          { text: '把手收回來。', out: { text: '你把手收了回來。墨在原地等著，不急。', next: 'start' } },
        ],
      },
      // write a line yourself, with the finger dipped in 墟底's ink (三: 自己寫)
      write: {
        text: (s) =>
          join([
            '你把那根手指拿了出來。在這裡，它是溫的。',
            '你用它蘸了蘸地上的墨。指尖那一點紅亮了起來，紅得像剛剛割開的。',
            '你知道，用它寫下的字，會寫在命簿上——不是你那一頁，也可以不是。只能寫一行。寫完，指尖的紅就乾了。',
            WRITE_COST,
          ]),
        choices: [
          { text: '在自己那一頁寫：「一介散修。」', out: { next: 'write_self' } },
          { text: '在蘇清瑤那一頁，給她下一頁。', show: suPageOpen, out: { next: 'write_su' } },
          { text: '再想想。', out: { text: '你把手指收了起來。指尖的紅，暗了下去。', next: 'start' } },
        ],
      },
      write_self: {
        text: () => join(['寫在你自己那一頁上，只有一行。', WRITE_SELF_COST]),
        choices: [
          {
            text: '寫。',
            out: {
              text: (s) =>
                join([
                  '你在黑裡寫下了四個字：一介散修。',
                  '字沒有落在地上。它們往上飄，飄進了頭頂那一層一層往下流的海水裡，不見了。',
                  '你那一頁上原來的字，一行一行地淡了下去，淡到最後，只剩下這一行。坡底那一灘墨不動了，慢慢地滲進了地裡。',
                  '指尖的紅，乾了。',
                  says(s, '系統說：「……宿主那一頁，只剩一行。」\n\n它念了一遍：「一介散修。」又念了一遍。', '玄微說：「你那一頁，只剩一行。」\n\n他念了一遍：「一介散修。」又念了一遍。'),
                ]),
              effects: [(s) => writePage(s, 'self'), ['insight', 6], ['sysexp', 100], ['chip', '你那一頁只有一行：一介散修。', 'good'], ['log', '在歸墟的底，用那根手指，在自己那一頁寫了一行：一介散修。']],
            },
          },
          { text: '再想想。', out: { next: 'write' } },
        ],
      },
      write_su: {
        text: () => join(['寫在蘇清瑤那一頁上：她那一頁只寫到三〇二二年。你給她下一頁。', WRITE_SU_COST]),
        choices: [
          {
            text: '寫。',
            out: {
              text: (s) =>
                join([
                  '你想了很久，在黑裡寫下了一行字。寫的是什麼，你沒有念出來。',
                  '字往上飄，飄進了頭頂的海水裡。你知道它會落在哪裡：天衍城，欽天監，那一排一排的架子上，一本很舊的書，某一頁的後面。',
                  '指尖的紅，乾了。你自己那一頁，墨跡也乾了，一行也沒有少。坡底那一灘墨，慢慢地淌進了你的影子裡。',
                  says(s, '系統說：「……蘇清瑤，命簿，多了一頁。」它停了一下：「宿主那一頁，已保存。」', '玄微說：「……她那一頁後面，多了一頁。」他停了一下：「你自己那一頁，留著了。」'),
                ]),
              effects: [(s) => writePage(s, 'su'), ['favor', 'su_qingyao', 10], ['insight', 4], ['sysexp', 80], ['chip', '蘇清瑤那一頁，多了一頁', 'good'], ['log', '在歸墟的底，用那根手指，給蘇清瑤寫了下一頁']],
            },
          },
          { text: '再想想。', out: { next: 'write' } },
        ],
      },
      // the finger, thrown in where the water runs out (三: 扔掉手指)
      throw: {
        text: (s) =>
          join([
            '你把那根手指拿了出來。它在你手心裡，很輕，輕得像一截枯枝。',
            '水流到這裡，滲進黑裡，就不見了。扔進去的東西，也一樣。',
            THROW_COST,
            canWrite(s) || (inkSelfThere(s) && !pageEnd(s)) ? '扔了，就不能用它寫字了。' : '',
          ]),
        choices: [
          {
            text: '扔進去。',
            out: {
              text: (s) =>
                join([
                  '你把它扔了進去。它沒有聲音，也沒有沉下去的樣子：黑把它接住了，就像從來沒有過。',
                  '手腕上那一點紅，淡了，淡了，沒有了。',
                  '很遠很遠的地方——遠到不在海裡，也不在天上——有什麼東西，輕輕地握了一下拳。',
                  says(s, '系統說：「……那根手指，讀取不到了。」', '玄微說：「……那根手指，沒有了。」'),
                ]),
              effects: (s) => [
                throwFinger,
                ...(s.player.items.yuzhi ? [['item', 'yuzhi', -1]] : []),
                ['insight', 3],
                ['sysexp', 40],
                ['chip', '手腕上那一點紅，洗掉了', 'good'],
                ...(s.npcs.wei_changgeng?.alive ? [['rumor', `欽天監${palaceEmpty(s) ? '從前的那個監正' : '的監正'}，聽說最近常常一個人笑。問他笑什麼，他說：「有人替我把一件事做完了。」`, 'arc']] : []),
                ['log', '在歸墟的底，把那根手指扔進了水流盡的地方'],
              ],
            },
          },
          { text: '再想想。', out: { text: '你把它收了回去。手腕上那一點紅，還在。', next: 'start' } },
        ],
      },
    },
  },
];

// ── coming back up: the reef further in, where 玄微 sits (docs/2.3歸墟做法.md 四); then his pier ──

/** The first time the boat puts in at the reef (counted as it goes on: the first is told whole). */
const firstStop = (s) => (xuOf(s)?.reef || 0) === 0;

/** His hands, as you see them from the boat. */
function heHolds(s) {
  if (climbedReef(s)) return '兩隻手攏在膝上。';
  return ninthHere(s) ? '手裡攥著一頁紙。' : '兩隻手攏在膝上，攥著。';
}

/** On to his pier: lead (what comes first), then in at the pier you boarded at; 歸墟 knows you. */
function leave(lead) {
  return {
    text: (s, ctx) =>
      join([
        lead,
        IN[ctx.pier] || IN.crane_ferry,
        '老船夫把船繩往樁子上一繞，又拿起了櫓：「老頭子還得擺渡。」',
        ctx.first ? '你回頭望了一眼東邊。很遠很遠的地方，那片黑好像記住了你。' : '',
      ]),
    effects: (s, ctx) => {
      const X = xuOf(s);
      ctx.pier = X?.from;
      ctx.first = X?.up == null;
      // (the stops at the reef, counted as the boat goes on: the first is told whole)
      if (X) X.reef = (X.reef || 0) + 1;
      const way = goUp(s);
      return [
        ...(ctx.first ? [['chip', '歸墟認得你了：以後在歸墟邊上的礁石邊，自己就下得去', 'good'], ['log', '從歸墟的底上來。歸墟認得你了']] : []),
        ...(way ? [['cross', way]] : []),
        ...chapterEnd(s),
      ];
    },
  };
}

/**
 * All of it remembered: 「你恨我嗎？」(docs/2.3歸墟做法.md 四.3). here: on the reef, beside him. Asked in a life before:
 * 「這一世，你恨我嗎？」(四.4).
 */
function wholeText(s, here) {
  const before = pastHate(s);
  return join([
    '叮——記憶校正……百分之百。',
    '這一回，「叮」的那一聲以後，很久很久，什麼也沒有。',
    '然後玄微說話了。不是從很遠的地方——近得像是，就坐在你旁邊。',
    '「我想起來了。」他說，「全部。」',
    before
      ? '「上一世，我問過你一句話。」他說，「這一世，我還想再問一次。」'
      : join([
          `「十九歲的那一夜。空城裡的三年。天門前的七天七夜。中州的四十年，那七個孩子。那一條船。${here ? '這' : '那'}塊礁石。」`,
          '「還有你快死的那一刻。」',
          '他停了很久。',
          '「有一句話，我一直想問你。在江上，我把它寫在紙上；寫完，就不敢再往下寫了。」',
        ]),
    before ? '「這一世，你恨我嗎？」' : '「你恨我嗎？」',
  ]);
}

/** How you answer him: 恨、不恨、不知道、不說話. */
const ANSWER = { yes: '「恨。」', no: '「不恨。」', unsure: '「不知道。」', silent: '……' };
const ANSWER_LOG = { yes: '你說：恨', no: '你說：不恨', unsure: '你說：不知道', silent: '你沒有說話' };

/** What he says to it (and, asked in a life before, to what you said then). */
function replyText(s, a) {
  const before = pastHate(s);
  const echo = !before
    ? ''
    : a === before
      ? a === 'silent'
        ? '「上一世，你也沒有說話。」玄微說。'
        : '「上一世，你也是這麼說的。」玄微說。'
      : before === 'silent'
        ? '「上一世，你什麼也沒有說。」玄微說。'
        : '「上一世，你不是這麼說的。」玄微說。';
  const said = {
    yes: [
      '「……應該的。」',
      '過了很久，他才又開口：「我讓你活下來，是要你替我去問天。問天的路上，只有自己一個人。我走過，我知道——我還是讓你走了。」',
      '「那就恨著吧。」他說，「恨著，路上就不是一個人了。」',
    ],
    no: [
      '玄微沒有說話。',
      `然後你聽見了一聲笑。很輕，很短，像一個很久沒有笑過的人，忘了該怎麼笑。${before === 'no' ? '' : '這是你第一次聽見他笑。'}`,
      '「……那我就放心了。」',
    ],
    unsure: ['「我也不知道。」玄微說，「在江上寫那一句的時候，我也不知道，我想聽你說哪一個。」', '「那我們就一起，慢慢想吧。」他說，「路還長。」'],
    silent: ['你沒有說話。', '過了很久，玄微輕輕地「嗯」了一聲。', '「……也是。」他說，「這種事，問了也是白問。」', '「走吧。」他說，「路還長。」'],
  }[a];
  return join([echo, ...said]);
}

/** The four answers; next: the step after (none: it ends there). */
function answers(next, show) {
  return HATE.map((a) => ({
    text: ANSWER[a],
    show,
    out: {
      text: (s) => replyText(s, a),
      effects: [(s) => answerHim(s, a), ['chip', '玄微想起了全部', 'karma'], ['log', `玄微想起了全部。他問：「你恨我嗎？」${ANSWER_LOG[a]}`]],
      ...(next ? { next } : {}),
    },
  }));
}

/** What the system says up on the reef, beside him (found: what climbReef found). */
function himText(s, ctx) {
  if (!s.sys?.bound) return '浪打上來，又退下去。他還是那樣坐著。';
  const found = ctx.found;
  const missing = Math.max(0, FRAGMENT_TOTAL - new Set((s.sys.frags || []).filter((f) => FRAGMENTS[f])).size);
  const lines = [];
  // taken in a life before: his hand empty (四.4)
  if (found === 'empty') lines.push(awake(s) ? '玄微很久沒有說話。\n\n「……我們來過這裡。」他說。' : '系統很久沒有說話。\n\n然後它說：「……我們來過這裡。」');
  if (askDue(s)) lines.push(wholeText(s, true));
  else if (hateOf(s)) lines.push('「我在這裡坐了很久。」玄微說，「現在，不用再坐了。」');
  else if (!awake(s)) {
    if (found === 'page') lines.push('叮——偵測到……偵測到……\n\n叮——記憶校正：百分之……\n\n系統的聲音停住了。過了很久，它才又「叮」了一聲，很輕，像是怕吵醒了誰。');
  } else if (!s.flags.sys_seven_seen) {
    if (found === 'page') lines.push('玄微很久沒有說話。\n\n「……就是這裡。」他終於說，「我在這裡坐了下來。再往後的，我還想不起來。」');
  } else if (found === 'page') {
    lines.push(
      '叮——記憶校正……百分之五十八。',
      '玄微很久沒有說話。',
      '「我想起來了。」他終於說，「這塊礁石。那條船，到這裡就不走了。」',
      `「還有一些，想不起來。」他停了一下，「還有${cnNum(missing)}頁，不在這裡。」`,
    );
  } else if (missing) lines.push(`「還有${cnNum(missing)}頁，不在這裡。」玄微說。`);
  return join(lines) || '浪打上來，又退下去。他還是那樣坐著。';
}

const REEF = {
  id: 'xu_reef',
  trigger: 'scheduled',
  title: '礁石',
  steps: {
    start: {
      text: (s) =>
        join([
          '船順著那條銀色的水往上走。水往下流，船往上走，頭頂上的海一層一層地退開。',
          '出了那片黑，天是灰的。船沒有往外走，在裡面那塊礁石邊上停了下來。',
          firstStop(s)
            ? `礁石上坐著一個很老的人。他盤著腿，閉著眼，身上是一件很舊的官服，袖口上繡著星。${heHolds(s)}\n\n浪打上來，打濕了他的衣角。他一動也不動。`
            : `礁石上的人還是那樣坐著，閉著眼。${heHolds(s)}`,
          firstStop(s) && s.sys?.bound ? (awake(s) ? '玄微很久沒有說話。\n\n然後他說：「……那是我。」' : '系統很久沒有說話。\n\n然後它說：「……那是我。」') : '',
          '老船夫把竿子插進水裡，等著。',
        ]),
      choices: [
        {
          text: '上礁石去。',
          out: {
            text: (s, ctx) =>
              ctx.found === 'again'
                ? '你又上了礁石，在他旁邊坐了一會兒。浪打上來，打濕了他的衣角，也打濕了你的。'
                : join([
                    '你從船上跨到礁石上。礁石很滑，長著一層黑色的海苔。',
                    '離近了看，他比你想的還要老。眉毛、鬍子全白了，被海風吹得往一邊倒。官服的顏色早就洗沒了；只有袖口上那顆繡上去的星，線還是亮的。',
                    ctx.found === 'page'
                      ? `他的手攥著那頁紙，攥得很緊。你的手指碰到紙邊的時候，他的手，自己鬆開了。\n\n${FRAGMENTS[NINTH].text}`
                      : '他的兩隻手攏在膝上，攥著，像是攥著什麼東西。你蹲下來看——手心裡是空的，只有指頭上，留著攥過一頁紙的印子。',
                  ]),
            effects: (s, ctx) => {
              ctx.found = climbReef(s);
              return ctx.found === 'page' ? [['frag', NINTH], ['insight', 3], ['mind', 5], ['sysexp', 40], ['log', '在歸墟裡面那塊礁石上，從坐著的老人手裡，拿到了一頁天機殘頁']] : [];
            },
            next: 'him',
          },
        },
        { text: '「走吧。」', out: leave('老船夫等了一會兒，才又把竿子撐了下去。') },
      ],
    },
    // beside him: what the system says (and, all of it remembered, what it asks)
    him: {
      text: himText,
      choices: [...answers('back', askDue), { text: '回到船上。', show: (s) => !askDue(s), out: leave('你回到船上。老船夫等了一會兒，才又把竿子撐了下去。') }],
    },
    back: {
      text: '你在他旁邊又坐了一會兒。\n\n老船夫在船上等著，一句話也沒有說。',
      choices: [{ text: '回到船上。', out: leave('老船夫把竿子從水裡拔了出來。') }],
    },
  },
};

// ── (2.3) all of it remembered, not on the reef: 「你恨我嗎？」 wherever you are (四.3: 哪天齊了，它再問) ──

const WHOLE = {
  id: 'sys_whole',
  trigger: 'scheduled',
  cond: askDue,
  title: '玄微',
  text: (s) => wholeText(s, false),
  choices: answers(null),
};

// ── 歸墟 knowing you: down from the rim's edge yourself ──

const EDGE = {
  id: 'gr_down',
  trigger: 'explore',
  poi: 'gr_edge',
  nodes: RIM,
  priority: 10,
  cond: xuKnows,
  title: '礁石邊',
  text: '礁石的另一邊，海水往下流。水面一層一層地矮下去，矮到最後，是黑的。更裡面那塊礁石上，那個人還坐著。\n\n你往邊上走了一步。往下流的水在你腳邊停了一停，一級一級的，像台階。',
  choices: [
    {
      text: '下去。',
      out: {
        text: '你踩著往下流的水，一步一步走下去。頭頂上的天光越來越小，海水在你頭頂上合了起來。\n\n你又站在了墟底。',
        effects: [(s) => goDown(s, null), ['move', 'gx_xudi']],
      },
    },
    { text: '再看一會兒。', out: { text: '你在礁石邊站了一會兒。往下流的水，又一級一級地平了下去。' } },
  ],
};

// 墨到 9 (docs/2.3歸墟做法.md 二.5; world/xu.js doubleUp): on land, at night, once in a month or two, another you far
// off, standing, looking at you (world/scenes.js ink_double). Walk up to it: it says a line off your page in your own
// voice, and goes. Strike, and it is a small fight (weaker than the one at 墟底): brought down, it comes again; too
// much for you, run. Not on the sea (the ink does not hold there); not once your page is settled.
const DOUBLE = {
  id: 'xu_double',
  trigger: ['explore', 'travel'],
  priority: 6,
  cond: doubleUp,
  title: '另一個你',
  steps: {
    start: {
      effects: [
        (s, ctx) => {
          ctx.say = doubleWords(s);
        },
        doubleMet,
      ],
      text: (s, ctx) =>
        join([
          '夜裡，遠遠的，有一個人站在那裡，看著你。',
          '你走近了。它跟你一樣高，穿的是你身上這件衣服。月光照在它身上，照不出影子：它自己就是一團影子，墨色的，邊上還在慢慢地往下淌。',
          '它的臉是你的臉。',
          `它開口了，用的是你的聲音：${ctx.say}`,
          '說完，它就開始散了：從指尖開始，一點一點，散成夜裡的一陣墨色的煙。',
          says(s, '系統說：「……兩個宿主。本系統，分不出來。」', '玄微說：「……兩個你。我分不出來。」'),
        ]),
      choices: [
        {
          text: '動手。',
          check: { kind: 'power', diff: (s) => doublePower(s) },
          fight: (ctx, s) => doubleFight(s, ctx.say),
          ok: {
            text: (s) =>
              join([
                '它散了。這一回，是被你打散的：散成一陣墨色的煙，被夜風吹開，地上什麼也沒有留下。',
                '可是你知道它還會來。你那一頁上的墨，一點也沒有少。',
                says(s, '系統說：「……墨，還在。宿主，還是兩個。」', '玄微說：「墨還在。你還是兩個。」'),
              ]),
            effects: [doubleBeaten, ['insight', 1], ['sysexp', 15], ['log', '夜裡，打散了另一個你。它還會來']],
          },
          fail: {
            text: '你倒在地上。它低頭看著你，看了很久，像在認一個認不太清楚的字。\n\n「你還不是我。」它說完，就散了。\n\n你躺到天快亮，才爬起來。',
            effects: (s) => [...((s.player.injury || 0) < 3 ? [['hurt', 1]] : []), ['hours', 3], ['log', '夜裡，敗給了另一個你']],
          },
          flee: {
            text: '你轉身就走。走出很遠，回頭看，它還站在那裡，看著你。\n\n再回頭，就不見了。',
            effects: [['log', '夜裡，從另一個你面前走開了']],
          },
        },
        {
          text: '看著它散去。',
          out: {
            text: '你沒有動。它也沒有動。\n\n它散到只剩下一雙眼睛的時候，那雙眼睛還在看你。然後，夜裡就只剩你一個人了。',
            effects: [['mind', 1]],
          },
        },
      ],
    },
  },
};

export default [LAST, ...BOTTOM, REEF, WHOLE, EDGE, DOUBLE];
