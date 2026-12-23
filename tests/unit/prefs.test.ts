import { describe, expect, it } from 'vitest';
import { loadMediaPrefs, MEDIA_PREFS_KEY } from '../../src/stage/prefs';

const storageWith = (entries: Record<string, unknown>) => ({
  getItem: (key: string) => (key in entries ? JSON.stringify(entries[key]) : null),
});

describe('media preferences (review of 23.12)', () => {
  it('starts with captions off, sound on and normal speed', () => {
    expect(loadMediaPrefs(storageWith({}))).toEqual({ muted: false, captions: false, rate: 1 });
  });

  it('does not bring captions back from the first version of the key, and keeps its mute and speed', () => {
    const v1 = { 'good-hands:media-prefs:v1': { muted: true, captions: true, rate: 1.15 } };
    expect(MEDIA_PREFS_KEY).toBe('good-hands:media-prefs:v2');
    expect(loadMediaPrefs(storageWith(v1))).toEqual({ muted: true, captions: false, rate: 1.15 });
  });

  it('keeps captions on for a learner who turned them on since', () => {
    const both = {
      'good-hands:media-prefs:v1': { muted: true, captions: false, rate: 1.3 },
      [MEDIA_PREFS_KEY]: { muted: false, captions: true, rate: 0.85 },
    };
    expect(loadMediaPrefs(storageWith(both))).toEqual({ muted: false, captions: true, rate: 0.85 });
  });

  it('falls back to the defaults for values it does not know', () => {
    expect(loadMediaPrefs(storageWith({ [MEDIA_PREFS_KEY]: { muted: 'yes', captions: 1, rate: 3 } }))).toEqual({ muted: false, captions: false, rate: 1 });
    expect(loadMediaPrefs({ getItem: () => '{not json' })).toEqual({ muted: false, captions: false, rate: 1 });
  });
});
