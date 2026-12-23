# Archive

Content and media taken out of the course but kept so they can be restored.
Nothing in this folder is imported by the app or copied into the build (`dist/`),
so it does not enter the deployed site or a packaged zip.

## Contents

| Path | What it is | Why it is here |
|---|---|---|
| `content/screens/S07.json` | Screen S07 "איך אנחנו לומדים ומשתפרים": chapter card, measurement explainer (satisfaction survey, mystery shopper, observations and feedback, traffic light, improvement loop) | Removed at the client's request (feedback meeting, 24.11): the course covers the service concept and behaviours only |
| `content/questions/Q-S07-01.json` | Knowledge check: purpose of the satisfaction survey | Part of S07 |
| `content/questions/Q-S07-02.json` | Knowledge check: the traffic light | Part of S07 |
| `content/screens/S05.json` | Screen S05, the shared chapter "מתרגלים שירות" with the delay case SC-COM-01 | Removed on 2026-12-03 when each role got its own opening scene: the delay case moved to the reception cases in S06 |
| `content/scenarios/SC-CLN-01.json` | Clinician case 1, "הסבר לפני טיפול" | Its situation and its preferred answer became the dentist's opening scene (S11), 2026-12-03 |
| `media/AUDIO-S06-CLN1-01.mp3`, `media/AUDIO-S06-CLN1-FB-A.mp3`, `-FB-B.mp3`, `-FB-C.mp3` | The situation and feedback narration of SC-CLN-01 | Part of SC-CLN-01. Its two clips (`VID-CLN-QUESTION-01`, `VID-CLN-EXPLAIN-01`) stay in use in S11 |
| `content/questions/Q-S08-10.json` | Assessment question for clinicians: opening the meeting (introducing yourself, using the patient's name) | Taken out of the pool in the review of 7.12: it overlaps the chapter "מסע המטופל" (S04, station 2) |
| `content/screens/S03-exercise.json` | The S03 principles exercise: six actions to match to the three principles, its prompt and instruction, the two sequences that played its introduction and its summary, and the screen's earlier learning objective and completion rule | Removed at the client's request (review of 23.12): S03 now presents the three principles only, as a view screen. The code that ran the exercise was removed too; it is in the Git history (commit 5afcfd7, `src/screens/ValuesScreen.tsx`) |
| `media/AUDIO-S03-EX-01.mp3`, `media/AUDIO-S03-FB-01.mp3` | The introduction and the summary of the S03 exercise | Part of the S03 exercise. Their captions are kept in `captions.json` |
| `media/STILL-CORRIDOR-01.jpg` | Still from the first V05 (Yossi in a different outfit) | Not used by any screen. V05 itself was regenerated and restored to the course (SC-AST-01) on 2026-11-25. |
| `media/originals/VID-COMPARE-A-01.mp4`, `VID-COMPARE-B-01`, `VID-CARE-01`, `VID-REC-CLOSING-01`, `VID-REC-REFERRAL-01`, `VID-SERVICE-01` (each with its `POSTER-` image) | The six reception clips as published before 2026-12-08, without the name badge | The badge was added in post-production on 2026-12-08 (`docs/media-audit.md`, item 18). These files are the input for re-rendering (`video-tools/name-tag/README.md`) |

The code that rendered S07 is kept in place and still compiles: `src/screens/MeasurementScreen.tsx`
and the `measurement` composition in `src/remotion/compositions/Course.tsx`. No screen uses them.

## Restoring

- **S07:** move `content/screens/S07.json` back to `src/content/screens/` and the two question files to
  `src/content/questions/`; in `src/content/course.json` set the transitions back to `"S06": "S07"` and
  `"S07": "S08"`; restore the assessment's chapter number (`S08.json`: eyebrow "פרק 7", chapter card "07");
  raise `courseVersion`.
- **S05:** move `content/screens/S05.json` back; in `course.json` set `"S04": "S05"` and `"S05": "S06"`; take
  `SC-COM-01` out of the reception list in `S06.json` and set its `track` back to `"common"` and its case label to
  "מקרה משותף"; renumber S06 and S08 (chapters 5 and 6).
- **SC-CLN-01:** move the scenario back to `src/content/scenarios/` and its four recordings to `public/media/` (status
  `"ready"`), and list it under `"clinician"` in `S06.json`.
- **Q-S08-10:** move it back to `src/content/questions/` and add its id to `questionIds` in `S08.json`. Its `track` is
  still `"clinician"`, which no role draws its questions from since the review of 7.12: set it to `["dentist", "hygienist"]`.
- **A clip without the name badge:** copy it and its poster from `media/originals/` back to `public/media/`
  (same file names). The manifest entry stays as it is; remove the badge sentences from its notes.
- **The S03 exercise:** restore `ValuesScreen.tsx`, the `valuesMatch` interaction (`schema.ts`, `loader.ts`, `flow.ts`, `ScreenRenderer.tsx`) and the strings of `ui.values` and `ui.nav` from commit 5afcfd7; put the archived sequences and interaction back into `S03.json`, with its `interactionType`, `completion` and `learningObjective`; move the two recordings back (status `"ready"`); raise `courseVersion`.
- **A media file:** move it back to `public/media/` and set its manifest entry's `status` to `"ready"`.
  Content validation refuses any screen that refers to an archived file, so nothing can use one by mistake.
