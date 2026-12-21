/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOTAL_BRICK_LEVELS,
  countBreakableBricks,
  generateBrickLevel,
} from './brickLevels';
import { CINEMA_MAZE_LEVELS, getCinemaMaze, isWallTile } from './mazeLevels';
import {
  MAX_AI_SURVIVAL_SEC,
  chooseGhostDirection,
  findNextStepBFS,
  formatSurvivalTime,
  getGhostDifficulty,
  getGhostTargetTile,
} from './ghostAI';
import {
  CARTRIDGE_ORDER,
  LETS_GO_QUOTE,
  MAX_NO_ATTEMPTS,
  MOVIE_CLUES,
  RENT_FEVER_COMBO_THRESHOLD,
  RENT_HUSTLE_TARGET_COINS,
  clampRentHeroX,
  computeNoBillShrinkScale,
  computeRentMeterProgress,
  countCompletedCartridges,
  createInitialArcadeState,
  cycleCartridge,
  getBodyDatasetState,
  getNextCartridge,
  getPleaStage,
  getRentComboMultiplier,
  hitTestMovieClue,
  isNoButtonVisible,
  isSweetSpotHit,
  markLevelCleared,
  moveRentSelection,
  pressRentNo,
  pressRentYes,
  selectCartridge,
  toggleMute,
  togglePower,
} from './rentGameRules';

test('NO button shrinks monotonically until invisible and only YES remains', () => {
  let prevNo = Infinity;
  for (let i = 0; i <= MAX_NO_ATTEMPTS; i++) {
    const stage = getPleaStage(i);
    assert.ok(stage.noScale < prevNo);
    prevNo = stage.noScale;
    assert.equal(stage.noVisible, i < MAX_NO_ATTEMPTS);
  }

  let state = createInitialArcadeState({ autostart: true });
  for (let i = 0; i < MAX_NO_ATTEMPTS; i++) {
    state = pressRentNo(state);
    assert.equal(state.screen, 'playing');
  }
  assert.equal(isNoButtonVisible(state.noAttempts), false);
  assert.equal(state.selectedChoice, 'yes');
  assert.equal(moveRentSelection(state, 'right').selectedChoice, 'yes');
});

test('pressing YES triggers LET\'S GO GAMINGGG celebration and marks Rent cleared', () => {
  assert.equal(LETS_GO_QUOTE, "LET'S GO GAMINGGG!");
  let state = createInitialArcadeState({ autostart: true });
  state = pressRentNo(state);
  state = pressRentYes(state);
  assert.equal(state.screen, 'lets_go');
  assert.equal(state.progress.completed.rent, true);
  assert.equal(state.progress.timesAccepted, 1);
  assert.equal(state.progress.lastNoTaps, 1);
});

test('power button toggles console cleanly between ON and OFF', () => {
  const onState = createInitialArcadeState({ autostart: true });
  assert.equal(onState.poweredOn, true);
  assert.equal(getBodyDatasetState(onState), 'rent-playing');

  const offState = togglePower(onState);
  assert.equal(offState.poweredOn, false);
  assert.equal(getBodyDatasetState(offState), 'off');

  const rebooted = togglePower(offState);
  assert.equal(rebooted.poweredOn, true);
  assert.equal(rebooted.activeCartridge, 'rent');
});

test('cartridge order, cycling, mute, and clearing all 4 levels reaches champion', () => {
  assert.deepEqual(CARTRIDGE_ORDER, ['rent', 'moto', 'clues', 'gym']);
  let state = createInitialArcadeState({ autostart: true });
  state = cycleCartridge(state, 1);
  assert.equal(state.activeCartridge, 'moto');
  assert.equal(getNextCartridge('moto'), 'clues');
  assert.equal(getNextCartridge('gym'), null);

  state = markLevelCleared(state, 'moto', { motoBestKOs: 8 });
  assert.equal(state.screen, 'gameover');
  assert.equal(state.progress.motoBestKOs, 8);

  state = selectCartridge(state, 'clues', true);
  state = markLevelCleared(state, 'clues', { cluesFoundTotal: 640 });
  assert.equal(state.progress.cluesFoundTotal, 640);

  state = selectCartridge(state, 'gym', true);
  state = markLevelCleared(state, 'gym', { gymBestScore: 2450 });
  assert.equal(state.screen, 'champion');
  assert.equal(state.progress.gymBestScore, 2450);
  assert.equal(countCompletedCartridges(state.progress), 3);

  state = toggleMute(state);
  assert.equal(state.progress.muted, true);
});

test('movie clue hit-testing and gym sweet spot helpers remain valid', () => {
  const firstClue = MOVIE_CLUES[0];
  const found = new Set<string>();
  const hit = hitTestMovieClue(firstClue.sceneIndex, firstClue.x + 4, firstClue.y - 3, found);
  assert.equal(hit?.id, firstClue.id);
  assert.equal(isSweetSpotHit(0.5), true);
  assert.equal(isSweetSpotHit(0.15), false);
});

test('rent hustle 20-hit YES meter, combo multipliers, NO shrink scale, and X bounds', () => {
  assert.equal(RENT_HUSTLE_TARGET_COINS, 20);
  assert.equal(getRentComboMultiplier(1), 1);
  assert.equal(getRentComboMultiplier(RENT_FEVER_COMBO_THRESHOLD), 2);
  assert.equal(getRentComboMultiplier(7), 3);

  assert.equal(computeRentMeterProgress(0), 0);
  assert.equal(computeRentMeterProgress(10), 0.5);
  assert.equal(computeRentMeterProgress(25), 1);

  assert.ok(computeNoBillShrinkScale(1) < 1);
  assert.equal(computeNoBillShrinkScale(10), 0.28);
  assert.equal(clampRentHeroX(-10, 18, 206), 18);
});

test('21-level Brick Ball generator produces escalating valid stages with breakable bricks', () => {
  assert.equal(TOTAL_BRICK_LEVELS, 21);
  let prevSpeed = 0;
  for (let lvl = 1; lvl <= TOTAL_BRICK_LEVELS; lvl++) {
    const stage = generateBrickLevel(lvl);
    assert.equal(stage.level, lvl);
    assert.ok(countBreakableBricks(stage.bricks) > 0, `Level ${lvl} must have breakable bricks`);
    assert.ok(stage.baseSpeed > prevSpeed, `Level ${lvl} speed must escalate`);
    prevSpeed = stage.baseSpeed;
  }
});

test('Cinema Quest Pac-Man maze levels scale ghost speed and support horizontal wrap tunnels', () => {
  assert.ok(CINEMA_MAZE_LEVELS.length >= 3);
  const lv1 = getCinemaMaze(1);
  const lv4 = getCinemaMaze(4);
  assert.ok(lv4.ghostSpeed > lv1.ghostSpeed);
  assert.ok(lv4.frightDuration <= lv1.frightDuration);
  assert.equal(isWallTile(lv1.grid, 0, 0), true);
  assert.equal(isWallTile(lv1.grid, -1, 5), false); // wrap tunnel row 5 is open!
});

test('ghost AI escalates over 5 minutes to MAX AI with full BFS pursuit', () => {
  assert.equal(MAX_AI_SURVIVAL_SEC, 300);
  const start = getGhostDifficulty(0, 1);
  assert.equal(start.tier, 1);
  assert.equal(start.label, 'AI 1');
  assert.equal(start.scatterEnabled, true);

  const mid = getGhostDifficulty(130, 1);
  assert.equal(mid.tier, 3);
  assert.ok(mid.speedMultiplier > start.speedMultiplier);
  assert.ok(mid.smartChaseChance > start.smartChaseChance);

  const maxAi = getGhostDifficulty(300, 1);
  assert.equal(maxAi.tier, 5);
  assert.equal(maxAi.label, 'MAX AI');
  assert.equal(maxAi.smartChaseChance, 1);
  assert.equal(maxAi.scatterEnabled, false);
  assert.ok(maxAi.frightMultiplier < start.frightMultiplier);
  assert.equal(formatSurvivalTime(0), '0:00');
  assert.equal(formatSurvivalTime(305), '5:05');
});

test('BFS pathfinding routes around walls and through horizontal wrap tunnels', () => {
  const miniMaze = [
    '#######',
    '#.....#',
    '#.###.#',
    '.......', // wrap tunnel row 3
    '#.###.#',
    '#.....#',
    '#######',
  ];
  // Direct shortest route through wrap tunnel from col 1 -> col 6 is left!
  assert.equal(findNextStepBFS(miniMaze, 1, 3, 6, 3), 'left');
  // From (1,1) to (5,1) along open top corridor is right
  assert.equal(findNextStepBFS(miniMaze, 1, 1, 5, 1), 'right');
  // Disallowing right forces path around bottom via left/down
  assert.equal(findNextStepBFS(miniMaze, 1, 1, 5, 1, 'right'), 'down');
});

test('ghost personalities compute distinct tactical targets and frightened ghosts flee', () => {
  const lv1 = getCinemaMaze(1).grid;
  const blinky = getGhostTargetTile('blinky', lv1, 7, 5, 7, 9, 'right', 7, 5, false);
  const pinky = getGhostTargetTile('pinky', lv1, 7, 5, 7, 9, 'right', 7, 5, false);
  const inky = getGhostTargetTile('inky', lv1, 7, 5, 7, 9, 'right', 5, 5, false);
  const clydeClose = getGhostTargetTile('clyde', lv1, 7, 8, 7, 9, 'right', 7, 5, false);
  const clydeFar = getGhostTargetTile('clyde', lv1, 1, 1, 7, 9, 'right', 7, 5, false);

  assert.deepEqual(blinky, [7, 9]);
  assert.notDeepEqual(pinky, blinky);
  assert.notDeepEqual(inky, blinky);
  assert.deepEqual(clydeClose, [1, lv1.length - 2]);
  assert.deepEqual(clydeFar, [7, 9]);

  // Scatter sends Blinky to top-right corner
  assert.deepEqual(
    getGhostTargetTile('blinky', lv1, 7, 5, 7, 9, 'right', 7, 5, true),
    [lv1[0].length - 2, 1],
  );

  // Corridor chase vs frighten evasion
  const corridor = [
    '#######',
    '.......',
    '#######',
  ];
  const chaseDir = chooseGhostDirection({
    grid: corridor,
    personality: 'blinky',
    ghostCol: 2,
    ghostRow: 1,
    currentDir: 'up',
    playerCol: 5,
    playerRow: 1,
    playerDir: 'right',
    blinkyCol: 2,
    blinkyRow: 1,
    frightened: false,
    scatterMode: false,
    smartChance: 1,
    rng: () => 0,
  });
  const fleeDir = chooseGhostDirection({
    grid: corridor,
    personality: 'blinky',
    ghostCol: 2,
    ghostRow: 1,
    currentDir: 'up',
    playerCol: 5,
    playerRow: 1,
    playerDir: 'right',
    blinkyCol: 2,
    blinkyRow: 1,
    frightened: true,
    scatterMode: false,
    smartChance: 1,
    rng: () => 0,
  });
  assert.equal(chaseDir, 'right');
  assert.equal(fleeDir, 'left');
});
