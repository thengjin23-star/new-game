import sys; sys.path.insert(0,'.')
import json, numpy as np
from PIL import Image, ImageDraw, ImageFont
M=json.load(open('marks.json')); names=sys.argv[2:] or list(M); S=330
RU=[33,246,161,160,159,158,157,173,133]; RL=[33,7,163,144,145,153,154,155,133]
LU=[362,398,384,385,386,387,388,466,263]; LL=[362,382,381,380,374,373,390,249,263]
MU=[78,191,80,81,82,13,312,311,310,415,308]; ML=[78,95,88,178,87,14,317,402,318,324,308]
OU=[61,185,40,39,37,0,267,269,270,409,291]; OL=[61,146,91,181,84,17,314,405,321,375,291]
RB=[70,63,105,66,107]; LB=[336,296,334,293,300]
sheets={}
cols=6; rows=(len(names)+cols-1)//cols
out=Image.new('RGB',(cols*S,rows*S),(90,90,90)); d=ImageDraw.Draw(out)
for k,n in enumerate(names):
    m=M[n]; p=np.array(m['p']); f=m['sheet']
    if f not in sheets: sheets[f]=Image.open(f'up/{f}.png').convert('RGB')
    x0,y0,x1,y1=m['cell']
    ids=RU+RL+LU+LL+OU+OL+RB+LB; q=p[ids,:2]; lo,hi=q.min(0),q.max(0); mid=(lo+hi)/2; s=max(hi-lo)*1.35
    bx=(x0+mid[0]-s/2,y0+mid[1]-s/2)
    im=sheets[f].crop((int(bx[0]),int(bx[1]),int(bx[0]+s),int(bx[1]+s))).resize((S,S),Image.LANCZOS)
    ox,oy=(k%cols)*S,(k//cols)*S; out.paste(im,(ox,oy))
    def line(ids,col):
        pts=[(ox+(x0+p[i,0]-bx[0])/s*S, oy+(y0+p[i,1]-bx[1])/s*S) for i in ids]; d.line(pts,fill=col,width=1)
    for a,c in ((RU,(255,0,0)),(LU,(255,0,0)),(RL,(0,90,255)),(LL,(0,90,255)),(MU,(255,0,200)),(ML,(0,170,0)),(OU,(255,140,0)),(OL,(255,140,0)),(RB,(150,0,255)),(LB,(150,0,255))): line(a,c)
    d.text((ox+4,oy+4),f"{n} yaw{m['yaw']:.0f} b{m['blink']} j{m['jaw']}",fill=(200,0,0))
out.save(sys.argv[1]); print(out.size)
