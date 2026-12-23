import { describe, expect, it } from 'vitest';
import { content as shipped } from '../../src/content';
import { buildContent } from '../../src/content/loader';
import { createFlow, type FlowAction } from '../../src/engine/flow';
import { createLmsProgressStore, createLocalProgressStore } from '../../src/engine/progress';
import { branchingRaw } from './fixtures';

const flow = createFlow(buildContent(branchingRaw()));

const memoryStorage = () => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
};

const makeStore = (storage: ReturnType<typeof memoryStorage> | null, courseVersion = '9.9.9') =>
  createLocalProgressStore({ courseId: 'good-hands', courseVersion, restore: flow.restore, storage });

const midCourse = () =>
  [
    { type: 'START', at: 't' } as const,
    { type: 'NEXT' } as const,
    { type: 'SELECT_ROLE', role: 'dentist' } as const,
  ].reduce(flow.reducer, flow.initialState());

describe('local progress store', () => {
  it('returns null when nothing was saved', () => {
    expect(makeStore(memoryStorage()).load()).toBeNull();
  });

  it('restores exactly what was saved', () => {
    const storage = memoryStorage();
    makeStore(storage).save(midCourse());
    expect(makeStore(storage).load()).toEqual(midCourse());
  });

  it('loads progress saved with the earlier role "clinician" as a dentist', () => {
    const storage = memoryStorage();
    storage.setItem('good-hands:progress:v1', JSON.stringify({ courseId: 'good-hands', courseVersion: '9.9.9', state: { ...midCourse(), role: 'clinician' } }));
    const loaded = makeStore(storage).load();
    expect(loaded).toEqual(midCourse());
    expect(loaded?.role).toBe('dentist');
  });

  it('discards progress saved by another content version', () => {
    const storage = memoryStorage();
    makeStore(storage).save(midCourse());
    expect(makeStore(storage, '9.9.10').load()).toBeNull();
  });

  it('discards corrupt or tampered data', () => {
    const storage = memoryStorage();
    const store = makeStore(storage);
    store.save(midCourse());
    const key = [...storage.data.keys()][0]!;
    storage.data.set(key, '{not json');
    expect(store.load()).toBeNull();
    storage.data.set(
      key,
      JSON.stringify({ courseId: 'good-hands', courseVersion: '9.9.9', state: { ...midCourse(), currentScreenId: 'S07' } }),
    );
    expect(store.load()).toBeNull();
  });

  it('clears saved progress', () => {
    const storage = memoryStorage();
    const store = makeStore(storage);
    store.save(midCourse());
    store.clear();
    expect(store.load()).toBeNull();
  });

  it('keeps working when storage is unavailable or throws', () => {
    const none = makeStore(null);
    expect(() => none.save(midCourse())).not.toThrow();
    expect(none.load()).toBeNull();

    const broken = createLocalProgressStore({
      courseId: 'good-hands',
      courseVersion: '9.9.9',
      restore: flow.restore,
      storage: {
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: () => {
          throw new Error('quota');
        },
        removeItem: () => {
          throw new Error('blocked');
        },
      },
    });
    expect(() => broken.save(midCourse())).not.toThrow();
    expect(broken.load()).toBeNull();
    expect(() => broken.clear()).not.toThrow();
  });
});

describe('progress saved by 0.6.0, when S03 was an exercise (review of 23.12)', () => {
  const content = shipped;
  const course = createFlow(content);
  const run = (actions: FlowAction[], from = course.initialState()) => actions.reduce(course.reducer, from);
  const correctOf = (id: string) => content.questions[id]!.options.find((o) => o.correct)!.id;
  const atS03 = () =>
    run([
      { type: 'START', at: '2026-12-20T08:00:00.000Z' },
      { type: 'NEXT' },
      { type: 'SELECT_ROLE', role: 'reception' },
      { type: 'NEXT' },
      { type: 'ANSWER_QUESTION', questionId: 'Q-S02-01', optionId: correctOf('Q-S02-01') },
      { type: 'NEXT' },
    ]);
  // What the exercise recorded: "S03:<action>" → the principles chosen, wrong tries first.
  const exercise = { 'S03:leave-desk': ['with-you', 'see-you'], 'S03:child-story': ['effort-for-you'] };
  const inExercise = () => ({ ...atS03(), answers: { ...atS03().answers, ...exercise } });
  const pastIt = () => ({ ...run([{ type: 'NEXT' }], atS03()), answers: { ...atS03().answers, ...exercise } });
  // Past S03 without having left it with "next": the exercise was complete by its answers alone.
  const pastByChapterList = () => ({ ...pastIt(), completed: pastIt().completed.filter((id) => id !== 'S03') });
  const { courseVersion, resumesFrom } = content.course;

  it('restores it from this browser, and saves it again as the current version', () => {
    for (const saved of [inExercise(), pastIt(), pastByChapterList()]) {
      const storage = memoryStorage();
      storage.setItem('good-hands:progress:v1', JSON.stringify({ courseId: 'good-hands', courseVersion: '0.6.0', state: saved }));
      const store = createLocalProgressStore({ courseId: 'good-hands', courseVersion, resumesFrom, restore: course.restore, storage });
      const loaded = store.load();
      expect(loaded?.currentScreenId).toBe(saved.currentScreenId);
      expect(loaded?.answers).toEqual(saved.answers);
      // On S03 the learner may move on at once: there is nothing left to match.
      if (saved.currentScreenId === 'S03') expect(loaded && course.canAdvance(loaded)).toBe(true);
      store.save(loaded!);
      expect(JSON.parse(storage.getItem('good-hands:progress:v1')!).courseVersion).toBe(courseVersion);
    }
    const storage = memoryStorage();
    storage.setItem('good-hands:progress:v1', JSON.stringify({ courseId: 'good-hands', courseVersion: '0.6.0', state: pastByChapterList() }));
    expect(createLocalProgressStore({ courseId: 'good-hands', courseVersion, resumesFrom, restore: course.restore, storage }).load()?.completed).toContain('S03');
  });

  it('restores it from the LMS (cmi.suspend_data)', () => {
    for (const saved of [inExercise(), pastIt(), pastByChapterList()]) {
      const resumeData = JSON.stringify({ v: '0.6.0', state: saved });
      const loaded = createLmsProgressStore({ courseVersion, resumesFrom, restore: course.restore, resumeData }).load();
      expect(loaded?.currentScreenId).toBe(saved.currentScreenId);
      expect(loaded?.answers).toEqual(saved.answers);
    }
  });

  it('still discards progress of a version that is not listed', () => {
    const storage = memoryStorage();
    storage.setItem('good-hands:progress:v1', JSON.stringify({ courseId: 'good-hands', courseVersion: '0.5.0', state: pastIt() }));
    expect(createLocalProgressStore({ courseId: 'good-hands', courseVersion, resumesFrom, restore: course.restore, storage }).load()).toBeNull();
    expect(createLmsProgressStore({ courseVersion, resumesFrom, restore: course.restore, resumeData: JSON.stringify({ v: '0.5.0', state: pastIt() }) }).load()).toBeNull();
  });
});
