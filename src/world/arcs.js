import { dayAt, DAYS_PER_YEAR } from '../core/calendar.js';
import { schedule } from '../core/schedule.js';
import { rumor } from './rumors.js';
import { inTide, bloodMoon } from './weather.js';
import { nightDay, nightDone, seaNightDone, SEA_LETTER_AFTER } from './night.js';
import { boatOf } from './roster.js';
import { SECRET_REALMS } from './realms.js';
import { tideNight, omensOf, OMEN_WHERE } from './happenings.js';
import { resolveDuel, duel2As, duel2Due, resolveDuel2 } from './duel.js';
import { seaRoute } from './searoute.js';
import { firstStrokeDay, pageDays } from './page.js';
import { doubleDays, askDays } from './xu.js';
import { callDays } from './tianqing.js';
import { isScheduled } from '../core/schedule.js';
import { addRep, seaShuns } from './factions.js';
import { runBeats3 } from './beats3.js';
import { livesDay } from './lives.js';
import { onwardDay } from './onward.js';
import { runBeats4 } from './beats4.js';
import { runFox } from './foxjie.js';
import { runJiazi } from './jiazi.js';
import { runDayan } from './palace.js';
import { runDao } from './dao.js';
import { runYan } from './yanjiu.js';
import { runHsd } from './huashen.js';
import { dayanOf } from './dayan.js';
import { FIRST } from '../content/copied.js';

// The world's own timeline. These beats happen whether or not the player is
// there; content events let the player witness or change them inside their
// time windows, and the beats leave rumors when the player misses them.

export const WINDOWS = {
  breakup: [dayAt(0, 2), dayAt(0, 3)],
  wangerWedding: [dayAt(1, 2, 10), dayAt(1, 4)],
  realm: [dayAt(2, 1), dayAt(2, 3)],
  recruit: [dayAt(2, 9), dayAt(2, 10)],
  pact: [dayAt(3, 2, 20), dayAt(3, 3, 15)],
  songheEnd: [dayAt(4, 1), dayAt(4, 5, 15)],
  suLeave: [dayAt(4, 6), dayAt(5, 6)],
  // (1.0) 天元三千零二十二年七月十五：中元，月圓，血月（1.0–1.2 only an omen; the night itself is 1.3's）
  bloodMoon: dayAt(10, 7, 15),
  // (1.1) 中州's years: 林塵 a 客卿 of 上官家 (3016 autumn); 沈家 eaten by 謝家 (3019 spring); the 生死約戰
  // put about (3020 summer) and fought (3020/9/15); 沈清歌's letter, if nobody carries it, three years late (3022 spring)
  // (1.2) 天衍城: 蘇清瑤 has found what she went into 欽天監 for (3020 winter); 玉指峰 sealed, the capital shut (3021)
  suFound: dayAt(8, 11),
  yuzhiSeal: dayAt(9, 1),
  linToZz: dayAt(4, 9),
  shenFall: dayAt(7, 3),
  duelNotice: dayAt(8, 6),
  duel: dayAt(8, 9, 15),
  // (2.1) their second fight, by the 劍池 (world/duel.js duel2As), put about three months ahead
  duel2: dayAt(14, 9, 15),
  duel2Notice: dayAt(14, 6, 15),
  shenLetterLate: dayAt(10, 3),
  // (1.1) 龍脊嶺's quarrel: settled in 謝家's favour by 3021, if nobody takes a hand in it
  veinDone: dayAt(9, 1),
};

const BEATS = [
  {
    at: WINDOWS.breakup[1],
    run(s) {
      if (!s.flags.lin_breakup_seen) {
        rumor(s, FIRST.breakup, 'arc', 'lin_chen');
      }
    },
  },
  {
    at: dayAt(0, 8),
    run(s) {
      if (!s.flags.lin_test_seen) {
        rumor(s, FIRST.test, 'arc', 'lin_chen');
      }
    },
  },
  {
    at: WINDOWS.wangerWedding[1],
    run(s) {
      if (!s.flags.wanger_wedding_seen) {
        rumor(s, '王二成親了，娶的是隔壁村的翠花。他托人給你帶了一包喜糖，說你沒來，他喝得不痛快。', 'arc', 'wang_er');
        s.npcs.wang_er.favor -= 5;
      }
      s.flags.wanger_married = true;
    },
  },
  {
    at: dayAt(1, 10),
    run(s) {
      rumor(s, '有人在黑風林以北，接連三夜看見衝天的寶光。老獵戶說，那是古戰場的方向。', 'hint');
    },
  },
  {
    at: dayAt(1, 11, 20),
    run(s) {
      s.npcs.su_qingyao.loc = 'ancient_ruins';
      s.flags.su_left_market = true;
    },
  },
  {
    at: WINDOWS.realm[0],
    run(s) {
      s.flags.realm_open = true;
      rumor(s, '古戰場遺跡的秘境開了！各路散修蜂擁而去。據說門只開一個月。', 'arc');
    },
  },
  {
    at: WINDOWS.realm[1],
    run(s) {
      s.flags.realm_open = false;
      s.flags.realm_closed = true;
      const su = s.npcs.su_qingyao;
      su.loc = 'luoxia_market';
      su.stage = Math.min(8, su.stage + 2);
      if (!s.flags.realm_entered) {
        rumor(s, '秘境關閉了。進去的人只出來一半。聽說一個白衣女修帶出了一卷古經，還有人說她早就知道機關在哪。', 'arc', 'su_qingyao');
      }
    },
  },
  {
    at: dayAt(2, 3),
    run(s) {
      if (s.npcs.wang_er.alive && s.flags.wanger_married) {
        rumor(s, '王二當爹了，是個大胖小子，取名王小石。', 'arc', 'wang_er');
      }
    },
  },
  {
    at: dayAt(2, 7),
    run(s) {
      s.flags.recruit_notice = true;
      s.nodes.qingyun_sect.known = true;
      rumor(s, '青雲宗十年一度開山收徒，就在今年九月！地點：落霞坊市以東三日的青雲峰。', 'arc');
    },
  },
  {
    at: WINDOWS.recruit[0],
    run(s) {
      s.flags.recruit_open = true;
    },
  },
  {
    at: WINDOWS.recruit[1],
    run(s) {
      s.flags.recruit_open = false;
      const lin = s.npcs.lin_chen;
      if (!s.flags.lin_ruined) {
        lin.realm = 1;
        lin.stage = 3;
        lin.title = '青雲宗親傳弟子';
        lin.loc = 'qingyun_sect';
        if (!s.flags.recruit_attended) {
          rumor(s, FIRST.recruit, 'arc', 'lin_chen');
        }
      }
    },
  },
  {
    at: WINDOWS.pact[1],
    run(s) {
      const lin = s.npcs.lin_chen;
      if (s.flags.lin_ruined) return;
      lin.stage = 6;
      s.npcs.shen_qingge.title = '沈家小姐';
      if (!s.flags.pact_seen) {
        rumor(s, FIRST.pact, 'arc', 'lin_chen');
      }
    },
  },
  {
    at: dayAt(3, 6),
    run(s) {
      rumor(s, '天劍宗劍子葉孤寒路過青雲宗，與林塵論劍三招。臨走前只說了一句：「你很好。」', 'arc', 'ye_guhan');
    },
  },
  {
    at: WINDOWS.songheEnd[0],
    run(s) {
      if (s.npcs.song_he.alive && !s.flags.songhe_saved) s.flags.songhe_dying = true;
    },
  },
  {
    at: dayAt(4, 3),
    run(s) {
      const lin = s.npcs.lin_chen;
      if (s.flags.lin_ruined) return;
      lin.loc = null;
      lin.title = '遠赴中州';
      if (lin.favor >= 30) {
        schedule(s, 'lin_farewell', 0, 5, { expire: 2 * DAYS_PER_YEAR });
      } else if (lin.met && lin.favor <= -30) {
        schedule(s, 'lin_grudge', 0, 5, { expire: DAYS_PER_YEAR });
      } else {
        rumor(s, '林塵離開東荒，去了中州。走之前，他在林家祠堂跪了一夜。', 'arc', 'lin_chen');
      }
    },
  },
  {
    at: WINDOWS.songheEnd[1],
    run(s) {
      const sh = s.npcs.song_he;
      if (!sh.alive || s.flags.songhe_saved) return;
      sh.alive = false;
      sh.diedDay = s.day;
      s.flags.songhe_dying = false;
      s.flags.songhe_dead = true;
      if (sh.favor >= 25) s.flags.songhe_legacy = true;
      rumor(s, '清虛觀的松鶴道人坐化了。山下的樵夫說，那天觀裡的老松樹，一夜之間落光了針葉。', 'arc', 'song_he');
    },
  },
  {
    // 蘇清瑤 leaves for 中州, ahead of what she knows is coming: a friend's farewell, a rival's, or only a rumor
    at: WINDOWS.suLeave[0],
    run(s) {
      const su = s.npcs.su_qingyao;
      if (!su.alive) return;
      const days = WINDOWS.suLeave[1] - WINDOWS.suLeave[0];
      if (su.met && (s.flags.su_rival || s.flags.su_enemy)) schedule(s, 'su_rival_end', 0, 3, { node: 'luoxia_market', expire: days });
      else if (su.met && su.favor >= 25) schedule(s, 'su_farewell', 0, 3, { node: 'luoxia_market', expire: days });
      else {
        Object.assign(su, { loc: 'linjiang', title: '遠赴中州' });
        s.flags.su_left = true;
        rumor(s, '那個總在茶樓上看古經的白衣女修，離開了落霞坊市。有人說她去了中州。', 'arc', 'su_qingyao');
      }
    },
  },
  {
    // (her farewell never came about: she went all the same)
    at: WINDOWS.suLeave[1],
    run(s) {
      const su = s.npcs.su_qingyao;
      if (!su.alive || s.flags.su_left) return;
      Object.assign(su, { loc: 'linjiang', title: '遠赴中州' });
      s.flags.su_left = true;
      rumor(s, '蘇清瑤在茶樓上等了一個人很久，沒等到，就走了。茶樓的夥計說，她走之前留下了兩杯茶錢。', 'arc', 'su_qingyao');
    },
  },
  {
    at: dayAt(5, 9),
    run(s) {
      rumor(s, '最近夜裡的月亮，邊上帶著一圈淡淡的紅。老人們說，這不是好兆頭。', 'hint');
    },
  },
  {
    at: dayAt(20, 1),
    run(s) {
      if (s.npcs.wang_er.alive) rumor(s, '王二的兒子王小石也成親了。王二的背，有點駝了。', 'arc', 'wang_er');
    },
  },
  {
    at: dayAt(44, 1),
    run(s) {
      if (s.npcs.wang_er.alive) s.flags.wanger_dying = true;
    },
  },
  {
    at: dayAt(45, 1),
    run(s) {
      const w = s.npcs.wang_er;
      if (!w.alive) return;
      w.alive = false;
      w.diedDay = s.day;
      s.flags.wanger_dying = false;
      rumor(s, '青石鎮的王二走了，享年六十二歲。聽說他臨終前一直望著門口，說在等一個朋友。', 'arc', 'wang_er');
    },
  },
].sort((a, b) => a.at - b.at);

export const BEAT_DAYS = BEATS.map((b) => b.at);

/** Run every beat whose day has come. */
export function runArcs(s) {
  while (s.arcIdx < BEATS.length && BEATS[s.arcIdx].at <= s.day) {
    BEATS[s.arcIdx].run(s);
    s.arcIdx += 1;
  }
}

/** Recurring world events: yearly auction, sect recruitment every ten years; the signs in the sky, told of before they come. */
/**
 * (2.0) 第三章「無盡海」's years, kept by flags like 中州's (docs/第三章規劃.md 三): the river open again after
 * the night, and 上官家's 樓船 going out to sea.
 */
function seaYears(s) {
  const f = s.flags;
  if (!f.sea_route_news && seaRoute(s)) {
    f.sea_route_news = true;
    rumor(s, '江上的戒嚴解了。上官家的樓船不往天衍城開了，改走海路：從臨江碼頭順江而下，出了江口，三天就到海上的望潮城。', 'arc');
  }
  // the first stroke on your page (world/page.js): due on its day, and it waits while you are out on the sea
  if (f.blood_night_done && !f.page_first && !isScheduled(s, 'page_first')) schedule(s, 'page_first', Math.max(0, firstStrokeDay(s) - s.day));
  // and after it, the first night you spend on the sea (2.0's last scene)
  if (f.page_first && !f.sea_sleep && !isScheduled(s, 'sea_sleep')) schedule(s, 'sea_sleep', 0);
  // (2.1) and line by line after that (world/page.js)
  pageDays(s);
  // (2.3) at 墨 9, another you, on land at night, now and then (world/xu.js)
  doubleDays(s);
  // (2.3) all of it remembered, and you have been up on the reef beside him: 「你恨我嗎？」, wherever you are
  askDays(s);
  // (3.0) and the gate on 不周山: he would like to go back, and knock once more
  callDays(s);
  // (2.2) 海上的血月 (world/night.js SEA; content/events/seanight.js): to 欽天監's 客卿, 欽天監's letter; three days
  // before the night, the warning; and a year after the ring was drawn, the sea has washed it off
  // ((3.1) and none out of a palace that lives its one day over: dayan.js)
  if (f.finger_court && !f.sn_letter && !dayanOf(s) && s.vars.seaNightDay == null && !isScheduled(s, 'sn_letter') && s.pending?.id !== 'sn_letter') schedule(s, 'sn_letter', SEA_LETTER_AFTER);
  const sd = s.vars.seaNightDay;
  if (sd != null && !seaNightDone(s) && s.day === sd - 3 && !f.sn_warned) schedule(s, 'sn_warn', 0, 0, { expire: 3 });
  if (s.vars.wangchao_ink_until != null && s.day >= s.vars.wangchao_ink_until && !f.sn_ring_gone) {
    f.sn_ring_gone = true;
    rumor(s, '望潮城外海面上的那道紅線，不見了。漁民說，是一年的潮水，一點一點把它洗掉的。', 'arc');
    // (and the city's grudge against the one who drew it goes some way out with it: 不受歡迎 to 生人)
    if (f.sea_court_drew && seaShuns(s)) {
      addRep(s, 'sea', 25);
      rumor(s, '望潮城的散修說起那個替欽天監畫圈的客卿，不像去年那樣咬牙切齒了。「上了岸的事，上了岸再說。」', 'hint');
    }
  }
}

/**
 * (1.1) The years over the river, kept by flags (never by the BEATS above: a save keeps only an index into
 * those). 林塵 goes from 東荒 to be 上官家's 客卿 and climbs; 葉孤寒 forms his core; 謝家 eats 沈家; the
 * 生死約戰 is put about and set for its day — and, if you are not at 天劍宗 that day, it goes as it goes
 * (world/duel.js); 沈清歌's letter, if nobody took it over the river, gets there three years late.
 */
function zhongzhouYears(s) {
  const f = s.flags;
  const lin = s.npcs.lin_chen;
  const ye = s.npcs.ye_guhan;
  const shen = s.npcs.shen_qingge;
  if (s.day >= WINDOWS.linToZz && !f.lin_zz && lin?.alive && !f.lin_ruined && !lin.loc) {
    f.lin_zz = true;
    Object.assign(lin, { loc: 'shangguan', title: '上官家客卿' });
    if (lin.realm < 2) Object.assign(lin, { realm: 2, stage: 1 });
  }
  if (s.day >= dayAt(6, 1) && f.lin_zz && !f.lin_zz_grown && lin?.alive) {
    f.lin_zz_grown = true;
    if (lin.realm === 2) lin.stage = Math.max(lin.stage, 3);
  }
  if (s.day >= dayAt(8, 1) && f.lin_zz && !f.lin_zz_core && lin?.alive) {
    f.lin_zz_core = true;
    if (lin.realm < 3) Object.assign(lin, { realm: 3, stage: 0 });
  }
  if (s.day >= dayAt(6, 1) && !f.ye_core && ye?.alive) {
    f.ye_core = true;
    if (ye.realm < 3) Object.assign(ye, { realm: 3, stage: 1 });
  }
  if (s.day >= WINDOWS.shenFall && !f.shen_fall) {
    f.shen_fall = true;
    rumor(s, '東荒沈家的鋪子一間接一間關了門，招牌都換成了一個「謝」字。聽說是中州謝家的人做的局。', 'arc', 'shen_qingge');
  }
  // the duel: put about three months ahead; fought on its day; or, gone by without you, as it went
  if (s.day > WINDOWS.duel && !f.duel_done) {
    if (f.lin_zz && lin?.alive) {
      resolveDuel(s, f.lin_warned ? 'draw' : 'ye');
      rumor(
        s,
        f.lin_warned
          ? '天劍宗山門外的生死約戰打完了：林塵推開了謝家敬的那杯茶，和葉孤寒打了三十招，同時收劍——平手。謝家少主的臉，比鍋底還黑。'
          : '天劍宗山門外的生死約戰打完了：林塵十招以後劍就慢了，跪在地上。葉孤寒的劍停在他喉前，收了回去：「這一戰，我勝了。生死狀上寫的是生死，沒寫我非殺他不可。」',
        'arc',
        'lin_chen',
      );
    } else {
      f.duel_done = true;
      s.vars.duel = 'none';
    }
  }
  if (s.day >= WINDOWS.duelNotice && s.day < WINDOWS.duel && !f.duel_notice && f.lin_zz && lin?.alive) {
    f.duel_notice = true;
    rumor(s, '九月十五，天驕榜第一的葉孤寒和第三的林塵，要在天劍宗山門外立生死狀論劍。牽頭的是謝家。', 'arc', 'lin_chen');
    schedule(s, 'zz_duel', WINDOWS.duel - s.day, WINDOWS.duel - s.day, { node: 'tianjian', expire: 0 });
  }
  // (2.1) the second fight: put about three months ahead; fought on its day by the 劍池; or, gone by without you, as
  // the book has it (or, the black ring in the river, as they truly stand)
  if (s.day > WINDOWS.duel2 && duel2Due(s)) {
    const how = duel2As(s);
    resolveDuel2(s, how);
    rumor(
      s,
      how === 'draw'
        ? '天劍宗劍池邊，葉孤寒和林塵又打了一場。三百招，兩柄劍同時停在對方的喉嚨前面——又是平手。看的人都說，這兩個人，像是約好了的。'
        : s.flags.lin_ring_thrown
          ? '天劍宗劍池邊，葉孤寒和林塵又打了一場。林塵手上沒有了那枚黑戒指，劍比從前慢，也比從前穩。最後是葉孤寒贏了半招。林塵收劍的時候，在笑。'
          : '天劍宗劍池邊，葉孤寒和林塵又打了一場。這一回，葉孤寒贏了。他收劍的時候，看了一眼天，像是在對誰說：這一筆，還你。',
      'arc',
      'lin_chen',
    );
  }
  if (s.day >= WINDOWS.duel2Notice && s.day < WINDOWS.duel2 && !f.duel2_notice && duel2Due(s)) {
    f.duel2_notice = true;
    rumor(s, '九月十五，葉孤寒和林塵要在天劍宗的劍池邊再打一場。這一回，沒有生死狀，也沒有謝家。', 'arc', 'lin_chen');
    schedule(s, 'zz_duel2', WINDOWS.duel2 - s.day, WINDOWS.duel2 - s.day, { node: 'tianjian', expire: 0 });
  }
  // 龍脊嶺: if nobody takes a hand in it, 謝家 has the vein by 3021
  if (s.day >= WINDOWS.veinDone && !f.lg_side) {
    f.lg_side = 'xie_default';
    rumor(s, '龍脊嶺的官司判下來了：靈脈歸謝家。上官家的礦工連夜搬下了山。', 'arc');
  }
  // (played both houses: by then they have compared their books)
  if (s.day >= WINDOWS.veinDone && f.lg_side === 'both' && !f.lg_both_found) {
    f.lg_both_found = true;
    for (const id of ['shangguan_jin', 'xie_xuanlang']) if (s.npcs[id]) s.npcs[id].favor -= 20;
    rumor(s, '龍脊嶺的官司打到第五年，謝家和上官家對了一回帳，才發現兩家請的是同一個散修。', 'arc');
  }
  // (1.2) 蘇清瑤 has found it ("等我查到了，我來找你"): back to 欽天監 in the capital, and its token sent you with a line
  const su = s.npcs.su_qingyao;
  if (s.day >= WINDOWS.suFound && !f.su_found && !nightDone(s) && su?.alive && su.loc === 'linjiang' && (f.su_zz_ally || f.su_zz_beaten)) {
    f.su_found = true;
    su.loc = 'qintianjian';
    schedule(s, 'su_token', 0, 2);
  }
  if (s.day >= WINDOWS.shenLetterLate && f.shen_fall && !f.shen_letter_given && !f.shen_letter_late && shen?.alive) {
    f.shen_letter_late = true;
    rumor(s, '沈清歌三年前託人帶給林塵的一封信，今天才送到中州。信上只有一句：「小心謝家的茶。」', 'arc', 'shen_qingge');
  }
}

export function recurring(s) {
  const doy = s.day % DAYS_PER_YEAR;
  const year = Math.floor(s.day / DAYS_PER_YEAR);
  // a 靈潮 is felt coming three days ahead
  if (inTide(s.day + 3) && !inTide(s.day + 2) && s.vars.tideNotice !== s.day) {
    s.vars.tideNotice = s.day;
    rumor(s, '坊市的老修士說，再過三天，天地靈氣要起潮了。趁那幾天閉關，事半功倍。', 'hint');
  }
  // (1.2) the ways out of 東荒, told as you grow strong enough for them (the map shows them from the start)
  if (s.player.realm >= 1 && !s.flags.exit_hint_south) {
    s.flags.exit_hint_south = true;
    rumor(s, '鎮上的獵戶說，鎮南丘陵裡有一道山隘，翻過去就是南嶺。煉氣的修士，才扛得住那邊的瘴氣。', 'hint');
  }
  if (s.player.realm >= 2 && !s.flags.exit_hint_far) {
    s.flags.exit_hint_far = true;
    rumor(s, '坊市的老散修說，築基以後，天下就大了：古戰場往西的西風口外是西漠，斷石門往北的雁回嶺外是北原，白鶴渡過了江是中州。', 'hint');
  }
  if (bloodMoon(s, s.day) && !s.flags.bloodmoon_seen) {
    s.flags.bloodmoon_seen = true;
    rumor(s, '今夜的月亮是紅的。山裡的獵戶都早早關了門，說今夜的狼，眼睛也是紅的。', 'hint');
  }
  // (1.3) the night of the blood moon (world/night.js; content/events/bloodnight.js): three days before, the warning
  if (!nightDone(s) && s.day === nightDay(s) - 3 && !s.flags.night_warned) schedule(s, 'night_warn', 0, 0, { expire: 3 });
  // two days before (七月十三): 上官家's boat goes over the river with whoever is down for it on the 名冊
  if (!nightDone(s) && s.day === nightDay(s) - 2 && !s.flags.night_boat && boatOf(s).length) {
    s.flags.night_boat = true;
    s.vars.night_evac = boatOf(s).map((r) => r.id);
    schedule(s, 'night_boat', 0, 0, { expire: 2 });
  }
  zhongzhouYears(s);
  seaYears(s);
  // (2.2) 第三章's days (world/beats3.js)
  runBeats3(s);
  // (3.1) the people of the first three chapters grow old (world/lives.js); those who live on go on (world/onward.js)
  livesDay(s);
  onwardDay(s);
  // (3.1) the same page, copied again: every hundred years
  runBeats4(s);
  // (3.1) 「再修行一百年，渡雷劫。」
  runFox(s);
  // (3.1) 甲子七夕, every sixty years after the first
  runJiazi(s);
  // (3.1) 大衍's end, by where the finger is
  runDayan(s);
  // (3.1) 悟道: spoken of some days after 元嬰; asked about, if it came to you in an apron
  runDao(s);
  runYan(s, rumor);
  // (3.2) a lotus about to open in 雲夢大澤, if you asked to be told
  runHsd(s, rumor);
  // (0.25) 孫掌櫃, three months after his master's letter came back to him: out of seclusion, a layer up
  if (s.flags.sun_master_done && !s.flags.sun_out && s.day >= (s.vars.sun_secl_day ?? Infinity) + 90) {
    s.flags.sun_out = true;
    const sun = s.npcs.sun_zg;
    if (sun?.alive) {
      sun.stage = Math.max(sun.stage, 2);
      rumor(s, '回春堂的孫掌櫃出關了。鎮上的人說，他看起來年輕了十歲，算盤也打得比從前響。', 'arc', 'sun_zg');
    }
  }
  // (0.25) 沈清歌, a year after she said she would write her own: 築基, on her own
  if (s.flags.shen_own_path && !s.flags.shen_zhuji && s.day >= WINDOWS.pact[1] + 300) {
    s.flags.shen_zhuji = true;
    const shen = s.npcs.shen_qingge;
    if (shen?.alive) {
      if (shen.realm < 2) Object.assign(shen, { realm: 2, stage: 0 });
      rumor(s, '青雲宗外門的沈清歌閉關三個月，築基了。她沒有回沈家報喜，直接搬進了內門。', 'arc', 'shen_qingge');
    }
  }
  const auctionStart = dayAt(0, 10, 10);
  s.flags.auction_open = doy >= auctionStart && doy < auctionStart + 15 && s.day >= 200;
  if (doy >= auctionStart - 30 && doy < auctionStart && s.vars.auctionNotice !== year && s.day >= 170) {
    s.vars.auctionNotice = year;
    rumor(s, '落霞坊市的拍賣會下個月開場。據說今年的壓軸，是一顆築基丹。', 'hint');
  }
  // a 秘境 about to open: the word goes round a week before
  for (const R of Object.values(SECRET_REALMS)) {
    if (R.next(s.day) - s.day === 7) rumor(s, R.name === '古戰場秘境' ? '古戰場那座斷石門又開始發光了。老散修說，再過七天，秘境就要開了。' : '中秋快到了。坊市裡有人在打聽鏡湖的事：說每年中秋月圓，湖心亭底下的水府會開三天。', 'hint');
  }
  // a 獸潮: the signs five days before (and the event waits in 青石鎮 for that night); what it did, if you were not there
  for (const y of [year, year + 1]) {
    const n = tideNight(s, y);
    if (n === null) continue;
    if (n - s.day === 5) {
      rumor(s, '黑風林的狼嚎一夜比一夜近。鎮上的老獵戶說，看這架勢，五天之內，獸潮就要下山了。', 'hint');
      schedule(s, 'world_beast_tide', 5, 5, { node: 'qingshi_town', expire: 1 });
    }
    if (s.day - n === 2 && s.vars.tideFought !== y) rumor(s, '獸潮夜襲青石鎮，叼走了好幾頭牛，傷了兩個獵戶。鎮上的人說，要是有個修士在就好了。', 'world');
  }
  // a treasure out of the sky: everyone sees it come down
  for (const o of omensOf(s, year)) {
    if (o.day === s.day) rumor(s, `昨夜一道寶光從天上落下，落在${OMEN_WHERE[o.spot]}。各路散修都趕過去了。`, 'hint');
  }
  // the sect's 大比: the first ten days of the sixth month, every year
  const tourney = dayAt(0, 6, 1);
  s.flags.tourney_open = doy >= tourney && doy < tourney + 10;
  if (s.flags.sect_member && doy === tourney - 10) rumor(s, '青雲宗今年的大比，十天後在任務堂前開擂。', 'hint');
  const recruitBase = WINDOWS.recruit[0];
  if (s.day > WINDOWS.recruit[1]) {
    const k = (s.day - recruitBase) % (10 * DAYS_PER_YEAR);
    s.flags.recruit_open = k >= 0 && k < 30;
  }
}
