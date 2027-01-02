// (3.0.6) Whose painting is whose. The paintings lie in assets/faces/ (painted.js knows which file each is, and where its eyes
// are); painting.js moves them. Whoever has none yet is drawn by the brushes, as before (bust.js).

import { hashStr } from '../../core/rng.js';
import { LINE } from '../../world/heirs.js';
import { HEADS, PAINTED } from './painted.js';

export { HEADS, PAINTED };

/** Painted twice: as they were when the story began, and grown up: from this age on, this one. */
const GROWN = { wang_er: [24, 'wang_er_man'] };

const ORDER = Object.keys(PAINTED);
/** Where someone's head stands on the sheet of heads: [x, y], in pixels. */
export const headAt = (key) => {
  const i = ORDER.indexOf(key);
  return i < 0 ? null : [(i % HEADS.cols) * HEADS.size, Math.floor(i / HEADS.cols) * HEADS.size];
};

/** A picture to be shown: which; how grey its hair has gone, 0 … 1; what its clothes are dyed with, if they are. */
const pic = (key, more = {}) => (PAINTED[key] ? { key, ...PAINTED[key], file: `faces/${PAINTED[key].file}`, grey: 0, dye: null, ...more } : null);

/** As they are only on one day: at their wedding, in their sickbed; (3.1) or from one day on (sitters.js DRESSED). */
const DRESSED = { groom: { wang_er: 'groom' }, abed: { wang_er: 'wang_er_bed', song_he: 'song_he_bed' }, whole: { hu_sanniang: 'hu_whole' }, white: { yan_jiu: 'yan_white' } };

/** Of the named, so old and so grey (wardrobe.js yearsOn); dressed: otherwise than every day. */
export function pictureOf(id, age = 0, grey = 0, dressed = null) {
  if (dressed) return pic(DRESSED[dressed]?.[id]);
  const g = GROWN[id];
  // (the grown-up picture was painted at that age: what shows of the years counts from there all the same)
  return pic(g && age >= g[0] ? g[1] : id, { grey });
}

/**
 * (3.1) Whoever keeps the place of one of them now (world/heirs.js; n: their record): the last of a line has the painting of the
 * one it began with; 阿土 his own, from when he went to sea; the others theirs, once they have been painted (their place and which
 * of the line they are: h_ming1, h_ming2, h_ming3).
 */
export function pictureOfHeir(n, grey = 0) {
  if (PAINTED[n.id]) return pic(n.id, { grey });
  const which = ((n.gen - 1) % LINE) + 1;
  return which === LINE ? pictureOf(n.of) : pic(`${n.id}${which}`, { grey });
}

/** You: your face through the realms. */
export const pictureOfYou = (realm, fem) => pic(`hero_${fem ? 'f' : 'm'}${Math.max(0, Math.min(5, realm | 0))}`);

/** …and the one made of ink who looks like you. */
export const pictureOfInk = (realm, fem) => {
  const p = pictureOfYou(realm, fem);
  return p && { ...p, ink: 0.94 };
};

/** Cloth of one kind in several colours, so that two who share a face are not one person. */
const DYES = [null, [1, 0.88, 0.76], [0.84, 0.95, 1], [0.9, 1, 0.86], [1, 0.9, 0.96], [0.8, 0.8, 0.86], [1, 0.97, 0.82]];

/** Which of several paintings one of a calling has, by who they are. */
const KINDS = {
  sanxiu: ['sanxiu', 'sanxiu2', 'man'],
  disciple: ['disciple', 'disciple2'],
};

/**
 * Who shares another's painting: the angler on the isle in the clouds is the boatman; and, until they have been painted themselves,
 * all these, in cloth of another colour and some of them with forty years more on their face: [whose, what is otherwise].
 */
const YELLOW = { dye: [1, 0.83, 0.44], low: 40 };
/** …and the same yellow after some years by the sea; in the field; in the gateway. */
const SEASIDE = { dye: [1, 0.92, 0.68], tan: [0.95, 0.84, 0.72], low: 40 };
const FIELD = { dye: [0.64, 0.55, 0.42], tan: [0.87, 0.73, 0.6], low: 40 };
const GATEWAY = { dye: [0.9, 0.8, 0.56], low: 40 };
const AS = {
  isle_fisher: ['boatman'],
  fisher: ['boatman'],
  fisherman: ['boatman'],
  elder: ['hermit'],
  taoist: ['hermit'],
  temple_keeper: ['hermit', { dye: [0.78, 0.8, 0.86] }],
  smith: ['bearded', { dye: [1, 0.8, 0.66] }],
  vendor: ['merchant'],
  lost_merchant: ['merchant', { dye: [1, 0.86, 0.66] }],
  fat_man: ['keeper', { dye: [1, 0.84, 0.6] }],
  waiter: ['disciple2', { dye: [0.74, 0.62, 0.5] }],
  porter: ['man', { dye: [0.86, 0.7, 0.54] }],
  teller: ['clerk', { dye: [0.8, 0.9, 1] }],
  sailor: ['pirate', { dye: [0.76, 0.86, 1] }],
  woman: ['hostess', { dye: [0.72, 0.86, 0.74] }],
  chen_sao: ['hostess', { dye: [0.8, 0.8, 0.62] }],
  granny: ['chao_niang', { grey: 1, dye: [1, 0.86, 0.74] }],
  stall_elder: ['old_sanxiu', { grey: 0.5, dye: [0.92, 0.82, 0.68], lids: [0.05, 0.92] }],
  blind_granny: ['chao_niang', { grey: 1, dye: [0.82, 0.78, 0.76], lids: [0.16, 0.16] }],
  // (3.1) these two are not waiting for paintings of their own: they have those faces (sitters.js)
  lu_ran: ['lin_chen', { dye: [1, 0.86, 0.62] }],
  // (low: her skin is as pale as her clothes: the dye begins below the throat)
  gu_wan: ['shen_qingge', { dye: [0.79, 0.95, 1], low: 46 }],
  // the last emperor of 大衍 (world/dayan.js lastLook): the crowned one's painting in yellow; the same without the crown (barehead.py)
  huangdi: ['tianjiao', YELLOW],
  last_emperor: ['last_emperor', YELLOW],
  last_crowned: ['tianjiao', SEASIDE],
  last_crowned_old: ['tianjiao', { ...SEASIDE, grey: 0.9 }],
  last_seer: ['last_emperor', SEASIDE],
  last_seer_old: ['last_emperor', { ...SEASIDE, grey: 0.9 }],
  last_farmer: ['last_emperor', FIELD],
  last_farmer_old: ['last_emperor', { ...FIELD, grey: 0.9 }],
  last_mender: ['last_emperor', GATEWAY],
  last_mender_old: ['last_emperor', { ...GATEWAY, grey: 0.9 }],
  courtier: ['retainer', { dye: [1, 0.72, 0.68] }],
  lin_again: ['lin_chen'],
  shen_again: ['shen_qingge'],
};

/** Someone of no name, by what they look like (sitters.js); key tells two of a kind apart. */
export function pictureOfLook(look, key = '') {
  if (look === 'villager') return null; // (the one in the straw hat is 王二)
  const h = hashStr(`pic|${look}|${key}`) >>> 0;
  const [as, more] = AS[look] || [KINDS[look] ? KINDS[look][h % KINDS[look].length] : look];
  return pic(as, { dye: key && MANY.has(look) ? DYES[(h >>> 4) % DYES.length] : null, ...more });
}
const MANY = new Set(['elder', 'taoist', 'fisher', 'fisherman', 'vendor', 'sanxiu', 'man', 'guard', 'merchant', 'keeper', 'hostess', 'clerk', 'retainer', 'foe', 'bearded']);

/** The 散修 met by chance: by their calling, sex and age. Few faces for many people: only some of them are painted. */
export function pictureOfStranger(n, old, grey = 0) {
  const h = hashStr(`pic|${n.id}|${n.name}`) >>> 0;
  const her = n.gender === '女';
  const dye = DYES[(h >>> 4) % DYES.length];
  if (n.role === 'robber') return her ? null : pic('masked');
  if (n.role === 'merchant') return her || old ? null : pic('merchant', { dye, grey });
  if (n.role === 'disciple') return pic(her ? 'disciple_f' : h % 2 ? 'disciple' : 'disciple2', { grey });
  if (n.role === 'hunter' || n.role === 'doctor') return null;
  if (her) return old || h % 3 ? null : pic('sword_woman', { dye, grey });
  const from = old ? ['old_sanxiu', 'hermit'] : ['sanxiu', 'sanxiu2', 'man', 'bearded', null];
  const key = from[h % from.length];
  return key && pic(key, { dye, grey });
}
