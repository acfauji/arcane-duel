// Game entry point: boot, loop, screenshot staging.

import { STEP, SCREEN, PHASE } from './config.js';
import { createGame } from './game.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(seed);
const renderer = createRenderer(canvas);
const input = createInput(canvas, game);

let screen = SCREEN.TITLE;
let last = performance.now();
let accumulator = 0;
const MAX_FRAME = 0.25;

function announce(message) {
  statusEl.textContent = message;
}

function handleScreenClick(screenName, index) {
  if (screenName === 'title') {
    screen = SCREEN.PLAY;
    game.beginGame();
    announce('Your turn. Play cards, attack, then press End Turn.');
  } else if (screenName === 'win' || screenName === 'loss') {
    // Restart
    window.location.reload();
  }
}

game.subscribe((state) => {
  screen = state.screen;
  if (state.screen === SCREEN.TITLE) {
    announce('Arcane Duel. Click Start Duel to begin.');
  } else if (state.screen === SCREEN.PLAY) {
    if (state.currentPlayer === 0 && state.phase === PHASE.MAIN) {
      announce(`Turn ${state.turn}. Mana: ${state.player.mana}/${state.player.maxMana}. Click a card to play, drag to target.`);
    } else if (state.currentPlayer === 1) {
      announce('Opponent\'s turn...');
    }
  } else if (state.screen === SCREEN.WIN) {
    announce('Victory! Click Play Again to restart.');
  } else if (state.screen === SCREEN.LOSS) {
    announce('Defeat. Click Try Again to restart.');
  }
});

function frame(now) {
  requestAnimationFrame(frame);

  // Screenshot mode
  if (shot) {
    const staged = game.getState();
    renderer.draw({ ...staged, hoverHandIndex: staged.overlay?.handIndex ?? -1 }, screen);
    return;
  }

  accumulator += Math.min((now - last) / 1000, MAX_FRAME);
  last = now;

  // Update animations, process game logic
  renderer.draw({ ...game.getState(), hoverHandIndex: input.getHoverHandIndex() }, screen);
}

async function runShot() {
  await stageShot(shot, game);
  // Render twice for stability
  const staged = game.getState();
  renderer.draw({ ...staged, hoverHandIndex: staged.overlay?.handIndex ?? -1 }, screen);
  await new Promise(r => requestAnimationFrame(r));
  const again = game.getState();
  renderer.draw({ ...again, hoverHandIndex: again.overlay?.handIndex ?? -1 }, screen);
  window.__shotReady = true;
}

if (shot) {
  runShot();
} else {
  announce('Arcane Duel. Click Start Duel to begin.');
  requestAnimationFrame(frame);
}

// Handle visibility change
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    last = performance.now();
  }
});

// Expose for debugging
window.__game = game;
window.__renderer = renderer;