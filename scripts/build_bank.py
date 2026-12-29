"""Build the reconciled bank from local snapshots. Requires scikit-learn for diversity tags.
Run from the kit directory: python scripts/build_bank.py
No network or AI service is used by this script.
"""
import json,re,unicodedata,hashlib,collections
from pathlib import Path
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import KMeans

ROOT=Path(__file__).resolve().parents[1]
def norm(s):return re.sub(r'\W+','',unicodedata.normalize('NFKC',s).lower())

def build():
    pdf=json.loads((ROOT/'data/bank.json').read_text())
    tests=json.loads((ROOT/'data/official_tests_sk.json').read_text())
    index=collections.defaultdict(list)
    for p in pdf['questions']:index[p['topic'],norm(p['question']),norm(p['answer'])].append(p)
    seen={};variants=collections.defaultdict(set)
    for t in tests:
        for k,v in t['otazky'].items():
            q=v[0];aa=t['odpovede'][k];answer=aa[q['platna']-1]['odpoved']
            variants[q['id']].add((q['text'],answer,q['obrazok'],tuple(sorted(a['odpoved'] for a in aa))))
            if q['id'] in seen:continue
            topic=max(int(i) for i,r in t['okruhy'].items() if r[0]['zacina']<=int(k))
            matches=index[topic,norm(q['text']),norm(answer)]
            seen[q['id']]=dict(id=str(q['id']),topic=topic,question=q['text'],answer=answer,
                choices=[a['odpoved'] for a in aa],correct_index=q['platna']-1,
                points=q['body'],image=('official_images/'+q['obrazok']) if q['obrazok'] else None,
                pdf_matches=[p['id'] for p in matches],match_status='text_exact_normalized' if matches else 'unmatched',
                source='Ministry public practice bank; retrieved 2026-11-06')
    assert all(len(v)==1 for v in variants.values()), 'Inconsistent official answer variants'
    # Manually inspected wording-only differences. The original text is retained in both banks.
    equivalent={2244:'09-095',1931:'06-002',2347:'10-040',1973:'06-044',1040:'01-041',1252:'01-253',1509:'01-510',1286:'01-287',1935:'06-006'}
    for oid,pid in equivalent.items():
        seen[oid]['pdf_matches']=[pid];seen[oid]['match_status']='wording_difference_reviewed'
    differences={
        2000004:('01-451','PDF: mladšie ako 10 rokov. Verejný cvičný test: mladšie ako 15 rokov.'),
        1521:('01-522','Verejný cvičný test výslovne pridáva podmienku „po zastavení“. PDF ju v tejto odpovedi neuvádza.')
    }
    bypdf={q['id']:q for q in pdf['questions']}
    for oid,(pid,note) in differences.items():
        seen[oid]['pdf_matches']=[pid];seen[oid]['match_status']='material_difference';seen[oid]['version_note']=note
        bypdf[pid]['version_note']=note
    official=list(seen.values())
    verification=json.loads((ROOT/'data/reference_verification.json').read_text())
    assert verification['pdf_sha256']==pdf['source_sha256'], 'Reference review belongs to a different PDF'
    assert verification['official_snapshot_sha256']==hashlib.sha256((ROOT/'data/official_tests_sk.json').read_bytes()).hexdigest(), 'Reference review belongs to a different public snapshot'
    for q in official:
        candidates=[bypdf[i] for i in q['pdf_matches']]
        # Category compatibility is independent of the displayed PDF reference.
        q['eligible_b_from_pdf']=any(not p['groups'] or 'B' in p['groups'] for p in candidates)
        q['text_match_candidates']=list(q['pdf_matches'])
        q['text_match_status']=q['match_status']
        if q['image'] or any(p['image'] for p in candidates):
            evidence=verification['image_questions'].get(q['id'])
            assert evidence is not None, ('Missing image reference review',q['id'])
            current_hash=hashlib.sha256((ROOT/q['image']).read_bytes()).hexdigest() if q['image'] else None
            assert evidence['official_image_sha256']==current_hash, ('Image changed since review',q['id'])
            assert set(evidence['pdf_matches']).issubset(q['text_match_candidates'])
            q['pdf_matches']=list(evidence['pdf_matches'])
            q['reference_verification']=evidence['method']
            if not q['pdf_matches']:q['match_status']='reference_unconfirmed'
        else:q['reference_verification']='text_only_question'
        q['pdf_references']=[{'id':pid,'pdf_page':bypdf[pid]['pdf_page'],'printed_page':bypdf[pid]['printed_page']} for pid in q['pdf_matches']]
        # Repeated illustrations get the same group, even if the question wording differs.
        q['duplicate_group']='image:'+hashlib.sha256((ROOT/q['image']).read_bytes()).hexdigest()[:16] if q['image'] else 'text:'+hashlib.sha256((norm(q['question'])+'|'+norm(q['answer'])).encode()).hexdigest()[:16]
    for topic in range(1,11):
        subset=[q for q in official if q['topic']==topic]
        if topic==4:
            for q in subset:q['cluster']=0;q['similar_ids']=[]
            continue
        matrix=TfidfVectorizer(analyzer='char_wb',ngram_range=(3,5),min_df=2,sublinear_tf=True).fit_transform([q['question']+' '+q['answer'] for q in subset])
        labels=KMeans(n_clusters=max(1,min(12,len(subset)//25)),random_state=42,n_init=10).fit_predict(matrix)
        similarities=(matrix@matrix.T).toarray()
        for i,q in enumerate(subset):
            q['cluster']=int(labels[i])
            q['similar_ids']=[subset[j]['id'] for j in range(len(subset)) if j!=i and similarities[i,j]>=.75]
    for p in pdf['questions']:
        p['official_matches']=[q['id'] for q in official if p['id'] in q['pdf_matches']]
    data=dict(created='2026-11-06',revision=2,topics=pdf['topics'],official_questions=official,pdf_questions=pdf['questions'],
        provenance=dict(pdf_sha256=pdf['source_sha256'],pdf_created=pdf['source_pdf_metadata']['creationDate'],
            practice_page='https://www.minv.sk/egovinet02/PCPZobrazFile?fileName=test2.html',
            practice_data='https://www.minv.sk/egovinet02/PCPZobrazFile?fileName=pcpfiles/data5.js',
            exam_rules='https://static.slov-lex.sk/static/SK/ZZ/2009/9/20260901.html#paragraf-18',
            practice_snapshot_sha256=hashlib.sha256((ROOT/'data/official_tests_sk.json').read_bytes()).hexdigest()),
        notes=['Displayed image-question PDF references require image comparison or visual review. Text-only candidates are not displayed as references. Multiple-choice questions always use their own official image and answer options.',
               'The PDF is a March 2023 snapshot. The live practice dataset also has no per-question effective dates.',
               'This is a practice tool, not a certified reproduction of the official exam. No generated distractors are included.',
               'Diversity uses local character TF-IDF, clustering and duplicate suppression; no semantic embedding model was run.'])
    (ROOT/'data/quiz_bank.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
    (ROOT/'data/questions_without_choices.jsonl').write_text('\n'.join(json.dumps(q,ensure_ascii=False) for q in pdf['questions'] if not q['official_matches'])+'\n')
    summary=dict(pdf_questions=len(pdf['questions']),pdf_image_questions=sum(bool(q['image']) for q in pdf['questions']),
        official_questions=len(official),official_image_questions=sum(bool(q['image']) for q in official),
        matches=dict(collections.Counter(q['match_status'] for q in official)),
        reference_verification=dict(collections.Counter(q['reference_verification'] for q in official)),
        confirmed_pdf_rows=sum(bool(q['official_matches']) for q in pdf['questions']),
        unmatched_pdf_rows=sum(not q['official_matches'] for q in pdf['questions']),
        unmatched_b_rows=sum(not q['official_matches'] and (not q['groups'] or 'B' in q['groups']) for q in pdf['questions']),
        eligible_b=sum(q['eligible_b_from_pdf'] for q in official),
        topics=[dict(t,pdf=sum(q['topic']==t['id'] for q in pdf['questions']),mcq=sum(q['topic']==t['id'] for q in official)) for t in pdf['topics']])
    (ROOT/'data/audit.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
    print(json.dumps(summary,ensure_ascii=False))

if __name__=='__main__':build()
