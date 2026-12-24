import json
from pathlib import Path
from typing import Literal,Optional
from pydantic import BaseModel,Field,ConfigDict,model_validator

C=json.loads(Path('configs/fusion.json').read_text())
class Strict(BaseModel):
    model_config=ConfigDict(extra='forbid',allow_inf_nan=False,str_strip_whitespace=True)

class Key(Strict):
    product_id:str=Field(pattern=r'^[A-Za-z0-9_-]{1,48}$')
    batch_id:str=Field(pattern=r'^[A-Za-z0-9_-]{1,48}$')
    inspection_id:str=Field(pattern=r'^[A-Za-z0-9_-]{1,48}$')

class Evidence(Key):
    modality:Literal['vision','dimension','audio']
    case_id:str=Field(pattern=r'^[A-Za-z0-9_-]{1,48}$')
    score:float=Field(ge=0)
    threshold:float=Field(gt=0)
    version:str

class Pair(Key):
    pairing_type:Literal['synthetic']
    evidence:list[Evidence]=Field(min_length=1,max_length=3)
    @model_validator(mode='after')
    def check(self):
        if len(set(r.modality for r in self.evidence))!=len(self.evidence): raise ValueError('duplicate modality')
        for r in self.evidence:
            if any(getattr(r,k)!=getattr(self,k) for k in Key.model_fields): raise ValueError('event mismatch')
        return self

def fuse(pair):
    weights=C['weights']
    ratios={r.modality:r.score/r.threshold for r in pair.evidence}
    flags={k:(v>1+1e-9 if k=='dimension' else v>=1) for k,v in ratios.items()}
    features={k:v/(1+v) for k,v in ratios.items()}
    risk=sum(weights[k]*v for k,v in features.items())/sum(weights[k] for k in features)
    reasons=[]
    if set(weights)-set(flags): reasons.append('模态缺失')
    if len(set(flags.values()))>1: reasons.append('模态冲突')
    if any(abs(v-1)<C['min_margin'] for v in ratios.values()): reasons.append('接近阈值')
    if (risk>=C['risk_threshold'])!=any(flags.values()): reasons.append('特征与决策不一致')
    return dict(flags=flags,features=features,risk=risk,reasons=reasons,
                decision='待复核' if reasons else ('不合格' if any(flags.values()) else '合格'),
                version=C['version'],release_allowed=False)

