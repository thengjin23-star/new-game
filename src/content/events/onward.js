// (3.1) Those who live on, a life later (world/onward.js): 沈清歌 on the steps of 青雲宗, with a carrying pole; 蘇清瑤 in the
// teahouse she once waited in, and the stories nobody can guess the end of; and before that by the sea, counting the days
// that were not like any other.
import { dayAt } from '../../core/calendar.js';
import { ELDER_DAY } from '../../world/onward.js';
import { alive, flag, met, needLs, variant } from '../helpers.js';
import { askGirl } from './copied.js';
import { askToStay } from './fan.js';

const once = (mark, fx = []) => [['flag', mark], ...fx];

// ── 沈清歌 ──

const elder = (s) => s.day >= ELDER_DAY;
/** She made up her mind by the locust tree, and was let in at the inner gate. */
const inner = (s) => flag(s, 'shen_zhuji');

function shenSees(s, ctx) {
  if (!elder(s)) {
    if (ctx.first) {
      return `山門外的石階上，一排外門弟子挑著水往上走。走在最後的是一個女子，${inner(s) ? '穿著內門的衣裳，肩上也擱著一根扁擔。內門的人，本來不用挑水。' : '肩上的扁擔磨得發亮。'}\n\n她看見你，把兩隻桶放下，一滴也沒有灑。\n\n${ctx.knew ? '「是你。」沈清歌說。' : '「不收外人。」她說，「要上山，等十年一回。」她停了一下，「我姓沈。沈清歌。」'}`;
    }
    return variant(s, [
      '沈清歌挑著一擔水從你身邊走過去。走上十幾級，她把桶放下，又走了回來。\n\n「說。」她說，「我還有六擔。」',
      '沈清歌坐在石階上，拿炭在一塊瓦片上畫正字。扁擔橫在膝頭。\n\n「第四十擔。」她說。',
      '沈清歌站在石階拐角，看著底下的路。桶是滿的，水面上一絲紋都沒有。',
    ], 41);
  }
  if (ctx.first) {
    return `山門外的石階上，一排外門弟子挑著水往上走。石階邊站著一個女子，長老的衣裳，袖口磨白了。\n\n有一個弟子的桶晃得厲害。她沒有出聲，伸出一根手指，把他肩上的扁擔往後撥了半寸。桶不晃了。\n\n她回過頭，看見了你。\n\n${
      ctx.knew ? '「是你。」沈清歌說，「你一點也沒有變。」她想了想，「這句話，如今也常有人對我說。」' : '「不收外人。」她說，「要上山，等十年一回。」她看了看你，又看了一眼，「不對。你不用上山。」她抱了抱拳，「外門長老，沈清歌。」'
    }`;
  }
  return variant(s, [
    '沈清歌站在石階上，看底下的弟子挑水。\n\n「那一個。」她朝隊伍裡抬了抬下巴，「他以為我沒看見他換了小桶。」',
    '沈清歌在罰一個弟子抄門規，抄完一遍，要他自己圈出寫得最好的那一個字。\n\n「有用嗎？」你問。\n\n「抄到第三遍，他就開始想把字寫好了。」她說。',
    '沈清歌坐在石階上，膝頭攤著外門的名冊。她用指甲在一個名字底下劃了一道。\n\n「這個，三年沒有回過家。」她說，「叫他回去一趟。」',
  ], 41);
}

const LIN = (s) => {
  const lin = s.npcs.lin_chen;
  if (!lin.alive) return lin.nightTorn ? '「林塵？」她把這兩個字唸了一遍，像唸一個生字，「我應該認得他，是不是？」\n\n她按著胸口，站了一會兒。' : `「${flag(s, 'shen_letter_given') ? '那封信送到了，他看了，還是去了' : '我寫過一封信'}。」她說。\n\n她沒有再往下說。底下的弟子挑著水，一個一個從她面前過去。`;
  if (flag(s, 'shen_letter_given') && flag(s, 'lin_warned')) return '「聽說他在中州。」她說，「聽說沒有喝那杯茶。」\n\n「你不去看看他？」\n\n「信送到了。」沈清歌說，「信上寫的，就是全部了。」';
  if (flag(s, 'shen_letter_late')) return '「他在中州。」她說，「我給他寫過一封信，走了三年。」\n\n「後來呢？」\n\n「後來我教弟子寫信，第一句就教：把日子寫上。」';
  return '「他在中州。」她說，「我知道的，跟你知道的一樣多。」\n\n她想了想：「他要是問起，就說我在挑水。」';
};

const SHEN = {
  id: 'shen_elder',
  trigger: 'visit',
  npc: 'shen_qingge',
  nodes: ['qingyun_sect'],
  cond: (s) => s.npcs.shen_qingge?.alive && flag(s, 'shen_gone_up'),
  title: '沈清歌',
  steps: {
    start: {
      effects: [(s, ctx) => { ctx.knew = !!s.npcs.shen_qingge.met; ctx.first = !flag(s, elder(s) ? 'shen_elder_met' : 'shen_up_met'); }, ['meet', 'shen_qingge'], (s) => { s.flags[elder(s) ? 'shen_elder_met' : 'shen_up_met'] = true; }],
      text: shenSees,
      choices: [
        {
          text: '「怎麼是你在挑水？」',
          show: (s) => !elder(s) && !flag(s, 'shen_asked_water'),
          out: {
            text: (s) => `「築基的人，也要喝水。」她說。\n\n「不是有雜役嗎？」\n\n「我爹也這麼說。」她把扁擔換了一個肩，「他說，沈家的女兒，一輩子不用挑水。」\n\n她往上走了兩級。\n\n「他說錯了。」${inner(s) ? '她說，「錯得真好。」' : ''}`,
            effects: once('shen_asked_water', [['favor', 'shen_qingge', 3], ['mind', 1]]),
          },
        },
        {
          text: '「長老，是怎麼當上的？」',
          show: (s) => elder(s) && !flag(s, 'shen_asked_elder'),
          out: {
            text: (s) => `「沒有怎麼。」她說，「${inner(s) ? '內門住了十年，我自己下來的。上面的人眼睛都看著天，外門沒有人肯教。' : ''}掃了七年地，抄了九年書，守了十一年山門。有一天他們開會，說外門缺一個長老，問誰願意。沒有人說話，我就舉了手。」\n\n「沒有天象？」\n\n「沒有。」沈清歌說，「那天下小雨，飯堂蒸的是蘿蔔。」`,
            effects: once('shen_asked_elder', [['favor', 'shen_qingge', 4], ['mind', 2], ['insight', 1], ['sysexp', 6], ['log', '沈清歌當上青雲宗外門長老的那天，下小雨，飯堂蒸的是蘿蔔']]),
          },
        },
        {
          text: '「那張婚書，你後悔過嗎？」',
          show: (s) => !flag(s, 'shen_asked_regret') && (flag(s, 'lin_breakup_seen') || flag(s, 'shen_talked') || flag(s, 'pact_seen')),
          out: {
            text: '她想了很久，久到挑水的弟子偷偷停了下來。她看過去一眼，他們又都走起來了。\n\n「撕婚書，不後悔。」她說，「那天說的話，後悔。」\n\n「哪一句？」\n\n「每一句。」沈清歌說，「那些話說出口的時候，我覺得不像是我說的。太順了，像背過。」\n\n她把扁擔在肩上放平。\n\n「我這輩子說話都不順。」她說，「就那一天，順得很。」',
            effects: once('shen_asked_regret', [['favor', 'shen_qingge', 4], ['mind', 2], ['insight', 1], ['sysexp', 8], ['log', '沈清歌說，退婚那天的話太順了，像背過']]),
          },
        },
        {
          text: '「林塵……」',
          show: (s) => met(s, 'lin_chen') && !flag(s, 'shen_asked_lin'),
          out: { text: LIN, effects: once('shen_asked_lin', [['favor', 'shen_qingge', 2], ['mind', 1]]) },
        },
        // (3.1) the girl she took, the day it was all played again
        { ...askGirl, show: (s) => elder(s) && askGirl.show(s) },
        {
          text: '替她挑一擔水上去。',
          show: (s) => !elder(s),
          out: { text: '你挑起那一擔，走到山門口，桶裡剩了一半。\n\n她往桶裡看了一眼：「灑了。」\n\n「下回。」你說。\n\n「下回。」她說。', effects: [['favor', 'shen_qingge', 2], ['mind', 1]] },
        },
        {
          text: '看她教一會兒。',
          show: elder,
          out: {
            text: (s) => variant(s, [
              '她教得很慢。一招「推窗望月」，她讓弟子推了一個下午的窗。到了傍晚，有一個弟子忽然停下來，說：「長老，月亮出來了。」\n\n「嗯。」她說，「那就是這一招。」',
              '一個弟子問她，沒有天賦怎麼辦。她想了想，說：「那就起早一點。」\n\n「還是不行呢？」\n\n「那就跟我一樣了。」沈清歌說，「你看，也不怎麼樣。」',
              '她不說話，只是走來走去，把這個的手腕抬高一點，把那個的肩膀按低一點。一整排人練下來，劍尖齊得像一條線。\n\n她站到隊伍後頭，自己也跟著練了一遍。',
            ], 43),
            effects: [['favor', 'shen_qingge', 2], ['insight', 1]],
          },
        },
        { text: '走了。', out: {} },
      ],
    },
  },
};

// ── 蘇清瑤's teahouse ──

/**
 * What she tells: up to the last thing but one; what people guess comes next; and what did. (when: only then; the last of
 * them is her own.) None of the guesses is ever right, and no end is there to teach anybody anything.
 */
export const TALES = [
  {
    id: 'umbrella',
    text: '「從前有個賣傘的，一輩子盼下雨。有一年大旱，一百天沒有一滴水，他家的米缸見了底。第一百零一天，他走進廟裡，跪下來，看著菩薩。看了很久，他開了口。」',
    ask: '「你猜，他求了什麼？」',
    guess: ['「求一場大雨。」', '「求一場小雨，夠賣傘就好。」', '「什麼也沒有求。」'],
    end: '「他說，您換一隻手舉吧。」蘇清瑤說，「菩薩那隻手舉了一百天了，他看著都痠。」\n\n「後來下雨了沒有？」\n\n「下了。」她說，「跟他沒有關係。」',
  },
  {
    id: 'duel',
    text: '「有兩個劍客，約了三十年以後，在一座山頂上決鬥。三十年裡，一個天天練劍，一個天天喝酒。到了那一天，兩個人都上了山。雪下得很大。」',
    ask: '「你猜，誰贏了？」',
    guess: ['「練劍的贏了。」', '「喝酒的贏了。」', '「誰也沒有活著下來。」'],
    end: '「他們沒有認出來。」她說，「三十年，都老了。一個以為對方是砍柴的，一個以為對方是採藥的，還擠在一塊石頭底下躲雪。等到天黑，兩個人都說，那個人沒有來，都覺得是自己贏了。」\n\n她想了想，又說：「下山的時候，還分了一個饅頭。」',
  },
  {
    id: 'map',
    text: '「有個人在路邊撿到一張藏寶圖。他賣了牛，賣了屋，照著圖走了六年，翻了九座山。畫叉的地方是一間舊屋子，後院有一棵棗樹。他在樹底下挖，挖了一天，挖到一個罈子。」',
    ask: '「你猜，罈子裡是什麼？」',
    guess: ['「金子。」', '「什麼也沒有。」', '「另一張圖。」'],
    end: '「一張條子。」她說，「上頭寫著：回來了就好，鍋裡有飯。」\n\n她喝了一口茶。\n\n「那是一個當爹的畫了，寄給兒子的。兒子沒有拆，扔在路邊了。」\n\n「撿到的那個人呢？」\n\n「他進屋去，把飯吃了。」蘇清瑤說，「老人家眼睛不好，沒有看出來。」',
  },
  {
    id: 'fortune',
    text: '「有個算命的，算什麼都準。他給自己算了一卦：某年某月某日，要死在一棵樹底下。他就搬到沙漠裡去住，方圓百里，一棵樹也沒有。到了那一天——」',
    ask: '「你猜，怎麼了？」',
    guess: ['「沙漠裡長出了一棵樹。」', '「有人給他送來一口木頭棺材。」', '「他在牆上畫了一棵樹。」'],
    end: '「到了那一天，他想起來，自己還欠客棧三文錢。」她說，「來回一百里。客棧門口有一棵樹，他在底下歇了半個時辰，誇它長得好，又走回去了。」\n\n「他不是要死在樹底下嗎？」\n\n「他忘了。」蘇清瑤說，「他光惦記著那三文錢。」',
  },
  {
    id: 'bird',
    text: '「有個皇帝，養了一隻會說話的鳥。每天早上，那隻鳥都跟他說：『你會後悔的。』他換了四個籠子，殺了三個養鳥的，鳥說的還是那一句。到了臨死那天，他把籠子打開，問牠：『朕到底後悔什麼？』」',
    ask: '「你猜，那隻鳥說什麼？」',
    guess: ['「後悔當了皇帝。」', '「後悔殺了那三個人。」', '「牠沒有說話，飛走了。」'],
    end: '「牠說，吃飯了。」蘇清瑤說。\n\n茶樓裡靜了一會兒。\n\n「牠只會兩句。」她說，「另外那一句，從來沒有人問過。」',
  },
  {
    id: 'bridge',
    text: '「打仗的時候，有個小兵守一座橋。將軍跟他說，對面的人不走，你就不准走。後來仗打完了，沒有人記得去告訴他。那座橋上一年到頭都是霧，對面有個影子，一動也不動，他看了四十年。有一天早上，霧散了。」',
    ask: '「你猜，對面是什麼？」',
    guess: ['「一塊石頭。」', '「那個將軍。」', '「什麼人也沒有。」'],
    end: '「是一個老兵，也在看他。」她說，「那一邊的將軍，說的是同一句話。」\n\n她把醒木擺正。\n\n「那天中午，他們一起吃的飯。還是隔著橋，一人坐一頭。四十年，坐慣了。」',
  },
  {
    id: 'teller',
    when: (s) => !alive(s, 'qian_banxian'),
    text: '「有個說書的，說了四十年的書，每一回說到最要緊的地方，就說：『欲知後事如何，且聽下回分解。』他病得起不來的那天，茶樓裡的人連人帶床把他抬到台上，要他把最後一回說完。他睜開眼睛，開了口。」',
    ask: '「你猜，他說了什麼？」',
    guess: ['「把結局說完了。」', '「說沒有下回了。」', '「說且聽下回分解。」'],
    end: '「他說，今天的茶錢，收了沒有？」\n\n幾個老茶客笑了起來。蘇清瑤也笑了一下，往台上那張空椅子看了一眼。\n\n「收了。」她說。',
  },
  {
    id: 'own',
    text: '「有個女子，活過一次。死了以後，又回到十年以前。哪天下雨，誰會贏，誰會死，她都知道。她救了幾個人，也沒有救成幾個人。到了上一世她死的那一天，她坐在一個很高的地方，等著。天亮了。」',
    ask: '「你猜，後來怎麼了？」',
    guess: ['「她又回到了十年以前。」', '「她成了天下第一。」', '「她還是死了。」'],
    end: '「她餓了。」蘇清瑤說，「她下了樓，吃了一碗麵。」\n\n「後來呢？」\n\n「後來就不知道了。」她把醒木放下，給你添了茶，「這一段，我最喜歡的，就是後來。」',
  },
];

const told = (s) => (s.vars.su_told ||= []);
const nextTale = (s) => TALES.find((t) => !told(s).includes(t.id) && (!t.when || t.when(s)));
const doneToday = (s) => s.vars.su_tale_day === s.day;
/** (she sits you down to hear one: which, is kept while it is being told) */
const telling = (s, ctx) => TALES.find((t) => t.id === ctx.tale) || TALES[0];
const foe = (s) => flag(s, 'su_enemy');

function guessed(k) {
  return {
    text: (s, ctx) => telling(s, ctx).guess[k],
    out: {
      before: true,
      text: (s, ctx) => telling(s, ctx).end,
      effects: (s, ctx) => [
        (x) => {
          told(x).push(ctx.tale);
          x.vars.su_tale_day = x.day;
          if (ctx.tale === 'own') x.flags.su_told_all = true;
        },
        ['favor', 'su_qingyao', 3], ['mind', 2], ['insight', 1], ['sysexp', 6],
        ...(ctx.tale === 'own' ? [['log', '蘇清瑤把她自己的那一段也說了：她最喜歡的，是後來']] : told(s).length ? [] : [['log', '在蘇清瑤的茶樓，聽了一段猜不到結局的書']]),
      ],
    },
  };
}

function suSees(s, ctx) {
  if (ctx.first) {
    const door = '茶樓門口站著一個白衣女子，袖子用帶子紮了起來，手裡拿著一塊抹布。\n\n';
    if (!ctx.knew) return `${door}「生面孔。」她打量了你一下，「先說好，我這裡的書，結局你猜不到的。」\n\n「你怎麼知道？」\n\n「因為我也猜不到。」她說，「我姓蘇。」`;
    if (foe(s)) return `${door}她看見你，抹布停了一下。\n\n「坐吧。」蘇清瑤說，「茶錢加倍。你知道為什麼。」`;
    return `${door}她看見你，一點也不驚訝，像你只是出去了一會兒。\n\n「坐。」蘇清瑤說。`;
  }
  if (flag(s, 'su_told_all') && !flag(s, 'su_your_tale')) return '蘇清瑤看見你，什麼也沒有說，把醒木往你這邊推了推。';
  return variant(s, [
    '蘇清瑤站在門口看街。有人牽著一隻羊走過去，她看得很認真。\n\n「那隻羊，」她說，「我沒有見過。」',
    '蘇清瑤在擦桌子。靠窗的那一張，她擦得比別的都久。\n\n「坐那張。」她說。',
    '蘇清瑤在櫃檯後頭算帳，算盤打得很慢。\n\n「算錯了。」她說，好像這是一件很新鮮的事。',
    '茶樓裡坐滿了人，正在爭昨天那一段的結局。蘇清瑤靠在門邊聽，沒有幫誰。\n\n「吵了一夜了。」她很高興地說。',
  ], 47);
}

const SU_TEA = {
  id: 'su_tea',
  trigger: 'visit',
  npc: 'su_qingyao',
  nodes: ['luoxia_market'],
  priority: 6,
  cond: (s) => alive(s, 'su_qingyao') && flag(s, 'su_home'),
  title: '蘇清瑤',
  steps: {
    start: {
      effects: [(s, ctx) => { ctx.knew = !!s.npcs.su_qingyao.met; ctx.first = !flag(s, 'su_tea_in'); }, ['meet', 'su_qingyao'], ['flag', 'su_tea_in']],
      text: suSees,
      choices: [
        { text: '「說一段吧。」', show: (s) => !doneToday(s) && !!nextTale(s), out: { next: 'tale' } },
        {
          text: '「今天，我說一段。」',
          show: (s) => flag(s, 'su_told_all') && !nextTale(s) && s.vars.su_mine_day !== s.day,
          out: {
            before: true,
            text: (s) => (flag(s, 'su_your_tale')
              ? variant(s, [
                '你說了一段渡口的事。說到一半，隔壁桌的人搶著說了下去，說得比你好。\n\n「賞他一壺茶。」蘇清瑤說。',
                '你說了一段雪地裡的事。說完了，沒有人出聲。過了一會兒，角落裡有個人問：「那個人，後來冷不冷？」\n\n你想了想，說不知道。那個人點點頭，好像這樣就行了。',
                '你說了一段鎮上賣豆花的事。蘇清瑤從頭笑到尾。\n\n「這個好。」她說，「這個什麼事也沒有發生。」',
              ], 53)
              : '你想了想，拿起醒木，拍了一下。\n\n「從前有個人，從懸崖上掉下去，沒有死。」你說，「可是有一本書上寫著，他死了。」\n\n茶樓裡慢慢靜了下來。你說他怎麼把那一行字走了過去，說他後來走了多遠的路，見過些什麼人。說到這裡，你停住了。\n\n「後來呢？」蘇清瑤問。\n\n滿屋子的人都看著你。\n\n「不知道。」你說。\n\n她笑了。你認識她這麼久，頭一回看見她這樣笑。\n\n「那就對了。」她說。'),
            effects: (s) => [
              (x) => { x.vars.su_mine_day = x.day; }, ['favor', 'su_qingyao', 3], ['mind', 2],
              ...(flag(s, 'su_your_tale') ? [] : [['flag', 'su_your_tale'], ['insight', 3], ['mind', 3], ['sysexp', 30], ['log', '在蘇清瑤的茶樓說了一段書：從前有個人，從懸崖上掉下去，沒有死']]),
            ],
          },
        },
        {
          text: '「你怎麼回這裡來了？」',
          show: (s) => !flag(s, 'su_why_home'),
          out: {
            text: (s) => (foe(s)
              ? '「三千零一十二年，我坐在這張桌子上，等一個能改命的人。」她說，「等來的是你。」\n\n她看了你很久。\n\n「算了。」蘇清瑤說，「桌子是好桌子。」'
              : '「三千零一十二年，我坐在這張桌子上，等一個能改命的人。」她說。\n\n「等到了嗎？」\n\n她看了你一眼，沒有回答，接著擦桌子。\n\n「後來桌子空著，」蘇清瑤說，「我就買下來了。連房子一起。」'),
            effects: once('su_why_home', [['favor', 'su_qingyao', 3], ['mind', 1]]),
          },
        },
        {
          text: '「你現在，還知道明天的事嗎？」',
          show: (s) => !flag(s, 'su_tomorrow') && (flag(s, 'su_farewell') || flag(s, 'su_nopage_seen') || flag(s, 'blood_moon_warned')),
          out: {
            text: '「不知道。」她說。\n\n她說得很得意，像在炫耀一件新衣裳。\n\n「昨天下雨，」蘇清瑤說，「我沒有帶傘。」',
            effects: once('su_tomorrow', [['favor', 'su_qingyao', 3], ['mind', 2]]),
          },
        },
        {
          text: '「海呢？不看了？」',
          show: (s) => flag(s, 'su_at_sea') && !flag(s, 'su_left_sea'),
          out: {
            text: '「看了快五十年。」她說，「它一次也沒有重複過。」\n\n「那怎麼回來了？」\n\n「有一天早上，我忽然想，這間茶樓的招牌，寫的是哪三個字來著？」蘇清瑤說，「怎麼也想不起來。我就回來看。」\n\n你抬頭看了一眼。招牌上只有一個字：茶。',
            effects: once('su_left_sea', [['favor', 'su_qingyao', 3], ['mind', 2]]),
          },
        },
        {
          text: '要一壺茶。',
          need: (s) => needLs(foe(s) ? 6 : 3)(s),
          out: {
            text: (s) => (foe(s) ? '茶錢真的是加倍的。\n\n茶倒是一樣的茶。' : '她給你倒了茶，手伸了出來。\n\n「這裡是我的店。」蘇清瑤說，「茶錢照收。」'),
            effects: (s) => [['ls', foe(s) ? -6 : -3], ['favor', 'su_qingyao', 2], ['mind', 1]],
          },
        },
        askToStay('cha'),
        { text: '走了。', out: {} },
      ],
    },
    tale: {
      effects: [(s, ctx) => { ctx.tale = nextTale(s)?.id || TALES[0].id; }],
      text: (s, ctx) => `她在說書的桌子後頭坐下來，把醒木往桌上一拍。滿屋子的人都不說話了。\n\n${telling(s, ctx).text}\n\n說到這裡，她停住了，看著你。\n\n${telling(s, ctx).ask}`,
      choices: [guessed(0), guessed(1), guessed(2)],
    },
  },
};

// ── before that: by the sea ──

const SU_SEA = {
  id: 'su_sea',
  trigger: 'visit',
  npc: 'su_qingyao',
  nodes: ['wangchao'],
  cond: (s) => alive(s, 'su_qingyao') && s.npcs.su_qingyao.loc === 'wangchao',
  title: '蘇清瑤',
  text: (s) =>
    variant(s, [
      '蘇清瑤站在城南的碼頭上看海。白衣裳的下襬濕了一截，她沒有發覺。',
      '蘇清瑤坐在碼頭的木樁上，看一條船慢慢地變小。船看不見了，她還在看。',
      '蘇清瑤站在碼頭上，手裡拿著一條魚。\n\n「有人送我的。」她說，「我不知道該拿牠怎麼辦。」她看起來很高興。',
    ], 59),
  choices: [
    {
      text: '「看出什麼了嗎？」',
      show: (s) => !flag(s, 'su_sea_asked'),
      out: {
        text: '「看出來了。」她說，「它每天都不一樣。」\n\n「海都是這樣。」\n\n「是嗎？」蘇清瑤轉過頭來看你，「我上一世，沒有看過海。你說我那時候，都在忙些什麼？」',
        effects: once('su_sea_asked', [['favor', 'su_qingyao', 4], ['mind', 2], ['sysexp', 5]]),
      },
    },
    {
      text: '「住得慣嗎？」',
      show: (s) => flag(s, 'su_sea_asked') && !flag(s, 'su_sea_lives'),
      out: {
        text: (s) => `「這裡的人不問來歷。」她說，「${s.day < dayAt(30) ? '我倒是常常想說給人聽。可是說了也沒有用，都是過去的事了' : '有個小孩問我幾歲。我算了半天，不知道該不該把上一輩子也算進去'}。」\n\n她笑了起來，像一件很久沒有人穿的衣裳，拿出來曬了曬。`,
        effects: once('su_sea_lives', [['favor', 'su_qingyao', 3], ['mind', 1]]),
      },
    },
    { text: '陪她看一會兒海。', out: { text: (s) => variant(s, ['你們看了一個時辰的海。中間她只說了一句話：「剛才那道浪，比前一道高。」', '你們看著太陽掉進海裡。\n\n「明天還會上來嗎？」她問。\n\n你說會。\n\n「你怎麼知道？」她說，然後自己笑了。', '一群鳥從頭上飛過去。蘇清瑤仰著頭數，數到一半，亂了。\n\n「算了。」她說，「很多。」'], 61), effects: [['favor', 'su_qingyao', 1], ['mind', 1]] } },
    { text: '走了。', out: {} },
  ],
};

export default [SHEN, SU_TEA, SU_SEA];
