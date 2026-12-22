// 勝算: how a fight a story offers would go for you, told before you choose it (the word beside a 戰 choice, from
// 系統 level two: core/events.js hintFor). Worked out from what the fight itself is made of (world/combat.js arm,
// beginStory): your 戰力 against what it asks, the realm between you and each of them, how many they are, a boss's own
// blood, who stands with you, and how much blood you have to spend.
import { FOES } from '../content/foes.js';
import { pools } from '../core/body.js';

// ── what a fight is sized by (world/combat.js fights it with these) ──

/** How sharply a gap in strength tells (as in the old fights). */
export const GAP = 0.42;
/**
 * How strong each of a group is, as a share of one alone of the group's power:
 * fewer of them go at you at once than in the old fights, and a group gives up
 * before the last of it falls, so each is a larger share than it was there.
 */
export const SHARE = [0, 1, 0.58, 0.5, 0.42, 0.37];
/** Those at your side are about this share of what the fight asks… */
export const ALLY_SHARE = 0.55;
/** …and with them there, those against you are made this much stronger for each (as the square root of how many). */
export const ALLY_LIFT = 0.45;
/** A boss is a fight of its own: this much more blood than another of its strength (by simulation). */
export const BOSS_HP = 2;
/** 境界壓制: a realm above yours bites this much harder (one below, a little less)… */
export const biteOver = (gap) => (gap > 0 ? 1 + 0.6 * gap : Math.pow(0.85, -gap));
/** …and only this share of what you do to it tells (one below, a little more). */
export const takenOver = (gap) => (gap > 0 ? Math.pow(0.45, gap) : 1 + 0.15 * -gap);

// ── how it would go ──

/** What a boss does that its blood does not say (its marks, its rage), and what one at your side comes to: by simulation. */
const BOSS_MORE = 1.25;
const ALLY_LESS = 0.8;
/** A mortal has no moves to fight with: likewise. */
const MORTAL = 0.75;

/**
 * The word for each margin, from the best down. Set by simulation of every fight in the stories (whatever they are and
 * whatever realm, the same margin goes the same way), between two pairs of hands: one that steps out of three blows in
 * ten and uses its moves and a pill, one that only stands there and strikes. How often the two of them win at the foot
 * of each: 穩操勝券 100% / 90%; 佔上風 98% / 45%; 勢均力敵 87% / 10%; 落下風 47% / 3%.
 */
const WORDS = [[1.1, 'good', '穩操勝券'], [0.55, 'good', '佔上風'], [0.28, 'mid', '勢均力敵'], [0.15, 'bad', '落下風'], [0, 'bad', '凶多吉少']];

/** The realm of one the story names: the event's person, a named person, or as the story says; else its kind's own. */
function tierIn(s, kind, who, npcId) {
  const R = FOES[kind]?.rt || {};
  if (who && typeof who === 'object' && who.tier != null) return who.tier;
  const id = who === 'npc' ? npcId : typeof who === 'string' ? who : null;
  const n = id && R.person && !FOES[kind].boss ? s.npcs?.[id] : null;
  return n ? n.realm : R.tier ?? 1;
}

/**
 * How a fight would go. spec: the fight as the story sets it out ({ foes, allies, spar }); diff: the 戰力 it asks;
 * npcId: the event's person. Returns:
 *   margin — how long you would last against them, over how long they would last against you (1: an ordinary foe of
 *            your own strength and realm);
 *   kind, word — what the 系統 calls it;
 *   over — how many realms above you the highest of them is (0: none), and whether that one is a person.
 */
export function oddsOf(s, spec, diff, npcId = null) {
  const V = pools(s);
  const all = [];
  for (const [kind, n = 1, who = null] of spec.foes) for (let i = 0; i < n; i++) all.push({ K: FOES[kind] || {}, tier: tierIn(s, kind, who, npcId) });
  const n = all.length;
  const allies = (spec.allies || []).reduce((a, x) => a + (x[1] ?? 1), 0);
  // (a leader with followers takes the larger part, and once down, the rest give up; a group breaks when more than half is down)
  const led = spec.foes.length > 1 && (spec.foes[0][1] ?? 1) === 1;
  const mean = led ? (n + 0.5) / n : 1;
  const fell = led ? 1 : Math.floor(n / 2) + 1;
  const D = (diff || 20) * (spec.spar ? 1 : 1 + ALLY_LIFT * Math.sqrt(allies));
  let blood = 0; // what there is to bring down
  let bite = 0; // what they do to you meanwhile
  let over = 0;
  let person = false;
  all.forEach(({ K, tier }, k) => {
    const gap = tier - s.player.realm;
    if (gap > over) [over, person] = [gap, !!K.rt?.person];
    const rel = Math.pow((D * (led && k === 0 ? 1.5 : 1)) / mean / V.P, GAP) * SHARE[Math.min(n, SHARE.length - 1)];
    // (a kind that plays harder than its 戰力 says: content/foes.js odds)
    const hard = K.rt?.odds || 1;
    if (k < fell) blood += (rel * hard * (K.boss ? BOSS_HP * BOSS_MORE : 1)) / takenOver(gap);
    bite += rel * biteOver(gap);
  });
  // (a bout ends when they have had enough, not when they are down)
  if (spec.spar) blood *= 0.75;
  // your blood as it is now (a wound, a fight only just over), what you wear, and those at your side drawing some of it off
  const mine = (Math.min(V.hp, V.cap) / V.baseHp / (1 - V.G.def)) * (1 + ALLY_SHARE * ALLY_LESS * allies);
  const margin = (mine * (s.player.realm === 0 ? MORTAL : 1)) / (blood * bite);
  const [, kind, word] = WORDS.find(([m]) => margin >= m) || WORDS[WORDS.length - 1];
  return { margin, kind, word, over, person };
}
