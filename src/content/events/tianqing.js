// 天傾 (3.0, docs/3.0天傾做法.md): the ways there and back (斷雲崖, round the foot of 不周山; or down from its broken
// top), the first look at a sky that leans, the eye that is the light there and the first time it blinks; and what lies
// about under that sky — the marsh its black flakes come down on, the pit with five heaps of coloured stone, the hollow
// inside the fallen pillar, the stones that measure how far the sky has come; and, at the pillar's head, the sky itself,
// low enough to put a hand on: 「……是紙。」
//
// Who waits at 候門坡, and the gate they wait for: content/events/houmen.js. The stars on 落星原: luoxing.js.
//
// What is not said yet (docs/第四章規劃.md 二: 3.1–3.3, and the last chapter): who keeps the gate, why the hand cut the
// river, that it has come to the end of its book; whose hand it is, and what is on the other side of the paper.
import { flag, variant, night } from '../helpers.js';
import { flyMeans } from '../../world/air.js';
import { eyeLid } from '../../world/candle.js';
import { realmLabel } from '../../core/cultivation.js';
import { CORE_IN, CORE_OUT } from '../../world/maps/tianqing.js';
import { tqOf, tqState, skyTouched, knocks, ownPit, yearNow, yearWords, cnWhole, callDue } from '../../world/tianqing.js';

/** The system knows its name, and speaks as 玄微 (content/events/chapter.js sys_awaken). */
const awake = (s) => flag(s, 'sys_awakened');
/** What the voice in your head says: the system as it was (plain), or 玄微 (his); none bound, nothing. */
const voice = (s, plain, his) => (!s.sys?.bound ? '' : awake(s) ? his : plain);
const join = (parts) => parts.filter(Boolean).join('\n\n');
/** Put down at a spot of this map, once the card is done (world/explore.js looks at w.moved). */
const placeAt = ([x, y]) => (s) => {
  if (!s.world) return;
  s.world.x = x;
  s.world.y = y;
  s.world.region = null;
  s.world.moved = true;
};
/** Where the hole in the pillar's broken end lets you out, and the one near its head (clear of the holes themselves). */
const DZ_MOUTH = [3254, 2388];
const TJ_MOUTH = [934, 1078];
/** Can you fly here, and on what? */
const flies = (s) => flyMeans(s).by;
/** Below 元嬰, one word about how strong what lives over there is (never a wall: docs/3.0天傾做法.md 二). */
const strong = (s) => s.player.realm < 4;
/** Is the eye shut (its night; not a blink)? */
const shut = (s) => night(s) || eyeLid(s) < 0.4;

/** He has asked (tq_call), whatever you said. */
const called = [['flag', 'tq_called'], ['sysexp', 10], ['log', (s) => (awake(s) ? '玄微想回不周山頂，再敲一次天門' : '系統生成了一項任務：到不周山頂，敲門。查不到是誰下的')]];

export default [
  // ── he asks (world/tianqing.js callDue): wherever you are, when nothing else is going on ──
  {
    id: 'tq_call',
    trigger: 'scheduled',
    cond: callDue,
    title: (s) => (awake(s) ? '玄微' : '一項任務'),
    text: (s) =>
      voice(
        s,
        '叮——本系統生成了一項任務。\n\n任務：到北原不周山頂，敲門。\n\n獎勵：……未設定。\n\n叮——本系統查了三次，查不到這項任務，是誰下的。',
        '「我想求你一件事。」玄微忽然說。\n\n他從來沒有用過「求」這個字。\n\n「不周山頂上那道門，」他說，「我想回去，再敲一次。」\n\n「那時候我有手。敲了七天，裡面的人只跟我說了一句話。現在我沒有手了。」他停了停，「得借你的。」',
      ),
    choices: [
      {
        text: '「好。」',
        out: {
          text: (s) => voice(s, '叮——任務已接受。\n\n……\n\n叮——本系統好像，有一點高興。本系統不應該會高興。', '「……嗯。」他說。\n\n過了很久，他又說：「不急。門在那裡三千年了，不差這幾年。」'),
          effects: [...called, ['mind', 2]],
        },
      },
      {
        text: (s) => (awake(s) ? '「敲開了，你想做什麼？」' : '「敲門做什麼？」'),
        out: {
          text: (s) =>
            voice(
              s,
              '叮——不詳。\n\n叮——補充：門的西邊，任務附有一行小字：「替我看一眼背後。」\n\n……叮——本系統也不知道，是替誰看。',
              '「敲不開的。」他說，「我就是想知道，他還在不在。」\n\n過了一會兒，他又說：「還有。那時候我跪在門前，臉一直朝著東。背後那一邊是什麼樣子，我沒有回過頭。」\n\n「這一回，你替我看一眼。」',
            ),
          effects: [...called, ['mind', 2], ['insight', 1]],
        },
      },
      {
        text: '「不去。」',
        out: {
          text: (s) => voice(s, '叮——任務已擱置。\n\n它沒有再響。可是那一項任務，一直掛在最底下，沒有消失。', '「嗯。」他說。\n\n他沒有生氣。可是那一整天，他比平常安靜。'),
          effects: called,
        },
      },
    ],
  },

  // ── the ways ──
  {
    id: 'dy_west_way',
    trigger: 'explore',
    poi: 'dy_west',
    nodes: ['duanyun_cliffs'],
    priority: 10,
    title: '山腳的裂口',
    text: (s) =>
      flag(s, 'tq_crossed')
        ? '小路鑽進裂口，貼著不周山的腳往西去。走過去，要半天。'
        : join([
            '崖壁到這裡裂開了一道口子，剛好容一個人側著身子進去。裂口裡頭有一條小路，貼著不周山的腳，往西繞。',
            '雪地上有幾行舊腳印，都朝著西。沒有一行是回來的。',
            '從裂口那頭吹過來的風不冷，帶著一點點舊書的味道。',
            voice(
              s,
              `叮——本系統提醒：山的那一邊，本系統推演不出來。能推演的只有一件事：住在那裡的東西，元嬰修士遇上了也得小心。${strong(s) ? `宿主如今是${realmLabel(s.player)}。看見不對，就跑。` : ''}`,
              `「山頂我去過，」玄微說，「山的那一邊，沒有。」${strong(s) ? '\n\n過了一會兒，他又說：「住在那邊的東西，元嬰遇上了也得小心。你看見不對，就跑。別逞強。」' : ''}`
            ),
          ]),
    choices: [
      {
        text: '往西走。',
        out: {
          before: true,
          text: (s) =>
            flag(s, 'tq_crossed')
              ? '你側著身子鑽進裂口，往西去了。'
              : '你側著身子鑽進了裂口。\n\n路很窄，左手邊是山，右手邊也是山。走著走著，雪不見了；再走著走著，頭頂上那一線天，顏色也變了：從白，變成了黃。',
          effects: (s) => [['cross', 'duanyun_cliffs'], ...(flag(s, 'tq_crossed') ? [] : [['flag', 'tq_crossed'], ['sysexp', 30], ['log', '繞過不周山的腳，往西走']])],
        },
      },
      { text: '改天吧。', out: {} },
    ],
  },
  {
    id: 'xl_road_back',
    trigger: 'explore',
    poi: 'xl_road',
    nodes: ['xilu'],
    priority: 10,
    title: '山腳的路',
    text: '路繞過不周山的腳，往東，是斷雲崖。走過去，要半天。',
    choices: [
      { text: '回北原。', out: { text: '你貼著山腳往東走。頭頂上那一線天，從黃，慢慢變回了白。\n\n雪落在你臉上的時候，你才發覺，自己一直低著頭。', effects: [['cross', 'xilu']] } },
      { text: '再待一陣。', out: {} },
    ],
  },
  {
    // from the top of 不周山, west of its gate
    id: 'bz_west_look',
    trigger: 'explore',
    poi: 'bz_west',
    nodes: ['buzhou'],
    priority: 10,
    title: '斷口的西沿',
    text: (s) =>
      night(s)
        ? '斷口的西沿，是一面直上直下的崖。\n\n往西看，什麼也看不見。沒有月亮，也沒有星，黑得像一堵牆。只有山腳底下，有一點很小的火光。'
        : flag(s, 'bz_west_seen')
          ? '往西看，天斜斜地滑下去，滑到很遠的地方，貼住了地。斷了的那半截天柱，躺在那片天底下。\n\n山腳底下，三間石屋，一點火光。'
          : '斷口的西沿，是一面直上直下的崖。\n\n你往西看。\n\n那一邊的天，是斜的。它從你頭頂上開始往下滑，一路滑到很遠很遠的地方，貼住了地。天色發黃，像放久了的紙。\n\n斷了的那半截天柱，就躺在那片天底下，黑沉沉的，從你腳下的山根，一直躺到天邊。\n\n山腳底下有三間石屋，一點火光。有人住。',
    choices: [
      {
        text: (s) => (flies(s) === 'boat' ? '催動飛梭，下去。' : '御劍飛下去。'),
        show: (s) => !!flies(s),
        out: {
          text: '你從斷口的西沿一躍而下。\n\n風從下面吹上來，是溫的。黑色的石頭從你身邊往上走，走了很久很久，你才看見地。',
          effects: (s) => [['flag', 'bz_west_seen'], ['cross', 'buzhou'], ...(flag(s, 'tq_crossed') ? [] : [['flag', 'tq_crossed'], ['sysexp', 30], ['log', '從不周山頂往西飛了下去']])],
        },
      },
      {
        // no wall in the way: hand over hand, down the flutes of the pillar
        text: '順著柱身上的凹槽，一點一點爬下去。',
        show: (s) => !flies(s),
        out: {
          text: '柱身上有一道一道的凹槽，深得能放進一隻腳。你把背貼著石頭，一點一點往下挪。\n\n石頭是溫的。你歇了七次，手心磨破了，血印在石頭上，也是溫的。\n\n腳碰到地的時候，你的腿已經不會走路了。',
          effects: (s) => [['flag', 'bz_west_seen'], ['hours', 8], ['wound', 0.12], ['cross', 'buzhou'], ...(flag(s, 'tq_crossed') ? [] : [['flag', 'tq_crossed'], ['sysexp', 30], ['log', '從不周山頂往西爬了下去']])],
        },
      },
      {
        text: '看一會兒。',
        out: {
          text: (s) =>
            night(s)
              ? '你坐在崖邊看那一點火光。它一直沒有滅，也沒有動。'
              : join([
                  '你坐在崖邊，看了很久。',
                  voice(s, '叮——本系統測量了三次。那片天，是斜的。不是宿主的眼睛有問題。', '「我那時候跪在門前，臉朝著東。」玄微說，「七天七夜，沒有回過頭。」'),
                ]),
          effects: (s) => [['hours', 1], ...(night(s) || flag(s, 'bz_west_seen') ? [] : [['flag', 'bz_west_seen'], ['mind', 2], ['sysexp', 10], ['log', '從不周山頂往西看：天是斜的']])],
        },
      },
      { text: '走開。', out: {} },
    ],
  },
  {
    // at its foot, back up
    id: 'hm_stump_up',
    trigger: 'explore',
    poi: 'hm_stump',
    nodes: ['houmen'],
    priority: 10,
    title: '斷柱',
    text: (s) =>
      join([
        '斷柱立在你面前。從這一面看，它不像山：直上直下，一道一道的凹槽從地上一直伸上去，伸到看不見的地方。',
        flag(s, 'hm_stump_felt') ? '石頭是溫的。' : '你把手放在上面。石頭是溫的。過了很久，你覺得手心底下，有什麼東西慢慢地，動了一下。',
        '山頂上，就是那道門。',
      ]),
    choices: [
      {
        text: (s) => (flies(s) === 'boat' ? '催動飛梭，上去。' : '御劍飛上去。'),
        show: (s) => !!flies(s),
        out: { text: '你貼著石頭往上飛。底下的火光越來越小，小得像一顆星。\n\n然後，風忽然冷了。', effects: [['flag', 'hm_stump_felt'], ['cross', 'houmen']] },
      },
      {
        text: '順著凹槽，爬上去。',
        show: (s) => !flies(s),
        out: {
          text: '你踩著凹槽，一級一級往上爬。\n\n爬到一半，你回頭看了一眼。那片斜的天，就在你背後，跟你差不多高。你沒有再回頭。',
          effects: [['flag', 'hm_stump_felt'], ['hours', 10], ['wound', 0.12], ['cross', 'houmen']],
        },
      },
      { text: '走開。', out: { effects: [['flag', 'hm_stump_felt']] } },
    ],
  },

  // ── the first look ──
  {
    id: 'tq_arrive',
    trigger: 'arrive',
    nodes: ['xilu', 'houmen'],
    once: true,
    priority: 20,
    title: '天傾',
    text: (s) =>
      join([
        s.player.loc === 'houmen' ? '你站住了腳，抬起頭。' : '路繞過不周山的腳，就沒有了。',
        '你面前，是一片你從來沒有見過的天。',
        '它是斜的。從你頭頂上開始，往西北一路低下去，低到很遠很遠的地方，貼住了地。',
        shut(s)
          ? '沒有月亮，也沒有星。地上倒是有光：一點，一點，散在南邊的平原上，像是誰把一把星星撒在了地上。\n\n一根倒下的石柱橫在黑裡，看不到頭。'
          : '天色發黃，像放久了的紙。一根倒下的石柱躺在那片天底下，黑沉沉的，斷成了三截，比青雲峰還長。\n\n沒有太陽。光是從西邊，貼著地面照過來的，紅的。你的影子拖在身後，很長，很長。',
        voice(s, '叮——檢測到新地圖：天傾。\n\n……\n\n叮——本系統找不到太陽。', '玄微很久沒有說話。\n\n「……我走的時候，」他說，「它還沒有這麼低。」'),
      ]),
    choices: [
      {
        text: '往前走。',
        out: {
          effects: [
            (s) => {
              tqState(s).day ??= s.day;
            },
            ['sysexp', 20],
            ['log', '到了天傾：天是斜的，沒有太陽'],
          ],
        },
      },
    ],
  },
  {
    id: 'xl_stone_read',
    trigger: 'explore',
    poi: 'xl_stone',
    nodes: ['xilu'],
    title: '路口的石頭',
    text: (s) =>
      `路口立著一塊石頭，半人高，朝東的一面磨平了，刻著四個字：\n\n「往西天低。」\n\n筆畫圓圓的，不像是刻碑的人刻的。${flag(s, 'xl_stone_back') ? '\n\n背面還有一行：「會飛的，低頭。」' : ''}`,
    choices: [
      {
        text: '繞到背面看看。',
        show: (s) => !flag(s, 'xl_stone_back'),
        out: { text: '背面也有字，刻得更小：\n\n「會飛的，低頭。」\n\n旁邊還畫了一個小人，頭上有一個包。', effects: [['flag', 'xl_stone_back'], ['mind', 2], ['sysexp', 4]] },
      },
      { text: '走開。', out: {} },
    ],
  },

  // ── the eye ──
  {
    // its first blink, over (world/explore.js eyeStep starts it)
    id: 'tq_blink',
    trigger: 'scheduled',
    title: '天黑了一下',
    text: (s) =>
      join([
        '光又回來了。',
        '前後不過十幾口氣的工夫。可是剛才黑下來的時候，你聽見了：地上有很多很小的聲音，沙沙的，從四面八方往你這邊來。',
        '光一回來，那些聲音就都沒有了。',
        voice(s, '叮——本系統……以為天黑了。', '「……牠眨眼了。」玄微說。'),
      ]),
    choices: [
      {
        text: (s) => (s.sys?.bound ? (awake(s) ? '「誰？」' : '「天黑了？」') : '往西邊看。'),
        out: {
          text: (s) =>
            join([
              voice(
                s,
                '叮——資料比對。《山海經・大荒北經》：「其瞑乃晦，其視乃明。」\n\n結論：這裡的太陽，是一隻眼睛。牠睜開就是白天，閉上就是夜。\n\n……本系統也覺得不合理。',
                '「這裡沒有太陽。」玄微說，「照著你的，是一隻眼睛。書上叫牠燭陰：睜開眼就是白天，閉上眼就是夜。」\n\n他停了一會兒。\n\n「我一直以為，那是寫書的人瞎編的。」'
              ) || '西邊很遠的山壁上，有一點紅光。它亮著，一動也不動。你看著它，忽然覺得，它也在看著你。',
              '你想起黑之前那一聲嘆息，很長，很慢。\n\n下回再聽見，就往有光的地方靠。',
            ]),
          effects: [['mind', 1], ['sysexp', 12], ['log', '這裡沒有太陽，照著你的是一隻眼睛；牠會眨眼']],
        },
      },
    ],
  },
  {
    // before it, in the canyon, for the first time by its day
    id: 'zy_eye_first',
    trigger: 'explore',
    poi: 'zy_eye',
    auto: true,
    nodes: ['zhuyin'],
    once: true,
    priority: 12,
    cond: (s) => !shut(s),
    title: '眼睛',
    text: (s) =>
      join([
        '峽谷在這裡拐了一個彎。',
        '前面是一整面山壁。光就是從那裡來的，照得你睜不開眼。你拿手擋著，從指縫裡看了很久，才看明白那是什麼。',
        '是一隻眼睛。',
        '它比青石鎮的鎮口還寬，嵌在石頭裡，紅的，底下透著金。瞳仁是豎的，又細又長，像一根燒著的蠟燭。\n\n你的影子，被它釘在身後的石頭上。',
        voice(s, '叮——檢測到……\n\n叮——檢測……\n\n叮。本系統建議：不要動。', '「『直目正乘。』」玄微低聲說，「書上是這麼寫的：牠的眼睛，是豎的。」\n\n「我念給那七個孩子聽的時候，他們都笑。」'),
      ]),
    choices: [
      {
        text: '看著牠。',
        out: {
          text: '你把手放了下來。\n\n你看著牠。牠看著你。\n\n那根蠟燭一樣的瞳仁裡，有一個很小很小的人，站在峽谷底下，仰著頭。看了一會兒，你才認出來，那是你自己。\n\n瞳仁動了一下。只有一下。\n\n——牠看見你了。\n\n山壁慢慢地鼓起來，又慢慢地落下去。一陣風從你背後吹過去，往牠那邊去了。',
          effects: [['hours', 2], ['insight', 3], ['mind', 5], ['sysexp', 40], ['flag', 'zy_eye_met'], ['log', '在燭陰谷，跟燭陰對看了一眼']],
        },
      },
      {
        text: '低下頭，慢慢退開。',
        out: { text: '你低下頭，一步一步往後退。\n\n光照在你的頭頂上，不燙，是溫的，像有人把手放在那裡。', effects: [['mind', 3], ['sysexp', 25], ['flag', 'zy_eye_met'], ['log', '在燭陰谷，看見了燭陰的眼睛']] },
      },
    ],
  },
  {
    id: 'zy_eye_again',
    trigger: 'explore',
    poi: 'zy_eye',
    nodes: ['zhuyin'],
    title: (s) => (shut(s) ? '一道縫' : '眼睛'),
    text: (s) =>
      shut(s)
        ? join([
            '夜裡，山壁上只有一道很長的縫。',
            '石頭一起一伏，隔很久才有一下。縫裡透出一點點熱氣，撲在你臉上。',
            '牠睡著了。',
          ])
        : variant(s, [
            '牠看著南邊，看著整條峽谷。你走進來的時候，瞳仁動了一下。\n\n牠記得你。',
            '山壁上那隻眼睛睜著，一動也不動。你站在它底下，影子又直又長，像一根針。',
            '光很亮，不刺眼了。大概是看慣了：你看慣了牠，牠也看慣了你。',
          ]),
    choices: [
      {
        text: '跟牠對看。',
        show: (s) => !shut(s),
        need: (s) => {
          const last = tqOf(s)?.gaze;
          return last == null || s.day - last >= 30 ? null : '眼睛還疼著，過些日子再看';
        },
        out: {
          text: (s) =>
            variant(s, [
              '你在牠面前坐下來，看著那根蠟燭。\n\n看著看著，你不知道是自己在看牠，還是牠在看你。等你回過神來，影子已經挪了一尺，臉上全是眼淚。',
              '你看著牠。蠟燭一樣的瞳仁裡，那個小小的人一直沒有動。\n\n你忽然想：牠看過多少個這樣的人，站在這裡，仰著頭？',
              '你看了很久很久。牠的瞳仁裡沒有火，是空的，一直空到很深的地方。\n\n你站起來的時候，腿都麻了，心裡卻很靜。',
            ]),
          effects: [
            ['hours', 3], ['mp', -40], ['insight', 1], ['mind', 2],
            (s) => {
              tqState(s).gaze = s.day;
            },
          ],
        },
      },
      {
        // what it dreams of: the sky, before
        text: '把手貼在石頭上。',
        show: (s) => shut(s) && !flag(s, 'zy_dream'),
        out: {
          text: (s) =>
            join([
              '石頭很暖。你閉上眼睛，跟著它一起一伏，一起一伏。',
              '你看見了一根柱子，立著，一直立到很高很高的地方。柱子上有人在往上走，一個一個，小得像螞蟻。\n\n柱子頂上，是天。天上有一條河，從這一頭流到那一頭，沒有斷。',
              '然後，石頭底下有什麼東西翻了個身，你就醒了。',
              voice(s, '叮——本系統偵測到宿主剛才的腦波……不像是宿主自己的夢。', '玄微很久沒有說話。\n\n「那是我十九歲以前的天。」他說。'),
            ]),
          effects: [['hours', 2], ['flag', 'zy_dream'], ['insight', 3], ['mind', 3], ['sysexp', 30], ['log', '夜裡把手貼在燭陰的眼皮上，看見了牠的夢：天柱還立著，天河沒有斷']],
        },
      },
      { text: '走開。', out: {} },
    ],
  },

  // ── 雷澤: what comes down with the lightning ──
  {
    id: 'lz_drift_look',
    trigger: 'explore',
    poi: 'lz_drift',
    nodes: ['leize'],
    title: '水邊的黑屑',
    text: (s) =>
      flag(s, 'lz_flakes')
        ? '黑屑又積了一層。有一片落在你手背上，是一個點。'
        : '水面上漂著一層黑屑，很細，被風吹到岸邊，積了厚厚的一圈。\n\n遠處的水面上亮了一下。過了一會兒，悶悶的一聲，從水底下傳了上來。\n\n又過了一會兒，有新的黑屑，從天上慢慢地飄了下來。',
    choices: [
      {
        text: '撈一把起來看。',
        show: (s) => !flag(s, 'lz_flakes'),
        out: {
          text: (s) =>
            join([
              '不是灰，也不是土。每一片都是扁的，彎的：有的像一個點，有的像一個鉤。',
              '你把它們攤在石頭上，拼了很久。一橫。一撇。有一個字，你拼出來了一半：一個「言」字旁，另一邊找不到了。',
              '是筆畫。',
              voice(s, '叮——比對結果：這是字的碎片。\n\n叮——來源：天上。', '「雷落一次，就掉一層。」玄微看了很久，「……像是有人，在刮什麼。」\n\n你等他說下去。他沒有。'),
            ]),
          effects: [['flag', 'lz_flakes'], ['insight', 2], ['sysexp', 20], ['log', '雷澤：水上漂著的黑屑，是字的筆畫']],
        },
      },
      {
        text: '再撈一把，看看有沒有整個的字。',
        show: (s) => flag(s, 'lz_flakes'),
        out: {
          text: (s) => {
            const w = variant(s, ['「不」', '「一」', '「之」', '「死」', '「歸」', '「春」', '「人」', '「未」']);
            return `你撈了一把，一片一片看過去。這一回，有一個字是整的：${w}。\n\n你把它放回了水上。它漂了一會兒，散開了。`;
          },
          effects: [['hours', 1], ['mind', 1]],
        },
      },
      { text: '走開。', out: {} },
    ],
  },

  // ── 補天坑: how it was mended, once ──
  {
    id: 'bt_heaps_look',
    trigger: 'explore',
    poi: 'bt_heaps',
    nodes: ['butian'],
    title: '五堆石頭',
    text: (s) =>
      join([
        '五堆石頭，圍成一圈：青的，赤的，黃的，白的，黑的。大的壓著小的，堆得整整齊齊，像是有人打算回來接著用。',
        '每一堆旁邊，都有一個淺淺的窩，磨得很光。',
        '黃的那一堆剩得最少，只有薄薄的一層。',
      ]),
    choices: [
      {
        text: '抓一把黃的，在手心裡搓開。',
        show: (s) => !flag(s, 'bt_yellow'),
        out: {
          text: (s) =>
            join([
              '一搓就碎了，細得像麵粉，沾在手上，洗都洗不掉。\n\n你抬起手，對著天比了比。\n\n是一個顏色。',
              voice(s, '叮——成分分析：雌黃。……用途：不明。', '「雌黃。」玄微說。他好像想到了什麼，又沒有說。'),
            ]),
          effects: [['flag', 'bt_yellow'], ['insight', 1], ['sysexp', 8]],
        },
      },
      { text: '走開。', out: {} },
    ],
  },
  {
    id: 'bt_wall_read',
    trigger: 'explore',
    poi: 'bt_wall',
    nodes: ['butian'],
    title: '坑壁上的字',
    text: (s) =>
      join([
        '坑壁上刻著四行字，很淺，被人用手摸得發亮：',
        '「擇其色純者，搗之，研之，篩之。\n和以膠，調如稠漿。\n先拂其塵，後填其破。\n黃者最費，省著用。」',
        flag(s, 'bt_known')
          ? '是補紙的法子。'
          : voice(s, '叮——資料比對：女媧煉五色石以補蒼天。\n\n……叮——可是這寫的不是煉石頭。這像是一張菜譜。', '「煉五色石以補蒼天。」玄微說，「書上只有這幾個字，沒有寫怎麼煉。」\n\n「這不像煉石頭。這像在……」\n\n他沒有說下去。'),
      ]),
    choices: [
      {
        // (once you have had your hand on the sky)
        text: '「是在補紙。」',
        show: (s) => skyTouched(s) != null && !flag(s, 'bt_known'),
        out: {
          text: (s) =>
            join([
              '你把手心貼在字上。天腳那一片天，摸起來，跟這上面寫的，對得上。',
              voice(
                s,
                '叮——重新分析。石青、朱砂、雌黃、白堊、黑石脂。\n\n這五樣，是顏料。\n\n叮——補充：古人寫字用黃紙。寫錯了，就拿雌黃塗掉，等乾了，再寫。',
                '「石青，朱砂，雌黃，白堊，黑石脂。」玄微一樣一樣數過去，「是顏料。破了的地方，先填上底色。」\n\n「為什麼黃的剩得最少？」\n\n「因為紙是黃的。」\n\n過了一會兒，他又說：「我們那時候，在黃紙上寫錯了字，就拿雌黃塗掉，等乾了，再寫。」'
              ) || '石青，朱砂，雌黃，白堊，黑石脂：是顏料。黃的剩得最少，因為紙是黃的。\n\n鎮上的帳房先生寫錯了字，也是拿雌黃塗掉，等乾了，再寫。',
              '你看著那一堆快用完了的黃石頭。\n\n有人在這上面，塗掉過很多字。',
            ]),
          effects: [['flag', 'bt_known'], ['insight', 4], ['sysexp', 40], ['log', '補天坑的五色石是顏料：有人拿它補過天，也塗掉過天上的字']],
        },
      },
      { text: '走開。', out: {} },
    ],
  },

  // ── 倒柱脊, and what is inside it ──
  {
    id: 'dz_top_look',
    trigger: 'explore',
    poi: 'dz_top',
    nodes: ['daozhu'],
    title: '柱身',
    text: (s) =>
      join([
        '你站在天柱上。',
        '柱身寬得能走車，一道一道的凹槽順著它往西北去，越遠越細，最後擠成了一條線。隔一段，就有一圈接縫：它是一節一節疊起來的。',
        flag(s, 'dz_warm') ? '石頭是溫的。' : '你蹲下來，把手放上去。石頭是溫的，跟不周山頂上的一樣。',
      ]),
    choices: [
      {
        text: '把耳朵貼上去聽。',
        out: {
          text: (s) =>
            join([
              '起先什麼也沒有。然後，很遠很遠的地方，有一點聲音。\n\n咚。咚。咚。\n\n隔了很久，又是三下。',
              '有人在敲門。',
              knocks(s) > 0
                ? '你聽著聽著，忽然認了出來：那輕重，那快慢——是你敲的。你敲門的聲音，還在這根柱子裡走。\n\n在它的後面，更遠的地方，還有別人敲的。一下一下，很慢，很多。'
                : voice(s, '叮——聲源距離：無法計算。叮——敲門時間：……無法計算。', '玄微沒有出聲。過了很久，他說：\n\n「是我。」\n\n「三千年前敲的。它還在這裡面走。」') || '你抬起頭，往東邊看。山頂上什麼也看不見。',
            ]),
          effects: (s) => [['hours', 1], ['flag', 'dz_warm'], ...(flag(s, 'dz_heard') ? [['mind', 1]] : [['flag', 'dz_heard'], ['insight', 2], ['mind', 2], ['sysexp', 20], ['log', '把耳朵貼在倒下的天柱上，聽見了敲門的聲音']])],
        },
      },
      { text: '站一會兒，走開。', out: { effects: [['flag', 'dz_warm']] } },
    ],
  },
  {
    id: 'dz_hole_in',
    trigger: 'explore',
    poi: 'dz_hole',
    nodes: ['daozhu'],
    priority: 10,
    title: '斷面上的洞',
    text: (s) =>
      flag(s, 'zx_in')
        ? '斷面正中的那個洞，黑沉沉的。裡面吹出來的風，是溫的。'
        : '斷面有三層樓高，黑的，碴口一道一道地支棱著，像折斷的骨頭。\n\n正中有一個洞，剛好一人高，邊上磨得很光。\n\n柱子是空的。',
    choices: [
      {
        text: '走進去。',
        out: {
          before: true,
          text: (s) =>
            flag(s, 'zx_in')
              ? '你走進了洞裡。背後的光，一點一點小了下去。'
              : '你走進了洞裡。背後的光，一點一點小了下去，最後只剩一個點。\n\n等眼睛慣了，你才看見右手邊的牆上，鑿著一級一級的石階。石階是橫著的，一直往前去，看不到頭。\n\n這根柱子立著的時候，那是往上的路。',
          effects: (s) => [placeAt(CORE_IN), ...(flag(s, 'zx_in') ? [] : [['flag', 'zx_in'], ['insight', 1], ['sysexp', 20], ['log', '倒下的天柱是空的，裡面鑿著石階']])],
        },
      },
      { text: '走開。', out: {} },
    ],
  },
  {
    id: 'zx_in_out',
    trigger: 'explore',
    poi: 'zx_in',
    nodes: ['zhuxin'],
    priority: 10,
    title: '洞口',
    text: '洞口外面是斷口：碎石，風，和一點光。',
    choices: [
      { text: '走出去。', out: { effects: [placeAt(DZ_MOUTH)] } },
      { text: '再待一會兒。', out: {} },
    ],
  },
  {
    id: 'zx_out_out',
    trigger: 'explore',
    poi: 'zx_out',
    nodes: ['zhuxin'],
    priority: 10,
    title: '透光的洞',
    text: '牆上裂開了一道口子，光從外面照進來，黃黃的，落在石階上。\n\n外面有沙沙的聲音。',
    choices: [
      {
        text: '鑽出去。',
        out: {
          before: true,
          text: (s) =>
            flag(s, 'zx_through')
              ? ''
              : '你從口子裡鑽了出來。\n\n回頭看，那根石柱從你腳邊往東南躺過去，躺了幾十里。你在裡面，走了還不到半個時辰。\n\n裡面的路，比外面短。',
          effects: (s) => [placeAt(TJ_MOUTH), ...(flag(s, 'zx_through') ? [] : [['flag', 'zx_through'], ['insight', 1], ['sysexp', 20], ['log', '從柱心裡一直走到了天腳']])],
        },
      },
      { text: '再待一會兒。', out: {} },
    ],
  },
  {
    id: 'tj_hole_in',
    trigger: 'explore',
    poi: 'tj_hole',
    nodes: ['tianjiao'],
    priority: 10,
    title: '柱身上的洞',
    text: '柱身上裂開了一道口子，裡頭黑沉沉的，往東南去。',
    choices: [
      { text: '鑽進去。', out: { effects: (s) => [placeAt(CORE_OUT), ...(flag(s, 'zx_in') ? [] : [['flag', 'zx_in'], ['insight', 1], ['sysexp', 20], ['log', '倒下的天柱是空的，裡面鑿著石階']])] } },
      { text: '走開。', out: {} },
    ],
  },
  {
    // the stair, and who climbed it
    id: 'zx_names_read',
    trigger: 'explore',
    poi: 'zx_names',
    nodes: ['zhuxin'],
    title: '牆上的石階',
    text: (s) =>
      flag(s, 'zx_names_seen')
        ? '石階一級一級橫著往前去，每一級旁邊，都刻著一個名字。'
        : '石階鑿在牆上，橫著。每一級都磨得中間凹了下去。\n\n你歪著頭看了一會兒，看出來了：每一級旁邊，都刻著一個名字。',
    choices: [
      {
        text: '一個一個看過去。',
        out: {
          before: true,
          text: (s) =>
            flag(s, 'zx_names_seen')
              ? '你又看了一段。有一個名字，刻完以後又被人仔細描過一遍，旁邊另有一個，筆跡一樣。兩個名字，刻在同一級上。'
              : join([
                  '走上一級，刻一個。\n\n前面的那些，字你一個也不認得；越往前走，字的樣子越像你認得的字。有的刻得深，有的刻得淺，有一個旁邊還畫了一隻鳥。',
                  '你一直走到了最後一個。\n\n它只刻了一半。',
                  '後面的石階，一級一級，還是新的，沒有人踩過。',
                  voice(s, '叮——統計完畢：四千九百一十二個，又半個。\n\n叮——在這以前，上天是用走的。', '「從前，上天是用走的。」玄微說，「一個一個，自己走上去的。」\n\n他看著那半個名字。\n\n「刻到一半，」他說，「那一夜就到了。」'),
                ]),
          effects: (s) => [['hours', 1], ...(flag(s, 'zx_names_seen') ? [['mind', 1]] : [['flag', 'zx_names_seen'], ['insight', 3], ['mind', 3], ['sysexp', 40], ['log', '柱心的石階上刻著名字：從前，上天是用走的']])],
        },
      },
      { text: '走開。', out: {} },
    ],
  },
  {
    // rings worn into the wall; and what they are, once you know what the sky is
    id: 'zx_rings_look',
    trigger: 'explore',
    poi: 'zx_rings',
    nodes: ['zhuxin'],
    title: '一圈一圈的印子',
    text: (s) =>
      join([
        '走到這裡，牆上多了一種印子：很細，很密，一圈一圈，繞著柱子往前去。',
        '不是鑿的。像是有什麼東西，在這根柱子上捲過很多很多年，捲出來的。',
        flag(s, 'zx_axis') ? '紙要有軸。' : null,
      ]),
    choices: [
      {
        text: '「捲在上面的……」',
        show: (s) => skyTouched(s) != null && !flag(s, 'zx_axis'),
        out: {
          text: (s) =>
            join([
              '你想起天腳那一片，一道褶子壓著一道褶子，像一捲鬆開了的東西。',
              voice(s, '叮——本系統有一個推論。\n\n書，在訂成冊以前，是捲起來的。捲起來的書，正中有一根軸。\n\n叮——推論完畢。本系統不想再推下去了。', '「我們那時候的書，是捲起來的。」玄微慢慢地說，「一捲，一根軸。看的時候攤開，不看的時候捲上。」\n\n「紙，要有軸。」\n\n他把手放在牆上——你的手，跟著抬了起來。\n\n「軸斷了。」他說。') ||
                '書在訂成冊以前，是捲起來的。捲起來的書，正中有一根軸。\n\n紙要有軸。軸斷了。',
            ]),
          effects: [['flag', 'zx_axis'], ['insight', 4], ['mind', 2], ['sysexp', 40], ['log', '天柱是一根軸：天，本來是捲在上面的']],
        },
      },
      { text: '走開。', out: {} },
    ],
  },

  // ── 大荒隅: how far it has come ──
  {
    id: 'dh_marks_read',
    trigger: 'explore',
    poi: 'dh_marks',
    nodes: ['dahuang'],
    title: '量天的石頭',
    text: (s) =>
      join([
        '一塊立著的大石頭，背風的一面，刻著一行一行的字。一行一個筆跡：',
        '「天元六百年，天腳在此西北五十里。」\n「天元一千二百年，四十一里。」\n「天元一千八百年，三十一里。」\n「天元二千四百年，二十里。」\n「天元三千年，九里。」',
        ...(tqOf(s)?.marks || []).map((y) => `「${yearWords(y)}，${skyFoot(y)}。」——這一行，是你刻的。`),
        flag(s, 'dh_marks_seen') ? null : '最後一行底下，空著很大一塊。',
      ]),
    choices: [
      {
        text: '往西北走一趟，量一量，添上一行。',
        need: (s) => {
          const last = (tqOf(s)?.marks || []).slice(-1)[0];
          return last != null && yearNow(s) - last < 20 ? '上一行才刻了沒幾年' : null;
        },
        out: {
          before: true,
          text: (s) =>
            join([
              `你往西北走了一趟，又走回來，在底下刻上了一行：\n\n「${yearWords(yearNow(s))}，${skyFoot(yearNow(s))}。」`,
              (tqOf(s)?.marks || []).length
                ? '你退了兩步，看著那幾行字。一行比一行近。'
                : voice(s, '叮——六百年，十里上下。最近這一行，快了一點。\n\n叮——本系統建議宿主，不要把這件事告訴太多人。', '玄微看著那幾行字，算了很久。\n\n「它還在往下。」他說，「一開始慢，後來快了一點。」') || '六百年，十里上下。它還在往下。',
            ]),
          effects: (s) => [
            (x) => {
              (tqState(x).marks ||= []).push(yearNow(x));
            },
            ['hours', 8],
            ...(flag(s, 'dh_marks_seen') ? [['mind', 1]] : [['flag', 'dh_marks_seen'], ['insight', 2], ['sysexp', 25], ['log', '大荒隅有人一代一代量著天：它還在往下']]),
          ],
        },
      },
      { text: '走開。', out: {} },
    ],
  },
  {
    // 杞人: he was right
    id: 'tq_qi',
    trigger: 'explore',
    nodes: ['dahuang', 'xilu', 'luoxing'],
    once: true,
    title: '一把傘',
    text: '大石頭背後坐著一副骨頭，靠著石頭，坐得端端正正。衣服的料子還好，樣子是你沒有見過的樣子。\n\n他膝上橫著一把傘，傘面已經沒有了，只剩傘骨。\n\n身邊的石頭上刻著幾行字：\n\n「杞國人某。\n自幼憂天之將墜，鄉里皆笑。\n年五十，棄家西行，來看一眼。\n看見了。」',
    choices: [
      {
        text: '看看最底下那一行。',
        out: {
          text: '最底下還有四個字，刻得特別深，特別用力：\n\n「我早說過。」\n\n你在他旁邊坐了一會兒，把那把傘重新撐開，插在他身後的石縫裡。',
          effects: [['mind', 5], ['insight', 1], ['sysexp', 20], ['flag', 'tq_qi_met'], ['log', '在大荒遇見一位杞國人：天真的塌下來了']],
        },
      },
    ],
  },
  {
    // 蠹穴: what they eat
    id: 'dx_bite',
    trigger: 'explore',
    nodes: ['duxue'],
    cooldown: 60,
    title: '沙沙的聲音',
    text: (s) =>
      variant(s, [
        '頭頂上沙沙地響。一片薄薄的東西打著轉飄下來，落在你手心裡，黃的，只有指甲那麼大。\n\n上面有半個字。字的邊上，是一排很小很小的牙印。',
        '你站在一個洞底下，抬頭看。洞的邊上趴著一個小小的影子，正在吃。它吃得很慢，很認真，一口，一口。\n\n它吃的是一個「年」字。吃到最後一筆，停了停，好像不太喜歡，挪到旁邊去了。',
      ]),
    choices: [
      {
        text: '「書，也是會被蟲吃的。」',
        show: (s) => !flag(s, 'dx_seen'),
        out: {
          text: (s) =>
            join([
              '你仰著頭，看了很久。',
              voice(s, '叮——本系統查閱了所有關於天的典籍。沒有一本提到過，天會被蟲吃。', '「它吃的，是誰的那一行？」玄微說。\n\n沒有人答得出來。被吃掉的字，就是沒有了。') || '被吃掉的字，就是沒有了。不知道那是誰的。',
            ]),
          effects: [['flag', 'dx_seen'], ['insight', 2], ['sysexp', 20], ['log', '蠹穴：有東西在吃天上的字']],
        },
      },
      {
        text: '輕輕吹一口氣。',
        out: {
          text: (s) => variant(s, ['那半個字飄了起來，散成了一小撮灰。', '那個小小的影子縮了一下，沒有鬆口。\n\n你走遠了，還聽得見它在吃。']),
          effects: [['mind', 1]],
        },
      },
    ],
  },
  {
    // the same wind, in and out
    id: 'zy_breath',
    trigger: 'explore',
    nodes: ['zhuyin'],
    cooldown: 60,
    title: '一進一出',
    text: (s) =>
      s.tod < 12
        ? '風從牠那邊來，貼著地，冷的。它吹過你，往南邊去了，一直吹到峽谷外面。草都朝著一個方向倒。\n\n過了很久，風停了。又過了很久，才吹第二口。'
        : '風從牠那邊來，熱的，帶著石頭的味道。它吹過你，往南邊去了。\n\n你忽然明白過來：這不是風。',
    choices: [
      { text: '跟著它，一呼，一吸。', out: { text: '你在石頭上盤腿坐下，學著牠的樣子，把一口氣吸得很長，很長，再慢慢地吐出去。\n\n一整個下午，你只呼吸了四十次。', effects: [['hours', 6], ['mind', 2], ['insight', 1], ['hp', 0.6], ['mp', 0.6]] } },
      { text: '走開。', out: {} },
    ],
  },

  // ── 天腳: 3.0 comes to its end here ──
  {
    id: 'tj_sky_touch',
    trigger: 'explore',
    poi: 'tj_sky',
    nodes: ['tianjiao'],
    once: true,
    priority: 12,
    title: '天腳',
    steps: {
      start: {
        text: '你走到了。\n\n天在這裡碰到了地。\n\n它從你頭頂上斜斜地下來，到了你面前，就落在草上，一道褶子壓著一道褶子，像一床沒有疊好的被子。再往前，就沒有地方了。\n\n沒有風。那個沙沙的聲音，是從它裡面傳出來的。',
        choices: [{ text: '伸出手。', out: { next: 'touch' } }],
      },
      touch: {
        text: (s) =>
          join([
            '你伸出手。',
            '它有一點粗，有一點軟，按下去，沙的一聲。',
            voice(s, '叮——材質分析：楮皮，麻，藤。\n\n叮——本系統重新分析一次。楮皮，麻，藤。\n\n……\n\n叮——是紙。', '玄微很久沒有說話。\n\n「……是紙。」') || '你站了很久，才敢相信自己的手。\n\n是紙。',
          ]),
        choices: [{ text: '湊近了看。', out: { next: 'words' } }],
      },
      words: {
        text: (s) =>
          join([
            '紙的那一面，透著墨。\n\n字很大，一個就有一扇門那麼寬，全是反的。',
            `你一個一個往回認，認了很久，認出來幾個：「台階」，「婚書」，「作罷」。${flag(s, 'lin_breakup_seen') ? '\n\n這幾句話，你聽過。那一天，你就站在人群裡。' : ''}`,
            voice(s, '叮——比對結果：命簿。\n\n叮——存放位置：天上。\n\n……叮——不是比方。', '「我說過，天上攤著一本書。」玄微說。\n\n「我一直以為，那是一個比方。」') || '命簿。\n\n人人都說，命寫在天上。原來，不是一個比方。',
          ]),
        choices: [{ text: '找一找自己的那一頁。', out: { next: 'own' } }],
      },
      own: {
        text: (s) => ownPageText(s),
        choices: [{ text: '（褶子的最底下，有一行字是濕的。）', out: { next: 'wet' } }],
      },
      wet: {
        text: (s) =>
          join([
            '褶子的最底下，貼著地的地方，有一行字是濕的。剛寫上去，墨還在往下淌。',
            '你趴在地上，從反面往回認。別的都糊了，只有兩個字看得清：',
            '「退婚」',
            voice(s, '叮——這兩個字，本系統的資料庫裡有三千年份的。\n\n叮——日期：不詳。地點：不詳。\n\n叮——墨是新的。', '「又是這一筆。」\n\n你問他：是舊的，還是新的？\n\n「墨是濕的。」玄微說。他沒有再說別的。') || '你想起了青石鎮的那個台階。可是墨，是新的。',
          ]),
        choices: [
          {
            text: '站起來。',
            out: {
              text: (s) =>
                join([
                  '你站起來，往回看。',
                  '倒下的石柱從你腳邊往東南躺過去，躺過荒原，躺過那些落下來的星，一直躺到不周山的腳下，躺到一扇關著的門底下。',
                  '門裡有一個人。這些字，他看了三千年。',
                  voice(s, '叮——門還沒有開。\n\n叮——本系統建議宿主：不急。', '「門還沒有開。」你說。\n\n「不急。」玄微說，「三千年都等了。」') || '門還沒有開。不急。',
                ]),
              effects: [
                (s) => {
                  tqState(s).sky ??= s.day;
                },
                ['flag', 'tq_sky'], ['insight', 6], ['mind', 6], ['sysexp', 120],
                ['log', '走到天腳，伸手摸到了天：是紙。命簿，真的攤在天上'],
              ],
            },
          },
        ],
      },
    },
  },
  {
    id: 'tj_sky_again',
    trigger: 'explore',
    poi: 'tj_sky',
    nodes: ['tianjiao'],
    title: '天',
    text: (s) =>
      join([
        variant(s, ['天還在這裡，一道褶子壓著一道褶子。', '你把手放上去。它是涼的，隔著很遠很遠的地方，有一點沙沙的聲音。']),
        s.day - (skyTouched(s) ?? s.day) > 30 ? '最底下那一行字，已經乾了。' : '最底下那一行字，還沒有乾。',
      ]),
    choices: [
      { text: '再看一眼自己的那一頁。', out: { text: (s) => ownPageText(s), effects: [['hours', 1], ['mind', 1]] } },
      { text: '走開。', out: {} },
    ],
  },
  {
    // 雲娘's letter (she tells you of it once you have been here: houmen.js yn_talk)
    id: 'tj_letter_read',
    trigger: 'explore',
    poi: 'tj_letter',
    nodes: ['tianjiao'],
    title: '正著的字',
    text: (s) =>
      join([
        '在一道褶子裡，你找到了她說的那塊地方。',
        '別的字都是反的。這一行是正的：有人從這一面，寫上去的。筆畫圓圓的，跟路口那塊石頭上的一樣：',
        '「水還熱著。」',
        flag(s, 'tj_print_seen') ? '旁邊那個印子還在。' : null,
      ]),
    choices: [
      {
        text: '看看旁邊。',
        show: (s) => !flag(s, 'tj_print_seen'),
        out: {
          text: (s) =>
            join([
              '字的旁邊，有一個很淺的印子，圓圓的，往這一面凸出來。\n\n是有人從那一面，拿指頭按的。',
              voice(s, '叮——偵測到壓痕一處。來自紙的另一面。\n\n叮——本系統建議：暫時不要告訴任何人。', '「先別告訴她。」玄微說。\n\n「為什麼？」\n\n「還不知道，」他說，「是誰的指頭。」') || '你站在那裡看了很久，沒有伸手去碰。',
            ]),
          effects: [['flag', 'tj_print_seen'], ['insight', 2], ['sysexp', 25], ['log', '雲娘寫在天上的那一行字旁邊，有一個從那一面按過來的指印']],
        },
      },
      { text: '走開。', out: {} },
    ],
  },
];

/** What the stones' next line says: how far off the sky's foot is by a year (九里 in 三千年, and nearing). */
function skyFoot(y) {
  const steps = Math.max(0, 900 - Math.round((y - 3000) * 1.7));
  if (steps <= 0) return '已在此';
  const li = Math.floor(steps / 100);
  const bu = Math.round(((steps % 100) / 100) * 300);
  return `${li ? `${cnWhole(li)}里` : ''}${bu ? `${li && bu < 100 ? '零' : ''}${cnWhole(bu)}步` : ''}`;
}

/** Your own page, found with your hand on the sky: by what has become of it (docs/3.0天傾做法.md 七). */
function ownPageText(s) {
  const him = (his) => (awake(s) ? his : '');
  switch (ownPit(s)) {
    case 'wash':
      return join(['你的手，往旁邊挪了挪。', '手碰到的那一塊，是空白的。你把手拿開，它還是空白的；挪到哪裡，哪裡就是空白。', '乾乾淨淨，一點墨也沒有。像水洗過的。', him('「你把它洗得很乾淨。」玄微說。')]);
    case 'keep':
      return join(['你把手放在紙上，等著。', '手心底下，慢慢浮出來兩個字：', '「飛升」', '墨是乾的。這兩個字底下，什麼也沒有。', him('「留著的那一頁，」玄微說，「就寫到這裡。」')]);
    case 'write':
      return join(['手心底下有四個字：', '「一介散修」', '不是你寫的那一行。你寫的那一行，在旁邊。\n\n這一行是照著描的，筆畫一筆一筆，有輕有重；底下還有一行，再底下，又是一行。一行比一行像。', '像是有人，在照著學。', him('玄微沒有說話。你覺得他在數。')]);
    case 'open':
      return join(['你把手放上去，手心一片冰涼。', '拿開一看，墨是濕的，沾了一手。', '你那一頁還沒有寫完。字在紙的那一面，一筆一筆地，往外洇。']);
    default:
      return join(['你找了很久。', '別的地方都有字，只有一塊沒有，方方正正的，比旁邊都新。', '那就是你的。它還是一頁白紙。', him('「從你墜崖那天起，」玄微說，「就是這樣了。」')]);
  }
}
