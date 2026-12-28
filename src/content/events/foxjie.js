// (3.1) 胡三娘's 雷劫 (docs/3.1重抄做法.md 四). In the spring she tells you, or leaves a note; until the day you can bring her
// something; that night you stand beside her (world/foxfight.js), or look on, or are not there. Afterwards she sits in the
// shrine by day as well, with no tail and no mole — or a white fox does, that does not know you. The rules: world/foxjie.js.

import { flag, met } from '../helpers.js';
import { ago, cnCount, cnNum, dateOf } from '../../core/calendar.js';
import { applyEffects } from '../../core/effects.js';
import { HU, HU_DAY, boltsOf, endFox, fallRest, foxBegins, foxNight, foxTells, foxWaits, huFox, huState, huWhole } from '../../world/foxjie.js';
import { wayOf } from '../../world/beats4.js';

const X = ['fox_shrine'];
const H = (s) => huState(s) || {};
const join = (...parts) => parts.flat().filter(Boolean).join('\n\n');
const has = (s, id) => (s.player.items[id] || 0) > 0;
const set = (more) => (x) => { Object.assign(x.vars.hujie, more); };
/** The rest of the night gone by. */
const toDawn = (s, ctx, report) => applyEffects(s, [['hours', Math.max(1, Math.round((s.tod < 5.5 ? 5.5 : 29.5) - s.tod))]], ctx, report);

/** What the system reads of her line, and it is all there is. */
const LINE = '叮——讀取命簿：「再修行一百年，渡雷劫。」……下文：無。';
/** How many years late it is, for a save that came to it late. */
const lateBy = (s) => dateOf(H(s).day).year - dateOf(HU_DAY).year;

// ── what can be brought her ──

const GIFTS = [
  {
    text: '給她定雷丹。',
    show: (s) => has(s, 'dinglei_pill') && !H(s).pill,
    out: {
      text: '她把丹藥放在舌頭底下，皺起了臉。\n\n「苦。」她說。過了一會兒，她又說：「耳朵裡靜了。」',
      effects: [['item', 'dinglei_pill', -1], set({ pill: true }), ['favor', HU, 6]],
    },
  },
  {
    text: '給她雷擊木。',
    show: (s) => has(s, 'lightning_wood') && !H(s).wood,
    out: {
      text: '她把木頭立在圈子邊上，退後兩步看了看，又往左挪了半尺。\n\n「它挨過一次了。」她說，「再挨一次，應該不會太介意。」',
      effects: [['item', 'lightning_wood', -1], set({ wood: true }), ['favor', HU, 6]],
    },
  },
];
const MEAL = {
  text: '給她一隻燒雞。',
  show: (s) => !H(s).meal,
  need: (s) => (s.player.ls >= 2 ? null : '靈石不足（需 2）'),
  out: {
    text: '她吃得滿手是油，連骨頭都嚼了。\n\n「擋雷用的？」你問。\n\n「擋餓用的。」她說。',
    effects: [['ls', -2], set({ meal: true }), ['favor', HU, 6]],
  },
};

// ── what she talks of while she waits ──

const TALK = [
  () => '「他們家上個月娶媳婦。」她說的是那個獵戶的後人，「我去看了。新娘子跨火盆，裙角差一點燒起來，我吹了一口氣。」\n\n她想了想。\n\n「要是過不了，我就不記得他們是誰了。」',
  () => '「我怕什麼？」她晃著腿，「頂多回去當狐狸。吃得少，睡得多，也不用聽人說話。」\n\n她的腿不晃了。\n\n「就是不認得門牌。」',
  (s) => `「${ago(s, 300)}年裡，雷在我頭上轉過三回。」她說，「轉一轉就走了。像路過的人往門裡看一眼。」\n\n「這一回呢？」\n\n「這一回，」她說，「它敲門了。」`,
  () => '她教你認雲。哪一種是雨，哪一種是雪，哪一種只是路過。\n\n「劫雲不一樣。」她說，「別的雲是走過來的。劫雲，是圍過來的。」',
];

// ── that night ──

/** What the thunder makes of you: how your own page ended. */
const SYSTEM = {
  wash: '叮——劫雷照命簿找人。宿主那一頁是空的，雷找不到你。你站在它和她中間，它就看不見她。',
  keep: '叮——劫雷照命簿找人。宿主那一頁有字，雷也認得你。離它比她近，它就先來找你。',
  self: '叮——劫雷照命簿找人。宿主那一頁，是宿主自己寫的，它沒有讀過這種字。……雷落到半路，會停下來認。',
  su: '叮——劫雷照命簿找人。她那一行後面，多了一張空白的紙。……雷，少了兩道。本系統查不到這張紙是誰添的。',
};
const system = (s) => SYSTEM[wayOf(s)] || SYSTEM.keep;

const NIGHT = [
  {
    text: '「我站在這裡。」',
    out: {
      text: (s) => join(
        s.npcs[HU].met && H(s).knew !== false ? '「那就站著。」她說。' : '她看了你一會兒。\n\n「我叫胡三娘。」她說，「要是等一下我不記得了，你替我記著。」',
        '雲裡亮了一下，沒有聲音。',
      ),
      effects: (s) => [...(s.npcs[HU].met ? [] : [set({ knew: false }), ['meet', HU]]), ['favor', HU, 5], foxBegins],
    },
  },
  {
    text: '「要我做什麼？」',
    show: (s, ctx) => !ctx.asked,
    out: { effects: [(s, ctx) => { ctx.asked = true; }], next: 'how' },
  },
  ...GIFTS.map((g) => ({ ...g, out: { ...g.out, next: 'again' } })),
  {
    text: '在旁邊看著。',
    out: { effects: [(s) => { endFox(s, fallRest(s) > 0 ? 'won' : 'lost', 'watched'); }], goto: 'hl_after' },
  },
  { text: '「等一下。」', out: { text: '「我等你。」她抬頭看了看，「它不等。天亮以前。」', effects: [set({ put: true })] } },
];

const bolts = (s) => cnNum(boltsOf(wayOf(s)).length);

// ── how it went ──

/** So many of them you took on yourself. */
function tookWords(s) {
  const n = H(s).caught || 0;
  const all = boltsOf(wayOf(s)).length;
  if (n >= all) return `「${cnCount(n)}道。」她說，「一道也沒有給我留。」`;
  if (n >= 4) return `「你接了${cnCount(n)}道。」她說，「我數著的。」`;
  if (n >= 1) return `「你接了${cnCount(n)}道。」她說，「疼不疼？」`;
  if ((H(s).lost || 0) + (H(s).led || 0) >= 1) return '「你領著雷滿地跑。」她說，「我活到現在，頭一回看見。」';
  return '「你一道也沒有接。」她說，「可是你在。」';
}

const WON = {
  you: (s) => join(
    '最後一道雷落下去，天忽然就靜了。雲從中間破開，露出半個月亮。',
    '空地燒焦了一大圈。圈子中間那一塊，草還是綠的。胡三娘坐在那裡，低著頭看自己的手，翻過來，又翻過去。',
    tookWords(s),
    '她抬起頭。眼角那顆紅痣，沒有了。',
  ),
  fell: () => join(
    '你醒過來的時候，天邊已經有一線白。你躺在供桌上，身上蓋著一件白衣服，衣服上有一股燒焦的味道。',
    '胡三娘蹲在旁邊看你，頭髮翹起來一撮。',
    '「剩下的，我自己接了。」她說，「你睡得真沉。」',
    '她眼角那顆紅痣，沒有了。',
  ),
  left: () => join(
    '你走出很遠，雷還在背後落。你沒有回頭。後來，雷停了。',
    '天亮以前，風裡有人說話：「跑什麼。又不是劈你。」',
    '路邊站著一個白衣女子，光著腳，衣服燒破了好幾處。她看著你，等你認。眼角那顆紅痣，沒有了。',
  ),
  watched: (s) => join(
    `你站在廟門口，看著雷一道一道落下去。${bolts(s)}道，你數著。`,
    '最後一道落完，過了很久，煙才散。她還坐在那裡。',
    '「看清楚了？」她問。她想站起來，沒有站住，又坐了回去，好像本來就是要坐著的。',
    '眼角那顆紅痣，沒有了。',
  ),
};
const LOST = {
  you: () => join(
    '雷落下去，圈子中間的人影晃了一下。',
    '煙散了。白衣服還在，攤在地上，是空的。底下有東西動了動，鑽出來一隻白狐。',
    '牠看了你一眼。那一眼裡沒有你。',
    '牠繞過你，走進廟裡，跳上供桌，在她從前坐的地方趴下了。',
  ),
  fell: () => join(
    '你醒過來的時候，天已經亮了。雷早就停了，草地燒成一片黑。',
    '圈子中間有一件白衣服，攤在地上，是空的。',
    '你走進廟裡。供桌上蹲著一隻白狐。牠看見你，往後退了一步。',
  ),
  left: (s) => join(
    '你走出很遠，雷還在背後落。後來，它停了。',
    `你數了數。沒有${bolts(s)}道。`,
    '天亮以後你回去看。空地上有一件白衣服，是空的。供桌上蹲著一隻白狐，牠看著你，像看一個走進廟裡躲雨的人。',
  ),
  watched: (s) => join(
    `你站在廟門口，看著雷一道一道落下去。到第${cnNum(Math.max(1, H(s).at || 1))}道，圈子中間的人影晃了一下。`,
    '後面的雷沒有再落。它找的那個人，不在了。',
    '煙散了，白衣服攤在地上，是空的。一隻白狐從底下鑽出來，從你腳邊走過去，沒有抬頭。',
  ),
};

/** What it leaves you with. */
function leaves(s) {
  const { end, how } = H(s);
  if (end === 'won') {
    if (how === 'you') return [['favor', HU, 25], ['insight', 3], ['mind', 8], ['item', 'lightning_wood', 2], ['sysexp', 40], ['log', '在狐仙廟前守著胡三娘渡過了雷劫']];
    if (how === 'fell') return [toDawn, ['favor', HU, 20], ['insight', 2], ['mind', 5], ['sysexp', 25], ['log', '替胡三娘接雷，接到昏了過去。她渡過去了']];
    if (how === 'left') return [['favor', HU, -5], ['mind', -3], ['log', '胡三娘的雷劫，你走到一半']];
    return [['favor', HU, 3], ['insight', 1], ['log', '看著胡三娘渡過了雷劫']];
  }
  if (how === 'you') return [['insight', 2], ['mind', -5], ['sysexp', 20], ['log', '胡三娘沒有渡過雷劫。她變回了一隻白狐']];
  if (how === 'fell') return [toDawn, ['insight', 1], ['mind', -5], ['sysexp', 15], ['log', '胡三娘沒有渡過雷劫。她變回了一隻白狐']];
  return [['mind', how === 'left' ? -8 : -5], ['log', '胡三娘沒有渡過雷劫。她變回了一隻白狐']];
}

const won = (s) => H(s).end === 'won';

/** (the mole: whose blood it was) */
const MOLE = join(
  '她摸了摸眼角。',
  '「不是痣。」她說，「是血。那個獵戶掰開獸夾的時候，劃破了手，滴在我臉上。後來我學會變成人，怎麼洗都洗不掉。」',
  '她把手指湊到鼻子底下聞了聞，什麼也沒有。',
  '「雷把它帶走了。」她說，「也好。我欠他的，它替我收了。」',
);

// ── through it: what there is to be seen of her, and what she has to say ──

const SEEN = [
  () => '胡三娘坐在門檻上曬太陽。白天，在門檻上。過路的人朝她點了點頭，她也點了點頭，點完了，自己笑了半天。',
  () => '供桌上沒有人。胡三娘站在廟後面，對著一面銅鏡看自己的背後，轉過來，又轉過去。\n\n「還是不習慣。」她說，「坐下的時候，總要先挪一挪。」',
  () => '胡三娘從鎮上回來，手裡提著一塊豆花，用荷葉包著。\n\n「我付了錢的。」你還沒有問，她就說。',
  () => '狐仙像的臉被重新畫過了，畫得不太像。胡三娘坐在底下，手指頭上沾著顏料。\n\n「照著鏡子畫的。」她說。',
  () => '胡三娘在廟門口跟一個小孩下棋，用石子和核桃。她輸了，不肯認。小孩說狐仙也耍賴。\n\n「我不是狐仙。」她說，「我是這裡看門的。」',
];
const TOLD = [
  () => '「過了雷劫，天會問你一句話。」她說。\n\n「問什麼？」\n\n「問我叫什麼。我說，胡三娘。它等了一會兒，像在翻書。然後就走了。」',
  () => '「那家人有一個小的，七歲，會看腳印。」她說，「前天在廟後頭，順著我的腳印找過來，抬頭一看是個人，愣在那裡。」\n\n「你怎麼說？」\n\n「我說，你爺爺的爺爺的爺爺，也愣過這麼一回。」',
  (s) => `「我從前看過別人渡劫。」她說，「${flag(s, 'hu_story_crack') ? '就是那一個，天上裂開一道縫的。' : '飛升的那種。'}他前面，沒有人站著。」\n\n她把一顆花生剝開，一半給了你。`,
  () => '「冷。」她說，「四季的那種。以前有毛，不知道你們冬天是怎麼過的。」\n\n她身上披著一件你沒見過的棉襖，袖子太長了。\n\n「他們家給的。」她說，「我說我是新來的。」',
];

// ── a white fox ──

/** How it takes your coming in, by how often it has been fed. */
const FOX = [
  () => '供桌上蹲著一隻白狐。你一進門，牠就站了起來，背上的毛豎著，不叫，也不走。\n\n牠身後是狐仙像。牠擋在前面。',
  () => '白狐蹲在供桌上。你進門的時候，牠往後退了半步，沒有再退。',
  () => '白狐趴在供桌上。牠抬起頭看了你一眼，又把頭放下了。尾巴尖動了動。',
  () => '白狐坐在門檻裡面，像在等什麼。牠先看你的手，再看你的臉。',
  () => '白狐坐在門檻外面。你往裡走，牠跟在後頭，你走一步，牠走一步。',
  () => '你在供桌前坐下。過了很久，有個東西靠在你的腿上，是暖的。你沒有低頭看。',
  () => '廟裡是空的。你等到半夜，白狐才從鎮上那邊回來，身上有別人家炊煙的味道。\n\n牠還是去看了。牠不記得為什麼。',
];
const foxText = (s) => {
  const n = H(s).fed || 0;
  if (n < 5) return FOX[n](s);
  return FOX[5 + (n % 2)](s);
};
const fedLately = (s) => H(s).fedDay != null && s.day - H(s).fedDay < 20;

const TALKED = [
  '「三娘。」你叫了一聲。\n\n牠的耳朵轉了一下。不是因為這兩個字，是因為有聲音。',
  '你跟牠說了一會兒話。說你去過哪裡，那邊的人吃什麼。說到雞的時候，牠看了你一眼。',
  '你把那個獵戶的事講給牠聽。這是她從前講給你聽的。你講錯了一個地方，停下來想了想，牠打了個呵欠。',
];
const PAW = (s) => (flag(s, 'freed_fox')
  ? '「三娘。」\n\n牠走過來，低頭聞了聞你的手，在手背那道舊疤上停了很久。然後牠把一隻前爪放了上去。'
  : '「三娘。」\n\n牠看著你，看了很久。然後把一隻前爪放在你的膝蓋上，像是在試一塊石頭穩不穩。');

export default [
  {
    id: 'hl_tell',
    trigger: 'visit',
    npc: HU,
    nodes: X,
    priority: 55,
    cond: foxTells,
    title: '胡三娘',
    steps: {
      start: {
        effects: [set({ told: 'visit' })],
        text: (s) => join(
          H(s).back ? '狐仙廟的燈又亮了。你走到門口，供桌上沒有人。' : '狐仙廟的燈亮著，供桌上卻沒有人。',
          '胡三娘站在廟前的空地上，光著腳，抬著頭。天上連一片雲都沒有。',
          H(s).back ? '「我回來了。」她說，「走到哪裡它都找得到。不如在自己家裡。」' : null,
          `「${lateBy(s) > 0 ? '今年' : ''}九月初九，入夜。」她說，「雷會落在這裡。」`,
          '她用腳尖在草地上畫了一個圈，剛好夠一個人坐下。',
        ),
        choices: [{ text: '「什麼雷？」', out: { next: 'why' } }],
      },
      why: {
        text: (s) => join(
          '「我的。」她說，「妖修到這個年頭，天要來收一次賬。過了，這副樣子就是我的，誰也剝不走。過不了——」',
          '她想了想。',
          '「過不了，就還是一隻狐狸。不認得人，不認得字。雞倒還是會偷。」',
          lateBy(s) > 0 ? `「其實早該來了，遲了${cnCount(lateBy(s))}年。」她說，「大概是抄的人，抄漏了一行。」` : null,
          LINE,
          '「它寫到雷，就沒有了，是不是？」她像是聽得見，「我聞得出來。沒寫，就是沒有。」',
          '她看了你一眼，眼角那顆紅痣動了動。「你不一樣。你身上那股味道，它寫不下來。」',
        ),
        choices: [
          { text: '「九月初九，我來。」', out: { text: (s) => `「人類的保證，我聽過很多次。」她說。這句話她從前說過，那一次是笑著說的。\n\n「入夜。」她說，「別空著手。帶隻燒雞。」${flag(s, 'fox_promise') ? '\n\n過了一會兒，她又說：「你上一回保證的，倒是算數。」' : ''}`, effects: [set({ word: true }), ['favor', HU, 5]] } },
          { text: '「要準備什麼？」', out: { text: '「定雷丹。雷擊木。」她扳著手指頭，「再一隻燒雞。」\n\n「燒雞也擋雷？」\n\n「不擋。」她說，「我餓。」', effects: [['favor', HU, 3]] } },
          { text: '「那一天，我不一定在。」', out: { text: '「我知道。」她說，「那就照它寫的來。」\n\n她用腳把草地上那個圈抹掉了。過了一會兒，又畫了一個。' } },
        ],
      },
    },
  },

  {
    id: 'hl_note',
    trigger: 'scheduled',
    title: '一根狐毛',
    cond: (s) => !!H(s).day && !H(s).told && !H(s).end && s.day <= H(s).day,
    steps: {
      start: {
        effects: [set({ told: 'note' })],
        text: (s) => join(
          '你的行囊裡多了一張字條，摺得很小，用一根白色的狐毛綁著。你不知道是什麼時候放進來的。',
          [
            H(s).back ? '「我回來了，在廟裡。' : '「',
            lateBy(s) > 0 ? '該來的雷，遲了幾年。' : '',
            '九月初九，入夜，雷會落在廟前。我的雷。',
          ].join(''),
          '「你要是有空。',
          '「——三娘」',
          '背面還有一行，字小得多：「有定雷丹、雷擊木，就帶來。燒雞一定要帶。」',
          LINE,
        ),
        choices: [
          { text: '把字條收好。', out: { effects: [['log', '胡三娘留了字條：九月初九，入夜，狐仙廟']] } },
          { text: '把那根狐毛也收好。', out: { text: '狐毛在你手心裡動了一下，像是有風。', effects: [['favor', HU, 2], ['log', '胡三娘留了字條：九月初九，入夜，狐仙廟']] } },
        ],
      },
    },
  },

  {
    id: 'hl_bring',
    trigger: 'visit',
    npc: HU,
    nodes: X,
    priority: 55,
    cond: foxWaits,
    title: '胡三娘',
    text: (s) => {
      const left = H(s).day - s.day;
      const when = left > 1 ? `「還有${cnCount(left)}天。」` : left === 1 ? '「明天。」' : '「今天。」';
      return join(
        H(s).meal || H(s).pill || H(s).wood ? '胡三娘坐在廟前那個圈子裡，試坐了一會兒，又站起來，把圈子往左挪了一點。' : '胡三娘坐在供桌上，面前擺著一排花生，剝一顆，往左邊放一顆。她在數日子。',
        `${when}她說。`,
      );
    },
    choices: [
      ...GIFTS,
      MEAL,
      {
        text: '陪她坐一會兒。',
        out: {
          text: (s) => TALK[(H(s).talked || 0) % TALK.length](s),
          before: true,
          effects: [(s) => { s.vars.hujie.talked = (s.vars.hujie.talked || 0) + 1; }],
        },
      },
      { text: '說點別的。', other: true, out: {} },
      { text: '「我先走了。」', out: {} },
    ],
  },

  {
    id: 'hl_night',
    trigger: 'visit',
    npc: HU,
    nodes: X,
    priority: 60,
    cond: (s) => foxNight(s) && !H(s).on,
    title: '九月初九',
    steps: {
      start: {
        text: (s) => join(
          met(s, HU)
            ? '雲從四面圍過來，在狐仙廟頂上打轉，一圈壓著一圈。\n\n胡三娘坐在廟前的空地上，光著腳，白色的尾巴也不收了，圈在身邊。'
            : '雲從四面圍過來，在一座破廟頂上打轉，一圈壓著一圈。\n\n廟前的空地上坐著一個白衣女子，光著腳，身邊圈著一條白色的尾巴。她眼角有一顆紅痣。',
          met(s, HU) ? (H(s).word ? '「來了。」她說。她沒有睜眼，嘴角動了一下。' : '「你來了。」她睜開一隻眼睛。') : '「過路的，」她沒有睜眼，「這裡等一下要落雷。你站遠一點。」',
          system(s),
        ),
        choices: NIGHT,
      },
      again: { text: () => '雲又壓低了一點。她把手放在膝蓋上，坐直了。', choices: NIGHT },
      how: {
        text: (s) => join(
          `「雷有${bolts(s)}道，分三重。它一圈一圈地爬過來，爬到我這裡，就落。」她說，「你站進圈裡，替我接。用身子，用護體，隨你。你接下來的，不算在我頭上。」`,
          '「接不住就讓開。」她又說，「我不怪你。我也不是白活的。」',
          {
            wash: '叮——補充：雷看不見宿主。站在它和她中間，離她遠一點，它就會停在你面前，找不到路。',
            keep: '叮——補充：雷會追著宿主走。離它近一點，把它領開；它落下來之前，讓到圈外。',
            self: '叮——補充：雷停下來認字的時候，力道只有一半。那個時候站進圈裡。',
            su: '叮——補充：少了兩道，剩下的，每一道都重一點。',
          }[wayOf(s)] || '叮——補充：雷會追著宿主走。離它近一點，把它領開；它落下來之前，讓到圈外。',
        ),
        choices: NIGHT,
      },
    },
  },

  {
    id: 'hl_shun',
    trigger: 'scheduled',
    title: '九月初九',
    text: (s) => join(
      '雲在狐仙廟頂上打轉。廟前的空地上，坐著一個白色的人影。',
      '你再走一步，一團藍火落在你腳前，在草地上燒出一條線。',
      flag(s, 'fox_betrayed') ? '「你指過一次路，收了五十塊。」她沒有回頭，「這一回，不用你指。」' : '「上一回你進這座廟，是拔著劍進來的。」她沒有回頭，「就站在那裡。」',
    ),
    choices: [
      { text: '站在線外面。', out: { text: '雷落了半夜。你站在線外面，一步也沒有動。\n\n天亮以前，雷停了。她從焦土裡站起來，晃了晃，拍掉袖子上的灰，往南走了。\n\n她一次也沒有回頭。', effects: [alone, ['mind', -3], ['log', '胡三娘一個人渡過了雷劫。她沒有讓你靠近']] } },
      { text: '退開。', out: { text: '你往回走。雷在你背後落了半夜。\n\n天亮以前，雷停了。', effects: [alone] } },
    ],
  },

  {
    id: 'hl_after',
    trigger: 'scheduled',
    title: (s) => (won(s) ? '雲開了' : '一件白衣服'),
    steps: {
      start: {
        effects: [(s, ctx, report) => applyEffects(s, leaves(s), ctx, report)],
        text: (s) => (won(s) ? WON : LOST)[H(s).how]?.(s) || (won(s) ? WON : LOST).watched(s),
        choices: [
          { text: '「你的尾巴呢？」', show: won, out: { text: '她回頭看了看自己身後，愣住了。\n\n「沒了。」她說。\n\n過了一會兒，她又說：「有點冷。」', next: 'end' } },
          { text: '「你的痣不見了。」', show: won, out: { text: MOLE, effects: [['flag', 'hu_mole']], next: 'end' } },
          { text: '「三娘？」', show: (s) => !won(s), out: { text: '白狐的耳朵轉了一下。不是因為這兩個字，是因為有聲音。' } },
          { text: '把那件白衣服收好。', show: (s) => !won(s), out: { text: '你把衣服疊好，放在供桌底下。\n\n白狐看著你做完，從供桌上跳下來，在衣服上轉了一圈，趴下了。牠把臉埋進袖子裡，很快就睡著了。', effects: [set({ dress: true }), ['mind', 3]] } },
          { text: '走開。', show: (s) => !won(s), out: {} },
        ],
      },
      end: {
        text: (s) => join(
          H(s).how === 'you' || H(s).how === 'fell' ? `「${ago(s, 300)}年了，」她說，「第一個放了我一條生路，第二個替我擋雷。」` : '天慢慢亮了。',
          H(s).how === 'you' || H(s).how === 'fell' ? '「都是你們人。」她搖搖頭，像是在說一件很麻煩的事。' : '她在門檻上坐下，看著太陽從鎮子那邊升起來。白天的太陽，照在她臉上。',
        ),
        choices: [{ text: (s) => (s.tod >= 5 && s.tod < 12 ? '跟她一起看太陽。' : '陪她坐到天亮。'), out: { text: '太陽從鎮子那邊升起來。她把手伸出去，在光裡翻了翻。\n\n「往後，」她說，「白天也可以來找我了。」', effects: [(s, ctx, report) => (s.tod >= 5 && s.tod < 12 ? null : toDawn(s, ctx, report))] } }],
      },
    },
  },

  {
    id: 'hl_visit',
    trigger: 'visit',
    npc: HU,
    nodes: X,
    cooldown: 50,
    cond: huWhole,
    title: '胡三娘',
    text: (s) => SEEN[Math.floor(s.day / 50) % SEEN.length](s),
    choices: [
      { text: '「過得慣嗎？」', out: { text: (s) => TOLD[Math.floor(s.day / 50) % TOLD.length](s), effects: [['favor', HU, 2], ['mind', 1]] } },
      { text: '「你眼角那顆痣……」', show: (s) => !flag(s, 'hu_mole'), out: { text: MOLE, effects: [['flag', 'hu_mole'], ['favor', HU, 3]] } },
      { text: '帶一隻燒雞給她。', need: (s) => (s.player.ls >= 2 ? null : '靈石不足（需 2）'), out: { text: '她吃得滿手是油，吃完了，下意識地往身後擦。\n\n什麼也沒有擦到。她看著自己的手，嘆了口氣，去打水了。', effects: [['ls', -2], ['favor', HU, 6]] } },
    ],
  },

  {
    id: 'hl_fox',
    trigger: 'explore',
    poi: 'hu_fox',
    nodes: X,
    cond: huFox,
    title: '白狐',
    text: foxText,
    choices: [
      {
        text: '放下一隻燒雞。',
        show: (s) => !fedLately(s),
        need: (s) => (s.player.ls >= 2 ? null : '靈石不足（需 2）'),
        out: {
          before: true,
          text: (s) => ((H(s).fed || 0) === 0 ? '牠等你退到門外，才過去聞了聞。牠叼起燒雞，跳回供桌上，背對著你吃完了。' : (H(s).fed || 0) < 4 ? '牠當著你的面吃完了，把骨頭一根一根排在供桌邊上。' : '牠把燒雞撕成兩半，叼起一半，放在你腳前。'),
          effects: [['ls', -2], (s) => { Object.assign(s.vars.hujie, { fed: (s.vars.hujie.fed || 0) + 1, fedDay: s.day }); }, ['mind', 1]],
        },
      },
      {
        text: '跟牠說話。',
        out: {
          before: true,
          text: (s) => ((H(s).fed || 0) >= 5 && !H(s).paw ? PAW(s) : TALKED[(H(s).sat || 0) % TALKED.length]),
          effects: [(s) => {
            const h = s.vars.hujie;
            if ((h.fed || 0) >= 5 && !h.paw) h.paw = true;
            else h.sat = (h.sat || 0) + 1;
          }],
        },
      },
      { text: '讓牠守著。', out: {} },
    ],
  },
];

/** She gets through it alone, and that is the last you see of her. */
function alone(s) {
  if (!H(s).end) endFox(s, 'won', 'enemy');
}
