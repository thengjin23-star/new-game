// 史冊 (0.25): what the steles, the ruins and the people who were there say happened, gathered as you
// read them — set down in the order the world remembers it, the oldest first. Where the accounts do not
// agree (who broke the 天河?), both stand: the book does not decide.
// Each entry: the era, a title, where it was read, what it says (in short: or, as you know more, what it says to
// you), and whether you have it.

import { ferryTold, jiaziList, jiaziMore } from '../world/ferryman.js';
import { ago, cnCount, DAYS_PER_YEAR, fmtDate, START_YEAR } from '../core/calendar.js';
import { tqOf, yearWords, skyTouched } from '../world/tianqing.js';
import { dayLasted, dayanOf, endWay, soughtFor } from '../world/dayan.js';
import { castOf } from '../world/copies.js';
import { yanAtBoard, yanWaits } from '../world/yanjiu.js';

const frag = (s, id) => !!s.sys?.frags?.includes(id);
const heard = (s, piece) => (s.rumors || []).some((r) => r.text.includes(piece));

/** (3.1) The plays before the gate that you saw or heard of: [[which time, how it went]], the earliest first. */
const againIn = (s) => Object.entries(s.vars?.copy?.plays || {}).filter(([, P]) => P.seen || P.way != null).map(([k, P]) => [Number(k), P]).sort((a, b) => a[0] - b[0]);

export const ERAS = ['上古', '天河斷絕', '三千年來', '近世', '不知年代'];

/** (3.1) 大衍's end, by how it went (world/dayan.js); told so far as it has got. */
const DAYAN = {
  mute: (s) => `大衍的皇帝，每天早上照著命簿的抄本說話，照了三千年。${fmtDate(dayanOf(s).day)}，抄本翻到最後一頁，底下沒有了。最後一個皇帝在太極殿上坐了兩炷香，一句話也沒有說，把冠冕放在椅子上，自己走了出去。午門從那天起，沒有關過。`,
  lost: (s) => `大衍丟了一根手指，貼了${cnCount(soughtFor(s))}年的告示，尋那個拿走它的人。貼到後來，沒有人記得在尋誰。${fmtDate(dayanOf(s).day)}，朝上有人問起，滿朝文武沒有一個答得上來。皇帝說：散了吧。大家就散了。三千年的大衍，是這樣沒有的。`,
  same: (s) => `${fmtDate(dayanOf(s).day)}，大衍的皇帝在命簿上，給自己那一行添了兩個字：萬歲。從第二天起，皇城裡的人每天過同一天，說同樣的話。城裡的人聽得見他們上朝：鐘聲，腳步聲，一聲「皇上駕到」，一天也不差。`,
  free: (s) => {
    const n = Math.floor(dayLasted(s) / DAYS_PER_YEAR);
    return `${fmtDate(dayanOf(s).day)}，大衍的皇帝在命簿上，給自己那一行添了兩個字：萬歲。皇城裡的人，把那一天過了${n >= 1 ? `${cnCount(n)}年` : '好幾百遍'}。後來，有人把那一頁放進大江裡洗了。${fmtDate(dayanOf(s).free + 1)}，皇城裡的人醒過來，是他們的三月初二。過了一個月，他們各自回家；最後那一個皇帝，看海去了。`;
  },
};

export const ANNALS = [
  // ── 上古 ──
  {
    id: 'jietian', era: '上古', title: '接天城', where: '西漠・沉沙古城，南門的城碑',
    got: (s) => !!s.flags.read_stele_city,
    text: '西海之濱，有一座城叫接天城。那是天河的渡口，星官住在那裡，萬里之外的人都來朝拜。',
  },
  {
    id: 'ferry', era: '上古', title: '天河之渡', where: '西漠・沉沙古城，舊碼頭的渡碑',
    got: (s) => !!s.flags.read_stele_ferry,
    text: '天河每六十年垂到西海上一次。那一夜，有道者乘舟，從海上溯河而上，登天而去。建城以來，渡過去的有三千七百二十一人。',
  },
  // (2.2) what the ferryman told you (content/events/ferryman.js ferry_tells)
  {
    id: 'ferryman', era: '上古', title: '擺渡的', where: '大江，老船夫',
    got: (s) => !!s.flags.ferry_told,
    text: '天河的渡口有一個擺渡的。天河一甲子垂下來一回，有道的人坐他的船，從海上溯河而上，登天而去；渡碑上的三千七百二十一人，一個一個，都是他渡過去的。他只渡有道的人——築基以下，不載。他原本的樣子，是一頭鰲。',
  },
  {
    id: 'stargazers', era: '上古', title: '星官', where: '西漠・沉沙古城，觀星台的星官碑',
    got: (s) => !!s.flags.read_stele_star,
    text: '接天城世世代代都有星官觀天。碑上的名字一長串，大半已經認不出了；最後一個叫玄微，十九歲。',
  },
  // (3.0) 天傾 (content/events/tianqing.js, houmen.js)
  {
    id: 'climbers', era: '上古', title: '走上去的人', where: '天傾・柱心的石階',
    got: (s) => !!s.flags.zx_names_seen,
    text: '天柱是空的，裡面鑿著石階。從前上天是用走的：走上一級，刻一個名字，一直刻了四千九百一十二個。第四千九百一十三個，只刻了一半。後面的石階，沒有人踩過。',
  },
  // ── 天河斷絕 ──
  {
    id: 'break', era: '天河斷絕', title: '斷河', where: '西漠・沉沙古城，觀星台的斷河碑',
    got: (s) => !!s.flags.read_stele_break,
    text: '某年七月初七，夜半，天河從中間斷了，星星像雨一樣落下來。西海一夜乾涸，舟擱在沙上，再沒有人渡過去。碑上還有一句：「或曰：非天自斷，有物斷之。」',
  },
  {
    id: 'riverpiece', era: '天河斷絕', title: '斷下來的那一截', where: '大江，老船夫',
    got: (s) => !!s.flags.ferry_told,
    text: '天河斷的那一夜也是七月初七。擺渡的在船頭站了一夜，天亮時說：渡不過去了。斷下來的那一截掉進人間，成了大江；他跟著掉下來，在江上擺渡了三千年。所以大江飛不過去——天河是用渡的；江水也吞得掉朱筆——天河的水，洗得掉墨。',
  },
  {
    id: 'guixu', era: '天河斷絕', title: '歸墟', where: '大江，老船夫',
    got: (s) => !!s.flags.ferry_told,
    text: '大江往東流，流進無盡海。海的盡頭叫歸墟，水在那裡往下流，流進一片黑裡。天河的水，在那裡一點一點流盡。玄微最後一程，坐擺渡的船，一直坐到了那裡。',
  },
  {
    id: 'hand', era: '天河斷絕', title: '天外之手', where: '天機殘頁・沙',
    got: (s) => frag(s, 'frag_sand'),
    text: '那一夜，末代星官玄微就站在觀星台上。他說他看見了：天外伸進來一隻手，把天河掐斷了。',
  },
  // (2.2) 錢半仙's last book (content/events/years3.js yr_banxian_book): the half he never told
  {
    id: 'banxian_book', era: '天河斷絕', title: '船頭的人', where: '落霞坊市・錢半仙的最後一本書',
    got: (s) => !!s.flags.banxian_book,
    text: (s) => `那一道劍光底下，天河斷了。斷口那裡，一條船跟著那一截天河一起掉了下來；船頭站著一個人，手裡拿著一根竿子，竿子還插在已經不在了的水裡。他沒有喊，也沒有跳。——${ago(s, 50)}年前，一個煉氣九層的散修在古戰場最深處看了一眼，一身修為就散了。說了五十年書，這一半，他一次也沒有說過。`,
  },
  {
    id: 'swordlight', era: '天河斷絕', title: '劍光', where: '東荒・古戰場遺跡，斷劍上的殘魂',
    got: (s) => !!s.flags.ghost_memory,
    text: '古戰場的殘魂還記得那一場大戰：火、血、崩塌的天空，一道把天河劈成兩半的劍光——劍光之後，天上裂開了一道縫。',
  },
  {
    id: 'swordtomb', era: '天河斷絕', title: '劍冢', where: '東荒・古戰場遺跡，劍冢碑',
    got: (s) => !!s.flags.sword_stele_read,
    text: '世人說，劍仙一劍斷了天河。立碑的弟子說不是：那一夜天外有手探入天河，他的師父登上東北的孤峰，仰天一劍，斬下它一指——指斷了，河也斷了，那座峰也裂成了兩半。師父的劍折了，人不知所終。弟子把斷劍插在黑石裡，立碑等後來的人。',
  },
  {
    id: 'cleft', era: '天河斷絕', title: '孤峰上的一劍', where: '東荒・斷劍峰的劍痕',
    got: (s) => !!s.flags.sword_scar_read,
    text: '劍痕裡看見的：一個白衣人站在峰頂，背著一把很長的劍。天上壓著黑雲，雲裡有什麼東西在看著他——像一本攤開的書。他斬了下去，雲散了一角，劍斷了，人也不見了。',
  },
  {
    id: 'farewell', era: '天河斷絕', title: '我去問天', where: '西漠・沉沙古城，星門旁的辭城碑',
    got: (s) => !!s.flags.read_stele_farewell,
    text: '接天城的人散盡了。玄微一個人守著空城三年，把那一夜的星圖刻在地宮的穹頂上，在碑上留下「我去問天」，往東走了。',
  },
  // (2.2) 無盡海・歸墟一帶 (content/events/guixu_places.js cc_notes)
  {
    id: 'chencheng', era: '天河斷絕', title: '沉城', where: '無盡海・歸墟一帶，沉城的城主手記',
    got: (s) => !!s.flags.cc_notes_read,
    text: '天河斷的那一夜，擺渡的人在船頭站了一夜，天亮時說：渡不過去了。有一群人不信。他們說地上的江是從天上的河流下來的，就沿著江往東走，江盡了是海，又往東走了三百年，走到海往下流的地方，蓋了一座城，城門上只刻一個「溯」字：水往下，他們往上。後來城沉進了海底。城主手記的最後一行是：「城在沉。我們在往上走。」',
  },
  {
    id: 'gate', era: '天河斷絕', title: '天門', where: '天機殘頁・雪（北原・不周山）',
    got: (s) => frag(s, 'frag_snow'),
    text: '北原不周山，天柱斷了，斷口上立著一道門。玄微在門前跪了七天七夜。門裡的人說：「天河不是我斷的，也不是我接得上的。」問他是誰，他說：「我是看門的。」',
  },
  {
    id: 'tilt', era: '天河斷絕', title: '天傾', where: '天傾・大荒隅，量天的石頭',
    got: (s) => !!s.flags.dh_marks_seen,
    // (why it leans is not said; and the line you cut there yourself is in it)
    text: (s) => {
      const mine = tqOf(s)?.marks || [];
      return `天柱斷了，倒向西北，天就跟著它塌了下來。大荒隅的石頭上，有人每隔六百年量一回天腳：五十里，四十一里，三十一里，二十里，九里。一行一個筆跡，量到天元三千年。${
        mine.length ? `底下還有一行，是${yearWords(mine[mine.length - 1])}刻的，字跡是你的。` : ''
      }它還在往下。`;
    },
  },
  // ── 三千年來 ──
  {
    id: 'legend', era: '三千年來', title: '說書人的傳說', where: '東荒・落霞坊市的茶樓',
    got: (s) => heard(s, '一劍斷了天河'),
    text: '茶樓裡的說書人說：三千年前，有位劍仙在古戰場一劍斷天河；此後三千年，再沒有一個人飛升。有人說，上界的門，就是被那一劍斬斷的。',
  },
  {
    id: 'crack', era: '三千年來', title: '天上的縫', where: '東荒・狐仙廟，胡三娘',
    got: (s) => !!s.flags.hu_story_crack,
    text: '胡三娘見過一個人飛升。雷劫劈下來的時候，天上裂開了一道縫——縫後面，什麼都沒有。',
  },
  {
    id: 'register', era: '三千年來', title: '命簿有漏', where: '東荒・青石山的斷碑',
    got: (s) => !!s.flags.stele_read,
    text: '青石山半山腰的斷碑，只認得出幾句：「天道有缺，命簿有漏……命外之人，可問天道。」不知是誰，在什麼時候刻的。',
  },
  // ── 近世 ──
  {
    id: 'hunter', era: '近世', title: '獵戶與白狐', where: '東荒・狐仙廟，胡三娘',
    got: (s) => !!s.flags.hu_story_hunter,
    text: (s) => `${ago(s, 300)}年前，青石鎮還沒有鎮子，只有一個獵戶。他放了一隻白狐一條生路。後來他死了，他的兒子、孫子也死了，那隻白狐一直守著。`,
  },
  {
    id: 'tianjian', era: '三千年來', title: '天劍宗的第一招', where: '東荒・斷劍峰，葉孤寒',
    got: (s) => !!s.flags.ye_lineage,
    text: '中州天劍宗的第一招，是祖師照著斷劍峰的劍痕練出來的。練了三千年，沒有人練到過那一劍的一成。',
  },
  // 1.1 中州
  {
    id: 'yuzhi', era: '天河斷絕', title: '指落中州', where: '中州・天劍宗祖師堂，闕老',
    got: (s) => !!s.flags.tj_ancestors_seen,
    text: '劍仙斬下的那一指，落在中州的腹地；落地的地方長出一座山，白得像玉——玉指峰。大衍的開國皇帝，把都城建在了它的山腳下。',
  },
  {
    id: 'tianjian_founding', era: '三千年來', title: '天劍開宗', where: '中州・天劍宗祖師堂，闕老',
    got: (s) => !!s.flags.tj_ancestors_seen,
    text: '劍仙的弟子收了師父的斷劍，在古戰場立了碑，追著那根手指過了大江，在中州開了天劍宗，留下一句：「指在一日，劍不入鞘。」三千年後，宗裡的人把它當成講劍指手訣的門規。',
  },
  // (1.2) 天衍城
  {
    id: 'founder', era: '三千年來', title: '大衍開國', where: '中州・大衍皇陵的梓宮',
    got: (s) => !!s.flags.hl_seen,
    text: '玄微的七個學生裡，最小的那一個叫衍。他半夜上了那座白色的山，拿筆蘸了山裡滲出來的墨，在天上那本書裡給自己寫了一行字；第二天，他當了皇帝。他把朝代叫作大衍：天定四十九，他要當逃掉的那一個。',
  },
  {
    id: 'era_name', era: '三千年來', title: '年號', where: '天傾・候門坡，衍九',
    got: (s) => !!s.flags.yj_era,
    text: '大衍的太祖登基那一年，天河已經斷了五十多年了。「天元元年」是他後來倒著改回去的：天底下的日子，要從天河斷了以後算起。鶴歸渡口那塊碑寫著「天元元年，大衍立渡於此」，那時候還沒有大衍；碑是補的，史書也是補的。他在自己那一頁上添過一行字，怕前頭空著五十年，有人會問：那五十年，是誰在寫？',
  },
  {
    id: 'qintian_origin', era: '三千年來', title: '欽天監', where: '中州・欽天監的抄本閣',
    got: (s) => !!s.flags.ty_book_seen,
    text: '欽天監讀得到命簿，天驕榜就是從命簿的抄本上抄出去的：命簿上字寫得最多的那一百個人。三千年來，欽天監撕過九頁，每一頁撕下去以前，都有人說不行。',
  },
  {
    id: 'yuzhi_ink', era: '近世', title: '封山', where: '中州・玉指峰',
    got: (s) => !!s.flags.yz_ink_known,
    text: '天元三千零一十七年起，小血月一年比一年多；玉指峰每逢欽天監試筆，就從石縫裡滲出紅墨。欽天監把墨存在峰頂觀星台的池子裡，封了山。等池子滿了，就是撕下東荒那一頁的日子。',
  },
  {
    id: 'copying', era: '不知年代', title: '照舊的抄', where: '中州・欽天監的抄本閣',
    got: (s) => !!s.flags.ty_book_seen,
    text: '三千年前的抄本和今年的抄本並排攤開：退婚，三年之約，宗門大比，秘境奪寶——名字換了，地方換了，一行一行的順序，一模一樣。斷了一根指頭的手，寫不出新的字，只能照著舊的抄。',
  },
  {
    id: 'ge_siblings', era: '近世', title: '葛家兄妹', where: '中州・百草谷，葛雲蘅',
    got: (s) => !!s.flags.ge_book_known,
    text: (s) => `${ago(s, 50)}年前，百草谷的葛雲山去了東荒，要煉一種平常人也煉得起、吃了不會死的築基丹。${ago(s, 30)}年前，他替徒弟孫長春煉丹，丹爐炸了。他的妹妹葛雲蘅，在百草谷等了他五十年。`,
  },
  // 1.0 中州
  {
    id: 'stargazer', era: '三千年來', title: '看星的人', where: '天機殘頁・星（中州・舊觀星台）',
    got: (s) => !!s.sys?.frags?.includes('frag_star'),
    text: '玄微從天門回來，到了中州，在大江邊的荒山上壘了一座石台，夜夜看星。看了四十年，他看懂了：天上攤著一本書，每一顆星都是一個人的名字。他把看星的法子教給七個年輕人；他們給那座石台起了一個名字：欽天監。後來他們問他：能不能改？',
  },
  {
    id: 'jianzheng', era: '三千年來', title: '被鑿掉的名字', where: '中州・舊觀星台下的斷碑',
    got: (s) => !!s.flags.gx_stele_read,
    text: '監正率弟子七人，壘石為台，夜觀天象。台成之夜，天降星雨，七日不絕。監正說：「天有書，星其字也。」碑上監正的名字，被人用鑿子鑿掉了。',
  },
  {
    id: 'motto', era: '三千年來', title: '指在一日，劍不入鞘', where: '中州・天劍宗山門的門規碑',
    got: (s) => !!s.flags.tj_motto_read,
    text: '天劍宗九條門規的最後一條，字比前八條都大：「指在一日，劍不入鞘。」碑下的小字註著：指，劍指也。',
  },
  // (1.3) what 衛長庚 said on the top of the peak, and what 玄微 remembered of the first stroke
  {
    id: 'cut_hand', era: '天河斷絕', title: '斬手', where: '中州・玉指峰頂，衛長庚',
    got: (s) => !!s.flags.fz_told,
    text: '衛長庚說：三千年前，天外伸進來一隻手，要把天河掐斷。東邊孤峰上的劍仙拔了劍；天河還是斷了，那隻手縮回去的時候，卻少了一根指頭。指頭掉在中州，砸出了玉指峰，山裡滲的，是寫命簿的墨。說書的說他一劍斷了天河——他斬的是手。',
  },
  {
    id: 'firststroke', era: '三千年來', title: '劃掉一個村子', where: '天機殘頁・月',
    got: (s) => !!s.sys?.frags?.includes('frag_moon'),
    text: '玄微記得：第一次看見那支筆落下來，是一個七月十五。欽天監拿著那根手指，在命簿上劃掉了一個村子。他們說：墨不夠了，要寫新的，就得劃掉舊的。',
  },
  {
    id: 'bloodnight', era: '近世', title: '血月那一夜', where: '東荒',
    got: (s) => !!s.flags.blood_night_done,
    text: '天元三千零二十二年七月十五，欽天監要用玉指峰的墨，撕掉東荒那一頁。那一夜月亮紅得像血，天上攤開了一本書，一支朱紅的筆一筆一筆往下落。東荒的那一頁，沒有被撕掉。',
  },
  {
    id: 'legend2', era: '三千年來', title: '另一個版本', where: '中州・臨江城的茶樓',
    got: (s) => !!(s.flags.zz_tale_stele || s.flags.zz_tale_banxian),
    text: '臨江城的說書人說：劍仙一劍斷天河，闖下大禍；他的大弟子在東荒的孤峰上逼死了師父，奪了師父的劍道，到中州開了天劍宗。東荒的說書人說的是斷了天河；劍冢碑上，那個弟子自稱「不肖」。',
  },
  {
    id: 'qingyun', era: '近世', title: '青雲開山', where: '東荒・青雲宗山門的開山碑',
    got: (s) => !!s.flags.sect_stele_read,
    text: '天元二千七百六十三年，青雲子在青雲峰開山。他本是東荒的散修，壯年時到北原，看見斷柱上的天門緊閉，回來說：「天門既閉，不如教人好好活著。」碑的背面另有一行歪歪扭扭的小字：祖師少時家貧，曾偷過狐仙廟的供雞。',
  },
  {
    id: 'chicken', era: '近世', title: '偷雞的祖師', where: '東荒・狐仙廟，胡三娘',
    got: (s) => !!s.flags.hu_story_founder,
    text: '胡三娘說，青雲宗的開山祖師年輕時偷過她的雞。「這事你可別往外說。」',
  },
  {
    id: 'banxian', era: '近世', title: '看了一眼', where: '東荒・落霞坊市，錢半仙',
    got: (s) => !!s.flags.banxian_past,
    text: (s) => `${ago(s, 50)}年前，錢半仙是煉氣九層的修士。他在古戰場秘境的最深處，看了那道劍光一眼——修為就散了，從此只會說書。`,
  },
  // (2.0) 無盡海
  {
    id: 'wh_rule', era: '三千年來', title: '不問來歷', where: '無盡海・望潮城，潮娘',
    got: (s) => !!s.flags.chaoniang_met,
    text: '海邊的望潮城沒有皇朝的官，城主是散修推出來的。城裡的規矩只有兩條：海上的事，上了岸就不算數；上了岸的事，上了岸再說。被命簿逼得活不下去的人，三千年來都往海上去。',
  },
  // (2.2) 衛長庚 at 鯨落, the finger destroyed (content/events/finger.js fg_wei_jingluo): where the ink goes
  {
    id: 'ink_east', era: '三千年來', title: '墨往東流', where: '無盡海・鯨落，衛長庚',
    got: (s) => !!s.flags.wei_jl_met,
    text: '三千年，欽天監拿那根指頭裡的墨寫字、撕頁、補書。撕下來的字沒有消失：墨順著天下的水，一縷一縷往東漂，細得像頭髮，從鯨落的骨頭底下穿過去，最後都沉進了歸墟。別的地方都洗不掉，只有那裡洗得掉。',
  },
  {
    id: 'wh_lamp', era: '近世', title: '在秘境門口轉身的人', where: '無盡海・燈塔，燈叟',
    got: (s) => !!s.flags.dengsou_story,
    text: (s) => `${ago(s, 300)}年前，一個氣運之子照著命簿走到「秘境奪寶」那一筆，在秘境門口轉身走了，走到海邊，把手上的戒指扔進了海裡。後來他在海邊點了一盞燈，一點就是${ago(s, 300)}年，連自己叫什麼都忘了。`,
  },
  // (2.2) 甲子七夕 (content/events/ferryman.js jz_river; or the word of it after)
  {
    id: 'jiazi', era: '近世', title: '甲子', where: '大江',
    got: (s) => !!s.vars.jiazi?.seen || Object.keys(s.vars.jiazi?.later || {}).length > 0 || heard(s, '大江倒著流了'),
    // (why it runs back is the ferryman's to tell: till he has, what the old fishermen say; (3.1) and how long it took each
    // time after that)
    text: (s) => `天元三千零六十年七月初七，大江倒著流了一夜：天黑下來的時候江水停了，然後往上游、往西流，天快亮才又往東。${
      ferryTold(s) ? '天河以前每六十年垂到西海一次；斷下來的那一截，每到這一夜，都想回去。' : '白鶴渡的老漁民說，六十年一回；他爺爺那一輩的人見過。'
    }${jiaziList(s).length > 1 ? `\n\n後來每六十年一回，一回比一回久：${jiaziList(s).slice(1).join('；')}。${jiaziMore(s) ? '從那以後，回回都是三天三夜。' : ''}` : ''}`,
  },
  {
    id: 'wh_paper', era: '近世', title: '江上的紙', where: '無盡海・江口',
    got: (s) => !!s.flags.jk_paper_seen,
    text: '天元三千零二十二年七月十五以後，大江上漂下來很多紙，紙上的字大半被江水洇開了。江口的漁民說：紙上的字是給天上看的，撈到了就曬乾，曬乾了就燒。',
  },
  // (3.1) the same page again (world/copies.js), as far as it has gone that you know of
  {
    id: 'copied_out', era: '近世', title: '又是這一段', where: '東荒・青石鎮',
    got: (s) => againIn(s).length > 0,
    text: (s) => {
      const list = againIn(s);
      if (!list.length) return '';
      const [k, P] = list[0];
      const year = (n) => yearWords(START_YEAR + n * 100);
      return [
        `${year(k)}二月，青石鎮${castOf(k).his}家門前有人退婚。同一道台階，同一頂轎子，說的話跟${year(0)}林家門前那一回，一個字也不差。${P.gone ? '說到一半，那少年說了一聲「好」，走了；往下那一段，沒有人演。' : ''}`,
        list.length > 1 ? `後來每隔一百年，${list.slice(1).map(([n]) => year(n)).join('、')}，都是這一段。` : '',
        s.flags.ty_book_seen ? '寫命簿的那隻手，斷了一根指頭，寫不出新的字，只能照著舊的抄。抄到了頭，就翻回第一頁，從頭再抄一遍。' : '鎮上的人沒有一個覺得哪裡不對。',
        s.vars.copy?.said ? '近來，街上的人偶爾會停下來，想一想：這句話，我是不是說過？' : '',
      ].filter(Boolean).join('\n\n');
    },
  },
  // (3.1) how 大衍 came to its end (world/dayan.js)
  {
    id: 'dayan_end', era: '近世', title: '大衍的下場', where: '中州・天衍城',
    got: (s) => !!dayanOf(s),
    text: (s) => (!dayanOf(s) ? '' : (DAYAN[endWay(s)] || DAYAN.mute)(s)),
  },
  // (2.3) 歸墟 (content/events/xu.js): where the 天河 runs out, where the ink goes, and the ninth page
  {
    id: 'xu_bottom', era: '天河斷絕', title: '歸墟底', where: '無盡海・歸墟的底',
    got: (s) => s.vars.xu?.down != null,
    text: '越過歸墟邊上那一圈礁石往下，是一大片往東、往下斜的黑。天河斷下來的最後一點水，銀色的，只沒過腳背，順著坡一直流到最深的地方，滲進黑裡，就不見了。這裡是天河流盡的地方。',
  },
  {
    id: 'ink_end', era: '三千年來', title: '墨的去處', where: '無盡海・歸墟的底',
    got: (s) => s.vars.xu?.beat != null || !!s.vars.page?.end,
    text: '三千年來寫下的、撕下來的、在海上洇開的墨，順著水往東、往下，最後都流進歸墟的底，一灘挨著一灘。墨記得寫過的字：一個人那一頁上的字夠多了，墨就凝成那個人的樣子，說那一頁上的話。別的地方都洗不掉它，只有天河最後的那一點水洗得掉。',
  },
  {
    id: 'ninth', era: '三千年來', title: '第九頁', where: '天機殘頁・墟（歸墟邊上的礁石）',
    got: (s) => !!s.sys?.frags?.includes('frag_xu'),
    text: '玄微坐一條舊船出了海，搖櫓的老人不問他去哪裡。船停在天河流盡的地方，一塊礁石邊上。他在礁石上把自己拆開，散進天地，身子留給礁石，最後一頁自己攥著。他等的人不能在書上：人死的時候，命簿會把他那一頁合上，那隻手不會再翻開；合上以後還活著的人，就不在書裡了。所以他等的，是一個快死的人。',
  },
  {
    id: 'waiting', era: '三千年來', title: '候門的人', where: '天傾・候門坡',
    got: (s) => !!s.flags.hm_met,
    text: (s) =>
      `不周山的西邊有一個坡，叫候門坡。山頂上那道門關上以後，一直有人住在這裡，等它開。${
        s.flags.hm_bowls ? `爐子邊上倒扣著${s.flags.hm_less ? '二十四' : '二十三'}隻碗，都是等過的人：有的年歲到了；有的說不等了，往西走，走進天裡去了；有一個，喝完了一碗茶，就再也沒有站起來。` : ''
      }${
        yanAtBoard(s) ? '現在等著的是三個化神：大衍第九個皇帝衍九，天劍宗的不鞘，煮茶的雲娘。'
          : `現在等著的是兩個化神：天劍宗的不鞘，煮茶的雲娘。${yanWaits(s) ? '大衍第九個皇帝衍九，往雷澤去了。' : '大衍第九個皇帝衍九也在這裡等過，門還沒有開，他先走了。'}`
      }`,
  },
  // ── 不知年代 ──
  {
    id: 'mending', era: '不知年代', title: '補天', where: '天傾・補天坑',
    got: (s) => !!s.seen?.bt_wall_read,
    text: (s) =>
      s.flags.bt_known
        ? '天破過，有人補過。補天坑裡的五堆石頭是顏料：石青、朱砂、雌黃、白堊、黑石脂，搗細了，和上膠，先拂塵，後填破，像補一張紙。黃的那一堆剩得最少。紙是黃的；寫錯了字，也是拿雌黃塗掉，等乾了，再寫。'
        : '補天坑裡堆著五堆石頭，青、赤、黃、白、黑。坑壁上刻著四行字：「擇其色純者，搗之，研之，篩之。和以膠，調如稠漿。先拂其塵，後填其破。黃者最費，省著用。」說書人說的補天，也許真的有過；只是他們沒有說過，補的是什麼。',
  },
  {
    id: 'paper', era: '不知年代', title: '天是紙', where: '天傾・天腳',
    got: (s) => skyTouched(s) != null,
    text: (s) =>
      `倒下的天柱，柱頭就在天腳。天在那裡碰到了地，一道褶子壓著一道褶子，伸手摸得到：是紙。紙的那一面透著墨，字全是反的。人人都說命寫在天上，那不是一個比方。${
        s.flags.zx_axis ? '書在訂成冊以前，是捲起來的，正中有一根軸。天柱就是那根軸：天，本來是捲在上面的。' : ''
      }`,
  },
  {
    id: 'houtu', era: '不知年代', title: '厚土載物', where: '南嶺・水簾洞的石壁',
    got: (s) => !!s.flags.houtu_read,
    text: '瀑布後面的石洞裡，有人刻下一整面石壁，講土怎麼一聲不吭地承住一切。落款只有一個「岩」字。',
  },
];

/** The entries you have, in the book's order, and how many there are in all. */
export function annalsOf(s) {
  return { have: ANNALS.filter((a) => a.got(s)).map((a) => (typeof a.text === 'function' ? { ...a, text: a.text(s) } : a)), total: ANNALS.length };
}
