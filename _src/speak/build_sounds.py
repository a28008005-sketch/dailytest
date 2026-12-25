"""웨일리 스피킹 소리별 음원 speak/mouth/snd/*.mp3 만들기
Kokoro-82M(am_fenrir, Apache-2.0)에게 그 소리가 든 짧은 말을 읽히고, 소리 길이 출력(kd.onnx)으로 그 소리만 잘라 늘인다.
후보 여러 개를 앱의 발음 모델(speak/model, HuBERT)로 들어 보고 목표 소리로 가장 잘 들리는 것을 고른다."""
import numpy as np,onnxruntime as ort,subprocess,json,os,sys
from kokoro_onnx.tokenizer import Tokenizer
O=ort.SessionOptions();O.intra_op_num_threads=1
tk=Tokenizer();VO=np.load('voices-v1.0.bin');S=ort.InferenceSession('kd.onnx',O);H=ort.InferenceSession('hub.onnx',O)
V=json.load(open(sys.argv[1]+'/speak/model/vocab.json'));V=V if isinstance(V,list) else V['phones']
SR=24000
def run(p,sp):
    ids=tk.tokenize(p);a,d=S.run(None,{'tokens':np.array([[0,*ids,0]]),'style':VO['am_fenrir'][len(ids)].reshape(1,256).astype('f4'),'speed':np.array([sp],'f4')})
    d=d.reshape(-1);return a.reshape(-1),np.concatenate([[0],np.cumsum(d)])*600
def ff(y,af,sr=SR):
    r=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-']+(['-af',af] if af else[])+['-f','f32le','-ar',str(sr),'-'],input=y.astype('f4').tobytes(),capture_output=True).stdout
    return np.frombuffer(r,'f4').copy()
def fade(y,a=.012,b=.05):
    y=y.copy();n=min(int(a*SR),len(y)//3);m=min(int(b*SR),len(y)//2);y[:n]*=np.linspace(0,1,n);y[-m:]*=np.linspace(1,0,m);return y
def hear(y):
    x=ff(np.concatenate([np.zeros(6000),y,np.zeros(6000)]),None,16000);x=x/(np.abs(x).max()+1e-7)
    l=H.run(None,{'wave':x[None].astype('f4')})[0][0];l=np.exp(l-l.max(1,keepdims=True));l/=l.sum(1,keepdims=True)
    ids=l.argmax(1);out=[]
    for i,k in enumerate(ids):
        if k and (i==0 or ids[i-1]!=k): out.append(V[k])
    return out,l
K={'eɪ':'A','aɪ':'I','oʊ':'O','aʊ':'W','ɔɪ':'Y','tʃ':'ʧ','dʒ':'ʤ','ɝ':'ɜɹ','ɚ':'əɹ'}
VOW='æ ɛ ɪ i ɑ ʌ ə ɔ ʊ u eɪ aɪ oʊ aʊ ɔɪ ɝ ɚ'.split()
CONT='f v θ ð s z ʃ ʒ h m n ŋ l ɹ'.split();GL='w j'.split();ST='p t k b d ɡ tʃ dʒ'.split()
PAIR=['k s','ɡ z','k w','j u','j ə','ə l','w ʌ','w ɑ','ə n','ə m','ɑ ɹ','ɔ ɹ','ɛ ɹ','ɪ ɹ','ʊ ɹ','aɪ ɚ','aʊ ɚ','t s','j ɚ','j ʊ']
NAME={'æ':'ae','ɛ':'eh','ɪ':'ih','i':'iy','ɑ':'aa','ʌ':'uh','ə':'ax','ɔ':'ao','ʊ':'oo','u':'uw','eɪ':'ey','aɪ':'ay','oʊ':'ow','aʊ':'aw','ɔɪ':'oy','ɝ':'er','ɚ':'axr','θ':'th','ð':'dh','ʃ':'sh','ʒ':'zh','ŋ':'ng','ɹ':'r','ɡ':'g','tʃ':'ch','dʒ':'jh','j':'y'}
nm=lambda u:'-'.join(NAME.get(x,x) for x in u.split())
C1='ðə wˈɜɹd ˈɪz: '
def cands(u):
    k=''.join(K.get(x,x) for x in u.split())
    def cut(pre,mid,post,sp,ext=(0,0),stretch=None):
        a,c=run(pre+mid+post,sp);n=len(tk.tokenize(pre));m=len(tk.tokenize(mid))
        y=a[max(0,int(c[1+n]+ext[0]*SR)):int(c[1+n+m]+ext[1]*SR)]
        if stretch and len(y)>400:
            r=max(.35,min(1.,len(y)/SR/stretch))
            if r<.97: y=ff(y,f'rubberband=tempo={r}')
        return y
    if u in VOW:
        for sp in (.55,.7):
            for pre,post in ((C1+'h','d.'),(C1+'b','d.'),(C1+'s','t.'),(C1,'.')):
                yield cut(pre,'ˈ'+k,post,sp,(.015,-.015) if post!='.' else (-.02,.08),.5)
    elif u in PAIR:
        for sp in (.6,.75):
            for pre,post in ((C1,'.'),('','.'),(C1+'b','.')) if u[0] not in 'kɡt' else ((C1+'bˈɑ','.'),(C1+'ˈɪ','.')):
                yield cut(pre,('ˈ' if u[0] not in 'kɡt' or u=='k w' else '')+k,post,sp,(-.01,.08),.5)
    elif u in CONT:
        for sp in (.5,.7):
            for pre,post in (('ˈʌ','ˈʌ.'),(C1+'ˈɪ','.'),(C1,'ˈi.'),('ˈɑ','ˈɑ.')): yield cut(pre,k,post,sp,(.012,-.012),.3 if u=='h' else .6)
    elif u in GL:
        for sp in (.5,.7):
            for v in 'ʌəu': yield cut(C1,k,'ˈ'+v+'.',sp,(-.01,.09),.35)
    else:
        for sp in (.6,.8,1.):
            for v in ('ʌ','ə','ɪ'):
                for e in ((.03,.06) if u in('p','t','k','tʃ') else (.07,.1)): yield cut(C1,k,'ˈ'+v+'.',sp,(-.03,e))
rep={}
ALL=VOW+CONT+GL+ST+PAIR
for u in ALL[int(sys.argv[2])::2]:
    best=None
    for y in cands(u):
        if len(y)<700: continue
        y=fade(y);h,l=hear(y);t=u.split();s=np.mean([l[:,V.index(x)].max() for x in t])
        ex=[x for x in h if x not in t and not(u in ST+GL and x in 'ʌ ə ɪ ɑ ʊ'.split())];s-=.35*len(ex)
        if len(t)>1 and h==t: s+=.4
        if best is None or s>best[0]: best=(float(s),h,y)
    s,h,y=best;v=y[np.abs(y)>.3*np.abs(y).max()];g=min((.055 if u in 'f θ s ʃ h p t k tʃ'.split() else .11)/np.sqrt((v**2).mean()),.9/np.abs(y).max());y=y*g
    y=np.concatenate([np.zeros(960),y,np.zeros(1920)])
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','56k',f'out2/{nm(u)}.mp3'],input=y.astype('f4').tobytes(),check=True)
    rep[u]=(round(s,2),h,round(len(y)/SR,2));print(u,nm(u),*rep[u],flush=True)
