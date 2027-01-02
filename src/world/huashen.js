// 化神丹 (3.2, docs/3.2化神做法.md 六): what goes into it, and what it is worth.
//
// The 丹方 is cut into the bottom of 雲娘's kettle (content/events/houmen.js). Three things: a 九葉玄蓮 in flower — each
// plant of them flowers once in a hundred years, and so there is one open somewhere in 雲夢大澤 one summer in three, with
// an old 黿 lying by it that has waited as long as you have (content/events/huashen.js); a 脈望, which will not come into
// the light (maiwang.js); and three 五色石, which there have been since 3.0. Each pill is one in ten more at the gate of
// 化神, for good: two in a life, and the third is water.
//
// state: s.vars.hsd = { eaten, got (the year you picked the last flower), yuan ('shared' | 'took' | 'fought': how you and
// the old one parted), n (how many flowers), shared (how many of them with its heart left), mai (the day you picked up the last ring), letter (the last summer you were
// written to about) }.
//
// (Map data reads this — world/maps/zhongzhou.js — so it imports nothing of the world's.)

import { dateOf, dayAt, START_YEAR, yearWords } from '../core/calendar.js';
import { hashStr } from '../core/rng.js';

export const PILL = 'huashen_pill';
export const MOST = 2;
export const EACH = 0.1;
/** 元嬰: whose gate it is for. */
const REALM = 4;

export const hsdState = (s) => (s.vars.hsd ||= {});
export const hsdEaten = (s) => Math.min(MOST, s.vars?.hsd?.eaten || 0);
const have = (s, id) => s.player.items[id] || 0;
/** Have you a use for another of them? */
export const hsdWants = (s) => s.player.realm === REALM && !!s.flags.recipe_huashen && hsdEaten(s) + have(s, PILL) < MOST;

/** Swallowed: it counts from now on. */
export function hsdEat(s) {
  const H = hsdState(s);
  H.eaten = (H.eaten || 0) + 1;
}

// ── the lotus ──

/** Where it grows: at, in the water; bank: where you can stand and reach it; yuan: where the old one lies. */
export const LOTUS = [
  { name: '北岸', at: [4300, 3544], bank: [4286, 3494], yuan: [4352, 3490] },
  { name: '西岸', at: [3944, 3780], bank: [3892, 3781], yuan: [3900, 3842] },
  { name: '南岸', at: [4300, 4016], bank: [4284, 4066], yuan: [4350, 4070] },
  { name: '東岸', at: [4694, 3780], bank: [4744, 3766], yuan: [4750, 3824] },
  { name: '西北角的小塘邊', at: [3745, 3480], bank: [3694, 3470], yuan: [3690, 3526] },
  { name: '東北角的小塘邊', at: [4746, 3420], bank: [4696, 3408], yuan: [4690, 3464] },
];

/** One summer in so many; from this month to that. */
const EVERY = 3;
const OPENS = 6;
const SHUTS = 8;

/** Which of them flowers in a year (null: none of them that year). The same for the same life, always. */
export function bloomOf(s, year) {
  const k = Math.floor(year / EVERY);
  const h = Math.abs(hashStr(`${s.seed}:lotus:${k}`));
  return year - k * EVERY === h % EVERY ? Math.floor(h / EVERY) % LOTUS.length : null;
}

/** Which of them is in flower now (null: none; or you have had this summer's). */
export function bloomAt(s) {
  const { year, month } = dateOf(s.day);
  if (month < OPENS || month > SHUTS || s.vars?.hsd?.got === year) return null;
  return bloomOf(s, year);
}

/** The one in flower, or the next to be: { year, spot, now }. after: not before the year that follows it. */
export function nextBloom(s, after = 0) {
  const { year, month } = dateOf(s.day);
  for (let y = Math.max(year, after + 1); ; y++) {
    const spot = bloomOf(s, y);
    if (spot == null || (y === year && (month > SHUTS || s.vars?.hsd?.got === y))) continue;
    return { year: y, spot, now: y === year && month >= OPENS };
  }
}

/** Picked; how: with its heart left to the one that waited for it, or not. */
export function pickBloom(s, how) {
  const H = hsdState(s);
  H.got = dateOf(s.day).year;
  H.yuan = how;
  H.n = (H.n || 0) + 1;
  if (how === 'shared') H.shared = (H.shared || 0) + 1;
}

/** When it opens, as they say it by the marsh. */
export function bloomWords(s) {
  const { year } = dateOf(s.day);
  const n = nextBloom(s);
  const when = n.year === year ? '今年' : n.year === year + 1 ? '明年' : yearWords(n.year);
  return { ...n, when, where: LOTUS[n.spot].name };
}

/** You asked to be written to when one opens (the flag ym_letter): the next you have not been, three days before. null: not asked, or no use for it. */
export function lotusWake(s) {
  if (!s.flags.ym_letter || !hsdWants(s) || have(s, 'xuanlian_hua')) return null;
  const n = nextBloom(s, Math.max(s.vars.hsd?.letter || 0, nextBloom(s).now ? dateOf(s.day).year : 0));
  const open = dayAt(n.year - START_YEAR, OPENS, 1);
  return { at: Math.max(s.day, open - 3), until: dayAt(n.year - START_YEAR, SHUTS, 30), year: n.year, spot: n.spot, mark: () => { hsdState(s).letter = n.year; } };
}

// ── the ring ──

/** How long before there is another 脈望 (three years: one of them has to eat the two words three times over). */
export const MAI_AGAIN = 1080;
/** Is there one about? */
export const maiHere = (s) => s.vars?.hsd?.mai == null || s.day >= s.vars.hsd.mai + MAI_AGAIN;

// ── by the day ──

/** (world/arcs.js, each day) The letter you asked for, if you are not sitting behind a door (there it wakes you: core/actions.js wakers). */
export function runHsd(s, rumor) {
  if (s.secl) return;
  const w = lotusWake(s);
  if (!w || s.day < w.at) return;
  w.mark();
  rumor(s, `一隻水鳥落在你窗邊，腳上綁著一片葦葉，葉子上畫著一朵花。雲夢大澤，${LOTUS[w.spot].name}：玄蓮要開了。`);
}

/** What there is to do for it, in the land you are in (world/guide.js); null: nothing here. */
export function hsdGoal(s) {
  if (s.player.realm !== REALM || !s.flags.recipe_huashen || hsdEaten(s) >= MOST) return null;
  if (have(s, PILL)) return { key: 'hsd:eat', text: '吃化神丹', why: '化神丹在行囊裡。吃下去就一直算數，衝關失敗也不會白吃。' };
  const hua = have(s, 'xuanlian_hua') > 0;
  const mai = have(s, 'maiwang') > 0;
  const stones = have(s, 'wuseshi');
  if (hua && mai && stones >= 3) return { key: 'hsd:brew', text: '煉化神丹', why: '三樣都齊了。火要小，手要穩；煉壞了，花就沒有了，脈望和五色石燒不壞。' };
  const map = s.world?.map;
  if (map === 'zhongzhou' && !hua) {
    const k = bloomAt(s);
    if (k != null) return { key: 'hsd:lotus', text: '雲夢大澤：玄蓮開了', why: `化神丹要一朵開著的九葉玄蓮。今年的開在${LOTUS[k].name}，夜裡自己會亮，開到八月底。` };
    if (!s.flags.ym_wall) return { key: 'hsd:wall', text: '雲夢大澤：漁屋', why: '化神丹要一朵開著的九葉玄蓮，一株一百年開一回。澤邊那戶打魚的，記著哪一年輪到哪一株。' };
  }
  if (map === 'tianqing') {
    if (!mai && maiHere(s)) return { key: 'hsd:mai', text: '蠹穴：脈望', why: '化神丹要一枚脈望：一個自己會滾的圈，躲在洞底下的黑裡。黑的地方抓不住牠，要從裡往外，把牠趕到光裡來。' };
    if (stones < 3) return { key: 'hsd:stone', text: `補天坑：五色石（${stones}／3）`, why: '化神丹要三塊五色石。補天坑那些石儡的肚子裡就有。' };
  }
  return null;
}
