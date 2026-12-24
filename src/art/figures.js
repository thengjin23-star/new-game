// People and creatures, drawn every frame so they can walk, bob and turn.
// All sizes in world units; (x, y) is where the feet touch the ground.

import { INK, rgba } from './ink.js';

const SKIN = [230, 210, 182];

/** How each named person looks. */
export const LOOKS = {
  player: { robe: [52, 58, 74], trim: [196, 170, 120], hair: 'bun' },
  lin_chen: { robe: [46, 58, 92], trim: [30, 30, 30], hair: 'bun', ring: true },
  shen_qingge: { robe: [222, 176, 180], trim: [150, 60, 70], hair: 'long', pin: true },
  song_he: { robe: [150, 150, 140], trim: [90, 90, 80], hair: 'topknot', beard: true, whisk: true },
  wang_er: { robe: [128, 96, 64], trim: [80, 60, 40], hair: 'straw', short: true },
  // (1.3) 欽天監's 監正: a star officer's robe with nothing sewn on it, the hair gone white at the sides
  wei_changgeng: { robe: [34, 40, 62], trim: [120, 130, 150], hair: 'bun', white: true },
  sun_zg: { robe: [98, 72, 52], trim: [60, 44, 32], hair: 'cap', beard: true },
  su_qingyao: { robe: [244, 244, 240], trim: [150, 170, 190], hair: 'long', sword: true },
  hu_sanniang: { robe: [246, 244, 240], trim: [200, 70, 70], hair: 'long', tail: true },
  qian_banxian: { robe: [120, 118, 110], trim: [60, 60, 56], hair: 'cap', beard: true, fan: true },
  zhao_hu: { robe: [40, 38, 36], trim: [120, 40, 30], hair: 'bun', big: true },
  stranger: { robe: [84, 104, 96], trim: [40, 50, 46], hair: 'bun', sword: true },
  // 南嶺: indigo cloth, wound round the head
  yan_bo: { robe: [44, 50, 78], trim: [170, 60, 50], hair: 'wrap', beard: true, white: true, cane: true },
  a_luo: { robe: [36, 40, 66], trim: [150, 40, 50], hair: 'wrap', silver: true },
  a_shan: { robe: [96, 84, 62], trim: [60, 52, 40], hair: 'wrap', wrapCol: [70, 60, 46], short: true },
  han_san: { robe: [92, 96, 86], trim: [60, 60, 54], hair: 'bun', sword: true },
  // 西漠: faces the sun has darkened, cloth wound round the head against the sand
  lao_qin: { robe: [104, 92, 72], trim: [150, 60, 44], hair: 'cap', beard: true, white: true, skin: [204, 166, 126] },
  kang_tuotou: { robe: [150, 88, 54], trim: [214, 176, 96], hair: 'turban', wrapCol: [236, 228, 208], beard: true, skin: [196, 152, 110] },
  yue_niang: { robe: [168, 70, 56], trim: [222, 190, 120], hair: 'long', pin: true, skin: [214, 178, 140] },
  song_fuzi: { robe: [86, 94, 104], trim: [56, 60, 66], hair: 'topknot', beard: true },
  liao_kong: { robe: [184, 140, 72], trim: [140, 64, 40], hair: 'bald', skin: [200, 164, 124] },
  // (3.0) those of 北原, 中州 and the sea, who until now had all been drawn as one stranger
  // 北原: leather and wolf fur; a 道姑 whose hair went white in a night
  huo_bao: { robe: [92, 68, 50], trim: [186, 168, 140], hair: 'cap', beard: true, big: true, skin: [206, 170, 138] },
  a_lan: { robe: [156, 134, 106], trim: [238, 234, 224], hair: 'long', short: true, bow: true, skin: [214, 180, 148] },
  bing_sou: { robe: [108, 104, 98], trim: [214, 218, 220], hair: 'cap', beard: true, white: true },
  han_yi: { robe: [142, 156, 172], trim: [84, 98, 118], hair: 'long', hairCol: [240, 240, 238], pin: true },
  gu_yuan: { robe: [212, 222, 230], trim: [60, 100, 150], hair: 'bun', sword: true },
  // 中州
  ye_guhan: { robe: [236, 238, 240], trim: [96, 120, 150], hair: 'bun', sword: true },
  xiao_qi: { robe: [86, 80, 72], trim: [50, 46, 42], hair: 'bun', hairCol: [138, 134, 128], empty: true },
  shangguan_jin: { robe: [40, 92, 96], trim: [218, 190, 112], hair: 'long', pin: true },
  ge_yunheng: { robe: [96, 122, 88], trim: [206, 214, 178], hair: 'long', hairCol: [240, 240, 236] },
  xie_xuanlang: { robe: [132, 44, 70], trim: [230, 194, 108], hair: 'bun', fan: true },
  // 無盡海: the one with no writing on her has a tail
  deng_sou: { robe: [98, 86, 68], trim: [58, 50, 42], hair: 'topknot', hairCol: [232, 232, 226], beard: true, lamp: true },
  chao_niang: { robe: [146, 148, 148], trim: [84, 98, 114], hair: 'long' },
  a_lian: { robe: [70, 132, 142], trim: [186, 226, 216], hair: 'long', hairCol: [26, 56, 64], skin: [218, 228, 220], fish: true },
  shigu: { robe: [124, 116, 100], trim: [82, 72, 58], hair: 'straw', beard: true, white: true, short: true },
  // (3.0) 候門坡: an emperor's robe gone the colour of dust; a sword with no scabbard; the one who boils the water
  yan_jiu: { robe: [146, 130, 98], trim: [206, 172, 88], hair: 'topknot', hairCol: [138, 134, 126], beard: true },
  bu_qiao: { robe: [84, 88, 96], trim: [44, 46, 52], hair: 'long', hairCol: [196, 196, 194], beard: true, white: true, bare: true },
  yun_niang: { robe: [118, 138, 150], trim: [222, 212, 190], hair: 'long', pin: true },
};

/**
 * (3.1) Those who keep a place after them (world/heirs.js): three of each line, the clothes of the work and a face of their
 * own. The fourth has none here: that one is drawn as the first was, to the last thread.
 */
const HEIR_LOOKS = {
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
    { robe: [98, 110, 124], trim: [58, 62, 70], hair: 'topknot' },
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
  a_tu: [{ robe: [132, 126, 112], trim: [88, 82, 70], hair: 'topknot', short: true, skin: [188, 144, 104] }],
  h_guan: [
    { robe: [152, 156, 150], trim: [92, 96, 90], hair: 'topknot' },
    { robe: [166, 164, 152], trim: [104, 98, 86], hair: 'topknot', whisk: true },
    { robe: [142, 150, 156], trim: [86, 92, 98], hair: 'topknot', beard: true },
  ],
  h_sg: [
    { robe: [46, 88, 104], trim: [214, 188, 116], hair: 'bun' },
    { robe: [52, 104, 100], trim: [224, 198, 124], hair: 'long', pin: true },
    { robe: [40, 78, 92], trim: [206, 176, 104], hair: 'bun', pin: true },
  ],
  h_xie: [
    { robe: [112, 62, 78], trim: [190, 166, 110], hair: 'bun' },
    { robe: [140, 56, 76], trim: [226, 192, 112], hair: 'long', pin: true },
    { robe: [104, 48, 66], trim: [206, 176, 110], hair: 'topknot', fan: true },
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

/** How someone of the story is drawn (n: their record): their own look, or the next in line's; a child is small. */
export function lookFor(n) {
  if (!n) return LOOKS.stranger;
  if (!n.heir) return LOOKS[n.id] || LOOKS.stranger;
  const kin = HEIR_LOOKS[n.id];
  return kin?.[kin.length === 1 ? 0 : (n.gen - 1) % 4] || LOOKS[n.of] || LOOKS.stranger;
}
const small = new Map();
/** …as old as they are: under fourteen, drawn as a child. */
export function lookOfAge(n, day) {
  const look = lookFor(n);
  if (!n?.heir || (day - n.born) / 360 >= 14) return look;
  if (!small.has(look)) small.set(look, { ...look, child: true });
  return small.get(look);
}

/** Townsfolk: farmer, woman, elder, child, cultivator, disciple. */
export const FOLK_LOOKS = [
  { robe: [140, 112, 76], trim: [90, 70, 50], hair: 'straw', short: true },
  { robe: [90, 110, 140], trim: [170, 80, 70], hair: 'long' },
  { robe: [110, 104, 96], trim: [70, 66, 60], hair: 'topknot', beard: true, cane: true },
  { robe: [170, 96, 70], trim: [90, 60, 40], hair: 'bun', child: true },
  { robe: [76, 96, 90], trim: [40, 50, 46], hair: 'bun', sword: true },
  { robe: [212, 222, 230], trim: [60, 100, 150], hair: 'bun', sword: true },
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
 * A person. opts: { t (seconds), moving, face (-1|1), sit, alpha, scale, hurt (0..1: (0.24) struck — thrown back
 * from the feet up, the sleeves flung out) }.
 */
export function drawPerson(ctx, x, y, look, opts = {}) {
  const { t = 0, moving = false, face = 1, sit = false, alpha = 1 } = opts;
  const k = (opts.scale || 1) * (look.child ? 0.7 : look.big ? 1.15 : 1);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(k, k);
  const ph = moving ? Math.sin(t * 11) : 0;
  const bob = moving ? Math.abs(Math.sin(t * 11)) * 1.2 : Math.sin(t * 1.6) * 0.25;
  groundShadow(ctx, 0, 0, sit ? 10 : 7.5, 2.6);
  if (sit) return seated(ctx, look, t), ctx.restore();
  if (look.fish) return merfolk(ctx, look, t, face, moving), ctx.restore();
  ctx.translate(0, -bob);
  const hurt = opts.hurt || 0;
  if (hurt) ctx.rotate(-face * 0.34 * hurt);
  // legs
  ctx.strokeStyle = rgba(INK, 0.9);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-2, -6);
  ctx.lineTo(-2 + ph * 2.6, 0);
  ctx.moveTo(2, -6);
  ctx.lineTo(2 - ph * 2.6, 0);
  ctx.stroke();
  // fox tail
  if (look.tail) {
    ctx.fillStyle = 'rgba(250,250,248,0.95)';
    ctx.beginPath();
    ctx.moveTo(-face * 3, -8);
    ctx.quadraticCurveTo(-face * 14, -6 + Math.sin(t * 2) * 2, -face * 12, -18);
    ctx.quadraticCurveTo(-face * 8, -10, -face * 3, -12);
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.5);
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
  // a hunter's bow slung on the back, taller than she is
  if (look.bow) {
    ctx.strokeStyle = 'rgba(92,60,38,1)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-face * 9, -3);
    ctx.quadraticCurveTo(-face * 13, -24, 0, -43);
    ctx.stroke();
    ctx.strokeStyle = rgba(INK, 0.5);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(-face * 9, -3);
    ctx.lineTo(0, -43);
    ctx.stroke();
  }
  // (3.0) a sword on the back with nothing over it: the steel itself
  if (look.bare) blade(ctx, -face * 7, -5, face * 6, -40);
  // sword on the back
  if (look.sword) {
    ctx.strokeStyle = rgba(INK, 0.9);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-face * 5, -10);
    ctx.lineTo(face * 4, -32);
    ctx.stroke();
  }
  // robe
  const hem = look.short ? -5 : -2;
  ctx.fillStyle = rgba(look.robe, 1);
  ctx.beginPath();
  ctx.moveTo(-4, -25);
  ctx.lineTo(4, -25);
  ctx.quadraticCurveTo(6.5, -14, 7.5 + ph * 0.8, hem);
  ctx.lineTo(-7.5 + ph * 0.8, hem);
  ctx.quadraticCurveTo(-6.5, -14, -4, -25);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.75);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // collar and sash
  ctx.strokeStyle = rgba(look.trim, 0.95);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-3, -25);
  ctx.lineTo(face * 1.5, -19);
  ctx.moveTo(-5.2, -15);
  ctx.lineTo(5.2, -15);
  ctx.stroke();
  // sleeves swing
  ctx.fillStyle = rgba(look.robe, 1);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 4.5, -23);
    ctx.rotate(s * 0.15 + (moving ? -s * ph * 0.35 : 0) - s * 1.25 * hurt);
    ctx.beginPath();
    // (one arm gone: that sleeve flat, tied in a knot at its end)
    if (look.empty && s === -face) ctx.ellipse(0, 3.6, 1.5, 4, 0, 0, Math.PI * 2);
    else ctx.ellipse(0, 6, 2.6, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.6);
    ctx.lineWidth = 0.6;
    ctx.stroke();
    if (look.empty && s === -face) {
      ctx.fillStyle = rgba(look.trim, 1);
      ctx.beginPath();
      ctx.arc(0, 7.6, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (look.cane) {
    ctx.strokeStyle = rgba([96, 64, 42], 1);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(face * 7, -16);
    ctx.lineTo(face * 8, 0);
    ctx.stroke();
  }
  // the glass of the lighthouse's lamp, which he is always wiping
  if (look.lamp) {
    const g = ctx.createRadialGradient(face * 8, -15, 0, face * 8, -15, 8);
    g.addColorStop(0, 'rgba(255,224,150,0.75)');
    g.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(face * 8, -15, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(250,240,206,0.95)';
    ctx.strokeStyle = rgba(INK, 0.7);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.ellipse(face * 8, -15, 2.4, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (look.fan) {
    ctx.fillStyle = 'rgba(240,236,224,0.95)';
    ctx.beginPath();
    ctx.moveTo(face * 6, -16);
    ctx.arc(face * 6, -16, 6, face > 0 ? -1.4 : Math.PI + 0.4, face > 0 ? -0.4 : Math.PI + 1.4);
    ctx.closePath();
    ctx.fill();
  }
  if (look.whisk) {
    ctx.strokeStyle = 'rgba(245,245,240,0.95)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      ctx.moveTo(face * 7, -18);
      ctx.lineTo(face * (9 + i * 0.8), -8 + i * 0.6);
    }
    ctx.stroke();
  }
  head(ctx, look, face, t);
  ctx.restore();
}

function head(ctx, look, face, t, y0 = -29) {
  ctx.fillStyle = rgba(look.skin || SKIN, 1);
  ctx.beginPath();
  ctx.arc(face * 0.5, y0, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.55);
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.fillStyle = look.hairCol ? rgba(look.hairCol, 1) : rgba(INK, 0.95);
  switch (look.hair) {
    case 'straw':
      ctx.fillStyle = 'rgba(182,154,100,1)';
      ctx.beginPath();
      ctx.moveTo(-7, y0 - 1);
      ctx.lineTo(face * 0.5, y0 - 7);
      ctx.lineTo(7, y0 - 1);
      ctx.closePath();
      ctx.fill();
      break;
    case 'cap':
      ctx.beginPath();
      ctx.arc(face * 0.5, y0 - 1.5, 3.9, Math.PI, 0);
      ctx.fill();
      break;
    case 'topknot':
      ctx.beginPath();
      ctx.arc(face * 0.5, y0 - 1.2, 3.8, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = 'rgba(220,220,214,1)';
      ctx.beginPath();
      ctx.arc(face * 0.3, y0 - 5.6, 1.9, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'bald':
      // a shaven head: just a hint of the scalp's shine
      ctx.fillStyle = 'rgba(250,240,224,0.8)';
      ctx.beginPath();
      ctx.arc(face * 1.2, y0 - 2, 1.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'long':
      ctx.beginPath();
      ctx.arc(face * 0.5, y0 - 1, 4, Math.PI * 0.95, Math.PI * 0.05);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-face * 3.5, y0);
      ctx.quadraticCurveTo(-face * 5, y0 + 8, -face * 3.5 + Math.sin(t * 1.5) * 0.6, y0 + 13);
      ctx.lineTo(-face * 1, y0 + 4);
      ctx.fill();
      if (look.pin) {
        ctx.fillStyle = 'rgba(200,160,80,1)';
        ctx.fillRect(face * 2, y0 - 5, 3, 1);
      }
      break;
    case 'wrap':
      // a cloth wound high round the head (南嶺): indigo, or the color it is given; silver at its front
      ctx.fillStyle = look.wrapCol ? rgba(look.wrapCol, 1) : 'rgba(40,46,74,1)';
      ctx.beginPath();
      ctx.ellipse(face * 0.5, y0 - 2.8, 4.7, 3.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.5);
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(face * 0.5 - 4.5, y0 - 2.2);
      ctx.quadraticCurveTo(face * 0.5, y0 - 4.6, face * 0.5 + 4.5, y0 - 2.2);
      ctx.stroke();
      if (look.silver) {
        ctx.fillStyle = 'rgba(226,228,232,1)';
        for (const dx of [-2, 0, 2]) {
          ctx.beginPath();
          ctx.arc(face * (0.5 + dx), y0 - 4.6, 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(226,228,232,0.95)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(face * 0.5, y0 + 2.6, 3.2, 0.3, Math.PI - 0.3);
        ctx.stroke();
      }
      break;
    case 'turban': {
      // a long cloth wound round and round the head (西漠), its end hanging down behind: sand-white, or the color it is given
      ctx.fillStyle = look.wrapCol ? rgba(look.wrapCol, 1) : 'rgba(226,218,196,1)';
      ctx.beginPath();
      ctx.ellipse(face * 0.3, y0 - 3.3, 5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-face * 3.4, y0 - 2);
      ctx.quadraticCurveTo(-face * 6, y0 + 3, -face * 5 + Math.sin(t * 2) * 0.5, y0 + 8);
      ctx.lineTo(-face * 2.8, y0 + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.5);
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(face * 0.3 - 4.6, y0 - 1.6);
      ctx.quadraticCurveTo(face * 0.3, y0 - 4.2, face * 0.3 + 4.6, y0 - 3.4);
      ctx.moveTo(face * 0.3 - 4, y0 - 3.8);
      ctx.quadraticCurveTo(face * 0.3, y0 - 6, face * 0.3 + 3.8, y0 - 5.2);
      ctx.stroke();
      break;
    }
    default:
      ctx.beginPath();
      ctx.arc(face * 0.5, y0 - 1.2, 3.8, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(face * 0.2, y0 - 5.4, 1.9, 0, Math.PI * 2);
      ctx.fill();
  }
  if (look.veil) {
    // the face wrapped up to the eyes against the sand: only a slit between turban and veil, and the eyes in it
    ctx.fillStyle = look.wrapCol ? rgba(look.wrapCol, 1) : 'rgba(226,218,196,1)';
    ctx.beginPath();
    ctx.moveTo(face * 0.5 - 3.9, y0 + 0.8);
    ctx.lineTo(face * 0.5 + 3.9, y0 + 0.8);
    ctx.quadraticCurveTo(face * 0.5 + 3.6, y0 + 4.6, face * 0.5, y0 + 4.5);
    ctx.quadraticCurveTo(face * 0.5 - 3.6, y0 + 4.6, face * 0.5 - 3.9, y0 + 0.8);
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.4);
    ctx.lineWidth = 0.5;
    ctx.stroke();
    ctx.fillStyle = rgba(INK, 0.95);
    ctx.fillRect(face * 1.3 - 0.35, y0 - 0.15, 0.7, 0.7);
    ctx.fillRect(face * 3 - 0.35, y0 - 0.15, 0.7, 0.7);
  }
  if (look.beard) {
    ctx.fillStyle = look.hair === 'topknot' || look.white ? 'rgba(236,236,230,1)' : 'rgba(60,54,48,0.95)';
    ctx.beginPath();
    ctx.moveTo(face * 0.5 - 2, y0 + 2);
    ctx.quadraticCurveTo(face * 1, y0 + 9, face * 0.5 + 2, y0 + 2);
    ctx.fill();
  }
  if (look.tail) {
    ctx.fillStyle = 'rgba(200,40,40,1)';
    ctx.beginPath();
    ctx.arc(face * 2, y0 - 0.5, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function seated(ctx, look, t) {
  // cross-legged, hands folded, breath rising and falling
  const breath = Math.sin(t * 1.3) * 0.5;
  ctx.fillStyle = rgba(look.robe, 1);
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.quadraticCurveTo(0, -3, 11, 0);
  ctx.lineTo(5, -16 - breath);
  ctx.lineTo(-5, -16 - breath);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.75);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.strokeStyle = rgba(look.trim, 0.95);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-4, -16);
  ctx.lineTo(0, -10);
  ctx.stroke();
  // (the sword that has no scabbard, laid across his knees)
  if (look.bare) blade(ctx, -19, -5.5 - breath * 0.4, 21, -8 - breath * 0.4);
  head(ctx, look, 1, t, -20 - breath);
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

/** (3.0) 鮫人: sitting up on the rock, scales down her back, the tail curled round before her, its fin stirring. */
function merfolk(ctx, look, t, face, moving) {
  const wag = Math.sin(t * (moving ? 6 : 1.7)) * 2.2;
  ctx.lineJoin = 'round';
  // the tail: thick at the hip, round to the front, tapering to the fin
  const pts = [[-3 * face, -9], [7 * face, -7.5], [14 * face, -3.4], [20 * face, -4.4 + wag * 0.5]];
  for (const [extra, col] of [[1.5, rgba(INK, 0.75)], [0, rgba(look.robe, 1)]]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) {
      const q = i / 22;
      const m = 1 - q;
      const x = m * m * m * pts[0][0] + 3 * m * m * q * pts[1][0] + 3 * m * q * q * pts[2][0] + q * q * q * pts[3][0];
      const y = m * m * m * pts[0][1] + 3 * m * m * q * pts[1][1] + 3 * m * q * q * pts[2][1] + q * q * q * pts[3][1];
      ctx.moveTo(x + 6, y);
      ctx.arc(x, y, 5.6 * (1 - q) + 1.3 + extra * 0.5, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  // the fin
  ctx.save();
  ctx.translate(20 * face, -4.4 + wag * 0.5);
  ctx.rotate(face * (-0.35 + wag * 0.08));
  ctx.fillStyle = rgba(look.trim, 0.9);
  ctx.strokeStyle = rgba(INK, 0.6);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(face * 6, -7, face * 10, -7);
  ctx.quadraticCurveTo(face * 7, -1, face * 10, 4);
  ctx.quadraticCurveTo(face * 5, 3.4, 0, 0);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // the scales' shine along it
  ctx.strokeStyle = rgba(look.trim, 0.85);
  ctx.lineWidth = 0.7;
  for (const [x, y] of [[0, -11], [4, -10], [8, -8.4], [2, -7.4], [6.4, -5.8], [11, -6]]) {
    ctx.beginPath();
    ctx.arc(x * face, y, 1.5, face > 0 ? -0.6 : Math.PI - 0.9, face > 0 ? 0.9 : Math.PI + 0.6);
    ctx.stroke();
  }
  // above the hip, as anyone: a shift the colour of deep water, the arms
  ctx.fillStyle = rgba(look.robe, 1);
  ctx.beginPath();
  ctx.moveTo(-3.6, -25);
  ctx.lineTo(3.6, -25);
  ctx.quadraticCurveTo(4.6, -17, 5.2, -9);
  ctx.lineTo(-6.2, -9);
  ctx.quadraticCurveTo(-5, -17, -3.6, -25);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.7);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.strokeStyle = rgba(look.trim, 0.95);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-3, -25);
  ctx.lineTo(face * 1.4, -20);
  ctx.stroke();
  ctx.strokeStyle = rgba(look.skin, 1);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-face * 4, -23);
  ctx.lineTo(-face * 8, -8);
  ctx.moveTo(face * 4, -23);
  ctx.lineTo(face * 6.5, -14);
  ctx.stroke();
  head(ctx, look, face, t);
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

const BANDIT = { robe: [36, 34, 32], trim: [110, 30, 26], hair: 'bun', sword: true, short: true };

export function drawBandit(ctx, x, y, opts = {}) {
  drawPerson(ctx, x, y, BANDIT, opts);
  // the mask
  ctx.save();
  ctx.globalAlpha *= opts.alpha ?? 1;
  ctx.fillStyle = 'rgba(30,28,26,1)';
  ctx.fillRect(x - 3.5 + (opts.face || 1) * 0.5, y - 29, 7, 3);
  ctx.restore();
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
