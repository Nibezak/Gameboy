/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { isWallTile } from './mazeLevels';

export type MazeDir = 'up' | 'down' | 'left' | 'right';
export type GhostPersonality = 'blinky' | 'pinky' | 'inky' | 'clyde';

export interface GhostAIDifficulty {
  tier: number; // 1..5 (tier 5 kicks in at 5 minutes / 300s!)
  label: string;
  speedMultiplier: number;
  smartChaseChance: number; // 0..1 chance to use BFS optimal pursuit
  frightMultiplier: number; // scales power pellet duration down over time
  scatterEnabled: boolean;
  respawnSec: number;
}

export const MAX_AI_SURVIVAL_SEC = 300; // 5 minutes -> full smart AI!

export const MAZE_DIR_VEC: Record<MazeDir, [number, number]> = {
  left: [-1, 0],
  right: [1, 0],
  up: [0, -1],
  down: [0, 1],
};

export const OPPOSITE_DIR: Record<MazeDir, MazeDir> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

const ALL_DIRS: readonly MazeDir[] = ['up', 'down', 'left', 'right'];

/** Scales ghost intelligence, speed, and aggressiveness over 5 minutes of survival */
export function getGhostDifficulty(survivedSec: number, level: number): GhostAIDifficulty {
  const effectiveSec = Math.max(0, survivedSec) + Math.max(0, level - 1) * 55;

  if (effectiveSec >= MAX_AI_SURVIVAL_SEC) {
    return {
      tier: 5,
      label: 'MAX AI',
      speedMultiplier: 1.48,
      smartChaseChance: 1.0,
      frightMultiplier: 0.45,
      scatterEnabled: false,
      respawnSec: 1.2,
    };
  }
  if (effectiveSec >= 210) {
    return {
      tier: 4,
      label: 'AI 4',
      speedMultiplier: 1.35,
      smartChaseChance: 0.96,
      frightMultiplier: 0.58,
      scatterEnabled: false,
      respawnSec: 1.5,
    };
  }
  if (effectiveSec >= 120) {
    return {
      tier: 3,
      label: 'AI 3',
      speedMultiplier: 1.23,
      smartChaseChance: 0.9,
      frightMultiplier: 0.72,
      scatterEnabled: true,
      respawnSec: 1.8,
    };
  }
  if (effectiveSec >= 45) {
    return {
      tier: 2,
      label: 'AI 2',
      speedMultiplier: 1.12,
      smartChaseChance: 0.8,
      frightMultiplier: 0.85,
      scatterEnabled: true,
      respawnSec: 2.1,
    };
  }
  return {
    tier: 1,
    label: 'AI 1',
    speedMultiplier: 1.0,
    smartChaseChance: 0.65,
    frightMultiplier: 1.0,
    scatterEnabled: true,
    respawnSec: 2.4,
  };
}

export function wrapCol(col: number, width: number): number {
  return ((col % width) + width) % width;
}

/**
 * Shortest-path BFS on the maze grid with horizontal wrap-around tunnel support.
 * Returns the optimal first MazeDir from (startCol, startRow) to (targetCol, targetRow).
 */
export function findNextStepBFS(
  grid: readonly string[],
  startCol: number,
  startRow: number,
  targetCol: number,
  targetRow: number,
  disallowDir?: MazeDir,
): MazeDir | null {
  const h = grid.length;
  const w = grid[0].length;
  const sC = wrapCol(startCol, w);
  const sR = Math.max(0, Math.min(h - 1, startRow));
  const tC = wrapCol(targetCol, w);
  const tR = Math.max(0, Math.min(h - 1, targetRow));

  if (sC === tC && sR === tR) return null;

  const visited = new Uint8Array(w * h);
  visited[sR * w + sC] = 1;

  const queue: Array<{ c: number; r: number; firstDir: MazeDir }> = [];

  for (const d of ALL_DIRS) {
    if (disallowDir && d === disallowDir) continue;
    const [dx, dy] = MAZE_DIR_VEC[d];
    const nc = wrapCol(sC + dx, w);
    const nr = sR + dy;
    if (!isWallTile(grid, nc, nr)) {
      if (nc === tC && nr === tR) return d;
      const key = nr * w + nc;
      if (!visited[key]) {
        visited[key] = 1;
        queue.push({ c: nc, r: nr, firstDir: d });
      }
    }
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const d of ALL_DIRS) {
      const [dx, dy] = MAZE_DIR_VEC[d];
      const nc = wrapCol(cur.c + dx, w);
      const nr = cur.r + dy;
      if (nr < 0 || nr >= h) continue;
      if (isWallTile(grid, nc, nr)) continue;
      const key = nr * w + nc;
      if (visited[key]) continue;
      if (nc === tC && nr === tR) return cur.firstDir;
      visited[key] = 1;
      queue.push({ c: nc, r: nr, firstDir: cur.firstDir });
    }
  }

  return null;
}

/** Computes each ghost's classic Pac-Man tactical target tile */
export function getGhostTargetTile(
  personality: GhostPersonality,
  grid: readonly string[],
  ghostCol: number,
  ghostRow: number,
  playerCol: number,
  playerRow: number,
  playerDir: MazeDir,
  blinkyCol: number,
  blinkyRow: number,
  scatterMode: boolean,
): [number, number] {
  const h = grid.length;
  const w = grid[0].length;

  if (scatterMode) {
    if (personality === 'blinky') return [w - 2, 1];
    if (personality === 'pinky') return [1, 1];
    if (personality === 'inky') return [w - 2, h - 2];
    return [1, h - 2];
  }

  const [pdx, pdy] = MAZE_DIR_VEC[playerDir];

  if (personality === 'blinky') {
    // Direct relentless chaser!
    return [playerCol, playerRow];
  }

  if (personality === 'pinky') {
    // Ambusher: targets 4 tiles ahead of Pac-Naomi to cut off exits!
    return [
      wrapCol(playerCol + pdx * 4, w),
      Math.max(1, Math.min(h - 2, playerRow + pdy * 4)),
    ];
  }

  if (personality === 'inky') {
    // Flanker: doubles vector from Blinky through 2 tiles ahead of player!
    const pivotC = wrapCol(playerCol + pdx * 2, w);
    const pivotR = Math.max(1, Math.min(h - 2, playerRow + pdy * 2));
    return [
      wrapCol(pivotC + (pivotC - blinkyCol), w),
      Math.max(1, Math.min(h - 2, pivotR + (pivotR - blinkyRow))),
    ];
  }

  // Clyde: chases aggressively when > 4 tiles away, ducks back near bottom-left corner when close!
  const dist = Math.hypot(ghostCol - playerCol, ghostRow - playerRow);
  return dist > 4.2 ? [playerCol, playerRow] : [1, h - 2];
}

/** Smart decision engine for ghost movement at maze intersections */
export function chooseGhostDirection(params: {
  grid: readonly string[];
  personality: GhostPersonality;
  ghostCol: number;
  ghostRow: number;
  currentDir: MazeDir;
  playerCol: number;
  playerRow: number;
  playerDir: MazeDir;
  blinkyCol: number;
  blinkyRow: number;
  frightened: boolean;
  scatterMode: boolean;
  smartChance: number;
  rng?: () => number;
}): MazeDir {
  const {
    grid,
    personality,
    ghostCol,
    ghostRow,
    currentDir,
    playerCol,
    playerRow,
    playerDir,
    blinkyCol,
    blinkyRow,
    frightened,
    scatterMode,
    smartChance,
    rng = Math.random,
  } = params;

  const w = grid[0].length;
  const opp = OPPOSITE_DIR[currentDir];

  const valid = ALL_DIRS.filter((d) => {
    const [dx, dy] = MAZE_DIR_VEC[d];
    return !isWallTile(grid, wrapCol(ghostCol + dx, w), ghostRow + dy);
  });
  if (valid.length === 0) return currentDir;
  const nonReverse = valid.filter((d) => d !== opp);
  const candidates = nonReverse.length > 0 ? nonReverse : valid;

  // Frightened mode: actively flee away from Pac-Naomi!
  if (frightened) {
    let bestDir = candidates[0];
    let maxDist = -1;
    for (const d of candidates) {
      const [dx, dy] = MAZE_DIR_VEC[d];
      const nc = wrapCol(ghostCol + dx, w);
      const nr = ghostRow + dy;
      const rawDx = Math.abs(nc - playerCol);
      const wrappedDx = Math.min(rawDx, w - rawDx);
      const dist = wrappedDx * wrappedDx + (nr - playerRow) * (nr - playerRow);
      if (dist > maxDist) {
        maxDist = dist;
        bestDir = d;
      }
    }
    return bestDir;
  }

  // Intelligent BFS pathfinding chase / ambush / flank!
  if (rng() <= smartChance) {
    const [targetC, targetR] = getGhostTargetTile(
      personality,
      grid,
      ghostCol,
      ghostRow,
      playerCol,
      playerRow,
      playerDir,
      blinkyCol,
      blinkyRow,
      scatterMode,
    );
    const bfsDir = findNextStepBFS(
      grid,
      ghostCol,
      ghostRow,
      targetC,
      targetR,
      nonReverse.length > 0 ? opp : undefined,
    );
    if (bfsDir && candidates.includes(bfsDir)) return bfsDir;

    // Fallback: pick direct BFS to player if ambush target lands inside a wall
    const directDir = findNextStepBFS(
      grid,
      ghostCol,
      ghostRow,
      playerCol,
      playerRow,
      nonReverse.length > 0 ? opp : undefined,
    );
    if (directDir && candidates.includes(directDir)) return directDir;
  }

  return candidates[Math.floor(rng() * candidates.length)];
}

export function formatSurvivalTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}
