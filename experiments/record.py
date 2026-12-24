from pathlib import Path
import json,hashlib,subprocess
from collections import Counter
def read(p): return json.loads(Path(p).read_text('utf8'))
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
cfg=read('configs/run.json')
assert sha('datasets/split_v1.csv')==cfg['split_sha256']
obj=dict(run=cfg,git_commit=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),
         manifest=sha('golden_test_set/manifest.jsonl'),
         dataset_splits={},versions={},results={},weights={},
         comments=['D01 误报从269降至180，仍需回看模板与邻近框。','D02 平滑可能削弱小峰，冻结阈值下召回下降。','D03 漏检 D03_00191，翻转集成未消除错误。','D04 召回仅21%，加噪至0dB后仅4%。','D05 目标域排序下降。需独立开发集，不能回调测试阈值。','Moondream 将铸件描述为罐形物，文字只作观察。'])
for key in ['vision','audio','fusion','diagnosis','models']:
    obj['versions'][key]=read('configs/'+key+'.json')
for file in ['models/pcb.pt','models/resnet18.pth','models/D02.npz','models/D03.npz','models/sound.pt','outputs/audio03.npz']:
    obj['weights'][file]=sha(file)
for k in ['D01','D02','D03','D04','D05']:
    obj['dataset_splits'][k]=dict(Counter(r['split'] for r in read('datasets/'+k+'.json')))
    obj['results'][k]=read('reports/'+k+'.json')
obj['tests']=read('reports/tests.json')
obj['inference']='reports/e2e.json'
obj['review']='pending human review'
Path('experiments/WO03.json').write_text(json.dumps(obj,indent=2,ensure_ascii=False),'utf8')

