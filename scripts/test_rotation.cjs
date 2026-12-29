const assert=require('assert'),E=require('./engine.cjs');
const question={id:'rotation-fixture',topic:1,question:'Fixture',answer:'Correct',choices:['Correct','Official 1','Official 2'],correct_index:0,points:3,eligible_b_from_pdf:true,ready_for_quiz:true,cluster:0,duplicate_group:'fixture',similar_ids:[],distractors:[{text:'Official 1'},{text:'Official 2'},{text:'New 1'},{text:'New 2'}]};
const bank={topics:[{id:1,quota_40:1}],official_questions:[question],questions:[question]};
const combinations=new Set(),seen=new Set();
for(let i=0;i<120;i++){
 const out=E.sample(bank,{count:1,seed:'rotate-'+i}).questions[0];
 assert.equal(out.choices.length,3);assert.equal(out.choices[out.correct_index],'Correct');assert.equal(new Set(out.choices).size,3);
 const wrong=out.choices.filter(x=>x!=='Correct');assert.equal(wrong.length,2);wrong.forEach(x=>seen.add(x));combinations.add(wrong.sort().join('|'));
 const original=E.sample(bank,{count:1,seed:'rotate-'+i,mode:'official'}).questions[0];assert.deepStrictEqual([...original.choices].sort(),[...question.choices].sort());
}
assert.equal(seen.size,4);assert.equal(combinations.size,6);
const excluded={...bank,questions:[{...question,ready_for_quiz:false}]};assert.throws(()=>E.sample(excluded,{count:1}));
const snapshot={questions:[{...question,choices:['New 2','Correct','Official 1'],correct_index:1}],index:0,answers:{'rotation-fixture':1}};
const restored=E.restoreSavedTest(bank,snapshot);assert.deepStrictEqual(restored.questions[0].choices,snapshot.questions[0].choices);assert.equal(restored.questions[0].correct_index,1);
assert.equal(E.restoreSavedTest(bank,{questions:[{id:question.id,choices:['New 1','New 2','Official 1']}]}),null);
console.log('PASS: all four distractors rotate, all six pairs appear, exactly one correct option, original mode unchanged, review gate, and saved rotated-choice restoration.');

const fixed={...question,distractors:question.distractors.slice(0,2)};
for(let seed=0;seed<20;seed++){const q=E.sample({...bank,questions:[fixed]},{count:1,seed}).questions[0];assert.deepStrictEqual([...q.choices].sort(),['Correct','Official 1','Official 2'].sort());assert.equal(q.choices[q.correct_index],'Correct');}
console.log('PASS: fixed-two questions always show both wrong answers plus the correct answer.');
