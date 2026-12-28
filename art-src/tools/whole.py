# (3.1) 胡三娘, through her 雷劫: the painting she had, without the mole at the corner of her eye. fig/hu_sanniang.npz -> fig/hu_whole.npz
import numpy as np, cv2
z=np.load('fig/hu_sanniang.npz'); v=z['rgb'].copy()
m=np.zeros(v.shape[:2],np.uint8); cv2.circle(m,(319,325),8,255,-1,cv2.LINE_AA)
v=cv2.inpaint(v,(m>0).astype(np.uint8)*255,6,cv2.INPAINT_TELEA)
np.savez_compressed('fig/hu_whole.npz',rgb=v,a=z['a'],Q=z['Q'],z=z['z'])
