import os,webbrowser,threading,urllib.request,time
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
for name in ['OMP_NUM_THREADS','OPENBLAS_NUM_THREADS']: os.environ[name]='1'
os.environ['YOLO_OFFLINE']='true'
def launch():
    for _ in range(90):
        try:
            with urllib.request.urlopen('http://127.0.0.1:8033/api/dashboard',timeout=1) as r:
                if r.status==200: webbrowser.open('http://127.0.0.1:8033/');return
        except OSError: time.sleep(1)
if __name__=='__main__':
    import uvicorn
    threading.Thread(target=launch,daemon=True).start()
    uvicorn.run('backend.main:app',host='127.0.0.1',port=8033)

