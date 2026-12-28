// The ways out of 東荒: the pass over the southern hills (南嶺 on the other
// side), the gap in the western mountains past 古戰場 (西漠), and the ridge
// north under 斷劍峰 (北原). Each way takes most of a day or more; on the far
// side the map is another (a 'cross' effect: world/atlas.js CROSSINGS,
// world/explore.js crossTo).
import { alive, flag } from '../helpers.js';
import { ago } from '../../world/tianqing.js';

export default [
  {
    id: 'south_pass_arrive',
    trigger: 'arrive',
    nodes: ['south_pass'],
    once: true,
    title: '南嶺山隘',
    text: '田野到了盡頭，小路一折，鑽進兩座山頭中間。越往上走，風越涼，路邊的樹也越來越矮。\n\n山隘最高處立著一塊界碑，上頭的字被風雨磨得只剩一半，還認得出一個「嶺」字。\n\n往南望下去，是一片看不到邊的林子，林子上浮著一層淡淡的霧，綠得發黑。',
    choices: [{ text: '看了一會兒。', out: { effects: [['sysexp', 5]] } }],
  },

  {
    id: 'pass_to_nanling',
    trigger: 'explore',
    poi: 'south_pass_gate',
    nodes: ['south_pass'],
    priority: 10,
    title: '翻過山隘',
    text: (s) =>
      flag(s, 'nanling_crossed')
        ? '山隘那頭，是南嶺。這一趟翻過去，又得走上大半天。'
        : `山隘那頭，就是南嶺了。\n\n鎮上的老人說，南嶺的林子裡終年有瘴氣，吸多了，人會發暈、發燒，最後倒在路邊再也起不來。那邊的人養蠱，說的話也跟這邊不一樣。\n\n凡人進了南嶺，很少有回來的。修士進去，也得小心。\n\n翻過去，得走上大半天。${
            s.player.realm < 1 ? '\n\n叮——本系統提醒：宿主還是凡人，南嶺的瘴氣與妖獸都遠非宿主所能應付。建議引氣入體之後再來。' : ''
          }`,
    choices: [
      {
        text: '翻過去。',
        need: (s) => (s.player.realm >= 1 ? null : '凡人過不了瘴林——得先引氣入體'),
        out: {
          before: true,
          text: (s) =>
            flag(s, 'nanling_crossed')
              ? '你又一次翻過了山隘。'
              : '你翻過山隘，一路往南。\n\n山路先是往上，然後一直往下，往下。空氣越來越濕，越來越暖，帶著一股說不清的甜味。走到天色變了，腳下的路才平了。',
          effects: (s) => [['cross', 'south_pass'], ...(flag(s, 'nanling_crossed') ? [] : [['flag', 'nanling_crossed'], ['sysexp', 20], ['log', '翻過南嶺山隘，進了南嶺']])],
        },
      },
      {
        // (0.23) no wall in the way: a mortal may go over too — and pays for it
        text: '還是要過去（瘴氣是躲不掉的）。',
        show: (s) => s.player.realm < 1,
        out: {
          text: '你咬著牙翻過山隘。\n\n往下走的路上，林子裡飄來一陣一陣甜膩膩的霧，你捂住口鼻也擋不住。走到山腳，你的頭已經疼得像要裂開，眼前一陣一陣地發黑。\n\n你扶著一棵樹，吐了一場，才站穩了腳。',
          effects: (s) => [['cross', 'south_pass'], ['wound', 0.3], ...(flag(s, 'nanling_crossed') ? [] : [['flag', 'nanling_crossed'], ['sysexp', 20], ['log', '翻過南嶺山隘，進了南嶺（被瘴氣熏得半死）']])],
        },
      },
      { text: '改天吧。', out: {} },
    ],
  },

  {
    id: 'pass_to_donghuang',
    trigger: 'explore',
    poi: 'ling_pass_gate',
    nodes: ['ling_pass'],
    priority: 10,
    title: '山隘',
    text: '山隘那頭，是東荒：青石鎮、鎮南的田、你熟悉的一切。翻回去，得走上大半天。',
    choices: [
      { text: '回東荒。', out: { text: '你翻過山隘，一路往北。', effects: [['cross', 'ling_pass']] } },
      { text: '再待一陣。', out: {} },
    ],
  },

  // ── 西風口: out to the desert (0.22) ──
  {
    id: 'west_pass_arrive',
    trigger: 'arrive',
    nodes: ['west_pass'],
    once: true,
    title: '西風口',
    text: '古道越走越窄，最後鑽進兩座光禿禿的山之間。風從前面灌過來，一陣緊似一陣，打在臉上，是細細的沙。\n\n山口下立著一座烽燧，土夯的，塌了一角，頂上沒有柴。\n\n風是從西邊來的。西邊，是西漠。',
    choices: [{ text: '迎著風站了一會兒。', out: { effects: [['sysexp', 5]] } }],
  },

  // the beacon at 西風口: dead forty years; light it at night, and far in the west a fire answers
  {
    id: 'wp_beacon_light',
    trigger: 'explore',
    poi: 'wp_beacon',
    nodes: ['west_pass'],
    cond: (s) => !flag(s, 'west_beacon_lit'),
    title: '烽燧',
    text: (s) =>
      flag(s, 'laoqin_promise')
        ? alive(s, 'lao_qin')
          ? `烽燧塌了一角，頂上空空的。你想起落日關的老秦：${ago(s, 40)}年，他每天傍晚點燧，東邊一次也沒有回過。`
          : `烽燧塌了一角，頂上空空的。你想起落日關：${ago(s, 40)}年，那邊每天傍晚都點燧，換了幾個人點，東邊一次也沒有回過。`
        : '烽燧塌了一角，頂上空空的，燧壁上燻黑的痕跡，是很多年以前的了。站在燧下往西看，只看得見山。',
    choices: [
      {
        text: '撿一捆柴背上去，點起來。',
        need: (s) => (s.tod >= 18 || s.tod < 5 ? null : '要等天黑了，火才看得見'),
        out: {
          text: (s) =>
            `你撿了一捆枯枝，背上烽燧，架好，點著了。火苗一下子竄起來，照亮了半個山口。\n\n你望著西邊。西邊黑沉沉的，什麼也沒有。\n\n過了很久——久到你以為不會有了——西邊很遠很遠的地方，山口的那一頭，亮起了一點火光。小小的，一閃一閃，像一顆落在地上的星。${
              flag(s, 'laoqin_promise') ? (alive(s, 'lao_qin') ? '\n\n是老秦的烽燧。他看見了。' : '\n\n是落日關的烽燧。有人看見了。') : '\n\n那邊，有人。'
            }`,
          effects: (s) => [['flag', 'west_beacon_lit'], ['mind', 3], ['sysexp', 8], ['log', `在西風口點亮了熄了${ago(s, 40)}年的烽燧`]],
        },
      },
      { text: '走開。', out: {} },
    ],
  },

  {
    id: 'pass_to_ximo',
    trigger: 'explore',
    poi: 'west_pass_gate',
    nodes: ['west_pass'],
    priority: 10,
    title: '出西風口',
    text: (s) =>
      flag(s, 'ximo_crossed')
        ? '山口那頭，是西漠。這一趟出去，要走上一天一夜。'
        : `山口那頭，就是西漠了。\n\n古戰場上的散修說，出了西風口，先是一天的山路，然後就只有沙：沙丘一道接著一道，白天燙得落不了腳，夜裡冷得結霜，沒有水。\n\n凡人進去，三天就成了乾屍；煉氣的修士，也撐不過十天。只有築基、辟了穀的人，才走得過那片沙。\n\n沙海裡有一眼泉，駝隊在那裡歇腳。再往西，就沒人說得清了。${
            s.player.realm < 2 ? '\n\n叮——本系統提醒：宿主還沒築基，西漠的烈日與沙暴，對宿主的傷害加倍。建議築基之後再來。' : ''
          }`,
    choices: [
      {
        text: '出關。',
        need: (s) => (s.player.realm >= 2 ? null : '還沒築基，辟不了穀，走不過沙海'),
        out: {
          before: true,
          text: (s) =>
            flag(s, 'ximo_crossed')
              ? '你又一次出了西風口。'
              : '你出了西風口，一路往西。\n\n山路先是往上，然後往下，一直往下。樹越來越少，草越來越黃，最後連草也沒有了。走到第二天的黃昏，眼前忽然一空：\n\n天和地之間，只剩下沙。',
          effects: (s) => [['cross', 'west_pass'], ...(flag(s, 'ximo_crossed') ? [] : [['flag', 'ximo_crossed'], ['sysexp', 25], ['log', '出了西風口，進了西漠']])],
        },
      },
      {
        // (0.23) no wall in the way: one not yet 築基 may go out too — and pays for it
        text: '還是要出關（多帶幾個水囊）。',
        show: (s) => s.player.realm < 2,
        out: {
          text: (s) =>
            `你咬著牙出了西風口。\n\n第二天的黃昏，沙丘出現在眼前的時候，你的水囊已經空了一半。${
              s.player.realm === 0 ? '走到月泉的那幾天，你不記得自己是怎麼走過來的：只記得嘴裡全是沙，眼前全是白光。' : '你運起靈力，一口一口地壓住喉嚨裡的火，總算看見了月泉的胡楊。'
            }`,
          effects: (s) => [
            ['cross', 'west_pass'],
            ['wound', s.player.realm === 0 ? 0.35 : 0.15],
            ...(s.player.realm === 0 ? [['hurt', 1, '渴死在出西風口的路上']] : []),
            ...(flag(s, 'ximo_crossed') ? [] : [['flag', 'ximo_crossed'], ['sysexp', 25], ['log', '出了西風口，進了西漠（渴得半死）']]),
          ],
        },
      },
      { text: '改天吧。', out: {} },
    ],
  },

  {
    id: 'pass_to_donghuang_w',
    trigger: 'explore',
    poi: 'luori_gate',
    nodes: ['luori_pass'],
    priority: 10,
    title: '山口',
    text: '山口那頭，是東荒：古戰場、黑風林、青石鎮，你熟悉的一切。翻回去，要走上一天一夜。',
    choices: [
      { text: '回東荒。', out: { text: '你翻過山口，一路往東。', effects: [['cross', 'luori_pass']] } },
      { text: '再待一陣。', out: {} },
    ],
  },

  {
    id: 'ximo_arrive',
    trigger: 'arrive',
    nodes: ['luori_pass'],
    once: true,
    title: '西漠',
    text: '山路的盡頭，是一座土城。\n\n城牆是土夯的，被風削得圓了邊角，城樓上的瓦掉了一半。城門朝西開著，門外就是沙——一道一道的沙丘，金黃的，一直排到天邊，排到落日底下。\n\n城門洞裡坐著一個老兵，抱著一桿生了鏽的長槍，抬頭看了你一眼。\n\n叮——檢測到新地圖：西漠。\n\n……\n\n叮——本系統……好像，來過這裡。',
    choices: [{ text: '走過去。', out: { effects: [['sysexp', 10]] } }],
  },

  // ── 雁回嶺: up over the ridge to the north (0.23) ──
  {
    id: 'yanhui_pass_arrive',
    trigger: 'arrive',
    nodes: ['yanhui_pass'],
    once: true,
    title: '雁回嶺',
    text: '古道從斷石門往北，貼著斷劍峰的腳下往上爬。越往上，風越硬，草越矮，最後連草也沒了，只剩石頭和一層薄薄的雪。\n\n嶺上立著一塊碑，碑上三個字：雁回嶺。碑腳下散著幾根灰白的雁翎。\n\n往北看，山脊那頭白茫茫一片，分不清是雲，還是雪。',
    choices: [{ text: '撿起一根雁翎。', out: { effects: [['sysexp', 5]] } }],
  },

  {
    id: 'pass_to_beiyuan',
    trigger: 'explore',
    poi: 'yanhui_gate',
    nodes: ['yanhui_pass'],
    priority: 10,
    title: '翻過雁回嶺',
    text: (s) =>
      flag(s, 'beiyuan_crossed')
        ? '嶺口那頭，是北原。翻過去，要走一整天的雪路。'
        : `嶺口那頭，就是北原了。\n\n古戰場上的老散修說，雁回嶺以北，一年裡有十個月是冬天。雪地裡走一天，凡人的手腳就凍掉了；煉氣的修士，也得運功護著心脈。只有築基以上的人，扛得住北原的冷。\n\n那邊有一座挖寒鐵的石堡，有凍到底的湖，有雪山；再往北，就沒人說得清了。${
            s.player.realm < 2 ? '\n\n叮——本系統提醒：宿主境界不足，北原的寒氣對宿主的傷害加倍。建議築基之後再來。' : ''
          }`,
    choices: [
      {
        text: '翻過去。',
        show: (s) => s.player.realm >= 2,
        out: {
          before: true,
          text: (s) =>
            flag(s, 'beiyuan_crossed')
              ? '你又一次翻過了雁回嶺。'
              : '你翻過雁回嶺，一路往北。\n\n山脊那頭的風，像從冰窖裡吹出來的。雪越來越深，從腳踝深到膝蓋。走了一整天，天快黑的時候，眼前忽然低了下去：\n\n山腳下，是一片看不到邊的白。',
          effects: (s) => [['cross', 'yanhui_pass'], ...(flag(s, 'beiyuan_crossed') ? [] : [['flag', 'beiyuan_crossed'], ['sysexp', 25], ['log', '翻過雁回嶺，到了北原']])],
        },
      },
      {
        text: '還是要過去（凍傷是免不了的）。',
        show: (s) => s.player.realm < 2,
        out: {
          text: (s) =>
            `你咬著牙翻過雁回嶺。\n\n山脊那頭的風一吹，你就知道老散修沒有騙你：寒氣從腳底一直鑽到心口，你運起全身的靈力也只護得住心脈。${
              s.player.realm === 0 ? '走到半路，你的兩隻腳已經沒有知覺了。' : '走到半路，你的手指頭已經沒有知覺了。'
            }\n\n天黑的時候，你總算連滾帶爬地下了山。`,
          effects: (s) => [
            ['cross', 'yanhui_pass'],
            ['wound', s.player.realm === 0 ? 0.35 : 0.15],
            ...(s.player.realm === 0 ? [['hurt', 1, '凍死在雁回嶺上']] : []),
            ...(flag(s, 'beiyuan_crossed') ? [] : [['flag', 'beiyuan_crossed'], ['sysexp', 25], ['log', '翻過雁回嶺，到了北原（凍得半死）']]),
          ],
        },
      },
      { text: '改天吧。', out: {} },
    ],
  },

  {
    id: 'pass_to_donghuang_n',
    trigger: 'explore',
    poi: 'xueling_gate',
    nodes: ['xueling_kou'],
    priority: 10,
    title: '山口',
    text: '山口那頭，是雁回嶺；翻過去，是東荒：斷劍峰、古戰場、青石鎮，你熟悉的一切。翻回去，要走一整天的雪路。',
    choices: [
      { text: '回東荒。', out: { text: '你翻過雁回嶺，一路往南。風一點一點小了，雪一點一點薄了，草從雪底下鑽出來的時候，你才覺得自己的手腳是自己的。', effects: [['cross', 'xueling_kou']] } },
      { text: '再待一陣。', out: {} },
    ],
  },

  {
    id: 'beiyuan_arrive',
    trigger: 'arrive',
    nodes: ['xueling_kou'],
    once: true,
    title: '北原',
    text: '山口下壘著一堆石頭，比人還高。石頭縫裡插著木杆，杆上繫滿了布條，紅的、藍的、白的，全褪成了一個顏色，在風裡嘩嘩地響。\n\n石堆那頭，是北原：雪一直鋪到天邊，天和地一樣白。遠處有一座黑沉沉的山，山腳下冒著幾縷煙——有人住。\n\n叮——檢測到新地圖：北原。\n\n叮——本系統……覺得冷。這很奇怪：本系統不應該覺得冷。',
    choices: [{ text: '往有煙的地方走。', out: { effects: [['sysexp', 10]] } }],
  },

  {
    id: 'nanling_arrive',
    trigger: 'arrive',
    nodes: ['ling_pass'],
    once: true,
    title: '南嶺',
    text: '山從這裡開始變了樣。\n\n東荒的山是一整片連著的；南嶺的山卻是一根一根的，像筍，像指頭，從底下的林子裡直直拔起來，頂上披著綠，腰上纏著霧。林子密得看不見地，只聽得見水聲，和一些說不出名字的鳥叫。\n\n山腰上有幾縷炊煙，順著山路下去，大概有人家。\n\n叮——檢測到新地圖：南嶺。本系統的推演，在這裡只剩一半。宿主小心。',
    choices: [{ text: '往下走。', out: { effects: [['sysexp', 10]] } }],
  },
];
