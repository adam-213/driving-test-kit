# Authoring record

Inputs contain immutable source text, correct keys and source-relative image paths. The image_absolute field records the original authoring workspace; when working elsewhere, resolve image relative to the kit folder.

Luna drafts are historical candidates and can contain errors that Terra later replaced. The reviews folder contains the final, merged independent review records. Use data/expanded_bank.json or the Excel workbook in an application, not the drafts.

Audit files record observations at the time of each audit. Initial audit findings were subsequently addressed by the final review passes; final_image_audit_resolutions.json records the diagram corrections. The final review_status and ready_for_quiz fields in expanded_bank.json are authoritative for inclusion. Historical draft flags do not override the final review disposition.

Rebuild the final dataset from the kit folder with:

```bash
python scripts/integrate_distractors.py authoring
python scripts/build_html.py
```

Changing correct keys or images requires renewed content and reference review.
