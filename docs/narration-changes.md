# Narration and clip changes awaiting new media

The on-screen text and the recorded media must say the same thing. Where they differ, the difference is listed
here until new media replaces the old.

## Open

**Opening scenes by role (3.12).** The assistant's version A still needs a clean clip.

| Media | Where | Now | Should be |
|---|---|---|---|
| `VID-AST-COMPARE-A-01` | S10, version A | The upload has a burned-in subtitle with misspelt Hebrew ("אתה לל לקחת") from 1.3 to 3.2 s; the web copy is cropped from the top centre to hide it | A clean regeneration without burned-in text, same dialogue: "כן, יש שם טישו, אתה יכול לקחת." |

**Other open items.**

| Media | Where | Now | Should be |
|---|---|---|---|
| `VID-COMPARE-A-01`, `VID-COMPARE-B-01` | S02, the two versions | The receptionist is standing; Yossi says "יש לי תור לעשר" | The receptionist seated (review of 30.11). Yossi's line could match the arrival film ("יש לי תור לשעה עשר") |
| `AUDIO-S04-05` | S04, station 5 | The new recording no longer says "יצירת קשר לאחר טיפול מורכב"; the on-screen point still shows it, with "בהתאם לתפקיד ולנהלים" | Either drop the point or add the phrase back to the narration: to decide with Maccabident |
| All recordings and clips of 2.12 | | Captions are the scripts, timed to the pauses (`script-aligned`) | A word-for-word check by local speech-to-text, which was not available on 2.12 |

**Review of 7.12: on-screen text changed, narration still to be re-recorded.** The text on screen was updated; the
recordings and their captions still carry the earlier wording.

| Media | Where | Now | Should be |
|---|---|---|---|
| `AUDIO-S03-04` | S03, principle 3 ("מלווים אותך לאורך הדרך"), first step | The recording says "לכן, חשוב שלא נשאיר את המטופל עם סימני שאלה"; the screen shows "מבררים אם יש צורך נוסף" | A sentence that says what the screen shows, about checking whether there is a further need. Wording to be approved |
| `AUDIO-S04-01` | S04, station 1, first point | The recording says "דלפק וחדר מסודרים"; the screen shows "סביבת עבודה מסודרת" | "סביבת עבודה מסודרת" |
| `AUDIO-S04-02` | S04, station 2, summary line | The recording says "כאן נוצר הרושם האישי הראשון"; the screen shows "כאן נבנה הקשר עם המטופל" | "כאן נבנה הקשר עם המטופל" |
| `AUDIO-S04-04` | S04, station 4, third point | The recording says "ולוודא שהמטופל יודע מה מצופה ממנו"; the screen shows "וידוא שהמטופל יודע מה עליו לעשות בהמשך" | "ולוודא שהמטופל יודע מה עליו לעשות בהמשך" |
| `AUDIO-S04-05` | S04, station 5 | The recording says "כך גם במעקב אחר המשך סדרת טיפולים או בבירור לגבי תור שלא התקיים, בהתאם לתפקיד ולנהלים"; the two points "מעקב אחר המשך סדרת טיפולים" and "בירור לגבי תור שלא התקיים" were removed from the screen, so from 20.5 to 25.9 s the narration has no point beside it | The sentence without the two examples. To be settled together with the row on "יצירת קשר לאחר טיפול מורכב" above, since "בהתאם לתפקיד ולנהלים" closes the same sentence |
| `AUDIO-S02-03-REC` (new recording) | S02, the explanation after the question | S02 plays `AUDIO-S02-03`, the explanation it shares with S10–S12. It speaks of "מקשיבים ומסבירים מה עומד לקרות", and the screen shows "קשר אישי", "הקשבה", "הסבר מה עומד לקרות". In `VID-COMPARE-B-01` the receptionist says only "בוקר טוב, ברוך הבא. בוא נבדוק יחד": no name, no self-introduction, no explanation of the next step | The script below. S10–S12 keep `AUDIO-S02-03` |

**`AUDIO-S02-03-REC`, script for recording** (decided in the review of 7.12: the content of S02 is reduced to what
the clip shows):

> בשתי הגרסאות יוסי הגיע לאותה מרפאה, לאותו תור ולאותו טיפול, אבל חוויית השירות שלו הייתה שונה. כשאנחנו עוצרים, מקבלים את המטופל בקשר עין, בחיוך ובברכה, ולוקחים על עצמנו את הבירור, אנחנו עוזרים לו להרגיש שרואים אותו. וזה בדיוק המקום שבו תפיסת השירות שלנו מתחילה לקבל משמעות

When the recording arrives, in `src/content/screens/S02.json`, sequence `feedback`:

1. Point the narration at `AUDIO-S02-03-REC` (already in the manifest as not supplied: set it to ready with its
   file, measured duration and captions).
2. Replace the three `practices` of the `compareFeedback` composition with "קשר עין וחיוך", "ברכה אישית",
   "לוקחים את הבירור", and re-time every `at` in the block to the new recording.
3. Leave S10, S11 and S12 as they are. Until then S02 keeps the current recording and the current visual, so that
   what is heard and what is shown do not contradict each other.

The question of S02 (`Q-S02-01`) spoke of "הקשבה" and "הסבר מה עומד לקרות" in its feedback. It was replaced in the
questions round of the review of 7.12 (below) and now matches what the clip shows.

**Review of 7.12, questions and exercises: on-screen text changed, narration still to be re-recorded.**

| Media | Where | Now | Should be |
|---|---|---|---|
| `AUDIO-S02-02` (low priority) | S02, S10, S11, S12, the question | The recording asks "מה היה ההבדל המשמעותי ביותר ביניהן?"; the question on screen is now worded for each role, e.g. in S02 "מה עשתה הנציגה בגרסה ב' שגרם ליוסי לחוויה אחרת?" | Can stay: the recording asks the general question and the screen narrows it. If re-recorded, one recording per role that reads the question on screen |
| `AUDIO-S06-REC1-FB-B` | S06, SC-REC-01, feedback for answer B | The recording says "נכנסים לתיק, מציגים ליוסי את המלצות הרופא ומתאמים איתו את ההמשך"; the text on screen adds "ומראים שאפשר להמשיך גם באפליקציה". No timed point was added to the visual | "...ומתאמים איתו את ההמשך, ומראים לו שאפשר להמשיך גם באפליקציה" |
| `AUDIO-S05-FB-B` | S06, SC-COM-01, feedback for answer B | The recording says "אנחנו מכירים בהמתנה של יוסי, מציעים פעולה ממשית ולא מבטיחים משהו שאנחנו לא יודעים"; the text on screen adds "עדיף לעדכן אותו על העיכוב ביוזמה, לפני שהוא נאלץ לגשת ולשאול" | A sentence after "...שאנחנו לא יודעים": "ועדיף לעדכן אותו על העיכוב ביוזמה, לפני שהוא נאלץ לגשת ולשאול" |

The preferred answer of SC-REC-01 now ends with "את התורים תוכל לראות גם באפליקציה". The clip `VID-REC-CLOSING-01`
that follows the feedback illustrates the answer and does not include this sentence; it was not changed.

## Resolved

**3.12, "Meet Yossi" in the opening scenes by role.** `AUDIO-S10-01` (assistant), `AUDIO-S11-01` (dentist) and
`AUDIO-S12-01` (hygienist) were recorded from the scripts and checked word for word by local speech-to-text (a
Hebrew Whisper model). Captions are that transcription; the on-screen lines of each intro are timed to its words, and
the intros are now narration beats, as in S02.

**2.12, narration of the rewritten reception cases.** The eight recordings of SC-REC-01 and SC-REC-02
(`AUDIO-S06-REC1-01`, `-FB-A`, `-FB-B`, `-FB-C`, `AUDIO-S06-REC2-01`, `-FB-A`, `-FB-B`, `-FB-C`) were replaced.
They were identified by the order in which they were generated and checked by length and pauses against the
scripts (speech-to-text was not available). Captions are `script-aligned`; the on-screen timings of both cases
follow them.

**2.12, re-recorded narration (review of 2.12).** Fifteen recordings replaced: `AUDIO-S00-01`, `AUDIO-S01-01`,
`AUDIO-S02-01`, `AUDIO-S02-02`, `AUDIO-S03-01`, `AUDIO-S03-FB-01`, `AUDIO-S04-00`, `AUDIO-S04-01`, `AUDIO-S04-02`,
`AUDIO-S04-05`, `AUDIO-S05-01`, `AUDIO-S05-02`, `AUDIO-S05-FB-B`, `AUDIO-S06-AST2-01`, `AUDIO-S06-CLN2-FB-B`.
Speech-to-text could not run in this session, so each file was identified by comparing its sound with the recording
it replaces and by its place in the delivered order (md1–md16; md12 and md14 are two takes of `AUDIO-S05-FB-B`, and
md12 was chosen). Captions (`script-aligned`) carry the scripts the recordings were made from, timed to the pauses
in the audio; the on-screen `at` timings follow them. The scripts are the versions sent for recording, which differ
in a few words from the earlier "Should be" column: "אתה זה שמקבל את ההחלטות" (S00), "עכשיו תחשוב רגע:" (S02),
"בחר תחנה במעגל" (S04 introduction), "מערכות שפועלות ומערכת ניהול תורים מוכנה" (station 1), a longer station 5
about keeping promises; and S00 keeps "בדקות הקרובות נכיר את תפיסת השירות של מכבידנט".

**2.12, clips for SC-REC-01.** `VID-REC-REFERRAL-01` (new: Yossi comes to the desk after a referral) replaces
`VID-REC-DOCS-01`, which is archived; `VID-REC-CLOSING-01` was replaced (the seated receptionist opens his file and
presents the recommendation). Identified by visual review; the dialogue was not checked by speech-to-text.

**30.11, re-recorded narration.** Six recordings were replaced, identified and checked word for word by local
speech-to-text. Captions were regenerated from the new word timings and the on-screen text was re-timed to them.

| Recording | Where | Change |
|---|---|---|
| `AUDIO-S03-01` | S03, values introduction | "בא לידי ביטוי" instead of "מתבטא" |
| `AUDIO-S03-02` | S03, "רואים אותך" | New definition of the value, including "חמלה" |
| `AUDIO-S04-03` | S04, station 3 | "התחנה השלישית" instead of "השישית"; "אמפתיה וחמלה" |
| `AUDIO-S04-05` | S04, station 5 | Adds the sentence about the satisfaction survey |
| `AUDIO-S04-06` | S04, chapter closing | "מתוך היום-יום במרפאה" |
| `AUDIO-S05-FB-A` | S05, feedback for answer A | "להכיר בתחושה שלו" instead of "להכיר בתסכול שלו" |

**30.11, replaced clips.** `VID-INTRO-01` ("יש לי תור לשעה עשר, לאן אני צריך לגשת?"), `VID-CARE-01` (follows the
reworded preferred answer), `VID-REC-CLOSING-01` (regenerated) and two new clips of Yossi asking the case question:
`VID-REC-DOCS-01` (SC-REC-01) and `VID-CLN-QUESTION-01` (SC-CLN-01).

## After replacing a file

Update its measured duration and source in `src/content/media-manifest.json`, regenerate its captions in
`src/content/captions.json` from word timings, and re-time the on-screen lines that follow it (`at` values in the
screen or scenario file).

Caption cues carry no full stop at their end, like every other text the learner sees (review of 7.12). Full stops
between sentences inside one cue stay. The transcript panel joins the cues of a recording into a paragraph and puts
a full stop between a cue that ends on a word and the next one; a cue that stops in the middle of a sentence is
marked `"runsOn": true` so that no full stop is added after it.
