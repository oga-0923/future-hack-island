// 記録の引きつぎ。機種変更や、ブラウザの記録が消えたときのために、ファイルに書き出して読みもどす
import { readSave, type Save } from '../save';

const APP = 'future-hack-island';
export const pack = (save: Save): string => JSON.stringify({ app: APP, save });
export function unpack(text: string): Save | null {
  try {
    const d = JSON.parse(text) as { app?: string; save?: { v?: number } } | null;
    if (d?.app !== APP || d.save?.v !== 2) return null;
    return readSave(JSON.stringify(d.save));
  } catch {
    return null;
  }
}
/** ファイルに保存する */
export function download(save: Save): void {
  const day = new Date().toLocaleDateString('sv-SE'), a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([pack(save)], { type: 'application/json' }));
  a.download = `future-hack-island-${day}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
