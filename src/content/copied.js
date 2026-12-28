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
