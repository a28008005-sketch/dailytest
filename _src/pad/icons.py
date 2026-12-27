import cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
R='/home/claude/dailytest/'
im=cv2.imread(R+'voca/icons/icon-512.png');h=cv2.cvtColor(im,cv2.COLOR_BGR2HSV);b,g,r=[im[:,:,i].astype(int) for i in range(3)]
gold=((r-b)>45)&(h[:,:,0]<34)
m=(~gold).astype(np.uint8)
n,l,s,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)));k=1+s[1:,4].argmax();m=(l==k).astype(np.uint8)
c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);m=np.zeros_like(m);cv2.drawContours(m,c,-1,1,-1)
m=cv2.erode(m,np.ones((3,3),np.uint8));a=cv2.GaussianBlur(m*255,(0,0),1.0)
rgba=np.dstack([im[:,:,::-1],a]);w=Image.fromarray(rgba,'RGBA');w=w.crop(w.getbbox());w.save('/home/claude/whale_cut.png');print(w.size)
F='/home/claude/fonts/fredoka.ttf'
def mk(txt,c1,c2,tc,S,ws,rounded=False):
    yy,xx=np.mgrid[:1024,:1024]/1024;d=np.clip(np.hypot(xx-.5,yy-.3)/.9,0,1)[...,None]
    o=Image.fromarray((np.array(c1)*(1-d)+np.array(c2)*d).astype(np.uint8)).convert('RGBA')
    ov=Image.new('RGBA',(1024,1024));dr=ImageDraw.Draw(ov);k=ws
    def P(x,y): return 512+(x-512)*k,512+(y-512)*k
    for x,y,q in((120,330,34),(190,235,20),(905,470,24)):
        X,Y=P(x,y);q*=k;dr.ellipse((X-q,Y-q,X+q,Y+q),outline=(255,255,255,200),width=int(7*k))
    W=int(720*k);H=int(w.height*W/w.width);X=512-W//2;Y=int(P(0,985)[1]-H)
    sh=Image.new('RGBA',(1024,1024));ImageDraw.Draw(sh).ellipse((512-210*k,Y+H-34*k,512+210*k,Y+H+26*k),fill=(0,0,30,95));o.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    o.alpha_composite(ov);o.alpha_composite(w.resize((W,H),Image.LANCZOS),(X,Y))
    f=ImageFont.truetype(F,int(150*k));bb=f.getbbox(txt);tw=bb[2]-bb[0];th=bb[3]-bb[1];pw=tw+96*k;ph=th+76*k;cx,cy=P(512,150);
    bx=(cx-pw/2,cy-ph/2,cx+pw/2,cy+ph/2);pl=Image.new('RGBA',(1024,1024));dp=ImageDraw.Draw(pl)
    dp.rounded_rectangle((bx[0],bx[1]+9*k,bx[2],bx[3]+9*k),ph/2,fill=(0,0,40,60));dp.rounded_rectangle(bx,ph/2,fill=(255,255,255,255));dp.text((cx-tw/2-bb[0],cy-th/2-bb[1]),txt,font=f,fill=tc);o.alpha_composite(pl)
    return o.convert('RGB').resize((S,S),Image.LANCZOS)
SET={'voca':('VOCA',(255,240,150),(255,170,20),(196,110,0)),'speak':('SPEAK',(206,180,255),(112,52,220),(100,40,205)),'cards':('CARD',(255,190,170),(236,66,52),(206,40,30)),'phonics':('PHONICS',(190,245,190),(28,160,84),(14,128,62)),'pad':('START',(120,180,240),(0,48,100),(0,60,112))}
import os
for n,(t,c1,c2,tc) in SET.items():
    d=R+('cards/icons/phonics-' if n=='phonics' else n+'/icons/');os.makedirs(os.path.dirname(d),exist_ok=True)
    for f,S,k in(('icon-512.png',512,1),('icon-192.png',192,1),('apple-touch-icon.png',180,.95),('favicon-32.png',32,1),('maskable-512.png',512,.74)): mk(t,c1,c2,tc,S,k).save(d+f)
o=Image.new('RGB',(5*230+10,480),(60,90,130))
for i,n in enumerate(SET):
    d=R+('cards/icons/phonics-' if n=='phonics' else n+'/icons/')
    for j,f in enumerate(('icon-512.png','maskable-512.png')):
        q=Image.open(d+f).resize((210,210));mk2=Image.new('L',(210,210));ImageDraw.Draw(mk2).rounded_rectangle((0,0,209,209),48,fill=255) if j==0 else ImageDraw.Draw(mk2).ellipse((0,0,209,209),fill=255);o.paste(q,(10+i*230,15+j*230),mk2)
o.save('/home/claude/iconset.png')
