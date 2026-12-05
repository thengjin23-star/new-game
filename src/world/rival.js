// (2.1) 宿敵 (docs/2.1命中注定做法.md 二): the 天驕 the 命簿 writes for you — a name out of the book, a little
// stronger than you each time he comes (by simulation: one who keeps moving and strikes beats him; one who stands
// and trades blows does not), and he yields rather than dies. Up to five times, about a year apart, wherever you are
// on land (content/events/page.js pg_rival, pg_rival_again). Beat him twice, or let him come five times, and his line
// is written out. With your 潮生訣 in his hands (you would not take it), he comes sooner and a little stronger.
import { pick } from '../core/rng.js';
import { schedule, isScheduled } from '../core/schedule.js';
import { rumor } from './rumors.js';
import { addInk } from './page.js';

/** The names the book gives the ones it writes this way. */
export const RIVAL_NAMES = ['楚天行', '秦無涯', '顧長歌', '陸驚鴻', '韓凌霄', '方寒舟', '宋青崖', '白慕川'];
/** How much stronger than you he is (戰力), and with your 潮生訣 in his hands. */
export const RIVAL_EDGE = 1.1;
export const RIVAL_EDGE_MANUAL = 1.15;
/** How many times he comes at most, and how many times beaten before his line is done. */
export const RIVAL_MEETINGS = 5;
export const RIVAL_WINS = 2;
/** Days between his comings. */
export const RIVAL_GAP = [300, 420];

/** Your rival (null: the book has not written one). */
export const rivalOf = (s) => s.vars?.rival || null;

/** The book writes him (once); with your manual in his hands if you would not take it. */
export function makeRival(s, { manual = false } = {}) {
  if (!s.vars.rival) s.vars.rival = { name: pick(s, RIVAL_NAMES), met: 0, won: 0, lost: 0, manual, done: false };
  else if (manual) s.vars.rival.manual = true;
  return s.vars.rival;
}

/** How strong he is against you today (戰力): a little stronger than you, always. */
export function rivalPower(s, P) {
  return Math.round(P * (rivalOf(s)?.manual ? RIVAL_EDGE_MANUAL : RIVAL_EDGE));
}

/**
 * A meeting over: 'won' | 'lost' (you fought — the book's way: its ink, after the first, which is the line's own),
 * 'fled' | 'ignored'. Then he comes again a year or so on, unless his line is done. Returns whether it is.
 */
export function meetRival(s, how, { first = false } = {}) {
  const R = makeRival(s);
  R.met += 1;
  if (how === 'won') R.won += 1;
  if (how === 'lost') R.lost += 1;
  if (!first && (how === 'won' || how === 'lost')) addInk(s, 1);
  if (R.won >= RIVAL_WINS || R.met >= RIVAL_MEETINGS) {
    R.done = true;
    s.flags.rival_done = true;
    rumor(s, `天驕榜上的${R.name}，好些年沒有人見過他出手了。有人說，他命簿上那一行，寫完了。`, 'arc');
    return true;
  }
  if (!isScheduled(s, 'pg_rival_again')) schedule(s, 'pg_rival_again', ...RIVAL_GAP);
  return false;
}
