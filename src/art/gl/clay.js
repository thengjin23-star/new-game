// (3.1) What the figures are shaped out of: skins drawn over rings, lids on them, thin bands laid along a path — each
// point with the colour of its cloth and the bones that carry it — and with every skin its own ink: the same skin again,
// turned inside out, that the shader pushes outward by the width of a brush line (gl/figure.js).

import * as THREE from './three.js';
import { hollows } from './hollows.js';

/** What a point is made of (the shader paints each its own way). */
export const KIND = { CLOTH: 0, SKIN: 1, HAIR: 2, METAL: 3, FLAT: 4, GLOW: 5, SLEEVE: 6, FUR: 7, KNOT: 8, STRIPE: 9, SPOTS: 10, SCALE: 11, SNAKE: 12, PLATE: 13, STONE: 14, BARK: 15, SCRIPT: 16, FELL: 17, HIDE: 18, FAWN: 19, WYRM: 20, SHELL: 21, EMBER: 22, PAGE: 23 };

export const TAU = Math.PI * 2;
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** A smooth curve through the rows of a table [[x, a, b…], …], x going up: at(x) → [a, b…]. */
export function curve(rows) {
  const n = rows.length;
  const m = rows[0].length;
  const slope = rows.map((r, i) => {
    const p = rows[Math.max(0, i - 1)];
    const q = rows[Math.min(n - 1, i + 1)];
    return r.map((_, k) => (k ? (q[k] - p[k]) / (q[0] - p[0] || 1) : 0));
  });
  return (x) => {
    let i = 0;
    while (i < n - 2 && x > rows[i + 1][0]) i++;
    const [p, q] = [rows[i], rows[i + 1]];
    const h = q[0] - p[0];
    const t = clamp((x - p[0]) / h);
    const [t2, t3] = [t * t, t * t * t];
    const out = [];
    for (let k = 1; k < m; k++) out.push(p[k] * (2 * t3 - 3 * t2 + 1) + slope[i][k] * h * (t3 - 2 * t2 + t) + q[k] * (3 * t2 - 2 * t3) + slope[i + 1][k] * h * (t3 - t2));
    return out;
  };
}

/** The same, for a single value. */
export const curve1 = (rows) => {
  const f = curve(rows);
  return (x) => f(x)[0];
};

const pick = (v, ...of) => (typeof v === 'function' ? v(...of) : v);

// the heaps the points are piled on as someone is shaped: kept, and used again for the next
const heaps = [];
const heap = (n) => ({ n, pos: new Float32Array(n * 3), nor: new Int8Array(n * 4), col: new Uint8Array(n * 4), bone: new Uint8Array(n * 4), wt: new Uint8Array(n * 4) });
const s8 = (v) => Math.round((v < -1 ? -1 : v > 1 ? 1 : v) * 127);
const u8 = (v) => Math.round(v < 0 ? 0 : v > 255 ? 255 : v);
const NONE = {};

export class Clay {
  constructor() {
    this.h = heaps.pop() || heap(12288);
    this.n = 0;
    this.idx = [];
    this.inked = []; // (the ink's own: drawn after, and left out of the shadow)
    /** How tall the bones stand: every point goes through it. */
    this.warp = null;
  }

  /** Room for so many more. */
  room(k) {
    if (this.n + k <= this.h.n) return;
    const b = heap(Math.max(this.h.n * 2, this.n + k));
    for (const f of ['pos', 'nor', 'col', 'bone', 'wt']) b[f].set(this.h[f]);
    this.h = b;
  }

  /**
   * One point. w: [[bone, weight], …] (three at most); soft: 0…1, how loosely it hangs; ink: 0, the thing itself; 1, its
   * ink; -1, the inside of it. Its number.
   */
  point(p, n, c, w, { kind = 0, soft = 0, ink = 0 } = NONE) {
    this.room(1);
    const h = this.h;
    const k = this.n++;
    const o = k * 4;
    h.pos[k * 3] = p[0];
    h.pos[k * 3 + 1] = this.warp ? this.warp(p[1]) : p[1];
    h.pos[k * 3 + 2] = p[2];
    h.nor[o] = s8(n[0]);
    h.nor[o + 1] = s8(n[1]);
    h.nor[o + 2] = s8(n[2]);
    h.nor[o + 3] = s8(ink);
    h.col[o] = u8(c[0]);
    h.col[o + 1] = u8(c[1]);
    h.col[o + 2] = u8(c[2]);
    h.col[o + 3] = kind;
    let sum = 0;
    for (let i = 0; i < w.length; i++) sum += w[i][1];
    for (let i = 0; i < 3; i++) {
      const b = w[i];
      h.bone[o + i] = b ? b[0] : 0;
      h.wt[o + i] = b ? u8((b[1] / (sum || 1)) * 255) : 0;
    }
    h.bone[o + 3] = 0;
    h.wt[o + 3] = u8(clamp(soft) * 255);
    return k;
  }

  /**
   * A skin over rings. Each ring: { at(a, j) → [x, y, z], col (or col(a, p)), w (or w(a, p)), soft (or soft(a, p)) }.
   * Two rings in the same place, one after the other, make a clean edge between two colours. sides: how many steps round;
   * from, to: the angle it runs over (less than a whole turn: open). shell: how thick — an open skin with an inside
   * (lining: the colour of it; inside: only so many of the last rings have one, no more being seen). ink: with a brush line round it. out: 1 or -1, which way it faces (else worked out).
   */
  loft(rings, { sides = 12, from = 0, to = TAU, kind = 0, ink = true, shell = 0, lining = null, inside = 0, facet = false, angles = null, shut = null, out: outward = 0 } = NONE) {
    const whole = shut ?? Math.abs(to - from) >= TAU - 1e-6;
    const A = angles || Array.from({ length: whole ? sides : sides + 1 }, (_, i) => from + ((to - from) * i) / sides);
    const C = A.length;
    const R = rings.length;
    const P = new Array(R);
    const mid = new Array(R);
    for (let j = 0; j < R; j++) {
      const row = new Array(C);
      let [x, y, z] = [0, 0, 0];
      for (let i = 0; i < C; i++) {
        const p = rings[j].at(A[i], j);
        row[i] = p;
        x += p[0];
        y += p[1];
        z += p[2];
      }
      P[j] = row;
      mid[j] = [x / C, y / C, z / C];
    }
    const every = Math.max(1, C >> 2);
    const same = (j, k) => {
      const [a, b] = [P[j], P[k]];
      for (let i = 0; i < C; i += every) if (Math.abs(a[i][0] - b[i][0]) + Math.abs(a[i][1] - b[i][1]) + Math.abs(a[i][2] - b[i][2]) > 1e-4) return false;
      return true;
    };
    // (rings drawn in to a point; which ring is the next one elsewhere, before and after)
    const tight = P.map((row, j) => {
      const m = mid[j];
      for (const p of row) if ((p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2 + (p[2] - m[2]) ** 2 >= 1e-6) return false;
      return true;
    });
    const twin = new Array(R);
    for (let j = 0; j < R; j++) twin[j] = j < R - 1 && same(j, j + 1);
    const N = new Array(R);
    let out = outward;
    let tally = 0;
    for (let j = 0; j < R; j++) {
      let a = j - 1;
      while (a >= 0 && same(a, j)) a--;
      let b = j + 1;
      while (b < R && same(b, j)) b++;
      if (a < 0) a = j;
      if (b >= R) b = j;
      const row = P[j];
      const m = mid[j];
      const [pa, pb] = [P[a], P[b]];
      const nr = new Array(C);
      for (let i = 0; i < C; i++) {
        const p = row[i];
        let ll = whole ? (i + C - 1) % C : i ? i - 1 : 0;
        let rr = whole ? (i + 1) % C : i < C - 1 ? i + 1 : C - 1;
        // (two columns in the same place: look past the twin)
        for (let n = 0; n < 2; n++) {
          let q = row[ll];
          if ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2 < 1e-8) ll = whole ? (ll + C - 1) % C : ll ? ll - 1 : 0;
          q = row[rr];
          if ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2 < 1e-8) rr = whole ? (rr + 1) % C : rr < C - 1 ? rr + 1 : C - 1;
        }
        const [r, l, d, u] = [row[rr], row[ll], pb[i], pa[i]];
        const ux = r[0] - l[0];
        const uy = r[1] - l[1];
        const uz = r[2] - l[2];
        const vx = d[0] - u[0];
        const vy = d[1] - u[1];
        const vz = d[2] - u[2];
        let x = uy * vz - uz * vy;
        let y = uz * vx - ux * vz;
        let z = ux * vy - uy * vx;
        let len = Math.sqrt(x * x + y * y + z * z);
        if (len <= 1e-5) {
          // (a ring drawn in to a point: it faces the way the skin closes)
          const o = mid[a === j ? b : a];
          x = p[0] - o[0];
          y = p[1] - o[1];
          z = p[2] - o[2];
          len = Math.sqrt(x * x + y * y + z * z) || 1;
        }
        nr[i] = [x / len, y / len, z / len];
        tally += (x * (p[0] - m[0]) + y * (p[1] - m[1]) + z * (p[2] - m[2])) / len;
      }
      N[j] = nr;
    }
    // which side is out: away from the middle of each ring (or as told: 1, or -1, for what lies nearly flat)
    if (!out) out = tally;
    // (points where a ring closes already face out)
    const turn = out < 0;
    if (turn) for (const row of N) for (const n of row) {
      n[0] = -n[0];
      n[1] = -n[1];
      n[2] = -n[2];
    }
    if (R > 1) {
      for (const [j, by] of [[0, 1], [R - 1, -1]]) {
        if (!tight[j]) continue;
        // (a flat end: the ring next to it has the same middle; look further along)
        let o = j + by;
        while (o + by >= 0 && o + by < R && Math.hypot(...sub(mid[j], mid[o])) < 1e-3) o += by;
        const n = norm(sub(mid[j], mid[o]));
        for (let i = 0; i < C; i++) N[j][i] = n;
      }
    }
    // the skin itself; and its inside
    const lay = (off, sgn, colour, flat, first) => {
      const base = this.n;
      this.room((R - first) * C);
      for (let j = first; j < R; j++) {
        const r = rings[j];
        const [row, nr] = [P[j], N[j]];
        const opts = { kind: r.kind ?? kind, soft: 0, ink: sgn > 0 ? 0 : -1 };
        for (let i = 0; i < C; i++) {
          const [p, n] = [row[i], nr[i]];
          opts.soft = pick(r.soft, A[i], p) || 0;
          this.point(off ? add(p, n, off) : p, sgn > 0 ? n : [-n[0], -n[1], -n[2]], pick(colour || r.col, A[i], p), pick(r.w, A[i], p), opts);
        }
      }
      const back = sgn < 0 !== turn;
      const at = (j, i) => base + (j - first) * C + i;
      this.weave(this.idx, first, R, C, whole, twin, at, back, flat);
      return base;
    };
    const base = lay(0, 1, null, facet, 0);
    if (shell) lay(-shell, -1, lining || ((a, p) => mix(pick(rings[0].col, a, p), [30, 24, 40], 0.45)), false, inside ? Math.max(0, R - inside) : 0);
    if (!ink) return;
    // its ink: the same points once more, facing the other way in; at an end left open the line goes round the edge too
    const from_ = this.n;
    this.room(R * C);
    const h = this.h;
    h.pos.copyWithin(from_ * 3, base * 3, (base + R * C) * 3);
    for (const f of ['nor', 'col', 'bone', 'wt']) h[f].copyWithin(from_ * 4, base * 4, (base + R * C) * 4);
    this.n += R * C;
    for (let k = from_; k < this.n; k++) h.nor[k * 4 + 3] = 127;
    for (const by of R > 1 ? [0, R - 1] : [0]) {
      if (tight[by] || R < 2) continue;
      let o = by ? R - 2 : 1;
      while (o > 0 && o < R - 1 && same(o, by)) o += by ? -1 : 1;
      for (let i = 0; i < C; i++) {
        const t = sub(P[by][i], P[o][i]);
        if (Math.hypot(...t) < 1e-3) continue;
        const n = norm(add(N[by][i], norm(t), 0.85));
        const k = (from_ + by * C + i) * 4;
        h.nor[k] = s8(n[0]);
        h.nor[k + 1] = s8(n[1]);
        h.nor[k + 2] = s8(n[2]);
      }
    }
    this.weave(this.inked, 0, R, C, whole, twin, (j, i) => from_ + j * C + i, !turn, false);
  }

  /** The threes of points that make a skin of its rings. */
  weave(idx, first, R, C, whole, twin, at, back, flat) {
    for (let j = first; j < R - 1; j++) {
      if (twin[j]) continue;
      for (let i = 0; i < (whole ? C : C - 1); i++) {
        const k = (i + 1) % C;
        const [a, b, c, d] = [at(j, i), at(j, k), at(j + 1, k), at(j + 1, i)];
        if (flat) this.quad([a, b, c, d], back);
        else if (back) idx.push(a, c, b, a, d, c);
        else idx.push(a, b, c, a, c, d);
      }
    }
  }

  /** Four points as a flat pane of their own (a blade's face, a board's). */
  quad(q, back) {
    this.room(4);
    const h = this.h;
    const at = (k) => [h.pos[k * 3], h.pos[k * 3 + 1], h.pos[k * 3 + 2]];
    const [a, b, c, d] = q.map(at);
    let n = cross(sub(c, a), sub(d, b));
    if (Math.hypot(...n) < 1e-6) return;
    n = norm(n);
    if (back) n = n.map((v) => -v);
    const v = q.map((k) => {
      const m = this.n++;
      h.pos.copyWithin(m * 3, k * 3, k * 3 + 3); // (through the warp already)
      for (const f of ['col', 'bone', 'wt']) h[f].copyWithin(m * 4, k * 4, k * 4 + 4);
      h.nor[m * 4] = s8(n[0]);
      h.nor[m * 4 + 1] = s8(n[1]);
      h.nor[m * 4 + 2] = s8(n[2]);
      h.nor[m * 4 + 3] = 0;
      return m;
    });
    if (back) this.idx.push(v[0], v[2], v[1], v[0], v[3], v[2]);
    else this.idx.push(v[0], v[1], v[2], v[0], v[2], v[3]);
  }

  /** A round thing: middle c, half its size r = [x, y, z]; axes: its own [x, y, z] ways, if turned. */
  ball(c, r, col, w, { sides = 10, rows = 7, axes = null, ...opts } = {}) {
    const [X, Y, Z] = axes || [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const rings = [];
    for (let j = 0; j <= rows; j++) {
      const e = -Math.PI / 2 + (Math.PI * j) / rows;
      const [ce, se] = [Math.cos(e), Math.sin(e)];
      rings.push({ at: (a) => add(add(add(c, X, Math.sin(a) * ce * r[0]), Y, se * r[1]), Z, Math.cos(a) * ce * r[2]), col, w, soft: opts.soft });
    }
    this.loft(rings, { sides, ...opts });
  }

  /**
   * A thing drawn out along a path. pts: [{ c: [x, y, z], r: [across, through], col, w, soft, x?: its way across }], from
   * end to end; x: the way across, if every point has the same. Closed at both ends.
   */
  rope(pts, { x = [1, 0, 0], sides = 6, square = 0, tipA = true, tipB = true, ...opts } = {}) {
    const n = pts.length;
    const rings = [];
    const ring = (p, dir, k) => {
      const X0 = p.x || x;
      const X = norm(sub(X0, dir.map((v) => v * dot(X0, dir))));
      const Z = cross(X, dir);
      return {
        at: (a) => {
          let [s, c] = [Math.sin(a), Math.cos(a)];
          if (square) {
            s = Math.sign(s) * Math.abs(s) ** (1 - square);
            c = Math.sign(c) * Math.abs(c) ** (1 - square);
          }
          return add(add(p.c, X, s * p.r[0] * k), Z, c * p.r[1] * k);
        },
        col: p.col,
        w: p.w,
        soft: p.soft,
        kind: p.kind,
      };
    };
    pts.forEach((p, i) => {
      const dir = norm(sub(pts[Math.min(n - 1, i + 1)].c, pts[Math.max(0, i - 1)].c));
      if (i === 0 && tipA) rings.push(ring(p, dir, 0));
      rings.push(ring(p, dir, 1));
      if (i === n - 1 && tipB) rings.push(ring(p, dir, 0));
    });
    this.loft(rings, { sides, ...opts });
  }

  /** What has been shaped, for the GPU. (After it, no more can be added.) open: how open each point is, if it is known. */
  done(open = null) {
    const g = new THREE.BufferGeometry();
    const { h, n } = this;
    // (in the place no fourth bone needs)
    const air = open || hollows(h.pos, this.idx, n, h.nor);
    for (let k = 0; k < n; k++) h.bone[k * 4 + 3] = u8(air[k] * 255);
    g.setAttribute('position', new THREE.BufferAttribute(h.pos.slice(0, n * 3), 3));
    g.setAttribute('aNor', new THREE.BufferAttribute(h.nor.slice(0, n * 4), 4, true));
    g.setAttribute('aCol', new THREE.BufferAttribute(h.col.slice(0, n * 4), 4, false));
    g.setAttribute('aBone', new THREE.BufferAttribute(h.bone.slice(0, n * 4), 4, false));
    g.setAttribute('aWt', new THREE.BufferAttribute(h.wt.slice(0, n * 4), 4, true));
    const all = this.idx.length + this.inked.length;
    const idx = n > 65535 ? new Uint32Array(all) : new Uint16Array(all);
    idx.set(this.idx);
    idx.set(this.inked, this.idx.length);
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.userData.solid = this.idx.length;
    heaps.push(h);
    this.h = null;
    return g;
  }
}
