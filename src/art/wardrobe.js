// (3.1) What people put on. You, by what you have become; the 散修 you met by
// chance, each by their own name, trade and years; and the townsfolk of every
// map in that map's cloth: cotton and straw hats in 東荒, indigo and silver in
// 南嶺, turbans in 西漠, fur in 北原, silk in 中州, bare shins by the sea.
// Only to look at: nothing in the rules reads any of it.

import { LOOKS, FOLK_LOOKS, HEIR_LOOKS } from './figures.js';
import { SCENE_LOOKS, lookOf } from './scenery.js';
import { hashStr } from '../core/rng.js';
import { mapId } from '../world/atlas.js';
import { atWork } from '../world/fan.js';

const kept = new Map();
const keep = (key, make) => {
  let look = kept.get(key);
  if (!look) {
    if (kept.size > 400) kept.clear();
    kept.set(key, (look = make()));
  }
  return look;
};
/** A few numbers in 0…1 out of a name, always the same. */
const dice = (name) => {
  let h = hashStr(name) >>> 0;
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    h = (h ^ (h >>> 13)) >>> 0;
    return (h % 9973) / 9973;
  };
};
const of = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];

// ── you ──

const RED = [204, 54, 46];
const HERO = [
  // 凡人: a short jacket, straw sandals
  { robe: [84, 96, 122], trim: [150, 118, 82], legs: [96, 88, 78], hair: 'bun', ribbon: RED, short: true, sandals: true },
  // 煉氣: a cotton robe and a satchel
  LOOKS.player,
  // 築基: better cloth, a silver crown, a jade at the waist
  { robe: [54, 74, 116], trim: [214, 190, 136], hair: 'bun', ribbon: RED, crown: [212, 220, 230], jade: true, strap: [132, 96, 62], sleeve: 'mid' },
  // 金丹: a dark coat over a pale robe, gold at the edge
  { robe: [206, 214, 226], trim: [222, 188, 108], coat: [40, 54, 92], hair: 'bun', ribbon: RED, crown: [232, 196, 104], jade: true, sleeve: 'wide' },
  // 元嬰: the hair let down, white under blue-black
  { robe: [236, 238, 240], trim: [228, 192, 108], coat: [32, 42, 76], hair: 'long', ribbon: RED, crown: [236, 202, 112], jade: [176, 224, 206], sleeve: 'wide', hemBand: 2 },
  // 化神: nothing on it any more but the light
  { robe: [246, 246, 244], trim: [214, 196, 150], coat: [24, 28, 48], hair: 'long', ribbon: RED, crown: [240, 232, 204], jade: [214, 236, 240], sleeve: 'wide', hemBand: 2 },
];

/** (3.0.4) The same cloth cut for a woman, for whoever began the life as one (until then she was drawn as he is). */
const HERO_F = [
  { robe: [84, 96, 122], trim: [150, 118, 82], legs: [96, 88, 78], hair: 'long', knot: true, ribbon: RED, short: true, sandals: true, fem: true },
  { robe: [58, 70, 98], trim: [196, 170, 120], skirt: [86, 102, 134], hair: 'long', knot: true, ribbon: RED, strap: [132, 96, 62], fem: true },
  { robe: [54, 74, 116], trim: [214, 190, 136], skirt: [92, 116, 160], hair: 'long', ribbon: RED, crown: [212, 220, 230], jade: true, strap: [132, 96, 62], sleeve: 'mid', fem: true },
  { robe: [206, 214, 226], trim: [222, 188, 108], skirt: [176, 190, 214], coat: [40, 54, 92], hair: 'long', ribbon: RED, crown: [232, 196, 104], jade: true, sleeve: 'wide', fem: true },
  { robe: [236, 238, 240], trim: [228, 192, 108], skirt: [204, 212, 226], coat: [32, 42, 76], hair: 'long', ribbon: RED, crown: [236, 202, 112], jade: [176, 224, 206], sleeve: 'wide', hemBand: 2, fem: true },
  { robe: [246, 246, 244], trim: [214, 196, 150], skirt: [226, 230, 236], coat: [24, 28, 48], hair: 'long', ribbon: RED, crown: [240, 232, 204], jade: [214, 236, 240], sleeve: 'wide', hemBand: 2, fem: true },
];

/** What you carry shows: a sword in its sheath over the shoulder, a bow and its arrows; the rest as they are. */
const SHEATH = { qinggang_sword: [96, 62, 48], hantie_sword: [64, 84, 122], qingfeng_sword: [58, 104, 88], duantian_sword: [58, 52, 66], kuishou_sword: [150, 44, 42], yanguang_sword: [108, 92, 150] };

/** (3.1) …and behind the counter of one of the five shops (world/fan.js): what anybody wears there, and an apron; whatever you carry is put away. */
const WORKS = Object.fromEntries([['m', HERO[0]], ['f', HERO_F[0]]].map(([k, own]) => [k, { ...own, apron: [214, 204, 180], sleeve: undefined }]));

/** You, as you are now. (LOOKS.player is set to it by the views, so that whatever draws you draws the same.) */
export function heroLook(s) {
  if (atWork(s)) return WORKS[s.player.gender === '女' ? 'f' : 'm'];
  const n = Math.max(0, Math.min(HERO.length - 1, s?.player?.realm ?? 1));
  const w = s?.player?.weapon;
  const her = s?.player?.gender === '女';
  const own = (her ? HERO_F : HERO)[n];
  if (!w) return own;
  return keep(`hero|${her ? 'f' : 'm'}|${n}|${w}`, () => ({ ...own, arm: w, ...(w === 'hunting_bow' ? { bow: true } : SHEATH[w] ? { sword: true, scabbard: SHEATH[w] } : { carry: w }) }));
}

// ── the 散修 met by chance ──

const WANDER = [[86, 110, 100], [112, 96, 74], [92, 104, 126], [128, 92, 72], [78, 84, 96], [120, 118, 98], [104, 78, 92], [70, 96, 110], [142, 122, 92], [96, 112, 82]];
const WANDER_F = [[196, 160, 168], [150, 176, 190], [170, 190, 160], [206, 178, 130], [168, 150, 186], [120, 150, 160], [214, 200, 186]];
const TRIMS = [[46, 48, 54], [150, 60, 46], [186, 158, 104], [62, 78, 96], [90, 66, 48], [206, 200, 182]];
const RIBBONS = [[70, 96, 140], [150, 120, 70], [96, 128, 110], [120, 90, 130], null, null];

/** From when and until when the years show, by realm (凡人, 煉氣, 築基, 金丹, 元嬰, 化神: they live to 70, 120, 220, 520, 1020, 2500). */
const YEARS = [[36, 68], [72, 118], [130, 215], [300, 510], [620, 1010], [1500, 2450]];
const showing = ([a, b], age) => Math.max(0, Math.min(1, (age - a) / (b - a)));
/** …of the 散修, who have had little of what keeps a face young. */
const ROUGH = [[32, 64], [44, 104], [80, 190], [200, 450], [420, 900], [1000, 2200]];
const ageOn = (n, day) => (day - (n.born ?? 0)) / 360;
const realmOf = (n) => Math.max(0, Math.min(5, (n.realm ?? 1) | 0));
/** A 散修 already old when you met: drawn white-haired from the start. */
export const looksOld = (n) => showing(ROUGH[realmOf(n)], ageOn(n, n.metDay ?? 0)) > 0.85;
/**
 * (3.0.4) How far the years show on someone today, 0 … 1, in quarters (so that a look lasts some years). Those of the story:
 * how much older they are than when it began, which is how they are drawn; a 散修: all their years. ((3.1) Whoever came after
 * one of them is drawn young; the fourth, who is the first over again, is drawn as the first was.)
 */
export function yearsOn(n, day) {
  if (n?.born === undefined) return 0;
  if (n.white && WHITE[n.id]) return 1;
  const y = YEARS[realmOf(n)];
  if (n.heir) return lookFor(n) === LOOKS[n.of] ? 0 : Math.round(showing(y, ageOn(n, day)) * 4) / 4;
  if (!LOOKS[n.id] && looksOld(n)) return 0;
  const k = LOOKS[n.id] ? showing(y, ageOn(n, day)) - showing(y, ageOn(n, 0)) : showing(ROUGH[realmOf(n)], ageOn(n, day));
  return Math.max(0, Math.round(k * 4) / 4);
}
const greyed = new Map();
/** The same look with the hair of so many years more. */
export function greyLook(look, k) {
  if (!(k > 0) || look.white || look.fish || (look.hair === 'topknot' && !look.dark && !look.hairCol)) return look;
  if (!greyed.has(look)) greyed.set(look, {});
  const of = greyed.get(look);
  if (!of[k]) {
    const from = look.hairCol || [42, 38, 44];
    of[k] = { ...look, hairCol: from.map((v, i) => Math.round(v + ([212, 210, 204][i] - v) * Math.min(1, k * 1.08))) };
  }
  return of[k];
}
/** Someone the world made up (npcs.js genNpc): npc is their record. */
export function strangerLook(npc) {
  if (!npc?.id) return LOOKS.stranger;
  return keep(`p|${npc.id}|${npc.role}`, () => {
    const r = dice(`${npc.id}|${npc.name}`);
    const fem = npc.gender === '女';
    const old = looksOld(npc);
    const robe = of(fem ? WANDER_F : WANDER, r());
    const trim = of(TRIMS, r());
    const base = {
      robe, trim, fem,
      hair: fem ? 'long' : old ? 'topknot' : r() < 0.72 ? 'bun' : 'long',
      ...(fem ? { [r() < 0.5 ? 'pin' : 'knot']: true, skirt: r() < 0.6 ? of(WANDER_F, r()) : undefined } : { beard: old || (r() < 0.25 && 'short'), ribbon: of(RIBBONS, r()) || undefined }),
      ...(old && fem ? { hairCol: [214, 212, 208] } : {}),
      stance: r() < 0.3 ? 'behind' : fem ? 'front' : 'side',
      strap: r() < 0.5 ? [124, 94, 62] : undefined,
    };
    switch (npc.role) {
      case 'hunter': return { ...base, short: true, bow: r() < 0.5, sword: false, armor: [112, 84, 60], legs: [84, 76, 66], skirt: undefined, stance: 'side' };
      case 'merchant': return { ...base, hair: fem ? 'long' : 'cap', beard: !fem && 'short', robe: of([[146, 104, 62], [112, 72, 66], [86, 98, 124]], r()), stance: 'front', strap: [96, 66, 44] };
      case 'robber': return { ...base, short: true, mask: [46, 44, 48], robe: [70, 66, 62] };
      case 'disciple': return { ...FOLK_LOOKS[5], fem, hair: fem ? 'long' : 'bun', knot: fem };
      case 'doctor': return { ...base, robe: [124, 140, 116], trim: [74, 84, 70], hair: fem ? 'long' : old ? 'topknot' : 'cap', capCol: [86, 92, 80], basket: true };
      default: return { ...base, sword: r() < 0.65 };
    }
  });
}

// ── those of the story, and who comes after them ──

const heirs = new Map();
/** Changed for good by what became of them (their record's whole): 胡三娘, through her 雷劫, has neither tail nor mole. */
const WHOLE = { hu_sanniang: { ...LOOKS.hu_sanniang, tail: undefined, mole: undefined } };
/** (3.2) …and 衍九's hair, from the day the thunder stopped and he was beaten (their record's white: world/yanjiu.js). */
export const WHITE = { yan_jiu: { ...LOOKS.yan_jiu, hairCol: undefined, white: true } };
/** How someone of the story is drawn (n: their record): their own look, or the next in line's; a stranger, as they are. */
export function lookFor(n) {
  if (!n) return LOOKS.stranger;
  if (!n.heir) return (n.whole && WHOLE[n.id]) || (n.white && WHITE[n.id]) || LOOKS[n.id] || strangerLook(n);
  const kin = HEIR_LOOKS[n.id];
  const look = kin?.[kin.length === 1 ? 0 : (n.gen - 1) % 4] || LOOKS[n.of] || LOOKS.stranger;
  if (n.gender !== '女' || look.fem) return look;
  if (!heirs.has(look)) heirs.set(look, { ...look, fem: true });
  return heirs.get(look);
}
const small = new Map();
/** …as old as they are: under fourteen, drawn as a child; greyer with the years. */
export function lookOfAge(n, day) {
  const look = lookFor(n);
  if (!n?.heir || (day - n.born) / 360 >= 14) return greyLook(look, yearsOn(n, day));
  if (!small.has(look)) small.set(look, { ...look, child: true, hair: look.hair === 'bald' ? 'bald' : 'twin' });
  return small.get(look);
}

// ── the townsfolk of every map ──

const LAND = {
  // 東荒: cotton
  donghuang: { men: [[154, 122, 82], [120, 128, 116], [138, 100, 74], [104, 112, 126], [168, 144, 104]], women: [[98, 122, 154], [186, 128, 116], [132, 152, 120], [172, 150, 176], [206, 172, 120]] },
  // 南嶺: indigo, wound round the head; silver for the women
  nanling: { men: [[48, 58, 94], [62, 74, 104], [84, 78, 62]], women: [[44, 52, 90], [66, 52, 92], [40, 74, 92]], man: { hair: 'wrap', trim: [168, 62, 50] }, woman: { hair: 'wrap', silver: true, trim: [176, 56, 56], hemBand: 2.6 } },
  // 西漠: sand and rust, turbans, faces the sun has had
  ximo: { men: [[170, 128, 84], [152, 92, 60], [196, 168, 122], [112, 96, 80]], women: [[186, 82, 62], [206, 150, 80], [150, 74, 90]], man: { hair: 'turban', skin: [206, 164, 122], trim: [112, 66, 44] }, woman: { skin: [220, 182, 144], trim: [226, 192, 120], pin: true, knot: false }, wraps: [[238, 230, 210], [196, 90, 66], [208, 178, 126], [122, 140, 150]] },
  // 北原: leather, and fur at the neck
  beiyuan: { men: [[112, 84, 62], [92, 78, 70], [136, 112, 86]], women: [[150, 100, 84], [122, 118, 134], [168, 140, 112]], man: { hair: 'cap', fur: [198, 188, 172], capCol: [92, 74, 62], skin: [222, 184, 154] }, woman: { fur: [238, 234, 226], skin: [230, 196, 170] } },
  // 中州: silk and square caps
  zhongzhou: { men: [[74, 92, 132], [128, 58, 62], [70, 108, 98], [150, 126, 78], [92, 78, 116]], women: [[222, 150, 158], [130, 176, 188], [226, 196, 130], [176, 146, 200], [150, 190, 150]], man: { hair: 'cap', trim: [214, 190, 134], sleeve: 'wide' }, woman: { pin: true, knot: false, trim: [226, 200, 140], shawl: [244, 236, 224] } },
  // 無盡海: short, washed pale, the shins bare
  wuhai: { men: [[132, 150, 160], [96, 116, 130], [176, 160, 128]], women: [[140, 176, 186], [196, 178, 150], [104, 134, 156]], man: { hair: 'straw', short: true, sandals: true, trim: [82, 96, 108] }, woman: { trim: [92, 116, 134] } },
};
LAND.tianyan = LAND.zhongzhou;
LAND.guixu = LAND.wuhai;
LAND.tianqing = { men: [[142, 122, 98], [120, 110, 104], [156, 134, 104]], women: [[150, 130, 128], [128, 124, 138]], man: { trim: [96, 78, 62] }, woman: { trim: [116, 90, 80] } };

/**
 * Someone in a scene met on the road: plain folk in the cloth of the land. (Whoever the story has said more of — a child,
 * a wanderer — is left as they are drawn: it may have said which.)
 */
const PLAIN = new Set(['villager', 'villager_f', 'farmer', 'elder', 'vendor', 'porter']);
export function sceneLook(ac, uid) {
  return PLAIN.has(ac.look) ? folkLook({ id: `s${uid}:${ac.n}`, look: ac.look }) : lookOf(ac.look);
}

/** One of the townsfolk (people.js folkNow): their kind's look, in this map's cloth, a little of their own. */
export function folkLook(fk) {
  const kind = fk.look;
  const base = typeof kind === 'number' ? FOLK_LOOKS[kind % FOLK_LOOKS.length] : SCENE_LOOKS[kind] || LOOKS[kind] || FOLK_LOOKS[0];
  const name = typeof kind === 'number' ? ['farmer', 'villager_f', 'elder', 'child', 'sanxiu', 'disciple'][kind % 6] : kind;
  const land = LAND[mapId()] || LAND.donghuang;
  return keep(`f|${mapId()}|${fk.id}|${name}`, () => {
    const r = dice(`${mapId()}|${fk.id}`);
    if (name === 'farmer' || name === 'villager' || name === 'porter' || name === 'vendor') {
      const hat = land.man?.hair || (name === 'vendor' ? 'cap' : r() < 0.55 ? 'straw' : 'bun');
      return { ...base, ...land.man, robe: of(land.men, r()), hair: r() < 0.8 ? hat : 'bun', beard: r() < 0.3 && 'short', ...(land.wraps ? { wrapCol: of(land.wraps, r()) } : {}), ...(land.man?.short === undefined && name === 'villager' && r() < 0.5 ? { short: false, sandals: false } : {}) };
    }
    if (name === 'villager_f') return { ...base, ...land.woman, robe: of(land.women, r()), skirt: r() < 0.65 ? of(land.women, r()) : undefined, basket: r() < 0.4, pinCol: of([[206, 66, 58], [120, 176, 150], [226, 190, 100]], r()) };
    if (name === 'elder') return { ...base, ...(land.man?.fur ? { fur: land.man.fur } : {}), ...(land.man?.skin ? { skin: land.man.skin } : {}), robe: of(land.men, r()), cane: r() < 0.6, stance: r() < 0.5 ? 'behind' : 'side' };
    if (name === 'child') {
      const girl = r() < 0.5;
      return { ...base, fem: girl, robe: of(girl ? land.women : [[188, 104, 74], [110, 134, 156], [156, 140, 84], [120, 150, 104]], r()), ...(land.man?.fur ? { fur: land.man.fur } : {}), ribbon: of([[204, 58, 48], [70, 120, 160], [220, 170, 80]], r()) };
    }
    if (name === 'sanxiu') return { ...strangerLook({ id: `f${fk.id}`, name: fk.name || String(fk.id), gender: r() < 0.35 ? '女' : '男', role: 'sanxiu' }) };
    if (name === 'disciple' && typeof kind === 'number') {
      const girl = r() < 0.35;
      return { ...base, fem: girl, hair: girl ? 'long' : 'bun', knot: girl };
    }
    return base;
  });
}
