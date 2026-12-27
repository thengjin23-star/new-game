# a figure with a grid of its own pixels over it: grid.py <out> <name> <x0,y0,x1,y1> [scale]
import sys, numpy as np
from PIL import Image, ImageDraw
out,n,b=sys.argv[1:4]; k=float(sys.argv[4]) if len(sys.argv)>4 else 2; x0,y0,x1,y1=map(int,b.split(','))
z=np.load(f'fig/{n}.npz'); r=z['rgb'].astype(np.float32); a=z['a'][...,None]/255.
im=(r*a+np.array([96,128,112])*(1-a)).astype(np.uint8)[y0:y1,x0:x1]
I=Image.fromarray(im).resize((int((x1-x0)*k),int((y1-y0)*k)),Image.LANCZOS); d=ImageDraw.Draw(I)
for x in range(x0//50*50,x1,50): d.line([((x-x0)*k,0),((x-x0)*k,9999)],fill=(255,255,0) if x%100==0 else (110,110,0)); d.text(((x-x0)*k+2,2),str(x),fill=(255,255,255))
for y in range(y0//50*50,y1,50): d.line([(0,(y-y0)*k),(9999,(y-y0)*k)],fill=(255,255,0) if y%100==0 else (110,110,0)); d.text((2,(y-y0)*k+2),str(y),fill=(255,255,255))
I.save(out); print(I.size)
