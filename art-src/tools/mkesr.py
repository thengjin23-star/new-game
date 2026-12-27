# Real-ESRGAN "anime 6B" (.pth) made into an ONNX graph, without torch: only tensors and dicts are read out of the pickle.
import zipfile, pickle, numpy as np, io, collections, sys
import onnx
from onnx import helper as H, TensorProto as T, numpy_helper as N
P='models/esrgan_anime6b.pth'
z=zipfile.ZipFile(P); names=z.namelist(); root=[n for n in names if n.endswith('data.pkl')][0][:-len('data.pkl')]
class St:
    def __init__(s,dt): s.dt=dt
DT={'FloatStorage':np.float32,'HalfStorage':np.float16,'DoubleStorage':np.float64,'LongStorage':np.int64}
def rebuild(storage, offset, size, stride, *a):
    arr=storage
    n=int(np.prod(size)) if size else 1
    x=np.lib.stride_tricks.as_strided(arr[offset:], shape=size, strides=[s*arr.itemsize for s in stride])
    return np.array(x)
class U(pickle.Unpickler):
    def find_class(s, m, n):
        if m=='torch._utils' and n=='_rebuild_tensor_v2': return rebuild
        if m=='torch' and n in DT: return DT[n]
        if m=='collections' and n=='OrderedDict': return collections.OrderedDict
        raise pickle.UnpicklingError(f'{m}.{n}')
    def persistent_load(s, pid):
        kind, typ, key, loc, num = pid
        return np.frombuffer(z.read(f'{root}data/{key}'), dtype=typ)
d=U(io.BytesIO(z.read(root+'data.pkl'))).load()
sd=d.get('params_ema') or d.get('params') or d
print(len(sd), list(sd)[:4], list(sd)[-4:])
nodes=[]; init=[]
def conv(x,name,out,act=False):
    w=sd[name+'.weight'].astype(np.float32); b=sd[name+'.bias'].astype(np.float32)
    init.append(N.from_array(w,name+'.w')); init.append(N.from_array(b,name+'.b'))
    o=out if not act else out+'_c'
    nodes.append(H.make_node('Conv',[x,name+'.w',name+'.b'],[o],kernel_shape=[3,3],pads=[1,1,1,1]))
    if act: nodes.append(H.make_node('LeakyRelu',[o],[out],alpha=0.2))
    return out
init.append(N.from_array(np.array(0.2,np.float32),'k02'))
init.append(N.from_array(np.array([1,1,2,2],np.float32),'sc')); init.append(N.from_array(np.array([],np.float32),'roi'))
f=conv('x','conv_first','f0'); x=f
for i in range(6):
    x0=x
    for r in (1,2,3):
        a=x; feats=[a]
        for c in range(1,6):
            inp=feats[0]
            if len(feats)>1:
                inp=f'b{i}r{r}c{c}in'; nodes.append(H.make_node('Concat',feats,[inp],axis=1))
            o=conv(inp,f'body.{i}.rdb{r}.conv{c}',f'b{i}r{r}c{c}',act=c<5)
            feats.append(o)
        nodes.append(H.make_node('Mul',[feats[-1],'k02'],[f'b{i}r{r}m'])); nodes.append(H.make_node('Add',[f'b{i}r{r}m',a],[f'b{i}r{r}o'])); x=f'b{i}r{r}o'
    nodes.append(H.make_node('Mul',[x,'k02'],[f'b{i}m'])); nodes.append(H.make_node('Add',[f'b{i}m',x0],[f'b{i}o'])); x=f'b{i}o'
conv(x,'conv_body','bb'); nodes.append(H.make_node('Add',['bb',f],['s'])); x='s'
for u in (1,2):
    nodes.append(H.make_node('Resize',[x,'roi','sc'],[f'up{u}'],mode='nearest',nearest_mode='floor',coordinate_transformation_mode='asymmetric'))
    x=conv(f'up{u}',f'conv_up{u}',f'u{u}',act=True)
x=conv(x,'conv_hr','hr',act=True); conv(x,'conv_last','y')
g=H.make_graph(nodes,'esr',[H.make_tensor_value_info('x',T.FLOAT,[1,3,None,None])],[H.make_tensor_value_info('y',T.FLOAT,[1,3,None,None])],init)
m=H.make_model(g,opset_imports=[H.make_opsetid('',13)]); m.ir_version=8
onnx.checker.check_model(m); onnx.save(m,'models/esr.onnx'); print('saved')
