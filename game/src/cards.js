// Card definitions and deck building. Every card is pure data; no browser APIs here.

import { CARD_TYPE, TARGET, ELEMENT, DECK_SIZE } from './config.js';

/** Base card fields shared by all cards. */
export const CARD_FIELDS = [
  'id', 'name', 'type', 'element', 'cost',
  'attack', 'health', 'text', 'abilities', 'art',
];

/** Keyword abilities that the engine understands. */
export const ABILITY = {
  TAUNT:        'taunt',        // must be attacked first
  CHARGE:       'charge',       // can attack the turn it's played
  DIVINE_SHIELD:'divine_shield',// ignores first damage
  LIFESTEAL:    'lifesteal',    // heals player for damage dealt
  SPELL_DAMAGE: 'spell_damage', // +1 spell damage
  POISONOUS:    'poisonous',    // kills any creature damaged
  WINDFURY:     'windfury',     // can attack twice per turn
  DEATHRATTLE:  'deathrattle',  // triggers on death
  BATTLECRY:    'battlecry',    // triggers when played from hand
};

/** A card template: all values are numbers or strings; functions are resolved at runtime. */
export function createCard(data) {
  return Object.freeze({
    id: data.id,
    name: data.name,
    type: data.type,
    element: data.element,
    cost: data.cost,
    attack: data.attack ?? 0,
    health: data.health ?? 0,
    text: data.text ?? '',
    abilities: data.abilities ?? [],
    art: data.art ?? {},
    // runtime state (not part of template)
    _instanceId: 0,
    _exhausted: false,
    _attacksThisTurn: 0,
    _divineShield: data.abilities?.includes(ABILITY.DIVINE_SHIELD) ?? false,
    _poisonous: data.abilities?.includes(ABILITY.POISONOUS) ?? false,
    _lifesteal: data.abilities?.includes(ABILITY.LIFESTEAL) ?? false,
    _windfury: data.abilities?.includes(ABILITY.WINDFURY) ?? false,
    _taunt: data.abilities?.includes(ABILITY.TAUNT) ?? false,
    _charge: data.abilities?.includes(ABILITY.CHARGE) ?? false,
    _spellDamage: data.abilities?.includes(ABILITY.SPELL_DAMAGE) ?? false,
    _deathrattle: data.abilities?.includes(ABILITY.DEATHRATTLE) ?? false,
    _battlecry: data.abilities?.includes(ABILITY.BATTLECRY) ?? false,
  });
}

/** Create a fresh instance of a card template for gameplay. */
export function instantiateCard(template, instanceId) {
  const card = { ...template, _instanceId: instanceId };
  // Reset runtime state
  card._exhausted = !card._charge;
  card._attacksThisTurn = 0;
  card._divineShield = template.abilities?.includes(ABILITY.DIVINE_SHIELD) ?? false;
  return Object.freeze(card);
}

/** All collectible cards in the game, keyed by id. */
export const CARD_POOL = {
  // FIRE - Aggressive, direct damage, charge
  fire_1: createCard({ id: 'fire_1', name: 'Ember Sprite', type: CARD_TYPE.CREATURE, element: 'FIRE', cost: 1, attack: 1, health: 2, abilities: [ABILITY.CHARGE], text: 'Charge', art: { shape: 'flame', accent: 'spark' } }),
  fire_2: createCard({ id: 'fire_2', name: 'Flame Imp', type: CARD_TYPE.CREATURE, element: 'FIRE', cost: 2, attack: 3, health: 2, abilities: [], text: '', art: { shape: 'imp', accent: 'horns' } }),
  fire_3: createCard({ id: 'fire_3', name: 'Lava Guardian', type: CARD_TYPE.CREATURE, element: 'FIRE', cost: 3, attack: 2, health: 5, abilities: [ABILITY.TAUNT], text: 'Taunt', art: { shape: 'golem', accent: 'cracks' } }),
  fire_4: createCard({ id: 'fire_4', name: 'Inferno Drake', type: CARD_TYPE.CREATURE, element: 'FIRE', cost: 5, attack: 5, health: 4, abilities: [ABILITY.LIFESTEAL], text: 'Lifesteal', art: { shape: 'drake', accent: 'wings' } }),
  fire_5: createCard({ id: 'fire_5', name: 'Phoenix', type: CARD_TYPE.CREATURE, element: 'FIRE', cost: 7, attack: 6, health: 6, abilities: [ABILITY.DEATHRATTLE], text: 'Deathrattle: Reborn as 3/3', art: { shape: 'phoenix', accent: 'feathers' } }),

  fire_s1: createCard({ id: 'fire_s1', name: 'Fireball', type: CARD_TYPE.SPELL, element: 'FIRE', cost: 2, attack: 0, health: 0, text: 'Deal 4 damage', abilities: [], art: { shape: 'burst', accent: 'sparks' }, spellDamage: 4, target: TARGET.ANY }),
  fire_s2: createCard({ id: 'fire_s2', name: 'Scorch', type: CARD_TYPE.SPELL, element: 'FIRE', cost: 1, attack: 0, health: 0, text: 'Deal 2 damage to a creature', abilities: [], art: { shape: 'scorch', accent: 'embers' }, spellDamage: 2, target: TARGET.CREATURE }),
  fire_s3: createCard({ id: 'fire_s3', name: 'Flame Wave', type: CARD_TYPE.SPELL, element: 'FIRE', cost: 4, attack: 0, health: 0, text: 'Deal 3 damage to all enemy creatures', abilities: [], art: { shape: 'wave', accent: 'ripple' }, spellDamage: 3, target: TARGET.CREATURE, aoe: true }),

  // WATER - Control, freeze, card draw, healing
  water_1: createCard({ id: 'water_1', name: 'Droplet', type: CARD_TYPE.CREATURE, element: 'WATER', cost: 1, attack: 1, health: 3, abilities: [], text: '', art: { shape: 'drop', accent: 'ripple' } }),
  water_2: createCard({ id: 'water_2', name: 'Tidecaller', type: CARD_TYPE.CREATURE, element: 'WATER', cost: 2, attack: 2, health: 3, abilities: [ABILITY.SPELL_DAMAGE], text: 'Spell Damage +1', art: { shape: 'mage', accent: 'staff' } }),
  water_3: createCard({ id: 'water_3', name: 'Coral Defender', type: CARD_TYPE.CREATURE, element: 'WATER', cost: 3, attack: 1, health: 5, abilities: [ABILITY.TAUNT], text: 'Taunt', art: { shape: 'coral', accent: 'polyps' } }),
  water_4: createCard({ id: 'water_4', name: 'Abyssal Leviathan', type: CARD_TYPE.CREATURE, element: 'WATER', cost: 6, attack: 4, health: 8, abilities: [], text: '', art: { shape: 'leviathan', accent: 'tentacles' } }),
  water_5: createCard({ id: 'water_5', name: 'Tidal Dragon', type: CARD_TYPE.CREATURE, element: 'WATER', cost: 8, attack: 7, health: 7, abilities: [ABILITY.WINDFURY], text: 'Windfury', art: { shape: 'dragon', accent: 'scales' } }),

  water_s1: createCard({ id: 'water_s1', name: 'Frost Bolt', type: CARD_TYPE.SPELL, element: 'WATER', cost: 1, attack: 0, health: 0, text: 'Freeze a creature (skip next attack)', abilities: [], art: { shape: 'bolt', accent: 'ice' }, spellFreeze: true, target: TARGET.CREATURE }),
  water_s2: createCard({ id: 'water_s2', name: 'Healing Rain', type: CARD_TYPE.SPELL, element: 'WATER', cost: 2, attack: 0, health: 0, text: 'Restore 6 life', abilities: [], art: { shape: 'rain', accent: 'drops' }, spellHeal: 6, target: TARGET.PLAYER }),
  water_s3: createCard({ id: 'water_s3', name: 'Deep Wisdom', type: CARD_TYPE.SPELL, element: 'WATER', cost: 3, attack: 0, health: 0, text: 'Draw 2 cards', abilities: [], art: { shape: 'scroll', accent: 'glow' }, spellDraw: 2, target: TARGET.PLAYER }),
  water_s4: createCard({ id: 'water_s4', name: 'Tsunami', type: CARD_TYPE.SPELL, element: 'WATER', cost: 5, attack: 0, health: 0, text: 'Return all enemy creatures to hand', abilities: [], art: { shape: 'wave', accent: 'foam' }, spellBounce: true, target: TARGET.CREATURE, aoe: true }),

  // EARTH - Ramp, big stats, taunt, poison
  earth_1: createCard({ id: 'earth_1', name: 'Sapling', type: CARD_TYPE.CREATURE, element: 'EARTH', cost: 1, attack: 1, health: 2, abilities: [], text: '', art: { shape: 'sapling', accent: 'leaf' } }),
  earth_2: createCard({ id: 'earth_2', name: 'Stonehide Boar', type: CARD_TYPE.CREATURE, element: 'EARTH', cost: 2, attack: 3, health: 3, abilities: [], text: '', art: { shape: 'boar', accent: 'tusks' } }),
  earth_3: createCard({ id: 'earth_3', name: 'Ancient Treant', type: CARD_TYPE.CREATURE, element: 'EARTH', cost: 4, attack: 3, health: 6, abilities: [ABILITY.TAUNT], text: 'Taunt', art: { shape: 'treant', accent: 'branches' } }),
  earth_4: createCard({ id: 'earth_4', name: 'Venomous Thorn', type: CARD_TYPE.CREATURE, element: 'EARTH', cost: 3, attack: 2, health: 3, abilities: [ABILITY.POISONOUS], text: 'Poisonous', art: { shape: 'thorn', accent: 'venom' } }),
  earth_5: createCard({ id: 'earth_5', name: 'World Tree', type: CARD_TYPE.CREATURE, element: 'EARTH', cost: 8, attack: 5, health: 10, abilities: [ABILITY.TAUNT, ABILITY.LIFESTEAL], text: 'Taunt, Lifesteal', art: { shape: 'tree', accent: 'roots' } }),

  earth_s1: createCard({ id: 'earth_s1', name: 'Wild Growth', type: CARD_TYPE.SPELL, element: 'EARTH', cost: 1, attack: 0, health: 0, text: 'Gain 1 empty mana crystal', abilities: [], art: { shape: 'seed', accent: 'sprout' }, spellMana: 1, target: TARGET.PLAYER }),
  earth_s2: createCard({ id: 'earth_s2', name: 'Entangling Roots', type: CARD_TYPE.SPELL, element: 'EARTH', cost: 2, attack: 0, health: 0, text: 'Freeze a creature, deal 2 damage', abilities: [], art: { shape: 'roots', accent: 'vines' }, spellDamage: 2, spellFreeze: true, target: TARGET.CREATURE }),
  earth_s3: createCard({ id: 'earth_s3', name: 'Nourish', type: CARD_TYPE.SPELL, element: 'EARTH', cost: 3, attack: 0, health: 0, text: 'Restore 8 life, draw 1 card', abilities: [], art: { shape: 'fruit', accent: 'glow' }, spellHeal: 8, spellDraw: 1, target: TARGET.PLAYER }),

  // AIR - Tempo, windfury, divine shield, bounce
  air_1: createCard({ id: 'air_1', name: 'Cloud Sprite', type: CARD_TYPE.CREATURE, element: 'AIR', cost: 1, attack: 1, health: 1, abilities: [ABILITY.DIVINE_SHIELD], text: 'Divine Shield', art: { shape: 'cloud', accent: 'halo' } }),
  air_2: createCard({ id: 'air_2', name: 'Wind Rider', type: CARD_TYPE.CREATURE, element: 'AIR', cost: 2, attack: 2, health: 2, abilities: [ABILITY.WINDFURY], text: 'Windfury', art: { shape: 'rider', accent: 'wings' } }),
  air_3: createCard({ id: 'air_3', name: 'Sky Golem', type: CARD_TYPE.CREATURE, element: 'AIR', cost: 4, attack: 3, health: 4, abilities: [ABILITY.DIVINE_SHIELD], text: 'Divine Shield', art: { shape: 'golem', accent: 'gears' } }),
  air_4: createCard({ id: 'air_4', name: 'Storm Drake', type: CARD_TYPE.CREATURE, element: 'AIR', cost: 5, attack: 4, health: 4, abilities: [ABILITY.WINDFURY, ABILITY.DIVINE_SHIELD], text: 'Windfury, Divine Shield', art: { shape: 'drake', accent: 'lightning' } }),
  air_5: createCard({ id: 'air_5', name: 'Tempest Elemental', type: CARD_TYPE.CREATURE, element: 'AIR', cost: 7, attack: 6, health: 5, abilities: [ABILITY.WINDFURY, ABILITY.CHARGE], text: 'Windfury, Charge', art: { shape: 'elemental', accent: 'storm' } }),

  air_s1: createCard({ id: 'air_s1', name: 'Gust', type: CARD_TYPE.SPELL, element: 'AIR', cost: 1, attack: 0, health: 0, text: 'Return a creature to hand', abilities: [], art: { shape: 'gust', accent: 'swirl' }, spellBounce: true, target: TARGET.CREATURE }),
  air_s2: createCard({ id: 'air_s2', name: 'Zephyr', type: CARD_TYPE.SPELL, element: 'AIR', cost: 2, attack: 0, health: 0, text: 'Give a creature +2/+2 and Windfury', abilities: [], art: { shape: 'wind', accent: 'feathers' }, spellBuff: { attack: 2, health: 2, windfury: true }, target: TARGET.CREATURE }),
  air_s3: createCard({ id: 'air_s3', name: 'Cyclone', type: CARD_TYPE.SPELL, element: 'AIR', cost: 4, attack: 0, health: 0, text: 'Deal 2 damage to all creatures', abilities: [], art: { shape: 'cyclone', accent: 'debris' }, spellDamage: 2, target: TARGET.CREATURE, aoe: true }),
};

/** Build a 30-card deck from the pool. */
export function buildDeck(random, elementBias = null) {
  const allCards = Object.values(CARD_POOL);
  const creatures = allCards.filter(c => c.type === CARD_TYPE.CREATURE);
  const spells = allCards.filter(c => c.type === CARD_TYPE.SPELL);

  // Bias toward an element if specified
  let pool = allCards;
  if (elementBias) {
    const biased = allCards.filter(c => c.element === elementBias);
    pool = [...biased, ...biased, ...allCards]; // 3x weight for biased element
  }

  const deck = [];
  // Ensure ~20 creatures, ~10 spells
  while (deck.length < 20) {
    const c = creatures[Math.floor(random() * creatures.length)];
    deck.push({ ...c, _instanceId: 0 });
  }
  while (deck.length < DECK_SIZE) {
    const c = spells[Math.floor(random() * spells.length)];
    deck.push({ ...c, _instanceId: 0 });
  }
  // Shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.map((c, i) => ({ ...c, _instanceId: i + 1 }));
}

/** Get a card template by id. */
export function getCardTemplate(id) {
  return CARD_POOL[id];
}