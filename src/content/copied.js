// (3.1) 重抄 (docs/3.1重抄做法.md 三): what was put about of it the first time — told from here in the first years
// (world/arcs.js) and again, the names changed, every hundred years (world/beats4.js) — and what is put about when it does
// not go as it is written. Words only: this file imports nothing.

/** The first year's own. */
export const FIRST = {
  breakup: '林家少爺林塵被沈家當眾退婚。沈家小姐親手撕了婚書，說：「你如今，配不上我。」',
  test: '林家族比，林塵被堂兄林浩一掌打下擂台，吐了三口血。全鎮都在笑，只有他自己沒笑。',
  recruit: '青雲宗收徒大典上，林家那個「廢物」林塵，測出了萬中無一的雷靈根！大長老當場收他為親傳。',
  pact: '三年之約！林塵一劍敗沈清歌，只說了一句：「三年前你撕的婚書，今天我還給你。」沈家顏面掃地。',
};

/** What is told of it otherwise. c: who is in it (world/copies.js castOf). */
export const WORD = {
  // twenty days before
  hint: (c) => `青石鎮的人說，${c.his}家少爺的修為，一夜之間沒了。${c.hers}家的管事這兩天進進出出，懷裡都揣著一張紙。二月裡，怕是有熱鬧看。`,
  // the ring, when you had no hand in it
  given: (c) => `有個中州口音的客人，在青石鎮${c.his}家門口站了一整天。走的時候，他右手攏在袖子裡，像是少了一樣東西。`,
  washed: (c) => `青石鎮外的河灘上，${c.his}家少爺撿到一枚黑戒指。他說，是它自己滾到他腳邊的。`,
  empty: (c) => `有個中州口音的客人，兩手空空，在青石鎮${c.his}家門口站了一整天。他見了${c.his}家的少爺，只問了一句話：想不想學打鐵。`,
  // your own line on your page: he says 「好。」, and goes
  walked: (c) => `${c.hers}家要跟${c.his}家退婚，話才說了一半，${c.his}家少爺說了聲「好」，轉身就走了。${c.hers}家的管事站在台階上，到現在還沒有想好下一句。`,
  // …and does not come after three years
  absent: (c) => `三年之約，${c.hers}家演武場外站滿了人，${c.boy}沒有來。${c.girl}等到中午，把劍收了，問底下的人：「那我今天做什麼？」`,
  // no ring
  bare: (c) => `三年之約沒有打成。${c.boy}在坊市的百煉坊當了三年學徒，帶了一把自己打的劍去。${c.girl}收下了，說，比她那把好。`,
  // you walked up to them
  both: (c) => `三年之約，${c.hers}家的台上一個人也沒有。有人看見他們兩個坐在豆花攤上，正在爭豆花該放糖，還是該放鹽。`,
  // 葉孤寒, who said 「你很好。」 the first time
  ye: (c) => `天劍宗的葉孤寒路過青雲宗，看見了${c.boy}。他把手按在劍上，站了一會兒，沒有拔。有人問他怎麼了。他說：「這句話，我說過了。」`,
};

// ── the play as it stands ready in the street, before you have walked up to it (docs 七; who and where: world/people.js) ──

/** Before 林家's gate, in the first year's words and names (copies.js copied: whose they are changes, and letters go). */
export const GATE = {
  steward: {
    calls: ['我家小姐已被青雲宗長老看中，不日便要入宗修行。', '林家少爺修為盡失，這門親事——作罷！', '婚書在此，請諸位鄰里做個見證。'],
    chat: ['「退後些。」管事看著手裡那張紙，「我還沒唸完。」'],
  },
  front: { calls: ['讓一讓，讓一讓。', '這頂轎子，輕。'], chat: ['「輕。」轎夫揉著肩膀，「小姐不說話的時候，轎子特別輕。」'] },
  rear: {
    calls: ['日頭這麼大，還要站多久？', '等唸完就走。'],
    chat: ['「抬過來，再抬回去。」轎夫說，「一樣的錢。」'],
    again: ['「這條路，我頭一回走。」轎夫撓了撓頭，「可是腳認得。」'],
  },
  boy: { calls: ['……'], chat: ['他攥著拳頭，指節發白，沒有看你。'] },
};
/** The chair, if you look at it: she is in there. */
export const CHAIR = '轎簾垂著。簾縫裡伸出兩根手指，把簾子撩開一線，停了一會兒，又放下了。';

/** Three years on, before 沈家's: by how it is going to end (beats4.js pactAs). */
export const YARD = {
  copied: {
    boy: { calls: ['我來了。'], chat: ['「三年。」他說，「一天也沒有多。」'] },
    girl: { calls: ['你來了。'], chat: ['她按著劍，沒有看你。「開始了嗎？」她問。'] },
  },
  // he walked off three years ago
  gone: { girl: { calls: ['……', '他該到了。'], chat: ['「你看見他了沒有？」她問。過了一會兒，又說：「……見了要說什麼，我也想不起來。」'] } },
  // no ring: he has been at a forge
  bare: {
    boy: { calls: ['借過，借過。', '這個沉，小心腳。'], chat: ['他把懷裡的布包換了一隻手。「不是來打架的。」他說。'] },
    girl: { calls: ['你來了。'], chat: ['「他抱著什麼？」她問你，手還按在劍上。'] },
  },
  // you walked up to them: on the bench by the bean curd
  both: {
    boy: { calls: ['放糖。', '誰家的豆花放鹽？'], chat: ['他把碗推過來。「你評評理。」'] },
    girl: { calls: ['放鹽。', '那是你沒吃過。'], chat: ['「放鹽。」她說，「從前沒有人問過我，要放什麼。」'] },
  },
};
YARD.won = YARD.copied;

// ── the end of it (docs 七; the days and the staging: world/twice.js; the card: content/events/copied.js cp_twice) ──

/** What somebody in the street says to you. Twice. */
export const EGG = '我家那隻雞，昨天下了個雙黃蛋。';

/** The street when it stops: one thing in it, by town. */
export const HUSH = {
  qingshi_town: '豆花攤的勺子停在半空，一滴豆花掛在勺沿上，沒有落下去。',
  luoxia_market: '討價還價的兩個人，各伸著三根手指，誰也沒有再往下說。',
  linjiang: '挑擔的停在路中央，兩頭的筐還在晃。',
  wangchao: '補網的老人捏著梭子，線頭在風裡飄。',
};

export const TWICE = {
  // (ta: 他, or 她)
  title: '雙黃蛋',
  // (over the message strip, each time)
  heard: `有人對你說：「${EGG}」`,
  text: (ta) => `你不認識這個人。${ta}說：「${EGG}」你點了點頭，走了過去。\n\n走出幾步，${ta}又說了一遍：「${EGG}」\n\n一個字也沒有變。你回過頭。${ta}自己先愣住了，嘴還張著。\n\n「……我剛才，」${ta}說，「是不是說過這句話？」`,
  says: [
    [() => '「說過。」', (ta) => `「一模一樣？」\n\n「一模一樣。」\n\n${ta}低下頭，扳著手指，算那顆蛋是哪一天下的。`, 'yes'],
    [() => '「沒有。」', (ta) => `「哦。」${ta}說。${ta}沒有走。\n\n「那就怪了。」${ta}摸了摸自己的嘴，「這句話，還是熱的。」`, 'no'],
    [(ta) => `看著${ta}，不說話。`, (ta) => `${ta}看著你的臉，看了一會兒。\n\n「說過。」${ta}自己說，「不只一遍。」`, 'hush'],
  ],
  still: '街上忽然很安靜。',
  think: '每一個人都停了下來，想了一下。',
  // whose voice it is: [the system's, before it knows who it is; 玄微's]
  voice: ['叮——重複語句一則，已略過。\n\n叮——重複語句一則，已略過。\n\n……', '「抄得太多遍了。」玄微說。\n\n過了一會兒，他又說：「紙會薄的。」'],
  // and when they go on
  on: '有人咳了一聲。大家繼續走。',
  // what is said in the street since
  since: [
    '我這兩天說話，說到一半就停下來想：這句，我是不是說過？',
    '隔壁老陳見了我，先愣一下，才打招呼。他說他想換一句。',
    '我娘子說，這句話我說過了。我說，那我換一句。想了半天，還是那一句。',
  ],
};
