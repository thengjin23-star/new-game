// (3.0.5) The light over the picture. From 3.0.1 to 3.0.4, a game opened at dusk, by night in 天傾 or inside the pillar showed
// an empty grey: nothing casts a shadow at such an hour, so none had been taken, and GL draws nothing that asks an empty one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createEnv } from '../src/art/gl/env.js';
import { createShadow } from '../src/art/gl/shadow.js';
import { toneOf, LANDS } from '../src/art/gl/tones.js';
import { WEATHER } from '../src/world/weather.js';
import { MAPS } from '../src/world/atlas.js';
import { withCanvas } from './canvas.js';

test('the shadows have a picture from the first, and again after the GPU was taken away', () => withCanvas(() => {
  let drawn = 0;
  const renderer = { getRenderTarget: () => null, setRenderTarget() {}, render() { drawn += 1; } };
  const env = createEnv();
  env.setLight(12, 0, 'summer');
  const sh = createShadow(renderer, env, 64);
  const corners = [[0, 0, 0], [2400, 0, 0], [0, 0, 1800], [2400, 60, 1800]];
  assert.equal(sh.ready, false);
  sh.render(corners);
  assert.equal(sh.ready, true);
  assert.equal(drawn, 1);
  sh.render(corners);
  assert.equal(drawn, 1, 'what is held will do');
  sh.lost();
  assert.equal(sh.ready, false);
  sh.render(corners);
  assert.equal(drawn, 2);
  // and the world asks for it whether or not there is a shadow to be seen
  const world = fs.readFileSync(new URL('../src/art/world3d.js', import.meta.url), 'utf8');
  assert.match(world, /\|\| !shadow\.ready\) shadow\.render\(/);
  assert.match(world, /webglcontextrestored[\s\S]{0,120}shadow\?\.lost\(\)/);
}));

test('every land has a wash of its own, and no hour or weather makes it garish', () => {
  const ids = Object.keys(MAPS);
  for (const id of ids) assert.ok(LANDS[id], `${id} has none`);
  for (const id of ids) {
    for (let h = 0; h < 24; h += 0.5) {
      for (const sky of [null, ...Object.values(WEATHER)]) {
        for (const dark of [0, 0.5, 1]) {
          const t = toneOf(id, h, dark, sky);
          for (const v of [...t.shade, ...t.light]) assert.ok(v > 0.77 && v < 1.23, `${id} ${h} ${v}`);
          assert.ok(t.contrast >= 0.98 && t.contrast <= 1.14, `${id} ${h} contrast ${t.contrast}`);
          assert.ok(t.colour >= 0.78 && t.colour <= 1.22, `${id} ${h} colour ${t.colour}`);
        }
      }
    }
  }
});
