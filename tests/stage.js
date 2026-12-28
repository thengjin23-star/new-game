// A fight as the round view shows it, worked out frame by frame without a graphics card to paint it (round.test.js, foxlook.test.js).
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { heightAt } from '../src/world/height.js';
import { LOOKS } from '../src/art/figures.js';
import * as THREE from '../src/art/gl/three.js';
import { createEnv } from '../src/art/gl/env.js';
import { createFigures } from '../src/art/gl/figure.js';
import { createPeople } from '../src/art/gl/people.js';
import { createCreatures } from '../src/art/gl/creatures.js';
import { createSpells } from '../src/art/gl/spells.js';

export const DT = 1 / 20;

/** A stage: the world as it is about you, with whoever is on it posed and lit as they are for a frame. */
export function stage(s) {
  const env = createEnv();
  const figs = createFigures(env);
  const people = createPeople(figs);
  const beasts = createCreatures(figs, heightAt);
  const spells = createSpells(env, { topOf: (b) => (b.R.person ? null : beasts.topOf(b.kind, b)) });
  const camera = new THREE.PerspectiveCamera(33, 2, 10, 4000);
  const look = { uBlinding: { value: 0 }, uWaves: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) } };
  let t = 0;
  const numbers = (what, name) => {
    for (const mesh of what) for (const a of Object.values(mesh.geometry?.attributes || {})) {
      if (!a.isInstancedBufferAttribute) continue;
      const n = (mesh.count ?? mesh.geometry.instanceCount ?? 0) * a.itemSize;
      if (Number.isFinite(n)) for (let i = 0; i < Math.min(n, a.array.length); i++) if (!Number.isFinite(a.array[i])) assert.fail(`${name}: no number is handed to the painter`);
    }
  };
  return {
    figs, people, beasts,
    frame(name, dt = DT) {
      const C = CB.combatOf(s);
      const w = s.world;
      t += dt;
      camera.position.set(w.x, 420, w.y + 400);
      camera.lookAt(w.x, 0, w.y);
      camera.updateMatrixWorld();
      figs.begin(true);
      people.begin();
      beasts.begin();
      const clock = { t, dt, now: C.t, wind: 0.2 };
      for (const b of CB.beastsInWorld(s, 900)) (b.R.person ? people : beasts.has(b.kind) ? beasts : { foe() {} }).foe(b, heightAt(b.x, b.y), w, clock);
      const me = C.me;
      const near = CB.beastsInWorld(s, 900).find((b) => b.aggro);
      const you = { x: w.x, y: w.y, ground: heightAt(w.x, w.y), lift: E.liftOf(s), moving: false, sit: false, me, ready: C.on, weapon: s.player.weapon, target: near ? [near.x, near.y] : null, face: 1, alpha: 1, at: heightAt };
      people.you(LOOKS.player, you, clock);
      if (me?.trail?.length) people.wake(LOOKS.player, you, clock);
      if (me?.faxiang) people.giant(LOOKS.player, you, 0.6, clock);
      figs.end();
      spells.frame({ s, C, camera, dt, dark: 0.4, ground: heightAt, wet: () => false, shed: () => {}, lift: 0, much: 1, nature: beasts.lit, seat: figs.at });
      spells.look(look, (x, h, y) => [x / 900, (h + y) / 900], 1 / 400);
      numbers(figs.group.children, name);
      numbers(spells.group.children, name);
    },
  };
}
