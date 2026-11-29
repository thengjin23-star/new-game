// (2.0) 你那一頁 (docs/第三章規劃.md 八): the night of the blood moon, the book spread across the sky saw the blank
// where you are, and the hand that writes it turned round. Some months after the night (sooner for one the ink
// got onto: 墨滿 that night, or the finger taken from the peak) it writes the first stroke of a page for you —
// wherever you are, but not out on the sea, where the ink will not hold (it waits till you are ashore on another
// map). 2.0 has only that first stroke; 2.1 brings the rest (the lines it writes, and what each would make of you).
import { nightDay } from './night.js';

/** Is this the sea (the map on it), where the book's ink will not hold? */
export const atSea = (s) => s.world?.map === 'wuhai';

/** How many days after the night the first stroke comes: half a year, or a quarter for one with the ink on them. */
export function firstStrokeDay(s) {
  const inked = !!s.flags?.night_ink_full || !!s.flags?.finger_taken;
  return nightDay(s) + (inked ? 90 : 180);
}

/** Is the first stroke due now (the night past, its day come, and you ashore off the sea)? */
export function firstStrokeDue(s) {
  return !!s.flags?.blood_night_done && !s.flags.page_first && s.day >= firstStrokeDay(s) && !atSea(s);
}

/** What the system can read of your page (null before there is anything on it). */
export function pageLine(s) {
  if (!s.flags?.page_first) return null;
  if ((s.sys?.lv || 0) < 5) return '系統看不清。只知道命簿上，有一頁開始有字了：你的那一頁。';
  return `命簿：一個名字的第一筆，寫到一半，墨就洇開了。${s.flags.sea_sleep ? '——在海上，這一筆淡了一點。' : ''}`;
}
