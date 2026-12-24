import json,uuid,os,base64,cv2,numpy as np
from datetime import datetime,timezone
from pathlib import Path
from functools import lru_cache
from threading import Lock
from typing import Optional,Literal
from fastapi import FastAPI,HTTPException
from fastapi.responses import FileResponse,Response
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware
from algorithms.vision import enhanced,measure,calibrate
from algorithms.audio import score,read
from algorithms.diagnosis import Result,diagnose
from algorithms.fusion import Key,Pair,Strict,Field,fuse

app=FastAPI(title='工单03 · 工业质检',version='1.0')
app.add_middleware(TrustedHostMiddleware,allowed_hosts=['127.0.0.1','localhost','testserver'])
lock=Lock()
cfg=json.loads(Path('configs/run.json').read_text())
class Run(Strict):
    vision_index:int=Field(80,ge=0,lt=160)
    audio_index:Optional[int]=Field(0,ge=0,lt=200)
    product_id:str=Field('PUMP-0128',pattern=r'^[A-Za-z0-9_-]{1,48}$')
    batch_id:str=Field('B-03',pattern=r'^[A-Za-z0-9_-]{1,48}$')
    mm_px:float=Field(cfg['demo_mm_px'],gt=0,le=100)
    target:float=Field(cfg['target_mm'],gt=0,le=10000)
    tolerance:float=Field(cfg['tolerance_mm'],gt=0,le=100)
    use_vlm:bool=True

class Output(Strict):
    report:Result
    dimension:Optional[dict]
    created_at:str
    experiment:str
    source_indices:Run

@lru_cache(None)
def pool(d):
    if d not in ('D01','D02','D03','D04','D05'): raise HTTPException(404)
    return [r for r in map(json.loads,Path('golden_test_set/manifest.jsonl').read_text('utf8').splitlines()) if r['dataset_id']==d]

def item(d,index):
    if not 0<=index<len(pool(d)): raise HTTPException(404,'样本不存在')
    return pool(d)[index]

@app.get('/api/media/{d}/{index}')
def media(d:str,index:int):
    return FileResponse(item(d,index)['input_path'])

@app.get('/api/vision/{d}/{index}')
def visual(d:str,index:int):
    if d not in ['D01','D02','D03']: raise HTTPException(404)
    with lock:
        z=next(enhanced(d,[item(d,index)]))
    if 'heat' in z:
        h=z.pop('heat')
        z['heatmap']=cv2.normalize(h,None,0,255,cv2.NORM_MINMAX).astype('uint8').tolist()
    return z

@app.get('/api/audio/{d}/{index}')
def acoustic(d:str,index:int):
    if d not in ['D04','D05']: raise HTTPException(404)
    s=read(item(d,index))
    v,t=score([s])
    return dict(score=float(v[0]),threshold=t,mel=s[:,::3].tolist())

class Cal(Strict):
    boards:list[str]=Field(min_length=5,max_length=20)
    square_mm:float=Field(gt=0,le=1000)

@app.post('/api/calibrate')
def board(q:Cal):
    try:
        imgs=[]
        for data in q.boards:
            if len(data)>4000000: raise ValueError()
            im=cv2.imdecode(np.frombuffer(base64.b64decode(data,validate=True),np.uint8),0)
            if im is None or im.size>8000000: raise ValueError()
            imgs.append(im)
        return calibrate(imgs,q.square_mm)
    except (ValueError,cv2.error): raise HTTPException(422,'请提供同分辨率的有效 9×6 内角点棋盘图')

class Distance(Strict):
    points:list[tuple[float,float]]=Field(min_length=2,max_length=2)
    mm_px:float=Field(gt=0)
    target:float=Field(gt=0)
    tolerance:float=Field(gt=0)
    calibration:Optional[dict]=None
@app.post('/api/measure')
def distance(q:Distance):
    try: return measure(q.points,q.mm_px,q.target,q.tolerance,q.calibration)
    except (ValueError,TypeError,KeyError,cv2.error): raise HTTPException(422,'标定或端点无效')

@app.post('/api/fusion')
def combine(q:Pair): return fuse(q)

@app.post('/api/diagnose',response_model=Result)
def diagnosis(q:Pair): return diagnose(q)

def diameter(img,q):
    n=min(img.shape[:2]);c=cfg['hough']
    circles=cv2.HoughCircles(cv2.GaussianBlur(img,(7,7),1.5),cv2.HOUGH_GRADIENT,c['dp'],n,
        param1=c['param1'],param2=c['param2'],minRadius=int(n*c['min_radius']),maxRadius=int(n*c['max_radius']))
    if circles is None: return None
    x,y,r=map(float,circles[0,0])
    return dict(measure([[x-r,y],[x+r,y]],q.mm_px,q.target,q.tolerance),circle=[x,y,r],size=img.shape[::-1],calibration='synthetic')

@app.post('/api/run',response_model=Output)
def run(q:Run):
    ids=dict(product_id=q.product_id,batch_id=q.batch_id,inspection_id='QC-'+uuid.uuid4().hex[:12])
    rows=[]
    def add(mod,case,s,t,version):
        rows.append(dict(**ids,modality=mod,case_id=case,score=s,threshold=t,version=version))
    v=item('D03',q.vision_index)
    z=visual('D03',q.vision_index)
    add('vision',v['case_id'],z['score'],z['threshold'],'03.1.0')
    dim=diameter(cv2.imread(v['input_path'],0),q)
    if dim: add('dimension',v['case_id'],abs(dim['deviation_mm']),q.tolerance,'03.1.0')
    if q.audio_index is not None:
        a=item('D04',q.audio_index)
        values,t=score([read(a)])
        add('audio',a['case_id'],float(values[0]),t,'03.2.0')
    pair=Pair(**ids,pairing_type='synthetic',evidence=rows)
    report=diagnose(pair,Path(v['input_path']).read_bytes() if q.use_vlm else b'')
    result=Output(report=report,dimension=dim,created_at=datetime.now(timezone.utc).isoformat(),experiment=cfg['experiment'],source_indices=q)
    dest=Path('outputs/events');dest.mkdir(exist_ok=True,parents=True)
    (dest/(pair.inspection_id+'.json')).write_text(result.model_dump_json(),'utf8')
    return result

@app.get('/api/dashboard')
def dashboard():
    return {p.stem:json.loads(p.read_text('utf8')) for p in Path('reports').glob('*.json')}

@app.get('/')
def root(): return FileResponse('frontend/index.html')
app.mount('/ui',StaticFiles(directory='frontend'),name='ui')

@app.get('/api/artifact/{kind}')
def artifact(kind:str):
    files={'config':'configs/run.json','tests':'reports/tests.json','experiment':'experiments/WO03.json','docs':'docs/AI.md'}
    if kind not in files: raise HTTPException(404)
    return FileResponse(files[kind],media_type='text/plain; charset=utf-8')
if __name__=='__main__':
    for name,schema in [('pair',Pair.model_json_schema()),('report',Result.model_json_schema()),('openapi',app.openapi())]:
        Path('schemas').mkdir(exist_ok=True)
        Path('schemas/'+name+'.json').write_text(json.dumps(schema,ensure_ascii=False,indent=2),'utf8')


