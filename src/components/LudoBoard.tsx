import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Star } from 'lucide-react';
import { GAME_ASSETS } from '../shared/gameAssets.ts';
import {
  getTokenBoardCoord,
  MAIN_TRACK_COORDS,
  STAR_TRACK_INDICES,
  YARD_SLOT_COORDS,
} from '../shared/ludoEngine.ts';
import type { LudoGameState, PlayerColor, TokenState } from '../shared/ludoTypes.ts';

interface LudoBoardProps {
  game: LudoGameState;
  canInteractColor: PlayerColor | null;
  tokenProgressOverrides?: Record<string, number>;
  speed?: 'normal' | 'fast';
  onTokenClick: (tokenId: number) => void;
}

const COLOR_HEX: Record<PlayerColor, { main: string; dark: string }> = {
  red: { main: '#E51B24', dark: '#991B1B' },
  green: { main: '#0B9B3A', dark: '#14532D' },
  yellow: { main: '#F8D200', dark: '#A16207' },
  blue: { main: '#1A9BF0', dark: '#1E40AF' },
};

function getCellBackground(row: number, col: number): string {
  if (row === 6 && col === 1) return COLOR_HEX.red.main;
  if (row === 1 && col === 8) return COLOR_HEX.green.main;
  if (row === 8 && col === 13) return COLOR_HEX.yellow.main;
  if (row === 13 && col === 6) return COLOR_HEX.blue.main;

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
  if (row === 7 && col === 0) return <ArrowRight className="w-3.5 h-3.5 text-red-600 stroke-[2.4]" />;
  if (row === 0 && col === 7) return <ArrowDown className="w-3.5 h-3.5 text-green-700 stroke-[2.4]" />;
  if (row === 7 && col === 14) return <ArrowLeft className="w-3.5 h-3.5 text-amber-500 stroke-[2.4]" />;
  if (row === 14 && col === 7) return <ArrowUp className="w-3.5 h-3.5 text-sky-600 stroke-[2.4]" />;
  return null;
}

export function TeardropTokenIcon({
  color,
  className = 'w-full h-full',
}: {
  color: PlayerColor;
  className?: string;
}) {
  return (
    <img
      src={GAME_ASSETS.tokens[color]}
      alt={`${color} token`}
      draggable={false}
      className={`${className} object-contain pointer-events-none select-none`}
    />
  );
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

  const getPlayerLabel = (color: PlayerColor) => game.players.find((p) => p.color === color);

  const renderYard = (color: PlayerColor, gridPos: string, labelPlacement: 'top' | 'bottom') => {
    const player = getPlayerLabel(color);
    const isActiveTurn =
      game.phase !== 'GAME_OVER' && game.players[game.currentTurnIndex]?.color === color;
    const hex = COLOR_HEX[color];

    return (
      <div
        className={`${gridPos} relative p-[16.666%] border border-slate-700 flex items-center justify-center transition-all duration-200`}
        style={{
          backgroundColor: hex.main,
          boxShadow: isActiveTurn ? 'inset 0 0 0 3px rgba(255,255,255,0.85)' : undefined,
        }}
      >
        {/* Crisp White 4x4 Inner Square with 4 Solid Colored Circles */}
        <div className="w-full h-full bg-white border border-slate-600/70 grid grid-cols-2 grid-rows-2 place-items-center">
          {YARD_SLOT_COORDS[color].map((_, idx) => (
            <div
              key={idx}
              className="w-[54%] h-[54%] rounded-full"
              style={{ backgroundColor: hex.main }}
            />
          ))}
        </div>

        {/* Player Name along outer yard border matching reference screenshot */}
        {player && (
          <div
            className={`absolute left-1.5 right-1.5 ${
              labelPlacement === 'top' ? 'top-0.5' : 'bottom-0.5'
            } text-center pointer-events-none`}
          >
            <span className="inline-block max-w-full truncate text-[11px] sm:text-xs font-extrabold text-white drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.95)] tracking-wide">
              {player.name}
              {player.finishedRank ? ` (#${player.finishedRank})` : ''}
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
    <div className="relative w-full max-w-[540px] aspect-square mx-auto border-2 border-slate-800 shadow-[0_14px_40px_rgba(0,0,0,0.55)] bg-white overflow-hidden">
      <div className="relative w-full h-full grid grid-cols-[repeat(15,minmax(0,1fr))] grid-rows-[repeat(15,minmax(0,1fr))] bg-white">
        {/* Four 6x6 Classic Colored Yards */}
        {renderYard('red', 'col-start-1 col-end-7 row-start-1 row-end-7', 'top')}
        {renderYard('green', 'col-start-10 col-end-16 row-start-1 row-end-7', 'top')}
        {renderYard('blue', 'col-start-1 col-end-7 row-start-10 row-end-16', 'bottom')}
        {renderYard('yellow', 'col-start-10 col-end-16 row-start-10 row-end-16', 'bottom')}

        {/* Central 3x3 Four-Color Home Goal Triangles */}
        <div className="col-start-7 col-end-10 row-start-7 row-end-10 relative border border-slate-600 overflow-hidden">
          <svg viewBox="0 0 100 100" className="w-full h-full block" aria-hidden="true">
            <polygon points="0,0 50,50 0,100" fill={COLOR_HEX.red.main} stroke="#334155" strokeWidth="1" />
            <polygon points="0,0 100,0 50,50" fill={COLOR_HEX.green.main} stroke="#334155" strokeWidth="1" />
            <polygon points="100,0 100,100 50,50" fill={COLOR_HEX.yellow.main} stroke="#334155" strokeWidth="1" />
            <polygon points="0,100 100,100 50,50" fill={COLOR_HEX.blue.main} stroke="#334155" strokeWidth="1" />
          </svg>
        </div>

        {/* Track & Home Stretch Cells */}
        {trackCells.map(({ row, col }) => {
          const bg = getCellBackground(row, col);
          const star = isStarCell(row, col);
          const arrow = renderDirectionArrow(row, col);

          return (
            <div
              key={`${row}-${col}`}
              style={{
                gridRowStart: row + 1,
                gridColumnStart: col + 1,
                backgroundColor: bg,
              }}
              className="border-[0.5px] border-slate-500/80 flex items-center justify-center relative select-none"
            >
              {star && (
                <Star className="w-[72%] h-[72%] text-slate-800 fill-white stroke-[1.6]" />
              )}
              {arrow}
            </div>
          );
        })}

        {/* 3D Teardrop Map-Pin Tokens */}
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
            const offsetRadius = stackCount > 1 ? 0.95 : 0;
            const offsetX = Math.cos(offsetAngle) * offsetRadius;
            const offsetY = Math.sin(offsetAngle) * offsetRadius;

            const isLegal =
              canInteractColor === token.color &&
              game.phase === 'WAITING_FOR_MOVE' &&
              game.legalTokenIds.includes(token.id);

            const scale = stackCount > 2 ? 0.78 : stackCount === 2 ? 0.88 : 1;
            const leftPct = ((col + 0.5) / 15) * 100 + offsetX;
            const topPct = ((row + 0.5) / 15) * 100 + offsetY;

            const isHoppingToken =
              tokenProgressOverrides?.[`${token.color}-${token.id}`] !== undefined;
            const durationClass = isHoppingToken
              ? speed === 'fast'
                ? 'duration-75 ease-linear'
                : 'duration-100 ease-linear'
              : 'duration-150 ease-out';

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
                  transform: `translate(-50%, -64%) scale(${isLegal ? scale * 1.12 : scale})`,
                }}
                className={`pointer-events-auto absolute w-[6.3%] h-[7.6%] min-w-[20px] min-h-[24px] flex items-center justify-center transition-all ${durationClass} focus-visible:outline-none ${
                  isLegal ? 'z-30 cursor-pointer animate-bounce drop-shadow-[0_0_8px_rgba(250,204,21,0.95)]' : isHoppingToken ? 'z-20 cursor-default drop-shadow-[0_4px_6px_rgba(0,0,0,0.55)]' : 'z-10 cursor-default drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]'
                }`}
              >
                <TeardropTokenIcon color={token.color} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
