# Narration and clip changes awaiting new media

The on-screen text and the recorded media must say the same thing. Where they differ, the difference is listed
here until new media replaces the old.

## Open

**Review of 10.12, the screen leads.** Two decisions were taken on 10.12: the learner is addressed in the masculine
plural, and the service representative works at a table, not behind a desk ("דלפק" is no longer used). This time the
screen was changed first and the recordings follow. Every recording whose words now differ from the screen is listed
here; its captions in `captions.json` still transcribe what it says, and the on-screen lines keep their timing.

| Media | Where | Now | Should be |
|---|---|---|---|
| `AUDIO-S00-01` | S00, the opening | "ברוך הבא למכבידנט"; "אתה לא רק צופה מהצד, אתה זה שמקבל את ההחלטות. מוכן? בוא נתחיל" | New script of 10.12, in the plural, as on screen: "ברוכים הבאים למכבידנט", "אתם לא רק צופים מהצד", "אתם מקבלים את ההחלטות", "מוכנים? בואו נתחיל" |
| `AUDIO-S01-01` | S01, the role | "נשמח להכיר את התפקיד שלך", "בחר את התפקיד שלך", "תוכל", "שתבחר" | New script of 10.12, in the plural ("שלכם", "בחרו", "תוכלו", "שתבחרו"). A plural take of 11.11 with this text is in the git history (commit 2b0404d) |
| `AUDIO-S02-01` | S02, meet Yossi | "הכר את יוסי", "הוא לא מכיר את הצוות", "בוא נראה", "שים לב" | New script of 10.12: "הכירו את יוסי", "עוד לא מכיר אותנו", "בואו נראה", "שימו לב" |
| `AUDIO-S10-01`, `AUDIO-S11-01`, `AUDIO-S12-01` | S10, S11, S12, meet Yossi | "הכר את יוסי", "בוא נראה", "שים לב" | New script of 10.12: "הכירו את יוסי", "בואו נראה", "שימו לב" |
| `AUDIO-S02-02` | S02, S10, S11, S12, the question | "ראית את שתי הגרסאות? עכשיו תחשוב רגע", "בחר את התשובה המתאימה ביותר" | New script of 10.12, in the plural ("ראיתם", "חשבו", "בחרו") |
| `AUDIO-S02-03-REC` | S02, the explanation | "ולוקחים על עצמנו את הבירור" | New script of 10.12: the third practice on screen is "בודקים עבורו ומכוונים" |
| `AUDIO-S03-01` | S03, the introduction | "בוא נראה איך כל אחד מהם בא לידי ביטוי" | New script of 10.12: "בואו נראה" |
| `AUDIO-S03-02` | S03, "רואים אותך" | The example "כשמטופל נראה מבולבל באזור ההמתנה" | New script of 10.12: the example on screen is "מטופל עומד ברחבה ולא יודע לאן לפנות"; a fourth action, "קשר עין ומבט" (see below). Its last line, "עצם הידיעה שמישהו שם לב אליך", speaks from the patient's side, like the principle names, and is not address to the learner |
| `AUDIO-S03-EX-01` (new) | S03, the start of the exercise | Not supplied. The exercise plays this slot when it opens; until the file arrives the stage skips it and the instruction on screen stands in | New script of 10.12, the instruction: "לכל פעולה, בחרו את העיקרון שהיא מבטאת בעיקר. פעולה יכולה לבטא יותר מעיקרון אחד" |
| `AUDIO-S03-FB-01` | S03, the summary of the exercise | Five sentences, including "אותה פעולה יכולה לבטא יותר מעיקרון אחד" | A shorter summary (new script of 10.12); the point on more than one principle now opens the exercise. The review gives no script for it |
| `AUDIO-S04-00` | S04, the introduction | "בוא נעבור יחד", "בחר תחנה במעגל" | New script of 10.12: "בואו נעבור יחד", "בחרו תחנה במעגל" |
| `AUDIO-S04-02` | S04, station 2 | "ופנייה למטופל בשמו" | New script of 10.12: "פנייה למטופל בשמו, גם כדי לוודא את זהותו" |
| `AUDIO-S04-05` | S04, station 5 | The promise ("אם רשמנו אותו לרשימת המתנה"), then the complex treatment, then the survey | New script of 10.12: "מי שרשמנו אצלנו למעקב אישי מקבל עדכון כשמתפנה תור"; after a complex treatment, "כדי לבדוק איך המטופל מרגיש"; the new order (see below) |
| `AUDIO-S05-01` | SC-COM-01, the situation | "קם מהכיסא ופונה אליך", "בוא נשמע" | New script of 10.12: "ופונה אליכם", "בואו נשמע" |
| `AUDIO-S05-02` | SC-COM-01, SC-REC-01, SC-AST-01, the question | "איך היית מגיב ליוסי?" | "איך הייתם מגיבים ליוסי?". A take of 24.11 with exactly these words is in the git history (commit 4151e7f) |
| `AUDIO-S06-AST1-01` | SC-AST-01, the situation | "הוא פונה אליה בשקט" (to Dana, the assistant) | The screen says "הוא פונה אליכם בשקט". This difference predates 10.12; the new script settles one wording |
| `AUDIO-S06-AST2-01` | SC-AST-02, the situation | "במהלכו אתה מבחין שיוסי נע באי-נוחות ומנסה לסמן משהו בידו", "איך תפעל?" | New script of 10.12: Yossi raises his left hand, the agreed signal ("יוסי מרים את יד שמאל: הסימן המוסכם"); "איך תפעלו?" |
| `AUDIO-S06-REC1-01` | SC-REC-01, the situation | "הרופא הפנה אותו לדלפק הקבלה", "הוא ניגש אליך" | New script of 10.12: "אחרי הטיפול, אצל נציג השירות", "הוא ניגש אליכם" |
| `AUDIO-S06-REC1-FB-A` | SC-REC-01, feedback for answer A | "נכון קודם להיכנס לתיק ולהציג לו אותן" | New script of 10.12: "לשקף" in place of "להציג" |
| `AUDIO-S06-REC1-FB-B` | SC-REC-01, feedback for answer B | "מציגים ליוסי את המלצות הרופא"; "והמעבר מחדר הטיפולים לדלפק נשאר רציף" | New script of 10.12: "משקפים ליוסי את המלצות הרופא", without the desk; a point on the payment (see below) |
| `AUDIO-S06-REC1-FB-C` | SC-REC-01, feedback for answer C | "ולכן נכון להציג אותן ליוסי" | New script of 10.12: "לשקף אותן" |
| `AUDIO-S06-REC2-01` | SC-REC-02, the situation | "רשמת אותו לרשימת ההמתנה, והבטחת לעדכן אותו", "אתה רואה שהתפנה תור" | New script of 10.12: "רשמתם אותו ברשימת ההמתנה וגם אצלכם, למעקב אישי, והבטחתם לעדכן אותו", "היום ראיתם ביטול, והתפנה תור מתאים" |
| `AUDIO-S06-REC2-FB-B` | SC-REC-02, feedback for answer B | "יוצרים קשר בערוץ המאושר" | New script of 10.12: "פונים ישירות ליוסי, לפי הנהלים" |
| `AUDIO-S06-REC2-FB-C` | SC-REC-02, feedback for answer C | "מציעים את התור בערוץ המאושר" | New script of 10.12: without "ערוץ מאושר"; the point on screen is "פונים רק אליו" |
| `AUDIO-S08` | S08, the result | "סיימת את האתגר המסכם", "הציון שלך", "מה בחרת", "ענית", "שלמדת", "עברת" | New script of 10.12: "המבדק המסכם", in the plural |

**Review of 10.12, waits for new recordings.** These changes need new timing, so they were not made on screen.

| Media | Where | Now | Should be |
|---|---|---|---|
| `AUDIO-S03-02` | S03, "רואים אותך" | Three actions | A fourth action, "קשר עין ומבט", timed to the new recording |
| `AUDIO-S03-EX-01`, `AUDIO-S03-FB-01` | S03, the exercise | See above | A new recording at the start, and a shorter summary at the end |
| `AUDIO-S04-05` | S04, station 5 | The promise, the complex treatment, the survey (the words of the first two were changed in place) | The complex treatment, then the promise, then the survey, each point timed to the new recording |
| `AUDIO-S06-REC1-FB-B` | SC-REC-01, feedback for answer B | Four points; the answer on screen now ends "ואיך משלמים על הטיפול" | A fifth point, "מסבירים על התשלום", timed to the new recording |
| `AUDIO-S09` | S09, the conclusion | Not supplied; the closing composition runs on its own timing. On screen, "תודה שהצטרפתם" | The recording, in the plural, and the closing sequence timed to it |

**Review of 10.12, clips awaiting replacement.** Replacement was requested for the clips below, and for trimming the
pauses in all clips. The review lists the clips without details except where noted.

| Media | Where | Now | Should be |
|---|---|---|---|
| `VID-COMPARE-A-01`, `VID-COMPARE-B-01` | S02, the two versions | See "Other open items" (the receptionist stands). In version B the representative says "בוא נבדוק יחד" | New clips. That line is being re-shot, so the answer to Q-S02-01 no longer quotes it, and the feedback for its answer C ("ההבדל הוא ביחס") waits for the new version B |
| `VID-WAIT-01` | SC-COM-01, the situation | "אני מחכה כבר עשרים דקות. למה אף אחד לא מעדכן אותי?" | A new clip |
| `VID-REC-CLOSING-01` | SC-REC-01, after the feedback for answer B | "רגע, אני נכנסת לתיק שלך. הרופא המליץ על המשך טיפול. בוא נקבע את זה יחד"; nothing on the payment | A new clip. The preferred answer on screen now includes "ואיך משלמים על הטיפול" |
| `VID-AST-WELCOME-01` | SC-AST-01, the situation | "שלום יוסי, אני דנה הסייעת. בוא, תרגיש בנוח" | A new clip |
| `VID-AST-REQUEST-01` | S10, Yossi's request | See "Clinicians in gloves" | A new clip |
| `VID-AST-COMPARE-B-01` | S10, version B | "בטח, הנה, אתה מרגיש בסדר? צריך עוד משהו?" | A new clip |
| `VID-HYG-COMPARE-A-01`, `VID-HYG-COMPARE-B-01` | S12, the two versions | The hygienist without a mask | New clips with a mask |
| `VID-SERVICE-01` | S09, the conclusion | Yossi says goodbye to the representative | A new clip |
| All clips | | Pauses in the clips | Trimmed |

**Clinicians in gloves (10.12).** Four clips were replaced by versions in which the clinician wears gloves (see
Resolved). Two clips in which a clinician appears were not part of the delivery and still show bare hands.

| Media | Where | Now | Should be |
|---|---|---|---|
| `VID-AST-REQUEST-01` | S10, Yossi's request before the two versions | The assistant arranges the instruments with bare hands; in versions A and B, which follow it, she wears gloves | The same clip with the assistant in gloves, same line: "סליחה, אפשר לקבל טישו?" |
| `VID-HYG-COMPARE-B-01` | S12, version B | The hygienist wears white gloves at the start and the end, but her hand appears bare while she gestures to Yossi (about 3 to 6 s) | Gloves throughout, same dialogue |

**Other open items.**

| Media | Where | Now | Should be |
|---|---|---|---|
| `VID-COMPARE-A-01`, `VID-COMPARE-B-01` | S02, the two versions | The receptionist is standing; Yossi says "יש לי תור לעשר" | The receptionist seated (review of 30.11). Yossi's line could match the arrival film ("יש לי תור לשעה עשר") |
| `AUDIO-S09` | S09, the conclusion | Not supplied; S09 runs with on-screen text and says that the narration is missing | A recording of the conclusion |
| The other recordings and clips of 2.12 (those whose captions in `captions.json` are still `script-aligned`) | | Captions are the scripts, timed to the pauses | A word-for-word check by local speech-to-text, which was not available on 2.12 |

## Resolved

**10.12, clinicians in gloves.** Four clips were replaced by versions in which the clinician wears gloves. Their
sound track is the same recording as before, so the dialogue and the captions are unchanged. The gloved version A of
the assistant also has no burned-in subtitle, which closes the open item of 3.12 (a clean clip for version A).

| Media | Where | What changed | Change on screen |
|---|---|---|---|
| `VID-AST-COMPARE-A-01` | S10, version A | The assistant wears gloves; no burned-in subtitle, so the clip is no longer cropped | None |
| `VID-AST-COMPARE-B-01` | S10, version B | The assistant wears gloves | None |
| `VID-DEN-COMPARE-A-01` | S11, version A | The dentist wears gloves | None |
| `VID-HYG-COMPARE-A-01` | S12, version A | The hygienist wears gloves | None |
| `VID-CLN-EXPLAIN-01` | S11, version B | Not changed, by decision of 10.12: the dentist explains the treatment with a tablet before treating, and gloves are not worn to handle a tablet | None |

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
