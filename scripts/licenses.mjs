// 使っているソフトウェアのライセンスを集めて、public/licenses.txt を作る（npm run licenses）
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

// 配布物にライセンス文が入っていないもの。著作権表示は配布元のもの
const OWNER = { '@react-three/fiber': 'Copyright (c) 2019-2025 Poimandres', 'qrcode-generator': 'Copyright (c) 2009 Kazuhiko Arase' };
const mit = (name) => {
  if (!OWNER[name]) throw new Error(`${name} のライセンス文がない`);
  return `MIT License\n\n${OWNER[name]}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;
};
const seen = new Map();
const add = (name) => {
  const dir = `node_modules/${name}`;
  if (seen.has(name) || !existsSync(`${dir}/package.json`) || name.startsWith('@types/')) return;
  const p = JSON.parse(readFileSync(`${dir}/package.json`, 'utf8')), f = readdirSync(dir).find((x) => /^licen[cs]e/i.test(x));
  seen.set(name, `${name} ${p.version} (${p.license ?? '?'})\n${p.homepage ?? ''}\n\n${f ? readFileSync(`${dir}/${f}`, 'utf8').trim() : mit(name)}`);
  for (const d of Object.keys(p.dependencies ?? {})) add(d);
};
for (const d of Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies)) add(d);
writeFileSync('public/licenses.txt', `FUTURE HACK ISLAND で使っているソフトウェア\n\n${[...seen.values()].join(`\n\n${'-'.repeat(70)}\n\n`)}\n\n${'-'.repeat(70)}\n\nZen Kaku Gothic New (SIL Open Font License 1.1) - Google Fonts から読みこみ\n`);
console.log([...seen.keys()].join(', '));
