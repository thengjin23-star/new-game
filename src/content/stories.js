// 故事 (0.25): every thread you are part of, and how far each has come — the main line, the people of
// 東荒 and their years, the stories of each land. A thread shows once you are in it; its steps show as
// you reach them (never ahead: what is to come is told only as the next thing you might do).
// Each: { id, group, title, start(s), steps: [[label, done(s)]], end(s) → a closing line or null,
// next(s) → what you might do now, or null }.

import { WINDOWS } from '../world/arcs.js';
import { ago, cnNum, dateOf, fmtDate, yearWords } from '../core/calendar.js';
import { lineOf, openLine, pageEnd } from '../world/page.js';
import { rivalOf, RIVAL_WINS } from '../world/rival.js';
import { duel2Due, duel3Due } from '../world/duel.js';
import { seaNightDate } from '../world/night.js';
import { CLUE_NAME, cluesOf, hasClue, sawSwallow, ferryTold } from '../world/ferryman.js';
import { xuDown, xuKnows, climbedReef } from '../world/xu.js';
import { tqOf, tqDay, skyTouched, knocks, gateListens, cnWhole } from '../world/tianqing.js';
import { nameNow, stillThere, whoNow } from '../world/heirs.js';
import { foxShuns, huOver, huState } from '../world/foxnight.js';
import { dayanOf, endWay } from '../world/dayan.js';
import { castOf, pactDays } from '../world/copies.js';
import { CRAFTS, FULL, STALLS, YEAR_SEASONS, seasonsAt, seasonsIn } from '../world/fan.js';
import { FROM_REALM, SPOTS, WAYS, daoOf, leftToSee, wuOf } from '../world/dao.js';
import { LIVES, dyingNow, goneAs } from '../world/lives.js';
import { NODES } from '../world/map.js';
import { LOTUS, MOST, PILL, bloomAt, hsdEaten, maiHere } from '../world/huashen.js';

const f = (k) => (s) => !!s.flags[k];
const heard = (s, piece) => (s.rumors || []).some((r) => r.text.includes(piece));
const met = (id) => (s) => !!s.npcs[id]?.met;
const dead = (s, id) => s.npcs[id] && !s.npcs[id].alive;
const kills = (s, k) => (s.vars.kills?.[k] || 0) > 0;
const frags = (s) => (s.sys?.frags || []).length;
const visited = (s, id) => !!s.nodes[id]?.visited;
/** (3.1) settled with whoever came after, and not with the one it was about (content/events/heirs.js) */
const late = (s, key) => s.vars.lives?.late?.[key] != null;
/** (3.0) this has happened to you (once at least: core/events.js) */
const seen = (id) => (s) => !!s.seen?.[id];
const STELES = ['stele_city', 'stele_ferry', 'stele_star', 'stele_break', 'stele_farewell'];
const steles = (s) => STELES.filter((id) => s.flags[`read_${id}`]).length;
const TALES = ['banxian_tale_nl', 'banxian_tale_xm', 'banxian_tale_by'];
/** (2.1) How the second of 林塵 and 葉孤寒's fights went, in a line (2.2: the third still to come, or not to be). */
const DUEL2_WORD = (s) =>
  s.vars.duel2 === 'draw' ? '第二戰，又是平手。'
    : s.vars.duel2 === 'ye' ? (s.flags.lin_ring_thrown ? '第二戰，他輸了半招。收劍的時候，他在笑。' : '第二戰，葉孤寒贏了。他收劍的時候，看了一眼天。')
      : '';
/** (1.3) where you were that night, as the story has it */
const NIGHT_WHERE = {
  qingshi: '守在青石鎮', qingxu: '守在清虛觀', fox: '守在狐仙廟', luoxia: '守在落霞坊市', ferry: '守在白鶴渡',
  peak: '在天衍城，闖玉指峰', away: '在遠處，看著天', slept: '睡過去了', secl: '在閉關，坐過去了', east: '在東荒的野地裡',
};
/** (3.1) 衛長庚, once 大衍 is over: [the last step, how it stands with him], by the way it went (world/dayan.js endWay) */
const WEI_LAST = {
  ash: ['「那是他們頭一回，沒有照著念」', '他還在鯨落，看著海。漂過去的黑，一年比一年淡。'],
  sealed: ['「我沒有算到。」', '他還在望潮城喝酒。明天會怎麼樣，他不算了。'],
  thrown: ['一本辭官的摺子', '辭官。准。'],
  lost: ['沒有一個人來問他', '他把官服換下來了。'],
  same: ['「那天我告假。」', '每天早上，皇城裡都有人替他告一次假。'],
  free: ['「我說：來了。」', '一屋子的人，一個一個地回過頭來看他。'],
};
/** (2.2) the side you took that night on the sea, as the story has it */
/** (3.2) what there is still to do for a 化神丹 */
const pillNext = (s) => {
  const has = (id, n = 1) => (s.player.items[id] || 0) >= n;
  if (has(PILL)) return '化神丹在行囊裡。吃下去就一直算數。';
  if (has('xuanlian_hua') && has('maiwang') && has('wuseshi', 3)) return '三樣都齊了。開爐，小火。';
  const left = [
    has('xuanlian_hua') ? null : bloomAt(s) != null ? `雲夢大澤，${LOTUS[bloomAt(s)].name}：玄蓮開著` : s.flags.ym_wall ? '等玄蓮開花（漁屋的牆上記著年份）' : '雲夢大澤的漁屋，問玄蓮哪一年開',
    has('maiwang') ? null : maiHere(s) ? '蠹穴：脈望' : '蠹穴：等下一枚脈望',
    has('wuseshi', 3) ? null : '補天坑：五色石',
  ].filter(Boolean);
  return `還缺：${left.join('；')}。`;
};
const SEA_TOOK = { city: '站在望潮城那一邊', court: '接過筆，替欽天監畫圈' };
/** (2.1) The lines the hand writes on your page, as you lived them — or, not there, only that one came and went. */
const LINES = ['manual', 'match', 'contest', 'secret', 'rival', 'ying'];
const LINE_SEEN = { manual: '將死的老修士', match: '慕容家的親事', contest: '大比', secret: '命簿開的秘境', rival: '命簿寫給你的宿敵', ying: '結嬰的異象' };
const LINE_HOW = { follow: '照著走了', refuse: '沒有照著走', sea: '那幾天在海上，墨沒有寫住', secl: '在閉關，坐過去了', gone: '你不在，它過去了', broken: '寫到一半，墨乾了' };
function lineStep(s, id) {
  const how = lineOf(s, id)?.how;
  return how === 'follow' || how === 'refuse' ? `${LINE_SEEN[id]}：${LINE_HOW[how]}` : `命簿上的一行：${LINE_HOW[how] || '日子還沒到'}`;
}

/** What it came to between you and 胡三娘 ((3.1) with her 雷劫 at the end of it: world/foxjie.js). */
function huEnd(s) {
  const H = huState(s);
  const f = s.flags;
  if (H?.end) {
    if (H.how === 'enemy') return '她一個人過了雷劫，往南去了。一次也沒有回頭。';
    if (H.end === 'none') return '九月初九，雷沒有找到她。';
    if (H.end === 'lost') return '她沒有過去。廟裡有一隻白狐。';
    return H.how === 'you' ? '你站在她旁邊。她過去了。' : '她過去了。白天也看得見她。';
  }
  if (H?.told && !foxShuns(s)) return null;
  return f.fox_protected ? '你護住了她。' : f.fox_betrayed ? '你把她賣了。' : f.fox_fled && !H?.back ? '她走了，狐仙廟空了。' : null;
}

/** (2.3) How your page ended (world/page.js pageEnd), as a key: wash, keep, write_self, write_su. */
const endKey = (s) => {
  const E = pageEnd(s);
  return !E ? null : E.how === 'write' ? (E.who === 'su' ? 'write_su' : 'write_self') : E.how;
};
const PAGE_END_STEP = {
  wash: '天河最後的水：你那一頁，洗掉了',
  keep: '伸出手：你那一頁，留著',
  write_self: '用那根手指，在自己那一頁寫了一行',
  write_su: '用那根手指，給蘇清瑤寫了下一頁',
};
const PAGE_END_WORD = {
  wash: '在歸墟的底，洗掉了。命簿上，你那一頁又是一片空白。',
  keep: '你把它留了下來。最後一行還是「飛升」，底下是空的。',
  write_self: '只剩一行，是你自己寫的：「一介散修。」',
  write_su: '你把它留了下來。蘇清瑤那一頁後面，多了一頁。',
};
/** (3.0) What the one behind the gate has said to you (content/events/houmen.js SAID), and whether it is all of it. */
const gateSaid = (id) => (s) => !!tqOf(s)?.said?.[id];
const GATE_SAID = ['year', 'snow', 'play', 'five', 'sleep', 'hand'];
/** (3.0) How many of those you knew you have picked up on 落星原. */
const starsRead = (s) => Object.keys(tqOf(s)?.stars || {}).length;
/** (2.3) What 玄微 says to your answer, as the thread closes. */
const XW_END = {
  yes: '你說：「恨。」他說：「那就恨著吧。恨著，路上就不是一個人了。」',
  no: '你說：「不恨。」他笑了一聲，很輕，很短。',
  unsure: '你說：「不知道。」他說：「那我們就一起，慢慢想吧。」',
  silent: '你沒有說話。他說：「走吧。路還長。」',
};

// ── (3.1) 重抄 (docs/3.1重抄做法.md) ──

/** Those of the plays before the gate that you know of, seen or heard of, the earliest first: [[which time, how it went]]. */
const plays = (s) => Object.entries(s.vars.copy?.plays || {}).filter(([, P]) => P.seen || P.way != null).map(([k, P]) => [Number(k), P]).sort((a, b) => a[0] - b[0]);
/** What you did there, if it was more than to stand and look: of the first time you did. */
const PART = {
  her: '你走上台階，問她：「你自己，想撕嗎？」',
  him: '你走上台階，問他：「吃過飯沒有？」',
  paper: '你走上台階，接過那兩半婚書。十六年前寫的，墨還是濕的',
  line: '你替他說了一句：「莫欺少年窮。」那一句，是寫好的',
  took: '你接過那紙婚書。寫名字的那一格，空了',
};
const partIn = (s) => plays(s).map(([, P]) => PART[P.how === 'up' ? P.up : P.how]).find(Boolean);
/** …and how the three years ended, [the step, the close of it]. (the last is for who was there, and had said the line) */
const PACT = {
  copied: ['三年之約：一劍，一句話', '一劍，一句話。都是寫好的。'],
  gone: ['三年之約：他沒有來', '她等到中午，把劍收了：「那我今天做什麼？」'],
  bare: ['三年之約：他帶了一把自己打的劍', '她收下了那把劍。說，比她那把好。'],
  both: ['三年之約：台上一個人也沒有', '豆花該放糖，還是該放鹽，兩個人還在爭。'],
  thanked: ['三年之約：一劍，一句話', '他贏了，回過頭來謝你。謝的那一句，也是寫好的。'],
};
const pactOf = (P) => (P?.pact ? PACT[P.pact === 'won' ? (P.pactSeen ? 'thanked' : 'copied') : P.pact] : null);
/** The yard of the seventh month: you were there, or the day has gone by as it is written. */
const yardIn = (s) => plays(s).some(([k, P]) => P.test || ((s.vars.copy.done?.test || 0) >= k && !P.gone && P.how !== 'up'));

/** What 林塵 makes of it, when it is over (content/events/copied.js LIN_AFTER), by how it went. */
const RING_END = {
  copied: '「那一劍，」他說，「我一直以為，是我的。」',
  gone: '「我那時候，」他說，「從來沒有想過，可以不去。」',
  both: '「青石鎮的豆花，」他問，「還是三文？」',
  bare: '它生氣了，三年沒有跟他說話。他好像覺得，這樣很好。',
  thrown: '那孩子給他寫信，問淬火的事。他回信說，不懂。',
};
const ringEnd = (s) => {
  const P = s.vars.copy?.plays?.[s.vars.copy.lin];
  const how = P?.pact === 'won' ? 'copied' : P?.pact || 'copied';
  return RING_END[how === 'bare' && s.flags.lin_ring_thrown ? 'thrown' : how];
};
/** Is one of them over that he has not spoken of yet? */
const linWaits = (s) => !dead(s, 'lin_chen') && plays(s).some(([k]) => k > (s.vars.copy.lin || 0) && s.day >= pactDays(k)[1]);

/** So many seasons, in words. */
const YEARS = (n) => (n === 2 ? '兩' : cnNum(n));
const stay = (n) => {
  const y = Math.floor(n / YEAR_SEASONS);
  const q = n % YEAR_SEASONS;
  return !y ? `${YEARS(q)}季` : q ? `${YEARS(y)}年零${YEARS(q)}季` : `${YEARS(y)}年`;
};
/** What is with you, once there is a way that is yours. */
const WAY_END = {
  jian: '一片葉子從你面前落下來，分成了兩片。你沒有動過。',
  dan: '一隻凍僵的蟲子在你手心裡坐了一會兒，飛走了。',
  zhen: '風吹過來，繞過你的三個腳印，往兩邊去了。',
  xing: '你看著天上什麼也沒有的地方。天黑以後，那裡亮起了頭一顆星。',
  du: '雨落到你頭上的時候，都往旁邊讓了一讓。',
  ren: '一個挑擔的人在你旁邊坐下，遞給你半個餅。他沒有讓路。',
};
/** Looked at once more: a thing of its own; the graves of those you saw off, any of them; an ordinary life. */
const againAt = (spot) => (s) => (spot === 'fan' ? wuOf(s).some((x) => x.at === 'fan') : Object.keys(s.vars.dao?.at || {}).some((k) => (spot === 'farewell' ? k.startsWith('gr_') : k === spot)));
/** Those you knew who go (world/lives.js), in their order. */
const mine = (s) => Object.keys(LIVES).filter((id) => s.npcs[id]?.met && (s.npcs[id].alive || goneAs(s, id)));
const WENT = { with: '最後那一晚，你在', bye: '你去道過別', none: '走的時候，你不在' };

export const GROUPS = ['主線', '人物', '東荒', '南嶺', '西漠', '北原', '中州', '無盡海', '天傾', '重抄', '化神'];

export const STORIES = [
  // ── 主線 ──
  {
    id: 'main', group: '主線', title: '命外之人',
    start: f('opening_done'),
    steps: [
      ['墜崖，在清虛觀醒來', f('opening_done')],
      ['引氣入體', (s) => s.player.realm >= 1],
      ['找到第一頁天機殘頁', (s) => frags(s) >= 1],
      ['系統想起了自己的名字', f('sys_awakened')],
      ['築基', (s) => s.player.realm >= 2],
      ['在白鶴渡渡江', f('chapter1_done')],
    ],
    end: (s) => (s.flags.chapter1_done ? '第一章「東荒」，完。' : null),
    next: (s) =>
      s.player.realm < 1 ? '閉關，攢夠修為，引氣入體。'
        : s.player.realm < 2 ? `修到築基。天機殘頁已找到 ${frags(s)}／9 頁，散在各地的遺跡裡。`
          : '到白鶴渡，渡江。',
  },
  // (1.0) 第二章: the first act, 「渡江」
  {
    id: 'main2', group: '主線', title: '中州',
    start: (s) => !!s.flags.zhongzhou_crossed || !!s.flags.chapter1_done,
    steps: [
      ['在鶴歸渡上岸', f('zhongzhou_crossed')],
      ['進了臨江城', (s) => visited(s, 'linjiang')],
      ['擂台上，查無此人', f('bang_beaten')],
      ['天驕榜的第一百零一名', f('bang_blank')],
      // (1.2) 第三幕「天衍城」
      ['到了天衍城，看見玉指峰', f('ty_arrived')],
      ['欽天監的抄本閣：東荒那一頁', f('ty_book_seen')],
      ['為那一夜，寫下名冊', (s) => Object.keys(s.vars.roster || {}).length > 0],
      // (1.3) 第四幕「血月」
      ['血月那一夜', f('blood_night_done')],
      ['上玉指峰，了結那根手指', f('finger_done')],
    ],
    end: (s) => (s.flags.finger_done ? '第二章「中州」，完。' : null),
    next: (s) =>
      !s.flags.zhongzhou_crossed ? '到白鶴渡，坐老船夫的船過江。'
        : !visited(s, 'linjiang') ? '鶴歸渡往東北，是臨江城。'
          : !s.flags.bang_beaten ? '榜樓前的擂台上，榜上的人誰來挑戰都得接。'
            : !s.flags.ty_arrived ? '官道關往東三天，是天衍城：關上要令牌。臨江城的城主府旁邊，也有傳送陣。'
              : !s.flags.ty_book_seen ? '天驕榜是從哪裡抄出來的？答案在欽天監的抄本閣裡。'
                : !s.flags.blood_night_done ? '見聞裡的名冊：東荒的人，誰撤，誰躲，託給誰。那一夜你在哪裡，就在哪裡。'
                  : '玉指峰頂：欽天監後面的天梯開了，衛長庚在等你。',
  },
  // (2.0) 第三章
  {
    id: 'main3', group: '主線', title: '無盡海',
    start: (s) => !!s.flags.wuhai_crossed || !!s.flags.page_first,
    steps: [
      ['順著大江，出海', f('wuhai_crossed')],
      ['望潮城：不問來歷', (s) => visited(s, 'wangchao')],
      ['命簿上，你那一頁有了第一筆', f('page_first')],
      ['海上的夜裡，天上沒有那本書', f('sea_sleep')],
      // (2.3) 第四幕「歸墟」 (content/events/xu.js)
      ['「最後一趟。」老船夫帶你下了歸墟', (s) => xuDown(s)],
      [(s) => PAGE_END_STEP[endKey(s)] || '你那一頁，了結了', (s) => !!pageEnd(s)],
      ['從歸墟的底上來', f('chapter3_done')],
    ],
    end: (s) => (s.flags.chapter3_done ? '第三章「無盡海」，完。' : null),
    next: (s) =>
      !s.flags.wuhai_crossed ? '白鶴渡、鶴歸渡的老船夫，都能載你順江而下；江上的戒嚴解了以後，臨江碼頭也有上官家的樓船。'
        : !visited(s, 'wangchao') ? '江口往東，沿著海岸走，就是望潮城。'
          : s.flags.page_first && !s.flags.sea_sleep ? '在海上過一夜。'
            : !xuDown(s) ? (ferryTold(s) ? '坐老船夫的船的時候，跟他說：「帶我下歸墟。」' : null)
              : pageEnd(s) ? '從墟底上來。'
                : s.flags.page_first ? '墟底最深的地方，你那一頁的墨，在等你。'
                  // (nothing on it yet: down too early, or on the sea ever since the night — where it cannot be written)
                  : s.flags.blood_night_done ? '你那一頁還沒有字，墟底的墨還凝不成你的樣子。在陸上待些日子，它會寫下第一筆；海上，墨寫不住。'
                    : '你那一頁還沒有字。墟底的墨，還凝不成你的樣子。',
  },
  // (2.1) 命中注定: the hand writes your page a line at a time, the old 氣運之子's life copied onto you
  {
    id: 'main4', group: '主線', title: '命中注定',
    start: (s) => (s.vars.page?.lines || []).length > 0 || !!pageEnd(s),
    steps: [
      ...LINES.map((id) => [(s) => lineStep(s, id), (s) => !!lineOf(s, id)?.how]),
      ['夜裡，一個蒼老的聲音', f('voice_met')],
      ['天驕榜的第一百零一名，有字了', f('page_ink3')],
      ['墨到六：雷劫找上門來', f('page_ink6')],
      // (2.3) settled at 歸墟's bottom
      [(s) => PAGE_END_STEP[endKey(s)] || '你那一頁，了結了', (s) => !!pageEnd(s)],
    ],
    end: (s) => PAGE_END_WORD[endKey(s)] || null,
    next: (s) => (openLine(s) ? '命簿上又寫了一行。日子到了，它會找上你——那幾天在海上的話，墨寫不住。' : null),
  },
  // (2.3) 玄微: the system's own thread — its name, what it remembers level by level, its body on the reef, all of it
  {
    id: 'xuanwei', group: '主線', title: '玄微',
    start: f('sys_awakened'),
    steps: [
      ['五級：它想起了自己的名字', f('sys_awakened')],
      ['六級：中州的四十年，七個孩子', f('sys_six_seen')],
      ['七級：一條船，一片海', f('sys_seven_seen')],
      ['歸墟邊上的礁石：他的身子', (s) => climbedReef(s)],
      ['天機殘頁，九頁齊了', (s) => frags(s) >= 9],
      ['記憶校正，百分之百：「你恨我嗎？」', (s) => s.sys?.whole != null],
    ],
    end: (s) => (s.sys?.whole != null ? XW_END[s.sys.hate] || '他想起了全部。' : null),
    next: (s) =>
      !s.flags.sys_six_seen ? '系統升到六級，他會想起更多。'
        : !s.flags.sys_seven_seen ? '系統升到七級，他會想起更多。'
          : !climbedReef(s) ? (xuDown(s) ? '從墟底坐船上來的時候，船會停在那塊礁石邊。' : '歸墟邊上，更裡面那塊礁石上，坐著一個人。')
            : frags(s) < 9 ? `天機殘頁還差 ${9 - frags(s)} 頁。` : null,
  },
  // (3.0) 第四章, as far as it goes yet: the gate, the leaning sky and those who wait under it, a hand on the sky
  {
    id: 'main5', group: '主線', title: '天門',
    start: (s) => !!(s.flags.tq_called || s.flags.tq_crossed) || knocks(s) > 0,
    steps: [
      [(s) => (s.flags.sys_awakened ? '玄微想回不周山頂，再敲一次天門' : '一項任務：到不周山頂，敲門。查不到是誰下的'), f('tq_called')],
      ['敲了天門。門裡有人說：「又來一個。」', f('bz_knocked')],
      ['繞到不周山的西邊：天是斜的', (s) => tqDay(s) != null],
      ['候門坡：等門開的人', f('hm_met')],
      ['落星原：人走了，名字就從天上掉下來', seen('ls_arrive')],
      ['天腳：伸手，摸到了天', (s) => skyTouched(s) != null],
      // (3.1) the same page again; and somebody who has heard himself
      [(s) => (plays(s)[0]?.[1].seen ? '青石鎮，又有人退婚。你看過這一段' : '青石鎮，又有人退婚。你聽過這一段'), (s) => plays(s).length > 0],
      ['街上有人問：「我剛才，是不是說過這句話？」', (s) => !!s.vars.copy?.said],
    ],
    end: () => null,
    next: (s) =>
      !knocks(s) ? '北原，不周山頂。敲門。'
        : tqDay(s) == null ? '不周山的西邊，沒有人說得清是什麼樣子。斷雲崖往西，有一條小路。'
          : !s.flags.hm_met ? '往西走，坡上有一堆火。'
            : skyTouched(s) == null ? '順著倒下的柱子往西北走。天，在那裡碰到了地。'
              : s.vars.copy?.said ? '門還沒有開。街上的人，開始聽見自己說過的話了。'
                : '門還沒有開。不急：隔些日子，去敲一回。',
  },
  // ── 人物 ──
  {
    id: 'lin', group: '人物', title: '林塵',
    start: (s) => met('lin_chen')(s) || heard(s, '被沈家當眾退婚'),
    steps: [
      ['被沈家當眾退婚', (s) => !!s.flags.lin_breakup_seen || heard(s, '被沈家當眾退婚')],
      ['族比上被打下擂台', (s) => !!s.flags.lin_test_seen || heard(s, '一掌打下擂台')],
      ['測出雷靈根，入青雲宗', (s) => heard(s, '雷靈根')],
      ['三年之約', (s) => !!s.flags.pact_seen || heard(s, '三年之約')],
      ['去了中州', (s) => heard(s, '林塵離開東荒')],
      // (1.1) over the river
      ['上官家的客卿', f('lin_zz_met')],
      ['「別喝謝家的東西」', f('lin_warned')],
      ['天劍宗山門外的生死約戰', f('duel_done')],
      // (2.1) the black ring on his hand; the second of their three fights
      ['那枚黑戒指', (s) => !!(s.flags.lin_ring_asked || s.flags.lin_ring_thrown)],
      ['戒指扔進了大江', f('lin_ring_thrown')],
      ['劍池邊的第二戰', f('duel2_done')],
      // (2.2) the third, by the river at 鶴歸渡
      ['鶴歸渡江邊的第三戰', f('duel3_done')],
    ],
    end: (s) =>
      s.flags.lin_dead ? '他死在天劍宗山門外的台上。'
        : s.vars.duel3 ? (s.flags.lin_ring_thrown || s.flags.duel3_hand ? '第三戰，平手。他說，那一場是他們自己打的。' : s.vars.duel3 === 'lin' ? '第三戰，他贏了。他沒有笑，看著葉孤寒的手腕看了很久。' : '三戰，打完了。')
          : duel3Due(s) ? null
        : s.vars.duel2 ? DUEL2_WORD(s).trim()
            : duel2Due(s) ? null
              : s.vars.duel === 'draw' ? '第一戰，平。他說，下一回在劍池邊上打。'
                : s.vars.duel === 'ye' ? '第一戰，他輸了。葉孤寒沒有殺他。'
                  : null,
    next: (s) =>
      !s.flags.lin_zz ? null
        : !s.flags.zhongzhou_crossed ? '他在中州，上官家請他當了客卿。'
          : !s.flags.lin_zz_met ? '上官商棧後頭的空地上，常有人在練劍。'
            : !s.flags.duel_done ? (s.flags.duel_notice && !s.flags.lin_warned ? '九月十五，謝家牽頭的那一場。他不知道那杯茶裡有什麼。' : null)
              : s.flags.duel3_done ? null
              : s.flags.duel2_done ? (duel3Due(s) ? `${DUEL2_WORD(s)}三戰，還剩一戰：天元三千零四十年九月十五，鶴歸渡的江邊。` : null)
              : s.flags.duel2_notice ? '九月十五，天劍宗的劍池邊，他和葉孤寒還有一戰。'
                : s.vars.duel === 'draw' ? '第一戰，平。他說，下一回在劍池邊上打。'
                  : '第一戰，他輸了。葉孤寒沒有殺他。他們還會再打。',
  },
  {
    id: 'shen', group: '人物', title: '沈清歌',
    start: (s) => met('shen_qingge')(s),
    steps: [
      ['撕了婚書', (s) => !!s.flags.lin_breakup_seen || heard(s, '被沈家當眾退婚')],
      ['三年之約，敗了', (s) => !!s.flags.pact_seen || heard(s, '三年之約')],
      ['老槐樹下，說起那一天', f('shen_talked')],
      ['「我不做誰的墊腳石」', f('shen_own_path')],
      ['自己築了基', f('shen_zhuji')],
      // (1.1) 沈家 eaten by 謝家; a letter for 林塵
      ['沈家敗落', f('shen_fall')],
      ['託你帶過江的信', f('shen_letter_offered')],
      ['信送到了', f('shen_letter_given')],
      // (3.1) up the mountain with a carrying pole, and at last one of its elders (world/onward.js)
      ['一個人，一根扁擔，上了青雲山', f('shen_gone_up')],
      ['青雲宗，外門長老', f('shen_elder_met')],
    ],
    end: (s) =>
      s.flags.shen_elder_met ? '沒有天象，也沒有人算到。那天下小雨，飯堂蒸的是蘿蔔。' :
      s.flags.shen_letter_given && s.flags.lin_warned ? '那封信，沒有遲。'
        : s.flags.shen_letter_late ? '那封信，遲了三年。'
          : s.flags.shen_zhuji && !s.flags.shen_fall ? '她自己寫了自己的那一頁。'
            : s.flags.shen_talked && !s.flags.shen_own_path && !s.flags.shen_fall ? '她走了，沒有回頭。' : null,
    next: (s) =>
      s.flags.shen_fall && !s.flags.shen_letter_offered && !s.flags.duel_done ? '沈家敗落了。她有話，要託人帶過江。'
        : s.player.items.shen_letter > 0 ? '把信交給中州上官商棧的林塵。'
          : !s.flags.shen_talked && s.day >= WINDOWS.pact[1] && !s.flags.lin_ruined ? '三年之約以後，她夜裡常到青石鎮的老槐樹下坐一坐。' : null,
  },
  {
    id: 'songhe', group: '人物', title: '松鶴道人',
    start: met('song_he'),
    steps: [
      ['傳你《長春功》', f('opening_done')],
      [(s) => `說起${ago(s, 60)}年前的那一次築基`, f('songhe_story')],
      ['壽元將盡', (s) => !!(s.flags.songhe_dying || s.flags.songhe_saved || s.flags.songhe_dead)],
      ['吃了壽元果', f('songhe_saved')],
      ['再衝一次築基', (s) => !!(s.flags.songhe_zhuji || (s.flags.songhe_saved && s.flags.songhe_dead))],
    ],
    end: (s) => (s.flags.songhe_zhuji ? '六十年後，他終於築基了。' : s.flags.songhe_dead ? '他坐化了。觀裡的老松，落光了針葉。' : null),
    next: (s) =>
      s.flags.songhe_dying && !s.flags.songhe_saved ? '他的壽元快盡了。聽說世上有一種壽元果。'
        : !s.flags.songhe_story ? '常回清虛觀看看他。他年輕時的事，要交情深了才肯說。' : null,
  },
  {
    id: 'su', group: '人物', title: '蘇清瑤',
    start: met('su_qingyao'),
    steps: [
      ['坊市裡的白衣女修', met('su_qingyao')],
      ['古戰場的秘境', (s) => !!s.flags.su_ruins_met || heard(s, '帶出了一卷古經')],
      ['「血月」', f('blood_moon_warned')],
      ['臨別的茶', f('su_farewell')],
      // (1.0) and on, in 中州
      ['臨江城的榜樓', f('su_zz_met')],
      ['茶樓二樓：她在查那一夜是誰下的筆', f('su_zz_ally')],
      ['「然後，東荒就沒有了」', f('su_told_night')],
      // (1.2) she found it
      ['一塊腰牌：「我查到了」', f('su_token')],
      ['抄本閣：她那一行的兩段字跡', f('su_archive')],
      // (2.1) after the night
      ['「我沒有下一頁了」', f('su_nopage_seen')],
      // (2.3) at 歸墟's bottom, with the finger (content/events/xu.js xd_end)
      ['下一頁，是你寫的', f('su_next_page')],
      // (3.1) the teahouse is hers (world/onward.js; content/events/onward.js)
      ['茶樓的老闆娘', f('su_home')],
      ['她把她自己的那一段也說了', f('su_told_all')],
      ['「今天，我說一段」', f('su_your_tale')],
    ],
    end: (s) =>
      dead(s, 'su_qingyao') ? '她沒有活過這一世。'
        : s.flags.su_your_tale ? '「後來呢？」「不知道。」「那就對了。」'
        : s.flags.su_home ? null
        : s.flags.su_next_page ? '她那一頁後面，多了一頁。字跡不是那隻手的。'
          : s.flags.su_at_sea ? '她跟你出了海。望潮城的碼頭上，多了一個看海的女子。'
            : s.flags.su_free ? '她沒有下一頁了。她說，她從來沒有這麼想睡覺過。'
              : null,
    next: (s) =>
      !s.flags.su_left ? null
        : !s.flags.zhongzhou_crossed ? '她去了中州。'
          : !s.flags.su_zz_met ? '她在中州。臨江城的榜樓下，也許找得到她。'
            : s.flags.su_token && !s.flags.su_archive ? '天衍城，欽天監，星官署。'
              : s.flags.su_home ? (s.flags.su_told_all ? '她把醒木推了過來。輪到你說一段。' : '落霞坊市的茶樓，如今是她的。去聽一段。')
              : s.flags.su_archive ? '那一夜，她在觀星台上。' : null,
  },
  // (1.2) 欽天監's 監正
  {
    id: 'wei', group: '人物', title: '衛長庚',
    start: met('wei_changgeng'),
    steps: [
      ['欽天監監正', met('wei_changgeng')],
      ['「撕掉一頁，救一本書」', f('wei_met')],
      ['「找到了，告訴我」', f('wei_hand')],
      // (2.2) after the finger (world/finger.js; content/events/finger.js)
      ['鯨落：「墨最後，都流到這裡。」', f('wei_jl_met')],
      ['望潮城的酒肆：一介散修', f('wei_wc_met')],
      ['「把它扔下去。」', f('wei_taken_talk')],
      // (2.3) and it was (content/events/xu.js xd_end)
      ['那根手指，扔進了歸墟', f('finger_thrown')],
      // (3.1) 大衍 came to its end (content/events/dayan.js)
      [(s) => WEI_LAST[endWay(s)]?.[0], (s) => !!dayanOf(s)?.wei],
    ],
    end: (s) =>
      dayanOf(s)?.wei ? WEI_LAST[endWay(s)][1] : s.flags.finger_thrown ? '那根手指，你扔進了歸墟。聽說他常常一個人笑。'
        : s.flags.wei_jl_met ? '他在鯨落，看著墨往東漂。只有歸墟洗得掉。'
          : s.flags.wei_wc_met ? '兩百年來，他第一回不知道明天會怎麼樣。'
            : s.flags.wei_taken_talk ? '他說：別想太久。它在你身上，你那一頁就寫得快。'
              : s.flags.finger_court ? '官復原職。' : null,
    next: (s) => {
      if (!s.flags.blood_night_done) return '那一夜，他在玉指峰頂下筆。';
      if (!s.flags.finger_done) return '玉指峰頂，他在等你。';
      const w = s.vars.finger?.wei;
      if (s.flags.finger_destroyed) return w === 'jingluo' ? '有人在東邊的海上見過他：站在一條鯨魚的骨頭上，看著海。' : '他留在玉指峰頂，看著風把那捧灰吹乾淨。';
      if (s.flags.finger_sealed) return w === 'wangchao' ? '聽說他去了海邊的望潮城，在酒肆裡喝酒。' : '他把監正的印放在池邊，一個人下了山。';
      const E = dayanOf(s);
      if (E && !E.wei) return '大衍的事，他應該聽說了。';
      if (endWay(s) === 'same') return '太極殿案上那兩個字，一直沒有乾。沒有乾的墨，大江的水就洗得掉。';
      if (s.flags.finger_thrown) return null;
      if (s.flags.finger_taken) return s.flags.wei_taken_talk ? '無盡海往東，歸墟。把它扔下去。' : '他不再上峰了。聽說，他在找你。';
      return null;
    },
  },
  {
    id: 'hu', group: '人物', title: '胡三娘',
    start: met('hu_sanniang'),
    steps: [
      [(s) => `${ago(s, 300)}年前的獵戶`, f('hu_story_hunter')],
      ['天上的縫', f('hu_story_crack')],
      ['偷雞的祖師', f('hu_story_founder')],
      ['青雲宗的人來獵狐', (s) => !!(s.flags.fox_protected || s.flags.fox_betrayed || s.flags.fox_fled)],
      // (3.1) 「再修行一百年，渡雷劫。」
      ['九月初九：她的雷劫', huOver],
    ],
    end: huEnd,
    next: (s) => {
      if (huState(s)?.told && !huOver(s) && !foxShuns(s)) return '九月初九，入夜，狐仙廟前。定雷丹、雷擊木，有就帶去。';
      if (huOver(s) && huState(s).end !== 'lost') return null;
      if (huOver(s)) return huState(s).fed ? '白狐夜裡守在廟裡。牠先看你的手，再看你的臉。' : '廟裡夜裡有一隻白狐。牠不認得你。';
      return ['hu_story_hunter', 'hu_story_crack', 'hu_story_founder'].some((k) => !s.flags[k]) ? `她講的${ago(s, 300)}年前的事，每回不一樣。` : null;
    },
  },
  {
    id: 'wanger', group: '人物', title: '王二',
    start: met('wang_er'),
    steps: [
      ['成親', f('wanger_married')],
      ['當爹', (s) => heard(s, '取名王小石')],
      ['兒子也成親了', (s) => heard(s, '王二的背')],
      // (1.0) a letter across the river
      ['過江的信：豆花管夠', f('wanger_letter1')],
      ['老了', (s) => !!s.flags.wanger_dying || dead(s, 'wang_er')],
      // (2.2) the letter that found you; his grandson, and your word
      ['阿土的信', f('wanger_letter2')],
      ['「我答應你。」', f('promise_atu')],
      ['阿土出海來找你', f('atu_met')],
    ],
    end: (s) =>
      s.flags.atu_disciple ? '他過完了他的一生。他的孫子叫你師父。'
        : s.flags.atu_met ? '他過完了他的一生。他的孫子問你：修仙，是為了什麼？'
          : s.vars.atu?.landed != null && !s.vars.atu.left ? null
            : dead(s, 'wang_er') ? '他過完了他的一生。' : null,
    next: (s) =>
      s.flags.wanger_dying && !dead(s, 'wang_er') ? '他病了。回青石鎮去看看他。'
        : s.vars.atu?.landed != null && !s.vars.atu.met && !s.vars.atu.left ? '阿土在望潮城的碼頭上等你。到海上去。'
          : null,
  },
  {
    id: 'sun', group: '人物', title: '孫掌櫃',
    start: f('sun_revealed'),
    steps: [
      ['他也是修士', f('sun_revealed')],
      [(s) => `${ago(s, 30)}年前的那一爐丹`, f('sun_past')],
      ['鏡湖邊的墳', f('ge_letter_found')],
      ['師父的字條', f('sun_master_done')],
      ['出關', f('sun_out')],
      // (1.1) his master's sister writes from 百草谷
      ['師門的信', f('sun_to_baicao')],
    ],
    end: (s) => {
      const gone = dead(s, 'sun_zg');
      if (s.flags.sun_to_baicao) return `三十年後，他又往前走了一步。${gone ? '他說再過幾年，要自己關了回春堂，去中州的百草谷。他沒有去成。鎮上年年都有人生病。' : '再過幾年，他要自己關了回春堂，去中州的百草谷。'}`;
      if (s.flags.chun_invite) return '師門的信到的時候，他已經不在了。回信上寫著：回春堂不關門。';
      return gone && s.flags.sun_master_done && !(s.player.items.ge_invite > 0) ? '「丹不成，非你之過。」他等這七個字，等了一輩子。' : null;
    },
    next: (s) => {
      const gone = dead(s, 'sun_zg');
      const now = nameNow(s, 'sun_zg');
      if (gone && !whoNow(s, 'sun_zg')) return null;
      return !s.flags.sun_past ? (gone ? `他還有一件事，沒有跟你說。問問回春堂的${now}。` : '他好像還有話沒說。（交情再深一點）')
        : !s.flags.ge_letter_found ? '到鏡湖邊的柳樹底下，替他給葛老上一炷香。'
          : !s.flags.sun_master_done ? (gone ? `葛老的字條，還在你身上。把它帶回回春堂，交給${now}。` : '把葛老的字條交給孫掌櫃。')
            : !s.flags.sun_out && !gone ? '他在閉關。過幾個月再看。'
              : s.player.items.ge_invite > 0 ? (gone ? `葛雲蘅的信，還在你身上。他不在了，把信交給${now}。` : '把葛雲蘅的信交給他。') : '他的師父葛老，是從中州來的。《葛氏丹經》，也許有人認得。';
    },
  },
  {
    id: 'banxian', group: '人物', title: '錢半仙',
    start: met('qian_banxian'),
    steps: [
      ['看穿了白衣女修', f('banxian_secret')],
      ['〈南嶺除蠱〉', f('banxian_tale_nl')],
      ['〈沉沙古城〉', f('banxian_tale_xm')],
      ['〈寒鐵礦〉', f('banxian_tale_by')],
      ['他看見的那道劍光', f('banxian_past')],
      // (2.2) he goes at eighty; the book he kept for you
      ['最後一本書', f('banxian_book')],
    ],
    end: (s) =>
      s.flags.banxian_book ? '八十歲，走了。那一眼的另一半：一條船跟著天河掉了下來，船頭站著一個撐竿的。'
        : s.flags.banxian_gone ? null
          : s.flags.banxian_past ? '他說了五十年，第一次有人信。' : null,
    next: (s) =>
      s.flags.banxian_gone ? (s.flags.banxian_book ? null : '茶樓的夥計替他收著一本書，說是給一個人的。')
        : TALES.filter((k) => s.flags[k]).length >= 2 ? '問問他：那段「劍仙斷天河」，是聽誰說的。'
        : '散場後，給他講講你在南嶺、西漠、北原的見聞。',
  },
  // (2.1) the 天驕 the 命簿 wrote for you
  {
    id: 'sudi', group: '人物', title: '宿敵',
    start: (s) => (rivalOf(s)?.met || 0) > 0,
    steps: [
      [(s) => `${rivalOf(s).name}找上門來：命簿替你寫出來的天驕`, (s) => (rivalOf(s)?.met || 0) > 0],
      ['他的手裡，是你沒有收下的《潮生訣》', (s) => !!rivalOf(s)?.manual],
      ['贏了他一回', (s) => (rivalOf(s)?.won || 0) >= 1],
      ['他那一行，寫完了', (s) => !!rivalOf(s)?.done],
    ],
    end: (s) => {
      const R = rivalOf(s);
      if (!R?.done) return null;
      return R.won >= RIVAL_WINS ? '他收了劍：「命簿上，沒寫這一筆。」他不會再來了。' : `他來了${R.met}回。他那一行，寫完了。`;
    },
    next: () => '他還會再來。每一回，都剛好比你強一點。',
  },
  // ── 東荒 ──
  {
    id: 'chen', group: '東荒', title: '陳家的信',
    start: f('chen_met'),
    steps: [
      ['小石在門口望著北邊', f('chen_met')],
      ['寒鐵堡：問霍堡主', f('huo_chen')],
      ['雪嶺口下山的路邊', f('frozen_found')],
      ['把信送回陳家', f('chen_letter')],
    ],
    end: (s) => (s.flags.chen_letter ? '信送到了。' : null),
    next: (s) => (!s.flags.huo_chen ? '翻過雁回嶺，到北原的寒鐵堡問問。' : !s.flags.frozen_found ? '雪嶺口到寒鐵堡的路邊，留意。' : !s.flags.chen_letter ? '把信帶回鎮南田野的陳家。' : null),
  },
  {
    id: 'hermit', group: '東荒', title: '荒草裡的老散修',
    start: f('hermit_met'),
    steps: [
      ['三回築基', f('hermit_met')],
      ['聽他說完', f('hermit_told')],
      ['把外面的天下說給他聽', f('hermit_world')],
    ],
    end: (s) => (s.flags.hermit_world ? '他說，夠了。' : null),
    next: (s) => (!s.flags.hermit_told ? '再去聽他說說。' : !s.flags.hermit_world ? '築基以後，走遍南嶺、西漠、北原，回來說給他聽。' : null),
  },
  {
    id: 'home', group: '東荒', title: '山腹洞府',
    start: f('cave_found'),
    steps: [
      ['找到前人坐化的洞府', f('cave_found')],
      ['收拾成自己的', f('home_claimed')],
    ],
    end: (s) => (s.flags.home_claimed ? '這裡是你的洞府了。' : null),
    next: (s) => (!s.flags.home_claimed ? '走到石縫前查看，收拾一下。' : null),
  },
  {
    id: 'sect', group: '東荒', title: '青雲宗',
    start: (s) => !!(s.flags.sect_member || s.flags.recruit_declined),
    steps: [
      ['入門', f('sect_member')],
      ['宗門大比奪魁', f('tourney_champion')],
    ],
    end: (s) => (s.flags.recruit_declined && !s.flags.sect_member ? '你選了繼續做散修。' : null),
    next: () => null,
  },
  // ── 南嶺 ──
  {
    id: 'nl_well', group: '南嶺', title: '寨井發苦',
    start: (s) => !!(s.flags.well_seen || s.flags.gu_task),
    steps: [
      ['井裡的死蟲', (s) => !!(s.flags.well_seen || s.flags.gu_task)],
      ['阿蘿說：是蠱', f('luo_told')],
      ['萬蠱谷：除蠱母', (s) => kills(s, 'gu_mother')],
      ['燒了蠱巢', f('gu_nest_burned')],
      ['回寨子', f('gu_cleared')],
    ],
    end: (s) => (s.flags.gu_cleared ? '寨井的水，又甜了。' : null),
    next: (s) => (!s.flags.luo_told ? `問百藥鋪的${nameNow(s, 'a_luo')}，井裡的蟲是什麼。` : !kills(s, 'gu_mother') ? '萬蠱谷深處，除了蠱母。' : !s.flags.gu_nest_burned ? '到谷底的蠱巢前，一把火燒乾淨。' : !s.flags.gu_cleared ? `回青竹寨，告訴${nameNow(s, 'yan_bo')}。` : null),
  },
  {
    id: 'nl_shui', group: '南嶺', title: '阿水',
    start: f('a_shui_lost'),
    steps: [
      ['困在瘴林的白絲洞', f('a_shui_lost')],
      ['找到了', (s) => !!(s.flags.a_shui_found || s.flags.a_shui_bones)],
      ['帶回寨子', (s) => !!(s.flags.a_shui_saved || s.flags.a_shui_home)],
    ],
    end: (s) => (s.flags.a_shui_saved ? '阿水回家了。' : s.flags.a_shui_home ? '阿水回家了。那座墳，不再是空的了。' : null),
    next: (s) => {
      const who = nameNow(s, 'a_shan');
      if (s.flags.a_shui_found) return `回寨子見${who}。`;
      if (s.flags.a_shui_bones) return `林子邊上有一座空了很多年的墳。把他交給青竹寨的${who}。`;
      return stillThere(s, 'a_shan') ? '瘴林南邊的白絲洞。記得帶避瘴丹。' : '瘴林南邊的白絲洞。這麼多年，沒有人進去過。記得帶避瘴丹。';
    },
  },
  {
    id: 'nl_falls', group: '南嶺', title: '瀑布後面',
    start: f('falls_hint'),
    steps: [
      ['瀑布後面有光', f('falls_hint')],
      ['水簾洞', f('falls_cave_found')],
      ['讀完石壁', f('houtu_read')],
    ],
    end: (s) => (s.flags.houtu_read ? '你學會了《厚土訣》。' : null),
    next: (s) => (!s.flags.falls_cave_found ? '到碧潭的瀑布前看看。' : !s.flags.houtu_read ? '水簾洞的石壁上刻滿了字。' : null),
  },
  {
    id: 'nl_han', group: '南嶺', title: '韓三的包袱',
    start: (s) => !!(s.player.items.han_pack || s.flags.han_pack_returned),
    steps: [['把包袱還給韓三', f('han_pack_returned')]],
    end: (s) => (s.flags.han_pack_returned ? '包袱物歸原主。' : null),
    next: (s) => (s.flags.han_pack_returned ? null : stillThere(s, 'han_san') ? '韓三在嶺口的草棚裡。' : `他不在了。嶺口的草棚裡，現在是${nameNow(s, 'han_san')}。`),
  },
  // ── 西漠 ──
  {
    id: 'xm_kang', group: '西漠', title: '康家駝隊',
    start: f('kang_asked'),
    steps: [
      ['康駝頭的煩心事', f('kang_asked')],
      ['禿鷲寨', f('vulture_done')],
      ['回月泉', f('kang_paid')],
    ],
    end: (s) => (s.flags.kang_paid ? '駝隊又上路了。' : null),
    next: (s) => (!s.flags.vulture_done ? '黑戈壁北邊的禿鷲寨。' : !s.flags.kang_paid ? `回月泉告訴${nameNow(s, 'kang_tuotou')}。` : null),
  },
  {
    id: 'xm_temple', group: '西漠', title: '沙陀寺',
    start: f('shatuo_task'),
    steps: [
      ['了空的師父', f('shatuo_task')],
      ['夜裡的大殿：枯禪', (s) => kills(s, 'kuchan')],
      ['僧人們安息了', f('shatuo_rest')],
      ['告訴了空', f('liaokong_told')],
      ['藏經窟', f('dari_read')],
    ],
    end: (s) => (s.flags.liaokong_told && s.flags.dari_read ? '沙陀寺安靜了。' : null),
    next: (s) => (!kills(s, 'kuchan') ? '沙陀寺的大殿，夜裡去。陰屍怕火、怕符。' : !s.flags.shatuo_rest ? '回大殿再看一眼。' : !s.flags.liaokong_told ? stillThere(s, 'liao_kong') ? '回月泉，老胡楊底下的了空。' : `回月泉。他不在了，現在是${nameNow(s, 'liao_kong')}替他等著。` : !s.flags.dari_read && s.flags.shatuo_key ? '千佛窟最裡頭的藏經窟。' : null),
  },
  {
    id: 'xm_city', group: '西漠', title: '接天城',
    start: (s) => visited(s, 'lost_city'),
    steps: [
      [(s) => `讀碑（${steles(s)}／5）`, (s) => steles(s) >= 5],
      ['星門開了', f('palace_open')],
      ['地宮', f('palace_seen')],
    ],
    end: (s) => (s.flags.palace_seen ? '你在地宮的星圖底下站過了。' : null),
    next: (s) => (steles(s) < 5 ? '古城裡還有沒讀過的石碑。' : !s.flags.palace_open ? '觀星台背後的星門，守門的石翁仲很強。' : !s.flags.palace_seen ? '走下星門的台階。' : null),
  },
  {
    id: 'xm_beacon', group: '西漠', title: '落日關的老秦',
    start: f('laoqin_promise'),
    steps: [['西風口的烽燧亮了', f('west_beacon_lit')]],
    end: (s) => {
      if (!s.flags.west_beacon_lit) return null;
      if (!dead(s, 'lao_qin') || (s.flags.laoqin_beacon && !late(s, 'laoqin_beacon'))) return '四十年後，東邊的烽燧亮了。';
      return s.flags.laoqin_beacon ? '他沒有看見。可是東邊的烽燧，亮了。' : null;
    },
    next: (s) => (s.flags.west_beacon_lit ? `東邊的烽燧亮了。他沒有看見。回落日關，告訴${nameNow(s, 'lao_qin')}。` : !s.flags.west_beacon_lit ? '到西風口的烽燧下，等天黑了，點一把火。' : null),
  },
  // ── 北原 ──
  {
    id: 'by_mine', group: '北原', title: '寒鐵礦',
    start: f('mine_asked'),
    steps: [
      ['深巷裡的歌聲', f('mine_deep_open')],
      ['冰蠶母', (s) => kills(s, 'silk_queen')],
      ['三個冰繭', f('cocoons_cut')],
      ['礦開了', f('mine_cleared')],
    ],
    end: (s) => (s.flags.mine_cleared ? '寒鐵堡又響起了鎬聲。' : null),
    next: (s) => (!s.flags.mine_deep_open ? '撬開深巷的木板。' : !kills(s, 'silk_queen') ? '深巷盡頭的冰蠶母。' : !s.flags.cocoons_cut ? '石頂上吊著的三個繭。' : !s.flags.mine_cleared ? `回堡主府見${nameNow(s, 'huo_bao')}。` : null),
  },
  {
    id: 'by_kun', group: '北原', title: '北冥有魚',
    start: f('bingsou_met'),
    steps: [
      ['冰叟等了一輩子', f('bingsou_met')],
      ['看見了冰底下的魚', f('kun_seen')],
      ['告訴冰叟', f('bingsou_told')],
    ],
    end: (s) => (s.flags.bingsou_told ? (late(s, 'bingsou_told') ? '他沒有等到這句話。有人替他聽了。' : '他等到了。') : null),
    next: (s) => (!s.flags.kun_seen ? '北冥正中的冰心：夜裡去，或放出神識往下探。' : !s.flags.bingsou_told ? `回漁屋告訴${nameNow(s, 'bing_sou')}。` : null),
  },
  {
    id: 'by_qilin', group: '北原', title: '靈脈裂谷的冰麟',
    start: f('hanyi_met'),
    steps: [
      ['石洞裡的寒衣', f('hanyi_met')],
      ['冰麟讓開了靈脈結', (s) => !!(s.flags.node_open || s.flags.qilin_fed || s.flags.qilin_slain || kills(s, 'ice_qilin'))],
      ['寒衣的傳授', f('hanyi_taught')],
    ],
    end: (s) => (s.flags.hanyi_taught ? (s.flags.qilin_fed ? '冰麟吃了雪蓮，讓開了路。' : '靈脈結開了。') : null),
    next: (s) => (!(s.flags.node_open || s.flags.qilin_fed || s.flags.qilin_slain || kills(s, 'ice_qilin')) ? `冰麟喜歡雪蓮（${s.player.items.xuelian || 0}／3）——或者，拔劍。` : !s.flags.hanyi_taught ? '回石洞見寒衣。' : null),
  },
  {
    id: 'by_alan', group: '北原', title: '阿蘭的阿爹',
    start: f('alan_asked'),
    steps: [
      [(s) => `${ago(s, 3)}年前追白狼王去了`, f('alan_asked')],
      ['冰原東邊的雪丘', (s) => !!(s.player.items.alan_knife || s.flags.alan_closure)],
      ['把獵刀還給阿蘭', f('alan_closure')],
    ],
    end: (s) => (s.flags.alan_closure ? (late(s, 'alan_closure') ? '那把獵刀，回到了白狼部。她等了一輩子。' : '阿蘭把阿爹的狼皮裘給了你。') : null),
    next: (s) => (!(s.player.items.alan_knife || s.flags.alan_closure) ? '冰原東邊，白狼王出沒的一帶。小心。' : !s.flags.alan_closure ? stillThere(s, 'a_lan') ? '回白狼部，把獵刀還給阿蘭。' : `回白狼部，把獵刀交給${nameNow(s, 'a_lan')}。` : null),
  },
  // ── 中州 (1.0) ──
  {
    id: 'zz_star', group: '中州', title: '舊觀星台',
    start: (s) => visited(s, 'guanxing'),
    steps: [
      ['荒山上的石台', (s) => visited(s, 'guanxing')],
      ['斷碑：被鑿掉的名字', f('gx_stele_read')],
      ['守台石獸', f('gx_guard_down')],
      ['殘頁・星', f('gx_page')],
    ],
    end: (s) => (s.flags.gx_page ? '他教他們看星。他們學會了看命簿。' : null),
    next: (s) => (!s.flags.gx_guard_down ? '夜裡再上石台。台邊的石獸，夜裡才醒。' : '夜裡，星光照得進石縫的時候。'),
  },
  {
    id: 'zz_tales', group: '中州', title: '兩個說書人',
    start: (s) => !!(s.flags.zz_tale_stele || s.flags.zz_tale_banxian),
    steps: [
      ['臨江城的說書人：弟子逼死了師父', (s) => !!(s.flags.zz_tale_stele || s.flags.zz_tale_banxian)],
      ['錢半仙的版本：一劍斷天河', f('zz_tale_banxian')],
      ['劍冢碑：斬其一指', f('zz_tale_stele')],
    ],
    end: (s) => (s.flags.two_tales ? '兩邊的書對起來，真的那一半，刻在古戰場的石頭上。' : null),
    next: (s) => (!s.flags.zz_tale_stele ? (s.flags.sword_stele_read ? '把劍冢碑的碑文，念給臨江城的說書人聽。' : '古戰場的斷劍林盡頭，有一塊碑。') : '跟他說說東荒的錢半仙。'),
  },
  {
    id: 'zz_sword', group: '中州', title: '天劍宗',
    start: (s) => visited(s, 'tianjian'),
    steps: [
      ['三千級劍階', (s) => visited(s, 'tianjian')],
      ['門規碑：指在一日，劍不入鞘', f('tj_motto_read')],
      ['山門外的葉孤寒', f('ye_zz_met')],
      ['「改天，我帶你上去看一樣東西」', f('ye_promise')],
      // (1.1) up the steps
      ['掛名的客卿', f('tianjian_guest')],
      ['祖師堂：指，是那根手指', f('tj_ancestors_seen')],
      ['劍池：斷天', f('duantian_forged')],
    ],
    end: (s) => (s.flags.duantian_forged ? '古劍接回來了。孤峰上的那一劍，你也學會了。' : null),
    next: (s) =>
      !s.flags.tj_motto_read ? '看看山門邊的門規碑。'
        : !s.flags.ye_zz_met ? '山門外，常有個背劍的年輕人。'
          : !s.flags.tianjian_guest ? (s.flags.ye_promise && !(s.flags.sword_stele_read && s.player.items.broken_sword > 0) ? '他要帶你上去看的東西，和古戰場的劍冢碑、那截古劍殘片有關。' : s.flags.ye_promise ? '帶著古劍殘片，去山門外找葉孤寒。' : '金丹以後，過了守門師兄的劍，可以掛名做客卿。')
            : !s.flags.tj_ancestors_seen ? '祖師堂不見外人，除非有人帶著師祖的劍來。'
              : s.player.items.broken_sword > 0 ? '把古劍殘片帶到劍池。' : null,
  },
  {
    id: 'zz_vein', group: '中州', title: '龍脊嶺之爭',
    start: (s) => !!(s.flags.lg_job_sg || s.flags.lg_job_xie || s.flags.lg_side || s.flags.sg_longji),
    steps: [
      ['兩家爭一條靈脈', (s) => !!(s.flags.sg_longji || s.flags.lg_job_sg || s.flags.lg_job_xie)],
      ['上官瑾的請託', f('lg_job_sg')],
      ['謝玄朗的四百靈石', f('lg_job_xie')],
      ['礦底的靈眼', (s) => !!(s.flags.lg_clear_sg || s.flags.lg_clear_xie || s.flags.lg_took_marrow || s.flags.lg_side)],
      ['出關的謝家老祖', f('xie_ancestor_beaten')],
    ],
    end: (s) =>
      ({
        shangguan: '官司上官家贏了。上官家的樓船，欠你一回。',
        xie: '你替謝家把上官家的人趕下了山。',
        self: '靈髓在你懷裡。兩家誰也沒拿到。',
        both: s.flags.lg_both_found ? '兩家對了帳，才知道請的是同一個人。' : '兩邊都以為你是自己人。',
        none: '兩邊都看穿了你。',
        xie_default: '沒有人插手，官司判給了謝家。',
      })[s.flags.lg_side] || null,
    next: (s) => (s.flags.lg_clear_sg ? `回上官商棧，告訴${nameNow(s, 'shangguan_jin')}。` : s.flags.lg_clear_xie ? `去找${nameNow(s, 'xie_xuanlang')}領賞。` : '龍脊嶺的礦口，封條撕開過。'),
  },
  {
    id: 'zz_baicao', group: '中州', title: '百草谷',
    start: met('ge_yunheng'),
    steps: [
      ['百草谷的谷主', met('ge_yunheng')],
      ['她的哥哥', (s) => !!(s.flags.ge_asked || s.flags.ge_book_known)],
      ['《葛氏丹經》回到了百草谷', f('ge_book_known')],
      ['捎給孫長春的信', f('sun_to_baicao')],
    ],
    end: (s) => (s.flags.sun_to_baicao ? '回春堂的門，他打算自己關。' : s.flags.chun_invite ? '回信上寫著：回春堂不關門。谷主若是有空，請來喝茶。' : null),
    next: (s) =>
      !s.flags.ge_book_known ? (s.player.items.ge_danjing > 0 ? '把《葛氏丹經》給她看。' : stillThere(s, 'sun_zg') ? '她哥哥的丹經，在東荒回春堂的孫掌櫃那裡。' : '她哥哥的丹經，還在東荒的回春堂。')
        : s.player.items.ge_invite > 0 ? stillThere(s, 'sun_zg') ? '把信交給東荒回春堂的孫掌櫃。' : `孫掌櫃不在了。把信交給東荒回春堂的${nameNow(s, 'sun_zg')}。` : null,
  },
  // (1.2) 天衍城
  {
    id: 'zz_capital', group: '中州', title: '天衍城',
    start: f('ty_arrived'),
    steps: [
      ['第一眼看見玉指峰', f('ty_arrived')],
      ['上了御階', (s) => visited(s, 'huangcheng')],
      ['欽天監的抄本閣', f('ty_book_seen')],
      ['玉指峰為什麼封山', f('yz_ink_known')],
      ['親眼看見峰裡滲出來的墨', f('yz_ink_seen')],
      ['墨沾不上你的手', f('yz_ink_touched')],
    ],
    end: (s) => (s.flags.yz_ink_touched ? '朱筆劃不到你，墨也沾不上你。' : null),
    next: (s) =>
      !visited(s, 'huangcheng') ? '御階在外城的北門外。禁軍只認腰牌——或者夜裡的黑。'
        : !s.flags.ty_book_seen ? '欽天監的抄本閣，三把鎖。'
          : !s.flags.yz_ink_seen ? '峰背的柏樹林，夜裡有星衛提著罐子；峰頂只有飛得上去。' : '峰頂的墨池。',
  },
  {
    id: 'zz_tomb', group: '中州', title: '大衍皇陵',
    start: (s) => visited(s, 'huangling'),
    steps: [
      ['神道上的石人', (s) => visited(s, 'huangling')],
      ['陵門前的贔屭', f('hl_open')],
      ['梓宮上的半張紙', f('hl_seen')],
      ['壁畫上少了一根指頭的手', f('hl_mural_seen')],
    ],
    end: (s) => (s.flags.hl_seen ? '開國皇帝是玄微的學生。他用玉指峰的墨，給自己寫了一行字。' : null),
    next: (s) => (!s.flags.hl_open ? '陵門口的石龜，三千年沒讓人過去。' : '走下九十九級台階。'),
  },
  {
    id: 'zz_roster', group: '中州', title: '血月名冊',
    start: f('ty_roster'),
    steps: [
      ['一張東荒的名單', f('ty_roster')],
      ['上官家的樓船', f('roster_boat')],
      ['林塵回青石鎮', f('roster_lin')],
      ['天劍宗的人過江', f('roster_tj')],
      ['鬼市的散修過江', f('roster_xiao')],
      ['狐仙廟護著三個人', f('roster_fox')],
      ['葉孤寒上觀星台', f('roster_ye_star')],
      ['七月十三，樓船過江', f('night_boat')],
    ],
    end: (s) => (s.flags.blood_night_done ? '名冊上寫的，見分曉了。' : null),
    next: (s) => (Object.keys(s.vars.roster || {}).length ? '名冊上寫的，那一夜見分曉。' : '見聞裡的名冊：一個一個寫上去。'),
  },
  // (1.3) the night itself
  // (2.2) the finger sealed back: 葉孤寒's letter, and the night of the 初一 on the peak (world/finger.js)
  {
    id: 'zz_yzhand', group: '中州', title: '玉指峰那一夜',
    start: (s) => s.vars.finger?.letter === 'read',
    steps: [
      ['葉孤寒來信：縫裡伸下來一隻手的影子', (s) => s.vars.finger?.letter === 'read'],
      ['三筆落在峰頂', (s) => ['together', 'thrown'].includes(s.vars.finger?.held)],
      ['守到天亮', (s) => s.vars.finger?.held === 'together'],
    ],
    end: (s) =>
      ({
        together: '天亮了。葉孤寒說：「它還會再來。下一回，我還在。」',
        thrown: '你被掀下了峰頂。葉孤寒一個人守到天亮，劍斷了半截。',
        alone: '那一夜你不在。葉孤寒一個人守到天亮，劍斷了半截，左手抬不起來。',
      })[s.vars.finger?.held] || null,
    next: (s) => (s.vars.finger?.night != null ? `${fmtDate(s.vars.finger.night).replace('天元', '')}，天黑以後，玉指峰頂。` : null),
  },
  {
    id: 'zz_bloodnight', group: '中州', title: '血月那一夜',
    start: (s) => !!s.vars.night,
    steps: [
      ['月亮紅了，天上的書攤開了', (s) => !!s.vars.night],
      [(s) => NIGHT_WHERE[s.vars.night?.place] || '那一夜', (s) => !!s.vars.night],
      ['站進紅圈，擋下一筆', (s) => (s.vars.night?.blocked || 0) > 0],
      ['斷天，斬斷一筆', (s) => (s.vars.night?.cut || 0) > 0],
      ['墨滿：命簿開始寫你的名字', f('night_ink_full')],
      ['闖上玉指峰頂，朱筆停了', f('night_summit')],
      ['子時：殘頁・月', (s) => (s.sys?.frags || []).includes('frag_moon')],
      ['天亮', f('blood_night_done')],
    ],
    end: (s) => {
      const n = s.vars.night;
      if (!n?.done || !n.fates) return null;
      const lost = Object.entries(n.fates).filter(([id, F]) => !id.startsWith('helper:') && F.fate === 'dead').length;
      return `東荒的紙上落了${n.total}筆。${lost ? `名冊上，${lost}個人沒有熬過去。` : '名冊上的人，都熬過去了。'}`;
    },
    next: (s) => (s.vars.night && !s.vars.night.done ? '天亮以前，那一夜還沒有完。' : null),
  },
  // ── (2.0) 無盡海 ──
  {
    id: 'wh_dengsou', group: '無盡海', title: '燈塔底下的老人',
    start: (s) => met('deng_sou')(s) || !!s.flags.dengsou_story,
    steps: [
      ['他忘了自己叫什麼', f('dengsou_met')],
      ['三百年', f('dengsou_years')],
      ['有人在寫你了', f('dengsou_ink')],
      ['他也被寫過', f('dengsou_story')],
      // (2.2) the name he threw into the sea with the ring, found at 海市 (content/events/guixu_places.js)
      ['海市的名字攤上，有一枚從燈塔那邊漂過去的貝殼', (s) => !!(s.flags.hs_name_bought || s.flags.hs_lord_beaten || s.flags.dengsou_name_done)],
      [(s) => (s.flags.dengsou_name_read ? '他看了一眼：我記得了' : s.flags.dengsou_name_sea ? '名字回到了海裡' : '名字，你替他收著'), f('dengsou_name_done')],
    ],
    end: (s) => {
      if (s.flags.dengsou_name_read) return `${ago(s, 300)}年前，有人這麼叫過他。他把貝殼放進了燈座底下。`;
      if (s.flags.dengsou_name_done) return s.flags.dengsou_name_sea ? '他花了三百年，才把它忘掉。這一回，是你替他扔的。' : '他說，哪天想知道了，再問你要。他說不會有那一天的。';
      return s.flags.dengsou_story ? '他在秘境門口轉身走了，走到海邊，把戒指扔進了海裡。' : null;
    },
    next: (s) => {
      if (dead(s, 'deng_sou')) {
        if (!s.flags.dengsou_story) return '他不在了。燈塔裡，也許還留著什麼。';
        return (s.player.items.dengsou_name || 0) > 0 && !s.flags.dengsou_name_done ? '他不在了。把那枚貝殼，帶回燈塔。' : null;
      }
      if (s.flags.dengsou_ink && !s.flags.dengsou_story) return '交情再深一點，他也許會說他自己的事。';
      if ((s.player.items.dengsou_name || 0) > 0 && !s.flags.dengsou_name_done) return '把那枚貝殼拿給他。';
      return null;
    },
  },
  {
    id: 'wh_chaoniang', group: '無盡海', title: '望潮城的城主',
    start: met('chao_niang'),
    steps: [
      ['不問名字，不問來歷', f('chaoniang_met')],
      ['她不姓潮', f('chaoniang_name')],
    ],
    end: (s) => (s.flags.chaoniang_name ? '她原本叫什麼，她記得，可是她不說。' : null),
    next: (s) => (!s.flags.chaoniang_name ? '交情再深一點，問問她為什麼叫潮娘。' : null),
  },
  {
    id: 'wh_alian', group: '無盡海', title: '鮫人礁的歌',
    start: f('alian_seen'),
    steps: [
      ['月光下，礁石上有人在唱歌', f('alian_seen')],
      ['生在海裡的，命簿上都沒有', f('alian_met')],
      ['一顆鮫珠', f('alian_pearl')],
      // (2.1) for one with a 金丹, a friend of hers: how to walk on the water
      ['她教你踏浪', f('talang_learned')],
    ],
    end: () => null,
    next: (s) => (!s.flags.alian_met ? '夜裡再去鮫人礁，站遠一點，等她。' : !s.flags.alian_pearl ? '夜裡去聽她唱歌。' : null),
  },
  // (2.1) 龍王廟 on its cape: the god no one can make out, its drop of 龍涎, and what comes up out of the sea in a gale
  {
    id: 'wh_longwang', group: '無盡海', title: '龍王廟',
    start: (s) => visited(s, 'longwang'),
    steps: [
      ['披著紅布的神像，看不清是什麼', (s) => visited(s, 'longwang')],
      ['神像的嘴角，一滴龍涎', (s) => !!(s.flags.lw_longxian || s.flags.lw_longxian_left)],
      ['廟祝說：颶風天，岬頭底下有鼓聲', f('lw_kui_hint')],
      ['浪裡站起來的一足獸', (s) => !!(s.flags.kui_seen || s.flags.kui_beaten)],
      ['打倒了夔', f('kui_beaten')],
    ],
    end: (s) => (s.flags.kui_beaten ? '古書上說夔沒有角。寫書的人，大概沒有見過活的。' : null),
    next: (s) => (s.flags.lw_kui_hint || s.flags.kui_seen ? '颶風天、雷雨天，到岬頭上去。' : null),
  },
  {
    id: 'wh_pages', group: '無盡海', title: '江上漂下來的紙',
    start: f('jk_paper_seen'),
    steps: [
      ['江口的漁民撈起的紙', f('jk_paper_seen')],
      ['收起來', f('torn_pages_kept')],
      ['放回江裡', f('torn_pages_freed')],
    ],
    end: (s) => (s.flags.torn_pages_kept ? '那幾頁紙，你還帶在身上。' : s.flags.torn_pages_freed ? '那幾頁紙，漂到海裡去了。' : null),
    next: () => null,
  },
  // (2.2) 海上的血月: 欽天監's letter to its 客卿, the ring round 望潮城, and the side you took
  {
    id: 'wh_seanight', group: '無盡海', title: '海上的血月',
    start: f('sn_letter'),
    steps: [
      ['欽天監的信：把望潮城那一頁補回去', f('sn_letter')],
      ['告訴潮娘：欽天監要來', f('sn_told')],
      ['月亮紅在海上', (s) => !!s.vars.seaNight],
      [(s) => SEA_TOOK[s.vars.seaNight?.took] || '那一夜，沒有動手', (s) => !!s.vars.seaNight?.done || !!s.vars.seaNight?.took],
      ['城東那一角：打倒大朱墨傀，圈斷了', (s) => !!s.vars.seaNight?.knotDown],
      ['天亮', f('sea_night_done')],
      ['一年以後，海水把圈洗掉了', f('sn_ring_gone')],
    ],
    end: (s) => {
      const n = s.vars.seaNight;
      if (!n?.done) return null;
      return n.ring === 'broken' ? '圈斷了。望潮城照舊寫不住墨。' : `圈合上了。${n.dead ? `城裡有${n.dead}個散修，沒有熬過那一夜。` : '城裡的散修，一個也沒有少。'}`;
    },
    next: (s) => {
      const n = s.vars.seaNight;
      if (n) return n.done ? null : '天亮以前，那一夜還沒有完。';
      return s.vars.seaNightDay != null ? `${seaNightDate(s).replace('天元', '')}戌時。那時人在望潮城裡，才站得到你要站的那一邊。` : null;
    },
  },
  // (2.2) 擺渡人 (content/events/ferryman.js): the four things that tell who the old ferryman is, and what he told you
  {
    id: 'gx_ferryman', group: '無盡海', title: '擺渡人',
    start: (s) => cluesOf(s).length > 0 || ferryTold(s),
    steps: [
      [CLUE_NAME.pole, (s) => hasClue(s, 'pole')],
      [CLUE_NAME.statue, (s) => hasClue(s, 'statue')],
      [CLUE_NAME.jiazi, (s) => hasClue(s, 'jiazi')],
      [(s) => (sawSwallow(s) ? CLUE_NAME.swallow : '錢半仙的最後一本書：船頭站著一個撐竿的'), (s) => hasClue(s, 'swallow')],
      ['「我是擺渡的。原本，擺的是天河。」', (s) => ferryTold(s)],
      // (2.3) content/events/xu.js
      ['「最後一趟。」他撐著船，帶你下了歸墟', (s) => xuDown(s)],
    ],
    end: (s) =>
      xuKnows(s) ? '那是他最後一次下去。歸墟認得你了。'
        : xuDown(s) ? '他帶你下了歸墟。那一趟，你還沒有走完。'
          : ferryTold(s) ? '等你準備好了，他帶你下歸墟。' : null,
    next: (s) =>
      cluesOf(s).length >= 3 ? '下一回坐他的船，他會自己開口。' : '坐他的船的時候，可以直接問他：「老人家，你到底是誰？」',
  },
  // (2.2) 歸墟一帶 (content/events/guixu_places.js): the 拾骨人, the walking trees, the island that breathes, the city
  // under the sea, the market on the night of the full moon
  {
    id: 'gx_shigu', group: '無盡海', title: '鯨落的拾骨人',
    start: (s) => met('shigu')(s) || !!s.flags.shigu_met,
    steps: [
      ['這裡沒有名字，只有活', f('shigu_met')],
      ['骨頭說：海裡的東西，老了、死了，都往東走', f('shigu_whale')],
      ['鰲背島不是島', f('shigu_aobei')],
      ['月圓的夜裡，西南邊的海上有一條街', f('shigu_haishi')],
      ['他下去過那座城一回', f('shigu_chen')],
    ],
    end: (s) =>
      s.flags.shigu_chen ? '他在城裡待了一個時辰，上來的時候，頭髮白了一半。'
        : dead(s, 'shigu') && ['shigu_whale', 'shigu_aobei', 'shigu_haishi'].every((k) => s.flags[k]) ? '老人走了。鯨落的骨頭，還有人在鋸。' : null,
    next: (s) => (s.flags.shigu_met && !(s.flags.shigu_whale && s.flags.shigu_aobei && s.flags.shigu_haishi) ? `再去跟${stillThere(s, 'shigu') ? '他' : nameNow(s, 'shigu')}說說話。` : null),
  },
  {
    id: 'gx_fudao', group: '無盡海', title: '會走路的樹',
    start: f('fd_seen'),
    steps: [
      ['浮島上的樹，跟著太陽走', f('fd_seen')],
      ['不走的那一棵，一直朝著東邊', f('fd_stump_taken')],
    ],
    end: (s) => (s.flags.fd_stump_taken ? '它不是不走。它是要往另一邊走。' : null),
    next: (s) => (!s.flags.fd_stump_taken ? '林子中間，有一棵樹不走。' : null),
  },
  {
    id: 'gx_aobei', group: '無盡海', title: '鰲背島',
    start: (s) => !!(s.flags.ab_seen || s.flags.shigu_aobei),
    steps: [
      ['地在喘氣', f('ab_seen')],
      ['泉水是牠呼出來的氣', f('ab_spring_seen')],
      ['拾骨人說：靈潮那三天，牠會張一次嘴', f('shigu_aobei')],
      ['牠張開了嘴：又一滴龍涎', f('ab_longxian')],
    ],
    end: (s) => (s.flags.ab_longxian && s.flags.lw_longxian ? '龍王廟那尊披著紅布的神像，刻的是牠。' : null),
    next: (s) => {
      if (s.flags.ab_longxian || !s.flags.shigu_aobei) return null;
      return s.player.realm >= 3 ? '三月、九月的初十到十二，靈潮那三天，到鰲頭去。' : '結成金丹以後，靈潮那三天，再到鰲頭去。';
    },
  },
  {
    id: 'gx_chencheng', group: '無盡海', title: '沉城',
    start: f('cc_been'),
    steps: [
      ['石柱圈底下的台階，一直走到海底', f('cc_been')],
      ['壁畫：天上的河斷了', f('cc_mural_seen')],
      ['城主的手記：城在沉。我們在往上走', f('cc_notes_read')],
      ['城盡頭倒著刻的功法：溯流訣', (s) => !!(s.flags.cc_suliu || (s.player.techs || []).includes('suliu'))],
    ],
    end: (s) => (s.flags.cc_notes_read && s.flags.cc_suliu ? '水往下，他們往上。' : null),
    next: (s) => (!s.flags.cc_mural_seen ? '在城裡走走，看看牆上的畫。' : !s.flags.cc_notes_read ? '城主的屋子裡，刻滿了字。' : !s.flags.cc_suliu ? '城的盡頭，有一堵倒著刻字的石壁。' : null),
  },
  {
    id: 'gx_haishi', group: '無盡海', title: '海市',
    start: f('hs_seen'),
    steps: [
      ['月圓的夜裡，海上浮起一條街', f('hs_seen')],
      ['買到一捧海水', f('hs_fooled')],
      ['名字攤：海上丟了的名字，都在這裡', f('hs_names_seen')],
      ['燈塔那邊漂過來的名字', (s) => !!(s.flags.hs_name_bought || s.flags.hs_lord_beaten)],
      ['打贏了台子上的海市之主', f('hs_lord_beaten')],
    ],
    end: (s) => (s.flags.hs_lord_beaten ? '名字是貨。可它從來就不是他的。' : null),
    next: (s) =>
      s.flags.dengsou_met && !s.flags.dengsou_name_done && !s.flags.hs_name_bought && !s.flags.hs_lord_beaten
        ? s.flags.hs_names_seen ? `問問名字攤的婆婆：${stillThere(s, 'deng_sou') ? '燈塔底下那個老人' : '從前守燈的那個人'}的名字，在不在這裡。` : '月圓的夜裡，海市的街角有一個名字攤。'
        : null,
  },
  // ── (3.0) 天傾 (content/events/houmen.js, tianqing.js, luoxing.js) ──
  {
    id: 'tq_gate', group: '天傾', title: '門裡的人',
    start: (s) => knocks(s) > 0,
    steps: [
      ['「又來一個。」', (s) => knocks(s) > 0],
      ['「是我。三千年前，敲了七天的那一個。」', f('bz_him')],
      ['他沒有聽過「天元」', gateSaid('year')],
      ['外面的雪，是什麼味道', gateSaid('snow')],
      ['他在裡面看戲：「現在，都是同一齣。」', gateSaid('play')],
      ['「上回，是五個。」', gateSaid('five')],
      ['三千年，他沒有睡過', gateSaid('sleep')],
      ['他的手，就放在門的那一面', gateSaid('hand')],
    ],
    end: () => null,
    next: (s) =>
      GATE_SAID.every((id) => tqOf(s)?.said?.[id]) ? '門還關著。輕輕地敲三下，他也會敲三下。'
        : gateListens(s) ? '到不周山頂，再敲一回。' : '他不是每一回都應。隔些日子，再去敲。',
  },
  {
    id: 'tq_sky', group: '天傾', title: '天是斜的',
    start: (s) => tqDay(s) != null,
    steps: [
      ['大荒隅：有人一代一代，量著天', f('dh_marks_seen')],
      ['雷澤：水上漂著的黑屑，是字的筆畫', f('lz_flakes')],
      ['蠹穴：有東西，在吃天上的字', f('dx_seen')],
      ['天腳：是紙', (s) => skyTouched(s) != null],
      ['補天坑：五堆石頭，是顏料', f('bt_known')],
    ],
    end: (s) => (skyTouched(s) != null && ['dh_marks_seen', 'lz_flakes', 'dx_seen', 'bt_known'].every((k) => s.flags[k]) ? '天是紙。有人補過它，有東西在吃它。它還在往下。' : null),
    next: (s) =>
      skyTouched(s) == null ? '順著倒下的柱子往西北走，天在那裡碰到了地。'
        : !s.flags.bt_known ? '補天坑的坑壁上，刻著四行字。摸過天以後，再去讀一遍。'
          : !s.flags.dh_marks_seen ? '大荒隅有一塊大石頭，背風的一面刻著字。'
            : !s.flags.lz_flakes ? '雷澤的水邊，積著一圈黑屑。' : '蠹穴的洞底下，抬頭看。',
  },
  {
    id: 'tq_eye', group: '天傾', title: '西邊的紅光',
    start: (s) => seen('tq_blink')(s) || !!s.flags.zy_eye_met,
    steps: [
      ['光滅了一下，又回來了：那是一隻眼睛', seen('tq_blink')],
      ['燭陰谷：你看見了牠，牠也看見了你', f('zy_eye_met')],
      ['夜裡，牠在做夢', f('zy_dream')],
    ],
    end: (s) => (s.flags.zy_dream ? '牠夢見一根立著的柱子，和一條沒有斷的河。' : null),
    next: (s) => (!s.flags.zy_eye_met ? '光是從西邊的峽谷裡照過來的。' : '夜裡，牠的眼睛閉著。再走近一點。'),
  },
  {
    id: 'tq_pillar', group: '天傾', title: '倒下的天柱',
    start: (s) => !!(s.flags.dz_warm || s.flags.zx_in),
    steps: [
      ['石頭是溫的', f('dz_warm')],
      ['石頭裡，有人在敲門', f('dz_heard')],
      ['柱子是空的，裡面鑿著石階', f('zx_in')],
      ['每一級石階旁邊，一個名字', f('zx_names_seen')],
      ['從柱心裡，一直走到了天腳', f('zx_through')],
      ['它是一根軸', f('zx_axis')],
    ],
    end: (s) => (s.flags.zx_axis ? '紙要有軸。軸斷了。' : null),
    next: (s) =>
      !s.flags.dz_heard ? '把耳朵貼在柱身上，聽一聽。'
        : !s.flags.zx_in ? '柱子斷成了三截。斷口那裡，有一個洞。'
          : !s.flags.zx_names_seen ? '柱心的牆上，橫著鑿了一道石階。'
            : skyTouched(s) == null ? '柱心的牆上，還有一圈一圈的印子。現在還看不出是什麼。' : '柱心的牆上，那一圈一圈的印子。摸過天以後，再去看看。',
  },
  {
    id: 'tq_stars', group: '天傾', title: '落星原',
    start: seen('ls_arrive'),
    steps: [
      ['天上掉下來的，是名字', seen('ls_arrive')],
      [(s) => `撿起了${cnWhole(starsRead(s))}顆，是你認識的人`, (s) => starsRead(s) > 0],
      ['一百三十七個坑，挨在一起', f('ls_village_seen')],
      ['一顆星，背面寫著：不是他的錯', f('ls_ge_seen')],
      ['一顆星，背面寫著：那隻雞，真香', f('ls_qing_seen')],
      ['自己的坑：落到一半，沒有落下來', f('ls_own_seen')],
      ['一顆還溫著的星，放回了高處', f('ls_warm_up')],
    ],
    end: (s) => (['ls_village_seen', 'ls_ge_seen', 'ls_qing_seen', 'ls_own_seen', 'ls_warm_up'].every((k) => s.flags[k]) ? '正面是它寫的。背面那一行，是他們自己記得的。' : null),
    next: () => '平原上，還有沒撿起來看過的。',
  },
  {
    id: 'tq_snow', group: '天傾', title: '一朵雪蓮',
    start: (s) => !!(s.flags.ls_snow_seen || s.flags.snow_star || s.flags.snow_star_given),
    steps: [
      ['一顆結霜的星：入北原，採雪蓮一朵，未歸', (s) => !!(s.flags.ls_snow_seen || s.flags.snow_star || s.flags.snow_star_given)],
      ['帶回北原，放在寒衣的手裡', f('snow_star_given')],
    ],
    end: (s) => (!s.flags.snow_star_given ? null : (s.npcs.han_yi?.realm ?? 3) >= 4 ? '「原來帶著，也走得過去。」' : '「他比我先知道。」'),
    next: (s) => (s.player.items.xing_xuelian > 0 ? '北原，靈脈裂谷的石洞。' : dead(s, 'han_yi') ? null : `北原的靈脈裂谷裡，有一個人等了${ago(s, 40)}年。`),
  },
  {
    id: 'tq_yanjiu', group: '天傾', title: '第九個皇帝',
    start: (s) => !!(s.flags.hm_met && s.flags.yj_copy),
    steps: [
      ['每天早上，照著抄本念自己的話', f('yj_copy')],
      ['他等門開：門的那一邊，書上沒有字', f('yj_wait')],
      ['「天元元年」，是後來倒著改回去的', f('yj_era')],
      ['同一個地方，按了一千年的手印', f('yj_sky')],
      ['贏了他半目', f('yj_won')],
    ],
    end: () => null,
    next: (s) =>
      !s.flags.yj_wait ? '問問他，走的那一天，抄本上寫了沒有。'
        : !s.flags.yj_era ? '鶴歸渡口的碑上，寫著「天元元年」。他是大衍的皇帝，問問他那是哪一年。'
          : !s.flags.yj_won ? '跟他下一盤。三天就夠了。' : null,
  },
  {
    id: 'tq_buqiao', group: '天傾', title: '沒有鞘的劍',
    start: f('bq_rule'),
    steps: [
      ['指在一日，劍不入鞘', f('bq_rule')],
      ['他等的人，出了一趟遠門', f('bq_wait')],
      ['接住了他的三劍', (s) => !!tqOf(s)?.swords?.won],
      ['「你替我還。」', f('bq_entrust')],
      ['劍，可以收起來了', f('bq_sheath')],
    ],
    end: () => null,
    next: (s) => (!s.flags.bq_wait ? '問問他在等誰。' : !tqOf(s)?.swords?.won ? '請他出三劍。接不住，就躲。' : null),
  },
  {
    id: 'tq_yunniang', group: '天傾', title: '煮茶的女人',
    start: (s) => !!(s.flags.yn_wait || s.flags.yn_plain),
    steps: [
      [(s) => `${ago(s, 300)}多年前，他從天上的縫裡走了進去`, f('yn_wait')],
      ['有人看見過他。「那很好。他最怕吵了。」', f('yn_fox')],
      ['七月初七，在落星原上走了一夜', f('yn_walked')],
      ['她在天上，寫過一封信', f('yn_letter')],
      ['信的旁邊，有一個指印', f('tj_print_seen')],
      ['她早就知道', f('yn_print')],
    ],
    end: () => null,
    next: (s) =>
      s.flags.yn_letter && !s.flags.tj_print_seen ? '天腳往東幾步，有一道褶子。'
        : s.flags.tj_print_seen && !s.flags.yn_print ? '回候門坡，告訴她：那一行，還在。'
          : s.flags.yn_plain && !s.flags.yn_walked ? '七月初七，她要去平原上走一夜。'
            : s.flags.yn_wait && !s.flags.yn_fox && s.flags.hu_story_crack ? '東荒的胡三娘說過：那一天，她正好抬著頭。' : null,
  },
  {
    id: 'zz_xiaoqi', group: '中州', title: '鬼市的蕭七',
    start: met('xiao_qi'),
    steps: [
      ['在中州當散修的三條規矩', f('xiaoqi_met')],
      ['那條胳膊', f('xiaoqi_arm')],
    ],
    end: (s) => (s.flags.xiaoqi_arm ? '他換回一顆金丹；那個人換回一條狗。' : null),
    next: (s) => (!s.flags.xiaoqi_arm ? '交情再深一點，他也許會說那條胳膊是怎麼沒的。' : null),
  },
  // ── (3.1) 重抄 ──
  // ── (3.2) 化神 ──
  {
    id: 'hs_pill', group: '化神', title: '第三顆是水',
    start: f('recipe_huashen'),
    steps: [
      ['雲娘的壺底，刻著一張丹方', f('recipe_huashen')],
      ['問到三樣東西在哪裡', f('yn_three')],
      ['一朵開著的玄蓮', (s) => (s.vars.hsd?.n || 0) > 0],
      ['一枚脈望', (s) => s.vars.hsd?.mai != null],
      ['吃下一顆化神丹', (s) => hsdEaten(s) >= 1],
      ['吃下第二顆', (s) => hsdEaten(s) >= MOST],
    ],
    end: (s) => (hsdEaten(s) >= MOST ? '「一生兩顆。第三顆是水。」' : s.player.realm >= 5 ? '你走過去的時候，沒有用到它。' : null),
    next: (s) => (!f('yn_three')(s) ? '問問雲娘，這三樣東西去哪裡找。' : pillNext(s)),
  },
  {
    id: 'copy', group: '重抄', title: '一字不差',
    start: (s) => plays(s).length > 0,
    steps: [
      [(s) => {
        const [k, P] = plays(s)[0];
        const gate = `${castOf(k).his}家門前`;
        return P.gone ? `${gate}，又有人來退婚。話才說了一半，他說了聲「好」，走了`
          : P.seen ? `${gate}，又退了一次婚。一個字也沒有變` : `聽說${castOf(k).his}家又讓人退了婚。一個字也沒有變`;
      }, (s) => plays(s).length > 0],
      [partIn, (s) => !!partIn(s)],
      ['七月，族比：一掌，三口血', yardIn],
      [(s) => pactOf(plays(s).find(([, P]) => P.pact)?.[1])?.[0], (s) => plays(s).some(([, P]) => P.pact)],
      ['又過了一百年，又是一回。這一回，連名字也沒有換', (s) => plays(s).some(([k], i) => i > 0 && k === 2)],
      ['又一回。字，一個一個地少了', (s) => plays(s).some(([k], i) => i > 0 && k > 2)],
    ],
    end: (s) => pactOf(plays(s).at(-1)[1])?.[1] || null,
    next: (s) => {
      const k = plays(s).at(-1)[0];
      return s.day < pactDays(k)[1] ? `三年之約：${yearWords(dateOf(pactDays(k)[0]).year)}二月底，${castOf(k).hers}家演武場。` : null;
    },
  },
  {
    id: 'copy_ring', group: '重抄', title: '傳戒',
    start: seen('cp_ring'),
    steps: [
      ['林塵來找你。他聽見了兩個字：「傳戒。」', seen('cp_ring')],
      [(s) => (s.vars.copy.ring === 'passed' ? '黑戒指，給了下一個人' : s.flags.lin_ring_thrown ? '戒指在江底。他空著手，去看了那個孩子' : '他把戒指又戴了回去，空著手，去看了那個孩子'), (s) => !!s.vars.copy?.ring],
      ['那一場過去了，他跟你說起它', (s) => (s.vars.copy?.lin || 0) > 0],
    ],
    end: (s) => (s.vars.copy?.lin ? ringEnd(s) : null),
    next: (s) => (linWaits(s) ? '那一場過去了。去找林塵坐一會兒。' : null),
  },
  {
    id: 'fan', group: '重抄', title: '化凡',
    start: (s) => Object.keys(s.vars.fan?.sum || {}).length > 0,
    steps: [
      ...Object.keys(STALLS).map((shop) => [(s) => `${STALLS[shop].name}：${stay(seasonsAt(s, shop))}${seasonsAt(s, shop) >= YEAR_SEASONS ? `，會${CRAFTS[shop]}了` : ''}`, (s) => seasonsAt(s, shop) > 0]),
      ['一年凡人', (s) => seasonsIn(s) >= YEAR_SEASONS],
      ['三年', (s) => seasonsIn(s) >= 3 * YEAR_SEASONS],
      ['十年', (s) => seasonsIn(s) >= FULL],
    ],
    end: (s) => (seasonsIn(s) >= FULL ? '十年。飯是別人盛的，碗是自己洗的。' : null),
    next: (s) => {
      const left = Object.keys(STALLS).filter((shop) => !s.vars.fan.sum[shop]).map((shop) => STALLS[shop].name);
      return left.length ? `${left.join('、')}也缺人手。坐下來，說：「我想留下來。」` : '回去看看。他們還認得你。';
    },
  },
  {
    id: 'dao', group: '重抄', title: '悟道',
    start: (s) => wuOf(s).length > 0 || (s.vars.dao?.told != null && s.player.realm >= FROM_REALM),
    steps: [
      ...Object.keys(SPOTS).map((spot) => [`${SPOTS[spot].name}：${WAYS[SPOTS[spot].way]}`, againAt(spot)]),
      [(s) => `你的道：${WAYS[daoOf(s)]}`, (s) => !!daoOf(s)],
    ],
    end: (s) => WAY_END[daoOf(s)] || null,
    next: (s) => {
      const left = leftToSee(s).slice(0, 3).map((spot) => SPOTS[spot].name);
      return left.length ? `從前看過的，再看一次：${left.join('、')}。` : null;
    },
  },
  {
    id: 'gone', group: '重抄', title: '走了的人',
    start: (s) => mine(s).some((id) => goneAs(s, id)),
    steps: (s) => mine(s).map((id) => [`${s.npcs[id].name}：${WENT[goneAs(s, id)?.how] || WENT.none}`, () => !!goneAs(s, id)]),
    end: (s) => (mine(s).every((id) => goneAs(s, id)) ? '你認識的那一輩人，都走了。' : null),
    next: (s) => {
      const id = dyingNow(s);
      const n = s.npcs[id];
      return n?.met && n.alive && NODES[n.loc] ? `${n.name}老了。到${NODES[n.loc].name}去看看。` : null;
    },
  },
];

/** The threads you are in, each with the steps you have reached, its close (or what might come next). */
export function storiesOf(s) {
  return STORIES.filter((t) => t.start(s)).map((t) => {
    const steps = (typeof t.steps === 'function' ? t.steps(s) : t.steps).map(([label, done]) => ({ label: typeof label === 'function' ? label(s) : label, done: !!done(s) }));
    const end = t.end(s);
    const reached = steps.filter((x) => x.done);
    return { id: t.id, group: t.group, title: t.title, steps: reached, of: steps.length, end, next: end ? null : t.next(s), done: !!end };
  });
}
