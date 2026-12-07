import { deflateSync } from 'fflate';
import { describe, expect, it, vi } from 'vitest';
import { buildContent } from '../../src/content/loader';
import { createFlow, type AssessmentAttempt, type FlowAction } from '../../src/engine/flow';
import { createLmsProgressStore } from '../../src/engine/progress';
import { ScormLms, SUSPEND_DATA_LIMIT, findScormApi, fitSuspendData, isoDuration, packSuspendData, unpackSuspendData, type Scorm2004Api } from '../../src/lms/scorm';
import { branchingRaw } from './fixtures';

/**
 * A stand-in for an LMS's API_1484_11 with the behaviour that matters here: calls before Initialize or after
 * Terminate fail, every SetValue is logged, and each Commit records what was set since the one before.
 */
function mockApi(initial: Record<string, string> = {}) {
  const values: Record<string, string> = { 'cmi.mode': 'normal', 'cmi.entry': 'ab-initio', 'cmi.completion_status': 'unknown', ...initial };
  const log: string[] = [];
  const commits: Record<string, string>[] = [];
  let pending: Record<string, string> = {};
  let phase: 'new' | 'running' | 'ended' = 'new';
  let lastError = '0';
  const refuse = (code: string) => {
    lastError = code;
    return 'false';
  };
  const api: Scorm2004Api = {
    Initialize: () => (log.push('Initialize'), phase !== 'new' ? refuse('103') : ((phase = 'running'), (lastError = '0'), 'true')),
    Terminate: () => (log.push('Terminate'), phase !== 'running' ? refuse('113') : ((phase = 'ended'), (lastError = '0'), 'true')),
    GetValue: (element) => {
      lastError = element in values ? '0' : '403';
      return values[element] ?? '';
    },
    SetValue: (element, value) => {
      log.push(`${element}=${value}`);
      if (phase !== 'running') return refuse('133');
      values[element] = value;
      pending[element] = value;
      lastError = '0';
      return 'true';
    },
    Commit: () => {
      log.push('Commit');
      if (phase !== 'running') return refuse('143');
      commits.push(pending);
      pending = {};
      lastError = '0';
      return 'true';
    },
    GetLastError: () => lastError,
    GetErrorString: (code) => `error ${code}`,
    GetDiagnostic: () => '',
  };
  return { api, values, log, commits, phase: () => phase };
}

const quiet = () => vi.fn<(message: string) => void>();
const connect = (initial: Record<string, string> = {}, now = () => 0) => {
  const mock = mockApi(initial);
  const warn = quiet();
  const lms = ScormLms.connect(mock.api, { now, warn })!;
  return { ...mock, lms, warn };
};
const score = (raw: number, passed: boolean) => ({ raw, max: 100, scaled: raw / 100, passed });

describe('finding the API', () => {
  const win = (props: Record<string, unknown> = {}) => {
    const w: Record<string, unknown> = { ...props };
    if (!('parent' in w)) w.parent = w;
    return w as unknown as Window;
  };

  it('finds API_1484_11 on a parent up to ten levels up, then on the opener', () => {
    const api = mockApi().api;
    const top = win({ API_1484_11: api });
    let frame = top;
    for (let i = 0; i < 10; i++) frame = win({ parent: frame });
    expect(findScormApi(frame)).toBe(api);
    // Eleven levels is too far.
    expect(findScormApi(win({ parent: frame }))).toBeNull();
    expect(findScormApi(win({ opener: win({ parent: top }) }))).toBe(api);
    expect(findScormApi(win())).toBeNull();
  });

  it('stops at a window it may not read', () => {
    const foreign = new Proxy({}, { get: () => { throw new DOMException('cross-origin', 'SecurityError'); } });
    expect(findScormApi(win({ parent: foreign }))).toBeNull();
  });
});

describe('ScormLms', () => {
  it('initializes once and marks a new course incomplete, suspended, committed', () => {
    const { log, values, commits } = connect();
    expect(log[0]).toBe('Initialize');
    expect(log.filter((l) => l === 'Initialize')).toHaveLength(1);
    expect(values['cmi.completion_status']).toBe('incomplete');
    expect(commits[0]).toEqual({ 'cmi.completion_status': 'incomplete', 'cmi.exit': 'suspend' });
  });

  it('writes location and suspend data on change, one Commit each, and skips repeats', () => {
    const { lms, values, commits } = connect();
    lms.setProgress({ location: 'S01', suspendData: '{"v":"1","state":{"a":1}}' });
    expect(commits.at(-1)).toEqual({ 'cmi.location': 'S01', 'cmi.suspend_data': '{"v":"1","state":{"a":1}}' });
    const count = commits.length;
    lms.setProgress({ location: 'S01', suspendData: '{"v":"1","state":{"a":1}}' });
    expect(commits).toHaveLength(count);
    lms.setProgress({ location: 'S01', suspendData: '{"v":"1","state":{"a":2}}' });
    expect(commits.at(-1)).toEqual({ 'cmi.suspend_data': '{"v":"1","state":{"a":2}}' });
    expect(values['cmi.location']).toBe('S01');
  });

  it('leaves a failed attempt incomplete and never reports "failed" or its score', () => {
    const { lms, values, log } = connect();
    lms.setScore(score(60, false));
    expect(values['cmi.completion_status']).toBe('incomplete');
    expect(values['cmi.success_status']).toBeUndefined();
    expect(log.some((l) => l.startsWith('cmi.score.') || l.includes('failed'))).toBe(false);
    expect(lms.active).toBe(true);
  });

  it('reports a passed attempt: score, passed and completed in one Commit, then Terminate', () => {
    let clock = 0;
    const { lms, commits, log, phase } = connect({}, () => clock);
    lms.setProgress({ location: 'S08', suspendData: '{"v":"1"}' });
    clock = 754_250;
    lms.setScore(score(80, true));
    lms.setCompleted();
    expect(commits.at(-1)).toEqual({
      'cmi.score.min': '0',
      'cmi.score.max': '100',
      'cmi.score.raw': '80',
      'cmi.score.scaled': '0.8',
      'cmi.success_status': 'passed',
      'cmi.completion_status': 'completed',
      'cmi.exit': 'normal',
      'cmi.session_time': 'PT0H12M34.25S',
    });
    expect(log.at(-1)).toBe('Terminate');
    expect(phase()).toBe('ended');
    // Nothing more is written: no call fails, because none is made.
    const calls = log.length;
    lms.setProgress({ location: 'S09', suspendData: '{"v":"2"}' });
    lms.setScore(score(100, true));
    lms.terminate();
    expect(log).toHaveLength(calls);
  });

  it('terminates a session in progress as suspended, with its session time, once', () => {
    let clock = 1_000;
    const { lms, commits, log } = connect({}, () => clock);
    clock += 3_723_000;
    lms.terminate();
    expect(commits.at(-1)).toEqual({ 'cmi.exit': 'suspend', 'cmi.session_time': 'PT1H2M3S' });
    expect(log.slice(-2)).toEqual(['Commit', 'Terminate']);
    lms.terminate();
    expect(log.filter((l) => l === 'Terminate')).toHaveLength(1);
  });

  it('opens a completed course for review: reads its data, writes nothing, still terminates', () => {
    const { lms, log } = connect({ 'cmi.completion_status': 'completed', 'cmi.suspend_data': '{"v":"1"}' });
    expect(lms.review).toBe(true);
    expect(lms.resumeData).toBe('{"v":"1"}');
    lms.setProgress({ location: 'S03', suspendData: '{}' });
    lms.setScore(score(100, true));
    lms.setCompleted();
    lms.terminate();
    expect(log).toEqual(['Initialize', 'Terminate']);
  });

  it('treats cmi.mode "review" the same way', () => {
    expect(connect({ 'cmi.mode': 'review' }).lms.review).toBe(true);
  });

  it('runs without the LMS, with a warning, when Initialize fails', () => {
    const mock = mockApi();
    mock.api.Initialize('');
    const warn = quiet();
    expect(ScormLms.connect(mock.api, { warn })).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Initialize failed (103'));
  });

  it('keeps going, with a warning, when the API refuses or throws', () => {
    const { lms, api, warn } = connect();
    api.SetValue = () => {
      throw new Error('LMS gone');
    };
    expect(() => lms.setProgress({ location: 'S02', suspendData: '{}' })).not.toThrow();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('SetValue(cmi.location) threw: Error: LMS gone'));
    api.Commit = () => 'false';
    expect(() => lms.terminate()).not.toThrow();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Commit failed'));
  });
});

describe('suspend data', () => {
  it('stays plain JSON while it fits, and is compressed only when it does not', () => {
    expect(packSuspendData('{"a":1}')).toBe('{"a":1}');
    const big = JSON.stringify({ v: '1', state: { answers: Object.fromEntries(Array.from({ length: 4000 }, (_, i) => [`Q-${i}`, ['A', 'B', 'C']])) } });
    expect(big.length).toBeGreaterThan(SUSPEND_DATA_LIMIT);
    const packed = packSuspendData(big)!;
    expect(packed.startsWith('z1:')).toBe(true);
    expect(packed.length).toBeLessThan(SUSPEND_DATA_LIMIT);
    expect(/^[\x20-\x7e]+$/.test(packed)).toBe(true);
    expect(unpackSuspendData(packed)).toBe(big);
    expect(unpackSuspendData('z1:not base64!')).toBeNull();
  });

  it('as a last resort drops the oldest attempts, never the latest', () => {
    const attempt = (n: number) => ({ attemptId: `a${n}`, noise: Array.from({ length: 50 }, (_, i) => `${n * 7919 + i * 104729}`).join('') });
    const json = JSON.stringify({ v: '1', state: { attempts: Array.from({ length: 200 }, (_, i) => attempt(i)) } });
    const warn = quiet();
    const fitted = fitSuspendData(json, warn, 20_000)!;
    expect(fitted.length).toBeLessThanOrEqual(20_000);
    const kept = (JSON.parse(unpackSuspendData(fitted)!) as { state: { attempts: { attemptId: string }[] } }).state.attempts;
    expect(kept.at(-1)!.attemptId).toBe('a199');
    expect(kept.length).toBeLessThan(200);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('older assessment attempts were left out'));
  });

  it('formats session time as an ISO 8601 duration', () => {
    expect(isoDuration(0)).toBe('PT0H0M0S');
    expect(isoDuration(61_500)).toBe('PT0H1M1.5S');
    expect(isoDuration(2 * 3_600_000 + 5)).toBe('PT2H0M0.01S');
  });
});

describe('resuming inside an LMS', () => {
  const content = buildContent(branchingRaw());
  const flow = createFlow(content);
  const version = content.course.courseVersion;
  const run = (actions: FlowAction[]) => actions.reduce(flow.reducer, flow.initialState());
  const midCourse = () => run([{ type: 'START', at: '2026-12-07T08:00:00.000Z' }, { type: 'NEXT' }, { type: 'SELECT_ROLE', role: 'reception' }, { type: 'NEXT' }]);

  it('resumes from cmi.suspend_data, compressed or not, and not from localStorage', () => {
    const saved = JSON.stringify({ v: version, state: midCourse() });
    localStorage.setItem('good-hands:progress:v1', JSON.stringify({ courseId: 'good-hands', courseVersion: version, state: flow.initialState() }));
    for (const stored of [saved, `z1:${btoa(String.fromCharCode(...compress(saved)))}`]) {
      const { lms } = connect({ 'cmi.entry': 'resume', 'cmi.suspend_data': stored });
      const store = createLmsProgressStore({ courseVersion: version, restore: flow.restore, resumeData: lms.resumeData });
      expect(store.load()).toEqual(midCourse());
    }
    localStorage.clear();
  });

  it('starts afresh on a first launch, or when the saved data is from another version or unreadable', () => {
    const load = (resumeData: string | null) => createLmsProgressStore({ courseVersion: version, restore: flow.restore, resumeData }).load();
    expect(load(null)).toBeNull();
    expect(load(JSON.stringify({ v: '0.0.1', state: midCourse() }))).toBeNull();
    expect(load('{not json')).toBeNull();
  });

  it('does not write again what the LMS already holds', () => {
    const saved = JSON.stringify({ v: version, state: midCourse() });
    const { lms, log } = connect({ 'cmi.entry': 'resume', 'cmi.completion_status': 'incomplete', 'cmi.location': 'S02', 'cmi.suspend_data': saved });
    lms.setProgress({ location: 'S02', suspendData: saved });
    expect(log).toEqual(['Initialize']);
  });

  it('writes the same JSON the course saves: {v, state}', () => {
    const { lms, values } = connect();
    const state = midCourse();
    lms.setProgress({ location: state.currentScreenId, suspendData: JSON.stringify({ v: version, state }) });
    expect(JSON.parse(values['cmi.suspend_data']!)).toEqual({ v: version, state });
    expect(values['cmi.location']).toBe(state.currentScreenId);
  });

  it('completes the course when the assessment passes, not at the last screen', () => {
    const attempt: AssessmentAttempt = { attemptId: 'a', attemptNumber: 1, answers: [], score: 80, maxScore: 100, percent: 80, passed: true, criticalMisses: [], completedAt: '2026-12-07T09:00:00.000Z' };
    expect(flow.meetsCompletion({ ...flow.initialState(), attempts: [attempt] })).toBe(true);
    expect(flow.meetsCompletion({ ...flow.initialState(), currentScreenId: content.course.flow.end, attempts: [{ ...attempt, passed: false }] })).toBe(false);
  });
});

/** The encoding the adapter uses for long data, built here independently of packSuspendData. */
function compress(text: string): Uint8Array {
  return deflateSync(new TextEncoder().encode(text));
}
