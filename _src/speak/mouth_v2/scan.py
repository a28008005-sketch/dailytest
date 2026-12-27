from g2 import *
import pickle,time
want='æ ɛ ɪ i ɑ u oʊ l n m f v s z ʃ θ ð ɹ'.split();BANDS=np.geomspace(100,9000,25)
def feat(x):
    H_=120;N=600;w=np.hanning(N);F=[];X=np.pad(x,(N//2,N))
    for i in range(0,len(x),H_): 
        s=np.abs(np.fft.rfft(X[i:i+N]*w))**2;f=np.fft.rfftfreq(N,1/SR);F.append([np.log(s[(f>=a)&(f<b)].sum()+1e-7) for a,b in zip(BANDS[:-1],BANDS[1:])])
    return np.array(F)
res={p:[] for p in want};t0=time.time()
for w in [k for k in m if ' ' not in k]:
    try:x=W(w)
    except Exception: continue
    if len(x)<4000: continue
    l=logit(r16(x));F=feat(x)
    for p in want:
        c=l[:,V.index(p)]
        for t in np.where(c>.85)[0]:
            if t>0 and c[t-1]>.85: continue
            c0=int(((t*.02-.25)+.01)/.005)
            for off in range(-6,8,2):
                j=c0+off
                if j<3 or j>len(F)-4: continue
                r=F[j-1:j+2].mean(0);d=np.sqrt(((F-r)**2).mean(1));a=b=j
                while a>0 and d[a-1]<1.15:a-=1
                while b<len(F)-1 and d[b+1]<1.15:b+=1
                e=np.sqrt((x[a*120:b*120+1]**2).mean());res[p].append((round((b-a)*.005,3),w,a*120,b*120,float(e),float(c[t])))
for p in want:
    s={}
    for r in sorted(res[p],reverse=True): s.setdefault(r[1],r)
    res[p]=list(s.values())[:14];print(p,[(r[0],r[1],round(r[4],3)) for r in res[p][:9]])
pickle.dump(res,open('res.pkl','wb'));print(time.time()-t0)
