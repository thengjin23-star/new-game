// 無盡海・望潮一帶 (2.0「出海」, docs/第三章規劃.md): the ways there and back — down the 大江 with the old
// ferryman to its mouth (江口), from either bank, for 築基 and up (his rule), whenever you like; and, once the
// night of the blood moon is past and the river open again, 上官家's 樓船 from 臨江碼頭 to 望潮港 (world/atlas.js
// CROSSINGS, seaRoute). And what you first see of the sea.
import { flag, night, variant, favor, has } from '../helpers.js';
import { ago, dayAt } from '../../core/calendar.js';
import { power } from '../../core/cultivation.js';
import { seaRoute } from '../../world/searoute.js';
import { atSea } from '../../world/page.js';
import { nightYear } from '../../world/night.js';
import { weatherAt } from '../../world/weather.js';
import { seaShuns } from '../../world/factions.js';
import { rideFx, rideText, ASK, DOWN, TILT, CLOTH, clothFx } from './ferryman.js';
import { hasClue } from '../../world/ferryman.js';
import { lookAgain } from './dao.js';

const LD = ['linjiang_docks'];
const JK = ['jiangkou'];
const WC = ['wangchao'];
const WP = ['wangchao_port'];

/** What the 樓船 costs (上官家 keeps no favourites — but she keeps her accounts: one she thinks well of goes free). */
export const SHIP_FARE = 120;
export const shipFree = (s) => favor(s, 'shangguan_jin') >= 40 || flag(s, 'sg_boat_owed');

/** Paying for the 樓船, or going as her guest (only while it sails: seaRoute). */
const shipChoices = (way, go) => [
  {
    text: `付船錢上船（${SHIP_FARE} 靈石）。`,
    show: (s) => seaRoute(s) && !shipFree(s),
    need: (s) => (s.player.ls >= SHIP_FARE ? null : `靈石不足（需 ${SHIP_FARE}）`),
    out: { text: go, effects: [['ls', -SHIP_FARE], ['cross', way]] },
  },
  {
    text: '上船（上官當家交代過，你的船錢免了）。',
    show: (s) => seaRoute(s) && shipFree(s),
    out: { text: go, effects: [['cross', way]] },
  },
  { text: '改天吧。', show: (s) => seaRoute(s), out: {} },
];

const WAYS = [
  // ── 臨江碼頭 (中州): once the river is open again, 上官家's 樓船 go out to sea ──
  {
    id: 'ld_seaship',
    trigger: 'explore',
    poi: 'ld_wharf',
    nodes: LD,
    priority: 10,
    cond: (s) => seaRoute(s),
    title: '碼頭',
    text: (s) =>
      [
        variant(s, [
          '碼頭上的桅杆像一片林子。上官家的樓船泊在最外頭，船頭那隻鷁鳥比別的船都高。跳板上掛著一塊新漆的木牌：「往望潮城，三日。」',
          '上官家的樓船正在上貨：一箱一箱的米、布、鐵器，一路搬進船艙。管事站在跳板上吆喝：「往海上的，申時開船！」',
        ]),
        flag(s, 'ld_seaship_seen') ? '' : `腳夫們說，${s.day < dayAt(14, 1) ? '江上的戒嚴解了，上官家的樓船改走海路' : '上官家的樓船走的是海路'}：順江而下，出了江口，就是無盡海。「海上有一座城，叫望潮。那邊的人，不問來歷。」`,
      ].filter(Boolean).join('\n\n'),
    choices: [
      ...shipChoices('linjiang_docks', '你上了樓船。船帆一張，臨江城的城牆一點一點遠了。樓船順著江水往下走，走了三天，江面寬得看不見岸；第三天早上，船底下的水，從黃變成了青。\n\n望潮港到了。'),
      { text: '看了一會兒。', out: { effects: [['flag', 'ld_seaship_seen'], ['mind', 1]] } },
    ],
  },

  // ── 江口: off the old ferryman's boat ──
  {
    id: 'jk_arrive',
    trigger: 'arrive',
    nodes: JK,
    once: true,
    title: '江口',
    text: [
      '船走了一天一夜，江面一路變寬，寬到兩岸都看不見了，只剩下霧。',
      '天亮的時候，霧散了。船底下的水，一半是黃的，一半是青的：黃的是江，青的是海。兩種水在你眼前分成一條線，好一陣子才混在一起。',
      '老船夫把船靠上蘆葦邊的一道短棧橋，把旱煙在船舷上磕了磕：「到了。江到這裡，就到頭了。」',
      '他看著那一道線，又說：「江到頭了，水可沒到頭。」',
      '叮——無盡海。',
    ].join('\n\n'),
    choices: [
      {
        text: '上岸。',
        out: {
          text: '東邊的海灘上，一排房子架在木樁上；再往東，看得見一道城牆，城牆後頭，就是海。\n\n老船夫在船頭點起旱煙：「要回去，來這裡找我。」',
          effects: [['flag', 'wuhai_crossed'], (x) => { x.vars.wh_first ??= x.day; }, ['discover', 'baisha'], ['discover', 'wangchao'], ['sysexp', 15], ['log', '順江而下，到了江口：大江出海的地方']],
        },
      },
    ],
  },
  {
    id: 'jk_ferry',
    trigger: 'explore',
    poi: 'jk_pier',
    nodes: JK,
    priority: 10,
    title: '渡口',
    text: (s) =>
      s.player.realm < 2
        ? '老船夫坐在船頭抽旱煙，看了你一眼：「往上游走？逆水，慢。」他頓了頓，「往回走的，江裡的東西不吃。上來吧。」'
        : variant(s, [
            '老船夫坐在船頭抽旱煙：「回去？逆水，要走得久一點。」',
            '老船夫正在棧橋上補漁網，看見你，把網一捲：「往上游？」',
            '老船夫在船艙裡打盹。你剛走上棧橋，船艙裡就傳出一句：「上船。」\n\n你前天才在白鶴渡看見他，上個月在鶴歸渡也看見他。他到底有幾條船？',
          ]),
    choices: [
      {
        text: '上船，回東荒（白鶴渡）。',
        out: {
          text: rideText((s) => (night(s) ? '船離了岸。夜裡的江面黑得像墨，海上的燈火一點一點地沉到了身後。' : '船離了岸，逆著江水往上走。江面一點一點變窄，霧一點一點合上來；霧散開的時候，是白鶴渡的老柳樹。')),
          effects: rideFx([['cross', 'jiangkou']]),
        },
      },
      {
        text: '上船，到中州（鶴歸渡）。',
        out: {
          text: rideText('船離了岸，逆著江水往上走。走了一天多，霧散開的時候，是鶴歸渡的那塊碑。'),
          effects: rideFx([['cross', 'jiangkou_zz']]),
        },
      },
      // (2.2) who he is (content/events/ferryman.js)
      ASK,
      // (2.3) down into 歸墟 (content/events/xu.js)
      DOWN,
      TILT,
      // (3.1) from 元嬰 on: his pole (events/dao.js)
      lookAgain('boat'),
      { text: '再待一陣。', out: {} },
    ],
  },

  // ── 望潮城: the first time in at its gate ──
  {
    id: 'wh_arrive',
    trigger: 'arrive',
    nodes: WC,
    once: true,
    title: '望潮城',
    text: [
      '城牆是拿珊瑚石砌的，一塊一塊白裡透紅，牆縫裡長著海草。城門口沒有守門的兵，只有一塊木牌，牌上四個字：不問來歷。',
      '城裡的街上什麼人都有：赤腳的漁民、戴斗笠的散修、穿綢衫的商人，還有幾個你看不出是人是妖。頭頂上一道劍光掠過去，街上沒有一個人抬頭。',
      '你走過一家酒肆，裡頭有人在說：「中州那邊的天，前些年紅過一回。」另一個人說：「中州的事，在這裡不算數。」',
      '叮——偵測到命簿訊號微弱。本系統建議宿主：多待一會兒。',
    ].join('\n\n'),
    choices: [{ text: '走進城裡。', out: { effects: [['flag', 'wuhai_crossed'], (x) => { x.vars.wh_first ??= x.day; }, ['discover', 'wangchao_port'], ['sysexp', 15], ['log', '到了望潮城：海邊不問來歷的城']] } }],
  },

  // ── 望潮港: 上官家's 樓船 back up the river to 臨江碼頭 ──
  {
    id: 'wp_ship',
    trigger: 'explore',
    poi: 'wp_pier',
    nodes: WP,
    priority: 10,
    title: '樓船',
    text: (s) =>
      seaRoute(s)
        ? variant(s, [
            '上官家的樓船泊在棧橋旁，夥計們正往船上搬鹽和魚乾。管事看見你：「回臨江？三天。」',
            '樓船剛靠岸，船上下來一群中州的商人，個個臉色發白，扶著欄杆吐。管事笑了：「頭一回出海都這樣。回臨江的，明早開船。」',
          ])
        : '最東邊的棧橋空著，只有幾條漁船。漁民說，中州那邊的樓船，是不到海上來的：「江上戒嚴，船都封在臨江了。」',
    choices: [
      ...shipChoices('wangchao_port', '你上了樓船。船帆一張，望潮城的城牆一點一點遠了。船進了江口，逆著江水往上走。三天以後，是臨江城的碼頭。'),
      { text: '看了一會兒海。', show: (s) => !seaRoute(s), out: { effects: [['mind', 1]] } },
    ],
  },
  {
    id: 'wp_arrive',
    trigger: 'arrive',
    nodes: WP,
    once: true,
    title: '望潮港',
    text: '港口裡的船擠得滿滿的，桅杆比岸上的樹還多。三條棧橋伸進海裡，最東邊那一條泊著一艘大船，船頭雕著一隻鷁鳥。\n\n退潮了。港外的海水一點一點往後退，退出一條濕漉漉的沙路，一直通到海裡，通到遠處一座小島上。',
    choices: [{ text: '看了一會兒。', out: { effects: [['discover', 'jiaotan'], ['discover', 'guyu'], ['sysexp', 8]] } }],
  },
];

// ── (2.0) 蜃樓島: the 蜃 under the sand, whose breath is the mirage (a story's fight, as strong as the one who comes) ──

const SL = ['shenlou'];
const SHEN = { kind: 'power', diff: (s) => Math.max(560, Math.round(power(s) * 1.05)) };
/** Thrown off the isle into the sea, south of it: in the water (world/explore.js swims you from there). */
const intoTheSea = (x) => {
  Object.assign(x.world, { x: 4500, y: 4260, fly: null, swim: { t: 0 }, region: null, moved: true });
  x.vars.swam = true;
};

const SHEN_EVENTS = [
  {
    id: 'sl_shen',
    trigger: 'explore',
    poi: 'sl_ruins',
    nodes: SL,
    priority: 10,
    cond: (s) => !flag(s, 'shen_beaten'),
    title: '蜃樓島',
    text: (s) =>
      flag(s, 'shen_seen')
        ? '白沙上的斷牆，又變成了樓閣：雕花的窗，朱紅的欄杆，樓上有人影走來走去。你一走近，樓閣就散成了白氣。\n\n白沙底下，那座小山又拱了起來。'
        : [
            '從遠處看，島上有樓閣：三層、五層，雕花的窗，朱紅的欄杆，樓上有人影走來走去，還有人在笑。',
            '你落到島上，樓閣一下子散成了白氣。白沙上只有幾堵斷牆，牆上的花紋，繞到後面就變了樣子。',
            '腳底下的沙動了。白沙一點一點拱起來，拱成一座小山；小山從中間裂開——是一隻比房子還大的蛤，殼裡探出一顆蛟頭，兩隻眼睛像兩盞燈。',
            '牠吐出一口白氣。白氣裡，又有了樓閣。',
          ].join('\n\n'),
    choices: [
      {
        text: '動手。',
        check: SHEN,
        fight: { foes: [['shen', 1]], close: true },
        ok: {
          text: '蜃的殼慢慢合上，再也沒有張開。白氣散了，島上的樓閣都不見了，只剩下幾堵斷牆和一片白沙。\n\n殼縫裡，滾出來一顆珠子，白裡透著一層霧。',
          effects: [['flag', 'shen_beaten'], (x) => { if (!x.player.items.shen_pearl) x.player.items.shen_pearl = 1; }, ['sysexp', 40], ['log', '在蜃樓島，打倒了吐出海市蜃樓的蜃']],
        },
        fail: {
          text: '一道水柱從蛤殼裡噴出來，正打在你胸口。你從島上飛了出去，撲通一聲，掉進了海裡。',
          effects: [['flag', 'shen_seen'], ['wound', 0.2], intoTheSea],
        },
      },
      { text: '先不碰牠。', out: { text: '你退開了幾步。那座小山慢慢沉回了沙裡，樓閣又浮了起來。', effects: [['flag', 'shen_seen']] } },
    ],
  },
];

// ── (2.0) the people of the sea, and the first stroke on your page ──

const DT = ['dengta'];
const JR = ['jiaoren'];
/** (2.1) How much 阿漣 must think of you to teach you 踏浪. */
export const TALANG_FAVOR = 35;
const SEA_NODES = ['jiangkou', 'baisha', 'yantian', 'wangchao', 'wangchao_port', 'wh_sea', 'longwang', 'chenchuan', 'dengta', 'guyu', 'jiaotan', 'jiaoren', 'shenlou', 'wh_wilds'];

/** Ink on you (the first stroke written, 墨滿 that night, the finger taken): those who can see such things see it. */
const inked = (s) => flag(s, 'page_first') || flag(s, 'night_ink_full') || flag(s, 'finger_taken');

/**
 * (2.0) The pages torn out on the night of the blood moon fell into the 大江 and came down it to the sea; the
 * fishermen at its mouth pull them up. What each still says (the rest washed out by the river's water).
 */
const TORN = [
  ['wang_er', '王二一家', '「平安終老。臨終前，一直望著門口。」——「平安終老」四個字底下，紙被撕開了。'],
  ['sun_zg', '孫掌櫃', '「回春堂會在血月那年關門。」——這一行寫得很穩。底下，什麼也沒有了。'],
  ['song_he', '松鶴道人', '「這一筆被人改過。墨跡還是濕的。」——濕的那一筆，被撕掉了一半。'],
  ['hu_sanniang', '胡三娘', '「再修行一百年，渡雷劫。」——「一百年」只剩下一個「一」字。'],
  ['shen_qingge', '沈家', '「沈家敗落之後……」——後面的字，被江水泡爛了。'],
  ['zhao_hu', '趙虎', '「橫死街頭，……」——後半句被撕掉了。'],
  ['qian_banxian', '錢半仙', '「他說的書，有一半是真的。」——另一半，在撕下來的那一截上。'],
  ['su_qingyao', '蘇清瑤', '兩段字跡疊在一起。舊的那一段寫著：「天元三千零二十二年七月十五，歿。」新的那一段，才寫了一半。'],
  ['lin_chen', '林塵', '「與葉孤寒三戰……」——後面的字，被血洇開了。'],
];
/** The torn pages there are to pull up: those who did not come through the night (their page torn out, not finished). */
export const tornPages = (s) => TORN.filter(([id]) => s.npcs[id] && !s.npcs[id].alive && s.npcs[id].nightTorn);

export const PEOPLE_EVENTS = [
  // ── 燈叟, at the lighthouse ──
  {
    id: 'dengsou_talk',
    trigger: 'visit',
    npc: 'deng_sou',
    nodes: DT,
    title: '燈叟',
    text: (s) =>
      flag(s, 'dengsou_met')
        ? variant(s, [
            '燈叟坐在燈塔門口的石頭上，看著海。「來了。」',
            '燈叟在塔頂擦燈罩，擦得很慢。看見你，他從窗口探出頭：「上來坐。」',
            '燈叟在小屋前曬魚乾，一條一條擺得很整齊。「吃一條？鹹的。」',
          ])
        : '燈塔底下的石頭上坐著一個老人，頭髮全白了，鬍子也是白的，被海風吹得往一邊倒。他手裡拿著一塊布，在擦一只燈罩。\n\n他抬頭看了你一眼，又低頭擦燈罩：「新來的。」不是問句。',
    choices: [
      {
        text: '「老人家怎麼稱呼？」',
        show: (s) => !flag(s, 'dengsou_met'),
        out: {
          text: '他擦燈罩的手停了一下，想了很久。\n\n「忘了。」他說，「海上的人都叫我燈叟。你也這麼叫吧。」\n\n「怎麼會忘了？」\n\n「在海上待久了，就會忘。」他把燈罩舉起來，對著太陽看了看，「不是壞事。」',
          effects: [['meet', 'deng_sou'], ['flag', 'dengsou_met'], ['favor', 'deng_sou', 5], ['sysexp', 10], ['log', '在燈塔底下認識了不記得自己名字的燈叟']],
        },
      },
      {
        text: '「你在海上多久了？」',
        show: (s) => flag(s, 'dengsou_met') && !flag(s, 'dengsou_years'),
        out: {
          text: (s) => `「${ago(s, 300)}年。」他說，「這座燈塔是我來的那一年蓋的。燈也是那一年點的，沒滅過。」\n\n「${ago(s, 300)}年前，海上沒有燈。船在夜裡找不到岸，一條一條往沉船灣漂。」他往西邊的海灣努了努嘴，「現在少了。」`,
          effects: [['flag', 'dengsou_years'], ['favor', 'deng_sou', 3], ['discover', 'chenchuan']],
        },
      },
      // with the ink on you, he sees it
      {
        text: '（他一直在看你的手。）「怎麼了？」',
        show: (s) => flag(s, 'dengsou_met') && inked(s) && !flag(s, 'dengsou_ink'),
        out: {
          text: (s) =>
            `他拉過你的手，翻過來，看了看你的手心${flag(s, 'finger_taken') ? '，又看了看你的手腕' : ''}。\n\n「有人在寫你了。」他說。\n\n「寫我？」\n\n「天上那本書。」他把你的手放下，「它寫一個人，不是一下子寫完的。一筆一筆來。每一筆都是一樁好事：一部功法、一門親事、一場大比、一座秘境。你照著走，那一筆就乾了；你不照著走，它就再寫一筆別的。」\n\n他看著海：「在海上，它寫不住。墨一沾水就洇開了。」`,
          effects: [['flag', 'dengsou_ink'], ['favor', 'deng_sou', 5], ['insight', 2], ['sysexp', 15], ['log', '燈叟說：有人在寫你了。在海上，它寫不住']],
        },
      },
      // his own story, for one he has come to trust
      {
        text: '「你也被寫過？」',
        show: (s) => flag(s, 'dengsou_ink') && favor(s, 'deng_sou') >= 15 && !flag(s, 'dengsou_story'),
        out: {
          text: (s) => `燈叟很久沒有說話。燈塔上的燈轉過來，照了一下海，又轉過去。\n\n「${ago(s, 300)}年前，我是一個氣運之子。」他說，「你知道那是什麼。退婚，三年之約，宗門大比，我一樁一樁都走過。每一樁都有人在我耳朵裡說話：一個蒼老的聲音，住在我手上那枚戒指裡。它說，往這邊走。我就往這邊走。」\n\n「寫到秘境奪寶那一筆，我站在秘境門口。那個聲音說：進去，裡頭的東西是你的。」\n\n「我沒有進去。」他說，「我轉身往海邊走，走了三個月。走到海邊，我把戒指扔進了海裡。」\n\n「後來呢？」\n\n「後來，那個聲音就沒了。」他笑了一下，「又過了一百年，我連自己叫什麼都忘了。」\n\n他看著你：「天上那本書寫的，都是好東西。所以才難。」`,
          effects: [['flag', 'dengsou_story'], ['favor', 'deng_sou', 8], ['insight', 3], ['mind', 5], ['sysexp', 25], ['log', '燈叟說了他的事：三百年前，他是一個氣運之子，在秘境門口轉身走了']],
        },
      },
      // (2.1) for one about to form 元嬰: his 丹方 for 結嬰丹 (content/crafts.js) — the sea's 海芙蓉, a 鮫人's tear, the
      // horn of the 夔 out where the storms are
      {
        text: '「結嬰的時候，有什麼法子嗎？」',
        show: (s) => flag(s, 'dengsou_met') && s.player.realm >= 3 && !flag(s, 'recipe_jieying'),
        out: {
          text: (s) => `燈叟從燈座底下摸出一張發黃的紙，攤開來，紙上是一張丹方。\n\n「${ago(s, 300)}年前，我也到過那道關前。」他說，「海芙蓉三株，鮫人的眼淚一顆——那個孩子肯給你的話。主藥是夔的角。」\n\n「夔？」\n\n「一隻腳的雷獸，住在外海颶風的眼裡。打雷的時候，像有人在天上擂鼓。」他把丹方塞給你，「我那時候沒有去。你去不去，自己想。」`,
          effects: [['flag', 'recipe_jieying'], ['favor', 'deng_sou', 3], ['sysexp', 15], ['log', '燈叟給了你結嬰丹的丹方：海芙蓉、鮫珠、夔角']],
        },
      },
      // (2.2) the name found at 海市 (content/events/guixu_places.js): what he does with it
      {
        text: '「我在海市，找到了一個名字。」',
        show: (s) => flag(s, 'dengsou_met') && has(s, 'dengsou_name') && !flag(s, 'dengsou_name_done'),
        out: { goto: 'dengsou_name' },
      },
      {
        text: '陪他看一會兒燈。',
        show: (s) => flag(s, 'dengsou_met'),
        out: {
          text: (s) =>
            variant(s, [
              '你們坐在燈塔底下，看著燈光一下一下掃過海面。他不說話，你也不說話。',
              '他教你怎麼看海上的天：雲往東跑，明天有風；海鳥往岸上飛，夜裡有雨。「天上的事，」他說，「比書上的準。」',
              '天黑了。燈光掃出去，照見遠處一條漁船。漁船上的人朝燈塔揮了揮手。燈叟也揮了揮手。',
            ]),
          effects: [['favor', 'deng_sou', 2], ['mind', 2]],
        },
      },
      { text: '告辭。', out: {} },
    ],
  },

  // ── 潮娘, at 望潮樓 ──
  {
    id: 'chaoniang_talk',
    trigger: 'visit',
    npc: 'chao_niang',
    nodes: WC,
    title: '潮娘',
    text: (s) =>
      flag(s, 'chaoniang_met')
        ? variant(s, [
            '潮娘站在望潮樓下，看著南邊的海。「今天的潮，比昨天高三寸。」',
            '潮娘在樓下跟幾個船家說話，說完了，船家各自走了。她轉過來：「有事？」',
          ])
        : '望潮樓下站著一個中年女人，一身灰布衣裳，袖子挽到手肘，正跟幾個船家說話。船家們聽得很仔細，聽完了，各自點點頭走了。\n\n她轉過來看你：「新來的？」',
    choices: [
      {
        text: '「我是……」',
        show: (s) => !flag(s, 'chaoniang_met'),
        out: {
          text: '「不用說。」她抬手打斷你，「在望潮城，不問名字，不問來歷。你從哪裡來、叫什麼、殺過誰、欠過誰，這裡都不算數。」\n\n「這裡的規矩只有兩條：海上的事，上了岸就不算數；上了岸的事，上了岸再說。」\n\n她指了指樓旁的會館：「找活幹，去散修會館。」又指了指港外：「退潮的時候，有路去孤嶼，島上住的都是散修。」最後，她往東邊的岬角看了一眼：「海上的事，問燈塔底下那個老頭。他比我知道得多。」',
          effects: [['meet', 'chao_niang'], ['flag', 'chaoniang_met'], ['favor', 'chao_niang', 5], ['discover', 'guyu'], ['discover', 'dengta'], ['discover', 'jiaotan'], ['sysexp', 10], ['log', '在望潮樓下見了城主潮娘：不問名字，不問來歷']],
        },
      },
      {
        text: '「城主為什麼叫潮娘？」',
        show: (s) => flag(s, 'chaoniang_met') && favor(s, 'chao_niang') >= 10 && !flag(s, 'chaoniang_name'),
        out: {
          text: (s) => `「我不姓潮。」她說，「我每天早上看潮，大家叫久了，就這麼叫了。」\n\n「那你原本姓什麼？」\n\n她笑了一下：「我記得。可是我不說。」\n\n她看著海：「${ago(s, 40)}年前，有一行字寫在我頭上，說我會嫁進中州的一個世家，生三個兒子，活到八十。我不想。我上了一條船，到了這裡。」\n\n「那一行字，在海上待了${ago(s, 40)}年，淡了。」她說，「我原本叫什麼，就讓它跟那一行字一起淡了吧。」`,
          effects: [['flag', 'chaoniang_name'], ['favor', 'chao_niang', 8], ['mind', 3], ['sysexp', 15]],
        },
      },
      {
        text: '「我手心這一點墨……」',
        show: (s) => flag(s, 'chaoniang_met') && flag(s, 'page_first') && !flag(s, 'chaoniang_ink'),
        out: {
          text: '她看了一眼，臉上沒有什麼表情。\n\n「在海上待一陣，」她說，「會淡的。」\n\n「多久？」\n\n「看你。」她轉身回樓上去了，走到樓梯口，又說：「也看它。」',
          effects: [['flag', 'chaoniang_ink'], ['favor', 'chao_niang', 3]],
        },
      },
      {
        // (2.2) 欽天監's letter came (content/events/seanight.js): you can tell her before the night
        text: '「七月十五，欽天監要來。」',
        show: (s) => flag(s, 'chaoniang_met') && flag(s, 'sn_letter') && !flag(s, 'sea_night_done') && !flag(s, 'sn_told'),
        out: {
          text: '「我知道。」她說，「港口外頭泊了三條沒掛旗的船，半個月了。」\n\n她看著海：「三千年了，總有人想把我們寫回去。」\n\n「那一夜，城東那一角，我守。」',
          effects: [['flag', 'sn_told'], ['favor', 'chao_niang', 3], ['log', '告訴潮娘：七月十五，欽天監要來']],
        },
      },
      {
        // (2.2) and after it
        text: '「那一夜……」',
        show: (s) => flag(s, 'chaoniang_met') && flag(s, 'sea_night_done') && !flag(s, 'sn_talked'),
        out: {
          text: (s) => {
            const n = s.vars.seaNight || {};
            if (n.took === 'city') {
              return n.ring === 'broken'
                ? '她給你倒了一碗酒。\n\n「那一角，」她說，「我記著。」'
                : '「圈合上了。」她說，「一年以後，海會把它洗掉。」\n\n她看著海：「海比他們有耐心。」';
            }
            if (n.took === 'court') return '她看了你很久。\n\n「上了岸的事，上了岸再說。」她說，「可是那一夜的事，城裡的人都記著。」';
            return '「那一夜你在哪裡，」她說，「我不問。」\n\n她看著海：「在望潮城，不問。」';
          },
          effects: (x) => [['flag', 'sn_talked'], ...(x.vars.seaNight?.took === 'court' ? [] : [['favor', 'chao_niang', 2]])],
        },
      },
      {
        text: '陪她看一會兒潮。',
        show: (s) => flag(s, 'chaoniang_met'),
        out: {
          text: (s) =>
            variant(s, [
              '潮水一寸一寸地漲上來，漫過港外的沙路。她說：「看見沒有？路是有的，只是有時候在水底下。」',
              '她跟你說望潮城的事：哪條船是誰的、哪家客棧不能住、哪個散修欠了誰一條命。「這些事，上了岸再說。」',
            ]),
          effects: [['favor', 'chao_niang', 2], ['mind', 2]],
        },
      },
      { text: '告辭。', out: {} },
    ],
  },

  // ── (2.2) the city will not forgive you (content/events/seanight.js): she turns away ──
  {
    id: 'chaoniang_cold',
    trigger: 'visit',
    npc: 'chao_niang',
    nodes: WC,
    priority: 5,
    cond: (s) => flag(s, 'chaoniang_met') && seaShuns(s),
    title: '潮娘',
    text: '潮娘看見你，轉過身去，接著看她的潮。',
    choices: [{ text: '走。', out: {} }],
  },

  // ── 阿漣, on the reef by night ──
  {
    id: 'alian_talk',
    trigger: 'visit',
    npc: 'a_lian',
    nodes: JR,
    title: '鮫人',
    text: (s) =>
      !night(s)
        ? '礁石上沒有人，只有濕漉漉的海藻。海面上，一圈漣漪慢慢散開。\n\n她只在夜裡上來。'
        : !flag(s, 'alian_seen')
        ? '礁石上坐著一個人，背對著你，在唱歌。歌聲不像人的，像風從很深的地方吹上來。月光照在她背上，背上一片一片，亮得像魚鱗。\n\n你走近一步，腳下的海藻一滑，啪的一聲。\n\n歌聲停了。她回頭看了你一眼——眼睛是青色的——撲通一聲，鑽進了海裡。'
        : !flag(s, 'alian_met')
          ? '她坐在礁石上，沒有唱歌，在看你。你往前一步，她往後一縮；你停下來，她也停下來。\n\n過了很久，她開口了，聲音很輕：「你身上……沒有字。」'
          : variant(s, [
              '阿漣坐在礁石上，尾巴泡在水裡，一下一下地拍著。「你來了。」',
              '阿漣在唱歌。看見你，她沒有停，只是朝你點了點頭。',
            ]),
    choices: [
      { text: '站在那裡，等。', show: (s) => night(s) && !flag(s, 'alian_seen'), out: { text: '海面上的漣漪一圈一圈散開，散完了，什麼也沒有。\n\n可是你覺得，水底下有一雙青色的眼睛，還在看你。', effects: [['flag', 'alian_seen'], ['sysexp', 8], ['log', '鮫人礁的礁石上，有個人在月光下唱歌']] } },
      {
        text: '「字？」',
        show: (s) => night(s) && flag(s, 'alian_seen') && !flag(s, 'alian_met'),
        out: {
          text: (s) =>
            `「你們岸上的人，身上都有字。」她說，「一行一行的，從頭頂一直纏到腳底，像魚網。我們看得見。」\n\n「你身上沒有。」她歪著頭看你，${inked(s) ? '「只有手心上一點點。」她伸出一根手指，隔著很遠，指了指你的手，「那一點，會淡的。在海裡泡一泡。」' : '「跟我們一樣。」'}\n\n「我叫阿漣。」她說，「我們生在海裡的，命簿上都沒有。天上那本書，寫不到海裡來。」`,
          effects: [['meet', 'a_lian'], ['flag', 'alian_met'], ['favor', 'a_lian', 8], ['sysexp', 20], ['log', '鮫人阿漣說：生在海裡的，命簿上都沒有']],
        },
      },
      {
        text: '聽她唱完一支歌。',
        show: (s) => night(s) && flag(s, 'alian_met'),
        out: {
          before: true,
          text: (s) =>
            favor(s, 'a_lian') >= 20 && !flag(s, 'alian_pearl')
              ? '她唱完了，伸手在臉上抹了一下，攤開手——手心裡有一顆珠子，青青的，自己會發光。\n\n「給你。」她說，「我們哭的時候，眼淚會變成這個。」\n\n「你哭了？」\n\n「沒有。」她把頭轉過去，「歌太長了。」'
              : variant(s, [
                  '她唱的是海上的事：哪裡的水暖，哪裡的水冷，哪一年有一條大魚從東邊游過來，游了三天三夜才游過去。',
                  '你聽不懂她唱的是什麼，可是聽著聽著，就覺得心裡很靜。',
                ]),
          effects: (s) => (favor(s, 'a_lian') >= 20 && !flag(s, 'alian_pearl') ? [['flag', 'alian_pearl'], ['item', 'jiaozhu', 1], ['favor', 'a_lian', 3], ['mind', 3], ['log', '阿漣給了你一顆鮫珠']] : [['favor', 'a_lian', 4], ['mind', 3]]),
        },
      },
      // (2.1) 踏浪: how the sea's own go over it — taught to one she trusts (docs/2.1命中注定做法.md 四)
      {
        text: '「你們在海上，是怎麼走的？」',
        show: (s) => night(s) && flag(s, 'alian_met') && favor(s, 'a_lian') >= TALANG_FAVOR && !flag(s, 'talang_learned'),
        out: {
          text: (s) =>
            s.player.realm < 3
              ? '「走？」她笑了，尾巴在水裡一拍，「浪頭會托人的。你踩上去試試。」\n\n你踩上去，撲通一聲，整個人沉了下去。她把你撈上來，歪著頭看了你半天：「你身上的靈力太薄了，托不住。等你身上的靈力厚一點，再來。」'
              : '「走？」她笑了，尾巴在水裡一拍，「浪頭會托人的。你踩上去試試。」\n\n你踩上去，撲通一聲，沉了下去。她把你撈上來：「不是踩，是聽。浪頭往上湧的時候，你往上；它退的時候，你也退。你們岸上的人，就是太想站穩了。」\n\n那一夜，你在礁石邊的浪頭上摔了幾十次。天快亮的時候，你在水面上走了三步。\n\n「好了。」阿漣說，「剩下的，海會教你。」\n\n（學會了神通「踏浪」：在海邊或海裡，從「術」裡用。每一息都耗靈力，靈力用完就會掉進海裡。）',
          effects: (s) => (s.player.realm < 3 ? [['favor', 'a_lian', 1]] : [['flag', 'talang_learned'], ['favor', 'a_lian', 3], ['sysexp', 30], ['log', '鮫人阿漣教你在浪頭上走：踏浪']]),
        },
      },
      { text: '告辭。', out: {} },
    ],
  },

  // ── 江口: what the fishermen pull up out of the river ──
  {
    id: 'jk_paper',
    trigger: 'explore',
    poi: 'jk_nets',
    nodes: JK,
    priority: 10,
    cond: (s) => flag(s, 'blood_night_done') && !flag(s, 'jk_paper_seen'),
    title: '江上漂下來的紙',
    text: (s) => {
      const pages = tornPages(s);
      if (!pages.length) return `漁網收上來，網底下粘著幾張濕透的紙。紙上的字都被江水洇開了，一個也認不出來。\n\n「這幾年，江上漂下來的紙特別多。」收網的漁民說，「${nightYear(s)}七月以後，一下子多了好幾張。可是你看，都是白的。」\n\n他把紙一張一張揭下來，扔回水裡：「上頭的人，都還好好的吧。」`;
      return [
        '漁網收上來，網底下粘著幾張濕透的紙。漁民一張一張揭下來，鋪在灘上曬。',
        `「${nightYear(s)}七月十五以後，江上漂下來好多這種紙。」他說，「紙上的字，大半被江水洇開了。你看看，有你認得的沒有？」`,
        ...pages.map(([, name, line]) => `${name}：${line}`),
        '你蹲在灘上看了很久。',
      ].join('\n\n');
    },
    choices: [
      {
        text: '把這幾張紙收起來。',
        show: (s) => tornPages(s).length > 0,
        out: { text: '你把紙一張一張疊好，收進懷裡。紙是濕的，貼著胸口，冰冰涼涼。', effects: [['flag', 'jk_paper_seen'], ['flag', 'torn_pages_kept'], ['mind', -3], ['sysexp', 15], ['log', '在江口收起了血月那一夜被撕掉的幾頁']] },
      },
      {
        text: '把紙放回江裡，讓它漂到海裡去。',
        show: (s) => tornPages(s).length > 0,
        out: { text: '你把紙一張一張放回水裡。紙一沾水，字就一個一個淡了；漂到江水和海水分開的那一道線上，就看不見了。\n\n漁民在旁邊看著，沒有說話。', effects: [['flag', 'jk_paper_seen'], ['flag', 'torn_pages_freed'], ['mind', 3], ['sysexp', 15], ['log', '在江口把血月那一夜被撕掉的幾頁，放回了江裡']] },
      },
      { text: '看了一會兒。', show: (s) => !tornPages(s).length, out: { effects: [['flag', 'jk_paper_seen'], ['mind', 2], ['sysexp', 5]] } },
    ],
  },

  // ── the first stroke on your page (world/page.js): wherever you are ashore, off the sea, when its day comes ──
  {
    id: 'page_first',
    trigger: 'scheduled',
    // (ashore off the sea: out on it, the ink will not hold, and it waits)
    cond: (s) => !flag(s, 'page_first') && !atSea(s),
    title: '你那一頁',
    text: (s) =>
      [
        '夜裡，你做了一個夢。',
        '天上那本書又攤開了，就是血月那一夜的那一本。書頁一頁一頁地翻過去，翻到最後，是空白的一頁。',
        '一隻手伸過來。只有四根指頭。',
        '它在那一頁的最上面，寫了一筆。',
        '你醒過來的時候，手心裡有一點墨，黑裡透紅。你拿水洗，洗不掉。',
        s.sys.lv >= 5
          ? '叮——偵測到命簿異動：與宿主有關。\n\n命簿殘影：宿主那一頁，有字了。——只有一筆：一個名字的第一筆，寫到一半，墨就洇開了。'
          : '叮——偵測到異常。本系統……看不清。',
        flag(s, 'wuhai_crossed') ? '你想起燈塔底下那個老人說過的話：在海上，墨寫不住。' : '',
      ].filter(Boolean).join('\n\n'),
    choices: [{ text: '看著手心。', out: { effects: [['flag', 'page_first'], (x) => { x.vars.page_first = x.day; }, ['sysexp', 20], ['log', '命簿上，你那一頁有了第一筆']] } }],
  },

  // ── 2.0's last scene: a night on the sea, after the first stroke ──
  {
    id: 'sea_sleep',
    trigger: 'scheduled',
    nodes: SEA_NODES,
    cond: (s) => flag(s, 'page_first') && !flag(s, 'sea_sleep') && atSea(s) && night(s),
    title: '海上的夜',
    text: (s) =>
      [
        `夜裡，你在${NODE_NAME(s)}躺下來，抬頭看天。`,
        '天上有星，有雲，有一彎月亮。沒有那本書。',
        '海浪一下一下地拍著岸，像有人在很遠的地方，慢慢地數著什麼。',
        '你攤開手。手心那一點墨，淡了一點。',
        '你第一次睡得那麼沉。',
        '叮——命簿訊號微弱。……本系統建議宿主：多待一會兒。',
      ].join('\n\n'),
    choices: [{ text: '睡吧。', out: { effects: [['flag', 'sea_sleep'], ['mind', 6], ['sysexp', 20], ['log', '海上的夜裡，天上沒有那本書。你第一次睡得那麼沉']] } }],
  },
];

/** Where you are, as a place's name. */
const NODE_NAME = (s) => NODE_NAMES[s.player.loc] || '海邊';
const NODE_NAMES = { jiangkou: '江口的蘆葦邊', baisha: '白沙村的吊腳樓底下', yantian: '鹽田的田埂上', wangchao: '望潮城的客棧裡', wangchao_port: '港口的棧橋上', wh_sea: '棧橋的盡頭', longwang: '龍王廟的屋簷下', chenchuan: '一條破船的船艙裡', dengta: '燈塔底下', guyu: '孤嶼的沙灘上', jiaotan: '灘路邊的礁石上', jiaoren: '鮫人礁的礁石上', shenlou: '蜃樓島的白沙上', wh_wilds: '海邊的坡上' };

// ── (2.1) 散修會館: a stage where nobody asks your name and no book is read — every bout as it truly goes (the 大比 the
// 命簿 writes for you is fought on land, at 臨江城; out here its ink will not hold) ──

/** The three on its stage, one after another: [flag, name, what they are like, 戰力 against yours, stones]. */
const GUILD = [
  ['wh_guild_1', '阮七', '一個赤著膀子的漢子，人稱「浪裡白條」，一手分水刺使得又快又刁。', 1.0, 80],
  ['wh_guild_2', '獨眼的老舵手', '一個瞎了一隻眼的老人，在外海掌了四十年的舵。他的刀很慢，可是每一刀，都在你最不想它在的地方。', 1.15, 150],
  ['wh_guild_3', '不說名字的女人', '一個背著長劍的女人。管事說，她來望潮城十年了，沒有人知道她叫什麼——她自己大概也忘了。', 1.3, 260],
];

const GUILD_EVENTS = [
  {
    id: 'wh_guild',
    trigger: 'explore',
    poi: 'wh_guild',
    nodes: WC,
    priority: 5,
    title: '散修會館',
    steps: {
      start: {
        text: (s) =>
          [
            '會館的牆上貼滿了告示：誰要找人護船，誰要買海獸的內丹，誰家的船在外海沒回來。底下都沒有落款。',
            '大堂的後頭搭著一座擂台。台邊掛著一塊木牌：「擂台上，不問名字，不看命簿。」',
            '管事的是個缺了一隻耳朵的老人：「在海上，打贏就是打贏，打輸就是打輸。沒有誰會替你推誰的手。」',
            flag(s, 'contest_won') ? '他看了你一眼：「臨江城的魁首？在這裡，不算數。」' : '',
            flag(s, 'wh_guild_3') ? '台上已經沒有人等你了。管事說：「明年，還會有新的人來。」' : '',
            // (2.2) one who drew 欽天監's ring round the city
            seaShuns(s) ? '管事站到擂台前頭，擋住了台階：「這裡的擂台不看命簿——也不給替欽天監畫圈的人上。」' : '',
          ].filter(Boolean).join('\n\n'),
        choices: [
          ...GUILD.map(([key, name, what, edge, ls], k) => ({
            text: `上擂台：${name}。`,
            show: (s) => !flag(s, key) && (k === 0 || flag(s, GUILD[k - 1][0])) && !seaShuns(s),
            check: { kind: 'power', diff: (s) => Math.round(power(s) * edge) },
            fight: { foes: [['swordsman', 1, { name, tier: 3, rank: '散修' }]], spar: true },
            ok: {
              text: `${what}\n\n沒有人失手。你贏得乾乾淨淨。\n\n管事把彩頭推過來，沒有多說一句話。${k === 2 ? '\n\n那個女人收了劍，看著你：「你也忘了自己叫什麼嗎？」她沒等你回答，就走了。' : ''}`,
              effects: [['flag', key], ['ls', ls], ['sysexp', 10 + 5 * k], ['rep', 'sea', k === 2 ? 10 : 5], ...(k === 2 ? [['insight', 2], ['log', '在望潮城的散修會館，一連贏了三場不看命簿的擂台']] : [])],
            },
            fail: { text: `${what}\n\n你輸了。對面的人拱了拱手：「明天再來。」\n\n在這裡，輸了就是輸了。`, effects: [['mind', -1]] },
          })),
          { text: '看完了。', out: {} },
        ],
      },
    },
  },
];

// ── (2.1) 龍王廟: the god on its altar no one can make out (2.2 will say what it is) — for one at 金丹 or past it, once,
// a drop at the corner of its mouth: 龍涎, a 靈根 a grade purer (twice in a life at most: core/effects.js root_up) ──
const LONGXIAN_TAKE = {
  text: '用瓶子接下來。',
  out: {
    text: '那一滴落進瓶子裡，叮的一聲。廟祝對著神像磕了三個頭：「龍王爺看上你了。」\n\n你把瓶子對著光看。裡面那一滴，在慢慢地轉。',
    effects: [['flag', 'lw_longxian'], ['item', 'longxian', 1], ['sysexp', 20], ['log', '龍王廟的神像流涎，你接下了一滴龍涎']],
  },
};
const LONGXIAN_LEAVE = { text: '不碰。', out: { text: '你對著神像拜了一拜，退了出去。身後，那一滴東西，慢慢縮了回去。', effects: [['flag', 'lw_longxian_left']] } };
const LONGWANG_EVENTS = [
  {
    id: 'lw_longxian',
    trigger: 'explore',
    poi: 'lw_shrine',
    nodes: ['longwang'],
    priority: 5,
    cond: (s) => s.player.realm >= 3 && !flag(s, 'lw_longxian'),
    title: '龍王廟',
    steps: {
      start: {
        text: '廟很小，香火卻很旺。神像擺在正中，身上披著紅布，看不清是什麼。\n\n你上了一炷香。抬頭的時候，看見神像的嘴角，掛著一滴東西——琥珀色的，亮晶晶的，像是剛剛才流下來。\n\n廟祝是個駝背的老漁民，看見了，手裡的香掉在地上：「龍王爺……龍王爺流涎了。三十年沒有過了。」',
        choices: [
          LONGXIAN_TAKE,
          // (2.2) what is under the cloth (content/events/ferryman.js: one of the four things that tell who the ferryman is)
          { text: '先掀開紅布，看看是什麼在流涎。', show: (s) => !hasClue(s, 'statue'), out: { effects: clothFx, next: 'cloth' } },
          LONGXIAN_LEAVE,
        ],
      },
      cloth: {
        text: (s) => `${CLOTH(s)}\n\n那一滴，還掛在它的嘴角上。`,
        choices: [LONGXIAN_TAKE, LONGXIAN_LEAVE],
      },
    },
  },
];

// ── (2.1) 夔 (docs/2.1命中注定做法.md 六): 「出入水則必風雨」— up out of the gale's eye onto 龍王廟's cape when a gale
// blows in (or a storm): walk out onto the cape then and it comes up out of the sea at you. As strong as the one who
// comes (more in a gale); beaten, another comes up with the gales a month on (its horn: 結嬰丹's, and two of those
// are all a body can take). 廟祝 knows of it. ──

/** How many days after one is beaten another comes up onto the cape (with the next gale). */
export const KUI_BACK = 30;
/** Is it blowing a gale on the cape (or storming), and has none been beaten there too lately? */
export const kuiUp = (s) => ['gale', 'storm'].includes(weatherAt(s, 'longwang')) && s.day >= (s.vars.kui_day ?? -999) + KUI_BACK;
const kuiGale = (s) => weatherAt(s, 'longwang') === 'gale';
/** As strong as the one who comes (no weaker than a 金丹's first steps), and more in a gale: 1.3× (a storm, 1.1×). */
const KUI = { kind: 'power', diff: (s) => Math.round(Math.max(600, power(s)) * (kuiGale(s) ? 1.3 : 1.1)) };
/** Thrown off the cape into the sea, east of it: in the water (world/explore.js swims you from there). */
const offTheCape = (x) => {
  Object.assign(x.world, { x: 3600, y: 2600, fly: null, swim: { t: 0 }, region: null, moved: true });
  x.vars.swam = true;
};

const KUI_EVENTS = [
  {
    id: 'lw_kui',
    trigger: 'explore',
    poi: 'lw_cliff',
    auto: true,
    nodes: ['longwang'],
    priority: 10,
    cond: kuiUp,
    title: '岬頭',
    text: (s) =>
      [
        kuiGale(s) ? '風從海上橫著刮過來，雨打在臉上像石子。岬頭底下的浪，一個比一個高。' : '天黑得像夜裡。雨下得很大，雲裡的雷一個接著一個。',
        flag(s, 'kui_beaten')
          ? '浪裡又響起了鼓聲。咚——咚——外海颶風的眼裡，不只一頭夔。'
          : flag(s, 'kui_seen')
            ? '浪裡又響起了鼓聲。咚——咚——一下，一下，像有人在海底下擂鼓。'
            : '浪裡有鼓聲。咚——咚——一下，一下，像有人在海底下擂鼓。',
        flag(s, 'kui_seen') || flag(s, 'kui_beaten')
          ? '一個浪頭打上岬頭。浪退下去的時候，那頭一條腿的獸又站在那裡了，兩隻眼睛亮得像燈。'
          : '一個浪頭打上岬頭。浪退下去的時候，岬頭上多了一樣東西：一頭蒼色的獸，像牛，只有一條腿，身上淌著海水。牠的眼睛亮得像兩盞燈。\n\n牠一吼，天上跟著打了一個雷。',
        kuiGale(s) ? '颶風裡，牠的鼓聲格外響。' : '',
      ].filter(Boolean).join('\n\n'),
    choices: [
      {
        text: '迎上去。',
        check: KUI,
        fight: { foes: [['kui', 1]] },
        ok: {
          text: (s) =>
            // (read after the win is counted: the first is 1)
            (s.vars.kui_won || 0) > 1
              ? '夔倒在岬頭上，那條腿蹬了兩下，不動了。浪打上來，又退下去。\n\n牠額頭上，也有一隻短短的角。'
              : '夔倒在岬頭上，那條腿蹬了兩下，不動了。雷聲停了，風也小了下去。\n\n你在牠額頭上摸到一隻短短的角，麻麻的，像是裡面還關著一聲雷。\n\n古書上說，夔是沒有角的。',
          effects: (s) => [
            ['flag', 'kui_beaten'],
            (x) => {
              x.vars.kui_day = x.day;
              x.vars.kui_won = (x.vars.kui_won || 0) + 1;
            },
            ['item', 'kui_horn', 1],
            ['sysexp', (s.vars.kui_won || 0) > 0 ? 20 : 50],
            ...((s.vars.kui_won || 0) > 0 ? [] : [['rumor', '颶風天，有人在龍王廟的岬頭上打倒了一頭一隻腳的雷獸。廟祝說，三十年沒有人見過牠了。'], ['log', '颶風天，在龍王廟的岬頭打倒了一足的雷獸夔，得了夔角']]),
          ],
        },
        fail: {
          text: '夔的那條腿往地上一跺。你腳下的石頭裂開了——你連人帶石頭，一起掉進了海裡。\n\n浪把你捲出去好遠。回頭看的時候，岬頭上已經空了，只有鼓聲，還在海底下一下一下地響。',
          effects: [['flag', 'kui_seen'], ['wound', 0.2], offTheCape],
        },
        flee: {
          text: '你從夔的鼓聲裡脫了身。回頭看的時候，岬頭上已經空了——牠回海裡去了。',
          effects: [['flag', 'kui_seen']],
        },
      },
      { text: '退回廟裡去。', out: { text: '你退下了岬頭。身後的鼓聲，一下一下地，響了很久。', effects: [['flag', 'kui_seen']] } },
    ],
  },
  // 廟祝: what his grandfather's people said of the drum in the gale
  {
    id: 'lw_kui_hint',
    trigger: 'explore',
    poi: 'lw_shrine',
    nodes: ['longwang'],
    priority: 4,
    once: true,
    cond: (s) => !flag(s, 'kui_beaten'),
    title: '龍王廟',
    text: '廟祝在擦供桌。看見你，他放下抹布：「客人是外頭來的？颶風天，千萬別上岬頭。」\n\n「為什麼？」\n\n「颶風天，岬頭底下的海裡有鼓聲。」他壓低了聲音，「我爺爺那一輩的人說，那是夔——一隻腳的雷獸，住在外海颶風的眼裡。牠一出水，就有風雨；牠一吼，天上就打雷。」\n\n他想了想，又說：「我爺爺還說，牠頭上那隻角能入藥。可是書上說，夔是沒有角的。誰知道呢。」',
    choices: [{ text: '記下了。', out: { effects: [['flag', 'lw_kui_hint'], ['sysexp', 5], ['log', '龍王廟的廟祝說：颶風天，岬頭底下的海裡有鼓聲——是夔']] } }],
  },
];

export default [...WAYS, ...SHEN_EVENTS, ...PEOPLE_EVENTS, ...GUILD_EVENTS, ...LONGWANG_EVENTS, ...KUI_EVENTS];
