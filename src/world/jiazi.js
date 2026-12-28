// (3.1) 甲子七夕, the times after the first (docs/3.1重抄做法.md 四): 三千一百二十年 and every sixty years from then on, longer
// each time (the clock of it: ferryman.js). Here: the word that goes round before and after, being woken for it, the line
// that says where to go, and what the annals and the stone at 鶴歸渡 have of it. The cards: content/events/jiazi.js.
//
// s.vars.jiazi (first of all what 2.2 keeps of the first: { seen, day }) = { later: { n: { at, day, sat, lamp: { name, id,
// back } } }, before, after (the last one word went round of), woke (the last one you were woken for) }.

import { jiaziDay, jiaziNow, jiaziSeen, jiaziStops, lastJiazi, nextJiazi } from './ferryman.js';
import { rumor } from './rumors.js';

// ── word of it ──

/** Before: what they are saying on the river that summer. */
const BEFORE = [
  null,
  '白鶴渡的人在江邊搭棚子：今年七月初七，大江又要倒著流了。六十年一回，賣茶的、賣燈的，都趕著來。',
  '今年七月初七，大江又要倒著流。上一回流到了第二天中午；江邊的人在打賭，這一回流到幾時。',
  '離江近的人家在搬東西：今年七月初七，大江又要倒著流，這一回不知道要多久。',
  '今年七月初七，大江又要倒著流。白鶴渡和鶴歸渡的小船，六月底就都拖上了岸。',
  '江邊的孩子在唱一支歌謠：「七月七，江回頭，一回更比一回久。」今年，又到了大江倒著流的年頭。',
  '今年七月初七，大江又要倒著流。江邊的老人掐著指頭算了半天，說：這一回，該是三天。',
];
const BEFORE_MORE = '又是六十年。今年七月初七，大江要倒著流三天。兩岸的人都知道該搬到哪裡去，搬得不慌不忙。';

/** After, for one who was not there. */
const AFTER = [
  null,
  '七月初七，大江倒著流了一夜。天亮了，它沒有停，一直流到中午。看熱鬧的人，後來都不笑了。',
  '七月初七，大江倒著流了一天一夜。江邊打賭的人，沒有一個猜中。',
  '七月初七起，大江倒著流了兩夜一天。下游的井，水低了三尺，過了半個月才漲回來。',
  '七月初七起，大江倒著流了兩天兩夜。上游淹了三個村子。人早就走了，只淹了屋子。',
  '七月初七起，大江倒著流了三夜兩天。江口的漁民說，海退出去兩里；回來的時候，聲音像打雷。',
  '七月初七起，大江倒著流了三天三夜。跟老人算的一樣。',
];
const AFTER_MORE = '七月初七起，大江倒著流了三天三夜。跟上一回一樣長。';

/** Word goes round this many days before; word after it is only told within so many days (a save that comes in later hears nothing). */
const AHEAD = 5;
const LATE = 60;

/** Every day (arcs.js recurring): the later ones only — what is said of the first is beats3.js's. */
export function runJiazi(s) {
  const next = nextJiazi(s);
  if (next && s.day >= jiaziDay(next) - AHEAD && s.day < jiaziDay(next) && (s.vars.jiazi?.before || 0) < next) {
    (s.vars.jiazi ||= {}).before = next;
    rumor(s, BEFORE[next] || BEFORE_MORE, 'hint');
  }
  const last = lastJiazi(s);
  if (last > 0 && s.day > jiaziStops(last) && (s.vars.jiazi?.after || 0) < last) {
    (s.vars.jiazi ||= {}).after = last;
    if (s.day <= jiaziStops(last) + LATE && !jiaziSeen(s, last)) rumor(s, AFTER[last] || AFTER_MORE, 'arc');
  }
}

// ── being told ──

/** How long before it begins the system wakes you, and the goal line says where to go. */
const NOTICE = 3;

/** In seclusion (core/actions.js wakers): woken three days before, once for each. */
export function jiaziWake(s) {
  const n = nextJiazi(s);
  if (jiaziSeen(s, n) || (n ? (s.vars.jiazi?.woke || 0) >= n : s.flags.jz_warned)) return null;
  const mark = n
    ? () => { (s.vars.jiazi ||= {}).woke = n; }
    : () => { s.flags.jz_warned = true; };
  return { at: jiaziDay(n) - NOTICE, until: jiaziDay(n), mark };
}

/** What they know of how long it takes: the last time's. */
const LAST_TIME = [
  '那一夜大江倒著流。',
  '大江又要倒著流。上一回，流了一夜。',
  '大江又要倒著流。上一回，流到了第二天中午。',
  '大江又要倒著流。上一回，流了一天一夜。',
  '大江又要倒著流。上一回，流了兩夜一天。',
  '大江又要倒著流。上一回，流了兩天兩夜。',
  '大江又要倒著流。上一回，流了三夜兩天。',
];
const LAST_TIME_MORE = '大江又要倒著流。上一回，流了三天三夜。';

/** The goal line (guide.js): the three days before, and as long as it lasts, until you have been. */
export function jiaziGoal(s) {
  const n = jiaziNow(s)?.n ?? nextJiazi(s);
  if (jiaziSeen(s, n) || jiaziDay(n) - s.day > NOTICE) return null;
  return {
    key: 'jiazi',
    text: '甲子七夕：七月初七，到江邊去',
    why: `六十年一回，${LAST_TIME[n] || LAST_TIME_MORE}白鶴渡、鶴歸渡、江心洲、江口，天黑以後站在岸上，都看得見。`,
  };
}
