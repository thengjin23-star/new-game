// Every big table of content is one object literal, and in an object literal a key written twice is not an error —
// the later one quietly wins, and the first is lost (2.0: a new robe took an old robe's id that way). Each table's
// entries, read from its source: no id twice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/** The top-level keys of each `export const NAME = {` … `};` in a file (entries written two spaces in). */
function tables(file) {
  const out = {};
  let name = null;
  for (const line of readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').split('\n')) {
    const open = line.match(/^export const ([A-Z_]+) = \{\s*$/);
    if (open) {
      name = open[1];
      out[name] = [];
      continue;
    }
    if (name && /^\};/.test(line)) {
      name = null;
      continue;
    }
    const key = name && line.match(/^ {2}([a-z_0-9]+): /);
    if (key) out[name].push(key[1]);
  }
  return out;
}

test('no table of content has the same id twice', () => {
  for (const file of ['src/content/items.js', 'src/content/foes.js', 'src/content/moves.js', 'src/content/codex.js', 'src/content/techniques.js', 'src/world/map.js']) {
    for (const [name, keys] of Object.entries(tables(file))) {
      const seen = new Set();
      const twice = keys.filter((k) => (seen.has(k) ? true : (seen.add(k), false)));
      assert.deepEqual(twice, [], `${file} ${name}: ids written twice`);
    }
  }
});
