import numpy as np,subprocess,json,onnxruntime as ort
R='/home/claude/dailytest/';H=ort.InferenceSession('/home/claude/s/hub.onnx');V=json.load(open(R+'speak/model/vocab.json'));V=V if isinstance(V,list) else V['phones']
def load(f,sr=16000,af=None): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f]+(['-af',af] if af else [])+['-f','f32le','-ar',str(sr),'-ac','1','-'],capture_output=True).stdout,'f4').copy()
def logit(x):
    x=np.concatenate([np.zeros(4000),x,np.zeros(4000)]).astype('f4');x/=np.abs(x).max()+1e-7
    l=H.run(None,{'wave':x[None]})[0][0];l=np.exp(l-l.max(1,keepdims=True));return l/l.sum(1,keepdims=True)
def hear(x):
    l=logit(x);i=l.argmax(1);o=[]
    for t,k in enumerate(i):
        if k and (t==0 or i[t-1]!=k): o.append((V[k],round(t*.02-.25,2),round(float(l[t,k]),2)))
    return o
