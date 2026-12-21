/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from 'react';
import { drawCrown, drawLandlordBot, drawSunglasses } from '../game/pixelSprites';
import type { CharacterMood, ScreenMode } from '../game/rentGameRules';

interface PixelSceneCanvasProps {
  mood: CharacterMood;
  screen: ScreenMode;
  noAttempts: number;
  burstKey: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'confetti' | 'coin' | 'heart' | 'poof';
}

const LOGICAL_W = 208;
const LOGICAL_H = 104;
const POOL_SIZE = 72;

const PALETTE = {
  ink: '#1e1824',
  wallTop: '#f0dec4',
  wallMid: '#e6cfa9',
  wallStripe: '#dec398',
  baseboard: '#9b734e',
  baseboardHi: '#b78c62',
  floorA: '#c29263',
  floorB: '#b28255',
  rugOuter: '#9e4740',
  rugInner: '#c86a59',
  rugTrim: '#f2dfb8',
  skyTop: '#2c3556',
  skyMid: '#5f5b82',
  skyWarm: '#d4826a',
  skyGlow: '#f2be7a',
  star: '#fff5d4',
  cloud: '#f6d8bd',
  roof: '#2a2234',
  winFrame: '#5e4332',
  winHighlight: '#7c5b46',
  deskTop: '#8e5d3a',
  deskHi: '#ad764d',
  deskShade: '#5d3b25',
  pot: '#b85c42',
  potHi: '#d47458',
  potShade: '#7f3825',
  leaf: '#3b7e4f',
  leafHi: '#5ea46b',
  leafDroop: '#627d4a',
  skin: '#f6cfa8',
  skinShade: '#dfae86',
  cheek: '#e88b8b',
  hair: '#2b2029',
  hairHi: '#4a3846',
  hoodie: '#386b7d',
  hoodieHi: '#5590a4',
  hoodieShade: '#234754',
  pants: '#3a3446',
  shoe: '#e8dec8',
  tear: '#7ad0f5',
  tearHi: '#d9f6ff',
  gold: '#f7c948',
  goldHi: '#fff099',
  goldShade: '#b87d14',
  heart: '#e34e6f',
  heartHi: '#ff94ac',
  box: '#c89d6c',
  boxShade: '#986e41',
  boxTape: '#f2deb6',
  lamp: '#f9e39d',
  lampShade: '#c95c48',
  white: '#fffaf0',
  green: '#3da868',
  red: '#d64949',
};

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, fill: string, hi: string): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  px(ctx, rx + 1, ry, 2, 1, fill);
  px(ctx, rx + 4, ry, 2, 1, fill);
  px(ctx, rx, ry + 1, 7, 2, fill);
  px(ctx, rx + 1, ry + 3, 5, 1, fill);
  px(ctx, rx + 2, ry + 4, 3, 1, fill);
  px(ctx, rx + 3, ry + 5, 1, 1, fill);
  px(ctx, rx + 1, ry + 1, 1, 1, hi);
}

function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  px(ctx, rx + 1, ry, 3, 5, PALETTE.goldShade);
  px(ctx, rx, ry + 1, 5, 3, PALETTE.goldShade);
  px(ctx, rx + 1, ry + 1, 3, 3, PALETTE.gold);
  px(ctx, rx + 1, ry + 1, 1, 2, PALETTE.goldHi);
}

function drawRoom(
  ctx: CanvasRenderingContext2D,
  t: number,
  mood: CharacterMood,
  noAttempts: number,
  screen: ScreenMode,
): void {
  // Wall background
  px(ctx, 0, 0, LOGICAL_W, 74, PALETTE.wallMid);
  px(ctx, 0, 0, LOGICAL_W, 18, PALETTE.wallTop);

  // Subtle wallpaper stripes
  for (let x = 6; x < LOGICAL_W; x += 14) {
    px(ctx, x, 0, 2, 74, PALETTE.wallStripe);
  }

  // Baseboard
  px(ctx, 0, 69, LOGICAL_W, 2, PALETTE.baseboardHi);
  px(ctx, 0, 71, LOGICAL_W, 5, PALETTE.baseboard);
  px(ctx, 0, 75, LOGICAL_W, 1, PALETTE.ink);

  // Wood floor planks
  px(ctx, 0, 76, LOGICAL_W, 28, PALETTE.floorA);
  for (let y = 80; y < LOGICAL_H; y += 6) {
    px(ctx, 0, y, LOGICAL_W, 1, PALETTE.floorB);
  }
  for (let row = 0; row < 5; row++) {
    const offset = (row % 2) * 18;
    for (let x = offset; x < LOGICAL_W; x += 36) {
      px(ctx, x, 76 + row * 6, 1, 5, PALETTE.floorB);
    }
  }

  // Cozy rug in center
  px(ctx, 48, 82, 112, 17, PALETTE.ink);
  px(ctx, 49, 83, 110, 15, PALETTE.rugOuter);
  px(ctx, 53, 85, 102, 11, PALETTE.rugTrim);
  px(ctx, 55, 86, 98, 9, PALETTE.rugInner);
  // Rug tassels
  for (let ty = 84; ty <= 96; ty += 3) {
    px(ctx, 45, ty, 3, 1, PALETTE.rugTrim);
    px(ctx, 160, ty, 3, 1, PALETTE.rugTrim);
  }

  // Window with dusk sky
  const wx = 122;
  const wy = 12;
  const ww = 66;
  const wh = 40;
  px(ctx, wx - 3, wy - 3, ww + 6, wh + 6, PALETTE.ink);
  px(ctx, wx - 2, wy - 2, ww + 4, wh + 4, PALETTE.winFrame);
  px(ctx, wx - 2, wy - 2, ww + 4, 2, PALETTE.winHighlight);
  // Sky bands
  px(ctx, wx, wy, ww, 10, PALETTE.skyTop);
  px(ctx, wx, wy + 10, ww, 11, PALETTE.skyMid);
  px(ctx, wx, wy + 21, ww, 10, PALETTE.skyWarm);
  px(ctx, wx, wy + 31, ww, 9, PALETTE.skyGlow);

  // Twinkling stars
  const starBlink = Math.floor(t * 2.2) % 2 === 0;
  px(ctx, wx + 8, wy + 4, 1, 1, PALETTE.star);
  px(ctx, wx + 22, wy + 7, 1, 1, starBlink ? PALETTE.star : PALETTE.skyMid);
  px(ctx, wx + 44, wy + 4, 2, 1, starBlink ? PALETTE.skyMid : PALETTE.star);
  px(ctx, wx + 55, wy + 9, 1, 1, PALETTE.star);
  // Little crescent moon
  px(ctx, wx + 13, wy + 6, 4, 5, PALETTE.goldHi);
  px(ctx, wx + 15, wy + 7, 3, 3, PALETTE.skyTop);

  // Drifting pixel cloud
  const cloudX = wx + Math.floor((t * 4) % (ww + 18)) - 14;
  if (cloudX > wx - 12 && cloudX < wx + ww) {
    const cx0 = Math.max(wx, cloudX);
    const cw0 = Math.min(wx + ww, cloudX + 14) - cx0;
    if (cw0 > 0) {
      px(ctx, cx0, wy + 23, cw0, 3, PALETTE.cloud);
    }
    const cx1 = Math.max(wx, cloudX + 3);
    const cw1 = Math.min(wx + ww, cloudX + 11) - cx1;
    if (cw1 > 0) {
      px(ctx, cx1, wy + 21, cw1, 2, PALETTE.cloud);
    }
  }

  // City skyline silhouette
  px(ctx, wx, wy + 34, 14, 6, PALETTE.roof);
  px(ctx, wx + 16, wy + 31, 12, 9, PALETTE.roof);
  px(ctx, wx + 32, wy + 35, 10, 5, PALETTE.roof);
  px(ctx, wx + 46, wy + 30, 20, 10, PALETTE.roof);
  // Lit tiny window dots
  px(ctx, wx + 19, wy + 33, 2, 2, PALETTE.gold);
  px(ctx, wx + 23, wy + 36, 2, 2, PALETTE.gold);
  px(ctx, wx + 51, wy + 33, 2, 2, PALETTE.goldHi);
  px(ctx, wx + 57, wy + 35, 2, 2, PALETTE.gold);

  // Window mullions & sill
  px(ctx, wx + 32, wy, 2, wh, PALETTE.winFrame);
  px(ctx, wx, wy + 20, ww, 2, PALETTE.winFrame);
  px(ctx, wx - 5, wy + wh + 2, ww + 10, 4, PALETTE.winHighlight);
  px(ctx, wx - 5, wy + wh + 6, ww + 10, 1, PALETTE.ink);

  // Wall picture frame on left
  px(ctx, 20, 18, 28, 22, PALETTE.ink);
  px(ctx, 21, 19, 26, 20, PALETTE.winFrame);
  px(ctx, 23, 21, 22, 16, '#f6ebd4');
  // Mini framed home icon
  px(ctx, 29, 29, 10, 6, PALETTE.rugInner);
  px(ctx, 28, 27, 12, 2, PALETTE.baseboard);
  px(ctx, 30, 25, 8, 2, PALETTE.baseboard);
  px(ctx, 33, 31, 2, 4, PALETTE.ink);
  // Calendar hanging next to frame
  px(ctx, 56, 20, 20, 20, PALETTE.ink);
  px(ctx, 57, 21, 18, 18, PALETTE.white);
  px(ctx, 57, 21, 18, 5, mood === 'celebrate' ? PALETTE.green : PALETTE.red);
  px(ctx, 60, 29, 4, 2, PALETTE.ink);
  px(ctx, 66, 29, 4, 2, PALETTE.ink);
  px(ctx, 60, 33, 10, 2, mood === 'celebrate' ? PALETTE.green : PALETTE.red);

  // Potted plant on left (droops if noAttempts >= 3!)
  const plantX = 18;
  const plantY = 66;
  const droop = mood !== 'celebrate' && noAttempts >= 3 ? 3 : 0;
  const leafCol = droop > 0 ? PALETTE.leafDroop : PALETTE.leaf;
  // Leaves
  px(ctx, plantX + 6, plantY - 12 + droop, 3, 14 - droop, leafCol);
  px(ctx, plantX + 1, plantY - 10 + droop, 6, 4, leafCol);
  px(ctx, plantX + 2, plantY - 11 + droop, 3, 2, PALETTE.leafHi);
  px(ctx, plantX + 8, plantY - 13 + droop, 7, 4, leafCol);
  px(ctx, plantX + 9, plantY - 14 + droop, 4, 2, PALETTE.leafHi);
  px(ctx, plantX + 4, plantY - 18 + droop, 6, 5, leafCol);
  px(ctx, plantX + 5, plantY - 18 + droop, 3, 2, PALETTE.leafHi);
  // Pot
  px(ctx, plantX + 1, plantY, 13, 13, PALETTE.ink);
  px(ctx, plantX + 2, plantY + 1, 11, 3, PALETTE.potHi);
  px(ctx, plantX + 3, plantY + 4, 9, 8, PALETTE.pot);
  px(ctx, plantX + 10, plantY + 4, 2, 8, PALETTE.potShade);

  // Side table on right with warm lamp & rent envelope
  const dx = 148;
  const dy = 60;
  px(ctx, dx, dy, 46, 5, PALETTE.ink);
  px(ctx, dx + 1, dy + 1, 44, 2, PALETTE.deskHi);
  px(ctx, dx + 1, dy + 3, 44, 1, PALETTE.deskTop);
  px(ctx, dx + 3, dy + 5, 4, 15, PALETTE.deskShade);
  px(ctx, dx + 39, dy + 5, 4, 15, PALETTE.deskShade);
  // Lamp
  px(ctx, dx + 30, dy - 14, 10, 8, PALETTE.ink);
  px(ctx, dx + 31, dy - 13, 8, 6, PALETTE.lampShade);
  px(ctx, dx + 32, dy - 7, 6, 2, PALETTE.lamp);
  px(ctx, dx + 34, dy - 5, 2, 5, PALETTE.ink);
  // Soft lamp glow halo on wall
  const glowAlpha = 0.14 + Math.sin(t * 2.5) * 0.03;
  ctx.fillStyle = `rgba(255, 232, 150, ${glowAlpha.toFixed(3)})`;
  ctx.fillRect(dx + 25, dy - 16, 20, 18);

  // Rent envelope on desk
  px(ctx, dx + 6, dy - 6, 16, 6, PALETTE.ink);
  px(ctx, dx + 7, dy - 5, 14, 4, PALETTE.white);
  px(ctx, dx + 12, dy - 4, 4, 2, mood === 'celebrate' ? PALETTE.green : PALETTE.red);

  // Cardboard box peeking from right when mood gets dramatic!
  if (
    screen === 'playing' &&
    (mood === 'waterfall' || mood === 'desperate')
  ) {
    const bx = 176;
    const by = 68;
    px(ctx, bx, by, 26, 22, PALETTE.ink);
    px(ctx, bx + 1, by + 1, 24, 20, PALETTE.box);
    px(ctx, bx + 1, by + 16, 24, 5, PALETTE.boxShade);
    px(ctx, bx + 10, by + 1, 6, 8, PALETTE.boxTape);
    px(ctx, bx + 1, by + 6, 24, 1, PALETTE.boxShade);
  }

  // Twinkling fairy light garland across the top wall
  ctx.strokeStyle = '#3b2d47';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.quadraticCurveTo(LOGICAL_W * 0.5, 22, LOGICAL_W, 8);
  ctx.stroke();
  const bulbs = ['#ffd23f', '#ff477e', '#5be7ff', '#33b86b'];
  for (let i = 0; i < 10; i++) {
    const lx = 14 + i * 20;
    const ly = Math.round(8 + Math.sin((lx / LOGICAL_W) * Math.PI) * 7);
    const on = mood === 'celebrate' || (Math.floor(t * 4.5) + i) % 3 !== 0;
    px(ctx, lx - 1, ly, 3, 3, on ? bulbs[i % bulbs.length] : '#4d4158');
  }

  // Animated Landlord Bot standing next to Naomi!
  drawLandlordBot(
    ctx,
    156,
    84,
    t,
    mood === 'celebrate' ? 'cheer' : mood === 'hopeful' ? 'smug' : 'sweat',
  );
}

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  t: number,
  mood: CharacterMood,
  screen: ScreenMode,
): void {
  const cx = 92;
  const isKneeling = mood === 'kneeling' || mood === 'waterfall';
  const isCelebrate = mood === 'celebrate';
  const isHopeful = mood === 'hopeful' || mood === 'triumphant';

  const bounce = isCelebrate
    ? -Math.abs(Math.sin(t * 7.5)) * 11
    : mood === 'waterfall'
      ? Math.sin(t * 16) * 0.7
      : Math.sin(t * 3.1) * 1.4;

  const wobbleX =
    mood === 'waterfall' || mood === 'desperate'
      ? Math.round(Math.sin(t * 22) * 1)
      : mood === 'pleading'
        ? Math.round(Math.sin(t * 4) * 1)
        : 0;

  const baseY = screen === 'title' ? 92 : 84;
  const x = cx + wobbleX;
  const y = Math.round(baseY + bounce + (isKneeling ? 5 : 0));

  // Soft contact shadow on rug
  const shadowW = isCelebrate ? 20 : 28;
  ctx.fillStyle = 'rgba(30, 24, 36, 0.25)';
  ctx.fillRect(Math.round(cx - shadowW / 2 + 12), baseY - 2, shadowW, 4);

  // Legs / shoes
  if (isKneeling) {
    px(ctx, x + 2, y - 8, 20, 6, PALETTE.ink);
    px(ctx, x + 3, y - 7, 18, 4, PALETTE.pants);
  } else {
    // Left leg
    px(ctx, x + 4, y - 10, 7, 10, PALETTE.ink);
    px(ctx, x + 5, y - 9, 5, 6, PALETTE.pants);
    px(ctx, x + 3, y - 3, 7, 3, PALETTE.shoe);
    // Right leg
    px(ctx, x + 13, y - 10, 7, 10, PALETTE.ink);
    px(ctx, x + 14, y - 9, 5, 6, PALETTE.pants);
    px(ctx, x + 14, y - 3, 7, 3, PALETTE.shoe);
  }

  // Torso hoodie
  const ty = y - 24;
  px(ctx, x + 2, ty, 20, 16, PALETTE.ink);
  px(ctx, x + 3, ty + 1, 18, 14, PALETTE.hoodie);
  px(ctx, x + 3, ty + 1, 18, 2, PALETTE.hoodieHi);
  px(ctx, x + 16, ty + 3, 5, 12, PALETTE.hoodieShade);
  // Cream drawstrings
  px(ctx, x + 10, ty + 2, 1, 5, PALETTE.shoe);
  px(ctx, x + 13, ty + 2, 1, 5, PALETTE.shoe);
  // Pocket
  px(ctx, x + 7, ty + 9, 10, 4, PALETTE.hoodieShade);

  // Arms based on mood
  if (isCelebrate) {
    // Both arms straight up!
    px(ctx, x - 3, ty - 9, 6, 14, PALETTE.ink);
    px(ctx, x - 2, ty - 8, 4, 12, PALETTE.hoodie);
    px(ctx, x - 2, ty - 11, 4, 3, PALETTE.skin);

    px(ctx, x + 21, ty - 9, 6, 14, PALETTE.ink);
    px(ctx, x + 22, ty - 8, 4, 12, PALETTE.hoodie);
    px(ctx, x + 22, ty - 11, 4, 3, PALETTE.skin);
  } else if (screen === 'title' || isHopeful) {
    // Friendly wave on right arm
    const wave = Math.round(Math.sin(t * 6) * 2);
    px(ctx, x - 3, ty + 2, 5, 10, PALETTE.ink);
    px(ctx, x - 2, ty + 3, 3, 8, PALETTE.hoodie);
    px(ctx, x - 2, ty + 10, 3, 3, PALETTE.skin);

    px(ctx, x + 22, ty - 4 + wave, 5, 10, PALETTE.ink);
    px(ctx, x + 23, ty - 3 + wave, 3, 8, PALETTE.hoodieHi);
    px(ctx, x + 23, ty - 6 + wave, 3, 3, PALETTE.skin);
  } else if (mood === 'surprised') {
    px(ctx, x - 4, ty - 2, 6, 9, PALETTE.ink);
    px(ctx, x - 3, ty - 1, 4, 7, PALETTE.hoodie);
    px(ctx, x - 3, ty - 4, 4, 3, PALETTE.skin);

    px(ctx, x + 22, ty - 2, 6, 9, PALETTE.ink);
    px(ctx, x + 23, ty - 1, 4, 7, PALETTE.hoodieHi);
    px(ctx, x + 23, ty - 4, 4, 3, PALETTE.skin);
  } else if (mood === 'teary') {
    // Holding up little DUE envelope
    px(ctx, x - 2, ty + 3, 5, 9, PALETTE.ink);
    px(ctx, x - 1, ty + 4, 3, 7, PALETTE.hoodie);
    px(ctx, x + 20, ty + 2, 5, 9, PALETTE.ink);
    px(ctx, x + 21, ty + 3, 3, 7, PALETTE.hoodieHi);
    // White envelope
    px(ctx, x + 21, ty - 6, 13, 9, PALETTE.ink);
    px(ctx, x + 22, ty - 5, 11, 7, PALETTE.white);
    px(ctx, x + 25, ty - 3, 5, 2, PALETTE.red);
  } else if (mood === 'desperate') {
    // Holding PLZ mini sign
    px(ctx, x - 2, ty + 3, 5, 9, PALETTE.ink);
    px(ctx, x - 1, ty + 4, 3, 7, PALETTE.hoodie);
    px(ctx, x + 20, ty + 1, 5, 9, PALETTE.ink);
    px(ctx, x + 21, ty + 2, 3, 7, PALETTE.hoodieHi);
    px(ctx, x + 21, ty - 11, 17, 11, PALETTE.ink);
    px(ctx, x + 22, ty - 10, 15, 9, PALETTE.white);
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(x + 24, ty - 8, 2, 5);
    ctx.fillRect(x + 25, ty - 8, 2, 2);
    ctx.fillRect(x + 28, ty - 8, 1, 5);
    ctx.fillRect(x + 28, ty - 4, 3, 1);
    ctx.fillRect(x + 32, ty - 8, 3, 1);
    ctx.fillRect(x + 33, ty - 6, 1, 2);
    ctx.fillRect(x + 32, ty - 4, 3, 1);
  } else {
    // Pleading clasped hands in front
    px(ctx, x - 1, ty + 2, 5, 9, PALETTE.ink);
    px(ctx, x, ty + 3, 3, 7, PALETTE.hoodie);
    px(ctx, x + 20, ty + 2, 5, 9, PALETTE.ink);
    px(ctx, x + 21, ty + 3, 3, 7, PALETTE.hoodie);
    px(ctx, x + 9, ty + 4, 6, 4, PALETTE.ink);
    px(ctx, x + 10, ty + 5, 4, 2, PALETTE.skin);
  }

  // Head
  const hy = ty - 20;
  px(ctx, x, hy, 24, 20, PALETTE.ink);
  px(ctx, x + 1, hy + 1, 22, 18, PALETTE.skin);
  px(ctx, x + 1, hy + 15, 22, 4, PALETTE.skinShade);

  // Hair cap + bangs
  px(ctx, x - 1, hy - 2, 26, 8, PALETTE.ink);
  px(ctx, x, hy - 1, 24, 6, PALETTE.hair);
  px(ctx, x + 3, hy, 6, 2, PALETTE.hairHi);
  px(ctx, x + 14, hy, 5, 2, PALETTE.hairHi);
  px(ctx, x, hy + 5, 5, 3, PALETTE.hair);
  px(ctx, x + 19, hy + 5, 5, 3, PALETTE.hair);
  px(ctx, x + 8, hy + 5, 4, 2, PALETTE.hair);
  // Little hair tuft
  px(ctx, x + 10, hy - 5, 4, 3, PALETTE.ink);
  px(ctx, x + 11, hy - 4, 2, 2, PALETTE.hair);

  // Rosy cheeks
  px(ctx, x + 3, hy + 12, 3, 2, PALETTE.cheek);
  px(ctx, x + 18, hy + 12, 3, 2, PALETTE.cheek);

  // Eyes & Mouth by mood
  const blinking = Math.floor(t * 0.7) % 5 === 0 && (t % 0.7) < 0.14;

  if (isCelebrate) {
    // Happy ^ ^ eyes
    px(ctx, x + 5, hy + 9, 4, 1, PALETTE.ink);
    px(ctx, x + 6, hy + 8, 2, 1, PALETTE.ink);
    px(ctx, x + 15, hy + 9, 4, 1, PALETTE.ink);
    px(ctx, x + 16, hy + 8, 2, 1, PALETTE.ink);
    // Big grinning mouth
    px(ctx, x + 9, hy + 13, 6, 4, PALETTE.ink);
    px(ctx, x + 10, hy + 14, 4, 2, PALETTE.heart);
  } else if (mood === 'waterfall') {
    // Dramatic crying > < eyes + streaming tears
    px(ctx, x + 5, hy + 9, 4, 2, PALETTE.ink);
    px(ctx, x + 15, hy + 9, 4, 2, PALETTE.ink);
    const tearPhase = Math.floor(t * 10) % 2;
    px(ctx, x + 5, hy + 11, 3, 28, PALETTE.tear);
    px(ctx, x + 6, hy + 11 + tearPhase, 1, 27, PALETTE.tearHi);
    px(ctx, x + 16, hy + 11, 3, 28, PALETTE.tear);
    px(ctx, x + 17, hy + 11 + tearPhase, 1, 27, PALETTE.tearHi);
    // Tear puddles on rug
    px(ctx, x + 1, baseY - 2, 10, 3, PALETTE.tear);
    px(ctx, x + 13, baseY - 2, 10, 3, PALETTE.tear);
    // Wailing mouth
    px(ctx, x + 9, hy + 13, 6, 4, PALETTE.ink);
    px(ctx, x + 10, hy + 14, 4, 2, PALETTE.cheek);
  } else if (blinking) {
    px(ctx, x + 5, hy + 10, 4, 1, PALETTE.ink);
    px(ctx, x + 15, hy + 10, 4, 1, PALETTE.ink);
    px(ctx, x + 10, hy + 14, 4, 1, PALETTE.ink);
  } else if (mood === 'pleading' || mood === 'desperate' || mood === 'teary') {
    // Big sparkly puppy eyes
    px(ctx, x + 5, hy + 8, 4, 4, PALETTE.ink);
    px(ctx, x + 6, hy + 8, 2, 2, PALETTE.white);
    px(ctx, x + 15, hy + 8, 4, 4, PALETTE.ink);
    px(ctx, x + 16, hy + 8, 2, 2, PALETTE.white);
    if (mood === 'teary') {
      const td = Math.floor(t * 7) % 5;
      px(ctx, x + 5, hy + 12 + td, 2, 2, PALETTE.tear);
      px(ctx, x + 17, hy + 12, 2, 2, PALETTE.tear);
    }
    // Tiny worried mouth
    px(ctx, x + 10, hy + 15, 4, 1, PALETTE.ink);
    px(ctx, x + 11, hy + 14, 2, 1, PALETTE.ink);
  } else if (mood === 'surprised') {
    px(ctx, x + 6, hy + 8, 2, 3, PALETTE.ink);
    px(ctx, x + 16, hy + 8, 2, 3, PALETTE.ink);
    px(ctx, x + 11, hy + 14, 2, 3, PALETTE.ink);
    // Sweat drop
    px(ctx, x + 23, hy + 2 + (Math.floor(t * 5) % 2), 2, 4, PALETTE.tear);
    px(ctx, x + 23, hy + 2, 1, 2, PALETTE.tearHi);
  } else if (mood === 'kneeling') {
    px(ctx, x + 5, hy + 9, 4, 2, PALETTE.ink);
    px(ctx, x + 15, hy + 9, 4, 2, PALETTE.ink);
    px(ctx, x + 9, hy + 15, 6, 1, PALETTE.ink);
    px(ctx, x + 23, hy + 1, 2, 4, PALETTE.tear);
    px(ctx, x - 3, hy + 3, 2, 4, PALETTE.tear);
  } else {
    // Hopeful / triumphant smile
    px(ctx, x + 6, hy + 9, 2, 3, PALETTE.ink);
    px(ctx, x + 16, hy + 9, 2, 3, PALETTE.ink);
    px(ctx, x + 6, hy + 9, 1, 1, PALETTE.white);
    px(ctx, x + 16, hy + 9, 1, 1, PALETTE.white);
    px(ctx, x + 9, hy + 14, 6, 1, PALETTE.ink);
    px(ctx, x + 10, hy + 15, 4, 1, PALETTE.ink);
  }

  // Floating mood props above character
  if (isCelebrate) {
    drawSunglasses(ctx, x, hy);
    drawCrown(ctx, x + 6, hy - 10 + Math.round(Math.sin(t * 7) * 1.5));
  } else if (mood === 'triumphant' || mood === 'desperate') {
    drawHeart(ctx, x + 9, hy - 14 + Math.round(Math.sin(t * 4) * 2), PALETTE.heart, PALETTE.heartHi);
  } else if (screen === 'title' || mood === 'hopeful') {
    const coinY = hy - 12 + Math.round(Math.sin(t * 3.5) * 2);
    drawCoin(ctx, x + 26, coinY);
  }
}

export function PixelSceneCanvas({
  mood,
  screen,
  noAttempts,
  burstKey,
}: PixelSceneCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ mood, screen, noAttempts });
  const particlesRef = useRef<Particle[]>(
    Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      color: PALETTE.gold,
      kind: 'confetti',
    })),
  );
  const lastBurstRef = useRef(0);

  useEffect(() => {
    propsRef.current = { mood, screen, noAttempts };
  }, [mood, screen, noAttempts]);

  const spawnBurst = (kind: 'celebrate' | 'poof') => {
    const pool = particlesRef.current;
    const colors = [PALETTE.gold, PALETTE.heart, PALETTE.green, PALETTE.white, PALETTE.tear];
    let spawned = 0;
    const targetCount = kind === 'celebrate' ? 32 : 16;

    for (let i = 0; i < pool.length && spawned < targetCount; i++) {
      const p = pool[i];
      if (!p.active) {
        p.active = true;
        p.x = kind === 'celebrate' ? 98 + (Math.random() - 0.5) * 44 : 138 + (Math.random() - 0.5) * 16;
        p.y = kind === 'celebrate' ? 34 + Math.random() * 14 : 64 + Math.random() * 10;
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
        const speed = kind === 'celebrate' ? 32 + Math.random() * 58 : 18 + Math.random() * 28;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed - (kind === 'celebrate' ? 18 : 8);
        p.life = 0;
        p.maxLife = kind === 'celebrate' ? 1.1 + Math.random() * 0.9 : 0.45 + Math.random() * 0.35;
        p.color = kind === 'poof' ? PALETTE.white : colors[Math.floor(Math.random() * colors.length)];
        p.kind =
          kind === 'poof'
            ? 'poof'
            : spawned % 5 === 0
              ? 'coin'
              : spawned % 6 === 0
                ? 'heart'
                : 'confetti';
        spawned++;
      }
    }
  };

  useEffect(() => {
    if (burstKey === 0 || burstKey === lastBurstRef.current) return;
    lastBurstRef.current = burstKey;
    spawnBurst(mood === 'celebrate' ? 'celebrate' : 'poof');
  }, [burstKey, mood]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let celebrateTimer = 0;

    const renderFrame = (ts: number) => {
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      if (!prefersReduced) {
        elapsed += dt;
      }

      const { mood: curMood, screen: curScreen, noAttempts: curNo } = propsRef.current;

      if (curMood === 'celebrate' && !prefersReduced) {
        celebrateTimer += dt;
        if (celebrateTimer > 1.3) {
          celebrateTimer = 0;
          spawnBurst('celebrate');
        }
      } else {
        celebrateTimer = 0;
      }

      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
      drawRoom(ctx, elapsed, curMood, curNo, curScreen);
      drawCharacter(ctx, elapsed, curMood, curScreen);

      // Update & draw pooled particles
      const pool = particlesRef.current;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.vy += (p.kind === 'poof' ? -10 : 75) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.kind === 'coin') {
          drawCoin(ctx, p.x, p.y);
        } else if (p.kind === 'heart') {
          drawHeart(ctx, p.x, p.y, PALETTE.heart, PALETTE.heartHi);
        } else if (p.kind === 'poof') {
          const s = p.life < p.maxLife * 0.5 ? 4 : 2;
          px(ctx, p.x, p.y, s, s, PALETTE.white);
        } else {
          px(ctx, p.x, p.y, 3, 2, p.color);
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={LOGICAL_W}
      height={LOGICAL_H}
      data-testid="pixel-scene-canvas"
      className="pixel-canvas block w-full h-full object-cover"
      aria-label={`Animated pixel apartment showing character feeling ${mood}`}
    />
  );
}
