// (3.0.6) The paintings made beforehand: whose is whose, that each is there and its measures hold together, who keeps which shop,
// and what the service worker does with them.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { HEADS, PAINTED, headAt, pictureOf, pictureOfInk, pictureOfLook, pictureOfStranger, pictureOfYou } from '../src/art/portrait/gallery.js';
import { LOOSE } from '../src/art/portrait/stage.js';
import { CARD, createPainting, lightAt } from '../src/art/portrait/painting.js';
import { SITTERS, heroSitter, knownSitter, sitterOf } from '../src/art/portrait/sitters.js';
import { picture, pictured, warm } from '../src/art/pictures.js';
import { TITLE } from '../src/art/titlepic.js';
import { KEEPERS, keeperOf } from '../src/world/speakers.js';
import { SHOPS } from '../src/content/items.js';
import { NAMED } from '../src/world/npcs.js';
import { REALMS } from '../src/core/cultivation.js';
import { fresh } from './helpers.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const has = (f) => existsSync(join(root, 'assets', f));

test('every painting is there, and no file lies about that nobody is painted in', () => {
  const files = new Set(readdirSync(join(root, 'assets/faces')));
  const named = new Set([HEADS.file, ...Object.values(PAINTED).map((p) => p.file)]);
  for (const f of named) assert.ok(files.has(f), `${f} is missing`);
  for (const f of files) assert.ok(named.has(f), `${f} is nobody's`);
  for (const f of [TITLE.pic, TITLE.map]) assert.ok(has(f), f);
});

test('the measures of every face: numbers all, inside the sheet, the right way round', () => {
  for (const [key, p] of Object.entries(PAINTED)) {
    const flat = [p.eyes, p.brows, p.mouth, p.corners, p.head, p.chin, p.nose, p.yaw, p.loose || []].flat(3);
    assert.ok(flat.every(Number.isFinite), `${key}: not a number`);
    assert.deepEqual([p.eyes.length, p.eyes[0].length, p.eyes[1].length, p.brows.length, p.brows[0].length, p.brows[1].length], [2, 12, 12, 2, 6, 6], key);
    assert.deepEqual([p.mouth.length, p.corners.length, p.head.length, p.chin.length, p.nose.length], [21, 4, 4, 2, 2], key);
    const [hx, hy, hw, hh] = p.head;
    assert.ok(hw > 45 && hw < 120 && hh > 60 && hh < 170, `${key}: a head of ${hw} by ${hh}`);
    for (const [x, y] of [...p.eyes, p.mouth, p.nose, p.chin]) {
      assert.ok(x > 40 && x < 290 && y > 20 && y < 300, `${key}: something of the face at ${x}, ${y}`);
      assert.ok(Math.hypot(x - hx, y - hy) < hh, `${key}: outside the head`);
    }
    for (const e of p.eyes) assert.ok(e[1] < p.mouth[1] && e[1] > hy - hh, `${key}: eyes under the mouth`);
    assert.ok(p.eyes[0][0] < p.eyes[1][0], `${key}: the eyes the wrong way round`);
    assert.ok(p.chin[1] > p.mouth[1], `${key}: no chin`);
    assert.ok((p.loose || []).length <= LOOSE, `${key}: too much hangs loose`);
    assert.ok(headAt(key), key);
    // (who can go grey has the lines of old age beside the map of the hair, and they belong on the face)
    assert.equal(!!p.old, !!p.hair, key);
    if (p.old) assert.ok(Math.abs(p.old[0] + 56 - hx) < 22 && Math.abs(p.old[1] + 60 - hy) < 30, `${key}: the lines of ${p.old} on a head at ${hx}, ${hy}`);
  }
  assert.equal(headAt('nobody'), null);
  const last = headAt(Object.keys(PAINTED).at(-1));
  assert.ok(last[0] + HEADS.size <= HEADS.size * HEADS.cols);
});

test('everyone who has a name has a painting; so have you, whoever you are, at every step', () => {
  for (const id of Object.keys(NAMED)) assert.ok(pictureOf(id, 30), id);
  for (let r = 0; r < REALMS.length; r++) {
    for (const fem of [false, true]) {
      assert.ok(pictureOfYou(r, fem), `${r} ${fem}`);
      assert.ok(pictureOfInk(r, fem).ink > 0.5);
    }
  }
  assert.notEqual(pictureOfYou(0, false).key, pictureOfYou(0, true).key);
  assert.equal(pictureOf('nobody'), null);
});

test('王二 is a boy, and then a man; his hair goes with the years', () => {
  assert.equal(pictureOf('wang_er', 17).key, 'wang_er');
  assert.equal(pictureOf('wang_er', 40).key, 'wang_er_man');
  const s = fresh(5);
  assert.equal(knownSitter(s, 'wang_er').pic.key, 'wang_er');
  s.day += 360 * 45;
  const old = knownSitter(s, 'wang_er').pic;
  assert.equal(old.key, 'wang_er_man');
  assert.ok(old.grey > 0.4, String(old.grey));
  // (a cultivator does not)
  s.npcs.lin_chen.realm = 3;
  assert.equal(knownSitter(s, 'lin_chen').pic.grey, 0);
});

test('the ones of no name: asked for, each look answers, with a painting or without; two of a calling need not dress alike', () => {
  for (const look of Object.keys(SITTERS)) {
    const p = pictureOfLook(look, 'a');
    assert.ok(p === null || (PAINTED[p.key] && p.file.startsWith('faces/')), look);
  }
  assert.equal(pictureOfLook('villager'), null, 'the one in the straw hat is 王二');
  const dyes = new Set(Array.from({ length: 40 }, (_, i) => String(pictureOfLook('guard', `k${i}`).dye)));
  assert.ok(dyes.size > 3);
  assert.equal(String(pictureOfLook('guard', 'x').dye), String(pictureOfLook('guard', 'x').dye));
  for (const role of ['sanxiu', 'robber', 'merchant', 'disciple', 'hunter', 'doctor']) {
    for (const gender of ['男', '女']) {
      for (let i = 0; i < 12; i++) {
        const p = pictureOfStranger({ id: `p${i}`, name: `某${i}`, role, gender }, i % 2 === 0);
        assert.ok(p === null || PAINTED[p.key], `${role} ${gender}`);
      }
    }
  }
});

test('sitters carry their painting along, and the drawn one stays behind it', () => {
  const s = fresh(5);
  const me = heroSitter(s);
  assert.equal(me.pic.key, `hero_m${s.player.realm}`);
  assert.ok(me.L && me.F, 'the brushes can still draw them');
  s.player.gender = '女';
  assert.equal(heroSitter(s).pic.key, `hero_f${s.player.realm}`);
  assert.equal(sitterOf(s, { look: 'ink_you' }).pic.key, `hero_f${s.player.realm}`);
  assert.ok(sitterOf(s, { look: 'boatman' }).pic);
  // in their sickbed, at their wedding
  assert.equal(sitterOf(s, { id: 'wang_er', dressed: 'groom' }).pic.key, 'groom');
  assert.equal(sitterOf(s, { id: 'wang_er', dressed: 'abed' }).pic.key, 'wang_er_bed');
  assert.equal(sitterOf(s, { id: 'song_he', dressed: 'abed' }).pic.key, 'song_he_bed');
  assert.equal(pictureOf('zhao_hu', 40, 0, 'abed'), null);
});

test('behind every counter stands someone', () => {
  const s = fresh(5);
  for (const shop of Object.keys(SHOPS)) {
    assert.ok(shop in KEEPERS, `${shop} has no keeper`);
    const sp = keeperOf(s, shop);
    assert.ok(sp && sitterOf(s, sp), shop);
    // (whoever the page says keeps it, if it is someone with a name)
    const said = Object.entries(NAMED).find(([, n]) => n.name === SHOPS[shop].keeper);
    assert.equal(sp.id ?? null, said ? said[0] : null, `${shop}: ${SHOPS[shop].keeper}`);
  }
  s.npcs.a_luo.alive = false;
  assert.equal(keeperOf(s, 'qingzhu'), null);
  assert.equal(keeperOf(s, 'nowhere'), null);
});

test('no page, no pictures: nothing is fetched and nothing breaks', async () => {
  assert.equal(picture('faces/x.webp').state, 'none');
  assert.equal(await pictured('faces/x.webp'), null);
  warm('faces/x.webp');
  const p = createPainting({ replaceChildren() {} });
  assert.equal(p.state(null), 'none');
  assert.equal(p.state(pictureOf('lin_chen')), 'none');
  assert.equal(p.draw(pictureOf('lin_chen'), { t: 0 }), false);
  assert.deepEqual([CARD.w, CARD.h], [330, 372]);
});

test('the light of the hour: as they were painted by day, blue at night with a lamp to one side, and never a jump', () => {
  assert.deepEqual(lightAt(12).tone, [1, 1, 1]);
  assert.equal(lightAt(12).rim[3], 0);
  const night = lightAt(23);
  assert.ok(night.tone[0] < night.tone[2] && night.rim[3] > 0.3);
  let before = lightAt(0);
  for (let h = 0.05; h <= 24.001; h += 0.05) {
    const now = lightAt(h);
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(now.tone[i] - before.tone[i]) < 0.09, `at ${h.toFixed(2)}`);
    before = now;
  }
});

test('precache.json holds the title painting and none of the portraits; pictures.json holds them all', () => {
  const pre = JSON.parse(readFileSync(join(root, 'precache.json'), 'utf8'));
  const pics = JSON.parse(readFileSync(join(root, 'pictures.json'), 'utf8'));
  assert.ok(pre.includes(`./assets/${TITLE.pic}`) && pre.includes(`./assets/${TITLE.map}`));
  assert.ok(!pre.some((f) => f.includes('/faces/')));
  assert.deepEqual([...pics].sort(), readdirSync(join(root, 'assets/faces')).map((f) => `./assets/faces/${f}`).sort());
});

/** A service worker's surroundings, as small as they can be. */
function worker(files, { down = false } = {}) {
  const on = {};
  const stores = new Map();
  const asked = [];
  const abs = (u) => new URL(typeof u === 'string' ? u : u.url, 'https://x.test/game/').href;
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return {
      match: async (r) => m.get(abs(r)),
      put: async (r, res) => void m.set(abs(r), res),
      delete: async (r) => m.delete(abs(r)),
      keys: async () => [...m.keys()].map((url) => ({ url })),
      addAll: async (list) => list.forEach((f) => m.set(abs(f), { ok: true })),
    };
  };
  const net = { down };
  const box = {
    self: { addEventListener: (k, f) => (on[k] = f), registration: { scope: 'https://x.test/game/' }, location: { origin: 'https://x.test' }, skipWaiting: async () => {}, clients: { claim: async () => {} } },
    caches: { open, keys: async () => [...stores.keys()], delete: async (k) => stores.delete(k) },
    fetch: async (r) => {
      asked.push(abs(r));
      if (net.down) throw new TypeError('Failed to fetch');
      const f = abs(r).slice('https://x.test/game/'.length);
      return { ok: f === 'pictures.json' || files.includes(`./${f}`), url: abs(r), json: async () => files, clone() { return this; } };
    },
  };
  new Function('self', 'caches', 'fetch', 'URL', readFileSync(join(root, 'sw.js'), 'utf8'))(box.self, box.caches, box.fetch, URL);
  const fire = async (type, ev = {}) => {
    const waits = [];
    let answer;
    on[type]({ waitUntil: (p) => waits.push(p), respondWith: (p) => (answer = p), ...ev });
    const res = await answer;
    await Promise.all(waits);
    return res;
  };
  return { fire, stores, asked, net, get: (f) => fire('fetch', { request: { method: 'GET', url: abs(f), mode: 'cors' } }) };
}

test('the service worker keeps each portrait once, gathers the rest when told, and lets go of what is no longer painted', async () => {
  const files = ['./assets/faces/a-1111.webp', './assets/faces/b-2222.webp', './assets/faces/c-3333.webp'];
  const w = worker(files);
  assert.ok((await w.get(files[0])).ok);
  assert.ok((await w.get(files[0])).ok);
  assert.equal(w.asked.length, 1, 'the second time it is there');
  (await w.stores.get('yijie-pictures')).set('https://x.test/game/assets/faces/old-9999.webp', { ok: true });
  await w.fire('message', { data: 'something else' });
  assert.equal(w.asked.length, 1);
  await w.fire('message', { data: 'pictures' });
  assert.deepEqual([...w.stores.get('yijie-pictures').keys()].map((u) => u.split('/').pop()).sort(), ['a-1111.webp', 'b-2222.webp', 'c-3333.webp']);
  assert.equal(w.asked.length, 4, 'the list, and the two that were not there');
  // a new version: the old shell goes, the pictures stay
  w.stores.set('yijie-v1', new Map());
  await w.fire('activate');
  assert.ok(!w.stores.has('yijie-v1') && w.stores.has('yijie-pictures'));
  // no network: what is kept is shown all the same
  w.net.down = true;
  assert.ok((await w.get(files[2])).ok);
  await w.fire('message', { data: 'pictures' });
});

test('a picture that cannot be had: one that is missing holds up no other; with no network nothing is asked for a while', async () => {
  const kept = ['window', 'Image', 'fetch', 'location'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  const put = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  const asked = [];
  let net = true;
  put('window', globalThis);
  put('location', { protocol: 'https:' });
  put('Image', class { async decode() { if (!net || !this.src) throw new Error('no picture'); } });
  put('fetch', async (url) => {
    asked.push(url);
    if (!net) throw new TypeError('Failed to fetch');
    return url.includes('gone') ? { ok: false, status: 404 } : { ok: true, blob: async () => new Blob(['x']) };
  });
  try {
    const { picture, pictured, forgetPictures } = await import('../src/art/pictures.js');
    forgetPictures();
    assert.equal(picture('faces/gone.webp').state, 'wait');
    assert.equal(await pictured('faces/gone.webp'), null, 'it is not there');
    assert.equal(picture('faces/gone.webp').state, 'none', '…and is known not to be');
    assert.ok(await pictured('faces/one.webp'), 'the next one comes all the same');
    assert.equal(picture('faces/one.webp').state, 'here');
    const n = asked.length;
    await pictured('faces/gone.webp');
    assert.equal(asked.length, n, 'it is not asked for again at once');
    net = false;
    assert.equal(await pictured('faces/two.webp'), null);
    assert.equal(asked.filter((u) => u.includes('two')).length, 2, 'a second try, in case it was only a hiccup');
    assert.equal(picture('faces/three.webp').state, 'none', 'no network: the next is not even asked for');
    assert.equal(asked.filter((u) => u.includes('three')).length, 0);
    assert.equal(picture('faces/one.webp').state, 'here', 'what is there stays');
    forgetPictures();
  } finally {
    for (const [k, d] of kept) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k];
  }
});
