// プロフィールで選べるもの。自由に書く言葉はカードに入れず、ここから選ぶ形にする（個人情報や、いやな言葉がわたらないように）。
// 並び順は合言葉（engine/code.ts）が使うので、足すときは必ず後ろに足す
import type { Save } from '../save';
import { ITEMS } from './items';

/** 旗印。24×24 の線画 */
export const EMBLEMS: { name: string; d: string }[] = [
  { name: '島', d: 'M2 19h20M5 19c1-6 4-9 7-9s6 3 7 9M12 10V3l5 2-5 2' },
  { name: '星', d: 'M12 2.6l2.8 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.8 3.2 1.3-6.5L2.6 9.4l6.6-.8z' },
  { name: '波', d: 'M2 9c3.3-4 6.7-4 10 0s6.7 4 10 0M2 16c3.3-4 6.7-4 10 0s6.7 4 10 0' },
  { name: '葉', d: 'M4 20C4 9 10 4 20 4c0 10-5 16-16 16zM4 20L14 10' },
  { name: '稲妻', d: 'M13 2L5 14h6l-1 8 9-13h-6z' },
  { name: '結晶', d: 'M12 2l7 7-7 13L5 9zM5 9h14' },
  { name: '月', d: 'M19 15.5A8.5 8.5 0 018.5 5 8.5 8.5 0 1019 15.5z' },
  { name: '羅針盤', d: 'M12 2.5a9.5 9.5 0 100 19 9.5 9.5 0 000-19zM15.5 8.5l-2 5-5 2 2-5z' },
];
export const COLORS = ['#f2674a', '#3f7fd6', '#16936e', '#8b6cf0', '#d8568f', '#b97a12', '#16243a'];
export const HELLOS = ['ゆっくり見ていって！', '家の中も見てほしい！', '町のデザイン、どう？', '戦利品を見ていって！', 'まだ作りかけ！', '来てくれてうれしい！', '次は、そっちの町へ行く！', 'すみずみまで歩いてみて！'];

const phase = (s: Save) => Object.values(s.places).map((p) => p.phase);
/** 称号。遊んできたことで増える */
export const TITLES: { name: string; how: string; ok(s: Save): boolean }[] = [
  { name: '上陸したばかり', how: 'はじめから', ok: () => true },
  { name: '島の探索者', how: '5つの場所を、すべて見つける', ok: (s) => Object.keys(s.found).length >= 5 },
  { name: '仕掛けを起こした人', how: '5つの仕掛けを、すべて動かす', ok: (s) => Object.keys(s.booted).length >= 5 },
  { name: '宝箱ハンター', how: 'CLEAR を10回', ok: (s) => s.clears >= 10 },
  { name: '宝箱の達人', how: 'CLEAR を50回', ok: (s) => s.clears >= 50 },
  { name: '連鎖の使い手', how: '8連鎖を出す', ok: (s) => s.best >= 8 },
  { name: '町の建築家', how: '町に20個置く', ok: (s) => s.town.town.length > 20 },
  { name: '空間デザイナー', how: '家の中に12個置く', ok: (s) => s.town.home.length >= 12 },
  { name: 'コレクター', how: '戦利品を10個集める', ok: (s) => s.items.length >= 10 },
  { name: 'すべてを集めた人', how: '戦利品をすべて集める', ok: (s) => s.items.length >= ITEMS.length },
  { name: '島を変えた人', how: 'PHASE UP を1回', ok: (s) => phase(s).some((p) => p > 1) },
  { name: '光の柱を立てた人', how: '1つの場所を ALL CLEAR', ok: (s) => phase(s).some((p) => p > 4) },
  { name: '島を起こした人', how: 'すべての場所を ALL CLEAR', ok: (s) => phase(s).every((p) => p > 4) },
];
