// (3.0.4) Who is speaking on a page of the story. The card shows their portrait beside it (art/portrait/).
// Read out of the words themselves: whose name, or whose calling (老船夫, 掌櫃, 守山弟子 …), stands before a 「…」 or after it.
// Nobody, rather than somebody wrong: a letter, a stone, the system's voice, a page with no one in it have no face.

import { NAMED } from './npcs.js';
import { whoNow } from './heirs.js';
import { PLAYERS, castOf, copyOf, playSeen } from './copies.js';
import { jiaziCrowd } from './ferryman.js';
import { freed, gateSitter, lastLook, palaceEmpty } from './dayan.js';
import { STALLS, keeper, teller } from './fan.js';
import { SHOP, YEARS } from '../content/fan.js';

/** Those of no name: [what they are called, what they look like (art/portrait/sitters.js), 男 or 女 if it is said]. The first that fits counts. */
export const CALLINGS = [
  [/獨眼龍/, 'one_eyed', '男'],
  [/絡腮鬍子/, 'bearded', '男'],
  [/老船夫/, 'boatman', '男'],
  [/船老大|船夫|船家|艄公/, 'sailor', '男'],
  [/老漁翁|漁翁|老漁夫/, 'fisher', '男'],
  [/漁夫|漁家|漁民/, 'fisherman', '男'],
  [/老乞丐|乞丐/, 'beggar', '男'],
  [/說書人|說書的/, 'teller', '男'],
  [/老鐵匠|鐵匠/, 'smith', '男'],
  [/老沙彌|老和尚|老僧/, 'old_monk', '男'],
  [/和尚|僧人|沙彌/, 'monk', '男'],
  [/監院|老道士|老道/, 'taoist', '男'],
  [/老婆婆|老婦人?|大娘|老太太|婆婆|老嫗|阿婆/, 'granny', '女'],
  [/小賊|小偷/, 'thief', '男'],
  [/小女孩|小姑娘|女娃|小丫頭/, 'girl', '女'],
  [/孩子|小孩|娃娃|小男孩|童子|小乞丐|小子/, 'child', '男'],
  [/老李頭/, 'lao_li', '男'],
  // ((3.1) those who had the stall after him: world/houses.js)
  [/賣豆花的[王李]小滿/, 'woman', '女'],
  [/賣豆花的[王李][小大二石]/, 'vendor', '男'],
  [/賣豆花的/, 'lao_li', '男'],
  [/星官/, 'star_officer', '男'],
  [/星衛/, 'star_guard', '男'],
  [/禁軍/, 'imperial_guard', '男'],
  [/家丁|護衛/, 'retainer', '男'],
  [/衙役|捕快|守衛|衛兵|兵丁|關兵|校尉|巡城衛|守城的?兵|老兵|城門官/, 'guard', '男'],
  [/書吏/, 'clerk', '男'],
  [/執事長老|大長老|長老|執事|宗主|掌門/, 'sect_elder', '男'],
  [/劍侍|守山弟子|外門弟子|內門弟子|弟子|師兄|師弟/, 'disciple', '男'],
  [/師姐|師妹|女弟子/, 'disciple_f', '女'],
  [/攤主|小販|貨郎|賣[^，。「」的]{1,6}的/, 'vendor', '男'],
  [/老闆娘/, 'hostess', '女'],
  [/掌櫃的?|老闆/, 'keeper', '男'],
  [/管事|賬房|牙人/, 'steward', '男'],
  [/行商|商人|商隊的?人/, 'merchant', '男'],
  [/夥計|伙計|小二/, 'waiter', '男'],
  [/駝夫/, 'drover', '男'],
  [/腳夫/, 'porter', '男'],
  [/老獵戶/, 'old_hunter', '男'],
  [/獵戶|獵人/, 'hunter', '男'],
  [/礦工/, 'miner', '男'],
  [/打更的|更夫/, 'watchman', '男'],
  [/老?牧人/, 'nomad_elder', '男'],
  [/樵夫|農夫|佃農|藥農|村民|鎮民|寨民|鄉民|大叔|大伯|大爺/, 'villager', '男'],
  [/廟祝/, 'temple_keeper', '男'],
  [/蒙面人/, 'masked', '男'],
  [/海盜/, 'pirate', '男'],
  [/女修|女子|姑娘|少女/, 'lady', '女'],
  [/婦人|女人|大嫂|嫂子/, 'woman', '女'],
  [/老散修|老修士/, 'old_sanxiu', '男'],
  [/老人家?|老翁|老者|老丈|老頭子?|老先生|老漢|老茶客|老酒客/, 'elder', '男'],
  [/劫匪|沙匪|匪首|強盜|山賊|劫修|邪修|頭目|大漢|壯漢|漢子/, 'foe', '男'],
  [/年輕人|青年|少年|後生/, 'youth', '男'],
  [/(?<!一介)散修|劍修|(?<!老)修士|道友|同伴/, 'sanxiu', '男'],
  [/中年人|中年男人|男人|來人|茶客(?!們)/, 'man', '男'],
];

const SAYS = '說|道|問|笑|答|喊|叫|罵|嘆|嘀咕|開口|喃喃|唸|低聲|應|回|哼|啐|吼|嚷|搖|點';
/** What has a 「…」 to it and is nobody standing there: letters, stones, books, the system, a voice out of nothing. */
const NOT_THERE = /信上|信裡|信裏|來信|的信|字條|紙條|紙上|碑|刻著|寫著|寫的|寫了|上面寫|一行字|幾個字|小字|榜上|牌子|匾|書上|書裡|冊子|抄本|命簿|系統|叮|玉簡|經文|石壁|門楣|夢裡|夢見|想起|記得|從前|聲音在|腦海|耳邊|心裡|傳來|叫做|名叫|叫作|所謂|兩個字|三個字|四個字|那句|這句|一句話|留了話|捎話|字跡|有人喊|有人說|有人叫/;
/** A voice with no body to it (系統, and he who is in it): when it speaks, nobody stands there. */
const VOICES = [['玄微', '', '男'], ['系統', '', '男'], ['劍靈', '', ''], ['石像', '', '']];
/** Before a name: it is spoken to, or looked at, or spoken of; not the one who speaks. */
const OBJECT = /(對|跟|向|朝|給|把|被|替|問|看|望|著|見|和|與|比|叫|喊|找|拉|扶|推|救|聽|像|到|過|去|幫|陪|等|送|謝)$/;

const NAMES = Object.entries(NAMED).map(([id, n]) => [n.name, id, n.gender]);
const byLength = [...NAMES].sort((a, b) => b[0].length - a[0].length);

/** Everyone who is named or called something in a stretch of words, in the order they come: { at, end, who }. */
function peopleIn(text, extra = []) {
  const out = [];
  const taken = (at, end) => out.some((o) => at < o.end && end > o.at);
  for (const [name, id, sex] of [...extra, ...VOICES, ...byLength]) {
    for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) if (!taken(i, i + name.length)) out.push({ at: i, end: i + name.length, who: { id, sex } });
  }
  for (const [re, look, sex] of CALLINGS) for (const m of text.matchAll(new RegExp(re.source, 'g'))) if (!taken(m.index, m.index + m[0].length)) out.push({ at: m.index, end: m.index + m[0].length, who: { look, sex, word: m[0] } });
  return out.sort((a, b) => a.at - b.at);
}

const keyOf = (w) => w.id ?? `@${w.look}`;

/** Who does it, in a clause: the last of its parts that says so (「你還沒開口，他就說：」 — he). */
function doer(clause, people, pronoun) {
  for (const part of clause.split('，').reverse()) {
    const c = part.trim();
    if (!c) continue;
    const ps = people(c).filter((p) => !OBJECT.test(c.slice(0, p.at)));
    const find = (re) => {
      const i = c.search(re);
      return i >= 0 && !OBJECT.test(c.slice(0, i)) ? i : 99;
    };
    const you = find(/你(?!們)/);
    const pron = find(/他(?!們)|她(?!們)|那人/);
    const name = ps[0]?.at ?? 99;
    const at = Math.min(you, pron, name);
    if (at === 99) continue;
    return at === name ? ps[0].who : at === you ? 'you' : pronoun(c[pron]);
  }
  return null;
}

/**
 * Which 「…」 on this page is whose: a list of { who, n } with the one who says the most first. extra: names that are only
 * in this save; before: who was speaking on the page before (「他」 may be them).
 */
export function voices(text, extra = [], before = null) {
  const count = new Map();
  let last = before; // the person last spoken of
  let her = before?.sex === '女' ? before : null;
  let him = before && before.sex !== '女' ? before : null;
  let spoke = null; // whose the last words were, or 'you'
  const people = (t) => peopleIn(t, extra);
  const pronoun = (ch) => (ch === '她' ? her || last : him || last);
  const say = (who, n) => {
    const k = keyOf(who);
    const c = count.get(k);
    if (c) c.n += n;
    else count.set(k, { who, n, first: count.size });
  };
  for (const para of text.split(/\n+/)) {
    let at = 0;
    let prior = null; // who spoke last in this paragraph
    while (at < para.length) {
      const open = para.indexOf('「', at);
      const lead = para.slice(at, open < 0 ? para.length : open);
      for (const p of people(lead)) {
        if (/像[^，。]{0,9}$/.test(lead.slice(0, p.at))) continue; // (「笑得像個十幾歲的姑娘」: nobody new)
        last = p.who;
        if (p.who.sex === '女') her = p.who;
        else him = p.who;
      }
      if (open < 0) break;
      const shut = para.indexOf('」', open);
      const end = shut < 0 ? para.length : shut;
      const after = para.slice(end + 1, end + 26).split(/[。！？「]/)[0];
      const inside = para.slice(open + 1, end);
      const clause = (lead.split(/[。！？；]/).filter((x) => x.trim()).at(-1) || '').trim();
      const opens = at === 0 && !lead.trim();
      at = end + 1;
      // (a word in quotes, in the middle of a sentence, is not speech)
      const bare = !/[。！？…，—～]$/.test(inside) && !/[：，]$/.test(lead.trim()) && lead.trim();
      const told = new RegExp(`^，?(你|他|她|那人|[^，]{0,10}(${SAYS}))`).test(after);
      if (/^叮/.test(inside) || NOT_THERE.test(clause) || (bare && !told)) {
        prior = null;
        continue;
      }
      let who = null;
      let n = 1;
      // after it: 「…」老人說，/ 「…」他把杯子放下，
      if (/^，?你/.test(after)) who = 'you';
      else if (/^，?(他|她|那人)(?!們)/.test(after)) who = pronoun(after.replace(/^，/, '')[0]);
      else {
        const p = people(after)[0];
        if (p && p.at < 5 && !OBJECT.test(after.slice(0, p.at))) who = p.who;
      }
      // before it: 老人笑了笑：「…」
      if (!who && clause) who = /傳出|響起/.test(clause) ? last : doer(clause, people, pronoun);
      // nothing said of it: the one who was speaking goes on; or, a paragraph that begins with it, the other of the two
      if (!who && !clause && prior) who = prior;
      if (!who && opens && last && spoke !== last) {
        who = last;
        n = 0.5;
      }
      if (who && who !== 'you') say(who, n);
      prior = who;
      spoke = who || 'you';
    }
  }
  return [...count.values()].sort((a, b) => b.n - a.n || a.first - b.first);
}

const nobody = null;
const as = (look) => ({ look });
/** The old ferryman, whichever of the two you see: at his bow, or on the sandbar with the pole. */
const ferryman = (s) => as((s.world?.region ?? s.player?.loc) === 'river_isle' ? 'isle_fisher' : 'boatman');
/** Someone the save knows, dressed as they are only here (art/portrait/sitters.js DRESSED). */
const id = (who, dressed) => ({ id: who, dressed });
/** (these two have a page for when nothing comes of it: nobody stands there then) */
const rival = (s, text) => (/沒有人/.test(text) ? null : { look: 'tianjiao', sex: '男', name: s.vars?.rival?.name });
const dying = (s, text) => (/沒有發生/.test(text) ? null : { look: 'old_sanxiu', sex: '男' });

/**
 * (3.1) The play copied a hundred years on (events/copied.js): the two in it, by the names they have that time. They are nobody
 * the save knows, and look like 林塵 and 沈清歌 when it all began (art/portrait/sitters.js) — also when they are called so.
 */
const play = (s) => playSeen(s, copyOf(s)) || {};
const boy = (s) => ({ look: PLAYERS[castOf(copyOf(s)).boy], sex: '男', name: castOf(copyOf(s)).boy });
const girl = (s) => ({ look: PLAYERS[castOf(copyOf(s)).girl], sex: '女', name: castOf(copyOf(s)).girl });
/** Before the gate: the steward with his paper, as the first time; then whoever it was done to, or 沈清歌, come up the steps. */
function breaking(s, text, said) {
  const P = play(s);
  if (!said) return !P.gone ? as('steward') : copyOf(s) === 1 ? boy(s) : as('child');
  if (P.how === 'up') return P.up === 'him' ? boy(s) : girl(s);
  if (P.how === 'took') return girl(s);
  if (P.shen && s.npcs?.shen_qingge?.alive) return id('shen_qingge');
  return P.how === 'saw' ? girl(s) : P.how === 'jeer' ? as('steward') : boy(s);
}
/** Three years after: him, whatever he brings; her, where he has not come, and where it is she who is looked at. */
const settling = (s, text, said = '') => (play(s).pact === 'gone' || /的劍落在地上|坐在轎子裡|桌子有一點晃/.test(said) ? girl(s) : boy(s));

/** (3.1) 大衍's last emperor (events/dayan.js), as he looks by then. */
const last = (s) => ({ look: lastLook(s), sex: '男' });

/**
 * Pages whose words alone would mislead, or where the story says who it is only later, or someone stands there and says
 * nothing: the event, or event/step → an id, { id, dressed }, { look }, a function of the save, the page and what came of it,
 * or null for nobody.
 */
export const TOLD = {
  // ── 東荒 ──
  intro_temple: 'song_he',
  temple_songhe_farewell: id('song_he', 'abed'),
  town_lin_test: 'lin_chen',
  town_lin_pact: 'lin_chen',
  cp_breakup: breaking,
  cp_test: boy,
  cp_pact: settling,
  cp_ring: 'lin_chen',
  // whoever it was, in the street (world/twice.js)
  cp_twice: (s, text, said, pend) => ({ look: pend.ctx?.data?.look || 'villager' }),
  town_wanger_wedding: id('wang_er', 'groom'),
  town_wanger_deathbed: id('wang_er', 'abed'),
  town_zhao_changed: 'zhao_hu',
  yr_zhao: 'zhao_hu',
  ruins_realm: 'su_qingyao',
  bang_blank: 'su_qingyao',
  shrine_meet: 'hu_sanniang',
  // (3.1) her 雷劫: nobody beside a note, an empty dress, a fox
  hl_tell: 'hu_sanniang',
  hl_bring: 'hu_sanniang',
  hl_night: 'hu_sanniang',
  hl_shun: 'hu_sanniang',
  hl_visit: 'hu_sanniang',
  hl_after: (s) => (s.vars?.hujie?.end === 'won' ? id('hu_sanniang') : null),
  hl_note: nobody,
  hl_fox: nobody,
  hill_hunter: as('old_hunter'),
  town_thief: as('thief'),
  town_performer: as('performer'),
  zhao_revenge: as('zhao_uncle'),
  bandit_purge: as('disciple'),
  'market_su_stone/talk': 'su_qingyao',
  market_su_stone: 'su_qingyao',
  market_duel: nobody,
  market_auction: nobody,
  market_alchemy_job: nobody,
  market_fake_pill: as('sly'),
  market_mystery_stall: as('stall_elder'),
  xuesha_inquiry: as('xuesha'),
  xuesha_return: as('xuesha'),
  sect_chores: as('disciple'),
  fox_hunters: as('zhou_yan'),
  'fox_hunters/warn': 'hu_sanniang',
  air_ye_guhan: 'ye_guhan',
  air_isle_fisher: as('isle_fisher'),
  air_isle_fisher_again: as('isle_fisher'),
  air_isle_page: as('isle_fisher'),
  wd_hermit: as('hermit'),
  sect_founding_stele: nobody,
  temple_legacy: nobody,
  songhe_retry: nobody,
  inq_ruins: as('one_armed'),
  // ── 南嶺、西漠、北原 ──
  qingzhu_arrive: 'yan_bo',
  nl_herb_girl: as('herb_girl'),
  zl_a_shui: as('a_shui'),
  xm_beacon: 'lao_qin',
  xm_vulture: as('vulture'),
  xm_bandits: as('vulture_bare'),
  xm_lost_merchant: as('lost_merchant'),
  xm_dead_caravan: nobody,
  xm_palace: nobody,
  xm_scripture: nobody,
  xm_stele_city: nobody,
  xm_stele_ferry: nobody,
  xm_stele_star: nobody,
  xm_stele_break: nobody,
  xm_stele_farewell: nobody,
  ht_arrive: as('snow_child'),
  bl_arrive: as('nomad_elder'),
  fl_chen_letter: as('chen_sao'),
  // ── 中州、天衍 ──
  'zz_duel/murder': 'ye_guhan',
  yr_duel3: 'lin_chen',
  pg_manual: dying,
  pg_rival: rival,
  pg_rival_again: rival,
  lj_nofly: as('guard'),
  ty_nofly: as('imperial_guard'),
  ty_check: as('guard'),
  wc_array: as('fat_man'),
  gd_gate: as('guard'),
  // (3.1) 悟道: whoever you sit there with; nobody beside a stone, a star, a grave (events/dao.js)
  dao_ye: 'ye_guhan',
  dao_buqiao: 'bu_qiao',
  dao_yunheng: 'ge_yunheng',
  dao_sun: (s) => id(s.npcs?.sun_zg?.alive ? 'sun_zg' : 'h_chun'),
  dao_crane: ferryman,
  dao_boat: ferryman,
  dao_jiazi: ferryman,
  ...Object.fromEntries(['cleft', 'tomb', 'ge', 'home', 'dome', 'palace', 'guanxing', 'wanghe', 'mirror', 'luoxing', 'wanger', 'farewell', 'first', 'done', 'turn'].map((k) => [`dao_${k}`, nobody])),
  // (3.1) 大衍的下場: an empty hall has nobody in it, and a full one nobody who sees you, till a hand is laid on the page
  dy_walk: as('last_emperor'),
  dy_leave: (s, text, said) => (/老太監/.test(said || '') ? null : as('courtier')),
  dy_steps: as('imperial_guard'),
  dy_hall: (s) => (freed(s) && !palaceEmpty(s) ? as('huangdi') : null),
  'dy_hall/desk': nobody,
  'dy_hall/wake': as('huangdi'),
  dy_wash: nobody,
  dy_sea: last,
  dy_field: last,
  dy_notice: as('clerk'),
  dy_gate: (s) => ({ after: as('youth'), anybody: as('vendor') })[gateSitter(s)] || last(s),
  wei_dayan: 'wei_changgeng',
  gx_platform: nobody,
  gx_stele: nobody,
  'lg_mine/ancestor': as('xie_ancestor'),
  wc_ask_tomb: as('elder'),
  wc_pass: as('clerk'),
  zz_inq_star: as('elder'),
  zz_inq_xie: nobody,
  zz_inq_lin: nobody,
  night_boat: nobody,
  night_after: nobody,
  sn_letter: nobody,
  hm_first: 'yun_niang',
  bq_swords: 'bu_qiao',
  // (3.2) 衍九: in the thunder, by the water, and a step too late; nobody beside a star or a stone (events/yanjiu.js)
  yj_told: 'yan_jiu',
  yj_thunder: 'yan_jiu',
  yj_sat: 'yan_jiu',
  yj_star: nobody,
  yj_stone: nobody,
  yj_leize: 'yan_jiu',
  yj_late: 'yan_jiu',
  hm_less: 'yun_niang',
  yr_atu: as('a_tu'),
  // ── 海上、江上 ──
  jk_paper: as('fisherman'),
  wh_far: as('pirate'),
  gx_far: as('pirate'),
  hs_arrive: as('haishi'),
  hs_stall: nobody,
  hs_names: as('blind_granny'),
  ferry_crate: as('sailor'),
  // (甲子七夕: he is what there is to look at, whoever else says something on the shore)
  jz_river: ferryman,
  jz_again: ferryman,
  'jz_again/lamp': (s) => (jiaziCrowd(s) && ferryman(s).look === 'boatman' ? as('granny') : null),
  'jz_again/on': (s, _, said) => (said ? ferryman(s) : null),
  jz_pier: ferryman,
  jz_lamp: ferryman,
  // ── 不在的人 ──
  bz_knock: nobody,
  ls_star_read: nobody,
  sys_whole: nobody,
  sys_six: nobody,
  xd_water: nobody,
  xd_end: as('ink_you'),
  xu_double: as('ink_you'),
  xu_reef: as('xuanwei'),
};

// (3.1) 化凡 (content/events/fan.js). Whose card it is stands with its words (content/fan.js, face): 'k' whoever keeps the shop
// now, 't' whoever tells the stories there, 'friend' the one who stopped in front of it, or what they look like. What came of it
// is said over the same face; the days after that, over the keeper's.

const shopNow = (s, pend) => pend?.ctx?.shop || s.vars?.fan?.at || s.vars?.fan?.last || null;
function inShop(s, pend, face, shop = shopNow(s, pend)) {
  if (!shop) return null;
  const code = typeof face === 'function' ? face({ shop, su: keeper(s, shop).key === 'su' }) : face;
  if (code === 'friend') {
    const is = pend?.ctx?.friend || s.vars?.fan?.now?.friend;
    return is ? { id: is } : null;
  }
  if (code !== 'k' && code !== 't') return { look: code, key: `fan|${shop}|${code}` };
  const p = code === 'k' ? keeper(s, shop) : teller(s);
  return p.id ? { id: p.id } : { look: p.look, name: p.name, sex: p.gender, key: `fan|${shop}|${p.key || p.name}` };
}
const by = (face, shop) => (s, _text, _said, pend) => inShop(s, pend, face, shop);
const then = (face, shop) => (s, _text, _said, pend) => inShop(s, pend, pend?.ctx?.again ? 'k' : face, shop);
for (const [id, face] of [['fan_ask', 'k'], ['fan_on', 'k'], ['fan_quiet', 'k'], ['fan_leave', 'k']]) TOLD[id] = by(face);
TOLD.fan_wu = nobody;
for (const shop of Object.keys(STALLS)) {
  const T = SHOP[shop];
  if (T.door) TOLD[`fan_door_${shop}`] = by(T.door.face, shop);
  for (const x of ['spring', 'summer', 'autumn', 'winter']) {
    TOLD[`fan_${shop}_${x}`] = by(T[x].face, shop);
    TOLD[`fan_${shop}_${x}/after`] = then(T[x].face, shop);
  }
  T.years.forEach((x, i) => {
    TOLD[`fan_${shop}_y${i + 1}`] = by(x.face, shop);
    TOLD[`fan_${shop}_y${i + 1}/after`] = then(x.face, shop);
  });
  TOLD[`fan_${shop}_end`] = by('k', shop);
  // the night that is not small: what came of it has a face of its own
  const P = T.peril;
  TOLD[`fan_${shop}_peril`] = (s, _text, said, pend) => inShop(s, pend, !said ? P.face : pend.result?.next === 'after' ? P.saved : P.lastFace || P.face, shop);
  TOLD[`fan_${shop}_peril/last`] = by(P.lastFace || P.face, shop);
  TOLD[`fan_${shop}_peril/broke`] = by(P.broke, shop);
  TOLD[`fan_${shop}_peril/lost`] = by(P.lost, shop);
  TOLD[`fan_${shop}_peril/after`] = by('k', shop);
}
for (const [k, x] of Object.entries(YEARS)) {
  TOLD[`fan_y_${k}`] = by(x.face);
  TOLD[`fan_y_${k}/after`] = then(x.face);
}

/** (3.0.6) Who keeps a shop (content/items.js SHOPS): an id, or what they look like. */
export const KEEPERS = {
  luoxia: as('keeper'),
  talisman: as('taoist'),
  smithy: as('smith'),
  qingzhu: 'a_luo',
  yuequan: 'yue_niang',
  caravan: 'kang_tuotou',
  hantie: as('keeper'),
  hantie_smith: as('smith'),
  linjiang: as('steward'),
  linjiang_smith: as('smith'),
  baicao: as('youth'),
  tianjian: as('sect_elder'),
  ty_auction: as('clerk'),
  ty_market: as('vendor'),
  ty_smith: as('smith'),
  ty_temple: as('taoist'),
  wangchao: as('hostess'),
  wangchao_smith: as('smith'),
  jingluo: 'shigu',
  houmen: 'yun_niang',
  guyu: as('sanxiu'),
  guishi: as('vendor'),
};

/** Whoever stands behind the counter there now, as speakerOf says it; null: nobody. */
export function keeperOf(s, shop) {
  const k = KEEPERS[shop];
  if (!k) return null;
  // (3.1) one of the named, or whoever keeps the place after them; nobody, while there is no one
  if (typeof k === 'string') return whoNow(s, k) ? { id: whoNow(s, k).id } : null;
  return { ...k, key: `shop|${shop}` };
}

/** Here, one of a calling is a particular one: event → { a calling's look → theirs }. */
export const HERE = { wh_guild: { steward: 'one_eared', woman: 'sword_woman' }, tj_gate: { disciple: 'zhou_yan' } };

const gone = (s, id) => s.npcs?.[id]?.alive === false;

/** Of the voices on a page, the first who can stand there: not the dead, and not a voice with no body to it. */
function first(s, list) {
  const v = list.find(({ who }) => !who.id || !gone(s, who.id));
  return v && (v.who.id || v.who.look) ? v.who : null;
}

/**
 * Who stands beside this page: { id } someone the save knows (named, or met by chance), { look, word, key } someone of no name;
 * null: nobody. before: who stood by the page before this one, of the same story (「他」 may be them); scene: the scene of the road
 * it happens in (world/scenes.js), if it does: whoever speaks there looks as they do standing there.
 */
export function speakerOf(s, pend, { before = null, scene = null } = {}) {
  if (!pend || pend.notice || !pend.id) return null;
  const told = TOLD[`${pend.id}/${pend.step}`] !== undefined ? TOLD[`${pend.id}/${pend.step}`] : TOLD[pend.id];
  if (told !== undefined) {
    const t = typeof told === 'function' ? told(s, pend.text || '', pend.result?.text, pend) : typeof told === 'string' ? { id: told } : told;
    if (!t) return null;
    // (one who is gone does not stand there: whoever else speaks may)
    if (!t.id) return { key: pend.id, ...t };
    if (!gone(s, t.id) || t.dressed) return { ...t, sex: s.npcs?.[t.id]?.gender ?? NAMED[t.id]?.gender };
  }
  const ctx = pend.ctx || {};
  if (ctx.npcId && s.npcs?.[ctx.npcId]) return { id: ctx.npcId, sex: s.npcs[ctx.npcId].gender };
  const extra = Object.values(s.npcs || {}).filter((n) => !NAMED[n.id] && n.name).map((n) => [n.name, n.id, n.gender]);
  const page = first(s, voices(pend.text || '', extra, before));
  let who = page;
  if (pend.result?.text) {
    // what came of it: whoever was speaking stays, if they still are; else the one who speaks now
    const now = voices(pend.result.text, extra, page || before);
    who = page && now.some((v) => keyOf(v.who) === keyOf(page)) ? page : first(s, now) || page;
  }
  if (!who) return null;
  if (who.id) return { ...who };
  const there = scene?.actors.findIndex((ac) => ac.a === 'person' && ac.look === who.look);
  if (there >= 0) return { ...who, key: `${pend.id}|${who.look}`, scene: { look: who.look, n: there, uid: ctx.data?.uid ?? 0 } };
  const look = HERE[pend.id]?.[who.look] || who.look;
  return { ...who, look, key: who.key || `${pend.id}|${look}` };
}
