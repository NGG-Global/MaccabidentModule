// Interim font until the licensed Ploni files arrive: Assistant (SIL OFL 1.1), the closest open-licence match. See docs/brand.md.
import '@fontsource-variable/assistant';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, flow } from './App';
import { CompositeAdapter, ConsoleAdapter, MemoryAdapter, type AnalyticsAdapter } from './analytics/adapter';
import { getAnonymousLearnerId, newSessionId } from './analytics/identity';
import { createTracker } from './analytics/tracker';
import { env } from './config/env';
import { content } from './content';
import { createLmsProgressStore, createLocalProgressStore } from './engine/progress';
import { NoopLms } from './lms/adapter';
import { ScormLms, findScormApi } from './lms/scorm';
import './styles/index.css';

const { courseId, courseVersion, resumesFrom } = content.course;

// Inside an LMS (SCORM 2004 API found on a parent or opener window) the LMS keeps the progress and receives the
// result. Without one, the course is the plain static site it always was: progress in this browser, nothing reported.
const api = findScormApi(window);
const scorm = api ? ScormLms.connect(api) : null;
const lms = scorm ?? new NoopLms();
const store = scorm
  ? createLmsProgressStore({ courseVersion, resumesFrom, restore: flow.restore, resumeData: scorm.resumeData })
  : createLocalProgressStore({ courseId, courseVersion, resumesFrom, restore: flow.restore });
if (scorm) window.addEventListener('pagehide', () => scorm.terminate());

// Local-only analytics: events stay in this page (and the console in development). Nothing is transmitted.
const memory = new MemoryAdapter();
const adapters: AnalyticsAdapter[] = [memory];
if (env.analyticsAdapter === 'console') adapters.push(new ConsoleAdapter());
if (env.isDev) (window as unknown as { __goodHandsEvents: unknown }).__goodHandsEvents = memory.events;

const tracker = createTracker({
  adapter: new CompositeAdapter(adapters),
  courseId,
  courseVersion,
  sessionId: newSessionId(),
  anonymousLearnerId: getAnonymousLearnerId(),
  onProblem: (eventName, problems) => {
    if (env.isDev) console.warn(`[analytics] dropped ${eventName}:`, problems);
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App store={store} tracker={tracker} lms={lms} />
  </StrictMode>,
);
