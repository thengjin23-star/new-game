// npm run build
//  1. precache.json — every file the service worker should keep offline
//     pictures.json — the painted portraits, which it gathers one by one afterwards (sw.js)
//  2. dist/yijie-sanxiu.html — the whole game in one page (for claude.ai); the pictures lie beside it, in dist/assets/

import { build } from 'esbuild';
import { cpSync, readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

function walk(dir) {
  const out = [];
  for (const name of readdirSync(join(root, dir))) {
    const rel = join(dir, name);
    if (statSync(join(root, rel)).isDirectory()) out.push(...walk(rel));
    else out.push(rel);
  }
  return out;
}

const files = ['index.html', 'manifest.webmanifest', 'styles/main.css', ...walk('src'), ...walk('icons'), ...walk('assets').filter((f) => !f.endsWith('.md'))]
  .filter((f) => !f.endsWith('.DS_Store'))
  .map((f) => './' + relative(root, join(root, f)).split('\\').join('/'));
// (3.0.6) five megabytes of portraits: nobody has to wait for them before the game can be had without a network
const later = (f) => f.startsWith('./assets/faces/');
writeFileSync(join(root, 'precache.json'), JSON.stringify(files.filter((f) => !later(f)), null, 1) + '\n');
writeFileSync(join(root, 'pictures.json'), JSON.stringify(files.filter(later), null, 1) + '\n');

const result = await build({
  entryPoints: [join(root, 'src/main.js')],
  bundle: true,
  format: 'iife',
  minify: true,
  target: ['es2020'],
  write: false,
  legalComments: 'none',
  // the story is written in Chinese: kept as it is (3 bytes a character), not escaped as \uXXXX (6)
  charset: 'utf8',
});
const js = result.outputFiles[0].text.replaceAll('</script', '<\\/script');
const css = readFileSync(join(root, 'styles/main.css'), 'utf8');

const page = `<title>一介散修</title>
<meta name="claude:search" content="單機的修仙角色扮演遊戲，繁體中文，水墨淡彩的立體世界。從一個資質平平的散修開始，走遍東荒、南嶺、西漠、北原、中州、無盡海與天傾，採藥、煉丹、鬥法、閉關、渡劫，遇見有自己一生的人；每個選擇都留在這一世的命數裡。手機橫著玩，存檔留在瀏覽器裡，可以匯出。">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@400;700&display=swap">
<style>
${css}
/* inside the claude.ai viewer the page root already clears the phone's safe areas */
:root { --sat: 0px; --sab: 0px; }
</style>
<div id="app"></div>
<script>window.__EMBEDDED__ = true;</script>
<script>${js}</script>
`;

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/yijie-sanxiu.html'), page);
rmSync(join(root, 'dist/assets'), { recursive: true, force: true });
for (const d of ['faces', 'title']) cpSync(join(root, 'assets', d), join(root, 'dist/assets', d), { recursive: true });
console.log(`precache.json: ${files.filter((f) => !later(f)).length} files; pictures.json: ${files.filter(later).length}`);
console.log(`dist/yijie-sanxiu.html: ${(Buffer.byteLength(page) / 1024).toFixed(0)} KB`);
