import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import type { LmsAdapter, LmsProgress, LmsScore } from './adapter';

/**
 * SCORM 2004 (3rd Edition) run-time adapter for the course, talking to the LMS's
 * API_1484_11 object. It keeps to a small part of the data model:
 *
 *  - on start: Initialize, and completion_status "incomplete" unless already completed;
 *  - on every change of screen or learning state: cmi.location, cmi.suspend_data, cmi.exit="suspend", Commit;
 *  - when an assessment attempt passes: score (raw, min, max, scaled), success_status "passed" and
 *    completion_status "completed" in one Commit, then Terminate;
 *  - on leaving (pagehide or the exit button): cmi.exit and cmi.session_time, Commit, Terminate.
 *
 * A failed attempt is not reported: completion stays "incomplete" and success_status is never set to
 * "failed", so the learner can try again inside the course. Once the course is completed (or the LMS opens
 * it in review mode) nothing more is written. A call that fails is logged as a warning and the course goes on.
 */

/** The SCORM 2004 run-time API (IEEE 1484.11.2), as an LMS exposes it on a parent or opener window. */
export interface Scorm2004Api {
  Initialize(parameter: ''): string;
  Terminate(parameter: ''): string;
  GetValue(element: string): string;
  SetValue(element: string, value: string): string;
  Commit(parameter: ''): string;
  GetLastError(): string;
  GetErrorString(code: string): string;
  GetDiagnostic(code: string): string;
}

/** cmi.suspend_data holds at most 64,000 characters in SCORM 2004 3rd Edition (its smallest permitted maximum). */
export const SUSPEND_DATA_LIMIT = 64_000;
/** Prefix of compressed suspend data: deflate, then base64. Plain data is JSON and starts with "{". */
const PACKED = 'z1:';
/** How many windows up the parent chain the API is searched for, as in the SCORM 2004 discovery algorithm. */
const MAX_PARENTS = 10;

const isApi = (candidate: unknown): candidate is Scorm2004Api =>
  Boolean(candidate) && typeof (candidate as Scorm2004Api).Initialize === 'function' && typeof (candidate as Scorm2004Api).SetValue === 'function';

/** Looks for API_1484_11 on the window and up to ten parents, then on the opener and its parents. */
export function findScormApi(start: Window): Scorm2004Api | null {
  const search = (from: Window | null): Scorm2004Api | null => {
    let win = from;
    for (let hops = 0; win && hops <= MAX_PARENTS; hops++) {
      try {
        const api = (win as unknown as { API_1484_11?: unknown }).API_1484_11;
        if (isApi(api)) return api;
        if (win.parent === win) return null;
        win = win.parent;
      } catch {
        // A window from another origin cannot be read; the API is not there.
        return null;
      }
    }
    return null;
  };
  const opener = (() => {
    try {
      return start.opener as Window | null;
    } catch {
      return null;
    }
  })();
  return search(start) ?? search(opener);
}

const toBase64 = (bytes: Uint8Array) => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

/** Suspend data as stored: the JSON itself when it fits, otherwise compressed. Returns null if even that is too long. */
export function packSuspendData(json: string, limit = SUSPEND_DATA_LIMIT): string | null {
  if (json.length <= limit) return json;
  const packed = PACKED + toBase64(deflateSync(strToU8(json), { level: 9 }));
  return packed.length <= limit ? packed : null;
}

/** The JSON back from stored suspend data, compressed or not. Null when it cannot be read. */
export function unpackSuspendData(stored: string): string | null {
  if (!stored.startsWith(PACKED)) return stored;
  try {
    return strFromU8(inflateSync(fromBase64(stored.slice(PACKED.length))));
  } catch {
    return null;
  }
}

/**
 * Fits the course's suspend data under the limit: as is, compressed, or, as a last resort, compressed with the
 * oldest assessment attempts left out (the latest one, which decides completion, is always kept).
 */
export function fitSuspendData(json: string, warn: (message: string) => void = () => undefined, limit = SUSPEND_DATA_LIMIT): string | null {
  const packed = packSuspendData(json, limit);
  if (packed !== null) return packed;
  try {
    const data = JSON.parse(json) as { state?: { attempts?: unknown[] } };
    const attempts = data.state?.attempts;
    while (attempts && attempts.length > 1) {
      attempts.shift();
      const shorter = packSuspendData(JSON.stringify(data), limit);
      if (shorter !== null) {
        warn(`suspend_data was over ${limit} characters; older assessment attempts were left out (${attempts.length} kept).`);
        return shorter;
      }
    }
  } catch {
    // Not the course's JSON: nothing to shorten.
  }
  warn(`suspend_data is over ${limit} characters even compressed; it was not saved.`);
  return null;
}

/** A duration in the SCORM 2004 timeinterval format (ISO 8601), e.g. PT1H5M12.5S. */
export function isoDuration(ms: number): string {
  const centiseconds = Math.max(0, Math.round(ms / 10));
  const hours = Math.floor(centiseconds / 360_000);
  const minutes = Math.floor((centiseconds % 360_000) / 6_000);
  const seconds = (centiseconds % 6_000) / 100;
  return `PT${hours}H${minutes}M${Number(seconds.toFixed(2))}S`;
}

export interface ScormOptions {
  /** Clock in milliseconds; injectable for tests. */
  now?: () => number;
  /** Where problems are reported; the console by default. */
  warn?: (message: string) => void;
}

export class ScormLms implements LmsAdapter {
  readonly kind = 'scorm2004';
  readonly reportsToLms = true;
  /** The LMS opened a completed course, or asked for review: the course runs but writes nothing. */
  readonly review: boolean;
  /** The learning state saved in the LMS, as JSON, for resuming; null on a first launch. */
  readonly resumeData: string | null;

  private terminated = false;
  private completed = false;
  private readonly startedAt: number;
  private lastLocation: string | null = null;
  private lastSuspendData: string | null = null;
  private readonly now: () => number;
  private readonly warn: (message: string) => void;

  private constructor(
    private readonly api: Scorm2004Api,
    options: ScormOptions,
  ) {
    this.now = options.now ?? (() => Date.now());
    this.warn = options.warn ?? ((message) => console.warn(`[scorm] ${message}`));
    this.startedAt = this.now();
    const mode = this.get('cmi.mode');
    const completion = this.get('cmi.completion_status');
    this.review = mode === 'review' || completion === 'completed';
    const stored = this.get('cmi.suspend_data');
    this.resumeData = stored ? unpackSuspendData(stored) : null;
    if (stored && this.resumeData === null) this.warn('cmi.suspend_data could not be read; the course starts from the beginning.');
    // What the LMS already holds is not written again when the course resumes unchanged.
    this.lastSuspendData = stored || null;
    this.lastLocation = this.get('cmi.location') || null;
    if (!this.review && completion !== 'incomplete') {
      // Until the assessment is passed the course is in progress, whatever the LMS's starting value.
      this.set('cmi.completion_status', 'incomplete');
      this.set('cmi.exit', 'suspend');
      this.commit();
    }
  }

  /** Initializes a session with the LMS. Returns null (after a warning) if the LMS refuses, so the course can run without it. */
  static connect(api: Scorm2004Api, options: ScormOptions = {}): ScormLms | null {
    const warn = options.warn ?? ((message: string) => console.warn(`[scorm] ${message}`));
    let result: string;
    try {
      result = String(api.Initialize(''));
    } catch (error) {
      warn(`Initialize threw: ${String(error)}`);
      return null;
    }
    if (result !== 'true') {
      warn(`Initialize failed${describeError(api)}; the course runs without the LMS.`);
      return null;
    }
    return new ScormLms(api, { ...options, warn });
  }

  /** Writing is over once the session ended, the course was completed, or the LMS asked for review. */
  get active(): boolean {
    return !this.terminated && !this.review && !this.completed;
  }

  setProgress({ location, suspendData }: LmsProgress): void {
    if (!this.active) return;
    const stored = fitSuspendData(suspendData, this.warn);
    const changed = location !== this.lastLocation || (stored !== null && stored !== this.lastSuspendData);
    if (!changed) return;
    if (location !== this.lastLocation && this.set('cmi.location', location)) this.lastLocation = location;
    if (stored !== null && stored !== this.lastSuspendData && this.set('cmi.suspend_data', stored)) this.lastSuspendData = stored;
    this.commit();
  }

  /**
   * Reports an assessment attempt. A failed attempt writes nothing (completion stays "incomplete", no "failed").
   * A passed one sets the score and "passed"; setCompleted then commits them together with "completed".
   */
  setScore(score: LmsScore): void {
    if (!this.active || !score.passed) return;
    this.set('cmi.score.min', '0');
    this.set('cmi.score.max', String(score.max));
    this.set('cmi.score.raw', String(score.raw));
    this.set('cmi.score.scaled', String(Math.min(1, Math.max(0, Number(score.scaled.toFixed(4))))));
    this.set('cmi.success_status', 'passed');
  }

  /** The course is complete: "completed" in the same Commit as the score, then the session ends. */
  setCompleted(): void {
    if (!this.active) return;
    this.set('cmi.completion_status', 'completed');
    this.set('cmi.exit', 'normal');
    this.set('cmi.session_time', isoDuration(this.now() - this.startedAt));
    this.commit();
    this.completed = true;
    this.finish();
  }

  /** Ends the session (pagehide, the exit button). An unfinished course is suspended, so it resumes next time. */
  terminate(): void {
    if (this.terminated) return;
    if (this.active) {
      this.set('cmi.exit', 'suspend');
      this.set('cmi.session_time', isoDuration(this.now() - this.startedAt));
      this.commit();
    }
    this.finish();
  }

  private finish() {
    if (this.terminated) return;
    this.terminated = true;
    this.call('Terminate', () => this.api.Terminate(''));
  }

  private get(element: string): string {
    try {
      const value = String(this.api.GetValue(element) ?? '');
      const code = String(this.api.GetLastError?.() ?? '0');
      // 403: the element has not been set yet, which is a normal empty value.
      if (code !== '0' && code !== '403') this.warn(`GetValue(${element}) failed${describeError(this.api, code)}`);
      return value;
    } catch (error) {
      this.warn(`GetValue(${element}) threw: ${String(error)}`);
      return '';
    }
  }

  private set(element: string, value: string): boolean {
    return this.call(`SetValue(${element})`, () => this.api.SetValue(element, value));
  }

  private commit(): boolean {
    return this.call('Commit', () => this.api.Commit(''));
  }

  private call(name: string, run: () => string): boolean {
    try {
      if (String(run()) === 'true') return true;
      this.warn(`${name} failed${describeError(this.api)}`);
    } catch (error) {
      this.warn(`${name} threw: ${String(error)}`);
    }
    return false;
  }
}

function describeError(api: Scorm2004Api, known?: string): string {
  try {
    const code = known ?? String(api.GetLastError());
    if (!code || code === '0') return '';
    return ` (${code}: ${api.GetErrorString(code)}${api.GetDiagnostic ? `; ${api.GetDiagnostic(code)}` : ''})`;
  } catch {
    return '';
  }
}
