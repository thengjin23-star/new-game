# From a sheet of figures on white paper: each figure by itself, with a clean see-through edge.
import numpy as np, cv2, sys
from PIL import Image
sys.path.insert(0,'.')
import onnxruntime as ort
W=254.0
_S=None
def matte_of(rgb):
    """isnet-anime: how much of each pixel belongs to a figure (0..1), for a picture of any shape."""
    global _S
    if _S is None:
        o=ort.SessionOptions(); o.intra_op_num_threads=3
        _S=ort.InferenceSession('models/isnet-anime.onnx', o, providers=['CPUExecutionProvider'])
    h,w=rgb.shape[:2]; s=max(h,w)
    sq=np.full((s,s,3),255,np.uint8); y0=(s-h)//2; x0=(s-w)//2; sq[y0:y0+h,x0:x0+w]=rgb
    a=cv2.resize(sq,(1024,1024),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    a=a-np.array([0.485,0.456,0.406],np.float32)
    p=_S.run(None,{_S.get_inputs()[0].name:a.transpose(2,0,1)[None]})[0][0,0]
    p=np.clip((p-p.min())/(p.max()-p.min()+1e-6),0,1)
    return cv2.resize(p,(s,s),interpolation=cv2.INTER_LINEAR)[y0:y0+h,x0:x0+w]

def background(rgb, tol=5):
    """Where the paper is: the white that reaches the sheet's edge."""
    d=(W-rgb.min(axis=2).astype(np.float32))
    cand=(d<=tol).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(cand,connectivity=4)
    edge=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]]))
    edge=edge[edge>0]
    return np.isin(lab,edge)&(cand>0), lab, st, cand

def cut(rgb, matte, tol=5, holes=70):
    """rgb: uint8 HxWx3 (one figure and white round it); → float RGBA (straight), alpha 0..1."""
    bg,lab,st,cand=background(rgb,tol)
    # white shut in by lines: paper, if the cut-out model says nobody is there
    out=bg.copy()
    for i in range(1,st.shape[0]):
        if st[i,4]<holes: continue
        m=lab==i
        if bg[m][0]: continue
        if matte[m].mean()<0.35: out|=m
    bg=out
    fg=~bg
    # what the ink is where it is fully ink: the darkest near by
    c=rgb.astype(np.float32)
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7))
    F=cv2.erode(rgb,k).astype(np.float32)
    F=cv2.blur(F,(3,3))
    a=np.max((W-c)/np.maximum(W-F,6),axis=2)
    a=np.clip(a,0,1)
    dist=cv2.distanceTransform(fg.astype(np.uint8),cv2.DIST_L2,5)
    # only the outermost few pixels are part paper; further in all is figure
    t=np.clip((dist-1.6)/2.4,0,1)
    al=a*(1-t)+t
    al[bg]=0
    al3=np.maximum(al,0.02)[...,None]
    C=np.clip((c-(1-al[...,None])*W)/al3,0,255)
    C=np.where(al[...,None]>0.995,c,C)
    return C, al, bg

def bleed(C, al, r=9):
    """Colour carried out past the edge, so that no white is mixed in when the picture is made smaller."""
    w=(al>0.35).astype(np.float32)
    num=C*w[...,None]; den=w.copy()
    out=C.copy()
    for s in (3,7,15,31):
        n=cv2.blur(num,(s,s)); d=cv2.blur(den,(s,s))
        m=(al<=0.35)&(d>1e-4)&(np.abs(out-C).sum(axis=2)==0)
        out[m]=(n/np.maximum(d,1e-6)[...,None])[m]
    return out
