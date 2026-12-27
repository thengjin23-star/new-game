# where the eyes, brows, mouth and the face itself are, in every figure: in pixels of its cell on the enlarged sheet
import sys; sys.path.insert(0,'.')
import mediapipe as mp, numpy as np, json, os
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as V
from PIL import Image
from sheets import *
o=V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path='models/face_landmarker.task'), num_faces=1, min_face_detection_confidence=0.12, min_face_presence_confidence=0.08, output_facial_transformation_matrixes=True, output_face_blendshapes=True)
L=V.FaceLandmarker.create_from_options(o)
def find(im):
    r=L.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(im)))
    if not r.face_landmarks: return None
    p=np.array([[q.x,q.y,q.z] for q in r.face_landmarks[0]]); M=np.array(r.facial_transformation_matrixes[0]) if r.facial_transformation_matrixes else None
    B={b.category_name:b.score for b in r.face_blendshapes[0]} if r.face_blendshapes else {}
    return p,M,B
only=set(sys.argv[1:])
old=json.load(open('marks.json')) if os.path.exists('marks.json') else {}
for f in SHEETS:
    if not os.path.exists(f'up/{f}.png'): continue
    if only and f not in only: continue
    im=Image.open(f'up/{f}.png').convert('RGB')
    for n,ff,C,R,i in cells():
        if ff!=f: continue
        c,r=i%C,i//C; x0,x1=int(c*im.width/C),int((c+1)*im.width/C); y0,y1=int(r*im.height/R),int((r+1)*im.height/R)
        cell=im.crop((x0,y0,x1,y1)); got=None
        for h in (0.62,0.5,0.75,1):
            b=cell.crop((0,0,cell.width,int(cell.height*h))); s=max(b.size); q=Image.new('RGB',(s,s),(255,255,255)); off=((s-b.width)//2,0); q.paste(b,off)
            g=find(np.asarray(q.resize((768,768),Image.LANCZOS)))
            if g: got=(g[0]*[s,s,s]-[off[0],off[1],0],); break
        if not got: print('MISSING',n); continue
        p=got[0]
        for turn in range(2):
            lo,hi=p[:,:2].min(0),p[:,:2].max(0); mid=(lo+hi)/2; s=max(hi-lo)*1.75
            bx=(int(mid[0]-s/2),int(mid[1]-s/2)); s=int(s)
            q=Image.new('RGB',(s,s),(255,255,255)); q.paste(cell,(-bx[0],-bx[1]))
            g=find(np.asarray(q.resize((1024,1024),Image.LANCZOS)))
            if not g: print('second look failed',n); break
            p=g[0]*[s,s,s]+[bx[0],bx[1],0]; M=g[1]; B=g[2]
        yaw=float(np.degrees(np.arctan2(M[0,2],M[2,2]))) if M is not None else 0
        old[n]={'p':p.round(2).tolist(),'yaw':round(yaw,1),'cell':[x0,y0,x1,y1],'sheet':f,'blink':[round(B.get('eyeBlinkLeft',0),2),round(B.get('eyeBlinkRight',0),2)],'jaw':round(B.get('jawOpen',0),2)}
json.dump(old,open('marks.json','w')); print(len(old),'figures')
