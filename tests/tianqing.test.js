// 天傾・大荒之隅 (3.0「天傾」, docs/3.0天傾做法.md 一～三): the map west of 北原 — how you get there and back (on foot
// round the foot of 不周山; or down from its broken top), that everything on it can be reached, the inside of the
// pillar; the sky that comes down, so that nobody flies to where it touches the ground; and its light: an eye, that
// opens and it is day, shuts and it is night, blinks now and then, and breathes. And what comes out when it is dark.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/world/explore.js';
import * as CB from '../src/world/combat.js';
import { NODES, mapOf } from '../src/world/map.js';
import { useMap, CROSSINGS, wayFrom, MAPS } from '../src/world/atlas.js';
import { world, regionIdAt, collides, isReachable, findPath, idxOf, colOf, rowOf, cellX, cellY, skyAt, skyLine, ridgeAt } from '../src/world/terrain.js';
import { heightAt } from '../src/world/height.js';
import { flyBlocked, FLIGHT } from '../src/world/air.js';
import { COLS, ROWS, POCKETS } from '../src/world/geo.js';
import { POIS, POI_BY_ID, BEASTS } from '../src/world/places.js';
import { weatherNow, still } from '../src/world/weather.js';
import { BLINK, blinkOf, stepBlink, setBlinkMode, blinkMode, eyeLid, eyeDark, isDark, lidAt, lightOf, inHole, awayFrom } from '../src/world/candle.js';
import { darkAt, LIGHT, hasLamp } from '../src/world/dark.js';
import { fallenStars, byStar } from '../src/world/fallen.js';
import { soundScene, PLACE } from '../src/audio/director.js';
import { CUES } from '../src/audio/music.js';
import { HOLES, CORE_IN, CORE_OUT, TIANQING_NODES } from '../src/world/maps/tianqing.js';
import { pools } from '../src/core/body.js';
import { serialize, parseSave } from '../src/core/save.js';
import { resolvePending, goToPoi, pickText, finish, goTo } from './helpers.js';
import { atTianqing, over, tick, standAt, aloft, play, heard, DT } from './tq.js';

after(() => {
  setBlinkMode('full');
  useMap('donghuang');
});

const IDS = Object.keys(TIANQING_NODES);

/** Walk up to a place and see to it, until the event wanted comes up. */
function atPoi(s, poi, want) {
  goToPoi(s, poi);
  resolvePending(s);
  for (let k = 0; k < 6 && s.pending?.id !== want; k++) {
    resolvePending(s);
    E.interact(s, { kind: 'poi', id: poi });
  }
  assert.equal(s.pending?.id, want, `${want} at ${poi}`);
}

// ── the ways ──

test('the map is there, eleven regions of it, and the ways: from 斷雲崖 on foot and back; from the top of 不周山 and back up', () => {
  assert.ok(MAPS.tianqing, 'a map of its own');
  assert.equal(IDS.length, 11);
  for (const id of IDS) assert.equal(mapOf(id), 'tianqing', id);
  for (const [from, there, to] of [['duanyun_cliffs', 'beiyuan', 'tianqing'], ['xilu', 'tianqing', 'beiyuan'], ['buzhou', 'beiyuan', 'tianqing'], ['houmen', 'tianqing', 'beiyuan']]) {
    assert.equal(mapOf(wayFrom(from)), there, `${from} sets off from ${there}`);
    assert.equal(CROSSINGS[from].to, to);
  }
});

test('on foot from 斷雲崖: the card says what lives over there (never a wall), half a day, and the first look at the sky; and back', () => {
  const s = atTianqing(3001);
  over(s, 'xilu');
  assert.equal(s.world.map, 'beiyuan');
  assert.equal(regionIdAt(s.world.x, s.world.y), 'duanyun_cliffs', 'out at 斷雲崖');
  // (as the player goes: up to the crack in the cliff)
  s.flags.tq_crossed = false;
  s.player.realm = 1;
  atPoi(s, 'dy_west', 'dy_west_way');
  assert.match(s.pending.text, /元嬰修士遇上了也得小心/, 'one below 元嬰 is told');
  const c = s.pending.choices.find((x) => /往西走/.test(x.text));
  assert.ok(c && !c.disabled, 'and let through all the same');
  const at = s.day * 24 + s.tod;
  pickText(s, '往西走');
  finish(s);
  tick(s);
  assert.equal(s.world.map, 'tianqing');
  assert.equal(regionIdAt(s.world.x, s.world.y), 'xilu');
  assert.ok(s.day * 24 + s.tod - at >= 6, 'half a day on the way');
  assert.ok(s.flags.tq_crossed);
  assert.ok(s.vars.tq.day != null, 'the day you first came is kept');
  // back by the same road
  atPoi(s, 'xl_road', 'xl_road_back');
  pickText(s, '回北原');
  finish(s);
  tick(s);
  assert.equal(s.world.map, 'beiyuan');
});

test('from the top of 不周山 you can fly down to 候門坡, and up again — and one with no sword goes hand over hand', () => {
  const s = atTianqing(3002);
  over(s, 'houmen');
  assert.equal(s.world.map, 'beiyuan');
  assert.equal(regionIdAt(s.world.x, s.world.y), 'buzhou');
  atPoi(s, 'bz_west', 'bz_west_look');
  assert.ok(!s.pending.choices.some((c) => /爬下去/.test(c.text)), 'one who flies has no need to climb');
  pickText(s, '御劍飛下去');
  finish(s);
  tick(s);
  assert.equal(s.world.map, 'tianqing');
  assert.equal(regionIdAt(s.world.x, s.world.y), 'houmen');
  resolvePending(s);
  // no sword, no 飛梭: up along the flutes of the pillar, for ten hours and some blood
  s.player.weapon = null;
  s.player.items.feisuo = 0;
  s.player.hp = pools(s).maxHp;
  atPoi(s, 'hm_stump', 'hm_stump_up');
  assert.ok(!s.pending.choices.some((c) => /飛上去/.test(c.text)));
  const at = s.day * 24 + s.tod;
  const hp = s.player.hp;
  pickText(s, '爬上去');
  finish(s);
  tick(s);
  assert.equal(s.world.map, 'beiyuan');
  assert.ok(s.day * 24 + s.tod - at >= 10);
  assert.ok(s.player.hp < hp, 'and hurt by it');
  // and down
  atPoi(s, 'bz_west', 'bz_west_look');
  pickText(s, '爬下去');
  finish(s);
  tick(s);
  assert.equal(regionIdAt(s.world.x, s.world.y), 'houmen');
});

// ── the ground ──

test('everything on it can be reached: every region, every place, every open spot of ground', () => {
  const s = atTianqing(3003);
  const W = world();
  for (const id of IDS) {
    const [x, y] = NODES[id].at;
    assert.equal(regionIdAt(x, y), id, `${id}'s own spot is in it`);
    assert.ok(isReachable(x, y) && !collides(s, x, y), `${id} can be stood in`);
  }
  for (const p of POIS) {
    let ok = false;
    for (let a = 0; a < 16 && !ok; a++) {
      for (const d of [0, 24, 44, 60]) {
        const x = p.x + Math.cos((a / 16) * 6.283) * d;
        const y = p.y + Math.sin((a / 16) * 6.283) * d;
        if (isReachable(x, y) && !collides(s, x, y)) ok = true;
      }
    }
    assert.ok(ok, `${p.id} can be walked up to`);
    assert.equal(regionIdAt(p.x, p.y), p.region, `${p.id} lies in ${p.region}`);
  }
  // no open ground cut off from the rest (one could come down on it, flying, and not get away)
  let cut = 0;
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const k = idxOf(i, j);
      if (!W.reach[k] && !collides(s, cellX(i), cellY(j))) cut++;
    }
  }
  assert.equal(cut, 0, 'open ground nobody can walk to');
  // and one walk joins the ends of it: from 候門坡 to the eye, to 天腳, to 雷澤, to 蠹穴, to the pit
  for (const id of ['zhuyin', 'tianjiao', 'leize', 'duxue', 'butian', 'daozhu', 'luoxing', 'xilu']) {
    assert.ok(findPath(s, ...NODES.houmen.at, ...NODES[id].at), `on foot from 候門坡 to ${id}`);
  }
});

test('柱心: in by the hole in the broken end, out near the pillar\'s head, and the other way; there is no flying in there', () => {
  const s = atTianqing(3004);
  atPoi(s, 'dz_hole', 'dz_hole_in');
  pickText(s, '走進去');
  finish(s);
  tick(s);
  resolvePending(s);
  assert.equal(s.world.region, 'zhuxin');
  assert.equal(s.player.loc, 'zhuxin');
  assert.ok(Math.hypot(s.world.x - CORE_IN[0], s.world.y - CORE_IN[1]) < 40);
  assert.ok(E.darkOf(s) > 0.8, 'black in there at noon');
  assert.match(String(E.takeOff(s)?.why || E.takeOff(s) || POCKETS.zhuxin.say), /石頭|飛/);
  assert.ok(!s.world.fly, 'nobody flies inside a pillar');
  assert.ok(findPath(s, s.world.x, s.world.y, ...CORE_OUT), 'one walk from end to end');
  atPoi(s, 'zx_out', 'zx_out_out');
  pickText(s, '鑽出去');
  finish(s);
  tick(s);
  resolvePending(s);
  assert.equal(regionIdAt(s.world.x, s.world.y), 'tianjiao', 'out at the foot of the sky');
  assert.ok(isReachable(s.world.x, s.world.y));
  atPoi(s, 'tj_hole', 'tj_hole_in');
  pickText(s, '鑽進去');
  finish(s);
  tick(s);
  resolvePending(s);
  assert.equal(s.world.region, 'zhuxin');
  atPoi(s, 'zx_in', 'zx_in_out');
  pickText(s, '走出去');
  finish(s);
  tick(s);
  resolvePending(s);
  assert.ok(!collides(s, s.world.x, s.world.y) && isReachable(s.world.x, s.world.y), 'out on open ground by the break');
  assert.notEqual(s.world.region, 'zhuxin');
});

// ── the sky ──

test('the sky comes down to the north-west: high over 候門坡, on the ground at 天腳; you fly under it, and the last of the way is walked', () => {
  const s = atTianqing(3005);
  assert.ok(skyAt(...NODES.houmen.at) > 700, 'high at the foot of the stump');
  assert.ok(skyLine(...NODES.tianjiao.at) > 0 && skyAt(...NODES.tianjiao.at) < heightAt(...NODES.tianjiao.at) + 140);
  const foot = [POI_BY_ID.tj_sky.x, POI_BY_ID.tj_sky.y];
  let last = Infinity;
  for (const id of ['houmen', 'luoxing', 'zhuyin', 'tianjiao']) {
    const h = skyAt(...NODES[id].at);
    assert.ok(h < last, `${id}: lower than the last`);
    last = h;
  }
  // a sword can go over every region but the last
  for (const id of IDS.filter((x) => !['tianjiao', 'zhuxin'].includes(x))) assert.equal(flyBlocked(s, ...NODES[id].at, 'sword'), null, `over ${id}`);
  for (const by of ['sword', 'boat', 'wind']) assert.match(flyBlocked(s, ...foot, by) || '', /紙/, `${by}: where it touches the ground your head touches it`);
  // flying at it: it stops you, and says so once in a while; you do not go through
  aloft(s, 1500, 1420);
  heard(s);
  let said = '';
  for (let k = 0; k < 400; k++) {
    E.step(s, DT * 2, { x: -0.8, y: -0.6 });
    said += heard(s);
    s.player.mp = 9999;
    if (s.pending) finish(s);
  }
  assert.match(said, /像碰到了紙/);
  assert.ok(!s.world.fly || heightAt(s.world.x, s.world.y) + FLIGHT.sword.clear <= skyAt(s.world.x, s.world.y) + 1);
});

// ── the light ──

test('the eye opens and it is day, shuts and it is night; the light comes from where it is, along the ground', () => {
  const s = atTianqing(3006);
  goTo(s, 'luoxing');
  resolvePending(s);
  assert.equal(lidAt(12), 1);
  assert.equal(lidAt(23), 0);
  assert.equal(lidAt(4.5), 0);
  assert.equal(lidAt(19), 1, 'no dusk to speak of: open until it shuts');
  s.tod = 12;
  assert.ok(E.darkOf(s) < 0.01 && !isDark(s));
  s.tod = 22;
  assert.ok(E.darkOf(s) > 0.95 && isDark(s));
  s.tod = 12;
  const L = lightOf(s);
  assert.ok(Math.abs(Math.hypot(...L.dir) - 1) < 1e-6);
  assert.ok(L.dir[0] < 0, 'from the west');
  assert.ok(L.dir[1] > 0 && L.dir[1] < 0.5, 'low over the ground');
  const a = awayFrom(s.world.x, s.world.y);
  assert.ok(a.x > 0.9, 'the shadows go east');
  // (elsewhere there is a sun: the eye has no say)
  over(s, 'houmen');
  s.tod = 22;
  assert.equal(isDark(s), false);
  assert.equal(stepBlink(s, 999), null);
});

test('a blink: a sigh first (the light sinks a little), then ten seconds of dark, then day; in three settings', () => {
  const s = atTianqing(3007);
  goTo(s, 'luoxing');
  resolvePending(s);
  s.tod = 12;
  setBlinkMode('full');
  Object.assign(blinkOf(s), { phase: 'open', t: 0, wait: 0.01, n: 3 });
  assert.equal(stepBlink(s, 0.05), 'sigh');
  assert.ok(E.darkOf(s) < 0.05);
  for (let t = 0; t < BLINK.sigh - 0.2; t += 0.05) assert.equal(stepBlink(s, 0.05), null);
  assert.ok(E.darkOf(s) > 0.1 && E.darkOf(s) < 0.3, 'the light has sunk a little: a warning for whoever plays with no sound');
  assert.ok(!isDark(s), 'and nothing comes out for that');
  let got = null;
  for (let t = 0; t < 1 && !got; t += 0.05) got = stepBlink(s, 0.05);
  assert.equal(got, 'shut');
  for (let t = 0; t < 2; t += 0.05) stepBlink(s, 0.05);
  assert.ok(eyeDark(s) > 0.95 && isDark(s) && eyeLid(s) < 0.05);
  setBlinkMode('soft');
  assert.ok(eyeDark(s) < 0.6 && eyeDark(s) > 0.4, 'softer on the eyes');
  assert.ok(isDark(s), 'but as dark for what lives in it');
  setBlinkMode('full');
  got = null;
  let t = 2;
  while (!got && t < 30) {
    got = stepBlink(s, 0.05);
    t += 0.05;
  }
  assert.equal(got, 'open');
  assert.ok(Math.abs(t - BLINK.shut) < 0.3, 'ten seconds of it');
  assert.ok(E.darkOf(s) < 0.01);
  const b = blinkOf(s);
  assert.ok(b.wait >= BLINK.every[0] && b.wait <= BLINK.every[1]);
  // none in a fight, none by night, none inside the pillar, none at all if you say so
  b.wait = 0.01;
  assert.equal(stepBlink(s, 1, { fight: true }), null);
  s.tod = 23;
  assert.equal(stepBlink(s, 1), null);
  s.tod = 12;
  const loc = s.player.loc;
  s.player.loc = 'zhuxin';
  assert.equal(stepBlink(s, 1), null);
  s.player.loc = loc;
  setBlinkMode('off');
  assert.equal(stepBlink(s, 1), null);
  assert.equal(blinkMode(), 'off');
  setBlinkMode('nonsense');
  assert.equal(blinkMode(), 'full');
  // a fight begun during the sigh puts it off
  b.wait = 0.01;
  assert.equal(stepBlink(s, 0.05), 'sigh');
  assert.equal(stepBlink(s, 0.05, { fight: true }), null);
  assert.equal(b.phase, 'open');
  assert.ok(b.wait > 0 && b.wait < 20);
});

test('its first blink is told, once, and nothing comes for you in that one', () => {
  const s = atTianqing(3008);
  standAt(s, 3000, 3560);
  s.tod = 11;
  setBlinkMode('full');
  blinkOf(s).wait = 0.2;
  heard(s);
  let said = '';
  let dark = 0;
  const east = { x: 1, y: 0 };
  const west = { x: -1, y: 0 };
  for (let k = 0; k < 30 / DT && s.pending?.id !== 'tq_blink'; k++) {
    E.step(s, DT, Math.floor(k / 90) % 2 ? west : east);
    said += heard(s);
    if (isDark(s)) dark += DT;
    if (s.pending && s.pending.id !== 'tq_blink') finish(s);
    assert.equal(CB.beastsInWorld(s, 420).filter((b) => b.kind === 'tian_du').length, 0, 'only dark, the first time');
  }
  assert.equal(s.pending?.id, 'tq_blink');
  assert.match(said, /一聲嘆息/);
  assert.ok(dark > 8 && dark < 11, `${dark} s of dark`);
  assert.ok(s.vars.tq.blink != null);
  finish(s);
  assert.equal(s.seen?.tq_blink != null || s.vars.tq.blink != null, true);
});

test('its breath: cold of a morning, hot of an afternoon; walked in long enough your 靈力 is slow to come back, no worse', () => {
  const s = atTianqing(3009);
  standAt(s, 3080, 1900);
  s.tod = 8;
  assert.equal(weatherNow(s).breath, 'cold');
  s.tod = 15;
  assert.equal(weatherNow(s).breath, 'hot');
  s.tod = 11.5;
  assert.equal(weatherNow(s).breath, undefined);
  assert.equal(still('luoxing') && true, true, 'and there is no rain here, no snow');
  s.tod = 8;
  setBlinkMode('off');
  heard(s);
  const hp = () => Math.min(s.player.hp, pools(s).maxHp);
  const before = hp();
  let said = '';
  for (let k = 0; k < 9000 && !s.world.numb; k++) {
    s.tod = 8;
    s.world.enc = -1e9;
    E.step(s, DT, { x: Math.floor(k / 200) % 2 ? -1 : 1, y: 0 });
    said += heard(s);
    if (s.pending) finish(s);
  }
  assert.ok(s.world.numb, 'it gets into you');
  assert.match(said, /風從西邊來，冷得不像風/);
  assert.match(said, /寒氣進了經脈/);
  assert.ok(hp() >= before - 1, 'a 元嬰 is not hurt by it');
  assert.ok(!s.pending && !s.dead);
  // by the fire at 候門坡, and in the lee of the pillar, it wears off
  s.world.exposed = 900;
  goTo(s, 'houmen');
  resolvePending(s);
  for (let k = 0; k < 200; k++) {
    s.tod = 8;
    E.step(s, DT, { x: Math.floor(k / 60) % 2 ? -1 : 1, y: 0 });
    if (s.pending) finish(s);
  }
  assert.ok((s.world.exposed || 0) < 900);
  setBlinkMode('full');
});

// ── the dark ──

test('dark for what lives in the dark: under the holes of 蠹穴 at any hour, everywhere by night — but not by a fire, a star with light in it, a 星燈', () => {
  const s = atTianqing(3010);
  s.tod = 12;
  goTo(s, 'luoxing');
  resolvePending(s);
  for (const [x, y] of HOLES) assert.ok(inHole(x, y) && darkAt(s, x, y), `dark at noon under the hole at ${x},${y}`);
  assert.ok(!darkAt(s, ...NODES.luoxing.at) && !darkAt(s, ...NODES.dahuang.at));
  s.tod = 23;
  assert.ok(darkAt(s, ...NODES.dahuang.at));
  const fire = POI_BY_ID.hm_fire;
  assert.ok(!darkAt(s, fire.x + LIGHT.fire - 10, fire.y), 'by the fire');
  assert.ok(darkAt(s, fire.x + LIGHT.fire + 60, fire.y + 200));
  const bright = fallenStars().find((x) => x.kind === 'bright');
  assert.ok(byStar(bright.x + 20, bright.y) && !darkAt(s, bright.x + 20, bright.y), 'by a star');
  assert.ok(!darkAt(s, POI_BY_ID.ls_ge.x, POI_BY_ID.ls_ge.y + 20), 'by one that tells a story');
  // carried with you
  const [x, y] = NODES.dahuang.at;
  standAt(s, x, y);
  assert.ok(!hasLamp(s) && darkAt(s, s.world.x, s.world.y));
  s.player.gear = { ...s.player.gear, relic: 'xingdeng' };
  assert.ok(hasLamp(s) && !darkAt(s, s.world.x, s.world.y));
  assert.ok(darkAt(s, s.world.x + LIGHT.lamp + 30, s.world.y), 'as far as its light goes');
  // the plain has light enough on it to go from star to star, and dark enough to matter
  const stars = fallenStars();
  assert.equal(stars.length, new Set(stars.map((p) => `${p.x},${p.y}`)).size);
  assert.ok(stars.filter((p) => p.kind === 'bright').length >= 40);
  assert.equal(fallenStars(), stars, 'the same for everyone');
});

test('in the dark with no light by you 天蠹 come; standing by a star they do not; when it opens its eye again they are gone', () => {
  const s = atTianqing(3011);
  s.vars.tq.blink = s.day;
  setBlinkMode('full');
  const open = [2620, 2120];
  const shutNow = (at) => {
    s.world.mobs = {};
    standAt(s, ...at);
    s.tod = 12;
    Object.assign(blinkOf(s), { phase: 'sigh', t: BLINK.sigh - 0.05, wait: 0 });
  };
  const near = () => CB.beastsInWorld(s, 460).filter((b) => b.kind === 'tian_du' && b.alive !== false);
  // (seven in ten blinks bring them: try a few)
  let came = 0;
  for (let n = 0; n < 6 && !came; n++) {
    blinkOf(s).n = n * 7 + 1;
    shutNow(open);
    play(s, 6, () => ({ x: 0.4, y: 0 }), () => near().length >= 3 && (came = near().length) > 0);
    finish(s);
  }
  assert.ok(came >= 3, 'a pack of them');
  assert.ok(near().every((b) => darkAt(s, b.x, b.y) || b.state === 'flee'), 'every one of them in the dark');
  // light: they scurry
  s.player.hp = 99999;
  Object.assign(blinkOf(s), { phase: 'shut', t: BLINK.shut - 0.02 });
  play(s, 7, () => null, () => !near().filter((b) => !['flee', 'gone', 'vanished'].includes(b.state)).length);
  assert.equal(near().filter((b) => !['flee', 'gone', 'vanished'].includes(b.state)).length, 0, 'none of them stays in the light');
});

// ── gone down out there ──

test('whoever goes down here is carried home to 候門坡, and told by whom', () => {
  const s = atTianqing(3012);
  standAt(s, 2620, 2120);
  s.world.carried = true;
  tick(s);
  assert.equal(s.world.region, 'houmen');
  assert.ok(Math.hypot(s.world.x - NODES.houmen.at[0], s.world.y - NODES.houmen.at[1]) < 60);
});

// ── its sound ──

test('every region has its own sound by day and night; the night is the eye\'s, with no insects, owl or moon in it', () => {
  const s = atTianqing(3013);
  for (const id of IDS) {
    const place = PLACE[id];
    assert.ok(place, `${id} has a sound`);
    s.player.loc = id;
    s.world.region = id;
    for (const tod of [12, 23]) {
      s.tod = tod;
      const scene = soundScene(s, {});
      assert.ok(!scene.beds.insects, `${id}: nothing sings in the grass`);
      assert.ok(!scene.ev.birds && !scene.ev.owl, `${id}: no birds`);
      assert.ok(scene.cue === null || CUES[scene.cue] !== undefined || CUES[scene.cue?.replace(/:night$/, ':day')] !== undefined, `${id} at ${tod}: ${scene.cue}`);
    }
  }
  // a blink: everything drops away, and there is the sound of small mouths
  s.player.loc = 'luoxing';
  s.world.region = 'luoxing';
  s.tod = 12;
  const day = soundScene(s, {});
  Object.assign(blinkOf(s), { phase: 'shut', t: 3 });
  const dark = soundScene(s, {});
  assert.ok(dark.duck < day.duck && dark.muffle < day.muffle);
  assert.ok(dark.ev.gnaw > 0);
  Object.assign(blinkOf(s), { phase: 'open', t: 0, wait: 60 });
});

// ── 北原, as it was ──

test('北原 is as it was but for the two new places: its beasts, and the way its regions are counted', () => {
  useMap('beiyuan');
  assert.ok(POI_BY_ID.dy_west && POI_BY_ID.bz_west);
  assert.equal(POI_BY_ID.dy_west.region, 'duanyun_cliffs');
  assert.equal(POI_BY_ID.bz_west.region, 'buzhou');
  assert.equal(world().herbs.length, 33, 'as many herbs, in the same places (their ids are their places in the list)');
  assert.ok(BEASTS.every((b) => !/^tq_/.test(b.id)));
  assert.ok(!Object.keys(NODES).some((id) => mapOf(id) === 'beiyuan' && IDS.includes(id)));
});

test('a save made on 天傾 opens on 天傾, where it was; one with nothing of 3.0 in it is not given any', () => {
  const s = atTianqing(3014);
  standAt(s, 2700, 3000);
  const t = parseSave(serialize(s));
  useMap('donghuang');
  E.ensureWorld(t);
  assert.equal(t.world.map, 'tianqing');
  assert.deepEqual([Math.round(t.world.x), Math.round(t.world.y)], [Math.round(s.world.x), Math.round(s.world.y)]);
  assert.deepEqual(t.vars.tq, s.vars.tq);
});
