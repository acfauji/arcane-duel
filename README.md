# Arcane Duel

An elemental card battler for the make.fun "Make the best card game" bounty.

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/acfauji/arcane-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/acfauji/arcane-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

## Play

Open `game/index.html` in a desktop browser, or run locally:

```bash
node serve.ts
# then open http://localhost:8080
```

## Screenshots

| Hero (cover) | Title | Victory | Defeat |
|--------------|-------|---------|--------|
| ![Hero](screenshots/1-hero.jpg) | ![Title](screenshots/2-title.jpg) | ![Victory](screenshots/3-victory.jpg) | ![Defeat](screenshots/4-defeat.jpg) |

## Game Features

- **4 Elements**: Fire (aggro), Water (control), Earth (ramp/taunt), Air (tempo/windfury)
- **40+ Unique Cards**: Creatures with keywords (Taunt, Charge, Divine Shield, Windfury, Poisonous, Lifesteal) and Spells
- **Mana System**: Gain 1 mana per turn up to 10, strategic curve management
- **Board Combat**: 4 slots per side, creature positioning matters
- **Strategic AI**: Plays cards, attacks optimally, targets efficiently
- **Polished Visuals**: Card animations, element-themed art, damage/heal numbers, mana crystal pulses

## Controls

- **Click card in hand** → Select to play
- **Click board slot / enemy creature** → Target for spell or attack
- **Click enemy hero portrait** → Attack face (if no Taunt)
- **Click "End Turn"** → Pass turn
- **Keyboard**: `E` or `T` to end turn, `Esc` to deselect

## Development

Built with vanilla TypeScript/JavaScript (Node 22), no external dependencies. All game logic, rendering, and AI in `game/src/`.

## License

MIT