"""Build the app from the local bank and image assets.

autoskolatest-offline.html embeds every image; index.html (GitHub Pages) links to the image folders.
"""
import json,base64,mimetypes
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
source=ROOT/'data/expanded_bank.json'
if not source.exists():source=ROOT/'data/quiz_bank.json'
bank=json.loads(source.read_text(encoding='utf-8'))
# Sorted so that identical inputs always produce identical files.
names=sorted({q['image'] for k in ['questions','official_questions','pdf_questions'] for q in bank.get(k,[]) if q['image']})
template=(ROOT/'scripts/app_template.html').read_text(encoding='utf-8')
engine=(ROOT/'scripts/engine.cjs').read_text(encoding='utf-8')
def data_url(name):
    return 'data:'+mimetypes.guess_type(name)[0]+';base64,'+base64.b64encode((ROOT/name).read_bytes()).decode()
def build(output,image_url):
    data={**bank,'images':{name:image_url(name) for name in names}}
    html=template.replace('__BANK_DATA__',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')).replace('__ENGINE__',engine)
    (ROOT/output).write_text(html,encoding='utf-8')
    print('Built',output,len(html.encode()),'bytes')
build('autoskolatest-offline.html',data_url)
build('index.html',lambda name:name)
