// 候門坡 (3.0, docs/3.0天傾做法.md 四): three houses, a stove, a fire that burns on nothing, a game of 圍棋 eight hundred
// years old; and three people of 化神, waiting at the foot of the broken pillar for the gate on top of it to open. 衍九,
// the ninth emperor of 大衍, who read each morning what he would say that day, and has read what year he dies; 不鞘 of
// 天劍宗, whose sword has no sheath, and who was told by his founder that the master would come out one day; 雲娘, whose
// companion walked into the crack in the sky. The first thing they ask anyone is 「你還有多少年？」
//
// And the gate itself (poi bz_gate, on 不周山 in 北原), which can be knocked at, once 玄微's page is taken from under it:
// 「又來一個。」 Who it is that answers is not said here, nor who cut the river (docs/第四章規劃.md 二; 3.3) — only that he
// is there, that he hears, and that he has not slept.
//
// (3.2) 衍九 may not be there any more (world/yanjiu.js): gone ahead to 雷澤, or gone. Every line that had him in it is here
// twice, once with him and once without (tests/yanless.test.js reads them all).
import { has, flag, met, alive, variant, night } from '../helpers.js';
import { ago, dateOf } from '../../core/calendar.js';
import { dayanOf, palaceEmpty, sameDay, soughtFor } from '../../world/dayan.js';
import {
  tqOf, tqState, skyTouched, yanjiuLeft, yourYears, boardMoves, boardTurn, cnWhole, cnCount, yearNow, yearWords, knocks, gateListens, knocked, ownPit,
} from '../../world/tianqing.js';
import { YAN, yanAtBoard, yanEndOf, yanWaits, yjOf } from '../../world/yanjiu.js';
import { lookAgain } from './dao.js';
import { GIVE_HIM, WHAT_FOR } from './yanjiu.js';

const HM = ['houmen'];
const awake = (s) => flag(s, 'sys_awakened');
const voice = (s, plain, his) => (!s.sys?.bound ? '' : awake(s) ? his : plain);
const join = (parts) => parts.filter(Boolean).join('\n\n');
/** 衍九's number, as he says it. */
const N = (s) => cnCount(yanjiuLeft(s));
/** …and as it goes into a sentence: in the last of his years there are only months of it. */
const left = (s) => (yanjiuLeft(s) > 0 ? `${N(s)}年` : '幾個月');
const wasLong = (s) => `「我二十歲的時候，」他說，「覺得${yanjiuLeft(s) > 20 ? N(s) : '兩千'}年很長。」`;
/** Is he there, at the board? */
const his = yanAtBoard;
/** The bowls by the stove: how many stand the right way up, and how many are turned over (his too, once 雲娘 has done it: events/yanjiu.js hm_less). */
const standing = (s) => (his(s) ? '正著放的有四隻' : flag(s, 'hm_less') ? '正著放的有三隻' : '正著放的有三隻，還有一隻也正著，裡面是乾的');
const turned = (s) => (flag(s, 'hm_less') ? '二十四' : '二十三');
/** Mark something of theirs as told, and how it leaves you with them. */
const told = (key, who, n = 4) => [['flag', key], ['favor', who, n]];

/** What became of the finger, as far as anyone could tell them (content/events/finale.js, xu.js; null: it is where it was). */
const fingerIs = (s) =>
  ['finger_thrown', 'finger_destroyed', 'finger_sealed', 'finger_taken', 'finger_court'].find((k) => flag(s, k))?.slice(7) || null;

/** 七月初七: 雲娘 walks out over the plain, to look for one star. */
const seventh = (s) => {
  const d = dateOf(s.day);
  return d.month === 7 && d.day === 7;
};

// ── the first meeting ──

/** What 衍九 makes of the years you say you have. */
function yearsHeard(s) {
  const mine = yourYears(s);
  const his = yanjiuLeft(s);
  if (mine < 20) return '他點了點頭，什麼也沒有說。燒水的女人把火撥旺了一點。';
  if (mine < 150) return '「不多。」他說，「也不少。夠你後悔兩三件事。」';
  if (mine < his) return '「比我少。」他說。他好像有一點高興，又覺得不該高興，低下頭去看棋。';
  if (mine < 1000) return '「比我多。」他說。過了一會兒，他又把這三個字，自己念了一遍。';
  return '「那你還早。」他說，「還早得很。」';
}

/** …and what 雲娘 says he would have made of them, where he is not there to be asked. */
function wouldHear(s) {
  const mine = yourYears(s);
  if (mine < 20) return '她點了點頭，什麼也沒有說，把火撥旺了一點。';
  if (mine < 150) return '「他聽了，會說：『不多。也不少，夠你後悔兩三件事。』」她說。';
  if (mine < 1000) return '「他聽了，會有一點高興，」她說，「又覺得不該高興。」';
  return '「他聽了，會說：『那你還早。』」她說，「他對誰都這麼說。」';
}
/** What she says of him, to one who never saw him there. */
const ofHim = (s) =>
  yanWaits(s)
    ? '「那裡坐的是衍九。」她看了看那塊空著的石頭，「他出門去了。說是去等一道雷。」'
    : yanEndOf(s)?.how === 'old'
      ? '「那裡從前坐的是衍九。」她看了看那塊空著的石頭，「那天早上，他出來，報了一個『零』，落了一子，就坐在那裡。我倒了茶，他沒有喝。我才知道。」'
      : '「那裡從前坐的是衍九。」她看了看那塊空著的石頭，「有一天，他說要出去一趟。茶也沒有帶。」';

/** The fire, as you first see it: three of them; three, and one of them you have seen before, coming down out of a cloud ((3.2) world/yanjiu.js); or two. */
function firstSight(s) {
  const Y = yjOf(s) || {};
  const out = flag(s, 'tq_carried') ? '你掀開披風，推開石屋的門，走到了外面。' : '';
  const place = '坡上有三間石屋，一堆火，一爐茶，一盤棋。';
  const stove = '爐子邊上坐著一個女人，在等水開。';
  if (!his(s))
    return join([
      out, place, '棋盤邊上只坐著一個人，膝上橫著一把劍，劍沒有鞘。他對面的那塊石頭，空著。', stove, '你走近了。他們都抬起了頭。',
      '「以前，都是他先開口的。」女人看了看那塊空著的石頭，「那我替他問吧。」', '「你還有多少年？」',
    ]);
  if (Y.n)
    return join([
      out, place, `棋盤兩邊坐著兩個人。一個膝上橫著一把劍，劍沒有鞘。另一個，你見過：${Y.beat != null ? '那時候，他的頭髮也是全白的' : '他從雲裡走下來的時候，穿的也是這件舊袍子'}。`, stove, '你走近了。三個人都抬起了頭。',
      Y.sent != null ? '「你來了。」他說。他轉過頭去，跟抱劍的那一個說：「我說過，會有人來。」' : '「你來了。」他說，好像一點也不意外。', '他把棋罐往旁邊挪了挪，空出一塊地方。\n\n「上一回，忘了問你。」他說：\n\n「你還有多少年？」',
    ]);
  return `${out ? `${out}\n\n` : ''}${place}\n\n棋盤兩邊坐著兩個人。一個穿著一件舊得看不出顏色的袍子，袖口上還剩一點金線；一個膝上橫著一把劍，劍沒有鞘。兩個人都看著棋盤，一動也不動。\n\n${stove}\n\n你走近了。三個人都抬起了頭。\n\n穿袍子的那一個看了你一會兒。他開口問的第一句話是：\n\n「你還有多少年？」`;
}

const meeting = {
  id: 'hm_first',
  trigger: ['arrive', 'explore'],
  poi: 'hm_fire',
  auto: true,
  nodes: HM,
  once: true,
  priority: 15,
  title: '候門坡',
  steps: {
    start: {
      // (carried here first, not walked: 雲娘 found you out there — world/explore.js carriedHome)
      text: firstSight,
      choices: [
        { text: (s) => `「${cnCount(yourYears(s))}年。」`, out: { next: 'said' } },
        { text: '「你呢？」', out: { next: 'back' } },
        { text: '不答。', out: { next: 'mum' } },
      ],
    },
    said: {
      text: (s) => (his(s) ? `${yearsHeard(s)}\n\n「${left(s)}。」他指了指自己，「我。」\n\n${wasLong(s)}` : wouldHear(s)),
      choices: [{ text: (s) => (his(s) ? '看看另外兩個人。' : '看看抱劍的那一個。'), out: { next: 'who' } }],
    },
    back: {
      text: (s) => (his(s) ? `「${yanjiuLeft(s) > 0 ? `${N(s)}年，零四個月` : '四個月'}。」他一點也沒有停，像是早就等著有人問。\n\n${wasLong(s)}` : '「我？」她笑了，「沒算過。夠燒開很多壺水。」\n\n「他算過。」她又看了那塊石頭一眼，「一年也不差。」'),
      choices: [{ text: (s) => (his(s) ? '看看另外兩個人。' : '看看抱劍的那一個。'), out: { next: 'who' } }],
    },
    mum: {
      text: (s) => `你沒有答。\n\n「不說也好。」燒水的女人笑了，「他見誰都問。答得最快的，多半是最怕的那一個。」${his(s) ? `\n\n「${left(s)}。」${yjOf(s)?.n ? '他自己' : '穿袍子的人'}說。沒有人問他。` : ''}`,
      choices: [{ text: (s) => (his(s) ? '看看另外兩個人。' : '看看抱劍的那一個。'), out: { next: 'who' } }],
    },
    who: {
      text: (s) => `膝上橫著劍的那一個，眼睛已經回到了棋盤上。「沒算過。」他說。\n\n${his(s) ? '「我的，」女人把水沖進壺裡，「夠燒開很多壺水。」\n\n' : ''}她倒了一碗茶，放在火邊的石頭上。爐子旁邊擺著一排碗，有${his(s) ? '四' : '幾'}隻是正著放的，剩下的都倒扣著，扣了長長的一排，數不過來。\n\n「坐吧。」她說，「這一隻沒有人用。」`,
      choices: [{ text: '「你們在這裡做什麼？」', out: { next: 'wait' } }],
    },
    wait: {
      text: (s) =>
        join([
          his(s) ? '「等門開。」三個人一起說。\n\n說完，他們互相看了一眼，好像很久沒有這麼整齊過。' : '「等門開。」兩個人一起說。\n\n說完，他們往那塊空著的石頭看了一眼，好像少了一個聲音。',
          `${his(s) ? (met(s, YAN) ? '「衍九。」他又說了一遍自己的名字，「怕你忘了。」\n\n' : `「衍九。」${yjOf(s)?.n ? '你見過的那一個' : '穿袍子的'}說。\n\n`) : ''}「不鞘。」抱劍的說。\n\n「叫我雲娘就好。」女人說，「倒在這一帶的人，都是我撿回來的。你走路看著點：聽見有人嘆氣，就往有火的地方跑。」`,
          his(s) ? null : ofHim(s),
          voice(s, `叮——檢測到${his(s) ? '三' : '兩'}名化神修士。\n\n叮——檢測到……一爐茶。水溫適中。`, flag(s, 'hl_seen') ? `「……衍。」玄微低聲說。\n\n你知道他說的不是${his(s) ? '眼前這個人' : '這一個'}。七個孩子裡，最小的那一個，也叫衍。${his(s) ? '\n\n「眉毛一樣。」他說。' : ''}` : '「……衍。」玄微低聲說，「我教過一個孩子，也叫這個名字。」'),
        ]),
      choices: [
        {
          text: '坐下來，喝茶。',
          out: {
            text: '茶很苦。喝到第三口，不苦了。\n\n你忽然想起來，自己已經很久沒有這樣坐著，什麼事也不做。',
            // ((3.2) one whose day came round before you ever did: she has told you, and turned his bowl over long ago)
            effects: (s) => [
              ['hours', 1], ['heal', 1], ['hp', 0.5], ['mp', 0.5], ...(his(s) ? [['meet', YAN]] : []), ['meet', 'bu_qiao'], ['meet', 'yun_niang'], ['flag', 'hm_met'],
              ...(yanEndOf(s)?.how === 'old' ? [['flag', 'hm_less']] : []),
              ['insight', 2], ['mind', 4], ['sysexp', 40], ['log', his(s) ? '在候門坡遇見三個等門開的人：衍九、不鞘、雲娘' : '在候門坡遇見兩個等門開的人：不鞘、雲娘。棋盤對面，空著一塊石頭'],
            ],
          },
        },
      ],
    },
  },
};

// ── 衍九 ──

/** What he sees when he looks at you: whether you are written, and how. (What he wants of it is 3.2's.) */
const YAN_LOOKS = {
  wash: (s) => join(['「你身上沒有字。」他說。\n\n「一個字也沒有。我看了兩千年的人，沒有見過。」\n\n他看了你很久，像在看一間空著的屋子。\n\n「空著。」他說，「多可惜。」', voice(s, '叮——本系統建議宿主，下回坐得離他遠一點。', '你走開以後，玄微才出聲。\n\n「我不喜歡，」他說，「他看你的樣子。」')]),
  none: (s) => join(['「你那一頁，是白的。」他說。\n\n「我看了兩千年的人，沒有見過白的。」\n\n他看了你很久，像在看一間空著的屋子。\n\n「空著。」他說，「多可惜。」', voice(s, '叮——本系統建議宿主，下回坐得離他遠一點。', '你走開以後，玄微才出聲。\n\n「我不喜歡，」他說，「他看你的樣子。」')]),
  keep: () => '「你的字是滿的。」他說，「一筆也不缺。最後兩個字，是『飛升』。」\n\n「底下呢？」\n\n「底下沒有了。」他把眼睛挪開了，挪回棋盤上，「可惜。」',
  write: () => '「『一介散修』。」他把這四個字念了一遍，「這一行，不是那隻手寫的。」\n\n「是我寫的。」\n\n他看了你很久。\n\n「太祖也是自己寫的。」他說，「寫完以後，他一輩子，沒有睡過一個好覺。」',
  open: () => '「你的字還是濕的。」他說。\n\n「趁它沒有乾，想好了再走下一步。」他說，「乾了，就是別人的了。」',
};

/** What he says to what became of the finger his house wrote with. */
const YAN_FINGER = {
  destroyed: '「化成灰了。」你說。\n\n他很久沒有說話。\n\n「太祖就是蘸著它寫的。」他說，「我們家三千年，都是蘸著它寫的。」\n\n「也好。」他說，「該停筆了。」',
  sealed: '「封回去了，在玉指峰底下。」你說。\n\n「我在位的時候，也封過一次。」他說，「封得住一陣子。」',
  taken: '「在我這裡。」你說。\n\n他看了看你的手腕，把棋罐往自己那邊挪了一點。\n\n「晚上睡覺，」他說，「小心一點。」',
  thrown: '「我把它扔進歸墟了。」你說。\n\n「歸墟。」他把這兩個字念了一遍，「那麼遠。」\n\n「那就再也沒有人，寫得了自己那一行了。」他說。你聽不出來，他是高興，還是別的什麼。',
  // (3.1) …once there is no hand there that would (world/dayan.js)
  left: '「還懸在玉指峰上。」你說，「沒有人碰它。」\n\n「沒有人碰，」他說，「它才像一根手指。」',
  court: '「還在皇朝手裡。」你說。\n\n「現在坐在上面的，是第幾個？」他問。你說不上來。\n\n「他每天早上，也看抄本吧。」他說，「你要是見到他，告訴他：有一天，上面會寫『帝笑』。」\n\n「然後呢？」\n\n「然後他就知道了。」',
};

const yanjiu = {
  id: 'yj_visit',
  trigger: 'visit',
  npc: 'yan_jiu',
  nodes: HM,
  title: '衍九',
  text: (s) =>
    variant(s, [
      `「${N(s)}。」衍九看見你，先報了一個數。你不用問，他每回都先說這個。`,
      `衍九坐在棋盤邊上，手裡捏著一枚黑子。${boardTurn(s) === 'yan_jiu' ? '輪到他了。他落子一向很快，今天卻捏了很久。' : '不是輪到他，他只是捏著。'}\n\n「${N(s)}。」他說。`,
      `衍九在看天。他看天的時候，眼睛是一行一行往下挪的，像在看書。\n\n「${N(s)}。」他頭也不回地說。`,
      ...(yjOf(s)?.beat != null ? [`衍九坐在棋盤邊上，一頭白髮。\n\n「${N(s)}。」他先報了一個數，又補了一句：「你那副身子，還好用嗎？」`] : []),
    ]),
  choices: [
    {
      text: '「你怎麼知道，自己還有多少年？」',
      show: (s) => !flag(s, 'yj_copy'),
      out: {
        text: '「看來的。」他說。\n\n「我是大衍第九個皇帝。欽天監的抄本，每天早上送到我床前，翻到我那一頁。那一天我要說什麼話，見什麼人，殺誰，赦誰，上面都寫好了。我照著念。」\n\n「念了五十年。有一天早上，上面寫著：『帝笑』。」\n\n「我就笑了。」\n\n他停了很久。\n\n「笑完，我忽然想：剛才那一下，是誰在笑？」\n\n「第二天，我就沒有再去上朝。」',
        effects: [...told('yj_copy', 'yan_jiu', 6), ['insight', 2], ['mind', 2], ['sysexp', 20], ['log', '衍九說，他做皇帝的時候，每天早上照著命簿的抄本念自己的話']],
      },
    },
    {
      text: '「你走的那一天，抄本上寫了嗎？」',
      show: (s) => flag(s, 'yj_copy') && !flag(s, 'yj_wait'),
      out: {
        text: '「走到西漠，我才敢翻開來看。」他說，「寫了。『帝棄其位，西行。』」\n\n「我走過很多地方。南到南嶺，東到無盡海。海上寫不住字，我在海上住了六十年；上岸那一天，一個字也沒有少，全都在那裡等我。」\n\n「連我哪一年死，也寫了。」\n\n他抬起頭，看著山頂。\n\n「只有一個地方，抄本上沒有寫過。三千年的抄本，我都看過。門的那一邊，一個字也沒有。」\n\n「所以我等。」他說，「門開了，書上的字，就管不到我了。」',
        effects: [...told('yj_wait', 'yan_jiu', 6), ['insight', 2], ['sysexp', 20], ['log', '衍九在等天門打開：門的那一邊，命簿上沒有字']],
      },
    },
    {
      text: '「補天坑那邊的石頭，會站起來。」',
      show: (s) => !!s.vars.met?.shi_lei && !flag(s, 'yj_stone'),
      out: {
        text: '「正面是給人看的。」衍九說。\n\n他落了一子，才接著說：「朝廷也是。你站在正面，怎麼看都動不了它。」\n\n「那怎麼辦？」\n\n「它轉身很慢。」他說，「繞到背後去看看。背後什麼也沒有。」',
        effects: [...told('yj_stone', 'yan_jiu', 3), ['mind', 1], ['log', '衍九說，石儡的背後是空的，它轉身很慢']],
      },
    },
    {
      text: '「天元元年，是哪一年？」',
      show: (s) => flag(s, 'yj_copy') && !flag(s, 'yj_era'),
      out: {
        text: (s) =>
          join([
            '「太祖登基的那一年，」他說，「天河已經斷了五十多年了。」\n\n「那天元元年……」\n\n「是他後來倒著改回去的。」衍九說，「他說，天底下的日子，要從天河斷了以後算起。」\n\n「鶴歸渡口那塊碑，寫的是『天元元年，大衍立渡於此』。那時候哪裡有大衍？碑是補的。史書也是補的。」\n\n「為什麼要補？」\n\n「他在自己那一頁上，添過一行字，怕人看出來。」他說，「前頭要是空著五十年，就會有人問：那五十年，是誰在寫？」\n\n他笑了一下：「我們家的人，都很會補。」',
            awake(s) ? '玄微很久沒有出聲。\n\n「那五十年裡，有四十年，我在山上看星。」他說，「他把我，也一起補掉了。」' : '',
          ]),
        effects: [...told('yj_era', 'yan_jiu', 6), ['insight', 2], ['sysexp', 25], ['log', '衍九說，「天元」是太祖後來倒著改回去的']],
      },
    },
    {
      text: '「你在看我什麼？」',
      show: (s) => flag(s, 'yj_copy') && tqOf(s)?.looked !== ownPit(s),
      out: {
        text: (s) => YAN_LOOKS[ownPit(s)](s),
        effects: [
          ['favor', 'yan_jiu', 2], ['insight', 1], ['sysexp', 12],
          (s) => {
            tqState(s).looked = ownPit(s);
          },
        ],
      },
    },
    {
      text: '說起玉指峰上的那根手指。',
      show: (s) => flag(s, 'yj_copy') && !!fingerIs(s) && !flag(s, 'yj_finger'),
      out: { text: (s) => `「太祖蘸著寫字的那根手指，」他說，「現在怎麼樣了？」\n\n${YAN_FINGER[fingerIs(s) === 'court' && dayanOf(s) ? 'left' : fingerIs(s)]}`, effects: [...told('yj_finger', 'yan_jiu', 5), ['mind', 2], ['sysexp', 12]] },
    },
    // (3.1) 大衍的下場 (world/dayan.js): he was the ninth of them, and had walked out of it himself
    {
      text: '「大衍沒有了。」',
      show: (s) => flag(s, 'yj_copy') && palaceEmpty(s) && ['mute', 'lost'].includes(dayanOf(s).how) && !flag(s, 'yj_end'),
      out: {
        text: (s) => {
          const n = cnCount(soughtFor(s));
          return dayanOf(s).how === 'mute'
            ? `他手裡的黑子，停在半空。\n\n「最後那一個，」你說，「有一天早上，自己站起來，走出去了。」\n\n「我走的那一天，抄本上寫了。」他說，「『帝棄其位，西行。』」\n\n「他走的那一天，上面什麼也沒有。」\n\n他把那枚黑子放回罐子裡。\n\n「他才是第一個。」他說。${flag(s, 'dy_met') ? '\n\n過了一會兒，他又問：「他說了什麼沒有？」\n\n「餓。」\n\n衍九笑了。你沒有見過他這樣笑：他沒有等一等，看是誰在笑。' : ''}`
            : `「他們找一個人，找了${n}年。」你說，「找到後來，忘了在找誰，就散了。」\n\n「他們也尋過我。」衍九說，「貼了三年。」\n\n「三年？」\n\n「第四年，抄本上說不用尋了。」他看了看你，「${n}年。你比我值錢。」`;
        },
        effects: [...told('yj_end', 'yan_jiu', 6), ['mind', 3], ['sysexp', 25], ['log', '告訴衍九，大衍沒有了']],
      },
    },
    {
      text: '「皇城裡，每天過同一天。」',
      show: (s) => flag(s, 'yj_copy') && sameDay(s) && !flag(s, 'yj_same'),
      out: {
        text: '「他給自己寫了一行？」衍九問。\n\n「兩個字。萬歲。」\n\n他想了想，很慢地笑了一下。\n\n「我每天早上起來，先數一數還剩多少年。」他說，「那他不用數了。」',
        effects: [...told('yj_same', 'yan_jiu', 5), ['mind', 2], ['sysexp', 20]],
      },
    },
    {
      text: '「皇帝去看海了。」',
      show: (s) => flag(s, 'yj_copy') && dayanOf(s)?.how === 'same' && palaceEmpty(s) && !flag(s, 'yj_sea'),
      out: {
        text: '「哪一個皇帝？」\n\n「最後一個。說了好久要去，後來去了。」\n\n「海上寫不住字。」衍九說，「他會喜歡的。」',
        effects: [...told('yj_sea', 'yan_jiu', 6), ['mind', 3], ['sysexp', 25], ['log', '告訴衍九，大衍的最後一個皇帝去看海了']],
      },
    },
    {
      text: '「我去摸了天。」',
      show: (s) => skyTouched(s) != null && !flag(s, 'yj_sky'),
      out: {
        text: '「我知道。」他說，「你手上有墨。」\n\n「我在上面按過手印。」他把右手攤開，掌心是平的，一條紋也沒有，「同一個地方，按了一千年，想把它按穿。」\n\n「後來呢？」\n\n「有一天，我發現它在我的手印旁邊，把那幾個字又寫了一遍。」\n\n他把手收回袖子裡。\n\n「它不生氣。」他說，「它就是接著寫。」',
        effects: [...told('yj_sky', 'yan_jiu', 6), ['insight', 2], ['sysexp', 20], ['log', '衍九在天上按過手印，按了一千年']],
      },
    },
    {
      text: '「下一盤？」',
      need: (s) => {
        const last = tqOf(s)?.game?.last;
        return last == null || s.day - last >= 60 ? null : '「讓我想想上一盤。」他說';
      },
      out: { goto: 'yj_game' },
    },
    // (3.2) what he came for, or would have; and your word (events/yanjiu.js)
    WHAT_FOR,
    GIVE_HIM,
    { text: '走開。', out: {} },
  ],
};

/** Games with him: how many, and how the last one went. You are not in the book (or not where it says): nor is the game. */
const games = (s) => tqOf(s)?.game?.n || 0;
const GAME_LOST = ['輸了四十七目。', '輸了二十九目。', '輸了十一目。', '輸了三目。', '輸了半目。'];
const lostBy = (k) => GAME_LOST[Math.min(GAME_LOST.length - 1, k)];
/** Is it written, this game? (a page kept is written to its end) */
const gameSaid = (s) =>
  ownPit(s) === 'keep'
    ? '「書上寫了這一盤。」下到一半，他忽然說。\n\n「寫了誰贏？」\n\n「寫了我贏。」他落下一子，「寫得不好看。」'
    : '「書上寫了我這一輩子下過的每一盤棋。」下到一半，他忽然說，「沒有這一盤。」\n\n他看著棋盤，笑了。這一回，笑完，他沒有停下來想。';

const game = {
  id: 'yj_game',
  trigger: 'scheduled',
  title: '一盤棋',
  text: (s) =>
    join([
      '他從石屋裡搬出另一張棋盤，擦了擦。\n\n「跟他下，一盤要八百年。」他看了一眼不鞘，「跟你下，三天就夠了。」',
      games(s) ? `你們下過${cnCount(games(s))}盤。上一盤，你${tqOf(s).game.won ? '贏了。' : lostBy(tqOf(s).game.by ?? games(s) - 1)}` : null,
    ]),
  choices: [
    {
      text: '「請。」',
      check: { kind: 'wuxing', diff: (s) => (games(s) >= 4 ? 9 : 14 - games(s)) },
      ok: {
        before: true,
        text: (s) =>
          join([
            gameSaid(s),
            games(s) >= 4
              ? '下到第三天的黃昏，他數了一遍，又數了一遍。\n\n「半目。」他說，「你贏了。」'
              : `第三天的黃昏，他數完了棋。\n\n「你${lostBy(games(s) + 1)}」他抬起頭，多看了你一眼，「學得倒快。」`,
          ]),
        effects: (s) => [['days', 3], ['insight', games(s) >= 4 ? 4 : 3], ['mind', 2], ['favor', 'yan_jiu', 5], (x) => playedGame(x, games(x) >= 4, games(x) + 1), ...(games(s) >= 4 && !flag(s, 'yj_won') ? [['flag', 'yj_won'], ['sysexp', 40], ['log', '在候門坡，贏了衍九半目']] : [])],
      },
      fail: {
        before: true,
        text: (s) => join([gameSaid(s), `第三天的黃昏，他數完了棋。你${lostBy(games(s))}\n\n「不急。」他把棋子一枚一枚收回罐子裡，「我還有${left(s)}。」`]),
        effects: [['days', 3], ['insight', 2], ['mind', 2], ['favor', 'yan_jiu', 3], (x) => playedGame(x, false, games(x))],
      },
    },
    { text: '「改天。」', out: {} },
  ],
};
/** A game over: won, or lost by how much (GAME_LOST), as he will say it next time. */
function playedGame(s, won, by) {
  const t = tqState(s);
  t.game = { n: (t.game?.n || 0) + 1, last: s.day, won, by };
}

// ── 不鞘 ──

/** What he says to what became of the finger his founder's rule is about. */
const BU_FINGER = {
  destroyed: (s) => `「那根手指，」你說，「化成灰了。」\n\n他抬起頭，看著你。這是他頭一回，這麼看你。\n\n「灰？」\n\n「風吹走了。」\n\n他低下頭，看著膝上的劍，看了一盞茶的工夫。\n\n「那，」他說，「可以收起來了。」\n\n他伸手往腰上摸了摸，摸了個空。\n\n「我沒有鞘。」他說。\n\n${ago(s, 900)}年，他沒有想過這件事。\n\n雲娘在爐子那邊說：「我給你縫一個。」`,
  sealed: () => '「封回玉指峰底下了。」你說。\n\n「那就還在。」他說。\n\n劍還是橫在他的膝上。',
  taken: (s) => `「在我身上。」你說。\n\n他的手，放到了劍柄上。\n\n火堆啪地響了一聲。${his(s) ? '雲娘和衍九都' : '雲娘'}沒有動。\n\n「祖訓說，指在一日，劍不入鞘。」他慢慢地說，「沒有說，帶著它的人，要不要斬。」\n\n「那你斬不斬？」\n\n他想了很久。這一回，比一步棋還要久。\n\n「茶涼了。」他說。他把手從劍柄上拿開，端起了碗。`,
  thrown: () => '「我把它扔進歸墟了。」你說。\n\n「歸墟，是什麼地方？」\n\n「水流到頭的地方。」\n\n他想了想：「那是還在，還是不在了？」\n\n「不知道。」\n\n「那我再等等。」他說。可是他把劍，往下放低了一點。',
  court: (s) => `${dayanOf(s) ? '「還在玉指峰上。」你說，「沒有人管它了。」' : '「還在皇朝手裡。」你說。'}\n\n${his(s) ? '不鞘看了一眼衍九。衍九看著棋盤，好像沒有聽見。' : '不鞘看了一眼對面那塊空著的石頭。'}\n\n「那就還在。」不鞘說。`,
};

const buqiao = {
  id: 'bq_visit',
  trigger: 'visit',
  npc: 'bu_qiao',
  nodes: HM,
  title: '不鞘',
  text: (s) =>
    variant(s, [
      `不鞘看著棋盤。${flag(s, 'bq_sheath') ? '劍靠在他腿邊，套著一個灰布縫的套子，針腳歪歪扭扭的。' : '劍橫在他膝上，劍身上映著火光。'}他沒有抬頭。`,
      '「坐。」不鞘說。\n\n過了一個時辰，他又說：「茶在爐子上。」',
      !his(s) ? '不鞘手裡捏著一枚黑子。他對面的那塊石頭，空著。\n\n「他下一步，走這裡。」他說。他沒有馬上落下去。' : `${boardTurn(s) === 'bu_qiao' ? '輪到不鞘了。他手裡的白子捏了不知道多久，捏得都暖了。' : '不鞘剛落了一子。他看起來很累，像是走了很遠的路。'}`,
    ]),
  choices: [
    {
      text: '「你的劍，為什麼沒有鞘？」',
      show: (s) => !flag(s, 'bq_rule'),
      out: {
        text: (s) =>
          join([
            '「祖訓。」他說。\n\n「指在一日，劍不入鞘。」',
            flag(s, 'tj_ancestors_seen')
              ? '「指，是那根手指。」你說，「闕老告訴我的。」\n\n他頭一回從棋盤上抬起眼睛。\n\n「小闕，」他說，「眼睛好了沒有？」\n\n「還是一隻。」\n\n「嗯。」'
              : '「宗裡的人說，指是劍指的手訣。」你說。\n\n「嗯。」他說，「他們沒有見過。」',
          ]),
        effects: [...told('bq_rule', 'bu_qiao', 6), ['insight', 1], ['sysexp', 15], ['log', '不鞘的劍沒有鞘：指在一日，劍不入鞘']],
      },
    },
    {
      text: '告訴他那根手指後來怎麼了。',
      show: (s) => flag(s, 'bq_rule') && !!fingerIs(s) && tqOf(s)?.fingerSaid !== fingerIs(s),
      out: {
        text: (s) => BU_FINGER[fingerIs(s)](s),
        effects: (s) => [
          ['favor', 'bu_qiao', fingerIs(s) === 'destroyed' ? 20 : 5], ['mind', fingerIs(s) === 'destroyed' ? 5 : 2], ['sysexp', 20],
          ...(fingerIs(s) === 'destroyed' ? [['flag', 'bq_sheath'], ['log', '不鞘的劍，可以入鞘了。可是他沒有鞘']] : []),
          (x) => {
            tqState(x).fingerSaid = fingerIs(x);
          },
        ],
      },
    },
    {
      text: '「你在等誰？」',
      show: (s) => flag(s, 'bq_rule') && !flag(s, 'bq_wait'),
      out: {
        text: (s) =>
          join([
            '他落了一子，才開口。\n\n「祖師留過一句話，不刻在碑上，只傳給太上長老。」\n\n「他說：師父出了一趟遠門。門開的時候，他會回來。到那一天，把劍還給他。」\n\n你等了一會兒。\n\n「然後呢？」\n\n「沒有然後。」不鞘說，「我就想問問他，那一劍，是怎麼出的。」\n\n「為什麼告訴我？」\n\n「我老了，」他說，「記性不好。多一個人記著。」',
            has(s, 'duantian_sword') ? '他看著你帶在身上的那把劍，看了很久。\n\n「祖師收起來的那一截，」他說，「接回來了。」\n\n「劍池接的。」\n\n「那就不用我還了。」他說。過了一會兒，他又說：「你替我還。」' : '',
          ]),
        effects: (s) => [...told('bq_wait', 'bu_qiao', 8), ['insight', 2], ['sysexp', 25], ['log', '不鞘在等一個人回來：祖師說，門開的時候，師父會回來'], ...(has(s, 'duantian_sword') ? [['flag', 'bq_entrust'], ['log', '不鞘託你，把那把劍還給他要等的人']] : [])],
      },
    },
    {
      text: '讓他看看你帶著的那把劍。',
      show: (s) => flag(s, 'bq_wait') && !flag(s, 'bq_entrust') && has(s, 'duantian_sword'),
      out: {
        text: '他看著那把劍，看了很久。\n\n「祖師收起來的那一截，」他說，「接回來了。」\n\n「劍池接的。」\n\n「那就不用我還了。」他說。過了一會兒，他又說：「你替我還。」',
        effects: [...told('bq_entrust', 'bu_qiao', 10), ['mind', 3], ['sysexp', 20], ['log', '不鞘託你，把那把劍還給他要等的人']],
      },
    },
    {
      text: '「天劍宗，現在有一個叫葉孤寒的。」',
      show: (s) => flag(s, 'bq_rule') && met(s, 'ye_guhan') && alive(s, 'ye_guhan') && !flag(s, 'bq_ye'),
      out: {
        text: (s) =>
          `「掌劍的那個孩子。」他說，「劍怎麼樣？」\n\n「快。」\n\n「還是快。」不鞘說，「快的時候，人還沒有長大。」\n\n${s.vars.duel3 === 'draw' ? '「他笑過兩次。」你說。\n\n「兩次。」不鞘想了想，「比我多。」' : '「他沒怎麼笑過。」你說。\n\n「嗯。」不鞘說，「我也沒有。」'}`,
        effects: [...told('bq_ye', 'bu_qiao', 5), ['mind', 2], ['sysexp', 8]],
      },
    },
    {
      text: '「蠹穴最大的那個洞底下，是什麼？」',
      show: (s) => !flag(s, 'bq_mother') && !(s.vars.kills?.du_mu > 0) && (!!s.nodes.duxue?.visited || !!s.vars.met?.tian_du),
      out: {
        text: '「不是影子。」不鞘說。\n\n你等著。\n\n「我砍過一劍。黑的地方，砍不動。」他想了想，「站到光裡去，等牠過來。牠會把光吃出一塊黑的，從黑裡咬你。」\n\n「然後呢？」\n\n「那塊黑，會合上。」他說，「牠還在裡面。」',
        effects: [...told('bq_mother', 'bu_qiao', 3), ['insight', 1], ['log', '不鞘說，天蠹母在黑裡砍不動。站到光裡，等牠啃出來的黑合上，再動手']],
      },
    },
    {
      text: '「我去摸了天。」',
      show: (s) => skyTouched(s) != null && !flag(s, 'bq_sky'),
      out: {
        text: '「我砍過。」他說。\n\n「然後呢？」\n\n「砍開了。」\n\n他用手指在膝上比了一下，這麼長。\n\n「第二天，它自己合上了。」他說，「合得很齊。上面的字，一個也沒有少。」',
        effects: [...told('bq_sky', 'bu_qiao', 5), ['insight', 2], ['sysexp', 15], ['log', '不鞘砍過天，第二天它自己合上了']],
      },
    },
    {
      text: '「請前輩出三劍。」',
      need: (s) => {
        const last = tqOf(s)?.swords?.last;
        return last == null || s.day - last >= 180 ? null : '「還沒到時候。」他說';
      },
      out: { goto: 'bq_swords' },
    },
    // (3.1) from 元嬰 on: where to put it (events/dao.js)
    lookAgain('buqiao'),
    // (3.2) the game goes on
    {
      text: '「他的棋，你替他下？」',
      show: (s) => !his(s) && !flag(s, 'bq_for_him'),
      out: {
        text: (s) => `「嗯。」\n\n「你知道他要走哪裡？」\n\n「下了${ago(s, 800)}年了。」不鞘說，「他走哪裡，我都知道。」\n\n「那你怎麼還要想三年？」\n\n他捏著那枚黑子，想了很久。\n\n「我想的是，」他說，「他要是忽然不走那裡呢。」`,
        effects: [...told('bq_for_him', 'bu_qiao', 6), ['mind', 4], ['insight', 1], ['sysexp', 15], ['log', '不鞘一個人下兩邊的棋：「他要是忽然不走那裡呢。」']],
      },
    },
    { text: '走開。', out: {} },
  ],
};

/** His three strokes: stand through them (world/combat.js: a fight that ends when he has made them). */
const swords = {
  id: 'bq_swords',
  trigger: 'scheduled',
  title: '三劍',
  text: (s) =>
    join([
      '他看了你一會兒，把膝上的劍拿了起來。\n\n「三劍。」他說，「接得住，就接。接不住，就躲。」',
      tqOf(s)?.swords?.won ? '「上一回，你接住了。」他想了想，「這一回，我認真一點。」' : '「躲也算接？」\n\n「活著就算。」',
      his(s) ? '雲娘把茶碗往旁邊挪了挪。衍九連棋盤也一起搬開了。' : '雲娘把茶碗往旁邊挪了挪。棋盤是他自己搬開的，搬得很慢，一枚子也沒有動。',
    ]),
  choices: [
    {
      text: '「請。」',
      check: { kind: 'power', diff: 2600 },
      fight: { foes: [['bu_qiao', 1, 'bu_qiao']], spar: true, close: true },
      ok: {
        before: true,
        text: (s) =>
          tqOf(s)?.swords?.won
            ? '第三劍過去了。你還站著。\n\n「嗯。」不鞘把劍放回膝上，「比上一回，好看。」'
            : '第三劍過去了。\n\n你還站著。腳底下的石頭裂了三道，一道比一道深，最後一道停在你的鞋尖前面。\n\n不鞘把劍放回了膝上。\n\n「第一劍，是我二十歲的時候學的。」他說，「第二劍，是我四百歲的時候學的。」\n\n「第三劍呢？」\n\n「等人的時候，學的。」',
        effects: (s) => [['insight', tqOf(s)?.swords?.won ? 2 : 8], ['mind', 3], ['favor', 'bu_qiao', tqOf(s)?.swords?.won ? 3 : 12], ['sysexp', tqOf(s)?.swords?.won ? 10 : 60], ...(tqOf(s)?.swords?.won ? [] : [['log', '在候門坡，接住了不鞘的三劍']]), (x) => stoodSwords(x, true)],
      },
      fail: {
        text: '你坐在地上，還沒有明白過來，自己是怎麼坐下的。\n\n劍尖停在你的眉心前面，一根頭髮也沒有碰到。\n\n「第幾劍？」你問。\n\n不鞘想了想，好像在猶豫要不要說實話。\n\n「改天再來。」他說。',
        effects: [['insight', 2], ['mind', 1], ['favor', 'bu_qiao', 2], ['hp', 0.4], (x) => stoodSwords(x, false)],
      },
      flee: { text: '你退出了他的劍能到的地方。\n\n他把劍放回了膝上。「也行。」他說。', effects: [(x) => stoodSwords(x, false)] },
    },
    { text: '「改天。」', out: { text: (s) => `「嗯。」他把劍放了回去${his(s) ? '。衍九' : '，又'}把棋盤搬了回來。` } },
  ],
};
function stoodSwords(s, won) {
  const t = tqState(s);
  t.swords = { n: (t.swords?.n || 0) + 1, last: s.day, won: !!t.swords?.won || won };
}

// ── 雲娘 ──

const yunniang = {
  id: 'yn_visit',
  trigger: 'visit',
  npc: 'yun_niang',
  nodes: HM,
  title: '雲娘',
  text: (s) =>
    variant(s, [
      '雲娘在等水開。她把手放在壺上，好像在聽。',
      `雲娘在擦碗。正著放的${his(s) ? '四隻' : flag(s, 'hm_less') ? '三隻' : '那幾隻'}，她每天擦一遍；倒扣著的那些，她每年擦一遍。`,
      ...(s.vars.kills?.lei_shou > 0 && s.world?.mobs?.tq_leishou > s.day ? ['雲娘提著壺，站在坡邊上，朝南邊聽了一會兒。\n\n「今天沒有打雷。」她說，回過頭來看了看你，給你換了一隻大一點的碗。'] : []),
      flag(s, 'bq_sheath') ? '雲娘在縫東西。灰布，針腳歪歪扭扭的。「劍套。」她說，「他那把劍，太長了。」' : '雲娘看見你，已經把碗擺好了。「坐。」她說。',
      ...(yanWaits(s) ? ['雲娘倒茶，多倒了一碗。她把那一碗推到火邊，溫著。\n\n「他走得慢。」她說，「說不定，又走回來了。」'] : []),
      ...(flag(s, 'hm_less') ? ['雲娘倒了三碗茶。她看著第三碗，看了一會兒，把它端起來，自己喝了。'] : []),
    ]),
  choices: [
    {
      text: '喝一碗茶。',
      out: {
        text: (s) =>
          variant(s, [
            '茶很苦。喝到第三口，不苦了。',
            '「今天的水，是從石頭縫裡接的。」她說，「那塊石頭是溫的，水燒得快。」',
            '她給你倒了一碗，給自己也倒了一碗。她那一碗，一直沒有喝。',
          ]),
        effects: (s) => [['hours', 1], ['hp', 0.5], ['mp', 1], ...(s.day - (tqOf(s)?.tea ?? -99) >= 20 ? [['heal', 1], ['mind', 2], ['favor', 'yun_niang', 2]] : []), (x) => { tqState(x).tea = x.day; }],
      },
    },
    {
      text: '「往外走，要小心什麼？」',
      show: (s) => !flag(s, 'yn_road'),
      out: {
        text: '「黑的時候，」雲娘說，「往有光的地方站。這堆火，平原上還亮著的星，都行。那些吃紙的東西，不進光裡來。」\n\n她把一個空碗倒過來，扣在石頭上，用指頭在碗底敲了一下。\n\n「雷澤那頭，有一個長著人臉的，肚子一響，雷就落下來。一圈，再往外一圈，再往外一圈。」她用茶水在石頭上畫了三個圈，「剛落過的地方，不會馬上再落。你就往那裡跑。」\n\n「你跑過？」\n\n「我去撿人的時候，跑過好幾回了。」她說。',
        effects: [...told('yn_road', 'yun_niang', 4), ['mind', 1], ['sysexp', 8], ['log', '雲娘說：黑的時候站到光裡；雷澤那個長著人臉的，肚子一響，就往剛落過雷的地方跑']],
      },
    },
    {
      text: '「你在等誰？」',
      show: (s) => !flag(s, 'yn_wait'),
      out: {
        text: (s) => `「我的道侶。」她說。\n\n「${ago(s, 300)}多年前，他在東荒渡劫。最後一道雷劈下來，天上裂開了一道縫。他沒有躲，也沒有接。他看了我一眼，就從那道縫裡，走進去了。」\n\n「縫合上以後，天上乾乾淨淨的，連一片雲也沒有。」\n\n「那扇門的後面，不知道是什麼地方。」她把壺蓋蓋好，「進去的地方不一樣，出來的，說不定是同一個。」\n\n「所以我在這裡等。」`,
        effects: [...told('yn_wait', 'yun_niang', 8), ['mind', 3], ['insight', 1], ['sysexp', 20], ['log', '雲娘在等她的道侶：很多年以前，他從天上的縫裡走了進去']],
      },
    },
    {
      // 胡三娘 saw it (content/events/shrine.js)
      text: '「那一天，有人看見過他。」',
      show: (s) => flag(s, 'yn_wait') && flag(s, 'hu_story_crack') && !flag(s, 'yn_fox'),
      out: {
        text: '你把胡三娘的話告訴了她。東荒的山腳下有一座狐仙廟，廟裡有一隻白狐，那一天，她正好抬著頭。\n\n「她怎麼說？」\n\n「她說，天上裂開了一道縫。縫後面，什麼都沒有。」\n\n雲娘很久沒有說話。水開了，她也沒有去管。\n\n「什麼都沒有。」她把這句話念了一遍，忽然笑了。\n\n「那很好。」她說，「他最怕吵了。」',
        effects: [...told('yn_fox', 'yun_niang', 12), ['mind', 4], ['sysexp', 25], ['log', '把胡三娘看見的事告訴了雲娘：「那很好。他最怕吵了。」']],
      },
    },
    {
      text: '「路口那塊石頭，是你刻的？」',
      show: (s) => flag(s, 'xl_stone_back') && !flag(s, 'yn_stone'),
      out: {
        text: (s) => `「怕人撞著頭。」她說。\n\n「有人撞過？」\n\n${his(s) ? '雲娘沒有說話，看了一眼棋盤那邊。\n\n衍九正在很認真地看棋。他的額角上，有一塊很舊的疤。' : '雲娘看了一眼棋盤邊上，那塊空著的石頭。\n\n「額角上，這麼大一塊疤。」她用手指比了一下，「問他，他總說是小時候摔的。」'}`,
        effects: [...told('yn_stone', 'yun_niang', 4), ['mind', 3]],
      },
    },
    {
      text: '「每年七月初七，你去平原上找什麼？」',
      show: (s) => flag(s, 'yn_wait') && !flag(s, 'yn_plain'),
      out: {
        text: '「找他的星。」她說。\n\n「人走了，星就落下來，落在那片平原上。你去看過沒有？一顆一顆的，撿起來，讀得到是誰。」\n\n「我每年七月初七去走一圈，走一整夜。」\n\n「找到過嗎？」\n\n「沒有。」她說。她好像很高興。\n\n「沒有，就是還沒有落下來。」',
        effects: [...told('yn_plain', 'yun_niang', 6), ['mind', 3], ['sysexp', 15], ['log', '雲娘每年七月初七到落星原找一顆星。找不到，她就高興']],
      },
    },
    {
      text: '「我去摸了天。」',
      show: (s) => skyTouched(s) != null && flag(s, 'yn_wait') && !flag(s, 'yn_letter'),
      out: {
        text: '「我在上面寫過一封信。」雲娘說。\n\n「剛來的那一年。我想，他要是在那一面，說不定看得見。」\n\n「寫了什麼？」\n\n「就一句。」她有點不好意思，「天腳往東幾步，有一道褶子，在褶子裡頭。你要是路過，替我看看，還在不在。」',
        effects: [...told('yn_letter', 'yun_niang', 6), ['mind', 2], ['sysexp', 15], ['log', '雲娘在天上寫過一封信，託你路過的時候去看看']],
      },
    },
    {
      text: '「你寫的那一行，還在。」',
      show: (s) => flag(s, 'yn_letter') && (flag(s, 'tj_print_seen') || !!s.seen.tj_letter_read) && !flag(s, 'yn_told_letter'),
      out: {
        text: (s) =>
          flag(s, 'tj_print_seen')
            ? '「還在就好。」她說。\n\n你沒有走。她看了看你。\n\n「旁邊那個印子，」雲娘說，「你也看見了。」\n\n「……你知道？」\n\n「我每年去看一次。」她低下頭，往爐子裡添了一塊不知道是什麼的東西，火旺了一點，「它每年，都深一點。」\n\n過了一會兒，她又說：「我沒有告訴' + (his(s) ? '他們兩個' : '他') + '。你也別說。」'
            : `「還在就好。」她說。\n\n水開了。她提起壺，把${his(s) ? '四隻碗' : '碗'}都燙了一遍。`,
        effects: (s) => [...told('yn_told_letter', 'yun_niang', 8), ['mind', 3], ...(flag(s, 'tj_print_seen') ? [['flag', 'yn_print'], ['insight', 2], ['sysexp', 20], ['log', '雲娘早就知道那個指印：它每年都深一點']] : [['sysexp', 8]])],
      },
    },
    {
      text: '「門裡的人說，叫你們回去。」',
      show: (s) => flag(s, 'gate_go_home') && !flag(s, 'yn_go_home'),
      out: {
        text: '雲娘笑了。\n\n「他每回都這麼說。」\n\n「你們也敲過門？」\n\n「敲過。」她說，「我敲的時候，他問我，外面冷不冷。我說不冷，有火。」\n\n她指了指那堆火。\n\n「他說，那就好。」',
        effects: [...told('yn_go_home', 'yun_niang', 8), ['mind', 4], ['sysexp', 15]],
      },
    },
    {
      // (3.2) 化神丹 (world/huashen.js; content/events/huashen.js): the three of them here have been through that gate
      text: (s) => (s.player.realm >= 5 ? '「你那把壺的壺底，刻著什麼？」' : '「化神這一關，你是怎麼過的？」'),
      show: (s) => s.player.realm >= 4 && !flag(s, 'recipe_huashen'),
      out: {
        text: (s) =>
          `${s.player.realm >= 5 ? '「你現在才問。」雲娘說。' : '雲娘沒有馬上說。'}她把壺裡的水倒了，把壺翻過來，用袖子擦了擦壺底。\n\n煙灰底下，刻著幾行很小的字：\n\n九葉玄蓮一朵，要開著的。\n脈望一枚。\n五色石三塊。\n小火。\n\n最底下還有一行：一生兩顆，第三顆是水。\n\n「誰刻的？」\n\n「在這裡等過的人。」她說，「他說他用不著了，又怕後來的人要，就刻在天天用的東西上。」\n\n「你吃了幾顆？」\n\n「我沒有吃。」雲娘把壺翻回來，添了水，「那時候，這把壺還在別人手裡。」`,
        effects: [...told('recipe_huashen', 'yun_niang', 6), ['insight', 1], ['sysexp', 20], ['log', '雲娘那把壺的壺底，刻著化神丹的方子：開著的玄蓮、脈望、五色石']],
      },
    },
    {
      text: '「這三樣，去哪裡找？」',
      show: (s) => flag(s, 'recipe_huashen') && !flag(s, 'yn_three'),
      out: {
        text: '「蓮在雲夢大澤。」她說，「一株一百年開一回，開在夏天，開三個月。哪一年、哪一株，澤邊那戶打魚的記著。」\n\n「脈望在蠹穴。蠹魚吃書，吃到『神仙』兩個字，吃上三回，就變成那個。牠怕光。黑的地方抓不住牠，像抓一把頭髮。要把牠趕到光裡去。」\n\n「怎麼趕？」\n\n「從裡面，往外面。」\n\n「五色石，補天坑那些石頭人的肚子裡就有。」她想了想，「牠們走得慢。」',
        effects: [...told('yn_three', 'yun_niang', 4), ['discover', 'yunmeng'], ['discover', 'duxue'], ['discover', 'butian'], ['sysexp', 10], ['log', '雲娘說：玄蓮在雲夢大澤，脈望在蠹穴，五色石在補天坑']],
      },
    },
    { text: '走開。', out: {} },
  ],
};

/** 七月初七: over the plain with her, till morning. */
const walk = {
  id: 'yn_seventh',
  trigger: ['visit', 'explore'],
  npc: 'yun_niang',
  poi: 'hm_stove',
  nodes: HM,
  priority: 10,
  cooldown: 300,
  cond: (s) => flag(s, 'hm_met') && seventh(s) && alive(s, 'yun_niang'),
  title: '七月初七',
  text: (s) =>
    join([
      '爐子上的水熄了。雲娘換了一件乾淨的衣裳，正在把頭髮梳起來。',
      flag(s, 'yn_plain') ? '「今天初七。」她說，「你來得正好。」' : '「今天初七。」她說，「我要去平原上走一圈，找一顆星。天亮就回來。你去不去？」',
    ]),
  choices: [
    {
      text: '「我陪你走。」',
      out: {
        text: (s) =>
          join([
            '你們走了一整夜。\n\n她走得很慢。每一顆星，她都蹲下來，用手擋著光，看一眼，再放回原來的地方，擺正。',
            variant(s, [
              '「這一顆是個賣糖人的。」她說，「我認得他，三十年了。」',
              '「這一顆去年還沒有。」她說。她看了很久，沒有說是誰。',
              '有一顆特別亮。她的手停了一下，才伸過去。看完，她長長地吐了一口氣：「不是。」',
            ]),
            '天亮的時候，你們走到了平原的盡頭。\n\n「沒有。」雲娘說。\n\n她笑了起來，笑得像個小姑娘。\n\n「走吧，回去燒水。」',
          ]),
        effects: (s) => [
          ['hours', 10], ['favor', 'yun_niang', 10], ['mind', 6], ['insight', 1],
          ...(flag(s, 'yn_walked') ? [] : [['flag', 'yn_walked'], ['flag', 'yn_plain'], ['sysexp', 40], ['log', '七月初七，陪雲娘在落星原上走了一夜。沒有找到，她很高興']]),
        ],
      },
    },
    { text: '「你去吧。火我看著。」', out: { text: '你在火邊坐了一夜。\n\n天亮的時候，她從平原上走回來，裙角都是露水。\n\n「沒有。」她遠遠地就說，揚了揚手。', effects: [['hours', 10], ['favor', 'yun_niang', 5], ['mind', 3], ['flag', 'yn_plain']] } },
  ],
};

// ── the board, the stove, the fire ──

const board = {
  id: 'hm_board_look',
  trigger: 'explore',
  poi: 'hm_board',
  nodes: HM,
  title: '一盤棋',
  text: (s) => {
    const seen = tqOf(s)?.board;
    const n = boardMoves(s);
    return join([
      seen == null ? '棋盤是一整塊黑石頭磨的，邊上磨得發亮。盤上黑白交錯，你數了數。' : seen === n ? '盤上還是老樣子。' : null,
      seen == null
        ? `${cnWhole(n)}手。\n\n「下了${ago(s, 800)}年。」${his(s) ? '衍九說，「我走一步，一盞茶。他走一步，三年。」' : '不鞘說。過了一會兒，他又說：「是我慢。」'}`
        : seen === n ? `${cnWhole(n)}手。${!his(s) ? '' : boardTurn(s) === 'bu_qiao' ? '輪到不鞘。' : '輪到衍九。'}` : `${cnWhole(n)}手。你上回來的時候，是${cnWhole(seen)}手。`,
      !his(s) ? '不鞘坐在這一邊，手伸到那一邊的罐子裡，拿出一枚黑子，落了下去。\n\n然後他坐直了，看著那一手，像是頭一回看見。'
        : boardTurn(s) === 'bu_qiao' ? '不鞘捏著一枚白子，看著右下角。他已經這樣看了很久。' : '衍九捏著一枚黑子，抬手，又放下了。「他這一步，」他說，「想了三年。我總得裝作想一想。」',
    ]);
  },
  choices: [
    {
      text: '指一指右下角。',
      show: (s) => !flag(s, 'hm_kibitz'),
      out: {
        text: (s) => `${his(s) ? '兩個人一起抬起頭' : '不鞘抬起頭'}，看著你。\n\n${his(s) ? '誰也' : '他'}沒有說話。\n\n「${ago(s, 300)}年前，」雲娘在爐子那邊說，「也有一個人指過。」\n\n「後來呢？」\n\n「就是你坐著的那塊石頭。」\n\n你站了起來。\n\n「她說笑的。」${his(s) ? '衍九' : '不鞘'}說。過了一會兒，他又補了兩個字：「大概。」`,
        effects: [['flag', 'hm_kibitz'], ['mind', 3], ['favor', 'yun_niang', 3], (x) => { tqState(x).board = boardMoves(x); }],
      },
    },
    { text: '看一會兒，走開。', out: { effects: [['hours', 1], (x) => { tqState(x).board = boardMoves(x); }] } },
  ],
};

const stove = {
  id: 'hm_stove_look',
  trigger: 'explore',
  poi: 'hm_stove',
  nodes: HM,
  title: '茶爐',
  text: (s) =>
    join([
      '一隻小小的泥爐，一把黑鐵壺。爐子裡沒有炭，燒的是從火堆裡借來的一點火。',
      `爐邊一排碗。${standing(s)}；倒扣著的，${flag(s, 'hm_bowls') ? `一共${turned(s)}隻。` : '有長長的一排。'}`,
      // (3.2) 化神丹's 丹方 (yn_visit)
      flag(s, 'recipe_huashen') ? '壺底那幾行字，又被煙燻黑了。' : s.player.realm >= 4 ? '水開了，壺在爐子上輕輕地晃。壺底好像刻著字，燻黑了，看不清。' : '',
    ]),
  choices: [
    {
      text: '數一數倒扣著的碗。',
      show: (s) => !flag(s, 'hm_bowls'),
      out: {
        text: (s) => `${turned(s)}隻。\n\n「都是在這裡等過的人。」雲娘說，「走了的，碗就扣過來。」\n\n「走了，是去哪裡？」\n\n「有的是年歲到了。有的說不等了，往西走，走進天裡去了。」她說，「有一個，就是坐在那裡，喝完了一碗茶。」\n\n她拿起最邊上的一隻，擦了擦，${flag(s, 'hm_less') ? '看了一會兒，' : ''}又扣了回去。`,
        effects: [['flag', 'hm_bowls'], ['mind', 2], ['insight', 1], ['sysexp', 12], ['log', (s) => `候門坡的茶爐邊，倒扣著${turned(s)}隻碗`]],
      },
    },
    { text: '走開。', out: {} },
  ],
};

/** …and what the two of them do, with the third gone ((3.2) his star in your hand: it has a place at the board). */
const TWO = (s) => [
  '夜裡，兩個人坐在火邊。沒有星，也沒有月亮，天上黑得像一塊布。\n\n「他要是在，」雲娘忽然說，「這時候，該說他昨天夢見什麼了。」\n\n不鞘想了想。\n\n「夢見他當皇帝。」他說。\n\n「他當過。」雲娘說。\n\n火啪地響了一聲。',
  '夜裡，火堆邊上。\n\n「門要是開了，」雲娘忽然說，「你第一件事做什麼？」\n\n「還劍。」不鞘說。\n\n過了一會兒，他又說：「先去告訴他一聲。」',
  '夜裡，不鞘忽然開口了。\n\n「我的師父，」他說，「怕貓。」\n\n雲娘看著他，等著。\n\n等了很久。\n\n「就這樣。」不鞘說。',
  ...(has(s, 'yan_star') ? ['夜裡，你把那顆很小的星拿出來，放在棋盤邊上。它亮了一下。\n\n不鞘看了它一眼，把黑子的罐子，往那邊推了推。\n\n「輪到他了。」他說。'] : []),
];

/** By night, now and then: what the three of them talk of. */
const talk = {
  id: 'hm_night_talk',
  trigger: 'explore',
  nodes: HM,
  cooldown: 90,
  cond: (s) => flag(s, 'hm_met') && night(s),
  title: '火邊',
  text: (s) =>
    variant(s, !his(s) ? TWO(s) : [
      '夜裡，三個人都坐在火邊。沒有星，也沒有月亮，天上黑得像一塊布。\n\n「門要是開了，」雲娘忽然說，「你們第一件事做什麼？」\n\n「走進去。」衍九說。\n\n「還劍。」不鞘說。\n\n「你呢？」他們問她。\n\n「燒水。」雲娘說，「他走了那麼遠的路，一定渴了。」',
      '夜裡，火堆邊上。\n\n「我昨天夢見我當皇帝。」衍九說。\n\n「你當過。」不鞘說。\n\n「夢裡，那抄本是空的。」他說，「我坐在上面，一句話也說不出來。滿朝的人都在等。」\n\n沒有人說話。\n\n「後來我說，」他看著火，「今天天氣不錯。」\n\n「然後呢？」\n\n「然後我就笑醒了。」',
      '夜裡，不鞘忽然開口了。\n\n「我的師父，」他說，「怕貓。」\n\n衍九和雲娘都看著他，等著。\n\n等了很久。\n\n「就這樣。」不鞘說。',
    ]),
  choices: [{ text: '在火邊坐到天亮。', out: { effects: [['hours', 6], ['mind', 3], ['hp', 0.6], ['mp', 0.6]] } }, { text: '走開。', out: {} }],
};

// ── the gate, on 不周山 ──

/** Which of his answers comes next (after the first): each once; what he would say of the three needs them met. */
const SAID = [
  ['year', () => true],
  ['snow', () => true],
  ['play', () => true],
  ['five', (s) => flag(s, 'hm_met')],
  ['sleep', () => true],
  ['hand', () => true],
];
const nextSaid = (s) => SAID.find(([id, ok]) => !tqOf(s)?.said?.[id] && ok(s))?.[0] || null;
const allSaid = (s) => SAID.every(([id]) => tqOf(s)?.said?.[id]);
const mark = (id) => (s) => {
  (tqState(s).said ||= {})[id] = s.day;
  knocked(s);
};
/** Where a knock leads: 玄微, the first time he has his name back; the first answer; the next; or nothing. */
function answer(s) {
  if (!gateListens(s)) return allSaid(s) ? 'back' : 'silent';
  if (awake(s) && !tqOf(s)?.him) return 'him';
  if (!knocks(s)) return 'first';
  return nextSaid(s) || (allSaid(s) ? 'back' : 'silent');
}
/** What he will answer to what everyone asks. */
const ASKED = [
  { text: '「天河，是誰斷的？」', out: { text: '門裡靜了很久。\n\n「不是我。」他說。\n\n「那是誰？」\n\n「……回去吧。」' } },
  { text: '「門，什麼時候開？」', out: { text: '「別等。」他說。\n\n說完，他好像想起了什麼，又說了一遍，聲音低了一點：\n\n「別等了。回去吧。」' } },
  { text: '「你是誰？」', out: { text: '「看門的。」他說。\n\n跟三千年前一樣的三個字。\n\n「回去吧。」' } },
];

const gate = {
  id: 'bz_knock',
  trigger: 'explore',
  poi: 'bz_gate',
  nodes: ['buzhou'],
  priority: 5,
  cond: (s) => (s.sys?.frags || []).includes('frag_snow'),
  title: '天門',
  steps: {
    start: {
      text: (s) =>
        knocks(s)
          ? join(['門還關著。', allSaid(s) ? '你知道他的手，就放在門的那一面。' : '門裡那一片夜，那一條斷了的河，隔著一層石頭，安安靜靜的。'])
          : '門裡是夜。滿天的星，一條流到一半就斷了的河。\n\n你伸手去摸，手被擋住了：是石頭。那一片夜，在石頭的裡面，像冰底下的水。\n\n門是關著的。一直都是關著的。\n\n石門上沒有字，只有一個掌印，按得很深。',
      choices: [
        { text: (s) => (allSaid(s) ? '輕輕地，敲三下。' : '敲門。'), out: { next: answer } },
        {
          text: '把手放進那個掌印裡。',
          show: (s) => !flag(s, 'bz_palm'),
          out: { text: '掌印比你的手大一圈。你把手放進去，指頭剛好差一節。\n\n石頭是溫的。按下去的那個人，用了很大很大的力氣，五根指頭，根根都陷進了石頭裡。', effects: [['flag', 'bz_palm'], ['insight', 1], ['sysexp', 8]] },
        },
        { text: '走開。', out: {} },
      ],
    },
    // the first time (the system not yet itself)
    first: {
      effects: [mark('first')],
      text: (s) =>
        join([
          '你敲了三下。\n\n聲音不大。可是整座山，都跟著輕輕地響了一下。',
          '門裡很久沒有聲音。',
          '「又來一個。」',
          '是一個男人的聲音，很沙，像很久沒有說過話。',
          s.sys?.bound ? '「你身上那個，」他說，「不說話？」\n\n系統沒有「叮」。你等了一會兒，它還是沒有「叮」。' : '「一個人來的？」他說。',
        ]),
      choices: ASKED.map((c) => ({ ...c, out: { ...c.out, effects: [['flag', 'bz_knocked'], ['insight', 4], ['mind', 4], ['sysexp', 60], ['log', '在不周山頂敲了天門：門裡有人說，「又來一個。」']] } })),
    },
    // 玄微, at the gate again
    him: {
      effects: [
        (s) => {
          tqState(s).him = s.day;
        },
        mark('first'),
      ],
      text: (s) =>
        join([
          '你敲了三下。\n\n聲音不大。可是整座山，都跟著輕輕地響了一下。',
          '門裡很久沒有聲音。',
          flag(s, 'bz_knocked') ? '「又是你。」' : '「又來一個。」\n\n是一個男人的聲音，很沙，像很久沒有說過話。',
          '玄微開口了。不是在你腦子裡——他借了你的聲音。',
          '「是我。」他說，「三千年前，敲了七天的那一個。」',
          '門裡靜了很久，很久。',
          '「……你怎麼還在敲。」',
        ]),
      choices: ASKED.map((c) => ({
        ...c,
        out: {
          text: `${c.out.text}\n\n你往回走的時候，玄微說：「他沒有睡。」\n\n「什麼？」\n\n「我說了一個字，他就聽見了。」玄微說，「三千年，他一直沒有睡。」`,
          effects: [['flag', 'bz_knocked'], ['flag', 'bz_him'], ['insight', 5], ['mind', 6], ['sysexp', 80], ['log', '在不周山頂敲了天門。玄微說：「是我。三千年前，敲了七天的那一個。」']],
        },
      })),
    },
    silent: {
      text: '你敲了三下。\n\n沒有人應。\n\n他在裡面。你知道他在。',
      choices: [{ text: '走開。', out: { effects: [['hours', 1]] } }],
    },
    // he knocks back
    back: {
      text: '你敲了三下，很輕。\n\n過了一會兒，門裡也敲了三下。\n\n一樣輕。',
      choices: [{ text: '在門前坐一會兒。', out: { effects: [['hours', 2], ['mind', 2]] } }],
    },

    year: {
      effects: [mark('year')],
      text: '你敲了三下。\n\n「今年，」門裡的人忽然問，「是哪一年？」',
      choices: [
        {
          text: (s) => `「${yearWords(yearNow(s))}。」`,
          out: {
            text: '「天元？」他說，「那是什麼？」\n\n「年號。從天河斷了以後算起。」\n\n門裡靜了一會兒。\n\n「……他們把那一天，」他說，「當成第一年了。」\n\n你聽見他在數。數了很久。\n\n「三千年。」他說，「原來已經三千年了。」',
            effects: [['insight', 2], ['mind', 2], ['sysexp', 25], ['log', '門裡的人問，今年是哪一年']],
          },
        },
      ],
    },
    snow: {
      effects: [mark('snow')],
      text: '你敲了三下。\n\n「外面，」他說，「還下雪嗎？」\n\n「下。」\n\n「什麼味道？」',
      choices: [
        { text: '「像鐵。」', out: { text: '「對。」他說，「像鐵。」\n\n過了很久，你聽見門的那一邊，有人深深地吸了一口氣。', effects: [['mind', 4], ['sysexp', 20]] } },
        { text: '「沒有味道。」', out: { text: '「有的。」他說，「你再聞聞。」\n\n你又聞了聞。冷的，乾的，有一點像鐵。', effects: [['mind', 4], ['sysexp', 20]] } },
        { text: '「你開門，自己聞。」', out: { text: '他好像笑了一下。\n\n「不行。」他說，「冷。」', effects: [['mind', 4], ['sysexp', 20]] } },
      ],
    },
    play: {
      effects: [mark('play')],
      text: '你敲了三下。\n\n「你在裡面，」你問他，「做什麼？」\n\n「看。」\n\n「看什麼？」\n\n「看戲。」',
      choices: [
        {
          text: '「好看嗎？」',
          out: {
            text: (s) => join(['門裡很久沒有聲音。', '「從前好看。」他說，「現在，都是同一齣。」', awake(s) ? '「他看得見書。」玄微低聲說。' : '']),
            effects: [['insight', 2], ['mind', 2], ['sysexp', 20], ['log', '門裡的人在看戲：「現在，都是同一齣。」']],
          },
        },
      ],
    },
    five: {
      effects: [mark('five')],
      text: (s) => `你敲了三下。\n\n「坡下有${his(s) ? '三' : '兩'}個人，」你說，「在等你開門。」\n\n「${his(s) ? '三' : '兩'}個？」\n\n門裡的人好像愣了一下。\n\n「上回，」他說，「是五個。」`,
      choices: [
        {
          text: '（你想起了爐子邊上，那一排倒扣著的碗。）',
          out: { text: '「叫他們回去吧。」他說。\n\n「你自己跟他們說。」\n\n「說過了。」\n\n過了很久，他又問：「那個燒水的，還在？」\n\n「還在。」\n\n他沒有再說話。', effects: [['flag', 'gate_go_home'], ['mind', 2], ['insight', 1], ['sysexp', 20]] },
        },
      ],
    },
    sleep: {
      effects: [mark('sleep')],
      text: '你敲了三下。\n\n「你睡過沒有？」你問他。\n\n「沒有。」\n\n「三千年？」',
      choices: [{ text: '等他說話。', out: { text: (s) => join(['你等了很久，天色都變了。', '「不敢。」他說。', awake(s) ? '玄微嘆了一口氣。\n\n他早就說過：他不是不肯，他是不敢。' : '']), effects: [['hours', 2], ['insight', 2], ['mind', 2], ['sysexp', 20]] } }],
    },
    hand: {
      effects: [mark('hand')],
      text: '你抬起手，敲了三下。\n\n「你敲的時候，」門裡的人說，「輕一點。」\n\n「吵著你了？」\n\n「不是。」\n\n過了很久，他說：\n\n「我的手，就放在門的這一面。」',
      choices: [
        {
          text: '把手，放在門上。',
          out: {
            before: true,
            text: (s) => `你把手放了上去。\n\n隔著一層石頭，什麼聲音也沒有，什麼動靜也沒有。\n\n${!night(s) && s.tod >= 15 ? '你一直放到了天黑。' : '你放了很久，很久。'}\n\n石頭好像，暖了一點。`,
            effects: [['hours', 4], ['flag', 'gate_hand'], ['mind', 8], ['insight', 3], ['sysexp', 40], ['log', '門裡的人說，敲門的時候輕一點：他的手，就放在門的那一面']],
          },
        },
      ],
    },
  },
};

export default [meeting, yanjiu, game, buqiao, swords, yunniang, walk, board, stove, talk, gate];
