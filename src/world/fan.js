// (3.1) 化凡 (docs/3.1重抄做法.md 五), the light half: the five shops of 東荒 that will have you, who keeps them by the day,
// how many seasons you have put in, the crafts that came of it. Asked by the maps, the painters, the shops; taking you on,
// letting the days go by and sending you off is mortal.js; the words are content/fan.js, the cards content/events/fan.js.
//
// s.vars.fan = {
//   at: the shop you are in now (null: none), from: the day you were taken on, n: the seasons of this stay, who: whoever kept it
//     at the last card { key, name, ta }, now: { id (the card), days, left, from, m (靈力 was used: it does not count), stop (what the
//     days stand still for: { why, … }, mortal.js stops), done },
//   want: 'on' | 'leave' | 'end' (once what comes first is told), how: 'away' | null, last: the shop you were last in,
//   sum: { shop: { n (seasons in all), seen: [cards], did: { card: choice }, peril: 'broke' | 'saved' | 'lost', perilDay,
//     hushed (they have said what they think of that), first, last (days), who (the last one's key) } },
//   wu: [the days 人間 came to you], seen: [the years' cards common to all of them], tide (the day of the 獸潮 that was told of) }

import { START_YEAR, dateOf } from '../core/calendar.js';
import { stallKeeper } from './houses.js';

/** The shops: where one stands in them (open ground), what they pay in 文 for a season, how you are asked for by the door. */
export const STALLS = {
  tofu: { name: '豆花攤', region: 'qingshi_town', at: [2292, 3104], wage: 270 },
  yao: { name: '回春堂', region: 'qingshi_town', at: [2222, 3206], wage: 450 },
  du: { name: '白鶴渡', region: 'crane_ferry', at: [4570, 3960], wage: 0 },
  cha: { name: '茶樓', region: 'luoxia_market', at: [4060, 2540], wage: 360 },
  tie: { name: '百煉坊', region: 'luoxia_market', at: [4214, 2664], wage: 540 },
};
/** What a year in each teaches you. */
export const CRAFTS = { tofu: '點豆花', yao: '抓藥', du: '搖櫓', cha: '沏茶', tie: '打鐵' };

/** Days of a season, seasons of a year; after how many seasons they will not have you any longer (ten years). */
export const SEASON_DAYS = 90;
export const YEAR_SEASONS = 4;
export const FULL = 40;
/** From which realm on anybody would think of it: 金丹. */
export const FROM_REALM = 3;

const book = (s) => s?.vars?.fan || null;
/** What is written down of one of the shops (null: you have never been taken on there). */
export const sumOf = (s, shop) => book(s)?.sum?.[shop] || null;
/** The shop you are living in now (null: none). */
export const atWork = (s) => book(s)?.at || null;
/** At work, and no card up (one was lost, or somebody has just been to see you): the one that takes you back to it (core/events.js, explore.js). */
export const fanWants = (s) => (atWork(s) && !s.pending ? 'fan_on' : null);
export const seasonsAt = (s, shop) => sumOf(s, shop)?.n || 0;
/** …in all of them together. */
export const seasonsIn = (s) => Object.values(book(s)?.sum || {}).reduce((n, x) => n + (x.n || 0), 0);
/** What came of the night there that was not small: 'broke' (you lifted a hand) | 'saved' | 'lost' | null (not come yet). */
export const perilOf = (s, shop) => sumOf(s, shop)?.peril || null;
export const hasCraft = (s, shop) => seasonsAt(s, shop) >= YEAR_SEASONS;
export const craftsOf = (s) => Object.keys(CRAFTS).filter((k) => hasCraft(s, k)).map((k) => CRAFTS[k]);
/** 打鐵: what a smith asks for, when you do half of it yourself: a fifth less 靈石 (the things you bring are what they were). */
export const smithCost = (s, cost) => (cost?.ls && hasCraft(s, 'tie') ? { ...cost, ls: Math.round(cost.ls * 0.8) } : cost);
/** Would they have you? */
export const mayStay = (s, shop) => (s?.player?.realm ?? 0) >= FROM_REALM && seasonsAt(s, shop) < FULL;

/** Every smith of 百煉坊 is called 老韓: each has the hammer for so many years. */
const HAN_YEARS = 35;

/**
 * Who keeps the shop now: { key (one and the same person: the same key), name, gender, ta (他 / 她), id (someone the save
 * knows) or look }.
 */
export function keeper(s, shop) {
  const who = (x) => ({ ...x, ta: x.gender === '女' ? '她' : '他' });
  if (shop === 'tofu') {
    const k = stallKeeper(s);
    return who({ key: `${k.name}:${k.nth}`, name: k.name, gender: k.gender, look: k.look });
  }
  if (shop === 'yao') {
    const n = s.npcs?.sun_zg?.alive ? s.npcs.sun_zg : s.npcs?.h_chun;
    if (n?.alive) return who({ key: n.heir ? `${n.id}:${n.gen}` : n.id, id: n.id, name: n.name, gender: n.gender });
    return who({ key: 'boss', name: '掌櫃的', gender: '男', look: 'keeper' });
  }
  if (shop === 'du') return who({ key: 'du', name: '老船夫', gender: '男', look: 'boatman' });
  if (shop === 'cha') {
    const su = s.npcs?.su_qingyao;
    if (s.flags?.su_home && su?.alive) return who({ key: 'su', id: 'su_qingyao', name: '蘇清瑤', gender: '女' });
    return who({ key: 'boss', name: '掌櫃的', gender: '男', look: 'keeper' });
  }
  return who({ key: `han:${Math.floor((dateOf(s.day).year - START_YEAR) / HAN_YEARS)}`, name: '老韓', gender: '男', look: 'smith' });
}

/** Who tells the stories at the teahouse these days: { id or look, name, gender }. */
export function teller(s) {
  if (s.npcs?.qian_banxian?.alive) return { id: 'qian_banxian', name: '錢半仙', gender: '男' };
  if (s.flags?.su_home && s.npcs?.su_qingyao?.alive) return { id: 'su_qingyao', name: '蘇清瑤', gender: '女' };
  return { look: 'teller', name: '說書的', gender: '男' };
}
