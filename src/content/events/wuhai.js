// 無盡海・望潮一帶 (2.0「出海」, docs/第三章規劃.md): the ways there and back — down the 大江 with the old
// ferryman to its mouth (江口), from either bank, for 築基 and up (his rule), whenever you like; and, once the
// night of the blood moon is past and the river open again, 上官家's 樓船 from 臨江碼頭 to 望潮港 (world/atlas.js
// CROSSINGS, seaRoute). And what you first see of the sea.
import { flag, night, variant, favor } from '../helpers.js';
import { seaRoute } from '../../world/searoute.js';

const LD = ['linjiang_docks'];
const JK = ['jiangkou'];
const WC = ['wangchao'];
const WP = ['wangchao_port'];

/** What the 樓船 costs (上官家 keeps no favourites — but she keeps her accounts: one she thinks well of goes free). */
export const SHIP_FARE = 120;
const shipFree = (s) => favor(s, 'shangguan_jin') >= 40 || flag(s, 'sg_boat_owed');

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

export default [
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
        flag(s, 'ld_seaship_seen') ? '' : '腳夫們說，江上的戒嚴解了，上官家的樓船改走海路：順江而下，出了江口，就是無盡海。「海上有一座城，叫望潮。那邊的人，不問來歷。」',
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
          text: (s) => (night(s) ? '船離了岸。夜裡的江面黑得像墨，海上的燈火一點一點地沉到了身後。' : '船離了岸，逆著江水往上走。江面一點一點變窄，霧一點一點合上來；霧散開的時候，是白鶴渡的老柳樹。'),
          effects: [['cross', 'jiangkou']],
        },
      },
      {
        text: '上船，到中州（鶴歸渡）。',
        out: {
          text: '船離了岸，逆著江水往上走。走了一天多，霧散開的時候，是鶴歸渡的那塊碑。',
          effects: [['cross', 'jiangkou_zz']],
        },
      },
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
