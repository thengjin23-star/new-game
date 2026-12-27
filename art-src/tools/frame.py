# every figure on a sheet of its own: 330x372 of the card's units, eyes always at the same height, edges see-through
import sys, json, os; sys.path.insert(0,'.')
from cutlib import *
from sheets import *
PX=2.4; FW,FH=int(330*PX),int(372*PX)
EYE_Y=128; CX=160          # where the eyes and the middle of the face stand, in units
FIT=json.load(open('fit.json')) if os.path.exists('fit.json') else {}
M=json.load(open('marks.json'))
def one(n, sheet, k):
    m=M[n]; fit=FIT.get(n,{})
    x0,y0,x1,y1=[v*k//2 for v in m['cell']]
    pad=60*k//2
    H,Wd=sheet.shape[:2]
    X0,X1=max(0,x0-pad),min(Wd,x1+pad); Y0,Y1=y0,y1
    cell=sheet[Y0:Y1,X0:X1]
    mat=matte_of(cell)
    if fit.get('halo'):
        c=cell.astype(np.int32); lo,hi=c.min(axis=2),c.max(axis=2)
        glow=(lo>176)&(hi-lo<78)&(c[...,0]>=c[...,2])
        far=(mat<0.45)&glow
        # what of the light runs on from there, up to the lines of the figure
        lines=(lo<176).astype(np.uint8); nn,lab=cv2.connectedComponents(((1-lines)&(mat<0.93)).astype(np.uint8),connectivity=4)
        ids=np.unique(lab[far]); ids=ids[ids>0]; run=np.isin(lab,ids)&(mat<0.93)&glow
        cell=cell.copy(); cell[run|far]=254
    p=np.array(m['p']); q=p[:,:2]*k/2+[x0-X0,0]
    size=np.sqrt(np.linalg.norm(p[234]-p[454])*np.linalg.norm(p[10]-p[152]))   # in pixels at 2x
    C,al,bg=cut(cell,mat)
    # white shut in by lines anywhere but in the eyes and the mouth: paper too
    cand=((W-cell.min(axis=2).astype(np.float32))<=fit.get('white',3.2)).astype(np.uint8)&(~bg)
    face=np.zeros(bg.shape,np.uint8)
    for ids in ([33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[362,398,384,385,386,387,388,466,263,249,390,373,374,380,381,382],[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]):
        cv2.fillPoly(face,[np.round(q[ids]).astype(np.int32)],1)
    face=cv2.dilate(face,np.ones((9,9),np.uint8))
    nn,lab,st,_=cv2.connectedComponentsWithStats(cand,connectivity=4)
    keep=[[v*k/2 for v in b] for b in fit.get('keep',[])]
    hole=np.zeros(bg.shape,bool)
    for i in range(1,nn):
        if st[i,4]<40*k*k/4: continue
        l=lab==i
        if face[l].mean()>0.2: continue
        cx,cy=st[i,0]+st[i,2]/2-(x0-X0),st[i,1]+st[i,3]/2
        # (white cloth over the breast is cloth)
        if cy>q[152,1]+0.12*(q[152,1]-q[10,1]) and mat[l].mean()>0.6 and st[i,4]>260*k*k/4: continue
        if any(b[0]<=cx<=b[2] and b[1]<=cy<=b[3] for b in keep): continue
        hole|=l
    # specks of paper between loose strands, close to the figure's edge and with ink all round them
    cand2=((W-cell.min(axis=2).astype(np.float32))<=fit.get('speck',16)).astype(np.uint8)&(~bg)&(~hole)
    ink=cv2.erode(cv2.cvtColor(cell,cv2.COLOR_RGB2GRAY),np.ones((2*k+7,2*k+7),np.uint8))
    dist=cv2.distanceTransform((~(bg|hole)).astype(np.uint8),cv2.DIST_L2,5)
    nn,lab,st,cen=cv2.connectedComponentsWithStats(cand2,connectivity=4)
    for i in range(1,nn):
        ar=st[i,4]
        if ar>900*k*k/4 or ar<2: continue
        y,x=int(cen[i][1]),int(cen[i][0]); b=st[i]
        sl=(slice(b[1],b[1]+b[3]),slice(b[0],b[0]+b[2])); l=lab[sl]==i
        if face[sl][l].mean()>0.1 or dist[sl][l].min()>13*k: continue
        if any(bb[0]<=x-(x0-X0)<=bb[2] and bb[1]<=y<=bb[3] for bb in keep): continue
        if ink[sl][l].mean()>(140 if y<q[152,1]+0.5*(q[152,1]-q[10,1]) else 100): continue
        hole[sl]|=l
    # and the pale rims such specks leave
    cand3=((W-cell.min(axis=2).astype(np.float32))<=fit.get('rim',46)).astype(np.uint8)&(~bg)&(~hole)&((cell.max(axis=2).astype(int)-cell.min(axis=2))<14)
    dist=cv2.distanceTransform((~(bg|hole)).astype(np.uint8),cv2.DIST_L2,5)
    nn,lab,st,cen=cv2.connectedComponentsWithStats(cand3,connectivity=4)
    for i in range(1,nn):
        ar=st[i,4]
        if ar>110*k*k/4: continue
        y,x=int(cen[i][1]),int(cen[i][0]); b=st[i]; sl=(slice(b[1],b[1]+b[3]),slice(b[0],b[0]+b[2])); l=lab[sl]==i
        if face[sl][l].mean()>0.1 or dist[sl][l].min()>4*k or ink[sl][l].mean()>120: continue
        if any(bb[0]<=x-(x0-X0)<=bb[2] and bb[1]<=y<=bb[3] for bb in keep): continue
        if y>q[152,1]+0.9*(q[152,1]-q[10,1]) and not fit.get('longhair'): continue
        hole[sl]|=l
    if hole.any():
        cell2=cell.copy(); cell2[hole]=254
        # cut again with these as paper
        fg=~(bg|hole); c=cell.astype(np.float32)
        kk=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)); F=cv2.blur(cv2.erode(cell,kk).astype(np.float32),(3,3))
        a=np.clip(np.max((W-c)/np.maximum(W-F,6),axis=2),0,1); d=cv2.distanceTransform(fg.astype(np.uint8),cv2.DIST_L2,5); t=np.clip((d-1.6)/2.4,0,1)
        al=a*(1-t)+t; al[~fg]=0; C=np.where(al[...,None]>0.995,c,np.clip((c-(1-al[...,None])*W)/np.maximum(al,0.02)[...,None],0,255)); bg=bg|hole
    # a drop of white with nothing round it
    lite=((cell.min(axis=2)>198)&(al>0.12)).astype(np.uint8); nn,lab,st,_=cv2.connectedComponentsWithStats(lite,connectivity=8)
    for i in range(1,nn):
        b=st[i]
        if b[4]>420*k*k/4: continue
        g=5*k; sl=(slice(max(0,b[1]-g),b[1]+b[3]+g),slice(max(0,b[0]-g),b[0]+b[2]+g)); l=(lab[sl]==i).astype(np.uint8)
        ring=(cv2.dilate(l,np.ones((2*g-1,2*g-1),np.uint8))>0)&(l==0)
        if (al[sl][ring]<0.12).mean()>0.62 and face[sl][l>0].mean()<0.1: al[sl][cv2.dilate(l,np.ones((3,3),np.uint8))>0]=0
    # only this figure: what is joined to it, or floats close by it (a loose strand)
    solid=(al>0.05).astype(np.uint8); nn,lab,st,cen=cv2.connectedComponentsWithStats(solid,connectivity=8)
    main=np.argmax([st[i,4] if x0-X0-pad*0.2<=cen[i][0]<=x1-X0+pad*0.2 else 0 for i in range(1,nn)])+1
    near=cv2.dilate((lab==main).astype(np.uint8),np.ones((41,41),np.uint8))
    for i in range(1,nn):
        if i==main: continue
        l=lab==i
        inside=x0-X0<=cen[i][0]<=x1-X0
        if not inside or st[i,4]<14*k*k/4 or near[l].mean()<0.5: al[l]=0
    # units
    s=(2.32/0.92)*(size/216)**0.8*fit.get('s',1)     # pixels at 2x to a unit
    s=s*k/2
    eye=q[[33,133,362,263]].mean(0); mid=(q[234]+q[454])/2
    ox=mid[0]*0.5+eye[0]*0.5; oy=eye[1]
    tx,ty=(CX+fit.get('dx',0))*PX,(EYE_Y+fit.get('dy',0))*PX
    r=PX/s
    A=np.array([[r,0,tx-ox*r],[0,r,ty-oy*r]],np.float32)
    C=bleed(C,al,9)
    pm=np.dstack([C*al[...,None],al*255]).astype(np.float32)
    interp=cv2.INTER_AREA if r<0.8 else cv2.INTER_CUBIC
    o=cv2.warpAffine(pm,A,(FW,FH),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
    a=np.clip(o[...,3]/255,0,1); rgb=np.where(a[...,None]>1e-3,o[...,:3]/np.maximum(a,1e-3)[...,None],0)
    rgb=np.clip(rgb,0,255)
    for b in fit.get('gone',[]):
        sl=(slice(b[1],b[3]),slice(b[0],b[2])); a[sl][(rgb[sl].min(axis=2)>170)]=0
    for b in fit.get('fill',[]):
        sl=(slice(b[1],b[3]),slice(b[0],b[2])); m=(rgb[sl].min(axis=2)>150)|(a[sl]<0.9); m=cv2.dilate(m.astype(np.uint8),np.ones((3,3),np.uint8))>0; rgb[sl][m]=b[4:7]; a[sl][m]=1
    if 'poly' in fit:
        m=np.zeros(a.shape,np.uint8); cv2.fillPoly(m,[np.array(fit['poly'][0],np.int32)],1); m=(m>0)&((rgb.min(axis=2)>150)|(a<0.9)); m=cv2.dilate(m.astype(np.uint8),np.ones((3,3),np.uint8))>0; rgb[m]=fit['poly'][1]; a[m]=1
    if fit.get('robe'):
        # white cloth taken for paper: shut in on every side, on the breast
        Qp=q@A[:,:2].T+A[:,2]; chin=Qp[152]
        nn,lab,st,_=cv2.connectedComponentsWithStats((a<0.97).astype(np.uint8),connectivity=4); out=set(np.unique(np.concatenate([lab[0],lab[:,0],lab[:,-1]])))
        orig=cv2.warpAffine(cell.astype(np.float32),A,(FW,FH),flags=cv2.INTER_LINEAR,borderValue=(254,254,254))
        for i in range(1,nn):
            if i in out: continue
            cx,cy=st[i,0]+st[i,2]/2,st[i,1]+st[i,3]/2
            if cy<chin[1]-6*PX or not (chin[0]-52*PX<cx<chin[0]+72*PX): continue
            l=lab==i; t=a[l][:,None]; rgb[l]=np.minimum(orig[l],np.array([250,249,246])); a[l]=1
    if 'steam' in fit:
        b=fit['steam']; sl=(slice(b[1],b[3]),slice(b[0],b[2])); t=cv2.GaussianBlur(np.pad(a[sl]*(rgb[sl].min(axis=2)>150),12),(0,0),5)[12:-12,12:-12]; a[sl]=np.where(rgb[sl].min(axis=2)>150,0,a[sl]); m=t*0.55; keep_=a[sl]>0.3; a[sl]=np.where(keep_,a[sl],m); rgb[sl]=np.where(keep_[...,None],rgb[sl],248)
    Q=(q@A[:,:2].T+A[:,2])/PX       # the marks, in units
    bottom=np.where(a[:,FW//4:FW*3//4].max(axis=1)>0.5)[0].max()/PX
    return rgb.astype(np.float32),a,Q,p[:,2]*k/2*r/PX,dict(size=float(size),r=float(r),bottom=float(bottom))
def load(f):
    p3=f'up/{f}@3.png'
    if os.path.exists(p3) and os.path.getmtime(p3)>0:
        try:
            im=Image.open(p3); im.load(); return np.asarray(im.convert('RGB')),3
        except Exception: pass
    return np.asarray(Image.open(f'up/{f}.png').convert('RGB')),2
if __name__=='__main__':
    os.makedirs('fig',exist_ok=True); want=sys.argv[1:]; info=json.load(open('fig/info.json')) if os.path.exists('fig/info.json') else {}
    for f,((Cn,R),names) in SHEETS.items():
        ns=[n for n in names.split() if (not want or n in want or f in want) and n in M]
        if not ns: continue
        sheet,k=load(f)
        for n in ns:
            rgb,a,Q,z,inf=one(n,sheet,k)
            np.savez_compressed(f'fig/{n}.npz',rgb=rgb.astype(np.uint8),a=(a*255).astype(np.uint8),Q=Q,z=z)
            info[n]=inf; print(n,k,{x:round(y,2) for x,y in inf.items()},flush=True)
    json.dump(info,open('fig/info.json','w'))
