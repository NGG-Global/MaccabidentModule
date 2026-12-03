import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { content, ui } from '../../src/content';
import { buildContent, ContentValidationError } from '../../src/content/loader';
import { ROLES, roleInfoOf, scenarioIdsFor } from '../../src/content/schema';
import { resolvePath } from '../../src/engine/flow';
import { branchingRaw, hygienistTrackRaw, scenario } from './fixtures';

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
      // Each scene introduces Yossi with its own narration; the question is asked aloud right after the second version; the explanation is shared.
      const enter = screen.sequences.enter!;
      expect(enter[1], id).toMatchObject({ kind: 'narration', audioId: id === 'S02' ? 'AUDIO-S02-01' : `AUDIO-${id}-01`, visual: { id: 'meetYossi' } });
      expect(enter.at(-1), id).toMatchObject({ kind: 'narration', audioId: 'AUDIO-S02-02' });
      expect(screen.sequences.feedback, id).toEqual(content.screens.S02!.sequences.feedback);
      expect(content.questions[questionId]!.options.filter((o) => o.correct).map((o) => o.id), id).toEqual(['A']);
    }
  });

  it('gives every narration and video used in S00–S06 a measured duration and captions', () => {
    const beats = [
      ...['S00', 'S01', 'S02', 'S10', 'S11', 'S12', 'S03', 'S04'].flatMap((id) => Object.values(content.screens[id]!.sequences).flat()),
      ...Object.values(content.scenarios).flatMap((s) => [...s.situation, ...(s.ask ?? []), ...s.options.flatMap((o) => o.feedbackBeats)]),
    ];
    for (const beat of beats) {
      if (beat.kind === 'composition') continue;
      const asset = content.media[beat.kind === 'narration' ? beat.audioId : beat.mediaId]!;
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
  });

  it('offers four roles; dentists and hygienists use the clinician scenarios and questions for now', () => {
    expect(content.roles).toEqual([
      { id: 'reception', label: 'נציג/ת שירות', scenarioTrack: 'reception', questionTrack: 'reception' },
      { id: 'assistant', label: 'סייע/ת', scenarioTrack: 'assistant', questionTrack: 'assistant' },
      { id: 'dentist', label: 'רופא/ה', scenarioTrack: 'clinician', questionTrack: 'clinician' },
      { id: 'hygienist', label: 'שינן/ית', scenarioTrack: 'clinician', questionTrack: 'clinician' },
    ]);
    expect(content.roles.map((r) => r.id)).toEqual([...ROLES]);
    for (const id of ['dentist', 'hygienist'] as const)
      expect(scenarioIdsFor(content.screens.S06!, roleInfoOf(content.roles, id)), id).toEqual(['SC-CLN-02']);
  });

  it('names S08–S09 narration as not supplied rather than inventing it', () => {
    for (const id of ['AUDIO-S08', 'AUDIO-S09']) expect(content.media[id]?.status).toBe('missing');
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

  it('numbers the role cases as chapter 4 and the assessment as chapter 5 now that S05 and S07 are gone', () => {
    for (const [id, eyebrow, number] of [['S06', 'פרק 4', '04'], ['S08', 'פרק 5', '05']] as const) {
      const screen = content.screens[id]!;
      expect(screen.eyebrow, id).toBe(eyebrow);
      const card = screen.sequences.enter?.[0];
      expect(card?.kind === 'composition' && card.visual.props.number, id).toBe(number);
    }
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

  it('uses supplied narration for every S04 station, the chapter closing and the S03 exercise feedback', () => {
    for (let i = 0; i <= 6; i++) expect(content.media[`AUDIO-S04-0${i}`]?.status).toBe('ready');
    expect(content.media['AUDIO-S03-FB-01']?.status).toBe('ready');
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
    expect(withRoles(roles().map((r) => (r.id === 'dentist' ? { ...r, questionTrack: 'dentist' } : r)))).toContain('roles.json');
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
    s06.sequences.enter[0]!.visual.props = { number: '02' };
    expect(problemsOf(() => buildContent(raw)).join('\n')).toContain('composition chapter props at title');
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
  /** Every Hebrew string a learner can meet in a content object, with its path. Captions are transcripts of the recordings and are checked elsewhere. */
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
  const word = (t: string) => new RegExp(`(?<![\\u0590-\\u05FF])${t}(?![\\u0590-\\u05FF])`);
  const journey = () => {
    const interaction = content.screens.S04!.interaction;
    if (interaction?.type !== 'journey') throw new Error('S04 must be the journey');
    return interaction.stages;
  };
  const points = (id: string) => journey().find((s) => s.id === id)!.points.map((p) => p.text);

  it('ends no learner text with a full stop', () => {
    expect(learnerText.length).toBeGreaterThan(400);
    expect(learnerText.filter(([, text]) => /\.["”]?$/.test(text)).map(([where]) => where)).toEqual([]);
  });

  it('calls the three service principles "עקרונות", not "ערכים"', () => {
    const old = word('[הלבמוש]*ערכ?[ךי]ם?');
    expect(learnerText.filter(([, text]) => old.test(text)).map(([where]) => where)).toEqual([]);
    expect(content.screens.S03!.title).toBe('שלושת עקרונות השירות');
    expect(content.screens.S03!.chapter).toBe('שלושה עקרונות');
    expect(ui.values.index).toBe('שלושת העקרונות');
    expect(content.questions['Q-S08-02']!.prompt).toContain("מבטאת את העיקרון 'רואים אותך'");
  });

  it('addresses the learner in the masculine singular', () => {
    const plural = ['אתם', 'שלכם', 'לכם', 'בחרו', 'צפו', 'לחצו', 'ענו', 'נסו', 'שימו', 'הכירו', 'בואו', 'התאימו', 'ברוכים', 'מוכנים', 'הייתם', 'תתרגלו', 'בחרתם', 'השלמתם', 'עברתם', 'ביקרתם', 'התאמתם', 'הגעתם', 'הצטרפתם'];
    const feminine = ['אלייך', 'תפעלי', 'תעשי', 'תבררי', 'אינך בטוחה'];
    for (const t of [...plural, ...feminine]) expect(learnerText.filter(([, text]) => word(t).test(text)).map(([where]) => where), t).toEqual([]);
    expect(content.screens.S01!.onScreenText).toContain('* הלומדה כתובה בלשון זכר מטעמי נוחות ופונה לכל המגדרים');
  });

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

  it('gives journey stations 1, 2 and 5 the points agreed in the review', () => {
    expect(points('prep')).toEqual(['דלפק וחדר מסודרים', 'תג שם גלוי', 'מערכות פועלות ומערכת ניהול התורים מוכנה', 'היכרות עם המידע הרלוונטי ועדכון על עיכובים צפויים']);
    expect(points('contact')).toEqual(['קשר עין וחיוך', 'הצגה עצמית', 'פנייה למטופל בשמו']);
    expect(points('followup')).toEqual([
      'עמידה במה שהבטחנו למטופל, למשל עדכון כשמתפנה תור מרשימת ההמתנה',
      'מעקב אחר המשך סדרת טיפולים',
      'בירור לגבי תור שלא התקיים',
      'יצירת קשר אחרי טיפול מורכב, בהתאם לתפקיד ולנהלים',
      'בסיום הביקור נשלח למטופל סקר שביעות רצון, שעוזר לנו להמשיך ולשפר את השירות',
    ]);
  });

  it('acknowledges the wait, not the feeling, in the feedback for the preferred answer to the delay', () => {
    const b = content.scenarios['SC-COM-01']!.options.find((o) => o.id === 'B')!;
    expect(b.feedback).toContain('מכירים בהמתנה של יוסי');
    expect(JSON.stringify(b)).not.toContain('מכירים בתחושה');
  });
});

describe('reception cases rewritten (2.12)', () => {
  const rec = (id: string) => content.scenarios[id]!;
  const option = (id: string, o: string) => rec(id).options.find((x) => x.id === o)!;
  const onScreen = (id: string) => JSON.stringify({ ...rec(id), notes: undefined });

  it('SC-REC-01 is the referral from the doctor: check the file, show the recommendations, arrange what comes next', () => {
    const sc = rec('SC-REC-01');
    expect(sc.scene).toBe('יוסי מגיע לדלפק אחרי שהרופא הפנה אותו לקבוע את המשך הטיפול');
    expect(sc.patientLine).toEqual({ speaker: 'יוסי', text: 'שלום, הרופא אמר לי לגשת אליכם לקבוע את ההמשך', proposed: false }); // recorded in VID-REC-REFERRAL-01
    expect(option('SC-REC-01', 'B').rating).toBe('preferred');
    expect(option('SC-REC-01', 'B').text).toContain('אני נכנס/ת לתיק שלך');
    expect(sc.principle).toBe('נכנסים לתיק, מציגים את המלצות הרופא ומתאמים את ההמשך');
    expect(onScreen('SC-REC-01')).not.toContain('מסמכים');
  });

  it('SC-REC-02 is a promise to update from the waiting list, kept in the approved channel', () => {
    const sc = rec('SC-REC-02');
    expect(sc.place).toBe('רשימת ההמתנה');
    expect(option('SC-REC-02', 'B').rating).toBe('preferred');
    expect(option('SC-REC-02', 'B').text).toBe('ליצור קשר עם יוסי בערוץ המאושר, להציע לו את התור ולתעד את העדכון');
    expect(sc.principle).toBe('מה שהבטחנו, אנחנו מקיימים: בערוץ מאושר, לפי הנהלים ועם תיעוד');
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
    expect(content.captions['AUDIO-S06-REC1-01']!.cues.map((c) => c.text).join(' ')).toContain('הרופא הפנה אותו לדלפק הקבלה');
    expect(content.captions['AUDIO-S06-REC2-01']!.cues.map((c) => c.text).join(' ')).toContain('רשימת ההמתנה');
    const doc = fs.readFileSync(path.resolve(__dirname, '../../docs/narration-changes.md'), 'utf8');
    const open = doc.slice(doc.indexOf('## Open'), doc.indexOf('## Resolved'));
    for (const id of [...ids, 'VID-REC-DOCS-01', 'VID-REC-CLOSING-01']) expect(open, id).not.toContain(id);
  });

  it('asks reception to check the file before anything else in Q-S08-03, as SC-REC-01 does', () => {
    const q = content.questions['Q-S08-03']!;
    expect(q.options.find((o) => o.correct)!.text).toBe('לבדוק בתיק את המלצות הרופא, ואם צריך, לברר ולעדכן אותו');
    expect(q.explanation).toMatch(/^קודם בודקים בתיק/);
  });
});
