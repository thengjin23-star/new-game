import { EVENTS, EVENT_LIST } from '../content/index.js';
import { applyEffects } from './effects.js';
import { checkChance, CHECK_NAME } from './checks.js';
import { rand, pickWeighted } from './rng.js';
import { newReport } from './time.js';
import { NODES } from '../world/map.js';
import { oddsOf } from '../world/odds.js';
import { POI_BY_ID } from '../world/places.js';
import { fanWants } from '../world/fan.js';

/** Resolve a text field: a string with {name}/{npc}/{loc} tokens, or a function. */
export function resolve(x, s, ctx = {}) {
  let t = typeof x === 'function' ? x(s, ctx) : x;
  if (typeof t !== 'string') return t;
  const npc = (ctx.npcId ? s.npcs[ctx.npcId] : null) || ctx.npc || null;
  return t
    .replaceAll('{name}', s.player.name)
    .replaceAll('{npc}', npc ? npc.name : '那人')
    .replaceAll('{npcTitle}', npc ? npc.title : '')
    .replaceAll('{loc}', NODES[s.player.loc]?.name || '');
}

function stepsOf(ev) {
  return ev.steps || { start: { text: ev.text, choices: ev.choices, effects: ev.effects } };
}

/**
 * Can this event happen now? `trigger` may be a list (any of them will do).
 * Where in the world: an event with `poi` happens (for the explore trigger)
 * only at that place — opts.poi; `auto` ones start by themselves when you
 * walk up (opts.auto). Events with `mob` only come with the creature.
 */
export function eligible(s, ev, trigger, node, opts = {}) {
  if (Array.isArray(trigger)) return trigger.some((t) => eligible(s, ev, t, node, opts));
  // (3.1: all but this one — what they would say to you if they were not saying goodbye)
  if (opts.not === ev.id) return false;
  if (Array.isArray(ev.trigger) ? !ev.trigger.includes(trigger) : ev.trigger !== trigger) return false;
  if (ev.nodes && !ev.nodes.includes(node)) return false;
  if (ev.npc && trigger === 'visit' && ev.npc !== opts.npc) return false;
  if (!ev.npc && trigger === 'visit') return false;
  if (trigger === 'explore') {
    if (ev.poi) {
      const at = Array.isArray(ev.poi) ? ev.poi : [ev.poi];
      if (!at.includes(opts.poi)) return false;
      if (opts.auto && !ev.auto) return false;
    } else if (opts.poi) return false;
  }
  if (ev.mob && !opts.mob) return false;
  const seen = s.seen[ev.id];
  if (ev.once && seen) return false;
  if (seen && ev.cooldown && s.day - seen.last < ev.cooldown) return false;
  if (ev.minExplore && (s.nodes[node]?.explore || 0) < ev.minExplore) return false;
  if (ev.realm && (s.player.realm < ev.realm[0] || s.player.realm > ev.realm[1])) return false;
  if (ev.cond && !ev.cond(s)) return false;
  return true;
}

/** Pick an event for a trigger at a node. Story events (priority > 0) come first. */
export function pickEvent(s, trigger, node, opts = {}) {
  const list = EVENT_LIST.filter((ev) => eligible(s, ev, trigger, node, opts));
  if (!list.length) return null;
  const top = Math.max(...list.map((e) => e.priority || 0));
  const pool = top > 0 ? list.filter((e) => (e.priority || 0) === top) : list;
  const ev = pickWeighted(s, pool, (e) => (typeof e.weight === 'function' ? e.weight(s) : e.weight ?? 10));
  return ev ? ev.id : null;
}

/** Take the first scheduled event that has come due and may fire here ((3.1) of those that would do: ok(id)). */
export function takeDue(s, node, ok = null) {
  s.sched = s.sched.filter((x) => x.due > s.day || EVENTS[x.ev]);
  const may = (x) => {
    const ev = EVENTS[x.ev];
    if (x.due > s.day || (ok && !ok(x.ev))) return false;
    if (x.node ? x.node !== node : ev.nodes && !ev.nodes.includes(node)) return false;
    return !ev.cond || !!ev.cond(s);
  };
  // (3.1) what there is only today for comes before what can wait; otherwise as they were put down
  const until = (x) => x.expire ?? Infinity;
  let take = null;
  for (const x of s.sched) if (may(x) && (!take || until(x) < until(take))) take = x;
  if (!take) return null;
  s.sched.splice(s.sched.indexOf(take), 1);
  return { id: take.ev, data: take.data };
}

/**
 * (3.1) A choice marked `other`: what they would have talked of on any other day (the visit card there would be, but for this
 * one); at a place with nobody's name to it, what there would have been to see to there.
 */
function otherTalk(s, pend) {
  const { npcId, data } = pend.ctx;
  return npcId || !data?.poi
    ? ['visit', s.npcs[npcId]?.loc || s.player.loc, { npc: npcId, not: pend.id }]
    : ['explore', POI_BY_ID[data.poi]?.region || s.player.loc, { poi: data.poi, not: pend.id }];
}

function hintFor(s, c, ctx) {
  if (!s.sys.bound) return null;
  const lv = s.sys.lv;
  let h = null;
  // running, out in the world, is up to your legs: no odds to give
  if (c.run && !c.fight && ctx.data?.beast) return null;
  if (c.fight) {
    // a fight: how it would go, as you are now, against what the story sets before you (world/odds.js)
    const { kind, word, over, person } = oddsOf(s, fightSpec(s, c, ctx), diffOf(s, c, ctx), ctx.npcId || null);
    h = { kind, label: lv >= 2 ? word : { good: '吉', mid: '平', bad: '凶' }[kind], fight: true };
    // (a realm above yours is most of it: said, so you know what to do about it)
    if (over > 0 && lv >= 2) h.over = `高你${['', '一', '兩', '三', '四'][over]}${person ? '境' : '階'}`;
  } else if (c.check) {
    const p = checkChance(s, c.check, ctx);
    const kind = p >= 0.7 ? 'good' : p >= 0.4 ? 'mid' : 'bad';
    const label = lv >= 2 ? `${CHECK_NAME[c.check.kind]} ${Math.round(p * 100)}%` : p >= 0.7 ? '吉' : p >= 0.4 ? '平' : '凶';
    h = { kind, label };
  } else if (c.tag === 'danger') h = { kind: 'bad', label: '凶' };
  else if (c.tag === 'safe') h = { kind: 'good', label: '吉' };
  if (c.karma && lv >= 3) h = { ...(h || { kind: 'mid', label: '' }), karma: true };
  return h;
}

export function startEvent(s, id, { data = null, pre = null, npcId = null } = {}) {
  const ev = EVENTS[id];
  if (!ev) throw new Error(`Unknown event: ${id}`);
  const prev = s.seen[id];
  s.seen[id] = { n: (prev?.n || 0) + 1, last: s.day };
  s.stats.events += 1;
  const ctx = { data, npcId };
  if (npcId) ctx.npc = s.npcs[npcId];
  s.pending = { id, title: '', step: null, ctx, pre, text: '', choices: [], result: null };
  s.pending.title = resolve(ev.title, s, ctx);
  enterStep(s, 'start');
}

export function enterStep(s, stepId) {
  const pend = s.pending;
  const ev = EVENTS[pend.id];
  const st = stepsOf(ev)[stepId];
  if (!st) throw new Error(`Event ${pend.id} has no step ${stepId}`);
  const ctx = pend.ctx;
  // ctx.npc must point into s.npcs (a reloaded save holds a stale copy)
  if (ctx.npcId) ctx.npc = s.npcs[ctx.npcId];
  const report = newReport();
  if (st.effects) applyEffects(s, st.effects, ctx, report);
  pend.step = stepId;
  pend.text = resolve(st.text, s, ctx);
  pend.enterChips = report.chips;
  pend.toasts = report.toasts;
  pend.choices = choicesOf(s, pend, st);
  pend.result = null;
  if (s.dead) pend.result = { text: '', chips: [], toasts: [], died: true };
}

/** What there is to press on an open step, as things stand: each choice by its number in the step's own list (`i`). */
function choicesOf(s, pend, st) {
  const { ctx } = pend;
  const raw = st.choices && st.choices.length ? st.choices : [{ text: '繼續', out: {} }];
  const list = raw
    .map((c, i) => {
      if (c.show && !c.show(s, ctx)) return null;
      if (c.other && !EVENT_LIST.some((x) => eligible(s, x, ...otherTalk(s, pend)))) return null;
      const reason = c.need ? c.need(s, ctx) : null;
      return { i, text: resolve(c.text, s, ctx), hint: hintFor(s, c, ctx), disabled: reason || null, fight: !!c.fight };
    })
    .filter(Boolean);
  // Safety net: never leave the player with nothing they can press.
  if (!list.some((c) => !c.disabled)) list.push({ i: -1, text: '離開。', hint: null, disabled: null, fallback: true });
  return list;
}

/**
 * (3.1) A card that stood open when the game was closed, and is opened again, by a newer build perhaps: what there is to press
 * is read anew. (A choice is kept by its number; where one has been put in before it since, the old number is another's.)
 * Answered already, it stays as it was; one that cannot be read any more is put away.
 */
export function reread(s) {
  const pend = s.pending;
  if (!pend || pend.notice || pend.result) return;
  try {
    if (pend.ctx.npcId) pend.ctx.npc = s.npcs[pend.ctx.npcId];
    pend.choices = choicesOf(s, pend, stepsOf(EVENTS[pend.id])[pend.step]);
  } catch {
    s.pending = null;
  }
}

export function choose(s, i) {
  const pend = s.pending;
  if (!pend || pend.result || pend.notice) return;
  if (i === -1) {
    pend.result = { text: '', check: null, chips: [], toasts: [], next: null, goto: null, saved: false, died: false };
    return;
  }
  const ev = EVENTS[pend.id];
  const st = stepsOf(ev)[pend.step];
  const raw = st.choices && st.choices.length ? st.choices : [{ text: '繼續', out: {} }];
  const c = raw[i];
  const ctx = pend.ctx;
  if (ctx.npcId) ctx.npc = s.npcs[ctx.npcId];
  if (!c || (c.show && !c.show(s, ctx)) || (c.need && c.need(s, ctx))) return;
  // out in the world, with them standing in front of you: it is fought (or run) there, as it happens
  if (ctx.data?.beast && (c.fight || c.run)) {
    const fc = c.fight ? c : raw.find((x) => x.fight);
    s.rtFight = { beast: ctx.data.beast, choice: i, run: !c.fight, diff: fc?.check ? diffOf(s, fc, ctx) : null, npcId: ctx.npcId || null, pend };
    s.pending = null;
    return;
  }
  // any other fight is fought, not rolled — where you stand, with those the story names (world/combat.js)
  if (c.fight) {
    s.rtFight = { story: true, spec: fightSpec(s, c, ctx), choice: i, run: false, diff: diffOf(s, c, ctx), npcId: ctx.npcId || null, scene: ctx.data?.scene || null, pend };
    s.pending = null;
    return;
  }
  let out = c.out || {};
  let check = null;
  if (c.check) {
    const p = checkChance(s, c.check, ctx);
    const ok = rand(s) < p;
    out = (ok ? c.ok : c.fail) || {};
    check = { ok, p, kind: CHECK_NAME[c.check.kind] };
  }
  settle(s, c, out, check);
}

/** Is there anything on this result card to read? */
const saysNothing = (r) => !r.text && !r.check && !r.died && !r.saved && !r.chips.length && !r.toasts.length;

/**
 * A choice as the player takes it (the screen's buttons): with nothing to say for itself — 「離開。」, or only on to the
 * next page — straight on; no empty card to put away.
 */
export function takeChoice(s, i) {
  choose(s, i);
  const pend = s.pending;
  if (pend && !pend.notice && pend.result && saysNothing(pend.result)) continueEvent(s);
}

/** Is this choice (of the open step) a fight? */
export function fightChoice(pend, i) {
  const st = stepsOf(EVENTS[pend.id])[pend.step];
  return !!(st.choices || [])[i]?.fight;
}

/** The 戰力 a fight choice asks of you. */
function diffOf(s, c, ctx) {
  return typeof c.check.diff === 'function' ? c.check.diff(s, ctx) : c.check.diff;
}

/** What a fight choice puts against you ((2.3) worked out from the save as it stands, if it needs to be). */
function fightSpec(s, c, ctx) {
  return typeof c.fight === 'function' ? c.fight(ctx, s) : c.fight;
}

/**
 * A fight out in the world (s.rtFight, played by world/combat.js) is over:
 * the story picks up where it left off, and goes the way the fight did.
 * how: 'won' | 'lost' | 'escaped'. Ran for it (a run choice): getting away
 * is how it was meant to go; turning and beating them, as if you had fought.
 */
export function endRealFight(s, how) {
  const f = s.rtFight;
  if (!f) return;
  s.rtFight = null;
  if (s.dead) return;
  const pend = f.pend;
  s.pending = pend;
  const ctx = pend.ctx;
  if (ctx.npcId) ctx.npc = s.npcs[ctx.npcId];
  const raw = stepsOf(EVENTS[pend.id])[pend.step].choices || [];
  const c = raw[f.choice];
  let out;
  if (f.run) out = how === 'escaped' ? c.ok : how === 'lost' ? c.fail : raw.find((x) => x.fight)?.ok || c.ok;
  else out = how === 'won' ? c.ok : how === 'lost' ? c.fail : c.flee || { text: '你且戰且退，總算脫了身。' };
  settle(s, c, out || {}, { ok: how !== 'lost', kind: '戰鬥', fight: how === 'won' ? 'win' : how === 'lost' ? 'lose' : 'flee' });
}

/** Apply a choice's outcome and set the result card. */
function settle(s, c, out, check) {
  const pend = s.pending;
  const ctx = pend.ctx;
  const report = newReport();
  let effects = typeof out.effects === 'function' ? out.effects(s, ctx) : [...(out.effects || [])];
  let extra = '';
  const harmful = (e) => Array.isArray(e) && (e[0] === 'hurt' || e[0] === 'death');
  if (check && !check.ok && check.fight !== 'flee' && c.check?.kind === 'power' && s.player.items.foxfire_talisman > 0 && effects.some(harmful)) {
    effects = effects.filter((e) => !harmful(e));
    effects.push(['item', 'foxfire_talisman', -1]);
    extra = '\n\n危急關頭，懷中的狐火符自行燃起。幽藍火光一卷，你已在十丈之外。';
  }
  // (3.0) words that hang on what this very choice changes — the first time over a pass, the last of five steles — are
  // read as things stood when it was taken (`before: true`); any others once it is done: what chance decided is in them
  const said = out.before ? resolve(out.text || '', s, ctx) : null;
  applyEffects(s, effects, ctx, report);
  if (c.other) ctx.goto = pickEvent(s, ...otherTalk(s, pend));
  pend.result = {
    text: (said ?? resolve(out.text || '', s, ctx)) + extra,
    check,
    chips: report.chips,
    toasts: report.toasts,
    // (the next step may be decided as you go: a 秘境's next room)
    next: (typeof out.next === 'function' ? out.next(s, ctx) : out.next) || null,
    goto: ctx.goto || out.goto || null,
    saved: !!report.saved,
    died: !!s.dead,
  };
  ctx.goto = null;
  // ((3.1) the time it took is told once: by the effect that took it, if it was asked for)
  if (report.days && !report.chips.some((c) => c.text.startsWith('耗時'))) pend.result.chips.unshift({ text: `經過 ${report.days} 天`, tone: 'neutral' });
}

/** Advance past a finished step or notice: next step, chained event, queued event, or close. */
export function continueEvent(s) {
  const pend = s.pending;
  if (!pend) return;
  if (s.dead) {
    s.pending = null;
    return;
  }
  if (!pend.notice && pend.result) {
    const { next, goto } = pend.result;
    if (next) {
      enterStep(s, next);
      return;
    }
    if (goto) {
      s.pending = null;
      startEvent(s, goto, { npcId: pend.ctx.npcId || null, data: pend.ctx.data });
      return;
    }
  }
  s.pending = null;
  if (s.queue.length) {
    const next = s.queue.shift();
    const { id, data = null, npcId = null } = typeof next === 'string' ? { id: next } : next;
    if (EVENTS[id]) startEvent(s, id, { data, npcId });
  }
  // (3.1) living in one of the shops of 東荒: whatever it was, it is seen to, and there is work to do
  if (fanWants(s)) startEvent(s, 'fan_on');
}

/** Something to come once what is on the screen is done with: an event, and what it is about (what a due event was scheduled with). */
export function enqueue(s, id, { data = null, npcId = null } = {}) {
  s.queue.push(data || npcId ? { id, data, npcId } : id);
}

/** A plain message box (results of actions such as 突破 or 出關). */
export function notice(s, title, text, { chips = [], toasts = [], pre = null, ok = null } = {}) {
  s.pending = { notice: true, title, text, chips, toasts, pre, ok };
}
