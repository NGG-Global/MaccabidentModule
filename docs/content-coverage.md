# Content coverage

All learner-facing content is DRAFT until Maccabident approves it. This report separates what comes from supplied or source material from what was written for the build ("proposed"), and lists the gaps that remain.

**Scope (24.11):** the service concept and behaviours only; S07 "איך אנחנו לומדים ומשתפרים" is removed (see `archive/README.md`).

**Sources:** `docs/good_hands_spec/` (01 content master from the Maccabident deck, 02 learning design, 03 scenario bank) and the supplied narration and video, which are treated as the source of truth for wording.

## By screen

| Screen | Learning objective (02) | Narration | Supplied / source content | Proposed content |
|---|---|---|---|---|
| S00 Opening | — | Supplied | Narration; V01 arrival video | Kinetic on-screen lines (condensed from the narration) |
| S01 Role | — | Supplied | Narration; three roles (01), now offered as four: dentists and hygienists are chosen separately | — |
| S02 Two experiences (reception) | Identify how service behaviour changes the experience | Supplied | Narration; V02A and V02B; question wording (stakeholder brief) | Written feedback for each answer |
| S10–S12 Two experiences (assistant, dentist, hygienist) | As S02 | Supplied: "Meet Yossi" recorded for each (3.12); the question narration is S02's; the three share the explanation `AUDIO-S02-03`; S02 has its own, `AUDIO-S02-03-REC` (8.12) | The clips and the intro narration (3.12) | Intro lines, the three questions and their feedback (`proposed`) |
| S03 Values | 1. Identify the three values and link behaviours to them (on screen: "להכיר את שלושת עקרונות השירות ולזהות איך הם באים לידי ביטוי בעבודה", since the screen has no activity; review of 23.12) | Supplied | Narration; values and sub-values (01, p. 8) | A screen to watch since the review of 23.12: the matching exercise (six actions) and its two recordings are archived (`archive/content/screens/S03-exercise.json`, `archive/media/`) |
| S04 Journey | 2. Order and identify the five touchpoints (on screen: "להכיר ולזהות", since the chapter has no ordering activity; review of 7.12) | Supplied (stations 3 and 5 re-recorded 2026-11-30) | Narration; touchpoints and behaviours (01, pp. 9–15) | Short key points condensed from the narration |
| S06 Role cases | 3 and 4 (handover, explanation, follow-up) | **Supplied** for all six cases | Scenarios SC-COM-01 (now the first reception case), SC-REC-01/02, SC-AST-01/02, SC-CLN-02 (03); SC-CLN-01 became the dentist's opening scene (S11) and is archived; feedback narration; V06, V07, V10 | Answer wording where 03 gives only an outline, worded to match each feedback recording; Yossi's question in SC-REC-01 and SC-CLN-01 |
| S08 Assessment | All objectives, new situations | Supplied for the result (8.12); the questions have none | Structure: 5 decisions, 2 shared + 3 role, 20 points each, pass at 80 (02, a development target) | **All 14 questions** (2 shared; 4 for reception and assistants, of which 3 are drawn; 3 each for dentists and hygienists, two of them shared), each grounded in a behaviour from 01 with its source pages, and marked `proposed: true`. Q-S08-10 was archived in the review of 7.12 (it overlapped journey station 2) |
| S09 Conclusion | — | Supplied (10.12) | Narration; three values (01); V04 farewell video | On-screen wording of the closing sequence, timed to the narration |

## Coverage required by 03 (per role)

| Requirement (03) | Reception | Assistants | Clinicians |
|---|---|---|---|
| Receiving / opening | S04; S08 Q-S08-04, Q-S08-12 | S04; S08 Q-S08-06 | S04 (station 2) |
| Empathy or personal adaptation | SC-COM-01, S02 | S10, SC-AST-01, Q-S08-07 | S11 (dentists), S12 (hygienists) |
| Closing the loop | SC-REC-01 (after the doctor's referral), Q-S08-03, Q-S08-05 | S04, Q-S08-13 | SC-CLN-02, Q-S08-15 (hygienists) |
| Follow-up / continuity | SC-REC-02 (keeping a promise to update from the waiting list) | Q-S08-08 | S04 (station 5) |
| Privacy or expectation setting | SC-REC-02, Q-S08-01, Q-S08-03 | Q-S08-01, SC-AST-02 | Q-S08-01, Q-S08-11, Q-S08-14 (dentists) |

Every role covers all five requirements, partly through the shared core, as 03 allows.

## Gaps

1. **Narration for S09** was supplied on 10.12 (`AUDIO-S09`); the closing sequence follows its words. S08 has narration for the result (8.12). Two recordings wait for a new take: `AUDIO-S05-02`, still in the singular, and `AUDIO-S06-AST1-01`, which says "פונה אליה" where the screen says "פונה אליכם" (`narration-changes.md`).
1. **Objective 5 (measurement) is out of scope.** At the client's request (24.11) the section on how service is measured was removed; the survey is mentioned once, in journey station 5. S07 is kept in `archive/`.
2. **Assessment questions need SME approval.** The 14 questions were written for the build; the 02 learning design and the 03 scenario bank require approval before use. Reception and assistants may get a different question on a retry (3 of 4); dentists and hygienists get the same three, reordered.
3. **Pass rule.** 80/100, unlimited attempts and no partial credit are development targets, not a Maccabident decision. Whether a missed critical question (privacy) should block a pass needs a professional decision; today it is highlighted in the review only.
4. **Answer wording in S06** where 03 gives only an outline, and Yossi's unrecorded questions, are proposed wording.
5. **Hygienists** are a role of their own. They share the clinician scenarios with dentists; in the assessment each role has a question of its own and two shared ones (review of 7.12). Scenarios of their own can be added through `src/content/roles.json` without code changes (README, Roles and content tracks); whether they need them is open (07).
6. **Captions** are hand-corrected machine transcription, pending comparison with the approved scripts.
7. **Completion certificate and LMS reporting** are not implemented; the LMS adapter is a seam with a no-op default.
