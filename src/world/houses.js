// (3.1) The houses of 青石鎮 and the land round it, through the years (docs/3.1重抄做法.md 二「一百年後的舊地圖」): whose name is
// over the two big gates, who ladles out the bean curd, who sits on the 陳 family's stone, who lies outside the town. All of
// it is told by the day alone (and by what became of 王二), so there is nothing to keep in a save.
import { START_YEAR, cnCount, cnNum, dayAt } from '../core/calendar.js';

const day = (year, month = 1) => dayAt(year - START_YEAR, month);
const YEAR = dayAt(1) - dayAt(0);

/** The spring the 林 and the 沈 moved away, both in one month; and every hundred years after. */
export const MOVING_DAY = day(3090, 3);
/** How often the two gates have changed hands by now. */
export const turned = (s) => (s.day < MOVING_DAY ? 0 : 1 + Math.floor((s.day - MOVING_DAY) / (100 * YEAR)));
/** 林家大門: 林; from 3090 陸; from 3190 林 again… */
export const linGate = (s) => (turned(s) % 2 ? '陸' : '林');
/** 沈家大門: 沈; 顧; 沈 again… */
export const shenGate = (s) => (turned(s) % 2 ? '顧' : '沈');

/** Years since the names over the gates were last painted. */
const freshPaint = (s) => turned(s) > 0 && (s.day - MOVING_DAY) % (100 * YEAR) < 10 * YEAR;
export function linGateWords(s) {
  const n = turned(s);
  const more = !n ? '' : freshPaint(s) ? '\n\n門楣上的字是新描的，漆還沒有乾透。獅子沒有換。' : n === 1 ? '\n\n門楣上的字換過了，獅子沒有換。' : `\n\n門楣上的字換過${cnCount(n)}回了，獅子一回也沒有換。`;
  return `${linGate(s)}家的朱漆大門緊閉著，門前的石獅子缺了一隻耳朵。${more}`;
}
export function shenGateWords(s) {
  if (!turned(s) && s.flags?.shen_fall) return '沈家的門楣還是比林家高出一截。門口沒有家丁了。';
  return `${shenGate(s)}家的門楣比${linGate(s)}家高出一截，門口兩個家丁斜眼看人。`;
}

/** Is the gold off the stone at the mouth of the town by now? (gone over again when the house it points at is 林家's once more) */
export const goldGone = (s) => turned(s) % 2 === 1 && s.day >= day(3130);
/** That stone, from 3100: gilt, then not so gilt; and the gate it points at has been another's, and is again 林. */
export function stoneWords(s) {
  const at = '底下一行小字：「林氏祖宅由此往北三十步。」';
  if (turned(s) % 2 === 0) return `石碑上的金粉是重新描過的，四個字：「林塵故里」。\n\n${at}旁邊那句炭筆寫的，叫人刮掉了。`;
  const gold = !goldGone(s) ? '一塊新立的石碑，字是描金的，四個字：「林塵故里」。' : '石碑上的金粉掉得差不多了，還認得出四個字：「林塵故里」。';
  return `${gold}\n\n${at}\n\n再底下，有人拿炭補了一句：「那是我們家的門。再有人來敲，放狗。${linGate(s)}。」`;
}

/**
 * The house whose boy is 「可惜了」 just now, or null: 林家's in the first year, till he goes to the sect; then for the two
 * and a half years before each breaking off (3112, 3212 …: world/beats4.js).
 */
export function pitied(s) {
  if (s.day < day(3014)) return (s.npcs?.lin_chen?.realm ?? 0) < 1 ? '林' : null;
  const k = Math.round((s.day - day(3012, 2)) / (100 * YEAR));
  const next = day(3012 + 100 * k, 2);
  return k >= 1 && s.day >= next - 2.5 * YEAR && s.day < next + 30 ? linGate(s) : null;
}

// ── the bean curd ──

/** Is there a 王 family (content/lives.js wangFamily: 王二 married, and the night did not take him; or 阿土 was there to be met). */
const wangs = (s) => !!(s.flags?.promise_atu || s.flags?.atu_met || (s.flags?.wanger_married && !s.flags?.night_dead_wang_er));

/** From which year who has the ladle: the 王's, or 老李頭's own. Neither family ever could think of new names. */
const LADLE = {
  王: [['王小石', '男'], ['王小滿', '女'], ['王石頭', '男']],
  李: [['李大勺', '男'], ['李小滿', '女'], ['李二勺', '男']],
};
const SHIFTS = [3031, 3078, 3105];
const OF_THEM = {
  王小石: '「我爹愛吃這個。他賒了一百二十七碗，我都記著呢。」',
  王小滿: '「我爺爺說，豆花不能漲價。我問為什麼，他說他也不知道。」',
  王石頭: '「糖漲了，豆子漲了，我也想漲成五文。話到嘴邊，出來的還是三文。你說怪不怪？」',
  李大勺: '「我爺爺賣三文，我也賣三文。勺子都是他那一把。」',
  李小滿: '「有人說該漲價了。我張了嘴，說出來的還是三文。」',
  李二勺: '「這把勺子，我太爺爺的。磨薄了，一勺比從前多半口，賺的全賠在勺子上了。」',
};

/** Who keeps the 豆花攤 now: { name, gender, look, chat, nth (how many had the ladle before) }. */
export function stallKeeper(s) {
  const price = '「三文錢一碗，加糖不加錢。客官，來一碗？」';
  if (s.day < day(SHIFTS[0])) return { nth: -1, name: '老李頭', gender: '男', look: 'vendor', chat: [price, '「我這豆花，賣了三十年了。林家少爺小時候，一口氣能吃五碗。」'] };
  // (thirty years each, after the third: the first name over again)
  const n = s.day < day(SHIFTS[2]) ? SHIFTS.findLastIndex((y) => s.day >= day(y)) : 2 + Math.floor((s.day - day(SHIFTS[2])) / (30 * YEAR));
  const [name, gender] = LADLE[wangs(s) ? '王' : '李'][n % 3];
  return { nth: n, name, gender, look: gender === '女' ? 'villager_f' : 'vendor', chat: [price, OF_THEM[name]] };
}

// ── 王二's yard ──

/** Whose yard it is: [the name over it, what is to be seen]. */
export function wangYard(s) {
  const hens = (who) => `${who}的院門開著，幾隻雞在院子裡踱步。`;
  const he = s.npcs?.wang_er;
  if (he?.alive !== false) return ['王二家', hens('王二家')];
  if (wangs(s)) return ['王家', hens('王家')];
  return s.day < day(3085) ? ['沒有人的院子', '院門關著，門環上結了蛛網。院子裡的草，長得比牆還高。'] : ['吳家', hens('吳家')];
}

// ── the stone before the 陳 family's door ──

/** Who sits on it: 小石 as a child (till 3019), a man, an old man (from 3065); after him ('after', from 3081) whoever is left. */
export const chenOf = (s) => (s.day < day(3020) ? 'child' : s.day < day(3065) ? 'man' : s.day < day(3081) ? 'old' : 'after');
/** Has he been north, and brought his father home? The year after the letter, once he is grown; brought to an old man, it came too late for that. */
export function chenFetched(s) {
  if (!s.flags?.chen_letter) return false;
  const given = s.vars?.chen_day ?? 0;
  return given < day(3065) && s.day >= Math.max(day(3022), given + YEAR);
}

export function chenYard(s) {
  const who = chenOf(s);
  if (!s.flags?.chen_letter) {
    return {
      child: '一間孤零零的農舍，柴門半掩。門口的石墩上，坐著一個十來歲的孩子，望著北邊。',
      man: '一間孤零零的農舍，柴門半掩。門口的石墩上坐著一個人，手上的活停著，望著北邊。',
      old: '一間孤零零的農舍，柴門半掩。門口的石墩上坐著一個老頭，兩手托著下巴，望著北邊。',
      after: '一間孤零零的農舍，柴門半掩。門口的石墩磨得發亮，上頭坐著一個年輕人，望著北邊。',
    }[who];
  }
  const home = chenFetched(s);
  return {
    child: '陳家的柴門開著。院子裡曬著衣裳，小石在餵雞，看見你，朝你揮了揮手。',
    man: home ? '陳家的柴門開著。院角有一座墳，墳頭壓著幾塊黑石頭，是從雪嶺口背回來的。小石在墳邊劈柴，看見你，朝你揮了揮手。' : '陳家的柴門開著。小石在院子裡劈柴，看見你，放下斧頭，朝你揮了揮手。',
    old: home ? '陳家的柴門開著。小石坐在院角那座墳邊曬太陽，鬍子白了。石墩空著，上頭曬著蘿蔔乾。' : '陳家的柴門開著。一個老頭坐在門檻上曬太陽，懷裡露出半封信。石墩空著，上頭曬著蘿蔔乾。',
    after: home ? '陳家的柴門開著，幾個孩子在院子裡追一隻雞。院角兩座墳，挨在一起。石墩空著，上頭曬著蘿蔔乾。' : '陳家的柴門開著，幾個孩子在院子裡追一隻雞。石墩空著，上頭曬著蘿蔔乾。',
  }[who];
}

// ── outside the town ──

/** The old burial ground, from 3060 on: those of the town whom anyone who grew up there would know. */
export function burialGround(s) {
  const gone = (id) => s.npcs?.[id] && !s.npcs[id].alive;
  const out = [];
  out.push('「老李頭」。碑前擱著一隻空碗，碗底有一層糖。');
  out.push('兩塊碑並排立著，一塊刻「觀棋不語」，一塊刻「悔棋不算」。');
  out.push('「更夫周」。碑頂上扣著一面破鑼，風大的時候自己會響。');
  if (gone('wang_er')) out.push(s.npcs.wang_er.nightTorn ? '有一塊碑是空的，擦得很乾淨。你在它前面站住了，想不起來為什麼。' : '「王二」。旁邊有人拿炭補了四個字：豆花管夠。');
  if (gone('zhao_hu')) {
    if (s.npcs.zhao_hu.nightTorn) out.push('又有一塊碑是空的。');
    else out.push(s.flags?.zhao_changed ? '「趙虎」。底下一行小字：推磨三十年，不欠了。' : '一個小土包，沒有碑。上頭放著一隻碗，碗裡是新的。');
  }
  const more = s.day >= day(3150) ? '木牌換過兩輪了，字還是那幾個字。' : '';
  return `鎮東的坡上，高高低低一片墳。東荒的土薄，碑都不高。\n\n${out.join('\n')}\n\n${more}你認得的，一共${cnNum(out.length + (out.some((x) => x.startsWith('兩塊')) ? 1 : 0))}塊。`;
}
