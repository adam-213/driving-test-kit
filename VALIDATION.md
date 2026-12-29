# Validation record — 6 November 2026

Passed:

- All 1,416 extracted PDF rows have nonempty questions and answers, unique topic/row IDs, continuous numbering within each topic, and valid category labels.
- The PDF source hash in the extracted data matches the bundled original PDF.
- All 335 image-bearing PDF question rows were identified; an independent image-centre check found no missed prompt images. Representative crops were visually inspected for legibility and answer-column exclusion.
- All 240 unique downloaded public-test images successfully decoded and verified. Every referenced image in both banks exists.
- Every one of the 956 official MCQs has three distinct text choices, and its stored correct index selects its official answer. Repeated appearances across 100 sample tests had consistent wording, image, correct answer and choice set.
- The sampler passed 250 independent 40-question cases: exact official topic quotas, 100-point totals, no repeated question IDs, and correct answer identity after shuffling.
- Variable sizes of 1, 10, 30, 75, 200 and 956 passed; identical seeds/settings reproduce identical output; over-capacity requests fail explicitly.
- The browser application's JavaScript executed in a DOM test environment. Checks passed for starting tests, answering, navigation, local storage writes, 100/100 and zero scoring, locking reviewed answers, showing a version discrepancy, searching all 1,416 PDF rows, displaying embedded intersection-image URLs, pagination, 30-question mode, capacity errors and timer expiration.
- The standalone HTML has no external script or stylesheet dependencies. Images are embedded data URLs. Source links are optional outbound navigation.

Limitations:

- A visual browser run could not be completed: the local browser process was blocked by environment restrictions, and the available cloud browser disallowed local-file URLs. DOM execution checks do not verify browser layout, mobile rendering, printing, or image layout. The app's responsive CSS and print layouts have not been visually browser-verified.
- The correct-answer bank and official choices were preserved and cross-compared, not independently adjudicated against every currently effective traffic rule.
- Text matching alone is not accepted for image-question references. Public questions always use their own public-source image. Revision 2 checks image correspondence before displaying a PDF link, and suppresses five unconfirmed links.
- Topic weights and scores were verified from the current § 18 text. A complete exact simulator for every licence category, official difficulty calibration, and future source updates are outside this build.

The core regression test is included as `scripts/test_engine.cjs` and uses only Node.js built-ins. The DOM tests used jsdom as a temporary development dependency; it is not needed by the delivered app.

## Revision 2 regression checks

- ID 1862 links only to 04-050, PDF page 60. It is absent from the reverse links of 04-005 and 04-069.
- All 309 image-involved candidate mappings were checked: 188 by visual review, 116 by close rendered-image comparison, five left unconfirmed. Every linked image question has one canonical PDF row.
- The public answer choices, correct keys, 956-question test pool, and full 1,416-row PDF bank remain unchanged.
- The sampler tests still pass. DOM tests also verify that an old saved test containing the three incorrect candidate references now renders only the corrected reference, while preserving option order and user answers.

## Revision 3 — 7 November 2026

Completed authoring and review:

- Canonical expanded pool: 1,427 questions (956 public IDs plus 471 previously unlinked PDF rows). Every one of the 1,416 original PDF rows has at least one canonical link.
- Exactly 5,708 banked distractors: four per canonical question. Luna drafted 3,796 new candidates; Terra reviewed the complete sets and revised candidates and some original public options. The final option origins are 1,760 unchanged public options, 2,425 unchanged Luna candidates, and 1,523 Terra revisions.
- Every canonical stem, correct answer and image path matches its source record. All 350 image-bearing canonical questions have an independent image-review record. Five PDF questions refer to signs genuinely missing from the source pages; their omission was confirmed by rendering PDF pages 36–37.
- 1,394 questions are marked ready for expanded practice; 33 retain concrete unresolved source or interpretation issues and are excluded. Their four candidate options remain in the export. Category B has 1,083 ready canonical questions. See `data/review_issues.json` for the exact exclusions.
- The final review included a complete additional pass over the first 143 questions, targeted negative/threshold audits, and a 40-question diagram audit. Audit findings and recorded corrections are included under `authoring/audits/`.
- This is AI content review against the supplied source snapshots. It is not independent expert certification or proof that all source rules are currently effective. Flagged rows must not be relabelled ready merely to reach full quiz coverage.

Passed implementation/data checks:

- Complete unique ID coverage, exactly four normalized-distinct distractors, no exact normalized correct-answer or known valid-peer completion used as a reviewed distractor, valid per-option origins and nonempty rationales.
- Original public mode preserves the original 956 question records and choices. Source PDF records preserve all original question/answer/image/page fields.
- Both 250-case sampler suites passed: original and expanded modes preserve 40-question topic quotas, 100-point totals, unique IDs and correct-answer identity. All eligible expanded records are reachable when requesting the entire pool; oversized requests fail explicitly.
- Rotation fixtures cover all four distractors and all six possible pairs while always presenting one correct and two distinct wrong options. Identical seeds/settings reproduce choices. Flagged records are excluded.
- Saved-test restoration keeps valid shuffled choice order and user responses, refreshes metadata and rejects a choice set with no correct answer.
- ID 1862 still links only to 04-050 / PDF page 60. It does not appear in reverse links for 04-005 or 04-069. The old saved-test regression passes with the corrected reference.
- DOM checks passed for default expanded mode, the visible exclusion count, original mode, saved expanded-test reload, navigation, perfect/zero scoring, locked review, source discrepancy notes, all 1,416 study rows, embedded images, pagination, variable test sizes, capacity errors and timer expiry.
- The CSV export was parsed back and every ID, correct answer and all four distractors were compared with JSON.

The earlier visual-browser limitation still applies. DOM tests verify behavior but do not certify browser layout or printing. The spreadsheet has a separate rendered-preview and cell-level export check.

Spreadsheet export: all 1,427 IDs, questions, source correct answers and four options, all 5,708 distractor rows and all 1,416 PDF source rows were compared against the merged JSON. Recalculation and formula-error scanning passed. Rendered previews of all four sheets and the long question/answer row were inspected.

## Revision4: user review and remaining distractors

All27 reinstatement candidates were individually checked against their accepted official keys. Source questions and correct answers remain unchanged. Fifty-one final distractors carry Codex revision provenance, including replacement of competing correct answers, semantic duplicates, sentence-fragment repairs and the two legally checked ABS alternatives.

Current counts:1427canonical questions;5704distractors;1420ready;6confirmed exclusions;1pending user decision (09-010, two official wrong responses). The 09-135 two-option exception is implemented. Informational exceptions notes exist for07-036,08-005,08-006.

Passed original and expanded sampler suites, fixed-two and four-option rotation tests, unchanged correct keys, source coverage, legacy reference regression, DOM navigation/scoring/restore tests and CSV/XLSX correspondence checks. All four workbook sheets and original PDF_Source content are preserved.

## Revision 5 — category selection and answer-origin review

- Added A, B, BE, C, CE, D, DE, T and all-category selection to both test modes and the CLI. Blank category cells in verified PDF rows apply to every category. Five public questions with unknown PDF references retain their established B eligibility and all-category availability.
- Category tests derive expected membership independently from the original PDF rows. All 360 category/mode samples passed: membership, universal blank categories, exact 40-question topic quotas, 100-point totals, unique IDs, invalid category rejection and the B default.
- DOM checks passed for changing category and displayed pool size, saving the selected category, finishing on the last question (including a one-question test), cancelling an unfinished submission, and reopening completed results after reload.
- The console command `quizDebug(true)` marks answer provenance only during completed answer review. Tests cover shuffled mixed official/AI choices, toggling off, unchanged answers, original-mode choices replaced in the expanded bank, legacy saved tests, and both two-option exceptions. Correct answers retain source provenance.
- Existing original/expanded sampling, rotation, source/reference and DOM regression suites passed. Original question text, keys, diagrams and public answer choices remain unchanged.
- 09-010 / public 2159 is now included with its two original wrong choices. Current counts: 1,421 ready, six excluded, zero pending; category B has 1,095 ready questions. 09-135 retains two authored, legally checked alternatives, labelled AI rather than official.
- The Excel update preserves all four sheets and table extents. Every question, correct answer, option and readiness value matches JSON. Cell comparison confirms that only 2159's review status, notes and readiness, plus the Readme summary, changed. A rendered preview and formula-error scan passed.

The earlier visual-browser limitation remains: DOM behavior has been checked; layout and printing have not been visually browser-verified.

## Revision 6 — 29 December 2026: browser check and web version

- The app was run in Chromium at desktop and emulated iPhone 13 sizes: a complete 40-question test in each, with every displayed image decoded, no JavaScript errors and no horizontal overflow. This closes the earlier visual-browser limitation for screen layout in Chromium. Printing, Safari and Firefox remain unchecked.
- Fixed: moving between questions left small screens scrolled partway down the next one; the question grid appeared above the question on phones; choosing an answer dropped keyboard focus; side-by-side cards were misaligned; Slovak plurals for question counts.
- `build_html.py` now produces identical output for identical input, and also builds `index.html` for web hosting.
- Questions, answers and sampling are unchanged. All four regression scripts pass.

## Revision 7 — 29 December 2026: law-change markers

- Compared topics affected by Act 131/2026 with the consolidated Act 8/2009. Eight PDF-only questions have outdated answers: 01-015, 01-188, 01-363, 01-364, 01-446, 01-459, 01-462 and 02-058. They are marked in the app, not removed; keys and scoring are unchanged.
- The 90-of-100 pass mark was confirmed in § 18(14) of Decree 9/2009. The app does not reproduce the reserved questions for categories C and D in § 18(5)–(7).
