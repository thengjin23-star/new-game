// (2.2) 手指的後續 (docs/2.2擺渡人做法.md 三; world/finger.js): 衛長庚 at 鯨落 (the finger destroyed), in 望潮城's 酒肆
// (sealed back), or finding you ashore (taken); 葉孤寒's letter and 玉指峰那一夜 (sealed back): the shadow of the hand
// out of the crack in the sky, three strokes on the peak, and what climbs up out of them till dawn.
import { flag, alive, variant } from '../helpers.js';
import { power } from '../../core/cultivation.js';
import { ago, fmtDate } from '../../core/calendar.js';
import { SEA_MAPS } from '../../world/page.js';
import { ferryTold } from '../../world/ferryman.js';
import { setYzNight, yzNightDay, yzNightNow, yzNightDone, yzNightMissed, yeOnPeak } from '../../world/finger.js';

const W = 'wei_changgeng';
const held = (how) => (s) => {
  (s.vars.finger ||= { at: s.day }).held = how;
};
/** Put you somewhere, on your feet (down at the foot of the 天梯: world/maps/tianyan.js). */
const thrownDown = (x) => {
  Object.assign(x.world, { x: 2700, y: 1610, region: null, moved: true, fly: null });
};

const JINGLUO = {
  id: 'fg_wei_jingluo',
  trigger: 'visit',
  npc: W,
  nodes: ['jingluo'],
  priority: 6,
  title: '衛長庚',
  text: (s) =>
    flag(s, 'wei_jl_met')
      ? variant(s, ['衛長庚還坐在那根肋骨上，看著海面上的黑往東漂。「今天的，比昨天多。」', '衛長庚在棧橋盡頭，蹲著，拿一根鯨骨撥海面上的黑。黑繞開了鯨骨，接著往東漂。'])
      : '衛長庚坐在一根鯨魚的肋骨上。監正的官服換成了一件灰布袍子，袍角被海水泡得發白。\n\n他沒有回頭：「你也來了。」\n\n海面上漂著東西。不是浪——是黑的，一縷一縷，細得像頭髮，從西邊漂過來，從鯨骨底下穿過去，往東漂。\n\n「那一捧灰，風吹乾淨了。」他說，「可是墨沒有。三千年，欽天監拿那根指頭裡的墨寫了多少字，撕了多少頁——那些墨，都去哪裡了？」\n\n他指著海面：「我下山，就是想看這個。」\n\n「墨最後，都流到這裡。」',
  choices: [
    {
      text: '「流到這裡以後呢？」',
      show: (s) => !flag(s, 'wei_jl_met'),
      out: {
        text: '他往東邊指了指。海天相接的地方，什麼也看不見，只有一層灰。\n\n「歸墟。」他說，「三千年的墨，最後都沉在那底下。只有那裡洗得掉——別的地方，都洗不掉。」\n\n他想了想，又說：「你那一頁上的墨，也一樣。」',
        effects: [['meet', W], ['flag', 'wei_jl_met'], ['flag', 'wei_guixu'], ['insight', 2], ['sysexp', 20], ['log', '在鯨落遇見衛長庚：墨最後都流到東邊去，只有歸墟洗得掉']],
      },
    },
    {
      text: '陪他坐一會兒。',
      out: {
        before: true,
        text: (s) => (flag(s, 'wei_jl_met') ? '你在他旁邊坐了一會兒。海風很大，誰也沒有說話。' : '你在他旁邊坐下。兩個人看著海，誰也沒有說話。一縷黑從你腳底下漂過去，你看著它，一直看到看不見。'),
        effects: (s) => (flag(s, 'wei_jl_met') ? [['hours', 1], ['mind', 1]] : [['meet', W], ['flag', 'wei_jl_met'], ['hours', 1], ['mind', 3], ['sysexp', 10], ['log', '在鯨落遇見衛長庚，陪他看了一會兒海']]),
      },
    },
    { text: '走了。', show: (s) => flag(s, 'wei_jl_met'), out: {} },
  ],
};

const WANGCHAO = {
  id: 'fg_wei_wangchao',
  trigger: 'visit',
  npc: W,
  nodes: ['wangchao'],
  priority: 6,
  title: '衛長庚',
  text: (s) =>
    flag(s, 'wei_wc_met')
      ? variant(s, ['衛長庚在酒肆的角落裡喝酒。看見你，他把那碟花生推過來一點。', `衛長庚跟鄰桌的漁夫下棋，輸了，把兩桌的酒錢都付了。他說，這是他${ago(s, 200)}年來第一回輸棋。`, '衛長庚坐在酒肆門口曬太陽，看著街上的人來來去去。「這個人，」他指著一個挑擔子的，「我不知道他明天會怎麼樣。」他笑了，「真好。」'])
      : '酒肆的角落裡，一個灰袍的老人一個人喝酒。桌上一壺酒，一個杯子，一碟花生。\n\n你認了好一會兒才認出來——衛長庚。\n\n他也認出了你，給你倒了一杯：「坐。這裡沒有人叫我監正。」\n\n「讀了兩百年別人的命。」他說，「每一個人的那一行，我都看得見；看見了，就要替它寫完。」\n\n他把杯子裡的酒喝了：「現在，我住在命寫不住的地方。這一城的人，我一個也看不見。」\n\n「兩百年來，我第一回不知道明天會怎麼樣。」',
  choices: [
    {
      text: '「好過嗎？」',
      show: (s) => !flag(s, 'wei_wc_met'),
      out: {
        text: (s) => `他想了很久：「不知道。」\n\n然後他笑了。你沒見過他笑。\n\n「不知道——這三個字，我${ago(s, 200)}年沒有說過了。」`,
        effects: [['meet', W], ['flag', 'wei_wc_met'], ['mind', 3], ['insight', 2], ['sysexp', 20], ['log', '在望潮城的酒肆遇見衛長庚：他現在是一介散修']],
      },
    },
    {
      text: '陪他喝一杯。',
      out: {
        before: true,
        text: (s) => (flag(s, 'wei_wc_met') ? '你們喝了一杯。他說起天衍城的事，說得像是別人的事。' : '你們喝了一杯，又一杯。他沒有再說命簿的事，說的是望潮城的魚，哪一種好吃，哪一種刺多。'),
        effects: (s) => (flag(s, 'wei_wc_met') ? [['hours', 1], ['mind', 1]] : [['meet', W], ['flag', 'wei_wc_met'], ['hours', 1], ['mind', 3], ['sysexp', 10], ['log', '在望潮城的酒肆遇見衛長庚，陪他喝了一杯']]),
      },
    },
    { text: '走了。', show: (s) => flag(s, 'wei_wc_met'), out: {} },
  ],
};

const TAKEN = {
  id: 'fg_wei_taken',
  trigger: 'scheduled',
  title: '衛長庚',
  cond: (s) => alive(s, W) && !SEA_MAPS.includes(s.world?.map),
  text: (s) =>
    s.flags.finger_thrown
      ? '路邊的茶棚裡，有人叫住了你。\n\n衛長庚還穿著監正的官服，只是沒有戴冠。「我找了你三個月。」他說，「不上峰了，總得找點事做。」\n\n他看著你的手腕。那一點紅，不見了。\n\n他看了很久。「歸墟？」\n\n你點了點頭。\n\n衛長庚笑了。兩百年來，他大概沒有這樣笑過：笑得像個年輕人，茶棚裡的人都回過頭來看他。'
      : `路邊的茶棚裡，有人叫住了你。\n\n衛長庚還穿著監正的官服，只是沒有戴冠。「我找了你三個月。」他說，「不上峰了，總得找點事做。」\n\n他看著你的手腕。那一點紅還在，洗不掉。\n\n「那根指頭在你身上一天，那隻手就認得你一天。」他說，「你走得再遠，它都找得到——它本來就是它的。」\n\n「無盡海往東，有一個地方叫歸墟。天下的水都往那裡流，流下去就不回來。」\n\n「把它扔下去。」他說，「那隻手，就再也拿不回來了。」${ferryTold(s) ? '\n\n你想起老船夫說的：等你準備好了，他帶你下去看。' : ''}`,
  choices: [
    // (2.3) already thrown in, before he found you
    {
      text: '「扔下去了。」',
      show: (s) => !!s.flags.finger_thrown,
      out: {
        text: '「那隻手，再也拿不回來了。」他說。他付了兩碗茶錢，又多放了一塊碎銀子在桌上，說是給茶棚的。\n\n走出茶棚的時候，他回頭說了一句：「我本來想求你這件事的。」',
        effects: [['meet', W], ['flag', 'wei_taken_talk'], ['sysexp', 20], ['log', '衛長庚找到你：那根手指，你已經扔進了歸墟']],
      },
    },
    {
      text: '「我會想一想。」',
      show: (s) => !s.flags.finger_thrown,
      out: {
        text: '他點點頭，付了兩碗茶錢，起身走了。走出茶棚的時候，他又回頭說了一句：「別想太久。它在你身上，你那一頁就寫得快。」',
        effects: [['meet', W], ['flag', 'wei_taken_talk'], ['flag', 'wei_guixu'], ['sysexp', 20], ['log', '衛長庚找到你：勸你把那根手指扔進歸墟']],
      },
    },
    {
      text: '「它在我身上，比在哪裡都好。」',
      show: (s) => !s.flags.finger_thrown,
      out: {
        text: '衛長庚看了你很久。「那一夜在峰頂，你也是這麼說的。」\n\n他付了茶錢，走了。',
        effects: [['meet', W], ['flag', 'wei_taken_talk'], ['flag', 'wei_taken_keep'], ['flag', 'wei_guixu'], ['sysexp', 15], ['log', '衛長庚找到你：勸你把那根手指扔進歸墟。你沒有答應']],
      },
    },
  ],
};

const LETTER = {
  id: 'fg_ye_letter',
  trigger: 'scheduled',
  title: '天劍宗來信',
  cond: (s) => alive(s, 'ye_guhan'),
  effects: [(s) => { setYzNight(s); }],
  text: (s) =>
    `一道劍光從天上落下來，插在你腳邊，化成了一封信。字很硬，一筆一畫，像是刻的：\n\n「玉指峰頂那一池墨合上以後，夜裡有東西。」\n\n${s.vars.night_crack === 'open' ? '「起初是影子：東邊天上那道縫，半夜裡亮了，從縫裡伸下來一隻手的影子，只有四根指頭。' : '「起初是影子：半夜裡，天上裂開一道縫，從縫裡伸下來一隻手的影子，只有四根指頭。'}後來它往池子上點了一下——池面上的墨，裂了一道紋。」\n\n「師弟們守不住。下一個初一，沒有月亮，它會再來。」\n\n「你來不來，我都在。」\n\n「——葉孤寒」\n\n${fmtDate(yzNightDay(s))}，天黑以後，玉指峰頂。從欽天監後面的天梯上去。`,
  choices: [
    { text: '「我會去。」', out: { effects: [['flag', 'yz_promise'], ['sysexp', 10], ['log', `葉孤寒來信：初一那一夜，玉指峰頂`]] } },
    { text: '把信收好。', out: { effects: [['sysexp', 10], ['log', '葉孤寒來信：初一那一夜，玉指峰頂']] } },
  ],
};

/** What is said after, when he held it alone. */
const ALONE = '初一那一夜，玉指峰頂上的劍光亮了一夜。天劍宗的葉孤寒一個人守在池邊，下山的時候，劍斷了半截，左手抬不起來。';

/** The peak's fight: as strong as the one who comes up (as 1.3's peak was). */
const HOLD = { kind: 'power', diff: (s) => Math.max(600, Math.round(power(s) * 0.95)) };

const NIGHT = {
  id: 'fg_yz_night',
  trigger: 'scheduled',
  title: '玉指峰那一夜',
  cond: (s) => yzNightNow(s),
  text: (s) =>
    `初一。沒有月亮。\n\n玉指峰頂黑得看不見自己的手。只有那一池合上的墨，泛著一層很淡很淡的光，像結了冰的水。\n\n葉孤寒站在池邊，劍已經出鞘了。${flag(s, 'yz_promise') ? '他看見你，只點了一下頭。' : '他看見你，愣了一下：「你來了。」'}\n\n${s.vars.night_crack === 'open' ? '子時，東邊天上那道縫亮了——那一夜以後，它就沒有合上過。' : '子時，天上裂開了一道縫，紅的。'}\n\n一隻手的影子從縫裡伸下來——很大，大得遮住了半邊天，只有四根指頭。它往峰頂上點了一下，又一下，又一下。\n\n三筆。\n\n池面上的墨裂開了。裂縫裡爬出了東西：一個、兩個、三個，朱紅的，滴著墨，往你們這邊爬。`,
  choices: [
    {
      text: '守。',
      check: HOLD,
      fight: { foes: [['zhumo_kui', 2], ['zhumo_big', 1]], allies: [['cultivator', 1, 'ye_guhan']], close: true },
      ok: {
        text: '最後一個朱墨傀倒在池邊，化成一灘墨，流回了池子裡。池面上的裂縫，一點一點合上了。\n\n天上那隻手的影子停了一會兒，縮回了縫裡。\n\n天亮了。葉孤寒收了劍，坐在池邊，很久沒有說話。然後他說：「它還會再來。」\n\n「下一回，」他說，「我還在。」',
        effects: [held('together'), ['flag', 'yz_held'], ['favor', 'ye_guhan', 15], ['insight', 3], ['mind', 3], ['sysexp', 60], ['log', '玉指峰那一夜：和葉孤寒守到了天亮']],
      },
      fail: {
        text: '大朱墨傀一掌把你掀下了峰頂。你順著天梯一路滾下去，滾到欽天監的屋頂上才停住。\n\n天亮的時候，你再爬上去。葉孤寒一個人站在池邊，劍斷了半截，左手垂著。\n\n「守住了。」他說。',
        effects: [['wound', 0.3], held('thrown'), ['flag', 'yz_ye_hurt'], ['favor', 'ye_guhan', 5], thrownDown, ['sysexp', 20], ['log', '玉指峰那一夜：你被掀下了峰頂，葉孤寒一個人守到了天亮']],
      },
      // broke off and got away: down the stair, and he holds it alone
      flee: {
        text: '你且戰且退，退到了天梯口，一路退了下去。\n\n那一夜，從山下看得見峰頂上的劍光，一道一道，一直亮到天亮。',
        effects: [held('alone'), ['flag', 'yz_ye_hurt'], thrownDown, ['rumor', ALONE], ['log', '玉指峰那一夜：你退下了峰頂，葉孤寒一個人守到了天亮']],
      },
    },
    {
      text: '走。',
      out: {
        text: '你順著天梯爬了下去。\n\n那一夜，從山下看得見峰頂上的劍光，一道一道，一直亮到天亮。',
        effects: [held('alone'), ['flag', 'yz_ye_hurt'], thrownDown, ['rumor', ALONE], ['log', '玉指峰那一夜：你下了山，葉孤寒一個人守到了天亮']],
      },
    },
  ],
};

/** 葉孤寒 on the peak, called on: before it, waiting for dark; the morning after. */
const PEAK = {
  id: 'fg_ye_peak',
  trigger: 'visit',
  npc: 'ye_guhan',
  nodes: ['yuzhi'],
  priority: 9,
  cond: (s) => yeOnPeak(s) && !yzNightNow(s),
  title: '葉孤寒',
  // (come up the morning after, not there for it)
  effects: [(s) => { yzNightMissed(s); }],
  text: (s) => {
    // (sitting by day, on his feet in the dark: world/maps/tianyan.js)
    const dark = s.tod >= 19 || s.tod < 5;
    if (!yzNightDone(s)) {
      const today = s.day >= yzNightDay(s);
      return `${dark ? '葉孤寒站在池邊，手按在劍柄上，看著天' : '葉孤寒坐在池邊，劍橫在膝上，閉著眼睛'}。池面上的墨合著，像一塊黑色的冰；冰上有一道紋，${today ? '比頭髮還細' : '很細'}。\n\n「${today ? '今晚' : '明天'}。」他沒有${dark ? '回頭' : '睜眼'}，「天黑以後。」`;
    }
    if (s.vars.finger.held === 'together') {
      return dark
        ? '葉孤寒站在池邊，劍收在鞘裡。池面平得像一面鏡子，照得見星星。\n\n「今晚沒有東西。」他說。\n\n過了一會兒，他又說：「我再看一會兒。」'
        : '葉孤寒坐在池邊，劍收在鞘裡。天亮以後，池面平得像一面鏡子，照得見雲。\n\n「你該睡一覺。」他說。\n\n他自己沒有要睡的意思。';
    }
    return `葉孤寒${dark ? '站' : '坐'}在池邊，左手垂著，斷了半截的劍插在腳邊的石縫裡。池面上的墨合得好好的，一道紋也沒有。\n\n「守住了。」他說。${s.vars.finger.held === 'alone' ? '\n\n他沒有問你昨夜去了哪裡。' : ''}`;
  },
  choices: [
    {
      text: '在池邊坐下來，和他一起等到天黑。',
      show: (s) => !yzNightDone(s) && s.day === yzNightDay(s),
      out: {
        text: '你在池子的另一邊坐了下來。\n\n誰也沒有說話。太陽一點一點地往西邊落，天衍城的燈一盞一盞地亮起來。最後一點光從峰頂上退走的時候，葉孤寒睜開了眼睛。',
        effects: (s) => [...(flag(s, 'yz_waited') ? [] : [['flag', 'yz_waited'], ['favor', 'ye_guhan', 3]]), ['hours', Math.max(1, 19.2 - s.tod)]],
      },
    },
    {
      text: '把一顆療傷丹放在他手邊。',
      show: (s) => yzNightDone(s) && s.vars.finger.held !== 'together' && !flag(s, 'yz_pill') && s.player.items.heal_pill > 0,
      out: {
        text: '他看著那顆丹藥，看了一會兒，拿起來，吞了。\n\n「欠你一顆。」他說。',
        effects: [['item', 'heal_pill', -1], ['flag', 'yz_pill'], ['favor', 'ye_guhan', 5]],
      },
    },
    { text: '「你忙。」', out: {} },
  ],
};

export default [JINGLUO, WANGCHAO, TAKEN, LETTER, PEAK, NIGHT];
