// (3.1) The boards with a name on them, over the doors of shops, halls and gates: every house bears its own name (and not
// that of a house in another land), the same in both views, and in the round one it can be read from where the camera stands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeContext } from './canvas.js';

// what is written on anything while `f` runs (a canvas that remembers the words; the brush font is there)
let written = null;
globalThis.document = {
  fonts: { ready: Promise.resolve() },
  createElement() {
    const c = { width: 300, height: 150 };
    const g = fakeContext(c);
    const own = new Proxy(g, {
      get: (o, k) => (k === 'fillText' ? (t) => written?.push(t) : o[k]),
      set: (o, k, v) => ((o[k] = v), true),
    });
    c.getContext = () => own;
    return c;
  },
};
const { Kit } = await import('../src/art/gl/kit.js');
const { marketWalls, putUp } = await import('../src/art/gl/buildings.js');
const { createDecals } = await import('../src/art/gl/decals.js');
const { structureSprite } = await import('../src/art/sprites.js');
const { boardOf } = await import('../src/art/plaques.js');
const { LANDS } = await import('../src/world/maps/index.js');
const { DONGHUANG_PLACES } = await import('../src/world/places.js');
const { useMap } = await import('../src/world/atlas.js');
const { stream } = await import('../src/core/rng.js');
const { heightAt } = await import('../src/world/height.js');
await document.fonts.ready;

const MAPS = [['donghuang', DONGHUANG_PLACES.STRUCTURES], ...LANDS.map((m) => [m.id, m.places.STRUCTURES])];
const where = (map, st) => `${map} ${st.sprite} ${st.x},${st.y}`;

/** A house put up in the round view: its walls and roofs (triangles), its boards (words and corners), every piece of the sheet it asked for. */
function build(st, i) {
  const kit = new Kit();
  kit.at(0, 0, 0, 0);
  const dc = createDecals();
  const boards = [];
  const rects = [];
  const sheet = new Proxy(dc, {
    get: (o, k) => (typeof o[k] !== 'function' ? o[k] : (...a) => {
      const r = o[k](...a);
      rects.push(r);
      return k === 'plaque' ? Object.assign([...r], { words: typeof a[0] === 'function' ? a[0]() : a[0] }) : r;
    }),
  });
  const card = kit.card.bind(kit);
  kit.card = (rect, a, b, c, d, glow) => {
    if (rect.words !== undefined) boards.push({ words: rect.words, at: [a, b, c, d].map((p) => kit.tp(p)) });
    card(rect, a, b, c, d, glow);
  };
  const up = putUp(kit, sheet, st, stream(i + 1));
  const A = kit.P.a;
  const solid = [];
  for (let k = 0; up && k < kit.P.n; k += 9) solid.push([0, 3, 6].map((o) => [A[k + o], A[k + o + 1], A[k + o + 2]]));
  return { boards, solid, rects };
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Does this triangle stand in the way from o towards `to`? */
function inTheWay([a, b, c], o, to) {
  const [e, f] = [sub(b, a), sub(c, a)];
  const p = cross(to, f);
  const det = dot(e, p);
  if (Math.abs(det) < 1e-9) return false;
  const s = sub(o, a);
  const u = dot(s, p) / det;
  if (u < 0 || u > 1) return false;
  const q = cross(s, e);
  const v = dot(to, q) / det;
  return v >= 0 && u + v <= 1 && dot(f, q) / det > 0.6;
}

/** How much of a board can be seen, looking down on it at so many degrees from the south (0…1). */
function seen(board, solid, degrees) {
  const r = (degrees * Math.PI) / 180;
  const to = [0, Math.sin(r), Math.cos(r)];
  const [a, b, , d] = board.at;
  let n = 0;
  let open = 0;
  for (let u = 0.08; u < 1; u += 0.12) {
    for (let v = 0.1; v < 1; v += 0.2) {
      const o = a.map((k, i) => k + (b[i] - k) * u + (d[i] - k) * v);
      n += 1;
      if (!solid.some((t) => inTheWay(t, o, to))) open += 1;
    }
  }
  return open / n;
}

test('every board can be read from where the camera stands, near or far, on every map', () => {
  let n = 0;
  for (const [map, houses] of MAPS) {
    houses.forEach((st, i) => {
      const { boards, solid } = build(st, i);
      // (a 牌坊 has one on its back as well, for whoever comes from the other side)
      for (const b of boards.filter((x) => x.at[1][0] > x.at[0][0])) {
        n += 1;
        for (const at of [38, 46]) assert.ok(seen(b, solid, at) > 0.9, `${where(map, st)} 「${b.words}」: ${Math.round(seen(b, solid, at) * 100)} % of it from ${at}°`);
        // large enough to read: as tall as a fifth of a person, and wide enough for its words
        const tall = Math.hypot(...sub(b.at[3], b.at[0]));
        const wide = Math.hypot(...sub(b.at[1], b.at[0]));
        assert.ok(tall >= 7 && wide >= [...b.words].length * tall * 0.75, `${where(map, st)} 「${b.words}」: ${wide.toFixed(0)}×${tall.toFixed(0)}`);
      }
    });
  }
  assert.ok(n > 60, `${n} boards`);
});

/** What is 東荒's own, and was painted on the houses of every other land. */
const OWN = ['青雲殿', '青雲', '聚寶閣', '狐仙廟', '清虛觀', '回春堂', '百草堂', '丹坊', '茶館'];

test('a house bears its own name, the same in both views; nobody else\'s', () => {
  for (const [map, houses] of MAPS) {
    useMap(map);
    houses.forEach((st, i) => {
      const words = boardOf(st);
      const round = build(st, i).boards;
      assert.deepEqual([...new Set(round.map((b) => b.words))], round.length ? [words] : [], where(map, st));
      written = [];
      structureSprite(st, i, 'summer');
      const flat = written.filter((t) => t.length > 1 || t === words);
      written = null;
      if (round.length) assert.ok(flat.includes(words), `${where(map, st)}: 「${words}」 in the round view, 「${flat.join(' ')}」 in the flat one`);
      if (map !== 'donghuang') for (const t of [words, ...flat]) assert.ok(!OWN.includes(t), `${where(map, st)}: 「${t}」`);
    });
  }
  useMap('donghuang');
  const over = (map, sprite) => MAPS.find(([id]) => id === map)[1].filter((st) => st.sprite === sprite).map(boardOf);
  assert.deepEqual(over('donghuang', 'bighall'), ['青雲殿']);
  assert.deepEqual(over('zhongzhou', 'bighall'), ['城主府', '天劍殿']);
  assert.deepEqual(over('tianyan', 'bighall'), ['京兆府', '太極殿']);
  assert.deepEqual(over('wuhai', 'shrine'), ['龍王廟']);
  assert.deepEqual(over('tianyan', 'auction'), ['天衍拍賣行']);
});

test('what one walks through is open: nothing stands in a gateway, and nobody knocks his head', () => {
  let n = 0;
  for (const [map, houses] of MAPS) {
    houses.forEach((st, i) => {
      if (st.block !== false || !['tower', 'paifang', 'torii'].includes(st.sprite) || (st.sprite === 'tower' && !st.look)) return;
      n += 1;
      const { solid } = build(st, i);
      for (const x of [-9, 0, 9]) {
        for (const y of [8, 24, 41]) assert.ok(!solid.some((t) => inTheWay(t, [x, y, -120], [0, 0, 1])), `${where(map, st)}: something at ${x}, ${y} up`);
      }
    });
  }
  assert.ok(n > 8, `${n} gates`);
  // the palace's own: a tower over a deep gateway, the founder's hand on its board
  const wumen = MAPS.find(([id]) => id === 'tianyan')[1].find((st) => st.sprite === 'tower' && st.x === 2700 && st.y === 2040);
  const { boards, solid } = build(wumen, 0);
  assert.deepEqual(boards.map((b) => b.words), ['天衍']);
  const high = Math.max(...solid.flat().map((p) => p[1]));
  assert.ok(high > 75 && high < 110, `${high} high`);
});

test('the gates of the walled cities are high enough to walk through, and nothing stands in them', () => {
  let n = 0;
  for (const [map, houses] of MAPS) {
    useMap(map);
    const kit = new Kit();
    marketWalls(kit, new Proxy({}, { get: () => () => [0, 0, 1, 1] }));
    const A = kit.P.a;
    const solid = [];
    for (let k = 0; k < kit.P.n; k += 9) solid.push([0, 3, 6].map((o) => [A[k + o], A[k + o + 1], A[k + o + 2]]));
    // (where the flat view has a tower over each gate)
    for (const st of houses.filter((x) => x.sprite === 'tower' && x.block === false && !x.look)) {
      n += 1;
      assert.equal(putUp(new Kit(), createDecals(), st, stream(1)), false, `${where(map, st)}: the wall has a tower of its own there`);
      const side = Math.min(...houses.filter((x) => x.sprite === 'tower' && x.block === false).map((x) => x.x)) === st.x || Math.max(...houses.filter((x) => x.sprite === 'tower' && x.block === false).map((x) => x.x)) === st.x;
      const ground = heightAt(st.x, st.y);
      for (const u of [-9, 0, 9]) {
        for (const y of [8, 24, 41]) {
          const from = side ? [st.x - 70, ground + y, st.y + u] : [st.x + u, ground + y, st.y - 70];
          const hits = solid.filter((t) => inTheWay(t, from, side ? [1, 0, 0] : [0, 0, 1]) && t.every((p) => Math.hypot(p[0] - st.x, p[2] - st.y) < 130));
          assert.equal(hits.length, 0, `${where(map, st)}: something in the gate, ${y} up`);
        }
      }
    }
  }
  useMap('donghuang');
  assert.ok(n >= 12, `${n} gates`);
});

test('all the boards, doors and windows of a land fit on the one sheet they are painted on', () => {
  for (const [map, houses] of MAPS) {
    const dc = createDecals();
    const kit = new Kit();
    let low = 1;
    const sheet = new Proxy(dc, { get: (o, k) => (typeof o[k] !== 'function' ? o[k] : (...a) => { const r = o[k](...a); low = Math.min(low, r[1]); return r; }) });
    houses.forEach((st, i) => putUp(kit, sheet, st, stream(i + 1)));
    assert.ok(low >= 0.1, `${map}: ${(low * 100).toFixed(0)} % of the sheet left`);
  }
});
