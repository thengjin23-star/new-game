// (3.1) How the ones that go like nothing else go: fish under the water's face, 夔 on its one leg, ink that creeps, a cloud
// of insects, birds. Each a plan like those of gl/gaits.js, and kept with them (GAITS).

import { euler } from './turns.js';
import { GAITS, MOST, LOOSE, SWELL, turn, swell, step, body, eased } from './gaits.js';

const TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

// ── fish ── (at y 0 is the water's face: it goes along under it, F.deep down, its fin out)

export const [FORE, HIND, STEM, FLUKE, GULP, FIN_L, FIN_R] = [0, 1, 2, 3, 4, 5, 6];
/** The wave that runs down it to the tail. k: how wide, p: how far on */
const swims = (q, k, p) => {
  body(q, 0, 0, 0, 0.12 * k * Math.sin(p + 0.9));
  turn(q, HIND, 0.24 * k * Math.sin(p));
  turn(q, STEM, 0.4 * k * Math.sin(p - 0.8));
  turn(q, FLUKE, 0.5 * k * Math.sin(p - 1.7));
};
GAITS.fish = {
  stride: (F) => F.long * 0.9,
  gait: () => 'swim',
  rest(q, F, t, seed) {
    body(q, 0, -F.deep + 0.5 * Math.sin(t * 1.1 + seed), 0, 0, 0.03 * Math.sin(t * 0.9 + seed), 0.05 * Math.sin(t * 0.7 + seed));
    swims(q, 0.6, t * 2.2 + seed);
    for (const [b, s] of [[FIN_L, 1], [FIN_R, -1]]) turn(q, b, 0, 0, s * 0.12 * Math.sin(t * 1.6 + seed));
  },
  go(q, F, ph) {
    body(q, 0, -F.deep, 0);
    swims(q, 1, ph * TAU);
    turn(q, GULP, 0, 0.08);
  },
  gaze(q, F, a) {
    body(q, 0, 0, 0, 0.3 * a);
  },
  act(q, F, o) {
    const { state, t, p = 0, after = 0, shape } = o;
    const D = F.deep;
    switch (state) {
      case 'windup': {
        const k = eased(clamp(p / 0.6));
        if (shape === 'leap') {
          // sunk, and drawn back like a bow
          body(q, p > 0.7 ? Math.sin(t * 60) * 0.2 : 0, -D * 0.12 * k, -F.long * 0.16 * k, 0, 0.1 * k);
          turn(q, HIND, 0.5 * k * Math.sin(t * 7));
          turn(q, STEM, 0.6 * k * Math.sin(t * 7 - 0.8));
        } else {
          // up out of it, the mouth opening
          body(q, p > 0.7 ? Math.sin(t * 60) * 0.2 : 0, D * 0.8 * k, -F.long * 0.1 * k, 0, -0.34 * k);
          turn(q, HIND, 0, 0.2 * k);
          turn(q, GULP, 0, 0.95 * k);
        }
        break;
      }
      case 'leap': {
        const u = o.q ?? 0.5;
        const up = Math.sin(u * Math.PI);
        body(q, 0, D * 0.9 * up + F.long * 0.18 * up, 0, 0, lerp(-0.6, 0.62, u));
        swims(q, 1.1, t * 22);
        turn(q, GULP, 0, 0.9);
        break;
      }
      case 'recover': {
        const back = 1 - eased(clamp((after - 0.25) / 0.75));
        const snap = 1 - (1 - clamp(after * 6)) ** 2;
        body(q, 0, D * (shape === 'leap' ? 0.3 : 0.7) * back, F.long * 0.2 * back * snap, 0, lerp(-0.34, 0.16, snap) * back, 0.24 * back * snap);
        turn(q, GULP, 0, lerp(0.95, 0.04, snap) * back);
        swims(q, 0.8 * back, t * 12);
        break;
      }
      case 'howl':
      case 'roar':
        body(q, 0, D * 0.7, 0, 0, -0.5);
        turn(q, GULP, 0, 1);
        break;
      case 'stun':
        body(q, 0, D * 0.6 + 0.5 * Math.sin(t * 3), 0, 0, 0, 1.1 + 0.16 * Math.sin(t * 5));
        turn(q, GULP, 0, 0.3);
        break;
      case 'dead': {
        // belly up, and then down
        const k = eased(clamp(o.st / 0.6));
        body(q, 0, D * 0.75 * k - D * 1.4 * smooth(0.9, 2.2, o.st), 0, 0, 0, 2.9 * k);
        turn(q, HIND, 0.2 * k);
        turn(q, STEM, 0.3 * k);
        turn(q, GULP, 0, 0.36 * k);
        break;
      }
      default:
        if (o.guard) {
          body(q, 0, D * 0.12, 0);
          turn(q, GULP, 0, 0.12);
        }
    }
    const hit = o.struck || 0;
    if (hit > 0 && state !== 'dead') {
      body(q, 0, 0, -F.long * 0.08 * hit, 0.3 * hit, 0, 0.3 * hit);
      turn(q, STEM, 0.5 * hit);
    }
  },
};

// ── one leg ── (夔: the body of an ox on a single foot. Bones as of the four-legged ones, the one leg on 8, 9, 10)

const [BELLY, CHEST, HIPS, NECK, HEAD, JAW, TAIL, TAIL2] = [0, 1, 2, 3, 4, 5, 6, 7];
GAITS.hopper = {
  stride: (F, v) => F.leg * lerp(1.7, 3.2, clamp(v / (F.leg * 6))),
  gait: () => 'hop',
  rest(q, F, t, seed) {
    const b = Math.sin(t * 1.7 + seed);
    // (never quite still: it keeps its balance)
    body(q, 0.4 * Math.sin(t * 0.9 + seed), -0.16 * (1 - b), 0, 0, 0.03 * Math.sin(t * 1.3 + seed), 0.04 * Math.sin(t * 0.9 + seed));
    swell(q, CHEST, 0.012 * b);
    swell(q, BELLY, 0.014 * b);
    turn(q, NECK, 0.14 * Math.sin(t * 0.5 + seed), 0.04 * b);
    turn(q, HEAD, 0.2 * Math.sin(t * 0.41 + seed), 0.05 * Math.sin(t * 0.8));
    turn(q, TAIL, 0.3 * Math.sin(t * 1.5 + seed), 0.05 * b);
    turn(q, TAIL2, 0.4 * Math.sin(t * 1.5 + seed - 0.9));
  },
  go(q, F, ph, v) {
    const L = GAITS.hopper.stride(F, v);
    const h = F.leg;
    const [a, b] = [0.22, 0.84];
    const air = ph > a && ph < b ? Math.sin(((ph - a) / (b - a)) * Math.PI) : 0;
    const press = ph <= a ? Math.sin((ph / a) * Math.PI * 0.9) : ph >= b ? Math.sin(((ph - b) / (1 - b)) * Math.PI * 0.5) * 0.8 : 0;
    const u = ph <= a ? 0 : ph >= b ? 1 : (ph - a) / (b - a);
    body(q, 0, h * 0.46 * air - h * 0.16 * press, 0, 0, lerp(-0.14, 0.12, u) * (air > 0 ? 1 : 0.4) + 0.06 * press);
    // the foot stays while the body goes over it, then swings through
    const reach = Math.min(L * a * 0.5, h * 0.4);
    step(q, 0, 0, h * 0.4 * air, ph <= a ? lerp(reach, -reach, ph / a) : lerp(-reach, reach, smooth(0, 1, u)), air > 0 ? lerp(0.8, -0.2, u) : 0);
    turn(q, NECK, 0, 0.14 * press - 0.14 * air);
    turn(q, HEAD, 0, 0.1 * press - 0.04 * air);
    turn(q, TAIL, 0, 0.5 * air);
    turn(q, TAIL2, 0, -0.3 * press + 0.3 * air);
    swell(q, BELLY, 0.04 * press);
  },
  gaze(q, F, a) {
    turn(q, CHEST, 0.14 * a);
    turn(q, NECK, 0.42 * a);
    turn(q, HEAD, 0.36 * a);
  },
  act(q, F, o) {
    const { state, t, p = 0, after = 0, shape } = o;
    const h = F.leg;
    const guard = (k = 1) => {
      body(q, 0, -h * 0.06 * k, 0);
      turn(q, NECK, 0, 0.3 * k);
      turn(q, HEAD, 0, 0.1 * k);
      turn(q, TAIL, 0.2 * Math.sin(t * 6) * k, 0.2 * k);
    };
    switch (state) {
      case 'windup': {
        const k = eased(clamp(p / 0.62));
        const shake = p > 0.7 ? Math.sin(t * 60) * 0.22 : 0;
        if (shape === 'leap') {
          body(q, shake, -h * 0.34 * k, -h * 0.1 * k, 0, 0.1 * k);
          turn(q, NECK, 0, 0.3 * k);
        } else {
          // gathers itself, and up off the ground
          const u = clamp((p - 0.5) / 0.5);
          q[LOOSE] = clamp(u * 3);
          body(q, shake, -h * 0.26 * eased(clamp(p / 0.4)) * (1 - u) + h * 0.8 * eased(u), 0, 0, -0.2 * k);
          step(q, 0, 0, h * 0.2 * u, 0, 0.3 * u);
          turn(q, NECK, 0, -0.4 * k);
          turn(q, HEAD, 0, -0.1 * k);
          turn(q, JAW, 0, 0.6 * k);
          turn(q, TAIL, 0, 0.5 * k);
        }
        break;
      }
      case 'leap': {
        const u = o.q ?? 0.5;
        const up = Math.sin(u * Math.PI);
        q[LOOSE] = clamp(up * 3);
        body(q, 0, h * 0.9 * up, 0, 0, lerp(-0.3, 0.3, u));
        step(q, 0, 0, h * 0.3 * up, h * lerp(-0.4, 0.3, u), lerp(0.9, -0.1, u));
        turn(q, NECK, 0, lerp(-0.2, 0.3, u));
        turn(q, TAIL, 0, 0.6 * up);
        break;
      }
      case 'recover': {
        // down on its foot: the whole of it shakes
        const back = 1 - eased(clamp((after - 0.25) / 0.75));
        const ring = Math.exp(-after * 7) * Math.sin(after * 40);
        body(q, 0, (-h * 0.3 + h * 0.14 * ring) * back, 0, 0, 0.06 * back);
        swell(q, BELLY, 0.08 * back + 0.05 * ring);
        swell(q, CHEST, 0.05 * ring);
        turn(q, NECK, 0, 0.34 * back);
        turn(q, JAW, 0, 0.3 * back);
        break;
      }
      case 'howl':
      case 'roar': {
        const k = eased(clamp(o.st / 0.2));
        body(q, Math.sin(t * 50) * 0.24 * k, 0, 0, 0, -0.12 * k);
        turn(q, NECK, 0, -0.5 * k);
        turn(q, HEAD, 0, -0.3 * k);
        turn(q, JAW, 0, 0.9 * k);
        swell(q, BELLY, 0.05 * Math.sin(t * 40) * k);
        break;
      }
      case 'stun': {
        const w = Math.sin(t * 7);
        body(q, w, -h * 0.12, 0, 0, 0, 0.16 * w);
        turn(q, NECK, 0, 0.4, 0.1 * w);
        turn(q, HEAD, 0, 0.2, 0.3 * Math.sin(t * 7 + 1));
        break;
      }
      case 'dead': {
        const k = eased(clamp(o.st / 0.5));
        const s = o.left ? 1 : -1;
        q[LOOSE] = k;
        body(q, 0, (F.lies - F.bones[0][1]) * k, 0, 0, 0, s * 1.36 * k);
        step(q, 0, 0, h * 0.2 * k, h * 0.3 * k, 0.5 * k);
        turn(q, NECK, 0, 0.3 * k);
        turn(q, JAW, 0, 0.2 * k);
        break;
      }
      default:
        if (o.guard) guard(o.moving ? 0.4 : 1);
    }
    const hit = o.struck || 0;
    if (hit > 0 && state !== 'dead') {
      body(q, 0, 0, -h * 0.16 * hit, 0, -0.1 * hit);
      turn(q, NECK, 0.26 * hit, -0.2 * hit);
    }
    void HIPS;
  },
};

// ── ink on the ground ── (洇墨: a pool, a hump in it, an arm to each side when it wants one)

export const [POOL, HUMP, CREST, REACH_L, REACH_R] = [0, 1, 2, 3, 6];
/** An arm of it: k 0, none … 1, all of it (its three bones together). */
const arm = (q, b, k) => [0, 1, 2].forEach((i) => (q[SWELL + b + i] = k - 1));
GAITS.blot = {
  stride: () => 16,
  gait: () => 'creep',
  rest(q, F, t, seed) {
    const b = Math.sin(t * 1.3 + seed);
    swell(q, HUMP, 0.05 * b);
    swell(q, CREST, 0.08 * Math.sin(t * 1.3 + seed - 0.8));
    turn(q, HUMP, 0.2 * Math.sin(t * 0.5 + seed), 0.06 * b, 0.07 * Math.sin(t * 0.9 + seed));
    turn(q, CREST, 0, 0.1 * Math.sin(t * 1.7 + seed), 0.12 * Math.sin(t * 1.1 + seed));
    for (const b_ of [REACH_L, REACH_R]) arm(q, b_, 0);
  },
  go(q, F, ph) {
    // it draws itself up, and lets itself fall forward
    const s = Math.sin(ph * TAU);
    swell(q, HUMP, 0.12 * s);
    swell(q, CREST, 0.12 * s);
    swell(q, POOL, -0.05 * s);
    turn(q, HUMP, 0, 0.26 + 0.2 * s, 0.06 * Math.cos(ph * TAU));
    turn(q, CREST, 0, 0.2 - 0.2 * s);
    for (const b_ of [REACH_L, REACH_R]) arm(q, b_, 0);
  },
  gaze(q, F, a) {
    turn(q, HUMP, 0.5 * a);
  },
  act(q, F, o) {
    const { state, t, p = 0, after = 0, shape } = o;
    const [b, s] = o.left ? [REACH_L, 1] : [REACH_R, -1];
    switch (state) {
      case 'windup': {
        const k = eased(clamp(p / 0.6));
        const shake = p > 0.7 ? 0.05 * Math.sin(t * 50) : 0;
        if (shape === 'fan') {
          turn(q, HUMP, -s * 0.5 * k, -0.24 * k);
          swell(q, HUMP, 0.12 * k + shake);
          arm(q, b, 1.05 * k);
          turn(q, b, s * 0.9 * k, -0.9 * k, 0);
          turn(q, b + 1, 0, -0.5 * k);
        } else {
          // drawn together, to spring
          swell(q, POOL, -0.34 * k);
          swell(q, HUMP, 0.26 * k + shake);
          turn(q, HUMP, 0, -0.3 * k);
          swell(q, CREST, 0.3 * k);
        }
        break;
      }
      case 'leap': {
        const u = o.q ?? 0.5;
        const up = Math.sin(u * Math.PI);
        body(q, 0, 7 * up, 0, 0, lerp(-0.5, 0.6, u));
        swell(q, POOL, -0.45 * up);
        swell(q, HUMP, 0.2 * up);
        for (const e of [REACH_L, REACH_R]) {
          arm(q, e, up);
          turn(q, e, 0, -0.5 * up);
        }
        break;
      }
      case 'recover': {
        const back = 1 - eased(clamp((after - 0.25) / 0.75));
        const cut = 1 - (1 - clamp(after * 6)) ** 2;
        if (shape === 'fan') {
          turn(q, HUMP, s * lerp(-0.5, 0.4, cut) * back, 0.24 * back * cut);
          arm(q, b, 1.25 * back);
          turn(q, b, s * lerp(0.9, -0.5, cut) * back, lerp(-0.9, 0.2, cut) * back);
          turn(q, b + 1, 0, lerp(-0.5, 0.2, cut) * back);
          swell(q, HUMP, -0.1 * back);
        } else {
          swell(q, POOL, 0.3 * back * cut);
          swell(q, HUMP, -0.36 * back * cut);
        }
        break;
      }
      case 'stun':
        turn(q, HUMP, 0, 0.1, 0.3 * Math.sin(t * 8));
        turn(q, CREST, 0, 0.3, 0.4 * Math.sin(t * 8 - 0.6));
        break;
      case 'howl':
      case 'roar':
        swell(q, HUMP, 0.24);
        swell(q, CREST, 0.3 + 0.08 * Math.sin(t * 40));
        break;
      case 'hide':
      case 'dead': {
        const k = state === 'hide' ? 1 : eased(clamp(o.st / 0.7));
        body(q, 0, -0.4 * k, 0);
        swell(q, POOL, 0.34 * k);
        for (const e of [HUMP, CREST]) swell(q, e, -q[SWELL + e] - 0.94 * k);
        for (const e of [REACH_L, REACH_R]) arm(q, e, 0);
        break;
      }
      default:
        if (o.guard && !o.moving) {
          swell(q, HUMP, 0.1);
          turn(q, HUMP, 0, 0.16);
          for (const e of [REACH_L, REACH_R]) {
            arm(q, e, 0.8);
            turn(q, e, 0, -0.1 + 0.12 * Math.sin(t * 2.4 + e));
          }
        }
    }
    const hit = o.struck || 0;
    if (hit > 0 && state !== 'dead') {
      turn(q, HUMP, 0, -0.4 * hit);
      swell(q, HUMP, -0.16 * hit);
      swell(q, POOL, 0.1 * hit);
    }
  },
};

// ── a cloud of them ── (each bone one insect, flying its own rounds. In the pose: 0–2 where the cloud is, SWELL how far it
// spreads, LOOSE how far they have fallen)

GAITS.cloud = {
  stride: () => 30,
  gait: () => 'fly',
  rest(q, F, t, seed) {
    body(q, 0, 1.4 * Math.sin(t * 1.3 + seed), 0);
  },
  go(q, F, ph, v, gait, t) {
    body(q, 0, 1.2 * Math.sin(t * 2), 0);
    q[SWELL] += 0.1;
    q[SWELL + 1] += 0.4;
  },
  act(q, F, o) {
    const { state, p = 0, after = 0, shape } = o;
    if (state === 'windup') {
      const k = eased(clamp(p / 0.6));
      // drawn in to a ball
      q[SWELL] -= 0.5 * k;
      body(q, 0, 2 * k, -4 * k);
    } else if (state === 'leap') {
      q[SWELL] -= 0.35;
      q[SWELL + 1] += 1.6;
      body(q, 0, -2, 0);
    } else if (state === 'recover') {
      const back = 1 - eased(clamp((after - 0.2) / 0.8));
      q[SWELL] += (shape === 'fan' ? 0.36 : 0.2) * back;
      body(q, 0, -3 * back, 9 * back * (shape === 'fan' ? 1 : 0));
    } else if (state === 'stun') q[SWELL] += 0.4;
    else if (state === 'dead') {
      q[LOOSE] = clamp(o.st / 0.7);
      q[SWELL] += 0.3 * q[LOOSE];
    } else if (o.guard) q[SWELL] -= 0.1;
    q[SWELL] += 0.5 * (o.struck || 0);
  },
  solve(q, F, st, slope, size, out, at) {
    const t = st.seed * 7 + (st.clock ?? 0);
    const [c, s] = [Math.cos(st.head), Math.sin(st.head)];
    const spread = 1 + q[SWELL];
    const drawn = 1 + q[SWELL + 1];
    const fall = q[LOOSE];
    for (let i = 0; i < MOST; i++) {
      // three rounds of different lengths: never the same way twice
      const a = i * 2.399;
      const w = 2.1 + ((i * 0.37) % 1) * 1.7;
      const f = (u) => {
        const r = F.wide * (0.45 + 0.55 * ((i * 0.618) % 1));
        return [Math.sin(u * w + a) * r + Math.sin(u * w * 2.3 + a * 2) * r * 0.3, Math.sin(u * w * 1.3 + a * 1.7) * F.wide * 0.55 + Math.sin(u * 5 + i) * 0.5, (Math.cos(u * w * 0.9 + a) * r + Math.cos(u * w * 1.9 + a * 3) * r * 0.3) * drawn];
      };
      const p = f(t);
      const d = f(t + 0.03);
      const go = Math.atan2(d[0] - p[0], d[2] - p[2]);
      const down = fall * fall;
      let [x, y, z] = [q[0] + p[0] * spread, F.floats + q[1] + p[1] * spread, q[2] + p[2] * spread];
      y = lerp(y, 0.6, Math.min(1, down * (1 + 0.5 * ((i * 0.73) % 1))));
      const m = euler(W, st.head + go, 0.1 * Math.sin(t * 9 + i) * (1 - fall), fall > 0.6 ? 2.6 : 0.3 * Math.sin(t * 7 + i));
      const o = at + i * 12;
      const P = [x * c + z * s, y, z * c - x * s];
      for (let r = 0; r < 3; r++) {
        for (let k = 0; k < 3; k++) out[o + r * 4 + k] = m[r * 3 + k] * size;
        out[o + r * 4 + 3] = P[r] * size;
      }
    }
  },
  track(st, F, gone, dt) {
    st.clock = (st.clock ?? 0) + dt;
  },
};
const W = new Float64Array(9);

// ── birds ── (standing, their wings are folded ones; in the air those are gone, and there are spread ones)

export const [TRUNK, N1, N2, BEAK, WING_L, WING_R, RUMP, FOLD_L, FOLD_R, SHANK_L, SHANK_R] = [0, 1, 2, 3, 4, 6, 8, 9, 10, 11, 13];
/** open: how far the wings are spread (0 folded) */
const winged = (q, open) => {
  for (const b of [WING_L, WING_L + 1, WING_R, WING_R + 1]) swell(q, b, open - 1);
  for (const b of [FOLD_L, FOLD_R]) swell(q, b, -Math.min(1, open * 1.6));
};
GAITS.bird = {
  stride: (F) => F.leg * 1.5,
  gait: () => 'walk',
  rest(q, F, t, seed) {
    winged(q, 0);
    const b = Math.sin(t * 1.6 + seed);
    swell(q, TRUNK, 0.012 * b);
    // looks about by jerks, as birds do
    const w = Math.floor(t * 0.8 + seed);
    const j = (n) => {
      const v = Math.sin(n * 91.7 + seed * 13) * 437.5;
      return (v - Math.floor(v)) * 2 - 1;
    };
    const k = smooth(0, 0.12, t * 0.8 + seed - w);
    turn(q, BEAK, lerp(j(w - 1), j(w), k) * 0.7, 0.1 * lerp(j(w + 40), j(w + 41), k));
    turn(q, N1, 0, 0.05 * b);
    turn(q, RUMP, 0, 0.06 * b);
  },
  graze(q, F, t, seed) {
    GAITS.bird.rest(q, F, t, seed);
    // down to the ground (or the water), and up again with it
    const w = Math.sin(t * 0.5 + seed * 2);
    const k = smooth(0.15, 0.4, w);
    const peck = k * Math.max(0, Math.sin(t * 5 + seed)) ** 3;
    body(q, 0, -F.leg * 0.08 * k, 0, 0, F.peck[0] * k);
    turn(q, N1, 0, F.peck[1] * k + 0.1 * peck);
    turn(q, N2, 0, F.peck[2] * k + 0.24 * peck);
    turn(q, BEAK, 0, F.peck[3] * k);
  },
  go(q, F, ph, v) {
    winged(q, 0);
    const L = GAITS.bird.stride(F, v);
    const r = Math.min(L * 0.3, F.leg * 0.45);
    for (let n = 0; n < 2; n++) {
      const p = (ph + n * 0.5) % 1;
      if (p < 0.6) step(q, n, 0, 0, r - (2 * r * p) / 0.6);
      else {
        const u = (p - 0.6) / 0.4;
        step(q, n, 0, Math.sin(Math.PI * u) * F.leg * 0.34, -r + 2 * r * u);
      }
    }
    // the head stays where it is while the body goes on, then catches up
    const s = Math.sin(ph * 2 * TAU);
    body(q, 0, 0.1 * F.leg * 0.2 * Math.cos(ph * 2 * TAU), 0, 0, 0, 0.05 * Math.sin(ph * TAU));
    turn(q, N1, 0, 0.16 * s);
    turn(q, N2, 0, -0.16 * s);
  },
  /** c.fly: 0 on the ground … 1 away */
  fly(q, F, t, c) {
    const k = clamp(c.fly * 3);
    q.fill(0);
    winged(q, k);
    q[LOOSE] = 1;
    const b = t * F.beat + c.seed;
    const w = Math.sin(b);
    body(q, 0, 0.8 * -Math.cos(b) * k, 0, 0, lerp(-0.4, 0.04, k), 0);
    for (const [n, s] of [[WING_L, 1], [WING_R, -1]]) {
      turn(q, n, 0, -0.12 * Math.cos(b), s * (0.18 + 0.72 * w));
      turn(q, n + 1, 0, 0, s * (0.5 * Math.sin(b - 1.1) - 0.06));
    }
    // the neck drawn out (a heron's folded), the legs trailing
    turn(q, N1, 0, F.air[0] * k);
    turn(q, N2, 0, F.air[1] * k);
    turn(q, BEAK, 0, F.air[2] * k);
    for (const n of [0, 1]) step(q, n, 0, F.leg * 0.86 * k, -F.leg * 0.9 * k);
    turn(q, RUMP, 0, 0.1 * w);
  },
  act() {},
};
