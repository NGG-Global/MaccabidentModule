# Media audit

Generated from `src/content/media-manifest.json` and `src/content/captions.json`. Every file was identified by its content, not by its file name or upload order: speech was transcribed locally (faster-whisper, ivrit-ai/whisper-large-v3-turbo-ct2, run in the session; nothing was sent to an external service) and each video was reviewed frame by frame.

## Status summary

| Status | Meaning |
|---|---|
| ready | File is in `public/media/` and used |
| missing | Not supplied; the interface says so instead of inventing content |
| blocked | Supplied but not usable as delivered |

## Narration and video

| Asset | Screen | Status | Duration (s) | Source file | Notes |
|---|---|---|---:|---|---|
| `VID-INTRO-01` | S00 | ready | 10.0 | 791930966_1796068506491666.mp4 (corrected V01, 2026-11-30) | Says "יש לי תור לשעה עשר, לאן אני צריך לגשת?". Burned-in subtitle (about 5–8.5 s) cropped out of the web copy (top 855 rows, x 290–1810, scaled to 720p); a clean version is preferable. The logo on the wall is AI-generated; confirm it is acceptable to Maccabident. |
| `VID-COMPARE-A-01` | S02 | ready | 10.0 | 994060083_1795623433679414.mp4 (V02A, regenerated 2026-11-25) | Same dialogue and framing; the receptionist no longer wears a headset. Name badge added as an overlay (item 18). |
| `VID-COMPARE-B-01` | S02 | ready | 10.0 | 1049011081_1795623998507569.mp4 (V02B, regenerated 2026-11-25) | Same dialogue and framing; no headset. Last line heard as "בוא נבדוק יחד"; check against the script. Name badge added as an overlay (item 18). |
| `VID-WAIT-01` | S05 | ready | 10.0 | 868972630_1795623773319311.mp4 (V03, regenerated 2026-11-25) | No burned-in subtitles, so the web copy is no longer cropped or letterboxed. |
| `VID-CARE-01` | S05 | ready | 10.0 | 205778014_1796068697349286.mp4 (V04B, corrected 2026-11-30) | Follows the reworded answer B; no headset. Name badge added as an overlay (item 18). |
| `VID-SERVICE-01` | S09 | ready | 10.0 | 536701790_1795625272900431.mp4 (regenerated 2026-11-25) | Same dialogue and framing; no headset. Verify the wording against the script. Name badge added as an overlay (item 18). |
| `VID-AST-WELCOME-01` | S06 (SC-AST-01) | ready | 10.0 | 394552575_1795624683021405.mp4 (V05, regenerated 2026-11-25) | Yossi now wears the same denim shirt as elsewhere; restored from the archive as the opening beat of SC-AST-01. |
| `VID-AST-ANXIETY-01` | S06 (SC-AST-01), S12 | ready | 10.026 | V06_Yossi_Dental_Anxiety.mp4 | Also plays before the two versions of the hygienist's opening scene (S12); the staff member is off screen. |
| `VID-CLN-EXPLAIN-01` | S11 (version B) | ready | 10.026 | V07_Dentist_Explains_Treatment.mp4 | AI-generated dental image on the tablet needs clinical review; check that Yossi is the same character. |
| `VID-REC-DOCS-01` | — (was SC-REC-01) | archived | 10.0 | 738249223_1796068512151575.mp4 (added 2026-11-30) | Yossi at the reception desk with documents. Archived on 2026-12-02 when SC-REC-01 was rewritten; replaced by `VID-REC-REFERRAL-01` (item 13). |
| `VID-REC-REFERRAL-01` | S06 (SC-REC-01) | ready | 8.96 | 335694860_1796216609539806.mp4 (added 2026-12-02) | Yossi comes to the desk after a referral and says the patient line of the case; plays after the situation narration of SC-REC-01. Dialogue not yet checked by speech-to-text (item 13). Name badge added as an overlay (item 18). |
| `VID-CLN-QUESTION-01` | S11 (dentist, before the two versions) | ready | 10.0 | 1055595834_1796073922097668.mp4 (added 2026-11-30) | Yossi in the treatment chair asks what is about to happen; plays before the two versions of the dentist's opening scene. |
| `VID-AST-REQUEST-01` | S10 (before the two versions) | ready | 4.83 | 871922506_1796293611219594_1.mp4 (added 2026-12-03) | Yossi: "סליחה, אפשר לקבל טישו?" Cut from the first version B. |
| `VID-AST-COMPARE-A-01` | S10 (version A) | ready | 10.0 | 113640774_1796293586220957.mp4 (added 2026-12-03) | The assistant points Yossi to the tissues and carries on. The upload has a burned-in subtitle with misspelt Hebrew from 1.3 to 3.2 s; the web copy is cropped to 1610×906 from the top centre (both people stay in frame). A clean regeneration is preferable. |
| `VID-AST-COMPARE-B-01` | S10 (version B) | ready | 10.0 | 64254083_1796304603751180.mp4 (replaced 2026-12-03) | The assistant brings Yossi a tissue: "בטח, הנה, אתה מרגיש בסדר? צריך עוד משהו?" Filmed without the bib and from another angle than the request and version A; check that the change of setting reads well (item 16). |
| `VID-DEN-COMPARE-A-01` | S11 (version A) | ready | 10.0 | 780965268_1796293117672499.mp4 (added 2026-12-03) | The dentist: "זה טיפול די שגרתי, אין לך מה לדאוג. בואו נתחיל." Same dentist as V07 (version B). |
| `VID-HYG-COMPARE-A-01` | S12 (version A) | ready | 10.0 | 843446384_1796294973018913.mp4 (added 2026-12-03) | The hygienist: "זה רק ניקוי אבנית, אין מה להילחץ. בואו נתחיל." |
| `VID-HYG-COMPARE-B-01` | S12 (version B) | ready | 10.0 | 999570905_1796295013238285.mp4 (added 2026-12-03) | The hygienist: "אני מבינה. נתחיל בעדינות, ואם תרגיש לא נעים, תסמן לי ונעצור." Same hygienist as version A, filmed from another angle. |
| `VID-REC-CLOSING-01` | S06 (SC-REC-01) | ready | 10.0 | 341707188_1796216649494540.mp4 (replaced 2026-12-02) | The seated receptionist opens Yossi's file and presents the dentist's recommendation, following the rewritten preferred answer. Dialogue not yet checked by speech-to-text (item 13). Name badge added as an overlay (item 18). |
| `AUDIO-S00-01` | S00 | ready | 50.678 | S00_01_Welcome.mp3 |  |
| `AUDIO-S01-01` | S01 | ready | 24.189 | S01_01_Role_Selection.mp3 |  |
| `AUDIO-S02-01` | S02 | ready | 16.771 | S02_01_Introduction.mp3 |  |
| `AUDIO-S02-02` | S02, S10–S12 | ready | 10.188 | ElevenLabs_2026-12-08T10_48_26________gen_s0_sim75_v4.mp3 | Re-recorded 2026-12-08: one wording for every role ("מה נעשה אחרת בגרסה השנייה, ואיך זה השפיע על יוסי?"). Checked word for word by speech-to-text (item 17). |
| `AUDIO-S02-03` | S10–S12 | ready | 20.349 | S02_03_Comparison_Feedback.mp3 | S02 moved to `AUDIO-S02-03-REC` on 2026-12-08; S10–S12 keep this recording. |
| `AUDIO-S02-03-REC` | S02 | ready | 22.439 | ElevenLabs_2026-12-08T10_46_36________gen_s0_sim75_v4.mp3 | The explanation of S02 alone, reduced to what the receptionist does in the clip (review of 7.12). Checked word for word by speech-to-text (item 17). |
| `AUDIO-S10-01` | S10 | ready | 15.961 | ElevenLabs_2026-12-03T11_27_30________gen_s0_sim75_v4.mp3 | "Meet Yossi" for the assistant. Checked word for word by speech-to-text (item 15). |
| `AUDIO-S11-01` | S11 | ready | 15.151 | ElevenLabs_2026-12-03T11_27_52________gen_s0_sim75_v4.mp3 | "Meet Yossi" for the dentist. Checked word for word by speech-to-text (item 15). |
| `AUDIO-S12-01` | S12 | ready | 16.274 | ElevenLabs_2026-12-03T11_28_14________gen_s0_sim75_v4.mp3 | "Meet Yossi" for the hygienist. Checked word for word by speech-to-text (item 15). |
| `AUDIO-S03-01` | S03 | ready | 17.554 | ElevenLabs_2026-11-30T21_04_25________gen_s0_sim75_v4.mp3 | Re-recorded 2026-11-30: "בא לידי ביטוי". |
| `AUDIO-S03-02` | S03 | ready | 32.758 | ElevenLabs_2026-11-30T21_05_23________gen_s0_sim75_v4.mp3 | Re-recorded 2026-11-30: new definition, including "חמלה". |
| `AUDIO-S03-03` | S03 | ready | 33.306 | S03_03_Going_Extra_Mile.mp3 |  |
| `AUDIO-S03-04` | S03 | ready | 33.489 | ElevenLabs_2026-12-08T10_40_41________gen_s0_sim75_v4.mp3 | Re-recorded 2026-12-08: "בכל שלב אנחנו מבררים אם יש למטופל צורך נוסף". Checked word for word by speech-to-text (item 17). |
| `AUDIO-S04-00` | S04 | ready | 27.246 | ElevenLabs upload 2f39a0c0 |  |
| `AUDIO-S04-01` | S04 | ready | 26.514 | ElevenLabs_2026-12-08T10_42_53________gen_s0_sim75_v4.mp3 | Re-recorded 2026-12-08: "סביבת עבודה מסודרת". Checked word for word by speech-to-text (item 17). |
| `AUDIO-S04-02` | S04 | ready | 22.674 | ElevenLabs_2026-12-08T10_43_55________gen_s0_sim75_v4.mp3 | Re-recorded 2026-12-08: "כאן נבנה הקשר עם המטופל". Checked word for word by speech-to-text (item 17). |
| `AUDIO-S04-03` | S04 | ready | 27.402 | ElevenLabs_2026-11-30T21_06_25________gen_s0_sim75_v4.mp3 | Re-recorded 2026-11-30: "התחנה השלישית"; "אמפתיה וחמלה". |
| `AUDIO-S04-04` | S04 | ready | 29.074 | ElevenLabs_2026-12-08T10_45_37________gen_s0_sim75_v4.mp3 | Re-recorded 2026-12-08: "מה עליו לעשות בהמשך". Checked word for word by speech-to-text (item 17). |
| `AUDIO-S04-05` | S04 | ready | 40.673 | ElevenLabs_2026-12-08T10_46_11________gen_s0_sim75_v4.mp3 | Re-recorded 2026-12-08: "אחרי טיפול מורכב, אנחנו גם יוצרים איתו קשר, בהתאם לתפקיד ולנהלים" replaces the two examples. Checked word for word by speech-to-text (item 17). |
| `AUDIO-S04-06` | S04 | ready | 16.353 | ElevenLabs_2026-11-30T21_08_05________gen_s0_sim75_v4.mp3 | Re-recorded 2026-11-30: "מתוך היום-יום במרפאה". |
| `AUDIO-S03-FB-01` | S03 | ready | 16.117 | ElevenLabs upload 60731d8f |  |
| `AUDIO-S07` | — | missing |  | — | Not needed: S07 was removed from the course (24.11). |
| `AUDIO-S08` | S08 | ready | 18.442 | ElevenLabs_2026-12-08T10_49_01________gen_s0_sim75_v4.mp3 | Plays with the result. Checked word for word by speech-to-text (item 17). |
| `AUDIO-S09` | S09 | missing |  | — | Not supplied. Not in the S05-S09 archive, and not among the recordings of 2026-12-08. |
| `AUDIO-S05-*`, `AUDIO-S06-*` (29 files) | S05, S06 | ready | | S05-S09.zip | See [`audio/s05-s06-report.md`](audio/s05-s06-report.md) |

## Findings

1. **V02B duplicate.** The first upload named `V02B_Reception_Welcoming_Service.mp4` was byte-identical to `V04B_Reception_Empathetic_Response.mp4`. The correct V02B arrived later as `1064077222_1794425076924453.mp4`; it was identified by its dialogue ("בוקר טוב, ברוך הבא. בוא נבדוק יחד.") and its framing, which matches V02A.
2. **Unidentified narration file.** `UNVERIFIED_19_08_45.mp3` is an alternate take of `S02_02_Comparison_Question.mp3` (same text, different encoding). It is not used.
3. **S04 and exercise narration — supplied separately.** The first narration archive contained S00–S03 only. Eight further ElevenLabs files arrived later under generated names; each was identified by its content (the upload order did not match the station order): the journey introduction, five stations, the chapter closing, and the S03 exercise feedback.
8. **Station 3 recording named the wrong station — resolved 2026-11-30 by a new recording.** `AUDIO-S04-03` opens with "התחנה השישית" ("the sixth station"), transcribed with 94% confidence; it is station 3. It is used because the rest of the content is correct, and the caption shows what is actually said. Re-record the opening line ("התחנה השלישית").
4. **V01 wall sign — resolved.** The first V01 showed a meaningless sign under the logo ("הפנידיה משיבידנט"). A corrected version (`lv_0_20261111233252.mp4`) replaced it in S00: the sign now shows the logo only, and Yossi matches the other clips. It was corrected again on 30.11: Yossi now says "שלום, בוקר טוב. יש לי תור לשעה עשר, לאן אני צריך לגשת?"; the upload's burned-in subtitle is cropped out of the web copy. The logo itself is still AI-generated and should be confirmed with Maccabident.
5. **V03 burned-in subtitle — worked around.** The subtitle reads "שמחון בזת לאינוי של?" (garbled). The web copy is cropped to the top 600 rows and letterboxed to 16:9, which removes it completely; V03 now plays in S05. A clean regeneration is still preferable.
6. **Bitstream defect.** The delivered H.264 streams failed to decode in Chromium when seeked. The web copies were re-encoded to clean 720p H.264 (keyframe every second, AAC 160 kb/s); the original uploads are unchanged.
7. **Consistency.** The regenerated reception clips (V02A, V02B, V10 and the farewell VID-SERVICE-01) and the corrected VID-CARE-01 show the receptionist without a headset. V07 now plays after the preferred answer in SC-CLN-01: the actor may differ and the tablet shows an AI-generated dental image that needs clinical review. V10 plays after the preferred answer in SC-REC-01 and shows a card going into a wallet; confirm it does not imply payment.

17. **Re-recorded narration (2026-12-08).** Ten recordings added as delivered (MP3, 44.1 kHz mono, about 130–140 kb/s, not re-encoded): `AUDIO-S03-04`, `AUDIO-S04-01`, `AUDIO-S04-02`, `AUDIO-S04-04`, `AUDIO-S04-05`, `AUDIO-S02-02`, `AUDIO-S06-REC1-FB-B`, `AUDIO-S05-FB-B`, and two new ones, `AUDIO-S02-03-REC` and `AUDIO-S08`. Each was identified by its content and checked word for word by local speech-to-text (a Hebrew Whisper model); its captions are that transcription, split at the pauses, and the timed lines on screen follow its words. `AUDIO-S09` was not among them and is still missing.
18. **Name badge on the receptionist (2026-12-08).** The AI-generated reception clips show no name badge, and attempts to generate them with one did not succeed. A badge modelled on the photo supplied by the stakeholder (brushed steel, Maccabident logo, "רינת מאין", "מתאמת טיפול") was added in post-production to the six clips in which she appears: `VID-COMPARE-A-01`, `VID-COMPARE-B-01`, `VID-CARE-01`, `VID-REC-CLOSING-01`, `VID-REC-REFERRAL-01` and `VID-SERVICE-01`. Her shirt is tracked frame by frame (OpenCV optical flow), and the badge follows its position, scale and tilt, with perspective, slight softness, a contact shadow and the brightness of the shirt around it; `VID-SERVICE-01` needed a small manual correction in its last four seconds. Each frame was reviewed in close-up. The badge is legible in the close shots (V02A, V02B, V04B, the closing clip) and reads as a small silver badge in the wide ones. The audio is copied unchanged and the posters were taken again from the new copies. The previous web copies and posters are kept in `archive/media/originals/`; tooling and re-rendering in `video-tools/name-tag/README.md`. The stills `STILL-WELCOME-01` and `STILL-CLOSING-01` are separate images (with a headset) and were not changed. Confirm the name and the role with Maccabident before release: the course calls the role "נציג/ת שירות".

## Captions

Captions and transcripts are the machine transcription, corrected by hand only where the error was certain (for example "יחולם" → "לכולם", "מכבי דנט" → "מכבידנט"). Status in `captions.json` is `machine-transcribed`. They must be checked against the approved scripts before release.

## Brand

The logo (`LOGO-MACCABIDENT-01.png`) was supplied directly. Interface colours are sampled from it: violet `#7F68D7`, navy `#02428E`, blue `#0090D2`. No official brand guide was supplied; fonts (Frank Ruhl Libre, Heebo) are an interim choice.
9. **S05–S09 narration.** 29 recordings arrived in `S05-S09.zip`; all belong to S05 and S06. S08 and S09 had no narration then (S07 was later removed from the course; S08 was recorded on 2026-12-08, item 17). Mapping, transcripts and report: [`audio/s05-s06-report.md`](audio/s05-s06-report.md).
10. **Archived (2026-11-25).** Three files not used by any screen were moved to `archive/media/`, outside the build: `VID-AST-WELCOME-01.mp4` (V05), `POSTER-VID-AST-WELCOME-01.jpg` and `STILL-CORRIDOR-01.jpg` (2.35 MB). Their manifest entries are kept with status `archived`; see `archive/README.md` to restore.
11. **Re-recorded narration (2026-11-30).** `AUDIO-S03-01`, `AUDIO-S03-02`, `AUDIO-S04-03`, `AUDIO-S04-05`, `AUDIO-S04-06` and `AUDIO-S05-FB-A` were replaced with the corrected scripts, verified word for word by local speech-to-text; captions and on-screen timings follow the new recordings (`docs/narration-changes.md`).
12. **Regenerated clips (2026-11-25).** V02A, V02B, V03, V05, V10 and the farewell clip (VID-SERVICE-01) were replaced by regenerated versions with the same dialogue. V05 returned from the archive to SC-AST-01; its poster came back with it, and the old still `STILL-CORRIDOR-01.jpg` stays archived.
13. **Re-recorded narration and new clips (2026-12-02, review of 2.12).** Fifteen recordings and two clips (`VID-REC-REFERRAL-01`, `VID-REC-CLOSING-01`) were added. Speech-to-text was not available in that session: the recordings were identified by comparing their sound with the ones they replace and by delivery order, the clips by visual review. Their captions are `script-aligned` and still need a word-for-word check (`docs/narration-changes.md`).
14. **Opening scenes by role (2026-12-03).** Five clips added for the opening scenes of the assistant, the dentist and the hygienist (S10–S12). Their dialogue was checked by local speech-to-text (a Hebrew Whisper model) and their captions are that transcription. `VID-AST-COMPARE-A-01` is cropped to hide a burned-in subtitle. With S05 removed and SC-CLN-01 archived, the four feedback recordings of SC-CLN-01 (`AUDIO-S06-CLN1-*`) moved to `archive/media/`; its two clips stay in use in S11.
15. **"Meet Yossi" for the opening scenes by role (2026-12-03).** `AUDIO-S10-01`, `AUDIO-S11-01` and `AUDIO-S12-01` added as delivered (MP3, 44.1 kHz mono, 128 kb/s, like the other recordings). Each matches its script word for word by local speech-to-text; captions are that transcription and the on-screen lines are timed to its words.
16. **The assistant's scene (2026-12-03).** Yossi's request is now a clip of its own (`VID-AST-REQUEST-01`) and plays before the two versions, as in S11 and S12; version B was replaced by a clip of the preferred response alone. Both checked by local speech-to-text. The new version B shows Yossi without the bib and the room from another angle.
