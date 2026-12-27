# from the marks to what the game needs: in units of the card's paper
import sys, json, os, hashlib; sys.path.insert(0,'.')
import numpy as np
from PIL import Image
from sheets import *
HAND=json.load(open('hand.json'))
FIT=json.load(open('fit.json')) if os.path.exists('fit.json') else {}
RU=[33,246,161,160,159,158,157,173,133]; RL=[33,7,163,144,145,153,154,155,133]
LU=[362,398,384,385,386,387,388,466,263]; LL=[362,382,381,380,374,373,390,249,263]
MU=[78,191,80,81,82,13,312,311,310,415,308]; ML=[78,95,88,178,87,14,317,402,318,324,308]
XS=np.linspace(-1,1,7)
def curve(Q,ids,c,ax,hw):
    n=np.array([-ax[1],ax[0]]); d=Q[ids]-c; X=d@ax/hw; Y=d@n
    o=np.argsort(X); return np.interp(XS,X[o],Y[o])
def eye(Q,U,L):
    A,B=Q[U[0]],Q[U[-1]]; c=(A+B)/2; ax=(B-A)/np.linalg.norm(B-A); hw=np.linalg.norm(B-A)/2
    return c,ax,hw,curve(Q,U,c,ax,hw),curve(Q,L,c,ax,hw)
r=lambda v,n=1:[round(float(x),n) for x in np.ravel(v)]
def facts(n,z):
    Q=z['Q']; Z=z['z']; fit=FIT.get(n,{})
    o={}
    es=[]
    for U,L,bl,bu in ((RU,RL,[55,65,52,53,46],[107,66,105,63,70]),(LU,LL,[285,295,282,283,276],[336,296,334,293,300])):
        c,ax,hw,u,l=eye(Q,U,L); mid=np.array([Q[bl].mean(0),Q[bu].mean(0)]).mean(0)
        gap=abs((mid-c)@np.array([-ax[1],ax[0]]))+u.min()
        k=1.09  # (the corners as painted are a little further out than the marks)
        X=XS[1:-1]/k; F=np.stack([np.ones(5),X,X*X],1)*(1-X*X)[:,None]; reg=np.diag([0,0.02,0.12])
        fit3=lambda v: np.linalg.solve(F.T@F+reg,F.T@v[1:-1])
        es.append(r(c)+r(ax,3)+r(hw*k)+r(max(3,gap*0.8))+r(fit3(u),2)+r(fit3(l),2))
    o['eyes']=es
    o['brows']=[r([(Q[107]+Q[55])/2,(Q[105]+Q[52])/2,(Q[70]+Q[46])/2]),r([(Q[336]+Q[285])/2,(Q[334]+Q[282])/2,(Q[300]+Q[276])/2])]
    A,B=Q[78],Q[308]; c=(A+B)/2; ax=(B-A)/np.linalg.norm(B-A); hw=np.linalg.norm(B-A)/2; nn=np.array([-ax[1],ax[0]])
    o['mouth']=r(c)+r(ax,3)+r(hw)+r((Q[152]-c)@nn)+r((Q[2]-c)@nn)+r(curve(Q,MU,c,ax,hw))+r(curve(Q,ML,c,ax,hw))
    o['corners']=r([Q[61],Q[291]])
    w=np.sqrt(((Q[234]-Q[454])**2).sum()+(Z[234]-Z[454])**2); h=np.sqrt(((Q[10]-Q[152])**2).sum()+(Z[10]-Z[152])**2)
    o['head']=r((Q[234]+Q[454])/2)+r([w,h])
    o['chin']=r(Q[152]); o['nose']=r(Q[4])
    return o
if __name__=='__main__':
    M=json.load(open('marks.json')); D={}
    for n,f,C,R,i in cells():
        if not os.path.exists(f'fig/{n}.npz'): continue
        z=np.load(f'fig/{n}.npz'); D[n]=facts(n,z); D[n]['yaw']=round(np.radians(M[n]['yaw']),2)
        for e in HAND[n].get('blind',[]): D[n]['eyes'][e][4]=0.01
        for k in ('loose','side','neck','shut','still','speaks'):
            if k in HAND[n]: D[n][k]=HAND[n][k]
        if HAND[n].get('hair'): D[n]['hair']=1
    json.dump(D,open('data.json','w')); print(len(D), len(json.dumps(D))//1024,'KB'); print(json.dumps(D['lin_chen']))
