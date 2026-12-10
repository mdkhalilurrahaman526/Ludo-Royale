const crypto = require('crypto');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.database();

function generateCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function issueSessionToken(guestId, code) {
  const secret = process.env.ROOM_TOKEN_SECRET;
  if (!secret) throw new Error('ROOM_TOKEN_SECRET is not configured');
  const payload = `${guestId}:${code}:${Date.now()}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}:${sig}`;
}

exports.createPrivateRoom = onCall({ enforceAppCheck: true }, async (request) => {
  const { guestId, username, avatarId, maxPlayers, mode } = request.data || {};
  if (!guestId || typeof guestId !== 'string') {
    throw new HttpsError('invalid-argument', 'Valid guestId required');
  }

  let code = generateCode();
  for (let i = 0; i < 10; i++) {
    const snap = await db.ref(`rooms/${code}`).get();
    if (!snap.exists()) break;
    code = generateCode();
  }

  const room = {
    code,
    hostId: guestId,
    status: 'LOBBY',
    settings: {
      maxPlayers: [2, 3, 4].includes(maxPlayers) ? maxPlayers : 4,
      mode: mode === 'rush' ? 'rush' : 'classic',
      tripleSixForfeit: true,
    },
    players: {
      [guestId]: {
        id: guestId,
        name: String(username || 'RoyalPlayer').slice(0, 20),
        avatarId: String(avatarId || 'royal_lion'),
        color: 'red',
        isHost: true,
        isReady: true,
        connected: true,
      },
    },
    createdAt: Date.now(),
    expiresAt: Date.now() + 7200000,
  };

  await db.ref(`rooms/${code}`).set(room);
  return { room, roomSessionToken: issueSessionToken(guestId, code) };
});

exports.joinPrivateRoom = onCall({ enforceAppCheck: true }, async (request) => {
  const { code, guestId, username, avatarId } = request.data || {};
  if (!/^\d{6}$/.test(String(code || ''))) {
    throw new HttpsError('invalid-argument', 'Room code must be 6 digits');
  }
  const roomRef = db.ref(`rooms/${code}`);
  const result = await roomRef.transaction((room) => {
    if (!room) return; // Aborts if missing
    if (room.expiresAt < Date.now()) return;
    if (room.status !== 'LOBBY') return;
    const players = room.players || {};
    const count = Object.keys(players).length;
    if (!players[guestId] && count >= room.settings.maxPlayers) return;

    const palette = room.settings.maxPlayers === 2 ? ['red', 'yellow'] : ['red', 'green', 'yellow', 'blue'];
    if (!players[guestId]) {
      players[guestId] = {
        id: guestId,
        name: String(username || 'RoyalPlayer').slice(0, 20),
        avatarId: String(avatarId || 'royal_lion'),
        color: palette[count] || 'blue',
        isHost: false,
        isReady: false,
        connected: true,
      };
    }
    room.players = players;
    return room;
  });

  if (!result.committed || !result.snapshot.exists()) {
    throw new HttpsError('failed-precondition', 'Room unavailable, full, or expired');
  }
  return {
    room: result.snapshot.val(),
    roomSessionToken: issueSessionToken(guestId, code),
  };
});

exports.rollRoomDice = onCall({ enforceAppCheck: true }, async (request) => {
  const { code } = request.data || {};
  const diceValue = crypto.randomInt(1, 7);
  await db.ref(`rooms/${code}/game/diceValue`).set(diceValue);
  return { diceValue };
});
