import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { Safe } from './ui/Safe';
import './ui/style.css';
import './ui/finish.css';

createRoot(document.getElementById('root')!).render(<Safe><App /></Safe>);
// 公開版では、一度開いたあと電波がなくても遊べるようにする
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:') void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
