const fs=require('fs'),path=require('path'),assert=require('assert'),E=require('./engine.cjs');
const root=path.resolve(__dirname,'..'),read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const bank=read('data/expanded_bank.json'),base=read('data/quiz_bank.json');
const byId=new Map(bank.questions.map(q=>[q.id,q])),official=new Map(base.official_questions.map(q=>[q.id,q]));
const pdf=new Map(base.pdf_questions.map(q=>[q.id,q]));
const norm=s=>s.toLocaleLowerCase('sk').replace(/[^\p{L}\p{N}_]/gu,'');
assert.equal(byId.size,1427);assert.equal(bank.pdf_questions.length,1416);
assert.deepStrictEqual(bank.official_questions,base.official_questions);
let reviewed=0,flagged=0;
for(const q of bank.questions){
 const src=q.kind==='official'?official.get(q.id):pdf.get(q.id.replace(/^pdf-/,''));
 assert(src,`${q.id}: missing source`);
 for(const key of ['question','answer','image'])assert.equal(q[key],src[key],`${q.id}: changed ${key}`);
 const expected=['pdf-09-135','2159'].includes(q.id)?2:4;
 assert.equal(q.distractors.length,expected);assert.equal(new Set(q.distractors.map(d=>norm(d.text))).size,expected);
 assert(!q.distractors.some(d=>norm(d.text)===norm(q.answer)));
 for(const [i,d] of q.distractors.entries()){
  assert.equal(d.id,`${q.id}:w${i+1}`);assert(d.reason.trim().length>=20);
  assert(['official','ai_luna','ai_terra_revision','ai_codex_revision'].includes(d.origin));
  if(d.origin==='official')assert(src.choices?.some((x,i)=>i!==src.correct_index&&x===d.text),`${q.id}: false official provenance`);
 }
 assert.equal(q.ready_for_quiz,q.review_status==='reviewed'&&q.distractors.every(d=>d.review_status==='reviewed'));
 if(q.ready_for_quiz)reviewed++;else{flagged++;assert(q.review_notes.length>0,`${q.id}: missing exclusion reason`);}
 if(q.image){assert(fs.existsSync(path.join(root,q.image)));assert(q.review_image_inspected);}
}
for(const q of bank.pdf_questions){
 const src=pdf.get(q.id);for(const key of ['question','answer','image','pdf_page','printed_page'])assert.deepStrictEqual(q[key],src[key]);
 assert(q.expanded_matches.length>0,`${q.id}: no canonical coverage`);
 for(const id of q.expanded_matches)assert(byId.get(id).pdf_matches.includes(q.id));
}
assert.deepStrictEqual(byId.get('1862').pdf_matches,['04-050']);
for(const id of ['04-005','04-069'])assert(!bank.pdf_questions.find(q=>q.id===id).expanded_matches.includes('1862'));
for(let seed=0;seed<250;seed++){
 const opts={count:40,seed:`expanded-${seed}`},out=E.sample(bank,opts);
 assert.equal(out.max_points,100);assert.equal(new Set(out.questions.map(q=>q.id)).size,40);
 for(const t of bank.topics)assert.equal(out.questions.filter(q=>q.topic===t.id).length,t.quota_40);
 for(const q of out.questions){
  assert(q.ready_for_quiz&&q.eligible_b_from_pdf);assert.equal(q.choices.length,3);assert.equal(new Set(q.choices).size,3);
  assert.equal(q.choices[q.correct_index],q.answer);
  assert(q.choices.filter((_,i)=>i!==q.correct_index).every(x=>q.distractors.some(d=>d.text===x)));
 }
 if(seed<5)assert.deepStrictEqual(out,E.sample(bank,opts));
}
const available=bank.questions.filter(q=>q.ready_for_quiz&&q.eligible_b_from_pdf);
assert.equal(E.sample(bank,{count:available.length,seed:'all'}).questions.length,available.length);
assert.throws(()=>E.sample(bank,{count:available.length+1}));
const original=E.sample(bank,{mode:'official',count:40,seed:'original-mode'});
assert.deepStrictEqual(original,E.sample(base,{count:40,seed:'original-mode'}));
assert.equal(bank.metadata.distractor_count,5704);assert.equal(reviewed,bank.metadata.quiz_ready_count);assert.equal(flagged,bank.metadata.needs_review_count);
assert(byId.get('pdf-09-135').ready_for_quiz);assert(byId.get('2159').ready_for_quiz);
assert.equal(bank.metadata.confirmed_exclusion_count,6);assert.equal(bank.metadata.pending_user_review_count,0);
const lawNotes=require('../data/law_changes.json').notes;
assert.deepEqual(bank.questions.filter(q=>q.law_change_note).map(q=>q.id).sort(),Object.keys(lawNotes).map(id=>'pdf-'+id).sort());
for(const id of Object.keys(lawNotes))assert.equal(bank.pdf_questions.find(q=>q.id===id).law_change_note,lawNotes[id]);
for(const id of ['pdf-07-036','pdf-08-005','pdf-08-006'])assert(byId.get(id).practice_note.includes('výnimky'));
console.log(`PASS: 1427 questions; 5704 distractors with explicit two-option exceptions; immutable source keys; full PDF coverage; ${reviewed} ready / ${flagged} excluded or pending; 250 balanced tests; original mode and reference regression.`);
