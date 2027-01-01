// 人: the people of the world keep hours. 孫掌櫃 sweeps his doorstep at
// dawn and minds the shop all day; 王二 fishes the creek in the morning;
// when the lamps are lit the town goes indoors, and only the watchman walks
// the street. Named people walk from place to place along the roads; far
// from you, they are simply where they should be. A person at home comes to
// the door when you call. Townsfolk wander, chat, and go home at night.
//
// Nothing here is saved: where everyone is follows from the hour.

import { CELL, COLS, ROWS, WORLD_W, WORLD_H } from './geo.js';
import { world, regionAt, regionIdAt, collides, isReachable, findPath, hash2, REGION_IDS, idxOf, cellX, cellY, PLAYER_R } from './terrain.js';
import { STRUCTURES, NPC_SPOTS, NPC_NOW, NPC_SHOW, WANDERERS } from './places.js';
import { NODES, PEOPLE_PLACES, mapOf } from './map.js';
import { mapId, onMapChange } from './atlas.js';
import { sameAgain, saysOf } from './heirs.js';
import { landTable, landList, landPeopleTable } from './maps/index.js';
import { about, both, lives, mark, not, said, since, until } from './when.js';
import { huFox, huOver, huState, huWhole } from './foxnight.js';
import { pitied, stallKeeper } from './houses.js';
import { PLAYERS, castOf, copied, copyOf, onStage, setFree } from './copies.js';
import { pactAs } from './beats4.js';
import { STREETS } from './twice.js';
import { GATE, TWICE, YARD } from '../content/copied.js';
import { riverBackwards } from './ferryman.js';
import { palaceNow } from './dayan.js';
import { cloudCalls } from './leijie.js';
import { cnCount, yearNow } from '../core/calendar.js';

/** Beyond this distance from you, nobody walks: they are already there. */
const SEE = 700;
const WALK = 42; // an easy walk, units per second

// ── named people's days ──

/**
 * By region: [from hour, [x, y], what they do there, facing?]. From that
 * hour on they go there and do that; before the first entry of the day,
 * the last one holds. 'home' is indoors: they come to the door if you call.
 * What they do: stand, sit, sweep, fish, drink, sword, tell, home.
 */
export const ROUTINES = {
  lin_chen: {
    qingshi_town: [
      [0, [2045, 3068], 'home'],
      [5, [2020, 3340], 'sword', -1], // before anyone is up, alone behind the 土地廟
      [7.5, [2060, 3112], 'stand'],
      [17, [1850, 3250], 'sit', -1], // watching the water
      [20, [2045, 3068], 'home'],
      [23, [2020, 3340], 'sword', -1], // and again when the town is asleep
    ],
  },
  shen_qingge: {
    qingshi_town: [
      [0, [2475, 3068], 'home'],
      [6.5, [2470, 3108], 'sword'],
      [8, [2470, 3108], 'stand'],
      [15, [2580, 3150], 'stand'], // under the willows
      [17.5, [2470, 3108], 'stand'],
      [19.5, [2475, 3068], 'home'],
    ],
  },
  sun_zg: {
    qingshi_town: [
      [0, [2185, 3205], 'home'],
      [6, [2225, 3190], 'sweep'],
      [7.5, [2185, 3205], 'stand'],
      [19, [2380, 3215], 'drink'], // a pot of tea before bed
      [21, [2185, 3205], 'home'],
    ],
  },
  wang_er: {
    qingshi_town: [
      [0, [2556, 3326], 'home'],
      [5.5, [1850, 3215], 'fish', -1],
      [10, [2290, 3140], 'sit'], // a bowl of 豆花
      [11, [2620, 3318], 'stand'], // the yard, the chickens
      [19.5, [2556, 3326], 'home'],
    ],
  },
  zhao_hu: {
    qingshi_town: [
      [0, [2330, 2962], 'home'],
      [9.5, [2340, 3172], 'stand'], // his corner
      [13, [2330, 3128], 'sit'],
      [14, [2340, 3172], 'stand'],
      [19, [2425, 3225], 'drink'],
      [23, [2330, 2962], 'home'],
    ],
  },
  song_he: {
    qingxu_temple: [
      [0, [1060, 3172], 'sit'], // he does not sleep much
      [5, [1030, 3232], 'sweep'],
      [8, [1060, 3172], 'sit'],
      [12, [1150, 3138], 'stand'], // at the well
      [13, [990, 3100], 'sit'], // under the pagoda
      [18, [1060, 3172], 'sit'],
    ],
  },
  qian_banxian: {
    luoxia_market: [
      [0, [4100, 2380], 'home'],
      [9, [4100, 2530], 'tell'],
      [12, [3960, 2625], 'stand'],
      [14, [4100, 2530], 'tell'],
      [20, [3700, 2484], 'drink'],
      [23, [4100, 2380], 'home'],
    ],
  },
  su_qingyao: {
    luoxia_market: [
      [0, [3830, 2366], 'home'],
      [8, [3910, 2612], 'stand'],
      [19, [3830, 2366], 'home'],
    ],
  },
  // (3.1) 沈清歌 up at the sect: on the landing of the steps before the gate, where the outer disciples carry their water up
  shen_up: {
    qingyun_sect: [
      [0, [4260, 1470], 'home'],
      [5.5, [4260, 1540], 'stand', -1],
      [19, [4260, 1470], 'home'],
    ],
  },
  // (3.1) 蘇清瑤's teahouse in the market: at the door from morning, at the teller's table when the lamps are lit
  su_home: {
    luoxia_market: [
      [0, [4100, 2380], 'home'],
      [7, [4044, 2528], 'stand'],
      [20, [4128, 2532], 'tell'],
      [23, [4100, 2380], 'home'],
    ],
  },
  // (3.1) home from the sea, with a broom (world/heirs.js); those who keep the others' places keep the others' hours
  a_tu: {
    qingxu_temple: [
      [0, [1084, 3186], 'home'],
      [5, [1190, 3200], 'sweep'],
      [9, [1210, 3150], 'stand'],
      [12, [1120, 3250], 'sit'],
      [15, [1190, 3240], 'sweep'],
      [19, [1084, 3186], 'home'],
    ],
  },
};
// (the other maps' people, and the other maps' days of 東荒's people: world/maps/)
Object.assign(ROUTINES, landPeopleTable('routines', ROUTINES));

/** What they say to nobody in particular, by what they are doing. */
const SAYS = {
  sun_zg: { sweep: ['又是一地落葉。'], stand: ['收草藥嘍——價錢公道——', '凝氣草、止血草，都收——'], drink: ['這茶，淡了。'] },
  wang_er: { fish: ['噓——魚要上鉤了。', '今天的魚，比我還懶。'], stand: ['咯咯咯——吃飯嘍！', '這雞，比我還能吃。'], sit: ['老李，再來一碗！'] },
  zhao_hu: { stand: ['看什麼看？', '喲，今天手頭寬裕？'], sit: ['記帳上。'], drink: ['再……再來一壺！'] },
  shen_qingge: { stand: ['哼。'] },
  song_he: { sweep: ['掃地，也是修行。'], stand: ['井水甜得很。'] },
  shen_up: { stand: ['桶，拿穩。', '腳下。看腳下。', '灑了半桶，再挑一趟。'] },
  su_home: { stand: ['裡面坐。', '茶錢先付。', '今天晚上，說一段新的。'], tell: ['話說——', '後來呢？後來我也不知道。', '說到這裡。後頭的，你們自己想。'] },
  qian_banxian: { tell: ['話說那一日，天降異象——', '欲知後事如何——', '且聽下回分解！', '啪！'], stand: ['這位客官，印堂發亮啊。'], drink: ['想當年，老夫也見過金丹真人……'] },
};

export function entryAt(list, tod) {
  let e = list[list.length - 1];
  for (const x of list) if (x[0] <= tod) e = x;
  return e;
}

/**
 * (3.1) Whose hours, or whose places, someone keeps: their own; or those of the one they came after (world/heirs.js); or, of
 * the named, those of the life they have taken up since (npc.hours: world/onward.js).
 */
const asWho = (npc, table) => (table[npc.hours] ? npc.hours : table[npc.id] ? npc.id : npc.of);

export function routineOf(npc) {
  return ROUTINES[asWho(npc, ROUTINES)]?.[npc.loc] || null;
}

function inHours([a, b], tod) {
  return a <= b ? tod >= a && tod < b : tod >= a || tod < b;
}

/** Walk along a path; true once at its end. */
function follow(ent, speed, dt) {
  const p = ent.path;
  if (!p || !p.length) {
    ent.path = null;
    ent.moving = false;
    return true;
  }
  const [tx, ty] = p[0];
  const d = Math.hypot(tx - ent.x, ty - ent.y);
  const len = speed * dt;
  if (Math.abs(tx - ent.x) > 0.5) ent.face = tx < ent.x ? -1 : 1;
  if (d <= len + 0.5) {
    ent.x = tx;
    ent.y = ty;
    p.shift();
    if (!p.length) {
      ent.path = null;
      ent.moving = false;
      return true;
    }
  } else {
    ent.x += ((tx - ent.x) / d) * len;
    ent.y += ((ty - ent.y) / d) * len;
  }
  ent.moving = true;
  return false;
}

function walkersOf(L) {
  if (!L.walkers) L.walkers = {};
  return L.walkers;
}

/** Set someone down where their hour says, doing what it says. */
function settle(k, e) {
  k.entry = e;
  k.x = e[1][0];
  k.y = e[1][1];
  k.act = e[2];
  k.inside = e[2] === 'home';
  if (e[3]) k.face = e[3];
  k.path = null;
  k.moving = false;
}

function walkerOf(s, L, npc) {
  const list = routineOf(npc);
  if (!list) return null;
  const W = walkersOf(L);
  let k = W[npc.id];
  if (!k || k.region !== npc.loc) {
    k = W[npc.id] = { id: npc.id, region: npc.loc, face: 1 };
    settle(k, entryAt(list, s.tod ?? 12));
  }
  return k;
}

function updateWalkers(s, L, dt) {
  const w = s.world;
  // hours went by in a blink (a rest, an event): everyone is already where they were going
  const now = s.day * 24 + s.tod;
  const jumped = L.peopleClock !== undefined && (now - L.peopleClock > 1.5 || now < L.peopleClock);
  L.peopleClock = now;
  for (const npc of Object.values(s.npcs)) {
    if (!npc.alive || !npc.named || !npc.loc || mapOf(npc.loc) !== mapId()) continue;
    const k = walkerOf(s, L, npc);
    if (!k) continue;
    const e = entryAt(routineOf(npc), s.tod);
    const seen = !jumped && (Math.hypot(k.x - w.x, k.y - w.y) < SEE || Math.hypot(e[1][0] - w.x, e[1][1] - w.y) < SEE);
    if (e !== k.entry) {
      if (!seen) {
        settle(k, e);
        continue;
      }
      // time to go: out of the door, along the road
      k.entry = e;
      k.inside = false;
      k.act = 'walk';
      k.path = findPath(null, k.x, k.y, e[1][0], e[1][1]) || [[e[1][0], e[1][1]]];
    }
    if (!k.path) continue;
    if (!seen) {
      settle(k, e);
      continue;
    }
    // someone is walking up to talk to them: they wait
    if (L.then?.kind === 'npc' && L.then.id === npc.id) {
      k.moving = false;
      continue;
    }
    if (follow(k, WALK, dt)) settle(k, e);
  }
}

/** A fixed-for-the-month spot for a stranger you know, somewhere in their region. */
const strangerPlace = new Map();
function strangerSpot(s, npc) {
  const month = Math.floor(s.day / 30);
  const key = `${npc.id}:${npc.loc}:${month}`;
  if (strangerPlace.has(key)) return strangerPlace.get(key);
  const g = world();
  const ridx = REGION_IDS.indexOf(npc.loc);
  const at = NODES[npc.loc].at;
  let best = null;
  for (let tries = 0; tries < 60 && !best; tries++) {
    const a = hash2(month, tries, npc.id.length * 97 + Number(npc.id.slice(1)) || 1) * Math.PI * 2;
    const r = 60 + hash2(tries, month, 7) * 360;
    const x = at[0] + Math.cos(a) * r;
    const y = at[1] + Math.sin(a) * r;
    if (x < CELL || y < CELL || x > WORLD_W - CELL || y > WORLD_H - CELL) continue;
    const k = idxOf(Math.floor(x / CELL), Math.floor(y / CELL));
    if (g.reg[k] !== ridx || !g.reach[k]) continue;
    if (collides(null, x, y, PLAYER_R + 4)) continue;
    best = [Math.round(x), Math.round(y)];
  }
  const spot = best || at;
  strangerPlace.set(key, spot);
  return spot;
}

/**
 * Everyone you could call on, where they are now: { id, x, y, named, met,
 * name, npc, act, moving, face, inside, say }. `inside`: at home behind the
 * door (still there if you knock).
 */
export function peopleNow(s, L) {
  const out = [];
  for (const npc of Object.values(s.npcs)) {
    // (somewhere on another map: not here)
    if (!npc.alive || !npc.loc || mapOf(npc.loc) !== mapId()) continue;
    if (npc.named) {
      if (NPC_SHOW[npc.id] && !NPC_SHOW[npc.id](s)) continue;
      const k = walkerOf(s, L, npc);
      if (k) {
        out.push({
          id: npc.id, x: k.x, y: k.y, named: true, met: npc.met, name: npc.met ? npc.name : npc.title, npc,
          act: k.moving ? 'walk' : k.act, moving: k.moving, face: k.face, inside: k.inside && !k.moving, fixed: !!k.entry?.[3], say: sayOf(L, k),
        });
        continue;
      }
      const spot = NPC_SPOTS[asWho(npc, NPC_SPOTS)]?.[npc.loc];
      if (!spot) continue;
      const [x, y, act = 'stand'] = NPC_NOW[npc.id]?.(s) || (typeof spot === 'function' ? spot(s) : spot);
      out.push({ id: npc.id, x, y, named: true, met: npc.met, name: npc.met ? npc.name : npc.title, npc, act });
    } else if (npc.met && npc.role !== 'robber' && PEOPLE_PLACES.includes(npc.loc)) {
      // (a robber you met on the road does not stand about afterwards waiting for a chat)
      const [x, y] = strangerSpot(s, npc);
      out.push({ id: npc.id, x, y, named: false, met: true, name: npc.name, npc, act: 'stand' });
    }
  }
  return out;
}

// ── townsfolk ──

/**
 * What they talk about, by region. (3.1) A line: words; or [words, when they are said]; or (s) => words, or nothing: whom
 * they speak of comes and goes, and so does what there was to say (world/when.js, houses.js).
 */
const elder = (s) => s.npcs.shen_qingge?.alive && s.npcs.shen_qingge.loc === 'qingyun_sect';
export const FOLK_LINES = {
  qingshi_town: [
    '今年的雨水不錯，稻子長得好。',
    (s) => pitied(s) && `聽說${pitied(s)}家那個少爺……唉，可惜了。`,
    ['王二那小子又去河邊摸魚了。', both(lives('wang_er'), until(3030))],
    about('sun_zg', '孫掌櫃', 'h_chun', (name) => `回春堂的${name}，收草藥從不壓價。`),
    ['趙虎那幫人又在街口收份子錢了。', both(lives('zhao_hu'), until(3030), not(mark('zhao_changed')))],
    ['夜裡別往鎮東走，那邊的荒廟不乾淨。', both(lives('hu_sanniang'), not(huOver))],
    // (3.1) after her 雷劫
    ['鎮東那間廟有人住了。一個姑娘，白衣服，冬天也光著腳。', huWhole],
    ['鎮東的廟裡真有一隻狐狸，白的。擱隻雞在門口，隔天就剩骨頭。', huFox],
    [(s) => (huState(s).end === 'none' ? null : '那一年九月初九，雷在鎮東落了半夜。我家的雞三天沒下蛋。'), huOver],
    ['豆花三文錢一碗，我爺爺小時候就是三文錢。', since(3060)],
    [(s) => `那棵老槐樹底下，下棋的換了${cnCount(2 + Math.floor((yearNow(s) - 3060) / 40))}代人，棋還沒下完。`, since(3060)],
    ['搬來的那戶人家姓陸，搬來那天，連門口的石獅子都沒換。', both(since(3090, 3), until(3110))],
    ['老人說，這鎮上出過三個神仙。一個姓林，一個姓沈，還有一個，沒人記得姓什麼了。', since(3100)],
    ['林家大門又姓林了。同一個姓，不是同一家。', both(since(3190, 3), until(3210))],
  ],
  luoxia_market: [
    '一顆聚氣丹三十塊？搶錢啊。', '聽說黑風林最近又死了人。',
    ['茶樓的錢半仙，嘴裡沒一句真話，可就是好聽。', lives('qian_banxian')],
    '拍賣會每年十月開，壓軸的東西，一年比一年邪乎。', '別在坊市裡動手，執法隊可不是吃素的。', '想去中州？先活到築基再說吧。',
    ['茶樓的老闆娘說書，說到一半就不說了，說後頭的她也不知道。', both(mark('su_home'), lives('su_qingyao'))],
    ['茶樓的老闆娘，頭髮一根也沒白。我爺爺小時候，她就坐在那張桌子上。', both(mark('su_home'), lives('su_qingyao'), since(3110))],
    ['執法隊換了一任又一任隊長，規矩一個字沒換。', since(3060)],
  ],
  farmland: [
    '靈溪的水澆出來的稻子，特別香。', '前些天田埂邊挖出個瓦罐，可惜是空的。', '天要下雨了，得趕緊收。',
    ['那塊石墩別坐。陳家的人，都坐那裡。', both(since(3066), not(mark('chen_letter')))],
    ['陳家門口那塊石墩？從前天天有人坐。現在曬蘿蔔乾。', both(since(3030), mark('chen_letter'))],
  ],
  qingyun_sect: [
    '外門大比快到了，師兄們都在閉關。', '藏經閣的老執事，脾氣古怪得很。', '聽說丹房又炸爐了。',
    ['沈長老罰起人來，從來不抬嗓子。你寧可她罵你。', both(elder, since(3060))],
    ['掃廣場的那把掃帚，比掌門的年紀還大。', since(3060)],
  ],
  ...landTable('folk'),
};
/** What is talked of in the street there now. */
export const folkLines = (s, region) => [
  ...said(s, FOLK_LINES[region] || FOLK_LINES.qingshi_town),
  // ((3.1) since somebody noticed that he had said it before: world/twice.js)
  ...(s.vars?.copy?.said && STREETS.includes(region) ? TWICE.since : []),
];

/** What the street sounds like: short things people call out as you pass. */
const CALLS = {
  qingshi_town: ['今天的菜真貴。', '娘，我要吃糖葫蘆！', '讓一讓，讓一讓！', '回來吃飯——', '這天，怕是要下雨。'],
  luoxia_market: ['上好的符籙，一張五塊靈石！', '便宜賣了，便宜賣了！', '道友，看看法器？', '讓一讓！', '聽說了嗎？聚寶閣又進新貨了。'],
  farmland: ['今年收成好。', '天要下雨了。', '牛呢？誰看見我的牛了？'],
  qingyun_sect: ['師兄早。', '又要挑水了……', '噓，執事來了。'],
  ...landTable('calls'),
};
/** What is called out there now. */
export const callLines = (s, region) => cloudCalls(s, region, said(s, CALLS[region]));

// ── (3.1) the play before the two gates, while it waits for you to come upon it (copies.js onStage) ──

const cast = (s) => castOf(copyOf(s));
/** Before 林家's: everyone stands where they stood the first time. (then, the boy was 林塵 himself, and that is where he stands of a morning) */
const atGate = (s) => onStage(s, 'lin_gate') !== null;
const gateAgain = (s) => onStage(s, 'lin_gate') > 0;
/** …three years on, before 沈家's (the first time, the two of them were people with days of their own). */
const inYard = (...ends) => (s) => onStage(s, 'shen_gate') > 0 && ends.includes(pactAs(s, copyOf(s)));
/** One of them: what they look like, and what they say, as far as it can still be read. */
const part = (s, name, { calls, chat }) => ({ name, look: PLAYERS[name], calls: calls.map((t) => copied(t, copyOf(s))), chat: chat.map((t) => copied(t, copyOf(s))) });
const player = (who, as = null) => (s) => {
  const words = YARD[as || pactAs(s, copyOf(s))] || YARD.copied;
  // (out of their parts, their words are their own, and whole)
  const mine = words[who] || YARD.copied[who];
  const name = cast(s)[who];
  return words === YARD.copied ? part(s, name, mine) : { name, look: PLAYERS[name], ...mine, ...(words === YARD.bare && who === 'boy' ? { look: `${PLAYERS[name]}_smith` } : {}) };
};
const STAGE = { region: 'qingshi_town', hours: [0, 24], act: 'stand' };
const ON_STAGE = [
  { ...STAGE, id: 'cp_steward', name: '管事', look: 'steward', at: [2010, 3060], face: 1, act: 'tell', aloud: true, when: atGate, who: (s) => ({ ...part(s, `${cast(s).hers}家管事`, GATE.steward), look: 'steward' }) },
  { ...STAGE, id: 'cp_front', name: '轎夫', look: 'bearer', at: [1899, 3096], face: 1, when: atGate, ...GATE.front },
  { ...STAGE, id: 'cp_rear', name: '轎夫', look: 'bearer', at: [1981, 3096], face: -1, when: atGate, who: (s) => ({ calls: GATE.rear.calls, chat: copyOf(s) ? GATE.rear.again : GATE.rear.chat }) },
  { ...STAGE, id: 'cp_boy', name: '少年', look: 'lu_ran', at: [2060, 3112], face: -1, when: gateAgain, who: (s) => part(s, cast(s).boy, GATE.boy) },
  { ...STAGE, id: 'cp_yard_boy', name: '少年', look: 'lu_ran', at: [2512, 3094], face: 1, when: inYard('copied', 'won', 'bare'), who: player('boy') },
  { ...STAGE, id: 'cp_yard_girl', name: '小姐', look: 'gu_wan', at: [2574, 3094], face: -1, when: inYard('copied', 'won', 'bare'), who: player('girl') },
  { ...STAGE, id: 'cp_alone', name: '小姐', look: 'gu_wan', at: [2540, 3092], face: -1, aloud: true, when: inYard('gone'), who: player('girl', 'gone') },
  // (at the bean curd, and not at the gate at all)
  { ...STAGE, id: 'cp_bowl_boy', name: '少年', look: 'lu_ran', at: [2276, 3146], face: 1, act: 'sit', aloud: true, when: inYard('both'), who: player('boy', 'both') },
  { ...STAGE, id: 'cp_bowl_girl', name: '小姐', look: 'gu_wan', at: [2326, 3148], face: -1, act: 'sit', aloud: true, when: inYard('both'), who: player('girl', 'both') },
];

/**
 * Townsfolk with a place and an hour of their own. (3.1) who: (s) => who has it now and what they are at, { name, look, act,
 * face, calls, chat }; their lines come and go as the street's do. when: (s) => whether they are there at all (these days).
 * aloud: they talk to the whole street, one line after the other, and are heard before the rest of it.
 */
export const EXTRAS = [
  {
    id: 'tofu_li', region: 'qingshi_town', name: '老李頭', look: 'vendor', at: [2318, 3100], face: 1, hours: [6, 19.5], act: 'stand', who: stallKeeper,
    calls: ['豆花——熱豆花——', '三文錢一碗，加糖不加錢！'],
  },
  {
    id: 'chess_a', region: 'qingshi_town', name: '下棋的老頭', look: 'elder', at: [2492, 3200], face: 1, hours: [8, 17.5], act: 'sit',
    calls: ['將軍！', '嘿嘿，這步妙。'], chat: ['「觀棋不語真君子。」老頭頭也不抬。'],
  },
  {
    id: 'chess_b', region: 'qingshi_town', name: '下棋的老頭', look: 'villager', at: [2528, 3200], face: -1, hours: [8, 17.5], act: 'sit',
    calls: ['悔棋不算！', '等等，我再想想……'], chat: ['「別吵，我在想棋。」'],
  },
  {
    id: 'watchman', region: 'qingshi_town', name: '更夫', look: 'watchman', hours: [19.5, 5], act: 'gong', patrol: [[1900, 3130], [2680, 3125]], calls: 'watch',
    chat: [
      ['「夜裡少出門。鎮東的荒廟，前些天又有人看見鬼火。」', both(lives('hu_sanniang'), not(huOver))],
      ['「鎮東那位姑娘，夜裡也不點燈。她說她看得見。」', huWhole],
      '「我打了二十年的更，什麼沒見過？就是沒見過太平年。」',
      ['「我師父那面鑼，扣在他自己的碑上了。我這面是新打的。新的，沒有舊的傳得遠。」', since(3060)],
    ],
  },
  {
    id: 'drunk', region: 'luoxia_market', name: '醉漢', look: 'drunk', at: [3725, 2490], hours: [20, 2.5], act: 'stagger', wander: 46,
    calls: ['再……再來一壺！', '我、我沒醉！', '嗝。'],
    chat: ['「想當年，老子也是築過基的……築、築過基的人，嗝，不跟你一般見識。」', '「你知道聚寶閣底下埋著什麼嗎？……嗝。我也不知道。」'],
  },
  {
    // (3.1) at the fire of 百煉坊 since before anybody can remember, and never the same one (world/fan.js keeper)
    id: 'smith_han', region: 'luoxia_market', name: '鐵匠老韓', look: 'smith', at: [4244, 2653], face: 1, hours: [6, 19.5], act: 'stand',
    calls: ['叮——當。', '叮、叮——當。', '火！別讓它睡著！'],
    chat: [
      '「要打什麼，跟前頭說。要看打鐵，站遠一點。」',
      '「鐵不騙人。你騙它，它也不騙你。」',
      '「人家來找的是老韓。我是哪一個老韓，不要緊。」',
      '老韓拿鉗子夾起一塊鐵，看了看顏色，又放了回去。「急什麼。」他說。也不知道是跟你說，還是跟鐵說。',
    ],
  },
  {
    // …and the boy at the bellows, who will be 老韓 himself one day
    id: 'smith_boy', region: 'luoxia_market', name: '小釘子', look: 'bellows_boy', at: [4188, 2652], face: 1, hours: [6, 19.5], act: 'stand',
    calls: ['呼——哧。呼——哧。', '師父，火紅了！', '師父，吃飯了沒？'],
    chat: [
      '「別跟我說話。」小釘子兩眼發直，「我數到幾了？」',
      '「風箱急了它嗆，慢了它睡。」小釘子說，「師父說的。師父的師父也這麼說。」',
      '「小時候都叫小釘子，長大了都叫老韓。」他想了想，「我長得慢。」',
    ],
  },
  ...ON_STAGE,
  // (the other maps' own: world/maps/)
  ...landList('extras'),
];

/** One of them as they are now: who it is, and what they have to say. */
export function extraNow(s, x) {
  const now = { ...x, ...x.who?.(s) };
  return { ...now, calls: now.calls === 'watch' ? now.calls : said(s, now.calls), chat: said(s, now.chat) };
}

/**
 * (3.1) Since somebody walked out of a story that was written for him (world/copies.js setFree), more people are about who are
 * not on their way to anything: half as many again as walk that street anyway, wherever there is a street to speak of.
 */
const ROAM = [
  '「我？一介散修。」',
  '「從前榜上有我的名字，要爬到第幾名，都是寫好的。現在我賣傘。傘好賣。」',
  '「往東走。東邊沒有什麼事，就是沒去過。」',
  '「我本來要去報仇。走到半路，想不起來是什麼仇，就在這裡住下了。」',
  '「昨天有人問我，往後打算當什麼。我說還沒想。他說，那就好。」',
  '「聽說有人說了一聲『好』，轉身就走了。原來可以這樣。」',
  '「我有一個師父，三個仇人，一門娃娃親。上個月，都跟他們說清楚了。」',
];

/** Whoever stands there now stands there (once a day, and when the great river turns, or the palace empties; the street is built only once). */
function keepUp(s, L) {
  const now = `${s.day}${riverBackwards(s) ? ' back' : ''} ${palaceNow(s)}`;
  if (L.folkDay === now) return;
  L.folkDay = now;
  if (setFree(s) && !L.roam) {
    L.roam = true;
    for (const [region, n] of Object.entries(WANDERERS)) {
      if (mapOf(region) !== mapId() || n < 5) continue;
      folkOf(L).push(...passers(region, Math.ceil(n / 2), 'sanxiu').map((f, i) => ({ ...f, name: '散修', chat: ROAM.map((_, j) => ROAM[(i * 3 + j) % ROAM.length]) })));
    }
  }
  for (const f of folkOf(L)) {
    if (!f.extra) continue;
    const { name, look, calls, chat, act, face } = extraNow(s, f.as);
    Object.assign(f, { name, look, calls, chat, act });
    if (f.as.who && face) f.face = face;
  }
}

const GENG = ['一', '二', '三', '四', '五'];
function watchCall(s, n) {
  const h = s.tod;
  const g = h >= 19 && h < 21 ? 0 : h >= 21 && h < 23 ? 1 : h >= 23 || h < 1 ? 2 : h < 3 ? 3 : 4;
  return [`咚——咚！${GENG[g]}更天——`, '天乾物燥——小心火燭——', g === 2 ? '三更天——平安無事——' : '關門關窗——防偷防盜——'][n % 3];
}

const HOUSES = new Set(['house', 'farmhouse', 'mansion', 'shop', 'teahouse', 'hut', 'hall', 'bighall']);
let doorCache = null;
// (another map: other houses)
onMapChange(() => (doorCache = null));
/** The doors of a region's houses (in front of each, where you would knock). */
export function doorsOf(region) {
  if (!doorCache) {
    doorCache = {};
    for (const st of STRUCTURES) {
      if (!HOUSES.has(st.sprite)) continue;
      // the front (the side you see), else wherever the house can be got into from
      let door = null;
      for (const side of [1, -1]) {
        for (const dy of [14, 24, 34, 44]) {
          for (const dx of [0, -20, 20, -34, 34]) {
            const x = st.x + dx;
            const y = st.y + side * (st.h / 2 + dy);
            if (!door && !collides(null, x, y, 8) && isReachable(x, y)) door = [x, y];
          }
        }
      }
      if (!door) continue;
      const r = regionIdAt(door[0], door[1]);
      (doorCache[r] = doorCache[r] || []).push(door);
    }
  }
  return doorCache[region] || [];
}

/** So many who walk about a region, each with a place and a door of their own. look: what all of them look like; else each as it falls. */
function passers(region, n, look = null) {
  const g = world();
  const out = [];
  const ridx = REGION_IDS.indexOf(region);
  const at = NODES[region].at;
  const cand = [];
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const k = idxOf(i, j);
      if (g.reg[k] !== ridx || !g.reach[k] || g.solidCell[k]) continue;
      const x = cellX(i);
      const y = cellY(j);
      if (Math.hypot(x - at[0], y - at[1]) > 520) continue;
      cand.push([x, y]);
    }
  }
  const doors = doorsOf(region);
  // (those of one look come after the others: other numbers, other places)
  const from = look ? 100 : 0;
  for (let m = from; m < from + n && cand.length; m++) {
    const [x, y] = cand[Math.floor(hash2(m, ridx, 77) * cand.length)];
    // home: the nearest door; some stay out late (the market never quite sleeps)
    let door = null;
    for (const d of doors) if (!door || Math.hypot(d[0] - x, d[1] - y) < Math.hypot(door[0] - x, door[1] - y)) door = d;
    const owl = hash2(m, ridx, 81) < (region === 'luoxia_market' ? 0.3 : 0.12);
    out.push({
      id: `${region}:${m}`, region, name: '路人', x, y, hx: x, hy: y, tx: x, ty: y, wait: hash2(m, ridx, 79) * 4, look: look ?? Math.floor(hash2(m, ridx, 78) * 6), face: 1,
      line: Math.floor(hash2(m, ridx, 80) * 99), door, owl, bed: 19.5 + hash2(m, ridx, 82) * 2, rise: 5.5 + hash2(m, ridx, 83) * 2, inside: false,
    });
  }
  return out;
}

function folkOf(L) {
  if (L.folk) return L.folk;
  L.folk = [];
  const here = mapId();
  for (const [region, n] of Object.entries(WANDERERS)) if (mapOf(region) === here) L.folk.push(...passers(region, n));
  for (const x of EXTRAS) {
    if (mapOf(x.region) !== here) continue;
    const [px, py] = x.at || x.patrol[0];
    L.folk.push({ ...x, as: x, extra: true, x: px, y: py, face: x.face || 1, leg: 1, wait: 0, line: 0, inside: false, tx: px, ty: py });
  }
  return L.folk;
}

const extraOut = (s, f) => inHours(f.hours, s.tod) && (!f.when || f.when(s));
function folkOut(s, f) {
  if (f.extra) return extraOut(s, f);
  return !f.inside;
}

function updateFolk(s, L, dt, jumped) {
  const w = s.world;
  for (const f of folkOf(L)) {
    const far = Math.abs(f.x - w.x) > SEE * 1.6 || Math.abs(f.y - w.y) > SEE * 2;
    if (f.extra) {
      updateExtra(s, L, f, dt, far);
      continue;
    }
    const night = !f.owl && (s.tod >= f.bed || s.tod < f.rise);
    if (night) {
      if (f.inside) continue;
      // home for the night: walk to the door (if someone is watching), then in
      const seen = !jumped && Math.hypot(f.x - w.x, f.y - w.y) < SEE;
      if (!f.door) {
        if (!seen) f.inside = true;
      } else if (!seen) {
        f.inside = true;
        f.path = null;
        [f.x, f.y] = f.door;
        continue;
      } else {
        if (!f.homeward) {
          f.homeward = true;
          f.path = findPath(null, f.x, f.y, f.door[0], f.door[1]) || [f.door.slice()];
        }
        if (L.then?.folk === f) {
          f.moving = false;
          continue;
        }
        if (follow(f, 34, dt)) {
          f.inside = true;
          f.homeward = false;
        }
        continue;
      }
    } else if (f.inside) {
      // morning: out of the door and back to the street
      f.inside = false;
      f.homeward = false;
      f.path = null;
      f.tx = f.hx;
      f.ty = f.hy;
      f.wait = Math.random() * 2;
    } else if (f.homeward) {
      // day broke before they got home
      f.homeward = false;
      f.path = null;
    }
    if (far || f.inside) continue;
    if (L.then?.folk === f) {
      f.moving = false;
      continue;
    }
    if (f.wait > 0) {
      f.wait -= dt;
      f.moving = false;
      continue;
    }
    const d = Math.hypot(f.tx - f.x, f.ty - f.y);
    if (d < 4) {
      f.wait = 1.5 + Math.random() * 5;
      const a = Math.random() * Math.PI * 2;
      const r = 30 + Math.random() * 150;
      f.tx = f.hx + Math.cos(a) * r;
      f.ty = f.hy + Math.sin(a) * r;
      continue;
    }
    const sp = 38 * dt;
    const nx = f.x + ((f.tx - f.x) / d) * sp;
    const ny = f.y + ((f.ty - f.y) / d) * sp;
    if (collides(s, nx, ny, 9) || regionAt(s, nx, ny) !== f.region) {
      f.tx = f.x;
      f.ty = f.y;
      continue;
    }
    if (Math.abs(nx - f.x) > 0.01) f.face = nx < f.x ? -1 : 1;
    f.x = nx;
    f.y = ny;
    f.moving = true;
  }
}

function updateExtra(s, L, f, dt, far) {
  if (!extraOut(s, f) || far) {
    f.moving = false;
    return;
  }
  if (L.then?.folk === f) {
    f.moving = false;
    return;
  }
  if (f.patrol) {
    // up the street and back, a pause at each end
    if (f.wait > 0) {
      f.wait -= dt;
      f.moving = false;
      return;
    }
    if (!f.path) f.path = [f.patrol[f.leg].slice()];
    if (follow(f, 28, dt)) {
      f.leg = (f.leg + 1) % f.patrol.length;
      f.wait = 3 + Math.random() * 3;
    }
    return;
  }
  if (f.wander) {
    if (f.wait > 0) {
      f.wait -= dt;
      f.moving = false;
      return;
    }
    if (!f.path) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * f.wander;
      const tx = f.at[0] + Math.cos(a) * r;
      const ty = f.at[1] + Math.sin(a) * r;
      if (collides(s, tx, ty, 9)) {
        f.wait = 1;
        return;
      }
      f.path = [[tx, ty]];
    }
    if (follow(f, 14, dt)) f.wait = 2 + Math.random() * 4;
  }
}

/** Townsfolk out and about now (the ones indoors are not). */
export function folkNow(s, L) {
  keepUp(s, L);
  return folkOf(L).filter((f) => folkOut(s, f));
}

/** What a townsperson says when you talk to them. */
export function folkChat(s, f) {
  f.line += 1;
  if (f.chat) return f.chat[f.line % f.chat.length];
  const lines = folkLines(s, f.region);
  const fresh = s.rumors.find((r) => !r.read && r.kind !== 'npc');
  if (fresh && f.line % 3 === 0) {
    fresh.read = true;
    return `「聽說了嗎？」${fresh.text}`;
  }
  return `「${lines[f.line % lines.length]}」`;
}

// ── what people say as you pass ──

function sayOf(L, ent) {
  return ent.sayUntil > L.t ? ent.say : null;
}

export function speak(L, ent, text, secs = 3.6) {
  ent.say = text;
  ent.sayUntil = L.t + secs;
}

/** (3.1) For a moment everybody in the street has stopped (world/twice.js). */
const stands = (L) => {
  for (const e of [...folkOf(L), ...Object.values(walkersOf(L))]) Object.assign(e, { moving: false, sayUntil: 0 });
};

function updateChatter(s, L, dt) {
  const w = s.world;
  keepUp(s, L);
  // the watchman calls the hours whether anyone listens or not
  for (const f of folkOf(L)) {
    if (f.calls !== 'watch' || !extraOut(s, f)) continue;
    f.callT = (f.callT ?? 2) - dt;
    if (f.callT > 0) continue;
    f.callT = 9 + Math.random() * 5;
    f.line += 1;
    const d = Math.hypot(f.x - w.x, f.y - w.y);
    if (d < 900) speak(L, f, watchCall(s, f.line));
    if (d >= 400 && d < 1400 && L.heardWatch !== s.day) {
      L.heardWatch = s.day;
      L.feed.push({ kind: 'ambient', text: `遠處傳來打更聲：「${watchCall(s, 1)}」` });
    }
  }
  L.chatT = (L.chatT ?? 3) - dt;
  if (L.chatT > 0) return;
  L.chatT = 3.5 + Math.random() * 5;
  const cands = [];
  for (const f of folkOf(L)) {
    if (!folkOut(s, f) || f.calls === 'watch' || f.sayUntil > L.t) continue;
    if (Math.hypot(f.x - w.x, f.y - w.y) > 300) continue;
    const lines = f.calls || callLines(s, f.region);
    if (lines.length) cands.push([f, lines]);
  }
  for (const k of Object.values(walkersOf(L))) {
    if (k.inside || k.moving || k.sayUntil > L.t) continue;
    if (Math.hypot(k.x - w.x, k.y - w.y) > 300) continue;
    // ((3.1) the fourth of a line says what the first said)
    const n = s.npcs[k.id];
    const lines = SAYS[sameAgain(n) ? n.of : n?.hours || k.id]?.[k.act] || saysOf(n);
    if (lines?.length) cands.push([k, lines]);
  }
  if (!cands.length) return;
  const aloud = cands.filter(([e]) => e.aloud && e !== L.lastSpeaker);
  const from = aloud.length && Math.random() < 0.75 ? aloud : cands;
  const [ent, lines] = from[Math.floor(Math.random() * from.length)];
  if (ent === L.lastSpeaker && cands.length > 1) return;
  L.lastSpeaker = ent;
  // (who talks to the whole street says things in their order)
  if (ent.aloud) ent.said = (ent.said ?? -1) + 1;
  speak(L, ent, lines[ent.aloud ? ent.said % lines.length : Math.floor(Math.random() * lines.length)]);
}

/** The people of the world, for a frame. */
export function updatePeople(s, L, dt) {
  if (L.hush > L.t) {
    stands(L);
    return;
  }
  const before = L.peopleClock;
  updateWalkers(s, L, dt);
  updateFolk(s, L, dt, before !== undefined && (L.peopleClock - before > 1.5 || L.peopleClock < before));
  updateChatter(s, L, dt);
}
