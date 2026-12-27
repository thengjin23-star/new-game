// Every name used in the source is one that is there: declared, imported, or the browser's own. (A page that only a late save
// opens can lie broken for a long time: 人物 with somebody gone in it asked for a dateOf that nobody had imported.)
// esbuild knows which names nobody declared: `define` puts a word of ours in place of those, and of no others. So it is given
// every word there is in a file, and those that come back marked were taken from outside.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** What the language and the browser have of their own, as far as the game asks for it. */
const THEIRS = new Set(`
  Array ArrayBuffer Boolean Date Error Float32Array Float64Array Infinity Int8Array Int16Array Int32Array Intl JSON Map Math NaN
  Number Object Promise Proxy Reflect RegExp Set String Symbol TypeError Uint16Array Uint32Array Uint8Array Uint8ClampedArray
  WeakMap WeakSet decodeURIComponent encodeURIComponent globalThis isFinite isNaN parseFloat parseInt queueMicrotask
  structuredClone undefined
  AbortController Audio AudioContext Blob CustomEvent Event File FileReader FontFace HTMLElement Image ImageData
  IntersectionObserver Node OffscreenCanvas Path2D PointerEvent Request ResizeObserver Response TextDecoder TextEncoder URL
  URLSearchParams
  addEventListener atob btoa caches cancelAnimationFrame clearInterval clearTimeout clients confirm console createImageBitmap
  crypto devicePixelRatio document fetch getComputedStyle indexedDB innerHeight innerWidth localStorage location matchMedia
  navigator performance removeEventListener requestAnimationFrame requestIdleCallback self sessionStorage setInterval setTimeout
  window
`.trim().split(/\s+/));
/** Words that can never be a name. */
const NEVER = new Set(`
  arguments async await break case catch class const continue debugger default delete do else enum export extends false finally for
  from function get if import in instanceof let new null of return set static super switch this throw true try typeof var void
  while with yield
`.trim().split(/\s+/));

const files = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  if (statSync(p).isDirectory()) return f === 'vendor' ? [] : files(p);
  return p.endsWith('.js') ? [p] : [];
});

/** The names a file uses and does not declare. */
function strangers(source) {
  const define = {};
  for (const w of source.match(/[\p{ID_Start}$_][\p{ID_Continue}$]*/gu) || []) if (!NEVER.has(w)) define[w] = `"@@${w}@@"`;
  const { code } = transformSync(source, { loader: 'js', format: 'esm', target: 'es2022', charset: 'utf8', define, logLevel: 'silent' });
  return [...new Set([...code.matchAll(/"@@(.+?)@@"/g)].map((m) => m[1]))].sort();
}

test('no name is used that nobody declared', () => {
  const seen = new Set();
  const wrong = [];
  for (const f of [...files(join(ROOT, 'src')), join(ROOT, 'sw.js')]) {
    for (const n of strangers(readFileSync(f, 'utf8'))) {
      seen.add(n);
      if (!THEIRS.has(n)) wrong.push(`${relative(ROOT, f)}: ${n}`);
    }
  }
  assert.ok(seen.has('document') && seen.has('Math'), 'it does look');
  assert.deepEqual(wrong, []);
});

test('…and it would be seen', () => {
  assert.deepEqual(strangers(`import { a } from './b.js';
    const o = { long: 1, method(x) { return x.longer / 2; } };
    export const f = (x) => a(x) + dateOf(x).year + o.method(x) + \`\${[1].map((one) => one + other)}\`;`), ['dateOf', 'other']);
});
