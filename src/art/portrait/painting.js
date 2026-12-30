// (3.0.6) One painting on a canvas of its own: fetched (pictures.js), then moved (stage.js). Where the page has no WebGL, or the
// painting may not be read by it, it is shown as it was painted, only breathing.

import { picture } from '../pictures.js';
import { createStage, SHEET } from './stage.js';

/** The card's paper, in units: as in stage.js and bust.js. */
export const CARD = { w: 330, h: 372 };

/**
 * What the hour does to someone standing there: { tone, rim, from } for stage.js. By day as they were painted; at dusk the light
 * comes low and warm from one side; at night it is blue, and a lamp stands where the words are.
 */
export function lightAt(hour) {
  const h = ((hour % 24) + 24) % 24;
  const near = (at, wide) => Math.max(0, 1 - Math.abs(((h - at + 36) % 24) - 12) / wide);
  const dusk = near(18.4, 1.9);
  const dawn = near(5.8, 1.7);
  const night = h >= 19 || h < 5 ? Math.min(1, h >= 19 ? (h - 19) / 1.2 + 0.25 : (5 - h) / 1.2 + 0.1) : 0;
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  let tone = [1, 1, 1];
  tone = mix(tone, [1, 0.915, 0.8], dusk * 0.85);
  tone = mix(tone, [0.97, 0.955, 1], dawn * 0.8);
  tone = mix(tone, [0.71, 0.77, 0.93], night * 0.8);
  const warm = Math.max(dusk * 0.5, night * 0.62);
  return { tone, rim: [1, 0.72, 0.4, Math.max(warm, dawn * 0.3)], from: [night > dusk ? 3.4 : 3, night > dusk ? 0.4 : -0.8] };
}

/** box: an element to hold it. onChange(): what stands there is another canvas now (the old one was lost). */
export function createPainting(box) {
  let cv = null;
  let stage = null;
  let flat = null; // a 2D context, where there is no moving it
  let shown = ''; // the file the stage holds
  let lives = 3;

  function canvas() {
    const c = document.createElement('canvas');
    if (cv) [c.width, c.height] = [cv.width, cv.height];
    box.replaceChildren(c);
    shown = '';
    return (cv = c);
  }
  function plain() {
    stage = null;
    flat = canvas().getContext('2d');
  }
  function begin() {
    canvas();
    try {
      stage = lives-- > 0 ? createStage(cv) : null;
    } catch (e) {
      console.warn('no stage', e);
      stage = null;
    }
    if (!stage) plain();
  }

  return {
    /** 'here' as soon as it can be drawn; 'wait' while it is on its way; 'none': it is not to be had. */
    state: (pic) => (pic ? picture(pic.file).state : 'none'),
    get canvas() {
      return cv;
    },
    /** Whether it is moved, or only shown. */
    get moves() {
      return !!stage;
    },
    size(w, hh) {
      if (!cv) begin();
      if (cv.width !== w || cv.height !== hh) [cv.width, cv.height] = [w, hh];
    },
    /** p: as from acting.js; light: lightAt. */
    draw(pic, p, light = {}) {
      const { img } = picture(pic.file);
      if (!img) return false;
      if (!cv || (stage && stage.lost)) begin();
      if (stage && shown !== pic.file) {
        try {
          if (!img.clean && location.protocol === 'file:') throw new Error('not to be read');
          stage.show(img, pic);
          shown = pic.file;
        } catch {
          plain();
        }
      }
      if (stage) {
        stage.draw(p, { ...light, grey: pic.grey, dye: pic.dye, tan: pic.tan, low: pic.low, ink: pic.ink });
        return true;
      }
      const k = cv.height / CARD.h;
      const up = 1 + (p.breath || 0) * 0.004;
      flat.setTransform(1, 0, 0, 1, 0, 0);
      flat.clearRect(0, 0, cv.width, cv.height);
      flat.drawImage(img, 0, 0, img.naturalWidth, SHEET, 0, cv.height - CARD.h * k * up, CARD.w * k, CARD.h * k * up);
      return true;
    },
    clear() {
      if (stage) stage.clear();
      else flat?.clearRect(0, 0, cv.width, cv.height);
    },
  };
}
