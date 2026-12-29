import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Workbook, SpreadsheetFile } from '@oai/artifact-tool';

// Run from a temporary directory with node_modules linked to the Codex runtime.
// Usage: node build_workbook.mjs [expanded_bank.json] [output_directory]
const kitRoot = process.env.DRIVING_KIT_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputPath = process.argv[2] || path.join(kitRoot, 'data/expanded_bank.json');
const outputDir = process.argv[3] || path.resolve(kitRoot, '../../outputs/driving-bank');
const bank = JSON.parse(await fs.readFile(inputPath, 'utf8'));
const source = JSON.parse(await fs.readFile(path.join(kitRoot, 'data/quiz_bank.json'), 'utf8'));
const questions = Array.isArray(bank) ? bank : (bank.questions || bank.canonical_questions);
if (!Array.isArray(questions) || !questions.length) throw new Error('Input must contain a nonempty questions array');
const pdf = bank.pdf_questions || source.pdf_questions;
if (!Array.isArray(pdf) || !pdf.length) throw new Error('PDF source records missing');
const pdfMap = new Map(pdf.map(p => [String(p.id), p]));
const str = v => v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : v;
const arr = v => Array.isArray(v) ? v : [];
const distractorsOf = q => arr(q.distractors || q.wrong_answers || q.wrong).map((d, i) => typeof d === 'string' ? {text:d} : d);
const qCols = ['id','topic','question','correct_answer','wrong_1','wrong_2','wrong_3','wrong_4','groups','groups_basis','image_path','pdf_ids','pdf_pages','printed_pages','source_kind','source','match_status','review_status','review_notes','author_flags','eligible_b_from_pdf','ready_for_quiz'];
const dCols = ['question_id','position','wrong_answer','reason','origin','review_status'];
const qRows = [], dRows = [];
const ids = new Set();
for (const q of questions) {
  const id = String(q.id ?? '');
  if (!id || ids.has(id)) throw new Error(`Missing or duplicate question id: ${id}`);
  ids.add(id);
  const ds = distractorsOf(q);
  if (![2,4].includes(ds.length)) throw new Error(`Expected two or four distractors for ${id}; found ${ds.length}`);
  const refs = arr(q.pdf_matches || q.pdf_ids).map(x => typeof x === 'object' ? x.id : x);
  const matched = refs.map(x => pdfMap.get(String(x))).filter(Boolean);
  const pages = [...new Set(matched.map(x => x.pdf_page).filter(x => x != null))];
  const printed = [...new Set(matched.map(x => x.printed_page).filter(x => x != null))];
  const vals = ds.map(d => d.text ?? d.answer ?? d.wrong_answer ?? '');
  qRows.push([id,q.topic ?? '',q.question ?? '',q.correct_answer ?? q.answer ?? '',...Array.from({length:4},(_,i)=>vals[i] ?? ''),arr(q.groups).join(', '),q.groups_basis ?? '',q.image_path ?? q.image ?? '',refs.join(', '),pages.join(', '),printed.join(', '),q.source_kind ?? q.kind ?? '',q.source ?? '',q.reference_verification ?? q.match_status ?? '',q.review_status ?? '',[...arr(q.review_notes),...(q.practice_note?[q.practice_note]:[])].join(' | '),arr(q.author_flags).join(' | '),q.eligible_b_from_pdf ?? '',q.ready_for_quiz ?? ''].map(str));
  ds.forEach((d,i)=>dRows.push([id,i+1,vals[i],d.reason ?? d.explanation ?? '',d.origin ?? d.source ?? '',d.review_status ?? d.review ?? ''].map(str)));
}
const pdfCols = [...new Set(pdf.flatMap(p => Object.keys(p)))];
const pdfRows = pdf.map(p=>pdfCols.map(k=>str(p[k])));
const wb = Workbook.create();
const col = n => { let s=''; for(n++;n;n=Math.floor((n-1)/26)) s=String.fromCharCode(65+(n-1)%26)+s; return s; };
function tableSheet(name, headers, rows, widths, tableName) {
  const sh=wb.worksheets.add(name); sh.showGridLines=false;
  const last=col(headers.length-1), end=rows.length+1;
  sh.getRange(`A1:${last}1`).values=[headers];
  for(let i=0;i<rows.length;i+=250) sh.getRangeByIndexes(i+1,0,Math.min(250,rows.length-i),headers.length).values=rows.slice(i,i+250);
  const all=sh.getRange(`A1:${last}${end}`);
  all.format.font={name:'Arial',size:10};
  all.format.verticalAlignment='top'; all.format.wrapText=true;
  sh.getRange(`A1:${last}1`).format={fill:'#163B59',font:{name:'Arial',size:10,bold:true,color:'#FFFFFF'},wrapText:true,verticalAlignment:'center'};
  sh.getRange(`A1:${last}1`).format.rowHeight=30;
  headers.forEach((h,i)=>{sh.getRange(`${col(i)}:${col(i)}`).format.columnWidth=widths[h] || 20;});
  // Estimate wrap at the actual selected widths and group runs with equal heights.
  // Excel can display up to 409 points per row; text remains available in the cell.
  const rowHeights=rows.map(row=>Math.min(400, Math.max(30, 14 * Math.max(...row.map((v,i)=>{
    const width=widths[headers[i]] || 20;
    return String(v ?? '').split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(line.length/Math.max(5,width-3))),0);
  })) + 8)));
  for(let i=0;i<rowHeights.length;){let j=i+1; while(j<rowHeights.length && rowHeights[j]===rowHeights[i]) j++;
    sh.getRange(`A${i+2}:${last}${j+1}`).format.rowHeight=rowHeights[i]; i=j;}
  sh.freezePanes.freezeRows(1);
  const table=sh.tables.add(`A1:${last}${end}`,true,tableName); table.showFilterButton=true;
  return sh;
}
const wide={question:60,correct_answer:55,wrong_1:45,wrong_2:45,wrong_3:45,wrong_4:45,wrong_answer:60,reason:52,answer:60,source:34,image_path:40,review_notes:55,author_flags:45,question_bbox:30,answer_bbox:30};
tableSheet('Questions',qCols,qRows,wide,'QuestionsTable');
tableSheet('Distractors',dCols,dRows,wide,'DistractorsTable');
tableSheet('PDF_Source',pdfCols,pdfRows,wide,'PDFSourceTable');
const readme=wb.worksheets.add('Readme'); readme.showGridLines=false;
const info=[
  ['Field / sheet','Meaning'],
  ['Questions','One canonical question per row. id is the stable join key.'],
  ['correct_answer','The source answer. wrong_1 through wrong_4 mirror the ordered Distractors rows.'],
  ['Distractors','One wrong answer per row. Join question_id to Questions.id; position matches wrong_1 through wrong_4.'],
  ['reason, origin, review_status','Explanation, provenance and review state as supplied in the expanded bank. Blank means no value was supplied.'],
  ['PDF_Source','Original PDF extraction records. Arrays and objects are serialized as JSON; these cells preserve structured source values.'],
  ['pdf_ids, pdf_pages, printed_pages','Matched PDF identifiers and page numbers. Multiple values are comma-separated. Pages are derived from PDF_Source.'],
  ['groups, groups_basis','Vehicle groups supplied on the canonical record, comma-separated. An empty list means all groups when a PDF reference is verified; scope is unknown without one. groups_basis records the source.'],
  ['image_path','Path relative to the driving-test-kit folder. Prefix it with the location of that folder to load the image.'],
  ['source_kind, source, match_status','Source and matching metadata supplied on the canonical record.'],
  ['review_notes, author_flags','author_flags are historical draft flags and may have been resolved. ready_for_quiz and review_notes record the final disposition. Multiple entries are separated by a vertical bar.'],
  ['eligible_b_from_pdf, ready_for_quiz','Boolean values supplied by the bank. Blank means no value was supplied.'],
  ['Review','Generated distractors require review. Blank cells are missing data, not additional answers.'],
  ['Quiz inclusion',`${questions.length} questions have four banked candidates except explicit two-option cases (wrong_3 and wrong_4 blank). ${bank.metadata?.quiz_ready_count ?? questions.filter(q=>q.ready_for_quiz).length} are quiz-ready and ${bank.metadata?.needs_review_count ?? questions.filter(q=>!q.ready_for_quiz).length} are excluded or awaiting review. Flagged rows are excluded from scored expanded tests.`],
  ['Review method',bank.metadata.review_method],
  ['Practice page',source.provenance?.practice_page || ''],
  ['Practice data',source.provenance?.practice_data || ''],
  ['Exam rules',source.provenance?.exam_rules || ''],
  ['PDF source','Extracted source records are in PDF_Source; see expanded_bank.json provenance for source metadata.'],
  ['Input file',path.basename(inputPath)],
  ['Counts',`${qRows.length} questions; ${dRows.length} distractors; ${pdfRows.length} PDF source records.`],
];
readme.getRange(`A1:B${info.length}`).values=info;
readme.getRange(`A1:B${info.length}`).format.font={name:'Arial',size:10};
readme.getRange('A1:B1').format={fill:'#163B59',font:{name:'Arial',size:10,bold:true,color:'#FFFFFF'}};
readme.getRange(`A1:B${info.length}`).format.wrapText=true;
readme.getRange(`A1:B${info.length}`).format.verticalAlignment='top';
readme.getRange('A:A').format.columnWidth=29; readme.getRange('B:B').format.columnWidth=100;
readme.getRange(`A1:B${info.length}`).format.rowHeight=32; readme.freezePanes.freezeRows(1);
wb.recalculate();
await fs.mkdir(outputDir,{recursive:true});
const previewDir = process.env.WORKBOOK_PREVIEW_DIR || '/tmp/driving_workbook_builder/previews';
await fs.mkdir(previewDir,{recursive:true});
for (const name of ['Questions','Distractors','PDF_Source','Readme']) {
  const result=await wb.inspect({kind:'table',range:`${name}!A1:F4`,include:'values,formulas',tableMaxRows:4,tableMaxCols:6,maxChars:3000});
  console.log(name,result.ndjson);
  const preview=await wb.render({sheetName:name,range:name==='Readme'?`A1:B${info.length}`:'A1:F4',scale:1,format:'png'});
  await fs.writeFile(`${previewDir}/${name}_preview.png`,new Uint8Array(await preview.arrayBuffer()));
}
const longIndex=qRows.reduce((best,row,i)=>String(row[2]).length+String(row[3]).length>String(qRows[best][2]).length+String(qRows[best][3]).length?i:best,0)+2;
for (const [tag,range] of [['questions_long_stem',`A${longIndex}:D${longIndex}`],['questions_long_answers',`E${longIndex}:H${longIndex}`]]) {
  const preview=await wb.render({sheetName:'Questions',range,scale:1,format:'png'});
  await fs.writeFile(`${previewDir}/${tag}.png`,new Uint8Array(await preview.arrayBuffer()));
}
const errors=await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:30},summary:'formula error scan'});
console.log(errors.ndjson);
const file=await SpreadsheetFile.exportXlsx(wb);
await file.save(`${outputDir}/slovak-driving-question-bank.xlsx`);
console.log(JSON.stringify({questions:qRows.length,distractors:dRows.length,pdf_source:pdfRows.length,output:`${outputDir}/slovak-driving-question-bank.xlsx`}));
