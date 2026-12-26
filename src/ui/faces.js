// (3.0.4) Small round faces: of the people you know, on their page, and of yourself. The same painting as the half figure
// beside the talking card (art/portrait/), its head only, painted once, a few to a frame, as they come into view.

import { PAPER, paintBust } from '../art/portrait/bust.js';
import { toneOf } from '../art/portrait/wash.js';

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
    // (a sheet of its own: the figure puts its body down by the sheet's corner, not by the round's)
    const sheet = document.createElement('canvas');
    sheet.width = Math.ceil(PAPER.w * k);
    sheet.height = Math.ceil(PAPER.h * k);
    const g = sheet.getContext('2d');
    g.setTransform(k, 0, 0, k, PAPER.x * k, PAPER.y * k);
    paintBust(g, who, { t: 1, scale: k });
    ctx.drawImage(sheet, px / 2 - ROUND.x * k, px / 2 - ROUND.y * k);
    sheet.width = sheet.height = 0;
    done.set(who, cv);
    return cv;
  }

  function next() {
    raf = 0;
    const until = performance.now() + 9;
    while (waiting.length && performance.now() < until) {
      const { el, who, px } = waiting.shift();
      if (el.isConnected) show(el, who, px);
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
