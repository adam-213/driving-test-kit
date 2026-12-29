"""Extract the supplied 94-page Slovak police PDF by table cell coordinates.
Usage: python extract_pdf.py source.pdf output_directory
Requires PyMuPDF (import fitz). Does not infer or rewrite answers.
"""
import sys, json, re, hashlib
from pathlib import Path
import fitz

TOPICS = [
    'Pravidlá cestnej premávky',
    'Uplatňovanie pravidiel prednosti v jazde a rýchlostné obmedzenia',
    'Dopravné značky a dopravné zariadenia',
    'Dopravné situácie na križovatkách',
    'Všeobecné pravidlá správania sa v prípade dopravnej nehody',
    'Teória vedenia vozidla',
    'Predpisy týkajúce sa dokladov a organizácia času v doprave',
    'Podmienky prevádzky vozidiel',
    'Zásady bezpečnej jazdy',
    'Konštrukcia vozidiel a ich údržba',
]
STARTS = [3,35,40,54,65,67,72,76,80,88]
QUOTAS = [8,2,8,4,1,3,2,2,8,2]
POINTS = [3,3,2,4,2,2,1,1,3,1]

def cell(words, rect):
    selected = [w for w in words if rect.x0 <= (w[0]+w[2])/2 < rect.x1 and rect.y0 <= (w[1]+w[3])/2 < rect.y1]
    # Word ordering in the source is already left-to-right within each text line.
    return ' '.join(w[4] for w in selected).strip()

def extract(pdf, out):
    out=Path(out); (out/'data').mkdir(parents=True,exist_ok=True); (out/'images').mkdir(exist_ok=True)
    doc=fitz.open(pdf); questions=[]; issues=[]
    for pi in range(2,len(doc)):
        p=doc[pi]; topic=max(i for i,s in enumerate(STARTS) if pi+1>=s)+1
        words=p.get_text('words'); drawings=p.get_drawings()
        cells=[x['rect'] for x in drawings if x['type']=='f' and x['rect'].x0<10 and x['rect'].x1<40]
        for r in cells:
            serial=cell(words,r)
            if not re.fullmatch(r'\d+\.',serial):
                if serial and serial!='p. č.': issues.append([pi+1,serial])
                continue
            n=int(serial[:-1]); uid=f'{topic:02d}-{n:03d}'
            # Column boundaries come from the same row's filled table cells.
            peers=sorted([x['rect'] for x in drawings if x['type']=='f' and abs(x['rect'].y0-r.y0)<.1 and abs(x['rect'].y1-r.y1)<.1],key=lambda x:x.x0)
            if len(peers)!=4: raise ValueError((pi+1,serial,len(peers)))
            question=cell(words,peers[1]);answer=cell(words,peers[2]);groups=cell(words,peers[3])
            # The printed page number overlays the last category cell on most pages.
            groups=re.sub(r'\b\d+\.$','',groups).strip()
            if any(g not in {'A','B','BE','C','CE','D','DE','T'} for g in groups.replace(' ','').split(',') if g):
                raise ValueError(('Invalid category',uid,groups))
            if not question or not answer: raise ValueError(('Empty cell',uid))
            images=[]
            for im in p.get_image_info():
                box=fitz.Rect(im['bbox'])
                if box.width>500 or not peers[1].contains(box):continue
                images.append(box)
            image_path=None
            if images:
                # Crop the complete prompt cell: retains vector overlays and labels,
                # excludes the correct-answer column completely.
                image_path=f'images/{uid}.png'
                p.get_pixmap(matrix=fitz.Matrix(2.5,2.5),clip=peers[1],alpha=False).save(str(out/image_path))
            questions.append(dict(id=uid,topic=topic,number=n,question=question,answer=answer,
                groups=[x for x in groups.replace(' ','').split(',') if x],groups_raw=groups,
                pdf_page=pi+1,printed_page=pi-1,image=image_path,
                question_bbox=list(peers[1]),answer_bbox=list(peers[2]),
                choices=None,choice_source=None))
    for t in range(1,11):
        nums=[q['number'] for q in questions if q['topic']==t]
        if nums!=list(range(1,max(nums)+1)): raise ValueError(('Numbering gap',t,nums))
    bank=dict(source_file=Path(pdf).name,source_sha256=hashlib.sha256(Path(pdf).read_bytes()).hexdigest(),
        pdf_pages=len(doc),source_pdf_metadata=doc.metadata,
        topics=[dict(id=i+1,name=n,quota_40=QUOTAS[i],points=POINTS[i]) for i,n in enumerate(TOPICS)],
        questions=questions,extraction_issues=issues)
    (out/'data/bank.json').write_text(json.dumps(bank,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'questions':len(questions),'images':sum(bool(q['image']) for q in questions),'topics':{t:sum(q['topic']==t for q in questions) for t in range(1,11)},'issues':issues},ensure_ascii=False))
    return bank

if __name__=='__main__': extract(sys.argv[1],sys.argv[2])
