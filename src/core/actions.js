import { NODES, canSecludeAt } from '../world/map.js';
import { POIS } from '../world/places.js';
import { ITEMS, SHOPS, displayItem } from '../content/items.js';
import { TECHS } from '../content/techniques.js';
import { DEDUCE, DEDUCE_FALLBACK, DEDUCE_FALLBACK_HIS, hateOf } from '../world/system.js';
import { advance, newReport, spendHours } from './time.js';
import { applyEffects, logLife, techValue } from './effects.js';
import { pickEvent, startEvent, takeDue, notice, enqueue } from './events.js';
import { breakthroughInfo, realmLabel, REALMS, stageReq } from './cultivation.js';
import { rise, fallBack, openJie } from './jie.js';
import { restore, wear, unwearGone } from './body.js';
import { rand, randInt, chance, pick, pickWeighted } from './rng.js';
import { fmtDuration, cnNum } from './calendar.js';
import { checkChance } from './checks.js';
import { priceShare } from '../world/factions.js';
import { nightDay, nightDone, pastNight, missNight, NIGHTS } from '../world/night.js';
import { pageWake, wakeWords, lineOf, settleYing } from '../world/page.js';
import { guardOf } from '../world/guard.js';
import { jiaziWake } from '../world/jiazi.js';
import { WANGER_ILL } from '../world/beats3.js';
import { yzNightDay, yzNightDone } from '../world/finger.js';
import { lifeWake, yearsAway } from '../world/lives.js';
import { letterFrom } from '../content/lives.js';
import { copyWake } from '../world/beats4.js';
import { foxWake } from '../world/foxjie.js';
import { cloudAway, cloudWaits } from '../world/leijie.js';
import { LOTUS, lotusWake } from '../world/huashen.js';
import { keeperOf } from '../world/speakers.js';
import { ta } from '../world/heirs.js';
import { hasCraft, smithCost } from '../world/fan.js';

export const MS_PER_DAY = 3000;

/**
 * (0.26) 入定: how long a day of seclusion takes in real time. The deeper the realm, the deeper the
 * stillness, and the faster the years go by (元嬰 a third of the time, 化神 a twelfth): a great realm is
 * still the work of a day or so of real time, though it is hundreds of years in the world.
 */
export function dayMs(s) {
  const r = s.player.realm;
  return r >= 5 ? 250 : r === 4 ? 1000 : MS_PER_DAY;
}

function busy(s) {
  return !!(s.pending || s.secl || s.dead);
}

function pre(report) {
  return {
    days: report.days,
    xw: Math.round(report.xw),
    stageUps: report.stageUps,
    toasts: report.toasts,
  };
}

/** After time passes at a node, fire a due 因果 event if there is one. */
function fireDue(s, report) {
  const due = takeDue(s, s.player.loc);
  if (!due) return false;
  startEvent(s, due.id, { data: due.data, pre: pre(report) });
  return true;
}

/** Ask around (at a teahouse, a crossroads): two hours of talk; one, (3.1) for who has carried the tea there for a year. */
export function inquire(s, region = s.player.loc) {
  if (busy(s)) return;
  const report = newReport();
  spendHours(s, hasCraft(s, 'cha') ? 1 : 2, report);
  if (s.dead) return finishDeath(s, report);
  if (fireDue(s, report)) return;
  const id = pickEvent(s, 'inquire', region) || 'generic_inquire';
  startEvent(s, id, { pre: pre(report) });
}

/** Talk with someone. `near`: they are right here, even across a region's edge. */
export function visit(s, npcId, { near = false } = {}) {
  if (busy(s)) return;
  const npc = s.npcs[npcId];
  if (!npc || !npc.alive || (!near && npc.loc !== s.player.loc)) return;
  const report = newReport();
  spendHours(s, 1, report);
  if (s.dead) return finishDeath(s, report);
  if (fireDue(s, report)) return;
  const id = pickEvent(s, 'visit', npc.loc || s.player.loc, { npc: npcId });
  if (id) return startEvent(s, id, { npcId, pre: pre(report) });
  const last = s.vars['chat_' + npcId] || -999;
  const chips = [];
  if (s.day - last >= 30) {
    s.vars['chat_' + npcId] = s.day;
    npc.favor = Math.min(100, npc.favor + 1);
    chips.push({ text: `${npc.name} 好感上升`, tone: 'good' });
  }
  notice(s, npc.name, pick(s, CHAT_LINES)(npc), { chips, pre: pre(report) });
}

const CHAT_LINES = [
  (n) => `你和${n.name}閒聊了半日，說些天氣、收成和遠方的傳聞。`,
  (n) => `${n.name}正忙，招呼你坐了一會兒，給你倒了碗茶。`,
  (n) => `${n.name}看見你，點了點頭。你們都沒說什麼，卻也不覺得尷尬。`,
  (n) => `${n.name}問起你最近的修行。你說了一些，留了一些。`,
];

/** (3.2) Why the 劫雲 over you cannot be let fall just now (null: it can; world/leijie.js). */
export function cloudHeld(s) {
  if (!cloudWaits(s) || busy(s)) return '劫雲不在';
  return cloudAway(s) ? '劫雲在岸上等你' : s.world?.fly ? '先落地' : null;
}

/** 「渡劫」: what the place you stand in is like under it, and whether it is to be here. */
export function askCloud(s) {
  if (cloudHeld(s)) return;
  startEvent(s, 'lj_here');
}

// ── 閉關 ──

export const SECLUSION_OPTIONS = [
  { days: 30, label: '一個月' },
  { days: 180, label: '半年' },
  { days: 360, label: '一年' },
  { days: 1080, label: '三年' },
  { days: 3600, label: '十年' },
];

export function seclusionBlocker(s) {
  if (s.pending || s.dead) return '眼下脫不開身。';
  if (s.secl) return '已在閉關中。';
  // (0.26) a 劫 waiting on you
  if (s.jie) return '劫在等你。渡過去之前，閉不了關。';
  // (1.3) the night of the blood moon, under way — (2.2) or any night of the brush
  if (NIGHTS.some((T) => s.vars?.[T.key] && !s.vars[T.key].done)) return '血月當空，閉不了關。';
  // (3.1) somebody else's 雷劫, and you said you would stand by them
  if (s.vars?.hujie?.on) return '雷還沒有落完。';
  // (2.0) in the sea
  if (s.world?.swim) return '你在海裡，坐不下來。';
  return canSecludeAt(s, s.player.loc);
}

export function startSeclusion(s, days, now, speed = 1) {
  if (seclusionBlocker(s)) return;
  s.secl = {
    start: now,
    days,
    done: 0,
    msPerDay: dayMs(s) / speed,
    node: s.player.loc,
    startDay: s.day,
    xw: 0,
    stageUps: [],
    lines: [],
    toasts: [],
    interrupt: null,
  };
}

/**
 * What the system wakes you from seclusion for, and when: (1.3) three days before the blood moon; (2.1) three days
 * before a line on your page comes due (world/page.js: not on the sea, and not if you turned it off). (3.1: and from behind
 * a counter: world/mortal.js, in words of its own.)
 */
export function wakers(s) {
  const out = [];
  if (!nightDone(s) && !s.flags.night_warned) {
    out.push({ at: nightDay(s) - 3, until: nightDay(s), why: 'bloodmoon', say: '叮——天象異常。本系統建議宿主：出關。', mark: () => { s.flags.night_warned = true; } });
  }
  // (2.2) three days before 海上的血月 (world/night.js SEA)
  const sd = s.vars?.seaNightDay;
  if (sd != null && !s.vars?.seaNight && !s.flags.sn_warned) {
    out.push({ at: sd - 3, until: sd, why: 'seanight', say: '叮——天象異常。本系統建議宿主：出關。', mark: () => { s.flags.sn_warned = true; } });
  }
  // (2.2) three days before 甲子七夕 ((3.1) each of them: world/jiazi.js): the river runs backwards that night
  const jz = jiaziWake(s);
  if (jz) out.push({ at: jz.at, until: jz.until, why: 'jiazi', say: '叮——偵測到大江水氣異常。本系統建議宿主：出關。', mark: jz.mark });
  // (2.2) three days before 玉指峰那一夜 (world/finger.js: the finger sealed back, 葉孤寒's letter read)
  const yz = yzNightDay(s);
  if (yz != null && !yzNightDone(s) && !s.flags.yz_warned && s.day <= yz) {
    out.push({ at: yz - 3, until: yz, why: 'yuzhi', say: '叮——天象異常。本系統建議宿主：出關。', mark: () => { s.flags.yz_warned = true; } });
  }
  // (2.2) the day 王二 falls ill, a letter from 青石鎮 (world/beats3.js) — this one may be turned off (the 系統 page)
  if (s.npcs?.wang_er?.alive && !s.flags.wg_woken && !s.flags.wake_letters_off && s.day <= WANGER_ILL) {
    out.push({ at: WANGER_ILL, until: WANGER_ILL, why: 'letter', say: '叮——青石鎮來信。', mark: () => { s.flags.wg_woken = true; } });
  }
  // (3.1) someone you care for, or have something unfinished with, is on their last year, and has written (world/lives.js:
  // turned off with the same switch)
  const lw = s.flags.wake_letters_off ? null : lifeWake(s);
  if (lw) out.push({ at: lw.at, until: lw.until, why: 'letter', say: `叮——${letterFrom(s, lw.id)}。`, mark: lw.mark });
  // (3.1) three days before the page is copied again, once in a life (world/beats4.js: turned off with the same switch)
  const cw = s.flags.wake_letters_off ? null : copyWake(s);
  if (cw) out.push({ at: cw.at, until: cw.until, why: 'copy', say: '叮——青石鎮的氣運波動，與天元三〇一二年二月相同。本系統建議宿主：出關，去看一眼。', mark: cw.mark });
  // (3.1) three days before 胡三娘's 雷劫, once (world/foxjie.js: turned off with the same switch)
  const fw = s.flags.wake_letters_off ? null : foxWake(s);
  if (fw) out.push({ at: fw.at, until: fw.until, why: 'fox', say: '叮——狐仙廟上空劫氣聚集，九月初九入夜落下。本系統建議宿主：出關。', mark: fw.mark });
  // (3.2) three days before a lotus opens in 雲夢大澤: only if you asked for it there (world/huashen.js)
  const tw = lotusWake(s);
  if (tw) out.push({ at: tw.at, until: tw.until, why: 'lotus', say: `叮——雲夢大澤來信：${LOTUS[tw.spot].name}，玄蓮要開了。`, mark: tw.mark });
  const pw = pageWake(s);
  if (pw) {
    out.push({ at: pw.at, until: pw.until, why: 'page', say: wakeWords(s, pw.line), mark: () => { lineOf(s, pw.line).woke = true; } });
  }
  return out;
}

/** Progress a seclusion to the current real time. Returns true when it ended. */
export function tickSeclusion(s, now) {
  const x = s.secl;
  if (!x) return false;
  const target = Math.min(x.days, Math.floor((now - x.start) / x.msPerDay));
  while (x.done < target && !s.dead && !x.interrupt) {
    const toBoundary = 30 - (x.done % 30);
    let chunk = Math.min(target - x.done, toBoundary);
    // the system wakes you (once for each: sit on after that, and you sit through it) — the first it has to, in this stretch
    const wake = wakers(s).filter((w) => s.day + chunk >= w.at && s.day <= w.until).sort((a, b) => a.at - b.at)[0];
    if (wake) chunk = Math.max(0, wake.at - s.day);
    const report = newReport();
    if (chunk > 0) advance(s, chunk, 'seclusion', report);
    if (wake) {
      wake.mark();
      x.interrupt = wake.why;
      x.lines.push(wake.say);
    }
    // sat through it: the night went by without you (each night of the brush there is)
    for (const T of NIGHTS) if (!s.vars?.[T.key] && T.day(s) != null && pastNight(s, T)) missNight(s, 'secl', T);
    x.done += chunk;
    x.xw += report.xw;
    x.stageUps.push(...report.stageUps);
    x.toasts.push(...report.toasts);
    s.stats.seclDays += chunk;
    if (x.done % 30 === 0) seclusionMonth(s, x);
    if (s.dead) break;
  }
  if (x.done >= x.days || s.dead || x.interrupt) {
    finishSeclusion(s);
    return true;
  }
  return false;
}

export function endSeclusionEarly(s, now) {
  if (!s.secl) return;
  tickSeclusion(s, now);
  if (s.secl) finishSeclusion(s);
}

function seclusionMonth(s, x) {
  const p = s.player;
  const report = newReport();
  const risk = NODES[x.node].secludeRisk || 0;
  const guard = TECHS[p.tech]?.mindGuard || 0;
  // 頓悟
  if (chance(s, 0.012 + p.attrs.wuxing * 0.003)) {
    const bonus = Math.round(stageReq(s) * 0.08);
    applyEffects(s, [['insight', 1], ['buff', 'epiphany', 60], ['xw', bonus]], {}, report);
    x.lines.push(pick(s, EPIPHANY));
  }
  // 心魔
  const demon = Math.max(0.005, 0.025 + (50 - p.mind) / 1000 + risk * 0.03 - guard * 0.05);
  if (chance(s, demon)) {
    const ok = rand(s) < checkChance(s, { kind: 'xinxing', diff: 5 });
    if (ok) {
      applyEffects(s, [['mind', 3]], {}, report);
      x.lines.push('心魔幻象纏身數日，你守住靈台一點清明，終將它斬滅。心境反而更穩了。');
    } else {
      applyEffects(s, [['mind', -8], ['hurt', 1, '心魔反噬']], {}, report);
      x.lines.push('心魔趁虛而入。你在幻象裡看見了最怕的東西，醒來時嘴角全是血。');
    }
  }
  // 外擾 (2.1: not with one keeping watch outside — world/guard.js)
  if (risk && !guardOf(s) && chance(s, risk * 0.12)) {
    const foe = 12 + NODES[x.node].danger * 12;
    const ok = rand(s) < checkChance(s, { kind: 'power', diff: foe });
    if (ok) {
      applyEffects(s, [['ls', randInt(s, 3, 12)]], {}, report);
      x.lines.push('一頭妖獸循著靈氣摸到洞口。你提前驚覺，將它斬殺，順手剝了妖核換靈石。');
    } else {
      applyEffects(s, [['hurt', 1, '閉關時遭妖獸襲擊']], {}, report);
      x.lines.push('一頭妖獸闖進你閉關的地方。你倉促出手，負傷將它逼退，閉關被迫中止。');
      x.interrupt = 'beast';
    }
  }
  // 長久靜坐，心境漸穩
  if (p.mind < 70 && chance(s, 0.3)) p.mind += 1;
  x.toasts.push(...report.toasts);
}

const EPIPHANY = [
  '某夜聽見洞外雨聲，一滴、兩滴……你忽然明白了靈氣流轉的道理。（頓悟）',
  '你在吐納間看見體內經脈如江河，有一處淤塞，忽然就通了。（頓悟）',
  '靜坐到第九十日，你想起小時候母親揉麵的手勢，竟從中悟出一絲運氣的法門。（頓悟）',
];

function finishSeclusion(s) {
  const x = s.secl;
  s.secl = null;
  // (all the days you have sat, for 成就)
  s.vars.seclDays = (s.vars.seclDays || 0) + (x.done || 0);
  const p = s.player;
  const lines = [];
  lines.push(`閉關 ${fmtDuration(x.done)}。${x.interrupt ? '（被迫中止）' : ''}`);
  if (x.stageUps.length) lines.push(`境界提升：${x.stageUps.join('、')}。`);
  if (x.lines.length) lines.push('', ...x.lines);
  // (3.1) five years and more: who has gone meanwhile, who came after, who wrote, is a card of its own (「這些年」)
  // (a seclusion begun before 0.x wrote down its first day)
  const from = x.startDay ?? s.day - (x.done || 0);
  const years = s.dead ? null : yearsAway(s, from, x.done);
  // (the day it came: the list itself is cut at 150, and once full its length says nothing)
  const news = s.rumors.filter((r) => r.day > from && !(years && r.kind === 'life'));
  const fresh = news.length;
  const newRumors = news.slice(0, 6);
  if (newRumors.length) {
    lines.push('', '出關後，你聽說了這些事：');
    for (const r of newRumors) lines.push(`・${r.text}`);
    if (fresh > newRumors.length) lines.push(`・……還有 ${fresh - newRumors.length} 則傳聞，記在見聞錄裡。`);
  }
  const chips = [{ text: `修為 +${Math.round(x.xw)}`, tone: 'good' }];
  if (s.dead) {
    s.pending = null;
    return;
  }
  logLife(s, `於${NODES[x.node].name}閉關${fmtDuration(x.done)}`);
  // days of stillness: blood and 靈力 full again
  restore(s, 1, 1);
  notice(s, '出關', lines.join('\n'), { chips, toasts: x.toasts });
  if (years) enqueue(s, 'lv_years', { data: years });
  const due = takeDue(s, p.loc);
  if (due) enqueue(s, due.id, { data: due.data });
}

// ── 突破 ──

export function attemptBreakthrough(s, pills = 0, { fate = false } = {}) {
  // (a 劫 already waiting on you: the odds were rolled, the gate is that fight now)
  if (busy(s) || s.jie) return;
  const info = breakthroughInfo(s, { pills, fate });
  if (!info.ready) return;
  const p = s.player;
  const report = newReport();
  // (2.1) at the gate of 元嬰 the first time: the 命簿's line about it, gone along with or not (world/page.js)
  if (p.realm === 3 && info.kind === 'major') settleYing(s, fate);
  // pills: real ones first; a fake one does nothing (and you find out the hard way)
  let usedFake = 0;
  let ningjin = 0;
  if (p.realm === 2 && info.kind === 'major' && pills > 0) {
    ningjin = Math.min(2, pills, p.items.ningjin_pill || 0);
    if (ningjin) applyEffects(s, [['item', 'ningjin_pill', -ningjin]], {}, report);
  }
  // (2.1) 結嬰丹, swallowed at the gate of 元嬰
  if (p.realm === 3 && info.kind === 'major' && pills > 0) {
    const jy = Math.min(2, pills, p.items.jieying_pill || 0);
    if (jy) applyEffects(s, [['item', 'jieying_pill', -jy]], {}, report);
  }
  if (p.realm === 1 && info.kind === 'major' && pills > 0) {
    const usable = Math.min(2, pills, (p.items.zhuji_pill || 0) + (p.items.fake_zhuji || 0));
    const real = Math.min(usable, p.items.zhuji_pill || 0);
    usedFake = usable - real;
    if (real) applyEffects(s, [['item', 'zhuji_pill', -real]], {}, report);
    if (usedFake) {
      applyEffects(s, [['item', 'fake_zhuji', -usedFake]], {}, report);
      s.sys.known.fake_zhuji = true;
    }
  }
  const ok = rand(s) < info.chance;
  s.stats.breakthroughs += 1;
  const fakeLine = usedFake ? '\n\n吞下「築基丹」的那一刻，你嚐到一股熟悉的甜味——是蜂蜜和麵粉。你被騙了。\n' : '';
  if (ok) {
    if (info.kind === 'major') {
      // (0.26) at the gates of 元嬰 and 化神 the odds only open the 劫: live through it to come in
      if (info.jie) return openJie(s, info.jie);
      const text = rise(s, report, { chance: info.chance, pills: ningjin });
      notice(s, '突破成功', fakeLine + text, { chips: report.chips, toasts: report.toasts });
    } else {
      p.stage += 1;
      p.xw = 0;
      logLife(s, `突破至${realmLabel(p)}`);
      report.chips.push({ text: `境界：${realmLabel(p)}`, tone: 'good' });
      notice(s, '突破成功', `瓶頸應聲而破。你踏入了${realmLabel(p)}。`, { chips: report.chips, toasts: report.toasts });
    }
    return;
  }
  fallBack(s, info.kind, report);
  logLife(s, `衝擊${info.next}失敗`);
  if (s.dead) return;
  const text =
    info.kind === 'major'
      ? '靈氣衝到最後一關，像撞上一堵看不見的牆。反震之力讓你噴出一口鮮血。\n\n失敗了。但你還活著，還能再試。'
      : '差了一點。就差那麼一點。';
  notice(s, '突破失敗', fakeLine + text, { chips: report.chips, toasts: report.toasts });
}

// ── 物品 ──

/**
 * (2.1) 丹藥遞減: a pill of the kind that builds you up (dim), taken again within DIM_DAYS of the last one, does less
 * each time — then as much as ever, after DIM_DAYS without. Counted from 2.1 on (s.vars.pills).
 */
export const DIM_DAYS = 30;
export const DIM = [1, 0.7, 0.5, 0.3];
function dimOf(s, id) {
  const P = (s.vars.pills ||= {});
  const last = P[id];
  const n = last && s.day - last.day <= DIM_DAYS ? last.n + 1 : 0;
  P[id] = { day: s.day, n };
  return DIM[Math.min(n, DIM.length - 1)];
}

export function useItem(s, id) {
  if (busy(s)) return;
  const it = ITEMS[id];
  if (!it?.use || !(s.player.items[id] > 0)) return;
  // (2.1) too strong for you yet: not taken
  if (it.minRealm && s.player.realm < it.minRealm) {
    notice(s, displayItem(s, id).name, '藥力太猛。你的境界還受不住它——等到元嬰，再吃。');
    return;
  }
  // (3.2) no use to you any more: not taken either (化神丹, the third)
  const no = it.refuse?.(s);
  if (no) {
    notice(s, displayItem(s, id).name, no);
    return;
  }
  const report = newReport();
  if (!it.keep) applyEffects(s, [['item', id, -1]], {}, report);
  let effects = typeof it.use.effects === 'function' ? it.use.effects(s) : it.use.effects;
  if (it.dim) {
    const f = dimOf(s, id);
    if (f < 1) {
      effects = effects.map((e) => (Array.isArray(e) && ['mind', 'xw', 'xw_frac'].includes(e[0]) && typeof e[1] === 'number' ? [e[0], e[0] === 'xw_frac' ? e[1] * f : Math.round(e[1] * f)] : e));
      report.chips.push({ text: `藥力只剩${Math.round(f * 10)}成（三十天內連著吃）`, tone: 'bad' });
    }
  }
  applyEffects(s, effects, {}, report);
  if (s.dead) return;
  const text = typeof it.use.text === 'function' ? it.use.text(s) : it.use.text;
  notice(s, displayItem(s, id).name, text || '你用了它。', { chips: report.chips, toasts: report.toasts });
}

/** Put it on (or take it off): a weapon in your hand, a robe, a charm, a 法器. */
export function equip(s, id) {
  if (busy(s)) return;
  wear(s, id);
}

export function setTech(s, id) {
  if (busy(s) || !s.player.techs.includes(id)) return;
  s.player.tech = id;
}

/** A shop within a few steps, if there is one. */
export const shopHere = (s) => SHOPS[shopIdHere(s)] || null;

/** …which. */
export function shopIdHere(s) {
  if (!s.world) return null;
  // the nearest within reach (寒鐵堡's smithy and store stand side by side)
  let best = null;
  let bd = 160;
  for (const p of POIS) {
    // (a stall that is only there some of the time — the 鬼市's, by night — is not there otherwise)
    if (p.action !== 'shop' || (p.show && !p.show(s))) continue;
    const d = Math.hypot(p.x - s.world.x, p.y - s.world.y);
    if (d > bd) continue;
    bd = d;
    best = p;
  }
  return best ? best.shop || NODES[best.region]?.shop || null : null;
}

/** (3.1) Whoever keeps it now, where it is one of the named who did (or whoever came after them): their record; null: nobody of a name. */
const keeping = (s) => s.npcs[keeperOf(s, shopIdHere(s))?.id] || null;
/** …and what they are called, over the wares. */
export const keeperHere = (s) => keeping(s)?.name || shopHere(s)?.keeper || '師傅';

/** What a shop asks of you for it (the 坊市 prices by your standing there). */
export function priceOf(s, id) {
  const it = ITEMS[id];
  if (!it?.price) return 0;
  const shop = shopHere(s);
  return Math.max(1, Math.round(it.price * (shop?.share ? shop.share(s) : priceShare(s))));
}

export function buy(s, id) {
  if (busy(s)) return;
  const shop = shopHere(s);
  const it = ITEMS[id];
  const price = priceOf(s, id);
  if (!shop || !shop.stock.includes(id) || !price || s.player.ls < price) return;
  s.player.ls -= price;
  s.player.items[id] = (s.player.items[id] || 0) + 1;
  s.vars.seen ||= {};
  s.vars.seen[id] = true;
}

/** What it takes to have it made: the 靈石 and the things you bring ((3.1) for you, if it is said who asks). */
export function craftCost(id, s = null) {
  return smithCost(s, ITEMS[id]?.craft) || null;
}

/** Could this shop make it for you now (have you what it takes)? */
export function canCraft(s, id) {
  const shop = shopHere(s);
  const c = craftCost(id, s);
  if (!shop || !c || !(shop.recipes || []).includes(id)) return false;
  if (s.player.ls < (c.ls || 0)) return false;
  return Object.entries(c.items || {}).every(([k, n]) => (s.player.items[k] || 0) >= n);
}

/** Have it made: what you brought goes into it. */
export function craft(s, id) {
  if (busy(s) || !canCraft(s, id)) return;
  const c = craftCost(id, s);
  const report = newReport();
  applyEffects(s, [['ls', -(c.ls || 0)], ...Object.entries(c.items || {}).map(([k, n]) => ['item', k, -n]), ['item', id, 1]], {}, report);
  const shop = shopHere(s);
  const made = (typeof shop?.made === 'function' ? shop.made(id, s) : shop?.made) || '{keeper}收下東西，叮叮噹噹敲了大半天，把一件{item}交到你手上。';
  notice(s, '打造', made.replace('{keeper}', keeperHere(s)).replace('{ta}', ta(keeping(s))).replace('{item}', ITEMS[id].name), { chips: report.chips });
}

export function sellPrice(s, id) {
  const it = ITEMS[id];
  if (!it) return 0;
  // A disguised fake sells like the real thing only to someone who cannot tell.
  if (it.disguise && !s.sys.known[id]) return 0;
  return it.sell || 0;
}

export function sell(s, id) {
  if (busy(s) || !shopHere(s)) return;
  const price = sellPrice(s, id);
  if (!price || !(s.player.items[id] > 0)) return;
  s.player.items[id] -= 1;
  if (!s.player.items[id]) delete s.player.items[id];
  unwearGone(s);
  s.player.ls += price;
}

export function identifyCost(s) {
  return s.sys.bound && s.sys.lv >= 2 ? 0 : 10;
}

export function canIdentify(s, id) {
  const it = ITEMS[id];
  if (!it || !(s.player.items[id] > 0)) return false;
  const needs = it.identify || (it.disguise && !s.sys.known[id]);
  if (!needs) return false;
  if (identifyCost(s) === 0) return true;
  return s.player.loc === 'luoxia_market' && s.player.ls >= 10;
}

export function identify(s, id) {
  if (busy(s) || !canIdentify(s, id)) return;
  const it = ITEMS[id];
  const report = newReport();
  const cost = identifyCost(s);
  if (cost) applyEffects(s, [['ls', -cost]], {}, report);
  const who = cost ? '坊市的鑑定師瞇著眼看了半天：' : '叮——鑑定完成：';
  if (it.disguise) {
    s.sys.known[id] = true;
    notice(s, '鑑定', `${who}這是${it.name}。${it.desc}`, { chips: report.chips });
    return;
  }
  const res = pickWeighted(s, it.identify, (r) => r.w);
  applyEffects(s, [['item', id, -1], ...res.effects], {}, report);
  notice(s, '鑑定', `${who}${res.text}`, { chips: report.chips, toasts: report.toasts });
}

// ── 系統：推演 ──

/** (2.1) Months of 殘卷推演 to work out the rest of 玄水真經. */
export const CANJUAN_MONTHS = 6;

export function deduceReady(s) {
  return s.sys.bound && s.sys.lv >= 2 && s.day - s.sys.lastDeduce >= 30 && !busy(s);
}

export function deduce(s) {
  if (!deduceReady(s)) return;
  s.sys.lastDeduce = s.day;
  const report = newReport();
  // (2.1) 七級: 殘卷推演 — a month of it at a time, on the 殘卷 you carry, till its rest is worked out
  if (s.sys.lv >= 7 && s.player.techs.includes('xuanshui') && !s.player.techs.includes('xuanshui_full')) {
    const n = (s.vars.canjuan = (s.vars.canjuan || 0) + 1);
    if (n >= CANJUAN_MONTHS) {
      applyEffects(s, [['tech', 'xuanshui_full'], ['sysexp', 40]], {}, report);
      notice(s, '推演', '叮——殘卷推演完成。《玄水真經》第四層至第九層，補全。\n\n玄微的聲音很輕：「這部經，是我在中州的時候看過的。……原來我還記得。」', { chips: report.chips, toasts: report.toasts });
    } else {
      notice(s, '推演', `叮——殘卷推演：《玄水真經》第${['四', '五', '六', '七', '八'][n - 1] || '九'}層……推演中。（${n} / ${CANJUAN_MONTHS}）`);
    }
    return;
  }
  const hint = DEDUCE.find((d) => d.cond(s));
  if (hint) {
    applyEffects(s, hint.effects, {}, report);
    notice(s, '推演', `叮——推演結果：${hint.text}`, { chips: report.chips, toasts: report.toasts });
  } else {
    notice(s, '推演', `叮——${pick(s, hateOf(s) ? DEDUCE_FALLBACK_HIS : DEDUCE_FALLBACK)}`);
  }
}

// ── 死亡 ──

function finishDeath(s, report) {
  s.pending = null;
  return report;
}

export function lifeSummary(s) {
  const p = s.player;
  return {
    name: p.name,
    age: Math.floor(p.age0 + (s.dead ? s.dead.day : s.day) / 360),
    realm: realmLabel(p),
    cause: s.dead?.cause,
    days: s.day,
    explores: s.stats.explores,
    met: Object.values(s.npcs).filter((n) => n.met).length,
    places: Object.values(s.nodes).filter((n) => n.visited).length,
  };
}

export { cnNum, techValue };
