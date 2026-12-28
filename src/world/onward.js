// (3.1) Those who live on (docs/3.1重抄做法.md 二「還在的人，一百年後在哪裡」): how far they have got by now, and where they
// are. All of it goes by the calendar: whoever's life is long enough goes up a layer in time, never down; 葉孤寒 is given
// the sword of his house; 沈清歌 goes up the mountain with her own two hands and in the end sits among the elders, which
// nobody wrote; 蘇清瑤 comes back to the table she once waited at, and buys the house it stands in.
//
// Nothing is announced that is not news: a save that comes in a hundred years late finds them where they are, without a
// word of it (NEWS). Kept: flags shen_gone_up, su_home; a person's `hours` (whose day they keep now: people.js).
import { DAYS_PER_YEAR, dayAt } from '../core/calendar.js';
import { nightDone } from './night.js';
import { rumor } from './rumors.js';

/** How long a thing is still told as news. */
const NEWS = 180;

/** From which year (after 三〇一二, in the fourth month) someone has got at least so far: [year, 境界, 小境界, what is said of it]. */
export const CLIMB = {
  lin_chen: [[48, 3, 2], [78, 4, 0, '上官家的客卿林塵，結嬰了。據說他從靜室裡出來，先問了一句：今年是哪一年。'], [130, 4, 1], [220, 4, 2]],
  ye_guhan: [[38, 3, 2], [58, 3, 3], [96, 4, 0, '天劍宗的掌劍人葉孤寒，結嬰了。那天夜裡，天劍宗所有的劍，都響了一聲。'], [200, 4, 1], [400, 4, 2]],
  shen_qingge: [[18, 2, 0], [45, 2, 2], [98, 3, 0, '青雲宗的沈長老結丹了。沒有天象，也沒有人算到。'], [200, 3, 2], [388, 4, 0]],
  su_qingyao: [[18, 2, 1], [48, 3, 0], [120, 3, 1], [288, 4, 0]],
  han_yi: [[338, 4, 0]],
  xiao_qi: [[150, 3, 1], [300, 3, 2], [440, 4, 0]],
  ge_yunheng: [[200, 3, 3], [420, 4, 0]],
  chao_niang: [[200, 3, 2], [430, 4, 0]],
  wei_changgeng: [[300, 4, 2]],
};

/** 葉孤寒 has the sword of his house from here on; 沈清歌 is one of the elders. */
export const SWORD_DAY = dayAt(48, 2);
export const ELDER_DAY = dayAt(48, 4);
/** The last day 蘇清瑤 looks at anything but her own teahouse. */
export const HOME_DAY = dayAt(59, 3);
/** 元嬰 runs to a thousand and twenty years: 衛長庚's end. */
const WEI_DAY = dayAt(608, 4);

const news = (s, day, text, ref) => {
  if (s.day < day + NEWS) rumor(s, text, 'arc', ref);
};

function climb(s) {
  for (const [id, steps] of Object.entries(CLIMB)) {
    const n = s.npcs[id];
    if (!n?.alive) continue;
    for (const [year, realm, stage, word] of steps) {
      const day = dayAt(year, 4);
      if (s.day < day) break;
      if (n.realm > realm || (n.realm === realm && n.stage >= stage)) continue;
      Object.assign(n, { realm, stage });
      if (word) news(s, day, word, id);
    }
  }
}

function entitle(s, id, day, title, word) {
  const n = s.npcs[id];
  if (!n?.alive || s.day < day || n.title === title) return;
  n.title = title;
  news(s, day, word, id);
}

/** Up the mountain: the year after the night, if she had made up her mind to write her own; else when 沈家 has nothing left to keep her. */
function shen(s) {
  const n = s.npcs.shen_qingge;
  if (!n?.alive || !nightDone(s)) return;
  if (!s.flags.shen_gone_up) {
    const own = !!s.flags.shen_zhuji;
    const day = dayAt(own ? 11 : 18, 3);
    if (s.day < day) return;
    s.flags.shen_gone_up = true;
    Object.assign(n, { loc: 'qingyun_sect', hours: 'shen_up', title: own ? '青雲宗內門弟子' : '青雲宗外門弟子' });
    if (!own) news(s, day, '沈清歌上青雲山去了。行李是她自己挑的，一個人，一根扁擔。守山弟子問她找誰，她說，不找誰。', 'shen_qingge');
  }
  entitle(s, 'shen_qingge', ELDER_DAY, '青雲宗外門長老', '青雲宗添了一位外門長老，姓沈，是個女子。有人說她年輕時候很有名，問是為了什麼，又都說不上來。');
}

/** The teahouse: a year after 欽天監 is no more; from anywhere else (from the sea as well), in her own time. */
function su(s) {
  const n = s.npcs.su_qingyao;
  if (!n?.alive || s.flags.su_home || !nightDone(s)) return;
  const day = s.flags.qintian_disbanded && n.loc !== 'wangchao' ? Math.min(HOME_DAY, (s.vars.finger_day ?? 0) + DAYS_PER_YEAR) : HOME_DAY;
  if (s.day < day) return;
  s.flags.su_home = true;
  Object.assign(n, { loc: 'luoxia_market', hours: 'su_home', title: '茶樓的老闆娘' });
  news(
    s, day,
    s.npcs.qian_banxian?.alive
      ? '落霞坊市的茶樓換了老闆。新老闆是個女子，一身白衣。說書的還是錢半仙，只是多了一條規矩：結局，不許說。'
      : '落霞坊市的茶樓換了老闆。新老闆是個女子，一身白衣。她說，往後這裡只說一種書：沒有人知道結局的書。',
    'su_qingyao'
  );
}

/** Every day, from arcs.js recurring. */
export function onwardDay(s) {
  climb(s);
  entitle(s, 'ye_guhan', SWORD_DAY, '天劍宗掌劍人', '天劍宗換了掌劍人，是葉孤寒。聽說他接劍那天，沒有說一句話。');
  shen(s);
  su(s);
  const wei = s.npcs.wei_changgeng;
  if (wei?.alive && s.day >= WEI_DAY) {
    Object.assign(wei, { alive: false, diedDay: s.day, went: 'age' });
    news(s, WEI_DAY, '從前欽天監的衛監正，走了，一千零二十歲。他替天下人算了一輩子的日子，自己的那一天，沒有算。', 'wei_changgeng');
  }
}
