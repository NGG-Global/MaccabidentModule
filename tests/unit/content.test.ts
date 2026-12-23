import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { content, ui } from '../../src/content';
import { buildContent, ContentValidationError } from '../../src/content/loader';
import { ROLES, roleInfoOf, scenarioIdsFor } from '../../src/content/schema';
import { resolvePath } from '../../src/engine/flow';
import { LANDSCAPE_HIGH, LANDSCAPE_LOW, accompanyingLayout, samplePath } from '../../src/remotion/accompanying';
import { RING_NODE, cyclePoint, labelSide, ringLayout } from '../../src/remotion/cycle';
import { FRAME } from '../../src/remotion/registry';
import { joinCues } from '../../src/stage/captions';
import { branchingRaw, hygienistTrackRaw, scenario } from './fixtures';

/**
 * The Open section of docs/narration-changes.md without the blocks of the review of 10.12, which list again, for a
 * new script, some recordings that earlier reviews resolved. Those blocks are checked in 'review of 10.12'.
 */
const openBefore1012 = (doc: string) => {
  const open = doc.slice(doc.indexOf('## Open'), doc.indexOf('## Resolved'));
  const from = open.indexOf('**Review of 10.12');
  const to = open.indexOf('**Clinicians in gloves (10.12).**');
  return from === -1 ? open : open.slice(0, from) + open.slice(to);
};

/** The cue of a recording in which `phrase` is said; a timed line that names it appears within that cue. */
/** The S03 exercise, removed in the review of 23.12 and kept in the archive so that it can be restored. */
interface ArchivedExercise {
  learningObjective: string;
  completion: string;
  interactionType: string;
  sequences: Record<string, unknown>;
  interaction: { prompt: string; instruction: string; introSequence: string; feedbackSequence: string; items: { id: string; text: string; valueId: string; feedback: string }[] };
}
const archivedExercise = () => JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../archive/content/screens/S03-exercise.json'), 'utf8')) as ArchivedExercise;

const cueOf = (audioId: string, phrase: string) => {
  const cue = content.captions[audioId]!.cues.find((c) => c.text.includes(phrase));
  if (!cue) throw new Error(`${audioId} does not say "${phrase}"`);
  return cue;
};
const expectSaid = (at: number, audioId: string, phrase: string) => {
  const cue = cueOf(audioId, phrase);
  expect(at, `${audioId} "${phrase}"`).toBeGreaterThanOrEqual(cue.start);
  expect(at, `${audioId} "${phrase}"`).toBeLessThan(cue.end);
};

const problemsOf = (run: () => unknown): string[] => {
  try {
    run();
  } catch (error) {
    if (error instanceof ContentValidationError) return error.problems;
    throw error;
  }
  return [];
};

describe('shipped content', () => {
  it('passes validation, opens each role with its own two-version scene, then the shared core, the role cases and the assessment', () => {
    // S07 was removed on 24.11 and S05 on 3.12; ids stay stable, so the paths skip them.
    expect(Object.keys(content.screens).sort()).toEqual(['S00', 'S01', 'S02', 'S03', 'S04', 'S06', 'S08', 'S09', 'S10', 'S11', 'S12']);
    const opening = { reception: 'S02', assistant: 'S10', dentist: 'S11', hygienist: 'S12' } as const;
    for (const role of ROLES) expect(resolvePath(content.course, role), role).toEqual(['S00', 'S01', opening[role], 'S03', 'S04', 'S06', 'S08', 'S09']);
  });

  it('gives each opening scene two versions, the worse one first, and a question of its own', () => {
    const scenes: Record<string, [string | null, string, string, string]> = {
      S02: [null, 'VID-COMPARE-A-01', 'VID-COMPARE-B-01', 'Q-S02-01'],
      S10: ['VID-AST-REQUEST-01', 'VID-AST-COMPARE-A-01', 'VID-AST-COMPARE-B-01', 'Q-S10-01'],
      S11: ['VID-CLN-QUESTION-01', 'VID-DEN-COMPARE-A-01', 'VID-CLN-EXPLAIN-01', 'Q-S11-01'],
      S12: ['VID-AST-ANXIETY-01', 'VID-HYG-COMPARE-A-01', 'VID-HYG-COMPARE-B-01', 'Q-S12-01'],
    };
    for (const [id, [trigger, a, b, questionId]] of Object.entries(scenes)) {
      const screen = content.screens[id]!;
      const interaction = screen.interaction;
      if (interaction?.type !== 'compare') throw new Error(`${id} must be a comparison`);
      expect(interaction.versions.map((v) => [v.label, v.mediaId]), id).toEqual([['גרסה א', a], ['גרסה ב', b]]);
      expect(interaction.questionId, id).toBe(questionId);
      const videos = screen.sequences.enter!.filter((beat) => beat.kind === 'video').map((beat) => (beat.kind === 'video' ? beat.mediaId : ''));
      expect(videos, id).toEqual(trigger ? [trigger, a, b] : [a, b]);
      // Each scene introduces Yossi with its own narration; the question is asked aloud right after the second version.
      const enter = screen.sequences.enter!;
      expect(enter[1], id).toMatchObject({ kind: 'narration', audioId: id === 'S02' ? 'AUDIO-S02-01' : `AUDIO-${id}-01`, visual: { id: 'meetYossi' } });
      expect(enter.at(-1), id).toMatchObject({ kind: 'narration', audioId: 'AUDIO-S02-02' });
      // The treatment-room scenes share one explanation. S02 has a block of its own (review of 7.12), checked below.
      if (id !== 'S02') expect(screen.sequences.feedback, id).toEqual(content.screens.S10!.sequences.feedback);
      expect(content.questions[questionId]!.options.filter((o) => o.correct), id).toHaveLength(1);
    }
  });

  it('gives S02 an explanation of its own: AUDIO-S02-03-REC, with the practices it names (8.12)', () => {
    const [beat, ...rest] = content.screens.S02!.sequences.feedback!;
    expect(rest).toEqual([]);
    if (beat?.kind !== 'narration' || beat.visual?.id !== 'compareFeedback') throw new Error('the S02 explanation must be narration over compareFeedback');
    expect(beat.audioId).toBe('AUDIO-S02-03-REC');
    expect(content.media['AUDIO-S02-03-REC']).toMatchObject({ kind: 'audio', status: 'ready', src: 'AUDIO-S02-03-REC.mp3', captionsId: 'AUDIO-S02-03-REC' });
    const spoken = content.captions['AUDIO-S02-03-REC']!.cues.map((c) => c.text).join(' ');
    // Re-recorded on 10.12 for the screen of 10.12: the third practice is "בודקים עבורו ומכוונים".
    expect(spoken).toContain('מקבלים את המטופל בקשר עין, בחיוך ובברכה, בודקים עבורו ומכוונים אותו');
    const props = beat.visual.props as { practices: { at: number; text: string }[] };
    expect(props.practices.map((p) => p.text)).toEqual(['קשר עין וחיוך', 'ברכה אישית', 'בודקים עבורו ומכוונים']);
    // Each practice appears where it is said.
    props.practices.forEach((p, i) => expectSaid(p.at, 'AUDIO-S02-03-REC', ['בקשר עין', 'ובברכה', 'בודקים עבורו'][i]!));
    // Every line appears while it is said, and within the recording.
    const ats = JSON.stringify(beat.visual.props).match(/"at":([\d.]+)/g)!.map((m) => Number(m.slice(5)));
    expect(ats).toEqual([...ats].sort((x, y) => x - y));
    expect(Math.max(...ats)).toBeLessThan(content.media['AUDIO-S02-03-REC']!.durationSec!);
    // The treatment-room scenes keep the shared explanation.
    for (const id of ['S10', 'S11', 'S12']) expect(JSON.stringify(content.screens[id]!.sequences.feedback), id).toContain('"AUDIO-S02-03"');
  });

  it('gives every narration and video used in S00–S06 a measured duration and captions', () => {
    const beats = [
      ...['S00', 'S01', 'S02', 'S10', 'S11', 'S12', 'S03', 'S04'].flatMap((id) => Object.values(content.screens[id]!.sequences).flat()),
      ...Object.values(content.scenarios).flatMap((s) => [...s.situation, ...(s.ask ?? []), ...s.options.flatMap((o) => o.feedbackBeats)]),
    ];
    // Every recording is supplied, the introduction to the S03 exercise included (10.12).
    const notSupplied: string[] = [];
    for (const beat of beats) {
      if (beat.kind === 'composition') continue;
      const asset = content.media[beat.kind === 'narration' ? beat.audioId : beat.mediaId]!;
      if (notSupplied.includes(asset.id)) continue;
      expect(asset.status, asset.id).toBe('ready');
      expect(asset.durationSec, asset.id).toBeGreaterThan(0);
      expect(content.captions[asset.captionsId!]?.cues.length, asset.id).toBeGreaterThan(0);
    }
  });

  it('gives each scenario answer its own feedback recording, matching the answer id', () => {
    for (const s of Object.values(content.scenarios)) {
      // The delay case kept the recordings it had as the shared chapter S05.
      const prefix = s.scenarioId === 'SC-COM-01' ? 'AUDIO-S05' : `AUDIO-S06-${s.scenarioId.slice(3, 6)}${s.scenarioId.at(-1)}`;
      for (const o of s.options) {
        const first = o.feedbackBeats[0]!;
        expect(first.kind === 'narration' && first.audioId, `${s.scenarioId} ${o.id}`).toBe(`${prefix}-FB-${o.id}`);
      }
      // In every scenario the preferred response is the one whose feedback recording says so (B).
      expect(s.options.find((o) => o.rating === 'preferred')?.id, s.scenarioId).toBe('B');
    }
  });

  it('shows each role the S06 cases of its scenario track', () => {
    const cases = Object.fromEntries(content.roles.map((role) => [role.id, scenarioIdsFor(content.screens.S06!, role)]));
    expect(cases).toEqual({
      reception: ['SC-COM-01', 'SC-REC-01', 'SC-REC-02'],
      assistant: ['SC-AST-01', 'SC-AST-02'],
      // SC-CLN-01 became the dentist's opening scene (S11) and is archived.
      dentist: ['SC-CLN-02'],
      hygienist: ['SC-CLN-02'],
    });
    for (const role of content.roles) for (const id of cases[role.id]!) expect(content.scenarios[id]!.track, id).toBe(role.scenarioTrack);
    expect(content.scenarios['SC-CLN-01']).toBeUndefined();
    expect(content.scenarios['SC-COM-01']!.caseLabel).toBe('מקרה 1');
    // Each role counts its own cases from one, on the screen and in the animation that opens the case:
    // SC-CLN-02, the only clinician case since SC-CLN-01 left, is "מקרה 1".
    for (const role of content.roles)
      cases[role.id]!.forEach((id, i) => {
        const scenario = content.scenarios[id]!;
        expect(scenario.caseLabel, `${role.id} ${id}`).toBe(`מקרה ${i + 1}`);
        for (const beat of scenario.situation)
          if (beat.kind === 'narration' && beat.visual?.id === 'scenarioIntro') expect(beat.visual.props.caseLabel, id).toBe(scenario.caseLabel);
      });
  });

  it('offers four roles; dentists and hygienists share the clinician scenarios and have question tracks of their own', () => {
    expect(content.roles).toEqual([
      { id: 'reception', label: 'נציג/ת שירות', scenarioTrack: 'reception', questionTrack: 'reception' },
      { id: 'assistant', label: 'סייע/ת', scenarioTrack: 'assistant', questionTrack: 'assistant' },
      { id: 'dentist', label: 'רופא/ה', scenarioTrack: 'clinician', questionTrack: 'dentist' },
      { id: 'hygienist', label: 'שינן/ית', scenarioTrack: 'clinician', questionTrack: 'hygienist' },
    ]);
    expect(content.roles.map((r) => r.id)).toEqual([...ROLES]);
    for (const id of ['dentist', 'hygienist'] as const)
      expect(scenarioIdsFor(content.screens.S06!, roleInfoOf(content.roles, id)), id).toEqual(['SC-CLN-02']);
  });

  it('plays the S08 narration with the result, and the S09 narration with the closing, its lines timed to it (10.12)', () => {
    expect(content.media['AUDIO-S08']).toMatchObject({ status: 'ready', src: 'AUDIO-S08.mp3', captionsId: 'AUDIO-S08' });
    expect(content.screens.S08!.sequences.result).toEqual([expect.objectContaining({ kind: 'narration', audioId: 'AUDIO-S08' })]);
    expect(content.media['AUDIO-S09']).toMatchObject({ status: 'ready', src: 'AUDIO-S09.mp3', captionsId: 'AUDIO-S09' });
    const enter = content.screens.S09!.sequences.enter!;
    expect(enter.map((b) => b.kind)).toEqual(['video', 'narration']);
    const closing = enter[1]!;
    if (closing.kind !== 'narration' || closing.visual?.id !== 'closing') throw new Error('S09 must close on its narration');
    const props = closing.visual.props as { values: { at: number; text: string }[]; title: { at: number }; thanks: { at: number } };
    props.values.forEach((v, i) => expectSaid(v.at, 'AUDIO-S09', ['רואים אותך', 'מתאמצים למענך', 'ומלווים אותך'][i]!));
    expectSaid(props.title.at, 'AUDIO-S09', 'בידיים טובות');
    expectSaid(props.thanks.at, 'AUDIO-S09', 'תודה שהצטרפתם');
  });

  it('keeps the removed "learning and improving" section out of the course', () => {
    expect(Object.values(content.screens).some((s) => s.interactionType === 'measurement')).toBe(false);
    expect(Object.keys(content.questions).filter((id) => id.startsWith('Q-S07'))).toEqual([]);
    // No remaining question or scenario relies on the removed content (whole words, so "דיסקרטית" does not match "סקר").
    const removed = ['לקוח סמוי', 'תצפית', 'תצפיות', 'רמזור', 'סקר', 'שביעות רצון'];
    const word = (t: string) => new RegExp(`(?<![\\u0590-\\u05FF])${t}(?![\\u0590-\\u05FF])`);
    for (const item of [...Object.values(content.questions), ...Object.values(content.scenarios)]) {
      const text = JSON.stringify(item);
      for (const t of removed) expect(word(t).test(text), `${'questionId' in item ? item.questionId : item.scenarioId}: ${t}`).toBe(false);
    }
  });

  it('mentions the satisfaction survey once, in journey station 5, where the recording says it as the point appears', () => {
    const sentence = 'בסיום הביקור נשלח למטופל סקר שביעות רצון, שעוזר לנו להמשיך ולשפר את השירות';
    const journey = content.screens.S04!.interaction;
    if (journey?.type !== 'journey') throw new Error('S04 must be the journey');
    const mentions = journey.stages.flatMap((st) => st.points.filter((p) => p.text === sentence).map(() => st.id));
    expect(mentions).toEqual(['followup']);
    const point = journey.stages.find((st) => st.id === 'followup')!.points.find((p) => p.text === sentence)!;
    const cue = content.captions['AUDIO-S04-05']!.cues.find((c) => c.text.startsWith('בסיום הביקור נשלח למטופל סקר'))!;
    expect(point.at).toBe(cue.start);
  });

  it('numbers no chapter: no "פרק N" above a title and no number on a chapter card (review of 7.12)', () => {
    // The header's steps count eight chapters per role; a second numbering beside them ("פרק 1" at step 3) contradicted it.
    const cards = Object.values(content.screens).flatMap((screen) => {
      expect(screen.eyebrow ?? '', screen.screenId).not.toMatch(/פרק\s*\d/);
      return Object.values(screen.sequences).flat().filter((beat) => beat.kind !== 'video' && beat.visual?.id === 'chapter');
    });
    expect(cards.length).toBe(8); // S02, S03, S04, S06, S08, S10, S11, S12
    for (const card of cards) expect(Object.keys(card.kind !== 'video' && card.visual ? card.visual.props : {}).sort()).not.toContain('number');
    for (const id of ['S02', 'S03', 'S04', 'S06', 'S08', 'S10', 'S11', 'S12']) expect(content.screens[id]!.eyebrow, id).toBeUndefined();
    // The eyebrows that are not chapter numbers stay.
    expect(content.screens.S01!.eyebrow).toBe('לפני שמתחילים');
    expect(content.screens.S09!.eyebrow).toBe('סיום');
  });

  it('has every ready file in public/media and every archived file in archive/media', () => {
    const root = path.resolve(__dirname, '../..');
    for (const asset of Object.values(content.media)) {
      if (asset.status === 'ready') expect(fs.existsSync(path.join(root, 'public/media', asset.src!)), asset.id).toBe(true);
      if (asset.status === 'archived') {
        expect(fs.existsSync(path.join(root, 'archive/media', asset.src!)), asset.id).toBe(true);
        expect(fs.existsSync(path.join(root, 'public/media', asset.src!)), `${asset.id} must not ship`).toBe(false);
      }
    }
    const listed = new Set(Object.values(content.media).filter((a) => a.status === 'ready').map((a) => a.src));
    const shipped = fs.readdirSync(path.join(root, 'public/media')).filter((f) => f !== 'README.md');
    expect(shipped.filter((f) => !listed.has(f)), 'files shipped without a ready manifest entry').toEqual([]);
  });

  it('marks every assessment question as proposed and checks enough questions per role', () => {
    const s08 = content.screens.S08!.interaction;
    expect(s08?.type).toBe('assessment');
    if (s08?.type !== 'assessment') return;
    for (const id of s08.questionIds) expect(content.questions[id]?.proposed, id).toBe(true);
    expect(s08.commonCount + s08.roleCount).toBe(5);
    expect(content.course.assessment.pointsPerDecision * 5).toBe(100);
  });

  it('times every animated line within its narration', () => {
    for (const screen of Object.values(content.screens))
      for (const beats of Object.values(screen.sequences))
        for (const beat of beats) {
          if (beat.kind !== 'narration' || !beat.visual) continue;
          const duration = content.media[beat.audioId]!.durationSec!;
          const ats = JSON.stringify(beat.visual.props).match(/"at":([\d.]+)/g)?.map((m) => Number(m.slice(5))) ?? [];
          for (const at of ats) expect(at, `${screen.screenId} ${beat.audioId}`).toBeLessThan(duration);
        }
  });

  it('uses supplied narration for every S04 station and the chapter closing', () => {
    for (let i = 0; i <= 6; i++) expect(content.media[`AUDIO-S04-0${i}`]?.status).toBe('ready');
    // The S03 exercise feedback was supplied too; it was archived with the exercise on 23.12.
    expect(content.media['AUDIO-S03-FB-01']?.status).toBe('archived');
    const journey = content.screens.S04!.interaction;
    expect(journey?.type === 'journey' && journey.completion.sequence).toBe('complete');
  });

  it('has the station 3 recording name the third station', () => {
    expect(content.captions['AUDIO-S04-03']!.cues[0]!.text).toContain('התחנה השלישית');
  });

  it('keeps unapproved material flagged as DRAFT', () => {
    expect(Object.values(content.screens).every((s) => s.approvalStatus === 'DRAFT')).toBe(true);
    expect(Object.values(content.questions).every((q) => q.approvalStatus === 'DRAFT')).toBe(true);
  });
});

describe('content validation', () => {
  it('accepts the fixture course', () => {
    expect(() => buildContent(branchingRaw())).not.toThrow();
  });

  it('rejects a scenario in which two answers share one feedback recording', () => {
    const raw = branchingRaw();
    const bad = scenario('SC-COM-01');
    bad.options[2]!.feedbackBeats = bad.options[0]!.feedbackBeats;
    raw.scenarios['SC-COM-01.json'] = bad;
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('two options share the same feedback narration');
  });

  it('rejects an assessment pool without enough questions for a role', () => {
    const raw = branchingRaw();
    delete raw.questions['Q-S08-08.json'];
    const s08 = raw.screens['S08.json'] as { interaction: { questionIds: string[] } };
    s08.interaction.questionIds = s08.interaction.questionIds.filter((id) => id !== 'Q-S08-08');
    const problems = problemsOf(() => buildContent(raw)).join('\n');
    // Both roles that draw from the clinician questions are named.
    expect(problems).toContain('needs at least 2 questions for role dentist (question track clinician)');
    expect(problems).toContain('needs at least 2 questions for role hygienist (question track clinician)');
  });

  it('accepts hygienists on a track of their own when its scenarios and questions exist', () => {
    expect(() => buildContent(hygienistTrackRaw())).not.toThrow();
  });

  it('rejects a role pointed at a track that has no scenarios or too few questions', () => {
    const raw = hygienistTrackRaw();
    delete (raw.screens['S04.json'] as { scenarioIds: Record<string, string[]> }).scenarioIds.hygienist;
    delete (raw.screens['S04.json'] as { scenarioIds: Record<string, string[]> }).scenarioIds.common;
    delete raw.questions['Q-S08-10.json'];
    const s08 = raw.screens['S08.json'] as { interaction: { questionIds: string[] } };
    s08.interaction.questionIds = s08.interaction.questionIds.filter((id) => id !== 'Q-S08-10');
    const problems = problemsOf(() => buildContent(raw)).join('\n');
    expect(problems).toContain('no scenarios for role hygienist (scenario track hygienist)');
    expect(problems).toContain('needs at least 2 questions for role hygienist (question track hygienist)');
    expect(problems).not.toContain('role dentist');
  });

  it('rejects a scenario listed under a track it does not belong to', () => {
    const raw = branchingRaw();
    (raw.screens['S04.json'] as { scenarioIds: Record<string, string[]> }).scenarioIds.clinician = ['SC-REC-01'];
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('scenario SC-REC-01 (track reception) is listed under track clinician');
  });

  it('rejects an unknown role, an unknown track, and a roles file that misses a role', () => {
    const roles = () => branchingRaw().roles as Record<string, string>[];
    const withRoles = (list: unknown) => problemsOf(() => buildContent({ ...branchingRaw(), roles: list })).join('\n');
    expect(withRoles(roles().map((r) => (r.id === 'dentist' ? { ...r, id: 'clinician' } : r)))).toContain('roles.json');
    expect(withRoles(roles().map((r) => (r.id === 'dentist' ? { ...r, questionTrack: 'nurse' } : r)))).toContain('roles.json');
    expect(withRoles(roles().filter((r) => r.id !== 'hygienist'))).toContain('every role must appear exactly once');
  });

  it('rejects a scenario with two preferred options', () => {
    const raw = branchingRaw();
    const bad = scenario('SC-COM-01');
    bad.options[0]!.rating = 'preferred';
    raw.scenarios['SC-COM-01.json'] = bad;
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('exactly one option must be rated "preferred"');
  });

  it('rejects a question without exactly one correct option', () => {
    const raw = branchingRaw();
    (raw.questions['Q-S05-01.json'] as { options: { correct: boolean }[] }).options[1]!.correct = true;
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('exactly one option must be correct');
  });

  it('rejects ready narration without captions or transcript', () => {
    const raw = branchingRaw();
    raw.captions = {};
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('has neither captions nor a transcript');
  });

  it('rejects composition props that do not fit the composition', () => {
    const raw = branchingRaw();
    const s06 = raw.screens['S06.json'] as { sequences: { enter: { visual: { props: Record<string, unknown> } }[] } };
    s06.sequences.enter[0]!.visual.props = { subtitle: 'בלי כותרת' };
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('composition chapter props at title');
    // A chapter card takes no number any more.
    s06.sequences.enter[0]!.visual.props = { number: '02', title: 't' };
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('composition chapter props');
  });

  it('rejects references to unknown media, sequences and questions', () => {
    const raw = branchingRaw();
    (raw.screens['S02.json'] as { mediaIds: string[] }).mediaIds = ['IMG-NOPE-01'];
    (raw.questions['Q-S05-01.json'] as { feedbackSequence: string }).feedbackSequence = 'nope';
    const problems = problemsOf(() => buildContent(raw)).join('\n');
    expect(problems).toContain('IMG-NOPE-01 is not in media-manifest.json');
    expect(problems).toContain('unknown sequence "nope"');
  });

  it('rejects an interaction block that does not match the interaction type', () => {
    const raw = branchingRaw();
    delete (raw.screens['S07.json'] as { interaction?: unknown }).interaction;
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('needs an interaction of type journey');
  });

  it('rejects a flow in which a role cannot reach the end screen', () => {
    const raw = branchingRaw();
    delete (raw.course as { flow: { transitions: Record<string, unknown> } }).flow.transitions.S03;
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('role assistant cannot reach the end screen');
  });

  it('rejects a station point timed after its narration', () => {
    const raw = branchingRaw();
    const media = raw.media as Record<string, unknown>[];
    media.push({ id: 'AUDIO-S07-02', kind: 'audio', status: 'ready', src: 'b.mp3', alt: 'b', durationSec: 3, captionsId: 'AUDIO-S00-01' });
    const s07 = raw.screens['S07.json'] as { sequences: Record<string, { kind: string; audioId?: string }[]>; interaction: { stages: { points: { text: string; at?: number }[] }[] } };
    s07.sequences['stage:one']![1]!.audioId = 'AUDIO-S07-02';
    s07.interaction.stages[0]!.points[0]!.at = 9;
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('is timed after its narration ends');
  });

  it('rejects ready audio or video without a measured duration', () => {
    const raw = branchingRaw();
    (raw.media as Record<string, unknown>[])[0]!.durationSec = undefined;
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('needs a measured durationSec');
  });
});

describe('scenarioIdsFor', () => {
  const { screens, roles } = buildContent(branchingRaw());
  it('returns shared scenarios first, then those of the role\'s scenario track', () => {
    for (const id of ['dentist', 'hygienist'] as const) expect(scenarioIdsFor(screens.S04!, roleInfoOf(roles, id)), id).toEqual(['SC-COM-01', 'SC-CLN-01']);
    expect(scenarioIdsFor(screens.S04!, roleInfoOf(roles, 'reception'))).toEqual(['SC-COM-01']);
    expect(scenarioIdsFor(screens.S04!, null)).toEqual(['SC-COM-01']);
  });
});

describe('values wording (client request)', () => {
  const text = (id: string) => JSON.stringify(content.screens[id]);

  it('names compassion on the "רואים אותך" screen and in the communication behaviours', () => {
    const s03 = text('S03');
    expect(s03).toContain('אנחנו מזהים מראש את הצרכים של המטופל, גם כשהוא לא אומר אותם');
    expect(s03).toContain('מגלים חמלה במידת הצורך');
    expect(text('S04')).toContain('הסברים, אמפתיה וחמלה');
  });

  it('describes how the values show at work with "בא לידי ביטוי", not "מתבטא"', () => {
    for (const id of Object.keys(content.screens)) expect(text(id)).not.toContain('מתבטא');
    expect(JSON.stringify(content.captions)).not.toContain('מתבטא');
    expect(text('S03')).toContain('בא לידי ביטוי');
  });
});

describe('review of 2.12', () => {
  const NOT_SHOWN = new Set(['notes', 'note', 'visualDescription', 'source', 'verification']);
  /** Every Hebrew string a learner can meet in a content object, with its path. */
  const strings = (value: unknown, where: string): Array<[string, string]> =>
    typeof value === 'string'
      ? /[\u0590-\u05FF]/.test(value)
        ? [[where, value]]
        : []
      : value && typeof value === 'object'
        ? Object.entries(value).flatMap(([k, v]) => (NOT_SHOWN.has(k) ? [] : strings(v, `${where}.${k}`)))
        : [];
  const learnerText = [
    ...strings(ui, 'ui'),
    ...strings(content.values, 'values'),
    ...strings(content.roles, 'roles'),
    ...Object.values(content.screens).flatMap((s) => strings(s, s.screenId)),
    ...Object.values(content.scenarios).flatMap((s) => strings(s, s.scenarioId)),
    ...Object.values(content.questions).flatMap((q) => strings(q, q.questionId)),
  ];
  /** Text of the media manifest that reaches the learner: the description shown or read out in place of a file. */
  const mediaText = Object.values(content.media).map((asset): [string, string] => [`media.${asset.id}.alt`, asset.alt]);
  /** Captions are shown on screen line by line, so each cue is learner text too. Their wording is the recordings'. */
  const cueText = Object.entries(content.captions).flatMap(([id, file]) => file.cues.map((cue, i): [string, string] => [`captions.${id}[${i}]`, cue.text]));
  const word = (t: string) => new RegExp(`(?<![\\u0590-\\u05FF])${t}(?![\\u0590-\\u05FF])`);
  const journey = () => {
    const interaction = content.screens.S04!.interaction;
    if (interaction?.type !== 'journey') throw new Error('S04 must be the journey');
    return interaction.stages;
  };
  const points = (id: string) => journey().find((s) => s.id === id)!.points.map((p) => p.text);

  it('ends no learner text with a full stop, captions included', () => {
    expect(learnerText.length).toBeGreaterThan(400);
    expect(cueText.length).toBeGreaterThan(300);
    expect([...learnerText, ...mediaText, ...cueText].filter(([, text]) => /\.["”]?$/.test(text)).map(([where]) => where)).toEqual([]);
    // Only the last full stop went: sentences inside one string keep theirs, and questions keep their mark.
    expect(content.captions['VID-REC-CLOSING-01']!.cues.map((c) => c.text)).toContain('הרופא המליץ על המשך טיפול. בוא נקבע את זה יחד');
    expect(content.captions['AUDIO-S02-02']!.cues[0]!.text).toBe('ראיתם את שתי הגרסאות?');
  });

  it('still reads as sentences in the transcript: a full stop between cues that end a sentence, none after the last', () => {
    const cues = content.captions['AUDIO-S04-01']!.cues;
    const transcript = joinCues(cues);
    expect(transcript).toMatch(/^התחנה הראשונה היא ההיערכות לקבלת המטופל\. עוד לפני שהמטופל נכנס, אנחנו יכולים/);
    expect(transcript).toMatch(/שירות טוב מתחיל בהכנה טובה$/);
    expect(joinCues(content.captions['AUDIO-S02-02']!.cues)).toBe('ראיתם את שתי הגרסאות? עכשיו חשבו רגע. מה נעשה אחרת בגרסה השנייה, ואיך זה השפיע על יוסי? בחרו את התשובה המתאימה ביותר');
    // A cue that stops mid-sentence is marked, so no full stop is put in the middle of the sentence.
    expect(joinCues(content.captions['AUDIO-S03-03']!.cues)).toContain('זה אומר לעשות את המיטב במסגרת התפקיד והאפשרויות שלנו כדי למצוא מענה מתאים');
    const midSentence = Object.entries(content.captions).flatMap(([id, file]) => file.cues.filter((c) => c.runsOn).map(() => id));
    expect(midSentence).toEqual(['AUDIO-S03-01', 'AUDIO-S03-03', 'AUDIO-S04-02', 'AUDIO-S04-05', 'AUDIO-S04-05', 'AUDIO-S04-05', 'AUDIO-S05-FB-B', 'AUDIO-S06-CLN1-FB-B', 'AUDIO-S09']);
    expect(joinCues(content.captions['AUDIO-S04-05']!.cues)).toContain('אחרי טיפול מורכב, אנחנו יוצרים איתו קשר כדי לבדוק איך הוא מרגיש');
    for (const [id, file] of Object.entries(content.captions)) expect(joinCues(file.cues), id).not.toMatch(/[,:]\.|\.\.|\.$/);
  });

  it('calls the three service principles "עקרונות", not "ערכים"', () => {
    const old = word('[הלבמוש]*ערכ?[ךי]ם?');
    expect([...learnerText, ...mediaText].filter(([, text]) => old.test(text)).map(([where]) => where)).toEqual([]);
    expect(content.screens.S03!.title).toBe('שלושת עקרונות השירות');
    expect(content.screens.S03!.chapter).toBe('שלושה עקרונות');
    expect(ui.values.index).toBe('שלושת העקרונות');
    expect(content.questions['Q-S08-02']!.prompt).toContain("מבטאת את העיקרון 'רואים אותך'");
  });

  // The learner was addressed in the masculine singular from 2.12 until the review of 10.12, which chose the plural: see 'review of 10.12'.

  it('opens without the line "תפיסת השירות של מכבידנט" and speaks of the experience, not the feeling', () => {
    const s00 = content.screens.S00!;
    expect(s00.eyebrow).toBeUndefined();
    const text = JSON.stringify(s00);
    expect(text).not.toContain('תפיסת השירות של מכבידנט');
    expect(text).toContain('החוויה הזאת לא מתחילה בכיסא הטיפולים');
    expect(text).not.toContain('התחושה הזאת');
  });

  it('lists the role titles alone, without descriptions', () => {
    for (const role of content.roles) expect(Object.keys(role).sort(), role.id).toEqual(['id', 'label', 'questionTrack', 'scenarioTrack']);
  });

  it('gives journey stations 1, 2 and 5 the points agreed in the reviews of 2.12 and 7.12', () => {
    expect(points('prep')).toEqual(['סביבת עבודה מסודרת', 'תג שם גלוי', 'מערכות פועלות ומערכת ניהול התורים מוכנה', 'היכרות עם המידע הרלוונטי ועדכון על עיכובים צפויים']);
    // Worded again on 10.12 and re-recorded the same day: the points follow the order in which the recordings say them.
    expect(points('contact')).toEqual(['קשר עין וחיוך', 'הצגה עצמית', 'פנייה למטופל בשמו, גם כדי לוודא את זהותו']);
    expect(points('followup')).toEqual([
      'יצירת קשר אחרי טיפול מורכב, כדי לבדוק איך המטופל מרגיש, בהתאם לתפקיד ולנהלים',
      'עמידה במה שהבטחנו: מי שרשמנו אצלנו למעקב אישי מקבל עדכון כשמתפנה תור',
      'בסיום הביקור נשלח למטופל סקר שביעות רצון, שעוזר לנו להמשיך ולשפר את השירות',
    ]);
    const at = (id: string) => journey().find((s) => s.id === id)!.points.map((p) => p.at!);
    at('contact').forEach((t, i) => expectSaid(t, 'AUDIO-S04-02', ['קשר עין וחיוך', 'הצגה עצמית', 'ופנייה למטופל בשמו'][i]!));
    at('followup').forEach((t, i) => expectSaid(t, 'AUDIO-S04-05', ['אחרי טיפול מורכב', 'כשהבטחנו למטופל', 'סקר שביעות רצון'][i]!));
  });

  it('acknowledges the wait, not the feeling, in the feedback for the preferred answer to the delay', () => {
    const b = content.scenarios['SC-COM-01']!.options.find((o) => o.id === 'B')!;
    expect(b.feedback).toContain('מכירים בהמתנה של יוסי');
    expect(JSON.stringify(b)).not.toContain('מכירים בתחושה');
  });
});

describe('review of 7.12', () => {
  const journey = () => {
    const interaction = content.screens.S04!.interaction;
    if (interaction?.type !== 'journey') throw new Error('S04 must be the journey');
    return interaction.stages;
  };
  const stage = (id: string) => journey().find((s) => s.id === id)!;
  const text = (id: string) => JSON.stringify(content.screens[id]);

  it('shows the agreed wording in S03, S04 and S06', () => {
    expect(text('S03')).toContain('מבררים אם יש צורך נוסף');
    expect(text('S03')).not.toContain('לא משאירים סימני שאלה');
    expect(stage('prep').points[0]!.text).toBe('סביבת עבודה מסודרת');
    expect(stage('contact').summary).toBe('כאן נבנה הקשר עם המטופל');
    expect(stage('closing').points.at(-1)!.text).toBe('וידוא שהמטופל יודע מה עליו לעשות בהמשך');
    expect(stage('followup').points).toHaveLength(3);
    expect(text('S04')).not.toMatch(/סדרת טיפולים|תור שלא התקיים|לסדר ולזהות/);
    expect(content.screens.S04!.learningObjective).toBe('להכיר ולזהות חמש נקודות מגע בדיאלוג השירותי');
    const card = content.screens.S06!.sequences.enter![0]!;
    expect(card.kind === 'composition' && card.visual.props).toEqual({ title: 'תרחישים מהשטח' });
  });

  it('takes the recordings of 8.12 as the reference: captions follow what is said, and they are resolved, not open', () => {
    const doc = fs.readFileSync(path.resolve(__dirname, '../../docs/narration-changes.md'), 'utf8');
    // Items of earlier reviews still open. Recordings listed again for the new script of 10.12 are checked in 'review of 10.12'.
    const open = openBefore1012(doc);
    const resolved = doc.slice(doc.indexOf('**8.12'), doc.indexOf('**3.12'));
    const ids = ['AUDIO-S03-04', 'AUDIO-S04-01', 'AUDIO-S04-02', 'AUDIO-S04-04', 'AUDIO-S04-05', 'AUDIO-S02-03-REC', 'AUDIO-S02-02', 'AUDIO-S06-REC1-FB-B', 'AUDIO-S05-FB-B', 'AUDIO-S08'];
    // Six of them were recorded again on 10.12, in the plural; see 'review of 10.12'.
    const again = ['AUDIO-S04-02', 'AUDIO-S04-05', 'AUDIO-S02-03-REC', 'AUDIO-S02-02', 'AUDIO-S06-REC1-FB-B', 'AUDIO-S08'];
    for (const id of ids) {
      expect(open, id).not.toContain(`\`${id}\``);
      expect(resolved.split('\n').filter((line) => line.startsWith(`| \`${id}\``)), id).toHaveLength(1);
      expect(content.media[id], id).toMatchObject({ status: 'ready', src: `${id}.mp3`, captionsId: id });
      const day = again.includes(id) ? '2026-12-10' : '2026-12-08';
      expect(content.media[id]!.source, id).toMatch(new RegExp(`^ElevenLabs_${day}T.*\\.mp3 \\(delivered ${day}\\)$`));
      expect(content.media[id]!.verification, id).toMatch(/word for word by local speech-to-text/);
      expect(content.captions[id]?.status, id).toBe('machine-transcribed');
      expect(fs.existsSync(path.resolve(__dirname, `../../public/media/${id}.mp3`)), id).toBe(true);
    }
    const said = (id: string) => content.captions[id]!.cues.map((c) => c.text).join(' ');
    expect(said('AUDIO-S03-04')).toContain('בכל שלב אנחנו מבררים אם יש למטופל צורך נוסף');
    expect(said('AUDIO-S04-01')).toContain('סביבת עבודה מסודרת');
    expect(said('AUDIO-S04-02')).toContain('כאן נבנה הקשר איתו');
    expect(said('AUDIO-S04-04')).toContain('מה עליו לעשות בהמשך');
    expect(said('AUDIO-S04-05')).toContain('אחרי טיפול מורכב, אנחנו יוצרים איתו קשר כדי לבדוק איך הוא מרגיש, בהתאם לתפקיד ולנהלים');
    expect(said('AUDIO-S04-05')).not.toContain('סדרת טיפולים');
  });

  it('shows the point on a complex treatment in station 5 while that sentence is said', () => {
    const followup = content.screens.S04!.interaction;
    if (followup?.type !== 'journey') throw new Error('S04 is the journey');
    const point = followup.stages.find((s) => s.id === 'followup')!.points.find((p) => p.text.includes('טיפול מורכב'))!;
    const cue = content.captions['AUDIO-S04-05']!.cues.find((c) => c.text.startsWith('אחרי טיפול מורכב'))!;
    expect(point.at).toBeGreaterThanOrEqual(cue.start);
    expect(point.at).toBeLessThan(cue.end);
  });

  it('anchors the crop of STILL-PREP-01 in the opening on the person, and of nothing else', () => {
    const opening = content.screens.S00!.sequences.enter!.find((beat) => beat.kind !== 'video' && beat.visual?.id === 'opening')!;
    const props = (opening.kind !== 'video' && opening.visual ? opening.visual.props : {}) as { photos: string[]; focus?: Record<string, string> };
    expect(props.photos[0]).toBe('STILL-PREP-01');
    expect(props.focus).toEqual({ 'STILL-PREP-01': '19% 50%' });
  });

  it('lays a button over every station of the animated ring, on the node the composition draws', () => {
    for (const frame of [FRAME.landscape, FRAME.portrait]) {
      const { box, left, top, labelWidth, labelGap } = ringLayout(frame.width, frame.height);
      const d = box * RING_NODE;
      for (let i = 0; i < 5; i++) {
        const p = cyclePoint(i, 5);
        // Node and title stay inside the frame, so the button over them is reachable in full.
        expect(left + p.x * box - d / 2 - (labelSide(i, 5) === 'left' ? labelGap + labelWidth : 0)).toBeGreaterThanOrEqual(0);
        expect(left + p.x * box + d / 2 + (labelSide(i, 5) === 'right' ? labelGap + labelWidth : 0)).toBeLessThanOrEqual(frame.width);
        expect(top + p.y * box - d / 2).toBeGreaterThanOrEqual(0);
        expect(top + p.y * box + d / 2).toBeLessThanOrEqual(frame.height);
      }
    }
  });
});

describe('reception cases rewritten (2.12)', () => {
  const rec = (id: string) => content.scenarios[id]!;
  const option = (id: string, o: string) => rec(id).options.find((x) => x.id === o)!;
  const onScreen = (id: string) => JSON.stringify({ ...rec(id), notes: undefined });

  it('SC-REC-01 is the referral from the doctor: check the file, show the recommendations, arrange what comes next', () => {
    const sc = rec('SC-REC-01');
    expect(sc.scene).toBe('יוסי ניגש לנציג השירות אחרי שהרופא הפנה אותו לקבוע את המשך הטיפול'); // 10.12
    expect(sc.patientLine).toEqual({ speaker: 'יוסי', text: 'שלום, הרופא אמר לי לגשת אליכם לקבוע את ההמשך', proposed: false }); // recorded in VID-REC-REFERRAL-01
    expect(option('SC-REC-01', 'B').rating).toBe('preferred');
    expect(option('SC-REC-01', 'B').text).toContain('אני נכנס/ת לתיק שלך');
    expect(sc.principle).toBe('נכנסים לתיק, משקפים את המלצות הרופא ומתאמים את ההמשך'); // 10.12
    expect(onScreen('SC-REC-01')).not.toContain('מסמכים');
  });

  it('SC-REC-02 is a promise to update from the waiting list, kept by contacting Yossi directly (10.12)', () => {
    const sc = rec('SC-REC-02');
    expect(sc.place).toBe('רשימת ההמתנה');
    expect(option('SC-REC-02', 'B').rating).toBe('preferred');
    expect(option('SC-REC-02', 'B').text).toBe('ליצור קשר ישירות עם יוסי, להציע לו את התור ולתעד את העדכון');
    expect(sc.principle).toBe('מה שהבטחנו, אנחנו מקיימים: פונים ישירות למטופל, לפי הנהלים ועם תיעוד');
    expect(onScreen('SC-REC-02')).not.toContain('ערוץ מאושר');
    expect(sc.critical).toBe(true); // answer C still breaches privacy
    expect(onScreen('SC-REC-02')).not.toContain('משימות המעקב');
    expect(onScreen('SC-REC-02')).not.toContain('לא הגיע לתור');
  });

  it('plays the new clips, with every timed line inside its recording', () => {
    expect(rec('SC-REC-01').situation.map((b) => (b.kind === 'video' ? b.mediaId : b.kind === 'narration' ? b.audioId : b.kind))).toEqual(['AUDIO-S06-REC1-01', 'VID-REC-REFERRAL-01']);
    expect(content.media['VID-REC-DOCS-01']?.status).toBe('archived');
    expect(option('SC-REC-01', 'B').feedbackBeats.map((b) => (b.kind === 'video' ? b.mediaId : b.kind === 'narration' ? b.audioId : b.kind))).toEqual(['AUDIO-S06-REC1-FB-B', 'VID-REC-CLOSING-01']);
    for (const id of ['SC-REC-01', 'SC-REC-02'])
      for (const beat of [...rec(id).situation, ...rec(id).options.flatMap((o) => o.feedbackBeats)]) {
        if (beat.kind !== 'narration' || !beat.visual) continue;
        const ats = JSON.stringify(beat.visual.props).match(/"at":([\d.]+)/g)!.map((m) => Number(m.slice(5)));
        for (const at of ats) expect(at, `${id} ${beat.audioId}`).toBeLessThan(content.media[beat.audioId]!.durationSec!);
      }
  });

  it('has the new recordings of both cases, with captions, and lists them as resolved', () => {
    const ids = ['REC1-01', 'REC1-FB-A', 'REC1-FB-B', 'REC1-FB-C', 'REC2-01', 'REC2-FB-A', 'REC2-FB-B', 'REC2-FB-C'].map((x) => `AUDIO-S06-${x}`);
    for (const id of ids) expect(content.captions[id]?.cues.length, id).toBeGreaterThan(0);
    // Recorded again on 10.12 without "דלפק".
    expect(content.captions['AUDIO-S06-REC1-01']!.cues.map((c) => c.text).join(' ')).toContain('הרופא ביקש ממנו לגשת לנציג השירות');
    expect(content.captions['AUDIO-S06-REC2-01']!.cues.map((c) => c.text).join(' ')).toContain('רשימת ההמתנה');
    const doc = fs.readFileSync(path.resolve(__dirname, '../../docs/narration-changes.md'), 'utf8');
    const open = openBefore1012(doc);
    for (const id of [...ids, 'VID-REC-DOCS-01', 'VID-REC-CLOSING-01']) expect(open, id).not.toContain(id);
  });

  it('asks reception to check the file before anything else in Q-S08-03, as SC-REC-01 does, with the app as a complement', () => {
    const q = content.questions['Q-S08-03']!;
    expect(q.options.find((o) => o.correct)!.text).toBe('לבדוק בתיק את המלצות הרופא, לברר אם צריך ולהראות לו גם את האפליקציה');
    expect(q.explanation).toMatch(/^קודם בודקים בתיק/);
  });
});

describe('review of 7.12, questions and exercises', () => {
  const q = (id: string) => content.questions[id]!;
  const correct = (id: string) => q(id).options.find((o) => o.correct)!;
  const wrong = (id: string) => q(id).options.filter((o) => !o.correct);
  const option = (id: string, text: string) => q(id).options.find((o) => o.text === text);
  const pool = () => {
    const interaction = content.screens.S08!.interaction;
    if (interaction?.type !== 'assessment') throw new Error('S08 must be the assessment');
    return interaction.questionIds;
  };
  const all = Object.keys(content.questions);

  it('words the four comparison questions as agreed, correct answers and feedback verbatim', () => {
    const agreed: Record<string, { prompt: string; answer: string; feedback: string[]; pages: number[] }> = {
      'Q-S02-01': {
        prompt: "מה עשתה הנציגה בגרסה ב' שגרם ליוסי לחוויה אחרת?",
        // 10.12: without the quote "בוא נבדוק יחד", whose line is being re-shot.
        answer: 'עצרה את מה שעשתה, קיבלה אותו בקשר עין, בחיוך ובברכה, ובדקה עבורו את התור',
        feedback: ['נכון. אותו עומס ואותו מידע, וההבדל הוא בהתנהגות. זה "רואים אותך" ביצירת הקשר', 'גם כשעסוקים, אפשר להראות למטופל שראינו אותו', 'בשתי הגרסאות הוא קיבל מידע. ההבדל הוא ביחס'],
        pages: [13],
      },
      'Q-S10-01': {
        prompt: "מה עשתה הסייעת בגרסה ב' שלא עשתה בגרסה א'?",
        answer: 'הגישה לו את הטישו בעצמה ובדקה אם הוא מרגיש בסדר ואם צריך עוד משהו',
        feedback: ['נכון. ביצוע פעולות אקטיביות ובירור שלום המטופל הן התנהגויות שמוגדרות לסייעת', "זה מה שקרה בגרסה א'. בגרסה ב' הבקשה הקטנה לא נשארה אצל יוסי", 'בשתיהן הבקשה נענתה, אבל רק באחת יוסי הרגיש שמתייחסים אליו'],
        pages: [14],
      },
      'Q-S11-01': {
        prompt: 'מה ההבדל המהותי בתשובה של הרופא לשאלה של יוסי?',
        answer: "בגרסה ב' הרופא הסביר מראש מה ייעשה והזמין את יוסי לשאול. בגרסה א' ההרגעה לא ענתה על השאלה",
        feedback: ['נכון. תיאום ציפיות והסבר מקדים. הרגעה כללית לא מחליפה הסבר', 'הכלי עוזר, אבל ההבדל הוא שהרופא עצר, הסביר והזמין שאלות', 'יוסי שאל מה ייעשה. רק באחת הגרסאות הוא קיבל תשובה'],
        pages: [15],
      },
      'Q-S12-01': {
        prompt: 'מה ההבדל בתגובה של השיננית לחשש של יוסי?',
        answer: 'הכירה בחשש, הסבירה שיתחילו בעדינות ונתנה לו שליטה באמצעות סימן מוסכם לעצירה',
        feedback: ['נכון. אמפתיה והרגעה בלי לבטל את החשש', 'גם בטיפול שגרתי החשש אמיתי עבורו. ביטול החשש משאיר אותו לבד איתו', 'זה לא נאמר, והבטחה כזו לא מתאימה. נשארים בגבולות מה שאפשר לקיים'],
        pages: [15],
      },
    };
    for (const [id, spec] of Object.entries(agreed)) {
      expect(q(id).prompt, id).toBe(spec.prompt);
      expect(correct(id).text, id).toBe(spec.answer);
      expect([correct(id).feedback, ...wrong(id).map((o) => o.feedback)], id).toEqual(spec.feedback);
      expect(q(id).sourcePages, id).toEqual(spec.pages);
    }
  });

  it('gives every wrong answer feedback of its own, not the old opener and not the explanation', () => {
    for (const id of all) {
      const [a, b] = wrong(id);
      expect(a!.feedback, id).not.toBe(b!.feedback);
      for (const o of wrong(id)) {
        expect(o.feedback, `${id} ${o.id}`).not.toMatch(/^לא זו התשובה המומלצת/);
        expect(o.feedback, `${id} ${o.id}`).not.toBe(q(id).explanation);
        if (q(id).explanation) expect(o.feedback, `${id} ${o.id}`).not.toContain(q(id).explanation!);
      }
    }
  });

  it('does not make the correct answer the longest in the assessment', () => {
    // The review of 10.12 words these answers itself: in Q-S08-01 all three, and the correct one is the longest
    // (72 characters, the next 54); in Q-S08-05 the wrong answer A, which leaves the correct one longer by one
    // character (76 and 75). Kept as written and raised with the reviewers; every other question follows the rule.
    const verbatim1012 = ['Q-S08-01', 'Q-S08-05'];
    for (const id of pool().filter((x) => !verbatim1012.includes(x))) expect(correct(id).text.length, id).toBeLessThan(Math.max(...wrong(id).map((o) => o.text.length)));
    for (const id of verbatim1012) expect(correct(id).text.length, id).toBeGreaterThan(Math.max(...wrong(id).map((o) => o.text.length)));
  });

  it('spreads the correct answers over A, B and C in the files', () => {
    const count = (letter: string) => all.filter((id) => correct(id).id === letter).length;
    for (const letter of ['A', 'B', 'C']) expect(count(letter), letter).toBeGreaterThanOrEqual(Math.floor(all.length / 4));
  });

  it('keeps every question a draft written for the build, with its source pages out of the learner text', () => {
    for (const id of all) {
      expect(q(id).approvalStatus, id).toBe('DRAFT');
      expect(q(id).proposed, id).toBe(true);
      // "עמ'" or "עמוד" as a word of its own ("לעמוד בה" is a verb, not a page).
      expect(JSON.stringify([q(id).prompt, q(id).options, q(id).explanation ?? '']), id).not.toMatch(/(?<![\u0590-\u05FF])(עמ['׳]|עמודים?)(?![\u0590-\u05FF])/);
    }
  });

  it('replaces the agreed wrong answers in the assessment, each with the agreed feedback', () => {
    const replaced: [string, string, string][] = [
      ['Q-S08-01', 'לבקש ממנה להנמיך את הקול ולהמשיך את השיחה כשהיא עומדת', 'הבקשה מעבירה אליה את האחריות לדיסקרטיות. את השיחה השקטה יוצרים אנחנו: מזמינים אותה לשבת ומדברים בשקט'], // 10.12
      ['Q-S08-04', 'להרגיע את הממתינים שייכנסו בעוד כמה דקות', 'זו הבטחה שאי אפשר לעמוד בה. מעדכנים במידע שיש, בלי להבטיח זמנים'],
      ['Q-S08-06', 'להכין את החדר. את התיק הרופא כבר יעבור', 'גם הסייעת עוברת על התיק לפני שהמטופל נכנס, כדי להכיר את המידע הרלוונטי'],
      ['Q-S08-09', 'לעבור לשפה זרה כדי שהמטופלת לא תבין', 'גם בשפה זרה המטופלת שומעת שיחה שלא קשורה אליה, וזה פוגע באמון. ליד המטופלת מדברים רק על הטיפול'],
      ['Q-S08-11', 'לדחות את התשובה לסוף הטיפול, כשיהיו תוצאות', 'השאלה מעסיקה אותו עכשיו. מסבירים בכנות כבר עכשיו מה צפוי'],
    ];
    for (const [id, text, feedback] of replaced) expect(option(id, text), id).toMatchObject({ correct: false, feedback });
    expect(JSON.stringify(q('Q-S08-01'))).not.toContain('ביום אחר');
    expect(JSON.stringify(q('Q-S08-04'))).not.toContain('לא לעשות כלום');
    expect(q('Q-S08-04').prompt).toBe('יש עיכוב בתורים, וכמה מטופלים ממתינים באזור ההמתנה. מה נכון לעשות?');
  });

  it('adds the app and future needs where agreed', () => {
    expect(correct('Q-S08-03').text).toContain('גם את האפליקציה');
    expect(correct('Q-S08-05').text).toMatch(/עתידי.*לאפליקציה/);
    expect(q('Q-S08-05').explanation).toMatch(/עתידיים.*לאפליקציה/);
    expect(q('Q-S08-05').sourcePages).toContain(31);
    // Q-S08-07 also named "בניית סיפור" until the review of 23.12, which removed the term with the S03 exercise.
  });

  it('separates dentists and hygienists, and archives Q-S08-10', () => {
    expect(q('Q-S08-09').track).toEqual(['dentist', 'hygienist']);
    expect(q('Q-S08-11').track).toEqual(['dentist', 'hygienist']);
    expect(content.questions['Q-S08-10']).toBeUndefined();
    expect(pool()).not.toContain('Q-S08-10');
    expect(fs.existsSync(path.resolve(__dirname, '../../archive/content/questions/Q-S08-10.json'))).toBe(true);
    expect(fs.readFileSync(path.resolve(__dirname, '../../archive/README.md'), 'utf8')).toContain('Q-S08-10');
  });

  it('adds the four new questions to the pool, as agreed', () => {
    const added: Record<string, { track: string; skill: string; pages: number[]; prompt: string; answer: string; explanation: string }> = {
      'Q-S08-12': {
        track: 'reception',
        skill: 'רואים אותך',
        pages: [13, 25],
        // Rewritten on 10.12: the service representative works at a table, not behind a desk.
        prompt: 'מטופלת ניגשת אליכם ומספרת שהיא לא יודעת לאן עליה להגיע. מה נכון לעשות?',
        answer: 'לקום, ללוות אותה למקום הנכון ולוודא שהיא יודעת למי לפנות',
        explanation: 'כשמטופל זקוק להכוונה, קמים ומלווים אותו',
      },
      'Q-S08-13': {
        track: 'assistant',
        skill: 'מתאמצים למענך',
        pages: [14],
        prompt: 'בסיום עקירה המטופל אומר שהוא חושש מהנפיחות בדרך הביתה. מה נכון לעשות?',
        answer: 'לתת לו קרח, כמקובל במרפאה, ולוודא שקיבל מהרופא את ההנחיות להמשך',
        explanation: 'מתן עזרים כמו קרח הוא חלק מהשירות של הסייעת. ההנחיות הרפואיות נמסרות מהרופא',
      },
      'Q-S08-14': {
        track: 'dentist',
        skill: 'תקשורת עם המטופל',
        pages: [15],
        prompt: 'מטופל חדש מספר שהרופא הקודם שלו "הרס לו את השיניים", ומבקש את דעתכם. מה נכון לעשות?',
        // Shortened by one word ("שלו") so that it is not the longest answer.
        answer: 'להכיר בתסכול ולהתמקד במצב הנוכחי ובתוכנית הטיפול, בלי להביע דעה על המטפל הקודם',
        explanation: 'לא מדברים בגנות מטפלים אחרים. מכירים בתסכול ומחזירים את השיחה למה שאפשר לעשות עכשיו',
      },
      'Q-S08-15': {
        track: 'hygienist',
        skill: 'סגירת מעגל',
        pages: [27],
        prompt: 'בסיום ניקוי האבנית נשאר להסדיר את התשלום. מה נכון לעשות?',
        answer: 'לשלוח למטופל קישור לתשלום באפליקציה ולהסביר בקצרה איך משלמים',
        explanation: 'השיננית שולחת קישור לתשלום באפליקציה ומסבירה למטופל, כך שהוא יוצא בלי שאלות פתוחות',
      },
    };
    for (const [id, spec] of Object.entries(added)) {
      expect(pool(), id).toContain(id);
      expect({ track: q(id).track, skill: q(id).skill, pages: q(id).sourcePages, prompt: q(id).prompt, answer: correct(id).text, explanation: q(id).explanation }, id).toEqual(spec);
    }
  });

  // The S03 exercise was removed in the review of 23.12; its content is kept in the archive, and these checks follow it there.
  it('asked which principle each of six actions mainly expresses, the mapping in content only (archived 23.12)', () => {
    const s03 = archivedExercise().interaction;
    expect(s03.prompt).toBe('לאיזה עיקרון הפעולה מבטאת בעיקר?');
    expect(Object.fromEntries(s03.items.map((i) => [i.text, i.valueId]))).toEqual({
      'פנייה יזומה למטופל שעומד ברחבה, מחפש ולא יודע לאן לפנות': 'see-you', // 10.12
      'עדכון מראש על עיכוב, לפני שהמטופל שואל': 'see-you',
      '"בניית סיפור" שמותאם לילד בטיפול': 'effort-for-you',
      'יותר זמן והסבר מותאם למטופלת שחוששת': 'effort-for-you',
      'הסבר על המשך הטיפול ועל תורי ההמשך': 'with-you',
      'שיחת מעקב יזומה אחרי טיפול מורכב': 'with-you',
    });
    expect(new Set(s03.items.map((i) => i.feedback)).size).toBe(6);
  });

  it('adds the app to the preferred reception answer and the proactive update to the delay feedback, each with a timed point where it is said (8.12)', () => {
    const b = (id: string) => content.scenarios[id]!.options.find((o) => o.id === 'B')!;
    const points = (id: string) => {
      const beat = b(id).feedbackBeats[0]!;
      return beat.kind === 'narration' && beat.visual ? (beat.visual.props as { points: unknown[] }).points.length : -1;
    };
    expect(b('SC-REC-01').text).toMatch(/את התורים תוכל לראות גם באפליקציה"$/);
    // Recorded again on 10.12 with the payment, which became a point of its own.
    expect(b('SC-REC-01').feedback).toMatch(/מסבירים לו גם מה עליו לשלם על הטיפול ואיך, ומראים לו שאפשר להמשיך גם באפליקציה$/);
    expect(b('SC-COM-01').feedback).toMatch(/ועוד יותר טוב, לעדכן אותו על העיכוב באופן יזום, עוד לפני שהוא נאלץ לגשת ולשאול$/);
    expect([points('SC-REC-01'), points('SC-COM-01')]).toEqual([5, 4]);
    const timed = (id: string, audioId: string, word: string) => {
      const beat = b(id).feedbackBeats[0]!;
      const last = beat.kind === 'narration' && beat.visual ? (beat.visual.props as { points: { at: number }[] }).points.at(-1)!.at : -1;
      const cue = content.captions[audioId]!.cues.find((c) => c.text.includes(word))!;
      expect(last, id).toBeGreaterThanOrEqual(cue.start);
      expect(last, id).toBeLessThan(cue.end);
    };
    timed('SC-REC-01', 'AUDIO-S06-REC1-FB-B', 'באפליקציה');
    timed('SC-COM-01', 'AUDIO-S05-FB-B', 'באופן יזום');
  });

  it('no longer lists the recordings of this round as open: they were recorded on 8.12', () => {
    const doc = fs.readFileSync(path.resolve(__dirname, '../../docs/narration-changes.md'), 'utf8');
    const open = openBefore1012(doc);
    expect(open).not.toContain('**Review of 7.12');
    for (const id of ['AUDIO-S02-02', 'AUDIO-S06-REC1-FB-B', 'AUDIO-S05-FB-B']) expect(open, id).not.toContain(`\`${id}\``);
  });
});

describe('review of 10.12', () => {
  const NOT_SHOWN = new Set(['notes', 'note', 'visualDescription', 'source', 'verification']);
  const strings = (value: unknown, where: string): Array<[string, string]> =>
    typeof value === 'string'
      ? /[֐-׿]/.test(value)
        ? [[where, value]]
        : []
      : value && typeof value === 'object'
        ? Object.entries(value).flatMap(([k, v]) => (NOT_SHOWN.has(k) ? [] : strings(v, `${where}.${k}`)))
        : [];
  const learnerText = [
    ...strings(ui, 'ui'),
    ...strings(content.values, 'values'),
    ...strings(content.roles, 'roles'),
    ...Object.values(content.screens).flatMap((s) => strings(s, s.screenId)),
    ...Object.values(content.scenarios).flatMap((s) => strings(s, s.scenarioId)),
    ...Object.values(content.questions).flatMap((q) => strings(q, q.questionId)),
  ];
  const mediaText = Object.values(content.media).map((asset): [string, string] => [`media.${asset.id}.alt`, asset.alt]);
  const word = (t: string) => new RegExp(`(?<![\\u0590-\\u05FF])(?:${t})(?![\\u0590-\\u05FF])`);
  /** Address to one learner (masculine or feminine), as the table of the review lists it. */
  const SINGULAR = [
    'ו?(?:בחר|לחץ|ענה|התאם|נסה|צפה|הכר|שים לב)', 'בוא(?= נ)', 'מוכן\\?', 'ברוך הבא',
    '[ושכ]?(?:אתה|שלך|אליך|ביוזמתך|אינך|דעתך|בעצמך)', 'לך',
    '[וש]?(?:היית|תפעל|תעשה|תתרגל|תוכל|בחרת|ענית|עברת|השלמת|התאמת|ביקרת|רשמת|הבטחת|עצרת|הגעת|הצטרפת)',
    'אלייך', 'תפעלי', 'תעשי', 'תבררי',
  ];
  /** "הבטחת זמן" is the noun ("a promise of time"), not "you promised". */
  const withoutNouns = (text: string) => text.replace(/הבטחת זמן/g, '');
  const singular = (text: string) => SINGULAR.filter((t) => word(t).test(withoutNouns(text)));
  /** What a character says: Yossi's line, and answers that quote the staff member's words to him. */
  const speech = ([where, text]: [string, string]) => where.includes('.patientLine.') || (/^SC-[A-Z]+-\d+\.options\.\d+\.text$/.test(where) && text.startsWith('"'));

  it('addresses the learner in the masculine plural; characters say what they say', () => {
    const found = [...learnerText, ...mediaText].filter((entry) => !speech(entry) && singular(entry[1]).length > 0);
    expect(found.map(([where, text]) => `${where}: ${singular(text).join(', ')} in "${text}"`)).toEqual([]);
    // Speech is left as it is said, singular included.
    const b = content.scenarios['SC-REC-01']!.options.find((o) => o.id === 'B')!;
    expect(b.text).toBe('"רגע, אני נכנס/ת לתיק שלך. הרופא המליץ על המשך טיפול. בוא נקבע את התורים יחד, ואסביר לך מה צריך לעשות עד אז ואיך משלמים על הטיפול. את התורים תוכל לראות גם באפליקציה"');
    expect(content.scenarios['SC-REC-01']!.patientLine?.text).toBe('שלום, הרופא אמר לי לגשת אליכם לקבוע את ההמשך');
    // The plural as agreed.
    expect(content.screens.S01!.onScreenText).toEqual(['הבחירה קובעת אילו מצבים תתרגלו בהמשך. העקרונות ומסע המטופל משותפים לכולם', '* הלומדה כתובה בלשון זכר רבים מטעמי נוחות ופונה לכל המגדרים']);
    expect(content.screens.S01!.title).toBe('מה התפקיד שלכם במרפאה?');
    expect(JSON.stringify(content.screens.S00)).toContain('"מוכנים? בואו נתחיל"');
    for (const id of ['S02', 'S10', 'S11', 'S12']) expect(content.screens[id]!.sequences.enter![1], id).toMatchObject({ label: 'הכירו את יוסי' });
    for (const id of ['SC-COM-01', 'SC-REC-01', 'SC-AST-01']) expect(content.scenarios[id]!.question, id).toBe('איך הייתם מגיבים ליוסי?');
    expect(content.scenarios['SC-AST-02']!.question).toBe('איך תפעלו?');
    expect(ui.nav.chooseRole).toBe('בחרו תפקיד כדי להמשיך');
  });

  it('finds singular address where it is, so the check above can fail', () => {
    expect(singular('בחר תשובה ולחץ על "בדיקה"')).toHaveLength(1);
    expect(singular('ולחץ על "בדיקה"')).toHaveLength(1);
    expect(singular('ההתקדמות שלך נשמרה. אפשר להמשיך מהמקום שבו עצרת')).toHaveLength(2);
    expect(singular('מוכן? בוא נתחיל')).toHaveLength(2);
    expect(singular('בהתאם לתפקיד ולנהלים. הבטחת זמן שאין דרך לאמת. בחרו, ענו ונסו')).toEqual([]);
  });

  it('no longer says "דלפק" or "אתגר" in anything the learner sees or hears', () => {
    const cues = Object.entries(content.captions).flatMap(([id, file]) => file.cues.map((cue, i): [string, string] => [`captions.${id}[${i}]`, cue.text]));
    expect([...learnerText, ...mediaText, ...cues].filter(([, text]) => /דלפק|אתגר/.test(text)).map(([where]) => where)).toEqual([]);
    expect([content.screens.S08!.chapter, content.screens.S08!.title]).toEqual(['מבדק מסכם', 'המבדק המסכם']);
    expect(content.scenarios['SC-REC-01']!.place).toBe('נציג השירות');
    // The recordings that said them were recorded again on 10.12.
    expect(content.captions['AUDIO-S08']!.cues[0]!.text).toBe('סיימתם את המבדק המסכם');
  });

  it('opened the S03 exercise with its instruction and its recording (10.12, archived 23.12)', () => {
    const archived = archivedExercise();
    const interaction = archived.interaction;
    expect(interaction.instruction).toBe('לכל פעולה, בחרו את העיקרון שהיא מבטאת בעיקר. פעולה יכולה לבטא יותר מעיקרון אחד');
    expect(archived.sequences[interaction.introSequence]).toEqual([{ kind: 'narration', audioId: 'AUDIO-S03-EX-01', label: 'פתיחת התרגול' }]);
    expect(content.media['AUDIO-S03-EX-01']).toMatchObject({ kind: 'audio', status: 'archived', src: 'AUDIO-S03-EX-01.mp3', captionsId: 'AUDIO-S03-EX-01' });
    // The instruction was what the recording says, shortened; its captions are kept as they were.
    cueOf('AUDIO-S03-EX-01', 'לכל פעולה, בחרו את העיקרון שהיא מבטאת בעיקר');
    cueOf('AUDIO-S03-EX-01', 'פעולה יכולה לבטא יותר מעיקרון אחד');
    // Feedback for a correct match no longer repeated the principle: the chip showed it.
    expect(interaction.items.map((i) => i.feedback)).toEqual([
      'שמים לב למטופל שמחפש את דרכו וניגשים אליו, עוד לפני שביקש עזרה',
      'זמן נוסף והסבר שמותאם לחשש שלה: מתאימים את השירות לצורך האישי',
      'הקשר נמשך גם אחרי שהמטופל יצא מהמרפאה',
      'עדכון יזום, עוד לפני שהמטופל שואל: שמים לב ופועלים ביוזמה',
      'סיפור שמותאם לגיל ולפחד של הילד',
      'הסבר על ההמשך ועל התורים הבאים שומר על רציפות הטיפול',
    ]);
    for (const v of content.values.values) for (const item of interaction.items) expect(item.feedback, item.id).not.toContain(v.name);
    // The ids of the answers saved as "S03:<id>" by learners who did the exercise.
    expect(interaction.items.map((i) => i.id)).toEqual(['leave-desk', 'adapt-explanation', 'follow-up-call', 'delay-update', 'child-story', 'next-step']);
  });

  it('adds a point for hygienists only to station 4, untimed, after the narrated ones', () => {
    const interaction = content.screens.S04!.interaction;
    if (interaction?.type !== 'journey') throw new Error('S04 must be the journey');
    const closing = interaction.stages.find((s) => s.id === 'closing')!;
    expect(closing.rolePoints).toEqual({ hygienist: [{ text: 'מסבירים על התשלום בקישור שיישלח, ועל האפשרות לקבוע את התור הבא באופן עצמאי באפליקציה' }] });
    expect(closing.points.map((p) => p.at)).toEqual([16.46, 18.18, 19.98]);
    expect(interaction.stages.filter((s) => s.rolePoints).map((s) => s.id)).toEqual(['closing']);
    // Stations 2 and 5 were recorded again; their timing is checked against the captions in 'review of 2.12'.
  });

  it('rejects more than five points for a role on one station, and an unknown role', () => {
    const tooMany = branchingRaw();
    const stage = (raw: ReturnType<typeof branchingRaw>) => (raw.screens['S07.json'] as { interaction: { stages: Record<string, unknown>[] } }).interaction.stages[0]!;
    stage(tooMany).rolePoints = { hygienist: [{ text: '1' }, { text: '2' }, { text: '3' }, { text: '4' }] };
    expect(problemsOf(() => buildContent(tooMany)).join('\n')).toContain('more than five points to role hygienist');
    const fits = branchingRaw();
    stage(fits).rolePoints = { hygienist: [{ text: '1' }] };
    expect(() => buildContent(fits)).not.toThrow();
    const unknown = branchingRaw();
    stage(unknown).rolePoints = { clinician: [{ text: '1' }] };
    expect(() => buildContent(unknown)).toThrow();
  });

  it('lays out "מלווים אותך לאורך הדרך" so that no label touches the line', () => {
    for (const frame of [FRAME.landscape, FRAME.portrait]) {
      const layout = accompanyingLayout(frame.width, frame.height, 5);
      const line = samplePath(layout.segments);
      const where = `${frame.width}x${frame.height}`;
      expect(layout.gap - layout.nodeRadius, where).toBeGreaterThanOrEqual(20 * layout.u);
      for (const label of layout.labels) {
        expect(label.left, where).toBeGreaterThanOrEqual(0);
        expect(label.left + label.width, where).toBeLessThanOrEqual(frame.width);
      }
      if (!layout.portrait) {
        // The line stays between the two heights of the nodes; labels sit above the high ones and below the low ones.
        const high = frame.height * LANDSCAPE_HIGH;
        const low = frame.height * LANDSCAPE_LOW;
        for (const p of line) expect(p.y >= high - 1e-6 && p.y <= low + 1e-6, `${where} line at ${p.x},${p.y}`).toBe(true);
        layout.labels.forEach((label, i) => {
          if (i % 2 === 1) expect(label.bottomEdge!, `${where} label ${i}`).toBeLessThanOrEqual(high - layout.gap);
          else expect(label.top!, `${where} label ${i}`).toBeGreaterThanOrEqual(low + layout.gap);
        });
      } else {
        // The labels share a column to the right of the furthest point of the line.
        const right = Math.max(...line.map((p) => p.x));
        for (const label of layout.labels) expect(label.left, where).toBeGreaterThanOrEqual(right + layout.nodeRadius + 20 * layout.u);
      }
    }
  });

  it('takes the twenty-six recordings of 10.12 as resolved, and keeps the two not supplied under Open', () => {
    const doc = fs.readFileSync(path.resolve(__dirname, '../../docs/narration-changes.md'), 'utf8');
    // Without the block of 23.12, which asks to listen to the recordings that say "הסבר", some of them of 10.12;
    // none is listed there for re-recording (checked in 'review of 23.12').
    const whole = doc.slice(doc.indexOf('## Open'), doc.indexOf('## Resolved'));
    const open = whole.slice(0, whole.indexOf('**Review of 23.12.**')) + whole.slice(whole.indexOf('**Other open items.**'));
    const leads = open.slice(open.indexOf('**Review of 10.12, the screen leads.**'), open.indexOf('**Review of 10.12, clips awaiting replacement.**'));
    const clips = open.slice(open.indexOf('**Review of 10.12, clips awaiting replacement.**'), open.indexOf('**Clinicians in gloves (10.12).**'));
    const resolved = doc.slice(doc.indexOf('**10.12, re-recorded narration (review of 10.12).**'), doc.indexOf('**10.12, clinicians in gloves.**'));
    expect(leads.length).toBeGreaterThan(0);
    expect(resolved.length).toBeGreaterThan(0);
    expect(open).not.toContain('waits for new recordings');
    const recorded = [
      'AUDIO-S00-01', 'AUDIO-S01-01', 'AUDIO-S02-01', 'AUDIO-S10-01', 'AUDIO-S11-01', 'AUDIO-S12-01', 'AUDIO-S02-02', 'AUDIO-S02-03-REC',
      'AUDIO-S03-01', 'AUDIO-S03-02', 'AUDIO-S03-EX-01', 'AUDIO-S03-FB-01', 'AUDIO-S04-00', 'AUDIO-S04-02', 'AUDIO-S04-05',
      'AUDIO-S05-01', 'AUDIO-S06-AST2-01', 'AUDIO-S06-REC1-01', 'AUDIO-S06-REC1-FB-A', 'AUDIO-S06-REC1-FB-B', 'AUDIO-S06-REC1-FB-C',
      'AUDIO-S06-REC2-01', 'AUDIO-S06-REC2-FB-B', 'AUDIO-S06-REC2-FB-C', 'AUDIO-S08', 'AUDIO-S09',
    ];
    for (const id of recorded) {
      expect(resolved, id).toContain(`\`${id}\``);
      expect(open, id).not.toContain(`\`${id}\``);
      // The two recordings of the S03 exercise were archived with it in the review of 23.12.
      const archived = ['AUDIO-S03-EX-01', 'AUDIO-S03-FB-01'].includes(id);
      expect(content.media[id], id).toMatchObject({ kind: 'audio', status: archived ? 'archived' : 'ready', src: `${id}.mp3`, captionsId: id });
      expect(content.media[id]!.source, id).toMatch(/^ElevenLabs_2026-12-10T.*\.mp3 \(delivered 2026-12-10\)$/);
      expect(content.media[id]!.durationSec, id).toBeGreaterThan(0);
      expect(content.captions[id]?.status, id).toBe('machine-transcribed');
      expect(fs.existsSync(path.resolve(__dirname, `../../${archived ? 'archive/media' : 'public/media'}/${id}.mp3`)), id).toBe(true);
    }
    const notSupplied = ['AUDIO-S05-02', 'AUDIO-S06-AST1-01'];
    for (const id of notSupplied) expect(leads, id).toContain(`\`${id}\``);
    // Every recording that still addresses the learner in the singular, or says "דלפק" or "אתגר", is among those two.
    const said = Object.entries(content.captions).filter(([id]) => id.startsWith('AUDIO-'));
    const due = said.filter(([, file]) => file.cues.some((c) => singular(c.text).length > 0 || /דלפק|אתגר/.test(c.text))).map(([id]) => id);
    expect(due).toEqual(['AUDIO-S05-02']);
    for (const id of ['VID-COMPARE-A-01', 'VID-COMPARE-B-01', 'VID-WAIT-01', 'VID-REC-CLOSING-01', 'VID-AST-WELCOME-01', 'VID-AST-REQUEST-01', 'VID-AST-COMPARE-B-01', 'VID-HYG-COMPARE-A-01', 'VID-HYG-COMPARE-B-01', 'VID-SERVICE-01'])
      expect(clips, id).toContain(`\`${id}\``);
  });

  it('keeps the captions to what is said: the plural where it was recorded again, the old words where it was not', () => {
    const text = (id: string) => content.captions[id]!.cues.map((c) => c.text).join(' ');
    expect(text('AUDIO-S02-01')).toContain('הכירו את יוסי');
    expect(text('AUDIO-S06-REC1-01')).not.toContain('דלפק');
    expect(text('AUDIO-S06-REC2-FB-B')).toContain('מציעים לו את התור ומתעדים את העדכון');
    expect(text('AUDIO-S05-02')).toBe('איך היית מגיב ליוסי?');
    expect(content.captions['AUDIO-S05-02']!.status).toBe('script-aligned');
  });

  it('says where progress is kept in the web build, and leaves the LMS wording', () => {
    const note = 'ההתקדמות שלכם נשמרת בדפדפן, במכשיר הזה';
    expect([ui.summary.localNote, ui.journey.savedNote, ui.conclusion.localNote]).toEqual([note, note, note]);
    expect(ui.lms.savedNote).toBe('ההתקדמות נשמרת במערכת הלמידה של הארגון');
  });

  it('raises the course version by a minor step', () => {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../package.json'), 'utf8')) as { version: string };
    // 0.6.0 for the review of 10.12, then 0.7.0 for the review of 23.12 (see 'review of 23.12').
    expect(content.course.courseVersion).toBe('0.7.0');
    expect(pkg.version).toBe('0.7.0');
  });
});

describe('the dentist with the tablet in gloves, 23.12', () => {
  it('takes the gloved VID-CLN-EXPLAIN-01 as resolved, with the same line, and leaves no clinician without gloves', () => {
    const doc = fs.readFileSync(path.resolve(__dirname, '../../docs/narration-changes.md'), 'utf8');
    const open = doc.slice(doc.indexOf('## Open'), doc.indexOf('## Resolved'));
    expect(open.split('\n').filter((line) => line.startsWith('| `VID-CLN-EXPLAIN-01`'))).toHaveLength(0);
    const resolved = doc.slice(doc.indexOf('**23.12, the dentist with the tablet in gloves.**'), doc.indexOf("**20.12, the hygienist's hand in version B.**"));
    expect(resolved).toContain('no clinician is seen with bare hands');
    expect(resolved.split('\n').filter((line) => line.startsWith('| `VID-CLN-EXPLAIN-01`'))).toHaveLength(1);
    expect(content.media['VID-CLN-EXPLAIN-01']).toMatchObject({ status: 'ready', source: '1000214149.mp4', durationSec: 10.005, captionsId: 'VID-CLN-EXPLAIN-01', posterId: 'POSTER-VID-CLN-EXPLAIN-01' });
    expect(content.media['POSTER-VID-CLN-EXPLAIN-01']).toMatchObject({ status: 'ready', source: 'Frame at 0.6 s from 1000214149.mp4' });
    // The same recording, 0.04 s later: the words and the start are unchanged, the end follows the speech.
    expect(content.captions['VID-CLN-EXPLAIN-01']!.cues).toEqual([{ start: 0, end: 5.64, text: 'אני אסביר לך מה נעשה היום ונעצור אם יהיו לך שאלות' }]);
    // No record of a clip in use still describes a clinician without gloves.
    for (const id of ['VID-CLN-EXPLAIN-01', 'VID-DEN-COMPARE-A-01']) expect(content.media[id]!.notes ?? '', id).not.toMatch(/tablet without gloves/);
    // Version B of the dentist and its card are where they were.
    expect(content.screens.S11!.sequences.enter!.map((b) => (b.kind === 'video' ? b.mediaId : b.kind === 'composition' ? b.visual.id : b.kind))).toEqual([
      'chapter', 'narration', 'VID-CLN-QUESTION-01', 'versionCard', 'VID-DEN-COMPARE-A-01', 'versionCard', 'VID-CLN-EXPLAIN-01', 'narration',
    ]);
  });
});

describe('clinicians in gloves, 20.12', () => {
  it('takes the gloved request of the assistant as resolved, with the same line', () => {
    const doc = fs.readFileSync(path.resolve(__dirname, '../../docs/narration-changes.md'), 'utf8');
    const resolved = doc.slice(doc.indexOf("**20.12, the assistant's request in gloves.**"), doc.indexOf('**10.12, re-recorded narration'));
    expect(resolved.split('\n').filter((line) => line.startsWith('| `VID-AST-REQUEST-01`'))).toHaveLength(1);
    expect(content.media['VID-AST-REQUEST-01']).toMatchObject({ status: 'ready', source: '1000213479.mp4', durationSec: 4.96, captionsId: 'VID-AST-REQUEST-01' });
    // The same recording, 0.04 s later: the line is unchanged and its caption follows it.
    expect(content.captions['VID-AST-REQUEST-01']!.cues).toEqual([{ start: 2.46, end: 4.4, text: 'סליחה, אפשר לקבל טישו?' }]);
    // Since the review of 23.12 a card ("versionCard") opens each version; the clips and their order are as they were.
    expect(content.screens.S10!.sequences.enter!.map((b) => (b.kind === 'video' ? b.mediaId : b.kind === 'composition' ? b.visual.id : b.kind))).toEqual([
      'chapter', 'narration', 'VID-AST-REQUEST-01', 'versionCard', 'VID-AST-COMPARE-A-01', 'versionCard', 'VID-AST-COMPARE-B-01', 'narration',
    ]);
  });

  it('takes the hygienist\'s version B as resolved by an edit, with the same sound and captions, and leaves no gloves item open', () => {
    const doc = fs.readFileSync(path.resolve(__dirname, '../../docs/narration-changes.md'), 'utf8');
    const open = doc.slice(doc.indexOf('## Open'), doc.indexOf('## Resolved'));
    expect(open).not.toContain('**Clinicians in gloves');
    // The new clips with a mask stay open, and should show gloves throughout.
    expect(open.split('\n').filter((line) => line.startsWith('| `VID-HYG-COMPARE-A-01`, `VID-HYG-COMPARE-B-01`'))).toEqual([
      expect.stringContaining('in version B, gloves throughout'),
    ]);
    const resolved = doc.slice(doc.indexOf("**20.12, the hygienist's hand in version B.**"), doc.indexOf("**20.12, the assistant's request in gloves.**"));
    expect(resolved.split('\n').filter((line) => line.startsWith('| `VID-HYG-COMPARE-B-01`'))).toHaveLength(1);
    expect(content.media['VID-HYG-COMPARE-B-01']).toMatchObject({
      status: 'ready', source: '999570905_1796295013238285.mp4', durationSec: 10, captionsId: 'VID-HYG-COMPARE-B-01', posterId: 'POSTER-VID-HYG-COMPARE-B-01',
    });
    expect(content.captions['VID-HYG-COMPARE-B-01']!.cues.map((c) => [c.start, c.end, c.text])).toEqual([
      [0, 1.84, 'אני מבינה'],
      [2.46, 6.14, 'נתחיל בעדינות, ואם תרגיש לא נעים, תסמן לי ונעצור'],
    ]);
  });
});

describe('review of 23.12', () => {
  const allText = (value: unknown): string[] =>
    typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(allText) : [];

  it('opens with the new sentence on the cover and keeps the animated lines, which follow AUDIO-S00-01', () => {
    const s00 = content.screens.S00!;
    expect(s00.onScreenText).toEqual(['חוויית המטופל נבנית בכל רגע של המפגש איתנו']);
    const beat = s00.sequences.enter!.find((b) => b.kind === 'narration')!;
    const props = (beat.kind === 'narration' && beat.visual?.props) as { after: { text: string }[] };
    expect(props.after.map((l) => l.text)).toEqual(['החוויה הזאת לא מתחילה בכיסא הטיפולים', 'היא מתחילה הרבה קודם']);
  });

  it('says how long the course takes, from ui.json', () => {
    expect(ui.duration).toBe('משך הלומדה: כ-15 דקות');
  });

  it('makes S03 a view screen of the three principles, with the index and no exercise', () => {
    const s03 = content.screens.S03!;
    expect([s03.interactionType, s03.completion]).toEqual(['values', 'view']);
    expect(Object.keys(s03.sequences)).toEqual(['enter']);
    expect(s03.interaction).toEqual({
      type: 'values',
      chapters: [
        { valueId: 'see-you', beatIndex: 2 },
        { valueId: 'effort-for-you', beatIndex: 3 },
        { valueId: 'with-you', beatIndex: 4 },
      ],
    });
    expect(s03.learningObjective).toBe('להכיר את שלושת עקרונות השירות ולזהות איך הם באים לידי ביטוי בעבודה');
    expect(Object.keys(ui.values)).toEqual(['index', 'play']);
    expect(Object.keys(ui.nav)).not.toContain('toExercise');
    expect(Object.keys(ui.nav)).not.toContain('matchAll');
  });

  it('archives the two recordings of the exercise, outside the build, with their captions unchanged', () => {
    for (const id of ['AUDIO-S03-EX-01', 'AUDIO-S03-FB-01']) {
      expect(content.media[id]?.status, id).toBe('archived');
      expect(fs.existsSync(path.resolve(__dirname, `../../archive/media/${id}.mp3`)), id).toBe(true);
      expect(fs.existsSync(path.resolve(__dirname, `../../public/media/${id}.mp3`)), id).toBe(false);
      expect(content.captions[id]?.cues.length, id).toBeGreaterThan(0);
    }
    // No screen plays them (validation also refuses a screen that refers to an archived file).
    const played = Object.values(content.screens).flatMap((s) => Object.values(s.sequences).flat().map((b) => (b.kind === 'narration' ? b.audioId : '')));
    expect(played).not.toContain('AUDIO-S03-EX-01');
    expect(played).not.toContain('AUDIO-S03-FB-01');
  });

  it('refuses a values screen that asks to be completed, so that no learner is held on it', () => {
    const raw = branchingRaw();
    (raw.screens['S06.json'] as { completion: string }).completion = 'interaction';
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('screen S06: a values screen has nothing to complete; its completion must be "view"');
  });

  it('drops "בניית סיפור" with the exercise, and keeps the rest of the feedback of Q-S08-07', () => {
    const feedback = content.questions['Q-S08-07']!.options.find((o) => o.id === 'C')!.feedback;
    expect(feedback).toBe('נכון. התאמה לילדים, אמפתיה ושיקוף לרופא, בלי הבטחות שאי אפשר לקיים');
    const shown = [ui, content.values, content.roles, content.screens, content.scenarios, content.questions].flatMap(allText);
    expect(shown.filter((t) => t.includes('בניית סיפור'))).toEqual([]);
  });

  it('opens each version of the four comparisons with a short card of its label, and keeps the question right after the last clip', () => {
    for (const id of ['S02', 'S10', 'S11', 'S12']) {
      const screen = content.screens[id]!;
      const interaction = screen.interaction;
      if (interaction?.type !== 'compare') throw new Error(`${id} must be a comparison`);
      const enter = screen.sequences.enter!;
      for (const v of interaction.versions) {
        const at = enter.findIndex((b) => b.kind === 'video' && b.mediaId === v.mediaId);
        // Named in the timeline as the chapter card is ("פתיחת הפרק").
        expect(enter[at - 1], `${id} ${v.label}`).toEqual({ kind: 'composition', durationSec: 1.5, visual: { id: 'versionCard', props: { title: v.label } }, label: `פתיחת ${v.label}` });
      }
      expect(interaction.versions.map((v) => v.label)).toEqual(['גרסה א', 'גרסה ב']);
      // CompareScreen opens the question at the first narration that follows a video: the cards do not move it.
      const question = enter.findIndex((b, i) => i > 0 && b.kind === 'narration' && enter[i - 1]?.kind === 'video');
      expect(enter[question], id).toMatchObject({ kind: 'narration', audioId: 'AUDIO-S02-02' });
      expect(question, id).toBe(enter.length - 1);
    }
  });

  it('refuses a comparison whose version has no card before it', () => {
    const raw = branchingRaw();
    const s05 = raw.screens['S05.json'] as { sequences: { enter: unknown[] } };
    s05.sequences.enter.splice(2, 1);
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('screen S05: version "b" (VID-A-01) needs a versionCard titled "b" right before its video in the enter sequence');
  });

  it('lists the two open items of 23.12 under Open, and records the archived recordings and the two clips in the media audit', () => {
    const doc = fs.readFileSync(path.resolve(__dirname, '../../docs/narration-changes.md'), 'utf8');
    const open = doc.slice(doc.indexOf('## Open'), doc.indexOf('## Resolved'));
    const block = open.slice(open.indexOf('**Review of 23.12.**'), open.indexOf('**Other open items.**'));
    const rows = block.split('\n').filter((line) => line.startsWith('| ') && !line.startsWith('| Media') && !line.startsWith('|---'));
    // The gloves asked for in VID-CLN-EXPLAIN-01 came the same day (see 'the dentist with the tablet in gloves, 23.12').
    expect(block).toContain('a gloved version arrived the same day and replaced it (see Resolved)');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatch(/^\| `VID-CLN-QUESTION-01` \|.*room and the apron.*Softened since 23\.12 by the cards/);
    expect(rows[1]).toMatch(/^\| Recordings that say "הסבר" \|.*To be checked by listening/);
    // Every recording in use whose captions say "הסבר" is named there, and only those.
    const inUse = new Set(Object.values(content.screens).flatMap((sc) => Object.values(sc.sequences).flat().map((b) => (b.kind === 'narration' ? b.audioId : ''))));
    for (const sc of Object.values(content.scenarios)) for (const id of JSON.stringify(sc).match(/AUDIO-[A-Z0-9-]+/g) ?? []) inUse.add(id);
    const saying = Object.entries(content.captions)
      .filter(([id, c]) => inUse.has(id) && c.cues.some((cue) => cue.text.includes('הסבר')))
      .map(([id]) => id)
      .sort();
    expect([...rows[1]!.matchAll(/`(AUDIO-[A-Z0-9-]+)`/g)].map((m) => m[1]).sort()).toEqual(saying);

    const audit = fs.readFileSync(path.resolve(__dirname, '../../docs/media-audit.md'), 'utf8');
    for (const id of ['AUDIO-S03-EX-01', 'AUDIO-S03-FB-01']) expect(audit.split('\n').find((l) => l.startsWith(`| \`${id}\` |`)), id).toMatch(/\| archived \|.*Archived on 2026-12-23/);
    expect(audit.split('\n').find((l) => l.startsWith('| `VID-CLN-EXPLAIN-01` |'))).toContain('1000214149.mp4 (gloved version, 2026-12-23)');
    expect(audit.split('\n').find((l) => l.startsWith('| `VID-CLN-QUESTION-01` |'))).toContain('softened by the version cards');
    expect(audit).toContain('24. **Review of 23.12 (2026-12-23).** No audio or video file was created, edited or replaced');
  });

  it('resumes progress saved by 0.6.0, the version it replaces', () => {
    expect(content.course.courseVersion).toBe('0.7.0');
    expect(content.course.resumesFrom).toEqual(['0.6.0']);
  });
});
