/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ReactNode } from 'react';
import { Power } from 'lucide-react';

export type PressedControl =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'a'
  | 'b'
  | 'start'
  | 'select'
  | 'power'
  | null;

interface HandheldConsoleProps {
  children: ReactNode;
  poweredOn: boolean;
  crtAnim: 'none' | 'off' | 'on';
  pressedControl: PressedControl;
  shaking: boolean;
  onDirection: (dir: 'up' | 'down' | 'left' | 'right') => void;
  onPressA: () => void;
  onPressB: () => void;
  onPressStart: () => void;
  onPressSelect: () => void;
  onTogglePower: () => void;
}

export function HandheldConsole({
  children,
  poweredOn,
  crtAnim,
  pressedControl,
  shaking,
  onDirection,
  onPressA,
  onPressB,
  onPressStart,
  onPressSelect,
  onTogglePower,
}: HandheldConsoleProps) {
  return (
    <div className="relative flex flex-col items-center justify-center w-full h-full md:w-auto md:h-auto">
      {/* Real machined top-edge POWER switch sitting on the rim of the chassis (faithful to Chromatic hardware!) */}
      <div className="hidden md:flex items-center justify-between w-[356px] lg:w-[392px] px-5 -mb-[2px] z-20">
        <button
          type="button"
          data-testid="power-button"
          onClick={onTogglePower}
          aria-label={poweredOn ? 'Power button: turn console off' : 'Power button: turn console on'}
          aria-pressed={poweredOn}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-t-[6px] border-t border-x cursor-pointer transition-colors ${
            poweredOn
              ? 'bg-[#2a2b30] border-white/25 text-white hover:bg-[#383a42]'
              : 'bg-[#17181c] border-white/10 text-[#888b96] hover:bg-[#24262b]'
          } ${pressedControl === 'power' ? 'translate-y-[1px]' : ''}`}
        >
          <span
            aria-hidden="true"
            className={`block w-2 h-2 rounded-full ${
              poweredOn
                ? 'bg-[#ff4b3e] shadow-[0_0_8px_rgba(255,75,62,0.95)]'
                : 'bg-[#423232]'
            }`}
          />
          <Power className="w-3 h-3" />
          <span className="font-pixel text-[6px] tracking-widest">
            {poweredOn ? 'PWR ON' : 'PWR OFF'}
          </span>
        </button>

        {/* Subtle top IR / volume wheel contour */}
        <span
          aria-hidden="true"
          className="block w-10 h-1.5 rounded-t-[4px] bg-[#2a2b30] border-t border-x border-white/15"
        />
      </div>

      {/* Machined Anodized Matte-Black CHROMATIC Shell */}
      <main
        className={`relative w-full h-full md:h-auto md:w-[386px] lg:w-[412px] rounded-none md:rounded-[26px] flex flex-col justify-between px-3.5 pt-2.5 pb-4 md:px-[14px] md:pt-[14px] md:pb-[18px] select-none ${
          shaking ? 'animate-screen-shake' : ''
        }`}
        style={{
          background:
            'linear-gradient(158deg, #27282d 0%, #1d1e22 44%, #151619 100%)',
          boxShadow:
            '0 34px 70px -16px rgba(0,0,0,0.95), 0 0 0 1px rgba(255,255,255,0.16), inset 0 1.5px 0 rgba(255,255,255,0.22), inset 0 -3px 6px rgba(0,0,0,0.85)',
        }}
        aria-label="Naomi Pocket Chromatic handheld console"
      >
        {/* Subtle right-side scroll wheel nub like Reference Image 2 */}
        <div
          aria-hidden="true"
          className="hidden md:block absolute -right-[5px] top-[110px] w-[5px] h-14 rounded-r-[3px] bg-gradient-to-b from-[#3d3f47] via-[#1c1d21] to-[#111216] border-r border-white/15"
        />

        {/* Compact mobile-only power strip (top edge inside shell for iPhone 18 fullscreen!) */}
        <div className="flex md:hidden items-center justify-between px-1 pb-2 shrink-0">
          <button
            type="button"
            onClick={onTogglePower}
            aria-label={poweredOn ? 'Power button: turn console off' : 'Power button: turn console on'}
            aria-pressed={poweredOn}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2b2d34] border border-white/15 text-white cursor-pointer"
          >
            <span
              aria-hidden="true"
              className={`block w-2 h-2 rounded-full ${
                poweredOn
                  ? 'bg-[#ff4b3e] shadow-[0_0_8px_rgba(255,75,62,0.95)]'
                  : 'bg-[#423232]'
              }`}
            />
            <Power className="w-3 h-3" />
            <span className="font-pixel text-[6px]">{poweredOn ? 'ON' : 'OFF'}</span>
          </button>
          <span className="font-silk text-[10px] tracking-[0.2em] text-[#9ea3b0]">
            NAOMI POCKET
          </span>
        </div>

        {/* Edge-to-Edge Flat Black Glass Screen Bezel (Reference Image 2!) */}
        <div
          className="relative flex-1 min-h-[300px] md:flex-none md:aspect-[1/0.95] rounded-[12px] md:rounded-t-[16px] md:rounded-b-[26px] md:rounded-br-[42px] bg-[#08080b] p-2.5 sm:p-3 flex flex-col border border-white/10"
          style={{
            boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.95), 0 1px 0 rgba(255,255,255,0.08)',
          }}
        >
          {/* Tiny clean brand text centered on top glass */}
          <div className="text-center pb-1.5 shrink-0">
            <span className="font-pixel text-[7px] sm:text-[8px] tracking-[0.24em] text-[#d8dbe2]/85">
              MODRETRO
            </span>
          </div>

          {/* LCD Pixel Display */}
          <div className="relative flex-1 min-h-0 rounded-[5px] overflow-hidden bg-[#040406]">
            {poweredOn ? (
              <div
                className={`w-full h-full ${
                  crtAnim === 'on' ? 'animate-crt-on' : crtAnim === 'off' ? 'animate-crt-off' : ''
                }`}
              >
                {children}
              </div>
            ) : (
              <div
                data-testid="screen-off"
                className="w-full h-full flex flex-col items-center justify-center bg-[#090b09] gap-3 text-center px-4"
              >
                <span className="font-pixel text-[9px] tracking-[0.25em] text-[#4c594c]">
                  POWER OFF
                </span>
                <button
                  type="button"
                  onClick={onTogglePower}
                  className="font-silk text-xs text-[#8ea18e] hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  Tap PWR to boot
                </button>
              </div>
            )}
            <div aria-hidden="true" className="lcd-scanlines absolute inset-0" />
          </div>
        </div>

        {/* Iconic CHROMATIC Wordmark + 10-Bar Escalating Vent Grill (EXACT match to Reference Image 2!) */}
        <div className="flex items-center justify-between gap-3 px-2 py-2.5 shrink-0">
          <span className="font-display text-[13px] sm:text-[15px] font-extrabold tracking-[0.06em] text-[#e4e6eb] leading-none shrink-0">
            CHROMATIC<sup className="text-[7px] ml-0.5 font-normal">®</sup>
          </span>
          <div aria-hidden="true" className="flex items-center gap-[5px] sm:gap-[6px] flex-1 justify-end h-5">
            {[5, 5, 5, 5, 5, 5, 6, 8, 12, 17].map((h, i) => (
              <span
                key={i}
                className="block w-[10px] sm:w-[12px] rounded-[1px] bg-[#0a0b0d]"
                style={{
                  height: `${h}px`,
                  boxShadow: 'inset 0 1px 1px rgba(0,0,0,0.9), 0 1px 0 rgba(255,255,255,0.06)',
                }}
              />
            ))}
          </div>
        </div>

        {/* Lower Tactile Matte-Black Controls Deck */}
        <div className="relative pt-2 sm:pt-3 pb-5 sm:pb-6 px-4 sm:px-5 flex flex-col gap-5 shrink-0">
          <div className="flex items-center justify-between gap-4">
            {/* Molded Matte-Black D-Pad inside subtle recessed cavity */}
            <div
              className="relative w-[112px] h-[112px] sm:w-[118px] sm:h-[118px] shrink-0"
              role="group"
              aria-label="Directional pad"
            >
              {/* Recessed cross cavity */}
              <div
                aria-hidden="true"
                className="absolute top-1/2 left-0 -translate-y-1/2 w-full h-[39px] rounded-[7px] bg-[#090a0c]"
              />
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-0 -translate-x-1/2 h-full w-[39px] rounded-[7px] bg-[#090a0c]"
              />
              {/* Matte sculpted cross arms */}
              <div
                aria-hidden="true"
                className="absolute top-1/2 left-[3px] -translate-y-1/2 w-[calc(100%-6px)] h-[33px] rounded-[5px]"
                style={{
                  background: 'linear-gradient(180deg, #2d2e34 0%, #17181c 100%)',
                  boxShadow: '0 2px 3px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.16)',
                }}
              />
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-[3px] -translate-x-1/2 h-[calc(100%-6px)] w-[33px] rounded-[5px]"
                style={{
                  background: 'linear-gradient(90deg, #2c2d33 0%, #1b1c20 55%, #141518 100%)',
                  boxShadow: '0 2px 3px rgba(0,0,0,0.85), inset 1px 0 0 rgba(255,255,255,0.12)',
                }}
              />
              {/* Center bridge + thumb dimple */}
              <div
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[31px] h-[31px] bg-[#1e1f24]"
              />
              <div
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[21px] h-[21px] rounded-full bg-[#131417] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)] pointer-events-none"
              />

              <button
                type="button"
                onClick={() => onDirection('up')}
                aria-label="D-Pad Up"
                className={`absolute top-0 left-1/2 -translate-x-1/2 w-[40px] h-[40px] cursor-pointer rounded-t-[6px] ${
                  pressedControl === 'up' ? 'bg-white/12' : ''
                }`}
              />
              <button
                type="button"
                onClick={() => onDirection('down')}
                aria-label="D-Pad Down"
                className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-[40px] h-[40px] cursor-pointer rounded-b-[6px] ${
                  pressedControl === 'down' ? 'bg-white/12' : ''
                }`}
              />
              <button
                type="button"
                onClick={() => onDirection('left')}
                aria-label="D-Pad Left"
                className={`absolute left-0 top-1/2 -translate-y-1/2 w-[40px] h-[40px] cursor-pointer rounded-l-[6px] ${
                  pressedControl === 'left' ? 'bg-white/12' : ''
                }`}
              />
              <button
                type="button"
                onClick={() => onDirection('right')}
                aria-label="D-Pad Right"
                className={`absolute right-0 top-1/2 -translate-y-1/2 w-[40px] h-[40px] cursor-pointer rounded-r-[6px] ${
                  pressedControl === 'right' ? 'bg-white/12' : ''
                }`}
              />
            </div>

            {/* Pure Glossy Obsidian B & A Buttons (EXACT match to Reference Image 2!) */}
            <div className="flex items-end gap-4 shrink-0" role="group" aria-label="Action buttons">
              <div className="flex flex-col items-center gap-2 translate-y-3">
                <button
                  type="button"
                  onClick={onPressB}
                  aria-label="B button"
                  className={`chromatic-btn-gloss w-[52px] h-[52px] sm:w-[54px] sm:h-[54px] rounded-full cursor-pointer border border-black ${
                    pressedControl === 'b' ? 'is-pressed' : ''
                  }`}
                />
                <span className="font-silk text-[11px] font-bold text-[#e2e4ea] -rotate-24">
                  B
                </span>
              </div>

              <div className="flex flex-col items-center gap-2 -translate-y-2.5">
                <button
                  type="button"
                  onClick={onPressA}
                  aria-label="A button"
                  className={`chromatic-btn-gloss w-[52px] h-[52px] sm:w-[54px] sm:h-[54px] rounded-full cursor-pointer border border-black ${
                    pressedControl === 'a' ? 'is-pressed' : ''
                  }`}
                />
                <span className="font-silk text-[11px] font-bold text-[#e2e4ea] -rotate-24">
                  A
                </span>
              </div>
            </div>
          </div>

          {/* Slanted Matte SELECT / START Buttons centered below */}
          <div className="flex items-center justify-center gap-5 pt-2">
            <div className="flex flex-col items-center gap-1.5 -rotate-24">
              <button
                type="button"
                onClick={onPressSelect}
                aria-label="Select button: switch cartridge"
                className={`chromatic-pill w-[52px] h-[14px] rounded-full cursor-pointer border border-black/80 ${
                  pressedControl === 'select' ? 'is-pressed' : ''
                }`}
              />
              <span className="font-pixel text-[6px] tracking-[0.2em] text-[#e0e2e8]">
                SELECT
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5 -rotate-24">
              <button
                type="button"
                onClick={onPressStart}
                aria-label="Start button: start or pause game"
                className={`chromatic-pill w-[52px] h-[14px] rounded-full cursor-pointer border border-black/80 ${
                  pressedControl === 'start' ? 'is-pressed' : ''
                }`}
              />
              <span className="font-pixel text-[6px] tracking-[0.2em] text-[#e0e2e8]">
                START
              </span>
            </div>
          </div>

          {/* Signature Bottom-Left Diagonal Stripes + White Corner Wedge (EXACT match to Reference Image 2!) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 bottom-0 w-24 h-20 overflow-hidden rounded-bl-[24px]"
          >
            {/* Outer thick diagonal dark slash */}
            <div className="absolute -left-5 bottom-3 w-28 h-[11px] bg-[#0a0b0d] rotate-[40deg]" />
            {/* Bottom-left crisp cream-white corner triangle */}
            <div
              className="absolute left-3 bottom-2 w-8 h-8 bg-[#f1eee4]"
              style={{ clipPath: 'polygon(0 0, 0 100%, 100% 100%)' }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
