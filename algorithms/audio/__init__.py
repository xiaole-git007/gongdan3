import numpy as np,json
from pathlib import Path
from sklearn.neighbors import NearestNeighbors
from src.prepare import cases
from functools import lru_cache

C=json.loads(Path('configs/audio.json').read_text())
FILE=Path("outputs/audio03.npz")
def features(s):
    s=s[:,:496]
    y=s-s.mean(axis=0,keepdims=True)
    return np.r_[y.mean(1),y.std(1),np.abs(np.diff(y,axis=1)).mean(1)]

def read(r):
    return np.load(Path(r['input_path']).with_suffix('.npy'))

def fit():
    rows=cases('D04')
    def matrix(part):
        pool=[r for r in rows if r['split']==part]
        assert all(not r['ground_truth']['y'] for r in pool)
        return np.stack([features(read(r)) for r in pool])
    train=matrix('train');val=matrix('val')
    mu=np.median(train,0)
    sd=np.median(abs(train-mu),0)+C['epsilon']
    bank=(train-mu)/sd
    nn=NearestNeighbors(n_neighbors=C['neighbors']).fit(bank)
    threshold=np.quantile(nn.kneighbors((val-mu)/sd)[0].mean(1),C['quantile'])
    FILE.parent.mkdir(exist_ok=True)
    np.savez(FILE,mu=mu,sd=sd,bank=bank,t=threshold)
    detector.cache_clear()

@lru_cache(None)
def detector():
    z=dict(np.load(FILE))
    return z,NearestNeighbors(n_neighbors=C['neighbors']).fit(z['bank'])

def score(specs):
    z,nn=detector()
    m=(np.stack([features(s) for s in specs])-z['mu'])/z['sd']
    return nn.kneighbors(m)[0].mean(1),float(z['t'])

