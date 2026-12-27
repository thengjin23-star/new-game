import onnxruntime as ort, numpy as np
from PIL import Image
o=ort.SessionOptions(); o.intra_op_num_threads=4
S=ort.InferenceSession('models/esr.onnx', o, providers=['CPUExecutionProvider'])
def up4(im, tile=256, pad=12):
    a=np.asarray(im.convert('RGB')).astype(np.float32)/255; h,w,_=a.shape
    out=np.zeros((h*4,w*4,3),np.float32)
    p=np.pad(a,((pad,pad),(pad,pad),(0,0)),mode='reflect')
    for y in range(0,h,tile):
        for x in range(0,w,tile):
            hh=min(tile,h-y); ww=min(tile,w-x)
            t=p[y:y+hh+2*pad, x:x+ww+2*pad]
            r=S.run(None,{'x':t.transpose(2,0,1)[None]})[0][0].transpose(1,2,0)
            out[y*4:(y+hh)*4, x*4:(x+ww)*4]=r[pad*4:(pad+hh)*4, pad*4:(pad+ww)*4]
    return Image.fromarray((np.clip(out,0,1)*255+0.5).astype(np.uint8))
