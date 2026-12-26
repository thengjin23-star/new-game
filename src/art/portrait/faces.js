// (3.0.4) Who has which face. What they wear comes from the looks of the small figures (figures.js, scenery.js,
// wardrobe.js); here is what can only be seen close by: the shape of the face, the eyes, how the head is held, a mood.
// What the story has said of someone's face holds here: 衍九's old scar, 康駝頭's curls, 胡三娘's red mole, 蕭七's empty sleeve.
//
// F: over the face of their kind (head.js FACE); L: over their look; mood, pose { yaw, nod, tilt, body }: always there.

import { blend, clamp, lerp } from './brush.js';
import { FACE } from './head.js';
import { BUILD } from './dress.js';
import { LOOKS } from '../figures.js';
import { hashStr } from '../../core/rng.js';

const SKIN = { man: [246, 222, 200], woman: [253, 234, 220], oldMan: [236, 208, 182], oldWoman: [244, 220, 198], child: [252, 230, 212] };
const BLACK = [46, 40, 48];
const TAN = [226, 190, 154];

export const FACES = {
  // (you, whoever you are: heroine, for one who began the life as a woman)
  heroine: { F: { ew: 11.2, eh: 7.2, tilt: 3.2, iris: 6.7, brow: [2.7, 13.4, 3.2, 1.6], cheek: 41.4, jaw: 28.6 }, mood: { smile: 0.25 }, pose: { yaw: 0.2 } },
  player: { F: { cheek: 42.4, jaw: 31, long: 57, ew: 10.4, eh: 6.6, tilt: 2.2, iris: 6.3, brow: [3.7, 13, 2.6, 1.8] }, mood: { smile: 0.2 }, pose: { yaw: 0.2 } },

  // ── 東荒 ──
  lin_chen: { F: { cheek: 42, jaw: 30, chin: 12, long: 57, ew: 10.6, eh: 6.4, tilt: 3, iris: 6.2, irisCol: [60, 50, 58], brow: [3.8, 11.8, 2.6, 3.6] }, mood: { knit: 0.45, purse: 0.3 }, pose: { yaw: 0.14, nod: 0.06, tilt: -0.03 }, loose: true },
  shen_qingge: { F: { cheek: 42.5, long: 53.5, ew: 11.4, eh: 8.7, el: 4, tilt: 1.8, iris: 7.5, brow: [2.1, 16.4, 2.6, -1.8], blush: 0.42 }, mood: { smile: 0.15, lift: 0.2 }, pose: { yaw: 0.2, nod: 0.06, tilt: 0.05 }, L: { earrings: [232, 210, 170], woven: 'flower' } },
  song_he: { F: { cheek: 41, long: 58, eh: 4.4, heavy: 0.6, brow: [4.4, 12.6, 3, -1.6], browLong: 17, hollow: 0.35, age: 0.95 }, mood: { smile: 0.6, open: 0.8 }, pose: { yaw: 0.22, nod: 0.03, tilt: 0.04 } },
  wang_er: { F: { cheek: 45.4, jaw: 37, chin: 16.5, long: 56.5, gap: 11.6, ew: 9, eh: 4.9, el: 2.6, tilt: 0.6, single: true, iris: 5.6, brow: [5.2, 13.6, 1.8, -1.2], nose: 1.25, wide: 11, blush: 0.32 }, skin: [234, 198, 162], mood: { smile: 0.9, open: 0.92 }, pose: { yaw: 0.26, tilt: 0.05 }, L: { sash: [110, 82, 56] } },
  sun_zg: { F: { cheek: 43.4, jaw: 33, long: 57, ew: 9, eh: 4.8, heavy: 0.35, brow: [3.8, 13, 2.6, 0.6] }, beardKind: 'goat', mood: { smile: 0.4 }, pose: { yaw: 0.3, nod: 0.05 } },
  su_qingyao: { F: { cheek: 41.4, jaw: 27.6, chin: 9.6, long: 55.5, ew: 11.8, eh: 7.5, tilt: 3.8, iris: 7, irisCol: [70, 66, 92], brow: [2.2, 15.2, 3.4, 0.8], blush: 0.2 }, mood: { smile: 0.35, cock: 0.35 }, pose: { yaw: 0.12, nod: -0.01, tilt: 0.045 } },
  hu_sanniang: { F: { cheek: 41.6, jaw: 27, chin: 9, long: 55.5, ew: 12.4, eh: 7.1, el: 3.4, tilt: 5.4, iris: 6.8, irisCol: [186, 112, 50], brow: [2, 15.6, 4.4, 1.2], lipCol: [206, 52, 50], shadow: [222, 84, 72], blush: 0.26, mole: [34.4, 14.6, [206, 44, 40], 1.7] }, mood: { smile: 0.9, open: 0.9 }, pose: { yaw: 0.2, nod: 0.05, tilt: 0.09 }, L: { updo: 'side' } },
  qian_banxian: { F: { cheek: 39.6, jaw: 28.4, chin: 11, long: 59.5, ew: 9, eh: 4.4, tilt: 1.6, brow: [2.9, 15, 3.6, -2.2], hollow: 0.6, wide: 10.4, age: 0.7 }, beardKind: 'goat', mood: { smile: 1, lift: 0.7, mouth: 0.42 }, pose: { yaw: 0.28, tilt: -0.05 } },
  zhao_hu: { F: { cheek: 45.4, jaw: 40, chin: 18, long: 58.5, gap: 11.4, ew: 9, eh: 4.8, tilt: 1.2, single: true, iris: 5, brow: [6, 11, 2, 5.4], nose: 1.5, wide: 11.4 }, skin: [232, 194, 160], mood: { knit: 0.6, smile: 0.35, cock: 0.5 }, pose: { yaw: 0.2, nod: -0.05, tilt: -0.06 } },

  // ── 南嶺 ──
  yan_bo: { F: { cheek: 41, long: 59, ew: 9.4, eh: 5.2, heavy: 0.1, tilt: 1, brow: [5.2, 11.8, 2.4, 1.6], age: 1, irisCol: [54, 44, 40] }, skin: TAN, mood: {}, pose: { yaw: 0.2, nod: 0.02 }, L: { cane: 'bamboo' } },
  a_luo: { F: { cheek: 41.4, jaw: 28.4, chin: 10, long: 56, ew: 11.6, eh: 7.1, tilt: 4, iris: 6.7, irisCol: [66, 78, 56], brow: [2.7, 14.2, 2.9, 1.8], lipCol: [170, 58, 74], blush: 0.16, age: 0.1 }, skin: [246, 220, 196], mood: { purse: 0.1 }, pose: { yaw: 0.22, tilt: -0.05, nod: -0.02 } },
  a_shan: { F: { cheek: 42, jaw: 32, long: 58, ew: 9.8, eh: 5.6, tilt: 2.6, brow: [4.5, 11.8, 1.8, 2.4], single: true }, skin: [214, 172, 132], mood: {}, pose: { yaw: 0.34, nod: 0.04 } },
  han_san: { F: { cheek: 41, jaw: 31.6, long: 59.5, eh: 5.2, heavy: 0.5, brow: [3.8, 13.6, 2, -2.8], hollow: 0.75, age: 0.45 }, skin: [234, 206, 178], mood: { purse: 0.4 }, pose: { yaw: 0.16, nod: 0.1, tilt: 0.04 }, loose: true },

  // ── 西漠 ──
  lao_qin: { F: { cheek: 42.4, jaw: 34, long: 59, eh: 4.6, brow: [4.8, 12, 2, 1.6], age: 1, nose: 1.3 }, mood: {}, pose: { yaw: 0.34, nod: -0.04 } },
  kang_tuotou: { F: { cheek: 42.6, jaw: 34, chin: 14, long: 59, ew: 10, eh: 5.8, tilt: 1.2, heavy: 0.2, iris: 5.8, irisCol: [112, 122, 78], brow: [5.6, 11, 3, 1.6], nose: 1.9, age: 0.3, deepEyes: 1 }, beardKind: 'curly', mood: { smile: 0.55, cock: 0.4 }, pose: { yaw: 0.28, tilt: 0.03 } },
  yue_niang: { F: { cheek: 42.6, jaw: 29.6, chin: 11, long: 55.5, ew: 11, eh: 7.4, tilt: 2.4, brow: [2.5, 15.4, 3, -0.9], blush: 0.36, age: 0.16, wide: 7.8 }, mood: { smile: 0.55 }, pose: { yaw: 0.22, nod: 0.05, tilt: 0.05 }, L: { earrings: [226, 190, 110], updo: 'low' } },
  song_fuzi: { F: { cheek: 39.8, jaw: 29, chin: 11.6, long: 60.5, ew: 9.4, eh: 5.6, tilt: 0.2, brow: [3, 14.4, 2.8, -1.6], hollow: 0.75, age: 0.9 }, beardKind: 'goat', mood: { lift: 0.5 }, pose: { yaw: 0.24, nod: 0.09 } },
  liao_kong: { F: { cheek: 42.6, jaw: 33.4, long: 58, eh: 4.6, heavy: 0.5, brow: [3.6, 13, 2.6, -1], browLong: 12, lobes: 1, age: 0.95 }, hairCol: [236, 236, 232], mood: { open: 0.62, smile: 0.4 }, pose: { yaw: 0.18, nod: 0.08 } },

  // ── 北原 ──
  huo_bao: { F: { cheek: 45, jaw: 38, chin: 17, long: 58.5, gap: 11.4, ew: 9.4, eh: 5.2, tilt: 1, brow: [6, 11.6, 2.2, 2.8], nose: 1.5, age: 0.5, wide: 10.8, blush: 0.26 }, beardCol: [84, 76, 74], mood: { smile: 0.2 }, pose: { yaw: 0.24, nod: -0.02 }, L: { capFur: [186, 172, 152] } },
  a_lan: { F: { cheek: 42.8, jaw: 30, chin: 11, long: 54, ew: 11.2, eh: 8, tilt: 2.4, iris: 7.2, irisCol: [96, 66, 42], brow: [3.1, 14.6, 2.2, 1.6], lash: 0.75, lips: 0.7, blush: 0.6 }, mood: { smile: 0.12 }, pose: { yaw: 0.26, tilt: -0.02 }, L: { plaits: true, updo: 'knot' }, fringe: 1 },
  bing_sou: { F: { cheek: 41.6, long: 58, eh: 4.6, heavy: 0.55, irisCol: [150, 172, 186], cloudy: true, brow: [5.4, 12, 2.4, -0.6], browLong: 10, age: 1, hollow: 0.4, blush: 0.4 }, skin: [230, 196, 172], ice: true, mood: { open: 0.86 }, pose: { yaw: 0.3, nod: 0.08 }, L: { capFur: [214, 214, 210] } },
  han_yi: { F: { cheek: 41, jaw: 28, chin: 9.8, long: 56.5, ew: 11.2, eh: 6.6, tilt: 3.2, iris: 6.6, irisCol: [112, 146, 176], brow: [2.2, 14, 2.4, 1.9], lipCol: [186, 122, 126], blush: 0.06, age: 0.22 }, skin: [246, 236, 232], mood: { knit: 0.15 }, pose: { yaw: 0.1, nod: -0.03 }, L: { updo: 'knot' } },
  gu_yuan: { F: { cheek: 43, jaw: 32, long: 56, ew: 10, eh: 6.8, tilt: 0.8, iris: 6.2, brow: [3.6, 14.4, 1.8, -3.4], blush: 0.3 }, mood: { lift: 0.4, purse: 0.5 }, pose: { yaw: 0.18, nod: 0.1, tilt: 0.06 }, loose: true },

  // ── 中州、天衍 ──
  ye_guhan: { F: { cheek: 41, jaw: 30, chin: 11.4, long: 59, ew: 11, eh: 5.3, tilt: 3.8, iris: 5.9, irisCol: [66, 84, 108], brow: [3.5, 11.2, 2, 4.4], blush: 0 }, skin: [248, 232, 220], mood: { knit: 0.2, purse: 0.35 }, pose: { yaw: 0.34, nod: -0.06 } },
  xiao_qi: { F: { cheek: 42.4, jaw: 34, long: 60, eh: 5, heavy: 0.4, brow: [4.4, 12.4, 2.4, 1], hollow: 0.6, age: 0.55, nose: 1.3 }, beardKind: 'stubble', beardCol: [92, 90, 92], skin: [232, 204, 176], mood: { smile: 0.4, cock: 0.3 }, pose: { yaw: 0.22, tilt: 0.05 }, loose: true },
  shangguan_jin: { F: { cheek: 41.6, jaw: 27.8, long: 55, ew: 11.6, eh: 7.5, tilt: 3.2, iris: 7, irisCol: [74, 58, 50], brow: [2.4, 15, 3.6, 0.6], lipCol: [208, 66, 62], blush: 0.28 }, mood: { smile: 0.7 }, pose: { yaw: 0.2, tilt: 0.05 }, L: { earrings: [230, 196, 110], updo: 'high', woven: 'wave' } },
  ge_yunheng: { F: { cheek: 41.4, jaw: 28.6, long: 55.5, ew: 11, eh: 7, tilt: 2.8, irisCol: [84, 96, 62], brow: [2.6, 13.4, 2.2, 3.2], age: 0.14, blush: 0.22 }, mood: { knit: 0.35, purse: 0.2 }, pose: { yaw: 0.2, nod: 0.05 }, L: { updo: 'side' } },
  xie_xuanlang: { F: { cheek: 41.4, jaw: 29.4, chin: 11, long: 57, ew: 11.4, eh: 6.4, tilt: 4.2, iris: 6.3, irisCol: [92, 58, 44], brow: [3.1, 13, 3.6, 2.4], lips: 0.4, lash: 0.5 }, skin: [250, 230, 214], mood: { smile: 0.7, cock: 1 }, pose: { yaw: 0.18, nod: -0.05, tilt: -0.06 }, L: { woven: 'cloud' } },
  wei_changgeng: { F: { cheek: 41, jaw: 30.4, chin: 12, long: 61, ew: 10, eh: 4.9, tilt: 1.8, irisCol: [54, 60, 82], brow: [3.1, 12.8, 2.2, 1.2], age: 0.42, blush: 0 }, skin: [240, 218, 200], mood: { purse: 0.2 }, pose: { yaw: 0.16, nod: 0.03 } },

  // ── 無盡海 ──
  deng_sou: { F: { cheek: 41.4, long: 58, eh: 5, heavy: 0.4, irisCol: [116, 122, 126], cloudy: true, brow: [4.4, 13, 2.8, -1.2], browLong: 14, age: 1 }, skin: [232, 202, 172], wind: 1, mood: { smile: 0.3 }, pose: { yaw: 0.24, nod: -0.02, tilt: 0.03 } },
  chao_niang: { F: { cheek: 42.2, jaw: 30, chin: 11.4, long: 56.5, ew: 10.6, eh: 6.7, tilt: 2, iris: 6.4, brow: [2.9, 13.8, 2.2, 1.4], age: 0.3, blush: 0.18, lips: 0.75, wide: 7.8 }, skin: [240, 212, 186], mood: { smile: 0.15 }, pose: { yaw: 0.2, nod: 0.01 }, L: { updo: 'knot' } },
  a_lian: { F: { cheek: 41.6, jaw: 27, chin: 9.2, long: 53.5, ew: 11.8, eh: 8.7, el: 4, tilt: 3.4, iris: 7.7, irisCol: [44, 146, 150], single: true, brow: [1.9, 16.2, 2.8, -0.6], lipCol: [214, 122, 124], blush: 0.2 }, skin: [232, 240, 234], mood: { mouth: 0.12 }, pose: { yaw: 0.16, tilt: 0.07 } },
  shigu: { F: { cheek: 41.6, jaw: 32.6, long: 58, ew: 9, eh: 4.4, brow: [4.4, 13.4, 2.8, -1], age: 1, hollow: 0.5, wide: 11.6, gapTeeth: [[0.36, 0.47], [0.6, 0.7]] }, skin: [220, 184, 148], beardKind: 'goat', mood: { smile: 1, mouth: 0.6, open: 0.86 }, pose: { yaw: 0.26, tilt: 0.05 } },

  // ── 天傾 ──
  yan_jiu: { F: { cheek: 42.6, jaw: 32.6, chin: 13, long: 60, ew: 9.8, eh: 5.2, tilt: 1.6, irisCol: [92, 68, 44], brow: [4.2, 12.6, 2.4, 0.8], age: 0.7, scar: [[[14, -26], [18, -20], [17, -14], [21, -10]]] }, mood: { smile: 0.35 }, pose: { yaw: 0.18, nod: 0.02 }, L: { woven: 'round' } },
  bu_qiao: { F: { cheek: 40, jaw: 30, chin: 11.6, long: 61, ew: 10, eh: 4.5, heavy: 0.35, irisCol: [98, 112, 126], brow: [3.4, 11.8, 1.8, 2.2], browLong: 9, hollow: 0.85, age: 0.95 }, skin: [234, 210, 190], mood: { open: 0.82 }, pose: { yaw: 0.3, nod: 0.09 } },
  yun_niang: { F: { cheek: 41.8, jaw: 28.6, long: 55.5, ew: 11, eh: 7.1, tilt: 1.8, brow: [2.1, 15.4, 3, -1], blush: 0.24, age: 0.16 }, mood: { smile: 0.5, open: 0.94 }, pose: { yaw: 0.22, nod: 0.07, tilt: 0.05 }, L: { updo: 'low' } },
};

/** (for the people who are met in a scene: their look's name) */
export const SCENE_FACES = {
  ink_you: { F: { irisCol: [120, 116, 130], blush: 0 }, hairCol: [16, 14, 20], browCol: [20, 18, 26], mood: { smile: 0.5 }, pose: { yaw: 0.2 } },
  merchant: { F: { cheek: 45, jaw: 37, chin: 15, eh: 4.8, wide: 10.4, nose: 1.2 }, hairCol: [52, 42, 40], beardKind: 'short', mood: { smile: 0.7 } },
  child: { mood: { smile: 0.25 } },
  thief: { kind: 'child', F: { cheek: 41, jaw: 30, long: 51, hollow: 0.5, blush: 0.1 }, L: { mask: undefined }, mood: { lift: 0.5 }, pose: { yaw: 0.16, nod: 0.08 } },
  foe: { F: { cheek: 44.6, jaw: 37, chin: 16, brow: [5.6, 11.2, 2, 5], nose: 1.4 }, skin: [232, 196, 162], mood: { knit: 0.7 }, pose: { nod: -0.03 } },
  fisher: { beardKind: 'goat', mood: { open: 0.85, smile: 0.2 } },
  monk: { F: { lobes: 1, eh: 5 }, mood: { open: 0.8, smile: 0.3 } },
  drunk: { F: { heavy: 0.6, blush: 0.9 }, beardKind: 'stubble', mood: { smile: 0.6, open: 0.7 }, pose: { tilt: 0.14, nod: 0.05 }, loose: true },
  wounded: { mood: { knit: 0.8, open: 0.8 }, pose: { nod: 0.1, tilt: -0.08 }, loose: true },
  tianjiao: { F: { cheek: 41, jaw: 29.6, ew: 11, eh: 5.8, tilt: 3.8, brow: [3, 12.4, 2.6, 3.2], irisCol: [122, 92, 44] }, skin: [250, 234, 220], mood: { smile: 0.3 }, pose: { nod: -0.05 }, L: { woven: 'cloud' } },
  haishi: { F: { cheek: 42, jaw: 32, long: 59, eh: 4.4, tilt: 2.4, blush: 0 }, kind: 'man', skin: [248, 240, 232], beardKind: 'goat', mood: { smile: 0.8, open: 0.88 }, pose: { nod: 0.04 }, L: { woven: 'wave' } },
};

/** What everyone has who has no face of their own written down: their kind's, a little otherwise for each. */
function likeness(kind, name) {
  let h = hashStr(`face|${name}`) >>> 0;
  const r = (a, b) => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    h = (h ^ (h >>> 13)) >>> 0;
    return a + ((h % 9973) / 9973) * (b - a);
  };
  const f = FACE[kind];
  const fem = kind === 'woman' || kind === 'oldWoman';
  return {
    F: {
      cheek: f.cheek + r(-1.6, 2), jaw: f.jaw + r(-2.4, 3.4), chin: f.chin + r(-1.4, 2.2), long: f.long + r(-2.4, 2.4), gap: f.gap + r(-0.6, 0.9), ew: f.ew + r(-0.8, 0.8), eh: f.eh + r(-1, 0.9),
      tilt: f.tilt + r(-1.6, 1.6), single: r(0, 1) < 0.3, brow: [f.brow[0] + r(-0.6, fem ? 0.5 : 1.4), f.brow[1] + r(-0.8, 1), f.brow[2] + r(-0.6, 0.9), f.brow[3] + r(-2.2, 2)],
      nose: f.nose + r(-0.1, fem ? 0.15 : 0.5), wide: f.wide + r(-0.6, 1.2), irisCol: [f.irisCol[0] + r(-18, 18), f.irisCol[1] + r(-10, 10), f.irisCol[2] + r(-10, 12)],
      ...(r(0, 1) < 0.14 ? { mole: [r(8, 26) * (r(0, 1) < 0.5 ? -1 : 1), r(20, 46)] } : {}),
    },
    mood: { smile: r(0, 0.45), cock: r(0, 1) < 0.2 ? 0.5 : 0 },
    pose: { yaw: r(0.12, 0.32), nod: r(-0.03, 0.07), tilt: r(-0.05, 0.06) },
    loose: r(0, 1) < 0.3,
  };
}

/**
 * Someone to be painted (bust.js). L: their look; own: a face of their own, if they have one; name: what tells two people of
 * one kind apart; old: whether they are.
 */
export function someone(L, own = {}, name = '', old = false) {
  const kind = own.kind || (L.child ? 'child' : L.fem ? (old ? 'oldWoman' : 'woman') : L.white || old || (L.beard === true && !L.dark) ? 'oldMan' : 'man');
  const like = name ? likeness(kind, name) : {};
  const aged = kind.startsWith('old');
  const hairCol = own.hairCol || L.hairCol || (L.white || (L.hair === 'topknot' && !L.dark) ? [228, 228, 226] : aged ? [150, 146, 142] : BLACK);
  const face = { ...FACE[kind], ...like.F, ...own.F };
  return {
    name,
    F: face,
    build: { ...BUILD[own.build || (L.big ? 'big' : kind === 'oldMan' ? 'old' : kind)] },
    skin: own.skin || L.skin || SKIN[kind],
    hairCol,
    browCol: own.browCol || (aged || hairCol[0] > 180 ? hairCol.map((v) => v * 0.9) : hairCol.map((v, i) => Math.min([72, 62, 66][i], v))),
    beardCol: own.beardCol,
    beardKind: own.beardKind,
    wind: own.wind,
    ice: own.ice,
    fringe: own.fringe,
    loose: own.loose ?? like.loose,
    L: own.L ? { ...L, ...own.L } : L,
    pose: { yaw: 0.24, ...like.pose, ...own.pose },
    mood: { ...like.mood, ...own.mood },
  };
}

/** The same person so many years on: k 0 (as they were) … 1 (very old). */
export function withYears(who, k) {
  if (!(k > 0) || who.L.fish) return who;
  const f = who.F;
  const fem = !!who.L.fem;
  const grey = clamp((k - 0.08) * 1.15);
  const F = {
    ...f, age: Math.max(f.age || 0, k), heavy: Math.max(f.heavy || 0, 0.55 * k), hollow: Math.max(f.hollow || 0, 0.7 * k), single: f.single,
    eh: f.eh * (1 - 0.24 * k), iris: f.iris * (1 - 0.08 * k), tilt: f.tilt - 1.4 * k, cheek: f.cheek - 1.8 * k, jaw: f.jaw - 1.6 * k, blush: f.blush * (1 - 0.6 * k), lash: f.lash * (1 - 0.7 * k),
    brow: [f.brow[0] * (1 - 0.12 * k), f.brow[1] + 0.8 * k, f.brow[2], f.brow[3] - 1.4 * k],
  };
  const b = BUILD[fem ? 'oldWoman' : 'old'];
  const w = who.build;
  return {
    ...who, F,
    build: { sh: lerp(w.sh, Math.min(w.sh, b.sh), k), fall: lerp(w.fall, b.fall, k), neck: lerp(w.neck, Math.min(w.neck, b.neck), k), up: lerp(w.up, b.up, k) },
    skin: blend(who.skin, [226, 198, 170], 0.34 * k),
    hairCol: blend(who.hairCol, [216, 214, 208], grey),
    browCol: blend(who.browCol, [186, 184, 178], grey),
    beardCol: who.beardCol && blend(who.beardCol, [216, 214, 208], grey),
    // (a man who had none lets it grow)
    beardKind: who.beardKind || (!fem && !who.L.beard && !who.L.child && k > 0.45 ? (k > 0.7 ? 'goat' : 'stubble') : undefined),
    mood: { ...who.mood, open: Math.min(who.mood.open ?? 1, 1 - 0.12 * k) },
  };
}

/** One of the named, with their own face; L: what they wear, if it is not what they always wear. */
export const named = (id, L = LOOKS[id]) => someone(L, FACES[id], FACES[id] ? '' : id);
