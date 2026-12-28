// (3.1) 接手的人 (docs/3.1重抄做法.md 一、二): when one of the people of the first three chapters has gone (world/lives.js),
// somebody keeps the shop, the pass, the light. They grow old too, and somebody comes after them: another name, the same
// place. And the fourth of any line is the first over again, to the letter — name, title, the words you were told when
// you first met them. The book is near the end of its copy, and has stopped taking the trouble to change the names.
//
// They are not in NAMED (a save opened gets everyone in there): this is a table of their own, and they are put into
// s.npcs when their day comes: { …as anyone, heir: true, of (whose place), gen (1, 2, 3 …), since, until (the day) }.

import { DAYS_PER_YEAR, cnNum, dayAt } from '../core/calendar.js';
import { randInt } from '../core/rng.js';
import { NODES } from './map.js';
import { NAMED } from './npcs.js';
import { rumor } from './rumors.js';
import { LIVES, dueDay, inTheRoom, livesOf, noteYears } from './lives.js';
import { wangFamily } from '../content/lives.js';

/**
 * Each place: of (whose it was), title, post (what they do, as people say it: 「現在 ___ 的，是 …」), realm (0 凡人, 1 煉氣,
 * 2 築基: how long they keep it), start (how old the first of them is when it falls to them), kin: three of them, each
 * [name, gender, what is said of them, what you hear them say as you pass (the last of it is also what they remember, on
 * the back of their star: content/events/luoxing.js — unless there is a fifth word, for that)]. The fourth is the one
 * before all of them (NAMED[of]), and so round again.
 */
export const HEIRS = {
  // ── 北原 ──
  h_ming: {
    of: 'bing_sou', title: '守冰洞的人', post: '守冰洞', realm: 0, start: 10,
    kin: [
      ['冰兒', '女', '冰叟的曾孫女。鑿冰鑿得很有力氣，釣魚沒有耐心：一個時辰就要問一回，魚呢。', ['魚呢。', '冰說，今天有魚。冰會騙人。']],
      ['冰河', '男', '冰兒的兒子。從小聽著冰響長大，換了地方就睡不著。', ['噓。響了。', '今天的冰，比昨天厚一指。']],
      ['冰娘', '女', '冰河的女兒。去過一趟南邊，說那裡的水整年都是軟的，太嚇人了，就回來了。', ['軟的水，怎麼走路？', '站穩。這裡的水是好水。']],
    ],
  },
  h_bao: {
    of: 'huo_bao', title: '寒鐵堡堡主', post: '當堡主', realm: 0, start: 31,
    kin: [
      ['霍鐵衣', '女', '霍堡主的孫女。守過五年的夜，一根指頭也沒有少。管得寬，連堡裡的狗幾時睡都管。', ['狗怎麼還沒睡？', '第二班，去吃飯。']],
      ['霍守夜', '男', '霍鐵衣的兒子。名字是他娘取的。他從小就睡不夠。', ['名字是我娘取的，不是我。', '……我沒有睡著。']],
      ['霍小火', '女', '霍守夜的女兒。堡裡的炭盆，她不許人滅。她說人可以睡，火不可以。', ['誰把炭盆弄滅了？', '人可以睡，火不可以。']],
    ],
  },
  h_lang: {
    of: 'a_lan', title: '白狼部獵手', post: '背那張弓', realm: 0, start: 14,
    kin: [
      ['烏蘭', '女', '背著一張比她高的弓。腳邊跟著一隻白狼，她說是狗。', ['牠是狗。', '別摸。牠是狗，可是別摸。']],
      ['巴圖', '男', '烏蘭的姪子。力氣大，拉斷過三張弓。那張老的，他不敢用力。', ['這張弓，我不敢用力。', '輕一點。輕一點。']],
      ['薩仁', '女', '名字是月亮的意思。她夜裡打獵，白天睡覺，部裡的人一年見不到她幾回。', ['白天太亮了。', '我站著也睡得著。']],
    ],
  },
  // ── 西漠 ──
  h_sui: {
    of: 'lao_qin', title: '落日關戍卒', post: '點燧', realm: 0, start: 19,
    kin: [
      ['阿燧', '女', '七歲那年在沙子裡走丟了，看著燧上的火，自己走過來的。來了，就沒有走。', ['柴夠燒三十九天。', '別在牆根生火，柴有數的。']],
      ['阿烽', '男', '阿燧撿來的孩子，也是看著火走過來的。他說，那天他其實是想來偷柴。', ['今天燒的是胡楊。聞得出來嗎？', '我那天，其實是來偷柴的。']],
      ['阿柴', '女', '她把關上的每一根柴都數過，寫在牆上。牆上從前有別人刻的字，她繞開了寫。', ['三千六百一十二，三千六百一十三……', '別動那根，我數過了。']],
    ],
  },
  h_bei: {
    of: 'song_fuzi', title: '抄碑的書生', post: '抄碑', realm: 0, start: 24,
    kin: [
      ['程硯', '男', '中州書院的學生，奉命來勸老師回去。勸了三天，自己也留下來了。字寫得比老師好，他不敢說。', ['這一筆，先生是對的。', '墨別沾到那一行。']],
      ['程拓', '女', '程硯的女兒。不抄，只拓。她說抄會抄錯，拓不會。她爹說，所以我才要你抄。', ['拓不會錯。抄會。', '別靠著碑。']],
      ['程石', '男', '程拓的徒弟，跟了師父的姓。碑上寫的是什麼，他一個字也不問。他說，認得的人來了，自然會說。', ['寫的是什麼，我不知道。', '認得的人來了，自然會說。']],
    ],
  },
  h_deng: {
    of: 'liao_kong', title: '點燈的僧人', post: '點燈', realm: 0, start: 13,
    kin: [
      ['慧燈', '男', '點燈的小沙彌。經文記不住，燈一盞也沒有忘過。', ['四十六，四十七，四十八。', '……後面那一句，是什麼來著。']],
      ['慧明', '男', '慧燈的徒弟。從小怕黑，所以來點燈。', ['天黑以前，要點完。', '有燈，就不算黑。']],
      ['慧照', '男', '他數燈，每天從四十八倒著數。他說從一數起，總怕少一盞；倒著數，數到一，就是都在。', ['四十八，四十七……', '三，二，一。都在。']],
    ],
  },
  h_yi: {
    of: 'yue_niang', title: '月泉驛掌櫃', post: '開驛站', realm: 0, start: 17,
    kin: [
      ['月牙', '女', '月娘在沙海邊上撿來的孩子。煮麵不是溢出來，就是煮鹹了。驛站門口那盞燈，她一天也沒有忘記點。', ['麵又鹹了？', '喝水。喝水就不鹹了。']],
      ['月初', '女', '月牙的女兒。麵煮得好了，茶泡得不行。駝夫們說，這家驛站，總要缺一樣。', ['茶不好，麵好。吃麵。', '今天的麵，是真的好。']],
      ['月半', '女', '月初的姪女，生在十五。麵好，茶也好。駝夫們喝完，都說好像少了點什麼。', ['少了點什麼？……都說少了點什麼。', '燈還亮著呢。']],
    ],
  },
  h_tuo: {
    of: 'kang_tuotou', title: '康家駝隊領頭', post: '領駝隊', realm: 0, start: 36,
    kin: [
      ['康十三', '女', '康駝頭第十三個孫女，駝夫們叫她十三娘。一邊唱一邊點貨，唱錯一句，就從頭再點一遍。', ['沙海無邊——哎，唱錯了，從頭點。', '十二，十三。十三是我。']],
      ['康二十七', '男', '康十三的姪子。康家取名字，從他爺爺那一輩就懶了。', ['我前面還有二十六個。', '別問我叫什麼，問我排第幾。']],
      ['康小雨', '女', '沙海下雨的那一年生的。駝夫們說，帶著她走，水囊不會空。', ['水囊滿的。走。', '今天有雲，是我的。']],
    ],
  },
  // ── 南嶺 ──
  h_zhai: {
    of: 'yan_bo', title: '青竹寨寨老', post: '當寨老', realm: 0, start: 44,
    kin: [
      ['岩青', '女', '岩松的孫女。眉毛長得像她爺爺，說話像岩伯。寨子裡有人吵架，她眉毛一豎，就不吵了。', ['吵完了沒有？', '坐下說。']],
      ['岩禾', '男', '岩青的大兒子。田種得好，蘆笙吹得差。寨子裡的人求他別吹，他說，寨老不吹，誰吹。', ['我再吹一遍。', '別跑，還有一段。']],
      ['岩雨', '女', '生在一個下大雨的晚上。那天夜裡全寨的人都在谷口搬石頭，她說她是在石頭堆旁邊生的。', ['要下雨了，我聞得出來。', '石頭，還有沒有人會搬？']],
    ],
  },
  h_lie: {
    of: 'a_shan', title: '青竹寨獵戶', post: '進山打獵', realm: 0, start: 17,
    kin: [
      ['阿石', '男', '不愛射箭，愛吹笛子。山雞聽見他的笛子，會自己走過來看。寨子裡的人說，這也算打獵。', ['聽，牠過來了。', '別拿箭。拿笛子。']],
      ['阿木', '男', '阿石的兒子。箭射得準，話少得像沒有他這個人。', ['……', '嗯。']],
      ['阿竹', '女', '瘴林裡的每一條獸道她都認得。寨子裡的小孩問她怕不怕，她說：怕。怕的人才回得來。', ['怕，就走中間。', '那條路，今天不能走。']],
    ],
  },
  h_gu: {
    of: 'a_luo', title: '百藥鋪的養蠱人', post: '搗藥', realm: 1, start: 27,
    kin: [
      ['阿蕎', '女', '阿蘿的徒弟。搗藥太用力，藥臼換過三個。她的蠱是自己挑的，一隻白色的蠶，整天在睡。', ['輕一點……唉，又破了。', '牠在睡。牠一直在睡。']],
      ['阿芷', '女', '阿蕎的徒弟。膽子小，挑的蠱也小，是一隻螞蟻。她說牠很勇敢的。', ['小心腳下，牠在散步。', '牠很勇敢的。……是真的。']],
      ['阿苓', '男', '百藥鋪頭一個男的養蠱人。寨子裡的老人搖了三年的頭，後來自己生了病，就不搖了。', ['哪裡不舒服？', '搖頭的，先排後面。']],
    ],
  },
  h_ling: {
    of: 'han_san', title: '嶺口的引路人', post: '在嶺口指路', realm: 0, start: 36,
    kin: [
      ['韓小滿', '女', '韓三從瘴林裡背上來的孩子，膽子比他大十倍。她帶路，哪裡停、哪裡不許回頭，說得清清楚楚；沒聽的人，她也背過幾個上來。', ['過了第三棵樹，不許回頭。', '聽見有人叫你，別答應。']],
      ['韓立秋', '男', '小滿背上來的孩子。他說這間木屋裡的人，都是這麼來的。', ['屋裡有熱水。', '我也是這麼來的。']],
      ['韓霜降', '女', '立秋背上來的孩子。背上來的時候，手裡還抓著一隻毒蛛，死的。', ['看見藍的霧，就趴下。', '死的。我手裡那隻，是死的。']],
    ],
  },
  // ── 東荒 ──
  h_chun: {
    of: 'sun_zg', title: '回春堂掌櫃', post: '看著回春堂', realm: 0, start: 27,
    kin: [
      ['阿椿', '男', '一張圓臉。藥認得全，帳一塌糊塗。鎮上的人賒了藥，都是自己替他記帳。', ['帳先記著。……記在哪裡了？', '凝氣草、止血草，都收——']],
      ['阿楝', '女', '阿椿的女兒。藥認得全，帳也算得清。鎮上的人說，回春堂頭一回兩樣都有。', ['一進一出，剛好。', '沒有錢，就先欠著。寫這裡。']],
      ['阿柏', '男', '阿楝的兒子。給人抓藥，總要多抓一味甘草。他說，藥太苦了，人會不想好。', ['加一味甘草。', '藥太苦，人會不想好。']],
    ],
  },
  // (王二's grandson, home from the sea: only the one of him, and he has a year of his own to go — LIVES)
  a_tu: {
    of: 'song_he', title: '清虛觀的道人', post: '守觀', realm: 1, start: 46, once: true,
    kin: [['阿土', '男', '王二的孫子。十八歲那年出海去找一個人，找了很多年，回來在清虛觀掃地。他說，他爺爺小時候在這裡偷過桃。', ['掃完了。又落了。', '這棵樹的桃，偷來的最甜。']]],
  },
  h_guan: {
    of: 'song_he', title: '清虛觀的道士', post: '守觀', realm: 1, start: 13,
    kin: [
      ['清風', '男', '清虛觀掃地的人。掃到一半會坐在台階上睡著，每一回都是第三級。', ['……沒睡。', '第三級，最好坐。']],
      ['明月', '女', '清風收的徒弟。師父叫清風，她就說自己叫明月。本名叫什麼，她不肯說，說太土了。', ['我說叫明月，就是明月。', '葉子掃到左邊。左邊。']],
      ['聽泉', '男', '路過，喝了一口井水，就留下來了。他說他不信神，只信這口井。', ['井水，甜的。', '不求什麼，喝一口就好。']],
    ],
  },
  // ── 中州 ──
  h_sg: {
    of: 'shangguan_jin', title: '上官家當家', post: '管上官家的帳', realm: 2, start: 24,
    kin: [
      ['上官珩', '男', '上官瑾的姪孫。上官家頭一個暈船的當家。他說，他在岸上算帳，算得比船快。', ['在岸上說。別上船。', '這筆帳，船知道嗎？']],
      ['上官瑜', '女', '上官珩的女兒。不暈船，暈帳本。', ['這一頁，是誰寫的？', '船來了。好，帳明天再看。']],
      ['上官珞', '女', '她把帳房的算盤全都換了新的，只有一把沒有換：少一顆珠子的那一把。', ['這把不換。', '少一顆，剛好。']],
    ],
  },
  h_xie: {
    of: 'xie_xuanlang', title: '謝家當家', post: '當謝家的家', realm: 2, start: 23,
    kin: [
      ['謝無咎', '男', '謝玄朗的曾孫。出門不帶隨從，在東市吃麵要排隊。臨江城的人到現在還不習慣。', ['今天的麵，排了半個時辰。', '別行禮，後面的人要走。']],
      ['謝無憂', '女', '謝無咎的姪孫女。她把謝家的大門拆了一扇，說這樣進出方便。', ['門拆了，風就進來了。', '有話就在這裡說。']],
      ['謝無妄', '男', '書讀得多，話說得慢。謝家從前欠的帳，他一筆一筆在還，已經還到曾祖那一輩了。', ['這一筆，是曾祖欠的。', '慢慢還。']],
    ],
  },
  // ── 海上 ──
  h_mao: {
    of: 'shigu', title: '鯨落的拾骨人', post: '鋸骨頭', realm: 1, start: 22,
    kin: [
      ['阿錨', '女', '生下來就聽不見。她把手掌按在骨頭上聽；跟人說話用寫的，一筆都不肯多寫。', ['（她把手掌按在骨頭上。）', '（她敲了兩下，等了一會兒，又敲了兩下。）'], '原來聲音是癢的。'],
      ['阿槳', '男', '阿錨教出來的。他聽得見，可是總要把耳朵堵起來，才去聽骨頭。他說，不然太吵了。', ['等一下，我把耳朵堵上。', '它今天話多。']],
      ['阿舵', '女', '她來的那一年，又有一條鯨魚沉在這裡。她說，牠是來找前面那一條說話的。', ['牠們在說話。', '鋸輕一點。']],
    ],
  },
  h_ta: {
    of: 'deng_sou', title: '守燈人', post: '守燈', realm: 1, start: 19,
    kin: [
      ['阿汐', '女', '望潮城長大的姑娘。從前天天坐在燈塔的窗台上畫船。後來燈塔沒有人了，她就順手把燈點了。', ['那條船，帆補過三回。', '今晚起霧，早點點燈。']],
      ['阿礁', '男', '他爹的船，是看著這盞燈回來的。他說他來還一年的油錢，還著還著，就還成了一輩子。', ['還差一年的油錢。', '看見燈了吧？看見就好。']],
      ['阿帆', '女', '她接著在燈塔的牆上畫船，畫滿了，就刷白了從頭再畫。最底下那一層，她沒有刷。', ['又畫滿了。', '最底下那一層，不刷。']],
    ],
  },
};

/** Which of them this is: 1, 2, 3 are the three of `kin`; the fourth is the one before all of them; then round again. */
export const LINE = 4;
/** Is this one the first of that place over again, to the letter? */
export const sameAgain = (n) => !!n?.heir && !HEIRS[n.id]?.once && n.gen % LINE === 0;

/** Name, gender, and what is said of the gen-th to keep a place. */
export function kinOf(id, gen) {
  const H = HEIRS[id];
  const k = (gen - 1) % LINE;
  if (!H.once && k === LINE - 1) {
    const d = NAMED[H.of];
    return { name: d.name, gender: d.gender, title: d.title, bio: typeof d.bio === 'function' ? d.bio({ day: 0 }) : d.bio };
  }
  const [name, gender, bio] = H.kin[H.once ? 0 : k];
  return { name, gender, title: H.title, bio };
}

/** What is heard of them as you pass (world/people.js); the fourth says nothing that the first did not. */
export const saysOf = (n) => {
  const H = n?.heir && HEIRS[n.id];
  return H ? H.kin[H.once ? 0 : (n.gen - 1) % LINE]?.[3] : null;
};

/** What is on the back of their star, when they have gone (the fourth: null — it is the first one's, to the letter). */
export function starBack(id, gen) {
  const H = HEIRS[id];
  const k = H?.once ? 0 : (gen - 1) % LINE;
  const who = H?.kin[k];
  return who ? who[4] || who[3][who[3].length - 1] : null;
}

/** What the people page (and the first look at them) says of anyone of the story. */
export const bioOf = (n, s) => {
  const bio = n.heir ? kinOf(n.id, n.gen).bio : NAMED[n.id]?.bio;
  return (typeof bio === 'function' ? bio(s) : bio) || '';
};

/** How old they grow, by realm (years): somewhere in here. */
const SPAN = [[66, 82], [106, 119], [196, 218]];

/** Who keeps that place now: the one it was named for, or whoever came after (null: nobody). */
export function whoNow(s, id) {
  if (s.npcs[id]?.alive) return s.npcs[id];
  // (阿土 came after 松鶴 himself: whoever keeps that temple)
  for (const h of heirsOf(HEIRS[id]?.of || id)) if (s.npcs[h]?.alive) return s.npcs[h];
  // (林塵, if it is he who keeps the lamp: world/lives.js goes)
  const lin = s.npcs.lin_chen;
  return id === 'deng_sou' && lin?.alive && lin.of === id ? lin : null;
}
const heirsOf = (id) => Object.keys(HEIRS).filter((h) => HEIRS[h].of === id);
/** What to call them: whoever keeps that place now (nobody: the one it was named for). */
export const nameNow = (s, id) => (whoNow(s, id) || NAMED[id]).name;
/** Is it still the one the place was named for? */
export const stillThere = (s, id) => !!s.npcs[id]?.alive;
export const ta = (n) => (n?.gender === '女' ? '她' : '他');

/**
 * Somebody takes a place over: the first after the one it was named for, or the next of them. after: whose hands they have
 * it from, if not the one it was named for (阿土's, at 清虛觀); met: you were introduced (you had come to say goodbye);
 * empty: nobody was there to hand it to them.
 */
export function heirComes(s, id, { after = null, met = false, empty = false, warm = 0 } = {}) {
  const H = HEIRS[id];
  const last = s.npcs[id];
  if (last?.alive) return last;
  const gen = (last?.gen || 0) + 1;
  const before = last || s.npcs[after || H.of];
  const who = kinOf(id, gen);
  // (a child is let have a place by someone; a place nobody left them, they came to on their own two feet)
  const age = gen > 1 ? randInt(s, 24, 36) : empty ? Math.max(H.start, 22) : H.start;
  const born = s.day - age * DAYS_PER_YEAR - randInt(s, 0, DAYS_PER_YEAR - 1);
  const n = {
    id,
    name: who.name,
    title: who.title,
    gender: who.gender,
    born,
    realm: H.realm,
    stage: H.realm ? randInt(s, 1, H.realm === 1 ? 6 : 2) : 0,
    loc: before?.wentAt || before?.loc || NAMED[H.of].loc,
    alive: true,
    met,
    favor: Math.max(0, Math.floor((before?.favor || 0) / (gen === 1 ? 3 : 2)) + warm),
    named: true,
    heir: true,
    of: H.of,
    gen,
    since: s.day,
    until: born + randInt(s, ...SPAN[H.realm]) * DAYS_PER_YEAR,
  };
  if (empty) n.empty = true;
  s.npcs[id] = n;
  return n;
}

/** One of them has grown old: somebody else keeps the place. Known, you hear of it; known well, they are remembered. */
function turn(s, id) {
  const L = livesOf(s);
  const n = s.npcs[id];
  const place = NODES[n.loc]?.name || '';
  n.alive = false;
  n.diedDay = s.day;
  n.wentAt = n.loc;
  (L.kin ||= {})[id] = [...(L.kin[id] || []), n.name].slice(-12);
  if (n.met && n.favor >= 10) (L.past ||= []).push({ id, name: n.name, title: n.title, gen: n.gen, day: s.day, favor: n.favor, at: n.loc });
  const next = heirComes(s, id);
  if (!n.met) return;
  const age = cnNum(Math.floor((s.day - n.born) / DAYS_PER_YEAR));
  rumor(s, `${place}的${n.name}走了，${age}歲。現在${HEIRS[id].post}的，是${next.name}。`, 'life', id);
  noteYears(s, 'turn', id, { name: n.name, next: next.name });
}

/** (阿土 comes home to 清虛觀 in the spring of 三〇九〇) */
export const TEMPLE_DAY = dayAt(78, 3, 1);

/** 阿土, home: what you gave him once is with him yet (content/events/years3.js yr_atu). */
function atuHome(s) {
  const A = s.vars.atu;
  const gift = A?.met != null ? A.gift : null;
  const favor = { disciple: 60, manual: 40, walk: 35, word: 30, stones: 25 }[gift] || (A?.met != null ? 25 : 0);
  const n = heirComes(s, 'a_tu', { met: A?.met != null });
  Object.assign(n, { born: dayAt(32, 2, 1), favor, stage: gift === 'disciple' || gift === 'manual' ? 8 : 4, loc: 'qingxu_temple' });
  // (he has a last year of his own: world/lives.js)
  delete n.until;
  if (taught(s)) n.realm = 2;
  if (n.realm === 2) n.stage = 0;
  rumor(s, '清虛觀來了一個掃地的道人，黑黑瘦瘦，說是王二的孫子。問他這些年去了哪裡，他說，去海上找一個人。問他找到沒有，他笑笑，接著掃地。', 'arc', 'a_tu');
}
/** Did you give 阿土 what it takes to reach 築基 (taken as your disciple, or a manual put in his hands)? */
export const taught = (s) => s.vars.atu?.met != null && ['disciple', 'manual'].includes(s.vars.atu.gift);

/**
 * A day of it (world/lives.js livesDay): the old among them go, the next take over; the temple has someone in it again from
 * 三〇九〇 on; and a place left empty by an earlier story (the night of the blood moon) finds somebody, at about the time the
 * one it was named for would have gone.
 */
export function heirDays(s) {
  for (const id of Object.keys(HEIRS)) {
    const n = s.npcs[id];
    if (n?.alive && n.until != null && s.day >= n.until && !inTheRoom(s, id)) turn(s, id);
  }
  const L = livesOf(s);
  const quiet = L.since > dayAt(52) + 30 ? L.since + 180 : 0;
  if (s.day < quiet) return;
  if (s.day >= TEMPLE_DAY && !s.npcs.a_tu && !s.npcs.h_guan) {
    if (wangFamily(s)) atuHome(s);
    else if (!s.npcs.song_he?.alive) heirComes(s, 'h_guan', { empty: true });
  }
  for (const [id, x] of Object.entries(LIVES)) {
    const h = typeof x.heir === 'function' ? x.heir(s) : x.heir;
    if (!h || s.npcs[h] || s.npcs[id]?.alive || L.gone[id] || !s.npcs[id]) continue;
    if (id === 'song_he' || id === 'a_tu') continue; // (the temple, above)
    if (s.day >= dueDay(s, id) + 90) heirComes(s, h, { empty: true });
  }
}
