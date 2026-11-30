# Narration and clip changes awaiting new media

The on-screen text and the recorded media must say the same thing. Where they differ, the difference is listed
here until new media replaces the old.

## Open

| Media | Where | Now | Should be |
|---|---|---|---|
| `VID-COMPARE-A-01`, `VID-COMPARE-B-01` | S02, the two versions | The receptionist is standing; Yossi says "יש לי תור לעשר" | The receptionist seated (review of 30.11). Yossi's line could match the arrival film ("יש לי תור לשעה עשר") |

## Resolved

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
