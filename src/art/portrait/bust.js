// (3.0.4) A half figure: the head (head.js), what is on it (hair.js), what is worn and carried (dress.js), put together in
// the order they lie. who: { F, build, skin, hair, L, pose, mood }, made by portrait/faces.js.
//
// The body hardly moves, so it is kept as a picture and only lifted a little with the breath; the head is drawn anew each time.

import { INKY, blend, clamp, css, glow, ink, shade } from './brush.js';
import { headPose, paintFace } from './head.js';
import * as hair from './hair.js';
import * as dress from './dress.js';

/** The size of the paper a half figure is on, in its own units, and where its eyes are there. */
export const PAPER = { w: 330, h: 372, x: 158, y: 136 };

const steelOf = (c) => (Array.isArray(c) ? c : [150, 190, 164]);

/** What lies behind the head and the body. */
function behind(ctx, who, P, B, t) {
  const { L, build: b } = who;
  if (L.tail) dress.tail(ctx, B, b, { t });
  if (L.pack) dress.packOnBack(ctx, B, b, steelOf(L.pack));
  if (L.basket) dress.basketOnBack(ctx, B, b);
  if (L.bow) dress.bowOnBack(ctx, B, b);
  if (L.sword) dress.swordOnBack(ctx, B, b, { scabbard: L.scabbard, bare: L.bare, t });
}

/** The body: it is painted once and kept. */
function body(ctx, who, B) {
  const { L, build: b } = who;
  const robe = dress.cloth(L.robe);
  const back = L.stance === 'behind';
  const flare = L.sleeve === 'wide' ? 26 : L.sleeve === 'narrow' || L.short ? 4 : 13;
  const inner = L.inner || (L.robe[0] + L.robe[1] + L.robe[2] > 640 ? blend(L.trim, [255, 255, 255], 0.72) : [240, 236, 226]);
  dress.garment(ctx, B, b, robe, { flare, back });
  if (L.woven && !L.coat) dress.woven(ctx, B, b, L.robe, L.woven);
  dress.throat(ctx, B, b);
  dress.sash(ctx, B, b, L.sash || (L.fem ? blend(L.trim, L.robe, 0.12) : blend(L.trim, INKY, 0.16)), { jade: L.jade ? steelOf(L.jade) : null });
  dress.collars(ctx, B, b, { trim: L.trim, inner, robe });
  if (L.armor) dress.plates(ctx, B, b, L.armor);
  if (L.coat) dress.coat(ctx, B, b, L.coat, L.coatTrim || L.trim, { flare, back, woven: L.woven });
  if (L.apron) dress.apron(ctx, B, b, L.apron);
  if (L.drape) dress.drape(ctx, B, b, L.drape);
  if (L.strap) dress.strap(ctx, B, b, L.strap);
  if (L.bow) dress.strap(ctx, B, b, [104, 78, 54], { way: 1, w: 6 });
  if (L.shawl) dress.shawl(ctx, B, b, L.shawl);
  if (L.pack) for (const s of [-1, 1]) dress.strip(ctx, [B(s * b.sh * 0.5, 97, -2), B(s * b.sh * 0.54, 130, 12), B(s * b.sh * 0.56, 180, 16), B(s * b.sh * 0.7, 230, 8)], 10, [112, 78, 52]);
  if (L.stance === 'front') dress.joined(ctx, B, b, L.coat || L.robe, L.coat ? L.coatTrim || L.trim : L.trim);
  if (L.empty) dress.emptySleeve(ctx, B, b, L.coat || L.robe);
  if (L.fur) dress.fur(ctx, B, b, L.fur);
}

/** The hair behind and over the head; the hat. */
function headdress(ctx, who, P, t, part) {
  const { L, F, skin } = who;
  const H = who.H || (who.H = hair.hairOf(who.hairCol));
  const long = L.hair === 'long';
  if (part === 'behind') {
    if (long && !L.plaits && L.updo !== 'low') hair.downTheBack(ctx, P, H, { t, len: L.fem ? 214 : 190, w: L.fem ? 54 : 52 });
    if (L.fem && (L.hair === 'straw' || L.hair === 'wrap')) hair.downTheBack(ctx, P, H, { t, len: 190, w: 50 });
    return;
  }
  if (part === 'front') {
    // what falls before the shoulders
    if (L.plaits) hair.plaits(ctx, P, H, { t, tie: L.trim[0] > 200 && L.trim[2] > 200 ? undefined : L.trim });
    else if (L.updo === 'low') hair.locks(ctx, P, H, [[-43, 60, 4.6, 1], [42, 52, 4, 0]], t);
    else if (long && L.fem) hair.locks(ctx, P, H, [[-45, 128, 9, 4], [44, 112, 8, 2], [-41, 66, 4.4, 1]], t);
    else if (long) hair.locks(ctx, P, H, [[-46, 116, 8, 5], [45, 100, 7, 3]], t);
    else if (L.hair === 'wrap' && L.fem) hair.locks(ctx, P, H, [[-44, 122, 10, 3], [43, 110, 9, 2]], t);
    return;
  }
  switch (L.hair) {
    case 'bald': return hair.bald(ctx, P, skin, !!L.beads);
    case 'cap':
      hair.combedUp(ctx, P, H);
      return hair.cap(ctx, P, L.capCol || blend(L.trim, INKY, 0.3), { jade: !!L.jadeCap, tall: L.tallCap || (L.capFur ? 0.5 : 1), edge: L.capFur });
    case 'straw':
      hair.combedUp(ctx, P, H);
      return hair.straw(ctx, P, L.strawCol);
    case 'wrap':
      if (L.fem) hair.parted(ctx, P, H);
      else hair.combedUp(ctx, P, H);
      hair.wound(ctx, P, L.wrapCol || L.robe, { edge: L.fem ? L.trim : null });
      if (L.silver) hair.silver(ctx, P, t);
      return undefined;
    case 'turban':
      hair.combedUp(ctx, P, H);
      return hair.wound(ctx, P, L.wrapCol || [240, 232, 212], { great: true, gem: L.gem || [186, 62, 54] });
    case 'twin':
      hair.parted(ctx, P, H, { wide: 54 });
      hair.fringe(ctx, P, H, { y: -8 });
      return hair.twin(ctx, P, H, L.ribbon, t);
    case 'topknot':
      hair.combedUp(ctx, P, H, { high: true });
      if (who.loose) hair.strays(ctx, P, H, -40);
      hair.knot(ctx, P, H, [0, -84, -12], 11);
      if (L.crown) return hair.crown(ctx, P, L.crown, { y: -80 });
      return hair.stick(ctx, P, L.stickCol, -84);
    case 'long':
      if (L.fem) {
        hair.parted(ctx, P, H, { full: who.fringe || 0 });
        if (L.crown) hair.knot(ctx, P, H, [0, -84, -10], 13);
        else hair.lady(ctx, P, H, { way: L.updo || (L.pin ? 'loops' : 'knot'), y: -87 });
        if (L.ribbon) hair.tied(ctx, P, L.ribbon, { y: -76, t });
        if (L.crown) hair.crown(ctx, P, L.crown, { y: -80, big: 0.9 });
        if (L.pin) hair.hairpin(ctx, P, L.pinCol || [222, 184, 104], { s: 1, t, bead: L.trim });
        else if (!L.crown && !L.fish) hair.stick(ctx, P, L.pinCol || [208, 214, 222], -86);
        return undefined;
      }
      hair.combedUp(ctx, P, H);
      if (who.loose) hair.strays(ctx, P, H);
      hair.knot(ctx, P, H, [0, -86, -12], 12);
      if (L.ribbon) hair.tied(ctx, P, L.ribbon, { y: -76, t });
      return L.crown ? hair.crown(ctx, P, L.crown) : hair.stick(ctx, P, L.stickCol, -86);
    default:
      hair.combedUp(ctx, P, H);
      if (who.loose) hair.strays(ctx, P, H);
      hair.knot(ctx, P, H, [0, -89, -13], 14.5);
      if (L.ribbon) hair.tied(ctx, P, L.ribbon, { y: -77, t });
      if (L.crown) return hair.crown(ctx, P, L.crown, { y: -80 });
      return L.ribbon ? undefined : hair.stick(ctx, P, L.stickCol, -88);
  }
}

/** What throws a shadow on the brow under this hair or hat. */
function shadeOver(who) {
  const h = who.L.hair;
  if (h === 'bald') return null;
  if (h === 'straw') return [hair.brimShade, 17];
  if (h === 'cap') return [[[48, -20], [30, -27], [0, -25.4], [-30, -27], [-48, -20]], 8];
  if (h === 'wrap' || h === 'turban') return [[[47, -16], [27, -25], [0, -28], [-27, -25], [-47, -16]], 8];
  return [hair.frontOf(h === 'topknot' ? 'high' : (h === 'long' || h === 'twin') && who.L.fem !== undefined ? 'part' : 'up'), 6.5];
}

/** Things in the hand, and the arm that holds them. */
function inHand(ctx, who, B, t) {
  const { L, build: b, skin } = who;
  const cl = L.coat || L.robe;
  const tr = L.coat ? L.coatTrim || L.trim : L.trim;
  const at = B(b.sh * 0.44, 188, 44);
  if (L.whisk) {
    dress.whisk(ctx, at, { t });
    dress.forearm(ctx, B, b, cl, tr, at);
    dress.fist(ctx, at, skin, { a: 0.24 });
  } else if (L.fan) {
    dress.fan(ctx, [at[0] - 4, at[1] + 8], {});
    dress.forearm(ctx, B, b, cl, tr, at);
    dress.fist(ctx, [at[0], at[1] + 6], skin, { a: -0.3, k: 0.95 });
  } else if (L.lamp) {
    dress.lamp(ctx, at, { t });
    dress.forearm(ctx, B, b, cl, tr, at);
    dress.fist(ctx, at, skin, { a: 0.56 });
  } else if (L.cane) {
    const p = B(b.sh * 0.72, 206, 44);
    dress.staff(ctx, p, { bamboo: L.cane === 'bamboo' });
    dress.forearm(ctx, B, b, cl, tr, p);
    dress.fist(ctx, p, skin, { a: 0 });
  }
}

/** The body as a picture: made again only when it is another's, or of another size. */
const kept = new WeakMap();
const recent = [];
function bodyPicture(who, B, scale) {
  let k = kept.get(who);
  if (k && k.scale === scale) return k.cv;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(PAPER.w * scale);
  cv.height = Math.ceil(PAPER.h * scale);
  const c = cv.getContext('2d');
  c.scale(scale, scale);
  c.translate(PAPER.x, PAPER.y);
  body(c, who, B);
  k = { scale, cv };
  kept.set(who, k);
  // (a phone has only so much room for pictures: the last two are kept, and the rest given back at once)
  recent.push(who);
  while (recent.length > 2) {
    const gone = recent.shift();
    const old = gone !== who && !recent.includes(gone) && kept.get(gone);
    if (old) {
      old.cv.width = old.cv.height = 0;
      kept.delete(gone);
    }
  }
  return cv;
}

/**
 * Paint someone. ctx: already scaled to units, (0, 0) at the middle of the eyes when they look straight on; t: the time in
 * seconds; turn: { yaw, nod, tilt } on top of their own way of holding the head; mood: over their own; scale: pixels to a unit.
 */
export function paintBust(ctx, who, { t = 0, turn = {}, mood = {}, scale = 1, breath = 0 } = {}) {
  const own = who.pose || {};
  const sway = Math.sin(t * 0.55) * 0.012;
  const up = -breath * 1.5;
  const at = { x: own.x || 0, y: (own.y || 0) + up * 1.25 };
  const P = headPose({ yaw: (own.yaw ?? 0.24) + (turn.yaw || 0), nod: (own.nod || 0) + (turn.nod || 0), tilt: (own.tilt || 0) + (turn.tilt || 0) + sway, ...at });
  const B0 = dress.bodyPose({ yaw: own.body ?? 0.24, y: -(who.build.up || 0) });
  const B = (x, y, z) => {
    const p = B0(x, y, z);
    return [p[0], p[1] + up];
  };
  const { F, L, skin } = who;
  behind(ctx, who, P, B, t);
  headdress(ctx, who, P, t, 'behind');
  dress.nape(ctx, B, who.build, L.trim, L.inner || [240, 236, 226]);
  // the robe behind the neck's skin, the neck, then the robe over it
  const cv = bodyPicture(who, B0, scale);
  dress.neck(ctx, P, B, who.build, skin);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(cv, 0, Math.round(up * scale));
  ctx.restore();
  if (L.beads) dress.beads(ctx, B, who.build, undefined, t);
  const over = shadeOver(who);
  const dim = blend(skin, [150, 84, 92], 0.62);
  paintFace(ctx, P, F, {
    skin, browCol: who.browCol, mood: { ...who.mood, ...mood },
    under: over ? () => hair.browShade(ctx, P, over[0], dim, over[1]) : null,
    paint: L.fish ? () => hair.scales(ctx, P, F) : null,
    ears: [!L.fish && !F.oneEar, !L.fish],
  });
  if (L.fish) hair.fins(ctx, P, F, t);
  headdress(ctx, who, P, t, 'over');
  if (L.mask) hair.mask(ctx, P, F, L.mask);
  if (L.patch) hair.patch(ctx, P, F, L.patch);
  if (L.earrings || L.silver) hair.earrings(ctx, P, F, L.silver ? [226, 230, 236] : L.earrings, t);
  if (L.beard || who.beardKind) hair.beard(ctx, P, F, who.B || (who.B = hair.hairOf(who.beardCol || who.hairCol)), who.beardKind || (L.beard === 'short' ? 'short' : 'long'), t, { wind: who.wind || 0, ice: !!who.ice });
  headdress(ctx, who, P, t, 'front');
  if (L.silver) dress.silverCollar(ctx, B, who.build, t);
  if (L.snake) dress.snakeHand(ctx, B, who.build, skin, L.robe, L.trim, t);
  inHand(ctx, who, B, t);
}

/** The foot of the picture fades into the paper. */
export function fadeFoot(ctx, w, h, from = 0.8) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'destination-out';
  const g = ctx.createLinearGradient(0, h * from, 0, h);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, h * from, w, h * (1 - from) + 1);
  ctx.restore();
}

export { clamp, css, glow, ink, shade };
