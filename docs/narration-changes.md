# Narration and clip changes awaiting new media

The on-screen text and the recorded media must say the same thing. Where they differ, the difference is listed
here until new media replaces the old.

## Open

**Review of 10.12, the screen leads.** Two decisions were taken on 10.12: the learner is addressed in the masculine
plural, and the service representative works at a table, not behind a desk ("דלפק" is no longer used). The screen was
changed first and the recordings followed: twenty-six arrived on 10.12 (see Resolved). Two recordings whose words
differ from the screen were not among them.

| Media | Where | Now | Should be |
|---|---|---|---|
| `AUDIO-S05-02` | SC-COM-01, SC-REC-01, SC-AST-01, the question | "איך היית מגיב ליוסי?" | "איך הייתם מגיבים ליוסי?". A take of 24.11 with exactly these words is in the git history (commit 4151e7f) |
| `AUDIO-S06-AST1-01` | SC-AST-01, the situation | "הוא פונה אליה בשקט" (to Dana, the assistant) | The screen says "הוא פונה אליכם בשקט". This difference predates 10.12; the new script settles one wording |

**Review of 10.12, clips awaiting replacement.** Replacement was requested for the clips below, and for trimming the
pauses in all clips. The review lists the clips without details except where noted.

| Media | Where | Now | Should be |
|---|---|---|---|
| `VID-COMPARE-A-01`, `VID-COMPARE-B-01` | S02, the two versions | See "Other open items" (the receptionist stands). In version B the representative says "בוא נבדוק יחד" | New clips. That line is being re-shot, so the answer to Q-S02-01 no longer quotes it, and the feedback for its answer C ("ההבדל הוא ביחס") waits for the new version B |
| `VID-WAIT-01` | SC-COM-01, the situation | "אני מחכה כבר עשרים דקות. למה אף אחד לא מעדכן אותי?" | A new clip |
| `VID-REC-CLOSING-01` | SC-REC-01, after the feedback for answer B | "רגע, אני נכנסת לתיק שלך. הרופא המליץ על המשך טיפול. בוא נקבע את זה יחד"; nothing on the payment | A new clip. The preferred answer on screen now includes "ואיך משלמים על הטיפול" |
| `VID-AST-WELCOME-01` | SC-AST-01, the situation | "שלום יוסי, אני דנה הסייעת. בוא, תרגיש בנוח" | A new clip |
| `VID-AST-REQUEST-01` | S10, Yossi's request | Replaced on 20.12 by the same take with the assistant in gloves, same sound (see Resolved). The review gives no reason for this clip: confirm with the reviewers that the gloved version answers it | A new clip |
| `VID-AST-COMPARE-B-01` | S10, version B | "בטח, הנה, אתה מרגיש בסדר? צריך עוד משהו?" | A new clip |
| `VID-HYG-COMPARE-A-01`, `VID-HYG-COMPARE-B-01` | S12, the two versions | The hygienist without a mask. In version B her bare hand is kept out of frame by an edit of 20.12 (see Resolved) | New clips with a mask; in version B, gloves throughout |
| `VID-SERVICE-01` | S09, the conclusion | Yossi says goodbye to the representative | A new clip |
| All clips | | Pauses in the clips | Trimmed |

**Review of 23.12.** No recording or clip was created, edited or replaced in this review. The client also asked for
gloves in `VID-CLN-EXPLAIN-01`; a gloved version arrived the same day and replaced it (see Resolved). Two items are
open.

| Media | Where | Now | Should be |
|---|---|---|---|
| `VID-CLN-QUESTION-01` | S11, Yossi's question, before the two versions | The room and the apron differ from those in versions A and B: a visual discontinuity | Softened since 23.12 by the cards "גרסה א" and "גרסה ב" that open each version. A new clip only if the reviewers still ask for one |
| Recordings that say "הסבר" | `AUDIO-S00-01` ("בהסבר"), `AUDIO-S03-03`, `AUDIO-S03-04` ("הסברים"), `AUDIO-S04-03` ("הסברים"), `AUDIO-S06-CLN2-FB-B`, `AUDIO-S06-CLN2-FB-C` ("בהסברים"), `AUDIO-S08` ("ההסברים"), `AUDIO-S09` | The pronunciation of "הסבר" was questioned | To be checked by listening. The list comes from the captions (the transcription), not from listening |

**Other open items.**

| Media | Where | Now | Should be |
|---|---|---|---|
| `VID-COMPARE-A-01`, `VID-COMPARE-B-01` | S02, the two versions | The receptionist is standing; Yossi says "יש לי תור לעשר" | The receptionist seated (review of 30.11). Yossi's line could match the arrival film ("יש לי תור לשעה עשר") |
| The other recordings and clips of 2.12 (those whose captions in `captions.json` are still `script-aligned`) | | Captions are the scripts, timed to the pauses | A word-for-word check by local speech-to-text, which was not available on 2.12 |

## Resolved

**23.12, the dentist with the tablet in gloves.** At the client's request of 23.12, the last clip in which a
clinician was seen without gloves was replaced by the same take in which the dentist wears gloves. Its sound track is
the same recording as before, 0.04 s later, so the dialogue is unchanged; its caption keeps its words and ends 0.04 s
later. With this, no clinician is seen with bare hands. The decision of 10.12 to keep this clip without gloves is
superseded.

| Media | Where | What changed | Change on screen |
|---|---|---|---|
| `VID-CLN-EXPLAIN-01` | S11, version B | The dentist wears blue gloves while he explains the treatment with the tablet; "אני אסביר לך מה נעשה היום ונעצור אם יהיו לך שאלות" as before | None |

**20.12, the hygienist's hand in version B.** The last clip in which a clinician's bare hand was seen was edited,
not replaced: while the hygienist speaks, the picture cuts to a closer shot of her and Yossi, so the hand she gestures
with stays out of frame. Before and after the closer shot her gloves are seen as before. The sound, the length and the
captions are unchanged. With this, no clinician is seen with bare hands except the dentist with the tablet
(`VID-CLN-EXPLAIN-01`, kept by decision of 10.12 and replaced by a gloved version on 23.12). Confirm with the reviewers that the edit answers the request.

| Media | Where | What changed | Change on screen |
|---|---|---|---|
| `VID-HYG-COMPARE-B-01` | S12, version B | From 2.46 to 6.29 s, a closer shot (the same picture enlarged about 1.4 times, from the 720p web copy, so slightly softer); her bare hand (about 3 to 6 s) is no longer seen, and neither is her gesture toward Yossi | None |

**20.12, the assistant's request in gloves.** The last clip of the assistant's opening scene with bare hands was
replaced by the same take in which she wears gloves. Its sound track is the same recording as before, 0.04 s later,
so the dialogue is unchanged and its caption moves by 0.04 s.

| Media | Where | What changed | Change on screen |
|---|---|---|---|
| `VID-AST-REQUEST-01` | S10, Yossi's request before the two versions | The assistant wears blue gloves while she arranges the instruments; "סליחה, אפשר לקבל טישו?" as before. In the two versions that follow it her gloves are white (A) and blue (B) | None |

**10.12, re-recorded narration (review of 10.12).** Twenty-six recordings arrived on 10.12, two of them new
(`AUDIO-S03-EX-01`, `AUDIO-S09`). Each was identified by its content and checked word for word by local
speech-to-text (a Hebrew Whisper model; no file left the session). Their captions are that transcription, split at
the pauses, with spelling corrections only ("מקאבידנט" → "מכבידנט", "חישבו" → "חשבו", "ביחרו" → "בחרו"), and every
timed line on screen follows its words. They follow the screen of 10.12; where they add to it, the screen follows
them. This also settles the five changes that waited for new recordings: the fourth action of "רואים אותך", the
start and the shorter summary of the S03 exercise, the order of station 5, the payment point of SC-REC-01, and the
timing of the conclusion.

| Media | Where | What the recording says now | Change on screen |
|---|---|---|---|
| `AUDIO-S00-01` | S00, the opening | "ברוכים הבאים ללומדת השירות של מכבידנט"; "נחזור לתפיסת השירות שלנו"; "משפיעות על חוויית המטופל ביום-יום"; "אתם לא רק צופים מהצד, אתם אלה שמקבלים את ההחלטות. מוכנים? בואו נתחיל" | None; every line re-timed. The first line stays "ברוכים הבאים למכבידנט" |
| `AUDIO-S01-01` | S01, the role | In the plural: "בחרו את התפקיד שלכם, כדי שבהמשך תתנסו בסיטואציות שפוגשות אתכם"; "העקרונות ומסע המטופל משותפים לכולם" | None (no timed lines) |
| `AUDIO-S02-01` | S02, meet Yossi | "הכירו את יוסי", "הוא עוד לא מכיר אותנו", "בואו נראה", "שימו לב" | None; six lines re-timed |
| `AUDIO-S10-01`, `AUDIO-S11-01`, `AUDIO-S12-01` | S10, S11, S12, meet Yossi | "הכירו את יוסי", "בואו נראה", "שימו לב" | None; six lines re-timed in each |
| `AUDIO-S02-02` | S02, S10, S11, S12, the question | "ראיתם את שתי הגרסאות? עכשיו חשבו רגע", "בחרו את התשובה המתאימה ביותר" | None |
| `AUDIO-S02-03-REC` | S02, the explanation | "בודקים עבורו ומכוונים אותו, אנחנו לוקחים אחריות ועוזרים לו להרגיש שרואים אותו" | None; every line re-timed |
| `AUDIO-S03-01` | S03, the introduction | "בואו נראה איך כל אחד מהם בא לידי ביטוי" | None; every line re-timed |
| `AUDIO-S03-02` | S03, "רואים אותך" | "אנחנו מסתכלים עליו ויוצרים קשר עין", before the three actions; the example "כשמטופל עומד ברחבה, מחפש ולא יודע לאן לפנות" | The fourth action, "קשר עין ומבט", first, where the recording says it (7.4 s); every line re-timed |
| `AUDIO-S03-EX-01` (new) | S03, the start of the exercise | "עכשיו תורכם. לפניכם שש פעולות מהעבודה במרפאה. לכל פעולה, בחרו את העיקרון שהיא מבטאת בעיקר..." | Plays when the exercise opens, with a play button; while it plays its caption shows in place of the instruction |
| `AUDIO-S03-FB-01` | S03, the summary of the exercise | Shorter: "יפה מאוד. המטרה היא לא לשנן הגדרות, אלא לזהות הזדמנויות להפוך את העקרונות להתנהגות שירותית טובה" | None |
| `AUDIO-S04-00` | S04, the introduction | "בכל תחנה במסע", "בין חמש התחנות של הדיאלוג השירותי", "בחרו תחנה במסע" | None (no timed lines) |
| `AUDIO-S04-02` | S04, station 2 | "כאן נבנה הקשר איתו"; "הפנייה בשם משמשת גם לזיהוי, כך מוודאים שמי שעומד מולנו הוא המטופל שמופיע במערכת ניהול התורים" | None; three points re-timed. The summary on screen stays "כאן נבנה הקשר עם המטופל", which reads alone |
| `AUDIO-S04-05` | S04, station 5 | The complex treatment, then the promise ("אפשר לרשום אותו אצלנו למעקב אישי"), then the survey | The points in the recording's order, each re-timed (9.1, 15.9, 28.8 s) |
| `AUDIO-S05-01` | SC-COM-01, the situation | "ופונה אליכם", "בואו נשמע" | None; three lines re-timed |
| `AUDIO-S06-AST2-01` | SC-AST-02, the situation | "יוסי מרים את יד שמאל, הסימן המוסכם לאי-נוחות", "איך תפעלו?" | None; three lines re-timed |
| `AUDIO-S06-REC1-01` | SC-REC-01, the situation | "הרופא ביקש ממנו לגשת לנציג השירות", "והוא ניגש אליכם" | None; three lines re-timed |
| `AUDIO-S06-REC1-FB-A` | SC-REC-01, feedback for answer A | "ולכן נכון קודם להיכנס לתיק ולשקף לו אותן" | None; re-timed |
| `AUDIO-S06-REC1-FB-B` | SC-REC-01, feedback for answer B | "משקפים ליוסי את המלצות הרופא"; "לנציג השירות"; adds "מסבירים לו גם מה עליו לשלם על הטיפול ואיך" | A fifth point, "מסבירים על התשלום", at 12.6 s; the feedback text takes the payment sentence |
| `AUDIO-S06-REC1-FB-C` | SC-REC-01, feedback for answer C | "ולכן נכון לשקף אותן ליוסי" | None; re-timed |
| `AUDIO-S06-REC2-01` | SC-REC-02, the situation | "רשמתם אותו ברשימת ההמתנה במערכת, וגם אצלכם, למעקב אישי, והבטחתם לעדכן אותו אם מתפנה תור" | None; re-timed. The transcription heard "עם מתפני תור" and "ומתפני תור"; the captions say "אם מתפנה תור" and "ומתפנה תור". To check by listening |
| `AUDIO-S06-REC2-FB-B` | SC-REC-02, feedback for answer B | "פונים ישירות ליוסי, מציעים לו את התור ומתעדים את העדכון" | None; re-timed |
| `AUDIO-S06-REC2-FB-C` | SC-REC-02, feedback for answer C | "פונים ישירות ליוסי"; "ושליחת הודעות לכל מספר בתיק פוגעת בפרטיות" | None; re-timed |
| `AUDIO-S08` | S08, the result | "סיימתם את המבדק המסכם", in the plural | None |
| `AUDIO-S09` (new) | S09, the conclusion | Yossi's journey, the three principles, "תודה שהצטרפתם, ובהצלחה בעבודה היומיומית" | The closing sequence is now the picture of this narration and follows its words: the principles at 16.7 s, "בידיים טובות" at 24.2 s, the thanks at 25.7 s |

**10.12, clinicians in gloves.** Four clips were replaced by versions in which the clinician wears gloves. Their
sound track is the same recording as before, so the dialogue and the captions are unchanged. The gloved version A of
the assistant also has no burned-in subtitle, which closes the open item of 3.12 (a clean clip for version A).

| Media | Where | What changed | Change on screen |
|---|---|---|---|
| `VID-AST-COMPARE-A-01` | S10, version A | The assistant wears gloves; no burned-in subtitle, so the clip is no longer cropped | None |
| `VID-AST-COMPARE-B-01` | S10, version B | The assistant wears gloves | None |
| `VID-DEN-COMPARE-A-01` | S11, version A | The dentist wears gloves | None |
| `VID-HYG-COMPARE-A-01` | S12, version A | The hygienist wears gloves | None |
| `VID-CLN-EXPLAIN-01` | S11, version B | Not changed, by decision of 10.12: the dentist explains the treatment with a tablet before treating, and gloves are not worn to handle a tablet. Replaced on 23.12 by a gloved version, at the client's request (see above) | None |

**8.12, re-recorded narration (reviews of 7.12).** Ten recordings arrived on 8.12 and were identified by their
content and checked word for word by local speech-to-text (a Hebrew Whisper model; no file left the session). Their
captions are that transcription, split at the pauses, and every timed line on screen follows its words. The recording
is the reference: where it differs from the text on screen, the screen was changed.

| Media | Where | What the recording says now | Change on screen |
|---|---|---|---|
| `AUDIO-S03-04` | S03, principle 3 | "לכן, בכל שלב אנחנו מבררים אם יש למטופל צורך נוסף" | None; lead, five steps and closing re-timed |
| `AUDIO-S04-01` | S04, station 1 | "סביבת עבודה מסודרת, תג שם גלוי" | None; four points re-timed |
| `AUDIO-S04-02` | S04, station 2 | "כאן נבנה הקשר עם המטופל" | None; three points re-timed |
| `AUDIO-S04-04` | S04, station 4 | "ולוודא שהמטופל יודע מה עליו לעשות בהמשך"; also "הטיפול או המפגש אולי יסתיימו" (was "הסתיימו") | None; three points re-timed |
| `AUDIO-S04-05` | S04, station 5 | "אחרי טיפול מורכב, אנחנו גם יוצרים איתו קשר, בהתאם לתפקיד ולנהלים", in place of the two examples. This also settles the earlier row on "יצירת קשר לאחר טיפול מורכב" | None; the point on a complex treatment now appears with that sentence (19.5 s), the other two re-timed |
| `AUDIO-S02-03-REC` (new) | S02, the explanation | The script of the review of 7.12, word for word | S02 plays it; the practices are "קשר עין וחיוך", "ברכה אישית", "לוקחים את הבירור"; every line re-timed. S10–S12 keep `AUDIO-S02-03` |
| `AUDIO-S02-02` | S02, S10, S11, S12, the question | "מה נעשה אחרת בגרסה השנייה, ואיך זה השפיע על יוסי?": one wording for every role | None; the question on screen still narrows it for each role |
| `AUDIO-S06-REC1-FB-B` | SC-REC-01, feedback for answer B | Adds, after the continuity sentence: "בנוסף, מראים לו שאפשר להמשיך גם באפליקציה" | Feedback text follows the recording's order: "...יוסי לא צריך לזכור או להסביר דבר. בנוסף, מראים לו שאפשר להמשיך גם באפליקציה"; a fourth point "מראים שאפשר להמשיך באפליקציה" at 13.7 s |
| `AUDIO-S05-FB-B` | SC-COM-01, feedback for answer B | Adds: "ועוד יותר טוב, לעדכן אותו על העיכוב באופן יזום, עוד לפני שהוא נאלץ לגשת ולשאול" | Feedback text takes that sentence; a fourth point "מעדכנים ביוזמה, לפני שהוא שואל" at 9.2 s |
| `AUDIO-S08` (new) | S08, the result | The score, the review of every decision, a suggestion to read the explanations, and a second attempt if needed | None; plays with the result |

The clip `VID-REC-CLOSING-01`, which follows the feedback of SC-REC-01 (the preferred answer, which ends with "את התורים תוכל לראות גם
באפליקציה") illustrates the answer and does not include the app sentence; it was not changed.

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
