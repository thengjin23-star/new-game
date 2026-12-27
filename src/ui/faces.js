// (3.0.4) Small round faces: of the people you know, on their page, and of yourself. The same painting as the half figure
// beside the talking card (art/portrait/), its head only, painted once, a few to a frame, as they come into view.

import { PAPER, paintBust } from '../art/portrait/bust.js';
import { HEADS, headAt } from '../art/portrait/gallery.js';
import { CARD, createPainting } from '../art/portrait/painting.js';
import { toneOf } from '../art/portrait/wash.js';
import { pictured } from '../art/pictures.js';

/** Of the paper, what the round shows: its middle and how far it reaches, in the paper's units. */
const ROUND = { x: 160, y: 142, r: 92 };

/**
 * faceOf(who, { size, word }): an element with who's face in it (portrait/faces.js; null: only the word, as a seal has it).
 * seal(word): what stands there until it is painted, and if it cannot be.
 */
export function createFaces({ seal }) {
  /** One painted already: who → a canvas. */
  const done = new WeakMap();
  const waiting = [];
  let raf = 0;
  let eye = null;

  /** (3.0.6) One easel for all the heads that are wanted larger than on the sheet of heads, or gone grey. */
  let easel = null;
  const large = (pic, px) => pic.grey > 0 || pic.ink || px > HEADS.size * 1.15;
  /** Their painting's head on ctx; false: it is not to be had. */
  function paintedHead(ctx, pic, px, k) {
    if (large(pic, px)) {
      easel ||= createPainting(document.createElement('div'));
      if (easel.state(pic) !== 'here') return false;
      easel.size(Math.ceil(CARD.w * k), Math.ceil(CARD.h * k));
      if (!easel.draw(pic, { t: 1 }, { shade: 0.2 })) return false;
      ctx.drawImage(easel.canvas, px / 2 - ROUND.x * k, px / 2 - ROUND.y * k);
      return true;
    }
    const at = headAt(pic.key);
    if (!sheet || !at) return false;
    ctx.drawImage(sheet, at[0], at[1], HEADS.size, HEADS.size, 0, 0, px, px);
    return true;
  }
  let sheet = null;
  /** What has to be there before this face can be painted: asked for once, and then the face is painted either way. */
  async function fetchFor(who, px) {
    if (large(who.pic, px)) await pictured(who.pic.file);
    else sheet ||= await pictured(`faces/${HEADS.file}`);
  }

  function paint(who, px) {
    const kept = done.get(who);
    if (kept && kept.width >= px) return kept;
    const cv = document.createElement('canvas');
    cv.width = cv.height = px;
    const ctx = cv.getContext('2d');
    const k = px / 2 / ROUND.r;
    const day = toneOf(12);
    ctx.fillStyle = `rgb(${day.paper.map(Math.round).join(',')})`;
    ctx.fillRect(0, 0, px, px);
    if (who.pic && paintedHead(ctx, who.pic, px, k)) {
      done.set(who, cv);
      return cv;
    }
    // (a sheet of its own: the figure puts its body down by the sheet's corner, not by the round's)
    const own = document.createElement('canvas');
    own.width = Math.ceil(PAPER.w * k);
    own.height = Math.ceil(PAPER.h * k);
    const g = own.getContext('2d');
    g.setTransform(k, 0, 0, k, PAPER.x * k, PAPER.y * k);
    paintBust(g, who, { t: 1, scale: k });
    ctx.drawImage(own, px / 2 - ROUND.x * k, px / 2 - ROUND.y * k);
    own.width = own.height = 0;
    done.set(who, cv);
    return cv;
  }

  function next() {
    raf = 0;
    const until = performance.now() + 9;
    while (waiting.length && performance.now() < until) {
      const { el, who, px, there } = waiting.shift();
      if (!el.isConnected) continue;
      if (who.pic && !there && !done.has(who)) {
        fetchFor(who, px).then(() => {
          waiting.push({ el, who, px, there: true });
          raf ||= requestAnimationFrame(next);
        });
      } else show(el, who, px);
    }
    if (waiting.length) raf = requestAnimationFrame(next);
  }

  function show(el, who, px) {
    try {
      const from = paint(who, px);
      const cv = document.createElement('canvas');
      cv.width = cv.height = px;
      cv.getContext('2d').drawImage(from, 0, 0, px, px);
      el.classList.add('on');
      el.replaceChildren(cv);
    } catch (e) {
      console.warn('no face', e);
    }
  }

  const wants = new WeakMap();
  function ask(el, who, px) {
    if (done.has(who)) return show(el, who, px);
    if (typeof IntersectionObserver === 'undefined') {
      waiting.push({ el, who, px });
    } else {
      eye ||= new IntersectionObserver((list) => {
        for (const e of list) {
          if (!e.isIntersecting) continue;
          eye.unobserve(e.target);
          const w = wants.get(e.target);
          if (w) waiting.push(w);
        }
        if (waiting.length && !raf) raf = requestAnimationFrame(next);
      }, { rootMargin: '120px' });
      wants.set(el, { el, who, px });
      eye.observe(el);
    }
    if (waiting.length && !raf) raf = requestAnimationFrame(next);
  }

  return function faceOf(who, { size = 48, word = '', cls = '' } = {}) {
    const el = document.createElement('span');
    el.className = `face${cls ? ` ${cls}` : ''}`;
    el.style.width = el.style.height = `${size}px`;
    el.append(seal(word, cls));
    if (who) ask(el, who, Math.round(size * Math.min(window.devicePixelRatio || 1, 3)));
    return el;
  };
}
