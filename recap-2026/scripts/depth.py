"""
Carte de profondeur de chaque photo, pour la caméra 3D (src/components/Dolly.tsx).
Écrit public/media/depth/<id>.png : blanc = proche, noir = loin.

    pip install numpy opencv-python-headless onnxruntime
    curl -LO https://github.com/isl-org/MiDaS/releases/download/v2_1/model-f6b98070.onnx
    python3 scripts/depth.py model-f6b98070.onnx            # toutes les photos
    python3 scripts/depth.py model-f6b98070.onnx a004,a101  # quelques-unes
"""
import sys,os,numpy as np,cv2,onnxruntime as ort
from concurrent.futures import ProcessPoolExecutor
P=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'public','media')
MODEL=sys.argv[1]
def guided(I,p,r,eps):
    b=lambda x:cv2.blur(x,(r,r))
    mI,mp=b(I),b(p);a=(b(I*p)-mI*mp)/(b(I*I)-mI*mI+eps);c=mp-a*mI
    return b(a)*I+b(c)
def run(i):
    o=ort.SessionOptions();o.intra_op_num_threads=1
    s=ort.InferenceSession(MODEL,o,providers=['CPUExecutionProvider']);n=s.get_inputs()[0].name
    im=cv2.imread(f'{P}/photos/{i}.jpg');h,w=im.shape[:2]
    x=cv2.resize(im,(384,384),interpolation=cv2.INTER_AREA)[:,:,::-1].astype(np.float32)/255
    gam=np.clip(np.log(.42)/np.log(max(x.mean(),.02)),.35,1);x=x**gam  # nuit : on éclaircit avant d'estimer
    x=((x-[.485,.456,.406])/[.229,.224,.225]).astype(np.float32).transpose(2,0,1)[None]
    d=np.squeeze(s.run(None,{n:x})[0]).astype(np.float32)
    lo,hi=np.percentile(d,[1,99]);d=np.clip((d-lo)/(hi-lo),0,1)
    k=900/max(w,h);W,H=round(w*k),round(h*k)
    d=cv2.resize(d,(W,H),interpolation=cv2.INTER_CUBIC);g=cv2.cvtColor(cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY).astype(np.float32)/255
    d=cv2.dilate(d,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
    d=np.clip(guided(g,d,25,.004),0,1);d=cv2.GaussianBlur(d,(0,0),2.0)
    cv2.imwrite(f'{P}/depth/{i}.png',(d*255).astype(np.uint8));return i
if __name__=='__main__':
    os.makedirs(f'{P}/depth',exist_ok=True)
    with ProcessPoolExecutor(3) as ex: 
        ids=sys.argv[2].split(',') if len(sys.argv)>2 else sorted(f[:-4] for f in os.listdir(f'{P}/photos') if f.endswith('.jpg'))
        print(*ex.map(run,ids))
