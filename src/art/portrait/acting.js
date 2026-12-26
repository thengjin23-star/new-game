// (3.0.4) How a half figure moves: it breathes, blinks, its hair stirs; it speaks when a page begins, nods or shakes its head
// where the words say so, and wears on its face what the words say of its face. No drawing here (bust.js draws), and nothing
// of the page (ui/talk.js holds that): numbers in, numbers out.

const REST = { open: 1, smile: 0, mouth: 0, purse: 0, lift: 0, knit: 0, cock: 0 };

/**
 * What the story says of a face, outside the quotes: [words, mood, what the head does]. The first that fits a clause counts;
 * of the clauses, the last.
 */
const WORDS = [
  [/沒有?笑|不笑|看不出喜怒|笑容僵/, {}, null],
  [/冷笑|嗤笑|冷哼|哼了?一聲/, { smile: 0.35, knit: 0.5, cock: 0.9, open: 0.85 }, null],
  [/苦笑|笑容淡|想笑/, { smile: 0.35, lift: 0.9 }, null],
  [/大笑|哈哈|咧(開|嘴|著)|笑出|笑得/, { smile: 1, mouth: 0.62, open: 0.56 }, null],
  [/笑著?(搖了?搖頭|搖頭)/, { smile: 0.8 }, 'shake'],
  [/笑/, { smile: 0.9 }, null],
  [/皺起?了?眉|皺著眉|眉頭(皺|一皺)|冷冷|冷聲|沉下臉|臉色(一)?(沉|變|鐵青|難看)|瞪|怒|喝道|厲聲|咬著牙/, { knit: 0.9, purse: 0.3 }, null],
  [/愣|怔|吃了?一驚|睜大|呆住|僵/, { lift: 0.9, mouth: 0.28, open: 1.12 }, null],
  [/眼淚|眼眶|眼圈|哭/, { lift: 1, open: 0.72, purse: 0.4, knit: 0.2 }, 'down'],
  [/嘆/, { lift: 0.7, open: 0.8, purse: 0.2 }, 'down'],
  [/搖了?搖頭|搖頭/, { purse: 0.2 }, 'shake'],
  [/點了?點頭|點頭/, {}, 'nod'],
  [/低下?頭|低著頭|垂下/, { open: 0.72 }, 'down'],
  [/閉上了?眼|閉著眼|閉目/, { open: 0 }, null],
  [/眯起?|瞇起?/, { open: 0.5, smile: 0.2 }, null],
  [/壓低了?聲音|湊近/, { knit: 0.2 }, 'lean'],
  [/打量/, { cock: 0.4 }, 'measure'],
  [/沉默|沒有說話|沒有回答/, { purse: 0.35, lift: 0.2 }, null],
];
/** Whoever does it is not the one who stands there. */
const OTHERS = /^(你|人群|周圍|台下|旁邊的人|身後|四周|滿街|風|叮)/;

/** The mood of a page, from its words: { mood, act }; an empty mood when they say nothing of it. */
export function moodOf(text) {
  let found = null;
  for (const para of String(text || '').split(/\n+/)) {
    if (/^叮/.test(para)) continue;
    for (const clause of para.replace(/「[^」]*」?/g, '，').split(/[，。！？；：…—]+/)) {
      const c = clause.trim();
      if (!c || OTHERS.test(c)) continue;
      const w = WORDS.find(([re]) => re.test(c));
      if (w) found = { mood: w[1], act: w[2] };
    }
  }
  return found || { mood: {}, act: null };
}

/** How long there is speaking on a page, in seconds: long enough to be seen, never the whole of it. */
export function speechOf(text) {
  const n = [...String(text || '').matchAll(/「([^」]*)」?/g)].reduce((k, m) => k + (m[1].startsWith('叮') ? 0 : m[1].length), 0);
  return n ? Math.min(2.2, 0.5 + n * 0.045) : 0;
}

/**
 * Someone standing there. who: portrait/faces.js; still: neither breathing nor blinking (a picture, for one who has asked for no
 * motion — or for one who has not breathed for three thousand years).
 */
export function createActor(who, { still = false, rand = Math.random } = {}) {
  const now = { ...REST, ...who.mood, yaw: 0, nod: 0, tilt: 0, lx: who.mood?.look?.[0] || 0, ly: who.mood?.look?.[1] || 0 };
  let mood = { ...REST, ...who.mood };
  let act = null; // { kind, t }
  let speak = 0;
  let blink = 1.2 + rand() * 2;
  let shut = -1;
  let t = rand() * 40;
  let gaze = [0, 0];
  let gazeFor = 0;
  let settle = 1; // seconds left in which it is worth drawing often
  const frozen = still || !!who.still;

  return {
    /** A new page: its words, all of it that is on the page. */
    page(text, first = false) {
      const m = moodOf(text);
      const extra = { ...m.mood };
      if (who.grave) delete extra.smile;
      mood = { ...REST, ...who.mood, ...extra };
      act = m.act ? { kind: m.act, t: 0 } : first || !speechOf(text) ? null : { kind: 'speak', t: 0 };
      speak = frozen ? 0 : speechOf(text);
      settle = 1.2;
      if (frozen && !who.still) for (const k of Object.keys(REST)) now[k] = mood[k];
    },
    /** Where the reader points: −1 … 1 across and down from the figure's face; it looks there a moment. */
    look(x, y) {
      if (frozen) return;
      gaze = [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))];
      gazeFor = 1.6;
      settle = Math.max(settle, 0.5);
    },
    /** dt seconds on. busy: whether the next picture should come soon. */
    step(dt) {
      t += frozen ? 0 : dt;
      const ease = (k, to, rate) => {
        now[k] += (to - now[k]) * (1 - Math.exp(-dt * rate));
      };
      if (!frozen) for (const k of Object.keys(REST)) ease(k, mood[k] ?? REST[k], 7);
      settle = Math.max(0, settle - dt);
      gazeFor = Math.max(0, gazeFor - dt);
      const [gx, gy] = gazeFor > 0 ? gaze : [0, 0];
      let yaw = gx * 0.09 + Math.sin(t * 0.31) * 0.02;
      let nod = gy * 0.05 + Math.sin(t * 0.43 + 1) * 0.012;
      let tilt = Math.sin(t * 0.23 + 2) * 0.012;
      let own = who.mood?.look || [0, 0];
      if (act) {
        act.t += dt;
        const q = act.t;
        const w = Math.min(1, q * 5) * Math.max(0, Math.min(1, (1.5 - q) * 3));
        if (act.kind === 'nod') nod += Math.sin(Math.min(q, 1.1) * 11.4) * 0.14 * w + 0.05 * w;
        else if (act.kind === 'shake') yaw += Math.sin(Math.min(q, 1.3) * 9.6) * 0.25 * w;
        else if (act.kind === 'speak') nod += Math.sin(Math.min(q, 0.7) * 9) * 0.07 * w;
        else if (act.kind === 'lean') [nod, tilt] = [nod + 0.07, tilt + 0.03];
        else if (act.kind === 'down') [nod, own] = [nod + 0.15, [own[0], own[1] + 0.6]];
        else if (act.kind === 'measure') [nod, own] = [nod + Math.sin(q * 2.6) * 0.05 * (q < 2.4 ? 1 : 0), [own[0], own[1] + Math.sin(q * 2.6) * 0.9 * (q < 2.4 ? 1 : 0)]];
        if (q > 2.6 && act.kind !== 'down' && act.kind !== 'lean') act = null;
      }
      if (!frozen) {
        ease('yaw', yaw, 9);
        ease('nod', nod, 11);
        ease('tilt', tilt, 6);
        ease('lx', own[0] + gx * 0.8, 14);
        ease('ly', own[1] + gy * 0.7, 14);
      }
      // the lids: a blink every few seconds, sometimes two together
      let lids = 1;
      if (!frozen) {
        blink -= dt;
        if (blink <= 0 && shut < 0) shut = 0;
        if (shut >= 0) {
          shut += dt;
          const q = shut / 0.2;
          if (q >= 1) {
            shut = -1;
            blink = rand() < 0.16 ? 0.14 : 2.2 + rand() * 3.6;
          } else lids = 1 - Math.sin(Math.PI * q) ** 0.7;
        }
      }
      // the mouth, while there is speaking
      let mouth = now.mouth;
      if (speak > 0) {
        speak -= dt;
        const beat = Math.max(0, Math.sin(t * 15 + Math.sin(t * 5.3) * 2.2));
        mouth = Math.max(mouth * 0.6, beat * (0.46 + 0.2 * Math.sin(t * 3.7)) * Math.min(1, speak * 5));
      }
      return {
        t,
        breath: frozen ? 0 : 0.5 - 0.5 * Math.cos(t * 1.5),
        turn: { yaw: now.yaw, nod: now.nod, tilt: now.tilt },
        mood: { open: Math.max(0, now.open * lids), smile: now.smile, mouth, purse: speak > 0 ? 0 : now.purse, lift: now.lift, knit: now.knit, cock: now.cock, look: [now.lx, now.ly] },
        busy: !frozen && (speak > 0 || shut >= 0 || blink < 0.09 || settle > 0 || gazeFor > 0 || (!!act && act.t < 1.6)),
      };
    },
    get frozen() {
      return frozen;
    },
  };
}
