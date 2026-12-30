// 勢力: who in 青石一帶 has an opinion of you, and what it is. 落霞坊市's
// traders and the 散修 who drink there; 青雲宗; the 黑風寨 in the forest.
// Standing comes from what you do (a bounty brought in, a robber driven
// off, a bandit cut down, a hand given to the sect) and does something: a
// price, a greeting, a blade drawn or left in its sheath.

import { byPalace } from './dayan.js';

export const FACTIONS = {
  market: {
    name: '落霞坊市',
    who: '坊市的商家與散修',
    desc: '方圓數百里唯一的修士坊市。名聲好了，掌櫃們給你的價錢也就好看些。',
    // [from standing, name, what it means]
    tiers: [
      [-999, '冷眼', '掌櫃們看見你就皺眉，東西都貴一成。'],
      [-20, '生面孔', ''],
      [25, '熟客', '坊市的東西打九五折。'],
      [70, '老主顧', '打九折。'],
      [140, '坊市貴客', '打八五折。'],
    ],
  },
  sect: {
    name: '青雲宗',
    who: '青雲宗的師長與弟子',
    desc: '東荒的小宗門。弟子以貢獻換功法、丹藥、法器；外人做的好事，山上也記得。',
    tiers: [
      [-999, '不受歡迎', '守山弟子看你的眼神不太友善。'],
      [-20, '外人', ''],
      [30, '有些交情', '山上的人記得你。'],
      [80, '宗門之友', '收徒時，執事會多看你一眼。'],
    ],
  },
  bandits: {
    name: '黑風寨',
    who: '黑風林裡的山賊',
    desc: '獨眼龍的人。殺了他們的人，他們記仇；入了他們的夥，就是自己人。',
    tiers: [
      [-999, '血仇', '寨裡的人見了你，二話不說就動手。'],
      [-30, '結怨', '他們記得你殺過他們的人。'],
      [-5, '不相干', ''],
      [30, '道上朋友', '在黑風林裡遇上，他們讓你過去。'],
      [80, '自己人', '山賊見了你，抱拳叫一聲「當家的」。'],
    ],
  },
  // 1.0 中州: the city by the river — its shops, its 懸賞堂, the watch on its walls (shown once you have crossed)
  linjiang: {
    name: '臨江城',
    who: '城裡的商家、懸賞堂與巡城衛',
    desc: '中州的第一座大城。東荒來的散修在這裡是生面孔；懸賞做得多了，掌櫃們才肯給你好價錢。',
    show: (s) => !!s.flags.zhongzhou_crossed,
    tiers: [
      [-999, '城裡的麻煩', '巡城衛盯著你，掌櫃們的東西都貴一成。'],
      [-20, '東荒來的', ''],
      [25, '熟面孔', '臨江城的東西打九五折。'],
      [70, '有名有號', '打九折。'],
      [140, '臨江貴客', '打八五折。'],
    ],
  },
  // 1.2 天衍城: the capital — its shops and its 懸賞堂, and the 禁軍 who keep its gates and its sky (shown once you have been)
  tianyan: {
    name: '天衍城',
    who: '京城的商家、懸賞堂與禁軍',
    // (3.1) its people go on when the palace does not (dayan.js)
    desc: byPalace({ usual: '大衍皇朝的都城。京城的人只認令牌和名號；名號是一樁一樁事情做出來的。', empty: '從前是大衍皇朝的都城。令牌不用了，名號還認；名號是一樁一樁事情做出來的。' }),
    show: (s) => !!s.flags.ty_arrived,
    tiers: [
      [-999, '京城的通緝', byPalace({ usual: '禁軍盯著你，掌櫃們的東西都貴一成。', empty: '京兆府的牆上有你的畫像，掌櫃們的東西都貴一成。' })],
      [-20, '外地來的', ''],
      [25, '京城熟客', '天衍城的東西打九五折。'],
      [70, '京城名號', '打九折。'],
      [140, '天子腳下的貴客', '打八五折。'],
    ],
  },
  // 2.2 無盡海: 望潮城 and the sea's 散修, who do not ask your name or read the 命簿 — only what you have done (shown
  // once you have been out on the sea; the night 欽天監 drew its ring round the city is what moves it, so far)
  sea: {
    name: '望潮城',
    who: '望潮城與海上的散修',
    desc: '無盡海上不問名字、不問來歷的人。他們不看命簿，只記得你做過的事。',
    show: (s) => !!s.flags.wuhai_crossed,
    tiers: [
      [-999, '不受歡迎', '散修不跟你說話，會館不讓你上擂台；城裡的東西都貴一成。'],
      [-20, '生人', ''],
      [25, '熟人', '散修見了你，點個頭；海上的東西打九五折。'],
      [70, '自己人', '海上的散修，把你當自己人；海上的東西打九折。'],
      [140, '海上的老面孔', '在海上，沒有人問你是誰——他們都知道；海上的東西打八五折。'],
    ],
  },
};

const RANGE = [-200, 300];

/** Your standing with a faction. */
export function repOf(s, id) {
  return s.rep?.[id] || 0;
}

const now = (s, t) => (typeof t === 'function' ? t(s) : t);
/** Who they are, in a line. */
export const aboutOf = (s, id) => now(s, FACTIONS[id].desc);

/** Where you stand with them: { name, note, at } (the tier you are in). */
export function standing(s, id) {
  const v = repOf(s, id);
  let t = FACTIONS[id].tiers[0];
  for (const tier of FACTIONS[id].tiers) if (v >= tier[0]) t = tier;
  return { name: t[1], note: now(s, t[2]), at: v };
}

/** Change your standing (a chip in the report says so). */
export function addRep(s, id, n, report = null) {
  if (!FACTIONS[id] || !n) return;
  s.rep ||= {};
  const before = standing(s, id).name;
  s.rep[id] = Math.max(RANGE[0], Math.min(RANGE[1], repOf(s, id) + n));
  if (report) {
    report.chips.push({ text: `${FACTIONS[id].name}聲望 ${n > 0 ? '+' : ''}${n}`, tone: n > 0 ? 'good' : 'bad' });
    const after = standing(s, id).name;
    if (after !== before) report.toasts.push(`在${FACTIONS[id].name}，你如今是「${after}」。`);
  }
}

/** What the 坊市's shops charge you, as a share of the price (1: as marked). */
export function priceShare(s) {
  const v = repOf(s, 'market');
  if (v >= 140) return 0.85;
  if (v >= 70) return 0.9;
  if (v >= 25) return 0.95;
  if (v < -20) return 1.1;
  return 1;
}

/** (2.2) Have 望潮城's 散修 turned their backs on you (you drew 欽天監's ring round their city)? */
export function seaShuns(s) {
  return repOf(s, 'sea') < -20;
}

/** Will the 黑風寨 let you pass? (Friends of the road, and their own.) */
export function banditsFriendly(s) {
  return repOf(s, 'bandits') >= 30;
}

/** Do they come at you on sight? (Those who have spilled enough of their blood.) */
export function banditsHostile(s) {
  return repOf(s, 'bandits') < -30;
}

/**
 * What it does to your standing when you beat one of them: a bandit cut
 * down (the 寨 remembers; the 坊市 is glad), a road robber driven off (the
 * 坊市 is glad).
 */
export function onBeaten(s, kind, report = null) {
  if (kind === 'bandit' || kind === 'bandit_chief') {
    addRep(s, 'bandits', kind === 'bandit_chief' ? -15 : -5, report);
    addRep(s, 'market', 1, report);
  } else if (kind === 'cultivator') addRep(s, 'market', 2, report);
}
