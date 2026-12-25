// People and creatures, drawn every frame so they can walk, bob and turn.
// All sizes in world units; (x, y) is where the feet touch the ground.

import { INK, rgba } from './ink.js';
import { paintStanding, paintSeated, paintMerfolk } from './person.js';

/**
 * How each named person looks. robe, trim (collar, sash, cuffs, hem), inner (the under collar), coat (worn open over the
 * robe), skirt; hair: bun, long, topknot (an old one's, white), twin (a child's), cap, straw, wrap, turban, bald; fem;
 * crown, ribbon, pin; stance: how the hands are held (side, front: joined in the sleeves, behind); fur, armor, drape,
 * beads, shawl, apron, strap (a satchel), pack, sword, bow; what is in the hand: cane, whisk, fan, lamp, basket.
 */
export const LOOKS = {
  // ((3.1) dressed by what they have become: wardrobe.js heroLook)
  player: { robe: [58, 70, 98], trim: [196, 170, 120], hair: 'bun', ribbon: [204, 54, 46], strap: [132, 96, 62] },
  lin_chen: { robe: [44, 56, 94], trim: [34, 34, 42], inner: [196, 200, 212], hair: 'bun', ribbon: [70, 78, 108], ring: true, brow: 'fierce' },
  shen_qingge: { robe: [240, 192, 196], trim: [156, 58, 72], skirt: [214, 128, 140], hair: 'long', pin: true, fem: true, shawl: [252, 232, 232], jade: true },
  song_he: { robe: [158, 158, 146], trim: [76, 76, 72], hair: 'topknot', beard: true, whisk: true, hem: false },
  wang_er: { robe: [142, 106, 68], trim: [84, 62, 42], legs: [104, 96, 82], hair: 'straw', short: true, sandals: true },
  // (1.3) 欽天監's 監正: a star officer's robe with nothing sewn on it, the hair gone white at the sides
  wei_changgeng: { robe: [40, 48, 78], trim: [138, 150, 176], coat: [30, 34, 58], hair: 'bun', hairCol: [128, 128, 134], crown: [204, 210, 222], stance: 'behind', sleeve: 'wide' },
  sun_zg: { robe: [112, 80, 56], trim: [64, 46, 34], hair: 'cap', beard: true, stance: 'front', apron: [170, 150, 116] },
  su_qingyao: { robe: [248, 248, 245], trim: [150, 176, 202], skirt: [226, 234, 242], hair: 'long', knot: true, ribbon: [166, 194, 218], fem: true, sword: true, scabbard: [206, 214, 222], shawl: [226, 236, 246], sleeve: 'wide' },
  hu_sanniang: { robe: [250, 248, 244], trim: [204, 58, 56], skirt: [246, 236, 230], hair: 'long', pin: true, fem: true, tail: true, mole: true, sleeve: 'wide' },
  qian_banxian: { robe: [132, 128, 116], trim: [66, 64, 60], hair: 'cap', beard: true, fan: true, capCol: [70, 66, 62] },
  zhao_hu: { robe: [48, 44, 42], trim: [138, 44, 32], hair: 'bun', beard: 'short', big: true, brow: 'fierce', sleeve: 'narrow' },
  stranger: { robe: [84, 108, 98], trim: [40, 50, 46], hair: 'bun', sword: true, strap: [120, 92, 62] },
  // 南嶺: indigo cloth, wound round the head
  yan_bo: { robe: [48, 56, 92], trim: [176, 62, 50], hair: 'wrap', beard: true, white: true, cane: true, hemBand: 2.4 },
  a_luo: { robe: [40, 46, 82], trim: [162, 44, 54], skirt: [52, 44, 84], hair: 'wrap', silver: true, fem: true, snake: true, hemBand: 2.8 },
  a_shan: { robe: [104, 92, 66], trim: [64, 54, 40], legs: [66, 74, 92], hair: 'wrap', wrapCol: [74, 64, 50], short: true, bow: true },
  han_san: { robe: [100, 106, 94], trim: [62, 62, 56], hair: 'bun', beard: 'short', sword: true, hem: false },
  // 西漠: faces the sun has darkened, cloth wound round the head against the sand
  lao_qin: { robe: [116, 98, 74], trim: [160, 60, 44], hair: 'cap', capCol: [96, 56, 44], beard: true, white: true, armor: [120, 108, 94], skin: [210, 172, 132] },
  kang_tuotou: { robe: [166, 96, 58], trim: [220, 182, 100], coat: [112, 66, 46], hair: 'turban', wrapCol: [240, 232, 212], beard: 'short', skin: [200, 156, 114], strap: [96, 66, 44] },
  yue_niang: { robe: [182, 74, 58], trim: [226, 194, 124], skirt: [138, 52, 48], hair: 'long', pin: true, fem: true, apron: [232, 214, 180], skin: [220, 184, 146] },
  song_fuzi: { robe: [92, 102, 114], trim: [58, 62, 70], hair: 'topknot', beard: true, stance: 'behind', sleeve: 'wide', hem: false },
  liao_kong: { robe: [194, 150, 80], trim: [146, 68, 42], hair: 'bald', drape: [158, 58, 42], beads: true, stance: 'front', skin: [206, 170, 130] },
  // (3.0) those of 北原, 中州 and the sea, who until now had all been drawn as one stranger
  // 北原: leather and wolf fur; a 道姑 whose hair went white in a night
  huo_bao: { robe: [102, 74, 54], trim: [190, 172, 144], coat: [72, 54, 46], hair: 'cap', capCol: [74, 58, 50], beard: 'short', big: true, fur: [186, 172, 152], skin: [212, 176, 144] },
  a_lan: { robe: [168, 144, 114], trim: [240, 236, 226], legs: [104, 84, 68], hair: 'long', short: true, fem: true, bow: true, fur: [244, 240, 232], skin: [222, 188, 156] },
  bing_sou: { robe: [118, 114, 108], trim: [214, 218, 220], hair: 'cap', capCol: [120, 112, 104], beard: true, white: true, fur: [214, 214, 210], stance: 'front' },
  han_yi: { robe: [154, 170, 188], trim: [84, 98, 120], skirt: [176, 190, 206], coat: [112, 126, 148], hair: 'long', hairCol: [240, 240, 238], pin: true, pinCol: [150, 190, 220], fem: true },
  gu_yuan: { robe: [216, 226, 234], trim: [60, 102, 156], hair: 'bun', ribbon: [60, 102, 156], sword: true },
  // 中州
  ye_guhan: { robe: [240, 242, 245], trim: [98, 122, 154], coat: [206, 216, 228], hair: 'long', crown: [208, 216, 228], sword: true, scabbard: [54, 62, 78], brow: 'fierce', stance: 'behind' },
  xiao_qi: { robe: [96, 90, 80], trim: [56, 52, 46], hair: 'bun', hairCol: [138, 134, 128], beard: 'short', empty: true, hem: false },
  shangguan_jin: { robe: [44, 104, 108], trim: [222, 194, 116], skirt: [34, 72, 80], hair: 'long', pin: true, fem: true, jade: true, shawl: [198, 224, 214] },
  ge_yunheng: { robe: [108, 138, 98], trim: [212, 220, 184], skirt: [84, 112, 80], hair: 'long', hairCol: [240, 240, 236], pin: true, pinCol: [128, 184, 120], fem: true, basket: true },
  xie_xuanlang: { robe: [150, 48, 76], trim: [234, 198, 112], coat: [98, 30, 54], hair: 'bun', crown: [232, 194, 100], fan: true, jade: true, sleeve: 'wide' },
  // 無盡海: the one with no writing on her has a tail
  deng_sou: { robe: [108, 94, 72], trim: [62, 54, 44], hair: 'topknot', hairCol: [232, 232, 226], beard: true, lamp: true, hem: false },
  chao_niang: { robe: [168, 174, 180], trim: [78, 98, 122], skirt: [120, 134, 150], coat: [74, 90, 112], hair: 'long', crown: [206, 214, 222], fem: true },
  a_lian: { robe: [70, 132, 142], trim: [186, 226, 216], hair: 'long', hairCol: [26, 56, 64], skin: [222, 232, 226], fish: true, fem: true, knot: false },
  shigu: { robe: [134, 124, 106], trim: [84, 74, 60], hair: 'straw', beard: true, white: true, short: true, sandals: true },
  // (3.0) 候門坡: an emperor's robe gone the colour of dust; a sword with no scabbard; the one who boils the water
  yan_jiu: { robe: [158, 140, 104], trim: [212, 178, 92], coat: [122, 104, 78], hair: 'topknot', hairCol: [138, 134, 126], crown: [190, 156, 84], beard: true, stance: 'behind', sleeve: 'wide' },
  bu_qiao: { robe: [92, 98, 108], trim: [48, 50, 58], hair: 'long', hairCol: [196, 196, 194], beard: true, white: true, bare: true, hem: false },
  yun_niang: { robe: [128, 150, 164], trim: [226, 216, 194], skirt: [98, 118, 134], hair: 'long', pin: true, fem: true, apron: [222, 212, 190] },
};

/**
 * (3.1) Those who keep a place after them (world/heirs.js): three of each line, the clothes of the work and a face of their
 * own. The fourth has none here: that one is drawn as the first was, to the last thread.
 */
export const HEIR_LOOKS = {
  h_ming: [
    { robe: [126, 112, 104], trim: [222, 226, 228], hair: 'bun', short: true, skin: [220, 188, 160] },
    { robe: [104, 100, 98], trim: [204, 210, 214], hair: 'cap', skin: [212, 178, 148] },
    { robe: [120, 124, 132], trim: [230, 232, 234], hair: 'long', skin: [222, 194, 168] },
  ],
  h_bao: [
    { robe: [98, 70, 52], trim: [190, 172, 142], hair: 'bun', big: true, skin: [210, 174, 142] },
    { robe: [84, 64, 52], trim: [176, 158, 130], hair: 'cap', beard: true, skin: [206, 170, 138] },
    { robe: [120, 62, 46], trim: [204, 178, 140], hair: 'long', skin: [214, 180, 148] },
  ],
  h_lang: [
    { robe: [150, 126, 98], trim: [240, 236, 228], hair: 'bun', short: true, bow: true, skin: [216, 182, 150] },
    { robe: [132, 110, 86], trim: [228, 222, 212], hair: 'cap', big: true, short: true, bow: true, skin: [204, 166, 132] },
    { robe: [96, 96, 112], trim: [226, 226, 230], hair: 'long', short: true, bow: true, skin: [220, 190, 162] },
  ],
  h_sui: [
    { robe: [112, 96, 74], trim: [156, 62, 46], hair: 'bun', skin: [210, 172, 134] },
    { robe: [98, 88, 70], trim: [148, 56, 42], hair: 'cap', skin: [198, 158, 118] },
    { robe: [120, 104, 82], trim: [150, 60, 44], hair: 'long', skin: [206, 168, 130] },
  ],
  h_bei: [
    { robe: [98, 110, 124], trim: [58, 62, 70], hair: 'topknot', dark: true },
    { robe: [92, 104, 100], trim: [60, 64, 62], hair: 'long', pin: true },
    { robe: [112, 108, 100], trim: [66, 62, 58], hair: 'bun', short: true },
  ],
  h_deng: [
    { robe: [190, 148, 80], trim: [144, 68, 42], hair: 'bald', lamp: true, skin: [210, 174, 136] },
    { robe: [176, 132, 70], trim: [132, 60, 38], hair: 'bald', skin: [198, 160, 120] },
    { robe: [186, 146, 88], trim: [120, 58, 44], hair: 'bald', lamp: true, skin: [204, 168, 130] },
  ],
  h_yi: [
    { robe: [184, 92, 66], trim: [224, 194, 126], hair: 'bun', skin: [212, 174, 136] },
    { robe: [150, 82, 74], trim: [216, 188, 130], hair: 'long', skin: [214, 178, 140] },
    { robe: [168, 104, 60], trim: [226, 200, 140], hair: 'long', pin: true, skin: [216, 180, 144] },
  ],
  h_tuo: [
    { robe: [158, 96, 60], trim: [216, 180, 100], hair: 'turban', wrapCol: [226, 206, 170], skin: [200, 156, 114] },
    { robe: [138, 86, 58], trim: [206, 170, 96], hair: 'turban', wrapCol: [214, 214, 204], skin: [192, 148, 106] },
    { robe: [104, 122, 138], trim: [214, 190, 120], hair: 'turban', wrapCol: [198, 214, 222], skin: [204, 162, 120] },
  ],
  h_zhai: [
    { robe: [46, 52, 82], trim: [176, 66, 54], hair: 'wrap', silver: true, cane: true },
    { robe: [50, 58, 74], trim: [158, 70, 54], hair: 'wrap', beard: true, cane: true },
    { robe: [44, 64, 82], trim: [170, 72, 60], hair: 'wrap', silver: true },
  ],
  h_lie: [
    { robe: [102, 90, 66], trim: [62, 54, 42], hair: 'wrap', wrapCol: [104, 116, 70], short: true },
    { robe: [82, 78, 62], trim: [54, 50, 42], hair: 'wrap', wrapCol: [64, 58, 48], short: true, bow: true },
    { robe: [92, 98, 70], trim: [58, 60, 44], hair: 'wrap', wrapCol: [84, 74, 56], short: true, bow: true },
  ],
  h_gu: [
    { robe: [40, 48, 72], trim: [166, 60, 62], hair: 'wrap', silver: true },
    { robe: [46, 58, 66], trim: [150, 82, 66], hair: 'wrap', silver: true, short: true },
    { robe: [38, 46, 62], trim: [142, 54, 50], hair: 'wrap' },
  ],
  h_ling: [
    { robe: [104, 96, 78], trim: [150, 66, 50], hair: 'bun', short: true, sword: true },
    { robe: [90, 92, 84], trim: [62, 60, 54], hair: 'cap', short: true },
    { robe: [84, 98, 96], trim: [58, 64, 62], hair: 'long', short: true, sword: true },
  ],
  h_chun: [
    { robe: [112, 88, 66], trim: [66, 50, 38], hair: 'bun', big: true },
    { robe: [116, 94, 88], trim: [74, 54, 48], hair: 'long', pin: true },
    { robe: [104, 92, 70], trim: [62, 54, 40], hair: 'cap' },
  ],
  a_tu: [{ robe: [132, 126, 112], trim: [88, 82, 70], hair: 'topknot', hairCol: [112, 106, 100], short: true, skin: [188, 144, 104] }],
  h_guan: [
    { robe: [152, 156, 150], trim: [92, 96, 90], hair: 'topknot', dark: true },
    { robe: [166, 164, 152], trim: [104, 98, 86], hair: 'topknot', dark: true, whisk: true },
    { robe: [142, 150, 156], trim: [86, 92, 98], hair: 'topknot', dark: true, beard: true },
  ],
  h_sg: [
    { robe: [46, 88, 104], trim: [214, 188, 116], hair: 'bun' },
    { robe: [52, 104, 100], trim: [224, 198, 124], hair: 'long', pin: true },
    { robe: [40, 78, 92], trim: [206, 176, 104], hair: 'bun', pin: true },
  ],
  h_xie: [
    { robe: [112, 62, 78], trim: [190, 166, 110], hair: 'bun' },
    { robe: [140, 56, 76], trim: [226, 192, 112], hair: 'long', pin: true },
    { robe: [104, 48, 66], trim: [206, 176, 110], hair: 'topknot', dark: true, fan: true },
  ],
  h_mao: [
    { robe: [120, 116, 106], trim: [84, 76, 62], hair: 'bun', short: true, skin: [204, 166, 130] },
    { robe: [108, 110, 104], trim: [76, 72, 62], hair: 'straw', short: true, skin: [194, 154, 118] },
    { robe: [128, 118, 98], trim: [88, 76, 58], hair: 'long', short: true, skin: [208, 170, 134] },
  ],
  h_ta: [
    { robe: [108, 126, 134], trim: [198, 178, 140], hair: 'long', lamp: true },
    { robe: [94, 96, 92], trim: [66, 62, 54], hair: 'cap', beard: true, lamp: true, skin: [202, 164, 128] },
    { robe: [120, 112, 128], trim: [206, 190, 150], hair: 'bun', lamp: true },
  ],
};

/** Townsfolk: farmer, woman, elder, child, cultivator, disciple ((3.1) each of them dressed a little their own way: wardrobe.js folkLook). */
export const FOLK_LOOKS = [
  { robe: [154, 122, 82], trim: [92, 72, 52], legs: [112, 102, 86], hair: 'straw', short: true, sandals: true },
  { robe: [98, 122, 154], trim: [176, 82, 72], skirt: [150, 166, 184], hair: 'long', knot: true, fem: true },
  { robe: [122, 114, 104], trim: [72, 68, 62], hair: 'topknot', beard: true, cane: true, hem: false },
  { robe: [188, 104, 74], trim: [96, 62, 42], hair: 'twin', child: true, short: true },
  { robe: [82, 106, 98], trim: [42, 52, 48], hair: 'bun', sword: true, strap: [120, 92, 62] },
  { robe: [216, 226, 234], trim: [60, 102, 156], hair: 'bun', ribbon: [60, 102, 156], sword: true },
];

/**
 * Drawing switches: no shadow when a figure is painted onto a standing card. cast: (3.0) under the eye in 天傾, the
 * flat view's figures throw long ones too: which way, and how strong ({ x, y, a }).
 */
export const FIGURE = { shadows: true, cast: null };

export function groundShadow(ctx, x, y, rx, ry, a = 0.22) {
  if (!FIGURE.shadows) return;
  if (FIGURE.cast?.a > 0.02) {
    const c = FIGURE.cast;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(c.y, c.x));
    const long = rx * 11;
    const g = ctx.createLinearGradient(0, 0, long, 0);
    g.addColorStop(0, `rgba(40,28,34,${0.34 * c.a})`);
    g.addColorStop(1, 'rgba(40,28,34,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -rx * 0.55);
    ctx.lineTo(long, -rx * 0.42);
    ctx.lineTo(long, rx * 0.42);
    ctx.lineTo(0, rx * 0.55);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = `rgba(20,18,16,${a})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * A person ((3.1) painted in person.js). opts: { t (seconds), moving, face (-1|1), back (seen from behind: walking away
 * up the picture), sit, calm (eyes shut), alpha, scale, hurt (0..1: (0.24) struck — thrown back from the feet up, the
 * sleeves flung out), near, far (where a hand is held, [x, y] as if facing right: the arm goes there), lean, held (paints
 * what is in the near hand), behind }.
 */
export function drawPerson(ctx, x, y, look, opts = {}) {
  const { t = 0, moving = false, face = 1, sit = false, alpha = 1 } = opts;
  const k = (opts.scale || 1) * (look.child ? 0.7 : look.big ? 1.1 : 1);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(k, k);
  groundShadow(ctx, 0, 0, sit ? 11 : 7.5, 2.6);
  if (sit) {
    paintSeated(ctx, look, { ...opts, t, face });
    // (the sword that has no scabbard, laid across his knees)
    if (look.bare) blade(ctx, -19 * face, -5.5, 21 * face, -8);
  } else if (look.fish) paintMerfolk(ctx, look, { t, face, moving });
  else {
    // (3.0) a sword on the back with nothing over it: the steel itself
    if (look.bare && !opts.back) blade(ctx, -face * 7, -5, face * 6, -40);
    paintStanding(ctx, look, { ...opts, t, moving, face, hurt: opts.hurt || 0 });
    if (look.bare && opts.back) blade(ctx, -face * 7, -5, face * 6, -40);
  }
  ctx.restore();
}

/** (3.0) A long bare blade, hilt at (x0, y0), point at (x1, y1). */
function blade(ctx, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / d, (y1 - y0) / d];
  const at = (k) => [x0 + ux * d * k, y0 + uy * d * k];
  const seg = (a, b, w, c) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(...at(a));
    ctx.lineTo(...at(b));
    ctx.stroke();
  };
  seg(0.2, 1, 2.3, 'rgba(60,66,74,0.95)');
  seg(0.2, 0.985, 1.4, 'rgba(222,232,240,1)');
  seg(0, 0.2, 2, 'rgba(58,40,30,1)');
  ctx.strokeStyle = 'rgba(120,116,104,1)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  const [gx, gy] = at(0.2);
  ctx.moveTo(gx - uy * 2.6, gy + ux * 2.6);
  ctx.lineTo(gx + uy * 2.6, gy - ux * 2.6);
  ctx.stroke();
}

/** The faint glow of qi around a cultivator who sits. */
/**
 * What carries you through the air, under your feet at (x, y): a flying
 * sword (a long blade, point forward, a cold light along it), a 青木飛梭 (a
 * green shuttle like a willow leaf), or a 御風符's wind (curls of air).
 */
/**
 * (2.1) 海鳥: gulls wheeling about your head as they come down at you, over the sea (k: how thick, 0 to 1). (x, y): your
 * feet. Each a bent white stroke with grey tips, its wings beating.
 */
export function drawGulls(ctx, x, y, t, k = 1, spread = 1) {
  if (!(k > 0)) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let n = 0; n < 5; n++) {
    const a = t * (1.5 + n * 0.21) + n * 1.3;
    const r = (26 + 7 * Math.sin(t * 0.9 + n * 2.3)) * spread;
    const bx = Math.cos(a) * r;
    const by = -50 + Math.sin(a) * r * 0.34 - 5 * Math.sin(t * 2.1 + n);
    // (one now and then dives at you)
    const dive = Math.max(0, Math.sin(t * 1.3 + n * 1.9)) ** 6;
    const px = bx * (1 - 0.55 * dive);
    const py = by + 22 * dive;
    const flap = Math.sin(t * 12 + n * 2.1);
    const s = 6.2 + 1.1 * (n % 2);
    ctx.globalAlpha = k * (0.95 - 0.1 * (n % 2));
    ctx.strokeStyle = 'rgba(62,64,70,0.92)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px - s * 1.3, py - flap * s * 0.6);
    ctx.quadraticCurveTo(px - s * 0.5, py - s * 0.55 - flap * s * 0.3, px, py);
    ctx.quadraticCurveTo(px + s * 0.5, py - s * 0.55 - flap * s * 0.3, px + s * 1.3, py - flap * s * 0.6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(252,252,248,1)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // the body, and the black tips of the wings
    ctx.fillStyle = 'rgba(252,252,248,1)';
    ctx.beginPath();
    ctx.ellipse(px, py + 0.6, 1.6, 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(40,40,44,0.9)';
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(px + sd * s * 1.3, py - flap * s * 0.6, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawRide(ctx, x, y, by, t, face = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face < 0 ? -1 : 1, 1);
  const bob = Math.sin(t * 3.1) * 0.6;
  if (by === 'sword') {
    // the light it leaves behind it
    ctx.strokeStyle = 'rgba(170,210,230,0.35)';
    ctx.lineWidth = 1.2;
    for (let n = 0; n < 3; n++) {
      const yy = 2 + bob + (n - 1) * 1.6;
      ctx.beginPath();
      ctx.moveTo(-18 - n * 3, yy);
      ctx.lineTo(-30 - n * 6 - 4 * Math.sin(t * 9 + n), yy + 0.4);
      ctx.stroke();
    }
    // blade, guard, hilt
    ctx.fillStyle = 'rgba(214,226,232,0.95)';
    ctx.beginPath();
    ctx.moveTo(-14, 1.4 + bob);
    ctx.lineTo(19, 2.1 + bob);
    ctx.lineTo(23, 2.6 + bob);
    ctx.lineTo(19, 3.1 + bob);
    ctx.lineTo(-14, 3.6 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.55);
    ctx.lineWidth = 0.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,190,220,0.5)';
    ctx.beginPath();
    ctx.moveTo(-12, 2.5 + bob);
    ctx.lineTo(18, 2.6 + bob);
    ctx.stroke();
    ctx.fillStyle = 'rgba(150,120,60,0.95)';
    ctx.fillRect(-16, 0.4 + bob, 2.2, 4.4);
    ctx.fillStyle = rgba(INK, 0.85);
    ctx.fillRect(-22, 1.8 + bob, 6, 1.6);
  } else if (by === 'boat') {
    // a willow-leaf shuttle of green wood, a darker line down its middle
    ctx.fillStyle = 'rgba(92,138,104,0.95)';
    ctx.beginPath();
    ctx.moveTo(-20, 2.4 + bob);
    ctx.quadraticCurveTo(0, -1.2 + bob, 21, 2 + bob);
    ctx.quadraticCurveTo(0, 7.2 + bob, -20, 2.4 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.6);
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(46,80,58,0.8)';
    ctx.beginPath();
    ctx.moveTo(-16, 2.6 + bob);
    ctx.quadraticCurveTo(0, 3.6 + bob, 17, 2.4 + bob);
    ctx.stroke();
    // a faint green glow of the 靈力 that drives it
    ctx.fillStyle = 'rgba(140,210,160,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 3 + bob, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (by === 'talang') {
    // (2.1) 踏浪: the water rings out from under your feet, and foam where you tread
    ctx.fillStyle = 'rgba(250,250,246,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 1.2, 11, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(250,250,246,0.85)';
    ctx.lineWidth = 1.5;
    for (let n = 0; n < 3; n++) {
      const q = (t * 0.9 + n / 3) % 1;
      ctx.globalAlpha = 0.85 * (1 - q);
      ctx.beginPath();
      ctx.ellipse(0, 1, 6 + q * 18, 1.8 + q * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(250,250,246,0.7)';
    for (let n = 0; n < 4; n++) {
      ctx.beginPath();
      ctx.arc(-7 + n * 4.5 + Math.sin(t * 7 + n) * 1.2, 1.5 + Math.cos(t * 5 + n * 2) * 0.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (by === 'wind') {
    ctx.strokeStyle = 'rgba(236,236,228,0.8)';
    ctx.lineWidth = 1.1;
    for (let n = 0; n < 3; n++) {
      const a0 = t * 5 + n * 2.1;
      ctx.beginPath();
      ctx.ellipse(0, 1 - n * 3.5, 12 + n * 3, 3 + n, 0, a0, a0 + 2.4);
      ctx.stroke();
    }
    ctx.strokeStyle = rgba(INK, 0.25);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.ellipse(0, 2, 15, 3.5, 0, t * 4, t * 4 + 1.6);
    ctx.stroke();
  }
  ctx.restore();
}

export function aura(ctx, x, y, t, strength = 1) {
  const r = 26 + Math.sin(t * 1.3) * 3;
  const g = ctx.createRadialGradient(x, y - 14, 2, x, y - 14, r);
  g.addColorStop(0, `rgba(240,214,150,${0.42 * strength})`);
  g.addColorStop(1, 'rgba(240,214,150,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - 14 - r, r * 2, r * 2);
}

// ── creatures ──

export function drawWolf(ctx, x, y, opts = {}) {
  const { t = 0, moving = false, face = 1, alpha = 1 } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(face, 1);
  groundShadow(ctx, 0, 0, 12, 2.6);
  const ph = moving ? Math.sin(t * 14) : 0;
  ctx.strokeStyle = 'rgba(70,68,66,1)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-6, -7);
  ctx.lineTo(-7 + ph * 3, 0);
  ctx.moveTo(6, -7);
  ctx.lineTo(7 - ph * 3, 0);
  ctx.stroke();
  ctx.fillStyle = 'rgba(112,110,108,1)';
  ctx.beginPath();
  ctx.ellipse(0, -10, 10, 5, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.75);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // head
  ctx.fillStyle = 'rgba(104,102,100,1)';
  ctx.beginPath();
  ctx.moveTo(7, -13);
  ctx.lineTo(16, -12);
  ctx.lineTo(10, -8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, -13);
  ctx.lineTo(9, -18);
  ctx.lineTo(11, -13);
  ctx.fill();
  ctx.fillStyle = 'rgba(230,200,80,1)';
  ctx.fillRect(11, -12, 1.4, 1);
  // tail
  ctx.strokeStyle = 'rgba(112,110,108,1)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-9, -11);
  ctx.quadraticCurveTo(-14, -12, -16, -8 + (moving ? Math.sin(t * 7) : 0));
  ctx.stroke();
  ctx.restore();
}

export function drawSnake(ctx, x, y, opts = {}) {
  const { t = 0, face = 1, alpha = 1 } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(face, 1);
  groundShadow(ctx, 0, 0, 10, 2);
  ctx.strokeStyle = 'rgba(60,96,74,1)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-12, -1);
  for (let i = 0; i <= 12; i++) ctx.lineTo(-12 + i * 2, -1 - Math.sin(i * 0.9 + t * 4) * 2);
  ctx.quadraticCurveTo(14, -6, 13, -10);
  ctx.stroke();
  ctx.fillStyle = 'rgba(60,96,74,1)';
  ctx.beginPath();
  ctx.ellipse(13, -11, 3, 2, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180,40,40,0.9)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(16, -12);
  ctx.lineTo(19, -12 + Math.sin(t * 20));
  ctx.stroke();
  ctx.restore();
}

const BANDIT = { robe: [58, 50, 46], trim: [132, 42, 34], hair: 'bun', sword: true, short: true, brow: 'fierce', mask: [42, 38, 42] };

export function drawBandit(ctx, x, y, opts = {}) {
  drawPerson(ctx, x, y, BANDIT, opts);
}

export function drawGhost(ctx, x, y, opts = {}) {
  const { t = 0, face = 1, alpha = 1 } = opts;
  const fl = Math.sin(t * 2) * 2;
  ctx.save();
  ctx.globalAlpha *= alpha * 0.78;
  ctx.translate(x, y - 6 + fl);
  const g = ctx.createLinearGradient(0, -34, 0, 4);
  g.addColorStop(0, 'rgba(150,170,200,0.9)');
  g.addColorStop(1, 'rgba(150,170,200,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-5, -26);
  ctx.quadraticCurveTo(-9, -10, -6 + Math.sin(t * 3) * 2, 4);
  ctx.quadraticCurveTo(0, -2, 6 + Math.cos(t * 3) * 2, 4);
  ctx.quadraticCurveTo(9, -10, 5, -26);
  ctx.closePath();
  ctx.fill();
  // an old helmet
  ctx.fillStyle = 'rgba(90,96,110,0.9)';
  ctx.beginPath();
  ctx.arc(0, -29, 4.5, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(200,230,255,0.95)';
  ctx.fillRect(face * 1 - 2, -28, 1.3, 1);
  ctx.fillRect(face * 1 + 1, -28, 1.3, 1);
  ctx.restore();
}

/**
 * (1.3) 朱墨傀: a lump of red ink in a man's shape — broad, heavy-armed, never quite done running back down into the
 * pool it stands in. lift: the near arm raised to come down (0..1); spit: the head thrown forward to spit (0..1).
 */
export function drawInkHulk(ctx, x, y, opts = {}) {
  const { t = 0, face = 1, lift = 0, spit = 0 } = opts;
  const sway = Math.sin(t * 1.6) * 0.8;
  ctx.save();
  ctx.translate(x, y);
  // the pool it stands in
  ctx.fillStyle = 'rgba(70,10,10,0.85)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13 + Math.sin(t * 1.3) * 0.8, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(1, 1 + Math.sin(t * 2.1) * 0.025);
  const ink = ctx.createLinearGradient(0, -32, 0, 0);
  ink.addColorStop(0, 'rgb(132,24,19)');
  ink.addColorStop(0.55, 'rgb(100,15,12)');
  ink.addColorStop(1, 'rgb(66,9,8)');
  const arm = (side, up, col) => {
    const sx = side * 8.6 + sway;
    const hx = side * (12.5 - 6.5 * up) + sway * 0.5;
    const hy = -5 + Math.sin(t * 1.6 + side) * 0.8 - 30 * up;
    const ex = side * (13.5 + 0.5 * up) + sway * 0.7;
    const ey = -12 - 15 * up;
    ctx.strokeStyle = col;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, -19.5);
    ctx.quadraticCurveTo(ex, ey, hx, hy);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(hx, hy, 3.7, 0, Math.PI * 2);
    ctx.fill();
  };
  // the far arm, hanging
  arm(-face, 0, 'rgb(74,11,9)');
  // the trunk: broad shoulders over a body that spreads into the pool
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.quadraticCurveTo(-11 + sway * 0.3, -10, -10 + sway, -19);
  ctx.quadraticCurveTo(-8 + sway, -24, -3 + sway, -23.5);
  ctx.lineTo(3 + sway, -23.5);
  ctx.quadraticCurveTo(8 + sway, -24, 10 + sway, -19);
  ctx.quadraticCurveTo(11 + sway * 0.3, -10, 10, 0);
  ctx.closePath();
  ctx.fill();
  // the head, sunk between the shoulders (thrown forward to spit)
  const hx = face * (1.2 + 3 * spit) + sway;
  const hy = -26.5 + 2 * spit;
  ctx.beginPath();
  ctx.arc(hx, hy, 4.6, 0, Math.PI * 2);
  ctx.fill();
  // the near arm, raised to come down
  arm(face, lift, 'rgb(112,17,14)');
  // wet light along the shoulders
  ctx.strokeStyle = 'rgba(232,128,100,0.42)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-face * 8 + sway, -19.5);
  ctx.quadraticCurveTo(-face * 6 + sway, -23, -face * 1 + sway, -23);
  ctx.stroke();
  // two pale eyes
  ctx.fillStyle = 'rgba(255,214,160,0.95)';
  ctx.fillRect(hx + face * 0.6 - 0.7, hy - 1, 1.4, 1.1);
  ctx.fillRect(hx + face * 3.0 - 0.7, hy - 1, 1.4, 1.1);
  // ink running down it, back into the pool
  for (let i = 0; i < 3; i++) {
    const q = (t * 0.45 + i * 0.37) % 1;
    ctx.fillStyle = `rgba(150,26,20,${0.85 * (1 - q)})`;
    ctx.beginPath();
    ctx.ellipse([-7, 2, 8][i] + sway * (1 - q), -17 + q * 16, 0.9, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A creature from places.js MOBS by kind. */
export function drawMob(ctx, kind, x, y, opts) {
  if (kind === 'wolf') drawWolf(ctx, x, y, opts);
  else if (kind === 'snake') drawSnake(ctx, x, y, opts);
  else if (kind === 'bandit') drawBandit(ctx, x, y, opts);
  else if (kind === 'ghost') drawGhost(ctx, x, y, opts);
}
