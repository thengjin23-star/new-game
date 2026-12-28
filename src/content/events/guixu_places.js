// 無盡海・歸墟一帶 (2.2「擺渡人」, docs/2.2擺渡人做法.md 一・4): its places, its one man with no name, and what they
// keep — 鯨落 and the 拾骨人 (上官家's old saw-man, who stayed when the first bone ship went home); 浮島, where the
// trees walk after the sun, and one dead one that faces the other way; 鰲背島, which breathes (a warm spring that is
// its breath; and on a 靈潮 day, its head comes up and opens its mouth: a second 龍涎); 沉城 under 石柱圈 (a wall of
// pictures, the city lord's notes, and at the city's end a 功法 cut backwards into the rock: 溯流訣); and 海市 on the
// night of the full moon — its stalls, true goods and false, the stall of names, and the one who owns the street. One
// of the names there is 燈叟's. (The ferryman at 歸墟邊上: 2.2's next step.)
import { flag, has, favor, variant, needLs } from '../helpers.js';
import { ago, agoN, cnCount } from '../../core/calendar.js';
import { power } from '../../core/cultivation.js';
import { rand, stream, hashStr } from '../../core/rng.js';
import { inTide } from '../../world/weather.js';
import { sunkCovers } from '../../world/tide.js';
import { ITEMS } from '../items.js';

const JL = ['jingluo'];
const FD = ['fudao'];
const AB = ['aobei'];
const CC = ['gx_chencheng'];
const HS = ['gx_haishi'];

/** How far the system has come (0: none bound). */
const sysLv = (s) => (s.sys?.bound ? s.sys.lv || 0 : 0);
/** The system has woken and remembers its name (content/events/chapter.js sys_awaken): it speaks as 玄微. */
const awake = (s) => flag(s, 'sys_awakened');

// ── 鯨落: the 拾骨人 ──

/** How often he has three days' work for you. */
export const SHIGU_WORK_EVERY = 30;
const shiguWork = (s) => s.vars.shigu_work == null || s.day - s.vars.shigu_work >= SHIGU_WORK_EVERY;

const SHIGU_EVENTS = [
  {
    id: 'shigu_talk',
    trigger: 'visit',
    npc: 'shigu',
    nodes: JL,
    title: '拾骨人',
    text: (s) =>
      flag(s, 'shigu_met')
        ? variant(s, [
            '拾骨人蹲在骨頭堆旁邊鋸一根肋骨。鋸一下，歇一下，把耳朵貼到骨頭上聽一聽。「別出聲。」他說。',
            '拾骨人在棚子底下煮海藻湯，鍋是半個鯨頭骨。他拿骨頭勺子攪了攪：「喝一碗？鹹的。」',
            '拾骨人坐在攤子後頭打盹，鋸子橫在膝蓋上。你走近了，他眼睛也不睜：「要骨頭，自己挑。」',
          ])
        : '一根肋骨底下坐著一個老人，膝蓋上橫著一把大鋸子，手裡拿一塊磨石，一下一下地磨鋸齒。磨一下，抬頭看一眼東邊的海。\n\n是你上岸那天看見的那個老拾骨人。他咧嘴一笑，嘴裡缺了兩顆牙：「看過歸墟沒有？」',
    choices: [
      {
        text: '「老人家怎麼稱呼？」',
        show: (s) => !flag(s, 'shigu_met'),
        out: {
          text: (s) => `「拾骨的。」他說，「在這裡，沒有名字，只有活。鋸骨頭的叫拾骨的，搬骨頭的叫搬骨的，划船的叫划船的。」\n\n「你不是這裡的人？」\n\n「上官家的。」他拿鋸子朝最高的那根肋骨指了指，「${ago(s, 10)}年前，上官家頭一回往鯨落派船，當家的親自坐在船頭——那時候她才二十出頭。我是船上鋸骨頭的。那根骨頭上刻的那一行字，是她刻的。」\n\n「後來船回去了，我沒回去。」\n\n「為什麼？」\n\n他把耳朵貼到膝蓋上的一段骨頭上，聽了一會兒：「骨頭鋸不完。再說，它還在說話。」`,
          effects: [['meet', 'shigu'], ['flag', 'shigu_met'], ['favor', 'shigu', 3], ['sysexp', 8], ['log', '在鯨落認識了上官家的老拾骨人：他說鯨骨會說話']],
        },
      },
      {
        text: '「骨頭說什麼？」',
        show: (s) => flag(s, 'shigu_met') && !flag(s, 'shigu_whale'),
        out: {
          text: '「說牠是怎麼死的。」拾骨人拍了拍那段骨頭，「牠老了，往東游。游了很多天，一直往東，游到這裡，游不動了，就沉了下去。」\n\n「海裡的東西，老了、死了，都往東走。魚是，鯨是，船也是。」他朝東邊努了努嘴，「都往那個洞裡去。牠只差一點點。」\n\n他又鋸了起來：「鋸的時候輕一點，牠就說得慢一點。」',
          effects: [['flag', 'shigu_whale'], ['favor', 'shigu', 2], ['insight', 2]],
        },
      },
      {
        text: '「鰲背島……」',
        show: (s) => flag(s, 'shigu_met') && !flag(s, 'shigu_aobei'),
        out: {
          text: (s) => `「那不是島。」他說，「是一隻鰲。睡著了。」\n\n他領你到最東邊的一根肋骨底下。骨頭上刻著一道一道的痕，一年一道，一共${ago(s, 10)}道，一道比一道往東偏，${ago(s, 10)}道偏出去${cnCount(agoN(s, 10) / 10)}指寬。\n\n「每年靈潮那天，我對著鰲背島的頭，在這裡刻一道。」他說，「${ago(s, 10)}年，牠往東走了${cnCount(agoN(s, 10) / 10)}指。牠也是往東去的，只是走得慢。」\n\n他壓低了聲音：「三月、九月的初十到十二，靈潮那三天，你到牠頭那邊去看看。牠會張一次嘴。」`,
          effects: [['flag', 'shigu_aobei'], ['discover', 'aobei'], ['favor', 'shigu', 2], ['sysexp', 6]],
        },
      },
      {
        text: '「月圓的夜裡，西南邊的海上有燈？」',
        show: (s) => flag(s, 'shigu_met') && !flag(s, 'shigu_haishi'),
        out: {
          text: '「海市。」他說，「鰲背島西南邊那一片海。平常什麼也沒有。月圓那一夜，天一黑，海面上就浮起一條街。」\n\n「街上擺攤的，有人，也有不是人的。賣的東西，有真的，也有假的。」他想了想，「最貴的，是名字。」\n\n「名字？」\n\n「海上的人，名字丟得多。丟了的名字，都漂到那裡去。」他把鋸子放下，「去的話，天亮以前一定要走。天一亮，海就把那條街收回去——連人一起。」',
          effects: [['flag', 'shigu_haishi'], ['discover', 'gx_haishi'], ['favor', 'shigu', 1]],
        },
      },
      {
        text: '「石柱圈底下那座城，你下去過嗎？」',
        show: (s) => flag(s, 'shigu_met') && flag(s, 'cc_been') && !flag(s, 'shigu_chen'),
        out: {
          text: '他磨鋸子的手停了。\n\n「下去過一回，剛來那年。」他說，「台階走到底，有一座城。城裡什麼都在，就是沒有人。牆上畫著畫，畫上的人都仰著臉，在笑。」\n\n「我在城裡待了一個時辰。上來的時候，頭髮白了一半。」他摸了摸頭頂，「後來就全白了。」',
          effects: [['flag', 'shigu_chen'], ['favor', 'shigu', 1], ['insight', 1]],
        },
      },
      {
        text: '「有活嗎？」',
        show: (s) => flag(s, 'shigu_met') && shiguWork(s),
        out: {
          effects: (s, ctx) => {
            ctx.ore = rand(s) < 0.25;
            return [
              ['days', 3],
              (x) => (x.vars.shigu_work = x.day),
              ['ls', [60, 100]],
              ['rep', 'sea', 4],
              ['favor', 'shigu', 2],
              ...(ctx.ore ? [['item', 'haitie', 1]] : []),
            ];
          },
          text: (s, ctx) =>
            `「有。」他扔給你一把鋸子，「鋸三天骨頭。」\n\n三天裡，你跟著他鋸骨頭、搬骨頭。他教你從哪裡下鋸，鋸到哪裡停：「骨頭有紋，順著紋鋸，它就不哭。」\n\n第三天傍晚，他數了一包靈石給你${ctx.ore ? '，又從你鋸下來的骨頭裡摳出一塊黑色的礦，在褲子上擦了擦：「海鐵。你鋸出來的，歸你。」' : '。'}`,
        },
      },
      {
        text: '看他鋸骨頭。',
        show: (s) => flag(s, 'shigu_met'),
        out: {
          text: (s) =>
            variant(s, [
              '他鋸得很慢。鋸齒吃進骨頭裡，吱——吱——，像一隻很老的鳥在叫。鋸到一半，他停下來，把耳朵貼上去聽，聽完了，換了個地方下鋸。',
              '一段骨頭鋸了下來，斷口是白的，裡頭一格一格，像蜂窩。他拿手指敲了敲，嗡的一聲，響了很久。「聽見沒有？」他說，「牠還沒說完。」',
              '他鋸到一半，從骨頭縫裡摳出一枚小小的魚骨頭，舉起來對著太陽看了看，又放回縫裡去了。「牠吃的，」他說，「還給牠。」',
            ]),
          effects: [['mind', 1], ['favor', 'shigu', 1]],
        },
      },
      { text: '告辭。', out: {} },
    ],
  },
];

// ── 浮島: the walking trees ──

const FUDAO_EVENTS = [
  {
    id: 'fd_arrive',
    trigger: 'arrive',
    nodes: FD,
    once: true,
    priority: 20,
    title: '浮島',
    text: '島上的林子很密。你落下去的時候，林子動了一下。\n\n不是風。是樹。一棵一棵的樹，把根從土裡拔出來，往前挪一步，又插回去。挪得很慢，比日影還慢，可是確確實實在走——太陽在東邊，它們就往東邊歪；太陽到了頭頂，它們就站直了，把葉子攤開。\n\n林子底下的土翻得鬆鬆的，一行一行，像犁過一樣。\n\n望潮城的人說，島上的樹會走路。不是醉話。',
    choices: [{ text: '看了一會兒。', out: { effects: [['flag', 'fd_seen'], ['insight', 2], ['sysexp', 10], ['log', '浮島上的樹會走路：跟著太陽走']] } }],
  },
  {
    id: 'fd_walk',
    trigger: 'explore',
    nodes: FD,
    cooldown: 2,
    title: '走樹',
    text: (s) =>
      variant(s, [
        '一棵走樹從你身邊挪過去。根拔出土的時候，帶起一陣濕泥的味道；插回去的時候，地面輕輕地震一下。',
        '林子裡有一塊空地。空地上的土是新翻的——剛才還有一棵樹站在這裡，現在它在十步以外，正把葉子轉向太陽。',
        '兩棵走樹挪到了一處，枝子纏在一起，誰也不讓誰。它們僵了很久，最後一棵往旁邊讓了半步。',
      ]),
    choices: [
      {
        text: '跟著它走一段。',
        out: {
          text: '你跟著一棵樹走了一個時辰，才走出十來步。它不急，你也就不急了。\n\n走著走著，你發現自己的呼吸，跟它挪步子的節拍是一樣的。',
          effects: [['hours', 1], ['insight', 1], ['mind', 1]],
        },
      },
      {
        text: '在它走過的地方坐一會兒。',
        out: {
          text: '樹走過的地方，土是鬆的，暖的，像剛有人睡過。你在那裡坐了兩個時辰，聽著四面八方的樹，一步一步地走。',
          effects: [['hours', 2], ['mind', 2]],
        },
      },
      { text: '走開。', out: {} },
    ],
  },
  {
    id: 'fd_stump',
    trigger: 'explore',
    poi: 'fd_stump',
    nodes: FD,
    priority: 5,
    title: '不走的樹',
    text: (s) =>
      flag(s, 'fd_stump_taken')
        ? '那棵不走的樹還站在那裡，樹身上的口子空了。四周的土，又被別的樹翻過了一遍。\n\n它還是朝著東邊。'
        : '林子中間有一棵樹，不走。\n\n別的樹都跟著太陽轉，只有它，一直朝著東邊——歸墟的那一邊。它站在一圈翻過的土中間，根扎得很深。它已經死了：葉子掉光了，樹皮一片一片剝下來。\n\n可是樹身上裂開一道口子，口子裡頭有一截樹心，在暗處微微發光，紋路像水波。',
    choices: [
      {
        text: '把樹心取出來。',
        show: (s) => !flag(s, 'fd_stump_taken'),
        out: {
          text: '樹心比看起來重，握在手裡是溫的。你剛把它抽出來，它就在你手心裡輕輕歪了一下——往東。\n\n原來它不是不走。它是要往另一邊走。',
          effects: [['item', 'lingmu', 2], ['flag', 'fd_stump_taken'], ['sysexp', 10]],
        },
      },
      {
        text: '讓它待著。',
        show: (s) => !flag(s, 'fd_stump_taken'),
        out: { text: '你在它旁邊站了一會兒。四周的樹一棵一棵從它身邊挪過去，往太陽那邊去了。只有它，一直看著東邊。', effects: [['mind', 2]] },
      },
      { text: '走開。', show: (s) => flag(s, 'fd_stump_taken'), out: {} },
    ],
  },
];

// ── 鰲背島: the island that breathes ──

/** Turned from its mouth this 靈潮 (no second drop till the next one): the day you did. */
const leftThisTide = (s) => s.vars.ab_left != null && s.day - s.vars.ab_left < 5;
/** Its head comes up and opens its mouth: a 靈潮 day, one at 金丹 or past it, and not yet given (or turned from) this tide. */
export const aobeiOpens = (s) => inTide(s.day) && s.player.realm >= 3 && !flag(s, 'ab_longxian') && !leftThisTide(s);

const AOBEI_EVENTS = [
  {
    id: 'ab_arrive',
    trigger: 'arrive',
    nodes: AB,
    once: true,
    priority: 20,
    title: '鰲背島',
    text: '你一落到島上，就覺得腳底下不對。\n\n地在動。很慢，很沉，一起，一伏——像有一個很大很大的東西，在地底下喘氣。一起的時候，林子裡的樹一齊往上一抬；一伏，又一齊落下去，葉子嘩的一聲。\n\n你蹲下去，扒開一層土。土底下是一片一片的硬殼，青黑色的，上面長著苔。殼與殼之間的縫，比人的手臂還寬。',
    choices: [{ text: '站了一會兒。', out: { effects: [['flag', 'ab_seen'], ['insight', 2], ['sysexp', 10], ['log', '鰲背島的地，一起一伏，像在喘氣']] } }],
  },
  {
    id: 'ab_spring',
    trigger: 'explore',
    poi: 'ab_spring',
    nodes: AB,
    priority: 5,
    title: '溫泉',
    text: (s) =>
      flag(s, 'ab_spring_seen')
        ? '那眼泉還在一陣一陣地湧，水是乳白色的，冒著熱氣。地一起，它就湧；地一伏，它就退。'
        : '林子中間有一眼泉，水是乳白色的，冒著熱氣。泉水一陣一陣地往上湧——地一起，它就湧；地一伏，它就退。\n\n你把手伸進去。水是溫的，帶一點腥味。是牠呼出來的氣。\n\n泉邊的靈氣，比島上別處濃得多。在這裡閉關打坐，應該事半功倍。',
    choices: [
      {
        text: '泡一會兒。',
        show: (s) => s.vars.ab_soak !== s.day,
        out: {
          text: '你脫了外衣，坐進泉裡。水一陣一陣地湧上來，漫過你的肩膀，又退下去，像有誰在很慢很慢地呼吸。\n\n泡了兩個時辰，身上的傷都不疼了。',
          effects: [['flag', 'ab_spring_seen'], (s) => (s.vars.ab_soak = s.day), ['hours', 2], ['hp', 0.5], ['heal', 1]],
        },
      },
      { text: '走開。', out: { effects: [['flag', 'ab_spring_seen']] } },
    ],
  },
  {
    id: 'ab_head',
    trigger: 'explore',
    poi: 'ab_head',
    nodes: AB,
    priority: 5,
    title: '鰲頭',
    steps: {
      start: {
        text: (s) => {
          if (aobeiOpens(s)) {
            return [
              '島的東頭伸出去一塊石頭，像一個頭——現在你看清楚了，那就是一個頭。',
              '靈潮來了。海上的靈氣一陣一陣地湧過來，湧到它面前，打著旋。那顆頭慢慢地抬了起來，石頭上的土簌簌地往下掉。一隻眼睛睜開了一條縫，又閉上了。',
              '它張開了嘴。',
              '嘴角掛著一滴東西——琥珀色的，亮晶晶的，像是剛剛才流下來。',
              flag(s, 'lw_longxian') ? '你見過這一滴。龍王廟的神像，嘴角也掛過一滴一模一樣的。你忽然明白了，那尊披著紅布、誰也看不清的神像，刻的是誰。' : '',
            ].filter(Boolean).join('\n\n');
          }
          return [
            '島的東頭伸出去一塊石頭，像一個頭。石頭上長著苔，兩邊各有一道深深的縫，像一雙閉著的眼睛。頭前面的海水一直在轉，轉成一個大漩渦，漩渦的中心，是黑的。',
            inTide(s.day) && !flag(s, 'ab_longxian') && !leftThisTide(s)
              ? '靈潮來了。那顆頭抬了一下，一隻眼睛睜開一條縫，看了你一眼，又閉上了。牠沒有張嘴。'
              : flag(s, 'shigu_aobei') && !flag(s, 'ab_longxian')
                ? '拾骨人說，靈潮那三天，牠會張一次嘴。'
                : '',
            flag(s, 'ab_longxian') ? '牠的嘴角，乾乾淨淨的。' : '',
            flag(s, 'lw_longxian') && !flag(s, 'ab_longxian') ? '你看著牠的臉，總覺得在哪裡見過。' : '',
          ].filter(Boolean).join('\n\n');
        },
        choices: [
          {
            text: '用瓶子接下來。',
            show: aobeiOpens,
            out: {
              text: '那一滴落進瓶子裡，叮的一聲。\n\n鰲的嘴慢慢合上了，頭又低了下去，低到海裡。漩渦轉得更急了一點。\n\n你把瓶子對著光看。裡面那一滴在慢慢地轉——往東轉。',
              effects: [['flag', 'ab_longxian'], ['item', 'longxian', 1], ['sysexp', 20], ['log', '靈潮那天，鰲背島的鰲張開了嘴，你接下了一滴龍涎']],
            },
          },
          {
            text: '不碰。',
            show: aobeiOpens,
            out: {
              text: '你沒有動。那一滴在牠嘴角掛了很久，最後落進了海裡，被漩渦捲走了。\n\n牠的嘴合上了。',
              effects: [(s) => (s.vars.ab_left = s.day), ['mind', 2]],
            },
          },
          { text: '看了一會兒。', show: (s) => !aobeiOpens(s), out: {} },
        ],
      },
    },
  },
];

// ── 沉城: the wall of pictures, the city lord's notes, and the 功法 at the city's end ──

const CHEN_EVENTS = [
  {
    id: 'cc_mural',
    trigger: 'explore',
    poi: 'cc_mural',
    nodes: CC,
    priority: 5,
    title: '壁畫',
    text: (s) =>
      flag(s, 'cc_mural_seen')
        ? '牆上的畫還在。最後一幅，城裡的人仰著臉，看著頭頂上的海，在笑。'
        : [
            '街邊一堵長牆，牆上畫著畫，一幅接一幅，一直畫到街的盡頭。顏色剝落了大半，還看得出來。',
            '頭一幅，是天上一條河。河裡全是星星。河上有一條船，船頭站著一個撐篙的人。',
            '第二幅，河斷了。斷口那裡，星星像水一樣往下掉。撐篙的人站在船頭，看著斷口。',
            '第三幅，很多人背著包袱，往東走。先是沿著一條江走；江走完了，是海。',
            '第四幅，在海往下流的地方，他們蓋了一座城。城門上刻著一個字。',
            '最後一幅，城在往下沉。城裡的人一個一個仰著臉，看著頭頂上的海。',
            '他們都在笑。',
          ].join('\n\n'),
    choices: [
      {
        text: '看完了。',
        show: (s) => !flag(s, 'cc_mural_seen'),
        out: { effects: [['flag', 'cc_mural_seen'], ['insight', 2], ['sysexp', 20], ['log', '沉城的壁畫：天上的河斷了，有人沿著江一直走到海的盡頭，蓋了一座城']] },
      },
      { text: '看了一會兒。', show: (s) => flag(s, 'cc_mural_seen'), out: {} },
    ],
  },
  {
    id: 'cc_notes',
    trigger: 'explore',
    poi: 'cc_notes',
    nodes: CC,
    priority: 5,
    title: '城主的屋子',
    steps: {
      start: {
        text: (s) =>
          flag(s, 'cc_notes_read')
            ? '城主的屋子。牆上的手記還在，最後一行刻得很淺：\n\n城在沉。我們在往上走。'
            : '城主的屋子比別家大一點，也空一點。屋裡沒有床，只有一張石桌。石桌上、牆上、地上，刻滿了字——是手記，一天一天記的，刻得很工整。\n\n你蹲下來，從牆角那一行讀起。',
        choices: [
          { text: '讀下去。', show: (s) => !flag(s, 'cc_notes_read'), out: { next: 'read' } },
          { text: '看了一會兒。', show: (s) => flag(s, 'cc_notes_read'), out: {} },
        ],
      },
      read: {
        text: (s) =>
          [
            '……天上的河斷的那一夜，擺渡的人站在船頭，一夜沒有動。天亮的時候，他說：渡不過去了。',
            '我們不信。',
            '河斷了，地上的江還在。江是從天上的河流下來的，我們就沿著江走。走到江沒了，是海。海往東流，我們就往東走。走了三百年。',
            '這裡是河流盡的地方。水在這裡往下走——它往下，我們就往上。往上，就是天上的河。',
            '我們在這裡蓋了城。城門上刻一個字：溯。',
            '……',
            '（最後一行，刻得很淺，像是刻字的人，手已經沒有力氣了。）',
            '城在沉。我們在往上走。',
            awake(s)
              ? '玄微很久沒有說話。\n\n「天河斷絕。」他終於說，「接天城的書上，只有這四個字。原來底下的人，是這樣走過來的。」'
              : sysLv(s) >= 5
                ? '叮——偵測到上古紀錄。年代：天河斷絕。……紀錄失敗。紀錄失敗。'
                : '',
          ].filter(Boolean).join('\n\n'),
        choices: [
          {
            text: '站起來。',
            out: { effects: [['flag', 'cc_notes_read'], ['insight', 3], ['sysexp', 40], ['log', '讀了沉城城主的手記：天上的河斷了，他們沿著江走到海的盡頭，要從這裡往上走回去']] },
          },
        ],
      },
    },
  },
  {
    id: 'cc_deep',
    trigger: 'explore',
    poi: 'cc_deep',
    nodes: CC,
    priority: 5,
    title: '城盡頭的石壁',
    text: (s) =>
      (s.player.techs || []).includes('suliu')
        ? '城的盡頭，那堵倒著刻字的石壁。你已經把它讀完了。站在壁前，丹田裡的靈氣又輕輕地往回流了一圈。'
        : '城的盡頭是一堵石壁，比城牆還高，一直頂到頭頂上的海。壁上刻滿了字。字是反的：從下往上，從右往左，像是要倒著讀。\n\n你倒著讀了幾行，丹田裡的靈氣就跟著動了起來：先往下沉，沉到底，又倒著往上走，像一條河在往回流。\n\n是一部功法。最上頭刻著三個字：溯流訣。',
    choices: [
      {
        text: '坐下來，一個字一個字讀完（七天）。',
        show: (s) => !(s.player.techs || []).includes('suliu'),
        out: {
          text: (s) =>
            `你在石壁底下坐了七天。\n\n頭頂上的海一動不動。七天裡，你把壁上的字倒著讀了一遍，又正著讀了一遍。最後一個字讀完的時候，你丹田裡的靈氣，第一次逆著流了一圈。\n\n往下，然後往上。${s.player.realm < 4 || (s.player.realm === 4 && s.player.stage < 2) ? '\n\n可是有幾處，你怎麼倒著流也流不過去。壁上那幾處的字刻得特別深——刻的人，境界比你高得多。' : ''}`,
          effects: [['days', 7], ['tech', 'suliu'], ['flag', 'cc_suliu'], ['sysexp', 40], ['log', '在沉城盡頭的石壁上，讀下了一部倒著刻的功法：溯流訣']],
        },
      },
      { text: '先記個大概，改天再來。', show: (s) => !(s.player.techs || []).includes('suliu'), out: { effects: [['flag', 'cc_deep_seen']] } },
      { text: '走開。', show: (s) => (s.player.techs || []).includes('suliu'), out: {} },
    ],
  },
];

// ── 海市: the night of the full moon ──

/** Is the market up (the sea off it tonight)? */
const marketUp = (s) => !sunkCovers(s);

/** The night a market night belongs to (it runs from dusk past midnight: the small hours are the night before's). */
export const marketNight = (s) => ((s.tod ?? 12) < 12 ? s.day - 1 : s.day);

/** What the stalls may lay out: [item, 靈石, how likely it is false]. 龍涎 there is never true. */
export const HS_GOODS = [
  ['jiaozhu', 220, 0.4],
  ['haifurong', 130, 0.4],
  ['shachi', 100, 0.4],
  ['lingmu', 200, 0.4],
  ['haitie', 180, 0.4],
  ['jiao_pearl', 420, 0.4],
  ['kui_horn', 560, 0.4],
  ['baize_horn', 560, 0.4],
  ['peiying_pill', 420, 0.4],
  ['jieying_pill', 2200, 0.6],
  ['longxian', 1800, 1],
];

/** How many things the stalls lay out a night. */
export const HS_OFFERS = 4;

/** Tonight's goods, the same however often you look (by the save's seed and the night): [{ id, cost, fake }]. */
export function hsOffers(s) {
  const r = stream(hashStr(`haishi:${s.seed}:${marketNight(s)}`));
  const pool = [...HS_GOODS];
  const out = [];
  for (let k = 0; k < HS_OFFERS && pool.length; k++) {
    const [id, cost, f] = pool.splice(Math.floor(r() * pool.length), 1)[0];
    out.push({ id, cost, fake: r() < f });
  }
  return out;
}

/** Bought (or gone up in a handful of sea) tonight? */
const hsBought = (s, k) => s.vars.hs_night?.n === marketNight(s) && s.vars.hs_night.bought.includes(k);
const hsMark = (k) => (s) => {
  const n = marketNight(s);
  if (s.vars.hs_night?.n !== n) s.vars.hs_night = { n, bought: [] };
  s.vars.hs_night.bought.push(k);
};

/** One of tonight's goods, as a choice: bought, and true or a handful of sea. The system (五級) sees which. */
const hsChoice = (k) => ({
  text: (s) => {
    const o = hsOffers(s)[k];
    return `買下${ITEMS[o.id].name}（${o.cost} 靈石）${o.fake && sysLv(s) >= 5 ? '——叮：此物為假' : ''}。`;
  },
  show: (s) => !!hsOffers(s)[k] && !hsBought(s, k),
  need: (s) => needLs(hsOffers(s)[k]?.cost || 0)(s),
  out: {
    effects: (s, ctx) => {
      const o = hsOffers(s)[k];
      ctx.hs = o;
      return [['ls', -o.cost], hsMark(k), ...(o.fake ? [['flag', 'hs_fooled']] : [['item', o.id, 1]])];
    },
    text: (s, ctx) => {
      const name = ITEMS[ctx.hs.id].name;
      return ctx.hs.fake
        ? `擺攤的人收了錢，把${name}推到你面前。你一接，手心一涼——是一捧海水，從你的指縫裡漏了下去。\n\n你抬起頭。攤子不見了。那塊石板上只剩一攤水，映著月亮。`
        : `擺攤的人收了錢，把${name}推到你面前。你拿在手裡看了又看，翻過來，又翻過去。\n\n是真的。`;
    },
  },
});

/** The 海市之主: as strong as an 元嬰's first steps at the least (or a fifth more than whoever comes). */
const LORD = { kind: 'power', diff: (s) => Math.max(1100, Math.round(power(s) * 1.2)) };
/** What a name costs at the stall of names. */
export const NAME_PRICE = 2400;
/** Is 燈叟's name still to be found (known to you, not yet in your hands, nor given back)? */
const nameToFind = (s) => flag(s, 'dengsou_met') && !has(s, 'dengsou_name') && !flag(s, 'dengsou_name_done');

const HAISHI_EVENTS = [
  {
    id: 'hs_arrive',
    trigger: 'arrive',
    nodes: HS,
    once: true,
    priority: 20,
    cond: marketUp,
    title: '海市',
    text: (s) =>
      [
        '月亮從海上升起來，又圓又大。',
        '海面上亮起了一盞燈籠。接著是第二盞，第三盞——一盞一盞連成一條街，從你腳底下一直鋪到海的那一頭。你低頭一看，腳底下不是水了，是石板，濕漉漉的，縫裡還夾著海草。',
        '街兩邊擺滿了攤子。擺攤的人都戴著斗笠，看不清臉；逛攤子的人也是。有人在討價，有人在笑，說的話你一句也聽不懂，又好像句句都聽得懂。',
        '街的盡頭有一座台子。台子上坐著一個穿深藍袍子的人，手裡撥著一把算盤。',
        flag(s, 'shigu_haishi') ? '你想起拾骨人的話：天亮以前，一定要走。' : '有個聲音貼著你的耳朵說：天亮以前，一定要走。你回頭，身後沒有人。',
      ].join('\n\n'),
    choices: [{ text: '走進去。', out: { effects: [['flag', 'hs_seen'], ['discover', 'gx_haishi'], ['sysexp', 15], ['log', '月圓的夜裡，歸墟一帶的海上浮起一座市集：海市']] } }],
  },
  {
    id: 'hs_stall',
    trigger: 'explore',
    poi: 'hs_stalls',
    nodes: HS,
    priority: 5,
    cond: marketUp,
    title: '攤子',
    text: (s) => {
      const left = hsOffers(s).filter((_, k) => !hsBought(s, k));
      const fakes = left.filter((o) => o.fake);
      // (the system at 五級 tells true from false; short of it, you have only your eyes — and what you were told)
      const sees = sysLv(s) >= 5;
      return [
        variant(s, [
          '攤子一個挨一個。擺攤的人把貨擺在一塊濕布上，你看貨，他看你。斗笠底下，看不見他的臉。',
          '一個攤子上掛滿了燈籠，燈籠裡點的不是火，是一團一團發光的水母。攤主拿一根長竹竿，把貨一樣一樣挑到你面前。',
          '攤主是一個很瘦很瘦的人，手指頭長得像蟹腳。他不說話，只把貨往你面前推了推。',
        ]),
        left.length ? `今夜擺出來的：${left.map((o) => ITEMS[o.id].name).join('、')}。` : '你看過的那幾個攤子，都收了。剩下的攤主，看也不看你。',
        left.length && sees ? (fakes.length ? `叮——偵測到偽物：${fakes.map((o) => ITEMS[o.id].name).join('、')}。` : '叮——未偵測到偽物。') : '',
        left.length && !sees && !flag(s, 'hs_fooled') ? (flag(s, 'shigu_haishi') ? '有真的，也有假的——拾骨人說過。' : '貨看起來，都是真的。') : '',
      ].filter(Boolean).join('\n\n');
    },
    choices: [...Array.from({ length: HS_OFFERS }, (_, k) => hsChoice(k)), { text: '走開。', out: {} }],
  },
  {
    id: 'hs_names',
    trigger: 'explore',
    poi: 'hs_names',
    nodes: HS,
    priority: 5,
    cond: marketUp,
    title: '名字攤',
    steps: {
      start: {
        text: (s) =>
          flag(s, 'hs_names_seen')
            ? '瞎眼的老婆婆還在摸她的貝殼，一枚一枚，像在數。「又來了。」她說。'
            : '街角有一個攤子，攤上沒有貨，只有貝殼。一枚一枚的白貝殼，擺得整整齊齊，一眼望不到頭。\n\n擺攤的是一個老婆婆，眼睛是白的，看不見。她的手在貝殼上一枚一枚地摸過去，像在數。\n\n「買名字？」她說，「每一枚裡頭，都是一個名字。海上丟了的，都在這裡。」',
        choices: [
          {
            text: '「我的名字，在這裡嗎？」',
            show: (s) => !flag(s, 'hs_mine'),
            out: {
              text: '她的手在貝殼上摸了很久。\n\n「不在。」她說，「你的名字，你還記得。記得的名字，不會漂到這裡來。」\n\n她頓了一下：「可是有人在寫它。寫得多了，你就會忘。」',
              effects: [['flag', 'hs_names_seen'], ['flag', 'hs_mine'], ['insight', 1], ['mind', 2]],
            },
          },
          {
            text: '「燈塔底下那個老人的名字，在這裡嗎？」',
            show: nameToFind,
            out: { effects: [['flag', 'hs_names_seen']], next: 'found' },
          },
          {
            text: '聽她念別的名字。',
            out: {
              text: (s) =>
                variant(s, [
                  '她摸起一枚貝殼，貼在耳朵上聽了聽，念出一個名字。你沒聽過。她又摸起一枚，又念一個。念到第七個，她停下來，把那枚貝殼放回去：「這一個，還有人在找。」',
                  '她念了一個很長的名字，長得像一句話。「三千年前的，」她說，「那時候的人，名字都長。」',
                  '她摸起一枚貝殼，念了一個女人的名字。念完了，海上起了一陣風，街邊的燈籠一齊晃了晃。「是個船家的女兒，」她說，「船沒回來，名字回來了。」',
                ]),
              effects: [['flag', 'hs_names_seen'], ['insight', 1], ['mind', 1]],
            },
          },
          { text: '走開。', out: { effects: [['flag', 'hs_names_seen']] } },
        ],
      },
      found: {
        text: (s) => `老婆婆的手停在一枚貝殼上。那一枚比別的舊，邊上磨得發亮。\n\n「燈塔。」她說，「${ago(s, 300)}年前，從燈塔那邊漂過來的。一個年輕人，在海邊把它扔了——連同一枚戒指。戒指沉了下去，名字漂到了這裡。」\n\n「多少？」\n\n「兩千四百塊靈石。」她說，「名字是最貴的。」她朝街的盡頭偏了偏頭：「嫌貴，去問台子上那位。這條街上的東西，都是他的。」`,
        choices: [
          {
            text: `買下來（${NAME_PRICE} 靈石）。`,
            need: needLs(NAME_PRICE),
            out: {
              text: '她把貝殼放在你的手心裡。貝殼是涼的，很輕，比看起來還輕。\n\n你沒有打開看。',
              effects: [['ls', -NAME_PRICE], ['item', 'dengsou_name', 1], ['flag', 'hs_name_bought'], ['sysexp', 15], ['log', '在海市的名字攤上，買下了燈叟的名字']],
            },
          },
          { text: '去找台子上那位。', out: { next: 'lord' } },
          { text: '再想想。', out: {} },
        ],
      },
      lord: {
        text: (s) =>
          [
            '街的盡頭，那座台子上坐著穿深藍袍子的人。他戴一頂方帽，臉白白淨淨的，留著一綹鬍子，手裡撥著一把算盤。算盤珠子是貝殼磨的，撥一下，海上就響一聲。',
            '他抬眼看你：「一個名字，兩千四百。不講價。」',
            '「不買呢？」',
            '「那就拿東西換。」他把算盤往桌上一擱，「名字是貨。貨，是要拿東西換的——拿錢換，拿命換，都行。打得贏我，台上的東西，隨你拿。」',
            sysLv(s) >= 5 ? '叮——偵測到……目標不止一個。' : '',
          ].filter(Boolean).join('\n\n'),
        choices: [
          {
            text: '動手。',
            check: LORD,
            fight: { foes: [['haishi_zhu', 1]] },
            ok: {
              text: '最後一個海市之主散成了一陣煙。真的那一個坐在台子邊上，袍子破了一角，算盤珠子撒了一地。\n\n他笑了一聲，一顆一顆地把珠子撿起來：「好。說話算話。」他朝名字攤那邊揚了揚下巴，「那一枚，拿去吧。」\n\n老婆婆把貝殼放進你的手心裡。「名字是貨。」她說，「可它從來就不是他的。」',
              effects: (s) => [
                ['flag', 'hs_lord_beaten'],
                ...(has(s, 'dengsou_name') || flag(s, 'dengsou_name_done') ? [] : [['item', 'dengsou_name', 1]]),
                ['rep', 'sea', 10],
                ['sysexp', 40],
                ['rumor', '月圓的夜裡，有人在海市上打贏了那個穿深藍袍子的人。拾骨人說，他在那座台子上坐了幾百年，沒有輸過。'],
                ['log', '在海市打贏了海市之主，拿回了燈叟的名字'],
              ],
            },
            fail: {
              text: '你一劍刺中了他——是假的。又一劍——又是假的。一盞一盞燈籠底下站著的海市之主，一個一個都在笑。\n\n等你回過神來，你已經躺在街邊，身上全是傷。\n\n「下一個月圓，」他撥著算盤說，「再來。」',
              effects: [['wound', 0.2]],
            },
            flee: { text: '你轉身就跑，一路跑出了燈籠底下。身後，算盤珠子嘩啦啦地響，像有人在笑。', effects: [] },
          },
          { text: '「我再湊湊錢。」', out: { text: '「月亮每個月都圓。」他低下頭，又撥起了算盤，「我等得起。」' } },
        ],
      },
    },
  },
];

// ── 燈叟's name, brought back to him (from his talk: content/events/wuhai.js dengsou_talk) ──

/** Done with the name (whichever way): his thanks, the sea's word of it. */
const nameDone = (extra = []) => [
  ['flag', 'dengsou_name_done'],
  ['favor', 'deng_sou', 5],
  ['rep', 'sea', 5],
  ['rumor', '燈塔底下的燈叟，好像有了一個名字。也好像沒有。海上的人說法不一。'],
  ...extra,
];

const NAME_EVENTS = [
  {
    id: 'dengsou_name',
    // (never picked: 燈叟's talk goes on to it, once you have the name to give)
    trigger: 'scheduled',
    title: '燈叟',
    steps: {
      start: {
        text: (s) => `你把那枚貝殼放在他面前的石頭上。\n\n燈叟看了很久，沒有伸手。燈塔上的燈轉過來，照了一下海，又轉過去。\n\n「海市的。」他說，「名字攤上那個瞎眼的婆婆，還在？」\n\n「還在。」\n\n「我花了${ago(s, 300)}年，」他說，「才把它忘掉。」`,
        choices: [
          {
            text: '「那我替你收著。」',
            out: {
              text: '他點點頭。「收著吧。」他說，「哪天我想知道了，再問你要。」\n\n他又去擦他的燈罩了。擦了一會兒，他說：「不會有那一天的。」\n\n可是他擦得比平常慢。',
              effects: nameDone([['flag', 'dengsou_name_kept'], ['mind', 2]]),
            },
          },
          {
            text: '「那就讓它回海裡去。」',
            out: {
              text: (s) => `你拿起貝殼，走到燈塔下的礁石邊，把它扔了出去。\n\n貝殼在月光底下翻了兩翻，落進海裡，沒有聲音。燈叟站在你身後，看著那一圈水紋散開。\n\n「${ago(s, 300)}年前，」他說，「我也是站在這裡扔的。」\n\n那天夜裡，燈塔上的燈，比平常亮了一點。`,
              effects: nameDone([['item', 'dengsou_name', -1], ['flag', 'dengsou_name_sea'], ['mind', 3], ['insight', 1]]),
            },
          },
          {
            text: '「你看一眼吧。就一眼。」',
            show: (s) => favor(s, 'deng_sou') >= 25,
            out: { next: 'read' },
          },
          { text: '把貝殼收回去，改天再說。', out: { text: '燈叟沒有說話。他看著你把貝殼收回懷裡，又看了一會兒海。' } },
        ],
      },
      read: {
        text: (s) =>
          [
            '燈叟看著你，看了很久。然後他伸出手，拿起那枚貝殼，打開了。',
            '殼裡用很小很小的字寫著一個名字。他看了一眼，又看了一眼，嘴唇動了動，沒有出聲。',
            `「我記得了。」他說，「${ago(s, 300)}年前，有人這麼叫過我。我娘。」`,
            '他把貝殼合上，放進燈座底下，跟那張發黃的丹方放在一起。',
            '「你也別問。」他說，「海上的規矩，不問名字。」他笑了一下，是你見他以來，笑得最久的一次。',
            awake(s)
              ? '玄微輕輕地說：「一個人的名字，命簿上寫得最早。它寫不住的，也是這個。」'
              : sysLv(s) >= 7
                ? '叮——偵測到命簿殘行……無法讀取。無法讀取。'
                : '',
          ].filter(Boolean).join('\n\n'),
        choices: [
          {
            text: '陪他坐到天黑。',
            out: {
              effects: nameDone([['item', 'dengsou_name', -1], ['flag', 'dengsou_name_read'], ['favor', 'deng_sou', 10], ['insight', 3], ['mind', 5], ['sysexp', 30], ['log', '把海市上找到的名字還給了燈叟。他看了一眼，說：我記得了']]),
            },
          },
        ],
      },
    },
  },
];

export default [...SHIGU_EVENTS, ...FUDAO_EVENTS, ...AOBEI_EVENTS, ...CHEN_EVENTS, ...HAISHI_EVENTS, ...NAME_EVENTS];
