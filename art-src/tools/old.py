# the lines of old age, laid over a younger face: taken from an old one of our own, bent to the other's features by the 468 marks.
#   python old.py <out.png> <cols> <name[:from[:strength]]> …     looks at them, hair grey as the game makes it
import sys, os, json; sys.path.insert(0,'.')
import numpy as np, cv2
L=lambda c: c@np.array([.3,.55,.15],np.float32)
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
H,W=892,792
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
def load(n):
    z=np.load(f'fig/{n}.npz'); return z,z['rgb'].astype(np.float32)/255,z['a'].astype(np.float32)/255
def poly(p,blur=0):
    m=np.zeros((H,W),np.float32); cv2.fillPoly(m,[np.round(np.array(p,np.float32)*8).astype(np.int32)],1.0,cv2.LINE_AA,3); return cv2.GaussianBlur(m,(0,0),blur) if blur else m
def warp_to(n,Q):
    z,v,a=load(n); P=z['Q'][:468].astype(np.float32)*2.4; D=Q[:468].astype(np.float32)*2.4
    sub=cv2.Subdiv2D((0,0,W,H)); idx={}
    for i,p in enumerate(D):
        if 0<=p[0]<W and 0<=p[1]<H: sub.insert((float(p[0]),float(p[1]))); idx[(round(float(p[0]),2),round(float(p[1]),2))]=i
    o=np.zeros_like(v); M=np.zeros((H,W),np.float32)
    for t in sub.getTriangleList():
        k=[idx.get((round(float(t[j]),2),round(float(t[j+1]),2))) for j in (0,2,4)]
        if None in k: continue
        d=D[k]; s=P[k]; x0,y0=np.floor(d.min(0)).astype(int); x1,y1=np.ceil(d.max(0)).astype(int)+1; x0,y0=max(0,x0),max(0,y0); x1,y1=min(W,x1),min(H,y1)
        if x1<=x0 or y1<=y0: continue
        A=cv2.getAffineTransform((d-[x0,y0]).astype(np.float32),s); p=cv2.warpAffine(v,A,(int(x1-x0),int(y1-y0)),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
        m=np.zeros((y1-y0,x1-x0),np.uint8); cv2.fillConvexPoly(m,np.round(d-[x0,y0]).astype(np.int32),1); w=m>0; o[y0:y1,x0:x1][w]=p[w]; M[y0:y1,x0:x1][w]=1
    return o,M
def lines_of(n,src='song_fuzi',k=1.0,hollow=1.0):
    """how much darker (1: as it was) each point of the face grows"""
    z,v,a=load(n); Q=z['Q']; l=L(v); sat=v.max(2)-v.min(2)
    o,M=warp_to(src,Q); m=L(o); g=cv2.GaussianBlur(m*M,(0,0),9)/np.maximum(cv2.GaussianBlur(M,(0,0),9),.05); r=np.clip(m/np.maximum(g,.05),.45,1.0)
    # (its own beard and brows are not lines: what is grey there is hair)
    os=o.max(2)-o.min(2); r=1-(1-r)*ss(.03,.09,cv2.GaussianBlur(os,(0,0),1.5))
    q=lambda ids,b=0: poly(Q[ids]*2.4,b); E=lambda ids,gr: cv2.GaussianBlur(cv2.dilate(q(ids),np.ones((gr,gr))),(0,0),2.5)
    eyes=np.maximum(E([33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],11),E([362,398,384,385,386,387,388,466,263,249,390,373,374,380,381,382],11)); brows=np.maximum(E([46,53,52,65,55,107,66,105,63,70],17),E([276,283,282,295,285,336,296,334,293,300],17)); mouth=E([61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146],13); nose=E([168,197,5,48,115,220,45,4,275,440,344,278],5)
    inner=cv2.GaussianBlur(cv2.erode(poly(Q[OVAL]*2.4),np.ones((15,15))),(0,0),4); own=ss(.09,.16,sat)*ss(.33,.45,l)
    w=np.clip(inner*(1-eyes)*(1-brows)*(1-mouth)*(1-nose),0,1)*cv2.GaussianBlur(own,(0,0),1.2); R=1-(1-r)*k*w
    # and the cheeks a little hollow
    P=Q*2.4; c=(P[205]+P[50]+P[187])/3; h=np.exp(-(((X-c[0])/26)**2+((Y-c[1]-10)/46)**2))*.20; c=(P[425]+P[411])/2; h=h+np.exp(-(((X-c[0])/14)**2+((Y-c[1]-8)/40)**2))*.12
    return R*(1-h*hollow*k*inner*own*(1-mouth))
def box(Q):
    P=Q[OVAL]; x0,y0=P.min(0); x1,y1=P.max(0); return [round(float((x0+x1)/2-56),1),round(float((y0+y1)/2-60),1)]
S=1.85; TW,TH=207,112      # the lines are kept at so many points to a unit, in two strips one beside the other
def strips(R,b):
    A=np.array([[2.4/S,0,b[0]*2.4],[0,2.4/S,b[1]*2.4]],np.float32); f=cv2.warpAffine(cv2.GaussianBlur(R,(0,0),.45),A,(TW,222),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
    return np.hstack([f[:112],f[110:222]])
def unstrip(s,b):
    f=np.vstack([s[:111,:TW],s[1:112,TW:]]); A=np.array([[2.4/S,0,b[0]*2.4],[0,2.4/S,b[1]*2.4]],np.float32); return cv2.warpAffine(f,A,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=1.0)
def greyed(n,R,g=1.0):
    from hair import hair_of
    z,v,a=load(n); l=L(v); sat=v.max(2)-v.min(2); m=hair_of(n,z); k=m*(1-ss(.45,.72,l))*(1-ss(.17,.3,sat))*(1-ss(.05,.1,v[...,2]-v[...,0])); gr=np.minimum(np.array([.86,.86,.85])*(0.54+1.1*l)[...,None],1); o=v*(1-k[...,None]*g)+gr*k[...,None]*g
    return o*(1-(1-R[...,None])*g*np.array([.92,1,1.06])),a
if __name__=='__main__':
    from PIL import Image, ImageDraw
    T=[]
    for q in sys.argv[3:]:
        n,src,k=(q.split(':')+['',''])[:3]; k=float(k or 1); z=np.load(f'fig/{n}.npz'); b=box(z['Q']); R=unstrip(strips(lines_of(n,src or 'song_fuzi',k),b),b); o,a=greyed(n,R)
        im=(np.clip(o,0,1)*a[...,None]+np.array([.27,.33,.29])*(1-a[...,None]))*255; I=Image.fromarray(im.astype(np.uint8)).crop((130,60,590,560)); ImageDraw.Draw(I).text((6,4),q,fill=(255,255,120)); T.append(I)
    c=int(sys.argv[2]); r=(len(T)+c-1)//c; O=Image.new('RGB',(460*c,500*r)); [O.paste(t,((i%c)*460,(i//c)*500)) for i,t in enumerate(T)]; k=float(os.environ.get('S','1')); O=O.resize((int(O.width*k),int(O.height*k)),Image.LANCZOS); O.save(sys.argv[1]); print(O.size)
