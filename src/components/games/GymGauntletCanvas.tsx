/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  playBrickBounce,
  playBrickBreak,
  playCrowdCheer,
  playLaserShot,
  playLevelUp,
  playPowerUpPerk,
  playVictoryFanfare,
} from '../../game/audio';
import {
  POWERUP_META,
  TOTAL_BRICK_LEVELS,
  countBreakableBricks,
  generateBrickLevel,
  pickRandomPowerUp,
  type BrickDef,
  type PowerUpType,
} from '../../game/brickLevels';
import {
  drawComicBurst,
  drawFloatingPopups,
  px,
  spawnPopup,
  updatePopups,
  type FloatingPopup,
} from '../../game/pixelSprites';
import type { MiniGameHandle } from './MotoCombatCanvas';

interface GymGauntletCanvasProps {
  paused: boolean;
  muted: boolean;
  onWin: (score: number) => void;
}

interface Ball {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  fire: boolean;
  fast: boolean;
  stuck: boolean;
  trail: Array<{ x: number; y: number }>;
}

interface FallingPerk {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  kind: PowerUpType;
}

interface Laser {
  active: boolean;
  x: number;
  y: number;
}

interface Spark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const W = 240;
const H = 196;
const BRICK_TOP = 26;
const BRICK_LEFT = 8;
const BRICK_W = 26;
const BRICK_H = 9;
const BRICK_GAP = 2;
const PADDLE_Y = 178;

/** Crisp miniature full-body weightlifter cheering in the top-right corner — never blocks the ball! */
function drawCornerWeightlifter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  lift01: number,
  t: number,
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(0.46, 0.46);

  const strain = lift01 > 0.65 ? Math.round(Math.sin(t * 24) * 1) : 0;
  // Legs & sneakers
  px(ctx, -10, -13, 6, 12, '#1f1829');
  px(ctx, -9, -12, 4, 8, '#3a4a6e');
  px(ctx, -11, -3, 7, 3, '#e04838');
  px(ctx, 4, -13, 6, 12, '#1f1829');
  px(ctx, 5, -12, 4, 8, '#3a4a6e');
  px(ctx, 4, -3, 7, 3, '#e04838');

  // Torso tank top & shorts
  px(ctx, -9, -28, 18, 16, '#1f1829');
  px(ctx, -8, -27, 16, 10, '#f07c2e');
  px(ctx, -8, -17, 16, 5, '#3a4a6e');

  // Head + headband + ponytail
  const hy = -42;
  px(ctx, -7, hy, 14, 13, '#1f1829');
  px(ctx, -6, hy + 1, 12, 11, '#f6cfa8');
  px(ctx, -6, hy + 1, 12, 4, '#2b2029');
  px(ctx, -6, hy + 3, 12, 2, '#e04838');
  px(ctx, 6, hy + 2, 4, 6, '#2b2029');
  px(ctx, -3, hy + 7, 2, 2, '#1f1829');
  px(ctx, 2, hy + 7, 2, 2, '#1f1829');

  // Articulated arms & Olympic barbell
  const barY = Math.round(-28 - lift01 * 22) + strain;
  px(ctx, -14, barY, 5, -25 - barY, '#1f1829');
  px(ctx, -13, barY + 1, 3, -27 - barY, '#f6cfa8');
  px(ctx, 9, barY, 5, -25 - barY, '#1f1829');
  px(ctx, 10, barY + 1, 3, -27 - barY, '#f6cfa8');
  px(ctx, -28, barY, 56, 3, '#d6dce6');
  px(ctx, -26, barY - 6, 5, 15, '#1a1423');
  px(ctx, -25, barY - 5, 3, 13, '#e04838');
  px(ctx, -31, barY - 4, 4, 11, '#ffd23f');
  px(ctx, 21, barY - 6, 5, 15, '#1a1423');
  px(ctx, 22, barY - 5, 3, 13, '#e04838');
  px(ctx, 27, barY - 4, 4, 11, '#ffd23f');

  ctx.restore();
}

/** Gym Quest — Clean, Ultra-Readable 21-Level Brick Ball Arcade with Corner Weightlifter! */
export const GymGauntletCanvas = forwardRef<MiniGameHandle, GymGauntletCanvasProps>(
  function GymGauntletCanvas({ paused, muted, onWin }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [hud, setHud] = useState({
      level: 1,
      levelName: 'Warm Up',
      score: 0,
      lives: 3,
      bricksLeft: 0,
      laserActive: false,
      lost: false,
      cleared21: false,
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
      combo: 0,
      lost: false,
      cleared21: false,
      paddleX: W / 2,
      paddleW: 64,
      baseSpeed: 132,
      wideTimer: 0,
      laserTimer: 0,
      laserCd: 0,
      slowTimer: 0,
      liftAnim: 0,
      shake: 0,
      perkSeed: 17,
      burstBanner: { text: 'LV 1: WARM UP', timer: 1.2, color: '#ffd23f' },
      bricks: [] as BrickDef[],
      balls: [] as Ball[],
      perks: Array.from({ length: 10 }, (): FallingPerk => ({
        active: false,
        x: 0,
        y: 0,
        vy: 56,
        kind: 'multi',
      })),
      lasers: Array.from({ length: 10 }, (): Laser => ({
        active: false,
        x: 0,
        y: 0,
      })),
      sparks: Array.from({ length: 64 }, (): Spark => ({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        color: '#ffd23f',
      })),
      popups: Array.from({ length: 14 }, (): FloatingPopup => ({
        active: false,
        x: 0,
        y: 0,
        vy: -28,
        text: '',
        color: '#ffd23f',
        life: 0,
        maxLife: 0.72,
      })),
    });

    const syncHud = () => {
      const st = stRef.current;
      const meta = generateBrickLevel(st.level);
      setHud({
        level: st.level,
        levelName: meta.name,
        score: st.score,
        lives: st.lives,
        bricksLeft: countBreakableBricks(st.bricks),
        laserActive: st.laserTimer > 0,
        lost: st.lost,
        cleared21: st.cleared21,
      });
    };

    const spawnBallOnPaddle = () => {
      const st = stRef.current;
      st.balls = [
        {
          active: true,
          x: st.paddleX,
          y: PADDLE_Y - 7,
          vx: st.baseSpeed * 0.45,
          vy: -st.baseSpeed,
          fire: false,
          fast: false,
          stuck: true,
          trail: [],
        },
      ];
    };

    const loadLevel = (lvl: number, keepScore = true) => {
      const st = stRef.current;
      const clamped = Math.max(1, Math.min(TOTAL_BRICK_LEVELS, lvl));
      const meta = generateBrickLevel(clamped);
      st.level = clamped;
      st.baseSpeed = meta.baseSpeed;
      st.paddleW = Math.round(W * meta.paddleWidthRatio);
      st.paddleX = W / 2;
      st.wideTimer = 0;
      st.laserTimer = 0;
      st.slowTimer = 0;
      st.combo = 0;
      st.lost = false;
      st.cleared21 = false;
      if (!keepScore) {
        st.score = 0;
        st.lives = 3;
      }
      st.bricks = meta.bricks.map((b) => ({ ...b }));
      st.perks.forEach((p) => (p.active = false));
      st.lasers.forEach((l) => (l.active = false));
      st.burstBanner = { text: `LV ${clamped}: ${meta.name.toUpperCase()}`, timer: 1.25, color: '#ffd23f' };
      spawnBallOnPaddle();
      syncHud();
    };

    useEffect(() => {
      loadLevel(1, false);
    }, []);

    const spawnSparks = (x: number, y: number, color: string, count: number) => {
      let n = 0;
      for (const s of stRef.current.sparks) {
        if (!s.active && n < count) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 28 + Math.random() * 76;
          s.active = true;
          s.x = x;
          s.y = y;
          s.vx = Math.cos(ang) * spd;
          s.vy = Math.sin(ang) * spd;
          s.life = 0.35 + Math.random() * 0.25;
          s.color = color;
          n++;
        }
      }
    };

    const launchOrShoot = () => {
      const st = stRef.current;
      if (pausedRef.current) return;
      if (st.lost) {
        loadLevel(st.level, false);
        return;
      }
      let launched = false;
      for (const b of st.balls) {
        if (b.active && b.stuck) {
          b.stuck = false;
          b.vy = -st.baseSpeed;
          b.vx = (Math.random() < 0.5 ? -1 : 1) * st.baseSpeed * 0.45;
          launched = true;
          playBrickBounce(mutedRef.current, 2);
        }
      }
      if (!launched && st.laserTimer > 0 && st.laserCd <= 0) {
        const left = st.lasers.find((l) => !l.active);
        if (left) {
          left.active = true;
          left.x = st.paddleX - st.paddleW * 0.35;
          left.y = PADDLE_Y - 6;
        }
        const right = st.lasers.find((l) => !l.active);
        if (right) {
          right.active = true;
          right.x = st.paddleX + st.paddleW * 0.35;
          right.y = PADDLE_Y - 6;
        }
        st.laserCd = 0.26;
        playLaserShot(mutedRef.current);
      }
    };

    const applyPowerUp = (kind: PowerUpType) => {
      const st = stRef.current;
      const meta = POWERUP_META[kind];
      playPowerUpPerk(mutedRef.current);
      st.liftAnim = 1;
      spawnPopup(st.popups, st.paddleX, PADDLE_Y - 18, meta.label, meta.color);
      st.burstBanner = { text: meta.label, timer: 0.9, color: meta.color };

      if (kind === 'multi') {
        const current = st.balls.filter((b) => b.active);
        for (const orig of current) {
          if (st.balls.filter((b) => b.active).length >= 6) break;
          st.balls.push({
            active: true,
            x: orig.x,
            y: orig.y,
            vx: -orig.vx + (Math.random() - 0.5) * 35,
            vy: orig.vy * (orig.vy > 0 ? -1 : 1),
            fire: orig.fire,
            fast: orig.fast,
            stuck: false,
            trail: [],
          });
        }
      } else if (kind === 'wide') {
        st.wideTimer = 10;
      } else if (kind === 'fast') {
        st.balls.forEach((b) => {
          b.fast = true;
          b.vx *= 1.32;
          b.vy *= 1.32;
        });
      } else if (kind === 'fire') {
        st.balls.forEach((b) => (b.fire = true));
      } else if (kind === 'laser') {
        st.laserTimer = 9;
      } else if (kind === 'life') {
        st.lives = Math.min(5, st.lives + 1);
      } else if (kind === 'slow') {
        st.slowTimer = 6;
      }
      syncHud();
    };

    const damageBrick = (br: BrickDef, bx: number, by: number, fireHit: boolean) => {
      const st = stRef.current;
      if (br.kind === 'steel' && !fireHit) {
        playBrickBounce(mutedRef.current, 6);
        spawnSparks(bx, by, '#c5ccde', 5);
        return;
      }
      br.hp = fireHit ? 0 : br.hp - 1;
      if (br.hp <= 0) {
        st.combo += 1;
        const pts = (br.kind === 'gold' ? 250 : br.kind === 'armored' ? 150 : 80) + st.combo * 10;
        st.score += pts;
        st.liftAnim = Math.min(1, st.liftAnim + 0.55);
        st.shake = br.kind === 'gold' ? 3 : 1.4;
        playBrickBreak(mutedRef.current, st.combo);
        spawnSparks(bx, by, br.hiColor, 10);
        spawnPopup(st.popups, bx, by - 4, `+${pts}`, br.hiColor);

        if (br.hasPerk) {
          const p = st.perks.find((item) => !item.active);
          if (p) {
            st.perkSeed += 11;
            p.active = true;
            p.x = bx;
            p.y = by;
            p.vy = 56;
            p.kind = pickRandomPowerUp(st.perkSeed);
          }
        }
        syncHud();
      } else {
        playBrickBounce(mutedRef.current, 3);
        spawnSparks(bx, by, '#fffaf0', 5);
      }
    };

    useImperativeHandle(ref, () => ({
      pressDirection(dir) {
        const st = stRef.current;
        if (dir === 'left') st.paddleX = Math.max(st.paddleW / 2 + 4, st.paddleX - 24);
        else if (dir === 'right') st.paddleX = Math.min(W - st.paddleW / 2 - 4, st.paddleX + 24);
        else if (dir === 'up') launchOrShoot();
      },
      pressA() {
        launchOrShoot();
      },
      pressB() {
        launchOrShoot();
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

      const loop = (ts: number) => {
        const dt = Math.min(Math.max((ts - last) / 1000, 0), 0.05);
        last = ts;
        const st = stRef.current;

        if (!pausedRef.current && !st.lost && !st.cleared21) {
          t += dt;
          st.wideTimer = Math.max(0, st.wideTimer - dt);
          st.laserTimer = Math.max(0, st.laserTimer - dt);
          st.laserCd = Math.max(0, st.laserCd - dt);
          st.slowTimer = Math.max(0, st.slowTimer - dt);
          st.liftAnim = Math.max(0, st.liftAnim - dt * 1.8);
          st.shake = Math.max(0, st.shake - dt * 16);
          st.burstBanner.timer = Math.max(0, st.burstBanner.timer - dt);

          const curPW = st.wideTimer > 0 ? Math.min(112, st.paddleW * 1.45) : st.paddleW;
          st.paddleX = Math.max(curPW / 2 + 2, Math.min(W - curPW / 2 - 2, st.paddleX));
          const speedMul = st.slowTimer > 0 ? 0.65 : 1;

          for (const l of st.lasers) {
            if (!l.active) continue;
            l.y -= 210 * dt;
            if (l.y < 0) {
              l.active = false;
              continue;
            }
            for (const br of st.bricks) {
              if (br.hp <= 0) continue;
              const bx = BRICK_LEFT + br.col * (BRICK_W + BRICK_GAP);
              const by = BRICK_TOP + br.row * (BRICK_H + BRICK_GAP);
              if (l.x >= bx && l.x <= bx + BRICK_W && l.y >= by && l.y <= by + BRICK_H) {
                l.active = false;
                damageBrick(br, bx + BRICK_W / 2, by + BRICK_H / 2, false);
                break;
              }
            }
          }

          for (const p of st.perks) {
            if (!p.active) continue;
            p.y += p.vy * dt;
            if (p.y > H + 12) {
              p.active = false;
              continue;
            }
            if (Math.abs(p.y - PADDLE_Y) < 10 && Math.abs(p.x - st.paddleX) < curPW / 2 + 8) {
              p.active = false;
              applyPowerUp(p.kind);
            }
          }

          for (const b of st.balls) {
            if (!b.active) continue;
            if (b.stuck) {
              b.x = st.paddleX;
              b.y = PADDLE_Y - 7;
              b.trail.length = 0;
              continue;
            }
            b.trail.push({ x: b.x, y: b.y });
            if (b.trail.length > 6) b.trail.shift();

            b.x += b.vx * dt * speedMul;
            b.y += b.vy * dt * speedMul;

            if (b.x < 5) {
              b.x = 5;
              b.vx = Math.abs(b.vx);
              playBrickBounce(mutedRef.current, 0);
            } else if (b.x > W - 5) {
              b.x = W - 5;
              b.vx = -Math.abs(b.vx);
              playBrickBounce(mutedRef.current, 0);
            }
            if (b.y < 10) {
              b.y = 10;
              b.vy = Math.abs(b.vy);
              playBrickBounce(mutedRef.current, 1);
            }

            if (b.vy > 0 && b.y >= PADDLE_Y - 5 && b.y <= PADDLE_Y + 6) {
              if (Math.abs(b.x - st.paddleX) <= curPW / 2 + 4) {
                const norm = (b.x - st.paddleX) / (curPW / 2);
                const spd = Math.hypot(b.vx, b.vy);
                const ang = norm * Math.PI * 0.36;
                b.vx = Math.sin(ang) * spd;
                b.vy = -Math.max(70, Math.cos(ang) * spd);
                b.y = PADDLE_Y - 6;
                st.combo = 0;
                playBrickBounce(mutedRef.current, 2);
                spawnSparks(b.x, PADDLE_Y, '#5be7ff', 4);
              }
            }

            for (const br of st.bricks) {
              if (br.hp <= 0) continue;
              const bx = BRICK_LEFT + br.col * (BRICK_W + BRICK_GAP);
              const by = BRICK_TOP + br.row * (BRICK_H + BRICK_GAP);
              if (b.x + 4 >= bx && b.x - 4 <= bx + BRICK_W && b.y + 4 >= by && b.y - 4 <= by + BRICK_H) {
                damageBrick(br, bx + BRICK_W / 2, by + BRICK_H / 2, b.fire);
                if (!b.fire) {
                  const overlapX = Math.min(b.x + 4 - bx, bx + BRICK_W - (b.x - 4));
                  const overlapY = Math.min(b.y + 4 - by, by + BRICK_H - (b.y - 4));
                  if (overlapX < overlapY) b.vx *= -1;
                  else b.vy *= -1;
                }
                break;
              }
            }

            if (b.y > H + 10) b.active = false;
          }

          if (st.balls.filter((b) => b.active).length === 0) {
            st.lives -= 1;
            if (st.lives <= 0) st.lost = true;
            else {
              spawnBallOnPaddle();
              spawnPopup(st.popups, W / 2, H / 2, 'BALL LOST!', '#ff477e');
            }
            syncHud();
          }

          if (countBreakableBricks(st.bricks) === 0 && st.bricks.length > 0) {
            playLevelUp(mutedRef.current);
            playCrowdCheer(mutedRef.current);
            if (st.level >= TOTAL_BRICK_LEVELS) {
              st.cleared21 = true;
              playVictoryFanfare(mutedRef.current);
              onWinRef.current(st.score);
            } else {
              loadLevel(st.level + 1, true);
            }
          }
        }

        for (const s of st.sparks) {
          if (!s.active) continue;
          s.life -= dt;
          if (s.life <= 0) {
            s.active = false;
            continue;
          }
          s.vy += 120 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
        }
        updatePopups(st.popups, dt);

        // === CLEAN, ULTRA-READABLE BREAKOUT PLAYFIELD ===
        ctx.save();
        if (st.shake > 0) {
          ctx.translate((Math.random() - 0.5) * st.shake * 2, (Math.random() - 0.5) * st.shake * 2);
        }

        // Clean dark midnight court with ultra-subtle structural grid (zero visual clutter!)
        px(ctx, 0, 0, W, H, '#121024');
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        for (let gx = 0; gx < W; gx += 24) ctx.fillRect(gx, 0, 1, H);
        for (let gy = 0; gy < H; gy += 24) ctx.fillRect(0, gy, W, 1);

        // Thin arena rim border
        px(ctx, 0, 0, W, 2, '#f07c2e');
        px(ctx, 0, 0, 2, H, '#2f2950');
        px(ctx, W - 2, 0, 2, H, '#2f2950');

        // Bricks with beveled 3D arcade shading & damage cracks
        for (const br of st.bricks) {
          if (br.hp <= 0) continue;
          const bx = BRICK_LEFT + br.col * (BRICK_W + BRICK_GAP);
          const by = BRICK_TOP + br.row * (BRICK_H + BRICK_GAP);
          px(ctx, bx, by, BRICK_W, BRICK_H, '#0a0814');
          px(ctx, bx + 1, by + 1, BRICK_W - 2, BRICK_H - 2, br.color);
          px(ctx, bx + 1, by + 1, BRICK_W - 2, 2, br.hiColor);
          if (br.hasPerk) px(ctx, bx + BRICK_W / 2 - 2, by + 3, 4, 3, '#fffaf0');
          if (br.maxHp > 1 && br.hp < br.maxHp) {
            px(ctx, bx + 8, by + 2, 2, 5, '#0a0814');
            px(ctx, bx + 10, by + 4, 4, 2, '#0a0814');
          }
        }

        // Tiny cheering weightlifter tucked cleanly out of the ball's path in bottom-right corner!
        drawCornerWeightlifter(ctx, W - 19, H - 2, st.liftAnim, t);

        // Falling perk capsules
        for (const p of st.perks) {
          if (!p.active) continue;
          const meta = POWERUP_META[p.kind];
          px(ctx, p.x - 10, p.y - 6, 20, 12, '#0a0814');
          px(ctx, p.x - 9, p.y - 5, 18, 10, meta.color);
          ctx.fillStyle = '#0a0814';
          ctx.font = 'bold 7px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(meta.short, Math.round(p.x), Math.round(p.y + 3));
        }

        // Lasers
        for (const l of st.lasers) {
          if (!l.active) continue;
          px(ctx, l.x - 1, l.y - 6, 3, 12, '#ff47ff');
          px(ctx, l.x, l.y - 6, 1, 10, '#fffaf0');
        }

        // Sleek Barbell Paddle!
        const curPW = st.wideTimer > 0 ? Math.min(112, st.paddleW * 1.45) : st.paddleW;
        const pLeft = Math.round(st.paddleX - curPW / 2);
        px(ctx, pLeft - 2, PADDLE_Y - 2, curPW + 4, 10, '#0a0814');
        px(ctx, pLeft + 4, PADDLE_Y, curPW - 8, 6, st.laserTimer > 0 ? '#e024c3' : '#d6dceb');
        px(ctx, pLeft + 4, PADDLE_Y, curPW - 8, 2, '#ffffff');
        px(ctx, pLeft - 1, PADDLE_Y - 3, 6, 12, '#e04838');
        px(ctx, pLeft + curPW - 5, PADDLE_Y - 3, 6, 12, '#e04838');

        // Active balls with crisp tracking motion trail!
        for (const b of st.balls) {
          if (!b.active) continue;
          const col = b.fire ? '#ff4757' : b.fast ? '#ff7b29' : '#ffd23f';
          for (let i = 0; i < b.trail.length; i++) {
            const pt = b.trail[i];
            const a = ((i + 1) / b.trail.length) * 0.36;
            ctx.fillStyle = b.fire
              ? `rgba(255,71,87,${a})`
              : `rgba(255,210,63,${a})`;
            ctx.fillRect(Math.round(pt.x - 2), Math.round(pt.y - 2), 4, 4);
          }
          px(ctx, b.x - 4, b.y - 4, 8, 8, '#0a0814');
          px(ctx, b.x - 3, b.y - 3, 6, 6, col);
          px(ctx, b.x - 2, b.y - 2, 3, 3, '#fffaf0');
        }

        for (const s of st.sparks) {
          if (!s.active) continue;
          px(ctx, s.x, s.y, 3, 3, s.color);
        }
        drawFloatingPopups(ctx, st.popups);

        if (st.burstBanner.timer > 0) {
          drawComicBurst(ctx, W / 2, 16, st.burstBanner.text, st.burstBanner.color);
        }

        ctx.restore();
        raf = window.requestAnimationFrame(loop);
      };

      raf = window.requestAnimationFrame(loop);
      return () => window.cancelAnimationFrame(raf);
    }, []);

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      stRef.current.paddleX = ((e.clientX - rect.left) / rect.width) * W;
    };

    return (
      <div className="relative w-full h-full flex flex-col bg-[#121024] overflow-hidden">
        <div className="flex items-center justify-between gap-1 px-2 py-1 bg-[#0b0918] border-b border-white/10 shrink-0 text-white">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => loadLevel(hud.level - 1, true)}
              disabled={hud.level <= 1}
              aria-label="Previous level"
              className="px-1.5 py-0.5 bg-[#262040] disabled:opacity-35 font-pixel text-[8px] cursor-pointer"
            >
              ‹
            </button>
            <span className="font-pixel text-[8px] text-[#ffd23f] tabular-nums">
              LV {hud.level}/{TOTAL_BRICK_LEVELS}
            </span>
            <button
              type="button"
              onClick={() => loadLevel(hud.level + 1, true)}
              disabled={hud.level >= TOTAL_BRICK_LEVELS}
              aria-label="Next level"
              className="px-1.5 py-0.5 bg-[#262040] disabled:opacity-35 font-pixel text-[8px] cursor-pointer"
            >
              ›
            </button>
          </div>

          <span className="font-silk text-[10px] text-[#7cf2a6] tabular-nums">{hud.score}</span>

          <div className="flex items-center gap-1" aria-label={`${hud.lives} balls left`}>
            {Array.from({ length: Math.min(5, hud.lives) }).map((_, i) => (
              <span key={i} className="block w-2.5 h-2.5 rounded-full bg-[#ffd23f] border border-black" />
            ))}
          </div>
        </div>

        <div className="relative flex-1 min-h-0 flex items-center justify-center bg-[#121024]">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            onPointerMove={handlePointerMove}
            onPointerDown={(e) => {
              handlePointerMove(e);
              launchOrShoot();
            }}
            data-testid="gym-canvas"
            className="pixel-canvas w-full h-full object-contain touch-none cursor-ew-resize"
            aria-label="Gym Quest 21-level brick breaker game"
          />

          {hud.lost && (
            <div className="absolute inset-0 bg-black/74 flex items-center justify-center p-4">
              <div className="pixel-box bg-[#f8f1e0] text-[#1e1824] p-4 flex flex-col items-center gap-2.5 text-center max-w-[230px]">
                <span className="font-pixel text-xs text-[#c44141]">OUT OF BALLS!</span>
                <p className="font-silk text-xs">Stage {hud.level} ({hud.levelName}) · {hud.score} pts</p>
                <button
                  type="button"
                  onClick={() => loadLevel(hud.level, false)}
                  className="pixel-btn-yes bg-[#2b8a55] text-white font-pixel text-[10px] px-4 py-2 cursor-pointer"
                >
                  RETRY LV {hud.level}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="bg-[#0b0918] px-2.5 py-1.5 border-t border-white/10 shrink-0 flex items-center justify-between gap-2">
          <span className="font-silk text-[10px] text-[#f0dec4] truncate">
            {hud.levelName} · {hud.laserActive ? 'TAP [A] TO FIRE LASERS!' : 'Drag / D-Pad · [A] Launch'}
          </span>
          <button
            type="button"
            onClick={() => onWinRef.current(hud.score)}
            className="font-pixel text-[7px] px-2 py-1 bg-[#f07c2e] hover:bg-[#ff9447] text-[#120e1a] cursor-pointer shrink-0"
          >
            FINISH
          </button>
        </div>
      </div>
    );
  },
);
