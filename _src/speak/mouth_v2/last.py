src=open('/home/claude/s/fin.py').read();exec(src[:src.index("# 모음 -")])
s2=open('/home/claude/s/fin2.py').read();exec(s2[s2.index("N_=lambda"):s2.index("# 짧은")]
 .split("for p,n,src_,fr in")[0]);exec(s2[s2.index("def cut("):s2.index("def best(")])
def rob(y,p):
    r=[];hs=[]
    for pad in(0,900,2300,4100):
        for g in(1,.5):
            z=np.r_[np.zeros(pad),y*g,np.zeros(pad//2+500)]+rng.normal(0,1e-4,len(y)+pad+pad//2+500);l=logit(r16(z));h=lab(z);r.append(float(l[:,V.index(p)].max())-.5*(bool(h) and h[0]!=p));hs.append(''.join(h))
    return float(np.mean(r)),hs
def save(n,y,at,CLd='/home/claude/dailytest/speak/mouth/'):
    z=np.r_[np.zeros(720),y,np.zeros(1800)].astype('f4');subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','80k',CLd+f'snd/{n}.mp3'],input=z.tobytes(),check=True)
    f=CLd+f'clip/{n}.mp4';d=float(subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout);x=np.zeros(int(d*SR),'f4');p=int(at*SR);y=y[:len(x)-p];x[p:p+len(y)]=y
    subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-f','f32le','-ar','24000','-ac','1','-i','-','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','64k','-movflags','+faststart','/tmp/o.mp4'],input=x.tobytes(),check=True);subprocess.run(['mv','/tmp/o.mp4',f],check=True)
L=[]
o=load('ih0.mp3',SR)
for e in(.2,.24,.28,.34): L.append((*rob(N_(fade(o[int(.03*SR):int(e*SR)],.06)),'ɪ'),('원래',e),N_(fade(o[int(.03*SR):int(e*SR)],.06))))
for w in 'big pig sit hit king kitten pinch win swim fish bin dish kick chin pin wig dig lip sick'.split():
    if w not in m: continue
    x=W(w);v=voice(x)
    for a in(.01,.03,.05):
        for d in(.12,.16,.2):
            y=fade(x[v+int(a*SR):v+int((a+d)*SR)],.07);L.append((*rob(y,'ɪ'),(w,a,d),y))
for d,w,a,b,e,c in res['ɪ']:
    y=psola(W(w)[max(0,a-240):b+240],.3)
    if y is not None: y=fade(y);L.append((*rob(y,'ɪ'),(w,'psola'),y))
L.sort(key=lambda t:-t[0]);print([(round(t[0],2),t[2],t[1][:4]) for t in L[:4]]);save('ih',L[0][3],.45)
L=[];o=load('dh0.mp3',SR);cnt={}
for e in(.16,.2,.24,.28,.32): y=N_(fade(o[:int(e*SR)],.07));L.append((*rob(y,'ð'),('원래',e),y))
for w in m:
    q=w.split()
    if not q or q[0] not in('the','those','this','that','there','then','they'): continue
    cnt[q[0]]=cnt.get(q[0],0)+1
    if cnt[q[0]]>22: continue
    try:y=cut(w,.12)
    except Exception: continue
    if float(logit(r16(y))[:,V.index('ð')].max())>.5: L.append((*rob(y,'ð'),w,y))
L.sort(key=lambda t:-t[0]);print([(round(t[0],2),t[2],t[1][:4]) for t in L[:4]]);save('dh',L[0][3],1.05)
