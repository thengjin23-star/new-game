# the title painting, taken apart: the sky without its cranes, the cranes by themselves, and a map of what is near, what sways and where the mist is
import sys, os, io, json, hashlib
import numpy as np, cv2
from PIL import Image
SRC=os.environ.get('SRC','../title1.webp')
im=np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)/255; H,W=im.shape[:2]     # 1152 x 2048
L=lambda c: c@np.array([.3,.55,.15],np.float32)
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def poly(p,blur=0,k=2.0):                    # (points in the 1024 x 576 copy)
    m=np.zeros((H,W),np.float32); cv2.fillPoly(m,[np.round(np.array(p,np.float32)*k).astype(np.int32)],1.0,cv2.LINE_AA)
    return cv2.GaussianBlur(m,(0,0),blur) if blur else m
# ── the cranes go (the game draws its own, that fly): boxes round them, in the crop 780,120 at 2x, as looked at
BOX=[(64,180,196,262),(290,162,526,264),(204,254,330,312),(318,278,492,372),(528,250,700,368),(694,322,884,440),(850,376,1040,498),(780,284,922,356)]
near=np.zeros((H,W),np.float32)
for x0,y0,x1,y1 in BOX: near[120+y0//2:120+y1//2+1,780+x0//2:780+x1//2+1]=1
med=np.stack([cv2.medianBlur((im[...,c]*255).astype(np.uint8),41) for c in range(3)],2).astype(np.float32)/255
m=(np.abs(im-med).max(2)*near>.035).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((2,2),np.uint8))
gone=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15))); cs,_=cv2.findContours(gone,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cv2.drawContours(gone,cs,-1,1,-1)
gone=cv2.dilate(gone,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11)))
sw,sh=W//4,H//4; lo=cv2.resize(im,(sw,sh),interpolation=cv2.INTER_AREA); lm=(cv2.resize(gone.astype(np.float32),(sw,sh),interpolation=cv2.INTER_AREA)>.01).astype(np.uint8)
fill=cv2.inpaint((lo*255).astype(np.uint8),lm,6,cv2.INPAINT_TELEA).astype(np.float32)/255; fill=cv2.resize(cv2.GaussianBlur(fill,(0,0),1.2),(W,H),interpolation=cv2.INTER_CUBIC)
# (the filling is too smooth: the paper's own grain is laid on it, from a quiet piece of sky)
grain=im-cv2.GaussianBlur(im,(0,0),6); g=np.zeros_like(im); g[120:420,780:1340]=grain[40:340,220:780]
a=cv2.GaussianBlur(gone.astype(np.float32),(0,0),2.5)[...,None]; back=im*(1-a)+(fill+g)*a
# ── the map
near_=np.zeros((H,W),np.float32)
def put(v,p,blur): 
    global near_; near_=np.maximum(near_,v*poly(p,blur))
put(.10,[(420,215),(620,215),(640,290),(400,290)],26); put(.18,[(520,215),(620,190),(700,185),(660,330),(560,310)],20)
put(.26,[(760,120),(830,95),(860,300),(760,200)],16)
put(.34,[(840,40),(1030,40),(1030,330),(840,260)],12)
put(.42,[(640,215),(710,205),(730,130),(840,130),(835,330),(760,390),(630,370)],12)
put(.55,[(470,315),(580,315),(600,420),(470,420)],14)
put(.62,[(880,270),(1030,270),(1030,480),(900,500)],22)
put(.9,[(505,525),(610,525),(610,580),(505,580)],10)
put(1,[(604,452),(660,448),(720,452),(726,360),(770,360),(806,440),(806,452),(860,440),(880,420),(822,400),(822,375),(890,330),(905,300),(768,305),(768,275),(806,235),(880,205),(1000,215),(1000,250),(950,270),(960,330),(930,440),(960,470),(1030,520),(1030,580),(604,580)],7)
sway=np.zeros((H,W),np.float32)
def bend(v,c,r,p,blur=8):                    # more, the farther from where it is held
    global sway; y,x=np.mgrid[0:H,0:W].astype(np.float32); d=np.hypot(x/2-c[0],y/2-c[1])/r
    sway=np.maximum(sway,v*np.clip(d,0,1)**1.4*poly(p,blur))
bend(1,(915,290),150,[(758,272),(800,228),(870,200),(1000,205),(1004,256),(930,262),(920,300),(890,318),(770,320)])
bend(.8,(935,350),110,[(818,372),(868,340),(930,330),(930,360),(880,412),(818,408)])
bend(.8,(1000,420),110,[(950,280),(1030,275),(1030,520),(950,500),(960,420),(935,440),(940,300)])
bend(.6,(850,492),60,[(800,440),(850,430),(890,460),(880,488),(806,484)])
bend(.6,(565,585),60,[(508,530),(606,525),(606,572),(508,572)])
robe=np.zeros((H,W),np.float32); y,x=np.mgrid[0:H,0:W].astype(np.float32)
robe=np.clip((x/2-752)/46,0,1)**1.2*poly([(750,404),(772,418),(800,426),(804,442),(778,456),(752,460)],4)*poly([(756,380),(812,400),(812,462),(756,466)],5)
hem=np.clip((y/2-430)/40,0,1)*poly([(734,425),(772,425),(776,470),(734,470)],4)*.35
lum=L(cv2.GaussianBlur(im,(0,0),5)); mist=ss(.60,.80,lum)*poly([(-20,250),(300,236),(470,262),(560,285),(640,300),(760,300),(850,300),(1040,250),(1040,600),(-20,600)],30)*(1-ss(.5,.9,near_))
mist=np.maximum(mist*.9,poly([(560,95),(680,92),(790,98),(800,140),(640,150),(560,120)],14)*.35)
fall=poly([(737,214),(752,214),(757,280),(752,352),(724,360),(728,300)],3)
S=(320,180); sm_=lambda m: np.clip(cv2.resize(m,S,interpolation=cv2.INTER_AREA),0,1)
q=lambda m: np.round(sm_(m)*63)*4
A=np.dstack([q(near_),q(sway),q(mist)]); B=np.dstack([q(np.clip(robe+hem,0,1)),q(fall),np.zeros((180,320))]); mp=np.vstack([A,B]).astype(np.uint8)
if __name__=='__main__':
    out=sys.argv[1]; os.makedirs(out,exist_ok=True)
    def save(stem,img,**k):
        b=io.BytesIO(); img.save(b,**k); b=b.getvalue(); 
        for f in os.listdir(out):
            if f.startswith(stem+'-'): os.remove(f'{out}/{f}')
        n=f"{stem}-{hashlib.sha256(b).hexdigest()[:4]}.{ {'WEBP':'webp','PNG':'png'}[k['format']] }"; open(f'{out}/{n}','wb').write(b); print(n,len(b)//1024,'KB'); return n
    f=dict(pic=save('title',Image.fromarray((np.clip(back,0,1)*255).astype(np.uint8)),format='WEBP',quality=80,method=6),
      map=save('title_map',Image.fromarray(mp),format='PNG',optimize=True))
    print(json.dumps(f))
    v=np.vstack([back[100:460,760:1560],np.dstack([near_,sway,mist])[::1,::1][100:460,760:1560]]); 
    dbg=np.dstack([near_,sway+robe+hem,mist])*.6+im*.4
    c=Image.new('RGB',(1600,1350)); c.paste(Image.fromarray((np.clip(dbg,0,1)*255).astype(np.uint8)).resize((1600,900)),(0,0)); c.paste(Image.fromarray((np.clip(back[110:310,780:1500],0,1)*255).astype(np.uint8)).resize((1080,300)),(0,900))
    c.save('work_t1.png')
