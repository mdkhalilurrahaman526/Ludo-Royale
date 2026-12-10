import { useState } from 'react';
import { Check, Crown, Play, UserX } from 'lucide-react';
import { soundEngine } from '../client/soundEngine.ts';
import type { RoomState } from '../shared/ludoTypes.ts';
import { AvatarBadge } from './AvatarBadge.tsx';
import { BackIcon, CopyCodeIcon, ShareIcon } from './RoyaleIcons.tsx';

interface RoomLobbyViewProps {
  room: RoomState;
  myGuestId: string;
  onUpdateMaxPlayers: (maxPlayers: 2 | 3 | 4) => void;
  onKickPlayer: (targetId: string) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
}

export function RoomLobbyView({
  room,
  myGuestId,
  onUpdateMaxPlayers,
  onKickPlayer,
  onStartGame,
  onLeaveRoom,
}: RoomLobbyViewProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [manualShareUrl, setManualShareUrl] = useState<string | null>(null);

  const isHost = room.hostId === myGuestId;
  const canStart = isHost && room.players.length >= 2;

  const safeCopyText = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fall back to execCommand when iframe lacks focus or clipboard permission
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const copyCode = async () => {
    const ok = await safeCopyText(room.code);
    if (ok) {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } else {
      setManualShareUrl(room.code);
    }
  };

  const shareRoom = async () => {
    const shareUrl = `${window.location.origin}/?room=${room.code}`;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Join my Ludo Royale Room',
          text: `Enter room code ${room.code} to play Ludo Royale!`,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return;
        }
        // Fallback to clipboard copy
      }
    }

    const ok = await safeCopyText(shareUrl);
    if (ok) {
      setCopiedInvite(true);
      setManualShareUrl(null);
      window.setTimeout(() => setCopiedInvite(false), 2000);
    } else {
      setManualShareUrl(shareUrl);
    }
  };

  return (
    <div className="min-h-screen royal-arena-bg text-white px-4 py-6">
      <div className="max-w-xl mx-auto space-y-5">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onLeaveRoom();
          }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-amber-400/70 bg-blue-900/85 hover:bg-blue-800 text-xs font-bold text-amber-200 cursor-pointer shadow-md"
        >
          <BackIcon className="w-5 h-5" />
          <span>Leave Room</span>
        </button>

        <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-blue-800/95 to-blue-950/95 p-6 shadow-2xl space-y-6">
          {/* Room Code Display */}
          <div className="text-center space-y-3 pb-5 border-b border-blue-700/80">
            <p className="text-xs font-bold text-blue-200 uppercase tracking-wider">
              6-Digit Room Code
            </p>
            <div className="font-mono text-4xl sm:text-5xl font-extrabold tracking-[0.22em] text-amber-300 tabular-nums">
              {room.code}
            </div>
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  copyCode();
                }}
                className="h-10 px-4 rounded-xl border border-amber-300/70 bg-blue-900 hover:bg-blue-800 text-xs font-bold text-amber-200 inline-flex items-center gap-2 cursor-pointer"
              >
                {copiedCode ? (
                  <Check size={16} className="text-emerald-400" />
                ) : (
                  <CopyCodeIcon className="w-5 h-5 shrink-0" />
                )}
                <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  shareRoom();
                }}
                className="h-10 px-4 rounded-xl border border-amber-300/70 bg-blue-900 hover:bg-blue-800 text-xs font-bold text-amber-200 inline-flex items-center gap-2 cursor-pointer"
              >
                <ShareIcon className="w-5 h-5 shrink-0" />
                <span>{copiedInvite ? 'Link Copied' : 'Share Code'}</span>
              </button>
            </div>
            {manualShareUrl && (
              <div className="mt-2 p-2.5 rounded-xl bg-blue-950/90 border border-amber-400/50 text-xs text-blue-100">
                <p className="mb-1 text-amber-300 font-semibold">Select and copy invite:</p>
                <input
                  type="text"
                  readOnly
                  value={manualShareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-blue-900 border border-blue-700 font-mono text-xs text-white text-center"
                />
              </div>
            )}
          </div>

          {/* Host Player Count Selector */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold text-amber-200">
              Players ({room.players.length}/{room.settings.maxPlayers})
            </span>
            <div className="flex items-center gap-1.5">
              {([2, 3, 4] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  disabled={!isHost || cnt < room.players.length}
                  onClick={() => {
                    soundEngine.playClick();
                    onUpdateMaxPlayers(cnt);
                  }}
                  className={`h-8 px-3 rounded-lg border text-xs font-bold ${
                    room.settings.maxPlayers === cnt
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-blue-600 bg-blue-900/70 text-blue-200'
                  } ${isHost && cnt >= room.players.length ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}
                >
                  {cnt}P
                </button>
              ))}
            </div>
          </div>

          {/* Connected Players Roster */}
          <div className="space-y-2.5">
            {Array.from({ length: room.settings.maxPlayers }).map((_, idx) => {
              const slot = room.players[idx];
              if (!slot) {
                return (
                  <div
                    key={idx}
                    className="px-4 py-3 rounded-2xl border border-dashed border-blue-600/80 bg-blue-950/50 flex items-center justify-between text-xs text-blue-300"
                  >
                    <span>Waiting for player with code {room.code}...</span>
                    <span>Empty</span>
                  </div>
                );
              }
              return (
                <div
                  key={slot.id}
                  className="px-4 py-3 rounded-2xl border border-amber-400/40 bg-blue-900/65 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarBadge avatarId={slot.avatarId} name={slot.name} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-white truncate">{slot.name}</span>
                        {slot.isHost && <Crown size={14} className="text-amber-300 shrink-0" />}
                      </div>
                      <p className="text-xs text-blue-200 capitalize">
                        {slot.color} · {slot.connected ? 'Connected' : 'Reconnecting'}
                      </p>
                    </div>
                  </div>

                  {isHost && !slot.isHost && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onKickPlayer(slot.id);
                      }}
                      className="p-2 rounded-lg text-blue-300 hover:text-red-400 cursor-pointer"
                      title="Remove player"
                    >
                      <UserX size={16} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {isHost ? (
            <button
              type="button"
              disabled={!canStart}
              onClick={() => {
                soundEngine.playClick();
                onStartGame();
              }}
              className={`w-full h-13 rounded-2xl font-extrabold text-sm tracking-wide flex items-center justify-center gap-2 ${
                canStart
                  ? 'glossy-gold-card bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-700 text-slate-950 cursor-pointer'
                  : 'border border-blue-700 bg-blue-900/50 text-blue-300 cursor-not-allowed'
              }`}
            >
              <Play size={17} />
              <span>{room.players.length < 2 ? 'WAITING FOR 2+ PLAYERS' : 'START MATCH'}</span>
            </button>
          ) : (
            <div className="text-center py-2 text-xs font-semibold text-amber-200">
              Waiting for host to start the match...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
