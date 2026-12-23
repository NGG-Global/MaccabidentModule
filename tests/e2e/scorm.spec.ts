import fs from 'node:fs';
import { expect, test, type FrameLocator, type Page } from '@playwright/test';
import { correctOf, DONE_OPENING, DONE_S03, LEGACY_PRINCIPLE_ANSWERS } from './helpers';

/**
 * The SCORM package (dist-scorm, built by build:scorm:demo and served by its own web server, see
 * playwright.config.ts) inside an LMS stand-in: a page on the same origin that exposes a mock API_1484_11 and
 * shows the course in an iframe, or opens it in a pop-up. Only the desktop project runs these; each test sets
 * its own window sizes.
 */

const ORIGIN = 'http://localhost:5299';
const VERSION = JSON.parse(fs.readFileSync('src/content/course.json', 'utf8')).courseVersion as string;

interface LmsLog {
  values: Record<string, string>;
  log: string[];
  commits: Record<string, string>[];
  phase: string;
}

/** The LMS stand-in: the mock API, then the course in a frame or behind a button that opens it as a pop-up. */
function harness(initial: Record<string, string>, view: { width: number; height: number; popup?: boolean }) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>LMS</title><style>body{margin:0}iframe{border:0;display:block}</style></head><body>
<script>
  const values = Object.assign({ 'cmi.mode': 'normal', 'cmi.entry': 'ab-initio', 'cmi.completion_status': 'unknown' }, ${JSON.stringify(initial)});
  const log = [], commits = [];
  let pending = {}, phase = 'new', lastError = '0';
  const refuse = (code) => { lastError = code; return 'false'; };
  window.API_1484_11 = {
    Initialize: () => { log.push('Initialize'); if (phase !== 'new') return refuse('103'); phase = 'running'; lastError = '0'; return 'true'; },
    Terminate: () => { log.push('Terminate'); if (phase !== 'running') return refuse('113'); phase = 'ended'; lastError = '0'; return 'true'; },
    GetValue: (k) => { lastError = k in values ? '0' : '403'; return values[k] ?? ''; },
    SetValue: (k, v) => { log.push(k + '=' + v); if (phase !== 'running') return refuse('133'); values[k] = String(v); pending[k] = String(v); lastError = '0'; return 'true'; },
    Commit: () => { log.push('Commit'); if (phase !== 'running') return refuse('143'); commits.push(pending); pending = {}; lastError = '0'; return 'true'; },
    GetLastError: () => lastError,
    GetErrorString: (c) => 'error ' + c,
    GetDiagnostic: () => '',
  };
  window.__lms = () => ({ values, log, commits, phase });
</script>
${
  view.popup
    ? `<button id="open" onclick="window.course = window.open('/index.html', 'course', 'width=${view.width},height=${view.height}')">open</button>`
    : `<iframe id="course" src="/index.html" width="${view.width}" height="${view.height}" title="course"></iframe>`
}
</body></html>`;
}

/** Opens the course in the stand-in LMS; returns the page holding the API and the course frame. */
async function launch(page: Page, initial: Record<string, string> = {}, size = { width: 1366, height: 768 }) {
  await page.setViewportSize({ width: size.width + 20, height: size.height + 20 });
  await page.route(`${ORIGIN}/__lms/harness.html`, (route) => route.fulfill({ contentType: 'text/html', body: harness(initial, size) }));
  await page.goto(`${ORIGIN}/__lms/harness.html`);
  const course = page.frameLocator('#course');
  await expect(course.locator('#main')).toBeVisible();
  return course;
}

const lmsLog = (page: Page) => page.evaluate(() => (window as unknown as { __lms: () => LmsLog }).__lms()) as Promise<LmsLog>;

/** The learning state as App saves it, with sensible defaults, for seeding cmi.suspend_data. */
function suspendData(state: Record<string, unknown>) {
  return JSON.stringify({
    v: VERSION,
    state: { role: 'assistant', currentScreenId: 'S00', completed: [], answers: {}, visited: [], attempts: [], startedAt: '2026-12-07T08:00:00.000Z', completedAt: null, ...state },
  });
}

const OPENING = DONE_OPENING;
const PRINCIPLES = DONE_S03;
const STATIONS = ['prep', 'contact', 'communication', 'closing', 'followup'].map((s) => `S04:${s}`);

const footerButton = (course: FrameLocator, name: string) => course.locator('footer').getByRole('button', { name, exact: true });

async function fitsInside(course: Pick<FrameLocator, 'locator'>, where: string) {
  const m = await course.locator('html').evaluate(() => {
    const main = document.getElementById('main')!;
    return { page: document.documentElement.scrollHeight - window.innerHeight, main: main.scrollHeight - main.clientHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  expect(m.page, `${where}: the page does not scroll`).toBeLessThanOrEqual(0);
  expect(m.main, `${where}: the screen fits without scrolling`).toBeLessThanOrEqual(1);
  expect(m.wide, `${where}: no horizontal scrolling`).toBeLessThanOrEqual(0);
}

test.beforeEach(() => {
  test.skip(test.info().project.name !== 'desktop', 'The SCORM checks set their own window sizes; one project is enough.');
});

test('a whole course inside the LMS: progress, a failed attempt left incomplete, then passed and completed in one Commit', async ({ page }) => {
  test.setTimeout(180_000);
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  const warnings: string[] = [];
  page.on('console', (m) => m.text().startsWith('[scorm]') && warnings.push(m.text()));
  const course = await launch(page);

  // Initialize once; a new course starts "incomplete" and suspended.
  let lms = await lmsLog(page);
  expect(lms.log.filter((l) => l === 'Initialize')).toHaveLength(1);
  expect(lms.values['cmi.completion_status']).toBe('incomplete');
  await expect(course.getByTestId('course-version')).toHaveCount(0); // the footer is hidden on the cover
  await expect(course.getByTestId('lms-exit')).toBeVisible();

  // S00 → S01
  await course.getByRole('button', { name: 'התחלה', exact: true }).click();
  await footerButton(course, 'המשך').click();
  await expect(course.getByTestId('course-version')).toHaveText(`גרסה ${VERSION}`);
  await course.getByText('סייע/ת', { exact: true }).click();
  await footerButton(course, 'המשך').click();

  // S10, the assistant's opening scene.
  await footerButton(course, 'לשאלה').click();
  await course.getByText('הגישה לו את הטישו בעצמה').click();
  await course.getByRole('button', { name: 'בדיקה' }).click();
  await footerButton(course, 'להסבר').click();
  await footerButton(course, 'המשך').click();

  // S03, the principles: to watch, nothing to complete since the review of 23.12.
  await expect(footerButton(course, 'לתרגול')).toHaveCount(0);
  await footerButton(course, 'המשך').click();

  // S04, the journey.
  await footerButton(course, 'לנקודות המגע').click();
  for (const id of ['prep', 'contact', 'communication', 'closing', 'followup']) await course.getByTestId(`stage-${id}`).click();
  await footerButton(course, 'לסיכום הפרק').click();
  await expect(course.getByTestId('chapter-complete')).toContainText('ההתקדמות נשמרת במערכת הלמידה של הארגון'); // not "in this browser only"
  await footerButton(course, 'המשך').click();

  // S06, the assistant's two cases.
  for (const [i, id] of ['SC-AST-01', 'SC-AST-02'].entries()) {
    await expect(course.getByTestId('scenario')).toHaveAttribute('data-scenario-id', id);
    await footerButton(course, 'להחלטה').click();
    await course.getByTestId('decision').locator('[data-option="B"]').click();
    await course.getByRole('button', { name: 'בדיקה' }).click();
    await footerButton(course, i === 0 ? 'למקרה הבא' : 'המשך').click();
  }

  // S08: a failed attempt first (3 of 5).
  const takeAssessment = async (wrong: number[]) => {
    await expect(course.getByTestId('assessment-intro')).toBeVisible();
    await footerButton(course, 'להתחלת המבדק').click();
    for (let i = 0; i < 5; i++) {
      const card = course.getByTestId('assessment-question');
      const right = correctOf((await card.getAttribute('data-question-id'))!);
      await card.locator(`[data-option="${wrong.includes(i) ? ['A', 'B', 'C'].find((o) => o !== right) : right}"]`).click();
      await footerButton(course, i < 4 ? 'לשאלה הבאה' : 'להגשה').click();
    }
  };
  await takeAssessment([0, 3]);
  await expect(course.getByTestId('assessment-score')).toHaveAttribute('data-passed', 'false');
  lms = await lmsLog(page);
  expect(lms.values['cmi.completion_status']).toBe('incomplete');
  expect(lms.values['cmi.success_status']).toBeUndefined();
  expect(lms.log.some((l) => l.startsWith('cmi.score.') || l.endsWith('=failed'))).toBe(false);
  expect(lms.phase).toBe('running');
  // Every screen so far was written as the location, and the suspend data is the course's own JSON.
  const locations = lms.log.filter((l) => l.startsWith('cmi.location=')).map((l) => l.slice('cmi.location='.length));
  expect([...new Set(locations)]).toEqual(['S00', 'S01', 'S10', 'S03', 'S04', 'S06', 'S08']);
  const saved = JSON.parse(lms.values['cmi.suspend_data']!) as { v: string; state: { role: string; attempts: unknown[]; completedAt: unknown } };
  expect(saved.v).toBe(VERSION);
  expect(saved.state.role).toBe('assistant');
  expect(saved.state.attempts).toHaveLength(1);
  expect(saved.state.completedAt).toBeNull();

  // Retry and pass (5 of 5): score, passed and completed in one Commit, then Terminate.
  await course.getByTestId('assessment-retry').click();
  await takeAssessment([]);
  await expect(course.getByTestId('assessment-score')).toHaveAttribute('data-passed', 'true');
  await expect.poll(async () => (await lmsLog(page)).phase).toBe('ended');
  lms = await lmsLog(page);
  const final = lms.commits.at(-1)!;
  expect(final).toMatchObject({
    'cmi.score.min': '0',
    'cmi.score.max': '100',
    'cmi.score.raw': '100',
    'cmi.score.scaled': '1',
    'cmi.success_status': 'passed',
    'cmi.completion_status': 'completed',
    'cmi.exit': 'normal',
  });
  expect(final['cmi.session_time']).toMatch(/^PT\d+H\d+M\d+(\.\d{1,2})?S$/);
  expect(lms.log.at(-1)).toBe('Terminate');
  expect(lms.log.filter((l) => l === 'Terminate')).toHaveLength(1);
  expect((JSON.parse(lms.values['cmi.suspend_data']!) as { state: { completedAt: unknown } }).state.completedAt).not.toBeNull();

  // The course goes on to its end screen, complete, and writes nothing more.
  const calls = lms.log.length;
  await footerButton(course, 'המשך').click();
  await expect(course.getByTestId('completion-status')).toHaveAttribute('data-complete', 'true');
  expect((await lmsLog(page)).log).toHaveLength(calls);

  // Nothing came from outside the package, and the API never failed.
  const outside = requests.filter((u) => /^https?:/.test(u) && !u.startsWith(ORIGIN));
  expect(outside, 'requests outside the package').toEqual([]);
  expect(warnings).toEqual([]);
});

test('resumes from cmi.suspend_data, not from localStorage', async ({ page }) => {
  // Progress in this browser says S01; the LMS says S04. The LMS wins.
  await page.goto(`${ORIGIN}/index.html`);
  await page.evaluate((v) => localStorage.setItem('good-hands:progress:v1', JSON.stringify({ courseId: 'good-hands', courseVersion: v, state: { role: 'assistant', currentScreenId: 'S01', completed: ['S00'], answers: {}, visited: [], attempts: [], startedAt: '2026-12-07T08:00:00.000Z', completedAt: null } })), VERSION);
  const course = await launch(page, {
    'cmi.entry': 'resume',
    'cmi.completion_status': 'incomplete',
    'cmi.location': 'S04',
    'cmi.suspend_data': suspendData({ currentScreenId: 'S04', completed: ['S00', 'S01', 'S10', 'S03'], answers: PRINCIPLES }),
  });
  await expect(course.locator('#main h1')).toHaveText('מסע המטופל');
  await expect(course.getByTestId('resume-notice')).toBeVisible();
  // A resumed course that is not complete stays incomplete; nothing resets it.
  const lms = await lmsLog(page);
  expect(lms.log).not.toContain('cmi.completion_status=incomplete');
  expect(lms.log.filter((l) => l.startsWith('cmi.suspend_data='))).toHaveLength(0); // nothing changed yet
});

test('resumes progress that 0.6.0 saved in cmi.suspend_data, answers of the old S03 exercise included (review of 23.12)', async ({ page }) => {
  const answers = { ...OPENING, ...LEGACY_PRINCIPLE_ANSWERS };
  // Past S03 through the chapter list, so it was never left with "next" and is not listed as completed.
  const state = { role: 'assistant', currentScreenId: 'S04', completed: ['S00', 'S01', 'S10'], answers, visited: [], attempts: [], startedAt: '2026-12-20T08:00:00.000Z', completedAt: null };
  const course = await launch(page, {
    'cmi.entry': 'resume',
    'cmi.completion_status': 'incomplete',
    'cmi.location': 'S04',
    'cmi.suspend_data': JSON.stringify({ v: '0.6.0', state }),
  });
  await expect(course.locator('#main h1')).toHaveText('מסע המטופל');
  await expect(course.getByTestId('resume-notice')).toBeVisible();
  await footerButton(course, 'לנקודות המגע').click();
  await course.getByTestId('stage-prep').click();
  // Saved again as this version, with the old answers kept; nothing was reset.
  await expect.poll(async () => JSON.parse((await lmsLog(page)).values['cmi.suspend_data'] ?? '{}').v).toBe(VERSION);
  const saved = JSON.parse((await lmsLog(page)).values['cmi.suspend_data']!) as { state: { answers: Record<string, string[]>; completed: string[]; visited: string[] } };
  expect(saved.state.answers).toMatchObject(answers);
  expect(saved.state.completed).toEqual(expect.arrayContaining(['S00', 'S01', 'S10', 'S03']));
  expect(saved.state.visited).toContain('S04:prep');
});

test('the exit button and leaving the page suspend the session and terminate it', async ({ page }) => {
  let course = await launch(page, { 'cmi.suspend_data': suspendData({ currentScreenId: 'S03', completed: ['S00', 'S01', 'S10'], answers: OPENING }) });
  await course.getByTestId('lms-exit').click();
  await course.getByTestId('lms-exit-yes').click();
  await expect(course.getByTestId('lms-exited')).toBeVisible();
  let lms = await lmsLog(page);
  expect(lms.commits.at(-1)).toMatchObject({ 'cmi.exit': 'suspend' });
  expect(lms.commits.at(-1)!['cmi.session_time']).toMatch(/^PT\d+H\d+M/);
  expect(lms.log.at(-1)).toBe('Terminate');

  // Closing the LMS frame (pagehide) does the same.
  course = await launch(page, { 'cmi.suspend_data': suspendData({ currentScreenId: 'S03', completed: ['S00', 'S01', 'S10'], answers: OPENING }) });
  await expect(course.locator('#main h1')).toBeVisible();
  await page.evaluate(() => document.getElementById('course')!.remove());
  await expect.poll(async () => (await lmsLog(page)).phase).toBe('ended');
  lms = await lmsLog(page);
  expect(lms.commits.at(-1)).toMatchObject({ 'cmi.exit': 'suspend' });
});

test('a completed course opens for review and writes nothing to the LMS', async ({ page }) => {
  const course = await launch(page, {
    'cmi.completion_status': 'completed',
    'cmi.success_status': 'passed',
    'cmi.suspend_data': suspendData({
      currentScreenId: 'S09',
      completed: ['S00', 'S01', 'S10', 'S03', 'S04', 'S06', 'S08'],
      answers: { ...PRINCIPLES, 'SC-AST-01': ['B'], 'SC-AST-02': ['B'] },
      visited: STATIONS,
      attempts: [{ attemptId: 'a1', attemptNumber: 1, answers: [], score: 100, maxScore: 100, percent: 100, passed: true, criticalMisses: [], completedAt: '2026-12-07T09:00:00.000Z' }],
      completedAt: '2026-12-07T09:00:00.000Z',
    }),
  });
  await expect(course.getByTestId('review-notice')).toBeVisible();
  await expect(course.getByTestId('completion-status')).toHaveAttribute('data-complete', 'true');
  await footerButton(course, 'חזרה').click();
  await expect(course.locator('#main h1')).toHaveText('המבדק המסכם');
  const lms = await lmsLog(page);
  expect(lms.log.filter((l) => l !== 'Initialize')).toEqual([]);
});

/** Screens and steps to check at each LMS window size, seeded through cmi.suspend_data. */
/** A course frame or pop-up: what the checks below need of either. */
type Scope = Pick<FrameLocator, 'getByTestId' | 'locator'>;

const STEPS: Array<[string, Record<string, unknown>, ((c: Scope) => Promise<void>)?]> = [
  ['S00 cover', {}, undefined],
  ['S01', { currentScreenId: 'S01', completed: ['S00'], role: null }],
  ['S10', { currentScreenId: 'S10', completed: ['S00', 'S01'] }],
  ['S10 question', { currentScreenId: 'S10', completed: ['S00', 'S01'], answers: { 'Q-S10-01': ['B'] } }],
  ['S03', { currentScreenId: 'S03', completed: ['S00', 'S01', 'S10'], answers: PRINCIPLES }],
  [
    'S04 station 5',
    { currentScreenId: 'S04', completed: ['S00', 'S01', 'S10', 'S03'], answers: PRINCIPLES, visited: ['S04:prep'] },
    async (c: Scope) => {
      await c.getByTestId('stage-followup').click();
    },
  ],
  ['S06 case', { currentScreenId: 'S06', completed: ['S00', 'S01', 'S10', 'S03', 'S04'], answers: PRINCIPLES, visited: STATIONS }],
  ['S08 intro', { currentScreenId: 'S08', completed: ['S00', 'S01', 'S10', 'S03', 'S04', 'S06'], answers: { ...PRINCIPLES, 'SC-AST-01': ['B'], 'SC-AST-02': ['B'] }, visited: STATIONS }],
];
const SIZES = [
  { width: 1024, height: 768 },
  { width: 1366, height: 768 },
  { width: 360, height: 740 },
];

test('every screen fits one window inside an LMS frame at 1024×768, 1366×768 and 360px', async ({ page }) => {
  test.setTimeout(240_000);
  for (const size of SIZES)
    for (const [name, state, act] of STEPS) {
      const course = await launch(page, name === 'S00 cover' ? {} : { 'cmi.suspend_data': suspendData(state) }, size);
      if (act) await act(course);
      await page.waitForTimeout(350);
      await fitsInside(course, `${size.width}×${size.height} ${name}`);
    }
});

test('in a pop-up the course finds the API on the opener, reports to it and fits the window', async ({ browser }) => {
  test.setTimeout(240_000);
  for (const size of SIZES) {
    const context = await browser.newContext({ viewport: size, locale: 'he-IL' });
    const page = await context.newPage();
    for (const [name, state, act] of STEPS) {
      await page.unroute(`${ORIGIN}/__lms/harness.html`);
      const initial: Record<string, string> = name === 'S00 cover' ? {} : { 'cmi.suspend_data': suspendData(state) };
      await page.route(`${ORIGIN}/__lms/harness.html`, (route) => route.fulfill({ contentType: 'text/html', body: harness(initial, { ...size, popup: true }) }));
      await page.goto(`${ORIGIN}/__lms/harness.html`);
      const [popup] = await Promise.all([page.waitForEvent('popup'), page.click('#open')]);
      await expect(popup.locator('#main')).toBeVisible();
      expect(await popup.evaluate(() => window.innerWidth)).toBe(size.width);
      // The API was found on the opener: the session started there.
      await expect.poll(async () => (await lmsLog(page)).log[0]).toBe('Initialize');
      if (act) await act(popup);
      await popup.waitForTimeout(350);
      await fitsInside(popup, `pop-up ${size.width}×${size.height} ${name}`);
      if (name === 'S01') await expect(popup.getByTestId('course-version')).toHaveText(`גרסה ${VERSION}`);
      await popup.close();
      // Closing the pop-up ends the session as suspended.
      await expect.poll(async () => (await lmsLog(page)).phase).toBe('ended');
    }
    await context.close();
  }
});
