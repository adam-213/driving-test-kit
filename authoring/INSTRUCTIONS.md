# Distractor authoring contract

We are expanding an offline Slovak driving-theory question bank. This is authorized work. All source files are local. These outputs are intermediate checkpoints; root will publish the deliverables. Do not save your intermediate files to Library. Do not modify other agents' files. Do not spawn subagents.

Each input record gives immutable question, correct answer, exact image when applicable, existing official wrong options, and the number of NEW wrong options required (2 or 4). Your assigned output must cover every input ID exactly once. Preserve Slovak diacritics. Existing official choices are stored separately and do not belong in your generated list.

Read input in manageable chunks of approximately 30–45 rows, write completed chunks immediately, then continue until the entire assignment is done. Produce actual question-specific content using your language reasoning. Do not generate generic templates, random neighbouring answers, mechanical negations applied indiscriminately, or a script that merely promises to call an LLM later. A JSONL output file is required, not just an answer in chat.

Output each row as:
{"id":"...","generated":[{"text":"Slovak wrong answer","reason":"Short specific English explanation of why it conflicts with this question/source"},...],"author_flags":[],"image_inspected":true|false}

Quality requirements:
- Generate exactly `need` new wrong answers. Combined with the official choices, the desired bank has FOUR wrong options.
- Options must be plausible for someone learning, grammatically complete with the stem, similar in specificity and style to the correct answer, and substantively wrong for this exact question.
- Never modify the correct answer. Never reuse it, a paraphrase of it, an existing wrong answer, or another valid completion of the same stem as a new wrong option. `other_valid_completions` is a non-exhaustive list of known valid answers to repeated stems; every one is forbidden as a distractor.
- Do not turn another true duty into a wrong option for a broad stem such as "Vodič je povinný". Do not confuse "must" with "may", or a numeric maximum with a permitted lower value. Prefer explicit contradictory obligations or conditions, not another lawful action.
- Avoid overlapping alternatives, synonyms, nonsense, joke answers, "all/none of the above", references to option letters, and fabricated vehicles or signs absent from a diagram. Alternatives such as simultaneous movement can be used only where visibly wrong for the actual scene.
- EVERY image question requires viewing its actual image. Contact sheets for your partition are available and show IDs; use view_image on the individual file when signs, arrows, actors or lights are too small. Record image_inspected accurately. Never infer a junction from the words "green vehicle" or another generic correct answer.
- Treat the supplied correct answer as the source key for this dataset snapshot. Do not claim a current legal audit. If the source is ambiguous, outdated, self-contradictory, has insufficient visual detail, or cannot support four distinct plausible wrong options, record the specific issue in author_flags. Still make a best effort at four total candidates; a Terra reviewer will decide what can be used.
- Preserve official distractors but flag any obvious source option problem (semantic duplicate, could also be valid) for review.
- Reasons must be specific. "Incorrect because the correct answer is different" is not sufficient. Usually 8–20 English words suffice.

When finished, validate JSONL, ID coverage, exact per-row generated counts and normalized text uniqueness against the correct/official options. Report path, row count and flags to root. Root will assign independent Terra review; your own drafting checks are not independent validation.
