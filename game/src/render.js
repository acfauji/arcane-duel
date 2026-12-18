// Renderer: all drawing logic. Takes game state, outputs pixels. No game logic here.

import { FIELD, CARD, LANE, HAND, ANIM, ELEMENT, PALETTE, FONT, FONT_MONO, Z, SCREEN, PHASE, CARD_TYPE, MAX_MANA, BOARD_SLOTS } from './config.js';
import { ABILITY, CARD_POOL } from './cards.js';

const DPR = window.devicePixelRatio || 1;

export const SCREEN_TITLE = SCREEN.TITLE;
export const SCREEN_PLAY = SCREEN.PLAY;
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = SCREEN.LOSS;
export const SCREEN_WIN = SCREEN.WIN;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawElementSymbol(ctx, element, x, y, size) {
  const el = ELEMENT[element];
  ctx.fillStyle = el.color;
  ctx.strokeStyle = el.glow;
  ctx.lineWidth = 2;

  switch (element) {
    case 'FIRE':
      // Flame shape
      ctx.beginPath();
      ctx.moveTo(x, y + size * 0.3);
      ctx.bezierCurveTo(x - size * 0.3, y - size * 0.2, x, y - size * 0.6, x + size * 0.1, y - size * 0.8);
      ctx.bezierCurveTo(x + size * 0.3, y - size * 0.6, x + size * 0.2, y - size * 0.2, x + size * 0.4, y + size * 0.3);
      ctx.bezierCurveTo(x + size * 0.2, y + size * 0.1, x + size * 0.1, y + size * 0.3, x, y + size * 0.3);
      ctx.fill();
      break;
    case 'WATER':
      // Water drop
      ctx.beginPath();
      ctx.moveTo(x, y - size * 0.5);
      ctx.bezierCurveTo(x + size * 0.4, y - size * 0.1, x + size * 0.4, y + size * 0.3, x, y + size * 0.5);
      ctx.bezierCurveTo(x - size * 0.4, y + size * 0.3, x - size * 0.4, y - size * 0.1, x, y - size * 0.5);
      ctx.fill();
      break;
    case 'EARTH':
      // Leaf
      ctx.beginPath();
      ctx.moveTo(x, y - size * 0.4);
      ctx.bezierCurveTo(x + size * 0.3, y - size * 0.2, x + size * 0.4, y + size * 0.2, x, y + size * 0.5);
      ctx.bezierCurveTo(x - size * 0.4, y + size * 0.2, x - size * 0.3, y - size * 0.2, x, y - size * 0.4);
      ctx.fill();
      // Vein
      ctx.strokeStyle = el.border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y - size * 0.4);
      ctx.lineTo(x, y + size * 0.5);
      ctx.stroke();
      break;
    case 'AIR':
      // Swirl
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x, y - size * 0.3);
      ctx.quadraticCurveTo(x + size * 0.4, y - size * 0.3, x + size * 0.4, y);
      ctx.quadraticCurveTo(x + size * 0.4, y + size * 0.3, x, y + size * 0.3);
      ctx.quadraticCurveTo(x - size * 0.4, y + size * 0.3, x - size * 0.4, y);
      ctx.quadraticCurveTo(x - size * 0.4, y - size * 0.3, x, y - size * 0.3);
      ctx.stroke();
      break;
  }
}

function drawCardArt(ctx, card, x, y, w, h, element) {
  const el = ELEMENT[element];
  const art = card.art || {};

  // Background pattern
  ctx.fillStyle = el.bg;
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, CARD.cornerRadius - 4);
  ctx.fill();

  // Element symbol large in center
  drawElementSymbol(ctx, element, x + w / 2, y + h / 2 - 20, Math.min(w, h) * 0.35);

  // Accent details based on art
  ctx.strokeStyle = el.border;
  ctx.lineWidth = 1.5;
  if (art.shape === 'flame' || art.shape === 'imp' || art.shape === 'drake' || art.shape === 'phoenix') {
    // Fire accents
    for (let i = 0; i < 3; i++) {
      const ax = x + w * 0.2 + i * w * 0.3;
      const ay = y + h * 0.7;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + 5, ay - 15);
      ctx.lineTo(ax + 10, ay);
      ctx.stroke();
    }
  } else if (art.shape === 'drop' || art.shape === 'mage' || art.shape === 'coral' || art.shape === 'leviathan' || art.shape === 'dragon') {
    // Water bubbles
    for (let i = 0; i < 5; i++) {
      const bx = x + w * 0.15 + (i % 3) * w * 0.3;
      const by = y + h * 0.6 + Math.floor(i / 3) * h * 0.15;
      ctx.beginPath();
      ctx.arc(bx, by, 3 + (i % 2) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (art.shape === 'sapling' || art.shape === 'boar' || art.shape === 'treant' || art.shape === 'thorn' || art.shape === 'tree') {
    // Earth vines
    for (let i = 0; i < 4; i++) {
      const vx = x + 8 + i * (w - 16) / 3;
      ctx.beginPath();
      ctx.moveTo(vx, y + h - 12);
      ctx.quadraticCurveTo(vx + 5, y + h - 30, vx, y + h - 40);
      ctx.stroke();
    }
  } else if (art.shape === 'cloud' || art.shape === 'rider' || art.shape === 'golem' || art.shape === 'drake' || art.shape === 'elemental') {
    // Air swirls
    for (let i = 0; i < 3; i++) {
      const sx = x + w * 0.2 + i * w * 0.3;
      const sy = y + h * 0.65;
      ctx.beginPath();
      ctx.arc(sx, sy, 8, 0, Math.PI);
      ctx.stroke();
    }
  }

  // Type indicator (creature/spell)
  ctx.font = `bold ${Math.max(10, h * 0.05)}px ${FONT_MONO}`;
  ctx.fillStyle = el.text;
  ctx.textAlign = 'center';
  const typeText = card.type === CARD_TYPE.CREATURE ? 'CREATURE' : 'SPELL';
  ctx.fillText(typeText, x + w / 2, y + h - 12);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();
  const cachedText = new Map();

  function getFont(size, weight = 'normal') {
    const key = `${weight} ${size}px ${FONT}`;
    if (!fonts.has(key)) fonts.set(key, key);
    return fonts.get(key);
  }

  function text(key, value, x, y, size, color, align = 'center', weight = 'normal') {
    const cacheKey = `${key}:${value}:${size}:${weight}`;
    if (!cachedText.has(cacheKey)) {
      cachedText.set(cacheKey, { value, measured: null });
    }
    const cached = cachedText.get(cacheKey);
    ctx.font = getFont(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function resize() {
    const width = Math.round(window.innerWidth * DPR);
    const height = Math.round(window.innerHeight * DPR);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function applyView() {
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
  }

  function resetTransform() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function drawBackdrop() {
    resetTransform();
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, PALETTE.backdrop);
    grad.addColorStop(1, '#1a1a2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle pattern
    applyView();
    ctx.fillStyle = 'rgba(255,255,255,0.01)';
    for (let x = 0; x < FIELD.width; x += 40) {
      for (let y = 0; y < FIELD.height; y += 40) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  function drawBoard(state) {
    // Board background
    const boardGrad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    boardGrad.addColorStop(0, PALETTE.board);
    boardGrad.addColorStop(0.5, PALETTE.boardAccent);
    boardGrad.addColorStop(1, PALETTE.board);
    ctx.fillStyle = boardGrad;
    roundRect(ctx, 40, 40, FIELD.width - 80, FIELD.height - 80, 16);
    ctx.fill();

    // Center line
    ctx.strokeStyle = PALETTE.vs;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(40, FIELD.height / 2 - 20);
    ctx.lineTo(FIELD.width - 40, FIELD.height / 2 - 20);
    ctx.stroke();
    ctx.setLineDash([]);

    // VS text
    ctx.font = getFont(24, 'bold');
    ctx.fillStyle = PALETTE.vs;
    ctx.textAlign = 'center';
    ctx.fillText('VS', FIELD.width / 2 - 120, FIELD.height / 2 - 12);

    // Player areas
    drawPlayerArea(state, 0); // Human (bottom)
    drawPlayerArea(state, 1); // AI (top)
  }

  function drawPlayerArea(state, playerIndex) {
    const p = playerIndex === 0 ? state.player : state.opponent;
    const isCurrent = state.currentPlayer === playerIndex;
    const isHuman = playerIndex === 0;

    const y = isHuman ? FIELD.height - 160 : 40;
    const name = isHuman ? 'You' : 'Opponent';

    // Hero portrait frame
    const frameX = 60;
    const frameY = isHuman ? y + 20 : y;
    const frameW = 100;
    const frameH = 120;

    ctx.fillStyle = PALETTE.handBg;
    roundRect(ctx, frameX, frameY, frameW, frameH, 12);
    ctx.fill();

    // Hero portrait: an elemental sigil in a ring
    const heroEl = isHuman ? 'FIRE' : 'WATER';
    const heroName = isHuman ? 'Pyra Emberheart' : 'Nyx Tidecaller';
    const hx = frameX + frameW / 2;
    const hy = frameY + frameH / 2 - 8;
    const heroGlow = ctx.createRadialGradient(hx, hy, 4, hx, hy, 44);
    heroGlow.addColorStop(0, ELEMENT[heroEl].glow);
    heroGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = heroGlow;
    ctx.beginPath();
    ctx.arc(hx, hy, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ELEMENT[heroEl].border;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hx, hy, 34, 0, Math.PI * 2);
    ctx.stroke();
    drawElementSymbol(ctx, heroEl, hx, hy, 30);
    ctx.font = getFont(11, 'bold');
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText(heroName, hx, frameY + frameH - 8);

    // Hero border glow if current turn
    if (isCurrent && state.phase === PHASE.MAIN) {
      const pulse = (Math.sin(performance.now() / 300) + 1) / 2;
      ctx.strokeStyle = `rgba(255, 221, 68, ${0.5 + pulse * 0.5})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Hero life
    const lifeX = frameX + frameW + 20;
    const lifeY = frameY + 10;
    const lifeW = 280;
    const lifeH = 36;

    // Life bar background
    ctx.fillStyle = PALETTE.lifeEmpty;
    roundRect(ctx, lifeX, lifeY, lifeW, lifeH, lifeH / 2);
    ctx.fill();

    // Life bar fill
    const lifeRatio = Math.max(0, p.life / p.maxLife);
    const fillGrad = ctx.createLinearGradient(lifeX, 0, lifeX + lifeW, 0);
    fillGrad.addColorStop(0, PALETTE.lifeFill);
    fillGrad.addColorStop(1, '#ff8844');
    ctx.fillStyle = fillGrad;
    roundRect(ctx, lifeX, lifeY, lifeW * lifeRatio, lifeH, lifeH / 2);
    ctx.fill();

    // Life text
    ctx.font = getFont(20, 'bold');
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.fillText(`${p.life} / ${p.maxLife}`, lifeX + 12, lifeY + 24);

    // Mana crystals
    const manaX = lifeX;
    const manaY = lifeY + lifeH + 8;
    const crystalSize = 28;
    const crystalGap = 6;
    for (let i = 0; i < MAX_MANA; i++) {
      const cx = manaX + i * (crystalSize + crystalGap);
      const filled = i < p.mana;
      const maxed = i < p.maxMana;

      ctx.fillStyle = maxed ? (filled ? PALETTE.manaFill : PALETTE.manaEmpty) : PALETTE.manaEmpty;
      roundRect(ctx, cx, manaY, crystalSize, crystalSize, 6);
      ctx.fill();

      if (filled) {
        // Glow
        const pulse = (Math.sin(performance.now() / 400 + i) + 1) / 2;
        ctx.fillStyle = `rgba(136, 204, 255, ${0.3 + pulse * 0.3})`;
        roundRect(ctx, cx - 2, manaY - 2, crystalSize + 4, crystalSize + 4, 8);
        ctx.fill();
        // Re-draw crystal on top
        ctx.fillStyle = PALETTE.manaFill;
        roundRect(ctx, cx, manaY, crystalSize, crystalSize, 6);
        ctx.fill();
      }

      // Number
      ctx.font = getFont(12, 'bold');
      ctx.fillStyle = filled ? '#fff' : PALETTE.textDim;
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), cx + crystalSize / 2, manaY + crystalSize / 2 + 4);
    }

    // Name
    ctx.font = getFont(16, 'bold');
    ctx.fillStyle = isCurrent ? PALETTE.highlight : PALETTE.text;
    ctx.textAlign = 'left';
    ctx.fillText(name, lifeX, lifeY - 6);

    // Deck count
    const deckX = FIELD.width - 160;
    const deckY = isHuman ? y + 50 : y + 30;
    ctx.fillStyle = PALETTE.handBg;
    roundRect(ctx, deckX, deckY, 100, 40, 8);
    ctx.fill();
    ctx.font = getFont(16, 'bold');
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText(`Deck: ${p.deck.length}`, deckX + 50, deckY + 26);

    // End turn button (human only)
    if (isHuman && isCurrent && state.phase === PHASE.MAIN) {
      drawEndTurnButton(state);
    }
  }

  function drawEndTurnButton(state) {
    const btnW = 196;
    const btnH = 62;
    const btnX = FIELD.width / 2 - btnW / 2;
    const btnY = FIELD.height / 2 - 52;

    const hover = state.hoverEndTurn;
    const g = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
    g.addColorStop(0, hover ? '#ffe680' : '#ffd700');
    g.addColorStop(1, hover ? '#ffb300' : '#e09a00');
    ctx.fillStyle = g;
    roundRect(ctx, btnX, btnY, btnW, btnH, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 246, 200, 0.9)';
    ctx.lineWidth = 2;
    roundRect(ctx, btnX, btnY, btnW, btnH, 14);
    ctx.stroke();

    // Arrow icon
    ctx.fillStyle = '#3a2400';
    ctx.beginPath();
    ctx.moveTo(btnX + btnW / 2 - 34, btnY + btnH / 2 - 13);
    ctx.lineTo(btnX + btnW / 2 - 12, btnY + btnH / 2);
    ctx.lineTo(btnX + btnW / 2 - 34, btnY + btnH / 2 + 13);
    ctx.closePath();
    ctx.fill();

    ctx.font = getFont(20, 'bold');
    ctx.fillStyle = '#3a2400';
    ctx.textAlign = 'center';
    ctx.fillText('End Turn', btnX + btnW / 2 + 10, btnY + btnH / 2 + 7);
  }

  function drawCreature(creature, x, y, isPlayer, isSelected, isHovered, exhausted, frozen) {
    const w = CARD.width;
    const h = CARD.height;
    const el = ELEMENT[creature.element];

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(ctx, x + 4, y + 6, w, h, CARD.cornerRadius);
    ctx.fill();

    // Card background
    const bgGrad = ctx.createLinearGradient(x, y, x, y + h);
    bgGrad.addColorStop(0, el.bg);
    bgGrad.addColorStop(1, el.border);
    ctx.fillStyle = bgGrad;
    roundRect(ctx, x, y, w, h, CARD.cornerRadius);
    ctx.fill();

    // Border
    ctx.strokeStyle = isSelected ? PALETTE.highlight : (isHovered ? el.glow : el.border);
    ctx.lineWidth = isSelected ? 3 : (isHovered ? 2.5 : 2);
    ctx.stroke();

    // Exhausted overlay
    if (exhausted) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      roundRect(ctx, x, y, w, h, CARD.cornerRadius);
      ctx.fill();
      // Zzz
      ctx.font = getFont(24);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.textAlign = 'center';
      ctx.fillText('Zzz', x + w / 2, y + h / 2);
    }

    // Frozen indicator
    if (frozen) {
      ctx.fillStyle = 'rgba(68, 170, 255, 0.4)';
      roundRect(ctx, x, y, w, h, CARD.cornerRadius);
      ctx.fill();
      drawElementSymbol(ctx, 'WATER', x + w / 2, y + h / 2, 30);
    }

    // Mana cost
    const gemSize = CARD.manaGemSize;
    const gemX = x + 10;
    const gemY = y + 10;
    ctx.fillStyle = PALETTE.manaFill;
    ctx.beginPath();
    ctx.moveTo(gemX + gemSize / 2, gemY);
    ctx.lineTo(gemX + gemSize, gemY + gemSize / 2);
    ctx.lineTo(gemX + gemSize / 2, gemY + gemSize);
    ctx.lineTo(gemX, gemY + gemSize / 2);
    ctx.closePath();
    ctx.fill();
    ctx.font = getFont(14, 'bold');
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(String(creature.cost), gemX + gemSize / 2, gemY + gemSize / 2 + 5);

    // Element symbol
    drawElementSymbol(ctx, creature.element, x + w - 24, y + 20, 18);

    // Card name
    ctx.font = getFont(13, 'bold');
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(creature.name, x + w / 2, y + 48);

    // Card art
    drawCardArt(ctx, creature, x + 8, y + 56, w - 16, h - 100, creature.element);

    // Stats box
    const statY = y + h - 38;
    const statH = 32;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, x + 4, statY, w - 8, statH, 6);
    ctx.fill();

    // Attack badge
    ctx.fillStyle = '#a02020';
    ctx.beginPath();
    ctx.arc(x + 22, statY + statH / 2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = getFont(18, 'bold');
    ctx.fillStyle = '#ffd9d9';
    ctx.textAlign = 'center';
    ctx.fillText(String(creature.attack), x + 22, statY + statH / 2 + 6);

    // Health badge
    ctx.fillStyle = '#1d7a3a';
    ctx.beginPath();
    ctx.arc(x + w - 22, statY + statH / 2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = getFont(18, 'bold');
    ctx.fillStyle = '#d9ffe6';
    ctx.fillText(String(creature.health), x + w - 22, statY + statH / 2 + 6);

    // Keywords
    const keywords = [];
    if (creature._taunt) keywords.push('Guard');
    if (creature._charge) keywords.push('Rush');
    if (creature._divineShield) keywords.push('Ward');
    if (creature._windfury) keywords.push('Twin Strike');
    if (creature._poisonous) keywords.push('Venom');
    if (creature._lifesteal) keywords.push('Leech');

    if (keywords.length > 0) {
      ctx.font = getFont(10, 'bold');
      ctx.fillStyle = PALETTE.highlight;
      ctx.textAlign = 'center';
      ctx.fillText(keywords.join(' · '), x + w / 2, statY - 5);
    }
  }

  // ---- Battlefield rows and the opponent's hidden hand ----
  const BOARD_SCALE = 0.78;

  function boardSlotX(index) {
    const w = CARD.width * BOARD_SCALE;
    const gap = 16;
    const total = BOARD_SLOTS * w + (BOARD_SLOTS - 1) * gap;
    const start = (FIELD.width - total) / 2 + 140;
    return start + index * (w + gap);
  }

  function drawBoardCreatures(state) {
    drawCreatureRow(state, 1, 150); // opponent row, top
    drawCreatureRow(state, 0, 372); // player row, bottom
  }

  function drawCreatureRow(state, side, y) {
    const p = side === 0 ? state.player : state.opponent;
    const sel = state.selectedCard && state.selectedCard.source === 'board' ? state.selectedCard : null;
    const w = CARD.width * BOARD_SCALE;
    const h = CARD.height * BOARD_SCALE;
    for (let i = 0; i < BOARD_SLOTS; i++) {
      const x = boardSlotX(i);
      const creature = p.board[i];
      if (!creature) {
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 7]);
        roundRect(ctx, x, y, w, h, 8);
        ctx.stroke();
        ctx.setLineDash([]);
        continue;
      }
      const selected = !!(sel && side === 0 && sel.index === i);
      const targetable = !!(sel && side === 1);
      if (targetable) {
        ctx.strokeStyle = 'rgba(255,80,80,0.9)';
        ctx.lineWidth = 3;
        roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 10);
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(BOARD_SCALE, BOARD_SCALE);
      drawCreature(creature, 0, 0, side === 0, selected, targetable, !!creature._exhausted, !!creature._frozen);
      ctx.restore();
    }
  }

  function drawCardBack(x, y, w, h, rotation) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#232a5c');
    grad.addColorStop(1, '#0d1030');
    ctx.fillStyle = grad;
    roundRect(ctx, 0, 0, w, h, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,150,255,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const r = Math.min(w, h) * 0.24;
    ctx.strokeStyle = 'rgba(170,195,255,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2 - r);
    ctx.lineTo(w / 2, h / 2 + r);
    ctx.moveTo(w / 2 - r * 0.75, h / 2);
    ctx.lineTo(w / 2 + r * 0.75, h / 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawOpponentHand(state) {
    const count = state.opponent.hand.length;
    const n = Math.min(count, 8);
    const w = 52;
    const h = 74;
    const gap = 24;
    const startX = FIELD.width / 2 + 60 - ((n - 1) * gap + w) / 2;
    for (let i = 0; i < n; i++) {
      const tilt = (i - (n - 1) / 2) * 0.05;
      drawCardBack(startX + i * gap, 52 + Math.abs(i - (n - 1) / 2) * 3, w, h, tilt);
    }
    ctx.font = getFont(12, 'bold');
    ctx.fillStyle = PALETTE.textDim;
    ctx.textAlign = 'center';
    ctx.fillText(`Opponent's hand · ${count}`, FIELD.width / 2 + 60, 146);
  }

  function drawHand(state) {
    const hand = state.player.hand;
    if (hand.length === 0) return;

    const fanCenter = FIELD.width / 2;
    const fanY = HAND.y;
    const angle = HAND.fanAngle / Math.max(1, hand.length - 1);
    const startAngle = -HAND.fanAngle / 2;

    hand.forEach((card, index) => {
      const cardAngle = startAngle + index * angle;
      const radius = HAND.fanRadius + (state.hoverHandIndex === index ? -HAND.hoverLift : 0);
      const x = fanCenter + Math.sin(cardAngle) * radius;
      const y = fanY - Math.cos(cardAngle) * radius;

      // Card back if in opponent's hand (not used here)
      const selected = !!(state.selectedCard && state.selectedCard.source === 'hand' && state.selectedCard.index === index);
      drawHandCard(card, x, y, cardAngle, index === state.hoverHandIndex, selected);
    });
  }

  function drawHandCard(card, x, y, rotation, hovered, selected) {
    const w = CARD.width * 0.8;
    const h = CARD.height * 0.8;
    const el = ELEMENT[card.element];

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    roundRect(ctx, 4, 6, w, h, CARD.cornerRadius);
    ctx.fill();

    // Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, el.bg);
    bgGrad.addColorStop(1, el.border);
    ctx.fillStyle = bgGrad;
    roundRect(ctx, 0, 0, w, h, CARD.cornerRadius);
    ctx.fill();

    // Border
    ctx.strokeStyle = selected ? PALETTE.highlight : (hovered ? el.glow : el.border);
    ctx.lineWidth = selected ? 3 : (hovered ? 2.5 : 2);
    ctx.stroke();

    // Mana gem
    const gemSize = CARD.manaGemSize * 0.9;
    ctx.fillStyle = card.cost <= (hovered ? 999 : 0) ? PALETTE.manaFill : PALETTE.manaEmpty;
    ctx.beginPath();
    ctx.moveTo(10 + gemSize / 2, 10);
    ctx.lineTo(10 + gemSize, 10 + gemSize / 2);
    ctx.lineTo(10 + gemSize / 2, 10 + gemSize);
    ctx.lineTo(10, 10 + gemSize / 2);
    ctx.closePath();
    ctx.fill();
    ctx.font = getFont(13, 'bold');
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(String(card.cost), 10 + gemSize / 2, 10 + gemSize / 2 + 4);

    // Element symbol
    drawElementSymbol(ctx, card.element, w - 22, 18, 16);

    // Name
    ctx.font = getFont(12, 'bold');
    ctx.fillStyle = el.text;
    ctx.textAlign = 'center';
    const name = card.name.length > 14 ? card.name.substring(0, 12) + '…' : card.name;
    ctx.fillText(name, w / 2, 42);

    // Type
    ctx.font = getFont(9);
    ctx.fillStyle = el.text;
    ctx.fillText(card.type === CARD_TYPE.CREATURE ? `${card.attack}/${card.health}` : 'Spell', w / 2, 56);

    // Art (simplified)
    drawCardArt(ctx, card, 6, 62, w - 12, h - 78, card.element);

    ctx.restore();
  }

  // Presentation extras staged for a screenshot (never set during play): a cast trail,
  // a verdict banner, a combat forecast and a shortcut bar, drawn over the table.
  function drawHeroOverlay(state) {
    const o = state.overlay;
    if (!o) return;

    const gold = '#ffd700';
    const ember = '#ff7a1a';

    if (o.cast) {
      // Ember trail from the highlighted hand card to the enemy hero.
      const from = { x: FIELD.width / 2, y: 556 };
      const to = { x: 110, y: 92 };
      const ctrl = { x: 330, y: 250 };
      const at = (t) => ({
        x: (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * ctrl.x + t * t * to.x,
        y: (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * ctrl.y + t * t * to.y,
      });
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const p = at(t);
        const r = 2 + 9 * t * t;
        ctx.fillStyle = `rgba(255, ${120 + Math.round(80 * t)}, 30, ${0.10 + 0.55 * t})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Projectile head.
      const head = at(0.72);
      const glow = ctx.createRadialGradient(head.x, head.y, 2, head.x, head.y, 34);
      glow.addColorStop(0, '#fff6c8');
      glow.addColorStop(0.35, '#ffd34d');
      glow.addColorStop(1, 'rgba(255,90,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 34, 0, Math.PI * 2);
      ctx.fill();
      // Impact rings on the hero.
      ctx.strokeStyle = 'rgba(255, 179, 64, 0.9)';
      ctx.lineWidth = 3;
      [26, 40, 54].forEach((r, i) => {
        ctx.globalAlpha = 0.7 - i * 0.18;
        ctx.beginPath();
        ctx.arc(to.x, to.y, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      // Floating damage number.
      ctx.font = getFont(64, 'bold');
      ctx.textAlign = 'center';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(40, 0, 0, 0.85)';
      ctx.strokeText('-4', 300, 178);
      ctx.fillStyle = '#fff2b0';
      ctx.fillText('-4', 300, 178);
    }

    if (o.verdict) {
      const bx = 776;
      const by = 248;
      const bw = 456;
      const bh = 104;
      const g = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
      g.addColorStop(0, 'rgba(60, 8, 8, 0.94)');
      g.addColorStop(1, 'rgba(30, 6, 20, 0.94)');
      ctx.fillStyle = g;
      roundRect(ctx, bx, by, bw, bh, 16);
      ctx.fill();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3;
      roundRect(ctx, bx, by, bw, bh, 16);
      ctx.stroke();
      ctx.font = getFont(58, 'bold');
      ctx.textAlign = 'center';
      ctx.fillStyle = gold;
      ctx.shadowColor = 'rgba(255, 120, 0, 0.9)';
      ctx.shadowBlur = 24;
      ctx.fillText(o.verdict, bx + bw / 2, by + 66);
      ctx.shadowBlur = 0;
      if (o.sub) {
        ctx.font = getFont(18, 'bold');
        ctx.fillStyle = '#ffd9a0';
        ctx.fillText(o.sub, bx + bw / 2, by + 92);
      }
    }

    if (o.forecast && o.forecast.length) {
      const fx = 812;
      const fy = 430;
      const fw = 420;
      const fh = 52 + o.forecast.length * 24;
      ctx.fillStyle = 'rgba(10, 12, 22, 0.88)';
      roundRect(ctx, fx, fy, fw, fh, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.65)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, fx, fy, fw, fh, 10);
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.font = getFont(13, 'bold');
      ctx.fillStyle = gold;
      ctx.fillText('COMBAT FORECAST', fx + 14, fy + 22);
      o.forecast.forEach((line, i) => {
        ctx.font = getFont(15, i === 0 ? 'bold' : 'normal');
        ctx.fillStyle = i === 0 ? '#ffffff' : '#ffc46b';
        ctx.fillText(line, fx + 14, fy + 46 + i * 24);
      });
    }

    if (o.shortcuts) {
      ctx.font = getFont(14, 'bold');
      const w = ctx.measureText(o.shortcuts).width + 36;
      const sx = FIELD.width / 2 - w / 2;
      const sy = 390;
      ctx.fillStyle = 'rgba(10, 12, 22, 0.82)';
      roundRect(ctx, sx, sy, w, 30, 15);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.45)';
      ctx.lineWidth = 1;
      roundRect(ctx, sx, sy, w, 30, 15);
      ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      ctx.textAlign = 'center';
      ctx.fillText(o.shortcuts, FIELD.width / 2, sy + 20);
    }
  }

  function drawAnimations(state) {
    const now = performance.now();
    state.animations.forEach(anim => {
      const elapsed = now - anim.start;
      const progress = Math.min(1, elapsed / anim.duration);

      if (anim.type === 'damage' && anim.data.target === 'hero') {
        // Damage number floating up
        const playerIndex = anim.data.player;
        const isHuman = playerIndex === 0;
        const x = isHuman ? 200 : 200;
        const y = isHuman ? FIELD.height - 100 : 160;
        const offset = progress * -40;
        ctx.font = getFont(36, 'bold');
        ctx.fillStyle = `rgba(255, 68, 68, ${1 - progress})`;
        ctx.textAlign = 'center';
        ctx.fillText(`-${anim.data.amount}`, x, y + offset);
      } else if (anim.type === 'heal') {
        const playerIndex = anim.data.player;
        const isHuman = playerIndex === 0;
        const x = isHuman ? 200 : 200;
        const y = isHuman ? FIELD.height - 100 : 160;
        const offset = progress * -40;
        ctx.font = getFont(36, 'bold');
        ctx.fillStyle = `rgba(68, 255, 136, ${1 - progress})`;
        ctx.textAlign = 'center';
        ctx.fillText(`+${anim.data.amount}`, x, y + offset);
      } else if (anim.type === 'combat') {
        // Simple flash at creatures
        const flashAlpha = Math.sin(progress * Math.PI * 4) * 0.5 * (1 - progress);
        if (flashAlpha > 0) {
          // Would draw at creature positions
        }
      } else if (anim.type === 'summon') {
        // Pop-in effect
        const scale = 0.5 + 0.5 * (1 - Math.cos(progress * Math.PI));
        // Would apply to creature
      }
    });
  }

  function drawScreenPanel(state) {
    if (state.screen === SCREEN.TITLE) {
      drawTitleScreen(state);
    } else if (state.screen === SCREEN.WIN) {
      drawWinScreen(state);
    } else if (state.screen === SCREEN.LOSS) {
      drawLossScreen(state);
    }
  }

  function drawTitleScreen(state) {
    resetTransform();

    // Backdrop: deep arcane gradient with elemental glows
    const bg = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    bg.addColorStop(0, '#07060f');
    bg.addColorStop(0.5, '#12102b');
    bg.addColorStop(1, '#07060f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    applyView();

    const t = performance.now() / 1000;
    const glows = [
      { x: 300, y: 240, el: 'FIRE', r: 260 },
      { x: 980, y: 240, el: 'WATER', r: 260 },
      { x: 300, y: 560, el: 'EARTH', r: 240 },
      { x: 980, y: 560, el: 'AIR', r: 240 },
    ];
    for (const g of glows) {
      const pulse = 0.10 + 0.04 * Math.sin(t * 1.4 + g.x);
      const rad = ctx.createRadialGradient(g.x, g.y, 10, g.x, g.y, g.r);
      rad.addColorStop(0, ELEMENT[g.el].glow + '');
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = pulse;
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Floating showcase cards, tilted, breathing slowly
    const showcase = [
      { id: 'fire_4', x: 150, y: 250, rot: -0.22 },
      { id: 'water_4', x: 1000, y: 250, rot: 0.22 },
      { id: 'earth_4', x: 150, y: 470, rot: 0.18 },
      { id: 'air_4', x: 1000, y: 470, rot: -0.18 },
    ];
    showcase.forEach((s, i) => {
      const bob = Math.sin(t * 1.1 + i * 1.7) * 8;
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.translate(s.x + 70, s.y + 100 + bob);
      ctx.rotate(s.rot);
      ctx.scale(0.7, 0.7);
      drawCreature(CARD_POOL[s.id], -CARD.width / 2, -CARD.height / 2, true, false, false, false, false);
      ctx.restore();
    });

    // Title with layered glow
    ctx.textAlign = 'center';
    ctx.font = getFont(84, 'bold');
    ctx.shadowColor = 'rgba(120, 160, 255, 0.9)';
    ctx.shadowBlur = 30;
    const titleGrad = ctx.createLinearGradient(0, 150, 0, 240);
    titleGrad.addColorStop(0, '#ffd76a');
    titleGrad.addColorStop(0.5, '#ff7a4d');
    titleGrad.addColorStop(1, '#7aa2ff');
    ctx.fillStyle = titleGrad;
    ctx.fillText('ARCANE DUEL', FIELD.width / 2, 205);
    ctx.shadowBlur = 0;

    ctx.font = getFont(24);
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText('An elemental card battler of mana, might and mischief', FIELD.width / 2, 248);

    // Element emblems in gem frames
    const elements = ['FIRE', 'WATER', 'EARTH', 'AIR'];
    elements.forEach((el, i) => {
      const x = FIELD.width / 2 - 180 + i * 120;
      const y = 312;
      const gem = ctx.createRadialGradient(x, y, 4, x, y, 40);
      gem.addColorStop(0, ELEMENT[el].glow);
      gem.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gem;
      ctx.beginPath();
      ctx.arc(x, y, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ELEMENT[el].border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 28, 0, Math.PI * 2);
      ctx.stroke();
      drawElementSymbol(ctx, el, x, y, 30);
    });

    // Feature lines
    const features = [
      '4 elements · 30+ cards · creatures, spells and battle cries',
      'Guard · Rush · Leech · Twin Strike · Ward · Venom',
      'A rival who reads the board, and a table that reads back',
    ];
    features.forEach((f, i) => {
      ctx.font = getFont(17);
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(f, FIELD.width / 2, 400 + i * 28);
    });

    // Start button
    const btnW = 300;
    const btnH = 68;
    const btnX = FIELD.width / 2 - btnW / 2;
    const btnY = 540;
    const pulse = (Math.sin(t * 2.4) + 1) / 2;

    ctx.fillStyle = `rgba(120, 160, 255, ${0.12 + pulse * 0.12})`;
    roundRect(ctx, btnX - 12, btnY - 12, btnW + 24, btnH + 24, 22);
    ctx.fill();

    const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
    btnGrad.addColorStop(0, '#3b3b78');
    btnGrad.addColorStop(1, '#23234d');
    ctx.fillStyle = btnGrad;
    roundRect(ctx, btnX, btnY, btnW, btnH, 16);
    ctx.fill();
    ctx.strokeStyle = `rgba(150, 180, 255, ${0.5 + pulse * 0.5})`;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = getFont(26, 'bold');
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Start Duel', FIELD.width / 2, btnY + 43);

    ctx.font = getFont(13);
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText('click, or press Enter', FIELD.width / 2, btnY + 92);

    // Store button hit area
    state.titleButton = { x: btnX, y: btnY, w: btnW, h: btnH };
  }

  function drawWinScreen(state) {
    resetTransform();
    ctx.fillStyle = 'rgba(7, 10, 18, 0.78)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    applyView();

    const t = performance.now() / 1000;

    // Result panel
    ctx.fillStyle = 'rgba(10, 14, 26, 0.92)';
    roundRect(ctx, 320, 150, 640, 400, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 230, 160, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Trophy emblem
    const tx = FIELD.width / 2;
    const ty = 215;
    const glow = ctx.createRadialGradient(tx, ty, 6, tx, ty, 70);
    glow.addColorStop(0, 'rgba(255, 214, 90, 0.55)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tx, ty, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c15a';
    ctx.beginPath();
    ctx.moveTo(tx - 26, ty - 22);
    ctx.lineTo(tx + 26, ty - 22);
    ctx.lineTo(tx + 18, ty + 12);
    ctx.quadraticCurveTo(tx, ty + 30, tx - 18, ty + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e8c15a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(tx, ty + 20);
    ctx.lineTo(tx, ty + 38);
    ctx.moveTo(tx - 20, ty + 40);
    ctx.lineTo(tx + 20, ty + 40);
    ctx.stroke();

    // Victory!
    ctx.font = getFont(72, 'bold');
    const winGrad = ctx.createLinearGradient(0, 260, 0, 330);
    winGrad.addColorStop(0, '#7dffb0');
    winGrad.addColorStop(1, '#ffd76a');
    ctx.fillStyle = winGrad;
    ctx.textAlign = 'center';
    ctx.fillText('VICTORY!', FIELD.width / 2, 330);

    // Sparkles
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + t;
      const r = 190 + Math.sin(t * 1.6 + i) * 22;
      const x = FIELD.width / 2 + Math.cos(angle) * r;
      const y = 320 + Math.sin(angle) * r * 0.34;
      ctx.fillStyle = `rgba(255, 221, 68, ${0.45 + 0.35 * Math.sin(t * 2 + i)})`;
      ctx.beginPath();
      ctx.arc(x, y, 3 + Math.sin(t * 1.8 + i) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = getFont(22);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`Defeated Nyx Tidecaller in ${state.turn} turns`, FIELD.width / 2, 375);
    ctx.font = getFont(18);
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(`Life remaining: ${state.player.life}`, FIELD.width / 2, 405);

    // Play again button
    const btnW = 260;
    const btnH = 56;
    const btnX = FIELD.width / 2 - btnW / 2;
    const btnY = 450;

    const pulse = (Math.sin(t * 2.2) + 1) / 2;
    ctx.fillStyle = `rgba(120, 230, 160, ${0.10 + pulse * 0.10})`;
    roundRect(ctx, btnX - 8, btnY - 8, btnW + 16, btnH + 16, 16);
    ctx.fill();
    const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
    btnGrad.addColorStop(0, '#2d5a44');
    btnGrad.addColorStop(1, '#1a3529');
    ctx.fillStyle = btnGrad;
    roundRect(ctx, btnX, btnY, btnW, btnH, 14);
    ctx.fill();
    ctx.strokeStyle = `rgba(140, 255, 190, ${0.5 + pulse * 0.4})`;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = getFont(20, 'bold');
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText('Play Again', FIELD.width / 2, btnY + 36);

    state.winButton = { x: btnX, y: btnY, w: btnW, h: btnH };
  }

  function drawLossScreen(state) {
    resetTransform();
    ctx.fillStyle = 'rgba(10, 6, 10, 0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    applyView();

    // Result panel
    ctx.fillStyle = 'rgba(20, 10, 14, 0.92)';
    roundRect(ctx, 320, 150, 640, 400, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 110, 90, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cracked rune emblem
    const tx = FIELD.width / 2;
    const ty = 222;
    ctx.strokeStyle = '#ff7a5e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(tx, ty, 34, 0.3, Math.PI * 1.85);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx - 12, ty - 30);
    ctx.lineTo(tx + 6, ty - 2);
    ctx.lineTo(tx - 8, ty + 6);
    ctx.lineTo(tx + 12, ty + 32);
    ctx.stroke();

    ctx.font = getFont(72, 'bold');
    const lossGrad = ctx.createLinearGradient(0, 260, 0, 330);
    lossGrad.addColorStop(0, '#ff5a5a');
    lossGrad.addColorStop(1, '#ff9a44');
    ctx.fillStyle = lossGrad;
    ctx.textAlign = 'center';
    ctx.fillText('DEFEAT', FIELD.width / 2, 330);

    ctx.font = getFont(22);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`Nyx Tidecaller weathered your assault for ${state.turn} turns`, FIELD.width / 2, 375);
    ctx.font = getFont(18);
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(`Opponent life: ${state.opponent.life}`, FIELD.width / 2, 405);

    const btnW = 260;
    const btnH = 56;
    const btnX = FIELD.width / 2 - btnW / 2;
    const btnY = 450;

    const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
    btnGrad.addColorStop(0, '#5a2d2d');
    btnGrad.addColorStop(1, '#351a1a');
    ctx.fillStyle = btnGrad;
    roundRect(ctx, btnX, btnY, btnW, btnH, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 140, 120, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = getFont(20, 'bold');
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText('Try Again', FIELD.width / 2, btnY + 36);

    state.lossButton = { x: btnX, y: btnY, w: btnW, h: btnH };
  }

  function drawMulligan(state) {
    // Not implemented for MVP
  }

  function draw(state, screen) {
    resetTransform();
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    applyView();

    if (screen === SCREEN.TITLE) {
      drawScreenPanel({ ...state, screen });
      return;
    }

    drawBackdrop();
    drawBoard(state);
    drawBoardCreatures(state);
    drawOpponentHand(state);
    drawHand(state);
    drawHeroOverlay(state);

    if (screen === SCREEN.WIN || screen === SCREEN.LOSS) {
      drawScreenPanel({ ...state, screen });
      return;
    }

    drawAnimations(state);

    // Selected card preview (larger)
    if (state.selectedCard && state.selectedCard.source === 'hand') {
      const card = state.selectedCard.card;
      const w = CARD.width * 1.3;
      const h = CARD.height * 1.3;
      const x = FIELD.width / 2 - w / 2;
      const y = FIELD.height / 2 - h / 2 - 50;
      drawCardPreview(card, x, y, w, h);
    }

    // Drag preview
    if (state.dragState) {
      const { card, x, y } = state.dragState;
      const w = CARD.width;
      const h = CARD.height;
      drawHandCard(card, x - w / 2, y - h / 2, 0, true, false);
    }
  }

  function drawCardPreview(card, x, y, w, h) {
    const el = ELEMENT[card.element];

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, x + 6, y + 8, w, h, CARD.cornerRadius * 1.3);
    ctx.fill();

    // Background
    const bgGrad = ctx.createLinearGradient(x, y, x, y + h);
    bgGrad.addColorStop(0, el.bg);
    bgGrad.addColorStop(1, el.border);
    ctx.fillStyle = bgGrad;
    roundRect(ctx, x, y, w, h, CARD.cornerRadius * 1.3);
    ctx.fill();

    ctx.strokeStyle = el.glow;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Mana
    const gemSize = CARD.manaGemSize * 1.3;
    ctx.fillStyle = PALETTE.manaFill;
    ctx.beginPath();
    ctx.moveTo(x + 16 + gemSize / 2, y + 16);
    ctx.lineTo(x + 16 + gemSize, y + 16 + gemSize / 2);
    ctx.lineTo(x + 16 + gemSize / 2, y + 16 + gemSize);
    ctx.lineTo(x + 16, y + 16 + gemSize / 2);
    ctx.closePath();
    ctx.fill();
    ctx.font = getFont(22, 'bold');
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(String(card.cost), x + 16 + gemSize / 2, y + 16 + gemSize / 2 + 7);

    // Element
    drawElementSymbol(ctx, card.element, x + w - 40, y + 30, 28);

    // Name
    ctx.font = getFont(24, 'bold');
    ctx.fillStyle = el.text;
    ctx.textAlign = 'center';
    ctx.fillText(card.name, x + w / 2, y + 60);

    // Type line
    ctx.font = getFont(14);
    ctx.fillStyle = el.text;
    ctx.fillText(card.type === CARD_TYPE.CREATURE ? `Creature — ${card.attack}/${card.health}` : 'Spell', x + w / 2, y + 90);

    // Art
    drawCardArt(ctx, card, x + 16, y + 100, w - 32, h - 140, card.element);

    // Text box
    if (card.text) {
      const textY = y + h - 60;
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      roundRect(ctx, x + 12, textY, w - 24, 40, 8);
      ctx.fill();
      ctx.font = getFont(14);
      ctx.fillStyle = el.text;
      ctx.textAlign = 'center';
      ctx.fillText(card.text, x + w / 2, textY + 26);
    }

    // Keywords
    const keywords = [];
    if (card._taunt) keywords.push('Taunt');
    if (card._charge) keywords.push('Charge');
    if (card._divineShield) keywords.push('Divine Shield');
    if (card._windfury) keywords.push('Windfury');
    if (card._poisonous) keywords.push('Poisonous');
    if (card._lifesteal) keywords.push('Lifesteal');
    if (keywords.length > 0) {
      ctx.font = getFont(12, 'bold');
      ctx.fillStyle = PALETTE.highlight;
      ctx.textAlign = 'center';
      ctx.fillText(keywords.join('  •  '), x + w / 2, y + h - 16);
    }
  }

  resize();
  window.addEventListener('resize', resize);

  return { draw, resize };
}