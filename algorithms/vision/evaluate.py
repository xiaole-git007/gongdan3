from algorithms.vision import *
from src.infer import predict, metrics, dump
from tempfile import TemporaryDirectory
def evaluate(d):
    items=[r for r in map(json.loads,Path('golden_test_set/manifest.jsonl').read_text('utf8').splitlines()) if r['dataset_id']==d]
    base=[]; enhanced_rows=[]
    with TemporaryDirectory(dir='outputs') as td:
        for i in range(0,len(items),8):
            batch=items[i:i+8]
            base.extend(predict(d,batch,Path(td),None))
            for r,z in zip(batch,enhanced(d,batch)):
                if 'heat' in z:
                    p=Path(td)/(r['case_id']+'-v3.npy')
                    np.save(p,z['heat']);z['heat']=str(p)
                enhanced_rows.append(dict(r,**z,pred=int(z['score']>=z['threshold'])))
        result=dict(n=len(items),baseline=metrics(base),candidate=metrics(enhanced_rows),threshold=base[0]['threshold'])
        if d!='D01':
            result['errors']=[r['case_id'] for r in enhanced_rows if r['pred']!=r['ground_truth']['y']]
        dump(Path('reports')/(d+'.json'),result)
        print(d,result['candidate'],flush=True)
if __name__=='__main__':
    Path('outputs').mkdir(exist_ok=True)
    for d in ['D01','D02','D03']: evaluate(d)

