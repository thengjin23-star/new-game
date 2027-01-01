// A small kit for building things out of boxes, roofs and cards: each
// piece is added to one big mesh (one draw for everything that stands still)
// and to an "ink hull" a hair larger, drawn inside-out in ink, which gives
// every edge its brush outline.

import * as THREE from './three.js';

export const OUTLINE = 0.9;

/** Surface kinds the building shader knows how to paint. */
export const K = { PLAIN: 0, WALL: 1, TILE: 2, STRAW: 3, STONE: 4, WOOD: 5, CLOTH: 6, EARTH: 7 };

/** A float array that grows as it is filled (no per-number pushes). */
class Grow {
  constructor(n = 65536) {
    this.a = new Float32Array(n);
    this.n = 0;
  }

  room(k) {
    if (this.n + k <= this.a.length) return;
    let size = this.a.length * 2;
    while (size < this.n + k) size *= 2;
    const b = new Float32Array(size);
    b.set(this.a.subarray(0, this.n));
    this.a = b;
  }

  push(...v) {
    this.room(v.length);
    for (let i = 0; i < v.length; i++) this.a[this.n++] = v[i];
  }

  push3(x, y, z) {
    this.room(3);
    this.a[this.n++] = x;
    this.a[this.n++] = y;
    this.a[this.n++] = z;
  }

  done() {
    return this.a.slice(0, this.n);
  }
}

export class Kit {
  constructor() {
    this.P = new Grow();
    this.N = new Grow();
    this.C = new Grow();
    this.U = new Grow();
    this.KD = new Grow(16384);
    this.HP = new Grow();
    this.DP = new Grow(4096);
    this.DU = new Grow(4096);
    this.DG = new Grow(2048);
    // a transform applied to everything added (rotate about y, then move)
    this.ox = 0;
    this.oy = 0;
    this.oz = 0;
    this.rc = 1;
    this.rs = 0;
    // (3.1) how much taller than drawn its lower part stands (up to `low`): walls and doors, not the roof over them
    this.low = 0;
    this.tall = 1;
  }

  /** The height of something drawn at y. */
  up(y) {
    return this.oy + (y <= 0 ? y : y < this.low ? y * this.tall : y + this.low * (this.tall - 1));
  }

  /** Place what follows at (x, y, z), turned `deg` degrees about the vertical. */
  at(x, y, z, deg = 0) {
    this.ox = x;
    this.oy = y;
    this.oz = z;
    this.rc = Math.cos((deg * Math.PI) / 180);
    this.rs = Math.sin((deg * Math.PI) / 180);
    return this;
  }

  tp(p) {
    const [x, y, z] = p;
    return [this.ox + x * this.rc + z * this.rs, this.up(y), this.oz - x * this.rs + z * this.rc];
  }

  tn(n) {
    const [x, y, z] = n;
    return [x * this.rc + z * this.rs, y, -x * this.rs + z * this.rc];
  }

  /** A flat triangle (local coordinates). uv: three [u, v] pairs. */
  tri(a, b, c, col, kind = K.PLAIN, uv = null) {
    const { ox, oz, rc, rs } = this;
    const ax = ox + a[0] * rc + a[2] * rs;
    const ay = this.up(a[1]);
    const az = oz - a[0] * rs + a[2] * rc;
    const bx = ox + b[0] * rc + b[2] * rs;
    const by = this.up(b[1]);
    const bz = oz - b[0] * rs + b[2] * rc;
    const cx = ox + c[0] * rc + c[2] * rs;
    const cy = this.up(c[1]);
    const cz = oz - c[0] * rs + c[2] * rc;
    const ux = bx - ax;
    const uy = by - ay;
    const uz = bz - az;
    const vx = cx - ax;
    const vy = cy - ay;
    const vz = cz - az;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    this.P.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    this.N.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    this.C.push(col[0], col[1], col[2], col[0], col[1], col[2], col[0], col[1], col[2]);
    if (uv) this.U.push(uv[0][0], uv[0][1], uv[1][0], uv[1][1], uv[2][0], uv[2][1]);
    else this.U.push(0, 0, 0, 0, 0, 0);
    this.KD.push(kind, kind, kind);
  }

  quad(a, b, c, d, col, kind = K.PLAIN, uv = null) {
    this.tri(a, b, c, col, kind, uv && [uv[0], uv[1], uv[2]]);
    this.tri(a, c, d, col, kind, uv && [uv[0], uv[2], uv[3]]);
  }

  hullTri(a, b, c) {
    const { ox, oz, rc, rs } = this;
    // the hull is drawn inside-out in flat ink: it needs no normals of its own
    this.HP.push(
      ox + a[0] * rc + a[2] * rs, this.up(a[1]), oz - a[0] * rs + a[2] * rc,
      ox + b[0] * rc + b[2] * rs, this.up(b[1]), oz - b[0] * rs + b[2] * rc,
      ox + c[0] * rc + c[2] * rs, this.up(c[1]), oz - c[0] * rs + c[2] * rc,
    );
  }

  hullQuad(a, b, c, d) {
    this.hullTri(a, b, c);
    this.hullTri(a, c, d);
  }

  /**
   * A box: centre x, z, bottom y, size sx × sy × sz. opts.pillar: for walls,
   * how far apart the timber posts stand. opts.top/bottom: draw those faces.
   */
  box(x, y, z, sx, sy, sz, col, kind = K.PLAIN, opts = {}) {
    const { top = true, bottom = false, hull = true, pillar = 0, colTop = null } = opts;
    const x0 = x - sx / 2;
    const x1 = x + sx / 2;
    const z0 = z - sz / 2;
    const z1 = z + sz / 2;
    const y0 = y;
    const y1 = y + sy;
    // walls: u counts posts (one per whole number), v runs 0..1 up the wall; else world units
    const vy = kind === K.WALL ? 1 : sy;
    const uvs = (len) => {
      const k = pillar ? Math.max(1, Math.round(len / pillar)) / len : 1;
      return [[0, 0], [len * k, 0], [len * k, vy], [0, vy]];
    };
    // front (+z), back (-z), right (+x), left (-x)
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, kind, uvs(sx));
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, kind, uvs(sx));
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, kind, uvs(sz));
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, kind, uvs(sz));
    if (top) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], colTop || col, kind === K.WALL ? K.PLAIN : kind, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]);
    if (bottom) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, kind);
    if (hull) this.hullBox(x, y, z, sx, sy, sz);
  }

  hullBox(x, y, z, sx, sy, sz, e = OUTLINE) {
    const x0 = x - sx / 2 - e;
    const x1 = x + sx / 2 + e;
    const z0 = z - sz / 2 - e;
    const z1 = z + sz / 2 + e;
    const y0 = y - e * 0.5;
    const y1 = y + sy + e;
    this.hullQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    this.hullQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    this.hullQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    this.hullQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    this.hullQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
  }

  /** An upright cylinder (posts, wells, drums). */
  cylinder(x, y, z, r, h, col, kind = K.PLAIN, seg = 10, hull = true) {
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      const p0 = [x + Math.cos(a0) * r, z + Math.sin(a0) * r];
      const p1 = [x + Math.cos(a1) * r, z + Math.sin(a1) * r];
      this.quad([p1[0], y, p1[1]], [p0[0], y, p0[1]], [p0[0], y + h, p0[1]], [p1[0], y + h, p1[1]], col, kind, [[i, 0], [i + 1, 0], [i + 1, h], [i, h]]);
      this.tri([x, y + h, z], [p1[0], y + h, p1[1]], [p0[0], y + h, p0[1]], col, kind);
      if (hull) {
        const e = OUTLINE;
        const q0 = [x + Math.cos(a0) * (r + e), z + Math.sin(a0) * (r + e)];
        const q1 = [x + Math.cos(a1) * (r + e), z + Math.sin(a1) * (r + e)];
        this.hullQuad([q1[0], y, q1[1]], [q0[0], y, q0[1]], [q0[0], y + h + e, q0[1]], [q1[0], y + h + e, q1[1]]);
        this.hullTri([x, y + h + e, z], [q1[0], y + h + e, q1[1]], [q0[0], y + h + e, q0[1]]);
      }
    }
  }

  /** A slanted beam or post from a to b, square in section. */
  beam(a, b, size, col, kind = K.WOOD) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = Math.hypot(...d);
    const u = d.map((v) => v / len);
    // two directions across the beam
    let s = cross(u, Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
    s = scale(s, 1 / Math.hypot(...s));
    const t = cross(u, s);
    const corner = (p, i, j, e = 0) => add(p, add(scale(s, i * (size / 2 + e)), scale(t, j * (size / 2 + e))));
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 4; k++) {
      const [i0, j0] = ring[k];
      const [i1, j1] = ring[(k + 1) % 4];
      this.quad(corner(a, i0, j0), corner(a, i1, j1), corner(b, i1, j1), corner(b, i0, j0), col, kind, [[0, 0], [1, 0], [1, len], [0, len]]);
      const ea = add(a, scale(u, -OUTLINE));
      const eb = add(b, scale(u, OUTLINE));
      this.hullQuad(corner(ea, i0, j0, OUTLINE), corner(ea, i1, j1, OUTLINE), corner(eb, i1, j1, OUTLINE), corner(eb, i0, j0, OUTLINE));
    }
    this.quad(corner(b, -1, -1), corner(b, 1, -1), corner(b, 1, 1), corner(b, -1, 1), col, kind);
  }

  /**
   * A slab leaning back (radians from upright): w × h × t, the middle of its lower front edge at (x, y, z). Returns the four
   * corners of its face, a hair in front of it, for what is painted there (card).
   */
  slab(x, y, z, w, h, t, lean, col, kind = K.WOOD) {
    const [s, c] = [Math.sin(lean), Math.cos(lean)];
    // along its face, up it, out of it
    const at = (u, v, o) => [x + u, y + v * c + o * s, z - v * s + o * c];
    const shell = (e, put) => {
      const [l, r, b, a, f, k] = [-w / 2 - e, w / 2 + e, -e, h + e, e, -t - e];
      put(at(l, b, f), at(r, b, f), at(r, a, f), at(l, a, f));
      put(at(r, b, k), at(l, b, k), at(l, a, k), at(r, a, k));
      put(at(r, b, f), at(r, b, k), at(r, a, k), at(r, a, f));
      put(at(l, b, k), at(l, b, f), at(l, a, f), at(l, a, k));
      put(at(l, a, f), at(r, a, f), at(r, a, k), at(l, a, k));
      put(at(l, b, k), at(r, b, k), at(r, b, f), at(l, b, f));
    };
    shell(0, (...q) => this.quad(...q, col, kind));
    shell(OUTLINE * 0.7, (...q) => this.hullQuad(...q));
    const o = 0.2;
    return [at(-w / 2, 0, o), at(w / 2, 0, o), at(w / 2, h, o), at(-w / 2, h, o)];
  }

  /**
   * A painted card flat against a wall facing +z (local): door, window,
   * plaque. rect: [u0, v0, u1, v1] in the decal atlas. glow: lit at night.
   */
  decal(rect, x, y, z, w, h, glow = 0, back = false) {
    // back: facing -z, so it reads the right way round from behind
    const s = ((back ? -1 : 1) * w) / 2;
    this.card(rect, [x - s, y, z], [x + s, y, z], [x + s, y + h, z], [x - s, y + h, z], glow);
  }

  /** The same between any four corners: lower left, lower right, upper right, upper left. */
  card(rect, a, b, c, d, glow = 0) {
    const [u0, v0, u1, v1] = rect;
    const [A, B, C, D] = [a, b, c, d].map((p) => this.tp(p));
    this.DP.push(...A, ...B, ...C, ...A, ...C, ...D);
    this.DU.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    this.DG.push(glow, glow, glow, glow, glow, glow);
  }

  /** The room taken up by everything added since (P.n was then) `from`: [x0, y0, z0, x1, y1, z1]. */
  boxFrom(from) {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let k = from; k < this.P.n; k += 3) {
      for (let c = 0; c < 3; c++) {
        const v = this.P.a[k + c];
        if (v < b[c]) b[c] = v;
        if (v > b[c + 3]) b[c + 3] = v;
      }
    }
    return b;
  }

  /** Bake into geometries: the painted mesh and its ink hull. */
  build() {
    const main = new THREE.BufferGeometry();
    main.setAttribute('position', new THREE.BufferAttribute(this.P.done(), 3));
    main.setAttribute('normal', new THREE.BufferAttribute(this.N.done(), 3));
    main.setAttribute('aCol', new THREE.BufferAttribute(this.C.done(), 3));
    main.setAttribute('aUv', new THREE.BufferAttribute(this.U.done(), 2));
    main.setAttribute('aKind', new THREE.BufferAttribute(this.KD.done(), 1));
    main.computeBoundingSphere();
    const hull = new THREE.BufferGeometry();
    hull.setAttribute('position', new THREE.BufferAttribute(this.HP.done(), 3));
    hull.computeBoundingSphere();
    const decals = new THREE.BufferGeometry();
    decals.setAttribute('position', new THREE.BufferAttribute(this.DP.done(), 3));
    decals.setAttribute('aUv', new THREE.BufferAttribute(this.DU.done(), 2));
    decals.setAttribute('aGlow', new THREE.BufferAttribute(this.DG.done(), 1));
    decals.computeBoundingSphere();
    return { main, hull, decals };
  }
}

/**
 * (3.1) A mesh of loose triangles cut into pieces by where they stand (`size` steps square): each its own geometry over
 * the same data, with its own bounds — so that the camera, and the light, draw only the pieces they see.
 */
export function pieces(geo, size) {
  const pos = geo.getAttribute('position').array;
  const n = pos.length / 9;
  const key = new Int32Array(n);
  const count = new Map();
  for (let k = 0; k < n; k++) {
    const x = (pos[k * 9] + pos[k * 9 + 3] + pos[k * 9 + 6]) / 3;
    const z = (pos[k * 9 + 2] + pos[k * 9 + 5] + pos[k * 9 + 8]) / 3;
    key[k] = Math.floor(z / size) * 4096 + Math.floor(x / size);
    count.set(key[k], (count.get(key[k]) || 0) + 1);
  }
  const start = new Map();
  let at = 0;
  for (const k of [...count.keys()].sort((a, b) => b - a)) {
    start.set(k, at);
    at += count.get(k);
  }
  const next = new Map(start);
  const to = new Int32Array(n);
  for (let k = 0; k < n; k++) {
    const q = next.get(key[k]);
    to[k] = q;
    next.set(key[k], q + 1);
  }
  const attrs = {};
  for (const [name, a] of Object.entries(geo.attributes)) {
    const w = a.itemSize * 3;
    const out = new a.array.constructor(a.array.length);
    for (let k = 0; k < n; k++) out.set(a.array.subarray(k * w, k * w + w), to[k] * w);
    attrs[name] = new THREE.BufferAttribute(out, a.itemSize);
  }
  geo.dispose();
  return [...start].map(([k, from]) => {
    const g = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(attrs)) g.setAttribute(name, a);
    g.setDrawRange(from * 3, count.get(k) * 3);
    const box = new THREE.Box3();
    const v = new THREE.Vector3();
    for (let i = from * 3; i < (from + count.get(k)) * 3; i++) box.expandByPoint(v.fromBufferAttribute(attrs.position, i));
    g.boundingBox = box;
    g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    return g;
  });
}

function normal(a, b, c) {
  const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  const l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
}

function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

/**
 * A Chinese roof over a rectangle w × d whose eaves sit at height y:
 * hipped (four slopes meeting at a ridge) or gabled (two slopes, painted
 * ends), with the surface sagging as old roofs do, the corners swept up,
 * a dark fascia under the eaves and a ridge with its ends turned up.
 * Polygonal roofs (pagodas, pavilions) rise to a point.
 */
export function roof(kit, o) {
  const { w, d, y, rise, over = 6, col, kind = K.TILE, lift = 4, gable = false, sides = 4, ridgeCol = [0.2, 0.2, 0.21], ornament = null, finial = true } = o;
  const RINGS = 7;
  const loop = [];
  // the eave outline: points around the rectangle (or polygon), each with how near a corner it is
  if (sides === 4) {
    const hx = w / 2 + over;
    const hz = d / 2 + over;
    const n1 = 8;
    const n2 = 4;
    const edge = (x0, z0, x1, z1, n, last) => {
      for (let i = 0; i < n + (last ? 1 : 0); i++) {
        const t = i / n;
        const x = x0 + (x1 - x0) * t;
        const z = z0 + (z1 - z0) * t;
        loop.push({ x: x / hx, z: z / hz, c: cornerness(x / hx, z / hz) });
      }
    };
    edge(-hx, hz, hx, hz, n1);
    edge(hx, hz, hx, -hz, n2);
    edge(hx, -hz, -hx, -hz, n1);
    edge(-hx, -hz, -hx, hz, n2);
  } else {
    const per = 3;
    for (let i = 0; i < sides * per; i++) {
      // round the same way as the rectangle's outline, so the roof faces up
      const a = Math.PI / 2 - (i / (sides * per)) * Math.PI * 2 - Math.PI / sides;
      const k = (i % per) / per;
      const c = Math.abs(k - 0.5) * 2; // 1 at the corners
      const corner = Math.cos(Math.PI / sides) / Math.cos(((k - 0.5) * 2 * Math.PI) / sides);
      loop.push({ x: Math.cos(a) * corner, z: Math.sin(a) * corner, c: c ** 3 });
    }
  }
  const hx0 = w / 2 + over;
  const hz0 = sides === 4 ? d / 2 + over : hx0;
  const ridgeHalf = sides === 4 ? (gable ? hx0 : Math.max(0, w / 2 - d * 0.42)) : 0;
  const ring = (t, e = 0) =>
    loop.map((p) => {
      // shrink towards the ridge line (or the apex)
      const hx = sides === 4 ? hx0 + (ridgeHalf - hx0) * t : hx0 * (1 - t);
      const hz = hz0 * (1 - t);
      const up = lift * p.c * (1 - t) ** 2;
      const px = p.x * hx;
      const pz = p.z * (sides === 4 ? hz : hx);
      const sag = rise * t ** 1.55;
      return [px + Math.sign(px) * e, y + sag + up + e, pz + Math.sign(pz) * e];
    });
  const rings = [];
  const hulls = [];
  for (let k = 0; k <= RINGS; k++) {
    rings.push(ring(k / RINGS));
    hulls.push(ring(k / RINGS, OUTLINE));
  }
  const L = loop.length;
  const n1 = 8;
  const n2 = 4;
  const isSide = (i) => sides === 4 && ((i >= n1 && i < n1 + n2) || i >= 2 * n1 + n2);
  for (let k = 0; k < RINGS; k++) {
    for (let i = 0; i < L; i++) {
      const j = (i + 1) % L;
      const a = rings[k][i];
      const b = rings[k][j];
      const c = rings[k + 1][j];
      const e = rings[k + 1][i];
      const along = (p) => (sides === 4 && !isSide(i) ? p[0] : Math.atan2(p[2], p[0]) * 12);
      if (gable && isSide(i)) continue;
      kit.quad(a, b, c, e, col, kind, [[along(a), k], [along(b), k], [along(c), k + 1], [along(e), k + 1]]);
      const ha = hulls[k][i];
      const hb = hulls[k][j];
      const hc = hulls[k + 1][j];
      const he = hulls[k + 1][i];
      kit.hullQuad(ha, hb, hc, he);
    }
  }
  // the fascia under the eaves
  const fascia = [0.24, 0.17, 0.12];
  for (let i = 0; i < L; i++) {
    const j = (i + 1) % L;
    if (gable && isSide(i)) continue;
    const a = rings[0][i];
    const b = rings[0][j];
    kit.quad([b[0], b[1] - 1.8, b[2]], [a[0], a[1] - 1.8, a[2]], a, b, fascia, K.WOOD);
  }
  const top = rings[RINGS][0][1];
  if (gable) {
    // the gable ends: plastered triangles set in from the roof's ends
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 1);
      kit.tri([x, y, s * (d / 2)], [x, y, -s * (d / 2)], [x, top - 1, 0], [0.86, 0.83, 0.76], K.PLAIN);
      kit.tri([x, y, -s * (d / 2)], [x, y, s * (d / 2)], [x, top - 1, 0], [0.86, 0.83, 0.76], K.PLAIN);
    }
  }
  if (sides === 4) {
    // the ridge, its ends swept up
    const len = ridgeHalf * 2 + 4;
    kit.box(0, top - 0.5, 0, len, 3, 3.2, ridgeCol, K.PLAIN);
    for (const s of [-1, 1]) kit.beam([s * (len / 2 - 1), top + 1.5, 0], [s * (len / 2 + 2.5), top + 6, 0], 2.6, ornament || ridgeCol, K.PLAIN);
    if (ornament) kit.box(0, top + 2.5, 0, 4, 4, 3, ornament, K.PLAIN);
  } else if (finial) {
    // a finial: a post with beads of gold
    kit.beam([0, top - 2, 0], [0, top + 14, 0], 1.8, [0.2, 0.19, 0.18], K.PLAIN);
    for (let k = 0; k < 3; k++) kit.cylinder(0, top + 3 + k * 4, 0, 2.2 - k * 0.45, 2.4, ornament || [0.78, 0.62, 0.3], K.PLAIN, 8);
  }
  return top;
}

function cornerness(x, z) {
  // 1 at a corner of the rectangle, 0 in the middle of a side
  const ax = Math.abs(x);
  const az = Math.abs(z);
  return Math.min(ax, az) > 0.999 ? 1 : Math.max(ax > 0.999 ? az : 0, az > 0.999 ? ax : 0) ** 4;
}
