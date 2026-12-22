// (2.2) 手指的後續 (docs/2.2擺渡人做法.md 三): as the finger on 玉指峰 was left, what comes after it.
//
// - Destroyed: 衛長庚 goes down off the mountain to see where the ink goes in the end — at 鯨落, on the sea of 歸墟一帶,
//   watching the black drift east (content/events/finger.js fg_wei_jingluo).
// - Sealed back: 衛長庚 a 散修 in 望潮城's 酒肆, living where no page holds its ink (fg_wei_wangchao); and 葉孤寒 writes:
//   the shadow of the hand at night on 玉指峰 — the night of the next 初一, a story fight on the peak till dawn
//   (fg_ye_letter, fg_yz_night). Not there: he holds it alone, and is hurt.
// - Taken: 衛長庚 finds you once, ashore, and asks you to throw it into 歸墟 (fg_wei_taken; 2.3 is where it can be).
// - Given to the court: 海上的血月 (world/night.js SEA; content/events/seanight.js).
//
// Kept in s.vars.finger: { at (the day this began), old (an old save, come in long after the peak), wei (where 衛長庚
// went), letter ('sent' | 'read'), night (its day), held ('together' | 'thrown' | 'alone'), up ('there' while 葉孤寒 is on
// the peak for it, 'back' once he has gone home), from (where he was) }.
import { schedule, isScheduled } from '../core/schedule.js';
import { rumor } from './rumors.js';

/** Days after the finger is seen to before 衛長庚 goes where he goes (an old save come in long after: he is gone already). */
export const WEI_AFTER = 45;
/** Days after the finger is seen to (an old save: after it comes in) before 葉孤寒's letter may come, a month on at the most (for one who sealed it back). */
export const YE_LETTER_AFTER = 30;

/** The book-keeping, begun: from the day of the peak; or, for an old save come in long after it, from today (衛長庚 already gone). */
function begin(s) {
  const fd = s.vars.finger_day ?? s.day;
  return s.day > fd + WEI_AFTER ? { at: s.day, old: true } : { at: fd };
}

/** The 初一 (no moon) a week off at the least. */
export const nextNewMoon = (day) => Math.ceil((day + 8) / 30) * 30;

/** 玉指峰那一夜's day (null: not set). */
export const yzNightDay = (s) => s.vars?.finger?.night ?? null;

/** Is it that night now: after dusk on its day, or before dawn the next? */
export function yzNightNow(s) {
  const d = yzNightDay(s);
  if (d == null || s.vars.finger.held) return false;
  return (s.day === d && s.tod >= 19) || (s.day === d + 1 && s.tod < 5);
}

/** Has that night been, one way or another? */
export const yzNightDone = (s) => !!s.vars?.finger?.held;

/** The night gone by and nothing set down of it yet (the morning after, you not there): he held it alone, and is hurt. */
export function yzNightMissed(s) {
  const d = yzNightDay(s);
  if (d == null || s.vars.finger.held || s.day <= d || yzNightNow(s)) return false;
  s.vars.finger.held = 'alone';
  s.flags.yz_ye_hurt = true;
  return true;
}

/** Is 葉孤寒 up on the peak now, for that night: from the day before it to the day after? */
export const yeOnPeak = (s) => s.vars?.finger?.up === 'there';

/** 葉孤寒 up on the peak for that night, and home again after it (what waits for him at 天劍宗 waits till then). */
function yeUpAndBack(s, F) {
  const Y = s.npcs.ye_guhan;
  if (F.night == null || !Y?.alive) return;
  if (!F.up && s.day >= F.night - 1 && s.day <= F.night + 1) {
    F.up = 'there';
    F.from = Y.loc;
    Y.loc = 'yuzhi';
  } else if (F.up === 'there' && s.day > F.night + 1) {
    F.up = 'back';
    if (Y.loc === 'yuzhi') Y.loc = F.from || 'tianjian';
  }
}

/** Each day (world/beats3.js runBeats3): 衛長庚 on his way; 葉孤寒's letter; the night gone by without you. */
export function fingerDays(s) {
  const f = s.flags;
  if (!f.finger_done) return;
  const F = (s.vars.finger ||= begin(s));
  const W = s.npcs.wei_changgeng;
  if (!F.wei && (F.old || s.day >= F.at + WEI_AFTER)) {
    if (!W?.alive) F.wei = 'gone';
    else if (f.finger_destroyed) {
      F.wei = W.loc = 'jingluo';
      rumor(s, '欽天監的衛監正辭了官，一個人下了玉指峰，往東邊去了。有人在海上見過他：站在一條鯨魚的骨頭上，看著海。', 'arc', 'wei_changgeng');
    } else if (f.finger_sealed) {
      F.wei = W.loc = 'wangchao';
      rumor(s, '欽天監散了。前監正衛長庚把官印留在了玉指峰頂，聽說去了海邊的望潮城，在酒肆裡喝酒，誰也不知道他是誰。', 'arc', 'wei_changgeng');
    } else if (f.finger_taken) {
      F.wei = 'land';
      schedule(s, 'fg_wei_taken', 0, 30);
    } else F.wei = 'court';
  }
  if (f.finger_sealed && !F.letter && s.day >= F.at + YE_LETTER_AFTER && s.npcs.ye_guhan?.alive && !isScheduled(s, 'fg_ye_letter')) {
    F.letter = 'sent';
    schedule(s, 'fg_ye_letter', 0, 30);
  }
  yeUpAndBack(s, F);
  if (s.day > F.night + 1 && yzNightMissed(s)) {
    rumor(s, '初一那一夜，玉指峰頂上有東西從天上伸下來。天劍宗的葉孤寒一個人守在池邊，守到了天亮。下山的時候，他的劍斷了半截，左手抬不起來。', 'arc', 'ye_guhan');
  }
}

/** 葉孤寒's letter read: the night set for the next 初一, on the peak. */
export function setYzNight(s) {
  const F = (s.vars.finger ||= { at: s.day });
  F.letter = 'read';
  if (F.night != null) return F.night;
  F.night = nextNewMoon(s.day);
  schedule(s, 'fg_yz_night', F.night - s.day, F.night - s.day, { node: 'yuzhi', expire: 1 });
  return F.night;
}
