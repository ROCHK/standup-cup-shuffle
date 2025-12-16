import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  publicDir: 'public',
  // Set base to your repo name for GitHub Pages (e.g., '/cup-shuffle/')
  // Leave as '/' if deploying to a custom domain or root
  base: '/standup-cup-shuffle/',
  build: {
    outDir: 'dist',
  },
});

