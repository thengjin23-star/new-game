// (3.0.6) Painted pictures that lie beside the page, under assets/: fetched when someone wants one, kept a while. Where they
// cannot be had (the page saved by itself, no network) the game goes on with its own brushes, and nothing waits for them.

const BASE = './assets/';
/** So many are kept ready to be drawn; the rest are fetched again (from the browser's own store, as a rule). */
const KEPT = 12;
/** One that is not there is not asked for again for so long (ms)… */
const PAUSE = 60000;
/** …and when it was the way to it that failed (no network), nothing at all is asked for, for so long. */
const SHUT = 20000;

/** file → { img, state: 'wait' | 'here' | 'none', used } */
const known = new Map();
let shutUntil = 0;
let uses = 0;

const browser = () => typeof window !== 'undefined' && typeof Image !== 'undefined';
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** The page opened from the disk by itself: it may show a picture that lies beside it, but not read it. */
const onDisk = () => globalThis.location?.protocol === 'file:';
const offline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

/** (a phone's network drops one now and then: a second try, a moment later) */
async function fetched(url) {
  try {
    return await fetch(url);
  } catch (e) {
    if (offline()) throw e;
    await new Promise((r) => setTimeout(r, 350));
    return fetch(url);
  }
}

async function bring(file) {
  const img = new Image();
  if (onDisk()) {
    img.src = BASE + file;
    await img.decode();
    return img;
  }
  try {
    // (as a file of its own first: a page may read what it fetched so, and WebGL may take it)
    const res = await fetched(BASE + file);
    if (!res.ok) throw new Error(String(res.status));
    const url = URL.createObjectURL(await res.blob());
    try {
      img.src = url;
      await img.decode();
    } finally {
      URL.revokeObjectURL(url);
    }
    img.clean = true;
  } catch (e) {
    if (/^\d+$/.test(e?.message || '')) throw e;
    img.src = BASE + file;
    await img.decode();
  }
  return img;
}

/** Ask for one. Its state at once: { img, state }; the same when it is asked for again. */
export function picture(file) {
  if (!file || !browser()) return { img: null, state: 'none' };
  let p = known.get(file);
  if (!p || (p.state === 'none' && clock() > p.again)) {
    if (clock() < shutUntil) return { img: null, state: 'none' };
    p = { img: null, state: 'wait', used: 0, again: 0, since: clock() };
    known.set(file, p);
    p.done = bring(file).then((img) => {
      p.img = img;
      p.state = 'here';
      tidy();
      return img;
    }, (e) => {
      p.state = 'none';
      p.again = clock() + PAUSE;
      if (!/^\d+$/.test(e?.message || '')) {
        p.again = clock() + SHUT;
        shutUntil = p.again;
      }
      return null;
    });
  }
  p.used = ++uses;
  return p;
}

const warmed = new Set();
/** Someone may soon want this one: let it be brought near (into the browser's own store), and nothing made of it yet. */
export function warm(file) {
  if (!file || !browser() || onDisk() || warmed.has(file) || known.has(file) || clock() < shutUntil) return;
  warmed.add(file);
  fetch(BASE + file, { priority: 'low' }).then((r) => r.blob()).catch(() => {});
}

/** The same, to be waited for: the picture, or null. */
export const pictured = (file) => {
  const p = picture(file);
  return p.done ? p.done : Promise.resolve(p.img);
};

function tidy() {
  const here = [...known].filter(([, p]) => p.state === 'here');
  if (here.length <= KEPT) return;
  here.sort((a, b) => a[1].used - b[1].used);
  for (const [file] of here.slice(0, here.length - KEPT)) known.delete(file);
}

/** (for tests) */
export function forgetPictures() {
  known.clear();
  warmed.clear();
  shutUntil = 0;
}
