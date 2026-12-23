import { z } from 'zod';

/**
 * Content model. Every content file under src/content is validated against
 * these schemas at load time, so content can be edited without touching
 * components and mistakes fail fast with a readable message.
 */

/** What the learner chooses in S01. Saved with progress and reported in analytics. */
export const ROLES = ['reception', 'assistant', 'dentist', 'hygienist'] as const;
export const RoleSchema = z.enum(ROLES);
export type Role = z.infer<typeof RoleSchema>;

/** Role ids saved by earlier versions, and the role each one is now. */
export const LEGACY_ROLES: Record<string, Role> = { clinician: 'dentist' };

/**
 * Content tracks: the groups that role scenarios and assessment questions belong to.
 * A role is not a track. roles.json says which track each role takes its scenarios and
 * its questions from, so two roles can share a track and a role can be moved to a track
 * of its own by editing content only. Dentists and hygienists share the "clinician"
 * scenarios; in the assessment each has a question track of its own ("dentist",
 * "hygienist"), and a question can belong to both (see QuestionSchema).
 */
export const TRACKS = ['reception', 'assistant', 'clinician', 'dentist', 'hygienist'] as const;
export const TrackSchema = z.enum(TRACKS);
export type Track = z.infer<typeof TrackSchema>;
const ContentTrackSchema = z.union([z.literal('common'), TrackSchema]);
/** A question's track: "common", one track, or several tracks whose roles all see it. */
const QuestionTrackSchema = z.union([
  ContentTrackSchema,
  z
    .array(TrackSchema)
    .min(1)
    .refine((list) => new Set(list).size === list.length, { message: 'a track is listed twice' }),
]);

export const ApprovalStatusSchema = z.enum(['DRAFT', 'APPROVED']);
export type ApprovalStatus = z.infer<typeof ApprovalStatusSchema>;

export const InteractionTypeSchema = z.enum([
  'intro',
  'roleSelect',
  'compare',
  'values',
  'journey',
  'scenario',
  'measurement',
  'assessment',
  'summary',
]);
export type InteractionType = z.infer<typeof InteractionTypeSchema>;

const ScreenIdSchema = z.string().regex(/^S\d{2}$/, 'screenId must look like S00');
const ScenarioIdSchema = z.string().regex(/^SC-[A-Z]{3}-\d{2}$/, 'scenarioId must look like SC-COM-01');
const QuestionIdSchema = z.string().regex(/^Q-S\d{2}-\d{2}$/, 'questionId must look like Q-S02-01');
export const MediaIdSchema = z.string().regex(/^[A-Z]+(-[A-Z0-9]+)+$/, 'media id must look like IMG-WAIT-01');
const SourcePagesSchema = z.array(z.number().int().positive());

/** Remotion compositions available to content. Registered in src/remotion/registry.ts. */
export const COMPOSITION_IDS = [
  'opening',
  'chapter',
  'versionCard',
  'meetYossi',
  'compareFeedback',
  'valuesIntro',
  'valueSeeing',
  'valueAdapting',
  'valueAccompanying',
  'journey',
  'scenarioIntro',
  'scenarioFeedback',
  'measurement',
  'assessmentResult',
  'closing',
] as const;
export const CompositionIdSchema = z.enum(COMPOSITION_IDS);
export type CompositionId = z.infer<typeof CompositionIdSchema>;

/** Timed text for a composition, in seconds from the start of its narration. */
export const TimedTextSchema = z.strictObject({ at: z.number().nonnegative(), text: z.string().min(1) });
export type TimedText = z.infer<typeof TimedTextSchema>;

export const CompositionRefSchema = z.strictObject({
  id: CompositionIdSchema,
  /** Free-form, validated by the composition itself (see src/remotion/registry.ts). */
  props: z.record(z.string(), z.unknown()).default({}),
});
export type CompositionRef = z.infer<typeof CompositionRefSchema>;

/**
 * A beat is one unit of timed media. Beats in a sequence play one after
 * another and never overlap: narration, video dialogue and silent animation
 * each own the timeline while they run.
 */
/** Short name of a beat, shown in the segment timeline and on a playing video. */
const BeatLabelSchema = z.string().min(1).optional();

export const BeatSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('narration'),
    audioId: MediaIdSchema,
    /** Composition driven frame-by-frame by the narration clock. */
    visual: CompositionRefSchema.optional(),
    /** Fallback transcript for narration without captions (e.g. not yet supplied). */
    transcript: z.string().optional(),
    label: BeatLabelSchema,
  }),
  z.strictObject({ kind: z.literal('video'), mediaId: MediaIdSchema, label: BeatLabelSchema }),
  z.strictObject({
    kind: z.literal('composition'),
    visual: CompositionRefSchema,
    durationSec: z.number().positive(),
    label: BeatLabelSchema,
  }),
]);
export type Beat = z.infer<typeof BeatSchema>;

export const SequencesSchema = z.record(z.string().min(1), z.array(BeatSchema).min(1));

const OptionIdSchema = z.enum(['A', 'B', 'C']);

export const QuestionSchema = z
  .strictObject({
    questionId: QuestionIdSchema,
    /**
     * Assessment questions: "common" for everyone, or the track whose roles see it (roles.json).
     * A list puts the question in the pool of each track listed, e.g. ["dentist", "hygienist"].
     */
    track: QuestionTrackSchema.optional(),
    /** Area the question checks; failed areas are listed after the assessment. */
    skill: z.string().optional(),
    /** A miss is highlighted for review (e.g. privacy). It does not change the pass rule. */
    critical: z.boolean().optional(),
    prompt: z.string().min(1),
    options: z
      .array(z.strictObject({ id: OptionIdSchema, text: z.string().min(1), correct: z.boolean(), feedback: z.string().min(1) }))
      .length(3),
    /** Why the correct answer is correct; shown in the assessment review. */
    explanation: z.string().optional(),
    /** Sequence key on the owning screen played after any answer. */
    feedbackSequence: z.string().optional(),
    sourcePages: SourcePagesSchema,
    approvalStatus: ApprovalStatusSchema,
    /** Content written for the build rather than taken from approved material. */
    proposed: z.boolean().optional(),
  })
  .refine((q) => q.options.filter((o) => o.correct).length === 1, {
    message: 'exactly one option must be correct',
    path: ['options'],
  });
export type Question = z.infer<typeof QuestionSchema>;

/** The tracks a question belongs to: ["common"], one track, or each track of a list. */
export function questionTracks(question: Pick<Question, 'track'>): string[] {
  const { track } = question;
  return track === undefined ? [] : Array.isArray(track) ? track : [track];
}

const JourneyStageSchema = z.strictObject({
  id: z.string().regex(/^[a-z-]+$/),
  number: z.number().int().positive(),
  title: z.string().min(1),
  summary: z.string().min(1),
  /** Key points, revealed as the station narration reaches `at` (seconds); all shown when not narrated. */
  points: z.array(z.strictObject({ text: z.string().min(1), at: z.number().nonnegative().optional() })).min(2).max(5),
  /**
   * Extra points for some roles only (review of 10.12). Never timed: they follow the last narrated point,
   * so they need no recording. Together with `points` a role sees at most five.
   */
  rolePoints: z.partialRecord(RoleSchema, z.array(z.strictObject({ text: z.string().min(1) })).min(1)).optional(),
  imageId: MediaIdSchema.optional(),
  sequence: z.string().min(1),
  sourcePages: SourcePagesSchema,
});
export type JourneyStage = z.infer<typeof JourneyStageSchema>;

/** Interaction details, discriminated by type. Its presence and type are checked against interactionType. */
export const InteractionSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('compare'), versions: z.array(z.strictObject({ label: z.string(), mediaId: MediaIdSchema })).length(2), questionId: QuestionIdSchema }),
  z.strictObject({
    /**
     * The three principles, watched (S03). An index beside the frame jumps to the beat of each one.
     * There is nothing to answer: the screen is a view screen. Its exercise, matching actions to
     * principles, was removed in the review of 23.12 (archive/content/screens/S03-exercise.json).
     */
    type: z.literal('values'),
    chapters: z.array(z.strictObject({ valueId: z.string(), beatIndex: z.number().int().nonnegative() })).min(1),
  }),
  z.strictObject({
    type: z.literal('measurement'),
    /** Parts of the explainer, for the index beside the frame (beat 0 of "enter" is the explainer). */
    chapters: z.array(z.strictObject({ label: z.string(), at: z.number().nonnegative() })).min(1),
    questionIds: z.array(QuestionIdSchema).min(1),
  }),
  z.strictObject({
    type: z.literal('assessment'),
    /** Questions drawn per attempt: this many shared, plus this many for the learner's role. */
    commonCount: z.number().int().positive(),
    roleCount: z.number().int().positive(),
    questionIds: z.array(QuestionIdSchema).min(1),
  }),
  z.strictObject({
    type: z.literal('journey'),
    stages: z.array(JourneyStageSchema).length(5),
    completion: z.strictObject({ title: z.string(), next: z.string(), sequence: z.string().optional() }),
  }),
]);
export type Interaction = z.infer<typeof InteractionSchema>;

/** A plain list is shown to everyone. Otherwise: shared scenarios, then those of the learner's scenario track. */
const ScenarioRefsSchema = z.union([
  z.array(ScenarioIdSchema),
  z.strictObject({
    common: z.array(ScenarioIdSchema).optional(),
    reception: z.array(ScenarioIdSchema).optional(),
    assistant: z.array(ScenarioIdSchema).optional(),
    clinician: z.array(ScenarioIdSchema).optional(),
    dentist: z.array(ScenarioIdSchema).optional(),
    hygienist: z.array(ScenarioIdSchema).optional(),
  }),
]);

export const ScreenSchema = z.strictObject({
  screenId: ScreenIdSchema,
  /** Short label used in the chapter progress. */
  chapter: z.string().min(1),
  title: z.string().min(1),
  eyebrow: z.string().optional(),
  targetMinutes: z.number().positive(),
  learningObjective: z.string().optional(),
  onScreenText: z.array(z.string()),
  visualDescription: z.string().optional(),
  mediaIds: z.array(MediaIdSchema),
  /** Timed media. "enter" plays when the screen opens (after the learner's first gesture). */
  sequences: SequencesSchema.default({}),
  interactionType: InteractionTypeSchema,
  interaction: InteractionSchema.optional(),
  scenarioIds: ScenarioRefsSchema.optional(),
  /** 'view': may advance freely. 'interaction': the activity must be done first. */
  completion: z.enum(['view', 'interaction']),
  sourcePages: SourcePagesSchema,
  approvalStatus: ApprovalStatusSchema,
});
export type Screen = z.infer<typeof ScreenSchema>;

export const NarrationSchema = z.strictObject({
  audioId: MediaIdSchema,
  transcript: z.string().min(1),
});
export type Narration = z.infer<typeof NarrationSchema>;

export const OptionRatingSchema = z.enum(['preferred', 'partial', 'undesirable']);
export type OptionRating = z.infer<typeof OptionRatingSchema>;

export const ScenarioOptionSchema = z.strictObject({
  id: OptionIdSchema,
  text: z.string().min(1),
  rating: OptionRatingSchema,
  /** Short written feedback; the full explanation is the narrated feedback. */
  feedback: z.string().min(1),
  /** Played after this answer: its own narrated feedback, then an optional consequence clip. */
  feedbackBeats: z.array(BeatSchema).min(1),
});
export type ScenarioOption = z.infer<typeof ScenarioOptionSchema>;

export const ScenarioSchema = z
  .strictObject({
    scenarioId: ScenarioIdSchema,
    title: z.string().min(1),
    track: ContentTrackSchema,
    caseLabel: z.string().min(1),
    place: z.string().min(1),
    touchpoint: z.string().min(1),
    values: z.array(z.string()),
    skill: z.string().min(1),
    /** One-line summary shown while deciding. */
    scene: z.string().min(1),
    /** What the patient says, when it is not heard in a recording. */
    patientLine: z.strictObject({ speaker: z.string(), text: z.string().min(1), proposed: z.boolean() }).optional(),
    question: z.string().min(1),
    /** The situation: narration, and video where suitable footage exists. */
    situation: z.array(BeatSchema).min(1),
    /** The question asked aloud, when the situation does not end with it. */
    ask: z.array(BeatSchema).optional(),
    options: z.array(ScenarioOptionSchema).length(3),
    /** The service principle behind the preferred response. */
    principle: z.string().min(1),
    /** Flags a miss for mandatory review (e.g. privacy). The pass rule itself needs SME approval. */
    critical: z.boolean().optional(),
    sourcePages: SourcePagesSchema,
    approvalStatus: ApprovalStatusSchema,
    notes: z.string().optional(),
  })
  .refine((s) => new Set(s.options.map((o) => o.id)).size === 3, {
    message: 'option ids must be unique (A, B, C)',
    path: ['options'],
  })
  .refine((s) => s.options.filter((o) => o.rating === 'preferred').length === 1, {
    message: 'exactly one option must be rated "preferred"',
    path: ['options'],
  });
export type Scenario = z.infer<typeof ScenarioSchema>;

export const MediaKindSchema = z.enum(['image', 'video', 'animation', 'audio', 'captions']);
export type MediaKind = z.infer<typeof MediaKindSchema>;

export const MediaAssetSchema = z
  .strictObject({
    id: MediaIdSchema,
    kind: MediaKindSchema,
    /** missing: not supplied. blocked: supplied but not usable (see notes). ready: in public/media/.
     *  archived: not used by the course; the file is kept in archive/media/, outside the build. */
    status: z.enum(['missing', 'blocked', 'ready', 'archived']),
    /** Path relative to public/media/. Required once status is "ready". */
    src: z.string().optional(),
    /** Text alternative / description, shown in the placeholder while the asset is not ready. */
    alt: z.string().min(1),
    /** Measured with ffprobe; drives composition length for narration. */
    durationSec: z.number().positive().optional(),
    posterId: MediaIdSchema.optional(),
    captionsId: MediaIdSchema.optional(),
    /** Original upload this asset was produced from. */
    source: z.string().optional(),
    verification: z.string().optional(),
    approvalStatus: ApprovalStatusSchema.default('DRAFT'),
    notes: z.string().optional(),
  })
  .refine((m) => m.status !== 'ready' || Boolean(m.src), { message: 'a "ready" asset needs a src', path: ['src'] })
  .refine((m) => m.status !== 'ready' || !['audio', 'video'].includes(m.kind) || m.durationSec, {
    message: 'a "ready" audio or video asset needs a measured durationSec',
    path: ['durationSec'],
  });
export type MediaAsset = z.infer<typeof MediaAssetSchema>;

/**
 * One caption line. Learner text carries no full stop at its end (review of 7.12), so `text` ends
 * without one. A cue that ends on a word is therefore read as the end of a sentence; `runsOn` marks
 * the rare cue that stops mid-sentence, with the next cue carrying on (see transcriptOf).
 */
export const CueSchema = z.strictObject({ start: z.number().nonnegative(), end: z.number().positive(), text: z.string().min(1), runsOn: z.boolean().optional() });
export type Cue = z.infer<typeof CueSchema>;
export const CaptionsFileSchema = z.record(
  MediaIdSchema,
  z.strictObject({
    /** machine-transcribed: generated by local speech-to-text and corrected by hand; pending script check.
     *  script-aligned: the text is the script the recording was made from, timed to the pauses in the audio;
     *  pending a word-for-word check by speech-to-text. */
    status: z.enum(['machine-transcribed', 'script-aligned', 'approved']),
    note: z.string().optional(),
    cues: z.array(CueSchema).min(1),
  }),
);
export type CaptionsFile = z.infer<typeof CaptionsFileSchema>;

const TransitionSchema = z.union([
  ScreenIdSchema,
  z.strictObject({ reception: ScreenIdSchema, assistant: ScreenIdSchema, dentist: ScreenIdSchema, hygienist: ScreenIdSchema }),
]);

export const CourseConfigSchema = z.strictObject({
  courseId: z.literal('good-hands'),
  courseVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  /**
   * Earlier content versions whose saved progress still applies. Progress saved by one of them is restored, and
   * checked by Flow.restore, instead of being discarded; progress from any other version is discarded. List a
   * version here only once its saved state has been checked against the new screens.
   */
  resumesFrom: z.array(z.string().regex(/^\d+\.\d+\.\d+$/)).default([]),
  title: z.string().min(1),
  assessment: z.strictObject({
    passThreshold: z.number().min(0).max(100),
    pointsPerDecision: z.number().positive(),
    /** Share of pointsPerDecision granted for a "partial" option (0–1). */
    partialCreditRatio: z.number().min(0).max(1),
    maxAttempts: z.number().int().positive().nullable(),
    note: z.string(),
  }),
  /** Business rule behind course completion (course_completed, and "completed" in the LMS): passing the assessment. Viewing every screen is not enough. */
  completionRule: z.literal('assessment-passed'),
  /** Explicit navigation graph: each screen names its successor, optionally per role. */
  flow: z.strictObject({
    start: ScreenIdSchema,
    /** Last screen of the course. */
    end: ScreenIdSchema,
    transitions: z.record(ScreenIdSchema, TransitionSchema),
  }),
});
export type CourseConfig = z.infer<typeof CourseConfigSchema>;

export const ServiceValueSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  subValues: z.array(z.string().min(1)).length(3),
});
export const ValuesFileSchema = z.strictObject({
  sourcePages: SourcePagesSchema,
  approvalStatus: ApprovalStatusSchema,
  values: z.array(ServiceValueSchema).length(3),
});
export type ServiceValue = z.infer<typeof ServiceValueSchema>;
export type ValuesFile = z.infer<typeof ValuesFileSchema>;

export const RoleInfoSchema = z.strictObject({
  id: RoleSchema,
  label: z.string().min(1),
  /** Track whose scenarios this role practises (the key under a screen's scenarioIds). */
  scenarioTrack: TrackSchema,
  /** Track whose questions this role is drawn in the assessment. */
  questionTrack: TrackSchema,
});
export const RolesFileSchema = z
  .array(RoleInfoSchema)
  .refine((r) => ROLES.every((id) => r.filter((x) => x.id === id).length === 1), {
    message: 'every role must appear exactly once',
  });
export type RoleInfo = z.infer<typeof RoleInfoSchema>;

export interface Content {
  course: CourseConfig;
  screens: Record<string, Screen>;
  scenarios: Record<string, Scenario>;
  questions: Record<string, Question>;
  media: Record<string, MediaAsset>;
  captions: CaptionsFile;
  values: ValuesFile;
  roles: RoleInfo[];
}

/** The roles.json entry of a role; null before a role is chosen. */
export function roleInfoOf(roles: readonly RoleInfo[], role: Role | null): RoleInfo | null {
  return roles.find((r) => r.id === role) ?? null;
}

/** Scenario ids a screen presents to a role: shared ones first, then those of the role's scenario track. */
export function scenarioIdsFor(screen: Screen, role: RoleInfo | null): string[] {
  const refs = screen.scenarioIds;
  if (!refs) return [];
  if (Array.isArray(refs)) return refs;
  return [...(refs.common ?? []), ...(role ? (refs[role.scenarioTrack] ?? []) : [])];
}
