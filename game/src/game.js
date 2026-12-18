// Game logic: state, turns, combat, AI. Pure logic, no rendering.

import { STEP, START_LIFE, MAX_MANA, START_HAND, HAND_LIMIT, BOARD_SLOTS, DECK_SIZE } from './config.js';
import { CARD_TYPE, TARGET, PHASE, SCREEN } from './config.js';
import { ABILITY } from './cards.js';
import { instantiateCard, getCardTemplate, buildDeck } from './cards.js';
import { createRandom } from './random.js';

/** Create a fresh player state. */
function createPlayer(random, isAI, elementBias = null) {
  const deck = buildDeck(random, elementBias);
  const hand = [];
  for (let i = 0; i < START_HAND; i++) drawCard(deck, hand);
  return {
    deck,
    hand,
    board: new Array(BOARD_SLOTS).fill(null),
    life: START_LIFE,
    maxLife: START_LIFE,
    mana: 0,
    maxMana: 0,
    totalManaSpent: 0,
    fatigue: 0,
    isAI,
    elementBias,
    heroPowerUsed: false,
  };
}

/** Draw a card from deck to hand. Returns the card or null if empty. */
function drawCard(deck, hand) {
  if (deck.length === 0) return null;
  const card = deck.pop();
  if (hand.length < HAND_LIMIT) {
    hand.push(card);
    return card;
  }
  // Hand full - burn the card
  return null;
}

/** Check if a player has a taunt minion on board. */
function hasTaunt(board) {
  return board.some(c => c && c._taunt);
}

/** Get valid attack targets for a creature. */
function getAttackTargets(attacker, defenderBoard, defenderPlayer) {
  const targets = [];
  const enemyTaunt = defenderBoard.some(c => c && c._taunt);

  // Can attack enemy hero if no taunt
  if (!enemyTaunt) {
    targets.push({ type: TARGET.PLAYER, source: 'player' });
  }

  // Can attack enemy creatures
  defenderBoard.forEach((c, index) => {
    if (!c) return;
    if (enemyTaunt && !c._taunt) return; // Must attack taunt first
    targets.push({ type: TARGET.CREATURE, source: 'board', index });
  });

  return targets;
}

/** Apply damage to a creature. Returns true if it died. */
function damageCreature(creature, amount, attacker, gameState) {
  if (creature._divineShield) {
    creature._divineShield = false;
    return false; // No damage, shield consumed
  }

  creature.health -= amount;

  // Poisonous: any damage kills
  if (attacker && attacker._poisonous && amount > 0) {
    creature.health = 0;
  }

  // Lifesteal: heal attacker's player
  if (attacker && attacker._lifesteal && amount > 0) {
    const player = gameState.currentPlayer === 0 ? gameState.player : gameState.opponent;
    player.life = Math.min(player.maxLife, player.life + amount);
    gameState.emitEvent('heal', { player: gameState.currentPlayer, amount, target: 'hero' });
  }

  if (creature.health <= 0) {
    // Deathrattle
    if (creature._deathrattle) {
      triggerDeathrattle(creature, gameState);
    }
    return true; // Died
  }
  return false;
}

/** Trigger deathrattle effects. */
function triggerDeathrattle(creature, gameState) {
  if (creature.id === 'fire_5') { // Phoenix
    // Reborn as 3/3
    const template = getCardTemplate('fire_1'); // Reuse ember sprite as 3/3 base
    const reborn = instantiateCard(template, gameState.nextInstanceId++);
    reborn.attack = 3;
    reborn.health = 3;
    reborn.name = 'Reborn Phoenix';
    reborn.text = 'Reborn';
    // Find empty slot on same board
    const board = gameState.currentPlayer === 0 ? gameState.player.board : gameState.opponent.board;
    const emptyIndex = board.findIndex(c => !c);
    if (emptyIndex >= 0) {
      board[emptyIndex] = reborn;
      gameState.emitEvent('summon', { player: gameState.currentPlayer, index: emptyIndex, card: reborn });
    }
  }
}

/** Process a spell card. */
function castSpell(spell, gameState, target) {
  const player = gameState.currentPlayer === 0 ? gameState.player : gameState.opponent;
  const opponent = gameState.currentPlayer === 0 ? gameState.opponent : gameState.player;
  let spellPower = 0;

  // Check for spell damage minions
  player.board.forEach(c => {
    if (c && c._spellDamage) spellPower += 1;
  });

  const damage = (spell.spellDamage || 0) + spellPower;
  const heal = spell.spellHeal || 0;
  const draw = spell.spellDraw || 0;
  const manaGain = spell.spellMana || 0;
  const buff = spell.spellBuff;
  const bounce = spell.spellBounce;
  const freeze = spell.spellFreeze;
  const aoe = spell.aoe;

  // Target player
  if (target?.type === TARGET.PLAYER || spell.target === TARGET.PLAYER) {
    if (heal > 0) {
      player.life = Math.min(player.maxLife, player.life + heal);
      gameState.emitEvent('heal', { player: gameState.currentPlayer, amount: heal, target: 'hero' });
    }
    if (draw > 0) {
      for (let i = 0; i < draw; i++) drawCard(player.deck, player.hand);
      gameState.emitEvent('draw', { player: gameState.currentPlayer, count: draw });
    }
    if (manaGain > 0) {
      player.maxMana = Math.min(MAX_MANA, player.maxMana + manaGain);
      player.mana = Math.min(player.maxMana, player.mana + manaGain);
      gameState.emitEvent('manaGain', { player: gameState.currentPlayer, amount: manaGain });
    }
  }

  // Target creature(s)
  const creatureTargets = [];
  if (target?.type === TARGET.CREATURE) {
    creatureTargets.push({ board: target.source === 'board' ? (target.source === 'board' ? (gameState.currentPlayer === 0 ? gameState.opponent.board : gameState.player.board) : gameState.player.board) : null, index: target.index });
  } else if (aoe) {
    // All enemy creatures
    opponent.board.forEach((c, i) => { if (c) creatureTargets.push({ board: opponent.board, index: i }); });
  } else if (spell.target === TARGET.CREATURE || spell.target === TARGET.ANY) {
    // Single target - would need UI selection, for AI pick first valid
    const targetBoard = gameState.currentPlayer === 0 ? gameState.opponent.board : gameState.player.board;
    for (let i = 0; i < targetBoard.length; i++) {
      if (targetBoard[i]) { creatureTargets.push({ board: targetBoard, index: i }); break; }
    }
  }

  creatureTargets.forEach(({ board, index }) => {
    const creature = board[index];
    if (!creature) return;

    if (damage > 0) {
      const died = damageCreature(creature, damage, null, gameState);
      gameState.emitEvent('damage', { player: gameState.currentPlayer === 0 ? 1 : 0, index, amount: damage, died });
      if (died) {
        board[index] = null;
        gameState.emitEvent('death', { player: gameState.currentPlayer === 0 ? 1 : 0, index, card: creature });
      }
    }
    if (freeze) {
      creature._frozen = true;
      gameState.emitEvent('freeze', { player: gameState.currentPlayer === 0 ? 1 : 0, index });
    }
    if (buff) {
      creature.attack += buff.attack || 0;
      creature.health += buff.health || 0;
      if (buff.windfury) creature._windfury = true;
      gameState.emitEvent('buff', { player: gameState.currentPlayer === 0 ? 1 : 0, index, buff });
    }
    if (bounce) {
      // Return to hand
      const owner = gameState.currentPlayer === 0 ? gameState.opponent : gameState.player;
      if (owner.hand.length < HAND_LIMIT) {
        owner.hand.push(creature);
        gameState.emitEvent('bounce', { player: gameState.currentPlayer === 0 ? 1 : 0, index, card: creature });
      }
      board[index] = null;
    }
  });
}

/** AI decision making. */
function aiTakeTurn(gameState) {
  const ai = gameState.opponent;
  const human = gameState.player;

  // Simple AI: play highest cost card we can afford, attack optimally
  const playable = ai.hand.filter((c, i) => c.cost <= ai.mana).map((c, i) => ({ card: c, handIndex: ai.hand.indexOf(c) }));
  playable.sort((a, b) => b.card.cost - a.card.cost);

  for (const { card, handIndex } of playable) {
    if (card.type === CARD_TYPE.CREATURE) {
      // Find empty board slot
      const slot = ai.board.findIndex(c => !c);
      if (slot >= 0) {
        gameState.playCardFromHand(gameState, 1, handIndex, slot);
        continue;
      }
    } else if (card.type === CARD_TYPE.SPELL) {
      // Cast spell with basic targeting
      const target = selectSpellTarget(card, gameState, 1);
      if (target) {
        gameState.playCardFromHand(gameState, 1, handIndex, null, target);
        continue;
      }
    }
  }

  // Attack with creatures
  ai.board.forEach((creature, index) => {
    if (!creature || creature._exhausted) return;
    if (creature._frozen) { creature._frozen = false; return; }

    const maxAttacks = creature._windfury ? 2 : 1;
    while (creature._attacksThisTurn < maxAttacks) {
      const targets = getAttackTargets(creature, human.board, human);
      if (targets.length === 0) break;

      // Prefer: kill a creature, then face damage
      let bestTarget = targets[0];
      for (const t of targets) {
        if (t.type === TARGET.CREATURE) {
          const defender = human.board[t.index];
          if (defender && creature.attack >= defender.health) {
            bestTarget = t; break;
          }
        }
      }
      // If no lethal, prefer face if no taunt
      if (!human.board.some(c => c && c._taunt)) {
        bestTarget = targets.find(t => t.type === TARGET.PLAYER) || bestTarget;
      }

      if (bestTarget.type === TARGET.PLAYER) {
        gameState.attackHero(gameState, 1, index);
      } else {
        gameState.attackCreature(gameState, 1, index, bestTarget.index);
      }
    }
  });

  // End turn
  gameState.endTurn();
}

/** Select a target for a spell (AI). */
function selectSpellTarget(spell, gameState, playerIndex) {
  const player = playerIndex === 0 ? gameState.player : gameState.opponent;
  const opponent = playerIndex === 0 ? gameState.opponent : gameState.player;

  if (spell.target === TARGET.PLAYER || spell.spellHeal || spell.spellDraw || spell.spellMana) {
    return { type: TARGET.PLAYER };
  }

  if (spell.target === TARGET.CREATURE || spell.target === TARGET.ANY || spell.aoe) {
    if (spell.aoe) return { type: TARGET.CREATURE, aoe: true };
    // Target lowest health enemy creature for damage, or own for buff
    const targetBoard = (spell.spellDamage || spell.spellFreeze || spell.spellBounce || spell.aoe) ? opponent.board : player.board;
    let bestIndex = -1;
    let bestHealth = 999;
    targetBoard.forEach((c, i) => {
      if (c && c.health < bestHealth) {
        bestHealth = c.health;
        bestIndex = i;
      }
    });
    if (bestIndex >= 0) return { type: TARGET.CREATURE, source: 'board', index: bestIndex };
  }
  return null;
}

/** Main game state creator. */
export function createGame(randomSeed, playerElement = null) {
  const random = createRandom(randomSeed);
  const player = createPlayer(random, false, playerElement);
  const opponent = createPlayer(random, true, null); // AI picks random

  let currentPlayer = 0; // 0 = human, 1 = AI
  let turn = 1;
  let phase = PHASE.DRAW;
  let gameOver = false;
  let winner = null;
  let screen = SCREEN.TITLE;
  let pendingAction = null;
  let selectedCard = null; // { source: 'hand'|'board', index, card }
  let dragState = null; // { card, x, y, source, index }
  let overlay = null; // staged presentation extras (verdict banner, forecast, cast trail); never set in play
  let animations = [];
  let eventLog = [];
  let nextInstanceId = DECK_SIZE * 2 + 100;

  const listeners = new Set();

  function emitEvent(type, data) {
    eventLog.push({ type, data, turn, phase, timestamp: performance.now() });
    if (type === 'damage' || type === 'heal' || type === 'death' || type === 'summon') {
      animations.push({ type, data, start: performance.now(), duration: 500 });
    }
  }

  function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  function notify() { listeners.forEach(fn => fn(getState())); }

  function getState() {
    return {
      player, opponent, currentPlayer, turn, phase, gameOver, winner, screen,
      selectedCard, dragState, overlay, animations: animations.map(a => ({ ...a })),
      eventLog: eventLog.slice(-20),
    };
  }

  // ---- Turn Management ----
  function startTurn(playerIndex) {
    const p = playerIndex === 0 ? player : opponent;
    p.mana = p.maxMana;
    p.heroPowerUsed = false;
    // Un-exhaust creatures
    p.board.forEach(c => {
      if (c) {
        c._exhausted = false;
        c._attacksThisTurn = 0;
        if (c._frozen) c._frozen = false;
      }
    });
    phase = PHASE.DRAW;
    // Draw card
    const drawn = drawCard(p.deck, p.hand);
    if (!drawn && p.deck.length === 0) {
      p.fatigue += 1;
      p.life -= p.fatigue;
      emitEvent('fatigue', { player: playerIndex, damage: p.fatigue });
      if (p.life <= 0) checkGameOver();
    }
    phase = PHASE.MAIN;
    notify();
  }

  function endTurn() {
    if (gameOver) return;
    currentPlayer = 1 - currentPlayer;
    turn += currentPlayer === 0 ? 1 : 0;
    const p = currentPlayer === 0 ? player : opponent;
    p.maxMana = Math.min(MAX_MANA, p.maxMana + 1);
    startTurn(currentPlayer);

    // AI turn
    if (currentPlayer === 1 && !gameOver) {
      // Small delay for readability
      setTimeout(() => aiTakeTurn({ player, opponent, currentPlayer: 1, emitEvent, getState, endTurn, checkGameOver, playCardFromHand, attackCreature, attackHero, selectSpellTarget }), 500);
    }
  }

  function checkGameOver() {
    player.life = Math.max(0, player.life);
    opponent.life = Math.max(0, opponent.life);
    if (player.life <= 0 && opponent.life <= 0) {
      gameOver = true; winner = 'draw'; screen = SCREEN.LOSS; // Draw counts as loss for ranking
    } else if (player.life <= 0) {
      gameOver = true; winner = 'opponent'; screen = SCREEN.LOSS;
    } else if (opponent.life <= 0) {
      gameOver = true; winner = 'player'; screen = SCREEN.WIN;
    }
    if (gameOver) notify();
  }

  // ---- Card Play ----
  function playCardFromHand(gameState, playerIndex, handIndex, boardSlot, spellTarget = null) {
    const p = playerIndex === 0 ? player : opponent;
    const card = p.hand[handIndex];
    if (!card || card.cost > p.mana) return false;

    p.mana -= card.cost;
    p.totalManaSpent += card.cost;

    if (card.type === CARD_TYPE.CREATURE) {
      const slot = boardSlot ?? p.board.findIndex(c => !c);
      if (slot < 0) return false; // Board full

      const instance = instantiateCard(card, nextInstanceId++);
      instance._exhausted = !instance._charge;
      p.board[slot] = instance;
      p.hand.splice(handIndex, 1);

      // Battlecry
      if (instance._battlecry) {
        // TODO: implement battlecry effects
      }

      emitEvent('summon', { player: playerIndex, index: slot, card: instance });
    } else if (card.type === CARD_TYPE.SPELL) {
      const target = spellTarget || selectSpellTarget(card, gameState, playerIndex);
      if (!target) return false; // No valid target

      p.hand.splice(handIndex, 1);
      castSpell(card, gameState, target);
    }

    notify();
    return true;
  }

  // ---- Combat ----
  function attackCreature(gameState, attackerPlayer, attackerIndex, defenderIndex) {
    const attackerBoard = attackerPlayer === 0 ? player.board : opponent.board;
    const defenderBoard = attackerPlayer === 0 ? opponent.board : player.board;
    const attacker = attackerBoard[attackerIndex];
    const defender = defenderBoard[defenderIndex];
    if (!attacker || !defender || attacker._exhausted || attacker._frozen) return false;

    const maxAttacks = attacker._windfury ? 2 : 1;
    if (attacker._attacksThisTurn >= maxAttacks) return false;

    attacker._attacksThisTurn++;
    if (attacker._attacksThisTurn >= maxAttacks) attacker._exhausted = true;

    // Simultaneous damage
    const attackerDied = damageCreature(attacker, defender.attack, defender, gameState);
    const defenderDied = damageCreature(defender, attacker.attack, attacker, gameState);

    emitEvent('combat', {
      attacker: { player: attackerPlayer, index: attackerIndex, card: attacker },
      defender: { player: 1 - attackerPlayer, index: defenderIndex, card: defender },
      attackerDied, defenderDied,
    });

    if (attackerDied) {
      attackerBoard[attackerIndex] = null;
      emitEvent('death', { player: attackerPlayer, index: attackerIndex, card: attacker });
    }
    if (defenderDied) {
      defenderBoard[defenderIndex] = null;
      emitEvent('death', { player: 1 - attackerPlayer, index: defenderIndex, card: defender });
    }

    checkGameOver();
    notify();
    return true;
  }

  function attackHero(gameState, attackerPlayer, attackerIndex) {
    const attackerBoard = attackerPlayer === 0 ? player.board : opponent.board;
    const defenderPlayer = attackerPlayer === 0 ? opponent : player;
    const attacker = attackerBoard[attackerIndex];
    if (!attacker || attacker._exhausted || attacker._frozen) return false;

    const maxAttacks = attacker._windfury ? 2 : 1;
    if (attacker._attacksThisTurn >= maxAttacks) return false;

    attacker._attacksThisTurn++;
    if (attacker._attacksThisTurn >= maxAttacks) attacker._exhausted = true;

    defenderPlayer.life -= attacker.attack;
    emitEvent('damage', { player: 1 - attackerPlayer, target: 'hero', amount: attacker.attack });

    // Lifesteal on hero attack
    if (attacker._lifesteal) {
      const p = attackerPlayer === 0 ? player : opponent;
      p.life = Math.min(p.maxLife, p.life + attacker.attack);
      emitEvent('heal', { player: attackerPlayer, amount: attacker.attack, target: 'hero' });
    }

    checkGameOver();
    notify();
    return true;
  }

  // ---- Input Handlers ----
  function handleCardClick(source, index) {
    if (source === 'title' || source === 'win' || source === 'loss') {
      beginGame();
      notify();
      return;
    }
    if (gameOver || currentPlayer !== 0) return;
    if (phase !== PHASE.MAIN) return;

    if (source === 'hand') {
      const card = player.hand[index];
      if (!card) return;

      if (selectedCard && selectedCard.source === 'hand' && selectedCard.index === index) {
        // Deselect
        selectedCard = null;
      } else if (card.cost <= player.mana) {
        // Select card
        selectedCard = { source: 'hand', index, card };
      }
    } else if (source === 'board') {
      if (selectedCard && selectedCard.source === 'hand') {
        // Try to play selected card targeting this board slot (for spells) or play creature
        const card = selectedCard.card;
        if (card.type === CARD_TYPE.CREATURE) {
          playCardFromHand({ player, opponent, currentPlayer: 0, emitEvent, getState, endTurn, checkGameOver, playCardFromHand, attackCreature, attackHero, selectSpellTarget }, 0, selectedCard.index, index);
          selectedCard = null;
        } else if (card.type === CARD_TYPE.SPELL) {
          // Target this creature
          const target = { type: TARGET.CREATURE, source: 'board', index };
          playCardFromHand({ player, opponent, currentPlayer: 0, emitEvent, getState, endTurn, checkGameOver, playCardFromHand, attackCreature, attackHero, selectSpellTarget }, 0, selectedCard.index, null, target);
          selectedCard = null;
        }
      } else if (selectedCard && selectedCard.source === 'board' && selectedCard.index === index) {
        // Deselect
        selectedCard = null;
      } else {
        // Select attacker
        const creature = player.board[index];
        if (creature && !creature._exhausted && !creature._frozen) {
          selectedCard = { source: 'board', index, card: creature };
        }
      }
    }
    notify();
  }

  function handleBoardClick(boardSlot) {
    if (gameOver || currentPlayer !== 0) return;
    if (phase !== PHASE.MAIN) return;

    if (selectedCard && selectedCard.source === 'board') {
      // Attack with selected creature
      const targetSlot = boardSlot;
      // Check if targeting enemy hero (click on empty area near hero)
      if (targetSlot === -1) {
        attackHero({ player, opponent, currentPlayer: 0, emitEvent, getState, endTurn, checkGameOver, playCardFromHand, attackCreature, attackHero, selectSpellTarget }, 0, selectedCard.index);
      } else {
        attackCreature({ player, opponent, currentPlayer: 0, emitEvent, getState, endTurn, checkGameOver, playCardFromHand, attackCreature, attackHero, selectSpellTarget }, 0, selectedCard.index, targetSlot);
      }
      selectedCard = null;
    }
    notify();
  }

  function handleHeroClick(targetPlayer) {
    if (gameOver || currentPlayer !== 0) return;
    if (phase !== PHASE.MAIN) return;

    if (selectedCard && selectedCard.source === 'board') {
      // Attack hero
      if (targetPlayer === 1) { // Enemy hero
        const hasEnemyTaunt = opponent.board.some(c => c && c._taunt);
        if (!hasEnemyTaunt) {
          attackHero({ player, opponent, currentPlayer: 0, emitEvent, getState, endTurn, checkGameOver, playCardFromHand, attackCreature, attackHero, selectSpellTarget }, 0, selectedCard.index);
          selectedCard = null;
        }
      }
    } else if (selectedCard && selectedCard.source === 'hand') {
      // Target hero with spell
      const card = selectedCard.card;
      if (card.type === CARD_TYPE.SPELL && (card.target === TARGET.PLAYER || card.target === TARGET.ANY || card.spellHeal || card.spellDraw || card.spellMana)) {
        playCardFromHand({ player, opponent, currentPlayer: 0, emitEvent, getState, endTurn, checkGameOver, playCardFromHand, attackCreature, attackHero, selectSpellTarget }, 0, selectedCard.index, null, { type: TARGET.PLAYER });
        selectedCard = null;
      }
    }
    notify();
  }

  function handleEndTurn() {
    if (gameOver || currentPlayer !== 0) return;
    endTurn();
  }

  function handleDragStart(source, index, x, y) {
    if (gameOver || currentPlayer !== 0) return;
    if (phase !== PHASE.MAIN) return;

    let card = null;
    if (source === 'hand') card = player.hand[index];
    else if (source === 'board') card = player.board[index];

    if (card && (source !== 'board' || (!card._exhausted && !card._frozen))) {
      dragState = { card, x, y, source, index, startX: x, startY: y };
      notify();
    }
  }

  function handleDragMove(x, y) {
    if (!dragState) return;
    dragState.x = x;
    dragState.y = y;
    notify();
  }

  function handleDragEnd(x, y) {
    if (!dragState) return;
    const { source, index, card } = dragState;
    dragState = null;

    // Determine drop target based on position
    // Simplified: if dropped on board area, play/attack; if on enemy hero, attack hero
    const canvas = document.getElementById('game');
    if (!canvas) { notify(); return; }
    const rect = canvas.getBoundingClientRect();
    const lx = x - rect.left;
    const ly = y - rect.top;

    // Convert to logical coordinates (approximate)
    // This is a simplified version - in practice we'd use the renderer's view transform
    notify();
  }

  // Start game
  function beginGame() {
    screen = SCREEN.PLAY;
    if (player.maxMana < 1) player.maxMana = 1;
    if (opponent.maxMana < 1) opponent.maxMana = 1;
    startTurn(0);
  }

  // Screenshot staging: move the screen without dealing a new game.
  function setScreen(next) { screen = next; notify(); }
  function setTurn(next) { turn = next; }
  // Screenshot staging only: attach presentation extras the renderer draws over the table.
  function setOverlay(next) { overlay = next; }

  return {
    getState,
    subscribe,
    notify,
    beginGame,
    setScreen,
    setTurn,
    setOverlay,
    handleCardClick,
    handleBoardClick,
    handleHeroClick,
    handleEndTurn,
    handleDragStart,
    handleDragMove,
    handleDragEnd,
    // Expose for AI
    _internals: { player, opponent, random, nextInstanceId },
  };
}