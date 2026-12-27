import sys, numpy as np
from PIL import Image
T=[]; B=np.array((60,74,64))
for a in sys.argv[2:]:
    n,*b=a.split(':'); b=[int(v) for v in b[0].split(',')] if b else (130,0,620,480)
    z=np.load(f'fig/{n}.npz'); al=z['a'][...,None]/255.0; T.append(Image.fromarray((z['rgb']*al+B*(1-al)).astype(np.uint8)).crop(b))
h=max(t.height for t in T); S=Image.new('RGB',(sum(t.width for t in T),h)); x=0
for t in T: S.paste(t,(x,0)); x+=t.width
S.save(sys.argv[1]); print(S.size)
