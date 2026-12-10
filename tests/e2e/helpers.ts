import fs from 'node:fs';
import path from 'node:path';
import { expect, type FrameLocator, type Page } from '@playwright/test';

/** The content version saved with progress and sent with every event. */
export const COURSE_VERSION = (JSON.parse(fs.readFileSync(path.join('src/content', 'course.json'), 'utf8')) as { courseVersion: string }).courseVersion;

export interface TrackedEvent {
  eventName: string;
  eventId: string;
  timestamp: string;
  role: string | null;
  screenId: string;
  courseVersion: string;
  schemaVersion: string;
  payload: Record<string, unknown>;
}

interface StageStatus {
  key: string | null;
  index: number;
  status: string;
  beat?: string;
  started?: boolean;
}

/** Collects analytics events (console adapter, dev only) and schema rejections. */
export function collectEvents(page: Page) {
  const events: TrackedEvent[] = [];
  const dropped: string[] = [];
  page.on('console', (message) => {
    const text = message.text();
    if (text.startsWith('[analytics] dropped')) dropped.push(text);
    else if (text.startsWith('[analytics] {')) events.push(JSON.parse(text.slice('[analytics] '.length)) as TrackedEvent);
  });
  return { events, dropped, names: () => events.map((e) => e.eventName) };
}

/** Counts every attempt to play media, to prove nothing sounds before a gesture. */
export const countPlayCalls = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { __playCalls: number };
    w.__playCalls = 0;
    const original = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      w.__playCalls += 1;
      return original.apply(this, args);
    };
  });
export const playCalls = (page: Page) => page.evaluate(() => (window as unknown as { __playCalls: number }).__playCalls);

export const stageStatus = (page: Page) =>
  page.evaluate(() => (window as unknown as { __goodHandsStage?: { status(): StageStatus } }).__goodHandsStage?.status() ?? null);

export async function waitForStage(page: Page, predicate: (s: StageStatus) => boolean, timeout = 15_000) {
  await expect.poll(async () => {
    const s = await stageStatus(page);
    return s ? predicate(s) : false;
  }, { timeout }).toBe(true);
}

/** Jumps the active beat to its end (dev-only seam), so long narration does not slow the suite. */
export async function finishBeat(page: Page) {
  // Only an active (started) beat can be finished; wait for its media to be running first.
  await waitForStage(page, (s) => Boolean(s.started) || s.status === 'ended');
  await page.evaluate(() => (window as unknown as { __goodHandsStage: { finish(): void } }).__goodHandsStage.finish());
}

/** Fast-forwards the current sequence until it ends. */
export async function finishSequence(page: Page) {
  for (let i = 0; i < 12; i++) {
    const s = await stageStatus(page);
    if (!s || s.status === 'ended') return;
    if (s.status === 'ready' || s.status === 'paused') {
      await page.getByTestId('stage-toggle').click();
    }
    await waitForStage(page, (x) => x.status === 'playing' || x.status === 'ended');
    const before = await stageStatus(page);
    if (before?.status === 'ended') return;
    await finishBeat(page);
    await waitForStage(page, (x) => x.index !== before!.index || x.status === 'ended' || x.key !== before!.key);
  }
}

export const next = (page: Page) => page.getByRole('button', { name: 'המשך', exact: true });
/** The footer's forward button, whatever it says on this step. */
export const forward = (page: Page, name: string) => page.locator('footer').getByRole('button', { name, exact: true });
export const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });

export async function expectNoBrokenLayout(page: Page) {
  const { overflow, brokenImages } = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    brokenImages: Array.from(document.images).filter((img) => img.complete && img.naturalWidth === 0).length,
  }));
  expect(overflow, 'no horizontal scrolling').toBeLessThanOrEqual(0);
  expect(brokenImages, 'no broken images').toBe(0);
}

/** The course is one window tall: neither the page nor the screen area scrolls. */
export async function expectFitsWindow(page: Page, where: string) {
  const m = await page.evaluate(() => {
    const main = document.getElementById('main')!;
    return {
      page: document.documentElement.scrollHeight - window.innerHeight,
      main: main.scrollHeight - main.clientHeight,
    };
  });
  expect(m.page, `${where}: the page does not scroll`).toBeLessThanOrEqual(0);
  expect(m.main, `${where}: the screen fits without scrolling`).toBeLessThanOrEqual(1);
}

/** Seeds saved progress so a test can start on a later screen. */
export async function seedProgress(page: Page, state: Record<string, unknown>) {
  await page.goto('/');
  await page.evaluate(
    ({ s, version }) => {
      localStorage.setItem(
        'good-hands:progress:v1',
        JSON.stringify({
          courseId: 'good-hands',
          courseVersion: version,
          state: { role: 'assistant', completed: [], answers: {}, visited: [], attempts: [], startedAt: '2026-11-11T08:00:00.000Z', completedAt: null, ...s },
        }),
      );
    },
    { s: state, version: COURSE_VERSION },
  );
  await page.reload();
}

const readContent = <T,>(file: string): T => JSON.parse(fs.readFileSync(path.join('src/content', file), 'utf8')) as T;

/** The id of a question's correct option, as the content file has it. */
export const correctOf = (questionId: string) =>
  readContent<{ options: { id: string; correct: boolean }[] }>(`questions/${questionId}.json`).options.find((o) => o.correct)!.id;

/** The actions of the principles exercise (S03) and the principle each belongs to, as the content file has them. */
export const PRINCIPLE_ITEMS = readContent<{ interaction: { items: { id: string; valueId: string }[] } }>('screens/S03.json').interaction.items;
const PRINCIPLE_NAMES = Object.fromEntries(readContent<{ values: { id: string; name: string }[] }>('values.json').values.map((v) => [v.id, v.name]));
export const principleName = (valueId: string) => PRINCIPLE_NAMES[valueId]!;

/** Opens an action of the S03 exercise where the phone layout shows it collapsed (one action is open at a time). */
export async function openAction(scope: Page | FrameLocator, id: string) {
  const toggle = scope.getByTestId(`match-${id}`).locator('button[aria-expanded="false"]');
  if (await toggle.count()) await toggle.click();
}

/** Matches every action of the S03 exercise to its principle. */
export async function matchAllPrinciples(scope: Page | FrameLocator) {
  for (const item of PRINCIPLE_ITEMS) {
    const row = scope.getByTestId(`match-${item.id}`);
    if ((await row.getAttribute('data-matched')) === 'true') continue;
    await openAction(scope, item.id);
    await row.getByRole('button', { name: principleName(item.valueId) }).click();
  }
}

/** Answers for the opening scene of every role (S02, S10–S12), so a seed is valid whatever the role. */
export const DONE_OPENING = Object.fromEntries(['Q-S02-01', 'Q-S10-01', 'Q-S11-01', 'Q-S12-01'].map((id) => [id, [correctOf(id)]]));

export const DONE_S03 = {
  ...DONE_OPENING,
  ...Object.fromEntries(PRINCIPLE_ITEMS.map((item) => [`S03:${item.id}`, [item.valueId]])),
};

export const DONE_S04 = {
  completed: ['S00', 'S01', 'S02', 'S03', 'S04'],
  answers: DONE_S03,
  visited: ['S04:prep', 'S04:contact', 'S04:communication', 'S04:closing', 'S04:followup'],
};

/** The footer's forward button (its label names the destination). */
export const footerForward = (page: Page) => page.locator('footer button').last();
