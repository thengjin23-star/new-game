// (3.0.4) Whoever is speaking stands beside the story's card, half a figure: who it is (world/speakers.js), what they look like
// (art/portrait/), and the picture kept moving while the card is open. One element, moved into each card as it is drawn, so
// that the same person goes on breathing from page to page and only someone new walks in.

import { h } from './dom.js';
import { pt, rectOf } from '../platform/orient.js';
import { speakerOf } from '../world/speakers.js';
import { SCENE_OF_EVENT } from '../world/scenes.js';
import { asset } from '../art/assets.js';
import { heroSitter, sitterOf } from '../art/portrait/sitters.js';
import { PAPER, paintBust } from '../art/portrait/bust.js';
import { createActor } from '../art/portrait/acting.js';
import { createPainting, lightAt } from '../art/portrait/painting.js';
import { paintWash, toneOf } from '../art/portrait/wash.js';
import { mapId } from '../world/atlas.js';
import { hashStr } from '../core/rng.js';

/** Pictures a second: at rest, and while the head turns, the lids fall or there is speaking. */
const CALM = 1000 / 13;
const LIVELY = 1000 / 30;
/** (3.0.6) …of a painting: the graphics card moves it, which costs next to nothing. */
const SMOOTH = [1000 / 24, 1000 / 45];
/** How long a painting is waited for (ms), with only the round window behind them to be seen; then the brushes stand in. */
const PATIENCE = 2500;
/** Pixels to a unit at the most: beyond it nothing more can be seen, and every one is painted each time. */
const FINEST = 2.6;

/** onBroken(): someone cannot be painted: draw the card again (it comes without them). mode(): 'move' | 'still' | 'off'; light(): whether the player has asked for a lighter picture (省電, 平面): fewer pictures a second, and coarser. */
export function createTalk({ mode = () => 'move', light = () => false, onBroken = () => {} } = {}) {
  const wash = h('canvas.talk-wash');
  const fig = h('canvas.talk-fig');
  const pic = h('div.talk-pic');
  const name = h('span.talk-name');
  const el = h('div.talk-who', { 'aria-hidden': 'true' }, wash, fig, pic);
  const painting = createPainting(pic);
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let who = null;
  let actor = null;
  let event = null; // the story being told, and who stood by its last page
  let stood = null;
  let page = '';
  let words = '';
  let stiff = false; // neither breathing nor blinking
  let place = { map: 'donghuang', tone: toneOf(12) };
  let light_ = lightAt(12);
  let easy = false;
  let asked = 0; // since when their painting is waited for; 0: it is not
  let face = ''; // 'painted', 'drawn', or '' while nobody can be seen yet
  /** Paintings that did not come in time: for the rest of this story the brushes stand in. */
  const late = new Set();
  const broken = new Set();
  let raf = 0;
  let last = 0;
  let size = '';
  let dirty = true;

  /** Fit the canvases to the room there is; true if there is any. */
  function fit() {
    const w = el.clientWidth;
    const hh = el.clientHeight;
    if (!w || !hh) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const k = Math.min(easy ? 1.7 : FINEST, (hh / PAPER.h) * dpr);
    const next = `${Math.round(PAPER.w * k)}x${Math.round(PAPER.h * k)}|${who.name}|${who.L.robe}|${place.map}|${place.tone.id}`;
    if (next === size) return true;
    size = next;
    dirty = true;
    fig.width = Math.round(PAPER.w * k);
    fig.height = Math.round(PAPER.h * k);
    // (what is behind is faint: it need not be as fine)
    const kw = Math.min(k, 2);
    wash.width = Math.round(PAPER.w * kw);
    wash.height = Math.round(PAPER.h * kw);
    paintWash(wash.getContext('2d'), wash.width, wash.height, { tint: who.L.coat || who.L.robe, seed: 1 + (hashStr(who.name || String(who.L.robe)) % 97), k: kw, ...place });
    return true;
  }

  /** Which of the two ways they are shown; '' while the painting is on its way. */
  function way(at) {
    if (!who.pic || late.has(who.pic.file)) return 'drawn';
    const st = painting.state(who.pic);
    if (st === 'here') return 'painted';
    asked ||= at;
    if (st === 'wait' && at - asked < PATIENCE) return '';
    late.add(who.pic.file);
    return 'drawn';
  }

  function appear(now) {
    if (now === face) return;
    face = now;
    dirty = true;
    el.classList.toggle('painted', now === 'painted');
    el.classList.toggle('drawn', now === 'drawn');
    // (what the painter gave them for a face is their mood and their pose: they act from there, not on top of ours)
    if (now) actor = createActor(now === 'painted' ? { still: who.still, grave: who.grave } : who, { still: stiff });
    if (now) actor.page(words, true);
  }

  function shift(p) {
    // (what is far moves the other way, a little)
    const css = el.clientHeight / PAPER.h;
    wash.style.transform = `translate(${(-p.turn.yaw * 34 * css).toFixed(1)}px, ${(-p.turn.nod * 18 * css).toFixed(1)}px)`;
    dirty = false;
  }

  function paint(p) {
    if (face === 'painted') {
      painting.size(fig.width, fig.height);
      painting.draw(who.pic, p, light_);
      return shift(p);
    }
    const ctx = fig.getContext('2d');
    const k = fig.width / PAPER.w;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, fig.width, fig.height);
    ctx.setTransform(k, 0, 0, k, PAPER.x * k, PAPER.y * k);
    paintBust(ctx, who, { ...p, scale: k });
    shift(p);
  }

  function frame(at) {
    raf = 0;
    if (!who || !el.isConnected) return;
    raf = requestAnimationFrame(frame);
    const gone = at - last;
    const [calm, lively] = face === 'painted' ? SMOOTH : [CALM, LIVELY];
    if (gone < (actor.lively ? lively : calm) * (easy ? 1.6 : 1) - 4 && !dirty) return;
    last = at;
    // (the words are what matters: someone who cannot be painted is left out, and the card stands alone)
    try {
      const how = way(at);
      if (how !== face) appear(how);
      if (!fit() || !face || (actor.frozen && !dirty)) return;
      const p = actor.step(Math.min(0.12, gone / 1000));
      actor.lively = p.busy;
      paint(p);
    } catch (e) {
      console.warn('no portrait', e);
      broken.add(who);
      who = actor = null;
      onBroken();
    }
  }

  function go() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  /** next stands there now (who may have been standing there already), beside these words. */
  function stand(s, next, said, key) {
    const fresh = next !== who;
    stiff = mode() === 'still' || reduce;
    if (fresh || !actor) {
      who = next;
      actor = createActor(who, { still: stiff });
      size = '';
      asked = 0;
      face = null; // (looked at anew in the next frame)
      el.classList.remove('painted', 'drawn');
    }
    words = said;
    if (fresh || key !== page) {
      actor.page(words, fresh);
      dirty = true;
    }
    page = key;
    place = { map: mapId(), tone: toneOf(s.tod ?? 12) };
    light_ = lightAt(s.tod ?? 12);
    easy = light();
    el.classList.toggle('enter', fresh);
    go();
    return el;
  }

  return {
    el,
    /** Their name, for the card's upper edge: only of someone whose name you know (else empty). */
    name,
    /** The element to stand beside this page's card, or null. key: the page's own name (the same page drawn again keeps still). */
    beside(s, pend, key) {
      const how = mode();
      if (how === 'off' || !pend || pend.notice || asset(`event/${pend.id}`)) {
        who = actor = null;
        return null;
      }
      if (pend.id !== event) [event, stood] = [pend.id, null];
      // (once someone stands there they stay to the end of the story, unless another speaks)
      const sp = speakerOf(s, pend, { before: stood, scene: SCENE_OF_EVENT[pend.id] }) || stood;
      const found = sitterOf(s, sp);
      const next = found && !broken.has(found) ? found : null;
      stood = next ? sp : null;
      if (!next) {
        who = actor = null;
        page = '';
        return null;
      }
      stand(s, next, pend.result?.text || pend.text || '', key);
      const n = sp.id && s.npcs?.[sp.id];
      const said = `${pend.text}${pend.result?.text || ''}`;
      name.textContent = n ? (n.met || said.includes(n.name) ? n.name : '') : sp.name && said.includes(sp.name) ? sp.name : '';
      return el;
    },
    /**
     * (3.0.6) Someone who only stands beside a page that is no story: you ('you'), beside your own; whoever keeps a shop, beside
     * their wares ({ id } or { look, key }). Null: nobody.
     */
    attend(s, sp, key) {
      event = stood = null;
      name.textContent = '';
      const found = mode() === 'off' || !sp ? null : sp === 'you' ? heroSitter(s) : sitterOf(s, sp);
      if (!found || broken.has(found)) {
        who = actor = null;
        return null;
      }
      return stand(s, found, '', key);
    },
    /** Where the reader's finger or mouse is: the one who stands there looks at it. */
    look(e) {
      if (!who || !el.isConnected) return;
      const r = rectOf(el);
      const { x, y } = pt(e);
      const k = r.height / PAPER.h;
      actor.look((x - r.left - PAPER.x * k) / (r.width * 1.6), (y - r.top - (PAPER.y + 10) * k) / (r.height * 0.8));
      go();
    },
    /** The story is over: whoever comes next comes anew. */
    end() {
      event = stood = who = actor = null;
      page = '';
      late.clear();
    },
    /** (settings changed) */
    again() {
      who = null;
      actor = null;
      size = '';
    },
  };
}
