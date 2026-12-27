import re
src=open('/home/claude/s/mk2.py').read();exec(src[:src.index("fin={}")])
fin=pickle.load(open('fin.pkl','rb'));lex=json.load(open(R+'speak/model/lexicon-ipa.json'))
def first(w):
    v=lex.get(w);v=v[0] if isinstance(v,list) and v and isinstance(v[0],(list,str)) and not(isinstance(v[0],str) and len(v[0])<3) else v
    return v
k0=list(lex)[:2];print(k0,[lex[k] for k in k0])
def spell(p,w):
    return {'v':w[0]=='v','z':w[0]=='z','ʃ':w[:2]=='sh','θ':w[:2]=='th' and w not in('the','this','that','they','them','there','then','these','those','their','than'),'ð':w in('the','this','that','they','them','there','then','these','those','their','than'),'n':w[0]=='n','ɹ':w[0]=='r','k':w[0] in 'ck' and w[1] not in 'hnei' ,'t':w[0]=='t' and w[1] not in 'hrw','g':w[0]=='g' and w[1] in 'aou','d':w[0]=='d' and w[1]!='r','b':w[0]=='b' and w[1] in 'aou','p':w[0]=='p' and w[1] in 'aou'}[p]
VOWELS='aɪ aʊ eɪ i oʊ u æ ɑ ɔ ɔɪ ə ɚ ɛ ɝ ɪ ʊ ʌ'.split()
for p in 'v z ʃ θ ð n ɹ k t g d b p'.split():
    sy={'g':'ɡ'}.get(p,p);L=[];cnt={}
    for w in m:
        ww=w.split()[0] if w.split() else ''
        if (' ' in w and p not in 'θð') or len(ww)<2 or not spell(p,ww) or (p=='θ' and ww.startswith('thr')): continue
        cnt[ww]=cnt.get(ww,0)+1
        if cnt[ww]>14: continue
        x=W(w)[:int(1.2*SR)]
        if len(x)<4000: continue
        x=x/np.abs(x).max();e=np.sqrt((x[:len(x)//120*120].reshape(-1,120)**2).mean(1));on=np.where(e>.004)[0]
        if len(on)==0: continue
        s0=max(0,on[0]*120-240);l0=np.where(e>.3*e[on[0]:on[0]+70].max())[0];l0=l0[l0>=on[0]][0]*120   # 모음이 커지는 곳
        if l0-s0<600: s0=max(0,l0-1200)
        for vl in(.09,.13):
            y=x[s0:l0+int(vl*SR)].copy();n=int((vl-.03)*SR);y[-n:]*=(.5+.5*np.cos(np.linspace(0,np.pi,n)))
            c=l0-s0;cr=np.sqrt((y[:c]**2).mean())+1e-9;tgt={'v':.09,'z':.09,'ʃ':.09,'θ':.05,'ð':.1,'n':.12,'ɹ':.12,'k':.09,'t':.09,'p':.07}.get(p,.1);gg=np.clip(tgt/cr,1,7);env_=np.ones(len(y))*1.;env_[:c]=gg;r=int(.02*SR);env_[max(0,c-r):c]=np.linspace(gg,1,min(r,c));y*=env_
            y[:120]*=np.linspace(0,1,120);y=norm(y,.12,.6);l=logit(r16(y));h=[t[0] for t in hear(r16(y))];ex=[t for t in h if t!=sy];sc=l[:,V.index(sy)].max()-.35*sum(t not in VOWELS for t in ex)-.15*max(0,len(ex)-1)+min(.15,c/SR);L.append((float(sc),w,vl,round(c/SR,3),' '.join(h),y))
    L.sort(key=lambda t:-t[0]);print(p,[t[:5] for t in L[:4]],flush=True);fin['cv_'+p]=L[0][5];pickle.dump(fin,open('fin4.pkl','wb'))
pickle.dump(fin,open('fin4.pkl','wb'))
