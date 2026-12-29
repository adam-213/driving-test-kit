"""Merge authored/reviewed distractors into a portable expanded question bank.
Usage: python scripts/integrate_distractors.py /absolute/path/to/authoring_directory
Generation and independent review are offline authoring steps, not runtime AI calls.
"""
import json,sys,hashlib,re,collections,csv
from pathlib import Path
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import KMeans

ROOT=Path(__file__).resolve().parents[1]
def norm(s):return re.sub(r'\W+','',s.lower())
def read_jsonl(p):return [json.loads(line) for line in p.read_text().splitlines() if line.strip()]

def main(authoring):
    authoring=Path(authoring);base=json.loads((ROOT/'data/quiz_bank.json').read_text())
    pool=json.loads((authoring/'authoring_pool.json').read_text())
    drafts={};reviews={}
    for n in range(1,6):
        for dest,name in [(drafts,'drafts'),(reviews,'reviews')]:
            for q in read_jsonl(authoring/f'{name}/part{n}.jsonl'):
                assert q['id'] not in dest,('duplicate',name,q['id'])
                dest[q['id']]=q
    ids={q['id'] for q in pool};assert ids==set(drafts)==set(reviews),('incomplete',len(ids),len(drafts),len(reviews))
    official={q['id']:q for q in base['official_questions']};pdfs={q['id']:q for q in base['pdf_questions']};topics={t['id']:t for t in base['topics']}
    expanded=[];problems=[]
    for item in pool:
        uid=item['id'];review=reviews[uid];draft=drafts[uid];ds=review['distractors']
        expected=2 if review.get('distractor_policy') in {'fixed_two','fixed_two_pending_user'} else 4
        assert len(ds)==expected,(uid,'unexpected banked distractor count')
        assert len({norm(d['text']) for d in ds})==expected,(uid,'duplicate distractors')
        assert norm(item['answer']) not in {norm(d['text']) for d in ds},(uid,'correct answer in wrong bank')
        assert all(d['origin'] in {'official','ai_luna','ai_terra_revision','ai_codex_revision'} for d in ds),(uid,'invalid origin')
        assert all(isinstance(d.get('reason'),str) and len(d['reason'].strip())>=20 for d in ds),(uid,'missing rationale')
        assert all(d['review_status'] in {'reviewed','needs_review'} for d in ds),(uid,'invalid option review status')
        assert review['review_status'] in {'reviewed','needs_review'}
        valid={norm(x) for x in item.get('other_valid_completions',[])}
        collision=[d['text'] for d in ds if norm(d['text']) in valid]
        if collision and review['review_status']=='reviewed':raise ValueError((uid,'known valid completion used as wrong',collision))
        if item['image'] and not review.get('image_inspected'):
            raise ValueError((uid,'image not independently inspected'))
        if item['kind']=='official':q=dict(official[uid])
        else:
            p=pdfs[item['pdf_matches'][0]]
            q=dict(id=uid,topic=p['topic'],question=p['question'],answer=p['answer'],image=p['image'],
                pdf_matches=[p['id']],pdf_references=[{'id':p['id'],'pdf_page':p['pdf_page'],'printed_page':p['printed_page']}],
                points=topics[p['topic']]['points'],eligible_b_from_pdf=not p['groups'] or 'B' in p['groups'],
                reference_verification='original_pdf_row',source='Uploaded police PDF; March 2023 snapshot',version_note=p.get('version_note',''))
            q['choices']=[q['answer']]+[d['text'] for d in ds[:2]];q['correct_index']=0
            q['duplicate_group']='image:'+hashlib.sha256((ROOT/q['image']).read_bytes()).hexdigest()[:16] if q['image'] else 'text:'+hashlib.sha256((norm(q['question'])+'|'+norm(q['answer'])).encode()).hexdigest()[:16]
        q['kind']=item['kind']
        # An unrestricted source row applies to all groups, even if another
        # verified source row lists a narrower group. Do not narrow that union.
        linked=[pdfs[x] for x in q['pdf_matches']]
        q['groups']=[] if linked and any(not p['groups'] for p in linked) else item['groups']
        q['groups_basis']='verified_pdf_rows' if linked else 'unconfirmed_pdf_reference'
        q['distractors']=[dict(d,id=f'{uid}:w{i+1}',reviewer=d.get('reviewer','Terra')) for i,d in enumerate(ds)]
        q['distractor_policy']=review.get('distractor_policy','rotate_four')
        q['distractor_count']=len(ds)
        for field in ['practice_note','historical_review_notes','review_decision','verification_sources']:
            if field in review:q[field]=review[field]
        q['review_status']=review['review_status'];q['review_notes']=review.get('review_notes',[])
        q['author_flags']=draft.get('author_flags',[])
        q['ready_for_quiz']=q['review_status']=='reviewed' and all(d['review_status']=='reviewed' for d in ds)
        q['review_image_inspected']=review.get('image_inspected',False)
        if not q['ready_for_quiz']:problems.append({'id':uid,'notes':q['review_notes'],'author_flags':q['author_flags']})
        expanded.append(q)
    for topic in range(1,11):
        subset=[q for q in expanded if q['topic']==topic]
        if topic==4:
            for q in subset:q['cluster']=0;q['similar_ids']=[]
            continue
        matrix=TfidfVectorizer(analyzer='char_wb',ngram_range=(3,5),min_df=2,sublinear_tf=True).fit_transform([q['question']+' '+q['answer'] for q in subset])
        labels=KMeans(n_clusters=max(1,min(12,len(subset)//25)),random_state=42,n_init=10).fit_predict(matrix);sims=(matrix@matrix.T).toarray()
        for i,q in enumerate(subset):q['cluster']=int(labels[i]);q['similar_ids']=[subset[j]['id'] for j in range(len(subset)) if j!=i and sims[i,j]>=.75]
    law_notes=json.loads((ROOT/'data/law_changes.json').read_text(encoding='utf-8'))['notes']
    assert set(law_notes)<=set(pdfs),('unknown PDF rows in law_changes.json',set(law_notes)-set(pdfs))
    for uid,note in law_notes.items():pdfs[uid]['law_change_note']=note
    # Only PDF-only questions: public questions carry the ministry's own current wording.
    for q in expanded:
        if q['kind']=='pdf' and q['pdf_matches'][0] in law_notes:q['law_change_note']=law_notes[q['pdf_matches'][0]]
    for p in base['pdf_questions']:
        p['expanded_matches']=[q['id'] for q in expanded if p['id'] in q['pdf_matches']]
        assert p['expanded_matches'],('uncovered PDF row',p['id'])
    metadata={'revision':5,'created':'2026-11-07','question_count':len(expanded),'pdf_row_count':len(base['pdf_questions']),
        'official_question_count':len(official),'added_pdf_questions':len(expanded)-len(official),
        'distractor_count':sum(len(q['distractors']) for q in expanded),'quiz_ready_count':sum(q['ready_for_quiz'] for q in expanded),
        'image_questions_reviewed':sum(bool(q['image']) for q in expanded),
        'distractor_origins':dict(collections.Counter(d['origin'] for q in expanded for d in q['distractors'])),
        'needs_review_count':len(problems),'draft_model':'Luna','review_model':'Terra',
        'confirmed_exclusion_count':sum(q.get('review_decision')=='excluded_by_user' for q in expanded),
        'pending_user_review_count':sum(q.get('review_decision')=='needs_user_review' for q in expanded),
        'review_method':'Luna drafts, independent Terra review, followed by user acceptance of official keys and Codex review/repair of the 27 reinstatement candidates. This is exam-key practice, not a current-law audit.',
        'answer_policy':'Correct answers retained from their source snapshot. Official distractors retained unless reviewer documents a concrete defect. Generated distractors labelled per option.',
        'rotation':'Choose two wrong options from four, or use both when an explicit fixed-two exception is recorded; add the correct answer and shuffle. Rows not ready_for_quiz are excluded.',
        'pool_note':'Published test variants plus previously unlinked PDF rows; all source PDF rows have an explicit link. These are not one-to-one counts.'}
    data=dict(metadata=metadata,revision=5,created='2026-11-07',topics=base['topics'],questions=expanded,
        official_questions=base['official_questions'],pdf_questions=base['pdf_questions'],provenance=base['provenance'])
    (ROOT/'data/expanded_bank.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
    (ROOT/'data/review_issues.json').write_text(json.dumps(problems,ensure_ascii=False,indent=2))
    (ROOT/'data/expanded_audit.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2))
    with (ROOT/'data/questions.csv').open('w',encoding='utf-8-sig',newline='') as f:
        columns=['id','topic','question','correct_answer','wrong_1','wrong_2','wrong_3','wrong_4','groups','image_path','pdf_ids','review_status','ready_for_quiz','review_notes','distractor_count','distractor_policy','practice_note']
        writer=csv.DictWriter(f,fieldnames=columns);writer.writeheader()
        for q in expanded:
            row={k:q[k] for k in ['id','topic','question','review_status','ready_for_quiz']}
            row.update(correct_answer=q['answer'],image_path=q['image'] or '',groups=', '.join(q['groups']),pdf_ids=', '.join(q['pdf_matches']),review_notes=' | '.join(q['review_notes']))
            row.update({f'wrong_{i+1}':d['text'] for i,d in enumerate(q['distractors'])})
            row.update(distractor_count=q['distractor_count'],distractor_policy=q['distractor_policy'],practice_note=q.get('practice_note',''))
            writer.writerow(row)
    print(json.dumps(metadata,ensure_ascii=False))

if __name__=='__main__':main(sys.argv[1])
