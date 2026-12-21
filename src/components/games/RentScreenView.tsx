/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { playFeverStart, playShrinkNo } from '../../game/audio';
import {
  LETS_GO_QUOTE,
  MAX_NO_ATTEMPTS,
  TARGET_NAME,
  getPleaStage,
  type ArcadeState,
} from '../../game/rentGameRules';
import { PixelSceneCanvas } from '../PixelSceneCanvas';
import type { MiniGameHandle } from './MotoCombatCanvas';
import { RentHustleCanvas, type RentHustleHandle } from './RentHustleCanvas';

interface RentScreenViewProps {
  game: ArcadeState;
  burstKey: number;
  bBlockedFlash: boolean;
  onStart: () => void;
  onYes: () => void;
  onNo: () => void;
  onGoGaming: () => void;
  onOpenShelf: () => void;
}

function PixelShootingStar() {
  return (
    <svg
      viewBox="0 0 120 84"
      className="w-[150px] sm:w-[172px] h-auto"
      role="img"
      aria-label="Rainbow shooting star"
    >
      <polygon points="10,64 62,36 66,42 14,70" fill="#ff3b30" />
      <polygon points="16,69 66,42 70,47 20,74" fill="#ff9500" />
      <polygon points="22,74 70,47 74,52 26,79" fill="#ffd60a" />
      <polygon points="30,78 74,52 78,56 34,82" fill="#30d158" />
      <polygon points="38,80 78,56 81,60 42,84" fill="#00c7be" />
      <polygon points="46,82 81,60 84,63 50,84" fill="#8e44ff" />

      <polygon
        points="74,8 84,26 105,28 89,42 94,63 74,52 54,63 59,42 43,28 64,26"
        fill="#ffd60a"
        stroke="#fff3b0"
        strokeWidth="2.5"
        strokeLinejoin="miter"
      />
      <polygon points="74,16 80,29 94,31 83,40 86,52 74,45" fill="#fff7cc" opacity="0.65" />

      <g fill="#a3a8b5">
        <rect x="28" y="20" width="4" height="12" />
        <rect x="24" y="24" width="12" height="4" />
      </g>
      <g fill="#ffffff">
        <rect x="92" y="64" width="3" height="11" />
        <rect x="88" y="68" width="11" height="3" />
      </g>
      <rect x="44" y="14" width="3" height="3" fill="#ffe066" />
      <rect x="104" y="16" width="3" height="3" fill="#ffffff" />
    </svg>
  );
}

export const RentScreenView = forwardRef<MiniGameHandle, RentScreenViewProps>(
  function RentScreenView(
    { game, burstKey, bBlockedFlash, onStart, onYes, onNo, onGoGaming, onOpenShelf },
    ref,
  ) {
    // Phase 1 = interactive coin hustle minigame; Phase 2 = iconic shrinking NO showdown!
    const [phase, setPhase] = useState<'hustle' | 'showdown'>('hustle');
    const [earnedScore, setEarnedScore] = useState(0);
    const hustleRef = useRef<RentHustleHandle | null>(null);
    const [localBurst, setLocalBurst] = useState(0);

    // Reset back to hustle whenever Rent Quest resets to 0 attempts
    useEffect(() => {
      if (game.screen === 'title') {
        setPhase('hustle');
        setEarnedScore(0);
      }
    }, [game.screen]);

    useImperativeHandle(ref, () => ({
      pressDirection(dir) {
        if (phase === 'hustle' && game.screen === 'playing') {
          hustleRef.current?.moveDir(dir);
        }
      },
      pressA() {
        if (phase === 'hustle' && game.screen === 'playing') {
          hustleRef.current?.dashMagnet();
        }
      },
      pressB() {
        if (phase === 'hustle' && game.screen === 'playing') {
          hustleRef.current?.shrinkPulse();
        } else if (phase === 'showdown' && game.screen === 'playing') {
          playShrinkNo(game.progress.muted, game.noAttempts);
          onNo();
        }
      },
      reset() {
        setPhase('hustle');
        setEarnedScore(0);
        hustleRef.current?.reset();
      },
    }));

    const stage = getPleaStage(game.noAttempts);
    const sceneMood =
      game.screen === 'lets_go' || game.screen === 'gameover'
        ? 'celebrate'
        : game.screen === 'title'
          ? 'hopeful'
          : stage.mood;
    const remainingRefusals = Math.max(0, MAX_NO_ATTEMPTS - game.noAttempts);

    // ICONIC PURE-BLACK SHOOTING STAR TITLE SCREEN (Exact match to Reference Image 2!)
    if (game.screen === 'title') {
      return (
        <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#060609] text-white gap-7 p-6">
          <PixelShootingStar />
          <button
            type="button"
            data-start="true"
            onClick={() => {
              setPhase('hustle');
              onStart();
            }}
            className="font-pixel text-xs sm:text-[13px] tracking-[0.16em] text-white hover:text-[#ffd60a] cursor-pointer px-4 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-[#ffd60a]"
          >
            PRESS START
          </button>
        </div>
      );
    }

    // PHASE 1: Can't-Lose Playable Coin Hustle Arcade Game!
    if (game.screen === 'playing' && phase === 'hustle') {
      return (
        <RentHustleCanvas
          ref={hustleRef}
          paused={false}
          muted={game.progress.muted}
          onComplete={(score) => {
            setEarnedScore(score);
            playFeverStart(game.progress.muted);
            setLocalBurst((b) => b + 1);
            setPhase('showdown');
          }}
        />
      );
    }

    // PHASE 2 (SHOWDOWN) & LET'S GO CELEBRATION
    return (
      <div className="relative w-full h-full flex flex-col bg-[#f0dec4] text-[#1e1824] overflow-hidden">
        {/* Compact top bar inside screen */}
        <div className="flex items-center justify-between px-2.5 py-1.5 bg-[#1b1622] text-[#f8f1e0] border-b-2 border-[#100c14] shrink-0">
          <span className="font-pixel text-[8px] text-[#f7c948]">
            {game.screen === 'lets_go' ? 'RENT PAID!' : 'FINAL DEAL!'}
          </span>

          {game.screen === 'playing' && (
            <div className="flex items-center gap-2">
              {earnedScore > 0 && (
                <span className="font-silk text-[9px] text-[#7cf2a6] tabular-nums">
                  {earnedScore}PT
                </span>
              )}
              <div
                className="flex items-center gap-0.5"
                aria-label={`${remainingRefusals} tries before NO vanishes`}
              >
                {Array.from({ length: MAX_NO_ATTEMPTS }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`block w-2 h-2 border border-black ${
                      idx < game.noAttempts ? 'bg-[#3e344b]' : 'bg-[#e06161]'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {game.screen === 'lets_go' && (
            <span className="font-silk text-[10px] text-[#6be09a]">#{game.receiptNumber}</span>
          )}
        </div>

        {/* Live pixel apartment canvas */}
        <div className="relative flex-1 min-h-0">
          <PixelSceneCanvas
            mood={sceneMood}
            screen={game.screen === 'lets_go' ? 'gameover' : 'playing'}
            noAttempts={game.noAttempts}
            burstKey={burstKey + localBurst}
          />

          {game.screen === 'playing' && game.justVanishedNo && (
            <div
              aria-hidden="true"
              className="animate-poof-ring pointer-events-none absolute right-[18%] bottom-[16%] w-16 h-16 rounded-full border-4 border-[#fffaf0]"
            />
          )}
        </div>

        {/* PLAYING dialogue & shrinking NO button */}
        {game.screen === 'playing' && (
          <div className="bg-[#1b1622] p-2 shrink-0 border-t-2 border-[#0d0a10]">
            <div className="pixel-box bg-[#f8f1e0] px-3 py-2 flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2 min-h-[30px]">
                <p className="font-silk text-[11px] sm:text-xs leading-snug text-[#1e1824]">
                  {bBlockedFlash
                    ? `Nice try ${TARGET_NAME}! Even B knows YES unlocks the games!`
                    : game.noAttempts === 0 && earnedScore > 0
                      ? `Gotcha! ${earnedScore} dodge pts! Sign the deal, Naomi Kazi!`
                      : stage.dialogue}
                </p>
                <span aria-hidden="true" className="animate-blink-cursor text-[#9c2c4d] font-pixel text-[10px] shrink-0">
                  ▼
                </span>
              </div>

              <div className="flex items-center justify-center gap-4 min-h-[44px]">
                <div className="flex items-center gap-1.5">
                  {game.selectedChoice === 'yes' && (
                    <span aria-hidden="true" className="font-pixel text-[10px] text-[#195634]">
                      ►
                    </span>
                  )}
                  <button
                    type="button"
                    data-choice="yes"
                    onClick={onYes}
                    style={{ transform: `scale(${Math.min(stage.yesScale, 1.18)})` }}
                    className="pixel-btn-yes bg-[#2b8a55] hover:bg-[#35a164] text-white font-pixel text-[9px] sm:text-[10px] px-4 py-2 cursor-pointer whitespace-nowrap transition-transform duration-150"
                  >
                    {stage.yesLabel}
                  </button>
                </div>

                {stage.noVisible && (
                  <div
                    className="flex items-center gap-1 transition-transform duration-150 origin-center"
                    style={{
                      transform: `translate(${game.noAttempts % 2 === 0 ? stage.noJitterPx : -stage.noJitterPx}px, 0) scale(${stage.noScale})`,
                    }}
                  >
                    {game.selectedChoice === 'no' && (
                      <span aria-hidden="true" className="font-pixel text-[10px] text-[#7c2020]">
                        ►
                      </span>
                    )}
                    <button
                      type="button"
                      data-choice="no"
                      onClick={onNo}
                      aria-label="No, decline paying rent (shrinks every time)"
                      className="pixel-btn-no bg-[#c44141] hover:bg-[#d64e4e] text-white font-pixel text-[9px] sm:text-[10px] px-4 py-2 cursor-pointer whitespace-nowrap"
                    >
                      {stage.noLabel}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* LET'S GO GAMINGGG!! Unlocked arcade transition panel */}
        {game.screen === 'lets_go' && (
          <div className="bg-[#1b1622] p-2 shrink-0 border-t-2 border-[#0d0a10]">
            <div className="pixel-box bg-[#f8f1e0] px-3 py-2 flex flex-col items-center gap-1.5 text-center">
              <span className="font-pixel text-[10px] sm:text-[11px] text-[#9c2c4d]">
                {LETS_GO_QUOTE}
              </span>
              <p className="font-silk text-[11px] text-[#2a2234]">
                All 3 arcade cartridges unlocked, {TARGET_NAME}!
              </p>
              <div className="flex items-center gap-2 w-full">
                <button
                  type="button"
                  data-start="true"
                  onClick={onGoGaming}
                  className="flex-1 pixel-btn-yes bg-[#2b8a55] hover:bg-[#35a164] text-white font-pixel text-[9px] py-2 px-2 cursor-pointer whitespace-nowrap"
                >
                  PLAY MOTO FURY
                </button>
                <button
                  type="button"
                  onClick={onOpenShelf}
                  className="bg-[#f7c948] hover:bg-[#fad666] text-[#1e1824] font-pixel text-[9px] py-2 px-2.5 border-2 border-[#1e1824] cursor-pointer whitespace-nowrap"
                >
                  EDITIONS
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  },
);
