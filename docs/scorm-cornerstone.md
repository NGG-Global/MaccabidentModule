# SCORM 2004 package for Cornerstone OnDemand

One code base, two outputs:

- **The web version** for review (`npm run build:demo`, deployed on Vercel). It behaves as before: progress is kept in
  the browser and nothing is reported anywhere.
- **A SCORM 2004 3rd Edition zip** for Maccabident's Cornerstone OnDemand (`npm run build:scorm`). The same
  course finds the LMS at run time and reports to it.

The only change visible in both is the course version, shown small in the footer corner.

## Building

```bash
npm install
npm run build:scorm        # approved content only  → release/maccabident-good-hands-scorm2004-v<version>.zip
npm run build:scorm:demo   # DRAFT content shown    → release/maccabident-good-hands-scorm2004-v<version>-DRAFT.zip
```

`<version>` is `courseVersion` in `src/content/course.json`. Raise it for every package that goes to Cornerstone.
A learner whose saved progress comes from another version starts again, rather than resuming on screens that changed,
unless `resumesFrom` in `course.json` lists that version as still fitting the screens (0.7.0 lists 0.6.0).

**Approved content only.** `build:scorm` hides every screen whose `approvalStatus` is not `APPROVED`, exactly as
`npm run build` does. Today every screen is DRAFT, so a regular package shows only "pending approval" placeholders;
the script says so when it runs. Use `build:scorm:demo` for a review package; its file name and its manifest
version carry `DRAFT`.

The script (`scripts/build-scorm.mjs`):

1. runs the type check and builds the course into `dist-scorm/` (relative paths, as for the web);
2. removes files the package does not need (`media/README.md`, `robots.txt`);
3. copies the SCORM 2004 3rd Edition schema files to the root (`scorm/schemas/scorm2004-3rd/`, see below);
4. checks every file name (plain ASCII, no spaces, no hidden or system files, no `tincan.xml` or `cmi5.xml`) and
   that no HTML or CSS file loads anything from another address; it stops if any check fails;
5. writes `imsmanifest.xml` and validates it against the schemas with `xmllint` when that is installed (it warns
   when it is not);
6. zips everything with `imsmanifest.xml` at the root and no wrapping folder, into `release/`;
7. stops if the zip is over 2,000,000,000 bytes (Maccabident's Cornerstone limit), warns over 1,500,000,000, and
   prints the size and the number of files. Today: about 58 MB and 132 files (95 course files, 36 schema files and the manifest).

### The manifest

| Item | Value |
|---|---|
| Identifier | `com.nggconsult.maccabident.good-hands`, the same in every version, so Cornerstone can recognise a new version of the same course |
| Version | `version` attribute of `<manifest>`, and LOM `lifeCycle/version` in the metadata |
| Title | `בידיים טובות` (from `course.json`), UTF-8, in the organization, the item and the LOM metadata |
| Content | One SCO, `adlcp:scormType="sco"`, launched at `index.html`; every file of the package listed |
| Sequencing | `completionSetByContent="true"` and `objectiveSetByContent="true"`: completion and success come only from the course |

### Schema files

`scorm/schemas/scorm2004-3rd/` holds the 36 schema files of SCORM 2004 3rd Edition, as Rustici Software
publishes them at scorm.com ("XML Schema Definition Files", `scorm20043rdeditionschemadefinition.zip`,
downloaded 2026-12-07, SHA-256 `2cd9584b7ee43f4163309868bf52cf8053c61f936bdb4c68cf7742c48e4d834c`). The sample
`imsmanifest.xml` of that zip is not included. They are copied to the package root unchanged.

## What the course sends, and when

The course looks for `API_1484_11` on its own window and up to ten parent windows, then on the window that opened
it (a pop-up) and its parents. Without it, the course is the web version: `NoopLms`, progress in `localStorage`.

| When | Calls |
|---|---|
| The course opens | `Initialize`. If the course is not completed: `cmi.completion_status = incomplete`, `cmi.exit = suspend`, `Commit` |
| A new screen, an answer, a step that changes the learning state | `cmi.location` (the screen id, such as `S04`) and `cmi.suspend_data` when they changed, then `Commit` |
| An assessment attempt that does not pass | Nothing beyond the progress above. `completion_status` stays `incomplete`; `success_status` is never set to `failed`; the learner tries again inside the course |
| The attempt that passes (`passThreshold`, 80 in `course.json`) | `cmi.score.min = 0`, `cmi.score.max`, `cmi.score.raw`, `cmi.score.scaled`, `cmi.success_status = passed`, `cmi.completion_status = completed`, `cmi.exit = normal`, `cmi.session_time`, all in one `Commit`, then `Terminate` |
| The learner leaves (the exit button "יציאה", or closing the page: `pagehide`) | `cmi.exit = suspend`, `cmi.session_time`, `Commit`, `Terminate` |
| The course opens already completed, or with `cmi.mode = review` | `Initialize` and, on leaving, `Terminate`. Nothing is written; the course shows "מצב סקירה" |

After the passing attempt the session with the LMS is over. The learner can still move on to the end screen,
which says the course is complete; nothing more is sent.

**Completion rule.** The course is complete only when an assessment attempt passes (`completionRule:
"assessment-passed"` in `course.json`). Viewing every screen is not enough. The same rule sets the course's own
completion date (`state.completedAt`) and the `course_completed` analytics event.

**Failed attempts are not reported** at all, not even their score. If Cornerstone holds a passing score for the
course, an LMS may work out "failed" from any reported score below it; leaving the score out until the pass
avoids that.

**`cmi.suspend_data`** is the JSON the course saves today: `{"v": "<courseVersion>", "state": {…}}` (role,
current screen, answers, journey stations visited, assessment attempts, start and completion dates). It is a few
kilobytes. If it ever exceeds 64,000 characters it is compressed (deflate, then base64, prefixed `z1:`); if even
that is too long, the oldest assessment attempts are left out (the latest is always kept) and a warning is logged.

**Resuming.** Inside an LMS the course resumes from `cmi.suspend_data` only; `localStorage` is not read or
written. Data from another `courseVersion`, or that cannot be read, starts the course again; data from a version listed
in `resumesFrom` (`course.json`) resumes, and is saved again as the current version.

**`cmi.session_time`** is an ISO 8601 duration from `Initialize` to the end of the session, for example
`PT0H12M34.25S`.

**When a call fails** (the API answers `"false"` or throws), the course logs a warning in the console starting
with `[scorm]`, with the LMS's error code and message, and goes on. If `Initialize` itself fails, the course runs
as the web version.

**Analytics** stay inside the page, as on the web. Nothing is sent to any address.

## Running inside Cornerstone

- **Window.** Every screen fits one window without scrolling in a frame and in a pop-up, at 1024×768, 1366×768 and
  360 px wide (`tests/e2e/scorm.spec.ts`), as well as the sizes listed in the README.
- **No network beyond the package.** Fonts, media and code are all inside the zip. The build refuses HTML or CSS
  that refers to another address, and the browser test fails on any request outside the package.
- **To confirm in Cornerstone's test environment** (not verified here):
  - how Cornerstone relaunches a completed course: with `cmi.mode = review`, with `cmi.completion_status =
    completed`, or as a new attempt. The course handles the first two as review; a new attempt starts from the
    beginning, because `cmi.exit = normal` ends the completed attempt;
  - whether Cornerstone sets a passing score for the course, and that it matches 80;
  - whether the course launches in a frame or a pop-up, and that the exit button closes the player as expected
    (in a pop-up the course closes its own window; in a frame Cornerstone's player closes it);
  - that uploading a new version with the same manifest identifier updates the course rather than creating
    another one.

## Before uploading

- [ ] `courseVersion` in `src/content/course.json` raised since the last upload
- [ ] All screens meant for learners are `APPROVED` (or the package is a clearly named `-DRAFT` review package)
- [ ] `npm run typecheck`, `npm run lint`, `npm test` and `npm run e2e` pass
- [ ] `npm run build:scorm` ran without errors; it printed "imsmanifest.xml validates" (install `xmllint` if it
      did not) and the size and number of files
- [ ] The zip is under 2,000,000,000 bytes
- [ ] Opened in Cornerstone's test environment (or SCORM Cloud): the course starts, a screen change and a relaunch
      resume at the same screen, a failed attempt leaves it incomplete, a passed attempt shows completed and passed
      with the score
- [ ] The Remotion company licence is confirmed for production use (see the README)
