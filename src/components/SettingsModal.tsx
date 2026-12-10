import { RotateCcw, X } from 'lucide-react';
import { APP_VERSION, type AppSettingsData } from '../client/localStore.ts';
import { soundEngine, type MusicTheme } from '../client/soundEngine.ts';
import { LANGUAGE_OPTIONS, UI_STRINGS, type AppLanguage } from '../shared/catalog.ts';
import { MusicIcon, SettingsIcon, SoundIcon } from './RoyaleIcons.tsx';

interface SettingsModalProps {
  settings: AppSettingsData;
  onUpdate: (next: AppSettingsData) => void;
  onReset: () => void;
  onClose: () => void;
}

const MUSIC_THEMES: Array<{ id: MusicTheme; label: string }> = [
  { id: 'royal_lounge', label: 'Royal Lounge' },
  { id: 'starlight', label: 'Starlight' },
  { id: 'zen_breeze', label: 'Zen Breeze' },
];

export function SettingsModal({ settings, onUpdate, onReset, onClose }: SettingsModalProps) {
  const strings = UI_STRINGS[settings.language];

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-blue-900 to-blue-950 text-white p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-blue-700/80">
          <div className="flex items-center gap-2.5">
            <SettingsIcon className="w-7 h-7" />
            <h2 className="text-lg font-extrabold text-amber-300">{strings.settings}</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="Close settings"
            className="p-1.5 rounded-lg text-blue-200 hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3">
          {(
            [
              { key: 'sfx', label: strings.sound },
              { key: 'music', label: strings.music },
              { key: 'vibration', label: strings.vibration },
            ] as const
          ).map((item) => (
            <div
              key={item.key}
              className="px-3.5 py-2.5 rounded-xl bg-blue-950/70 border border-blue-700/70 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5">
                {item.key === 'sfx' && <SoundIcon className="w-6 h-6 shrink-0" muted={!settings.audio.sfx} />}
                {item.key === 'music' && <MusicIcon className="w-6 h-6 shrink-0" />}
                <span className="text-sm font-semibold">{item.label}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onUpdate({
                    ...settings,
                    audio: { ...settings.audio, [item.key]: !settings.audio[item.key] },
                  });
                }}
                className={`h-8 px-3.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                  settings.audio[item.key]
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-blue-800 text-blue-300'
                }`}
              >
                {settings.audio[item.key] ? 'ON' : 'OFF'}
              </button>
            </div>
          ))}

          {/* Calm Music Theme */}
          <div className="px-3.5 py-2.5 rounded-xl bg-blue-950/70 border border-blue-700/70 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">Music Melody</span>
            <select
              value={settings.audio.musicTheme ?? 'royal_lounge'}
              onChange={(e) =>
                onUpdate({
                  ...settings,
                  audio: { ...settings.audio, musicTheme: e.target.value as MusicTheme },
                })
              }
              className="h-8 px-2.5 rounded-lg bg-blue-800 border border-blue-600 text-xs font-bold text-white"
            >
              {MUSIC_THEMES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* Language Selection */}
          <div className="px-3.5 py-2.5 rounded-xl bg-blue-950/70 border border-blue-700/70 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">{strings.language}</span>
            <select
              value={settings.language}
              onChange={(e) =>
                onUpdate({ ...settings, language: e.target.value as AppLanguage })
              }
              className="h-8 px-2.5 rounded-lg bg-blue-800 border border-blue-600 text-xs font-bold text-white"
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang.id} value={lang.id}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onReset();
          }}
          className="w-full h-10 rounded-xl border border-amber-400/60 bg-blue-900/80 hover:bg-blue-800 text-xs font-bold text-amber-200 inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw size={14} />
          <span>{strings.resetSettings}</span>
        </button>

        <div className="text-center text-xs text-blue-300 pt-1">
          {strings.appVersion}: <span className="font-mono font-bold text-amber-300">v{APP_VERSION}</span>
        </div>
      </div>
    </div>
  );
}
