// (3.1) What 重抄 sounds like: 青石鎮's tune, slower, the same phrase to the note, in the months that are copied; the palace
// when they have all gone home, and when its one day will not end; a grave; the evening somebody goes; 百煉坊's anvil.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { phrase } from '../src/audio/compose.js';
import { CUES, cueFor } from '../src/audio/music.js';
import { soundScene } from '../src/audio/director.js';
import { breakupDays, pactDays, testDays } from '../src/world/copies.js';
import { DAYAN_DAY, palaceNow } from '../src/world/dayan.js';
import { useMap } from '../src/world/atlas.js';
import { late, nightOver } from './heirkit.js';
import { fresh } from './helpers.js';

const hear = (s, view = {}) => soundScene(s, { screen: 'world', ...view });
const town = (s, day, tod = 10) => Object.assign(s, { day, tod, pending: null }) && Object.assign(s.player, { loc: 'qingshi_town' }) && s;

test('青石鎮 in the months that are copied: the town\'s own tune, slower, and by day only; never in the first year', () => {
  const s = nightOver(late(100, { realm: 4 }));
  for (const days of [breakupDays(1), testDays(1), pactDays(1)]) {
    assert.equal(hear(town(s, days[0] + 3)).cue, 'town:copied');
    assert.equal(hear(town(s, days[0] + 3, 22)).cue, 'town:night');
    assert.equal(hear(town(s, days[1] + 1)).cue, 'town:day', 'over');
  }
  const first = fresh();
  for (const days of [breakupDays(0), testDays(0), pactDays(0)]) assert.equal(hear(town(first, days[0] + 3)).cue, 'town:day');
  const [then, now] = [CUES['town:day'], CUES['town:copied']];
  assert.ok(now.bpm < then.bpm * 0.8);
  for (const k of ['lead', 'pulse', 'mode', 'root']) assert.equal(now[k], then[k], k);
  // (the other towns have nothing to do with it)
  s.player.loc = 'luoxia_market';
  s.day = breakupDays(1)[0] + 3;
  s.tod = 10;
  assert.equal(hear(s).cue, 'market:day');
});

test('a phrase can come again to the note: not higher, not lower, not ended otherwise', () => {
  const P = { root: 55, mode: 'gong', reg: [67, 86], again: 1, echo: 0 };
  let r = 0;
  const rng = () => ((r = (r * 9301 + 49297) % 233280), r / 233280);
  const first = phrase(P, rng, null);
  const second = phrase(P, rng, first);
  assert.deepEqual(second.notes, first.notes);
  assert.equal(second.beats, first.beats);
  const other = phrase({ ...P, again: 0 }, rng, first);
  assert.notDeepEqual(other.notes, first.notes);
});

test('the palace: as ever; empty, the wind and sparrows and one 琴; the day that will not end, one phrase over and over', () => {
  useMap('tianyan');
  try {
    const at = (day, flags, dayan) => {
      const s = nightOver(late(100, { realm: 4 }));
      Object.assign(s.flags, flags);
      if (dayan) s.vars.dayan = dayan;
      Object.assign(s, { day, tod: 10 });
      s.player.loc = 'huangcheng';
      return s;
    };
    const before = at(DAYAN_DAY - 400);
    assert.equal(palaceNow(before), 'as ever');
    assert.equal(hear(before).cue, 'palace:day');
    for (const [now, place] of [['empty', 'emptypalace'], ['same', 'sameday']]) {
      const s = STATES[now](at);
      assert.equal(palaceNow(s), now);
      const sc = hear(s);
      assert.equal(sc.cue, `${place}:day`);
      assert.ok(cueFor(sc.cue) && cueFor(`${place}:night`));
      if (now === 'empty') {
        assert.ok(!sc.beds.crowd && !sc.ev.bell, 'nobody, and nobody to strike the bell');
        assert.ok(sc.beds.wind > hear(before).beds.wind && sc.ev.birds > 0);
      }
    }
    assert.equal(CUES['sameday:day'].again, 1);
    assert.ok(!CUES['emptypalace:day'].bells && !CUES['emptypalace:day'].second, 'one 琴');
  } finally {
    useMap('donghuang');
  }
});
const STATES = {
  empty: (at) => at(DAYAN_DAY + 800, { finger_done: true, finger_destroyed: true }, { how: 'lost', day: DAYAN_DAY }),
  same: (at) => at(DAYAN_DAY + 800, { finger_done: true, finger_court: true }, { how: 'same', day: DAYAN_DAY }),
};

test('a grave has a tune of its own, and the evening somebody goes another; both can still be heard under the words', () => {
  const s = nightOver(late(100, { realm: 4 }));
  town(s, 100 * 360);
  const card = (id) => { s.pending = { id, title: 'x', step: 'start', choices: [] }; return hear(s); };
  assert.equal(card('lv_grave').cue, 'grave');
  for (const id of ['lv_night', 'lv_bye_sun_zg', 'lv_called']) assert.equal(card(id).cue, 'farewell', id);
  assert.equal(card('town_breakup').cue, 'town:day');
  assert.ok(card('lv_grave').duck >= 0.6, 'not as far back as under any other story');
  for (const id of ['grave', 'farewell']) assert.ok(cueFor(id).bpm < 50);
});

test('百煉坊\'s anvil: near it, by day; not at night, not across the market, not in seclusion', () => {
  const s = fresh();
  s.player.loc = 'luoxia_market';
  const at = (x, y, tod = 10) => { Object.assign(s.world, { x, y }); s.tod = tod; return hear(s).ev.anvil || 0; };
  assert.ok(at(4230, 2700) > 0.1);
  assert.equal(at(4230, 2700, 23), 0);
  assert.equal(at(3700, 2300), 0);
  assert.ok(fs.readFileSync(new URL('../src/audio/ambience.js', import.meta.url), 'utf8').includes("name === 'anvil'"));
});
