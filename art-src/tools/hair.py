# where the hair, the brows and the beard are (what goes grey with the years): a map a few pixels high under the picture
import sys, json, os; sys.path.insert(0,'.')
import numpy as np, cv2
HAND=json.load(open('hand.json'))
RE=[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7]; LE=[362,398,384,385,386,387,388,466,263,249,390,373,374,380,381,382]
LIP=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]
PX=2.4
def hair_of(n,z):
    h=HAND[n]; rgb,a,Q=z['rgb'].astype(np.float32),z['a'].astype(np.float32)/255,z['Q']
    lum=(rgb@np.array([.3,.55,.15]))/255; sat=rgb.max(2)-rgb.min(2)
    H,W=a.shape; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X,Y=xx/PX,yy/PX
    dark=((lum<0.5)&(sat<62)&(a>0.5)).astype(np.float32)
    dens=cv2.GaussianBlur(dark,(0,0),1.6*PX)
    m=(dens>0.42).astype(np.float32)
    chin=Q[152]; mid=(Q[234]+Q[454])/2; w=np.linalg.norm(Q[234]-Q[454]); hh=np.linalg.norm(Q[10]-Q[152])
    # over the head and beside it, down to the jaw; under the jaw only a beard
    w3=np.sqrt(((Q[234]-Q[454])**2).sum()+(z['z'][234]-z['z'][454])**2)
    reg=(X>mid[0]-w3*1.3)&(X<mid[0]+w3*0.86)&(Y<chin[1]+10)
    J=Q[[234,93,132,58,172,136,150,149,176,148,152,377,400,378,379,365,397,288,361,323,454]]
    o=np.argsort(J[:,0]); jy=np.interp(X[0],J[o,0],J[o,1])[None,:]
    x0,x1=Q[58][0]+3,Q[288][0]
    reg&=~((X>x0)&(X<x1)&(Y>jy+3))
    reg&=~((X<=x0)&(Y>Q[58][1]+0.10*hh))
    L=h.get('beard')
    if L is not None: reg|=(np.abs(X-chin[0]-2)<w3*(0.30+L*0.0045))&(Y>jy-4)&(Y<chin[1]+L)
    if h.get('only'):
        po=np.zeros((H,W),np.uint8); [cv2.fillPoly(po,[(np.array(q_)*PX).astype(np.int32)],1) for q_ in h['only']]; reg=po>0
    if h.get('long'):
        pale=(lum<h.get('cut',0.34))&(a>0.5); dl=cv2.GaussianBlur(pale.astype(np.float32),(0,0),1.8*PX)
        m=np.maximum(m,(dl>0.42).astype(np.float32)); poly=np.zeros((H,W),np.uint8); [cv2.fillPoly(poly,[(np.array(q_)*PX).astype(np.int32)],1) for q_ in (h['long'] if isinstance(h['long'][0][0],list) else [h['long']])]; reg|=poly>0
    m*=np.clip(cv2.GaussianBlur(reg.astype(np.float32),(0,0),2.2*PX)*2-0.55,0,1)
    for b in h.get('nohair',[]): m[int(b[1]*PX):int(b[3]*PX),int(b[0]*PX):int(b[2]*PX)]=0
    # not the eyes, not the lips
    no=np.zeros((H,W),np.uint8)
    for ids,g in ((RE,2.6),(LE,2.6),(LIP,1.4)):
        t=np.zeros((H,W),np.uint8); cv2.fillPoly(t,[np.round(Q[ids]*PX).astype(np.int32)],1); k=int(g*PX)*2+1; no|=cv2.dilate(t,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)))
    m[no>0]=0
    m=cv2.GaussianBlur(cv2.dilate(m,np.ones((5,5),np.uint8)),(0,0),2.2); m[no>0]*=0.0
    return np.clip(m,0,1)
def small(m): return cv2.resize(m,(m.shape[1],112),interpolation=cv2.INTER_AREA)
if __name__=='__main__':
    from PIL import Image, ImageDraw
    out,cols=sys.argv[1],int(sys.argv[2]); names=sys.argv[3:] or [n for n in HAND if HAND[n].get('hair')]
    T=[]
    for n in names:
        z=np.load(f'fig/{n}.npz'); m=cv2.resize(small(hair_of(n,z)),(792,892),interpolation=cv2.INTER_LINEAR); rgb=z['rgb'].astype(np.float32); a=z['a'][...,None]/255.
        lum=(rgb@np.array([.3,.55,.15]))/255; sst=lambda a_,b_,v: (lambda t: t*t*(3-2*t))(np.clip((v-a_)/(b_-a_),0,1)); sat=(rgb.max(2)-rgb.min(2))/255
        k=m*(1-sst(.45,.72,lum))*(1-sst(.17,.3,sat))*(1-sst(.05,.1,(rgb[...,2]-rgb[...,0])/255)); g=np.minimum(np.array([.86,.86,.85])*(0.54+1.1*lum)[...,None],1)*255
        im=rgb*(1-k[...,None])+g*k[...,None]; im=im*a+np.array([86,104,84])*(1-a); S=float(os.environ.get('S','0.36'))
        t=Image.fromarray(im.astype(np.uint8)).resize((int(792*S),int(892*S)),Image.LANCZOS).crop((0,0,int(792*S),int(892*S*0.78))); ImageDraw.Draw(t).text((4,4),n,fill=(255,240,120)); T.append(t)
    w,h=T[0].size; R=(len(T)+cols-1)//cols; S=Image.new('RGB',(w*cols,h*R))
    for i,t in enumerate(T): S.paste(t,((i%cols)*w,(i//cols)*h))
    S.save(out); print(S.size,len(T))
