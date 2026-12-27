import re
src=open('/home/claude/s/mk2.py').read();exec(src[:src.index("fin={}")])
F=pickle.load(open('fin.pkl','rb'));F5=pickle.load(open('fin5.pkl','rb'));rb=pickle.load(open('resb.pkl','rb'));OUT={}
lab=lambda y:[t[0] for t in hear(r16(y))]
def iso(y,p): l=logit(r16(y));h=lab(y);return float(l[:,V.index(p)].max())-.35*sum(z!=p for z in h)
def fade(y,b=.12): return norm(shape(y,.025,b),.12,.6)
# 모음 - 따로 떼어도 그 소리로 들리는 것
for p,n,src_ in [('i','iy',res),('ɑ','aa',res),('u','uw',res),('ɛ','eh',res),('ɪ','ih',res),('æ','ae',res),('ʊ','oo',rb),('ɔ','ao',rb),('ə','ax',rb),('ʌ','uh',rb),('ɝ','er',rb),('ɚ','axr',rb),('ŋ','ng',rb)]:
    L=[]
    for d,w,a,b,e,c in src_[p]:
        for dur in(.34,.45):
            y=psola(W(w)[max(0,a-240):b+240],dur)
            if y is None: continue
            y=fade(y);L.append((iso(y,p),w,dur,lab(y),y))
    L.sort(key=lambda t:-t[0]);print(p,[(round(t[0],2),)+t[1:4] for t in L[:3]],flush=True);OUT[n]=L[0][4]
if iso(OUT['ae'],'æ')<.5:
    OUT['ae']=fade(F['æ']);print('ae <- framed best (cat/sad 1.00)')
if iso(OUT['ih'],'ɪ')<.5: OUT['ih']=fade(F['ɪ'])
v=voice(x:=W('old'));e=np.where(np.abs(x)>.02)[0]
L=[]
for w in ['old','boat','blow','low','go','no','show','toe','bow','snow','grow']:
    if w not in m: continue
    x=W(w);v=voice(x)
    for a in(0,.03,.06):
        for d in(.2,.28,.36):
            y=x[v+int(a*SR):v+int((a+d)*SR)].copy()
            if len(y)<2400: continue
            y=fade(y,.09);L.append((iso(y,'oʊ'),w,a,lab(y),y))
L.sort(key=lambda t:-t[0]);print('oʊ',[(round(t[0],2),)+t[1:4] for t in L[:3]]);OUT['ow']=L[0][4]
N_=lambda y,r=.12:norm(y,r,.62)
OUT['p']=N_(stop2('p','push',.08,.085,.42));print('p',lab(OUT['p']))
for k,p in dict(b='b',d='d',g='g',t='t',r='ɹ',z='z',sh='ʃ',dh='ð').items(): OUT[k]=N_(F5['cv_'+p]);print(k,lab(OUT[k]))
OUT['k']=N_(F5['cv_k']);OUT['v']=N_(F5['cv_v'])
OUT['m']=fade(F['m']);OUT['l']=fade(F['l'])
s_=load(R+'speak/mouth/snd/n.mp3',SR)[:int(.32*SR)].copy();s_[-1400:]*=np.linspace(1,0,1400);OUT['n']=N_(s_)
OUT['s']=norm(shape(F['s'],.04,.12),.07,.5);OUT['f']=norm(shape(F['f'],.04,.12),.06,.5)
x=W('thick');OUT['th']=norm(shape(F5['cv_θ'][:1] if 0 else bp(noise(x[int(.02*SR):int(.02*SR)+1500],.48),1200,11000),.04,.12),.055,.5)
L=[]
for d,w,a,b,e,c in rb['h']:
    x=W(w);y=bp(noise(x[a:max(b,a+720)],.32),300,8000);L.append((ctx(y,'h',.02,VB)[0]+ctx(y,'h',.05,VB)[0],w,y))
L.sort(key=lambda t:-t[0]);print('h',[(round(float(t[0]),2),t[1]) for t in L[:3]]);OUT['h']=norm(shape(L[0][2],.03,.1),.06,.5)
# 끝에 다른 소리가 붙던 것 다듬기
for n,p in dict(ch='tʃ',jh='dʒ',w='w',y='j').items():
    x=load(R+f'speak/mouth/snd/{n}.mp3',SR);L=[]
    for e in np.arange(.12,len(x)/SR,.02):
        y=x[:int(e*SR)].copy();k=int(.06*SR);y[-k:]*=np.linspace(1,0,k);h=lab(y);L.append((iso(y,p)+.35*(len(h)==2 and h[0]==p),round(float(e),2),h,y))
    L.sort(key=lambda t:-t[0]);print(n,L[0][:3]);OUT[n]=N_(L[0][3])
for k in list('bdgtkvzn')+['sh','dh','r','m','l','ae','ih','th','f','s']: print(k,len(OUT[k])/SR,lab(OUT[k]),end=' | ')
pickle.dump(OUT,open('OUT.pkl','wb'))
