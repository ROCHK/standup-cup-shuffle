# 🎪 Cup Shuffle - Who Runs Standup?

A fun shell game to randomly pick who leads the standup meeting! Perfect for remote teams on video calls.

## How It Works

1. **Enter names** - Add your team members (one per line, no limit!)
2. **Watch the setup** - Names appear under cups, then get covered
3. **Shuffle!** - Cups rapidly swap positions
4. **Pick a cup** - Numbers appear above each cup for easy calling on video calls
5. **Reveal** - All cups lift to show who was chosen!

## Features

- 🎯 **Numbered cups** - Easy for remote teams to call out "Pick number 3!"
- 📱 **Responsive** - Works on any screen size
- 🎨 **Carnival theme** - Fun purple/pink/yellow aesthetic
- ♾️ **Unlimited players** - Cups automatically resize to fit everyone

## Running Locally

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Deploying to GitHub Pages

1. Update `base` in `vite.config.ts` to match your repo name:
   ```ts
   base: '/your-repo-name/',
   ```

2. Push to GitHub and enable Pages:
   - Go to **Settings** → **Pages**
   - Source: **GitHub Actions**

3. The included workflow (`.github/workflows/deploy.yml`) auto-deploys on push to `main`

## Tech Stack

- TypeScript
- Vite
- HTML Canvas for animations
- Zero dependencies beyond Vite

## Customizing

Adjust timing in `src/constants.ts`:
- `SWAP_DURATION` - Speed of each cup swap (ms)
- `MIN_SHUFFLE_SWAPS` / `MAX_SHUFFLE_SWAPS` - Number of swaps
- `COVER_DURATION` - How long cups take to lower

---

Good luck picking the standup lead! 🏆
