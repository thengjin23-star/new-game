// (3.1) Everyone to be seen, as figures in the round (gl/figure.js): what the world says of each of them — where they are,
// which way they go, what they are at — put as a heading, a way of holding themselves and a thing in the hand.

import { armOf } from '../arms.js';
import { drawnOf } from '../scenery.js';
import { personLook, mirrorOf, styleOf, cutOf, GLOW, fleshly } from '../combatfx.js';
import { BEAST_MOVES } from '../../content/moves.js';
import { B } from './body.js';
import { Q, guard, swing, raised, cast, dash, reel, dazed, fallen, ride, swim, BOTH } from './motions.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** Seen from the south and above: a face turned a little aside, the way they were always drawn. */
const ASIDE = 0.85;
/** Turned to someone behind them, not all the way: the face is not lost (the head goes the rest). */
const most = (a, m = 1.9) => clamp(a, -m, m);
const way = (dx, dy) => Math.atan2(dx, dy);

/** What holds a light, and where on it the light is (as gl/arms3d.js makes them). */
const FLAME = { lantern: [0, 9.4, 5.6], lamp: [0, -7, 0] };

export function createPeople(fig) {
  // lights they hold this frame: { x, h, y (as the map lies), size, col, a, cast? }
  const lights = [];
  const holds = (st, tool) => {
    if (!st || !FLAME[tool]) return st;
    const [x, h, y] = fig.at(st, B.TOOL_R, FLAME[tool]);
    lights.push({ x, h, y, size: 30, col: [255, 158, 78], a: 0.75 });
    return st;
  };
  /** 靈力 gathering in the palm (both: between the two), then let go. */
  const gathers = (st, fx, both, p, after) => {
    const a = p < 1 ? p : 1 - after;
    if (!st || a < 0.03) return;
    const L = fig.at(st, B.HAND_L);
    const R = both ? fig.at(st, B.HAND_R) : L;
    lights.push({ x: (L[0] + R[0]) / 2, h: (L[1] + R[1]) / 2 + 1, y: (L[2] + R[2]) / 2, size: 9 + 15 * a, col: GLOW[fx] || [150, 225, 235], a: 0.35 + 0.65 * a, cast: true });
  };

  // (which way each was last turned in a fight, so that they do not spin about as it ends)
  const was = new Map();

  /** Someone at peace. o: { t, dt, pose, moving, face, to: [x, y] (who they turn to), alpha, wind, ghost (how far they show through a roof) }. */
  function person(key, x, ground, y, look, o) {
    const { t, dt, pose = 'stand', moving = false, face = 1, to = null, alpha = 1, wind = 0, ghost = 0 } = o;
    const toward = to && way(to[0] - x, to[1] - y);
    const heading = moving ? null : toward !== null ? most(toward) : face * ASIDE;
    const base = { t, dt, moving, heading, alpha, wind, gaze: toward, pose, ghost };
    if (pose === 'sword' || pose === 'fight') {
      // blade in hand: on guard, or at it, blow after blow
      const id = look.arm || 'qinggang_sword';
      const arm = armOf(id);
      const f = (t * 0.8) % 1;
      const style = Math.floor(t * 0.8) % 2 ? 'up' : 'down';
      return fig.add(key, x, ground, y, look, {
        ...base,
        heading: moving ? null : face * 1.15,
        arm: id,
        drawn: true,
        nock: arm.kind === 'bow' && f < 0.45 && pose === 'fight',
        over: 0.1,
        act: (q, F, st, tt, go) => {
          if (pose === 'sword' || go) guard(q, F, arm, t, go);
          else if (f < 0.35) raised(q, F, arm, f / 0.35, t, style);
          else if (f < 0.45) swing(q, F, arm, (f - 0.35) / 0.1, 0, style, t);
          else swing(q, F, arm, 1, (f - 0.45) / 0.4, style, t);
          return pose;
        },
      });
    }
    return holds(fig.add(key, x, ground, y, look, base), pose === 'lantern' || pose === 'gong' ? 'lantern' : look.lamp && !moving ? 'lamp' : look.lamp ? 'lamp' : null);
  }

  /** One of those you fight (or who fights beside you). at: where you are. */
  function foe(b, ground, at, { t, dt, now, wind = 0 }) {
    const P = personLook(b);
    const st = b.state;
    const key = `beast:${b.uid}`;
    const arm = armOf(P.weapon);
    const armed = arm.kind !== 'fists';
    const M = b.move ? BEAST_MOVES[b.move] : null;
    const last = b.last ? BEAST_MOVES[b.last] : null;
    const throws = (m) => m && m.shape !== 'fan' && m.shape !== 'leap';
    const fxOf = (m) => m.fx;
    const fights = b.aggro || st === 'talk' || st === 'approach' || st === 'windup' || st === 'recover' || st === 'leap';
    // which way: along the blow while it is struck, else toward whom it is meant for
    let heading = was.get(b.uid) ?? null;
    if (b.aim && (st === 'windup' || st === 'leap' || st === 'recover')) heading = way(b.aim[0], b.aim[1]);
    else if (fights && b.side !== 'ally') heading = way(at.x - b.x, at.y - b.y);
    else if (b.moving) heading = null;
    else if (heading === null) heading = (b.face || 1) * ASIDE;
    if (st === 'yield' || st === 'dead' || st === 'down') heading = was.get(b.uid) ?? heading;
    if (heading !== null) was.set(b.uid, heading);
    if (was.size > 300) was.clear();

    const struck = b.hitT !== undefined ? clamp(1 - (now - b.hitT) / 0.24) : 0;
    const back = st === 'flinch' ? clamp(1 - b.st / 0.3) : 0;
    const flash = clamp(1 - (now - (b.flashT ?? -9)) / 0.2);
    let alpha = 1 - (b.fade || 0);
    // ((3.1) whoever you stand guard over is there, flesh and blood)
    const phantom = b.phantom && !fleshly(b);
    if (phantom) alpha *= 0.86;
    const p = st === 'windup' ? Math.min(1, b.st / (b.wind || 0.5)) : 0;
    if (st === 'windup' && M?.shape === 'blink') alpha *= 1 - 0.75 * p;
    // what they are washed in: ink, for the likenesses of you; a cold light, for a phantom; red, enraged
    let tint = null;
    if (phantom && !b.def.nightPack && !b.def.nightAlly) tint = mirrorOf(b) ? [22, 16, 28, 0.72] : [120, 170, 235, 0.42];
    else if ((b.enraged || b.redEyes) && st !== 'dead') tint = [200, 40, 30, (b.redEyes && !b.enraged ? 0.1 : 0.16) + 0.06 * Math.sin(now * 9)];
    if (flash > 0.75) tint = [255, 250, 240, 0.85 * flash];

    const down = st === 'dead' || st === 'down';
    const spar = st === 'yield' && b.def.spar;
    const wields = armed && !down && !spar && (fights || st === 'yield' || st === 'stun' || st === 'flinch');
    const look = wields || (down && armed) ? drawnOf(P.look) : P.look;
    const bow = arm.kind === 'bow';
    const s = fig.add(key, b.x, ground, b.y, look, {
      t: t + b.home[0] * 0.01,
      dt,
      heading,
      turn: 16,
      moving: b.moving || st === 'leap',
      sit: st === 'sit',
      pose: st === 'sit' ? 'sit' : st === 'yield' && !spar ? 'kneel' : 'stand',
      alpha,
      wind,
      tint,
      hurt: flash > 0.75 ? 0 : 0.65 * flash,
      free: fights,
      ghost: down ? 0 : fights ? 0.55 : 0.3,
      foe: b.side !== 'ally' && fights && st !== 'yield',
      arm: wields ? P.weapon : null,
      blade: P.blade,
      nock: bow && st === 'windup' && !throws(M),
      drawn: true,
      over: st === 'windup' ? 0.1 : st === 'recover' ? 0.05 : 0.14,
      act: (q, F, _s, _t, go) => {
        if (st === 'sit') return 'sit';
        if (down) {
          fallen(q, F, clamp(b.st / 0.42), t);
          return 'fallen';
        }
        if (st === 'yield') {
          if (spar) return 'stand';
          if (!bow) q[Q.LAID] = 1;
          return 'yield';
        }
        if (st === 'stun') {
          dazed(q, F, now);
          return 'stun';
        }
        let does = st;
        if (st === 'windup' && throws(M)) cast(q, F, arm, BOTH.has(fxOf(M)), p, 0);
        else if (st === 'windup') raised(q, F, arm, p, now, cutOf(b, M, now, true));
        else if (st === 'leap') swing(q, F, arm, 0.5, 0, 'heavy', now, go);
        else if (st === 'recover' && throws(last)) cast(q, F, arm, BOTH.has(fxOf(last)), 1, Math.min(1, b.st / 0.34));
        else if (st === 'recover' && last) {
          const cut = cutOf(b, last, now, false);
          if (b.st < 0.07) swing(q, F, arm, b.st / 0.07, 0, cut, now);
          else swing(q, F, arm, 1, Math.min(1, (b.st - 0.07) / 0.34), cut, now);
        } else if (st === 'howl' || st === 'roar') {
          guard(q, F, arm, now);
          const k = Math.min(1, b.st / 0.2);
          q[Q.CHEST_PITCH] -= 0.3 * k;
          q[Q.HEAD_PITCH] -= 0.3 * k;
          q[Q.HAND_L] += 4 * k;
          q[Q.HAND_L + 1] += 5 * k;
          does = 'roar';
        } else if (fights || st === 'flinch') guard(q, F, arm, now + b.home[0], go);
        reel(q, F, Math.max(struck * 0.8, back));
        return does === 'windup' || does === 'recover' || does === 'leap' || does === 'roar' ? does : fights ? 'guard' : does === 'flinch' ? 'guard' : 0;
      },
    });
    if (st === 'windup' && throws(M)) gathers(s, GLOW[fxOf(M)] ? fxOf(M) : 'foeqi', BOTH.has(fxOf(M)), p, 0);
    else if (st === 'recover' && throws(last)) gathers(s, GLOW[fxOf(last)] ? fxOf(last) : 'foeqi', BOTH.has(fxOf(last)), 1, Math.min(1, b.st / 0.34));
    return s;
  }

  /** You. h: { x, y, ground, lift, moving, sit, me (you in the fight), ready, weapon, target: [x, y], alpha }. */
  function you(look, h, { t, dt, now, wind = 0 }) {
    const { me, lift } = h;
    const a = h.sit ? null : me?.act;
    const id = h.weapon;
    const arm = armOf(id);
    const armed = arm.kind !== 'fists' && !lift.by;
    const d = h.sit ? null : me?.dash;
    const wields = armed && (h.ready || !!a);
    const flash = me?.flashT !== undefined ? clamp(1 - (now - me.flashT) / 0.22) : 0;
    const hurt = me?.flashT !== undefined && !a ? clamp(1 - (now - me.flashT) / 0.26) : 0;
    let heading = null;
    if (a) heading = way(a.ux, a.uy);
    else if (d) heading = way(d.ux, d.uy);
    else if (h.ready && !h.moving && h.target) heading = way(h.target[0] - h.x, h.target[1] - h.y);
    else if (h.sit) heading = h.face * 0.35;
    const p = a ? (a.at > 0 ? Math.min(1, a.t / a.at) : 1) : 0;
    const after = a ? Math.max(0, (a.t - a.at) / Math.max(0.05, a.dur - a.at)) : 0;
    const s = fig.add('player', h.x, h.ground, h.y, wields ? drawnOf(look) : look, {
      t,
      dt,
      now: true,
      heading,
      turn: a || d ? 34 : 13,
      moving: h.moving && !lift.swim,
      sit: h.sit,
      calm: h.sit,
      ride: h.sit ? 'mat' : lift.by === 'sword' || lift.by === 'boat' ? lift.by : null,
      lift: lift.z,
      alpha: h.alpha,
      ghost: 0.62,
      wind,
      hurt: 0.4 * flash,
      free: h.ready,
      arm: wields ? id : null,
      drawn: wields,
      nock: wields && arm.kind === 'bow' && a?.kind === 'strike' && p < 1,
      gaze: h.gaze ?? null,
      over: a ? 0.05 : d ? 0.06 : 0.16,
      act: (q, F, st, _t, go) => {
        if (h.sit) return 'sit';
        if (lift.by) {
          ride(q, F, lift.by, t);
          return 'ride';
        }
        if (lift.swim) {
          swim(q, F, t, h.moving);
          return 'swim';
        }
        let does = 0;
        if (a?.kind === 'strike') {
          swing(q, F, arm, p, after, styleOf(a), t, go);
          does = `strike${a.run}${a.at}`;
        } else if (a) {
          cast(q, F, arm, BOTH.has(a.k?.fx), p, after, go);
          does = 'cast';
        } else if (d) {
          dash(q, F, arm);
          does = 'dash';
        } else if (h.ready) {
          guard(q, F, arm, t, go);
          does = 'guard';
        }
        reel(q, F, hurt);
        return does;
      },
    });
    if (a && a.kind !== 'strike') gathers(s, a.k?.fx, BOTH.has(a.k?.fx), p, after);
    return s;
  }

  /** What a dash leaves of you along its way: you, as you were there, in light, going out. trail: [{ x, y, t0 }] */
  function wake(look, h, { t, dt, now }) {
    const { trail, dash: d } = h.me;
    const arm = armOf(h.weapon);
    const armed = arm.kind !== 'fists';
    // (a few of them, evenly apart: not one for every frame of it)
    let from = null;
    let n = 0;
    for (let i = trail.length - 1; i >= 0 && n < 4; i--) {
      const q = trail[i];
      const age = (now - q.t0) / 0.3;
      if (age >= 1 || Math.hypot(q.x - h.x, q.y - h.y) < 16 || (from && Math.hypot(q.x - from.x, q.y - from.y) < 22)) continue;
      if (d) last = [d.ux, d.uy];
      from = q;
      n++;
      fig.add(`wake:${n}`, q.x, h.at(q.x, q.y), q.y, armed ? drawnOf(look) : look, {
        t, dt: 0, now: true, heading: way(...last), light: true, tint: [96, 214, 245, 0.85 * (1 - age)], arm: armed ? h.weapon : null, drawn: armed, free: true, act: (q_, F) => {
          dash(q_, F, arm);
          return 'dash';
        },
      });
    }
  }
  let last = [1, 0];

  /** 法相: you, three times your height, in gold light behind you, doing as you do. a: how much of it is there (0…1) */
  function giant(look, h, a, { t, dt, now, wind = 0 }) {
    const act = h.me.act;
    const arm = armOf(h.weapon);
    const armed = arm.kind !== 'fists';
    const p = act ? (act.at > 0 ? Math.min(1, act.t / act.at) : 1) : 0;
    const after = act ? Math.max(0, (act.t - act.at) / Math.max(0.05, act.dur - act.at)) : 0;
    fig.add('giant', h.x, h.ground, h.y - 16, armed ? drawnOf(look) : look, {
      t: t * 0.5, dt, now: true, scale: 3, heading: act ? way(act.ux, act.uy) * 0.75 : h.target ? way(h.target[0] - h.x, h.target[1] - h.y) * 0.6 : 0.3, turn: 7, light: true, tint: [255, 196, 84, a], arm: armed ? h.weapon : null, drawn: armed, free: true, wind, over: act ? 0.08 : 0.3,
      act: (q, F, st, tt) => {
        if (act?.kind === 'strike') {
          swing(q, F, arm, p, after, styleOf(act), t);
          return `strike${act.run}${act.at}`;
        }
        if (act) {
          cast(q, F, arm, BOTH.has(act.k?.fx), p, after);
          return 'cast';
        }
        guard(q, F, arm, tt);
        return 'guard';
      },
    });
  }

  return { person, foe, you, wake, giant, lights, begin: () => (lights.length = 0) };
}
