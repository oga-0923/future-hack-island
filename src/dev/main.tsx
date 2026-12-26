import { createRoot } from 'react-dom/client';
import '../ui/style.css';
import '../ui/finish.css';
import './dev.css';
import { Game } from './Game';
import { Desk } from './Desk';

// ?game は、パソコンで大きさを変えて見るための、中の窓（iframe）
createRoot(document.getElementById('root')!).render(new URLSearchParams(location.search).has('game') ? <Game /> : <Desk />);
