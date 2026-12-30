# (3.1) The last emperor of 大衍, the morning he left his crown on the chair: the young master of the crown, his hair put up in
# a plain knot (the knot is the one on 'man'). fig/tianjiao.npz + fig/man.npz -> fig/last_emperor.npz
import numpy as np, cv2, sys
T=np.load('fig/tianjiao.npz'); M=np.load('fig/man.npz')
v=T['rgb'].astype(np.float32).copy(); a=T['a'].astype(np.float32).copy()/255
H,W=a.shape
def poly(pts,soft=0):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array(pts,np.int32)],255,cv2.LINE_AA)
    m=m.astype(np.float32)/255
    return cv2.GaussianBlur(m,(0,0),soft) if soft else m
# all of the crown, its band too
crown=poly([(202,238),(200,214),(214,186),(228,168),(206,152),(194,120),(222,96),(262,88),(306,104),(332,122),(336,170),(312,172),(286,180),(262,192),(238,210),(216,240)])
# …the part of it that lies on his head: hair there now, combed back
head=poly([(190,240),(192,208),(212,186),(232,176),(256,168),(292,164),(338,163),(344,200),(200,260)])
hair=np.array([22,21,24],np.float32)
rng=np.random.default_rng(5)
# strands: noise drawn out along the comb of the hair (up and back to the knot)
n=rng.random((H,W)).astype(np.float32)
k=np.zeros((31,31),np.float32); cv2.line(k,(2,24),(28,6),1,1); k/=k.sum()
n=cv2.filter2D(n,-1,k); n=(n-n.mean())/n.std()
strands=hair[None,None]+np.clip(n,-1.2,2.6)[...,None]*np.array([9,9,11],np.float32)
on=np.clip(crown*head,0,1)[...,None]
v=v*(1-on)+strands*on
off=np.clip(crown*(1-head),0,1)
a=a*(1-off)
# the knot
mv=M['rgb'].astype(np.float32); ma=M['a'].astype(np.float32)/255
knot=np.zeros((H,W),np.uint8)
cv2.fillPoly(knot,[np.array([(196,60),(196,170),(236,166),(262,150),(300,138),(322,132),(336,104),(328,60),(300,40),(240,40)],np.int32)],255,cv2.LINE_AA)
knot=cv2.GaussianBlur(knot.astype(np.float32)/255,(0,0),2.2)
dx,dy=float(sys.argv[1]) if len(sys.argv)>1 else -26, float(sys.argv[2]) if len(sys.argv)>2 else 50
rot=float(sys.argv[3]) if len(sys.argv)>3 else -6; sc=float(sys.argv[4]) if len(sys.argv)>4 else 0.92
A=cv2.getRotationMatrix2D((280,140),rot,sc); A[:,2]+=(dx,dy)
kv=cv2.warpAffine(mv,A,(W,H),flags=cv2.INTER_AREA if sc<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
kk=cv2.warpAffine(knot*ma[:H,:W] if ma.shape==knot.shape else knot*ma[:H,:W],A,(W,H),flags=cv2.INTER_LINEAR)
g=kv@np.array([.3,.59,.11],np.float32)
kv=np.stack([g*0.92,g*0.9,g*0.96],-1)
w=np.clip(kk,0,1)[...,None]
v=v*(1-w)+kv*w
a=np.maximum(a,kk)
np.savez_compressed('fig/last_emperor.npz',rgb=np.clip(v,0,255).astype(np.uint8),a=(np.clip(a,0,1)*255).astype(np.uint8),Q=T['Q'],z=T['z'])
