// (3.1) What the figures are shaped out of: skins drawn over rings, lids on them, thin bands laid along a path — each
// point with the colour of its cloth and the bones that carry it — and with every skin its own ink: the same skin again,
// turned inside out, that the shader pushes outward by the width of a brush line (gl/figure.js).

import * as THREE from './three.js';

/** What a point is made of (the shader paints each its own way). */
export const KIND = { CLOTH: 0, SKIN: 1, HAIR: 2, METAL: 3, FLAT: 4, GLOW: 5, SLEEVE: 6, FUR: 7, KNOT: 8 };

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

export class Clay {
  constructor() {
    this.pos = [];
    this.nor = []; // x, y, z, ink (0: the thing itself; 1: its ink; -1: the inside of it)
    this.col = []; // r, g, b, kind
    this.bone = []; // three bones, and one to spare
    this.wt = []; // their weights, and how loosely it hangs
    this.idx = [];
    this.inked = []; // (the ink's own: drawn after, and left out of the shadow)
    /** How tall the bones stand: every point goes through it. */
    this.warp = null;
  }

  /** One point. w: [[bone, weight], …]; soft: 0…1. Its number. */
  point(p, n, c, w, { kind = 0, soft = 0, ink = 0 } = {}) {
    const k = this.pos.length / 3;
    this.pos.push(p[0], this.warp ? this.warp(p[1]) : p[1], p[2]);
    this.nor.push(n[0], n[1], n[2], ink);
    this.col.push(c[0], c[1], c[2], kind);
    let sum = 0;
    for (const x of w) sum += x[1];
    for (let i = 0; i < 3; i++) {
      this.bone.push(w[i] ? w[i][0] : 0);
      this.wt.push(w[i] ? w[i][1] / (sum || 1) : 0);
    }
    this.bone.push(0);
    this.wt.push(soft);
    return k;
  }

  /**
   * A skin over rings. Each ring: { at(a, j) → [x, y, z], col (or col(a, p)), w (or w(a, p)), soft (or soft(a, p)) }.
   * Two rings in the same place, one after the other, make a clean edge between two colours. sides: how many steps round;
   * from, to: the angle it runs over (less than a whole turn: open). shell: how thick — an open skin with an inside
   * (lining: the colour of it; inside: only so many of the last rings have one, no more being seen). ink: with a brush line round it. out: 1 or -1, which way it faces (else worked out).
   */
  loft(rings, { sides = 12, from = 0, to = TAU, kind = 0, ink = true, shell = 0, lining = null, inside = 0, facet = false, angles = null, shut = null, out: outward = 0 } = {}) {
    const whole = shut ?? Math.abs(to - from) >= TAU - 1e-6;
    const A = angles || Array.from({ length: whole ? sides : sides + 1 }, (_, i) => from + ((to - from) * i) / sides);
    const C = A.length;
    const R = rings.length;
    const P = rings.map((r, j) => A.map((a) => r.at(a, j)));
    const same = (j, k) => {
      for (let i = 0; i < C; i += Math.max(1, C >> 2)) if (Math.abs(P[j][i][0] - P[k][i][0]) + Math.abs(P[j][i][1] - P[k][i][1]) + Math.abs(P[j][i][2] - P[k][i][2]) > 1e-4) return false;
      return true;
    };
    const mid = P.map((row) => {
      const m = [0, 0, 0];
      for (const p of row) for (let k = 0; k < 3; k++) m[k] += p[k] / C;
      return m;
    });
    const N = P.map((row, j) => {
      let a = j - 1;
      while (a >= 0 && same(a, j)) a--;
      let b = j + 1;
      while (b < R && same(b, j)) b++;
      if (a < 0) a = j;
      if (b >= R) b = j;
      return row.map((p, i) => {
        const l = whole ? (i + C - 1) % C : Math.max(0, i - 1);
        const r = whole ? (i + 1) % C : Math.min(C - 1, i + 1);
        // (two columns in the same place: look past the twin)
        let [ll, rr] = [l, r];
        for (let n = 0; n < 2; n++) {
          if (Math.hypot(...sub(P[j][ll], p)) < 1e-4) ll = whole ? (ll + C - 1) % C : Math.max(0, ll - 1);
          if (Math.hypot(...sub(P[j][rr], p)) < 1e-4) rr = whole ? (rr + 1) % C : Math.min(C - 1, rr + 1);
        }
        const du = sub(P[j][rr], P[j][ll]);
        const dv = sub(P[b][i], P[a][i]);
        const n = cross(du, dv);
        if (Math.hypot(...n) > 1e-5) return norm(n);
        // (a ring drawn in to a point: it faces the way the skin closes)
        const other = a === j ? b : a;
        return norm(sub(p, mid[other]));
      });
    });
    // which side is out: away from the middle of each ring (or as told: 1, or -1, for what lies nearly flat)
    let out = outward;
    if (!out) for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) out += dot(N[j][i], sub(P[j][i], mid[j]));
    // (points where a ring closes already face out)
    const turn = out < 0;
    if (turn) for (const row of N) for (const n of row) for (let k = 0; k < 3; k++) n[k] = -n[k];
    if (R > 1) {
      for (const [j, o] of [[0, 1], [R - 1, R - 2]]) {
        const tight = P[j].every((p) => Math.hypot(...sub(p, mid[j])) < 1e-3);
        if (tight) for (let i = 0; i < C; i++) N[j][i] = norm(sub(mid[j], mid[o]));
      }
    }
    // (at an end left open the line goes round the edge too)
    const lipped = (j, i) => {
      if (j !== 0 && j !== R - 1) return N[j][i];
      const by = j ? R - 1 : 0;
      let o = by ? R - 2 : 1;
      while (o > 0 && o < R - 1 && same(o, by)) o += by ? -1 : 1;
      const t = sub(P[by][i], P[o][i]);
      if (Math.hypot(...t) < 1e-3 || P[by].every((p) => Math.hypot(...sub(p, mid[by])) < 1e-3)) return N[j][i];
      return norm(add(N[j][i], norm(t), 0.85));
    };
    const put = (off, sgn, colour, inky, flat, first = 0) => {
      const base = [];
      const idx = inky ? this.inked : this.idx;
      for (let j = 0; j < R; j++) {
        if (j < first) {
          base.push(null);
          continue;
        }
        base.push(
          P[j].map((p, i) => {
            const n = inky ? lipped(j, i) : sgn > 0 ? N[j][i] : N[j][i].map((v) => -v);
            const c = colour ? pick(colour, A[i], p) : pick(rings[j].col, A[i], p);
            return this.point(off ? add(p, N[j][i], off) : p, n, c, pick(rings[j].w, A[i], p), { kind: rings[j].kind ?? kind, soft: pick(rings[j].soft, A[i], p) || 0, ink: inky ? 1 : sgn > 0 ? 0 : -1 });
          }),
        );
      }
      const back = (sgn < 0) !== turn;
      for (let j = first; j < R - 1; j++) {
        if (same(j, j + 1)) continue;
        for (let i = 0; i < (whole ? C : C - 1); i++) {
          const k = (i + 1) % C;
          const q = [base[j][i], base[j][k], base[j + 1][k], base[j + 1][i]];
          if (flat) this.quad(q, back);
          else if (inky ? !back : back) idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
          else idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
        }
      }
    };
    put(0, 1, null, false, facet);
    if (shell) put(-shell, -1, lining || ((a, p) => mix(pick(rings[0].col, a, p), [30, 24, 40], 0.45)), false, false, inside ? Math.max(0, R - inside) : 0);
    if (ink) put(0, 1, null, true);
  }

  /** Four points as a flat pane of their own (a blade's face, a board's). */
  quad(q, back) {
    const at = (k) => [this.pos[k * 3], this.pos[k * 3 + 1], this.pos[k * 3 + 2]];
    const [a, b, c, d] = q.map(at);
    let n = cross(sub(c, a), sub(d, b));
    if (Math.hypot(...n) < 1e-6) return;
    n = norm(n);
    if (back) n = n.map((v) => -v);
    const v = q.map((k) => {
      const m = this.pos.length / 3;
      this.pos.push(this.pos[k * 3], this.pos[k * 3 + 1], this.pos[k * 3 + 2]); // (through the warp already)
      this.nor.push(n[0], n[1], n[2], 0);
      for (let i = 0; i < 4; i++) {
        this.col.push(this.col[k * 4 + i]);
        this.bone.push(this.bone[k * 4 + i]);
        this.wt.push(this.wt[k * 4 + i]);
      }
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

  /** What has been shaped, for the GPU. */
  done() {
    const g = new THREE.BufferGeometry();
    const n = this.pos.length / 3;
    const nor = new Int8Array(n * 4);
    const col = new Uint8Array(n * 4);
    const bone = new Uint8Array(n * 4);
    const wt = new Uint8Array(n * 4);
    for (let k = 0; k < n * 4; k++) {
      nor[k] = Math.round(clamp(this.nor[k], -1, 1) * 127);
      col[k] = k % 4 === 3 ? this.col[k] : Math.round(clamp(this.col[k], 0, 255));
      bone[k] = this.bone[k];
      wt[k] = Math.round(clamp(this.wt[k]) * 255);
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('aNor', new THREE.BufferAttribute(nor, 4, true));
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 4, false));
    g.setAttribute('aBone', new THREE.BufferAttribute(bone, 4, false));
    g.setAttribute('aWt', new THREE.BufferAttribute(wt, 4, true));
    const idx = this.idx.concat(this.inked);
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
    g.userData.solid = this.idx.length;
    return g;
  }
}
