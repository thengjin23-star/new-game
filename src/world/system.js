import { NODES } from './map.js';
import { DAYS_PER_YEAR } from '../core/calendar.js';
import { schedule, isScheduled, unschedule } from '../core/schedule.js';
import { FRAGMENTS, FRAGMENT_TOTAL, NINTH } from '../content/fragments.js';

// 問道輔助系統. It grows through 見聞 (exploration), never through fighting.

export const SYS_LEVELS = [0, 60, 180, 400, 800, 1600, 3200];

export const SYS_FEATURES = [
  { lv: 1, name: '預感', desc: '面臨選擇時，隱約感到吉凶。' },
  { lv: 1, name: '替死', desc: '本該死去時，以重傷瀕死代之。用後需多年才能恢復。' },
  { lv: 1, name: '見聞錄', desc: '記下走過的地方、見過的人、聽過的傳聞。' },
  { lv: 1, name: '壽元警示', desc: '大限將至時提醒。' },
  { lv: 2, name: '鑑定', desc: '看穿未知之物與假貨。' },
  { lv: 2, name: '推演', desc: '每月一次，推演附近的機緣或危機。' },
  { lv: 2, name: '機率顯示', desc: '預感化為具體的數字。' },
  { lv: 3, name: '氣運視界', desc: '看見誰被天道眷顧，哪些選擇會牽動因果。' },
  { lv: 4, name: '謠言辨識', desc: '分辨傳聞的真假。' },
  { lv: 4, name: '雙重替死', desc: '替死可以儲存兩次。' },
  { lv: 5, name: '命簿殘影', desc: '在「見聞 → 人物」看得見命簿上，一個人接下來的一筆。' },
  { lv: 5, name: '天機感應', desc: '推演時，先告訴你還沒找到的天機殘頁在哪裡。' },
  // (1.2) 六級
  { lv: 6, name: '命簿全頁', desc: '在「見聞 → 人物」看得見你改過誰的命：改過的那一行，墨跡是濕的。' },
  { lv: 6, name: '朱筆預警', desc: '血月那一夜，朱筆落下以前，落點會早一點紅起來。' },
  // (2.1) 七級
  { lv: 7, name: '你那一頁', desc: '在「系統」頁看得見命簿替你寫的每一行：日子、地點、照著走換來什麼、要沾多少墨。' },
  { lv: 7, name: '殘卷推演', desc: '推演時，替你把身上的殘卷（例如《玄水真經（殘）》）一層一層推演完。' },
];

export function levelFor(exp) {
  let lv = 1;
  for (let i = 0; i < SYS_LEVELS.length; i++) if (exp >= SYS_LEVELS[i]) lv = i + 1;
  return lv;
}

export function rechargeDays(lv) {
  if (lv >= 4) return 6 * DAYS_PER_YEAR;
  if (lv >= 3) return 8 * DAYS_PER_YEAR;
  return 10 * DAYS_PER_YEAR;
}

/** Add 見聞, leveling the system up as thresholds are crossed. */
export function sysGain(s, n, report) {
  if (!s.sys.bound || n <= 0) return;
  s.sys.exp += n;
  const lv = levelFor(s.sys.exp);
  while (s.sys.lv < lv) {
    s.sys.lv += 1;
    const unlocked = SYS_FEATURES.filter((f) => f.lv === s.sys.lv).map((f) => f.name);
    if (s.sys.lv >= 4) s.sys.subsMax = 2;
    report?.toasts.push(`叮——問道系統升至 ${s.sys.lv} 級。解鎖：${unlocked.join('、') || '（無）'}`);
    report?.logs.push(`問道系統升至 ${s.sys.lv} 級`);
    // 五級: it remembers who it was (in a moment, when nothing else is going on)
    if (s.sys.lv === 5) awaken(s);
    // (1.2) 六級: more of what it was — its forty years in 中州
    if (s.sys.lv === 6) sixth(s);
    // (2.1) 七級: a little of where it went at the end — a boat, and the sea
    if (s.sys.lv === 7) seventh(s);
  }
}

/** (1.2) The system at 六級, awake, not yet having remembered its years in 中州: set that to come (once). */
export function sixth(s) {
  if (!s.flags.sys_awakened || s.flags.sys_six_seen || isScheduled(s, 'sys_six')) return;
  schedule(s, 'sys_six', 0, 1, { expire: 3600 });
}

/** (2.1) The system at 七級, awake: set its remembering the sea to come (once). */
export function seventh(s) {
  if (!s.flags.sys_awakened || s.flags.sys_seven_seen || isScheduled(s, 'sys_seven')) return;
  schedule(s, 'sys_seven', 0, 1, { expire: 3600 });
}

/** The system at 五級, not yet having remembered: set its remembering to come (once). */
export function awaken(s) {
  if (s.flags.sys_awakened || isScheduled(s, 'sys_awaken')) return;
  schedule(s, 'sys_awaken', 0, 1, { expire: 3600 });
}

/** Called when the player would die. Returns true if 替死 saved them. */
export function trySubstitute(s, report) {
  if (!s.sys.bound || s.sys.subs <= 0) return false;
  s.sys.subs -= 1;
  if (s.sys.rechargeAt === null) s.sys.rechargeAt = s.day + rechargeDays(s.sys.lv);
  s.player.injury = 3;
  s.player.injuryDays = 150;
  report?.toasts.push(sysSay(s, '叮——替死已觸發。宿主存活。替死需重新凝聚。', (h) => `叮——替死已觸發，需重新凝聚。${SAVED_SAYS[h]}`));
  return true;
}

/** (2.3) What 玄微 says when it has saved you, by what you answered him. */
const SAVED_SAYS = {
  yes: '你還活著。……恨著我也好，活著就好。',
  no: '你還活著。……還好。',
  unsure: '你還活著。',
  silent: '……還活著就好。',
};

export function rechargeTick(s, report) {
  const sys = s.sys;
  if (sys.rechargeAt !== null && s.day >= sys.rechargeAt) {
    sys.subs = Math.min(sys.subsMax, sys.subs + 1);
    sys.rechargeAt = sys.subs < sys.subsMax ? s.day + rechargeDays(sys.lv) : null;
    report?.toasts.push(sysSay(s, '叮——替死凝聚完成。', (h) => (h === 'no' ? '叮——替死凝好了。下回，別嚇我。' : '叮——替死凝好了。')));
  }
}

const hasFrag = (s, id) => (s.sys.frags || []).includes(id);

/** 推演 hints, checked in order; the first that applies is given. */
export const DEDUCE = [
  // 天機感應 (五級): where a page of the system's memory still lies
  {
    id: 'frag_well',
    cond: (s) => s.sys.lv >= 5 && !hasFrag(s, 'frag_well'),
    text: '清虛觀後的古井底下，有一頁殘頁在發燙。夜裡月光照進井裡時，看得見。',
    effects: [],
  },
  {
    id: 'frag_ruins',
    cond: (s) => s.sys.lv >= 5 && !hasFrag(s, 'frag_ruins'),
    text: '古戰場上，一塊倒塌的石碑底下，壓著一頁殘頁。',
    effects: [['discover', 'ancient_ruins']],
  },
  {
    id: 'frag_river',
    cond: (s) => s.sys.lv >= 5 && !hasFrag(s, 'frag_river'),
    text: '大江中的江心洲上，那個釣魚的老翁，替你收著一樣東西。',
    effects: [],
  },
  {
    id: 'frag_sand',
    cond: (s) => s.sys.lv >= 5 && !hasFrag(s, 'frag_sand') && !!s.flags.ximo_crossed,
    text: '西漠的沙海深處，埋著一座城。城中央的高台底下，有一頁殘頁在等你——等了很久了。',
    effects: [['discover', 'lost_city']],
  },
  {
    id: 'frag_snow',
    cond: (s) => s.sys.lv >= 5 && !hasFrag(s, 'frag_snow') && !!s.flags.beiyuan_crossed,
    text: '北原的斷雲崖上，立著一根斷了的天柱。柱頂的門檻底下，凍著一頁殘頁——只有會飛的，才上得去。',
    effects: [['discover', 'buzhou']],
  },
  {
    id: 'frag_star',
    cond: (s) => s.sys.lv >= 5 && !hasFrag(s, 'frag_star') && !!s.flags.zhongzhou_crossed,
    text: '臨江城北，一座光禿禿的荒山頂上，有一座塌了一半的石台。石台的縫裡夾著一頁殘頁——夜裡，星光照得進去的時候，才看得見。台邊蹲著的那隻石獸，守了它三千年。',
    effects: [['discover', 'guanxing']],
  },
  // (2.3) the last of them: in his hand, on the reef further in at 歸墟 (content/events/xu.js xu_reef)
  {
    id: NINTH,
    cond: (s) => s.sys.lv >= 5 && !hasFrag(s, NINTH) && !!s.flags.wuhai_crossed,
    text: '海的盡頭，歸墟邊上，更裡面還有一塊礁石。礁石上坐著一個人，手裡攥著一頁殘頁。那塊礁石，走不過去，也飛不過去——停得下來的，只有一條船。',
    effects: [],
  },
  {
    id: 'kun',
    cond: (s) => !!s.flags.beiyuan_crossed && !s.flags.kun_seen && !s.nodes.beiming?.known,
    text: '北原西邊，有一片凍到底的水。水底下，有一個很大很大的東西，在睡覺。',
    effects: [['discover', 'beiming']],
  },
  {
    id: 'lingmai',
    cond: (s) => !!s.flags.beiyuan_crossed && !s.nodes.lingmai_rift?.known,
    text: '北原東北，冰裂開的地方，地底的靈脈露了出來。將要結丹的人，該去那裡看一看。',
    effects: [['discover', 'lingmai_rift']],
  },
  {
    id: 'valley',
    cond: (s) => !s.nodes.lingxi_valley.known,
    text: '西北三日路程，有一處靈氣匯聚之地，被一道陰冷的氣息盤踞。',
    effects: [['discover', 'lingxi_valley']],
  },
  {
    id: 'cave',
    cond: (s) => !s.flags.cave_found && !s.flags.cave_hint,
    text: '青石山腹中空，有前人遺澤，入口在一株雷擊過的老桃樹附近。',
    effects: [['flag', 'cave_hint']],
  },
  {
    id: 'fox',
    cond: (s) => !s.nodes.fox_shrine.known && s.day > 60,
    text: '鎮東荒廟，夜夜有燈。燈下之物，非人。',
    effects: [['discover', 'fox_shrine']],
  },
  {
    id: 'ruins',
    cond: (s) => !s.nodes.ancient_ruins.known && s.day > 300,
    text: '黑風林以北，殺氣與寶光交纏。三年之內，必有異動。',
    effects: [['discover', 'ancient_ruins']],
  },
  {
    id: 'realm',
    cond: (s) => s.day >= 540 && s.day < 720 && !s.flags.realm_entered,
    text: '明年開春，古戰場上，有門將開。門開一月，入者眾，出者寡。',
    effects: [['flag', 'realm_foreseen']],
  },
  {
    id: 'sect',
    cond: (s) => !s.nodes.qingyun_sect.known,
    text: '坊市以東三日，雲中有峰，峰上有宗。',
    effects: [['discover', 'qingyun_sect']],
  },
  {
    id: 'songhe',
    cond: (s) => s.npcs.song_he.alive && s.npcs.song_he.met && s.day > 900 && !s.flags.songhe_saved,
    text: '清虛觀的老道士，命火將熄。凡藥無用，唯壽元果可續。',
    effects: [['flag', 'songhe_foreseen']],
  },
  {
    id: 'west',
    cond: (s) => !s.nodes.west_pass.known && s.player.realm >= 2,
    text: '古戰場以西，兩山之間有一道口子，風從那裡灌進來，帶著沙。風那頭，是另一片天地。',
    effects: [['discover', 'west_pass']],
  },
  {
    id: 'ferry',
    cond: (s) => !s.nodes.crane_ferry.known && s.player.realm >= 1 && s.player.stage >= 6,
    text: '坊市往東南五日，大江橫流，江上有鶴。過了江，天地更大。',
    effects: [['discover', 'crane_ferry']],
  },
];

export const DEDUCE_FALLBACK = [
  '天機混沌，無可奉告。',
  '推演結果：宿主今日宜閉關，忌與人爭執。……本系統不負責解釋。',
  '天機遮蔽。系統只看見一片雲霧，和雲霧後面很遠很遠的地方。',
];

/** (2.3) The same, once it remembers all of it and says them as 玄微 (world/system.js sysSay). */
export const DEDUCE_FALLBACK_HIS = [
  '天機混沌。……我也看不清了。',
  '今天什麼也推不出來。你歇一歇吧。',
  '雲霧很厚。雲霧後面，很遠很遠的地方……還是看不清。',
];

// ── (2.3) the last page, and the one thing it has wanted to ask (docs/2.3歸墟做法.md 四.3–4) ──

/** All nine pages found (in this life, or carried over from lives before). */
export function fragsAll(s) {
  return new Set((s.sys?.frags || []).filter((f) => FRAGMENTS[f])).size >= FRAGMENT_TOTAL;
}

/**
 * It can remember all of it: bound, awake (五級: it knows its name), past what 七級 brought back (the boat, the sea —
 * so the percentages never go backwards), and the nine pages found. Not yet asked, this life.
 */
export const wholeDue = (s) => !!s.sys?.bound && !!s.flags?.sys_awakened && !!s.flags?.sys_seven_seen && fragsAll(s) && s.sys.whole == null;

/** The answers to 「你恨我嗎？」: 恨、不恨、不知道、不說話. */
export const HATE = ['yes', 'no', 'unsure', 'silent'];

/** What you answered him, this life (null: he has not asked). */
export const hateOf = (s) => s.sys?.hate || null;

/** What you answered him last, in a life before this one (null: he never asked). */
export const pastHate = (s) => [...(s.meta?.hates || [])].reverse().find(Boolean) || null;

/** You answered him: all of it remembered, and the way it talks to you from now on (no numbers change). */
export function answerHim(s, ans) {
  s.sys.whole = s.day;
  s.sys.hate = HATE.includes(ans) ? ans : 'silent';
  unschedule(s, 'sys_whole');
}

/**
 * Its words: as the system has always said them; or, once it remembers all of it and has asked you, as 玄微 says them
 * (his: a string, an answer-keyed object, or (answer) => string).
 */
export function sysSay(s, plain, his) {
  const h = hateOf(s);
  if (!h || his == null) return plain;
  if (typeof his === 'function') return his(h);
  if (typeof his === 'string') return his;
  return his[h] ?? plain;
}

export function nodeName(id) {
  return NODES[id]?.name || id;
}
