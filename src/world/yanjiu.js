// (3.2) 衍九 (docs/3.2化神做法.md 二). The ninth emperor of 大衍 has read, to the month, when his body stops; the gate will not
// open before that. In the third 重 of 化神's 雷劫 the 元嬰 leaves the body to meet the thunder, and for that while there is nobody
// in yours. He says beforehand that he will come for it then — a game wants it settled first who has black — and he comes.
//
// Here: when he says it, when he comes and how strong, and what becomes of him. The fight: world/yanfight.js. What is told:
// content/events/yanjiu.js.
//
// s.vars.yj = { told: the day he said it, said: 'come' | 'guard' | 'gate' (your answer), why: the day he told you what for,
//   promise: the day you said you would take his star through the gate, n: how often he has come, lost: how often of those the
//   thunder had you both, beat: the day he owned himself beaten, walk: the day he set out for 雷澤, late: the day he told you he had
//   come too late, sent: the day you told him 「現在不行」, end: { how: 'star' (by the thunder, his star in your hand) | 'stone' (by the thunder, in the middle of it) |
//   'old' (on his day), day, taken: the day you picked his star up off the plain } }
// s.jie.yj, in the 劫 that is going on: 'fight' | 'sit' (beside you: you promised) | 'sat' (beaten, he sits there) | 'away' (you
//   asked him to go) | 'stone'. (The game closed in the middle, it begins again from the first bolt; and he comes as this says.)
//
// Imports next to nothing: the map's own data asks it where he is, before the rest of the world is there.

import { dayAt } from '../core/calendar.js';

export const YAN = 'yan_jiu';
const BOARD = 'houmen';
export const YAN_WATER = 'leize';

/** His day: 天元三千四百零一年五月. It is written, and he has read it many times. */
export const HIS_DAY = dayAt(389, 5, 1);

/** What there is between you and him (null: nothing yet)… */
export const yjOf = (s) => s.vars?.yj || null;
/** …and the same, to write in. */
export const yjState = (s) => (s.vars.yj ||= {});

const man = (s) => s.npcs?.[YAN];
export const yanLives = (s) => !!man(s) && man(s).alive !== false;
/** Is he at the board on 候門坡 (and not gone, nor by the water at 雷澤, waiting for you)? */
export const yanAtBoard = (s) => yanLives(s) && man(s).loc === BOARD;
export const yanWaits = (s) => yanLives(s) && man(s).loc === YAN_WATER;
/** How it ended for him (null: it has not). */
export const yanEndOf = (s) => yjOf(s)?.end || null;
/** Is his star in your hand? */
export const yanCarried = (s) => !!yanEndOf(s) && (yanEndOf(s).how === 'star' || yanEndOf(s).taken != null);

/** Has he something to tell you that he has not told you yet? (To one of 元嬰後期: it will not be long now.) */
export const yanWouldTell = (s) => yanAtBoard(s) && yjOf(s)?.told == null && yjOf(s)?.promise == null && !yjOf(s)?.n && s.player.realm === 4 && s.player.stage >= 2;

// ── the thunder ──

/** Once the third 重 is there: how he comes — null (he does not) | 'ask' (a card first) | as it was settled. */
export function yanComes(s) {
  const J = s.jie;
  // (one of 3.1's, closed in the middle of it: as it was then)
  if (J?.kind !== 'leijie' || J.until == null || !yanLives(s)) return null;
  if (J.yj) return J.yj === 'away' || J.yj === 'stone' ? null : J.yj;
  if (!yanAtBoard(s)) return null;
  // (he has said that he lost; he does not come to play the same game over)
  const Y = yjOf(s);
  return Y?.beat != null && Y.promise == null ? null : 'ask';
}

/** To walk into an empty body he has to be half empty himself: as strong as you are, and a little. */
export const YAN_EDGE = 1.15;
/** The thunder had him too, every time it had you: so much weaker, the next. */
const HURT = 0.9;
export const yanPower = (s, P) => Math.round(P * YAN_EDGE * HURT ** (yjOf(s)?.lost || 0));

/** It is over with him: how, and where. */
export function yanEnd(s, how, at = s.player.loc) {
  const n = man(s);
  if (!yanLives(s)) return false;
  yjState(s).end = { how, day: s.day };
  Object.assign(n, { alive: false, diedDay: s.day, went: how === 'old' ? 'age' : how, wentAt: how === 'old' ? n.loc : at });
  return true;
}

/** You will take his star through the gate. Once you are through the thunder yourself, he has somewhere to go first. */
export function yanPromise(s) {
  const Y = yjState(s);
  Y.promise ??= s.day;
  if (s.player.realm < 5 || !yanAtBoard(s)) return;
  Y.walk = s.day;
  man(s).loc = YAN_WATER;
}

/**
 * The 劫 is over (core/jie.js jieOver; was: s.jie as it was; came: he was there, this time — the game closed in the middle, and
 * you down before he came again, he was not): what became of him in it. What there is to tell of it comes after (s.queue);
 * returns what you saw of him as you fell: 'hand' | 'beat' | null.
 */
export function yanOver(s, how, was, came) {
  const won = how === 'won';
  if (was.yj === 'stone') s.queue.push('yj_stone');
  if (!came) return null;
  const Y = yjState(s);
  if (was.yj === 'sit') {
    yanEnd(s, 'star');
    s.queue.push('yj_star');
  } else if (was.yj === 'fight' && !won) {
    Y.lost = (Y.lost || 0) + 1;
    return 'hand';
  } else if (was.yj === 'fight' || was.yj === 'sat') {
    // (what he had put by for a thousand years went into that: his hair is white)
    Y.beat ??= s.day;
    man(s).white = true;
    if (!won) return 'beat';
    s.queue.push('yj_sat');
  }
  return null;
}

// ── his own day ──

/** (daily: world/arcs.js) The month that is written, come round. rumor: how word of it gets about (world/rumors.js). */
export function runYan(s, rumor) {
  if (s.day < HIS_DAY || !yanLives(s)) return;
  const n = man(s);
  const waiting = yanWaits(s);
  yanEnd(s, 'old');
  if (!n.met) return;
  rumor(s, waiting
    ? '從天傾那邊回來的人說，雷澤水邊坐過一個白頭髮的老人，膝上擺著一張空棋盤。有一天雷停了，他也不在了。'
    : '候門坡少了一個人。那一天早上，他報了一個「零」，坐下來，落了一子。不鞘等了很久，才發現輪到自己了。', 'life', YAN);
}

// ── the line at the top ──

/** Something of his that wants doing (null: nothing). */
export function yanGoal(s) {
  if (!yanLives(s)) return null;
  const Y = yjOf(s);
  if (yanWaits(s)) return { key: 'yj:leize', text: '去雷澤，水邊', why: '衍九先去了。他說他走得慢，你來的時候，往水邊找。' };
  if (s.flags.hm_met && yanWouldTell(s)) return { key: 'yj:told', text: '候門坡：衍九有話說', why: '雲娘託人帶了一句話：「他這幾天，不報數了。等你來。」你離化神，也不遠了。' };
  if (s.player.realm >= 5 && yanAtBoard(s) && Y?.sent != null && Y.late == null && Y.beat == null && Y.promise == null) return { key: 'yj:late', text: '候門坡：找那個下棋的人', why: '你渡劫的時候，有一個人從雲裡走下來，問了你一句話。他說他在候門坡下棋。' };
  return null;
}
