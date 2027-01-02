import { h, paragraphs, clear, put } from './dom.js';
import { createTalk } from './talk.js';
import { createFaces } from './faces.js';
import { heirSitter, heroSitter, knownSitter } from '../art/portrait/sitters.js';
import { keeperOf } from '../world/speakers.js';
import { skillsPage } from './skillsPage.js';
import { createFeel, feelSettings, setFeel, SHAKE_LEVELS } from './feel.js';
import { iconUrl, hasIcon } from '../art/icons.js';
import { createScene } from '../art/ink.js';
import { createTitle } from '../art/titlepic.js';
import { warm } from '../art/pictures.js';
import { createWorldView, paintWorldThumb } from '../art/worldview.js';
import { createWorld3D, canDraw3D } from '../art/world3d.js';
import { loadAssets, asset } from '../art/assets.js';
import { newGame, rollFate, ORIGINS, ATTRS, attrWord } from '../core/state.js';
import { startEvent, takeChoice, continueEvent, notice, reread } from '../core/events.js';
import * as A from '../core/actions.js';
import * as E from '../world/explore.js';
import { flyMeans } from '../world/air.js';
import { weatherNow, skySigns, hoursToClear, still, SIGNS } from '../world/weather.js';
import { BLINK_MODES, blinkMode, setBlinkMode } from '../world/candle.js';
import { FACTIONS, aboutOf, standing } from '../world/factions.js';
import * as Q from '../world/quests.js';
import * as SECT from '../world/sect.js';
import { happenings, whenWord } from '../world/happenings.js';
import * as CB from '../world/combat.js';
import * as AR from '../world/arts.js';
import * as SK from '../world/skills.js';
import { ROOTS, INJURY, BUFFS, REALMS, BEYOND, realmLabel, stageReq, age, lifespan, rateParts, breakthroughInfo, power, atBottleneck, atCeiling, coreOf, techOf } from '../core/cultivation.js';
import { SLOTS, STAT_WORD, gearOf, slotOf } from '../core/body.js';
import { cnCount, dateOf, fmtDate, fmtDuration, seasonOf, SEASON_NAME } from '../core/calendar.js';
import { NODES, canSecludeAt, descOf, nodeQi, mapOf } from '../world/map.js';
import { MAPS, CROSSINGS, mapId, wayFrom } from '../world/atlas.js';
import { pageCard, setPageWake, yingOpen, pageEnd, pageKept } from '../world/page.js';
import { WORLD_W, WORLD_H, COLS, ROWS, CELL } from '../world/geo.js';
import { findPath, regionIdAt, world } from '../world/terrain.js';
import { heights } from '../world/height.js';
import { POIS } from '../world/places.js';
import { fogOf, isRevealed, exploredPct } from '../world/fog.js';
import { ITEMS, displayItem } from '../content/items.js';
import { TECHS } from '../content/techniques.js';
import { PILL_CD, MOVES } from '../content/moves.js';
import { FRAGMENTS, FRAGMENT_TOTAL, fragmentText } from '../content/fragments.js';
import { SYS_LEVELS, SYS_FEATURES } from '../world/system.js';
import { npcAge, npcRealm, pastOf } from '../world/npcs.js';
import { HEIRS, bioOf, kinOf, whoNow } from '../world/heirs.js';
import { yearWords } from '../world/tianqing.js';
import { storiesOf, GROUPS as STORY_GROUPS } from '../content/stories.js';
import { heirPast } from '../content/heirs.js';
import { annalsOf, ERAS as ANNAL_ERAS } from '../content/annals.js';
import { saveGame, loadGame, clearGame, exportCode, importCode, migrate, saveMeta, loadMeta, parseSave } from '../core/save.js';
import { connectCloud } from '../platform/cloud.js';
import { pt, rectOf, watchOrient, turnedScrolling } from '../platform/orient.js';
import * as SND from '../audio/director.js';
import { settings as soundSettings, setSettings as setSound } from '../audio/engine.js';
import * as GUIDE from '../world/guide.js';
import * as ROSTER from '../world/roster.js';
import { FEATS, checkFeats } from '../world/feats.js';
import { GUIDE as HOWTO } from '../content/guide.js';
import { BEAST_NOTES, NOT_IN_BOOK } from '../content/codex.js';
import { JIE } from '../core/jie.js';
import { FOES } from '../content/foes.js';
import * as CR from '../world/crafts.js';
import { RECIPES, GLYPHS, ARRAY } from '../content/crafts.js';
import { KE } from '../content/wuxing.js';
import * as END from '../world/ending.js';
import { refineLevel, refineMult } from '../core/refine.js';
import * as BM from '../core/benming.js';
import { guardAtThunder, guardsFor, guardOf, setGuard } from '../world/guard.js';
import { cloudAway, cloudDays, cloudWaits, jieGoal } from '../world/leijie.js';
import { MOST as HSD_MOST, PILL as HSD_PILL, hsdEaten } from '../world/huashen.js';
import { shenKnown, shenChoices, shenOf, setShen } from '../world/shentong.js';
import { SHENTONG } from '../content/shentong.js';
import { EDGE, daoPage, mayLook } from '../world/dao.js';

/** A chapter's ending is up: the world waits (world/ending.js). */
const endingOn = END.endingOpen;

const VERSION = '3.1';
const ITEM_ORDER = ['weapon', 'gear', 'flyer', 'tool', 'pill', 'talisman', 'herb', 'material', 'book', 'treasure', 'token', 'unknown'];
/** How a way into another map is gone (world/atlas.js CROSSINGS by), and how long it takes, for the map page. */
const WAY_BY = { boat: '坐船過去', road: '走官道過去', array: '坐傳送陣過去', ship: '坐樓船過去', fly: '自己飛過去' };
const wayTime = (hours) => (hours < 2 ? '片刻就到' : hours < 24 ? `約 ${hours / 2} 個時辰` : `約 ${Math.round(hours / 24)} 天`);
const ITEM_KIND = { pill: '丹藥', food: '飲食', herb: '靈草', material: '材料', book: '典籍', weapon: '兵器', gear: '裝備', flyer: '飛行法器', tool: '工具', treasure: '寶物', talisman: '符籙', token: '信物', unknown: '未知' };
const DOCK = [
  ['map', '地圖'],
  ['bag', '行囊'],
  ['cult', '修煉'],
  ['log', '見聞'],
  ['sys', '系統'],
];

function favorWord(f) {
  if (f <= -60) return '仇敵';
  if (f <= -20) return '交惡';
  if (f < 0) return '冷淡';
  if (f < 15) return '尋常';
  if (f < 35) return '友善';
  if (f < 60) return '交好';
  return '莫逆';
}

function realTime(ms) {
  const m = Math.round(ms / 60000);
  if (m < 1) return '不到一分鐘';
  if (m < 60) return `約 ${m} 分鐘`;
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return mm ? `約 ${hh} 小時 ${mm} 分` : `約 ${hh} 小時`;
}

function seal(text, cls = '') {
  return h('span.seal' + (cls ? '.' + cls : ''), text);
}

function bar(value, max, cls = '') {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return h('div.bar' + (cls ? '.' + cls : ''), h('i', { style: { width: pct + '%' } }));
}

/** Where each box inside root has been scrolled to, by its place in the tree. */
function scrollsOf(root) {
  const out = [];
  const walk = (el, path) => {
    [...el.children].forEach((c, i) => {
      const at = `${path}/${i}`;
      if (c.scrollTop > 0 || c.scrollLeft > 0) out.push([at, c.scrollTop, c.scrollLeft]);
      if (c.childElementCount) walk(c, at);
    });
  };
  walk(root, '');
  return out;
}

/**
 * (3.0) A strip of tabs longer than the screen is wide: back to where it stood, and the tab you are on in sight, with a
 * bit of its neighbours to say there are more. (By offsets, not boxes on the screen: the page may be turned on its side.)
 */
function keepStrip(root, left) {
  for (const strip of root.querySelectorAll('.subtabs')) {
    const on = strip.querySelector('.subtab.on');
    if (!on || strip.scrollWidth <= strip.clientWidth) continue;
    const at = on.offsetParent === strip ? on.offsetLeft : on.offsetLeft - strip.offsetLeft;
    const peek = 44;
    strip.scrollLeft = Math.max(at + on.offsetWidth + peek - strip.clientWidth, Math.min(at - peek, left || 0));
  }
}

/** Scroll the boxes in the same places of a tree drawn again back to where they were. */
function keepScrolls(root, list) {
  for (const [at, top, left] of list) {
    let el = root;
    for (const i of at.split('/').slice(1)) {
      el = el?.children[Number(i)];
      if (!el) break;
    }
    if (el) {
      el.scrollTop = top;
      el.scrollLeft = left;
    }
  }
}

function chipList(chips) {
  if (!chips?.length) return null;
  return h('div.chips', chips.map((c) => h('span.chip.' + (c.tone || 'neutral'), c.text)));
}

function systemLines(toasts) {
  if (!toasts?.length) return null;
  return h('div.sysmsg', toasts.map((t) => h('p', t)));
}

/** 時辰 and the hour in words. */
const partOfDay = (t) => (t < 5 ? '深夜' : t < 7 ? '黎明' : t < 11 ? '上午' : t < 13 ? '正午' : t < 17 ? '下午' : t < 19.5 ? '黃昏' : '夜裡');
function timeWord(s) {
  const t = s.tod ?? 8;
  return `${E.shichen(t)}・${partOfDay(t)}`;
}

export function startApp(root, { speed = 1, view = null } = {}) {
  loadAssets();
  const ui = {
    s: null,
    sheet: null, // map | bag | cult | log | sys | rest | shop
    logTab: 'rumors',
    pills: 0,
    panel: null,
    create: null,
    view: null,
    titleScene: null,
    timer: 0,
    cloud: null,
    joy: null,
    keys: new Set(),
    caption: null,
    layerKey: null,
    hudKeys: {},
    hudT: 0,
    saveT: 0,
    moved: false,
    bannerT: null,
    target: null,
    thumb: null,
    thumbSeason: null,
    thumbKey: null,
    viewMap: null,
    veil: null,
    map: null,
    shell: null,
  };
  /** (3.0.4) Whoever is speaking, beside the story's card. */
  const talk = createTalk({ mode: talkMode, light: () => viewMode() === '2d' || quality() === 'low', onBroken: () => renderLayer() });
  // (…and small, round, on the page of those you know; a seal with a word on it for whoever wants no portraits)
  const faceOf = createFaces({ seal });
  const faceFor = (n) => faceOf(talkMode() === 'off' ? null : knownSitter(ui.s, n.id), { word: n.name[0], cls: n.alive ? '' : 'grey' });

  // ── persistence ──
  function persist({ now = false } = {}) {
    if (!ui.s) return;
    const json = saveGame(ui.s);
    ui.cloud?.save(json, ui.s.savedAt, { now });
  }

  function forgetSave() {
    clearGame();
    ui.cloud?.clear();
  }

  function storeMeta(meta) {
    saveMeta(meta);
    ui.cloud?.saveMeta(meta);
  }

  /** When running as a claude.ai page, sync with the player's cloud save. */
  async function syncCloud() {
    const cloud = await connectCloud();
    if (!cloud) return;
    ui.cloud = cloud;
    const remote = await cloud.load();
    const localSaved = ui.s?.savedAt || loadGame()?.savedAt || 0;
    if (remote && remote.savedAt > localSaved) {
      const s = parseSave(remote.json);
      if (s) {
        if (ui.s) {
          adopt(s);
          if (s.secl) A.tickSeclusion(s, Date.now());
          persist();
        } else saveGame(s);
        if (!ui.create) render();
      }
    } else if (ui.s) persist({ now: true });
    const rmeta = await cloud.loadMeta();
    const lmeta = loadMeta();
    if (rmeta && (rmeta.past?.length || 0) > (lmeta?.past?.length || 0)) saveMeta(rmeta);
    else if (lmeta) cloud.saveMeta(lmeta);
  }

  /** Take a save as the one being played. */
  function adopt(s) {
    E.ensureWorld(s);
    reread(s);
    s.vars.seen ||= {};
    for (const id of Object.keys(s.player.items || {})) s.vars.seen[id] = true;
    ui.s = s;
    ui.layerKey = null;
    ui.hudKeys = {};
    // (a save on another map than the one painted: the world is painted afresh when next drawn)
    if (ui.viewMap && ui.viewMap !== s.world.map) {
      stopWorld();
      forgetMapArt();
    }
    ui.view?.setState(s);
  }

  /** Do something to the save, then save and redraw. */
  function act(fn) {
    if (!ui.s) return;
    fn(ui.s);
    if (!ui.s.pending && !ui.s.dead && E.canResume(ui.s)) E.resume(ui.s);
    feats();
    persist();
    render();
  }

  /** (3.0.6) Whoever is near may be spoken to next: their painting is brought near too. */
  function foresee() {
    const s = ui.s;
    if (!s?.world || talkMode() === 'off') return;
    warm(heroSitter(s).pic?.file);
    for (const t of E.targetsNear(s, 520)) if (t.kind === 'npc') warm(knownSitter(s, t.id)?.pic?.file);
  }

  /** 成就: say any newly earned. */
  function feats() {
    if (!ui.s || !ui.shell) return;
    for (const f of checkFeats(ui.s)) toast(`成就：${f.name}——${f.desc}`, 'good');
  }

  // ── boot ──
  function boot() {
    // the page turns with the phone (or is turned for you, held upright): everything takes its new shape
    watchOrient(() => {
      ui.view?.resize();
      ui.titleScene?.resize();
      if (ui.sheet === 'map') renderLayer();
    });
    turnedScrolling(root);
    SND.init(root);
    SND.light(quality() === 'low');
    const s = loadGame();
    if (s) {
      adopt(s);
      if (s.secl) A.tickSeclusion(s, Date.now());
      persist();
    }
    render();
    syncCloud();
    clearInterval(ui.timer);
    ui.timer = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        tick();
        ui.view?.start();
        render();
      } else {
        persist({ now: true });
        ui.view?.stop();
      }
    });
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      ui.keys.delete(key);
      if (ui.s && ui.shell) fightKeys(e, key, false);
    });
    window.addEventListener('blur', () => ui.keys.clear());
  }

  function tick() {
    const s = ui.s;
    if (!s?.secl) return;
    const ended = A.tickSeclusion(s, Date.now());
    if (ended) {
      persist();
      render();
    } else {
      updateSecl();
      // keep the save current through a long seclusion, about once a game month
      if (s.secl.done - (ui.seclSaved ?? 0) >= 30 || s.secl.done < (ui.seclSaved ?? 0)) {
        ui.seclSaved = s.secl.done;
        persist();
      }
    }
  }

  // ── top-level render ──
  function render() {
    if (!ui.s) return ui.create ? renderCreate() : renderTitle();
    renderGame();
  }

  // ── title ──
  function renderTitle() {
    SND.screen('title');
    stopWorld();
    clear(root);
    const canvas = h('canvas.title-bg', { 'aria-hidden': 'true' });
    const painting = h('div.title-bg.title-pic');
    const hasSave = !!loadGame();
    const meta = loadMeta();
    root.appendChild(
      h('div.title-screen', painting,
        h('div.title-inner',
          h('h1.game-title', '一介散修'),
          h('p.tagline', '天道為眾生寫好了命。', h('br'), '只有你，不在命簿上。'),
          h('div.title-actions',
            hasSave ? h('button.btn.primary', { onclick: () => { adopt(loadGame()); render(); } }, '繼續修行') : null,
            h('button.btn' + (hasSave ? '' : '.primary'), { onclick: () => beginCreate(meta) }, hasSave ? '開始新的一生' : '踏入仙途'),
            h('button.btn.ghost', { onclick: () => { ui.panel = 'import-title'; renderTitle(); } }, '匯入存檔'),
          ),
          ui.panel === 'import-title' ? importBox(() => { ui.panel = null; }) : null,
          meta?.past?.length ? h('p.past-lives', `前世 ${meta.past.length} 次。系統記得你。`) : null,
          h('p.version', `試玩版 ${VERSION} ・ 第一章至第三章、第四章前半`),
        ),
      ),
    );
    ui.titleScene?.stop();
    // (3.0.6) the painting, alive; where it cannot be had, the mountains as the brushes of the game draw them
    const scene = (ui.titleScene = createTitle(painting, {
      easy: quality() === 'low',
      still: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
      onReady: () => painting.parentNode?.classList.add('painted'),
      failed() {
        if (ui.titleScene !== scene || !painting.isConnected) return;
        painting.replaceWith(canvas);
        ui.titleScene = createScene(canvas);
        ui.titleScene.set({ kind: 'mountain', seed: 3012, season: seasonOf(new Date().getMonth() * 30), pose: 'stand' });
        ui.titleScene.start();
      },
    }));
    scene.start();
    prepareWorld();
  }

  function stopWorld() {
    ui.view?.stop();
    ui.view?.destroy?.();
    ui.view = null;
    ui.shell = null;
  }

  // ── character creation ──
  function beginCreate(meta) {
    const seed = (crypto.getRandomValues(new Uint32Array(1))[0] | 0) || 1;
    ui.create = { name: randomName(), gender: '男', origin: 'farmer', seed, rerolls: 3, meta: meta || null };
    ui.panel = null;
    render();
  }

  function randomName() {
    const sur = '林陳李張王劉楊趙黃周吳徐孫胡朱高何郭馬羅梁宋鄭謝韓唐許沈葉蘇';
    const giv = ['青', '遠', '塵', '舟', '寧', '川', '默', '安', '秋', '白', '言', '晚', '照', '平', '歸', '石', '雨', '溪'];
    const r = () => Math.floor(Math.random() * 1e9);
    const one = giv[r() % giv.length];
    const two = r() % 2 ? giv[r() % giv.length] : '';
    return sur[r() % sur.length] + one + two;
  }

  function renderCreate() {
    SND.screen('create');
    ui.titleScene?.stop();
    const c = ui.create;
    const fate = rollFate(c.seed);
    const o = ORIGINS[c.origin];
    const attrs = { ...fate.attrs };
    for (const [k, v] of Object.entries(o.mods)) attrs[k] = Math.max(1, Math.min(10, attrs[k] + v));
    clear(root);
    // (3.0.6) who you are going to be, standing beside it
    const you = talk.attend({ player: { gender: c.gender, realm: 0 }, tod: 9 }, 'you', 'create');
    const nameInput = h('input.name-input', { id: 'name', value: c.name, maxlength: 6, autocomplete: 'off' });
    nameInput.addEventListener('input', () => (c.name = nameInput.value));
    root.appendChild(h('div.create-room' + (you ? '.with' : ''), you ? h('div.attend', you) : null,
      h('div.create',
        h('h2.create-title', '入世'),
        c.meta?.past?.length ? h('p.muted.past-line', `第 ${c.meta.past.length + 1} 世。問道系統的記憶仍在。`) : null,
        h('section.create-block.name-block',
          h('label.field-label', { for: 'name' }, '姓名'),
          h('div.name-row', nameInput, h('button.btn.small', { onclick: () => { c.name = randomName(); renderCreate(); } }, '隨機')),
          h('div.toggle', ['男', '女'].map((g) => h('button.btn.small' + (c.gender === g ? '.on' : ''), { onclick: () => { c.gender = g; renderCreate(); } }, g))),
        ),
        h('section.create-block.origin-block',
          h('div.field-label', '出身'),
          h('div.origins', Object.entries(ORIGINS).map(([id, og]) =>
            h('button.origin' + (c.origin === id ? '.on' : ''), { onclick: () => { c.origin = id; renderCreate(); } },
              h('b', og.name), h('span', og.blurb)))),
        ),
        h('section.create-block.fate',
          h('div.field-label', '天命'),
          h('div.attrs', Object.entries(ATTRS).map(([k, label]) =>
            h('div.attr', h('span', label), h('b', attrWord(attrs[k])), h('i', attrs[k])))),
          h('p.root-line', '靈根：', h('b', ROOTS[fate.root.type].name), `（${fate.root.els.join('、')}）`),
          h('p.muted.small', '資質是天定的。可以再看三次，但別抱太大希望——你不是天驕。'),
          h('button.btn.small', { disabled: c.rerolls <= 0, onclick: () => { c.seed = (c.seed * 1103515245 + 12345) | 0; c.rerolls -= 1; renderCreate(); } }, `再觀一次（剩 ${c.rerolls}）`),
        ),
        h('div.create-actions',
          h('button.btn.ghost', { onclick: () => { ui.create = null; render(); } }, '返回'),
          h('button.btn.primary', { onclick: () => startLife(fate) }, '就這樣吧'),
        ),
      ),
    ));
  }

  function startLife(fate) {
    const c = ui.create;
    const name = (c.name || '').trim() || randomName();
    const meta = c.meta;
    const s = migrate(newGame({ name, gender: c.gender, origin: c.origin, fate, seed: c.seed, meta: meta ? { sysExp: meta.sysExp, frags: meta.frags, life: meta.past.length, past: meta.past, hates: meta.hates || [] } : null }));
    if (meta?.sysExp) s.sys.bound = false; // re-binds during the opening
    s.world = null;
    E.ensureWorld(s);
    // you wake at the foot of 斷魂崖
    s.world.x = 1360;
    s.world.y = 2740;
    startEvent(s, 'intro_fall');
    ui.create = null;
    adopt(s);
    persist();
    render();
  }

  // ── the world screen ──
  function renderGame() {
    SND.screen('world');
    ui.titleScene?.stop();
    ui.titleScene = null;
    if (!ui.shell || !root.contains(ui.shell)) buildShell();
    renderHud(true);
    renderDock();
    renderLayer();
  }

  function buildShell() {
    clear(root);
    const canvas = h('canvas.world-canvas', { 'aria-label': '你所在的世界。左下拖動行走，點一下地面走過去。' });
    // played sideways: who you are at the top left, the map and the menus at the top right,
    // the stick under the left thumb, what you can do (or the fight's buttons) under the right
    const shell = h('div.game.worldmode',
      canvas,
      // (hurt: the edge of the world goes red a moment — under the HUD, over the world)
      h('div.hurt-edge', { 'aria-hidden': 'true' }),
      h('div.hud',
        h('div.hud-left',
          h('header.hud-top'),
          h('div.hud-row',
            h('button.place-tag', { onclick: showPlaceInfo }),
            h('div.hud-flags'),
          ),
          h('div.hud-goals',
            h('button.hud-goal', { type: 'button', onclick: showGoal, hidden: true }, h('b', '目標'), h('span')),
            // (3.2) the 劫雲 over you: let it fall here (content/events/leijie.js lj_here)
            h('button.hud-jie', { type: 'button', onclick: callCloud, hidden: true }, '渡劫'),
          ),
        ),
        h('button.minimap-btn', { 'aria-label': '打開地圖', onclick: () => openSheet('map') }, h('canvas.minimap', { width: 192, height: 192 })),
        h('div.toasts', { 'aria-live': 'polite' }),
        h('div.banner'),
      ),
      h('div.joy', { 'aria-hidden': 'true' }, h('i')),
      h('div.coach', { role: 'note', onclick: () => hideCoach() }),
      h('div.walk-hint', h('span', '左下拖動：行走'), h('span', '點地面：走過去'), h('span', '點人或東西：互動')),
      h('div.caption'),
      h('div.actbar',
        h('button.act-btn', { onclick: doAct }),
        h('button.sit-btn', { onclick: () => openSheet('rest'), 'aria-label': '歇息、搜尋、閉關' }, '坐'),
        h('button.art-btn', { onclick: toggleArts, 'aria-label': '術：法術與符籙（F）', hidden: true }, '術'),
        h('button.fly-btn', { onclick: toggleFly, 'aria-label': '飛上天，或落地（R）', hidden: true }, '飛'),
      ),
      h('div.arts-pop', { role: 'menu', 'aria-label': '術' }),
      h('div.secl-bar'),
      combatHudEl(),
      combatPadEl(),
      h('nav.dock'),
      h('div.layer', { onpointerdown: (e) => talk.look(e), onpointermove: (e) => talk.look(e) }),
    );
    root.appendChild(shell);
    ui.shell = shell;
    ui.view = makeView(canvas);
    ui.view.resize();
    ui.view.setState(ui.s);
    ui.view.start();
    tellOfPicture();
    bindPointer(shell.querySelector('canvas.world-canvas'));
    // 手感: the world (and what is drawn over it) shakes as blows land; the buttons never do
    let shaking = null;
    ui.feel = createFeel({
      canvases: () => (shaking?.every((c) => c.isConnected) ? shaking : (shaking = [...shell.querySelectorAll('canvas.world-canvas, canvas.world-overlay')])),
      edge: shell.querySelector('.hurt-edge'),
    });
    ui.viewMap = mapId();
  }

  // ── another map ──

  /** What was painted of the last map (its thumbnail, the map page's place) is no use on this one. */
  function forgetMapArt() {
    ui.thumb = null;
    ui.thumbKey = null;
    ui.map = null;
    ui.mapOpenedAt = null;
    ui.hudKeys = {};
  }

  /**
   * You crossed into another map: the world stops where it is, a veil comes
   * down with the land's name on it, the new land is painted under it, and
   * the veil lifts.
   */
  function changeMap(map) {
    ui.view?.stop();
    showVeil(map);
    // (two frames: the veil is seen before the work of painting begins)
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const keep = ui.sheet;
      stopWorld();
      forgetMapArt();
      ui.sheet = keep;
      render();
      if (ui.veil) root.appendChild(ui.veil);
      setTimeout(hideVeil, 450);
    }));
  }

  function showVeil(map) {
    const M = MAPS[map];
    const el = ui.veil || (ui.veil = h('div.veil', { role: 'status' }));
    clear(el);
    put(el, h('div.veil-name', M.name), h('div.veil-sub', M.title.split('・')[1] || ''));
    el.classList.remove('out');
    root.appendChild(el);
    void el.offsetWidth;
    el.classList.add('on');
  }

  function hideVeil() {
    const el = ui.veil;
    if (!el) return;
    el.classList.add('out');
    setTimeout(() => {
      if (!el.classList.contains('out')) return;
      el.classList.remove('on', 'out');
      el.remove();
    }, 900);
  }

  /** While the title shows, quietly work out the lie of the land, so the world opens quickly. */
  function prepareWorld() {
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 400));
    idle(() => {
      world();
      idle(() => heights());
    });
  }

  /** The 3D world where the device can draw it (and the player has not asked for the flat map). */
  function makeView(canvas) {
    const opts = { onFrame, idle: () => !!(ui.s && (ui.s.pending || ui.sheet || ui.s.dead || endingOn(ui.s))) };
    if (viewMode() === '3d') {
      try {
        let chosen = null;
        try {
          chosen = localStorage.getItem('yijie-quality');
        } catch {
          chosen = null;
        }
        return createWorld3D(canvas, {
          ...opts,
          quality: chosen || 'high',
          // a slow device drops to the lighter picture by itself (unless you chose)
          onSlow: chosen ? null : () => {
            SND.light(true);
            toast('畫面較吃力，已改用省電畫質。可在「系統」裡調整。');
          },
          // (3.0.2) a picture that cannot be drawn: the lighter one first, and the flat map if that cannot be either
          onBroken: (flat) => {
            if (!flat) SND.light(true);
            else {
              view = '2d';
              const keep = ui.sheet;
              stopWorld();
              ui.sheet = keep;
              renderGame();
            }
            toast(`這裡的畫面畫不出來，先換成${flat ? '平面' : '省電'}的畫法。可在「系統 → 畫面」換回來。`);
          },
        });
      } catch (e) {
        console.warn('3D world unavailable, using the flat map', e);
        const fresh = canvas.cloneNode(false);
        canvas.replaceWith(fresh);
        canvas = fresh;
      }
    }
    return createWorldView(canvas, opts);
  }

  /** (3.0.1) The picture was made anew: whoever has chosen a lighter one is told, once, where the new one is. */
  function tellOfPicture() {
    try {
      if (localStorage.getItem('yijie-picture')) return;
      localStorage.setItem('yijie-picture', '3.0.1');
    } catch {
      return;
    }
    if (!canDraw3D() || (viewMode() === '3d' && quality() === 'high')) return;
    setTimeout(() => ui.shell && toast('畫面重做過了。想看新的樣子：「系統 → 畫面」選「立體」和「畫質・精細」。'), 2500);
  }

  /** Switch between the 3D world and the flat map (rebuilds the world screen). */
  function setView(mode) {
    try {
      localStorage.setItem('yijie-view', mode);
    } catch {
      /* private mode: it holds for this visit */
    }
    view = mode;
    const keep = ui.sheet;
    stopWorld();
    ui.sheet = keep;
    renderGame();
  }

  function quality() {
    try {
      return localStorage.getItem('yijie-quality') || 'high';
    } catch {
      return 'high';
    }
  }

  function setQuality(q) {
    SND.light(q === 'low');
    try {
      localStorage.setItem('yijie-quality', q);
    } catch {
      /* private mode */
    }
    ui.view?.setQuality?.(q);
    renderLayer();
  }

  /** (3.0) How dark it gets when 天傾's eye blinks (world/candle.js), kept on this device. */
  function chooseBlink(m) {
    setBlinkMode(m);
    try {
      localStorage.setItem('yijie-blink', m);
    } catch {
      /* private mode: it holds for this visit */
    }
  }
  try {
    setBlinkMode(localStorage.getItem('yijie-blink'));
  } catch {
    /* private mode */
  }

  function viewMode() {
    let pref = view;
    if (!pref) {
      try {
        pref = localStorage.getItem('yijie-view');
      } catch {
        pref = null;
      }
    }
    if (pref === '2d') return '2d';
    return canDraw3D() ? '3d' : '2d';
  }

  const $ = (sel) => ui.shell?.querySelector(sel);

  // ── every frame ──
  function onFrame(dt) {
    const s = ui.s;
    if (!s || !ui.shell) return;
    const paused = !!(s.pending || s.dead || s.secl || ui.sheet || endingOn(s));
    if (!paused) {
      const input = currentInput();
      const before = [s.world.x, s.world.y];
      // (a blow landing stops the world a moment; the last of them falling slows it)
      const pace = ui.feel ? ui.feel.frame(CB.combatOf(s), dt) : 1;
      E.step(s, dt * pace, input);
      if (s.world.x !== before[0] || s.world.y !== before[1]) {
        ui.moved = true;
        if (ui.caption && Math.hypot(s.world.x - ui.caption.at[0], s.world.y - ui.caption.at[1]) > 60) hideCaption();
      }
    } else ui.feel?.calm();
    combatHud();
    SND.frame(s, dt, { sheet: ui.sheet, cbtReady: ui.cbtReady, clock: ui.view?.clock?.() });
    for (const f of E.takeFeed(s)) toast(f.text, f.kind);
    for (const sig of E.takeSignals(s)) onSignal(sig);
    // something happened out there: an event, a death
    const key = layerKeyOf(s);
    if (key !== ui.layerKey) {
      persist();
      renderLayer();
      renderDock();
    }
    ui.hudT += dt;
    if (ui.hudT > 0.2) {
      ui.hudT = 0;
      renderHud();
    }
    ui.featT = (ui.featT || 0) + dt;
    if (ui.featT > 2) {
      ui.featT = 0;
      feats();
      foresee();
    }
    ui.saveT += dt;
    if (ui.saveT > 6 && ui.moved) {
      ui.saveT = 0;
      ui.moved = false;
      persist();
    }
  }

  function layerKeyOf(s) {
    if (s.dead && !s.pending) return 'dead';
    if (endingOn(s) && !s.pending) return s.flags.chapter3_ending ? 'ending3' : s.flags.chapter2_ending ? 'ending2' : 'ending';
    if (s.pending) {
      const p = s.pending;
      return `ev:${p.id || p.title}:${p.step}:${p.result ? 1 : 0}:${p.notice ? 1 : 0}`;
    }
    return ui.sheet ? `sheet:${ui.sheet}` : '';
  }

  // ── controls ──
  function currentInput() {
    if (ui.joy?.active) return { x: ui.joy.vx, y: ui.joy.vy };
    const k = ui.keys;
    let x = 0;
    let y = 0;
    if (k.has('a') || k.has('arrowleft')) x -= 1;
    if (k.has('d') || k.has('arrowright')) x += 1;
    if (k.has('w') || k.has('arrowup')) y -= 1;
    if (k.has('s') || k.has('arrowdown')) y += 1;
    return x || y ? { x, y } : null;
  }

  function onKey(e) {
    if (!ui.s || !ui.shell || e.target.closest?.('input, textarea')) return;
    const key = e.key.toLowerCase();
    ui.kbd = true;
    if (fightKeys(e, key, true)) return;
    if (['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) {
      if (!ui.s.pending && !ui.sheet) {
        ui.keys.add(key);
        e.preventDefault();
      }
      return;
    }
    if (key === 'escape' && ui.sheet) {
      closeSheet();
      return;
    }
    if (key === 'escape' && ui.artsOpen) {
      toggleArts();
      return;
    }
    if (key === 'f' && !ui.s.pending && !ui.sheet && !ui.s.secl) {
      toggleArts();
      return;
    }
    if (key === 'r' && !ui.s.pending && !ui.sheet && !ui.s.secl) {
      toggleFly();
      return;
    }
    if ((key === 'e' || key === ' ' || key === 'enter') && !ui.s.pending && !ui.sheet && e.target === document.body) {
      e.preventDefault();
      doAct();
    }
    if (key === 'm' && !ui.s.pending) openSheet(ui.sheet === 'map' ? null : 'map');
  }

  /**
   * The world under your fingers (all in the page's terms: see platform/orient.js).
   * One finger dragged is the stick: its middle where the finger went down,
   * or, down on the ring at the bottom left, the ring itself (it moves at
   * once). A finger put down and lifted is a tap. With the stick in one
   * hand, a finger of the other is a tap of its own (strike the beast it
   * lands on); two fingers put down together pinch the view nearer or farther.
   */
  function bindPointer(canvas) {
    const pts = new Map(); // every finger on the world: { x, y, x0, y0, t0 }
    let pinch = null;
    const joyEl = $('.joy');
    const knob = joyEl.firstChild;
    const JOY_R = 58;
    const steer = (j, x, y) => {
      const dx = x - j.cx;
      const dy = y - j.cy;
      const d = Math.hypot(dx, dy);
      const k = Math.min(1, d / JOY_R);
      j.vx = d ? (dx / d) * k : 0;
      j.vy = d ? (dy / d) * k : 0;
      knob.style.transform = `translate(${j.vx * JOY_R}px, ${j.vy * JOY_R}px)`;
    };
    const hold = (j, x, y) => {
      j.active = true;
      j.cx = x;
      j.cy = y;
      hideCaption();
      const r = rectOf(canvas);
      joyEl.style.left = `${x - r.left}px`;
      joyEl.style.top = `${y - r.top}px`;
      joyEl.classList.add('on');
    };
    const letGo = () => {
      ui.joy = null;
      joyEl.classList.remove('on');
      joyEl.style.left = '';
      joyEl.style.top = '';
      knob.style.transform = '';
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (!ui.s || ui.s.pending || ui.sheet) return;
      canvas.setPointerCapture?.(e.pointerId);
      const q = pt(e);
      pts.set(e.pointerId, { x: q.x, y: q.y, x0: q.x, y0: q.y, t0: performance.now() });
      const j = ui.joy;
      if (!j) {
        ui.joy = { pid: e.pointerId, active: false, cx: q.x, cy: q.y, vx: 0, vy: 0 };
        // down on the resting ring: the ring is the stick
        if (joyEl.classList.contains('idle') && !joyEl.classList.contains('on')) {
          const r = rectOf(joyEl);
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          if (Math.hypot(q.x - cx, q.y - cy) < r.width * 0.7) {
            hold(ui.joy, cx, cy);
            steer(ui.joy, q.x, q.y);
          }
        }
        return;
      }
      if (!j.active && pts.size === 2) {
        // two fingers down before either moved: a pinch, not a walk
        const [a, b] = [...pts.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: ui.view.zoom };
        letGo();
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      const q = pt(e);
      if (e.pointerType === 'mouse') ui.mouse = { x: q.x, y: q.y, t: performance.now() };
      const p = pts.get(e.pointerId);
      if (!p) return;
      p.x = q.x;
      p.y = q.y;
      if (pinch) {
        if (pts.size === 2) {
          const [a, b] = [...pts.values()];
          ui.view.setZoom(pinch.z * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d));
        }
        return;
      }
      const j = ui.joy;
      if (!j || j.pid !== e.pointerId) return;
      if (!j.active && Math.hypot(q.x - p.x0, q.y - p.y0) > 12) hold(j, p.x0, p.y0);
      if (j.active) steer(j, q.x, q.y);
    });
    const end = (e) => {
      const p = pts.get(e.pointerId);
      pts.delete(e.pointerId);
      if (!p) return;
      if (pinch) {
        if (pts.size === 0) pinch = null;
        return;
      }
      const quick = e.type === 'pointerup' && performance.now() - p.t0 < 500 && Math.hypot(p.x - p.x0, p.y - p.y0) < 12;
      const j = ui.joy;
      if (j && j.pid === e.pointerId) {
        const walked = j.active;
        letGo();
        if (!walked && quick) tap(p.x, p.y);
        else persist();
        return;
      }
      // a finger of the other hand, the stick still held: a tap
      if (quick) tap(p.x, p.y);
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      ui.view.setZoom(ui.view.zoom * (e.deltaY > 0 ? 0.9 : 1.1));
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** A tap on the world (where, in the page's terms): walk there, or to the person or thing you tapped. */
  function tap(cx, cy) {
    const s = ui.s;
    if (!s || s.pending || s.secl || ui.sheet) return;
    const rect = rectOf(ui.shell.querySelector('canvas.world-canvas'));
    const sx = cx - rect.left;
    const sy = cy - rect.top;
    const [wx, wy] = ui.view.screenToWorld(sx, sy);
    hideCaption();
    // (up in the air you strike at nothing on the ground; a tap is where to fly)
    const up = E.airborne(s);
    const beast = !up && beastAt(sx, sy);
    if (beast) {
      CB.strikeAt(s, beast.uid);
      return;
    }
    if (CB.inCombat(s)) CB.stopStriking(s);
    // the thing under your finger (people are tall: count a tap on their body)
    let best = null;
    let bd = 34;
    for (const t of E.targetsNear(s, 700)) {
      const [px, py] = ui.view.worldToScreen(t.x, t.y);
      let d = Math.hypot(px - sx, py - sy);
      if (t.kind === 'npc' || t.kind === 'folk') {
        const [bx, by] = ui.view.worldToScreen(t.x, t.y, 18);
        d = Math.min(d, Math.hypot(bx - sx, by - sy));
      }
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    if (best) {
      if (best.d <= best.reach && !up) act((x) => E.interact(x, best));
      else E.walkTo(s, best.x, best.y, best);
      return;
    }
    ui.view.markTap(wx, wy);
    E.walkTo(s, wx, wy);
  }

  // ── 術: spells and 符 out in the world ──

  /** Open (or close) the little list of what you can cast or burn here. */
  function toggleArts() {
    const s = ui.s;
    ui.artsOpen = !ui.artsOpen && !!s && !s.pending && !s.secl && !CB.inCombat(s) && AR.artsOf(s).length > 0;
    if (ui.artsOpen) hideCaption();
    renderArts();
  }

  function renderArts() {
    const el = $('.arts-pop');
    if (!el) return;
    el.classList.toggle('on', !!ui.artsOpen);
    if (!ui.artsOpen) return;
    const s = ui.s;
    const list = AR.artsOf(s);
    const key = list.map((a) => `${a.id}:${a.n || 0}:${Math.ceil(a.left)}:${a.why || ''}`).join('|');
    if (el.dataset.key === key) return;
    el.dataset.key = key;
    clear(el);
    put(el, ...list.map((a) => h('button.art' + (a.kind === 'talisman' ? '.fu' : ''), {
      type: 'button', title: a.desc, disabled: !!a.why,
      onclick: () => {
        if (!AR.castArt(ui.s, a.id)) return;
        ui.artsOpen = false;
        renderArts();
        persist();
      },
    },
    h('b', a.name),
    h('span', a.kind === 'talisman' ? `×${a.n}` : a.left > 0 ? `${Math.ceil(a.left)} 息` : `靈力 ${a.mp}`),
    )));
  }

  /** The 術 button shows when there is something to cast or burn; the list keeps up while it is open. */
  function artsHud() {
    const s = ui.s;
    const btn = $('.art-btn');
    if (!btn) return;
    const any = !s.pending && !s.secl && !CB.inCombat(s) && AR.artsOf(s).length > 0;
    btn.hidden = !any;
    if (!any && ui.artsOpen) ui.artsOpen = false;
    renderArts();
  }

  // ── flight: up, and down again ──

  function toggleFly() {
    const s = ui.s;
    if (!s || s.pending || s.secl) return;
    ui.artsOpen = false;
    act((x) => (E.airborne(x) ? E.land(x) : E.takeOff(x)));
  }

  /** The 飛 button: there when you have something to fly on (or are up); 落 while you are up. */
  function flyHud() {
    const s = ui.s;
    const btn = $('.fly-btn');
    if (!btn) return;
    const up = E.airborne(s);
    const can = up || (!!flyMeans(s).by && !s.pending && !s.secl && !CB.inCombat(s));
    btn.hidden = !can;
    // ((2.1) on the waves: 岸 — to the shore)
    const word = up ? (E.liftOf(s).sea ? '岸' : '落') : '飛';
    if (btn.textContent !== word) btn.textContent = word;
    btn.classList.toggle('down', up);
    btn.disabled = up && !!s.world.fly.forced;
    $('.sit-btn').hidden = up;
  }

  function doAct() {
    const s = ui.s;
    if (!s || s.pending || s.secl) return;
    const t = E.nearestTarget(s);
    if (!t) return;
    hideCaption();
    act((x) => E.interact(x, t));
  }

  function onSignal(sig) {
    SND.signal(sig);
    if (sig.caption) showCaption(sig.caption);
    if (sig.open === 'shop') openSheet('shop');
    if (sig.open === 'home') openSheet('home');
    if (sig.open === 'board') {
      ui.board = sig.board;
      openSheet('board');
    }
    if (sig.combat) combatSignal(sig);
    if (sig.map) changeMap(sig.map);
  }

  // ── a fight as you move ──

  /** Keys 1–4: the moves of the set in hand, in their places (Tab: the next set). */
  const SKILL_KEYS = { 1: 0, 2: 1, 3: 2, 4: 3 };
  const SLOT_OF = { s1: 0, s2: 1, s3: 2, s4: 3 };
  const SET_WORD = '壹貳參';
  /** What those out there are doing that is nothing to fight: down, hidden, on their knees, on their way. */
  const CALM = new Set(['dead', 'flee', 'vanish', 'gone', 'hide', 'yield', 'leave', 'down']);

  /** The beast under a tap, if any (they are low to the ground: count a tap on their body). */
  function beastAt(sx, sy) {
    let best = null;
    let bd = 52;
    for (const b of CB.beastsInWorld(ui.s, 800)) {
      if (CALM.has(b.state) || b.state === 'talk' || b.side === 'ally') continue;
      for (const up of [0, 12, 24]) {
        const [px, py] = ui.view.worldToScreen(b.x, b.y, up);
        const d = Math.hypot(px - sx, py - sy);
        if (d < bd) {
          bd = d;
          best = b;
        }
      }
    }
    return best;
  }

  /** Where the mouse points on the ground (if it has moved lately). */
  function mouseAim() {
    const m = ui.mouse;
    if (!m || performance.now() - m.t > 8000 || !ui.view) return null;
    const rect = rectOf(ui.shell.querySelector('canvas.world-canvas'));
    return ui.view.screenToWorld(m.x - rect.left, m.y - rect.top);
  }

  /** Which way you are steering (stick or keys), if at all. */
  function moveDir() {
    const i = currentInput();
    if (!i || (!i.x && !i.y)) return null;
    return [i.x, i.y];
  }

  /** A drag on the screen as a way across the ground (as it looks: the camera tilts the ground away). */
  function dragToWorld(dx, dy) {
    const w = ui.s.world;
    const d = Math.hypot(dx, dy) || 1;
    const [px, py] = ui.view.worldToScreen(w.x, w.y);
    const [gx, gy] = ui.view.screenToWorld(px + (dx / d) * 120, py + (dy / d) * 120);
    const n = Math.hypot(gx - w.x, gy - w.y) || 1;
    return [(gx - w.x) / n, (gy - w.y) / n];
  }

  /** J strikes, 1–4 cast (aimed with the mouse: hold to see where, let go to loose), Tab brings the next set to hand, space or shift steps aside, Q takes a pill. */
  function fightKeys(e, key, down) {
    const s = ui.s;
    if (!s || s.pending || s.secl || s.dead || ui.sheet || e.target?.closest?.('input, textarea')) return false;
    if (key === 'j') {
      e.preventDefault();
      if (down) CB.attackCmd(s, mouseAim(), true);
      else CB.attackRelease(s);
      return true;
    }
    if (key === 'tab' && (CB.inCombat(s) || ui.cbtReady)) {
      e.preventDefault();
      if (down && !e.repeat) nextSet();
      return true;
    }
    const id = key in SKILL_KEYS ? CB.hotbarOf(s)[SKILL_KEYS[key]]?.id : null;
    if (id) {
      e.preventDefault();
      if (down) ui.keyAim = ui.keyAim || id;
      else if (ui.keyAim === id) {
        CB.castCmd(s, id, mouseAim());
        ui.keyAim = null;
        CB.setPreview(s, null);
      }
      return true;
    }
    if (key === 'q' && (CB.inCombat(s) || ui.cbtReady)) {
      e.preventDefault();
      if (down && !e.repeat) CB.pillCmd(s);
      return true;
    }
    if (key === 'f' && (CB.inCombat(s) || ui.cbtReady)) {
      e.preventDefault();
      if (down && !e.repeat) CB.talismanCmd(s, mouseAim());
      return true;
    }
    // (2.1) G: the 神通 in its 格 (瞬移 out of a fight too), the way you steer, else toward the mouse, else the way you face
    if (key === 'g' && shenOf(s)) {
      e.preventDefault();
      if (down && !e.repeat) {
        const m = mouseAim();
        const w = s.world;
        CB.shenCmd(s, moveDir() || (m ? [m[0] - w.x, m[1] - w.y] : null));
      }
      return true;
    }
    if ((key === ' ' && (CB.inCombat(s) || ui.cbtReady)) || key === 'shift' || key === 'k') {
      e.preventDefault();
      if (down && !e.repeat) {
        const m = mouseAim();
        const w = s.world;
        CB.dashCmd(s, moveDir() || (m ? [m[0] - w.x, m[1] - w.y] : null));
      }
      return true;
    }
    return false;
  }

  /** The bars at the top in a fight: your blood and 靈力, and whom you are fighting. */
  function combatHudEl() {
    return h('div.cbt-hud',
      h('div.cbt-top',
        h('div.cbt-who', h('b.cbt-name'), h('span.cbt-realm'), h('span.cbt-state')),
        h('div.cbt-bar.hp', h('i'), h('span')),
        h('div.cbt-bar.mp', h('i'), h('span')),
      ),
      h('div.cbt-foe', h('div.cbt-foe-name'), h('div.cbt-bar.foe', h('i'))),
      // a boss: its blood across the top, marked where it will change
      h('div.cbt-boss', h('div.cbt-boss-name', h('b'), h('span')), h('div.cbt-bar.boss', h('i'))),
    );
  }

  /** Bring the next set (修煉 → 技能) to hand: saved, and said. */
  function nextSet() {
    const s = ui.s;
    if (!CB.useSetCmd(s)) return;
    ui.keyAim = null;
    CB.setPreview(s, null);
    const names = CB.hotbarOf(s).filter((m) => m && !m.locked).map((m) => m.name);
    toast(`換上第${SET_WORD[SK.hotbarState(s).cur]}組：${names.join('、') || '（空）'}`);
    persist();
  }

  /** The buttons on the right: strike, the four moves of the set in hand (and the set to change to), step aside, a pill. */
  function combatPadEl() {
    const pad = h('div.cbt-pad');
    const make = (id, cls, key) => {
      const el = h(`button.cbt-btn.${cls}`, { type: 'button', 'data-id': id }, h('b'), h('small'), h('i.cbt-cd'), h('kbd', key));
      pad.appendChild(el);
      return el;
    };
    const strike = make('strike', 'strike', 'J');
    const release = () => {
      strike.classList.remove('down');
      if (ui.s) CB.attackRelease(ui.s);
    };
    strike.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!ui.s) return;
      strike.setPointerCapture?.(e.pointerId);
      strike.classList.add('down');
      CB.attackCmd(ui.s, null, true);
    });
    strike.addEventListener('pointerup', release);
    strike.addEventListener('pointercancel', release);
    for (const [cls, key] of [['s1', '1'], ['s2', '2'], ['s3', '3'], ['s4', '4']]) aimButton(make('', cls, key));
    const sw = make('setsw', 'setsw', 'Tab');
    sw.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!ui.s) return;
      sw.classList.add('down');
      nextSet();
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) sw.addEventListener(ev, () => sw.classList.remove('down'));
    const dash = make('dash', 'dash', '␣');
    dash.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!ui.s) return;
      dash.classList.add('down');
      CB.dashCmd(ui.s, moveDir());
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) dash.addEventListener(ev, () => dash.classList.remove('down'));
    const tal = make('tal', 'tal', 'F');
    tal.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!ui.s) return;
      tal.classList.add('down');
      CB.talismanCmd(ui.s);
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) tal.addEventListener(ev, () => tal.classList.remove('down'));
    const pill = make('pill', 'pill', 'Q');
    pill.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!ui.s) return;
      pill.classList.add('down');
      CB.pillCmd(ui.s);
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) pill.addEventListener(ev, () => pill.classList.remove('down'));
    // (2.1) the 神通 in its 格 (元嬰 on; none: no button)
    const shen = make('shen', 'shen', 'G');
    shen.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!ui.s) return;
      shen.classList.add('down');
      CB.shenCmd(ui.s, moveDir());
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) shen.addEventListener(ev, () => shen.classList.remove('down'));
    // 相生連招: the run you are on, and what carries it on
    pad.appendChild(h('div.cbt-chain', { 'aria-live': 'polite' }));
    return pad;
  }

  /**
   * A move's button: a tap casts it at whoever you are after; a drag aims it
   * (the ground shows where), and letting go casts it — unless you drag back
   * onto the button, which calls it off.
   */
  function aimButton(el) {
    let st = null;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!ui.s || !el.dataset.id) return;
      el.setPointerCapture?.(e.pointerId);
      // (the move in this place as you pressed it: it stays the same until you let go)
      const q = pt(e);
      st = { id: el.dataset.id, pid: e.pointerId, sx: q.x, sy: q.y, aiming: false, off: false, pt: null };
      el.classList.add('down');
    });
    el.addEventListener('pointermove', (e) => {
      if (!st || e.pointerId !== st.pid || !ui.s) return;
      const q = pt(e);
      const dx = q.x - st.sx;
      const dy = q.y - st.sy;
      const d = Math.hypot(dx, dy);
      if (!st.aiming && d > 14) st.aiming = true;
      if (!st.aiming) return;
      st.off = d < 16;
      const id = st.id;
      const k = CB.kitOf(ui.s).find((x) => x.id === id);
      if (!k) return;
      const [ux, uy] = dragToWorld(dx, dy);
      const reach = k.aim === 'ground' || k.aim === 'bolt' ? k.range * Math.min(1, d / 90) : k.range || 60;
      const w = ui.s.world;
      st.pt = [w.x + ux * reach, w.y + uy * reach];
      CB.setPreview(ui.s, st.off ? null : { id, pt: st.pt });
      el.classList.toggle('off', st.off);
    });
    const end = (e) => {
      if (!st || e.pointerId !== st.pid) return;
      el.classList.remove('down', 'off');
      if (ui.s) {
        CB.setPreview(ui.s, null);
        if (e.type === 'pointerup' && !(st.aiming && st.off)) CB.castCmd(ui.s, st.id, st.aiming ? st.pt : null);
      }
      st = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  /** Each frame: show the fight's HUD and buttons when it matters, and keep them true. */
  function combatHud() {
    const s = ui.s;
    const shell = ui.shell;
    if (!s || !shell) return;
    const C = CB.combatOf(s);
    const me = CB.hero(s, C);
    const w = s.world;
    const free = !s.pending && !s.secl && !s.dead && !ui.sheet;
    // a beast close by that might come for you: the buttons are ready before it does
    const ready = free && !w.fly && (C.on || CB.beastsInWorld(s, 400).some((b) => b.side !== 'ally' && !CALM.has(b.state) && Math.hypot(b.x - w.x, b.y - w.y) < 300));
    const on = free && C.on;
    ui.cbtReady = ready;
    shell.classList.toggle('combat', on);
    shell.classList.toggle('cbt-ready', ready);
    shell.classList.toggle('kbd', !!ui.kbd);
    if (ui.keyAim) {
      const k = CB.kitOf(s).find((x) => x.id === ui.keyAim);
      CB.setPreview(s, { id: ui.keyAim, pt: mouseAim() || CB.autoAim(s, k) });
    }
    if (!ready) return;
    const set = (el, prop, v) => {
      if (el && el[prop] !== v) el[prop] = v;
    };
    // your bars
    const hpBar = $('.cbt-bar.hp');
    const mpBar = $('.cbt-bar.mp');
    hpBar.querySelector('i').style.width = `${(me.hp / me.maxHp) * 100}%`;
    hpBar.style.setProperty('--cap', `${(me.cap / me.maxHp) * 100}%`);
    set(hpBar.querySelector('span'), 'textContent', `氣血 ${Math.ceil(me.hp)}/${me.cap}${me.shield > 0 ? `　護體 ${Math.ceil(me.shield)}` : ''}${me.ward ? '　金剛' : ''}`);
    mpBar.querySelector('i').style.width = `${me.maxMp ? (me.mp / me.maxMp) * 100 : 0}%`;
    set(mpBar.querySelector('span'), 'textContent', me.maxMp ? `靈力 ${Math.floor(me.mp)}/${me.maxMp}` : '靈力 —');
    hpBar.classList.toggle('shield', me.shield > 0);
    set($('.cbt-name'), 'textContent', s.player.name);
    set($('.cbt-realm'), 'textContent', realmLabel(s.player));
    // whom you are fighting
    const list = CB.beastsInWorld(s, 900).filter((b) => b.side !== 'ally' && b.aggro && b.armed && !['dead', 'gone', 'vanish'].includes(b.state));
    const foe = list.find((b) => b.uid === me.target) || list[0] || null;
    const pressed = list.some((b) => b.gap > 0);
    // (1.3) a watch of the blood moon's night
    const watch = CB.nightFight(s);
    // ((2.3) ink on you, 洇墨's: your 靈力 does not come back till it dries)
    const stained = me.stain > 0;
    // ((3.0) thunder in what bit you: you cannot step aside till it passes)
    const numb = me.numb > 0;
    set($('.cbt-state'), 'textContent', C.trial ? '試煉' : watch ? `血月・${watch.name}・墨 ${watch.ink}/${watch.inkMax}` : numb ? '麻・閃不開' : me.poison ? '中毒' : stained ? '墨漬・靈力不回' : CB.jieLine(s) || (pressed ? '境界壓制' : on ? '戰鬥中' : ''));
    const bad = pressed || !!me.poison || stained || numb || !!watch;
    $('.cbt-state').classList.toggle('bad', bad);
    $('.cbt-state').classList.toggle('plain', !bad && !C.trial && !C.jie);
    hpBar.classList.toggle('poison', !!me.poison);
    const boss = on ? CB.bossOf(s) : null;
    const bossEl = $('.cbt-boss');
    bossEl.classList.toggle('on', !!boss);
    if (boss) {
      set(bossEl.querySelector('b'), 'textContent', boss.el ? `${boss.name}〔${boss.el}〕` : boss.name);
      set(bossEl.querySelector('span'), 'textContent', `${boss.rank}${boss.gap > 0 ? '・高你一個大境界' : ''}${boss.enraged ? '・狂暴' : ''}`);
      const bar = bossEl.querySelector('.cbt-bar.boss');
      bar.querySelector('i').style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
      const key = `${boss.uid}:${boss.marks.join(',')}`;
      if (bar.dataset.key !== key) {
        bar.dataset.key = key;
        for (const el of bar.querySelectorAll('em')) el.remove();
        for (const m of boss.marks) bar.appendChild(h('em', { style: { left: `${m * 100}%` } }));
      }
      // the marks it has already passed
      bar.querySelectorAll('em').forEach((el, k) => el.classList.toggle('past', k < boss.phase));
      bossEl.classList.toggle('enraged', boss.enraged);
    }
    const foeEl = $('.cbt-foe');
    foeEl.classList.toggle('on', !!foe && on && !boss);
    if (foe) {
      const rank = CB.rankOf(foe);
      const name = foe.K.el ? `${foe.name}〔${foe.K.el}〕` : foe.name;
      set(foeEl.querySelector('.cbt-foe-name'), 'textContent', rank ? `${name}・${rank}${foe.gap > 0 ? '（高你一個大境界）' : ''}` : name);
      foeEl.querySelector('.cbt-bar.foe i').style.width = `${Math.max(0, (foe.hp / foe.maxHp) * 100)}%`;
      foeEl.classList.toggle('enraged', !!foe.enraged);
    }
    // the buttons: names, costs, cooldowns
    const bar = CB.hotbarOf(s);
    const kit = bar.filter(Boolean);
    const otherSet = CB.nextSetOf(s);
    const S = CB.strikeOf(s);
    const chain = CB.chainOf(s);
    const chainEl = $('.cbt-chain');
    if (chainEl) {
      set(chainEl, 'textContent', chain ? `${chain.n > 1 ? `${'一二三四五六'[chain.n - 1]}連・` : ''}${chain.el}生${chain.next}` : '');
      // (only in a fight: out of one, the menu is up where it shows)
      chainEl.classList.toggle('on', !!chain && on);
    }
    for (const el of shell.querySelectorAll('.cbt-btn')) {
      const slot = SLOT_OF[[...el.classList].find((c) => c in SLOT_OF)];
      // a place for a move: whichever of the set in hand is in it now (not while you hold it down); an empty place, no button
      if (slot !== undefined && !el.classList.contains('down') && el.dataset.id !== (bar[slot]?.id || '')) el.dataset.id = bar[slot]?.id || '';
      const id = el.dataset.id;
      if (slot !== undefined) {
        el.hidden = !id;
        if (!id) continue;
      }
      let name;
      let cost = '';
      let left = 0;
      let total = 1;
      let off = false;
      if (id === 'strike') {
        name = S.name;
        left = me.cds.strike || 0;
        total = S.every;
      } else if (id === 'dash') {
        name = me.numb > 0 ? '麻' : '閃避';
        left = Math.max(me.numb || 0, me.cds.dash || 0);
        total = Math.max(left, CB.dashCd(s));
        el.classList.toggle('numb', me.numb > 0);
      } else if (id === 'setsw') {
        // another set to change to (one with a move you can use in it; none, or the 試煉: no button)
        el.hidden = otherSet === null;
        if (otherSet === null) continue;
        name = SET_WORD[SK.hotbarState(s).cur];
        cost = '換組';
      } else if (id === 'tal') {
        // the 符 at hand (none: no button)
        const tid = CB.talismanOf(s);
        el.hidden = !tid;
        if (!tid) continue;
        name = ITEMS[tid].name;
        cost = `×${s.player.items[tid]}`;
        left = me.cds.talisman || 0;
        total = CB.TALISMAN_CD;
      } else if (id === 'shen') {
        // (2.1) the 神通 in its 格 (none yet: no button); 法相 standing behind you: how long it has left
        const sid = shenOf(s);
        el.hidden = !sid;
        if (!sid) continue;
        const K = SHENTONG[sid];
        const fa = CB.faxiangLeft(s);
        name = K.name;
        cost = fa > 0 ? `${Math.ceil(fa)}息` : String(K.mp);
        left = fa > 0 ? 0 : me.cds.shen || 0;
        total = K.cd;
        off = fa <= 0 && me.mp < K.mp;
        el.classList.toggle('lit', fa > 0);
      } else if (id === 'pill') {
        // the best you have on you (none: no button)
        const pid = CB.pillOf(s);
        el.hidden = !pid;
        if (!pid) continue;
        name = ITEMS[pid].name;
        cost = `×${s.player.items[pid]}`;
        left = me.cds.pill || 0;
        total = PILL_CD;
        off = me.hp >= me.cap && !(pid === 'detox_pill' && me.poison);
      } else {
        const k = kit.find((x) => x.id === id);
        if (!k) continue;
        name = k.name;
        cost = k.locked ? (k.locked.startsWith('需引氣') ? '需引氣' : '未習得') : k.mp ? String(k.mp) : '';
        left = me.cds[id] || 0;
        total = k.cd;
        off = !!k.locked || me.mp < k.mp;
        el.classList.toggle('good', !!k.good);
        if (el.dataset.el !== (k.el || '')) el.dataset.el = k.el || '';
        // the move that follows from the last (相生): lit, while there is time
        el.classList.toggle('sheng', !!chain && !k.locked && chain.next === k.el);
        // against whom you are fighting: a move its element overcomes, or one it overcomes
        const fel = boss ? boss.el : foe?.K?.el;
        el.classList.toggle('ke-over', !!fel && KE[k.el] === fel);
        el.classList.toggle('ke-under', !!fel && KE[fel] === k.el);
      }
      set(el.querySelector('b'), 'textContent', name);
      set(el.querySelector('small'), 'textContent', cost);
      // (0.24) the move's icon behind its name
      const ico = id === 'strike' ? `strike:${S.fx}` : id;
      const icoEl = id === 'strike' || id === 'dash' || id === 'setsw' || id === 'tal' || id === 'pill' || id === 'shen' ? '' : kit.find((x) => x.id === id)?.el || '';
      if (el.dataset.ico !== `${ico}|${icoEl}`) {
        el.dataset.ico = `${ico}|${icoEl}`;
        const url = hasIcon(ico) ? iconUrl(ico, icoEl) : null;
        if (url) el.style.setProperty('--ico', `url("${url}")`);
        else el.style.removeProperty('--ico');
      }
      el.classList.toggle('off-mp', off);
      el.style.setProperty('--cd', String(left > 0 ? Math.min(1, left / total) : 0));
      set(el.querySelector('.cbt-cd'), 'textContent', left > 0.05 && total > 1 ? left.toFixed(1) : '');
    }
  }

  /** (0.26) 修為 as a number you can read at a glance: past ten thousand, in 萬. */
  function xwWord(v) {
    v = Math.floor(v);
    if (v < 100000) return String(v);
    const w = v / 10000;
    return `${w >= 100 ? Math.floor(w) : w.toFixed(1).replace(/\.0$/, '')}萬`;
  }

  /** A fight starts or ends: a word across the screen. */
  function combatSignal(sig) {
    if (sig.combat === 'start') {
      hideCaption();
      combatBanner(sig.jie ? '渡劫' : '遭遇', sig.rank ? `${sig.name}・${sig.rank}` : sig.name);
    } else if (sig.combat === 'won') combatBanner('戰鬥結束', '勝');
    else if (sig.combat === 'spar') combatBanner('切磋', '負');
    else if (sig.combat === 'phase' && sig.enraged) combatBanner(sig.name, '狂暴');
    else if (sig.combat === 'escaped') combatBanner('', '已脫離戰鬥');
    // (3.2) whoever comes down out of the thunder (world/yanfight.js)
    else if (sig.combat === 'comes') combatBanner(sig.how === 'fight' ? '第三重雷' : '在你旁邊坐了下來', sig.name);
  }

  function combatBanner(sub, name) {
    const el = $('.banner');
    if (!el) return;
    clear(el);
    put(el, sub ? h('span.banner-sub', sub) : null, h('span.banner-name', name));
    el.classList.add('cbt');
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  // ── HUD ──
  /** The two thin bars under your name: blood (and what a wound holds back of it), 靈力. */
  function vitalsHud() {
    const s = ui.s;
    const el = $('.hud-vitals');
    if (!el) return;
    const me = CB.hero(s);
    const hp = el.querySelector('.vbar.hp');
    const mp = el.querySelector('.vbar.mp');
    hp.querySelector('i').style.width = `${Math.max(0, (me.hp / me.maxHp) * 100)}%`;
    hp.style.setProperty('--cap', `${(me.cap / me.maxHp) * 100}%`);
    const ht = `氣血 ${Math.ceil(me.hp)}/${me.cap}`;
    if (hp.querySelector('span').textContent !== ht) hp.querySelector('span').textContent = ht;
    mp.querySelector('i').style.width = `${me.maxMp ? Math.max(0, (me.mp / me.maxMp) * 100) : 0}%`;
    const mt = me.maxMp ? `靈力 ${Math.floor(me.mp)}/${me.maxMp}` : '靈力 —';
    if (mp.querySelector('span').textContent !== mt) mp.querySelector('span').textContent = mt;
    hp.classList.toggle('low', me.hp < me.cap * 0.3);
  }

  function renderHud(force = false) {
    const s = ui.s;
    if (!s || !ui.shell) return;
    const p = s.player;
    const req = stageReq(s);
    const neck = atBottleneck(s);
    const topKey = `${p.name}|${realmLabel(p)}|${p.ls}|${s.day}|${E.shichen(s.tod)}|${Math.floor(p.xw)}|${req}|${neck}`;
    if (force || ui.hudKeys.top !== topKey) {
      ui.hudKeys.top = topKey;
      const el = $('.hud-top');
      clear(el);
      put(el, 
        h('div.hud-line',
          h('b.hud-name', p.name),
          h('span.hud-realm', realmLabel(p)),
          h('span.hud-ls', { title: '靈石' }, h('i.gem'), String(p.ls)),
        ),
        h('div.hud-line.sub', h('span.hud-date', h('span.era', '天元'), fmtDate(s.day).replace(/^天元/, '')), h('span.hud-time', h('span.shi', `${E.shichen(s.tod)}・`), partOfDay(s.tod ?? 8))),
        h('div.hud-xw', bar(p.xw, req, neck ? 'full' : ''), h('span', neck ? '修為圓滿・可突破' : atCeiling(s) ? '修為圓滿・化神之後無路' : `修為 ${xwWord(p.xw)} / ${xwWord(req)}`)),
        // your blood and 靈力, always (they are what a fight takes, and rest gives back)
        h('div.hud-vitals', h('div.vbar.hp', h('i'), h('span')), h('div.vbar.mp', h('i'), h('span'))),
      );
    }
    vitalsHud();
    artsHud();
    flyHud();
    const loc = s.player.loc;
    const pct = exploredPct(s, loc);
    const placeKey = `${loc}|${pct}`;
    if (force || ui.hudKeys.place !== placeKey) {
      ui.hudKeys.place = placeKey;
      const el = $('.place-tag');
      clear(el);
      put(el, h('span.place-seal', NODES[loc]?.name || ''), !['river', 'sea'].includes(NODES[loc]?.kind) ? h('span.place-pct', `探索 ${pct}%`) : null);
    }
    // the season, the weather, and any sign in the sky
    const wx = weatherNow(s);
    // ((3.0) no moon is to be seen from under the eye)
    const signs = still(loc) ? [] : skySigns(s);
    const cloud = cloudWaits(s) ? (cloudAway(s) ? '劫雲在岸上' : cloudDays(s) ? `劫雲・${cnCount(cloudDays(s))}天` : '劫雲・今天') : '';
    const flagKey = `${cloud}|${!!s.secl}|${p.injury}|${Object.keys(p.buffs).join(',')}|${SEASON_NAME[seasonOf(s.day)]}|${wx.id}|${signs.join(',')}`;
    if (force || ui.hudKeys.flags !== flagKey) {
      ui.hudKeys.flags = flagKey;
      const el = $('.hud-flags');
      clear(el);
      // (on a short page the row is cut off at its end: what cannot wait comes first)
      put(el, 
        cloud ? h('span.pill.bad', { title: '跟著你走，最多七天' }, cloud) : null,
        p.injury ? h('span.pill.bad', INJURY[p.injury].name) : null,
        h('span.pill.season', SEASON_NAME[seasonOf(s.day)]),
        wx.id !== 'clear' ? h('span.pill.weather', { title: '天氣' }, wx.name) : null,
        signs.map((k) => h('span.pill.sign.' + k, { title: SIGNS[k].desc }, SIGNS[k].name)),
        Object.keys(p.buffs).filter((b) => BUFFS[b]).map((b) => h('span.pill.good', BUFFS[b].name)),
      );
    }
    // the act button and the ring under its target
    // with a beast close by, the fight's own buttons and marks take over from the act button
    const t = !s.pending && !s.secl && !ui.sheet && !ui.cbtReady ? E.nearestTarget(s) : null;
    ui.view?.setHighlight(t);
    const actKey = t ? `${t.kind}:${t.id}:${t.verb}:${t.name}` : '';
    if (force || ui.hudKeys.act !== actKey) {
      ui.hudKeys.act = actKey;
      const el = $('.act-btn');
      clear(el);
      el.classList.toggle('on', !!t);
      if (t) put(el, h('b', t.verb), h('span', t.name));
    }
    $('.actbar').hidden = !!s.secl;
    goalHud();
    coachHud(t);
    // the stick's ring rests under the left thumb while you are free to walk
    $('.joy').classList.toggle('idle', !s.pending && !s.secl && !s.dead && !ui.sheet);
    ui.shell.classList.toggle('secl', !!s.secl);
    // the first steps: how to walk, until you have walked a little
    $('.walk-hint').classList.toggle('on', (s.world?.walked || 0) < 400 && !s.secl && !s.pending && !ui.sheet && !ui.caption);
    // region banner
    const b = E.bannerOf(s);
    if (b && b.t !== ui.bannerT) {
      ui.bannerT = b.t;
      showBanner(b);
    }
    drawMinimap(force);
  }

  /** 目標: what you could do next (a hint), refreshed now and then. */
  function goalHud() {
    const now = performance.now();
    if (now - (ui.goalAt || 0) < 900) return;
    ui.goalAt = now;
    const s = ui.s;
    const g = s.pending || s.dead ? null : GUIDE.nextGoal(s);
    ui.goal = g;
    const el = $('.hud-goal');
    el.hidden = !g;
    $('.hud-jie').hidden = !g || g.key !== 'jie' || cloudAway(s);
    if (g) {
      const span = el.querySelector('span');
      if (span.textContent !== g.text) span.textContent = g.text;
    }
  }

  /** (3.2) 「渡劫」: what this place is like under it, first. */
  function callCloud() {
    if (ui.sheet || CB.inCombat(ui.s)) return;
    const why = A.cloudHeld(ui.s);
    if (why) return toast(why);
    act((s) => A.askCloud(s));
  }

  function showGoal() {
    const g = ui.goal;
    if (!g) return;
    showCaption({ title: g.text, text: g.why });
  }

  /** The first-time pointers: one at a time, each once on this device. */
  function tipsSeen() {
    if (!ui.tips) {
      try {
        ui.tips = JSON.parse(localStorage.getItem('yijie-tips') || '{}') || {};
      } catch {
        ui.tips = {};
      }
    }
    return ui.tips;
  }

  function coachHud(target) {
    const s = ui.s;
    const el = $('.coach');
    if (!el) return;
    const view = { act: !!target, cbtReady: !!ui.cbtReady, sets: $('.cbt-btn.setsw')?.hidden === false, arts: !$('.art-btn').hidden, fly: !$('.fly-btn').hidden, sheet: ui.sheet };
    const now = performance.now();
    if (ui.coach) {
      // it goes when its time is up, or what it points at is gone
      const c = GUIDE.COACH.find((x) => x.id === ui.coach.id);
      if (now > ui.coach.until || s.pending || ui.sheet || (c && !c.when(s, view))) hideCoach();
      return;
    }
    const c = GUIDE.coachFor(s, view, tipsSeen());
    if (!c) return;
    ui.coach = { id: c.id, until: now + 7000 };
    ui.tips[c.id] = true;
    try {
      localStorage.setItem('yijie-tips', JSON.stringify(ui.tips));
    } catch {
      /* private mode */
    }
    el.textContent = c.text;
    el.dataset.at = c.at;
    el.classList.add('on');
    // (on a short screen, the word at the top makes room for it: see .game.coached)
    ui.shell.classList.add('coached');
  }

  function hideCoach() {
    ui.coach = null;
    $('.coach')?.classList.remove('on');
    ui.shell?.classList.remove('coached');
  }

  function showBanner(b) {
    const el = $('.banner');
    clear(el);
    el.classList.remove('cbt');
    put(el, b.first ? h('span.banner-sub', '初到') : null, h('span.banner-name', b.name));
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  function toast(text, kind = 'sys') {
    const box = $('.toasts');
    if (!box || !text) return;
    SND.toast(kind);
    const el = h('div.toast.' + kind, text);
    box.appendChild(el);
    // (three at a time: a short screen has no room for more)
    while (box.childElementCount > 3) box.firstChild.remove();
    setTimeout(() => el.classList.add('out'), kind === 'ambient' ? 2600 : 3800);
    setTimeout(() => el.remove(), kind === 'ambient' ? 3200 : 4400);
  }

  function showCaption(c) {
    const s = ui.s;
    // (the 術 list sits in the same place: one at a time)
    if (ui.artsOpen) {
      ui.artsOpen = false;
      renderArts();
    }
    ui.caption = { ...c, at: [s.world.x, s.world.y] };
    const el = $('.caption');
    clear(el);
    put(el, 
      h('div.caption-head', h('b', c.title), h('button.caption-x', { onclick: hideCaption, 'aria-label': '關閉' }, '×')),
      h('div.caption-text', paragraphs(c.text)),
      c.rest
        ? h('div.btn-row',
            h('button.btn.small', { onclick: () => { hideCaption(); act((x) => E.rest(x, 2)); } }, '歇一會兒'),
            h('button.btn.small', { onclick: () => { hideCaption(); act((x) => E.rest(x, 'dusk')); } }, '歇到黃昏'),
            h('button.btn.small', { onclick: () => { hideCaption(); act((x) => E.rest(x, 'dawn')); } }, '歇到天明'))
        : null,
      c.actions ? h('div.btn-row', c.actions) : null,
    );
    el.classList.add('on');
  }

  function hideCaption() {
    ui.caption = null;
    $('.caption')?.classList.remove('on');
  }

  function showPlaceInfo() {
    const s = ui.s;
    const id = s.player.loc;
    const n = NODES[id];
    if (!n) return;
    const here = Object.values(s.npcs).filter((x) => x.alive && x.met && x.loc === id).map((x) => x.name);
    const blocker = canSecludeAt(s, id);
    showCaption({
      title: n.name,
      text: [
        descOf(s, id),
        `探索 ${exploredPct(s, id)}%・靈氣 ${nodeQi(s, id).toFixed(1)}${blocker ? '' : '・可在此閉關'}`,
        here.length ? `認識的人：${here.join('、')}` : '',
      ].filter(Boolean).join('\n\n'),
    });
  }

  // ── the minimap ──
  function worldThumb() {
    const season = seasonOf(ui.s.day);
    const key = `${mapId()}|${season}`;
    if (!ui.thumb || ui.thumbKey !== key) {
      ui.thumb = paintWorldThumb(season, 0.1);
      ui.thumbSeason = season;
      ui.thumbKey = key;
    }
    return ui.thumb;
  }

  function drawMinimap(force) {
    const s = ui.s;
    const cv = $('.minimap');
    if (!cv) return;
    const w = s.world;
    // (1.3) with the system's 朱筆預警, the rings of the red brush show on the map, near or far
    const watch = CB.nightFight(s);
    // ((3.1) and those of the thunder that comes for 胡三娘)
    const rings = [...(watch?.warn ? CB.strokesOf(s) : []), ...CB.boltsOut(s)];
    const key = `${Math.round(w.x / 50)}|${Math.round(w.y / 50)}|${ui.thumbKey}|${rings.map((k) => `${k.id}@${Math.round(k.x / 40)},${Math.round(k.y / 40)}`).join('|')}`;
    if (!force && (ui.hudKeys.mini === key || performance.now() - (ui.miniAt || 0) < (rings.length ? 250 : 600))) return;
    ui.hudKeys.mini = key;
    ui.miniAt = performance.now();
    const g = cv.getContext('2d');
    const SPAN = 1500; // world units across
    const k = cv.width / SPAN;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#efe9dc';
    g.fillRect(0, 0, cv.width, cv.height);
    const thumb = worldThumb();
    const ts = thumb.width / WORLD_W;
    const x0 = w.x - SPAN / 2;
    const y0 = w.y - SPAN / 2;
    g.drawImage(thumb, x0 * ts, y0 * ts, SPAN * ts, SPAN * ts, 0, 0, cv.width, cv.height);
    // clouds
    const f = fogOf(s);
    g.fillStyle = 'rgba(241,238,230,0.96)';
    const c0 = Math.max(0, Math.floor(x0 / CELL));
    const r0 = Math.max(0, Math.floor(y0 / CELL));
    for (let j = r0; j < Math.min(ROWS, r0 + SPAN / CELL + 2); j++) {
      for (let i = c0; i < Math.min(COLS, c0 + SPAN / CELL + 2); i++) {
        if (f.bits[j * COLS + i]) continue;
        g.fillRect((i * CELL - x0) * k - 0.5, (j * CELL - y0) * k - 0.5, CELL * k + 1, CELL * k + 1);
      }
    }
    // known places nearby
    for (const p of POIS) {
      if (!p.verb || !E.poiVisible(s, p) || !isRevealed(s, p.x, p.y)) continue;
      const px = (p.x - x0) * k;
      const py = (p.y - y0) * k;
      if (px < 0 || py < 0 || px > cv.width || py > cv.height) continue;
      g.fillStyle = 'rgba(35,32,27,0.7)';
      g.fillRect(px - 2, py - 2, 4, 4);
    }
    // something going on out there
    for (const sc of E.scenesInWorld(s)) {
      if (sc.state !== 'idle') continue;
      const px = (sc.x - x0) * k;
      const py = (sc.y - y0) * k;
      if (px < 4 || py < 4 || px > cv.width - 4 || py > cv.height - 4) continue;
      g.fillStyle = sc.def.bubble === '！' ? 'rgba(168,50,42,0.85)' : 'rgba(176,132,60,0.9)';
      g.beginPath();
      g.arc(px, py, 4.5, 0, Math.PI * 2);
      g.fill();
    }
    for (const r of rings) {
      const px = Math.max(5, Math.min(cv.width - 5, (r.x - x0) * k));
      const py = Math.max(5, Math.min(cv.height - 5, (r.y - y0) * k));
      const c = r.crawl ? '128,96,220' : '196,36,30';
      g.strokeStyle = `rgba(${c},0.95)`;
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(px, py, 7, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = `rgba(${c},0.35)`;
      g.fill();
    }
    // you
    g.fillStyle = '#a8322a';
    g.beginPath();
    g.arc(cv.width / 2, cv.height / 2, 6, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#f7efe1';
    g.lineWidth = 2;
    g.stroke();
  }

  // ── seclusion overlay ──
  function updateSecl() {
    const s = ui.s;
    const el = $('.secl-bar');
    if (!el) return;
    if (!s.secl) {
      el.classList.remove('on');
      delete el.dataset.key;
      return;
    }
    const x = s.secl;
    el.classList.add('on');
    // built once for each seclusion, then only its numbers move (rebuilt every second,
    // a press on 提前出關 could land on a button just thrown away)
    const key = `${x.node}|${x.start}|${x.days}`;
    if (el.dataset.key !== key) {
      el.dataset.key = key;
      clear(el);
      put(el,
        h('div.secl-head', h('b', `於${NODES[x.node].name}閉關`), h('button.btn.small', { onclick: () => act((y) => A.endSeclusionEarly(y, Date.now())) }, '提前出關')),
        bar(x.done, x.days, 'calm'),
        h('p.small.muted', seclText()),
      );
      // (what else is shown at the bottom makes way for it)
      ui.shell?.style.setProperty('--secl-h', `${el.offsetHeight}px`);
    } else {
      const fill = el.querySelector('.bar i');
      if (fill) fill.style.width = `${Math.max(0, Math.min(100, (x.done / x.days) * 100))}%`;
      const words = el.querySelector('p.small');
      if (words) words.textContent = seclText();
    }
    renderHud();
  }

  function seclText() {
    const x = ui.s.secl;
    const remain = (x.days - x.done) * x.msPerDay - ((Date.now() - x.start) % x.msPerDay);
    return `已閉關 ${fmtDuration(x.done)} / ${fmtDuration(x.days)}・修為 +${Math.round(x.xw)}・還需${realTime(Math.max(0, remain))}。關掉遊戲也會繼續。`;
  }

  // ── dock ──
  function renderDock() {
    const s = ui.s;
    const el = $('.dock');
    if (!el) return;
    clear(el);
    const unread = s.rumors.filter((r) => !r.read).length;
    const badges = {
      cult: atBottleneck(s) || s.secl ? 'dot' : '',
      log: unread ? String(Math.min(99, unread)) : '',
      sys: A.deduceReady(s) ? 'dot' : '',
    };
    for (const [id, label] of DOCK) {
      if (id === 'map') continue;
      const b = badges[id];
      el.appendChild(
        h('button.dock-btn' + (ui.sheet === id ? '.on' : ''), { onclick: () => openSheet(ui.sheet === id ? null : id) },
          label, b === 'dot' ? h('span.badge.dot', { 'aria-label': '有新動靜' }) : b ? h('span.badge', b) : null),
      );
    }
    updateSecl();
  }

  function openSheet(id) {
    if (!ui.s || ui.s.pending) return;
    // (the fire in the furnace is not left halfway; a 符 half drawn is simply let go)
    if (ui.brew && id !== 'alchemy') return;
    if (id !== 'draw') ui.draw = null;
    if (id && CB.inCombat(ui.s)) {
      toast('戰鬥中，無暇他顧。', 'bad');
      return;
    }
    if (id !== ui.sheet) (id ? SND.ui.open : SND.ui.close)();
    // (修為 full: 修煉 opens where the way through is)
    if (id === 'cult' && id !== ui.sheet && atBottleneck(ui.s)) ui.cultTab = 'realm';
    ui.sheet = id;
    ui.joy = null;
    ui.keys.clear();
    hideCaption();
    renderDock();
    renderLayer();
  }

  function closeSheet() {
    openSheet(null);
  }

  // ── sheets: panels, events, map, death ──
  function renderLayer() {
    const s = ui.s;
    const el = $('.layer');
    if (!el) return;
    const key = layerKeyOf(s);
    if (key !== ui.layerKey && s.pending?.result && !s.pending.notice) SND.result(s.pending.result);
    // drawn again on the same page (a tap that changed something on it): it stays where you had
    // scrolled to; a page (or a tab, or a step of the story) of its own starts from the top
    const page = `${key}|${ui.logTab}|${ui.cultTab || ''}`;
    const keep = page === ui.layerPage ? scrollsOf(el) : null;
    // (the same page drawn again: it does not slide in again — only a page newly opened does)
    const again = key === ui.layerKey;
    ui.layerPage = page;
    ui.layerKey = key;
    const strip = again ? el.querySelector('.subtabs')?.scrollLeft : 0;
    clear(el);
    el.classList.remove('dim');
    const page_ = !s.pending && !s.dead && !endingOn(s) && ui.sheet;
    if (!s.pending && !page_) talk.end();
    if (s.pending) el.appendChild(withWho(eventSheet(), key));
    else if (s.dead) el.appendChild(deathScreen());
    else if (s.flags.chapter3_ending) el.appendChild(ending3Screen());
    else if (s.flags.chapter2_ending) el.appendChild(ending2Screen());
    else if (s.flags.chapter1_ending) el.appendChild(endingScreen());
    else if (ui.sheet) {
      const sheet = ui.sheet === 'map' ? mapSheet() : panelSheet(ui.sheet);
      const beside = attendant(ui.sheet);
      if (beside) el.appendChild(beside);
      el.appendChild(sheet);
      el.classList.add('dim');
    }
    if (again) for (const c of el.children) c.classList.add('still');
    el.classList.toggle('open', el.childElementCount > 0);
    el.classList.toggle('mapview', !s.pending && !s.dead && ui.sheet === 'map');
    if (keep) keepScrolls(el, keep);
    keepStrip(el, strip);
    if (s.pending || s.dead) {
      // rumors on screen count as read
    } else if (ui.sheet === 'log' && ui.logTab === 'rumors') {
      const unread = s.rumors.filter((r) => !r.read);
      if (unread.length) {
        for (const r of unread) r.read = true;
        persist();
        requestAnimationFrame(renderDock);
      }
    }
  }

  function panelSheet(id) {
    const title = { bag: '行囊', shop: '行囊', cult: '修煉', log: '見聞', sys: '問道系統', rest: '歇息', home: '洞府', alchemy: '煉丹', draw: '畫符', board: Q.BOARDS[ui.board]?.name || '告示' }[id];
    const body = { bag: panelBag, shop: panelBag, cult: panelCult, log: panelLog, sys: panelSys, rest: panelRest, home: panelHome, alchemy: panelAlchemy, draw: panelDraw, board: panelBoard }[id]();
    // the menu's own pages (and a shop, in the 行囊): tabs across the head, to go from one to the next
    const tab = id === 'shop' ? 'bag' : id;
    const head = DOCK.some(([d]) => d === tab)
      ? h('div.sheet-head.tabbed',
          h('div.sheet-tabs', { role: 'tablist' }, DOCK.map(([d, label]) =>
            h('button.sheet-tab' + (d === tab ? '.on' : ''), { role: 'tab', 'aria-selected': String(d === tab), onclick: () => { if (d !== tab) openSheet(d); } }, label))),
          h('button.btn.small.ghost', { onclick: closeSheet }, '關閉'))
      : h('div.sheet-head', h('h2.sheet-title', title), h('button.btn.small.ghost', { onclick: closeSheet, disabled: !!ui.brew }, '關閉'));
    return h('div.sheet.panel-sheet', { role: 'dialog', 'aria-label': title }, head, h('div.sheet-body', body));
  }

  // ── 懸賞榜, 任務堂: work put up, work taken ──
  function panelBoard() {
    const s = ui.s;
    const id = ui.board;
    const B = Q.BOARDS[id];
    const lock = Q.boardLock(s, id);
    const taken = Q.takenOf(s).filter((q) => q.board === id).map((q) => Q.progress(s, q)).filter(Boolean);
    const full = Q.takenOf(s).length >= Q.MAX_TAKEN;
    const row = (w, acts) => h('li',
      h('div.item-head', h('b', w.title), h('span.price', Q.payOf(w))),
      h('p', w.text),
      h('p.need', Q.askOf(w) + (w.have !== undefined ? `（${w.have}/${w.need}）` : '')),
      acts ? h('div.item-acts', acts) : null,
    );
    // on 青雲峰, for its own: your place in the sect, and the 寶庫
    const rank = id === 'sect' ? SECT.rankOf(s) : -1;
    const next = rank >= 0 ? SECT.nextRank(s) : null;
    const gx = SECT.gxOf(s);
    const sectCards = rank < 0 ? [] : [
      h('section.card',
        h('h3', `${SECT.RANKS[rank].name}・貢獻 ${gx.now}`),
        h('p.muted.small', `累計貢獻 ${gx.total}。${SECT.RANKS[rank].pay ? `月例：每月 ${SECT.RANKS[rank].pay} 靈石${SECT.RANKS[rank].pills ? `、聚氣丹 ${SECT.RANKS[rank].pills} 顆` : ''}。` : '雜役弟子沒有月例。'}`),
        next ? h('p.need', next.why ? `晉升${next.name}：${next.why}` : `可以晉升${next.name}了。`) : h('p.small', '你已是真傳弟子。'),
        next ? h('div.item-acts', h('button.btn.small', { disabled: !!next.why || !!s.secl, onclick: () => act((x) => {
          const report = SECT.promote(x);
          if (report) notice(x, '晉升', `執事在名冊上把你的名字移到了新的一頁：「從今日起，你是${next.name}了。」`, { chips: report.chips, toasts: report.toasts });
        }) }, '晉升')) : null,
      ),
      h('section.card',
        h('h3', '寶庫（以貢獻兌換）'),
        h('ul.items', SECT.TREASURY.map((tr) => {
          const it = ITEMS[tr.item];
          const locked = rank < tr.rank;
          return h('li',
            h('div.item-head', h('b', it.name), h('span.price', `貢獻 ${tr.gx}`)),
            h('p', it.desc),
            locked ? h('p.need', `需${SECT.RANKS[tr.rank].name}`) : null,
            h('div.item-acts', h('button.btn.small', { disabled: locked || gx.now < tr.gx || !!s.secl, onclick: () => act((x) => SECT.exchange(x, tr.item)) }, '兌換')),
          );
        })),
      ),
    ];
    return h('div.bag',
      h('p.muted', lock || `${B.who}每 ${B.every} 天換一批。同時最多接 ${Q.MAX_TAKEN} 件差事。`),
      ...sectCards,
      taken.length ? h('section.card',
        h('h3', '接下的差事'),
        h('ul.items', taken.map((w) => row(w, [
          h('button.btn.small', { disabled: !w.done || !!s.secl, onclick: () => act((x) => {
            const report = Q.handIn(x, w.key);
            if (report) notice(x, '交差', `${B.who}點過了數，把報酬交到你手上。`, { chips: report.chips, toasts: report.toasts });
          }) }, w.done ? '交差' : '未完成'),
          h('button.btn.small.ghost', { onclick: () => act((x) => Q.drop(x, w.key)) }, '放棄'),
        ]))),
      ) : null,
      lock ? null : h('section.card',
        h('h3', '榜上'),
        h('ul.items', Q.postings(s, id).map((w) => {
          const done = Q.wasTaken(s, w.key);
          return row(w, [h('button.btn.small', { disabled: done || full || !!s.secl, onclick: () => act((x) => Q.take(x, id, w.key)) }, done ? '已揭下' : full ? '接滿了' : '揭榜')]);
        })),
      ),
    );
  }

  // ── 歇息 ──
  function panelRest() {
    const s = ui.s;
    const id = s.player.loc;
    const blocker = canSecludeAt(s, id);
    const opt = (label, sub, fn) => h('button.action', { onclick: () => { closeSheet(); act(fn); } }, h('b', label), h('span', sub));
    return h('div.rest',
      h('p.muted', `${NODES[id]?.name || ''}・${timeWord(s)}`),
      h('div.actions',
        opt('四處搜尋', '兩個時辰', (x) => E.search(x)),
        opt('歇一會兒', '一個時辰', (x) => E.rest(x, 2)),
        // under the rain (or the snow): wait it out
        weatherNow(s).wet || weatherNow(s).snow
          ? opt(weatherNow(s).snow ? '等雪停' : '等雨停', `約 ${Math.ceil(hoursToClear(s) / 2)} 個時辰`, (x) => E.rest(x, hoursToClear(x)))
          : null,
        opt('歇到黃昏', '酉時', (x) => E.rest(x, 'dusk')),
        opt('歇到入夜', '亥時', (x) => E.rest(x, 'night')),
        opt('歇到天明', '卯時', (x) => E.rest(x, 'dawn')),
        h('button.action', { onclick: () => openSheet('cult') }, h('b', '閉關'), h('span', blocker ? '此地不宜' : '修煉頁')),
        CR.atHome(s) ? h('button.action', { onclick: () => openSheet('home') }, h('b', '洞府'), h('span', '聚靈陣')) : null,
        CR.hasFurnace(s) ? h('button.action', { onclick: () => openSheet('alchemy') }, h('b', '煉丹'), h('span', CR.atHome(s) ? '洞府的丹爐' : '青銅丹爐')) : null,
        CR.hasBrush(s) ? h('button.action', { onclick: () => openSheet('draw') }, h('b', '畫符'), h('span', CR.atHome(s) ? '洞府的硯台' : '狼毫符筆')) : null,
      ),
      h('p.muted.small', '歇息時氣血與靈力會回來（每個時辰約兩成氣血、三成多靈力；靈氣濃的地方靈力回得更快）。有些人只在夜裡出現，有些東西只在月光下發亮。'),
    );
  }

  // ── 洞府, 煉丹, 畫符 (0.15) ──
  const NUM = ['', '一', '二', '三'];

  /** The cave: make it yours; then its 聚靈陣, and the furnace, the desk and the stone bed. */
  function panelHome() {
    const s = ui.s;
    if (!CR.hasHome(s)) {
      return h('div.rest',
        h('p', '石門後是一間不大的石室：一張石床，牆上幾道劍痕，牆角一尊積了灰的丹爐，案上一方乾了的硯台。前人坐化之後，就再沒有人進來過。'),
        h('div.actions',
          h('button.action', { onclick: () => act((x) => CR.claimHome(x)) }, h('b', '收拾洞府'), h('span', '從此這裡就是你的')),
          h('button.action', { onclick: () => openSheet('rest') }, h('b', '只歇一歇'), h('span', '歇息')),
        ),
      );
    }
    const lv = CR.arrayLevel(s);
    const next = CR.arrayNext(s);
    const have = (k) => s.player.items[k] || 0;
    return h('div.bag',
      h('section.card',
        h('h3', `聚靈陣・${lv ? `${NUM[lv]}重` : '未布'}`),
        h('p.muted.small', `洞府靈氣 ${nodeQi(s, 'hidden_cave').toFixed(1)}。靈氣越濃，閉關時修為長得越快，歇息時靈力也回得越快。`),
        next
          ? h('p.need', `${lv ? `加到${NUM[next.level]}重` : '布陣'}：${next.cost.ls} 靈石、${Object.entries(next.cost.items).map(([k, n]) => `${ITEMS[k].name} ${have(k)}/${n}`).join('、')}（靈氣再 +${(next.qi - (ARRAY[lv]?.qi || 0)).toFixed(1)}，費三個時辰）`)
          : h('p.small', '聚靈陣已經布到三重。再往上，是你如今的陣道參不透的了。'),
        next?.why && !next.why.startsWith('還缺') ? h('p.muted.small', next.why) : null,
        // (3.1) …and the array you drew yourself, looked at once more (world/dao.js)
        next || mayLook(s, 'home')
          ? h('div.item-acts',
            next ? h('button.btn.small', { disabled: !!next.why || !!s.secl, onclick: () => act((x) => CR.buildArray(x)) }, lv ? '加固陣法' : '布陣') : null,
            mayLook(s, 'home') ? h('button.btn.small', { disabled: !!s.secl, onclick: () => { closeSheet(); act((x) => startEvent(x, 'dao_home')); } }, '再看一次') : null)
          : null,
      ),
      h('div.actions.four',
        h('button.action', { onclick: () => openSheet('alchemy') }, h('b', '煉丹'), h('span', '牆角的丹爐')),
        h('button.action', { onclick: () => openSheet('draw') }, h('b', '畫符'), h('span', '案上的硯台')),
        h('button.action', { onclick: () => openSheet('cult') }, h('b', '閉關'), h('span', '石床')),
        h('button.action', { onclick: () => openSheet('rest') }, h('b', '歇息'), h('span', '搜尋、歇到天明')),
      ),
    );
  }

  /** 煉丹: the 丹方 you know; pick one, and hold the fire. */
  function panelAlchemy() {
    const s = ui.s;
    if (ui.brew) return fireGame();
    const have = (k) => s.player.items[k] || 0;
    return h('div.bag',
      h('p.muted', `${CR.atHome(s) ? '洞府牆角的丹爐' : '青銅丹爐'}。藥材下爐，爐火一時旺、一時弱：火候正好，就「收火」。一爐要收三次火，三次都準，便是上品。`),
      h('section.card',
        h('h3', '丹方'),
        h('ul.items', CR.recipesKnown(s).map((id) => {
          const R = RECIPES[id];
          const why = CR.brewWhy(s, id);
          return h('li',
            h('div.item-head', h('b', ITEMS[id].name), h('span.price', `靈力 ${R.mp}`)),
            h('p.need', Object.entries(R.in).map(([k, n]) => `${ITEMS[k].name} ${have(k)}/${n}`).join('、')),
            h('p', ITEMS[id].desc),
            R.min > 1 ? h('p.muted.small', '火候要中品以上才成丹，而且火候更難拿捏。') : null,
            why && !why.startsWith('還缺') ? h('p.muted.small', why) : null,
            h('div.item-acts', h('button.btn.small', { disabled: !!why, onclick: () => startFire(id) }, '開爐')),
          );
        })),
      ),
      s.flags.recipe_zhuji ? null : h('p.muted.small', '築基丹的丹方，聽說只在秘境深處和大宗門的寶庫裡才有。'),
    );
  }

  // the fire swings from 文火 to 武火 and back, quicker each time: 「收火」 while it is in the band
  const FIRE_PERIOD = [1.8, 1.5, 1.2];

  function fireRound(id, round) {
    const zone = CR.zoneOf(ui.s, id);
    return { t0: performance.now(), period: FIRE_PERIOD[round] * 1000, at: 0.1 + Math.random() * (0.8 - zone), zone, shown: null, seen: undefined };
  }

  function startFire(id) {
    if (CR.brewWhy(ui.s, id)) return;
    ui.brew = { id, hits: 0, marks: [], ...fireRound(id, 0) };
    SND.ui.flame();
    renderLayer();
    requestAnimationFrame(fireFrame);
  }

  /** Where the fire is at a moment (0: 文火, 1: 武火): up and down at an even pace. */
  function firePos(b, t) {
    const f = (Math.max(0, t - b.t0) / b.period) % 1;
    return 1 - Math.abs(2 * f - 1);
  }

  function fireFrame() {
    const b = ui.brew;
    if (!b || ui.sheet !== 'alchemy' || !ui.shell) return;
    const mark = $('.fire-mark');
    if (mark && !b.shown) {
      b.seen = firePos(b, performance.now());
      mark.style.left = `${(b.seen * 100).toFixed(2)}%`;
    }
    requestAnimationFrame(fireFrame);
  }

  /**
   * 收火: was it in the band? (t: the moment of the touch.) Where the fire
   * truly was then, or where you last saw it (a slow phone draws it a little
   * behind): either one in the band will do.
   */
  function holdFire(t) {
    const b = ui.brew;
    if (!b || b.shown) return;
    const inBand = (x) => x >= b.at && x <= b.at + b.zone;
    const now = firePos(b, t);
    const x = b.seen !== undefined && inBand(b.seen) ? b.seen : now;
    const hit = inBand(x);
    b.marks.push(hit);
    if (hit) b.hits += 1;
    b.shown = { x, hit };
    SND.ui.fireMark(hit);
    renderLayer();
    setTimeout(() => {
      if (ui.brew !== b) return;
      if (b.marks.length >= 3) {
        ui.brew = null;
        act((x) => CR.brew(x, b.id, b.hits));
        return;
      }
      Object.assign(b, fireRound(b.id, b.marks.length));
      renderLayer();
    }, 700);
  }

  function fireGame() {
    const b = ui.brew;
    const x = b.shown ? b.shown.x : firePos(b, performance.now());
    const round = b.marks.length + (b.shown ? 0 : 1);
    return h('div.fire',
      h('p.muted', `${ITEMS[b.id].name}・第${NUM[Math.min(3, round)]}次收火`),
      h('div.fire-bar',
        h('div.fire-zone', { style: { left: `${b.at * 100}%`, width: `${b.zone * 100}%` } }),
        h('div.fire-mark' + (b.shown ? (b.shown.hit ? '.hit' : '.miss') : ''), { style: { left: `${x * 100}%` } }),
      ),
      h('div.fire-words', h('span', '文火'), h('span', '武火')),
      h('div.fire-marks', [0, 1, 2].map((k) => h('span' + (k < b.marks.length ? (b.marks[k] ? '.hit' : '.miss') : ''), k < b.marks.length ? (b.marks[k] ? '準' : '偏') : '・'))),
      h('button.btn.fire-btn', {
        disabled: !!b.shown,
        // (the moment of the touch, not of the lifted finger)
        onpointerdown: (e) => { e.preventDefault(); holdFire(Math.abs(e.timeStamp - performance.now()) < 500 ? e.timeStamp : performance.now()); },
        onclick: (e) => { if (!e.detail) holdFire(performance.now()); },
      }, '收火'),
    );
  }

  /** 畫符: the 符 you know the look of; pick one, and trace it. */
  function panelDraw() {
    const s = ui.s;
    if (ui.draw) return drawGame();
    const have = (k) => s.player.items[k] || 0;
    const ids = CR.drawable(s);
    return h('div.bag',
      h('p.muted', `${CR.atHome(s) ? '洞府案上的硯台' : '狼毫符筆'}。照著淡紅的符紋描一遍：筆一落，硃砂就開始乾，要一氣呵成。描得越準，符越好——上品的一張紙，能畫出兩道符。`),
      ids.length
        ? h('section.card',
            h('h3', '認得的符'),
            h('ul.items', ids.map((id) => {
              const why = CR.drawWhy(s, id);
              return h('li',
                h('div.item-head', h('b', ITEMS[id].name), h('span.price', `靈力 ${GLYPHS[id].mp}`)),
                h('p.need', `符紙 ${have('fu_paper')}/1、硃砂 ${have('cinnabar')}/1`),
                h('p', ITEMS[id].desc),
                why && !why.startsWith('還缺') ? h('p.muted.small', why) : null,
                h('div.item-acts', h('button.btn.small', { disabled: !!why, onclick: () => startDraw(id) }, '鋪紙')),
              );
            })),
          )
        : h('p.pad', '你還沒見過哪一種符，不知道符紋長什麼樣。去落霞坊市的符籙攤買一張，照著學。'),
    );
  }

  function startDraw(id) {
    if (CR.drawWhy(ui.s, id)) return;
    ui.draw = { id, strokes: [], t0: 0, pen: null };
    renderLayer();
  }

  /** The paper and what is on it: the glyph to follow, faint, and your strokes over it. */
  function paintPad() {
    const d = ui.draw;
    const c = d?.canvas;
    if (!c || !c.isConnected) return;
    const css = c.clientWidth || 280;
    const px = Math.round(css * Math.min(2, window.devicePixelRatio || 1));
    if (c.width !== px) {
      c.width = px;
      c.height = px;
    }
    const g = c.getContext('2d');
    const W = c.width;
    g.clearRect(0, 0, W, W);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const path = (pts) => {
      g.beginPath();
      pts.forEach(([x, y], k) => (k ? g.lineTo(x * W, y * W) : g.moveTo(x * W, y * W)));
      if (pts.length === 1) g.lineTo(pts[0][0] * W + 0.5, pts[0][1] * W);
      g.stroke();
    };
    g.strokeStyle = 'rgba(165, 40, 27, 0.2)';
    g.lineWidth = W * 0.06;
    for (const st of GLYPHS[d.id].strokes) path(st);
    g.strokeStyle = '#a5281b';
    g.lineWidth = W * 0.028;
    for (const st of d.strokes) path(st);
  }

  /** One more piece of a stroke, onto what is already on the paper (cheaper than painting it all again). */
  function inkSegment(a, b) {
    const c = ui.draw?.canvas;
    if (!c?.isConnected) return;
    const g = c.getContext('2d');
    const W = c.width;
    g.lineCap = 'round';
    g.strokeStyle = '#a5281b';
    g.lineWidth = W * 0.028;
    g.beginPath();
    g.moveTo(a[0] * W, a[1] * W);
    g.lineTo(b[0] * W + (a === b ? 0.5 : 0), b[1] * W);
    g.stroke();
  }

  /** The 硃砂 drying: the bar runs down; when it is gone, the 符 is what it is. */
  function inkFrame() {
    const d = ui.draw;
    if (!d || !d.t0 || ui.sheet !== 'draw' || !ui.shell) return;
    const left = 1 - (performance.now() - d.t0) / (CR.drawTime(d.id) * 1000);
    const bar = $('.ink-left i');
    if (bar) bar.style.width = `${Math.max(0, left) * 100}%`;
    if (left <= 0) return finishDraw();
    requestAnimationFrame(inkFrame);
  }

  function finishDraw() {
    const d = ui.draw;
    if (!d || !d.strokes.length) return;
    const score = CR.traceScore(d.id, d.strokes);
    ui.draw = null;
    act((x) => CR.drawFu(x, d.id, score));
  }

  function drawGame() {
    const d = ui.draw;
    d.pen = null;
    const canvas = h('canvas.fu-canvas', { 'aria-label': '符紙' });
    d.canvas = canvas;
    // where on the paper a finger is (0–1 each way; the page may be turned)
    const at = (e) => {
      const r = rectOf(canvas);
      const p = pt(e);
      return [Math.max(0, Math.min(1, (p.x - r.left) / r.width)), Math.max(0, Math.min(1, (p.y - r.top) / r.height))];
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (ui.draw !== d || d.pen !== null) return;
      e.preventDefault();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* (a pointer the browser does not know: the strokes still come) */
      }
      d.pen = e.pointerId;
      if (!d.t0) {
        d.t0 = performance.now();
        requestAnimationFrame(inkFrame);
      }
      const p = at(e);
      d.strokes.push([p]);
      inkSegment(p, p);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (ui.draw !== d || d.pen !== e.pointerId) return;
      const st = d.strokes[d.strokes.length - 1];
      const p = at(e);
      const q = st[st.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.008) return;
      st.push(p);
      SND.ui.brush();
      inkSegment(q, p);
    });
    const lift = (e) => {
      if (d.pen === e.pointerId) d.pen = null;
    };
    canvas.addEventListener('pointerup', lift);
    canvas.addEventListener('pointercancel', lift);
    requestAnimationFrame(paintPad);
    const secs = CR.drawTime(d.id);
    return h('div.drawpad',
      canvas,
      h('div.drawpad-side',
        h('b', ITEMS[d.id].name),
        h('p.muted.small', `照著淡紅的符紋描。筆一落，硃砂約 ${secs} 息就乾。`),
        h('div.bar.ink-left', h('i', { style: { width: d.t0 ? `${Math.max(0, 1 - (performance.now() - d.t0) / (secs * 1000)) * 100}%` : '100%' } })),
        h('div.btn-row',
          h('button.btn.small.ghost', { onclick: () => startDraw(d.id) }, '重畫'),
          h('button.btn.small', { onclick: finishDraw }, '收筆'),
        ),
        h('button.btn.small.ghost', { onclick: () => { ui.draw = null; renderLayer(); } }, '換一張符'),
      ),
    );
  }

  // ── 修煉: 修為 (realm, lifespan, seclusion, yourself), 功法, 技能 (修煉 → 技能: skillsPage.js) ──
  const CULT_TABS = [['realm', '修為'], ['techs', '功法'], ['skills', '技能']];

  function panelCult() {
    const tab = CULT_TABS.some(([id]) => id === ui.cultTab) ? ui.cultTab : 'realm';
    const body = tab === 'skills'
      ? skillsPage({ s: ui.s, act, redraw: renderLayer, toast, st: (ui.skillsUi ||= {}) })
      : tab === 'techs' ? h('div.cult', techCard()) : cultRealm();
    return h('div.cultpage',
      h('div.subtabs', { role: 'tablist' }, CULT_TABS.map(([id, label]) =>
        h('button.subtab' + (tab === id ? '.on' : ''), { role: 'tab', 'aria-selected': String(tab === id), onclick: () => { ui.cultTab = id; renderLayer(); } },
          label, id === 'realm' && atBottleneck(ui.s) ? h('span.dot', { 'aria-label': '可突破' }) : null))),
      body,
    );
  }

  function cultRealm() {
    const s = ui.s;
    const p = s.player;
    const rp = rateParts(s);
    const tech = techOf(s);
    const left = lifespan(s) - age(s);
    const wrap = h('div.cult');
    put(wrap, 
      h('section.card.realm-card',
        h('div.realm-top',
          talkMode() === 'off' ? null : faceOf(heroSitter(s), { size: 76, word: p.name[0] }),
          h('div',
            h('div.realm-big', realmLabel(p)),
            h('p.muted', `${ROOTS[p.root.type].name}（${p.root.els.join('、')}）・${tech ? tech.name : '未習功法'}・戰力 ${power(s)}${coreOf(p) ? `・${coreOf(p).name}金丹` : ''}`),
          ),
        ),
        bar(p.xw, stageReq(s), atBottleneck(s) || atCeiling(s) ? 'full' : ''),
        h('p.rate', `閉關時每日修為 +${rp.total.toFixed(2)}`),
        h('p.breakdown', `基礎 ${rp.base} × 靈根 ${rp.root} × 功法 ${rp.tech.toFixed(2)} × 靈氣 ${rp.qi} × 心境 ${rp.mind.toFixed(2)}${rp.injury < 1 ? ` × 傷勢 ${rp.injury}` : ''}${rp.buff !== 1 ? ` × 增益 ${rp.buff.toFixed(2)}` : ''}${rp.sky > 1 ? ` × 天時 ${rp.sky.toFixed(2)}` : ''}${rp.land > 1 ? ` × 地利 ${rp.land.toFixed(2)}` : ''}${rp.core !== 1 ? ` × 成色 ${rp.core.toFixed(2)}` : ''}${rp.thin < 1 ? ` × 靈氣不足 ${rp.thin.toFixed(2)}` : ''}`),
        rp.thin < 1 ? h('p.warn.small', `到了${REALMS[p.realm].name}${p.realm === 4 ? '中期' : ''}，要靈氣 ${rp.need} 以上的地方才修得快。`) : null,
      ),
      h('section.card',
        h('div.row-between', h('span', '壽元'), h('span', `${Math.floor(age(s))} / ${lifespan(s)} 歲`)),
        bar(age(s), lifespan(s), left < 30 ? 'danger' : 'life'),
        left < 30 ? h('p.warn', `只剩 ${Math.max(0, Math.floor(left))} 年。突破，才能延壽。`) : null,
      ),
    );
    if (s.secl) put(wrap, seclusionCard());
    // (0.26) the odds came up: the gate is the 劫 now, out in the world
    else if (cloudWaits(s)) put(wrap, cloudCard());
    else if (s.jie) put(wrap, h('section.card.bt', h('h3', JIE[s.jie.kind]?.name || '劫'), h('p', s.world?.fly ? '劫在等你。先落地。' : '劫在等你。回到世界裡，面對它。')));
    else if (atBottleneck(s)) put(wrap, breakthroughCard());
    else {
      if (atCeiling(s)) put(wrap, ceilingCard());
      put(wrap, seclusionOptions());
    }
    // (2.1) one to keep watch for you; the 神通 in its 格
    const gc = guardCard();
    if (gc) put(wrap, gc);
    const sc = shenCard();
    if (sc) put(wrap, sc);
    const dc = daoCard();
    if (dc) put(wrap, dc);
    put(wrap, statusCard());
    put(wrap, ladderCard());
    return wrap;
  }

  /** 化神圓滿: the top of this age, full, and no gate to try. */
  function ceilingCard() {
    return h('section.card.bt',
      h('h3', '化神之後'),
      h('p', '修為已經滿了，卻找不到下一道關。再往上是煉虛、合體、大乘、渡劫——命簿上沒有那幾頁。'),
      h('p.muted.small', `玄微之後三千年，沒有人過得了化神。${pageBeyond(ui.s) || '可是命簿上，本來就沒有你。'}`),
    );
  }

  /** (2.3) What your page, as it was settled at 歸墟, says of the way past 化神 (null: not settled). */
  function pageBeyond(s) {
    const E = pageEnd(s);
    if (!E) return null;
    if (pageKept(s)) return '你那一頁留著：命簿抄不到化神以上，天上那道縫，你過不去。';
    if (E.how === 'write') return '你那一頁只有一行：「一介散修。」沒有「飛升」底下那一塊空白，天上那道縫，擋不住你。';
    return '命簿上，你那一頁洗掉了：本來就沒有你。';
  }

  /** 境界一覽: the whole way, where you stand on it, and what lies past the top of this age. */
  function ladderCard() {
    const p = ui.s.player;
    const span = (r) => (r.id === 'fan' ? '　' : r.id === 'lianqi' ? '九層' : '四期');
    return h('section.card',
      h('h3', '境界一覽'),
      h('ol.ladder',
        REALMS.map((r, k) => h('li' + (k === p.realm ? '.on' : k < p.realm ? '.past' : ''),
          h('b', r.name), h('span', span(r)), h('span', `壽元 ${r.lifespan}`))),
        BEYOND.map((r) => h('li.beyond', h('b', r.name), h('span', r.hint), h('span', '命簿以外')))),
      h('p.muted.small', `三千年來，沒有人過得了化神。${pageBeyond(ui.s) || ''}`),
    );
  }

  function seclusionCard() {
    const x = ui.s.secl;
    return h('section.card.secl',
      h('h3', `於${NODES[x.node].name}閉關`),
      bar(x.done, x.days, 'calm'),
      h('p', seclText()),
      h('button.btn', { onclick: () => { closeSheet(); act((s) => A.endSeclusionEarly(s, Date.now())); } }, '提前出關'),
    );
  }

  function seclusionOptions() {
    const s = ui.s;
    const blocker = A.seclusionBlocker(s);
    const rate = rateParts(s).total;
    return h('section.card',
      h('h3', `閉關・${NODES[s.player.loc]?.name || ''}`),
      blocker
        ? h('p.warn', blocker)
        : h('div.secl-opts', A.SECLUSION_OPTIONS.map((o) =>
            h('button.secl-opt', { onclick: () => { closeSheet(); act((x) => A.startSeclusion(x, o.days, Date.now(), speed)); } },
              h('b', o.label),
              h('span', `修為約 +${Math.round(rate * o.days)}`),
              h('span', `出關 ${Math.floor(age(s) + o.days / 360)} 歲`),
              h('span.real', realTime((o.days * A.dayMs(s)) / speed)),
            ))),
      h('p.muted.small', '閉關就在你站著的地方。靈氣越濃，修煉越快；荒郊野外，也越可能被打擾。閉關時世界照常運轉。'),
    );
  }

  /** (2.1) 護法 (world/guard.js): one who trusts you enough keeps watch while you sit — a great gate a little easier, no beast breaks in. */
  function guardCard() {
    const s = ui.s;
    const can = guardsFor(s);
    if (!can.length) return null;
    const cur = guardOf(s);
    return h('section.card.guard',
      h('h3', '護法'),
      h('p.muted.small', '請一個信得過的人在外面守著：大境界突破時機率 +6%，閉關時不會被妖獸打擾。心魔劫照舊一個人打。'),
      // (3.2) before the gate of 化神: what they would do under its thunder
      s.player.realm === 4 && cur ? h('p.small', guardAtThunder(cur)) : null,
      h('div.btn-row', [null, ...can].map((id) =>
        h('button.btn.small' + (cur === id ? '.on' : ''), { type: 'button', onclick: () => { setGuard(s, id); persist(); renderLayer(); } }, id ? s.npcs[id].name : '不用'))),
    );
  }

  /** (2.1) 神通格: which 神通 goes on the tenth button in a fight (G); and those you know, said plainly. */
  function shenCard() {
    const s = ui.s;
    const known = shenKnown(s);
    if (!known.length) return null;
    const choices = shenChoices(s);
    const cur = shenOf(s);
    return h('section.card.shen',
      h('h3', '神通'),
      choices.length
        ? h('p.muted.small', '鬥法時右下多一顆鈕（鍵盤 G），放一個神通。瞬移在野外也能用（「術」裡，或按 G）；踏浪只在海邊和海上，從「術」裡用。')
        : h('p.muted.small', '神通格要到元嬰才開。'),
      choices.length > 1
        ? h('div.btn-row', choices.map((id) =>
          h('button.btn.small' + (cur === id ? '.on' : ''), { type: 'button', onclick: () => { setShen(s, id); persist(); renderLayer(); } }, SHENTONG[id].name)))
        : null,
      h('ul.shen-list', known.map((id) => h('li', h('b', SHENTONG[id].name), h('span.muted.small', SHENTONG[id].desc)))),
    );
  }

  /** (3.1) 悟道 (world/dao.js): the way that is yours, the lines it was made of, and what there is to look at once more. */
  function daoCard() {
    const s = ui.s;
    const D = daoPage(s);
    if (!D) return null;
    const worth = `在化神的關口，把握多${cnCount(EDGE * 10)}成。`;
    const names = (w) => [
      ...w.waits.map((n) => h('span', n)),
      ...w.done.map((n) => h('span.muted', `${n}（看過了）`)),
    ];
    return h('section.card.dao',
      h('h3', D.way ? `道・${D.way}` : '悟道'),
      h('p.muted.small', D.way
        ? `${fmtDate(D.since, { withDay: false })}，是${D.way}。${worth}想換一樣，就再去看：同一個地方，隔十年又能看一次。`
        : s.player.realm >= 4
          ? `從前看過的碑、墳、船、星星，到那裡再看一次，就是一回「悟」。看過三回，就有一樣是你的：${worth}`
          : '到了元嬰，從前看過的碑、墳、船、星星，再去看一次，也是一回「悟」。'),
      D.three.length ? h('ul.dao-lines', D.three.map((x) => h('li', h('b', x.line), h('span.muted.small', `${x.way}・${x.name}`)))) : null,
      s.player.realm >= 4
        ? h('dl.dao-ways', D.ways.map((w) => [h('dt', w.name), h('dd.small', names(w).length ? names(w) : h('span.muted', '還沒有'))]))
        : null,
    );
  }

  function breakthroughCard() {
    const s = ui.s;
    const p = s.player;
    // 築基丹 at the gate of 築基; 凝金丹 at the gate of 金丹; (2.1) 結嬰丹 at the gate of 元嬰
    const pillName = p.realm === 3 ? '結嬰丹' : p.realm === 2 ? '凝金丹' : '築基丹';
    const pillsOwned = p.realm === 3 ? p.items.jieying_pill || 0 : p.realm === 2 ? p.items.ningjin_pill || 0 : (p.items.zhuji_pill || 0) + (p.items.fake_zhuji || 0);
    const atGate = p.stage === REALMS[p.realm].stages.length - 1;
    const canPill = (p.realm === 1 || ((p.realm === 2 || p.realm === 3) && atGate)) && pillsOwned > 0;
    ui.pills = Math.min(ui.pills, canPill ? Math.min(2, pillsOwned) : 0);
    // (2.1) at the gate of 元嬰, the 命簿's line about it still open: let it help you, or not
    const yingAsk = p.realm === 3 && atGate && yingOpen(s);
    if (!yingAsk) ui.fate = false;
    const info = breakthroughInfo(s, { pills: ui.pills, fate: !!ui.fate });
    return h('section.card.bt',
      h('h3', `突破：${info.next}`),
      h('div.chance', h('b', Math.round(info.chance * 100) + '%'), h('span', info.kind === 'major' ? '大境界' : '小境界')),
      h('ul.parts', info.parts.map(([label, v]) => h('li', h('span', label), h('span', (v >= 0 ? '+' : '') + Math.round(v * 100) + '%')))),
      canPill
        ? h('div.pills', h('span', `服用${pillName}：`), [0, 1, 2].filter((n) => n <= Math.min(2, pillsOwned)).map((n) =>
            h('button.btn.small' + (ui.pills === n ? '.on' : ''), { onclick: () => { ui.pills = n; renderLayer(); } }, n === 0 ? '不用' : `${n} 顆`)))
        : null,
      p.realm === 4 && atGate ? pillLine(s) : null,
      yingAsk
        ? h('div.pills', h('span', '命簿上那一行：'),
            h('button.btn.small' + (!ui.fate ? '.on' : ''), { onclick: () => { ui.fate = false; renderLayer(); } }, '自己結'),
            h('button.btn.small' + (ui.fate ? '.on' : ''), { onclick: () => { ui.fate = true; renderLayer(); } }, '讓命簿助你（墨 +3）'))
        : null,
      yingAsk ? h('p.muted.small', '「結嬰，天降異象。」——讓它幫你：機率 +15%，心魔弱兩成，往後每一次結嬰都幫；墨 +3。只問這一次。') : null,
      info.kind === 'major' && p.realm >= 1 ? h('p.muted.small', '失敗會損失修為、受傷、心境下降；用掉的丹藥不會回來。') : null,
      info.jie === 'xinmo' ? h('p.warn', '機率過了，還有一關：心魔劫——跟另一個你打一場。輸了，修為與心境都會退，還要折壽十年。找一片空曠的地方。') : null,
      info.jie === 'leijie' ? h('p.warn', '機率過了，還有一關：雷劫。劫雲會跟著你，最多七天，在哪裡落由你挑。雷打的是你身邊的一整片地方，看清楚落點，躲開。輸了重傷，還要折壽三十年；帶傷渡劫是找死。') : null,
      h('button.btn.primary', { onclick: () => {
        closeSheet();
        const was = `${p.realm}:${p.stage}`;
        act((x) => A.attemptBreakthrough(x, ui.pills, { fate: !!ui.fate }));
        SND.tried(`${ui.s.player.realm}:${ui.s.player.stage}` !== was);
      } }, p.realm === 0 ? '引氣入體' : info.jie === 'xinmo' ? '碎丹成嬰' : info.jie === 'leijie' ? '引動天劫' : '衝擊瓶頸'),
      h('p.muted.small', '也可以繼續閉關：修為已滿，閉關只會讓時間流逝。'),
    );
  }

  /** (3.2) 化神丹, at the gate it is for: those you have swallowed, and one to swallow now (world/huashen.js). */
  function pillLine(s) {
    const [eaten, mine] = [hsdEaten(s), s.player.items[HSD_PILL] || 0];
    if (!eaten && !mine) return null;
    return h('div.pills',
      h('span', eaten >= HSD_MOST ? '化神丹：兩顆都吃過了。' : `化神丹：吃過${cnCount(eaten)}顆${mine ? `，行囊裡有 ${mine} 顆` : ''}。`),
      mine && eaten < HSD_MOST ? h('button.btn.small', { onclick: () => act((x) => A.useItem(x, HSD_PILL)) }, '吃一顆（從此 +10%）') : null);
  }

  /** (3.2) The 劫雲 over you: what it is waiting for, and for how long. */
  function cloudCard() {
    const g = jieGoal(ui.s);
    const why = A.cloudHeld(ui.s);
    return h('section.card.bt',
      h('h3', '雷劫'),
      h('p', g.why),
      cloudAway(ui.s) ? null : h('p.muted.small', cloudDays(ui.s) ? `它還等得了${cnCount(cloudDays(ui.s))}天。第七天還沒有挑，它就在你站的地方落下來。這幾天照常過日子，只是不能閉關。` : '它今天就要落了。'),
      h('button.btn.primary', { disabled: !!why, onclick: () => { closeSheet(); callCloud(); } }, why || '就在這裡渡'),
    );
  }

  function statusCard() {
    const s = ui.s;
    const p = s.player;
    return h('section.card',
      h('div.stats',
        stat('心境', p.mind, 100),
        h('div.stat', h('span', '傷勢'), h('b', INJURY[p.injury].name)),
        h('div.stat', h('span', '感悟'), h('b', p.insight)),
        h('div.stat', h('span', '戰力'), h('b', power(s))),
      ),
      h('div.attrs', Object.entries(ATTRS).map(([k, label]) => h('div.attr', h('span', label), h('b', attrWord(p.attrs[k])), h('i', p.attrs[k])))),
      Object.keys(p.buffs).length
        ? h('p.muted.small', '增益：' + Object.entries(p.buffs).filter(([b]) => BUFFS[b]).map(([b, d]) => `${BUFFS[b].name}（${d} 天）`).join('、'))
        : null,
    );
  }

  function stat(label, v, max) {
    return h('div.stat', h('span', label), h('b', v), bar(v, max));
  }

  function techCard() {
    const s = ui.s;
    const p = s.player;
    return h('section.card',
      h('h3', '功法'),
      p.techs.length
        ? h('ul.techs', p.techs.map((id) => {
            const t = TECHS[id];
            return h('li' + (p.tech === id ? '.on' : ''),
              h('div', h('b', t.name), h('span.grade', t.grade)),
              h('p', t.desc),
              p.tech === id ? h('span.pill.calm', '修習中') : h('button.btn.small', { onclick: () => act((x) => A.setTech(x, id)) }, '改修此法'));
          }))
        : h('p.muted', '尚未習得功法。'),
      p.arts.length ? h('h3', '術法') : null,
      p.arts.length ? h('ul.techs', p.arts.map((id) => h('li', h('div', h('b', TECHS[id].name), h('span.grade', TECHS[id].grade)), h('p', TECHS[id].desc)))) : null,
    );
  }

  /** What a piece of gear gives, in words (mine: as refined, if it is). */
  function statLine(id, mine = false) {
    const it = ITEMS[id];
    const m = mine ? refineMult(ui.s, id) : 1;
    const parts = Object.entries(it?.stats || {}).map(([k, v]) => STAT_WORD[k]?.(v * m)).filter(Boolean);
    if (it?.power) parts.unshift(`戰力 +${Math.round(it.power * m * 100)}%`);
    if (it?.move) parts.push(`可帶「${MOVES[it.move]?.name || it.move}」上陣`);
    return parts.join('・');
  }

  /** A piece of gear by name, and how far it has been refined (and, 1.1, if it is your 本命, its 重). */
  function gearName(id) {
    const lv = refineLevel(ui.s, id);
    const bm = BM.benming(ui.s);
    return `${ITEMS[id].name}${lv ? ` +${lv}` : ''}${bm?.id === id ? `・本命第${bm.lv}重` : ''}`;
  }

  /** (1.1) Your 本命法寶: make a piece of what you carry yours to the root; feed it. */
  function benmingActs(id) {
    const s = ui.s;
    const p = s.player;
    const bm = BM.benming(s);
    const busy = !!s.secl;
    if (bm?.id === id) {
      const next = BM.bmNext(s);
      const food = Object.keys(p.items).filter((k) => p.items[k] > 0 && BM.feedValue(k) > 0);
      return [
        h('p.small', next ? `本命第 ${bm.lv} 重：再養 ${next[1] - next[0]}，到第 ${bm.lv + 1} 重${bm.lv + 1 === BM.BM_MOVE_AT ? '（學會本命一擊）' : ''}。` : `本命第 ${bm.lv} 重：已經養到頭了。`),
        next && food.length
          ? h('div.item-acts', food.map((k) => h('button.btn.small.ghost', { disabled: busy, onclick: () => act((x) => BM.feedBenming(x, k)) }, `餵${ITEMS[k].name}（+${BM.feedValue(k)}）`)))
          : next ? h('p.muted.small', '行囊裡沒有能餵它的材料。') : null,
      ];
    }
    if (BM.bindLock(s, id)) return [];
    return [h('div.item-acts', h('button.btn.small.ghost', { disabled: busy, onclick: () => act((x) => BM.bindBenming(x, id)) }, bm ? `改定為本命（${ITEMS[bm.id].name}的本命歸零）` : '定為本命'))];
  }

  /** 精煉 at the 百煉坊: what you have on, made a share stronger (up to +3). */
  function refineList() {
    const s = ui.s;
    const p = s.player;
    const list = CR.refinable(s);
    return [
      h('h3.sub', '精煉（身上的）'),
      list.length
        ? h('ul.items', list.map((r) => h('li',
            h('div.item-head', h('b', gearName(r.id)), h('span.price', r.cost ? `${r.cost.ls} 靈石` : '')),
            h('p.gearstats', statLine(r.id, true)),
            r.cost ? h('p.need', `材料：${Object.entries(r.cost.items).map(([k, n]) => `${ITEMS[k].name} ${p.items[k] || 0}/${n}`).join('、')}`) : null,
            r.why && !r.why.startsWith('還缺') ? h('p.muted.small', r.why) : null,
            h('div.item-acts', h('button.btn.small', { disabled: !!r.why || !!s.secl, onclick: () => act((x) => CR.refine(x, r.id)) }, r.cost ? `精煉到 +${r.level + 1}` : '已到頭')),
          )))
        : h('p.muted.small', '身上沒有能精煉的東西。兵器、衣袍、佩飾、法器穿戴在身上，才能拿來精煉。'),
    ];
  }

  // ── 行囊 ──
  function panelBag() {
    const s = ui.s;
    const p = s.player;
    const shop = A.shopHere(s);
    const wrap = h('div.bag');
    if (shop) {
      put(wrap, 
        h('section.card.shop',
          h('h3', `${shop.name}・${A.keeperHere(s)}`),
          h('ul.items', shop.stock.map((id) => {
            const it = ITEMS[id];
            const stats = statLine(id);
            const price = A.priceOf(s, id);
            return h('li',
              h('div.item-head', h('b', it.name), h('span.price' + (price < it.price ? '.off' : price > it.price ? '.up' : ''), `${price} 靈石`)),
              stats ? h('p.gearstats', stats) : null,
              h('p', it.desc),
              h('div.item-acts', h('button.btn.small', { disabled: p.ls < price || !!s.secl, onclick: () => act((x) => A.buy(x, id)) }, '買下')),
            );
          })),
          shop.recipes?.length ? h('h3.sub', '打造（帶材料來）') : null,
          shop.recipes?.length ? h('ul.items', shop.recipes.map((id) => {
            const it = ITEMS[id];
            const c = A.craftCost(id, s);
            const need = Object.entries(c.items || {}).map(([k, n]) => `${ITEMS[k].name} ${p.items[k] || 0}/${n}`);
            return h('li',
              h('div.item-head', h('b', it.name), h('span.price' + (c.ls < it.craft.ls ? '.off' : ''), `${c.ls || 0} 靈石`)),
              h('p.gearstats', statLine(id)),
              h('p.need', `材料：${need.join('、')}`),
              h('p', it.desc),
              h('div.item-acts', h('button.btn.small', { disabled: !A.canCraft(s, id) || !!s.secl, onclick: () => act((x) => A.craft(x, id)) }, '打造')),
            );
          })) : null,
          shop.recipes?.length && shop.refine !== false ? refineList() : null,
        ),
      );
    }
    // what you have on: a weapon in your hand, a robe, a charm, a 法器
    const worn = gearOf(s);
    put(wrap,
      h('section.card.worn',
        h('h3', '身上'),
        h('ul.slots', Object.entries(SLOTS).map(([slot, label]) => {
          const id = worn[slot];
          return h('li' + (id ? '' : '.empty'),
            h('span.slot', label),
            h('b', id ? gearName(id) : '—'),
            id ? h('span.gearstats', statLine(id, true)) : null,
            id ? h('button.btn.small.ghost', { disabled: !!s.secl, onclick: () => act((x) => A.equip(x, id)) }, '卸下') : null,
          );
        })),
      ),
    );
    const ids = Object.keys(p.items).filter((id) => ITEMS[id]);
    ids.sort((a, b) => ITEM_ORDER.indexOf(ITEMS[a].kind) - ITEM_ORDER.indexOf(ITEMS[b].kind));
    put(wrap, 
      h('section.card',
        h('h3', `行囊・靈石 ${p.ls}`),
        ids.length ? h('ul.items', ids.map((id) => itemRow(id, shop))) : h('p.muted', '行囊空空如也。'),
      ),
    );
    return wrap;
  }

  function itemRow(id, shop) {
    const s = ui.s;
    const p = s.player;
    const it = ITEMS[id];
    const shown = displayItem(s, id);
    const n = p.items[id];
    const busy = !!s.secl;
    const price = A.sellPrice(s, id);
    return h('li',
      h('div.item-head', h('b', shown.name, refineLevel(s, id) ? ` +${refineLevel(s, id)}` : '', BM.benming(s)?.id === id ? `・本命第${BM.benming(s).lv}重` : '', n > 1 ? ` ×${n}` : ''), h('span.kindtag', slotOf(id) ? SLOTS[slotOf(id)] : ITEM_KIND[it.kind] || '')),
      slotOf(id) && statLine(id) ? h('p.gearstats', statLine(id, true)) : null,
      h('p', shown.desc),
      h('div.item-acts',
        it.use ? h('button.btn.small', { disabled: busy, onclick: () => act((x) => A.useItem(x, id)) }, it.kind === 'book' ? '研讀' : '使用') : null,
        AR.fieldTalisman(id) ? h('button.btn.small', { disabled: busy || CB.inCombat(s), onclick: () => { closeSheet(); act((x) => AR.castArt(x, id)); } }, '燒符') : null,
        AR.fightTalisman(id) ? h('button.btn.small' + (CB.talismanOf(s) === id ? '.on' : ''), { disabled: busy, onclick: () => act((x) => { x.player.ready = id; }) }, CB.talismanOf(s) === id ? '隨身中' : '隨身') : null,
        slotOf(id) ? h('button.btn.small' + (gearOf(s)[slotOf(id)] === id ? '.on' : ''), { disabled: busy, onclick: () => act((x) => A.equip(x, id)) }, gearOf(s)[slotOf(id)] === id ? '卸下' : '裝備') : null,
        A.canIdentify(s, id) ? h('button.btn.small', { disabled: busy, onclick: () => act((x) => A.identify(x, id)) }, A.identifyCost(s) ? '鑑定（10 靈石）' : '系統鑑定') : null,
        shop && price > 0 && BM.benming(s)?.id !== id ? h('button.btn.small.ghost', { disabled: busy, onclick: () => act((x) => A.sell(x, id)) }, `出售 ${price}`) : null,
      ),
      ...benmingActs(id),
    );
  }

  // ── 見聞 ──
  function panelLog() {
    const subs = [
      ['stories', '故事'],
      // (1.2) the 血月名冊, once you know what the night is for (near the front: it is what there is to do)
      ...(ROSTER.rosterOpen(ui.s) ? [['roster', '名冊']] : []),
      ['rumors', '傳聞'],
      ['people', '人物'],
      ['factions', '勢力'],
      ['events', '大事'],
      ['places', '地點'],
      ['codex', '圖鑑'],
      ['life', '生平'],
      ['frags', '史冊'],
    ];
    if (ui.logTab === 'roster' && !ROSTER.rosterOpen(ui.s)) ui.logTab = 'stories';
    const body = { stories: logStories, rumors: logRumors, people: logPeople, factions: logFactions, events: logEvents, places: logPlaces, codex: logCodex, life: logLife, frags: logFrags, roster: logRoster }[ui.logTab]();
    return h('div.logpage',
      h('div.subtabs', subs.map(([id, label]) => h('button.subtab' + (ui.logTab === id ? '.on' : ''), { onclick: () => { ui.logTab = id; renderLayer(); } }, label))),
      body,
    );
  }

  function logRumors() {
    const s = ui.s;
    if (!s.rumors.length) return h('p.muted.pad', '還沒聽到什麼傳聞。去茶館、坊市路口打聽看看，或跟路人搭幾句話。');
    return h('ul.rumors', s.rumors.slice(0, 80).map((r) =>
      h('li' + (r.read ? '' : '.unread'),
        h('time', fmtDate(r.day, { withDay: false })),
        h('p', r.text),
        s.sys.lv >= 4 && r.kind === 'false' ? h('span.tag.bad', '系統：此為謠言') : null,
        s.sys.lv >= 4 && r.kind === 'hint' ? h('span.tag.good', '系統：線索') : null,
      )));
  }

  /** 世界大事: what is going on, and what is coming. */
  function logEvents() {
    const s = ui.s;
    const list = happenings(s);
    if (!list.length) return h('p.muted.pad', '近來風平浪靜。');
    return h('ul.factions', list.map((x) => h('li' + (x.from <= s.day ? '.now' : ''),
      h('div.person-head', h('b', x.name), h('span.tier', whenWord(s, x)), h('span.muted.small', x.where)),
      h('p.muted.small', `${fmtDate(x.from)}${x.to > x.from ? ` 至 ${fmtDate(x.to)}` : ''}`),
      h('p.small', x.note),
    )));
  }

  /** Where the factions stand with you, and the work you have taken (wherever you are). */
  function logFactions() {
    const s = ui.s;
    const taken = Q.takenOf(s).map((q) => Q.progress(s, q)).filter(Boolean);
    return h('div',
      h('ul.factions', Object.entries(FACTIONS).filter(([, f]) => !f.show || f.show(s)).map(([id, f]) => {
        const st = standing(s, id);
        return h('li',
          h('div.person-head', h('b', f.name), h('span.tier', st.name), h('span.muted.small', `聲望 ${st.at}`)),
          h('p.muted.small', aboutOf(s, id)),
          st.note ? h('p.small', st.note) : null,
        );
      })),
      s.flags.sect_member ? h('p.small.pad', `青雲宗${SECT.rankName(s)}・貢獻 ${SECT.gxOf(s).now}（累計 ${SECT.gxOf(s).total}）`) : null,
      h('h3.pad', '接下的差事'),
      taken.length
        ? h('ul.factions', taken.map((w) => h('li',
          h('div.person-head', h('b', w.title), h('span.muted.small', `${Q.BOARDS[w.board].name}・${Q.payOf(w)}`)),
          h('p.small', `${Q.askOf(w)}（${w.have}/${w.need}）${w.done ? '——可以回去交差了。' : ''}`),
        )))
        : h('p.muted.pad', '沒有接下什麼差事。落霞坊市的懸賞榜上常有活計。'),
    );
  }

  function logPeople() {
    const s = ui.s;
    const list = Object.values(s.npcs).filter((n) => n.met);
    if (!list.length) return h('p.muted.pad', '還沒結識什麼人。');
    // (3.1) those who have gone come after, the latest first; what they left you, and who keeps their place now
    const L = s.vars.lives;
    const goneOn = (n) => L?.gone?.[n.id]?.day ?? n.diedDay ?? 0;
    const later = (n) => {
      if (!L?.gone?.[n.id]) return null;
      const now = whoNow(s, n.id);
      const who = now && now.met ? now.name : now ? '一個你還不認得的人' : '';
      return [
        L.keep[n.id] ? h('p.fate', `留給你的：${L.keep[n.id]}。`) : null,
        now && HEIRS[now.id] ? h('p.muted.small', `現在${HEIRS[now.id].post}的，是${who}。`) : null,
      ];
    };
    // (an heir has no past in the book: what there is to tell of them is what you did for the one before, with them)
    const known = (n) => (n.heir ? heirPast(s, n) : n.named ? pastOf(s, n.id) : []);
    const person = (n) =>
      h('li' + (n.alive ? '' : '.dead'),
        faceFor(n),
        h('div',
          h('div.person-head', h('b', n.name), h('span', n.title),
            s.sys.lv >= 3 && n.luck ? h('span.tag.karma', '氣運之子') : null),
          h('p.muted.small', n.alive ? `${npcRealm(n)}・${npcAge(s, n)} 歲・${favorWord(n.favor)}${n.loc && NODES[n.loc] ? `・在${NODES[n.loc].name}` : ''}` : `已故・${favorWord(n.favor)}${L?.gone?.[n.id] ? `・${yearWords(dateOf(goneOn(n)).year)}` : ''}`),
          h('p', n.named ? bioOf(n, s) : `性情${n.trait}。相識於${NODES[n.metAt]?.name || '路上'}。`),
          // (0.25) what you have come to know of them since
          known(n).length ? h('ul.past', known(n).map((line) => h('li', line))) : null,
          END.fateLine(s, n.id) ? h('p.fate', END.fateLine(s, n.id)) : null,
          // (1.2) 命簿全頁: a line you have changed, its ink still wet
          END.fateWet(s, n.id) && !/墨跡還是濕的/.test(END.fateLine(s, n.id) || '') ? h('p.fate.wet', '命簿全頁：這一行，是你改的。墨跡還是濕的。') : null,
          later(n),
        ),
      );
    // (those who kept a place after them, whom you knew well, and who have gone in their turn)
    const lifeOf = (x) => ({ ...x, heir: true, of: HEIRS[x.id].of, gender: kinOf(x.id, x.gen).gender, realm: HEIRS[x.id].realm, born: x.day - (REALMS[HEIRS[x.id].realm].lifespan - 4) * 360 });
    const kept = (x) =>
      h('li.dead', faceOf(talkMode() === 'off' ? null : heirSitter(lifeOf(x), x.day), { word: x.name[0], cls: 'grey' }),
        h('div',
          h('div.person-head', h('b', x.name), h('span', x.title)),
          h('p.muted.small', `已故・${favorWord(x.favor)}・${yearWords(dateOf(x.day).year)}`),
          h('p', bioOf({ id: x.id, gen: x.gen, heir: true }, s)),
        ));
    const alive = list.filter((n) => n.alive).sort((a, b) => (b.named ? 1 : 0) - (a.named ? 1 : 0) || b.favor - a.favor);
    const gone = [
      ...list.filter((n) => !n.alive).map((n) => [goneOn(n), person(n)]),
      ...(L?.past || []).map((x) => [x.day, kept(x)]),
    ].sort((a, b) => b[0] - a[0]).map((x) => x[1]);
    return h('div',
      h('ul.people-list', alive.map(person)),
      gone.length ? [h('h3', '走了的人'), h('ul.people-list', gone)] : null);
  }

  function logPlaces() {
    const s = ui.s;
    const ids = Object.keys(NODES).filter((id) => s.nodes[id]?.known && NODES[id].at);
    const list = (of) => h('ul.places', of.map((id) =>
      h('li',
        h('div.row-between', h('b', NODES[id].name), h('span.muted.small', s.nodes[id].visited ? `探索 ${exploredPct(s, id)}%` : '未曾去過')),
        h('p', descOf(s, id)),
      )));
    // (once you know places on more than one map: each map's under its name, the one you are on first)
    const maps = [...new Set([s.world.map, ...ids.map(mapOf)])].filter((m) => ids.some((id) => mapOf(id) === m));
    if (maps.length < 2) return list(ids);
    return h('div.places-maps', maps.map((m) => [h('h3', MAPS[m].title), list(ids.filter((id) => mapOf(id) === m))]));
  }

  /** 圖鑑: the beasts and people who fought you, and the things you have had. */
  function logCodex() {
    const s = ui.s;
    const kinds = Object.keys(FOES).filter((k) => !NOT_IN_BOOK.has(k));
    const met = (k) => !!(s.vars.met?.[k] || s.vars.kills?.[k]);
    const known = kinds.filter(met);
    const seen = s.vars.seen || {};
    const groups = ITEM_ORDER.map((kind) => [kind, Object.keys(ITEMS).filter((id) => ITEMS[id].kind === kind && !ITEMS[id].disguise)]).filter(([, ids]) => ids.length);
    const total = groups.reduce((a, [, ids]) => a + ids.length, 0);
    const had = groups.reduce((a, [, ids]) => a + ids.filter((id) => seen[id]).length, 0);
    return h('div.codex',
      h('h3.pad', `妖獸與對手　${known.length} / ${kinds.length}`),
      h('ul.factions', kinds.map((k) => {
        const N = BEAST_NOTES[k];
        if (!met(k)) return h('li.unknown', h('div.person-head', h('b', '？？？'), h('span.muted.small', '還沒遇過')));
        return h('li',
          h('div.person-head', h('b', FOES[k].name), FOES[k].el ? h('span.el', { 'data-el': FOES[k].el }, FOES[k].el) : null, N ? h('span.muted.small', N.where) : null, s.vars.kills?.[k] ? h('span.tier', `打倒 ${s.vars.kills[k]}`) : null),
          N ? h('p.small', N.note) : null,
        );
      })),
      h('h3.pad', `物品　${had} / ${total}`),
      groups.map(([kind, ids]) => {
        const mine = ids.filter((id) => seen[id]);
        return h('div.codex-group',
          h('h4', `${ITEM_KIND[kind] || kind}　${mine.length} / ${ids.length}`),
          mine.length
            ? h('ul.factions', mine.map((id) => {
                const it = displayItem(s, id);
                return h('li', h('div.person-head', h('b', it.name)), h('p.muted.small', it.desc));
              }))
            : h('p.muted.small.pad', '一樣也還沒有。'),
        );
      }),
    );
  }

  function logLife() {
    const s = ui.s;
    const got = s.vars.feats || {};
    return h('div',
      h('p.muted.pad', `${s.player.name}，${ORIGINS[s.player.origin].name}，第 ${s.meta.life} 世。走了 ${Math.round((s.world?.walked || 0) / 1000)} 里路。`),
      // (the chapter's end, once you have come to it: to read again)
      s.flags.chapter1_done ? h('div.pad', h('button.btn.small', { onclick: () => act((x) => { x.flags.chapter1_ending = true; }) }, '再看一次第一章的結局')) : null,
      // (1.3) and the second's
      s.flags.chapter2_done ? h('div.pad', h('button.btn.small', { onclick: () => act((x) => { x.flags.chapter2_ending = true; }) }, '再看一次第二章的結局')) : null,
      // (2.3) and the third's
      s.flags.chapter3_done ? h('div.pad', h('button.btn.small', { onclick: () => act((x) => { x.flags.chapter3_ending = true; }) }, '再看一次第三章的結局')) : null,
      h('h3.pad', `成就　${FEATS.filter((f) => got[f.id] !== undefined).length} / ${FEATS.length}`),
      h('ul.feats', FEATS.map((f) => h('li' + (got[f.id] !== undefined ? '.got' : ''),
        h('b', f.name),
        h('span', f.desc),
        got[f.id] !== undefined ? h('time', fmtDate(got[f.id], { withDay: false })) : null,
      ))),
      h('h3.pad', '生平'),
      h('ul.loglist.long', s.log.map((l) => h('li', h('time', fmtDate(l.day, { withDay: false })), l.text))),
    );
  }

  /**
   * (0.25) 故事: every thread you are in — the steps you have reached, how it closed, or what you might
   * do next — under the main line, the people, and each land.
   */
  function logStories() {
    const s = ui.s;
    const list = storiesOf(s);
    if (!list.length) return h('p.muted.pad', '還沒有什麼故事。');
    const open = list.filter((t) => !t.done).length;
    return h('div.stories',
      h('p.muted.pad', `進行中 ${open}・已了結 ${list.length - open}`),
      STORY_GROUPS.filter((g) => list.some((t) => t.group === g)).map((g) => [
        h('h3.story-group', g),
        h('ul.story-list', list.filter((t) => t.group === g).map((t) =>
          h('li' + (t.done ? '.done' : ''),
            h('div.person-head', h('b', t.title), h('span.tag' + (t.done ? '' : '.good'), t.done ? '了結' : '進行中'), h('span.muted.small', `${t.steps.length}／${t.of}`)),
            t.steps.length ? h('ol.story-steps', t.steps.map((x) => h('li', x.label))) : null,
            t.end ? h('p.small.story-end', t.end) : null,
            t.next ? h('p.small.story-next', `下一步：${t.next}`) : null,
          ))),
      ]),
    );
  }

  /** (0.25) 史冊: what the steles and the ruins say happened, by era — then the 天機殘頁, word for word. */
  /**
   * (1.2) 血月名冊 (world/roster.js): 東荒's people, and what is written for each against the night — the
   * plans that can be made for them now (a tap writes one, a tap on it again takes it off), and who has said yes.
   */
  function logRoster() {
    const s = ui.s;
    const left = ROSTER.daysLeft(s);
    const sum = ROSTER.rosterSummary(s);
    const list = ROSTER.rosterOf(s);
    return h('div.roster',
      h('p.muted.pad', left > 0 ? `${ROSTER.nightDate(s)}，血月。還有 ${left} 天。東荒的 ${sum.of} 個人裡，安排了 ${sum.done} 個。` : '血月那一夜，已經過去了。名冊上寫的，還在。'),
      h('ul.people-list.roster-list', list.map((r) =>
        h('li' + (r.alive && !r.away ? '' : '.dead'),
          seal(r.name[0], r.alive ? '' : 'grey'),
          h('div',
            h('div.person-head', h('b', r.name), h('span.muted.small', r.fate ? ROSTER.FATE_WORD[r.fate] : !r.alive ? '已經不在了' : r.away ? '不在東荒' : r.plan ? r.planName : '還沒安排')),
            r.plan ? h('p.small', ROSTER.PLANS.find(([id]) => id === r.plan)[2]) : null,
            r.refuse && s.flags.roster_boat ? h('p.small.muted', r.refuse) : null,
            r.options.length
              ? h('div.roster-opts', r.options.filter((o) => !o.why || r.plan === o.id).map((o) =>
                h('button.btn.small' + (r.plan === o.id ? '.primary' : ''), { onclick: () => act((x) => ROSTER.setPlan(x, r.id, r.plan === o.id ? null : o.id)) }, r.plan === o.id ? `${o.name}（取消）` : o.name)))
              : null,
          ),
        ))),
      h('h3.story-group', '誰答應了'),
      h('ul.roster-helpers', ROSTER.helpersOf(s).map((x) => h('li.small', h('b', x.name), '：', x.yes ? `${x.who}答應了。` : `還沒有——去問${x.who}。`))),
      ...starPart(s),
      h('p.muted.small.pad', '護身符在天衍城的天衍觀。名冊上寫的，那一夜見分曉。'),
    );
  }

  /** (1.3) 觀星台 on the 名冊: 蘇清瑤 up there that night, and whether 葉孤寒 stands with her. */
  function starPart(s) {
    const w = ROSTER.starWatch(s);
    if (!w.open) return [];
    return [
      h('h3.story-group', '觀星台'),
      h('p.small.pad', w.on ? '那一夜，葉孤寒會在玉指峰頂的觀星台上，陪著蘇清瑤。天劍宗的弟子，就不過江了。' : '那一夜，蘇清瑤在玉指峰頂的觀星台上。沒有人陪她。'),
      w.can
        ? h('div.roster-opts.pad', h('button.btn.small' + (w.on ? '.primary' : ''), { onclick: () => act((x) => ROSTER.setStarWatch(x, !w.on)) }, w.on ? '託葉孤寒陪她（取消）' : '託葉孤寒陪她'))
        : w.why ? h('p.small.muted.pad', w.why) : null,
    ];
  }

  function logFrags() {
    const s = ui.s;
    const { have, total } = annalsOf(s);
    const got = s.sys.frags.filter((f) => FRAGMENTS[f]);
    return h('div',
      h('p.muted.pad', `史冊 ${have.length} / ${total}・各地的石碑、遺跡和見過那些事的人，說的未必一樣。`),
      have.length
        ? ANNAL_ERAS.filter((era) => have.some((a) => a.era === era)).map((era) => [
          h('h3.story-group', era),
          h('ul.annals', have.filter((a) => a.era === era).map((a) => h('li', h('div.person-head', h('b', a.title), h('span.muted.small', a.where)), a.text.split('\n\n').map((t) => h('p.small', t))))),
        ])
        : h('p.muted.pad', '一條也沒有。石碑、遺跡，和活得夠久的人，都記得一些事。'),
      h('h3.story-group', `天機殘頁 ${got.length} / ${FRAGMENT_TOTAL}`),
      got.length
        ? h('ul.frags', got.map((f) => h('li', h('b', FRAGMENTS[f].title), paragraphs(fragmentText(s, f)))))
        : h('p.muted.pad', '一頁也沒有。它們散落在世界的各個角落。'),
    );
  }

  // ── 系統 ──
  /** (2.1) Your page on the 系統 page: the ink, each line written and how it went, the next; waking you for its day. */
  function pageCardEl(s) {
    const c = pageCard(s);
    if (!c) return null;
    return h('section.card.page-card',
      h('h3', '你那一頁'),
      c.ink !== null ? h('p.muted.small', `墨：${c.ink}`) : null,
      ...c.lines.map((t) => h('p', t)),
      // ((2.3) a page closed to the hand has nothing to wake you for: no waking to turn on or off)
      ...(c.wake === null ? [] : [
        h('div.btn-row',
          h('button.btn.small' + (c.wake ? '.on' : ''), { type: 'button', onclick: () => { setPageWake(s, !c.wake); persist(); renderLayer(); } }, c.wake ? '日子快到時叫醒我：開' : '日子快到時叫醒我：關'),
        ),
        h('p.muted.small', '閉關中，那一行的日子前三天，系統會叫醒你。關掉的話，坐過那幾天，那一行就過去了。'),
      ]),
    );
  }

  function panelSys() {
    const s = ui.s;
    const sys = s.sys;
    const next = SYS_LEVELS[sys.lv] ?? null;
    return h('div.syspage',
      h('section.card.sys-card',
        h('div.sys-title', h('span', '問道輔助系統'), h('b', `${sys.lv} 級`)),
        next ? bar(sys.exp - SYS_LEVELS[sys.lv - 1], next - SYS_LEVELS[sys.lv - 1]) : bar(1, 1),
        h('p.muted.small', next ? `見聞 ${sys.exp} / ${next}。走過的地方、發現的東西、結識的人、目睹的大事，都能增長見聞。` : `見聞 ${sys.exp}。`),
      ),
      h('section.card',
        h('h3', '功能'),
        h('ul.features', SYS_FEATURES.map((f) => h('li' + (sys.lv >= f.lv ? '' : '.locked'), h('b', f.name), h('span', sys.lv >= f.lv ? f.desc : `${f.lv} 級解鎖`)))),
      ),
      h('section.card',
        h('h3', '替死'),
        h('p', `剩餘 ${sys.subs} / ${sys.subsMax}`),
        sys.rechargeAt !== null ? h('p.muted.small', `下一次凝聚：${fmtDate(sys.rechargeAt)}`) : null,
      ),
      // (2.0) what has been written of you; (2.1) line by line, and whether the system wakes you for them (world/page.js)
      pageCardEl(s),
      // (2.2) letters from old friends (王二's, world/beats3.js) may wake you from seclusion, or not
      h('section.card',
        h('h3', '閉關叫醒'),
        h('p.muted.small', '天象異常、大江水氣異常的前三天，系統一定會叫醒你。故人來信、青石鎮和狐仙廟有事，也會叫醒你——這一項可以關。'),
        h('div.btn-row',
          h('button.btn.small' + (s.flags.wake_letters_off ? '' : '.on'), { type: 'button', onclick: () => { s.flags.wake_letters_off = !s.flags.wake_letters_off; persist(); renderLayer(); } }, s.flags.wake_letters_off ? '故人來信叫醒我：關' : '故人來信叫醒我：開'),
        ),
      ),
      sys.lv >= 2
        ? h('section.card',
            h('h3', '推演'),
            h('p.muted.small', '每月可推演一次，系統會給出一條附近的線索。'),
            h('button.btn', { disabled: !A.deduceReady(s), onclick: () => { closeSheet(); act(A.deduce); } }, A.deduceReady(s) ? '推演' : '天機尚未恢復'),
          )
        : null,
      soundCard(),
      feelCard(),
      blinkCard(),
      h('section.card',
        h('h3', '畫面'),
        h('p.muted.small', canDraw3D() ? '立體・精細：立體的人物，有影子、燈火、倒影與法術的光。立體・省電：光影減到最少。平面：手繪地圖的畫法，最省電。' : '這台裝置無法顯示立體畫面，目前使用平面地圖。'),
        canDraw3D()
          ? h('div.btn-row',
              h('button.btn.small' + (viewMode() === '3d' ? '.on' : ''), { onclick: () => setView('3d') }, '立體'),
              h('button.btn.small' + (viewMode() === '2d' ? '.on' : ''), { onclick: () => setView('2d') }, '平面'),
            )
          : null,
        viewMode() === '3d'
          ? h('div.btn-row',
              h('button.btn.small' + (quality() === 'high' ? '.on' : ''), { onclick: () => setQuality('high') }, '畫質・精細'),
              h('button.btn.small' + (quality() === 'low' ? '.on' : ''), { onclick: () => setQuality('low') }, '畫質・省電'),
            )
          : null,
        h('p.muted.small', '跟人說話的時候，對方的半身像站在對話旁邊。不顯示的話，字的位置會寬一些。'),
        h('div.btn-row', [['move', '人像・會動'], ['still', '人像・不動'], ['off', '人像・不顯示']].map(([m, word]) =>
          h('button.btn.small' + (talkMode() === m ? '.on' : ''), { type: 'button', onclick: () => setTalkMode(m) }, word))),
      ),
      h('section.card.howto',
        h('h3', '玩法說明'),
        HOWTO.filter((g) => !g.when || g.when(s)).map((g) => h('details', h('summary', g.title), h('p.small', g.text))),
      ),
      h('section.card',
        h('h3', '戰鬥試煉'),
        h('p.muted.small', '系統在你身邊幻化出一頭與你旗鼓相當的妖狼，讓你練習即時戰鬥：移動、普攻、三門法術、閃避，打不過也可以跑。幻影傷不了你，也不會留下什麼；還沒引氣入體的話，系統會暫借你靈力與法術。'),
        h('button.btn', { onclick: () => { closeSheet(); act((x) => CB.startTrial(x)); } }, '開始試煉'),
      ),
      h('section.card',
        h('h3', '操作'),
        h('p.muted.small', '橫著玩：手機直拿時，畫面會自己轉成橫的，把手機橫過來就好。左下的圓盤是搖桿，按住拖動行走（畫面其他地方按住拖動也行）。點一下地面：自己走過去。點人或東西：走過去並互動。兩指捏合：縮放。右下的大鈕做眼前能做的事（拜訪、查看、採摘……），圍著它的是「坐」「術」「飛」。右上是行囊、修煉、見聞、系統，點小地圖打開大地圖。鍵盤：WASD 或方向鍵行走，E 互動，M 地圖，F 術，R 飛。'),
        h('p.muted.small', '戰鬥（像 MOBA）：左手搖桿移動；右下大鈕普攻（按住連續攻擊，點妖獸也會上前攻擊），圍著它的是目前這組的招式（一組四招，在「修煉 → 技能」配）——點一下自動瞄準，按住拖曳可以自己瞄準，放開施放，拖回按鈕上取消；外圈最上面寫著「壹」「貳」的小鈕換另一組；左下方綠色的「閃避」短距離位移，途中不會被打中。再外圈的兩顆小鈕：上面燒隨身的戰鬥符，下面吃身上最好的療傷藥（中了毒就先吃解毒丹），每八息一顆。逃跑就是真的跑：跑得夠遠、躲進密林或進城，妖獸就會放棄。鍵盤：J 普攻、1 2 3 4 四招（朝滑鼠方向，按住看範圍、放開施放）、Tab 換組、空白鍵或 Shift 閃避、F 燒符、Q 吃藥。'),
      ),
      h('section.card',
        h('h3', '存檔'),
        h('p.muted.small', '遊戲會自動存在這台裝置上。換手機或清除瀏覽資料前，記得匯出存檔碼。'),
        h('div.btn-row',
          h('button.btn.small', { onclick: () => { ui.panel = ui.panel === 'export' ? null : 'export'; renderLayer(); } }, '匯出存檔'),
          h('button.btn.small', { onclick: () => { ui.panel = ui.panel === 'import' ? null : 'import'; renderLayer(); } }, '匯入存檔'),
          h('button.btn.small.ghost', { onclick: () => { ui.panel = ui.panel === 'reset' ? null : 'reset'; renderLayer(); } }, '重新開始'),
        ),
        ui.panel === 'export' ? exportBox() : null,
        ui.panel === 'import' ? importBox(() => { ui.panel = null; ui.sheet = null; }) : null,
        ui.panel === 'reset'
          ? h('div.confirm',
              h('p', '確定要放棄這一世，從頭開始嗎？目前的存檔會被刪除。'),
              h('div.btn-row',
                h('button.btn.small', { onclick: () => { ui.panel = null; renderLayer(); } }, '再想想'),
                h('button.btn.small.danger', { onclick: () => { forgetSave(); ui.s = null; ui.panel = null; ui.sheet = null; stopWorld(); render(); } }, '確定重來'),
              ))
          : null,
      ),
      h('p.version.pad', `一介散修 試玩版 ${VERSION}`),
    );
  }

  /** 聲音: how loud the music, the place's sounds and the effects are; quiet; the phone's buzz. */
  function soundCard() {
    const set = soundSettings();
    const LEVELS = [['關', 0], ['小', 0.35], ['中', 0.65], ['大', 1]];
    const row = (key, label) => h('div.sound-row',
      h('span', label),
      h('div.seg', LEVELS.map(([word, v]) =>
        h('button.btn.small' + (Math.abs((set[key] ?? 0) - v) < 0.01 ? '.on' : ''), { type: 'button', onclick: () => { setSound({ [key]: v, mute: false }); renderLayer(); } }, word))));
    return h('section.card.sound',
      h('h3', '聲音'),
      h('p.muted.small', '音樂、環境聲與音效都是遊戲當場用程式奏出來的：古琴、簫、笛、箏、琵琶、鼓與鐘磬。第一次點畫面之後才會出聲。'),
      row('music', '音樂'),
      row('amb', '環境'),
      row('sfx', '音效'),
      h('div.btn-row',
        h('button.btn.small' + (set.mute ? '.on' : ''), { type: 'button', onclick: () => { setSound({ mute: !set.mute }); renderLayer(); } }, set.mute ? '已靜音' : '靜音'),
        h('button.btn.small' + (set.buzz ? '.on' : ''), { type: 'button', onclick: () => { setSound({ buzz: !set.buzz }); renderLayer(); } }, set.buzz ? '震動：開' : '震動：關'),
      ),
      h('p.muted.small', 'iPhone 的靜音鍵開著時聽不到聲音；手機震動只有部分 Android 支援。'),
    );
  }

  /** 戰鬥手感 (0.20): how much the world shakes as blows land, and whether it stops a moment. */
  function feelCard() {
    const set = feelSettings();
    const choose = (patch) => {
      setFeel(patch);
      ui.feel?.reload();
      renderLayer();
    };
    return h('section.card.sound',
      h('h3', '戰鬥手感'),
      h('p.muted.small', '打中的時候畫面會頓一下、震一下，重擊與暴擊更明顯；擊倒最後一個對手時會放慢一瞬。只有畫面會動，按鈕不會。'),
      h('div.sound-row',
        h('span', '畫面震動'),
        h('div.seg', SHAKE_LEVELS.map(([id, word]) =>
          h('button.btn.small' + (set.shake === id ? '.on' : ''), { type: 'button', onclick: () => choose({ shake: id }) }, word)))),
      h('div.sound-row',
        h('span', '命中停頓'),
        h('div.seg', [['開', true], ['關', false]].map(([word, v]) =>
          h('button.btn.small' + (set.stop === v ? '.on' : ''), { type: 'button', onclick: () => choose({ stop: v }) }, word)))),
      h('p.muted.small', '系統設定了「減少動態效果」時，畫面震動預設為關。'),
    );
  }

  /** (3.0) 天傾: how dark it gets when the eye over it blinks (kept on this device; world/candle.js). Shown once you have been there. */
  function blinkCard() {
    if (!ui.s.nodes?.houmen?.visited && !ui.s.nodes?.xilu?.visited && !ui.s.vars?.tq) return null;
    const NOTE = {
      full: '燭陰白天偶爾會眨眼：先是一聲長長的嘆息，四息之後全黑，約十息。黑裡會有東西出來。',
      soft: '眨眼的時候只暗一半，看得見路。黑裡會有東西出來。',
      off: '白天不眨眼。夜裡照樣是黑的。',
    };
    return h('section.card.sound',
      h('h3', '燭陰眨眼'),
      h('p.muted.small', NOTE[blinkMode()]),
      h('div.sound-row',
        h('span', '眨眼的時候'),
        h('div.seg', BLINK_MODES.map(([id, word]) =>
          h('button.btn.small' + (blinkMode() === id ? '.on' : ''), { type: 'button', onclick: () => { chooseBlink(id); renderLayer(); } }, word)))),
    );
  }

  function exportBox() {
    const code = exportCode(ui.s);
    const ta = h('textarea.code', { id: 'export-code', readonly: true, rows: 4 }, code);
    const msg = h('span.muted.small');
    return h('div.codebox', ta,
      h('div.btn-row',
        h('button.btn.small', {
          onclick: () => {
            navigator.clipboard?.writeText(code).then(
              () => (msg.textContent = '已複製'),
              () => { ta.select(); msg.textContent = '請長按選取後複製'; },
            ) ?? (ta.select(), (msg.textContent = '請長按選取後複製'));
          },
        }, '複製'),
        msg,
      ));
  }

  function importBox(done) {
    const ta = h('textarea.code', { id: 'import-code', rows: 4, placeholder: '貼上存檔碼（YJSX1: 開頭）' });
    const msg = h('p.muted.small');
    return h('div.codebox', ta,
      h('div.btn-row',
        h('button.btn.small', {
          onclick: () => {
            try {
              const s = importCode(ta.value);
              adopt(s);
              persist();
              done?.();
              render();
            } catch {
              msg.textContent = '這不是有效的存檔碼。請確認整段都複製到了。';
            }
          },
        }, '匯入'),
      ), msg);
  }

  // ── events ──
  /** A painted scene for the event, if one has been put in its slot. */
  function eventPicture(pend) {
    const img = pend.id && asset(`event/${pend.id}`);
    if (!img) return null;
    return h('img.event-pic', { src: img.src, alt: '' });
  }

  /** (3.0.4) Whoever is speaking, standing beside the card (ui/talk.js), if anyone is. */
  function withWho(sheet, key) {
    let who = null;
    try {
      who = talk.beside(ui.s, ui.s.pending, key);
    } catch (e) {
      console.warn('no portrait', e); // (the words are what matters: they are shown whatever happens)
    }
    return who ? h('div.talk', who, h('div.talk-card', talk.name.textContent ? talk.name : null, sheet)) : sheet;
  }

  /** (3.0.6) Who stands beside a page of the menu, in what room it leaves: you, beside your own; whoever keeps it, beside a shop. */
  function attendant(sheet) {
    const s = ui.s;
    try {
      const shop = sheet === 'bag' || sheet === 'shop' ? A.shopIdHere(s) : null;
      const sp = shop ? keeperOf(s, shop) || 'you' : ['bag', 'shop', 'cult', 'rest', 'home', 'alchemy', 'draw'].includes(sheet) ? 'you' : null;
      const el = talk.attend(s, sp, `sheet:${sheet}`);
      if (!el) return null;
      return h('div.attend' + (sp === 'you' && (sheet === 'bag' || sheet === 'shop') ? '.low' : ''), el);
    } catch (e) {
      console.warn('no portrait', e);
      return null;
    }
  }

  function talkMode() {
    try {
      return localStorage.getItem('yijie-talk') || 'move';
    } catch {
      return 'move';
    }
  }

  function setTalkMode(m) {
    try {
      localStorage.setItem('yijie-talk', m);
    } catch {
      /* private mode */
    }
    talk.again();
    renderLayer();
  }

  function eventSheet() {
    const s = ui.s;
    const pend = s.pending;
    const pre = pend.pre;
    const preBits = [];
    if (pre?.days) preBits.push(`經過 ${fmtDuration(pre.days)}`);
    if (pre?.xw) preBits.push(`修為 +${pre.xw}`);
    // the story on the left (it scrolls); what you can do about it on the right, under the thumb
    const sheet = h('div.sheet.event-sheet', { role: 'dialog', 'aria-label': pend.title },
      h('div.ev-main',
        eventPicture(pend),
        h('h2.sheet-title', pend.title),
        preBits.length ? h('p.pre', preBits.join('・')) : null,
        pre?.stageUps?.length ? h('p.pre.good', `境界提升：${pre.stageUps.join('、')}`) : null,
        systemLines(pre?.toasts),
        h('div.story', paragraphs(pend.text)),
        pend.notice ? chipList(pend.chips) : chipList(pend.enterChips),
        systemLines(pend.toasts),
        !pend.notice && pend.result ? resultBlock(pend.result) : null,
      ),
      h('div.ev-side',
        pend.notice ? h('button.btn.primary.wide', { onclick: () => act(continueEvent) }, pend.ok || '繼續') : null,
        !pend.notice && !pend.result
          ? h('div.choices', pend.choices.map((c) =>
              h('button.choice', { disabled: !!c.disabled, onclick: () => { SND.ui.choose(); act((x) => takeChoice(x, c.i)); } },
                h('span.ctext', c.text),
                c.disabled ? h('span.why', c.disabled) : null,
                c.fight ? h('span.hint.fight', '戰') : null,
                c.hint ? h('span.hint.' + c.hint.kind, c.hint.label) : null,
                c.hint?.over ? h('span.hint.bad', c.hint.over) : null,
                c.hint?.karma ? h('span.hint.karma', '因果') : null,
              )))
          : null,
        !pend.notice && pend.result ? h('button.btn.primary.wide', { onclick: () => act(continueEvent) }, pend.result.died ? '……' : '繼續') : null,
      ),
    );
    requestAnimationFrame(() => {
      const r = sheet.querySelector('.result');
      if (r) r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    return sheet;
  }

  function resultBlock(r) {
    return h('div.result',
      r.check?.fight ? h('p.check.' + (r.check.ok ? 'ok' : 'fail'), { win: '戰鬥：勝', lose: '戰鬥：敗', flee: '戰鬥：脫身' }[r.check.fight])
        : r.check ? h('p.check.' + (r.check.ok ? 'ok' : 'fail'), `${r.check.kind}檢定 ${r.check.ok ? '成功' : '失敗'}（${Math.round(r.check.p * 100)}%）`) : null,
      r.text ? h('div.story', paragraphs(r.text)) : null,
      chipList(r.chips),
      systemLines(r.toasts),
    );
  }

  function deathScreen() {
    const s = ui.s;
    const sum = A.lifeSummary(s);
    return h('div.death',
      h('div.death-inner',
        h('h2', '身死道消'),
        h('p.epitaph', `${sum.name}，享年 ${sum.age} 歲，止步${sum.realm}。`),
        h('p.muted', `死因：${sum.cause}`),
        h('ul.loglist.long', s.log.slice(0, 12).map((l) => h('li', h('time', fmtDate(l.day, { withDay: false })), l.text))),
        h('p.muted.small', '叮——宿主生命體徵消失。正在搜尋新的綁定對象……'),
        h('button.btn.primary.wide', { onclick: reincarnate }, '輪迴轉世'),
      ),
    );
  }

  /** 第一章 完: what became of you, and of those you knew; then over to 中州 (1.0: the boat puts in at 鶴歸渡), or back to where you were (seen again from 生平). */
  function endingScreen() {
    const s = ui.s;
    const me = END.chapterSelf(s);
    const sys = END.chapterSystem(s);
    const going = s.world?.cross === 'crane_ferry';
    return h('div.death.ending',
      h('div.death-inner',
        h('p.muted.small', '第一章'),
        h('h2', '東荒'),
        h('p.ending-seal', '完'),
        h('p.epitaph', me.line),
        h('p.muted', me.more),
        h('ul.fates', END.chapterFates(s).map(([who, line]) => h('li', h('b', who), h('span', line)))),
        h('p.small', sys.line),
        h('p.small.muted', sys.truth),
        h('p.ending-next', '天元三千零二十二年，月亮會變紅。'),
        // (1.0) the first time, the boat is still on the river: it puts in at 鶴歸渡 once this is closed
        going
          ? h('p.muted.small', '第二章「中州」。對岸的城池與劍光，在等你。想回東荒的時候，鶴歸渡的老船夫隨時載你回去。')
          : h('p.muted.small', '第二章「中州」。白鶴渡與鶴歸渡之間，老船夫隨時載你來回。'),
        h('button.btn.primary.wide', { onclick: () => act((x) => { delete x.flags.chapter1_ending; }) }, going ? '踏上中州' : `回到${MAPS[s.world?.map || 'donghuang']?.name || '東荒'}`),
      ),
    );
  }

  /** (1.3) 第二章 完: you, those you knew after the night and the peak, the system; the last line, as the finger was left. The world goes on after. */
  function ending2Screen() {
    const s = ui.s;
    const me = END.chapter2Self(s);
    const sys = END.chapterSystem(s);
    return h('div.death.ending',
      h('div.death-inner',
        h('p.muted.small', '第二章'),
        h('h2', '中州'),
        h('p.ending-seal', '完'),
        h('p.epitaph', me.line),
        h('p.muted', me.more),
        h('ul.fates', END.chapter2Fates(s).map(([who, line]) => h('li', h('b', who), h('span', line)))),
        h('p.small', sys.line),
        h('p.small.muted', sys.truth),
        h('p.ending-next', END.chapter2Next(s)),
        h('p.muted.small', '世界照樣往前走。第九頁天機殘頁，還在某個地方。'),
        h('button.btn.primary.wide', { onclick: () => act((x) => { delete x.flags.chapter2_ending; }) }, `回到${MAPS[s.world?.map || 'donghuang']?.name || '東荒'}`),
      ),
    );
  }

  /**
   * (2.3) 第三章 完: you and your page, those you knew, 玄微; the last lines, as your page ended and the finger was
   * left. The world goes on after (up at his pier — the boat puts in once this is closed — or on the rim).
   */
  function ending3Screen() {
    const s = ui.s;
    const me = END.chapter3Self(s);
    const sys = END.chapter3System(s);
    const to = (s.world?.cross && CROSSINGS[s.world.cross]?.to) || s.world?.map || 'donghuang';
    return h('div.death.ending.ending3',
      h('div.death-inner',
        h('p.muted.small', '第三章'),
        h('h2', '無盡海'),
        h('p.ending-seal', '完'),
        h('p.epitaph', me.line),
        h('p.muted', me.more),
        me.page ? h('p', me.page) : null,
        h('ul.fates', END.chapter3Fates(s).map(([who, line]) => h('li', h('b', who), h('span', line)))),
        h('p.small', sys.line),
        h('p.small.muted', sys.truth),
        ...END.chapter3Next(s).map((line, i) => h(i ? 'p.ending-next' : 'p.ending-next.water', line)),
        h('p.muted.small', '世界照樣往前走。歸墟一帶、墟底，都還去得了。天上那道縫的另一頭是什麼，還沒有人知道。'),
        h('button.btn.primary.wide', { onclick: () => act((x) => { delete x.flags.chapter3_ending; }) }, `回到${MAPS[to]?.name || '東荒'}`),
      ),
    );
  }

  function reincarnate() {
    const s = ui.s;
    const old = loadMeta() || { past: [] };
    const meta = {
      sysExp: s.sys.exp,
      frags: s.sys.frags,
      past: [...(old.past || []), A.lifeSummary(s)],
      // (2.3) what you answered 玄微 each life (null: he never asked): the next life, he asks again — 「這一世」
      hates: [...(old.hates || []), s.sys.hate || null],
    };
    storeMeta(meta);
    forgetSave();
    ui.s = null;
    stopWorld();
    beginCreate(meta);
  }

  // ── the map ──
  function mapSheet() {
    const s = ui.s;
    const w = s.world;
    const thumb = worldThumb();
    const m = ui.map || (ui.map = { scale: 0.14, cx: w.x, cy: w.y, sel: null });
    if (!ui.mapOpenedAt || ui.mapOpenedAt !== s.day + w.x) {
      m.cx = w.x;
      m.cy = w.y;
      ui.mapOpenedAt = s.day + w.x;
    }
    // the map takes whatever room the sheet leaves it (sized once the sheet is laid out)
    const cv = h('canvas.bigmap', { width: 2, height: 2 });
    const box = h('div.map-view', cv);
    const info = h('div.map-info');
    const fog = fogImage(s);

    function draw() {
      const g = cv.getContext('2d');
      const k = m.scale * 2;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#f1eee6';
      g.fillRect(0, 0, cv.width, cv.height);
      g.setTransform(k, 0, 0, k, cv.width / 2 - m.cx * k, cv.height / 2 - m.cy * k);
      g.drawImage(thumb, 0, 0, WORLD_W, WORLD_H);
      g.imageSmoothingEnabled = true;
      g.drawImage(fog, 0, 0, WORLD_W, WORLD_H);
      // places you have heard of or been to
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const [id, n] of Object.entries(NODES)) {
        if (!s.nodes[id]?.known || mapOf(id) !== w.map) continue;
        const [lx, ly] = n.label || n.at || [];
        if (lx === undefined || n.kind === 'cave') continue;
        g.font = `700 ${Math.round(26 / m.scale / 2)}px 'LXGW WenKai TC', serif`;
        const label = n.name + (s.nodes[id].visited ? '' : '？');
        g.lineWidth = 6 / m.scale / 2;
        g.strokeStyle = 'rgba(241,238,230,0.9)';
        g.strokeText(label, lx, ly);
        g.fillStyle = s.nodes[id].visited ? 'rgba(35,32,27,0.95)' : 'rgba(120,60,50,0.85)';
        g.fillText(label, lx, ly);
      }
      // places you have found
      for (const p of POIS) {
        if (!p.verb || !E.poiVisible(s, p) || !isRevealed(s, p.x, p.y)) continue;
        g.fillStyle = 'rgba(35,32,27,0.8)';
        g.beginPath();
        g.arc(p.x, p.y, 3.5 / m.scale / 2, 0, Math.PI * 2);
        g.fill();
        if (m.scale > 0.22) {
          g.font = `${Math.round(18 / m.scale / 2)}px 'LXGW WenKai TC', serif`;
          g.fillStyle = 'rgba(35,32,27,0.8)';
          g.fillText(E.poiName(s, p), p.x, p.y - 16 / m.scale / 2);
        }
      }
      // where you are going
      if (m.sel) {
        g.strokeStyle = 'rgba(168,50,42,0.9)';
        g.lineWidth = 3 / m.scale / 2;
        g.beginPath();
        g.arc(m.sel[0], m.sel[1], 14 / m.scale / 2, 0, Math.PI * 2);
        g.stroke();
      }
      // you
      g.fillStyle = '#a8322a';
      g.beginPath();
      g.arc(w.x, w.y, 9 / m.scale / 2, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#f7efe1';
      g.lineWidth = 3 / m.scale / 2;
      g.stroke();
    }

    function select(x, y) {
      m.sel = [x, y];
      draw();
      clear(info);
      const region = regionIdAt(x, y);
      const known = isRevealed(s, x, y) || s.nodes[region]?.known;
      const name = known ? NODES[region]?.name || '野外' : '雲霧之中';
      const path = findPath(s, w.x, w.y, x, y);
      let len = 0;
      if (path) {
        let px = w.x;
        let py = w.y;
        for (const [qx, qy] of path) {
          len += Math.hypot(qx - px, qy - py);
          px = qx;
          py = qy;
        }
      }
      const hours = len / E.UNITS_PER_HOUR;
      put(info, 
        h('div.row-between', h('b', name), path ? h('span.muted.small', hours < 1 ? '不到一個時辰的路' : `約 ${Math.max(1, Math.round(hours / 2))} 個時辰的路`) : null),
        path
          ? h('button.btn.primary.wide', { onclick: () => { E.walkTo(s, x, y); closeSheet(); } }, E.airborne(s) ? '飛過去' : '走過去')
          : h('p.muted', '從這裡走不過去。也許還有別的路，也許沒有。'),
      );
    }

    // pan, pinch, tap
    const pts = new Map();
    let gesture = null;
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture?.(e.pointerId);
      const q = pt(e);
      pts.set(e.pointerId, q);
      const vals = [...pts.values()];
      gesture = vals.length === 2
        ? { pinch: Math.hypot(vals[0].x - vals[1].x, vals[0].y - vals[1].y), scale: m.scale }
        : { x: q.x, y: q.y, cx: m.cx, cy: m.cy, moved: false };
    });
    cv.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId) || !gesture) return;
      const q = pt(e);
      pts.set(e.pointerId, q);
      const vals = [...pts.values()];
      if (gesture.pinch && vals.length === 2) {
        m.scale = Math.max(0.06, Math.min(0.5, gesture.scale * (Math.hypot(vals[0].x - vals[1].x, vals[0].y - vals[1].y) / gesture.pinch)));
        draw();
      } else if (!gesture.pinch) {
        const dx = q.x - gesture.x;
        const dy = q.y - gesture.y;
        if (Math.hypot(dx, dy) > 6) gesture.moved = true;
        m.cx = Math.max(0, Math.min(WORLD_W, gesture.cx - dx / m.scale));
        m.cy = Math.max(0, Math.min(WORLD_H, gesture.cy - dy / m.scale));
        draw();
      }
    });
    cv.addEventListener('pointerup', (e) => {
      const g = gesture;
      pts.delete(e.pointerId);
      if (pts.size === 0) gesture = null;
      if (g && !g.pinch && !g.moved) {
        const rect = rectOf(cv);
        const q = pt(e);
        const x = m.cx + (q.x - rect.left - rect.width / 2) / m.scale;
        const y = m.cy + (q.y - rect.top - rect.height / 2) / m.scale;
        select(x, y);
      }
    });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      m.scale = Math.max(0.06, Math.min(0.5, m.scale * (e.deltaY > 0 ? 0.9 : 1.1)));
      draw();
    }, { passive: false });
    const fit = () => {
      if (!box.isConnected) return;
      const width = Math.max(120, box.clientWidth);
      const height = Math.max(120, box.clientHeight);
      cv.width = Math.round(width * 2);
      cv.height = Math.round(height * 2);
      cv.style.width = `${width}px`;
      cv.style.height = `${height}px`;
      draw();
    };
    requestAnimationFrame(fit);

    const known = Object.keys(NODES).filter((id) => s.nodes[id]?.known && NODES[id].at && id !== s.player.loc && mapOf(id) === w.map && (id !== 'hidden_cave' || s.flags.cave_found) && (id !== 'water_cave' || s.flags.falls_cave_found));
    // the ways over into the other maps you know of (from here)
    // ((2.0) a way names the landing it sets off from, if not its own key; and some are there only some of the time)
    const ways = Object.entries(CROSSINGS).filter(([key, way]) => mapOf(wayFrom(key)) === w.map && (s.nodes[wayFrom(key)]?.known || s.world.away?.[way.to]) && (!way.show || way.show(s)));
    put(info, h('p.muted.small', '拖動地圖查看，點一個地方，選「走過去」。路上遇到什麼，就是什麼。'));
    // the map wide on the left; on the right, where you picked and the places you know
    return h('div.sheet.map-sheet', { role: 'dialog', 'aria-label': '地圖' },
      h('div.sheet-head', h('h2.sheet-title', MAPS[w.map].title), h('button.btn.small.ghost', { onclick: closeSheet }, '關閉')),
      h('div.map-body',
        box,
        h('div.map-side',
          MAPS[w.map].realm ? h('p.small.map-realm', `此地適合：${MAPS[w.map].realm}`) : null,
          h('div.map-zoom',
            h('button.btn.small', { onclick: () => { m.scale = Math.min(0.5, m.scale * 1.4); draw(); } }, '＋'),
            h('button.btn.small', { onclick: () => { m.scale = Math.max(0.06, m.scale / 1.4); draw(); } }, '－'),
            h('button.btn.small', { onclick: () => { m.cx = w.x; m.cy = w.y; draw(); } }, '回到自己'),
          ),
          info,
          known.length
            ? h('div.map-places',
                h('h3', '知道的地方'),
                h('div.place-chips', known.map((id) => h('button.btn.small', { onclick: () => { m.cx = NODES[id].at[0]; m.cy = NODES[id].at[1]; select(...NODES[id].at); } }, NODES[id].name))))
            : null,
          ways.length
            ? h('div.map-places.map-ways',
                h('h3', '往別處去'),
                ways.map(([key, way]) => h('p.small', `往${MAPS[way.to].title || MAPS[way.to].name}（適合${MAPS[way.to].realm || '任何人'}）：從${NODES[wayFrom(key)].name}${WAY_BY[way.by] || '翻過去'}，${wayTime(way.hours)}。`)))
            : null,
        ),
      ),
    );
  }

  /**
   * The clouds as a small image, a pixel a cell: white where unseen. Kept until something new is seen, and drawn as
   * runs of cells, not put in as pixels (pixels put into a canvas the GPU holds wait on everything it has still to
   * draw: on a slow one, the map sheet stood frozen for seconds each time it was drawn again).
   */
  function fogImage(s) {
    const f = fogOf(s);
    if (ui.fogPic && ui.fogPicOf === f && ui.fogPicAt === f.version) return ui.fogPic;
    const c = document.createElement('canvas');
    c.width = COLS;
    c.height = ROWS;
    const g = c.getContext('2d');
    g.fillStyle = `rgba(241,238,230,${245 / 255})`;
    for (let j = 0; j < ROWS; j++) {
      const row = j * COLS;
      for (let i = 0; i < COLS; ) {
        if (f.bits[row + i]) {
          i++;
          continue;
        }
        const from = i;
        while (i < COLS && !f.bits[row + i]) i++;
        g.fillRect(from, j, i - from, 1);
      }
    }
    ui.fogPic = c;
    ui.fogPicOf = f;
    ui.fogPicAt = f.version;
    return c;
  }

  boot();
  return ui;
}
