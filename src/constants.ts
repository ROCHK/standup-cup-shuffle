// Cup Shuffle Game Constants

// Single color for all cups (classic red solo cup style)
export const CUP_COLOR = '#c0392b';

export const GAME_PHASES = {
  SETUP: 'setup',
  COVERING: 'covering',
  SHUFFLING: 'shuffling',
  PICKING: 'picking',
  REVEALING: 'revealing',
} as const;

export type GamePhase = typeof GAME_PHASES[keyof typeof GAME_PHASES];

// Timing constants (in ms)
export const COVER_DURATION = 1200;
export const SHUFFLE_DURATION = 5000;
export const MIN_SHUFFLE_SWAPS = 25;
export const MAX_SHUFFLE_SWAPS = 40;
export const SWAP_DURATION = 220;
export const REVEAL_DELAY = 500;

// Visual constants - will be calculated dynamically based on player count
export const BASE_CUP_WIDTH = 90;
export const BASE_CUP_HEIGHT = 120;
export const NAME_TAG_HEIGHT = 35;
export const MIN_CUP_SPACING = 15;
export const MIN_CUP_WIDTH = 50;
export const MIN_CUP_HEIGHT = 70;
