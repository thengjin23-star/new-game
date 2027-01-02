# (3.2) 衍九, beaten: the painting he had, with all his hair gone white (head, brows, moustache, beard). fig/yan_jiu.npz -> fig/yan_white.npz
import numpy as np, cv2
z=np.load('fig/yan_jiu.npz'); v=z['rgb'].astype(np.float32)/255; a=z['a'].astype(np.float32)/255; H,W=a.shape
L=v@np.array([.3,.55,.15],np.float32); sat=v.max(2)-v.min(2)
ss=lambda a_,b_,x: (lambda t:t*t*(3-2*t))(np.clip((x-a_)/(b_-a_),0,1))
# where there is hair at all (points of the file): the knot behind the crown, the head, before the ear, the locks at his back, brows, moustache, beard
P=[
 [(196,118),(206,96),(232,80),(246,88),(262,118),(252,132),(232,146),(218,152),(204,136)],
 [(246,150),(262,138),(300,128),(345,128),(392,138),(430,164),(448,186),(456,210),(440,188),(424,180),(408,190),(392,178),(360,176),(330,178),(312,188),(306,214),(312,240),(300,262),(288,292),(284,320),(286,352),(292,392),(302,430),(296,436),(282,416),(272,372),(262,336),(256,306),(244,292),(226,290),(212,304),(208,330),(214,356),(228,380),(246,388),(244,444),(208,442),(200,470),(178,508),(168,512),(176,470),(190,430),(196,372),(190,330),(178,280),(182,230),(200,190),(222,172)],
 [(320,284),(340,262),(352,254),(372,256),(404,258),(402,270),(380,272),(352,276)],
 [(438,276),(444,262),(462,262),(476,278),(470,282),(456,276)],
 [(352,408),(360,390),(380,376),(412,376),(416,386),(390,396),(368,402),(364,420),(356,440),(364,452),(394,462),(410,440),(424,430),(434,440),(444,420),(440,396),(438,376),(450,388),(458,410),(456,440),(452,470),(448,500),(440,560),(424,540),(400,510),(384,488),(362,470),(350,440)],
]
m=np.zeros((H,W),np.uint8)
for p in P: cv2.fillPoly(m,[np.array(p,np.int32)],255,cv2.LINE_AA)
m=cv2.GaussianBlur(cv2.dilate(m,np.ones((5,5),np.uint8)),(0,0),2.2).astype(np.float32)/255
# of that, what is hair by its colour: not skin, not the gold
hue=1-ss(.17,.27,sat)
# (well inside it the warm strands are hair too: the light of the crown on them)
F=[[(206,102),(228,92),(240,96),(250,114),(242,130),(224,144),(208,130)],
 [(256,152),(300,142),(330,150),(300,180),(290,200),(278,250),(250,276),(215,286),(190,280),(190,230),(205,192),(228,172)]]
f=np.zeros((H,W),np.uint8)
for p in F: cv2.fillPoly(f,[np.array(p,np.int32)],255,cv2.LINE_AA)
hue=np.maximum(hue,cv2.GaussianBlur(f,(0,0),3).astype(np.float32)/255)
k=m*hue
# white, a little cold in the shade, its strokes still to be seen
g=np.clip(.33+.93*L,0,1)*ss(-.1,.2,L)
white=np.stack([g*.985,g*.99,np.minimum(1,g*1.0)],2)
o=v*(1-k[...,None])+white*k[...,None]
np.savez_compressed('fig/yan_white.npz',rgb=(np.clip(o,0,1)*255).astype(np.uint8),a=z['a'],Q=z['Q'],z=z['z'])
