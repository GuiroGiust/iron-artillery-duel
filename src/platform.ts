import { DEFAULT_CUSTOMIZATION, sanitizeCustomization } from './customization';
import { TankCustomization } from './types';

const memoryFallback = new Map<string, unknown>();

export interface SavedStats {
  wins: number;
  losses: number;
  bestTurns: number | null;
}

const DEFAULT_STATS: SavedStats = {
  wins: 0,
  losses: 0,
  bestTurns: null,
};

export function setTouchControls(_active: boolean): void {
  // Game uses dedicated, separated DRIVE (left) and AIM/FIRE (right) touch controls in GameHud.
  try {
    window.pillowfort?.gamepad?.setControls?.(null);
  } catch {
    // Ignore outside platform iframe
  }
}

export async function loadSavedStats(): Promise<SavedStats> {
  try {
    if (window.pillowfort?.storage?.get) {
      const data = await Promise.race([
        window.pillowfort.storage.get<SavedStats>('iron_duel_stats', DEFAULT_STATS),
        new Promise<SavedStats>((resolve) => setTimeout(() => resolve(DEFAULT_STATS), 400)),
      ]);
      return data ?? DEFAULT_STATS;
    }
  } catch {
    // Fall back to local/memory
  }

  try {
    const raw = window.localStorage.getItem('iron_duel_stats');
    if (raw) {
      return { ...DEFAULT_STATS, ...JSON.parse(raw) };
    }
  } catch {
    const mem = memoryFallback.get('iron_duel_stats') as SavedStats | undefined;
    if (mem) return mem;
  }
  return { ...DEFAULT_STATS };
}

export async function saveStats(stats: SavedStats): Promise<void> {
  memoryFallback.set('iron_duel_stats', stats);
  try {
    if (window.pillowfort?.storage?.set) {
      await window.pillowfort.storage.set('iron_duel_stats', stats);
      return;
    }
  } catch {
    // Fall back to localStorage
  }

  try {
    window.localStorage.setItem('iron_duel_stats', JSON.stringify(stats));
  } catch {
    // Sandboxed iframe without localStorage; memoryFallback already updated
  }
}

export interface AudioSettings {
  bgmVolume: number;
  sfxVolume: number;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  bgmVolume: 0.8,
  sfxVolume: 0.5,
};

const AUDIO_SETTINGS_KEY = 'iron_duel_audio_settings';

function sanitizeAudioSettings(raw: unknown): AudioSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const bgm =
    typeof obj.bgmVolume === 'number' && Number.isFinite(obj.bgmVolume)
      ? Math.max(0, Math.min(1, obj.bgmVolume))
      : DEFAULT_AUDIO_SETTINGS.bgmVolume;
  const sfx =
    typeof obj.sfxVolume === 'number' && Number.isFinite(obj.sfxVolume)
      ? Math.max(0, Math.min(1, obj.sfxVolume))
      : DEFAULT_AUDIO_SETTINGS.sfxVolume;
  return {
    bgmVolume: Number(bgm.toFixed(4)),
    sfxVolume: Number(sfx.toFixed(4)),
  };
}

export async function loadAudioSettings(): Promise<AudioSettings> {
  try {
    if (window.pillowfort?.storage?.get) {
      const data = await Promise.race([
        window.pillowfort.storage.get<AudioSettings>(AUDIO_SETTINGS_KEY, DEFAULT_AUDIO_SETTINGS),
        new Promise<AudioSettings>((resolve) => setTimeout(() => resolve({ ...DEFAULT_AUDIO_SETTINGS }), 400)),
      ]);
      return sanitizeAudioSettings(data);
    }
  } catch {
    // Fall back to local/memory
  }

  try {
    const raw = window.localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (raw) {
      return sanitizeAudioSettings(JSON.parse(raw));
    }
  } catch {
    const mem = memoryFallback.get(AUDIO_SETTINGS_KEY);
    if (mem) return sanitizeAudioSettings(mem);
  }
  return { ...DEFAULT_AUDIO_SETTINGS };
}

export async function saveAudioSettings(settings: AudioSettings): Promise<void> {
  const clean = sanitizeAudioSettings(settings);
  memoryFallback.set(AUDIO_SETTINGS_KEY, clean);
  try {
    if (window.pillowfort?.storage?.set) {
      await window.pillowfort.storage.set(AUDIO_SETTINGS_KEY, clean);
      return;
    }
  } catch {
    // Fall back to localStorage
  }

  try {
    window.localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(clean));
  } catch {
    // Sandboxed iframe without localStorage; memoryFallback already updated
  }
}

const CUSTOMIZATION_KEY = 'iron_duel_customization';

export async function loadCustomization(): Promise<TankCustomization> {
  try {
    if (window.pillowfort?.storage?.get) {
      const data = await Promise.race([
        window.pillowfort.storage.get<TankCustomization>(CUSTOMIZATION_KEY, DEFAULT_CUSTOMIZATION),
        new Promise<TankCustomization>((resolve) => setTimeout(() => resolve({ ...DEFAULT_CUSTOMIZATION }), 400)),
      ]);
      return sanitizeCustomization(data);
    }
  } catch {
    // Fall back to local/memory
  }

  try {
    const raw = window.localStorage.getItem(CUSTOMIZATION_KEY);
    if (raw) {
      return sanitizeCustomization(JSON.parse(raw));
    }
  } catch {
    const mem = memoryFallback.get(CUSTOMIZATION_KEY);
    if (mem) return sanitizeCustomization(mem);
  }
  return { ...DEFAULT_CUSTOMIZATION };
}

export async function saveCustomization(custom: TankCustomization): Promise<void> {
  const clean = sanitizeCustomization(custom);
  memoryFallback.set(CUSTOMIZATION_KEY, clean);
  try {
    if (window.pillowfort?.storage?.set) {
      await window.pillowfort.storage.set(CUSTOMIZATION_KEY, clean);
      return;
    }
  } catch {
    // Fall back to localStorage
  }

  try {
    window.localStorage.setItem(CUSTOMIZATION_KEY, JSON.stringify(clean));
  } catch {
    // Sandboxed iframe without localStorage; memoryFallback already updated
  }
}


