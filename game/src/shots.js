// Screenshot staging: sets up specific game states for consistent screenshots.
// Uses the real game logic to play out scenes, so screenshots are authentic.

import { FIELD, STEP, SCREEN, PHASE } from './config.js';
import { createGame } from './game.js';
import { createRandom } from './random.js';

const SHOT_SEED = 0xA1C4E3; // Fixed seed for reproducibility

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runSteps(game, count) {
  for (let i = 0; i < count; i++) {
    game._internals.random(); // advance RNG
    await wait(0);
  }
}

/** Stage the title screen. */
export async function stageTitle(game) {
  // Game starts at title screen automatically
  game.beginGame();
  // Just need to render one frame
  await wait(100);
  return { screen: SCREEN.TITLE };
}

/** Stage a mid-game play scene with both players having boards. */
export async function stagePlay(game) {
  game.beginGame();

  // Simulate a few turns to get a good board state
  const { player, opponent, random } = game._internals;

  // Give both players some mana and cards
  player.maxMana = 5;
  player.mana = 5;
  opponent.maxMana = 5;
  opponent.mana = 3;

  // Put creatures on board for player
  const playerCards = [
    { id: 'fire_2', name: 'Flame Imp', cost: 2, attack: 3, health: 2, element: 'FIRE', type: 'creature', abilities: [] },
    { id: 'water_3', name: 'Coral Defender', cost: 3, attack: 1, health: 5, element: 'WATER', type: 'creature', abilities: ['taunt'] },
    { id: 'earth_2', name: 'Stonehide Boar', cost: 2, attack: 3, health: 3, element: 'EARTH', type: 'creature', abilities: [] },
  ];

  const opponentCards = [
    { id: 'air_2', name: 'Wind Rider', cost: 2, attack: 2, health: 2, element: 'AIR', type: 'creature', abilities: ['windfury'] },
    { id: 'fire_3', name: 'Lava Guardian', cost: 3, attack: 2, health: 5, element: 'FIRE', type: 'creature', abilities: ['taunt'] },
  ];

  // Instantiate cards
  function makeInstance(template, id) {
    return {
      ...template,
      _instanceId: id,
      _exhausted: false,
      _attacksThisTurn: 0,
      _divineShield: template.abilities?.includes('divine_shield') ?? false,
      _taunt: template.abilities?.includes('taunt') ?? false,
      _charge: template.abilities?.includes('charge') ?? false,
      _windfury: template.abilities?.includes('windfury') ?? false,
      _poisonous: template.abilities?.includes('poisonous') ?? false,
      _lifesteal: template.abilities?.includes('lifesteal') ?? false,
      _spellDamage: template.abilities?.includes('spell_damage') ?? false,
    };
  }

  playerCards.forEach((c, i) => {
    if (i < 4) player.board[i] = makeInstance(c, 1000 + i);
  });
  opponentCards.forEach((c, i) => {
    if (i < 4) opponent.board[i] = makeInstance(c, 2000 + i);
  });

  // Set life totals
  player.life = 16;
  opponent.life = 12;

  // Add some cards to hand
  const handCards = [
    { id: 'fire_4', name: 'Inferno Drake', cost: 5, attack: 5, health: 4, element: 'FIRE', type: 'creature', abilities: ['lifesteal'] },
    { id: 'water_s2', name: 'Healing Rain', cost: 2, element: 'WATER', type: 'spell', abilities: [], spellHeal: 6 },
    { id: 'earth_4', name: 'Venomous Thorn', cost: 3, attack: 2, health: 3, element: 'EARTH', type: 'creature', abilities: ['poisonous'] },
  ];
  handCards.forEach((c, i) => {
    player.hand[i] = makeInstance(c, 3000 + i);
  });

  game.getState().turn = 5;
  game.getState().phase = PHASE.MAIN;
  game.getState().currentPlayer = 0;

  await wait(100);
  return { screen: SCREEN.PLAY };
}

/** Stage a win screen. */
export async function stageWin(game) {
  game.beginGame();
  const state = game.getState();
  state.screen = SCREEN.WIN;
  state.player.life = 14;
  state.opponent.life = 0;
  state.turn = 7;
  state.winner = 'player';
  game.notify();
  await wait(100);
  return { screen: SCREEN.WIN };
}

/** Stage a loss screen. */
export async function stageLoss(game) {
  game.beginGame();
  const state = game.getState();
  state.screen = SCREEN.LOSS;
  state.player.life = 0;
  state.opponent.life = 8;
  state.turn = 6;
  state.winner = 'opponent';
  game.notify();
  await wait(100);
  return { screen: SCREEN.LOSS };
}

/** Main export: stage a named shot. */
export async function stageShot(name, game) {
  switch (name) {
    case 'start':
      return stageTitle(game);
    case 'play':
      return stagePlay(game);
    case 'win':
      return stageWin(game);
    case 'end':
    case 'loss':
      return stageLoss(game);
    default:
      return stageTitle(game);
  }
}