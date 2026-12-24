from algorithms.audio import *
from src.infer import predict,metrics,dump
from src.audio_data import mel,parse

def evaluate(d):
    items=[r for r in map(json.loads,Path('golden_test_set/manifest.jsonl').read_text('utf8').splitlines()) if r['dataset_id']==d]
    base=[]
    for i in range(0,len(items),16): base.extend(predict(d,items[i:i+16],Path('outputs'),None))
    def results(specs):
        values,t=score(specs)
        return [dict(r,score=float(v),pred=int(v>=t),threshold=t) for r,v in zip(items,values)]
    rows=results(map(read,items))
    report=dict(n=len(rows),baseline=metrics(base),candidate=metrics(rows),threshold=rows[0]['threshold'],
        errors=[r['case_id'] for r in rows if r['pred']!=r['ground_truth']['y']])
    if d=='D04':
        report['stress']={}
        for db in C['snr']:
            rng=np.random.default_rng(C['seed'])
            def augmented(r):
                x=parse(Path(r['input_path']).read_bytes())[0].astype(float)/32768
                noise=rng.normal(size=len(x))
                return mel(x+noise*np.linalg.norm(x)/np.linalg.norm(noise)*10**(-db/20))
            report['stress'][str(db)]=metrics(results(map(augmented,items[:C['noise_count']])))
    dump(Path('reports')/(d+'.json'),report)
    print(d,report['candidate']['AUROC'],flush=True)
if __name__=='__main__':
    fit()
    for d in ('D04','D05'): evaluate(d)

