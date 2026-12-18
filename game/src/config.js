// All tuning, colours, and constants in one place. The logical playfield is 1280x720;
// the renderer scales it to fit the window, so no rule below depends on screen size.

export const FIELD = { width: 1280, height: 720 };

export const STEP = 1 / 60;                 // fixed simulation step (60 Hz)

export const START_LIFE = 20;
export const MAX_MANA = 10;
export const START_HAND = 4;
export const HAND_LIMIT = 8;
export const BOARD_SLOTS = 4;               // creatures per side
export const DECK_SIZE = 30;

export const CARD = {
  width: 140,
  height: 200,
  cornerRadius: 8,
  manaGemSize: 24,
  statBox: 28,
};

export const LANE = {
  playerY: 480,      // player creature row (bottom)
  opponentY: 120,    // opponent creature row (top)
  slotGap: 20,
  firstX: 120,
};

export const HAND = {
  y: 640,
  fanRadius: 320,
  fanAngle: 0.6,
  hoverLift: 30,
  drawDuration: 0.35,
  playDuration: 0.45,
};

export const ANIM = {
  attackLunge: 0.18,
  attackReturn: 0.12,
  damageFlash: 0.35,
  deathFade: 0.5,
  manaPulse: 0.6,
  turnTransition: 0.4,
};

export const ELEMENT = {
  FIRE:  { name: 'Fire',  color: '#ff4d4d', glow: '#ff8844', text: '#fff',  bg: '#3d1a1a', border: '#ff6644' },
  WATER: { name: 'Water', color: '#4488ff', glow: '#44ddff', text: '#fff',  bg: '#1a1a3d', border: '#4488ff' },
  EARTH: { name: 'Earth', color: '#66cc66', glow: '#88ff88', text: '#fff',  bg: '#1a2d1a', border: '#66cc66' },
  AIR:   { name: 'Air',   color: '#aaaaff', glow: '#ccccee', text: '#222',  bg: '#e8e8f0', border: '#8888cc' },
};

export const PALETTE = {
  backdrop:      '#0d0d14',
  board:         '#1a1a2e',
  boardAccent:   '#2a2a4a',
  handBg:        '#141420',
  handBorder:    '#3a3a5a',
  text:          '#f0f0f8',
  textDim:       '#8888a0',
  textDark:      '#222233',
  lifeFill:      '#e84444',
  lifeEmpty:     '#3a1a1a',
  manaFill:      '#44aaff',
  manaEmpty:     '#1a2a3a',
  manaGlow:      '#88ccff',
  button:        '#2a2a4a',
  buttonHover:   '#3a3a6a',
  buttonActive:  '#4a4a8a',
  highlight:     '#ffdd44',
  damage:        '#ff4444',
  heal:          '#44ff88',
  shield:        '#44aaff',
  turnArrow:     '#ffdd44',
  vs:            '#666688',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_MONO = '"JetBrains Mono", "Fira Code", monospace';

export const Z = {
  board: 0,
  creature: 1,
  cardInHand: 2,
  draggingCard: 10,
  damageNumber: 20,
  uiPanel: 5,
  screenPanel: 100,
};

export const SCREEN = {
  TITLE: 'title',
  PLAY: 'play',
  WIN: 'win',
  LOSS: 'loss',
};

export const PHASE = {
  DRAW: 'draw',
  MAIN: 'main',
  COMBAT: 'combat',
  END: 'end',
};

export const CARD_TYPE = {
  CREATURE: 'creature',
  SPELL: 'spell',
};

export const TARGET = {
  NONE: 'none',
  CREATURE: 'creature',
  PLAYER: 'player',
  ANY: 'any',
};