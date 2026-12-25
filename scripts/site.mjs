// GitHub Pages に出す形にまとめる。site/ がユーザー画面、site/dev/ が開発者画面。
// 使い方: npm run build:site
import { cpSync, readFileSync, renameSync, rmSync } from 'node:fs';

rmSync('site', { recursive: true, force: true });
cpSync('dist', 'site', { recursive: true });
for (const f of ['assets', 'icons/icon-192.png', 'licenses.txt', 'dev.html']) cpSync(`dist-dev/${f}`, `site/dev/${f}`, { recursive: true });
renameSync('site/dev/dev.html', 'site/dev/index.html');
if (/開発者画面/.test(readFileSync('site/index.html', 'utf8'))) throw new Error('ユーザー画面に、開発者画面がまざっている');
console.log('site/ = ユーザー画面、site/dev/ = 開発者画面');
