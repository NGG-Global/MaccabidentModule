# בידיים טובות — Maccabident onboarding module

Hebrew (RTL) interactive learning experience for new clinic employees.
**This build covers the whole course**, for stakeholder review: the
opening, a scene in two versions for the learner's role (S02 or S10–S12), the
shared core (S03–S04), the role's practice cases (S06), the scored assessment
(S08) and the conclusion (S09). Narration for S09 has not been supplied yet.

**Scope change (feedback meeting, 24.11):** the course covers the service
concept and behaviours only. The section "איך אנחנו לומדים ומשתפרים" (S07:
satisfaction survey, mystery shopper, observations and feedback, traffic light)
was removed from the flow and kept in `archive/` for restoring. Screen ids stay
stable, so the flow goes S06 → S08. The survey is now mentioned once, in journey
station 5, on screen and in its narration.

**Structure by role (3.12):** each role opens with a scene of its own in two
versions, the worse one first: reception with the service representative (S02), the assistant and a
tissue (S10), the dentist and Yossi's question (S11), the hygienist and Yossi's
worry (S12). The shared chapter S05 (a delay in the waiting room) became the
first reception case in S06 and its screen is in `archive/`. Every role sees
eight chapters: opening, role, two experiences, principles, journey, cases,
assessment, conclusion.

All learner-facing text is DRAFT and has not been approved by Maccabident.
The specification is in `docs/good_hands_spec/`; the media verification is in
`docs/media-audit.md`; the S05–S06 narration mapping is in `docs/audio/`; what
is approved, proposed or missing is in `docs/content-coverage.md`.

## What the course covers

| Screen | Steps | Content | Media |
|---|---|---|---|
| S00 Opening | Cover → film | Arrival film, then a narrated title sequence | V01, narration S00, Remotion `opening` |
| S01 Role | — | Four roles, by title (נציג/ת שירות, סייע/ת, רופא/ה, שינן/ית); the choice is saved for later branching. A note says the course is written in the masculine and addresses everyone | Narration S01; its spoken line is shown as it is said, whether captions are on or off |
| S02 Two experiences (reception) | Watch → Question → Explanation | Chapter card, "Meet Yossi", version A then version B (each opened by a short card that names it and labelled while it plays), the question while its narration asks it, then the animated explanation. The explanation is S02's own block and plays `AUDIO-S02-03-REC` (8.12), reduced to what the receptionist does in the clip; S10–S12 keep `AUDIO-S02-03` | V02A, V02B, narration S02 ×3, `chapter`, `meetYossi`, `versionCard`, `compareFeedback` |
| S10 / S11 / S12 Two experiences (assistant / dentist / hygienist) | As S02 | The same pattern in the treatment room, each with Yossi's line on video before the two versions: he asks for a tissue (S10), asks what is about to happen (S11), says the last time was unpleasant (S12). Each has its own question and its own narrated "Meet Yossi"; the question narration is S02's, and the three share one explanation (`AUDIO-S02-03`) | Narration S10–S12, new clips `VID-AST-REQUEST-01`, `VID-AST-COMPARE-A/B-01`, `VID-DEN-COMPARE-A-01`, `VID-HYG-COMPARE-A/B-01`; V06, V07 and `VID-CLN-QUESTION-01` |
| S03 Three principles | — | Introduction and one animation per service principle, with an index to jump between them. A screen to watch: the learner may move on at any time (the matching exercise was removed in the review of 23.12; it is kept in `archive/`) | Narration S03 ×5, `valuesIntro`, `valueSeeing`, `valueAdapting`, `valueAccompanying` |
| S04 Patient journey | Introduction → Touchpoints → Summary | Five touchpoints, three or four key points each, revealed as narrated; all must be explored; narrated chapter closing. The stations of the animated ring are buttons as well: choosing one there opens it in the touchpoints step | Narration S04 ×7, `journey` |
| S06 Role cases | Situation → Decision → Feedback, per case | The cases of the role's track: reception three (the delay in the waiting room, the referral from the doctor, the promise to update), assistants two, dentists and hygienists one (SC-CLN-02). Narrated situation, a clip where one exists, the question as it is asked, each answer's own narrated feedback, a clip of the preferred answer where one exists; retry at any time | Narration S05 ×5 and S06 ×20, V03 (cropped), V04B, V05, V06, `VID-REC-REFERRAL-01`, `VID-REC-CLOSING-01`, `scenarioIntro`, `scenarioFeedback` |
| S08 Assessment | Instructions → Questions → Result | 2 shared + 3 role questions (from the role's question track), 20 points each, pass at 80 (configurable in `course.json`); no feedback until submission; then score, pass/fail, review with explanations, areas to strengthen, retry when failed | `assessmentResult`, narration `AUDIO-S08` (8.12) |
| S09 Conclusion | — | Yossi's farewell, the closing sequence, and the completion status (complete only with a passed assessment) | V04, `closing`, timed to its narration (`AUDIO-S09`, 10.12) |

**Completion rule:** the course is complete when an assessment attempt passes (80, `passThreshold` in `course.json`; `completionRule: "assessment-passed"`). Viewing every screen is not enough. Only then is `course_completed` reported and, inside an LMS, "completed" and "passed" with the score. A failed attempt is not reported to the LMS; the learner tries again inside the course.

**Randomisation:** answers in scenarios, checks and the assessment are shown in a seeded order; option ids stay stable, so feedback and scoring always follow the answer actually chosen. A retry of the assessment reorders its questions and answers.

### Roles and content tracks

The learner chooses one of four roles: `reception`, `assistant`, `dentist`, `hygienist`. Role scenarios and
assessment questions belong to content tracks: `reception`, `assistant`, `clinician`, `dentist`, `hygienist`. A role
is not a track: `src/content/roles.json` says which track each role takes its scenarios (`scenarioTrack`) and its
assessment questions (`questionTrack`) from. Dentists and hygienists share the `clinician` scenarios (SC-CLN-02). In
the assessment each has a track of its own (review of 7.12): a question's `track` can be one track or a list, so
Q-S08-09 and Q-S08-11 (`["dentist", "hygienist"]`) are in both pools, Q-S08-14 is the dentists' own and Q-S08-15 the
hygienists'. Reception and assistants draw 3 of their 4 questions; dentists and hygienists, with 3 each, see all of
them.

The opening scene is chosen by role, not by track, in the flow (`course.json`: `S01` leads to `S02`, `S10`, `S11`
or `S12`), so dentists and hygienists open differently while sharing their cases.

To give hygienists scenarios of their own, edit content only: add `SC-HYG-01.json`, `SC-HYG-02.json` with
`"track": "hygienist"`, list them under `"hygienist"` in `scenarioIds` of `screens/S06.json`, and set
`"scenarioTrack": "hygienist"` for the role in `roles.json`. Start-up validation names a role whose track has no
scenarios on a screen, or too few questions.

The order of answers is shuffled at run time everywhere: by attempt in the scenarios and the assessment, and with a
fixed key in the comparison questions, so the order stays put across retries and reloads. The correct answers are
also spread over A, B and C in the files.

Progress saved before the split, with the role `clinician`, resumes as `dentist` (`migrateSavedState` in
`src/engine/flow.ts`). Analytics events carry the four role ids; `clinician` is no longer accepted.

Saved progress names the content version it was saved with. Progress from another version starts the course again,
unless that version is listed in `resumesFrom` in `course.json`: 0.7.0 resumes progress of 0.6.0, saved when S03 was
an exercise. Its answers ("S03:<action>") are kept and no longer read, and S03, now a screen to watch, counts as passed
for a learner already beyond it (`restore` in `src/engine/flow.ts`). List a version there only when its progress still
fits the screens.

### Layout and navigation

- **One window, no scrolling.** The course is exactly one viewport tall: header, screen, footer. Every screen and step fits without scrolling at 1920×1080, 1366×768, 1280×650, 1024×600, 768×1024, 390×844 and 360×740 (checked by `every screen and step fits the window without scrolling`). If a window is smaller still, or the text is zoomed, the screen area scrolls instead of cutting content off.
- **Steps inside a screen.** Longer screens are split into steps shown in a tracker beside the title. Steps already reached can be revisited from the tracker.
- **One place to continue.** The forward button is always at the bottom left and says where it leads ("לשאלה", "להסבר", "לנקודת המגע הבאה", "לסיכום הפרק", "המשך"). A line beside it says what is needed to continue; when a step is finished the button is highlighted.
- **The media frame** sizes itself to the space left, keeps its aspect ratio, and has a fixed strip underneath for captions and for "segment finished / watch again". Captions are off until the learner turns them on (review of 23.12); then the strip is a row of the page, not a dark band, and the frame keeps its size either way. A segment timeline shows where the learner is in the sequence and lets them jump to a part.

Learner controls: start, continue, back, pause, replay, mute, captions,
transcript (in a dialog) and speed; local save and resume, with a notice on return; restart with confirmation.
Nothing makes a sound before the learner presses Start (or Play after a refresh).

## Run

Requires Node 22.

```bash
npm install
npm run dev          # http://localhost:5173 — DRAFT content visible, console analytics
npm run build:demo   # static build with DRAFT content shown, for the stakeholder demonstration
npm run preview      # serve the last build locally
```

`npm run build` (without `:demo`) hides DRAFT content, as a production build should.

```bash
npm run build:scorm        # SCORM 2004 3rd Edition zip for Cornerstone, approved content only → release/
npm run build:scorm:demo   # the same with DRAFT content shown, named …-DRAFT.zip
```

The SCORM package is built from the same code; how it works and what to check before uploading it are in
[`docs/scorm-cornerstone.md`](docs/scorm-cornerstone.md).
The build is static with relative paths and can be served from any web server or folder.

## Deploying to Vercel

`vercel.json` holds the build settings (`npm run build:demo`, output `dist`, Node 22).
The site sends `noindex` headers and a `robots.txt` that blocks crawlers, but these
do not restrict access. **Turn on Deployment Protection before sharing any link.**

1. In Vercel, import `NGG-Global/MaccabidentModule` under the NGG team. The settings are read from `vercel.json`.
2. Before the first share, open Project Settings → Deployment Protection and enable protection for all deployments (Vercel Authentication, or a password if the plan includes it). Check which options the plan includes.
3. Give access only to NGG team members and the stakeholders cleared to see draft Maccabident content.
4. Use the production deployment for the demonstration; each push to a branch gets its own preview link for review.

## Checks

```bash
npm run typecheck
npm run lint
npm test             # unit tests (Vitest)
npm run e2e          # browser tests (Playwright; desktop and 360px), including the SCORM package in a mock LMS
```

`npm run e2e` needs Chromium for Playwright (`npx playwright install chromium`). It builds the SCORM demo package
into `dist-scorm/` before the SCORM tests (`tests/e2e/scorm.spec.ts`).

## Architecture

| Layer | Location | Notes |
|---|---|---|
| Content | `src/content/` | JSON validated with Zod at start-up: screens, timed sequences, questions, captions, media manifest |
| Media | `public/media/`, `src/content/media-manifest.json` | Stable ids, measured durations, source and verification per asset |
| Interaction logic | `src/engine/flow.ts` | Pure reducer: navigation graph, completion rules, skip prevention, resume validation |
| Playback | `src/stage/` | One active media beat at a time; narration drives its composition frame by frame |
| Presentation | `src/screens/`, `src/components/`, `src/remotion/` | React + Tailwind + Motion; Remotion compositions in `@remotion/player`. Screens set the footer's behaviour per step through `useScreenNav` (`src/components/ScreenNav.tsx`) |
| Assessment | `src/engine/assessment.ts`, `src/engine/scoring.ts` | Seeded draw of shared questions and the questions of the role's track (`roles.json`), option order, scoring against `course.json` |
| LMS seam | `src/lms/adapter.ts`, `src/lms/scorm.ts` | `setProgress` (location + versioned suspend data), `setScore`, `setCompleted`, `terminate`. Without an LMS the default does nothing, so the course stays a plain static site. Inside an LMS, `ScormLms` reports to SCORM 2004 (`API_1484_11`) and the progress comes from `cmi.suspend_data` instead of `localStorage` (`docs/scorm-cornerstone.md`) |
| Analytics | `src/analytics/` | Typed, validated, local only (memory buffer, console in development) |

Narration timing: every animated line has an `at` time in seconds taken from
word timings of the actual narration, so animation follows the voice and never
cuts it off. Compositions render 16:9 on wide screens and 4:5 on phones.

Video tooling: `video-tools/name-tag/` adds the receptionist's name badge to the reception clips (tracking with
OpenCV, render with Remotion through `scripts/render-name-tag.mjs`). It is not part of the app or the build; see its README.

## Analytics

Events: `course_started`, `screen_viewed`, `narration_started`,
`narration_completed`, `video_started`, `video_completed`,
`question_answered` (with `mode`: practice or assessment), `journey_stage_viewed`,
`role_selected`, `assessment_started`, `assessment_completed` and
`course_completed` (only when the completion rule is met). They are validated against strict schemas and kept in
the page only; in development they are also printed to the console and exposed
as `window.__goodHandsEvents`. Nothing is transmitted and no personal or medical
data is collected. To connect a destination later, implement
`AnalyticsAdapter` in `src/analytics/adapter.ts`.

## Known limits

- **Remotion licence.** Remotion requires a paid company licence for companies above a small size (see remotion.dev/license). This must be confirmed before production use; the prototype does not set `acknowledgeRemotionLicense`.
- Review of 23.12: the cover says "חוויית המטופל נבנית בכל רגע של המפגש איתנו" and how long the course takes; S03 is a screen to watch (its exercise and the two recordings of the exercise, `AUDIO-S03-EX-01` and `AUDIO-S03-FB-01`, are archived); captions are off by default (the preference key moved to `good-hands:media-prefs:v2`, so an earlier "on" does not carry over, while mute and speed do); a short card names each version of the comparisons; in the opening the four moments line up. The review itself changed no recording, clip or caption; the gloves the client asked for in `VID-CLN-EXPLAIN-01` came the same day with a gloved version of the clip (below). Open, in `docs/narration-changes.md`: the change of setting in `VID-CLN-QUESTION-01` and the pronunciation of "הסבר".
- Narration of 10.12: twenty-six recordings, two of them new, the conclusion (`AUDIO-S09`, which the closing sequence now follows) and the start of the S03 exercise (`AUDIO-S03-EX-01`, archived with the exercise on 23.12). Each was checked word for word by local speech-to-text; captions are that transcription split at the pauses, and the timed lines follow it. One phrase in `AUDIO-S06-REC2-01` ("אם מתפנה תור") should be checked by listening. Not in the delivery: `AUDIO-S05-02`, still in the singular, and `AUDIO-S06-AST1-01`, which says "פונה אליה" where the screen says "פונה אליכם" (`docs/narration-changes.md`).
- Review of 10.12: the learner is addressed in the masculine plural (it was the singular from 2.12), the assessment is called "מבדק" (it was "אתגר"), and "דלפק" is no longer used: the patient comes to the service representative. The screen was changed first; the recordings followed on the same day (above). The clips to replace, and the two recordings not yet re-recorded, are listed under Open in `docs/narration-changes.md`. Station 4 of the journey has one extra point for hygienists (`rolePoints`, untimed). The note that the assessment questions await approval is shown only where draft content is allowed. In the assessment, the correct answers of Q-S08-01 and Q-S08-05 are now the longest, as the review words them; kept as written and raised with the reviewers.
- Clinicians in gloves (10.12): the assistant's versions A and B, the dentist's version A and the hygienist's version A were replaced by versions with gloves (same sound, so the captions are unchanged). On 20.12 `VID-AST-REQUEST-01` was replaced by a gloved version as well (same sound; its caption moves by 0.04 s). In `VID-HYG-COMPARE-B-01` the hygienist's hand appeared bare from about 3 to 6 s; since 20.12 a closer shot keeps it out of frame (same sound and captions). On 23.12 `VID-CLN-EXPLAIN-01` (the dentist with a tablet), kept without gloves by decision of 10.12, was replaced at the client's request by a gloved version (same sound; its caption ends 0.04 s later), so no clinician is seen with bare hands (`docs/narration-changes.md`).
- Review of 7.12: chapters are no longer numbered; the "טעון אישור" badge and the note under the transcript are not shown to learners in any build (the approval status stays in the content and `VITE_ALLOW_DRAFT` still decides whether drafts are shown); caption cues carry no closing full stop; wording was updated in S03, S04 and S06. The re-recorded narration arrived on 8.12 (ten recordings, including `AUDIO-S02-03-REC` and `AUDIO-S08`); captions and on-screen timings follow it (`docs/narration-changes.md`, Resolved).
- Review of 2.12: the on-screen wording was updated (service "principles" instead of "values", the learner addressed in the masculine singular, replaced by the plural on 10.12, new points in journey stations 1, 2 and 5, no closing full stops). The recordings and their captions still carry the earlier wording until they are re-recorded; each one is listed with its new script in `docs/narration-changes.md`.
- Review of 30.11: the corrected narration and clips are in place. One item remains: the receptionist stands in the S02 comparison clips and should be seated (`docs/narration-changes.md`).
- The 11 assessment questions were written for the build (`proposed: true`) and need SME approval. See `docs/content-coverage.md`.
- V03's burned-in subtitle is cropped out of the web copy; a clean regeneration is preferable. The clinic logo in the videos is AI-generated and needs Maccabident's confirmation. See `docs/media-audit.md`.
- Captions are a hand-corrected machine transcription pending comparison with the approved scripts.
- In the web version, progress and the learner id are stored in this browser only; they are not an organisational record. Inside an LMS the progress and the result are kept by the LMS.
- In development, React StrictMode makes the Remotion Player log `Cannot suspend a closed AudioContext`; this does not occur in the production build.
- An assessment in progress is not saved; after a refresh it starts again. Submitted attempts are saved.
- Not verified here: testing with a real screen reader, measured completion time with learners, and the SCORM package inside Cornerstone itself (it was tested against a mock SCORM 2004 API; see the checklist in `docs/scorm-cornerstone.md`).
