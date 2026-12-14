import './style.css';
import { Game } from './game';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const game = new Game(canvas);
game.start();

// handy for debugging in the browser console
(window as unknown as { game: Game }).game = game;
