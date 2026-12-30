// 天驕榜 (3.1): the board copies itself, as the book does. 石 at the hundredth, a 南宮 at the fiftieth, 慕容家's heir at the
// tenth — other names every fifty years or so, the same words said of them; and after two hundred years the first names
// again. (Its rows: content/events/zhongzhou.js boardText; the capital's: tianyan.js wc_board.)
import { START_YEAR, ago, yearNow } from '../core/calendar.js';
import { whoNow } from './heirs.js';
import { officeShut, sameDay } from './dayan.js';

const NAMES = {
  bang_100: ['石敢當', '石不讓', '石肯接', '石還在'],
  bang_50: ['南宮燕', '南宮鴻', '南宮鷺', '南宮鳶'],
  bang_10: ['慕容長風', '慕容長河', '慕容長空', '慕容長夜'],
};
/** Until which year of the two hundred each set hangs there. */
const UNTIL = [53, 100, 150, 200];
/** Who has that place now (key: the flag of having beaten them, zhongzhou.js CHALLENGERS). */
export const onBoard = (s, key) => NAMES[key][UNTIL.findIndex((y) => (yearNow(s) - START_YEAR) % 200 < y)];

/** 欽天監 gone (the finger sealed back: content/events/finale.js), or shut up in its one day (dayan.js): nobody copies the board any more. It goes on changing. */
export const uncopied = officeShut;
/** …and as one says it there: 欽天監 is no more, or it is only that nobody comes out of it. */
export const officeGone = (s) => (sameDay(s) ? '欽天監的人不出來了' : '欽天監散了');

/** Who is first, and of what house: 葉孤寒 (in his time the one who holds 天劍宗's sword); without him, a third prince of 大衍 — there always is one. */
export const firstOnBoard = (s) => (s.npcs.ye_guhan?.alive ? ['葉孤寒', `天劍宗${yearNow(s) >= 3060 ? '掌劍人' : '劍子'}`] : ['大衍三皇子', '大衍皇朝']);

/** The sixty-seventh, 謝家's: him, and still him; the one after him struck it out (''); then whoever has 謝家 (null: nobody has). */
export function sixtySeventh(s) {
  const X = whoNow(s, 'xie_xuanlang');
  if (!X) return null;
  if (!X.heir) return yearNow(s) < 3070 ? '謝玄朗（天劍宗外門・謝家）' : `謝玄朗（謝家）——${ago(s, 0)}年了，還是第六十七。`;
  if (X.name === '謝無咎') return '';
  return `${X.name}（${X.name === '謝玄朗' ? '天劍宗外門・' : ''}謝家）`;
}
