import { describe, expect, it } from 'vitest';
import { content as shipped } from '../../src/content';
import { buildContent } from '../../src/content/loader';
import { createFlow, migrateSavedState, resolvePath, type AssessmentAttempt, type FlowAction, type FlowState } from '../../src/engine/flow';
import { roleInfoOf, scenarioIdsFor } from '../../src/content/schema';
import { branchingRaw, hygienistTrackRaw } from './fixtures';

const content = buildContent(branchingRaw());
const flow = createFlow(content);
const at = '2026-11-11T10:00:00.000Z';
const run = (actions: FlowAction[], from: FlowState = flow.initialState()) => actions.reduce(flow.reducer, from);

const toCompare = (role: 'reception' | 'assistant' = 'reception') =>
  run([{ type: 'START', at }, { type: 'NEXT' }, { type: 'SELECT_ROLE', role }, { type: 'NEXT' }, { type: 'NEXT' }]);
const toValues = () => run([{ type: 'ANSWER_QUESTION', questionId: 'Q-S05-01', optionId: 'B' }, { type: 'NEXT' }], toCompare());
const toJourney = () => run([{ type: 'NEXT' }], toValues());

describe('role paths', () => {
  it('routes each role through its own screen and shares the rest', () => {
    expect(resolvePath(content.course, 'reception')).toEqual(['S00', 'S01', 'S02', 'S05', 'S06', 'S07', 'S08', 'S09']);
    expect(resolvePath(content.course, 'dentist')).toEqual(['S00', 'S01', 'S04', 'S05', 'S06', 'S07', 'S08', 'S09']);
    expect(resolvePath(content.course, 'hygienist')).toEqual(['S00', 'S01', 'S04', 'S05', 'S06', 'S07', 'S08', 'S09']);
    expect(resolvePath(content.course, null)).toEqual(['S00', 'S01']);
  });

  it('requires role scenarios only on the role that has them', () => {
    const clinician = run([{ type: 'START', at }, { type: 'NEXT' }, { type: 'SELECT_ROLE', role: 'dentist' }, { type: 'NEXT' }]);
    expect(clinician.currentScreenId).toBe('S04');
    expect(flow.canAdvance(clinician)).toBe(false);
    const answered = run(
      [
        { type: 'ANSWER_PRACTICE', scenarioId: 'SC-COM-01', optionId: 'A' },
        { type: 'ANSWER_PRACTICE', scenarioId: 'SC-REC-01', optionId: 'B' }, // not on this track: ignored
        { type: 'ANSWER_PRACTICE', scenarioId: 'SC-CLN-01', optionId: 'C' },
      ],
      clinician,
    );
    expect(answered.answers).toEqual({ 'SC-COM-01': ['A'], 'SC-CLN-01': ['C'] });
    expect(flow.canAdvance(answered)).toBe(true);
  });
});

describe('roles and content tracks', () => {
  const atPractice = (f: typeof flow, role: 'dentist' | 'hygienist') => [{ type: 'START', at } as const, { type: 'NEXT' } as const, { type: 'SELECT_ROLE', role } as const, { type: 'NEXT' } as const].reduce(f.reducer, f.initialState());
  const practise = (f: typeof flow, state: FlowState, ids: string[]) => ids.map((scenarioId) => ({ type: 'ANSWER_PRACTICE', scenarioId, optionId: 'B' }) as const).reduce(f.reducer, state);

  it('gives hygienists the clinician scenarios while they share that track', () => {
    for (const role of ['dentist', 'hygienist'] as const) {
      const done = practise(flow, atPractice(flow, role), ['SC-COM-01', 'SC-CLN-01']);
      expect(done.answers, role).toEqual({ 'SC-COM-01': ['B'], 'SC-CLN-01': ['B'] });
      expect(flow.canAdvance(done), role).toBe(true);
    }
  });

  it('gives hygienists their own scenarios once roles.json points them at their own track', () => {
    const own = createFlow(buildContent(hygienistTrackRaw()));
    const hygienist = practise(own, atPractice(own, 'hygienist'), ['SC-COM-01', 'SC-CLN-01']);
    expect(hygienist.answers).toEqual({ 'SC-COM-01': ['B'] }); // the clinician case is no longer theirs
    expect(own.canAdvance(hygienist)).toBe(false);
    expect(own.canAdvance(practise(own, hygienist, ['SC-HYG-01']))).toBe(true);
    // Dentists are unaffected.
    expect(own.canAdvance(practise(own, atPractice(own, 'dentist'), ['SC-COM-01', 'SC-CLN-01']))).toBe(true);
  });
});

describe('a screen whose cases all belong to role tracks', () => {
  // As S06 is shipped: no shared case, so before a role is chosen the screen has no cases at all.
  const byTrack = () => {
    const raw = branchingRaw();
    (raw.screens['S04.json'] as { scenarioIds: Record<string, string[]> }).scenarioIds = { reception: ['SC-REC-01'], assistant: ['SC-AST-01'], clinician: ['SC-CLN-01'] };
    return createFlow(buildContent(raw));
  };

  it('is not complete while no role is chosen: having no cases yet is not having done them', () => {
    const f = byTrack();
    expect(f.isScreenComplete(f.initialState(), 'S04')).toBe(false);
    expect(f.isScreenComplete({ ...f.initialState(), startedAt: at }, 'S04')).toBe(false);
  });

  it('is complete only once the role\'s own cases are answered', () => {
    const f = byTrack();
    const dentist = [{ type: 'START', at } as const, { type: 'NEXT' } as const, { type: 'SELECT_ROLE', role: 'dentist' } as const, { type: 'NEXT' } as const].reduce(f.reducer, f.initialState());
    expect(dentist.currentScreenId).toBe('S04');
    expect(f.isScreenComplete(dentist, 'S04')).toBe(false);
    expect(f.canAdvance(dentist)).toBe(false);
    const answered = f.reducer(dentist, { type: 'ANSWER_PRACTICE', scenarioId: 'SC-CLN-01', optionId: 'B' });
    expect(f.isScreenComplete(answered, 'S04')).toBe(true);
    expect(f.canAdvance(answered)).toBe(true);
  });

  it('shows no chapter of the shipped course as done on the first entry, and "תרחישי תפקיד" (step 6) only after its cases', () => {
    const f = createFlow(shipped);
    const first = f.initialState();
    expect(f.chapters(first).map((c) => c.label)[5]).toBe('תרחישי תפקיד');
    expect(f.chapters(first).filter((c) => c.complete).map((c) => c.screenId)).toEqual([]);
    // Started, role still not chosen (S01): only the opening is done.
    const atRole = [{ type: 'START', at } as const, { type: 'NEXT' } as const].reduce(f.reducer, first);
    expect(f.chapters(atRole).filter((c) => c.complete).map((c) => c.screenId)).toEqual(['S00']);
    // With a role, the chapter is still to do on arriving at it, and done once every case of the role is answered.
    const chosen = { ...atRole, role: 'assistant' as const };
    expect(f.isScreenComplete(chosen, 'S06')).toBe(false);
    const answers = Object.fromEntries(scenarioIdsFor(shipped.screens.S06!, roleInfoOf(shipped.roles, 'assistant')).map((id) => [id, ['B']]));
    expect(Object.keys(answers).length).toBeGreaterThan(0);
    expect(f.isScreenComplete({ ...chosen, answers }, 'S06')).toBe(true);
  });
});

describe('state saved before the clinician role was split', () => {
  const dentist = () => run([{ type: 'START', at }, { type: 'NEXT' }, { type: 'SELECT_ROLE', role: 'dentist' }, { type: 'NEXT' }, { type: 'ANSWER_PRACTICE', scenarioId: 'SC-CLN-01', optionId: 'B' }]);

  it('resumes a saved "clinician" as a dentist, with the answers and position kept', () => {
    const saved = { ...dentist(), role: 'clinician' };
    expect(flow.restore(saved)).toEqual(dentist());
  });

  it('leaves current roles, an unchosen role and other fields as they are', () => {
    for (const role of ['reception', 'assistant', 'dentist', 'hygienist', null]) expect(migrateSavedState({ role, x: 1 })).toEqual({ role, x: 1 });
    expect(migrateSavedState({ role: 'clinician', x: 1 })).toEqual({ role: 'dentist', x: 1 });
    for (const odd of [null, 'text', 7, ['clinician']]) expect(migrateSavedState(odd)).toEqual(odd);
  });

  it('still discards a role it does not know', () => {
    expect(flow.restore({ ...dentist(), role: 'nurse' })).toBeNull();
    expect(flow.restore({ ...dentist(), role: 'toString' })).toBeNull();
  });
});

describe('skip prevention', () => {
  it('does not leave the intro before START, or role selection without a role', () => {
    expect(run([{ type: 'NEXT' }]).currentScreenId).toBe('S00');
    expect(run([{ type: 'START', at }, { type: 'NEXT' }, { type: 'NEXT' }]).currentScreenId).toBe('S01');
  });

  it('gates the comparison on an answer, right or wrong', () => {
    const state = toCompare();
    expect(state.currentScreenId).toBe('S05');
    expect(flow.canAdvance(state)).toBe(false);
    expect(flow.canAdvance(run([{ type: 'ANSWER_QUESTION', questionId: 'Q-S05-01', optionId: 'C' }], state))).toBe(true);
  });

  it('ignores answers to other questions and unknown options', () => {
    const state = toCompare();
    expect(run([{ type: 'ANSWER_QUESTION', questionId: 'Q-S99-01', optionId: 'A' }], state)).toBe(state);
    expect(run([{ type: 'ANSWER_QUESTION', questionId: 'Q-S05-01', optionId: 'Z' }], state)).toBe(state);
  });

  it('lets the learner leave the values screen at any time; it is complete once passed (review of 23.12)', () => {
    const state = toValues();
    expect(state.currentScreenId).toBe('S06');
    expect(flow.canAdvance(state)).toBe(true);
    expect(flow.isScreenComplete(state, 'S06')).toBe(false);
    const past = run([{ type: 'NEXT' }], state);
    expect(past.currentScreenId).toBe('S07');
    expect(flow.isScreenComplete(past, 'S06')).toBe(true);
  });

  it('refuses GOTO beyond incomplete screens and allows going back', () => {
    const state = toCompare();
    expect(run([{ type: 'GOTO', screenId: 'S07' }], state).currentScreenId).toBe('S05');
    expect(run([{ type: 'GOTO', screenId: 'S00' }], state).currentScreenId).toBe('S00');
    expect(run([{ type: 'GOTO', screenId: 'S03' }], state).currentScreenId).toBe('S05'); // another role's screen
  });
});

const attempt = (n: number, passed: boolean): AssessmentAttempt => ({
  attemptId: `attempt-${n}`,
  attemptNumber: n,
  answers: [{ questionId: 'Q-S08-01', optionId: passed ? 'A' : 'B' }],
  score: passed ? 20 : 0,
  maxScore: 20,
  percent: passed ? 100 : 0,
  passed,
  criticalMisses: passed ? [] : ['Q-S08-01'],
  completedAt: at,
});
const toAssessment = () =>
  run([...['one', 'two', 'three', 'four', 'five'].map((stageId) => ({ type: 'VISIT_STAGE', stageId, at }) as const), { type: 'NEXT' }], toJourney());

describe('journey', () => {
  it('requires all five stages and ignores unknown ones', () => {
    let state = toJourney();
    expect(state.currentScreenId).toBe('S07');
    state = run(['one', 'two', 'two', 'three', 'four', 'nope'].map((stageId) => ({ type: 'VISIT_STAGE', stageId, at }) as const), state);
    expect(state.visited).toEqual(['S07:one', 'S07:two', 'S07:three', 'S07:four']);
    expect(flow.canAdvance(state)).toBe(false);
    state = run([{ type: 'VISIT_STAGE', stageId: 'five', at }], state);
    expect(flow.canAdvance(state)).toBe(true);
    // Finishing the introduction chapter is not finishing the course.
    expect(state.completedAt).toBeNull();
  });

  it('reports chapters with their state', () => {
    const chapters = flow.chapters(toCompare());
    expect(chapters.map((c) => [c.screenId, c.complete, c.current])).toEqual([
      ['S00', true, false],
      ['S01', true, false],
      ['S02', true, false],
      ['S05', false, true],
      ['S06', false, false],
      ['S07', false, false],
      ['S08', false, false],
      ['S09', false, false],
    ]);
  });

  it('resets to a clean state', () => {
    expect(run([{ type: 'RESET' }], toJourney())).toEqual(flow.initialState());
  });
});

describe('assessment and course completion', () => {
  it('records attempts only on the assessment screen', () => {
    const elsewhere = toJourney();
    expect(run([{ type: 'RECORD_ATTEMPT', attempt: attempt(1, true) }], elsewhere)).toBe(elsewhere);
    const state = run([{ type: 'RECORD_ATTEMPT', attempt: attempt(1, false) }], toAssessment());
    expect(state.attempts).toHaveLength(1);
  });

  it('gates the assessment screen on a submitted attempt, passed or not', () => {
    const state = toAssessment();
    expect(state.currentScreenId).toBe('S08');
    expect(flow.canAdvance(state)).toBe(false);
    expect(flow.canAdvance(run([{ type: 'RECORD_ATTEMPT', attempt: attempt(1, false) }], state))).toBe(true);
  });

  it('does not complete the course without a passed assessment, even at the end', () => {
    const failed = run([{ type: 'RECORD_ATTEMPT', attempt: attempt(1, false) }, { type: 'NEXT', at }], toAssessment());
    expect(failed.currentScreenId).toBe('S09');
    expect(failed.completedAt).toBeNull();
  });

  it('completes once, when an attempt passes, before the end screen is reached', () => {
    let state = run([{ type: 'RECORD_ATTEMPT', attempt: attempt(1, false) }], toAssessment());
    expect(state.completedAt).toBeNull();
    // The second attempt passes: complete there and then, on the assessment screen.
    state = run([{ type: 'RECORD_ATTEMPT', attempt: { ...attempt(2, true), completedAt: '2026-11-11T12:00:00.000Z' } }], state);
    expect(state.currentScreenId).toBe('S08');
    expect(state.completedAt).toBe('2026-11-11T12:00:00.000Z');
    const completedAt = state.completedAt;
    // Moving on, or a later failed attempt, does not change it.
    state = run([{ type: 'RECORD_ATTEMPT', attempt: attempt(3, false) }, { type: 'NEXT', at: '2026-11-11T13:00:00.000Z' }, { type: 'BACK' }], state);
    expect(state.completedAt).toBe(completedAt);
  });
});

describe('restore', () => {
  it('accepts a legitimate saved state', () => {
    const state = toJourney();
    expect(flow.restore(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });

  it('rejects malformed state and states that skip ahead', () => {
    expect(flow.restore(null)).toBeNull();
    expect(flow.restore({ ...flow.initialState(), extra: 1 })).toBeNull();
    expect(flow.restore({ ...flow.initialState(), currentScreenId: 'S09' })).toBeNull();
    expect(flow.restore({ ...flow.initialState(), currentScreenId: 'S77' })).toBeNull();
  });
});

describe('progress saved while the values screen was an exercise (up to 0.6.0)', () => {
  // The answers the exercise recorded, keyed "<screenId>:<itemId>", wrong tries included.
  const exerciseAnswers = { 'S06:item-a': ['v2', 'v1'], 'S06:item-b': ['v2'] };

  it('resumes in the middle of the exercise, on the values screen, and may move on', () => {
    const saved = { ...toValues(), answers: { ...toValues().answers, 'S06:item-a': ['v2'] } };
    const restored = flow.restore(JSON.parse(JSON.stringify(saved)));
    expect(restored).toEqual(saved);
    expect(flow.canAdvance(restored!)).toBe(true);
  });

  it('resumes past it with its old answers kept as they are and no longer read', () => {
    const saved = { ...toJourney(), answers: { ...toJourney().answers, ...exerciseAnswers } };
    const restored = flow.restore(JSON.parse(JSON.stringify(saved)));
    expect(restored).toEqual(saved);
    expect(flow.isScreenComplete(restored!, 'S06')).toBe(true);
  });

  it('counts it as passed when the learner is past it without having left it with "next"', () => {
    // Complete by its answers, the exercise let a learner go back to S05 and on to S07 through the chapter list.
    const saved = { ...toJourney(), completed: toJourney().completed.filter((id) => id !== 'S06'), answers: { ...toJourney().answers, ...exerciseAnswers } };
    const restored = flow.restore(JSON.parse(JSON.stringify(saved)));
    expect(restored?.currentScreenId).toBe('S07');
    expect(restored?.completed).toContain('S06');
    expect(flow.isScreenComplete(restored!, 'S06')).toBe(true);
  });

  it('still refuses a state past an activity that was not done', () => {
    // A view screen counts as passed, but an unanswered comparison before it does not.
    const skipped = { ...toJourney(), answers: { ...exerciseAnswers } };
    expect(flow.restore(JSON.parse(JSON.stringify(skipped)))).toBeNull();
  });
});
