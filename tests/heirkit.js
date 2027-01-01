// (3.1) for the tests of 換代 and of those who came after: lives that have gone on long enough.
import { DAYS_PER_YEAR, dayAt } from '../src/core/calendar.js';
import { advance, newReport } from '../src/core/time.js';
import { resolve } from '../src/core/events.js';
import { HEIRS, heirComes } from '../src/world/heirs.js';
import { LIVES } from '../src/world/lives.js';
import { NAMED } from '../src/world/npcs.js';
import { fresh } from './helpers.js';

export const ALL = Object.keys(LIVES);

/** A life that lasts, on the first day of a year, knowing whom it knows (all of them, unless said) so well. */
export function late(year = 51, { seed = 31, known = ALL, favor = 20, realm = 5 } = {}) {
  const s = fresh(seed);
  Object.assign(s.flags, { opening_done: true, chapter1_done: true });
  Object.assign(s.player, { realm, stage: 0, ls: 500 });
  s.day = dayAt(year);
  for (const id of known) if (s.npcs[id]) Object.assign(s.npcs[id], { met: true, favor });
  s.sched = [];
  s.vars.dao = spokenOf();
  return s;
}
/** 悟道 has been spoken of long ago (world/dao.js runDao: some days after 元嬰), and nothing has come of it. */
export const spokenOf = () => ({ told: 0, wu: [], at: {}, way: null, since: null, asked: 0 });

/** Days going by, ten at a time, whatever comes up let go by; each: something to look at on the way. */
export function years(s, n, each = null) {
  for (let i = 0; i < n * 36 && !s.dead; i++) {
    advance(s, 10, 'travel', newReport());
    s.pending = null;
    each?.(s);
  }
}

/** The gen-th to keep a place, put there at once: whoever was there before is gone, and nothing was said to you about it. */
export function put(s, id, gen = 1, { favor = 0, met = false, empty = false } = {}) {
  const of = s.npcs[HEIRS[id].of];
  if (of) Object.assign(of, { alive: false, diedDay: s.day - 30 });
  delete s.npcs[id];
  let n = null;
  for (let g = 1; g <= gen; g++) {
    if (n) Object.assign(n, { alive: false, diedDay: s.day - 10 });
    n = heirComes(s, id, { empty });
  }
  // (old enough to have been there a while, and with years to go)
  n.born = s.day - 40 * DAYS_PER_YEAR;
  n.until = s.day + 30 * DAYS_PER_YEAR;
  Object.assign(n, { favor, met });
  return n;
}

/** What settles by itself in the first fifty years, whatever you do (world/arcs.js, beats3.js). */
export const SETTLED = ['wanger_married', 'su_left_market', 'realm_closed', 'recruit_notice', 'su_left', 'lin_zz', 'lin_zz_grown', 'ye_core', 'shen_fall', 'lin_zz_core',
  'duel_notice', 'duel_done', 'duel2_notice', 'duel2_done', 'duel3_done', 'banxian_gone', 'exit_hint_south', 'exit_hint_far', 'sea_route_news'];

/**
 * The world two hundred years on: everyone of 換代 gone (and those whose stories were over before that: 錢半仙, 王二, 趙虎),
 * and the gen-th of those who came after in every place. (what the story has settled on its own by then, settled)
 */
export function world(year = 200, { gen = 2, known = ALL, met = false } = {}) {
  const s = late(year, { known });
  for (const id of ['qian_banxian', 'wang_er', 'zhao_hu', ...ALL]) if (s.npcs[id]) Object.assign(s.npcs[id], { alive: false, diedDay: s.day - 360 });
  for (const id of Object.keys(HEIRS)) if (id !== 'a_tu') put(s, id, gen, { met });
  Object.assign(s.flags, { lg_side: 'xie_default', opening_done: true, chapter1_done: true, zhongzhou_crossed: true, chapter2_done: true, finger_done: true, finger_taken: true });
  for (const x of SETTLED) s.flags[x] = true;
  s.arcIdx = 99;
  return nightOver(s);
}

/** The night of the blood moon gone by (world/night.js), with nobody taken. */
export function nightOver(s) {
  s.flags.blood_night_done = true;
  s.vars.bloodNight = dayAt(10, 7, 15);
  s.vars.night = { day: dayAt(10, 7, 15), phase: 9, done: true, place: 'qingshi', ink: 0, landed: {}, inked: {}, total: 4, blocked: 4, cut: 0, eaten: 0, stoppedAt: null, fled: false, fell: 0, held: {}, fates: {} };
  return s;
}

/** The names of all of them who have gone. */
export const GONE_NAMES = [...ALL.map((id) => NAMED[id]?.name || '阿土'), '王二', '趙虎', '錢半仙', '松鶴', '孫長春', '康老大'];

// ── every event, tried once ──

const text = (f) => (typeof f === 'function' ? String(f) : '');
const marksIn = (t) => [...t.matchAll(/(?:flag|f)\(s, '([^']+)'\)|flags\.(\w+)|flags\[?'(\w+)'/g)].map((m) => m[1] || m[2] || m[3]);

/** Everything ev could say in the world of s, over the marks it looks at: say(what is said, where). */
export function everySay(ev, base, say, fixed = []) {
  const steps = ev.steps || { start: { text: ev.text, choices: ev.choices } };
  const all = new Set(marksIn(text(ev.cond)));
  const things = [...text(ev.cond).matchAll(/has\(s, '([^']+)'/g)].map((m) => m[1]);
  for (const st of Object.values(steps)) {
    for (const x of marksIn(text(st.text))) all.add(x);
    for (const c of st.choices || []) for (const x of marksIn(text(c.show) + text(c.text) + text(c.out?.text))) all.add(x);
  }
  const some = [...all].slice(0, 9);
  for (let k = 0; k < 1 << some.length; k++) {
    const s = { ...base, flags: { ...base.flags }, player: { ...base.player, items: { ...base.player.items } }, vars: { ...base.vars, kills: { ...base.vars.kills } } };
    for (const x of [...all].slice(9)) s.flags[x] = true;
    some.forEach((x, i) => { s.flags[x] = !!(k >> i & 1); });
    for (const x of fixed) s.flags[x] = base.flags[x];
    for (const it of things) s.player.items[it] = 5;
    if (ev.cond && !ev.cond(s)) continue;
    const n = ev.npc ? s.npcs[ev.npc] : null;
    if (ev.npc && !n?.alive) return false;
    const ctx = { data: {}, npcId: ev.npc, npc: n };
    const tell = (t, where) => { const x = resolve(t, s, ctx); if (typeof x === 'string') say(x, where); };
    for (const [id, st] of Object.entries(steps)) {
      tell(st.text, id);
      (st.choices || []).forEach((c, i) => {
        if (c.show && !c.show(s, ctx)) return;
        tell(c.text, `${id}.${i}`);
        for (const o of [c.out, c.ok, c.fail]) if (o?.text) tell(o.text, `${id}.${i}`);
      });
    }
  }
  return true;
}
/** (cards that cannot be read without what they were called up with) */
export const NEEDS_DATA = new Set(['night_rise', 'night_watch', 'hs_stall', 'pg_match_break', 'lv_letter', 'lv_night', 'lv_grave', 'lv_years', 'dao_farewell']);
/** What must never be read anywhere: a number that is none, a thing for its name, the code itself. */
export const NOT_WORDS = /undefined|NaN|\[object|=>|\$\{/;
