// (3.1) What is held in the hand, and how the body goes with it: every blade
// its own shape and steel, and the poses of a fight — on guard, drawn back,
// swung down, swung up again, brought down with both hands, a string drawn, a
// palm thrown forward with 靈力 in it. All as if facing right, the feet at
// (0, 0); person.js puts the arms where the hands are said to be.

const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const INKY = [34, 30, 38];

/** kind: jian (a straight sword), dao (curved), chopper, heavy (a slab of a sword), broken, trident, bow, fists. */
const ARMS = {
  chaidao: { kind: 'chopper', len: 14, steel: [172, 176, 178], edge: [226, 230, 230], grip: [116, 82, 54] },
  iron_saber: { kind: 'dao', len: 18, steel: [182, 190, 198], edge: [238, 242, 244], guard: [120, 104, 80], grip: [70, 48, 42], tassel: [176, 54, 46] },
  sabre: { kind: 'dao', len: 17, steel: [200, 194, 178], edge: [246, 240, 222], guard: [186, 146, 76], grip: [88, 54, 40], tassel: [206, 120, 60] },
  qinggang_sword: { kind: 'jian', len: 20, steel: [176, 194, 208], edge: [240, 248, 252], guard: [168, 138, 78], grip: [78, 52, 44], tassel: [204, 54, 46] },
  long_sword: { kind: 'jian', len: 28, steel: [182, 194, 206], edge: [244, 248, 252], guard: [120, 116, 104], grip: [58, 42, 36] },
  hantie_sword: { kind: 'jian', len: 21, steel: [138, 176, 214], edge: [226, 244, 255], guard: [110, 130, 152], grip: [50, 58, 76], tassel: [150, 196, 232], shine: [170, 214, 255] },
  qingfeng_sword: { kind: 'jian', len: 21, steel: [128, 190, 172], edge: [228, 252, 240], guard: [190, 160, 90], grip: [46, 70, 62], tassel: [96, 176, 140], shine: [150, 232, 204] },
  duantian_sword: { kind: 'broken', len: 15, steel: [120, 122, 138], edge: [216, 220, 236], guard: [146, 120, 70], grip: [60, 44, 42], shine: [190, 170, 240] },
  kuishou_sword: { kind: 'jian', len: 22, steel: [206, 200, 178], edge: [255, 250, 230], guard: [226, 182, 84], grip: [122, 44, 42], tassel: [226, 182, 84], shine: [255, 226, 150] },
  yanguang_sword: { kind: 'jian', len: 23, steel: [214, 206, 236], edge: [255, 255, 255], guard: [214, 190, 130], grip: [66, 54, 92], tassel: [190, 170, 230], shine: [226, 214, 255] },
  buzhou_sword: { kind: 'heavy', len: 24, steel: [74, 66, 74], edge: [150, 132, 134], guard: [60, 50, 56], grip: [96, 60, 48], shine: [226, 120, 78] },
  trident: { kind: 'trident', len: 24, steel: [118, 156, 146], edge: [206, 232, 220], grip: [92, 72, 52] },
  haitie_cha: { kind: 'trident', len: 24, steel: [96, 112, 128], edge: [198, 216, 228], grip: [74, 62, 58] },
  hunting_bow: { kind: 'bow' },
};

/** The arm a weapon's id stands for ((name) given by an item that only borrows a swing: its own if it has one). */
export function armOf(id) {
  if (!id || id === 'fists') return { kind: 'fists' };
  return ARMS[id] || ARMS.qinggang_sword;
}

const lerp = (a, b, k) => a + (b - a) * k;
const at2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const ease = (k) => k * k * (3 - 2 * k);
const clamp = (k) => Math.max(0, Math.min(1, k));
/** A hand on its way round the shoulder: at angle h, r from it. */
const round = (h, r) => [4 + Math.cos(h) * r, -22.6 + Math.sin(h) * r];

// ── poses ──

/** On guard: the point up before you, the other hand back; it breathes. */
export function guardPose(arm, t = 0) {
  const q = Math.sin(t * 2.2) * 0.3;
  if (arm.kind === 'fists') return { near: [8.4, -20 + q], far: [3.6, -17.4 - q], lean: 0.05 };
  if (arm.kind === 'bow') return { near: [8.6, -16.5 + q], far: [-4.8, -12.4], lean: 0, pull: 0, ang: 0.5 };
  if (arm.kind === 'trident') return { near: [6.6, -16.6 + q], far: [-3, -14.4], lean: 0.05, ang: -0.32 };
  if (arm.kind === 'heavy') return { near: [6.4, -13.6 + q], far: [3.2, -12.6 + q], lean: 0.04, ang: 0.62 };
  return { near: [7.6, -16.4 + q], far: [-5.2, -14.4], lean: 0.04, ang: -0.85 + q * 0.05 };
}

/** How each blow of a run goes: where the hand starts and lands (round the shoulder), and the blade's angle with it. */
const BLOWS = {
  down: { h0: -2.25, h1: 0.42, a0: -2.75, a1: 0.7, l0: -0.13, l1: 0.13 },
  up: { h0: 2.05, h1: -0.62, a0: 2.65, a1: -0.62, l0: 0.12, l1: -0.05 },
  heavy: { h0: -1.75, h1: 0.62, a0: -2.95, a1: 0.95, l0: -0.2, l1: 0.26, both: true },
};

/**
 * Through a swing: p 0 (drawn back) … 1 (it lands), after 0 … 1 (easing back to guard). style: down, up, heavy.
 */
export function swingPose(arm, p, after = 0, style = 'down', t = 0) {
  const G = guardPose(arm, t);
  if (arm.kind === 'bow') {
    const pull = p < 1 ? ease(p) : Math.max(0, 1 - after * 9);
    return { near: [10.6, -20.2], far: [6.8 - pull * 7.4, -20.4], lean: -0.04 * pull, pull, ang: 0, loosed: p >= 1 };
  }
  if (arm.kind === 'fists') {
    const out = p < 1 ? lerp(-0.35, 1, p * p) : 1 - ease(clamp(after * 1.3));
    const other = style === 'up';
    const near = [lerp(8.4, 15.6, Math.max(0, out)) + Math.min(0, out) * 8, lerp(-20, style === 'heavy' ? -24 : -20.6, Math.max(0, out))];
    return other ? { near: [6 - out * 3, -18], far: [lerp(3.6, 14.4, Math.max(0, out)), -20.4], lean: 0.06 + 0.12 * out } : { near, far: [3.2 - out * 5, -16.8], lean: 0.05 + (style === 'heavy' ? 0.2 : 0.12) * out };
  }
  if (arm.kind === 'trident') {
    const out = p < 1 ? lerp(-0.7, 1, p * p * p) : 1 - ease(clamp(after * 1.2));
    return { near: [6.6 + out * 7.4, -17], far: [-3 + out * 6.4, -15.6], lean: 0.04 + 0.14 * out, ang: -0.06 };
  }
  const B = BLOWS[arm.kind === 'heavy' ? 'heavy' : style] || BLOWS.down;
  const reach = 9.2;
  if (p < 1) {
    const q = p * p;
    const near = round(lerp(B.h0, B.h1, q), reach);
    return { near, far: B.both ? [near[0] - 2.4, near[1] + 1.2] : at2([-6.4, -17.4], [-7.4, -15.4], q), lean: lerp(B.l0, B.l1, q), ang: lerp(B.a0, B.a1, q), behind: Math.cos(lerp(B.h0, B.h1, q)) < -0.2 };
  }
  // it carries on past where it landed, then comes back to guard
  const over = Math.min(1, after * 3.4);
  const back = ease(clamp((after - 0.35) / 0.65));
  const dir = Math.sign(B.a1 - B.a0);
  const near = at2(round(B.h1 + dir * 0.34 * over, reach), G.near, back);
  return { near, far: B.both ? at2([near[0] - 2.4, near[1] + 1.2], G.far, back) : at2([-7.6, -15.2], G.far, back), lean: lerp(B.l1 * (1 + 0.25 * over), G.lean, back), ang: lerp(B.a1 + dir * 0.42 * over, G.ang, back) };
}

/** Drawn back for a blow that is coming (a foe's warning): up from guard, and held there, shaking a little at the last. */
export function raisedPose(arm, p, t = 0, style = 'down') {
  const G = guardPose(arm, t);
  if (arm.kind === 'bow') return swingPose(arm, Math.min(0.99, p), 0, style, t);
  const S = swingPose(arm, 0, 0, style, t);
  const k = ease(clamp(p / 0.55));
  const shake = p > 0.7 ? Math.sin(t * 60) * 0.35 : 0;
  return { near: [lerp(G.near[0], S.near[0], k) + shake, lerp(G.near[1], S.near[1], k)], far: at2(G.far, S.far, k), lean: lerp(G.lean, S.lean * 1.1, k), ang: S.ang === undefined ? undefined : lerp(G.ang, S.ang, k), behind: k > 0.6 && S.behind, pull: S.pull };
}

/** Darting aside: bent low the way you go, the sleeves (and the blade) streaming out behind. */
export function dashPose(arm, armed) {
  if (!armed || arm.kind === 'fists') return { near: [-1.6, -12.6], far: [-9.8, -17.4], lean: 0.32 };
  if (arm.kind === 'bow') return { near: [5, -13], far: [-9.6, -17], lean: 0.32, pull: 0, ang: 0.9 };
  return { near: [-2.4, -12.8], far: [-9.6, -18], lean: 0.32, ang: arm.kind === 'trident' ? 0.1 : 2.86, behind: arm.kind !== 'trident' };
}

/** 靈力 thrown: gathered at the breast, then sent out through an open palm (both, for what goes round you). */
export function castPose(fx, p, after = 0) {
  const both = fx === 'shield' || fx === 'bell' || fx === 'sun' || fx === 'sweep' || fx === 'iron' || fx === 'mend' || fx === 'sandring' || fx === 'mirror';
  if (p < 1) {
    const k = ease(p);
    if (both) return { near: at2([4, -16.5], [9.4, -27.5], k), far: at2([1, -16.2], [-9.4, -27.5], k), lean: 0, both, orb: [0, -20 - 20 * k] };
    return { near: at2([4.4, -17.4], [7.4, -25.4], k), far: at2([1.2, -16.8], [2.6, -19.6], k), lean: -0.08 * k, orb: [10.4, -27.4] };
  }
  const k = ease(clamp(after * 1.6));
  if (both) return { near: at2([10.4, -20.5], [6, -13], k), far: at2([-10.4, -20.5], [-6, -13], k), lean: 0, both, orb: [0, -40] };
  return { near: at2([14, -22.6], [6.6, -14], k), far: at2([0.6, -18.4], [-5.4, -13], k), lean: lerp(0.15, 0.02, k), orb: [16.4, -22.8] };
}

// ── what is held ──

function poly(c, pts, fill, line, w = 0.4) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let n = 1; n < pts.length; n++) {
    const q = pts[n];
    if (q.length === 2) c.lineTo(q[0], q[1]);
    else c.quadraticCurveTo(q[0], q[1], q[2], q[3]);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = w;
    c.stroke();
  }
}

/** Paint what is in the hand at (x, y), pointing along ang. len: its length, if not its own. */
export function paintArm(c, arm, pose, { t = 0, len = null } = {}) {
  if (!arm || arm.kind === 'fists') return;
  const [x, y] = pose.near;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.translate(x, y);
  if (arm.kind === 'bow') {
    bow(c, pose);
    c.restore();
    return;
  }
  c.rotate(pose.ang ?? -0.8);
  const L = len || arm.len;
  const dark = css(INKY, 0.95);
  const steel = css(arm.steel);
  const edge = css(arm.edge);
  if (arm.shine) {
    // the light such steel gives off
    const g = c.createLinearGradient(2, 0, L, 0);
    g.addColorStop(0, css(arm.shine, 0));
    g.addColorStop(0.5, css(arm.shine, 0.42));
    g.addColorStop(1, css(arm.shine, 0));
    c.strokeStyle = g;
    c.lineWidth = arm.kind === 'heavy' ? 8 : 5.4;
    c.beginPath();
    c.moveTo(3, 0);
    c.lineTo(L + 2, 0);
    c.stroke();
  }
  if (arm.kind === 'trident') {
    c.strokeStyle = dark;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-17, 0);
    c.lineTo(L - 6, 0);
    c.stroke();
    c.strokeStyle = css(arm.grip);
    c.lineWidth = 1.4;
    c.stroke();
    for (const [w, col] of [[2.2, dark], [1.3, steel]]) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(L - 6, 0);
      c.lineTo(L + 3, 0);
      for (const sd of [-1, 1]) {
        c.moveTo(L - 6, 0);
        c.quadraticCurveTo(L - 5, sd * 3.6, L - 1, sd * 3.6);
        c.lineTo(L + 1.6, sd * 3.6);
      }
      c.stroke();
    }
    c.strokeStyle = edge;
    c.lineWidth = 0.5;
    c.beginPath();
    c.moveTo(L - 4, -0.3);
    c.lineTo(L + 2.6, -0.3);
    c.stroke();
    c.restore();
    return;
  }
  // hilt, its tassel, the guard
  if (arm.tassel) {
    const w = Math.sin(t * 5) * 0.8;
    c.strokeStyle = css(arm.tassel);
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(-4.4, 0);
    c.quadraticCurveTo(-7.4, 1.4 + w, -8.6, 4.4 + w);
    c.stroke();
  }
  c.strokeStyle = dark;
  c.lineWidth = 2.3;
  c.beginPath();
  c.moveTo(-3.8, 0);
  c.lineTo(1.6, 0);
  c.stroke();
  c.strokeStyle = css(arm.grip);
  c.lineWidth = 1.5;
  c.stroke();
  const G = arm.guard ? css(arm.guard) : dark;
  if (arm.kind === 'jian' || arm.kind === 'broken') {
    c.fillStyle = G;
    c.beginPath();
    c.arc(-4.3, 0, 1.05, 0, Math.PI * 2);
    c.fill();
    poly(c, [[1.4, -2.1], [2.8, -1.5], [2.8, 1.5], [1.4, 2.1]], G, dark, 0.35);
    if (arm.kind === 'jian') {
      poly(c, [[2.6, -1], [L - 3, -0.85], [L, 0], [L - 3, 0.85], [2.6, 1]], steel, dark, 0.45);
      poly(c, [[2.8, -0.8], [L - 3, -0.65], [L - 0.6, 0], [2.8, 0]], edge, null);
    } else {
      poly(c, [[2.6, -1.3], [L, -1.2], [L - 1.6, 0.1], [L + 0.8, 0.5], [L - 0.8, 1.2], [2.6, 1.3]], steel, dark, 0.45);
      poly(c, [[2.8, -1], [L - 0.6, -0.9], [L - 1.6, 0], [2.8, 0]], edge, null);
    }
  } else if (arm.kind === 'dao') {
    c.fillStyle = G;
    c.beginPath();
    c.ellipse(2, 0, 0.9, 2, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = dark;
    c.lineWidth = 0.35;
    c.stroke();
    poly(c, [[2.6, -1], [L * 0.6, -1.2, L, -4.4], [L * 0.86, 0.6, L * 0.5, 1.5], [2.6, 1.2]], steel, dark, 0.45);
    poly(c, [[2.8, 0.2], [L * 0.6, 0.2, L - 0.8, -3.6], [L * 0.82, 0.3, L * 0.5, 1.1], [2.8, 0.95]], edge, null);
  } else if (arm.kind === 'chopper') {
    poly(c, [[1.4, -1.2], [L - 1.4, -1.5], [L, 0.4], [L - 0.6, 2.7], [1.8, 1.8]], steel, dark, 0.45);
    poly(c, [[2, 0.9], [L - 0.7, 1.4], [L - 0.9, 2.4], [2, 1.5]], edge, null);
  } else if (arm.kind === 'heavy') {
    poly(c, [[1.4, -3], [3, -2.4], [3, 2.4], [1.4, 3]], G, dark, 0.4);
    poly(c, [[2.8, -2.3], [L - 2, -2.7], [L + 1, -0.6], [L - 1, 2.6], [2.8, 2.3]], steel, dark, 0.5);
    poly(c, [[3, -2], [L - 2.2, -2.3], [L - 1, -1.1], [3, -0.7]], edge, null);
    if (arm.shine) {
      c.strokeStyle = css(arm.shine, 0.85);
      c.lineWidth = 0.45;
      c.beginPath();
      c.moveTo(5, 0.6);
      c.lineTo(9, -0.3);
      c.lineTo(12, 1);
      c.lineTo(L - 3, 0.2);
      c.stroke();
    }
  }
  c.restore();
}

function bow(c, pose) {
  const pull = pose.pull || 0;
  c.rotate(pose.ang || 0);
  const tip = 10.4 - pull * 0.7;
  const back = -2.6 - pull * 1.6;
  for (const [w, col] of [[1.8, css(INKY, 0.95)], [1.1, css([156, 104, 62])]]) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(back, -tip);
    c.quadraticCurveTo(3 + pull * 0.8, -tip * 0.6, 0.6, 0);
    c.quadraticCurveTo(3 + pull * 0.8, tip * 0.6, back, tip);
    c.stroke();
  }
  // the string, and the arrow on it until it is let go
  const sx = back - pull * 6.4;
  c.strokeStyle = css([240, 234, 220], 0.9);
  c.lineWidth = 0.4;
  c.beginPath();
  c.moveTo(back, -tip);
  c.lineTo(sx, 0);
  c.lineTo(back, tip);
  c.stroke();
  if (pull > 0.05 && !pose.loosed) {
    c.strokeStyle = css(INKY, 0.9);
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(sx, 0);
    c.lineTo(5.4, 0);
    c.stroke();
    poly(c, [[5, -1.1], [8.2, 0], [5, 1.1]], css([206, 214, 220]), css(INKY), 0.3);
    poly(c, [[sx - 0.4, 0], [sx + 0.8, -1.2], [sx + 3, -1.1], [sx + 2, 0], [sx + 3, 1.1], [sx + 0.8, 1.2]], css([206, 70, 56]), null);
  }
}
