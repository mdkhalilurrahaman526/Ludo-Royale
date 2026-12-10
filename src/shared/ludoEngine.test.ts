import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyDiceRoll,
  applyTokenMove,
  createGameState,
  getGlobalTrackIndex,
  getLegalTokenIds,
  getSingleAutoMoveTokenId,
  skipTurnOnTimeout,
} from './ludoEngine.ts';
import { chooseAITokenMove } from './ludoAI.ts';

function makeTwoPlayerGame() {
  return createGameState({
    matchId: 'test-match-1',
    players: [
      { id: 'p1', name: 'Player 1', avatarId: 'royal_lion', color: 'red', isAI: false },
      { id: 'p2', name: 'Player 2', avatarId: 'emerald_falcon', color: 'yellow', isAI: false },
    ],
    mode: 'classic',
    tripleSixForfeit: true,
  });
}

test('tokens in yard require rolling a 6 to enter', () => {
  const game = makeTwoPlayerGame();
  assert.deepEqual(getLegalTokenIds(game, 'red', 4), []);
  assert.deepEqual(getLegalTokenIds(game, 'red', 6), [0, 1, 2, 3]);

  const roll4 = applyDiceRoll(game, 'p1', 4);
  assert.equal(roll4.autoPassed, true);
  assert.equal(roll4.state.currentTurnIndex, 1);
  assert.equal(roll4.state.phase, 'WAITING_FOR_ROLL');
});

test('rolling 6 deploys token to progress 0 and awards extra turn', () => {
  const game = makeTwoPlayerGame();
  const roll6 = applyDiceRoll(game, 'p1', 6);
  assert.equal(roll6.autoPassed, false);
  assert.equal(roll6.state.phase, 'WAITING_FOR_MOVE');

  const moved = applyTokenMove(roll6.state, 'p1', 0);
  assert.equal(moved.state.tokens.red[0].progress, 0);
  assert.equal(moved.move.bonusTurn, true);
  assert.equal(moved.state.currentTurnIndex, 0);
  assert.equal(moved.state.phase, 'WAITING_FOR_ROLL');
});

test('triple six forfeits turn when enabled', () => {
  let state = makeTwoPlayerGame();
  const r1 = applyDiceRoll(state, 'p1', 6);
  state = applyTokenMove(r1.state, 'p1', 0).state;
  const r2 = applyDiceRoll(state, 'p1', 6);
  state = applyTokenMove(r2.state, 'p1', 0).state;
  const r3 = applyDiceRoll(state, 'p1', 6);
  assert.equal(r3.tripleSixForfeited, true);
  assert.equal(r3.autoPassed, true);
  assert.equal(r3.state.currentTurnIndex, 1);
  assert.equal(r3.state.consecutiveSixes, 0);
});

test('capturing opponent on non-safe square resets opponent to yard and grants bonus turn', () => {
  const state = makeTwoPlayerGame();
  // Red progress 27 -> global track index (0 + 27) % 52 = 27 (non-safe!)
  // Yellow progress 1 -> global track index (26 + 1) % 52 = 27 (non-safe!)
  state.tokens.red[0].progress = 23;
  state.tokens.yellow[0].progress = 1;

  const rolled = applyDiceRoll(state, 'p1', 4);
  const moved = applyTokenMove(rolled.state, 'p1', 0);

  assert.equal(moved.state.tokens.red[0].progress, 27);
  assert.equal(moved.state.tokens.yellow[0].progress, -1);
  assert.equal(moved.move.captured.length, 1);
  assert.equal(moved.move.bonusTurn, true);
  assert.equal(moved.state.currentTurnIndex, 0);
});

test('safe star squares protect opponent tokens from capture', () => {
  const state = makeTwoPlayerGame();
  // Global index 34 is a Star square: Red progress 34, Yellow progress 8
  assert.equal(getGlobalTrackIndex('red', 34), 34);
  assert.equal(getGlobalTrackIndex('yellow', 8), 34);
  state.tokens.red[0].progress = 30;
  state.tokens.yellow[0].progress = 8;

  const rolled = applyDiceRoll(state, 'p1', 4);
  const moved = applyTokenMove(rolled.state, 'p1', 0);

  assert.equal(moved.state.tokens.red[0].progress, 34);
  assert.equal(moved.state.tokens.yellow[0].progress, 8);
  assert.equal(moved.move.captured.length, 0);
  assert.equal(moved.move.bonusTurn, false);
  assert.equal(moved.state.currentTurnIndex, 1);
});

test('exact dice required to finish and finishing all 4 tokens declares winner', () => {
  const state = makeTwoPlayerGame();
  state.tokens.red[0].progress = 56;
  state.tokens.red[1].progress = 56;
  state.tokens.red[2].progress = 56;
  state.tokens.red[3].progress = 53;

  // Overshoot (53 + 5 = 58 > 56) is illegal
  assert.deepEqual(getLegalTokenIds(state, 'red', 5), []);

  // Exact 3 wins the game
  const rolled = applyDiceRoll(state, 'p1', 3);
  const moved = applyTokenMove(rolled.state, 'p1', 3);
  assert.equal(moved.state.tokens.red[3].progress, 56);
  assert.equal(moved.state.phase, 'GAME_OVER');
  assert.equal(moved.state.winnerId, 'p1');
  assert.deepEqual(moved.state.rankings, ['p1', 'p2']);
});

test('Hard AI prioritizes capturing opponent token over passive advance', () => {
  const state = makeTwoPlayerGame();
  state.currentTurnIndex = 1; // Yellow AI
  state.tokens.yellow[0].progress = 2;
  state.tokens.yellow[1].progress = 10;
  // Red at progress 32 -> global 32. Yellow needs progress 6 -> global (26+6)%52 = 32
  state.tokens.red[0].progress = 32;

  const rolled = applyDiceRoll(state, 'p2', 4);
  const chosen = chooseAITokenMove(rolled.state, 'hard');
  assert.equal(chosen, 0);
});

test('skipTurnOnTimeout passes turn without rolling dice', () => {
  const state = makeTwoPlayerGame();
  const next = skipTurnOnTimeout(state, 25, 10000);
  assert.equal(next.currentTurnIndex, 1);
  assert.equal(next.phase, 'WAITING_FOR_ROLL');
  assert.equal(next.diceValue, null);
  assert.equal(next.players[0].rollsCount, 0);
  assert.equal(next.turnNumber, 2);
});

test('getSingleAutoMoveTokenId detects single movable token and records lastRoll', () => {
  const state = makeTwoPlayerGame();
  state.tokens.red[0].progress = 5;
  const rolledOneOption = applyDiceRoll(state, 'p1', 3);
  assert.equal(rolledOneOption.state.lastRoll?.color, 'red');
  assert.equal(rolledOneOption.state.lastRoll?.diceValue, 3);
  assert.equal(getSingleAutoMoveTokenId(rolledOneOption.state), 0);

  // Rolling 6 when yard tokens can also enter requires player choice
  const stateTwoChoices = makeTwoPlayerGame();
  stateTwoChoices.tokens.red[0].progress = 5;
  const rolledSix = applyDiceRoll(stateTwoChoices, 'p1', 6);
  assert.equal(rolledSix.state.legalTokenIds.length, 4);
  assert.equal(getSingleAutoMoveTokenId(rolledSix.state), null);
});
