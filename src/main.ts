import './style.css';
import { Game } from './game';
import { loadModels } from './assets';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const loading = document.getElementById('loading')!;
const bar = document.getElementById('loading-bar')!;

loadModels((k) => { bar.style.width = `${Math.round(k * 100)}%`; }).then(() => {
  const game = new Game(canvas);
  game.start();
  loading.remove();
  // handy for debugging in the browser console
  (window as unknown as { game: Game }).game = game;
}).catch((e: unknown) => {
  console.error(e);
  loading.textContent = 'Could not load the game. Please close and reopen it.';
});
