// What the 見聞 pages and the line at the top make of 天傾 (3.0「天傾」, docs/3.0天傾做法.md 九): the goals, one after
// another, as its first act is played by its own cards; the stories, each step shown once it is reached and never
// before; the 史冊; the marks of a life; what you come to know of the three at 候門坡, and their lines in the 命簿; and
// the page on it in 玩法說明. What each card says is tests/tianqing_story.test.js's.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { useMap } from '../src/world/atlas.js';
import { NODES, mapOf } from '../src/world/map.js';
import { nextGoal } from '../src/world/guide.js';
import { storiesOf, STORIES, GROUPS } from '../src/content/stories.js';
import { annalsOf, ANNALS } from '../src/content/annals.js';
import { FEATS, checkFeats } from '../src/world/feats.js';
import { pastOf, pastTotal } from '../src/world/npcs.js';
import { fateLine } from '../src/world/ending.js';
import { GUIDE } from '../src/content/guide.js';
import { startEvent, continueEvent, endRealFight } from '../src/core/events.js';
import { KNOCK_GAP, tqState } from '../src/world/tianqing.js';
import { fresh, finish, resolvePending, goToPoi, pickText } from './helpers.js';
import { atTianqing, over } from './tq.js';

after(() => useMap('donghuang'));

const thread = (s, id) => storiesOf(s).find((t) => t.id === id);
const steps = (s, id) => (thread(s, id)?.steps || []).map((x) => x.label);
const annal = (s, id) => annalsOf(s).have.find((a) => a.id === id);
const feat = (s, id) => FEATS.find((x) => x.id === id).test(s);
const key = (s) => nextGoal(s)?.key;
const ours = (s) => String(key(s)).startsWith('tq:');

/** A card, opened and gone through: at each step of it the choice asked for (in order), the first there is once they run out. */
function card(s, id, ...picks) {
  resolvePending(s);
  startEvent(s, id);
  assert.equal(s.pending?.id, id);
  for (const p of picks) {
    pickText(s, p);
    if (s.pending?.result) continueEvent(s);
  }
  finish(s);
}

/** A life past chapter 3, home in 東荒, that has read the page under the gate. */
function home(seed, { awake = true } = {}) {
  const s = fresh(seed);
  Object.assign(s.flags, {
    opening_done: true, chapter1_done: true, chapter3_done: true, tianmen_seen: true, home_claimed: true,
    nanling_crossed: true, ximo_crossed: true, beiyuan_crossed: true, zhongzhou_crossed: true,
  });
  Object.assign(s.player, { realm: 4, stage: 0, hp: 99999 });
  s.sys.bound = true;
  s.sys.lv = awake ? 7 : 4;
  if (awake) s.flags.sys_awakened = true;
  s.sys.frags = ['frag_snow'];
  return s;
}

test('the goals: said once he has asked — the gate, the way west, then what there is to do under that sky, one thing after another', () => {
  const s = home(3401);
  assert.ok(!ours(s), 'nobody has asked: not a word of it');
  card(s, 'tq_call');
  assert.equal(key(s), 'tq:knock');
  assert.equal(nextGoal(s).text, '北原，不周山頂：敲門', 'from 東荒 it says where');
  over(s, 'yanhui_pass');
  assert.equal(s.world.map, 'beiyuan');
  assert.equal(nextGoal(s).text, '不周山頂：敲門', 'and in 北原 it need not');
  card(s, 'bz_knock', '敲門');
  assert.equal(key(s), 'tq:west');
  assert.doesNotMatch(nextGoal(s).why, /還沒有結嬰/);
  s.player.realm = 3;
  assert.match(nextGoal(s).why, /還沒有結嬰，看見不對就跑/, 'a word to one below 元嬰 (never a wall)');
  s.player.realm = 4;
  over(s, 'duanyun_cliffs');
  assert.equal(s.world.map, 'tianqing');
  s.tod = 10;
  assert.equal(key(s), 'tq:houmen');
  goToPoi(s, 'hm_fire');
  resolvePending(s);
  if (!s.flags.hm_met) card(s, 'hm_first');
  assert.equal(key(s), 'tq:road');
  card(s, 'yn_visit', '要小心什麼');
  assert.equal(key(s), 'tq:stars');
  card(s, 'ls_arrive');
  assert.equal(key(s), 'tq:eye');
  card(s, 'zy_eye_first');
  assert.equal(key(s), 'tq:sky');
  // home before the end of it: it still says where it goes on (and in 北原, before what else there is to do there)
  over(s, 'xilu');
  assert.equal(key(s), 'tq:back');
  over(s, 'duanyun_cliffs');
  card(s, 'tj_sky_touch');
  assert.ok(s.flags.tq_sky);
  card(s, 'yn_visit', '在等誰');
  card(s, 'yn_visit', '我去摸了天');
  assert.equal(key(s), 'tq:letter');
  card(s, 'tj_letter_read', '看看旁邊');
  assert.equal(key(s), 'tq:told');
  card(s, 'yn_visit', '你寫的那一行');
  s.nodes.butian.known = true;
  assert.equal(key(s), 'tq:mend');
  card(s, 'bt_wall_read', '是在補紙');
  assert.ok(!ours(s), 'the pillar\'s inside not found yet: nothing said of it');
  s.flags.zx_in = true;
  assert.equal(key(s), 'tq:axis');
  card(s, 'zx_rings_look', '捲在上面的');
  assert.ok(!ours(s), 'he has answered not long ago');
  s.day += KNOCK_GAP;
  assert.equal(key(s), 'tq:again');
  assert.match(nextGoal(s).text, /再敲一回門/);
  // and home: nothing more of it at the top, but in 北原 when he would answer
  over(s, 'xilu');
  over(s, 'xueling_kou');
  assert.equal(s.world.map, 'donghuang');
  assert.ok(!ours(s));
  // the frosted star, in your bag: to 寒衣, there and in 北原
  s.player.items.xing_xuelian = 1;
  over(s, 'yanhui_pass');
  assert.equal(key(s), 'by:snowstar');
  over(s, 'duanyun_cliffs');
  assert.equal(key(s), 'tq:snow');
  assert.ok(nextGoal(s).why && nextGoal(s).text);
});

test('someone who walks there without being asked: nothing about it at the top anywhere else, and the goals of the place once there', () => {
  const s = home(3402, { awake: false });
  over(s, 'yanhui_pass');
  assert.ok(!ours(s));
  over(s, 'duanyun_cliffs');
  assert.equal(key(s), 'tq:houmen');
  over(s, 'xilu');
  assert.ok(!ours(s), 'not asked, not knocked: 北原\'s own goals');
});

test('故事: 第四章 on the main line and nine threads of 天傾, none of them there before you are in them, no step before you reach it', () => {
  const mine = STORIES.filter((t) => t.group === '天傾');
  assert.equal(mine.length, 9);
  assert.equal(GROUPS.indexOf('天傾'), GROUPS.indexOf('無盡海') + 1, 'after the sea');
  const s = home(3403);
  for (const t of [...mine, STORIES.find((x) => x.id === 'main5')]) assert.ok(!thread(s, t.id), `${t.id}: not yet`);
  card(s, 'tq_call');
  assert.deepEqual(steps(s, 'main5'), ['玄微想回不周山頂，再敲一次天門']);
  assert.match(thread(s, 'main5').next, /敲門/);
  over(s, 'yanhui_pass');
  card(s, 'bz_knock', '敲門');
  assert.deepEqual(steps(s, 'tq_gate'), ['「又來一個。」', '「是我。三千年前，敲了七天的那一個。」']);
  assert.match(thread(s, 'tq_gate').next, /隔些日子/);
  over(s, 'duanyun_cliffs');
  assert.ok(thread(s, 'tq_sky') && !thread(s, 'tq_stars') && !thread(s, 'tq_yanjiu'));
  goToPoi(s, 'hm_fire');
  resolvePending(s);
  if (!s.flags.hm_met) card(s, 'hm_first');
  assert.equal(steps(s, 'main5').length, 4);
  // their threads begin with the first thing each tells you, and each next is something still to ask
  card(s, 'yj_visit', '怎麼知道');
  card(s, 'bq_visit', '為什麼沒有鞘');
  card(s, 'yn_visit', '在等誰');
  assert.deepEqual([steps(s, 'tq_yanjiu').length, steps(s, 'tq_buqiao').length, steps(s, 'tq_yunniang').length], [1, 1, 1]);
  assert.match(thread(s, 'tq_yanjiu').next, /抄本上寫了沒有/);
  assert.match(thread(s, 'tq_buqiao').next, /等誰/);
  card(s, 'yj_visit', '走的那一天');
  assert.match(thread(s, 'tq_yanjiu').next, /天元元年/);
  card(s, 'bq_visit', '你在等誰');
  assert.match(thread(s, 'tq_buqiao').next, /三劍/);
  startEvent(s, 'bq_swords');
  pickText(s, '請。');
  endRealFight(s, 'won');
  finish(s);
  assert.ok(steps(s, 'tq_buqiao').includes('接住了他的三劍'));
  // the plain, the pillar, the eye, the sky
  card(s, 'ls_arrive');
  card(s, 'ls_warm_look', '翻過來');
  card(s, 'dz_top_look', '貼上去聽');
  assert.deepEqual(steps(s, 'tq_pillar'), ['石頭是溫的', '石頭裡，有人在敲門']);
  card(s, 'zy_eye_first');
  s.tod = 23;
  card(s, 'zy_eye_again', '貼在石頭上');
  assert.match(thread(s, 'tq_eye').end, /沒有斷的河/);
  s.tod = 10;
  card(s, 'dh_marks_read', '往西北走一趟');
  card(s, 'lz_drift_look', '撈一把');
  card(s, 'dx_bite', '會被蟲吃');
  assert.equal(thread(s, 'tq_sky').end, null, 'not before you have touched it');
  card(s, 'tj_sky_touch');
  assert.equal(steps(s, 'main5').at(-1), '天腳：伸手，摸到了天');
  assert.match(thread(s, 'tq_sky').next, /補天坑/);
  card(s, 'bt_wall_read', '是在補紙');
  assert.match(thread(s, 'tq_sky').end, /天是紙/);
  s.flags.zx_in = true;
  card(s, 'zx_names_read', '一個一個');
  card(s, 'zx_rings_look', '捲在上面的');
  assert.match(thread(s, 'tq_pillar').end, /軸斷了/);
  // the frosted star, left there; taken; and given
  card(s, 'ls_snow_read', '放回去');
  assert.match(thread(s, 'tq_snow').next, /等了四十年/);
  s.flags.hanyi_met = true;
  card(s, 'ls_snow_read', '有一個人在找他');
  assert.match(thread(s, 'tq_snow').next, /石洞/);
  s.flags.snow_star_given = true;
  assert.equal(thread(s, 'tq_snow').end, '「他比我先知道。」');
  s.npcs.han_yi.realm = 4;
  assert.match(thread(s, 'tq_snow').end, /走得過去/);
  // 第四章 is not over, and does not say it is
  assert.equal(thread(s, 'main5').end, null);
  assert.match(thread(s, 'main5').next, /門還沒有開/);
  for (const t of storiesOf(s)) {
    assert.ok(t.steps.every((x) => typeof x.label === 'string' && x.label && !/undefined|null/.test(x.label)), t.id);
    assert.ok(t.end === null || (typeof t.end === 'string' && t.end), t.id);
  }
});

test('the gate\'s thread, year by year, to the last of what he says', () => {
  const s = atTianqing(3404, { awake: true, frags: ['frag_snow'] });
  s.flags.hm_met = true;
  const got = [];
  for (let k = 0; k < 8; k++) {
    card(s, 'bz_knock', '敲');
    got.push(steps(s, 'tq_gate').length);
    s.day += KNOCK_GAP;
  }
  assert.deepEqual(got.slice(0, 7), [2, 3, 4, 5, 6, 7, 8]);
  assert.match(thread(s, 'tq_gate').next, /他也會敲三下/);
  assert.ok(feat(s, 'gate_knock') && feat(s, 'gate_hand'));
});

test('史冊: six entries of 天傾, each from the one place it is told, and saying more as you know more; every entry its own', () => {
  assert.equal(new Set(ANNALS.map((a) => a.id)).size, ANNALS.length);
  const s = atTianqing(3405, { awake: true });
  const IDS = ['climbers', 'tilt', 'era_name', 'waiting', 'mending', 'paper'];
  assert.ok(IDS.every((id) => !annal(s, id)));
  card(s, 'hm_first');
  assert.doesNotMatch(annal(s, 'waiting').text, /二十三隻碗/);
  card(s, 'hm_stove_look', '數一數');
  assert.match(annal(s, 'waiting').text, /二十三隻碗/);
  card(s, 'yj_visit', '怎麼知道');
  card(s, 'yj_visit', '天元元年');
  assert.match(annal(s, 'era_name').text, /五十多年/);
  assert.equal(annal(s, 'era_name').era, '三千年來');
  card(s, 'dh_marks_read', '往西北走一趟');
  assert.match(annal(s, 'tilt').text, /底下還有一行，是天元三千零[^，]*年刻的，字跡是你的/);
  card(s, 'zx_names_read', '一個一個');
  assert.match(annal(s, 'climbers').text, /四千九百一十二個/);
  card(s, 'bt_wall_read', '走開');
  assert.doesNotMatch(annal(s, 'mending').text, /顏料/, 'what it was that was mended is not known yet');
  card(s, 'tj_sky_touch');
  assert.doesNotMatch(annal(s, 'paper').text, /軸/);
  card(s, 'bt_wall_read', '是在補紙');
  assert.match(annal(s, 'mending').text, /顏料/);
  card(s, 'zx_rings_look', '捲在上面的');
  assert.match(annal(s, 'paper').text, /那根軸/);
  assert.ok(IDS.every((id) => annal(s, id)));
});

test('成就: twelve of 天傾, none given for nothing; each comes with what it is for', () => {
  const mine = ['gate_knock', 'tianqing', 'houmen', 'eye', 'sanjian', 'banmu', 'du_mu', 'lei_shou', 'star_up', 'sky', 'gate_hand', 'tianqing_all'];
  const s = home(3406);
  checkFeats(s);
  for (const id of mine) assert.ok(!feat(s, id), `${id}: not yet`);
  over(s, 'yanhui_pass');
  over(s, 'duanyun_cliffs');
  assert.ok(checkFeats(s).some((x) => x.id === 'tianqing'));
  card(s, 'hm_first');
  card(s, 'zy_eye_first');
  card(s, 'tj_sky_touch');
  assert.deepEqual(['houmen', 'eye', 'sky'].map((id) => feat(s, id)), [true, true, true]);
  card(s, 'ls_warm_look', '高一點的地方');
  assert.ok(feat(s, 'star_up'));
  s.vars.kills = { ...(s.vars.kills || {}), du_mu: 1, lei_shou: 1 };
  assert.ok(feat(s, 'du_mu') && feat(s, 'lei_shou') && feat(s, 'boss'));
  // everywhere on this map, the inside of the pillar too; and 踏遍北原 is what it was
  const here = Object.keys(NODES).filter((id) => NODES[id].at && mapOf(id) === 'tianqing');
  assert.equal(here.length, 11);
  assert.ok(here.includes('zhuxin'));
  for (const id of here.slice(1)) s.nodes[id].visited = true;
  s.nodes[here[0]].visited = false;
  assert.ok(!feat(s, 'tianqing_all'));
  s.nodes[here[0]].visited = true;
  assert.ok(feat(s, 'tianqing_all'));
  assert.equal(Object.keys(NODES).filter((id) => NODES[id].at && mapOf(id) === 'beiyuan').length, 13, 'no place added to 北原');
  assert.equal(new Set(FEATS.map((x) => x.id)).size, FEATS.length);
  assert.equal(new Set(FEATS.map((x) => x.name)).size, FEATS.length, 'no two of one name');
});

test('人物: what you come to know of the three, a line at a time; and what the 命簿 has for each', () => {
  const s = atTianqing(3407, { awake: true, page: 'wash' });
  card(s, 'hm_first');
  for (const id of ['yan_jiu', 'bu_qiao', 'yun_niang']) {
    assert.deepEqual(pastOf(s, id), [], `${id}: nothing asked yet`);
    assert.ok(pastTotal(id) >= 5);
  }
  card(s, 'yj_visit', '怎麼知道');
  assert.match(pastOf(s, 'yan_jiu').join(), /帝笑/);
  card(s, 'bq_visit', '為什麼沒有鞘');
  assert.match(pastOf(s, 'bu_qiao').join(), /指在一日，劍不入鞘/);
  card(s, 'yn_visit', '在等誰');
  assert.match(pastOf(s, 'yun_niang').join(), /看了她一眼/);
  tqState(s).swords = { n: 1, last: s.day, won: true };
  assert.equal(pastOf(s, 'bu_qiao').length, 2);
  // (系統五級) he has read it himself: the year is the one he counts down to
  assert.match(fateLine(s, 'yan_jiu'), /^命簿：天元三千四百零一年，歿。/);
  assert.match(fateLine(s, 'bu_qiao'), /落一子/);
  assert.match(fateLine(s, 'yun_niang'), /燒水/);
  s.sys.lv = 4;
  assert.equal(fateLine(s, 'yan_jiu'), null);
});

test('玩法說明: a page on it, once you have heard of the place', () => {
  const page = GUIDE.find((g) => g.title.startsWith('天傾'));
  const s = home(3408);
  assert.ok(!page.when(s));
  s.nodes.xilu.known = true;
  assert.ok(page.when(s), 'the hunter at 寒鐵堡 told you');
  for (const w of ['嘆息', '星燈', '燭陰眨眼', '斷雲崖']) assert.ok(page.text.includes(w), w);
});
