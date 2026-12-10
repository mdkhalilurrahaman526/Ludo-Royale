import type {
  GameMode,
  LudoGameState,
  MoveEvent,
  PlayerColor,
  PlayerSlot,
  TokenState,
} from './ludoTypes.ts';

export const PLAYER_COLORS: PlayerColor[] = ['red', 'green', 'yellow', 'blue'];

// Standard 52-cell clockwise outer loop (row, col) on 15x15 Ludo board
export const MAIN_TRACK_COORDS: ReadonlyArray<[number, number]> = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], // 0..4 (0 = Red Start)
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], // 5..10 (8 = Star)
  [0, 7], [0, 8], // 11..12
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], // 13..17 (13 = Green Start)
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], // 18..23 (21 = Star)
  [7, 14], [8, 14], // 24..25
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9], // 26..30 (26 = Yellow Start)
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], // 31..36 (34 = Star)
  [14, 7], [14, 6], // 37..38
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6], // 39..43 (39 = Blue Start)
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], // 44..49 (47 = Star)
  [7, 0], [6, 0], // 50..51
];

export const START_TRACK_INDEX: Record<PlayerColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

export const SAFE_TRACK_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);
export const STAR_TRACK_INDICES = new Set<number>([8, 21, 34, 47]);

export const HOME_STRETCH_COORDS: Record<PlayerColor, ReadonlyArray<[number, number]>> = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
};

export const HOME_FINISH_COORDS: Record<PlayerColor, [number, number]> = {
  red: [7, 6.25],
  green: [6.25, 7],
  yellow: [7, 7.75],
  blue: [7.75, 7],
};

export const YARD_SLOT_COORDS: Record<PlayerColor, ReadonlyArray<[number, number]>> = {
  red: [[1.5, 1.5], [1.5, 3.5], [3.5, 1.5], [3.5, 3.5]],
  green: [[1.5, 10.5], [1.5, 12.5], [3.5, 10.5], [3.5, 12.5]],
  yellow: [[10.5, 10.5], [10.5, 12.5], [12.5, 10.5], [12.5, 12.5]],
  blue: [[10.5, 1.5], [10.5, 3.5], [12.5, 1.5], [12.5, 3.5]],
};

export function getColorsForPlayerCount(count: 2 | 3 | 4): PlayerColor[] {
  if (count === 2) return ['blue', 'green'];
  if (count === 3) return ['blue', 'red', 'green'];
  return ['blue', 'red', 'green', 'yellow'];
}

export function getGlobalTrackIndex(color: PlayerColor, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (START_TRACK_INDEX[color] + progress) % 52;
}

export function isSafeSquare(globalIndex: number | null): boolean {
  if (globalIndex === null) return true;
  return SAFE_TRACK_INDICES.has(globalIndex);
}

export function getTokenBoardCoord(token: TokenState): [number, number] {
  if (token.progress < 0) {
    return YARD_SLOT_COORDS[token.color][token.id];
  }
  if (token.progress <= 50) {
    const idx = getGlobalTrackIndex(token.color, token.progress)!;
    return MAIN_TRACK_COORDS[idx];
  }
  if (token.progress <= 55) {
    return HOME_STRETCH_COORDS[token.color][token.progress - 51];
  }
  return HOME_FINISH_COORDS[token.color];
}

export function createInitialTokens(activeColors: PlayerColor[], mode: GameMode): Record<PlayerColor, TokenState[]> {
  const tokens: Record<PlayerColor, TokenState[]> = {
    red: [],
    green: [],
    yellow: [],
    blue: [],
  };

  for (const color of PLAYER_COLORS) {
    if (!activeColors.includes(color)) continue;
    tokens[color] = [0, 1, 2, 3].map((id) => ({
      id,
      color,
      // In Rush mode, token 0 starts deployed on the start square for faster matches
      progress: mode === 'rush' && id === 0 ? 0 : -1,
    }));
  }

  return tokens;
}

export function createGameState(params: {
  matchId: string;
  players: Array<Omit<PlayerSlot, 'finishedRank' | 'captures' | 'rollsCount' | 'sixesCount'>>;
  mode?: GameMode;
  tripleSixForfeit?: boolean;
  turnTimeoutSeconds?: number;
  now?: number;
}): LudoGameState {
  const mode = params.mode ?? 'classic';
  const now = params.now ?? Date.now();
  const activeColors = params.players.map((p) => p.color);
  const timeoutMs = (params.turnTimeoutSeconds ?? 25) * 1000;

  return {
    matchId: params.matchId,
    mode,
    tripleSixForfeit: params.tripleSixForfeit ?? true,
    players: params.players.map((p) => ({
      ...p,
      finishedRank: null,
      captures: 0,
      rollsCount: 0,
      sixesCount: 0,
    })),
    tokens: createInitialTokens(activeColors, mode),
    currentTurnIndex: 0,
    phase: 'WAITING_FOR_ROLL',
    diceValue: null,
    consecutiveSixes: 0,
    legalTokenIds: [],
    winnerId: null,
    rankings: [],
    turnDeadline: now + timeoutMs,
    lastMove: null,
    lastRoll: null,
    turnNumber: 1,
    startedAt: now,
    finishedAt: null,
  };
}

export function getLegalTokenIds(
  state: LudoGameState,
  color: PlayerColor,
  diceValue: number
): number[] {
  if (diceValue < 1 || diceValue > 6) return [];
  const playerTokens = state.tokens[color] ?? [];
  const legal: number[] = [];

  for (const token of playerTokens) {
    if (token.progress === 56) continue;
    if (token.progress === -1) {
      if (diceValue === 6) {
        legal.push(token.id);
      }
    } else if (token.progress + diceValue <= 56) {
      legal.push(token.id);
    }
  }

  return legal;
}

export function cloneGameState(state: LudoGameState): LudoGameState {
  return {
    ...state,
    players: state.players.map((p) => ({ ...p })),
    tokens: {
      red: (state.tokens.red ?? []).map((t) => ({ ...t })),
      green: (state.tokens.green ?? []).map((t) => ({ ...t })),
      yellow: (state.tokens.yellow ?? []).map((t) => ({ ...t })),
      blue: (state.tokens.blue ?? []).map((t) => ({ ...t })),
    },
    legalTokenIds: [...state.legalTokenIds],
    rankings: [...state.rankings],
    lastMove: state.lastMove ? { ...state.lastMove, captured: [...state.lastMove.captured] } : null,
    lastRoll: state.lastRoll ? { ...state.lastRoll } : null,
  };
}

function findNextActivePlayerIndex(state: LudoGameState, fromIndex: number): number {
  const count = state.players.length;
  for (let offset = 1; offset <= count; offset++) {
    const idx = (fromIndex + offset) % count;
    if (state.players[idx].finishedRank === null) {
      return idx;
    }
  }
  return fromIndex;
}

export function applyDiceRoll(
  state: LudoGameState,
  playerId: string,
  diceValue: number,
  turnTimeoutSeconds = 25,
  now = Date.now()
): { state: LudoGameState; autoPassed: boolean; tripleSixForfeited: boolean } {
  if (state.phase !== 'WAITING_FOR_ROLL') {
    throw new Error('Cannot roll dice in current game phase');
  }
  const currentPlayer = state.players[state.currentTurnIndex];
  if (!currentPlayer || currentPlayer.id !== playerId) {
    throw new Error('Not this player turn');
  }
  if (diceValue < 1 || diceValue > 6 || !Number.isInteger(diceValue)) {
    throw new Error('Invalid dice value');
  }

  const next = cloneGameState(state);
  const player = next.players[next.currentTurnIndex];
  player.rollsCount += 1;
  if (diceValue === 6) {
    player.sixesCount += 1;
  }

  const nextSixes = diceValue === 6 ? next.consecutiveSixes + 1 : 0;
  next.diceValue = diceValue;
  next.consecutiveSixes = nextSixes;

  if (next.tripleSixForfeit && nextSixes >= 3) {
    next.consecutiveSixes = 0;
    next.legalTokenIds = [];
    next.phase = 'WAITING_FOR_ROLL';
    next.currentTurnIndex = findNextActivePlayerIndex(next, next.currentTurnIndex);
    next.turnNumber += 1;
    next.turnDeadline = now + turnTimeoutSeconds * 1000;
    next.lastRoll = {
      playerId: player.id,
      color: player.color,
      diceValue,
      autoPassed: true,
      tripleSixForfeited: true,
      timestamp: now,
    };
    return { state: next, autoPassed: true, tripleSixForfeited: true };
  }

  const legal = getLegalTokenIds(next, player.color, diceValue);
  next.legalTokenIds = legal;

  if (legal.length === 0) {
    next.consecutiveSixes = 0;
    next.phase = 'WAITING_FOR_ROLL';
    next.currentTurnIndex = findNextActivePlayerIndex(next, next.currentTurnIndex);
    next.turnNumber += 1;
    next.turnDeadline = now + turnTimeoutSeconds * 1000;
    next.lastRoll = {
      playerId: player.id,
      color: player.color,
      diceValue,
      autoPassed: true,
      tripleSixForfeited: false,
      timestamp: now,
    };
    return { state: next, autoPassed: true, tripleSixForfeited: false };
  }

  next.phase = 'WAITING_FOR_MOVE';
  next.turnDeadline = now + turnTimeoutSeconds * 1000;
  next.lastRoll = {
    playerId: player.id,
    color: player.color,
    diceValue,
    autoPassed: false,
    tripleSixForfeited: false,
    timestamp: now,
  };
  return { state: next, autoPassed: false, tripleSixForfeited: false };
}

export function getSingleAutoMoveTokenId(state: LudoGameState): number | null {
  if (state.phase !== 'WAITING_FOR_MOVE') return null;
  return state.legalTokenIds.length === 1 ? state.legalTokenIds[0] : null;
}

export function skipTurnOnTimeout(
  state: LudoGameState,
  turnTimeoutSeconds = 25,
  now = Date.now()
): LudoGameState {
  if (state.phase === 'GAME_OVER') return state;
  const next = cloneGameState(state);
  next.diceValue = null;
  next.consecutiveSixes = 0;
  next.legalTokenIds = [];
  next.phase = 'WAITING_FOR_ROLL';
  next.currentTurnIndex = findNextActivePlayerIndex(next, next.currentTurnIndex);
  next.turnNumber += 1;
  next.turnDeadline = now + turnTimeoutSeconds * 1000;
  return next;
}

export function applyTokenMove(
  state: LudoGameState,
  playerId: string,
  tokenId: number,
  turnTimeoutSeconds = 25,
  now = Date.now()
): { state: LudoGameState; move: MoveEvent } {
  if (state.phase !== 'WAITING_FOR_MOVE' || state.diceValue === null) {
    throw new Error('Cannot move token in current game phase');
  }
  const currentPlayer = state.players[state.currentTurnIndex];
  if (!currentPlayer || currentPlayer.id !== playerId) {
    throw new Error('Not this player turn');
  }
  if (!state.legalTokenIds.includes(tokenId)) {
    throw new Error('Illegal token move');
  }

  const next = cloneGameState(state);
  const player = next.players[next.currentTurnIndex];
  const token = next.tokens[player.color].find((t) => t.id === tokenId);
  if (!token) {
    throw new Error('Token not found');
  }

  const diceValue = next.diceValue!;
  const fromProgress = token.progress;
  const toProgress = fromProgress === -1 ? 0 : fromProgress + diceValue;
  token.progress = toProgress;

  // Check captures on non-safe outer track squares
  const captured: MoveEvent['captured'] = [];
  if (toProgress >= 0 && toProgress <= 50) {
    const targetGlobal = getGlobalTrackIndex(player.color, toProgress);
    if (targetGlobal !== null && !isSafeSquare(targetGlobal)) {
      for (const otherPlayer of next.players) {
        if (otherPlayer.color === player.color) continue;
        const otherTokens = next.tokens[otherPlayer.color] ?? [];
        for (const otherToken of otherTokens) {
          if (otherToken.progress >= 0 && otherToken.progress <= 50) {
            const otherGlobal = getGlobalTrackIndex(otherPlayer.color, otherToken.progress);
            if (otherGlobal === targetGlobal) {
              otherToken.progress = -1;
              captured.push({
                color: otherPlayer.color,
                tokenId: otherToken.id,
                playerId: otherPlayer.id,
              });
            }
          }
        }
      }
    }
  }

  if (captured.length > 0) {
    player.captures += captured.length;
  }

  const finishedToken = toProgress === 56;
  const playerAllFinished = next.tokens[player.color].every((t) => t.progress === 56);

  if (playerAllFinished && player.finishedRank === null) {
    player.finishedRank = next.rankings.length + 1;
    next.rankings.push(player.id);
    if (!next.winnerId) {
      next.winnerId = player.id;
    }
  }

  // End game once a player finishes 1st (classic fast-finish) or only 1 active player remains
  const activeRemaining = next.players.filter((p) => p.finishedRank === null);
  const gameFinished = next.rankings.length >= 1 && (next.players.length <= 2 || activeRemaining.length <= 1 || next.winnerId !== null);

  // Rank remaining players by total token progress on game end
  if (gameFinished) {
    const remainingSorted = [...activeRemaining].sort((a, b) => {
      const scoreA = next.tokens[a.color].reduce((sum, t) => sum + Math.max(0, t.progress + 1), 0);
      const scoreB = next.tokens[b.color].reduce((sum, t) => sum + Math.max(0, t.progress + 1), 0);
      return scoreB - scoreA;
    });
    for (const rem of remainingSorted) {
      rem.finishedRank = next.rankings.length + 1;
      next.rankings.push(rem.id);
    }
    next.phase = 'GAME_OVER';
    next.legalTokenIds = [];
    next.turnDeadline = null;
    next.finishedAt = now;
  }

  const bonusTurn = !gameFinished && (diceValue === 6 || captured.length > 0 || finishedToken);

  const move: MoveEvent = {
    playerId: player.id,
    color: player.color,
    tokenId,
    fromProgress,
    toProgress,
    diceValue,
    captured,
    finishedToken,
    bonusTurn,
    timestamp: now,
  };
  next.lastMove = move;

  if (!gameFinished) {
    next.diceValue = null;
    next.legalTokenIds = [];
    if (bonusTurn) {
      if (diceValue !== 6) {
        next.consecutiveSixes = 0;
      }
      next.phase = 'WAITING_FOR_ROLL';
      next.turnDeadline = now + turnTimeoutSeconds * 1000;
    } else {
      next.consecutiveSixes = 0;
      next.currentTurnIndex = findNextActivePlayerIndex(next, next.currentTurnIndex);
      next.phase = 'WAITING_FOR_ROLL';
      next.turnNumber += 1;
      next.turnDeadline = now + turnTimeoutSeconds * 1000;
    }
  }

  return { state: next, move };
}

export function getPlayerProgressPercent(state: LudoGameState, color: PlayerColor): number {
  const tokens = state.tokens[color] ?? [];
  if (tokens.length === 0) return 0;
  const total = tokens.reduce((sum, t) => sum + (t.progress < 0 ? 0 : t.progress), 0);
  return Math.round((total / (56 * tokens.length)) * 100);
}
