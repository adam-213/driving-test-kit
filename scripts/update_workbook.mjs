import fs from 'node:fs/promises';
import path from 'node:path';
import {FileBlob,SpreadsheetFile} from '@oai/artifact-tool';
const root=process.env.DRIVING_KIT_ROOT;
if(!root)throw new Error('Set DRIVING_KIT_ROOT to the kit folder.');
const output=process.argv[2],inspectOnly=process.argv.includes('--inspect');
const wb=await SpreadsheetFile.importXlsx(await FileBlob.load(output));
const previewDir=process.env.WORKBOOK_PREVIEW_DIR||'/tmp/driving_revision4/previews';
await fs.mkdir(previewDir,{recursive:true});
const bank=JSON.parse(await fs.readFile(path.join(root,'data/expanded_bank.json'),'utf8'));
const qsheet=wb.worksheets.getItem('Questions'),dsheet=wb.worksheets.getItem('Distractors'),readme=wb.worksheets.getItem('Readme');
const oldRows=qsheet.getRange('A1:V1428').values;
const headers=oldRows[0],index=new Map(oldRows.slice(1).map((r,i)=>[String(r[0]),i+2]));
const targetRow=index.get('pdf-09-135');
if(inspectOnly){
 console.log((await wb.inspect({kind:'workbook,sheet,table',maxChars:2500,tableMaxRows:2,tableMaxCols:4})).ndjson);
 const p=await wb.render({sheetName:'Questions',range:`C${targetRow}:H${targetRow}`,scale:1,format:'png'});
 await fs.writeFile(`${previewDir}/before.png`,new Uint8Array(await p.arrayBuffer()));
 process.exit(0);
}
let changed=0;const qmap=new Map(bank.questions.map(q=>[q.id,q]));
for(const [id,row] of index){
 const q=qmap.get(id);if(!q)throw new Error(`Missing ${id}`);
 if(!q.review_decision)continue;
 const values=[...oldRows[row-1]];
 for(let i=0;i<4;i++)values[headers.indexOf(`wrong_${i+1}`)]=q.distractors[i]?.text||'';
 values[headers.indexOf('review_status')]=q.review_status;
 values[headers.indexOf('review_notes')]=[...q.review_notes,...(q.practice_note?[q.practice_note]:[])].join(' | ');
 values[headers.indexOf('ready_for_quiz')]=q.ready_for_quiz;
 qsheet.getRange(`A${row}:V${row}`).values=[values];
 // Fit only edited rows, preserving all unrelated row formatting.
 qsheet.getRange(`A${row}:V${row}`).format.rowHeight=Math.min(400,Math.max(60,14*Math.ceil(String(values[18]).length/52)+8));
 changed++;
}
const ds=bank.questions.flatMap(q=>q.distractors.map((d,i)=>[q.id,i+1,d.text,d.reason,d.origin,d.review_status]));
const table=dsheet.tables.items[0],style=table.style,name=table.name;
table.delete();
dsheet.getRange('A2:F5709').clear({applyTo:'contents'});
for(let i=0;i<ds.length;i+=250)dsheet.getRangeByIndexes(i+1,0,Math.min(250,ds.length-i),6).values=ds.slice(i,i+250);
const replacement=dsheet.tables.add(`A1:F${ds.length+1}`,true,name);replacement.style=style;replacement.showFilterButton=true;
// Fitted heights for the affected normalized table after removed options shift rows.
for(let i=0;i<ds.length;i++)dsheet.getRange(`A${i+2}:F${i+2}`).format.rowHeight=Math.max(30,14*Math.max(Math.ceil(ds[i][2].length/57),Math.ceil(ds[i][3].length/49))+8);
readme.getRange('B3').values=[['The source answer is unchanged. wrong_1 through wrong_4 mirror Distractors; intentional two-option exceptions leave wrong_3 and wrong_4 blank.']];
readme.getRange('B13').values=[['Official source keys are accepted for exam preparation. Distractors are reviewed separately; exclusion and unresolved-decision notes remain in review_notes.']];
readme.getRange('B14').values=[[`${bank.questions.length} questions; ${bank.metadata.quiz_ready_count} ready, ${bank.metadata.confirmed_exclusion_count} confirmed exclusions, ${bank.metadata.pending_user_review_count} pending user decision. 09-135 uses two authored, legally checked alternatives; 09-010 uses its two original alternatives. Both exceptions are included.`]];
readme.getRange('B15').values=[[bank.metadata.review_method]];
readme.getRange('B21').values=[[`${bank.questions.length} questions; ${ds.length} distractors; ${bank.pdf_questions.length} PDF source records. ABS combinations checked against §11(3)(a–b): https://static.slov-lex.sk/static/SK/ZZ/2018/134/20250101.print.html`]];
for(const row of [3,13,14,15,21])readme.getRange(`A${row}:B${row}`).format.rowHeight=60;
wb.recalculate();
const actual=qsheet.getRange('A2:V1428').values;
for(const row of actual){const q=qmap.get(String(row[0]));if(row[2]!==q.question||row[3]!==q.answer)throw new Error(`Source changed ${q.id}`);for(let i=0;i<4;i++)if((row[i+4]||'')!==(q.distractors[i]?.text||''))throw new Error(`Option mismatch ${q.id}`);if(row[21]!==q.ready_for_quiz)throw new Error(`Status mismatch ${q.id}`);}
console.log((await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#NUM!',options:{useRegex:true,maxResults:10},maxChars:500})).ndjson);
for(const [label,sheet,range] of [['two_choices','Questions',`C${targetRow}:H${targetRow}`],['readme','Readme','A13:B21'],['distractors','Distractors','A1:F4']]){
 const p=await wb.render({sheetName:sheet,range,scale:1,format:'png'});
 await fs.writeFile(`${previewDir}/${label}.png`,new Uint8Array(await p.arrayBuffer()));
}
await (await SpreadsheetFile.exportXlsx(wb)).save(output);
console.log(JSON.stringify({updatedQuestions:changed,questions:actual.length,distractors:ds.length,output}));
