import { useEffect, useRef, useState } from 'react';
import { control } from '../world/control';

const R = 46;
export function Joystick() {
  const [k, setK] = useState<[number, number]>([0, 0]);
  const id = useRef<number | null>(null);
  const base = useRef<HTMLDivElement>(null);
  const set = (x: number, y: number) => {
    const d = Math.hypot(x, y), c = d > R ? R / d : 1;
    setK([x * c, y * c]);
    const dead = d < 8;
    control.joy = { x: dead ? 0 : (x * c) / R, y: dead ? 0 : (y * c) / R };
  };
  useEffect(() => () => { control.joy = { x: 0, y: 0 }; }, []);
  const move = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId) return;
    const r = base.current!.getBoundingClientRect();
    set(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
  };
  const end = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId) return;
    id.current = null;
    set(0, 0);
  };
  return (
    <div ref={base} className="joy" aria-hidden onPointerDown={(e) => { id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      <i style={{ transform: `translate(${k[0]}px, ${k[1]}px)` }} />
    </div>
  );
}
