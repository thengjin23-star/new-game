# 老船夫, put together of two paintings of our own until he has one: the straw hat and the body of one, the old face of the other
import sys, json; sys.path.insert(0,'.')
import numpy as np, cv2
from hair import hair_of
V=np.load('fig/villager.npz'); W=np.load('fig/watchman.npz')
v=V['rgb'].astype(np.float32)/255; va=V['a'].astype(np.float32)/255; w=W['rgb'].astype(np.float32)/255; wa=W['a'].astype(np.float32)/255
L=lambda c: c@np.array([.3,.55,.15],np.float32)
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
H,Wd=va.shape
def poly(p,blur=0):
    m=np.zeros((H,Wd),np.float32); cv2.fillPoly(m,[np.array(p,np.int32)],1.0,cv2.LINE_AA); return cv2.GaussianBlur(m,(0,0),blur) if blur else m
# his hair white
hm=hair_of('villager',V); lum=L(v); sat=v.max(2)-v.min(2); k=hm*(1-ss(.45,.72,lum))*(1-ss(.17,.3,sat))
g=np.minimum(np.array([.84,.84,.83])*(0.52+1.05*lum)[...,None],1); base=v*(1-k[...,None]*.92)+g*k[...,None]*.92
# the old face: a little browner (wind and water), as the other's neck is
skinV=(sat>.17)&(lum>.45)&(lum<.85)&(poly([(150,300),(470,250),(450,600),(330,600)])>.5); skinW=((w.max(2)-w.min(2))>.17)&(L(w)>.45)&(L(w)<.85)&(poly([(240,290),(470,250),(460,420),(300,420)])>.5)
mv,sv=v[skinV].mean(0),v[skinV].std(0); mw,sw=w[skinW].mean(0),w[skinW].std(0)
isskin=ss(.08,.17,w.max(2)-w.min(2))[...,None]; tan=np.array([.94,.9,.86])
wc=np.clip((w-mw)*(0.55*sv/sw+0.45)+mv,0,1)*tan; w2=w*(1-isskin)+wc*isskin
chest=ss(.1,.18,sat)[...,None]*poly([(250,430),(440,430),(450,640),(380,640),(230,470)],3)[...,None]; arms=ss(.1,.18,sat)[...,None]*(np.arange(H)[:,None]>760)[...,None]
base=base*(1-(chest+arms)*(1-tan))
fore=poly([(262,330),(300,190),(440,180),(478,250),(476,300),(300,300)],6)[...,None]*ss(.08,.17,sat)[...,None]; base=base*(1-fore*(1-tan))
tuft=poly([(180,366),(262,366),(258,430),(214,478),(184,470)],3)*(lum<.5)*(sat<.16)*va; base=base*(1-tuft[...,None])+np.minimum(np.array([.84,.84,.83])*(0.5+1.05*lum)[...,None],1)*tuft[...,None]
# where the old one's head is: from under the cap to the collar, ear and all
top=[(226,292),(262,300),(300,277),(350,262),(410,250),(474,243),(490,250)]
head=poly(top+[(490,430),(452,440),(440,470),(400,478),(352,474),(318,452),(292,430),(262,396),(236,384),(222,340)])
m=cv2.GaussianBlur(head,(0,0),1.4)
ramp=poly([(226,308),(262,316),(300,295),(350,281),(410,268),(474,262),(490,262),(520,900),(100,900),(100,308)],7) # (fade in over the forehead)
m=np.minimum(m,ramp)
# the beard over the collar and the breast
beard=poly([(330,400),(470,390),(460,450),(440,545),(400,552),(376,500),(345,470)],2)*ss(.5,.66,L(w))*(1-ss(.14,.24,w.max(2)-w.min(2)))
lines=poly([(376,470),(440,460),(430,540),(405,545)],3)*ss(.42,.3,L(w))*.0
B=np.maximum(m,beard)
# what of the other's face looks out beside it goes: his chin and his jaw
old=poly([(262,392),(300,430),(330,470),(372,492),(420,492),(448,470),(470,400),(486,300),(478,262),(440,430),(330,430)],1.5)
neck=np.array([.60,.44,.32])*tan
shade=cv2.GaussianBlur(old,(0,0),1)
out=base.copy(); a=va.copy()
# under the jaw: his neck in shadow
u=poly([(268,396),(300,428),(330,452),(372,474),(410,476),(424,470),(414,560),(392,560),(330,520),(290,470)],4)[...,None]*0.98
nk=np.array([.70,.515,.385])*np.ones_like(out); nk*=(0.86+0.14*np.clip((np.arange(H)[:,None,None]-440)/90,0,1)); nk*=(0.985+0.03*cv2.GaussianBlur(np.random.default_rng(3).standard_normal((H,Wd,1)).astype(np.float32),(0,0),5)[...,None]*4); out=out*(1-u)+nk*u
for p_ in ([(306,474),(322,506),(346,544),(374,580)],[(362,520),(378,548),(394,572)],[(400,572),(403,594),(408,618)]):
    q=np.zeros((H,Wd),np.float32); cv2.polylines(q,[np.array(p_,np.int32)],False,1.0,2,cv2.LINE_AA); q=cv2.GaussianBlur(q,(0,0),1.1)[...,None]*.55; out=out*(1-q)+np.array([.3,.17,.12])*q
wA=wa*B
out=out*(1-wA[...,None])+w2*wA[...,None]
# beside the cheek at the far side: nothing, or the hat behind
side=poly([(440,430),(470,340),(476,300),(520,300),(520,520),(420,520),(424,480)],1)
keep=np.maximum(wA,0); X_=np.arange(Wd)[None,:]; Y_=np.arange(H)[:,None]; hat=((Y_<356)&(X_>468)&(sat>.12)&(lum>.2)|(Y_<300))*1.0; side=((X_>425)&(Y_>300)&(Y_<505))*1.0
far=np.maximum(cv2.GaussianBlur((hat*(side>.5)).astype(np.float32),(0,0),.8)*va,np.maximum(wa*poly([(425,250),(520,250),(520,420),(425,470)],.6),wA)); robe=poly([(418,476),(436,520),(470,560),(540,560),(540,470),(500,520)],1); a=np.where(side>.5,np.minimum(a,np.maximum(far,((Y_>470)&(L(v)<.42)&(sat<.16))*va*(X_<470))),a); a=np.maximum(a,wA)
# the string of the hat, under the beard
s=np.zeros((H,Wd),np.float32); pts=np.array([(243,214),(252,262),(268,322),(288,372),(318,418),(352,446),(380,462)],np.float32)
t=np.linspace(0,1,60); xs=np.interp(t,np.linspace(0,1,7),pts[:,0]); ys=np.interp(t,np.linspace(0,1,7),pts[:,1]); xs=cv2.GaussianBlur(xs.astype(np.float32),(1,9),0).ravel(); ys=cv2.GaussianBlur(ys.astype(np.float32),(1,9),0).ravel()
ln=np.stack([xs,ys],1); e=s.copy(); cv2.polylines(e,[np.round(ln*8).astype(np.int32)],False,1.0,8,cv2.LINE_AA,3); cv2.polylines(s,[np.round(ln*8).astype(np.int32)],False,1.0,4,cv2.LINE_AA,3)
nb=1-np.clip(beard,0,1); e*=nb; s*=nb; out=out*(1-e[...,None]*.85)+np.array([.1,.08,.07])*e[...,None]*.85; out=out*(1-s[...,None])+np.array([.36,.29,.25])*s[...,None]
# the jacket: the grey-blue of the river
Y=np.arange(H)[:,None]; skin=np.maximum(poly([(246,380),(470,380),(436,470),(432,560),(428,662),(404,664),(372,600),(330,548),(286,490),(262,452),(244,440)],2.5),np.maximum(poly([(38,892),(42,816),(70,800),(120,806),(180,832),(206,856),(200,892)],2),poly([(564,892),(566,850),(590,838),(604,850),(606,892)],2))); br=((1-skin)*(1-B)*poly([(0,1200),(0,700),(60,560),(200,470),(236,440),(430,480),(470,520),(640,700),(640,1200)],1))[...,None]
blue=L(out)[...,None]*np.array([.93,1.03,1.1]); out=out*(1-br)+blue*br
np.savez_compressed('fig/boatman.npz',rgb=(np.clip(out,0,1)*255).astype(np.uint8),a=(np.clip(a,0,1)*255).astype(np.uint8),Q=W['Q'],z=W['z'])
