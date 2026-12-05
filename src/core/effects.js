import { ITEMS, displayItem } from '../content/items.js';
import { TECHS } from '../content/techniques.js';
import { NODES, mapOf } from '../world/map.js';
import { genNpc } from '../world/npcs.js';
import { rumor } from '../world/rumors.js';
import { sysGain, trySubstitute } from '../world/system.js';
import { reveal, unseenSpot } from '../world/fog.js';
import { addXiuwei, stageReq, INJURY, yearsLeft, techMult, ROOTS } from './cultivation.js';
import { DAYS_PER_YEAR } from './calendar.js';
import { restore, unwearGone, pools } from './body.js';
import { advance, spendHours } from './time.js';
import { schedule, unschedule } from './schedule.js';
import { rand, randInt, pickWeighted } from './rng.js';
import { addRep } from '../world/factions.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sign = (n) => (n > 0 ? '+' : '');

function chip(report, text, tone = 'neutral') {
  report.chips.push({ text, tone });
}

export function logLife(s, text) {
  s.log.unshift({ day: s.day, text });
  if (s.log.length > 300) s.log.length = 300;
}

export function techValue(s, id) {
  const t = TECHS[id];
  if (!t) return 0;
  // (2.1: what it gives you now — a 地品 one short of its realm, less)
  let v = t.kind === 'cultivate' ? techMult(s.player, t) : t.mult || 0;
  if (t.element && s.player.root.els.includes(t.element)) v += t.elemBonus || 0;
  return v;
}

export function learnTech(s, id, report) {
  const t = TECHS[id];
  const p = s.player;
  if (!t) return;
  if (t.kind !== 'cultivate') {
    if (!p.arts.includes(id)) {
      p.arts.push(id);
      chip(report, `習得：${t.name}`, 'good');
      logLife(s, `習得${t.name}`);
    }
    return;
  }
  if (!p.techs.includes(id)) {
    p.techs.push(id);
    chip(report, `習得：${t.name}`, 'good');
    logLife(s, `習得${t.name}`);
  }
  if (!p.tech || techValue(s, id) > techValue(s, p.tech)) p.tech = id;
}

/** Remember a thing once had (for the 圖鑑). */
export function markSeen(s, id) {
  s.vars.seen ||= {};
  s.vars.seen[id] = true;
}

export function addItem(s, id, n, report) {
  const p = s.player;
  const it = ITEMS[id];
  if (!it) return;
  if (n > 0) markSeen(s, id);
  const before = p.items[id] || 0;
  const after = Math.max(0, before + n);
  if (after) p.items[id] = after;
  else {
    delete p.items[id];
    // (a thing gone takes its refining with it)
    if (p.refine?.[id]) delete p.refine[id];
    unwearGone(s);
  }
  const shown = displayItem(s, id).name;
  if (n > 0) chip(report, `獲得：${shown}${n > 1 ? ' ×' + n : ''}`, 'good');
  else if (before > 0) chip(report, `失去：${shown}${-n > 1 ? ' ×' + -n : ''}`, 'bad');
  if (n > 0 && it.disguise && s.sys.lv >= 2 && s.sys.bound && !s.sys.known[id]) {
    s.sys.known[id] = true;
    report.toasts.push(`叮——鑑定：這顆「${ITEMS[it.disguise].name}」是假的。`);
  }
}

/** Death, unless the system's 替死 intervenes (or, from 元嬰 on, the 元嬰 gets away). Returns true if the player died. */
export function die(s, cause, report) {
  if (trySubstitute(s, report)) {
    report.saved = true;
    chip(report, '替死觸發：重傷瀕死', 'bad');
    logLife(s, `險死還生（${cause}）`);
    return false;
  }
  if (escapeBody(s, cause, report)) return false;
  s.dead = { cause, day: s.day };
  report.died = s.dead;
  return true;
}

/** How long a 元嬰 must rest after leaving a body before it can do it again (years). */
export const YUANYING_REST = 60;

/**
 * (0.26) 元嬰出竅: from 元嬰 on, the body can die and you need not. The 元嬰 gets away with the last of its
 * 真元, and a body is grown back about it: near death a long while, a share of this stage's 修為 lost, years
 * of life gone, and a year of cultivating slowly in a body not yet up to it. Once in a long while
 * (YUANYING_REST years). Age is not a body's death: it takes the 元嬰 too.
 */
export function escapeBody(s, cause, report) {
  const p = s.player;
  if (p.realm < 4 || (p.yyRest ?? -1) > s.day) return false;
  p.injury = 3;
  p.injuryDays = INJURY[3].days;
  const lost = Math.round(p.xw * 0.3);
  p.xw -= lost;
  // (years gone: sixty, never leaving less than five)
  const years = Math.max(0, Math.min(60, Math.floor(yearsLeft(s) - 5)));
  p.lifeBonus = (p.lifeBonus || 0) - years;
  p.yyRest = s.day + YUANYING_REST * DAYS_PER_YEAR;
  p.buffs.reborn = DAYS_PER_YEAR;
  // ((2.1) what it cost, should a body be taken instead of grown: content/events/page.js 奪舍)
  s.vars.escape = { day: s.day, lost, years, injuryDays: p.injuryDays };
  report.saved = true;
  report.escaped = true;
  chip(report, '元嬰出竅：肉身已毀', 'bad');
  if (lost) chip(report, `修為 -${lost}`, 'bad');
  if (years) chip(report, `壽元 -${years} 年`, 'bad');
  report.toasts.push('叮——宿主肉身已毀。元嬰尚存，正在重塑肉身。');
  logLife(s, `肉身被毀，元嬰出竅（${cause}）`);
  return true;
}

export function discover(s, id, report) {
  const n = s.nodes[id];
  if (!n || n.known) return;
  n.known = true;
  // the map shows a glimpse of where it is (if it is on the map you are on)
  if (s.world && NODES[id].at && mapOf(id) === (s.world.map || 'donghuang')) reveal(s, NODES[id].at[0], NODES[id].at[1], 240);
  chip(report, `發現：${NODES[id].name}`, 'good');
  logLife(s, `得知了${NODES[id].name}`);
  sysGain(s, 10, report);
}

/** Put the player somewhere in the world (the story carried them there; somewhere on the map you are on — another map is reached by a way over, 'cross'). */
export function moveTo(s, id) {
  const p = s.player;
  if (s.world && mapOf(id) !== (s.world.map || 'donghuang')) return;
  p.loc = id;
  s.nodes[id].known = true;
  s.nodes[id].visited = true;
  if (s.world && NODES[id].at) {
    s.world.x = NODES[id].at[0];
    s.world.y = NODES[id].at[1];
    s.world.region = id;
    reveal(s, s.world.x, s.world.y, 260);
  }
}

/** A count that may be a fixed number or a [min, max] range. */
function amountOf(s, v) {
  return Array.isArray(v) ? randInt(s, v[0], v[1]) : v;
}

export function applyEffects(s, effects, ctx, report) {
  const p = s.player;
  for (const eff of effects || []) {
    if (s.dead) return;
    if (typeof eff === 'function') {
      eff(s, ctx, report);
      continue;
    }
    const [op, a0, b0, c, d] = eff;
    const a = op === 'ls' || op === 'xw' ? amountOf(s, a0) : a0;
    const b = op === 'item' ? amountOf(s, b0 ?? 1) : b0;
    switch (op) {
      case 'maybe':
        if (rand(s) < a) applyEffects(s, b, ctx, report);
        break;
      case 'pick': {
        const branch = pickWeighted(s, a, (x) => x[0]);
        if (branch) applyEffects(s, branch[1], ctx, report);
        break;
      }
      case 'pickmet': {
        const pool = Object.values(s.npcs).filter((n) => !n.named && n.alive && n.met && n.id !== ctx.npcId);
        if (pool.length) {
          ctx.npc = pool[Math.floor(rand(s) * pool.length)];
          ctx.npcId = ctx.npc.id;
          ctx.npc.loc = p.loc;
        }
        break;
      }
      case 'sellall': {
        const n = p.items[a] || 0;
        if (n > 0) {
          delete p.items[a];
          p.ls += n * b;
          chip(report, `賣出：${ITEMS[a].name} ×${n}`, 'neutral');
          chip(report, `靈石 +${n * b}`, 'good');
        }
        break;
      }
      case 'halfls': {
        const lost = Math.ceil(p.ls / 2);
        if (lost) {
          p.ls -= lost;
          chip(report, `靈石 -${lost}`, 'bad');
        }
        break;
      }
      case 'allls': {
        const lost = p.ls;
        if (lost) {
          p.ls = 0;
          chip(report, `靈石 -${lost}`, 'bad');
        }
        break;
      }
      case 'xw': {
        const amount = a === 'full' ? Math.max(0, stageReq(s) - p.xw) : a;
        addXiuwei(s, amount, report);
        if (amount) chip(report, `修為 ${sign(amount)}${Math.round(amount)}`, amount > 0 ? 'good' : 'bad');
        break;
      }
      case 'ls': {
        const before = p.ls;
        p.ls = Math.max(0, p.ls + a);
        const diff = p.ls - before;
        if (diff) chip(report, `靈石 ${sign(diff)}${diff}`, diff > 0 ? 'good' : 'bad');
        break;
      }
      case 'item':
        addItem(s, a, b ?? 1, report);
        break;
      case 'flag':
        s.flags[a] = b === undefined ? true : b;
        break;
      case 'unflag':
        delete s.flags[a];
        break;
      case 'var':
        s.vars[a] = (s.vars[a] || 0) + b;
        break;
      case 'favor': {
        const npc = a === 'npc' ? ctx.npc : s.npcs[a];
        if (!npc) break;
        npc.favor = clamp(npc.favor + b, -100, 100);
        chip(report, `${npc.name} 好感${b > 0 ? '上升' : '下降'}`, b > 0 ? 'good' : 'bad');
        break;
      }
      case 'meet': {
        const npc = a === 'npc' ? ctx.npc : s.npcs[a];
        if (npc && !npc.met) {
          npc.met = true;
          chip(report, `結識：${npc.name}`, 'neutral');
          sysGain(s, npc.luck ? 10 : 5, report);
        }
        break;
      }
      case 'hurt': {
        const lv = p.injury + a;
        if (lv > 3) {
          die(s, b || '傷重不治', report);
          break;
        }
        p.injury = lv;
        p.injuryDays = INJURY[lv].days;
        chip(report, `受傷：${INJURY[lv].name}`, 'bad');
        break;
      }
      case 'heal': {
        if (p.injury === 0) break;
        p.injury = Math.max(0, p.injury - a);
        p.injuryDays = INJURY[p.injury].days;
        chip(report, p.injury ? `傷勢減輕：${INJURY[p.injury].name}` : '傷勢痊癒', 'good');
        break;
      }
      case 'healdays':
        if (p.injury > 0) {
          p.injuryDays = Math.max(1, p.injuryDays - a);
          chip(report, '傷口好轉', 'good');
        }
        break;
      case 'hp': {
        // blood back: a share of what a wound leaves you
        const [n] = restore(s, a, 0);
        if (n > 0) chip(report, `氣血 +${n}`, 'good');
        break;
      }
      case 'wound': {
        // blood lost (the sun, the sand, a fall): a share of all you can hold, never the last of it
        const V = pools(s);
        const n = Math.min(Math.round(V.cap * a), Math.floor(p.hp) - 1);
        if (n > 0) {
          p.hp -= n;
          chip(report, `氣血 -${n}`, 'bad');
        }
        break;
      }
      case 'mp': {
        // 靈力: a share of what you hold back (or, as a whole number, that much spent)
        if (a <= -1) {
          const V = pools(s);
          const n = Math.min(V.mp, -a);
          p.mp = V.mp - n;
          if (n > 0) chip(report, `靈力 -${n}`, 'bad');
          break;
        }
        const [, n] = restore(s, 0, a);
        if (n > 0) chip(report, `靈力 +${n}`, 'good');
        break;
      }
      case 'mind': {
        const before = p.mind;
        p.mind = clamp(p.mind + a, 0, 100);
        const diff = p.mind - before;
        if (diff) chip(report, `心境 ${sign(diff)}${diff}`, diff > 0 ? 'good' : 'bad');
        break;
      }
      case 'insight':
        p.insight = Math.max(0, p.insight + a);
        chip(report, `感悟 ${sign(a)}${a}`, a > 0 ? 'good' : 'bad');
        break;
      // (2.1) a share of this stage's 修為 (培嬰丹)
      case 'xw_frac': {
        const amount = Math.round(stageReq(s) * a);
        addXiuwei(s, amount, report);
        if (amount) chip(report, `修為 +${amount}`, 'good');
        break;
      }
      // (2.1) 龍涎: your 靈根 a grade purer (an element fewer — kept, the one your 功法 is of), twice in a life at most
      case 'root_up': {
        const order = ['five', 'four', 'three', 'dual', 'single'];
        const i = order.indexOf(p.root.type);
        if (i < 0 || i === order.length - 1 || (p.rootWash || 0) >= 2) {
          chip(report, (p.rootWash || 0) >= 2 ? '靈根已經洗過兩次了' : '靈根已是最純', 'bad');
          break;
        }
        const keep = TECHS[p.tech]?.element;
        const els = [...p.root.els];
        const drop = els.findIndex((e) => e !== keep);
        if (els.length > 1) els.splice(drop >= 0 ? drop : els.length - 1, 1);
        p.root = { ...p.root, type: order[i + 1], els };
        p.rootWash = (p.rootWash || 0) + 1;
        chip(report, `靈根：${ROOTS[order[i + 1]].name}（${els.join('、')}）`, 'good');
        logLife(s, `洗靈根：${ROOTS[order[i + 1]].name}`);
        break;
      }
      case 'attr': {
        const names = { gengu: '根骨', wuxing: '悟性', xinxing: '心性', jiyuan: '機緣' };
        p.attrs[a] = clamp(p.attrs[a] + b, 1, 10);
        chip(report, `${names[a]} ${sign(b)}${b}`, b > 0 ? 'good' : 'bad');
        break;
      }
      case 'days':
        advance(s, a, 'active', report);
        chip(report, `耗時 ${a} 天`, 'neutral');
        break;
      case 'hours':
        // some hours of the day gone (waiting out a sandstorm, lying up out of the sun)
        if (a > 0) {
          spendHours(s, a, report);
          chip(report, `耗時 ${a >= 2 ? `${Math.round(a / 2)} 個時辰` : '半個時辰'}`, 'neutral');
        }
        break;
      case 'shade':
        // a drink, a rest in the shade: what the sun (or the sand) had worn on you, eased (a share; all of it, if not said)
        if (s.world?.exposed) s.world.exposed = Math.round(s.world.exposed * (1 - (a ?? 1)));
        break;
      case 'discover':
        discover(s, a, report);
        break;
      case 'explore': {
        // wandering off somewhere new: clear the clouds over an unseen corner
        const id = b || p.loc;
        const spot = s.world ? unseenSpot(s, id, () => rand(s)) : null;
        if (spot) reveal(s, spot[0], spot[1], 120 + a * 30);
        else if (s.nodes[id]) s.nodes[id].explore = clamp(s.nodes[id].explore + a, 0, 100);
        break;
      }
      case 'sysexp':
        sysGain(s, a, report);
        break;
      case 'rumor':
        rumor(s, typeof a === 'function' ? a(s, ctx) : a, b || 'world');
        break;
      case 'log':
        logLife(s, typeof a === 'function' ? a(s, ctx) : a);
        break;
      case 'sched':
        schedule(s, a, b, c ?? b, d || {});
        break;
      case 'unsched':
        unschedule(s, a);
        break;
      case 'life':
        p.lifeBonus += a;
        chip(report, `壽元 ${sign(a)}${a} 年`, a > 0 ? 'good' : 'bad');
        break;
      case 'tech':
        learnTech(s, a, report);
        break;
      case 'rep':
        addRep(s, a, b, report);
        break;
      case 'gx':
        // 貢獻 to the sect: to spend, and earned in all (what a rise in rank is weighed by)
        s.vars.gxTotal = Math.max(s.vars.gxTotal || 0, s.vars.contribution || 0) + a;
        s.vars.contribution = (s.vars.contribution || 0) + a;
        chip(report, `宗門貢獻 ${sign(a)}${a}`, a > 0 ? 'good' : 'bad');
        break;
      case 'equip':
        p.weapon = a;
        break;
      case 'death':
        die(s, a, report);
        break;
      case 'npc': {
        const npc = a === 'npc' ? ctx.npc : s.npcs[a];
        if (npc) npc[b] = c;
        break;
      }
      case 'newnpc':
        ctx.npc = genNpc(s, a);
        ctx.npcId = ctx.npc.id;
        break;
      case 'frag':
        if (!s.sys.frags.includes(a)) {
          s.sys.frags.push(a);
          chip(report, '獲得：天機殘頁', 'karma');
          report.toasts.push('叮——檢測到系統殘頁。記憶校正中……');
          sysGain(s, 30, report);
          logLife(s, '尋得一頁天機殘頁');
        }
        break;
      case 'move':
        moveTo(s, a);
        break;
      case 'cross':
        // a way over into another map (world/atlas.js CROSSINGS): taken once the story is done
        if (s.world) s.world.cross = a;
        break;
      case 'buff':
        p.buffs[a] = Math.max(p.buffs[a] || 0, b);
        break;
      case 'goto':
        ctx.goto = a;
        break;
      case 'queue':
        s.queue.push(a);
        break;
      case 'realm':
        p.realm = a;
        p.stage = b;
        p.xw = 0;
        break;
      case 'bind':
        s.sys.bound = true;
        break;
      case 'toast':
        report.toasts.push(a);
        break;
      case 'chip':
        chip(report, a, b || 'neutral');
        break;
      default:
        throw new Error(`Unknown effect op: ${op}`);
    }
  }
}
