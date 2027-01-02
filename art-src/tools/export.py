# everything the game takes from the paintings: assets/faces/<name>-<4 of its content>.webp, a sheet of heads, src/art/portrait/painted.js
import sys, os, json, hashlib, io, re; sys.path.insert(0,'.')
import numpy as np, cv2
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
from sheets import *
from hair import hair_of, small, HAND
from data import facts
from old import lines_of, box, strips
ROOT=sys.argv[1]; OUT=f'{ROOT}/assets/faces'; Q=int(os.environ.get('Q','80'))
NAME={'villager':'wang_er_man'}
M=json.load(open('marks.json')); M['boatman']=M['watchman']      # (put together by boatman.py; the next three by beds.py)
M['groom']=M['wang_er']; M['wang_er_bed']=M['man']; M['song_he_bed']=M['song_he']; M['hu_whole']=M['hu_sanniang']      # (the last by whole.py)
M['yan_white']=M['yan_jiu']; HAND['yan_white']=HAND['yan_jiu']      # (by white.py)
HAND['hu_whole']=HAND['hu_sanniang']; M['last_emperor']=M['tianjiao']; HAND['last_emperor']=HAND['tianjiao']      # (by barehead.py)
MADE=('boatman','groom','wang_er_bed','song_he_bed','hu_whole','last_emperor','yan_white')
HEAD=144; COLS=11; R=(160,142,92)      # the round of faces.js, in units
def file_of(stem,b):
    n=f'{stem}-{hashlib.sha256(b).hexdigest()[:4]}.webp'; open(f'{OUT}/{n}','wb').write(b); return n
def one(n):
    z=np.load(f'fig/{n}.npz'); im=np.dstack([z['rgb'],z['a']]); key=NAME.get(n,n)
    if HAND[n].get('hair'):
        # under the picture: on the left the map of the hair (a quarter as wide, an eighth as high), beside it the lines of old age (old.py)
        m=np.full((112,792),230,np.uint8); h=(cv2.resize(hair_of(n,z),(198,112),interpolation=cv2.INTER_AREA)*255).astype(np.uint8); m[:,:198]=h; m[:,198:201]=h[:,-1:]
        b0=box(z['Q']); st=strips(lines_of(n,*HAND[n].get('old',['watchman',1.0])),b0); m[:,204:204+st.shape[1]]=np.clip(st*230,0,255)
        sh=np.zeros((1008,792,4),np.uint8); sh[:892]=im; sh[896:]=np.dstack([m,m,m,np.full_like(m,255)]); sh[892:896]=sh[896]; im2=sh
    else: im2=im
    b=io.BytesIO(); Image.fromarray(im2,'RGBA').save(b,'WEBP',quality=Q,alpha_quality=85,method=6,exact=False); b=b.getvalue(); f=file_of(key,b)
    d=facts(n,z); d['yaw']=round(float(np.radians(M[n]['yaw'])),2)
    for e in HAND[n].get('blind',[]): d['eyes'][e][4]=0.01
    for k in ('loose','side','neck','shut','still','speaks'):
        if k in HAND[n]: d[k]=HAND[n][k]
    if HAND[n].get('hair'): d['hair']=1; d['old']=b0
    x,y,r=[v*2.4 for v in R]; hd=Image.fromarray(im,'RGBA').crop((int(x-r),int(y-r),int(x+r),int(y+r))).resize((HEAD,HEAD),Image.LANCZOS)
    return key,{'file':f,**d},hd,len(b)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    for f in os.listdir(OUT):
        if re.search(r'-[0-9a-f]{4}\.webp$',f): os.remove(f'{OUT}/{f}')
    ns=[n for n,*_ in cells() if os.path.exists(f'fig/{n}.npz')]
    ns+=[n for n in MADE if os.path.exists(f'fig/{n}.npz')]
    with ProcessPoolExecutor(3) as ex: L=list(ex.map(one,ns))
    rows=(len(L)+COLS-1)//COLS; S=Image.new('RGBA',(HEAD*COLS,HEAD*rows)); [S.paste(h,((i%COLS)*HEAD,(i//COLS)*HEAD)) for i,(k,d,h,s) in enumerate(L)]
    b=io.BytesIO(); S.save(b,'WEBP',quality=78,alpha_quality=80,method=6); heads=file_of('heads',b.getvalue())
    js=lambda v: json.dumps(v,ensure_ascii=False,separators=(',',':'))
    t='''// Made by art-src/tools/export.py; not to be changed by hand. The paintings of assets/faces/: which file each one is, and where in it
// the eyes, brows and mouth are, in the card's units (330 by 372). What each number is: stage.js. Whose painting is whose: gallery.js.

/** All their heads on one sheet, for the small round faces: so large, so many in a row, in the order of PAINTED. */
export const HEADS = { file: '%s', size: %d, cols: %d };

export const PAINTED = {
%s
};
'''%(heads,HEAD,COLS,'\n'.join(f'  {k}: {js(d)},' for k,d,_,_ in L))
    open(f'{ROOT}/src/art/portrait/painted.js','w').write(t)
    print(len(L),sum(s for *_,s in L)//1024,'KB; heads',len(b.getvalue())//1024,'KB; painted.js',len(t)//1024,'KB')
