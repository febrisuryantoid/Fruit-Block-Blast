
import { FruitType, BlockShape, LevelData } from './types';

export const GRID_SIZE = 8;

// Color Palette Mapping matching the Candy Design
export const COLORS = {
  background: 'bg-[radial-gradient(circle_at_top,_#f472b6,_#c084fc,_#a855f7)]', // Pink to Purple radial
  panel: 'bg-white/20 backdrop-blur-lg',
  gridContainer: 'bg-[#6b21a8]', // Deep Purple
  gridCell: 'bg-[#581c87]', // Darker Purple for empty cells
};

// Fruit Emoji/Asset Map
export const FRUITS: Record<FruitType, string> = {
  APPLE: '🍎',
  BANANA: '🍌',
  ORANGE: '🍊',
  STRAWBERRY: '🍓',
  GRAPE: '🍇',
  WATERMELON: '🍉',
  PINEAPPLE: '🍍',
};

// More vibrant candy colors for blocks
export const FRUIT_COLORS: Record<FruitType, string> = {
  APPLE: 'bg-gradient-to-br from-red-400 to-red-600 border-red-300',
  BANANA: 'bg-gradient-to-br from-yellow-300 to-yellow-500 border-yellow-200',
  ORANGE: 'bg-gradient-to-br from-orange-400 to-orange-600 border-orange-300',
  STRAWBERRY: 'bg-gradient-to-br from-pink-400 to-rose-600 border-pink-300',
  GRAPE: 'bg-gradient-to-br from-purple-400 to-purple-600 border-purple-300',
  WATERMELON: 'bg-gradient-to-br from-green-400 to-emerald-600 border-green-300',
  PINEAPPLE: 'bg-gradient-to-br from-yellow-400 to-amber-600 border-amber-300',
};

// Tetris-like shapes
export const SHAPES: BlockShape[] = [
  { id: '1x1', matrix: [[1]] },
  { id: '1x2', matrix: [[1, 1]] },
  { id: '2x1', matrix: [[1], [1]] },
  { id: '1x3', matrix: [[1, 1, 1]] },
  { id: '3x1', matrix: [[1], [1], [1]] },
  { id: '2x2', matrix: [[1, 1], [1, 1]] },
  { id: 'L', matrix: [[1, 0], [1, 0], [1, 1]] },
  { id: 'T', matrix: [[1, 1, 1], [0, 1, 0]] },
  { id: 'Z', matrix: [[1, 1, 0], [0, 1, 1]] },
];

export const INITIAL_LEVELS: LevelData[] = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  targetScore: (i + 1) * 800, // Score requirement
  targetLines: 5 + (i * 2),   // Line requirement: Level 1=5 lines, Level 2=7 lines, etc.
  unlocked: i === 0,
  stars: 0,
}));

export const POINTS = {
  BLOCK_PLACED: 10,
  LINE_CLEARED: 100,
  COMBO_MULTIPLIER: 1.5, // 2 lines = 200 * 1.5
  ALL_CLEAR: 3000, // Massive bonus for clearing the board
};
