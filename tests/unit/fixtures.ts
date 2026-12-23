import type { RawContent } from '../../src/content/loader';

const screen = (screenId: string, extra: Record<string, unknown> = {}) => ({
  screenId,
  chapter: screenId,
  title: screenId,
  targetMinutes: 1,
  onScreenText: [],
  mediaIds: [],
  interactionType: 'summary',
  completion: 'view',
  sourcePages: [],
  approvalStatus: 'DRAFT',
  ...extra,
});

const fb = (oid: string) => [{ kind: 'narration', audioId: `AUDIO-FB-${oid}` }];

export const scenario = (scenarioId: string, extra: Record<string, unknown> = {}) => ({
  scenarioId,
  title: scenarioId,
  track: 'common',
  caseLabel: 'מקרה',
  place: 'מקום',
  touchpoint: 't',
  values: [],
  skill: 'skill',
  scene: 'scene',
  question: 'question',
  situation: [{ kind: 'narration', audioId: 'AUDIO-S00-01' }],
  options: [
    { id: 'A', text: 'a', rating: 'undesirable', feedback: 'fa', feedbackBeats: fb('A') },
    { id: 'B', text: 'b', rating: 'preferred', feedback: 'fb', feedbackBeats: fb('B') },
    { id: 'C', text: 'c', rating: 'partial', feedback: 'fc', feedbackBeats: fb('C') },
  ],
  principle: 'p',
  sourcePages: [],
  approvalStatus: 'DRAFT',
  ...extra,
});

export const question = (questionId: string, track?: string, extra: Record<string, unknown> = {}) => ({
  questionId,
  ...(track ? { track } : {}),
  prompt: 'p',
  options: [
    { id: 'A', text: 'a', correct: true, feedback: 'f' },
    { id: 'B', text: 'b', correct: false, feedback: 'f' },
    { id: 'C', text: 'c', correct: false, feedback: 'f' },
  ],
  sourcePages: [],
  approvalStatus: 'DRAFT',
  ...extra,
});

const stage = (id: string, number: number) => ({ id, number, title: id, summary: 's', points: [{ text: 'a', at: 0.5 }, { text: 'b' }], sequence: `stage:${id}`, sourcePages: [9] });
const stageIds = ['one', 'two', 'three', 'four', 'five'];
const journeyStages = stageIds.map((id, i) => ({ id, number: i + 1, title: id }));

/**
 * A small course with a role-dependent branch:
 * S00 intro → S01 role → (reception: S02 | assistant: S03 | dentist and hygienist: S04 practice) → S05 compare → S06 values
 * → S07 journey → S08 assessment → S09 summary (end)
 */
export const branchingRaw = (): RawContent => ({
  course: {
    courseId: 'good-hands',
    courseVersion: '9.9.9',
    title: 'test',
    assessment: { passThreshold: 80, pointsPerDecision: 20, partialCreditRatio: 0, maxAttempts: null, note: '' },
    completionRule: 'assessment-passed',
    flow: {
      start: 'S00',
      end: 'S09',
      transitions: {
        S00: 'S01',
        S01: { reception: 'S02', assistant: 'S03', dentist: 'S04', hygienist: 'S04' },
        S02: 'S05',
        S03: 'S05',
        S04: 'S05',
        S05: 'S06',
        S06: 'S07',
        S07: 'S08',
        S08: 'S09',
      },
    },
  },
  screens: {
    'S00.json': screen('S00', {
      interactionType: 'intro',
      completion: 'interaction',
      sequences: { enter: [{ kind: 'narration', audioId: 'AUDIO-S00-01', visual: { id: 'chapter', props: { title: 't' } } }] },
    }),
    'S01.json': screen('S01', { interactionType: 'roleSelect', completion: 'interaction' }),
    'S02.json': screen('S02'),
    'S03.json': screen('S03'),
    'S04.json': screen('S04', {
      interactionType: 'scenario',
      completion: 'interaction',
      scenarioIds: { common: ['SC-COM-01'], clinician: ['SC-CLN-01'] },
    }),
    'S05.json': screen('S05', {
      interactionType: 'compare',
      completion: 'interaction',
      sequences: {
        enter: [
          { kind: 'composition', durationSec: 1.5, visual: { id: 'versionCard', props: { title: 'a' } } },
          { kind: 'video', mediaId: 'VID-A-01' },
          { kind: 'composition', durationSec: 1.5, visual: { id: 'versionCard', props: { title: 'b' } } },
          { kind: 'video', mediaId: 'VID-A-01' },
        ],
        feedback: [{ kind: 'narration', audioId: 'AUDIO-S00-01' }],
      },
      interaction: { type: 'compare', versions: [{ label: 'a', mediaId: 'VID-A-01' }, { label: 'b', mediaId: 'VID-A-01' }], questionId: 'Q-S05-01' },
    }),
    'S06.json': screen('S06', {
      interactionType: 'values',
      completion: 'view',
      sequences: { enter: [{ kind: 'composition', durationSec: 2, visual: { id: 'chapter', props: { title: 't' } } }] },
      interaction: { type: 'values', chapters: [{ valueId: 'v1', beatIndex: 0 }] },
    }),
    'S07.json': screen('S07', {
      interactionType: 'journey',
      completion: 'interaction',
      sequences: Object.fromEntries(
        stageIds.map((id) => [`stage:${id}`, [{ kind: 'composition', durationSec: 2, visual: { id: 'journey', props: { stages: journeyStages, active: id } } }, { kind: 'narration', audioId: 'AUDIO-S07-01' }]]),
      ),
      interaction: { type: 'journey', stages: stageIds.map((id, i) => stage(id, i + 1)), completion: { title: 'done', next: 'next' } },
    }),
    'S08.json': screen('S08', {
      interactionType: 'assessment',
      completion: 'interaction',
      interaction: { type: 'assessment', commonCount: 1, roleCount: 2, questionIds: ['Q-S08-01', 'Q-S08-02', 'Q-S08-03', 'Q-S08-04', 'Q-S08-05', 'Q-S08-06', 'Q-S08-07', 'Q-S08-08'] },
    }),
    'S09.json': screen('S09', { interactionType: 'summary' }),
  },
  scenarios: {
    'SC-COM-01.json': scenario('SC-COM-01'),
    'SC-COM-02.json': scenario('SC-COM-02', { critical: true }),
    'SC-REC-01.json': scenario('SC-REC-01', { track: 'reception' }),
    'SC-AST-01.json': scenario('SC-AST-01', { track: 'assistant' }),
    'SC-CLN-01.json': scenario('SC-CLN-01', { track: 'clinician' }),
  },
  questions: {
    'Q-S05-01.json': {
      questionId: 'Q-S05-01',
      prompt: 'p',
      options: [
        { id: 'A', text: 'a', correct: true, feedback: 'f' },
        { id: 'B', text: 'b', correct: false, feedback: 'f' },
        { id: 'C', text: 'c', correct: false, feedback: 'f' },
      ],
      feedbackSequence: 'feedback',
      sourcePages: [],
      approvalStatus: 'DRAFT',
    },
    // Assessment pool: 2 shared, 2 per track; question 1 is critical.
    'Q-S08-01.json': question('Q-S08-01', 'common', { critical: true, skill: 'פרטיות' }),
    'Q-S08-02.json': question('Q-S08-02', 'common'),
    'Q-S08-03.json': question('Q-S08-03', 'reception'),
    'Q-S08-04.json': question('Q-S08-04', 'reception'),
    'Q-S08-05.json': question('Q-S08-05', 'assistant'),
    'Q-S08-06.json': question('Q-S08-06', 'assistant'),
    'Q-S08-07.json': question('Q-S08-07', 'clinician'),
    'Q-S08-08.json': question('Q-S08-08', 'clinician'),
  },
  media: [
    { id: 'AUDIO-S00-01', kind: 'audio', status: 'ready', src: 'a.mp3', alt: 'a', durationSec: 5, captionsId: 'AUDIO-S00-01' },
    { id: 'AUDIO-S07-01', kind: 'audio', status: 'missing', alt: 'a' },
    ...['A', 'B', 'C'].map((o) => ({ id: `AUDIO-FB-${o}`, kind: 'audio', status: 'missing', alt: o })),
    { id: 'VID-A-01', kind: 'video', status: 'ready', src: 'v.mp4', alt: 'v', durationSec: 10, posterId: 'POSTER-A-01' },
    { id: 'POSTER-A-01', kind: 'image', status: 'ready', src: 'p.jpg', alt: 'p' },
  ],
  captions: { 'AUDIO-S00-01': { status: 'machine-transcribed', cues: [{ start: 0, end: 2, text: 'שלום' }] } },
  values: {
    sourcePages: [8],
    approvalStatus: 'DRAFT',
    values: ['v1', 'v2', 'v3'].map((id) => ({ id, name: id, description: id, subValues: ['a', 'b', 'c'] })),
  },
  // Dentists and hygienists share one track here, for scenarios and for questions, to test roles that share a track.
  // As shipped they share the clinician scenarios only; each has a question track of its own (src/content/roles.json).
  roles: [
    { id: 'reception', label: 'reception', scenarioTrack: 'reception', questionTrack: 'reception' },
    { id: 'assistant', label: 'assistant', scenarioTrack: 'assistant', questionTrack: 'assistant' },
    { id: 'dentist', label: 'dentist', scenarioTrack: 'clinician', questionTrack: 'clinician' },
    { id: 'hygienist', label: 'hygienist', scenarioTrack: 'clinician', questionTrack: 'clinician' },
  ],
});

/**
 * The same course after hygienists were given content of their own, by editing content only:
 * a scenario and two questions on the "hygienist" track, listed where the clinician ones are,
 * and the two track fields of the hygienist role in roles.json pointed at that track.
 */
export const hygienistTrackRaw = (): RawContent => {
  const raw = branchingRaw();
  raw.scenarios['SC-HYG-01.json'] = scenario('SC-HYG-01', { track: 'hygienist' });
  raw.questions['Q-S08-09.json'] = question('Q-S08-09', 'hygienist');
  raw.questions['Q-S08-10.json'] = question('Q-S08-10', 'hygienist');
  (raw.screens['S04.json'] as { scenarioIds: Record<string, string[]> }).scenarioIds.hygienist = ['SC-HYG-01'];
  (raw.screens['S08.json'] as { interaction: { questionIds: string[] } }).interaction.questionIds.push('Q-S08-09', 'Q-S08-10');
  raw.roles = (raw.roles as { id: string }[]).map((r) => (r.id === 'hygienist' ? { ...r, scenarioTrack: 'hygienist', questionTrack: 'hygienist' } : r));
  return raw;
};
