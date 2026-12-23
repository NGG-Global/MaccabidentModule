import type { FlowState } from './flow';

/**
 * Progress persistence. The localStorage implementation is an MVP convenience
 * for resuming on the same device; it is not verified organisational tracking
 * and must not be presented as proof of completion.
 */
export interface ProgressStore {
  load(): FlowState | null;
  save(state: FlowState): void;
  clear(): void;
}

const STORAGE_KEY = 'good-hands:progress:v1';

interface Options {
  courseId: string;
  courseVersion: string;
  /** Earlier versions whose progress is restored rather than discarded (course.json `resumesFrom`). */
  resumesFrom?: readonly string[];
  /** Validates a stored state against the current course (see Flow.restore). */
  restore: (raw: unknown) => FlowState | null;
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
}

const defaultStorage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // storage blocked (private mode, policy)
  }
};

/**
 * Progress kept by the LMS (SCORM cmi.suspend_data) instead of the browser. It reads what the LMS
 * handed over at start-up; saving goes through the LMS adapter (App calls setProgress on every change),
 * so save and clear do nothing here and localStorage is never touched.
 */
/** Saved by this version, or by an earlier one whose saved state still applies. */
const resumable = (saved: unknown, courseVersion: string, resumesFrom: readonly string[] = []) =>
  typeof saved === 'string' && (saved === courseVersion || resumesFrom.includes(saved));

export function createLmsProgressStore(options: Pick<Options, 'courseVersion' | 'resumesFrom' | 'restore'> & { resumeData: string | null }): ProgressStore {
  return {
    load() {
      if (!options.resumeData) return null;
      try {
        const saved = JSON.parse(options.resumeData) as { v?: unknown; state?: unknown };
        // Progress from another content version is discarded rather than mapped onto changed screens,
        // unless that version is listed as resumable.
        if (!resumable(saved.v, options.courseVersion, options.resumesFrom)) return null;
        return options.restore(saved.state);
      } catch {
        return null;
      }
    },
    save() {},
    clear() {},
  };
}

export function createLocalProgressStore(options: Options): ProgressStore {
  const { courseId, courseVersion, resumesFrom, restore } = options;
  const storage = options.storage === undefined ? defaultStorage() : options.storage;

  return {
    load() {
      try {
        const text = storage?.getItem(STORAGE_KEY);
        if (!text) return null;
        const saved = JSON.parse(text) as { courseId?: unknown; courseVersion?: unknown; state?: unknown };
        // Progress from another content version is discarded rather than mapped onto changed screens,
        // unless that version is listed as resumable. Saving again writes the current version.
        if (saved.courseId !== courseId || !resumable(saved.courseVersion, courseVersion, resumesFrom)) return null;
        return restore(saved.state);
      } catch {
        return null;
      }
    },
    save(state) {
      try {
        storage?.setItem(STORAGE_KEY, JSON.stringify({ courseId, courseVersion, state }));
      } catch {
        // Storage full or unavailable: the course continues without persistence.
      }
    },
    clear() {
      try {
        storage?.removeItem(STORAGE_KEY);
      } catch {
        // nothing to clear
      }
    },
  };
}
