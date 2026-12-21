/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  playCrowdCheer,
  playDashPulse,
  playFeverStart,
  playGymPunch,
  playShrinkNo,
} from '../../game/audio';
import {
  PIXEL_PAL,
  drawComicBurst,
  drawFloatingPopups,
  drawHeroCharacter,
  drawLandlordBot,
  drawPixelStar,
  px,
  spawnPopup,
  updatePopups,
  type FloatingPopup,
} from '../../game/pixelSprites';
import {
  RENT_HUSTLE_TARGET_COINS,
  clampRentHeroX,
} from '../../game/rentGameRules';

export interface RentHustleHandle {
  moveDir: (dir: 'left' | 'right' | 'up' | 'down') => void;
  dashMagnet: () => void;
  shrinkPulse: () => void;
  reset: () => void;
}

interface RentHustleCanvasProps {
  paused: boolean;
  muted: boolean;
  onComplete: (score: number, bonusCoins: number) => void;
}

interface YesProjectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'bill' | 'bouncer' | 'homing' | 'rocket';
  spin: number;
  scale: number;
}

interface Spark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface AfterImage {
  active: boolean;
  x: number;
  y: number;
  life: number;
  color: string;
}

const W = 224;
const H = 166;
const FLOOR_Y = 148;

export const RentHustleCanvas = forwardRef<RentHustleHandle, RentHustleCanvasProps>(
  function RentHustleCanvas({ paused, muted, onComplete }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [hud, setHud] = useState({
      yesHits: 0,
      wave: 1,
      survivedSec: 0,
      dodged: 0,
      repelReady: true,
    });

    const pausedRef = useRef(paused);
    const mutedRef = useRef(muted);
    const onCompleteRef = useRef(onComplete);

    useEffect(() => {
      pausedRef.current = paused;
      mutedRef.current = muted;
      onCompleteRef.current = onComplete;
    }, [paused, muted, onComplete]);

    const stRef = useRef({
      heroX: 112,
      targetX: 112,
      heroY: FLOOR_Y,
      heroVy: 0,
      facing: 1 as 1 | -1,
      walkPhase: 0,
      squashX: 1,
      squashY: 1,
      yesHits: 0,
      dodged: 0,
      survived: 0,
      wave: 1,
      dashTimer: 0,
      dashCooldown: 0,
      invulnTimer: 0,
      repelCooldown: 0,
      pulseRadius: 0,
      pulseAlpha: 0,
      shake: 0,
      spawnTimer: 0.55,
      completeTriggered: false,
      landlordMood: 'smug' as 'smug' | 'sweat' | 'cheer',
      burstBanner: { text: 'DODGE THE YES!!', timer: 1.4, color: '#ff477e' },
      projectiles: Array.from({ length: 28 }, (): YesProjectile => ({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        kind: 'bill',
        spin: 0,
        scale: 1,
      })),
      sparks: Array.from({ length: 56 }, (): Spark => ({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.45,
        color: '#ffd23f',
      })),
      afterImages: Array.from({ length: 12 }, (): AfterImage => ({
        active: false,
        x: 0,
        y: 0,
        life: 0,
        color: '#5be7ff',
      })),
      popups: Array.from({ length: 14 }, (): FloatingPopup => ({
        active: false,
        x: 0,
        y: 0,
        vy: -26,
        text: '',
        color: '#ffd23f',
        life: 0,
        maxLife: 0.72,
      })),
    });

    const spawnSparks = (x: number, y: number, color: string, count: number) => {
      let n = 0;
      for (const s of stRef.current.sparks) {
        if (!s.active && n < count) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 24 + Math.random() * 78;
          s.active = true;
          s.x = x;
          s.y = y;
          s.vx = Math.cos(ang) * spd;
          s.vy = Math.sin(ang) * spd - 16;
          s.life = 0;
          s.maxLife = 0.25 + Math.random() * 0.28;
          s.color = color;
          n++;
        }
      }
    };

    const syncHud = () => {
      const st = stRef.current;
      setHud({
        yesHits: st.yesHits,
        wave: st.wave,
        survivedSec: Math.floor(st.survived),
        dodged: st.dodged,
        repelReady: st.repelCooldown <= 0,
      });
    };

    const spawnWaveProjectile = () => {
      const st = stRef.current;
      const slot = st.projectiles.find((p) => !p.active);
      if (!slot) return;

      const roll = Math.random();
      let kind: YesProjectile['kind'] = 'bill';
      if (st.wave >= 4 && roll > 0.76) kind = 'rocket';
      else if (st.wave >= 3 && roll > 0.56) kind = 'homing';
      else if (st.wave >= 2 && roll > 0.42) kind = 'bouncer';

      slot.active = true;
      slot.kind = kind;
      slot.x = 18 + Math.random() * (W - 36);
      slot.y = 26;
      slot.scale = 1;
      slot.spin = Math.random() * Math.PI * 2;
      const speedMul = 1 + (st.wave - 1) * 0.14;

      if (kind === 'bouncer') {
        slot.vx = (Math.random() < 0.5 ? -1 : 1) * (46 + Math.random() * 26);
        slot.vy = 62 * speedMul;
      } else if (kind === 'homing') {
        slot.vx = 0;
        slot.vy = 48 * speedMul;
      } else if (kind === 'rocket') {
        slot.vx = (Math.random() - 0.5) * 14;
        slot.vy = 115 * speedMul;
      } else {
        slot.vx = (Math.random() - 0.5) * 26;
        slot.vy = (64 + Math.random() * 24) * speedMul;
      }
    };

    const triggerDash = () => {
      const st = stRef.current;
      if (pausedRef.current || st.completeTriggered || st.dashCooldown > 0) return;
      st.dashTimer = 0.28;
      st.dashCooldown = 0.55;
      st.invulnTimer = Math.max(st.invulnTimer, 0.34);
      st.targetX = clampRentHeroX(st.heroX + st.facing * 44, 18, W - 18);
      st.heroVy = -115;
      st.squashX = 1.25;
      st.squashY = 0.78;
      playDashPulse(mutedRef.current);
      spawnSparks(st.heroX, st.heroY - 12, '#5be7ff', 10);
      spawnPopup(st.popups, st.heroX, st.heroY - 46, 'DODGE!', '#5be7ff');
    };

    const triggerRepelPulse = () => {
      const st = stRef.current;
      if (pausedRef.current || st.completeTriggered || st.repelCooldown > 0) return;
      st.repelCooldown = 2.8;
      st.pulseRadius = 10;
      st.pulseAlpha = 1;
      st.shake = 2.5;
      playShrinkNo(mutedRef.current, 3);
      let pushed = 0;
      for (const p of st.projectiles) {
        if (!p.active) continue;
        const dist = Math.hypot(p.x - st.heroX, p.y - (st.heroY - 22));
        if (dist < 78) {
          p.vy = -120;
          p.vx = (p.x - st.heroX) * 3.5;
          p.scale = Math.max(0.5, p.scale * 0.75);
          pushed++;
          spawnSparks(p.x, p.y, '#ff94ac', 5);
        }
      }
      st.dodged += pushed;
      spawnPopup(st.popups, st.heroX, st.heroY - 50, pushed > 0 ? `REPEL x${pushed}!` : 'NO SHIELD!', '#ffd23f');
      syncHud();
    };

    const resetHustle = () => {
      const st = stRef.current;
      st.heroX = 112;
      st.targetX = 112;
      st.heroY = FLOOR_Y;
      st.heroVy = 0;
      st.yesHits = 0;
      st.dodged = 0;
      st.survived = 0;
      st.wave = 1;
      st.dashTimer = 0;
      st.dashCooldown = 0;
      st.invulnTimer = 0;
      st.repelCooldown = 0;
      st.pulseAlpha = 0;
      st.shake = 0;
      st.completeTriggered = false;
      st.landlordMood = 'smug';
      st.burstBanner = { text: 'DODGE THE YES!!', timer: 1.3, color: '#ff477e' };
      st.projectiles.forEach((p) => (p.active = false));
      st.sparks.forEach((s) => (s.active = false));
      st.popups.forEach((p) => (p.active = false));
      syncHud();
    };

    useImperativeHandle(ref, () => ({
      moveDir(dir) {
        const st = stRef.current;
        if (pausedRef.current || st.completeTriggered) return;
        if (dir === 'left') {
          st.targetX = clampRentHeroX(st.targetX - 24, 18, W - 18);
          st.facing = -1;
        } else if (dir === 'right') {
          st.targetX = clampRentHeroX(st.targetX + 24, 18, W - 18);
          st.facing = 1;
        } else if (dir === 'up') {
          triggerDash();
        } else if (dir === 'down') {
          triggerRepelPulse();
        }
      },
      dashMagnet() {
        triggerDash();
      },
      shrinkPulse() {
        triggerRepelPulse();
      },
      reset() {
        resetHustle();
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
      let trailTick = 0;
      let hudTick = 0;

      const loop = (ts: number) => {
        const dt = Math.min(Math.max((ts - last) / 1000, 0), 0.05);
        last = ts;
        const st = stRef.current;

        if (!pausedRef.current) {
          t += dt;
          if (!st.completeTriggered) st.survived += dt;
          st.shake = Math.max(0, st.shake - dt * 14);
          st.burstBanner.timer = Math.max(0, st.burstBanner.timer - dt);
          st.dashTimer = Math.max(0, st.dashTimer - dt);
          st.dashCooldown = Math.max(0, st.dashCooldown - dt);
          st.invulnTimer = Math.max(0, st.invulnTimer - dt);
          st.repelCooldown = Math.max(0, st.repelCooldown - dt);
          st.pulseAlpha = Math.max(0, st.pulseAlpha - dt * 2.8);
          if (st.pulseAlpha > 0) st.pulseRadius += dt * 165;

          st.squashX += (1 - st.squashX) * Math.min(1, dt * 12);
          st.squashY += (1 - st.squashY) * Math.min(1, dt * 12);

          // Escalating wave difficulty!
          const nextWave = Math.min(5, 1 + Math.floor(st.survived / 8) + Math.floor(st.yesHits / 6));
          if (nextWave > st.wave) {
            st.wave = nextWave;
            st.burstBanner = {
              text: nextWave >= 5 ? 'MAX SWARM!!' : `WAVE ${nextWave}! FASTER!`,
              timer: 1.1,
              color: nextWave >= 4 ? '#e04838' : '#ffd23f',
            };
            playFeverStart(mutedRef.current);
          }

          // Hero movement
          const dx = st.targetX - st.heroX;
          if (Math.abs(dx) > 1.2) {
            st.facing = dx >= 0 ? 1 : -1;
            const moveSpd = st.dashTimer > 0 ? 15 : 10.5;
            st.heroX += dx * Math.min(1, dt * moveSpd);
            st.walkPhase += dt * (st.dashTimer > 0 ? 22 : 16);
          }

          st.heroVy += 380 * dt;
          st.heroY += st.heroVy * dt;
          if (st.heroY >= FLOOR_Y) {
            if (st.heroVy > 60) {
              st.squashX = 1.2;
              st.squashY = 0.82;
            }
            st.heroY = FLOOR_Y;
            st.heroVy = 0;
          }

          // Dash afterimages
          if (st.dashTimer > 0) {
            trailTick += dt;
            if (trailTick > 0.035) {
              trailTick = 0;
              const img = st.afterImages.find((a) => !a.active);
              if (img) {
                const cols = ['#5be7ff', '#ff477e', '#ffd23f'];
                img.active = true;
                img.x = st.heroX;
                img.y = st.heroY;
                img.life = 0.24;
                img.color = cols[Math.floor(Math.random() * cols.length)];
              }
            }
          }

          // Spawn relentless YES waves!
          if (!st.completeTriggered) {
            st.spawnTimer -= dt;
            if (st.spawnTimer <= 0) {
              const burstCount = st.wave >= 4 ? 2 : 1;
              for (let i = 0; i < burstCount; i++) spawnWaveProjectile();
              st.spawnTimer = Math.max(0.24, 0.62 - st.wave * 0.08);
            }
          }

          // Update YES projectiles & collision check!
          for (const p of st.projectiles) {
            if (!p.active) continue;
            p.spin += dt * 5;
            if (p.kind === 'homing' && p.y < FLOOR_Y - 12 && p.vy > 0) {
              const steer = Math.sign(st.heroX - p.x) * 42;
              p.vx += (steer - p.vx) * Math.min(1, dt * 2.5);
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;

            // Wall bounce for bouncers
            if (p.x < 12 || p.x > W - 12) {
              p.vx *= -1;
              p.x = Math.max(12, Math.min(W - 12, p.x));
            }
            if (p.y < -28) {
              p.active = false;
              continue;
            }
            if (p.y > FLOOR_Y + 12) {
              p.active = false;
              st.dodged += 1;
              continue;
            }

            // Hit Naomi! (Invulnerable during quick dash)
            const dist = Math.hypot(p.x - st.heroX, p.y - (st.heroY - 22));
            if (dist < 17 * p.scale + 4 && st.invulnTimer <= 0 && !st.completeTriggered) {
              p.active = false;
              st.yesHits += 1;
              st.invulnTimer = 0.28;
              st.squashX = 1.3;
              st.squashY = 0.72;
              st.shake = 3.2;
              st.landlordMood = 'cheer';
              playGymPunch(mutedRef.current, Math.min(6, Math.ceil(st.yesHits / 3)));
              spawnSparks(p.x, p.y, '#33b86b', 10);
              spawnSparks(p.x, p.y, '#ffd23f', 6);
              spawnPopup(
                st.popups,
                st.heroX,
                st.heroY - 46,
                `YES! ${st.yesHits}/${RENT_HUSTLE_TARGET_COINS}`,
                '#7cf2a6',
              );
              syncHud();

              if (st.yesHits >= RENT_HUSTLE_TARGET_COINS) {
                st.completeTriggered = true;
                st.burstBanner = { text: 'RENT ACCEPTED!!', timer: 1.5, color: '#33b86b' };
                playCrowdCheer(mutedRef.current);
                spawnSparks(W / 2, H / 2, '#ffd23f', 32);
                spawnSparks(W / 2, H / 2, '#ff477e', 22);
                const finalScore = Math.round(st.survived * 25 + st.dodged * 15);
                window.setTimeout(() => onCompleteRef.current(finalScore, st.yesHits), 950);
              }
            }
          }

          // Update particles & popups
          for (const s of st.sparks) {
            if (!s.active) continue;
            s.life += dt;
            if (s.life >= s.maxLife) {
              s.active = false;
              continue;
            }
            s.vy += 120 * dt;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
          }
          for (const img of st.afterImages) {
            if (!img.active) continue;
            img.life -= dt;
            if (img.life <= 0) img.active = false;
          }
          updatePopups(st.popups, dt);

          hudTick += dt;
          if (hudTick > 0.25) {
            hudTick = 0;
            syncHud();
          }
        }

        // === RENDER SUNSET ROOFTOP ARCADE STAGE ===
        ctx.save();
        if (st.shake > 0) {
          ctx.translate((Math.random() - 0.5) * st.shake * 2, (Math.random() - 0.5) * st.shake * 2);
        }

        // Rich multi-band sunset sky gradient
        px(ctx, 0, 0, W, 32, '#1f1b38');
        px(ctx, 0, 32, W, 28, '#3d2859');
        px(ctx, 0, 60, W, 24, '#7d3b66');
        px(ctx, 0, 84, W, 22, '#cf5d59');
        px(ctx, 0, 106, W, 22, '#f79c54');

        // Glowing horizon sun
        px(ctx, 84, 88, 56, 36, '#ffd23f');
        px(ctx, 90, 92, 44, 28, '#fff6a8');
        // Retro sun scan slits
        px(ctx, 84, 104, 56, 3, '#f79c54');
        px(ctx, 84, 112, 56, 4, '#f79c54');

        // Twinkling sky stars
        if (Math.floor(t * 2.5) % 2 === 0) {
          drawPixelStar(ctx, 26, 18, '#fff6b0');
          drawPixelStar(ctx, 188, 22, '#5be7ff');
          drawPixelStar(ctx, 146, 14, '#ffffff');
        }
        // Crescent moon
        px(ctx, 48, 16, 10, 12, '#fff6b0');
        px(ctx, 52, 18, 8, 9, '#1f1b38');

        // Layered parallax city skyline silhouettes with glowing windows
        px(ctx, 0, 92, 34, 48, '#1a152e');
        px(ctx, 32, 78, 28, 62, '#221b3b');
        px(ctx, 58, 98, 24, 42, '#1a152e');
        px(ctx, 144, 86, 32, 54, '#221b3b');
        px(ctx, 174, 72, 26, 68, '#1a152e');
        px(ctx, 198, 90, 26, 50, '#221b3b');
        // Lit skyline dots
        const blinkWin = Math.floor(t * 2) % 3;
        px(ctx, 38, 86, 3, 3, blinkWin === 0 ? '#ffd23f' : '#5be7ff');
        px(ctx, 46, 94, 3, 3, '#ffd23f');
        px(ctx, 180, 82, 3, 3, blinkWin === 1 ? '#ff477e' : '#ffd23f');
        px(ctx, 188, 96, 3, 3, '#5be7ff');

        // Overhead landlord balcony gantry where Landlord throws YES bills!
        px(ctx, 0, 28, W, 4, '#4c3566');
        px(ctx, 0, 32, W, 2, '#1a1423');
        const landlordX = 112 + Math.sin(t * (1.2 + st.wave * 0.25)) * 78;
        drawLandlordBot(ctx, landlordX, 29, t, st.landlordMood);

        // Rooftop deck / tiled arena floor
        px(ctx, 0, 128, W, 12, '#3d3354');
        px(ctx, 0, 128, W, 2, '#ff477e'); // neon safety rail
        px(ctx, 0, 140, W, H - 140, '#282138');
        for (let tx = 0; tx < W; tx += 16) {
          px(ctx, tx, 142, 14, 18, tx % 32 === 0 ? '#322947' : '#2e2640');
          px(ctx, tx, 140, 14, 2, '#4a3d66');
        }

        // Speed / danger flash lines on high waves
        if (st.wave >= 3) {
          for (let i = 0; i < 4; i++) {
            const sx = (i * 61 + Math.floor(t * 28)) % W;
            px(ctx, sx, (t * 240 + i * 43) % H, 1, 14, 'rgba(255,255,255,0.2)');
          }
        }

        // Repel shield pulse ring
        if (st.pulseAlpha > 0) {
          ctx.save();
          ctx.strokeStyle = '#ffd23f';
          ctx.globalAlpha = st.pulseAlpha;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(Math.round(st.heroX), Math.round(st.heroY - 22), st.pulseRadius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Dash rainbow afterimages
        for (const img of st.afterImages) {
          if (!img.active) continue;
          ctx.save();
          ctx.globalAlpha = img.life * 2.4;
          px(ctx, img.x - 10, img.y - 40, 20, 38, img.color);
          ctx.restore();
        }

        // Contact shadow under Naomi
        const shadowScale = Math.max(0.45, 1 - (FLOOR_Y - st.heroY) / 70);
        ctx.fillStyle = 'rgba(10, 6, 18, 0.45)';
        ctx.fillRect(Math.round(st.heroX - 12 * shadowScale), FLOOR_Y - 2, Math.round(24 * shadowScale), 4);

        // Full-body expressive Naomi dodging desperately!
        const blink = st.invulnTimer > 0 && Math.floor(t * 24) % 2 === 0;
        if (!blink) {
          drawHeroCharacter(ctx, {
            x: st.heroX,
            y: st.heroY,
            t,
            facing: st.facing,
            squashX: st.squashX,
            squashY: st.squashY,
            walkPhase: st.walkPhase,
            expression: st.completeTriggered
              ? 'cool'
              : st.yesHits >= 15
                ? 'cry'
                : st.dashTimer > 0
                  ? 'focus'
                  : 'surprised',
            armsUp: st.completeTriggered || st.dashTimer > 0,
            headband: true,
            scarfColor: '#5be7ff',
          });
        }

        // Draw incoming YES projectiles!
        for (const p of st.projectiles) {
          if (!p.active) continue;
          ctx.save();
          ctx.translate(Math.round(p.x), Math.round(p.y));
          ctx.scale(p.scale, p.scale);
          if (p.kind === 'rocket') {
            px(ctx, -6, -12, 12, 22, PIXEL_PAL.ink);
            px(ctx, -5, -10, 10, 18, '#e04838');
            px(ctx, -3, -15, 6, 6, '#ffd23f');
            px(ctx, -3, 8, 6, 6, '#ff7b29');
            ctx.fillStyle = '#fffaf0';
            ctx.font = 'bold 6px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('YES', 0, 2);
          } else if (p.kind === 'homing') {
            ctx.rotate(Math.sin(p.spin) * 0.18);
            px(ctx, -12, -8, 24, 16, PIXEL_PAL.ink);
            px(ctx, -11, -7, 22, 14, '#ff477e');
            px(ctx, -10, -6, 20, 3, '#ffa6c1');
            ctx.fillStyle = '#fffaf0';
            ctx.font = 'bold 7px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('YES!', 0, 3);
          } else if (p.kind === 'bouncer') {
            ctx.rotate(p.spin * 0.4);
            px(ctx, -11, -7, 22, 14, PIXEL_PAL.ink);
            px(ctx, -10, -6, 20, 12, '#ffd23f');
            ctx.fillStyle = '#1a1423';
            ctx.font = 'bold 7px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('YES', 0, 3);
          } else {
            px(ctx, -11, -7, 22, 14, PIXEL_PAL.ink);
            px(ctx, -10, -6, 20, 12, '#2b8a55');
            px(ctx, -9, -5, 18, 2, '#7cf2a6');
            ctx.fillStyle = '#fffaf0';
            ctx.font = 'bold 7px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('YES', 0, 3);
          }
          ctx.restore();
        }

        // Sparks & floating popups
        for (const s of st.sparks) {
          if (!s.active) continue;
          px(ctx, s.x, s.y, 3, 3, s.color);
        }
        drawFloatingPopups(ctx, st.popups);

        if (st.burstBanner.timer > 0) {
          drawComicBurst(ctx, W / 2, 54, st.burstBanner.text, st.burstBanner.color, '#1a1423');
        }

        ctx.restore();
        raf = window.requestAnimationFrame(loop);
      };

      raf = window.requestAnimationFrame(loop);
      return () => window.cancelAnimationFrame(raf);
    }, []);

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.buttons === 0 && e.pointerType === 'mouse') return;
      const rect = e.currentTarget.getBoundingClientRect();
      const lx = ((e.clientX - rect.left) / rect.width) * W;
      stRef.current.targetX = clampRentHeroX(lx, 18, W - 18);
    };

    const pct = Math.min(100, Math.round((hud.yesHits / RENT_HUSTLE_TARGET_COINS) * 100));

    return (
      <div className="relative w-full h-full flex flex-col bg-[#1b1622] overflow-hidden">
        {/* Crisp Rent Dodge HUD */}
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#120e17] text-[#f8f1e0] border-b border-white/10 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="font-pixel text-[8px] text-[#7cf2a6] tabular-nums">
              YES {hud.yesHits}/{RENT_HUSTLE_TARGET_COINS}
            </span>
            <div className="w-16 sm:w-20 h-2.5 bg-[#2a2234] border border-black overflow-hidden">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${pct}%`,
                  background:
                    pct > 75
                      ? 'linear-gradient(90deg, #ffd23f, #33b86b)'
                      : 'linear-gradient(90deg, #ff477e, #ffd23f)',
                }}
              />
            </div>
          </div>

          <span className="font-silk text-[10px] tabular-nums text-[#fff6b0]">
            W{hud.wave} · {hud.survivedSec}s
          </span>

          <button
            type="button"
            onClick={() => onCompleteRef.current(hud.survivedSec * 25 + hud.dodged * 15, hud.yesHits)}
            className="font-pixel text-[7px] px-1.5 py-1 bg-[#2b8a55] hover:bg-[#35a164] text-white cursor-pointer"
          >
            DEAL
          </button>
        </div>

        {/* Full-bleed sunset rooftop dodge arena */}
        <div className="relative flex-1 min-h-0 bg-[#1f1b38]">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            onPointerDown={(e) => {
              handlePointerMove(e);
              triggerDash();
            }}
            onPointerMove={handlePointerMove}
            data-testid="rent-hustle-canvas"
            className="pixel-canvas w-full h-full object-cover touch-none cursor-pointer"
            aria-label="Rent Quest dodge the YES survival hustle"
          />
        </div>

        {/* Compact action controls strip */}
        <div className="bg-[#181320] px-2.5 py-1.5 border-t border-white/10 shrink-0 flex items-center justify-between gap-2">
          <span className="font-silk text-[10px] text-[#f0dec4] truncate">
            Dodge the YES! 20 hits!
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={triggerRepelPulse}
              className={`font-pixel text-[7px] px-2 py-1 border border-black cursor-pointer whitespace-nowrap ${
                hud.repelReady
                  ? 'bg-[#c44141] hover:bg-[#d95050] text-white'
                  : 'bg-[#3b3446] text-[#9b93a8]'
              }`}
            >
              NO [B]
            </button>
            <button
              type="button"
              onClick={triggerDash}
              className="bg-[#2b8a55] hover:bg-[#35a164] text-white font-pixel text-[7px] px-2 py-1 border border-black cursor-pointer whitespace-nowrap"
            >
              DASH [A]
            </button>
          </div>
        </div>
      </div>
    );
  },
);
