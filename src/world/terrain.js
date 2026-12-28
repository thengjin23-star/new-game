// The ground of the world: a grid of terrain and regions built from geo.js,
// and what stands on it (trees, mountains, herb spots). Pure, deterministic
// data, built on first use — once for each map (world/atlas.js), and kept;
// the save never stores any of it.

import {
  WORLD_W, WORLD_H, CELL, COLS, ROWS, T, TERRAIN, REGION_SHAPES, PEAKS, CLIFF_LINES,
  VALLEY, SECT, RIVERS, LAKES, ROADS, BORDER, MARKET_WALL, AIRY, EDGE_RIVER, RIVER_REGION, EDGE_SIDE, HOME_REGION, REACH_FROM, SEA_REGION,
  ISLES, DEEP, SUNK, POCKETS, RIDGES, SKY,
} from './geo.js';
import { STRUCTURES, POIS, GATHER, NPC_SPOTS } from './places.js';
import { HU_AT } from './foxnight.js';
import { hash2, vnoise, fbm } from './noise.js';
import { tideCovers, sunkCovers } from './tide.js';
import { mapId, onMapChange } from './atlas.js';
import { landTable } from './maps/index.js';

export const PLAYER_R = 12;

// ── noise ──

export { hash2, vnoise, fbm };

// ── geometry ──

/** Catmull-Rom through the points, so roads and rivers bend instead of kinking. */
export function smoothPath(pts, steps = 6) {
  if (pts.length < 3) return pts.map((p) => [p[0], p[1]]);
  const out = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const p0 = pts[k - 1] || pts[k];
    const p1 = pts[k];
    const p2 = pts[k + 1];
    const p3 = pts[k + 2] || pts[k + 1];
    for (let n = 0; n < steps; n++) {
      const t = n / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const last = pts[pts.length - 1];
  out.push([last[0], last[1]]);
  return out;
}

export function insidePoly(poly, x, y) {
  let inside = false;
  for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
    const [xa, ya] = poly[a];
    const [xb, yb] = poly[b];
    if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) inside = !inside;
  }
  return inside;
}

function ellipseE(cx, cy, rx, ry, x, y) {
  return Math.hypot((x - cx) / rx, (y - cy) / ry);
}

export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function inShape(r, x, y) {
  if (r.poly) return insidePoly(r.poly, x, y);
  if (r.circle) return Math.hypot(x - r.circle[0], y - r.circle[1]) <= r.circle[2];
  if (r.ellipse) return ellipseE(...r.ellipse, x, y) <= 1;
  // ((2.2) a band round an ellipse, [cx, cy, rx, ry, out]: outside it, but inside it grown by out — 歸墟's rim of reefs)
  if (r.ring) {
    const e = ellipseE(r.ring[0], r.ring[1], r.ring[2], r.ring[3], x, y);
    return e >= 1 && e < r.ring[4];
  }
  // ((3.0) a band along a line, [ax, ay, bx, by, half its width]: 天傾's fallen pillar)
  if (r.band) return segDist(x, y, ...r.band) <= r.band[4];
  return false;
}

// ── (3.0) 天傾: the fallen pillar, and the sky ──

/** How each ridge lies (worked out once): its length, the way it runs, the way to its north side. */
const LIES = new WeakMap();
function lieOf(r) {
  let L = LIES.get(r);
  if (L) return L;
  const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
  const ux = (r.b[0] - r.a[0]) / len;
  const uy = (r.b[1] - r.a[1]) / len;
  // (the side that is up the map)
  const side = ux < 0 ? 1 : -1;
  L = { len, ux, uy, nx: -uy * side, ny: ux * side };
  LIES.set(r, L);
  return L;
}

/**
 * Where (x, y) is on a fallen pillar (geo.js RIDGES), if it is by one: { r, along: from its foot, across: + on its
 * north side, piece, crown: how high its top stands there, 0–1 (less on the rubble at a broken end; 0 in a break) }.
 */
export function ridgeAt(x, y) {
  for (const r of RIDGES) {
    const L = lieOf(r);
    const dx = x - r.a[0];
    const dy = y - r.a[1];
    const across = dx * L.nx + dy * L.ny;
    if (Math.abs(across) > r.top + r.side + r.back + CELL) continue;
    const along = dx * L.ux + dy * L.uy;
    for (let n = 0; n < r.pieces.length; n++) {
      const [s0, s1, r0, r1] = r.pieces[n];
      if (along < s0 || along > s1) continue;
      return { r, along, across, piece: n, crown: smooth(0, r0, along - s0) * smooth(0, r1, s1 - along) };
    }
  }
  return null;
}

/** How much of its crown's height a pillar stands at, so far across it: round, like a pillar lying on its side. */
export function ridgeRound(r, across) {
  const flat = r.top * 0.5;
  const a = Math.abs(across);
  if (a <= flat) return 1;
  const e = (a - flat) / (r.top + r.side - flat);
  return e >= 1 ? 0 : Math.sqrt(1 - e * e);
}

/** Lower than this, a ridge's flank is a bank you walk up, not a wall. */
const LOW = 15;

/** What a cell is on a fallen pillar: 'top' (its crown, walked on), 'side' (sheer; the rubble behind it), or null. */
function ridgeCell(x, y) {
  const R = ridgeAt(x, y);
  if (!R || R.crown <= 0) return null;
  const a = Math.abs(R.across);
  if (a < R.r.top) return 'top';
  if (a >= R.r.top + R.r.side + (R.across > 0 ? R.r.back : 0)) return null;
  return R.crown * R.r.height > LOW ? 'side' : null;
}

/** How far (x, y) is from the line where the sky touches the ground (geo.js SKY): + on the land's side, − under it. */
export function skyLine(x, y) {
  if (!SKY) return Infinity;
  const [ax, ay] = SKY.a;
  const [bx, by] = SKY.b;
  const len = Math.hypot(bx - ax, by - ay);
  return ((by - ay) * (ax - x) + (bx - ax) * (y - ay)) / len;
}

/** How high the sky is over (x, y) (Infinity where it is where it should be). */
export function skyAt(x, y) {
  return SKY ? SKY.low + Math.max(0, skyLine(x, y)) * SKY.rise : Infinity;
}

// ── the grid ──

/**
 * Where the mountains at the world's edge begin, seen from (x, y): the north
 * line (the y below which it is mountain), west, south, east (Infinity: no
 * mountains, a river). A pass through them (BORDER.gaps) pushes the line out
 * past the edge of the world, so a road can go on to the next map.
 */
export function edgeAt(x, y) {
  const notch = (side, v) => {
    let d = 0;
    for (const gp of BORDER.gaps || []) if (gp.side === side) d = Math.max(d, gp.depth * (1 - smooth(gp.half * 0.45, gp.half, Math.abs(v - gp.at))));
    return d;
  };
  return [
    BORDER.north + 80 * vnoise(x / 300, 1.5, 21) - notch('north', x),
    // (a map with its river to the west has no mountains there)
    BORDER.west != null ? BORDER.west + 80 * vnoise(y / 300, 2.5, 22) - notch('west', y) : -Infinity,
    BORDER.south - 80 * vnoise(x / 300, 3.5, 23) + notch('south', x),
    BORDER.east ? BORDER.east - 80 * vnoise(y / 300, 4.5, 24) + notch('east', y) : Infinity,
  ];
}

function smooth(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** The regions of the map you are on (the grid keeps each cell's as an index into this). */
export let REGION_IDS = REGION_SHAPES.map((r) => r.id);
let RIDX = Object.fromEntries(REGION_IDS.map((id, k) => [id, k]));
const NATURAL = new Set([T.GRASS, T.TALLGRASS, T.HILL, T.FOREST, T.DEEP, T.FARM, T.WASTE, T.SAND, T.DUNE, T.SNOW]);

export const idxOf = (i, j) => j * COLS + i;
export const cellX = (i) => (i + 0.5) * CELL;
export const cellY = (j) => (j + 0.5) * CELL;
export const colOf = (x) => Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL)));
export const rowOf = (y) => Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL)));

const BASE = {
  qingshi_town: () => T.GRASS,
  luoxia_market: () => T.PAVED,
  qingxu_temple: () => T.GRASS,
  fox_shrine: (x, y) => (fbm(x / 160, y / 160, 3) > 0.6 ? T.GRASS : T.TALLGRASS),
  mirror_lake: (x, y) => (fbm(x / 200, y / 200, 4) > 0.6 ? T.TALLGRASS : T.GRASS),
  crane_ferry: (x, y) => (fbm(x / 180, y / 180, 5) > 0.52 ? T.GRASS : T.SAND),
  south_pass: (x, y) => (fbm(x / 140, y / 140, 15) > 0.55 ? T.HILL : T.GRASS),
  west_pass: (x, y) => {
    const n = fbm(x / 130, y / 130, 16);
    return n > 0.6 ? T.HILL : n < 0.4 ? T.WASTE : T.GRASS;
  },
  // up toward the ridge the grass gives out to stone, and near the top the snow lies all year
  yanhui_pass: (x, y) => {
    const n = fbm(x / 120, y / 120, 17);
    if (y < 130 + n * 60) return T.SNOW;
    return n > 0.58 ? T.HILL : n < 0.38 ? T.WASTE : T.GRASS;
  },
  farmland: () => T.FARM,
  lingxi_valley: (x, y) => (fbm(x / 140, y / 140, 6) > 0.58 ? T.FOREST : T.GRASS),
  qingyun_sect: (x, y) => (fbm(x / 200, y / 200, 7) > 0.55 ? T.FOREST : T.GRASS),
  ancient_ruins: () => T.WASTE,
  black_forest: (x, y) => (fbm(x / 260, y / 260, 9) > 0.55 ? T.DEEP : T.FOREST),
  qingshi_hill: (x, y) => {
    const n = fbm(x / 240, y / 240, 10);
    return n > 0.58 ? T.FOREST : n < 0.36 ? T.GRASS : T.HILL;
  },
  wilds: (x, y) => {
    const n = fbm(x / 320, y / 320, 11);
    const m = fbm(x / 180, y / 180, 12);
    if (n > 0.63) return T.FOREST;
    if (m > 0.62) return T.TALLGRASS;
    if (n < 0.34) return T.HILL;
    return T.GRASS;
  },
  // the other maps' regions
  ...landTable('ground'),
};

/** Each map's built world, by map id. */
const BUILT = {};

/** The built world of the map you are on (lazily). */
export function world() {
  const id = mapId();
  return BUILT[id] || (BUILT[id] = build());
}

// another map: its regions are the ones counted
onMapChange(() => {
  REGION_IDS = REGION_SHAPES.map((r) => r.id);
  RIDX = Object.fromEntries(REGION_IDS.map((id, k) => [id, k]));
  HIDDEN_REGIONS = REGION_SHAPES.filter((r) => r.requires);
});

function build() {
  const N = COLS * ROWS;
  const terr = new Uint8Array(N).fill(T.GRASS);
  const reg = new Uint8Array(N).fill(RIDX[HOME_REGION]);
  const greatRiver = new Uint8Array(N);
  const statics = REGION_SHAPES.filter((r) => !r.requires && !r.default && !r.fromTerrain);

  // regions and their ground
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const x = cellX(i);
      const y = cellY(j);
      let id = HOME_REGION;
      for (const r of statics) {
        if (inShape(r, x, y)) {
          id = r.id;
          break;
        }
      }
      const k = idxOf(i, j);
      reg[k] = RIDX[id];
      terr[k] = (BASE[id] || BASE[HOME_REGION] || BASE.wilds)(x, y);
    }
  }

  const each = (fn) => {
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) fn(idxOf(i, j), cellX(i), cellY(j), i, j);
  };

  // the world's edge: mountains north, west and south (and east, where there is no river)
  each((k, x, y) => {
    const [north, west, south, east] = edgeAt(x, y);
    if (y < north || x < west || y > south || x > east) terr[k] = T.PEAK;
  });

  // mountains
  for (const [cx, cy, rx, ry] of PEAKS) {
    each((k, x, y) => {
      if (Math.abs(x - cx) > rx * 1.3 || Math.abs(y - cy) > ry * 1.3) return;
      const wob = 0.86 + 0.28 * fbm(x / 90, y / 90, 31);
      if (ellipseE(cx, cy, rx, ry, x, y) < wob) terr[k] = T.PEAK;
    });
  }

  // 青雲宗: the massif, its plateau
  if (SECT) {
    each((k, x, y) => {
      if (insidePoly(SECT.massif, x, y)) terr[k] = T.PEAK;
      const e = ellipseE(...SECT.plateau, x, y);
      if (e < 1) terr[k] = e < 0.5 ? T.PAVED : fbm(x / 120, y / 120, 41) > 0.6 ? T.FOREST : T.GRASS;
    });
  }

  // 靈溪谷's ring of cliffs, open at the gorge (on another map, its own walled valley)
  if (VALLEY) {
    const gorgeAng = Math.atan2(VALLEY.gorge[1] - VALLEY.cy, VALLEY.gorge[0] - VALLEY.cx);
    each((k, x, y) => {
      const e = ellipseE(VALLEY.cx, VALLEY.cy, VALLEY.rx, VALLEY.ry, x, y);
      if (e < 1 || e > 1 + VALLEY.ring) return;
      const a = Math.atan2(y - VALLEY.cy, x - VALLEY.cx);
      let d = Math.abs(a - gorgeAng);
      if (d > Math.PI) d = 2 * Math.PI - d;
      if (d > VALLEY.gorgeHalf) terr[k] = T.CLIFF;
    });
  }

  // 斷魂崖
  for (const [[ax, ay], [bx, by], thick] of CLIFF_LINES) {
    each((k, x, y) => {
      if (segDist(x, y, ax, ay, bx, by) < thick / 2 + 4) terr[k] = T.CLIFF;
    });
  }

  // (3.0) a pillar lying on the land: its crown to walk on, its flanks sheer
  const ridge = RIDGES.length ? new Uint8Array(N) : null;
  if (ridge) {
    each((k, x, y) => {
      const c = ridgeCell(x, y);
      if (!c) return;
      ridge[k] = c === 'top' ? 1 : 2;
      terr[k] = c === 'top' ? T.WASTE : T.CLIFF;
    });
  }

  // lakes, with a sandy rim
  for (const [cx, cy, rx, ry] of LAKES) {
    each((k, x, y) => {
      if (Math.abs(x - cx) > rx * 1.3 || Math.abs(y - cy) > ry * 1.3) return;
      const e = ellipseE(cx, cy, rx, ry, x, y);
      const edge = 0.9 + 0.1 * fbm(x / 70, y / 70, 51);
      if (e < edge) terr[k] = T.WATER;
      else if (e < 1.12 && NATURAL.has(terr[k])) terr[k] = T.SAND;
    });
  }

  // rivers
  const rivers = RIVERS.map((r) => ({ ...r, path: smoothPath(r.pts, 8) }));
  for (const r of rivers) {
    const hw = r.width / 2;
    const edge = r.id === EDGE_RIVER;
    const reach = edge ? hw + 55 : hw;
    stamp(r.path, reach, (k, d) => {
      if (d < hw) {
        terr[k] = T.WATER;
        if (edge) greatRiver[k] = 1;
      } else if (NATURAL.has(terr[k])) terr[k] = T.SAND;
    });
  }
  // up where no road goes: a summit's flat top in the rock, a sandbar in the river
  for (const A of AIRY) {
    const [cx, cy] = A.at;
    const [rx, ry] = A.r;
    each((k, x, y) => {
      if (Math.abs(x - cx) > rx + CELL || Math.abs(y - cy) > ry + CELL || ellipseE(cx, cy, rx, ry, x, y) >= 1) return;
      const n = fbm(x / 90, y / 90, A.kind === 'isle' ? 57 : 58);
      terr[k] = A.kind === 'isle' ? (n > 0.56 ? T.TALLGRASS : T.SAND) : n > 0.62 ? T.HILL : T.GRASS;
      greatRiver[k] = 0;
    });
  }
  // beyond the great river: mist (to the east of it on 東荒; to the west of it on a map across the river)
  for (let j = 0; j < ROWS; j++) {
    if (EDGE_SIDE === 'west') {
      let first = COLS;
      for (let i = COLS - 1; i >= 0; i--) if (greatRiver[idxOf(i, j)]) first = i;
      if (first === COLS) continue;
      for (let i = 0; i < first; i++) {
        terr[idxOf(i, j)] = T.VOID;
        greatRiver[idxOf(i, j)] = 1;
      }
      continue;
    }
    let last = -1;
    for (let i = 0; i < COLS; i++) if (greatRiver[idxOf(i, j)]) last = i;
    if (last < 0) continue;
    for (let i = last + 1; i < COLS; i++) {
      terr[idxOf(i, j)] = T.VOID;
      greatRiver[idxOf(i, j)] = 1;
    }
  }

  // (3.0) and where the sky has come down on the ground, the ground is under it (its hem lies in and out a little)
  if (SKY) each((k, x, y) => {
    if (skyLine(x, y) < 26 * (fbm(x / 110, y / 110, 1401) - 0.5) * 2) terr[k] = T.PAPER;
  });

  // 落霞坊市's walls
  if (MARKET_WALL) {
    const [wx0, wy0, wx1, wy1] = MARKET_WALL;
    each((k, x, y) => {
      if (x < wx0 || x > wx1 || y < wy0 || y > wy1) return;
      if (x - wx0 < CELL || wx1 - x < CELL || y - wy0 < CELL || wy1 - y < CELL) terr[k] = T.WALL;
    });
  }

  // roads and trails carve through everything; over water they are bridges — (2.0) but a tidal flat
  // (flat) is the sea's own sand, bare at low water, and stays sand wherever it runs
  const roads = ROADS.map((r) => ({ ...r, path: smoothPath(r.pts, 6) }));
  const ROAD_T = { road: T.ROAD, trail: T.TRAIL, lane: T.PAVED, pier: T.BRIDGE, flat: T.SAND };
  const flat = new Uint8Array(N);
  for (const r of roads) {
    const rad = Math.max(r.width / 2, CELL * 0.72);
    stamp(r.path, rad, (k) => {
      const t = terr[k];
      if (r.kind === 'flat') {
        if (t !== T.VOID && t !== T.BRIDGE) {
          if (t === T.WATER) flat[k] = 1;
          terr[k] = T.SAND;
        }
      } else if (t === T.WATER) terr[k] = T.BRIDGE;
      else if (r.kind === 'pier') {
        if (t !== T.BRIDGE) terr[k] = t === T.VOID ? T.VOID : T.SAND;
      } else if (t !== T.BRIDGE && t !== T.VOID && t !== T.PAPER) terr[k] = ROAD_T[r.kind];
    });
  }

  // painted areas (courtyards, platforms)
  for (const st of STRUCTURES) {
    if (!st.paint) continue;
    each((k, x, y) => {
      if (Math.abs(x - st.x) <= st.w / 2 && Math.abs(y - st.y) <= st.h / 2) terr[k] = st.paint;
    });
  }

  // ((2.2) a pillar, however slight, stands on rock whatever way runs by it: at the least the cell it stands in — no
  // walking through it)
  for (const [cx, cy, , , look] of PEAKS) if (look === 'pillar') terr[idxOf(colOf(cx), rowOf(cy))] = T.PEAK;

  // 青雲宗's gate (a terrace whose stair is kept by people, not a gate, has none: 1.2 天衍城's 皇城)
  if (SECT && SECT.gateX) {
    each((k, x, y) => {
      if (Math.abs(y - SECT.gateY) < 22 && x >= SECT.gateX[0] && x <= SECT.gateX[1] && terr[k] === T.ROAD) terr[k] = T.GATE;
    });
  }

  // the great river is a region of its own
  if (RIVER_REGION) for (let k = 0; k < N; k++) if (greatRiver[k]) reg[k] = RIDX[RIVER_REGION];

  // (2.0) the sea: the open water's region, and all the water that joins it (round the isles, in the bays,
  // between the reefs — not the great river, which has its own); the natural ground along it is beach
  const sea = SEA_REGION ? seaOf(terr, reg, greatRiver) : null;
  if (sea) {
    each((k, x, y, i, j) => {
      if (sea[k] || !NATURAL.has(terr[k])) return;
      // a cell along the water is sand; where the noise runs high, the beach is two cells deep
      const reach = fbm(x / 110, y / 110, 61) > 0.55 ? 2 : 1;
      for (let dj = -reach; dj <= reach; dj++) {
        for (let di = -reach; di <= reach; di++) {
          const ni = i + di;
          const nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= COLS || nj >= ROWS || !sea[idxOf(ni, nj)]) continue;
          terr[k] = T.SAND;
          return;
        }
      }
    });
  }

  // (2.2) the ground the sea gives up only on its night (海市): all the open ground of its region
  let sunk = null;
  if (SUNK && RIDX[SUNK.region] !== undefined) {
    sunk = new Uint8Array(N);
    const r = RIDX[SUNK.region];
    for (let k = 0; k < N; k++) if (reg[k] === r && TERRAIN[terr[k]].pass) sunk[k] = 1;
  }

  // buildings are solid rectangles
  const solids = STRUCTURES.filter((st) => st.sprite && st.block !== false).map((st) => ({
    x0: st.x - st.w / 2, y0: st.y - st.h / 2, x1: st.x + st.w / 2, y1: st.y + st.h / 2,
  }));
  const solidCell = new Uint8Array(N);
  for (const r of solids) {
    for (let j = rowOf(r.y0 - PLAYER_R); j <= rowOf(r.y1 + PLAYER_R); j++) {
      for (let i = colOf(r.x0 - PLAYER_R); i <= colOf(r.x1 + PLAYER_R); i++) {
        const x = cellX(i);
        const y = cellY(j);
        if (x > r.x0 - PLAYER_R && x < r.x1 + PLAYER_R && y > r.y0 - PLAYER_R && y < r.y1 + PLAYER_R) solidCell[idxOf(i, j)] = 1;
      }
    }
  }

  const g = { terr, reg, solids, solidCell, rivers, roads, sea, flat, sunk, ridge };
  g.reach = reachable(g);
  g.air = airborne(g);
  g.regionCells = countRegionCells(g);
  g.decor = makeDecor(g);
  // ((2.2) nothing stands on 海市's stones but what the night brings: by day they are under the sea)
  if (sunk) g.decor = g.decor.filter((d) => !sunk[idxOf(colOf(d.x), rowOf(d.y))]);
  g.mountains = makeMountains(g);
  g.herbs = makeHerbs(g);
  return g;

  /** Call fn(k, distance) for cells whose centre lies within rad of a path. */
  function stamp(path, rad, fn) {
    const best = new Map();
    for (let n = 1; n < path.length; n++) {
      const [ax, ay] = path[n - 1];
      const [bx, by] = path[n];
      const i0 = colOf(Math.min(ax, bx) - rad);
      const i1 = colOf(Math.max(ax, bx) + rad);
      const j0 = rowOf(Math.min(ay, by) - rad);
      const j1 = rowOf(Math.max(ay, by) + rad);
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const d = segDist(cellX(i), cellY(j), ax, ay, bx, by);
          if (d > rad) continue;
          const k = idxOf(i, j);
          const prev = best.get(k);
          if (prev === undefined || d < prev) best.set(k, d);
        }
      }
    }
    for (const [k, d] of best) fn(k, d);
  }
}

/**
 * (2.0) The sea's cells, on a map on the sea: all its water but the great river's (the open sea's region, and
 * round the isles, in the bays, between the reefs — a pool shut in by the reef's rocks is sea water too).
 */
function seaOf(terr, reg, greatRiver) {
  const N = COLS * ROWS;
  const sea = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (terr[k] === T.WATER && !greatRiver[k]) sea[k] = 1;
  return sea;
}

/** (2.0) Is this the sea (on a map that has one)? */
export function isSea(x, y) {
  const sea = world().sea;
  return !!sea && !!sea[idxOf(colOf(x), rowOf(y))];
}

/** (2.0) Is this a tidal flat out over the sea (sand at low water)? */
export function isFlat(x, y) {
  return !!world().flat?.[idxOf(colOf(x), rowOf(y))];
}

/** (2.2) Is this ground the sea gives up only on its night (海市)? */
export function isSunk(x, y) {
  if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H) return false;
  return !!world().sunk?.[idxOf(colOf(x), rowOf(y))];
}

/** (2.2) Is this in where the sea goes down into the dark (歸墟: past the rim of its reefs)? */
export function inDeep(x, y) {
  return !!DEEP && ellipseE(DEEP.at[0], DEEP.at[1], DEEP.r[0], DEEP.r[1], x, y) < 1;
}

/**
 * Cells the player can ever stand on, flooding out from somewhere surely on it (the temple, in 東荒; gate open) —
 * (2.2) and, on a map of islands, from every shore a swimmer could climb out on (but none in past 歸墟's rim, where
 * no swimmer gets), and from the middle of each place down under the sea (POCKETS: reached only by the way down).
 */
function reachable(g) {
  const N = COLS * ROWS;
  const seen = new Uint8Array(N);
  const start = idxOf(colOf(REACH_FROM[0]), rowOf(REACH_FROM[1]));
  const queue = [start];
  seen[start] = 1;
  if (ISLES && g.sea) {
    for (let k = 0; k < N; k++) {
      if (seen[k] || g.sea[k] || !cellOpen(g, k, true)) continue;
      const i = k % COLS;
      const j = (k - i) / COLS;
      const shore = (i > 0 && g.sea[k - 1]) || (i < COLS - 1 && g.sea[k + 1]) || (j > 0 && g.sea[k - COLS]) || (j < ROWS - 1 && g.sea[k + COLS]);
      if (!shore || inDeep(cellX(i), cellY(j))) continue;
      seen[k] = 1;
      queue.push(k);
    }
  }
  for (const P of Object.values(POCKETS || {})) {
    const k = idxOf(colOf(P.at[0]), rowOf(P.at[1]));
    if (seen[k] || !cellOpen(g, k, true)) continue;
    seen[k] = 1;
    queue.push(k);
  }
  while (queue.length) {
    const k = queue.pop();
    const i = k % COLS;
    const j = (k - i) / COLS;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= COLS || nj >= ROWS) continue;
      const nk = idxOf(ni, nj);
      if (seen[nk] || !cellOpen(g, nk, true)) continue;
      seen[nk] = 1;
      queue.push(nk);
    }
  }
  return seen;
}

/** Ground you can stand on that no walk reaches: the places up in the air (AIRY), found from their middles. */
function airborne(g) {
  const N = COLS * ROWS;
  const seen = new Uint8Array(N);
  for (const A of AIRY) {
    const start = idxOf(colOf(A.at[0]), rowOf(A.at[1]));
    if (g.reach[start] || !cellOpen(g, start, true)) continue;
    const queue = [start];
    seen[start] = 1;
    while (queue.length) {
      const k = queue.pop();
      const i = k % COLS;
      const j = (k - i) / COLS;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= COLS || nj >= ROWS) continue;
        const nk = idxOf(ni, nj);
        if (seen[nk] || g.reach[nk] || !cellOpen(g, nk, true)) continue;
        seen[nk] = 1;
        queue.push(nk);
      }
    }
  }
  return seen;
}

function cellOpen(g, k, gateOpen) {
  const t = g.terr[k];
  if (t === T.GATE) return gateOpen;
  return TERRAIN[t].pass && !g.solidCell[k];
}

function countRegionCells(g) {
  const counts = {};
  for (let k = 0; k < g.terr.length; k++) {
    if (!g.reach[k] && !g.air[k]) continue;
    const id = REGION_IDS[g.reg[k]];
    counts[id] = (counts[id] || 0) + 1;
  }
  return counts;
}

// ── queries ──

export function regionIdAt(x, y) {
  const g = world();
  return REGION_IDS[g.reg[idxOf(colOf(x), rowOf(y))]];
}

let HIDDEN_REGIONS = REGION_SHAPES.filter((r) => r.requires);

/** The region the player counts as being in (hidden ones appear once their flag is set). */
export function regionAt(s, x, y) {
  for (const r of HIDDEN_REGIONS) if (s.flags[r.requires] && inShape(r, x, y)) return r.id;
  return regionIdAt(x, y);
}

export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H) return T.VOID;
  return world().terr[idxOf(colOf(x), rowOf(y))];
}

export function speedAt(x, y) {
  return TERRAIN[terrainAt(x, y)].speed || 0.5;
}

/** Is this cell a wall for this player (the sect gate opens for members)? */
function cellBlocked(g, i, j, gateOpen) {
  if (i < 0 || j < 0 || i >= COLS || j >= ROWS) return true;
  const t = g.terr[idxOf(i, j)];
  if (t === T.GATE) return !gateOpen;
  return !TERRAIN[t].pass;
}

/** Does a circle at (x, y) overlap anything solid? */
export function collides(s, x, y, r = PLAYER_R) {
  return collidesIn(world(), s, x, y, r);
}

/** Whether the sect's gate on the map you are on lets you through (青雲宗's its disciples; another map's sect, its own people). */
function gateOpenFor(s) {
  return !!s?.flags?.[SECT?.member || 'sect_member'];
}

/** The same, on a world given (one still being made). */
function collidesIn(g, s, x, y, r) {
  const gateOpen = gateOpenFor(s);
  if (x - r < 0 || y - r < 0 || x + r >= WORLD_W || y + r >= WORLD_H) return true;
  const i0 = colOf(x - r);
  const i1 = colOf(x + r);
  const j0 = rowOf(y - r);
  const j1 = rowOf(y + r);
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      if (!cellBlocked(g, i, j, gateOpen)) continue;
      const nx = Math.max(i * CELL, Math.min(x, (i + 1) * CELL));
      const ny = Math.max(j * CELL, Math.min(y, (j + 1) * CELL));
      if ((nx - x) ** 2 + (ny - y) ** 2 < r * r) return true;
    }
  }
  for (const b of g.solids) {
    if (x + r < b.x0 || x - r > b.x1 || y + r < b.y0 || y - r > b.y1) continue;
    const nx = Math.max(b.x0, Math.min(x, b.x1));
    const ny = Math.max(b.y0, Math.min(y, b.y1));
    if ((nx - x) ** 2 + (ny - y) ** 2 < r * r) return true;
  }
  return false;
}

/** Can the player ever stand here (ignoring the gate)? */
export function isReachable(x, y) {
  const g = world();
  return !!g.reach[idxOf(colOf(x), rowOf(y))];
}

/** Ground up in the air (a summit, the sandbar): you stand here only if you flew (or leapt) here. */
export function isAiry(x, y) {
  if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H) return false;
  return !!world().air[idxOf(colOf(x), rowOf(y))];
}

/** Can a foot come down here, walked to or not: open ground that is somewhere (not a pocket in the rock). */
export function canStand(s, x, y) {
  if (collides(s, x, y)) return false;
  const g = world();
  const k = idxOf(colOf(x), rowOf(y));
  return !!(g.reach[k] || g.air[k]);
}

/**
 * What the sea has over it now (null: nothing): the flats, while the tide is in (2.0); 海市's ground, but on its
 * night (2.2). No path goes over either.
 */
function wetNow(s) {
  const flat = tideCovers(s);
  const sunk = sunkCovers(s);
  return flat || sunk ? { flat, sunk } : null;
}

/** (drowned: what the sea has over it now — wetNow) */
function pathOpen(g, k, gateOpen, drowned = null) {
  const t = g.terr[k];
  if (t === T.GATE) return gateOpen;
  if (drowned && ((drowned.flat && g.flat?.[k]) || (drowned.sunk && g.sunk?.[k]))) return false;
  return TERRAIN[t].pass && !g.solidCell[k];
}

/** The nearest open spot to (x, y), searching outwards cell by cell. */
export function nearestOpen(s, x, y, maxRing = 12) {
  const g = world();
  const gateOpen = gateOpenFor(s);
  const drowned = wetNow(s);
  const ci = colOf(x);
  const cj = rowOf(y);
  if (pathOpen(g, idxOf(ci, cj), gateOpen, drowned) && !collides(s, x, y)) return [x, y];
  for (let ring = 1; ring <= maxRing; ring++) {
    let best = null;
    let bd = Infinity;
    for (let j = cj - ring; j <= cj + ring; j++) {
      for (let i = ci - ring; i <= ci + ring; i++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== ring) continue;
        if (i < 0 || j < 0 || i >= COLS || j >= ROWS) continue;
        if (!pathOpen(g, idxOf(i, j), gateOpen, drowned)) continue;
        const px = cellX(i);
        const py = cellY(j);
        const d = (px - x) ** 2 + (py - y) ** 2;
        if (d < bd && !collides(s, px, py)) {
          bd = d;
          best = [px, py];
        }
      }
    }
    if (best) return best;
  }
  return null;
}

// A* over cells; roads are cheaper, so paths follow them like people do.
const MAX_SPEED = 1.3;
/** What a leap can carry you over (see world/air.js). */
const LEAP_OVER = new Set([T.WATER, T.CLIFF, T.WALL]);
/** A leap costs a little more than the same way on foot, so a walk round is taken when it is not much longer. */
const LEAP_COST = 60;

/**
 * A path from one point to another, as points to walk through. leap: with a
 * 輕功, { leap, up, ok(x0, y0, x1, y1) } — the path may leap over water, a
 * cliff or a wall where ok says it can; the point a leap comes down on is
 * marked `.leap`.
 */
export function findPath(s, x0, y0, x1, y1, leap = null) {
  const g = world();
  const gateOpen = gateOpenFor(s);
  const drowned = wetNow(s);
  const goal = nearestOpen(s, x1, y1);
  if (!goal) return null;
  const [gx, gy] = goal;
  const si = colOf(x0);
  const sj = rowOf(y0);
  const gi = colOf(gx);
  const gj = rowOf(gy);
  const N = COLS * ROWS;
  const start = idxOf(si, sj);
  const target = idxOf(gi, gj);
  if (start === target) return [[gx, gy]];
  const cost = new Float32Array(N).fill(Infinity);
  const prev = new Int32Array(N).fill(-1);
  const leapt = leap ? new Uint8Array(N) : null;
  const closed = new Uint8Array(N);
  const maxN = leap ? Math.floor(leap.leap / CELL) + 1 : 0;
  const heap = new Heap();
  cost[start] = 0;
  heap.push(start, 0);
  const h = (i, j) => (Math.hypot(i - gi, j - gj) * CELL) / MAX_SPEED;
  let found = false;
  let guard = 0;
  while (heap.size && guard++ < N * 2) {
    const k = heap.pop();
    if (k === target) {
      found = true;
      break;
    }
    if (closed[k]) continue;
    closed[k] = 1;
    const i = k % COLS;
    const j = (k - i) / COLS;
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= COLS || nj >= ROWS) continue;
        const nk = idxOf(ni, nj);
        if (closed[nk] || (!pathOpen(g, nk, gateOpen, drowned) && nk !== start)) continue;
        if (di && dj && (!pathOpen(g, idxOf(i + di, j), gateOpen, drowned) || !pathOpen(g, idxOf(i, j + dj), gateOpen, drowned))) continue;
        const step = (di && dj ? Math.SQRT2 : 1) * CELL;
        const sp = (TERRAIN[g.terr[k]].speed + TERRAIN[g.terr[nk]].speed) / 2 || 0.5;
        const c = cost[k] + step / sp;
        if (c < cost[nk]) {
          cost[nk] = c;
          prev[nk] = k;
          if (leapt) leapt[nk] = 0;
          heap.push(nk, c + h(ni, nj));
        }
      }
    }
    // with a 輕功: over the water, the cliff or the wall beside you, to the ground past it
    if (!leap || k === start && !pathOpen(g, k, gateOpen, drowned)) continue;
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const fi = i + di;
        const fj = j + dj;
        if (fi < 0 || fj < 0 || fi >= COLS || fj >= ROWS || !LEAP_OVER.has(g.terr[idxOf(fi, fj)])) continue;
        for (let n = 2; n <= maxN; n++) {
          const ni = i + di * n;
          const nj = j + dj * n;
          if (ni < 0 || nj < 0 || ni >= COLS || nj >= ROWS) break;
          const nk = idxOf(ni, nj);
          if (LEAP_OVER.has(g.terr[nk])) continue;
          if (!pathOpen(g, nk, gateOpen) || closed[nk]) break;
          const d = Math.hypot(ni - i, nj - j) * CELL;
          if (d <= leap.leap && leap.ok(cellX(i), cellY(j), cellX(ni), cellY(nj))) {
            const c = cost[k] + d + LEAP_COST;
            if (c < cost[nk]) {
              cost[nk] = c;
              prev[nk] = k;
              leapt[nk] = 1;
              heap.push(nk, c + h(ni, nj));
            }
          }
          break;
        }
      }
    }
  }
  if (!found) return null;
  const cells = [];
  for (let k = target; k !== -1 && k !== start; k = prev[k]) cells.push(k);
  cells.reverse();
  const pts = cells.map((k) => {
    const p = [cellX(k % COLS), cellY(Math.floor(k / COLS))];
    if (leapt?.[k]) p.leap = true;
    return p;
  });
  const end = pts[pts.length - 1];
  pts[pts.length - 1] = Object.assign([gx, gy], end.leap ? { leap: true } : {});
  return smoothWaypoints(s, [x0, y0], pts);
}

/** Drop waypoints the walker can skip without leaving equally fast ground (never the spot a leap goes from). */
function smoothWaypoints(s, from, pts) {
  const out = [];
  let cur = from;
  let a = 0;
  while (a < pts.length) {
    let b = a;
    if (!pts[a].leap) {
      // walk no further than the spot the next leap goes from
      let last = pts.length - 1;
      for (let k = a + 1; k < pts.length; k++) {
        if (pts[k].leap) {
          last = k - 1;
          break;
        }
      }
      for (let k = last; k > a; k--) {
        if (k - a > 14) continue;
        if (clearLine(s, cur, pts[k], minSpeed(pts, a, k))) {
          b = k;
          break;
        }
      }
    }
    out.push(pts[b]);
    cur = pts[b];
    a = b + 1;
  }
  return out;
}

function minSpeed(pts, a, b) {
  let m = Infinity;
  for (let k = a; k <= b; k++) m = Math.min(m, speedAt(pts[k][0], pts[k][1]));
  return m;
}

export function clearLine(s, [ax, ay], [bx, by], needSpeed = 0) {
  const d = Math.hypot(bx - ax, by - ay);
  const n = Math.max(1, Math.ceil(d / 10));
  for (let k = 1; k <= n; k++) {
    const x = ax + ((bx - ax) * k) / n;
    const y = ay + ((by - ay) * k) / n;
    if (collides(s, x, y)) return false;
    if (needSpeed && speedAt(x, y) < needSpeed - 1e-6) return false;
  }
  return true;
}

class Heap {
  constructor() {
    this.k = [];
    this.p = [];
  }
  get size() {
    return this.k.length;
  }
  push(key, pri) {
    const { k, p } = this;
    k.push(key);
    p.push(pri);
    let n = k.length - 1;
    while (n > 0) {
      const up = (n - 1) >> 1;
      if (p[up] <= p[n]) break;
      [k[up], k[n]] = [k[n], k[up]];
      [p[up], p[n]] = [p[n], p[up]];
      n = up;
    }
  }
  pop() {
    const { k, p } = this;
    const top = k[0];
    const lk = k.pop();
    const lp = p.pop();
    if (k.length) {
      k[0] = lk;
      p[0] = lp;
      let n = 0;
      for (;;) {
        const l = 2 * n + 1;
        const r = l + 1;
        let m = n;
        if (l < k.length && p[l] < p[m]) m = l;
        if (r < k.length && p[r] < p[m]) m = r;
        if (m === n) break;
        [k[m], k[n]] = [k[n], k[m]];
        [p[m], p[n]] = [p[n], p[m]];
        n = m;
      }
    }
    return top;
  }
}

// ── what stands on the ground ──

/** Places that should stay clear of trees: POIs, people, buildings. */
function clearings() {
  const pts = POIS.map((p) => [p.x, p.y, 60]);
  for (const spots of Object.values(NPC_SPOTS)) for (const [x, y] of Object.values(spots)) pts.push([x, y, 50]);
  for (const st of STRUCTURES) pts.push([st.x, st.y, Math.max(st.w, st.h) / 2 + 30]);
  // (3.1) the grass where 胡三娘 sits out her 雷劫
  pts.push([...HU_AT, 100]);
  return pts;
}

function nearAny(list, x, y) {
  for (const [px, py, r] of list) if ((px - x) ** 2 + (py - y) ** 2 < r * r) return true;
  return false;
}

const TREE_MIX = {
  black_forest: [['pine', 50], ['dark', 25], ['leaf', 15], ['dead', 10]],
  qingshi_hill: [['pine', 55], ['leaf', 45]],
  lingxi_valley: [['bamboo', 45], ['leaf', 35], ['pine', 20]],
  qingyun_sect: [['pine', 75], ['leaf', 25]],
  ancient_ruins: [['dead', 100]],
  wilds: [['leaf', 60], ['pine', 40]],
  qingshi_town: [['willow', 60], ['leaf', 40]],
  farmland: [['willow', 70], ['leaf', 30]],
  mirror_lake: [['willow', 70], ['leaf', 30]],
  fox_shrine: [['leaf', 50], ['dead', 20], ['pine', 30]],
  crane_ferry: [['willow', 60], ['leaf', 40]],
  qingxu_temple: [['pine', 70], ['leaf', 30]],
  crane_peak: [['pine', 85], ['leaf', 15]],
  sword_peak: [['pine', 45], ['dead', 55]],
  river_isle: [['willow', 100]],
  south_pass: [['pine', 70], ['leaf', 30]],
  west_pass: [['pine', 45], ['dead', 55]],
  yanhui_pass: [['pine', 70], ['dead', 30]],
  // the other maps' regions
  ...landTable('trees'),
};

/** Dry country (another map's): its stony ground lies bare, a stone here and there. */
const ARID = landTable('arid');
/** Regions where the grass grows trees thicker than wild ground does (another map's: an oasis), by region: the share of cells. */
const GROVE = landTable('grove');
/** (3.0) Country too poor for a bush (another map's), by region: camel-thorn grows where one would. */
const BARREN = landTable('barren');
/** Regions strewn with what is left of something (another map's: a buried city), by region: [prop, share of cells]. */
const STREWN = landTable('strewn');

function pickMix(mix, r) {
  let total = 0;
  for (const [, w] of mix) total += w;
  let x = r * total;
  for (const [k, w] of mix) {
    x -= w;
    if (x < 0) return k;
  }
  return mix[mix.length - 1][0];
}

function makeDecor(g) {
  const out = [];
  const clear = clearings();
  const summits = new Set(AIRY.filter((A) => A.kind === 'summit').map((A) => A.id));
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const k = idxOf(i, j);
      const t = g.terr[k];
      const region = REGION_IDS[g.reg[k]];
      const mix = TREE_MIX[region] || TREE_MIX[HOME_REGION] || TREE_MIX.wilds;
      const r0 = hash2(i, j, 101);
      const place = (kind, n, salt, scale = 1) => {
        for (let m = 0; m < n; m++) {
          const x = cellX(i) + (hash2(i, j, salt + m * 3) - 0.5) * CELL * 0.9;
          const y = cellY(j) + (hash2(i, j, salt + m * 3 + 1) - 0.5) * CELL * 0.9;
          if (nearAny(clear, x, y)) continue;
          out.push({ kind, x, y, v: Math.floor(hash2(i, j, salt + m * 3 + 2) * 8), s: scale * (0.8 + hash2(i, j, salt + m + 9) * 0.45) });
        }
      };
      const nearWater = hasNeighbor(g, i, j, (nt) => nt === T.WATER);
      // what is left of the old, lying about in the sand
      const strewn = STREWN[region];
      if (strewn && (t === T.DUNE || t === T.SAND || t === T.WASTE)) {
        let acc = 0;
        let hit = null;
        const rs = hash2(i, j, 240);
        for (const [kind, share] of strewn) {
          acc += share;
          if (rs < acc) {
            hit = kind;
            break;
          }
        }
        if (hit) {
          place(hit, 1, 241);
          continue;
        }
      }
      // (3.0) the fallen pillar: its crown swept bare; the rubble that came off it, heaped along its foot
      if (g.ridge?.[k]) {
        if (g.ridge[k] === 2 && ridgeAt(cellX(i), cellY(j))?.across > 0 && hasNeighbor(g, i, j, (nt) => TERRAIN[nt].pass) && r0 < 0.6) place('rock', r0 < 0.2 ? 2 : 1, 271, 1.15);
        continue;
      }
      // up on a summit: wind-bent pines and bare rock
      if (summits.has(region) && (t === T.GRASS || t === T.HILL)) {
        if (r0 < 0.3) place(pickMix(mix, hash2(i, j, 220)), 1, 221, 0.9);
        else if (r0 < 0.6) place('rock', r0 < 0.42 ? 2 : 1, 222);
        else if (r0 < 0.8) place('tuft', 1, 223);
        continue;
      }
      switch (t) {
        case T.FOREST:
          place(pickMix(mix, r0), r0 < 0.75 ? 1 : 2, 110);
          if (hash2(i, j, 120) < 0.3) place('bush', 1, 130, 0.9);
          break;
        case T.DEEP:
          place(region === 'black_forest' ? pickMix([['dark', 60], ['pine', 40]], r0) : pickMix(mix, r0), 2, 140, 1.15);
          if (r0 < 0.4) place('dark', 1, 150, 1.25);
          break;
        case T.HILL:
          if (r0 < 0.16) place(pickMix(mix, hash2(i, j, 160)), 1, 161);
          else if (r0 < 0.28) place('rock', 1, 162);
          else if (r0 < 0.5) place('tuft', 1, 163);
          break;
        case T.GRASS:
          if (r0 < (GROVE[region] || 0.035)) place(pickMix(mix, hash2(i, j, 170)), 1, 171);
          else if (r0 < 0.08) place(BARREN[region] ? 'thorn' : 'bush', 1, 172);
          else if (r0 < 0.26 && region !== 'qingshi_town') place('tuft', 1, 173);
          else if (r0 < 0.3 && nearWater) place('reed', 2, 174);
          break;
        case T.TALLGRASS:
          if (r0 < 0.55) place('reed', r0 < 0.2 ? 2 : 1, 180);
          else if (r0 < 0.6) place(BARREN[region] ? 'thorn' : 'bush', 1, 181);
          else if (r0 < 0.63) place(pickMix(mix, hash2(i, j, 182)), 1, 183);
          break;
        case T.WASTE:
          if (region === 'ancient_ruins') {
            if (r0 < 0.24) place('sword', r0 < 0.08 ? 2 : 1, 190);
            else if (r0 < 0.27) place('pillar', 1, 191);
            else if (r0 < 0.32) place('bones', 1, 192);
            else if (r0 < 0.36) place('dead', 1, 193);
            else if (r0 < 0.46) place('rock', 1, 194);
          } else if (r0 < (ARID[region] ? 0.03 : 0.1)) place('rock', 1, 195, ARID[region] ? 0.8 : 1);
          else if (ARID[region] && r0 < 0.09) place('thorn', 1, 196);
          break;
        case T.SAND:
          // (2.0) no reed grows in salt: on the sea's beaches and out on its flats, only a stone now and then
          if (g.sea && (g.flat[k] || nearSea(g, i, j))) {
            if (r0 < 0.05) place('rock', 1, 202, 0.7);
          } else if (nearWater && r0 < 0.3) place('reed', 2, 200);
          else if (r0 < 0.07) place('rock', 1, 201, 0.8);
          break;
        // the desert: a dead tree now and then, camel-thorn, the bones of what did not get across
        case T.DUNE:
          if (r0 < 0.012) place(pickMix(mix, hash2(i, j, 250)), 1, 251, 0.95);
          else if (r0 < 0.06) place('thorn', 1, 252);
          else if (r0 < 0.064) place('bones', 1, 253);
          break;
        case T.QUICK:
          if (r0 < 0.02) place('bones', 1, 255);
          break;
        // the north: a tree standing alone in the snow, a stone the drifts have not covered; on the ice, nothing
        case T.SNOW:
          if (r0 < (GROVE[region] || 0.03)) place(pickMix(mix, hash2(i, j, 260)), 1, 261);
          else if (r0 < 0.06) place('rock', 1, 262, 0.85);
          else if (r0 < 0.09) place('tuft', 1, 263, 0.8);
          break;
        case T.FARM:
          if (r0 < 0.008) place('scarecrow', 1, 210);
          else if (r0 < 0.02) place('willow', 1, 211);
          break;
        default:
          break;
      }
    }
  }
  // ((2.2) rock too slight to be a mountain: a stone pillar stands there instead, as tall as the rock is broad)
  PEAKS.forEach(([cx, cy, rx, ry, look], n) => {
    if (look === 'pillar') out.push({ kind: 'pillar', x: cx, y: cy + ry * 0.5, v: n % 8, s: Math.max(1.2, (rx + ry) / 24) });
  });
  return out;
}

/** (2.0) Is a cell next to the sea (on a map on one)? */
function nearSea(g, i, j) {
  for (let dj = -1; dj <= 1; dj++) {
    for (let di = -1; di <= 1; di++) {
      const ni = i + di;
      const nj = j + dj;
      if ((di || dj) && ni >= 0 && nj >= 0 && ni < COLS && nj < ROWS && g.sea[idxOf(ni, nj)]) return true;
    }
  }
  return false;
}

function hasNeighbor(g, i, j, test) {
  for (let dj = -1; dj <= 1; dj++) {
    for (let di = -1; di <= 1; di++) {
      const ni = i + di;
      const nj = j + dj;
      if ((di || dj) && ni >= 0 && nj >= 0 && ni < COLS && nj < ROWS && test(g.terr[idxOf(ni, nj)])) return true;
    }
  }
  return false;
}

/**
 * Mountains are drawn the way old maps draw them: little upright peaks
 * standing on the land. One per stretch of mountain edge, bigger ones inside.
 */
function makeMountains(g) {
  const out = [];
  const solid = (i, j) => {
    if (i < 0 || j < 0 || i >= COLS || j >= ROWS) return true;
    const t = g.terr[idxOf(i, j)];
    return t === T.PEAK || t === T.CLIFF || t === T.VOID;
  };
  const isPeak = (i, j) => i >= 0 && j >= 0 && i < COLS && j < ROWS && g.terr[idxOf(i, j)] === T.PEAK;
  const isCliff = (i, j) => i >= 0 && j >= 0 && i < COLS && j < ROWS && g.terr[idxOf(i, j)] === T.CLIFF;
  // distance (in cells) to the nearest open cell, up to 6
  const depth = (i, j) => {
    for (let d = 1; d <= 6; d++) {
      for (let dj = -d; dj <= d; dj++) {
        for (let di = -d; di <= d; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== d) continue;
          if (!solid(i + di, j + dj)) return d;
        }
      }
    }
    return 7;
  };
  const taken = [];
  const free = (x, y, r, k = 0.25) => !taken.some(([tx, ty, tr]) => (tx - x) ** 2 + (ty - y) ** 2 < (r + tr) ** 2 * k);
  // how far the mountain may spread sideways before it would cover open ground in its row
  const span = (i, j) => {
    let l = 0;
    while (l < 8 && solid(i - l - 1, j)) l++;
    let r = 0;
    while (r < 8 && solid(i + r + 1, j)) r++;
    return [l, r];
  };
  // edge peaks: a south-facing edge (open ground below) gets a peak standing on it
  for (let j = ROWS - 1; j >= 0; j--) {
    for (let i = 0; i < COLS; i++) {
      if (!isPeak(i, j)) continue;
      const edge = !solid(i, j + 1) || !solid(i - 1, j) || !solid(i + 1, j);
      const d = edge ? 1 : depth(i, j);
      const n = hash2(i, j, 300);
      const x = cellX(i) + (n - 0.5) * CELL * 0.6;
      const y = cellY(j) + CELL * 0.35;
      const [l, r] = span(i, j);
      const maxHalf = (Math.min(l, r) + 1.2) * CELL;
      let w;
      if (d <= 1) w = 120 + n * 110;
      else if (d <= 3) w = 190 + n * 130;
      else w = 260 + n * 160;
      w = Math.min(w, maxHalf * 2 + 60);
      if (w < 90) continue;
      const rr = w * 0.5;
      if (!free(x, y, rr)) continue;
      taken.push([x, y, rr]);
      const h = w * (0.62 + hash2(i, j, 301) * 0.42) + (d > 3 ? 60 : 0);
      out.push({ kind: 'mount', x, y, w, h, v: Math.floor(hash2(i, j, 302) * 12) });
    }
  }
  // cliffs (斷魂崖 gets one tall face of its own, below)
  const onCliffLine = (x, y) => CLIFF_LINES.some(([[ax, ay], [bx, by], th]) => segDist(x, y, ax, ay, bx, by) < th + 30);
  for (let j = ROWS - 1; j >= 0; j--) {
    for (let i = 0; i < COLS; i++) {
      if (!isCliff(i, j) || g.ridge?.[idxOf(i, j)]) continue;
      const x = cellX(i);
      const y = cellY(j) + CELL * 0.3;
      if (onCliffLine(x, y)) continue;
      if (!free(x, y, 34, 0.5)) continue;
      taken.push([x, y, 34]);
      const n = hash2(i, j, 310);
      out.push({ kind: 'cliff', x, y, w: 64 + n * 26, h: 46 + n * 26, v: Math.floor(hash2(i, j, 311) * 6) });
    }
  }
  // 斷魂崖 stands taller than the rest
  for (const [[ax, ay], [bx, by]] of CLIFF_LINES) {
    out.push({ kind: 'bigcliff', x: (ax + bx) / 2, y: Math.max(ay, by) + 14, w: Math.hypot(bx - ax, by - ay) + 50, h: 150, v: 0 });
  }
  // ((2.2) a pillar's rock is no mountain: its pillar (makeDecor) is what stands there)
  // ((3.0) inside the pillar: none in there, and none in front of it to stand over it)
  for (const { rock } of Object.values(POCKETS || {})) {
    if (!rock) continue;
    const [x0, y0, x1, y1] = rock;
    return out.filter((m) => m.x + m.w / 2 < x0 || m.x - m.w / 2 > x1 || m.y < y0 || m.y - m.h > y1 || (m.kind === 'cliff' && m.y < y1 - CELL * 5));
  }
  const pillars = PEAKS.filter((p) => p[4] === 'pillar');
  if (pillars.length) return out.filter((m) => m.kind !== 'mount' || !pillars.some(([cx, cy, rx, ry]) => Math.abs(m.x - cx) < rx + CELL && Math.abs(m.y - cy) < ry + CELL));
  return out;
}

function makeHerbs(g) {
  const clear = clearings();
  const GOOD = new Set([T.GRASS, T.HILL, T.FOREST, T.DEEP, T.TALLGRASS, T.SAND, T.FARM, T.DUNE, T.WASTE, T.SNOW]);
  const out = [];
  for (const [region, conf] of Object.entries(GATHER)) {
    const cand = [];
    for (let j = 0; j < ROWS; j++) {
      for (let i = 0; i < COLS; i++) {
        const k = idxOf(i, j);
        if (REGION_IDS[g.reg[k]] !== region || !GOOD.has(g.terr[k]) || !g.reach[k] || g.solidCell[k]) continue;
        if (hasNeighbor(g, i, j, (t) => t === T.ROAD || t === T.PAVED)) continue;
        const x = cellX(i) + (hash2(i, j, 400) - 0.5) * CELL * 0.5;
        const y = cellY(j) + (hash2(i, j, 401) - 0.5) * CELL * 0.5;
        // (nudged off the middle of its cell: not into the rock beside it)
        if (nearAny(clear, x, y) || collidesIn(g, null, x, y, PLAYER_R)) continue;
        cand.push({ x, y, r: hash2(i, j, 402) });
      }
    }
    cand.sort((a, b) => a.r - b.r);
    const chosen = [];
    for (const c of cand) {
      if (chosen.length >= conf.n) break;
      if (chosen.some((o) => (o.x - c.x) ** 2 + (o.y - c.y) ** 2 < 200 * 200)) continue;
      chosen.push(c);
    }
    for (const c of chosen) out.push({ id: out.length, region, x: Math.round(c.x), y: Math.round(c.y) });
  }
  return out;
}

/** For tools and tests: one character per cell. */
export function asciiMap() {
  const g = world();
  const ch = {
    [T.VOID]: ' ', [T.GRASS]: '.', [T.ROAD]: '=', [T.FARM]: '"', [T.FOREST]: 'f', [T.DEEP]: 'F', [T.HILL]: ',',
    [T.PEAK]: '^', [T.CLIFF]: '#', [T.WATER]: '~', [T.SAND]: ':', [T.WASTE]: '_', [T.PAVED]: '+', [T.BRIDGE]: 'H',
    [T.WALL]: '|', [T.GATE]: 'G', [T.TRAIL]: '-', [T.TALLGRASS]: ';', [T.DUNE]: 'd', [T.QUICK]: 'q',
    [T.SNOW]: '*', [T.ICE]: 'o', [T.THIN]: 'O', [T.PAPER]: '%',
  };
  const lines = [];
  for (let j = 0; j < ROWS; j++) {
    let line = '';
    for (let i = 0; i < COLS; i++) {
      const k = idxOf(i, j);
      line += g.solidCell[k] && TERRAIN[g.terr[k]].pass ? 'B' : ch[g.terr[k]];
    }
    lines.push(line);
  }
  return lines.join('\n');
}
