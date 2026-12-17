import './styles.css';
import { Game } from './game/Game.js';

const app = document.querySelector('#app');
app.innerHTML = `
  <div id="game-root">
    <canvas id="game-canvas"></canvas>
    <div id="hud"></div>
  </div>
`;

async function start() {
  const game = new Game(document.querySelector('#game-canvas'), document.querySelector('#hud'));
  await game.initialize();
  game.start();
  window.touchlineGame = game;
  window.voltaGame = game;
}

start().catch((error) => {
  console.error(error);
  document.body.innerHTML = `<main class="fatal"><h1>VØLTA failed to load</h1><p>${error.message}</p></main>`;
});
