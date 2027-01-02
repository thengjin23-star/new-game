// (3.1) The beasts to be seen, in the round (gl/figure.js): what the world says of each — where it is, which way it goes,
// what it is at — put as a heading and a way of moving (gl/gaits.js). A kind not shaped yet (gl/beasts.js SPECIES) stays the
// painted card it was.

import { BEAST_MOVES } from '../../content/moves.js';
import { mirrorOf } from '../combatfx.js';
import { SPECIES } from './beasts.js';
import { GAITS } from './gaits.js';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const wrap = (a) => {
  a = (a + Math.PI) % TAU;
  return (a < 0 ? a + TAU : a) - Math.PI;
};
const way = (dx, dy) => Math.atan2(dx, dy);
/** Seen a little from the side, unless it has something to turn to. */
const ASIDE = 1.05;

/** Those that hang in the air rather than stand. */
const hover = (S) => S.hover || 0;

export function createCreatures(fig, heightAt) {
  // (those with something playing about them, in this frame: fire, frost, a light)
  const lit = [];
  const glows = (key, S, st, a) => {
    if (S.auras && st?.frame.auras && a > 0.05) lit.push({ key, st, auras: st.frame.auras, a });
    return st;
  };
  // (what each was about in the last frame: where it stood, which way, which paw)
  const mind = new Map();
  const of = (key) => {
    let m = mind.get(key);
    if (!m) {
      if (mind.size > 400) mind.clear();
      mind.set(key, (m = { x: null, y: null, heading: null, left: false, move: null, way: null }));
    }
    return m;
  };
  /** How the ground rises the way it faces. */
  const slopeOf = (S, x, y, a, size = 1) => {
    if (!S || S.level || a === null) return 0;
    const r = (S.reach || 9) * size;
    const [dx, dy] = [Math.sin(a) * r, Math.cos(a) * r];
    return Math.atan2(heightAt(x + dx, y + dy) - heightAt(x - dx, y - dy), 2 * r);
  };

  /**
   * (3.2) One with a neck like a spear and a shell to shut itself up in (gaits.js craneAct): how long it stands there, how far
   * off its teeth are to be, how far it is shut, how far round it has spun — and when it stops it has its face to you.
   */
  const cranes = (m, b, at, dt, M, last) => {
    const st = b.state;
    const fx = (st === 'recover' ? last : M)?.fx;
    const rec = b.rec || last?.recover || 0.9;
    const spins = fx === 'spin' && (st === 'windup' || st === 'leap');
    if (spins) {
      m.w = st === 'leap' ? 20 : Math.min(20, (m.w || 0) + 26 * dt);
      m.spin = (m.spin || 0) + m.w * dt;
      m.shut = Math.min(1, (m.shut || 0) + dt * 3.4);
      m.stops = null;
    } else if (fx === 'spin' && st === 'recover') {
      m.stops ||= [m.spin || 0, (Math.ceil((m.spin || 0) / TAU) + 2) * TAU];
      const u = clamp(b.st / (rec * 0.6));
      m.spin = m.stops[0] + (m.stops[1] - m.stops[0]) * (1 - (1 - u) ** 2);
      m.shut = 1 - clamp((b.st / rec - 0.25) / 0.45);
      m.w = 0;
    } else Object.assign(m, { spin: 0, w: 0, shut: 0, stops: null });
    const has = fx === 'snap' && st === 'recover' && rec > (last?.recover || 0.9) + 0.1;
    return { rec, far: has ? Math.min(last.reach, Math.hypot(at.x - b.x, at.y - b.y)) : last?.reach, spin: wrap(m.spin), shut: m.shut };
  };

  /** Whether this kind has been made round. */
  const has = (kind) => !!SPECIES[kind];

  /** One of those you fight (or that fights beside you). at: where you are. sea: how high the water's face is, if it swims. */
  function foe(b, ground, at, { t, dt, now, wind = 0 }) {
    const S = SPECIES[b.kind];
    const st = b.state;
    const m = of(b.uid);
    const M = b.move ? BEAST_MOVES[b.move] : null;
    const last = b.last ? BEAST_MOVES[b.last] : null;
    const fights = b.aggro || st === 'windup' || st === 'recover' || st === 'leap';
    const down = st === 'dead' || st === 'down';
    const ally = b.side === 'ally';
    const toYou = way(at.x - b.x, at.y - b.y);
    // which way it goes
    const [dx, dy] = m.x === null ? [0, 0] : [b.x - m.x, b.y - m.y];
    const went = Math.hypot(dx, dy);
    if (went > 0.15 && went < 40) m.way = way(dx, dy);
    m.x = b.x;
    m.y = b.y;
    let heading = m.heading;
    if (down || st === 'stun' || st === 'yield') heading = m.heading ?? toYou;
    else if (b.aim && (st === 'windup' || st === 'leap' || st === 'recover')) heading = way(b.aim[0], b.aim[1]);
    else if (b.moving && m.way !== null) {
      // (it runs the way it goes; but one that gives ground does so with its teeth to you)
      const off = wrap(m.way - toYou);
      heading = fights && !ally && Math.abs(off) > 2.1 && st !== 'flee' && st !== 'return' && st !== 'leave' && went / Math.max(dt, 0.001) < b.R.speed * 0.8 ? toYou : m.way;
    } else if (fights && !ally) heading = toYou;
    else if (heading === null) heading = (b.face || 1) * ASIDE;
    m.heading = heading;
    // (one paw, then the other)
    if (st === 'windup' && m.move !== b.wind + b.move) {
      m.move = b.wind + b.move;
      m.left = !m.left;
    } else if (st !== 'windup') m.move = null;

    const struck = b.hitT !== undefined ? clamp(1 - (now - b.hitT) / 0.24) : 0;
    const back = st === 'flinch' ? clamp(1 - b.st / 0.3) : 0;
    const flash = clamp(1 - (now - (b.flashT ?? -9)) / 0.2);
    const p = st === 'windup' ? Math.min(1, b.st / (b.wind || 0.5)) : 0;
    let alpha = (1 - (b.fade || 0)) * (S.sheer || 1);
    if (b.phantom && !S.ink) alpha *= 0.86;
    if (st === 'windup' && M?.shape === 'blink') alpha *= 1 - 0.75 * p;
    // what it is washed in: ink, a phantom's cold light, red when enraged
    let tint = null;
    if (b.phantom && !S.ink && !b.def.nightPack && !b.def.nightAlly) tint = mirrorOf(b) ? [22, 16, 28, 0.72] : [120, 170, 235, 0.42];
    else if ((b.enraged || b.redEyes) && st !== 'dead') tint = [200, 40, 30, (b.redEyes && !b.enraged ? 0.1 : 0.16) + 0.06 * Math.sin(now * 9)];
    if (flash > 0.75) tint = [255, 250, 240, 0.85 * flash];

    const cur = st === 'recover' ? last : M;
    const f = {
      state: st, t: now, st: b.st, p, shape: cur?.shape, fx: cur?.fx, move: st === 'recover' ? b.last : b.move, left: m.left, struck: Math.max(struck * 0.8, back), guard: fights && !down,
      after: st === 'recover' ? clamp(b.st / (last?.recover || 0.6)) : 0,
      q: st === 'leap' ? clamp((b.went || 0) / Math.max(1, b.len || 1)) : st === 'hop' ? clamp(b.st / 0.26) : 0,
      moving: b.moving, b, phase: b.phase, enraged: b.enraged, gen: b.gen || 0, ...(S.gait?.crane ? cranes(m, b, at, dt, M, last) : null),
    };
    const scale = S.scaleOf ? S.scaleOf(b) : 1;
    const ghostly = b.K.spirit;
    const seen = fig.beast(`beast:${b.uid}`, b.x, ground + (S.lift || 0), b.y, S, {
      t: t + b.home[0] * 0.01,
      dt,
      heading,
      turn: S.turn || (st === 'windup' || st === 'leap' ? 16 : 9),
      moving: b.moving && st !== 'leap' && st !== 'windup' && st !== 'hop' && !down,
      scale,
      alpha,
      wind,
      tint,
      hurt: flash > 0.75 ? 0 : 0.65 * flash,
      ghost: down ? 0 : fights ? 0.55 : ghostly ? 0.2 : 0.3,
      foe: !ally && fights && !down,
      gaze: fights && !down && !ally && st !== 'leap' && st !== 'recover' ? toYou : null,
      slope: b.R.sea || st === 'leap' ? 0 : slopeOf(S, b.x, b.y, m.heading, (S.size || 1) * scale),
      over: st === 'windup' ? 0.1 : st === 'leap' ? (f.fx === 'spin' ? 0.02 : 0.08) : st === 'recover' ? 0.06 : 0.16,
      act: (q, F, _s, tt, go) => {
        GAITS[F.plan].act(q, F, f, tt);
        return st === 'windup' || st === 'recover' ? `${st}${f.move}` : st === 'leap' || st === 'hop' || st === 'howl' || st === 'roar' || down || st === 'stun' ? st : go ? null : fights ? 'guard' : null;
      },
    });
    return glows(b.uid, S, seen, down ? 0 : alpha);
  }

  /** One of the small lives of the wild (world/wildlife.js). you: where you are. */
  function wild(c, you, { t, dt, wind = 0 }) {
    const S = SPECIES[c.kind];
    const g = heightAt(c.x, c.y);
    const m = of(`w${c.id}`);
    if (m.heading === null) m.heading = c.face * (0.5 + (c.seed % 1) * 1.3);
    const d = Math.hypot(you.x - c.x, you.y - c.y);
    // (one that has heard you: its head up, turned to you)
    const wary = d < (S.wary || 230) && !c.moving && !c.fly;
    if (c.moving || c.fly) m.heading = null;
    const st = fig.beast(`wild:${c.id}`, c.x, g, c.y, S, {
      t, dt, heading: c.moving || c.fly ? null : m.heading, turn: 7, moving: c.moving && !c.fly, alpha: 1 - c.fade, wind, lift: c.fly * 46,
      rest: c.fly ? null : wary ? 'rest' : S.graze === false ? null : 'graze',
      gaze: wary ? way(you.x - c.x, you.y - c.y) : null,
      slope: c.fly ? 0 : slopeOf(S, c.x, c.y, m.heading, S.size || 1),
      act: c.fly ? (q, F, _s, tt) => {
        GAITS[F.plan].fly?.(q, F, tt, c);
        return 'fly';
      } : undefined,
    });
    if (st && (c.moving || c.fly)) m.heading = st.head;
    return glows(c.id, S, st, 1 - c.fade);
  }

  /** A beast that is part of a scene, or stands somewhere for good. o: { face, moving, pose, alpha, ghost } */
  function still(key, kind, x, y, o, { t, dt, wind = 0 }) {
    const S = SPECIES[kind];
    const seen = fig.beast(key, x, heightAt(x, y), y, S, {
      t, dt, wind, heading: o.moving ? null : (o.face || 1) * (o.aside ?? ASIDE), moving: !!o.moving, alpha: o.alpha ?? 1, ghost: o.ghost || 0, rest: o.rest,
      slope: slopeOf(S, x, y, (o.face || 1) * ASIDE, S.size || 1),
      act: o.pose ? (q, F, _s, tt) => {
        GAITS[F.plan].act(q, F, { state: o.pose, t: tt, st: 9, p: 0, after: 0, struck: 0, left: o.face > 0 });
        return o.pose;
      } : undefined,
    });
    return glows(key, S, seen, o.alpha ?? 1);
  }

  /** How high the top of one stands, for what is written over it. */
  const topOf = (kind, b = null) => {
    const S = SPECIES[kind];
    if (!S) return null;
    return (S.top || 20) * (S.size || 1) * (b && S.scaleOf ? S.scaleOf(b) : 1) + hover(S) + (S.lift || 0);
  };

  /** How wide a shade lies under one. */
  const footOf = (kind) => (SPECIES[kind]?.foot || 9) * (SPECIES[kind]?.size || 1);

  /** One that is about, but not yet in sight, given its shape beforehand. Did that take any doing? */
  const foresee = (kind) => has(kind) && fig.foresee(SPECIES[kind]);

  return { has, foe, wild, still, foresee, topOf, footOf, lit, begin: () => (lit.length = 0) };
}
