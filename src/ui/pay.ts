// 買ったときの演出。財布からビットが流れ出て、品物に吸いこまれ、品物が飛び出す
import { useGame } from '../store';
import { play } from './sound';

const TRIP = 520;
/** left は、まだ財布に残って見えるビットの数。買うこと自体は先にすんでいるので、途中で画面を閉じても失わない */
export function pay(wallet: Element, goods: HTMLElement, price: number, left: (change: number) => void): void {
  const quiet = useGame.getState().save.settings.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pic = goods.querySelector('img, .nopic') ?? goods;
  const get = () => {
    play('open');
    const tag = document.createElement('strong');
    tag.className = 'get';
    tag.textContent = 'GET!';
    goods.append(tag);
    setTimeout(() => tag.remove(), 1100);
    if (quiet) return;
    pic.animate([{ transform: 'none' }, { transform: 'scale(.72, .6)', offset: 0.14 }, { transform: 'translateY(-26px) scale(1.42) rotate(-9deg)', offset: 0.42 }, { transform: 'translateY(-18px) scale(1.3) rotate(7deg)', offset: 0.62 }, { transform: 'none' }], { duration: 850, easing: 'cubic-bezier(.3, 1.3, .5, 1)' });
    const r = pic.getBoundingClientRect();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, d = i % 2 ? 92 : 64;
      fly(r.left + r.width / 2, r.top + r.height / 2, Math.cos(a) * d, Math.sin(a) * d, 0, 560, true);
    }
  };
  if (quiet) return get();
  // 高い品物ほど、たくさん流れる
  const n = Math.max(3, Math.min(22, Math.round(price / 6))), gap = Math.min(55, 620 / n);
  left(price);
  let paid = 0;
  for (let i = 0; i < n; i++) {
    const part = Math.round((price * (i + 1)) / n) - paid;
    paid += part;
    setTimeout(() => {
      left(-part);
      if (!goods.isConnected || !wallet.isConnected) return;
      const a = wallet.getBoundingClientRect(), b = pic.getBoundingClientRect(), x = a.left + 22, y = a.top + a.height / 2;
      fly(x, y, b.left + b.width / 2 - x + (Math.random() - 0.5) * 26, b.top + b.height / 2 - y + (Math.random() - 0.5) * 26, (i % 2 ? 1 : -1) * (30 + Math.random() * 60), TRIP, false);
      if (i % 2 === 0) setTimeout(() => {
        play('coin');
        pic.animate([{ transform: 'scale(1.14)' }, { transform: 'none' }], 110);
      }, TRIP);
    }, i * gap);
  }
  setTimeout(() => goods.isConnected && get(), (n - 1) * gap + TRIP + 60);
}
/** ビットを1つ飛ばす。side は横へのふくらみ */
function fly(x: number, y: number, dx: number, dy: number, side: number, ms: number, burst: boolean): void {
  const e = document.createElement('i');
  e.className = 'fly';
  e.style.left = `${x}px`;
  e.style.top = `${y}px`;
  document.body.append(e);
  e.animate(
    burst
      ? [{ transform: 'translate(-50%, -50%) rotate(45deg) scale(1)' }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(225deg) scale(0)` }]
      : [{ transform: 'translate(-50%, -50%) rotate(45deg) scale(.7)' }, { transform: `translate(calc(-50% + ${dx * 0.45 + side}px), calc(-50% + ${dy * 0.4 - 26}px)) rotate(200deg) scale(1.5)`, offset: 0.45 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(405deg) scale(.55)` }],
    { duration: ms, easing: burst ? 'cubic-bezier(.1, .8, .3, 1)' : 'cubic-bezier(.45, .1, .75, .9)', fill: 'forwards' },
  );
  setTimeout(() => e.remove(), ms);
}
