// (2.0) When 上官家's 樓船 go out to sea: once the night of the blood moon is past and the 戒嚴 lifted (two months
// and more after it — the winter of 3022, or of the year it came). Kept on its own so the timeline (arcs.js) and
// the ways between the maps (atlas.js) can both ask without needing each other.
import { dayAt } from '../core/calendar.js';

/** Do 上官家's 樓船 sail between 臨江碼頭 and 望潮港 now? */
export function seaRoute(s) {
  return !!s.flags?.blood_night_done && s.day >= (s.vars?.bloodNight ?? dayAt(10, 7, 15)) + 75;
}
