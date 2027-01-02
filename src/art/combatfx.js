// 即時戰鬥的畫: a fight as it looks, shared by the 3D world and the flat map.
//
//   paintBeast / paintHero — a beast or you, foot at (0, 0), in the pose of
//     what you are doing: gathering for a leap, in the air, swinging, casting,
//     stepping aside, taking a blow.
//   drawGroundMarks — what lies on the ground, drawn in world units: a beast's
//     coming blow (its mark filling as it gathers itself), where your spell
//     will go, whom you are after, scorch and dust.
//   drawCombatOverlay — what is in the air, drawn over everything: sword qi
//     and fireballs in flight, the flash of a blow, a burst, names, realms and
//     blood over the beasts, your shield, the numbers rising.
//
// Positions come through proj(x, y, up) and px is the size of one screen pixel
// in the drawing's own units.

import { drawPerson, drawWolf, drawSnake, drawGhost, drawInkHulk, LOOKS } from './figures.js';
import { drawBigBeast, drawPose, drawnOf, lookOf, sunkArmor } from './scenery.js';
import { armOf, guardPose, raisedPose, swingPose, castPose, dashPose, paintArm } from './arms.js';
import { INK, rgba } from './ink.js';
import { BEAST_MOVES } from '../content/moves.js';
import { SHENTONG } from '../content/shentong.js';
import { FAXIANG_FADE } from '../world/combat.js';
import { yuanPose } from './laoyuan.js';
import { nameTag, drawTags, drawPops } from './tags.js';
import { WHITE } from './wardrobe.js';

const RED = [168, 50, 42];
const JADE = [59, 106, 91];
const FIRE = [236, 120, 40];
const QI = [150, 225, 235];
/** Sword qi thrown at you: a colder, redder light than yours. */
const FOE_QI = [222, 96, 84];
const SOUL = [170, 200, 240];
const FOX = [110, 160, 255];
const GOLD = [214, 170, 70];
/** (2.1) How long a 法相 stands (content/shentong.js), for its fading in and out. */
const FAXIANG_LAST = SHENTONG.faxiang.last;

/** (2.1) 法相's figure: you, drawn into a canvas of its own (FIG_W × FIG_H of your units, feet FIG_FOOT down) and washed with gold. */
const FIG_W = 60;
const FIG_H = 58;
const FIG_FOOT = 52;
/** (its sway is slow: drawn afresh a step of this much of its time at a time, about fifteen times a second, not every frame) */
const FIG_STEP = 0.4 / 15;
let figCanvas = null;
let figKey = '';
function goldFigure(look, t, face, scale) {
  if (typeof document === 'undefined') return null;
  const W = Math.max(8, Math.ceil(FIG_W * scale));
  const H = Math.max(8, Math.ceil(FIG_H * scale));
  const step = Math.floor(t / FIG_STEP);
  const key = `${W}|${H}|${face}|${step}`;
  if (figCanvas && key === figKey) return figCanvas;
  figKey = key;
  const c = (figCanvas ||= document.createElement('canvas'));
  if (c.width !== W || c.height !== H) {
    c.width = W;
    c.height = H;
  }
  const g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.clearRect(0, 0, W, H);
  g.translate(W / 2, FIG_FOOT * scale);
  g.scale(scale, scale);
  drawPerson(g, 0, 0, look, { t: step * FIG_STEP, moving: false, face });
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  const wash = g.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, 'rgba(255,240,186,0.95)');
  wash.addColorStop(0.6, 'rgba(236,190,84,0.9)');
  wash.addColorStop(1, 'rgba(200,146,44,0.6)');
  g.fillStyle = wash;
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  return c;
}
/** (2.1) 法相's gold light about its head, drawn once for its size (and laid down at the strength of the moment). */
let glowCanvas = null;
function goldGlow(r) {
  if (typeof document === 'undefined') return null;
  const R = Math.max(4, Math.ceil(r));
  if (glowCanvas?.width === 2 * R) return glowCanvas;
  const c = (glowCanvas ||= document.createElement('canvas'));
  c.width = c.height = 2 * R;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(R, R, (4 / 70) * R, R, R, R);
  grd.addColorStop(0, rgba(GOLD, 0.32));
  grd.addColorStop(1, rgba(GOLD, 0));
  g.fillStyle = grd;
  g.fillRect(0, 0, 2 * R, 2 * R);
  return c;
}
const LEAF = [96, 168, 96];
const BLOOD = [176, 28, 36];
const VENOM = [96, 150, 60];
const DUST = [120, 100, 80];
const ICE = [170, 215, 245];
/** (2.1) The storm's white-blue (夔). */
const STORM = [196, 214, 255];
const WATER = [60, 120, 175];
const ICE_DEEP = [70, 130, 190];
/** 掌心雷: the white-blue of a bolt, and the blue round it. */
const BOLT = [214, 228, 255];
/** (1.3) 朱: the red of the brush on the night of the blood moon. */
const VERMILION = [196, 36, 30];
/** (2.3) 墟底's ink, black with the blue of deep water in it; and the silver of the 天河's last water. */
const MO = [20, 16, 28];
const SILVER = [200, 214, 238];
const BOLT_DEEP = [86, 118, 210];
/** (3.1) 雷紫白: the rings of thunder that come for 胡三娘. */
const THUNDER = [176, 156, 255];
const THUNDER_LIT = [238, 234, 255];
/** The light a move gathers into as you cast it. */
export const GLOW = { fire: FIRE, shield: [120, 170, 230], foeqi: FOE_QI, foxfire: FOX, mend: LEAF, iron: GOLD, sweep: GOLD, charge: GOLD, bloodqi: BLOOD, bloodring: BLOOD, blink: FOX, mirror: [246, 232, 170], bell: GOLD, feijian: QI, jianzhen: QI, vine: LEAF, frost: ICE, thunder: BOLT_DEEP, spikes: DUST, sandring: [196, 164, 110], sun: [250, 200, 90], icespike: ICE };
/** 西漠's: sand flung and whirled; the gold of a dead abbot's palm and beads; starlight from a stone guard's eyes. */
const SAND = [196, 164, 110];
const STAR = [196, 214, 255];
/** 北原's: snow, and the white-blue of ice through it. */
const SNOW = [238, 244, 250];

// ── figures ──

/**
 * How the people you fight look: 山賊 masked, 獨眼龍 big and patched; the rest by their kind's look (or the person they
 * are). blade: how long theirs is, if not the usual. unveil: the face wrapped up, until he goes all in.
 */
export const PEOPLE = {
  bandit: { look: { robe: [66, 54, 48], trim: [140, 46, 36], legs: [58, 50, 46], hair: 'bun', short: true, brow: 'fierce', mask: [44, 38, 42] }, weapon: 'chaidao' },
  bandit_chief: { look: { robe: [92, 62, 46], trim: [186, 146, 70], legs: [62, 48, 42], armor: [112, 84, 60], fur: [120, 98, 78], hair: 'bun', beard: 'short', big: true, short: true, patch: true, brow: 'fierce' }, weapon: 'iron_saber', blade: 22 },
  // 西漠: 沙盜 in sand-colored cloth, the faces veiled; 禿鷲 big, black-turbaned, a great curved blade (the veil torn off when he goes all in)
  sand_bandit: { look: { robe: [150, 122, 86], trim: [110, 62, 42], legs: [120, 98, 72], sash: [176, 72, 50], hair: 'turban', wrapCol: [206, 188, 152], veil: true, short: true, skin: [206, 164, 122], brow: 'fierce' }, weapon: 'sabre' },
  vulture: { look: { robe: [74, 58, 50], trim: [186, 142, 66], armor: [104, 78, 58], coat: [52, 42, 40], hair: 'turban', wrapCol: [50, 44, 44], veil: true, big: true, beard: 'short', skin: [196, 150, 110], brow: 'fierce' }, weapon: 'sabre', blade: 23, unveil: true },
  // (1.1) 謝家's livery, deep blue and gold: the guards, and the old man three hundred years in seclusion
  xie_guard: { look: { robe: [52, 62, 92], trim: [190, 154, 78], armor: [92, 100, 122], hair: 'cap', capCol: [44, 50, 72] }, weapon: 'iron_saber' },
  xie_ancestor: { look: { robe: [58, 66, 98], trim: [206, 170, 88], coat: [36, 42, 68], hair: 'topknot', crown: [214, 180, 96], beard: true, big: true, brow: 'fierce', sleeve: 'wide' }, weapon: 'kuishou_sword', blade: 23 },
  // (1.2) 天衍城: the 禁軍 in black with red at the throat; 欽天監's 星衛 in night-blue, stars in silver; 官道關's men plainer
  jinjun: { look: { robe: [52, 48, 52], trim: [176, 50, 40], armor: [74, 72, 78], sash: [176, 50, 40], hair: 'cap', capCol: [40, 36, 40], sword: true }, weapon: 'qinggang_sword' },
  xingwei: { look: { robe: [40, 50, 90], trim: [204, 210, 228], armor: [72, 84, 126], hair: 'bun', crown: [208, 216, 232], sword: true }, weapon: 'qinggang_sword' },
  guan_bing: { look: { robe: [104, 96, 78], trim: [156, 66, 44], armor: [132, 120, 96], hair: 'cap', capCol: [84, 74, 62], short: true }, weapon: 'iron_saber' },
  // (2.1) 鮫人礁's guards: armor of fish scale, the green-black of deep water; skin the pale of the sea's own; the hair long
  // and wet; a trident each
  jiaoren_wei: { look: { robe: [46, 84, 94], trim: [160, 206, 198], armor: [78, 128, 130], hair: 'long', hairCol: [26, 52, 58], skin: [196, 222, 216], short: true, legs: [38, 66, 74] }, weapon: 'trident' },
  // (the one who would not show their face)
  masked: { look: { robe: [70, 64, 66], trim: [44, 40, 46], legs: [54, 50, 54], hair: 'bun', short: true, brow: 'fierce', mask: [36, 34, 40] }, weapon: 'chaidao' },
  // ((3.1) those who had all been drawn as one man in black: each as who they are)
  thug: { look: { robe: [132, 100, 74], trim: [84, 58, 46], legs: [96, 84, 70], hair: 'bun', beard: 'short', short: true, sleeve: 'narrow', brow: 'fierce' }, weapon: 'fists' },
  blood_robe: { look: { robe: [92, 24, 34], trim: [44, 26, 34], coat: [140, 32, 42], hair: 'long', crown: [96, 40, 44], skin: [232, 214, 204], brow: 'fierce', eyes: [176, 28, 30], sleeve: 'wide' }, weapon: 'fists' },
  escort: { look: { robe: [104, 78, 58], trim: [196, 154, 92], legs: [72, 60, 52], armor: [132, 104, 76], hair: 'bun', beard: 'short', short: true, sash: [156, 60, 44] }, weapon: 'iron_saber' },
  fox_spirit: { look: LOOKS.hu_sanniang, weapon: 'fists' },
  fox_phantom: { look: LOOKS.hu_sanniang, weapon: 'fists' },
  jie_xiu: { look: { robe: [70, 56, 80], trim: [142, 46, 66], hair: 'bun', brow: 'fierce', mask: [42, 34, 48], sword: true, scabbard: [60, 40, 52] }, weapon: 'qinggang_sword' },
  gs_assassin: { look: { robe: [44, 44, 58], trim: [92, 88, 108], legs: [38, 38, 48], hair: 'bun', short: true, sleeve: 'narrow', brow: 'fierce', mask: [30, 28, 38], sword: true, scabbard: [40, 38, 50] }, weapon: 'qinggang_sword' },
  tj_disciple: { look: { robe: [232, 234, 238], trim: [92, 104, 130], skirt: [206, 212, 222], hair: 'bun', ribbon: [92, 104, 130], crown: [208, 214, 224], sword: true, scabbard: [92, 104, 130], brow: 'fierce' }, weapon: 'qinggang_sword' },
  sea_pirate: { look: { robe: [74, 104, 112], trim: [206, 160, 88], legs: [84, 76, 68], sash: [196, 84, 58], hair: 'wrap', wrapCol: [176, 56, 48], beard: 'short', short: true, sandals: true, skin: [214, 170, 130], brow: 'fierce' }, weapon: 'iron_saber' },
};
/** The face bared: the same look, once. */
for (const P of Object.values(PEOPLE)) if (P.unveil) P.bared = { ...P, look: { ...P.look, veil: false } };

/** (3.0) One whose sword is on his back with nothing over it has it in his hand when he fights. */
const IN_HAND = { bu_qiao: { ...LOOKS.bu_qiao, bare: false } };
/** (3.2) Flesh and blood, though they are of this fight only (world/yanfight.js): not thin, not washed, no haze about them. */
export const fleshly = (b) => !!(b.def.guarded || b.def.flesh);

/** (0.26) The 心魔 and its shadows: you, as you are drawn, holding what you hold — washed in ink. */
// ((2.3) and 墨色的你 at 歸墟's bottom, and its shadows: you, in ink, the same)
// ((2.3) and the other you, at night on land at 墨 9)
export const mirrorOf = (b) => b.kind === 'xinmo' || b.kind === 'xinmo_shade' || b.kind === 'moxin' || b.kind === 'moxin_shade' || b.kind === 'moxin_night';

/** Who a foe is to look at, and what is in their hand. */
export function personLook(b) {
  if (mirrorOf(b)) return { look: LOOKS.player, weapon: b.weaponSet || b.master?.weaponSet || 'qinggang_sword' };
  const P = PEOPLE[b.kind];
  if (P) return P.bared && b.enraged ? P.bared : P;
  return { look: (b.npcId && ((b.white && WHITE[b.npcId]) || IN_HAND[b.npcId] || LOOKS[b.npcId])) || lookOf(b.R.look || 'foe'), weapon: b.R.weapon || 'qinggang_sword' };
}

/**
 * A beast (or a person, or the dead), foot at (0, 0), in the pose of what it
 * is doing. tint: wash it red as a blow lands (cards only). pic: a picture
 * to paint in place of the drawing (an asset for its kind), posed the same.
 */
export function paintBeast(ctx, b, t, now, { tint = true, pic = null } = {}) {
  ctx.save();
  const st = b.state;
  const person = !!b.R.person;
  const spirit = !!b.K.spirit;
  let alpha = 1 - (b.fade || 0);
  // (a phantom is thin; what came up out of the ink is ink, all of it there)
  const ink = b.kind === 'zhumo_kui' || b.kind === 'zhumo_big';
  if (b.phantom && !ink && !fleshly(b)) alpha *= 0.8;
  ctx.globalAlpha *= alpha;
  const M = b.move ? BEAST_MOVES[b.move] : null;
  const p = st === 'windup' ? Math.min(1, b.st / (b.wind || 0.5)) : 0;
  if (st === 'dead') {
    // keels over onto its side (a person lies where he fell; the dead come apart and drift up)
    const k = Math.min(1, b.st / 0.35);
    if (spirit) {
      ctx.translate(0, -b.st * 16);
      ctx.scale(1 + b.st * 0.35, 1 - Math.min(0.5, b.st * 0.25));
    } else if (!person && !HEAPS.has(b.kind)) ctx.rotate(-b.face * 0.9 * k);
  } else if (st === 'windup') {
    // gathering itself: low and tense, a tremor running through it (a snake rears; a man sets his feet)
    if (b.kind === 'snake') ctx.scale(1 - 0.12 * p, 1 + 0.3 * p);
    else if (person || spirit) ctx.translate(-b.face * p * (M?.shape === 'fan' ? 2 : 0.6), 0);
    else {
      ctx.translate(Math.sin(now * 60) * 0.8 * p, 0);
      ctx.scale(1 + 0.07 * p, 1 - (M?.shape === 'leap' ? 0.18 : 0.09) * p);
    }
  } else if (st === 'leap') {
    // in the air (a man runs at you, low; a snake flies straight)
    const q = Math.min(1, (b.went || 0) / Math.max(1, b.len || 1));
    if (person) ctx.rotate(b.face * 0.18);
    else {
      ctx.translate(0, -Math.sin(q * Math.PI) * (b.kind === 'snake' ? 6 : 16));
      ctx.scale(1.14, 0.9);
    }
  } else if (st === 'hop') {
    ctx.translate(0, -Math.sin(Math.min(1, b.st / 0.26) * Math.PI) * 9);
  } else if (st === 'recover' && !person && !spirit) {
    ctx.scale(1.03, 0.94);
  } else if (st === 'howl' || st === 'roar' || (st === 'windup' && M?.shape === 'call' && !person)) {
    // head thrown back (a roar shakes it)
    ctx.rotate(-b.face * 0.2 * Math.min(1, b.st / 0.2));
    if (st === 'roar') ctx.translate(Math.sin(now * 50) * 0.7, 0);
  } else if (st === 'stun') {
    // reeling: a sway it cannot help
    ctx.rotate(Math.sin(now * 14) * 0.12);
  } else if (st === 'flinch') {
    // checked by a blow: thrown back on its heels a moment
    ctx.rotate(-b.face * 0.16 * (1 - Math.min(1, b.st / 0.16)));
  }
  // (0.20) a blow just landed: it gives a little, away from it, and comes back
  const struck = b.hitT !== undefined ? 1 - (now - b.hitT) / 0.14 : 0;
  if (struck > 0 && st !== 'dead') {
    ctx.translate(-b.face * 3.5 * struck, 0);
    // (a person is drawn thrown back instead: see personOf)
    if (!person) ctx.scale(1 - 0.06 * struck, 1 + 0.04 * struck);
  }
  // about to be somewhere else: fading as it gathers itself
  if (st === 'windup' && M?.shape === 'blink') ctx.globalAlpha *= 1 - 0.75 * p;
  if (pic) pic(ctx);
  else figure(ctx, b, t, now, p);
  if (tint) {
    ctx.globalCompositeOperation = 'source-atop';
    // (1.3) the night's beasts, those at your side that night, are flesh and blood, not phantoms; what came up out of
    // the ink is ink
    if (ink) {
      ctx.fillStyle = 'rgba(150,22,18,0.16)';
      ctx.fillRect(-70, -90, 140, 100);
    } else if (b.phantom && !b.def.nightPack && !b.def.nightAlly && !fleshly(b)) {
      ctx.fillStyle = mirrorOf(b) ? 'rgba(16,12,20,0.62)' : 'rgba(120,170,235,0.42)';
      ctx.fillRect(-70, -90, 140, 100);
    }
    // (enraged; or, 1.3, red-eyed on the night of the blood moon)
    if ((b.enraged || b.redEyes) && st !== 'dead') {
      ctx.fillStyle = `rgba(200,40,30,${(b.redEyes && !b.enraged ? 0.1 : 0.16) + 0.08 * Math.sin(now * 9)})`;
      ctx.fillRect(-70, -90, 140, 100);
    }
    const flash = Math.max(0, 1 - (now - b.flashT) / 0.2);
    if (flash > 0) {
      // (0.20) white-hot the moment it lands, then red as it fades
      ctx.fillStyle = flash > 0.75 ? `rgba(255,250,240,${0.85 * flash})` : `rgba(230,40,30,${0.65 * flash})`;
      ctx.fillRect(-70, -90, 140, 100);
    }
  }
  ctx.restore();
}

/** The drawing itself, by what it is. */
function figure(ctx, b, t, now, p) {
  const st = b.state;
  const tt = t + b.home[0] * 0.01;
  const face = b.face;
  const moving = b.moving || st === 'leap' || st === 'hop';
  const M = b.move ? BEAST_MOVES[b.move] : null;
  if (b.R.person) return personOf(ctx, b, tt, now, p);
  if (b.kind === 'wolf') return drawWolf(ctx, 0, 0, { t: tt, moving, face });
  if (b.kind === 'snake') return drawSnake(ctx, 0, 0, { t: st === 'windup' ? tt * 3 : tt, face });
  // (1.3) 朱墨傀: a great slow lump of ink in a man's shape — an arm raised before it comes down, the head thrown
  // forward before it spits
  if (b.kind === 'zhumo_kui' || b.kind === 'zhumo_big') {
    const k = b.kind === 'zhumo_big' ? 2.2 : 1.4;
    const lift = st === 'windup' && M?.shape === 'fan' ? p : 0;
    const spit = st === 'windup' && M?.shape === 'zone' ? p : 0;
    ctx.save();
    ctx.scale(k, k);
    drawInkHulk(ctx, 0, 0, { t: tt * 0.5, face, lift, spit });
    ctx.restore();
    return;
  }
  // (2.3) 洇墨: a lump of ink with no shape of its own — it heaves as it goes, and puts out a tongue of itself at you
  // before it comes; each half it comes apart into, the smaller
  if (b.kind === 'yinmo') return inkBlob(ctx, tt, face, b.gen || 0, st === 'windup' ? p : 0, moving, st === 'dead' ? Math.min(1, b.st / 0.6) : 0);
  // (2.2) 沉甲: knocked apart, a heap of plates in a puddle — until the water stands it up again
  if (b.kind === 'sunk_armor') {
    ctx.save();
    ctx.scale(face, 1);
    sunkArmor(ctx, tt, moving, st === 'dead');
    ctx.restore();
    return;
  }
  if (b.kind === 'ghost') {
    drawGhost(ctx, 0, 0, { t: tt, face });
    // cold gathering in its hands
    if (st === 'windup') orb(ctx, face * (M?.shape === 'shot' ? 9 : 11), -22, p, now, SOUL);
    return;
  }
  drawBigBeast(ctx, b.kind, { t: tt, face, moving, rush: st === 'leap' || (st === 'windup' && M?.shape === 'leap'), pose: SKY_POSE[b.kind]?.(b, st, M, p, now) });
}

/** (3.0) 天傾's creatures: how each holds itself in what it is doing (skybeasts.js). after: just past its blow, coming back. */
const after = (b, st, secs = 0.22) => (st === 'recover' ? Math.max(0, 1 - b.st / secs) : 0);
const SKY_POSE = {
  du_mu: (b, st, M, p) => ({
    open: b.phase > 0 && st !== 'dead' ? (st === 'roar' && b.phase === 1 ? Math.min(1, b.st / 0.5) : 1) : 0,
    gape: M?.shape === 'fan' ? p : M?.dark === 'only' ? p : 0,
  }),
  xing_hai: (b, st, M, p) => (st === 'dead' ? { heap: b.bare ? 0 : Math.min(1, b.st / (b.R.burst?.after || 1.1)) } : { lift: M?.shape === 'fan' ? p : M?.shape === 'zone' ? p * 0.55 : 0 }),
  shi_lei: (b, st, M, p) => (st === 'dead' || st === 'hide' ? { heap: 1 } : { lift: M?.shape === 'fan' ? p : 0, stamp: M?.shape === 'ring' ? p : 0, toss: M?.shape === 'shot' ? p : 0 }),
  // (3.2) its neck, in and out; shut up and spinning: art/laoyuan.js
  lao_yuan: (b, st, M, p, now) => yuanPose(b, now),
  lei_shou: (b, st, M, p) => ({ drum: M?.rings ? Math.max(p, after(b, st, 0.4)) : 0, claw: M?.shape === 'fan' ? p : 0, rage: b.enraged }),
};
/** Those that come apart where they stand when they go down, not keel over. */
const HEAPS = new Set(['sunk_armor', 'yinmo', 'shi_lei', 'xing_hai']);

/**
 * (2.3) 洇墨, foot at (0, 0): a heaving lump of black ink, a sheen of the silver water along its back (gen: how many
 * times it has come apart — each time, smaller); reach: a tongue of it put out toward where it faces; flat: run out
 * over the ground (brought down).
 */
function inkBlob(ctx, t, face, gen, reach, moving, flat) {
  const k = [1, 0.78, 0.6][gen] ?? 0.6;
  ctx.save();
  ctx.scale(k, k);
  const wob = 0.06 * Math.sin(t * 5.2) + (moving ? 0.05 * Math.sin(t * 11) : 0);
  const W = 22 * (1 + wob + 0.1 * reach) * (1 + 0.5 * flat);
  const H = 14 * (1 - wob * 0.8 - 0.12 * reach) * (1 - 0.8 * flat);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 0, W * 1.12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgb(20,16,28)';
  ctx.beginPath();
  const n = 16;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (i / n) * Math.PI;
    const bump = 1 + 0.08 * Math.sin(a * 3 + t * 4) + 0.05 * Math.sin(a * 5 - t * 3);
    const x = Math.cos(a) * W * bump;
    const y = Math.sin(a) * H * 2 * bump - 1;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  // along the ground: drips of it running out from under
  for (let i = 0; i <= 4; i++) {
    const x = W - (i / 4) * W * 2;
    ctx.lineTo(x, 1 + 2 * Math.abs(Math.sin(i * 1.7 + t * 2)));
  }
  ctx.closePath();
  ctx.fill();
  // a tongue of it, put out at you
  if (reach > 0) {
    ctx.beginPath();
    ctx.ellipse(face * (W * 0.85 + 7 * reach), -4, 5 + 9 * reach, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // the silver water's sheen along its back
  if (flat < 1) {
    ctx.strokeStyle = `rgba(200,214,238,${0.55 * (1 - flat)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-face * 4, -H * 1.45, W * 0.45, Math.max(1, H * 0.45), 0, Math.PI * 1.1, Math.PI * 1.85);
    ctx.stroke();
  }
  ctx.restore();
}

/** Which way each one's blade goes this time: a heavy blow brought down with both hands, the others down and up by turns. */
const cuts = new WeakMap();
export function cutOf(b, M, now, fresh) {
  let k = cuts.get(b);
  if (!k) cuts.set(b, (k = { at: -9, n: 0, style: 'down' }));
  // (a blow is told from the one before by when it began)
  const at = now - b.st;
  if (fresh && Math.abs(at - k.at) > 0.12) {
    k.n++;
    k.style = (M?.mult || 1) >= 1.5 || (M?.arc || 0) >= 2.3 ? 'heavy' : k.n % 2 ? 'down' : 'up';
  }
  if (fresh) k.at = at;
  return k.style;
}

/** A person: the blade raised as he gathers himself, across as it lands, easing back after; on his knees, or fallen. */
function personOf(ctx, b, t, now, p) {
  const P = personLook(b);
  const st = b.state;
  const face = b.face;
  // (3.1) sitting under her thunder (world/foxfight.js)
  if (st === 'sit') return drawPose(ctx, P.look, 'sit', { t, face });
  // knocked down (one at your side), or fallen
  if (st === 'down') return drawPose(ctx, P.look, 'lie', { t, face });
  // a spar ends with a bow, not on one's knees
  if (st === 'yield' && b.def.spar) return drawPerson(ctx, 0, 0, P.look, { t, face });
  const arm = armOf(P.weapon);
  if (st === 'yield') {
    drawPose(ctx, drawnOf(P.look), 'kneel', { t, face });
    // the blade thrown down in front of him
    ctx.save();
    ctx.scale(face, 1);
    if (arm.kind !== 'bow') paintArm(ctx, { ...arm, shine: null, tassel: null }, { near: [13, 0.4], ang: 0.07 }, { t: 0, len: P.blade });
    ctx.restore();
    return;
  }
  if (st === 'dead') return drawPose(ctx, P.look, 'lie', { t, face });
  // (0.24) a blow landing throws him back from the feet up, his sleeves flung out
  const struck = b.hitT !== undefined ? Math.max(0, 1 - (now - b.hitT) / 0.24) : 0;
  const reel = st === 'flinch' ? Math.max(0, 1 - b.st / 0.3) : 0;
  // ((2.2) 海市之主, and each likeness of him: he stands on the sea's wet stone, and it rings out from his feet)
  const haishi = b.R.look === 'haishi';
  if (haishi) seaRings(ctx, now + b.home[0] * 0.01);
  const M = b.move ? BEAST_MOVES[b.move] : null;
  const last = b.last ? BEAST_MOVES[b.last] : null;
  const throws = (m) => m && m.shape !== 'fan' && m.shape !== 'leap';
  const fxOf = (m) => (GLOW[m.fx] ? m.fx : 'foeqi');
  let pose = null;
  let light = null;
  if (st === 'windup' && throws(M)) {
    pose = castPose(fxOf(M), p);
    light = [fxOf(M), p, 0];
  } else if (st === 'windup') pose = raisedPose(arm, p, now, cutOf(b, M, now, true));
  else if (st === 'leap') pose = swingPose(arm, 0.5, 0, 'heavy', now);
  else if (st === 'recover' && throws(last)) {
    const q = Math.min(1, b.st / 0.34);
    pose = castPose(fxOf(last), 1, q);
    light = [fxOf(last), 1, q];
  } else if (st === 'recover' && last) {
    // the blow is struck: the blade across in a flash, then easing back
    const cut = cutOf(b, last, now, false);
    pose = b.st < 0.07 ? swingPose(arm, b.st / 0.07, 0, cut, now) : swingPose(arm, 1, Math.min(1, (b.st - 0.07) / 0.34), cut, now);
  } else if (b.aggro || st === 'talk' || st === 'approach') pose = guardPose(arm, now + b.home[0]);
  const wields = pose && !light && arm.kind !== 'fists';
  const look = wields ? drawnOf(P.look) : P.look;
  drawPerson(ctx, 0, 0, look, { t, moving: b.moving || st === 'leap', face, hurt: Math.max(struck, reel), ...(pose || {}), held: wields ? (c) => paintArm(c, arm, pose, { t, len: P.blade }) : null });
  const k = P.look.big ? 1.1 : 1;
  ctx.save();
  ctx.scale(k, k);
  if (haishi) shellAbacus(ctx, face);
  if (light) castLight(ctx, light[0], pose, face, light[1], light[2], now);
  ctx.restore();
}

/** (2.2) Rings going out over the wet stone from where 海市之主 stands (now: the fight's clock). */
function seaRings(ctx, now) {
  ctx.save();
  ctx.lineWidth = 0.6;
  for (let k = 0; k < 2; k++) {
    const f = (now * 0.6 + k * 0.5) % 1;
    ctx.strokeStyle = `rgba(150,200,210,${0.55 * (1 - f)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6 + f * 12, (6 + f * 12) * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** (2.2) His abacus of shell, hung at the hip away from the sword hand: a dark frame, three rods of pale beads. */
function shellAbacus(ctx, face) {
  ctx.save();
  ctx.translate(-face * 6.5, -13);
  ctx.rotate(-face * 0.18);
  ctx.strokeStyle = 'rgba(58,48,40,0.95)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(face * 1.5, -4.2);
  ctx.lineTo(face * 0.5, -6.5);
  ctx.stroke();
  ctx.fillStyle = 'rgba(58,48,40,0.95)';
  ctx.fillRect(-3.8, -4.2, 7.6, 5.6);
  ctx.fillStyle = 'rgba(212,178,96,0.9)';
  ctx.fillRect(-3.8, -2.2, 7.6, 0.5);
  ctx.fillStyle = 'rgba(238,228,212,1)';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    if ((r + c) % 3 === 0) continue;
    ctx.beginPath();
    ctx.ellipse(-2.6 + c * 1.75, -3.3 + r * 1.65 + (r > 0 ? 0.6 : 0), 0.62, 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Which way your blade goes: down, then up again, and the third of a run brought down with both hands. */
export const styleOf = (a) => (a.heavy ? 'heavy' : a.run === 2 ? 'up' : 'down');

/**
 * You, foot at (0, 0): walking as ever, but swinging, casting, leaning into a
 * dash, flashing red as you are hit. h: { act, dash, flashT, face, moving,
 * weapon, ready: in a fight, the blade out, back: walking up the picture }.
 */
export function paintHero(ctx, look, h, t, now, { tint = true } = {}) {
  const face = h.face || 1;
  const a = h.act;
  const arm = armOf(h.weapon);
  ctx.save();
  // (0.24) hit: thrown back a moment
  const hurt = h.flashT !== undefined && !a ? Math.max(0, 1 - (now - h.flashT) / 0.26) : 0;
  let pose = null;
  let light = null;
  let far = null;
  if (a) {
    const p = a.at > 0 ? Math.min(1, a.t / a.at) : 1;
    const after = Math.max(0, (a.t - a.at) / Math.max(0.05, a.dur - a.at));
    if (a.kind === 'strike') pose = swingPose(arm, p, after, styleOf(a), t);
    else {
      pose = castPose(a.k?.fx, p, after);
      light = [a.k?.fx, p, after];
      // the blade in the other hand meanwhile, out of the way
      if (h.ready && arm.kind !== 'fists' && arm.kind !== 'bow') far = { near: pose.far, ang: pose.both ? -2.2 : 2.45 };
    }
  } else if (h.dash) pose = dashPose(arm, !!h.ready);
  else if (h.ready) pose = guardPose(arm, t);
  const wields = pose && !light && arm.kind !== 'fists' && (h.ready || a);
  const shown = wields || far ? drawnOf(look) : look;
  const back = !!h.back && !a;
  drawPerson(ctx, 0, 0, shown, {
    t, moving: h.moving || !!h.dash, face, hurt, back, ...(pose || {}),
    ...(back && wields ? { behind: true } : {}),
    held: wields ? (c) => paintArm(c, arm, pose, { t }) : null,
    heldFar: far ? (c) => paintArm(c, arm, far, { t }) : null,
  });
  if (light) castLight(ctx, light[0], pose, face, light[1], light[2], now);
  if (tint) {
    const flash = Math.max(0, 1 - (now - h.flashT) / 0.22);
    if (flash > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = `rgba(230,40,30,${0.6 * flash})`;
      ctx.fillRect(-40, -56, 80, 66);
    }
  }
  ctx.restore();
}

/** Light gathering into a ball (p 0 to 1) at (x, y): sparks drawn in to it as it grows. a: how much of it is left. */
function orb(ctx, x, y, p, now, col, a = 1) {
  const r = (2 + p * 4) * (0.45 + 0.55 * a);
  const R = r * 2.5 + Math.sin(now * 30) * 0.4;
  const g = ctx.createRadialGradient(x, y, 0, x, y, R);
  g.addColorStop(0, `rgba(255,254,246,${0.96 * a})`);
  g.addColorStop(0.3, rgba(col, 0.9 * a));
  g.addColorStop(0.55, rgba(col, 0.36 * a));
  g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fill();
  if (p >= 1 || p < 0.06) return;
  ctx.lineCap = 'round';
  for (let k = 0; k < 7; k++) {
    const q = (now * 2.6 + k * 0.37) % 1;
    const an = k * 2.4 + now * 1.6;
    const d = 3 + (1 - q) * 11;
    ctx.strokeStyle = rgba(k % 2 ? col : [255, 252, 236], 0.85 * q * a);
    ctx.lineWidth = 0.5 + 0.5 * q;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(an) * d, y + Math.sin(an) * d);
    ctx.lineTo(x + Math.cos(an + 0.16) * (d + 1.6 + q), y + Math.sin(an + 0.16) * (d + 1.6 + q));
    ctx.stroke();
  }
}

/** 靈力 in the hands of one who casts (after: 0 … 1, thrown and fading). */
function castLight(ctx, fx, pose, face, p, after, now) {
  const a = 1 - after;
  if (!pose.orb || a <= 0.02) return;
  orb(ctx, face * pose.orb[0], pose.orb[1], p, now, GLOW[fx] || QI, a);
}

// ── on the ground ──

function fan(g, x, y, dir, r, arc) {
  const a = Math.atan2(dir[1], dir[0]);
  g.beginPath();
  g.moveTo(x, y);
  g.arc(x, y, r, a - arc / 2, a + arc / 2);
  g.closePath();
}

function band(g, x, y, ux, uy, len, width) {
  const nx = -uy * (width / 2);
  const ny = ux * (width / 2);
  g.beginPath();
  g.moveTo(x + nx, y + ny);
  g.lineTo(x + ux * len + nx, y + uy * len + ny);
  g.lineTo(x + ux * len - nx, y + uy * len - ny);
  g.lineTo(x - nx, y - ny);
  g.closePath();
}

function ring(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
}

/** Little lightning along a rim: from it inward and along it, never twice in one place. */
function crackle(g, x, y, r, now, lw, seed, on = 1) {
  const n = Math.floor(now * 13);
  g.strokeStyle = rgba(THUNDER_LIT, 0.9 * on);
  g.lineWidth = lw(1.3);
  g.lineJoin = 'round';
  for (let i = 0; i < 5; i++) {
    const q = Math.abs(Math.sin((n + i * 3.7 + seed * 11.3) * 12.9898) * 43758.5453) % 1;
    const a = (i / 5) * Math.PI * 2 + q * 1.2;
    g.beginPath();
    for (let j = 0; j <= 3; j++) {
      const jag = ((q * (7 + j * 5)) % 1) - 0.5;
      const k = r * (1 - (j % 2) * 0.16 - 0.1 * Math.abs(jag));
      const an = a + j * 0.16 + jag * 0.1;
      if (j) g.lineTo(x + Math.cos(an) * k, y + Math.sin(an) * k);
      else g.moveTo(x + Math.cos(an) * k, y + Math.sin(an) * k);
    }
    g.stroke();
  }
}

/**
 * (3.1) A ring of thunder on its way (world/foxfight.js): crackling along its rim, with a line to whom it goes for; dim and
 * bright by turns while it reads, its rim broken while it cannot see; and once it is about to come down, a warning like any
 * other blow's, red-rimmed and filling. (Whoever would take it for her steps in; whoever would not, out.)
 */
function thunderRing(g, b, to, now, lw) {
  const p = b.wind ? Math.min(1, b.st / b.wind) : 0;
  const reads = b.state === 'read';
  const blind = b.state === 'lost';
  const on = reads ? 0.3 + 0.7 * Math.abs(Math.sin(b.st * 8)) : blind ? 0.6 : 1;
  g.fillStyle = rgba(THUNDER, 0.12 * on + 0.1 * p);
  ring(g, b.x, b.y, b.r);
  g.fill();
  if (p > 0) {
    g.fillStyle = rgba(THUNDER_LIT, 0.26 + 0.34 * p);
    ring(g, b.x, b.y, b.r * p);
    g.fill();
  } else if (!reads && !blind) {
    // whom it goes for: from its rim, a little way, fading
    const [dx, dy] = [to[0] - b.x, to[1] - b.y];
    const d = Math.hypot(dx, dy) || 1;
    const far = Math.min(d, b.r + 46);
    if (far > b.r + 4) {
      g.strokeStyle = rgba(THUNDER, 0.75);
      g.lineWidth = lw(2);
      g.beginPath();
      g.moveTo(b.x + (dx / d) * b.r, b.y + (dy / d) * b.r);
      g.lineTo(b.x + (dx / d) * far, b.y + (dy / d) * far);
      g.stroke();
    }
  }
  crackle(g, b.x, b.y, b.r, now, lw, b.n, on);
  if (reads) {
    // what it makes of it: strokes of a character, one after another
    g.strokeStyle = rgba(THUNDER_LIT, 0.95);
    g.lineWidth = lw(2);
    const m = 1 + (Math.floor(b.st * 7) % 4);
    for (let i = 0; i < m; i++) {
      const y = b.y - b.r * 0.3 + i * b.r * 0.2;
      g.beginPath();
      g.moveTo(b.x - b.r * (i % 2 ? 0.2 : 0.34), y);
      g.lineTo(b.x + b.r * (i % 2 ? 0.24 : 0.34), y - b.r * 0.03);
      g.stroke();
    }
  }
  if (blind) g.setLineDash([lw(9), lw(8)]);
  g.strokeStyle = p > 0 ? rgba(RED, 0.9) : rgba(THUNDER, 0.95 * on);
  g.lineWidth = lw(p > 0 ? 2.4 : 2 + b.r / 60);
  ring(g, b.x, b.y, b.r);
  g.stroke();
  // (a bright thread along it: in the flat view the night lies over the ground)
  if (!p) {
    g.strokeStyle = rgba(THUNDER_LIT, 0.8 * on);
    g.lineWidth = lw(1);
    ring(g, b.x, b.y, b.r - 2.4);
    g.stroke();
  }
  g.setLineDash([]);
}

/** (3.2) One of 衍九's stones, lying there: black, the light on it from the upper left. */
function gostone(g, x, y, r, a = 1) {
  const dot = (dx, dy, rx, ry, turn, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x + dx * r, y + dy * r, rx * r, ry * r, turn, 0, Math.PI * 2);
    g.fill();
  };
  dot(0.16, 0.22, 1.1, 1.04, 0, `rgba(20,16,14,${0.34 * a})`);
  dot(0, 0, 1, 0.96, 0, `rgba(26,25,32,${a})`);
  dot(-0.1, -0.12, 0.72, 0.66, 0, `rgba(54,54,66,${0.8 * a})`);
  dot(-0.32, -0.38, 0.32, 0.17, -0.6, `rgba(226,232,244,${0.72 * a})`);
}

/** (3.2) What is drawn round you when three of them are down (world/yanfight.js): the lines of a board, three sides shut, and the one that is not. */
function cageMarks(g, G, now, lw) {
  const age = now - G.t0;
  const on = Math.min(1, age / 0.25);
  const [cs, sn] = [Math.cos(G.open), Math.sin(G.open)];
  const at = (a, b) => [G.x + cs * a - sn * b, G.y + sn * a + cs * b];
  // the board: lines through the stones, and two to either side
  g.strokeStyle = `rgba(30,26,22,${0.34 * on})`;
  g.lineWidth = lw(1.1);
  g.beginPath();
  for (let k = -2; k <= 2; k++) {
    const q = (k * G.r) / 3;
    const h = Math.sqrt(G.r * G.r - q * q);
    g.moveTo(...at(q, -h));
    g.lineTo(...at(q, h));
    g.moveTo(...at(-h, q));
    g.lineTo(...at(h, q));
  }
  g.stroke();
  // the sides that are shut, one stroke of ink from stone to stone
  for (const [c, wide] of [[`rgba(24,22,28,${0.82 * on})`, 6], [rgba(RED, 0.85 * on), 1.6]]) {
    g.strokeStyle = c;
    g.lineWidth = lw(wide);
    g.beginPath();
    for (let i = 0; i <= 28; i++) {
      const a = G.open + G.door + ((Math.PI * 2 - G.door * 2) * i * on) / 28;
      const p = [G.x + Math.cos(a) * G.r, G.y + Math.sin(a) * G.r];
      if (i) g.lineTo(...p);
      else g.moveTo(...p);
    }
    g.stroke();
  }
  // the way out: three strokes of light, one after another, going the way you should
  for (let k = 0; k < 3; k++) {
    const f = (now * 1.5 + k / 3) % 1;
    const d = G.r * (0.5 + 0.72 * f);
    const a = Math.sin(f * Math.PI) * on;
    const wing = 15 - 3 * f;
    for (const [c, wide] of [[`rgba(40,34,26,${0.55 * a})`, 7], [`rgba(255,238,178,${0.98 * a})`, 3.6]]) {
      g.strokeStyle = c;
      g.lineWidth = lw(wide);
      g.beginPath();
      g.moveTo(...at(d - wing * 0.7, -wing));
      g.lineTo(...at(d, 0));
      g.lineTo(...at(d - wing * 0.7, wing));
      g.stroke();
    }
  }
  // the stones, one after another
  G.stones.forEach(([x, y], k) => {
    const q = Math.min(1, Math.max(0, (age - k * 0.08) / 0.12));
    if (q > 0) gostone(g, x, y, 15 * (1.5 - 0.5 * q), q);
  });
}

/** (3.2) The print of a hand, pressed into the ground: no lines in it. */
function palmPrint(g, x, y, r, c) {
  g.fillStyle = c;
  for (const [dx, dy, rx, ry, turn] of [[0.02, 0.3, 0.44, 0.42, 0], [-0.3, -0.26, 0.11, 0.38, -0.1], [-0.07, -0.38, 0.115, 0.44, 0], [0.16, -0.34, 0.11, 0.41, 0.07], [0.37, -0.16, 0.095, 0.32, 0.2], [-0.5, 0.16, 0.12, 0.32, -0.75]]) {
    g.beginPath();
    g.ellipse(x + dx * r, y + dy * r, rx * r, ry * r, turn, 0, Math.PI * 2);
    g.fill();
  }
}

/** (3.2) The board between you and him, when he has sat down to take half of it: wood, lines, and the game you never finished. */
function gameBoard(g, x, y, lw) {
  g.fillStyle = 'rgba(30,24,18,0.3)';
  g.fillRect(x - 15, y - 9, 33, 24);
  g.fillStyle = 'rgba(196,158,98,0.98)';
  g.fillRect(x - 16, y - 12, 32, 24);
  g.strokeStyle = 'rgba(70,48,26,0.75)';
  g.lineWidth = lw(0.7);
  g.beginPath();
  for (let k = 0; k < 6; k++) {
    g.moveTo(x - 13 + k * 5.2, y - 10);
    g.lineTo(x - 13 + k * 5.2, y + 10);
    g.moveTo(x - 13, y - 10 + k * 4);
    g.lineTo(x + 13, y - 10 + k * 4);
  }
  g.stroke();
  for (const [i, j, black] of [[1, 1, 1], [2, 1, 0], [2, 2, 1], [3, 2, 0], [1, 3, 1], [3, 3, 1], [4, 1, 0], [4, 4, 0], [2, 4, 1]]) {
    g.fillStyle = black ? 'rgba(28,26,32,1)' : 'rgba(246,244,236,1)';
    g.beginPath();
    g.ellipse(x - 13 + i * 5.2, y - 10 + j * 4, 2, 1.7, 0, 0, Math.PI * 2);
    g.fill();
  }
}

/**
 * The marks on the ground, in world units on g (its transform takes world
 * units to its pixels). u: one world unit's width in g's pixels — for strokes
 * that should look the same at any scale.
 */
export function drawGroundMarks(g, s, C, kit, u = 1, { round = false } = {}) {
  const now = C.t;
  const w = s.world;
  const lw = (n) => n / u;
  // ((3.1) people in the round: the rings about 海市之主's feet lie on the ground itself)
  if (round) {
    g.lineWidth = lw(1.5);
    for (const b of C.beasts || []) {
      if (b.R.look !== 'haishi' || b.state === 'dead') continue;
      for (let k = 0; k < 2; k++) {
        const f = (now * 0.6 + b.home[0] * 0.006 + k * 0.5) % 1;
        g.strokeStyle = `rgba(150,200,210,${0.6 * (1 - f)})`;
        ring(g, b.x, b.y, 9 + f * 22);
        g.stroke();
      }
    }
  }
  // (1.3) where the red brush will come down: a ring reddening, faint to deep, until the stroke falls
  for (const k of C.night?.strokes || []) {
    if (k.done) continue;
    const p = Math.min(1, Math.max(0, (now - k.t0) / k.wind));
    g.fillStyle = rgba(VERMILION, 0.08 + 0.14 * p);
    ring(g, k.x, k.y, k.r);
    g.fill();
    g.fillStyle = rgba(VERMILION, 0.2 + 0.3 * p);
    ring(g, k.x, k.y, k.r * p);
    g.fill();
    g.strokeStyle = rgba(VERMILION, 0.45 + 0.5 * p);
    g.lineWidth = lw(1.6 + 1.6 * p);
    ring(g, k.x, k.y, k.r);
    g.stroke();
  }
  // (3.1) the thunder that comes for 胡三娘
  if (C.guard) for (const b of C.guard.bolts) if (!b.done) thunderRing(g, b, b.who === 'you' ? [w.x, w.y] : [C.guard.she.x, C.guard.she.y], now, lw);
  // (3.2) 衍九: his stones about you; his open hand, drawing you in; the board between you, when he has sat down
  if (C.cage) cageMarks(g, C.cage, now, lw);
  const yan = C.jie?.yan?.him;
  if (yan && yan.state === 'windup' && BEAST_MOVES[yan.move]?.drag) {
    const M = BEAST_MOVES[yan.move];
    for (let k = 0; k < 4; k++) {
      const f = (now * 0.9 + k / 4) % 1;
      g.strokeStyle = `rgba(112,82,46,${0.6 * Math.sin(f * Math.PI)})`;
      g.lineWidth = lw(1.2 + 2.4 * f);
      ring(g, yan.x, yan.y, M.pull * (1 - f) + 16 * f);
      g.stroke();
    }
  }
  if (yan && C.jie.foe?.half && yan.state === 'sit') {
    const d = Math.hypot(w.x - yan.x, w.y - yan.y) || 1;
    gameBoard(g, yan.x + ((w.x - yan.x) / d) * 30, yan.y + ((w.y - yan.y) / d) * 26 + 6, lw);
  }
  // (2.3) 墟底's whirl (world/combat.js whirlOf): a ring gathering on the ground about the deepest place (inside it, you
  // will be dragged toward the middle), then, while it drags, arms of silver water turning in
  const W = C.whirl;
  if (W && W.state !== 'calm') {
    const [cx, cy] = W.at;
    if (W.state === 'warn') {
      const p = Math.min(1, Math.max(0, 1 - (W.until - now) / W.warn));
      g.fillStyle = rgba(MO, 0.06 + 0.14 * p);
      ring(g, cx, cy, W.r);
      g.fill();
      g.strokeStyle = rgba(SILVER, 0.35 + 0.55 * p);
      g.lineWidth = lw(1.6 + 1.6 * p);
      g.setLineDash([lw(12), lw(7)]);
      g.lineDashOffset = -now * lw(30);
      ring(g, cx, cy, W.r);
      g.stroke();
      g.setLineDash([]);
      g.lineDashOffset = 0;
      g.strokeStyle = rgba(SILVER, 0.55 * p);
      g.lineWidth = lw(1.4);
      ring(g, cx, cy, W.r * (1 - 0.82 * p));
      g.stroke();
    } else {
      const a = Math.max(0, Math.min(1, (W.until - now) / 0.5)) * Math.min(1, (now - (W.until - W.pull)) / 0.3);
      g.fillStyle = rgba(MO, 0.12 * a);
      ring(g, cx, cy, W.r);
      g.fill();
      g.strokeStyle = rgba(SILVER, 0.3 * a);
      g.lineWidth = lw(1.2);
      ring(g, cx, cy, W.r);
      g.stroke();
      g.strokeStyle = rgba(SILVER, 0.5 * a);
      g.lineWidth = lw(2);
      for (let n = 0; n < 5; n++) {
        const a0 = now * 2.2 + (n * Math.PI * 2) / 5;
        g.beginPath();
        for (let q = 0; q <= 18; q++) {
          const f = q / 18;
          const an = a0 + f * 3.2;
          const r = W.r * (0.98 - f * 0.8);
          const x = cx + Math.cos(an) * r;
          const y = cy + Math.sin(an) * r;
          if (q) g.lineTo(x, y);
          else g.moveTo(x, y);
        }
        g.stroke();
      }
    }
  }
  // a coming blow: the whole of it faint, filling from the one striking out as it gathers itself
  for (const b of C.beasts || []) {
    if ((b.state !== 'windup' && b.state !== 'leap') || b.side === 'ally') continue;
    const M = BEAST_MOVES[b.move];
    if (!M) continue;
    const p = b.state === 'windup' ? Math.min(1, b.st / b.wind) : 1;
    if (M.shape === 'call' || M.shape === 'blink') continue;
    if (M.shape === 'ring' || M.shape === 'zone') {
      // all round it, or where you stand: a circle filling as it gathers itself
      if (b.state !== 'windup') continue;
      const spots = M.shape === 'ring' ? [[b.x, b.y]] : b.zones || [];
      const r = M.radius + (M.shape === 'ring' ? 6 : 0);
      for (const [zx, zy] of spots) {
        g.fillStyle = rgba(RED, 0.13);
        ring(g, zx, zy, r);
        g.fill();
        g.fillStyle = rgba(RED, 0.3);
        ring(g, zx, zy, r * p);
        g.fill();
        g.strokeStyle = rgba(RED, 0.8);
        g.lineWidth = lw(M.shape === 'ring' ? 2.2 : 1.8);
        if (M.shape === 'zone') g.setLineDash([lw(7), lw(4)]);
        ring(g, zx, zy, r);
        g.stroke();
        g.setLineDash([]);
      }
      continue;
    }
    if (M.shape === 'fan') {
      if (b.state !== 'windup') continue;
      const r = M.reach + 8;
      g.fillStyle = rgba(RED, 0.16);
      fan(g, b.x, b.y, b.aim, r, M.arc);
      g.fill();
      g.fillStyle = rgba(RED, 0.34);
      fan(g, b.x, b.y, b.aim, r * p, M.arc);
      g.fill();
      g.strokeStyle = rgba(RED, 0.75);
      g.lineWidth = lw(1.6);
      fan(g, b.x, b.y, b.aim, r, M.arc);
      g.stroke();
      continue;
    }
    if (M.shape === 'shot' && b.state !== 'windup') continue;
    // a leap (a rush, a strike) or a shot (or a volley of them): a lane along the ground, an arrow at its far end
    const [fx, fy] = b.from || [b.x, b.y];
    const shot = M.shape === 'shot';
    const width = shot ? M.width + 8 : Math.max(M.width, b.R.body * 2 + 8);
    const fade = b.state === 'leap' ? 0.6 : 1;
    const n = shot ? M.count || 1 : 1;
    const a0 = Math.atan2(b.aim[1], b.aim[0]);
    for (let k = 0; k < n; k++) {
      const a = a0 + (k - (n - 1) / 2) * (M.spread || 0);
      const [ux, uy] = n > 1 ? [Math.cos(a), Math.sin(a)] : b.aim;
      g.fillStyle = rgba(RED, (shot ? 0.1 : 0.14) * fade);
      band(g, fx, fy, ux, uy, b.len, width);
      g.fill();
      g.fillStyle = rgba(RED, (shot ? 0.26 : 0.32) * fade);
      band(g, fx, fy, ux, uy, b.len * p, width);
      g.fill();
      g.strokeStyle = rgba(RED, 0.75 * fade);
      g.lineWidth = lw(shot ? 1.2 : 1.6);
      if (shot) g.setLineDash([lw(8), lw(5)]);
      band(g, fx, fy, ux, uy, b.len, width);
      g.stroke();
      g.setLineDash([]);
      const ex = fx + ux * b.len;
      const ey = fy + uy * b.len;
      g.fillStyle = rgba(RED, 0.6 * fade);
      g.beginPath();
      g.moveTo(ex + ux * 10, ey + uy * 10);
      g.lineTo(ex - uy * 9, ey + ux * 9);
      g.lineTo(ex + uy * 9, ey - ux * 9);
      g.closePath();
      g.fill();
    }
  }
  // (3.0) a star going out (星骸 brought down): where it will burst, filling as it comes to it
  for (const q of C.bursts || []) {
    const p = Math.max(0, Math.min(1, (now - q.t0) / Math.max(0.1, q.at - q.t0)));
    if (q.jolt) {
      // (3.2) thunder that went into the water and runs along the shore (world/thunder.js)
      g.fillStyle = rgba(THUNDER, 0.16 + 0.2 * p);
      ring(g, q.x, q.y, q.r);
      g.fill();
      crackle(g, q.x, q.y, q.r, now, lw, q.x + q.y, 0.5 + 0.5 * p);
      g.strokeStyle = rgba(RED, 0.5 + 0.4 * p);
      g.lineWidth = lw(1.8);
      ring(g, q.x, q.y, q.r);
      g.stroke();
      continue;
    }
    g.fillStyle = rgba(STAR, 0.16 + 0.12 * p);
    ring(g, q.x, q.y, q.r);
    g.fill();
    g.fillStyle = rgba(RED, 0.26);
    ring(g, q.x, q.y, q.r * p);
    g.fill();
    g.strokeStyle = rgba(RED, 0.8);
    g.lineWidth = lw(2);
    g.setLineDash([lw(7), lw(4)]);
    ring(g, q.x, q.y, q.r);
    g.stroke();
    g.setLineDash([]);
  }
  // (3.0) one that is all stone before and nothing behind (石儡): which way it has its front — a slab's edge; its back, open
  for (const b of C.beasts || []) {
    if (!b.R?.armor || !b.armed || !b.dir || ['dead', 'gone', 'vanished', 'hide', 'flee'].includes(b.state)) continue;
    if (Math.hypot(b.x - w.x, b.y - w.y) > 420) continue;
    const a = Math.atan2(b.dir[1], b.dir[0]);
    const r = b.R.body + 13;
    g.strokeStyle = 'rgba(52,48,56,0.85)';
    g.lineWidth = lw(5);
    g.beginPath();
    g.arc(b.x, b.y, r, a - 1.02, a + 1.02);
    g.stroke();
    g.strokeStyle = 'rgba(178,174,182,0.95)';
    g.lineWidth = lw(2);
    g.beginPath();
    g.arc(b.x, b.y, r, a - 0.98, a + 0.98);
    g.stroke();
    g.strokeStyle = rgba(JADE, 0.9);
    g.lineWidth = lw(2);
    g.setLineDash([lw(3), lw(4)]);
    g.beginPath();
    g.arc(b.x, b.y, r, a + Math.PI - 0.8, a + Math.PI + 0.8);
    g.stroke();
    g.setLineDash([]);
  }
  // ground that hurts: venom spat, fire, blood (fading in, and out as it ends)
  for (const pl of C.pools || []) {
    // ((3.0) a piece of the light eaten away, 天蠹母's: it hurts nobody. Black, its edge gnawed, the paper showing at it)
    if (pl.kind === 'dark') {
      bitten(g, pl.x, pl.y, pl.r * Math.min(1, (now - pl.t0) / 0.35), Math.max(0, Math.min(1, (pl.until - now) / 0.9)), lw);
      continue;
    }
    const a = Math.min(1, (now - pl.t0) / 0.25) * Math.max(0, Math.min(1, (pl.until - now) / 0.6));
    const col = pl.kind === 'venom' ? VENOM : pl.kind === 'blood' ? BLOOD : pl.kind === 'water' ? WATER : pl.kind === 'sand' ? SAND : pl.kind === 'ice' ? ICE : pl.kind === 'ink' ? VERMILION : pl.kind === 'mo' ? MO : FIRE;
    const fl = pl.kind === 'fire' ? 0.06 * Math.sin(now * 13 + pl.x * 0.3) : 0.03 * Math.sin(now * 4 + pl.y);
    g.fillStyle = rgba(col, (pl.kind === 'fire' ? 0.3 : pl.kind === 'mo' ? 0.62 : 0.34) * a);
    ring(g, pl.x, pl.y, pl.r * (1 + fl));
    g.fill();
    // ((2.3) 墟底's ink: a rim of the silver water about it)
    g.strokeStyle = rgba(pl.kind === 'mo' ? SILVER : col, 0.7 * a);
    g.lineWidth = lw(1.4);
    ring(g, pl.x, pl.y, pl.r * (0.94 + fl));
    g.stroke();
    // ice spread over the ground: cracks run straight across it, and a glint now and then off the face of it
    if (pl.kind === 'ice') {
      g.strokeStyle = rgba([236, 248, 255], 0.75 * a);
      g.lineWidth = lw(1.1);
      g.beginPath();
      for (let n = 0; n < 5; n++) {
        const an = n * 1.26 + pl.x * 0.017;
        const r0 = pl.r * 0.12;
        const r1 = pl.r * (0.62 + ((n * 37) % 10) / 30);
        g.moveTo(pl.x + Math.cos(an) * r0, pl.y + Math.sin(an) * r0);
        g.lineTo(pl.x + Math.cos(an + 0.18) * r1 * 0.55, pl.y + Math.sin(an + 0.18) * r1 * 0.55);
        g.lineTo(pl.x + Math.cos(an - 0.05) * r1, pl.y + Math.sin(an - 0.05) * r1);
      }
      g.stroke();
      const gl = (now * 0.7 + pl.x * 0.013) % 1;
      if (gl < 0.3) {
        const an = pl.y * 0.03 + Math.floor(now * 0.7) * 2.1;
        g.fillStyle = rgba([255, 255, 255], 0.85 * a * Math.sin((gl / 0.3) * Math.PI));
        ring(g, pl.x + Math.cos(an) * pl.r * 0.5, pl.y + Math.sin(an) * pl.r * 0.5, 2.4);
        g.fill();
      }
    }
    // a whirlpool: arms of it turning in toward the heart (quicksand: slower, the sand dark where it sinks; (2.3) 墟底's
    // ink going down into the deepest place: silver)
    if (pl.kind === 'water' || pl.kind === 'sand' || pl.kind === 'mo') {
      const sand = pl.kind === 'sand';
      g.strokeStyle = sand ? rgba([120, 92, 58], 0.6 * a) : pl.kind === 'mo' ? rgba(SILVER, 0.55 * a) : rgba([210, 232, 248], 0.7 * a);
      g.lineWidth = lw(1.6);
      for (let n = 0; n < 3; n++) {
        const a0 = now * (sand ? 1.4 : 3.2) + (n * Math.PI * 2) / 3;
        g.beginPath();
        for (let q = 0; q <= 12; q++) {
          const t = q / 12;
          const an = a0 + t * 2.6;
          const r = pl.r * (0.9 - t * 0.75);
          const x = pl.x + Math.cos(an) * r;
          const y = pl.y + Math.sin(an) * r;
          if (q) g.lineTo(x, y);
          else g.moveTo(x, y);
        }
        g.stroke();
      }
    }
  }
  // whom you are after
  const me = C.me;
  const tgt = me?.target && (C.beasts || []).find((b) => b.uid === me.target && b.state !== 'dead' && b.state !== 'gone');
  if (tgt) {
    g.strokeStyle = rgba(RED, 0.8);
    g.lineWidth = lw(2);
    g.setLineDash([lw(7), lw(5)]);
    g.lineDashOffset = -now * lw(20);
    ring(g, tgt.x, tgt.y, tgt.R.body + 9);
    g.stroke();
    g.setLineDash([]);
  }
  // where your spell will go
  const pv = C.preview;
  const k = pv && kit.find((x) => x.id === pv.id);
  if (k && !k.locked) {
    const dx = pv.pt[0] - w.x;
    const dy = pv.pt[1] - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const ux = d > 1 ? dx / d : me.dir[0];
    const uy = d > 1 ? dy / d : me.dir[1];
    const ready = !(me.cds[k.id] > 0) && me.mp >= k.mp;
    const col = ready ? [250, 246, 236] : [120, 110, 100];
    if (k.aim === 'line') {
      g.fillStyle = rgba(col, 0.32);
      band(g, w.x, w.y, ux, uy, k.range, k.width + 10);
      g.fill();
      g.strokeStyle = rgba(JADE, 0.85);
      g.lineWidth = lw(1.6);
      g.stroke();
    } else if (k.aim === 'ground') {
      const r = Math.min(d, k.range);
      const cx = w.x + ux * r;
      const cy = w.y + uy * r;
      g.strokeStyle = rgba(JADE, 0.5);
      g.lineWidth = lw(1.2);
      g.setLineDash([lw(6), lw(6)]);
      ring(g, w.x, w.y, k.range);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = rgba(ready ? FIRE : col, 0.3);
      ring(g, cx, cy, k.radius);
      g.fill();
      g.strokeStyle = rgba(ready ? [190, 70, 30] : col, 0.9);
      g.lineWidth = lw(1.8);
      g.stroke();
      g.strokeStyle = rgba(JADE, 0.6);
      g.lineWidth = lw(1.2);
      g.beginPath();
      g.moveTo(w.x, w.y);
      g.lineTo(cx, cy);
      g.stroke();
    } else if (k.aim === 'bolt') {
      // 掌心雷 (地刺): where the sky (or the ground) will strike (it does not travel: no line to it)
      const r = Math.min(d, k.range);
      const cx = w.x + ux * r;
      const cy = w.y + uy * r;
      g.strokeStyle = rgba(BOLT_DEEP, 0.45);
      g.lineWidth = lw(1.2);
      g.setLineDash([lw(6), lw(6)]);
      ring(g, w.x, w.y, k.range);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = rgba(ready ? BOLT : col, 0.32);
      ring(g, cx, cy, k.radius);
      g.fill();
      g.strokeStyle = rgba(ready ? BOLT_DEEP : col, 0.95);
      g.lineWidth = lw(1.8);
      g.stroke();
      // (a cross where it lands)
      g.beginPath();
      g.moveTo(cx - 7, cy);
      g.lineTo(cx + 7, cy);
      g.moveTo(cx, cy - 7);
      g.lineTo(cx, cy + 7);
      g.stroke();
    } else if (k.aim === 'dash') {
      // where it will carry you
      g.fillStyle = rgba(col, 0.28);
      band(g, w.x, w.y, ux, uy, k.range, k.width);
      g.fill();
      g.strokeStyle = rgba(ready ? GOLD : col, 0.9);
      g.lineWidth = lw(1.6);
      g.stroke();
      const ex = w.x + ux * k.range;
      const ey = w.y + uy * k.range;
      g.fillStyle = rgba(ready ? GOLD : col, 0.8);
      g.beginPath();
      g.moveTo(ex + ux * 10, ey + uy * 10);
      g.lineTo(ex - uy * 9, ey + ux * 9);
      g.lineTo(ex + uy * 9, ey - ux * 9);
      g.closePath();
      g.fill();
    } else if (k.aim === 'around') {
      g.fillStyle = rgba(ready ? GOLD : col, 0.22);
      ring(g, w.x, w.y, k.radius);
      g.fill();
      g.strokeStyle = rgba(ready ? GOLD : col, 0.9);
      g.lineWidth = lw(1.8);
      g.stroke();
    } else if (k.aim === 'seek') {
      g.strokeStyle = rgba(ready ? FOX : col, 0.6);
      g.lineWidth = lw(1.2);
      g.setLineDash([lw(6), lw(6)]);
      ring(g, w.x, w.y, k.range);
      g.stroke();
      g.setLineDash([]);
    } else if (k.aim === 'self') {
      g.strokeStyle = rgba(GLOW[k.fx] || [110, 160, 220], 0.9);
      g.lineWidth = lw(2);
      ring(g, w.x, w.y, 26);
      g.stroke();
    }
  }
  // 回春: green at your feet while it works
  if (me?.regen) {
    g.strokeStyle = rgba(LEAF, 0.5 + 0.2 * Math.sin(now * 5));
    g.lineWidth = lw(2);
    ring(g, w.x, w.y, 18);
    g.stroke();
  }
  // 金剛: a ring of gold at your feet while it holds
  if (me?.ward) {
    g.strokeStyle = rgba(GOLD, 0.6 + 0.2 * Math.sin(now * 8));
    g.lineWidth = lw(2.4);
    ring(g, w.x, w.y, 22);
    g.stroke();
  }
  // your shield, a pale ring at your feet
  if (me?.shield > 0) {
    g.strokeStyle = `rgba(110,165,225,${0.55 + 0.15 * Math.sin(now * 6)})`;
    g.lineWidth = lw(2.2);
    ring(g, w.x, w.y, 20);
    g.stroke();
  }
  // scorch where a fireball burst; dust where a leap came down; green where the vines hold
  for (const f of C.fx) {
    const p = (now - f.t0) / f.dur;
    // (1.3) where a stroke of the red brush came down on the page: a blot of red, drying
    if (f.kind === 'zhumo') {
      const a = 0.42 * (1 - p * p);
      g.fillStyle = rgba(VERMILION, a);
      ring(g, f.x, f.y, f.r);
      g.fill();
      g.fillStyle = rgba(VERMILION, a * 0.8);
      for (let n = 0; n < 6; n++) {
        const q = (n / 6) * Math.PI * 2 + f.x * 0.01;
        ring(g, f.x + Math.cos(q) * f.r * 1.15, f.y + Math.sin(q) * f.r * 0.9, f.r * (0.12 + 0.06 * (n % 3)));
        g.fill();
      }
    }
    if (f.kind === 'vines') {
      g.fillStyle = rgba(LEAF, 0.16 * (1 - p));
      ring(g, f.x, f.y, f.r);
      g.fill();
      g.strokeStyle = rgba(LEAF, 0.55 * (1 - p));
      g.lineWidth = lw(2);
      ring(g, f.x, f.y, f.r);
      g.stroke();
    }
    if (f.kind === 'fell') {
      g.fillStyle = f.spirit ? rgba(SOUL, 0.25 * (1 - p)) : `rgba(30,26,22,${0.32 * (1 - p)})`;
      ring(g, f.x, f.y, (f.boss ? 30 : 16) * Math.min(1, 0.4 + p * 1.6));
      g.fill();
    }
    // (3.0) 不鞘's third stroke: a circle of white running out over the ground as far as it goes, cut across by the sword
    if (f.kind === 'swordring') {
      const q = Math.min(1, p * 2.2);
      g.fillStyle = `rgba(244,248,255,${0.3 * (1 - p)})`;
      ring(g, f.x, f.y, f.r * q);
      g.fill();
      g.strokeStyle = `rgba(250,252,255,${0.95 * (1 - p)})`;
      g.lineWidth = lw(4.5 * (1 - p) + 1);
      ring(g, f.x, f.y, f.r * q);
      g.stroke();
      g.lineWidth = lw(1.5);
      g.beginPath();
      for (let n = 0; n < 9; n++) {
        const an = n * 2.399 + f.t0;
        const d = f.r * (0.12 + 0.1 * (n % 4)) * q;
        const L = f.r * 0.62 * q;
        const [cx, cy] = [f.x + Math.cos(an) * d, f.y + Math.sin(an) * d];
        g.moveTo(cx - Math.cos(an + 1.2) * L, cy - Math.sin(an + 1.2) * L);
        g.lineTo(cx + Math.cos(an + 1.2) * L, cy + Math.sin(an + 1.2) * L);
      }
      g.stroke();
    }
    // (3.0) a star gone out: the ground white with it, then bare
    if (f.kind === 'starburst') {
      g.fillStyle = `rgba(236,242,255,${0.7 * (1 - p) * (1 - p)})`;
      ring(g, f.x, f.y, f.r * Math.min(1, 0.4 + p * 2.4));
      g.fill();
      g.strokeStyle = rgba(STAR, 0.9 * (1 - p));
      g.lineWidth = lw(3);
      ring(g, f.x, f.y, f.r * Math.min(1.1, 0.3 + p * 1.6));
      g.stroke();
    }
    // (3.2) 衍九's hand come down: the print of it in the ground, going; his fourth stone, and the ground cracked about it
    if (f.kind === 'palm') {
      const a = p < 0.12 ? p / 0.12 : 1 - (p - 0.12) / 0.88;
      palmPrint(g, f.x, f.y, f.r * 0.92, `rgba(74,52,30,${0.62 * a})`);
      g.strokeStyle = `rgba(150,112,62,${0.8 * (1 - p)})`;
      g.lineWidth = lw(3.5 * (1 - p) + 0.5);
      ring(g, f.x, f.y, f.r * Math.min(1.12, 0.5 + p * 1.5));
      g.stroke();
    }
    if (f.kind === 'gostone') {
      g.strokeStyle = `rgba(26,22,24,${0.8 * (1 - p)})`;
      g.lineWidth = lw(2);
      g.beginPath();
      for (let n = 0; n < 9; n++) {
        const an = n * 0.698 + 0.2;
        const q = f.r * (0.55 + 0.4 * ((n * 7) % 5) / 5) * Math.min(1, p * 5);
        g.moveTo(f.x + Math.cos(an) * 20, f.y + Math.sin(an) * 20);
        g.lineTo(f.x + Math.cos(an + 0.1) * q * 0.6, f.y + Math.sin(an + 0.1) * q * 0.6);
        g.lineTo(f.x + Math.cos(an - 0.06) * q, f.y + Math.sin(an - 0.06) * q);
      }
      g.stroke();
      if (p > 0.16) gostone(g, f.x, f.y, 27, Math.min(1, (1 - p) * 2.4));
    }
    if (f.kind === 'thunder') {
      // 掌心雷: the ground lit white where it struck, then a scorch going grey
      g.fillStyle = rgba(p < 0.25 ? BOLT : [50, 50, 60], (p < 0.25 ? 0.55 : 0.28) * (1 - p));
      ring(g, f.x, f.y, f.r * Math.min(1, 0.7 + p));
      g.fill();
      g.strokeStyle = rgba(BOLT_DEEP, 0.85 * (1 - p));
      g.lineWidth = lw(2.4);
      ring(g, f.x, f.y, f.r * (0.4 + p * 0.7));
      g.stroke();
    }
    if (f.kind === 'boom') {
      g.fillStyle = `rgba(60,30,20,${0.3 * (1 - p)})`;
      ring(g, f.x, f.y, f.r * Math.min(1, 0.6 + p * 0.8));
      g.fill();
      g.strokeStyle = rgba(FIRE, 0.8 * (1 - p));
      g.lineWidth = lw(2.5);
      ring(g, f.x, f.y, f.r * (0.5 + p * 0.6));
      g.stroke();
    } else if (f.kind === 'sun') {
      // 大日輪: a wheel of gold light opening out from you over the ground, its spokes turning
      const q = Math.min(1, p * 1.8);
      g.fillStyle = rgba([250, 206, 110], 0.22 * (1 - p));
      ring(g, f.x, f.y, f.r * q);
      g.fill();
      g.strokeStyle = rgba([250, 214, 120], 0.85 * (1 - p));
      g.lineWidth = lw(3);
      ring(g, f.x, f.y, f.r * q);
      g.stroke();
      g.strokeStyle = rgba(GOLD, 0.6 * (1 - p));
      g.lineWidth = lw(1.6);
      g.beginPath();
      for (let n = 0; n < 12; n++) {
        const a = (n / 12) * Math.PI * 2 + p * 0.8;
        g.moveTo(f.x + Math.cos(a) * f.r * q * 0.35, f.y + Math.sin(a) * f.r * q * 0.35);
        g.lineTo(f.x + Math.cos(a) * f.r * q, f.y + Math.sin(a) * f.r * q);
      }
      g.stroke();
    } else if (f.kind === 'sweep') {
      // the sweep of a leg, all the way round
      g.strokeStyle = rgba(GOLD, 0.7 * (1 - p));
      g.lineWidth = lw(3);
      g.beginPath();
      g.arc(f.x, f.y, f.r * (0.6 + 0.4 * p), 0, Math.PI * 2 * Math.min(1, p * 2.5));
      g.stroke();
    } else if (f.kind === 'slashline') {
      // where the sword went through
      g.strokeStyle = `rgba(250,246,236,${0.55 * (1 - p)})`;
      g.lineWidth = lw(6 * (1 - p) + 1);
      g.beginPath();
      g.moveTo(f.x, f.y);
      g.lineTo(f.to[0], f.to[1]);
      g.stroke();
    } else if (f.kind === 'impact') {
      g.strokeStyle = `rgba(120,100,80,${0.55 * (1 - p)})`;
      g.lineWidth = lw(2.4);
      ring(g, f.x, f.y, 10 + p * 30);
      g.stroke();
    } else if (f.kind === 'land') {
      g.strokeStyle = `rgba(120,100,80,${0.5 * (1 - p)})`;
      g.lineWidth = lw(2);
      ring(g, f.x, f.y, 14 + p * 26);
      g.stroke();
    } else if ((f.kind === 'ring' || f.kind === 'roar' || f.kind === 'bloodring' || f.kind === 'bell' || f.kind === 'croak' || f.kind === 'sandring' || f.kind === 'frostring' || f.kind === 'drumring') && f.r) {
      // a shockwave running out to where it reached (a bell's, gold; a toad's croak, the green of its venom; a whirl of
      // sand; frost; (2.1) 夔's leg brought down, the white-blue of the storm)
      const col = f.kind === 'bloodring' ? BLOOD : f.kind === 'roar' ? FIRE : f.kind === 'bell' ? GOLD : f.kind === 'croak' ? VENOM : f.kind === 'sandring' ? SAND : f.kind === 'frostring' ? ICE : f.kind === 'drumring' ? STORM : DUST;
      const r = f.r || 70;
      g.fillStyle = rgba(col, 0.14 * (1 - p));
      ring(g, f.x, f.y, r);
      g.fill();
      g.strokeStyle = rgba(col, 0.8 * (1 - p));
      g.lineWidth = lw(3.5 * (1 - p) + 1);
      ring(g, f.x, f.y, r * (0.3 + 0.7 * Math.min(1, p * 1.7)));
      g.stroke();
    } else if (f.kind === 'sense') {
      // 神識 running out over the ground, a pale ring and a fainter one behind
      for (const [lag, a] of [[0, 0.6], [0.18, 0.3]]) {
        const q = Math.max(0, Math.min(1, (now - f.t0 - lag) / (f.dur * 0.8)));
        if (q <= 0) continue;
        g.strokeStyle = `rgba(150,190,230,${a * (1 - q)})`;
        g.lineWidth = lw(2.4);
        ring(g, f.x, f.y, f.r * q);
        g.stroke();
      }
    } else if (f.kind === 'whirl') {
      // the water opening where you stood: rings running in
      for (const lag of [0, 0.2, 0.4]) {
        const q = Math.max(0, Math.min(1, (now - f.t0 - lag) / (f.dur * 0.7)));
        if (q <= 0 || q >= 1) continue;
        g.strokeStyle = rgba(WATER, 0.7 * (1 - q));
        g.lineWidth = lw(2.2);
        ring(g, f.x, f.y, f.r * (1.2 - q * 0.9));
        g.stroke();
      }
    } else if (f.kind === 'quake' || f.kind === 'spikes') {
      // the ground split open: cracks running out from the heart of it, and dust
      g.strokeStyle = `rgba(60,48,38,${0.85 * (1 - p)})`;
      g.lineWidth = lw(2);
      for (let n = 0; n < 7; n++) {
        const a = n * 0.9 + f.x * 0.013;
        const r = f.r * (0.6 + 0.35 * ((n * 37) % 10) / 10);
        g.beginPath();
        g.moveTo(f.x, f.y);
        g.lineTo(f.x + Math.cos(a) * r * 0.5 + Math.cos(a + 1.2) * 5, f.y + Math.sin(a) * r * 0.5 + Math.sin(a + 1.2) * 5);
        g.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r);
        g.stroke();
      }
      g.strokeStyle = rgba(DUST, 0.6 * (1 - p));
      g.lineWidth = lw(3);
      ring(g, f.x, f.y, f.r * (0.5 + p * 0.6));
      g.stroke();
    } else if (f.kind === 'icespike') {
      // the ground frozen where the ice came up: a white-blue crust, cracks run out across it
      g.fillStyle = rgba(ICE, 0.32 * (1 - p));
      ring(g, f.x, f.y, f.r * Math.min(1, 0.5 + p * 2));
      g.fill();
      g.strokeStyle = rgba([236, 248, 255], 0.8 * (1 - p));
      g.lineWidth = lw(1.4);
      g.beginPath();
      for (let n = 0; n < 6; n++) {
        const a = n * 1.047 + f.x * 0.013;
        const r = f.r * (0.7 + 0.3 * ((n * 37) % 10) / 10);
        g.moveTo(f.x, f.y);
        g.lineTo(f.x + Math.cos(a) * r * 0.5 + Math.cos(a + 1.3) * 4, f.y + Math.sin(a) * r * 0.5 + Math.sin(a + 1.3) * 4);
        g.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r);
      }
      g.stroke();
    } else if (f.kind === 'snowfall') {
      // the snow come down off the slope: a heap of it where it landed, the powder of it thrown wide
      const land = Math.max(0, Math.min(1, (p - 0.25) / 0.2));
      g.fillStyle = rgba(SNOW, 0.6 * land * (1 - p * 0.6));
      ring(g, f.x, f.y, f.r * (0.55 + land * 0.35));
      g.fill();
      g.strokeStyle = rgba([150, 170, 190], 0.6 * land * (1 - p));
      g.lineWidth = lw(1.6);
      ring(g, f.x, f.y, f.r * (0.6 + land * 0.5));
      g.stroke();
    } else if (f.kind === 'sandspout') {
      // the sand heaving up from under where it burst: a mound of it, the hollow it leaves
      g.fillStyle = rgba(SAND, 0.4 * (1 - p));
      ring(g, f.x, f.y, f.r * Math.min(1, 0.4 + p * 1.4));
      g.fill();
      g.strokeStyle = `rgba(120,92,58,${0.7 * (1 - p)})`;
      g.lineWidth = lw(2.2);
      ring(g, f.x, f.y, f.r * (0.6 + p * 0.5));
      g.stroke();
    } else if (f.kind === 'venom') {
      // a splash of venom where it came down
      g.fillStyle = rgba(VENOM, 0.45 * (1 - p));
      for (let n = 0; n < 6; n++) {
        const a = n * 1.05 + f.y * 0.01;
        ring(g, f.x + Math.cos(a) * f.r * 0.6 * (0.4 + p), f.y + Math.sin(a) * f.r * 0.6 * (0.4 + p), 5 * (1 - p) + 2);
        g.fill();
      }
    } else if (f.kind === 'breath' || f.kind === 'spray' || f.kind === 'sand' || f.kind === 'zen' || f.kind === 'frostbreath') {
      // a sheet of fire (or venom, or flung sand, or the gold of a palm, or frost) over the ground in front of it
      g.fillStyle = rgba(f.kind === 'spray' ? VENOM : f.kind === 'sand' ? SAND : f.kind === 'zen' ? GOLD : f.kind === 'frostbreath' ? ICE : FIRE, (f.kind === 'zen' ? 0.3 : 0.42) * (1 - p));
      fan(g, f.x, f.y, f.dir, f.reach * Math.min(1, 0.4 + p * 2), f.arc);
      g.fill();
    } else if (f.kind === 'web' || f.kind === 'icesilk') {
      // a web flung over the ground: threads out from the heart of it, and rings across them (an ice silkworm's: frozen, white-blue)
      const q = Math.min(1, p * 6);
      const fade = p > 0.75 ? (1 - p) / 0.25 : 1;
      if (f.kind === 'icesilk') {
        g.fillStyle = rgba(ICE, 0.22 * fade);
        ring(g, f.x, f.y, f.r * q);
        g.fill();
      }
      g.strokeStyle = f.kind === 'icesilk' ? `rgba(214,238,255,${0.85 * fade})` : `rgba(236,234,226,${0.75 * fade})`;
      g.lineWidth = lw(1.2);
      g.beginPath();
      for (let n = 0; n < 8; n++) {
        const a = n * 0.785 + f.x * 0.01;
        g.moveTo(f.x, f.y);
        g.lineTo(f.x + Math.cos(a) * f.r * q, f.y + Math.sin(a) * f.r * q);
      }
      g.stroke();
      for (const rr of [0.35, 0.65, 0.95]) {
        g.beginPath();
        for (let n = 0; n <= 8; n++) {
          const a = n * 0.785 + f.x * 0.01;
          const x = f.x + Math.cos(a) * f.r * rr * q;
          const y = f.y + Math.sin(a) * f.r * rr * q;
          if (n) g.lineTo(x, y);
          else g.moveTo(x, y);
        }
        g.stroke();
      }
    } else if (f.kind === 'frost') {
      // the cold of the bite, breathed over the ground in front of it
      g.fillStyle = rgba(ICE, 0.26 * (1 - p));
      fan(g, f.x, f.y, f.dir, f.reach + 4, f.arc);
      g.fill();
    } else if (f.kind === 'slash' || f.kind === 'punch' || f.kind === 'cut') {
      // the sweep of the blow, along the ground
      g.fillStyle = f.foe ? rgba(RED, 0.2 * (1 - p)) : `rgba(250,246,236,${0.22 * (1 - p)})`;
      fan(g, f.x, f.y, f.dir, f.reach + 6, f.arc);
      g.fill();
    }
  }
}

/** (3.0) A round of the light with its edge gnawed: dark within, a torn edge of paper about it. */
function bitten(g, x, y, r, a, lw) {
  if (r <= 1 || a <= 0) return;
  const edge = (k) => {
    g.beginPath();
    const n = 26;
    for (let i = 0; i <= n; i++) {
      const an = (i / n) * Math.PI * 2;
      const q = r * k * (0.93 + 0.075 * Math.sin(i * 2.399 + x * 0.05) + 0.045 * Math.sin(i * 5.1 + y * 0.07));
      const px = x + Math.cos(an) * q;
      const py = y + Math.sin(an) * q;
      if (i) g.lineTo(px, py);
      else g.moveTo(px, py);
    }
    g.closePath();
  };
  g.fillStyle = `rgba(14,10,14,${0.6 * a})`;
  edge(1);
  g.fill();
  g.fillStyle = `rgba(14,10,14,${0.3 * a})`;
  edge(0.8);
  g.fill();
  g.strokeStyle = `rgba(226,214,184,${0.85 * a})`;
  g.lineWidth = lw(2.4);
  edge(1);
  g.stroke();
}

// ── in the air ──

/** One world unit's height on the screen at (x, y) (in the drawing's units). */
function unitAt(proj, x, y) {
  const a = proj(x, y, 0);
  const b = proj(x, y, 30);
  return Math.max(0.2, Math.abs(a[1] - b[1]) / 30);
}

/** Moves of the sword: what they strike shows a cut across it. */
const CUTS = new Set(['swordqi', 'swordstep', 'jianzhen', 'feijian']);

/** What each of the 五行 throws off where it lands (and a plain blow: ink). */
const HIT_EL = { 金: [246, 214, 120], 木: [96, 168, 96], 水: [120, 180, 235], 火: [250, 140, 50], 土: [150, 120, 84] };

/**
 * (0.20) The moment a blow lands, at the height of its body: a star of light
 * (larger and brighter for a heavy blow, larger again for a telling one), and
 * what the blow is made of flying off along its way — sparks of 金, leaves of
 * 木, drops of 水, embers of 火, dust of 土; a plain blow throws ink.
 */
function hitFx(ctx, proj, px, f, p, k) {
  const up = (f.tall || 20) * 0.55;
  const [x, y] = proj(f.x, f.y, up);
  const [dx, dy] = f.dir || [0, 0];
  const big = f.crit ? 1.7 : f.blow === 'heavy' ? 1.35 : f.blow === 'ally' || f.blow === 'array' ? 0.7 : 1;
  const u = Math.max(1, k) * px;
  // the star
  const rays = f.crit ? 8 : f.blow === 'heavy' ? 6 : 4;
  const flash = Math.max(0, 1 - p * 2.2);
  if (flash > 0) {
    ctx.strokeStyle = f.crit ? `rgba(255,236,170,${flash})` : `rgba(255,252,240,${0.95 * flash})`;
    ctx.lineWidth = (f.crit ? 2.6 : 1.8) * u;
    for (let n = 0; n < rays; n++) {
      const a = (n / rays) * Math.PI * 2 + (f.t0 * 13) % 1;
      const r0 = (3 + p * 6) * big * u;
      const r1 = (9 + p * 16) * big * u * (n % 2 ? 0.65 : 1);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
      ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      ctx.stroke();
    }
    if (f.crit) {
      ctx.strokeStyle = `rgba(220,60,40,${0.8 * flash})`;
      ctx.lineWidth = 1.6 * u;
      ctx.beginPath();
      ctx.arc(x, y, (6 + p * 22) * u, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // a sword's cut: a bright line across it, drawn out, then gone
  if (CUTS.has(f.of)) {
    const q = Math.min(1, p * 3);
    const fade = 1 - p;
    // (across the way the blow went: on screen, at a slant)
    const [ox, oy] = proj(f.x + dy * 20, f.y - dx * 20, up + 8);
    const [qx, qy] = proj(f.x - dy * 20, f.y + dx * 20, up - 8);
    const mx = (ox + qx) / 2;
    const my = (oy + qy) / 2;
    const ex = mx + (qx - mx) * q;
    const ey = my + (qy - my) * q;
    const sx = mx + (ox - mx) * q;
    const sy = my + (oy - my) * q;
    for (const [wd, c] of [[5, `rgba(150,225,235,${0.4 * fade})`], [1.8, `rgba(255,255,255,${0.95 * fade})`]]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = wd * u;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
  }
  // lightning: it crackles over what it struck
  if (f.of === 'thunder') {
    const fade = 1 - p;
    ctx.strokeStyle = `rgba(200,220,255,${0.95 * fade})`;
    ctx.lineWidth = 1.5 * u;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + ((f.t0 * 37) % 1) * 6 + p * 3;
      let cx = x;
      let cy = y;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let j = 1; j <= 3; j++) {
        const r = j * 6 * u * (0.8 + p);
        const jit = (((i * 7 + j * 13 + Math.floor(p * 12)) % 5) - 2) * 0.35;
        cx = x + Math.cos(a + jit) * r;
        cy = y + Math.sin(a + jit) * r * 0.8;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
    return;
  }
  // what flies off, along the blow (玄冰: shards of ice; 狐火: blue embers)
  const ice = f.of === 'frost';
  const fox = f.of === 'foxfire';
  const col = ice ? [210, 235, 255] : fox ? [110, 160, 255] : HIT_EL[f.el] || null;
  const n = Math.round((f.el ? 7 : 5) * Math.min(1.5, big));
  for (let i = 0; i < n; i++) {
    const seed = ((f.t0 * 977 + i * 0.618) % 1 + 1) % 1;
    const spread = (seed - 0.5) * 2.2;
    // (along the blow's way, fanned out; in screen terms, from where it landed)
    const [ax, ay] = proj(f.x + (dx * Math.cos(spread) - dy * Math.sin(spread)) * 30, f.y + (dy * Math.cos(spread) + dx * Math.sin(spread)) * 30, up);
    const vx = (ax - x) / 30;
    const vy = (ay - y) / 30;
    const go = (10 + seed * 18) * p * big;
    let px2 = x + vx * go;
    let py2 = y + vy * go;
    const fade = 1 - p;
    if (f.el === '火') py2 -= p * 14 * u;
    else if (f.el === '水' || f.el === '土' || !f.el) py2 += p * p * 10 * u;
    if (ice) {
      // shards of ice: thin bright splinters
      ctx.strokeStyle = rgba(col, 0.95 * fade);
      ctx.lineWidth = 1.8 * u;
      ctx.beginPath();
      ctx.moveTo(px2, py2);
      ctx.lineTo(px2 - vx * 5 + 1.5 * u, py2 - vy * 5 - 1.5 * u);
      ctx.stroke();
    } else if (f.el === '金') {
      // sparks: bright streaks
      ctx.strokeStyle = rgba(col, fade);
      ctx.lineWidth = 1.4 * u;
      ctx.beginPath();
      ctx.moveTo(px2, py2);
      ctx.lineTo(px2 - vx * 7, py2 - vy * 7);
      ctx.stroke();
    } else if (f.el === '木') {
      // leaves: small, turning
      ctx.save();
      ctx.translate(px2, py2);
      ctx.rotate(seed * 6 + p * 5);
      ctx.fillStyle = rgba(col, 0.9 * fade);
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.2 * u, 1.4 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (f.el === '土') {
      // dust: puffs that grow and thin out
      ctx.fillStyle = rgba(col, 0.45 * fade);
      ctx.beginPath();
      ctx.arc(px2, py2, (2 + p * 5) * u, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // drops of water, embers of fire, ink of a plain blow
      ctx.fillStyle = col ? rgba(col, 0.95 * fade) : `rgba(30,26,22,${0.75 * fade})`;
      ctx.beginPath();
      ctx.arc(px2, py2, (col ? 1.9 : 1.6 + seed) * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Everything in the air. look: how you are drawn (for the after-images of a
 * dash). font: the family to write with. ((3.1) lit: what is out in the world
 * itself already, in the rich picture — gl/spells.js —: only names, bars,
 * numbers and what it does not know are drawn here.)
 */
export function drawCombatOverlay(ctx, proj, px, s, C, look, t, font, lit = null) {
  const now = C.t;
  const w = s.world;
  const me = C.me;
  ctx.save();
  ctx.lineCap = 'round';
  // after-images of a dash
  if (!lit && me?.trail?.length) {
    for (const tp of me.trail) {
      const age = (now - tp.t0) / 0.3;
      if (age >= 1) continue;
      const [sx, sy] = proj(tp.x, tp.y, 0);
      const k = unitAt(proj, tp.x, tp.y);
      ctx.save();
      ctx.globalAlpha = 0.28 * (1 - age);
      ctx.translate(sx, sy);
      ctx.scale(k, k);
      drawPerson(ctx, 0, 0, look, { t, moving: true, face: w.face || 1 });
      ctx.restore();
    }
  }
  // (2.1) 法相: a figure of you, three times your height, in gold light behind you while it lasts (in, and out again)
  if (!lit && me?.faxiang) {
    const left = me.faxiang.left;
    const a = Math.max(0, Math.min(1, (FAXIANG_LAST - left) / 0.6, left / FAXIANG_FADE));
    const [bx, by] = proj(w.x, w.y - 6, 0);
    const k = unitAt(proj, w.x, w.y);
    const [hx, hy] = proj(w.x, w.y - 6, 104);
    const glow = goldGlow(70 * k);
    if (glow) {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.drawImage(glow, hx - glow.width / 2, hy - glow.height / 2);
      ctx.restore();
    }
    const big = k * 3;
    // (drawn at half the screen's grain or less, and laid down the full size: it is light, a little soft becomes it)
    const fig = goldFigure(look, t * 0.4, w.face || 1, Math.min(big / px / 2, 4));
    ctx.save();
    if (fig) {
      ctx.globalAlpha = 0.5 * a;
      ctx.drawImage(fig, bx - FIG_W * big / 2, by - FIG_FOOT * big, FIG_W * big, FIG_H * big);
    } else {
      ctx.globalAlpha = 0.22 * a;
      ctx.translate(bx, by);
      ctx.scale(big, big);
      drawPerson(ctx, 0, 0, look, { t: t * 0.4, moving: false, face: w.face || 1 });
    }
    ctx.restore();
    // a ring of light behind its head
    ctx.strokeStyle = rgba(GOLD, 0.5 * a * (0.8 + 0.2 * Math.sin(now * 3)));
    ctx.lineWidth = 2.2 * px * Math.max(1, k);
    ctx.beginPath();
    ctx.arc(hx, hy, 22 * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  // what flies
  if (!lit) for (const sh of C.shots) drawShot(ctx, proj, px, sh, now);
  // blows, bursts, cries
  for (const f of C.fx) if (!lit?.knows(f.kind)) drawFx(ctx, proj, px, f, now);
  // (3.2) a bowl of 雲娘's tea, in your hands a moment: steam
  const sip = C.sip === undefined ? 9 : now - C.sip;
  if (!lit && sip >= 0 && sip < 1.5) {
    const k = unitAt(proj, w.x, w.y);
    const a = Math.min(1, sip / 0.15) * (1 - sip / 1.5);
    const [bx, by] = proj(w.x + 7 * (w.face || 1), w.y + 1, 19);
    ctx.fillStyle = `rgba(240,234,222,${a})`;
    ctx.beginPath();
    ctx.ellipse(bx, by, 4.4 * k, 2.6 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${0.75 * a})`;
    ctx.lineWidth = 1.7 * px * Math.max(1, k);
    for (let n = -1; n <= 1; n++) {
      ctx.beginPath();
      ctx.moveTo(bx + n * 2.6 * k, by - 3 * k);
      for (let j = 1; j <= 4; j++) ctx.lineTo(bx + n * 2.6 * k + Math.sin(now * 5 + j * 1.3 + n) * 2 * k, by - (3 + j * (4 + 5 * sip)) * k);
      ctx.stroke();
    }
  }
  // (1.3) whose door each ring of the red brush is on
  if (C.night?.strokes?.length) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const k of C.night.strokes) {
      if (k.done) continue;
      const [x, y] = proj(k.x, k.y - k.r - 10, 0);
      nameTag(ctx, x, y, k.name, 'rgba(176,28,24,1)', px, font);
    }
  }
  // your shield, a pale bubble
  if (!lit && me?.shield > 0) {
    const [cx, cy] = proj(w.x, w.y, 17);
    const k = unitAt(proj, w.x, w.y);
    ctx.strokeStyle = `rgba(120,175,235,${0.6 + 0.15 * Math.sin(now * 6)})`;
    ctx.fillStyle = 'rgba(150,195,240,0.14)';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 15 * k, 22 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // 劍陣: the blades going round you, and the faint circle they cut
  if (!lit && me?.array) {
    const A = me.array;
    const k = unitAt(proj, w.x, w.y);
    const fade = Math.min(1, A.left / 0.4);
    for (let i = 0; i < A.n; i++) {
      const an = A.ang + (i / A.n) * Math.PI * 2;
      const bx = w.x + Math.cos(an) * A.r;
      const by = w.y + Math.sin(an) * A.r;
      const [sx, sy] = proj(bx, by, 15);
      const [tx, ty] = proj(bx - Math.sin(an) * 10, by + Math.cos(an) * 10, 15);
      // a wake behind each, the way it goes round
      const [wx, wy] = proj(bx + Math.sin(an) * 16, by - Math.cos(an) * 16, 15);
      ctx.strokeStyle = rgba(QI, 0.35 * fade);
      ctx.lineWidth = 3 * k;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      sword(ctx, sx, sy, Math.atan2(ty - sy, tx - sx), k * 0.9, px, fade);
    }
  }
  // 金剛: gold about you; 回春: green motes rising off you
  if (!lit && me?.ward) {
    const [cx, cy] = proj(w.x, w.y, 17);
    const k = unitAt(proj, w.x, w.y);
    ctx.strokeStyle = rgba(GOLD, 0.55 + 0.2 * Math.sin(now * 8));
    ctx.lineWidth = 2 * px;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 14 * k, 21 * k, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (!lit && me?.regen) {
    const k = unitAt(proj, w.x, w.y);
    for (let n = 0; n < 7; n++) {
      const q = (now * 0.9 + n / 7) % 1;
      const [mx, my] = proj(w.x + Math.sin(n * 2.3 + now * 1.5) * 12, w.y, 4 + q * 38);
      ctx.fillStyle = rgba(LEAF, 0.95 * (1 - q));
      ctx.beginPath();
      ctx.arc(mx, my, (2.6 - q) * k * Math.max(1, px * 2), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // coiled about you: loops of the snake's body, tightening (or vines, out of the ground, round your
  // legs; or a spider's web, pale and sticky, round the whole of you; or an ice silkworm's frozen silk)
  if (lit) {
    // (out in the world: gl/spells.js)
  } else if (me?.held?.ice) {
    // frozen silk from the ground to your knees: a crust of ice, white-blue, glinting, cracking as you pull
    const k = unitAt(proj, w.x, w.y);
    const H = me.held;
    const u = k * Math.max(1, px * 2);
    for (let n = 0; n < 7; n++) {
      const an = n * 0.9 + 0.3;
      const tall = 9 + (n % 3) * 4;
      const [bx, by] = proj(w.x + Math.cos(an) * 9, w.y + Math.sin(an) * 5, 0);
      const [tx, ty] = proj(w.x + Math.cos(an) * 4, w.y + Math.sin(an) * 2, tall);
      ctx.fillStyle = rgba(n % 2 ? ICE : [214, 238, 255], 0.82);
      ctx.beginPath();
      ctx.moveTo(bx - 3.2 * u, by);
      ctx.lineTo(tx, ty);
      ctx.lineTo(bx + 3.2 * u, by);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(250,253,255,0.8)';
      ctx.lineWidth = 0.7 * u;
      ctx.stroke();
    }
    for (const up of [4, 10]) {
      const [cx, cy] = proj(w.x, w.y, up);
      ctx.strokeStyle = 'rgba(226,244,255,0.9)';
      ctx.lineWidth = 1.4 * u;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 10 * k, 3.6 * k, up * 0.04, 0, Math.PI * 2);
      ctx.stroke();
    }
    // a glint running over it, and (as it lets go) cracks
    const gl = (now * 1.6) % 1;
    const [gx, gy] = proj(w.x - 6 + gl * 12, w.y, 6 + gl * 6);
    ctx.fillStyle = `rgba(255,255,255,${0.9 * Math.sin(gl * Math.PI)})`;
    ctx.beginPath();
    ctx.arc(gx, gy, 1.6 * u, 0, Math.PI * 2);
    ctx.fill();
    if (H.left < 0.5) {
      ctx.strokeStyle = 'rgba(60,90,120,0.7)';
      ctx.lineWidth = 0.8 * u;
      const [cx, cy] = proj(w.x, w.y, 8);
      ctx.beginPath();
      ctx.moveTo(cx - 6 * k, cy - 3 * k);
      ctx.lineTo(cx - 1 * k, cy + 1 * k);
      ctx.lineTo(cx + 2 * k, cy - 2 * k);
      ctx.lineTo(cx + 7 * k, cy + 2 * k);
      ctx.stroke();
    }
  } else if (me?.held?.jaws) {
    // (3.2) 老黿's teeth in you
    const k = unitAt(proj, w.x, w.y);
    const [cx, cy] = proj(w.x, w.y, 13 + Math.sin(now * 13));
    ctx.strokeStyle = 'rgba(255,250,240,0.95)';
    ctx.lineWidth = 2.4 * px;
    for (const m of [1, -1]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 12 * k, m > 0 ? 0.3 : Math.PI + 0.3, m > 0 ? Math.PI - 0.3 : Math.PI * 2 - 0.3);
      ctx.stroke();
    }
  } else if (me?.held) {
    const k = unitAt(proj, w.x, w.y);
    const sq = 1 - 0.08 * Math.sin(now * 9);
    const H = me.held;
    for (const up of H.web ? [5, 12, 19, 26] : H.root ? [3, 8, 13] : [6, 13, 20]) {
      const [cx, cy] = proj(w.x, w.y, up);
      ctx.strokeStyle = H.web ? 'rgba(232,230,222,0.85)' : H.root ? 'rgba(52,104,46,0.95)' : 'rgba(70,90,52,0.95)';
      ctx.lineWidth = (H.web ? 1.6 : 3.4) * k * Math.max(1, px * 2);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 11 * k * sq, 4 * k, H.web ? up * 0.05 : 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = H.web ? 'rgba(255,255,250,0.6)' : 'rgba(150,170,110,0.7)';
      ctx.lineWidth = 1 * k * Math.max(1, px * 2);
      ctx.stroke();
    }
  }
  // flames dancing off the ground where it burns
  for (const pl of C.pools || []) {
    if (lit || pl.kind !== 'fire') continue;
    const fade = Math.max(0, Math.min(1, (pl.until - now) / 0.6));
    for (let n = 0; n < 3; n++) {
      const q = (now * 1.3 + n / 3 + pl.x * 0.01) % 1;
      const a = n * 2.1 + pl.y * 0.02;
      const [fx, fy] = proj(pl.x + Math.cos(a) * pl.r * 0.45, pl.y + Math.sin(a) * pl.r * 0.3, 3 + q * 16);
      const k = unitAt(proj, pl.x, pl.y);
      ctx.fillStyle = rgba(q < 0.4 ? [255, 210, 110] : FIRE, 0.75 * (1 - q) * fade);
      ctx.beginPath();
      ctx.arc(fx, fy, (3.2 - q * 2) * k * Math.max(1, px * 2), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // (3.2) one shut up in its shell, going round: the air torn in rings about it
  for (const b of C.beasts || []) {
    if (lit || (b.state !== 'windup' && b.state !== 'leap') || BEAST_MOVES[b.move]?.fx !== 'spin') continue;
    const on = b.state === 'leap' ? 1 : Math.max(0, Math.min(1, (b.st / (b.wind || 1)) * 1.7 - 0.5));
    const k = unitAt(proj, b.x, b.y);
    ctx.lineCap = 'round';
    for (let n = 0; n < 3; n++) {
      const [cx, cy] = proj(b.x, b.y, 6 + n * 6);
      const a = -now * 20 + n * 2.1;
      ctx.strokeStyle = `rgba(244,250,255,${0.7 * on})`;
      ctx.lineWidth = (2.2 - n * 0.4) * px;
      ctx.beginPath();
      ctx.ellipse(cx, cy, (47 - n * 4) * k, (17 - n * 2) * k, 0, a, a + 1.3);
      ctx.stroke();
    }
  }
  // over each of them: what it is, its realm, its blood
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tags = [];
  for (const b of C.beasts || []) {
    if (b.state === 'gone' || b.state === 'vanished' || b.state === 'dead' || (b.fade || 0) > 0.5) continue;
    // (1.3) the book open across the sky ((3.1) and a cloud of thunder): its bar is the one at the top of the screen, not a thing in the street
    if (b.def.night || b.def.cloud) continue;
    const near = Math.hypot(b.x - w.x, b.y - w.y);
    if (b.state === 'hide') {
      // something in the long grass: it stirs as you come near (your 神識 has found it: marked)
      if (b.sensedT > now) {
        const [hx, hy] = proj(b.x, b.y, b.R.tall + 10);
        mark(ctx, hx, hy, '伏', 'rgba(168,50,42,0.9)', px, font);
      } else if (near < 260) rustle(ctx, proj, px, b, now, near);
      continue;
    }
    if (near > 520) continue;
    // ((3.1) in the round they are no taller than they stand: gl/figure.js; a card is drawn taller, to be seen from above)
    const top = lit?.topOf?.(b);
    const [sx, sy] = proj(b.x, b.y, top ? top + 7 : lit && b.R.person ? (b.R.tall + 9) * 0.74 : b.R.tall + 9 + (b.K.spirit ? 6 : 0));
    if (b.state === 'stun' && !lit) reel(ctx, sx, sy + 14 * px, px, now);
    if (b.side === 'ally') {
      // one at your side: name and blood in jade
      if (b.state === 'down') nameTag(ctx, sx, sy + 18 * px, `${b.name}（倒地）`, 'rgba(90,86,78,0.9)', px, font);
      else if (b.armed && b.state !== 'leave') tags.push({ b, x: sx, y: sy, ally: true });
      continue;
    }
    if (b.state === 'notice') mark(ctx, sx, sy - 4 * px, '？', 'rgba(35,32,27,0.9)', px, font);
    else if (b.state === 'yield') say(ctx, sx, sy - 4 * px, b.def.spar ? '承讓。' : '饒命！', px, font);
    else if (b.state === 'approach' || b.state === 'talk') nameTag(ctx, sx, sy, b.name, 'rgba(35,32,27,0.92)', px, font);
    else if (b.aggro && b.armed) tags.push({ b, x: sx, y: sy });
    else if (b.state === 'flee') mark(ctx, sx, sy, '…', 'rgba(35,32,27,0.7)', px, font);
  }
  // (numbers under names: a name stands still and is read, a number is seen as it goes)
  drawPops(ctx, proj, px, C.pops, now, font, w);
  if (tags.length) {
    // (you, from the feet to the crown: nothing lies over you)
    const [fx, fy] = proj(w.x, w.y, 0);
    const [, ty] = proj(w.x, w.y, 40);
    drawTags(ctx, tags, { px, font, now, target: me?.target ?? null, you: { x: fx, y: (fy + ty) / 2, w: 20 * unitAt(proj, w.x, w.y), h: Math.max(8 * px, fy - ty) } });
  }
  ctx.restore();
}

/** A few words said aloud, in a bubble. */
function say(ctx, x, y, text, px, font) {
  ctx.font = `700 ${12 * px}px ${font}`;
  const wd = ctx.measureText(text).width + 12 * px;
  const ht = 18 * px;
  ctx.fillStyle = 'rgba(250,246,236,0.95)';
  ctx.strokeStyle = 'rgba(35,32,27,0.7)';
  ctx.lineWidth = 1 * px;
  ctx.beginPath();
  ctx.rect(x - wd / 2, y - ht / 2, wd, ht);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(35,32,27,1)';
  ctx.fillText(text, x, y + 0.5 * px);
}

/** Reeling: little stars going round its head. */
function reel(ctx, x, y, px, now) {
  for (let n = 0; n < 3; n++) {
    const a = now * 6 + (n / 3) * Math.PI * 2;
    ctx.fillStyle = 'rgba(214,170,70,0.95)';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 10 * px, y + Math.sin(a) * 3.5 * px, 2.2 * px, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Grass stirring where something lies hidden: faster, the closer you come. */
function rustle(ctx, proj, px, b, now, near) {
  const k = unitAt(proj, b.x, b.y);
  // ((3.0) stones by the road: they are there to be seen — art/scenery.js draws them; the one thing: dust, as you come near)
  if (b.R.lair === 'rubble') return;
  // ((3.0) under the mud: rings on the water)
  if (b.R.lair === 'water') {
    for (let n = 0; n < 3; n++) {
      const q = (now * (near < 170 ? 0.9 : 0.5) + n / 3) % 1;
      const [x, y] = proj(b.x, b.y, 0);
      ctx.strokeStyle = `rgba(196,212,236,${(0.75 - near / 480) * (1 - q)})`;
      ctx.lineWidth = 1.6 * px;
      ctx.beginPath();
      ctx.ellipse(x, y, (5 + q * 24) * k, (2.4 + q * 11) * k, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  const fast = near < 140 ? 9 : 4;
  ctx.strokeStyle = `rgba(62,88,56,${0.75 - near / 520})`;
  ctx.lineWidth = 1.3 * px;
  for (let n = 0; n < 5; n++) {
    const ox = (n - 2) * 4.5;
    const [x, y] = proj(b.x + ox, b.y + (n % 2) * 2, 0);
    const sway = Math.sin(now * fast + n * 1.7) * 2.6 * k;
    const h = (7 + (n % 3) * 2.5) * k;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + sway * 0.3, y - h * 0.6, x + sway, y - h);
    ctx.stroke();
  }
}

function mark(ctx, x, y, ch, col, px, font) {
  ctx.font = `700 ${15 * px}px ${font}`;
  ctx.lineWidth = 3 * px;
  ctx.strokeStyle = 'rgba(250,246,236,0.85)';
  ctx.strokeText(ch, x, y);
  ctx.fillStyle = col;
  ctx.fillText(ch, x, y);
}

/** A small 劍, its point along angle a: blade, guard, hilt (k: its scale here). */
function sword(ctx, x, y, a, k, px, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = `rgba(228,238,242,${alpha})`;
  ctx.strokeStyle = `rgba(56,66,76,${0.85 * alpha})`;
  ctx.lineWidth = 0.7 * px;
  ctx.beginPath();
  ctx.moveTo(15 * k, 0);
  ctx.lineTo(1 * k, -1.7 * k);
  ctx.lineTo(-4 * k, -1.5 * k);
  ctx.lineTo(-4 * k, 1.5 * k);
  ctx.lineTo(1 * k, 1.7 * k);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = `rgba(160,124,50,${alpha})`;
  ctx.fillRect(-5.6 * k, -3.2 * k, 1.8 * k, 6.4 * k);
  ctx.fillStyle = `rgba(58,40,30,${alpha})`;
  ctx.fillRect(-10.5 * k, -1 * k, 5 * k, 2 * k);
  ctx.restore();
}

function drawShot(ctx, proj, px, sh, now) {
  const [x, y] = proj(sh.x, sh.y, 15);
  const [x2, y2] = proj(sh.x + sh.ux * 10, sh.y + sh.uy * 10, 15);
  const a = Math.atan2(y2 - y, x2 - x);
  const k = unitAt(proj, sh.x, sh.y);
  if (sh.kind === 'fire') {
    // a ball of fire with a tail of sparks
    for (let n = 4; n >= 1; n--) {
      const [tx, ty] = proj(sh.x - sh.ux * n * 9, sh.y - sh.uy * n * 9, 15 + Math.sin(now * 20 + n) * 1.5);
      ctx.fillStyle = rgba(FIRE, 0.35 - n * 0.06);
      ctx.beginPath();
      ctx.arc(tx, ty, (6 - n) * k, 0, Math.PI * 2);
      ctx.fill();
    }
    const r = 7 * k;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.9);
    g.addColorStop(0, 'rgba(255,248,210,1)');
    g.addColorStop(0.35, 'rgba(250,170,60,0.95)');
    g.addColorStop(0.75, 'rgba(220,70,30,0.5)');
    g.addColorStop(1, 'rgba(200,50,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (sh.kind === 'rock' || sh.kind === 'stone') {
    // a stone the size of a fist, tumbling ((3.0) or as big as a jar: one of 石儡's own)
    const big = sh.kind === 'stone' ? 2.1 : 1;
    ctx.save();
    ctx.translate(x, y - 4 * k);
    ctx.rotate((now * 9) / big + sh.x * 0.05);
    ctx.scale(big, big);
    ctx.fillStyle = big > 1 ? 'rgba(112,110,118,1)' : 'rgba(120,112,100,1)';
    ctx.strokeStyle = rgba(INK, 0.85);
    ctx.lineWidth = 0.9 * px;
    ctx.beginPath();
    ctx.moveTo(-5 * k, -2 * k);
    ctx.lineTo(-1 * k, -5 * k);
    ctx.lineTo(5 * k, -3 * k);
    ctx.lineTo(5 * k, 3 * k);
    ctx.lineTo(0, 5 * k);
    ctx.lineTo(-5 * k, 3 * k);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (sh.kind === 'snowball') {
    // a lump of ice and packed snow heaved by a snow ape, as big as a man's head, tumbling, powder shed behind it
    for (let n = 5; n >= 1; n--) {
      const [tx, ty] = proj(sh.x - sh.ux * n * 9 + Math.sin(n * 2.1) * 3, sh.y - sh.uy * n * 9, 15 + Math.cos(now * 7 + n) * 2);
      ctx.fillStyle = rgba(SNOW, 0.5 - n * 0.08);
      ctx.beginPath();
      ctx.arc(tx, ty, (7 - n) * k, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(x, y - 6 * k);
    ctx.rotate(now * 6 + sh.x * 0.05);
    const r = 10 * k;
    ctx.fillStyle = 'rgba(232,240,248,1)';
    ctx.strokeStyle = 'rgba(120,140,160,0.9)';
    ctx.lineWidth = 0.9 * px;
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.2);
    ctx.lineTo(-r * 0.5, -r * 0.9);
    ctx.lineTo(r * 0.4, -r);
    ctx.lineTo(r, -r * 0.3);
    ctx.lineTo(r * 0.8, r * 0.6);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.8, r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // the ice in it, a blue facet
    ctx.fillStyle = rgba(ICE_DEEP, 0.55);
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, -r * 0.5);
    ctx.lineTo(r * 0.5, -r * 0.2);
    ctx.lineTo(r * 0.1, r * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  if (sh.kind === 'water') {
    // a jet of lake water: a bright head, spray trailing
    for (let n = 5; n >= 1; n--) {
      const [tx, ty] = proj(sh.x - sh.ux * n * 7 + Math.sin(now * 13 + n) * 2, sh.y - sh.uy * n * 7, 14 + Math.cos(now * 9 + n) * 1.5);
      ctx.fillStyle = rgba(WATER, 0.42 - n * 0.07);
      ctx.beginPath();
      ctx.arc(tx, ty, (5.5 - n * 0.7) * k, 0, Math.PI * 2);
      ctx.fill();
    }
    const r = 6 * k;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r * 1.6);
    gr.addColorStop(0, 'rgba(236,248,255,1)');
    gr.addColorStop(0.5, rgba(WATER, 0.85));
    gr.addColorStop(1, rgba(WATER, 0));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (sh.kind === 'feijian') {
    // the sword itself, point first (hilt first, coming home), a thin bright wake
    const [bx, by] = proj(sh.x - sh.ux * 34, sh.y - sh.uy * 34, 15);
    const tail = ctx.createLinearGradient(bx, by, x, y);
    tail.addColorStop(0, rgba(QI, 0));
    tail.addColorStop(1, rgba(QI, 0.55));
    ctx.strokeStyle = tail;
    ctx.lineWidth = 3 * k;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(x, y);
    ctx.stroke();
    sword(ctx, x, y, sh.home ? a + Math.PI : a, k, px);
    return;
  }
  if (sh.kind === 'frost') {
    // a shard of ice, a trail of cold mist
    for (let n = 4; n >= 1; n--) {
      const [tx, ty] = proj(sh.x - sh.ux * n * 8, sh.y - sh.uy * n * 8, 15 + Math.sin(now * 11 + n) * 1.2);
      ctx.fillStyle = rgba(ICE, 0.3 - n * 0.06);
      ctx.beginPath();
      ctx.arc(tx, ty, (5.5 - n) * k, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(228,245,255,0.97)';
    ctx.strokeStyle = rgba(ICE_DEEP, 0.9);
    ctx.lineWidth = 0.9 * px;
    ctx.beginPath();
    ctx.moveTo(12 * k, 0);
    ctx.lineTo(-3 * k, -3.6 * k);
    ctx.lineTo(-8 * k, 0);
    ctx.lineTo(-3 * k, 3.6 * k);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (sh.kind === 'vine') {
    // a seed of green light, flung to where the vines will come up
    ctx.fillStyle = rgba(LEAF, 0.35);
    ctx.beginPath();
    ctx.arc(x, y, 6 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(214,246,196,0.95)';
    ctx.beginPath();
    ctx.arc(x, y, 2.6 * k, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (sh.kind === 'arrow') {
    ctx.strokeStyle = rgba(INK, 0.9);
    ctx.lineWidth = 1.4 * px;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(a) * 12 * k, y - Math.sin(a) * 12 * k);
    ctx.lineTo(x, y);
    ctx.stroke();
    return;
  }
  if (sh.kind === 'mirror') {
    // a shaft of pale gold light off the mirror
    const [bx, by] = proj(sh.x - sh.ux * 60, sh.y - sh.uy * 60, 15);
    const beam = ctx.createLinearGradient(bx, by, x, y);
    beam.addColorStop(0, 'rgba(246,232,170,0)');
    beam.addColorStop(1, 'rgba(250,240,190,0.75)');
    ctx.strokeStyle = beam;
    ctx.lineWidth = 12 * k;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,252,236,0.95)';
    ctx.beginPath();
    ctx.arc(x, y, 5 * k, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (sh.kind === 'qi') {
    // a small bolt of 靈力, a short bright tail
    const [bx, by] = proj(sh.x - sh.ux * 18, sh.y - sh.uy * 18, 15);
    const tail = ctx.createLinearGradient(bx, by, x, y);
    tail.addColorStop(0, rgba(QI, 0));
    tail.addColorStop(1, rgba(QI, 0.6));
    ctx.strokeStyle = tail;
    ctx.lineWidth = 4 * k;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = 'rgba(240,252,255,0.95)';
    ctx.beginPath();
    ctx.arc(x, y, 3.2 * k, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (sh.kind === 'foxfire') {
    // a flame of cold blue, flickering as it turns
    const fl = 1 + Math.sin(now * 24 + (sh.seek || 0) * 2) * 0.15;
    for (let n = 3; n >= 1; n--) {
      const [tx, ty] = proj(sh.x - sh.ux * n * 7, sh.y - sh.uy * n * 7, 16 + n);
      ctx.fillStyle = rgba(FOX, 0.28 - n * 0.06);
      ctx.beginPath();
      ctx.arc(tx, ty, (5 - n) * k, 0, Math.PI * 2);
      ctx.fill();
    }
    const r = 6 * k * fl;
    const g = ctx.createRadialGradient(x, y + r * 0.3, 0, x, y, r * 1.8);
    g.addColorStop(0, 'rgba(235,245,255,1)');
    g.addColorStop(0.45, rgba(FOX, 0.9));
    g.addColorStop(1, rgba(FOX, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.9);
    ctx.quadraticCurveTo(x + r * 1.2, y, x, y + r);
    ctx.quadraticCurveTo(x - r * 1.2, y, x, y - r * 1.9);
    ctx.fill();
    return;
  }
  if (sh.kind === 'beads') {
    // a prayer bead flung, spinning, gold edged in light, a short gleam behind it
    for (let n = 3; n >= 1; n--) {
      const [tx, ty] = proj(sh.x - sh.ux * n * 6, sh.y - sh.uy * n * 6, 15);
      ctx.fillStyle = rgba(GOLD, 0.3 - n * 0.07);
      ctx.beginPath();
      ctx.arc(tx, ty, (4.5 - n) * k, 0, Math.PI * 2);
      ctx.fill();
    }
    const r = 3.6 * k * Math.max(1, px * 2);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
    g.addColorStop(0, 'rgba(255,246,200,0.9)');
    g.addColorStop(0.5, rgba(GOLD, 0.45));
    g.addColorStop(1, rgba(GOLD, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(122,82,40,1)';
    ctx.strokeStyle = 'rgba(240,206,120,1)';
    ctx.lineWidth = 0.8 * px * Math.max(1, k);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // the hole bored through it, turning
    const sp = now * 14 + sh.x * 0.1;
    ctx.fillStyle = 'rgba(40,26,14,0.9)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.3, r * 0.3 * Math.abs(Math.cos(sp)), sp, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (sh.kind === 'star') {
    // starlight out of a stone guard's eyes: a long cold beam, a hard white point, motes falling off it
    const wake = Math.min(sh.went || 60, 150);
    const [bx, by] = proj(sh.x - sh.ux * wake, sh.y - sh.uy * wake, 15);
    const tail = ctx.createLinearGradient(bx, by, x, y);
    tail.addColorStop(0, rgba(STAR, 0));
    tail.addColorStop(1, rgba(STAR, 0.6));
    ctx.strokeStyle = tail;
    ctx.lineWidth = 7 * k;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(250,252,255,0.9)';
    ctx.lineWidth = 1.4 * px * Math.max(1, k);
    ctx.stroke();
    for (let n = 0; n < 5; n++) {
      const q = ((now * 2.2 + n * 0.2) % 1) * Math.min(1, wake / 150);
      const [mx, my] = proj(sh.x - sh.ux * wake * q + Math.sin(n * 7.1) * 6, sh.y - sh.uy * wake * q + Math.cos(n * 5.3) * 5, 15 - q * 10);
      ctx.fillStyle = rgba(STAR, 0.8 * (1 - q));
      ctx.fillRect(mx - k, my - k, 2 * k, 2 * k);
    }
    const r = 6 * k;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, rgba(STAR, 0.9));
    g.addColorStop(1, rgba(STAR, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.2, 0, Math.PI * 2);
    ctx.fill();
    // a four-pointed glint
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 0.9 * px * Math.max(1, k);
    ctx.beginPath();
    ctx.moveTo(x - r * 1.8, y);
    ctx.lineTo(x + r * 1.8, y);
    ctx.moveTo(x, y - r * 1.8);
    ctx.lineTo(x, y + r * 1.8);
    ctx.stroke();
    return;
  }
  if (sh.kind === 'soul') {
    // a pale bolt of cold, wisps trailing off it
    for (let n = 5; n >= 1; n--) {
      const [tx, ty] = proj(sh.x - sh.ux * n * 7 + Math.sin(now * 9 + n) * 3, sh.y - sh.uy * n * 7, 15 + Math.cos(now * 7 + n) * 2);
      ctx.fillStyle = rgba(SOUL, 0.3 - n * 0.05);
      ctx.beginPath();
      ctx.arc(tx, ty, (6.5 - n) * k, 0, Math.PI * 2);
      ctx.fill();
    }
    const r = 7 * k;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.8);
    g.addColorStop(0, 'rgba(245,250,255,1)');
    g.addColorStop(0.4, rgba(SOUL, 0.85));
    g.addColorStop(1, rgba(SOUL, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // sword qi: a crescent of cold light, a faint wake behind it (red, thrown at you)
  const col = sh.kind === 'foeqi' ? FOE_QI : sh.kind === 'bloodqi' ? BLOOD : QI;
  const core = sh.kind === 'foeqi' ? 'rgba(255,236,230,0.95)' : sh.kind === 'bloodqi' ? 'rgba(255,200,196,0.95)' : 'rgba(235,252,255,0.95)';
  // (0.20) the way it cut: a long wake from where it was loosed, a bright thread down its middle
  const wake = Math.min(sh.went || 40, sh.kind === 'swordqi' ? 110 : 40);
  const [bx, by] = proj(sh.x - sh.ux * wake, sh.y - sh.uy * wake, 15);
  const tail = ctx.createLinearGradient(bx, by, x, y);
  tail.addColorStop(0, rgba(col, 0));
  tail.addColorStop(1, rgba(col, 0.45));
  ctx.strokeStyle = tail;
  ctx.lineWidth = 5 * k;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(x, y);
  ctx.stroke();
  if (sh.kind === 'swordqi') {
    const thread = ctx.createLinearGradient(bx, by, x, y);
    thread.addColorStop(0, 'rgba(255,255,255,0)');
    thread.addColorStop(1, 'rgba(255,255,255,0.8)');
    ctx.strokeStyle = thread;
    ctx.lineWidth = 1.2 * px * Math.max(1, k);
    ctx.stroke();
  }
  const r = 13 * k;
  // after-images of the crescent along its way
  if (sh.kind === 'swordqi') {
    for (let n = 1; n <= 3; n++) {
      const back = n * 16;
      if (back > (sh.went || 0)) break;
      const [ax, ay] = proj(sh.x - sh.ux * back, sh.y - sh.uy * back, 15);
      ctx.strokeStyle = rgba(col, 0.32 - n * 0.08);
      ctx.lineWidth = (3.2 - n * 0.6) * px * Math.max(1, k);
      ctx.beginPath();
      ctx.arc(ax - Math.cos(a) * r * 0.55, ay - Math.sin(a) * r * 0.55, r * (1 - n * 0.08), a - 1.1, a + 1.1);
      ctx.stroke();
    }
  }
  for (const [wd, c] of [[7, rgba(col, 0.35)], [3.2, core]]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = wd * px * Math.max(1, k);
    ctx.beginPath();
    ctx.arc(x - Math.cos(a) * r * 0.55, y - Math.sin(a) * r * 0.55, r, a - 1.15, a + 1.15);
    ctx.stroke();
  }
}

function drawFx(ctx, proj, px, f, now) {
  const p = Math.min(1, (now - f.t0) / f.dur);
  const k = unitAt(proj, f.x, f.y);
  switch (f.kind) {
    case 'palm': {
      // (3.2) 衍九's hand: out of the cloud, down, and through the ground
      const fall = Math.min(1, p / 0.16);
      const a = p < 0.16 ? 0.9 : Math.max(0, 0.9 - (p - 0.16) * 3);
      const r = f.r * 0.8 * k;
      if (a > 0) {
        const [hx, hy] = proj(f.x, f.y, 130 * (1 - fall) * (1 - fall));
        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(1, 0.72);
        palmPrint(ctx, 0, 0, r * 1.06, `rgba(255,244,214,${0.5 * a})`);
        palmPrint(ctx, 0, 0, r, `rgba(206,166,92,${a})`);
        ctx.restore();
      }
      // what it throws up
      const q = Math.max(0, (p - 0.12) / 0.88);
      for (let n = 0; q > 0 && n < 9; n++) {
        const an = n * 0.698 + f.x * 0.01;
        const [dx, dy] = proj(f.x + Math.cos(an) * f.r * (0.7 + q * 0.5), f.y + Math.sin(an) * f.r * (0.7 + q * 0.5), 5 + 14 * q);
        ctx.fillStyle = `rgba(186,154,108,${0.42 * (1 - q)})`;
        ctx.beginPath();
        ctx.arc(dx, dy, (4 + 9 * q) * k, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'gostone': {
      // (3.2) …and the fourth stone, from as high
      const fall = Math.min(1, p / 0.16);
      if (fall < 1) {
        const [hx, hy] = proj(f.x, f.y, 190 * (1 - fall * fall));
        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(1, 0.8);
        gostone(ctx, 0, 0, 27 * k, 1);
        ctx.restore();
      }
      const q = Math.max(0, (p - 0.14) / 0.86);
      for (let n = 0; q > 0 && n < 10; n++) {
        const an = n * 0.628 + 0.3;
        const [dx, dy] = proj(f.x + Math.cos(an) * f.r * (0.4 + q * 0.75), f.y + Math.sin(an) * f.r * (0.4 + q * 0.75), 4 + 10 * q);
        ctx.fillStyle = `rgba(204,192,170,${0.5 * (1 - q)})`;
        ctx.beginPath();
        ctx.arc(dx, dy, (4 + 8 * q) * k, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'swordring': {
      // (3.0) 不鞘's third: the light of one sword standing everywhere at once — thin white lines, straight up, all over the ground
      const fade = p < 0.18 ? p / 0.18 : 1 - (p - 0.18) / 0.82;
      ctx.lineCap = 'round';
      for (let n = 0; n < 30; n++) {
        const an = n * 2.399;
        const d = f.r * Math.sqrt((n + 0.5) / 30);
        const [bx, by] = proj(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, 0);
        const [tx, ty] = proj(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, 40 + (n % 5) * 13);
        for (const [wd, a] of [[4.5, 0.22], [1.3, 0.95]]) {
          ctx.strokeStyle = `rgba(246,250,255,${a * fade})`;
          ctx.lineWidth = wd * px * Math.max(1, k);
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + (tx - bx) * Math.min(1, p * 5), by + (ty - by) * Math.min(1, p * 5));
          ctx.stroke();
        }
      }
      break;
    }
    case 'darkbite': {
      // (3.0) 天蠹母 eats the light: two rows of teeth shut on the ground, and the dark is there where they met
      const [cx, cy] = proj(f.x, f.y, 0);
      const r = f.r * 2.6 * k;
      const shut = Math.min(1, p * 2.6);
      ctx.fillStyle = `rgba(14,10,14,${0.8 * (1 - p)})`;
      for (const side of [-1, 1]) {
        const y0 = cy + side * r * 0.62 * (1 - shut);
        ctx.beginPath();
        ctx.moveTo(cx - r, y0);
        for (let i = 0; i <= 8; i++) ctx.lineTo(cx - r + (i / 8) * 2 * r, y0 - side * (i % 2 ? r * 0.26 : 0));
        ctx.quadraticCurveTo(cx, y0 + side * r * 0.9, cx - r, y0);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'glare': {
      // (3.0) the light come down on her: a shaft of it, pale gold, that she cannot move in
      const [gx, gy] = proj(f.x, f.y, 0);
      const [, ty] = proj(f.x, f.y, 190);
      const a = p < 0.12 ? p / 0.12 : 1 - (p - 0.12) / 0.88;
      const wd = 46 * k;
      const g = ctx.createLinearGradient(0, ty, 0, gy);
      g.addColorStop(0, 'rgba(255,240,196,0)');
      g.addColorStop(1, `rgba(255,240,196,${0.75 * a})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(gx - wd * 0.6, ty);
      ctx.lineTo(gx + wd * 0.6, ty);
      ctx.lineTo(gx + wd, gy);
      ctx.quadraticCurveTo(gx, gy + wd * 0.8, gx - wd, gy);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'swordrain': {
      // (3.0.3) 劍池's swords come down where it marked, stand in the ground a moment, and are gone
      const al = 1 - Math.max(0, (p - 0.55) / 0.45);
      ctx.lineCap = 'round';
      for (let n = 0; n < 6; n++) {
        const an = n * 2.399 + f.x * 0.013;
        const d = f.r * 0.8 * Math.sqrt((n + 0.4) / 6);
        const up = 90 * Math.max(0, 1 - p / (0.08 + n * 0.025));
        const [ax, ay] = proj(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, up);
        const [ox, oy] = proj(f.x + Math.cos(an) * d + 6, f.y + Math.sin(an) * d - 2, up + 32);
        for (const [wd, col] of [[4.2, rgba(INK, 0.7 * al)], [2.4, `rgba(226,238,250,${0.98 * al})`]]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = wd * px * Math.max(1, k);
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(ax, ay);
          ctx.stroke();
        }
        // (its guard)
        const [gx, gy] = [ax + (ox - ax) * 0.72, ay + (oy - ay) * 0.72];
        ctx.strokeStyle = `rgba(196,164,96,${0.95 * al})`;
        ctx.lineWidth = 2 * px * Math.max(1, k);
        ctx.beginPath();
        ctx.moveTo(gx - 4 * px * k, gy);
        ctx.lineTo(gx + 4 * px * k, gy);
        ctx.stroke();
      }
      break;
    }
    case 'starburst': {
      // (3.0) a star going out all at once: white, then splinters of it flying
      const [cx, cy] = proj(f.x, f.y, 14);
      const r = f.r * k;
      const flash = Math.max(0, 1 - p * 2.4);
      if (flash > 0) {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * (0.6 + p));
        g.addColorStop(0, `rgba(255,255,255,${0.95 * flash})`);
        g.addColorStop(0.5, `rgba(206,220,255,${0.6 * flash})`);
        g.addColorStop(1, 'rgba(160,190,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r * (0.6 + p), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.lineCap = 'round';
      for (let n = 0; n < 14; n++) {
        const an = n * 2.399 + f.t0;
        const d = f.r * (0.2 + p * (0.7 + 0.3 * ((n * 37) % 10) / 10));
        const up = 14 + Math.sin(p * Math.PI) * (16 + (n % 4) * 9);
        const [ax, ay] = proj(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, up);
        const [ox, oy] = proj(f.x + Math.cos(an) * d * 0.82, f.y + Math.sin(an) * d * 0.82, up);
        ctx.strokeStyle = `rgba(232,240,255,${0.95 * (1 - p)})`;
        ctx.lineWidth = 1.9 * px * Math.max(1, k);
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ax, ay);
        ctx.stroke();
      }
      break;
    }
    case 'faxiang': {
      // (2.1) 法相 called up: a ring of gold bursting out along the ground, and light going up where it will stand
      const [gx, gy] = proj(f.x, f.y, 0);
      const r = (30 + p * 120) * k;
      ctx.strokeStyle = rgba(GOLD, 0.75 * (1 - p));
      ctx.lineWidth = 3 * px * Math.max(1, k);
      ctx.beginPath();
      ctx.ellipse(gx, gy, r, r * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
      const [tx, ty] = proj(f.x, f.y, 40 + p * 140);
      const g = ctx.createLinearGradient(gx, gy, tx, ty);
      g.addColorStop(0, rgba(GOLD, 0.45 * (1 - p)));
      g.addColorStop(1, rgba(GOLD, 0));
      ctx.fillStyle = g;
      ctx.fillRect(Math.min(gx, tx) - 16 * k, Math.min(gy, ty), 32 * k, Math.abs(gy - ty));
      break;
    }
    case 'zhubi': {
      // (1.3) the red brush: one broad stroke out of the sky, tapering, and where it meets the ground a splash
      // (held: it found you there, and no word — it breaks up into red dust)
      const [gx, gy] = proj(f.x, f.y, 0);
      const [tx, ty] = proj(f.x - 30, f.y, 420);
      const fall = Math.min(1, p * 3.2);
      const fade = p < 0.3 ? 1 : 1 - (p - 0.3) / 0.7;
      const ex = tx + (gx - tx) * fall;
      const ey = ty + (gy - ty) * fall;
      ctx.lineCap = 'round';
      for (const [wd, col] of [[26, `rgba(196,36,30,${0.22 * fade})`], [18, `rgba(196,36,30,${0.85 * fade})`], [7, `rgba(150,24,20,${0.3 * fade})`]]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = wd * px * Math.max(1, k);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo((tx + ex) / 2 + 18 * px * k, (ty + ey) / 2, ex, ey);
        ctx.stroke();
      }
      if (fall >= 1) {
        const q = (p - 0.31) / 0.69;
        const r = f.r * k * (f.held ? 0.5 + q * 1.1 : 0.7 + q * 0.5);
        ctx.fillStyle = f.held ? `rgba(220,90,80,${0.5 * (1 - q)})` : `rgba(196,36,30,${0.7 * (1 - q)})`;
        for (let n = 0; n < (f.held ? 10 : 7); n++) {
          const a = (n / (f.held ? 10 : 7)) * Math.PI * 2 + f.t0;
          const d = r * (f.held ? 1 : 0.6 + (n % 3) * 0.2);
          ctx.beginPath();
          ctx.arc(gx + Math.cos(a) * d, gy + Math.sin(a) * d * 0.5, (f.held ? 2.2 : 4) * px * Math.max(1, k) * (1 - q * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'inkpull': {
      // (2.1) the 命簿's hand: a thread of black ink down out of the sky to the wrist of one it has written to lose to
      // you, pulling (world/combat.js slipped) — a pale edge to it, so it reads on dark ground as on light — and gone
      const [hx, hy] = proj(f.x, f.y, 24);
      const [tx, ty] = proj(f.x + 14, f.y, 330);
      const reach = Math.min(1, p * 4);
      const fade = p < 0.35 ? 1 : 1 - (p - 0.35) / 0.65;
      const ex = tx + (hx - tx) * reach;
      const ey = ty + (hy - ty) * reach;
      const sway = Math.sin(f.t0 * 7 + p * 9) * 10 * px * k;
      ctx.lineCap = 'round';
      for (const [wd, col] of [[6, `rgba(240,232,214,${0.22 * fade})`], [2, `rgba(22,19,17,${0.9 * fade})`]]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = wd * px * Math.max(1, k);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo((tx + ex) / 2 + sway, (ty + ey) / 2, ex, ey);
        ctx.stroke();
      }
      if (reach >= 1) {
        // where it holds: a blot of ink at the wrist, spreading as it fades
        const q = (p - 0.25) / 0.75;
        ctx.fillStyle = `rgba(22,19,17,${0.6 * (1 - q)})`;
        ctx.beginPath();
        ctx.arc(hx, hy, (3 + q * 8) * px * Math.max(1, k), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'starfall': {
      // (1.3) 星落: a star out of the night sky, white-gold, and a burst of light where it meets the stone
      const [gx, gy] = proj(f.x, f.y, 0);
      const [tx, ty] = proj(f.x + 40, f.y, 360);
      const fall = Math.min(1, p * 4);
      const fade = p < 0.25 ? 1 : 1 - (p - 0.25) / 0.75;
      const ex = tx + (gx - tx) * fall;
      const ey = ty + (gy - ty) * fall;
      ctx.lineCap = 'round';
      for (const [wd, col] of [[8, `rgba(150,180,255,${0.3 * fade})`], [3, `rgba(255,246,214,${0.95 * fade})`]]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = wd * px * Math.max(1, k);
        ctx.beginPath();
        ctx.moveTo(tx + (ex - tx) * 0.4, ty + (ey - ty) * 0.4);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
      if (fall >= 1) {
        const q = (p - 0.25) / 0.75;
        const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, f.r * k * (0.5 + q));
        glow.addColorStop(0, `rgba(255,250,230,${0.85 * (1 - q)})`);
        glow.addColorStop(1, 'rgba(170,200,255,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(gx, gy, f.r * k * (0.5 + q), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'gulp': {
      // (1.3) the old one under the river: the water heaves up in a ring, a dark mouth opens, and shuts
      const [gx, gy] = proj(f.x, f.y, 0);
      const q = Math.min(1, p * 1.6);
      const open = Math.sin(Math.min(1, p * 1.4) * Math.PI);
      ctx.strokeStyle = `rgba(150,196,226,${0.85 * (1 - p)})`;
      ctx.lineWidth = 3 * px * Math.max(1, k);
      ctx.beginPath();
      ctx.ellipse(gx, gy, f.r * k * (0.6 + q * 0.9), f.r * k * (0.3 + q * 0.45), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(16,30,40,${0.75 * open})`;
      ctx.beginPath();
      ctx.ellipse(gx, gy, f.r * k * 0.7 * open, f.r * k * 0.32 * open, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'zhubi_cut': {
      // (1.3) cut in the air: the stroke's two halves flung apart, a white line where the sword went through
      const [mx, my] = proj(f.x, f.y, 200);
      const fade = 1 - p;
      const sep = 26 * px * Math.max(1, k) * Math.min(1, p * 2.5);
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(196,36,30,${0.85 * fade})`;
      ctx.lineWidth = 8 * px * Math.max(1, k);
      ctx.beginPath();
      ctx.moveTo(mx - 10 * px * k, my - 90 * px * k - sep);
      ctx.lineTo(mx - 2 * px * k, my - 8 * px * k - sep);
      ctx.moveTo(mx + 2 * px * k, my + 8 * px * k + sep);
      ctx.lineTo(mx + 12 * px * k, my + 70 * px * k + sep * 1.6);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,250,${0.9 * fade})`;
      ctx.lineWidth = 2.4 * px * Math.max(1, k);
      ctx.beginPath();
      ctx.moveTo(mx - (f.ux || 1) * 60 * px * k, my - (f.uy || 0) * 30 * px * k);
      ctx.lineTo(mx + (f.ux || 1) * 60 * px * k, my + (f.uy || 0) * 30 * px * k);
      ctx.stroke();
      break;
    }
    case 'cut':
    case 'slash': {
      // the blade's arc sweeping across, bright, then gone (theirs edged in red)
      const [cx, cy] = proj(f.x, f.y, 15);
      const [ex, ey] = proj(f.x + f.dir[0] * 10, f.y + f.dir[1] * 10, 15);
      const a = Math.atan2(ey - cy, ex - cx);
      const r = (f.reach * 0.75) * k;
      const sweep = Math.min(1, p * 2.2);
      const a0 = a - f.arc / 2;
      const edge = f.foe ? `rgba(168,50,42,${0.8 * (1 - p)})` : `rgba(36,33,30,${0.6 * (1 - p)})`;
      // (the heavy third of a run: a broader, brighter stroke)
      const wide = f.heavy ? 1.8 : 1;
      for (const [wd, col] of [[7, `rgba(250,246,236,${0.35 * (1 - p)})`], [2.6, `rgba(255,255,250,${0.95 * (1 - p)})`], [0.8, edge]]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = wd * px * wide;
        ctx.beginPath();
        ctx.arc(cx, cy, r, a0, a0 + f.arc * sweep);
        ctx.stroke();
      }
      break;
    }
    case 'punch': {
      const [x, y] = proj(f.x + f.dir[0] * 22, f.y + f.dir[1] * 22, 15);
      ctx.strokeStyle = `rgba(250,246,236,${0.9 * (1 - p)})`;
      ctx.lineWidth = 2 * px;
      for (let n = 0; n < 6; n++) {
        const a = (n / 6) * Math.PI * 2;
        const r0 = 4 * k * (1 + p);
        const r1 = 9 * k * (1 + p);
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
        ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
        ctx.stroke();
      }
      break;
    }
    case 'bite': {
      // white fangs snapping shut
      const [x, y] = proj(f.x + f.dir[0] * 20, f.y + f.dir[1] * 20, 12);
      const shut = Math.min(1, p * 3);
      ctx.strokeStyle = `rgba(255,250,240,${0.95 * (1 - p)})`;
      ctx.lineWidth = 2.2 * px;
      const r = 9 * k;
      ctx.beginPath();
      ctx.arc(x, y - r * (1 - shut) * 0.6, r, 0.3, Math.PI - 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y + r * (1 - shut) * 0.6, r, Math.PI + 0.3, Math.PI * 2 - 0.3);
      ctx.stroke();
      break;
    }
    case 'snap': {
      // (3.2) 老黿's: the same, as large again, out at the end of its neck; drops shaken off all the way there
      const far = f.reach * 0.86;
      const [x, y] = proj(f.x + f.dir[0] * far, f.y + f.dir[1] * far, 15);
      const shut = Math.min(1, p * 3.4);
      ctx.strokeStyle = `rgba(255,250,240,${0.95 * (1 - p)})`;
      ctx.lineWidth = 2.8 * px;
      const r = 14 * k;
      for (const m of [1, -1]) {
        ctx.beginPath();
        ctx.arc(x, y - m * r * (1 - shut) * 0.7, r, m > 0 ? 0.3 : Math.PI + 0.3, m > 0 ? Math.PI - 0.3 : Math.PI * 2 - 0.3);
        ctx.stroke();
      }
      ctx.fillStyle = rgba(WATER, 0.8 * (1 - p));
      for (let n = 0; n < 9; n++) {
        const q = (n + 1) / 10;
        const side = n % 2 ? 1 : -1;
        const [dx, dy] = proj(f.x + f.dir[0] * far * q - f.dir[1] * side * (4 + 14 * p), f.y + f.dir[1] * far * q + f.dir[0] * side * (4 + 14 * p), 14 + 16 * p - 30 * p * p);
        ctx.beginPath();
        ctx.arc(dx, dy, 1.5 * px * Math.max(1, k), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'spin': {
      // (3.2) …off like a top: what it lay in, thrown out in a wheel
      const r = (f.r || 60) * (0.5 + 0.9 * p);
      ctx.fillStyle = rgba(DUST, 0.75 * (1 - p));
      for (let n = 0; n < 16; n++) {
        const a = n * 0.393 + p * 1.6;
        const [dx, dy] = proj(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.8, 20 * Math.sin(p * Math.PI));
        ctx.beginPath();
        ctx.arc(dx, dy, (2.6 - p) * px * Math.max(1, k), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'slashline': {
      // the sword's path, a thin crescent of light
      const [x0, y0] = proj(f.x, f.y, 14);
      const [x1, y1] = proj(f.to[0], f.to[1], 14);
      ctx.strokeStyle = `rgba(255,255,250,${0.9 * (1 - p)})`;
      ctx.lineWidth = (3.5 * (1 - p) + 0.6) * px;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 10 * k, x1, y1);
      ctx.stroke();
      ctx.strokeStyle = `rgba(36,33,30,${0.5 * (1 - p)})`;
      ctx.lineWidth = 0.8 * px;
      ctx.stroke();
      break;
    }
    case 'impact': {
      // a blow that throws: a burst of strokes
      const [x, y] = proj(f.x, f.y, 14);
      ctx.strokeStyle = rgba(GOLD, 0.95 * (1 - p));
      ctx.lineWidth = 2.2 * px;
      for (let n = 0; n < 8; n++) {
        const a = (n / 8) * Math.PI * 2;
        const r0 = 6 * k * (1 + p);
        const r1 = 15 * k * (1 + p);
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
        ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
        ctx.stroke();
      }
      break;
    }
    case 'sweep': {
      const [x, y] = proj(f.x, f.y, 6);
      ctx.strokeStyle = `rgba(250,246,236,${0.8 * (1 - p)})`;
      ctx.lineWidth = 3 * px;
      ctx.beginPath();
      ctx.ellipse(x, y, f.r * k * (0.6 + 0.4 * p), f.r * k * 0.45 * (0.6 + 0.4 * p), 0, 0, Math.PI * 2 * Math.min(1, p * 2.5));
      ctx.stroke();
      break;
    }
    case 'mend':
    case 'iron': {
      // green rising (回春), or a flash of gold (金剛)
      const col = f.kind === 'mend' ? LEAF : GOLD;
      const [x, y] = proj(f.x, f.y, 17);
      ctx.strokeStyle = rgba(col, 0.9 * (1 - p));
      ctx.lineWidth = 2.4 * px;
      ctx.beginPath();
      ctx.ellipse(x, y, (14 + p * 14) * k, (21 + p * 16) * k, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'claw':
    case 'grasp': {
      // three claws raking down (pale, from the dead)
      const [x, y] = proj(f.x + f.dir[0] * 24, f.y + f.dir[1] * 24, 16);
      ctx.strokeStyle = f.kind === 'claw' ? `rgba(250,246,236,${0.95 * (1 - p)})` : rgba(SOUL, 0.95 * (1 - p));
      ctx.lineWidth = 2 * px;
      for (let n = -1; n <= 1; n++) {
        const r = 10 * k;
        const down = Math.min(1, p * 3) * r * 1.6;
        ctx.beginPath();
        ctx.moveTo(x + n * 5 * k - r * 0.3, y - r);
        ctx.quadraticCurveTo(x + n * 5 * k + r * 0.25, y - r + down * 0.5, x + n * 5 * k, y - r + down);
        ctx.stroke();
      }
      break;
    }
    case 'spark': {
      const [x, y] = proj(f.x, f.y, 14);
      const col = f.of === 'swordqi' ? QI : f.of === 'foeqi' ? FOE_QI : f.of === 'soul' ? SOUL : [255, 246, 220];
      ctx.strokeStyle = rgba(col, 0.95 * (1 - p));
      ctx.lineWidth = 1.6 * px;
      for (let n = 0; n < 7; n++) {
        const a = (n / 7) * Math.PI * 2 + 0.4;
        const r1 = (5 + p * 14) * k;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * r1 * 0.4, y + Math.sin(a) * r1 * 0.4);
        ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
        ctx.stroke();
      }
      break;
    }
    case 'thunder': {
      // 掌心雷: a bolt out of the sky, forked and flickering, and sparks where it struck
      const [gx, gy] = proj(f.x, f.y, 0);
      const [tx, ty] = proj(f.x, f.y, 300);
      const on = p < 0.4 && (p < 0.12 || Math.floor(p * 40) % 3 !== 1);
      if (on) {
        // (the same jag for the whole of one strike: its own seed)
        const seed = (f.t0 * 997) % 1;
        const steps = 9;
        const pts = [[tx, ty]];
        for (let n = 1; n < steps; n++) {
          const q = n / steps;
          const off = (((seed * 9301 + n * 49297) % 233280) / 233280 - 0.5) * 34 * px * Math.max(1, k);
          pts.push([tx + (gx - tx) * q + off, ty + (gy - ty) * q]);
        }
        pts.push([gx, gy]);
        for (const [wd, col] of [[9, `rgba(110,140,230,${0.35 * (1 - p)})`], [3.2, `rgba(225,235,255,${0.95 - p})`], [1.2, 'rgba(255,255,255,0.95)']]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = wd * px * Math.max(1, k);
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
          ctx.stroke();
        }
        // a fork off the middle
        const m = pts[4];
        ctx.strokeStyle = `rgba(200,215,255,${0.7 * (1 - p)})`;
        ctx.lineWidth = 1.6 * px * Math.max(1, k);
        ctx.beginPath();
        ctx.moveTo(m[0], m[1]);
        ctx.lineTo(m[0] + 22 * px * k * (seed > 0.5 ? 1 : -1), m[1] + 30 * px * k);
        ctx.stroke();
      }
      // the flash on the ground, and sparks thrown up
      const r = f.r * k * (0.3 + p * 0.5);
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
      glow.addColorStop(0, `rgba(240,245,255,${0.9 * (1 - p)})`);
      glow.addColorStop(1, 'rgba(120,150,240,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, gy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(210,225,255,${0.9 * (1 - p)})`;
      for (let n = 0; n < 8; n++) {
        const a = n * 0.785 + 0.3;
        const [ex, ey] = proj(f.x + Math.cos(a) * f.r * 0.7 * p, f.y + Math.sin(a) * f.r * 0.5 * p, 6 + p * 26 * (0.6 + (n % 3) * 0.3));
        ctx.beginPath();
        ctx.arc(ex, ey, 1.6 * px * Math.max(1, k), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'boom': {
      // a burst of flame, embers flying up
      const [x, y] = proj(f.x, f.y, 10);
      const r = f.r * k * (0.45 + p * 0.65);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,246,200,${0.95 * (1 - p)})`);
      g.addColorStop(0.4, `rgba(250,150,50,${0.75 * (1 - p)})`);
      g.addColorStop(1, 'rgba(210,60,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,190,90,${0.9 * (1 - p)})`;
      for (let n = 0; n < 9; n++) {
        const a = n * 2.4;
        const [ex, ey] = proj(f.x + Math.cos(a) * f.r * 0.6 * p, f.y + Math.sin(a) * f.r * 0.4 * p, 10 + p * 34 * (0.5 + (n % 3) * 0.3));
        ctx.beginPath();
        ctx.arc(ex, ey, 1.8 * px * Math.max(1, k), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'howl': {
      const [x, y] = proj(f.x, f.y, 22);
      ctx.strokeStyle = `rgba(150,30,24,${0.7 * (1 - p)})`;
      ctx.lineWidth = 2 * px;
      for (let n = 0; n < 3; n++) {
        const q = (p + n * 0.25) % 1;
        ctx.beginPath();
        ctx.arc(x, y, (8 + q * 40) * k, -2.4, -0.7);
        ctx.stroke();
      }
      break;
    }
    case 'roar': {
      // a roar: arcs of it thrown out from the head, red-gold
      const [x, y] = proj(f.x, f.y, 26);
      ctx.strokeStyle = rgba(FIRE, 0.8 * (1 - p));
      ctx.lineWidth = 2.6 * px;
      for (let n = 0; n < 4; n++) {
        const q = (p * 1.4 + n * 0.22) % 1;
        ctx.beginPath();
        ctx.arc(x, y, (10 + q * 60) * k, -2.6, -0.5);
        ctx.stroke();
      }
      break;
    }
    case 'tongue': {
      // a toad's tongue: out along the line, long and pink, the sticky end swollen — and back
      const out = p < 0.45 ? p / 0.45 : 1 - (p - 0.45) / 0.55;
      const [x0, y0] = proj(f.x + f.dir[0] * 12, f.y + f.dir[1] * 12, 12);
      const [x1, y1] = proj(f.x + f.dir[0] * f.reach * out, f.y + f.dir[1] * f.reach * out, 8);
      ctx.strokeStyle = 'rgba(206,104,120,0.95)';
      ctx.lineWidth = 3 * px * Math.max(1, k);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 8 * k * out, x1, y1);
      ctx.stroke();
      ctx.fillStyle = 'rgba(226,128,140,1)';
      ctx.beginPath();
      ctx.arc(x1, y1, 3.6 * k * Math.max(1, px * 2), 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'croak': {
      // the croak: green arcs thrown out from its swelling throat
      const [x, y] = proj(f.x, f.y, 14);
      ctx.strokeStyle = rgba(VENOM, 0.85 * (1 - p));
      ctx.lineWidth = 2.6 * px;
      for (let n = 0; n < 4; n++) {
        const q = (p * 1.4 + n * 0.22) % 1;
        ctx.beginPath();
        ctx.arc(x, y, (10 + q * 60) * k, -2.8, -0.3);
        ctx.stroke();
      }
      break;
    }
    case 'blink': {
      // a puff of blue fox fire where she was (or is)
      const [x, y] = proj(f.x, f.y, 18);
      for (let n = 0; n < 7; n++) {
        const a = n * 0.9;
        const r = (6 + p * 22) * k;
        ctx.fillStyle = rgba(FOX, 0.6 * (1 - p));
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7 - p * 10 * k, (3.5 - p * 2) * k * Math.max(1, px * 2), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'spray': {
      // venom sprayed from its jaws: green drops flung out over the ground in front
      for (let n = 0; n < 12; n++) {
        const q = (n / 12 + p * 0.9) % 1;
        const side = Math.sin(n * 2.3) * f.arc * 0.45;
        const a = Math.atan2(f.dir[1], f.dir[0]) + side;
        const [x, y] = proj(f.x + Math.cos(a) * f.reach * q, f.y + Math.sin(a) * f.reach * q, 16 - q * 12);
        ctx.fillStyle = rgba(VENOM, 0.85 * (1 - p));
        ctx.beginPath();
        ctx.arc(x, y, (2 + q * 2.5) * k * Math.max(1, px * 2), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'breath': {
      // flame pouring from its jaws over the ground in front
      for (let n = 0; n < 10; n++) {
        const q = (n / 10 + p * 0.8) % 1;
        const side = Math.sin(n * 2.3) * f.arc * 0.4;
        const a = Math.atan2(f.dir[1], f.dir[0]) + side;
        const [x, y] = proj(f.x + Math.cos(a) * f.reach * q, f.y + Math.sin(a) * f.reach * q, 14 + q * 6);
        const r = (4 + q * 9) * k * (1 - p * 0.6);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(255,240,170,${0.9 * (1 - p)})`);
        g.addColorStop(0.5, rgba(FIRE, 0.7 * (1 - p)));
        g.addColorStop(1, rgba(FIRE, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'shield': {
      // (0.20) 護體 closing round you: a flash, the shell drawing in from wide to close, six
      // marks of light turning on it — then the pale bubble that stays while it holds
      const [x, y] = proj(f.x, f.y, 17);
      const q = Math.min(1, p / 0.4);
      const ease = 1 - (1 - q) ** 3;
      const rx = (15 + (1 - ease) * 20) * k;
      const ry = (22 + (1 - ease) * 24) * k;
      ctx.fillStyle = `rgba(170,205,245,${0.32 * (1 - p)})`;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [lag, wd, a] of [[0, 2.6, 0.95], [0.12, 1.4, 0.6]]) {
        const qq = Math.max(0, Math.min(1, (p - lag) / 0.4));
        const e2 = 1 - (1 - qq) ** 3;
        ctx.strokeStyle = `rgba(130,180,235,${a * (1 - p)})`;
        ctx.lineWidth = wd * px * Math.max(1, k);
        ctx.beginPath();
        ctx.ellipse(x, y, (15 + (1 - e2) * 20) * k, (22 + (1 - e2) * 24) * k, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(235,245,255,${0.95 * (1 - p)})`;
      for (let n = 0; n < 6; n++) {
        const a = (n / 6) * Math.PI * 2 + now * 2.2;
        const mx = x + Math.cos(a) * rx;
        const my = y + Math.sin(a) * ry;
        const r = 2.4 * px * Math.max(1, k);
        ctx.beginPath();
        ctx.moveTo(mx, my - r * 1.5);
        ctx.lineTo(mx + r, my);
        ctx.lineTo(mx, my + r * 1.5);
        ctx.lineTo(mx - r, my);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'shieldhit': {
      // a blow on the shield: a ripple running over it (and if it broke, shards of it flying)
      const [x, y] = proj(f.x, f.y, 17);
      ctx.strokeStyle = `rgba(200,225,255,${0.95 * (1 - p)})`;
      ctx.lineWidth = (2.6 - p * 1.6) * px * Math.max(1, k);
      ctx.beginPath();
      ctx.ellipse(x, y, (15 + p * 9) * k, (22 + p * 11) * k, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (f.broke) {
        ctx.strokeStyle = `rgba(150,195,240,${0.9 * (1 - p)})`;
        ctx.lineWidth = 1.8 * px * Math.max(1, k);
        for (let n = 0; n < 8; n++) {
          const a = (n / 8) * Math.PI * 2 + 0.3;
          const r0 = (16 + p * 20) * k;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0 * 1.3);
          ctx.lineTo(x + Math.cos(a + 0.18) * (r0 + 6 * k), y + Math.sin(a + 0.18) * (r0 + 6 * k) * 1.3);
          ctx.stroke();
        }
      }
      break;
    }
    case 'hitfx':
      hitFx(ctx, proj, px, f, p, k);
      break;
    case 'fell': {
      // one going down: ink thrown up off it (pale, from a thing of spirit; a ring of gold for a boss)
      const up = (f.tall || 20) * 0.5;
      const col = f.spirit ? SOUL : INK;
      const n = f.boss ? 14 : 9;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (f.t0 * 7) % 1;
        const r = (f.boss ? 46 : 26) * Math.min(1, p * 2.4);
        const [x, y] = proj(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.6, up + Math.sin(p * Math.PI) * (f.boss ? 30 : 16) + (i % 3) * 3);
        ctx.fillStyle = rgba(col, (f.spirit ? 0.8 : 0.7) * (1 - p));
        ctx.beginPath();
        ctx.arc(x, y, (2.8 - p * 1.6 + (i % 2)) * px * Math.max(1, k), 0, Math.PI * 2);
        ctx.fill();
      }
      if (f.boss) {
        const [x, y] = proj(f.x, f.y, up);
        ctx.strokeStyle = rgba(GOLD, 0.85 * (1 - p));
        ctx.lineWidth = 3 * px * Math.max(1, k);
        ctx.beginPath();
        ctx.ellipse(x, y, (20 + p * 70) * k, (12 + p * 40) * k, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'vines': {
      // green vines thrust up out of the ground all about the spot, writhing, then sinking back
      const grow = Math.min(1, p * 5);
      const fade = p > 0.8 ? (1 - p) / 0.2 : 1;
      for (let n = 0; n < 9; n++) {
        const an = n * 2.399 + f.x * 0.01;
        const rr = f.r * (0.25 + ((n * 37) % 10) / 14);
        const gx = f.x + Math.cos(an) * rr;
        const gy = f.y + Math.sin(an) * rr * 0.7;
        const h = (18 + (n % 4) * 7) * grow;
        const sway = Math.sin(now * 5 + n) * 4;
        const [x0, y0] = proj(gx, gy, 0);
        const [x1, y1] = proj(gx + sway * 0.5, gy, h * 0.55);
        const [x2, y2] = proj(gx + sway, gy, h);
        ctx.strokeStyle = `rgba(52,104,46,${0.95 * fade})`;
        ctx.lineWidth = 2.6 * px * Math.max(1, k);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(x1 + 4 * k * Math.cos(n), y1, x2, y2);
        ctx.stroke();
        ctx.fillStyle = `rgba(110,172,84,${0.9 * fade})`;
        ctx.beginPath();
        ctx.ellipse(x2, y2, 2.6 * k, 1.5 * k, n, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'web': {
      // threads of web stuck from the ground up round whoever stands in it, sagging as it lets go
      const fade = p > 0.75 ? (1 - p) / 0.25 : 1;
      ctx.strokeStyle = `rgba(240,238,230,${0.8 * fade})`;
      ctx.lineWidth = 1.1 * px * Math.max(1, k);
      for (let n = 0; n < 7; n++) {
        const an = n * 0.9 + f.x * 0.01;
        const [x0, y0] = proj(f.x + Math.cos(an) * f.r * 0.8, f.y + Math.sin(an) * f.r * 0.6, 0);
        const [x1, y1] = proj(f.x + Math.cos(an + 2.2) * 6, f.y + Math.sin(an + 2.2) * 4, 12 + (n % 3) * 7 - p * 6);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 4 * k * p, x1, y1);
        ctx.stroke();
      }
      break;
    }
    case 'spikes': {
      // 地刺: spikes of stone thrust up out of the ground all about the spot, then crumbling back
      const up = p < 0.2 ? p / 0.2 : p > 0.7 ? (1 - p) / 0.3 : 1;
      for (let n = 0; n < 7; n++) {
        const an = n * 2.399 + f.x * 0.01;
        const rr = f.r * (0.15 + ((n * 37) % 10) / 13);
        const gx = f.x + Math.cos(an) * rr;
        const gy = f.y + Math.sin(an) * rr * 0.7;
        const tall = (16 + (n % 3) * 8) * up;
        const [bx, by] = proj(gx, gy, 0);
        const [tx, ty] = proj(gx + 1.5, gy, tall);
        const wd = 4.2 * k * Math.max(1, px * 2);
        ctx.fillStyle = `rgba(${126 - (n % 3) * 12},${104 - (n % 3) * 10},${76 - (n % 3) * 8},0.96)`;
        ctx.beginPath();
        ctx.moveTo(bx - wd, by);
        ctx.lineTo(tx, ty);
        ctx.lineTo(bx + wd, by);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgba(INK, 0.6);
        ctx.lineWidth = 0.8 * px;
        ctx.stroke();
      }
      break;
    }
    case 'sun': {
      // 大日輪: the sun risen behind you, blazing a moment
      const [x, y] = proj(f.x, f.y, 26 + p * 10);
      const r = (14 + p * 10) * k;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2);
      g.addColorStop(0, `rgba(255,248,214,${0.9 * (1 - p)})`);
      g.addColorStop(0.4, rgba([250, 200, 90], 0.7 * (1 - p)));
      g.addColorStop(1, rgba([250, 200, 90], 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'sting': {
      // the tail brought over its back and down: a dark hooked stroke from behind to where it strikes, venom where it lands
      const down = Math.min(1, p * 3);
      const [x0, y0] = proj(f.x - f.dir[0] * 8, f.y - f.dir[1] * 8, 18);
      const [cx, cy] = proj(f.x + f.dir[0] * f.reach * 0.3, f.y + f.dir[1] * f.reach * 0.3, 44);
      const [x1, y1] = proj(f.x + f.dir[0] * f.reach * 0.85, f.y + f.dir[1] * f.reach * 0.85, 4 + (1 - down) * 24);
      ctx.strokeStyle = `rgba(40,30,24,${0.85 * (1 - p)})`;
      ctx.lineWidth = 3 * px * Math.max(1, k);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
      ctx.strokeStyle = `rgba(232,196,110,${0.9 * (1 - p)})`;
      ctx.lineWidth = 1.2 * px * Math.max(1, k);
      ctx.stroke();
      if (down >= 1) {
        const q = (p - 1 / 3) * 1.5;
        for (let n = 0; n < 6; n++) {
          const a = n * 1.05 + f.x * 0.01;
          ctx.fillStyle = rgba(VENOM, 0.85 * (1 - p));
          ctx.beginPath();
          ctx.arc(x1 + Math.cos(a) * 10 * k * q, y1 + Math.sin(a) * 5 * k * q - 4 * k * Math.sin(q * Math.PI), 1.8 * k * Math.max(1, px * 2), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'sand': {
      // sand flung (or dust breathed) from it: grains thrown out over the ground in front, a haze of dust behind them
      for (let n = 0; n < 16; n++) {
        const q = (n / 16 + p * 0.9) % 1;
        const side = Math.sin(n * 2.3) * f.arc * 0.48;
        const a = Math.atan2(f.dir[1], f.dir[0]) + side;
        const [x, y] = proj(f.x + Math.cos(a) * f.reach * q, f.y + Math.sin(a) * f.reach * q, 16 - q * 10);
        ctx.fillStyle = rgba(n % 3 ? SAND : [150, 118, 76], 0.9 * (1 - p));
        ctx.fillRect(x - k, y - k, 2 * k * Math.max(1, px * 2), 2 * k * Math.max(1, px * 2));
      }
      const [hx, hy] = proj(f.x + f.dir[0] * f.reach * 0.6, f.y + f.dir[1] * f.reach * 0.6, 12);
      const r = f.reach * 0.45 * k * (0.5 + p * 0.7);
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, r);
      g.addColorStop(0, rgba(SAND, 0.45 * (1 - p)));
      g.addColorStop(1, rgba(SAND, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(hx, hy, r, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'sandring': {
      // a whirl of sand all round it: streaks going round and out, grains thrown wide
      for (let n = 0; n < 14; n++) {
        const an = n * 0.449 + p * 5;
        const rr = f.r * (0.25 + 0.75 * Math.min(1, p * 1.6)) * (0.7 + ((n * 37) % 10) / 33);
        const [x0, y0] = proj(f.x + Math.cos(an) * rr, f.y + Math.sin(an) * rr * 0.8, 6 + (n % 4) * 5);
        const [x1, y1] = proj(f.x + Math.cos(an + 0.5) * rr, f.y + Math.sin(an + 0.5) * rr * 0.8, 6 + (n % 4) * 5);
        ctx.strokeStyle = rgba(n % 3 ? SAND : [150, 118, 76], 0.75 * (1 - p));
        ctx.lineWidth = 1.6 * px * Math.max(1, k);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      break;
    }
    case 'sandspout': {
      // the sand bursting up out of the ground where it marked: a column of it, falling back
      const up = p < 0.35 ? p / 0.35 : 1;
      for (let n = 0; n < 18; n++) {
        const an = n * 2.399 + f.x * 0.01;
        const rr = f.r * 0.7 * (((n * 37) % 10) / 10);
        const hgt = (30 + (n % 5) * 9) * up * (p < 0.35 ? 1 : 1 - (p - 0.35) / 0.65 * 0.8);
        const [x, y] = proj(f.x + Math.cos(an) * rr * (1 + p * 0.4), f.y + Math.sin(an) * rr * 0.7 * (1 + p * 0.4), hgt);
        ctx.fillStyle = rgba(n % 3 ? SAND : [150, 118, 76], 0.9 * (1 - p * 0.8));
        ctx.beginPath();
        ctx.arc(x, y, (2.4 - (n % 3) * 0.5) * k * Math.max(1, px * 2), 0, Math.PI * 2);
        ctx.fill();
      }
      const [bx, by] = proj(f.x, f.y, 14 * up);
      const r = f.r * 0.8 * k * (0.6 + up * 0.4);
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
      g.addColorStop(0, rgba(SAND, 0.5 * (1 - p)));
      g.addColorStop(1, rgba(SAND, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'frost': {
      // fangs snapping shut, and the cold breathed off them: motes of frost thrown out in front
      const [x, y] = proj(f.x + f.dir[0] * 20, f.y + f.dir[1] * 20, 12);
      const shut = Math.min(1, p * 3);
      ctx.strokeStyle = `rgba(232,246,255,${0.95 * (1 - p)})`;
      ctx.lineWidth = 2.2 * px;
      const r = 9 * k;
      ctx.beginPath();
      ctx.arc(x, y - r * (1 - shut) * 0.6, r, 0.3, Math.PI - 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y + r * (1 - shut) * 0.6, r, Math.PI + 0.3, Math.PI * 2 - 0.3);
      ctx.stroke();
      for (let n = 0; n < 8; n++) {
        const q = (n / 8 + p * 0.7) % 1;
        const side = Math.sin(n * 2.3) * f.arc * 0.4;
        const a = Math.atan2(f.dir[1], f.dir[0]) + side;
        const [mx, my] = proj(f.x + Math.cos(a) * f.reach * q, f.y + Math.sin(a) * f.reach * q, 14 - q * 6);
        ctx.fillStyle = rgba(n % 2 ? ICE : SNOW, 0.85 * (1 - p));
        ctx.beginPath();
        ctx.arc(mx, my, (1.6 + q) * k * Math.max(1, px * 2), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'frostbreath': {
      // cold breathed out over the ground in front: a white mist rolling out, glints of ice in it
      for (let n = 0; n < 12; n++) {
        const q = (n / 12 + p * 0.8) % 1;
        const side = Math.sin(n * 2.3) * f.arc * 0.42;
        const a = Math.atan2(f.dir[1], f.dir[0]) + side;
        const [x, y] = proj(f.x + Math.cos(a) * f.reach * q, f.y + Math.sin(a) * f.reach * q, 12 + q * 5);
        const r = (4 + q * 10) * k * (1 - p * 0.5);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(248,252,255,${0.85 * (1 - p)})`);
        g.addColorStop(0.55, rgba(ICE, 0.55 * (1 - p)));
        g.addColorStop(1, rgba(ICE, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        if (n % 3 === 0) {
          ctx.fillStyle = `rgba(255,255,255,${0.95 * (1 - p)})`;
          ctx.beginPath();
          ctx.arc(x + r * 0.3, y - r * 0.2, 1.3 * k * Math.max(1, px * 2), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'frostring': {
      // the air about it frozen at a roar: shards of ice thrown out all round, a white breath of frost behind them
      const out = Math.min(1, p * 1.6);
      for (let n = 0; n < 16; n++) {
        const an = n * 0.3927 + f.x * 0.01;
        const rr = (f.r || 100) * out * (0.8 + ((n * 37) % 10) / 40);
        const [x0, y0] = proj(f.x + Math.cos(an) * rr, f.y + Math.sin(an) * rr * 0.8, 8 + (n % 4) * 5);
        const [x1, y1] = proj(f.x + Math.cos(an) * (rr - 10), f.y + Math.sin(an) * (rr - 10) * 0.8, 9 + (n % 4) * 5);
        ctx.strokeStyle = rgba(n % 2 ? ICE : [236, 248, 255], 0.9 * (1 - p));
        ctx.lineWidth = 1.8 * px * Math.max(1, k);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      const [hx, hy] = proj(f.x, f.y, 16);
      const r = (f.r || 100) * 0.5 * k * (0.4 + out * 0.6);
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, r);
      g.addColorStop(0, rgba(SNOW, 0.4 * (1 - p)));
      g.addColorStop(1, rgba(SNOW, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(hx, hy, r, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'icespike': {
      // spikes of ice up out of the ground where it marked, clear and white-blue, then shattering
      const up = p < 0.15 ? p / 0.15 : p > 0.7 ? (1 - p) / 0.3 : 1;
      for (let n = 0; n < 7; n++) {
        const an = n * 2.399 + f.x * 0.01;
        const rr = f.r * (0.12 + ((n * 37) % 10) / 13);
        const gx = f.x + Math.cos(an) * rr;
        const gy = f.y + Math.sin(an) * rr * 0.7;
        const tall = (18 + (n % 3) * 9) * up;
        const [bx, by] = proj(gx, gy, 0);
        const [tx, ty] = proj(gx + 2, gy, tall);
        const wd = 4 * k * Math.max(1, px * 2);
        ctx.fillStyle = rgba(n % 3 ? ICE : [206, 232, 250], 0.88);
        ctx.beginPath();
        ctx.moveTo(bx - wd, by);
        ctx.lineTo(tx, ty);
        ctx.lineTo(bx + wd, by);
        ctx.closePath();
        ctx.fill();
        // the face that takes the light
        ctx.fillStyle = 'rgba(250,253,255,0.7)';
        ctx.beginPath();
        ctx.moveTo(bx - wd * 0.2, by);
        ctx.lineTo(tx, ty);
        ctx.lineTo(bx + wd * 0.6, by);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgba(ICE_DEEP, 0.7);
        ctx.lineWidth = 0.7 * px;
        ctx.beginPath();
        ctx.moveTo(bx - wd, by);
        ctx.lineTo(tx, ty);
        ctx.lineTo(bx + wd, by);
        ctx.stroke();
      }
      // shattering: splinters thrown off as they go
      if (p > 0.7) {
        const q = (p - 0.7) / 0.3;
        for (let n = 0; n < 8; n++) {
          const an = n * 0.785 + f.y * 0.01;
          const [x, y] = proj(f.x + Math.cos(an) * f.r * 0.6 * (0.5 + q), f.y + Math.sin(an) * f.r * 0.4 * (0.5 + q), 10 + Math.sin(q * Math.PI) * 10);
          ctx.fillStyle = `rgba(236,248,255,${0.9 * (1 - q)})`;
          ctx.fillRect(x - k, y - k, 2.2 * k * Math.max(1, px * 2), 2.2 * k * Math.max(1, px * 2));
        }
      }
      break;
    }
    case 'snowfall': {
      // the snow brought down off the slope: lumps of it falling out of the sky onto the spot, then the powder of it bursting up and drifting
      const fall = Math.min(1, p / 0.25);
      if (p < 0.3) {
        for (let n = 0; n < 7; n++) {
          const an = n * 2.399 + f.x * 0.01;
          const rr = f.r * 0.6 * (((n * 37) % 10) / 10);
          const hgt = (1 - fall) * (130 + (n % 3) * 30);
          const [x, y] = proj(f.x + Math.cos(an) * rr, f.y + Math.sin(an) * rr * 0.7, hgt + 4);
          ctx.fillStyle = rgba(SNOW, 0.95);
          ctx.strokeStyle = 'rgba(140,160,180,0.8)';
          ctx.lineWidth = 0.8 * px;
          ctx.beginPath();
          ctx.arc(x, y, (5 + (n % 3) * 2) * k, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      if (p >= 0.22) {
        const q = (p - 0.22) / 0.78;
        for (let n = 0; n < 16; n++) {
          const an = n * 2.399 + f.x * 0.01;
          const rr = f.r * (0.3 + 0.9 * q) * (0.5 + ((n * 37) % 10) / 20);
          const hgt = Math.sin(Math.min(1, q * 1.6) * Math.PI * 0.8) * (16 + (n % 4) * 7);
          const [x, y] = proj(f.x + Math.cos(an) * rr, f.y + Math.sin(an) * rr * 0.7, hgt);
          ctx.fillStyle = rgba(SNOW, 0.85 * (1 - q));
          ctx.beginPath();
          ctx.arc(x, y, (2.6 + (n % 3) * 0.8) * k * Math.max(1, px * 2), 0, Math.PI * 2);
          ctx.fill();
        }
        const [bx, by] = proj(f.x, f.y, 10);
        const r = f.r * k * (0.6 + q * 0.6);
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
        g.addColorStop(0, rgba(SNOW, 0.55 * (1 - q)));
        g.addColorStop(1, rgba(SNOW, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'icesilk': {
      // threads of frozen silk up out of the ground round whoever stands in it, stiff and glinting (they do not sag; they snap)
      const fade = p > 0.8 ? (1 - p) / 0.2 : 1;
      ctx.strokeStyle = `rgba(214,238,255,${0.9 * fade})`;
      ctx.lineWidth = 1.3 * px * Math.max(1, k);
      for (let n = 0; n < 8; n++) {
        const an = n * 0.785 + f.x * 0.01;
        const [x0, y0] = proj(f.x + Math.cos(an) * f.r * 0.85, f.y + Math.sin(an) * f.r * 0.6, 0);
        const [x1, y1] = proj(f.x + Math.cos(an + 2.4) * 5, f.y + Math.sin(an + 2.4) * 3, 10 + (n % 3) * 6);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      const gl = (p * 3) % 1;
      const an = Math.floor(p * 3) * 2.1;
      const [gx, gy] = proj(f.x + Math.cos(an) * f.r * 0.4, f.y + Math.sin(an) * f.r * 0.3, 6);
      ctx.fillStyle = `rgba(255,255,255,${0.9 * Math.sin(gl * Math.PI) * fade})`;
      ctx.beginPath();
      ctx.arc(gx, gy, 2 * k * Math.max(1, px * 2), 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'zen': {
      // a palm of gold thrust out: the print of a hand, as big as a door, driving forward and fading
      const q = Math.min(1, p * 2.2);
      const [x, y] = proj(f.x + f.dir[0] * f.reach * (0.4 + q * 0.5), f.y + f.dir[1] * f.reach * (0.4 + q * 0.5), 18);
      const s = (10 + q * 9) * k;
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha *= 0.85 * (1 - p);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2);
      g.addColorStop(0, 'rgba(255,240,190,0.7)');
      g.addColorStop(1, rgba(GOLD, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, s * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba(GOLD, 0.75);
      ctx.strokeStyle = 'rgba(255,236,170,0.9)';
      ctx.lineWidth = 1 * px * Math.max(1, k);
      ctx.beginPath();
      ctx.ellipse(0, s * 0.25, s * 0.6, s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let n = 0; n < 4; n++) {
        const dx = (n - 1.5) * s * 0.3;
        const fl = s * (0.62 + (n === 1 || n === 2 ? 0.16 : 0));
        ctx.beginPath();
        ctx.ellipse(dx, -s * 0.2 - fl * 0.5, s * 0.12, fl * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(-s * 0.62, s * 0.05, s * 0.12, s * 0.32, -0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'dash': {
      // a smear of ink where you stood
      const [x, y] = proj(f.x, f.y, 8);
      const [x2, y2] = proj(f.x - f.dir[0] * 26, f.y - f.dir[1] * 26, 8);
      ctx.strokeStyle = `rgba(36,33,30,${0.35 * (1 - p)})`;
      ctx.lineWidth = 6 * px;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      break;
    }
    default:
      break;
  }
}
