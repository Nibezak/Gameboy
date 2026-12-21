/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CartridgeId = 'rent' | 'moto' | 'clues' | 'gym';

export type ScreenMode =
  | 'title'
  | 'playing'
  | 'lets_go'
  | 'paused'
  | 'gameover'
  | 'champion';

export type ChoiceId = 'yes' | 'no';

export type CharacterMood =
  | 'hopeful'
  | 'surprised'
  | 'pleading'
  | 'teary'
  | 'kneeling'
  | 'waterfall'
  | 'desperate'
  | 'triumphant'
  | 'celebrate';

export interface CartridgeMeta {
  id: CartridgeId;
  code: string;
  title: string;
  subtitle: string;
  shortLabel: string;
  accent: string;
  shellBg: string;
  shellBorder: string;
  labelBg: string;
  controlsHint: string;
}

export interface PleaStage {
  dialogue: string;
  mood: CharacterMood;
  noLabel: string;
  yesLabel: string;
  noScale: number;
  yesScale: number;
  noVisible: boolean;
  noJitterPx: number;
}

export interface MovieClue {
  id: string;
  name: string;
  sceneIndex: number; // 0, 1, 2
  x: number; // logical canvas 0..240
  y: number; // logical canvas 0..170
  radius: number;
  note: string;
}

export type GymActivityId = 'bench' | 'treadmill' | 'bag';

export interface GameProgress {
  completed: Record<CartridgeId, boolean>;
  timesAccepted: number;
  lastNoTaps: number;
  motoBestKOs: number;
  cluesFoundTotal: number;
  gymBestScore: number;
  muted: boolean;
}

export interface ArcadeState {
  poweredOn: boolean;
  activeCartridge: CartridgeId;
  screen: ScreenMode;
  noAttempts: number;
  selectedChoice: ChoiceId;
  justVanishedNo: boolean;
  bButtonBlockedCount: number;
  receiptNumber: string;
  shelfOpen: boolean;
  progress: GameProgress;
}

export const TARGET_NAME = 'Naomi Kazi';
export const STORAGE_KEY = 'naomi_pocket_arcade_v2';
export const LETS_GO_QUOTE = "LET'S GO GAMINGGG!";

export const CARTRIDGES: readonly CartridgeMeta[] = [
  {
    id: 'rent',
    code: 'NK-01',
    title: 'Rent Quest',
    subtitle: 'Dodge the YES!',
    shortLabel: 'Rent',
    accent: '#2b8a55',
    shellBg: '#ded8c8',
    shellBorder: '#a9a08b',
    labelBg: '#1e1824',
    controlsHint: 'D-Pad Dodge · A Dash · B Repel Pulse',
  },
  {
    id: 'moto',
    code: 'NK-02',
    title: 'Moto Fury',
    subtitle: 'Highway Combat',
    shortLabel: 'Moto',
    accent: '#e04838',
    shellBg: '#277a4d',
    shellBorder: '#164d2f',
    labelBg: '#16111c',
    controlsHint: 'D-Pad Steer · A Blaster · B Shield Dash',
  },
  {
    id: 'clues',
    code: 'NK-03',
    title: 'Cinema Quest',
    subtitle: 'Arcade Maze',
    shortLabel: 'Cinema',
    accent: '#3b7be0',
    shellBg: '#2658b3',
    shellBorder: '#163570',
    labelBg: '#0c162b',
    controlsHint: 'D-Pad / Tap Turn · Eat Popcorn · Chomp Ghosts',
  },
  {
    id: 'gym',
    code: 'NK-04',
    title: 'Gym Quest',
    subtitle: '21-Level Brick Ball',
    shortLabel: 'Gym',
    accent: '#f07c2e',
    shellBg: '#d95d24',
    shellBorder: '#8c350f',
    labelBg: '#21130e',
    controlsHint: 'D-Pad / Drag Bar · A Launch / Laser',
  },
];

export const CARTRIDGE_ORDER: readonly CartridgeId[] = ['rent', 'moto', 'clues', 'gym'];

export function getCartridgeMeta(id: CartridgeId): CartridgeMeta {
  return CARTRIDGES.find((c) => c.id === id) ?? CARTRIDGES[0];
}

export function getNextCartridge(id: CartridgeId): CartridgeId | null {
  const idx = CARTRIDGE_ORDER.indexOf(id);
  if (idx === -1 || idx >= CARTRIDGE_ORDER.length - 1) return null;
  return CARTRIDGE_ORDER[idx + 1];
}

export const PLEA_STAGES: readonly PleaStage[] = [
  {
    dialogue: 'Hey Naomi Kazi... pay my rent and I unlock the arcade!',
    mood: 'hopeful',
    noLabel: 'NO',
    yesLabel: 'YES',
    noScale: 1,
    yesScale: 1,
    noVisible: true,
    noJitterPx: 0,
  },
  {
    dialogue: 'Whoa, wait Naomi! Did you slip? There are 3 games waiting!',
    mood: 'surprised',
    noLabel: 'NO?',
    yesLabel: 'YES',
    noScale: 0.82,
    yesScale: 1.07,
    noVisible: true,
    noJitterPx: 1,
  },
  {
    dialogue: 'Pretty please Naomi Kazi? Moto combat + movie clues inside!',
    mood: 'pleading',
    noLabel: 'no..',
    yesLabel: 'YES!',
    noScale: 0.66,
    yesScale: 1.13,
    noVisible: true,
    noJitterPx: 2,
  },
  {
    dialogue: 'Landlord is knocking hard, Naomi! Say yes so we can game!',
    mood: 'teary',
    noLabel: 'no',
    yesLabel: 'YES!',
    noScale: 0.51,
    yesScale: 1.19,
    noVisible: true,
    noJitterPx: 3,
  },
  {
    dialogue: 'Even my potted plant wants to race motorcycles, Naomi!',
    mood: 'kneeling',
    noLabel: 'n..',
    yesLabel: 'YES!!',
    noScale: 0.37,
    yesScale: 1.24,
    noVisible: true,
    noJitterPx: 4,
  },
  {
    dialogue: 'Don’t leave me in a cardboard box, Naomi Kazi! Last chance?',
    mood: 'waterfall',
    noLabel: 'x',
    yesLabel: 'YES!!',
    noScale: 0.24,
    yesScale: 1.28,
    noVisible: true,
    noJitterPx: 5,
  },
  {
    dialogue: 'Is that button even visible anymore? One tap erases NO!',
    mood: 'desperate',
    noLabel: '.',
    yesLabel: 'YES!!!',
    noScale: 0.13,
    yesScale: 1.32,
    noVisible: true,
    noJitterPx: 6,
  },
  {
    dialogue: 'NO vanished into thin air! Press YES and let’s go gaming!',
    mood: 'triumphant',
    noLabel: '',
    yesLabel: 'YES, PLAY!',
    noScale: 0,
    yesScale: 1.35,
    noVisible: false,
    noJitterPx: 0,
  },
];

export const MAX_NO_ATTEMPTS = PLEA_STAGES.length - 1;

export const MOVIE_CLUES: readonly MovieClue[] = [
  {
    id: 'key',
    name: 'Gold Key',
    sceneIndex: 0,
    x: 56,
    y: 112,
    radius: 22,
    note: 'Found the hidden apartment key under the café mat!',
  },
  {
    id: 'ticket',
    name: 'Red Ticket',
    sceneIndex: 0,
    x: 186,
    y: 92,
    radius: 22,
    note: 'VIP ticket stamped midnight—paid in full!',
  },
  {
    id: 'watch',
    name: 'Pocket Watch',
    sceneIndex: 1,
    x: 122,
    y: 116,
    radius: 22,
    note: 'Stopped at 11:59 right before rent was due!',
  },
  {
    id: 'note',
    name: 'Secret Note',
    sceneIndex: 1,
    x: 204,
    y: 66,
    radius: 22,
    note: 'A clue reading: "Head to the gym finale, Naomi!"',
  },
  {
    id: 'ring',
    name: 'Vault Token',
    sceneIndex: 2,
    x: 74,
    y: 96,
    radius: 22,
    note: 'Shiny arcade token! All 5 movie clues solved!',
  },
];

export const MOTO_TARGET_KOS = 8;
export const MOTO_MAX_HP = 4;

export const GYM_BENCH_TARGET_REPS = 5;
export const GYM_TREADMILL_TARGET_M = 100;
export const GYM_BAG_TARGET_HITS = 10;

export const GYM_ACTIVITIES: readonly GymActivityId[] = ['bench', 'treadmill', 'bag'];

export const RENT_HUSTLE_TARGET_COINS = 20;
export const RENT_FEVER_COMBO_THRESHOLD = 4;

export function getRentComboMultiplier(combo: number): number {
  if (combo >= 7) return 3;
  if (combo >= RENT_FEVER_COMBO_THRESHOLD) return 2;
  return 1;
}

export function computeRentMeterProgress(yesHits: number): number {
  return Math.max(0, Math.min(1, yesHits / RENT_HUSTLE_TARGET_COINS));
}

export function computeNoBillShrinkScale(bounces: number): number {
  return Math.max(0.28, Number((1 - bounces * 0.14).toFixed(2)));
}

export function clampRentHeroX(x: number, minX = 24, maxX = 184): number {
  return Math.max(minX, Math.min(maxX, x));
}

export function getPleaStage(noAttempts: number): PleaStage {
  const clamped = Math.max(0, Math.min(MAX_NO_ATTEMPTS, Math.floor(noAttempts)));
  return PLEA_STAGES[clamped];
}

export function isNoButtonVisible(noAttempts: number): boolean {
  return getPleaStage(noAttempts).noVisible;
}

export function createEmptyProgress(): GameProgress {
  return {
    completed: {
      rent: false,
      moto: false,
      clues: false,
      gym: false,
    },
    timesAccepted: 0,
    lastNoTaps: 0,
    motoBestKOs: 0,
    cluesFoundTotal: 0,
    gymBestScore: 0,
    muted: false,
  };
}

export function generateReceiptNumber(timesAccepted: number): string {
  const serial = 1042 + Math.max(0, Math.floor(timesAccepted)) * 7;
  return `NK-${serial}`;
}

export function createInitialArcadeState(options?: {
  autostart?: boolean;
  progress?: Partial<GameProgress>;
  cartridge?: CartridgeId;
}): ArcadeState {
  const base = createEmptyProgress();
  const merged: GameProgress = {
    ...base,
    ...options?.progress,
    completed: {
      ...base.completed,
      ...(options?.progress?.completed ?? {}),
    },
  };
  return {
    poweredOn: true,
    activeCartridge: options?.cartridge ?? 'rent',
    screen: options?.autostart ? 'playing' : 'title',
    noAttempts: 0,
    selectedChoice: 'yes',
    justVanishedNo: false,
    bButtonBlockedCount: 0,
    receiptNumber: generateReceiptNumber(merged.timesAccepted),
    shelfOpen: false,
    progress: merged,
  };
}

export function getBodyDatasetState(state: ArcadeState): string {
  if (!state.poweredOn) return 'off';
  return `${state.activeCartridge}-${state.screen}`;
}

export function togglePower(state: ArcadeState): ArcadeState {
  return {
    ...state,
    poweredOn: !state.poweredOn,
    shelfOpen: false,
  };
}

export function toggleMute(state: ArcadeState): ArcadeState {
  return {
    ...state,
    progress: {
      ...state.progress,
      muted: !state.progress.muted,
    },
  };
}

export function selectCartridge(state: ArcadeState, cartridge: CartridgeId, autoPlay = true): ArcadeState {
  return {
    ...state,
    poweredOn: true,
    activeCartridge: cartridge,
    screen: autoPlay ? 'playing' : 'title',
    noAttempts: 0,
    selectedChoice: 'yes',
    justVanishedNo: false,
    bButtonBlockedCount: 0,
    shelfOpen: false,
  };
}

export function cycleCartridge(state: ArcadeState, step = 1): ArcadeState {
  const idx = CARTRIDGE_ORDER.indexOf(state.activeCartridge);
  const nextIdx = (idx + step + CARTRIDGE_ORDER.length) % CARTRIDGE_ORDER.length;
  return selectCartridge(state, CARTRIDGE_ORDER[nextIdx], true);
}

export function moveRentSelection(
  state: ArcadeState,
  direction: 'left' | 'right' | 'up' | 'down',
): ArcadeState {
  if (state.activeCartridge !== 'rent' || state.screen !== 'playing') {
    return state;
  }
  if (!isNoButtonVisible(state.noAttempts)) {
    return { ...state, selectedChoice: 'yes' };
  }
  return {
    ...state,
    selectedChoice: direction === 'left' || direction === 'up' ? 'yes' : 'no',
  };
}

export function pressRentNo(state: ArcadeState): ArcadeState {
  if (state.activeCartridge !== 'rent' || state.screen !== 'playing') {
    return state;
  }
  if (!isNoButtonVisible(state.noAttempts)) {
    return {
      ...state,
      selectedChoice: 'yes',
      bButtonBlockedCount: state.bButtonBlockedCount + 1,
      justVanishedNo: false,
    };
  }
  const nextAttempts = Math.min(MAX_NO_ATTEMPTS, state.noAttempts + 1);
  const vanishedNow = nextAttempts === MAX_NO_ATTEMPTS;
  return {
    ...state,
    noAttempts: nextAttempts,
    selectedChoice: vanishedNow ? 'yes' : 'no',
    justVanishedNo: vanishedNow,
  };
}

export function pressRentYes(state: ArcadeState): ArcadeState {
  if (state.activeCartridge !== 'rent' || state.screen !== 'playing') {
    return state;
  }
  const nextAccepted = state.progress.timesAccepted + 1;
  return {
    ...state,
    screen: 'lets_go',
    justVanishedNo: false,
    receiptNumber: generateReceiptNumber(nextAccepted),
    progress: {
      ...state.progress,
      timesAccepted: nextAccepted,
      lastNoTaps: state.noAttempts,
      completed: {
        ...state.progress.completed,
        rent: true,
      },
    },
  };
}

export function markLevelCleared(
  state: ArcadeState,
  cartridge: CartridgeId,
  statUpdate?: Partial<Pick<GameProgress, 'motoBestKOs' | 'cluesFoundTotal' | 'gymBestScore'>>,
): ArcadeState {
  const updatedProgress: GameProgress = {
    ...state.progress,
    motoBestKOs: Math.max(state.progress.motoBestKOs, statUpdate?.motoBestKOs ?? 0),
    cluesFoundTotal: Math.max(state.progress.cluesFoundTotal, statUpdate?.cluesFoundTotal ?? 0),
    gymBestScore: Math.max(state.progress.gymBestScore, statUpdate?.gymBestScore ?? 0),
    completed: {
      ...state.progress.completed,
      [cartridge]: true,
    },
  };

  if (cartridge === 'gym') {
    return {
      ...state,
      screen: 'champion',
      progress: updatedProgress,
    };
  }

  return {
    ...state,
    screen: 'gameover',
    progress: updatedProgress,
  };
}

export function hitTestMovieClue(
  sceneIndex: number,
  cursorX: number,
  cursorY: number,
  foundIds: ReadonlySet<string>,
): MovieClue | null {
  for (const clue of MOVIE_CLUES) {
    if (clue.sceneIndex !== sceneIndex) continue;
    if (foundIds.has(clue.id)) continue;
    const dx = cursorX - clue.x;
    const dy = cursorY - clue.y;
    if (dx * dx + dy * dy <= clue.radius * clue.radius) {
      return clue;
    }
  }
  return null;
}

export function isSweetSpotHit(barPos01: number): boolean {
  return barPos01 >= 0.34 && barPos01 <= 0.68;
}

export function countCompletedCartridges(progress: GameProgress): number {
  return CARTRIDGE_ORDER.filter((id) => progress.completed[id]).length;
}
