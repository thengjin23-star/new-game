// (3.1) The end of 「重抄」 (docs/3.1重抄做法.md 七). Half a year and more after you have seen the breaking off before the gate
// played over again, or heard of it, on a street of one of four towns: somebody you do not know says a most ordinary thing
// to you; you go on a few steps, and they say it again, to the letter — and stop, and wonder (content/events/copied.js
// cp_twice). Then for some seconds the whole street stands still (people.js, by L.hush; the sound: audio/director.js).
//
// It is played out in the world, by one of the passers-by (people.js folkNow): nothing of it is kept until the card is up;
// gone off in the middle of it, or opened again, it begins again with somebody else.

import { EGG, TWICE } from '../content/copied.js';
import { breakupDays } from './copies.js';
import { atWork } from './fan.js';

export const STREETS = ['qingshi_town', 'luoxia_market', 'linjiang', 'wangchao'];
/** So long after the month of it. */
const LATER = 180;
/** So near you they must come by; so far you go on before it comes again; how long each is said, and the breath between. */
const NEAR = 150;
const STEPS = 90;
const SAY = 1.7;
const AGAIN = 2.2;
const WAITS = 7;
const THEN = 1.7;
/** So many seconds nobody moves. */
export const STILL = 7;

/** Seen, or heard of (how it went is written down either way), and half a year gone by since. */
const known = (s) => Object.entries(s.vars?.copy?.plays || {}).some(([k, P]) => P.way != null && s.day >= breakupDays(Number(k))[1] + LATER);

/** Is it a day for it, and are you on a street? */
export function twiceDue(s) {
  return !s.vars?.copy?.said && known(s) && STREETS.includes(s.player.loc) && s.tod >= 6.5 && s.tod < 18.5 && !s.world.fly && !s.world.swim && !atWork(s);
}

/** Who it may be: one of those who only walk by (figures.js FOLK_LOOKS), a man, a woman, an old man, a child; and their face beside the card. */
const FACES = ['villager', 'woman', 'elder', 'child'];
const faceOf = (f) => (!f.extra && !f.homeward && typeof f.look === 'number' ? FACES[f.look % 6] : null);

const far = (s, f) => Math.hypot(f.x - s.world.x, f.y - s.world.y);

/** Whoever it was goes their own way again. */
function letGo(L) {
  const f = L.twice?.who;
  L.twice = null;
  if (!f) return;
  delete f.chat;
  f.wait = 0.5;
}

/**
 * One frame of it. folk: who is out in the street; speak(ent, words, seconds). Gives what to open the card with, when it
 * has come to that.
 */
export function twiceStep(s, L, dt, folk, speak) {
  const T = L.twice;
  if (!twiceDue(s) || (T && T.who.region !== s.player.loc)) {
    if (T) letGo(L);
    return null;
  }
  const say = (f, secs) => {
    speak(f, EGG, secs);
    L.feed.push({ kind: 'ambient', text: TWICE.heard });
  };
  if (!T) {
    let who = null;
    for (const f of folk) if (f.region === s.player.loc && faceOf(f) && far(s, f) < (who ? far(s, who) : NEAR)) who = f;
    if (!who) return null;
    // (not across somebody else who has just called out: when they have done, it is this one's turn)
    if (L.lastSpeaker?.sayUntil > L.t) {
      L.chatT = Math.max(L.chatT ?? 0, 1);
      return null;
    }
    L.twice = { who, t: 0, x: s.world.x, y: s.world.y, again: null };
    // (and if you speak to them, they have nothing else to say)
    who.chat = [`「${EGG}」`];
    say(who, SAY);
  } else T.t += dt;
  const { who } = L.twice;
  // they stay where they are, and look at you; and nobody talks across it
  who.wait = 1;
  who.moving = false;
  who.face = s.world.x < who.x ? -1 : 1;
  L.chatT = Math.max(L.chatT ?? 0, 2);
  if (!T) return null;
  if (T.again == null) {
    if (T.t < AGAIN || (Math.hypot(s.world.x - T.x, s.world.y - T.y) < STEPS && T.t < WAITS)) return null;
    T.again = T.t;
    say(who, SAY);
    return null;
  }
  if (T.t < T.again + THEN) return null;
  const data = { who: who.id, look: faceOf(who) || FACES[0] };
  letGo(L);
  return data;
}
