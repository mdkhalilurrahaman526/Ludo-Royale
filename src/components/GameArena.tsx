import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Crown, Gauge, RotateCcw, Sparkles, X } from 'lucide-react';
import type { GameSpeed } from '../client/localStore.ts';
import { soundEngine, type MusicTheme } from '../client/soundEngine.ts';
import { getGlobalTrackIndex, START_TRACK_INDEX } from '../shared/ludoEngine.ts';
import type { LudoGameState, PlayerColor } from '../shared/ludoTypes.ts';
import { AvatarBadge } from './AvatarBadge.tsx';
import { DiceView } from './DiceView.tsx';
import { LudoBoard, TeardropTokenIcon } from './LudoBoard.tsx';
import {
  HomeIcon,
  MenuIcon,
  MusicIcon,
  SoundIcon,
  VictoryTrophyIcon,
} from './RoyaleIcons.tsx';

interface GameArenaProps {
  modeLabel: string;
  game: LudoGameState;
  localPlayerIds: string[];
  isOnline: boolean;
  sfxEnabled: boolean;
  musicEnabled: boolean;
  musicTheme: MusicTheme;
  gameSpeed: GameSpeed;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  onCycleMusicTheme: () => void;
  onToggleSpeed: () => void;
  onRollDice: () => void;
  onMoveToken: (tokenId: number) => void;
  onPlayAgain?: () => void;
  onLeave: () => void;
}

const POD_TRAY_BORDER: Record<PlayerColor, string> = {
  red: 'border-red-300/80',
  green: 'border-emerald-300/80',
  yellow: 'border-amber-300/80',
  blue: 'border-sky-300/80',
};

export function GameArena({
  modeLabel,
  game,
  localPlayerIds,
  isOnline,
  sfxEnabled,
  musicEnabled,
  musicTheme,
  gameSpeed,
  onToggleSfx,
  onToggleMusic,
  onCycleMusicTheme,
  onToggleSpeed,
  onRollDice,
  onMoveToken,
  onPlayAgain,
  onLeave,
}: GameArenaProps) {
  const [rollingColor, setRollingColor] = useState<PlayerColor | null>(null);
  const [lastDiceByColor, setLastDiceByColor] = useState<Partial<Record<PlayerColor, number>>>({});
  const [isHopping, setIsHopping] = useState(false);
  const [tokenProgressOverrides, setTokenProgressOverrides] = useState<Record<string, number>>({});
  const [showVictoryOverlay, setShowVictoryOverlay] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(25);

  const prevMoveTs = useRef<number | null>(null);
  const prevRollTs = useRef<number | null>(null);
  const prevMatchId = useRef<string>(game.matchId);
  const prevRollMatchId = useRef<string>(game.matchId);
  const hopTimersRef = useRef<number[]>([]);
  const rollTimerRef = useRef<number | null>(null);
  const victoryTimersRef = useRef<number[]>([]);
  const prevVictoryFired = useRef(false);

  // Slower, smoother pacing so token hops are easy to follow
  const hopStepMs = gameSpeed === 'fast' ? 115 : 220;
  const rollAnimMs = gameSpeed === 'fast' ? 220 : 420;

  const currentPlayer = game.players[game.currentTurnIndex];
  const isMyTurn = Boolean(
    currentPlayer && localPlayerIds.includes(currentPlayer.id) && !currentPlayer.isAI
  );
  const canRoll =
    isMyTurn &&
    game.phase === 'WAITING_FOR_ROLL' &&
    !isHopping &&
    rollingColor === null &&
    !showMenu &&
    !confirmExit;

  // Only prompt manual choice when player actually has multiple legal tokens to choose between
  const hasMultipleChoice = game.legalTokenIds.length > 1;
  const canMoveColor =
    isMyTurn && game.phase === 'WAITING_FOR_MOVE' && !isHopping && hasMultipleChoice
      ? currentPlayer.color
      : null;

  const clearHopTimers = () => {
    for (const id of hopTimersRef.current) {
      window.clearTimeout(id);
    }
    hopTimersRef.current = [];
  };

  const clearVictoryTimers = () => {
    for (const id of victoryTimersRef.current) {
      window.clearTimeout(id);
    }
    victoryTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearHopTimers();
      clearVictoryTimers();
      if (rollTimerRef.current !== null) {
        window.clearTimeout(rollTimerRef.current);
      }
    };
  }, []);

  // Track dedicated dice rolls per player (including AI & remote players)
  useEffect(() => {
    if (game.matchId !== prevRollMatchId.current) {
      prevRollMatchId.current = game.matchId;
      setLastDiceByColor({});
      setRollingColor(null);
      prevRollTs.current = game.lastRoll?.timestamp ?? null;
      return;
    }

    const roll = game.lastRoll;
    if (!roll || roll.timestamp === prevRollTs.current) return;
    prevRollTs.current = roll.timestamp;

    setLastDiceByColor((prev) => ({ ...prev, [roll.color]: roll.diceValue }));
    setRollingColor(roll.color);
    if (rollTimerRef.current !== null) {
      window.clearTimeout(rollTimerRef.current);
    }
    rollTimerRef.current = window.setTimeout(() => setRollingColor(null), rollAnimMs);

    const rollerSlot = game.players.find((p) => p.id === roll.playerId);
    const isLocalHumanRoll = Boolean(rollerSlot && !rollerSlot.isAI && localPlayerIds.includes(rollerSlot.id));
    if (!isLocalHumanRoll) {
      soundEngine.playDiceRoll();
    }

    const outcomeTimer = window.setTimeout(() => {
      if (roll.diceValue === 6) {
        soundEngine.playDiceSix();
      } else if (roll.autoPassed) {
        soundEngine.playTurnPass();
      }
    }, Math.max(120, rollAnimMs - 60));

    return () => window.clearTimeout(outcomeTimer);
  }, [game.matchId, game.lastRoll, game.players, localPlayerIds, rollAnimMs]);

  useLayoutEffect(() => {
    if (game.matchId !== prevMatchId.current || !game.lastMove) {
      prevMatchId.current = game.matchId;
      prevMoveTs.current = game.lastMove?.timestamp ?? null;
      clearHopTimers();
      setTokenProgressOverrides({});
      setIsHopping(false);
      return;
    }

    const move = game.lastMove;
    if (move.timestamp === prevMoveTs.current) return;
    prevMoveTs.current = move.timestamp;
    clearHopTimers();

    const key = `${move.color}-${move.tokenId}`;
    const steps = move.toProgress - move.fromProgress;

    // Hold any captured victim tokens on their track square until the attacker lands
    const victimHold: Record<string, number> = {};
    if (move.captured.length > 0 && move.toProgress <= 50) {
      const targetGlobal = getGlobalTrackIndex(move.color, move.toProgress);
      if (targetGlobal !== null) {
        for (const cap of move.captured) {
          const oppProgress = (targetGlobal - START_TRACK_INDEX[cap.color] + 52) % 52;
          victimHold[`${cap.color}-${cap.tokenId}`] = oppProgress;
        }
      }
    }

    if (move.fromProgress >= 0 && steps > 1) {
      setIsHopping(true);
      setTokenProgressOverrides({ ...victimHold, [key]: move.fromProgress });

      for (let i = 1; i <= steps; i++) {
        const nextProgress = move.fromProgress + i;
        const delay = i === 1 ? 24 : 24 + (i - 1) * hopStepMs;
        const timerId = window.setTimeout(() => {
          setTokenProgressOverrides({ ...victimHold, [key]: nextProgress });
          if (i < steps || (move.captured.length === 0 && !move.finishedToken)) {
            soundEngine.playTokenMove();
          }
        }, delay);
        hopTimersRef.current.push(timerId);
      }

      const finishDelay = 24 + steps * hopStepMs;
      const doneId = window.setTimeout(() => {
        setTokenProgressOverrides({});
        setIsHopping(false);
        if (move.captured.length > 0) {
          soundEngine.playCapture();
        } else if (move.finishedToken) {
          soundEngine.playTokenHome();
        }
      }, finishDelay);
      hopTimersRef.current.push(doneId);
    } else {
      setTokenProgressOverrides({});
      setIsHopping(false);
      if (move.captured.length > 0) {
        soundEngine.playCapture();
      } else if (move.finishedToken) {
        soundEngine.playTokenHome();
      } else if (move.fromProgress === -1) {
        soundEngine.playTokenDeploy();
      } else {
        soundEngine.playTokenMove();
      }
    }
  }, [game.matchId, game.lastMove, hopStepMs]);

  // Trigger multi-wave Win Animation after final token hop finishes
  useEffect(() => {
    if (game.phase !== 'GAME_OVER') {
      prevVictoryFired.current = false;
      clearVictoryTimers();
      setShowVictoryOverlay(false);
      return;
    }

    if (isHopping || prevVictoryFired.current) return;

    prevVictoryFired.current = true;
    const revealTimer = window.setTimeout(() => {
      setShowVictoryOverlay(true);
      soundEngine.playVictory();

      const royalPalette = ['#facc15', '#38bdf8', '#ef4444', '#22c55e', '#ffffff'];
      confetti({
        particleCount: 85,
        spread: 70,
        origin: { y: 0.58 },
        colors: royalPalette,
      });

      const leftBurst = window.setTimeout(() => {
        confetti({
          particleCount: 55,
          angle: 60,
          spread: 55,
          origin: { x: 0.1, y: 0.72 },
          colors: royalPalette,
        });
      }, 360);

      const rightBurst = window.setTimeout(() => {
        confetti({
          particleCount: 55,
          angle: 120,
          spread: 55,
          origin: { x: 0.9, y: 0.72 },
          colors: royalPalette,
        });
      }, 720);

      const crownShower = window.setTimeout(() => {
        confetti({
          particleCount: 70,
          spread: 100,
          startVelocity: 28,
          origin: { x: 0.5, y: 0.25 },
          colors: royalPalette,
        });
      }, 1150);

      victoryTimersRef.current.push(leftBurst, rightBurst, crownShower);
    }, 320);

    victoryTimersRef.current.push(revealTimer);
  }, [game.phase, isHopping]);

  useEffect(() => {
    if (!isOnline || !game.turnDeadline || game.phase === 'GAME_OVER') return;
    const update = () => {
      setSecondsLeft(Math.max(0, Math.ceil((game.turnDeadline! - Date.now()) / 1000)));
    };
    update();
    const id = window.setInterval(update, 400);
    return () => clearInterval(id);
  }, [isOnline, game.turnDeadline, game.phase]);

  const handleRollClick = () => {
    if (!canRoll || !currentPlayer) return;
    setRollingColor(currentPlayer.color);
    soundEngine.playDiceRoll();
    onRollDice();
    if (rollTimerRef.current !== null) {
      window.clearTimeout(rollTimerRef.current);
    }
    rollTimerRef.current = window.setTimeout(() => setRollingColor(null), rollAnimMs);
  };

  const renderCornerPod = (color: PlayerColor, align: 'left' | 'right', tokenFirst: boolean) => {
    const player = game.players.find((p) => p.color === color);
    if (!player) {
      return <div className="h-[66px]" aria-hidden="true" />;
    }

    const isTurn = game.phase !== 'GAME_OVER' && currentPlayer?.color === color;
    const isPodRolling = rollingColor === color;
    const showRollPrompt = isTurn && game.phase === 'WAITING_FOR_ROLL' && canRoll;

    // Active turn in WAITING_FOR_ROLL displays ready-to-tap 3D dice; WAITING_FOR_MOVE shows rolled number;
    // non-turn playing players always show their own dedicated dice (their last roll or resting 3D dice).
    const podDiceValue = isTurn
      ? game.phase === 'WAITING_FOR_MOVE'
        ? game.diceValue
        : null
      : lastDiceByColor[color] ?? null;

    const tokenSlot = (
      <div className="w-10 h-12 flex flex-col items-center justify-center shrink-0">
        <div className="w-7 h-8">
          <TeardropTokenIcon color={color} />
        </div>
        {isOnline && (
          <span className="h-3 leading-3 text-[9px] font-bold text-blue-100 tabular-nums">
            {isTurn ? `${secondsLeft}s` : player.connected === false ? 'OFF' : ''}
          </span>
        )}
      </div>
    );

    const diceTray = (
      <div
        className={`w-[52px] h-[52px] shrink-0 rounded-xl border-2 flex items-center justify-center transition-colors ${
          isTurn
            ? 'border-amber-300 bg-gradient-to-b from-rose-100 to-rose-200 shadow-inner'
            : `${POD_TRAY_BORDER[color]} bg-gradient-to-b from-slate-100/80 to-blue-100/80`
        }`}
      >
        <DiceView
          value={podDiceValue}
          rolling={isPodRolling}
          canRoll={isTurn && canRoll}
          isActiveTurn={isTurn}
          activeColor={color}
          size="sm"
          speed={gameSpeed}
          onRoll={handleRollClick}
        />
      </div>
    );

    return (
      <div
        className={`h-[66px] flex items-center gap-1.5 ${
          align === 'right' ? 'justify-end' : 'justify-start'
        }`}
      >
        {align === 'right' && (
          <span
            className={`w-5 shrink-0 text-center text-amber-400 text-xl font-black select-none transition-opacity duration-150 ${
              showRollPrompt ? 'opacity-100 animate-pulse' : 'opacity-0 pointer-events-none'
            }`}
            aria-hidden="true"
          >
            ▶
          </span>
        )}
        <div
          className={`h-[66px] inline-flex items-center gap-1.5 px-1.5 rounded-2xl border-2 shadow-lg transition-colors ${
            isTurn
              ? 'border-amber-300 bg-gradient-to-b from-sky-500 to-blue-800 ring-2 ring-amber-300/60'
              : 'border-amber-400/75 bg-gradient-to-b from-blue-600/90 to-blue-900/90'
          }`}
        >
          {tokenFirst ? (
            <>
              {tokenSlot}
              {diceTray}
            </>
          ) : (
            <>
              {diceTray}
              {tokenSlot}
            </>
          )}
        </div>
        {align === 'left' && (
          <span
            className={`w-5 shrink-0 text-center text-amber-400 text-xl font-black select-none transition-opacity duration-150 ${
              showRollPrompt ? 'opacity-100 animate-pulse' : 'opacity-0 pointer-events-none'
            }`}
            aria-hidden="true"
          >
            ◀
          </span>
        )}
      </div>
    );
  };

  const winnerSlot = game.players.find((p) => p.id === game.winnerId);

  return (
    <div className="min-h-screen royal-play-bg text-white flex flex-col justify-between relative overflow-hidden">
      {/* Subtle Top Mode & Turn Readout (Fixed Height to Prevent Layout Shift) */}
      <div className="max-w-[540px] w-full mx-auto px-3 pt-2.5 h-9 flex items-center justify-between gap-2 text-xs text-blue-100">
        <span className="font-extrabold tracking-wide text-amber-300 shrink-0">{modeLabel}</span>
        <span className="font-semibold truncate text-right">
          {game.phase === 'GAME_OVER'
            ? 'Match Complete'
            : currentPlayer.isAI
            ? `${currentPlayer.name} thinking...`
            : game.phase === 'WAITING_FOR_ROLL'
            ? `${currentPlayer.name}: Tap dice`
            : game.legalTokenIds.length === 1
            ? `${currentPlayer.name}: Moving token (${game.diceValue})...`
            : `${currentPlayer.name}: Choose token (${game.diceValue})`}
        </span>
      </div>

      {/* Main Centered Play Section Matching Reference Screenshot */}
      <main className="flex-1 flex flex-col items-center justify-center px-2 sm:px-4 py-1">
        <div className="w-full max-w-[540px] space-y-1.5">
          {/* Top Corner Pods: Red (Top-Left) & Green (Top-Right) */}
          <div className="grid grid-cols-2 gap-2 items-end px-1">
            {renderCornerPod('red', 'left', true)}
            {renderCornerPod('green', 'right', false)}
          </div>

          {/* Traditional Ludo Board */}
          <LudoBoard
            game={game}
            canInteractColor={canMoveColor}
            tokenProgressOverrides={tokenProgressOverrides}
            speed={gameSpeed}
            onTokenClick={(tokenId) => {
              if (!hasMultipleChoice) return;
              soundEngine.playTokenTap();
              onMoveToken(tokenId);
            }}
          />

          {/* Bottom Corner Pods: Blue (Bottom-Left) & Yellow (Bottom-Right) */}
          <div className="grid grid-cols-2 gap-2 items-start px-1">
            {renderCornerPod('blue', 'left', true)}
            {renderCornerPod('yellow', 'right', false)}
          </div>
        </div>
      </main>

      {/* Bottom Bar: Menu Left & Music/Sound Toggles Right */}
      <div className="max-w-[540px] w-full mx-auto px-4 pb-4 h-[60px] flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setShowMenu(true);
          }}
          aria-label="Open Game Menu"
          className="w-11 h-11 rounded-full border-2 border-amber-300 bg-gradient-to-b from-sky-500 to-blue-800 text-amber-300 flex items-center justify-center shadow-lg hover:brightness-110 active:scale-95 transition-all cursor-pointer"
        >
          <MenuIcon className="w-6 h-6" />
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleMusic();
            }}
            aria-label={musicEnabled ? 'Mute background music' : 'Play background music'}
            className="relative w-11 h-11 rounded-full border-2 border-amber-400/80 bg-blue-900/90 flex items-center justify-center shadow-md cursor-pointer p-1.5 hover:brightness-110 active:scale-95 transition-all"
          >
            <MusicIcon
              className={`w-full h-full transition-opacity ${
                musicEnabled ? 'opacity-100' : 'opacity-40 grayscale'
              }`}
            />
            {!musicEnabled && (
              <span className="absolute w-7 h-0.5 bg-red-500 rotate-45 rounded-full pointer-events-none" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleSfx();
            }}
            aria-label={sfxEnabled ? 'Mute sound' : 'Unmute sound'}
            className="relative w-11 h-11 rounded-full border-2 border-amber-400/80 bg-blue-900/90 flex items-center justify-center shadow-md cursor-pointer p-1.5 hover:brightness-110 active:scale-95 transition-all"
          >
            <SoundIcon
              muted={!sfxEnabled}
              className={`w-full h-full transition-opacity ${
                sfxEnabled ? 'opacity-100' : 'opacity-40 grayscale'
              }`}
            />
            {!sfxEnabled && (
              <span className="absolute w-7 h-0.5 bg-red-500 rotate-45 rounded-full pointer-events-none" />
            )}
          </button>
        </div>
      </div>

      {/* Game Menu Modal */}
      {showMenu && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-blue-900 to-blue-950 p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-amber-300">Game Menu</h3>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setShowMenu(false);
                }}
                className="p-1.5 rounded-lg text-blue-200 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onToggleSpeed();
              }}
              className="w-full h-11 px-3.5 rounded-xl border border-amber-400/60 bg-blue-800/90 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-between cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Gauge size={16} className="text-amber-300" />
                <span>Game Speed</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-extrabold text-xs">
                {gameSpeed === 'fast' ? 'Fast (2x)' : 'Normal (1x)'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onCycleMusicTheme();
              }}
              className="w-full h-11 px-3.5 rounded-xl border border-amber-400/60 bg-blue-800/90 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-between cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <MusicIcon className="w-4 h-4" />
                <span>Music Melody</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-blue-950 text-amber-300 font-bold text-xs">
                {musicTheme === 'starlight'
                  ? 'Starlight'
                  : musicTheme === 'zen_breeze'
                  ? 'Zen Breeze'
                  : 'Royal Lounge'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowMenu(false);
              }}
              className="w-full h-11 rounded-xl border-2 border-amber-300 bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 font-extrabold text-sm cursor-pointer"
            >
              Resume Match
            </button>
            {onPlayAgain && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setShowMenu(false);
                  onPlayAgain();
                }}
                className="w-full h-11 rounded-xl border border-amber-400/60 bg-blue-800 hover:bg-blue-700 text-white font-bold text-sm cursor-pointer"
              >
                Restart Match
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowMenu(false);
                setConfirmExit(true);
              }}
              className="w-full h-11 rounded-xl border border-red-400/60 bg-red-600/85 hover:bg-red-600 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <HomeIcon className="w-5 h-5" />
              <span>Exit to Home</span>
            </button>
          </div>
        </div>
      )}

      {/* Exit Confirmation Dialog */}
      {confirmExit && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-blue-900 to-blue-950 p-6 shadow-2xl space-y-4 text-center">
            <h3 className="text-lg font-extrabold text-white">Exit Match?</h3>
            <p className="text-xs text-blue-200">
              Leaving now will end your participation in the current match.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setConfirmExit(false);
                }}
                className="h-10 rounded-xl bg-blue-800 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onLeave();
                }}
                className="h-10 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer"
              >
                Confirm Exit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Animated Victory Celebration Modal */}
      {game.phase === 'GAME_OVER' && showVictoryOverlay && (
        <div className="fixed inset-0 z-50 bg-black/78 backdrop-blur-sm flex items-center justify-center p-4 overflow-hidden">
          <div className="animate-win-modal relative w-full max-w-sm rounded-3xl border-2 border-amber-300 bg-gradient-to-b from-blue-800 via-blue-950 to-slate-950 p-6 shadow-[0_0_50px_rgba(250,204,21,0.35)] space-y-5 text-center overflow-hidden">
            {/* Rotating Golden Sunburst Behind Trophy */}
            <div className="relative h-32 flex items-center justify-center">
              <div
                aria-hidden="true"
                className="animate-win-sunburst pointer-events-none absolute w-48 h-48 rounded-full opacity-35"
                style={{
                  background:
                    'repeating-conic-gradient(from 0deg, rgba(250,204,21,0.55) 0deg 14deg, transparent 14deg 30deg)',
                  maskImage: 'radial-gradient(circle, black 35%, transparent 72%)',
                  WebkitMaskImage: 'radial-gradient(circle, black 35%, transparent 72%)',
                }}
              />
              <Sparkles
                size={18}
                className="animate-win-sparkle absolute left-10 top-4 text-amber-200 pointer-events-none"
              />
              <Sparkles
                size={16}
                style={{ animationDelay: '0.7s' }}
                className="animate-win-sparkle absolute right-10 bottom-4 text-amber-300 pointer-events-none"
              />
              <div className="animate-win-trophy relative w-28 h-28 flex items-center justify-center">
                <VictoryTrophyIcon className="w-full h-full drop-shadow-[0_8px_18px_rgba(250,204,21,0.6)]" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[11px] font-extrabold tracking-widest uppercase">
                <Crown size={13} className="text-amber-300" />
                <span>Champion</span>
              </div>
              <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500">
                Victory!
              </h2>
              <p className="text-sm font-semibold text-blue-100">
                {winnerSlot?.name ?? 'Winner'} wins the match!
              </p>
            </div>

            <div className="space-y-2 text-left">
              {game.rankings.map((pid, idx) => {
                const p = game.players.find((slot) => slot.id === pid);
                if (!p) return null;
                const isWinner = idx === 0;
                return (
                  <div
                    key={pid}
                    className={`px-3 py-2.5 rounded-xl border flex items-center justify-between transition-all ${
                      isWinner
                        ? 'bg-gradient-to-r from-amber-400/25 via-amber-300/15 to-blue-900/80 border-amber-300 shadow-[0_0_16px_rgba(250,204,21,0.2)]'
                        : 'bg-blue-900/65 border-amber-400/25'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`font-mono font-extrabold tabular-nums ${
                          isWinner ? 'text-amber-300' : 'text-blue-200'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <AvatarBadge avatarId={p.avatarId} name={p.name} size="sm" />
                      <div className="w-4 h-5 shrink-0">
                        <TeardropTokenIcon color={p.color} />
                      </div>
                      <span className="text-sm font-bold text-white truncate">{p.name}</span>
                    </div>
                    <span className="text-xs text-blue-200 tabular-nums shrink-0">
                      {p.captures} captures
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-3 pt-1">
              {onPlayAgain && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onPlayAgain();
                  }}
                  className="flex-1 h-11 rounded-xl border-2 border-amber-300 bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 font-extrabold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-lg hover:brightness-105 active:scale-95 transition-transform"
                >
                  <RotateCcw size={15} />
                  <span>Play Again</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onLeave();
                }}
                className="flex-1 h-11 rounded-xl border border-amber-400/50 bg-blue-800 hover:bg-blue-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
              >
                <HomeIcon className="w-5 h-5" />
                <span>Home</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
