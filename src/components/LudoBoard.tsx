import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Star } from 'lucide-react';
import {
  getTokenBoardCoord,
  MAIN_TRACK_COORDS,
  STAR_TRACK_INDICES,
  YARD_SLOT_COORDS,
} from '../shared/ludoEngine.ts';
import type { LudoGameState, PlayerColor, TokenState } from '../shared/ludoTypes.ts';
import { LudoTokenSvg } from './RoyaleIcons.tsx';

interface LudoBoardProps {
  game: LudoGameState;
  canInteractColor: PlayerColor | null;
  tokenProgressOverrides?: Record<string, number>;
  speed?: 'normal' | 'fast';
  onTokenClick: (tokenId: number) => void;
}

const COLOR_HEX: Record<PlayerColor, { main: string; light: string; dark: string }> = {
  red: { main: '#DC1C24', light: '#EF4444', dark: '#991B1B' },
  green: { main: '#129A41', light: '#22C55E', dark: '#14532D' },
  yellow: { main: '#F5C400', light: '#FDE047', dark: '#A16207' },
  blue: { main: '#1B7FF0', light: '#3B82F6', dark: '#1E40AF' },
};

function getStartCellColor(row: number, col: number): PlayerColor | null {
  if (row === 6 && col === 1) return 'red';
  if (row === 1 && col === 8) return 'green';
  if (row === 8 && col === 13) return 'yellow';
  if (row === 13 && col === 6) return 'blue';
  return null;
}

function getCellBackground(row: number, col: number): string {
  const startColor = getStartCellColor(row, col);
  if (startColor) return COLOR_HEX[startColor].main;

  if (row === 7 && col >= 1 && col <= 5) return COLOR_HEX.red.main;
  if (col === 7 && row >= 1 && row <= 5) return COLOR_HEX.green.main;
  if (row === 7 && col >= 9 && col <= 13) return COLOR_HEX.yellow.main;
  if (col === 7 && row >= 9 && row <= 13) return COLOR_HEX.blue.main;

  return '#FFFFFF';
}

function isStarCell(row: number, col: number): boolean {
  for (const idx of STAR_TRACK_INDICES) {
    const [r, c] = MAIN_TRACK_COORDS[idx];
    if (r === row && c === col) return true;
  }
  return false;
}

function renderDirectionArrow(row: number, col: number) {
  if (row === 7 && col === 0) return <ArrowRight className="w-3.5 h-3.5 text-red-600 stroke-[2.5]" />;
  if (row === 0 && col === 7) return <ArrowDown className="w-3.5 h-3.5 text-emerald-700 stroke-[2.5]" />;
  if (row === 7 && col === 14) return <ArrowLeft className="w-3.5 h-3.5 text-amber-600 stroke-[2.5]" />;
  if (row === 14 && col === 7) return <ArrowUp className="w-3.5 h-3.5 text-blue-600 stroke-[2.5]" />;
  return null;
}

export function TeardropTokenIcon({
  color,
  className = 'w-full h-full',
}: {
  color: PlayerColor;
  className?: string;
}) {
  return <LudoTokenSvg color={color} className={`${className} pointer-events-none select-none`} />;
}

export function LudoBoard({
  game,
  canInteractColor,
  tokenProgressOverrides,
  speed = 'normal',
  onTokenClick,
}: LudoBoardProps) {
  const rawTokens: TokenState[] = [
    ...(game.tokens.red ?? []),
    ...(game.tokens.green ?? []),
    ...(game.tokens.yellow ?? []),
    ...(game.tokens.blue ?? []),
  ];

  const allTokens: TokenState[] = rawTokens.map((t) => {
    const override = tokenProgressOverrides?.[`${t.color}-${t.id}`];
    return override !== undefined ? { ...t, progress: override } : t;
  });

  const coordGroups = new Map<string, TokenState[]>();
  for (const t of allTokens) {
    const [r, c] = getTokenBoardCoord(t);
    const key = `${r.toFixed(2)},${c.toFixed(2)}`;
    const group = coordGroups.get(key) ?? [];
    group.push(t);
    coordGroups.set(key, group);
  }

  const activeTurnColor =
    game.phase !== 'GAME_OVER' ? game.players[game.currentTurnIndex]?.color : null;
  const getPlayerLabel = (color: PlayerColor) => game.players.find((p) => p.color === color);

  const renderYard = (color: PlayerColor, gridPos: string, labelPlacement: 'top' | 'bottom') => {
    const player = getPlayerLabel(color);
    const isActiveTurn = activeTurnColor === color;
    const isPlayingSeat = Boolean(player);
    const hex = COLOR_HEX[color];

    return (
      <div
        className={`${gridPos} relative p-[16.666%] border border-slate-700/90 flex items-center justify-center transition-all duration-300 ${
          isPlayingSeat ? 'opacity-100' : 'opacity-60'
        }`}
        style={{
          background: `linear-gradient(155deg, ${hex.light} 0%, ${hex.main} 62%, ${hex.dark} 100%)`,
          boxShadow: isActiveTurn
            ? 'inset 0 0 0 3px rgba(253, 224, 71, 0.95), inset 0 0 18px rgba(255, 255, 255, 0.4)'
            : 'inset 0 0 0 1px rgba(255,255,255,0.18)',
        }}
      >
        {/* Crisp White 4x4 Inner Pad with 4 Gold-Trimmed Circular Bases */}
        <div className="w-full h-full bg-white rounded-xl border border-amber-300/80 shadow-[inset_0_2px_6px_rgba(0,0,0,0.22)] grid grid-cols-2 grid-rows-2 place-items-center p-[4%]">
          {YARD_SLOT_COORDS[color].map((_, idx) => (
            <div
              key={idx}
              className="w-[58%] h-[58%] rounded-full border-2 border-amber-400/90 shadow-[inset_0_2px_4px_rgba(0,0,0,0.28)]"
              style={{
                background: isPlayingSeat
                  ? `radial-gradient(circle at 35% 30%, ${hex.light}, ${hex.main} 70%, ${hex.dark} 100%)`
                  : '#cbd5e1',
              }}
            />
          ))}
        </div>

        {/* Player Name Pill Matching Active Seat & Turn */}
        {player && (
          <div
            className={`absolute left-1.5 right-1.5 ${
              labelPlacement === 'top' ? 'top-0.5' : 'bottom-0.5'
            } flex justify-center pointer-events-none`}
          >
            <span
              className={`inline-block max-w-full truncate px-2 py-0.5 rounded-md text-[10px] sm:text-xs font-extrabold tracking-wide drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.85)] ${
                isActiveTurn
                  ? 'bg-amber-300 text-slate-950 ring-1 ring-white/80'
                  : 'bg-slate-950/55 text-white'
              }`}
            >
              {player.name}
              {player.finishedRank ? ` · #${player.finishedRank}` : ''}
            </span>
          </div>
        )}
      </div>
    );
  };

  const trackCells: Array<{ row: number; col: number }> = [];
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const inTopLeft = r < 6 && c < 6;
      const inTopRight = r < 6 && c > 8;
      const inBottomLeft = r > 8 && c < 6;
      const inBottomRight = r > 8 && c > 8;
      const inCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;
      if (!inTopLeft && !inTopRight && !inBottomLeft && !inBottomRight && !inCenter) {
        trackCells.push({ row: r, col: c });
      }
    }
  }

  return (
    <div className="relative w-full max-w-[540px] aspect-square mx-auto rounded-2xl border-[3px] border-amber-400 shadow-[0_16px_42px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,255,255,0.2)] bg-white">
      <div className="relative w-full h-full rounded-[13px] overflow-hidden grid grid-cols-[repeat(15,minmax(0,1fr))] grid-rows-[repeat(15,minmax(0,1fr))] bg-white">
        {/* Four 6x6 Classic Colored Yards */}
        {renderYard('red', 'col-start-1 col-end-7 row-start-1 row-end-7', 'top')}
        {renderYard('green', 'col-start-10 col-end-16 row-start-1 row-end-7', 'top')}
        {renderYard('blue', 'col-start-1 col-end-7 row-start-10 row-end-16', 'bottom')}
        {renderYard('yellow', 'col-start-10 col-end-16 row-start-10 row-end-16', 'bottom')}

        {/* Central 3x3 Four-Color Home Goal Triangles */}
        <div className="col-start-7 col-end-10 row-start-7 row-end-10 relative border border-amber-400/90 overflow-hidden">
          <svg viewBox="0 0 100 100" className="w-full h-full block" aria-hidden="true">
            <polygon points="0,0 50,50 0,100" fill={COLOR_HEX.red.main} stroke="#334155" strokeWidth="1" />
            <polygon points="0,0 100,0 50,50" fill={COLOR_HEX.green.main} stroke="#334155" strokeWidth="1" />
            <polygon points="100,0 100,100 50,50" fill={COLOR_HEX.yellow.main} stroke="#334155" strokeWidth="1" />
            <polygon points="0,100 100,100 50,50" fill={COLOR_HEX.blue.main} stroke="#334155" strokeWidth="1" />
            <circle cx="50" cy="50" r="10" fill="#fef08a" stroke="#b45309" strokeWidth="2.5" />
          </svg>
        </div>

        {/* Track & Home Stretch Cells */}
        {trackCells.map(({ row, col }) => {
          const bg = getCellBackground(row, col);
          const startColor = getStartCellColor(row, col);
          const star = isStarCell(row, col);
          const arrow = renderDirectionArrow(row, col);
          const isTurnStart = startColor !== null && startColor === activeTurnColor;

          return (
            <div
              key={`${row}-${col}`}
              style={{
                gridRowStart: row + 1,
                gridColumnStart: col + 1,
                backgroundColor: bg,
                boxShadow: isTurnStart ? 'inset 0 0 0 2px rgba(253, 224, 71, 0.95)' : undefined,
              }}
              className="border-[0.5px] border-slate-500/75 flex items-center justify-center relative select-none"
            >
              {startColor && (
                <Star className="w-[62%] h-[62%] text-white/95 fill-white/25 stroke-[1.8]" />
              )}
              {star && (
                <Star className="w-[70%] h-[70%] text-amber-600 fill-amber-100 stroke-[1.7]" />
              )}
              {arrow}
            </div>
          );
        })}
      </div>

      {/* 3D Standing Pawn Tokens Layer (outside overflow-hidden so row-0 pawns never clip) */}
      <div className="absolute inset-0 pointer-events-none">
        {allTokens.map((token) => {
          const [row, col] = getTokenBoardCoord(token);
          const key = `${row.toFixed(2)},${col.toFixed(2)}`;
          const group = coordGroups.get(key) ?? [token];
          const indexInGroup = group.findIndex(
            (g) => g.color === token.color && g.id === token.id
          );

          const stackCount = group.length;
          const offsetAngle = stackCount > 1 ? (indexInGroup / stackCount) * Math.PI * 2 : 0;
          const offsetRadius = stackCount > 1 ? (token.progress === 56 ? 1.4 : 1.05) : 0;
          const offsetX = Math.cos(offsetAngle) * offsetRadius;
          const offsetY = Math.sin(offsetAngle) * offsetRadius;

          const isLegal =
            canInteractColor === token.color &&
            game.phase === 'WAITING_FOR_MOVE' &&
            game.legalTokenIds.includes(token.id);
          const isUnchosenSamePlayer =
            canInteractColor === token.color &&
            game.phase === 'WAITING_FOR_MOVE' &&
            !isLegal;

          const scale = stackCount > 2 ? 0.78 : stackCount === 2 ? 0.88 : 1;
          const leftPct = ((col + 0.5) / 15) * 100 + offsetX;
          const topPct = ((row + 0.5) / 15) * 100 + offsetY;

          const isHoppingToken =
            tokenProgressOverrides?.[`${token.color}-${token.id}`] !== undefined;
          const durationClass = isHoppingToken
            ? speed === 'fast'
              ? 'duration-100 ease-out'
              : 'duration-200 ease-out'
            : 'duration-300 ease-out';

          return (
            <button
              key={`${token.color}-${token.id}`}
              type="button"
              disabled={!isLegal}
              onClick={() => isLegal && onTokenClick(token.id)}
              aria-label={`${token.color} token ${token.id + 1}${isLegal ? ' (movable)' : ''}`}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                transform: `translate(-50%, -74%) scale(${
                  isHoppingToken ? scale * 1.14 : isLegal ? scale * 1.09 : scale
                })`,
              }}
              className={`pointer-events-auto absolute w-[6.1%] h-[8.0%] min-w-[20px] min-h-[26px] flex items-center justify-center transition-all ${durationClass} focus-visible:outline-none ${
                isLegal
                  ? 'z-30 cursor-pointer drop-shadow-[0_0_9px_rgba(250,204,21,0.95)]'
                  : isHoppingToken
                  ? 'z-20 cursor-default drop-shadow-[0_6px_8px_rgba(0,0,0,0.6)]'
                  : isUnchosenSamePlayer
                  ? 'z-10 cursor-default opacity-75 drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]'
                  : 'z-10 cursor-default drop-shadow-[0_2px_4px_rgba(0,0,0,0.48)]'
              }`}
            >
              {/* Stationary golden selection halo under the pawn base while player chooses */}
              {isLegal && (
                <span
                  aria-hidden="true"
                  className="animate-token-halo pointer-events-none absolute left-1/2 top-[78%] w-[95%] aspect-square rounded-full border-2 border-amber-300 bg-amber-300/30 shadow-[0_0_10px_rgba(250,204,21,0.85)]"
                />
              )}
              <TeardropTokenIcon color={token.color} className="relative w-full h-full" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
