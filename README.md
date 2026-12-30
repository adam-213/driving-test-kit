# Offline Slovak driving-theory practice kit

**Try it online: https://adam-213.github.io/driving-test-kit/**

**Vlastná kópia na vašom účte GitHub:** [návod v troch krokoch](vlastna-kopia/NAVOD.md) (host your own copy; guide in Slovak)

Open **autoskolatest-offline.html** in a desktop browser. That one file includes all questions, answer choices and images needed by the app. It works offline without an account, API key, installation or hosting. The interface and questions are Slovak.

`index.html` is the same app for web hosting such as GitHub Pages. It loads pictures from `images/` and `official_images/` as needed instead of embedding them, so keep it beside those folders.

## Use the test

- **Rozšírená** uses reviewed questions from the expanded bank. Most questions have four banked distractors; approved two-option exceptions use both wrong answers. The test randomly selects two, adds the source correct answer, and shuffles the three choices.
- **Len verejné testy MV SR** uses the original 956 public-test IDs and their original three choices. The selected licence category applies to both modes.
- **Skupina vodičského oprávnenia** filters by A, B, BE, C, CE, D, DE or T, with B selected initially. **Všetky skupiny** includes every eligible category. A blank category cell in the PDF applies to every category. The displayed pool count updates with category, mode and topic.
- Choose **40 questions** for the source exam's ten-topic proportions and a 100-point total. Other counts from 1 to 200 are available, including practice within one topic.
- **Kód testu** is the random seed. The same code, settings and bank version reproduce the questions and choice order. Change the code to rotate choices.
- **Menej podobných otázok** spreads questions across lexical clusters and reduces repeated illustrations and very similar stems. It is a soft preference, not a difficulty estimate.
- The optional timer is 30 minutes. Answers remain editable until submission; expiry submits the test. Results show scores and the correct answers.
- **Otázky z PDF** contains every original PDF question and correct answer, including rows excluded from scored tests.
- Local browser storage remembers the most recent test when available. Unfinished tests offer **Pokračovať v poslednom teste**; submitted tests offer **Zobraziť výsledok posledného testu**. The last question’s next button becomes **Ukončiť a vyhodnotiť**. No answers are transmitted anywhere.

`example-40-questions.html` is a printable test with seed `first-drive`. Expand its answer key before printing if you want the answers included.

## Coverage and answer provenance

| Dataset | Records | Meaning |
|---|---:|---|
| Original PDF | 1,416 | Every numbered source row, across 94 pages and ten topics |
| Public practice bank | 956 | Distinct public question IDs with their original three choices |
| Newly converted PDF rows | 471 | PDF rows without a confirmed public-question link |
| Expanded canonical bank | 1,427 | 956 public IDs plus 471 added PDF IDs |
| Banked distractors | 5,704 | Four normally; two for 09-135 and 09-010 |

The counts are not one-to-one: public IDs include variants, and some source rows are duplicates. Every one of the 1,416 PDF rows has an explicit link to one or more canonical questions. Original source wording and correct answers are preserved. Source images are used directly; illustrations are not generated.

Luna drafted missing distractors and two additional candidates for existing public questions. Terra independently reviewed the choices, inspected image questions, and replaced candidates that were true, duplicated another option, failed to fit the question, or depended on an unsupported interpretation. Some existing public distractors also required replacement in the expanded mode; the original mode preserves the historical public choices.

Each distractor records its text, rationale, origin and review status. Historical `author_flags` may have been resolved during review; `ready_for_quiz` and `review_notes` record the final disposition. `official` means unchanged public-source text, `ai_luna` means an unchanged generated candidate, and `ai_terra_revision` means Terra wrote or revised it, and `ai_codex_revision` identifies subsequent Codex repairs. Reasons are in English; questions and options are in Slovak. A wrong response to a negative question may itself be a true statement.

**AI review is not expert certification or a current-law audit.** Rows with a concrete unresolved problem retain four candidate answers in the data and Excel, but `ready_for_quiz` is false and the sampler excludes them. The final bank has **1,421 ready questions, six confirmed exclusions and no pending review decisions**; category B has **1,095 ready questions**. Exact counts and issues are in `data/expanded_audit.json` and `data/review_issues.json`. Five source PDF questions refer to signs that are absent from the PDF itself: 02-021, 02-024, 02-025, 02-026 and 02-042.

## Reuse the data

`slovak-driving-question-bank.xlsx` contains four filterable sheets:

- **Questions:** one row per canonical question, the correct answer, wrong_1 through wrong_4, category labels, image path, verified PDF references, and review status.
- **Distractors:** one row per wrong option, joined by question_id, with its rationale and provenance.
- **PDF_Source:** all 1,416 original extraction records, with canonical links. Structured values are serialized as JSON.
- **Readme:** column meanings, source URLs and reuse notes.

`data/expanded_bank.json` is the main machine-readable dataset. Canonical IDs such as `1862` retain public IDs. IDs such as `pdf-01-001` identify newly converted PDF rows. PDF IDs such as `01-001` identify the source row; never join records by answer text alone. `data/questions.csv` is a flat UTF-8 export with the same four wrong-answer columns.

Image paths are relative to this kit folder. Keep `images/` and `official_images/` alongside the workbook/data if another program needs the images. The workbook uses paths rather than embedding hundreds of pictures. The standalone HTML embeds them all.

When building another test app, select only `ready_for_quiz: true` rows, preserve the keyed correct answer, sample two distinct distractors from four (or use both in a two-option record), then shuffle all three choices. Respect category filters and topic proportions. The source PDF is a March 2023 snapshot and is not a live database.

## Law-change markers

Eight PDF-only questions no longer match the law in force since 1 September 2026 (Act 131/2026). They stay in the tests and are still scored against the PDF answer, but carry a visible “Zmena zákona” marker; the explanation appears after submission. The PDF browser marks them too. Notes live in `data/law_changes.json`, keyed by PDF row. After editing, run `integrate_distractors.py` and `build_html.py`. This was a targeted check, not a full current-law audit. The workbook and CSV do not carry these markers.

## Topic proportions

| Topic | PDF rows | Questions in a 40-question test | Points each |
|---|---:|---:|---:|
| Traffic rules | 525 | 8 | 3 |
| Priority and speed | 75 | 2 | 3 |
| Signs and devices | 188 | 8 | 2 |
| Intersections | 80 | 4 | 4 |
| Accidents | 28 | 1 | 2 |
| Driving theory | 92 | 3 | 2 |
| Documents and time rules | 69 | 2 | 1 |
| Vehicle operating conditions | 59 | 2 | 1 |
| Safe driving | 158 | 8 | 3 |
| Construction and maintenance | 142 | 2 | 1 |
| **Total** | **1,416** | **40** | **100 points total** |

The scored app filters questions for all eight categories above, using the same topic proportions. This is not a separately verified complete exam blueprint for every category. Five public records have no verified PDF link: their category scope is unknown, rather than a blank PDF cell. They retain their established B eligibility and appear under “all”; they are not automatically included in other categories. The topic and scoring rules were checked against § 18 for the version effective 1 September 2026 through 31 March 2027.

## Verified references and source differences

Public question **1862** links only to **04-050, PDF page 60 / printed page 58**. The earlier links to 04-005 and 04-069 were incorrect: their diagrams differ despite identical correct-answer text.

Reference revision 2 examined all 309 cases where either source had an image: 304 received a checked reference (188 visually reviewed and 116 with close rendered-image correspondence), while five unconfirmed references were suppressed. It removed 57 incorrect or redundant associations. Identical illustrated duplicates use one canonical PDF reference. `data/reference_verification.json` records the source-pinned checks. Saved tests refresh these references while preserving answer order and user responses.

Two material PDF/public differences remain explicit:

| Public ID | PDF row | Difference |
|---|---|---|
| 2000004 | 01-451 | The PDF says cyclists younger than 10; public practice says younger than 15. |
| 1521 | 01-522 | The public green-arrow answer expressly adds stopping first, which the PDF answer omits. |

The historical PDF text remains in PDF_Source and study mode; the corresponding public record retains its public key. This is not a comparison of every answer against current legislation.

## Scripts and rebuilding

Only the command-line scripts need Node.js or Python. The delivered app needs neither.

```bash
node scripts/generate_test.cjs --category B --count 40 --seed exam-1 --output my-test.html
node scripts/generate_test.cjs --count 30 --seed exam-2 --output practice-30.html
node scripts/generate_test.cjs --count 20 --topic 3 --seed signs-1 --output signs.html
node scripts/generate_test.cjs --mode official --count 40 --seed original-1 --output original-test.html
node scripts/test_engine.cjs
node scripts/test_rotation.cjs
node scripts/test_expanded.cjs
node scripts/test_categories.cjs
```

The browser and CLI share `scripts/engine.cjs`. The sampler uses source topics, quotas, character TF-IDF clustering, and image duplicate detection. It does not call an embedding service or LLM. Generation and review were one-time authoring work; there is no per-test AI expense.

- `python scripts/build_html.py` rebuilds the standalone app and `index.html` from the expanded bank and local images (standard library).
- `python scripts/extract_pdf.py source.pdf .` re-extracts the PDF (PyMuPDF).
- `python scripts/build_bank.py` rebuilds the original reconciled public/PDF bank (scikit-learn and source-pinned reference review).
- `python scripts/integrate_distractors.py authoring` validates and merges the included authoring/review records into the expanded bank (scikit-learn).
- `scripts/build_workbook.mjs` builds the XLSX using `@oai/artifact-tool`; the delivered XLSX is readable without that library.

Changing source text or images requires renewed reference and answer review. Re-extraction does not update the public snapshot. `authoring/` preserves drafts, input records, independent review records and instructions for reproducibility; the expanded bank contains the final selected options.

## Sources and limitations

- `source.pdf`: the supplied police PDF, metadata dated 15 March 2023; source hash in `data/bank.json`.
- Public practice page: https://www.minv.sk/egovinet02/PCPZobrazFile?fileName=test2.html
- Public data asset: https://www.minv.sk/egovinet02/PCPZobrazFile?fileName=pcpfiles/data5.js
- Exam rules, § 18: https://static.slov-lex.sk/static/SK/ZZ/2009/9/20260901.html

Public data and images were retrieved on 6 November 2026. `data/official_tests_sk.json` preserves the 100 Slovak practice tests used. Question and image content is attributed to MV SR / Policajný zbor; this interface and generated answer bank are not endorsed by them.

`VALIDATION.md` records checks and limitations. The answer key is present inside the offline files and can be inspected; this tool is intended for self-study.

## User review follow-up

Official source answers are retained for exam preparation even when simplified. The remaining distractors in all 27 reinstatement candidates were individually checked; 51 final options carry Codex revision provenance. Exception notes for 07-036, 08-005 and 08-006 are informational and appear after submission and in the workbook review_notes.

Confirmed exclusions: 02-021, 02-024, 02-025, 02-026 and 02-042 (missing source signs), plus 07-032 (outdated answer, instructor clarification pending).

09-135 uses two authored alternatives checked against the permitted ABS pairings in §11(3)(a–b) of Decree134/2018. These are not represented as original exam distractors. Source: https://static.slov-lex.sk/static/SK/ZZ/2018/134/20250101.print.html

09-010 / public2159 has been reduced to its two original wrong responses, “nemení sa” and “klesá”. The two-option exception is accepted and included in expanded tests. Its source answer “stúpa” is accepted. No other question requires a new review decision.

## Answer-origin debug overlay

In the browser console, run `quizDebug(true)` (or `quizDebug()`). Once the test is submitted, open answer review: original official wrong options have a blue edge and “Oficiálna nesprávna možnosť · MV SR”; generated or revised ones have a purple edge and an AI/model label. The correct choice is labelled as the source answer. Labels follow the answer text even when choices rotate or shuffle.

Run `quizDebug(false)` to hide the overlay. It never appears during an unfinished test and resets when the page reloads. Existing saved tests without a mode setting retain original-choice provenance. In original mode, every wrong option is labelled official, even if that text was replaced in the expanded bank. The 09-135 alternatives are labelled AI; the 09-010 alternatives are official.
