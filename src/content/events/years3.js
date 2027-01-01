// (2.2) 第三章's people and their days (docs/2.2擺渡人做法.md 四; the timeline in world/beats3.js): 錢半仙's last book
// at the 茶樓 (3031), 林塵 and 葉孤寒's third fight by the river at 鶴歸渡 (3040/9/15), the letter that finds you when
// 王二 falls ill (3056), 趙虎's night at the street corner (3058), and 阿土, out to sea to find you (3062) — with the
// line the book writes on your page for him: 「收徒。」
import { flag, alive, has } from '../helpers.js';
import { gainClue, ferryTold, hasClue } from '../../world/ferryman.js';
import { duel3As, duel3Book, resolveDuel3, duel3Due } from '../../world/duel.js';
import { SEA_MAPS, settle, undatedOpen, lineOf } from '../../world/page.js';

const M = ['luoxia_market'];
const lv = (s) => s.sys?.lv || 0;
const atSeaMap = (s) => SEA_MAPS.includes(s.world?.map);

// ── 錢半仙's last book ──

const BOOK = (s) =>
  [
    '書裡說的，是那道劍光。',
    '前半本，是他在茶樓上說了五十年的那一段：三千年前，有位劍仙在古戰場一劍斷天河，此後三千年，再無一人飛升。',
    '後半本，他從來沒有說過。',
    '「那一眼，我沒有說出口的另一半，是這樣的：劍光底下，天河斷了。斷口那裡，有一條船，跟著那一截天河一起掉了下來。船頭站著一個人，手裡拿著一根竿子，竿子還插在水裡——插在已經不在了的水裡。」',
    '「他沒有喊，也沒有跳。他就站在船頭，跟著那一截天河，一起往下掉。」',
    '「我只看了一眼。一身修為，就散了。」',
    '「說了五十年書，這一半，我一次也沒有說過。不是怕沒有人信——是怕有人信。」',
    flag(s, 'banxian_past') ? '扉頁上有一行小字，墨跡比別的都新：「那年有一個人，聽了我的事，點了點頭。這本書，給他。——說了五十年，總算有一個。」' : '',
    ferryTold(s)
      ? '你想起渡口那條船，船頭那根青竹竿。他說過，那一夜他在船頭站了一夜。原來那一夜，還有一個人看見了。'
      : hasClue(s, 'pole') || hasClue(s, 'statue') || hasClue(s, 'jiazi')
        ? '你想起渡口那個老船夫。他撐船的時候，竿子插進水裡的樣子。'
        : '',
  ]
    .filter(Boolean)
    .join('\n\n');

const BANXIAN = [
  {
    id: 'yr_banxian_book',
    trigger: 'explore',
    poi: 'teahouse_market',
    nodes: M,
    once: true,
    priority: 15,
    cond: (s) => flag(s, 'banxian_gone'),
    title: '最後一本書',
    steps: {
      start: {
        // ((3.1) by the time you come it may be 蘇清瑤 who has the teahouse, and what was in it: world/onward.js)
        text: (s) => {
          const his = '布包裡是一本書，手抄的，字寫得很漂亮。封面上三個字：《古戰場》。';
          if (s.flags.su_home) return `你一進門，蘇清瑤就放下了抹布，從櫃檯底下摸出一個藍布包，拍了拍灰。\n\n「錢先生留給你的。」她說，「我買這間茶樓的時候，夥計把桌椅一張一張點給我，點到最後，點出了這個。他說：這一件不賣，等人來拿。」\n\n「我沒有打開過。」她想了想，又說，「我知道裡面寫的是什麼。」\n\n${his}`;
          return `茶樓裡換了一個說書的，年輕，嗓門大，醒木拍得震天響。台下的人照樣喝彩，照樣在該笑的地方笑。\n\n夥計認出了你，從櫃檯底下摸出一個藍布包：「錢先生留給你的。他走的前一天說，你會來的，叫我收好。」\n\n${his}`;
        },
        choices: [
          { text: '翻開來看。', out: { next: 'read' } },
        ],
      },
      read: {
        text: BOOK,
        choices: [
          {
            text: '把書收好。',
            out: {
              text: (s) => (s.flags.su_home
                ? '你把書包回藍布裡。蘇清瑤已經在擦另外一張桌子了。\n\n「他說到劍光的時候，總要看一眼窗外。」她沒有抬頭，「我坐在底下聽了四年，也跟著看了四年。窗外什麼也沒有。」\n\n她擦完了桌子，也看了一眼窗外。'
                : '你把書包回藍布裡。台上那個年輕的說書人正說到興頭上：「話說三千年前，有位劍仙——」\n\n你在門口站了一會兒，聽他說完了這一段。他說得不錯。只是說到劍光的時候，沒有看窗外。'),
              effects: [
                (s) => gainClue(s, 'book'), ['flag', 'banxian_book'], ['item', 'banxian_book'],
                ['insight', 2], ['mind', 2], ['sysexp', 20], ['log', '在落霞坊市的茶樓，接過錢半仙留下的最後一本書'],
              ],
            },
          },
        ],
      },
    },
  },
];

// ── 林塵 and 葉孤寒: the third fight ──

const DUEL_OPEN = (s) =>
  [
    '九月十五。鶴歸渡的江邊。',
    '沒有生死狀，沒有謝家，也沒有劍池。江邊的蘆葦割出了一塊空地，兩個人一東一西站著，中間隔著一道白沙。來看的人站在堤上，黑壓壓的一片。',
    '老船夫的船泊在江心。他站在船頭，沒有划。',
    flag(s, 'lin_ring_thrown') ? '林塵的手上，空空的。' : '林塵手上那枚黑戒指，在水光裡，一點光也不反。',
    '兩個人同時出劍。',
  ].join('\n\n');

const SYS_DONE = '叮——命簿殘影：葉孤寒那一頁：「與林塵三戰，一勝、一負、一平。」——寫完了。';
const SYS_SMUDGED = '叮——命簿殘影：葉孤寒那一頁：「與林塵三戰，一勝、一負、一平。」——第三個字的地方，墨洇開了。';

/** The book's way: the ink on 葉孤寒's wrist, 林塵's win (as a rule: what the first two left). */
const BOOK_WIN = {
  lin: '林塵的劍停在了葉孤寒的喉嚨前面。\n\n堤上一片叫好。葉孤寒收了劍，看了一眼天：「三場，湊齊了。」\n\n林塵沒有笑。他看著葉孤寒的手腕，看了很久。',
  ye: '葉孤寒的劍停在了林塵的喉嚨前面。\n\n葉孤寒收了劍，看了一眼天：「三場，湊齊了。」',
  draw: '兩柄劍同時停在了對方的喉嚨前面。\n\n葉孤寒收了劍，看了一眼天：「三場，湊齊了。」',
};

const DUEL3 = [
  {
    id: 'yr_duel3',
    trigger: 'scheduled',
    title: '江邊第三戰',
    cond: (s) => duel3Due(s),
    steps: {
      start: {
        text: (s) => {
          if (flag(s, 'lin_ring_thrown')) {
            return `${DUEL_OPEN(s)}\n\n這一回，誰也看不出來會怎麼樣。林塵的劍慢，葉孤寒的劍快；一個像江，一個像江上的風。三百招以後，兩柄劍同時停在了對方的喉嚨前面。\n\n堤上靜了很久。\n\n然後葉孤寒笑了。茶樓的說書人說，他這輩子只笑過一次，是看見一把好劍。這是第二次。${lv(s) >= 5 ? `\n\n${SYS_SMUDGED}` : ''}`;
          }
          return `${DUEL_OPEN(s)}\n\n一百招以後，葉孤寒的劍到了半途，忽然一沉，像是有誰拉住了他的手腕。${lv(s) >= 5 ? '\n\n你看得見：一縷很淡很淡的墨，從天上垂下來，纏在他的手腕上。' : ''}`;
        },
        choices: [
          {
            text: '看完了。',
            show: (s) => flag(s, 'lin_ring_thrown'),
            out: { effects: [(s) => resolveDuel3(s, 'draw'), ['mind', 2], ['sysexp', 25], ['log', '鶴歸渡江邊，葉孤寒和林塵的第三戰：平手']] },
          },
          {
            text: '看著。',
            show: (s) => !flag(s, 'lin_ring_thrown'),
            out: {
              text: (s) => `${BOOK_WIN[duel3Book(s)]}${lv(s) >= 5 ? `\n\n${SYS_DONE}` : ''}`,
              effects: (s) => [(x) => resolveDuel3(x, duel3Book(x)), ['sysexp', 20], ['log', `鶴歸渡江邊，葉孤寒和林塵的第三戰：${{ lin: '林塵勝', ye: '葉孤寒勝', draw: '平手' }[duel3Book(s)]}`]],
            },
          },
          {
            text: '出手，把拉著他手腕的那一下擋開。',
            show: (s) => !flag(s, 'lin_ring_thrown'),
            check: { kind: 'power', diff: 900 },
            ok: {
              text: (s) =>
                `你一步跨進那道白沙，伸手往葉孤寒的手腕上一拂——拂到的不是手，是一層涼涼的、濕濕的東西，像墨。它縮了回去。\n\n葉孤寒的劍又輕了。兩個人又打了一百招。最後，兩柄劍同時停在了對方的喉嚨前面。\n\n堤上靜了很久。葉孤寒先收了劍，看了你一眼：「這一筆，是你改的。」\n\n林塵也收了劍。他沒有看你，看著江：「這樣也好。這一場，是我們自己打的。」${lv(s) >= 5 ? `\n\n${SYS_SMUDGED}` : ''}`,
              effects: [
                (s) => resolveDuel3(s, duel3As(s, { hand: true }), { hand: true }), ['favor', 'ye_guhan', 10], ['favor', 'lin_chen', 5],
                ['mind', 3], ['sysexp', 30], ['log', '鶴歸渡江邊，你把命簿拉著葉孤寒手腕的那一下擋開了。第三戰：平手'],
              ],
            },
            fail: {
              text: (s) =>
                `你一步跨進那道白沙，伸手往葉孤寒的手腕上一拂——那一下，比你想的重得多，像整條江的水一起壓在你的手背上。你被推回了堤上，胸口一熱，吐出一口血。\n\n${BOOK_WIN[duel3Book(s)]}${lv(s) >= 5 ? `\n\n${SYS_DONE}` : ''}`,
              effects: (s) => [['wound', 0.3], (x) => resolveDuel3(x, duel3Book(x)), ['favor', 'ye_guhan', 5], ['sysexp', 20], ['log', `鶴歸渡江邊，葉孤寒和林塵的第三戰：${{ lin: '林塵勝', ye: '葉孤寒勝', draw: '平手' }[duel3Book(s)]}。你出了手，沒有擋開`]],
            },
          },
        ],
      },
    },
  },
];

// ── 王二 falls ill: the letter ──

/** In his own town already ((3.1) kept on at the bean curd stall, at 回春堂). */
const inTown = (s) => s.player.loc === 'qingshi_town';
const DELIVERY = (s) => {
  const map = s.world?.map || 'donghuang';
  if (inTown(s)) return '一個半大孩子跑到你跟前，把一封信往你手裡一塞，轉身就跑了。跑到街角，他又回頭看了你一眼。';
  if (atSeaMap(s)) return '一條上官家的樓船從旁邊經過，船上的夥計認出了你，扔過來一個油紙包：「東荒捎來的！在船上壓了半個月了！」';
  if (map === 'zhongzhou' || map === 'tianyan') return '上官商棧的一個夥計找到你，手裡捏著一封信：「東荒捎來的。託了三個人，才找到你。」';
  return '一個半大孩子跑得滿頭大汗地找到你，把一封信往你手裡一塞：「青石鎮的！」轉身就跑了。';
};

const LETTER = [
  {
    id: 'yr_wanger_letter',
    trigger: 'scheduled',
    title: '青石鎮來信',
    cond: (s) => alive(s, 'wang_er'),
    text: (s) =>
      [
        DELIVERY(s),
        '信上的字歪歪扭扭，一筆一畫，寫得很用力：',
        '「爺爺病了。郎中說，熬不過明年開春。」',
        '「爺爺說不要告訴你，說你忙，說仙人的事要緊。我還是寫了。」',
        '「爺爺每天都坐在門口。」',
        '「——阿土」',
        flag(s, 'taught_xiaoshi') ? '字是小石教他的。小石的字，是你教的。' : '',
      ]
        .filter(Boolean)
        .join('\n\n'),
    choices: [
      {
        text: '把信收好。',
        out: { text: (s) => (inTown(s) ? '你把信折好，收進懷裡。王二家，就在街的那一頭。' : '你把信折好，收進懷裡。青石鎮在很遠的地方——可是再遠，也在這個春天以前。'), effects: [['flag', 'wanger_letter2'], ['mind', 2], ['log', '青石鎮來信：王二病了']] },
      },
    ],
  },
];

// ── 趙虎's night ──

const ZHAO = [
  {
    id: 'yr_zhao',
    trigger: 'scheduled',
    title: '街角',
    cond: (s) => alive(s, 'zhao_hu') && !s.vars.zhao_end,
    steps: {
      start: {
        text: (s) =>
          `夜裡，青石鎮的街上沒有人了。\n\n趙虎從酒肆裡出來，一個人，搖搖晃晃地往家走。他老了，頭髮白了一半，背也彎了。年輕時候收保護費的那條街角，他每天晚上都要經過。\n\n今天晚上，街角站著一個年輕人，手裡攥著一把殺豬刀，刀在月光底下一閃一閃。\n\n你認得那張臉——不，你認得的是另一張臉：很多年前，在豆花攤前被趙虎掀了擔子、打斷了腿的那個貨郎。這是他的兒子。\n\n趙虎也看見了他。趙虎站住了，沒有跑。${lv(s) >= 5 ? '\n\n叮——命簿殘影：趙虎那一頁：「橫死街頭，無人收屍。」——日子，是今夜。' : ''}`,
        choices: [
          {
            text: '攔下那一刀。',
            out: {
              text: '你從暗處走出來，握住了那把刀。刀很沉，那個年輕人的手抖得很厲害。\n\n「他打斷了我爹的腿。」他說，「我爹到死，都是瘸的。」\n\n「我知道。」你說。\n\n他看了你很久，鬆開了手，蹲在地上哭了起來。趙虎站在那裡，一句話也沒有說。最後他走過去，在年輕人旁邊蹲下，從懷裡摸出一把銅錢，全塞進了他手裡。\n\n那一夜，誰也沒有死。',
              effects: [(s) => { s.vars.zhao_end = 'saved'; }, ['flag', 'zhao_saved'], ['favor', 'zhao_hu', 15], ['mind', 4], ['sysexp', 20], ['log', '青石鎮的街角，攔下了刺向趙虎的那一刀']],
            },
          },
          { text: '不插手。', out: { next: 'fall' } },
        ],
      },
      fall: {
        text: '那一刀很快。\n\n趙虎倒在了街角，倒在他年輕時候收保護費的那塊石板上。年輕人扔了刀，跑了。\n\n街上還是沒有人。',
        choices: [
          {
            text: '替他收屍。',
            out: {
              text: '你把他背到鎮外，挖了一個坑。天亮的時候，有早起的人看見了那座新墳，放了一碗豆花在墳前。\n\n命簿上那一行，「無人收屍」四個字，沒有兌現。',
              effects: [['npc', 'zhao_hu', 'alive', false], (s) => { s.npcs.zhao_hu.diedDay = s.day; s.vars.zhao_end = 'buried'; }, ['mind', 2], ['sysexp', 15], ['log', '替趙虎收了屍']],
            },
          },
          {
            text: '走開。',
            out: {
              text: '你走了。\n\n第二天早上，趙虎還躺在那裡。一整天，沒有人去收。',
              effects: [['npc', 'zhao_hu', 'alive', false], (s) => { s.npcs.zhao_hu.diedDay = s.day; s.vars.zhao_end = 'street'; }, ['mind', -2], ['log', '趙虎死在了青石鎮的街角']],
            },
          },
        ],
      },
    },
  },
];

// ── 阿土 ──

const ATU_OPEN = (s) =>
  [
    '「你……你是……」',
    '一個黑黑瘦瘦的年輕人站在你面前，背著一個包袱，嘴唇乾得起了皮。他手裡攥著一張紙，紙上畫著一個人——畫得不像，可是你看得出來，畫的是你。',
    '「我叫阿土。王二是我爺爺。」',
    flag(s, 'wanger_gift')
      ? '他從懷裡摸出一塊靈石——你很多年前送給王二的那十塊裡的一塊，在箱底壓了四十多年。他一碰，靈石就亮了。'
      : '他從懷裡摸出一塊測靈石的碎片。他一碰，碎片就亮了。',
    '「爺爺走之前說，你答應過他，要看著我。」他說，「我不是來要你看著我的。我坐了一個月的船，就是想來問你一件事。」',
    '「修仙，是為了什麼？」',
    undatedOpen(s, 'disciple') ? (lv(s) >= 5 ? '叮——命簿上，宿主那一頁，有一行字亮了：「收徒。」' : '叮——偵測到命簿異動：與宿主有關。') : '',
  ]
    .filter(Boolean)
    .join('\n\n');

/** Not taken as a disciple: what the line on your page came to (no ink) — read after it is settled. */
const notTaken = (s) => (lineOf(s, 'disciple')?.how === 'refuse' && lv(s) >= 5 ? '\n\n命簿上那一行「收徒。」，墨沒有落下去。' : '');

/** Met him, however it went. */
const metAtu = (gift) => (s) => {
  s.vars.atu ||= {};
  s.vars.atu.met = s.day;
  s.vars.atu.gift = gift;
  s.flags.atu_met = true;
  if (gift !== 'disciple' && undatedOpen(s, 'disciple')) settle(s, 'disciple', 'refuse');
};

const WORD = (s) =>
  has(s, 'book_songhe') || flag(s, 'legacy_taken')
    ? '你想了很久，說了一句松鶴道人手札上的話：「想做的事，就去做。想見的人，就去見。」\n\n阿土把這句話念了三遍，念到第三遍的時候，眼睛紅了：「爺爺也是這麼說的。」'
    : '你想了很久，說：「活得久一點。活得久，才看得到。」\n\n阿土想了想：「看得到什麼？」\n\n「看得到你想看的。」';

const ATU = [
  {
    id: 'yr_atu',
    trigger: 'scheduled',
    title: '阿土',
    cond: (s) => atSeaMap(s) && s.vars.atu?.landed != null && !s.vars.atu.met && !s.vars.atu.left,
    text: ATU_OPEN,
    choices: [
      {
        text: '收他為徒。',
        show: (s) => undatedOpen(s, 'disciple'),
        out: {
          text: '你說，你答不上來。可是他可以跟著你，自己去找。\n\n阿土愣了一下，然後跪了下去，磕了三個頭：「師父。」\n\n命簿上那一行，墨落了下去。\n\n第二天，你把你會的，從頭教了他一遍。第三天，他自己上了一條往散修那些島去的船——你是散修，你的徒弟也是。他站在船尾一直揮手，直到看不見。',
          effects: [metAtu('disciple'), (s) => settle(s, 'disciple', 'follow'), ['flag', 'atu_disciple'], ['mind', 3], ['sysexp', 30], ['log', '收了阿土為徒。命簿上那一行「收徒。」，你照著走了']],
        },
      },
      {
        text: '給他一部功法。',
        out: {
          text: (s) => `你把你修的那一部功法，一個字一個字抄給了他，抄了一整夜。\n\n「修仙是為了什麼，」你說，「你自己修了，就知道。」\n\n天亮的時候，他把那一疊紙包進包袱，給你磕了一個頭，自己走了。${notTaken(s)}`,
          effects: [metAtu('manual'), ['mind', 2], ['sysexp', 20], ['log', '阿土出海來找你。你抄給他一部功法']],
        },
      },
      {
        text: '給他一袋靈石。',
        need: (s) => (s.player.ls >= 100 ? null : '靈石不足（需 100）'),
        out: {
          text: (s) => `你給了他一袋靈石。他打開看了一眼，又繫上了：「爺爺說，這東西亮晶晶的挺好看。」\n\n「修仙是為了什麼，」你說，「這個我答不上來。可是修仙要靈石——這個我答得上來。」\n\n他笑了，笑起來跟王二一模一樣。${notTaken(s)}`,
          effects: [['ls', -100], metAtu('stones'), ['mind', 2], ['sysexp', 20], ['log', '阿土出海來找你。你給了他一袋靈石']],
        },
      },
      {
        text: '給他一句話。',
        out: {
          text: (s) => `${WORD(s)}${notTaken(s)}`,
          effects: [metAtu('word'), ['mind', 3], ['sysexp', 20], ['log', '阿土出海來找你。你給了他一句話']],
        },
      },
      {
        text: '帶他走一程。',
        out: {
          text: (s) => `你帶著他沿著海岸走了十天。他什麼都問：潮水為什麼會漲，海鳥為什麼不睡覺，你那年為什麼掉下懸崖沒有死。有的你答了，有的你沒有答。\n\n第十一天早上，他說：「我自己走吧。」\n\n他走的時候沒有回頭，跟你當年離開青石鎮的時候一樣。${notTaken(s)}`,
          effects: [['days', 10], metAtu('walk'), ['mind', 4], ['sysexp', 25], ['log', '阿土出海來找你。你帶他走了一程']],
        },
      },
    ],
  },
];

export default [...BANXIAN, ...DUEL3, ...LETTER, ...ZHAO, ...ATU];
