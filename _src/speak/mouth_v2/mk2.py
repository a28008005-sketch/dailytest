import re
src=open('/home/claude/s/mk.py').read();exec(src[:src.index("for p in 'æ")])
def ctx(y,p,lv,vb):
    k=int(.2*SR);z=y[int(.06*SR):int(.06*SR)+k].copy();z[:480]*=np.linspace(0,1,480);n=240;z[-n:]*=np.linspace(1,0,n);z*=lv/np.sqrt((z**2).mean());vb=vb/np.abs(vb).max()*.6;yy=np.r_[z,np.zeros(len(vb)-n)];yy[len(z)-n:]+=vb;l=logit(r16(yy));return l[:,V.index(p)].max(),[q[0] for q in hear(r16(yy))]
def seg(w,p): return [r for r in res[p] if r[1]==w][0]
VI=None
for d,w,a,b,e,c in res['i']:
    VI=psola(W(w)[max(0,a-240):b+240],.3)
    if VI is not None: break
VI[:240]*=np.linspace(0,1,240);VI[-2400:]*=np.linspace(1,0,2400)
fin={}
for p in 'n v z ð s ʃ θ f l m ɹ'.split():
    L=[]
    for d,w,a,b,e,c in res[p]:
        x=W(w)
        for typ in (['n'] if p in 'fsʃθ' else ['v'] if p in 'nlmɹ' else ['v','vn']):
            if typ=='n': y=bp(noise(x[a:max(b,a+720)],.5),{'f':1200,'θ':1400,'s':3500,'ʃ':1700}[p],11000)
            else:
                y=psola(x[max(0,a-240):b+240],.48)
                if y is None: continue
                if typ=='vn':
                    nn=bp(noise(x[a:max(b,a+720)],.48),{'v':1200,'ð':1400,'z':3800}[p],11000);y=bp(y,70,2500);y=y/np.sqrt((y**2).mean())+nn/np.sqrt((nn**2).mean())*(.5 if p=='z' else .25)
            r=[ctx(y,p,lv,vb) for lv in((.01,.03,.08) if p in 'fsʃθ' else (.04,.09)) for vb in(VB,VI)];L.append((float(np.mean([q[0] for q in r])),w,typ,[(round(float(q[0]),2),' '.join(q[1])) for q in r],y))
    L.sort(key=lambda t:-t[0]);print(p,[(round(t[0],2),t[1],t[2]) for t in L[:4]],L[0][3],flush=True);fin[p]=L[0][4]
# 모음: 낱말 틀 안에 넣어 확인
for p,fr in {'æ':['cat','sad','bad'],'ɪ':['pig','sit','big'],'ɛ':['pet','bed']}.items():
    L=[]
    for d,w,a,b,e,c in res[p]:
        y=psola(W(w)[max(0,a-240):b+240],.45)
        if y is None: continue
        r=[]
        for f in fr:
            if f not in m: continue
            x=W(f);q=[t for v_,t,pr in hear(r16(x)) if v_ in(p,'æ','ɛ','ɪ')]
            if not q: continue
            s=voice(x)+int(.02*SR);en=np.sqrt((x[:len(x)//240*240].reshape(-1,240)**2).mean(1));z=s//240+np.where(en[s//240:]<.35*en.max())[0][0]
            yy=y[1200:1200+int(.22*SR)].copy();yy*=np.abs(x).max()/np.abs(yy).max();yy[:120]*=np.linspace(0,1,120);yy[-240:]*=np.linspace(1,0,240);l=np.r_[x[:s],yy,x[z*240:]];lg=logit(r16(l));r.append((float(lg[:,V.index(p)].max()),' '.join(t[0] for t in hear(r16(l)))))
        L.append((np.mean([t[0] for t in r]),w,r,y))
    L.sort(key=lambda t:-t[0]);print(p,[(round(float(t[0]),2),t[1]) for t in L[:5]],L[0][2]);fin[p]=L[0][3]
pickle.dump(fin,open('fin.pkl','wb'))
