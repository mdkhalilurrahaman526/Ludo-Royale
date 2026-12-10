import { useState } from 'react';
import { WifiOff } from 'lucide-react';
import { soundEngine } from '../client/soundEngine.ts';
import { BackIcon, CreateRoomIcon, JoinRoomIcon } from './RoyaleIcons.tsx';

interface OnlineRoomViewProps {
  serverOnline: boolean;
  errorMsg: string | null;
  initialJoinCode: string;
  onCreateRoom: (maxPlayers: 2 | 3 | 4) => Promise<void>;
  onJoinRoom: (code: string) => Promise<void>;
  onBack: () => void;
}

export function OnlineRoomView({
  serverOnline,
  errorMsg,
  initialJoinCode,
  onCreateRoom,
  onJoinRoom,
  onBack,
}: OnlineRoomViewProps) {
  const [maxPlayers, setMaxPlayers] = useState<2 | 3 | 4>(4);
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);

  const handleCreate = async () => {
    setBusy('create');
    try {
      await onCreateRoom(maxPlayers);
    } finally {
      setBusy(null);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('join');
    try {
      await onJoinRoom(joinCode);
    } finally {
      setBusy(null);
    }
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

        {!serverOnline && (
          <div className="px-4 py-3 rounded-2xl border border-amber-400/60 bg-amber-500/20 flex items-center gap-3 text-xs text-amber-100">
            <WifiOff size={17} className="shrink-0" />
            <span>Internet connection unavailable. Use COMPUTER or PASS N PLAY offline.</span>
          </div>
        )}

        {errorMsg && (
          <div className="px-4 py-3 rounded-2xl border border-red-400 bg-red-600/25 text-xs font-semibold text-red-100">
            {errorMsg}
          </div>
        )}

        {/* Create Private Room Card */}
        <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-blue-800/95 to-blue-950/95 p-6 shadow-2xl space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl border border-amber-300/70 bg-blue-950/70 p-1.5 flex items-center justify-center shrink-0">
              <CreateRoomIcon className="w-full h-full" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-amber-300">CREATE ROOM</h2>
              <p className="text-xs text-blue-200">
                Generate a 6-digit private code and invite friends
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {([2, 3, 4] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setMaxPlayers(cnt);
                }}
                className={`h-10 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                  maxPlayers === cnt
                    ? 'border-amber-300 bg-amber-400 text-slate-950'
                    : 'border-blue-600 bg-blue-900/70 text-blue-100'
                }`}
              >
                {cnt} Players
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() => {
              soundEngine.playClick();
              handleCreate();
            }}
            className="w-full h-12 rounded-2xl glossy-gold-card bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 text-slate-950 font-extrabold text-sm tracking-wide cursor-pointer disabled:opacity-60"
          >
            {busy === 'create' ? 'CREATING ROOM...' : 'CREATE ROOM'}
          </button>
        </div>

        {/* Join Private Room Card */}
        <form
          onSubmit={handleJoin}
          className="rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-blue-800/95 to-blue-950/95 p-6 shadow-2xl space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl border border-amber-300/70 bg-blue-950/70 p-1.5 flex items-center justify-center shrink-0">
              <JoinRoomIcon className="w-full h-full" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-amber-300">JOIN ROOM</h2>
              <p className="text-xs text-blue-200">Enter a 6-digit room code from your friend</p>
            </div>
          </div>

          <input
            type="text"
            inputMode="numeric"
            pattern="\d*"
            maxLength={6}
            placeholder="000000"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="w-full h-14 px-4 rounded-2xl border-2 border-blue-500 focus:border-amber-300 bg-blue-950/90 text-center font-mono text-3xl font-extrabold tracking-[0.28em] text-amber-300 tabular-nums focus:outline-none"
          />

          <button
            type="submit"
            disabled={busy !== null}
            onClick={() => soundEngine.playClick()}
            className="w-full h-12 rounded-2xl glossy-gold-card bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-700 text-slate-950 font-extrabold text-sm tracking-wide cursor-pointer disabled:opacity-60"
          >
            {busy === 'join' ? 'JOINING...' : 'JOIN ROOM'}
          </button>
        </form>
      </div>
    </div>
  );
}
