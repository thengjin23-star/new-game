// (3.0.4) Who is speaking on a page of the story. The card shows their portrait beside it (art/portrait/).
// Read out of the words themselves: whose name, or whose calling (老船夫, 掌櫃, 守山弟子 …), stands before a 「…」 or after it.
// Nobody, rather than somebody wrong: a letter, a stone, the system's voice, a page with no one in it have no face.

import { NAMED } from './npcs.js';

/** Those of no name: [what they are called, what they look like (art/portrait/sitters.js), 男 or 女 if it is said]. The first that fits counts. */
export const CALLINGS = [
  [/獨眼龍/, 'one_eyed', '男'],
  [/絡腮鬍子/, 'bearded', '男'],
  [/老船夫|船老大|船夫|船家|艄公/, 'boatman', '男'],
  [/老漁翁|漁翁|漁夫/, 'fisher', '男'],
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
  [/星官/, 'star_officer', '男'],
  [/衙役|捕快|守衛|衛兵|守城的?兵|老兵|城門官/, 'guard', '男'],
  [/執事長老|大長老|長老|執事|宗主|掌門/, 'sect_elder', '男'],
  [/劍侍|守山弟子|外門弟子|內門弟子|弟子|師兄|師弟/, 'disciple', '男'],
  [/師姐|師妹|女弟子/, 'disciple_f', '女'],
  [/攤主|小販|貨郎|賣[^，。「」的]{1,6}的/, 'vendor', '男'],
  [/掌櫃的?|老闆/, 'keeper', '男'],
  [/老闆娘/, 'hostess', '女'],
  [/行商|商人|商隊的?人|管事|牙人|賬房/, 'merchant', '男'],
  [/駝夫|腳夫|伙計|夥計|小二/, 'porter', '男'],
  [/礦工|樵夫|農夫|村民|鎮民|寨民|鄉民|大叔|大伯|大爺/, 'villager', '男'],
  [/蒙面人/, 'masked', '男'],
  [/廟祝/, 'elder', '男'],
  [/獵戶|獵人/, 'hunter', '男'],
  [/女修|女子|姑娘|少女|白衣女/, 'lady', '女'],
  [/婦人|女人|大嫂|嫂子/, 'woman', '女'],
  [/老人家?|老翁|老者|老丈|老頭子?|老李頭|老先生|老漢/, 'elder', '男'],
  [/劫匪|沙匪|匪首|強盜|山賊|劫修|邪修|頭目|大漢|壯漢|漢子/, 'foe', '男'],
  [/年輕人|青年|少年|後生/, 'youth', '男'],
  [/散修|劍修|修士|道友|同伴/, 'sanxiu', '男'],
  [/中年人|中年男人|男人|來人/, 'man', '男'],
];

const SAYS = '說|道|問|笑|答|喊|叫|罵|嘆|嘀咕|開口|喃喃|唸|低聲|應|回|哼|啐|吼|嚷|搖|點';
/** What has a 「…」 to it and is nobody standing there: letters, stones, books, the system, a voice out of nothing. */
const NOT_THERE = /信上|信裡|信裏|來信|的信|字條|紙條|紙上|碑|刻著|寫著|寫的|寫了|上面寫|一行字|幾個字|小字|榜上|牌子|匾|書上|書裡|冊子|抄本|命簿|系統|叮|玉簡|經文|石壁|門楣|夢裡|夢見|想起|記得|從前|聲音在|腦海|耳邊|心裡|傳來|叫做|名叫|叫作|所謂|兩個字|三個字|四個字|那句|這句|一句話/;
/** Before a name: it is spoken to, or looked at, or spoken of; not the one who speaks. */
const OBJECT = /(對|跟|向|朝|給|把|被|替|問|看|望|著|見|和|與|比|叫|喊|找|拉|扶|推|救|聽|像|到|過|去|幫|陪|等|送|謝)$/;

const NAMES = Object.entries(NAMED).map(([id, n]) => [n.name, id, n.gender]);
const byLength = [...NAMES].sort((a, b) => b[0].length - a[0].length);

/** Everyone who is named or called something in a stretch of words, in the order they come: { at, end, who }. */
function peopleIn(text, extra = []) {
  const out = [];
  const taken = (at, end) => out.some((o) => at < o.end && end > o.at);
  for (const [name, id, sex] of [...extra, ...byLength]) {
    for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) if (!taken(i, i + name.length)) out.push({ at: i, end: i + name.length, who: { id, sex } });
  }
  for (const [re, look, sex] of CALLINGS) for (const m of text.matchAll(new RegExp(re.source, 'g'))) if (!taken(m.index, m.index + m[0].length)) out.push({ at: m.index, end: m.index + m[0].length, who: { look, sex, word: m[0] } });
  return out.sort((a, b) => a.at - b.at);
}

const keyOf = (w) => w.id || `@${w.look}`;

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

/** Pages whose words would mislead, or that need to be told: the event, or event/step → an id, { look }, or null for nobody. */
export const TOLD = {};

/**
 * Who stands beside this page: { id } someone the save knows (named, or met by chance), { look, word, key } someone of no name;
 * null: nobody. scenes: what the road's scenes look like ({ event id → look }); before: who stood by the page before this one, of
 * the same story.
 */
export function speakerOf(s, pend, { scenes = null, before = null } = {}) {
  if (!pend || pend.notice || !pend.id) return null;
  const told = TOLD[`${pend.id}/${pend.step}`] !== undefined ? TOLD[`${pend.id}/${pend.step}`] : TOLD[pend.id];
  if (told !== undefined) return typeof told === 'string' ? { id: told } : told && { key: pend.id, ...told };
  const ctx = pend.ctx || {};
  if (ctx.npcId && s.npcs?.[ctx.npcId]) return { id: ctx.npcId };
  const extra = Object.values(s.npcs || {}).filter((n) => !NAMED[n.id] && n.name).map((n) => [n.name, n.id, n.gender]);
  const list = voices(`${pend.text || ''}\n${pend.result?.text || ''}`, extra, before);
  // (one who is dead does not sit there and talk)
  const v = list.find(({ who }) => !who.id || !s.npcs?.[who.id]?.dead);
  if (!v) return null;
  if (v.who.id) return v.who;
  return { ...v.who, look: scenes?.[pend.id] || v.who.look, key: `${pend.id}|${v.who.look}` };
}
