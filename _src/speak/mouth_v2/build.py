import re,cv2
src=open('/home/claude/s/fin.py').read();exec(src[:src.index("# 모음 -")])
OUT=pickle.load(open('OUT.pkl','rb'))
s2=open('/home/claude/s/fin2.py').read();exec(s2[s2.index("N_=lambda"):s2.index("def frame")]);exec(s2[s2.index("def cut("):s2.index("def best(")])
OUT['ae']=pick('æ','dad',240,.36,res);OUT['ih']=pick('ɪ','king',240,.34,res);OUT['oo']=pick('ʊ','pudding',240,.34,rb);OUT['er']=pick('ɝ','nervous',240,.42,rb);OUT['axr']=pick('ɝ','nervous',240,.34,rb)*.8
OUT['d']=cut('damage',.13);OUT['g']=cut('goldfish',.1);OUT['b']=cut('bun',.13);OUT['l']=cut('lonely',.13);OUT['r']=cut('rollerblades',.1);OUT['dh']=cut('those are yellow socks',.09)
OUT['p']=N_(stop2('p','push',.08,.15,.9))
uh=load(R+'speak/mouth/snd/uh.mp3',SR);OUT['ax']=uh*.8
xw=W('hop');v0=voice(xw);h_=whisper(xw[v0:v0+2400],.34);OUT['h']=norm(shape(h_,.04,.14),.06,.5)
# ŋ
L=[];w0='king' if 'king' in m else 'ring';x=W(w0);pk=[t for v_,t,_ in hear(r16(x)) if v_=='ŋ'];s=int(pk[0]*SR)-600
for d,w,a,b,e,c in rb['ŋ']:
    y=psola(W(w)[max(0,a-120):b+120],.42)
    if y is None: continue
    y=fade(y);yy=y[600:5400].copy();yy*=.35*np.abs(x).max()/np.abs(yy).max();yy[:240]*=np.linspace(0,1,240);q=np.r_[x[:s],yy];L.append((float(logit(r16(q))[:,V.index('ŋ')].max()),w,lab(q),y))
L.sort(key=lambda t:-t[0]);print('ŋ',L[0][:3]);OUT['ng']=L[0][3]
SND=R+'speak/mouth/snd/'
def wr(n,y):
    y=np.r_[np.zeros(720),y,np.zeros(1800)].astype('f4');subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','80k',SND+n+'.mp3'],input=y.tobytes(),check=True)
KEEP=['ch','uh']
for n,y in OUT.items():
    if n in KEEP or n.startswith('q_'): continue
    wr(n,y)
pickle.dump(OUT,open('SND.pkl','wb'))
# 영상
CL=R+'speak/mouth/clip/';subprocess.run(['git','-C',R,'checkout','a3f0e33d','--','speak/mouth/clip'],check=True)
def dec(f,vf=''): 
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',(vf+',' if vf else '')+'scale=640:480:flags=lanczos,fps=24','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout;return np.frombuffer(r,'u1').reshape(-1,480,640,3)
AT={'l':1.15,'f':1.1,'v':1.1,'n':1.25,'th':1.05,'dh':1.05,'k':1.25,'g':1.25,'ae':.7,'ih':.45,'eh':1.0}
for n in 'aa b iy m ow p r s sh uw z'.split():
    o=subprocess.run(['ffmpeg','-hide_banner','-i',CL+n+'.mp4','-af','silencedetect=n=-45dB:d=0.1','-f','null','-'],capture_output=True,text=True).stderr;AT[n]=round(float(re.search(r'silence_end: ([\d.]+)',o).group(1)),2)
C='crop=960:720:160:0';eh=dec('/home/claude/w/eh.mp4',C);i=lambda t:round(t*24)
c0=i(.583);op=eh[c0:i(1.45)];tf=np.concatenate([eh[i(.2):c0],np.repeat(eh[c0:c0+1],16,0),op[:6:2],op[6:],np.repeat(op[-1:],6,0),eh[i(2.75):i(3.4)]]);AT['t']=AT['d']=round((c0-i(.2)+16)/24,2)
vids={n:dec(CL+n+'.mp4') for n in AT if n not in 'td'};vids['t']=vids['d']=tf;print(AT)
for n,v in vids.items():
    y=OUT[n];x=np.zeros(int(len(v)/24*SR),'f4');p=int(AT[n]*SR);y=y[:len(x)-p];x[p:p+len(y)]=y;x.tofile('a.raw')
    subprocess.run(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','640x480','-r','24','-i','-','-f','f32le','-ar','24000','-ac','1','-i','a.raw','-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','64k','-movflags','+faststart','-map_metadata','-1',CL+n+'.mp4'],input=v.tobytes(),check=True,stderr=subprocess.DEVNULL)
# 단어 전체: 다문 입을 기준으로 얼굴 자리를 맞춘 사진 모음
ref=eh[i(.1)];rg=cv2.cvtColor(ref,cv2.COLOR_RGB2GRAY).astype('f4')
PK={'m':.1,'f':1.3,'th':1.6,'s':1.7,'sh':1.7,'t':None,'n':1.6,'l':1.7,'k':1.9,'r':2.2,'iy':1.5,'ih':.62,'eh':1.5,'ae':1.1,'aa':1.2,'ow':1.4,'uw':1.6}
raw={'f':'f','n':'n','l':'l'};tiles={}
for n,t in PK.items():
    v=vids[n];a=v[0]
    if n=='t': fr=tf[c0-i(.2)+3]
    elif n=='m': fr=ref
    else: fr=v[i(t)]
    if n in('th','k','ih','eh','ae','t','m'): tiles[n]=fr;continue
    g=cv2.cvtColor(a,cv2.COLOR_RGB2GRAY).astype('f4');bst=None
    for s0 in(1.2,1.35,1.5,1.6):
        for cy in(170,190,210,230,250):
            M=np.array([[1/s0,0,320-320/s0],[0,1/s0,cy-250/s0]],'f4')
            try: cc,M2=cv2.findTransformECC(cv2.GaussianBlur(rg,(0,0),3),cv2.GaussianBlur(g,(0,0),3),M.copy(),cv2.MOTION_AFFINE,(3,120,1e-5),None,1)
            except cv2.error: continue
            if bst is None or cc>bst[0]: bst=(cc,M2)
    print(n,round(bst[0],3),np.round(bst[1],2).tolist());w=lambda q:cv2.warpAffine(q,bst[1],(640,480),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
    A=cv2.cvtColor(w(a),cv2.COLOR_RGB2LAB).astype('f4').reshape(-1,3);B=cv2.cvtColor(ref,cv2.COLOR_RGB2LAB).astype('f4').reshape(-1,3);f_=cv2.cvtColor(w(fr),cv2.COLOR_RGB2LAB).astype('f4');f_=(f_-A.mean(0))*(B.std(0)/A.std(0))+B.mean(0);tiles[n]=cv2.cvtColor(np.clip(f_,0,255).astype('u1'),cv2.COLOR_LAB2RGB)
names=list(tiles);W_,H_=480,360;sh=np.zeros((H_*5,W_*4,3),'u1')
for k,n in enumerate(names): sh[k//4*H_:(k//4+1)*H_,k%4*W_:(k%4+1)*W_]=cv2.resize(tiles[n],(W_,H_),interpolation=cv2.INTER_AREA)
cv2.imwrite(R+'speak/mouth/faces.jpg',cv2.cvtColor(sh,cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,84]);print(names);json.dump({'AT':AT,'names':names},open('meta.json','w'))
