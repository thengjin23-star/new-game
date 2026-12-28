// (3.1) 重抄 (docs/3.1重抄做法.md 三): what happens on those days, whether you are there or not — word of it when you are
// not; 林塵, come to ask you what to do with the ring; who climbs the board after; how the three years end. The days, the
// cast and the copying of words: copies.js. The cards: content/events/copied.js.
//
// Each day below is one of the first hundred years', and comes round every hundred (from 三一一二 on). Done by name and by
// which time it was (s.vars.copy.done), never by an index. `until`: past this day of its own hundred years it is only
// marked done — a save that comes in late does not hear of it.

import { cnNum, dayAt } from '../core/calendar.js';
import { schedule } from '../core/schedule.js';
import { FIRST, WORD } from '../content/copied.js';
import { HUNDRED, breakupDays, copied, copyBook, copyOf, castOf, pactDays, playOf, playSeen } from './copies.js';
import { pageEnd } from './page.js';
import { rumor } from './rumors.js';

const alive = (s, id) => !!s.npcs?.[id]?.alive;

// ── what your page has come to, and what that does to it ──

/** How your own page ended (page.js): 'wash' | 'keep' | 'self' (your own line on it) | 'su' (a next page for 蘇清瑤) | 'none', not yet. */
export function wayOf(s) {
  const end = pageEnd(s);
  if (!end) return 'none';
  return end.how === 'write' ? (end.who === 'su' ? 'su' : 'self') : end.how;
}
/** Has the boy walked out of it that time? (your own line on your page: he says 「好。」 and goes) */
export const walkedOff = (s, k) => (playSeen(s, k)?.way ?? wayOf(s)) === 'self';

/**
 * Is there a ring on the boy's hand? 林塵 has handed it on; or he is dead, or nobody asked him, and it has found its own way.
 * Not if he kept it, nor if it lies in the river.
 */
export function ringOn(s) {
  if (s.flags.lin_ring_thrown) return false;
  return s.vars.copy?.ring !== 'kept';
}

/** How the three years end, the k-th time: 'gone' | 'bare' (no ring) | 'both' (you walked up to them) | 'won' (you said your line) | 'copied'. */
export function pactAs(s, k) {
  if (walkedOff(s, k)) return 'gone';
  if (!ringOn(s)) return 'bare';
  return { up: 'both', line: 'won' }[playSeen(s, k)?.how] || 'copied';
}
/** …as it is written, that is. */
const asWritten = (s, k) => ['copied', 'won'].includes(pactAs(s, k));

/** 臨江城's 天驕榜: who of them stands where, a hundred years after 林塵 did, to the month: [[place, name]]; the third is the last who got so far. */
export function climbers(s) {
  const out = [];
  let third = null;
  for (let k = copyOf(s); k >= 1; k--) {
    if (!asWritten(s, k)) continue;
    const d = s.day - k * HUNDRED;
    const place = d < dayAt(4, 9) ? null : d < dayAt(5, 6) ? 91 : d < dayAt(6, 1) ? 37 : 3;
    if (place === 3) third ||= castOf(k).boy;
    else if (place) out.push([place, castOf(k).boy]);
  }
  return third ? [[3, third], ...out] : out;
}

// ── 傳戒 ──

/** The last day on which he may still be asked: five days before it begins. */
const RING_LEAVES = 5;
/** How far he must be your friend to do as he likes with it (not as he is told). */
export const RING_OWN = 60;

/** What he does, left to himself: he keeps it, if the third fight was their own, or if he has had a friend; or it goes where it says. */
export function ringByHim(s) {
  copyBook(s).ring = s.flags.duel3_hand || (s.npcs.lin_chen?.favor || 0) >= RING_OWN ? 'kept' : 'passed';
}

// ── the days ──

const word = (s, text) => rumor(s, text, 'arc');
const LATE = 150;

const DAYS = [
  // the autumn before: two words out of the ring, and he comes to you with them (wherever you are)
  {
    id: 'ring', at: dayAt(-1, 9), until: dayAt(0, 1, 10),
    run(s, k) {
      if (copyBook(s).ring || !alive(s, 'lin_chen') || !s.npcs.lin_chen.met) return;
      schedule(s, 'cp_ring', 0, 2, { expire: breakupDays(k)[0] - RING_LEAVES - s.day - 2 });
    },
  },
  { id: 'hint', at: dayAt(0, 1, 11), until: dayAt(0, 1, 30), run: (s, k) => rumor(s, WORD.hint(castOf(k)), 'hint') },
  // nobody asked him, or you were nowhere to be found: it goes its own way
  {
    id: 'given', at: dayAt(0, 1, 26), until: dayAt(3, 2, 20),
    run(s, k) {
      const B = copyBook(s);
      if (B.ring) return;
      const c = castOf(k);
      const heard = (text) => s.day < breakupDays(k)[1] && word(s, text);
      if (s.flags.lin_ring_thrown) {
        if (alive(s, 'lin_chen')) heard(WORD.empty(c));
      } else if (!alive(s, 'lin_chen')) heard(WORD.washed(c));
      else {
        ringByHim(s);
        heard(B.ring === 'passed' ? WORD.given(c) : WORD.empty(c));
      }
    },
  },
  {
    id: 'breakup', at: dayAt(0, 3), until: dayAt(0, 3) + LATE,
    run(s, k) {
      const P = playOf(s, k);
      P.way ??= wayOf(s);
      P.gone = walkedOff(s, k);
      if (!P.seen) word(s, P.gone ? WORD.walked(castOf(k)) : copied(FIRST.breakup, k));
    },
  },
  {
    id: 'test', at: dayAt(0, 8), until: dayAt(0, 8) + LATE,
    run(s, k) {
      const P = playOf(s, k);
      if (!P.test && P.how !== 'up' && !walkedOff(s, k)) word(s, copied(FIRST.test, k));
    },
  },
  { id: 'recruit', at: dayAt(2, 10), until: dayAt(2, 10) + LATE, run: (s, k) => asWritten(s, k) && word(s, copied(FIRST.recruit, k)) },
  {
    id: 'pact', at: dayAt(3, 3, 15), until: dayAt(3, 3, 15) + LATE,
    run(s, k) {
      const P = playOf(s, k);
      P.pact ||= pactAs(s, k);
      if (P.pactSeen) return;
      const say = { gone: WORD.absent, bare: WORD.bare, both: WORD.both }[P.pact];
      word(s, say ? say(castOf(k)) : copied(FIRST.pact, k));
    },
  },
  { id: 'ye', at: dayAt(3, 6), until: dayAt(3, 6) + LATE, run: (s, k) => k === 1 && asWritten(s, k) && alive(s, 'ye_guhan') && word(s, WORD.ye(castOf(k))) },
];

/** Every day (arcs.js recurring). */
export function runBeats4(s) {
  for (const B of DAYS) {
    const k = Math.floor((s.day - B.at) / HUNDRED);
    if (k < 1 || (s.vars.copy?.done?.[B.id] || 0) >= k) continue;
    (copyBook(s).done ||= {})[B.id] = k;
    if (s.day <= B.until + k * HUNDRED) B.run(s, k);
  }
}

// ── being told ──

/** Has any of them been seen? */
const seenOne = (s) => Object.values(s.vars?.copy?.plays || {}).some((P) => P.seen);

/** In seclusion (core/actions.js wakers): woken three days before the first of them you could see; once in a life. */
export function copyWake(s) {
  if (s.vars?.copy?.woke || seenOne(s)) return null;
  const k = copyOf(s) + (s.day > breakupDays(copyOf(s))[0] ? 1 : 0);
  if (k < 1) return null;
  const until = breakupDays(k)[0];
  return { at: until - 3, until, mark: () => { copyBook(s).woke = true; } };
}

/** The line at the top (guide.js): while it is on, and you have not been. */
export function copyGoal(s) {
  const k = copyOf(s);
  if (k < 1) return null;
  const c = castOf(k);
  const P = playSeen(s, k);
  const [from, to] = breakupDays(k);
  if (s.day >= from - 20 && s.day < to && !P?.seen) {
    return { key: 'copy:breakup', text: `青石鎮：${c.his}家大門`, why: `二月裡，${c.hers}家要到${c.his}家退婚。這件事，你好像在哪裡${s.flags.lin_breakup_seen || seenOne(s) ? '看' : '聽'}過。三月以前去，都來得及。` };
  }
  const [start, end] = pactDays(k);
  if (s.day >= start && s.day < end && !P?.pactSeen && (P?.seen || P?.way)) {
    return { key: 'copy:pact', text: `青石鎮：${c.hers}家大門`, why: `三年之約到了。${c.hers}家演武場，三月十五以前。${P?.seen ? '你看過開頭。' : `上回那一場，你聽說過。這是第${cnNum(k + 1)}遍了。`}` };
  }
  return null;
}
