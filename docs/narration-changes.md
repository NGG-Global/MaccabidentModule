# Narration changes awaiting re-recording

The on-screen text and the recorded narration must say the same thing. Where they
differ, the difference is listed here until a new recording replaces the old one.

## AUDIO-S04-05 — S04, station 5 "מעקב, בקרה וקשר"

**Change (feedback meeting, 24.11):** the section "איך אנחנו לומדים ומשתפרים" was removed. One statement about
the satisfaction survey was added to station 5, on screen and in the script.

**Status:** the station shows the new sentence as its last key point. **The current recording does not say it.**
Captions and transcript show what the recording actually says, so the gap is visible until it is re-recorded.

**Current recording (28.8 s):**

> התחנה החמישית היא המעקב והקשר לאחר הטיפול. יש מצבים שבהם השירות לא מסתיים כשהמטופל יוצא מהמרפאה. למשל, מעקב אחר המשך סדרת טיפולים, בירור לגבי תור שלא התקיים, או יצירת קשר לאחר טיפול מורכב, בהתאם לתפקיד ולנהלים. המעקב עוזר לשמור על רצף השירות ולמנוע מצב שבו המטופל נשאר בלי מענה, וזה בדיוק הרעיון של ליווי לאורך הדרך.

**Updated script (the added sentence in bold):**

> התחנה החמישית היא המעקב והקשר לאחר הטיפול. יש מצבים שבהם השירות לא מסתיים כשהמטופל יוצא מהמרפאה. למשל, מעקב אחר המשך סדרת טיפולים, בירור לגבי תור שלא התקיים, או יצירת קשר לאחר טיפול מורכב, בהתאם לתפקיד ולנהלים. **בסיום הביקור נשלח למטופל סקר שביעות רצון, שעוזר לנו להמשיך ולשפר את השירות.** המעקב עוזר לשמור על רצף השירות ולמנוע מצב שבו המטופל נשאר בלי מענה, וזה בדיוק הרעיון של ליווי לאורך הדרך.

**To re-record:** one file only, `AUDIO-S04-05`, with the same voice and settings as the other station recordings.
No other recording mentions the removed section, so nothing else needs to be re-recorded.

**After re-recording:** replace `public/media/AUDIO-S04-05.mp3`, update its measured `durationSec` in the
manifest, regenerate its captions, and re-time the station's key points (`at` values in
`src/content/screens/S04.json`) to the new recording; the survey point should appear when the sentence is spoken.
Then remove this section from this file.

## Review of 30.11: wording that only a new recording or clip can change

On-screen text was updated where possible. The items below are spoken, so captions still show what is
actually said and the difference stays visible until the media is replaced.

| Media | Where | Says now | Should say |
|---|---|---|---|
| `AUDIO-S04-06` | S04, chapter closing | …מצבים אמיתיים מתוך **היום** במרפאה. | …מצבים אמיתיים מתוך **היום-יום** במרפאה. |
| `AUDIO-S05-FB-A` | S05, feedback for answer A | …אנחנו עדיין יכולים להכיר **בתסכול** שלו ולנסות לברר מה קורה. | …אנחנו עדיין יכולים להכיר **בתחושה** שלו ולנסות לברר מה קורה. (proposed; the word "תסכול" is to be avoided) |
| `VID-CARE-01` | S05, "כך זה נראה" after the preferred answer | אני מבינה את התסכול. אני אברר מה קורה, מיד מעדכנת אותך. | תודה על הסבלנות, אני מתנצלת על העיכוב. אברר מה מצב התור ואעדכן אותך. (follows the reworded answer B) |
| `VID-INTRO-01` | S00, arrival film | יש לי תור לעשר. | יש לי תור לשעה עשר. |
| `VID-COMPARE-A-01`, `VID-COMPARE-B-01` | S02, the two versions | (picture) the receptionist is standing | the receptionist should be seated; if the line "יש לי תור לעשר" is kept in these clips, align it with the arrival film |

`AUDIO-S04-06` was checked by local speech-to-text, at normal speed and slowed down: the word is "היום", not
"היום-יום". The summary panel beside it already shows the corrected sentence.

After each replacement: update the measured duration in the manifest, regenerate the captions, and re-time the
on-screen lines that follow the recording (`at` values), as described above.
