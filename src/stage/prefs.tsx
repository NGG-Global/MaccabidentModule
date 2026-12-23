import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

/** Per-viewer media preferences, remembered on this device. */
export interface MediaPrefs {
  muted: boolean;
  captions: boolean;
  rate: number;
}

export const PLAYBACK_RATES = [0.85, 1, 1.15, 1.3] as const;
/**
 * Captions are off until the learner turns them on (review of 23.12). Version 1 of the key was written while they
 * were on by default, so a saved "on" there may be no choice at all: from version 1 only mute and speed carry over.
 */
export const MEDIA_PREFS_KEY = 'good-hands:media-prefs:v2';
const LEGACY_KEY = 'good-hands:media-prefs:v1';
const defaults: MediaPrefs = { muted: false, captions: false, rate: 1 };

type Storage = Pick<globalThis.Storage, 'getItem'>;

const read = (storage: Storage, key: string) => JSON.parse(storage.getItem(key) ?? 'null') as Partial<MediaPrefs> | null;

/** The preferences saved on this device, or the defaults for those not saved (or not readable). */
export function loadMediaPrefs(storage: Storage = localStorage): MediaPrefs {
  try {
    const legacy = (): Partial<MediaPrefs> | null => {
      const old = read(storage, LEGACY_KEY);
      return old ? { muted: old.muted, rate: old.rate } : null;
    };
    const raw = read(storage, MEDIA_PREFS_KEY) ?? legacy();
    return {
      muted: typeof raw?.muted === 'boolean' ? raw.muted : defaults.muted,
      captions: typeof raw?.captions === 'boolean' ? raw.captions : defaults.captions,
      rate: PLAYBACK_RATES.includes(raw?.rate as (typeof PLAYBACK_RATES)[number]) ? (raw!.rate as number) : defaults.rate,
    };
  } catch {
    return defaults;
  }
}

interface PrefsApi extends MediaPrefs {
  update(patch: Partial<MediaPrefs>): void;
}

const PrefsContext = createContext<PrefsApi | null>(null);

export function MediaPrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<MediaPrefs>(() => loadMediaPrefs());
  const update = useCallback((patch: Partial<MediaPrefs>) => {
    setPrefs((current) => {
      const next = { ...current, ...patch };
      try {
        localStorage.setItem(MEDIA_PREFS_KEY, JSON.stringify(next));
      } catch {
        // preference is still applied for this session
      }
      return next;
    });
  }, []);
  const api = useMemo(() => ({ ...prefs, update }), [prefs, update]);
  return <PrefsContext.Provider value={api}>{children}</PrefsContext.Provider>;
}

export function useMediaPrefs(): PrefsApi {
  const api = useContext(PrefsContext);
  if (!api) throw new Error('useMediaPrefs must be used inside MediaPrefsProvider');
  return api;
}
