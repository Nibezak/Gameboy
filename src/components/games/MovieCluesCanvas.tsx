/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { playCrowdCheer, playGhostChomp, playLevelUp, playPowerUpPerk, playWaka } from '../../game/audio';
import {
  MAZE_DIR_VEC,
  chooseGhostDirection,
  formatSurvivalTime,
  getGhostDifficulty,
  type GhostPersonality,
  type MazeDir,
} from '../../game/ghostAI';
import { getCinemaMaze, isWallTile } from '../../game/mazeLevels';
import {
  drawComicBurst,
  drawFloatingPopups,
  px,
  spawnPopup,
  updatePopups,
  type FloatingPopup,
} from '../../game/pixelSprites';
import type { MiniGameHandle } from './MotoCombatCanvas';

interface MovieCluesCanvasProps {
  paused: boolean;
  muted: boolean;
  onWin: (score: number) => void;
}

interface Ghost {
  id: number;
  personality: GhostPersonality;
  x: number;
  y: number;
  dir: MazeDir;
  color: string;
  respawnTimer: number;
  lastTileKey: string;
}

const COLS = 15;
const ROWS = 11;
const TILE = 16;
const W = COLS * TILE; // 240
const H = ROWS * TILE; // 176

const GHOST_SETUP: Array<{ personality: GhostPersonality; color: string }> = [
  { personality: 'blinky', color: '#ff3b5c' },
  { personality: 'pinky', color: '#ff85d0' },
  { personality: 'inky', color: '#5be7ff' },
  { personality: 'clyde', color: '#ff9500' },
];

/** Cinema Quest — Classic Pac-Man Neon Maze with Smart BFS Ghost AI & 5-Min Escalation! */
export const MovieCluesCanvas = forwardRef<MiniGameHandle, MovieCluesCanvasProps>(
  function MovieCluesCanvas({ paused, muted, onWin }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [hud, setHud] = useState({
      level: 1,
      score: 0,
      pelletsLeft: 0,
      lives: 3,
      survivedSec: 0,
      aiLabel: 'AI 1',
      aiTier: 1,
      powerActive: false,
      lost: false,
    });

    const pausedRef = useRef(paused);
    const mutedRef = useRef(muted);
    const onWinRef = useRef(onWin);

    useEffect(() => {
      pausedRef.current = paused;
      mutedRef.current = muted;
      onWinRef.current = onWin;
    }, [paused, muted, onWin]);

    const stRef = useRef({
      level: 1,
      score: 0,
      lives: 3,
      survived: 0,
      lastTier: 1,
      lost: false,
      clearedOnce: false,
      grid: [] as string[],
      pellets: new Set<string>(),
      powers: new Set<string>(),
      bonusActive: false,
      bonusTimer: 16,
      px: 7.5,
      py: 7.5,
      dir: 'right' as MazeDir,
      nextDir: 'right' as MazeDir,
      wakaAlt: false,
      frightTimer: 0,
      ghostStreak: 0,
      invulnTimer: 0,
      shake: 0,
      burstBanner: { text: 'EAT POPCORN!', timer: 1.2, color: '#ffd23f' },
      ghosts: [] as Ghost[],
      popups: Array.from({ length: 12 }, (): FloatingPopup => ({
        active: false,
        x: 0,
        y: 0,
        vy: -22,
        text: '',
        color: '#ffd23f',
        life: 0,
        maxLife: 0.72,
      })),
    });

    const syncHud = () => {
      const st = stRef.current;
      const diff = getGhostDifficulty(st.survived, st.level);
      setHud({
        level: st.level,
        score: st.score,
        pelletsLeft: st.pellets.size + st.powers.size,
        lives: st.lives,
        survivedSec: Math.floor(st.survived),
        aiLabel: diff.label,
        aiTier: diff.tier,
        powerActive: st.frightTimer > 0,
        lost: st.lost,
      });
    };

    const loadLevel = (lvl: number, keepRun = true) => {
      const st = stRef.current;
      const maze = getCinemaMaze(lvl);
      st.level = lvl;
      if (!keepRun) {
        st.score = 0;
        st.lives = 3;
        st.survived = 0;
        st.lastTier = 1;
        st.clearedOnce = false;
      }
      st.lost = false;
      st.grid = [...maze.grid];
      st.pellets.clear();
      st.powers.clear();
      st.bonusActive = false;
      st.bonusTimer = 14;
      st.ghosts = [];
      st.frightTimer = 0;
      st.ghostStreak = 0;
      st.invulnTimer = 0.85;

      let gIdx = 0;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const ch = maze.grid[r][c];
          if (ch === '.') st.pellets.add(`${c},${r}`);
          else if (ch === 'o') st.powers.add(`${c},${r}`);
          else if (ch === 'P') {
            st.px = c + 0.5;
            st.py = r + 0.5;
            st.dir = 'right';
            st.nextDir = 'right';
          } else if (ch === 'G') {
            const cfg = GHOST_SETUP[gIdx % GHOST_SETUP.length];
            st.ghosts.push({
              id: gIdx,
              personality: cfg.personality,
              x: c + 0.5,
              y: r + 0.5,
              dir: gIdx % 2 === 0 ? 'up' : 'left',
              color: cfg.color,
              respawnTimer: 0,
              lastTileKey: '',
            });
            gIdx++;
          }
        }
      }
      // Guarantee a 4th classic ghost if maze row has 3 G slots
      if (st.ghosts.length < 4) {
        st.ghosts.push({
          id: 3,
          personality: 'clyde',
          x: 7.5,
          y: 4.5,
          dir: 'left',
          color: GHOST_SETUP[3].color,
          respawnTimer: 0.6,
          lastTileKey: '',
        });
      }
      st.burstBanner = { text: `LV ${lvl}: ${maze.name.toUpperCase()}`, timer: 1.35, color: '#5be7ff' };
      syncHud();
    };

    useEffect(() => {
      loadLevel(1, false);
    }, []);

    useImperativeHandle(ref, () => ({
      pressDirection(dir) {
        stRef.current.nextDir = dir;
      },
      pressA() {
        if (stRef.current.lost) loadLevel(1, false);
      },
      pressB() {
        if (stRef.current.lost) loadLevel(1, false);
      },
      reset() {
        loadLevel(1, false);
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;

      let raf = 0;
      let last = performance.now();
      let t = 0;
      let hudTick = 0;

      const loop = (ts: number) => {
        const dt = Math.min(Math.max((ts - last) / 1000, 0), 0.05);
        last = ts;
        const st = stRef.current;

        if (!pausedRef.current && !st.lost && st.grid.length > 0) {
          t += dt;
          st.survived += dt;
          st.frightTimer = Math.max(0, st.frightTimer - dt);
          st.invulnTimer = Math.max(0, st.invulnTimer - dt);
          st.shake = Math.max(0, st.shake - dt * 14);
          st.burstBanner.timer = Math.max(0, st.burstBanner.timer - dt);
          updatePopups(st.popups, dt);

          const maze = getCinemaMaze(st.level);
          const diff = getGhostDifficulty(st.survived, st.level);

          // Announce AI smartness upgrades as player survives longer!
          if (diff.tier > st.lastTier) {
            st.lastTier = diff.tier;
            st.burstBanner = {
              text: diff.tier >= 5 ? '5 MIN: MAX SMART AI!' : `GHOSTS SMARTER (${diff.label})!`,
              timer: 1.5,
              color: diff.tier >= 4 ? '#ff3b5c' : '#ff9500',
            };
            playLevelUp(mutedRef.current);
          }

          // Scatter/Chase rhythm (classic Pac-Man wave cycle, disabled at Tier 4+)
          const cycleSec = st.survived % 24;
          const scatterMode = diff.scatterEnabled && cycleSec > 18;

          // Bonus Golden Ticket pickup timer
          st.bonusTimer -= dt;
          if (st.bonusTimer <= 0 && !st.bonusActive) {
            st.bonusActive = true;
            st.bonusTimer = 22;
          }

          // === MOVE PAC-NAOMI WITH SMOOTH CORNER BUFFERING ===
          const playerSpeed = 4.65;
          const cx = Math.floor(st.px);
          const cy = Math.floor(st.py);
          const nearCenter =
            Math.abs(st.px - (cx + 0.5)) < 0.24 && Math.abs(st.py - (cy + 0.5)) < 0.24;

          if (nearCenter && st.nextDir !== st.dir) {
            const [ndx, ndy] = MAZE_DIR_VEC[st.nextDir];
            if (!isWallTile(st.grid, cx + ndx, cy + ndy)) {
              st.px = cx + 0.5;
              st.py = cy + 0.5;
              st.dir = st.nextDir;
            }
          }

          const [dvx, dvy] = MAZE_DIR_VEC[st.dir];
          const nx = st.px + dvx * playerSpeed * dt;
          const ny = st.py + dvy * playerSpeed * dt;
          if (!isWallTile(st.grid, Math.floor(nx + dvx * 0.36), Math.floor(ny + dvy * 0.36))) {
            st.px = nx;
            st.py = ny;
          } else {
            st.px = cx + 0.5;
            st.py = cy + 0.5;
          }

          if (st.px < 0.1) st.px = COLS - 0.15;
          if (st.px > COLS - 0.1) st.px = 0.15;

          // Eat pellets / reels / bonus ticket
          const tileKey = `${Math.floor(st.px)},${Math.floor(st.py)}`;
          if (st.pellets.delete(tileKey)) {
            st.score += 10 * st.level;
            st.wakaAlt = !st.wakaAlt;
            playWaka(mutedRef.current, st.wakaAlt);
            syncHud();
          } else if (st.powers.delete(tileKey)) {
            st.score += 50 * st.level;
            st.frightTimer = Math.max(2.2, maze.frightDuration * diff.frightMultiplier);
            st.ghostStreak = 0;
            playPowerUpPerk(mutedRef.current);
            st.burstBanner = { text: 'CHOMP GHOSTS!!', timer: 0.9, color: '#ffd23f' };
            spawnPopup(st.popups, st.px * TILE, st.py * TILE - 8, 'REEL POWER!', '#ffd23f');
            syncHud();
          }

          if (st.bonusActive && Math.hypot(st.px - 7.5, st.py - 7.5) < 0.55) {
            st.bonusActive = false;
            const bonusPts = 300 * st.level;
            st.score += bonusPts;
            playPowerUpPerk(mutedRef.current);
            spawnPopup(st.popups, 7.5 * TILE, 7.0 * TILE, `VIP +${bonusPts}!`, '#ffd23f');
            syncHud();
          }

          // Next maze level on clear!
          if (st.pellets.size === 0 && st.powers.size === 0) {
            playLevelUp(mutedRef.current);
            playCrowdCheer(mutedRef.current);
            if (st.level >= 2 && !st.clearedOnce) {
              st.clearedOnce = true;
              onWinRef.current(st.score);
            }
            loadLevel(st.level + 1, true);
          }

          // === UPDATE INTELLIGENT GHOSTS (BFS + 4 Personalities!) ===
          const blinky = st.ghosts[0];
          const blinkyCol = blinky ? Math.floor(blinky.x) : 7;
          const blinkyRow = blinky ? Math.floor(blinky.y) : 5;
          const playerCol = Math.floor(st.px);
          const playerRow = Math.floor(st.py);

          for (const g of st.ghosts) {
            if (g.respawnTimer > 0) {
              g.respawnTimer -= dt;
              continue;
            }
            const gSpd =
              maze.ghostSpeed * diff.speedMultiplier * (st.frightTimer > 0 ? 0.56 : 1);
            const gcx = Math.floor(g.x);
            const gcy = Math.floor(g.y);
            const tileId = `${gcx},${gcy}`;
            const near =
              Math.abs(g.x - (gcx + 0.5)) < 0.2 && Math.abs(g.y - (gcy + 0.5)) < 0.2;

            const [gx, gy] = MAZE_DIR_VEC[g.dir];
            const blocked = isWallTile(st.grid, gcx + gx, gcy + gy);

            // Recompute intelligent BFS turn once per tile center OR when blocked!
            if (near && (blocked || g.lastTileKey !== tileId)) {
              g.lastTileKey = tileId;
              g.dir = chooseGhostDirection({
                grid: st.grid,
                personality: g.personality,
                ghostCol: gcx,
                ghostRow: gcy,
                currentDir: g.dir,
                playerCol,
                playerRow,
                playerDir: st.dir,
                blinkyCol,
                blinkyRow,
                frightened: st.frightTimer > 0,
                scatterMode,
                smartChance: diff.smartChaseChance,
              });
              g.x = gcx + 0.5;
              g.y = gcy + 0.5;
            }

            const [mvx, mvy] = MAZE_DIR_VEC[g.dir];
            const gnx = g.x + mvx * gSpd * dt;
            const gny = g.y + mvy * gSpd * dt;
            if (!isWallTile(st.grid, Math.floor(gnx + mvx * 0.34), Math.floor(gny + mvy * 0.34))) {
              g.x = gnx;
              g.y = gny;
            } else {
              g.x = gcx + 0.5;
              g.y = gcy + 0.5;
              g.lastTileKey = '';
            }
            if (g.x < 0.1) g.x = COLS - 0.15;
            if (g.x > COLS - 0.1) g.x = 0.15;

            // Ghost collision!
            const dist = Math.hypot(g.x - st.px, g.y - st.py);
            if (dist < 0.6) {
              if (st.frightTimer > 0) {
                st.ghostStreak += 1;
                const bonus = 200 * Math.pow(2, st.ghostStreak - 1);
                st.score += bonus;
                g.x = 7.5;
                g.y = 5.5;
                g.lastTileKey = '';
                g.respawnTimer = diff.respawnSec;
                st.shake = 2.5;
                playGhostChomp(mutedRef.current, st.ghostStreak);
                spawnPopup(st.popups, st.px * TILE, st.py * TILE - 10, `+${bonus}!`, '#5be7ff');
                syncHud();
              } else if (st.invulnTimer <= 0) {
                st.lives -= 1;
                st.shake = 4.5;
                st.invulnTimer = 2.0;
                st.px = 7.5;
                st.py = 7.5;
                spawnPopup(st.popups, st.px * TILE, st.py * TILE - 10, 'CAUGHT!', '#ff477e');
                if (st.lives <= 0) st.lost = true;
                syncHud();
              }
            }
          }

          hudTick += dt;
          if (hudTick > 0.3) {
            hudTick = 0;
            syncHud();
          }
        }

        // === RENDER NEON THEATER MAZE ===
        ctx.save();
        if (st.shake > 0) {
          ctx.translate((Math.random() - 0.5) * st.shake * 2, (Math.random() - 0.5) * st.shake * 2);
        }

        px(ctx, 0, 0, W, H, '#080914');

        // Crisp glowing neon walls
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const x = c * TILE;
            const y = r * TILE;
            if (st.grid[r]?.[c] === '#') {
              px(ctx, x + 1, y + 1, TILE - 2, TILE - 2, '#1d3a8a');
              px(ctx, x + 2, y + 2, TILE - 4, TILE - 4, '#2552d9');
              px(ctx, x + 3, y + 3, TILE - 6, 2, '#6ea8ff');
            }
          }
        }

        // Popcorn pellets
        for (const key of st.pellets) {
          const [c, r] = key.split(',').map(Number);
          px(ctx, c * TILE + 6, r * TILE + 6, 4, 4, '#ffe89c');
          px(ctx, c * TILE + 7, r * TILE + 5, 2, 2, '#fffaf0');
        }

        // Golden Movie Reel power pellets
        const pulse = Math.floor(t * 7) % 2 === 0;
        for (const key of st.powers) {
          const [c, r] = key.split(',').map(Number);
          const cx = c * TILE + 8;
          const cy = r * TILE + 8;
          px(ctx, cx - 5, cy - 5, 10, 10, pulse ? '#ffd23f' : '#ff7b29');
          px(ctx, cx - 3, cy - 3, 6, 6, '#14121d');
          px(ctx, cx - 1, cy - 1, 2, 2, '#fffaf0');
        }

        // Bonus Golden VIP Ticket in center!
        if (st.bonusActive) {
          const bx = 7.5 * TILE;
          const by = 7.5 * TILE;
          px(ctx, bx - 6, by - 4, 12, 8, '#ffd23f');
          px(ctx, bx - 4, by - 2, 8, 4, '#e04838');
        }

        // Ghosts with wavy skirts & smart tracking eyes!
        for (const g of st.ghosts) {
          if (g.respawnTimer > 0) continue;
          const gx = Math.round(g.x * TILE);
          const gy = Math.round(g.y * TILE);
          const scared = st.frightTimer > 0;
          const flash = scared && st.frightTimer < 2.2 && Math.floor(t * 10) % 2 === 0;
          const bodyCol = scared ? (flash ? '#fffaf0' : '#2563eb') : g.color;

          px(ctx, gx - 5, gy - 6, 10, 9, bodyCol);
          px(ctx, gx - 6, gy - 4, 12, 8, bodyCol);
          const wShift = Math.floor(t * 8) % 2;
          px(ctx, gx - 6, gy + 4, 3, wShift ? 3 : 1, bodyCol);
          px(ctx, gx - 1, gy + 4, 3, wShift ? 1 : 3, bodyCol);
          px(ctx, gx + 3, gy + 4, 3, wShift ? 3 : 1, bodyCol);
          if (scared) {
            px(ctx, gx - 4, gy - 3, 2, 2, '#fffaf0');
            px(ctx, gx + 2, gy - 3, 2, 2, '#fffaf0');
            px(ctx, gx - 4, gy + 1, 8, 1, '#fffaf0');
          } else {
            px(ctx, gx - 4, gy - 4, 3, 4, '#fffaf0');
            px(ctx, gx + 1, gy - 4, 3, 4, '#fffaf0');
            const [ox, oy] = MAZE_DIR_VEC[g.dir];
            px(ctx, gx - 3 + ox, gy - 3 + oy, 2, 2, '#14121d');
            px(ctx, gx + 2 + ox, gy - 3 + oy, 2, 2, '#14121d');
          }
        }

        // Animated Pac-Naomi
        const blinkOff = st.invulnTimer > 0 && Math.floor(t * 18) % 2 === 0;
        if (!blinkOff) {
          const pxX = st.px * TILE;
          const pxY = st.py * TILE;
          const mouth = 0.25 + Math.abs(Math.sin(t * 14)) * 0.55;
          const baseAngle =
            st.dir === 'right' ? 0 : st.dir === 'down' ? Math.PI / 2 : st.dir === 'left' ? Math.PI : -Math.PI / 2;
          ctx.fillStyle = '#ffd23f';
          ctx.beginPath();
          ctx.moveTo(pxX, pxY);
          ctx.arc(pxX, pxY, 6.5, baseAngle + mouth, baseAngle + Math.PI * 2 - mouth);
          ctx.closePath();
          ctx.fill();
          px(ctx, pxX - 2, pxY - 6, 4, 2, '#ff477e');
        }

        drawFloatingPopups(ctx, st.popups);
        if (st.burstBanner.timer > 0) {
          drawComicBurst(ctx, W / 2, 24, st.burstBanner.text, st.burstBanner.color);
        }

        ctx.restore();
        raf = window.requestAnimationFrame(loop);
      };

      raf = window.requestAnimationFrame(loop);
      return () => window.cancelAnimationFrame(raf);
    }, []);

    return (
      <div className="relative w-full h-full flex flex-col bg-[#080914] overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#05060e] border-b border-white/10 shrink-0 text-white">
          <div className="flex items-center gap-2">
            <span className="font-pixel text-[8px] text-[#5be7ff]">LV{hud.level}</span>
            <span className="font-pixel text-[8px] text-[#ffd23f] tabular-nums">{hud.score}</span>
          </div>
          <div className="flex items-center gap-1" aria-label={`${hud.lives} lives remaining`}>
            {Array.from({ length: 3 }).map((_, i) => (
              <span
                key={i}
                className={`block w-2.5 h-2.5 rounded-full ${
                  i < hud.lives ? 'bg-[#ffd23f]' : 'bg-[#2a283d]'
                }`}
              />
            ))}
          </div>
          <span
            className={`font-silk text-[10px] tabular-nums ${
              hud.aiTier >= 4 ? 'text-[#ff477e]' : 'text-[#ffa6c1]'
            }`}
          >
            {formatSurvivalTime(hud.survivedSec)} · {hud.aiLabel}
          </span>
        </div>

        <div className="relative flex-1 min-h-0 flex items-center justify-center bg-[#080914]">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const dx = e.clientX - (rect.left + rect.width / 2);
              const dy = e.clientY - (rect.top + rect.height / 2);
              if (Math.abs(dx) > Math.abs(dy)) stRef.current.nextDir = dx < 0 ? 'left' : 'right';
              else stRef.current.nextDir = dy < 0 ? 'up' : 'down';
            }}
            data-testid="clues-canvas"
            className="pixel-canvas w-full h-full object-contain cursor-pointer"
            aria-label="Cinema Quest intelligent Pac-Man arcade maze"
          />

          {hud.lost && (
            <div className="absolute inset-0 bg-black/74 flex items-center justify-center p-4">
              <div className="pixel-box bg-[#f8f1e0] text-[#1e1824] p-4 flex flex-col items-center gap-2.5 text-center max-w-[230px]">
                <span className="font-pixel text-xs text-[#c44141]">CAUGHT!</span>
                <p className="font-silk text-xs">
                  Survived {formatSurvivalTime(hud.survivedSec)} · LV {hud.level} · {hud.score} pts!
                </p>
                <button
                  type="button"
                  onClick={() => loadLevel(1, false)}
                  className="pixel-btn-yes bg-[#2b8a55] text-white font-pixel text-[10px] px-4 py-2 cursor-pointer"
                >
                  PLAY AGAIN
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="bg-[#0e0f1f] px-2.5 py-1.5 border-t border-white/10 shrink-0 flex items-center justify-between">
          <span className="font-silk text-[10px] text-[#f0dec4] truncate">
            {hud.powerActive ? 'POWER! Chomp the ghosts!' : 'Smarter AI every minute!'}
          </span>
          <button
            type="button"
            onClick={() => onWinRef.current(hud.score)}
            className="font-pixel text-[7px] px-2 py-1 bg-[#3b7be0] hover:bg-[#5291f5] text-white cursor-pointer"
          >
            NEXT GAME
          </button>
        </div>
      </div>
    );
  },
);
