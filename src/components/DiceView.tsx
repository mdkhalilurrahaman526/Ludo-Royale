import type { PlayerColor } from '../shared/ludoTypes.ts';
import { DiceCubeGraphic } from './RoyaleIcons.tsx';

interface DiceViewProps {
  value: number | null;
  rolling: boolean;
  canRoll: boolean;
  isActiveTurn?: boolean;
  activeColor: PlayerColor;
  size?: 'sm' | 'md';
  speed?: 'normal' | 'fast';
  onRoll: () => void;
}

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const COLOR_RING: Record<PlayerColor, string> = {
  red: 'ring-red-400',
  green: 'ring-emerald-400',
  yellow: 'ring-amber-300',
  blue: 'ring-sky-400',
};

const COLOR_DOT_ACCENT: Record<PlayerColor, string> = {
  red: 'bg-gradient-to-b from-red-500 to-red-700',
  green: 'bg-gradient-to-b from-emerald-500 to-emerald-700',
  yellow: 'bg-gradient-to-b from-amber-500 to-amber-700',
  blue: 'bg-gradient-to-b from-blue-500 to-blue-700',
};

export function DiceView({
  value,
  rolling,
  canRoll,
  isActiveTurn = true,
  activeColor,
  size = 'md',
  speed = 'normal',
  onRoll,
}: DiceViewProps) {
  const boxSize = size === 'sm' ? 'w-10 h-10 p-1.5 rounded-xl' : 'w-12 h-12 p-2 rounded-xl';
  const showImageDice = rolling || value === null;
  const displayValue = value ?? 1;
  const pips = PIP_POSITIONS[displayValue] ?? PIP_POSITIONS[1];
  const isOne = displayValue === 1;

  const pipSize = isOne
    ? size === 'sm'
      ? 'w-3 h-3'
      : 'w-3.5 h-3.5'
    : size === 'sm'
    ? 'w-2 h-2'
    : 'w-2.5 h-2.5';

  return (
    <button
      type="button"
      onClick={onRoll}
      disabled={!canRoll || rolling}
      aria-label={canRoll ? `Roll ${activeColor} dice` : `${activeColor} dice`}
      className={`relative ${boxSize} flex items-center justify-center transition-all duration-200 focus-visible:outline-none ${
        showImageDice
          ? 'bg-transparent'
          : 'border border-indigo-200 bg-gradient-to-br from-white via-[#eef0ff] to-[#d6dbf3] grid grid-cols-3 grid-rows-3 gap-0.5 place-items-center shadow-[inset_0_2px_3px_rgba(255,255,255,0.9),0_3px_0_#94a3b8,0_6px_12px_rgba(0,0,0,0.4)]'
      } ${
        rolling ? (speed === 'fast' ? 'animate-dice-tumble-fast' : 'animate-dice-tumble') : ''
      } ${
        canRoll
          ? `cursor-pointer active:scale-95 ring-2 rounded-xl ${COLOR_RING[activeColor]}`
          : isActiveTurn
          ? 'cursor-default opacity-100'
          : 'cursor-default opacity-80'
      }`}
    >
      {showImageDice ? (
        <DiceCubeGraphic className="w-full h-full drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)] pointer-events-none select-none" />
      ) : (
        Array.from({ length: 9 }).map((_, idx) => (
          <span
            key={idx}
            className={`${pipSize} rounded-full transition-opacity duration-100 ${
              pips.includes(idx)
                ? displayValue === 6
                  ? `${COLOR_DOT_ACCENT[activeColor]} shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)] opacity-100`
                  : 'bg-gradient-to-b from-slate-800 to-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)] opacity-100'
                : 'opacity-0'
            }`}
          />
        ))
      )}
    </button>
  );
}
