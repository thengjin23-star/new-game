// (2.2) 第三章's days in the world (docs/2.2擺渡人做法.md 四、九): they happen whether you are there or not, and leave
// word behind them when you are not. Kept by name in s.vars.beats3 (the names of the ones done) — never by an index
// into this list, so one added later neither runs again for an old save nor is skipped by it.
//
// Each: { id, at: the day it comes, until: (optional) past this day it is only marked done — a save that comes in
// late does not hear of it — run(s) }.

import { rumor } from './rumors.js';
import { JIAZI_DAY } from './ferryman.js';
import { dayAt } from '../core/calendar.js';
import { randInt } from '../core/rng.js';
import { schedule, unschedule } from '../core/schedule.js';
import { duel3As, duel3Due, resolveDuel3 } from './duel.js';
import { writeUndated, undatedOpen, settle } from './page.js';
import { fingerDays } from './finger.js';

/** 錢半仙 goes, eighty (3031 spring); his last book waits at the 茶樓 (content/events/years3.js yr_banxian_book). */
export const BANXIAN_DAY = dayAt(19, 3, 2);
/** 林塵 and 葉孤寒's third fight, by the river at 鶴歸渡 (3040/9/15), put about three months ahead. */
export const DUEL3_DAY = dayAt(28, 9, 15);
export const DUEL3_NOTICE = dayAt(28, 6, 15);
/** 王二 falls ill (3056 正月, world/arcs.js): the letter that finds you, and the system's waking. */
export const WANGER_ILL = dayAt(44, 1);
/** 趙虎's day (3058): the end of his line, as it is written or as it has been changed. */
export const ZHAO_DAY = dayAt(46, 10, 3);
/** 阿土, eighteen, on 上官家's 樓船 out to sea to find you (3062 spring); how long he waits at 望潮城. */
export const ATU_DAY = dayAt(50, 3, 10);
export const ATU_WAIT = 120;

const alive = (s, id) => !!s.npcs?.[id]?.alive;
const die = (s, id) => {
  const n = s.npcs?.[id];
  if (!n) return;
  n.alive = false;
  n.diedDay = s.day;
};

export const BEATS3 = [
  // 甲子七夕 (world/ferryman.js; content/events/ferryman.js): word of it a few days ahead, and after it, for one who
  // was not on a shore of the river that night
  {
    id: 'jiazi_hint',
    at: JIAZI_DAY - 5,
    until: JIAZI_DAY - 1,
    run(s) {
      rumor(s, '白鶴渡的老漁民說，今年七月初七那一夜，大江要倒著流。六十年一回——他爺爺那一輩的人見過。', 'hint');
    },
  },
  {
    id: 'jiazi_after',
    at: JIAZI_DAY + 2,
    // ((3.1) no news to a save that comes in ten years later, when the next is on its way: world/jiazi.js)
    until: JIAZI_DAY + 3600,
    run(s) {
      if (s.vars.jiazi?.seen) return;
      rumor(s, '七月初七那一夜，大江倒著流了一夜。江上漂的東西，全往上游漂；岸上的白鶴一夜沒睡，都朝著西邊望。', 'arc');
    },
  },
  // ── 錢半仙's last book (3031): he goes at eighty; the 茶樓's boy keeps his last book for you. One the night took
  // has no book (his page went down the river to 江口 in 2.0).
  {
    id: 'banxian_end',
    at: BANXIAN_DAY,
    run(s) {
      if (!alive(s, 'qian_banxian')) return;
      die(s, 'qian_banxian');
      s.flags.banxian_gone = true;
      rumor(s, '落霞坊市茶樓的錢半仙走了，八十歲。走的前一天還在說書，說到一半，說累了，明天接著說。茶樓的夥計說，他留下一本書，說是給一個人的。', 'arc', 'qian_banxian');
    },
  },
  // ── 林塵 and 葉孤寒, the third of their three fights (3040/9/15, 鶴歸渡): word of it three months ahead; fought on its
  // day by the river (content/events/years3.js yr_duel3); gone by without you, as the book has it
  {
    id: 'duel3_notice',
    at: DUEL3_NOTICE,
    until: DUEL3_DAY - 1,
    run(s) {
      if (!duel3Due(s)) return;
      rumor(s, '九月十五，葉孤寒和林塵要打第三場。地方是林塵挑的：鶴歸渡的江邊。他說，第一場在山門外，第二場在劍池邊，第三場，要在水邊。', 'arc', 'lin_chen');
      schedule(s, 'yr_duel3', DUEL3_DAY - s.day, DUEL3_DAY - s.day, { node: 'heguidu', expire: 0 });
    },
  },
  {
    id: 'duel3_after',
    at: DUEL3_DAY + 1,
    run(s) {
      if (!duel3Due(s)) return;
      unschedule(s, 'yr_duel3');
      const how = duel3As(s);
      resolveDuel3(s, how);
      rumor(s, DUEL3_WORD[how], 'arc', 'lin_chen');
    },
  },
  // ── 王二 falls ill (3056 正月): the letter finds you wherever you are (at sea, 上官家's boat brings it)
  {
    id: 'wanger_letter',
    at: WANGER_ILL,
    until: WANGER_ILL + 300,
    run(s) {
      if (!alive(s, 'wang_er')) return;
      schedule(s, 'yr_wanger_letter', 0, 0, { expire: 330 });
    },
  },
  // ── 趙虎 (3058): changed, he dies old at the 豆花攤 and is seen to; not, his line comes true — unless you are in
  // 青石鎮 that night (content/events/years3.js yr_zhao)
  {
    id: 'zhao_end',
    at: ZHAO_DAY,
    run(s) {
      if (!alive(s, 'zhao_hu')) return;
      if (s.flags.zhao_changed) {
        die(s, 'zhao_hu');
        s.vars.zhao_end = 'old';
        rumor(s, '青石鎮的趙虎走了。在老李頭的豆花攤推了三十年的磨，走的那天早上，磨還是他推的。豆花攤的人給他送的終，鎮上來了好些人。', 'arc', 'zhao_hu');
        return;
      }
      if (s.day > ZHAO_DAY + 1) return zhaoAsWritten(s);
      schedule(s, 'yr_zhao', 0, 0, { node: 'qingshi_town', expire: 1 });
    },
  },
  {
    id: 'zhao_after',
    at: ZHAO_DAY + 2,
    run(s) {
      if (!alive(s, 'zhao_hu') || s.vars.zhao_end) return;
      unschedule(s, 'yr_zhao');
      zhaoAsWritten(s);
    },
  },
  // ── 阿土 (3062): 王二's grandson, if you gave 王二 your word — out to sea to find you (a save past the day: he comes a
  // month or two after it is opened)
  {
    id: 'atu_sets_out',
    at: ATU_DAY,
    run(s) {
      if (!s.flags.promise_atu) {
        if (s.flags.wanger_married && !s.flags.night_dead_wang_er) rumor(s, '青石鎮王家的孫子阿土，十八歲了。聽說他摸了測靈石，石頭亮了；他沒進宗門，說要出海去找一個人。', 'hint', 'wang_er');
        return;
      }
      s.vars.atu = { land: s.day > ATU_DAY + 7 ? s.day + randInt(s, 30, 60) : s.day };
    },
  },
];

/** What the world says of the third fight, gone by without you. */
export const DUEL3_WORD = {
  lin: '鶴歸渡的江邊，林塵和葉孤寒打了第三場。打到一半，葉孤寒的劍忽然一沉，像是有誰拉住了他的手腕。林塵贏了。葉孤寒收劍的時候，看了一眼天：「三場，湊齊了。」',
  ye: '鶴歸渡的江邊，林塵和葉孤寒打了第三場。葉孤寒贏了。林塵收劍的時候說：「三場，你兩勝。」葉孤寒說：「不。三場，都是我們自己打的。」',
  draw: '鶴歸渡的江邊，林塵和葉孤寒打了第三場。三百招，兩柄劍同時停在對方的喉嚨前面——平手。老船夫的船泊在江心，一整天都沒有動。',
};

/** 趙虎's line as the book has it: 橫死街頭，無人收屍. */
function zhaoAsWritten(s) {
  die(s, 'zhao_hu');
  s.vars.zhao_end = 'street';
  rumor(s, '青石鎮的趙虎死了，死在他從前收保護費的那條街角。一個外鄉的年輕人，在那裡等了他一夜。屍首在街上躺了一天，沒有人去收。', 'arc', 'zhao_hu');
}

/**
 * (阿土) Landed at 望潮城, he asks after you; your page has the line 「收徒。」(if you have a page); you are found on the
 * sea (content/events/years3.js yr_atu); not found in his four months, he goes on to the 散修 islands.
 */
function atuDays(s) {
  const A = s.vars.atu;
  if (!A || A.met || A.left) return;
  if (!A.landed && s.day >= A.land) {
    A.landed = s.day;
    rumor(s, '上官家的樓船從臨江城載來一個東荒的年輕人，黑黑瘦瘦，背著一個包袱。他在望潮城的碼頭上逢人就問一個名字——你的名字。', 'arc');
    writeUndated(s, 'disciple');
    schedule(s, 'yr_atu', 0, 0, { expire: ATU_WAIT });
  }
  if (A.landed != null && s.day > A.landed + ATU_WAIT) {
    A.left = s.day;
    unschedule(s, 'yr_atu');
    if (undatedOpen(s, 'disciple')) settle(s, 'disciple', 'left');
    rumor(s, '在望潮城碼頭上等人的那個東荒年輕人，等了四個月，跟著一條漁船，去了散修住的那些島。他走之前，在碼頭的柱子上刻了一行字：「我來過。」', 'arc');
  }
}

/** Run every one whose day has come (and mark the ones a late save has passed). */
export function runBeats3(s) {
  const done = (s.vars.beats3 ||= []);
  for (const b of BEATS3) {
    if (s.day < b.at || done.includes(b.id)) continue;
    done.push(b.id);
    if (b.until != null && s.day > b.until) continue;
    b.run(s);
  }
  atuDays(s);
  fingerDays(s);
}
