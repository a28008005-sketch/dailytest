import re
src=open('/home/claude/s/mk2.py').read();exec(src[:src.index("fin={}")])
fin=pickle.load(open('fin4.pkl','rb'))
def parts(x):
    x=x[:int(1.2*SR)];x=x/np.abs(x).max();e=np.sqrt((x[:len(x)//120*120].reshape(-1,120)**2).mean(1));on=np.where(e>.004)[0][0];l0=np.where(e>.3*e[on:on+70].max())[0];l0=l0[l0>=on][0]
    return x,max(0,on*120-240),l0*120
u=lambda y:y/(np.sqrt((y**2).mean())+1e-9)
def build(con,x,l0,lead,vl,lv):
    tr=x[l0-lead:l0+int(vl*SR)].copy();n=int((vl-.02)*SR);tr[-n:]*=(.5+.5*np.cos(np.linspace(0,np.pi,n)))
    tr/=np.abs(tr).max()/.5;c=u(con)*lv;k=240;c=c.copy();c[:600]*=np.linspace(0,1,600);c[-k:]*=np.linspace(1,0,k);tr[:k]*=np.linspace(0,1,k);y=np.zeros(len(c)+len(tr)-k);y[:len(c)]+=c;y[len(c)-k:]+=tr;return y
def sc(y,sy):
    l=logit(r16(y));h=[t[0] for t in hear(r16(y))];return float(l[:,V.index(sy)].max())-.3*(len(h)>2)-.4*(bool(h) and h[0]!=sy),h
def run(sy,L):
    L.sort(key=lambda t:-t[0]);print(sy,[(round(t[0],2),)+t[1:3] for t in L[:5]],flush=True);return L[0][3]
L=[]
for w in ['vanilla','vase','van','vet','vest','visit','venus','vacation','vote','voice','view','vine','volcano','violin']:
    if w not in m: continue
    x,s,l0=parts(W(w));y0=psola(x[s:l0],.22)
    if y0 is None: continue
    for lead in(240,600):
        for lv in(.06,.12):
            y=build(y0,x,l0,lead,.09,lv);a,h=sc(y,'v');L.append((a,(w,lead,lv),h,y))
fin['cv_v']=run('v',L)
L=[]
for w in ['thick','thin','thumb','thirty','thunder','thursday','theater','thief','thirsty','think','thank you','thanksgiving']:
    if w not in m: continue
    x,s,l0=parts(W(w));seg_=x[s:max(l0-120,s+720)]
    for lo in(900,2000):
        n0=bp(noise(seg_,.26),lo,11000)
        for lead in(240,700):
            for lv in(.02,.05):
                y=build(n0,x,l0,lead,.09,lv);a,h=sc(y,'θ');L.append((a,(w,lo,lead,lv),h,y))
fin['cv_θ']=run('θ',L)
L=[]
s_=load(R+'speak/mouth/snd/n.mp3',SR)
for a0 in np.arange(.04,.26,.03):
    y0=psola(s_[int(a0*SR):int((a0+.12)*SR)],.42)
    if y0 is None: continue
    s1,h=ev(y0,'n',(.05,.12)) if 'ev' in globals() else (0,[])
    r=[ctx(y0,'n',lv,vb) for lv in(.05,.12) for vb in(VB,VI)];L.append((float(np.mean([q[0] for q in r])),round(float(a0),2),[(round(float(q[0]),2),' '.join(q[1])) for q in r],y0))
for w in ['no','new','nose','night','name','net','nut','nap','nine','now','nurse','nest']:
    if w not in m: continue
    x,s,l0=parts(W(w));y0=psola(x[s:l0],.24)
    if y0 is None: continue
    for lead in(240,700):
        y=build(y0,x,l0,lead,.09,.13);a,h=sc(y,'n');L.append((a,(w,lead),h,y))
fin['cv_n']=run('n',L)
L=[]
for w in [w for w in m if ' ' not in w and w[0] in 'ck' and len(w)>2 and w[1] in 'aoue' and w[:2] not in('ce',)]:
    x,s,l0=parts(W(w));v0=voice(x);l1=max(l0,v0)
    for g_ in(2,4):
        for vl in(.08,.12):
            y=x[max(0,l1-int(.1*SR)):l1+int(vl*SR)].copy();c=min(l1,int(.1*SR));e=np.ones(len(y));e[:c]=g_;r=min(480,c);e[c-r:c]=np.linspace(g_,1,r);y*=e;n=int((vl-.02)*SR);y[-n:]*=(.5+.5*np.cos(np.linspace(0,np.pi,n)));a,h=sc(y,'k');L.append((a,(w,g_,vl),h,y))
fin['cv_k']=run('k',L)
pickle.dump(fin,open('fin5.pkl','wb'))
