// Renderer: all drawing logic. Takes game state, outputs pixels. No game logic here.

import { FIELD, CARD, LANE, HAND, ANIM, ELEMENT, PALETTE, FONT, FONT_MONO, Z, SCREEN, PHASE, CARD_TYPE, MAX_MANA } from './config.js';
import { ABILITY } from './cards.js';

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
    ctx.moveTo(40, FIELD.height / 2);
    ctx.lineTo(FIELD.width - 40, FIELD.height / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // VS text
    ctx.font = getFont(24, 'bold');
    ctx.fillStyle = PALETTE.vs;
    ctx.textAlign = 'center';
    ctx.fillText('VS', FIELD.width / 2, FIELD.height / 2 + 8);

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
    const btnW = 160;
    const btnH = 50;
    const btnX = FIELD.width / 2 - btnW / 2;
    const btnY = FIELD.height / 2 + 60;

    const hover = state.hoverEndTurn;
    ctx.fillStyle = hover ? PALETTE.buttonActive : PALETTE.button;
    roundRect(ctx, btnX, btnY, btnW, btnH, 12);
    ctx.fill();

    // Arrow icon
    ctx.fillStyle = PALETTE.turnArrow;
    ctx.beginPath();
    ctx.moveTo(btnX + btnW / 2 - 10, btnY + btnH / 2 - 12);
    ctx.lineTo(btnX + btnW / 2 + 10, btnY + btnH / 2);
    ctx.lineTo(btnX + btnW / 2 - 10, btnY + btnH / 2 + 12);
    ctx.closePath();
    ctx.fill();

    ctx.font = getFont(18, 'bold');
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText('End Turn', btnX + btnW / 2 + 20, btnY + btnH / 2 + 6);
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

    // Card art
    drawCardArt(ctx, creature, x + 8, y + 40, w - 16, h - 80, creature.element);

    // Stats box
    const statY = y + h - 38;
    const statH = 32;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(ctx, x + 4, statY, w - 8, statH, 6);
    ctx.fill();

    // Attack
    ctx.font = getFont(20, 'bold');
    ctx.fillStyle = PALETTE.damage;
    ctx.textAlign = 'center';
    ctx.fillText(String(creature.attack), x + 30, statY + 22);

    // Attack icon
    ctx.fillStyle = PALETTE.damage;
    ctx.beginPath();
    ctx.moveTo(x + 30, statY + 4);
    ctx.lineTo(x + 40, statY + 12);
    ctx.lineTo(x + 30, statY + 20);
    ctx.lineTo(x + 20, statY + 12);
    ctx.closePath();
    ctx.fill();

    // Health
    ctx.font = getFont(20, 'bold');
    ctx.fillStyle = PALETTE.heal;
    ctx.fillText(String(creature.health), x + w - 30, statY + 22);
    ctx.fillStyle = PALETTE.heal;
    ctx.beginPath();
    ctx.moveTo(x + w - 30, statY + 6);
    ctx.lineTo(x + w - 20, statY + 2);
    ctx.lineTo(x + w - 10, statY + 6);
    ctx.lineTo(x + w - 30, statY + 18);
    ctx.closePath();
    ctx.fill();

    // Keywords
    const keywords = [];
    if (creature._taunt) keywords.push('Taunt');
    if (creature._charge) keywords.push('Charge');
    if (creature._divineShield) keywords.push('Shield');
    if (creature._windfury) keywords.push('Windfury');
    if (creature._poisonous) keywords.push('Poison');
    if (creature._lifesteal) keywords.push('Lifesteal');

    if (keywords.length > 0) {
      ctx.font = getFont(10, 'bold');
      ctx.fillStyle = PALETTE.highlight;
      ctx.textAlign = 'center';
      ctx.fillText(keywords.join(' · '), x + w / 2, y + 30);
    }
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
      drawHandCard(card, x, y, cardAngle, index === state.hoverHandIndex, index === state.selectedHandIndex);
    });
  }

  function drawHandCard(card, x, y, rotation, hovered, selected) {
    const w = CARD.width * 0.9;
    const h = CARD.height * 0.9;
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
    // Dark overlay
    resetTransform();
    ctx.fillStyle = 'rgba(13, 13, 20, 0.95)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    applyView();

    // Title
    ctx.font = getFont(72, 'bold');
    const titleGrad = ctx.createLinearGradient(0, 150, 0, 250);
    titleGrad.addColorStop(0, '#ff6644');
    titleGrad.addColorStop(0.5, '#ffdd44');
    titleGrad.addColorStop(1, '#44aaff');
    ctx.fillStyle = titleGrad;
    ctx.textAlign = 'center';
    ctx.fillText('ARCANE DUEL', FIELD.width / 2, 220);

    // Subtitle
    ctx.font = getFont(24);
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText('Elemental Card Battler', FIELD.width / 2, 260);

    // Element icons
    const elements = ['FIRE', 'WATER', 'EARTH', 'AIR'];
    elements.forEach((el, i) => {
      const x = FIELD.width / 2 - 180 + i * 120;
      const y = 330;
      drawElementSymbol(ctx, el, x, y, 36);
    });

    // Features
    const features = [
      '4 Elements · 40+ Unique Cards',
      'Mana Curve · Creatures & Spells',
      'Taunt, Charge, Lifesteal, Windfury, Divine Shield',
      'Strategic AI Opponent',
    ];
    features.forEach((f, i) => {
      ctx.font = getFont(18);
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(f, FIELD.width / 2, 420 + i * 30);
    });

    // Start button
    const btnW = 280;
    const btnH = 64;
    const btnX = FIELD.width / 2 - btnW / 2;
    const btnY = 560;
    const pulse = (Math.sin(performance.now() / 500) + 1) / 2;

    ctx.fillStyle = `rgba(68, 170, 255, ${0.2 + pulse * 0.1})`;
    roundRect(ctx, btnX - 10, btnY - 10, btnW + 20, btnH + 20, 20);
    ctx.fill();

    ctx.fillStyle = PALETTE.button;
    roundRect(ctx, btnX, btnY, btnW, btnH, 16);
    ctx.fill();

    ctx.font = getFont(24, 'bold');
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText('Start Duel', FIELD.width / 2, btnY + 42);

    // Store button hit area
    state.titleButton = { x: btnX, y: btnY, w: btnW, h: btnH };
  }

  function drawWinScreen(state) {
    resetTransform();
    ctx.fillStyle = 'rgba(13, 13, 20, 0.95)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    applyView();

    const pulse = (Math.sin(performance.now() / 400) + 1) / 2;

    // Victory!
    ctx.font = getFont(80, 'bold');
    const winGrad = ctx.createLinearGradient(0, 200, 0, 300);
    winGrad.addColorStop(0, '#44ff88');
    winGrad.addColorStop(1, '#ffdd44');
    ctx.fillStyle = winGrad;
    ctx.textAlign = 'center';
    ctx.fillText('VICTORY!', FIELD.width / 2, 270);

    // Sparkles
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + performance.now() / 1000;
      const r = 200 + Math.sin(performance.now() / 300 + i) * 20;
      const x = FIELD.width / 2 + Math.cos(angle) * r;
      const y = 270 + Math.sin(angle) * r * 0.5;
      ctx.fillStyle = `rgba(255, 221, 68, ${0.5 + pulse * 0.5})`;
      ctx.beginPath();
      ctx.arc(x, y, 4 + Math.sin(performance.now() / 200 + i) * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = getFont(22);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`Defeated the opponent in ${state.turn} turns`, FIELD.width / 2, 340);
    ctx.fillText(`Life remaining: ${state.player.life}`, FIELD.width / 2, 370);

    // Play again button
    const btnW = 240;
    const btnH = 56;
    const btnX = FIELD.width / 2 - btnW / 2;
    const btnY = 460;

    ctx.fillStyle = PALETTE.button;
    roundRect(ctx, btnX, btnY, btnW, btnH, 14);
    ctx.fill();

    ctx.font = getFont(20, 'bold');
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText('Play Again', FIELD.width / 2, btnY + 38);

    state.winButton = { x: btnX, y: btnY, w: btnW, h: btnH };
  }

  function drawLossScreen(state) {
    resetTransform();
    ctx.fillStyle = 'rgba(13, 13, 20, 0.95)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    applyView();

    ctx.font = getFont(72, 'bold');
    const lossGrad = ctx.createLinearGradient(0, 200, 0, 300);
    lossGrad.addColorStop(0, '#ff4444');
    lossGrad.addColorStop(1, '#ff8844');
    ctx.fillStyle = lossGrad;
    ctx.textAlign = 'center';
    ctx.fillText('DEFEAT', FIELD.width / 2, 270);

    ctx.font = getFont(22);
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(`Survived ${state.turn} turns`, FIELD.width / 2, 340);
    ctx.fillText(`Opponent life: ${state.opponent.life}`, FIELD.width / 2, 370);

    const btnW = 240;
    const btnH = 56;
    const btnX = FIELD.width / 2 - btnW / 2;
    const btnY = 460;

    ctx.fillStyle = PALETTE.button;
    roundRect(ctx, btnX, btnY, btnW, btnH, 14);
    ctx.fill();

    ctx.font = getFont(20, 'bold');
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText('Try Again', FIELD.width / 2, btnY + 38);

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

    if (screen === SCREEN.TITLE || screen === SCREEN.WIN || screen === SCREEN.LOSS) {
      drawScreenPanel({ ...state, screen });
      return;
    }

    drawBackdrop();
    drawBoard(state);
    drawHand(state);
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