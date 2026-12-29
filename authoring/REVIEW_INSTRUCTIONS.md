# Independent Terra review

This is an independent substantive review of Luna-generated distractors for an offline Slovak driving-test bank. Read the authoring contract INSTRUCTIONS.md first. User authorized Luna drafting and Terra review. Do not spawn agents. Work only on your assigned reviews/partN.jsonl and optional owned review notes. Root handles final publication and artifacts.

Inputs: inputs/partN.jsonl (immutable stem, answer key, exact image, existing official wrong answers, other known valid stem completions) and drafts/partN.jsonl (Luna candidates). Read in chunks and checkpoint your output regularly. Inspect each image question using its exact image/contact sheet; do not judge illustrations solely from generic answer text. Validate every question in the partition, not a sample.

Combine existing_wrong with generated to form four wrong answers. Your job is to challenge each: could it also be correct; does it match the stem's grammar and logical quantifier; is it equivalent to another choice; does it invent an unseen vehicle; is it an implausible giveaway; is the reason actually sound? For numeric maximum questions, a lower lawful speed is not automatically a wrong maximum statement unless the wording specifies maximum. For repeated broad stems (driver must/must not), alternative real obligations are valid and cannot be used as wrong choices. Do not accept source official options blindly if they contain a concrete defect; you may replace a duplicate or accidentally correct source option, retaining the reason for the change. Never change the source question or its correct answer.

Repair weak/invalid candidates yourself with precise Slovak alternatives. Prefer repairing the set to merely flagging it. Avoid random-template generation. Aim for exactly FOUR plausible, materially distinct wrong answers, with reasons that explain why each is false in this exact question. The independent review is AI review, not certification of current law or expert approval. If the source itself makes a safe four-distractor set impossible, record the concrete unresolved issue; do not mark it reviewed merely to reach coverage.

Output JSONL schema, one row per input ID:
{"id":"...","distractors":[{"text":"Slovak wrong option","reason":"Specific concise English explanation","origin":"official|ai_luna|ai_terra_revision","review_status":"reviewed|needs_review"},... exactly four],"review_status":"reviewed|needs_review","review_notes":[],"image_inspected":true|false}

For an unchanged official option use origin official; for an unchanged Luna option use ai_luna; for any option you revise or add use ai_terra_revision. Existing official rationales must be substantive too. Review_notes should explain concrete repairs, source defects or unresolved issues, not generic self-approval. Mark image_inspected accurately.

Check full ID coverage, four options each, normalized distinctness across all wrongs and correct answer, no forbidden peer valid completions, correct origins, and actual review statuses. Send root progress every ~60 questions and final totals (reviewed, needs_review, revised options). Do not copy all questions into final chat; write the required file.
