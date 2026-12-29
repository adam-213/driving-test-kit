import fs from 'node:fs/promises';
import path from 'node:path';
import {FileBlob,SpreadsheetFile} from '@oai/artifact-tool';
const root=process.env.DRIVING_KIT_ROOT,output=process.argv[2],previewDir=process.env.WORKBOOK_PREVIEW_DIR;
if(!root||!output||!previewDir)throw new Error('Set DRIVING_KIT_ROOT, WORKBOOK_PREVIEW_DIR and pass the existing workbook path.');
const bank=JSON.parse(await fs.readFile(path.join(root,'data/expanded_bank.json'),'utf8'));
const wb=await SpreadsheetFile.importXlsx(await FileBlob.load(output));
const sheet=wb.worksheets.getItem('Questions'),readme=wb.worksheets.getItem('Readme');
const before=sheet.getRange('A1:V1428').values,headers=before[0];
const qmap=new Map(bank.questions.map(q=>[q.id,q])),changed=[];
for(let i=1;i<before.length;i++){
 const row=before[i],q=qmap.get(String(row[0]));
 if(!q||row[2]!==q.question||row[3]!==q.answer)throw new Error('Source mismatch: '+row[0]);
 const next=[...row];
 for(const [key,value] of Object.entries({review_status:q.review_status,review_notes:[...q.review_notes,...(q.practice_note?[q.practice_note]:[])].join(' | '),ready_for_quiz:q.ready_for_quiz}))next[headers.indexOf(key)]=value;
 if(JSON.stringify(next.map(x=>x??''))!==JSON.stringify(row.map(x=>x??''))){
  sheet.getRange(`A${i+1}:V${i+1}`).values=[next];changed.push({id:q.id,row:i+1});
 }
}
readme.getRange('B14').values=[[`${bank.questions.length} questions; ${bank.metadata.quiz_ready_count} ready, ${bank.metadata.confirmed_exclusion_count} confirmed exclusions, ${bank.metadata.pending_user_review_count} pending user decision. 09-135 uses two authored, legally checked alternatives; 09-010 uses its two original alternatives. Both exceptions are included.`]];
wb.recalculate();
await fs.mkdir(previewDir,{recursive:true});
const preview=await wb.render({sheetName:'Readme',range:'A13:B15',scale:1,format:'png'});
await fs.writeFile(path.join(previewDir,'status.png'),new Uint8Array(await preview.arrayBuffer()));
const scan=await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#NUM!',options:{useRegex:true,maxResults:10},maxChars:500});
console.log(scan.ndjson);
await(await SpreadsheetFile.exportXlsx(wb)).save(output);
console.log(JSON.stringify({changed,questions:bank.questions.length,output}));
