import {
  CUP_COLOR,
  GAME_PHASES,
  type GamePhase,
  COVER_DURATION,
  MIN_SHUFFLE_SWAPS,
  MAX_SHUFFLE_SWAPS,
  SWAP_DURATION,
  REVEAL_DELAY,
  BASE_CUP_WIDTH,
  BASE_CUP_HEIGHT,
  NAME_TAG_HEIGHT,
  MIN_CUP_SPACING,
  MIN_CUP_WIDTH,
  MIN_CUP_HEIGHT,
} from './constants';

// Dynamic cup dimensions based on player count
let cupWidth = BASE_CUP_WIDTH;
let cupHeight = BASE_CUP_HEIGHT;
let cupSpacing = MIN_CUP_SPACING;

interface Cup {
  id: number;
  name: string;
  x: number;
  y: number;
  targetX: number;
  liftY: number; // How much the cup is lifted (0 = down, 1 = up)
}

interface GameState {
  phase: GamePhase;
  cups: Cup[];
  selectedCupId: number | null;
  winnerId: number;
  shuffleMoves: { from: number; to: number }[];
  currentSwapIndex: number;
  swapStartTime: number;
}

let canvas: HTMLCanvasElement;
let ctx: CanvasRenderingContext2D;
let gameState: GameState;
let animationId: number | null = null;
let phaseStartTime: number = 0;

// DOM Elements
let inputScreen: HTMLElement;
let gameScreen: HTMLElement;
let resultScreen: HTMLElement;
let namesInput: HTMLTextAreaElement;
let startBtn: HTMLElement;
let restartBtn: HTMLElement;
let phaseText: HTMLElement;
let instructionText: HTMLElement;
let winnerName: HTMLElement;
let confettiContainer: HTMLElement;

function initElements(): void {
  inputScreen = document.getElementById('input-screen')!;
  gameScreen = document.getElementById('game-screen')!;
  resultScreen = document.getElementById('result-screen')!;
  namesInput = document.getElementById('names-input') as HTMLTextAreaElement;
  startBtn = document.getElementById('start-btn')!;
  restartBtn = document.getElementById('restart-btn')!;
  phaseText = document.getElementById('phase-text')!;
  instructionText = document.getElementById('instruction-text')!;
  winnerName = document.getElementById('winner-name')!;
  confettiContainer = document.getElementById('confetti-container')!;
  canvas = document.getElementById('stage') as HTMLCanvasElement;
  ctx = canvas.getContext('2d')!;
}

function showScreen(screen: 'input' | 'game' | 'result'): void {
  inputScreen.classList.remove('active');
  gameScreen.classList.remove('active');
  resultScreen.classList.remove('active');
  
  switch (screen) {
    case 'input':
      inputScreen.classList.add('active');
      break;
    case 'game':
      gameScreen.classList.add('active');
      break;
    case 'result':
      resultScreen.classList.add('active');
      break;
  }
}

function getNames(): string[] {
  const text = namesInput.value.trim();
  if (!text) return [];
  
  return text
    .split('\n')
    .map(name => name.trim())
    .filter(name => name.length > 0);
}

function resizeCanvas(): void {
  const container = canvas.parentElement!;
  canvas.width = container.clientWidth;
  canvas.height = container.clientHeight;
}

function calculateCupDimensions(playerCount: number): void {
  const availableWidth = canvas.width - 40; // 20px padding on each side
  
  // Calculate max cup width that fits all players
  const maxCupWidth = (availableWidth - (playerCount - 1) * MIN_CUP_SPACING) / playerCount;
  
  // Clamp between min and base sizes
  cupWidth = Math.max(MIN_CUP_WIDTH, Math.min(BASE_CUP_WIDTH, maxCupWidth));
  cupHeight = MIN_CUP_HEIGHT + (cupWidth - MIN_CUP_WIDTH) / (BASE_CUP_WIDTH - MIN_CUP_WIDTH) * (BASE_CUP_HEIGHT - MIN_CUP_HEIGHT);
  
  // Adjust spacing based on remaining space
  const totalCupWidth = playerCount * cupWidth;
  const remainingSpace = availableWidth - totalCupWidth;
  cupSpacing = Math.max(MIN_CUP_SPACING, remainingSpace / (playerCount - 1 || 1));
}

function createCups(names: string[]): Cup[] {
  calculateCupDimensions(names.length);
  
  const totalWidth = names.length * cupWidth + (names.length - 1) * cupSpacing;
  const startX = (canvas.width - totalWidth) / 2 + cupWidth / 2;
  const baseY = canvas.height - 100;
  
  return names.map((name, i) => ({
    id: i,
    name,
    x: startX + i * (cupWidth + cupSpacing),
    y: baseY,
    targetX: startX + i * (cupWidth + cupSpacing),
    liftY: 1, // Start lifted to show names
  }));
}

function generateShuffleMoves(cupCount: number): { from: number; to: number }[] {
  const moves: { from: number; to: number }[] = [];
  const numSwaps = MIN_SHUFFLE_SWAPS + Math.floor(Math.random() * (MAX_SHUFFLE_SWAPS - MIN_SHUFFLE_SWAPS));
  
  for (let i = 0; i < numSwaps; i++) {
    let from = Math.floor(Math.random() * cupCount);
    let to = Math.floor(Math.random() * cupCount);
    // Ensure different positions
    while (to === from) {
      to = Math.floor(Math.random() * cupCount);
    }
    moves.push({ from, to });
  }
  
  return moves;
}

function drawCup(cup: Cup, showName: boolean): void {
  const liftAmount = cup.liftY * (cupHeight * 0.7);
  const cupTop = cup.y - cupHeight - liftAmount;
  const cupBottom = cup.y - liftAmount;
  
  // Dynamic font size based on cup width
  const fontSize = Math.max(10, Math.min(16, cupWidth * 0.18));
  
  // Draw name tag if visible (cup is lifted)
  if (showName && cup.liftY > 0.3) {
    const nameAlpha = Math.min(1, (cup.liftY - 0.3) / 0.7);
    ctx.save();
    ctx.globalAlpha = nameAlpha;
    
    // Name background
    ctx.fillStyle = 'rgba(26, 10, 46, 0.9)';
    const tagWidth = Math.max(cupWidth, 60);
    const tagHeight = Math.max(NAME_TAG_HEIGHT * (cupWidth / BASE_CUP_WIDTH), 25);
    ctx.beginPath();
    ctx.roundRect(cup.x - tagWidth / 2 - 5, cup.y - tagHeight - 5, tagWidth + 10, tagHeight + 10, 6);
    ctx.fill();
    
    // Border
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Name text
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${fontSize}px Fredoka`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Truncate name if too long
    let displayName = cup.name;
    const maxTextWidth = tagWidth - 10;
    if (ctx.measureText(displayName).width > maxTextWidth) {
      while (ctx.measureText(displayName + '…').width > maxTextWidth && displayName.length > 0) {
        displayName = displayName.slice(0, -1);
      }
      displayName += '…';
    }
    ctx.fillText(displayName, cup.x, cup.y - tagHeight / 2);
    
    ctx.restore();
  }
  
  // Cup shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cup.x, cup.y + 5, cupWidth / 2 + 5, 12 * (cupWidth / BASE_CUP_WIDTH), 0, 0, Math.PI * 2);
  ctx.fill();
  
  // Cup body (trapezoid shape)
  const topWidth = cupWidth * 0.7;
  const bottomWidth = cupWidth;
  
  // Main cup gradient - all cups same color
  const gradient = ctx.createLinearGradient(cup.x - bottomWidth / 2, 0, cup.x + bottomWidth / 2, 0);
  gradient.addColorStop(0, shadeColor(CUP_COLOR, -30));
  gradient.addColorStop(0.3, CUP_COLOR);
  gradient.addColorStop(0.7, shadeColor(CUP_COLOR, 20));
  gradient.addColorStop(1, shadeColor(CUP_COLOR, -20));
  
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(cup.x - bottomWidth / 2, cupBottom);
  ctx.lineTo(cup.x - topWidth / 2, cupTop);
  ctx.lineTo(cup.x + topWidth / 2, cupTop);
  ctx.lineTo(cup.x + bottomWidth / 2, cupBottom);
  ctx.closePath();
  ctx.fill();
  
  // Cup rim
  const rimHeight = Math.max(8, 12 * (cupWidth / BASE_CUP_WIDTH));
  ctx.fillStyle = shadeColor(CUP_COLOR, 30);
  ctx.beginPath();
  ctx.ellipse(cup.x, cupTop, topWidth / 2, rimHeight, 0, 0, Math.PI * 2);
  ctx.fill();
  
  // Inner rim (darker)
  ctx.fillStyle = shadeColor(CUP_COLOR, -40);
  ctx.beginPath();
  ctx.ellipse(cup.x, cupTop, topWidth / 2 - 4, rimHeight * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  
  // Cup base
  ctx.fillStyle = shadeColor(CUP_COLOR, -20);
  ctx.beginPath();
  ctx.ellipse(cup.x, cupBottom, bottomWidth / 2, 8 * (cupWidth / BASE_CUP_WIDTH), 0, 0, Math.PI * 2);
  ctx.fill();
  
  // Highlight stripe
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = Math.max(2, 3 * (cupWidth / BASE_CUP_WIDTH));
  ctx.beginPath();
  ctx.moveTo(cup.x - bottomWidth / 4, cupBottom - 8);
  ctx.lineTo(cup.x - topWidth / 4, cupTop + 12);
  ctx.stroke();
}

function shadeColor(color: string, percent: number): string {
  const num = parseInt(color.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.max(0, Math.min(255, (num >> 16) + amt));
  const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amt));
  const B = Math.max(0, Math.min(255, (num & 0x0000ff) + amt));
  return `#${((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
}

function render(): void {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Draw all cups
  const showNames = gameState.phase === GAME_PHASES.SETUP || 
                    gameState.phase === GAME_PHASES.COVERING ||
                    gameState.phase === GAME_PHASES.REVEALING;
  
  // Draw numbers above cups during picking phase (sorted by position left to right)
  if (gameState.phase === GAME_PHASES.PICKING) {
    const numberSize = Math.max(24, Math.min(40, cupWidth * 0.5));
    const numberY = canvas.height - 100 - cupHeight - 50;
    
    // Sort cups by x position to assign numbers left-to-right
    const sortedCups = [...gameState.cups].sort((a, b) => a.x - b.x);
    
    for (let i = 0; i < sortedCups.length; i++) {
      const cup = sortedCups[i];
      const isHovered = cup.id === gameState.selectedCupId;
      
      // Number circle background
      ctx.beginPath();
      ctx.arc(cup.x, numberY, numberSize / 2 + 8, 0, Math.PI * 2);
      ctx.fillStyle = isHovered ? '#fbbf24' : 'rgba(124, 58, 237, 0.8)';
      ctx.fill();
      ctx.strokeStyle = isHovered ? '#fff' : '#fbbf24';
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Number text (i + 1 since we sorted by position)
      ctx.fillStyle = isHovered ? '#1a0a2e' : '#fff';
      ctx.font = `bold ${numberSize}px Fredoka`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), cup.x, numberY);
    }
  }
  
  for (const cup of gameState.cups) {
    drawCup(cup, showNames);
  }
  
  // Draw selection indicator in picking phase
  if (gameState.phase === GAME_PHASES.PICKING && gameState.selectedCupId !== null) {
    const cup = gameState.cups.find(c => c.id === gameState.selectedCupId);
    if (cup) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.ellipse(cup.x, cup.y + 8, cupWidth / 2 + 12, 20 * (cupWidth / BASE_CUP_WIDTH), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function update(currentTime: number): void {
  const elapsed = currentTime - phaseStartTime;
  
  switch (gameState.phase) {
    case GAME_PHASES.SETUP:
      // Names visible, wait a moment then cover
      if (elapsed > 2000) {
        startPhase(GAME_PHASES.COVERING);
      }
      break;
      
    case GAME_PHASES.COVERING:
      // Animate cups lowering
      const coverProgress = Math.min(1, elapsed / COVER_DURATION);
      const easedCover = easeInOutQuad(coverProgress);
      
      for (const cup of gameState.cups) {
        cup.liftY = 1 - easedCover;
      }
      
      if (coverProgress >= 1) {
        startPhase(GAME_PHASES.SHUFFLING);
      }
      break;
      
    case GAME_PHASES.SHUFFLING:
      // Process shuffle moves
      if (gameState.currentSwapIndex < gameState.shuffleMoves.length) {
        const swapElapsed = currentTime - gameState.swapStartTime;
        const swapProgress = Math.min(1, swapElapsed / SWAP_DURATION);
        const easedSwap = easeInOutQuad(swapProgress);
        
        const move = gameState.shuffleMoves[gameState.currentSwapIndex];
        const cup1 = gameState.cups.find(c => c.id === move.from);
        const cup2 = gameState.cups.find(c => c.id === move.to);
        
        if (cup1 && cup2) {
          // Interpolate positions
          cup1.x = cup1.targetX + (cup2.targetX - cup1.targetX) * easedSwap;
          cup2.x = cup2.targetX + (cup1.targetX - cup2.targetX) * easedSwap;
          
          // Add arc motion (cups go up in middle of swap) - scale with cup size
          const arcHeight = Math.max(20, 30 * (cupHeight / BASE_CUP_HEIGHT));
          const arcProgress = Math.sin(swapProgress * Math.PI);
          cup1.y = (canvas.height - 100) - arcHeight * arcProgress;
          cup2.y = (canvas.height - 100) - arcHeight * arcProgress;
        }
        
        if (swapProgress >= 1) {
          // Complete the swap
          if (cup1 && cup2) {
            const temp = cup1.targetX;
            cup1.targetX = cup2.targetX;
            cup2.targetX = temp;
            cup1.x = cup1.targetX;
            cup2.x = cup2.targetX;
            cup1.y = canvas.height - 100;
            cup2.y = canvas.height - 100;
            
            // Swap IDs for tracking
            const tempId = cup1.id;
            cup1.id = cup2.id;
            cup2.id = tempId;
          }
          
          gameState.currentSwapIndex++;
          gameState.swapStartTime = currentTime;
        }
      } else {
        // Shuffling complete
        startPhase(GAME_PHASES.PICKING);
      }
      break;
      
    case GAME_PHASES.PICKING:
      // Wait for user input
      break;
      
    case GAME_PHASES.REVEALING:
      // Lift all cups
      const revealProgress = Math.min(1, elapsed / 1000);
      const easedReveal = easeInOutQuad(revealProgress);
      
      for (const cup of gameState.cups) {
        cup.liftY = easedReveal;
      }
      
      if (revealProgress >= 1 && elapsed > 2500) {
        showResult();
      }
      break;
  }
}

function startPhase(phase: GamePhase): void {
  gameState.phase = phase;
  phaseStartTime = performance.now();
  
  switch (phase) {
    case GAME_PHASES.SETUP:
      phaseText.textContent = '👀 Remember the names!';
      instructionText.textContent = 'Watch carefully where everyone is...';
      break;
    case GAME_PHASES.COVERING:
      phaseText.textContent = '🎩 Covering up!';
      instructionText.textContent = 'The cups are coming down...';
      break;
    case GAME_PHASES.SHUFFLING:
      phaseText.textContent = '🌀 Shuffling!';
      instructionText.textContent = 'Keep your eyes on the cups!';
      gameState.shuffleMoves = generateShuffleMoves(gameState.cups.length);
      gameState.currentSwapIndex = 0;
      gameState.swapStartTime = performance.now();
      break;
    case GAME_PHASES.PICKING:
      phaseText.textContent = '👆 Pick a cup!';
      instructionText.textContent = 'Click on a cup to select the standup lead!';
      canvas.style.cursor = 'pointer';
      break;
    case GAME_PHASES.REVEALING:
      phaseText.textContent = '🎉 Revealing!';
      instructionText.textContent = 'And the chosen one is...';
      canvas.style.cursor = 'default';
      break;
  }
}

function gameLoop(currentTime: number): void {
  update(currentTime);
  render();
  
  if (gameState.phase !== GAME_PHASES.REVEALING || 
      (currentTime - phaseStartTime) < 3000) {
    animationId = requestAnimationFrame(gameLoop);
  }
}

function handleCanvasClick(e: MouseEvent): void {
  if (gameState.phase !== GAME_PHASES.PICKING) return;
  
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  
  // Check which cup was clicked
  for (const cup of gameState.cups) {
    const dx = x - cup.x;
    const dy = y - (cup.y - cupHeight / 2);
    
    if (Math.abs(dx) < cupWidth / 2 + 10 && Math.abs(dy) < cupHeight / 2 + 20) {
      // Cup clicked - this is the winner!
      gameState.selectedCupId = cup.id;
      gameState.winnerId = cup.id;
      
      setTimeout(() => {
        startPhase(GAME_PHASES.REVEALING);
      }, REVEAL_DELAY);
      
      canvas.style.cursor = 'default';
      phaseText.textContent = '✨ Great choice!';
      instructionText.textContent = 'Let\'s see who you picked...';
      break;
    }
  }
}

function handleCanvasHover(e: MouseEvent): void {
  if (gameState.phase !== GAME_PHASES.PICKING) return;
  
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  
  let hoveredCup: Cup | null = null;
  
  for (const cup of gameState.cups) {
    const dx = x - cup.x;
    const dy = y - (cup.y - cupHeight / 2);
    
    if (Math.abs(dx) < cupWidth / 2 + 10 && Math.abs(dy) < cupHeight / 2 + 20) {
      hoveredCup = cup;
      break;
    }
  }
  
  gameState.selectedCupId = hoveredCup?.id ?? null;
}

function createConfetti(): void {
  confettiContainer.innerHTML = '';
  const colors = ['#fbbf24', '#ef4444', '#10b981', '#06b6d4', '#8b5cf6', '#ec4899'];
  
  for (let i = 0; i < 80; i++) {
    const confetti = document.createElement('div');
    confetti.className = 'confetti';
    confetti.style.left = `${Math.random() * 100}%`;
    confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    confetti.style.animationDelay = `${Math.random() * 2}s`;
    confetti.style.animationDuration = `${3 + Math.random() * 2}s`;
    
    if (Math.random() > 0.5) {
      confetti.style.borderRadius = '50%';
    } else {
      confetti.style.width = '8px';
      confetti.style.height = '14px';
    }
    
    confettiContainer.appendChild(confetti);
  }
}

function showResult(): void {
  // Find the winner (the name under the selected cup position)
  const selectedCup = gameState.cups.find(c => c.id === gameState.winnerId);
  
  if (selectedCup) {
    winnerName.textContent = selectedCup.name;
    createConfetti();
    showScreen('result');
  }
}

function startGame(): void {
  const names = getNames();
  
  if (names.length < 2) {
    namesInput.style.animation = 'shake 0.5s ease-in-out';
    namesInput.style.borderColor = '#ef4444';
    setTimeout(() => {
      namesInput.style.animation = '';
      namesInput.style.borderColor = '';
    }, 500);
    return;
  }
  
  showScreen('game');
  
  // Wait for screen to be visible then set up
  requestAnimationFrame(() => {
    resizeCanvas();
    
    gameState = {
      phase: GAME_PHASES.SETUP,
      cups: createCups(names),
      selectedCupId: null,
      winnerId: 0,
      shuffleMoves: [],
      currentSwapIndex: 0,
      swapStartTime: 0,
    };
    
    startPhase(GAME_PHASES.SETUP);
    
    if (animationId) {
      cancelAnimationFrame(animationId);
    }
    animationId = requestAnimationFrame(gameLoop);
  });
}

function restartGame(): void {
  if (animationId) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
  
  confettiContainer.innerHTML = '';
  showScreen('input');
}

export function initGame(): void {
  initElements();
  
  // Event listeners
  startBtn.addEventListener('click', startGame);
  restartBtn.addEventListener('click', restartGame);
  canvas.addEventListener('click', handleCanvasClick);
  canvas.addEventListener('mousemove', handleCanvasHover);
  
  // Handle resize
  window.addEventListener('resize', () => {
    if (gameState && gameScreen.classList.contains('active')) {
      resizeCanvas();
      // Recalculate cup dimensions and positions
      calculateCupDimensions(gameState.cups.length);
      const totalWidth = gameState.cups.length * cupWidth + (gameState.cups.length - 1) * cupSpacing;
      const startX = (canvas.width - totalWidth) / 2 + cupWidth / 2;
      const baseY = canvas.height - 100;
      
      gameState.cups.forEach((cup, i) => {
        const newX = startX + i * (cupWidth + cupSpacing);
        cup.x = newX;
        cup.targetX = newX;
        cup.y = baseY;
      });
    }
  });
  
  showScreen('input');
}
