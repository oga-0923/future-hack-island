// 町のカード（町の写真とQRコードを1枚にした画像）を作る・読む
import jsQR from 'jsqr';
import qrcode from 'qrcode-generator';
import { COLORS, EMBLEMS, TITLES } from '../content/profile';
import type { Me } from '../engine/social';
import { control } from '../world/control';

const FONT = '"Zen Kaku Gothic New", "Hiragino Sans", "Noto Sans JP", sans-serif';
export function card(code: string, me: Me): string {
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = 900;
  c.height = 1170;
  g.fillStyle = '#263c49';
  g.fillRect(0, 0, 900, 1170);
  control.shot?.(g, 900, 560);
  const q = qrcode(0, 'L');
  q.addData(code, 'Byte');
  q.make();
  // 白いふちを4マス分とる。1マスの大きさは整数にして、にじませない
  const n = q.getModuleCount(), k = Math.floor(550 / (n + 8)), side = (n + 8) * k, x0 = 30 + Math.floor((550 - side) / 2), y0 = 590 + Math.floor((550 - side) / 2);
  g.fillStyle = '#ffffff';
  g.fillRect(x0, y0, side, side);
  g.fillStyle = '#000000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect(x0 + (x + 4) * k, y0 + (y + 4) * k, k, k);
  g.fillStyle = '#e3c37a';
  g.font = `400 44px "Zen Antique", ${FONT}`;
  ['この町に、', '遊びに来て。'].forEach((t, i) => g.fillText(t, 606, 680 + i * 58));
  g.fillStyle = '#f7f0e0';
  g.font = `700 25px ${FONT}`;
  ['「フレンド」の', '「追加」で画像を', '読みこむと、', '町に入れる。'].forEach((t, i) => g.fillText(t, 608, 810 + i * 40));
  // 旗印と称号
  g.fillStyle = COLORS[me.color]!;
  g.beginPath();
  g.roundRect(608, 950, 44, 44, 5);
  g.fill();
  g.save();
  g.translate(615, 957);
  g.scale(1.25, 1.25);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 2.2;
  g.lineJoin = g.lineCap = 'round';
  g.stroke(new Path2D(EMBLEMS[me.emblem]!.d));
  g.restore();
  g.fillStyle = '#f7f0e0';
  g.font = `900 21px ${FONT}`;
  g.fillText(TITLES[me.title]!.name, 662, 980, 222);
  g.fillStyle = '#c9bfa6';
  g.font = `400 25px "Zen Antique", ${FONT}`;
  ['FUTURE', 'HACK ISLAND'].forEach((t, i) => g.fillText(t, 608, 1080 + i * 32));
  return c.toDataURL('image/jpeg', 0.93);
}

const load = (src: string) => new Promise<HTMLImageElement>((ok, ng) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = ng;
  i.src = src;
});
/** 画像の中のQRコードを読む。大きさを変えて何度か試す */
export async function readCard(file: Blob): Promise<string | null> {
  try {
    const src = await new Promise<string>((ok, ng) => {
      const r = new FileReader();
      r.onload = () => ok(r.result as string);
      r.onerror = ng;
      r.readAsDataURL(file);
    });
    const img = await load(src), long = Math.max(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!;
    for (const want of [1170, 1600, 800, 2200]) {
      const k = Math.min(want / long, 2);
      c.width = Math.round(img.naturalWidth * k);
      c.height = Math.round(img.naturalHeight * k);
      g.drawImage(img, 0, 0, c.width, c.height);
      const hit = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      if (hit?.data) return hit.data;
    }
  } catch {
    // 読めない画像
  }
  return null;
}

export async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    document.body.append(t);
    t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* 使えない */ }
    t.remove();
    return ok;
  }
}
