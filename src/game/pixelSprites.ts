/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const PIXEL_PAL = {
  ink: '#1a1423',
  skin: '#f6cfa8',
  skinShade: '#dfae86',
  skinHi: '#ffe5c8',
  cheek: '#f08694',
  hair: '#2a1d2b',
  hairHi: '#5a3f5c',
  hairShine: '#88668a',
  hoodie: '#32788a',
  hoodieHi: '#53a5b8',
  hoodieShade: '#1d4c59',
  jacket: '#c93838',
  jacketHi: '#f06356',
  pants: '#302b3d',
  shoe: '#f7f1e3',
  gold: '#ffd23f',
  goldHi: '#fff6b0',
  goldShade: '#b87d14',
  tear: '#7ad0f5',
  tearHi: '#e2f9ff',
  heart: '#ff477e',
  heartHi: '#ffa6c1',
  green: '#33b86b',
  greenHi: '#7cf2a6',
  red: '#e04838',
  blue: '#3b82f6',
  cyan: '#5be7ff',
  white: '#fffaf0',
  orange: '#ff7b29',
  violet: '#9c52ff',
} as const;

export interface FloatingPopup {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawPixelHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  fill: string = PIXEL_PAL.heart,
  hi: string = PIXEL_PAL.heartHi,
): void {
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

export function drawPixelCoin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  spinPhase = 0,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const narrow = Math.abs(Math.cos(spinPhase)) < 0.35;
  if (narrow) {
    px(ctx, rx + 2, ry, 3, 7, PIXEL_PAL.goldShade);
    px(ctx, rx + 3, ry + 1, 1, 5, PIXEL_PAL.goldHi);
    return;
  }
  px(ctx, rx + 1, ry, 5, 7, PIXEL_PAL.ink);
  px(ctx, rx, ry + 1, 7, 5, PIXEL_PAL.ink);
  px(ctx, rx + 1, ry + 1, 5, 5, PIXEL_PAL.gold);
  px(ctx, rx + 2, ry + 1, 2, 4, PIXEL_PAL.goldHi);
  px(ctx, rx + 4, ry + 3, 1, 2, PIXEL_PAL.goldShade);
}

export function drawPixelStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string = PIXEL_PAL.goldHi,
  big = false,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (big) {
    px(ctx, rx + 2, ry, 2, 6, color);
    px(ctx, rx, ry + 2, 6, 2, color);
    px(ctx, rx + 2, ry + 2, 2, 2, PIXEL_PAL.white);
  } else {
    px(ctx, rx + 1, ry, 1, 3, color);
    px(ctx, rx, ry + 1, 3, 1, color);
  }
}

export function drawCrown(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  px(ctx, rx, ry + 2, 12, 4, PIXEL_PAL.ink);
  px(ctx, rx + 1, ry + 3, 10, 2, PIXEL_PAL.gold);
  px(ctx, rx + 1, ry, 2, 3, PIXEL_PAL.gold);
  px(ctx, rx + 5, ry - 1, 2, 4, PIXEL_PAL.goldHi);
  px(ctx, rx + 9, ry, 2, 3, PIXEL_PAL.gold);
  px(ctx, rx + 5, ry + 3, 2, 1, PIXEL_PAL.heart);
}

export function drawSunglasses(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  px(ctx, x + 3, y + 8, 18, 2, PIXEL_PAL.ink);
  px(ctx, x + 4, y + 9, 6, 4, '#0c0e14');
  px(ctx, x + 14, y + 9, 6, 4, '#0c0e14');
  px(ctx, x + 5, y + 9, 2, 2, '#5be7ff');
  px(ctx, x + 15, y + 9, 2, 2, '#5be7ff');
}

export function drawComicBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  fill = '#ffd23f',
  textColor = '#1a1423',
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const w = Math.max(26, text.length * 6 + 10);
  px(ctx, rx - w / 2 - 2, ry - 8, w + 4, 15, '#1a1423');
  px(ctx, rx - w / 2, ry - 6, w, 11, fill);
  px(ctx, rx - w / 2, ry - 6, w, 2, '#fffaf0');
  ctx.fillStyle = textColor;
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(text, rx, ry + 2);
}

export function drawFloatingPopups(ctx: CanvasRenderingContext2D, popups: FloatingPopup[]): void {
  ctx.save();
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  for (let i = 0; i < popups.length; i++) {
    const p = popups[i];
    if (!p.active) continue;
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.globalAlpha = Math.min(1, alpha * 1.4);
    ctx.fillStyle = '#14101a';
    ctx.fillText(p.text, Math.round(p.x) + 1, Math.round(p.y) + 1);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
  }
  ctx.restore();
}

export function spawnPopup(
  pool: FloatingPopup[],
  x: number,
  y: number,
  text: string,
  color: string,
  maxLife = 0.78,
): void {
  const slot = pool.find((p) => !p.active);
  if (!slot) return;
  slot.active = true;
  slot.x = x;
  slot.y = y;
  slot.vy = -28;
  slot.text = text;
  slot.color = color;
  slot.life = 0;
  slot.maxLife = maxLife;
}

export function updatePopups(pool: FloatingPopup[], dt: number): void {
  for (let i = 0; i < pool.length; i++) {
    const p = pool[i];
    if (!p.active) continue;
    p.life += dt;
    if (p.life >= p.maxLife) {
      p.active = false;
      continue;
    }
    p.y += p.vy * dt;
    p.vy *= Math.pow(0.25, dt);
  }
}

export interface HeroSpriteOpts {
  x: number;
  y: number;
  t: number;
  facing?: 1 | -1;
  squashX?: number;
  squashY?: number;
  walkPhase?: number;
  expression?: 'happy' | 'hype' | 'focus' | 'surprised' | 'plead' | 'cool' | 'cry';
  armsUp?: boolean;
  holdingJar?: boolean;
  headband?: boolean;
  jacketColor?: string;
  jacketHi?: string;
  scarfColor?: string;
}

/** Expressive articulated Naomi-Arcade pixel protagonist used across games */
export function drawHeroCharacter(ctx: CanvasRenderingContext2D, opts: HeroSpriteOpts): void {
  const {
    x,
    y,
    t,
    facing = 1,
    squashX = 1,
    squashY = 1,
    walkPhase = 0,
    expression = 'happy',
    armsUp = false,
    headband = false,
    jacketColor = PIXEL_PAL.hoodie,
    jacketHi = PIXEL_PAL.hoodieHi,
    scarfColor,
  } = opts;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing * squashX, squashY);

  const legSwing = Math.round(Math.sin(walkPhase) * 3.5);
  const armSwing = Math.round(Math.sin(walkPhase + Math.PI) * 3);

  // Flowing scarf behind if equipped
  if (scarfColor) {
    const wave = Math.round(Math.sin(t * 10) * 2);
    px(ctx, -16, -24 + wave, 10, 4, PIXEL_PAL.ink);
    px(ctx, -15, -23 + wave, 8, 2, scarfColor);
    px(ctx, -21, -22 + wave * 1.5, 6, 3, scarfColor);
  }

  // Legs & chunky sneakers
  px(ctx, -7 + legSwing, -9, 6, 9, PIXEL_PAL.ink);
  px(ctx, -6 + legSwing, -8, 4, 5, PIXEL_PAL.pants);
  px(ctx, -7 + legSwing, -3, 7, 3, PIXEL_PAL.shoe);

  px(ctx, 1 - legSwing, -9, 6, 9, PIXEL_PAL.ink);
  px(ctx, 2 - legSwing, -8, 4, 5, PIXEL_PAL.pants);
  px(ctx, 1 - legSwing, -3, 7, 3, PIXEL_PAL.shoe);

  // Torso jacket / hoodie
  px(ctx, -10, -24, 20, 16, PIXEL_PAL.ink);
  px(ctx, -9, -23, 18, 14, jacketColor);
  px(ctx, -9, -23, 18, 2, jacketHi);
  px(ctx, 4, -21, 5, 12, 'rgba(0,0,0,0.2)');
  // Cream drawstrings / zipper highlight
  px(ctx, -2, -22, 1, 6, PIXEL_PAL.shoe);
  px(ctx, 2, -22, 1, 6, PIXEL_PAL.shoe);
  px(ctx, -5, -14, 10, 4, 'rgba(0,0,0,0.2)');

  // Arms
  if (armsUp) {
    px(ctx, -15, -34, 6, 14, PIXEL_PAL.ink);
    px(ctx, -14, -33, 4, 12, jacketColor);
    px(ctx, -14, -36, 4, 3, PIXEL_PAL.skin);

    px(ctx, 9, -34, 6, 14, PIXEL_PAL.ink);
    px(ctx, 10, -33, 4, 12, jacketColor);
    px(ctx, 10, -36, 4, 3, PIXEL_PAL.skin);
  } else {
    px(ctx, -14, -21 - armSwing, 5, 11, PIXEL_PAL.ink);
    px(ctx, -13, -20 - armSwing, 3, 9, jacketColor);
    px(ctx, -13, -12 - armSwing, 3, 3, PIXEL_PAL.skin);

    px(ctx, 9, -21 + armSwing, 5, 11, PIXEL_PAL.ink);
    px(ctx, 10, -20 + armSwing, 3, 9, jacketHi);
    px(ctx, 10, -12 + armSwing, 3, 3, PIXEL_PAL.skin);
  }

  // Head
  const hy = -44;
  px(ctx, -12, hy, 24, 21, PIXEL_PAL.ink);
  px(ctx, -11, hy + 1, 22, 19, PIXEL_PAL.skin);
  px(ctx, -11, hy + 16, 22, 4, PIXEL_PAL.skinShade);

  // Expressive spiky bob hair with subtle sway highlight
  const sway = Math.round(Math.sin(t * 5) * 1);
  px(ctx, -13, hy - 3, 26, 9, PIXEL_PAL.ink);
  px(ctx, -12, hy - 2, 24, 7, PIXEL_PAL.hair);
  px(ctx, -9, hy - 1, 6, 2, PIXEL_PAL.hairHi);
  px(ctx, 3, hy - 1, 6, 2, PIXEL_PAL.hairShine);
  px(ctx, -12, hy + 5, 4, 4, PIXEL_PAL.hair);
  px(ctx, 8, hy + 5, 4, 4, PIXEL_PAL.hair);
  px(ctx, -4, hy + 5, 4, 2, PIXEL_PAL.hair);
  // Bouncy ahoge tuft
  px(ctx, -2 + sway, hy - 6, 4, 3, PIXEL_PAL.ink);
  px(ctx, -1 + sway, hy - 5, 2, 2, PIXEL_PAL.hair);

  // Optional sporty headband
  if (headband) {
    px(ctx, -12, hy + 3, 24, 3, '#e04838');
    px(ctx, -12, hy + 4, 24, 1, '#ffd23f');
    px(ctx, -16, hy + 3, 4, 2, '#e04838');
    px(ctx, -18, hy + 5, 3, 2, '#ffd23f');
  }

  // Blush cheeks
  px(ctx, -9, hy + 13, 3, 2, PIXEL_PAL.cheek);
  px(ctx, 6, hy + 13, 3, 2, PIXEL_PAL.cheek);

  // Eyes & mouth
  const blink = Math.floor(t * 0.65) % 5 === 0 && (t % 0.65) < 0.12;
  if (expression === 'cool') {
    drawSunglasses(ctx, -12, hy);
    px(ctx, -2, hy + 15, 6, 2, PIXEL_PAL.ink);
  } else if (expression === 'hype') {
    px(ctx, -7, hy + 9, 4, 1, PIXEL_PAL.ink);
    px(ctx, -6, hy + 8, 2, 1, PIXEL_PAL.ink);
    px(ctx, 3, hy + 9, 4, 1, PIXEL_PAL.ink);
    px(ctx, 4, hy + 8, 2, 1, PIXEL_PAL.ink);
    px(ctx, -4, hy + 14, 8, 4, PIXEL_PAL.ink);
    px(ctx, -3, hy + 15, 6, 2, PIXEL_PAL.heart);
  } else if (expression === 'cry') {
    px(ctx, -7, hy + 9, 4, 2, PIXEL_PAL.ink);
    px(ctx, 3, hy + 9, 4, 2, PIXEL_PAL.ink);
    px(ctx, -6, hy + 11, 2, 14, PIXEL_PAL.tear);
    px(ctx, 4, hy + 11, 2, 14, PIXEL_PAL.tear);
    px(ctx, -3, hy + 14, 6, 3, PIXEL_PAL.ink);
    px(ctx, -2, hy + 15, 4, 1, PIXEL_PAL.cheek);
  } else if (expression === 'surprised') {
    px(ctx, -6, hy + 8, 3, 4, PIXEL_PAL.ink);
    px(ctx, -5, hy + 8, 1, 2, PIXEL_PAL.white);
    px(ctx, 3, hy + 8, 3, 4, PIXEL_PAL.ink);
    px(ctx, 4, hy + 8, 1, 2, PIXEL_PAL.white);
    px(ctx, -1, hy + 14, 3, 3, PIXEL_PAL.ink);
    px(ctx, 11, hy + 3, 2, 4, PIXEL_PAL.tear);
  } else if (blink) {
    px(ctx, -7, hy + 11, 4, 1, PIXEL_PAL.ink);
    px(ctx, 3, hy + 11, 4, 1, PIXEL_PAL.ink);
    px(ctx, -2, hy + 15, 5, 1, PIXEL_PAL.ink);
  } else if (expression === 'focus') {
    px(ctx, -7, hy + 9, 4, 3, PIXEL_PAL.ink);
    px(ctx, -5, hy + 9, 1, 1, PIXEL_PAL.white);
    px(ctx, 3, hy + 9, 4, 3, PIXEL_PAL.ink);
    px(ctx, 5, hy + 9, 1, 1, PIXEL_PAL.white);
    px(ctx, -8, hy + 7, 5, 1, PIXEL_PAL.ink);
    px(ctx, 3, hy + 7, 5, 1, PIXEL_PAL.ink);
    px(ctx, -3, hy + 15, 6, 1, PIXEL_PAL.ink);
  } else if (expression === 'plead') {
    px(ctx, -7, hy + 8, 4, 4, PIXEL_PAL.ink);
    px(ctx, -6, hy + 8, 2, 2, PIXEL_PAL.white);
    px(ctx, 3, hy + 8, 4, 4, PIXEL_PAL.ink);
    px(ctx, 4, hy + 8, 2, 2, PIXEL_PAL.white);
    px(ctx, -2, hy + 15, 4, 1, PIXEL_PAL.ink);
    px(ctx, -1, hy + 14, 2, 1, PIXEL_PAL.ink);
  } else {
    px(ctx, -6, hy + 9, 3, 4, PIXEL_PAL.ink);
    px(ctx, -6, hy + 9, 1, 1, PIXEL_PAL.white);
    px(ctx, 3, hy + 9, 3, 4, PIXEL_PAL.ink);
    px(ctx, 3, hy + 9, 1, 1, PIXEL_PAL.white);
    px(ctx, -3, hy + 14, 6, 2, PIXEL_PAL.ink);
    px(ctx, -2, hy + 14, 4, 1, PIXEL_PAL.heartHi);
  }

  ctx.restore();
}

/** Mischievous hopping Top-Hat Landlord Bot for Rent Quest! */
export function drawLandlordBot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  mood: 'smug' | 'sweat' | 'cheer',
): void {
  const bob = mood === 'cheer' ? -Math.abs(Math.sin(t * 10)) * 7 : Math.sin(t * 4) * 2;
  const rx = Math.round(x);
  const ry = Math.round(y + bob);

  // Little shadow
  ctx.fillStyle = 'rgba(26,20,35,0.22)';
  ctx.fillRect(rx - 9, y - 2, 18, 4);

  // Feet
  px(ctx, rx - 7, ry - 4, 5, 4, PIXEL_PAL.ink);
  px(ctx, rx + 2, ry - 4, 5, 4, PIXEL_PAL.ink);

  // Suit coat body
  px(ctx, rx - 9, ry - 18, 18, 15, PIXEL_PAL.ink);
  px(ctx, rx - 8, ry - 17, 16, 13, '#4c3566');
  px(ctx, rx - 2, ry - 17, 4, 11, PIXEL_PAL.white);
  px(ctx, rx - 1, ry - 16, 2, 7, PIXEL_PAL.red); // tie

  // Round green coin head
  px(ctx, rx - 8, ry - 30, 16, 13, PIXEL_PAL.ink);
  px(ctx, rx - 7, ry - 29, 14, 11, mood === 'cheer' ? PIXEL_PAL.gold : '#f2dfc0');

  // Monocle + mustache
  px(ctx, rx + 1, ry - 26, 4, 4, PIXEL_PAL.goldShade);
  px(ctx, rx + 2, ry - 25, 2, 2, PIXEL_PAL.cyan);
  px(ctx, rx - 5, ry - 25, 2, 2, PIXEL_PAL.ink);
  px(ctx, rx - 5, ry - 21, 10, 2, '#5a3f5c');

  // Tall velvet top hat
  px(ctx, rx - 10, ry - 32, 20, 3, PIXEL_PAL.ink);
  px(ctx, rx - 6, ry - 41, 12, 10, PIXEL_PAL.ink);
  px(ctx, rx - 5, ry - 40, 10, 8, '#2b2438');
  px(ctx, rx - 5, ry - 34, 10, 2, PIXEL_PAL.gold);

  if (mood === 'sweat') {
    const sy = Math.floor(t * 6) % 4;
    px(ctx, rx + 9, ry - 30 + sy, 2, 4, PIXEL_PAL.cyan);
  } else if (mood === 'cheer') {
    drawPixelStar(ctx, rx - 13, ry - 38, PIXEL_PAL.goldHi);
    drawPixelStar(ctx, rx + 11, ry - 34, PIXEL_PAL.heartHi);
  }
}
