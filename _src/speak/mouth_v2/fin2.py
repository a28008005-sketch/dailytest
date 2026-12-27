src=open('/home/claude/s/fin.py').read();exec(src[:src.index("# 모음 -")])
OUT=pickle.load(open('OUT.pkl','rb'));N_=lambda y,r=.12:norm(y,r,.62)
def pick(p,w,pad,dur,src_):
    r=[r for r in src_[p] if r[1]==w][0];return fade(psola(W(w)[max(0,r[2]-pad):r[3]+pad],dur))
def frame(y,p,f):
    x=W(f);s=voice(x)+int(.02*SR);en=np.sqrt((x[:len(x)//240*240].reshape(-1,240)**2).mean(1));z=s//240+np.where(np.r_[en[s//240:],0]<.35*en.max())[0][0]
    yy=y[1000:1000+int(.2*SR)].copy();yy*=np.abs(x).max()/np.abs(yy).max();yy[:120]*=np.linspace(0,1,120);yy[-240:]*=np.linspace(1,0,240);q=np.r_[x[:s],yy,x[z*240:]];lg=logit(r16(q));return float(lg[:,V.index(p)].max()),' '.join(lab(q))
for p,n,src_,fr in [('æ','ae',res,['cat','sad','bad']),('ɪ','ih',res,['pig','big','sit']),('ʊ','oo',rb,['cook','push','foot']),('ɝ','er',rb,['bird','girl','turn']),('ə','ax',rb,['but','cup']),('ʌ','uh',rb,['cup','bus','duck'])]:
    L=[]
    for d,w,a,b,e,c in src_[p]:
        for dur in(.34,.42):
            y=psola(W(w)[max(0,a-240):b+240],dur)
            if y is None: continue
            y=fade(y);fs=[frame(y,p,f) for f in fr if f in m];h=lab(y);q=[V[i] for i in range(1,42)];sc=np.mean([t[0] for t in fs])+.5*(h==[p])-.4*(bool(h) and p not in h);L.append((float(sc),w,dur,h,fs,y))
    L.sort(key=lambda t:-t[0]);print(p,[(round(t[0],2),)+t[1:4] for t in L[:3]],[(round(a,2),b) for a,b in L[0][4]],flush=True);OUT[n]=L[0][5];OUT['q_'+n]=L[0][0]
# 짧은 첫소리
def cut(w,vl,pre=.1,tgt=None,ph=None):
    x=W(w)[:int(1.2*SR)];x=x/np.abs(x).max();e=np.sqrt((x[:len(x)//120*120].reshape(-1,120)**2).mean(1));on=np.where(e>.004)[0][0];l0=np.where(e>.3*e[on:on+70].max())[0];l0=l0[l0>=on][0]*120;s0=max(0,on*120-240,l0-int(.2*SR))
    if l0-s0<600: s0=max(0,l0-1200)
    y=x[s0:l0+int(vl*SR)].copy();n=int((vl-.03)*SR);y[-n:]*=(.5+.5*np.cos(np.linspace(0,np.pi,n)));c=l0-s0;g=np.clip((tgt or .1)/(np.sqrt((y[:c]**2).mean())+1e-9),1,7);E_=np.ones(len(y));E_[:c]=g;r=min(480,c);E_[c-r:c]=np.linspace(g,1,r);y*=E_;y[:120]*=np.linspace(0,1,120);return N_(y)
def best(k,sy,ws,vls=(.08,.1,.13),bad='i oʊ eɪ u'):
    L=[]
    for w in ws:
        if w not in m: continue
        for vl in vls:
            y=cut(w,vl);h=lab(y);L.append((float(logit(r16(y))[:,V.index(sy)].max())-.4*(bool(h) and h[0]!=sy)-.3*(len(h)>2)-.15*any(z in bad.split() for z in h),w,vl,h,y))
    L.sort(key=lambda t:-t[0]);print(k,[(round(t[0],2),)+t[1:4] for t in L[:4]],flush=True);OUT[k]=L[0][4]
al=[w for w in m if ' ' not in w and len(w)>2]
best('d','d',[w for w in al if w[0]=='d' and w[1] in 'uoa']);best('g','ɡ',[w for w in al if w[0]=='g' and w[1] in 'uoa']);best('b','b',[w for w in al if w[0]=='b' and w[1] in 'uoa'])
best('l','l',[w for w in al if w[0]=='l' and w[1] in 'uoae'],(.09,.13));best('r','ɹ',[w for w in al if w[0]=='r' and w[1] in 'uoa']);best('z','z',['zoo','zip','zebra'],(.07,.09))
best('dh','ð',[w for w in m if w.split() and w.split()[0] in('the','those','this','that','there','then')][:120],(.09,.12))
L=[]
for w in('push','pull','pocket','pup'):
    for vw in(.1,.12,.15):
        for g_ in(.5,.7,.9):
            y=stop2('p',w,.08,vw,g_);h=lab(y);L.append((float(logit(r16(y))[:,V.index('p')].max())-.35*(len(h)>2)-.6*(vw-.1)/.05*.2-.4*(bool(h) and h[0]!='p'),w,vw,g_,h,y))
L.sort(key=lambda t:-t[0]);print('p',[(round(t[0],2),)+t[1:5] for t in L[:4]]);OUT['p']=N_(L[0][5])
# ŋ: 앞 모음 뒤에서 확인
L=[]
x=W('sing');pk=[t for v_,t,_ in hear(r16(x)) if v_=='ŋ'];s=int(pk[0]*SR)-600 if pk else 0
for d,w,a,b,e,c in rb['ŋ']:
    y=psola(W(w)[max(0,a-120):b+120],.42)
    if y is None or not s: continue
    y=fade(y);yy=y[600:600+4800].copy();yy*=.35*np.abs(x).max()/np.abs(yy).max();yy[:240]*=np.linspace(0,1,240);q=np.r_[x[:s],yy];L.append((float(logit(r16(q))[:,V.index('ŋ')].max()),w,lab(q),y))
L.sort(key=lambda t:-t[0]);print('ŋ',[(round(t[0],2),)+t[1:3] for t in L[:3]]);OUT['ng']=L[0][3];OUT['q_ng']=L[0][0]
pickle.dump(OUT,open('OUT2.pkl','wb'))
