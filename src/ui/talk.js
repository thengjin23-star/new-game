// (3.0.4) Whoever is speaking stands beside the story's card, half a figure: who it is (world/speakers.js), what they look like
// (art/portrait/), and the picture kept moving while the card is open. One element, moved into each card as it is drawn, so
// that the same person goes on breathing from page to page and only someone new walks in.

import { h } from './dom.js';
import { pt, rectOf } from '../platform/orient.js';
import { speakerOf } from '../world/speakers.js';
import { SCENE_OF_EVENT } from '../world/scenes.js';
import { asset } from '../art/assets.js';
import { sitterOf } from '../art/portrait/sitters.js';
import { PAPER, paintBust } from '../art/portrait/bust.js';
import { createActor } from '../art/portrait/acting.js';
import { paintWash, toneOf } from '../art/portrait/wash.js';
import { mapId } from '../world/atlas.js';
import { hashStr } from '../core/rng.js';

/** Pictures a second: at rest, and while the head turns, the lids fall or there is speaking. */
const CALM = 1000 / 13;
const LIVELY = 1000 / 30;
/** Pixels to a unit at the most: beyond it nothing more can be seen, and every one is painted each time. */
const FINEST = 2.6;

/** mode(): 'move' | 'still' | 'off'. */
export function createTalk({ mode = () => 'move' } = {}) {
  const wash = h('canvas.talk-wash');
  const fig = h('canvas.talk-fig');
  const name = h('span.talk-name');
  const el = h('div.talk-who', { 'aria-hidden': 'true' }, wash, fig);
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let who = null;
  let actor = null;
  let event = null; // the story being told, and who stood by its last page
  let stood = null;
  let page = '';
  let place = { map: 'donghuang', tone: toneOf(12) };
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
    const k = Math.min(FINEST, (hh / PAPER.h) * dpr);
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

  function paint(p) {
    const ctx = fig.getContext('2d');
    const k = fig.width / PAPER.w;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, fig.width, fig.height);
    ctx.setTransform(k, 0, 0, k, PAPER.x * k, PAPER.y * k);
    paintBust(ctx, who, { ...p, scale: k });
    // (what is far moves the other way, a little)
    const css = el.clientHeight / PAPER.h;
    wash.style.transform = `translate(${(-p.turn.yaw * 34 * css).toFixed(1)}px, ${(-p.turn.nod * 18 * css).toFixed(1)}px)`;
    dirty = false;
  }

  function frame(at) {
    raf = 0;
    if (!who || !el.isConnected) return;
    raf = requestAnimationFrame(frame);
    const gone = at - last;
    if (gone < (actor.lively ? LIVELY : CALM) - 4 && !dirty) return;
    if (!fit()) return;
    if (actor.frozen && !dirty) return;
    last = at;
    const p = actor.step(Math.min(0.12, gone / 1000));
    actor.lively = p.busy;
    paint(p);
  }

  function go() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  return {
    el,
    /** Their name, for the card's upper edge: only of someone whose name you know (else empty). */
    name,
    /** The element to stand beside this page's card, or null. key: the page's own name (the same page drawn again keeps still). */
    beside(s, pend, key) {
      const how = mode();
      if (how === 'off' || !pend || pend.notice || asset(`event/${pend.id}`)) {
        if (!pend || pend.notice) event = stood = null;
        who = null;
        return null;
      }
      if (pend.id !== event) [event, stood] = [pend.id, null];
      // (once someone stands there they stay to the end of the story, unless another speaks)
      const sp = speakerOf(s, pend, { before: stood, scene: SCENE_OF_EVENT[pend.id] }) || stood;
      const next = sitterOf(s, sp);
      stood = next ? sp : null;
      if (!next) {
        who = null;
        page = '';
        return null;
      }
      const fresh = next !== who;
      if (fresh || !actor) {
        who = next;
        actor = createActor(who, { still: how === 'still' || reduce });
        size = '';
      }
      const words = pend.result?.text || pend.text || '';
      if (fresh || key !== page) {
        actor.page(words, fresh);
        dirty = true;
      }
      page = key;
      place = { map: mapId(), tone: toneOf(s.tod ?? 12) };
      const n = sp.id && s.npcs?.[sp.id];
      name.textContent = n && (n.met || `${pend.text}${pend.result?.text || ''}`.includes(n.name)) ? n.name : '';
      el.classList.toggle('enter', fresh);
      go();
      return el;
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
    /** (settings changed) */
    again() {
      who = null;
      actor = null;
      size = '';
    },
  };
}
