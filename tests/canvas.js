// A canvas for tests: it paints nothing, but refuses what a browser's would refuse (a radius below nothing, a gradient
// that is no gradient, a picture that is none), so that whatever is drawn with it could be drawn on a real one.

const finite = (what, list) => {
  for (const v of list) if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${what}: ${v} is no number`);
};
const COLOUR = /^(#[0-9a-f]{3,8}|[a-z]+|(rgb|hsl)a?\(\s*-?[\d.]+(e-?\d+)?%?(\s*,\s*-?[\d.]+(e-?\d+)?%?){2,3}\s*\))$/i;
const colour = (c) => {
  if (typeof c === 'string' && !COLOUR.test(c)) throw new SyntaxError(`${c} is no colour`);
};
const gradient = () => ({
  addColorStop(at, c) {
    finite('addColorStop', [at]);
    if (at < 0 || at > 1) throw new RangeError(`a colour stop at ${at}`);
    colour(c);
  },
});

export function fakeContext(canvas = { width: 300, height: 150 }) {
  let depth = 0;
  const own = {
    canvas,
    globalAlpha: 1,
    measureText: (t) => ({ width: String(t).length * 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
    createLinearGradient: (...a) => (finite('createLinearGradient', a), gradient()),
    createRadialGradient: (...a) => {
      finite('createRadialGradient', a);
      if (a[2] < 0 || a[5] < 0) throw new RangeError(`createRadialGradient: a radius of ${Math.min(a[2], a[5])}`);
      return gradient();
    },
    createConicGradient: (...a) => (finite('createConicGradient', a), gradient()),
    createPattern: () => ({ setTransform() {} }),
    getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    arc(x, y, r) {
      if (Number.isFinite(r) && r < 0) throw new RangeError(`arc: a radius of ${r}`);
    },
    ellipse(x, y, rx, ry) {
      if (rx < 0 || ry < 0) throw new RangeError(`ellipse: a radius of ${Math.min(rx, ry)}`);
    },
    arcTo(a, b, c, d, r) {
      if (r < 0) throw new RangeError(`arcTo: a radius of ${r}`);
    },
    drawImage(pic, ...at) {
      if (!pic || typeof pic !== 'object') throw new TypeError(`drawImage: ${pic} is no picture`);
      if (pic.width === 0 || pic.height === 0) throw new RangeError('drawImage: a picture of no size');
      finite('drawImage', at);
    },
    save: () => (depth += 1),
    restore: () => (depth -= 1),
    /** (for the tests: every save has been answered by a restore) */
    get depth() {
      return depth;
    },
  };
  return new Proxy(own, {
    get: (o, k) => (k in o ? o[k] : typeof k === 'string' && /^(fillStyle|strokeStyle|font|filter|lineWidth|lineCap|lineJoin|lineDashOffset|miterLimit|shadow\w+|textAlign|textBaseline|global\w+|imageSmoothing\w+|direction)$/.test(k) ? undefined : () => {}),
    set: (o, k, v) => {
      if (k === 'fillStyle' || k === 'strokeStyle') colour(v);
      o[k] = v;
      return true;
    },
  });
}

/** Canvases can be made (a card's own sheet, a glow drawn once) while f runs. */
export function withCanvas(f) {
  const before = globalThis.document;
  const make = () => {
    const c = { width: 300, height: 150 };
    const g = fakeContext(c);
    c.getContext = () => g;
    return c;
  };
  globalThis.document = { createElement: make };
  try {
    return f();
  } finally {
    if (before === undefined) delete globalThis.document;
    else globalThis.document = before;
  }
}
