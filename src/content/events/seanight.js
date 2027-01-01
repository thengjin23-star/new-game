// 海上的血月 (2.2「擺渡人」, docs/2.2擺渡人做法.md 四「交給皇朝的」): the cards of the sea night (world/night.js SEA;
// its one watch is fought in world/combat.js as 1.3's three are). To the 客卿 who gave the finger to the court,
// 欽天監's letter, and the answer — draw the ring for them, keep out of it, or say yes and stand with the city; three
// days before, the warning (it wakes you out of a seclusion: core/actions.js); at dusk on the day, wherever you are,
// the moon rises red over the sea and 欽天監 begins its ring round 望潮城 — in the city, the side you take (you may
// change your mind from what the letter said); dawn; and after it, what the court and the city make of you. One the
// city will not forgive finds nobody in its tavern who will talk (world/factions.js seaShuns).
import { flag, alive, met } from '../helpers.js';
import { DAYS_PER_YEAR, START_YEAR } from '../../core/calendar.js';
import { seaShuns, addRep, repOf } from '../../world/factions.js';
import { addInk, pageOf } from '../../world/page.js';
import { SEA, SEA_PLACES, nightOf, nextWatch, leaveField, hoursToDawn, settle, watchNow, seaNightAfter, yearText } from '../../world/night.js';

/** The system has woken and remembers its name: it speaks as 玄微. */
const awake = (s) => flag(s, 'sys_awakened');
/** The sea night itself (after dawn it is no longer tonight's: world/night.js tonight is 1.3's again). */
const seaOf = (s) => s.vars?.seaNight || null;
/** Hours to dawn, as an effect. */
const toDawn = (x) => [['hours', hoursToDawn(x)]];
/** A 七月十五, written out. */
const dateOf = (d) => `天元${yearText(START_YEAR + Math.floor(d / DAYS_PER_YEAR))}年七月十五`;
/** Put you somewhere, on your feet (the walk, the flight or the boat this broke into is over). */
const putAt = (x, X, Y) => {
  x.world.x = X;
  x.world.y = Y;
  x.world.region = null;
  x.world.moved = true;
  x.world.fly = null;
};
/** In 望潮城 now (the night's place). */
const inCity = (s) => nightOf(s)?.place === 'wangchao';
/** Is the ring still being drawn (its one watch not yet over)? */
const drawing = (s) => watchNow(s) <= SEA.watches;
/** Into the watch — or, come after it is over, on to dawn. */
function onward(x) {
  if (nextWatch(x) > SEA.watches) x.queue.push('sn_dawn');
}
/** Take a side in the city, and into the watch. */
const take = (path) => (x) => {
  x.vars.seaPath = path;
  const n = nightOf(x);
  if (n) n.took = path;
  onward(x);
};
/** Watch it until dawn (the night goes on without you). */
const watchTillDawn = (x) => [(y) => { leaveField(y); }, ...toDawn(x), (y) => { y.queue.push('sn_dawn'); }];
/** The answer to the letter: what you said you would do; and the night's day is set. */
const answer = (said, log) => [
  ['flag', 'sn_letter'],
  (y) => {
    y.vars.seaSaid = said;
    y.vars.seaPath = said;
    y.vars.seaNightDay = seaNightAfter(y.day);
  },
  ['log', log],
];
/** 潮娘, as you know her (a stranger's name is not given away). */
const chaoName = (s) => (met(s, 'chao_niang') ? '潮娘' : '一個穿灰布衣裳的女人');

/** What the moon is like from where you are, and the ring, if you can see it. */
function moonText(s) {
  const n = nightOf(s);
  const lines = ['戌時，月亮從海上升了起來。是紅的。'];
  if (n?.place === 'wangchao') {
    lines.push('海面上一片紅光，潮水一下子停住了，像一塊凝住的血。');
    if (drawing(s)) {
      lines.push('望潮城的屋頂上，不知道什麼時候站滿了人——穿星官的衣裳，手裡都握著一支筆。城外的海面上，一道紅線亮了起來，從南邊的港口開始，一點一點地往兩頭爬。');
      if (alive(s, 'chao_niang')) {
        lines.push(flag(s, 'sn_told')
          ? '城東的石牆上，潮娘一個人站著。她說過，那一角她守。'
          : `散修會館的屋頂上，${chaoName(s)}一個人站著，看著那道紅線。`);
      }
      lines.push('望潮樓的樓頂上，衛長庚背著手，看著天。');
      if (s.vars.seaSaid === 'court') lines.push('一個星官從屋頂上跳下來，把一支筆遞到你面前：「客卿，監正等你。」');
    } else {
      lines.push('城外的海面上，一道紅線繞著城，已經合上了。屋頂上的星官們收起了筆。');
    }
  } else if (n?.place === 'sea') {
    lines.push('海面上一片紅光，潮水一下子停住了。望潮城的方向，海面上亮起了一道紅線，一點一點地往兩頭爬——要把城圈起來。');
  } else {
    lines.push(s.world?.map === 'guixu'
      ? '西邊的海上，紅光一片。望潮城那頭，海面上亮起了一道細細的紅線。'
      : '海的那一邊，天紅了一角，像燒起來。你在這裡，看得見，搆不著。');
  }
  lines.push(awake(s)
    ? (n?.place === 'wangchao' && drawing(s) ? '玄微的聲音很低：「圈要合上了。你站哪一邊？」' : '玄微的聲音很低：「他們在海上畫圈。」')
    : '叮——偵測到大範圍天象異常。方位：海上。');
  return lines.join('\n\n');
}

/** What came of it, as you see it (or hear it) after dawn: the ring, the court and the city, the dead, the strokes. */
function afterText(s) {
  const n = seaOf(s);
  if (!n) return '天亮了。';
  const there = n.place === 'wangchao';
  const chao = alive(s, 'chao_niang');
  const lines = [];
  if (n.took === 'city') {
    if (n.ring === 'broken') {
      lines.push('天亮以後，城外的海面上，那道紅線還在——繞著城，從南邊的港口一直爬到北邊的岬角。到了城東那一角，斷了。斷口上的墨，被潮水一點一點地沖淡。');
      if (chao) lines.push(`${chaoName(s)}從城東的石牆上下來${n.down?.chao_niang ? '，胳膊上纏著布' : ''}。她看了你一眼：「海上的事，上了岸就不算數。」\n\n她停了停：「這一件，算。」`);
      lines.push('衛長庚的船天一亮就走了。走以前，一個星官找到你，收走了你的客卿金牌，又替監正捎了一句話：\n\n「這一回，是你替我擱的筆。」');
    } else {
      lines.push('天亮以後，城外的海面上，那道紅線合上了。城東那一角，沒有守住。');
      if (chao) lines.push(`${chaoName(s)}站在城東的石牆上，看著那道紅線，看了很久。「你盡力了。」她說。`);
      lines.push('衛長庚的船天一亮就走了。一個星官找到你，收走了你的客卿金牌，一句話也沒有說。');
    }
  } else if (n.took === 'court') {
    lines.push('天亮以後，城外的海面上，那道紅線合上了。你畫的那一段，最紅。');
    if (n.held?.[1]) lines.push('衛長庚站在望潮樓的樓頂上，看了很久。「補上了。」他說。\n\n午後，宮裡的賞賜送到了船上：一面周天星盤，盤上的星位，跟昨夜天上的一模一樣。');
    lines.push('城裡沒有人跟你說話。你走過散修會館的門口，有人朝你的腳邊啐了一口。');
  } else {
    lines.push(there ? '天亮以後，城外海面上的那道紅線，合上了。你沒有動手。' : '消息是從望潮城傳出來的：那一夜，欽天監在城外的海面上畫了一個圈，畫成了。');
  }
  if (n.ring === 'drawn') {
    lines.push(n.dead ? `城裡有${n.dead}個散修，沒有熬過那一夜。他們本來早就該死了——命簿上是這麼寫的。` : '城裡的散修，一個也沒有少。');
    if (n.hurt) lines.push(`還有${n.hurt}處，門板上落了紅痕，人還在。`);
    lines.push('一年之內，望潮城裡寫得住墨了。');
  }
  const parts = [];
  if (n.blocked) parts.push(`你擋下${n.blocked}筆`);
  if (n.cut) parts.push(`斬斷${n.cut}筆`);
  lines.push(`這一夜，望潮城落了${n.total || 0}筆${parts.length ? `；${parts.join('，')}` : ''}。${n.ring === 'broken' && n.total ? '圈斷了，落下來的筆，一筆也沒有寫住。' : ''}`);
  return lines.join('\n\n');
}

/** How it went, for the card after dawn: with the city ('broken' | 'city'), for the court ('drew' | 'court'), or neither. */
function outcomeOf(s) {
  const n = seaOf(s);
  if (n?.took === 'city') return n.ring === 'broken' ? 'broken' : 'city';
  if (n?.took === 'court') return n.held?.[1] ? 'drew' : 'court';
  return n?.place === 'wangchao' ? 'aside' : 'away';
}
/** Favor with one of the city's, if you have met them (a stranger's name is not given away on a chip). */
const favorIf = (id, d) => (y, ctx, report) => {
  const p = y.npcs[id];
  if (!p?.met) return;
  p.favor = Math.max(-100, Math.min(100, p.favor + d));
  report?.chips?.push({ text: `${p.name} 好感${d > 0 ? '上升' : '下降'}`, tone: d > 0 ? 'good' : 'bad' });
};
/** The court's gold plate, taken back (if you still have it). */
const REVOKED = [['item', 'qintian_jinpai', -1], ['flag', 'court_token_revoked'], ['rep', 'tianyan', -40]];

export default [
  // ── (to 欽天監's 客卿) the letter: the night, and what you will do ──
  {
    id: 'sn_letter',
    trigger: 'scheduled',
    once: true,
    title: '欽天監的信',
    text: (s) =>
      [
        '夜裡，你那塊客卿金牌亮了一下。第二天早上，金牌底下壓著一封信，信封上蓋著欽天監的印。沒有人看見是誰放的。',
        '信是衛長庚親筆寫的，字很瘦：',
        `「客卿：\n\n三千年來，命簿上漏掉的人，十個裡有七個去了無盡海。漏得最兇的，是望潮城——城裡的散修，多半是早該死、卻沒有死的人。\n\n${dateOf(seaNightAfter(s.day))}，中元。監裡出海，在望潮城外畫一個朱墨的圈。圈住的那一塊，墨就寫得住。\n\n監裡管這叫：把望潮城那一頁，補回去。\n\n那一夜，請客卿到場。」`,
        '信的最後一行，墨重了一點：「城裡的人，不會願意。」',
        ...(awake(s) ? ['玄微說：「他要的不是你到場。是要你拿筆。」'] : []),
      ].join('\n\n'),
    choices: [
      {
        text: '回信：到時候，我替你們畫。',
        out: { text: '你寫了回信，壓在金牌底下。第二天早上，信不見了。', effects: answer('court', '回了欽天監的信：七月十五，替他們在望潮城畫圈') },
      },
      {
        text: '回信說好——到時候，站到城那一邊去。',
        out: { text: '你在回信上寫了一個「好」字，壓在金牌底下。\n\n那一夜你會站在哪裡，信上沒有寫。', effects: answer('city', '回了欽天監的信，說好。七月十五，站在望潮城那一邊') },
      },
      {
        text: '不回信。',
        out: { text: '你把信收了起來。金牌又亮了兩夜，後來就不亮了。', effects: answer('aside', '收到欽天監的信：七月十五，望潮城。沒有回') },
      },
    ],
  },

  // ── three days before ──
  {
    id: 'sn_warn',
    trigger: 'scheduled',
    once: true,
    cond: (s) => !s.vars?.seaNight,
    title: '天象',
    text: (s) =>
      `叮——天象異常。\n\n${
        awake(s)
          ? '玄微說：「三天以後，七月十五。這一回，月亮紅在海上。」\n\n「欽天監的船，已經在路上了。」'
          : '叮——三日後，月相異常。方位：海上。本系統建議宿主：留意。'
      }`,
    choices: [{ text: '記下了。', out: { effects: [['flag', 'sn_warned'], ['sysexp', 5]] } }],
  },

  // ── dusk: the moon rises red over the sea, wherever you are ──
  {
    id: 'sn_rise',
    trigger: 'scheduled',
    title: '海上的血月',
    text: (s) => moonText(s),
    choices: [
      {
        text: '站到城那一邊去，守城東那一角。',
        show: (s) => inCity(s) && drawing(s),
        out: { text: '你朝城東跑過去。圈還沒有畫到那裡。', effects: [take('city'), ['log', '海上血月那一夜，站在望潮城那一邊']] },
      },
      {
        text: '接過筆，替欽天監畫。',
        show: (s) => inCity(s) && drawing(s),
        out: { text: '你接過了筆。筆桿是涼的，筆尖上的墨，紅得發黑。', effects: [take('court'), ['log', '海上血月那一夜，替欽天監畫圈']] },
      },
      {
        text: '不動手。',
        show: (s) => inCity(s) && drawing(s),
        out: {
          text: '你找了個屋簷底下坐著。屋頂上的星官看了你一眼，沒有說話。\n\n那道紅線一點一點地爬，你看了一夜。',
          effects: (x) => [(y) => { y.vars.seaPath = 'aside'; }, ...watchTillDawn(x)],
        },
      },
      {
        text: '等天亮。',
        show: (s) => inCity(s) && !drawing(s),
        out: { effects: (x) => [(y) => { y.vars.seaPath = 'aside'; }, ...watchTillDawn(x)] },
      },
      {
        text: '趕回望潮城。',
        show: (s) => nightOf(s)?.place === 'sea',
        out: {
          text: '你朝望潮城趕過去。那道紅線爬得比你快。',
          effects: [['hours', 1], (x) => {
            const n = nightOf(x);
            n.place = 'wangchao';
            n.late = true;
            putAt(x, SEA_PLACES.wangchao.at[0], SEA_PLACES.wangchao.at[1] + 40);
            x.queue.push('sn_rise');
          }],
        },
      },
      {
        text: '看著，直到天亮。',
        show: (s) => !inCity(s),
        out: {
          text: (s) => (nightOf(s)?.place === 'sea' ? '你看了一夜。那道紅線繞著望潮城爬了一圈，合上了。' : '天邊紅了一夜。天快亮的時候，才一點一點暗下去。'),
          effects: (x) => watchTillDawn(x),
        },
      },
    ],
  },

  // ── you left the city in the middle of the watch (world/combat.js nightTick) ──
  {
    id: 'sn_fled',
    trigger: 'scheduled',
    title: '離開戰場',
    text: '你跑出了城才停下來。回頭看，城外海面上的那道紅線還在爬。\n\n這一夜剩下的時間，那裡沒有你。',
    choices: [{ text: '等天亮。', out: { effects: (x) => [...toDawn(x), (y) => { y.queue.push('sn_dawn'); }] } }],
  },

  // ── you went down in the middle of it (world/combat.js nightFell) ──
  {
    id: 'sn_fell',
    trigger: 'scheduled',
    title: '倒下',
    text: '望潮城的石板路很涼。你倒下去的時候，看見城外那道紅線停了一停——然後接著往前爬。\n\n眼前一黑。',
    choices: [{ text: '……', out: { effects: (x) => [...toDawn(x), (y) => { y.queue.push('sn_dawn'); }] } }],
  },

  // ── dawn ──
  {
    id: 'sn_dawn',
    trigger: 'scheduled',
    title: '天亮',
    text: (s) => {
      const n = nightOf(s);
      const lines = ['寅時，月亮一點一點白了回去。海面上的紅光褪了，潮水又開始動了。'];
      if (n?.place === 'slept') lines.unshift('你醒過來的時候，天已經亮了。外頭的人都在說同一件事：昨夜海上的月亮是紅的，望潮城外頭，亮了一夜的紅線。');
      else if (n?.place === 'secl') lines.unshift('你出關的時候，七月十五已經過去了。外頭的人都在說：那一夜，海上的月亮是紅的。');
      else if (n?.place === 'shop') lines.unshift('七月十五已經過去了。來的客人都在說：那一夜，海上的月亮是紅的，望潮城外頭，亮了一夜的紅線。');
      else if (n?.fell) lines.unshift('你醒過來的時候，天快亮了。身上的傷口結了痂，四下裡一片狼藉。');
      lines.push(awake(s) ? '玄微很久沒有說話。' : '叮——天象異常結束。');
      return lines.join('\n\n');
    },
    choices: [
      {
        text: '天亮了。',
        out: {
          effects: (x) => [
            ...toDawn(x),
            (y) => { settle(y); },
            ['sysexp', 30],
            ['log', '海上血月那一夜，過去了'],
            ['rumor', '七月十五那一夜，海上的月亮紅得像血。欽天監的船泊在望潮城外，星官們在海面上畫了一夜的紅線。', 'arc'],
            (y) => { y.queue.push('sn_after'); },
          ],
        },
      },
    ],
  },

  // ── after dawn: what came of it — and what the court and the city make of you ──
  {
    id: 'sn_after',
    trigger: 'scheduled',
    once: true,
    title: '天亮以後',
    text: (s) => afterText(s),
    choices: [
      {
        // with the city, and the ring broken
        text: '……',
        show: (s) => outcomeOf(s) === 'broken',
        out: {
          effects: [
            ...REVOKED, ['rep', 'sea', 40], favorIf('chao_niang', 15), favorIf('deng_sou', 10), ['flag', 'sn_ring_broken'], ['sysexp', 30],
            ['log', '海上血月那一夜：站在望潮城那一邊，斷了欽天監的圈。客卿的金牌收回了'],
          ],
        },
      },
      {
        // with the city, and it closed all the same (stood to the end, or went down: the city thinks better of you)
        text: '……',
        show: (s) => outcomeOf(s) === 'city',
        out: {
          effects: [
            ...REVOKED, (y, ctx, report) => addRep(y, 'sea', seaOf(y)?.held?.[1] || seaOf(y)?.fell ? 15 : 5, report), favorIf('chao_niang', 5),
            ['log', '海上血月那一夜：站在望潮城那一邊，圈還是合上了。客卿的金牌收回了'],
          ],
        },
      },
      {
        // drawn for the court, the watch held: the reward — and the city will not forgive it, whatever it thought of you
        // before (不受歡迎 at the least)
        text: '……',
        show: (s) => outcomeOf(s) === 'drew',
        out: {
          effects: [
            ['flag', 'sea_court_drew'], ['item', 'xingpan', 1], ['ls', 2000], ['rep', 'tianyan', 30],
            (y, ctx, report) => addRep(y, 'sea', Math.min(-80, -40 - repOf(y, 'sea')), report),
            // (墨 +2: the brush was in your hand — onto your page now, or as it opens: world/page.js startInk)
            (y) => { if (pageOf(y)) addInk(y, 2); },
            favorIf('chao_niang', -30),
            ['log', '海上血月那一夜：替欽天監畫了望潮城的圈。宮裡賞了一面周天星盤'],
            ['rumor', '宮裡又賞了那個欽天監的客卿。京城的人說，這一回，是在海上替監裡畫了一個圈。', 'arc'],
          ],
        },
      },
      {
        // the court's pen taken, and the watch not held
        text: '……',
        show: (s) => outcomeOf(s) === 'court',
        out: { effects: [['flag', 'sea_court_drew'], ['rep', 'tianyan', 10], ['rep', 'sea', -40], favorIf('chao_niang', -20), ['log', '海上血月那一夜：拿了欽天監的筆，沒有畫完']] },
      },
      { text: '……', show: (s) => outcomeOf(s) === 'aside', out: { effects: [['log', '海上血月那一夜：在望潮城裡，沒有動手']] } },
      { text: '……', show: (s) => outcomeOf(s) === 'away', out: { effects: [['log', '海上血月那一夜：不在望潮城']] } },
    ],
  },

  // ── a city that will not forgive you: nobody in its tavern (or on 孤嶼) will talk ──
  {
    id: 'sn_shunned',
    trigger: 'inquire',
    nodes: ['wangchao', 'guyu'],
    priority: 50,
    cond: (s) => seaShuns(s),
    title: '沒有人說話',
    text: (s) =>
      s.player.loc === 'guyu'
        ? '島上的散修看見你，一個一個轉過身去。補網的接著補網，劈柴的接著劈柴。\n\n沒有人跟你說一句話。'
        : '你一進門，酒肆裡的說話聲就停了。\n\n掌櫃的把酒罈子往櫃檯底下一收：「打烊了。」\n\n窗外的天還亮著。',
    choices: [{ text: '走。', out: {} }],
  },
];
