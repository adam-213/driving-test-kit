const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const engine=require('./engine.cjs'),bank=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/expanded_bank.json'),'utf8'));
const categories=[...new Set(bank.pdf_questions.flatMap(q=>q.groups))].sort();
const rows=new Map(bank.pdf_questions.map(q=>[q.id,q]));
// Derive expected membership independently from the original PDF rows.
const expected=(q,c)=>{
 if(c==='all')return true;
 const source=(q.pdf_matches||[]).map(id=>rows.get(id)).filter(Boolean);
 return source.length?source.some(p=>p.groups.length===0||p.groups.includes(c)):c==='B'&&q.eligible_b_from_pdf;
};
const counts={};
for(const category of [...categories,'all']){
 counts[category]={};
 for(const mode of ['expanded','official']){
  const source=mode==='expanded'?bank.questions.filter(q=>q.ready_for_quiz):bank.official_questions;
  const pool=engine.eligiblePool(bank,{category,mode});
  assert.deepEqual(pool.map(q=>q.id),source.filter(q=>expected(q,category)).map(q=>q.id));
  counts[category][mode]=pool.length;
  for(let seed=0;seed<20;seed++){
   const test=engine.sample(bank,{category,mode,seed,count:40});
   assert.equal(test.max_points,100);
   assert.equal(new Set(test.questions.map(q=>q.id)).size,40);
   assert(test.questions.every(q=>expected(q,category)));
   for(const t of bank.topics)assert.equal(test.questions.filter(q=>q.topic===t.id).length,t.quota_40);
  }
 }
}
assert.equal(counts.all.expanded,1421);
const universal=bank.questions.filter(q=>q.ready_for_quiz&&q.pdf_matches.some(id=>rows.get(id)?.groups.length===0));
assert(universal.length>0);
for(const q of universal)for(const category of categories)assert(engine.categoryEligible(bank,q,category),`${q.id} missing in ${category}`);
const unknown=bank.questions.filter(q=>q.groups_basis==='unconfirmed_pdf_reference');
assert.equal(unknown.length,5);
for(const q of unknown)for(const category of categories.filter(c=>c!=='B'))assert(!engine.categoryEligible(bank,q,category));
assert.equal(engine.eligiblePool(bank,{category:'INVALID'}).length,0);
assert.throws(()=>engine.sample(bank,{category:'INVALID',count:40}));
assert.deepEqual(engine.sample(bank,{seed:'default'}),engine.sample(bank,{seed:'default',category:'B'}));
console.log('PASS: 360 category/mode samples; exact PDF category membership; blank categories universal; unknown references handled; topic quotas and defaults.');
console.log(JSON.stringify(counts));
