import { expect, test } from '@playwright/test';
import {
  COURSE_VERSION,
  collectEvents,
  correctOf,
  countPlayCalls,
  DONE_OPENING,
  DONE_S03,
  expectFitsWindow,
  expectNoBrokenLayout,
  finishBeat,
  finishSequence,
  forward,
  heading,
  LEGACY_PRINCIPLE_ANSWERS,
  next,
  playCalls,
  seedProgress,
  stageStatus,
  waitForBeat,
  waitForStage,
} from './helpers';

/**
 * The introduction chapter, S00–S04, in a real browser, on desktop and at 360px. S05–S09: course.spec.ts.
 * Runs against the dev server: DRAFT content visible, console analytics adapter on.
 */

test('a new employee completes the introduction chapter, S00 to S04', async ({ page }) => {
  test.setTimeout(120_000);
  const { events, dropped, names } = collectEvents(page);
  const failed: string[] = [];
  page.on('response', (r) => {
    if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
  });
  await countPlayCalls(page);

  // S00 — nothing plays before Start
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'he');
  await expect(page.getByRole('img', { name: 'מכבידנט' })).toBeVisible();
  // On the cover "Start" is the only action; the footer appears once the course has started.
  await expect(next(page)).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(await playCalls(page), 'no media plays on load').toBe(0);
  await expectNoBrokenLayout(page);

  await page.getByRole('button', { name: 'התחלה', exact: true }).click();
  // The arrival film plays first, then the narrated opening; never both.
  await waitForStage(page, (s) => s.beat === 'video' && s.status === 'playing');
  // Captions are off until the learner turns them on (review of 23.12): no caption, and no dark band without words under the picture.
  await expect(page.getByRole('button', { name: 'כתוביות' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('caption')).toHaveCount(0);
  await expect(page.getByTestId('caption-off')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.getByTestId('video-label')).toHaveText('הגעה למרפאה');
  await finishBeat(page);
  await waitForStage(page, (s) => s.index === 1 && s.beat === 'narration');
  await expect(page.getByTestId('composition')).toHaveAttribute('data-composition', 'opening');
  expect(await page.locator('video').count(), 'the video is gone while narration plays').toBe(0);
  await expect(next(page)).toBeEnabled();
  // The web version: no LMS, so no exit button; the version is in the footer.
  await expect(page.getByTestId('lms-exit')).toHaveCount(0);
  await expect(page.getByTestId('course-version')).toHaveText(/^גרסה \d+\.\d+\.\d+$/);
  await next(page).click();

  // S01 — role selection gates progress
  await expect(heading(page, 'מה התפקיד שלכם במרפאה?')).toBeFocused();
  await waitForStage(page, (s) => s.status === 'playing'); // already unlocked: narration starts by itself
  await expect(next(page)).toBeDisabled();
  await page.getByText('רופא/ה', { exact: true }).click();
  await expect(next(page)).toBeEnabled();
  await next(page).click();

  // S11, the dentist's opening scene — step 1: chapter card, meet Yossi, his question, then both versions, each after a
  // short card that names it (review of 23.12) and labelled while it plays
  await expect(heading(page, 'שתי חוויות של אותו מטופל')).toBeVisible();
  await expect(page.locator('#main')).not.toContainText('הכוונה ברורה'); // not the reception scene
  await expect(page.getByTestId('question')).toHaveCount(0);
  await expect(forward(page, 'לשאלה')).toBeEnabled();
  // The 2.8 s chapter card may finish on its own; then "Meet Yossi", then Yossi's question, version A and version B.
  await waitForStage(page, (s) => s.key === 'enter' && s.index >= 1);
  if ((await stageStatus(page))?.index === 1) {
    await expect(page.getByTestId('composition')).toHaveAttribute('data-composition', 'meetYossi');
    await finishBeat(page);
  }
  const scenes = [[2, 'video', 'יוסי שואל'], [3, 'composition', 'גרסה א'], [4, 'video', 'גרסה א'], [5, 'composition', 'גרסה ב'], [6, 'video', 'גרסה ב']] as const;
  for (const [index, beat, label] of scenes) {
    if (beat === 'composition') {
      // The card lasts 1.5 s and gives way to its version by itself.
      await waitForBeat(page, index, 'composition');
      await expect(page.getByTestId('composition')).toHaveAttribute('data-composition', 'versionCard');
      await expect(page.getByTestId('composition')).toContainText(label);
      continue;
    }
    await waitForStage(page, (s) => s.index === index && s.beat === 'video');
    await expect(page.getByTestId('video-label')).toHaveText(label);
    await finishBeat(page);
  }
  // Step 2 opens by itself when the narration asks the question: the cards do not move it.
  await expect(page.getByTestId('question')).toBeVisible();
  await waitForStage(page, (s) => s.key === 'enter' && s.index === 7 && s.beat === 'narration');
  await expect(page.getByTestId('step-tracker').getByRole('listitem').nth(1)).toHaveAttribute('aria-current', 'step');
  await expect(forward(page, 'להסבר')).toBeDisabled();
  await expectFitsWindow(page, 'S11 question');
  await page.getByText('הטאבלט, כלומר האמצעי החזותי').click();
  await page.getByRole('button', { name: 'בדיקה' }).click();
  await expect(page.getByTestId('feedback')).toHaveAttribute('data-correct', 'false');
  await expect(page.getByTestId('feedback')).toContainText('הכלי עוזר, אבל ההבדל הוא שהרופא עצר, הסביר והזמין שאלות'); // its own feedback
  await page.getByRole('button', { name: 'ניסיון נוסף' }).click();
  await page.getByText('הרופא הסביר מראש מה ייעשה והזמין את יוסי לשאול').click();
  await page.getByRole('button', { name: 'בדיקה' }).click();
  await expect(page.getByTestId('feedback')).toHaveAttribute('data-correct', 'true');
  // Step 3: the narrated, animated explanation.
  await forward(page, 'להסבר').click();
  await waitForStage(page, (s) => s.key === 'feedback' && s.status === 'playing');
  await expect(page.getByTestId('composition')).toHaveAttribute('data-composition', 'compareFeedback');
  await expectNoBrokenLayout(page);
  await next(page).click();

  // S03 — the three principles, to watch: no exercise since the review of 23.12, so nothing holds the learner here
  await expect(heading(page, 'שלושת עקרונות השירות')).toBeVisible();
  await expect(next(page)).toBeEnabled();
  await expect(page.locator('footer').getByRole('button', { name: 'לתרגול' })).toHaveCount(0);
  await expect(page.getByRole('list', { name: 'שלבי המסך' })).toHaveCount(0);
  await expect(page.locator('[data-testid^="match-"], [data-testid^="exercise-"]')).toHaveCount(0);
  await finishSequence(page);
  await expect(page.getByTestId('composition')).toHaveAttribute('data-composition', 'valueAccompanying');
  await expect(page.getByTestId('stage-ended')).toBeVisible();
  await expect(next(page)).toHaveAttribute('data-ready', 'true'); // watched to the end: continue is highlighted
  await expectFitsWindow(page, 'S03');
  await next(page).click();

  // S04 — introduction, then all five stations with their narration, then the chapter summary
  await expect(heading(page, 'מסע המטופל')).toBeVisible();
  await expect(page.getByRole('button', { name: 'המשך', exact: true })).toHaveCount(0);
  await expect(page.getByTestId('missing-narration')).toHaveCount(0);
  await forward(page, 'לנקודות המגע').click();
  const stations = ['prep', 'contact', 'communication', 'closing', 'followup'];
  for (const [i, id] of stations.entries()) {
    await expect(page.getByTestId('chapter-complete')).toHaveCount(0);
    await page.getByTestId(`stage-${id}`).click();
    await waitForStage(page, (s) => s.key === `stage:${id}` && s.beat === 'narration' && s.status === 'playing');
    await expect(page.getByTestId(`stage-${id}`)).toHaveAttribute('data-visited', 'true');
    await expect(page.getByTestId('journey-progress')).toHaveText(`${i + 1} מתוך 5 נקודות מגע`);
    // Key points appear with the narration: none at the start, all once it has been heard.
    if (i === 0) {
      await expect(page.getByTestId('stage-detail').locator('li')).toHaveCount(0);
      await finishSequence(page);
      await expect(page.getByTestId('stage-detail').locator('li')).toHaveCount(4); // station 1 has four points since the review of 2.12
      await expectFitsWindow(page, 'S04 station');
    }
  }
  await expect(forward(page, 'לנקודת המגע הבאה')).toHaveCount(0);
  await finishBeat(page);
  await forward(page, 'לסיכום הפרק').click();
  await expect(page.getByTestId('chapter-complete')).toContainText('השלמתם את פרק ההיכרות');
  await expect(page.getByTestId('chapter-complete')).toContainText('בהמשך נראה איך מתמודדים עם מצבים אמיתיים מתוך היום-יום במרפאה');
  await waitForStage(page, (s) => s.key === 'complete' && s.status === 'playing');
  if ((page.viewportSize()?.width ?? 0) >= 1024) await expect(page.getByTestId('composition')).toHaveAttribute('data-composition', 'journey');
  await expectNoBrokenLayout(page);
  await expectFitsWindow(page, 'S04 summary');

  expect(failed, 'no failed requests').toEqual([]);
  expect(dropped, 'no event failed schema validation').toEqual([]);
  const count = (n: string) => names().filter((x) => x === n).length;
  expect(count('course_started')).toBe(1);
  expect(count('role_selected')).toBe(1);
  expect(count('screen_viewed')).toBe(5);
  expect(count('video_started')).toBeGreaterThanOrEqual(3);
  expect(count('narration_started')).toBeGreaterThanOrEqual(12);
  expect(count('question_answered')).toBe(2); // S11: a wrong try and the answer (S03 asks nothing since the review of 23.12)
  expect(count('journey_stage_viewed')).toBe(5);
  // Finishing the introduction chapter does not complete the course.
  expect(count('course_completed')).toBe(0);
  expect(new Set(events.map((e) => e.eventId)).size, 'event ids are unique').toBe(events.length);
  expect(events.find((e) => e.eventName === 'role_selected')?.payload).toEqual({ role: 'dentist' });
  const answers = events.filter((e) => e.eventName === 'question_answered' && e.payload.questionId === 'Q-S11-01');
  expect(answers.map((e) => [e.payload.answerId, e.payload.isCorrect, e.payload.attemptNumber])).toEqual([
    ['B', false, 1],
    ['A', true, 2],
  ]);
  for (const event of events) expect(event).toMatchObject({ courseVersion: COURSE_VERSION, schemaVersion: '1' });
});

test('progress survives a refresh: same screen, nothing plays until the learner presses play', async ({ page }) => {
  const { events } = collectEvents(page);
  await countPlayCalls(page);
  await seedProgress(page, { currentScreenId: 'S03', completed: ['S00', 'S01', 'S10'], answers: { 'Q-S10-01': [correctOf('Q-S10-01')] } });
  await expect(heading(page, 'שלושת עקרונות השירות')).toBeVisible();
  await expect(page.getByTestId('stage-play')).toBeVisible();
  await page.waitForTimeout(600);
  expect(await playCalls(page)).toBe(0);
  await expect.poll(() => events.filter((e) => e.eventName === 'screen_viewed').at(-1)?.payload).toEqual({ interactionType: 'values', resumed: true });
  await page.getByTestId('stage-play').click();
  await waitForStage(page, (s) => s.status === 'playing');
  // Earlier answers are kept on the way back.
  await page.getByRole('button', { name: 'חזרה' }).click();
  await expect(page.getByTestId('feedback')).toHaveAttribute('data-correct', 'true');
});

test('narration that fails to load does not block the learner', async ({ page }) => {
  await page.route('**/media/AUDIO-S01-01.mp3', (route) => route.abort());
  await seedProgress(page, { currentScreenId: 'S01', completed: ['S00'], role: null });
  await page.getByTestId('stage-play').click();
  await expect(page.getByTestId('missing-narration')).toBeVisible();
  await waitForStage(page, (s) => s.status === 'ended');
  await page.getByText('נציג/ת שירות', { exact: true }).click();
  await expect(next(page)).toBeEnabled();
});

test('slow media keeps the interface responsive', async ({ page }) => {
  await page.route('**/media/*.mp4', async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'התחלה', exact: true }).click();
  await expect(page.getByTestId('stage-toggle')).toBeVisible();
  await page.getByTestId('stage-toggle').click(); // pause while still loading
  await waitForStage(page, (s) => s.status === 'paused');
  await expect(next(page)).toBeEnabled();
});

test('controls: mute, captions and transcript', async ({ page }) => {
  await seedProgress(page, { currentScreenId: 'S01', completed: ['S00'], role: null });
  await page.getByTestId('stage-play').click();
  await waitForStage(page, (s) => s.status === 'playing');
  const mute = page.getByRole('button', { name: 'השתקה' });
  await mute.click();
  await expect(page.getByRole('button', { name: 'ביטול השתקה' })).toHaveAttribute('aria-pressed', 'true');
  // Captions start off; the narration panel shows the spoken line either way (review of 23.12), it is not a caption over a picture.
  const captions = page.getByRole('button', { name: 'כתוביות' });
  await expect(captions).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => page.getByTestId('narration-line').textContent()).not.toBe('');
  await captions.click();
  await expect(captions).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.getByTestId('narration-line').textContent()).not.toBe('');
  await page.getByRole('button', { name: 'תמלול' }).click();
  // The transcript reads as sentences: a full stop between them, none at the end, and no note about how it was produced.
  await expect(page.getByTestId('transcript')).toContainText('לפני שנתחיל, נשמח להכיר את התפקיד שלכם במרפאה.');
  await expect(page.getByTestId('transcript').locator('li').first()).not.toHaveText(/\.$/);
  await expect(page.getByTestId('transcript')).not.toContainText('תמלול אוטומטי');
  await expect(page.getByTestId('transcript')).not.toContainText('ממתין להשוואה');
  await page.reload();
  await expect(page.getByRole('button', { name: 'ביטול השתקה' })).toBeVisible(); // preference remembered on this device
  await expect(page.getByRole('button', { name: 'כתוביות' })).toHaveAttribute('aria-pressed', 'true');
});

test('captions: an "on" saved before the review of 23.12 does not turn them back on; mute and speed carry over', async ({ page }) => {
  await seedProgress(page, { role: 'reception', currentScreenId: 'S02', completed: ['S00', 'S01'] });
  await page.evaluate(() => localStorage.setItem('good-hands:media-prefs:v1', JSON.stringify({ muted: true, captions: true, rate: 1.15 })));
  await page.reload();
  await expect(page.getByRole('button', { name: 'כתוביות' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('button', { name: 'ביטול השתקה' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'מהירות' })).toHaveValue('1.15');
  // Off: the strip under the picture is a row of the page, the same height as the caption band.
  await page.getByTestId('stage-play').click();
  await waitForStage(page, (s) => s.status === 'playing');
  const strip = page.getByTestId('caption-off');
  await expect(strip).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const frame = await page.getByTestId('stage').boundingBox();
  await page.getByRole('button', { name: 'כתוביות' }).click();
  // On: the caption band, dark, part of the frame; the frame keeps its size.
  await expect(page.getByTestId('caption')).toHaveCSS('background-color', 'rgb(11, 31, 58)');
  expect(await page.getByTestId('stage').boundingBox()).toEqual(frame);
  expect(JSON.parse((await page.evaluate(() => localStorage.getItem('good-hands:media-prefs:v2')))!)).toEqual({ muted: true, captions: true, rate: 1.15 });
});

test('the end of a sequence keeps its message and replay with captions off, in the same strip', async ({ page }) => {
  await seedProgress(page, { currentScreenId: 'S03', completed: ['S00', 'S01', 'S10'], answers: { 'Q-S10-01': [correctOf('Q-S10-01')] } });
  await page.getByTestId('stage-play').click();
  await finishSequence(page);
  const ended = page.getByTestId('stage-ended');
  await expect(ended).toContainText('הסתיים');
  await expect(ended.getByRole('button', { name: 'צפייה חוזרת' })).toBeVisible();
  await expect(ended).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  expect((await ended.boundingBox())?.height).toBe(48);
  await expectFitsWindow(page, 'S03 ended, captions off');
});

test('progress saved by 0.6.0, with the answers of the old S03 exercise, resumes on the same screen (review of 23.12)', async ({ page }) => {
  const seed = async (state: Record<string, unknown>) => {
    await page.goto('/');
    await page.evaluate(
      (s) =>
        localStorage.setItem(
          'good-hands:progress:v1',
          JSON.stringify({ courseId: 'good-hands', courseVersion: '0.6.0', state: { role: 'reception', visited: [], attempts: [], startedAt: '2026-12-20T08:00:00.000Z', completedAt: null, ...s } }),
        ),
      state,
    );
    await page.reload();
  };
  const answers = { ...DONE_OPENING, ...LEGACY_PRINCIPLE_ANSWERS };
  // Half-way through the exercise: back on S03, free to go on.
  await seed({ currentScreenId: 'S03', completed: ['S00', 'S01', 'S02'], answers: { ...DONE_OPENING, 'S03:leave-desk': ['with-you', 'see-you'] } });
  await expect(heading(page, 'שלושת עקרונות השירות')).toBeVisible();
  await expect(page.getByTestId('resume-notice')).toBeVisible();
  await expect(next(page)).toBeEnabled();
  // Past it through the chapter list, so S03 was never left with "next": on the journey, as saved.
  await seed({ currentScreenId: 'S04', completed: ['S00', 'S01', 'S02'], answers });
  await expect(heading(page, 'מסע המטופל')).toBeVisible();
  await forward(page, 'לנקודות המגע').click();
  await page.getByTestId('stage-prep').click();
  // Saved again as this version, the old answers kept.
  await expect.poll(async () => JSON.parse((await page.evaluate(() => localStorage.getItem('good-hands:progress:v1')))!).courseVersion).toBe(COURSE_VERSION);
  const saved = JSON.parse((await page.evaluate(() => localStorage.getItem('good-hands:progress:v1')))!) as { state: { answers: Record<string, string[]>; completed: string[] } };
  expect(saved.state.answers).toMatchObject(answers);
  expect(saved.state.completed).toContain('S03');
});

test('keyboard only: start, choose a role, continue', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'התחלה', exact: true })).toBeVisible();
  await page.locator('body').focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'דילוג לתוכן' })).toBeFocused();
  const start = page.getByRole('button', { name: 'התחלה', exact: true });
  for (let i = 0; i < 6 && !(await start.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(start).toBeFocused();
  await page.keyboard.press('Enter');
  await waitForStage(page, (s) => s.status === 'playing');
  await next(page).focus();
  await page.keyboard.press('Enter');
  await expect(heading(page, 'מה התפקיד שלכם במרפאה?')).toBeFocused();
  await page.getByRole('radio', { name: 'נציג/ת שירות' }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'סייע/ת' })).toBeChecked();
  await next(page).focus();
  await page.keyboard.press('Enter');
  await expect(heading(page, 'שתי חוויות של אותו מטופל')).toBeVisible();
});

test('reduced motion still shows every composition and keeps targets usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seedProgress(page, { currentScreenId: 'S04', completed: ['S00', 'S01', 'S02', 'S03'], answers: DONE_S03 });
  await page.getByTestId('stage-play').click();
  await waitForStage(page, (s) => s.status === 'playing');
  await expect(page.getByTestId('composition')).toBeVisible();
  await forward(page, 'לנקודות המגע').click();
  const box = await page.getByTestId('stage-prep').boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  expect(await stageStatus(page)).not.toBeNull();
});

test('restart clears progress only after confirmation', async ({ page }) => {
  await seedProgress(page, {
    currentScreenId: 'S04',
    completed: ['S00', 'S01', 'S02', 'S03'],
    answers: DONE_S03,
    visited: ['S04:prep', 'S04:contact', 'S04:communication', 'S04:closing', 'S04:followup'],
    completedAt: '2026-11-11T09:00:00.000Z',
  });
  await expect(page.getByTestId('chapter-complete')).toBeVisible();
  await page.getByRole('button', { name: 'התחלה מחדש' }).click();
  await page.getByRole('button', { name: 'ביטול' }).click();
  await expect(page.getByTestId('chapter-complete')).toBeVisible();
  await page.getByRole('button', { name: 'התחלה מחדש' }).click();
  await page.getByRole('button', { name: 'כן, להתחיל מחדש' }).click();
  await expect(page.getByRole('button', { name: 'התחלה', exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('good-hands:progress:v1') ?? '{}').state?.currentScreenId)).toBe('S00');
});

test('every screen and step fits the window without scrolling', async ({ page }) => {
  const steps: Array<[string, Record<string, unknown>, ((p: typeof page) => Promise<void>)?]> = [
    ['S01', { currentScreenId: 'S01', completed: ['S00'], role: null }],
    ['S02 watch', { role: 'reception', currentScreenId: 'S02', completed: ['S00', 'S01'] }],
    ['S02 answered', { role: 'reception', currentScreenId: 'S02', completed: ['S00', 'S01'], answers: { 'Q-S02-01': ['B'] } }],
    ['S10 watch', { role: 'assistant', currentScreenId: 'S10', completed: ['S00', 'S01'] }],
    ['S10 answered', { role: 'assistant', currentScreenId: 'S10', completed: ['S00', 'S01'], answers: { 'Q-S10-01': ['B'] } }],
    ['S11 watch', { role: 'dentist', currentScreenId: 'S11', completed: ['S00', 'S01'] }],
    ['S11 answered', { role: 'dentist', currentScreenId: 'S11', completed: ['S00', 'S01'], answers: { 'Q-S11-01': ['A'] } }],
    ['S12 watch', { role: 'hygienist', currentScreenId: 'S12', completed: ['S00', 'S01'] }],
    ['S12 answered', { role: 'hygienist', currentScreenId: 'S12', completed: ['S00', 'S01'], answers: { 'Q-S12-01': ['C'] } }],
    ['S03 watch', { currentScreenId: 'S03', completed: ['S00', 'S01', 'S10'], answers: { 'Q-S10-01': [correctOf('Q-S10-01')] } }],
    // S03 has no exercise since the review of 23.12: its one view is 'S03 watch'.
    ['S04 intro', { currentScreenId: 'S04', completed: ['S00', 'S01', 'S02', 'S03'], answers: DONE_S03 }],
    [
      'S04 station',
      { currentScreenId: 'S04', completed: ['S00', 'S01', 'S02', 'S03'], answers: DONE_S03, visited: ['S04:prep'] },
      async (p) => {
        await p.getByTestId('stage-communication').click();
        await p.getByTestId('stage-toggle').click();
      },
    ],
    [
      'S04 summary',
      { currentScreenId: 'S04', completed: ['S00', 'S01', 'S02', 'S03'], answers: DONE_S03, visited: ['S04:prep', 'S04:contact', 'S04:communication', 'S04:closing', 'S04:followup'], completedAt: '2026-11-11T09:00:00.000Z' },
    ],
  ];
  await page.goto('/');
  await expectFitsWindow(page, 'S00 cover');
  for (const [name, seed, act] of steps) {
    await seedProgress(page, seed);
    await expect(page.locator('#main h1')).toBeVisible();
    if (act) await act(page);
    await page.waitForTimeout(300);
    await expectFitsWindow(page, name);
    await expectNoBrokenLayout(page);
  }
});

test('S01 shows the four role titles and the note on the form of address; station 5 shows its three points in full', async ({ page }) => {
  await seedProgress(page, { currentScreenId: 'S01', completed: ['S00'], role: null });
  const note = page.getByTestId('role-note');
  await expect(note).toHaveText('* הלומדה כתובה בלשון זכר רבים מטעמי נוחות ופונה לכל המגדרים');
  await expect(page.locator('#main')).not.toContainText('קבלה, דלפק ותיאום תורים');
  // Four cards, each fully on screen with the note under them, while the narration and its captions run.
  await page.getByTestId('stage-play').click();
  await waitForStage(page, (s) => s.status === 'playing');
  for (const label of ['נציג/ת שירות', 'סייע/ת', 'רופא/ה', 'שינן/ית']) await expect(page.getByRole('radio', { name: label, exact: true }).locator('xpath=ancestor::label')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('radio')).toHaveCount(4);
  await expect(note).toBeInViewport({ ratio: 1 });
  await expectFitsWindow(page, 'S01, narrated');
  // Choosing the last card keeps everything in place.
  await page.getByText('שינן/ית', { exact: true }).click();
  await expect(page.getByRole('radio', { name: 'שינן/ית', exact: true })).toBeChecked();
  await expect(next(page)).toBeEnabled();
  await expectFitsWindow(page, 'S01, role chosen');

  await seedProgress(page, { currentScreenId: 'S04', completed: ['S00', 'S01', 'S02', 'S03'], answers: DONE_S03, visited: ['S04:prep'] });
  await page.getByTestId('stage-followup').click();
  const card = page.getByTestId('stage-detail');
  /** Points in the card, how many of them (and of the caption) the card cuts off, and how far its list scrolls. */
  const measure = () =>
    card.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const list = el.querySelector('ul')!;
      const parts = [...el.querySelectorAll('li'), ...el.querySelectorAll('[data-testid="caption"]')];
      return {
        points: el.querySelectorAll('li').length,
        cut: parts.filter((p) => p.getBoundingClientRect().bottom > box.bottom || p.getBoundingClientRect().top < box.top).length,
        scroll: list.scrollHeight - list.clientHeight,
      };
    });
  // While the longest caption of the station is on, with every point already revealed (three since the review of 7.12).
  await waitForStage(page, (s) => Boolean(s.started));
  await page.evaluate(() => (window as unknown as { __goodHandsStage: { seek(sec: number): void } }).__goodHandsStage.seek(35.5));
  await expect(card.getByRole('listitem')).toHaveCount(3);
  await expect.poll(measure).toEqual({ points: 3, cut: 0, scroll: 0 });
  await expectFitsWindow(page, 'S04 station 5, narrated');
  // And once the narration has ended.
  await finishBeat(page);
  await waitForStage(page, (s) => s.status === 'ended');
  await expect(card).toContainText('עמידה במה שהבטחנו: מי שרשמנו אצלנו למעקב אישי מקבל עדכון כשמתפנה תור');
  await expect(card).not.toContainText('סדרת טיפולים');
  await expect.poll(measure).toEqual({ points: 3, cut: 0, scroll: 0 });
  await expectFitsWindow(page, 'S04 station 5');
});

test('station 4 shows hygienists one more point, after the narrated ones (review of 10.12)', async ({ page }) => {
  const extra = 'מסבירים על התשלום בקישור שיישלח, ועל האפשרות לקבוע את התור הבא באופן עצמאי באפליקציה';
  for (const role of ['hygienist', 'reception'] as const) {
    await seedProgress(page, { role, currentScreenId: 'S04', completed: ['S00', 'S01', role === 'hygienist' ? 'S12' : 'S02', 'S03'], answers: DONE_S03, visited: ['S04:prep'] });
    await page.getByTestId('stage-closing').click();
    const card = page.getByTestId('stage-detail');
    await waitForStage(page, (s) => Boolean(s.started));
    // Not before the last narrated point (19.98 s): the extra point is untimed and follows it.
    await page.evaluate(() => (window as unknown as { __goodHandsStage: { seek(sec: number): void } }).__goodHandsStage.seek(17));
    await expect(card.getByRole('listitem')).toHaveCount(1);
    await expect(card).not.toContainText(extra);
    await finishBeat(page);
    await waitForStage(page, (s) => s.status === 'ended');
    if (role === 'hygienist') {
      await expect(card.getByRole('listitem')).toHaveCount(4);
      await expect(card.getByRole('listitem').last()).toHaveText(extra);
      await expectFitsWindow(page, 'S04 station 4, hygienist');
    } else {
      await expect(card.getByRole('listitem')).toHaveCount(3);
      await expect(card).not.toContainText(extra);
    }
  }
});

test('each role opens with its own scene in two versions, the worse one first; reception keeps its scene with the service representative', async ({ page }) => {
  const scenes = [
    { role: 'reception', screen: 'S02', clips: [], answer: 'ובדקה עבורו את התור' },
    { role: 'assistant', screen: 'S10', clips: ['יוסי מבקש'], answer: 'הגישה לו את הטישו בעצמה' },
    { role: 'dentist', screen: 'S11', clips: ['יוסי שואל'], answer: 'הסביר מראש מה ייעשה' },
    { role: 'hygienist', screen: 'S12', clips: ['יוסי משתף'], answer: 'נתנה לו שליטה באמצעות סימן מוסכם' },
  ];
  // Since the review of 23.12 each version is opened by a short card, a segment of its own in the timeline.
  const versions = ['פתיחת גרסה א', 'גרסה א', 'פתיחת גרסה ב', 'גרסה ב'];
  for (const scene of scenes) {
    await seedProgress(page, { role: scene.role, currentScreenId: 'S01', completed: ['S00'] });
    await next(page).click();
    await expect(heading(page, 'שתי חוויות של אותו מטופל')).toBeVisible();
    const segments = page.getByTestId('timeline').getByRole('button');
    // Chapter card, meet Yossi, Yossi's line where there is one, the two versions each after its card, the question.
    const parts = [...scene.clips, ...versions];
    await expect(segments).toHaveCount(3 + parts.length);
    for (const [i, label] of parts.entries()) await expect(segments.nth(2 + i)).toHaveAccessibleName(new RegExp(`^${label} `));
    await forward(page, 'לשאלה').click();
    await expect(page.getByTestId('question')).toContainText(scene.answer);
    await expectFitsWindow(page, `${scene.screen} question`);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('good-hands:progress:v1')!).state.currentScreenId), scene.role).toBe(scene.screen);
  }
});

test('the comparison answers are shuffled, not always correct-first, and keep their order across a reload and a retry', async ({ page }) => {
  const scenes = [
    { role: 'reception', screen: 'S02', questionId: 'Q-S02-01' },
    { role: 'assistant', screen: 'S10', questionId: 'Q-S10-01' },
    { role: 'dentist', screen: 'S11', questionId: 'Q-S11-01' },
    { role: 'hygienist', screen: 'S12', questionId: 'Q-S12-01' },
  ];
  const shown = () => page.getByTestId('question').locator('input[type="radio"]').evaluateAll((inputs) => inputs.map((i) => (i as HTMLInputElement).value));
  const positions: number[] = [];
  for (const scene of scenes) {
    await seedProgress(page, { role: scene.role, currentScreenId: scene.screen, completed: ['S00', 'S01'] });
    await forward(page, 'לשאלה').click();
    const order = await shown();
    expect(order.slice().sort(), scene.screen).toEqual(['A', 'B', 'C']);
    const right = correctOf(scene.questionId);
    positions.push(order.indexOf(right));
    // A wrong answer, then a retry: the answers stay where they were.
    await page.locator(`input[value="${order.find((id) => id !== right)}"]`).check({ force: true });
    await page.getByRole('button', { name: 'בדיקה' }).click();
    await expect(page.getByTestId('feedback')).toHaveAttribute('data-correct', 'false');
    await page.getByRole('button', { name: 'ניסיון נוסף' }).click();
    expect(await shown(), `${scene.screen} after a retry`).toEqual(order);
    await page.reload();
    await expect(page.getByTestId('question')).toBeVisible(); // answered once, so the screen reopens on the question
    expect(await shown(), `${scene.screen} after a reload`).toEqual(order);
  }
  expect(positions.some((p) => p !== 0), `correct answer positions ${positions.join(',')}`).toBe(true);
});

test('the S02 question can be reached at any time, and each version can be watched again from it', async ({ page }) => {
  await seedProgress(page, { role: 'reception', currentScreenId: 'S02', completed: ['S00', 'S01'] });
  await forward(page, 'לשאלה').click();
  await expect(page.getByTestId('question')).toBeVisible();
  // The question is asked aloud: the narration after version B, its card and version A and its card (review of 23.12).
  await waitForStage(page, (s) => s.key === 'enter' && s.index === 6 && s.beat === 'narration' && s.status === 'playing');
  await page.getByTestId('version-VID-COMPARE-B-01').click();
  await expect(page.getByTestId('question')).toHaveCount(0);
  // Watching a version again goes straight to its clip, without the card: the learner chose it by name.
  await waitForStage(page, (s) => s.key === 'replay:VID-COMPARE-B-01' && s.index === 0 && s.beat === 'video' && s.status === 'playing');
  await expect(page.getByTestId('video-label')).toHaveText('גרסה ב');
  await page.getByRole('button', { name: 'חזרה' }).click(); // back from step 1 leaves the screen
  await expect(heading(page, 'מה התפקיד שלכם במרפאה?')).toBeVisible();
});

test('the transcript opens in a dialog and closes with Escape', async ({ page }) => {
  await seedProgress(page, { currentScreenId: 'S01', completed: ['S00'], role: null });
  const toggle = page.getByTestId('stage-controls').getByRole('button', { name: 'תמלול' });
  await toggle.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectFitsWindow(page, 'transcript open');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(toggle).toBeFocused();
});

test('the journey touchpoints form a clockwise cycle: numbered 1–5 on one ring around the logo, 5 leading back to 1, the active one marked', async ({ page }) => {
  await seedProgress(page, { currentScreenId: 'S04', completed: ['S00', 'S01', 'S02', 'S03'], answers: DONE_S03, visited: ['S04:prep'] });
  const cycle = page.getByTestId('journey-cycle');
  await expect(cycle).toBeVisible();
  const ids = ['prep', 'contact', 'communication', 'closing', 'followup'];
  const centres = [];
  for (const id of ids) {
    const b = (await page.getByTestId(`stage-${id}`).boundingBox())!;
    centres.push({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
  }
  const cx = centres.reduce((s, p) => s + p.x, 0) / 5;
  const cy = centres.reduce((s, p) => s + p.y, 0) / 5;
  const radii = centres.map((p) => Math.hypot(p.x - cx, p.y - cy));
  for (const r of radii) expect(Math.abs(r - radii[0]!)).toBeLessThan(radii[0]! * 0.06);
  // Step 1 at the top; the order runs clockwise, so step 2 is to its right and step 5 to its left.
  expect(Math.min(...centres.map((p) => p.y))).toBe(centres[0]!.y);
  expect(centres[1]!.x).toBeGreaterThan(centres[0]!.x);
  expect(centres[4]!.x).toBeLessThan(centres[0]!.x);
  // The "בידיים טובות" logo sits at the centre of the ring.
  const logo = (await cycle.getByTestId('cycle-logo').boundingBox())!;
  expect(Math.abs(logo.x + logo.width / 2 - cx)).toBeLessThan(radii[0]! * 0.1);
  expect(Math.abs(logo.y + logo.height / 2 - cy)).toBeLessThan(radii[0]! * 0.25);
  // Five arcs, the fifth closing the loop back to step 1.
  await expect(cycle.locator('[data-testid^="cycle-arc-"]')).toHaveCount(5);
  await page.getByTestId('stage-contact').click();
  await expect(page.getByTestId('stage-contact')).toHaveAttribute('aria-current', 'step');
  await expect(page.getByTestId('stage-prep')).not.toHaveAttribute('aria-current', 'step');
  await expect(page.getByTestId('stage-detail')).toBeVisible();
});

test('the stations of the animated ring are buttons: a click or the keyboard opens the touchpoint, as the navigator does', async ({ page }) => {
  const { events } = collectEvents(page);
  await seedProgress(page, { currentScreenId: 'S04', completed: ['S00', 'S01', 'S02', 'S03'], answers: DONE_S03 });
  // Behind the play button the ring is not drawn yet, so there is nothing to choose.
  await expect(page.getByTestId('journey-hotspots')).toHaveCount(0);
  await page.getByTestId('stage-play').click();
  // The chapter card comes first: no stations over it.
  await waitForStage(page, (s) => s.key === 'enter' && s.status === 'playing');
  await expect(page.getByTestId('composition')).toHaveAttribute('data-composition', 'chapter');
  await expect(page.getByTestId('journey-hotspots')).toHaveCount(0);
  await finishBeat(page);
  // The introduction, whose narration ends with "בחר תחנה במעגל כדי לגלות מה קורה בה".
  await waitForStage(page, (s) => s.index === 1 && s.beat === 'narration');
  await expect(page.getByTestId('composition')).toHaveAttribute('data-composition', 'journey');
  const ring = page.getByRole('navigation', { name: 'מסלול נקודות המגע' });
  await expect(ring.getByRole('button')).toHaveCount(5);
  await expect(ring.getByRole('button', { name: '3. תקשורת עם המטופל – טרם נצפה' })).toBeVisible();
  // Every button is at least 44px in both directions and lies inside the frame.
  const frame = (await page.getByTestId('composition').boundingBox())!;
  for (const id of ['prep', 'contact', 'communication', 'closing', 'followup']) {
    const b = (await page.getByTestId(`ring-${id}`).boundingBox())!;
    expect(Math.min(b.width, b.height), id).toBeGreaterThanOrEqual(44);
    expect(b.x, id).toBeGreaterThanOrEqual(frame.x - 1);
    expect(b.y, id).toBeGreaterThanOrEqual(frame.y - 1);
    expect(b.x + b.width, id).toBeLessThanOrEqual(frame.x + frame.width + 1);
    expect(b.y + b.height, id).toBeLessThanOrEqual(frame.y + frame.height + 1);
  }

  // A click on station 3 in the ring: the touchpoints step, that station open, its own narration, counted as visited.
  await page.getByTestId('ring-communication').click();
  await waitForStage(page, (s) => s.key === 'stage:communication' && s.beat === 'narration' && s.status === 'playing');
  await expect(page.getByTestId('stage-detail')).toContainText('תקשורת עם המטופל');
  await expect(page.getByTestId('stage-communication')).toHaveAttribute('aria-current', 'step');
  await expect(page.getByTestId('stage-communication')).toHaveAttribute('data-visited', 'true');
  await expect(page.getByTestId('journey-progress')).toHaveText('1 מתוך 5 נקודות מגע');
  await expect(page.getByTestId('step-tracker').locator('[aria-current="step"]')).toContainText('נקודות המגע');

  // Back on the introduction, the keyboard does the same: focus a station and press Enter.
  await page.getByTestId('step-0').click();
  await page.getByTestId('stage-play').click();
  await waitForStage(page, (s) => s.key === 'enter' && s.status === 'playing');
  await finishBeat(page); // past the chapter card
  await waitForStage(page, (s) => s.key === 'enter' && s.index === 1);
  await expect(ring.getByRole('button', { name: '3. תקשורת עם המטופל – נצפה' })).toBeVisible(); // the ring's button says it was visited
  await page.getByTestId('ring-prep').focus();
  await expect(page.getByTestId('ring-prep')).toBeFocused();
  await page.keyboard.press('Enter');
  await waitForStage(page, (s) => s.key === 'stage:prep' && s.status === 'playing');
  await expect(page.getByTestId('stage-detail')).toContainText('היערכות לקבלת המטופל');
  await expect(page.getByTestId('journey-progress')).toHaveText('2 מתוך 5 נקודות מגע');
  // The same analytics as the navigator: one event per station first opened.
  const viewed = events.filter((e) => e.eventName === 'journey_stage_viewed').map((e) => [e.payload.stageId, e.payload.visitedCount]);
  expect(viewed).toEqual([['communication', 1], ['prep', 2]]);
  // Progress is saved as it is from the navigator.
  await page.reload();
  await expect(page.getByTestId('journey-progress')).toHaveText('2 מתוך 5 נקודות מגע');
});

test('chapters are not numbered: no "פרק N" over a title and no number on a chapter card', async ({ page }) => {
  await seedProgress(page, { role: 'reception', currentScreenId: 'S03', completed: ['S00', 'S01', 'S02'], answers: DONE_OPENING });
  await expect(heading(page, 'שלושת עקרונות השירות')).toBeVisible();
  await expect(page.locator('#main')).not.toContainText(/פרק\s*\d/);
  await page.getByTestId('stage-play').click();
  await waitForStage(page, (s) => s.key === 'enter' && s.status === 'playing');
  const card = page.getByTestId('composition');
  await expect(card).toHaveAttribute('data-composition', 'chapter');
  await expect(card).toContainText('שלושה עקרונות');
  await expect(card).not.toContainText(/\d/);
  await expectFitsWindow(page, 'S03 chapter card');
});
