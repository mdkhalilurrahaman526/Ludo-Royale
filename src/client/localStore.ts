import type { AppLanguage } from '../shared/catalog.ts';
import type { AudioSettings } from './soundEngine.ts';

const GUEST_STORAGE_KEY = 'ludo_royale_guest_prefs_v2';
const SETTINGS_STORAGE_KEY = 'ludo_royale_settings_v3';

export const APP_VERSION = '1.0';

export interface LocalGuestPrefs {
  guestId: string;
  username: string;
  avatarId: string;
}

export type GameSpeed = 'normal' | 'fast';

export interface AppSettingsData {
  audio: AudioSettings;
  language: AppLanguage;
  gameSpeed: GameSpeed;
}

export const DEFAULT_SETTINGS: AppSettingsData = {
  audio: { sfx: true, music: true, vibration: true, musicTheme: 'royal_lounge' },
  language: 'en',
  gameSpeed: 'normal',
};

function generateRandomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function loadGuestPrefs(): LocalGuestPrefs {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalGuestPrefs>;
      if (parsed.guestId && /^guest-[a-f0-9]{12,24}$/.test(parsed.guestId)) {
        return {
          guestId: parsed.guestId,
          username: parsed.username || 'Player 1',
          avatarId: parsed.avatarId || 'royal_champion',
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  const freshId = `guest-${generateRandomHex(8)}`;
  const prefs: LocalGuestPrefs = {
    guestId: freshId,
    username: `Player_${freshId.slice(-4).toUpperCase()}`,
    avatarId: 'royal_champion',
  };
  saveGuestPrefs(prefs);
  return prefs;
}

export function saveGuestPrefs(prefs: LocalGuestPrefs): void {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}

export function loadAppSettings(): AppSettingsData {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettingsData>;
      return {
        audio: {
          ...DEFAULT_SETTINGS.audio,
          ...(parsed.audio ?? {}),
        },
        language: parsed.language ?? DEFAULT_SETTINGS.language,
        gameSpeed: parsed.gameSpeed === 'fast' ? 'fast' : 'normal',
      };
    }
  } catch {
    // Ignore
  }
  return { ...DEFAULT_SETTINGS, audio: { ...DEFAULT_SETTINGS.audio } };
}

export function saveAppSettings(settings: AppSettingsData): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function resetLocalGameSettings(): AppSettingsData {
  const fresh: AppSettingsData = {
    audio: { ...DEFAULT_SETTINGS.audio },
    language: 'en',
    gameSpeed: 'normal',
  };
  saveAppSettings(fresh);
  return fresh;
}
