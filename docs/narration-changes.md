# Narration and clip changes awaiting new media

The on-screen text and the recorded media must say the same thing. Where they differ, the difference is listed
here until new media replaces the old.

## Open

**Opening scenes by role (3.12).** The scenes of the assistant (S10), the dentist (S11) and the hygienist (S12)
open with "Meet Yossi" on screen without narration. The question and the explanation use the S02 recordings, which
fit every role. Until the three recordings arrive, each intro is a silent composition beat (12.5 s); once one
arrives, make it a narration beat with that audio id, as in S02, and time its lines to the words.

| Media | Where | Now | Should be |
|---|---|---|---|
| `AUDIO-S10-01` (new) | S10, assistant, "Meet Yossi" | On screen only | "הכר את יוסי. הוא כבר יושב בכיסא הטיפולים, והסייעת מכינה את הכלים. יוסי מבקש טישו. בוא נראה שתי דרכים שבהן הרגע הזה יכול להתנהל. שים לב לא רק למה שאומרים לו, אלא גם למה שהוא עשוי להרגיש." |
| `AUDIO-S11-01` (new) | S11, dentist, "Meet Yossi" | On screen only | "הכר את יוסי. הוא יושב בכיסא הטיפולים, והטיפול עוד לא התחיל. יש לו שאלה לרופא. בוא נראה שתי דרכים שבהן הרופא יכול לענות. שים לב לא רק למה שאומרים לו, אלא גם למה שהוא עשוי להרגיש." |
| `AUDIO-S12-01` (new) | S12, hygienist, "Meet Yossi" | On screen only | "הכר את יוסי. הוא הגיע לניקוי אבנית אצל השיננית. לפני שמתחילים, הוא משתף במשהו שמטריד אותו. בוא נראה שתי דרכים שבהן השיננית יכולה להגיב. שים לב לא רק למה שאומרים לו, אלא גם למה שהוא עשוי להרגיש." |
| `VID-AST-COMPARE-A-01` | S10, version A | The upload has a burned-in subtitle with misspelt Hebrew ("אתה לל לקחת") from 1.3 to 3.2 s; the web copy is cropped from the top centre to hide it | A clean regeneration without burned-in text, same dialogue: "כן, יש שם טישו, אתה יכול לקחת." |

**Other open items.**

| Media | Where | Now | Should be |
|---|---|---|---|
| `VID-COMPARE-A-01`, `VID-COMPARE-B-01` | S02, the two versions | The receptionist is standing; Yossi says "יש לי תור לעשר" | The receptionist seated (review of 30.11). Yossi's line could match the arrival film ("יש לי תור לשעה עשר") |
| `AUDIO-S04-05` | S04, station 5 | The new recording no longer says "יצירת קשר לאחר טיפול מורכב"; the on-screen point still shows it, with "בהתאם לתפקיד ולנהלים" | Either drop the point or add the phrase back to the narration: to decide with Maccabident |
| All recordings and clips of 2.12 | | Captions are the scripts, timed to the pauses (`script-aligned`) | A word-for-word check by local speech-to-text, which was not available on 2.12 |

## Resolved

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
