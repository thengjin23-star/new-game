// The world in three dimensions: the same painted land, now with height.
// Mountains stand, valleys sink, water lies in its bed, buildings have
// walls and roofs, and the people and trees are painted cards standing on
// the ground. The camera follows you from above and a little behind.
// It offers the same controls as the flat map (worldview.js), which stays
// as the fallback where WebGL is not to be had.

import * as THREE from './gl/three.js';
import { WORLD_W, WORLD_H, CELL, COLS, ROWS, T } from '../world/geo.js';
import { world, hash2 } from '../world/terrain.js';
import { POIS, STRUCTURES } from '../world/places.js';
import { VALLEY, LAKES } from '../world/geo.js';
import { NODES, mapOf } from '../world/map.js';
import { heightAt, waterAt, seatOf, LEVEL } from '../world/height.js';
import { maiOf } from '../world/maiwang.js';
import { drawMai } from './maiwang.js';
import { LYING } from './laoyuan.js';
import { SEA_REGION, EDGE_RIVER, LAMP, SKY, POCKETS } from '../world/geo.js';
import { awayFrom, lightOf, eyeLid } from '../world/candle.js';
import { hasLamp } from '../world/dark.js';
import { riverBackwards } from '../world/ferryman.js';
import { riverDrift } from './riverdrift.js';
import { tideAt, COVERS, sunkCovers } from '../world/tide.js';

/** (2.0) How far the sea rises from low water to high (world units). */
const TIDE_SWING = 6;
import { moodOf } from './moods.js';
import { mapId, seasonLook } from '../world/atlas.js';
import { fogOf } from '../world/fog.js';
import * as E from '../world/explore.js';
import { createEnv } from './gl/env.js';
import { createTerrain } from './gl/terrain.js';
import { createCards } from './gl/cards.js';
import { createDecor } from './gl/decor.js';
import { createWater } from './gl/water.js';
import { createClouds } from './gl/clouds.js';
import { createBuildings, upOn } from './gl/buildings.js';
import { createGlows } from './gl/glows.js';
import { createPipeline, canPipe } from './gl/pipeline.js';
import { toneOf } from './gl/tones.js';
import { createShadow } from './gl/shadow.js';
import { createLamps } from './gl/lamps.js';
import { createGrass, meadowMap, groundKinds } from './gl/grass.js';
import { createMirror, IN_WATER } from './gl/mirror.js';
import { createAir } from './gl/air.js';
import { createFigures } from './gl/figure.js';
import { createPeople } from './gl/people.js';
import { createCreatures } from './gl/creatures.js';
import { createSpells } from './gl/spells.js';
import { sunkSamples, SUNK_FLOOR } from '../world/height.js';
import { drawPerson, aura, drawRide, drawGulls, LOOKS, FIGURE } from './figures.js';
import { heroLook, lookOfAge, folkLook, sceneLook } from './wardrobe.js';
import { backOf, crowdLooks, faceUs } from './facing.js';
import { readGates } from './plaques.js';
import { propSprite, SPRITE, PROP_LAMPS } from './sprites.js';
import { liveProp, isLive } from './skyprops.js';
import { drawEye, eyeSpot, skyLamps, bolts, drawBolt, hemHaze, EYE_W, EYE_H } from './skylive.js';
import { makeParticles, drawParticles } from './ink.js';
import { seasonOf } from '../core/calendar.js';
import { asset } from './assets.js';
import { drawActor, drawBigBeast, drawPose, ownTime, poseOf, drawSpeech, LIVE_PROPS, drawSwordLight } from './scenery.js';
import { swordLights } from '../world/skylanes.js';
import * as CB from '../world/combat.js';
import { SHENTONG } from '../content/shentong.js';
import { paintBeast, paintHero, drawGroundMarks, drawCombatOverlay } from './combatfx.js';
import { stream } from '../core/rng.js';
import { fallOf, skyLight, drawSkyVeil } from './sky.js';
import { leanTo, roomFor } from './lean.js';
import { drawNames } from './labels.js';
import { arid, still, weatherNow } from '../world/weather.js';

const DEG = Math.PI / 180;
/**
 * (2.1) The big beasts too big for a card (32 either side of the foot, 58 up; measured over their poses, a little
 * room left for the squash of a blow gathering): drawn this much smaller into it, the card shown that much larger.
 */
const CARD_FIT = {
  wolf_king: 0.9, skeleton: 0.8, fire_tiger: 0.7, xuan_turtle: 0.65, lao_yuan: 0.4, gu_mother: 0.6, sand_jiao: 0.65, stone_general: 0.55,
  bailang_king: 0.8, ice_qilin: 0.9, star_beast: 0.8, yunmeng_jiao: 0.55, bixi: 0.45, baize: 0.85, xiezhi: 0.7,
  ghost_captain: 0.6, shen: 0.55, shen_ghost: 0.55, shark: 0.8, kui: 0.65, zhumo_big: 0.6, walk_tree: 0.6,
  // (3.0) 天傾's
  du_mu: 0.48, xing_hai: 0.72, shi_lei: 0.72, lei_mang: 0.85, lei_shou: 0.62,
};
const FONT = "'LXGW WenKai TC', 'Kaiti TC', 'STKaiti', 'BiauKai', serif";
const ZMIN = 0.45;
const ZMAX = 1.5;

/** Can this device draw the 3D world? */
export function canDraw3D() {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

export function createWorld3D(canvas, { onFrame, idle, quality = 'high', onSlow = null, onBroken = null } = {}) {
  // (the rich picture is drawn into one of its own and smoothed there: gl/pipeline.js)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality === 'low' && (window.devicePixelRatio || 1) < 1.8, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0xe9e5d4, 1);

  // labels, marks and weather are drawn flat on a canvas laid over the world
  const overlay = document.createElement('canvas');
  overlay.className = 'world-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  canvas.after(overlay);
  const octx = overlay.getContext('2d');

  const env = createEnv();
  // (3.1) the rich picture (精細): shadows, lamplight, what shines and what is soft; the lighter one (省電): none of it
  const able = canPipe(renderer);
  const rich = () => q === 'high' && able;
  let q = quality;
  env.setFx(rich());
  env.u.uFine.value = quality === 'low' ? 0 : 1;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 30, 9000);
  const terrain = createTerrain(renderer, env);
  scene.add(terrain.group);
  terrain.rich = rich();
  const water = createWater(env);
  scene.add(water.group);
  const buildings = createBuildings(env);
  scene.add(buildings.group);
  const decor = createDecor(env);
  scene.add(decor.mesh);
  const clouds = createClouds(env);
  scene.add(clouds.group);
  if (quality === 'low') clouds.group.children.forEach((m, n) => (m.visible = n === 0));
  const cards = createCards(env, renderer, { res: rich() ? 3 : 2, max: 128 });
  scene.add(cards.mesh, cards.ghost, cards.cast);
  const glows = createGlows(env);
  scene.add(glows.lights.mesh, glows.mists.mesh, glows.shadows.mesh, glows.pools.mesh);
  const mood = { tint: [0, 0, 0], amount: 0, dim: 1, sun: 1 };
  let pipe = null;
  let shadow = null;
  let lamps = null;
  let grass = null;
  let mirror = null;
  let air = null;
  let figs = null;
  let people = null;
  let beasts = null;
  let spells = null;

  /** What the rich picture needs, made when it is first wanted. */
  function enrich() {
    if (!rich() || pipe) return;
    pipe = createPipeline(renderer);
    lamps = createLamps(renderer, env);
    shadow = createShadow(renderer, env, 2048);
    const land = shadow.solid(sunkSamples() ? { SUNK: SUNK_FLOOR.toFixed(1) } : {});
    for (const tl of terrain.tiles) shadow.add(tl.mesh.geometry, land, true);
    const wall = shadow.solid();
    for (const g of buildings.solid) shadow.add(g, wall, true);
    shadow.add(decor.geo, shadow.card(decor.atlas, { leaves: true }));
    env.u.uMeadow.value = meadowMap();
    env.u.uKinds.value = groundKinds();
    grass = createGrass(env, terrain.whole, env.u.uMeadow.value);
    scene.add(grass.mesh);
    mirror = createMirror(renderer, env);
    // (people in the round: gl/figure.js; in the lighter picture, and on the flat map, they stay painted cards)
    figs = createFigures(env);
    scene.add(figs.group);
    people = createPeople(figs);
    beasts = createCreatures(figs, heightAt);
    // (how high something in the round stands: a painted one is drawn taller, to be seen from above)
    spells = createSpells(env, { still: reduce, topOf: (b) => (b.R.person ? null : beasts.topOf(b.kind, b)) });
    scene.add(spells.group);
    if (!reduce) {
      air = createAir(env);
      scene.add(air.group);
    }
    cards.cast.visible = true;
    decor.mesh.layers.enable(IN_WATER);
    cards.mesh.layers.enable(IN_WATER);
  }
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  enrich();

  // when the phone takes the GPU away and gives it back, the cards are painted again
  canvas.addEventListener('webglcontextrestored', () => {
    cards.reset();
    shadow?.lost();
    asked = 0;
  });
  let s = null;
  let W = 1;
  let H = 1;
  let dpr = 1;
  let zoom = 1.05;
  let season = 'spring';
  let raf = 0;
  let running = false;
  let last = 0;
  let t = 0;
  let lastDraw = 0;
  let highlight = null;
  let tapMark = null;
  let lastPos = null;
  let vel = { x: 0, y: 0 };
  const focus = { x: 1360, y: 2740, h: 0 };
  let fogFor = null;
  let particles = [];
  let particleKind = null;
  let grain = null;
  const ray = new THREE.Raycaster();
  const v3 = new THREE.Vector3();

  let slowT = 0;
  let frameEMA = 16;
  // (3.1) how fine the rich picture is drawn (1: every point of the screen): coarser, a step at a time, on a device that
  // cannot keep up — before anything of it is given up (pace)
  const STEPS = [1, 0.84, 0.7, 0.58];
  let step = 0;
  let scale = 1;
  let tooFine = -1; // the finest step found too much for it
  let before = 0; // how long a frame took, a step ago
  let useless = 0;
  let calm = 0;

  function resize() {
    // (the canvas's own size: the page may be turned a quarter round on the screen)
    W = Math.max(1, canvas.clientWidth);
    H = Math.max(1, canvas.clientHeight);
    dpr = q === 'low' ? 1 : Math.min(2, window.devicePixelRatio || 1);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    // (each point looked at four times over: a figure is small on a phone, and its line must not break into steps)
    pipe?.resize(W * dpr * scale, H * dpr * scale, 4);
    mirror?.resize(...pipe.size);
    overlay.width = Math.round(W * dpr);
    overlay.height = Math.round(H * dpr);
    camera.aspect = W / H;
    camera.fov = fovFor(H);
    camera.updateProjectionMatrix();
    particles = [];
    particleKind = null;
  }

  // ── the camera ──

  /**
   * How much the camera takes in, top to bottom. (3.1) The same on any screen — near things larger, far ones smaller,
   * as on a stage; how far back it stands goes by the height of the screen instead, so a figure is still the same size
   * on a phone held sideways (short, wide) as upright or on a desk.
   */
  const FOV = 33;
  function fovFor() {
    return FOV;
  }

  /** How far back the eye stands: at your distance, one step of the world is `zoom` points of the screen. */
  function distance() {
    return H / (2 * zoom * Math.tan((FOV / 2) * DEG));
  }

  function pitch() {
    const k = (zoom - ZMIN) / (ZMAX - ZMIN);
    return (47 - 13 * k + tip) * DEG;
  }

  // (3.1) a hill between you and the eye: the eye goes up until it sees over it
  // (and in a wood it goes up a little, to look down between the crowns)
  let tip = 0;
  function overTheHill(dt, snap) {
    const p0 = pitch() / DEG - tip;
    const dist = distance();
    let need = 9 * wooded(focus.x, focus.y);
    for (; need < 22; need += 3) {
      const a = (p0 + need) * DEG;
      let clear = true;
      for (let k = 60; k < Math.min(dist, 1100) && clear; k += 40) {
        const y = focus.h + 26 + Math.sin(a) * k;
        if (heightAt(focus.x, focus.y + Math.cos(a) * k) > y) clear = false;
      }
      if (clear) break;
    }
    tip += (need - tip) * (snap ? 1 : 1 - Math.exp(-dt * 2.5));
  }

  /** How much of the ground about a point is wood (0…1). */
  function wooded(x, y) {
    const { terr } = world();
    let n = 0;
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        const c = Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL) + i * 2));
        const r = Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL) + j * 2));
        const k = terr[r * COLS + c];
        n += k === T.DEEP ? 1 : k === T.FOREST ? 0.6 : 0;
      }
    }
    return n / 25;
  }

  function placeCamera() {
    const p = pitch();
    const dist = distance();
    camera.position.set(focus.x, focus.h + Math.sin(p) * dist, focus.y + Math.cos(p) * dist);
    camera.lookAt(focus.x, focus.h, focus.y);
    camera.updateMatrixWorld();
    env.u.uCam.value.copy(camera.position);
    // cards are drawn taller as the camera looks more steeply down
    env.u.uStretch.value = 1 + (1 / Math.cos(p) - 1) * 0.7;
    env.u.uCot.value = 1 / Math.tan(p);
    env.u.uHazeRange.value.set(dist * 1.12, dist * 3.1);
    camera.near = Math.max(20, dist * 0.25);
    camera.updateProjectionMatrix();
  }

  // in a fight as you move, the camera comes in a little, and goes back after
  let cbtZoomFrom = null;
  let cbtZoomT = 0;

  function combatZoom(dt) {
    const on = CB.inCombat(s);
    if (on) {
      if (cbtZoomFrom === null) {
        // (just landed, the view still coming in: it goes back to where it was before you flew)
        const up = E.airborne(s);
        cbtZoomFrom = up ? zoom : flyZoomFrom ?? zoom;
        if (!up) flyZoomFrom = null;
        cbtZoomT = 0;
      }
      cbtZoomT += dt;
      if (cbtZoomT < 1.5) zoom += (Math.max(cbtZoomFrom, 1.15) - zoom) * (1 - Math.exp(-dt * 4));
    } else if (cbtZoomFrom !== null) {
      zoom += (cbtZoomFrom - zoom) * (1 - Math.exp(-dt * 3));
      if (Math.abs(zoom - cbtZoomFrom) < 0.01) {
        zoom = cbtZoomFrom;
        cbtZoomFrom = null;
      }
    }
    return on;
  }

  // up in the air the camera draws back, to show how far you can see; it comes in again when you land
  let flyZoomFrom = null;
  let ownZoom = false;

  // ((2.3) and so it does, on a narrow screen, in sight of what is only seen from afar — unless you set it yourself)
  function flightZoom(dt, far) {
    if (!far) ownZoom = false;
    const room = ownZoom ? Infinity : Math.max(ZMIN, roomFor(far, s.world.x, s.world.y, W, H));
    if (E.airborne(s) || room < (flyZoomFrom ?? zoom)) {
      if (flyZoomFrom === null) flyZoomFrom = zoom;
      const want = Math.min(flyZoomFrom, room, E.airborne(s) ? (s.world.fly.by === 'sword' ? 0.62 : 0.7) : Infinity);
      zoom += (want - zoom) * (1 - Math.exp(-dt * 1.4));
    } else if (flyZoomFrom !== null) {
      zoom += (flyZoomFrom - zoom) * (1 - Math.exp(-dt * 2));
      if (Math.abs(zoom - flyZoomFrom) < 0.01) {
        zoom = flyZoomFrom;
        flyZoomFrom = null;
      }
    }
  }

  function followCamera(dt, snap) {
    const w = s.world;
    const far = CB.inCombat(s) ? null : E.farSight(s);
    flightZoom(dt, far);
    const lead = combatZoom(dt) ? 0.12 : 0.35;
    if (lastPos && dt > 0) {
      const vx = (w.x - lastPos[0]) / dt;
      const vy = (w.y - lastPos[1]) / dt;
      vel.x += (vx - vel.x) * Math.min(1, dt * 4);
      vel.y += (vy - vel.y) * Math.min(1, dt * 4);
    }
    lastPos = [w.x, w.y];
    // (half of what it takes in, at your distance: about W and H at zoom 1 — fovFor)
    const [lx, ly] = leanTo(far, w.x, w.y, W / 2 / zoom, H / 2 / zoom);
    const tx = Math.max(260, Math.min(WORLD_W - 260, w.x + vel.x * lead + lx));
    const ty = Math.max(420, Math.min(WORLD_H - 120, w.y + vel.y * lead + ly));
    // (it rises with you when you fly)
    // ((2.0) in the sea, on the water, not down on the sea bed)
    const th = heightAt(w.x, w.y) + (w.fly ? E.liftOf(s).z * 0.8 : w.swim ? E.liftOf(s).z : 0);
    if (snap || Math.hypot(tx - focus.x, ty - focus.y) > 900) {
      focus.x = tx;
      focus.y = ty;
      focus.h = th;
      vel = { x: 0, y: 0 };
    } else {
      const k = 1 - Math.exp(-dt * 5);
      focus.x += (tx - focus.x) * k;
      focus.y += (ty - focus.y) * k;
      focus.h += (th - focus.h) * (1 - Math.exp(-dt * 3));
    }
    overTheHill(dt, snap);
    placeCamera();
  }

  // ── where things are on the screen ──

  /** The point of the ground under a spot on the screen. */
  function screenToWorld(sx, sy) {
    ray.setFromCamera(new THREE.Vector2((sx / W) * 2 - 1, -(sy / H) * 2 + 1), camera);
    const o = ray.ray.origin;
    const d = ray.ray.direction;
    let prev = 0;
    for (let k = 40; k < 9000; k += 14) {
      const x = o.x + d.x * k;
      const y = o.y + d.y * k;
      const z = o.z + d.z * k;
      if (y <= heightAt(x, z)) {
        let a = prev;
        let b = k;
        for (let n = 0; n < 10; n++) {
          const m = (a + b) / 2;
          if (o.y + d.y * m <= heightAt(o.x + d.x * m, o.z + d.z * m)) b = m;
          else a = m;
        }
        return [Math.max(0, Math.min(WORLD_W, o.x + d.x * b)), Math.max(0, Math.min(WORLD_H, o.z + d.z * b))];
      }
      prev = k;
    }
    // past the edge of the world: the plane of the focus
    const k = (focus.h - o.y) / d.y;
    return [Math.max(0, Math.min(WORLD_W, o.x + d.x * k)), Math.max(0, Math.min(WORLD_H, o.z + d.z * k))];
  }

  /** Where a point of the world shows on the screen; up: how far above the ground (as a card would draw it). */
  function worldToScreen(x, y, up = 0) {
    v3.set(x, heightAt(x, y) + up * env.u.uStretch.value, y).project(camera);
    return [(v3.x + 1) * 0.5 * W, (1 - v3.y) * 0.5 * H];
  }

  // ── what has been seen ──

  function updateFog() {
    const f = fogOf(s);
    if (fogFor !== s.world) {
      for (let k = 0; k < f.bits.length; k++) env.fogData[k] = f.bits[k] ? 255 : 0;
      f.recent.length = 0;
      fogFor = s.world;
      env.fogTex.needsUpdate = true;
      return;
    }
    if (!f.recent.length) return;
    for (const k of f.recent) env.fogData[k] = 255;
    f.recent.length = 0;
    env.fogTex.needsUpdate = true;
  }

  /** Is there ground in this box you have not walked? (else no cloud need be drawn at all: looked at a few times a second) */
  let cloudT = 0;
  let cloudy = true;
  function anyUnseen(dt, x0, z0, x1, z1) {
    cloudT -= dt;
    if (cloudT > 0 && dt) return cloudy;
    cloudT = 0.2;
    const { bits } = fogOf(s);
    // (past the edge of the land there are always clouds: gl/clouds.js)
    if (rich() && (x0 < 0 || z0 < 0 || x1 > WORLD_W || z1 > WORLD_H)) return (cloudy = true);
    const at = (v, n) => Math.max(0, Math.min(n - 1, Math.floor(v / CELL)));
    const [i0, i1, j0, j1] = [at(x0, COLS), at(x1, COLS), at(z0, ROWS), at(z1, ROWS)];
    cloudy = false;
    for (let j = j0; j <= j1 && !cloudy; j++) for (let i = i0; i <= i1; i++) if (!bits[j * COLS + i]) { cloudy = true; break; }
    return cloudy;
  }

  // ── the people and things standing about ──

  /** A finished picture for a card's slot, drawn with its foot at the bottom middle. */
  function picture(key, tall) {
    const img = asset(`card/${key}`);
    if (!img) return null;
    const h = tall;
    const w = (img.naturalWidth / img.naturalHeight) * h;
    return (c) => c.drawImage(img, -w / 2, -h, w, h);
  }

  // (3.1) what ought to be seen though a wood stands over it: where, and how far from you (richPicture)
  const show = [];
  const reveal = (x, y) => {
    const d = Math.hypot(x - s.world.x, y - s.world.y);
    if (d > 55 && d < 470) show.push([x, y, d]);
  };

  let foreseen = 0; // when a beast was last shaped ahead of its being seen
  const theirs = ownTime();
  function standing(dt, snap) {
    show.length = 0;
    const round = rich() && !!figs;
    if (figs) figs.group.visible = round;
    if (round) {
      figs.begin(snap);
      people.begin();
      beasts.begin();
    }
    // (someone at peace, in the round, where they stand)
    const put = (key, x, y, look, o) => people.person(key, x, heightAt(x, y), y, look, { t, dt, wind: wind * 0.45, ...o });
    LOOKS.player = heroLook(s);
    if (readGates(s)) buildings.reletter();
    cards.begin();
    const sh = glows.shadows;
    sh.begin();
    // ((3.0) under the eye in 天傾, everyone's shadow lies long, away from it)
    const lid = LAMP ? 1 - E.darkOf(s) : 0;
    // (a soft round fades out well inside its edge: so it is laid a little larger and deeper than the foot it is under)
    const foot = (x, y, r, a = 0.3) => {
      sh.add(x, heightAt(x, y) + 0.8, y, r * 1.35, 0.1, 0.09, 0.08, Math.min(0.62, a * 1.6));
      if (lid < 0.05) return;
      const d = awayFrom(x, y);
      for (let k = 1; k <= 6; k++) {
        const px = x + d.x * k * r * 0.95;
        const py = y + d.y * k * r * 0.95;
        sh.add(px, heightAt(px, py) + 0.8, py, r * (1.2 - 0.07 * k), 0.15, 0.1, 0.12, Math.min(0.5, a * 1.25) * lid * (1 - k * 0.14));
      }
    };
    const w = s.world;
    const near = (x, y, r = 900) => Math.abs(x - focus.x) < r && y > focus.y - 1500 && y < focus.y + 700;
    FIGURE.shadows = false;
    SPRITE.shadows = false;
    for (const p of POIS) {
      if (!near(p.x, p.y) || !E.poiVisible(s, p)) continue;
      if (!p.hidden) reveal(p.x, p.y);
      const kind = E.poiSprite(s, p);
      const sp = kind && propSprite(kind);
      // ((2.2) wider or taller than a card — 海市's stalls: cut into strips side by side, each drawn smaller into its
      // card and shown that much larger; the camera never turns, so the strips meet edge to edge)
      const fit = sp ? Math.max(1, (sp.fy + 2) / (cards.unit - 8)) : 1;
      const strip = (cards.unit - 4) * fit;
      const strips = sp ? Math.max(1, Math.ceil((sp.w - 2) / strip)) : 1;
      // a few things in the world move: a glint on a sword, lightning in a split tree, a girl's tears
      // ((3.0) a flame on nothing, steam off a kettle, a star that breathes: skyprops.js)
      const moving = kind === 'sword_glint' || kind === 'lightning_tree' || kind === 'girl' || isLive(kind);
      const astir = (c) => {
        if (isLive(kind)) liveProp(c, kind, t);
        if (kind === 'sword_glint') sparkle(c, 1, -22, 1);
        if (kind === 'lightning_tree' && Math.sin(t * 3 + p.x) > 0.7) {
          c.strokeStyle = 'rgba(150,190,255,0.9)';
          c.lineWidth = 0.9;
          c.beginPath();
          c.moveTo(-2, -40);
          c.lineTo(3, -30);
          c.lineTo(-1, -22);
          c.stroke();
        }
        if (kind === 'girl') {
          c.strokeStyle = 'rgba(80,110,160,0.6)';
          c.lineWidth = 0.8;
          c.beginPath();
          c.moveTo(5, -20 + Math.sin(t * 6) * 1.5);
          c.lineTo(9, -23);
          c.stroke();
        }
      };
      if (sp && (fit > 1 || strips > 1)) {
        for (let k = 0; k < strips; k++) {
          const off = (k - (strips - 1) / 2) * strip;
          cards.add(`prop:${kind}:${k}`, p.x + off, heightAt(p.x, p.y), p.y, (c) => {
            c.scale(1 / fit, 1 / fit);
            c.beginPath();
            c.rect(-strip / 2, -sp.h - 10, strip, sp.h + 20);
            c.clip();
            c.drawImage(sp.c, -sp.fx - off, -sp.fy, sp.w, sp.h);
            if (moving) {
              c.translate(-off, 0);
              astir(c);
            }
          }, { scale: fit, animated: moving, fps: 12 });
        }
        foot(p.x, p.y, sp.w * 0.45, 0.24);
      } else if (sp) {
        cards.add(`prop:${kind}`, p.x, seatOf(p), p.y, (c) => {
          c.drawImage(sp.c, -sp.fx, -sp.fy, sp.w, sp.h);
          astir(c);
        }, { animated: moving, fps: 12 });
        if (!p.afloat) foot(p.x, p.y, sp.w * 0.45, 0.24);
      }
      // ((3.2) a beast that lies there and is taken for a stone)
      if (p.beast) {
        const [fx, fy] = p.faces || [p.x + 1, p.y];
        if (round && beasts.has(p.beast)) beasts.still(`poi:${p.id}`, p.beast, p.x, p.y, { pose: 'lie', aside: Math.atan2(fx - p.x, fy - p.y) }, { t, dt, wind: wind * 0.45 });
        else cards.add(`poi:${p.id}`, p.x, heightAt(p.x, p.y), p.y, (c) => {
          c.scale(CARD_FIT[p.beast] || 1, CARD_FIT[p.beast] || 1);
          drawBigBeast(c, p.beast, { t, face: fx < p.x ? -1 : 1, pose: LYING });
        }, { animated: true, fps: 8, scale: 1 / (CARD_FIT[p.beast] || 1) });
        foot(p.x, p.y, round && beasts.has(p.beast) ? beasts.footOf(p.beast) : 30, 0.3);
      }
      // a crowd, a wedding's lanterns, a camp
      if (p.crowd?.(s)) {
        // (round the place, looking at it; or off to a side of it, all looking one way: a crowd on a river bank)
        const [cx, cy, way] = p.crowdAt || [0, 0, 0];
        for (let n = 0; n < 9; n++) {
          const x = p.x + cx + (hash2(n, 2, p.x) - 0.5) * 120;
          const y = p.y + cy + 6 + hash2(n, 1, p.x) * 50;
          const face = way || (x < p.x ? 1 : -1);
          // (most of them: one or two are telling a neighbour)
          const to = crowdLooks(way, n) ? [p.x, p.y] : null;
          if (round) put(`crowd:${p.id}:${n}`, x, y, folkLook({ id: `c${p.id}${n}`, look: n }), { t: t + n, face, to });
          else cards.add(`crowd:${p.id}:${n}`, x, heightAt(x, y), y, (c) => drawPerson(c, 0, 0, folkLook({ id: `c${p.id}${n}`, look: n }), { t: t + n, face, back: !!to }), { animated: true, fps: 6 });
          foot(x, y, 8);
        }
      }
      if (p.festive?.(s)) cards.add('festive', p.x, heightAt(p.x, p.y), p.y + 2, festive);
      if (p.camp?.(s)) {
        for (let n = 0; n < 4; n++) {
          const x = p.x + (n - 1.5) * 46 + (hash2(n, 3, 1) - 0.5) * 16;
          const y = p.y + 40 + n * 12;
          if (n % 2 && round) put(`camp:${p.id}:${n}`, x, y, folkLook({ id: `t${p.id}${n}`, look: 4 }), { t: t + n, face: n < 2 ? 1 : -1 });
          else if (n % 2) cards.add(`camp:${p.id}:${n}`, x, heightAt(x, y), y, (c) => drawPerson(c, 0, 0, folkLook({ id: `t${p.id}${n}`, look: 4 }), { t: t + n, face: n < 2 ? 1 : -1 }), { animated: true, fps: 6 });
          else cards.add('camp:tent', x, heightAt(x, y), y, tent);
          foot(x, y, n % 2 ? 8 : 15);
        }
      }
    }
    // (3.0) 燭陰's eye in its rock: wider than any card, so in strips side by side (as the stalls of 海市 are)
    const eye = eyeSpot();
    if (eye && near(eye.x, eye.y, 1100)) {
      const fit = (EYE_H + 4) / (cards.unit - 8);
      const strip = (cards.unit - 4) * fit;
      const strips = Math.ceil(EYE_W / strip);
      const g = heightAt(eye.x, eye.y + 6);
      const open = eyeLid(s);
      for (let k = 0; k < strips; k++) {
        const off = (k - (strips - 1) / 2) * strip;
        cards.add(`eye:${k}`, eye.x + off, g, eye.y, (c) => {
          c.scale(1 / fit, 1 / fit);
          c.beginPath();
          c.rect(-strip / 2, -EYE_H - 10, strip, EYE_H + 20);
          c.clip();
          c.translate(-off, 0);
          drawEye(c, t, open);
        }, { scale: fit, animated: true, fps: 14 });
      }
    }
    for (const h of world().herbs) {
      if (!near(h.x, h.y, 600) || !E.herbReady(s, h)) continue;
      const sp = propSprite('herb');
      cards.add('prop:herb', h.x, heightAt(h.x, h.y), h.y, (c) => {
        c.drawImage(sp.c, -sp.fx, -sp.fy, sp.w, sp.h);
        sparkle(c, 0, -13, 0.8 + 0.4 * Math.sin(t * 3));
      }, { animated: true, fps: 10 });
    }
    const night = E.isNight(s);
    const inFight = CB.fightingPeople(s);
    const pt = theirs(t, E.hushed(s));
    for (const n of E.peopleInWorld(s)) {
      if (!near(n.x, n.y) || inFight.has(n.id)) continue;
      const dn = Math.hypot(n.x - w.x, n.y - w.y);
      // at home: they come to the door when you are close
      if (n.inside && dn > E.DOOR) continue;
      const look = lookOfAge(n.npc, s.day);
      reveal(n.x, n.y);
      const pose = poseOf(n, night);
      // busy with something, they face their work; otherwise they turn to you
      const face = n.moving || n.fixed ? n.face : dn < 260 || n.face === undefined ? (n.x > w.x ? -1 : 1) : n.face;
      const pic = pose === 'stand' && !n.moving && picture(`npc:${n.id}`, look.big ? 58 : 50);
      const back = backOf(n.id, n.x, n.y, n.moving);
      // (one with a name, close by, is seen through whatever hides them; the rest of a town may well be behind its houses)
      if (round && !pic) put(`npc:${n.id}`, n.x, n.y, look, { t: pt + n.x * 0.01, pose, moving: n.moving, face, to: !n.fixed && dn < 260 ? [w.x, w.y] : null, ghost: 0.4 * Math.max(0, Math.min(1, (280 - dn) / 60)) });
      else cards.add(`npc:${n.id}`, n.x, heightAt(n.x, n.y), n.y, pic || ((c) => drawPose(c, look, pose, { t: pt + n.x * 0.01, face, moving: n.moving, back })), { animated: !pic, fps: n.moving ? 24 : 8 });
      foot(n.x, n.y, look.big ? 11 : pose === 'sit' || pose === 'fish' ? 11 : 9);
    }
    for (const fk of E.folkInWorld(s)) {
      if (!near(fk.x, fk.y)) continue;
      const pose = poseOf(fk, night);
      const pic = pose === 'stand' && picture(`folk:${fk.look}`, 48);
      const back = backOf(`f${fk.id}`, fk.x, fk.y, fk.moving);
      if (round && !pic) put(`folk:${fk.id}`, fk.x, fk.y, folkLook(fk), { t: pt + fk.line + fk.x * 0.01, pose, moving: fk.moving, face: fk.face });
      else cards.add(`folk:${fk.id}`, fk.x, heightAt(fk.x, fk.y), fk.y, pic || ((c) => drawPose(c, folkLook(fk), pose, { t: pt + fk.line + fk.x * 0.01, moving: fk.moving, face: fk.face, back })), { animated: !pic, fps: fk.moving ? 24 : 8 });
      foot(fk.x, fk.y, pose === 'sit' ? 11 : 8.5);
    }
    // the small lives of the wild: grazing, hopping, taking wing
    for (const c of E.wildInWorld(s)) {
      if (!near(c.x, c.y)) {
        if (round && t - foreseen > 0.4 && beasts.foresee(c.kind)) foreseen = t;
        continue;
      }
      const alpha = 1 - c.fade;
      if (round && beasts.has(c.kind)) {
        beasts.wild(c, w, { t, dt, wind: wind * 0.45 });
        if (!c.fly) foot(c.x, c.y, c.kind === 'deer' || c.kind === 'spirit_deer' ? 10 : 5.5, 0.2 * alpha);
        continue;
      }
      cards.add(`wild:${c.id}`, c.x, heightAt(c.x, c.y) + c.fly * 46, c.y, (cx) => drawActor(cx, { a: 'beast', beast: c.kind, face: c.face, moving: c.moving, fly: c.fly, n: c.seed }, { t }), { animated: true, fps: c.moving || c.fly ? 20 : 6, alpha });
      if (!c.fly) foot(c.x, c.y, c.kind === 'deer' || c.kind === 'spirit_deer' ? 11 : 6, 0.24 * alpha);
    }
    // (3.2) 脈望, rolling about in the dark of 蠹穴
    const mai = maiOf(s);
    if (mai && near(mai.x, mai.y)) {
      cards.add('mai', mai.x, heightAt(mai.x, mai.y), mai.y, (c) => drawMai(c, mai, t, { dark: !!mai.dark }), { animated: true, fps: 30 });
      foot(mai.x, mai.y, 5, 0.24);
    }
    // (1.0) 中州's sky: sword-light by day, lamps by night, going between the city and the sects
    for (const f of swordLights(s.world.map, t)) {
      if (!near(f.x, f.y)) continue;
      // the way it goes, as the camera (looking north, tilted) sees it: in steps of 15°, so a few pictures serve
      const ang = Math.round(Math.atan2(f.dy * 0.55, f.dx) / (Math.PI / 12)) * (Math.PI / 12);
      cards.add(`sky:${night ? 'n' : 'd'}:${Math.round(ang * 100)}`, f.x, heightAt(f.x, f.y) + f.alt, f.y, (c) => drawSwordLight(c, ang, night), { alpha: f.alpha });
    }
    // scenes out in the world: who and what is there
    for (const sc of E.scenesInWorld(s)) {
      if (!near(sc.x, sc.y)) continue;
      reveal(sc.x, sc.y);
      const alpha = Math.max(0, 1 - sc.fade);
      for (const ac of sc.actors) {
        // a scene that came to blows: its people are in the fight
        if (ac.fought) continue;
        const still = ac.a === 'prop' && !LIVE_PROPS.has(ac.prop);
        const back = ac.a === 'person' && backOf(`s${sc.uid}:${ac.n}`, ac.x, ac.y, ac.moving);
        const kin = round && (ac.a === 'beast' ? ac.beast : ac.a === 'prop' ? ac.prop : null);
        if (kin && beasts.has(kin)) {
          beasts.still(`scene:${sc.uid}:${ac.n}`, kin, ac.x, ac.y, { face: ac.face || 1, moving: !!ac.moving, alpha, ghost: 0.4 }, { t: t + (ac.n || 0) * 0.7, dt, wind: wind * 0.45 });
          foot(ac.x, ac.y, beasts.footOf(kin), 0.26 * alpha);
          continue;
        }
        if (round && ac.a === 'person') put(`scene:${sc.uid}:${ac.n}`, ac.x, ac.y, sceneLook(ac, sc.uid), { t: t + (ac.n || 0) * 0.7, pose: ac.pose || 'stand', moving: !!ac.moving, face: ac.face || 1, alpha, ghost: 0.4 });
        else cards.add(`scene:${sc.uid}:${ac.n}`, ac.x, heightAt(ac.x, ac.y), ac.y, (c) => drawActor(c, ac, { t, back, look: sceneLook(ac, sc.uid) }), { animated: !still, fps: ac.moving ? 24 : 8, alpha, ghost: sc.inWoods && (!still || ac.prop === 'ginseng') });
        if (!still || ac.prop === 'mule' || ac.prop === 'crates') foot(ac.x, ac.y, ac.pose === 'lie' ? 15 : ac.prop === 'mule' ? 13 : 9, 0.28 * alpha);
      }
    }
    const C = CB.combatOf(s);
    let foeAt = null; // the nearest who is after you
    let foeD = 420;
    for (const b of CB.beastsInWorld(s)) {
      // a snake in the grass is not seen until it moves (or your 神識 passes over it)
      // ((3.0) one that lies as a heap of stones is a heap of stones to see)
      if (!near(b.x, b.y) || (b.state === 'hide' && b.R.lair !== 'rubble' && !CB.sensed(s, b))) {
        // (it is given its shape before it comes into sight, one kind and then another: meeting it then stops nothing)
        if (round && !b.R.person && t - foreseen > 0.4 && beasts.foresee(b.kind)) foreseen = t;
        continue;
      }
      if (b.state !== 'dead') reveal(b.x, b.y);
      const pic = picture(`mob:${b.kind}`, b.R.tall + 6) || picture(`mob:${b.def.kind}`, b.R.tall + 6);
      const busy = b.moving || b.aggro || b.state === 'dead' || b.state === 'yield' || (b.fade || 0) > 0;
      // ((2.1) one of the sea's own: at the face of the water, not down on the sea floor; nothing under it but the sea)
      const bz = b.R.sea ? Math.max(heightAt(b.x, b.y), LEVEL.river + 2) : heightAt(b.x, b.y);
      // ((2.1) one too big for its card: drawn smaller into it, and the card shown that much larger)
      const fit = pic ? 1 : CARD_FIT[b.kind] || 1;
      if (b.side !== 'ally' && b.aggro && b.state !== 'dead' && b.state !== 'yield') {
        const d = Math.hypot(b.x - w.x, b.y - w.y);
        if (d < foeD) {
          foeD = d;
          foeAt = [b.x, b.y];
        }
      }
      const paint = fit < 1 ? (c) => { c.scale(fit, fit); paintBeast(c, b, t, C.t, { pic }); } : (c) => paintBeast(c, b, t, C.t, { pic });
      if (round && b.R.person && !pic) people.foe(b, bz, w, { t, dt, now: C.t, wind: wind * 0.45 });
      else if (round && !pic && beasts.has(b.kind)) beasts.foe(b, bz, w, { t, dt, now: C.t, wind: wind * 0.45 });
      else cards.add(`beast:${b.uid}`, b.x, bz, b.y, paint, { animated: true, fps: busy ? 30 : 10, ghost: b.aggro && b.state !== 'dead', scale: 1 / fit, mark: rich() && b.aggro && b.side !== 'ally' && b.state !== 'dead' && b.state !== 'yield' ? 0.85 : 0 });
      if (b.state !== 'dead' && !b.K.spirit && !b.R.sea && !((b.fade || 0) > 0.5)) foot(b.x, b.y, b.R.body + 3, 0.3);
    }
    const sit = !!s.secl;
    // up in the air (or in the middle of a leap): how high, and on what
    const lift = E.liftOf(s);
    const moving = E.liveOf(s).moving && !lift.by;
    const pic = !sit && picture('player', 50);
    const me = C.me;
    const ready = C.on && !lift.by;
    if (ready || sit || lift.by || me?.act || s.pending) faceUs('player');
    const back = backOf('player', w.x, w.y, moving, true);
    if (round && !pic) {
      const g = heightAt(w.x, w.y);
      const you = { x: w.x, y: w.y, ground: g, lift, moving: E.liveOf(s).moving, sit, me, ready, weapon: s.player.weapon, target: foeAt, face: w.face || 1, alpha: me?.hidden > 0 ? 0.5 : 1, at: heightAt };
      const clock = { t, dt, now: C.t, wind: wind * 0.45 };
      people.you(LOOKS.player, you, clock);
      if (me?.trail?.length) people.wake(LOOKS.player, you, clock);
      if (me?.faxiang) people.giant(LOOKS.player, you, Math.max(0, Math.min(1, (SHENTONG.faxiang.last - me.faxiang.left) / 0.6, me.faxiang.left / CB.FAXIANG_FADE)), clock);
      // (the light about one who sits, the wind under one it carries)
      if (sit) cards.add('aura', w.x, g, w.y - 5, (c) => aura(c, 0, 0, t, 1), { animated: true, fps: 20 });
      else if (lift.by && lift.by !== 'sword' && lift.by !== 'boat') cards.add('player', w.x, g + lift.z, w.y - 3, (c) => drawRide(c, 0, 0, lift.by, t, w.face || 1), { animated: true, fps: 30, footPad: 9 });
    } else cards.add('player', w.x, heightAt(w.x, w.y) + lift.z, w.y, (c) => {
      if (sit) aura(c, 0, 0, t, 1);
      if (lift.by) drawRide(c, 0, 0, lift.by, t, w.face || 1);
      if (pic) pic(c);
      else if (me && !sit) paintHero(c, LOOKS.player, { act: me.act, dash: me.dash, flashT: me.flashT, face: w.face || 1, moving, weapon: lift.by === 'sword' ? null : s.player.weapon, ready, back }, t, C.t);
      else drawPerson(c, 0, 0, LOOKS.player, { t, moving, face: w.face || 1, sit, back });
    }, { animated: true, fps: moving || sit || C.on || lift.z > 0 || lift.swim ? 30 : 10, ghost: true, alpha: me?.hidden > 0 ? 0.5 : 1, footPad: lift.by ? 9 : 6 });
    // ((2.1) the gulls that come after you over the sea: a card of their own, about your head — the one you stand in
    // has no room for them)
    if (lift.birds) cards.add('gulls', w.x, heightAt(w.x, w.y) + lift.z + 24, w.y, (c) => drawGulls(c, 0, 24, t, lift.birds, 0.72), { animated: true, fps: 30, ghost: true });
    // the shadow stays on the ground, smaller and fainter the higher you go ((2.0) in the sea, none: the water hides it)
    const far = Math.min(1, Math.max(0, lift.z) / 260);
    if (!lift.swim && !lift.sea) foot(w.x, w.y, (sit ? 13 : 9.5) * (1 - 0.35 * far), 0.34 * (1 - 0.6 * far));
    sh.end();
    FIGURE.shadows = true;
    SPRITE.shadows = true;
    cards.end();
    if (round) figs.end();
  }

  // ── light after dark, and the mists ──

  /** Doors whose lamps are lit at night: how many lights, by kind of building. */
  const LIT = { mansion: 2, teahouse: 2, auction: 3, shop: 1, house: 1, farmhouse: 1, hall: 1, bighall: 2, tower: 1, teashed: 1, hut: 1, pavilion: 1, cabin: 1, smithy: 2, yurt: 1, stonehut: 1 };

  /** Where a blow lands: on the ground, or on the water over it. */
  const overAt = (x, y) => Math.max(waterAt(x, y) ?? -1e9, water.openAt(x) ?? -1e9);
  const wetAt = (x, y) => overAt(x, y) > heightAt(x, y) + 0.8;
  const faceAt = (x, y) => Math.max(heightAt(x, y), overAt(x, y));

  function lightsAndMists(frameDt) {
    const dark = E.darkOf(s);
    const M = glows.mists;
    glows.lights.begin();
    glows.pools.begin();
    M.begin();
    // (3.1) in the rich picture a lamp lights what stands about it (gl/lamps.js), as well as shining itself; without it,
    // only its shine is drawn, and a round of light laid on the ground
    const lit3 = rich();
    if (lit3) lamps.begin();
    const shed = (x, y, r, red, green, blue, a) => lit3 && a > 0.01 && lamps.add(x, y, r, red * a, green * a, blue * a);
    const L = !lit3 ? glows.lights : {
      add(x, h, y, size, r, g, b, a) {
        glows.lights.add(x, h, y, size, r, g, b, a * 0.62);
        // (the higher it hangs, the less of it comes to the ground)
        const up = h - heightAt(x, y);
        if (up < 70) shed(x, y + 3, size * 2.7, r, g * 0.92, b * 0.86, a * (0.3 + 0.75 * dark) * (1 - Math.max(0, up) / 90));
      },
    };
    const P = !lit3 ? glows.pools : { add: (x, h, y, r, red, green, blue, a) => shed(x, y, r * 1.15, red, green, blue, a * 1.25) };
    const bits = fogOf(s).bits;
    const near = (x, y, r = 1300) => Math.abs(x - focus.x) < r && y > focus.y - 1700 && y < focus.y + 800 && !!bits[Math.floor(y / CELL) * COLS + Math.floor(x / CELL)];
    if (dark > 0.04) {
      for (const st of STRUCTURES) {
        const lit = LIT[st.sprite];
        if (!lit || !near(st.x, st.y)) continue;
        const g = heightAt(st.x, st.y);
        const fz = st.y + st.h / 2 + 3;
        const flick = 0.94 + 0.06 * Math.sin(t * 5.3 + st.x) * Math.sin(t * 3.1 + st.y);
        if (lit3) shed(st.x, fz + 14, 62 + st.w * 0.5, 1, 0.56, 0.24, 0.95 * dark * flick);
        else L.add(st.x, g + 9, fz, 18 + st.w * 0.12, 1, 0.62, 0.3, 0.5 * dark);
        // ((3.0) 候門坡's stone houses: the light comes out at the east end, where the door is)
        if (st.sprite === 'stonehut') P.add(st.x + st.w / 2 + 10, g + 1, st.y + 2, 46, 1, 0.66, 0.36, 0.75 * dark);
        if (lit > 1) {
          for (const k of [-1, 1]) {
            L.add(st.x + k * st.w * 0.28, g + upOn(st.sprite, 17), fz + 2, 12, 1, 0.5, 0.24, 0.55 * dark * flick);
          }
        }
      }
      for (const st of STRUCTURES) {
        if (st.sprite !== 'tent' || !near(st.x, st.y)) continue;
        L.add(st.x - st.w / 2 - 14, heightAt(st.x, st.y) + 4, st.y + st.h / 2 + 4, 34, 1, 0.55, 0.25, (0.7 + (lit3 ? 0.2 + 0.1 * Math.sin(t * 8 + st.x) : 0)) * dark);
      }
      // (2.0) a lighthouse's lamp high up, seen from far over the water, and its beam going round
      for (const st of STRUCTURES) {
        if (!st.beam || !near(st.x, st.y, 3200)) continue;
        const top = heightAt(st.x, st.y) + st.beam;
        L.add(st.x, top, st.y, 46, 1, 0.86, 0.55, 0.95 * dark);
        const a = t * 0.5;
        for (let k = 1; k <= 10; k++) L.add(st.x + Math.cos(a) * k * 28, top - k, st.y + Math.sin(a) * k * 28, 24 + k * 3, 1, 0.9, 0.62, (0.75 - k * 0.06) * dark);
      }
      // your own small light, warmer as your cultivation deepens
      const w = s.world;
      // ((3.0) under the eye in 天傾 a night is dark, and so is a blink: about you, a ring of light on the ground)
      // (with a 星燈: whiter, and as wide as it keeps them off — world/dark.js)
      if (LAMP && hasLamp(s)) P.add(w.x, heightAt(w.x, w.y) + 1, w.y, 176, 0.82, 0.9, 1, 0.85 * dark);
      else if (LAMP) P.add(w.x, heightAt(w.x, w.y) + 1, w.y, lit3 ? 186 : 170, 1, 0.8, 0.52, (lit3 ? 0.72 : 0.5) * dark);
      else {
        const wide = 70 + 10 * Math.min(4, s.player.realm);
        if (lit3) shed(w.x, w.y + 4, wide * 1.7, 1, 0.8, 0.55, 0.62 * dark);
        else L.add(w.x, heightAt(w.x, w.y) + 14, w.y, wide, 1, 0.86, 0.66, 0.2 * dark);
      }
      // ((3.0.5) and whoever is after you, the moon finds: a dark hide in a dark wood was only a pair of eyes)
      if (lit3) for (const b of CB.beastsInWorld(s)) {
        if (!b.aggro || b.side === 'ally' || b.state === 'dead' || !near(b.x, b.y, 700)) continue;
        // (天傾 has no moon: there only as much as shows that something is there)
        const [r, gg, b2, a] = LAMP ? [0.86, 0.8, 0.76, 0.34] : [0.7, 0.82, 1, 0.62];
        shed(b.x, b.y + 6, 50 + b.R.body * 2.4, r, gg, b2, a * dark * (1 - (b.fade || 0)));
      }
    }
    // ((3.0.5) where little of the day comes in — deep in a wood, down in a mine or a tomb — a little light goes with you)
    if (lit3 && !LAMP) {
      const gloom = Math.max(0.62 * inWoods, 1.2 * (1 - mood.sun)) * (1 - dark);
      shed(s.world.x, s.world.y + 4, 150, 1, 0.92, 0.76, 0.6 * Math.min(1, gloom));
    }
    // (3.0) 天傾: with the eye shut, the fire and the stars that have light in them yet, each a round of light on the
    // ground (as far as it keeps off what comes in the dark); by day a glint in each; the light before the eye; the haze
    // along the foot of the sky
    if (LAMP) {
      const w = s.world;
      for (const l of skyLamps(s, focus.x, focus.y - 300, 1100, t)) {
        if (!near(l.x, l.y, 1100)) continue;
        const g = heightAt(l.x, l.y);
        const [r, gg, b] = l.c.map((q) => q / 255);
        if (dark > 0.04 && Math.hypot(l.x - w.x, l.y - w.y) < 900) P.add(l.x, g + 1, l.y, l.r * 1.35, r, gg, b, 0.8 * l.a * dark);
        L.add(l.x, g + l.up, l.y, (l.fire ? 26 : 12) + l.r * 0.1, r, gg, b, l.a * (0.22 + 0.6 * dark));
        // (a hole through the pillar's side: the day outside, all of it)
        if (l.hole) for (const [up, size, a] of [[68, 46, 0.62], [46, 44, 0.5], [56, 116, 0.26]]) L.add(l.x, g + up, l.y + 3, size, r, gg, b, a);
      }
      const eye = eyeSpot();
      const open = eyeLid(s);
      if (eye && open > 0.03 && near(eye.x, eye.y, 1500)) {
        const g = heightAt(eye.x, eye.y + 6);
        L.add(eye.x, g + 66, eye.y + 10, 250, 1, 0.62, 0.28, 0.42 * open);
        P.add(eye.x + 40, g + 1.5, eye.y + 150, 330, 1, 0.66, 0.34, 0.4 * open);
      }
      if (SKY) for (const m of hemHaze(focus.x, focus.y - 200, 1200, t)) if (near(m.x, m.y, 1200)) M.add(m.x, heightAt(m.x, m.y) + m.up, m.y, m.r, 0.93, 0.88, 0.76, m.a * (1 - 0.7 * dark));
    }
    for (const p of POIS) {
      if (!near(p.x, p.y) || !E.poiVisible(s, p)) continue;
      const g = seatOf(p);
      if (p.glow?.(s) && !p.fire && !p.lit) {
        const c = p.region === 'fox_shrine' ? [0.45, 0.65, 1] : p.region === 'ancient_ruins' ? [0.62, 0.5, 1] : [0.95, 0.92, 0.75];
        L.add(p.x, g + 16 + Math.sin(t * 2 + p.x) * 2, p.y, 42, ...c, 0.2 + 0.45 * dark);
      }
      // ((2.2) the lanterns a prop carries — 海市's: sprites.js PROP_LAMPS)
      const lamps = dark > 0.04 && PROP_LAMPS[E.poiSprite(s, p)];
      if (lamps) for (const [dx, dy, k] of lamps) L.add(p.x + dx, g - dy, p.y + 1, 14 + 22 * k, 1, 0.84, 0.56, (0.35 + 0.5 * k) * dark);
      if (p.camp?.(s) && dark > 0.04) L.add(p.x, g + 6, p.y + 50, 46, 1, 0.55, 0.25, 0.7 * dark);
      if (p.zone) {
        for (let k = 0; k < 5; k++) {
          const a = t * 0.2 + k * 1.3;
          M.add(p.x + Math.cos(a) * p.zone * 0.35, g + 18, p.y + Math.sin(a * 0.8) * p.zone * 0.2, p.zone * 0.8, 0.5, 0.36, 0.6, 0.26);
        }
      }
    }
    // (3.2) 脈望: a thread of light off it, or it could not be told from the dark
    const mai = maiOf(s);
    if (mai && near(mai.x, mai.y, 700)) {
      const g = heightAt(mai.x, mai.y);
      if (mai.dark) L.add(mai.x, g + 8, mai.y + 1, 15, 0.72, 0.76, 1, 0.5);
      else if (mai.state === 'stiff') L.add(mai.x, g + 4, mai.y + 1, 20 + 3 * Math.sin(t * 2.1), 1, 0.84, 0.5, 0.5);
    }
    for (const h of world().herbs) {
      if (!near(h.x, h.y, 700) || !E.herbReady(s, h)) continue;
      L.add(h.x, heightAt(h.x, h.y) + 12, h.y, 9 + 2 * Math.sin(t * 3 + h.id), 0.85, 1, 0.85, 0.25 + 0.35 * dark);
    }
    // (3.1) what people in the round have in their hands that shines: lanterns once it is dark, 靈力 gathering in a palm
    if (lit3) {
      for (const l of people.lights) {
        const [r, g, b] = l.col.map((v) => v / 255);
        const a = l.a * (l.cast ? 1 : dark * (0.94 + 0.06 * Math.sin(t * 5 + l.x)));
        if (a < 0.03) continue;
        glows.lights.add(l.x, l.h, l.y + 1, l.size, r, g, b, a * 0.8);
        if (l.cast) glows.lights.add(l.x, l.h, l.y + 2, l.size * 0.42, 0.6 + 0.4 * r, 0.6 + 0.4 * g, 0.6 + 0.4 * b, a);
        shed(l.x, l.y + 2, l.cast ? 60 : 92, r, g, b, a * (l.cast ? 0.55 : 0.95));
      }
    }
    // lamps carried at night: the watchman's, and whoever comes to the door
    if (dark > 0.04) {
      const w = s.world;
      for (const fk of E.folkInWorld(s)) {
        if (!lit3 && fk.act === 'gong' && near(fk.x, fk.y)) L.add(fk.x + fk.face * 12, heightAt(fk.x, fk.y) + 14, fk.y, 32 + Math.sin(t * 4) * 2, 1, 0.62, 0.3, 0.75 * dark);
      }
      for (const n of E.peopleInWorld(s)) {
        if (lit3 || !n.inside || Math.hypot(n.x - w.x, n.y - w.y) > E.DOOR) continue;
        L.add(n.x + (n.x > w.x ? -12 : 12), heightAt(n.x, n.y) + 14, n.y, 30, 1, 0.62, 0.3, 0.7 * dark);
      }
    }
    for (const c of E.wildInWorld(s)) {
      if (!near(c.x, c.y)) continue;
      const a = 1 - c.fade;
      // (in the round they carry their own light: gl/spells.js nature)
      if (lit3 && figs) continue;
      if (c.kind === 'spirit_deer') L.add(c.x, heightAt(c.x, c.y) + 16, c.y, 34 + Math.sin(t * 2 + c.seed) * 3, 0.75, 1, 0.9, (0.3 + 0.35 * dark) * a);
      if (c.kind === 'fox') L.add(c.x + c.face * 13, heightAt(c.x, c.y) + 4, c.y, 24 + Math.sin(t * 5 + c.seed) * 3, 0.45, 0.7, 1, (0.4 + 0.4 * dark) * a);
    }
    // (3.1) fireflies: over the grass of a warm night, each a spark with a round of light of its own under it
    if (lit3 && !reduce && dark > 0.45 && (season === 'spring' || season === 'summer') && !LAMP && !arid(s.player.loc) && !['qingshi_town', 'luoxia_market', 'qingyun_sect'].includes(s.player.loc)) {
      const wx = weatherNow(s);
      const { terr } = world();
      if (!wx.wet && !wx.snow && !wx.sand) {
        const S = 118;
        for (let j = Math.floor((focus.y - 760) / S); j <= (focus.y + 330) / S; j++) {
          for (let i = Math.floor((focus.x - 700) / S); i <= (focus.x + 700) / S; i++) {
            const h = hash2(i, j, 631);
            if (h > 0.62) continue;
            const q = hash2(i, j, 632);
            const x = (i + 0.5) * S + Math.sin(t * 0.31 + h * 47) * 44 + Math.sin(t * 0.87 + q * 31) * 15;
            const y = (j + 0.5) * S + Math.cos(t * 0.27 + q * 53) * 34 + Math.sin(t * 0.71 + h * 23) * 11;
            const cell = terr[Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL))) * COLS + Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL)))];
            if (![T.GRASS, T.TALLGRASS, T.FOREST, T.DEEP, T.FARM, T.HILL].includes(cell) || !near(x, y)) continue;
            const beat = Math.max(0, Math.sin(t * (0.7 + q * 0.6) + h * 60)) ** 1.6 * Math.min(1, (dark - 0.45) * 3);
            if (beat < 0.02) continue;
            const g = heightAt(x, y);
            const up = 12 + 26 * q + Math.sin(t * 0.9 + h * 17) * 7;
            glows.lights.add(x, g + up, y, 8, 0.72, 1, 0.3, 2.4 * beat);
            glows.lights.add(x, g + up, y, 24, 0.5, 0.85, 0.2, 0.28 * beat);
            lamps.add(x, y, 52, 0.3 * beat, 0.5 * beat, 0.12 * beat);
          }
        }
      }
    }
    // (2.2) 甲子七夕: river lanterns going up the great river, against its way (art/riverdrift.js)
    if (EDGE_RIVER && riverBackwards(s)) {
      for (const b of riverDrift(t)) {
        if (!b.lamp || !near(b.x, b.y, 1600)) continue;
        L.add(b.x, LEVEL.river + 5, b.y, 22 + Math.sin(t * 3 + b.x) * 2, 1, 0.66, 0.36, 0.35 + 0.55 * dark);
      }
    }
    // (1.0) the lamps of those flying over 中州 by night (a faint shine on a sword by day)
    for (const f of swordLights(s.world.map, t)) {
      if (!near(f.x, f.y)) continue;
      L.add(f.x, heightAt(f.x, f.y) + f.alt + 26, f.y, 26, 1, 0.8, 0.5, (0.1 + 0.6 * dark) * f.alpha);
    }
    // a scene's own light: a fire, a ginseng's glow, a fox's blue lantern
    for (const sc of E.scenesInWorld(s)) {
      if (!near(sc.x, sc.y)) continue;
      const a = Math.max(0, 1 - sc.fade);
      for (const ac of sc.actors) {
        const g = heightAt(ac.x, ac.y);
        if (ac.prop === 'campfire') L.add(ac.x, g + 6, ac.y, 40 + Math.sin(t * 9) * 3, 1, 0.55, 0.22, (0.35 + 0.5 * dark) * a);
        if (ac.prop === 'ginseng') L.add(ac.x, g + 8, ac.y, 22, 1, 0.55, 0.5, (0.25 + 0.3 * dark) * a);
        if (ac.beast && lit3 && figs) continue;
        if (ac.beast === 'fox') L.add(ac.x + (ac.face || 1) * 13, g + 4, ac.y, 26 + Math.sin(t * 5) * 3, 0.45, 0.7, 1, (0.5 + 0.4 * dark) * a);
        if (ac.beast === 'spirit_deer') L.add(ac.x, g + 16, ac.y, 34 + Math.sin(t * 2) * 3, 0.75, 1, 0.9, (0.3 + 0.35 * dark) * a);
        if (ac.prop === 'wisp') L.add(ac.x, g + 16, ac.y, 30 + Math.sin(t * 3 + ac.n) * 4, 0.5, 1, 0.75, (0.45 + 0.4 * dark) * a);
      }
    }
    // the spirit mist that lies in 靈溪谷 (or another map's walled valley), morning mist on the lake
    if (VALLEY && Math.hypot(focus.x - VALLEY.cx, focus.y - VALLEY.cy) < 1500) {
      for (let k = 0; k < 14; k++) {
        const a = hash2(k, 3, 41) * Math.PI * 2;
        const r = Math.sqrt(hash2(k, 4, 41)) * 0.8;
        const x = VALLEY.cx + Math.cos(a) * VALLEY.rx * r + Math.sin(t * 0.07 + k) * 30;
        const y = VALLEY.cy + Math.sin(a) * VALLEY.ry * r;
        M.add(x, heightAt(x, y) + 20, y, 130, 0.82, 0.95, 0.92, 0.2);
      }
    }
    const morning = s.tod >= 4.5 && s.tod < 9.5 ? Math.sin(((s.tod - 4.5) / 5) * Math.PI) : 0;
    // (on the biggest lake of the map: 鏡湖, in 東荒)
    const lake = LAKES.reduce((a, L) => (!a || L[2] * L[3] > a[2] * a[3] ? L : a), null);
    if (morning > 0.02 && lake) {
      const [cx, cy, rx, ry] = lake;
      if (near(cx, cy, 1600)) {
        const level = (waterAt(cx, cy) ?? heightAt(cx, cy)) + 11;
        for (let k = 0; k < 12; k++) {
          const x = cx + (hash2(k, 5, 42) - 0.5) * rx * 1.8 + Math.sin(t * 0.05 + k) * 40;
          const y = cy + (hash2(k, 6, 42) - 0.5) * ry * 1.6;
          M.add(x, level, y, 150, 0.95, 0.95, 0.93, (lit3 ? 0.36 : 0.3) * morning);
        }
      }
    }
    // ((3.0.5) and along any water, and low over the fields of the green lands, a little: gone by the middle of the morning)
    if (lit3 && morning > 0.02 && !LAMP && !arid(s.player.loc)) {
      const step = 190;
      const [i0, j0] = [Math.round(focus.x / step), Math.round((focus.y - 90) / step)];
      for (let j = -3; j <= 2; j++) {
        for (let i = -4; i <= 4; i++) {
          const [gi, gj] = [i0 + i, j0 + j];
          const x = (gi + 0.2 + 0.6 * hash2(gi, gj, 51)) * step + Math.sin(t * 0.04 + gi * 1.7) * 26;
          const y = (gj + 0.2 + 0.6 * hash2(gi, gj, 52)) * step;
          const wet = waterAt(x, y);
          if (wet === null && hash2(gi, gj, 53) > 0.42) continue;
          // (coming and going at the edge of what is looked at, not all at once)
          const edge = Math.min(1, 4.4 - Math.abs(x - focus.x) / step, 3.3 - Math.abs(y - focus.y + 90) / step);
          if (edge > 0) M.add(x, (wet ?? heightAt(x, y)) + 10, y, 118 + 40 * hash2(gi, gj, 54), 0.96, 0.94, 0.92, (wet === null ? 0.17 : 0.3) * morning * Math.min(1, edge));
        }
      }
    }
    // a fight: blades, fire, lightning, and the light they throw on what stands about (gl/spells.js)
    if (lit3) spells.frame({ s, C: CB.combatOf(s), camera, dt: frameDt, dark, ground: faceAt, wet: wetAt, shed, lift: E.liftOf(s).z, much: 1 - 0.18 * step, nature: beasts.lit, seat: figs.at });
    if (lit3) lamps.end(focus.x, focus.y - 120);
    glows.lights.end();
    M.end();
    glows.pools.end();
  }


  function regionMood(dt) {
    const m = moodOf(s.player.loc);
    const k = Math.min(1, dt * 0.8);
    for (let i = 0; i < 3; i++) mood.tint[i] += ((m.amount ? m.tint[i] : mood.tint[i]) - mood.tint[i]) * k;
    mood.amount += (m.amount - mood.amount) * k;
    mood.dim += (m.dim - mood.dim) * k;
    mood.sun += ((m.sun ?? 1) - mood.sun) * k;
    env.u.uSunColor.value.multiplyScalar(mood.sun);
    const hz = env.u.uHaze.value;
    hz.setRGB(hz.r + (mood.tint[0] - hz.r) * mood.amount, hz.g + (mood.tint[1] - hz.g) * mood.amount, hz.b + (mood.tint[2] - hz.b) * mood.amount);
    env.u.uAmbient.value.multiplyScalar(mood.dim);
    return m.motes;
  }

  // the weather on the light: a grey day is darker and greyer, fog whitens the distance, a blood moon reddens it
  let sky = { reach: 1 };

  function weatherLight() {
    sky = skyLight(s);
    env.u.uAmbient.value.multiplyScalar(sky.amb);
    env.u.uSunColor.value.multiplyScalar(sky.sun);
    if (rich() && !LAMP) {
      // (3.1) under cloud the light comes from all of the sky: no edge to a shadow, what the sun had given given by the rest
      const { dim } = weatherNow(s);
      const grey = Math.min(0.9, dim * 2.5);
      env.u.uShadowOn.value *= 1 - grey;
      const [A, S] = [env.u.uAmbient.value, env.u.uSunColor.value];
      const lum = (S.r + S.g + S.b) / 3;
      A.setRGB(A.r + lum * 0.36 * grey, A.g + lum * 0.38 * grey, A.b + lum * 0.4 * grey);
      S.multiplyScalar(1 - 0.55 * grey);
    }
    const hz = env.u.uHaze.value;
    hz.setRGB(hz.r + (sky.haze[0] - hz.r) * sky.lean, hz.g + (sky.haze[1] - hz.g) * sky.lean, hz.b + (sky.haze[2] - hz.b) * sky.lean);
  }

  function sparkle(c, x, y, a) {
    const r = 3 + Math.sin(t * 5 + x) * 1;
    c.strokeStyle = `rgba(255,248,210,${0.9 * a})`;
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(x - r, y);
    c.lineTo(x + r, y);
    c.moveTo(x, y - r);
    c.lineTo(x, y + r);
    c.stroke();
  }

  function festive(c) {
    for (const dx of [-26, 26]) {
      c.strokeStyle = 'rgba(36,33,30,0.6)';
      c.lineWidth = 0.6;
      c.beginPath();
      c.moveTo(dx, -30);
      c.lineTo(dx, -22);
      c.stroke();
      c.fillStyle = 'rgba(190,40,34,0.95)';
      c.beginPath();
      c.ellipse(dx, -18, 3.4, 4.2, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = 'rgba(190,40,34,0.9)';
    c.fillRect(-7, -34, 14, 10);
    c.fillStyle = 'rgba(240,210,120,1)';
    c.font = `700 8px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('囍', 0, -29);
  }

  function tent(c) {
    c.fillStyle = 'rgba(120,100,80,0.95)';
    c.beginPath();
    c.moveTo(-14, 0);
    c.lineTo(0, -18);
    c.lineTo(14, 0);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(36,33,30,0.7)';
    c.lineWidth = 0.8;
    c.stroke();
  }

  // ── the flat layer: marks on the ground, names, weather ──

  function groundRing(x, y, r, color, width, dash) {
    octx.strokeStyle = color;
    octx.lineWidth = width;
    octx.setLineDash(dash || []);
    octx.beginPath();
    for (let k = 0; k <= 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const [px, py] = worldToScreen(x + Math.cos(a) * r, y + Math.sin(a) * r);
      if (k) octx.lineTo(px, py);
      else octx.moveTo(px, py);
    }
    octx.stroke();
    octx.setLineDash([]);
  }

  let motes = null;

  function drawOverlay(dt) {
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.clearRect(0, 0, W, H);
    const w = s.world;
    // marks on the ground
    if (highlight) groundRing(highlight.x, highlight.y + 2, 16 + Math.sin(t * 4) * 2, 'rgba(168,50,42,0.75)', 1.8);
    const path = E.pathOf(s);
    if (path?.length) {
      const [gx, gy] = path[path.length - 1];
      groundRing(gx, gy, 7, 'rgba(168,50,42,0.8)', 2.2);
      octx.strokeStyle = 'rgba(168,50,42,0.45)';
      octx.setLineDash([4, 6]);
      octx.lineWidth = 1.6;
      octx.beginPath();
      const [sx, sy] = worldToScreen(w.x, w.y);
      octx.moveTo(sx, sy);
      for (const [px, py] of path.slice(0, 6)) {
        const [qx, qy] = worldToScreen(px, py);
        octx.lineTo(qx, qy);
      }
      octx.stroke();
      octx.setLineDash([]);
    }
    if (tapMark && t - tapMark.t < 0.6) {
      const k = (t - tapMark.t) / 0.6;
      groundRing(tapMark.x, tapMark.y, 6 + k * 18, `rgba(168,50,42,${0.6 * (1 - k)})`, 1.6);
    }
    groundRing(w.x, w.y, 11, 'rgba(168,50,42,0.3)', 2);
    hush += ((CB.inCombat(s) ? 1 : 0) - hush) * (dt ? Math.min(1, dt * 4) : 1);
    drawLabels();
    drawSceneBubbles();
    drawSpeechBubbles();
    drawPlaceNames();
    const C = CB.combatOf(s);
    if (C.beasts?.length || C.shots.length || C.fx.length || C.pops.length) drawCombatOverlay(octx, worldToScreen, 1, s, C, LOOKS.player, t, FONT, rich() ? spells : null);
    // (3.0) the lightning over 雷澤
    if (SKY) for (const b of bolts(t, w.x, w.y, 1000)) drawBolt(octx, worldToScreen, 1, b, 300);
    paperAndWeather(dt);
  }

  // ── the air (精細): wind, the clouds' shadows, what floats in it ──

  /** How hard it blows, by the weather (1: a light breeze). */
  const WINDS = { cloudy: 1.25, rain: 1.35, storm: 2.3, gale: 2.7, sandstorm: 2.4, blizzard: 2.4, snow: 0.8, fog: 0.45, heat: 0.5, chui: 0.9, hu: 0.6 };
  const UNDER_CLOUD = { clear: [0.3, 0.57], heat: [0.12, 0.62], cloudy: [0.34, 0.44], snow: [0.14, 0.5] };
  let wind = 1;
  let shaftT = 0;
  const shaftAt = { x: 1e9, y: 1e9 };

  function airAndWind(dt) {
    const w = weatherNow(s);
    const under = (moodOf(s.player.loc).sun ?? 1) < 0.5;
    const calm = LAMP || under;
    const blows = under ? 0 : LAMP ? 0.25 : WINDS[w.id] ?? 1;
    wind += (blows - wind) * (dt ? Math.min(1, dt * 0.5) : 1);
    // the shadows of clouds going over (天傾 has no clouds: its sky is too low for any)
    const [much, thick] = (!calm && UNDER_CLOUD[w.id]) || [0, 0.5];
    const P = env.u.uPassing.value;
    P.x -= 17 * wind * dt;
    P.y -= 5 * wind * dt;
    P.z += (much * (1 - 0.6 * env.u.uDark.value) - P.z) * (dt ? Math.min(1, dt * 0.4) : 1);
    P.w = thick;
    // the ground wet in the rain, and drying after it
    const U = env.u.uWet;
    U.value = !w.wet || under ? Math.max(0, dt ? U.value - dt * 0.02 : 0) : Math.min(1, dt ? U.value + dt * 0.12 : 1);
    const pour = env.u.uPour;
    pour.value += ((w.wet && !under ? 1 : 0) - pour.value) * (dt ? Math.min(1, dt * 0.8) : 1);
    if (!air) return;
    const [fall, count] = fallOf(s, season);
    const pours = fall === 'rain' || fall === 'storm';
    const hard = pours || fall === 'snow' || fall === 'sand' || fall === 'blizzard';
    const falling = hard ? fall : motes || fall;
    const day = 1 - Math.min(1, env.u.uDark.value * 1.8);
    const woods = wooded(focus.x, focus.y - 80);
    const clear = hard || w.fog ? 0 : 1 - Math.min(1, w.dim * 2.4);
    // light comes down in shafts when it is low, and where there are leaves for it to come through
    const low = 1 - Math.max(0, Math.min(1, (env.u.uSunDir.value.y - 0.4) / 0.4));
    const shafts = calm || hard ? 0 : (0.1 + 0.25 * woods + 0.75 * low) * (day + 0.3 * env.u.uShadowOn.value * (1 - day)) * (w.fog ? 0.8 : 0.25 + 0.75 * clear) * 1.5;
    const dist = distance();
    air.update(dt, {
      falling, much: falling === 'paper' ? count / 26 : falling === 'mote' ? 1 - 0.3 * day : falling === 'petal' || falling === 'leaf' ? treesAbout() : 1,
      motes: under ? 0.5 : clear * day * (0.45 + 0.55 * woods),
      rain: pours && !under ? (fall === 'storm' ? 1 : 0.6) : 0, shafts, wind,
    }, { x: focus.x, z: focus.y, w: Math.max(700, (W / zoom) * 1.5), d: Math.max(700, (H / zoom) * 2.3), h: 320 * Math.max(1, Math.min(1.8, dist / 700)), eye: dist });
    shaftT -= dt;
    if (shafts > 0.01 && ((shaftT <= 0 && Math.hypot(shaftAt.x - focus.x, shaftAt.y - focus.y) > 80) || shaftAt.x > 1e8)) {
      shaftT = 0.4;
      shaftAt.x = focus.x;
      shaftAt.y = focus.y;
      air.light(shaftsAbout());
    }
  }

  /** Petals and leaves come off trees: how many there are about (0.1…1). */
  const treeAt = { x: 1e9, y: 1e9, k: 1 };
  function treesAbout() {
    if (Math.hypot(treeAt.x - focus.x, treeAt.y - focus.y) > 60) {
      treeAt.x = focus.x;
      treeAt.y = focus.y;
      let n = 0;
      for (const d of world().decor) if (Math.abs(d.x - focus.x) < 560 && Math.abs(d.y - focus.y) < 480 && (d.kind === 'leaf' || d.kind === 'willow' || d.kind === 'dark' || d.kind === 'poplar')) n++;
      treeAt.k = Math.max(0.1, Math.min(1, n / 16));
    }
    return treeAt.k;
  }

  /** Where the light comes down through the leaves: always the same places, by the trees. */
  function shaftsAbout() {
    const { terr } = world();
    const S = 128;
    const list = [];
    for (let j = Math.floor((focus.y - 1000) / S); j <= (focus.y + 380) / S; j++) {
      for (let i = Math.floor((focus.x - 900) / S); i <= (focus.x + 900) / S; i++) {
        const x = (i + hash2(i, j, 611)) * S;
        const y = (j + hash2(i, j, 612)) * S;
        const c = Math.floor(x / CELL);
        const r = Math.floor(y / CELL);
        if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
        const k = terr[r * COLS + c];
        if (hash2(i, j, 613) > (k === T.DEEP ? 0.72 : k === T.FOREST ? 0.6 : k === T.GRASS || k === T.TALLGRASS ? 0.07 : 0)) continue;
        list.push([x, heightAt(x, y) - 4, y, hash2(i, j, 614), 270 + 170 * hash2(i, j, 615), 22 + 58 * hash2(i, j, 616), Math.hypot(x - focus.x, y - focus.y)]);
      }
    }
    return list.sort((a, b) => a[6] - b[6]);
  }

  function paperAndWeather(dt) {
    // weather and paper; a region's own motes over the season's
    const dark = E.darkOf(s);
    const fireflies = dark > 0.6 && (season === 'summer' || season === 'spring') && !['qingshi_town', 'luoxia_market', 'qingyun_sect'].includes(s.player.loc) && !arid(s.player.loc);
    // what falls: rain or snow when the weather brings it; else the region's own motes, fireflies, the season's petals and leaves
    const [fall, count] = fallOf(s, season);
    const wet = fall === 'rain' || fall === 'storm' || fall === 'snow' || fall === 'sand' || fall === 'blizzard';
    const kind = wet ? fall : motes || (fireflies ? 'firefly' : fall);
    // (3.1) in the rich picture they are out in the world itself (airAndWind), and the paper's grain is the pipeline's
    if (rich()) {
      drawSkyVeil(octx, s, W, H, t, worldToScreen);
      return;
    }
    if (!reduce && kind) {
      if (particleKind !== kind) {
        particleKind = kind;
        particles = makeParticles(kind, stream(5), W, H, kind === motes ? 26 : kind === 'firefly' ? 18 : count);
      }
      drawParticles(octx, kind, particles, W, H, dt * 1000, t * 1000, false);
    }
    drawSkyVeil(octx, s, W, H, t, worldToScreen);
    if (!grain) {
      const gc = document.createElement('canvas');
      gc.width = gc.height = 128;
      const g = gc.getContext('2d');
      const r = stream(9);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(80,60,30,0.05)' : 'rgba(255,255,255,0.06)';
        g.fillRect(r() * 128, r() * 128, 1, 1);
      }
      grain = octx.createPattern(gc, 'repeat');
    }
    octx.fillStyle = grain;
    octx.fillRect(0, 0, W, H);
    const v = octx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(60,48,30,0)');
    v.addColorStop(1, 'rgba(60,48,30,0.16)');
    octx.fillStyle = v;
    octx.fillRect(0, 0, W, H);
  }

  /** Over someone's head. (In the round they stand straight up at the sides of the picture as well: gl/figure.js.) */
  function overHead(x, y, up) {
    const [sx, sy] = worldToScreen(x, y, up);
    if (!rich()) return [sx, sy];
    return [worldToScreen(x, y)[0] * 0.82 + sx * 0.18, worldToScreen(x, y, up * 0.86)[1] - 3 * zoom];
  }

  /** ((3.1) 0 … 1: how far the world's own words have stepped back for a fight.) */
  let hush = 0;

  function drawLabels() {
    const w = s.world;
    const labels = [];
    const label = (x, y, up, text, a, kind) => {
      a *= 1 - (kind === 'who' || kind === 'this' ? 0.6 : 0.85) * hush;
      const [sx, sy] = kind === 'who' ? overHead(x, y, up) : worldToScreen(x, y, up);
      if (sx < -60 || sx > W + 60 || sy < -20 || sy > H + 20) return;
      labels.push({ x: sx, y: sy, text, a, kind });
    };
    // ((3.0) whoever is fighting has a name of their own over them, and is not where they would be)
    const inFight = CB.fightingPeople(s);
    for (const n of E.peopleInWorld(s)) {
      const d = Math.hypot(n.x - w.x, n.y - w.y);
      if ((n.inside && d > E.DOOR) || inFight.has(n.id)) continue;
      if (d < 260) label(n.x, n.y, 47, n.name, n.named ? 1 : 0.8, 'who');
    }
    if (highlight && highlight.kind !== 'npc' && highlight.kind !== 'folk') label(highlight.x, highlight.y, highlight.kind === 'herb' ? 28 : 50, highlight.name, 1, 'this');
    for (const p of POIS) {
      if (!p.verb || highlight?.id === p.id) continue;
      const d = Math.hypot(p.x - w.x, p.y - w.y);
      if (d > 220 || !E.poiVisible(s, p)) continue;
      label(p.x, p.y, 46, E.poiName(s, p), 0.6, 'where');
    }
    // (a scene that waits for you, close enough to read what it is)
    for (const sc of E.scenesInWorld(s)) {
      const lead = leadOf(sc);
      if (sc.state === 'idle' && nameShown(sc)) label(lead.x, lead.y, 46, sc.def.name, 0.75, 'scene');
    }
    // (you, from the feet to the crown: names keep off you)
    const up = E.liftOf(s).z;
    const [fx, fy] = worldToScreen(w.x, w.y, up);
    const top = overHead(w.x, w.y, up + 47)[1] + 6;
    drawNames(octx, labels, { font: FONT, size: 11, h: 16, pad: 10, line: 0.7, paper: 0.85, you: { x: fx, y: (fy + top) / 2, w: 22 * zoom, h: Math.max(8, fy - top) } });
  }

  const leadOf = (sc) => sc.actors.find((a) => a.a !== 'prop') || sc.actors[0];
  const nameShown = (sc) => Math.hypot(sc.x - s.world.x, sc.y - s.world.y) < 230 && sc.def.start === 'touch';

  /** What people are saying as you pass. */
  function drawSpeechBubbles() {
    const w = s.world;
    const said = [];
    const inFight = CB.fightingPeople(s);
    for (const n of E.peopleInWorld(s)) if (n.say && !inFight.has(n.id) && !(n.inside && Math.hypot(n.x - w.x, n.y - w.y) > E.DOOR)) said.push([n.x, n.y, n.say]);
    for (const fk of E.folkInWorld(s)) {
      const say = E.sayingOf(s, fk);
      if (say) said.push([fk.x, fk.y, say]);
    }
    for (const [x, y, text] of said) {
      const [sx, sy] = overHead(x, y, 64);
      if (sx < -90 || sx > W + 90 || sy < -10 || sy > H + 60) continue;
      drawSpeech(octx, sx, sy, text, { font: FONT, size: 11 });
    }
  }

  /** Over a scene that waits for you: a little bubble, so you notice it from afar. */
  function drawSceneBubbles() {
    const w = s.world;
    for (const sc of E.scenesInWorld(s)) {
      if (sc.state !== 'idle') continue;
      const d = Math.hypot(sc.x - w.x, sc.y - w.y);
      const lead = leadOf(sc);
      // close enough to read what it is: its name (drawLabels); further off, only that something is there
      if (!sc.def.bubble || nameShown(sc) || d > 520 || d < 70) continue;
      const [bx, by0] = overHead(lead.x, lead.y, 50);
      const by = by0 + Math.sin(t * 3 + sc.uid) * 2;
      if (bx < -20 || bx > W + 20 || by < -20 || by > H + 20) continue;
      octx.fillStyle = 'rgba(250,246,236,0.95)';
      octx.strokeStyle = 'rgba(35,32,27,0.55)';
      octx.lineWidth = 1;
      octx.beginPath();
      octx.ellipse(bx, by, 11, 9, 0, 0, Math.PI * 2);
      octx.moveTo(bx - 3, by + 8);
      octx.lineTo(bx, by + 14);
      octx.lineTo(bx + 3, by + 8);
      octx.fill();
      octx.stroke();
      octx.font = `700 12px ${FONT}`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillStyle = sc.def.bubble === '！' ? 'rgba(168,50,42,0.95)' : 'rgba(35,32,27,0.9)';
      octx.fillText(sc.def.bubble, bx, by + 0.5);
    }
  }

  /** Names of places you have heard of but not been to (on this map), written over the clouds. */
  function drawPlaceNames() {
    const f = fogOf(s);
    octx.font = `700 ${Math.round(16 + 6 * zoom)}px ${FONT}`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    for (const [id, n] of Object.entries(NODES)) {
      if (!s.nodes[id]?.known || s.nodes[id]?.visited || mapOf(id) !== s.world.map) continue;
      const [lx, ly] = n.label || n.at || [];
      if (lx === undefined) continue;
      const i = Math.floor(lx / CELL);
      const j = Math.floor(ly / CELL);
      if (f.bits[j * COLS + i]) continue;
      const [sx, sy] = worldToScreen(lx, ly, 70);
      if (sx < -100 || sx > W + 100 || sy < -40 || sy > H + 40) continue;
      octx.fillStyle = 'rgba(80,72,62,0.6)';
      octx.fillText(n.name, sx, sy);
      octx.fillStyle = 'rgba(168,50,42,0.55)';
      octx.fillText('？', sx, sy + 24);
    }
  }

  // ── each frame ──

  function draw(dt, snap = false) {
    const nowSeason = seasonLook(seasonOf(s.day));
    if (nowSeason !== season) season = nowSeason;
    env.u.uTime.value = t;
    env.setLight(s.tod, E.darkOf(s), season, LAMP ? lightOf(s) : null);
    motes = regionMood(dt);
    weatherLight();
    // ((3.0) inside the pillar: past the last of the rock, the dark — see below)
    const rock = !!POCKETS?.[s.player.loc]?.rock;
    if (rock) renderer.setClearColor(0x0d0c0e, 1);
    else renderer.setClearColor(env.u.uHaze.value, 1);
    // a fight's ground: trees on it stand back (reaching toward the eye: a crown just in front could hide a fighter)
    if (hush > 0.03) env.u.uClear.value.set(s.world.x, s.world.y + 40, 125 * Math.min(1, hush * 1.15));
    else env.u.uClear.value.set(0, 0, 0);
    env.u.uMe.value.set(s.world.x, s.world.y, 1);
    env.u.uRim.value = season === 'winter' ? 0.75 : 0;
    const C = CB.combatOf(s);
    const me = C.me;
    const marks = C.on || C.preview || C.fx.length || C.pools.length || C.bursts?.length || (me && (me.shield > 0 || me.target || me.ward || me.regen)) || (C.beasts || []).some((b) => b.state === 'windup' || b.state === 'leap');
    env.groundMarks(s.world.x, s.world.y, marks ? (g, k) => drawGroundMarks(g, s, C, CB.kitOf(s), k, { round: rich() }) : null);
    followCamera(dt, snap);
    // in fog (and a little in rain) the haze comes closer
    env.u.uHazeRange.value.multiplyScalar(sky.reach);
    updateFog();
    terrain.update(focus.x, focus.y, season, dt, snap ? 12 : 1);
    // (3.1) what the eye takes in, with room for what reaches or casts into it: only the trees of that go to the GPU
    const v = inView();
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, , z] of v) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
    if (decor.update(season, x0 - 240, z0 - 320, x1 + 240, z1 + 240)) shadow?.stale();
    // ((2.2) on the night of 甲子七夕, a map the great river runs through: running backwards)
    water.update(season, !!EDGE_RIVER && riverBackwards(s));
    // (2.0) on the sea, the tide: up over the flats at high water (as high as they stand when they go under), down at low
    if (SEA_REGION) water.tide(TIDE_SWING * (tideAt(s.tod) - COVERS) + 1);
    // (2.2) and 海市's stones down under the sea, but on the night of the full moon
    if (env.sink(sunkCovers(s))) shadow?.stale();
    standing(dt, snap);
    lightsAndMists(dt);
    // ((3.0) inside the pillar there is no cloud over what you have not walked: only the rock, and the dark)
    clouds.group.visible = !rock && anyUnseen(dt, x0 - 240, z0 - 320, x1 + 240, z1 + 240);
    if (rich()) richPicture(dt);
    else renderer.render(scene, camera);
    drawOverlay(dt);
  }

  // ── the rich picture ──

  const corners = [];

  /** The ground the eye takes in (its four corners, and the middle), and what stands over it: what the shadows are taken for. */
  function inView() {
    corners.length = 0;
    const far = distance() * 2.1;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]]) {
      ray.setFromCamera(new THREE.Vector2(sx, sy), camera);
      const o = ray.ray.origin;
      const d = ray.ray.direction;
      const k = d.y < -0.02 ? Math.min(far, (focus.h - o.y) / d.y) : far;
      const x = o.x + d.x * k;
      const z = o.z + d.z * k;
      corners.push([x, focus.h - 30, z], [x, focus.h + 70, z]);
    }
    return corners;
  }

  /** Is there a house between you and the eye? (0…1, coming and going softly) */
  let hid = 0;
  function hidden(x, y, z) {
    const c = camera.position;
    const d = [c.x - x, c.y - y, c.z - z];
    const from = [x, y, z];
    const through = (b) => {
      let t0 = 0.004;
      let t1 = 1;
      for (let k = 0; k < 3 && t0 < t1; k++) {
        const inv = 1 / (d[k] || 1e-6);
        const a = (b[k] - from[k]) * inv;
        const e = (b[k + 3] - from[k]) * inv;
        t0 = Math.max(t0, Math.min(a, e));
        t1 = Math.min(t1, Math.max(a, e));
      }
      return t0 < t1;
    };
    for (const b of buildings.boxes) {
      if (b[5] < z - 4 || b[2] > z + 700 || b[3] < x - 300 || b[0] > x + 300) continue;
      // (its walls, up to the eaves; its roof, narrower: behind the ridge with your head over it you are not hidden)
      const w = (b[3] - b[0]) * 0.06;
      const wd = b[5] - b[2];
      const h = b[4] - b[1];
      if (through([b[0] + w, b[1], b[2] + wd * 0.06, b[3] - w, b[1] + h * 0.52, b[5] - wd * 0.06])) return true;
      if (through([b[0] + w * 2, b[1] + h * 0.52, b[2] + wd * 0.28, b[3] - w * 2, b[1] + h * 0.86, b[5] - wd * 0.28])) return true;
    }
    return false;
  }

  // (in a fight the nearest of them that a house hides are seen through it too: three at the most)
  const peeks = [1, 2, 3].map(() => ({ uid: null, k: 0 }));
  function peekAtFoes(dt, pw, ph) {
    const w = s.world;
    const near = CB.inCombat(s) ? (CB.combatOf(s).beasts || []).filter((b) => b.aggro && !/^(dead|gone|vanished)$/.test(b.state) && b.side !== 'ally' && Math.hypot(b.x - w.x, b.y - w.y) < 420) : [];
    const want = near.map((b) => ({ b, d: Math.hypot(b.x - w.x, b.y - w.y), h: heightAt(b.x, b.y) + Math.min(20, (b.R?.tall || 30) * 0.42) })).sort((a, b) => a.d - b.d).slice(0, 6).filter((q) => hidden(q.b.x, q.h, q.b.y)).slice(0, 3);
    for (const q of want) if (!peeks.some((p) => p.uid === q.b.uid)) {
      const free = peeks.find((p) => !p.k && !want.some((o) => o.b.uid === p.uid)) || peeks.find((p) => !want.some((o) => o.b.uid === p.uid));
      if (free) Object.assign(free, { uid: q.b.uid, k: 0 });
    }
    peeks.forEach((p, i) => {
      const q = want.find((o) => o.b.uid === p.uid);
      if (q) Object.assign(p, { x: q.b.x, y: q.b.y, h: q.h, wide: Math.max(32, 22 + (q.b.R?.body || 9) * 1.2) });
      p.k += ((q ? 1 : 0) - p.k) * Math.min(1, dt * 7 + (dt ? 0 : 1));
      const u = env.u.uPeek.value[i + 1];
      if (p.k < 0.02) {
        if (!q) p.k = 0;
        u.z = 0;
        return;
      }
      v3.set(p.x, p.h, p.y);
      const off = v3.distanceTo(camera.position);
      v3.project(camera);
      u.set((v3.x + 1) * 0.5 * pw, (v3.y + 1) * 0.5 * ph, p.wide * p.k * zoom * (ph / H), off - 14);
    });
  }

  // still water in view, and which: a few looks over the ground the eye takes in, now and then
  let wet = null;
  let wetT = 0;
  function waterInView(dt) {
    wetT -= dt;
    if (wetT > 0 && dt) return wet === 'open' ? water.open : wet;
    wetT = 0.25;
    const seen = new Map();
    const far = distance() * 2.4;
    for (let j = -5; j <= 5; j++) {
      for (let i = -5; i <= 5; i++) {
        ray.setFromCamera(new THREE.Vector2(i / 5, j / 5), camera);
        const o = ray.ray.origin;
        const d = ray.ray.direction;
        if (d.y > -0.05) continue;
        const k = Math.min(far, (focus.h - o.y) / d.y);
        const x = o.x + d.x * k;
        const z = o.z + d.z * k;
        const l = waterAt(x, z);
        if (l === null) continue;
        const id = l === LEVEL.river ? 'open' : l;
        seen.set(id, (seen.get(id) || 0) + 1 / (1 + Math.hypot(x - focus.x, z - focus.y) / 260));
      }
    }
    wet = [...seen].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    return wet === 'open' ? water.open : wet;
  }

  function richPicture(dt) {
    enrich();
    const [pw, ph] = pipe.size;
    if (!pipe.target) resize();
    airAndWind(dt);
    // (dry country has few flowers, 天傾 none, and little grass)
    grass.update(focus.x, focus.y - 110 / zoom, season, wind, LAMP ? 0 : arid(s.player.loc) ? 0.45 : 1, LAMP ? 0.5 : 1);
    if (env.u.uShadowOn.value > 0.01 || !shadow.ready) shadow.render(corners);
    figs.shade(renderer, focus.x, focus.y - 160);
    // where you stand on the screen: what is between is thinned about it
    const w = s.world;
    const g = heightAt(w.x, w.y) + E.liftOf(s).z;
    v3.set(w.x, g + 18, w.y);
    const off = v3.distanceTo(camera.position);
    // the leaves part about you, and about the nearest few things you ought to see
    const part = env.u.uPart.value;
    part[0].set(w.x, g + 12, w.y, CB.inCombat(s) ? 175 : 140);
    show.sort((a, b) => a[2] - b[2]);
    for (let k = 1; k < 4; k++) {
      const q = show[k - 1];
      if (q) part[k].set(q[0], heightAt(q[0], q[1]) + 8, q[1], 76 * Math.min(1, (470 - q[2]) / 130));
      else part[k].w = 0;
    }
    v3.project(camera);
    hid += ((hidden(w.x, g + 26, w.y) ? 1 : 0) - hid) * Math.min(1, dt * 7 + (dt ? 0 : 1));
    env.u.uPeek.value[0].set((v3.x + 1) * 0.5 * pw, (v3.y + 1) * 0.5 * ph, hid < 0.02 ? 0 : 58 * hid * zoom * (ph / H), off - 14);
    peekAtFoes(dt, pw, ph);
    const level = waterInView(dt);
    if (level === null) mirror.off();
    else {
      figs.mirrored(true);
      mirror.render(scene, camera, level);
      figs.mirrored(false);
    }
    renderer.setRenderTarget(pipe.target);
    renderer.render(scene, camera);
    grade(dt);
    pipe.finish(camera, W * dpr, H * dpr);
  }

  let inWoods = 0;
  let tone = null;
  let toneAt = null;
  /** The hour's colours over the finished picture. */
  function grade(dt) {
    const L = pipe.look;
    const dist = distance();
    const dark = env.u.uDark.value;
    L.uFocus.value.set(dist, 210 / Math.sqrt(zoom), 380 / Math.sqrt(zoom));
    L.uSoft.value = CB.inCombat(s) ? 0.45 : 0.9;
    L.uGlow.value = 0.85;
    // (the eye gets used to a wood's shade)
    inWoods += (wooded(focus.x, focus.y) - inWoods) * 0.03;
    const k = 1 + 0.2 * inWoods * (1 - dark);
    // ((3.0.5) and each land, each hour, each weather lays its own wash over it, coming on slowly: gl/tones.js)
    const to = toneOf(mapId(), s.tod, dark, LAMP ? null : weatherNow(s));
    const go = tone && toneAt === mapId() ? Math.min(1, dt * 0.9) : 1;
    toneAt = mapId();
    if (go === 1) tone = to;
    else {
      for (const w of ['shade', 'light']) for (let i = 0; i < 3; i++) tone[w][i] += (to[w][i] - tone[w][i]) * go;
      tone.contrast += (to.contrast - tone.contrast) * go;
      tone.colour += (to.colour - tone.colour) * go;
    }
    L.uShadowTint.value.set(tone.shade[0] * k, tone.shade[1] * k, tone.shade[2] * k);
    L.uLightTint.value.set(tone.light[0] * k, tone.light[1] * k, tone.light[2] * k);
    L.uGrade.value.set(tone.contrast, tone.colour, 0, 0.3);
    // what a heavy blow, a bolt, a star come down does to the picture itself
    spells.look(L, (x, h, y) => {
      v3.set(x, h, y).project(camera);
      return [(v3.x + 1) * 0.5, (v3.y + 1) * 0.5];
    }, zoom / H);
  }

  function applyQuality() {
    asked = 0;
    // the lighter picture: fewer pixels, one layer of cloud
    clouds.group.children.forEach((m, n) => (m.visible = q === 'high' || n === 0));
    env.u.uFine.value = q === 'high' ? 1 : 0;
    env.setFx(rich());
    terrain.rich = rich();
    enrich();
    if (grass) grass.mesh.visible = rich();
    if (air) air.group.visible = rich();
    if (spells) {
      spells.group.visible = rich();
      spells.clear();
    }
    cards.cast.visible = rich();
    cards.setRes(rich() ? 3 : 2);
    resize();
  }

  /**
   * (3.1) Drawn coarser when frames come late, finer again when they have long come on time (never back to what was too
   * much). A phone saving its battery gives a frame every other turn whatever is asked of it: if fewer points win
   * nothing, the picture goes back to its finest and is left alone.
   */
  let late = 0;
  let seen = 0; // frames since it last changed, and how long they took together (the first few are not like the rest)
  let spent = 0;
  function pace(raw) {
    if (useless > 1) return;
    if (++seen > 4) spent += raw * 1000;
    const each = seen > 4 ? spent / (seen - 4) : frameEMA;
    late = frameEMA > 23 ? late + raw : 0;
    calm = frameEMA < 18 ? calm + raw : 0;
    if (late > 1.6 && seen > 14 && step < STEPS.length - 1) {
      if (before && each > before * 0.93) useless++;
      else useless = 0;
      before = each;
      tooFine = step;
      setStep(useless > 1 ? 0 : each > 75 ? STEPS.length - 1 : step + 1);
    } else if (calm > 25 && step > tooFine + 1) {
      setStep(step - 1);
    }
  }

  function setStep(next) {
    step = next;
    scale = STEPS[step];
    late = 0;
    calm = 0;
    seen = 0;
    spent = 0;
    resize();
  }

  /**
   * (3.0.2) A picture that cannot be drawn must not stop the world: it is let go and the next one tried. If they go on
   * failing, the lighter picture takes over (it is drawn another way); if that fails too, the page is told.
   */
  let failed = 0;
  /**
   * (3.0.5) What GL refuses to draw is no error to the page: things are only not there. GL tells when it is asked, but to
   * ask is to wait for it: so only in the first frames of a picture (and after a change of it). What is refused is made
   * anew; if it still is, and there is nothing to be seen, the picture counts as one that cannot be drawn.
   */
  let asked = 0;
  function refused() {
    const gl = renderer.getContext();
    let bad = 0;
    for (let k = 0, e; k < 8 && (e = gl.getError()); k++) if (e === gl.INVALID_OPERATION || e === gl.INVALID_FRAMEBUFFER_OPERATION) bad = e;
    return bad;
  }
  /** Is the middle of the picture all of one colour? (asked right after it was drawn) */
  function blank() {
    const gl = renderer.getContext();
    const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
    const px = new Uint8Array(4);
    const [lo, hi] = [[255, 255, 255], [0, 0, 0]];
    for (let k = 0; k < 15; k++) {
      gl.readPixels(Math.floor(w * (0.3 + 0.1 * (k % 5))), Math.floor(h * (0.35 + 0.15 * Math.floor(k / 5))), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (let c = 0; c < 3; c++) {
        lo[c] = Math.min(lo[c], px[c]);
        hi[c] = Math.max(hi[c], px[c]);
      }
    }
    return hi.every((v, c) => v - lo[c] < 16);
  }
  function drawSafely(dt) {
    try {
      draw(dt);
      if (asked < 8) {
        asked += 1;
        const bad = refused();
        // (what the making of things left behind is not of this picture)
        if (bad && asked > 2) {
          console.error(`GL would not draw (${bad})`);
          shadow?.lost();
          if (asked === 8 && blank()) {
            failed = 5;
            throw new Error('nothing to be seen');
          }
        }
      }
      failed = 0;
    } catch (e) {
      failed += 1;
      if (failed < 3) console.error(e);
      if (failed !== 6) return;
      failed = 0;
      const flat = q === 'low';
      if (!flat) {
        q = 'low';
        applyQuality();
      }
      onBroken?.(flat);
    }
  }

  function frame(now) {
    if (!running) return;
    // (asked for before anything else: whatever goes wrong below, the world goes on)
    raf = requestAnimationFrame(frame);
    const raw = (now - (last || now)) / 1000;
    const dt = Math.min(0.1, raw);
    last = now;
    // watch for a device that cannot keep up, and lighten the load
    if (raw > 0 && raw < 1 && !idle?.() && t > 4) {
      frameEMA += (raw * 1000 - frameEMA) * 0.05;
      if (rich()) pace(raw);
      slowT = frameEMA > 40 && (!rich() || step === STEPS.length - 1 || useless > 1) ? slowT + raw : 0;
      if (slowT > 4 && q === 'high' && onSlow) {
        q = 'low';
        applyQuality();
        onSlow();
        onSlow = null;
      }
    }
    t += dt;
    onFrame?.(dt);
    // (the UI stopped the world as this frame was stepped: another map is coming; nothing more to draw here)
    if (!running) return;
    if (s && (!idle?.() || now - lastDraw > 180)) {
      drawSafely(Math.min(0.2, (now - (lastDraw || now)) / 1000));
      lastDraw = now;
    }
  }

  return {
    is3D: true,
    /** The time it draws by (the sound of what it shows keeps to it: audio/director.js). */
    clock: () => t,
    setState(next) {
      s = next;
      if (s) {
        E.ensureWorld(s);
        lastPos = null;
        fogFor = null;
        if (W > 1) followCamera(0, true);
        inWoods = wooded(focus.x, focus.y);
      }
    },
    resize,
    start() {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    redraw() {
      if (s) draw(0, true);
    },
    screenToWorld,
    worldToScreen,
    get zoom() {
      return zoom;
    },
    setZoom(z) {
      zoom = Math.max(ZMIN, Math.min(ZMAX, z));
      ownZoom = true;
      if (s && !E.airborne(s)) flyZoomFrom = null;
    },
    setHighlight(tg) {
      highlight = tg;
    },
    setQuality(next) {
      q = next;
      onSlow = null;
      // (asked for: from the finest again, and as fine as it can keep up with)
      step = 0;
      scale = 1;
      tooFine = -1;
      before = useless = late = calm = seen = spent = 0;
      applyQuality();
    },
    markTap(x, y) {
      tapMark = { x, y, t };
    },
    snap() {
      if (s) followCamera(0, true);
    },
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      terrain.dispose();
      decor.dispose();
      buildings.dispose();
      water.dispose();
      clouds.dispose();
      cards.dispose();
      glows.lights.dispose();
      glows.mists.dispose();
      glows.shadows.dispose();
      glows.pools.dispose();
      pipe?.dispose();
      shadow?.dispose();
      lamps?.dispose();
      grass?.dispose();
      mirror?.dispose();
      air?.dispose();
      figs?.dispose();
      spells?.dispose();
      env.u.uMeadow.value?.dispose();
      env.u.uKinds.value?.dispose();
      env.dispose();
      renderer.dispose();
      // (the canvas goes with this world: let its drawing context go now, not whenever the browser gets round to it —
      // crossing into another map more than a few times would otherwise run out of them)
      renderer.forceContextLoss();
      overlay.remove();
    },
  };
}
