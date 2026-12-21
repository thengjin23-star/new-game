// (2.0) 你那一頁 (docs/第三章規劃.md 八): the night of the blood moon, the book spread across the sky saw the blank
// where you are, and the hand that writes it turned round. Some months after the night (sooner for one the ink
// got onto: 墨滿 that night, or the finger taken from the peak) it writes the first stroke of a page for you —
// wherever you are, but not out on the sea, where the ink will not hold (it waits till you are ashore on another
// map).
//
// (2.1 命中注定, docs/2.1命中注定做法.md 一) After that first stroke the hand writes your page a line at a time,
// copying the old 氣運之子's life onto you: a 地品 manual, a match and its breaking, a contest, a secret realm, a
// rival, signs in the sky when you form your 元嬰. Each line, once written, has its day; on it, the world makes
// it so, wherever you are on land — and you may go along with it (what it gives is real, and so is its ink), not
// go along with it (at a cost, no ink), or be out on the sea (the ink will not hold: it passes you by). A line
// coming due while you sit in seclusion: the system wakes you three days before (you may turn that off); sat
// through, it passes. The ink adds up: at 3 the 天驕榜 has your name; at 6 the 劫 finds you (2.1 R6); at 9 the
// ink-black you walks at night (2.3).
//
// (2.3 歸墟, docs/2.3歸墟做法.md 三) At 歸墟's bottom it ends, once: washed out in the last of the 天河's water
// ('wash': no ink holds on you, nothing more is written); kept ('keep': as it was — the board, the 劫, and a little
// luck; but the book copies nothing past 化神); or, with the finger taken, a line written with it ('write': on your
// own page 「一介散修。」, and it is closed as a washed one is; or a next page for 蘇清瑤, and yours is kept).
//
// Kept in s.vars.page: { ink, lines: [{ id, writ, due, how, at, woke }], wake, marks, end }. Its lines are their own
// table here, never world/arcs.js BEATS (a save keeps an index into those). end (2.3): { how, day, ink, who }.
import { nightDay, ringHolds } from './night.js';
import { schedule } from '../core/schedule.js';
import { randInt } from '../core/rng.js';
import { fmtDate } from '../core/calendar.js';
import { rumor } from './rumors.js';

/** The maps of 無盡海 (2.0 望潮一帶; 2.2 歸墟一帶), where the book's ink will not hold. */
export const SEA_MAPS = ['wuhai', 'guixu'];
/**
 * Is this the sea (a map on it), where the book's ink will not hold? (2.2: but for 望潮城 itself, within the year
 * after 欽天監's ring was drawn round it — one in the city is not hiding on the sea: world/night.js ringHolds.)
 */
export const atSea = (s) => SEA_MAPS.includes(s.world?.map) && !ringHolds(s);

/** How many days after the night the first stroke comes: half a year, or a quarter for one with the ink on them. */
export function firstStrokeDay(s) {
  const inked = !!s.flags?.night_ink_full || (!!s.flags?.finger_taken && !s.flags?.finger_thrown);
  return nightDay(s) + (inked ? 90 : 180);
}

/** Is the first stroke due now (the night past, its day come, and you ashore off the sea)? */
export function firstStrokeDue(s) {
  return !!s.flags?.blood_night_done && !s.flags.page_first && s.day >= firstStrokeDay(s) && !atSea(s);
}

// ── the lines ──

/**
 * The lines the hand copies onto your page (2.1: six; a later version adds to the end). words: as written;
 * ink: what going along with it puts on you; where: what the system can say of where it comes ('here': wherever
 * you are on land); gives: what going along with it gives (as the system reads it at 七級); undated: it has no
 * day (it comes at the gate of 元嬰).
 */
export const STROKES = {
  manual: { words: '得一部地品功法。', ink: 1, where: 'here', gives: '一部地品功法' },
  match: { words: '訂下一門親事，三年後被退婚。', ink: 2, where: 'here', gives: '三年之約；名聲與機緣' },
  contest: { words: '大比，奪魁。', ink: 1, where: 'contest', gives: '法寶與名聲' },
  secret: { words: '秘境開啟，得一件靈寶。', ink: 1, where: 'here', gives: '一件靈寶' },
  rival: { words: '宿敵。', ink: 1, where: 'here', gives: '一次比一次強的對手' },
  ying: { words: '結嬰，天降異象。', ink: 3, where: 'ying', gives: '結嬰時機率大增、心魔變弱', undated: true, when: '你結嬰的時候' },
  // (2.2) 王二's grandson come out to sea to find you (world/beats3.js; content/events/years3.js atu_meet): the book
  // would have him your disciple — the old 氣運之子 had one
  disciple: { words: '收徒。', ink: 1, where: 'atu', gives: '一個叫你師父的人', undated: true, when: '阿土來找你的時候' },
};

/** The dated lines, in the order the hand writes them. */
export const ORDER = ['manual', 'match', 'contest', 'secret', 'rival'];

/** The line it writes after the last of them, with nothing under it (it cannot copy past 化神). */
export const LAST_WORDS = '……飛升。';

/** For one who destroyed the finger, the hand copies with old ink: this line runs dry halfway. */
export const BROKEN = 'secret';
export const BROKEN_WORDS = '秘境開啟，得一件——';

/** Days after a line is settled (or after the first stroke) before the hand writes the next, at night, ashore. */
export const WRITE_AFTER = [30, 60];
/** Days from a line's writing to its day: the first about a year after the first stroke, then one to two years. */
export const GAP = { first: [300, 360], next: [330, 690] };
/** Days a line waits for you ashore after its day; out on the sea all of them, it passes you by. */
export const WINDOW = 10;
/** Days before a line's day the system wakes you from seclusion. */
export const WAKE = 3;
/** What the ink comes to, and when. */
export const INK_MARKS = [3, 6, 9];

/** The event that makes a line so on its day (one without its own: the plain one). */
export const DUE_EVENT = { manual: 'pg_manual', match: 'pg_match', contest: 'pg_contest', secret: 'pg_secret', rival: 'pg_rival' };
export const dueEvent = (id) => DUE_EVENT[id] || 'pg_due';

/** Your page's book-keeping (null before the first stroke). */
export const pageOf = (s) => s.vars?.page || null;

/** The finger in your keeping still ((2.3) not thrown into 歸墟). */
const fingerOn = (s) => !!s.flags?.finger_taken && !s.flags?.finger_thrown;

/** Ink you start with: the night's (墨滿 +2), the finger's (taken: +3); (2.2) 望潮城's ring, drawn with your own hand (+2). */
export function startInk(s) {
  return (s.flags?.night_ink_full ? 2 : 0) + (fingerOn(s) ? 3 : 0) + (s.flags?.sea_court_drew && s.vars?.seaNight?.held?.[1] ? 2 : 0);
}

/**
 * How fast the hand writes you: with the finger in your keeping, faster; with it destroyed, slower (old ink). (2.3)
 * Thrown into 歸墟, it is not on you any more: the usual pace.
 */
export function pace(s) {
  return fingerOn(s) ? 0.7 : s.flags?.finger_destroyed ? 1.5 : 1;
}

/** Your page's ink. */
export const inkOf = (s) => pageOf(s)?.ink || 0;

/** A line on your page (the last one written with that id), or null. */
export const lineOf = (s, id) => pageOf(s)?.lines.find((l) => l.id === id) || null;

/** The dated lines written and not yet settled (one, as a rule; two when one was brought forward), soonest first. */
export const openLines = (s) => (pageOf(s)?.lines || []).filter((l) => l.due != null && !l.how).sort((a, b) => a.due - b.due);

/** The soonest dated line written and not yet settled, or null. */
export const openLine = (s) => openLines(s)[0] || null;

/** The next dated line the hand will write (null: none left in this version; or the page closed to it). */
export function nextToWrite(s) {
  const P = pageOf(s);
  if (!P || pageClosed(s)) return null;
  return ORDER.find((id) => !P.lines.some((l) => l.id === id)) || null;
}

/** Start your page's book-keeping once the first stroke is on it (the next line to be written a month or two on). */
export function openPage(s) {
  if (!s.flags?.page_first) return null;
  if (s.vars.page) return s.vars.page;
  s.vars.page = { ink: startInk(s), lines: [], wake: true, marks: [] };
  markInk(s);
  schedule(s, 'pg_write', ...WRITE_AFTER);
  return s.vars.page;
}

/** The hand writes the next line now (the pg_write event): its day set, its event waiting for it. Returns the line. */
export function writeNext(s) {
  const P = pageOf(s) || openPage(s);
  const id = nextToWrite(s);
  if (!P || !id) return null;
  return writeLine(s, id);
}

/**
 * Write a line (in at days from now: its own day; by default a year or two on, as the hand writes you). A line
 * that runs dry (BROKEN, for one who destroyed the finger) is settled as it is written.
 */
export function writeLine(s, id, inDays = null) {
  const P = pageOf(s) || openPage(s);
  if (!P || lineOf(s, id)) return lineOf(s, id);
  // ((2.3) a page closed to the hand takes no more lines)
  if (pageClosed(s)) return null;
  if (id === BROKEN && s.flags.finger_destroyed) {
    const L = { id, writ: s.day, due: null, how: 'broken', at: s.day };
    P.lines.push(L);
    writeLater(s);
    return L;
  }
  const first = !P.lines.some((l) => l.due != null || l.how === 'broken');
  const [a, b] = first ? GAP.first : GAP.next;
  const days = inDays ?? Math.round(randInt(s, a, b) * pace(s));
  const L = { id, writ: s.day, due: s.day + days, how: null, at: null };
  P.lines.push(L);
  schedule(s, dueEvent(id), days, days, { expire: WINDOW, data: { line: id } });
  return L;
}

/** A line's day, brought nearer (a rival who has your manual comes sooner); written now if it was not yet. */
export function bringForward(s, id, inDays) {
  const L = lineOf(s, id);
  if (!L) return writeLine(s, id, inDays);
  if (L.how || L.due == null || L.due <= s.day + inDays) return L;
  L.due = s.day + inDays;
  L.woke = false;
  s.sched = s.sched.filter((x) => x.data?.line !== id);
  schedule(s, dueEvent(id), inDays, inDays, { expire: WINDOW, data: { line: id } });
  return L;
}

/** Is a line waiting on you now (written, its day come, not yet past its ten days, not settled)? */
export function lineDue(s, id) {
  const L = lineOf(s, id);
  return !!L && !L.how && L.due != null && s.day >= L.due && s.day <= L.due + WINDOW;
}

/**
 * Settle a line: 'follow' (went along with it: its ink is on you), 'refuse' (did not), 'sea' (out on the sea
 * through its days), 'secl' (sat through it in seclusion), 'gone' (it came and went without you). A dated line
 * settled: the hand writes the next a month or two on.
 */
export function settle(s, id, how, { ink = true } = {}) {
  const P = pageOf(s);
  const L = lineOf(s, id);
  if (!P || !L || L.how) return false;
  L.how = how;
  L.at = s.day;
  s.sched = s.sched.filter((x) => x.data?.line !== id);
  // (ink: false — gone along with, its ink still to come: the contest's, when you take it)
  if (how === 'follow' && ink) addInk(s, STROKES[id]?.ink || 0);
  if (L.due != null) writeLater(s);
  // (the first of them settled, however it went: the old voice begins to come — content/events/page.js pg_voice)
  if (L.due != null && !s.flags.voice_started) {
    s.flags.voice_started = true;
    schedule(s, 'pg_voice', ...VOICE_FIRST);
  }
  return true;
}

/** Days after the first line is settled before the old voice comes the first time; and between its comings. */
export const VOICE_FIRST = [150, 250];
export const VOICE_GAP = [300, 420];
/** What it offers, in order: 修為灌頂, 神功秘籍, 無敵天賦 — the three the system began by saying it would not give you. */
export const VOICE_OFFERS = ['guanding', 'shengong', 'tianfu'];

/** The hand writes the next line a month or two on (if there is one left to write, and it is not already coming). */
function writeLater(s) {
  if (nextToWrite(s) && !s.sched.some((x) => x.ev === 'pg_write')) schedule(s, 'pg_write', ...WRITE_AFTER);
}

/** Ink on you (and what comes of it as it passes 3, 6, 9); (2.3) none holds on a page closed to the hand. */
export function addInk(s, n) {
  const P = pageOf(s) || openPage(s);
  if (!P || !(n > 0) || pageClosed(s)) return;
  P.ink += n;
  markInk(s);
}

/** What the ink has come to, marked once each (3: the 天驕榜 has your name). */
function markInk(s) {
  const P = pageOf(s);
  for (const m of INK_MARKS) {
    if (P.ink < m || P.marks.includes(m)) continue;
    P.marks.push(m);
    s.flags[`page_ink${m}`] = true;
    if (m === 3) rumor(s, '臨江城的天驕榜上，第一百名下面那一格空白，有字了。茶客們湊過去看，誰也沒聽過那個名字。', 'arc');
  }
}

/**
 * Each day (world/arcs.js): the page opened once the first stroke is on it; the undated line about 元嬰 written
 * once you are 金丹 (never, past it); a dated line whose ten days have gone by without it settled by where you
 * were (at sea, in seclusion, or elsewhere).
 */
export function pageDays(s) {
  if (!s.flags?.page_first) return;
  const P = s.vars.page || openPage(s);
  // ((2.3) closed to the hand: nothing more is written, nothing waits)
  if (pageClosed(s)) return;
  if (s.player.realm === 3 && !lineOf(s, 'ying')) P.lines.push({ id: 'ying', writ: s.day, due: null, how: null, at: null });
  for (const L of openLines(s)) if (s.day > L.due + WINDOW) settle(s, L.id, atSea(s) ? 'sea' : s.secl ? 'secl' : 'gone');
  // (2.1) 蘇清瑤, alive after the night: she has looked at her own page — and comes to tell you
  const su = s.npcs?.su_qingyao;
  if (su?.alive && su.met && !s.flags.su_nopage_sched) {
    s.flags.su_nopage_sched = true;
    schedule(s, 'su_nopage', 60, 120);
  }
  // the contest you said you would go to, over without you
  const K = s.vars.contest;
  if (K && !K.over && s.day > K.until) {
    K.over = 'missed';
    rumor(s, `臨江城的大比散了。魁首是一個叫${CONTEST_WINNER}的年輕人，誰也沒聽過他。有人說，他名字底下的墨，是濕的。`, 'arc');
  }
}

// ── the lines with more to them than a day ──

/** The contest (「大比，奪魁。」): days from saying you will go till it is over, and who takes it if you do not. */
export const CONTEST_DAYS = 40;
export const CONTEST_WINNER = '雲逸';

/** The contest you said you would go to, still on (null: none, or over). */
export const contestOn = (s) => (s.vars.contest && !s.vars.contest.over && s.day <= s.vars.contest.until ? s.vars.contest : null);

/** Said you would go to the contest: the line gone along with (its ink when you take it), the contest on for a while. */
export function enterContest(s) {
  settle(s, 'contest', 'follow', { ink: false });
  s.vars.contest = { until: s.day + CONTEST_DAYS, round: 0, over: null };
}

/** A round of the contest won (the third: you take it — the line's ink); or given up (the book's other one takes it). */
export function contestRound(s, won) {
  const K = s.vars.contest;
  if (!K || K.over) return;
  if (!won) {
    K.over = 'conceded';
    rumor(s, `臨江城的大比，魁首是一個叫${CONTEST_WINNER}的年輕人。他上台的時候，台下有人說：「這一場，本來該是另一個人的。」`, 'arc');
    return;
  }
  K.round += 1;
  if (K.round >= 3) {
    K.over = 'won';
    s.flags.contest_won = true;
    addInk(s, STROKES.contest.ink);
  }
}

/** (2.2) Write a line with no day of its own (it comes when what it is about comes): null if there is no page. */
export function writeUndated(s, id) {
  const P = pageOf(s) || openPage(s);
  if (!P) return null;
  if (lineOf(s, id)) return lineOf(s, id);
  if (pageClosed(s)) return null;
  const L = { id, writ: s.day, due: null, how: null, at: null };
  P.lines.push(L);
  return L;
}

/** Is a line with no day on your page, and not yet settled? */
export const undatedOpen = (s, id) => !!lineOf(s, id) && !lineOf(s, id).how;

/** Is the line about forming your 元嬰 on your page, and not yet settled? */
export const yingOpen = (s) => !!lineOf(s, 'ying') && !lineOf(s, 'ying').how;

/** At the gate of 元嬰, the first time you go for it: with the book's help (its ink; and it helps you every time after) or not. */
export function settleYing(s, fate) {
  if (!yingOpen(s)) return;
  settle(s, 'ying', fate ? 'follow' : 'refuse');
  if (fate) s.flags.ying_fate = true;
}

/**
 * The day the system should wake you from seclusion for your page (a line's day three days off, you ashore, the
 * waking not turned off, not already woken for it), or null.
 */
export function pageWake(s) {
  const P = pageOf(s);
  if (!P || P.wake === false || atSea(s)) return null;
  const L = openLines(s).find((l) => !l.woke && s.day <= l.due);
  return L ? { at: L.due - WAKE, until: L.due, line: L.id } : null;
}

/** Woken for a line: what the system says (it reads the words from 五級). */
export function wakeWords(s, id) {
  return (s.sys?.lv || 0) >= 5
    ? `叮——命簿上，宿主那一頁的那一行，日子快到了：「${STROKES[id].words}」本系統建議宿主：出關。`
    : '叮——偵測到命簿異動：與宿主有關。本系統建議宿主：出關。';
}

// ── what the system can read of it ──

const HOW_WORD = {
  follow: '——你照著走了。',
  refuse: '——你沒有照著走。',
  sea: '——那幾天你在海上，墨沒有寫住。',
  secl: '——你在閉關，那一行過去了。',
  gone: '——那幾天你不在，它過去了。',
  broken: '——寫到這裡，墨乾了。',
  left: '——他等不到你，自己走了。',
  // (2.3) washed out at 歸墟's bottom before it came
  washed: '——還沒等到日子，就洗掉了。',
};

/** What the system can read of your page (null before there is anything on it). */
export function pageLine(s) {
  if (!s.flags?.page_first) return null;
  if ((s.sys?.lv || 0) < 5) return '系統看不清。只知道命簿上，有一頁開始有字了：你的那一頁。';
  return `命簿：一個名字的第一筆，寫到一半，墨就洇開了。${s.flags.sea_sleep ? '——在海上，這一筆淡了一點。' : ''}`;
}

/**
 * Your page as the system can show it (the 系統 page): its first stroke, the ink, each line written (and how it
 * went), and the next — the words from 五級, its day, where, what it gives and what it costs from 七級. Below
 * 五級, only how many lines there are.
 */
export function pageCard(s) {
  if (!s.flags?.page_first) return null;
  const P = pageOf(s);
  const lv = s.sys?.lv || 0;
  const lines = [pageLine(s)];
  const written = P?.lines || [];
  // ((2.3) how it ended, at 歸墟's bottom — yours to know, whatever the system can read; closed to the hand, the lines
  // are gone, and there is nothing to wake you for)
  const E = pageEnd(s);
  const endWords = E ? END_WORDS[E.how === 'write' ? (E.who === 'su' ? 'write_su' : 'write_self') : E.how] : null;
  if (pageClosed(s)) return { lines: [endWords], ink: lv < 5 ? null : 0, wake: null };
  if (lv < 5) {
    if (written.length) lines.push(`看得出來的是：它又寫了 ${written.length} 行。寫了什麼，看不清。`);
    if (endWords) lines.push(endWords);
    return { lines, ink: null, wake: P ? P.wake !== false : true };
  }
  for (const L of written) {
    const S = STROKES[L.id];
    const words = L.how === 'broken' ? BROKEN_WORDS : S.words;
    let tail = HOW_WORD[L.how] || '';
    if (!L.how && L.due != null) tail = lv >= 7 ? `——${fmtDate(L.due)}前後。${whereWord(L.id)}照著走：${S.gives}，墨 +${S.ink}。` : '——日子還沒到。';
    if (!L.how && L.due == null) tail = lv >= 7 ? `——不排日子：${S.when}。照著走：${S.gives}，墨 +${S.ink}。` : `——${S.when}。`;
    lines.push(`「${words}」${tail}`);
  }
  if (P && !nextToWrite(s) && !openLine(s)) lines.push(`「${LAST_WORDS}」——這一行底下，是空的。`);
  if (endWords) lines.push(endWords);
  return { lines, ink: P ? P.ink : 0, wake: P ? P.wake !== false : true };
}

/** (2.3) How your page ended, as the card has it. */
const END_WORDS = {
  wash: '你那一頁，在歸墟底，洗掉了。墨一點也不剩，命簿上又是一片空白。',
  keep: '你把它留了下來。墨跡乾了，一行也沒有少。',
  write_self: '你那一頁只有一行：「一介散修。」——是你自己寫的。那隻手的筆，再也落不下來。',
  write_su: '你把它留了下來。另外，蘇清瑤那一頁，多了一頁：是你寫的。',
};

function whereWord(id) {
  const w = STROKES[id].where;
  if (w === 'contest') return '在大比的會場。';
  return '你在哪裡，它就在哪裡（海上除外）。';
}

/** Turn the system's waking for your page on or off. */
export function setPageWake(s, on) {
  const P = pageOf(s) || openPage(s);
  if (P) P.wake = !!on;
}

// ── (2.3) the end of your page, at 歸墟's bottom (docs/2.3歸墟做法.md 三) ──

/** The three ways your page can end (and the one it did: s.vars.page.end). */
export const END_HOWS = ['wash', 'keep', 'write'];

/**
 * How your page ended (null: it has not): { how: 'wash' | 'keep' | 'write', day, ink (as it was then), who (for 'write':
 * 'self', 「一介散修。」 on your own page; 'su', a next page for 蘇清瑤, and your own kept as it was) }.
 */
export const pageEnd = (s) => pageOf(s)?.end || null;

/** Closed to the hand (washed out, or the one line on it your own): no ink holds on you, nothing more is written. */
export function pageClosed(s) {
  const E = pageEnd(s);
  return !!E && (E.how === 'wash' || (E.how === 'write' && E.who !== 'su'));
}

/** Kept as it was (or kept, with a line written on 蘇清瑤's): the ink stays, and so does what comes of it. */
export function pageKept(s) {
  const E = pageEnd(s);
  return !!E && (E.how === 'keep' || (E.how === 'write' && E.who === 'su'));
}

/** What comes of your page that ends with it: the hand's next line, the old voice, the rival coming again. */
const PAGE_EVENTS = ['pg_write', 'pg_voice', 'pg_rival_again'];

/**
 * End your page (once; false if there is none, or it has ended already). Closed (washed, or your own line written):
 * the lines not yet come are washed out with the rest, the ink goes, and what was still to come of it does not
 * come — the next line, the old voice, the rival (his line is gone with yours). Kept: as it was.
 */
export function endPage(s, how, { who = null } = {}) {
  const P = pageOf(s) || openPage(s);
  if (!P || P.end || !END_HOWS.includes(how)) return false;
  P.end = { how, day: s.day, ink: P.ink, ...(how === 'write' ? { who: who === 'su' ? 'su' : 'self' } : {}) };
  s.flags[`page_end_${how}`] = true;
  if (!pageClosed(s)) return true;
  for (const L of P.lines) if (!L.how) Object.assign(L, { how: 'washed', at: s.day });
  P.ink = 0;
  s.sched = s.sched.filter((x) => !PAGE_EVENTS.includes(x.ev) && x.data?.line == null);
  // (the rival the book wrote for you goes with it: off the board, and he does not come again)
  const R = s.vars.rival;
  if (R) {
    if (R.met) rumor(s, `臨江城的天驕榜上，第九十名那一格空了。${R.name}這個名字，像是被水泡過，一個字也認不出來了。`, 'arc');
    Object.assign(R, { done: true, washed: true });
  }
  return true;
}

/** (2.3) A page kept: a little luck (what a beaten foe may leave, a little more often). */
export const KEPT_LUCK = 1.15;
export const luckOf = (s) => (pageKept(s) ? KEPT_LUCK : 1);

/**
 * Where your name stands on the 天驕榜 (null: not on it — the ink under 3, or the page closed): 101, the blank under
 * the hundredth; kept, it climbs with the ink (never into the forties, where the book's own sit), and the ink dries.
 */
export function boardRank(s) {
  if (inkOf(s) < 3) return null;
  if (!pageKept(s)) return 101;
  return Math.max(51, 100 - 3 * (inkOf(s) - 2));
}
