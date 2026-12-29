const fs=require('fs'),path=require('path'),assert=require('assert'),E=require('./engine.cjs');
const b=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/quiz_bank.json')));
for(let i=0;i<250;i++){
 const t=E.sample(b,{count:40,seed:'check-'+i});assert.equal(t.questions.length,40);assert.equal(t.max_points,100);assert.equal(new Set(t.questions.map(q=>q.id)).size,40);
 for(const x of b.topics)assert.equal(t.questions.filter(q=>q.topic===x.id).length,x.quota_40);
 for(const q of t.questions){assert.equal(q.choices[q.correct_index],q.answer);assert.equal(q.choices.length,3)}
}
for(const count of [1,10,30,75,200,956]){const t=E.sample(b,{count,seed:'variable'});assert.equal(t.questions.length,count);assert.equal(new Set(t.questions.map(q=>q.id)).size,count)}
assert.deepStrictEqual(E.sample(b,{count:40,seed:'same'}),E.sample(b,{count:40,seed:'same'}));
assert.throws(()=>E.sample(b,{count:957}));assert.throws(()=>E.sample(b,{count:40,topic:5}));
const q1862=b.official_questions.find(q=>q.id==='1862');
assert.deepStrictEqual(q1862.pdf_matches,['04-050']);
assert.equal(q1862.pdf_references[0].pdf_page,60);
assert(!b.pdf_questions.find(q=>q.id==='04-005').official_matches.includes('1862'));
assert(!b.pdf_questions.find(q=>q.id==='04-069').official_matches.includes('1862'));
for(const q of b.official_questions){
 if(q.image){assert(q.reference_verification!=='text_only_question');assert(q.pdf_matches.length<=1)}
 for(const pid of q.pdf_matches)assert(b.pdf_questions.find(p=>p.id===pid).official_matches.includes(q.id));
}
const old={questions:[{...q1862,choices:[...q1862.choices].reverse(),pdf_matches:['04-005','04-050','04-069']}],answers:{'1862':1},index:0};
const restored=E.restoreSavedTest(b,old);
assert.deepStrictEqual(restored.questions[0].pdf_matches,['04-050']);
assert.deepStrictEqual(restored.questions[0].choices,old.questions[0].choices);
assert.deepStrictEqual(restored.answers,old.answers);
assert.equal(restored.questions[0].choices[restored.questions[0].correct_index],q1862.answer);
console.log('PASS: 250 balanced tests, scoring, answer identity, unique IDs, variable sizes, deterministic seeds, capacity errors.');
console.log('PASS: image-aware references, 1862 regression, reverse references and old saved-test migration.');
