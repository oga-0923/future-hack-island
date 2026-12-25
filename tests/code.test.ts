import jsQR from 'jsqr';
import qrcode from 'qrcode-generator';
import { expect, it } from 'vitest';
import { ALL, GOODS } from '../src/content/goods';
import { ITEMS } from '../src/content/items';
import { CODE_IDS, clean, decode, encode } from '../src/engine/code';
import { freshTown, LIMIT, put, type Town } from '../src/engine/town';
import { emptySave } from '../src/save';

const s = { ...emptySave(), items: ITEMS.map((i) => i.id) };
s.places = { ...s.places, math: { ...s.places.math, phase: 4 } };
const fill = (ids: string[], own: Record<string, number>): Town => {
  let t: Town = { ...freshTown(), name: 'ひみつの町', own };
  for (const id of ids) for (const w of ['town', 'home'] as const) for (let i = 0; i < 2; i++) t = put(t, s, w, id, ((i * 7) % 11) - 5, ((i * 5) % 9) - 4)?.town ?? t;
  return t;
};
const full = fill(CODE_IDS, Object.fromEntries(['house', ...GOODS.map((g) => g.id)].map((id) => [id, 2])));
const bare = (t: Town) => [t.wall, t.floor, ...[...t.town, ...t.home].map(({ u: _, c, ...p }) => (p.id.startsWith('trophy') ? p : { ...p, c }))];

it('品物を足したら、合言葉の表にも足してある', () => expect([...CODE_IDS].sort()).toEqual(['home', 'house', ...ALL.map((g) => g.id)].sort()));
it('町も家の中も姿も、そのまま戻る。記念碑の段も分かる', () => {
  const look = { ...s.look, hair: 'curly', extra: 'crown' }, t = { ...full, wall: 4, floor: 2 }, g = decode(encode(t, look, s))!;
  expect(full.town.length + full.home.length).toBeGreaterThan(50);
  expect(bare(g.town)).toEqual(bare(t));
  expect(g.look).toEqual(look);
  expect([...g.town.town, ...g.town.home].find((p) => p.id === 'trophy-math')!.c).toBe(2);
});
it('町の名前も、呼び名も、持ちものも入らない', () => {
  const code = encode(full, s.look, s);
  expect(decode(code)!.town).toMatchObject({ name: '', own: {} });
  expect(encode({ ...full, name: 'べつの名前' }, s.look, { ...s, nickname: 'A', bits: 9 } as typeof s)).toBe(code);
});
it('文の中や、改行で切れた合言葉も読める。写しまちがいと、でたらめは読まない', () => {
  const code = encode(full, s.look, s);
  expect(decode(`見てね\n${code.slice(0, 40)}\n${code.slice(40)}\n`)).not.toBeNull();
  expect(clean(`見て ${code}`)).toBe(code);
  expect(clean(`${code}\nthanks see you`)).toBe(code);
  for (let i = 5; i < code.length; i += 3) expect(decode(code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1)), String(i)).toBeNull();
  for (const x of ['', 'FHI1.', 'こんにちは', 'FHI1.AAAAAAAAAAAA', code.slice(0, -9)]) expect(decode(x)).toBeNull();
});
it('はじめに作った形の合言葉が、これからも読める', () => {
  const g = decode('FHI1.AIAAAYBY4AAACBmpgYtTABJuYAXt');
  expect([g?.town.town.map((p) => p.id), g?.town.home.map((p) => p.id)]).toEqual([['home', 'tree', 'whale'], ['bed']]);
});
it('いっぱいに置いた町でも、QRコードに入り、画像から読み戻せる', () => {
  let t: Town = { ...freshTown(), own: { path: 200, chair: 60 } };
  for (let i = 0; i < LIMIT.town - 1; i++) t = put(t, s, 'town', 'path', 0, 0)!.town;
  for (let i = 0; i < LIMIT.home; i++) t = put(t, s, 'home', 'chair', 0, 0)!.town;
  const code = encode(t, s.look, s), q = qrcode(0, 'L');
  q.addData(code, 'Byte');
  q.make();
  const n = q.getModuleCount(), k = 4, size = (n + 8) * k, px = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const a = Math.floor(x / k) - 4, b = Math.floor(y / k) - 4;
    if (a >= 0 && b >= 0 && a < n && b < n && q.isDark(b, a)) px.fill(0, (y * size + x) * 4, (y * size + x) * 4 + 3);
  }
  expect(jsQR(px, size, size)?.data).toBe(code);
  expect(code.length).toBeLessThan(800);
});
it('はじめの町の合言葉は短い', () => { const c = encode(freshTown(), emptySave().look, emptySave()); expect(c.length).toBeLessThan(30); });
