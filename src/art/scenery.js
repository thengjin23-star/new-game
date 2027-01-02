// The people, creatures and things that make up a scene out in the world,
// and the wildlife of the regions: drawn with the same brushes as the rest,
// foot at (0, 0), in world units. Shared by the flat map and the 3D world.

import { INK, rgba } from './ink.js';
import { drawPerson, drawMob, groundShadow, FOLK_LOOKS, LOOKS, FIGURE } from './figures.js';
import { paintKneeling, paintLying } from './person.js';
import { armOf, guardPose, raisedPose, swingPose, paintArm } from './arms.js';
import { laoYuan } from './laoyuan.js';
import { skyMoth, mothMother, starHusk, stoneMan, stoneHeap, thunderBeast, sparks } from './skybeasts.js';

const SKIN = [230, 210, 182];
const WOOD = [96, 64, 42];

/** (3.1) 大衍's last emperor, the morning he came down the stair. */
const EMPEROR = { robe: [228, 184, 74], trim: [150, 92, 36], coat: [210, 162, 56], hair: 'bun', jade: true, sleeve: 'wide', stance: 'behind' };
const CROWN = [226, 188, 98];
const FADED = { robe: [232, 210, 146], trim: [160, 122, 74], coat: [220, 196, 132] };
const PLAINLY = { coat: undefined, jade: false, sleeve: undefined };
/** (a look, and the same with white hair) */
const aged = (key, L) => ({ [key]: L, [`${key}_old`]: { ...L, hairCol: [214, 214, 210] } });

/** How the people of the scenes look. */
/** One of the two boys, and as he is when he has had three years at the forge: an apron over a plain jacket, and no ring. */
function twoOf(key, look) {
  return { [key]: look, [`${key}_smith`]: { ...look, robe: [112, 100, 88], trim: [74, 62, 54], apron: [92, 70, 56], short: true, ring: false } };
}

export const SCENE_LOOKS = {
  // (2.3) the other you, at night at 墨 9: you, as you are drawn, in ink
  ink_you: { robe: [24, 22, 30], trim: [54, 50, 62], inner: [70, 66, 78], hair: 'bun', skin: [74, 70, 80] },
  merchant: { robe: [132, 100, 64], trim: [74, 54, 38], hair: 'cap', capCol: [86, 60, 40], beard: 'short', strap: [96, 66, 44] },
  porter: { robe: [140, 126, 104], trim: [84, 72, 58], hair: 'bun', short: true, pack: [156, 122, 82], sandals: true },
  elder: { robe: [128, 118, 104], trim: [72, 68, 62], hair: 'topknot', beard: true, cane: true, hem: false },
  villager: { robe: [138, 114, 80], trim: [84, 66, 48], hair: 'straw', short: true, sandals: true },
  villager_f: { robe: [116, 130, 148], trim: [168, 86, 72], skirt: [142, 150, 164], hair: 'long', knot: true, fem: true, basket: true },
  child: FOLK_LOOKS[3],
  sanxiu: FOLK_LOOKS[4],
  foe: { robe: [58, 52, 50], trim: [132, 42, 34], hair: 'bun', sword: true, brow: 'fierce' },
  fisher: { robe: [106, 116, 112], trim: [62, 68, 64], hair: 'straw', short: true, beard: true, sandals: true },
  farmer: FOLK_LOOKS[0],
  performer: { robe: [190, 66, 50], trim: [234, 194, 94], hair: 'bun', ribbon: [234, 194, 94], short: true },
  thief: { robe: [68, 64, 60], trim: [42, 40, 38], hair: 'bun', short: true, mask: [44, 42, 46] },
  // (3.1) 老韓 of 百煉坊, at his fire
  smith: { robe: [126, 96, 72], trim: [74, 54, 42], hair: 'wrap', wrapCol: [106, 82, 62], apron: [92, 70, 56], short: true, big: true, beard: 'short' },
  bellows_boy: { robe: [126, 104, 84], trim: [78, 60, 48], hair: 'wrap', wrapCol: [124, 98, 74], apron: [92, 70, 56], short: true, child: true },
  vendor: { robe: [154, 130, 92], trim: [94, 72, 52], hair: 'cap', capCol: [96, 84, 70], apron: [222, 208, 178], short: true },
  guard: { robe: [66, 80, 98], trim: [196, 166, 94], hair: 'cap', capCol: [58, 60, 70], sword: true, armor: [122, 130, 142] },
  disciple: FOLK_LOOKS[5],
  monk: { robe: [204, 160, 78], trim: [156, 74, 42], hair: 'bald', drape: [166, 62, 44], beads: true, stance: 'front' },
  watchman: { robe: [92, 88, 82], trim: [62, 58, 52], hair: 'cap', short: true },
  drunk: { robe: [152, 118, 84], trim: [104, 72, 52], hair: 'bun', hem: false },
  wounded: { robe: [100, 118, 110], trim: [150, 42, 36], hair: 'bun', sword: true, hem: false },
  // (2.1) a 天驕 the 命簿 wrote: white, gold at the hem, a sword on the back
  tianjiao: { robe: [240, 236, 226], trim: [204, 168, 84], coat: [222, 216, 202], hair: 'long', crown: [226, 188, 98], sword: true, scabbard: [206, 170, 92], jade: true, stance: 'behind' },
  // (3.1) the 禁軍 who stand along the 御階; one of the court, his hat under his arm
  imperial_guard: { robe: [58, 54, 58], trim: [176, 48, 42], hair: 'cap', capCol: [44, 42, 48], armor: [74, 72, 82], sash: [168, 46, 40], sword: true },
  courtier: { robe: [142, 52, 50], trim: [70, 34, 40], hair: 'topknot', jade: true, sleeve: 'wide', stance: 'front' },
  // the play before the gate (world/people.js ON_STAGE): the one who reads it out, those who carry the chair, and the two of
  // them, a hundred years on (world/copies.js PLAYERS): the same faces in other clothes; and the time after that, when it
  // does not trouble to change the names either, the very same. (…_smith: three years at a forge instead)
  steward: { robe: [92, 98, 118], trim: [196, 166, 100], hair: 'cap', capCol: [52, 54, 68], jadeCap: true, beard: 'short', stance: 'front', sleeve: 'mid' },
  bearer: { robe: [86, 92, 88], trim: [152, 58, 46], sash: [168, 62, 48], hair: 'wrap', wrapCol: [74, 78, 76], short: true, sandals: true, big: true },
  ...twoOf('lu_ran', { ...LOOKS.lin_chen, robe: [58, 74, 58], trim: [40, 38, 34], ribbon: [150, 66, 48], ring: false }),
  ...twoOf('lin_again', LOOKS.lin_chen),
  gu_wan: { ...LOOKS.shen_qingge, robe: [188, 202, 224], trim: [70, 84, 132], skirt: [142, 160, 198], shawl: [228, 236, 246] },
  shen_again: LOOKS.shen_qingge,
  // the last emperor of 大衍 (world/dayan.js lastLook): in his hall; coming down the stair; and wherever he got to
  huangdi: { ...EMPEROR, crown: CROWN },
  last_emperor: EMPEROR,
  ...aged('last_crowned', { ...EMPEROR, ...FADED, crown: CROWN }),
  ...aged('last_seer', { ...EMPEROR, ...FADED }),
  ...aged('last_farmer', { ...EMPEROR, ...PLAINLY, robe: [146, 126, 92], trim: [90, 74, 52], short: true, sandals: true, stance: 'side' }),
  ...aged('last_mender', { ...EMPEROR, ...PLAINLY, robe: [200, 176, 116], trim: [126, 102, 64] }),
  // (2.2) 海市之主: deep blue, a square cap, the trim of old gold (and the ones like him under every lantern)
  haishi: { robe: [36, 56, 90], trim: [216, 182, 100], coat: [26, 38, 66], hair: 'cap', capCol: [24, 32, 54], jadeCap: true, beard: true, stance: 'front', sleeve: 'wide', abacus: true },
};

export function lookOf(key) {
  if (typeof key === 'number') return FOLK_LOOKS[key % FOLK_LOOKS.length];
  return SCENE_LOOKS[key] || LOOKS[key] || FOLK_LOOKS[0];
}

// ── the great beasts (and worse) you fight ──

/** A wolf of any size and coat: grey for the common, near-black for a demon, silver for a king. */
function wolfShape(ctx, t, moving, { body, dark, eye, mane = false, scar = false }) {
  const ph = moving ? Math.sin(t * 14) : 0;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-6, -7);
  ctx.lineTo(-7 + ph * 3, 0);
  ctx.moveTo(6, -7);
  ctx.lineTo(7 - ph * 3, 0);
  ctx.stroke();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, -10, 10, 5, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.75);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  if (mane) {
    // a ruff of long hair over the shoulders
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(2, -15.5);
    for (let k = 0; k <= 6; k++) ctx.lineTo(2 + k * 1.4, -15.5 - (k % 2 ? 2.6 : 0.4));
    ctx.lineTo(10, -9);
    ctx.lineTo(3, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = body;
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
  ctx.fillStyle = eye;
  ctx.fillRect(11, -12, 1.6, 1.1);
  if (scar) {
    ctx.strokeStyle = 'rgba(150,40,34,0.9)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(10.5, -14);
    ctx.lineTo(12.5, -10.5);
    ctx.stroke();
  }
  ctx.strokeStyle = body;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-9, -11);
  ctx.quadraticCurveTo(-14, -12, -16, -8 + (moving ? Math.sin(t * 7) : 0));
  ctx.stroke();
}

function python(ctx, t) {
  // coiled on the ground, the head reared up and swaying
  const sway = Math.sin(t * 1.6) * 2;
  ctx.lineCap = 'round';
  const coil = () => {
    ctx.beginPath();
    ctx.moveTo(-26, -2);
    ctx.bezierCurveTo(-30, -14, -6, -16, -8, -4);
    ctx.bezierCurveTo(-10, 6, 16, 4, 14, -8);
    ctx.bezierCurveTo(12, -20, 4 + sway, -26, 10 + sway, -34);
  };
  ctx.strokeStyle = 'rgba(28,40,32,1)';
  ctx.lineWidth = 8.5;
  coil();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(58,84,62,1)';
  ctx.lineWidth = 6.5;
  coil();
  ctx.stroke();
  // the pale belly and a row of scales along the back
  ctx.strokeStyle = 'rgba(176,180,140,0.7)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([2, 2.5]);
  coil();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(40,58,44,1)';
  ctx.beginPath();
  ctx.ellipse(12 + sway, -36, 6, 3.6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.7);
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.fillStyle = 'rgba(230,200,60,1)';
  ctx.fillRect(14 + sway, -38, 1.6, 1.2);
  ctx.strokeStyle = 'rgba(190,40,40,0.9)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(17.5 + sway, -35);
  ctx.lineTo(21 + sway, -34 + Math.sin(t * 9));
  ctx.stroke();
}

function bear(ctx, t, moving) {
  const ph = moving ? Math.sin(t * 9) * 1.5 : 0;
  ctx.strokeStyle = 'rgba(30,26,22,1)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const x of [-12, -5, 6, 13]) {
    ctx.moveTo(x, -10);
    ctx.lineTo(x + ph * (x > 0 ? 1 : -1), -1);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(52,44,38,1)';
  ctx.beginPath();
  ctx.ellipse(0, -15, 19, 10, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // the iron-grey ridge down its back
  ctx.strokeStyle = 'rgba(120,124,128,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -22);
  ctx.quadraticCurveTo(0, -27, 12, -22);
  ctx.stroke();
  ctx.fillStyle = 'rgba(46,40,34,1)';
  ctx.beginPath();
  ctx.arc(19, -18, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  for (const dx of [15, 21]) {
    ctx.beginPath();
    ctx.arc(dx, -24, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(120,100,80,1)';
  ctx.beginPath();
  ctx.ellipse(24, -16.5, 3, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,16,14,1)';
  ctx.fillRect(20.5, -20, 1.3, 1.3);
}

/** 山魈: an imp of the mountain — a hunched ape, long arms to the ground, a red face ridged with blue, a stone in hand. */
function shanxiao(ctx, t, moving) {
  const ph = moving ? Math.sin(t * 10) * 2 : 0;
  const bob = moving ? Math.abs(Math.sin(t * 10)) * 1.2 : Math.sin(t * 2) * 0.4;
  ctx.lineCap = 'round';
  // short bowed legs
  ctx.strokeStyle = 'rgba(62,54,46,1)';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-4, -12);
  ctx.lineTo(-6 - ph * 0.6, -1);
  ctx.moveTo(4, -12);
  ctx.lineTo(6 + ph * 0.6, -1);
  ctx.stroke();
  // the body, hunched forward; shaggy shoulders
  ctx.fillStyle = 'rgba(98,86,72,1)';
  ctx.beginPath();
  ctx.ellipse(1, -18 - bob, 9, 11, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.fillStyle = 'rgba(80,70,58,1)';
  ctx.beginPath();
  ctx.ellipse(4, -25 - bob, 8, 5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // the long arms, knuckles near the ground — the near one holding a stone
  ctx.strokeStyle = 'rgba(70,60,50,1)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-2, -24 - bob);
  ctx.quadraticCurveTo(-8, -14, -6 + ph, -3);
  ctx.moveTo(8, -24 - bob);
  ctx.quadraticCurveTo(14, -14, 12 - ph, -4);
  ctx.stroke();
  ctx.fillStyle = 'rgba(128,120,108,1)';
  ctx.beginPath();
  ctx.arc(13 - ph, -4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.7);
  ctx.lineWidth = 0.6;
  ctx.stroke();
  // the head thrust forward: a red face, blue ridges beside the nose, a yellow eye
  ctx.fillStyle = 'rgba(80,70,58,1)';
  ctx.beginPath();
  ctx.arc(10, -29 - bob, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.fillStyle = 'rgba(190,52,40,1)';
  ctx.beginPath();
  ctx.ellipse(13, -28 - bob, 3.4, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(70,110,170,1)';
  ctx.fillRect(14.6, -30 - bob, 1.2, 4);
  ctx.fillStyle = 'rgba(250,220,90,1)';
  ctx.fillRect(12, -31 - bob, 1.4, 1.2);
}

/** 木魅: a dead tree that is not dead — a twisted trunk, branches for arms, roots for feet, two green lights for eyes. */
function mumei(ctx, t, moving) {
  const sway = Math.sin(t * 1.3) * 2;
  ctx.lineCap = 'round';
  // roots spread on the ground (crawling, when it moves)
  ctx.strokeStyle = 'rgba(52,40,30,1)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (const [dx, dy] of [[-10, 1], [-5, 2], [6, 2], [11, 0]]) {
    ctx.moveTo(dx * 0.3, -6);
    ctx.quadraticCurveTo(dx * 0.7, -2, dx + (moving ? Math.sin(t * 8 + dx) * 1.5 : 0), dy);
  }
  ctx.stroke();
  // the trunk, twisted
  ctx.fillStyle = 'rgba(70,56,42,1)';
  ctx.beginPath();
  ctx.moveTo(-5, -4);
  ctx.bezierCurveTo(-8, -16, -2 + sway * 0.3, -24, -5 + sway * 0.5, -36);
  ctx.lineTo(4 + sway * 0.5, -36);
  ctx.bezierCurveTo(6 + sway * 0.3, -24, 9, -16, 5, -4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(40,30,22,0.8)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-1, -8);
  ctx.quadraticCurveTo(-3, -18, 0, -28);
  ctx.moveTo(3, -10);
  ctx.quadraticCurveTo(4, -18, 2, -24);
  ctx.stroke();
  // branches for arms, reaching out
  ctx.strokeStyle = 'rgba(60,46,34,1)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-3 + sway * 0.4, -28);
  ctx.quadraticCurveTo(-12, -34 + sway, -16, -26 + sway);
  ctx.moveTo(-14, -30 + sway);
  ctx.lineTo(-19, -34 + sway);
  ctx.moveTo(3 + sway * 0.4, -30);
  ctx.quadraticCurveTo(12, -38 - sway, 18, -30 - sway);
  ctx.moveTo(15, -35 - sway);
  ctx.lineTo(20, -40 - sway);
  ctx.stroke();
  ctx.fillStyle = 'rgba(96,120,60,0.9)';
  for (const [lx, ly] of [[-19, -35], [20, -41], [-6, -38], [6, -39]]) {
    ctx.beginPath();
    ctx.ellipse(lx + sway * 0.5, ly + sway * 0.3, 2.2, 1.2, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // a hollow for a mouth, two green lights for eyes
  ctx.fillStyle = 'rgba(24,18,12,1)';
  ctx.beginPath();
  ctx.ellipse(1 + sway * 0.4, -26, 3.2, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(150,240,120,${0.75 + 0.25 * Math.sin(t * 3)})`;
  ctx.fillRect(-2 + sway * 0.4, -31, 1.8, 1.6);
  ctx.fillRect(2.6 + sway * 0.4, -31, 1.8, 1.6);
}

/** 玄龜: the old black tortoise of the lake — a shell like a millstone, a long neck, the lake running off its back. */
function xuanTurtle(ctx, t, moving) {
  const ph = moving ? Math.sin(t * 5) * 1.6 : 0;
  const neck = Math.sin(t * 1.4) * 1.5;
  ctx.lineCap = 'round';
  // stumps of legs
  ctx.fillStyle = 'rgba(46,54,50,1)';
  for (const [x, sg] of [[-16, 1], [-6, -1], [8, 1], [17, -1]]) {
    ctx.beginPath();
    ctx.ellipse(x + ph * sg, -3, 4, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // the shell: a dark dome, its plates
  ctx.fillStyle = 'rgba(34,42,40,1)';
  ctx.beginPath();
  ctx.ellipse(0, -11, 24, 13, 0, Math.PI, 0);
  ctx.lineTo(24, -7);
  ctx.quadraticCurveTo(0, -1, -24, -7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.9);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90,110,104,0.8)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (const x of [-12, 0, 12]) {
    ctx.moveTo(x - 5, -10);
    ctx.lineTo(x - 2, -18);
    ctx.lineTo(x + 2, -18);
    ctx.lineTo(x + 5, -10);
  }
  ctx.moveTo(-20, -10);
  ctx.lineTo(20, -10);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(70,84,78,1)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-24, -7);
  ctx.quadraticCurveTo(0, -1, 24, -7);
  ctx.stroke();
  // the neck and the head, out in front
  ctx.strokeStyle = 'rgba(52,62,56,1)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(20, -9);
  ctx.quadraticCurveTo(28, -14 + neck, 31, -19 + neck);
  ctx.stroke();
  ctx.fillStyle = 'rgba(56,66,60,1)';
  ctx.beginPath();
  ctx.ellipse(33, -20 + neck, 5, 3.6, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = 'rgba(220,200,90,1)';
  ctx.fillRect(34, -22 + neck, 1.5, 1.3);
  // the lake still running off its back
  ctx.strokeStyle = 'rgba(150,200,230,0.6)';
  ctx.lineWidth = 0.8;
  for (let n = 0; n < 4; n++) {
    const q = (t * 0.8 + n / 4) % 1;
    const x = -18 + n * 11;
    ctx.beginPath();
    ctx.moveTo(x, -9 + q * 4);
    ctx.lineTo(x, -7 + q * 4);
    ctx.stroke();
  }
}

/** 赤炎妖虎: a great red tiger, black-striped, flame running along its back and at the tip of its tail. */
function fireTiger(ctx, t, moving) {
  const ph = moving ? Math.sin(t * 10) * 2 : 0;
  const coat = 'rgba(196,82,36,1)';
  const dark = 'rgba(120,40,20,1)';
  // legs
  ctx.lineCap = 'round';
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  for (const x of [-14, -7, 8, 15]) {
    ctx.moveTo(x, -10);
    ctx.lineTo(x + ph * (x > 0 ? 1 : -1), -0.5);
  }
  ctx.stroke();
  // the tail, ending in a flame
  const sw = Math.sin(t * 3) * 3;
  ctx.strokeStyle = coat;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-18, -16);
  ctx.quadraticCurveTo(-28, -18 + sw * 0.4, -30, -27 + sw);
  ctx.stroke();
  flameTongue(ctx, -30, -27 + sw, 5.5, t, 0);
  // the body, a pale belly beneath
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(0, -15, 21, 9, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(236,214,180,0.9)';
  ctx.beginPath();
  ctx.ellipse(1, -9.5, 15, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // stripes
  ctx.strokeStyle = 'rgba(30,22,18,0.92)';
  ctx.lineWidth = 1.6;
  for (const x of [-13, -7, -1, 5, 11]) {
    ctx.beginPath();
    ctx.moveTo(x + 1, -23);
    ctx.quadraticCurveTo(x - 2, -18, x + 0.5, -13);
    ctx.stroke();
  }
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(0, -15, 21, 9, -0.04, 0, Math.PI * 2);
  ctx.stroke();
  // flame along its back
  for (let k = 0; k < 5; k++) flameTongue(ctx, -12 + k * 5.5, -23.5, 3.2 + (k % 2) * 1.2, t, k);
  // the head: ears, a white muzzle, gold eyes, 王 on its brow
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(18, -25);
  ctx.lineTo(19.5, -30);
  ctx.lineTo(22, -26);
  ctx.moveTo(24, -26);
  ctx.lineTo(26.5, -30.5);
  ctx.lineTo(27.5, -25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(23, -20, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.fillStyle = 'rgba(244,232,212,1)';
  ctx.beginPath();
  ctx.ellipse(27.5, -16.5, 4, 3, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(250,200,60,1)';
  ctx.beginPath();
  ctx.arc(26, -21.5, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,16,14,1)';
  ctx.fillRect(26, -22, 0.7, 1.1);
  ctx.strokeStyle = 'rgba(30,22,18,0.9)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (const y of [-26.2, -24.6, -23]) {
    ctx.moveTo(21.4, y);
    ctx.lineTo(24.4, y);
  }
  ctx.moveTo(22.9, -26.2);
  ctx.lineTo(22.9, -23);
  ctx.stroke();
  ctx.fillStyle = 'rgba(30,22,18,1)';
  ctx.beginPath();
  ctx.arc(30.6, -17.4, 1, 0, Math.PI * 2);
  ctx.fill();
}

/** A tongue of flame at (x, y), flickering. */
function flameTongue(ctx, x, y, r, t, k) {
  const f = 1 + Math.sin(t * 13 + k * 1.7) * 0.18;
  const h = r * 2.2 * f;
  const g = ctx.createRadialGradient(x, y - h * 0.25, 0, x, y - h * 0.3, h);
  g.addColorStop(0, 'rgba(255,240,170,0.95)');
  g.addColorStop(0.45, 'rgba(250,150,50,0.85)');
  g.addColorStop(1, 'rgba(220,60,20,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.8, y);
  ctx.quadraticCurveTo(x - r * 0.6, y - h * 0.6, x + Math.sin(t * 9 + k) * r * 0.4, y - h);
  ctx.quadraticCurveTo(x + r * 0.7, y - h * 0.5, x + r * 0.8, y);
  ctx.closePath();
  ctx.fill();
}

function skeleton(ctx, t, moving) {
  const bone = 'rgba(226,220,204,1)';
  const ph = moving ? Math.sin(t * 8) * 2 : 0;
  ctx.lineCap = 'round';
  const limb = (pts, w) => {
    ctx.strokeStyle = rgba(INK, 0.75);
    ctx.lineWidth = w + 1.2;
    ctx.beginPath();
    pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.strokeStyle = bone;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  limb([[-4, -30], [-6 + ph, -16], [-7 + ph, 0]], 2.2);
  limb([[4, -30], [6 - ph, -16], [7 - ph, 0]], 2.2);
  limb([[0, -30], [0, -50]], 2.4);
  // ribs
  for (let k = 0; k < 4; k++) {
    const y = -48 + k * 4;
    limb([[-6 + k * 0.6, y + 2], [0, y], [6 - k * 0.6, y + 2]], 1.1);
  }
  // a rag of a red war-robe, still hanging on
  ctx.fillStyle = 'rgba(130,36,30,0.85)';
  ctx.beginPath();
  ctx.moveTo(-7, -31);
  ctx.lineTo(7, -31);
  ctx.lineTo(9, -18);
  ctx.lineTo(3, -21);
  ctx.lineTo(-2, -16);
  ctx.lineTo(-8, -20);
  ctx.closePath();
  ctx.fill();
  limb([[-6, -49], [-12, -38], [-14, -28]], 1.8);
  limb([[6, -49], [12, -40], [15, -33]], 1.8);
  // the skull, and the light in its eyes
  ctx.fillStyle = bone;
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.ellipse(0, -56, 5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,230,170,0.9)';
  ctx.fillRect(-2.6, -57.5, 1.6, 1.6);
  ctx.fillRect(1, -57.5, 1.6, 1.6);
  // the broken halberd
  ctx.strokeStyle = 'rgba(70,52,36,1)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(15, -33);
  ctx.lineTo(20, -70);
  ctx.stroke();
  ctx.fillStyle = 'rgba(150,154,158,1)';
  ctx.beginPath();
  ctx.moveTo(19.5, -66);
  ctx.lineTo(28, -70);
  ctx.lineTo(26, -60);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.7);
  ctx.lineWidth = 0.6;
  ctx.stroke();
}

// ── 0.21 南嶺 ──

/** 瘴林毒蛛: a spider the size of a dog — a black-brown body with a red mark on it, eight jointed legs, a cluster of red eyes. */
function spider(ctx, t, moving) {
  const ph = moving ? Math.sin(t * 16) : 0;
  const bob = moving ? Math.abs(Math.sin(t * 16)) * 0.8 : Math.sin(t * 2) * 0.3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // four legs a side, each bent up at the knee and down to the ground (the far side's darker, behind)
  const legs = (far) => {
    ctx.strokeStyle = far ? 'rgba(44,36,30,0.85)' : 'rgba(28,22,20,1)';
    ctx.lineWidth = far ? 1.3 : 1.7;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const dx = [-13, -6, 6, 12][i] + (far ? 2 : 0);
      const sw = ph * (i % 2 ? 2 : -2) * (far ? -1 : 1);
      const bx = i * 1.6 - 1.4;
      const by = -8 - bob;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + dx * 0.55 + sw * 0.4, by - (i === 0 || i === 3 ? 7 : 9));
      ctx.lineTo(bx + dx + sw, 0);
    }
    ctx.stroke();
  };
  legs(true);
  // the abdomen, round and dark, an hourglass of red on it
  ctx.fillStyle = 'rgba(46,36,30,1)';
  ctx.beginPath();
  ctx.ellipse(-7, -10 - bob, 8.5, 6.5, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = 'rgba(196,52,32,0.95)';
  ctx.beginPath();
  ctx.moveTo(-10, -14.5 - bob);
  ctx.lineTo(-5, -14.5 - bob);
  ctx.lineTo(-7.5, -11.5 - bob);
  ctx.closePath();
  ctx.moveTo(-7.5, -11.5 - bob);
  ctx.lineTo(-10, -8.5 - bob);
  ctx.lineTo(-5, -8.5 - bob);
  ctx.closePath();
  ctx.fill();
  // the head
  ctx.fillStyle = 'rgba(60,48,38,1)';
  ctx.beginPath();
  ctx.ellipse(3.5, -8.5 - bob, 5.2, 4, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.stroke();
  legs(false);
  // a fang, and the eyes
  ctx.strokeStyle = 'rgba(30,24,20,1)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(7.5, -7 - bob);
  ctx.quadraticCurveTo(10, -5.5 - bob, 8.6, -3.6 - bob);
  ctx.stroke();
  ctx.fillStyle = 'rgba(232,52,40,1)';
  for (const [ex, ey] of [[6.4, -10.6], [7.8, -10], [5.4, -11.4], [7, -11.8]]) {
    ctx.beginPath();
    ctx.arc(ex, ey - bob, 0.75, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * 毒沼巨蟾: a toad as big as a water jar — squat and warty, a pale throat that swells, a gold
 * eye barred black. king: the lord of the marsh, purple-black, its warts yellow and weeping.
 */
function toad(ctx, t, moving, king = false) {
  const hop = moving ? Math.abs(Math.sin(t * 6)) * 3 : 0;
  const puff = 1 + Math.max(0, Math.sin(t * 2.2)) * 0.14;
  const skin = king ? 'rgba(74,54,78,1)' : 'rgba(96,104,58,1)';
  const dark = king ? 'rgba(42,30,46,1)' : 'rgba(58,64,34,1)';
  const wart = king ? 'rgba(214,184,92,0.95)' : 'rgba(70,58,36,0.9)';
  ctx.lineCap = 'round';
  // the hind leg folded under the haunch, its long foot flat; a front leg propping it up
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(-10, -6 - hop * 0.5, 8, 5.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-5, -1, 7, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, -8 - hop);
  ctx.lineTo(11, -0.5);
  ctx.stroke();
  // the body
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, -11 - hop, 15, 9.5, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // the throat, swelling and going down
  ctx.fillStyle = king ? 'rgba(206,184,206,0.92)' : 'rgba(222,214,160,0.92)';
  ctx.beginPath();
  ctx.ellipse(10, -6.5 - hop, 5.5 * puff, 3.6 * puff, 0, 0, Math.PI * 2);
  ctx.fill();
  // warts
  ctx.fillStyle = wart;
  for (const [wx, wy, wr] of [[-8, -15, 1.4], [-3, -18, 1.6], [3, -17, 1.2], [-11, -10, 1.1], [-2, -12, 1.2], [5, -13, 1], [-6, -7.5, 1]]) {
    ctx.beginPath();
    ctx.arc(wx, wy - hop, wr * (king ? 1.3 : 1), 0, Math.PI * 2);
    ctx.fill();
  }
  // the head: a wide mouth, the eyes up on top
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(11, -13 - hop, 7, 5.5, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(30,26,20,0.9)';
  ctx.beginPath();
  ctx.moveTo(5.5, -11 - hop);
  ctx.quadraticCurveTo(12, -8.4 - hop, 17.6, -11.6 - hop);
  ctx.stroke();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(9, -18.4 - hop, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = king ? 'rgba(236,90,50,1)' : 'rgba(226,186,60,1)';
  ctx.beginPath();
  ctx.arc(12.4, -18 - hop, 2.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.fillStyle = 'rgba(20,16,14,1)';
  ctx.fillRect(10.6, -18.5 - hop, 3.6, 1);
}

/** 蠱蟲群: a cloud of 蠱 — black-shelled insects the size of a thumb, the wings a blur, circling one another. */
function swarm(ctx, t) {
  const haze = ctx.createRadialGradient(0, -22, 0, 0, -22, 16);
  haze.addColorStop(0, 'rgba(40,36,30,0.45)');
  haze.addColorStop(1, 'rgba(40,36,30,0)');
  ctx.fillStyle = haze;
  ctx.beginPath();
  ctx.ellipse(0, -22, 16, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let n = 0; n < 16; n++) {
    const a = t * (2.2 + (n % 5) * 0.37) + n * 2.39;
    const r = 4 + ((n * 37) % 11);
    const x = Math.cos(a) * r;
    const y = -22 + Math.sin(a * 1.3 + n) * r * 0.6;
    ctx.fillStyle = 'rgba(222,228,232,0.55)';
    ctx.beginPath();
    ctx.ellipse(x - 0.5, y - 1.6, 1.8, 1, Math.sin(t * 40 + n), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = n % 4 ? 'rgba(26,24,20,1)' : 'rgba(156,124,40,1)';
    ctx.beginPath();
    ctx.ellipse(x, y, 2, 1.4, a, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** 蠱母: the mother of the valley's 蠱 — a centipede as long as a boat, bronze plates edged with gold, its front reared up, jaws dripping. */
function centipede(ctx, t, moving) {
  const N = 12;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const wave = Math.sin(t * (moving ? 9 : 2) - i * 0.8) * (moving ? 1.6 : 0.6);
    const rise = u > 0.55 ? Math.pow((u - 0.55) / 0.45, 1.4) * 24 : 0;
    pts.push([-32 + u * 48, -5 - rise + (u <= 0.55 ? wave * 0.5 : wave * 0.2), u]);
  }
  ctx.lineCap = 'round';
  // the legs, a pair to each plate, rippling down it as it goes (waving in the air, up front)
  ctx.strokeStyle = 'rgba(126,74,32,1)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < N - 1; i++) {
    const [x, y, u] = pts[i];
    const sw = Math.sin(t * (moving ? 14 : 3) - i * 1.1) * 2.2;
    if (u <= 0.55) {
      ctx.moveTo(x - 1, y + 1);
      ctx.lineTo(x - 3 + sw, 0);
      ctx.moveTo(x + 1, y + 1);
      ctx.lineTo(x + 3 - sw, 0.5);
    } else {
      ctx.moveTo(x, y + 2);
      ctx.lineTo(x + 4 + sw, y + 7);
      ctx.moveTo(x, y + 2);
      ctx.lineTo(x - 3 - sw, y + 6.5);
    }
  }
  ctx.stroke();
  // the tail's two prongs
  ctx.strokeStyle = 'rgba(70,48,28,1)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  ctx.lineTo(pts[0][0] - 7, pts[0][1] - 3);
  ctx.moveTo(pts[0][0], pts[0][1]);
  ctx.lineTo(pts[0][0] - 6, pts[0][1] + 2);
  ctx.stroke();
  // the plates, from the tail up to the head
  for (let i = 0; i < N - 1; i++) {
    const [x, y, u] = pts[i];
    const [nx, ny] = pts[i + 1];
    const a = Math.atan2(ny - y, nx - x);
    const r = 3.4 + Math.sin(u * Math.PI) * 1.6;
    ctx.fillStyle = i % 2 ? 'rgba(76,52,30,1)' : 'rgba(96,66,34,1)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.25, r, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.7);
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(212,172,74,0.9)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.25, r, a, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  // the head: a flat plate, feelers swept back, two curved jaws, venom at their tips
  const [hx, hy] = pts[N - 1];
  const tw = Math.sin(t * 3) * 1.5;
  ctx.strokeStyle = 'rgba(70,48,28,1)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(hx + 1, hy - 3);
  ctx.quadraticCurveTo(hx - 4, hy - 14 + tw, hx - 14, hy - 12 + tw);
  ctx.moveTo(hx + 2, hy - 3);
  ctx.quadraticCurveTo(hx + 2, hy - 15 - tw, hx - 6, hy - 18 - tw);
  ctx.stroke();
  ctx.fillStyle = 'rgba(110,74,36,1)';
  ctx.beginPath();
  ctx.ellipse(hx + 1, hy, 5.6, 4, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  const shut = Math.sin(t * 4) * 0.8;
  ctx.strokeStyle = 'rgba(40,28,20,1)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(hx + 4, hy + 1);
  ctx.quadraticCurveTo(hx + 10, hy + 1 - shut, hx + 9, hy + 5);
  ctx.moveTo(hx + 4, hy + 2.5);
  ctx.quadraticCurveTo(hx + 8, hy + 5 + shut, hx + 5.5, hy + 7);
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,190,70,0.9)';
  ctx.beginPath();
  ctx.arc(hx + 9, hy + 5.6, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(232,60,40,1)';
  ctx.beginPath();
  ctx.arc(hx + 2.6, hy - 1.6, 0.9, 0, Math.PI * 2);
  ctx.fill();
}

// ── 0.22 西漠 ──

/** 沙蠍: a scorpion as long as a dog — a black shell gone brown at its edges, pincers held out in front, the tail curled up over its back, an amber sting hanging at the end of it. */
function scorpion(ctx, t, moving) {
  const ph = moving ? Math.sin(t * 18) : 0;
  const bob = moving ? Math.abs(Math.sin(t * 18)) * 0.6 : 0;
  const shell = 'rgba(48,36,28,1)';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // four short bent legs a side, scuttling (the far side's paler, behind)
  const legs = (far) => {
    ctx.strokeStyle = far ? 'rgba(70,54,40,0.85)' : 'rgba(34,26,20,1)';
    ctx.lineWidth = far ? 1.1 : 1.4;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const bx = -6 + i * 3.2;
      const sw = ph * (i % 2 ? 1.6 : -1.6) * (far ? -1 : 1);
      ctx.moveTo(bx, -5 - bob);
      ctx.lineTo(bx - 2.4 + sw * 0.4, -8 - bob);
      ctx.lineTo(bx - 4 + sw, 0);
    }
    ctx.stroke();
  };
  // a pincer: the arm out in front, a swollen claw, its two fingers opening and snapping shut
  const claw = (far) => {
    const o = far ? -1.6 : 0;
    const snap = Math.max(0, Math.sin(t * 3 + (far ? 1.4 : 0))) * 0.9;
    ctx.strokeStyle = far ? 'rgba(70,54,40,1)' : shell;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(5, -6 + o - bob);
    ctx.lineTo(9.5, -9.5 + o - bob);
    ctx.lineTo(12.5, -7.5 + o - bob);
    ctx.stroke();
    ctx.fillStyle = far ? 'rgba(78,60,42,1)' : 'rgba(66,50,36,1)';
    ctx.beginPath();
    ctx.ellipse(15, -7.6 + o - bob, 3.3, 2.3, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.strokeStyle = far ? 'rgba(70,54,40,1)' : shell;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(17.6, -8.6 + o - bob);
    ctx.quadraticCurveTo(20.6, -9.8 - snap * 2 + o - bob, 21.2, -7.6 + o - bob);
    ctx.moveTo(17.6, -6.8 + o - bob);
    ctx.quadraticCurveTo(20.2, -5.2 + snap * 2 + o - bob, 20.8, -6.9 + o - bob);
    ctx.stroke();
  };
  legs(true);
  claw(true);
  // the body: a long low shell, ridged across
  ctx.fillStyle = shell;
  ctx.beginPath();
  ctx.ellipse(-1, -6 - bob, 9, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(132,98,58,0.85)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (const x of [-6, -3, 0, 3]) {
    ctx.moveTo(x, -9.4 - bob);
    ctx.quadraticCurveTo(x + 0.8, -6 - bob, x, -2.6 - bob);
  }
  ctx.stroke();
  legs(false);
  // the tail: segments curling up from the rear and over, each smaller than the last
  const sw = Math.sin(t * 2.4) * 1.2;
  const segs = [[-9, -7.5, 2.6], [-12.5, -10.5, 2.5], [-14.4, -15, 2.4], [-13.4, -19.8, 2.3], [-9.6, -23 + sw * 0.4, 2.2], [-4.6, -23.6 + sw * 0.7, 2.1]];
  for (const [x, y, r] of segs) {
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.arc(x, y - bob, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(132,98,58,0.8)';
    ctx.beginPath();
    ctx.arc(x, y - bob, r * 0.7, -2.4, -0.8);
    ctx.stroke();
  }
  // the sting: a bulb, and the hook of it, hanging over its head
  ctx.fillStyle = 'rgba(176,120,44,1)';
  ctx.beginPath();
  ctx.ellipse(-0.6, -21.8 + sw - bob, 2.6, 2, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(40,28,18,1)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(1.4, -20.6 + sw - bob);
  ctx.quadraticCurveTo(3.6, -19.6 + sw - bob, 3, -17 + sw - bob);
  ctx.stroke();
  claw(false);
  // two small eyes on the front of the shell
  ctx.fillStyle = 'rgba(214,170,90,1)';
  ctx.fillRect(6, -8.4 - bob, 1, 0.9);
  ctx.fillRect(7.4, -8 - bob, 1, 0.9);
}

/** How the dead of 沙陀寺 look (drawn with the people's brush): the robe gone the color of the sand, the skin dried dark to the bone; their abbot's 袈裟 still red and gold. */
const MUMMY_LOOK = { robe: [150, 126, 90], trim: [110, 84, 56], hair: 'bald', skin: [112, 90, 66] };
const KUCHAN_LOOK = { robe: [140, 60, 38], trim: [214, 170, 70], hair: 'bald', skin: [104, 84, 60] };

/** 乾屍: a monk of 沙陀寺 dead sixty years and up again — a lurch, not a walk; stiff arms held out, wrappings, rags of the robe hanging, two embers for eyes. */
function mummy(ctx, t, moving) {
  ctx.save();
  ctx.rotate(Math.sin(t * 2.2) * 0.05);
  const was = FIGURE.shadows;
  FIGURE.shadows = false;
  drawPerson(ctx, 0, 0, MUMMY_LOOK, { t: t * 0.6, moving, face: 1 });
  FIGURE.shadows = was;
  ctx.lineCap = 'round';
  // the wrappings across the robe
  ctx.strokeStyle = 'rgba(214,200,170,0.85)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (const y of [-21, -17, -12, -8]) {
    ctx.moveTo(-5.5, y + 1.5);
    ctx.lineTo(5.5, y - 1);
  }
  ctx.stroke();
  // rags hanging off the hem
  ctx.fillStyle = 'rgba(150,126,90,1)';
  for (const x of [-6, -2, 3, 6]) {
    const sg = Math.sin(t * 3 + x) * 0.8;
    ctx.beginPath();
    ctx.moveTo(x - 1.2, -2.5);
    ctx.lineTo(x + sg, 1.2);
    ctx.lineTo(x + 1.2, -2.5);
    ctx.fill();
  }
  // the arms held stiff out in front, the fingers hooked
  ctx.strokeStyle = 'rgba(96,76,56,1)';
  ctx.lineWidth = 1.8;
  const a1 = Math.sin(t * 2) * 0.6;
  const a2 = Math.sin(t * 2 + 1) * 0.6;
  ctx.beginPath();
  ctx.moveTo(3, -23);
  ctx.lineTo(13, -22 + a1);
  ctx.moveTo(1, -22);
  ctx.lineTo(12, -19 + a2);
  ctx.stroke();
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (const [hx, hy] of [[13, -22 + a1], [12, -19 + a2]]) {
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + 2, hy + 1.2);
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + 1.6, hy - 1);
  }
  ctx.stroke();
  // the face: the sockets dark, an ember in each, the mouth fallen open
  ctx.fillStyle = 'rgba(36,26,18,0.92)';
  ctx.beginPath();
  ctx.arc(1.8, -29.6, 1.05, 0, Math.PI * 2);
  ctx.arc(3.8, -29.4, 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(2, -27.4, 2, 1);
  ctx.fillStyle = `rgba(240,150,60,${0.7 + 0.3 * Math.sin(t * 4)})`;
  ctx.fillRect(1.4, -30, 0.9, 0.9);
  ctx.fillRect(3.4, -29.8, 0.9, 0.9);
  ctx.restore();
}

/** 枯禪: 沙陀寺's abbot, sixty years dead and still sitting — cross-legged on the air, a 袈裟 of red and gold in rags, beads round his neck, a ring of gold behind his head gone dull, his eyes shut (and then not). */
function kuchan(ctx, t) {
  const hover = 7 + Math.sin(t * 1.4) * 1.5;
  const hy = -20 - hover;
  // the light about him, and the ring behind his head
  const glow = ctx.createRadialGradient(0, -14 - hover, 0, 0, -14 - hover, 24);
  glow.addColorStop(0, 'rgba(240,200,110,0.28)');
  glow.addColorStop(1, 'rgba(240,200,110,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -14 - hover, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(226,180,80,${0.55 + 0.2 * Math.sin(t * 2)})`;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0.5, hy, 6.8, 0, Math.PI * 2);
  ctx.stroke();
  const was = FIGURE.shadows;
  FIGURE.shadows = false;
  drawPerson(ctx, 0, -hover, KUCHAN_LOOK, { t, sit: true });
  FIGURE.shadows = was;
  // the 袈裟's patchwork: gold lines over the red, and a tear or two
  ctx.strokeStyle = 'rgba(214,170,70,0.85)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(-8, -3 - hover);
  ctx.lineTo(8, -3 - hover);
  ctx.moveTo(-6, -8 - hover);
  ctx.lineTo(6, -8 - hover);
  ctx.moveTo(-3.5, -14 - hover);
  ctx.lineTo(-5.5, -1 - hover);
  ctx.moveTo(3.5, -14 - hover);
  ctx.lineTo(5.5, -1 - hover);
  ctx.stroke();
  ctx.fillStyle = 'rgba(70,40,28,0.9)';
  ctx.beginPath();
  ctx.moveTo(6, -5 - hover);
  ctx.lineTo(9, -1 - hover);
  ctx.lineTo(5, -2 - hover);
  ctx.fill();
  // beads round his neck
  ctx.fillStyle = 'rgba(84,52,30,1)';
  for (let n = 0; n < 7; n++) {
    const a = Math.PI * (0.2 + n * 0.1);
    ctx.beginPath();
    ctx.arc(0.5 + Math.cos(a) * 3.8, hy + 3 + Math.sin(a) * 3, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // the eyes: two dark lines (now and then a glint of gold between them)
  ctx.strokeStyle = 'rgba(30,22,16,0.9)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(1.2, hy - 0.4);
  ctx.lineTo(2.6, hy - 0.2);
  ctx.moveTo(3.2, hy - 0.2);
  ctx.lineTo(4.4, hy - 0.4);
  ctx.stroke();
  if (Math.sin(t * 0.9) > 0.85) {
    ctx.fillStyle = 'rgba(250,210,110,0.95)';
    ctx.fillRect(1.6, hy - 0.8, 0.8, 0.7);
    ctx.fillRect(3.4, hy - 0.8, 0.8, 0.7);
  }
}

/** 沙蛟: the last 蛟 of the dried 西海, that learned to swim in sand — a body as thick as a man, the gold-brown of the dunes banded darker, humped up out of the sand and under again; the head reared, two horns swept back, a fin down its neck. */
function sandJiao(ctx, t, moving) {
  const sw = Math.sin(t * (moving ? 5 : 1.5));
  const hide = 'rgba(178,140,86,1)';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const body = (draw) => {
    ctx.beginPath();
    draw();
    ctx.strokeStyle = 'rgba(70,50,30,1)';
    ctx.lineWidth = 8.4;
    ctx.stroke();
    ctx.strokeStyle = hide;
    ctx.lineWidth = 6.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(112,82,48,0.9)';
    ctx.lineWidth = 6.6;
    ctx.setLineDash([2, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(228,206,160,0.7)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  };
  // two humps of the body out of the sand behind it
  body(() => {
    ctx.moveTo(-31, 0);
    ctx.bezierCurveTo(-29, -11 + sw, -19, -11 + sw, -17, 0);
  });
  body(() => {
    ctx.moveTo(-13, 0);
    ctx.bezierCurveTo(-11, -14 - sw, -1, -14 - sw, 1, 0);
  });
  // the fin down the neck (behind it), then the neck rearing up out of the sand
  const nx = 9 + sw * 1.2;
  ctx.fillStyle = 'rgba(132,64,40,0.95)';
  ctx.beginPath();
  ctx.moveTo(3, -6);
  for (let k = 0; k <= 5; k++) ctx.lineTo(1 + k * 1.4 + sw * k * 0.2 - 2.4, -8 - k * 3.6 - (k % 2 ? 2.4 : 0));
  ctx.lineTo(nx - 2, -25);
  ctx.closePath();
  ctx.fill();
  body(() => {
    ctx.moveTo(4, 0);
    ctx.bezierCurveTo(5, -10, 3 + sw, -18, nx, -25);
  });
  // the head: long, jaws a little open, the horns swept back, an amber eye
  const hx = nx + 4;
  const hy = -27.5;
  ctx.strokeStyle = 'rgba(206,190,150,1)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(hx - 3, hy - 3);
  ctx.quadraticCurveTo(hx - 7, hy - 7, hx - 11, hy - 8);
  ctx.moveTo(hx - 1, hy - 3.5);
  ctx.quadraticCurveTo(hx - 3, hy - 9, hx - 7, hy - 11.5);
  ctx.stroke();
  ctx.fillStyle = hide;
  ctx.beginPath();
  ctx.moveTo(hx - 4, hy - 3);
  ctx.quadraticCurveTo(hx + 3, hy - 5, hx + 9, hy - 1.2);
  ctx.lineTo(hx + 8.6, hy + 0.2);
  ctx.lineTo(hx + 1, hy + 0.6);
  ctx.lineTo(hx + 8, hy + 2.2);
  ctx.quadraticCurveTo(hx + 2, hy + 4.4, hx - 4, hy + 2.6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = 'rgba(240,190,60,1)';
  ctx.beginPath();
  ctx.arc(hx + 1.6, hy - 2, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,16,12,1)';
  ctx.fillRect(hx + 1.4, hy - 2.7, 0.5, 1.4);
  // the sand heaped where it goes under and comes up, rippling round it
  ctx.fillStyle = 'rgba(214,186,134,1)';
  ctx.strokeStyle = 'rgba(150,120,80,0.7)';
  ctx.lineWidth = 0.7;
  for (const x of [-31, -17, -13, 1, 4]) {
    ctx.beginPath();
    ctx.ellipse(x, -0.6, 4.6, 2.2, 0, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  }
  if (moving) {
    ctx.fillStyle = 'rgba(214,186,134,0.8)';
    for (let n = 0; n < 6; n++) {
      const q = (t * 2 + n / 6) % 1;
      ctx.fillRect(-31 + n * 7 - q * 4, -1 - Math.sin(q * Math.PI) * 4, 1.2, 1.2);
    }
  }
}

/** 石傀 (and 石翁仲, the great one at the 星門): a guard of the old city cut from the yellow stone — blocks for a body, a thousand years of cracks across it, light in its eye slits. general: a helmet, a stone halberd, starlight in the cracks. */
function stoneGuard(ctx, t, moving, general = false) {
  const stone = general ? 'rgba(150,142,126,1)' : 'rgba(166,150,120,1)';
  const shade = general ? 'rgba(104,98,88,1)' : 'rgba(118,104,82,1)';
  const lit = general ? [190, 214, 255] : [240, 176, 80];
  const step = moving ? Math.sin(t * 6) : 0;
  const block = (x, y, w, h, fill = stone) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x, y, w, h);
  };
  // legs: two stubby pillars, one lifted at a time
  block(-6.5, -11 - Math.max(0, step) * 1.6, 5, 11, shade);
  block(1.5, -11 - Math.max(0, -step) * 1.6, 5, 11, shade);
  // the far arm
  block(-11, -29, 4.5, 15, shade);
  // the body: wider at the shoulders, a belt of carved scales
  ctx.fillStyle = stone;
  ctx.beginPath();
  ctx.moveTo(-8, -31);
  ctx.lineTo(8, -31);
  ctx.lineTo(6.5, -10);
  ctx.lineTo(-6.5, -10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90,80,64,0.8)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (const y of [-24, -20.5]) {
    for (let x = -6; x < 6; x += 2.4) {
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 1.2, y + 2, x + 2.4, y);
    }
  }
  ctx.moveTo(-6.8, -15);
  ctx.lineTo(6.8, -15);
  ctx.stroke();
  // the head: a block, a heavy brow, two slits of light
  block(-4.5, -39, 9, 8);
  ctx.fillStyle = shade;
  ctx.fillRect(-5, -36.6, 10, 1.4);
  ctx.fillStyle = rgba(lit, 0.75 + 0.25 * Math.sin(t * 3));
  ctx.fillRect(0.2, -35, 2.2, 1);
  ctx.fillRect(3, -35, 1.6, 1);
  if (general) {
    // a helmet with a crest, flared at the neck
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(-6, -38);
    ctx.lineTo(6, -38);
    ctx.lineTo(5, -43);
    ctx.lineTo(-5, -43);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.stroke();
    ctx.fillRect(-1, -48, 2, 5);
    ctx.fillStyle = 'rgba(120,58,40,0.9)';
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.quadraticCurveTo(-6, -49, -8, -44);
    ctx.quadraticCurveTo(-4, -46, 0, -45);
    ctx.fill();
  }
  // the cracks of a thousand years (starlight in them, in the great one)
  ctx.strokeStyle = general ? rgba(lit, 0.6 + 0.3 * Math.sin(t * 2.2)) : 'rgba(70,60,46,0.9)';
  ctx.lineWidth = general ? 0.8 : 0.6;
  ctx.beginPath();
  ctx.moveTo(-3, -31);
  ctx.lineTo(-1, -27);
  ctx.lineTo(-3.5, -23);
  ctx.lineTo(-2, -18);
  ctx.moveTo(4, -29);
  ctx.lineTo(2.5, -25);
  ctx.moveTo(-3, -39);
  ctx.lineTo(-1.5, -36.6);
  ctx.moveTo(5, -12);
  ctx.lineTo(3.4, -15);
  ctx.stroke();
  // the near arm: a fist (the great one's holding its halberd upright)
  block(7, -29, 4.5, 15);
  if (general) {
    ctx.strokeStyle = 'rgba(96,88,76,1)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(9.5, 2);
    ctx.lineTo(9.5, -56);
    ctx.stroke();
    ctx.fillStyle = 'rgba(140,134,122,1)';
    ctx.beginPath();
    ctx.moveTo(9.5, -62);
    ctx.lineTo(11, -56);
    ctx.lineTo(8, -56);
    ctx.closePath();
    ctx.moveTo(10.5, -54);
    ctx.quadraticCurveTo(18, -56, 17, -47);
    ctx.quadraticCurveTo(14, -51, 10.5, -50);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  block(7.4, -15.5, 4, 3.4, shade);
}

/** The big ones: a demon wolf, the wolf king, the python, the iron-backed bear, the skeleton general. */
// ── 北原 ──

/** A tongue of frost at (x, y), streaming back (the 冰麟's mane and tail): white at the root, blue at the tip. */
function frostTongue(ctx, x, y, r, t, k, back = -1) {
  const f = 1 + Math.sin(t * 7 + k * 1.7) * 0.15;
  const h = r * 2.4 * f;
  const g = ctx.createLinearGradient(x, y, x + back * h * 0.6, y - h);
  g.addColorStop(0, 'rgba(246,252,255,0.95)');
  g.addColorStop(0.55, 'rgba(176,220,248,0.8)');
  g.addColorStop(1, 'rgba(120,180,240,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.7, y);
  ctx.quadraticCurveTo(x + back * h * 0.2, y - h * 0.5, x + back * h * 0.6 + Math.sin(t * 5 + k) * r * 0.3, y - h);
  ctx.quadraticCurveTo(x + back * h * 0.1 + r * 0.6, y - h * 0.4, x + r * 0.7, y);
  ctx.closePath();
  ctx.fill();
}

/** 雪豹: a long low cat as white as the snow it lies in, grey rosettes, a tail as long and thick as itself. */
function snowLeopard(ctx, t, moving) {
  const ph = moving ? Math.sin(t * 12) * 2.2 : 0;
  const coat = 'rgba(228,228,222,1)';
  const shade = 'rgba(176,176,172,1)';
  const spot = 'rgba(96,96,104,0.85)';
  ctx.lineCap = 'round';
  ctx.strokeStyle = shade;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (const x of [-9, -4, 6, 11]) {
    const sx = ph * (x > 0 ? 1 : -1);
    ctx.moveTo(x, -8);
    ctx.lineTo(x + sx * 0.5 + (x > 0 ? 0.9 : -0.9), -4.5);
    ctx.lineTo(x + sx, -0.5);
  }
  ctx.stroke();
  // the tail: long, thick, curling up at the end, ringed
  const sw = Math.sin(t * 2.4) * 2;
  const tail = [[-12, -11], [-24, -8 + sw * 0.3], [-27, -15 + sw]];
  for (const [wd, col] of [[5.4, rgba(INK, 0.7)], [3.8, coat]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = wd;
    ctx.beginPath();
    ctx.moveTo(tail[0][0], tail[0][1]);
    ctx.quadraticCurveTo(tail[1][0], tail[1][1], tail[2][0], tail[2][1]);
    ctx.stroke();
  }
  ctx.strokeStyle = spot;
  ctx.lineWidth = 0.9;
  for (const q of [0.4, 0.65, 0.88]) {
    const x = (1 - q) * (1 - q) * tail[0][0] + 2 * (1 - q) * q * tail[1][0] + q * q * tail[2][0];
    const y = (1 - q) * (1 - q) * tail[0][1] + 2 * (1 - q) * q * tail[1][1] + q * q * tail[2][1];
    ctx.beginPath();
    ctx.moveTo(x - 1.2, y - 1.8);
    ctx.lineTo(x + 1.2, y + 1.8);
    ctx.stroke();
  }
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(0, -11, 13, 5.2, -0.03, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.75);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.strokeStyle = spot;
  ctx.lineWidth = 0.8;
  for (const [x, y] of [[-8, -12], [-3, -14], [2, -12], [7, -13.5], [-5, -9.2], [4, -9.4], [-10.5, -9.5]]) {
    ctx.beginPath();
    ctx.arc(x, y, 1.3, 0.4, Math.PI * 2 - 0.4);
    ctx.stroke();
  }
  // the head: small, round, carried low
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(11.5, -17.2);
  ctx.lineTo(12.4, -20);
  ctx.lineTo(14, -18);
  ctx.moveTo(14.8, -18.3);
  ctx.lineTo(16.4, -20.3);
  ctx.lineTo(17, -17.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(14, -14, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = 'rgba(246,244,238,1)';
  ctx.beginPath();
  ctx.ellipse(17.4, -12.6, 2.4, 1.8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(160,214,150,1)';
  ctx.fillRect(15.5, -15.6, 1.6, 1.1);
  ctx.fillStyle = 'rgba(30,26,24,1)';
  ctx.fillRect(16.2, -15.5, 0.5, 0.9);
  ctx.fillStyle = 'rgba(150,100,100,1)';
  ctx.fillRect(19.2, -13.4, 1, 0.9);
}

/**
 * 冰蠶: a grub as long as your arm, frost-white, ringed in blue, humping along.
 * The mother: as thick as a water jar, her front reared up, a crown of ice along her back, eyes that glow.
 */
function silkworm(ctx, t, moving, queen = false) {
  const n = 7;
  const wave = moving ? t * 8 : t * 2;
  const coat = 'rgba(232,240,246,1)';
  const ring = 'rgba(130,166,200,0.9)';
  for (let i = 0; i < n; i++) {
    const q = i / (n - 1);
    const x = -14 + q * 26;
    const hump = Math.max(0, Math.sin(wave - q * 5)) * (moving ? 3 : 1);
    const rear = queen ? Math.max(0, q - 0.5) / 0.5 : 0;
    const y = -4.5 - hump - rear * rear * 10 + (queen ? Math.sin(t * 2.2) * rear * 1.2 : 0);
    const r = 4.2 + Math.sin(q * Math.PI) * 1.2 - (i === n - 1 ? 0.6 : 0);
    // the stubby legs under it
    if (i > 0 && i < n - 1 && rear < 0.3) {
      ctx.strokeStyle = ring;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + r * 0.7);
      ctx.lineTo(x + 0.8, -0.4);
      ctx.stroke();
    }
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ring;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    if (queen && i > 0 && i < n - 1) {
      // ice spikes along the back
      ctx.fillStyle = 'rgba(170,215,245,0.95)';
      ctx.beginPath();
      ctx.moveTo(x - 1.6, y - r + 0.6);
      ctx.lineTo(x + 0.4, y - r - 4.5 - (i % 2) * 2);
      ctx.lineTo(x + 1.8, y - r + 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(250,253,255,0.8)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
    if (i === n - 1) {
      // the head: dark jaws, small eyes (the mother's glow blue)
      ctx.strokeStyle = 'rgba(50,56,66,1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + r * 0.6, y + 0.8);
      ctx.quadraticCurveTo(x + r + 2, y + 1.4, x + r + 1.6, y + 3);
      ctx.moveTo(x + r * 0.6, y + 1.8);
      ctx.quadraticCurveTo(x + r + 1, y + 3.4, x + r - 0.2, y + 4.2);
      ctx.stroke();
      ctx.fillStyle = queen ? 'rgba(90,190,255,1)' : 'rgba(30,32,38,1)';
      ctx.beginPath();
      ctx.arc(x + r * 0.35, y - r * 0.35, queen ? 1 : 0.8, 0, Math.PI * 2);
      ctx.fill();
      if (queen) {
        const g = ctx.createRadialGradient(x + r * 0.35, y - r * 0.35, 0, x + r * 0.35, y - r * 0.35, 4);
        g.addColorStop(0, `rgba(120,200,255,${0.5 + 0.2 * Math.sin(t * 3)})`);
        g.addColorStop(1, 'rgba(120,200,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x + r * 0.35, y - r * 0.35, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/** 雪猿: an ape taller than a man, a barrel of white fur, a dark face, red eyes, arms to the ground. The king: bigger, a grey mane, ice in his fur. */
function snowApe(ctx, t, moving, king = false) {
  const ph = moving ? Math.sin(t * 9) * 2 : 0;
  const bob = moving ? Math.abs(Math.sin(t * 9)) * 1.2 : Math.sin(t * 1.8) * 0.4;
  const fur = 'rgba(232,234,236,1)';
  const shade = 'rgba(184,190,198,1)';
  const skin = king ? 'rgba(80,86,98,1)' : 'rgba(100,104,114,1)';
  ctx.lineCap = 'round';
  ctx.strokeStyle = shade;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-5, -12);
  ctx.lineTo(-6 - ph * 0.6, -1.5);
  ctx.moveTo(5, -12);
  ctx.lineTo(6 + ph * 0.6, -1.5);
  ctx.stroke();
  // the far arm, behind
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(-4, -27 - bob);
  ctx.quadraticCurveTo(-13, -18, -10 + ph, -5);
  ctx.stroke();
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, -20 - bob, 10, 12, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.75);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // shag along its flank
  ctx.strokeStyle = 'rgba(160,168,178,0.85)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const y = -26 + k * 4 - bob;
    ctx.moveTo(-7 + k * 0.4, y);
    ctx.lineTo(-9.5 + k * 0.4, y + 2.4);
  }
  ctx.stroke();
  if (king) {
    ctx.fillStyle = 'rgba(150,154,162,1)';
    ctx.beginPath();
    ctx.ellipse(2, -29 - bob, 9, 5.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.7);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(110,114,122,0.9)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      ctx.moveTo(-5 + k * 3, -27 - bob);
      ctx.lineTo(-6 + k * 3, -24 - bob);
    }
    ctx.stroke();
  }
  // the head: small for the bulk of it, thrust forward; a heavy brow, red eyes, fangs
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.arc(7, -33 - bob, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(9.6, -32.4 - bob, 3.2, 3.8, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,60,50,1)';
  ctx.fillRect(9.6, -34.4 - bob, 1.4, 1.1);
  ctx.fillStyle = 'rgba(250,248,240,1)';
  ctx.beginPath();
  ctx.moveTo(10.4, -30.2 - bob);
  ctx.lineTo(11, -28.6 - bob);
  ctx.lineTo(11.6, -30.2 - bob);
  ctx.fill();
  // the near arm, long, the fist near the ground
  for (const [wd, col] of [[6.4, rgba(INK, 0.7)], [4.8, fur]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = wd;
    ctx.beginPath();
    ctx.moveTo(5, -27 - bob);
    ctx.quadraticCurveTo(14, -18, 11 - ph, -5);
    ctx.stroke();
  }
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(11 - ph, -4.5, 2.8, 0, Math.PI * 2);
  ctx.fill();
  if (king) {
    // icicles hanging in the fur of its arms
    ctx.fillStyle = 'rgba(190,226,248,0.95)';
    for (const [x, y] of [[10.5, -17], [12.5, -12], [-11.5, -14]]) {
      ctx.beginPath();
      ctx.moveTo(x - 1, y);
      ctx.lineTo(x, y + 4);
      ctx.lineTo(x + 1, y);
      ctx.fill();
    }
  }
}

/** 雪魄: one drowned under the ice and risen pale — a woman's shape in a white shroud that trails to nothing, black hair down over the face, hands held out. */
function snowWraith(ctx, t) {
  const fl = Math.sin(t * 1.8) * 2;
  ctx.save();
  ctx.globalAlpha *= 0.82;
  ctx.translate(0, -4 + fl);
  const g = ctx.createLinearGradient(0, -30, 0, 6);
  g.addColorStop(0, 'rgba(226,236,246,0.95)');
  g.addColorStop(0.7, 'rgba(190,212,232,0.55)');
  g.addColorStop(1, 'rgba(190,212,232,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-4.5, -26);
  ctx.quadraticCurveTo(-9, -10, -7 + Math.sin(t * 3) * 2.5, 6);
  ctx.quadraticCurveTo(-2, 0, Math.sin(t * 2.6) * 1.5, 6);
  ctx.quadraticCurveTo(3, 0, 7 + Math.cos(t * 3) * 2.5, 6);
  ctx.quadraticCurveTo(9, -10, 4.5, -26);
  ctx.closePath();
  ctx.fill();
  const edge = ctx.createLinearGradient(0, -30, 0, 6);
  edge.addColorStop(0, 'rgba(110,140,180,0.7)');
  edge.addColorStop(1, 'rgba(110,140,180,0)');
  ctx.strokeStyle = edge;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // the arms held out before it
  ctx.strokeStyle = 'rgba(214,228,242,0.9)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, -21);
  ctx.quadraticCurveTo(7, -19.5, 10 + Math.sin(t * 2) * 0.6, -18);
  ctx.stroke();
  ctx.fillStyle = 'rgba(236,244,250,0.95)';
  ctx.beginPath();
  ctx.arc(10.5, -18, 1.3, 0, Math.PI * 2);
  ctx.fill();
  // the head, and the long black hair down over the face and the back, stirring
  ctx.fillStyle = 'rgba(236,242,248,0.95)';
  ctx.beginPath();
  ctx.arc(1, -29, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(22,24,30,0.95)';
  ctx.beginPath();
  ctx.moveTo(-3.6, -31);
  ctx.quadraticCurveTo(1, -35.5, 5, -31);
  ctx.lineTo(4.6 + Math.sin(t * 2.2) * 0.8, -21);
  ctx.lineTo(2.6, -24);
  ctx.lineTo(1, -20 + Math.sin(t * 2.5) * 0.6);
  ctx.lineTo(-1.4, -23.5);
  ctx.lineTo(-5 + Math.sin(t * 1.9), -15);
  ctx.closePath();
  ctx.fill();
  // one eye, through the hair
  ctx.fillStyle = 'rgba(150,210,255,0.95)';
  ctx.fillRect(3, -29, 1.2, 0.9);
  ctx.restore();
}

/** 冰麟: a deer's legs and body, a dragon's scales and muzzle, a mane and tail of frost that stream like flame, one horn of ice; the veins' blue light about it. */
function iceQilin(ctx, t, moving) {
  const ph = moving ? Math.sin(t * 10) * 2.4 : 0;
  const coat = 'rgba(214,230,242,1)';
  const dark = 'rgba(120,150,180,1)';
  const gl = ctx.createRadialGradient(2, -24, 0, 2, -24, 32);
  gl.addColorStop(0, `rgba(150,210,250,${0.22 + 0.06 * Math.sin(t * 2)})`);
  gl.addColorStop(1, 'rgba(150,210,250,0)');
  ctx.fillStyle = gl;
  ctx.beginPath();
  ctx.arc(2, -24, 32, 0, Math.PI * 2);
  ctx.fill();
  // slender legs, cloven hooves
  ctx.lineCap = 'round';
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (const x of [-12, -7, 8, 13]) {
    const sx = ph * (x > 0 ? 1 : -1);
    ctx.moveTo(x, -17);
    ctx.lineTo(x + sx * 0.6 + (x > 0 ? 0.8 : -0.8), -9);
    ctx.lineTo(x + sx, -1.5);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(60,80,104,1)';
  for (const x of [-12, -7, 8, 13]) ctx.fillRect(x + ph * (x > 0 ? 1 : -1) - 1.4, -2.2, 2.8, 2.2);
  // the tail: a plume of frost
  const sw = Math.sin(t * 2.6) * 2;
  ctx.strokeStyle = coat;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-16, -22);
  ctx.quadraticCurveTo(-22, -22, -24, -25 + sw * 0.5);
  ctx.stroke();
  for (let k = 0; k < 3; k++) frostTongue(ctx, -24 + k * 1.5, -24 + sw * 0.5 + k, 2.6 + k * 0.4, t, k + 7);
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(0, -20, 17, 7, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.75);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // scales, row on row, catching the light
  ctx.strokeStyle = 'rgba(110,150,196,0.75)';
  ctx.lineWidth = 0.6;
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 7 - row; i++) {
      ctx.beginPath();
      ctx.arc(-12 + i * 4 + row * 2, -24 + row * 3, 1.6, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }
  // the neck, rising
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(9, -25);
  ctx.quadraticCurveTo(14, -32, 17, -38);
  ctx.lineTo(22, -36);
  ctx.quadraticCurveTo(19, -28, 15, -17);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.7);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // the mane of frost, streaming back off the neck
  for (let k = 0; k < 5; k++) {
    const q = k / 4;
    frostTongue(ctx, 11 + q * 6, -26 - q * 11, 3 + (k % 2), t, k);
  }
  // the head: a long dragon's muzzle
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(22.5, -38, 5.6, 3.6, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // the horn of ice, sweeping back over the head
  ctx.fillStyle = 'rgba(176,218,246,1)';
  ctx.beginPath();
  ctx.moveTo(19.6, -41);
  ctx.quadraticCurveTo(18, -47, 14.5, -50);
  ctx.quadraticCurveTo(19.5, -47.5, 22.4, -41.4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(250,253,255,0.9)';
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.fillStyle = 'rgba(70,170,250,1)';
  ctx.beginPath();
  ctx.arc(23, -39.3, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(60,80,104,1)';
  ctx.fillRect(27, -37.4, 0.8, 0.8);
  ctx.strokeStyle = 'rgba(236,246,255,0.9)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(26.5, -36.4);
  ctx.quadraticCurveTo(30, -35.5 + Math.sin(t * 3), 31, -32.5);
  ctx.stroke();
}

/**
 * Draw a shape with every colour it sets passed through `map` — the same beast in another hide
 * (1.0: 中州's). Only plain colour strings are mapped; a context with no style setters to wrap
 * (a stand-in, in tests) draws as it is.
 */
function tinted(ctx, map, draw) {
  const proto = Object.getPrototypeOf(ctx);
  const F = Object.getOwnPropertyDescriptor(proto, 'fillStyle');
  const S = Object.getOwnPropertyDescriptor(proto, 'strokeStyle');
  if (!F?.set || !S?.set) return draw();
  const re = (v) => (typeof v === 'string' ? map(v) : v);
  Object.defineProperty(ctx, 'fillStyle', { configurable: true, get: () => F.get.call(ctx), set: (v) => F.set.call(ctx, re(v)) });
  Object.defineProperty(ctx, 'strokeStyle', { configurable: true, get: () => S.get.call(ctx), set: (v) => S.set.call(ctx, re(v)) });
  try {
    draw();
  } finally {
    delete ctx.fillStyle;
    delete ctx.strokeStyle;
  }
}

/** A colour map from a function of r, g, b (the alpha kept); a colour it returns null for stays as it is. */
const recolor = (fn) => (v) => {
  const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(v);
  const out = m && fn(+m[1], +m[2], +m[3]);
  return out ? `rgba(${out.map((c) => Math.max(0, Math.min(255, Math.round(c)))).join(',')},${m[4] ?? 1})` : v;
};

// 中州's hides (1.0): a greener, bluer python for the reeds; a mossier tree; a dark-furred ape (throwing
// stones, not ice); a 蛟 of the marsh, teal where the desert one is sand — the eyes left as they were
const REED_HIDE = recolor((r, g, b) => (r > 200 || r > g * 2 ? null : [r * 0.8, g * 1.12 + 6, b * 1.28 + 8]));
const MOSS_HIDE = recolor((r, g, b) => (g > 200 ? null : [r * 0.82, g * 1.08 + 8, b * 0.8]));
const DARK_FUR = recolor((r, g, b) => (r > g * 2 || r > 245 ? null : b > r + 30 ? [118, 108, 96] : [r * 0.34 + 8, g * 0.28 + 6, b * 0.22 + 4]));
const MARSH_HIDE = recolor((r, g, b) => (r > 230 && b < 100 ? null : [b * 0.62 + 6, g * 0.82, r * 0.6 + 4]));
// (1.1) the mine's centipedes: shells gone to blue glass
const CRYSTAL_HIDE = recolor((r, g, b) => (r > 200 && g > 200 ? null : [r * 0.55 + 30, g * 0.8 + 40, b * 0.6 + 120]));
// (1.2) 禁苑's beasts: a leopard gone gold with black coins; the 白澤 white, its mane and horn a pale gold
const GOLD_HIDE = recolor((r, g, b) => (r > 238 && g > 238 ? null : r < 60 && g < 60 ? [r * 0.6, g * 0.5, b * 0.4] : [r * 0.95 + 30, g * 0.78 + 12, b * 0.36]));
const BAIZE_HIDE = recolor((r, g, b) => (b > r + 40 && b > 150 ? [236, 214, 150] : r > 200 && g > 200 ? [246, 244, 236] : [(r + g + b) / 3 * 0.5 + 150, (r + g + b) / 3 * 0.5 + 146, (r + g + b) / 3 * 0.5 + 134]));
// (1.2) the tortoise of the 皇陵: worn grey stone (its eyes left as they were)
const STONE_HIDE = recolor((r, g, b) => (r > 200 || (g > r + 40 && g > 120) ? null : [(r + g + b) / 3 * 1.6 + 60, (r + g + b) / 3 * 1.58 + 58, (r + g + b) / 3 * 1.5 + 56]));
// (2.0) the sea's: a snake banded sea-green and black; a crab gone red as rust; the drowned the green of deep water;
// their captain rust and weed; the 蜃 the white of a pearl with the sea's blue in it
const SEA_HIDE = recolor((r, g, b) => (r > 200 || r > g * 2 ? null : [r * 0.5 + 10, g * 0.95 + 20, b * 1.1 + 24]));
const CRAB_HIDE = recolor((r, g, b) => (r > 236 && g > 236 ? null : [r * 0.7 + 70, g * 0.45 + 18, b * 0.35 + 10]));
const DROWNED_HIDE = recolor((r, g, b) => (r < 60 && g < 60 && b < 60 ? null : [(r + g + b) / 3 * 0.5 + 40, (r + g + b) / 3 * 0.62 + 66, (r + g + b) / 3 * 0.6 + 70]));
const CAPTAIN_HIDE = recolor((r, g, b) => (g > r + 40 && g > 120 ? [90, 230, 150] : [(r + g + b) / 3 * 0.55 + 56, (r + g + b) / 3 * 0.5 + 44, (r + g + b) / 3 * 0.38 + 30]));
// (2.2) 歸墟一帶's: 浮島's walking trees, their bark bleached silver by the salt and their leaves the green of the sea;
// 鯨落's fish gone to bone (the foam about them left white, their edges a little darker)
const DRIFT_HIDE = recolor((r, g, b) => {
  const L = (r + g + b) / 3;
  if (L < 30) return null;
  return g > r + 15 ? [r * 0.55 + 12, g * 0.9 + 22, b * 1.05 + 38] : [L * 1.25 + 68, L * 1.25 + 72, L * 1.2 + 70];
});
const BONE_HIDE = recolor((r, g, b) => {
  const L = (r + g + b) / 3;
  if (r > 240) return null;
  return L < 40 ? [L * 0.6 + 70, L * 0.6 + 68, L * 0.5 + 60] : [L * 0.35 + 190, L * 0.35 + 184, L * 0.3 + 166];
});
// (3.0) 雷澤's python: blue-black, its belly the white of a bolt
const STORM_HIDE = recolor((r, g, b) => (r > 200 && b < 100 ? [214, 230, 255] : r > 150 && g > 150 ? [170, 196, 246] : r > g * 2 ? null : [r * 0.5 + 14, g * 0.62 + 16, b * 1.1 + 44]));
const PEARL_HIDE = recolor((r, g, b) => (r > 230 && b < 100 ? null : [(r + g + b) / 3 * 0.4 + 150, (r + g + b) / 3 * 0.4 + 156, (r + g + b) / 3 * 0.4 + 168]));
// (1.3) 獬豸: a hide the black-blue of ink gone dry, its horn and its eyes the white of the peak's jade
const XIEZHI_HIDE = recolor((r, g, b) => {
  const L = (r + g + b) / 3;
  // the glints, and the ice of the horn and the eyes (the bluest of the light): the white of the peak's jade
  if (L > 240 || (b - r > 50 && L > 160)) return [238, 236, 224];
  // the coat, the legs, the scales: ink gone dry, black with blue in it
  return [L * 0.2 + 16, L * 0.22 + 18, L * 0.3 + 32];
});

/** (1.1) The 劍靈 of 天劍宗's sword pool: the shape of a man made of pale light, and six swords going round him. */
function swordSpirit(ctx, t) {
  const bob = Math.sin(t * 2) * 1.5;
  const cy = -24 + bob;
  const glow = ctx.createRadialGradient(0, cy, 2, 0, cy, 24);
  glow.addColorStop(0, 'rgba(226,242,255,0.9)');
  glow.addColorStop(1, 'rgba(160,200,240,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(0, cy, 12, 23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(236,246,255,0.92)';
  ctx.beginPath();
  ctx.arc(0, cy - 16, 4.6, 0, Math.PI * 2);
  ctx.fill();
  // the robe's line, in a faint ink
  ctx.strokeStyle = 'rgba(110,140,180,0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-6, cy - 10);
  ctx.quadraticCurveTo(-10, cy + 6, -5, cy + 21);
  ctx.moveTo(6, cy - 10);
  ctx.quadraticCurveTo(10, cy + 6, 5, cy + 21);
  ctx.stroke();
  for (let k = 0; k < 6; k++) {
    const a = t * 1.6 + (k * Math.PI) / 3;
    ctx.save();
    ctx.translate(Math.cos(a) * 21, cy + Math.sin(a) * 7);
    ctx.rotate(a + Math.PI / 2);
    ctx.strokeStyle = 'rgba(214,228,242,0.95)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.strokeStyle = rgba(INK, 0.85);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-2.5, 3.5);
    ctx.lineTo(2.5, 3.5);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * (2.1) 外海's shark: at the face of the water — a grey shape under it, the fin up out of it, cutting a wake as it goes
 * (rush: the fin high and the water thrown up white in front of it, as it comes at you).
 */
function shark(ctx, t, moving, rush = false) {
  const bob = Math.sin(t * 2.1) * 0.8;
  // under the water: the long grey shadow of it, and the tail going side to side
  ctx.fillStyle = 'rgba(38,50,62,0.34)';
  ctx.beginPath();
  ctx.ellipse(-2, 3, 25, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const sw = Math.sin(t * (moving ? 9 : 3.5)) * 3;
  ctx.beginPath();
  ctx.moveTo(-24, 3);
  ctx.lineTo(-35, -2 + sw);
  ctx.lineTo(-31, 3);
  ctx.lineTo(-35, 8 + sw);
  ctx.closePath();
  ctx.fill();
  // the wake behind it, and the water broken in front of it
  if (moving || rush) {
    ctx.strokeStyle = 'rgba(250,250,246,0.62)';
    ctx.lineWidth = 1.2;
    const k = (t * 3) % 1;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-6, 2 + side * 1.5);
      ctx.quadraticCurveTo(-18, 2 + side * (4 + k * 2), -30 - k * 6, 2 + side * (7 + k * 3));
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(250,250,246,${rush ? 0.8 : 0.45})`;
    for (let i = 0; i < (rush ? 5 : 3); i++) {
      const a = -1.2 + i * 0.6 + Math.sin(t * 7 + i) * 0.2;
      ctx.beginPath();
      ctx.arc(8 + Math.cos(a) * 4, 1 + Math.sin(a) * 3 - (rush ? 3 : 0), rush ? 1.8 : 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // the fin, up out of the water
  const up = (rush ? 1.35 : 1) * 15;
  ctx.fillStyle = 'rgba(64,72,82,1)';
  ctx.strokeStyle = 'rgba(28,30,34,0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-8, 1 + bob);
  ctx.quadraticCurveTo(-5, -up * 0.5 + bob, -4, -up + bob);
  ctx.quadraticCurveTo(1, -up * 0.42 + bob, 7, 1 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // light along its front edge, and the water lapping at its foot
  ctx.strokeStyle = 'rgba(160,172,182,0.7)';
  ctx.beginPath();
  ctx.moveTo(-7, 0 + bob);
  ctx.quadraticCurveTo(-4.5, -up * 0.5 + bob, -4, -up + 1 + bob);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(250,250,246,0.7)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(0, 1.5 + bob, 10, 2.2, 0, 0, Math.PI);
  ctx.stroke();
}

/**
 * (2.2) 沉甲: an empty suit of bronze lamellar gone green, the helmet's face a dark hole with the sea moving in it,
 * water running out at its joints. heap: knocked apart — the plates down in a puddle where it stood, the helmet on
 * its side, the water in them stirring (it is gathering itself).
 */
export function sunkArmor(ctx, t, moving, heap = false) {
  const body = 'rgba(96,132,114,1)';
  const shade = 'rgba(62,92,80,1)';
  const rim = rgba(INK, 0.85);
  const water = (a) => `rgba(120,186,200,${a.toFixed(3)})`;
  const plate = (x, y, w, h, fill = body, a = 0) => {
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    if (a) ctx.rotate(a);
    ctx.fillStyle = fill;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = rim;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  };
  if (heap) {
    ctx.fillStyle = 'rgba(70,112,122,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, -1, 19, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    plate(-14, -5, 9, 4, body, 0.3);
    plate(2, -4, 11, 4, shade, -0.2);
    plate(-4, -7, 8, 3.5, body, 0.9);
    plate(9, -7, 6, 3, shade, 0.5);
    ctx.save();
    ctx.translate(-3, -6);
    ctx.rotate(-1.2);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, 4.8, Math.PI, 0);
    ctx.lineTo(5, 2.6);
    ctx.lineTo(-5, 2.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = 'rgba(14,20,24,1)';
    ctx.fillRect(-2.3, -1.6, 4.6, 3.6);
    ctx.restore();
    ctx.fillStyle = water(0.45 + 0.3 * Math.sin(t * 4));
    ctx.beginPath();
    ctx.ellipse(1, -2, 6.5 + Math.sin(t * 3) * 1.6, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const step = moving ? Math.sin(t * 5) : 0;
  // greaves (nothing between them); the far arm, a gauntlet hanging
  plate(-6.5, -12 - Math.max(0, step) * 1.5, 4.5, 12, shade);
  plate(2, -12 - Math.max(0, -step) * 1.5, 4.5, 12, shade);
  plate(-11.5, -30, 4, 14, shade);
  // the skirt of plates, and the cuirass over it in rows of lamellae
  ctx.fillStyle = body;
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-8, -18);
  ctx.lineTo(8, -18);
  ctx.lineTo(9.5, -10);
  ctx.lineTo(-9.5, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-8.5, -32);
  ctx.lineTo(8.5, -32);
  ctx.lineTo(7, -17);
  ctx.lineTo(-7, -17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(40,64,56,0.8)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (const y of [-28.5, -25, -21.5]) {
    for (let x = -6.5; x < 6; x += 2.6) {
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2.2, y);
      ctx.moveTo(x + 1.1, y);
      ctx.lineTo(x + 1.1, y + 3);
    }
  }
  for (const x of [-6, -3, 0, 3, 6]) {
    ctx.moveTo(x, -17);
    ctx.lineTo(x * 1.15, -11);
  }
  ctx.stroke();
  // verdigris gone to rust here and there
  ctx.fillStyle = 'rgba(150,104,64,0.55)';
  ctx.fillRect(-4, -27, 2, 1.5);
  ctx.fillRect(3, -22, 2.5, 1.2);
  ctx.fillRect(-7, -14, 2, 1.4);
  // the shoulders; the near arm
  ctx.fillStyle = shade;
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.8;
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sx * 8.5, -31, 4.6, 3.2, sx * 0.3, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  }
  plate(7.5, -30, 4, 14, body);
  // the helmet: a dome and a neck guard, no face — a dark hole, the sea moving in it
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, -37, 5.6, Math.PI, 0);
  ctx.lineTo(6.2, -32.5);
  ctx.lineTo(-6.2, -32.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(12,18,22,1)';
  ctx.fillRect(-3, -37.6, 6, 5.1);
  const lv = -35 + Math.sin(t * 1.7) * 0.9;
  ctx.fillStyle = water(0.55 + 0.25 * Math.sin(t * 2.4));
  ctx.fillRect(-3, lv, 6, -32.5 - lv);
  ctx.fillStyle = shade;
  ctx.fillRect(-0.8, -45, 1.6, 2.6);
  // water running out at its joints
  ctx.fillStyle = water(0.8);
  for (const [x, y0, k] of [[-11, -16, 0], [9.5, -16, 1.7], [-4, -10, 3.1], [4.5, -10, 4.4]]) {
    const ph = (t * 0.9 + k * 0.23) % 1;
    ctx.beginPath();
    ctx.arc(x, y0 + ph * 10, 0.9 * (1 - ph * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * (2.1) 夔: 「狀如牛，蒼身……一足……其光如日月，其聲如雷」— an ox of the sea in a grey-green hide, on one leg as thick
 * as a tree, its eye lit like the sun, the storm crackling off its back and the sea running off it (and, whatever the
 * old book says, one short horn). It goes by hops: bent as it lands, tucked up in a leap (rush).
 */
function kuiBeast(ctx, t, moving, rush = false) {
  const beat = Math.abs(Math.sin(t * 6.5));
  const hop = rush ? 8 : moving ? beat * 5 : Math.abs(Math.sin(t * 1.6)) * 0.8;
  const bend = rush ? 0 : moving ? 1 - beat : 0;
  const y0 = -hop;
  const hide = 'rgba(86,108,112,1)';
  const dark = 'rgba(52,66,72,1)';
  // the light of it, cold, about the whole beast
  const gl = ctx.createRadialGradient(4, -30 + y0, 0, 4, -30 + y0, 42);
  gl.addColorStop(0, `rgba(200,220,255,${0.2 + 0.08 * Math.sin(t * 3)})`);
  gl.addColorStop(1, 'rgba(200,220,255,0)');
  ctx.fillStyle = gl;
  ctx.beginPath();
  ctx.arc(4, -30 + y0, 42, 0, Math.PI * 2);
  ctx.fill();
  // the one leg, under the middle of it (bent as it lands; tucked up off the ground in a leap)
  const foot = rush ? -12 + y0 : 0;
  const knee = 3 + bend * 4;
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-6, -22 + y0);
  ctx.quadraticCurveTo(knee - 7, (-22 + y0 + foot) / 2, -4, foot - 2);
  ctx.lineTo(7, foot - 2);
  ctx.quadraticCurveTo(knee + 6, (-22 + y0 + foot) / 2, 9, -22 + y0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.6);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // the hoof: broad, cloven
  ctx.fillStyle = 'rgba(34,38,40,1)';
  ctx.beginPath();
  ctx.ellipse(1.5, foot - 1, 8, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,130,130,0.8)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(1.5, foot - 3.6);
  ctx.lineTo(1.5, foot + 1.6);
  ctx.stroke();
  // the tail: short, a tuft at its end
  const sw = Math.sin(t * 3) * 2;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, -32 + y0);
  ctx.quadraticCurveTo(-27, -30 + y0, -28, -24 + y0 + sw);
  ctx.stroke();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(-28, -22.5 + y0 + sw, 2.2, 3.2, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // the body: an ox's barrel, the hump over its shoulders
  ctx.fillStyle = hide;
  ctx.beginPath();
  ctx.moveTo(-21, -30 + y0);
  ctx.quadraticCurveTo(-21, -43 + y0, -6, -43 + y0);
  ctx.quadraticCurveTo(6, -50 + y0, 15, -43 + y0);
  ctx.quadraticCurveTo(22, -38 + y0, 21, -29 + y0);
  ctx.quadraticCurveTo(18, -19 + y0, 2, -19 + y0);
  ctx.quadraticCurveTo(-19, -19 + y0, -21, -30 + y0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.75);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // the belly in shadow, the light along its back; on its flank, faint, the rings of a drum's head
  ctx.fillStyle = 'rgba(40,52,58,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, -22.5 + y0, 16, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,172,172,0.9)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-15, -40 + y0);
  ctx.quadraticCurveTo(-2, -45.5 + y0, 12, -44.5 + y0);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(176,196,196,0.28)';
  ctx.lineWidth = 0.8;
  for (const r of [3.5, 7]) {
    ctx.beginPath();
    ctx.ellipse(-3, -31 + y0, r * 1.25, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // the head: low and heavy, thrust forward
  ctx.fillStyle = hide;
  ctx.beginPath();
  ctx.moveTo(15, -40 + y0);
  ctx.quadraticCurveTo(26, -44 + y0, 31, -37 + y0);
  ctx.quadraticCurveTo(34, -31 + y0, 30, -28 + y0);
  ctx.quadraticCurveTo(24, -26 + y0, 18, -29 + y0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.75);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.fillStyle = 'rgba(60,72,76,1)';
  ctx.beginPath();
  ctx.ellipse(30.5, -31 + y0, 3.2, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,22,24,1)';
  ctx.beginPath();
  ctx.arc(32, -31.5 + y0, 0.8, 0, Math.PI * 2);
  ctx.fill();
  // the ear, and the horn — one, short, ivory, curving forward
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(19, -40 + y0);
  ctx.lineTo(15, -45.5 + y0);
  ctx.lineTo(21.5, -42 + y0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(226,218,190,1)';
  ctx.strokeStyle = rgba(INK, 0.6);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(23, -41.5 + y0);
  ctx.quadraticCurveTo(25, -49 + y0, 30, -50 + y0);
  ctx.quadraticCurveTo(27, -46 + y0, 26.5, -41 + y0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // the eye, lit like the sun
  const eg = ctx.createRadialGradient(25.5, -36 + y0, 0, 25.5, -36 + y0, 5);
  eg.addColorStop(0, 'rgba(255,250,220,1)');
  eg.addColorStop(0.35, 'rgba(255,230,140,0.85)');
  eg.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = eg;
  ctx.beginPath();
  ctx.arc(25.5, -36 + y0, 5, 0, Math.PI * 2);
  ctx.fill();
  // the storm about it: sparks crackling off its back, now here, now there
  ctx.strokeStyle = 'rgba(214,228,255,0.9)';
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 3; i++) {
    const k = Math.floor(t * 9 + i * 3.7);
    if ((k + i) % 3 === 0) continue;
    const r = ((k * 9301 + i * 49297) % 233280) / 233280;
    const sx = -16 + r * 34;
    const sy = -44 + y0 + ((k * 7 + i * 13) % 20);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 3, sy - 3);
    ctx.lineTo(sx + 1, sy - 5);
    ctx.lineTo(sx + 4, sy - 8);
    ctx.stroke();
  }
  // the sea running off it
  ctx.fillStyle = 'rgba(200,220,230,0.55)';
  for (let i = 0; i < 3; i++) {
    const q = (t * 1.3 + i / 3) % 1;
    ctx.beginPath();
    ctx.arc(-12 + i * 12, -19 + y0 + q * 14, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** (2.1) Those of the sea's own, drawn at the water (no shadow on the ground under them). */
export const SEA_BEASTS = new Set(['shark', 'bone_fish']);

/**
 * pose ((3.0) 天傾's, by what each is doing: see skybeasts.js): lift, gape, open, stamp, toss, drum, claw, rage, heap.
 */
export function drawBigBeast(ctx, kind, { t = 0, face = 1, moving = false, rush = false, pose = {} } = {}) {
  ctx.save();
  if (!SEA_BEASTS.has(kind)) groundShadow(ctx, 0, 0, { demon_wolf: 15, wolf_king: 22, python: 24, bear: 22, skeleton: 12, fire_tiger: 25, shanxiao: 12, mumei: 12, xuan_turtle: 27, lao_yuan: 40, spider: 14, toad: 16, toad_king: 25, swarm: 12, gu_mother: 30, scorpion: 15, sand_wolf: 16, mummy: 8, kuchan: 13, sand_jiao: 30, stone_puppet: 11, stone_general: 19, ice_wolf: 16, bailang_king: 25, snow_leopard: 16, ice_silkworm: 13, silk_queen: 26, snow_ape: 15, ape_king: 21, snow_wraith: 8, ice_qilin: 24, reed_python: 20, wood_spirit: 16, cangwu_ape: 14, star_beast: 25, yunmeng_jiao: 35, vein_crawler: 16, jianling: 12, xiezhi: 30, sea_snake: 18, reef_crab: 18, drowned: 8, ghost_captain: 18, shen: 36, shen_ghost: 34, kui: 28, walk_tree: 22, sunk_armor: 12, tian_du: 15, du_mu: 58, xing_hai: 19, lei_mang: 27, shi_lei: 20, lei_shou: 34 }[kind] || 14, 3);
  ctx.scale(face, 1);
  switch (kind) {
    case 'demon_wolf':
      ctx.scale(1.35, 1.35);
      wolfShape(ctx, t, moving, { body: 'rgba(58,48,46,1)', dark: 'rgba(36,30,28,1)', eye: 'rgba(230,60,40,1)' });
      break;
    case 'wolf_king':
      ctx.scale(1.85, 1.85);
      wolfShape(ctx, t, moving, { body: 'rgba(176,178,180,1)', dark: 'rgba(110,112,114,1)', eye: 'rgba(240,200,60,1)', mane: true, scar: true });
      break;
    case 'python':
      python(ctx, t);
      break;
    case 'bear':
      bear(ctx, t, moving);
      break;
    case 'skeleton':
      skeleton(ctx, t, moving);
      break;
    case 'fire_tiger':
      ctx.scale(1.15, 1.15);
      fireTiger(ctx, t, moving);
      break;
    case 'shanxiao':
      shanxiao(ctx, t, moving);
      break;
    case 'mumei':
      mumei(ctx, t, moving);
      break;
    case 'xuan_turtle':
      ctx.scale(1.1, 1.1);
      xuanTurtle(ctx, t, moving);
      break;
    case 'lao_yuan':
      laoYuan(ctx, t, moving, pose);
      break;
    case 'spider':
      spider(ctx, t, moving);
      break;
    case 'toad':
      toad(ctx, t, moving);
      break;
    case 'toad_king':
      ctx.scale(1.55, 1.55);
      toad(ctx, t, moving, true);
      break;
    case 'swarm':
      ctx.scale(1.5, 1.5);
      swarm(ctx, t);
      break;
    case 'gu_mother':
      ctx.scale(1.15, 1.15);
      centipede(ctx, t, moving);
      break;
    case 'scorpion':
      scorpion(ctx, t, moving);
      break;
    case 'sand_wolf':
      ctx.scale(1.3, 1.3);
      wolfShape(ctx, t, moving, { body: 'rgba(186,154,106,1)', dark: 'rgba(126,98,62,1)', eye: 'rgba(240,190,70,1)' });
      break;
    case 'mummy':
      mummy(ctx, t, moving);
      break;
    case 'kuchan':
      ctx.scale(1.2, 1.2);
      kuchan(ctx, t);
      break;
    case 'sand_jiao':
      ctx.scale(1.15, 1.15);
      sandJiao(ctx, t, moving);
      break;
    case 'stone_puppet':
      stoneGuard(ctx, t, moving);
      break;
    case 'stone_general':
      ctx.scale(1.6, 1.6);
      stoneGuard(ctx, t, moving, true);
      break;
    case 'ice_wolf':
      ctx.scale(1.3, 1.3);
      wolfShape(ctx, t, moving, { body: 'rgba(226,232,238,1)', dark: 'rgba(150,162,176,1)', eye: 'rgba(110,196,255,1)' });
      break;
    case 'bailang_king':
      ctx.scale(2.05, 2.05);
      wolfShape(ctx, t, moving, { body: 'rgba(242,245,248,1)', dark: 'rgba(160,170,184,1)', eye: 'rgba(130,206,255,1)', mane: true, scar: true });
      break;
    case 'snow_leopard':
      snowLeopard(ctx, t, moving);
      break;
    case 'ice_silkworm':
      silkworm(ctx, t, moving);
      break;
    case 'silk_queen':
      ctx.scale(1.6, 1.6);
      silkworm(ctx, t, moving, true);
      break;
    case 'snow_ape':
      snowApe(ctx, t, moving);
      break;
    case 'ape_king':
      ctx.scale(1.35, 1.35);
      snowApe(ctx, t, moving, true);
      break;
    case 'snow_wraith':
      snowWraith(ctx, t);
      break;
    case 'ice_qilin':
      iceQilin(ctx, t, moving);
      break;
    // 1.0 中州: old shapes in new hides
    case 'reed_python':
      ctx.scale(0.85, 0.85);
      tinted(ctx, REED_HIDE, () => python(ctx, t));
      break;
    case 'wood_spirit':
      ctx.scale(1.3, 1.3);
      tinted(ctx, MOSS_HIDE, () => mumei(ctx, t, moving));
      break;
    case 'cangwu_ape':
      ctx.scale(0.95, 0.95);
      tinted(ctx, DARK_FUR, () => snowApe(ctx, t, moving));
      break;
    case 'star_beast':
      // a stone lion with the stars in its eyes
      ctx.scale(2.1, 2.1);
      wolfShape(ctx, t, moving, { body: 'rgba(150,148,140,1)', dark: 'rgba(92,90,86,1)', eye: 'rgba(170,214,255,1)', mane: true });
      break;
    case 'yunmeng_jiao':
      ctx.scale(1.35, 1.35);
      tinted(ctx, MARSH_HIDE, () => sandJiao(ctx, t, moving));
      break;
    // 2.0 無盡海: old shapes in the sea's hides
    case 'sea_snake':
      ctx.scale(0.8, 0.8);
      tinted(ctx, SEA_HIDE, () => python(ctx, t));
      break;
    case 'reef_crab':
      ctx.scale(1.25, 1.05);
      tinted(ctx, CRAB_HIDE, () => scorpion(ctx, t, moving));
      break;
    case 'drowned':
      tinted(ctx, DROWNED_HIDE, () => snowWraith(ctx, t));
      break;
    case 'ghost_captain':
      ctx.scale(1.45, 1.45);
      tinted(ctx, CAPTAIN_HIDE, () => stoneGuard(ctx, t, moving, true));
      break;
    case 'shen':
    case 'shen_ghost':
      ctx.scale(1.4, 1.4);
      tinted(ctx, PEARL_HIDE, () => sandJiao(ctx, t, moving));
      break;
    // (2.1) 外海
    case 'shark':
      shark(ctx, t, moving, rush);
      break;
    // (2.2) 歸墟一帶: 浮島's walking trees (the 木魅's shape, grown tall, salt-bleached); 鯨落's bone fish (the shark's,
    // small, gone to bone); 沉城's empty armor (drawn new)
    case 'walk_tree':
      ctx.scale(1.55, 1.55);
      tinted(ctx, DRIFT_HIDE, () => mumei(ctx, t * 0.6, moving));
      break;
    case 'bone_fish':
      ctx.scale(0.72, 0.72);
      tinted(ctx, BONE_HIDE, () => shark(ctx, t * 1.3, moving, rush));
      break;
    case 'sunk_armor':
      sunkArmor(ctx, t, moving);
      break;
    // 1.1: the sword pool's 劍靈
    case 'jianling':
      swordSpirit(ctx, t);
      break;
    // 1.2: the 皇陵's stone men (the stone guard's shape, in the tomb's grey); 禁苑's leopard and its 白澤
    case 'shiyong':
      ctx.scale(1.08, 1.08);
      tinted(ctx, STONE_HIDE, () => stoneGuard(ctx, t, moving));
      break;
    case 'jy_leopard':
      tinted(ctx, GOLD_HIDE, () => snowLeopard(ctx, t, moving));
      break;
    case 'baize':
      ctx.scale(1.08, 1.08);
      tinted(ctx, BAIZE_HIDE, () => iceQilin(ctx, t, moving));
      break;
    // (2.1) 夔, up out of the gale onto the cape
    case 'kui':
      ctx.scale(1.25, 1.25);
      kuiBeast(ctx, t, moving, rush);
      break;
    // 1.3: the beast that keeps the top of 玉指峰 — the qilin's shape in a black-blue hide, one horn of white jade
    case 'xiezhi':
      ctx.scale(1.3, 1.3);
      tinted(ctx, XIEZHI_HIDE, () => iceQilin(ctx, t, moving));
      break;
    // 1.2: the stone tortoise of the 皇陵, the blank stele on its back
    case 'bixi':
      ctx.scale(1.55, 1.55);
      tinted(ctx, STONE_HIDE, () => xuanTurtle(ctx, t, moving));
      ctx.fillStyle = 'rgba(172,168,158,1)';
      ctx.strokeStyle = 'rgba(70,66,60,1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.rect(-6, -40, 12, 24);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -40, 7.5, 3, 0, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      break;
    // (3.0) under the leaning sky: 天蠹 and their mother, the stars that get up, the pillar's stones, 雷澤's two
    case 'tian_du':
      ctx.scale(1.12, 1.12);
      skyMoth(ctx, t, moving, rush);
      break;
    case 'du_mu':
      mothMother(ctx, t, moving, pose);
      break;
    case 'xing_hai':
      starHusk(ctx, t, moving, pose);
      break;
    case 'shi_lei':
      if (pose.heap != null) stoneHeap(ctx);
      else stoneMan(ctx, t, moving, pose);
      break;
    case 'lei_mang':
      ctx.scale(1.12, 1.12);
      tinted(ctx, STORM_HIDE, () => python(ctx, t));
      sparks(ctx, t, 0, -14, 44, 30, 4);
      break;
    case 'lei_shou':
      thunderBeast(ctx, t, moving, pose);
      break;
    // 1.1: the mine's crystal centipedes (the 蠱母's shape, small, its shell gone to blue glass)
    case 'vein_crawler':
      ctx.scale(0.62, 0.62);
      tinted(ctx, CRYSTAL_HIDE, () => centipede(ctx, t, moving));
      break;
    default:
      break;
  }
  ctx.restore();
}

export const BIG_BEASTS = new Set(['demon_wolf', 'wolf_king', 'python', 'bear', 'skeleton', 'fire_tiger', 'shanxiao', 'mumei', 'xuan_turtle', 'lao_yuan', 'spider', 'toad', 'toad_king', 'swarm', 'gu_mother', 'scorpion', 'sand_wolf', 'mummy', 'kuchan', 'sand_jiao', 'stone_puppet', 'stone_general', 'ice_wolf', 'bailang_king', 'snow_leopard', 'ice_silkworm', 'silk_queen', 'snow_ape', 'ape_king', 'snow_wraith', 'ice_qilin', 'reed_python', 'wood_spirit', 'cangwu_ape', 'star_beast', 'yunmeng_jiao', 'vein_crawler', 'jianling', 'bixi', 'shiyong', 'jy_leopard', 'baize', 'xiezhi', 'sea_snake', 'reef_crab', 'drowned', 'ghost_captain', 'shen', 'shen_ghost', 'shark', 'kui', 'walk_tree', 'bone_fish', 'sunk_armor', 'tian_du', 'du_mu', 'xing_hai', 'shi_lei', 'lei_mang', 'lei_shou']);

/** Props that flicker or sway (repainted as they go); the rest are still. */
export const LIVE_PROPS = new Set(['campfire', 'ginseng', 'wisp']);

const POSES = new Set(['sit', 'sweep', 'fish', 'drink', 'sword', 'tell', 'gong', 'stagger', 'lantern']);

/**
 * How someone going about their day stands: a person from peopleInWorld
 * (act, moving, inside) or a passer-by. At home, they come to the door —
 * with a lamp, at night.
 */
export function poseOf(p, night) {
  if (p.moving) return p.act === 'stagger' ? 'stagger' : 'stand';
  if (p.inside) return night ? 'lantern' : 'stand';
  return POSES.has(p.act) ? p.act : 'stand';
}

/**
 * (3.1) The clock the people about breathe, sweep and beat their gongs by: it stops when the whole street does
 * (world/twice.js), and goes on from where it stopped. → (t, stopped) → their time
 */
export function ownTime() {
  let lag = 0;
  let since = null;
  return (t, stopped) => {
    if (stopped) since ??= t;
    else if (since !== null) {
      lag += t - since;
      since = null;
    }
    return (since ?? t) - lag;
  };
}

/** Break a line of speech into short lines: at a pause if one comes, else at about `n` characters. */
function wrap(text, n) {
  const chars = [...text];
  const out = [];
  let line = '';
  chars.forEach((ch, k) => {
    line += ch;
    const next = chars[k + 1];
    const pause = '，。！？、'.includes(ch) || (ch === '—' && next !== '—');
    if (next && ((pause && line.length >= 3) || line.length >= n + 2)) {
      out.push(line);
      line = '';
    }
  });
  if (line) {
    // a lone mark goes back on the line before
    if (out.length && /^[，。！？、—…」]+$/.test(line)) out[out.length - 1] += line;
    else out.push(line);
  }
  return out.slice(0, 3);
}

/**
 * A speech bubble whose tail points down at (x, y): what someone is saying.
 * size is the font size in the context's units.
 */
/**
 * (1.0) Someone flying a sword high overhead (world/skylanes.js): by day a streak of light, its head
 * bright, going the way (ang, on the screen) it flies; by night only a lamp, and a faint trail.
 */
export function drawSwordLight(ctx, ang, night) {
  ctx.save();
  ctx.translate(0, -26);
  ctx.rotate(ang);
  ctx.lineCap = 'round';
  if (!night) {
    // (by day, on pale ground: a blue haze about the light, so it shows)
    const halo = ctx.createLinearGradient(-30, 0, 0, 0);
    halo.addColorStop(0, 'rgba(80,150,235,0)');
    halo.addColorStop(1, 'rgba(80,150,235,0.5)');
    ctx.strokeStyle = halo;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(0, 0);
    ctx.stroke();
  }
  const g = ctx.createLinearGradient(-30, 0, 0, 0);
  g.addColorStop(0, night ? 'rgba(255,200,120,0)' : 'rgba(200,232,255,0)');
  g.addColorStop(1, night ? 'rgba(255,214,150,0.5)' : 'rgba(255,255,255,1)');
  ctx.strokeStyle = g;
  ctx.lineWidth = night ? 1.4 : 2.4;
  ctx.beginPath();
  ctx.moveTo(night ? -18 : -30, 0);
  ctx.lineTo(0, 0);
  ctx.stroke();
  const r = ctx.createRadialGradient(0, 0, 0, 0, 0, night ? 5 : 3.6);
  r.addColorStop(0, night ? 'rgba(255,236,190,1)' : 'rgba(255,255,255,1)');
  r.addColorStop(1, night ? 'rgba(255,190,110,0)' : 'rgba(210,236,255,0)');
  ctx.fillStyle = r;
  ctx.beginPath();
  ctx.arc(0, 0, night ? 5 : 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSpeech(ctx, x, y, text, { font, size = 11, alpha = 1 } = {}) {
  const lines = wrap(text, 9);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `500 ${size}px ${font}`;
  const pad = size * 0.55;
  const lh = size * 1.25;
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + pad * 2;
  const h = lh * lines.length + pad * 1.1;
  const x0 = x - w / 2;
  const y0 = y - size * 0.6 - h;
  const r = size * 0.5;
  ctx.fillStyle = 'rgba(250,246,236,0.94)';
  ctx.strokeStyle = 'rgba(35,32,27,0.5)';
  ctx.lineWidth = size * 0.08;
  ctx.beginPath();
  ctx.moveTo(x0 + r, y0);
  ctx.arcTo(x0 + w, y0, x0 + w, y0 + h, r);
  ctx.arcTo(x0 + w, y0 + h, x0, y0 + h, r);
  ctx.lineTo(x + size * 0.35, y0 + h);
  ctx.lineTo(x, y);
  ctx.lineTo(x - size * 0.15, y0 + h);
  ctx.arcTo(x0, y0 + h, x0, y0, r);
  ctx.arcTo(x0, y0, x0 + w, y0, r);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(35,32,27,0.92)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((l, k) => ctx.fillText(l, x, y0 + pad * 0.55 + lh * (k + 0.5)));
  ctx.restore();
}

/** Draw one actor of a scene (or a wild creature) with its foot at (0, 0). */
export function drawActor(ctx, ac, { t = 0, alpha = 1, back = false, look = null } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (ac.a === 'person') drawPose(ctx, look || lookOf(ac.look), ac.pose || 'stand', { t: t + (ac.n || 0) * 0.7, face: ac.face || 1, moving: !!ac.moving, back });
  else if (ac.a === 'beast') drawBeast(ctx, ac.beast, { t: t + (ac.n || 0), face: ac.face || 1, moving: !!ac.moving, fly: ac.fly || 0 });
  else drawProp(ctx, ac.prop, { t: t + (ac.n || 0) * 1.3, face: ac.face || 1 });
  ctx.restore();
}

/** A line with ink round it, for the things people hold. */
function rod(c, col, w, ...pts) {
  for (const [lw, st] of [[w + 0.8, rgba(INK, 0.85)], [w, col]]) {
    c.strokeStyle = st;
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (const q of pts.slice(1)) q.length === 2 ? c.lineTo(q[0], q[1]) : c.quadraticCurveTo(q[0], q[1], q[2], q[3]);
    c.stroke();
  }
}
const WOODEN = 'rgba(132,92,58,1)';

/** What each pose holds, and where the hands go ((3.1) as if facing right: person.js turns it). */
const DOING = {
  drink: (t) => {
    const up = Math.max(0, Math.sin(t * 0.8)) ** 3;
    const near = [5.6 - up * 1.4, -11 - up * 5.4];
    return {
      near,
      held: (c) => {
        c.fillStyle = 'rgba(232,228,214,1)';
        c.strokeStyle = rgba(INK, 0.75);
        c.lineWidth = 0.4;
        c.beginPath();
        c.moveTo(near[0] - 0.8, near[1] - 2.6);
        c.lineTo(near[0] + 3, near[1] - 2.6);
        c.quadraticCurveTo(near[0] + 2.8, near[1] + 0.6, near[0] + 1.1, near[1] + 0.6);
        c.quadraticCurveTo(near[0] - 0.6, near[1] + 0.6, near[0] - 0.8, near[1] - 2.6);
        c.fill();
        c.stroke();
      },
    };
  },
  stagger: () => ({
    near: [7.4, -15],
    held: (c) => {
      c.fillStyle = 'rgba(206,156,74,1)';
      c.strokeStyle = rgba(INK, 0.75);
      c.lineWidth = 0.45;
      c.beginPath();
      c.ellipse(7.8, -10.4, 3, 2.8, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.beginPath();
      c.ellipse(7.6, -14, 1.9, 1.8, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      rod(c, 'rgba(180,56,46,1)', 0.7, [5.9, -12.4], [9.4, -12.4]);
    },
  }),
  fish: (t) => ({
    near: [6.6, -9.6],
    far: [3.6, -8.2],
    held: (c) => {
      rod(c, 'rgba(150,120,74,1)', 0.8, [1.6, -7.4], [16, -16, 27, -27]);
      c.strokeStyle = 'rgba(240,240,236,0.75)';
      c.lineWidth = 0.35;
      c.beginPath();
      c.moveTo(27, -27);
      c.quadraticCurveTo(28.4, -14, 27.6, -2 + Math.sin(t * 1.2));
      c.stroke();
      c.fillStyle = 'rgba(204,58,48,1)';
      c.beginPath();
      c.arc(27.6, -2 + Math.sin(t * 1.2), 0.9, 0, Math.PI * 2);
      c.fill();
    },
  }),
  wave: (t) => ({ near: [8.6 + Math.sin(t * 6) * 1.7, -33] }),
  sweep: (t) => {
    const sw = Math.sin(t * 3) * 3.4;
    return {
      near: [6.4 + sw * 0.25, -18],
      far: [3.4 + sw * 0.4, -12.6],
      held: (c) => {
        rod(c, WOODEN, 0.9, [5.4 - sw * 0.1, -23], [10.6 + sw, -3.6]);
        c.fillStyle = 'rgba(198,166,102,1)';
        c.strokeStyle = rgba(INK, 0.7);
        c.lineWidth = 0.45;
        c.beginPath();
        c.moveTo(9.6 + sw, -4.4);
        c.lineTo(11.6 + sw, -3.8);
        c.quadraticCurveTo(14.4 + sw * 1.2, -1.4, 15 + sw * 1.3, 0.9);
        c.lineTo(8 + sw * 1.3, 1);
        c.quadraticCurveTo(8.4 + sw, -2, 9.6 + sw, -4.4);
        c.fill();
        c.stroke();
        c.strokeStyle = 'rgba(120,90,48,0.8)';
        c.lineWidth = 0.35;
        c.beginPath();
        for (const x of [9.4, 11.2, 13]) {
          c.moveTo(10.6 + sw, -3.4);
          c.lineTo(x + sw * 1.3, 0.6);
        }
        c.stroke();
      },
    };
  },
  tell: (t) => {
    // a folding fan, flicked open and shut as the story goes
    const open = 0.5 + 0.5 * Math.sin(t * 2.2);
    const span = 0.25 + open * 1.5;
    return {
      near: [7.6, -19.5],
      held: (c) => {
        const base = -Math.PI / 2 + 0.7 - span * 0.6;
        c.fillStyle = 'rgba(246,238,218,1)';
        c.strokeStyle = rgba(INK, 0.75);
        c.lineWidth = 0.45;
        c.beginPath();
        c.moveTo(7.6, -19.5);
        c.arc(7.6, -19.5, 8.4, base, base + span);
        c.closePath();
        c.fill();
        c.stroke();
        c.strokeStyle = 'rgba(120,96,70,0.6)';
        c.lineWidth = 0.28;
        c.beginPath();
        for (let k = 1; k < 5; k++) {
          c.moveTo(7.6, -19.5);
          c.lineTo(7.6 + Math.cos(base + (span * k) / 5) * 8.4, -19.5 + Math.sin(base + (span * k) / 5) * 8.4);
        }
        c.stroke();
      },
    };
  },
};
/** A lantern on a stick, held out before them. */
const lantern = (t) => (c) => {
  rod(c, WOODEN, 0.8, [6.4, -17.4], [13, -23.4]);
  const w = Math.sin(t * 2.1) * 0.5;
  c.strokeStyle = rgba(INK, 0.8);
  c.lineWidth = 0.35;
  c.beginPath();
  c.moveTo(13, -23.4);
  c.lineTo(13 + w, -20.4);
  c.stroke();
  const g = c.createRadialGradient(13 + w, -16.6, 0, 13 + w, -16.6, 9);
  g.addColorStop(0, 'rgba(255,206,120,0.55)');
  g.addColorStop(1, 'rgba(255,190,100,0)');
  c.fillStyle = g;
  c.fillRect(4 + w, -26, 18, 18);
  c.fillStyle = 'rgba(250,186,92,1)';
  c.strokeStyle = 'rgba(140,52,34,1)';
  c.lineWidth = 0.5;
  c.beginPath();
  c.ellipse(13 + w, -16.8, 2.9, 3.5, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = 'rgba(255,238,190,0.95)';
  c.beginPath();
  c.ellipse(13 + w, -16.4, 1.4, 2, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(150,58,40,1)';
  c.fillRect(11.4 + w, -20.8, 3.2, 0.9);
  c.fillRect(11.4 + w, -13.8, 3.2, 0.9);
};

/** A person in some pose: stand, sit, kneel, lie, wave, sword, fight, sweep, fish, lantern, drink. */
export function drawPose(ctx, look, pose, { t = 0, face = 1, moving = false, back = false } = {}) {
  const k = look.child ? 0.7 : look.big ? 1.1 : 1;
  switch (pose) {
    case 'sit':
      return drawPerson(ctx, 0, 0, look, { t, face, sit: true });
    case 'drink':
    case 'fish':
      return drawPerson(ctx, 0, 0, look, { t, face, sit: true, ...DOING[pose](t) });
    case 'kneel':
    case 'lie':
      groundShadow(ctx, 0, 0, pose === 'lie' ? 14 : 9, 2.6);
      ctx.save();
      ctx.scale(k, k);
      (pose === 'lie' ? paintLying : paintKneeling)(ctx, look, { t, face });
      ctx.restore();
      return;
    case 'stagger':
      // one too many: the whole man sways from the feet up, a gourd in hand
      ctx.save();
      ctx.rotate(Math.sin(t * 1.7) * 0.13);
      drawPerson(ctx, 0, 0, look, { t, face, moving, ...DOING.stagger() });
      ctx.restore();
      return;
    case 'sword':
    case 'fight': {
      // blade in hand: on guard; or at it, blow after blow
      const arm = armOf(look.arm || 'qinggang_sword');
      const f = (t * 0.8) % 1;
      const style = Math.floor(t * 0.8) % 2 ? 'up' : 'down';
      const P = pose === 'sword' ? guardPose(arm, t) : f < 0.35 ? raisedPose(arm, f / 0.35, t, style) : f < 0.45 ? swingPose(arm, (f - 0.35) / 0.1, 0, style, t) : swingPose(arm, 1, (f - 0.45) / 0.4, style, t);
      drawPerson(ctx, 0, 0, look.sword ? drawnOf(look) : look, { t, face, moving, ...P, held: (c) => paintArm(c, arm, P, { t }) });
      if (pose === 'fight' && f > 0.42 && f < 0.6) {
        // the flash of a blow
        const a = 1 - (f - 0.42) / 0.18;
        ctx.strokeStyle = `rgba(255,250,226,${0.9 * a})`;
        ctx.lineWidth = 2.2 * a;
        ctx.beginPath();
        if (face > 0) ctx.arc(4, -20, 23, -1.15, 0.62);
        else ctx.arc(-4, -20, 23, Math.PI - 0.62, Math.PI + 1.15);
        ctx.stroke();
      }
      return;
    }
    case 'gong': {
      // the watchman's bamboo clapper, struck now and then; the lantern in the other hand
      const hit = Math.sin(t * 1.3) > 0.93;
      drawPerson(ctx, 0, 0, look, { t, face, moving, near: [6.4, -17.4], far: [-7.4, -16], held: lantern(t) });
      ctx.save();
      ctx.scale(face, 1);
      ctx.fillStyle = 'rgba(190,150,84,1)';
      ctx.strokeStyle = rgba(INK, 0.8);
      ctx.lineWidth = 0.45;
      ctx.beginPath();
      ctx.rect(-10.4, -20.4, 3, 7);
      ctx.fill();
      ctx.stroke();
      rod(ctx, WOODEN, 0.8, [-5.4, -14.6], [hit ? -7.6 : -5.8, hit ? -17.6 : -21]);
      if (hit) {
        ctx.strokeStyle = 'rgba(80,70,60,0.7)';
        ctx.lineWidth = 0.55;
        for (const a of [-0.5, 0, 0.5]) {
          ctx.beginPath();
          ctx.moveTo(-12.4 - Math.cos(a) * 1.4, -17 + Math.sin(a) * 2.4);
          ctx.lineTo(-13.4 - Math.cos(a) * 4, -17 + Math.sin(a) * 5);
          ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }
    case 'lantern':
      return drawPerson(ctx, 0, 0, look, { t, face, moving, near: [6.4, -17.4], held: lantern(t) });
    default:
      break;
  }
  const D = DOING[pose];
  drawPerson(ctx, 0, 0, look, { t, face, moving, back: back && !D, ...(D ? D(t) : {}) });
}

/** The same look with the blade (or the bow) in hand: only the sheath left on the back. */
const drawn = new WeakMap();
export function drawnOf(look) {
  if (!drawn.has(look)) drawn.set(look, { ...look, drawn: true });
  return drawn.get(look);
}

// ── creatures ──

/** A creature: the hostile ones from figures.js, and the wildlife. fly: 0 on the ground … 1 up and away. */
export function drawBeast(ctx, kind, { t = 0, face = 1, moving = false, fly = 0 } = {}) {
  if (kind === 'wolf' || kind === 'snake' || kind === 'bandit' || kind === 'ghost') return drawMob(ctx, kind, 0, 0, { t, face, moving });
  ctx.save();
  if (!fly) groundShadow(ctx, 0, 0, kind === 'camel' ? 14 : kind === 'deer' || kind === 'spirit_deer' || kind === 'fox_trapped' ? 11 : 6, 2);
  ctx.scale(face, 1);
  switch (kind) {
    case 'fox':
      fox(ctx, t, moving);
      break;
    case 'redfox':
      fox(ctx, t, moving, { red: true, lantern: false });
      break;
    case 'fox_trapped':
      trappedFox(ctx, t);
      break;
    case 'deer':
    case 'spirit_deer':
      deer(ctx, t, moving, kind === 'spirit_deer');
      break;
    case 'rabbit':
      rabbit(ctx, t, moving);
      break;
    case 'crane':
    case 'egret':
      wader(ctx, t, moving, fly, kind === 'crane');
      break;
    case 'crow':
      crow(ctx, t, fly);
      break;
    case 'camel':
      camel(ctx, t, moving);
      break;
    default:
      break;
  }
  ctx.restore();
}

/** A camel of the caravans (月泉): two humps, a long curved neck, knobbed knees; it chews, and its head nods as it walks. */
function camel(ctx, t, moving) {
  const ph = moving ? Math.sin(t * 6) : 0;
  const nod = moving ? Math.sin(t * 6) * 1.2 : Math.sin(t * 0.8) * 0.6;
  const coat = 'rgba(178,140,92,1)';
  ctx.lineCap = 'round';
  // the far legs, then the near
  ctx.strokeStyle = 'rgba(140,108,70,1)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, -14);
  ctx.lineTo(-6 - ph * 3, 0);
  ctx.moveTo(6, -14);
  ctx.lineTo(7 + ph * 3, 0);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,124,82,1)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-5, -14);
  ctx.lineTo(-4 + ph * 3, -6);
  ctx.lineTo(-4 + ph * 3.4, 0);
  ctx.moveTo(8, -14);
  ctx.lineTo(9 - ph * 3, -6);
  ctx.lineTo(9 - ph * 3.4, 0);
  ctx.stroke();
  // the body and the two humps
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(1, -17, 12, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const hx of [-4.5, 4.5]) {
    ctx.beginPath();
    ctx.ellipse(hx, -21.5, 3.6, 4.4, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.strokeStyle = rgba(INK, 0.7);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.ellipse(1, -17, 12, 5.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  // the neck curving down and up to the head
  ctx.strokeStyle = coat;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(11, -18);
  ctx.quadraticCurveTo(17, -16 + nod, 17, -26 + nod);
  ctx.stroke();
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(19.5, -27 + nod, 4, 2.2, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.7);
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.fillStyle = rgba(INK, 0.9);
  ctx.fillRect(18.6, -28.6 + nod, 1, 0.9);
  // a pack and a little bell under the neck
  ctx.fillStyle = 'rgba(150,52,40,0.95)';
  ctx.fillRect(-3, -20, 7, 3.2);
  ctx.fillStyle = 'rgba(206,166,82,1)';
  ctx.beginPath();
  ctx.arc(14.5, -15 + nod * 0.5, 1, 0, Math.PI * 2);
  ctx.fill();
  // the tail
  ctx.strokeStyle = 'rgba(120,92,60,1)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-11, -18);
  ctx.quadraticCurveTo(-13, -14, -12.5, -11);
  ctx.stroke();
}

/**
 * A fox. The white one of the shrine carries a little lantern burning blue;
 * a common fox of the fields is red and carries nothing.
 */
function fox(ctx, t, moving, { red = false, lantern = true } = {}) {
  const ph = moving ? Math.sin(t * 13) : 0;
  ctx.strokeStyle = red ? 'rgba(150,84,46,1)' : 'rgba(236,236,232,1)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-5, -5);
  ctx.lineTo(-5 + ph * 2.4, 0);
  ctx.moveTo(4, -5);
  ctx.lineTo(4 - ph * 2.4, 0);
  ctx.stroke();
  ctx.fillStyle = red ? 'rgba(196,112,60,1)' : 'rgba(246,244,240,1)';
  ctx.beginPath();
  ctx.ellipse(0, -7.5, 8, 3.8, -0.05, 0, Math.PI * 2);
  ctx.fill();
  // the tail, full (and white-tipped, on a red one)
  ctx.beginPath();
  ctx.moveTo(-7, -8);
  ctx.quadraticCurveTo(-16, -14 + Math.sin(t * 3) * 2, -15, -4);
  ctx.quadraticCurveTo(-11, -6, -7, -6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -10);
  ctx.lineTo(13, -9);
  ctx.lineTo(7, -5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(7, -10);
  ctx.lineTo(8, -15);
  ctx.lineTo(10, -10);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.5);
  ctx.lineWidth = 0.6;
  ctx.stroke();
  if (red) {
    ctx.fillStyle = 'rgba(244,240,232,1)';
    ctx.beginPath();
    ctx.ellipse(-15, -5, 2.2, 1.6, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = red ? 'rgba(30,24,20,1)' : 'rgba(200,40,40,1)';
  ctx.fillRect(9.5, -9.4, 1, 0.8);
  if (!lantern) return;
  // a little lantern in its mouth, burning blue
  ctx.strokeStyle = rgba(INK, 0.6);
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.moveTo(12, -8);
  ctx.lineTo(13, -4);
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,180,255,1)';
  ctx.beginPath();
  ctx.ellipse(13, -2.5, 1.8, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function trappedFox(ctx, t) {
  // lying on its side, a hind leg in the iron jaws; it breathes, and watches you
  const breath = Math.sin(t * 2) * 0.4;
  ctx.fillStyle = 'rgba(246,244,240,1)';
  ctx.strokeStyle = rgba(INK, 0.45);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.ellipse(0, -4, 8.5, 3.4 + breath, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-7, -5);
  ctx.quadraticCurveTo(-15, -8, -14, -1);
  ctx.quadraticCurveTo(-10, -2, -7, -3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -7);
  ctx.lineTo(13, -5);
  ctx.lineTo(7, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(7, -7);
  ctx.lineTo(8, -11);
  ctx.lineTo(10, -6.5);
  ctx.fill();
  ctx.fillStyle = 'rgba(200,40,40,1)';
  ctx.fillRect(9.5, -5.6, 1, 0.8);
  // blood on the white
  ctx.fillStyle = 'rgba(160,30,26,0.75)';
  ctx.beginPath();
  ctx.ellipse(-6, -2, 2.6, 1.2, 0.3, 0, Math.PI * 2);
  ctx.ellipse(-9, 0.5, 1.4, 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
}

function deer(ctx, t, moving, spirit) {
  const ph = moving ? Math.sin(t * 12) : 0;
  const body = spirit ? 'rgba(232,240,236,1)' : 'rgba(168,124,82,1)';
  ctx.strokeStyle = spirit ? 'rgba(210,226,220,1)' : 'rgba(120,88,58,1)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (const [x, s] of [[-6, 1], [-4, -1], [5, 1], [7, -1]]) {
    ctx.moveTo(x, -10);
    ctx.lineTo(x + ph * 3 * s, 0);
  }
  ctx.stroke();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, -12, 10, 4.6, -0.05, 0, Math.PI * 2);
  ctx.fill();
  // neck and head (grazing when still)
  const graze = moving ? 0 : (Math.sin(t * 0.6) > 0.3 ? 1 : 0);
  ctx.beginPath();
  ctx.moveTo(7, -14);
  ctx.lineTo(10, graze ? -8 : -21);
  ctx.lineTo(13, graze ? -6 : -20);
  ctx.lineTo(10, -12);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(12, graze ? -5 : -22, 3.4, 2, 0.3, 0, Math.PI * 2);
  ctx.fill();
  if (!graze) {
    ctx.strokeStyle = spirit ? 'rgba(200,230,210,1)' : 'rgba(96,72,48,1)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(10, -24);
    ctx.lineTo(8, -30);
    ctx.lineTo(6, -32);
    ctx.moveTo(8, -30);
    ctx.lineTo(10, -33);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(250,250,246,0.9)';
  for (const [x, y] of [[-3, -13], [1, -14], [4, -12]]) {
    ctx.beginPath();
    ctx.arc(x, y, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (spirit) {
    const g = ctx.createRadialGradient(0, -14, 1, 0, -14, 20);
    g.addColorStop(0, `rgba(200,255,230,${0.25 + 0.1 * Math.sin(t * 2)})`);
    g.addColorStop(1, 'rgba(200,255,230,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-20, -34, 40, 40);
  }
}

function rabbit(ctx, t, moving) {
  const hop = moving ? Math.abs(Math.sin(t * 10)) * 4 : 0;
  ctx.fillStyle = 'rgba(176,158,134,1)';
  ctx.beginPath();
  ctx.ellipse(0, -3.5 - hop, 4.4, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(3.6, -6 - hop, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(3.4, -10 - hop, 0.8, 2.6, 0.2, 0, Math.PI * 2);
  ctx.ellipse(4.6, -10 - hop, 0.8, 2.6, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(250,248,244,1)';
  ctx.beginPath();
  ctx.arc(-4.4, -3.8 - hop, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

function wader(ctx, t, moving, fly, crane) {
  const white = 'rgba(250,250,248,1)';
  if (fly > 0) {
    // up and away, wings beating
    const up = -10 - fly * 40;
    const beat = Math.sin(t * 9);
    ctx.fillStyle = white;
    ctx.beginPath();
    ctx.ellipse(0, up, 7, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-3, up);
    ctx.quadraticCurveTo(-8, up - 10 * beat, -16, up - 6 * beat);
    ctx.lineTo(-2, up + 1);
    ctx.moveTo(3, up);
    ctx.quadraticCurveTo(0, up - 12 * beat, -6, up - 10 * beat);
    ctx.lineTo(4, up + 1);
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.6);
    ctx.lineWidth = 0.6;
    ctx.stroke();
    return;
  }
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-1, -9);
  ctx.lineTo(-1 + (moving ? Math.sin(t * 6) * 2 : 0), 0);
  ctx.moveTo(1, -9);
  ctx.lineTo(1.5, 0);
  ctx.stroke();
  ctx.fillStyle = white;
  ctx.beginPath();
  ctx.ellipse(0, -12, 6, 3.4, -0.2, 0, Math.PI * 2);
  ctx.fill();
  const peck = !moving && Math.sin(t * 0.8) > 0.6;
  ctx.strokeStyle = white;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(4, -13);
  ctx.quadraticCurveTo(7, peck ? -10 : -19, 6, peck ? -6 : -22);
  ctx.stroke();
  ctx.strokeStyle = rgba(INK, 0.9);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(6, peck ? -6 : -22);
  ctx.lineTo(10, peck ? -3 : -21);
  ctx.stroke();
  if (crane) {
    ctx.fillStyle = 'rgba(190,40,34,1)';
    ctx.beginPath();
    ctx.arc(6, peck ? -6.5 : -22.5, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(INK, 0.9);
    ctx.beginPath();
    ctx.ellipse(-4, -11, 3, 1.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function crow(ctx, t, fly) {
  const up = fly ? -6 - fly * 46 : 0;
  ctx.fillStyle = rgba(INK, 0.95);
  if (fly) {
    const beat = Math.sin(t * 12);
    ctx.beginPath();
    ctx.ellipse(0, up, 4, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-1, up);
    ctx.quadraticCurveTo(-5, up - 6 * beat, -10, up - 3 * beat);
    ctx.lineTo(0, up + 1);
    ctx.moveTo(1, up);
    ctx.quadraticCurveTo(5, up - 6 * beat, 10, up - 3 * beat);
    ctx.lineTo(0, up + 1);
    ctx.fill();
    return;
  }
  const hop = Math.max(0, Math.sin(t * 2.3)) > 0.95 ? 2 : 0;
  ctx.beginPath();
  ctx.ellipse(0, -4 - hop, 4, 2.6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(3.4, -6.4 - hop, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-3, -4 - hop);
  ctx.lineTo(-7, -2 - hop);
  ctx.lineTo(-3, -2.5 - hop);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.9);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(4.8, -6.6 - hop);
  ctx.lineTo(7, -6 - hop);
  ctx.stroke();
}

// ── props ──

/** Things that stand in scenes: a roadside canopy, a mule, crates, a carrying pole, a hut, a ginseng… */
export function drawProp(ctx, kind, { t = 0, face = 1 } = {}) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (kind) {
    case 'canopy': {
      ctx.strokeStyle = rgba(WOOD, 1);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const x of [-18, 18]) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, -24);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(176,150,100,0.97)';
      ctx.beginPath();
      ctx.moveTo(-23, -22);
      ctx.lineTo(23, -22);
      ctx.lineTo(20, -30);
      ctx.lineTo(-20, -30);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.6);
      ctx.lineWidth = 0.6;
      ctx.stroke();
      return;
    }
    case 'mule': {
      groundShadow(ctx, 0, 0, 12, 2.6);
      ctx.save();
      ctx.scale(-face, 1);
      ctx.strokeStyle = 'rgba(80,70,60,1)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (const x of [-7, -4, 5, 8]) {
        ctx.moveTo(x, -9);
        ctx.lineTo(x, 0);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(110,98,86,1)';
      ctx.beginPath();
      ctx.ellipse(0, -12, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(8, -14);
      ctx.lineTo(13, -20);
      ctx.lineTo(16, -18);
      ctx.lineTo(11, -11);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(15, -18, 3.6, 2.2, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(13, -21);
      ctx.lineTo(12, -26);
      ctx.lineTo(14.5, -21);
      ctx.fill();
      // the load
      ctx.fillStyle = 'rgba(150,118,80,1)';
      ctx.fillRect(-7, -22, 6, 8);
      ctx.fillRect(0, -22, 6, 8);
      ctx.strokeStyle = rgba(INK, 0.6);
      ctx.lineWidth = 0.6;
      ctx.strokeRect(-7, -22, 6, 8);
      ctx.strokeRect(0, -22, 6, 8);
      ctx.restore();
      return;
    }
    case 'crates': {
      for (const [x, y, w, h] of [[-8, 0, 12, 9], [4, 0, 10, 8], [-3, -9, 10, 8]]) {
        ctx.fillStyle = 'rgba(146,112,74,1)';
        ctx.fillRect(x, y - h, w, h);
        ctx.strokeStyle = rgba(INK, 0.6);
        ctx.lineWidth = 0.6;
        ctx.strokeRect(x, y - h, w, h);
        ctx.beginPath();
        ctx.moveTo(x, y - h);
        ctx.lineTo(x + w, y);
        ctx.stroke();
      }
      return;
    }
    case 'pole': {
      ctx.strokeStyle = rgba(WOOD, 1);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-14, -2);
      ctx.lineTo(14, -1);
      ctx.stroke();
      ctx.fillStyle = 'rgba(150,130,94,1)';
      for (const x of [-14, 14]) {
        ctx.beginPath();
        ctx.ellipse(x, -2, 4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    case 'hut': {
      ctx.fillStyle = 'rgba(196,172,130,1)';
      ctx.fillRect(-20, -18, 40, 18);
      ctx.strokeStyle = rgba(INK, 0.6);
      ctx.lineWidth = 0.7;
      ctx.strokeRect(-20, -18, 40, 18);
      ctx.fillStyle = 'rgba(60,46,34,1)';
      ctx.fillRect(-4, -12, 8, 12);
      ctx.fillStyle = 'rgba(182,154,100,1)';
      ctx.beginPath();
      ctx.moveTo(-26, -16);
      ctx.lineTo(0, -34);
      ctx.lineTo(26, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }
    case 'ginseng': {
      ctx.strokeStyle = 'rgba(70,120,80,1)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + (i - 1) * 0.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(Math.cos(a) * 5, -6, Math.cos(a) * 8, -10 + Math.abs(i - 1) * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(80,140,90,1)';
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 8, -10 + Math.abs(i - 1) * 2, 3, 1.6, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(190,50,44,1)';
      for (const [x, y] of [[0, -14], [-1.5, -12.5], [1.5, -12.8]]) {
        ctx.beginPath();
        ctx.arc(x, y, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      const g = ctx.createRadialGradient(0, -8, 1, 0, -8, 14);
      g.addColorStop(0, `rgba(255,200,180,${0.25 + 0.15 * Math.sin(t * 3)})`);
      g.addColorStop(1, 'rgba(255,200,180,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-14, -22, 28, 28);
      return;
    }
    case 'campfire': {
      for (let a = 0; a < Math.PI * 2; a += 0.9) {
        ctx.fillStyle = 'rgba(150,146,138,1)';
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 6, Math.sin(a) * 2.4, 1.8, 1.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const f = Math.sin(t * 9) * 1.2;
      ctx.fillStyle = 'rgba(240,140,50,0.95)';
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.quadraticCurveTo(-3, -6, f, -11);
      ctx.quadraticCurveTo(3, -5, 4, 0);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,220,120,0.95)';
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.quadraticCurveTo(-1, -4, f * 0.6, -7);
      ctx.quadraticCurveTo(2, -3, 2, 0);
      ctx.fill();
      return;
    }
    case 'basket': {
      ctx.fillStyle = 'rgba(176,146,92,1)';
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(6, -8);
      ctx.lineTo(4.5, 0);
      ctx.lineTo(-4.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.5);
      ctx.lineWidth = 0.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(90,140,90,1)';
      ctx.beginPath();
      ctx.ellipse(0, -8.5, 5, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    case 'mat': {
      ctx.fillStyle = 'rgba(176,156,120,1)';
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.lineTo(11, -6);
      ctx.lineTo(-11, -6);
      ctx.closePath();
      ctx.fill();
      const goods = [[170, 80, 60], [200, 180, 120], [90, 120, 140], [120, 160, 110]];
      goods.forEach((c, i) => {
        ctx.fillStyle = rgba(c, 1);
        ctx.beginPath();
        ctx.ellipse(-8 + i * 5.4, -3.4, 1.8, 1.2, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      return;
    }
    case 'trap': {
      ctx.strokeStyle = 'rgba(110,104,96,1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, -2, 6, Math.PI, 0);
      ctx.stroke();
      for (let x = -5; x <= 5; x += 2.5) {
        ctx.beginPath();
        ctx.moveTo(x, -2);
        ctx.lineTo(x * 0.8, -6);
        ctx.stroke();
      }
      return;
    }
    case 'box': {
      ctx.fillStyle = 'rgba(120,92,62,1)';
      ctx.fillRect(-8, -9, 16, 9);
      ctx.strokeStyle = rgba(INK, 0.7);
      ctx.lineWidth = 0.7;
      ctx.strokeRect(-8, -9, 16, 9);
      ctx.fillStyle = 'rgba(200,170,90,1)';
      ctx.fillRect(-1.5, -6, 3, 3);
      return;
    }
    case 'sword': {
      // a sword laid on the ground, in its scabbard
      ctx.strokeStyle = 'rgba(70,58,46,1)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-12, -1.5);
      ctx.lineTo(8, -2.5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(190,160,90,1)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(8, -5);
      ctx.lineTo(8.5, 0);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(110,40,32,1)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(9, -2.6);
      ctx.lineTo(14, -2.9);
      ctx.stroke();
      return;
    }
    case 'wisp': {
      // a will-o'-the-wisp: a cold green flame, adrift at the height of a man's waist
      const y = -16 + Math.sin(t * 1.7) * 3;
      const g = ctx.createRadialGradient(0, y, 0, 0, y, 10);
      g.addColorStop(0, 'rgba(210,255,225,0.95)');
      g.addColorStop(0.4, 'rgba(110,220,170,0.55)');
      g.addColorStop(1, 'rgba(60,160,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(180,255,215,0.9)';
      ctx.beginPath();
      ctx.moveTo(-3, y + 2);
      ctx.quadraticCurveTo(Math.sin(t * 5) * 1.5, y - 9 - Math.sin(t * 6) * 2, 3, y + 2);
      ctx.quadraticCurveTo(0, y + 4, -3, y + 2);
      ctx.fill();
      return;
    }
    case 'drum': {
      ctx.fillStyle = 'rgba(160,50,40,1)';
      ctx.fillRect(-5, -10, 10, 10);
      ctx.fillStyle = 'rgba(230,214,180,1)';
      ctx.beginPath();
      ctx.ellipse(0, -10, 5, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    case 'cart': {
      ctx.fillStyle = 'rgba(140,104,68,1)';
      ctx.fillRect(-16, -14, 30, 7);
      ctx.strokeStyle = rgba(INK, 0.7);
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-16, -14, 30, 7);
      for (const x of [-10, 8]) {
        ctx.beginPath();
        ctx.arc(x, -5, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(14, -10);
      ctx.lineTo(26, -6);
      ctx.stroke();
      ctx.fillStyle = 'rgba(176,150,100,1)';
      ctx.fillRect(-14, -24, 24, 10);
      return;
    }
    default:
      break;
  }
}
