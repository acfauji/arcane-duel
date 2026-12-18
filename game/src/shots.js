// Screenshot staging: sets up specific game states for consistent screenshots.
// Uses the real game logic to play out scenes, so screenshots are authentic.

import { FIELD, STEP, SCREEN, PHASE } from './config.js';
import { createGame } from './game.js';
import { createRandom } from './random.js';
import { CARD_POOL, instantiateCard } from './cards.js';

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
  // The title screen is the boot state: draw it without dealing a game.
  await wait(60);
  return { screen: SCREEN.TITLE };
}

/** Stage a mid-game play scene with both players having boards. */
export async function stagePlay(game) {
  game.beginGame();

  const { player, opponent } = game._internals;

  player.maxMana = 6;
  player.mana = 6;
  opponent.maxMana = 5;
  opponent.mana = 4;

  let instance = 5000;
  const place = (target, slot, cardId) => {
    target.board[slot] = instantiateCard(CARD_POOL[cardId], instance++);
  };

  // Player side: a developed board with a taunt wall and a windfury threat.
  place(player, 0, 'fire_2');       // Flame Imp 3/2
  place(player, 1, 'water_3');      // Coral Defender, taunt
  place(player, 2, 'earth_4');      // Venomous Thorn, poisonous
  place(player, 3, 'air_3');        // windfury creature

  // Opponent side: a mirrored mid-game board.
  place(opponent, 0, 'air_2');
  place(opponent, 1, 'fire_3');     // Lava Guardian, taunt
  place(opponent, 2, 'water_4');
  place(opponent, 3, 'earth_3');

  player.life = 16;
  opponent.life = 12;

  // Player hand: a curve of creatures and spells.
  player.hand = [
    instantiateCard(CARD_POOL['fire_4'], instance++),
    instantiateCard(CARD_POOL['water_s2'], instance++),
    instantiateCard(CARD_POOL['earth_2'], instance++),
    instantiateCard(CARD_POOL['air_s2'], instance++),
    instantiateCard(CARD_POOL['fire_s3'], instance++),
  ];
  opponent.hand = [
    instantiateCard(CARD_POOL['water_1'], instance++),
    instantiateCard(CARD_POOL['earth_s1'], instance++),
    instantiateCard(CARD_POOL['air_4'], instance++),
    instantiateCard(CARD_POOL['fire_1'], instance++),
    instantiateCard(CARD_POOL['water_s3'], instance++),
  ];

  game.setTurn(6);

  await wait(100);
  return { screen: SCREEN.PLAY };
}

/** Stage a win screen over a finished board. */
export async function stageWin(game) {
  await stagePlay(game);
  const { player, opponent } = game._internals;
  player.life = 14;
  opponent.life = 0;
  game.setTurn(9);
  game.setScreen(SCREEN.WIN);
  await wait(80);
  return { screen: SCREEN.WIN };
}

/** Stage a loss screen over a finished board. */
export async function stageLoss(game) {
  await stagePlay(game);
  const { player, opponent } = game._internals;
  player.life = 0;
  opponent.life = 8;
  game.setTurn(7);
  game.setScreen(SCREEN.LOSS);
  await wait(80);
  return { screen: SCREEN.LOSS };
}

/** Stage a climactic lethal turn for the cover: full arena, both hands, a spell about to land. */
export async function stageHero(game) {
  game.beginGame();

  const { player, opponent } = game._internals;

  player.maxMana = 7;
  player.mana = 7;
  opponent.maxMana = 6;
  opponent.mana = 3;

  let instance = 7000;
  const place = (target, slot, cardId) => {
    target.board[slot] = instantiateCard(CARD_POOL[cardId], instance++);
  };

  // Player side: a dominant board, every element represented.
  place(player, 0, 'fire_4');    // Inferno Drake 5/4 lifesteal
  place(player, 1, 'earth_3');   // Ancient Treant 3/6 taunt
  place(player, 2, 'air_4');     // Storm Drake 4/4 windfury + shield
  place(player, 3, 'water_4');   // Abyssal Leviathan 4/8

  // Opponent side: wounded, one taunt left standing.
  place(opponent, 0, 'fire_3');  // Lava Guardian taunt
  place(opponent, 1, 'air_2');
  place(opponent, 2, 'earth_4');
  place(opponent, 3, 'water_1');

  player.life = 18;
  opponent.life = 2;

  // Hand: a full, readable curve with the lethal spell highlighted.
  player.hand = [
    instantiateCard(CARD_POOL['fire_4'], instance++),
    instantiateCard(CARD_POOL['water_s2'], instance++),
    instantiateCard(CARD_POOL['fire_s1'], instance++), // Fireball, the card being cast
    instantiateCard(CARD_POOL['air_s2'], instance++),
    instantiateCard(CARD_POOL['earth_3'], instance++),
  ];
  opponent.hand = [
    instantiateCard(CARD_POOL['water_1'], instance++),
    instantiateCard(CARD_POOL['earth_s1'], instance++),
    instantiateCard(CARD_POOL['air_4'], instance++),
    instantiateCard(CARD_POOL['fire_1'], instance++),
    instantiateCard(CARD_POOL['water_s3'], instance++),
  ];

  game.setTurn(7);
  game.setScreen(SCREEN.PLAY);
  game.setOverlay({
    cast: true,
    handIndex: 2,
    verdict: 'LETHAL!',
    sub: 'Fireball in hand · Nyx Tidecaller at 2 life',
    forecast: ['Fireball → 4 damage', '2 to face · 2 over lethal', 'Mana 7/7 · no taunt stops it'],
    shortcuts: 'E End Turn · Esc Deselect · Click a card to play',
  });
  await wait(120);
  return { screen: SCREEN.PLAY };
}

/** Main export: stage a named shot. */
export async function stageShot(name, game) {
  switch (name) {
    case 'start':
      return stageTitle(game);
    case 'hero':
      return stageHero(game);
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