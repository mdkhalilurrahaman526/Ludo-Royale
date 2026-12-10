import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Pencil } from 'lucide-react';
import {
  loadAppSettings,
  loadGuestPrefs,
  resetLocalGameSettings,
  saveAppSettings,
  saveGuestPrefs,
  type AppSettingsData,
} from './client/localStore.ts';
import { soundEngine, type MusicTheme } from './client/soundEngine.ts';
import { AvatarBadge } from './components/AvatarBadge.tsx';
import { GameArena } from './components/GameArena.tsx';
import { OfflineSetupView } from './components/OfflineSetupView.tsx';
import { OnlineRoomView } from './components/OnlineRoomView.tsx';
import { RoomLobbyView } from './components/RoomLobbyView.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { AVATAR_OPTIONS, UI_STRINGS } from './shared/catalog.ts';
import {
  ComputerIcon,
  MusicIcon,
  OnlineRoomIcon,
  PassNPlayIcon,
  SettingsIcon,
} from './components/RoyaleIcons.tsx';
import { GAME_ASSETS } from './shared/gameAssets.ts';
import { chooseAITokenMove } from './shared/ludoAI.ts';
import {
  applyDiceRoll,
  applyTokenMove,
  createGameState,
  getSingleAutoMoveTokenId,
} from './shared/ludoEngine.ts';
import type { LudoGameState, PlayerSlot, RoomState } from './shared/ludoTypes.ts';

type ActiveScreen =
  | 'home'
  | 'computer_setup'
  | 'pass_setup'
  | 'online_menu'
  | 'offline_game'
  | 'room_lobby'
  | 'online_game';

export default function App() {
  const initialPrefs = useRef(loadGuestPrefs());
  const [guestId] = useState(initialPrefs.current.guestId);
  const [username, setUsername] = useState(initialPrefs.current.username);
  const [avatarId, setAvatarId] = useState(initialPrefs.current.avatarId);

  const [settings, setSettings] = useState<AppSettingsData>(() => loadAppSettings());
  const [showSettings, setShowSettings] = useState(false);
  const [editingGuest, setEditingGuest] = useState(false);
  const [draftName, setDraftName] = useState(username);

  // Server session tokens held strictly in React memory
  const [guestToken, setGuestToken] = useState<string | null>(null);
  const [roomSessionToken, setRoomSessionToken] = useState<string | null>(null);
  const [serverOnline, setServerOnline] = useState(true);

  const [screen, setScreen] = useState<ActiveScreen>('home');
  const [offlineGame, setOfflineGame] = useState<LudoGameState | null>(null);
  const [offlineModeLabel, setOfflineModeLabel] = useState('COMPUTER');

  const [joinCodeFromUrl, setJoinCodeFromUrl] = useState('');
  const [roomError, setRoomError] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<RoomState | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const guestTokenRef = useRef<string | null>(null);
  const roomSessionRef = useRef<string | null>(null);
  guestTokenRef.current = guestToken;
  roomSessionRef.current = roomSessionToken;

  const strings = UI_STRINGS[settings.language];

  useEffect(() => {
    soundEngine.setSettings(settings.audio);
    saveAppSettings(settings);
  }, [settings]);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch('/api/guest/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guestId, username, avatarId }),
      });
      if (res.ok) {
        const data = await res.json();
        setGuestToken(data.guestToken);
        setServerOnline(true);
      }
    } catch {
      setServerOnline(false);
    }
  }, [guestId, username, avatarId]);

  useEffect(() => {
    refreshSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code && /^\d{6}$/.test(code)) {
      setJoinCodeFromUrl(code);
      setScreen('online_menu');
    }
  }, []);

  useEffect(() => {
    if (!guestToken) return;
    let closedByEffect = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setServerOnline(true);
        if (guestTokenRef.current) {
          ws.send(JSON.stringify({ type: 'auth', guestToken: guestTokenRef.current }));
        }
        if (roomSessionRef.current) {
          ws.send(JSON.stringify({ type: 'room:subscribe', roomSessionToken: roomSessionRef.current }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string);
          if (msg.type === 'room:state') {
            const room = msg.room as RoomState;
            setActiveRoom(room);
            setScreen(room.status === 'PLAYING' || room.status === 'FINISHED' ? 'online_game' : 'room_lobby');
          } else if (msg.type === 'room:kicked' || msg.type === 'room:closed') {
            setActiveRoom(null);
            setRoomSessionToken(null);
            setScreen('online_menu');
            setRoomError(msg.reason || 'Removed from room.');
          } else if (msg.type === 'error') {
            setRoomError(msg.message);
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        if (!closedByEffect) {
          reconnectTimer = window.setTimeout(connect, 1800);
        }
      };
    };

    connect();

    return () => {
      closedByEffect = true;
      if (reconnectTimer !== null) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [guestToken]);

  // Offline AI turn automation (runs 100% locally without internet)
  useEffect(() => {
    if (screen !== 'offline_game' || !offlineGame || offlineGame.phase === 'GAME_OVER') return;
    const current = offlineGame.players[offlineGame.currentTurnIndex];
    if (!current || !current.isAI) return;

    const isFast = settings.gameSpeed === 'fast';
    const hopStepMs = isFast ? 115 : 220;
    let delayMs =
      offlineGame.phase === 'WAITING_FOR_ROLL'
        ? isFast
          ? 280
          : 540
        : isFast
        ? 260
        : 480;

    if (offlineGame.phase === 'WAITING_FOR_ROLL' && offlineGame.lastMove) {
      const steps =
        offlineGame.lastMove.fromProgress >= 0
          ? Math.max(0, offlineGame.lastMove.toProgress - offlineGame.lastMove.fromProgress)
          : 0;
      const hopDuration = steps > 1 ? 24 + steps * hopStepMs : 0;
      const elapsed = Math.max(0, Date.now() - offlineGame.lastMove.timestamp);
      const remainingHop = Math.max(0, hopDuration - elapsed);
      delayMs = Math.max(delayMs, remainingHop + (isFast ? 140 : 280));
    }

    const timer = window.setTimeout(() => {
      try {
        if (offlineGame.phase === 'WAITING_FOR_ROLL') {
          const dice = Math.floor(Math.random() * 6) + 1;
          const rolled = applyDiceRoll(offlineGame, current.id, dice);
          setOfflineGame(rolled.state);
        } else if (offlineGame.phase === 'WAITING_FOR_MOVE') {
          const chosen = chooseAITokenMove(offlineGame, current.aiDifficulty ?? 'medium');
          const moved = applyTokenMove(offlineGame, current.id, chosen);
          setOfflineGame(moved.state);
        }
      } catch {
        // Ignore
      }
    }, delayMs);

    return () => clearTimeout(timer);
  }, [screen, offlineGame, settings.gameSpeed]);

  // Auto-move when human player has only 1 legal token to move
  useEffect(() => {
    if (screen !== 'offline_game' || !offlineGame || offlineGame.phase !== 'WAITING_FOR_MOVE') return;
    const current = offlineGame.players[offlineGame.currentTurnIndex];
    if (!current || current.isAI) return;
    const singleId = getSingleAutoMoveTokenId(offlineGame);
    if (singleId === null) return;

    const isFast = settings.gameSpeed === 'fast';
    const delayMs = isFast ? 300 : 540;
    const timer = window.setTimeout(() => {
      try {
        setOfflineGame(applyTokenMove(offlineGame, current.id, singleId).state);
      } catch {
        // Ignore
      }
    }, delayMs);

    return () => clearTimeout(timer);
  }, [screen, offlineGame, settings.gameSpeed]);

  const authFetch = async (url: string, options: RequestInit = {}) => {
    if (!guestToken) {
      throw new Error('Internet connection required for Online Room.');
    }
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
        ...(options.headers ?? {}),
      },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  };

  const handleSaveGuest = async () => {
    const clean = draftName.trim().slice(0, 20) || username;
    setUsername(clean);
    saveGuestPrefs({ guestId, username: clean, avatarId });
    setEditingGuest(false);
    if (guestToken) {
      try {
        await authFetch('/api/guest/profile', {
          method: 'PATCH',
          body: JSON.stringify({ username: clean, avatarId }),
        });
      } catch {
        // Offline OK
      }
    }
  };

  const startOfflineMatch = (
    label: string,
    players: Array<Omit<PlayerSlot, 'finishedRank' | 'captures' | 'rollsCount' | 'sixesCount'>>
  ) => {
    setOfflineModeLabel(label);
    setOfflineGame(
      createGameState({
        matchId: `offline-${Date.now()}`,
        players,
        mode: 'classic',
      })
    );
    setScreen('offline_game');
  };

  const handleCreateOnlineRoom = async (maxPlayers: 2 | 3 | 4) => {
    setRoomError(null);
    try {
      const data = (await authFetch('/api/rooms/create', {
        method: 'POST',
        body: JSON.stringify({ maxPlayers, mode: 'classic' }),
      })) as { room: RoomState; roomSessionToken: string };
      setRoomSessionToken(data.roomSessionToken);
      setActiveRoom(data.room);
      setScreen('room_lobby');
      wsRef.current?.send(
        JSON.stringify({ type: 'room:subscribe', roomSessionToken: data.roomSessionToken })
      );
    } catch (err) {
      setRoomError((err as Error).message);
    }
  };

  const handleJoinOnlineRoom = async (rawCode: string) => {
    setRoomError(null);
    const cleaned = rawCode.replace(/\D/g, '').slice(0, 6);
    if (cleaned.length !== 6) {
      setRoomError('Enter a valid 6-digit numeric room code.');
      return;
    }
    try {
      const data = (await authFetch('/api/rooms/join', {
        method: 'POST',
        body: JSON.stringify({ code: cleaned }),
      })) as { room: RoomState; roomSessionToken: string };
      setRoomSessionToken(data.roomSessionToken);
      setActiveRoom(data.room);
      setScreen(data.room.status === 'PLAYING' ? 'online_game' : 'room_lobby');
      wsRef.current?.send(
        JSON.stringify({ type: 'room:subscribe', roomSessionToken: data.roomSessionToken })
      );
    } catch (err) {
      setRoomError((err as Error).message);
    }
  };

  const sendWs = (payload: unknown) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };

  const toggleSfx = () => {
    setSettings((prev) => ({
      ...prev,
      audio: { ...prev.audio, sfx: !prev.audio.sfx },
    }));
  };

  const toggleMusic = () => {
    setSettings((prev) => ({
      ...prev,
      audio: { ...prev.audio, music: !prev.audio.music },
    }));
  };

  const cycleMusicTheme = () => {
    const order: MusicTheme[] = ['royal_lounge', 'starlight', 'zen_breeze'];
    setSettings((prev) => {
      const current = prev.audio.musicTheme ?? 'royal_lounge';
      const next = order[(order.indexOf(current) + 1) % order.length];
      return {
        ...prev,
        audio: { ...prev.audio, music: true, musicTheme: next },
      };
    });
  };

  const toggleGameSpeed = () => {
    setSettings((prev) => ({
      ...prev,
      gameSpeed: prev.gameSpeed === 'fast' ? 'normal' : 'fast',
    }));
  };

  if (screen === 'computer_setup') {
    return (
      <OfflineSetupView
        guestId={guestId}
        username={username}
        avatarId={avatarId}
        modeKind="vs_ai"
        onStartMatch={({ players }) => startOfflineMatch('COMPUTER', players)}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'pass_setup') {
    return (
      <OfflineSetupView
        guestId={guestId}
        username={username}
        avatarId={avatarId}
        modeKind="pass_and_play"
        onStartMatch={({ players }) => startOfflineMatch('PASS N PLAY', players)}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'online_menu') {
    return (
      <OnlineRoomView
        serverOnline={serverOnline}
        errorMsg={roomError}
        initialJoinCode={joinCodeFromUrl}
        onCreateRoom={handleCreateOnlineRoom}
        onJoinRoom={handleJoinOnlineRoom}
        onBack={() => {
          setRoomError(null);
          setScreen('home');
        }}
      />
    );
  }

  if (screen === 'offline_game' && offlineGame) {
    const localHumanIds = offlineGame.players.filter((p) => !p.isAI).map((p) => p.id);
    return (
      <GameArena
        modeLabel={offlineModeLabel}
        game={offlineGame}
        localPlayerIds={localHumanIds}
        isOnline={false}
        sfxEnabled={settings.audio.sfx}
        musicEnabled={settings.audio.music}
        musicTheme={settings.audio.musicTheme ?? 'royal_lounge'}
        gameSpeed={settings.gameSpeed}
        onToggleSfx={toggleSfx}
        onToggleMusic={toggleMusic}
        onCycleMusicTheme={cycleMusicTheme}
        onToggleSpeed={toggleGameSpeed}
        onRollDice={() => {
          const current = offlineGame.players[offlineGame.currentTurnIndex];
          if (!current || current.isAI) return;
          const dice = Math.floor(Math.random() * 6) + 1;
          setOfflineGame(applyDiceRoll(offlineGame, current.id, dice).state);
        }}
        onMoveToken={(tokenId) => {
          const current = offlineGame.players[offlineGame.currentTurnIndex];
          if (!current || current.isAI) return;
          setOfflineGame(applyTokenMove(offlineGame, current.id, tokenId).state);
        }}
        onPlayAgain={() =>
          startOfflineMatch(
            offlineModeLabel,
            offlineGame.players.map((p) => ({
              id: p.id,
              name: p.name,
              avatarId: p.avatarId,
              color: p.color,
              isAI: p.isAI,
              aiDifficulty: p.aiDifficulty,
            }))
          )
        }
        onLeave={() => {
          setOfflineGame(null);
          setScreen('home');
        }}
      />
    );
  }

  if (screen === 'room_lobby' && activeRoom) {
    return (
      <RoomLobbyView
        room={activeRoom}
        myGuestId={guestId}
        onUpdateMaxPlayers={(maxPlayers) => sendWs({ type: 'room:settings', maxPlayers })}
        onKickPlayer={(targetId) => sendWs({ type: 'room:kick', targetId })}
        onStartGame={() => sendWs({ type: 'room:start' })}
        onLeaveRoom={() => {
          sendWs({ type: 'room:leave' });
          setActiveRoom(null);
          setRoomSessionToken(null);
          setScreen('home');
        }}
      />
    );
  }

  if (screen === 'online_game' && activeRoom?.game) {
    return (
      <GameArena
        modeLabel={`ROOM ${activeRoom.code}`}
        game={activeRoom.game}
        localPlayerIds={[guestId]}
        isOnline={true}
        sfxEnabled={settings.audio.sfx}
        musicEnabled={settings.audio.music}
        musicTheme={settings.audio.musicTheme ?? 'royal_lounge'}
        gameSpeed={settings.gameSpeed}
        onToggleSfx={toggleSfx}
        onToggleMusic={toggleMusic}
        onCycleMusicTheme={cycleMusicTheme}
        onToggleSpeed={toggleGameSpeed}
        onRollDice={() => sendWs({ type: 'game:roll' })}
        onMoveToken={(tokenId) => sendWs({ type: 'game:move', tokenId })}
        onLeave={() => {
          sendWs({ type: 'room:leave' });
          setActiveRoom(null);
          setRoomSessionToken(null);
          setScreen('home');
        }}
      />
    );
  }

  // HOME SCREEN: Deep Blue Royal Gaming Theme + ONLY THREE MAIN BUTTONS
  return (
    <div
      dir={settings.language === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen royal-arena-bg text-white flex flex-col justify-between relative overflow-hidden"
    >
      {/* Top Bar: Guest Name Badge & Music / Settings */}
      <header className="relative z-10 max-w-2xl w-full mx-auto px-4 pt-4 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setDraftName(username);
            setEditingGuest(true);
          }}
          className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-2xl border-2 border-amber-400/80 bg-blue-900/90 hover:bg-blue-800 transition-colors cursor-pointer shadow-lg"
        >
          <AvatarBadge avatarId={avatarId} name={username} size="sm" />
          <span className="text-sm font-bold text-white max-w-[130px] truncate">{username}</span>
          <Pencil size={13} className="text-amber-300 shrink-0" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              toggleMusic();
            }}
            aria-label={settings.audio.music ? 'Mute background music' : 'Play background music'}
            className="relative w-11 h-11 rounded-2xl border-2 border-amber-400/80 bg-blue-900/90 hover:bg-blue-800 p-1.5 flex items-center justify-center cursor-pointer shadow-lg transition-transform active:scale-95"
          >
            <MusicIcon
              className={`w-full h-full transition-opacity ${
                settings.audio.music ? 'opacity-100' : 'opacity-40 grayscale'
              }`}
            />
            {!settings.audio.music && (
              <span className="absolute w-7 h-0.5 bg-red-500 rotate-45 rounded-full pointer-events-none" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setShowSettings(true);
            }}
            aria-label={strings.settings}
            className="w-11 h-11 rounded-2xl border-2 border-amber-400/80 bg-blue-900/90 hover:bg-blue-800 p-1.5 flex items-center justify-center cursor-pointer shadow-lg transition-transform active:scale-95"
          >
            <SettingsIcon className="w-full h-full" />
          </button>
        </div>
      </header>

      {/* Main Centered Logo + ONLY 3 Main Play Buttons */}
      <main className="relative z-10 max-w-md w-full mx-auto px-5 py-6 flex-1 flex flex-col items-center justify-center gap-7">
        {/* Simple App Logo Section */}
        <div className="text-center space-y-2.5">
          <div className="w-28 h-28 mx-auto rounded-3xl border-2 border-amber-300 shadow-[0_10px_28px_rgba(0,0,0,0.6)] overflow-hidden bg-[#060f2b]">
            <img
              src={GAME_ASSETS.logo}
              alt="Ludo Royale Logo"
              className="w-full h-full object-cover"
            />
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-amber-400 to-amber-500 drop-shadow-[0_3px_0_rgba(0,0,0,0.65)]">
            LUDO ROYALE
          </h1>
        </div>

        {/* ONLY THREE MAIN PLAY OPTIONS */}
        <div className="w-full space-y-4">
          {/* 1. COMPUTER */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setScreen('computer_setup');
            }}
            className="w-full glossy-gold-card rounded-3xl bg-gradient-to-b from-sky-400/90 via-blue-600/95 to-blue-900/95 px-5 py-3.5 flex items-center gap-4 text-left hover:brightness-110 transition-all cursor-pointer"
          >
            <div className="w-16 h-16 rounded-2xl bg-blue-950/65 border border-amber-300/70 p-1.5 flex items-center justify-center shrink-0">
              <ComputerIcon className="w-full h-full" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xl font-extrabold tracking-wide text-white drop-shadow-xs">
                {strings.computer}
              </div>
              <p className="text-xs text-blue-100 mt-0.5">{strings.computerDesc}</p>
            </div>
          </button>

          {/* 2. PASS N PLAY */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setScreen('pass_setup');
            }}
            className="w-full glossy-gold-card rounded-3xl bg-gradient-to-b from-emerald-400/90 via-emerald-600/95 to-emerald-800/95 px-5 py-3.5 flex items-center gap-4 text-left hover:brightness-110 transition-all cursor-pointer"
          >
            <div className="w-16 h-16 rounded-2xl bg-emerald-950/65 border border-amber-300/70 p-1.5 flex items-center justify-center shrink-0">
              <PassNPlayIcon className="w-full h-full" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xl font-extrabold tracking-wide text-white drop-shadow-xs">
                {strings.passNPlay}
              </div>
              <p className="text-xs text-emerald-50 mt-0.5">{strings.passNPlayDesc}</p>
            </div>
          </button>

          {/* 3. ONLINE ROOM */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setRoomError(null);
              setScreen('online_menu');
            }}
            className="w-full glossy-gold-card rounded-3xl bg-gradient-to-b from-amber-300/95 via-amber-500/95 to-amber-700/95 px-5 py-3.5 flex items-center gap-4 text-left hover:brightness-110 transition-all cursor-pointer"
          >
            <div className="w-16 h-16 rounded-2xl bg-blue-950/75 border border-amber-200/80 p-1.5 flex items-center justify-center shrink-0">
              <OnlineRoomIcon className="w-full h-full" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xl font-extrabold tracking-wide text-slate-950">
                {strings.onlineRoom}
              </div>
              <p className="text-xs font-semibold text-slate-900/85 mt-0.5">
                {strings.onlineRoomDesc}
              </p>
            </div>
          </button>
        </div>
      </main>

      {/* Minimal Guest Name & Avatar Quick Editor Modal */}
      {editingGuest && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-blue-900 to-blue-950 p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-extrabold text-amber-300">Player Profile</h2>
            <input
              type="text"
              maxLength={20}
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="Enter player name..."
              className="w-full h-11 px-3.5 rounded-xl border border-blue-600 bg-blue-950 text-sm font-semibold text-white"
            />
            <div className="grid grid-cols-4 gap-2">
              {AVATAR_OPTIONS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvatarId(av.id)}
                  className={`p-1.5 rounded-xl border flex items-center justify-center cursor-pointer ${
                    avatarId === av.id
                      ? 'border-amber-300 bg-amber-400/20'
                      : 'border-blue-700 bg-blue-950/60'
                  }`}
                >
                  <AvatarBadge avatarId={av.id} name={av.name} size="sm" />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setEditingGuest(false)}
                className="flex-1 h-10 rounded-xl bg-blue-800 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveGuest}
                className="flex-1 h-10 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Check size={14} /> Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Minimal Settings Modal */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onUpdate={setSettings}
          onReset={() => setSettings(resetLocalGameSettings())}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
