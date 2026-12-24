import json, cv2, numpy as np, torch
from pathlib import Path
from scipy.special import expit
from src.infer import model, device, maps, embeddings

C=json.loads(Path('configs/vision.json').read_text())
def calibrate(images, square_mm, grid=tuple(C["board"])):
    if square_mm<=0 or not images: raise ValueError("invalid board")
    size=images[0].shape[1::-1]
    xyz=np.zeros((np.prod(grid),3),np.float32)
    xyz[:,:2]=np.mgrid[:grid[0],:grid[1]].T.reshape(-1,2)*square_mm
    pts=[]
    for img in images:
        if img.shape[1::-1]!=size: raise ValueError("size mismatch")
        ok,p=cv2.findChessboardCornersSB(img,grid)
        if ok: pts.append(p)
    if len(pts)<C['min_views']: raise ValueError("insufficient views")
    rms,K,D,_,_=cv2.calibrateCamera([xyz]*len(pts),pts,size,None,None)
    if not np.isfinite(rms): raise ValueError('invalid calibration')
    return dict(rms_px=rms,K=K.tolist(),dist=D.tolist(),views=len(pts),size=size)

def measure(points,mm_px,target,tolerance,cal=None):
    p=np.array(points,dtype=float).reshape(2,2)
    if cal:
        K=np.array(cal['K'])
        p=cv2.undistortPoints(p[:,None,:],K,np.array(cal['dist']),P=K).reshape(2,2)
    length=float(np.linalg.norm(p[0]-p[1])*mm_px)
    if not np.isfinite(length) or min(length,mm_px,target,tolerance)<=0: raise ValueError("invalid length")
    return dict(value_mm=length,target_mm=target,tolerance_mm=tolerance,mm_px=mm_px,
                deviation_mm=length-target,ng=abs(length-target)>tolerance+1e-9)

@torch.no_grad()
def enhanced(d,items):
    m,w,t=model(d)
    if d=='D01':
        out=m.predict([cv2.imread(r['input_path']) for r in items],imgsz=C['size'],conf=C['floor'],iou=C['nms'],device=device,verbose=False)
        for v in out:
            boxes=[[x,y,X,Y,int(k)+1,q] for x,y,X,Y,q,k in v.boxes.data.cpu().tolist()]
            yield dict(boxes=boxes,score=max([b[-1] for b in boxes] or [0]),threshold=t)
    elif d=='D02':
        for h in maps(m,w['bank'],items):
            h=cv2.GaussianBlur(h,(7,7),C['sigma'])
            yield dict(heat=h,score=float(h.max()),threshold=t,peak=list(map(int,cv2.minMaxLoc(h)[3])))
    elif d=='D03':
        from src.vision import images
        logits=embeddings(m,items)@w['w']+w['bias']
        if C['flip']:
            x=images(items).flip(3)
            for layer in list(m.children())[:-1]: x=layer(x)
            logits=(logits+x.flatten(1).cpu().numpy()@w['w']+w['bias'])/2
        for v in expit(logits): yield dict(score=float(v),threshold=t)
    else: raise ValueError(d)

