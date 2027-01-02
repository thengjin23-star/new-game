// 成就 (0.14): marks of a life — the first breath of 靈氣, the first flight,
// a realm cleared, the night the town held. Checked now and then; each is
// kept with the day it was earned (s.vars.feats), and said when it comes.

import { FOES } from '../content/foes.js';
import { NODES, mapOf } from './map.js';
import { rankOf } from './sect.js';
import { rosterSummary } from './roster.js';
import { RIVAL_WINS } from './rival.js';
import { shenKnown } from './shentong.js';
import { GUIXU_NODES } from './maps/guixu.js';
import { tqDay, tqOf, skyTouched, knocks } from './tianqing.js';
import { FULL, YEAR_SEASONS, seasonsIn } from './fan.js';
import { daoOf } from './dao.js';
import { hsdEaten } from './huashen.js';

/** 歸墟一帶's places (any of them been to: you came that far). */
const GUIXU_IDS = Object.keys(GUIXU_NODES);

const BOSSES = Object.entries(FOES).filter(([, f]) => f.boss).map(([k]) => k);
const kills = (s) => Object.values(s.vars.kills || {}).reduce((a, b) => a + b, 0);
const visited = (s) => Object.entries(s.nodes || {}).filter(([id, n]) => n.visited && NODES[id]).length;
const ALL_PLACES = Object.keys(NODES).filter((id) => NODES[id].at && id !== 'hidden_cave' && NODES[id].kind !== 'river' && mapOf(id) === 'donghuang');
const NANLING_PLACES = Object.keys(NODES).filter((id) => NODES[id].at && mapOf(id) === 'nanling');
const XIMO_PLACES = Object.keys(NODES).filter((id) => NODES[id].at && mapOf(id) === 'ximo');
const BEIYUAN_PLACES = Object.keys(NODES).filter((id) => NODES[id].at && mapOf(id) === 'beiyuan');
const TIANQING_PLACES = Object.keys(NODES).filter((id) => NODES[id].at && mapOf(id) === 'tianqing');

/** (3.1) Of the plays before the gate (world/copies.js): is there one of which this is so? */
const ofPlays = (s, is) => Object.values(s.vars.copy?.plays || {}).some(is);
/** (3.1) Were you there when 大衍 came to its end, or did you see what was left of it (content/events/dayan.js)? */
const DAYAN_SEEN = ['dy_walk', 'dy_leave', 'dy_hall', 'dy_sea', 'dy_field', 'dy_gate'];

/** The marks: name, what it took, and the test. */
/** (1.2) Everyone on the 血月名冊 still in 東荒 has a plan written for them. */
function rosterFull(s) {
  if (!s.flags.ty_roster) return false;
  const { done, of } = rosterSummary(s);
  return of > 0 && done === of;
}

/** (1.3) The night over, and everyone on the 名冊 who was alive at dusk still alive at dawn (蘇清瑤 too, if she was up there). */
function nightAll(s) {
  const F = s.vars.night?.done ? s.vars.night.fates : null;
  if (!F) return false;
  const list = Object.entries(F).filter(([id]) => !id.startsWith('helper:'));
  return list.length > 0 && list.every(([, x]) => x.fate !== 'dead');
}

export const FEATS = [
  { id: 'qi', name: '引氣入體', desc: '成為煉氣修士。', test: (s) => s.player.realm >= 1 },
  { id: 'lianqi9', name: '煉氣圓滿', desc: '修到煉氣九層。', test: (s) => s.player.realm >= 2 || (s.player.realm === 1 && s.player.stage >= 8) },
  { id: 'zhuji', name: '築基', desc: '築基成功。', test: (s) => s.player.realm >= 2 },
  { id: 'first_blood', name: '初試身手', desc: '第一次打倒對手。', test: (s) => kills(s) >= 1 },
  { id: 'hundred', name: '百戰', desc: '打倒一百個對手。', test: (s) => kills(s) >= 100 },
  { id: 'boss', name: '斬首', desc: '打倒一個首領。', test: (s) => BOSSES.some((k) => s.vars.kills?.[k] > 0) },
  { id: 'tiger', name: '降虎', desc: '打倒古戰場北緣的赤炎妖虎。', test: (s) => s.vars.kills?.fire_tiger > 0 },
  { id: 'turtle', name: '伏龜', desc: '打倒鏡湖的玄龜。', test: (s) => s.vars.kills?.xuan_turtle > 0 },
  { id: 'sheng', name: '五行相生', desc: '一口氣接上三招相生的招式。', test: (s) => (s.vars.chainBest || 0) >= 3 },
  { id: 'places', name: '足跡', desc: '去過十個地方。', test: (s) => visited(s) >= 10 },
  { id: 'all_places', name: '踏遍東荒', desc: '東荒的每個地方都去過。', test: (s) => ALL_PLACES.every((id) => s.nodes[id]?.visited) },
  // 南嶺 (0.21)
  { id: 'nanling', name: '過嶺', desc: '翻過山隘，到了南嶺。', test: (s) => !!s.flags.nanling_crossed },
  { id: 'gu_mother', name: '除蠱', desc: '打倒萬蠱谷的蠱母。', test: (s) => s.vars.kills?.gu_mother > 0 },
  { id: 'nanling_all', name: '踏遍南嶺', desc: '南嶺的每個地方都去過（瀑布後面的也算）。', test: (s) => NANLING_PLACES.every((id) => s.nodes[id]?.visited) },
  // 西漠 (0.22)
  { id: 'ximo', name: '西出', desc: '出了西風口，到了西漠。', test: (s) => !!s.flags.ximo_crossed },
  { id: 'vulture', name: '駝道太平', desc: '了結禿鷲寨的事。', test: (s) => !!s.flags.vulture_done },
  { id: 'shatuo', name: '沙陀', desc: '讓沙陀寺的僧人安息。', test: (s) => !!s.flags.shatuo_rest },
  { id: 'jiao', name: '伏蛟', desc: '打倒流沙裡的沙蛟。', test: (s) => s.vars.kills?.sand_jiao > 0 },
  { id: 'steles', name: '讀碑', desc: '讀完沉沙古城的五塊石碑。', test: (s) => !!s.flags.steles_read },
  { id: 'jietian', name: '接天', desc: '打開星門，走進接天城的地宮。', test: (s) => !!s.flags.palace_seen },
  { id: 'ximo_all', name: '踏遍西漠', desc: '西漠的每個地方都去過（地宮和望河臺也算）。', test: (s) => XIMO_PLACES.every((id) => s.nodes[id]?.visited) },
  // 北原 (0.23)
  { id: 'beiyuan', name: '北上', desc: '翻過雁回嶺，到了北原。', test: (s) => !!s.flags.beiyuan_crossed },
  { id: 'mine', name: '寒鐵', desc: '除了寒鐵礦深巷裡的冰蠶母。', test: (s) => s.vars.kills?.silk_queen > 0 },
  { id: 'kun', name: '北冥有魚', desc: '看見北冥冰底下的那條魚。', test: (s) => !!s.flags.kun_seen },
  { id: 'qilin', name: '靈脈結', desc: '讓靈脈裂谷的靈脈結露出來（餵也好，打也好）。', test: (s) => !!s.flags.node_open },
  { id: 'qilin_fed', name: '麟趾', desc: '用三朵雪蓮，請冰麟讓開了靈脈結。', test: (s) => !!s.flags.qilin_fed },
  { id: 'bailang', name: '天狼', desc: '打倒冰原上的白狼王。', test: (s) => s.vars.kills?.bailang_king > 0 },
  { id: 'ape_king', name: '雪猿王', desc: '打倒雪山的雪猿王。', test: (s) => s.vars.kills?.ape_king > 0 },
  { id: 'tianmen', name: '天門', desc: '在不周山的天門底下，找到一頁天機殘頁。', test: (s) => (s.sys.frags || []).includes('frag_snow') },
  { id: 'beiyuan_all', name: '踏遍北原', desc: '北原的每個地方都去過（靈脈結、天鏡峰、不周山也算）。', test: (s) => BEIYUAN_PLACES.every((id) => s.nodes[id]?.visited) },
  { id: 'walk', name: '雲遊', desc: '走滿一百里路。', test: (s) => (s.world?.walked || 0) >= 100000 },
  { id: 'fly', name: '御風而行', desc: '第一次飛上天。', test: (s) => Object.keys(s.vars.flownBy || {}).length > 0 },
  { id: 'sword', name: '御劍', desc: '御劍飛行。', test: (s) => !!s.vars.flownBy?.sword },
  { id: 'tayun', name: '踏雲', desc: '在孤鶴峰悟得踏雲步。', test: (s) => (s.player.arts || []).includes('tayun') },
  { id: 'sect', name: '入門', desc: '成為青雲宗弟子。', test: (s) => !!s.flags.sect_member },
  { id: 'true_disciple', name: '真傳', desc: '成為青雲宗的真傳弟子。', test: (s) => !!s.flags.sect_member && rankOf(s) >= 3 },
  { id: 'champion', name: '魁首', desc: '奪得宗門大比魁首。', test: (s) => !!s.flags.tourney_champion },
  { id: 'realm', name: '闖秘境', desc: '闖到秘境最深處，打倒守護者。', test: (s) => Object.keys(s.vars.realmCleared || {}).length > 0 },
  { id: 'tide', name: '守鎮', desc: '在獸潮之夜守住青石鎮。', test: (s) => !!s.flags.tide_held },
  { id: 'omen', name: '異寶', desc: '搶到一件從天而降的異寶。', test: (s) => !!s.flags.omen_won },
  { id: 'rich', name: '小有積蓄', desc: '身上帶著一千靈石。', test: (s) => s.player.ls >= 1000 },
  { id: 'home', name: '洞天福地', desc: '有了自己的洞府。', test: (s) => !!s.flags.home_claimed },
  { id: 'brew', name: '丹成', desc: '親手煉成一爐丹。', test: (s) => (s.vars.brewed || 0) >= 1 },
  { id: 'draw', name: '符成', desc: '親手畫成一張符。', test: (s) => (s.vars.drawn || 0) >= 1 },
  { id: 'secl', name: '十年寒暑', desc: '閉關加起來滿十年。', test: (s) => (s.vars.seclDays || 0) >= 3600 },
  { id: 'friends', name: '廣結善緣', desc: '結識十個人。', test: (s) => Object.values(s.npcs || {}).filter((n) => n.met).length >= 10 },
  { id: 'luck', name: '看破', desc: '看得出誰是氣運之子（問道系統三級）。', test: (s) => s.sys.lv >= 3 },
  { id: 'fragment', name: '天機', desc: '找到第一頁天機殘頁。', test: (s) => (s.sys.frags || []).length > 0 },
  { id: 'xuanwei', name: '玄微', desc: '問道系統想起了自己的名字。', test: (s) => !!s.flags.sys_awakened },
  { id: 'chapter1', name: '東荒行盡', desc: '渡過大江，第一章「東荒」完。', test: (s) => !!s.flags.chapter1_done },
  // 1.0 中州
  { id: 'nobody', name: '查無此人', desc: '打贏天驕榜上的人；星官翻遍了冊子，找不到你。', test: (s) => !!s.flags.bang_beaten },
  { id: 'blank', name: '第一百零一名', desc: '天驕榜最下面，多了一個空白的位置。', test: (s) => !!s.flags.bang_blank },
  { id: 'stargazer', name: '看星的人', desc: '在舊觀星台的石縫裡，找到殘頁・星。', test: (s) => (s.sys.frags || []).includes('frag_star') },
  { id: 'yunmeng', name: '大澤之主', desc: '打倒雲夢大澤裡的蛟。', test: (s) => (s.vars.kills?.yunmeng_jiao || 0) > 0 },
  { id: 'letter', name: '豆花管夠', desc: '收到東荒捎來的信。', test: (s) => !!s.flags.wanger_letter1 },
  // 1.1
  { id: 'ontime', name: '一封準時的信', desc: '沈清歌的信，在九月十五以前送到了林塵手上。', test: (s) => !!(s.flags.shen_letter_given && s.flags.lin_warned) },
  { id: 'duel', name: '第一戰', desc: '天劍宗山門外的生死約戰，你在場。', test: (s) => !!(s.flags.duel_done && (s.flags.lin_saved_duel || s.flags.xie_exposed || s.flags.lin_murdered || s.flags.duel_seen)) },
  { id: 'vein', name: '靈脈之爭', desc: '龍脊嶺的靈脈，由你插手了結。', test: (s) => ['shangguan', 'xie', 'self', 'both'].includes(s.flags.lg_side) },
  { id: 'ancestor', name: '三百年', desc: '打退出關的謝家老祖。', test: (s) => !!s.flags.xie_ancestor_beaten },
  { id: 'duantian', name: '斷天', desc: '在天劍宗的劍池重鑄古劍，學會孤峰上的那一劍。', test: (s) => !!s.flags.duantian_forged },
  { id: 'benming', name: '本命', desc: '本命法寶養到第三重。', test: (s) => (s.player.bm?.lv || 0) >= 3 },
  // (1.2) 天衍城
  { id: 'capital', name: '天子腳下', desc: '到天衍城，看見玉指峰。', test: (s) => !!s.flags.ty_arrived },
  { id: 'copybook', name: '照舊的抄', desc: '在欽天監的抄本閣，讀到東荒那一頁。', test: (s) => !!s.flags.ty_book_seen },
  { id: 'nameless', name: '無名之物', desc: '打倒禁苑的白澤：牠叫得出天下每一種妖獸的名字，唯獨叫不出你的。', test: (s) => (s.vars.kills?.baize || 0) > 0 },
  { id: 'founder', name: '多寫了一行', desc: '走進大衍皇陵的地宮，讀到殘頁・星被裁掉的下半截。', test: (s) => !!s.flags.hl_seen },
  { id: 'inkless', name: '沾不上', desc: '在玉指峰頂碰一碰墨池裡的朱墨。', test: (s) => !!s.flags.yz_ink_touched },
  { id: 'roster', name: '名冊', desc: '血月名冊上，東荒還在的人，每一個都有了去處。', test: (s) => rosterFull(s) },
  { id: 'six', name: '墨跡未乾', desc: '問道系統升到六級。', test: (s) => (s.sys?.lv || 0) >= 6 },
  // (1.3) 血月
  { id: 'night_block', name: '擋下一筆', desc: '血月那一夜，站進紅圈，替東荒擋下一筆朱筆。', test: (s) => (s.vars.night?.blocked || 0) >= 1 },
  { id: 'night_cut', name: '一劍斷筆', desc: '用斷天，在半空斬斷一筆朱筆。', test: (s) => (s.vars.night?.cut || 0) >= 1 },
  { id: 'night_burp', name: '打了個飽嗝', desc: '血月那一夜，江底的老前輩吞了三筆以上。', test: (s) => (s.vars.night?.eaten || 0) >= 3 },
  { id: 'night_ink', name: '有名有姓', desc: '沾滿八點墨：命簿開始寫你的名字。', test: (s) => !!s.flags.night_ink_full },
  { id: 'night_summit', name: '中途擱筆', desc: '血月那一夜闖上玉指峰頂，讓那支筆停下來。', test: (s) => !!s.flags.night_summit },
  { id: 'night_all', name: '一個也不少', desc: '血月那一夜過去，名冊上的人都還活著。', test: (s) => nightAll(s) },
  { id: 'finger', name: '指', desc: '在玉指峰頂，了結天外那隻手的指頭。', test: (s) => !!s.flags.finger_done },
  // (2.0) 無盡海
  { id: 'sea_out', name: '出海', desc: '順著大江，到了海上。', test: (s) => !!s.flags.wuhai_crossed },
  { id: 'sea_swim', name: '落水', desc: '在海裡游過一回。', test: (s) => !!s.vars.swam },
  { id: 'sea_noname', name: '不問來歷', desc: '在望潮城見了城主潮娘。', test: (s) => !!s.flags.chaoniang_met },
  { id: 'sea_pearl', name: '鮫人的眼淚', desc: '得了阿漣的一顆鮫珠。', test: (s) => !!s.flags.alian_pearl },
  { id: 'sea_sleep', name: '睡得那麼沉', desc: '命簿寫了你一筆以後，在海上睡了一夜。', test: (s) => !!s.flags.sea_sleep },
  // (2.1) 命中注定
  { id: 'page_refuse', name: '不照著走', desc: '命簿寫給你的一行，日子到了，你沒有照著走。', test: (s) => (s.vars.page?.lines || []).some((l) => l.how === 'refuse') },
  { id: 'page_board', name: '上榜', desc: '天驕榜第一百零一名那一格，有了你的名字——墨跡還是濕的。', test: (s) => !!s.flags.page_ink3 },
  { id: 'rival', name: '宿敵', desc: '打贏命簿寫給你的宿敵兩回：他那一行，寫完了。', test: (s) => (s.vars.rival?.won || 0) >= RIVAL_WINS },
  { id: 'shentong', name: '神通', desc: '會兩般神通（瞬移、法相、踏浪）。', test: (s) => shenKnown(s).length >= 2 },
  { id: 'longxian', name: '龍涎', desc: '在龍王廟，接下神像嘴角的一滴龍涎。', test: (s) => !!s.flags.lw_longxian },
  { id: 'kui', name: '一足', desc: '颶風、雷雨天，在龍王廟的岬頭上，打倒從浪裡站起來的夔。', test: (s) => !!s.flags.kui_beaten },
  // (2.2) 擺渡人
  { id: 'guixu', name: '海往下流', desc: '到了無盡海的東邊，歸墟一帶。', test: (s) => GUIXU_IDS.some((id) => s.nodes?.[id]?.visited) },
  { id: 'chencheng', name: '沉城', desc: '走到沉在海底的那座城的最深處。', test: (s) => !!s.flags.cc_deep_seen || !!s.flags.cc_suliu },
  { id: 'name', name: '名字', desc: '把燈叟的名字還給他，或在海市打倒了海市之主。', test: (s) => !!s.flags.dengsou_name_done || !!s.flags.hs_lord_beaten },
  { id: 'sea_night', name: '海上血月', desc: '交給皇朝的那根手指，換來海上的一場血月。那一夜你在望潮城，熬了過來。', test: (s) => !!s.vars.seaNight?.done && s.vars.seaNight.place === 'wangchao' },
  { id: 'ferryman', name: '擺渡人', desc: '老船夫說出他是誰：「我是擺渡的。原本，擺的是天河。」', test: (s) => !!s.flags.ferry_told },
  { id: 'jiazi', name: '甲子七夕', desc: '七月初七，在江邊看著大江倒著流。六十年一回，頭一回在天元三千零六十年。', test: (s) => !!s.vars.jiazi?.seen || Object.keys(s.vars.jiazi?.later || {}).length > 0 },
  { id: 'atu', name: '替我看著他', desc: '阿土出海來找你：王二的孫子，問你修仙是為了什麼。', test: (s) => !!s.flags.atu_met },
  { id: 'zhao_end', name: '無人收屍', desc: '那一夜在青石鎮的街角，命簿上趙虎那一行，沒有照寫。', test: (s) => ['saved', 'buried'].includes(s.vars?.zhao_end) },
  { id: 'yz_held', name: '初一', desc: '玉指峰那一夜，天上伸下來一隻手的影子。你和葉孤寒守到了天亮。', test: (s) => s.vars?.finger?.held === 'together' },
  // (2.3) 歸墟 (content/events/xu.js): the last trip down, 墨色的你, how your page ended, all of it remembered, the finger
  { id: 'xu_last', name: '最後一趟', desc: '老船夫撐著船，帶你下了歸墟。', test: (s) => s.vars?.xu?.down != null },
  { id: 'ink_self', name: '墨色的你', desc: '在墟底，打倒你那一頁的墨凝成的另一個你。', test: (s) => s.vars?.xu?.beat != null },
  { id: 'page_wash', name: '洗掉', desc: '走進天河最後的水，把你那一頁的墨洗掉。', test: (s) => s.vars?.page?.end?.how === 'wash' },
  { id: 'page_keep', name: '留著', desc: '伸出手，把你那一頁留下來。', test: (s) => s.vars?.page?.end?.how === 'keep' },
  { id: 'page_write', name: '自己寫', desc: '用那根手指蘸墨，在命簿上寫一行自己的字。', test: (s) => s.vars?.page?.end?.how === 'write' },
  { id: 'xu_whole', name: '你恨我嗎', desc: '九頁天機殘頁齊了，玄微想起了全部。', test: (s) => s.sys?.whole != null },
  { id: 'finger_xu', name: '扔進歸墟', desc: '把那根手指，扔進水流盡的地方。', test: (s) => !!s.flags.finger_thrown },
  // (3.0) 天傾 (content/events/tianqing.js, houmen.js, luoxing.js): the gate knocked at, the land under the leaning sky, its people, what lives there
  { id: 'gate_knock', name: '又來一個', desc: '在不周山頂敲了天門，門裡有人應了。', test: (s) => knocks(s) > 0 },
  { id: 'tianqing', name: '天傾', desc: '繞到不周山的西邊。那裡的天，是斜的。', test: (s) => tqDay(s) != null },
  { id: 'houmen', name: '候門', desc: '在候門坡坐下來，跟等門開的人喝了一碗茶。', test: (s) => !!s.flags.hm_met },
  { id: 'eye', name: '其視乃明', desc: '在燭陰谷，走到了那隻眼睛的底下。', test: (s) => !!s.flags.zy_eye_met },
  { id: 'sanjian', name: '三劍', desc: '接住不鞘的三劍。', test: (s) => !!tqOf(s)?.swords?.won },
  { id: 'banmu', name: '半目', desc: '跟衍九下棋，贏了他半目。', test: (s) => !!s.flags.yj_won },
  { id: 'du_mu', name: '不是影子', desc: '打倒蠹穴最大那個洞底下的天蠹母。', test: (s) => (s.vars.kills?.du_mu || 0) > 0 },
  { id: 'lei_shou', name: '今天沒有打雷', desc: '打倒雷澤裡長著人臉的雷獸。', test: (s) => (s.vars.kills?.lei_shou || 0) > 0 },
  { id: 'star_up', name: '還沒有落完', desc: '在落星原，把一顆還溫著的星，放回了高處。', test: (s) => !!s.flags.ls_warm_up },
  { id: 'sky', name: '是紙', desc: '走到天腳，伸手摸到了天。', test: (s) => skyTouched(s) != null },
  { id: 'gate_hand', name: '門的兩面', desc: '門裡的人說，他的手就放在門的那一面。你把手放了上去。', test: (s) => !!s.flags.gate_hand },
  { id: 'tianqing_all', name: '踏遍天傾', desc: '天傾的每個地方都去過（柱心也算）。', test: (s) => TIANQING_PLACES.every((id) => s.nodes[id]?.visited) },
  // (3.1) 重抄 (docs/3.1重抄做法.md): those who go; the same page again; the thunder; an ordinary life; a way of your own
  { id: 'send_off', name: '送行', desc: '有人老了，要走了。最後那一晚，你在。', test: (s) => Object.values(s.vars.lives?.gone || {}).some((x) => x.how === 'with') },
  { id: 'these_years', name: '這些年', desc: '閉關出來，外面的人換了。有人一件一件，說給你聽。', test: (s) => !!s.seen?.lv_years },
  { id: 'again', name: '看過這一段', desc: '青石鎮的退婚，隔了一百年，又看了一回。一個字也沒有變。', test: (s) => ofPlays(s, (P) => P.seen) },
  { id: 'steps_up', name: '走上台階', desc: '退婚演到一半，你從人群裡走了上去。', test: (s) => ofPlays(s, (P) => P.how === 'up') },
  { id: 'ring_word', name: '傳戒', desc: '林塵來問你：那枚黑戒指，傳，還是不傳。', test: (s) => !!s.seen?.cp_ring && !!s.vars.copy?.ring },
  { id: 'hu_thunder', name: '守劫', desc: '九月初九，九道雷。你站在胡三娘旁邊，沒有走開。', test: (s) => s.vars.hujie?.end === 'won' && s.vars.hujie.how === 'you' },
  { id: 'fan_year', name: '一年凡人', desc: '住在別人的店裡，做滿一年的活。', test: (s) => seasonsIn(s) >= YEAR_SEASONS },
  { id: 'fan_ten', name: '十年凡人', desc: '前前後後，做了十年的凡人。', test: (s) => seasonsIn(s) >= FULL },
  { id: 'dao_way', name: '成道', desc: '從前看過的東西，再看一次。看過三回，有一樣是你的了。', test: (s) => !!daoOf(s) },
  { id: 'dayan_last', name: '退朝', desc: '大衍走到了頭。你看見了。', test: (s) => !!s.vars.dayan && DAYAN_SEEN.some((id) => s.seen?.[id]) },
  // (3.2) 化神 (docs/3.2化神做法.md)
  { id: 'lotus_heart', name: '留一個蓮蓬', desc: '雲夢大澤的玄蓮開了。花瓣歸你，蓮蓬歸牠。', test: (s) => (s.vars.hsd?.shared || 0) > 0 },
  { id: 'maiwang', name: '神仙三回', desc: '在蠹穴的光裡，撿起一個沒有頭也沒有尾的圈。', test: (s) => s.vars.hsd?.mai != null },
  { id: 'two_pills', name: '第三顆是水', desc: '化神丹，吃滿了兩顆。', test: (s) => hsdEaten(s) >= 2 },
  { id: 'egg', name: '雙黃蛋', desc: '一個不認識的人，跟你說了一句話。走出幾步，他又說了一遍。', test: (s) => !!s.vars.copy?.said },
  { id: 'reborn', name: '再世', desc: '輪迴轉世，又活了一次。', test: (s) => (s.meta?.life || 1) >= 2 },
];

/** Earned anything new? Returns those (and keeps them, with the day). */
export function checkFeats(s) {
  if (!s?.player) return [];
  // (a save from before 成就 catches up quietly: no flurry of them at once)
  const first = !s.vars.feats;
  s.vars.feats ||= {};
  const out = [];
  for (const f of FEATS) {
    if (s.vars.feats[f.id] !== undefined) continue;
    let ok = false;
    try {
      ok = !!f.test(s);
    } catch {
      ok = false;
    }
    if (ok) {
      s.vars.feats[f.id] = s.day;
      out.push(f);
    }
  }
  return first ? [] : out;
}
