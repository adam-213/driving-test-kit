/* Shared deterministic sampler, used by the browser and the CLI. No dependencies. */
(function(root){
  function rng(seed){
    let h=2166136261;for(const c of String(seed)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
    return function(){h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
  }
  function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
  const categoryIndexes=new WeakMap();
  function categoryEligible(bank,q,category='B'){
    if(!categoryIndexes.has(bank))categoryIndexes.set(bank,{valid:new Set((bank.pdf_questions||[]).flatMap(p=>p.groups||[])),rows:new Map((bank.pdf_questions||[]).map(p=>[p.id,p]))});
    const {valid,rows:pdfRows}=categoryIndexes.get(bank);
    if(category!=='all'&&!valid.has(category)&&category!=='B')return false;
    if(category==='all')return true;
    if(Array.isArray(q.groups)&&q.groups_basis!=='unconfirmed_pdf_reference')return !q.groups.length||q.groups.includes(category);
    const rows=(q.pdf_matches||[]).map(id=>pdfRows.get(id)).filter(Boolean);
    if(rows.length)return rows.some(p=>!p.groups.length||p.groups.includes(category));
    // No verified PDF row means unknown category scope, not an empty category cell.
    return category==='B'&&q.eligible_b_from_pdf===true;
  }
  function eligiblePool(bank,options={}){
    const category=options.category||'B',expanded=options.mode!=='official'&&Array.isArray(bank.questions);
    return (expanded?bank.questions:bank.official_questions).filter(q=>(!expanded||q.ready_for_quiz)&&categoryEligible(bank,q,category)&&(!options.topic||q.topic===Number(options.topic)));
  }
  function choiceOrigin(bank,q,text,mode='expanded'){
    if(text===q.answer)return 'source';
    const official=(bank.official_questions||[]).find(x=>x.id===q.id);
    if(mode==='official')return official?.choices.includes(text)?'official':'unknown';
    const d=q.distractors?.find(d=>d.text===text);
    if(d)return d.origin;
    return official?.choices.includes(text)?'official':'unknown';
  }
  function allocate(topics,n,capacities){
    if(!Number.isInteger(n)||n<1||n>Object.values(capacities).reduce((a,b)=>a+b,0))throw Error('Počet otázok je mimo dostupného rozsahu.');
    const sum=topics.reduce((s,t)=>s+t.quota_40,0),a={};
    for(const t of topics)a[t.id]=Math.min(capacities[t.id]||0,Math.floor(n*t.quota_40/sum));
    while(Object.values(a).reduce((s,v)=>s+v,0)<n){
      const available=topics.filter(t=>a[t.id]<(capacities[t.id]||0));
      available.sort((t,u)=>(n*u.quota_40/sum-a[u.id])-(n*t.quota_40/sum-a[t.id])||t.id-u.id);
      if(!available.length)throw Error('Nedostatok otázok.');a[available[0].id]++;
    }
    return a;
  }
  function sample(bank,options={}){
    const count=Number(options.count??40),r=rng(options.seed??'test'),diverse=options.diverse!==false;
    const topics=options.topic?bank.topics.filter(t=>t.id===Number(options.topic)):bank.topics;
    const useExpanded=options.mode!=='official'&&Array.isArray(bank.questions);
    const pool=eligiblePool(bank,options).filter(q=>topics.some(t=>t.id===q.topic));
    const capacities=Object.fromEntries(topics.map(t=>[t.id,pool.filter(q=>q.topic===t.id).length]));
    const quotas=allocate(topics,count,capacities),selected=[],groups=new Set(),near=new Set();
    for(const t of topics){
      let candidates=shuffle(pool.filter(q=>q.topic===t.id),r);const clusters={};
      for(let i=0;i<quotas[t.id];i++){
        let ix=0;
        if(diverse){
          let best=Infinity;
          candidates.forEach((q,j)=>{const penalty=(groups.has(q.duplicate_group)?1000:0)+(near.has(q.id)?100:0)+(clusters[q.cluster]||0)*3+r();if(penalty<best){best=penalty;ix=j}});
        }
        const q=candidates.splice(ix,1)[0];groups.add(q.duplicate_group);near.add(q.id);for(const id of q.similar_ids||[])near.add(id);clusters[q.cluster]=(clusters[q.cluster]||0)+1;
        let optionsForQuestion;
        if(useExpanded){
          if(!Array.isArray(q.distractors)||![2,4].includes(q.distractors.length))throw Error('Otázka nemá platnú banku nesprávnych možností.');
          const picked=shuffle(q.distractors,r).slice(0,2);
          optionsForQuestion=[{text:q.answer,correct:true},...picked.map(d=>({text:d.text,correct:false}))];
        }else optionsForQuestion=q.choices.map((text,j)=>({text,correct:j===q.correct_index}));
        const choices=shuffle(optionsForQuestion,r);
        selected.push({...q,choices:choices.map(c=>c.text),correct_index:choices.findIndex(c=>c.correct)});
      }
    }
    return {questions:shuffle(selected,r),quotas,seed:String(options.seed??'test'),max_points:selected.reduce((s,q)=>s+q.points,0)};
  }
  function restoreSavedTest(bank,saved){
    if(!saved||!Array.isArray(saved.questions)||!saved.questions.length)return null;
    const source=bank.questions||bank.official_questions;
    const index=new Map(source.map(q=>[q.id,q])),questions=[];
    for(const old of saved.questions){
      const current=index.get(old.id);
      const valid=current?[current.answer,...(current.choices||[]),...(current.distractors||[]).map(d=>d.text)]:[];
      if(!current||!Array.isArray(old.choices)||old.choices.length!==3||new Set(old.choices).size!==3||!old.choices.includes(current.answer)||!old.choices.every(c=>valid.includes(c)))return null;
      // Retain the test's shuffled option order and answers, but refresh source metadata.
      questions.push({...current,choices:[...old.choices],correct_index:old.choices.indexOf(current.answer)});
    }
    return {...saved,questions,index:Math.max(0,Math.min(questions.length-1,Number(saved.index)||0))};
  }
  const api={rng,shuffle,allocate,sample,restoreSavedTest,categoryEligible,eligiblePool,choiceOrigin};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.QuizEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
