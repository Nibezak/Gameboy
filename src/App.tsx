/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Layers,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EditionsGallery } from './components/EditionsGallery';
import { HandheldConsole, type PressedControl } from './components/HandheldConsole';
import { GymGauntletCanvas } from './components/games/GymGauntletCanvas';
import { MotoCombatCanvas, type MiniGameHandle } from './components/games/MotoCombatCanvas';
import { MovieCluesCanvas } from './components/games/MovieCluesCanvas';
import { RentScreenView } from './components/games/RentScreenView';
import {
  playBlip,
  playBlockedB,
  playPause,
  playPowerOff,
  playPowerOn,
  playShrinkNo,
  playStart,
  playVanishNo,
  playVictoryFanfare,
} from './game/audio';
import {
  CARTRIDGES,
  MOVIE_CLUES,
  STORAGE_KEY,
  TARGET_NAME,
  countCompletedCartridges,
  createInitialArcadeState,
  cycleCartridge,
  getBodyDatasetState,
  getCartridgeMeta,
  getNextCartridge,
  markLevelCleared,
  moveRentSelection,
  pressRentNo,
  pressRentYes,
  selectCartridge,
  toggleMute,
  togglePower,
  type ArcadeState,
  type CartridgeId,
  type GameProgress,
} from './game/rentGameRules';

function loadProgress(): Partial<GameProgress> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<GameProgress>;
  } catch {
    return {};
  }
}

function saveProgress(progress: GameProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

/** Dramatic 10-band sweeping liquid rainbow ribbon matching Reference Image 2 */
function SpectrumWaveBackdrop() {
  const bands = [
    '#ff6a00',
    '#ff3d2e',
    '#ff176b',
    '#e024c3',
    '#8c33ff',
    '#2962ff',
    '#00a6ff',
    '#00d4aa',
    '#4ce04b',
    '#d9f200',
  ];

  const bandThickness = 22;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 760"
      preserveAspectRatio="none"
      className="pointer-events-none hidden md:block absolute inset-0 w-full h-full"
    >
      {bands.map((color, idx) => {
        const yOff = idx * bandThickness;
        const leftY = 340 + yOff;
        const midDrop = 455 + yOff;
        const crestY = 175 + yOff * 1.15;
        const dipY = 580 + yOff * 0.95;
        const dTop = `M 0,${leftY} C 260,${leftY} 430,${midDrop} 720,${midDrop} C 990,${midDrop} 1070,${crestY} 1235,${crestY} C 1345,${crestY} 1390,${dipY * 0.72} 1440,${crestY + 95}`;
        return (
          <g key={color}>
            <path d={dTop} fill="none" stroke="#000000" strokeWidth={bandThickness + 3} strokeLinecap="butt" />
            <path d={dTop} fill="none" stroke={color} strokeWidth={bandThickness - 0.5} strokeLinecap="butt" />
          </g>
        );
      })}
    </svg>
  );
}

/** Bubbly retro hand-lettered cream SVG wordmark matching Reference Image 2 */
function PocketArcadeLogo() {
  return (
    <svg
      viewBox="0 0 360 135"
      className="w-[215px] lg:w-[270px] h-auto select-none"
      role="img"
      aria-label="Pocket Arcade"
    >
      <g transform="rotate(-3 180 68)" fill="#f3f1ea">
        <text
          x="12"
          y="58"
          fontFamily="'Bricolage Grotesque', sans-serif"
          fontSize="68"
          fontWeight="800"
          letterSpacing="-4"
        >
          Pocket
        </text>
        <text
          x="16"
          y="118"
          fontFamily="'Bricolage Grotesque', sans-serif"
          fontSize="70"
          fontWeight="800"
          letterSpacing="-4.5"
        >
          Arcade
        </text>
      </g>
    </svg>
  );
}

export default function App() {
  const [view, setView] = useState<'gallery' | 'console'>(() => {
    if (typeof window !== 'undefined') {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get('autostart') === '1' || qs.get('view') === 'console') return 'console';
    }
    return 'gallery';
  });

  const [game, setGame] = useState<ArcadeState>(() => {
    const autostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';
    return createInitialArcadeState({
      autostart,
      progress: loadProgress(),
    });
  });

  const [pressedControl, setPressedControl] = useState<PressedControl>(null);
  const [crtAnim, setCrtAnim] = useState<'none' | 'off' | 'on'>('none');
  const [burstKey, setBurstKey] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [bBlockedFlash, setBBlockedFlash] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const miniGameRef = useRef<MiniGameHandle | null>(null);
  const rentGameRef = useRef<MiniGameHandle | null>(null);
  const pressTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const blockedTimerRef = useRef<number | null>(null);

  const completedCount = countCompletedCartridges(game.progress);

  const flashControl = useCallback((ctrl: PressedControl) => {
    setPressedControl(ctrl);
    if (pressTimerRef.current !== null) window.clearTimeout(pressTimerRef.current);
    pressTimerRef.current = window.setTimeout(() => setPressedControl(null), 130);
  }, []);

  const triggerShake = useCallback(() => {
    setShaking(false);
    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    window.requestAnimationFrame(() => {
      setShaking(true);
      shakeTimerRef.current = window.setTimeout(() => setShaking(false), 230);
    });
  }, []);

  const triggerBlockedNote = useCallback(() => {
    setBBlockedFlash(true);
    if (blockedTimerRef.current !== null) window.clearTimeout(blockedTimerRef.current);
    blockedTimerRef.current = window.setTimeout(() => setBBlockedFlash(false), 1800);
  }, []);

  useEffect(() => {
    document.body.dataset.state = view === 'gallery' ? 'gallery' : getBodyDatasetState(game);
  }, [game, view]);

  useEffect(() => {
    saveProgress(game.progress);
  }, [game.progress]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleTogglePower = useCallback(() => {
    flashControl('power');
    setGame((prev) => {
      if (prev.poweredOn) {
        playPowerOff(prev.progress.muted);
        setCrtAnim('off');
        return togglePower(prev);
      }
      playPowerOn(prev.progress.muted);
      setCrtAnim('on');
      return togglePower(prev);
    });
  }, [flashControl]);

  const handleOpenCartridge = useCallback((id: CartridgeId, skipTitle = false) => {
    setBBlockedFlash(false);
    setView('console');
    setCrtAnim('on');
    setGame((prev) => {
      playStart(prev.progress.muted);
      return selectCartridge(prev, id, id !== 'rent' || skipTitle);
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setGame((prev) => {
      const next = toggleMute(prev);
      if (!next.progress.muted) playBlip(false);
      return next;
    });
  }, []);

  const handleResetActive = useCallback(() => {
    setBBlockedFlash(false);
    miniGameRef.current?.reset();
    rentGameRef.current?.reset();
    setGame((prev) => {
      playBlip(prev.progress.muted);
      return {
        ...prev,
        screen: prev.activeCartridge === 'rent' ? 'playing' : 'playing',
        noAttempts: 0,
        selectedChoice: 'yes',
        justVanishedNo: false,
      };
    });
  }, []);

  const handleRentStart = useCallback(() => {
    setBBlockedFlash(false);
    setGame((prev) => {
      playStart(prev.progress.muted);
      return { ...prev, screen: 'playing' };
    });
  }, []);

  const handleRentYes = useCallback(() => {
    setBBlockedFlash(false);
    setGame((prev) => {
      const next = pressRentYes(prev);
      if (next.screen === 'lets_go') {
        playVictoryFanfare(prev.progress.muted);
        setBurstKey((k) => k + 1);
      }
      return next;
    });
  }, []);

  const handleRentNo = useCallback(() => {
    setBBlockedFlash(false);
    setGame((prev) => {
      const next = pressRentNo(prev);
      if (next.justVanishedNo) {
        playVanishNo(prev.progress.muted);
        setBurstKey((k) => k + 1);
        triggerShake();
      } else if (next.noAttempts > prev.noAttempts) {
        playShrinkNo(prev.progress.muted, next.noAttempts);
        triggerShake();
      } else {
        playBlockedB(prev.progress.muted);
        triggerBlockedNote();
      }
      return next;
    });
  }, [triggerBlockedNote, triggerShake]);

  const handleDirection = useCallback(
    (dir: 'up' | 'down' | 'left' | 'right') => {
      if (!game.poweredOn || view !== 'console') return;
      flashControl(dir);
      if (game.activeCartridge === 'rent') {
        rentGameRef.current?.pressDirection(dir);
        setGame((prev) => {
          const next = moveRentSelection(prev, dir);
          if (next.selectedChoice !== prev.selectedChoice) playBlip(prev.progress.muted);
          return next;
        });
      } else if (game.screen === 'playing') {
        miniGameRef.current?.pressDirection(dir);
      }
    },
    [flashControl, game.activeCartridge, game.poweredOn, game.screen, view],
  );

  const handlePressA = useCallback(() => {
    if (view !== 'console') return;
    if (!game.poweredOn) {
      handleTogglePower();
      return;
    }
    flashControl('a');
    if (game.activeCartridge === 'rent') {
      if (game.screen === 'title') {
        handleRentStart();
      } else if (game.screen === 'lets_go') {
        handleOpenCartridge('moto', true);
      } else if (game.screen === 'paused') {
        setGame((p) => ({ ...p, screen: 'playing' }));
      } else if (document.querySelector('[data-testid="rent-hustle-canvas"]')) {
        rentGameRef.current?.pressA();
      } else if (game.selectedChoice === 'no') {
        handleRentNo();
      } else {
        handleRentYes();
      }
      return;
    }

    if (game.screen === 'paused') {
      setGame((p) => ({ ...p, screen: 'playing' }));
      return;
    }

    if (game.screen === 'gameover') {
      const nextId = getNextCartridge(game.activeCartridge);
      handleOpenCartridge(nextId ?? 'rent', true);
      return;
    }

    if (game.screen === 'champion') {
      handleOpenCartridge('rent', true);
      return;
    }

    miniGameRef.current?.pressA();
  }, [
    flashControl,
    game.activeCartridge,
    game.poweredOn,
    game.screen,
    game.selectedChoice,
    handleOpenCartridge,
    handleRentNo,
    handleRentStart,
    handleRentYes,
    handleTogglePower,
    view,
  ]);

  const handlePressB = useCallback(() => {
    if (view !== 'console' || !game.poweredOn) return;
    flashControl('b');
    if (game.screen === 'paused') {
      setGame((p) => ({ ...p, screen: 'playing' }));
      return;
    }
    if (game.activeCartridge === 'rent') {
      if (game.screen === 'playing') {
        if (document.querySelector('[data-testid="rent-hustle-canvas"]')) {
          rentGameRef.current?.pressB();
        } else {
          handleRentNo();
        }
      } else if (game.screen === 'lets_go') {
        setBurstKey((k) => k + 1);
      }
      return;
    }
    if (game.screen === 'playing') {
      miniGameRef.current?.pressB();
    }
  }, [flashControl, game.activeCartridge, game.poweredOn, game.screen, handleRentNo, view]);

  const handlePressStart = useCallback(() => {
    if (view !== 'console') return;
    if (!game.poweredOn) {
      handleTogglePower();
      return;
    }
    flashControl('start');
    setGame((prev) => {
      if (prev.screen === 'title') {
        playStart(prev.progress.muted);
        return { ...prev, screen: 'playing' };
      }
      if (prev.screen === 'lets_go') {
        playStart(prev.progress.muted);
        return selectCartridge(prev, 'moto', true);
      }
      if (prev.screen === 'playing') {
        playPause(prev.progress.muted);
        return { ...prev, screen: 'paused' };
      }
      if (prev.screen === 'paused') {
        playPause(prev.progress.muted);
        return { ...prev, screen: 'playing' };
      }
      return prev;
    });
  }, [flashControl, game.poweredOn, handleTogglePower, view]);

  const handlePressSelect = useCallback(() => {
    if (view !== 'console' || !game.poweredOn) return;
    flashControl('select');
    setGame((prev) => {
      playBlip(prev.progress.muted);
      return cycleCartridge(prev, 1);
    });
  }, [flashControl, game.poweredOn, view]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || view !== 'console') return;
      const k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
        e.preventDefault();
        handleDirection('left');
      } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
        e.preventDefault();
        handleDirection('right');
      } else if (k === 'ArrowUp' || k === 'w' || k === 'W') {
        e.preventDefault();
        handleDirection('up');
      } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
        e.preventDefault();
        handleDirection('down');
      } else if (k === 'Enter' || k === ' ' || k === 'z' || k === 'Z') {
        if (document.activeElement instanceof HTMLButtonElement) return;
        e.preventDefault();
        handlePressA();
      } else if (k === 'x' || k === 'X' || k === 'b' || k === 'B') {
        e.preventDefault();
        handlePressB();
      } else if (k === 'Escape' || k === 'p' || k === 'P') {
        e.preventDefault();
        handlePressStart();
      } else if (k === 'Tab') {
        e.preventDefault();
        handlePressSelect();
      } else if (k === 'm' || k === 'M') {
        e.preventDefault();
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDirection, handlePressA, handlePressB, handlePressSelect, handlePressStart, handleToggleMute, view]);

  const handleMotoWin = useCallback((kos: number) => {
    setGame((prev) => {
      playVictoryFanfare(prev.progress.muted);
      return markLevelCleared(prev, 'moto', { motoBestKOs: kos });
    });
  }, []);

  const handleCluesWin = useCallback((found: number) => {
    setGame((prev) => {
      playVictoryFanfare(prev.progress.muted);
      return markLevelCleared(prev, 'clues', { cluesFoundTotal: found });
    });
  }, []);

  const handleGymWin = useCallback((score: number) => {
    setGame((prev) => {
      playVictoryFanfare(prev.progress.muted);
      return markLevelCleared(prev, 'gym', { gymBestScore: score });
    });
  }, []);

  const nextCartridge = getNextCartridge(game.activeCartridge);

  // DEFAULT LANDING VIEW: Exact Bright Studio Pocket Arcade Cartridge Gallery (Reference Image 1!)
  if (view === 'gallery') {
    return (
      <EditionsGallery
        activeCartridge={game.activeCartridge}
        progress={game.progress}
        onSelectCartridge={(id) => handleOpenCartridge(id, false)}
        onToggleMute={handleToggleMute}
      />
    );
  }

  // CONSOLE PLAYING VIEW: Exact Pitch-Black Chromatic + Sweeping Rainbow Ribbon Stage (Reference Image 2!)
  return (
    <div className="relative h-[100dvh] w-full flex flex-col bg-[#000000] text-white overflow-hidden">
      {/* Slim Black Top Navigation Bar matching Reference Image 2 */}
      <header className="relative z-30 flex items-center justify-between gap-2 px-3 sm:px-5 h-11 bg-[#08080a] border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => setView('gallery')}
          className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-medium text-[#e4e6eb] hover:text-white cursor-pointer whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <Layers className="w-4 h-4" />
          <span>Editions</span>
        </button>

        <nav aria-label="Game editions" className="flex items-center gap-1">
          {CARTRIDGES.map((c) => {
            const active = c.id === game.activeCartridge;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleOpenCartridge(c.id, true)}
                className={`px-2 sm:px-3.5 py-1.5 rounded-[3px] text-[11px] sm:text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#222328] text-white'
                    : 'text-[#8e929e] hover:text-white'
                }`}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <span className="sm:hidden">{c.shortLabel}</span>
                <span className="hidden sm:inline">{c.title}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleResetActive}
            aria-label="Reset current game"
            className="w-8 h-8 rounded-[4px] flex items-center justify-center text-[#b7bac4] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="hidden sm:flex w-8 h-8 rounded-[4px] items-center justify-center text-[#b7bac4] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Obsidian Stage with Sweeping 10-Band Rainbow Wave */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center md:py-4 overflow-hidden">
        <SpectrumWaveBackdrop />

        {/* Upper-left chunky bubbly retro Pocket Arcade logo */}
        <div className="hidden lg:block absolute left-7 top-6 z-10 pointer-events-none">
          <PocketArcadeLogo />
        </div>

        {/* Upper-right bold game count + crisp speaker toggle */}
        <div className="hidden lg:flex items-center gap-3 absolute right-7 top-7 z-20">
          <span
            className="text-2xl font-extrabold tracking-tight text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {completedCount}/4 cleared
          </span>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={game.progress.muted ? 'Unmute sound' : 'Mute sound'}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
          >
            {game.progress.muted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
          </button>
        </div>

        {/* The Sleek Matte-Black Chromatic Console */}
        <div className="relative z-10 w-full h-full md:w-auto md:h-auto flex items-center justify-center">
          <HandheldConsole
            poweredOn={game.poweredOn}
            crtAnim={crtAnim}
            pressedControl={pressedControl}
            shaking={shaking}
            onDirection={handleDirection}
            onPressA={handlePressA}
            onPressB={handlePressB}
            onPressStart={handlePressStart}
            onPressSelect={handlePressSelect}
            onTogglePower={handleTogglePower}
          >
            <div className="relative w-full h-full">
              {game.activeCartridge === 'rent' && (
                <RentScreenView
                  ref={rentGameRef}
                  game={game}
                  burstKey={burstKey}
                  bBlockedFlash={bBlockedFlash}
                  onStart={handleRentStart}
                  onYes={handleRentYes}
                  onNo={handleRentNo}
                  onGoGaming={() => handleOpenCartridge('moto', true)}
                  onOpenShelf={() => setView('gallery')}
                />
              )}

              {game.activeCartridge === 'moto' && (
                <MotoCombatCanvas
                  ref={miniGameRef}
                  paused={game.screen === 'paused'}
                  muted={game.progress.muted}
                  onWin={handleMotoWin}
                />
              )}

              {game.activeCartridge === 'clues' && (
                <MovieCluesCanvas
                  ref={miniGameRef}
                  paused={game.screen === 'paused'}
                  muted={game.progress.muted}
                  onWin={handleCluesWin}
                />
              )}

              {game.activeCartridge === 'gym' && (
                <GymGauntletCanvas
                  ref={miniGameRef}
                  paused={game.screen === 'paused'}
                  muted={game.progress.muted}
                  onWin={handleGymWin}
                />
              )}

              {game.screen === 'paused' && (
                <div className="absolute inset-0 bg-black/78 flex items-center justify-center p-4 z-20">
                  <div className="pixel-box bg-[#f8f1e0] text-[#1e1824] w-full max-w-[230px] p-4 flex flex-col gap-2.5 text-center">
                    <h2 className="font-pixel text-xs">PAUSED</h2>
                    <button
                      type="button"
                      onClick={() => setGame((p) => ({ ...p, screen: 'playing' }))}
                      className="pixel-btn-yes bg-[#2b8a55] text-white font-pixel text-[9px] py-2 cursor-pointer"
                    >
                      RESUME
                    </button>
                    <button
                      type="button"
                      onClick={handleResetActive}
                      className="bg-[#e8d9bc] border-2 border-[#1e1824] font-pixel text-[9px] py-2 cursor-pointer"
                    >
                      RESTART
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('gallery')}
                      className="bg-[#f7c948] border-2 border-[#1e1824] font-pixel text-[9px] py-2 cursor-pointer"
                    >
                      EDITIONS
                    </button>
                  </div>
                </div>
              )}

              {game.screen === 'gameover' && (
                <div className="absolute inset-0 bg-black/78 flex items-center justify-center p-4 z-20">
                  <div className="pixel-box bg-[#f8f1e0] text-[#1e1824] w-full max-w-[260px] p-4 flex flex-col items-center gap-2.5 text-center">
                    <span className="font-pixel text-xs text-[#2b8a55]">LEVEL CLEAR!</span>
                    <p className="font-silk text-xs">
                      {game.activeCartridge === 'moto'
                        ? `Highway conquered! ${game.progress.motoBestKOs} vehicles wrecked!`
                        : `Cinema Quest cleared! Best score: ${game.progress.cluesFoundTotal} pts!`}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOpenCartridge(nextCartridge ?? 'gym', true)}
                      className="w-full pixel-btn-yes bg-[#2b8a55] text-white font-pixel text-[10px] py-2.5 cursor-pointer"
                    >
                      NEXT: {getCartridgeMeta(nextCartridge ?? 'gym').title.toUpperCase()}
                    </button>
                  </div>
                </div>
              )}

              {game.screen === 'champion' && (
                <div className="absolute inset-0 bg-black/82 flex items-center justify-center p-3 z-20">
                  <div className="pixel-box bg-[#f8f1e0] text-[#1e1824] w-full max-w-[270px] p-4 flex flex-col items-center gap-2.5 text-center">
                    <span className="font-pixel text-xs text-[#d95d24]">CHAMPION!</span>
                    <p className="font-silk text-xs leading-snug">
                      {TARGET_NAME} conquered Rent Quest, crushed Moto Fury, cleared Cinema Quest, and smashed Gym Quest!
                    </p>
                    <div className="grid grid-cols-3 gap-1.5 w-full bg-[#efe3c8] border-2 border-[#c8b28b] p-2">
                      <div>
                        <div className="font-silk text-[9px] text-[#6a5b4a]">MOTO</div>
                        <div className="font-pixel text-[9px] text-[#c44141]">{game.progress.motoBestKOs} KO</div>
                      </div>
                      <div className="border-x border-[#cbb794]">
                        <div className="font-silk text-[9px] text-[#6a5b4a]">CINEMA</div>
                        <div className="font-pixel text-[9px] text-[#3b7be0]">{game.progress.cluesFoundTotal}</div>
                      </div>
                      <div>
                        <div className="font-silk text-[9px] text-[#6a5b4a]">GYM</div>
                        <div className="font-pixel text-[9px] text-[#2b8a55]">{game.progress.gymBestScore}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setView('gallery')}
                      className="w-full pixel-btn-yes bg-[#2b8a55] text-white font-pixel text-[9px] py-2.5 cursor-pointer"
                    >
                      BACK TO EDITIONS
                    </button>
                  </div>
                </div>
              )}
            </div>
          </HandheldConsole>
        </div>
      </div>

      {/* Bottom Transport Strip matching Reference Image 2 */}
      <footer className="hidden md:flex items-center justify-between px-6 h-14 bg-[#000000] shrink-0">
        {/* 13 vertical rainbow tick bars framed in white | | */}
        <div className="flex items-center gap-2.5" aria-hidden="true">
          <span className="block w-[2px] h-7 bg-white/85" />
          {[
            '#ff3b30',
            '#ff6a00',
            '#ff9500',
            '#ffd60a',
            '#a2e820',
            '#30d158',
            '#00d4aa',
            '#00c7be',
            '#00a6ff',
            '#2962ff',
            '#5e5ce6',
            '#8e44ff',
            '#ff2d55',
          ].map((c, idx) => (
            <span
              key={c}
              className="block w-[3px] rounded-full transition-opacity"
              style={{
                backgroundColor: c,
                height: idx % 3 === 0 ? '14px' : '11px',
                opacity: idx <= completedCount * 3 ? 1 : 0.45,
              }}
            />
          ))}
          <span className="block w-[2px] h-7 bg-white/85" />
        </div>

        {/* Center circular Play / Pause transport button */}
        <button
          type="button"
          onClick={handlePressStart}
          className="inline-flex items-center gap-2.5 text-white hover:opacity-80 cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <span className="w-10 h-10 rounded-full border-2 border-white flex items-center justify-center">
            {game.screen === 'playing' ? (
              <Pause className="w-4 h-4 fill-white" />
            ) : (
              <Play className="w-4 h-4 fill-white ml-0.5" />
            )}
          </span>
          <span className="text-[22px] font-bold tracking-tight">
            {game.screen === 'playing' ? 'Pause' : 'Play'}
          </span>
        </button>

        {/* Bottom-right corner bracket fullscreen button */}
        <button
          type="button"
          onClick={handleToggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          className="w-10 h-10 flex items-center justify-center text-white hover:opacity-75 cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-6 h-6" /> : <Maximize2 className="w-6 h-6" />}
        </button>
      </footer>
    </div>
  );
}
