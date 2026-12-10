export type PlayerColor = 'red' | 'green' | 'yellow' | 'blue';

export type AIDifficulty = 'easy' | 'medium' | 'hard';

export type GamePhase =
  | 'WAITING_FOR_ROLL'
  | 'WAITING_FOR_MOVE'
  | 'GAME_OVER';

export type GameMode = 'classic' | 'rush';

export interface TokenState {
  id: number; // 0..3
  color: PlayerColor;
  progress: number; // -1 = yard, 0..50 = main track, 51..55 = home col, 56 = finished
}

export interface PlayerSlot {
  id: string;
  name: string;
  avatarId: string;
  color: PlayerColor;
  isAI: boolean;
  aiDifficulty?: AIDifficulty;
  isHost?: boolean;
  isReady?: boolean;
  connected?: boolean;
  finishedRank?: number | null; // 1, 2, 3, 4
  captures: number;
  rollsCount: number;
  sixesCount: number;
}

export interface RoomSettings {
  maxPlayers: 2 | 3 | 4;
  mode: GameMode;
  tripleSixForfeit: boolean;
  turnTimeoutSeconds: number;
}

export interface MoveEvent {
  playerId: string;
  color: PlayerColor;
  tokenId: number;
  fromProgress: number;
  toProgress: number;
  diceValue: number;
  captured: Array<{ color: PlayerColor; tokenId: number; playerId: string }>;
  finishedToken: boolean;
  bonusTurn: boolean;
  timestamp: number;
}

export interface RollEvent {
  playerId: string;
  color: PlayerColor;
  diceValue: number;
  autoPassed: boolean;
  tripleSixForfeited: boolean;
  timestamp: number;
}

export interface LudoGameState {
  matchId: string;
  mode: GameMode;
  tripleSixForfeit: boolean;
  players: PlayerSlot[];
  tokens: Record<PlayerColor, TokenState[]>;
  currentTurnIndex: number;
  phase: GamePhase;
  diceValue: number | null;
  consecutiveSixes: number;
  legalTokenIds: number[];
  winnerId: string | null;
  rankings: string[]; // player IDs in placement order
  turnDeadline: number | null;
  lastMove: MoveEvent | null;
  lastRoll?: RollEvent | null;
  turnNumber: number;
  startedAt: number;
  finishedAt: number | null;
}

export interface GuestProfile {
  guestId: string;
  username: string;
  avatarId: string;
  equippedBoardTheme: string;
  equippedDiceSkin: string;
  equippedTokenSkin: string;
  unlockedItems: string[];
  coins: number;
  xp: number;
  level: number;
  onlineStats: {
    wins: number;
    losses: number;
    matches: number;
    captures: number;
  };
  offlineStats: {
    wins: number;
    losses: number;
    matches: number;
    captures: number;
  };
  dailyRewardLastClaim: string | null; // YYYY-MM-DD
  dailyStreak: number;
  achievements: string[];
  missionProgress: Record<string, number>;
  claimedMissions: string[];
  blockedGuestIds: string[];
  matchHistory: MatchSummary[];
}

export interface MatchSummary {
  matchId: string;
  kind: 'online' | 'offline';
  mode: GameMode;
  playerCount: number;
  placement: number;
  won: boolean;
  captures: number;
  xpEarned: number;
  coinsEarned: number;
  playedAt: number;
}

export interface ChatReaction {
  id: string;
  senderId: string;
  senderName: string;
  color: PlayerColor;
  type: 'quick' | 'emoji';
  text: string;
  timestamp: number;
}

export interface RoomState {
  code: string;
  hostId: string;
  status: 'LOBBY' | 'PLAYING' | 'FINISHED';
  settings: RoomSettings;
  players: Array<{
    id: string;
    name: string;
    avatarId: string;
    color: PlayerColor;
    isHost: boolean;
    isReady: boolean;
    connected: boolean;
    joinedAt: number;
  }>;
  game: LudoGameState | null;
  chat: ChatReaction[];
  createdAt: number;
  expiresAt: number;
}
