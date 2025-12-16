# Standup Champion Arena

A fantasy-themed autobattler game to decide who runs the standup meeting!

## How It Works

1. Enter the names of your team members (one per line)
2. Click "Begin Battle" to start a 30-second epic showdown
3. Each person becomes a random fantasy hero class (Warrior, Mage, Rogue, Paladin, Ranger, or Necromancer)
4. Heroes automatically fight each other in the arena
5. The last hero standing (or the one with the most HP when time runs out) wins
6. The winner runs the standup next week!

## Running the Game

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Build for production
npm run build
```

## Hero Classes

| Class | HP | Attack | Speed | Cooldown |
|-------|-----|--------|-------|----------|
| ⚔️ Warrior | 120 | 15 | Slow | 1.2s |
| 🔮 Mage | 80 | 22 | Slow | 1.5s |
| 🗡️ Rogue | 90 | 18 | Fast | 0.8s |
| 🛡️ Paladin | 140 | 12 | Slow | 1.4s |
| 🏹 Ranger | 85 | 20 | Fast | 1.0s |
| 💀 Necromancer | 75 | 25 | Slow | 1.6s |

## Tech Stack

- TypeScript
- Vite
- HTML Canvas for rendering
- No external game frameworks

Enjoy the battle! ⚔️

