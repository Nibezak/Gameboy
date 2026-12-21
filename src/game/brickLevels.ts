/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const TOTAL_BRICK_LEVELS = 21;

export type BrickKind = 'normal' | 'tough' | 'armored' | 'gold' | 'steel';

export interface BrickDef {
  id: string;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  kind: BrickKind;
  color: string;
  hiColor: string;
  hasPerk: boolean;
}

export interface BrickLevelMeta {
  level: number; // 1..21
  name: string;
  cols: number;
  rows: number;
  baseSpeed: number;
  paddleWidthRatio: number; // 0..1 relative to canvas width
  bricks: BrickDef[];
}

export type PowerUpType = 'multi' | 'wide' | 'fast' | 'fire' | 'laser' | 'life' | 'slow';

export const POWERUP_META: Record<
  PowerUpType,
  { label: string; color: string; short: string }
> = {
  multi: { label: 'DOUBLE BALL!', color: '#5be7ff', short: 'x2' },
  wide: { label: 'WIDE BAR!', color: '#33b86b', short: 'W+' },
  fast: { label: 'TURBO BALL!', color: '#ff7b29', short: 'F+' },
  fire: { label: 'FIRE SMASH!', color: '#e04838', short: 'FR' },
  laser: { label: 'LASER PADDLE!', color: '#e024c3', short: 'LZ' },
  life: { label: 'EXTRA LIFE!', color: '#ff477e', short: '+1' },
  slow: { label: 'SLOW MO!', color: '#3b82f6', short: 'SL' },
};

const LEVEL_NAMES = [
  'Warm Up',
  'Dumbbell Row',
  'Pyramid',
  'Checkered Mat',
  'Twin Towers',
  'Heart Pump',
  'Zig Zag',
  'Barbell',
  'Diamond',
  'Power Cage',
  'Invader',
  'Diagonal Flux',
  'Ring Bell',
  'Armor Wall',
  'Lightning',
  'Twin Vault',
  'Crown Set',
  'Gauntlet',
  'Turbo Grid',
  'Iron Boss',
  'Champion 21',
];

const ROW_PALETTE: Array<[string, string]> = [
  ['#ff3b5c', '#ff94aa'],
  ['#ff7b29', '#ffc18c'],
  ['#ffd23f', '#fff6a8'],
  ['#33b86b', '#86f2b3'],
  ['#27b8ff', '#a3e4ff'],
  ['#8c52ff', '#d4b8ff'],
  ['#e024c3', '#ff9bf0'],
];

function deterministicRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Deterministic pattern predicate for 21 genuinely varied brick-breaker stages */
function shouldPlaceBrick(level: number, r: number, c: number, rows: number, cols: number): boolean {
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  const dx = Math.abs(c - cx);
  const dy = Math.abs(r - cy);

  switch (level) {
    case 1: // Warm up bars
      return r < 3;
    case 2: // Dumbbell
      return (c <= 1 || c >= cols - 2) || (r === Math.floor(rows / 2) - 1);
    case 3: // Pyramid
      return dx <= r + 0.6;
    case 4: // Checkerboard
      return (r + c) % 2 === 0;
    case 5: // Twin towers
      return c !== Math.floor(cols / 2) && c !== Math.floor(cols / 2) - 1;
    case 6: { // Heart pump
      const nx = (c - cx) / 3.6;
      const ny = (r - 1.8) / 2.2;
      return Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny < 0.15;
    }
    case 7: // Zig zag
      return (r + Math.floor(c / 2)) % 2 === 0;
    case 8: // Heavy barbell
      return (r >= 1 && r <= rows - 2 && (c < 2 || c > cols - 3)) || r === Math.floor(rows / 2);
    case 9: // Diamond
      return dx + dy <= 3.6;
    case 10: // Power cage border
      return r === 0 || r === rows - 1 || c === 0 || c === cols - 1 || (r === 2 && dx < 2.1);
    case 11: // Retro arcade invader
      return (r === 0 && (dx === 1.5 || dx === 2.5)) || (r === 1 && dx <= 2.6) || (r === 2 && dx !== 1.5) || (r === 3 && dx <= 3.5) || (r === 4 && dx >= 1.4 && dx <= 2.6);
    case 12: // Diagonal stripes
      return (r + c) % 3 !== 1;
    case 13: // Hollow ring
      return dx + dy >= 1.8 && dx + dy <= 4.3;
    case 14: // Armor wall with center chute
      return !(r === rows - 1 && dx <= 1);
    case 15: // Lightning bolt
      return Math.abs(c - (r * 1.1 + 1)) < 1.8 || (r === 2 && c >= 2 && c <= cols - 3);
    case 16: // Twin vaults
      return c === 0 || c === cols - 1 || c === Math.floor(cols / 2) || r === 0 || r === 2 || r === rows - 1;
    case 17: // Crown
      return r === rows - 1 || r === rows - 2 || (r === 0 && (c === 0 || c === 3 || c === 4 || c === cols - 1)) || (r === 1 && (c <= 1 || c === 3 || c === 4 || c >= cols - 2));
    case 18: // Gauntlet
      return r % 2 === 0 || c === 0 || c === cols - 1;
    case 19: // Turbo grid
      return dx !== 0.5 || r % 2 === 0;
    case 20: // Iron boss fortress
      return !(r === rows - 1 && (c === 1 || c === cols - 2));
    case 21: // Champion 21 full arena
    default:
      return !(r === 1 && dx < 0.6);
  }
}

export function generateBrickLevel(levelNum: number): BrickLevelMeta {
  const level = Math.max(1, Math.min(TOTAL_BRICK_LEVELS, Math.floor(levelNum)));
  const cols = 8;
  const rows = level <= 2 ? 4 : level <= 7 ? 5 : 6;
  const baseSpeed = 128 + (level - 1) * 6.5;
  const paddleWidthRatio = Math.max(0.18, 0.29 - (level - 1) * 0.0045);

  const bricks: BrickDef[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!shouldPlaceBrick(level, r, c, rows, cols)) continue;

      const seed = level * 97 + r * 13 + c * 7;
      const roll = deterministicRand(seed);

      let kind: BrickKind = 'normal';
      let hp = 1;
      let [color, hiColor] = ROW_PALETTE[(r + level - 1) % ROW_PALETTE.length];

      // Escalate armor & steel bumpers across higher levels!
      if (level >= 10 && r === 0 && (c === 0 || c === cols - 1)) {
        kind = 'steel';
        hp = 999;
        color = '#70788c';
        hiColor = '#c5ccde';
      } else if (level >= 15 && r === 2 && (c === 2 || c === 5)) {
        kind = 'gold';
        hp = 3;
        color = '#e6a817';
        hiColor = '#fff299';
      } else if (level >= 12 && r <= 1) {
        kind = 'armored';
        hp = 3;
        color = '#4a5568';
        hiColor = '#a0aec0';
      } else if (level >= 4 && r === 0) {
        kind = 'tough';
        hp = 2;
        color = '#c93838';
        hiColor = '#ff8585';
      } else if (level >= 7 && roll > 0.72) {
        kind = 'tough';
        hp = 2;
      }

      const hasPerk = kind !== 'steel' && roll > 0.62;
      bricks.push({
        id: `${level}-${r}-${c}`,
        row: r,
        col: c,
        hp,
        maxHp: hp,
        kind,
        color,
        hiColor,
        hasPerk,
      });
    }
  }

  return {
    level,
    name: LEVEL_NAMES[level - 1] ?? `Stage ${level}`,
    cols,
    rows,
    baseSpeed,
    paddleWidthRatio,
    bricks,
  };
}

export function countBreakableBricks(bricks: BrickDef[]): number {
  return bricks.filter((b) => b.kind !== 'steel' && b.hp > 0).length;
}

export function pickRandomPowerUp(seed: number): PowerUpType {
  const pool: PowerUpType[] = ['multi', 'wide', 'fire', 'fast', 'laser', 'multi', 'life', 'slow'];
  return pool[Math.abs(Math.floor(seed)) % pool.length];
}
