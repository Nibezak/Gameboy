/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { playCoinPickup, playCrowdCheer, playMotoHit, playMotoShield, playMotoShoot } from '../../game/audio';
import {
  drawComicBurst,
  drawFloatingPopups,
  drawPixelHeart,
  drawPixelStar,
  px,
  spawnPopup,
  updatePopups,
  type FloatingPopup,
} from '../../game/pixelSprites';
import { MOTO_MAX_HP, MOTO_TARGET_KOS } from '../../game/rentGameRules';

export interface MiniGameHandle {
  pressDirection: (dir: 'up' | 'down' | 'left' | 'right') => void;
  pressA: () => void;
  pressB: () => void;
  reset: () => void;
}

interface MotoCombatCanvasProps {
  paused: boolean;
  muted: boolean;
  onWin: (kos: number) => void;
}

type VehicleKind = 'car' | 'truck' | 'biker';

interface Rival {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  hp: number;
  maxHp: number;
  kind: VehicleKind;
  color: string;
  hiColor: string;
  flash: number;
  wobble: number;
}

interface Bolt {
  active: boolean;
  x: number;
  y: number;
  vy: number;
}

interface Pickup {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  kind: 'heart' | 'turbo';
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const W = 240;
const H = 200;
const LANE_X = [64, 120, 176];
const CAR_COLORS: Array<[string, string]> = [
  ['#2e7bff', '#85b8ff'],
  ['#ffca28', '#fff099'],
  ['#33b86b', '#86f2b3'],
  ['#e024c3', '#ff9bf0'],
];

/** Detailed top-down sports coupe — unmistakably a CAR! */
function drawSportsCar(ctx: CanvasRenderingContext2D, r: Rival) {
  const x = Math.round(r.x);
  const y = Math.round(r.y);
  const body = r.flash > 0 ? '#fffaf0' : r.color;
  const hi = r.flash > 0 ? '#ffffff' : r.hiColor;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillRect(x - 13, y - 16, 28, 36);

  // 4 chunky tires poking cleanly out
  px(ctx, x - 14, y - 14, 4, 8, '#0f0e14');
  px(ctx, x + 10, y - 14, 4, 8, '#0f0e14');
  px(ctx, x - 14, y + 7, 4, 9, '#0f0e14');
  px(ctx, x + 10, y + 7, 4, 9, '#0f0e14');

  // Main chassis silhouette + rounded bumper corners
  px(ctx, x - 11, y - 18, 22, 36, '#14121d');
  px(ctx, x - 10, y - 17, 20, 34, body);
  // Racing stripes
  px(ctx, x - 3, y - 17, 2, 34, 'rgba(255,255,255,0.42)');
  px(ctx, x + 1, y - 17, 2, 34, 'rgba(255,255,255,0.42)');
  // Hood highlight
  px(ctx, x - 8, y - 15, 16, 4, hi);

  // Side mirrors
  px(ctx, x - 13, y - 5, 3, 2, body);
  px(ctx, x + 10, y - 5, 3, 2, body);

  // Front windshield + roof cabin + rear glass
  px(ctx, x - 8, y - 9, 16, 6, '#192a45');
  px(ctx, x - 7, y - 8, 5, 2, '#69b4ff'); // glass reflection
  px(ctx, x - 7, y - 3, 14, 10, hi);
  px(ctx, x - 6, y - 2, 12, 8, body);
  px(ctx, x - 7, y + 7, 14, 4, '#162236');

  // Twin bright rear brake lights & front headlights
  px(ctx, x - 9, y + 15, 6, 2, '#ff2a55');
  px(ctx, x + 3, y + 15, 6, 2, '#ff2a55');
  px(ctx, x - 9, y - 17, 5, 2, '#fff6b0');
  px(ctx, x + 4, y - 17, 5, 2, '#fff6b0');

  // Twin exhaust tailpipe tips
  px(ctx, x - 6, y + 17, 2, 2, '#9aa2b8');
  px(ctx, x + 4, y + 17, 2, 2, '#9aa2b8');
}

/** Detailed heavy box truck / big rig — unmistakably a TRUCK! */
function drawBoxTruck(ctx: CanvasRenderingContext2D, r: Rival) {
  const x = Math.round(r.x);
  const y = Math.round(r.y);
  const cab = r.flash > 0 ? '#fffaf0' : '#ff7b29';
  const cargo = r.flash > 0 ? '#ffffff' : '#e6e8f0';

  // Heavy cast shadow
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.fillRect(x - 16, y - 23, 35, 50);

  // 6 heavy duty wheels (front steer + twin rear axles)
  px(ctx, x - 17, y + 12, 4, 8, '#0c0b10');
  px(ctx, x + 13, y + 12, 4, 8, '#0c0b10');
  px(ctx, x - 17, y - 16, 4, 8, '#0c0b10');
  px(ctx, x + 13, y - 16, 4, 8, '#0c0b10');
  px(ctx, x - 17, y - 6, 4, 8, '#0c0b10');
  px(ctx, x + 13, y - 6, 4, 8, '#0c0b10');

  // Giant cargo trailer box (top half!)
  px(ctx, x - 14, y - 24, 28, 34, '#14121d');
  px(ctx, x - 13, y - 23, 26, 32, cargo);
  // Roof ribs
  for (let ry = -20; ry <= 4; ry += 6) {
    px(ctx, x - 11, y + ry, 22, 2, '#c5cbd9');
  }
  // Cargo branding stripe
  px(ctx, x - 13, y - 10, 26, 4, '#e04838');
  px(ctx, x - 13, y + 6, 26, 2, '#8b93a8');

  // Front truck cab pointing down toward camera (oncoming!) or forward
  px(ctx, x - 12, y + 10, 24, 14, '#14121d');
  px(ctx, x - 11, y + 11, 22, 12, cab);
  // Wide truck windshield
  px(ctx, x - 9, y + 17, 18, 4, '#1b2c42');
  px(ctx, x - 7, y + 17, 6, 2, '#73c2ff');
  // Amber roof clearance lights
  px(ctx, x - 8, y + 12, 3, 2, '#ffd23f');
  px(ctx, x - 1, y + 12, 3, 2, '#ffd23f');
  px(ctx, x + 6, y + 12, 3, 2, '#ffd23f');
  // Chrome bumper & glowing twin headlights!
  px(ctx, x - 11, y + 22, 22, 2, '#cfd6e6');
  px(ctx, x - 10, y + 22, 4, 2, '#fff9b8');
  px(ctx, x + 6, y + 22, 4, 2, '#fff9b8');
}

/** Nimble rival street motorcycle with leaning rider */
function drawRivalBike(ctx: CanvasRenderingContext2D, r: Rival, elapsed: number) {
  const x = Math.round(r.x);
  const y = Math.round(r.y);
  const body = r.flash > 0 ? '#fffaf0' : '#8c4dff';

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(elapsed * 4 + r.wobble) * 0.08);
  // Tires
  px(ctx, -3, -15, 6, 28, '#0f0e14');
  // Handlebar fairing
  px(ctx, -8, -7, 16, 4, '#cfd6e6');
  px(ctx, -6, -9, 12, 18, '#14121d');
  px(ctx, -5, -8, 10, 16, body);
  // Rider shoulders & glossy helmet
  px(ctx, -7, -2, 14, 7, '#221c33');
  px(ctx, -5, -5, 10, 8, '#14121d');
  px(ctx, -4, -4, 8, 6, '#e6e8f0');
  px(ctx, -3, -2, 6, 2, '#ff2d7a'); // neon visor
  // Taillight
  px(ctx, -3, 11, 6, 2, '#ff2a55');
  ctx.restore();
}

/** Naomi's high-detail crimson-gold superbike with leaning full-body rider & headlight beam! */
function drawPlayerSuperbike(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bankAngle: number,
  elapsed: number,
  turbo: boolean,
  shield: boolean,
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(bankAngle);

  // Soft headlight projection cone ahead
  ctx.fillStyle = turbo ? 'rgba(91, 231, 255, 0.22)' : 'rgba(255, 244, 179, 0.2)';
  ctx.beginPath();
  ctx.moveTo(-4, -14);
  ctx.lineTo(4, -14);
  ctx.lineTo(18, -58);
  ctx.lineTo(-18, -58);
  ctx.closePath();
  ctx.fill();

  // Bike contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-8, -14, 16, 30);

  // Twin nitro exhaust flames
  const flameH = 7 + (Math.floor(elapsed * 28) % 7) + (turbo ? 5 : 0);
  px(ctx, -5, 13, 3, flameH, turbo ? '#5be7ff' : '#ff7b29');
  px(ctx, 2, 13, 3, flameH, turbo ? '#5be7ff' : '#ff7b29');
  px(ctx, -4, 13, 2, Math.max(3, flameH - 3), '#fffaf0');
  px(ctx, 2, 13, 2, Math.max(3, flameH - 3), '#fffaf0');

  // Dual fat racing tires + axles
  px(ctx, -4, -17, 8, 10, '#0f0e14');
  px(ctx, -4, 7, 8, 10, '#0f0e14');
  // Wide handlebars & brake levers
  px(ctx, -10, -8, 20, 3, '#cfd6e6');
  px(ctx, -11, -9, 3, 4, '#222');
  px(ctx, 8, -9, 3, 4, '#222');
  // Fairing chassis
  px(ctx, -7, -12, 14, 24, '#14121d');
  px(ctx, -6, -11, 12, 22, '#e04838');
  px(ctx, -3, -13, 6, 24, '#ffd23f');
  px(ctx, -2, -13, 4, 5, '#fff9c4'); // headlight lens

  // Rider Naomi's legs gripping tank + racing jacket shoulders
  px(ctx, -8, 1, 4, 9, '#2b2438');
  px(ctx, 4, 1, 4, 9, '#2b2438');
  px(ctx, -8, -5, 16, 9, '#1a1423');
  px(ctx, -7, -4, 14, 7, '#c93838');
  px(ctx, -6, -4, 12, 2, '#ff6e5e');

  // Fluttering neon magenta scarf whipping in the wind!
  const w1 = Math.round(Math.sin(elapsed * 22) * 3.5);
  const w2 = Math.round(Math.sin(elapsed * 22 - 1.1) * 5);
  px(ctx, -2 + w1, 2, 4, 9, '#ff477e');
  px(ctx, -2 + w2, 9, 4, 9, '#ffa6c1');

  // Glossy white racing helmet with cyan tinted visor
  px(ctx, -6, -10, 12, 10, '#14121d');
  px(ctx, -5, -9, 10, 8, '#fffaf0');
  px(ctx, -4, -7, 8, 3, '#192a45');
  px(ctx, -3, -7, 3, 1, '#5be7ff');
  px(ctx, -2, -9, 4, 2, '#e04838'); // helmet stripe

  ctx.restore();

  if (shield) {
    ctx.strokeStyle = Math.floor(elapsed * 16) % 2 === 0 ? '#5be7ff' : '#fffaf0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(Math.round(x), Math.round(y), 21, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export const MotoCombatCanvas = forwardRef<MiniGameHandle, MotoCombatCanvasProps>(
  function MotoCombatCanvas({ paused, muted, onWin }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [hud, setHud] = useState({
      kos: 0,
      hp: MOTO_MAX_HP,
      combo: 0,
      lost: false,
      shieldReady: true,
    });

    const pausedRef = useRef(paused);
    const mutedRef = useRef(muted);
    const onWinRef = useRef(onWin);

    useEffect(() => {
      pausedRef.current = paused;
      mutedRef.current = muted;
      onWinRef.current = onWin;
    }, [paused, muted, onWin]);

    const stateRef = useRef({
      lane: 1,
      playerX: LANE_X[1],
      playerY: 158,
      bankAngle: 0,
      hp: MOTO_MAX_HP,
      kos: 0,
      combo: 0,
      scroll: 0,
      spawnTimer: 0.5,
      shieldTimer: 0,
      shieldCooldown: 0,
      turboTimer: 0,
      invulnTimer: 0,
      hitStop: 0,
      shake: 0,
      lost: false,
      won: false,
      shootCd: 0,
      burstBanner: { text: '', timer: 0, color: '#ffd23f' },
      rivals: Array.from({ length: 12 }, (): Rival => ({
        active: false,
        x: 120,
        y: -40,
        vy: 60,
        hp: 2,
        maxHp: 2,
        kind: 'car',
        color: '#2e7bff',
        hiColor: '#85b8ff',
        flash: 0,
        wobble: 0,
      })),
      bolts: Array.from({ length: 18 }, (): Bolt => ({
        active: false,
        x: 0,
        y: 0,
        vy: -245,
      })),
      pickups: Array.from({ length: 6 }, (): Pickup => ({
        active: false,
        x: 0,
        y: 0,
        vy: 64,
        kind: 'heart',
      })),
      particles: Array.from({ length: 72 }, (): Particle => ({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.4,
        size: 3,
        color: '#ffd23f',
      })),
      popups: Array.from({ length: 12 }, (): FloatingPopup => ({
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

    const spawnBurst = (x: number, y: number, color: string, count: number, size = 3) => {
      let n = 0;
      for (const s of stateRef.current.particles) {
        if (!s.active && n < count) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 24 + Math.random() * 92;
          s.active = true;
          s.x = x;
          s.y = y;
          s.vx = Math.cos(ang) * spd;
          s.vy = Math.sin(ang) * spd;
          s.life = 0;
          s.maxLife = 0.22 + Math.random() * 0.3;
          s.size = size;
          s.color = color;
          n++;
        }
      }
    };

    const syncHud = () => {
      const st = stateRef.current;
      setHud({
        kos: st.kos,
        hp: st.hp,
        combo: st.combo,
        lost: st.lost,
        shieldReady: st.shieldCooldown <= 0,
      });
    };

    const resetGame = () => {
      const st = stateRef.current;
      st.lane = 1;
      st.playerX = LANE_X[1];
      st.playerY = 158;
      st.bankAngle = 0;
      st.hp = MOTO_MAX_HP;
      st.kos = 0;
      st.combo = 0;
      st.scroll = 0;
      st.spawnTimer = 0.5;
      st.shieldTimer = 0;
      st.shieldCooldown = 0;
      st.turboTimer = 0;
      st.invulnTimer = 0;
      st.hitStop = 0;
      st.shake = 0;
      st.lost = false;
      st.won = false;
      st.shootCd = 0;
      st.burstBanner.timer = 0;
      st.rivals.forEach((r) => (r.active = false));
      st.bolts.forEach((b) => (b.active = false));
      st.pickups.forEach((p) => (p.active = false));
      st.particles.forEach((s) => (s.active = false));
      st.popups.forEach((p) => (p.active = false));
      syncHud();
    };

    const awardKO = (x: number, y: number, label: string) => {
      const st = stateRef.current;
      st.kos += 1;
      st.combo += 1;
      st.hitStop = 0.04;
      st.shake = 4.2;
      playMotoHit(mutedRef.current, st.combo);
      spawnBurst(x, y, '#ffd23f', 14, 4);
      spawnBurst(x, y, '#ff477e', 12, 3);
      spawnBurst(x, y, '#4a4a5e', 8, 5); // smoke cloud debris
      spawnPopup(st.popups, x, y - 10, st.combo >= 2 ? `${label} x${st.combo}` : label, '#ffd23f');

      if (st.combo === 3) {
        st.burstBanner = { text: 'STREAK x3!', timer: 0.85, color: '#ff477e' };
      }

      if (st.kos % 2 === 0 && st.kos < MOTO_TARGET_KOS) {
        const p = st.pickups.find((it) => !it.active);
        if (p) {
          p.active = true;
          p.x = x;
          p.y = y;
          p.vy = 60;
          p.kind = st.hp < MOTO_MAX_HP ? 'heart' : 'turbo';
        }
      }

      syncHud();
      if (st.kos >= MOTO_TARGET_KOS && !st.won) {
        st.won = true;
        st.burstBanner = { text: 'HIGHWAY QUEEN!', timer: 1.25, color: '#33b86b' };
        playCrowdCheer(mutedRef.current);
        onWinRef.current(st.kos);
      }
    };

    const fireBolt = () => {
      const st = stateRef.current;
      if (pausedRef.current || st.won) return;
      if (st.lost) {
        resetGame();
        return;
      }
      if (st.shootCd > 0) return;
      const twinShot = st.turboTimer > 0;
      const offsets = twinShot ? [-7, 7] : [0];
      for (const ox of offsets) {
        const b = st.bolts.find((item) => !item.active);
        if (!b) break;
        b.active = true;
        b.x = st.playerX + ox;
        b.y = st.playerY - 18;
        b.vy = -245;
      }
      st.shootCd = twinShot ? 0.1 : 0.15;
      playMotoShoot(mutedRef.current);
      spawnBurst(st.playerX, st.playerY - 20, twinShot ? '#5be7ff' : '#fff099', 4, 2);
    };

    const triggerShield = () => {
      const st = stateRef.current;
      if (pausedRef.current || st.lost || st.won || st.shieldCooldown > 0) return;
      st.shieldTimer = 1.3;
      st.shieldCooldown = 2.4;
      playMotoShield(mutedRef.current);
      spawnBurst(st.playerX, st.playerY, '#5be7ff', 14, 3);
      spawnPopup(st.popups, st.playerX, st.playerY - 24, 'SHIELD!', '#5be7ff');
      syncHud();
    };

    useImperativeHandle(ref, () => ({
      pressDirection(dir) {
        const st = stateRef.current;
        if (pausedRef.current || st.lost || st.won) return;
        if (dir === 'left') st.lane = Math.max(0, st.lane - 1);
        else if (dir === 'right') st.lane = Math.min(2, st.lane + 1);
        else if (dir === 'up') st.playerY = Math.max(112, st.playerY - 18);
        else if (dir === 'down') st.playerY = Math.min(174, st.playerY + 18);
      },
      pressA() {
        fireBolt();
      },
      pressB() {
        triggerShield();
      },
      reset() {
        resetGame();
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
      let elapsed = 0;

      const loop = (ts: number) => {
        const dt = Math.min(Math.max((ts - last) / 1000, 0), 0.05);
        last = ts;
        const st = stateRef.current;

        if (!pausedRef.current && !st.lost && !st.won) {
          if (st.hitStop > 0) {
            st.hitStop -= dt;
          } else {
            elapsed += dt;
            const boost = st.turboTimer > 0 ? 1.45 : 1;
            st.scroll = (st.scroll + dt * 155 * boost) % 32;
            st.shootCd = Math.max(0, st.shootCd - dt);
            st.shieldTimer = Math.max(0, st.shieldTimer - dt);
            st.turboTimer = Math.max(0, st.turboTimer - dt);
            st.burstBanner.timer = Math.max(0, st.burstBanner.timer - dt);
            const prevReady = st.shieldCooldown <= 0;
            st.shieldCooldown = Math.max(0, st.shieldCooldown - dt);
            if (!prevReady && st.shieldCooldown <= 0) syncHud();
            st.invulnTimer = Math.max(0, st.invulnTimer - dt);
            st.shake = Math.max(0, st.shake - dt * 16);

            const targetX = LANE_X[st.lane];
            const dx = targetX - st.playerX;
            st.playerX += dx * Math.min(1, dt * 15);
            st.bankAngle = Math.max(-0.28, Math.min(0.28, dx * 0.008));

            // Spawn diverse traffic: sports cars, big box trucks, rival bikes!
            st.spawnTimer -= dt;
            if (st.spawnTimer <= 0) {
              const slot = st.rivals.find((r) => !r.active);
              if (slot) {
                const laneIdx = Math.floor(Math.random() * 3);
                const roll = Math.random();
                const kind: VehicleKind = roll < 0.42 ? 'car' : roll < 0.72 ? 'truck' : 'biker';
                const [c, hi] = CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)];
                slot.active = true;
                slot.kind = kind;
                slot.x = LANE_X[laneIdx];
                slot.y = kind === 'truck' ? -36 : -26;
                slot.maxHp = kind === 'truck' ? 3 : kind === 'car' ? 2 : 1;
                slot.hp = slot.maxHp;
                slot.vy = kind === 'truck' ? 50 : kind === 'car' ? 68 + Math.random() * 14 : 84 + Math.random() * 16;
                slot.color = c;
                slot.hiColor = hi;
                slot.flash = 0;
                slot.wobble = Math.random() * Math.PI * 2;
              }
              st.spawnTimer = Math.max(0.62, 1.12 - st.kos * 0.04);
            }

            // Update bolts
            for (const b of st.bolts) {
              if (!b.active) continue;
              b.y += b.vy * dt;
              if (b.y < -12) {
                b.active = false;
                continue;
              }
              for (const r of st.rivals) {
                if (!r.active) continue;
                const hitW = r.kind === 'truck' ? 20 : r.kind === 'car' ? 17 : 14;
                const hitH = r.kind === 'truck' ? 26 : 20;
                if (Math.abs(b.x - r.x) < hitW && Math.abs(b.y - r.y) < hitH) {
                  b.active = false;
                  r.hp -= 1;
                  r.flash = 0.09;
                  spawnBurst(b.x, b.y, '#ffae38', 6, 2);
                  if (r.hp <= 0) {
                    r.active = false;
                    awardKO(r.x, r.y, r.kind === 'truck' ? 'RIG BOOM!' : r.kind === 'car' ? 'CRASH KO!' : 'WRECK!');
                  }
                  break;
                }
              }
            }

            // Update pickups
            for (const p of st.pickups) {
              if (!p.active) continue;
              p.y += p.vy * dt;
              if (p.y > H + 16) {
                p.active = false;
                continue;
              }
              if (Math.abs(p.x - st.playerX) < 20 && Math.abs(p.y - st.playerY) < 20) {
                p.active = false;
                playCoinPickup(mutedRef.current, st.combo + 2);
                if (p.kind === 'heart') {
                  st.hp = Math.min(MOTO_MAX_HP, st.hp + 1);
                  spawnPopup(st.popups, p.x, p.y - 10, '+1 HP!', '#ff94ac');
                } else {
                  st.turboTimer = 4.5;
                  spawnPopup(st.popups, p.x, p.y - 10, 'TWIN TURBO!', '#5be7ff');
                }
                spawnBurst(p.x, p.y, '#ffd23f', 12, 3);
                syncHud();
              }
            }

            // Update rivals & collisions
            for (const r of st.rivals) {
              if (!r.active) continue;
              r.y += r.vy * dt;
              r.flash = Math.max(0, r.flash - dt);
              if (r.y > H + 38) {
                r.active = false;
                continue;
              }
              const hitW = r.kind === 'truck' ? 20 : 17;
              const hitH = r.kind === 'truck' ? 26 : 20;
              if (Math.abs(r.x - st.playerX) < hitW && Math.abs(r.y - st.playerY) < hitH) {
                if (st.shieldTimer > 0) {
                  r.active = false;
                  awardKO(r.x, r.y, 'RAM KO!');
                } else if (st.invulnTimer <= 0) {
                  r.active = false;
                  st.hp = Math.max(0, st.hp - 1);
                  st.combo = 0;
                  st.invulnTimer = 1.15;
                  st.shake = 5;
                  playMotoHit(mutedRef.current, 1);
                  spawnBurst(st.playerX, st.playerY, '#ff4d6d', 16, 3);
                  spawnPopup(st.popups, st.playerX, st.playerY - 18, 'OUCH!', '#ff4d6d');
                  if (st.hp <= 0) st.lost = true;
                  syncHud();
                }
              }
            }
          }
        }

        // Particles & popups
        for (const s of st.particles) {
          if (!s.active) continue;
          s.life += dt;
          if (s.life >= s.maxLife) {
            s.active = false;
            continue;
          }
          s.x += s.vx * dt;
          s.y += s.vy * dt;
        }
        updatePopups(st.popups, dt);

        // === RENDER HIGHWAY ===
        ctx.save();
        if (st.shake > 0) {
          ctx.translate((Math.random() - 0.5) * st.shake * 2, (Math.random() - 0.5) * st.shake * 2);
        }

        // Lush coastal sunset shoulders
        px(ctx, 0, 0, W, H, '#1b3831');
        px(ctx, 0, 0, 34, H, '#24473c');
        px(ctx, 206, 0, 34, H, '#24473c');
        // Steel highway guardrails
        px(ctx, 32, 0, 3, H, '#b6bfd1');
        px(ctx, 205, 0, 3, H, '#b6bfd1');

        // Textured asphalt lanes
        px(ctx, 35, 0, 170, H, '#2a2d3a');
        px(ctx, 41, 0, 158, H, '#343847');

        // Scrolling curbs, palm trees, bushes & glowing streetlamps
        for (let y = -32; y < H + 32; y += 16) {
          const ry = y + st.scroll;
          const stripe = Math.floor((y + 64) / 16) % 2 === 0;
          px(ctx, 35, ry, 6, 16, stripe ? '#e04838' : '#f4efe4');
          px(ctx, 199, ry, 6, 16, stripe ? '#e04838' : '#f4efe4');
          if (stripe) {
            // Layered palm tree silhouette
            px(ctx, 6, ry + 1, 18, 6, '#38785a');
            px(ctx, 9, ry - 2, 12, 4, '#51a379');
            px(ctx, 13, ry + 6, 4, 8, '#614130');
            px(ctx, 216, ry + 1, 18, 6, '#38785a');
            px(ctx, 219, ry - 2, 12, 4, '#51a379');
            px(ctx, 223, ry + 6, 4, 8, '#614130');
          } else {
            px(ctx, 24, ry + 4, 5, 5, '#ff9500');
            px(ctx, 211, ry + 4, 5, 5, '#5be7ff');
          }
        }

        // Lane dividers
        for (let y = -32; y < H + 32; y += 32) {
          const dy = y + st.scroll;
          px(ctx, 91, dy, 3, 18, st.turboTimer > 0 ? '#5be7ff' : '#ffd23f');
          px(ctx, 146, dy, 3, 18, st.turboTimer > 0 ? '#5be7ff' : '#ffd23f');
        }

        // Speed lines at high combo/turbo
        if (st.turboTimer > 0 || st.combo >= 2) {
          for (let i = 0; i < 4; i++) {
            const lx = 44 + ((i * 53 + Math.floor(elapsed * 20)) % 148);
            const ly = (elapsed * 380 + i * 70) % H;
            px(ctx, lx, ly, 1, 20, 'rgba(255,255,255,0.28)');
          }
        }

        // Pickups
        for (const p of st.pickups) {
          if (!p.active) continue;
          if (p.kind === 'heart') drawPixelHeart(ctx, p.x - 3, p.y - 3);
          else drawPixelStar(ctx, p.x - 3, p.y - 3, '#5be7ff', true);
        }

        // Blaster bolts
        for (const b of st.bolts) {
          if (!b.active) continue;
          px(ctx, b.x - 2, b.y - 7, 4, 14, st.turboTimer > 0 ? '#5be7ff' : '#ff9f1c');
          px(ctx, b.x - 1, b.y - 6, 2, 10, '#fffaf0');
        }

        // Detailed Cars, Big Trucks, and Rival Bikes!
        for (const r of st.rivals) {
          if (!r.active) continue;
          if (r.kind === 'truck') drawBoxTruck(ctx, r);
          else if (r.kind === 'car') drawSportsCar(ctx, r);
          else drawRivalBike(ctx, r, elapsed);
        }

        // Player Superbike
        const blinkOff = st.invulnTimer > 0 && Math.floor(elapsed * 18) % 2 === 0;
        if (!blinkOff) {
          drawPlayerSuperbike(
            ctx,
            st.playerX,
            st.playerY,
            st.bankAngle,
            elapsed,
            st.turboTimer > 0,
            st.shieldTimer > 0,
          );
        }

        // Sparks & smoke debris
        for (const s of st.particles) {
          if (!s.active) continue;
          px(ctx, s.x, s.y, s.size, s.size, s.color);
        }
        drawFloatingPopups(ctx, st.popups);

        if (st.burstBanner.timer > 0) {
          drawComicBurst(ctx, W / 2, 26, st.burstBanner.text, st.burstBanner.color);
        }

        ctx.restore();
        raf = window.requestAnimationFrame(loop);
      };

      raf = window.requestAnimationFrame(loop);
      return () => window.cancelAnimationFrame(raf);
    }, []);

    return (
      <div className="relative w-full h-full flex flex-col bg-[#161820] overflow-hidden">
        <div className="flex items-center justify-between px-3 py-1.5 bg-[#121319] text-[#f8f1e0] border-b border-white/10 shrink-0">
          <div className="flex items-center gap-1.5" aria-label={`HP ${hud.hp} of ${MOTO_MAX_HP}`}>
            {Array.from({ length: MOTO_MAX_HP }).map((_, i) => (
              <span
                key={i}
                className={`block w-3 h-3 rounded-[2px] border border-black ${
                  i < hud.hp ? 'bg-[#e04838]' : 'bg-[#2c2f3b]'
                }`}
              />
            ))}
          </div>
          <span className="font-pixel text-[9px] sm:text-[10px] text-[#ffd23f] tabular-nums">
            KO {hud.kos}/{MOTO_TARGET_KOS}
            {hud.combo >= 2 ? ` · x${hud.combo}` : ''}
          </span>
          <span
            className={`font-silk text-[10px] sm:text-[11px] ${
              hud.shieldReady ? 'text-[#5be7ff]' : 'text-[#6c7385]'
            }`}
          >
            {hud.shieldReady ? 'SHIELD [B]' : 'RECHARGE'}
          </span>
        </div>

        <div className="relative flex-1 min-h-0">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const rx = (e.clientX - rect.left) / rect.width;
              if (rx < 0.34) stateRef.current.lane = 0;
              else if (rx > 0.66) stateRef.current.lane = 2;
              else stateRef.current.lane = 1;
              fireBolt();
            }}
            data-testid="moto-canvas"
            className="pixel-canvas w-full h-full object-cover cursor-crosshair"
            aria-label="Moto Fury highway combat game"
          />

          {hud.lost && (
            <div className="absolute inset-0 bg-black/68 flex items-center justify-center p-4">
              <div className="pixel-box bg-[#f8f1e0] text-[#1e1824] p-4 flex flex-col items-center gap-2.5 text-center max-w-[230px]">
                <span className="font-pixel text-xs text-[#c44141]">BIKE DOWN!</span>
                <p className="font-silk text-xs">You wrecked {hud.kos} vehicles. Try again, Naomi!</p>
                <button
                  type="button"
                  onClick={resetGame}
                  className="pixel-btn-yes bg-[#2b8a55] text-white font-pixel text-[10px] px-4 py-2 cursor-pointer"
                >
                  RETRY [A]
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  },
);
