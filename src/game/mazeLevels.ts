/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// 15 cols x 11 rows crisp arcade Pac-Man maze layouts for Cinema Quest!
// '#' = neon theater wall
// '.' = popcorn pellet
// 'o' = golden movie reel power pellet
// ' ' = empty corridor / ghost house
// 'P' = player spawn
// 'G' = ghost spawn

export interface MazeLevelDef {
  level: number;
  name: string;
  ghostSpeed: number; // tiles per second
  frightDuration: number; // seconds
  grid: string[];
}

export const CINEMA_MAZE_LEVELS: readonly MazeLevelDef[] = [
  {
    level: 1,
    name: 'Matinee Lobby',
    ghostSpeed: 2.35,
    frightDuration: 7.5,
    grid: [
      '###############',
      '#o.....#.....o#',
      '#.##.#.#.#.##.#',
      '#.#..#...#..#.#',
      '#...## # ##...#',
      '  .  #GGG#  .  ',
      '#.##.#####.##.#',
      '#o.... P ....o#',
      '#.##.#####.##.#',
      '#.............#',
      '###############',
    ],
  },
  {
    level: 2,
    name: 'Midnight Reel',
    ghostSpeed: 2.9,
    frightDuration: 5.5,
    grid: [
      '###############',
      '#o..#.....#..o#',
      '#.#.#.###.#.#.#',
      '#.#.........#.#',
      '#.##.# # #.##.#',
      '  ...#GGG#...  ',
      '#.##.#####.##.#',
      '#...o. P .o...#',
      '#.#.### ###.#.#',
      '#.............#',
      '###############',
    ],
  },
  {
    level: 3,
    name: 'IMAX Vault',
    ghostSpeed: 3.45,
    frightDuration: 4.0,
    grid: [
      '###############',
      '#o.#...#...#.o#',
      '#.#.##.#.##.#.#',
      '#.............#',
      '###.## # ##.###',
      '  .. #GGG# ..  ',
      '###.##.#.##.###',
      '#o...# P #...o#',
      '#.##.#.#.#.##.#',
      '#......o......#',
      '###############',
    ],
  },
];

export function getCinemaMaze(level: number): MazeLevelDef {
  const idx = (Math.max(1, level) - 1) % CINEMA_MAZE_LEVELS.length;
  const base = CINEMA_MAZE_LEVELS[idx];
  const loopTier = Math.floor((Math.max(1, level) - 1) / CINEMA_MAZE_LEVELS.length);
  return {
    ...base,
    level,
    ghostSpeed: base.ghostSpeed + loopTier * 0.45,
    frightDuration: Math.max(2.5, base.frightDuration - loopTier * 0.6),
  };
}

export function isWallTile(grid: readonly string[], col: number, row: number): boolean {
  const h = grid.length;
  const w = grid[0].length;
  if (row < 0 || row >= h) return true;
  // Horizontal wrap-around tunnels!
  const wrappedCol = ((col % w) + w) % w;
  return grid[row][wrappedCol] === '#';
}
