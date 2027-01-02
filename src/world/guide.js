// 上手 (0.14): a line at the top of the screen saying what you could do next
// (a hint, never an order — the world is open), and the first-time pointers
// at the buttons (each shown once on this device).

import { atBottleneck, REALMS } from '../core/cultivation.js';
import { nightDay, nightDone, nightDate, nightYear, seaNightDone, seaNightDate } from './night.js';
import { pools } from '../core/body.js';
import { NODES, mapOf } from './map.js';
import { happenings, tideTonight } from './happenings.js';
import { realmOpen, realmDone, SECRET_REALMS } from './realms.js';
import * as Q from './quests.js';
import * as SECT from './sect.js';
import { WINDOWS } from './arcs.js';
import { seaRoute } from './searoute.js';
import { ferryTold, mayAsk, hasClue } from './ferryman.js';
import { jiaziGoal } from './jiazi.js';
import { ago, fmtDate } from '../core/calendar.js';
import { yzNightDay, yzNightDone } from './finger.js';
import { pageEnd } from './page.js';
import { inXudi, xuKnows, boatWaits, inkSelfDown, canWrite, canThrow } from './xu.js';
import { cnCount, tqOf, tqDay, skyTouched, knocks, gateListens } from './tianqing.js';
import { MAPS } from './atlas.js';
import { WAIT_DAYS, byeDay, leftFor, openWith } from './lives.js';
import { nameNow, stillThere, ta, whoNow } from './heirs.js';
import { copyGoal } from './beats4.js';
import { foxGoal } from './foxjie.js';
import { jieGoal } from './leijie.js';
import { dayanGoal } from './palace.js';
import { daoGoal } from './dao.js';
import { yanGoal } from './yanjiu.js';
import { hsdGoal, hsdEaten, MOST as HSD_MOST } from './huashen.js';
import { dayanOf, palaceEmpty } from './dayan.js';

/** (1.1) The day of the 生死約戰. */
const DUEL_DAY = WINDOWS.duel;

/** At the last layer of a realm (the next step is a realm of its own). */
const atGateOf = (p) => p.stage === REALMS[p.realm].stages.length - 1;

/** The place you know of but have not been to, nearest to where you are (on the map you are on). */
function nearestUnseen(s) {
  const here = NODES[s.player.loc]?.at || [s.world?.x || 0, s.world?.y || 0];
  const map = s.world?.map || 'donghuang';
  let best = null;
  let bd = Infinity;
  for (const [id, n] of Object.entries(NODES)) {
    if (!n.at || !s.nodes[id]?.known || s.nodes[id]?.visited || n.kind === 'peak' || n.kind === 'isle' || n.kind === 'cave' || mapOf(id) !== map) continue;
    const d = Math.hypot(n.at[0] - here[0], n.at[1] - here[1]);
    if (d < bd) {
      bd = d;
      best = id;
    }
  }
  return best;
}

/** So many days, as one would say it. */
const about = (days) =>
  days >= 900 ? '兩三年' : days >= 540 ? '一年半' : days >= 330 ? '一年左右' : days >= 45 ? `${cnCount(Math.round(days / 30))}個月` : days >= 12 ? '一個月不到' : '沒有幾天';

/**
 * (3.1) 換代 (world/lives.js): someone in their last year whom you have not been to see, or who still waits for something of
 * you; and what one who has gone left for you, with whoever is there now. when: 'now', the first days after the letter and
 * the last month of it; 'here', in the land you are in; 'far', wherever they are (those who hardly knew you do not write:
 * of them you are only told when you are near).
 */
function lifeGoal(s, when) {
  const L = s.vars.lives;
  if (!L) return null;
  const land = s.world?.map || 'donghuang';
  const near = (n) => mapOf(n.loc) === land;
  const at = (n) => `${near(n) ? '' : `${MAPS[mapOf(n.loc)].name}・`}${NODES[n.loc].name}`;
  const { now } = L;
  const n = now && s.npcs[now.id];
  if (n?.alive && n.met && n.loc) {
    const open = openWith(s, now.id);
    const until = open ? Math.max(now.due, now.told + WAIT_DAYS) : now.due;
    const left = until - s.day;
    const wanted = byeDay(s, now.id) == null || open;
    const press = now.letter && (s.day - now.told <= 3 || left <= 30);
    if (wanted && (when === 'now' ? press : near(n) || (when === 'far' && now.letter))) {
      const who = n.gender === '女' ? '她' : '他';
      const why = open
        ? `${n.name}在等你，你們之間還有一件事沒有做完。${who}那一行，還有${about(left)}就走到底。趕不上，接手的人也會把東西交給你。`
        : now.letter
          ? `${n.name}捎了信來：${who}那一行，還有${about(left)}就走到底了。去坐一坐，可以道別，也可以陪到最後。不去也沒有人會怪你。`
          : `聽說${n.name}大概撐不了多久了，還有${about(left)}。認識一場，順路的話，去看看。`;
      return { key: `life:${now.id}`, text: `${at(n)}：去見${n.name}一面`, why };
    }
  }
  if (when === 'now') return null;
  for (const id of Object.keys(L.gone)) {
    const heir = leftFor(s, id) ? whoNow(s, id) : null;
    if (!heir?.loc || (when === 'here' && !near(heir))) continue;
    return { key: `left:${id}`, text: `${at(heir)}：${heir.name}`, why: `${s.npcs[id].name}走以前，留了一樣東西給你，託給了${heir.name}。什麼時候去都可以。` };
  }
  return null;
}

/** (2.0) 無盡海・望潮一帶: the city and its master, the old man at the lighthouse, the paper at the river's mouth, a night on the sea. */
function wuhaiGoal(s) {
  const f = s.flags;
  const n = s.nodes;
  if (!n.wangchao?.visited) return { key: 'wh:city', text: '去望潮城', why: '沿著海岸往東走：白沙村、鹽田，再過去就是望潮城。城門上掛著一塊牌子：不問來歷。' };
  if (!f.chaoniang_met) return { key: 'wh:chao', text: '望潮樓：城主', why: '望潮城的城主每天早上都在望潮樓下看潮。在這座城裡，先見見她。' };
  const lamp = whoNow(s, 'deng_sou');
  const old = stillThere(s, 'deng_sou');
  if (!f.dengsou_met && lamp && (old || !lamp.met)) return { key: 'wh:deng', text: `燈塔：${lamp.name}`, why: `潮娘說：海上的事，問燈塔底下${old ? '那個老頭' : '守燈的人'}。燈塔在最東邊的岬角上。` };
  if (f.blood_night_done && !f.jk_paper_seen) return { key: 'wh:paper', text: '江口：漁民撈起的紙', why: `江口的漁民說，${nightYear(s)}七月以後，江上漂下來很多紙。` };
  if ((f.page_first || f.night_ink_full || f.finger_taken) && !f.dengsou_ink && old) return { key: 'wh:ink', text: '燈塔：燈叟', why: `燈叟在海上待了${ago(s, 300)}年。你手上的墨，他也許認得。` };
  if (f.page_first && !f.sea_sleep) return { key: 'wh:sleep', text: '在海上過一夜', why: old ? '燈叟說過：在海上，墨寫不住。' : '守燈的人說，上一個守燈的在簿子上寫過：海上的墨，寫不住。' };
  if (f.alian_seen && !f.alian_met) return { key: 'wh:alian', text: '夜裡，鮫人礁', why: '礁石上唱歌的那個人，看見你就鑽進了海裡。夜裡再去，站遠一點，等她。' };
  return null;
}

/** (2.2) 無盡海・歸墟一帶: somewhere to set foot, the old 拾骨人, the stair the low tide bares, the street on the night of the full moon. */
function guixuGoal(s) {
  const f = s.flags;
  const n = s.nodes;
  if (!n.jingluo?.visited) return { key: 'gx:jingluo', text: '去鯨落', why: '骨頭露出海面的那座島：底下搭著拾骨人的棚子，也有船回望潮城。在這片海上，先找個落腳的地方。' };
  if (!f.shigu_met) {
    const who = whoNow(s, 'shigu');
    return { key: 'gx:shigu', text: `鯨落：${nameNow(s, 'shigu')}`, why: `在鯨落鋸骨頭的${stillThere(s, 'shigu') ? '老人' : '人'}。這一帶的事，${ta(who)}都知道一點。` };
  }
  if (n.gx_shizhu?.visited && !f.cc_been) return { key: 'gx:chen', text: '石柱圈：等退潮', why: '柱子圈著的那一池水，退潮的時候會乾，底下有台階，一級一級往下走。清晨四點、下午四點前後，潮水退得最低。' };
  if (f.shigu_haishi && !f.hs_seen) return { key: 'gx:haishi', text: '月圓的夜裡：海市', why: `${stillThere(s, 'shigu') ? '拾骨人' : '鯨落的人'}說，每月十五，天一黑，鰲背島西南邊的海上會浮起一條街。天亮以前一定要走。` };
  return null;
}

/**
 * (2.3) Where 第三章 stands with your own page once there is something on it: who the old ferryman is, his last trip
 * down, 墟底 (and what to do there), and down again yourself if you came up with it still not settled.
 */
function pageGoal(s) {
  const f = s.flags;
  if (inXudi(s)) {
    const way = boatWaits(s) ? '老船夫的船還停在下來的地方' : '坡頂那片往上流的水，踩著就走得上去';
    if (pageEnd(s)) return { key: 'xu:up', text: '從墟底上來', why: `${way}。${canThrow(s) ? '那根手指還在你身上：想扔，先回水流盡的地方扔。' : ''}` };
    if (!f.page_first) return { key: 'xu:bare', text: '從墟底上來', why: `你那一頁還沒有字，這裡的墨凝不成你的樣子。${way}。` };
    if (inkSelfDown(s)) {
      return { key: 'xu:settle', text: '你那一頁，要怎麼了結', why: `走進天河最後的水，洗掉；向水流盡的地方那一灘墨伸手，留著${canWrite(s) ? '；或用那根手指蘸墨，自己寫一行' : ''}。卡上寫著代價，選了就不能改。` };
    }
    return { key: 'xu:ink', text: '水流盡的地方', why: `跟著那條銀色的水往下走，走到最深的地方，你那一頁的墨在那裡等你。打不過，退到${boatWaits(s) ? '船邊' : '坡頂往上流的水邊'}，就算跑掉了。` };
  }
  if (!f.page_first || pageEnd(s)) return null;
  if (xuKnows(s)) return { key: 'xu:again', text: '歸墟邊上：再下去', why: '歸墟認得你了：到歸墟一帶最東邊那圈礁石邊，自己就下得去。你那一頁，還沒有了結。' };
  if (ferryTold(s)) return { key: 'xu:last', text: '老船夫：「帶我下歸墟。」', why: '他說過：天河的水洗得掉墨，那水最後流盡在歸墟。準備好了，就到白鶴渡、鶴歸渡或江口，坐他的船的時候跟他說。' };
  if (mayAsk(s)) return { key: 'xu:who', text: '老船夫：他到底是誰', why: '你看見的事，夠問他一句了。白鶴渡、鶴歸渡、江口，坐他的船的時候直接問。' };
  // (nothing yet that points to him: the red cloth is there to be lifted whenever you will)
  if (s.nodes.longwang?.known && !hasClue(s, 'statue')) return { key: 'xu:cloth', text: '龍王廟：紅布底下', why: '江口到望潮城，人人拜龍王。廟裡那尊神像披著紅布，看不清是什麼。' };
  return null;
}

/** 南嶺 (0.21): where its stories stand — the well and the 蠱母, 阿山's brother, the falls, 韓三's pack. */
function nanlingGoal(s) {
  const f = s.flags;
  const it = s.player.items;
  if ((s.vars.kills?.gu_mother || 0) > 0) {
    if (!f.gu_nest_burned) return { key: 'nl:nest', text: '萬蠱谷：燒了蠱巢', why: '蠱母死了，巢裡的卵還在。到谷底的蠱巢前，一把火燒乾淨。' };
    if (!f.gu_cleared) return { key: 'nl:elder', text: `回青竹寨見${nameNow(s, 'yan_bo')}`, why: `蠱母死了，巢也燒了。回寨子告訴${nameNow(s, 'yan_bo')}。` };
    if (!f.bizhang_gu) return { key: 'nl:luo', text: `去找${nameNow(s, 'a_luo')}`, why: `${stillThere(s, 'yan_bo') ? '岩伯' : '寨老'}說，${nameNow(s, 'a_luo')}有東西要給你。` };
  } else if (f.luo_told) {
    return { key: 'nl:mother', text: '萬蠱谷：除蠱母', why: '蠱母在萬蠱谷深處。瘴氣用避瘴丹擋；蠱蟲和蠱母都屬金，怕火。牠很強——煉氣後期，帶足丹藥再去。' };
  } else if (f.gu_task || f.well_seen) {
    return { key: 'nl:ask', text: `問${nameNow(s, 'a_luo')}：井裡的蟲`, why: `百藥鋪的${nameNow(s, 'a_luo')}懂蠱。去問問${ta(whoNow(s, 'a_luo') || { gender: '女' })}，寨井裡那些死蟲是什麼。` };
  }
  if (f.a_shui_lost && !f.a_shui_found && !f.a_shui_bones)
    return stillThere(s, 'a_shan')
      ? { key: 'nl:shui', text: '瘴林：找阿水', why: '阿山的弟弟阿水，困在瘴林南邊的白絲洞。進瘴林前，記得帶避瘴丹。' }
      : { key: 'nl:shui', text: '瘴林：白絲洞', why: '很多年前，青竹寨有個叫阿水的少年進了瘴林，沒有回來，寨子裡給他立了一座空墳。進瘴林前，記得帶避瘴丹。' };
  if (f.a_shui_bones && !f.a_shui_home) return { key: 'nl:home', text: '青竹寨：帶阿水回家', why: `林子邊上有一座空了很多年的墳。把他交給${nameNow(s, 'a_shan')}。` };
  if (f.a_shui_found && !f.a_shui_saved) return { key: 'nl:shan', text: `回寨子見${nameNow(s, 'a_shan')}`, why: `阿水救回來了。去${nameNow(s, 'a_shan')}家看看。` };
  if (f.falls_hint && !f.falls_cave_found) return { key: 'nl:falls', text: '碧潭：瀑布後面', why: '有人看見瀑布後面有光。到碧潭的瀑布前看看。' };
  if (f.falls_cave_found && !f.houtu_read) return { key: 'nl:cave', text: '水簾洞：讀石壁', why: '水簾洞的石壁上刻滿了字。' };
  if (it.han_pack > 0) return { key: 'nl:pack', text: '嶺口：把包袱還給韓三', why: stillThere(s, 'han_san') ? '韓三在嶺口的草棚裡。' : `韓三不在了。嶺口的草棚裡，現在是${nameNow(s, 'han_san')}。` };
  if (f.zhai_met && !f.gu_task && !f.well_seen) return { key: 'nl:well', text: '青竹寨：寨井發苦', why: `寨子的井水苦了。到井邊看看，或找寨老${nameNow(s, 'yan_bo')}問問。` };
  return null;
}

/** The five steles of 沉沙古城 (content/events/ximo.js). */
const STELES = ['stele_city', 'stele_ferry', 'stele_star', 'stele_break', 'stele_farewell'];

/** 西漠 (0.22): where its stories stand — 禿鷲寨 for 康駝頭, 了空's master in 沙陀寺, the steles of the old city and the gate under its tower. */
function ximoGoal(s) {
  const f = s.flags;
  const kills = s.vars.kills || {};
  if (f.kang_asked && !f.vulture_done) return { key: 'xm:vulture', text: '黑戈壁：禿鷲寨', why: `${stillThere(s, 'kang_tuotou') ? '康駝頭' : '康家駝隊'}請你去禿鷲寨，跟禿鷲討個說法。禿鷲是築基中期的刀客；寨子在黑戈壁北邊的土堡裡，路上的沙盜會先攔你。` };
  if (f.vulture_done && f.kang_asked && !f.kang_paid) return { key: 'xm:kang', text: `回月泉見${nameNow(s, 'kang_tuotou')}`, why: `禿鷲寨的事了了。回月泉告訴${nameNow(s, 'kang_tuotou')}。` };
  if ((kills.kuchan || 0) > 0 && !f.shatuo_rest) return { key: 'xm:hall', text: '沙陀寺：再進一次大殿', why: '枯禪倒下了。回大殿看看。' };
  if (f.shatuo_task && !(kills.kuchan > 0)) return { key: 'xm:kuchan', text: '沙陀寺：夜裡的大殿', why: `${stillThere(s, 'liao_kong') ? '了空請你替他看一眼師父' : '了空到走的那一天，都在等一個人，替他看一眼師父'}。沙陀寺的乾屍夜裡才走動，大殿前坐著的就是枯禪。陰屍怕火、怕符，刀劍傷它們不深。` };
  if (f.shatuo_rest && !f.liaokong_told) return { key: 'xm:liao', text: `回月泉見${nameNow(s, 'liao_kong')}`, why: stillThere(s, 'liao_kong') ? '沙陀寺的僧人都安息了。告訴老胡楊底下的了空。' : `沙陀寺的僧人都安息了。了空等的就是這一句，現在是${nameNow(s, 'liao_kong')}替他等著。` };
  if (f.shatuo_key && !f.dari_read) return { key: 'xm:caves', text: '沙陀寺：藏經窟', why: '枯禪留下一把銅鑰匙，開的是千佛窟最裡頭的藏經窟。' };
  const read = STELES.filter((id) => f[`read_${id}`]).length;
  if (f.palace_open && !f.palace_seen) return { key: 'xm:palace', text: '沉沙古城：地宮', why: '星門開了。走下台階，去地宮裡看看。' };
  if (f.steles_read && !f.palace_open) return { key: 'xm:gate', text: '沉沙古城：星門', why: '五塊碑都讀完了。觀星台背後的星門，該開了——守門的石翁仲很強，準備好再去。' };
  if (read > 0) return { key: 'xm:steles', text: `沉沙古城：讀碑（${read}/5）`, why: '古城裡還有沒讀過的石碑：南門一塊，西邊的舊碼頭一塊，觀星台附近三塊。' };
  if (s.nodes.lost_city?.visited && !read) return { key: 'xm:read', text: '沉沙古城：讀碑', why: '古城裡立著幾塊石碑，刻滿了沒人認得的字。走近看看。' };
  if (s.nodes.yuequan?.visited && !f.kang_asked && !f.vulture_done) return { key: 'xm:caravan', text: '月泉：康家駝隊', why: `月泉東邊紮著一支駝隊，駝隊的頭${nameNow(s, 'kang_tuotou')}好像有事發愁。` };
  return null;
}

/** 北原 (0.23): where its stories stand — the mine for 霍堡主, the 冰麟 on the knot of the veins, what sleeps under 北冥, 阿蘭's father, 顧遠's iron. */
function beiyuanGoal(s) {
  const f = s.flags;
  const it = s.player.items;
  const kills = s.vars.kills || {};
  const n = s.nodes;
  // ((3.0) from 落星原, for 寒衣)
  if (it.xing_xuelian > 0 && s.npcs.han_yi?.alive) return { key: 'by:snowstar', text: '靈脈裂谷的石洞：寒衣', why: `你在落星原撿到的那顆結霜的星，是她等了${ago(s, 40)}年的那個人。` };
  // the mine
  if (kills.silk_queen > 0 && !f.cocoons_cut) return { key: 'by:cocoons', text: '寒鐵礦：深巷盡頭', why: '冰蠶母死了。巷道盡頭的石頂上，還吊著三個白色的繭。' };
  if (kills.silk_queen > 0 && !f.mine_cleared) return { key: 'by:huo', text: `回寒鐵堡見${nameNow(s, 'huo_bao')}`, why: `深巷裡的東西死了。回堡主府告訴${nameNow(s, 'huo_bao')}。` };
  if (f.mine_deep_open && !(kills.silk_queen > 0)) return { key: 'by:queen', text: '寒鐵礦：深巷裡的冰蠶母', why: '冰蠶母在深巷盡頭：噴霜、在你腳下鋪冰、吐絲把你的腳凍在地上（凍住了就閃避掙脫），還會叫冰蠶出來。牠屬水，土的招式剋牠。' };
  if (f.mine_asked && !f.mine_deep_open) return { key: 'by:deep', text: '寒鐵礦：深巷', why: `${stillThere(s, 'huo_bao') ? '霍堡主' : '寒鐵堡的堡主'}請你下深巷看看。礦口在堡西門外；最深的那條巷道，口上釘著木板。夜裡去，聽得見歌聲。` };
  // the rift
  if (kills.ice_qilin > 0 && !f.node_open) return { key: 'by:node', text: '靈脈裂谷：靈脈結', why: '冰麟倒下了。到裂谷正中的靈脈結看看。' };
  if ((f.qilin_fed || f.qilin_slain || kills.ice_qilin > 0) && !f.hanyi_taught) return { key: 'by:hanyi', text: '回石洞見寒衣', why: '靈脈結露出來了。去崖腳下的石洞告訴寒衣。' };
  if (f.hanyi_met && !f.node_open) {
    const lotus = it.xuelian || 0;
    if (lotus >= 3) return { key: 'by:feed', text: '靈脈裂谷：把雪蓮給冰麟', why: '三朵雪蓮夠了。走近靈脈結，冰麟會過來看你。' };
    return { key: 'by:lotus', text: `採雪蓮（${lotus}/3）`, why: '寒衣說，冰麟喜歡雪蓮，三朵。天鏡峰頂的冰鏡縫裡最多（只有會飛的上得去）；雪山、斷雲崖上偶爾也採得到。或者，拔劍——牠是北原最強的妖獸。' };
  }
  // 北冥
  if (f.kun_seen && !f.bingsou_told) return { key: 'by:bingsou', text: `北冥：回漁屋見${nameNow(s, 'bing_sou')}`, why: `你看見了冰底下的那條魚。告訴${nameNow(s, 'bing_sou')}。` };
  if (f.bingsou_met && !f.kun_seen) return { key: 'by:kun', text: '北冥：冰心', why: `${stillThere(s, 'bing_sou') ? '冰叟' : '守冰洞的人'}說，北冥底下睡著一條魚。到北冥正中的冰心看看——夜裡去，或者放出神識往下探（築基）。冰面上顏色發黑的地方是薄冰；夜裡，冰上有雪魄。` };
  // 阿蘭's father
  if (it.alan_knife > 0 && !f.alan_closure)
    return stillThere(s, 'a_lan')
      ? { key: 'by:alan', text: '白狼部：把獵刀還給阿蘭', why: '那把纏紅繩的獵刀，是阿蘭阿爹的。' }
      : { key: 'by:alan', text: `白狼部：把獵刀交給${nameNow(s, 'a_lan')}`, why: '那把纏紅繩的獵刀，是從前部裡一個獵人的。他女兒等了一輩子，沒有等到。' };
  if (f.alan_asked && !f.alan_closure) return { key: 'by:remains', text: '冰原東邊：找阿蘭的阿爹', why: `阿蘭的阿爹往冰原東邊追白狼王，再也沒回來。${stillThere(s, 'a_lan') ? '' : '阿蘭等了他一輩子。'}白狼王就在那一帶，小牛那麼大，會叫狼群——小心。` };
  // 顧遠's iron
  if (f.mine_cleared && f.guyuan_met && !f.guyuan_done && stillThere(s, 'gu_yuan')) return { key: 'by:guyuan', text: '寒鐵堡：顧遠', why: '礦開了。酒館裡的顧遠，可以買鐵回青雲宗了。' };
  // 小石's father (東荒's 陳家)
  if (f.chen_met && !f.frozen_found && !f.chen_letter)
    return f.huo_chen
      ? { key: 'by:chen', text: '雪嶺口到寒鐵堡的路邊', why: `${stillThere(s, 'huo_bao') ? '霍堡主' : '寒鐵堡的堡主'}說，老陳冒著大雪翻嶺回家，就再也沒有消息了。下嶺那條路，留意路邊。` }
      : { key: 'by:chen', text: '寒鐵堡：問問老陳', why: `鎮南陳家的男人到寒鐵堡挖礦，後來就沒有信了。問問堡主${nameNow(s, 'huo_bao')}。` };
  // where they start
  if (n.hantie_fort?.visited && !f.mine_asked && !f.mine_cleared) return { key: 'by:fort', text: '寒鐵堡：堡主府', why: `寒鐵堡的礦停了一半，堡主${nameNow(s, 'huo_bao')}好像有事發愁。` };
  if (n.lingmai_rift?.visited && !f.hanyi_met) return { key: 'by:cave', text: '靈脈裂谷：石洞', why: '裂谷崖腳下有一個石洞，洞口掛著獸皮，透出火光。' };
  if (n.bailang_camp?.visited && !f.alan_asked && !f.alan_closure) return { key: 'by:camp', text: `白狼部：${nameNow(s, 'a_lan')}`, why: stillThere(s, 'a_lan') ? '營火邊削箭桿的姑娘，身邊立著一張比她還高的弓。' : '現在背著那張弓的人。弓很老了，比人還高。' };
  if (n.beiming?.visited && !f.bingsou_met) return { key: 'by:hut', text: `北冥：${nameNow(s, 'bing_sou')}`, why: `北冥岸邊的冰洞旁，坐著一個釣魚的${stillThere(s, 'bing_sou') ? '老人' : '人'}。` };
  return null;
}

/**
 * (3.0) 第四章, as far as it goes yet (world/tianqing.js): the gate on 不周山 he would like to knock at once more, and
 * what lies west of it. Said wherever you are, but only once he has asked (or you have knocked of your own accord).
 */
function gateGoal(s) {
  const f = s.flags;
  if (!f.tq_called && !knocks(s)) return null;
  const here = s.world?.map === 'beiyuan';
  if (!knocks(s)) return { key: 'tq:knock', text: `${here ? '' : '北原，'}不周山頂：敲門`, why: '找到殘頁・雪的那道門。它是關著的，一直都是；可是門裡有人。走近了，敲三下。' };
  if (tqDay(s) == null) return { key: 'tq:west', text: `${here ? '' : '北原，'}斷雲崖往西`, why: `不周山的西邊是什麼樣子，沒有人說得清。斷雲崖最西邊的山腳有一道裂口，裡頭有路，繞得過去，要半天；從山頂的西沿也下得去。${warnTq(s)}` };
  if (skyTouched(s) == null) return { key: 'tq:back', text: '不周山西邊：天碰到地的地方', why: '倒下的天柱往西北躺過去，柱頭那裡，天碰到了地。從北原的斷雲崖往西，半天就到候門坡。' };
  return null;
}
/** (3.0) A word to one not yet strong enough for what lives there — never a wall. */
const warnTq = (s) => (s.player.realm < 4 ? '那邊的東西，元嬰遇上了也得小心；你還沒有結嬰，看見不對就跑。' : '');
/** (3.0) He would answer another knock, and has more to say. */
function knockGoal(s) {
  if (!knocks(s) || !gateListens(s) || ['year', 'snow', 'play', 'five', 'sleep', 'hand'].every((id) => tqOf(s)?.said?.[id])) return null;
  return { key: 'tq:again', text: '不周山頂：再敲一回門', why: '門裡的人，隔一陣子才應一回。上回到現在，夠久了。' };
}

/** (3.0) 天傾: the fire at 候門坡 first, the plain of stars, the eye that is the light, and where the sky comes down; then what looks different once you have touched it. */
function tianqingGoal(s) {
  const f = s.flags;
  const n = s.nodes;
  if (!f.hm_met) return { key: 'tq:houmen', text: '候門坡：坡上的火', why: `斷柱腳下有三間石屋，一堆火。有人住。在這一帶，先找個落腳的地方。${warnTq(s)}` };
  if (!f.yn_road) return { key: 'tq:road', text: '候門坡：問問雲娘', why: '倒在這一帶的人，都是她撿回來的。往外走要小心什麼，她最清楚。' };
  if (s.player.items.xing_xuelian > 0) return { key: 'tq:snow', text: '回北原：靈脈裂谷的石洞', why: `那顆結霜的星，是寒衣等了${ago(s, 40)}年的那個人。候門坡往東，沿著山腳的路走，半天就到斷雲崖。` };
  if (!s.seen?.ls_arrive) return { key: 'tq:stars', text: '落星原', why: '倒下的柱子南邊，有一大片平原。天上沒有星，因為星都在地上。夜裡看得最清楚；黑的時候，待在還亮著的星旁邊。' };
  if (!f.zy_eye_met) return { key: 'tq:eye', text: '燭陰谷：光從哪裡來', why: `這裡沒有太陽，光是從西邊的一道峽谷裡照過來的。${s.seen?.tq_blink ? '那是一隻眼睛。白天去，牠睜著眼。' : '白天，往光來的地方走。'}` };
  if (skyTouched(s) == null) return { key: 'tq:sky', text: '天腳：天碰到地的地方', why: '順著倒下的柱子往西北走，一直走到頭。最後那一段天太低，誰都飛不過去；也可以從柱子的斷口鑽進去，從裡面走。' };
  if (f.yn_letter && !f.tj_print_seen) return { key: 'tq:letter', text: '天腳：雲娘的那一行字', why: '她說，天腳往東幾步有一道褶子，她寫的那一句在褶子裡頭。替她看看，還在不在。' };
  if (f.tj_print_seen && f.yn_letter && !f.yn_told_letter) return { key: 'tq:told', text: '候門坡：告訴雲娘', why: '那一行字還在。旁邊多了一個印子。' };
  if (!f.bt_known && n.butian?.known) return { key: 'tq:mend', text: '補天坑：坑壁上的字', why: '坑壁上刻著四行字，說的是怎麼補天。你摸過天了，再去讀一遍。' };
  if (!f.zx_axis && f.zx_in) return { key: 'tq:axis', text: '柱心：一圈一圈的印子', why: '柱心的牆上，有很細很密的印子，一圈一圈繞著柱子。你摸過天了，再去看看。' };
  return knockGoal(s);
}

/** 中州 (1.0): where its stories stand — the city first; what has come due; the board; the old observatory; the sword sect. */
function zhongzhouGoal(s) {
  const f = s.flags;
  const n = s.nodes;
  const su = s.npcs.su_qingyao;
  if (!n.linjiang?.visited) return { key: 'zz:city', text: '去臨江城', why: '鶴歸渡往東北，就是臨江城：中州的第一座大城。城裡有天驕榜，有懸賞，也有按月出租的洞府。' };
  if (f.bang_beaten && !f.bang_blank && s.day >= (s.vars.bang_day ?? Infinity) + 7) return { key: 'zz:blank', text: '臨江城：再去看看天驕榜', why: '新榜貼出來了，榜樓下圍了一圈人。' };
  // (1.1) 沈清歌's letter; the 生死約戰's day; 葛老's book back to his sister
  if (s.player.items.shen_letter > 0 && !f.shen_letter_given && s.npcs.lin_chen?.alive) return { key: 'zz:letter2', text: '上官商棧：把信交給林塵', why: '沈清歌說：別讓他喝謝家的東西。' };
  if (s.player.items.ge_danjing > 0 && !f.ge_book_known && n.baicao?.known) return { key: 'zz:ge', text: '百草谷：葛雲蘅', why: '百草谷的谷主姓葛。孫掌櫃的師父葛老，是從中州來的。' };
  // (1.1) 龍脊嶺: done what was asked, go and say so; 天劍宗: up the steps with the shard, and to the pool
  if (f.lg_clear_sg && !f.lg_side) return { key: 'zz:vein', text: `上官商棧：告訴${nameNow(s, 'shangguan_jin')}`, why: '謝家的人從礦底出來了。到官府替上官家作個證。' };
  if (f.lg_clear_xie && !f.lg_side) return { key: 'zz:vein', text: `臨江城：找${nameNow(s, 'xie_xuanlang')}領賞`, why: '上官家的礦工下山了。' };
  if (f.ye_promise && f.sword_stele_read && s.player.items.broken_sword > 0 && !f.tj_ancestors_seen && s.npcs.ye_guhan?.alive) return { key: 'zz:ye2', text: '天劍宗山門：葉孤寒', why: '他說過，改天帶你上去看一樣東西。你讀過劍冢碑，懷裡有古劍殘片。' };
  if (f.tj_ancestors_seen && s.player.items.broken_sword > 0 && !f.duantian_forged) return { key: 'zz:pool', text: '天劍宗：劍池', why: '闕老說，劍池還認得那截殘片。池裡的劍靈認了你，劍就接得回來。' };
  if (f.duel_notice && !f.duel_done && s.day <= DUEL_DAY) return { key: 'zz:duel', text: '九月十五：天劍宗山門外', why: '葉孤寒和林塵要在天劍宗山門外立生死狀論劍。牽頭的是謝家。那一天在山門外，就看得到。' };
  if (s.npcs.wang_er?.alive && !f.wanger_letter1 && s.day >= (s.vars.zz_first ?? Infinity) + 30) return { key: 'zz:letter', text: '鶴歸渡：老船夫找你', why: '老船夫從東荒回來了，懷裡揣著一封信。' };
  if (su?.alive && su.met && su.loc === 'linjiang' && !f.su_zz_met) return { key: 'zz:su', text: '臨江城的榜樓：蘇清瑤', why: '她說過：中州見。' };
  if (!f.bang_beaten) return { key: 'zz:board', text: '臨江城：天驕榜的擂台', why: '榜上的人，誰來挑戰都得接。打贏了，看看星官怎麼說。' };
  if (n.guanxing?.known && !f.gx_page)
    return f.gx_guard_down
      ? { key: 'zz:star', text: '舊觀星台：石縫裡的那頁紙', why: '夜裡，星光照得進石縫的時候，才看得見。' }
      : { key: 'zz:star', text: '舊觀星台：夜裡上石台', why: '台邊的石獸夜裡才醒。打得過牠，才上得了台。' };
  if (n.tianjian?.known && !f.ye_zz_met && s.npcs.ye_guhan?.alive) return { key: 'zz:ye', text: '天劍宗山門', why: f.ye_lineage ? '葉孤寒說過：中州見。' : '城東北的劍山上，是天劍宗。' };
  // (1.2) 天衍城: 蘇清瑤's token says where; papers for the pass; the 血月名冊 waiting on those who can say yes
  if (f.su_token && !f.su_archive && !nightDone(s) && su?.alive) return { key: 'zz:capital', text: '去天衍城：欽天監', why: '蘇清瑤說：天衍城，欽天監，星官署。她的腰牌過得了官道關，也上得了臨江城的傳送陣。' };
  if (f.ty_pass_asked && !papersOf(s) && !f.ty_arrived && !palaceEmpty(s))
    return (s.rep?.linjiang || 0) >= 25
      ? { key: 'zz:pass', text: '臨江城的城主府：通行令牌', why: '你在臨江城有些名號了。城主府的書吏辦令牌，兩百靈石。' }
      : { key: 'zz:pass', text: '通行令牌', why: '城主府只給有名號的人辦令牌（懸賞堂揭幾張榜）；上官家押貨的牌子也算數；天劍宗的客卿報名號就行。或者，夜裡去官道關。' };
  if (f.ty_roster && !f.roster_boat && !nightDone(s) && f.sg_met) return { key: 'zz:boat', text: '上官商棧：樓船', why: '要把東荒的人撤過江，得有樓船。' };
  return null;
}

/** (1.2) Papers for the capital (content/events/tianyan.js papers). */
const papersOf = (s) => (s.player.items.tongxing_ling || 0) > 0 || (s.player.items.qintian_token || 0) > 0 || !!s.flags.tianjian_guest;

/** (1.2) 天衍城: 欽天監 (with 蘇清瑤, or 衛長庚's summons from the 天驕閣), the 血月名冊, the 皇陵. */
function tianyanGoal(s) {
  const f = s.flags;
  const n = s.nodes;
  const su = s.npcs.su_qingyao;
  if (!n.waicheng?.visited) return { key: 'ty:city', text: '進天衍城', why: `官道往東，過了十里亭就是西門。${palaceEmpty(s) ? '' : '城裡禁空：別在城上飛。'}` };
  if (f.su_token && !f.su_archive && !nightDone(s) && su?.alive) return { key: 'ty:su', text: '欽天監：蘇清瑤', why: '她說：天衍城，欽天監，星官署。腰牌給禁軍看，御階在外城的北門外。' };
  // (after the night, only while 衛長庚 is there to send for you: content/events/tianyan.js summoned)
  if (!f.ty_book_seen && !dayanOf(s) && (nightDone(s) ? !f.wei_met && s.npcs.wei_changgeng?.alive && (!f.finger_done || f.finger_court) : !(su?.alive && (f.su_zz_ally || f.su_zz_beaten)))) return { key: 'ty:board', text: '天衍城：天驕閣', why: '天驕榜是從哪裡抄出來的？去天驕閣看看天下的榜。' };
  if (f.ty_roster && !nightDone(s) && !Object.keys(s.vars.roster || {}).length) return { key: 'ty:roster', text: '見聞：血月名冊', why: '東荒的人，誰撤，誰躲，託給誰：一個一個寫上去。' };
  if (n.huangling?.known && !n.huangling.visited) return { key: 'ty:tomb', text: '大衍皇陵', why: '城西北的山裡，開國皇帝的陵。神道從外城西門外往北。' };
  if (n.huangling?.visited && !f.hl_open) return { key: 'ty:gate', text: '皇陵：陵門前的石龜', why: '陵門口趴著一隻石龜，三千年沒讓人過去。牠很強——金丹以後再去。' };
  if (f.hl_open && !f.hl_seen) return { key: 'ty:coffin', text: '皇陵地宮：梓宮', why: '陵門後面，九十九級台階往下。' };
  return null;
}

/**
 * What you could do next: { key, text, why } (or null while the opening
 * still leads you by the hand). The first that applies, from what cannot
 * wait to what can.
 */
export function nextGoal(s) {
  const p = s.player;
  if (!s.flags.opening_done || s.dead) return null;
  if (s.secl) return null;
  // over the hills (0.21): 東荒's doings are a long way off
  const away = (s.world?.map || 'donghuang') !== 'donghuang';
  // (3.2) the 劫雲 over you: where it is to fall (world/leijie.js)
  const cloud = jieGoal(s);
  if (cloud) return cloud;
  // (3.2) 化神丹: what there is to do for it here. At the gate of 化神 it comes before the gate; else after what will not wait
  const pill = hsdGoal(s);
  // a step you can take now
  if (atBottleneck(s)) {
    if (pill && p.realm === 4 && atGateOf(p)) return pill;
    return p.realm === 0
      ? { key: 'qi', text: '引氣入體', why: '修為夠了。打開右上的「修煉」，按「引氣入體」，就是煉氣一層的修士了。' }
      : p.realm === 2 && atGateOf(p)
        ? { key: 'bt', text: '結丹', why: `修為已經圓滿，可以衝擊金丹了（「修煉」頁）。凝金丹每顆加一成五（最多兩顆，丹方在北原的寒衣那裡）；在北原的靈脈結上衝擊再加一成${s.flags.hanyi_guard ? '，寒衣會替你護法' : ''}。失敗會受傷、掉修為。` }
        : p.realm === 4 && atGateOf(p) && hsdEaten(s) < HSD_MOST
          ? { key: 'bt', text: '衝擊化神', why: `修為已經圓滿，可以衝擊化神了（「修煉」頁）。化神丹一顆多一成，一生兩顆${s.flags.recipe_huashen ? '' : '：方子刻在一把鐵壺的壺底，壺在候門坡，雲娘天天拿它煮茶'}。感悟、心境、護法也都算數。` }
        : { key: 'bt', text: '衝擊瓶頸', why: '修為已經圓滿。到「修煉」頁衝擊瓶頸；築基可以服築基丹提高成功率，失敗會受傷、掉修為。' };
  }
  if (p.realm === 0) return { key: 'secl0', text: '閉關，攢夠修為', why: '在清虛觀這種靈氣好的地方按「坐」→「閉關」。閉關要真實時間（遊戲一天約三秒），關掉遊戲也會繼續。修為攢夠就能引氣入體。' };
  // a wound, or low blood
  if (p.injury > 0) return { key: 'hurt', text: '養傷', why: '受了傷，氣血上限會變低。「坐」下歇息、閉關，或吃療傷的丹藥。' };
  const V = pools(s);
  if (V.hp < V.cap * 0.35) return { key: 'hp', text: '歇一歇，回氣血', why: '氣血不多了。按「坐」歇息，每個時辰回兩成；或吃回春丹、止血草。' };
  // (2.2) 王二 has fallen ill — once in a life, and only the year: before what comes round again (world/beats3.js: the letter from 青石鎮): home, before the spring
  if (s.flags.wanger_letter2 && s.flags.wanger_dying && s.npcs?.wang_er?.alive) {
    return { key: 'wanger', text: '王二病了：回青石鎮', why: '郎中說，熬不過明年開春。他每天都坐在門口。' };
  }
  // (3.1) a letter from one whose last year it is: the first days after it, and the last month
  const last = lifeGoal(s, 'now');
  if (last) return last;
  // something happening now, or soon
  const tide = tideTonight(s);
  for (const h of happenings(s, 6)) {
    const now = h.from <= s.day;
    if (h.name === '靈潮' && now) return { key: 'tide', text: '靈潮：快閉關', why: '靈潮這三天修煉快五成。找個靈氣好的地方閉關。' };
    // (the rest happen in 東荒)
    if (away) continue;
    if (h.name.endsWith('開啟') && now) {
      const id = Object.keys(SECRET_REALMS).find((k) => `${SECRET_REALMS[k].name}開啟` === h.name);
      if (id && realmOpen(s, id) !== null && !realmDone(s, id)) return { key: `realm:${id}`, text: h.name, why: `${h.name}，入口在${h.where}。每次開啟只能闖一回，每一層都能見好就收。` };
    }
    if (h.name === '獸潮' && (tide !== null || h.from - s.day <= 1) && s.vars.tideFought !== tide) return { key: 'beasts', text: '獸潮將至：守青石鎮', why: '黑風林的狼群要衝下山了。入夜時人在青石鎮，可以和獵戶一起守鎮口。' };
    if (h.name === '異寶出世') return { key: `omen:${h.spot}`, text: `異寶出世：${h.where}`, why: `寶光落在${h.where}，只亮五天。已經有散修守在那裡了。` };
    if (h.name === '青雲宗開山收徒' && now && !s.flags.sect_member && !s.flags.recruit_declined) return { key: 'recruit', text: '開山收徒：去青雲宗', why: '十年一回。到青雲宗山門前測靈根，就能入門。也可以繼續做散修。' };
    if (h.name === '青雲宗大比' && now && s.flags.sect_member) return { key: 'tourney', text: '宗門大比：到任務堂', why: '每年六月初一到初十，在任務堂前開擂。連勝三場就是魁首。' };
  }
  // (1.3) the night of the blood moon, three days off; and after it, the top of 玉指峰
  const nd = nightDay(s);
  if (!nightDone(s) && nd >= s.day && nd - s.day <= 3 && (s.flags.night_warned || s.flags.ty_truth)) {
    return { key: 'night', text: `血月：${nightDate(s).replace('天元', '')}`, why: '戌時月亮升起。那時你在哪裡，那一夜就在哪裡：東荒的青石鎮、清虛觀、狐仙廟、落霞坊市、白鶴渡，可以守；人在天衍城，可以闖玉指峰。' };
  }
  // (2.2) 海上的血月, three days off (for 欽天監's 客卿)
  const sd = s.vars.seaNightDay;
  if (sd != null && !seaNightDone(s) && sd >= s.day && sd - s.day <= 3) {
    return { key: 'seanight', text: `海上的血月：${seaNightDate(s).replace('天元', '')}`, why: '戌時月亮升起，欽天監要在望潮城外畫圈。那時人在望潮城裡，就站得到你要站的那一邊；在別處，只看得見。' };
  }
  // (2.2) 玉指峰那一夜, three days off (world/finger.js): 葉孤寒 on the peak, the night of the 初一
  const yz = yzNightDay(s);
  if (yz != null && !yzNightDone(s) && yz >= s.day && yz - s.day <= 3) {
    return { key: 'yuzhi', text: `玉指峰那一夜：${fmtDate(yz).replace('天元', '')}`, why: '沒有月亮的夜。天黑以後到玉指峰頂（欽天監後面的天梯），葉孤寒在池邊守著。' };
  }
  // (2.2) 甲子七夕, three days off ((3.1) and every sixty years after: world/jiazi.js): the river runs backwards that night
  const river = jiaziGoal(s);
  if (river) return river;
  // (3.1) the same page once more: a month in a hundred years
  const again = copyGoal(s);
  if (again) return again;
  // (3.1) 胡三娘's 雷劫: the last month of it
  const fox = foxGoal(s);
  if (fox) return fox;
  // (3.1) 大衍's last day of court, in a few days; or a page in your bag that wants washing
  const court = dayanGoal(s, 'now');
  if (court) return court;
  // (2.0) 第三章: with the second done (or the book begun on you), the sea, down the river
  if (nightDone(s) && (s.flags.finger_done || s.flags.page_first) && !s.flags.wuhai_crossed && p.realm >= 2) {
    return { key: 'sea', text: '出海：順江而下', why: `大江往下游走，就是海。白鶴渡、鶴歸渡的老船夫都能載你順江而下${seaRoute(s) ? '；臨江碼頭也有上官家的樓船，三天到海邊的望潮城' : ''}。` };
  }
  if (nightDone(s) && !s.flags.finger_done && s.flags.zhongzhou_crossed) {
    return s.flags.ty_arrived
      ? { key: 'peak', text: '玉指峰頂：衛長庚在等你', why: '欽天監後面的天梯開了。天亮以後，什麼時候上去都可以——峰頂上有一頭守峰的獸，衛長庚是元嬰。' }
      : { key: 'peak', text: '去天衍城：玉指峰', why: '那一夜的朱筆，是從中州天衍城的玉指峰頂落下來的。官道關往東三天，或臨江城的傳送陣。' };
  }
  // (2.3) your own page: at 墟底, or a step from it (歸墟 knows you, and you are out on its sea) — before the rest of it
  const page = pageGoal(s);
  if (page && s.world?.map === 'guixu' && (inXudi(s) || xuKnows(s))) return page;
  // (3.2) a lotus in flower here, or a pill to make or to take
  if (pill && ['hsd:lotus', 'hsd:brew', 'hsd:eat'].includes(pill.key)) return pill;
  // (3.1) one of them is in this very land
  const life = lifeGoal(s, 'here');
  if (life) return life;
  // (3.2) 衍九: he has something to tell you; or waits by the water
  const yan = yanGoal(s);
  if (yan && s.world?.map === 'tianqing') return yan;
  // where the stories of the land you are in stand
  if (away) {
    const g = { nanling: nanlingGoal, ximo: ximoGoal, beiyuan: (x) => gateGoal(x) || beiyuanGoal(x) || knockGoal(x), tianqing: tianqingGoal, zhongzhou: zhongzhouGoal, tianyan: tianyanGoal, wuhai: wuhaiGoal, guixu: guixuGoal }[s.world.map]?.(s);
    if (g) return g;
  }
  if (pill) return pill;
  // the work you took
  const taken = Q.takenOf(s).map((q) => Q.progress(s, q)).filter(Boolean);
  const done = taken.find((w) => w.done);
  if (done) return { key: `handin:${done.key}`, text: `交差：${done.title}`, why: `${Q.BOARDS[done.board].name}的差事做完了，回榜前交差。` };
  if (s.flags.sect_member) {
    const next = SECT.nextRank(s);
    if (next && !next.why) return { key: 'promote', text: `晉升${next.name}`, why: '貢獻與修為都夠了。到青雲宗的任務堂晉升。' };
  }
  if (taken.length) {
    const w = taken[0];
    return { key: `work:${w.key}`, text: `差事：${w.title}（${w.have}/${w.need}）`, why: Q.askOf(w) };
  }
  if (page) return page;
  // (3.0) and then the gate
  const gate = gateGoal(s);
  if (gate) return gate;
  // (3.1) …or a long way off
  const far = lifeGoal(s, 'far');
  if (far) return far;
  // (3.1) …or an empty palace, that you have not been to see
  const hall = dayanGoal(s, 'far');
  if (hall) return hall;
  if (yan) return yan;
  // (0.23) a dead man's letter, carried home from the north
  if (s.player.items.frozen_letter > 0 && !away) return { key: 'chen', text: '鎮南田野：陳家', why: '那封凍住的信，寫著「青石鎮南，陳家小石收」。' };
  // 築基: the chapter's end is across the river
  if (p.realm >= 2 && !s.flags.chapter1_done && !away) return { key: 'ferry', text: '白鶴渡：渡江', why: '築基了，白鶴渡的老船夫肯載你過江了——那是第一章的終點，也是第二章「中州」的起點。走之前，想見的人先見一見；過了江，鶴歸渡的老船夫隨時載你回東荒。' };
  // (1.0) a save that saw the ending before the far bank was open: it is open now
  if (p.realm >= 2 && s.flags.chapter1_done && !s.flags.zhongzhou_crossed && !away) return { key: 'ferry', text: '白鶴渡：過江去中州', why: '中州的路通了。白鶴渡的老船夫說過：「中州不急，它又不會跑。」' };
  // (1.1) 葛雲蘅's letter for 孫掌櫃
  if (s.player.items.ge_invite > 0 && whoNow(s, 'sun_zg') && !away)
    return stillThere(s, 'sun_zg')
      ? { key: 'sun_invite', text: '回春堂：孫掌櫃', why: '百草谷的葛雲蘅託你捎信給他：讓他來百草谷。' }
      : { key: 'sun_invite', text: `回春堂：${nameNow(s, 'sun_zg')}`, why: '百草谷的葛雲蘅託你捎給孫掌櫃的信，還在你身上。他不在了，信總得有人收。' };
  // (1.1) 沈家 is ruined; she has a letter for 林塵, and nobody to take it over the river
  const shen = s.npcs.shen_qingge;
  if (s.flags.shen_fall && !s.flags.shen_letter_offered && s.flags.lin_zz && s.npcs.lin_chen?.alive && !s.flags.duel_done && shen?.alive && shen.loc && (p.realm >= 2 || s.flags.zhongzhou_crossed) && !away)
    return { key: 'shen_letter', text: `${NODES[shen.loc]?.name || '青石鎮'}：沈清歌`, why: '沈家敗落了。她有話，要託人帶過江。' };
  // (0.22) 老秦 has waited forty years for the beacon at 西風口 to answer his
  if (s.flags.laoqin_promise && !s.flags.west_beacon_lit && !away) return { key: 'xm:beacon', text: '西風口：點烽燧', why: `${stillThere(s, 'lao_qin') ? `落日關的老秦，${ago(s, 40)}年沒等到東邊的烽燧亮` : '落日關的烽燧，每天黃昏都還點著，等東邊的那一座回它'}。到西風口的烽燧下，等天黑了，點一把火。` };
  // (3.1) 元嬰, and no way of your own yet: what there is to look at once more
  const dao = daoGoal(s);
  if (dao) return dao;
  // the cave you found, not yet made your own
  if (s.flags.cave_found && !s.flags.home_claimed && !away) return { key: 'home', text: '收拾山腹洞府', why: '青石山腹那處洞府，收拾一下就是你的了：能閉關、煉丹、畫符，還能布聚靈陣，讓靈氣更濃。走到石縫前查看。' };
  // somewhere you have heard of
  const go = nearestUnseen(s);
  if (go) return { key: `go:${go}`, text: `去看看：${NODES[go].name}`, why: `聽說過${NODES[go].name}，還沒去過。打開地圖，點它，選「走過去」。` };
  // (1.2) a way out of 東荒 not yet taken, for one ready for it (nothing stops you sooner: each pass says what it costs)
  if (!away) {
    if (p.realm >= 1 && !s.flags.nanling_crossed) return { key: 'exit:nanling', text: '南嶺山隘：往南嶺', why: '鎮南丘陵的山隘翻過去，是南嶺：瘴氣、蠱、說另一種話的人。適合煉氣中期以後。' };
    if (p.realm >= 2 && !s.flags.ximo_crossed) return { key: 'exit:ximo', text: '西風口：往西漠', why: '古戰場往西的山口，風一年到頭往東吹，帶著沙。翻過去是西漠。' };
    if (p.realm >= 2 && !s.flags.beiyuan_crossed) return { key: 'exit:beiyuan', text: '雁回嶺：往北原', why: '斷石門往北，古道爬上雁回嶺。翻過去是北原，一年到頭都是冬天。' };
  }
  return { key: 'free', text: '閉關，或四處走走', why: '找個靈氣濃的地方閉關（修煉頁看得到此地的靈氣），或去還沒探索完的地方走走，留意傳聞和「大事」。' };
}

// ── first-time pointers ──

/** Each pointer: where it points, what it says, and when it applies. view: what is on the screen. */
export const COACH = [
  { id: 'act', at: 'act', text: '點這顆大鈕（或直接點那個人、那樣東西）', when: (s, v) => v.act },
  { id: 'fight', at: 'strike', text: '有東西靠近了！大鈕普攻，圍著的是招式，綠色閃避', when: (s, v) => v.cbtReady },
  { id: 'sets', at: 'strike', text: '右上寫著「壹」的小鈕：換另一組招式（鍵盤 Tab）。招式在「修煉 → 技能」配', when: (s, v) => v.cbtReady && v.sets },
  { id: 'sit', at: 'sit', text: '「坐」：歇息、四處搜尋、閉關', when: (s, v) => s.flags.opening_done && (s.world?.walked || 0) > 300 && !v.cbtReady },
  // (under the minimap: not while a fight's buttons are up — they reach that high)
  { id: 'menu', at: 'dock', text: '修為滿了：打開「修煉」突破', when: (s, v) => atBottleneck(s) && !v.cbtReady },
  { id: 'map', at: 'map', text: '點小地圖看大地圖，點一個地方就能走過去', when: (s, v) => Object.values(s.nodes).filter((n) => n.visited).length >= 2 && !v.cbtReady },
  { id: 'arts', at: 'arts', text: '「術」：會的法術和能燒的符', when: (s, v) => v.arts },
  { id: 'fly', at: 'fly', text: '「飛」：起飛；飛著的時候點地面就飛過去', when: (s, v) => v.fly },
];

/** The first pointer not yet seen that applies now (or null). seen: ids already shown. */
export function coachFor(s, view, seen) {
  if (!s || s.pending || s.secl || s.dead || view.sheet) return null;
  for (const c of COACH) if (!seen[c.id] && c.when(s, view)) return c;
  return null;
}
