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

export function setTouchControls(active: boolean): void {
  try {
    if (!window.pillowfort?.gamepad?.setControls) return;
    if (active) {
      window.pillowfort.gamepad.setControls({
        dpad: 'arrows',
        a: { label: 'FIRE', key: 'Space' },
      });
    } else {
      window.pillowfort.gamepad.setControls(null);
    }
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
