// 擺渡人 (2.2「擺渡人」, docs/2.2擺渡人做法.md 二; world/ferryman.js): the old ferryman of the 大江, the old man
// fishing on 江心洲, and the eye under the river are one — the ferryman of the 天河, who fell with the piece of it that
// broke off (the 大江) and has ferried on it these three thousand years. What gives him away: the pole in his boat (the
// old fisher's own), the god under the red cloth of 龍王廟 (a 鰲, not a dragon), the night of 甲子七夕 when the river
// runs backwards and he stands at his bow looking west, and the swirl that ate the brush on the night of the blood moon.
// With three, on his boat, he tells you himself; with one, you can ask. What he will not say (whose the hand is, what is
// behind the gate, whether the 天河 can be joined again) is 第四章's. At the end: when you are ready, he will take you
// down into 歸墟 (2.3).
//
// 甲子七夕 (天元三千零六十年七月初七): the river runs backwards from dusk to dawn. On a shore of it that night (白鶴渡,
// 鶴歸渡, 江心洲, 江口: world/explore.js starts jz_river), you see it; on his pier, he will not row. ((3.1) The times
// after that, every sixty years: jiazi.js.)

import { flag, variant } from '../helpers.js';
import { cluesOf, hasClue, gainClue, sawSwallow, ferryTold, mayAsk, JIAZI_SHORES, hoursToJiaziDawn, jiaziNight, jiaziNow } from '../../world/ferryman.js';
import { SIT, besideHim } from './jiazi.js';
import { lookAgain } from './dao.js';

/** How far the system has come (0: none bound). */
const sysLv = (s) => (s.sys?.bound ? s.sys.lv || 0 : 0);
/** The system has woken and remembers its name (content/events/chapter.js sys_awaken): it speaks as 玄微. */
const awake = (s) => flag(s, 'sys_awakened');
/** On his boat, the crossing under way (a ride's 'cross' is taken once the story is done)? */
const riding = (s) => !!s.world?.cross;
const join = (parts) => parts.filter(Boolean).join('\n\n');

// ── on his boat: the pole; and with three of the four, he says it ──

/** The old fisher's pole, in the ferryman's boat (you have met the old man on 江心洲). */
const POLE =
  '船艙邊上橫著一根青竹竿子，竹節上有一道裂紋。你看了一眼，又看了一眼。\n\n江心洲上那個釣魚的老翁，手裡就是這一根青竹。連那道裂紋都一樣。\n\n老船夫只管搖櫓，像是沒看見你在看什麼。';

/**
 * A ride on his boat (each pier's choices: content/events/ferry.js, zhongzhou.js, wuhai.js): the ride's own effects,
 * and then — the pole, if you know the old fisher's; and, with three of the four, the story told before the boat puts in.
 */
export function rideFx(base) {
  return (s) => [
    ...base,
    ...(flag(s, 'isle_fisher_met') && !hasClue(s, 'pole')
      ? [
          (x, ctx) => {
            gainClue(x, 'pole');
            ctx.pole = true;
          },
        ]
      : []),
    (x, ctx) => {
      if (!ferryTold(x) && cluesOf(x).length >= 3) ctx.goto = 'ferry_tells';
    },
  ];
}

/** A ride's words, and the pole if it was seen just now. */
export function rideText(text) {
  return (s, ctx) => join([typeof text === 'function' ? text(s, ctx) : text, ctx?.pole ? POLE : '']);
}

/** 「老人家，你到底是誰？」— with any one of the four seen, at any of his piers. */
export const ASK = {
  text: '「老人家，你到底是誰？」',
  show: mayAsk,
  out: {
    text: '你問出口的時候，自己也覺得這話問得奇怪。\n\n老船夫正在點旱煙。火摺子在他手裡亮了一下，滅了。',
    goto: 'ferry_tells',
  },
};

/**
 * (2.3) 「老人家，帶我下歸墟。」— at any of his piers, once he has told you who he is: his last trip down
 * (content/events/xu.js xu_last). Once you have been down and come back up, 歸墟 knows you, and you go down yourself
 * from the rim's edge: he does not go down again.
 */
export const DOWN = {
  text: '「老人家，帶我下歸墟。」',
  show: (s) => ferryTold(s) && s.vars?.xu?.up == null,
  out: {
    text: '你說出口的時候，他沒有回頭。他把旱煙在船舷上磕了磕，磕了很久。',
    goto: 'xu_last',
  },
};

/**
 * (3.0) Where the water goes, and where the sky does: once you have been down to 歸墟 and come up again, or stood before
 * the gate on 不周山 (「水往東南流，天往西北倒」, docs/3.0天傾做法.md 二).
 */
export const TILT = {
  text: '「水都往東南流。天呢？」',
  show: (s) => ferryTold(s) && !flag(s, 'ferry_tilt') && (s.vars?.xu?.up != null || flag(s, 'tianmen_seen')),
  out: {
    text: '老船夫把竿子插在船頭，抬起頭，看了看西北邊。\n\n「水往東南流，」他說，「天往西北倒。」\n\n「倒？」\n\n「撐天的柱子，斷了一根，在北原。這一邊，斷口朝天，人人都看得見。」他說，「倒下去的那一截，在山的那一邊。天，就跟著它一起，躺下去了。」\n\n「您去過？」\n\n「老頭子只走水路。」他把旱煙點上，「那邊沒有水。」',
    effects: [['flag', 'ferry_tilt'], ['insight', 1], ['sysexp', 10], ['log', '擺渡人說：水往東南流，天往西北倒。撐天的柱子，倒在北原不周山的那一邊']],
  },
};

/** What he says of the ones you have seen. */
function seenLines(s) {
  const out = [];
  if (hasClue(s, 'pole')) out.push('「你看見那根竿子了。」');
  if (hasClue(s, 'statue')) out.push('「龍王廟的紅布，你掀了。」');
  if (hasClue(s, 'jiazi')) out.push('「甲子那一夜，你在江邊。」');
  if (sawSwallow(s)) out.push('「血月那一夜，你在白鶴渡，看著江把那支筆吞了下去。」');
  else if (hasClue(s, 'swallow')) out.push('「錢半仙那本書，你讀了。他那一眼看見的撐竿的，是我。」');
  return out.join('\n');
}

const told = (s) => [
  (x) => {
    (x.vars.ferry ||= { clues: {}, told: null }).told = x.day;
  },
  ['flag', 'ferry_told'],
  ...(s.sys?.bound && !(s.sys.frags || []).includes('frag_river') ? [['frag', 'frag_river']] : []),
  ['insight', 3],
  ['mind', 3],
  ['sysexp', 60],
  ['log', '老船夫說：他是擺渡的。原本，擺的是天河'],
];

const TELLS = {
  id: 'ferry_tells',
  trigger: 'scheduled',
  title: '擺渡的',
  steps: {
    start: {
      text: (s) =>
        join([
          riding(s)
            ? '船到江心，老船夫把櫓停了。\n\n船沒有往下游漂。江水從兩邊流過去，船停在江心，像是釘在了那裡。\n\n「你找了老頭子很久了。」他說。'
            : '老船夫沒有答話。他把旱煙在船舷上磕了磕，磕了很久，才把它插回腰帶上。\n\n「你看見了幾樣東西。」他說。',
          seenLines(s),
          `他把斗笠摘了下來。斗笠底下是一張很普通的臉，眼睛卻亮得嚇人。\n\n你見過這雙眼睛。${
            flag(s, 'isle_fisher_met') ? '江心洲上，那個釣魚的老翁。' : '第一回過江的時候，江底下那隻比山還大的眼睛，睜開來，看了你一眼。'
          }`,
          '「我是擺渡的。」他說，「原本，擺的是天河。」',
        ]),
      choices: [
        { text: '「天河？」', out: { next: 'river' } },
        { text: '等他說下去。', out: { next: 'river' } },
      ],
    },
    river: {
      text: (s) =>
        join([
          '「你腳底下這條江，是天河斷下來的那一截。」',
          '他拿那根青竹竿子，點了點江面。江水在竿子邊上分開，又合上。',
          '「天河是用渡的，不是用飛的。所以這條江，誰也飛不過去——在它頭上飛的，它不讓。」',
          '「天河的水，洗得掉墨。」',
          sawSwallow(s)
            ? '「那一夜你看見了。那支筆落到江上，落一筆，它吞一筆。」'
            : (s.vars.night?.eaten || 0) > 0
              ? `「血月那一夜，那支筆落到白鶴渡的江面上，它吞了${s.vars.night.eaten}筆。」`
              : '',
        ]),
      choices: [{ text: '「江底下那隻眼睛……」', out: { next: 'eye' } }],
    },
    eye: {
      text: (s) =>
        join([
          '「是我。」',
          '他說得很平常，像在說今天的魚不多。',
          '「江底下那隻眼睛，江心洲上釣魚的那個，渡口抽旱煙的這個——都是我。一條江，從這頭到那頭，老頭子總得有幾個地方歇腳。」',
          hasClue(s, 'statue') ? '「龍王廟裡那一尊，」他笑了一聲，「是漁民照著我刻的。刻得不像。」' : '',
          `「我原本的樣子，是一頭鰲。海的東邊有一座島，島底下睡著的那個，是我的同族。${flag(s, 'ab_seen') ? '你去過了。' : ''}」`,
        ]),
      choices: [
        { text: '「接天城的渡碑上，刻著三千七百二十一人。」', show: (s) => flag(s, 'read_stele_ferry'), out: { next: 'ferry' } },
        { text: '「你渡過誰？」', out: { next: 'ferry' } },
      ],
    },
    ferry: {
      text: join([
        '「天河一甲子垂下來一回，垂到西海上。那一夜，有道的人坐上我的船，從海上溯著河往上走，走到天上去。」',
        '「三千七百二十一個。」他說，「一個一個，都是我渡過去的。」',
        '「築基以下，老頭子不載——那不是老頭子的規矩，是天河之渡的規矩：只渡有道的人。」他看了你一眼，「規矩是死的。只是守了這麼多年，改不掉了。」',
      ]),
      choices: [{ text: '「天河斷的那一夜呢？」', out: { next: 'night' } }],
    },
    night: {
      text: join([
        '「那一夜也是七月初七。天河該垂下來的日子。」',
        '「我在船頭站了一夜。它沒有垂下來。天亮的時候，我說：渡不過去了。」',
        '「然後它斷了。斷下來的那一截，掉進了人間，我跟著它掉了下來。掉下來以後，它就成了這條江。」',
        '「我就在這條江上，接著擺渡。從這岸擺到那岸，從上游擺到江口。擺了三千年。」',
      ]),
      choices: [{ text: '「三千年，你在等什麼？」', out: { next: 'xuanwei' } }],
    },
    xuanwei: {
      text: (s) =>
        join([
          '「接天城最後一個星官，叫玄微。」',
          '「天河斷的時候，他十九歲。他在空城裡守了三年，往東走，往北走，又到中州教人看星星——後來的事，你比我清楚。」',
          '「他最後一程，坐的是我的船。順著江，一直坐到海的盡頭。一路上，一句話也沒說。」',
          '「到了江心，他把一頁紙交給我。他說：有一天，會有一個不在書上的人，坐你的船。」',
          (s.sys?.frags || []).includes('frag_river')
            ? '「江心洲上，我跟你說那頁紙是從江裡撈上來的。」他笑了笑，「是他交給我的。」'
            : s.sys?.bound
              ? '他從懷裡摸出一個油布小包，丟給你：「本來早該給你的。」'
              : '',
          awake(s) && sysLv(s) >= 7
            ? '……\n\n很久很久，玄微才開口。聲音很輕，像是怕吵醒了誰。\n\n「……它認得我。」'
            : sysLv(s) >= 5
              ? '叮——……\n\n系統響了一聲，就沒有下文了。'
              : '',
        ]),
      choices: [{ text: '「他在海的盡頭下了船。後來呢？」', out: { next: 'end' } }],
    },
    end: {
      text: join([
        '「江往東流，流進海裡。海的盡頭，叫歸墟。天河的水，在那裡一點一點流盡。」',
        '「後來的事，」他把斗笠戴了回去，「等你準備好了，老頭子帶你下去看。」',
        '你還想問。那隻手是誰的；天門後面有什麼；天河，還接不接得回去。',
        '他搖搖頭：「老頭子只是個擺渡的。」',
      ]),
      choices: [
        {
          text: (s) => (riding(s) ? '船又動了。' : '「我記下了。」'),
          out: {
            text: (s) =>
              riding(s)
                ? '他拿起櫓，搖了一下。停在江心的船，又順著水走了。\n\n一路上誰也沒有說話。船頭輕輕一震，靠岸了。老船夫把纜繩往木樁上一套，打了個結：「到了。」'
                : '他重新點上旱煙，吸了一口：「要過江，就上船。不過江，就別擋著老頭子曬網。」',
            effects: told,
          },
        },
      ],
    },
  },
};

// ── 龍王廟: under the red cloth, a 鰲 ──

/** What it says, lifted (and, with the 龍涎 at its mouth now, that it hangs there still). */
export const CLOTH = (s) =>
  join([
    '你伸手掀開了紅布。',
    '廟祝在身後「哎」了一聲，沒有攔。',
    '紅布底下不是龍。是一頭鰲：背上的殼刻得像一座小島，脖子伸得很長，頭朝著西邊，像是在望著什麼。木頭被香火熏得發黑，只有一雙眼睛是亮的——不知道是誰拿什麼東西鑲上去的。',
    '「龍王爺的樣子，誰也沒見過。」廟祝說，「我太爺爺那一輩，有人在江口看見它浮上來一回：背上的殼比船還大，看了岸上的人一眼，又沉下去了。他們就照著刻了。刻好了，又覺得不像龍王爺，不敢讓人看，就披上了紅布。」',
    flag(s, 'lw_longxian') ? '你想起神像嘴角的那一滴。原來是從它嘴裡流下來的。' : '',
    flag(s, 'ab_longxian') || flag(s, 'ab_seen') ? '鰲背島的那一頭，頭朝著東邊。這一尊，頭朝著西邊。' : '',
    flag(s, 'isle_fisher_met') ? '那雙鑲上去的眼睛，你在哪裡見過。很亮，亮得嚇人。' : '',
  ]);

export const clothFx = [(x) => gainClue(x, 'statue'), ['sysexp', 15], ['log', '掀開龍王廟神像的紅布：底下是一頭鰲']];

const STATUE = [
  {
    id: 'lw_statue',
    trigger: 'explore',
    poi: 'lw_shrine',
    nodes: ['longwang'],
    // (below 龍涎 and the 廟祝's word of 夔: they come first; it comes again a month on, if you left the cloth alone)
    priority: 3,
    cooldown: 30,
    cond: (s) => !hasClue(s, 'statue'),
    title: '龍王廟',
    text: '你上了一炷香。神像披著紅布，紅布的邊上露出一截黑黑的東西，像石頭，又像木頭。\n\n廟祝在擦供桌，看見你在看神像，手停了一下。',
    choices: [
      { text: '掀開紅布看看。', out: { text: CLOTH, effects: clothFx } },
      { text: '不動它。', out: { text: '你對著神像拜了一拜，退了出去。' } },
    ],
  },
];

// ── 甲子七夕: the river runs backwards ──

/** What the river is doing where you stand. */
const SHORE_SIGHT = {
  crane_ferry:
    '天黑下來的時候，江水停了。\n\n不是慢下來，是停了：江面平得像一塊鏡子，倒映著天上的星。然後，它倒著流了起來——往上游，往西。\n\n江面上漂著的蘆葦、斷木、一盞不知道誰放的河燈，全都掉了個頭，往上游漂。渡口的白鶴一隻也沒睡，站在淺水裡，伸長了脖子朝西邊望。',
  heguidu:
    '天黑下來的時候，江水停了。\n\n然後，它倒著流了起來——往上游，往西。棧橋底下的水，嘩嘩地往回淌，淌過那塊「鶴歸」碑的影子。\n\n茶棚裡的人都跑到岸邊來看。有個老人說：「六十年前也是這樣。我那時候，才這麼高。」',
  river_isle:
    '天黑下來的時候，江水停了。\n\n然後，它倒著流了起來——往上游，往西。沙洲兩邊的水換了方向，蘆葦全都朝西邊倒，像一片在磕頭的人。\n\n石頭上，那個釣魚的老翁站著。他沒有釣魚，竿子擱在腳邊；釣線垂在水裡，往上游飄。',
  jiangkou:
    '天黑下來的時候，江水停了。\n\n黃的江水和青的海水分開的那一道線，往上游挪了一步。又一步。整條江倒著流了起來，海水跟在後面，一直灌進江裡去。\n\n漁民們把船拖上了岸，誰也不敢下水。',
};

/** The ferryman (or, on the sandbar, the old fisher): at his bow all night, looking west, not rowing. */
const HIM = {
  crane_ferry: '渡口那條船上，老船夫站在船頭，望著西邊。他手裡拿著櫓，一夜沒有划。',
  heguidu: '老船夫的船泊在棧橋頭。他站在船頭，望著西邊，一夜沒有划槳。',
  river_isle: '他望著西邊，望了很久很久。',
  jiangkou: '蘆葦邊的短棧橋上，泊著老船夫的船。他站在船頭，望著西邊，一夜沒有划槳。',
};

const byDay = (s) => (s.tod ?? 12) >= 5 && (s.tod ?? 12) < 19;

const JIAZI = [
  {
    id: 'jz_river',
    trigger: 'scheduled',
    title: '甲子七夕',
    effects: [
      (s) => {
        s.vars.jiazi = { ...s.vars.jiazi, seen: s.world?.region ?? s.player.loc, day: s.day };
      },
    ],
    text: (s) => {
      const at = s.vars.jiazi?.seen;
      return join([
        SHORE_SIGHT[at] || SHORE_SIGHT.crane_ferry,
        HIM[at] || HIM.crane_ferry,
        '江心那一段，水底下有一隻眼睛睜開了。比船還大。它沒有看你，也沒有看岸上的任何人——它朝著上游睜著。',
        ferryTold(s)
          ? '他沒有回頭。過了很久，他說：「每六十年，它都想回去一次。」\n\n又過了很久，他說：「我也是。」'
          : '你忽然覺得，他望著的方向，和水底下那隻眼睛望著的方向，是同一個。',
        awake(s)
          ? '「十九歲那年，」玄微說，「我也在等這一夜。整座接天城的燈都亮著，等天河垂下來。」\n\n「它沒有來。」'
          : sysLv(s) >= 5
            ? '叮——偵測到大範圍水氣逆行。……本系統的資料庫裡，有一條很舊的紀錄：一甲子，六十年。'
            : '',
      ]);
    },
    choices: [
      {
        text: '在江邊坐一夜。',
        out: {
          text: '你在江邊坐了一夜。\n\n江水一夜都在往回流，流得很慢，像一個人往回走，走一步，停一停，再走一步。\n\n天快亮的時候，它停了。停了很久。然後，又慢慢地，往東流了。\n\n你覺得心裡有什麼東西，也跟著停了一下，又重新流了起來。',
          effects: (s) => [(x) => gainClue(x, 'jiazi'), ['hours', hoursToJiaziDawn(s)], ['attr', 'wuxing', 1], ['insight', 3], ['mind', 3], ['sysexp', 30], ['log', '甲子七夕，大江倒著流了一夜。你在江邊坐到天亮']],
        },
      },
      {
        text: '看了一會兒。',
        out: { text: '你在岸邊站了一會兒。江水往西流，流得很慢，一點聲音也沒有。', effects: [(x) => gainClue(x, 'jiazi'), ['sysexp', 15], ['log', '甲子七夕，大江倒著流了一夜']] },
      },
    ],
  },
  // at his pier (or by the old fisher's rock) that night: he will not row
  {
    id: 'jz_pier',
    trigger: 'explore',
    poi: ['ferry_pier', 'hg_pier', 'jk_pier', 'isle_fisher'],
    nodes: Object.keys(JIAZI_SHORES),
    priority: 20,
    cond: (s) => jiaziNight(s),
    title: '甲子七夕',
    text: (s) =>
      s.player.loc === 'river_isle'
        ? '老翁站在石頭上，望著西邊。釣竿擱在腳邊。\n\n你走近了，他也沒有回頭。'
        : `老船夫站在船頭，望著西邊。櫓擱在船舷上。\n\n${variant(s, ['「今夜不渡。」他說，頭也沒回。', '你還沒開口，他就說：「今夜不渡。」']).replace('今夜', byDay(s) ? '今天' : '今夜')}`,
    choices: [
      {
        text: '陪他站一會兒。',
        out: {
          before: true,
          text: (s) =>
            !ferryTold(s) ? '你在他身邊站了一個時辰。江水一直往西流。他一句話也沒說。'
              : jiaziNow(s)?.n ? besideHim
                : '你在他身邊站了一個時辰。江水一直往西流。\n\n「每六十年，」他說，「它都想回去一次。」',
          effects: [['hours', 2], ['mind', 2]],
        },
      },
      // (3.1) the later ones may be sat through from here too (the first asked it on the shore, once)
      SIT,
      // (3.1) from 元嬰 on: what his boat does (events/dao.js)
      lookAgain('jiazi'),
      { text: '走開。', out: {} },
    ],
  },
];

export default [TELLS, ...STATUE, ...JIAZI];
