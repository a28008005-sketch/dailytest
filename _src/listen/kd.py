import numpy as np,onnxruntime as ort
from kokoro_onnx.tokenizer import Tokenizer
tk=Tokenizer(); VO=np.load('voices-v1.0.bin')
o=ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1
S=ort.InferenceSession('kd.onnx',o,providers=['CPUExecutionProvider'])
def run(p,voice='am_fenrir',speed=.72):
    ids=tk.tokenize(p); st=VO[voice][len(ids)]
    a,d=S.run(None,{'tokens':np.array([[0,*ids,0]],dtype=np.int64),'style':st.reshape(1,256).astype('float32'),'speed':np.array([speed],dtype='float32')})
    return a.reshape(-1),d.reshape(-1)[1:-1],float(d.reshape(-1)[0]),ids
