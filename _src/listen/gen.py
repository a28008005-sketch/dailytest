import sys,os,json,re,time,hashlib,numpy as np,subprocess,difflib
import kd; from asr import *; from items import U,B
import ph
me,N=int(sys.argv[1]),int(sys.argv[2]); LIM=int(sys.argv[3]) if len(sys.argv)>3 else 10**9
os.makedirs('out',exist_ok=True)
key=lambda t:hashlib.sha1(t.encode()).hexdigest()[:12]
inB={i[0] for d in B['days'].values() for i in d['items']}
T=sorted(U,key=lambda t:(t not in inB,key(t)))[me::N][:LIM]
def flat(p): return ''.join(c for c in p if c not in "ˈˌ .,!?;:“”\"…-—").replace('ɾ','t').replace('T','t').replace('ᵊ','ə').replace('ɐ','ə')
def ps(h):
    try: return flat(ph.g(ph.say(re.sub(r'["\[\]()]','',h)))[0])
    except Exception: return ''
def cut(x,sr):
    f=120; e=np.sqrt((x[:len(x)//f*f].reshape(-1,f)**2).mean(1)); on=np.where(e>max(e.max()*0.006,1e-4))[0]
    a=max(0,on[0]*f-int(.05*sr)); b=min(len(x),(on[-1]+1)*f+int(.12*sr)); y=x[a:b].copy()
    n1=int(.012*sr); n2=int(.05*sr); y[:n1]*=np.linspace(0,1,n1); y[-n2:]*=np.linspace(1,0,n2)
    v=y[np.abs(y)>.02]; rms=np.sqrt((v**2).mean()); y*=min(.115/rms,.93/np.abs(y).max()); return y.astype('float32')
sr=24000; C1='ðə wˈɜɹd ˈɪz: '; C2='nˈʌmbəɹ wˈʌn. '
def speak(pre,p,sp):
    a,d,d0,ids=kd.run(pre+p,speed=sp)
    if not pre: return a
    n=len(kd.tk.tokenize(pre)); s=int((d0+d[:n].sum())*600); b=max(0,s-5280)
    w=a[b:s+720]; q=b+int(np.argmin([(w[i:i+240]**2).mean() for i in range(0,len(w)-240,240)]))*240
    return a[q:]
def enc(y,sr,o):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','56k',o],input=y.tobytes(),check=True)
r=rec(1);log=open(f'log{me}.jsonl','a');t0=time.time()
if __name__=='__main__':
  for i,t in enumerate(T):
    o=f'out/{key(t)}.mp3'
    if os.path.exists(o): continue
    p=ph.phon(t);best=None
    # 낱말을 혼자 읽히면 첫 f·s 소리가 v·z 로 뭉개진다. 앞에 말을 붙여 읽히고 잘라 낸다.
    short=len(t.split())<4; soft=flat(p.lstrip('“'))[:1] in 'fsʃθʧhpktð'
    for pre,sp in ((C1,.72),(C2,.72),(C1,.8),(C1,.66),('',1.0)) if short or soft else (('',.72),(C1,.72),('',.78)):
        y=cut(speak(pre,p,sp),sr)
        if not os.environ.get('ALL') and not short and int(key(t)[:4],16)%6 and not any(w in t for w in ph.D) and t not in ph.FIX: best=(-1,'',sp,y); break
        h=hear(r,np.concatenate([np.zeros(7000),y,np.zeros(9000)]).astype('float32'),sr)
        s=difflib.SequenceMatcher(None,ps(h),flat(p),autojunk=False).ratio()
        if best is None or s>best[0]: best=(s,h,(pre[:3],sp),y)
        if s>=(.9 if len(p)>14 else .999): break
    enc(best[3],sr,o+'.tmp.mp3'); os.rename(o+'.tmp.mp3',o)
    log.write(json.dumps({'t':t,'s':round(best[0],3),'h':best[1],'sp':best[2],'d':round(len(best[3])/sr,2)},ensure_ascii=False)+'\n');log.flush()
  print('done',me,len(T),time.time()-t0)
