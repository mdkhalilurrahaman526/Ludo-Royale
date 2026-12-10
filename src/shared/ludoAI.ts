import { getGlobalTrackIndex, isSafeSquare } from './ludoEngine.ts';
import type { AIDifficulty, LudoGameState, PlayerColor } from './ludoTypes.ts';

function evaluateDestinationThreat(
  state: LudoGameState,
  color: PlayerColor,
  toProgress: number
): number {
  if (toProgress < 0 || toProgress > 50) return 0; // Home stretch is completely safe
  const targetGlobal = getGlobalTrackIndex(color, toProgress);
  if (targetGlobal === null || isSafeSquare(targetGlobal)) return 0;

  let danger = 0;
  for (const player of state.players) {
    if (player.color === color) continue;
    for (const opp of state.tokens[player.color] ?? []) {
      if (opp.progress < 0 || opp.progress > 50) continue;
      const oppGlobal = getGlobalTrackIndex(player.color, opp.progress);
      if (oppGlobal === null) continue;
      const dist = (targetGlobal - oppGlobal + 52) % 52;
      if (dist >= 1 && dist <= 6) {
        danger += 1;
      }
    }
  }
  return danger;
}

function wouldCaptureAt(
  state: LudoGameState,
  color: PlayerColor,
  toProgress: number
): number {
  if (toProgress < 0 || toProgress > 50) return 0;
  const targetGlobal = getGlobalTrackIndex(color, toProgress);
  if (targetGlobal === null || isSafeSquare(targetGlobal)) return 0;

  let captures = 0;
  for (const player of state.players) {
    if (player.color === color) continue;
    for (const opp of state.tokens[player.color] ?? []) {
      if (opp.progress >= 0 && opp.progress <= 50) {
        if (getGlobalTrackIndex(player.color, opp.progress) === targetGlobal) {
          captures += 1;
        }
      }
    }
  }
  return captures;
}

export function chooseAITokenMove(
  state: LudoGameState,
  difficulty: AIDifficulty = 'medium'
): number {
  const player = state.players[state.currentTurnIndex];
  const legal = state.legalTokenIds;
  if (legal.length === 0) {
    throw new Error('No legal moves for AI');
  }
  if (legal.length === 1) return legal[0];

  if (difficulty === 'easy') {
    const idx = Math.floor(Math.random() * legal.length);
    return legal[idx];
  }

  const dice = state.diceValue ?? 1;
  const tokens = state.tokens[player.color];

  let bestTokenId = legal[0];
  let bestScore = -Infinity;

  for (const tokenId of legal) {
    const token = tokens.find((t) => t.id === tokenId)!;
    const fromProgress = token.progress;
    const toProgress = fromProgress === -1 ? 0 : fromProgress + dice;

    let score = 0;

    // Capturing opponent token
    const captures = wouldCaptureAt(state, player.color, toProgress);
    if (captures > 0) {
      score += difficulty === 'hard' ? 140 * captures : 95 * captures;
    }

    // Reaching final home
    if (toProgress === 56) {
      score += 130;
    }

    // Entering home column (safe zone)
    if (fromProgress <= 50 && toProgress >= 51) {
      score += 85;
    }

    // Deploying token from yard on 6
    if (fromProgress === -1 && toProgress === 0) {
      score += difficulty === 'hard' ? 75 : 60;
    }

    // Landing on a safe star/start square
    const destGlobal = getGlobalTrackIndex(player.color, toProgress);
    if (destGlobal !== null && isSafeSquare(destGlobal)) {
      score += 40;
    }

    if (difficulty === 'hard') {
      const currentThreat = evaluateDestinationThreat(state, player.color, fromProgress);
      const nextThreat = evaluateDestinationThreat(state, player.color, toProgress);
      // Escaping danger is good, moving into danger is penalized
      score += currentThreat * 32;
      score -= nextThreat * 42;
      // Prefer advancing lead token safely
      score += toProgress * 0.45;
    } else {
      score += toProgress * 0.25 + Math.random() * 8;
    }

    if (score > bestScore) {
      bestScore = score;
      bestTokenId = tokenId;
    }
  }

  return bestTokenId;
}
