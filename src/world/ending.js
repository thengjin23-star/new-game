// 第一章的結局 (0.17): when you cross the great river at 白鶴渡, what became
// of you, and of those whose lives ran alongside yours in 東荒 — told from
// the marks your choices left (flags, favor, who lives), not from a script,
// so a quick crossing reads differently from a slow one. And, once the
// system is whole enough (五級), the next stroke the 命簿 has written for
// each of the named (命簿殘影).

import { FRAGMENT_TOTAL } from '../content/fragments.js';
import { ORIGINS } from '../core/state.js';
import { realmLabel, age } from '../core/cultivation.js';
import { ago, cnCount, DAYS_PER_YEAR, dayAt } from '../core/calendar.js';
import { FEATS } from './feats.js';
import { pageEnd } from './page.js';
import { npcAge } from './npcs.js';
import { yearWords, YAN_JIU_LEFT_3060 } from './tianqing.js';
import { huFox, huWhole } from './foxnight.js';
import { dayanOf, endWay } from './dayan.js';
import { yanEndOf } from './yanjiu.js';

const f = (s, k) => !!s.flags[k];
const npc = (s, id) => s.npcs[id] || {};
const has = (s, id) => (s.player.items[id] || 0) > 0;

/** Is a chapter's ending up (the world waits behind it: ui/app.js — idle, paused, the layer shown)? */
export const endingOpen = (s) => !!(s?.flags?.chapter1_ending || s?.flags?.chapter2_ending || s?.flags?.chapter3_ending);

/** You, in a line or two. */
export function chapterSelf(s) {
  const p = s.player;
  const years = Math.max(1, Math.round(s.day / DAYS_PER_YEAR));
  const li = Math.round((s.world?.walked || 0) / 1000);
  const kills = Object.values(s.vars.kills || {}).reduce((a, b) => a + b, 0);
  const feats = Object.keys(s.vars.feats || {}).length;
  return {
    line: `${p.name}，${ORIGINS[p.origin]?.name || ''}。${Math.floor(age(s))} 歲，${realmLabel(p)}。`,
    more: `在東荒 ${years} 年，走了 ${li} 里路，打倒 ${kills} 個對手，得了 ${feats} / ${FEATS.length} 個成就。`,
  };
}

/** What became of each of them: [who, how it stands] — those the story was about, and those you came to know. */
export function chapterFates(s) {
  const out = [];
  // 林塵: the one the heavens favour
  {
    const L = npc(s, 'lin_chen');
    const gone = !L.loc;
    const where = gone ? '去了中州' : L.loc === 'qingyun_sect' ? '是青雲宗的親傳弟子' : '還在青石鎮，手上那枚黑戒指，你一直沒看懂';
    let bond = '';
    if (has(s, 'lin_jade')) bond = '他的玉佩在你腰間：遇上麻煩，就去找他。';
    else if (f(s, 'lin_grudge') || L.favor <= -30) bond = '他記得你——那年林家門前，誰笑得最大聲。';
    else if (L.favor >= 30) bond = '你們是朋友。';
    else if (!L.met) bond = '你們沒說過幾句話。';
    out.push(['林塵', `${where}。${bond}`]);
  }
  // 蘇清瑤: the one living it twice
  {
    const S = npc(s, 'su_qingyao');
    let line;
    if (!S.met) line = '一個你沒說過話的白衣女修。後來聽說，她去了中州。';
    else if (f(s, 'su_farewell')) line = '重活一世的人。臨走前她說：「中州見。這一世，我們都要活過血月。」';
    else if (f(s, 'su_rival_end') || f(s, 'su_rival') || f(s, 'su_enemy')) line = '你們在古戰場結了樑子。她說：「中州見。到時候，我們再算。」';
    else if (f(s, 'su_left')) line = '去了中州。她總是知道會發生什麼，只是很少說。';
    else line = '還在落霞坊市的茶樓上，攤著一卷古經。她說話總是留半句。';
    out.push(['蘇清瑤', line]);
  }
  // 松鶴道人: the first who taught you
  {
    const H = npc(s, 'song_he');
    let line;
    if (f(s, 'songhe_zhuji') && H.alive) line = '時隔六十年，築基了。他在清虛觀的老松旁，又種了一棵松。';
    else if (!H.alive) line = has(s, 'book_songhe') || f(s, 'legacy_taken') ? '坐化了。他的手札在你這裡：「想做的事，就去做。想見的人，就去見。」' : '坐化了。清虛觀的老松，一夜之間落光了針葉。';
    else if (f(s, 'songhe_saved')) line = '吃了你給的壽元果，還在等下一次衝關。';
    else line = '還在清虛觀裡。你每次回去，他都要你陪他喝一壺茶。';
    out.push(['松鶴道人', line]);
  }
  // 王二: the friend from before all this
  {
    const W = npc(s, 'wang_er');
    let line;
    if (!W.alive) line = '走了。';
    else if (f(s, 'wanger_married')) line = `娶了翠花${s.day >= 2 * DAYS_PER_YEAR + 60 ? '，有了兒子王小石' : ''}。他說你什麼時候回來，豆花都管夠。`;
    else line = '還在青石鎮的豆花攤上，絮絮叨叨地說著鎮上的事。';
    out.push(['王二', line]);
  }
  // 胡三娘: only if you crossed paths
  if (npc(s, 'hu_sanniang').met) {
    let line;
    if (f(s, 'fox_revenged')) line = '你把她賣給了青雲宗；她拿走了你十年的壽元。算是兩清。';
    else if (f(s, 'fox_betrayed')) line = '你把她賣給了青雲宗。狐仙廟的燈，再也沒亮過。';
    else if (f(s, 'fox_attacked')) line = '你們動過手。狐仙廟的燈，從此只在別人經過時亮。';
    else if (f(s, 'fox_fled')) line = '逃出了東荒。走之前，對你眨了一下眼睛。';
    else if (f(s, 'fox_protected')) line = '你在狐仙廟前替她擋下了青雲宗的弟子。月圓的晚上，廟裡的燈還亮著。';
    else line = `狐仙廟裡修行${ago(s, 300)}年的狐妖。她的事，還沒有結果。`;
    out.push(['胡三娘', line]);
  }
  return out;
}

// ── (1.3) 第二章「中州」, done (the finger on 玉指峰 seen to: content/events/finale.js) ──

/** What the night came to for one of 東荒's people (world/night.js reckon), in a few words. */
const NIGHT_WORDS = { safe: '那一夜在江這邊，平安', fine: '熬過了那一夜', hurt: '那一夜受了傷，人還在', dead: '沒有熬過那一夜' };
const NIGHT_PEOPLE = [['wang_er', '王二一家'], ['sun_zg', '孫掌櫃'], ['song_he', '松鶴道人'], ['hu_sanniang', '胡三娘'], ['shen_qingge', '沈家'], ['zhao_hu', '趙虎'], ['qian_banxian', '錢半仙']];

/** You, as the second chapter leaves you. */
export function chapter2Self(s) {
  const p = s.player;
  const since = Math.max(0, s.day - (s.vars.zz_first ?? s.day));
  const years = Math.max(1, Math.round(since / DAYS_PER_YEAR));
  const feats = Object.keys(s.vars.feats || {}).length;
  return {
    line: `${p.name}，${Math.floor(age(s))} 歲，${realmLabel(p)}。`,
    more: `在中州 ${years} 年。命簿上，你改過 ${wetCount(s)} 個人的那一行。得了 ${feats} / ${FEATS.length} 個成就。`,
  };
}

/** 葉孤寒, as his house has him now ((3.1) from 三〇六〇 the sword of it is his: world/onward.js). */
const swordOf = (Y) => `天劍宗的${Y.title === '天劍宗掌劍人' ? '掌劍人' : '劍子'}。`;

/** What became of each of them, after the night and the peak: [who, how it stands]. */
export function chapter2Fates(s) {
  const out = [];
  const n = s.vars.night;
  const fates = n?.fates || {};
  // 東荒's people, as the night left them (those you came to know)
  for (const [id, name] of NIGHT_PEOPLE) {
    const F = fates[id];
    if (!F || !npc(s, id).met) continue;
    out.push([name, `${NIGHT_WORDS[F.fate]}。${F.fate !== 'dead' && WET[id]?.(s) ? '命簿上這一行，是你改過的。' : ''}`]);
  }
  // 林塵
  const L = npc(s, 'lin_chen');
  if (L.met) {
    const night = fates['helper:lin_chen'];
    out.push(['林塵', !L.alive ? (L.nightTorn ? '血月那一夜，守在青石鎮口，沒有退。' : '死在了天劍宗山門外。') : night ? `血月那一夜，他回了青石鎮${night.fate === 'hurt' ? '，帶著一身傷回來' : ''}。他說：「我答應過的。」` : '在中州。他手上那枚黑戒指，你一直沒看懂。']);
  }
  // 蘇清瑤
  const S = npc(s, 'su_qingyao');
  if (S.met) {
    const F = fates.su_qingyao;
    out.push(['蘇清瑤', !S.alive ? (S.nightTorn ? '她那一行舊的字，留了下來。' : '不在了。') : F ? (F.with === 'you' ? '那一夜，你上了峰頂，她不是一個人。她那一行舊的字，淡得快看不見了。' : '那一夜，葉孤寒在觀星台上陪著她。') : '重活一世的人。這一世，她活過了血月。']);
  }
  // 葉孤寒
  const Y = npc(s, 'ye_guhan');
  if (Y.met && Y.alive) out.push(['葉孤寒', f(s, 'finger_sealed') ? `${swordOf(Y)}玉指峰頂那一池合上的墨，他帶著師弟們守著。` : f(s, 'finger_destroyed') ? `${swordOf(Y)}門規碑上那一條「指在一日，劍不入鞘」——劍，可以入鞘了。` : swordOf(Y)]);
  // 衛長庚
  if (npc(s, 'wei_changgeng').met || f(s, 'wei_beaten')) {
    out.push(['衛長庚', f(s, 'finger_destroyed') ? '留在玉指峰頂，看著風把那捧灰吹乾淨。' : f(s, 'finger_sealed') ? '把監正的印放在池邊，一個人下了山。欽天監散了。' : f(s, 'finger_thrown') ? '還是欽天監的監正。聽說他常常一個人笑：有人替他把一件事做完了。' : f(s, 'finger_taken') ? '還是欽天監的監正，只是不再上峰。' : '官復原職。']);
  }
  // the sky over 東荒
  if (n?.done) out.push(['東荒', `那一夜，東荒的紙上落了 ${n.total} 筆。${s.vars.night_crack === 'open' ? '天上那道縫沒有合上，夜裡看得見一道紅痕。' : '天上那道縫合上了。'}`]);
  return out;
}

/** The chapter's last line: as the finger was left (what is to come). */
export function chapter2Next(s) {
  if (f(s, 'finger_destroyed')) return '天外，那隻少了一根指頭的手，停了下來。';
  if (f(s, 'finger_sealed')) return '玉指峰頂，一池合上的墨。天外，那隻手在等。';
  if (f(s, 'finger_thrown')) return '你手腕上那一點紅，在歸墟洗掉了。天外，那隻手握了一下拳。';
  if (f(s, 'finger_taken')) return '你的手腕上有一點紅，洗不掉。天外，那隻手轉了過來。';
  return '月亮還會紅。下一頁，不知道輪到哪裡。';
}

/** The system, as it stands at the end of the chapter. */
export function chapterSystem(s) {
  const frags = (s.sys.frags || []).length;
  return {
    line: `問道系統 ${s.sys.lv} 級・天機殘頁 ${frags} / ${FRAGMENT_TOTAL}`,
    truth: f(s, 'sys_awakened')
      ? '它想起了自己的名字：玄微。你墜崖那天本該死去，是它讓你活了下來——從那天起，命簿上你那一頁，是空白的。'
      : '它還沒想起自己是誰。',
  };
}

// ── (2.3) 第三章「無盡海」, done: your page settled at 歸墟's bottom, and you up out of it (content/events/xu.js;
// docs/2.3歸墟做法.md 六) ──

/** How your page ended, as the chapter tells it (墨色的你 brought down first, or not). */
function pageSaid(s) {
  const E = pageEnd(s);
  if (!E) return '';
  if (E.how === 'wash') return '你在墟底打倒了墨色的你，走進了天河最後的水。你那一頁的墨，洗掉了。';
  if (E.how === 'write') {
    return E.who === 'su'
      ? '你在墟底打倒了墨色的你，用那根手指蘸著墨，給蘇清瑤寫了下一頁。你自己那一頁，留著。'
      : '你在墟底打倒了墨色的你，用那根手指蘸著墨，在自己那一頁寫了一行：「一介散修。」';
  }
  return s.vars.xu?.beat != null ? '你在墟底打倒了墨色的你，又伸手把它收了回來。你那一頁，留著。' : '墟底那個墨色的你，你沒有跟它動手。你伸出手，把那一頁留了下來。';
}

/** You, as the third chapter leaves you. */
export function chapter3Self(s) {
  const p = s.player;
  const since = Math.max(0, s.day - (s.vars.wh_first ?? s.day));
  const years = Math.max(1, Math.round(since / DAYS_PER_YEAR));
  const feats = Object.keys(s.vars.feats || {}).length;
  return {
    line: `${p.name}，${Math.floor(age(s))} 歲，${realmLabel(p)}。`,
    more: `在海上 ${years} 年。得了 ${feats} / ${FEATS.length} 個成就。`,
    page: pageSaid(s),
  };
}

/** 林塵 and 葉孤寒's three fights, as far as they have gone (the third: 三〇四〇年九月十五). */
function duelsSaid(s, who) {
  const d3 = s.vars.duel3;
  if (d3) {
    if (s.flags.lin_ring_thrown || s.flags.duel3_hand) return who === 'lin' ? '與葉孤寒三戰，打完了。他說，第三場是他們自己打的。' : '與林塵三戰，打完了。第三個字的地方，墨洇開了。';
    if (who === 'ye') return '與林塵三戰，一勝、一負、一平，三個字都寫上了。';
    return { lin: '與葉孤寒三戰，打完了。第三戰他贏了，卻沒有笑。', ye: '與葉孤寒三戰，打完了。第三戰，葉孤寒的劍停在了他的喉嚨前面。', draw: '與葉孤寒三戰，打完了：兩柄劍，同時停在了對方的喉嚨前面。' }[d3] || '與葉孤寒三戰，打完了。';
  }
  if (s.vars.duel === 'lin_dead') return '';
  if (f(s, 'duel2_done')) return `${who === 'lin' ? '他和葉孤寒' : '他和林塵'}還有一戰：三〇四〇年九月十五，鶴歸渡的江邊。`;
  if (f(s, 'duel_done')) return `${who === 'lin' ? '他和葉孤寒' : '他和林塵'}還有兩戰。`;
  return '';
}

/** 玉指峰那一夜 (world/finger.js), as 葉孤寒 came out of it. */
const YZ_HELD = {
  together: '玉指峰那一夜，你們一起守到了天亮。',
  thrown: '玉指峰那一夜，你被掀下了峰頂；他一個人守到天亮，劍斷了半截。',
  alone: '玉指峰那一夜，他一個人守到天亮，劍斷了半截，左手抬不起來。',
};

/** 阿土, 王二's grandson: what you gave him when he came out to sea to find you (content/events/years3.js yr_atu). */
const ATU_GOT = {
  disciple: '他的孫子阿土，叫你師父。',
  manual: '他的孫子阿土，揣著你抄給他的功法，自己走了。',
  stones: '他的孫子阿土，拿著你給的一袋靈石，笑起來跟他一模一樣。',
  word: '他的孫子阿土，記著你說的一句話。',
  walk: '他的孫子阿土，跟你沿著海岸走了十天，然後自己走了。',
};

/** What became of each of them, as the third chapter leaves them (those you came to know): [who, how it stands]. */
export function chapter3Fates(s) {
  const out = [];
  // (taken on the night of the blood moon, or otherwise gone)
  const gone = (N, torn = '沒有熬過血月那一夜。') => (N.nightTorn ? torn : '不在了。');
  // 蘇清瑤: her page ran out in 3022
  const S = npc(s, 'su_qingyao');
  if (S.met) {
    out.push(['蘇清瑤', !S.alive ? gone(S, '她那一行舊的字，留了下來。')
      : f(s, 'su_next_page') ? '她那一頁寫到三〇二二年，就沒有了。後面多了一頁，字跡不是那隻手的。她沒有問你寫了什麼。'
        : f(s, 'su_home') ? '落霞坊市的茶樓，如今是她的。她的書，沒有人猜得到結局。'
        : f(s, 'su_at_sea') ? '她跟你出了海。望潮城的碼頭上，多了一個看海的女子。'
          : f(s, 'su_free') ? '她沒有下一頁了。她說，她從來沒有這麼想睡覺過。'
            : '重活一世的人。這一世，她活過了血月。']);
  }
  // 林塵
  const L = npc(s, 'lin_chen');
  if (L.met) {
    const ring = f(s, 'lin_ring_thrown') && !s.vars.duel3 ? '那枚黑戒指，扔進了大江。' : '';
    out.push(['林塵', !L.alive ? (L.nightTorn ? '血月那一夜，守在青石鎮口，沒有退。' : '死在了天劍宗山門外。') : `${ring}${duelsSaid(s, 'lin') || '在中州。'}`]);
  }
  // 葉孤寒: 玉指峰那一夜, and the third fight
  const Y = npc(s, 'ye_guhan');
  if (Y.met) {
    const held = YZ_HELD[s.vars.finger?.held] || (f(s, 'finger_sealed') ? '玉指峰頂那一池合上的墨，他帶著師弟們守著。' : f(s, 'finger_destroyed') ? '門規碑上那一條「指在一日，劍不入鞘」——劍，可以入鞘了。' : '');
    out.push(['葉孤寒', !Y.alive ? '不在了。' : `${held}${duelsSaid(s, 'ye')}` || swordOf(Y)]);
  }
  // 衛長庚: the finger, and after
  if (npc(s, 'wei_changgeng').met || f(s, 'wei_beaten')) {
    const W = npc(s, 'wei_changgeng');
    const went = s.vars.finger?.wei;
    out.push(['衛長庚', W.alive === false ? '不在了。'
      : f(s, 'finger_thrown') ? (f(s, 'wei_taken_talk') ? '他求你的那件事，你做完了：那根手指，扔進了歸墟。聽說他常常一個人笑。' : '那根手指，你扔進了歸墟。聽說他常常一個人笑：有人替他把一件事做完了。')
        : f(s, 'finger_taken') ? (f(s, 'wei_taken_talk') ? '他說過：把它扔下去。那根手指，還在你身上。' : '還是欽天監的監正，只是不再上峰。')
          : f(s, 'finger_destroyed') ? (went === 'jingluo' ? (f(s, 'wei_jl_met') ? '他在鯨落，看著墨往東漂。他說，只有歸墟洗得掉。' : '有人在東邊的海上見過他：站在一條鯨魚的骨頭上，看著海。') : '留在玉指峰頂，看著風把那捧灰吹乾淨。')
            : f(s, 'finger_sealed') ? (went === 'wangchao' ? (f(s, 'wei_wc_met') ? '在望潮城的酒肆裡喝酒。兩百年來，他第一回不知道明天會怎麼樣。' : '聽說他去了海邊的望潮城，在酒肆裡喝酒。') : '把監正的印放在池邊，一個人下了山。')
              : f(s, 'finger_court') ? '官復原職。' : '欽天監的監正。']);
  }
  // 王二, and his grandson 阿土
  const W2 = npc(s, 'wang_er');
  if (W2.met) {
    const A = s.vars.atu;
    // ((3.1) and he has grown old himself, and gone)
    const over = npc(s, 'a_tu').alive === false;
    const atu = A?.met != null ? (over && A.gift === 'disciple' ? '他的孫子阿土，叫過你師父。' : ATU_GOT[A.gift] || '') : A?.left != null ? '他的孫子阿土出海來找過你，在望潮城的碼頭上等了四個月，沒有等到。' : '';
    out.push(['王二一家', `${W2.alive ? (f(s, 'wanger_married') ? '王二還在青石鎮。豆花管夠。' : '王二還在青石鎮的豆花攤上。') : W2.nightTorn ? '王二沒有熬過血月那一夜。' : '王二過完了他的一生。'}${atu}`]);
  }
  // 錢半仙
  const Q = npc(s, 'qian_banxian');
  if (Q.met) {
    out.push(['錢半仙', f(s, 'banxian_book') ? '八十歲，走了。他的最後一本書在你這裡：一條船跟著天河掉了下來，船頭站著一個撐竿的。'
      : f(s, 'banxian_gone') ? '八十歲，走了。茶樓的夥計替他收著一本書，說是給一個人的。'
        : !Q.alive ? gone(Q) : f(s, 'banxian_past') ? '還在落霞坊市的茶樓上說書。他說了五十年，第一次有人信。' : '還在落霞坊市的茶樓上說書。']);
  }
  // 趙虎: 橫死街頭，無人收屍 — as it came to be
  const Z = npc(s, 'zhao_hu');
  if (Z.met) {
    out.push(['趙虎', {
      old: '他走在自己的床上，豆花攤的人替他送了終。',
      buried: '死在他從前收保護費的那條街角。收屍的是你。',
      street: '死在他從前收保護費的那條街角。屍首在街上躺了一天，沒有人去收。',
      saved: '那一夜你在街角，攔下了那一刀。他還活著。',
    }[s.vars.zhao_end] || (!Z.alive ? gone(Z) : f(s, 'zhao_changed') ? '還在青石鎮推磨。' : '還在青石鎮。')]);
  }
  // 燈叟: the name he threw into the sea
  if (npc(s, 'deng_sou').met) {
    const D = npc(s, 'deng_sou');
    const over = D.alive === false;
    out.push(['燈叟', (over ? `${cnCount(npcAge({ day: D.diedDay ?? s.day }, D))}歲，走了。` : '') + (f(s, 'dengsou_name_read') ? `${ago(s, 300)}年前，有人這麼叫過他。他把那枚貝殼，放進了燈座底下。`
      : f(s, 'dengsou_name_done') ? (f(s, 'dengsou_name_sea') ? `他的名字，你替他扔回了海裡。他花了${ago(s, 300)}年，才把它忘掉。` : '他的名字，你替他收著。他說，不會有問你要的那一天。')
        : f(s, 'dengsou_story') ? `${over ? '' : '還在燈塔底下。'}他也被寫過：他在秘境門口轉身走了，把戒指扔進了海裡。` : `${over ? '' : '還在燈塔底下。'}他忘了自己叫什麼。`)]);
  }
  // 潮娘, and her city's night of the red moon (world/night.js seaNight)
  if (npc(s, 'chao_niang').met) out.push(['潮娘', f(s, 'chaoniang_name') ? '望潮城的城主。她原本叫什麼，她記得，可是她不說。' : '望潮城的城主。不問名字，不問來歷。']);
  const N = s.vars.seaNight;
  if (N?.done) {
    out.push(['望潮城', N.ring === 'broken' ? '海上的血月那一夜，欽天監畫在城外的圈，斷了。望潮城照舊寫不住墨。'
      : `海上的血月那一夜，圈合上了。${N.dead ? `城裡有 ${N.dead} 個散修，沒有熬過那一夜。` : '城裡的散修，一個也沒有少。'}${f(s, 'sn_ring_gone') ? '一年以後，海水把圈洗掉了。' : ''}`]);
  }
  // 阿漣: born in the sea, on no page
  if (f(s, 'alian_met')) out.push(['阿漣', f(s, 'talang_learned') ? '月圓的夜裡，鮫人礁上還有歌聲。是她教你踏浪的。' : f(s, 'alian_pearl') ? '月圓的夜裡，鮫人礁上還有歌聲。她給過你一顆鮫珠。' : '月圓的夜裡，鮫人礁上還有歌聲。生在海裡的，命簿上都沒有。']);
  // 上官瑾, and 上官家's boats
  if (npc(s, 'shangguan_jin').met) {
    const G = npc(s, 'shangguan_jin');
    const was = G.alive === false ? `${cnCount(npcAge({ day: G.diedDay ?? s.day }, G))}歲，走了。` : '上官家的當家。';
    out.push(['上官瑾', was + ({
      shangguan: '龍脊嶺的靈脈歸了上官家；上官家的樓船，欠你一回。',
      xie: `龍脊嶺那一回，你站在謝家那一邊。她記${G.alive === false ? '了一輩子' : '著'}。`,
    }[s.flags.lg_side] || '上官家的樓船，照舊在大江和海上來來去去。')]);
  }
  // 蕭七
  if (npc(s, 'xiao_qi').met) out.push(['蕭七', f(s, 'xiaoqi_arm') ? '鬼市的蕭七。他換回一顆金丹；那個人換回一條狗。' : '鬼市的蕭七，還在中州當散修。']);
  // the old ferryman: 「最後一趟」, and after
  if (s.vars.xu?.down != null) out.push(['擺渡人', '「最後一趟」以後，他照舊在大江上擺渡。']);
  // the rival the book wrote for you: gone with your page, if it was washed out
  const R = s.vars.rival;
  if (R?.met && R.washed) out.push([R.name, '天驕榜上，他那一格空了。這個名字像是被水泡過，一個字也認不出來了。']);
  return out;
}

/** 玄微, as the chapter leaves him: the pages, all of it remembered, and how you answered 「你恨我嗎？」. */
const HATE_SAID = {
  yes: '他問你：「你恨我嗎？」你說：「恨。」他說：「那就恨著吧。恨著，路上就不是一個人了。」',
  no: '他問你：「你恨我嗎？」你說：「不恨。」他笑了一聲，很輕，很短。',
  unsure: '他問你：「你恨我嗎？」你說：「不知道。」他說：「那我們就一起，慢慢想吧。」',
  silent: '他問你：「你恨我嗎？」你沒有說話。他輕輕地「嗯」了一聲。',
};

export function chapter3System(s) {
  const pages = new Set(s.sys.frags || []).size;
  const all = pages >= FRAGMENT_TOTAL;
  let truth;
  if (s.sys.whole != null) truth = `玄微想起了全部。${HATE_SAID[s.sys.hate] || ''}`;
  else if (!f(s, 'sys_awakened')) truth = '它還沒想起自己是誰。';
  else if (all && s.vars.xu?.climb == null) truth = '九頁都在你這裡。礁石上那個人，你這一世還沒有去看他。';
  else if (all) truth = '九頁都在你這裡。還有一段，玄微沒有想起來。';
  else truth = `它叫玄微。天機殘頁還差 ${FRAGMENT_TOTAL - pages} 頁，還有些事，他想不起來。`;
  return { line: `問道系統 ${s.sys.lv} 級・天機殘頁 ${pages} / ${FRAGMENT_TOTAL}`, truth };
}

/** The chapter's last lines: as your page ended (docs/2.3歸墟做法.md 三); the finger you took, thrown or not. */
const LAST3 = {
  wash: '命簿上，你那一頁還是空的。天河的那一頭，有一道門。',
  keep: '命簿上，你那一頁寫滿了。最後一行是「飛升」，底下是空的。',
  write_self: '你那一頁只有一行，是你自己寫的。天外，那隻手學會了一行新的字。',
  write_su: '蘇清瑤那一頁後面，多了一頁。你自己那一頁，最後一行還是「飛升」。天外，那隻手學會了一行新的字。',
};

export function chapter3Next(s) {
  const E = pageEnd(s);
  const key = !E ? null : E.how === 'write' ? (E.who === 'su' ? 'write_su' : 'write_self') : E.how;
  const lines = [LAST3[key] || '命簿上，你那一頁，還沒有了結。'];
  if (f(s, 'finger_thrown')) lines.push('那根手指，沉進了歸墟。天外，那隻手再也拿不回它了。');
  else if (f(s, 'finger_taken')) lines.push('你手腕上那一點紅，還在。天外，那隻手還在找它。');
  // ((3.0) where the next chapter lies: west of 北原)
  lines.push('水往東南流，天往西北倒。北原的斷雲崖再往西，天一直低下去。');
  return lines;
}

/**
 * (1.2) 命簿全頁 (系統六級): whose line you have changed — the ink on it still wet. Each named person, and
 * what about them is not as the 命簿 first wrote it.
 */
/** (1.3) Came through the night of the blood moon, when 東荒's whole page was to be torn out: their line goes on, where it was not to. */
const throughNight = (s, id) => !!s.flags?.blood_night_done && ['safe', 'fine', 'hurt'].includes(s.vars.night?.fates?.[id]?.fate) && !!s.vars.roster?.[id];
const WET = {
  wang_er: (s) => throughNight(s, 'wang_er'),
  qian_banxian: (s) => throughNight(s, 'qian_banxian'),
  song_he: (s) => f(s, 'songhe_saved'),
  lin_chen: (s) => f(s, 'lin_ruined') || f(s, 'lin_warned') || f(s, 'roster_lin'),
  shen_qingge: (s) => (f(s, 'shen_letter_given') && f(s, 'lin_warned')) || f(s, 'shen_zhuji') || f(s, 'shen_own_path'),
  sun_zg: (s) => f(s, 'sun_to_baicao') || f(s, 'sun_master_done') || throughNight(s, 'sun_zg'),
  su_qingyao: (s) => f(s, 'su_farewell') || f(s, 'su_zz_ally') || f(s, 'su_archive'),
  hu_sanniang: (s) => f(s, 'fox_betrayed'),
  ye_guhan: (s) => s.vars?.duel === 'draw' || s.vars?.duel === 'lin_dead' || f(s, 'duel3_hand') || s.vars?.finger?.held === 'together',
  zhao_hu: (s) => f(s, 'zhao_changed') || throughNight(s, 'zhao_hu') || ['saved', 'buried'].includes(s.vars?.zhao_end),
  // (3.2) a day he chose himself, because of what you said
  yan_jiu: (s) => yanEndOf(s)?.how === 'star',
};

/** Is this person's line one you have changed (命簿全頁, 系統六級)? */
export function fateWet(s, id) {
  return s.sys.lv >= 6 && !!s.npcs[id]?.named && !!WET[id]?.(s);
}

/** How many lines you have changed (for the system page). */
export function wetCount(s) {
  return Object.keys(WET).filter((id) => s.npcs[id]?.met && WET[id](s)).length;
}

/** (2.2) How a page ended (world/beats3.js; content/events/years3.js), for those whose end was more than 「寫完了」. */
const AFTER = {
  qian_banxian: (s) => (f(s, 'banxian_gone') ? '命簿：八十歲，壽終於落霞坊市。——他說的書，有一半是真的；另一半，在他的最後一本書裡。' : null),
  zhao_hu: (s) =>
    ({
      old: '命簿：橫死街頭，無人收屍。——兩句都沒有兌現。他走在自己的床上，豆花攤的人替他送了終。',
      buried: '命簿：橫死街頭，無人收屍。——前四個字寫上了。後四個字沒有兌現：收屍的是你。',
      street: '命簿：橫死街頭，無人收屍。——這一行，寫完了。',
    })[s.vars?.zhao_end] || null,
  // (3.2) world/yanjiu.js: the thunder is what it scrapes its lines off with; and a day he chose is one it never wrote
  yan_jiu: (s) =>
    ({
      star: `${YAN_LINE}——這一行沒有兌現。他早走了一步，走在一個沒有寫過的日子。`,
      stone: `${YAN_LINE}——這一行，被雷刮過了。刮得很乾淨，只剩下一點印子。`,
      old: `${YAN_LINE}——這一行，寫完了。一天也不差。`,
    })[yanEndOf(s)?.how] || null,
};
/** 衍九's line, as he has read it himself. */
const YAN_LINE = `命簿：${yearWords(3060 + YAN_JIU_LEFT_3060)}，歿。`;

/** (2.2) The third fight's word, as each of them has it. */
const DUEL3_LIN = { lin: '勝', ye: '負', draw: '平' };

/** 命簿殘影 (系統五級): the next stroke the 命簿 has written for each of the named — as it stands now. */
export function fateLine(s, id) {
  if (s.sys.lv < 5) return null;
  const n = s.npcs[id];
  if (!n?.named) return null;
  // (1.3) taken on the night of the blood moon: torn out, not finished
  if (!n.alive && !n.nightTorn && AFTER[id]?.(s)) return AFTER[id](s);
  if (!n.alive) return n.nightTorn ? '命簿：這一頁，被撕掉了。' : '命簿：這一頁，已經寫完了。';
  switch (id) {
    case 'lin_chen':
      // (2.2) the third fight, fought: by the book, or not (the ring in the river, or your hand on the ink)
      if (s.vars.duel3) {
        return s.flags.lin_ring_thrown || s.flags.duel3_hand
          ? '命簿：與葉孤寒三戰。——三場打完了。第三場的字被水洇開了，認不出寫的是什麼；他說，那一場是他們自己打的。'
          : `命簿：與葉孤寒，第三戰，${DUEL3_LIN[s.vars.duel3] || '勝'}。——三戰，寫完了。下一行，空著。`;
      }
      // (2.1) the black ring in the river: the rest of his page will not hold its ink
      if (s.flags.lin_ring_thrown) return '命簿：與葉孤寒，第三戰，三〇四〇年。——這一行的墨，被水洇開了，認不出寫的是什麼。';
      // (2.1) after the second fight
      if (s.vars.duel2 === 'draw') return '命簿：與葉孤寒，第二戰，平。下一筆：三〇四〇年，第三戰。';
      if (s.vars.duel2 === 'ye') return '命簿：與葉孤寒，第二戰，負。下一筆：三〇四〇年，第三戰——「勝」字的墨，已經研好了。';
      // (1.1) after the 生死約戰: as the 命簿 had it, or not
      if (s.vars.duel === 'ye') return '命簿：與葉孤寒，第一戰，負。下一筆：天劍宗的劍池邊，第二戰。';
      if (s.vars.duel === 'draw') return '命簿：與葉孤寒，第一戰——平。這一筆被人改過，墨跡還是濕的。';
      return '命簿：中州，天劍宗山門外，一場生死約戰。';
    case 'shen_qingge':
      // (1.1) the letter: taken over the river in time, its 「三年」 struck out
      if (f(s, 'shen_letter_given') && f(s, 'lin_warned')) return '命簿：沈家敗落之後，一封遲了三年的信。——「三年」兩個字被劃掉了。這一封，沒有遲。';
      // (1.0) the page goes on being written — what she did with hers shows on it
      if (f(s, 'shen_zhuji')) return '命簿：沈家敗落之後，一封遲了三年的信。——這一行底下，有人用自己的筆添了一行：「青雲宗外門，築基。」字寫得很用力。';
      if (f(s, 'shen_own_path')) return '命簿：沈家敗落之後，一封遲了三年的信。——前半句的墨跡淡了：她沒有回沈家。後半句還在。';
      return '命簿：沈家敗落之後，一封遲了三年的信。';
    case 'song_he':
      return f(s, 'songhe_saved') ? '命簿：這一筆被人改過。墨跡還是濕的。' : '命簿：天元三千零一十六年，坐化於清虛觀。';
    case 'wang_er':
      // (1.3) over the river on 上官家's boat, and alive after the night that was to tear his page out
      if (throughNight(s, 'wang_er')) return '命簿：平安終老。臨終前，一直望著門口。——這一行原本在七月十五就該被撕掉。墨跡是濕的。';
      return '命簿：平安終老。臨終前，一直望著門口。';
    case 'sun_zg':
      // (1.1) 百草谷 has written to him: he means to close it himself
      return f(s, 'sun_to_baicao') ? '命簿：回春堂會在血月那年關門。——關門的那隻手，是他自己的。' : '命簿：回春堂會在血月那年關門。';
    case 'su_qingyao':
      // (2.3) a next page for her, written with the finger at 歸墟's bottom
      if (s.flags.su_next_page) return '命簿：這一頁，寫到三〇二二年。——後面多了一頁，字跡不是那隻手的。';
      // (2.1) she has seen it herself: the new part ends in 3022
      if (s.flags.su_nopage_seen) return `命簿：這一頁，寫到三〇二二年，就沒有了。${s.flags.su_at_sea ? '——她在海上，連那一點字跡，都洇開了。' : ''}`;
      // (1.3) through the night of the blood moon: the old line (「歿」) has dried, and gone pale
      if (s.flags.blood_night_done && s.vars.night?.fates?.su_qingyao?.fate === 'fine') return '命簿：這一頁有兩段字跡疊在一起。——舊的那一段，淡得快看不見了。';
      return '命簿：這一頁有兩段字跡疊在一起，看不清哪一段才是真的。';
    case 'hu_sanniang':
      if (f(s, 'fox_betrayed')) return '命簿：記仇三百年。';
      // (3.1) the ninth of the ninth month (world/foxjie.js): there was nothing after it
      if (huWhole(s)) return '命簿：再修行一百年，渡雷劫。——這一行後面，本來沒有字。現在有了，墨是濕的，寫得很慢。';
      if (huFox(s)) return '命簿：再修行一百年，渡雷劫。——寫完了。後面，是空的。';
      return '命簿：再修行一百年，渡雷劫。';
    case 'ye_guhan': {
      const held = s.vars.finger?.held;
      return yeLine(s) + (held ? YZ_YE[held === 'together' ? 'together' : 'hurt'] : '');
    }
    case 'qian_banxian':
      return '命簿：他說的書，有一半是真的。';
    // (1.2) 欽天監's 監正: what the book has him do
    case 'wei_changgeng':
      return weiLine(s);
    case 'zhao_hu':
      // (1.0) the one who pushes the millstone now: the end of the line is going pale
      // (2.2) that night at the street corner, you stopped the knife: its day has gone by
      if (s.vars?.zhao_end === 'saved') return '命簿：橫死街頭，無人收屍。——那一夜你在街角。日子過去了，這一行的墨，還沒有乾。';
      return f(s, 'zhao_changed') ? '命簿：橫死街頭，無人收屍。——「無人收屍」四個字的墨淡了，像是快要寫不住了。' : '命簿：橫死街頭，無人收屍。';
    // (3.0) 候門坡: he has read his own; the other two have hardly anything written, day after day
    case 'yan_jiu':
      return `${YAN_LINE}——這一行，他自己讀過很多遍了。`;
    case 'bu_qiao':
      return '命簿：坐。三年，落一子。——底下還是這一行。再底下，也是。';
    case 'yun_niang':
      return '命簿：燒水。——每一天，都只有這兩個字。';
    default:
      return null;
  }
}

/** (2.2) 玉指峰那一夜 (world/finger.js), under 葉孤寒's line: held with you, the line the book had for him struck out; held alone, written. */
const YZ_YE = {
  together: '底下一行「玉指峰，初一夜，斷劍」，被人劃掉了。',
  hurt: '底下添了一行：「玉指峰，初一夜，斷劍。」',
};

/** 葉孤寒's line in the 命簿: his three fights with 林塵, as far as they have gone. */
function yeLine(s) {
  // (1.1) the first of the three (whichever it was, the 命簿 is content — unless it did not stop at the 命簿)
  if (s.vars.duel === 'lin_dead') return '命簿：與林塵三戰——後兩戰的字，被血洇開了，認不出來。';
  // (2.2) the third, fought
  if (s.vars.duel3) return s.flags.lin_ring_thrown || s.flags.duel3_hand ? '命簿：與林塵三戰，一勝、一負、一平。——第三個字的地方，墨洇開了。' : '命簿：與林塵三戰，一勝、一負、一平。——三個字，都寫上了。';
  // (2.1) the second of the three, fought
  if (s.vars.duel2) return `命簿：與林塵三戰，一勝、一負、一平。——已經寫上了兩個字。${s.flags.lin_ring_thrown ? '第三個字的地方，墨洇開了。' : ''}`;
  if (s.vars.duel === 'ye') return '命簿：與林塵三戰，一勝、一負、一平。——「勝」字已經寫上了。';
  if (s.vars.duel === 'draw') return '命簿：與林塵三戰，一勝、一負、一平。——「平」字已經寫上了。';
  return '命簿：與林塵三戰，一勝、一負、一平。';
}

/** 衛長庚's line in the 命簿: the stroke on the night; the finger; (2.2) where he went after. */
function weiLine(s) {
  const went = s.vars.finger?.wei;
  // (1.3) the finger seen to: what is written for him after
  if (s.flags.finger_destroyed) return went === 'jingluo' ? '命簿：玉指峰頂，看著風把那捧灰吹乾淨。——再往下，一個字也沒有：他在海上，墨寫不住。' : '命簿：玉指峰頂，看著風把那捧灰吹乾淨。——這一行，是他自己寫上去的。';
  if (s.flags.finger_sealed) return went === 'wangchao' ? '命簿：欽天監監正，致仕。——再往下，一個字也沒有：望潮城，墨寫不住。' : '命簿：欽天監監正，致仕。下一行，空著。';
  // (2.3) the finger thrown into 歸墟, as he asked: no one to look for
  if (s.flags.finger_thrown && dayanOf(s)?.wei) return '命簿：辭官。准。';
  if (s.flags.finger_thrown) return s.flags.wei_taken_talk ? '命簿：欽天監監正，從此不再上峰。——底下那一行「尋人」，劃掉了。' : '命簿：欽天監監正，從此不再上峰。——底下多了一行：「笑」。';
  // (3.1) and nobody looks for it any more
  if (endWay(s) === 'lost') return '命簿：欽天監監正，從此不再上峰。——底下一行：「尋人。」再底下，字很小：「罷了。」';
  if (s.flags.finger_taken) return s.flags.wei_taken_talk ? '命簿：欽天監監正，從此不再上峰。——底下一行：「尋人。」墨已經乾了。' : '命簿：欽天監監正，從此不再上峰。';
  if (endWay(s) === 'free') return '命簿：欽天監監正。——「來了。」';
  if (endWay(s) === 'same') return '命簿：欽天監監正，告假。——底下還是「告假」。一天一行，一行也沒有少。';
  if (s.flags.finger_court) return '命簿：欽天監監正，官復原職。';
  // (1.3) the night come and gone: the stroke fell, or he put the brush down halfway
  if (s.flags.blood_night_done) return s.vars.night?.stoppedAt ? '命簿：天元三千零二十二年七月十五，於玉指峰頂執筆。——「執筆」二字底下：「中途擱筆」。下一筆，還沒有寫。' : '命簿：天元三千零二十二年七月十五，於玉指峰頂執筆。——這一筆，落下去了。下一筆，還沒有寫。';
  return s.day > dayAt(10, 7, 15) ? '命簿：天元三千零二十二年七月十五，於玉指峰頂執筆。——「執筆」二字底下，有一行很小的字：「未竟」。' : '命簿：天元三千零二十二年七月十五，於玉指峰頂執筆。';
}
