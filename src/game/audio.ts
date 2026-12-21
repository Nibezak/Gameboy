/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const sampleRate = ctx.sampleRate;
  const len = Math.floor(sampleRate * 0.45);
  const buffer = ctx.createBuffer(1, len, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  delaySec = 0,
): void {
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + durationSec);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.025);
}

function playNoiseBurst(
  ctx: AudioContext,
  durationSec: number,
  filterFreq: number,
  filterType: BiquadFilterType,
  gainPeak: number,
  delaySec = 0,
): void {
  const now = ctx.currentTime + delaySec;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFreq, now);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + durationSec + 0.03);
}

export function playBlip(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 580, 720, 0.048, 'square', 0.05);
}

export function playPowerOff(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 640, 68, 0.25, 'triangle', 0.085);
  playNoiseBurst(ctx, 0.14, 900, 'lowpass', 0.035, 0.04);
}

export function playPowerOn(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 329.63, 329.63, 0.06, 'square', 0.055, 0);
  playTone(ctx, 659.25, 987.77, 0.15, 'square', 0.065, 0.065);
  playTone(ctx, 1318.5, 1318.5, 0.12, 'triangle', 0.045, 0.16);
}

export function playStart(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 523.25, 0.06, 'square', 0.06, 0);
  playTone(ctx, 659.25, 659.25, 0.06, 'square', 0.06, 0.065);
  playTone(ctx, 783.99, 1046.5, 0.16, 'square', 0.07, 0.13);
  playTone(ctx, 261.63, 523.25, 0.2, 'triangle', 0.04, 0.13);
}

/** Ascending sparkle chime that climbs in pitch with combo streak! */
export function playCoinPickup(muted: boolean, combo = 1): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const semitoneBoost = Math.min(combo - 1, 10);
  const mult = Math.pow(2, semitoneBoost / 12);
  playTone(ctx, 880 * mult, 987 * mult, 0.055, 'square', 0.055, 0);
  playTone(ctx, 1318.5 * mult, 1567.98 * mult, 0.11, 'square', 0.05, 0.045);
  playTone(ctx, 1760 * mult, 1760 * mult, 0.09, 'triangle', 0.035, 0.08);
}

/** Dash / magnet pulse sound in Rent Quest */
export function playDashPulse(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 280, 740, 0.11, 'triangle', 0.07, 0);
  playNoiseBurst(ctx, 0.11, 2200, 'bandpass', 0.04, 0);
}

/** Combo reward hack fanfare on x3 / x5 / Fever */
export function playFeverStart(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((n, i) => {
    playTone(ctx, n, n * 1.03, 0.12, 'square', 0.055, i * 0.05);
    playTone(ctx, n / 2, n / 2, 0.14, 'triangle', 0.04, i * 0.05);
  });
}

/** Springy playful boing when NO shrinks or dodges */
export function playShrinkNo(muted: boolean, attemptIndex: number): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const basePitch = 360 + Math.min(attemptIndex, 6) * 52;
  playTone(ctx, basePitch, basePitch * 0.54, 0.13, 'square', 0.068, 0);
  playTone(ctx, basePitch * 0.48, basePitch * 0.85, 0.09, 'triangle', 0.055, 0.08);
  playNoiseBurst(ctx, 0.07, 1400, 'highpass', 0.03, 0);
}

export function playVanishNo(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  [987.77, 830.61, 698.46, 554.37, 440, 329.63].forEach((n, idx) => {
    playTone(ctx, n, n * 0.85, 0.058, 'square', 0.055, idx * 0.036);
  });
  playNoiseBurst(ctx, 0.18, 2800, 'bandpass', 0.055, 0.16);
  playTone(ctx, 1046.5, 1567.98, 0.22, 'triangle', 0.06, 0.2);
}

export function playBlockedB(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 210, 170, 0.075, 'square', 0.05, 0);
}

export function playPause(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 440, 440, 0.055, 'square', 0.048, 0);
  playTone(ctx, 330, 330, 0.085, 'square', 0.048, 0.065);
}

export function playMotoShoot(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 980, 340, 0.07, 'square', 0.045);
  playNoiseBurst(ctx, 0.035, 3200, 'highpass', 0.025, 0);
}

export function playMotoHit(muted: boolean, combo = 1): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 180 + combo * 16, 62, 0.15, 'sawtooth', 0.08);
  playNoiseBurst(ctx, 0.13, 950, 'bandpass', 0.07, 0);
  if (combo >= 2) {
    playTone(ctx, 523.25 * (1 + combo * 0.08), 783.99 * (1 + combo * 0.08), 0.1, 'triangle', 0.045, 0.05);
  }
}

export function playMotoShield(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 380, 960, 0.14, 'triangle', 0.07);
  playTone(ctx, 760, 1140, 0.1, 'sine', 0.04, 0.05);
}

export function playClueFound(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 587.33, 587.33, 0.07, 'triangle', 0.085, 0);
  playTone(ctx, 880, 880, 0.085, 'triangle', 0.085, 0.07);
  playTone(ctx, 1174.66, 1567.98, 0.2, 'square', 0.06, 0.14);
}

export function playClueMiss(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 230, 175, 0.085, 'square', 0.038);
}

export function playSonarPing(muted: boolean, closeness01: number): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const freq = 520 + closeness01 * 640;
  playTone(ctx, freq, freq * 1.04, 0.06, 'sine', 0.03 + closeness01 * 0.025);
}

export function playGymRep(muted: boolean, combo = 0): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const pitch = 390 + Math.min(combo, 10) * 34;
  playTone(ctx, pitch, pitch * 1.28, 0.085, 'square', 0.062);
  playTone(ctx, pitch * 1.5, pitch * 2, 0.08, 'triangle', 0.038, 0.04);
}

export function playFootstep(muted: boolean, side: 'L' | 'R'): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playNoiseBurst(ctx, 0.045, side === 'L' ? 420 : 540, 'lowpass', 0.045);
  playTone(ctx, side === 'L' ? 140 : 165, 70, 0.05, 'triangle', 0.04);
}

export function playGymPunch(muted: boolean, combo = 1): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 165, 58, 0.1, 'sawtooth', 0.09);
  playNoiseBurst(ctx, 0.09, 1300, 'bandpass', 0.08);
  if (combo >= 3) {
    playTone(ctx, 520 + combo * 28, 840 + combo * 28, 0.08, 'square', 0.045, 0.04);
  }
}

export function playLevelUp(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const notes = [440, 554.37, 659.25, 880, 1108.73];
  notes.forEach((n, i) => {
    playTone(ctx, n, n, 0.075, 'square', 0.06, i * 0.06);
  });
}

export function playCrowdCheer(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playNoiseBurst(ctx, 0.36, 1500, 'bandpass', 0.05, 0);
  playNoiseBurst(ctx, 0.38, 2200, 'bandpass', 0.04, 0.08);
  playTone(ctx, 523.25, 1046.5, 0.25, 'triangle', 0.06, 0.04);
}

export function playVictoryFanfare(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const seq: Array<[number, number, number]> = [
    [523.25, 0.0, 0.09],
    [659.25, 0.09, 0.09],
    [783.99, 0.18, 0.09],
    [1046.5, 0.27, 0.17],
    [783.99, 0.45, 0.08],
    [1046.5, 0.54, 0.36],
  ];
  for (const [freq, delay, dur] of seq) {
    playTone(ctx, freq, freq, dur, 'square', 0.068, delay);
    playTone(ctx, freq / 2, freq / 2, dur, 'triangle', 0.045, delay);
  }
  playNoiseBurst(ctx, 0.35, 1900, 'bandpass', 0.032, 0.28);
}

export function playCoinBurst(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 987.77, 987.77, 0.06, 'square', 0.06, 0);
  playTone(ctx, 1318.51, 1318.51, 0.16, 'square', 0.06, 0.06);
}

export function playWaka(muted: boolean, alt = false): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (alt) playTone(ctx, 340, 210, 0.055, 'triangle', 0.045);
  else playTone(ctx, 210, 390, 0.055, 'triangle', 0.045);
}

export function playGhostChomp(muted: boolean, streak = 1): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const base = 360 + Math.min(streak, 4) * 110;
  playTone(ctx, base, base * 1.9, 0.12, 'square', 0.075, 0);
  playTone(ctx, base * 1.5, base * 2.4, 0.1, 'triangle', 0.05, 0.06);
}

export function playBrickBounce(muted: boolean, pitchBoost = 0): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 320 + pitchBoost * 24, 240, 0.045, 'triangle', 0.055);
}

export function playBrickBreak(muted: boolean, combo = 1): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
  const f = scale[Math.min(Math.max(0, combo - 1), scale.length - 1)];
  playTone(ctx, f, f * 1.18, 0.07, 'square', 0.055, 0);
  playNoiseBurst(ctx, 0.055, 2100, 'highpass', 0.032, 0);
}

export function playPowerUpPerk(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((n, i) => {
    playTone(ctx, n, n * 1.05, 0.08, 'square', 0.055, i * 0.045);
  });
}

export function playLaserShot(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 1180, 420, 0.075, 'sawtooth', 0.042);
}
