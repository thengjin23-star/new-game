import { ago, cnCount, DAYS_PER_YEAR } from '../core/calendar.js';
import { rand, randInt, pick, chance } from '../core/rng.js';
import { NODES, PEOPLE_PLACES, mapOf } from './map.js';
import { LANDS } from './maps/index.js';
import { huFox, huOver, huWhole } from './foxnight.js';
import { dayanOf, endWay, soughtFor } from './dayan.js';

// 命名人物. `luck` marks 氣運之子.
export const NAMED = {
  lin_chen: {
    name: '林塵', title: '林家少爺', gender: '男', age: 15, realm: 0, stage: 0, loc: 'qingshi_town', luck: true,
    bio: '曾經是青石鎮最耀眼的少年，一夜之間修為盡散，淪為全鎮的笑柄。手上總戴著一枚不起眼的黑戒指。',
  },
  shen_qingge: {
    name: '沈清歌', title: '沈家小姐', gender: '女', age: 16, realm: 1, stage: 2, loc: 'qingshi_town',
    bio: '沈家家主的獨女，剛被青雲宗外門長老看中。林塵的前未婚妻。',
  },
  song_he: {
    name: '松鶴道人', title: '清虛觀主', gender: '男', age: 116, realm: 1, stage: 8, loc: 'qingxu_temple',
    bio: (s) => `清虛觀唯一的道士。年輕時也曾是一方人物，${ago(s, 60)}年前築基失敗，從此守著這座破觀。`,
  },
  wang_er: {
    name: '王二', title: '兒時玩伴', gender: '男', age: 17, realm: 0, stage: 0, loc: 'qingshi_town',
    bio: '一起掏鳥窩、偷西瓜長大的兄弟。力氣大，膽子小，心腸好。',
  },
  sun_zg: {
    name: '孫掌櫃', title: '回春堂掌櫃', gender: '男', age: 52, realm: 1, stage: 1, loc: 'qingshi_town',
    bio: '鎮上藥鋪的掌櫃，收草藥從不壓價。總覺得他看人的眼神，不像個普通商人。',
  },
  su_qingyao: {
    name: '蘇清瑤', title: '白衣女修', gender: '女', age: 19, realm: 1, stage: 5, loc: 'luoxia_market', luck: true,
    bio: '總是一身白衣的散修，出手闊綽，行事古怪，彷彿早就知道會發生什麼。',
  },
  hu_sanniang: {
    name: '胡三娘', title: '狐仙', gender: '女', age: 300, realm: 1, stage: 8, loc: 'fox_shrine',
    // (3.1) what came of her 雷劫 (world/foxnight.js)
    bio: (s) => (huWhole(s) ? `狐仙廟裡修行了${ago(s, 300)}年，渡過了雷劫。尾巴沒有了，眼角的紅痣也沒有了。白天也看得見她。`
      : huFox(s) ? '狐仙廟裡的一隻白狐。從前她叫胡三娘。'
        : `狐仙廟裡修行了${ago(s, 300)}年的白狐。化成人形時，眼角有一顆紅痣。`),
  },
  ye_guhan: {
    name: '葉孤寒', title: '天劍宗劍子', gender: '男', age: 20, realm: 2, stage: 0, loc: 'tianjian', luck: true,
    bio: '天劍宗百年一遇的劍道天才，二十歲築基。據說從沒對人笑過。',
  },
  qian_banxian: {
    name: '錢半仙', title: '說書人', gender: '男', age: 61, realm: 0, stage: 0, loc: 'luoxia_market',
    bio: '坊市茶樓的說書人，自稱半仙，一張嘴能把死的說成活的。',
  },
  zhao_hu: {
    name: '趙虎', title: '鎮上惡霸', gender: '男', age: 24, realm: 0, stage: 0, loc: 'qingshi_town',
    bio: '仗著舅舅在縣衙當差，在鎮上橫行霸道。',
  },
  // the people of the other maps (world/maps/): 南嶺's 寨老, 蠱婆, hunter, and the 散修 at the pass
  ...Object.assign({}, ...LANDS.map((m) => m.people || {})),
};

// ── (0.25) what you have come to know of them ──

const heard = (s, piece) => (s.rumors || []).some((r) => r.text.includes(piece));
const f = (k) => (s) => !!s.flags[k];
/** (3.1) 衛長庚, after the last day of 大衍: by what became of the finger, and of the court (world/dayan.js). */
const WEI_END = {
  ash: () => '大衍最後一個皇帝，是自己走出去的。他聽說以後，把一壺酒倒進了江裡。',
  sealed: () => '大衍沒有了，他沒有算到。他說，這是他這一輩子，算得最好的一次。',
  thrown: () => '他有一本辭官的摺子，寫好了很多年，一直沒有遞。等到沒有人收了，才准：是他自己准的。',
  lost: (s) => `他在欽天監裡等了${cnCount(soughtFor(s))}年，沒有一個人來問他，那根手指在誰身上。`,
  same: () => '「萬歲」那一天，他告了假。往後每一天早上，都有人替他告一次假。',
  free: () => '皇城醒過來的那個早上，他去上了朝。一屋子的人，一個一個地回過頭來看他。',
};

/** (3.1) How 胡三娘's 雷劫 went, by where you were and how it ended (world/foxjie.js). */
const HU_PAST = {
  you: { won: '雷劫那一夜，你站在她旁邊。她過了。', lost: '雷劫那一夜，你站在她旁邊。她還是變回了一隻白狐。' },
  fell: { won: '雷劫那一夜，你替她接雷，接到昏了過去。剩下的，她自己接了。', lost: '雷劫那一夜，你替她接雷，接到昏了過去。醒過來的時候，供桌上是一隻白狐。' },
  left: { won: '雷劫那一夜，你走到一半。剩下的，她自己過了。', lost: '雷劫那一夜，你走到一半。她變回了一隻白狐。' },
  watched: { won: '雷劫那一夜，你在旁邊看著。她自己過了。', lost: '雷劫那一夜，你在旁邊看著。她變回了一隻白狐。' },
  away: { lost: '雷劫那一夜，你不在。她變回了一隻白狐，還守在廟裡。' },
  enemy: { won: '雷劫那一夜，她一個人過了，天亮以前往南去了。再也沒有人見過她。' },
  any: { won: '雷劫，她過了。', lost: '雷劫，她沒有過。廟裡只剩一隻白狐。', none: '九月初九，雷在狐仙廟頂上轉了半夜，沒有找到她。' },
};
const huPast = (H) => HU_PAST[H.how]?.[H.end] || HU_PAST.any[H.end] || '';

/**
 * What you know of each of 東荒's people beyond their first look: [known?, line], in the order of
 * their lives. A line shows once you have seen it, or heard it told.
 */
export const PAST = {
  lin_chen: [
    [(s) => !!s.flags.lin_breakup_seen || heard(s, '被沈家當眾退婚'), '天元三千零一十二年二月，被沈家當眾退婚。'],
    [(s) => !!s.flags.lin_test_seen || heard(s, '一掌打下擂台'), '林家族比，被堂兄林浩一掌打下擂台，吐了三口血。全鎮都在笑，只有他自己沒笑。'],
    [f('lin_saved'), '有一回昏倒在崖下，是你把他背回鎮上的。他說：「我欠你一次。」'],
    [f('ring_touched'), '他手上那枚黑戒指裡，住著一個蒼老的聲音。'],
    [(s) => heard(s, '雷靈根'), '青雲宗收徒大典上，測出萬中無一的雷靈根，被大長老收為親傳。'],
    [(s) => !!s.flags.pact_seen || heard(s, '三年之約'), '三年之約，一劍敗了沈清歌：「三年前你撕的婚書，今天我還給你。」'],
    [(s) => heard(s, '林塵離開東荒'), '離開東荒，去了中州。走之前，在林家祠堂跪了一夜。'],
    // (1.1) over the river
    [f('lin_zz_met'), '在中州當了上官家的客卿，天驕榜上一路爬到第三。謝家請了他三回，他一回都沒去。'],
    [f('lin_warned'), '九月十五以前，他知道了謝家那杯茶裡有什麼。'],
    [(s) => s.vars.duel === 'draw', '天劍宗山門外的生死約戰：他推開謝家的茶，和葉孤寒三十招平手。'],
    [(s) => s.vars.duel === 'ye', '天劍宗山門外的生死約戰：他喝了謝家的茶，輸了。葉孤寒沒有殺他。'],
    [f('lin_dead'), '死在天劍宗山門外的台上。'],
    // (3.0: what came after, 2.1–2.2)
    [f('lin_ring_thrown'), '他把那枚黑戒指，扔進了大江。'],
    [(s) => s.vars.duel2 === 'draw', '劍池邊的第二戰，又是平手。'],
    [(s) => s.vars.duel2 === 'ye', '劍池邊的第二戰，他輸了半招。'],
    [(s) => s.vars.duel3 === 'draw', '鶴歸渡江邊的第三戰，三百招，平手。'],
    [(s) => s.vars.duel3 === 'lin', '鶴歸渡江邊的第三戰，他贏了。他沒有笑。'],
    [(s) => s.vars.duel3 === 'ye', '鶴歸渡江邊的第三戰，他輸了。「三場，你兩勝。」他說。'],
  ],
  shen_qingge: [
    [(s) => !!s.flags.lin_breakup_seen || heard(s, '被沈家當眾退婚'), '親手撕了和林塵的婚書。'],
    [f('shen_talked'), '婚書是她自己要撕的：她不想等一個廢人等一輩子，想修仙。「恨，總比被人可憐好。」'],
    [f('shen_own_path'), '她說：「我不做誰的墊腳石。」'],
    [f('shen_knows'), '你告訴過她命簿的事。她說：「那我就自己寫。」'],
    [f('shen_zhuji'), '一年後，她在青雲宗外門閉關築基，沒有回沈家報喜。'],
    // (1.1)
    [f('shen_fall'), '天元三千零一十九年春，謝家吃下了沈家的生意，沈家敗落了。'],
    [f('shen_letter_offered'), '她寫了一封信給林塵：別喝謝家的東西。她過不了江。'],
    [(s) => !!(s.flags.shen_letter_given && s.flags.lin_warned), '那封信，沒有遲。'],
    [f('shen_letter_late'), '那封信，遲了三年。'],
    // (3.1) a life later (world/onward.js, content/events/onward.js)
    [f('shen_gone_up'), '一個人挑著行李，上了青雲山。'],
    [f('shen_elder_met'), '青雲宗的外門長老。沒有人算到，也沒有人替她寫。'],
    [f('shen_asked_regret'), '撕婚書，她不後悔。她後悔的是那天說的話：「太順了，像背過。」'],
  ],
  song_he: [
    [f('songhe_story'), (s) => `${ago(s, 60)}年前衝擊築基，最後一刻想起一個答應過要回去娶的人，分了心。後來回去，她已經嫁人了。`],
    [f('songhe_saved'), '吃了你送的壽元果，那晚觀裡的老松樹抽出了一枝新芽。'],
    [f('songhe_zhuji'), '六十年後，又衝了一次築基——這一回，成了。'],
    [f('songhe_dead'), '坐化了。'],
  ],
  wang_er: [
    [(s) => !!s.flags.wanger_married, '娶了隔壁村的翠花。'],
    [(s) => heard(s, '取名王小石'), '有了兒子，取名王小石。'],
    [(s) => heard(s, '王二的背'), '兒子王小石也成親了。他的背，有點駝了。'],
    [f('wanger_letter1'), '託白鶴渡的老船夫，給你捎過一封信。信封上有豆花的味道。'],
    [f('promise_atu'), '他把孫子阿土託給了你。你答應了。'],
    [(s) => heard(s, '享年六十二歲'), '走了，享年六十二歲。臨終前一直望著門口，說在等一個朋友。'],
    [f('atu_disciple'), '他的孫子阿土，如今叫你師父。'],
  ],
  sun_zg: [
    [f('sun_revealed'), '其實是修士，煉氣二層，一直沒動過修為。'],
    [f('sun_past'), '年輕時是落霞坊市丹師葛雲山的徒弟。師父替他煉築基丹，丹爐炸了，師父死在爐前。'],
    [f('ge_letter_found'), '他的名字叫孫長春。'],
    [f('sun_master_done'), '師父留下的字條說：「丹不成，非你之過。」那天晚上，他頭一回閉關。'],
    [f('sun_out'), '出關了，到了煉氣三層。'],
    // (1.1)
    [f('sun_to_baicao'), '百草谷的葛雲蘅寫信請他去中州。他說，再過幾年，要自己關了回春堂。'],
  ],
  su_qingyao: [
    [f('banxian_secret'), '每回聽到古戰場那段書，臉色都是白的。錢半仙說，她不是怕，是在記。'],
    [(s) => !!s.flags.su_ruins_met || heard(s, '帶出了一卷古經'), '古戰場的秘境裡，她好像早就知道機關在哪。'],
    [f('blood_moon_warned'), '她說，天元三千零二十二年，月亮會變紅。'],
    [f('su_farewell'), '她是重生的人。上一世，她死在血月那一夜。'],
    // (1.0) in 中州
    [f('su_zz_met'), '在臨江城的榜樓下，又見到了她。'],
    [f('su_zz_ally'), '她進了欽天監：她「預言」的事都和命簿對得上。她在裡面查，那一夜是誰下的筆。'],
    [f('su_told_night'), '上一世她看到的最後一幕：月亮變紅，天上攤開一本書，一支筆落在東荒。'],
    // (1.2) in the capital
    [f('su_token'), '她查到了：托人送來欽天監的腰牌，和一張字條。'],
    [f('su_archive'), '命簿的抄本上，她那一行疊著兩段字跡：一段寫她死在血月那一夜，一段寫她進了欽天監。'],
    [f('su_last_night'), '上一世的那一夜，她在青石鎮找一個人，沒找到。這一世，她要在觀星台上。'],
    [f('su_nopage_seen'), '那一夜過去了。命簿上，她沒有下一頁了。'],
    [f('su_at_sea'), '她跟你出了海，住在望潮城。'],
    [f('su_free'), '她說，她從來沒有這麼想睡覺過。'],
    [f('su_next_page'), '她那一頁後面，多了一頁。是你寫的。'],
    // (3.1) (world/onward.js, content/events/onward.js)
    [f('su_home'), '買下了落霞坊市的茶樓。她只說一種書：沒有人知道結局的。'],
    [f('su_tomorrow'), '你問她還知不知道明天的事。她很得意地說：「不知道。」'],
    [f('su_told_all'), '她把她自己的那一段也說了。她最喜歡的，是後來。'],
  ],
  // (1.2) 欽天監's 監正
  wei_changgeng: [
    [f('wei_met'), '他說，三千年來欽天監撕過九頁；每一頁撕下去以前，都有人站在那裡跟他說不行。'],
    [f('ty_truth'), '東荒那一冊的第一頁，別著他的朱字：天元三千零二十二年七月十五，當除此頁。'],
    [f('wei_hand'), '你說要去找那隻手。他說：「找到了，告訴我。」'],
    [f('wei_jl_met'), '他到了鯨落，站在一條鯨魚的骨頭上，看著墨往東漂。'],
    [f('wei_wc_met'), '他到了望潮城，在酒肆裡喝酒。他頭一回不知道明天會怎麼樣。'],
    [f('wei_taken_talk'), '為了那根手指，他來找過你一趟。'],
    [f('finger_thrown'), '那根手指沉進歸墟以後，聽說他常常一個人笑。'],
    // (3.1) what 大衍's end was to him (content/events/dayan.js wei_dayan)
    [(s) => !!dayanOf(s)?.wei, (s) => WEI_END[endWay(s) === 'free' && dayanOf(s).wei < 2 ? 'same' : endWay(s)]?.(s) || ''],
  ],
  hu_sanniang: [
    [f('hu_story_hunter'), (s) => `${ago(s, 300)}年前，一個獵戶放了她一條生路。她守著獵戶的子孫，一直守到現在。`],
    [f('hu_story_crack'), '她見過一個人飛升失敗：天上裂開一道縫，縫後面什麼都沒有。'],
    [f('hu_story_founder'), '青雲宗的開山祖師，年輕時偷過她的雞。'],
    [f('fox_protected'), '青雲宗的人來獵狐那一回，你護住了她。'],
    [f('fox_betrayed'), '青雲宗的人來獵狐那一回，你把她賣了。'],
    // (3.1)
    [f('hu_mole'), '眼角那顆不是痣，是血。獵戶掰開獸夾的時候劃破了手，滴在她臉上。'],
    [huOver, (s) => huPast(s.vars.hujie || {})],
  ],
  qian_banxian: [
    [f('banxian_secret'), '早就看出那個白衣女修在記古戰場的事。'],
    [(s) => ['banxian_tale_nl', 'banxian_tale_xm', 'banxian_tale_by'].some((k) => s.flags[k]), '你給他講過遠方的事，他講成了書。'],
    [f('banxian_past'), '年輕時是煉氣九層的修士。在古戰場秘境最深處看了那道劍光一眼，修為就散了，從此只會說書。'],
    [f('banxian_gone'), '八十歲，走了。走的前一天還在說書，說到一半，說累了，明天接著說。'],
    [f('banxian_book'), '他留給你一本書。那一眼的另一半：一條船跟著天河掉了下來，船頭站著一個撐竿的。'],
  ],
  zhao_hu: [
    [f('beat_zhao'), '在豆花攤前被你當眾教訓過。'],
    [f('zhao_done'), '叫他當修士的表舅，在巷口堵過你。'],
    [f('zhao_changed'), '舅舅被縣衙革了差，表舅死在黑風林。他在老李頭的豆花攤推磨，還那些年掀翻的豆花。'],
    [(s) => s.vars.zhao_end === 'old', '推了三十年的磨，走在自己的床上。走的那天早上，磨還是他推的。'],
    [(s) => s.vars.zhao_end === 'saved', '那一夜在街角，你擋下了那把刀。'],
    [(s) => s.vars.zhao_end === 'buried', '死在街角。收屍的，是你。'],
    [(s) => s.vars.zhao_end === 'street', '死在街角。沒有人替他收屍。'],
  ],
  ye_guhan: [
    [(s) => heard(s, '你很好'), '路過青雲宗，和林塵論劍三招，只說了一句：「你很好。」'],
    [f('ye_met'), '在斷劍峰的劍痕前遇見過他。那道劍痕，他看了三天還沒看完。'],
    [f('ye_lineage'), '他說，天劍宗的第一招，是祖師照著斷劍峰的劍痕練的。'],
    // (1.0) in 中州
    [f('ye_zz_met'), (s) => `天劍宗的${s.npcs.ye_guhan?.title === '天劍宗掌劍人' ? '掌劍人' : '劍子'}，天驕榜第一名。常坐在山門外的石階上擦劍。`],
    [f('ye_promise'), '他說，改天帶你上山，去看一樣東西。'],
    [f('ye_lin_asked'), '林塵在天劍宗山門外站了一整天。葉孤寒知道他想打一場；「還不到時候。」'],
    [(s) => !!s.vars.duel3, '和林塵的三戰，打完了。'],
    [(s) => s.vars.finger?.held === 'together', '玉指峰頂，天上伸下來一隻手的影子。那一夜，你和他守到了天亮。'],
  ],
  // (1.1) 中州
  ge_yunheng: [
    [f('ge_met'), '百草谷的谷主，丹術中州第一，脾氣也是。看臉不過四十，頭髮全白了。'],
    [f('ge_book_known'), (s) => `葛老（葛雲山）的妹妹。${ago(s, 50)}年前哥哥去了東荒，她在百草谷等到現在。`],
    [f('sun_to_baicao'), '她寫信給孫長春：葛雲山的徒弟，就是百草谷的人。'],
  ],
  // (1.0) 中州
  xiao_qi: [
    [f('xiaoqi_met'), '在中州當散修的三條規矩：洞府按月租，別欠；懸賞挑沒人接的接；別惹世家。'],
    [f('xiaoqi_arm'), (s) => `${ago(s, 40)}年前，和一個世家公子爭一株九葉蓮。他換回一顆金丹，那條胳膊換給了那家的狗。`],
  ],
  shangguan_jin: [
    [f('sg_met'), '給了你一張上官家的名帖：在上官家的鋪子裡報這張帖子，價錢好說。'],
    [f('sg_longji'), '龍脊嶺底下的靈脈，謝家想要整條。上官家想要的，是謝家別想要整條。'],
    // (1.1)
    [f('sg_boat_owed'), '龍脊嶺的官司贏了。上官家的樓船，欠你一回：不管什麼時候，不管載什麼人。'],
  ],
  xie_xuanlang: [
    [f('xie_met'), '天劍宗外門弟子，天驕榜第六十七名。走到哪裡都有人前呼後擁。'],
    [f('xie_shen_heard'), '他說，東荒沈家的生意，他爹看上很久了。'],
    // (1.1)
    [f('lg_job_xie'), '他出四百靈石，要你把上官家的礦工趕下龍脊嶺。'],
    [f('xie_ally'), '他給了你一包軟筋散：九月十五，林塵的那杯茶。'],
    [f('xie_exposed'), '天劍宗山門外，他敬林塵的那杯茶，被當眾摔碎了。'],
  ],
  // (3.0: those of 南嶺, 西漠, 北原 and the sea, whose stories have been there since 0.21–2.2)
  yan_bo: [
    [f('yanbo_story'), '他哥哥岩松帶了九個人進萬蠱谷，把蠱母封在谷底。出來的，只有他一個。'],
    [f('yanbo_cave'), '在水簾洞石壁上刻字的那個「岩」，是他爺爺。'],
    [f('gu_cleared'), '你告訴他蠱母死了，巢也燒了。他朝著萬蠱谷跪下去，磕了三個頭。'],
  ],
  a_luo: [
    [f('luo_told'), '養蠱的人。井裡那些死蟲，她看一眼就知道：蠱母醒了。'],
    [f('luo_snake'), '手腕上那條青蛇叫小青，是她的本命蠱。七歲那年，她娘把牠放進了她的碗裡。'],
    [f('bizhang_gu'), '她在你的血裡，種了一隻避瘴蠱。'],
  ],
  a_shan: [
    [f('a_shui_lost'), '他的弟弟阿水進了瘴林，沒有回來。'],
    [f('a_shui_saved'), '阿水回家了。他把家裡所有的東西，都倒在你面前。'],
  ],
  han_san: [
    [f('han_told'), '在瘴林裡被一窩毒蛛追了半天，連包袱也丟了。'],
    [f('han_pack_returned'), '你把包袱還給了他。他摸著上面那個「韓」字，好半天沒有說話。'],
    [f('han_waits'), '他守在嶺口，在等一個人從瘴林裡出來。'],
  ],
  lao_qin: [
    [f('laoqin_story'), (s) => `朝廷${ago(s, 40)}年前就撤了關，他沒走。燧一滅，東邊的人就當西邊沒人了。`],
    [f('laoqin_beacon'), '西風口的烽燧又亮了。他抓著你的手：「我就知道！」'],
  ],
  kang_tuotou: [
    [f('kang_asked'), '黑戈壁的沙盜劫了他兩趟貨，死了三個人。駝隊困在月泉，走不了。'],
    [f('kang_paid'), '駝道太平了。他說，從今往後，你就是康家駝隊的朋友。'],
    [f('kang_west'), '他爺爺說過，一直往西走，天會低下來，低得伸手就摸得到。'],
  ],
  yue_niang: [
    [f('yue_story'), '她男人跟著駝隊去了西邊，沒有回來。驛站開著，他回來，就知道往哪裡走。'],
    [f('yue_closure'), '她知道了。那天傍晚，驛站門口多了一盞白燈籠，她給你端了一碗麵。'],
  ],
  song_fuzi: [
    [f('song_story'), '為了一本殘書上的幾句話，到西漠來抄碑，抄了大半輩子，一個字也不認得。'],
    [f('song_told'), '你把碑文念給他聽。原來那座城，叫接天城。'],
    [f('song_last'), '他問你：那個十九歲的孩子，問到了沒有？'],
  ],
  liao_kong: [
    [f('liaokong_story'), (s) => `他是沙陀寺的小沙彌。${ago(s, 60)}年前，師父和師兄們一個一個坐在蒲團上不動了，他跑了出來。`],
    [f('liaokong_told'), '他回沙陀寺去了。寺裡的燈，總得有人點。'],
    [f('sarira_given'), (s) => `他把師父的舍利供進了塔裡，在${ago(s, 60)}年前那個手印旁邊，按上了自己的。`],
  ],
  huo_bao: [
    [f('huo_story'), (s) => `寒鐵堡${ago(s, 60)}年前是邊軍的哨所。兵撤了，有幾個人沒走，他爹是其中一個。`],
    [f('mine_asked'), '深巷裡少了三個人。最小的那個叫石頭，十七歲。'],
    [f('mine_cleared'), '礦又開了。'],
    [(s) => !!(s.flags.mine_cleared && s.flags.miner_saved), '石頭還活著。說到這裡的時候，他的手抖了一下。'],
  ],
  a_lan: [
    [f('alan_asked'), '她阿爹追一頭白狼王進了冰原，說三天就回來。那張比她還高的弓，是她阿爹的。'],
    [f('alan_closure'), '你把那把纏著紅繩的獵刀，帶回來給了她。'],
  ],
  bing_sou: [
    [f('bingsou_met'), '他爹等了一輩子，想看一眼北冥底下的那條魚。他也等了一輩子。'],
    [f('bingsou_told'), '你告訴他，你看見了。「真的有。」他說。'],
  ],
  han_yi: [
    [f('hanyi_met'), (s) => `${ago(s, 40)}年前，她到裂谷來結嬰，結上伏著一頭冰麟。打了三天三夜，沒打過；後來，她就不想打了。`],
    [f('hanyi_story'), '結嬰的時候，要把一輩子的念頭都放下。她放不下一個人：他死在北原的雪裡，她找他，找到了這裡。'],
    [f('hanyi_guard'), '冰麟吃了雪蓮，讓開了。她答應過，你結丹的時候，她替你護法。'],
    [f('snow_star_given'), '你把一顆結霜的星，放在了她的手裡。他當年進北原，是去採一朵雪蓮。'],
    [(s) => !!s.flags.snow_star_given && (s.npcs.han_yi?.realm ?? 0) >= 4, '她上了靈脈結，結成了元嬰。「原來帶著，也走得過去。」'],
  ],
  gu_yuan: [
    [f('guyuan_met'), '煉器堂派他來買寒鐵。他前腳到，礦後腳就封了。'],
    [f('guyuan_done'), '買足了鐵，回青雲宗去了。'],
  ],
  deng_sou: [
    [f('dengsou_years'), (s) => `這座燈塔，是他${ago(s, 300)}年前來的那一年蓋的。燈也是那一年點的，沒有滅過。`],
    [f('dengsou_ink'), '他看得出你身上的墨。在海上，墨寫不住。'],
    [f('dengsou_story'), '他也被寫過。寫到秘境奪寶那一筆，他在秘境門口轉身走了，走到海邊，把戒指扔進了海裡。'],
    [(s) => !!s.flags.dengsou_name_read, '你把他的名字，從海市帶回來給了他。他看了一眼：我記得了。'],
    [(s) => !!(s.flags.dengsou_name_sea && !s.flags.dengsou_name_read), '他的名字從海市回來過。這一回，是你替他扔回海裡的。'],
  ],
  chao_niang: [
    [f('chaoniang_met'), '在她的城裡，不問名字，不問來歷。'],
    [f('chaoniang_name'), (s) => `${ago(s, 40)}年前，命簿說她會嫁進一個世家，生三個兒子，活到八十。她不想，就上了一條船。`],
    [f('sn_told'), '你告訴她欽天監要來。「三千年了，」她說，「總有人想把我們寫回去。」'],
  ],
  a_lian: [
    [f('alian_met'), '她看得見岸上的人身上的字：一行一行，從頭頂纏到腳底，像魚網。'],
    [f('alian_pearl'), '她給了你一顆鮫珠。她說沒有哭，是歌太長了。'],
    [f('talang_learned'), '她教會了你，在浪頭上走。'],
  ],
  shigu: [
    [f('shigu_met'), '上官家的人，跟著頭一趟鯨骨船來，船走了，他沒走。在鯨落，沒有名字，只有活。'],
    [f('shigu_whale'), '鯨骨告訴他：海裡的東西，老了、死了，都往東走。'],
    [f('shigu_aobei'), '他在骨頭上刻了十道痕。鰲背島每年往東走一點，十年，走了一指寬。'],
    [f('shigu_chen'), '他下過一回沉城，待了一個時辰，上來的時候，頭髮白了一半。'],
  ],
  // (3.0) 候門坡 (content/events/houmen.js)
  yan_jiu: [
    [f('yj_copy'), '在位的時候，每天早上照著命簿的抄本，念自己那一天的話。有一天，上面寫著：「帝笑」。他笑完，第二天就沒有再去上朝。'],
    [f('yj_wait'), '三千年的抄本，他都看過。只有天門的那一邊，一個字也沒有。所以他等。'],
    [f('yj_era'), '他說，「天元元年」是太祖後來倒著改回去的。他們家的人，都很會補。'],
    [f('yj_sky'), '他在天上同一個地方按手印，按了一千年。他的掌心是平的，一條紋也沒有。'],
    [f('yj_won'), '跟你下棋，輸過半目。他數了兩遍。'],
    // (3.2) world/yanjiu.js
    [(s) => s.vars.yj?.why != null, '他想走進門裡，站一會兒，看看自己會不會笑。那邊沒有人寫；笑了，就是他。'],
    [(s) => !!s.vars.yj?.n, '你渡化神的時候，第三重雷裡，他從雲裡走下來過。你的身子，那一刻是空的。'],
    [(s) => s.vars.yj?.beat != null, '他認了輸。從那一天起，他的頭髮全白了。'],
    [(s) => s.vars.yj?.promise != null, '你答應過他：那顆星，你替他帶過門去。'],
    [(s) => s.vars.yj?.end?.how === 'star' && s.vars.yj.walk == null, '他替你接了一半的雷。雷停的時候，他坐的地方空著。他的星，在你的袖子裡。'],
    [(s) => s.vars.yj?.end?.how === 'star' && s.vars.yj.walk != null, '雷澤的水邊，他抬起頭，看著那道雷，笑了一聲：「不是今天。」他的星，在你的袖子裡。'],
    [(s) => s.vars.yj?.end?.how === 'stone', '他死在你的雷劫裡。地上留下一枚黑子，到現在還是燙的。'],
    [(s) => s.vars.yj?.end?.how === 'old', '三千四百零一年五月，一個早上，他報了一個「零」。'],
  ],
  bu_qiao: [
    [f('bq_rule'), '「指在一日，劍不入鞘。」宗裡的人把這條祖訓當成一句手訣；只有他，真的從來沒有給自己的劍配過鞘。'],
    [f('bq_wait'), '祖師說過：門開的時候，師父會回來。他想問問那個人，那一劍，是怎麼出的。'],
    [(s) => !!s.vars.tq?.swords?.won, '他的三劍：一劍是二十歲學的，一劍是四百歲學的，一劍是等人的時候學的。你接住了。'],
    [f('bq_sky'), '他砍過天，砍開了。第二天，它自己合上了，上面的字一個也沒有少。'],
    [f('bq_entrust'), '他託你，把你帶著的那把劍，還給他要等的人。'],
    [f('bq_sheath'), '那根手指化成了灰。他的劍，可以收起來了；雲娘用灰布給他縫了一個套子。'],
  ],
  yun_niang: [
    [f('yn_wait'), (s) => `${ago(s, 300)}多年前，她的道侶在東荒渡劫，從天上裂開的那道縫裡，走了進去。走之前，看了她一眼。`],
    [f('yn_fox'), '你告訴她，有人看見過那道縫，縫後面什麼都沒有。她說：「那很好。他最怕吵了。」'],
    [f('yn_plain'), '每年七月初七，她到落星原上找他的星，走一整夜。找不到，她就高興。'],
    [f('yn_letter'), '剛來的那一年，她在天上寫過一封信，只有一句。'],
    [f('yn_print'), '信旁邊的那個指印，她每年去看一次。它每年，都深一點。她沒有告訴別人。'],
  ],
};

/** The lines you know of one of them (none: an empty list). */
export function pastOf(s, id) {
  return (PAST[id] || []).filter(([known]) => known(s)).map(([, line]) => (typeof line === 'function' ? line(s) : line));
}

/** How many there are to know of one of them (for the people page). */
export function pastTotal(id) {
  return (PAST[id] || []).length;
}

export function initNpcs(s) {
  for (const [id, d] of Object.entries(NAMED)) {
    s.npcs[id] = {
      id,
      name: d.name,
      title: d.title,
      gender: d.gender,
      born: -Math.round(d.age * DAYS_PER_YEAR),
      realm: d.realm,
      stage: d.stage,
      loc: d.loc,
      alive: true,
      met: false,
      favor: 0,
      luck: !!d.luck,
      named: true,
    };
  }
}

export function npcAge(s, npc) {
  return Math.floor((s.day - npc.born) / DAYS_PER_YEAR);
}

const REALM_NAMES = ['凡人', '煉氣', '築基', '金丹', '元嬰', '化神'];
const LIANQI = ['一層', '二層', '三層', '四層', '五層', '六層', '七層', '八層', '九層'];
const LATER = ['初期', '中期', '後期', '圓滿'];

export function npcRealm(npc) {
  if (npc.realm === 0) return '凡人';
  if (npc.realm === 1) return '煉氣' + LIANQI[Math.min(8, npc.stage)];
  return REALM_NAMES[npc.realm] + LATER[Math.min(3, npc.stage)];
}

// ── 程序生成人物 ──

const SURNAMES = '王李張劉陳楊趙黃周吳徐孫胡朱高林何郭馬羅梁宋鄭謝韓唐馮董蕭程曹袁鄧許傅曾彭呂盧蔣蔡魏薛葉余潘杜戴夏鍾汪田任姜范方石姚譚廖鄒熊金陸孔白崔康邱秦江顧侯邵孟萬段雷錢湯尹黎常武喬賀龔文柳莫裴';
const MALE = ['青', '山', '遠', '鳴', '岳', '峰', '玄', '風', '雲', '長', '安', '承', '志', '浩', '銘', '川', '霖', '嵐', '昭', '允', '易', '恆', '澤', '奕', '墨', '寒', '松', '石', '鐵', '虎'];
const FEMALE = ['月', '雪', '霜', '靈', '瑤', '琴', '婉', '清', '蓮', '若', '雲', '鈴', '珊', '綺', '芷', '蘅', '菱', '素', '心', '寧', '嫣', '蝶', '紫', '虹', '曦'];
const DAO = ['子', '真人', '居士', '散人'];

const ROLES = {
  sanxiu: { title: '散修', stage: [1, 6], danger: 0.004 },
  hunter: { title: '獵妖人', stage: [3, 8], danger: 0.008 },
  merchant: { title: '行商', stage: [0, 3], danger: 0.002 },
  robber: { title: '劫修', stage: [2, 7], danger: 0.012 },
  disciple: { title: '青雲宗弟子', stage: [2, 6], danger: 0.002 },
  doctor: { title: '遊方郎中', stage: [1, 4], danger: 0.002 },
};

const TRAITS = ['豪爽', '謹慎', '貪財', '正直', '膽小', '狂傲', '溫和', '多疑', '熱心', '孤僻', '健談', '陰沉'];

export function genName(s, gender) {
  const sur = pick(s, [...SURNAMES]);
  if (chance(s, 0.12)) return pick(s, [...MALE, ...FEMALE]) + pick(s, [...MALE]) + pick(s, DAO);
  const pool = gender === '女' ? FEMALE : MALE;
  const a = pick(s, pool);
  return chance(s, 0.6) ? sur + a + pick(s, pool) : sur + a;
}

/** Create and register a new 程序生成 NPC met at the player's location. */
export function genNpc(s, role = 'sanxiu') {
  const R = ROLES[role] || ROLES.sanxiu;
  const gender = chance(s, role === 'robber' ? 0.15 : 0.4) ? '女' : '男';
  const id = 'p' + s.vars.npcSeq++;
  const npc = {
    id,
    name: genName(s, gender),
    title: R.title,
    role,
    gender,
    born: s.day - randInt(s, 18, 70) * DAYS_PER_YEAR,
    realm: 1,
    stage: randInt(s, R.stage[0], R.stage[1]),
    loc: s.player.loc,
    alive: true,
    met: true,
    favor: 0,
    trait: pick(s, TRAITS),
    metAt: s.player.loc,
    metDay: s.day,
  };
  s.npcs[id] = npc;
  return npc;
}

/**
 * Keep the cast from growing without bound: forget people who died long ago
 * and meant little, then the least memorable of the living.
 */
export function pruneNpcs(s, max = 120) {
  const procedural = Object.values(s.npcs).filter((n) => !n.named);
  if (procedural.length <= max) return;
  const forgettable = procedural
    .filter((n) => s.pending?.ctx?.npcId !== n.id)
    .sort((a, b) => {
      const score = (n) => (n.alive ? 1000 : 0) + Math.abs(n.favor) * 10 - (s.day - (n.diedDay ?? n.metDay ?? 0)) / 360;
      return score(a) - score(b);
    });
  for (const n of forgettable.slice(0, procedural.length - max)) delete s.npcs[n.id];
}

/** Monthly life for NPCs the player knows: cultivation, wandering, death. */
export function simulateNpcs(s, report, rumor) {
  for (const npc of Object.values(s.npcs)) {
    if (!npc.alive || npc.named || !npc.met) continue;
    const R = ROLES[npc.role] || ROLES.sanxiu;
    const ageY = npcAge(s, npc);
    const lifespan = npc.realm >= 2 ? 220 : 120;
    if (ageY >= lifespan - rand(s) * 5) {
      npc.alive = false;
      npc.diedDay = s.day;
      npc.went = 'age';
      rumor(s, `${npc.title}${npc.name}壽元耗盡，坐化了。`, 'npc', npc.id);
      continue;
    }
    if (chance(s, R.danger)) {
      npc.alive = false;
      npc.diedDay = s.day;
      // (3.0: how, and where, is kept: their star says it — world/tianqing.js)
      npc.went = 'road';
      npc.wentAt = pick(s, ['black_forest', 'ancient_ruins', 'lingxi_valley', 'qingshi_hill']);
      const place = NODES[npc.wentAt].name;
      rumor(s, `聽說${npc.title}${npc.name}死在了${place}。你們曾在${NODES[npc.metAt]?.name || '路上'}見過。`, 'npc', npc.id);
      continue;
    }
    if (npc.realm === 1 && npc.stage < 8 && chance(s, 0.035)) npc.stage += 1;
    else if (npc.realm === 1 && npc.stage === 8 && chance(s, 0.004)) {
      npc.realm = 2;
      npc.stage = 0;
      rumor(s, `${npc.name}築基成功了！這位昔日的${npc.title}，如今也是一方前輩。`, 'npc', npc.id);
    }
    // (wandering on: somewhere on the same map)
    if (chance(s, 0.08)) npc.loc = pick(s, PEOPLE_PLACES.filter((id) => mapOf(id) === mapOf(npc.loc)));
  }
}
