from h import *
import re,json as J,sys
from scipy.linalg import solve_toeplitz
from scipy.signal import lfilter,butter,sosfilt
m=J.loads(re.search(r'=(\{.*?\});?\s*$',open(R+'speak/audio-map.js').read().strip(),re.S).group(1));SR=24000
rng=np.random.default_rng(3);W=lambda w:load(R+'speak/'+m[w],SR)
def lpc(s,p=26):
    s=s*np.hanning(len(s));r=np.correlate(s,s,'full')[len(s)-1:len(s)+p];r=r.copy();r[0]*=1.0005;a=solve_toeplitz(r[:p],r[1:p+1]);return np.r_[1,-a]
def bp(x,lo,hi): return sosfilt(butter(4,[lo,min(hi,11500)],'band',fs=SR,output='sos'),x)
def whisper(s,dur,tilt=.0):
    "유성음 구간 s 의 울림(공명)만 살려 바람 소리로"
    s=np.append(s[0],s[1:]-.95*s[:-1]);N=480;H=240;T=int(dur*SR);out=np.zeros(T+N);nf=max(1,(len(s)-N)//H)
    for i,t in enumerate(range(0,T,H)):
        c=min(nf-1,int(i*nf/(T/H)));a=lpc(s[c*H:c*H+N]);e=rng.standard_normal(N+200);y=lfilter([1],a,e)[200:];y/=np.sqrt((y**2).mean())+1e-9;out[t:t+N]+=y*np.hanning(N)
    y=out[:T];return bp(y,250,9500)
def norm(y,r,pk=.6): return y*min(r/np.sqrt((y**2).mean()+1e-12),pk/np.abs(y).max())
def voice(x):
    k=len(x)//120;l=bp(x,90,350)[:k*120].reshape(k,120);l=np.sqrt((l**2).mean(1));return np.where(l>.25*l.max())[0][0]*120
def burst(c):
    n=int(.012*SR);e=rng.standard_normal(n+400);b={'p':(300,2200),'t':(3000,9000),'k':(1400,3800)}[c];y=bp(e,*b)[400:];return y*np.exp(-np.arange(n)/(.004*SR))
def stop(c,w,d=.2,sp=.09):
    x=W(w);v=voice(x);y=whisper(x[v+int(.01*SR):v+int((.01+sp)*SR)],d);y/=np.abs(y).max()
    if c=='t': z=bp(rng.standard_normal(len(y)+400),3000,9500)[400:];y=y*.55+z/np.abs(z).max()*.8*np.exp(-np.arange(len(y))/(.045*SR))
    t=np.arange(len(y))/SR;y*=np.minimum(1,t/.006)*np.exp(-np.maximum(0,t-.05)/.055);y[-480:]*=np.linspace(1,0,480)
    b=burst(c);y[:len(b)]+=b/np.abs(b).max()*{'p':1.0,'t':.9,'k':1.1}[c];return norm(y,.11,.65)
if __name__=='__main__':
    for c,ws in {'p':['put','push','pull','pup','puppy','pocket','pot','perfect'],'t':['tub','turtle','turn','tuna','top','took'],'k':['cup','cut','cook','cookie','could','curtain']}.items():
        for w in ws:
            if w in m:
                y=stop(c,w);l=logit(load_y:=np.interp(np.arange(0,len(y),1.5),np.arange(len(y)),y));print(c,w,hear(load_y),'P=%.2f'%l[:,V.index(c)].max())
