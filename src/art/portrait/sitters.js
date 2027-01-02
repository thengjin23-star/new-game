// (3.0.4) Those the story never named, as they look close by: 獨眼龍, 老船夫, a 星官, whoever keeps a shop. What the story says
// of them holds here too. (Who is speaking on a page: world/speakers.js.) And from who is speaking to someone to paint.
//
// Each: L, what they wear (as in figures.js LOOKS); the rest as in faces.js FACES (F, kind, skin, mood, pose, beardKind …).

import { LOOKS, FOLK_LOOKS } from '../figures.js';
import { SCENE_LOOKS } from '../scenery.js';
import { atWork } from '../../world/fan.js';
import { WHITE, heroLook, lookFor, lookOfAge, looksOld, sceneLook, strangerLook, yearsOn } from '../wardrobe.js';
import { FACES, SCENE_FACES, named, someone, withYears } from './faces.js';
import { pictureOf, pictureOfHeir, pictureOfInk, pictureOfLook, pictureOfStranger, pictureOfYou } from './gallery.js';

const TAN = [220, 182, 144];
const WIND = [212, 172, 142];

/** As they stand in the scenes of the road (scenery.js), with the face they have close by. */
const scenic = (key, L) => ({ ...SCENE_FACES[key], L: { ...SCENE_LOOKS[key], ...SCENE_FACES[key]?.L, ...L } });

export const SITTERS = {
  // ── 江湖 ──
  one_eyed: { L: { ...SCENE_LOOKS.foe, patch: -1, sash: [118, 40, 34] }, F: { cheek: 44.8, jaw: 37.6, chin: 16.4, brow: [5.6, 11.2, 2, 5], nose: 1.45, wide: 10.8, age: 0.3 }, skin: [232, 196, 162], beardKind: 'stubble', mood: { knit: 0.55, smile: 0.4, cock: 0.5 }, pose: { yaw: 0.2, nod: -0.03, tilt: -0.05 } },
  bearded: { L: { robe: [96, 84, 68], trim: [58, 48, 40], hair: 'bun', sword: true, strap: [92, 66, 46] }, F: { cheek: 46, jaw: 40, chin: 17, brow: [6, 11.4, 2, 3.4], nose: 1.5, wide: 11, age: 0.3 }, skin: [232, 198, 164], beardKind: 'short', mood: { smile: 0.4, cock: 0.3 }, pose: { yaw: 0.22 } },
  foe: scenic('foe'),
  tianjiao: scenic('tianjiao'),
  haishi: scenic('haishi'),
  // (3.1) 大衍's last emperor (world/dayan.js lastLook), and one of his court
  ...Object.fromEntries(['huangdi', 'last_emperor', ...['crowned', 'seer', 'farmer', 'mender'].flatMap((k) => [`last_${k}`, `last_${k}_old`])].map((k) => [k, { ...SCENE_FACES.tianjiao, L: { ...SCENE_LOOKS[k], hair: 'long', knot: true }, ...(k.endsWith('_old') ? { F: { ...SCENE_FACES.tianjiao.F, age: 0.8 }, hairCol: SCENE_LOOKS[k].hairCol } : {}) }])),
  courtier: { L: SCENE_LOOKS.courtier, F: { cheek: 44, jaw: 36, age: 0.3 }, mood: { smile: 0.2 } },
  masked: scenic('foe', { mask: [44, 42, 46] }),
  performer: { L: SCENE_LOOKS.performer, F: { cheek: 44, jaw: 36, brow: [5, 12, 2, 2.4] }, skin: TAN, beardKind: 'stubble', mood: { smile: 0.4 } },
  watchman: { L: SCENE_LOOKS.watchman, kind: 'oldMan', beardKind: 'thin', mood: { smile: 0.2, open: 0.8 } },
  sly: { L: { robe: [108, 100, 84], trim: [66, 58, 48], hair: 'cap', capCol: [70, 62, 52] }, F: { cheek: 38.6, jaw: 27, chin: 10, long: 60, gap: 10, ew: 8.6, eh: 4, tilt: 2.4, single: true, brow: [3, 12.6, 4, -2], hollow: 0.6, nose: 1.4, wide: 11 }, beardKind: 'thin', mood: { smile: 1, cock: 0.8, look: [0.6, 0] }, pose: { yaw: 0.3, nod: 0.06, tilt: -0.08 } },
  pirate: { L: { robe: [92, 78, 66], trim: [152, 58, 46], hair: 'wrap', wrapCol: [152, 56, 46], sword: true, short: true }, F: { cheek: 44.4, jaw: 38, chin: 16, brow: [5.4, 11.6, 2, 4], nose: 1.4, wide: 11.6, scar: [[[-26, -22], [-19, -12]], [[-17, 8], [-12, 18]]] }, skin: [212, 168, 130], beardKind: 'stubble', mood: { smile: 0.8, cock: 0.6, knit: 0.3 }, pose: { yaw: 0.22, nod: -0.04, tilt: 0.05 } },
  // 禿鷲: black cloth round the head and over the face; under it, a cut from the left cheek down to the corner of the mouth
  vulture: { L: { robe: [46, 42, 46], trim: [96, 76, 58], hair: 'turban', wrapCol: [44, 40, 44], gem: [120, 92, 62], mask: [36, 34, 38], sword: true }, F: { cheek: 42, jaw: 34, long: 60, eh: 5, tilt: 3, brow: [5, 11.4, 2, 4.4], irisCol: [104, 78, 46] }, skin: TAN, mood: { knit: 0.4 }, pose: { yaw: 0.16, nod: -0.03 } },
  vulture_bare: { L: { robe: [46, 42, 46], trim: [96, 76, 58], hair: 'turban', wrapCol: [44, 40, 44], gem: [120, 92, 62], sword: true }, F: { cheek: 42, jaw: 34, long: 60, eh: 5, tilt: 3, brow: [5, 11.4, 2, 4.4], irisCol: [104, 78, 46], nose: 1.5, scar: [[[31, 14], [26, 26], [21, 36], [13, 47]]] }, skin: TAN, beardKind: 'stubble', mood: { knit: 0.3, smile: 0.5, cock: 0.5 }, pose: { yaw: 0.16, nod: -0.03 } },
  // 血袍人: a robe the red of blood, eyes grey, with no warmth in them
  xuesha: { L: { robe: [138, 26, 32], trim: [54, 14, 20], coat: [96, 18, 26], hair: 'long', stance: 'behind' }, F: { cheek: 40, jaw: 29.4, chin: 11, long: 61, eh: 4.8, tilt: 3.6, irisCol: [150, 152, 156], brow: [3.2, 12, 1.8, 3.4], hollow: 0.7, blush: 0, lipCol: [150, 92, 96] }, skin: [236, 226, 222], mood: { purse: 0.3 }, pose: { yaw: 0.12, nod: -0.03 }, loose: true },
  zhao_uncle: { L: { robe: [70, 68, 74], trim: [38, 36, 42], hair: 'bun', sword: true }, F: { cheek: 42, jaw: 33, long: 60, eh: 4.6, heavy: 0.4, brow: [4.4, 12.4, 1.8, 3.8], hollow: 0.6, age: 0.4 }, beardKind: 'thin', mood: { knit: 0.7, purse: 0.4 }, pose: { yaw: 0.18, nod: 0.04 } },
  man: { L: { robe: [94, 92, 100], trim: [58, 56, 64], hair: 'bun' }, F: { age: 0.35 }, mood: { purse: 0.2 } },
  sanxiu: { L: SCENE_LOOKS.sanxiu },
  old_sanxiu: { L: { robe: [104, 108, 98], trim: [60, 62, 56], hair: 'topknot', beard: true, sword: true }, kind: 'oldMan', F: { wide: 11 }, mood: { smile: 0.6, cock: 0.4 }, pose: { yaw: 0.26, tilt: 0.05 } },
  one_armed: { L: { robe: [98, 94, 90], trim: [58, 54, 52], hair: 'bun', empty: true }, kind: 'oldMan', beardKind: 'stubble', hairCol: [150, 146, 142], mood: { smile: 0.2, purse: 0.2 }, pose: { yaw: 0.24 } },
  one_eared: { L: { robe: [92, 98, 118], trim: [196, 166, 100], hair: 'cap', capCol: [52, 54, 68], beard: true }, kind: 'oldMan', beardKind: 'goat', F: { oneEar: 1 }, mood: { smile: 0.2, purse: 0.2 }, pose: { yaw: 0.2 } },
  sword_woman: { L: { robe: [84, 104, 124], trim: [48, 58, 72], hair: 'long', knot: true, fem: true, sword: true, updo: 'knot' }, F: { brow: [2.9, 14, 2.2, 3], eh: 6.4, tilt: 3.6, blush: 0.05 }, mood: { purse: 0.3 }, pose: { yaw: 0.16, nod: -0.02 }, loose: true },
  hermit: { L: { robe: [128, 122, 106], trim: [84, 80, 70], hair: 'topknot', beard: true, white: true }, F: { heavy: 0.4, hollow: 0.4 }, mood: { smile: 0.4, open: 0.7, cock: 0.5 }, pose: { yaw: 0.26, tilt: 0.06 } },
  disciple: { L: SCENE_LOOKS.disciple, F: { brow: [3.4, 12.8, 2.4, 2.4] }, mood: { knit: 0.1 }, pose: { yaw: 0.2, nod: -0.04 } },
  disciple_f: { L: { ...SCENE_LOOKS.disciple, hair: 'long', knot: true, fem: true, updo: 'knot' }, pose: { yaw: 0.2 } },
  zhou_yan: { L: SCENE_LOOKS.disciple, F: { cheek: 41, jaw: 30, eh: 5.6, tilt: 3.2, brow: [3.4, 12.4, 2.6, 3.4] }, mood: { smile: 0.4, cock: 0.7 }, pose: { yaw: 0.2, nod: -0.05, tilt: -0.04 } },
  sect_elder: { L: { robe: [206, 216, 226], trim: [54, 90, 142], coat: [92, 116, 152], hair: 'topknot', beard: true, crown: [204, 210, 222], stance: 'behind', sleeve: 'wide' }, kind: 'oldMan', pose: { yaw: 0.2, nod: -0.02 } },
  star_guard: { L: { robe: [34, 44, 74], trim: [150, 172, 216], hair: 'cap', capCol: [28, 34, 58], armor: [70, 80, 112], sword: true }, F: { brow: [3.8, 12.4, 2, 3.4] }, mood: { purse: 0.4 }, pose: { yaw: 0.14 } },
  // 欽天監's: a robe of deep blue; young, polite
  star_officer: { L: { robe: [42, 56, 94], trim: [172, 184, 212], hair: 'cap', capCol: [30, 38, 66], jadeCap: true, stance: 'front', sleeve: 'wide' }, F: { cheek: 41, jaw: 30, eh: 6 }, mood: { smile: 0.1 }, pose: { yaw: 0.2, nod: 0.04 } },
  guard: { L: SCENE_LOOKS.guard, F: { cheek: 43.6, jaw: 35, brow: [4.6, 12, 2, 2.6] }, mood: { purse: 0.3 }, pose: { yaw: 0.18 } },
  // 禁軍: black armour, a red tassel
  imperial_guard: { L: { robe: [58, 54, 58], trim: [176, 48, 42], hair: 'cap', capCol: [44, 42, 48], armor: [74, 72, 82], sash: [168, 46, 40], sword: true }, F: { cheek: 43.4, jaw: 35, eh: 5, brow: [5, 12, 2, 3.4] }, mood: { knit: 0.35, purse: 0.4 }, pose: { yaw: 0.14, nod: -0.03 } },
  retainer: { L: { robe: [58, 76, 112], trim: [196, 164, 92], hair: 'bun', sword: true, short: true }, F: { cheek: 44, jaw: 36 }, mood: { knit: 0.3, purse: 0.3 }, pose: { yaw: 0.2, nod: -0.05 } },
  xie_ancestor: { L: { robe: [48, 74, 124], trim: [220, 186, 104], coat: [38, 58, 104], hair: 'topknot', beard: true, white: true, crown: [226, 190, 104], stance: 'behind', sleeve: 'wide', woven: 'cloud' }, F: { eh: 4.4, heavy: 0.4, browLong: 12, nose: 1.4 }, mood: { purse: 0.2, open: 0.85 }, pose: { yaw: 0.16, nod: -0.04 } },
  clerk: { L: { robe: [84, 98, 108], trim: [52, 60, 68], hair: 'cap', capCol: [42, 42, 50], stance: 'front' }, F: { cheek: 39.6, jaw: 28.6, long: 59.5, eh: 4.8, hollow: 0.4, brow: [3, 13.4, 2.4, -1] }, beardKind: 'thin', mood: { purse: 0.4, open: 0.8 }, pose: { yaw: 0.24, nod: 0.1 } },

  // ── 買賣 ──
  steward: { L: { robe: [92, 98, 118], trim: [196, 166, 100], hair: 'cap', capCol: [52, 54, 68], jadeCap: true, stance: 'front', sleeve: 'mid' }, F: { cheek: 43.4, jaw: 33.4, eh: 4.8, wide: 10 }, beardKind: 'goat', mood: { smile: 0.4 }, pose: { yaw: 0.22, nod: -0.02 } },
  keeper: { L: { robe: [134, 100, 66], trim: [82, 58, 42], hair: 'cap', capCol: [78, 58, 46], jadeCap: true, stance: 'front' }, F: { cheek: 47, jaw: 41, chin: 18, long: 56, eh: 4.6, brow: [4, 13, 3, -0.6], wide: 10.6, blush: 0.4 }, beardKind: 'thin', mood: { smile: 0.8 }, pose: { yaw: 0.24, nod: 0.02 } },
  hostess: { L: { robe: [172, 78, 74], trim: [230, 200, 140], skirt: [128, 60, 66], hair: 'long', pin: true, fem: true, updo: 'low', earrings: [226, 190, 110], apron: [226, 212, 186] }, F: { cheek: 43, age: 0.2 }, mood: { smile: 0.8 } },
  merchant: scenic('merchant'),
  vendor: { L: SCENE_LOOKS.vendor, F: { cheek: 44, jaw: 34.6 }, mood: { smile: 0.6 } },
  // 老李頭 of the bean curd stall
  lao_li: { L: { ...SCENE_LOOKS.vendor, beard: true }, kind: 'oldMan', F: { cheek: 42.6, jaw: 34, brow: [4.4, 13, 2.8, -2], wide: 11 }, beardKind: 'thin', mood: { smile: 0.7, open: 0.88 }, pose: { yaw: 0.26, tilt: 0.05 } },
  waiter: { L: { robe: [140, 154, 152], trim: [82, 92, 94], hair: 'cap', capCol: [74, 82, 86], apron: [230, 224, 208], short: true }, F: { cheek: 42.6, jaw: 32, eh: 6.4 }, mood: { smile: 0.8 }, pose: { yaw: 0.26, nod: 0.04 } },
  porter: { L: { robe: [140, 126, 104], trim: [84, 72, 58], hair: 'wrap', wrapCol: [150, 132, 104], short: true, strap: [104, 84, 62] }, F: { cheek: 44, jaw: 36 }, skin: TAN, beardKind: 'stubble', mood: { smile: 0.3 } },
  drover: { L: { robe: [176, 138, 92], trim: [112, 68, 44], hair: 'turban', wrapCol: [226, 214, 188], short: true }, skin: [206, 162, 120], beardKind: 'short', mood: { smile: 0.4 } },
  teller: { L: { robe: [86, 98, 116], trim: [54, 60, 72], hair: 'cap', capCol: [48, 52, 64], fan: true, sleeve: 'wide' }, F: { cheek: 40.4, jaw: 29.6, brow: [3.4, 14, 3.8, -1], wide: 10.4, age: 0.4 }, beardKind: 'goat', mood: { smile: 0.8, lift: 0.4 }, pose: { yaw: 0.26, tilt: -0.05 } },
  smith: { L: { robe: [126, 96, 72], trim: [74, 54, 42], hair: 'wrap', wrapCol: [106, 82, 62], apron: [92, 70, 56], short: true, big: true }, F: { cheek: 45.4, jaw: 39, chin: 17, brow: [5.6, 12, 2, 1.6] }, skin: [216, 168, 132], beardKind: 'stubble', mood: { smile: 0.2 } },
  fat_man: { L: { robe: [146, 126, 92], trim: [92, 76, 56], hair: 'topknot', jade: true, big: true }, F: { cheek: 51, jaw: 47, chin: 22, long: 57, gap: 11, ew: 8.4, eh: 4.2, brow: [4, 12.4, 2, -0.4], wide: 9.6, blush: 0.4 }, hairCol: [52, 46, 50], beardKind: 'thin', mood: { open: 0.72, purse: 0.2 }, pose: { yaw: 0.2, nod: 0.1 } },

  // ── 水邊 ──
  // the old ferryman: a straw hat, and under it a very ordinary face
  boatman: { L: { ...SCENE_LOOKS.fisher }, kind: 'oldMan', F: { cheek: 42, jaw: 32.6, eh: 4.9, heavy: 0.2, brow: [3.8, 13, 2.4, -0.4], age: 0.8, irisCol: [70, 84, 96] }, skin: [226, 192, 160], hairCol: [176, 174, 170], beardKind: 'goat', mood: { smile: 0.15 }, pose: { yaw: 0.24, nod: 0.04 } },
  // the old man fishing on 江心洲, his hat low
  isle_fisher: { L: { ...SCENE_LOOKS.fisher }, kind: 'oldMan', F: { cheek: 42, jaw: 32.6, eh: 4.9, heavy: 0.2, brow: [3.8, 13, 2.4, -0.4], age: 0.8, irisCol: [70, 84, 96] }, skin: [226, 192, 160], hairCol: [176, 174, 170], beardKind: 'goat', mood: { smile: 0.15, open: 0.6 }, pose: { yaw: 0.44, nod: 0.24 } },
  sailor: { L: { robe: [116, 128, 134], trim: [70, 80, 88], hair: 'wrap', wrapCol: [186, 178, 158], short: true }, F: { cheek: 44, jaw: 36 }, skin: [214, 170, 132], beardKind: 'short', mood: { smile: 0.6 } },
  fisher: { ...scenic('fisher'), kind: 'oldMan', skin: [222, 184, 150] },
  fisherman: { L: { robe: [122, 132, 128], trim: [76, 86, 84], hair: 'straw', short: true }, F: { cheek: 43.6, jaw: 35 }, skin: [210, 164, 126], beardKind: 'stubble', mood: { smile: 0.2 } },

  // ── 鄉里 ──
  beggar: { L: { robe: [122, 114, 100], trim: [88, 82, 72], hair: 'bun', short: true, shawl: [104, 96, 84] }, kind: 'oldMan', F: { hollow: 0.9, wide: 12, gapTeeth: [[0.12, 0.26], [0.4, 0.58], [0.72, 0.84]], brow: [4, 13, 2.4, -2.4] }, skin: [198, 164, 132], beardKind: 'thin', mood: { smile: 1, mouth: 0.55, open: 0.84 }, pose: { yaw: 0.26, nod: 0.02, tilt: 0.08 }, loose: true },
  taoist: { L: { robe: [112, 124, 130], trim: [58, 64, 72], hair: 'topknot', beard: true, white: true }, mood: { smile: 0.3 }, pose: { yaw: 0.24 } },
  old_monk: { L: SCENE_LOOKS.monk, kind: 'oldMan', F: { lobes: 1, browLong: 10 }, hairCol: [234, 234, 230], mood: { open: 0.74, smile: 0.4 }, pose: { nod: 0.06 } },
  monk: scenic('monk'),
  temple_keeper: { L: { robe: [120, 92, 74], trim: [72, 54, 46], hair: 'cap', capCol: [66, 52, 46], beard: true }, kind: 'oldMan', beardKind: 'thin', mood: { smile: 0.3 }, pose: { yaw: 0.3, nod: 0.2, tilt: 0.06 } },
  granny: { L: { robe: [112, 104, 122], trim: [150, 84, 76], hair: 'long', knot: true, fem: true, updo: 'low' }, kind: 'oldWoman', mood: { smile: 0.4 }, pose: { yaw: 0.24, nod: 0.04 } },
  // the one who sells names at 海市: her eyes are white
  blind_granny: { L: { robe: [70, 82, 104], trim: [150, 160, 176], hair: 'long', knot: true, fem: true, updo: 'low', shawl: [96, 108, 128] }, kind: 'oldWoman', F: { cloudy: true, irisCol: [214, 220, 222], heavy: 0.3 }, hairCol: [226, 228, 230], mood: { smile: 0.35, open: 0.9, look: [0, -0.4] }, pose: { yaw: 0.2, nod: 0.02, tilt: 0.07 } },
  thief: scenic('thief'),
  girl: { L: { robe: [214, 128, 112], trim: [152, 70, 66], hair: 'twin', child: true, fem: true, ribbon: [204, 54, 46] }, mood: { lift: 0.4 }, pose: { nod: 0.06 } },
  child: scenic('child'),
  // (3.1) 小豁子 of 青石鎮, a front tooth missing; and the boy at the bellows of 百煉坊, thirteen, soot on him
  gap_tooth: { L: { robe: [112, 130, 122], trim: [76, 88, 84], hair: 'bun', child: true, ribbon: [150, 126, 90], short: true }, F: { cheek: 44, jaw: 34, eh: 8.4, blush: 0.7 }, mood: { smile: 0.5 }, pose: { nod: 0.05 } },
  bellows_boy: { kind: 'child', L: { robe: [126, 104, 84], trim: [78, 60, 48], hair: 'wrap', wrapCol: [124, 98, 74], apron: [92, 70, 56], short: true }, F: { cheek: 42, jaw: 31.6, long: 52, eh: 7, blush: 0.3 }, skin: [232, 192, 156], mood: { lift: 0.2 }, pose: { yaw: 0.2 } },
  snow_child: { L: { ...SCENE_LOOKS.child, robe: [148, 108, 82], trim: [92, 66, 52], fur: [214, 204, 188] }, F: { blush: 1 }, mood: { smile: 0.5 } },
  villager: { L: SCENE_LOOKS.villager, skin: [230, 194, 158], beardKind: 'stubble' },
  miner: { L: { robe: [104, 92, 82], trim: [66, 58, 52], hair: 'cap', capCol: [78, 66, 58], fur: [168, 156, 140], short: true }, skin: WIND, beardKind: 'short' },
  hunter: { L: { robe: [112, 88, 64], trim: [70, 54, 42], hair: 'cap', capCol: [92, 74, 62], capFur: [186, 172, 152], fur: [186, 172, 152], bow: true }, skin: WIND, beardKind: 'short', mood: { smile: 0.2 } },
  // 趙大叔 of 青石山
  old_hunter: { L: { robe: [118, 104, 76], trim: [74, 62, 48], hair: 'wrap', wrapCol: [96, 84, 64], bow: true, short: true }, kind: 'oldMan', F: { age: 0.7 }, skin: [222, 182, 146], beardKind: 'short', hairCol: [160, 154, 148], mood: { smile: 0.2 }, pose: { yaw: 0.28 } },
  lady: { L: { robe: [196, 170, 188], trim: [120, 84, 112], skirt: [166, 142, 168], hair: 'long', pin: true, fem: true, updo: 'side' } },
  woman: { L: SCENE_LOOKS.villager_f, F: { age: 0.2 }, mood: { lift: 0.2 } },
  // 陳嫂 of 白鶴渡's farmland: flour on her apron
  chen_sao: { L: { ...SCENE_LOOKS.villager_f, robe: [132, 138, 120], trim: [92, 84, 72], basket: false, updo: 'low', apron: [230, 222, 206] }, F: { age: 0.24, hollow: 0.2 }, mood: { lift: 0.5, purse: 0.2 }, pose: { nod: 0.06 } },
  elder: { L: { ...SCENE_LOOKS.elder, cane: false } },
  // the one with the stall of old things, deep in the lane: blind of one eye
  stall_elder: { L: { ...SCENE_LOOKS.elder, cane: false, patch: -1 }, mood: { smile: 0.2, cock: 0.4 }, pose: { yaw: 0.24, nod: 0.06 } },
  nomad_elder: { L: { robe: [118, 88, 64], trim: [206, 194, 174], hair: 'cap', capCol: [92, 72, 58], capFur: [206, 196, 178], fur: [214, 206, 190], beard: true, white: true }, F: { eh: 4.2, heavy: 0.4, blush: 0.7 }, skin: [206, 162, 130], mood: { smile: 0.2 }, pose: { yaw: 0.26 } },
  youth: { L: { robe: [128, 144, 156], trim: [74, 86, 98], hair: 'bun' }, F: { long: 55.5, eh: 6.6 } },
  herb_girl: { L: { robe: [44, 54, 96], trim: [176, 58, 56], hair: 'wrap', silver: true, fem: true, basket: true, hemBand: 2.6 }, F: { eh: 7.8, blush: 0.4 }, skin: [240, 208, 180], mood: { smile: 0.7 }, pose: { tilt: 0.06 } },
  a_shui: { L: { robe: [66, 78, 104], trim: [168, 62, 50], hair: 'wrap', wrapCol: [58, 66, 92], short: true }, F: { cheek: 41, jaw: 29.6, long: 54, eh: 6, hollow: 0.5, blush: 0, lipCol: [128, 104, 150] }, skin: [222, 194, 172], mood: { open: 0.7, lift: 0.6 }, pose: { nod: 0.12, tilt: 0.09 } },
  lost_merchant: { L: { robe: [164, 120, 78], trim: [104, 68, 46], hair: 'turban', wrapCol: [214, 200, 172] }, F: { hollow: 0.8, lipCol: [168, 118, 100] }, skin: [204, 154, 116], beardKind: 'short', mood: { open: 0.7, lift: 0.7, mouth: 0.3 }, pose: { nod: 0.1, tilt: -0.08 } },
  // (3.1) the two in the play copied a hundred years on (world/copies.js): the same faces, in other clothes; and the time after
  // that, when it does not trouble to change the names either, the very same
  lu_ran: { ...FACES.lin_chen, L: SCENE_LOOKS.lu_ran },
  gu_wan: { ...FACES.shen_qingge, L: SCENE_LOOKS.gu_wan },
  lin_again: { ...FACES.lin_chen, L: LOOKS.lin_chen },
  shen_again: { ...FACES.shen_qingge, L: LOOKS.shen_qingge },
  // 阿土, 王二's grandson: dark and thin; he has his grandfather's eyes
  a_tu: { L: { robe: [112, 104, 86], trim: [72, 64, 52], hair: 'bun', short: true, pack: [122, 104, 80] }, F: { cheek: 41.6, jaw: 32, chin: 14, long: 55.5, gap: 11.6, ew: 9.4, eh: 5.6, el: 2.6, tilt: 0.6, single: true, iris: 5.8, brow: [4.8, 13.4, 1.8, -1.2], nose: 1.2, wide: 10.6, hollow: 0.35 }, skin: [206, 162, 124], mood: { lift: 0.4, smile: 0.2 }, pose: { yaw: 0.22, nod: 0.05 } },

  // ── 不在的人 ──
  ink_you: scenic('ink_you'),
  // 玄微's body, on the reef: he sat down there three thousand years ago. He does not breathe
  xuanwei: { L: { robe: [152, 154, 152], trim: [112, 118, 128], hair: 'topknot', beard: true, white: true, stance: 'front', sleeve: 'wide' }, F: { hollow: 0.9, age: 1, browLong: 16, blush: 0, lipCol: [168, 146, 140] }, skin: [214, 200, 186], wind: 1, mood: { open: 0 }, pose: { yaw: 0.2, nod: 0.12 }, still: true },
};

const kept = new Map();
const keep = (key, make) => {
  let who = kept.get(key);
  if (!who) {
    if (kept.size > 200) kept.clear();
    kept.set(key, (who = make()));
  }
  return who;
};

/** (3.0.6) The same with a painting of theirs, if there is one: pic (gallery.js). */
const painted = (who, pic) => {
  who.pic = pic;
  return who;
};

/** You, as you are now. */
export const heroSitter = (s) => {
  const L = heroLook(s);
  // ((3.1) behind the counter of one of the five shops: as anybody there, world/fan.js)
  const realm = atWork(s) ? 0 : s.player.realm;
  return keep(`you|${L.fem ? 'f' : 'm'}|${atWork(s) ? 'work' : `${realm}|${s.player.weapon || ''}`}`, () => painted(someone(L, L.fem ? FACES.heroine : FACES.player), pictureOfYou(realm, L.fem)));
};

/** Dressed otherwise than every day, where the story says so ((3.1) or changed for good): { L over their look; F, … over their face }. */
const DRESSED = {
  whole: { L: { tail: undefined, mole: undefined }, F: { mole: undefined } },
  white: { L: { white: true, hairCol: undefined }, hairCol: [234, 234, 230] },
  groom: { L: { robe: [184, 44, 38], trim: [226, 188, 104], hair: 'bun', ribbon: [204, 54, 46], legs: undefined, woven: 'round' }, mood: { smile: 1 } },
  abed: { L: { robe: [226, 220, 206], trim: [196, 188, 172], coat: undefined, hair: 'topknot', dark: true, whisk: undefined, strap: undefined }, mood: { open: 0.7, smile: 0.25 }, pose: { nod: 0.05, tilt: 0.07 }, loose: true },
};

/**
 * (3.1) Whoever keeps the place of one of them now (world/heirs.js; n: their record): a face made of the place and how many
 * they are in it. The fourth has the first's, to the last hair.
 */
export function heirSitter(n, day) {
  if (lookFor(n) === LOOKS[n.of]) return keep(`heir|${n.of}`, () => painted(named(n.of), pictureOfHeir(n)));
  const child = (day - n.born) / 360 < 14;
  const k = yearsOn(n, day);
  return keep(`heir|${n.id}|${n.gen}|${child}|${k}`, () => {
    const { L, ...own } = SITTERS[n.id] || {}; // (阿土 has the face he had when he went to sea)
    const who = withYears(someone(child ? lookOfAge(n, day) : lookFor(n), own, SITTERS[n.id] ? '' : `${n.id}|${n.gen}`), k);
    return painted({ ...who }, child ? null : pictureOfHeir(n, k));
  });
}

/** Someone the save knows, as old as they are: the named with their own face, the 散修 met by chance with one made of their name. */
export function knownSitter(s, id, dressed = null) {
  const n = s.npcs?.[id];
  if (n?.heir) return heirSitter(n, s.day);
  const k = n ? yearsOn(n, s.day) : 0;
  if (!dressed && n?.whole) dressed = 'whole';
  // ((3.2) 衍九, beaten: world/yanjiu.js)
  if (!dressed && n?.white && WHITE[id]) dressed = 'white';
  const D = DRESSED[dressed];
  if (FACES[id] && D) {
    return keep(`${id}|${k}|${dressed}`, () => {
      const own = FACES[id];
      const L = { ...LOOKS[id], ...D.L };
      return painted({ ...withYears(someone(L, { ...own, hairCol: D.hairCol || own.hairCol || LOOKS[id].hairCol || (LOOKS[id].hair === 'topknot' ? [228, 228, 226] : [46, 40, 48]), loose: D.loose ?? own.loose, F: { ...own.F, ...D.F }, mood: { ...own.mood, ...D.mood }, pose: { ...own.pose, ...D.pose }, L: { ...own.L, ...D.L } }), k) }, pictureOf(id, 0, 0, dressed));
    });
  }
  if (FACES[id]) {
    const pic = pictureOf(id, n ? (s.day - (n.born ?? 0)) / 360 : 0, k);
    // (withYears hands back the same one while no years show: a picture is put on one of their own)
    return keep(`${id}|${k}|${pic?.key || ''}`, () => painted({ ...withYears(named(id, LOOKS[id]), k) }, pic));
  }
  if (!n) return null;
  const old = looksOld(n);
  return keep(`${id}|${n.role}|${n.name}|${k}`, () => painted({ ...withYears(someone(strangerLook(n), SCENE_FACES[n.role] && n.role !== 'merchant' ? SCENE_FACES[n.role] : {}, `${id}|${n.name}`, old), k) }, pictureOfStranger(n, old, k)));
}

/** Who is to be painted, from who is speaking (world/speakers.js speakerOf); null: nobody. */
export function sitterOf(s, sp) {
  if (!sp) return null;
  if (sp.id) return knownSitter(s, sp.id, sp.dressed);
  // someone standing in a scene of the road looks as they do there
  if (sp.scene) {
    const { look, uid } = sp.scene;
    return keep(`scene|${uid}|${look}`, () => painted(someone(sceneLook({ look, n: sp.scene.n }, uid), SITTERS[look] ? { ...SITTERS[look], L: undefined } : SCENE_FACES[look], `${uid}|${look}`), pictureOfLook(look, `${uid}`)));
  }
  const one = SITTERS[sp.look];
  if (!one && !SCENE_LOOKS[sp.look] && !Number.isInteger(sp.look)) return null;
  const me = sp.look === 'ink_you' ? [s.player?.realm ?? 1, s.player?.gender === '女'] : null;
  return keep(`${sp.look}|${sp.key || ''}|${me || ''}`, () => {
    const { L, still, ...own } = one || (SCENE_LOOKS[sp.look] ? scenic(sp.look) : { L: FOLK_LOOKS[sp.look] });
    const who = someone(L, own, PLAIN.has(sp.look) ? `${sp.key || sp.look}` : '');
    who.still = still;
    return painted(who, me ? pictureOfInk(...me) : pictureOfLook(sp.look, PLAIN.has(sp.look) ? sp.key || '' : ''));
  });
}

/** Those of a calling that many follow: no two of them have the same face. */
const PLAIN = new Set(['sanxiu', 'man', 'disciple', 'disciple_f', 'guard', 'merchant', 'vendor', 'keeper', 'waiter', 'porter', 'drover', 'villager', 'miner', 'hunter', 'woman', 'lady', 'elder', 'youth', 'girl', 'child', 'granny', 'fisherman', 'sailor', 'star_officer', 'steward', 'clerk', 'foe', 'masked', 'old_sanxiu', 'taoist', 'monk', 'old_monk', 'sect_elder', 'hostess', 'retainer', 'imperial_guard', 'star_guard']);
