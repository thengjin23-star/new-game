// 功法. kind 'cultivate' sets the cultivation multiplier; kind 'combat' adds to 戰力;
// kind 'spell' teaches a 術 you cast as you go (content/arts.js); kind 'move' is
// a 身法 (輕功): leap: how far you can leap over water, a cliff or a wall; up: how
// high (above where you leap from) the leap can carry you; mp: 靈力 a leap costs;
// walk: a share faster on foot; rough: a share of what rough ground takes off
// your pace given back. The best you know is the one you use (world/air.js).

export const TECHS = {
  changchun: {
    name: '長春功',
    kind: 'cultivate',
    grade: '凡品',
    mult: 1.0,
    mindGuard: 0.1,
    desc: '最粗淺的吐納法門，勝在中正平和，不易走火入魔。',
  },
  qingmu: {
    name: '青木訣',
    kind: 'cultivate',
    grade: '黃品下',
    mult: 1.3,
    element: '木',
    elemBonus: 0.25,
    desc: '散修間流傳甚廣的木屬性功法。身具木靈根者修習，事半功倍。',
  },
  songhe: {
    name: '松鶴吐納術',
    kind: 'cultivate',
    grade: '黃品中',
    mult: 1.35,
    mindGuard: 0.35,
    desc: '松鶴道人一生修行的心血。重養心而輕求快，心魔難侵。',
  },
  lieyan: {
    name: '烈焰訣',
    kind: 'cultivate',
    grade: '黃品中',
    mult: 1.35,
    element: '火',
    elemBonus: 0.3,
    desc: '火屬性功法，進境快，脾氣也跟著變急。',
  },
  qingyun: {
    name: '青雲心法',
    kind: 'cultivate',
    grade: '黃品上',
    mult: 1.5,
    mindGuard: 0.15,
    desc: '青雲宗弟子人手一部的根本心法。',
  },
  xuanshui: {
    name: '玄水真經（殘）',
    kind: 'cultivate',
    grade: '玄品下',
    mult: 1.7,
    element: '水',
    elemBonus: 0.3,
    desc: '古戰場遺跡中得來的殘卷，只有前三層，卻遠勝坊間功法。',
  },
  // (2.1) 命簿's first line for you (content/events/page.js pg_manual): a 地品 manual of the sea's water, at its full
  // only from 元嬰中期 (full); short of that, about what a 玄品 gives (under) — no old save goes slower for it
  chaosheng: {
    name: '潮生訣',
    kind: 'cultivate',
    grade: '地品下',
    mult: 2.1,
    under: 1.7,
    full: [4, 1],
    element: '水',
    elemBonus: 0.3,
    desc: '一個將死的老修士懷裡揣著的功法，吐納如潮起潮落。元嬰中期以前，只發揮得出七八成。',
  },
  // (2.1) 系統七級's 殘卷推演 (core/actions.js deduce): the rest of 玄水真經, worked out from what the system remembers
  xuanshui_full: {
    name: '玄水真經',
    kind: 'cultivate',
    grade: '地品下',
    mult: 2.0,
    under: 1.75,
    full: [4, 0],
    element: '水',
    elemBonus: 0.3,
    desc: '古戰場那卷殘經的後面幾層，是系統一個月一個月替你推演出來的。元嬰以前，只發揮得出八九成。',
  },
  // (2.2) 沉城 (content/events/guixu_places.js cc_deep): cut backwards into the rock at the city's end — the 靈氣 down
  // to the bottom, and then back up against itself. Of no element (any 靈根 will do); at its full only from 元嬰後期
  suliu: {
    name: '溯流訣',
    kind: 'cultivate',
    grade: '地品中',
    mult: 2.25,
    under: 1.65,
    full: [4, 2],
    mindGuard: 0.2,
    desc: '沉城盡頭的石壁上倒著刻的功法：靈氣先往下沉，沉到底，再逆著往上走，像一條往回流的河。不挑靈根。元嬰後期以前，只發揮得出七成多。',
  },
  houtu: {
    name: '厚土訣',
    kind: 'cultivate',
    grade: '黃品上',
    mult: 1.5,
    element: '土',
    elemBonus: 0.3,
    mindGuard: 0.1,
    desc: '刻在南嶺水簾洞石壁上的土屬性功法，不知是哪一代先人留下的。厚德載物：進境不快不慢，根基卻打得極穩。身具土靈根者修習，事半功倍。學會之後，也使得出「地刺」。',
  },
  dari: {
    name: '大日心經',
    kind: 'cultivate',
    grade: '玄品下',
    mult: 1.65,
    element: '火',
    elemBonus: 0.3,
    mindGuard: 0.3,
    desc: '沙陀寺藏經窟裡的佛門心法，枯禪一脈的根本。心如大日，照破長夜：進境快，心魔也難近身。身具火靈根者修習，事半功倍。學會之後，也使得出「大日輪」。',
  },
  hanpo: {
    name: '寒魄訣',
    kind: 'cultivate',
    grade: '玄品下',
    mult: 1.65,
    element: '水',
    elemBonus: 0.3,
    mindGuard: 0.2,
    desc: '靈脈裂谷的寒衣，在冰下坐了四十年悟出的心法：心如寒潭，萬念沉底。進境快，練成了，北原的寒氣也近不了你幾分。身具水靈根者修習，事半功倍。學會之後，也使得出「冰魄寒獄」。',
  },
  qingyuan_sword: {
    name: '青元劍訣',
    kind: 'combat',
    grade: '黃品上',
    power: 0.35,
    desc: '山腹洞府中前輩留下的劍訣，一劍青光，三丈之內斬妖除魔。',
  },
  // (1.1) what your 本命法寶 learns at its third 重 (core/benming.js)
  benming: {
    name: '本命法寶',
    kind: 'spell',
    grade: '本命',
    desc: '養到第三重的本命法寶，和你心意相通：不用你動手，它自己會出擊（本命一擊）。',
  },
  // (1.1) 百草谷
  baicao_jing: {
    name: '百草心經',
    kind: 'spell',
    grade: '玄品中',
    desc: '百草谷的心法：草木怎麼生、怎麼長、怎麼把傷口合起來。葛雲蘅傳給把她哥哥的丹經帶回來的人。學會之後也能施回春術。',
  },
  // (1.1) 天劍宗
  duantian: {
    name: '斷天',
    kind: 'combat',
    grade: '地品下',
    power: 0.4,
    desc: '三千年前，劍仙在東荒的孤峰上斬向天外的那一劍。古劍殘片在天劍宗的劍池裡重鑄，劍靈認了你，你才學會。',
  },
  // (2.1) the old voice's second gift (content/events/page.js pg_voice): what the system said, the first day, it would
  // not give you
  jiuxiao: {
    name: '九霄神功',
    kind: 'combat',
    grade: '地品中',
    power: 0.45,
    desc: '那個蒼老的聲音送你的神功。練起來一點也不難，難的是，你不知道它是從哪裡來的。',
  },
  tianjian_sword: {
    name: '天劍訣',
    kind: 'combat',
    grade: '玄品上',
    power: 0.3,
    desc: '天劍宗的劍訣。在試劍崖上和天劍宗的弟子論劍，論得多了，劍意也就學到了一些。',
  },
  jianzhen: {
    name: '小周天劍陣',
    kind: 'combat',
    grade: '玄品下',
    power: 0.2,
    desc: '斷劍峰劍痕裡的一縷劍意：一劍化六，繞身飛轉。築基之後，才使得出來。',
  },
  fox_fire: {
    name: '狐火術',
    kind: 'combat',
    grade: '黃品中',
    power: 0.25,
    desc: '胡三娘傳授的小法術，幽藍的狐火可灼魂魄。',
  },
  leifa: {
    name: '掌心雷法',
    kind: 'combat',
    grade: '黃品上',
    power: 0.15,
    desc: '雷擊木上殘留的一縷雷意，引入掌中：一抬手，天上就落下一道雷。',
  },
  lianxi: {
    name: '斂息訣',
    kind: 'spell',
    grade: '黃品下',
    desc: '收斂氣息的小法門。學會之後可施斂息術，叫野獸要走到跟前才發覺你。',
  },
  qingshen: {
    name: '輕身術',
    kind: 'move',
    grade: '黃品下',
    leap: 110, up: 70, mp: 2, walk: 0.08, rough: 0.35,
    desc: '最粗淺的身法：提一口靈力，身子就輕了幾分。走得快些，林子、山坡也拖不住你；溪澗、矮牆、斷崖，往前一推就躍過去了。引氣入體才用得上。',
  },
  tayun: {
    name: '踏雲步',
    kind: 'move',
    grade: '黃品上',
    leap: 190, up: 140, mp: 3, walk: 0.15, rough: 0.6,
    desc: '刻在孤鶴峰石壁上的身法，一步踏出，像踩在雲上。躍得更遠更高：斷魂崖一躍而上，江心的沙洲也踏得過去。',
  },
  yujian: {
    name: '御劍訣',
    kind: 'flight',
    grade: '玄品下',
    desc: '青雲宗的御劍法門，只傳內門。煉氣七層以上，手上有劍就能御劍飛行（還沒築基，飛得比築基時吃力，也更耗靈力）。',
  },
  wild_boxing: {
    name: '莊稼把式',
    kind: 'combat',
    grade: '凡品',
    power: 0.05,
    desc: '鄉下人打架的本事，聊勝於無。',
  },
};
