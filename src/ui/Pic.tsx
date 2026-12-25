import { freshDesign, good, houseParts, isWear, wreck } from '../content/goods';
import { useGame } from '../store';
import { picture } from '../world/model';
import { Face } from './Face';

/** 品物の絵。raw は、釣り上げたままの姿 */
export function Pic({ id, c, raw }: { id: string; c?: string; raw?: boolean }) {
  const g = good(id);
  const src = raw ? picture(`raw|${id}`, () => wreck(id)) : id === 'house' ? picture('house|new', () => houseParts({ ...freshDesign(), top: '#3f7fd6', door: '#e4573d' })) : g ? picture(`${id}|${c ?? g.tints[0]}`, () => g.parts(c ?? g.tints[0]!)) : '';
  return src ? <img src={src} alt="" width={72} height={72} draggable={false} /> : <i className="nopic" />;
}
/** 宝箱から出すときの絵。身につけるものは、自分が着けた顔で見せる */
export function Prize({ id }: { id: string }) {
  const look = useGame((s) => s.save.look);
  return isWear(id) ? <Face look={{ ...look, extra: id }} size={104} bg="#ffffff" /> : <Pic id={id} />;
}
