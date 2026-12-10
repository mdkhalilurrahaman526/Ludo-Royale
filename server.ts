import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { getOrCreatePlayer, updatePlayerProfile } from './src/server/store.ts';
import {
  applyDiceRoll,
  applyTokenMove,
  createGameState,
  getColorsForPlayerCount,
  getSingleAutoMoveTokenId,
  skipTurnOnTimeout,
} from './src/shared/ludoEngine.ts';
import type { GameMode, PlayerColor, RoomSettings, RoomState } from './src/shared/ludoTypes.ts';

dotenv.config();

const PORT = 3000;
const ROOM_TTL_MS = 2 * 60 * 60 * 1000;

interface GuestSession {
  token: string;
  guestId: string;
  createdAt: number;
}

interface RoomSession {
  token: string;
  guestId: string;
  roomCode: string;
}

const guestSessions = new Map<string, GuestSession>();
const roomSessions = new Map<string, RoomSession>();
const rooms = new Map<string, RoomState>();
const roomSockets = new Map<string, Set<WebSocket>>();
const guestSockets = new Map<string, Set<WebSocket>>();
const socketContext = new WeakMap<WebSocket, { guestId?: string; roomCode?: string }>();
const joinAttemptsByIp = new Map<string, number[]>();

function getBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function requireGuest(req: express.Request, res: express.Response): GuestSession | null {
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Missing guest session token' });
    return null;
  }
  const session = guestSessions.get(token);
  if (!session) {
    res.status(401).json({ error: 'Invalid or expired guest session' });
    return null;
  }
  return session;
}

function generateUniqueRoomCode(): string {
  for (let i = 0; i < 40; i++) {
    const code = String(crypto.randomInt(100000, 1000000));
    if (!rooms.has(code)) return code;
  }
  throw new Error('Unable to allocate unique room code');
}

function checkJoinRateLimit(ip: string): boolean {
  const now = Date.now();
  const recent = (joinAttemptsByIp.get(ip) ?? []).filter((t) => now - t < 60_000);
  joinAttemptsByIp.set(ip, recent);
  return recent.length < 10;
}

function recordFailedJoinAttempt(ip: string): void {
  const now = Date.now();
  const recent = (joinAttemptsByIp.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  joinAttemptsByIp.set(ip, recent);
}

function broadcastToRoom(code: string, payload: unknown): void {
  const sockets = roomSockets.get(code);
  if (!sockets) return;
  const serialized = JSON.stringify(payload);
  for (const ws of sockets) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    }
  }
}

function sendToGuest(guestId: string, payload: unknown): void {
  const sockets = guestSockets.get(guestId);
  if (!sockets) return;
  const serialized = JSON.stringify(payload);
  for (const ws of sockets) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    }
  }
}

function issueRoomSession(guestId: string, roomCode: string): string {
  const token = crypto.randomBytes(24).toString('hex');
  roomSessions.set(token, { token, guestId, roomCode });
  return token;
}

function assignColorsToLobby(room: RoomState): void {
  const colors = getColorsForPlayerCount(room.settings.maxPlayers);
  room.players.forEach((p, idx) => {
    p.color = colors[idx] ?? ('blue' as PlayerColor);
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '128kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  // Guest session (zero login or registration)
  app.post('/api/guest/session', (req, res) => {
    const body = (req.body ?? {}) as { guestId?: string; username?: string; avatarId?: string };
    const requestedId =
      typeof body.guestId === 'string' && /^guest-[a-f0-9]{12,24}$/.test(body.guestId)
        ? body.guestId
        : `guest-${crypto.randomBytes(8).toString('hex')}`;

    const row = getOrCreatePlayer(requestedId, body.username, body.avatarId);
    const token = crypto.randomBytes(24).toString('hex');
    guestSessions.set(token, {
      token,
      guestId: row.guest_id,
      createdAt: Date.now(),
    });

    res.json({
      guestToken: token,
      profile: {
        guestId: row.guest_id,
        username: row.username,
        avatarId: row.avatar_id,
      },
    });
  });

  app.patch('/api/guest/profile', (req, res) => {
    const session = requireGuest(req, res);
    if (!session) return;
    const body = (req.body ?? {}) as { username?: string; avatarId?: string };
    const updated = updatePlayerProfile(session.guestId, {
      username: typeof body.username === 'string' ? body.username : undefined,
      avatarId: typeof body.avatarId === 'string' ? body.avatarId : undefined,
    });
    res.json({
      profile: {
        guestId: updated.guest_id,
        username: updated.username,
        avatarId: updated.avatar_id,
      },
    });
  });

  // Private 6-Digit Rooms
  app.post('/api/rooms/create', (req, res) => {
    const session = requireGuest(req, res);
    if (!session) return;
    const player = getOrCreatePlayer(session.guestId);
    const body = (req.body ?? {}) as Partial<RoomSettings>;
    const maxPlayers: 2 | 3 | 4 =
      body.maxPlayers === 2 || body.maxPlayers === 3 ? body.maxPlayers : 4;
    const mode: GameMode = body.mode === 'rush' ? 'rush' : 'classic';

    const code = generateUniqueRoomCode();
    const now = Date.now();
    const colors = getColorsForPlayerCount(maxPlayers);

    const room: RoomState = {
      code,
      hostId: player.guest_id,
      status: 'LOBBY',
      settings: {
        maxPlayers,
        mode,
        tripleSixForfeit: true,
        turnTimeoutSeconds: 25,
      },
      players: [
        {
          id: player.guest_id,
          name: player.username,
          avatarId: player.avatar_id,
          color: colors[0],
          isHost: true,
          isReady: true,
          connected: true,
          joinedAt: now,
        },
      ],
      game: null,
      chat: [],
      createdAt: now,
      expiresAt: now + ROOM_TTL_MS,
    };

    rooms.set(code, room);
    const roomSessionToken = issueRoomSession(player.guest_id, code);
    res.json({ room, roomSessionToken });
  });

  app.post('/api/rooms/join', (req, res) => {
    const session = requireGuest(req, res);
    if (!session) return;
    const ip = req.ip || 'unknown';
    if (!checkJoinRateLimit(ip)) {
      res.status(429).json({ error: 'Too many invalid room code attempts. Wait 60 seconds.' });
      return;
    }

    const rawCode = String((req.body as { code?: string })?.code ?? '').trim();
    if (!/^\d{6}$/.test(rawCode)) {
      recordFailedJoinAttempt(ip);
      res.status(400).json({ error: 'Room code must be 6 digits.' });
      return;
    }

    const room = rooms.get(rawCode);
    if (!room) {
      recordFailedJoinAttempt(ip);
      res.status(404).json({ error: 'Invalid room code. Room not found.' });
      return;
    }

    if (room.expiresAt < Date.now()) {
      rooms.delete(rawCode);
      res.status(410).json({ error: 'This room has expired.' });
      return;
    }

    const player = getOrCreatePlayer(session.guestId);
    const existing = room.players.find((p) => p.id === player.guest_id);
    if (existing) {
      existing.connected = true;
      existing.name = player.username;
      existing.avatarId = player.avatar_id;
      const roomSessionToken = issueRoomSession(player.guest_id, rawCode);
      broadcastToRoom(rawCode, { type: 'room:state', room });
      res.json({ room, roomSessionToken });
      return;
    }

    if (room.status !== 'LOBBY') {
      res.status(409).json({ error: 'This match has already started.' });
      return;
    }

    if (room.players.length >= room.settings.maxPlayers) {
      res.status(409).json({ error: 'Room is full.' });
      return;
    }

    const colors = getColorsForPlayerCount(room.settings.maxPlayers);
    room.players.push({
      id: player.guest_id,
      name: player.username,
      avatarId: player.avatar_id,
      color: colors[room.players.length],
      isHost: false,
      isReady: true,
      connected: true,
      joinedAt: Date.now(),
    });

    const roomSessionToken = issueRoomSession(player.guest_id, rawCode);
    broadcastToRoom(rawCode, { type: 'room:state', room });
    res.json({ room, roomSessionToken });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    socketContext.set(ws, {});

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const ctx = socketContext.get(ws) ?? {};

      if (msg.type === 'auth') {
        const guestToken = String(msg.guestToken ?? '');
        const session = guestSessions.get(guestToken);
        if (!session) {
          ws.send(JSON.stringify({ type: 'error', message: 'Invalid guest token' }));
          return;
        }
        ctx.guestId = session.guestId;
        socketContext.set(ws, ctx);
        let set = guestSockets.get(session.guestId);
        if (!set) {
          set = new Set();
          guestSockets.set(session.guestId, set);
        }
        set.add(ws);
        ws.send(JSON.stringify({ type: 'auth:ok', guestId: session.guestId }));
        return;
      }

      if (msg.type === 'room:subscribe') {
        const roomSessionToken = String(msg.roomSessionToken ?? '');
        const rs = roomSessions.get(roomSessionToken);
        if (!rs || (ctx.guestId && rs.guestId !== ctx.guestId)) {
          ws.send(JSON.stringify({ type: 'error', message: 'Invalid room authorization token' }));
          return;
        }
        const room = rooms.get(rs.roomCode);
        if (!room) {
          ws.send(JSON.stringify({ type: 'error', message: 'Room no longer exists' }));
          return;
        }

        ctx.guestId = rs.guestId;
        ctx.roomCode = rs.roomCode;
        socketContext.set(ws, ctx);

        let rSet = roomSockets.get(rs.roomCode);
        if (!rSet) {
          rSet = new Set();
          roomSockets.set(rs.roomCode, rSet);
        }
        rSet.add(ws);

        const slot = room.players.find((p) => p.id === rs.guestId);
        if (slot) slot.connected = true;
        if (room.game) {
          const gSlot = room.game.players.find((p) => p.id === rs.guestId);
          if (gSlot) gSlot.connected = true;
        }
        broadcastToRoom(room.code, { type: 'room:state', room });
        return;
      }

      if (!ctx.guestId || !ctx.roomCode) return;
      const room = rooms.get(ctx.roomCode);
      if (!room) return;

      if (msg.type === 'room:ready' && room.status === 'LOBBY') {
        const slot = room.players.find((p) => p.id === ctx.guestId);
        if (slot) {
          slot.isReady = Boolean(msg.ready);
          broadcastToRoom(room.code, { type: 'room:state', room });
        }
        return;
      }

      if (msg.type === 'room:settings' && room.status === 'LOBBY' && room.hostId === ctx.guestId) {
        const nextMax =
          msg.maxPlayers === 2 || msg.maxPlayers === 3 || msg.maxPlayers === 4
            ? msg.maxPlayers
            : room.settings.maxPlayers;
        if (nextMax >= room.players.length) {
          room.settings.maxPlayers = nextMax;
          assignColorsToLobby(room);
        }
        broadcastToRoom(room.code, { type: 'room:state', room });
        return;
      }

      if (msg.type === 'room:kick' && room.status === 'LOBBY' && room.hostId === ctx.guestId) {
        const targetId = String(msg.targetId ?? '');
        if (targetId && targetId !== room.hostId) {
          room.players = room.players.filter((p) => p.id !== targetId);
          assignColorsToLobby(room);
          sendToGuest(targetId, { type: 'room:kicked', code: room.code });
          broadcastToRoom(room.code, { type: 'room:state', room });
        }
        return;
      }

      if (msg.type === 'room:start' && room.status === 'LOBBY' && room.hostId === ctx.guestId) {
        if (room.players.length < 2) {
          ws.send(JSON.stringify({ type: 'error', message: 'At least 2 players required to start' }));
          return;
        }
        room.status = 'PLAYING';
        room.game = createGameState({
          matchId: `match-${room.code}-${Date.now()}`,
          players: room.players.map((p) => ({
            id: p.id,
            name: p.name,
            avatarId: p.avatarId,
            color: p.color,
            isAI: false,
            isHost: p.isHost,
            connected: p.connected,
          })),
          mode: room.settings.mode,
          tripleSixForfeit: room.settings.tripleSixForfeit,
          turnTimeoutSeconds: room.settings.turnTimeoutSeconds,
        });
        broadcastToRoom(room.code, { type: 'room:state', room });
        return;
      }

      if (msg.type === 'room:leave') {
        roomSockets.get(room.code)?.delete(ws);
        ctx.roomCode = undefined;
        socketContext.set(ws, ctx);

        if (room.status === 'LOBBY') {
          room.players = room.players.filter((p) => p.id !== ctx.guestId);
          if (room.players.length === 0) {
            rooms.delete(room.code);
            roomSockets.delete(room.code);
            return;
          }
          if (room.hostId === ctx.guestId) {
            room.hostId = room.players[0].id;
            room.players[0].isHost = true;
            room.players[0].isReady = true;
          }
          assignColorsToLobby(room);
          broadcastToRoom(room.code, { type: 'room:state', room });
        } else {
          const slot = room.players.find((p) => p.id === ctx.guestId);
          if (slot) slot.connected = false;
          if (room.game) {
            const gSlot = room.game.players.find((p) => p.id === ctx.guestId);
            if (gSlot) gSlot.connected = false;
          }
          broadcastToRoom(room.code, { type: 'room:state', room });
        }
        return;
      }

      if (msg.type === 'game:roll' && room.status === 'PLAYING' && room.game) {
        try {
          const diceValue = crypto.randomInt(1, 7);
          const result = applyDiceRoll(
            room.game,
            ctx.guestId,
            diceValue,
            room.settings.turnTimeoutSeconds
          );
          room.game = result.state;
          broadcastToRoom(room.code, {
            type: 'game:rolled',
            playerId: ctx.guestId,
            diceValue,
            autoPassed: result.autoPassed,
            tripleSixForfeited: result.tripleSixForfeited,
          });
          broadcastToRoom(room.code, { type: 'room:state', room });

          const singleTokenId = getSingleAutoMoveTokenId(room.game);
          if (singleTokenId !== null) {
            const roomCode = room.code;
            const rollerId = ctx.guestId;
            const expectedTurn = room.game.turnNumber;
            setTimeout(() => {
              const liveRoom = rooms.get(roomCode);
              if (!liveRoom || liveRoom.status !== 'PLAYING' || !liveRoom.game) return;
              if (liveRoom.game.turnNumber !== expectedTurn) return;
              const autoId = getSingleAutoMoveTokenId(liveRoom.game);
              if (autoId !== singleTokenId) return;
              try {
                const moved = applyTokenMove(
                  liveRoom.game,
                  rollerId,
                  autoId,
                  liveRoom.settings.turnTimeoutSeconds
                );
                liveRoom.game = moved.state;
                if (liveRoom.game.phase === 'GAME_OVER') {
                  liveRoom.status = 'FINISHED';
                }
                broadcastToRoom(roomCode, { type: 'game:moved', move: moved.move });
                broadcastToRoom(roomCode, { type: 'room:state', room: liveRoom });
              } catch {
                // Ignore if turn already resolved
              }
            }, 550);
          }
        } catch (err) {
          ws.send(JSON.stringify({ type: 'error', message: (err as Error).message }));
        }
        return;
      }

      if (msg.type === 'game:move' && room.status === 'PLAYING' && room.game) {
        try {
          const tokenId = Number(msg.tokenId);
          const result = applyTokenMove(
            room.game,
            ctx.guestId,
            tokenId,
            room.settings.turnTimeoutSeconds
          );
          room.game = result.state;
          if (room.game.phase === 'GAME_OVER') {
            room.status = 'FINISHED';
          }
          broadcastToRoom(room.code, { type: 'game:moved', move: result.move });
          broadcastToRoom(room.code, { type: 'room:state', room });
        } catch (err) {
          ws.send(JSON.stringify({ type: 'error', message: (err as Error).message }));
        }
      }
    });

    ws.on('close', () => {
      const ctx = socketContext.get(ws);
      if (!ctx) return;
      if (ctx.guestId) {
        guestSockets.get(ctx.guestId)?.delete(ws);
        if ((guestSockets.get(ctx.guestId)?.size ?? 0) === 0) {
          guestSockets.delete(ctx.guestId);
        }
      }
      if (ctx.roomCode) {
        roomSockets.get(ctx.roomCode)?.delete(ws);
        const room = rooms.get(ctx.roomCode);
        if (room && ctx.guestId) {
          const slot = room.players.find((p) => p.id === ctx.guestId);
          if (slot) slot.connected = false;
          if (room.game) {
            const gSlot = room.game.players.find((p) => p.id === ctx.guestId);
            if (gSlot) gSlot.connected = false;
          }
          broadcastToRoom(room.code, { type: 'room:state', room });
        }
      }
    });
  });

  // Authoritative Turn Timeout & Room Cleanup Watchdog
  setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      if (
        room.expiresAt < now ||
        (room.status === 'FINISHED' && room.game?.finishedAt && now - room.game.finishedAt > 10 * 60_000)
      ) {
        rooms.delete(code);
        roomSockets.delete(code);
        continue;
      }

      if (
        room.status === 'PLAYING' &&
        room.game &&
        room.game.phase !== 'GAME_OVER' &&
        room.game.turnDeadline &&
        now > room.game.turnDeadline
      ) {
        const activePlayer = room.game.players[room.game.currentTurnIndex];
        if (!activePlayer) continue;
        try {
          if (room.game.phase === 'WAITING_FOR_ROLL') {
            room.game = skipTurnOnTimeout(
              room.game,
              room.settings.turnTimeoutSeconds,
              now
            );
            broadcastToRoom(code, { type: 'room:state', room });
          } else if (room.game.phase === 'WAITING_FOR_MOVE') {
            const singleId = getSingleAutoMoveTokenId(room.game);
            if (singleId !== null) {
              const moved = applyTokenMove(
                room.game,
                activePlayer.id,
                singleId,
                room.settings.turnTimeoutSeconds,
                now
              );
              room.game = moved.state;
              if (room.game.phase === 'GAME_OVER') room.status = 'FINISHED';
            } else {
              room.game = skipTurnOnTimeout(
                room.game,
                room.settings.turnTimeoutSeconds,
                now
              );
            }
            broadcastToRoom(code, { type: 'room:state', room });
          }
        } catch {
          // Ignore race errors
        }
      }
    }
  }, 1000);

  if (!fs.existsSync(path.resolve(process.cwd(), 'data'))) {
    fs.mkdirSync(path.resolve(process.cwd(), 'data'), { recursive: true });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Ludo Royale server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
