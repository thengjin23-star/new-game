// (3.1) 大衍的下場 (docs/3.1重抄做法.md 四): the day itself, settled by where the finger is then; what goes round of it, before
// and long after; the line that says where to go. Which day, and how the palace stands: dayan.js. The cards: content/events/
// dayan.js. A save that comes to it long after has not missed it: 三月初一 of another year.

import { DAYS_PER_YEAR, cnCount, dateOf, fmtDate, yearWords } from '../core/calendar.js';
import { rumor } from './rumors.js';
import { dayLasted, dayanDay, dayanHow, dayanOf, freed, leftDay, menderThere, palaceEmpty, sameDay } from './dayan.js';

/** A save that finds its day already so many days gone by has come to it late: it is put off by at least so many. */
const FRESH = 5;
const LEAD = 150;
/** Word that would be older than this is not news any more. */
const LATE = 60;

/** 三月初一, without the year. */
export const monthDay = (day) => fmtDate(day).split(' ')[1];
/** The last page of the copies: the day before. */
export const lastPage = (day) => `${yearWords(dateOf(day - 1).year)}${monthDay(day - 1)}`;

// ── what goes round ──

/** Told once, when its day has come; to somebody it reaches long after, not at all. */
function say(s, id, due, text, kind = 'arc') {
  if (s.day < due) return;
  const said = ((s.vars.dayan ||= {}).said ||= []);
  if (said.includes(id)) return;
  said.push(id);
  if (s.day <= due + LATE) rumor(s, typeof text === 'function' ? text(s) : text, kind);
}

/** Before: [days before it, how it will go (null: any way), what is said]. */
const BEFORE = [
  ['thin', 900, ['mute', 'lost'], '宮裡存著的抄本，皇上一天念一頁。管庫的人說，念到如今，只剩薄薄一冊了。'],
  ['last', 180, ['mute'], (s) => `宮裡剩下的那一冊抄本，有人翻到了最後一頁：${lastPage(dayanDay(s))}。再往後，沒有了。`],
  ['notice', 180, ['lost'], '京兆府又貼出了新的尋人告示。紙是新的，字還是那幾個字。貼的人說，他師父也貼過，他師父的師父也貼過。'],
  ['brush', 180, ['same'], '聽說皇上這一年，夜夜上玉指峰。池子邊上擺了一枝筆，他看了一年，沒有拿起來過。'],
  ['sweep', 12, null, '三月初一，天衍城要大朝。禮部的人在掃御階，從底下往上掃，掃到一半，天黑了。'],
];

/** The day after. */
const NEWS = {
  mute: '三月初一，大朝。皇上坐在太極殿上，一句話也沒有說。坐了兩炷香，他把冠冕摘下來，放在椅子上，自己走了出去。聽說午門到現在還開著。',
  lost: '三月初一，大朝。有人奏：尋人的告示，今年還貼不貼。皇上問，尋的是誰。滿朝文武，沒有一個人答得上來。皇上說：散了吧。大家就散了。到現在，沒有人回來。',
  same: '三月初一，大朝。皇上下了旨，大赦天下：命簿上他那一行，他自己添了兩個字：萬歲。',
};

/** While they live it over: [days since]. */
const OVER = [
  ['greens', 40, '給宮裡送菜的人說，這一個多月，他天天送，天天被擋回來。守門的每天都跟他說同一句話：今天的，已經送來了。'],
  ['bell', 3 * DAYS_PER_YEAR, '天衍城的人拿皇城的鐘對時辰。三年了，每天十三下，第七下有點啞，一回也沒有錯過。'],
  ['brothers', 58 * DAYS_PER_YEAR, '天衍城有個老人，每年都去御階底下看他哥哥。哥哥是禁軍，今年該八十一了，看上去二十三。老人說，他哥哥每年都看著他旁邊。'],
];

/** With nobody there: [days since they left]. */
const EMPTY = [
  ['rice', 90, '皇上走了三個月了。米價沒有漲，也沒有跌。'],
  ['era', 2 * DAYS_PER_YEAR, '有人問京兆府：皇上沒有了，年號還用不用。管冊子的人說：接著寫天元吧，換了還要重新記。'],
];
const UMBRELLAS = '午門的門洞裡，有人擺了個修傘的攤子。沒有人趕他。下雨天，那裡是全城最好的地方。';

/** Awake again: the bell, the morning after. */
const awake = (s) => {
  const D = dateOf(dayanOf(s).free + 1);
  return `天衍城的人說，昨天天沒亮，皇城的鐘響了，報的是三月初二的早朝。城裡的人都跑出來看：${D.month === 3 && D.day === 2 ? '日子倒是沒有錯，錯的是年份。' : `今天明明是${monthDay(dayanOf(s).free + 1)}。`}`;
};
/** And gone home: by how long they were in there. */
const home = (s) => {
  const years = dayLasted(s) / DAYS_PER_YEAR;
  const door = years >= 60 ? '開門的老人管他叫太爺爺' : years >= 30 ? '開門的老人，是他弟弟' : years >= 3 ? '堂上供著一塊牌位，是他的' : '讓家裡的人罵了一頓';
  return `皇上走了。他說要去看海，沒有讓人跟。宮裡的人各自收拾了東西，也回家去了。有一個太監敲開家門，${door}。`;
};

// ── the day ──

/** It has come: settled here, once, by where the finger is. Nobody keeps the stair any more, one way or the other. */
function settle(s, day) {
  const D = (s.vars.dayan ||= {});
  D.how = dayanHow(s);
  D.day = day;
  s.flags.huangcheng_pass = true;
  delete s.flags.hc_wanted;
}

/** Every day (arcs.js recurring). */
export function runDayan(s) {
  if (!dayanOf(s)) {
    const day = dayanDay(s);
    if (day == null) return;
    if (s.day > day + FRESH) {
      (s.vars.dayan ||= {}).from = s.day + LEAD;
      return;
    }
    for (const [id, days, hows, text] of BEFORE) if (!hows || hows.includes(dayanHow(s))) say(s, id, day - days, text, 'hint');
    if (s.day < day) return;
    settle(s, day);
  }
  const d = dayanOf(s);
  say(s, 'news', d.day + 1, NEWS[d.how]);
  if (sameDay(s)) for (const [id, days, text] of OVER) say(s, id, d.day + days, text);
  if (d.free != null) {
    say(s, 'awake', d.free + 2, awake);
    say(s, 'home', leftDay(s) + 1, home);
  }
  if (!palaceEmpty(s)) return;
  // (欽天監 too is nobody's any more: content/events/tianyan.js)
  s.flags.qintian_disbanded = true;
  for (const [id, days, text] of EMPTY) say(s, id, leftDay(s) + days, text);
  if (menderThere(s)) say(s, 'umbrellas', s.day, UMBRELLAS);
}

// ── being told ──

/** Until when the empty hall is still something to go and see. */
const FOR = 2 * DAYS_PER_YEAR;

/** The goal line (guide.js). when: 'now', what is in your hands or only days off; 'far', what can wait. */
export function dayanGoal(s, when) {
  const day = dayanDay(s);
  if (day == null) return null;
  if (when === 'now') {
    if ((s.player.items.wansui_page || 0) > 0 && sameDay(s)) {
      return { key: 'dayan:page', text: '「萬歲」那一頁：放進大江', why: '那兩個字一直沒有乾。沒有乾的，就洗得掉；大江的水，洗得掉墨。白鶴渡、鶴歸渡、江心洲、江口，哪一個渡口都行。' };
    }
    if (!dayanOf(s) && day - s.day <= 10 && s.vars.dayan?.said?.includes('sweep') && s.nodes.waicheng?.visited) {
      return { key: 'dayan:day', text: '天衍城：三月初一，大朝', why: `還有${cnCount(day - s.day)}天。${{ mute: '宮裡的抄本，就到這一天的前一天。', lost: '聽說要問一問，那張尋人的告示還貼不貼。', same: '聽說皇上有話要說。' }[dayanHow(s)]}` };
    }
    return null;
  }
  const d = dayanOf(s);
  if (!d || d.hall != null || freed(s) || s.day <= d.day || s.day > d.day + FOR || !s.nodes.waicheng?.visited) return null;
  return palaceEmpty(s)
    ? { key: 'dayan:hall', text: '天衍城：太極殿', why: '皇上走了。午門開著，誰都可以進去看看。' }
    : { key: 'dayan:hall', text: '天衍城：太極殿', why: '皇城的鐘每天都響，可是沒有人出來過。' };
}
