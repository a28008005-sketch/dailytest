from g import *
def stop2(c,w,asp=.09,vow=.075,g=.4):
    x=W(w);x=x/np.abs(x).max();v=voice(x);o=max(0,v-int({'p':.045,'t':.085,'k':.09}[c]*SR));real=x[o:v].copy();real*=.35/ (np.abs(real).max()+1e-9)
    wh=whisper(x[v:v+int(.07*SR)],asp+.05);wh*=.3/np.abs(wh).max()
    if c=='t': z=bp(rng.standard_normal(len(wh)+400),3000,9500)[400:];wh=wh*.5+z/np.abs(z).max()*.3
    t=np.arange(len(wh))/SR;wh*=np.exp(-np.maximum(0,t-asp)/.02)
    vo=x[v:v+int(vow*SR)].copy();q=int(.015*SR);vo[:q]*=np.linspace(0,1,q);n=len(vo);vo*=np.r_[np.ones(n//3),.5+.5*np.cos(np.linspace(0,np.pi,n-n//3))]*g
    y=np.zeros(int((asp+.09)*SR)+len(vo));y[:len(real)]+=real;b=burst(c);y[:len(b)]+=b/np.abs(b).max()*.55;y[:len(wh)]+=wh;a=int(asp*SR);y[a:a+n]+=vo
    e=np.where(np.abs(y)>.002)[0][-1];return norm(y[:e+1],.12,.65)
def r16(y): return np.interp(np.arange(0,len(y),1.5),np.arange(len(y)),y)
if __name__=='__main__':
    for c,ws in {'p':['push','pull','puppy','pocket','potato','pajamas','perfect'],'t':['tub','tuna','today','tomato','turtle'],'k':['cook','cookie','cup','curtain']}.items():
        for w in ws:
            if w in m:
                for a,vw,g in((.09,.075,.4),(.06,.07,.7)):
                    y=stop2(c,w,a,vw,g);print(c,w,a,g,hear(r16(y)),'P=%.2f'%logit(r16(y))[:,V.index(c)].max())
    x=W('push');v=voice(x);print('real push cut',hear(r16(x[v-1200:v+1800])))
