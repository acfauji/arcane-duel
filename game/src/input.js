// Input handling: keyboard, mouse, touch. Produces clean actions for the game loop.

import { HAND, CARD } from './config.js';

export const ACTION_PLAY_CARD = 1;
export const ACTION_ATTACK = 2;
export const ACTION_END_TURN = 4;
export const ACTION_CLICK_HERO = 8;
export const ACTION_CLICK_BOARD = 16;
export const ACTION_SELECT_HAND = 32;
export const ACTION_DESELECT = 64;

const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const END_TURN_KEYS = new Set(['KeyE', 'KeyT']);
const ESCAPE_KEYS = new Set(['Escape']);

export function createInput(canvas, game) {
  let hoverHandIndex = -1;
  let selectedHandIndex = -1;
  let selectedBoardIndex = -1;
  let hoverEndTurn = false;
  let dragState = null;
  let lastClickTime = 0;
  let clickCount = 0;

  function screenToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const offsetX = (rect.width - 1280 * scale) / 2;
    const offsetY = (rect.height - 720 * scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }

  function getHandCardBounds(index, handSize) {
    const fanCenter = 640;
    const fanY = HAND.y;
    const fanRadius = HAND.fanRadius;
    const fanAngle = HAND.fanAngle;
    const angle = fanAngle / Math.max(1, handSize - 1);
    const startAngle = -fanAngle / 2;
    const cardAngle = startAngle + index * angle;
    const radius = fanRadius;
    return {
      x: fanCenter + Math.sin(cardAngle) * radius,
      y: fanY - Math.cos(cardAngle) * radius,
      angle: cardAngle,
      width: CARD.width * 0.8,
      height: CARD.height * 0.8,
    };
  }

  function pointInRotatedRect(px, py, rect) {
    // rect.x, rect.y is the card's top-left corner before rotation
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const dx = px - rect.x - cx;
    const dy = py - rect.y - cy;
    const cos = Math.cos(-rect.angle);
    const sin = Math.sin(-rect.angle);
    const rx = dx * cos - dy * sin;
    const ry = dx * sin + dy * cos;
    return Math.abs(rx) < rect.width / 2 && Math.abs(ry) < rect.height / 2;
  }

  function updateHover(clientX, clientY) {
    const { x, y } = screenToLogical(clientX, clientY);
    const state = game.getState();

    // Check hand hover (topmost card wins: iterate back to front)
    hoverHandIndex = -1;
    if (state.player && state.player.hand) {
      const hand = state.player.hand;
      for (let i = hand.length - 1; i >= 0; i--) {
        const bounds = getHandCardBounds(i, hand.length);
        if (pointInRotatedRect(x, y, bounds)) {
          hoverHandIndex = i;
          break;
        }
      }
    }

    // Check end turn button hover
    hoverEndTurn = false;
    if (state.currentPlayer === 0 && state.phase === 'main' && !state.gameOver) {
      const btnW = 160, btnH = 50;
      const btnX = 640 - btnW / 2;
      const btnY = 312;
      if (x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH) {
        hoverEndTurn = true;
      }
    }

    // Check title/win/loss buttons
    if (state.screen === 'title' && state.titleButton) {
      const b = state.titleButton;
      state.hoverTitleButton = x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    }
    if (state.screen === 'win' && state.winButton) {
      const b = state.winButton;
      state.hoverWinButton = x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    }
    if (state.screen === 'loss' && state.lossButton) {
      const b = state.lossButton;
      state.hoverLossButton = x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    }

    game.notify();
  }

  canvas.addEventListener('mousemove', (e) => updateHover(e.clientX, e.clientY));
  canvas.addEventListener('mouseleave', () => {
    hoverHandIndex = -1;
    hoverEndTurn = false;
    if (game.getState) {
      const s = game.getState();
      s.hoverTitleButton = false;
      s.hoverWinButton = false;
      s.hoverLossButton = false;
    }
    game.notify();
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    const { x, y } = screenToLogical(e.clientX, e.clientY);
    const state = game.getState();

    // Title screen
    if (state.screen === 'title') {
      const b = { x: 640 - 150, y: 540, w: 300, h: 68 };
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        game.handleCardClick('title', 0); // Reuse for start
        return;
      }
    }

    // Win/Loss screens
    if (state.screen === 'win' || state.screen === 'loss') {
      const b = { x: 640 - 130, y: 450, w: 260, h: 56 };
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        game.handleCardClick(state.screen, 0);
        return;
      }
    }

    if (state.gameOver || state.currentPlayer !== 0 || state.phase !== 'main') return;

    // Check end turn button
    if (hoverEndTurn) {
      game.handleEndTurn();
      return;
    }

    // Check hand click
    if (hoverHandIndex >= 0) {
      game.handleCardClick('hand', hoverHandIndex);
      // Start drag
      dragState = { source: 'hand', index: hoverHandIndex, startX: x, startY: y, currentX: x, currentY: y };
      return;
    }

    // Check board slots (enemy board for targeting)
    const opponentBoard = state.opponent?.board || [];
    const boardY = 150;
    const slotStep = 125.2;
    const firstCenterX = 592.2;
    const cardW = 109;

    opponentBoard.forEach((creature, i) => {
      if (!creature) return;
      const cx = firstCenterX + i * slotStep;
      const cy = boardY + 78; // creature center
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy < 62 * 62) {
        game.handleCardClick('board', i);
      }
    });

    // Check hero click (enemy hero area)
    const heroX = 110;
    const heroY = 100;
    const heroDist = Math.hypot(x - heroX, y - heroY);
    if (heroDist < 70) {
      game.handleHeroClick(1);
    }

    // Check player board for selecting attackers
    const playerBoard = state.player?.board || [];
    const playerBoardY = 372;
    playerBoard.forEach((creature, i) => {
      if (!creature) return;
      const cx = firstCenterX + i * slotStep;
      const cy = playerBoardY + 78;
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy < 62 * 62) {
        game.handleCardClick('board', i);
      }
    });

    // Empty board click for attacking hero
    const boardCenterX = 640;
    const boardCenterY = 300;
    const distToCenter = Math.hypot(x - boardCenterX, y - boardCenterY);
    if (distToCenter < 200) {
      game.handleBoardClick(-1); // Hero attack
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    if (!dragState) return;
    const { x, y } = screenToLogical(e.clientX, e.clientY);
    dragState.currentX = x;
    dragState.currentY = y;
    game.notify();
  });

  canvas.addEventListener('mouseup', (e) => {
    if (!dragState) return;
    const { x, y } = screenToLogical(e.clientX, e.clientY);
    // Drag end handled by game
    game.handleDragEnd?.(dragState, x, y);
    dragState = null;
  });

  // Touch support
  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    canvas.dispatchEvent(new MouseEvent('mousedown', {
      clientX: touch.clientX,
      clientY: touch.clientY,
      button: 0,
    }));
    e.preventDefault();
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    canvas.dispatchEvent(new MouseEvent('mousemove', {
      clientX: touch.clientX,
      clientY: touch.clientY,
    }));
    e.preventDefault();
  }, { passive: false });

  canvas.addEventListener('touchend', (e) => {
    canvas.dispatchEvent(new MouseEvent('mouseup', {
      clientX: e.changedTouches[0].clientX,
      clientY: e.changedTouches[0].clientY,
      button: 0,
    }));
    e.preventDefault();
  }, { passive: false });

  // Keyboard
  window.addEventListener('keydown', (e) => {
    const state = game.getState();
    if (state.gameOver) {
      if (ESCAPE_KEYS.has(e.code) || CONFIRM_KEYS.has(e.code)) {
        if (state.screen === 'win' || state.screen === 'loss') {
          game.handleCardClick(state.screen, 0);
        }
      }
      return;
    }

    if (state.screen === 'title') {
      if (CONFIRM_KEYS.has(e.code)) {
        game.handleCardClick('title', 0);
      }
      return;
    }

    if (state.currentPlayer !== 0 || state.phase !== 'main') return;

    if (END_TURN_KEYS.has(e.code)) {
      game.handleEndTurn();
    } else if (ESCAPE_KEYS.has(e.code)) {
      // Deselect
      game.handleCardClick('deselect', 0);
    }
  });

  // Expose hover state for renderer
  return {
    getHoverHandIndex() { return hoverHandIndex; },
    getSelectedHandIndex() { return selectedHandIndex; },
    getHoverEndTurn() { return hoverEndTurn; },
    getDragState() { return dragState; },
    setSelectedHandIndex(v) { selectedHandIndex = v; },
    setSelectedBoardIndex(v) { selectedBoardIndex = v; },
  };
}