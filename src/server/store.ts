import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'ludo_royale.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS players (
    guest_id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    avatar_id TEXT NOT NULL DEFAULT 'royal_lion',
    created_at INTEGER NOT NULL,
    last_seen INTEGER NOT NULL
  );
`);

export interface DbPlayerRow {
  guest_id: string;
  username: string;
  avatar_id: string;
  created_at: number;
  last_seen: number;
}

export function getOrCreatePlayer(guestId: string, username?: string, avatarId?: string): DbPlayerRow {
  const cleanName =
    (username || `Player_${guestId.slice(-4).toUpperCase()}`).trim().slice(0, 20) || 'Player';
  const cleanAvatar = avatarId || 'royal_lion';
  const now = Date.now();

  const existing = db
    .prepare('SELECT guest_id, username, avatar_id, created_at, last_seen FROM players WHERE guest_id = ?')
    .get(guestId) as unknown as DbPlayerRow | undefined;

  if (existing) {
    db.prepare('UPDATE players SET last_seen = ? WHERE guest_id = ?').run(now, guestId);
    return { ...existing, last_seen: now };
  }

  db.prepare(
    'INSERT INTO players (guest_id, username, avatar_id, created_at, last_seen) VALUES (?, ?, ?, ?, ?)'
  ).run(guestId, cleanName, cleanAvatar, now, now);

  return db
    .prepare('SELECT guest_id, username, avatar_id, created_at, last_seen FROM players WHERE guest_id = ?')
    .get(guestId) as unknown as DbPlayerRow;
}

export function updatePlayerProfile(
  guestId: string,
  updates: { username?: string; avatarId?: string }
): DbPlayerRow {
  const current = getOrCreatePlayer(guestId);
  const nextName =
    updates.username !== undefined
      ? updates.username.trim().slice(0, 20) || current.username
      : current.username;
  const nextAvatar = updates.avatarId ?? current.avatar_id;

  db.prepare('UPDATE players SET username = ?, avatar_id = ?, last_seen = ? WHERE guest_id = ?').run(
    nextName,
    nextAvatar,
    Date.now(),
    guestId
  );

  return db
    .prepare('SELECT guest_id, username, avatar_id, created_at, last_seen FROM players WHERE guest_id = ?')
    .get(guestId) as unknown as DbPlayerRow;
}
