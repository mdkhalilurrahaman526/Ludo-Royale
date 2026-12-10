import { useState } from 'react';
import { Play } from 'lucide-react';
import { soundEngine } from '../client/soundEngine.ts';
import { AVATAR_OPTIONS } from '../shared/catalog.ts';
import { getColorsForPlayerCount } from '../shared/ludoEngine.ts';
import type { AIDifficulty, PlayerColor, PlayerSlot } from '../shared/ludoTypes.ts';
import { AvatarBadge } from './AvatarBadge.tsx';
import { BackIcon, ComputerIcon, PassNPlayIcon } from './RoyaleIcons.tsx';

interface OfflineSetupViewProps {
  guestId: string;
  username: string;
  avatarId: string;
  modeKind: 'vs_ai' | 'pass_and_play';
  onStartMatch: (params: {
    players: Array<Omit<PlayerSlot, 'finishedRank' | 'captures' | 'rollsCount' | 'sixesCount'>>;
  }) => void;
  onBack: () => void;
}

const ALL_COLORS: PlayerColor[] = ['red', 'green', 'yellow', 'blue'];

const COLOR_DOT: Record<PlayerColor, string> = {
  red: 'bg-red-600 border-red-300',
  green: 'bg-emerald-600 border-emerald-300',
  yellow: 'bg-amber-400 border-amber-200',
  blue: 'bg-blue-600 border-blue-300',
};

export function OfflineSetupView({
  guestId,
  username,
  avatarId,
  modeKind,
  onStartMatch,
  onBack,
}: OfflineSetupViewProps) {
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(modeKind === 'vs_ai' ? 4 : 2);
  const [difficulty, setDifficulty] = useState<AIDifficulty>('medium');
  const [humanColor, setHumanColor] = useState<PlayerColor>('blue');
  const [seatNames, setSeatNames] = useState<string[]>([
    username,
    modeKind === 'vs_ai' ? 'Computer 1' : 'Player 2',
    modeKind === 'vs_ai' ? 'Computer 2' : 'Player 3',
    modeKind === 'vs_ai' ? 'Computer 3' : 'Player 4',
  ]);
  const [passColors, setPassColors] = useState<PlayerColor[]>(['blue', 'green', 'red', 'yellow']);

  const assignPassColor = (seatIdx: number, color: PlayerColor) => {
    setPassColors((prev) => {
      const next = [...prev];
      const existingIdx = next.indexOf(color);
      if (existingIdx !== -1 && existingIdx !== seatIdx) {
        next[existingIdx] = next[seatIdx];
      }
      next[seatIdx] = color;
      return next;
    });
  };

  const handleStart = () => {
    let activeColors: PlayerColor[];
    if (modeKind === 'pass_and_play') {
      activeColors = passColors.slice(0, playerCount);
    } else {
      const defaultOrder = getColorsForPlayerCount(playerCount);
      if (defaultOrder.includes(humanColor)) {
        activeColors = [humanColor, ...defaultOrder.filter((c) => c !== humanColor)];
      } else {
        const remaining = ALL_COLORS.filter((c) => c !== humanColor).slice(0, playerCount - 1);
        activeColors = [humanColor, ...remaining];
      }
    }

    const players = activeColors.map((color, idx) => {
      const isAI = modeKind === 'vs_ai' && idx > 0;
      return {
        id: idx === 0 ? guestId : isAI ? `ai-${idx}` : `local-p${idx + 1}`,
        name: seatNames[idx]?.trim() || (isAI ? `Computer ${idx}` : `Player ${idx + 1}`),
        avatarId: idx === 0 ? avatarId : AVATAR_OPTIONS[(idx + 1) % AVATAR_OPTIONS.length].id,
        color,
        isAI,
        aiDifficulty: isAI ? difficulty : undefined,
      };
    });

    onStartMatch({ players });
  };

  return (
    <div className="min-h-screen royal-arena-bg text-white px-4 py-6">
      <div className="max-w-lg mx-auto space-y-5">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onBack();
          }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-amber-400/70 bg-blue-900/85 hover:bg-blue-800 text-xs font-bold text-amber-200 cursor-pointer shadow-md"
        >
          <BackIcon className="w-5 h-5" />
          <span>Back</span>
        </button>

        <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-blue-800/90 to-blue-950/95 p-6 shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl border border-amber-300/70 bg-blue-950/70 p-1.5 flex items-center justify-center shrink-0">
              {modeKind === 'vs_ai' ? (
                <ComputerIcon className="w-full h-full" />
              ) : (
                <PassNPlayIcon className="w-full h-full" />
              )}
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-wide text-amber-300">
                {modeKind === 'vs_ai' ? 'COMPUTER' : 'PASS N PLAY'}
              </h1>
              <p className="text-xs text-blue-200">
                {modeKind === 'vs_ai'
                  ? 'Offline match against smart AI opponents'
                  : 'Offline local multiplayer on the same device'}
              </p>
            </div>
          </div>

          {/* Player Count */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-amber-200">Select Players</label>
            <div className="grid grid-cols-3 gap-2.5">
              {([2, 3, 4] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPlayerCount(cnt);
                  }}
                  className={`h-11 rounded-xl border-2 text-sm font-extrabold transition-all cursor-pointer ${
                    playerCount === cnt
                      ? 'border-amber-300 bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 shadow-md'
                      : 'border-blue-600 bg-blue-900/70 text-blue-100 hover:border-amber-400/60'
                  }`}
                >
                  {cnt} Players
                </button>
              ))}
            </div>
          </div>

          {/* Computer Difficulty + Human Color */}
          {modeKind === 'vs_ai' && (
            <>
              <div className="space-y-2">
                <label className="block text-xs font-bold text-amber-200">Difficulty Level</label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['easy', 'medium', 'hard'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setDifficulty(lvl);
                      }}
                      className={`h-11 rounded-xl border-2 text-xs font-extrabold uppercase transition-all cursor-pointer ${
                        difficulty === lvl
                          ? 'border-amber-300 bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 shadow-md'
                          : 'border-blue-600 bg-blue-900/70 text-blue-100 hover:border-amber-400/60'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-amber-200">Choose Your Color</label>
                <div className="grid grid-cols-4 gap-2.5">
                  {ALL_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setHumanColor(color);
                      }}
                      className={`h-11 rounded-xl border-2 flex items-center justify-center gap-1.5 text-xs font-bold capitalize cursor-pointer ${
                        humanColor === color
                          ? 'border-amber-300 bg-blue-800 ring-2 ring-amber-300/60'
                          : 'border-blue-700 bg-blue-900/60 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full border ${COLOR_DOT[color]}`} />
                      <span>{color}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Pass N Play Names + Color Selection */}
          {modeKind === 'pass_and_play' && (
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-amber-200">
                Player Names & Colors
              </label>
              <div className="space-y-2.5">
                {Array.from({ length: playerCount }).map((_, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl border border-blue-600/80 bg-blue-950/60 flex flex-col sm:flex-row sm:items-center gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 flex-1">
                      <AvatarBadge
                        avatarId={idx === 0 ? avatarId : AVATAR_OPTIONS[(idx + 1) % AVATAR_OPTIONS.length].id}
                        size="sm"
                      />
                      <input
                        type="text"
                        maxLength={18}
                        value={seatNames[idx]}
                        onChange={(e) => {
                          const next = [...seatNames];
                          next[idx] = e.target.value;
                          setSeatNames(next);
                        }}
                        className="flex-1 h-9 px-3 rounded-lg border border-blue-600 bg-blue-900/80 text-sm font-semibold text-white"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 justify-end">
                      {ALL_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            assignPassColor(idx, c);
                          }}
                          aria-label={`Select ${c} for seat ${idx + 1}`}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${COLOR_DOT[c]} ${
                            passColors[idx] === c ? 'scale-115 ring-2 ring-amber-300' : 'opacity-45 hover:opacity-80'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              handleStart();
            }}
            className="w-full h-13 rounded-2xl glossy-gold-card bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 text-slate-950 font-extrabold text-base tracking-wide flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play size={18} className="fill-slate-950" />
            <span>START GAME</span>
          </button>
        </div>
      </div>
    </div>
  );
}
