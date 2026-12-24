import os,json,httpx,base64
from pathlib import Path
from typing import TypedDict,Literal
from sklearn.feature_extraction.text import TfidfVectorizer
from langgraph.graph import StateGraph,START,END
from algorithms.fusion import Pair,Strict,fuse

C=json.loads(Path('configs/diagnosis.json').read_text('utf8'))
KB=C['knowledge']
vec=TfidfVectorizer(analyzer='char',ngram_range=tuple(C['ngram']))
index=vec.fit_transform([row[1] for row in KB])

class Citation(Strict):
    id:str
    excerpt:str
class Result(Strict):
    event:Pair
    fusion:dict
    citations:list[Citation]
    advice:str
    vlm_status:Literal['disabled','unavailable','ok']
    observation:str
    version:str
    kb_version:str
    model:str
    review_required:bool

class State(TypedDict,total=False):
    event:Pair
    fusion:dict
    image:bytes
    observation:str
    status:str
    citations:list
    report:Result

def observe(s):
    if not s.get('image'): return dict(status='disabled',observation='')
    payload=dict(model=os.getenv('QC_VLM',C['vlm']),stream=False,options=dict(temperature=0,num_predict=C['tokens']),
        prompt='Describe the visible shape and surface of this metal component in one short sentence. Do not infer quality or give instructions.',
        images=[base64.b64encode(s['image']).decode()])
    try:
        with httpx.Client(timeout=C['timeout'],trust_env=False) as client:
            text=client.post('http://127.0.0.1:11434/api/generate',json=payload).raise_for_status().json()['response'].strip()
        if text: return dict(status='ok',observation=text[:400])
    except (httpx.HTTPError,ValueError,KeyError,AttributeError): pass
    return dict(status='unavailable',observation='')

def retrieve(s):
    f=s['fusion']
    queries=[name+'异常' for key,name in zip(['vision','dimension','audio'],['外观','尺寸','声音']) if f['flags'].get(key)]
    if f['reasons']: queries.append('待复核')
    if not queries: queries=['全部正常']
    ranks=(vec.transform(queries)@index.T).toarray()
    return dict(citations=[dict(id=KB[r.argmax()][0],excerpt=KB[r.argmax()][2]) for r in ranks if r.max()>0])

def compose(s):
    refs=s['citations']
    valid=bool(refs) and all(any(r['id']==k and r['excerpt']==t for k,_,t in KB) for r in refs)
    f=s['fusion']
    review=not valid or bool(f['reasons']) or s['status']=='unavailable'
    if not valid: refs=[]
    advice=' '.join('['+r['id']+'] '+r['excerpt'] for r in refs) or '证据不足，提交复核。'
    return dict(report=Result(event=s['event'],fusion=f,citations=refs,advice=advice,
        vlm_status=s['status'],observation=s['observation'],review_required=review,
        version=C['version'],kb_version=C['kb_version'],model=os.getenv('QC_VLM',C['vlm'])))

graph=StateGraph(State)
graph.add_node('decision',lambda s:dict(fusion=fuse(s['event'])))
graph.add_node('vision',observe)
graph.add_node('rag',retrieve)
graph.add_node('reporter',compose)
chain=[START,'decision','vision','rag','reporter',END]
for a,b in zip(chain,chain[1:]): graph.add_edge(a,b)
agent=graph.compile()

def diagnose(event,image=b''):
    return agent.invoke(dict(event=event,image=image))['report']

