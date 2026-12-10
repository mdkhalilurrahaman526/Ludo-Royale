import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Gauge, List, RotateCcw, X } from 'lucide-react';
import type { GameSpeed } from '../client/localStore.ts';
import { soundEngine } from '../client/soundEngine.ts';
import { GAME_ASSETS } from '../shared/gameAssets.ts';
import type { LudoGameState, PlayerColor } from '../shared/ludoTypes.ts';
import { AvatarBadge } from './AvatarBadge.tsx';
import { DiceView } from './DiceView.tsx';
import { LudoBoard, TeardropTokenIcon } from './LudoBoard.tsx';

interface GameArenaProps {
  modeLabel: string;
  game: LudoGameState;
  localPlayerIds: string[];
  isOnline: boolean;
  sfxEnabled: boolean;
  gameSpeed: GameSpeed;
  onToggleSfx: () => void;
  onToggleSpeed: () => void;
  onRollDice: () => void;
  onMoveToken: (tokenId: number) => void;
  onPlayAgain?: () => void;
  onLeave: () => void;
}

export function GameArena({
  modeLabel,
  game,
  localPlayerIds,
  isOnline,
  sfxEnabled,
  gameSpeed,
  onToggleSfx,
  onToggleSpeed,
  onRollDice,
  onMoveToken,
  onPlayAgain,
  onLeave,
}: GameArenaProps) {
  const [rolling, setRolling] = useState(false);
  const [isHopping, setIsHopping] = useState(false);
  const [tokenProgressOverrides, setTokenProgressOverrides] = useState<Record<string, number>>({});
  const [showMenu, setShowMenu] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(25);

  const prevMoveTs = useRef<number | null>(null);
  const prevMatchId = useRef<string>(game.matchId);
  const hopTimersRef = useRef<number[]>([]);
  const rollTimerRef = useRef<number | null>(null);
  const prevVictoryFired = useRef(false);

  const hopStepMs = gameSpeed === 'fast' ? 48 : 90;
  const rollAnimMs = gameSpeed === 'fast' ? 140 : 260;

  const currentPlayer = game.players[game.currentTurnIndex];
  const isMyTurn = Boolean(
    currentPlayer && localPlayerIds.includes(currentPlayer.id) && !currentPlayer.isAI
  );
  const canRoll =
    isMyTurn &&
    game.phase === 'WAITING_FOR_ROLL' &&
    !isHopping &&
    !rolling &&
    !showMenu &&
    !confirmExit;
  const canMoveColor =
    isMyTurn && game.phase === 'WAITING_FOR_MOVE' && !isHopping ? currentPlayer.color : null;

  const clearHopTimers = () => {
    for (const id of hopTimersRef.current) {
      window.clearTimeout(id);
    }
    hopTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearHopTimers();
      if (rollTimerRef.current !== null) {
        window.clearTimeout(rollTimerRef.current);
      }
    };
  }, []);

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

    if (move.fromProgress >= 0 && steps > 1) {
      setIsHopping(true);
      setTokenProgressOverrides({ [key]: move.fromProgress });

      for (let i = 1; i <= steps; i++) {
        const nextProgress = move.fromProgress + i;
        const delay = i === 1 ? 16 : 16 + (i - 1) * hopStepMs;
        const timerId = window.setTimeout(() => {
          setTokenProgressOverrides({ [key]: nextProgress });
          if (i < steps || move.captured.length === 0) {
            soundEngine.playTokenMove();
          }
        }, delay);
        hopTimersRef.current.push(timerId);
      }

      const finishDelay = 16 + steps * hopStepMs;
      const doneId = window.setTimeout(() => {
        setTokenProgressOverrides({});
        setIsHopping(false);
        if (move.captured.length > 0) {
          soundEngine.playCapture();
        }
      }, finishDelay);
      hopTimersRef.current.push(doneId);
    } else {
      setTokenProgressOverrides({});
      setIsHopping(false);
      if (move.captured.length > 0) {
        soundEngine.playCapture();
      } else {
        soundEngine.playTokenMove();
      }
    }
  }, [game.matchId, game.lastMove, hopStepMs]);

  useEffect(() => {
    if (game.phase === 'GAME_OVER' && !prevVictoryFired.current) {
      prevVictoryFired.current = true;
      soundEngine.playVictory();
      confetti({ particleCount: 95, spread: 75, origin: { y: 0.6 } });
    } else if (game.phase !== 'GAME_OVER') {
      prevVictoryFired.current = false;
    }
  }, [game.phase]);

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
    if (!canRoll) return;
    setRolling(true);
    soundEngine.playDiceRoll();
    onRollDice();
    if (rollTimerRef.current !== null) {
      window.clearTimeout(rollTimerRef.current);
    }
    rollTimerRef.current = window.setTimeout(() => setRolling(false), rollAnimMs);
  };

  const renderCornerPod = (color: PlayerColor, align: 'left' | 'right', tokenFirst: boolean) => {
    const player = game.players.find((p) => p.color === color);
    if (!player) {
      return <div className="h-[66px]" aria-hidden="true" />;
    }

    const isTurn = game.phase !== 'GAME_OVER' && currentPlayer?.color === color;
    const showRollPrompt = isTurn && game.phase === 'WAITING_FOR_ROLL' && canRoll;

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
            : 'border-amber-200/70 bg-gradient-to-b from-rose-100/75 to-rose-200/70 opacity-80'
        }`}
      >
        {isTurn && (
          <DiceView
            value={game.diceValue}
            rolling={rolling}
            canRoll={canRoll}
            activeColor={color}
            size="sm"
            speed={gameSpeed}
            onRoll={handleRollClick}
          />
        )}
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
            : `${currentPlayer.name}: Move token (${game.diceValue})`}
        </span>
      </div>

      {/* Main Centered Play Section Matching Reference Screenshot */}
      <main className="flex-1 flex flex-col items-center justify-center px-2 sm:px-4 py-1">
        <div className="w-full max-w-[540px] space-y-1">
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
              soundEngine.playClick();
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

      {/* Bottom-Left Circular Menu Button Matching Screenshot */}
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
          <List size={20} />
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
          <img
            src={GAME_ASSETS.icons.sound}
            alt="Sound"
            className={`w-full h-full object-contain transition-opacity ${
              sfxEnabled ? 'opacity-100' : 'opacity-40 grayscale'
            }`}
          />
          {!sfxEnabled && (
            <span className="absolute w-7 h-0.5 bg-red-500 rotate-45 rounded-full pointer-events-none" />
          )}
        </button>
      </div>

      {/* Game Menu Modal */}
      {showMenu && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-blue-900 to-blue-950 p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-amber-300">Game Menu</h3>
              <button
                type="button"
                onClick={() => setShowMenu(false)}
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
              onClick={() => setShowMenu(false)}
              className="w-full h-11 rounded-xl border-2 border-amber-300 bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 font-extrabold text-sm cursor-pointer"
            >
              Resume Match
            </button>
            {onPlayAgain && (
              <button
                type="button"
                onClick={() => {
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
                setShowMenu(false);
                setConfirmExit(true);
              }}
              className="w-full h-11 rounded-xl border border-red-400/60 bg-red-600/85 hover:bg-red-600 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <img src={GAME_ASSETS.icons.home} alt="Home" className="w-5 h-5 object-contain" />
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
                onClick={() => setConfirmExit(false)}
                className="h-10 rounded-xl bg-blue-800 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={onLeave}
                className="h-10 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer"
              >
                Confirm Exit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Results Modal */}
      {game.phase === 'GAME_OVER' && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-blue-900 to-blue-950 p-6 shadow-2xl space-y-5 text-center">
            <div className="w-24 h-24 mx-auto flex items-center justify-center">
              <img
                src={GAME_ASSETS.victoryTrophy}
                alt="Victory Trophy"
                className="w-full h-full object-contain drop-shadow-[0_6px_14px_rgba(250,204,21,0.45)]"
              />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-amber-300">Victory!</h2>
              <p className="text-sm text-blue-100 mt-1">
                {game.players.find((p) => p.id === game.winnerId)?.name ?? 'Winner'} wins the match!
              </p>
            </div>

            <div className="space-y-2 text-left">
              {game.rankings.map((pid, idx) => {
                const p = game.players.find((slot) => slot.id === pid);
                if (!p) return null;
                return (
                  <div
                    key={pid}
                    className="px-3 py-2.5 rounded-xl bg-blue-900/70 border border-amber-400/30 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-amber-300 tabular-nums">
                        #{idx + 1}
                      </span>
                      <AvatarBadge avatarId={p.avatarId} name={p.name} size="sm" />
                      <span className="text-sm font-bold text-white">{p.name}</span>
                    </div>
                    <span className="text-xs text-blue-200 tabular-nums">{p.captures} captures</span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              {onPlayAgain && (
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="flex-1 h-11 rounded-xl border-2 border-amber-300 bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 font-extrabold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw size={15} />
                  <span>Play Again</span>
                </button>
              )}
              <button
                type="button"
                onClick={onLeave}
                className="flex-1 h-11 rounded-xl border border-amber-400/50 bg-blue-800 hover:bg-blue-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <img src={GAME_ASSETS.icons.home} alt="Home" className="w-5 h-5 object-contain" />
                <span>Home</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
