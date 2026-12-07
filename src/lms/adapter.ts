/**
 * Seam between the course and a learning management system. The course calls
 * these methods and does not know which LMS, if any, is behind them. Without an
 * LMS the default adapter does nothing, so the course runs as a plain static site;
 * inside an LMS, ScormLms (src/lms/scorm.ts) reports to SCORM 2004.
 */
export interface LmsProgress {
  /** Current screen id, for resuming at the same place. */
  location: string;
  /** Compact, versioned learning state (the same JSON the course saves locally). */
  suspendData: string;
}

export interface LmsScore {
  raw: number;
  max: number;
  /** 0–1 */
  scaled: number;
  passed: boolean;
}

export interface LmsAdapter {
  readonly kind: string;
  /** True when an LMS records the learner's progress (shown to the learner instead of the local-only notes). */
  readonly reportsToLms: boolean;
  /** The LMS opened the course for review: it runs, but nothing is reported. */
  readonly review: boolean;
  setProgress(progress: LmsProgress): void;
  /** Called once per submitted assessment attempt, passed or not. */
  setScore(score: LmsScore): void;
  /** Called only once the course's completion rule is met, right after setScore of the passing attempt. */
  setCompleted(): void;
  /** Ends the session with the LMS (leaving the page, or the exit button). */
  terminate(): void;
}

export class NoopLms implements LmsAdapter {
  readonly kind = 'none';
  readonly reportsToLms = false;
  readonly review = false;
  setProgress(): void {}
  setScore(): void {}
  setCompleted(): void {}
  terminate(): void {}
}

/** Records calls in memory; used by tests and visible in development for inspection. */
export class MemoryLms implements LmsAdapter {
  readonly kind = 'memory';
  readonly reportsToLms = false;
  readonly review = false;
  progress: LmsProgress | null = null;
  scores: LmsScore[] = [];
  completed = false;
  terminated = false;
  terminate() {
    this.terminated = true;
  }
  setProgress(progress: LmsProgress) {
    this.progress = progress;
  }
  setScore(score: LmsScore) {
    this.scores.push(score);
  }
  setCompleted() {
    this.completed = true;
  }
}
