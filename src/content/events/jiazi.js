// (3.1) 甲子七夕, the times after the first (docs/3.1重抄做法.md 四; world/ferryman.js the clock of it, world/jiazi.js the word of
// it). Every sixty years, longer each time, so that one may come to the river by day and find it still going the wrong
// way. On the shore: what it does there, the ferryman at his bow (to one he has told, one thing more each time), a
// lantern to put on the water with a name on it, and sitting there until it stops. The lantern goes as far up the river as
// the river goes, and comes back with it: some days after, he has it for you. (The first: ferryman.js.)

import { cnWhole } from '../../core/calendar.js';
import { flag } from '../helpers.js';
import { JIAZI_SHORES, ferryTold, gainClue, jiaziHours, jiaziNow, jiaziStops, lastJiazi } from '../../world/ferryman.js';

const join = (parts) => parts.flat().filter(Boolean).join('\n\n');
/** The one under way (looked at from any other day: the last, just begun). */
const J = (s) => jiaziNow(s) || { n: Math.max(1, lastJiazi(s)), gone: 0, left: 0 };
/** By day? */
const light = (s) => (s.tod ?? 12) >= 5 && (s.tod ?? 12) < 19;
/** Where you stand on the river. */
const shore = (s) => {
  const at = s.world?.region ?? s.player.loc;
  return JIAZI_SHORES[at] ? at : 'crane_ferry';
};
const onIsle = (s) => shore(s) === 'river_isle';
/** One for each time, the last for all that come after it. */
const at = (list, n) => list[Math.min(n, list.length) - 1];

/** What you have of the n-th (made the moment you see it). */
const mine = (s, n = J(s).n) => ((s.vars.jiazi ||= {}).later ||= {})[n] ||= {};

// ── the river, and the shore ──

/** It begins: a little surer of the way each time. */
const BEGINS = [
  '天黑下來的時候，江水停了。停了一會兒，它倒著流了起來——往上游，往西。',
  '天黑下來的時候，江水停了一停，掉頭往西流了。這一回，它停得很短。',
  '天黑下來的時候，江水沒有停。它直接掉了個頭，往西流。',
  '天還沒有黑透，江水就掉頭了。往西，流得比平時往東還快。',
  '天黑下來的時候，江水往西流了。流得很穩，像一條本來就往西流的江。',
];
const GOING = {
  night: '江水在往西流。滿天的星倒映在江面上，一顆一顆，跟著往上游走。',
  first: '天亮了，江水還在往西流。白天看得清楚：水，是往上游走的。',
  day: '大太陽底下，江水往西流。沒有風，浪頭全都朝著上游。',
};
const river = (s) => {
  const { n, gone } = J(s);
  if (light(s)) return n === 1 ? GOING.first : GOING.day;
  return gone < 2 ? at(BEGINS, n) : GOING.night;
};

/** Who is on the shore, by night and by day: the first time they come to look; after that, fewer and fewer. */
const SHORE = {
  crane_ferry: [
    {
      night: '岸上站滿了人。有從坊市走了三天來的，有專程從中州過江來的；賣茶的搭了棚子，賣河燈的挑著擔子。一個孩子騎在他爹肩上，指著江面喊：「它走錯路了！」',
      day: '岸上的人還沒有散，可是沒有人說笑了。賣茶的棚子空著。一個孩子問他爹：「它怎麼還不停？」他爹沒有答。',
    },
    {
      night: '岸上搭了戲台，鑼鼓敲得比江水還響。有人在堤邊插了一根竹竿，竿子上刻著一道線：上一回停的時辰。',
      day: '戲台還在，沒有人唱了。堤邊那根竹竿的影子，早就走過了上一回停的時辰。看熱鬧的人一個一個往回走，走幾步，又回頭看一眼。',
    },
    {
      night: '岸上沒有棚子，也沒有戲台。幾個老人站在堤上，手裡捏著香。低的地方，有人在往牛車上搬東西，搬得很輕，像怕吵到誰。',
      day: '堤上的香燒完了，牛車都走了。一隻沒有人要的狗坐在渡口，朝著上游叫了一聲，又不叫了。',
    },
    {
      night: '渡口沒有人。靠江的人家早幾天就搬到高處去了，門上掛著鎖。白鶴一隻挨著一隻站在屋頂上，朝著西邊望。',
      day: '渡口沒有人，門上掛著鎖。屋頂上的白鶴站了一夜，一隻也沒有飛走。',
    },
  ],
  heguidu: [
    {
      night: '茶棚的條凳全搬到了岸邊，一壺粗茶漲到五文。有個老人說：「我爺爺就站在這裡看的。他說，天一亮它就停。」',
      day: '茶棚裡沒有人喝茶。有個老人坐在岸邊，太陽曬著他。「我爺爺說，天一亮它就停。」他說。沒有人接話。',
    },
    // (three sticks of incense an hour: the last time, forty-eight)
    {
      night: '茶棚的老闆在岸邊點了一炷香，手邊放著一大把，一炷接一炷地數。「上一回，是四十八炷。」他說。',
      day: (s) => `茶棚的老闆在岸邊數香。「上一回，是四十八炷。」他說，「這一回，第${cnWhole(Math.max(1, Math.floor(J(s).gone * 3)))}炷了。」他手邊的那一把，只剩下幾根。`,
    },
    { night: '有人蹲在渡碑背後刻字，一回刻一行：哪一年，流了多久。最後一行他刻好了年份，停了下來，坐在碑腳下等。' },
    { night: (s) => `茶棚的門板上了鎖。渡碑的背面刻著${cnWhole(Math.min(J(s).n, 7))}行字，一行一個年份，和它流了多久。最底下多了一行，只有年份。` },
  ],
  river_isle: [
    { night: '沙洲兩邊的水換了方向，蘆葦全都朝西邊倒。石頭上，釣魚的老翁站著，竿子擱在腳邊。' },
    { night: '下游的水湧上來，沙洲小了一圈，那條擱淺的破船，船底濕了。石頭上，釣魚的老翁站著，竿子擱在腳邊。' },
    { night: '那條擱淺的破船浮起來了。它慢慢掉了個頭，往上游漂出去三尺，又擱住了。石頭上，釣魚的老翁站著，竿子擱在腳邊。' },
    { night: '沙洲只剩下一線，蘆葦全泡在水裡。那條破船被水托著，船頭朝西，一晃一晃的。石頭上，釣魚的老翁站著，竿子擱在腳邊。' },
  ],
  jiangkou: [
    {
      night: '黃的江水和青的海水分開的那一道線，一步一步往上游挪。漁民們把船拖到了高處，蹲在船邊看。有人說：「魚也跟著走了。」',
      day: '海水跟著江水，往裡灌了一夜。灘比平時寬了三丈，上面躺著來不及走的魚。沒有人去撿。',
    },
    {
      night: '海水跟著江水往裡灌，灘一寸一寸地露出來。孩子們提著燈籠下去撿貝殼，大人在岸上喊他們回來。',
      day: '海退了。灘往外露出半里，露出一隻鐵錨、半條爛掉的船。孩子們要下去撿東西，大人拉著，不讓。',
    },
    {
      night: '海退得很遠，遠得聽不見浪。漁民們站在高處的石頭上，一個一個地數自己家的人。',
      day: '海退得很遠，遠得聽不見浪。露出來的海底曬乾了，裂開了。沒有人下去。',
    },
    { night: '海退得看不見了。水從露出來的海底上流過去，往西。高處的石頭上，漁民們守著一堆火，誰也沒有說話。' },
  ],
};
const people = (s) => {
  const x = at(SHORE[shore(s)], J(s).n);
  const say = (light(s) && x.day) || x.night;
  return typeof say === 'function' ? say(s) : say;
};

/** The ferryman (or, on the sandbar, the old fisher). */
const HIM = {
  crane_ferry: '渡口那條船上，老船夫站在船頭，望著西邊。櫓擱在船舷上。',
  heguidu: '老船夫的船泊在棧橋頭。他站在船頭，望著西邊，櫓擱在船舷上。',
  river_isle: '他望著西邊，沒有看你。',
  jiangkou: '蘆葦邊的短棧橋上，泊著老船夫的船。他站在船頭，望著西邊。',
};
const eye = (s) =>
  light(s)
    ? '江心的水底下，睜著一隻眼睛，比船還大，朝著上游。太陽照到它，它眨了一下。'
    : '江心的水底下，睜著一隻眼睛，比船還大，朝著上游。';

/** To one he has told who he is: one thing more each time. */
const SAID = [
  (s) => (light(s) ? '「上一回，天一亮它就停了。」他說，「這一回，天亮了，它還在走。」' : '「上一回，天一亮它就停了。」他說，「這一回，天亮了，它也不會停。」'),
  () => '「上一回，它走到中午。」他說，「它記得的路，比從前多了。」',
  () => '「它想走到哪裡？」你問。\n\n他想了很久。\n\n「走到有人開門為止。」他說。',
  () => '「它每回多走半天。」他說，「我每回多等半天。」',
  () => '「掉下來的時候，我以為它摔死了。」\n\n江水從船底下往西流過去。\n\n「沒有。」他說，「它在學走路。」',
  () => '「三天。」他說，「走到源頭，剛好三天。」\n\n「到了源頭呢？」\n\n「上面沒有了。」他說，「它站一會兒，再走回來。」',
  () => '「還是三天。」他說，「上一回，我以為它不回來了。」\n\n「它要是不回來呢？」\n\n「那我就不用搖櫓了。」',
];
/** …and once it has got as long as it gets. */
const SAID_AFTER = ['「六十年，」他說，「我打一個盹。它走一趟。」', '「又是三天。」他說，「它不嫌煩，我也不嫌。」', '「它要是會說話，」他說，「也就這一句。」'];
const said = (s, n) => (n <= SAID.length ? SAID[n - 1](s) : SAID_AFTER[(n - SAID.length - 1) % SAID_AFTER.length]);

/** The system; or, awake, 玄微, who takes over the star-watchers' reckoning (望河臺: a line cut for every time it came down). */
const system = (s, n) => {
  if (flag(s, 'sys_awakened')) {
    return n === 1
      ? '「望河臺上的刻線，一甲子一道。」玄微說，「最後一道，刻到一半。」\n\n過了一會兒，他說：「我替他們接著記。這是第二道。」'
      : `「第${cnWhole(n + 1)}道。」玄微說。`;
  }
  if (!s.sys?.bound || s.sys.lv < 5) return '';
  const last = `叮——大江水氣逆行，第${cnWhole(n + 1)}次。上一次，${cnWhole(jiaziHours(n - 1) / 2)}個時辰。`;
  return jiaziHours(n) === jiaziHours(n - 1) ? `${last}這一次，推演結果：相同。……本系統這一次有把握。` : `${last}這一次……推演不出來。`;
};

// ── sitting until it stops ──

/** When it stops, counted from the evening it began. */
const STOPS = ['日頭快到頭頂的時候，它停了。', '天又黑下來的時候，它停了。整整一天一夜。', '第三天早上，它停了。', '第三天入夜，它停了。', '第四天早上，它停了。', '第四天入夜，它停了。'];
const DAWNS = ['', '天亮了，它沒有停。', '天亮了一回，又亮了一回。', '天亮了三回。'];
/** Sat through (told from where you sat down: how many mornings are still to come before it stops). */
const satText = (s) => {
  const { n, left } = J(s);
  const tod = s.tod ?? 12;
  const dawns = Math.max(0, Math.floor((tod + left - 5) / 24) - Math.floor((tod - 5) / 24));
  return join([
    '你在岸邊坐了下來。',
    light(s) ? '' : '夜裡看不清水，只聽得見：一整條江，都在往同一個方向走。',
    DAWNS[Math.min(dawns, 3)],
    `${at(STOPS, n)}停了很久。然後，慢慢地，往東流了。`,
    onIsle(s) ? '老翁撿起竿子，坐了下來，把釣線甩進水裡。' : '老船夫拿起櫓，試了試水。「過江？」他說。',
  ]);
};
const satFx = (s) => {
  const { n, left } = J(s);
  return [
    (x) => { mine(x, n).sat = true; },
    ['hours', left], ['attr', 'wuxing', 1], ['insight', Math.min(6, 3 + n)], ['mind', 3], ['sysexp', 30],
    ['log', `甲子七夕，你在江邊坐著，看大江倒著流，一直坐到它停`],
  ];
};
/** (on his pier too: ferryman.js jz_pier) */
export const SIT = { text: '坐到它停。', show: (s) => (jiaziNow(s)?.n || 0) > 0, out: { before: true, text: satText, effects: satFx } };

/** Standing beside him a while, on his pier: what he does (it is not every time that he says something). */
export const besideHim = '你在他身邊站了一個時辰。江水一直往西流。\n\n他把旱煙遞給你。你吸了一口，嗆得咳了半天。\n\n他笑了一聲，還是沒有回頭。';

// ── a lantern, with a name on it ──

/** Whose name you might write: of those you knew who have gone, the three you were nearest to. */
const goneOnes = (s) =>
  Object.values(s.npcs || {})
    .filter((n) => n.alive === false && n.met && n.name && (n.favor || 0) >= 0)
    .sort((a, b) => (b.favor || 0) - (a.favor || 0) || (b.diedDay || 0) - (a.diedDay || 0))
    .slice(0, 3);

const LIT = '你點著了，放進水裡。\n\n燈晃了一晃，跟著江水，往西漂。';
/** What there is to think of, of some of them, with their lantern going up that river. */
const OF_THEM = {
  qian_banxian: '他說了五十年的書，說的就是這條河怎麼斷的。',
};
const withName = (k) => ({
  text: (s) => `寫上「${goneOnes(s)[k]?.name ?? ''}」。`,
  show: (s) => !!goneOnes(s)[k],
  out: {
    before: true,
    text: (s) => join([OF_THEM[goneOnes(s)[k]?.id], LIT]),
    effects: (s) => {
      const who = goneOnes(s)[k];
      return [(x) => { mine(x).lamp = { name: who?.name ?? null, id: who?.id ?? null }; }, ['mind', 2]];
    },
    next: 'on',
  },
});

/** The first lantern of yours that he has and has not given you yet: which time it was; 0: none. */
const kept = (s) => {
  const later = s.vars?.jiazi?.later || {};
  return Number(Object.keys(later).find((n) => later[n].lamp && later[n].lamp.back == null && s.day >= jiaziStops(Number(n)) + 3)) || 0;
};
const given = (how) => (s) => {
  const n = kept(s);
  return [(x) => { if (n) Object.assign(mine(x, n).lamp, { back: x.day, how }); }, ['mind', 3], ['insight', 1]];
};

const PIERS = ['ferry_pier', 'hg_pier', 'jk_pier', 'isle_fisher'];

export default [
  {
    id: 'jz_again',
    trigger: 'scheduled',
    title: '甲子七夕',
    steps: {
      start: {
        effects: [
          (s) => {
            const now = jiaziNow(s);
            if (now) Object.assign(mine(s, now.n), { at: shore(s), day: s.day });
            gainClue(s, 'jiazi');
          },
        ],
        text: (s) => {
          const { n } = J(s);
          return join([
            river(s),
            people(s),
            HIM[shore(s)],
            eye(s),
            ferryTold(s) ? `他沒有回頭。\n\n${said(s, n)}` : '你忽然覺得，他望著的方向，和水底下那隻眼睛望著的方向，是同一個。',
            system(s, n),
          ]);
        },
        choices: [
          { text: '放一盞河燈。', out: { next: 'lamp' } },
          SIT,
          {
            text: '看了一會兒。',
            out: { text: '你站了一會兒，走了。走出很遠，回頭看，江還在往西流。', effects: [['sysexp', 15], ['log', '甲子七夕，大江又倒著流了']] },
          },
        ],
      },
      lamp: {
        text: (s) =>
          join([
            onIsle(s)
              ? '你拔了幾根蘆葦，編了一盞巴掌大的燈。'
              : J(s).n <= 2
                ? '賣河燈的老婆婆收了你三文錢，遞過來一朵紙蓮花，又遞過來一枝筆。\n\n「寫個名字吧。」她說，「往西去的，他們收得到。」'
                : '岸上沒有人賣燈了。你拿出一張紙，折了一朵蓮花。',
            goneOnes(s).length ? '寫誰的名字？' : '你握著筆，想了想。沒有人的名字要寫。',
          ]),
        choices: [
          withName(0),
          withName(1),
          withName(2),
          { text: '不寫名字。', out: { text: LIT, effects: [(s) => { mine(s).lamp = { name: null, id: null }; }, ['mind', 2]], next: 'on' } },
        ],
      },
      on: {
        text: (s) =>
          `${light(s) ? '太陽底下，那一點火光很快就看不見了。' : '它漂出去很遠，變成一個紅點，混進星星裡去了。'}\n\n江水還在往西流。`,
        choices: [SIT, { text: '走了。', out: { effects: [['sysexp', 15], ['log', '甲子七夕，你在大江上放了一盞河燈']] } }],
      },
    },
  },

  // some days after, or however long it is until you are on one of his piers again
  {
    id: 'jz_lamp',
    trigger: 'explore',
    poi: PIERS,
    nodes: Object.keys(JIAZI_SHORES),
    priority: 15,
    cond: (s) => !jiaziNow(s) && kept(s) > 0,
    title: '河燈',
    text: (s) => {
      const lamp = s.vars.jiazi?.later?.[kept(s)]?.lamp || { name: null };
      const n = '一盞河燈。濕透了，又曬乾了，皺得像一片枯荷葉。';
      return join([
        onIsle(s) ? `你走近的時候，老翁從石頭底下摸出一樣東西，擱在你腳邊。\n\n${n}` : `你走上棧橋的時候，老船夫從船艙裡摸出一樣東西，擱在船頭。\n\n${n}`,
        '「往西走的時候，它帶了出去；往東走的時候，它又帶了回來。」他說。',
        lamp.name
          ? `上面的字還在：「${lamp.name}」。\n\n${ferryTold(s) ? '「這條江，洗得掉墨。」他說，「這個名字，它沒有洗。」' : '「漂在水裡的字，沒有一個不花的。」他看了你一眼，「這一個沒有。」'}`
          : '上面沒有字。\n\n「沒有字的，」他說，「我也收著。」',
      ]);
    },
    choices: [
      { text: '收著。', out: { text: '你把它收進懷裡。很輕，像沒有東西。', effects: given('kept') } },
      { text: '再放一次。', out: { text: '你重新點著了，放進水裡。\n\n這一次，它往東漂。往東，是海。', effects: given('let') } },
    ],
  },
];
