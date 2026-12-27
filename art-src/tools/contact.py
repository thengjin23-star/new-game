import sys, numpy as np
from PIL import Image, ImageDraw
out,cols=sys.argv[1],int(sys.argv[2]); names=sys.argv[3:]
s=float(__import__('os').environ.get('S','0.42')); B=np.array(eval(__import__('os').environ.get('BG','(86,104,84)')),np.float32)
T=[]
for n in names:
    z=np.load(f'fig/{n}.npz'); a=z['a'][...,None]/255.0; im=(z['rgb']*a+B*(1-a)).astype(np.uint8)
    im=Image.fromarray(im); im=im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS); ImageDraw.Draw(im).text((4,4),n,fill=(255,240,120)); T.append(im)
w,h=T[0].size; rows=(len(T)+cols-1)//cols; S=Image.new('RGB',(w*cols,h*rows))
for i,t in enumerate(T): S.paste(t,((i%cols)*w,(i//cols)*h))
S.save(out); print(S.size)
