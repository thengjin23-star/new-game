// (3.2) The 劫雲 that goes where you go (docs/3.2化神做法.md 一). You say where it may fall, and are told first what the place is
// like (lj_here); on the seventh day it says so itself (lj_due); in a town there is a reckoning afterwards (lj_town). And what
// the thunder is at all: told at the water of 雷澤, once you have been under it (lj_knife). The rules: world/leijie.js.

import { flag } from '../helpers.js';
import { cnCount } from '../../core/calendar.js';
import { applyEffects } from '../../core/effects.js';
import { callDown, cloudDays, findsYou, groundAt, livedThere, quietSpot } from '../../world/leijie.js';
import { pageEnd } from '../../world/page.js';
import { guardOf } from '../../world/guard.js';
import { addRep } from '../../world/factions.js';
import { pools } from '../../core/body.js';
import { NODES } from '../../world/map.js';

const join = (...parts) => parts.flat().filter(Boolean).join('\n\n');
const voice = (s, plain, his) => (!s.sys?.bound ? '' : flag(s, 'sys_awakened') ? his : plain);

/** What the place is like under it, and what that will mean. */
const PLACE = {
  plain: ['四周是空的。沒有樹，沒有屋子，也沒有水。', '雷要落，就只能落在地上。'],
  water: ['水就在旁邊。雲還沒有動，水面上已經起了一圈一圈的紋。', '雷愛往水裡去，落在你身上的會少幾道。可是它進了水，就貼著岸走。別挨著水站。'],
  wood: ['四周都是樹。風停了，一片葉子也不動。', '雷落過的地方，會燒一陣子。站得住腳的地方，會越來越少。'],
  town: ['屋簷挨著屋簷。雲底下，已經有人推開窗子往上看了。', '躲是夠躲的。可是雷落空了，打的就是別人的屋頂。'],
  marsh: ['這裡的雷，從來沒有停過。你頭上那朵雲還沒有動，水面上已經在響了，一聲應一聲。', '每一重都比別處密，還多一重；挨上一下，手腳會麻。留得下命的，這裡的雷留得下東西。'],
  under: ['頭頂上是石頭。你聽得見那朵雲在石頭上面走來走去，找不到縫。', '雷要下來，得先把石頭劈開。落下來的，就不只是雷了。'],
};

/** How the thunder finds you: what is on your page, and whether it can read it. */
function finds(s, ground) {
  if (findsYou(s)) {
    if (ground === 'water') return '雲裡的雷認得你的名字，會追著你落。水在旁邊，它會歪過去一半。';
    if (ground === 'under') return '雲裡的雷認得你的名字。石頭不認得。';
    return '雲裡的雷認得你的名字。它的第一道，會落在你站的地方。';
  }
  const end = pageEnd(s);
  if (end?.how === 'wash') return '你那一頁是空的。雷找不到你，只好亂落。';
  if (end?.how === 'write') return `你那一行，不是它寫的字。雷讀到一半，就不認得了，只好亂落。`;
  return '它還找不到你。雷會亂落，落在這一整片地方。';
}

/** The state you would go under it in. */
function shape(s) {
  const V = pools(s);
  if (s.player.injury > 0) return '你身上還帶著傷。';
  return V.hp < V.cap * 0.7 ? '你的氣血還沒有滿。' : '';
}
const left = (s) => (cloudDays(s) ? `它還等得了${cnCount(cloudDays(s))}天。` : '它今天就要落了。');
const keeper = (s) => (guardOf(s) ? `${s.npcs[guardOf(s)].name}站在不遠的地方，抬著頭看那朵雲。` : '');

const aloft = (s) => (s.world?.fly ? '先落地' : null);
const here = { text: '就在這裡。', out: { effects: [(x) => { callDown(x); }] } };

/** What mending comes to: so much a roof, twice that where somebody was under it. */
const priceOf = (s) => (s.vars.lj?.roofs || 0) * (s.vars.lj?.cleared ? 12 : 25);
const daysOf = (s) => Math.max(4, Math.min(20, Math.round((s.vars.lj?.roofs || 0) * 0.8) + 3));
/** Who has an opinion of what is done to the houses there (nobody asks for 青石鎮's, or a village's: only those who live there remember). */
const WHOSE = { luoxia_market: 'market', qingyun_sect: 'sect', linjiang: 'linjiang', linjiang_docks: 'linjiang', waicheng: 'tianyan', huangcheng: 'tianyan', wangchao: 'sea', wangchao_port: 'sea' };
/** What they think of you there, for what you did about it. */
function think(s, rep, favor, ctx, report) {
  const region = s.vars.lj?.region;
  if (WHOSE[region]) addRep(s, WHOSE[region], rep, report);
  applyEffects(s, livedThere(s, region).map((n) => ['favor', n.id, favor]), ctx, report);
}
const settled = (how) => (x) => { x.vars.lj.paid = how; };

export default [
  {
    id: 'lj_here',
    trigger: 'scheduled',
    title: '劫雲底下',
    text: (s, ctx) => {
      const ground = (ctx.data ||= {}).ground ||= groundAt(s);
      return join(PLACE[ground], finds(s, ground), keeper(s), shape(s), left(s));
    },
    choices: [
      { text: '就在這裡渡。', need: aloft, out: { effects: [(x) => { callDown(x); }] } },
      {
        text: '先叫大家走開，再渡。（半天）',
        show: (s, ctx) => (ctx.data?.ground ?? groundAt(s)) === 'town',
        need: aloft,
        out: {
          text: '你從街頭走到街尾，一家一家敲門。\n\n沒有人問為什麼。他們看看你頭上，抱起孩子，就走了。有一個老太太走到一半，又回去把灶裡的火滅了。\n\n天黑以前，街上只剩下狗，和你。',
          effects: [['hours', 6], (x) => { callDown(x, { cleared: true }); }],
        },
      },
      { text: '換個地方。', out: {} },
    ],
  },

  {
    id: 'lj_due',
    trigger: 'scheduled',
    title: '雲等不下去了',
    text: (s, ctx) => {
      const ground = (ctx.data ||= {}).ground ||= groundAt(s);
      return join(
        '天一下子暗得像半夜。',
        ground === 'under' ? '頭頂的石頭在響。灰一把一把往下掉。' : '風往上吹。你的袖子、地上的草葉、水窪裡的水，全往天上指。',
        PLACE[ground][1], finds(s, ground), shape(s),
      );
    },
    choices: [
      here,
      {
        text: '往沒有人的地方跑。',
        show: (s, ctx) => ctx.data?.ground === 'town' && !!quietSpot(s),
        out: {
          text: '你跑過一條街，又一條街。雲就在你頭頂上，一步也沒有落下。\n\n房子沒有了。你停下來，轉過身。',
          effects: [(x) => {
            const q = quietSpot(x);
            if (q) Object.assign(x.world, { x: q[0], y: q[1], region: null });
            callDown(x);
          }],
        },
      },
    ],
  },

  // ── afterwards, in a town ──
  {
    id: 'lj_town',
    trigger: 'scheduled',
    title: '屋頂',
    text: (s) => {
      const J = s.vars.lj || {};
      const n = cnCount(J.roofs || 1);
      return join(
        J.how === 'won' ? (J.cleared ? '走開的人，一個一個從街口回來了，仰著頭，找自己家的屋頂。' : '過了很久，才有人推開門。') : '你躺在街心。過了很久，才有人敢走過來，探了探你的鼻息。\n\n「還活著。」他說。聽不出來是高興，還是不高興。',
        `有${n}間屋子開了天窗，瓦碎了一地。${J.cleared ? '沒有人受傷。' : '一個老人坐在門檻上，右手用布吊著。有個孩子一直在哭，哄不住。'}`,
        '他們看看屋頂，看看你，誰也沒有先開口。',
      );
    },
    choices: [
      {
        text: (s) => `賠錢。（${priceOf(s)} 靈石）`,
        need: (s) => (s.player.ls >= priceOf(s) ? null : `靈石不足（需 ${priceOf(s)}）`),
        out: {
          text: '你一家一家敲門，一家一家給。有人收了，說了聲謝。有人收了，沒有說話。\n\n最後一家的老人數了兩遍，把多的推回來。「瓦錢就是瓦錢。」他說。',
          effects: [(x, ctx, report) => applyEffects(x, [['ls', -priceOf(x)]], ctx, report), (x, ctx, report) => think(x, x.vars.lj.cleared ? 2 : -4, x.vars.lj.cleared ? 1 : -1, ctx, report), settled('ls')],
        },
      },
      {
        text: (s) => `自己爬上去補。（${daysOf(s)} 天）`,
        need: (s) => (s.player.injury >= 2 ? '傷得太重，爬不上去' : null),
        out: {
          before: true,
          text: (s) => `你跟瓦匠借了一把梯子。\n\n第一間補完，漏。第二間補完，也漏。瓦匠在底下看，看到第三間，說：「差不多了。」\n\n補到最後一間，已經是${cnCount(daysOf(s))}天以後。底下有人遞了一碗水上來。碗口缺了一角，是他們家最好的那一只。`,
          effects: [(x, ctx, report) => applyEffects(x, [['days', daysOf(x)], ['mind', 3]], ctx, report), (x, ctx, report) => think(x, 8, 5, ctx, report), settled('hands')],
        },
      },
      {
        text: '走開。',
        out: {
          text: '你走到街口，沒有人攔你。\n\n身後有人把門關上了。一家，又一家。',
          effects: [
            (x, ctx, report) => think(x, x.vars.lj.cleared ? -12 : -25, x.vars.lj.cleared ? -5 : -10, ctx, report), settled('none'),
            ['rumor', (s) => `${NODES[s.vars.lj.region].name}落了一場雷，打壞${cnCount(s.vars.lj.roofs || 1)}間屋子。有人在街上渡劫，渡完，走了。`],
          ],
        },
      },
    ],
  },

  // ── what it is ──
  {
    id: 'lj_knife',
    trigger: 'explore',
    poi: 'lz_drift',
    nodes: ['leize'],
    priority: 40,
    once: true,
    cond: (s) => s.player.realm >= 5 && !flag(s, 'lj_knife'),
    title: '刮下來的字',
    text: (s) => {
      const end = pageEnd(s);
      return join(
        flag(s, 'lz_flakes') ? '水面上的黑屑，比你上次來的時候厚。你拈起一片：是一個鉤。' : '水面上漂著一層黑屑，又薄又彎。你拈起一片，對著光看。是一個鉤。這一層黑的，全是筆畫。',
        voice(
          s,
          [
            '叮——比對完成：書刀。', '叮——上古無紙，字寫在竹片上。寫錯了，拿一把小刀刮掉，再寫。那把刀，叫書刀。', '遠處的水面亮了一下。隔了一會兒，才有聲音。',
            '叮——推定：天劫，就是那把刀。劈的是走到那一行外面的人。', '叮——它不是在罰宿主。它是在改錯字。', '叮——……本系統不確定，這算不算好消息。',
          ].join('\n\n'),
          [
            flag(s, 'lz_flakes') ? '「上一回，我話只說了一半。」玄微說。' : '「我認得這個。」玄微說。',
            '「從前沒有紙。字寫在竹片上，寫錯了，拿一把小刀，刮掉，再寫。那把刀，叫書刀。」', '遠處的水面亮了一下。隔了一會兒，才有聲音。',
            '「天劫劈的，是走到那一行外面的人。」他說，「它不是在罰你。它是在改錯字。」',
            end?.how === 'wash' ? '他想了想，又說：「你那一頁洗掉了，刀找不到地方落，只好把那一片都刮一遍。」'
              : end?.how === 'keep' ? '他想了想，又說：「你那一頁字多。它有得刮。」'
                : end?.how === 'write' ? '他想了想，又說：「你那一行不是它寫的。它大概也看不出來，算不算錯字。」'
                  : '他想了想，又說：「命簿上沒有名字的，刀找不到地方落，只好把那一片都刮一遍。」',
          ].join('\n\n'),
        ) || '你在水邊坐了很久。\n\n從前的人把字寫在竹片上，寫錯了，拿小刀刮掉。你在哪裡見過那種刀，刀口是彎的。\n\n遠處的水面亮了一下。隔了一會兒，才有聲音。\n\n原來是這樣。它不是在罰誰。它是在改錯字。',
      );
    },
    choices: [
      {
        text: '「那些沒有渡過去的人呢？」',
        show: (s) => !!s.sys?.bound,
        out: {
          text: (s) => voice(
            s, '叮——已刮除。\n\n你等它說下去。它沒有。\n\n水面上，又落了一層。',
            '玄微沒有馬上回答。\n\n「你手上那一片，」他說，「是一個鉤。」\n\n你把它放回水上。它漂了一會兒，和別的漂在一起，就分不出來了。',
          ),
          effects: [['flag', 'lj_knife'], ['insight', 3], ['mind', 2], ['log', '雷澤：天劫是刮字的刀']],
        },
      },
      {
        text: '把那一片放回水上。',
        out: {
          text: '它漂了一會兒，和別的漂在一起，就分不出來了。',
          effects: [['flag', 'lj_knife'], ['insight', 3], ['mind', 2], ['log', '雷澤：天劫是刮字的刀']],
        },
      },
    ],
  },
];
