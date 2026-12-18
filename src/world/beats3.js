// (2.2) 第三章's days in the world (docs/2.2擺渡人做法.md 四、九): they happen whether you are there or not, and leave
// word behind them when you are not. Kept by name in s.vars.beats3 (the names of the ones done) — never by an index
// into this list, so one added later neither runs again for an old save nor is skipped by it.
//
// Each: { id, at: the day it comes, until: (optional) past this day it is only marked done — a save that comes in
// late does not hear of it — run(s) }.

import { rumor } from './rumors.js';
import { JIAZI_DAY } from './ferryman.js';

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
    run(s) {
      if (s.vars.jiazi?.seen) return;
      rumor(s, '七月初七那一夜，大江倒著流了一夜。江上漂的東西，全往上游漂；岸上的白鶴一夜沒睡，都朝著西邊望。', 'arc');
    },
  },
];

/** Run every one whose day has come (and mark the ones a late save has passed). */
export function runBeats3(s) {
  const done = (s.vars.beats3 ||= []);
  for (const b of BEATS3) {
    if (s.day < b.at || done.includes(b.id)) continue;
    done.push(b.id);
    if (b.until != null && s.day > b.until) continue;
    b.run(s);
  }
}
