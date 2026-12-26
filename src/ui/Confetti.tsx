import { useEffect, useRef } from 'react';
import { useGame } from '../store';

/** 画面の紙ふぶき。n が変わるたびに1回。「演出をひかえめに」や、動きを減らす設定のときは出さない */
export function Confetti({ n, power, colors }: { n: number; power: number; colors: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const calm = useGame((s) => s.save.settings.calm);
  useEffect(() => {
    const cv = ref.current;
    if (!n || !cv || calm || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const g = cv.getContext('2d')!, w = (cv.width = innerWidth), h = (cv.height = innerHeight);
    const ps = Array.from({ length: Math.round(110 * power) }, (_, i) => {
      const side = i % 3, a = side === 0 ? -Math.PI / 2 + (Math.random() - 0.5) * 2.2 : side === 1 ? -0.9 - Math.random() * 0.5 : -Math.PI + 0.9 + Math.random() * 0.5;
      const v = (9 + Math.random() * 13) * Math.min(1.3, h / 760);
      return { x: side === 0 ? w / 2 : side === 1 ? 0 : w, y: side === 0 ? h * 0.42 : h * 0.85, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, s: 5 + Math.random() * 8, c: colors[i % colors.length]!, k: Math.random() * 0.2 + 0.05 };
    });
    let raf = 0, t = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(2.5, (now - last) / 16.7);
      last = now;
      t += dt;
      g.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.vx *= 0.985 ** dt;
        p.vy = p.vy * 0.985 ** dt + 0.26 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += p.k * dt;
        g.save();
        g.globalAlpha = Math.max(0, 1 - t / 150);
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.fillStyle = p.c;
        const w2 = p.s * 0.42, h2 = p.s * 1.2 * Math.cos(p.r * 2);
        g.fillRect(-w2 / 2, -h2 / 2, w2, h2);
        g.restore();
      }
      if (t < 150) raf = requestAnimationFrame(loop);
      else g.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [n]);
  return <canvas ref={ref} className="confetti" aria-hidden />;
}
