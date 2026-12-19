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
import { XU_PIERS, xuOf, xuDown, xuKnows, boatWaits, goDown, goUp, inkSelfThere, inkSelfEdge, inkSelfUp, inkSelfDown, inkSelfPower, inkSelfFight, inkSelfBeaten, inkWords } from '../../world/xu.js';
import { cnNum } from '../../core/calendar.js';

const XD = ['gx_xudi'];
const RIM = ['gx_rim'];

/** How far the system has come (0: none bound). */
const sysLv = (s) => (s.sys?.bound ? s.sys.lv || 0 : 0);
const join = (parts) => parts.filter(Boolean).join('\n\n');
/** The pier you are at (one of his), else 白鶴渡. */
const pierHere = (s) => (XU_PIERS[s.player.loc] ? s.player.loc : 'crane_ferry');

/** 系統五級 and up: what is down there, against you. */
function sysSays(s) {
  if (sysLv(s) < 5 || pageEnd(s)) return '';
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
      variant(s, [
        '老船夫坐在船頭抽旱煙。旱煙那一點紅，是這裡除了那條水以外，唯一亮的東西。\n\n「走了？」',
        '老船夫在船艙裡打盹，斗笠蓋在臉上。你剛走近，斗笠底下就傳出一句：「上船？」',
        '老船夫拿竿子撥著船邊那條銀色的水，像在數它還剩多少。看見你，他把竿子收了回來。「走了？」',
      ]),
    choices: [
      { text: '上船，回去。', out: { text: '你上了船。他把竿子從黑裡拔了出來。', goto: 'xu_reef' } },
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
    text: '坡頂上，頭頂的海水往下流，流到這裡，一級一級的，像台階。\n\n水讓你踩。歸墟認得你了。',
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
            return [(x) => goUp(x, { walk: true }), ['move', 'gx_rim']];
          },
        },
      },
      { text: '「再待一會兒。」', out: {} },
    ],
  },
  // the last of the 天河's water
  {
    id: 'xd_water',
    trigger: 'explore',
    poi: 'xd_water',
    nodes: XD,
    title: '天河最後的水',
    text: (s) =>
      join([
        '一條很淺的水，只沒過腳背，銀色的，順著坡往下流。',
        '你蹲下來，把手伸進去。水是涼的。手背上不知什麼時候沾了一點墨，一碰到這水，就散了，一點也不剩。',
        ferryTold(s) ? '「天河的水，洗得掉墨。」老船夫說過。' : '',
      ]),
    choices: [{ text: '把手收回來。', out: { effects: [['mind', 2]] } }],
  },
  // where it runs out: the ink of your page, stood up in your shape (docs/2.3歸墟做法.md 二) — or, brought down, lying
  // there till your page is settled
  {
    id: 'xd_end',
    trigger: 'explore',
    poi: 'xd_end',
    nodes: XD,
    title: (s) => (inkSelfUp(s) ? '墨色的你' : '水流盡的地方'),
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
            : '黑裡什麼也沒有。地上的墨一灘挨著一灘，還沒有一灘，凝成什麼的樣子。',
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
              s.sys?.bound ? '系統說：「……墨色的你，已擊倒。宿主那一頁上的墨……沒有少。」' : '',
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
      { text: '往回走。', out: {} },
    ],
  },
];

// ── coming back up: the reef further in; then his pier ──

const REEF = {
  id: 'xu_reef',
  trigger: 'scheduled',
  title: '礁石',
  text: (s) =>
    join([
      '船順著那條銀色的水往上走。水往下流，船往上走，頭頂上的海一層一層地退開。',
      '出了那片黑，天是灰的。船沒有往外走，在裡面那塊礁石邊上停了下來。',
      (xuOf(s)?.reef || 0) === 0
        ? '礁石上坐著一個很老的人。他盤著腿，閉著眼，身上是一件很舊的官服，袖口上繡著星。手裡攥著一頁紙。\n\n浪打上來，打濕了他的衣角。他一動也不動。'
        : '礁石上的人還是那樣坐著，閉著眼，手裡攥著那頁紙。',
      (xuOf(s)?.reef || 0) === 0 && s.sys?.bound ? '系統很久沒有說話。\n\n然後它說：「……那是我。」' : '',
      '老船夫等了一會兒，才又把竿子撐了下去。',
    ]),
  choices: [
    {
      text: '「走吧。」',
      out: {
        text: (s, ctx) =>
          join([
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
          ];
        },
      },
    },
  ],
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
  text: '礁石的另一邊，海水往下流。水面一層一層地矮下去，矮到最後，是黑的。\n\n你往邊上走了一步。往下流的水在你腳邊停了一停，一級一級的，像台階。',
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

export default [LAST, ...BOTTOM, REEF, EDGE];
