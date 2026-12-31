from PIL import Image, ImageFilter, ImageDraw
import numpy as np
from scipy import ndimage as nd
def clean(p):
    a=np.array(Image.open(p).convert('RGBA')); al=a[...,3].astype(float); al=np.where(al>=248,255,np.where(al<16,0,al)); lab,n=nd.label(al>0); sz=nd.sum(al>0,lab,range(n+1)); al[(sz<400)[lab]]=0; a[...,3]=al; return a
L=clean('/mnt/user-data/uploads/3186a72b-image.png'); P=clean('/mnt/user-data/uploads/edcd008a-image.png')
# a small gap between "Play" and "Garden"
GAP=34; N=L.copy(); rr,gg,bb,aa=[L[...,k].astype(int) for k in range(4)]
for y in range(578,900):
    seg=slice(556,612); gr=(gg[y,seg]>bb[y,seg]+40)&(aa[y,seg]>120); c=556+(np.argmax(gr) if gr.any() else 30)
    if gr.any():
        lum=(rr+gg+bb)[y,max(540,c-9):c+3]; al=aa[y,max(540,c-9):c+3]
        if (al>200).all(): c=max(540,c-9)+int(np.argmin(lum))
    row=L[y].copy(); N[y,:c]=0; N[y,0:c-GAP]=row[GAP:c]
    ov=row[:GAP]; N[y,c-GAP:c]=0
z=(slice(578,900),slice(500,640)); T=N[z]; lum=T[...,:3].astype(int).max(2)
solid=(T[...,3]>110)&(lum>125); solid=nd.binary_opening(np.pad(solid,6,mode='edge'),iterations=3)[6:-6,6:-6]; solid=nd.binary_fill_holes(solid)
soft=np.clip((nd.gaussian_filter(nd.binary_dilation(solid,iterations=1).astype(float),1)-.25)/.6,0,1)*255
inner=np.zeros(T.shape[:2],bool); inner[:,20:120]=True; T[...,3]=np.where(inner,np.minimum(T[...,3],soft),T[...,3]); N[z]=T
L=N
S,TOP=.80,190; HX,HY=300,487; TX,TY=331,TOP+218      # palm of the hand -> left shoulder of the A
W,H=1536,TOP+900
def layer(a,x=0,y=0):
    o=Image.new('RGBA',(W,H)); o.paste(Image.fromarray(a),(x,y)); return o
# star and daisy from the earlier version; the letters moved, so each gets its own shift
star=P.copy(); star[362:]=0; star[:,:860]=0; star[:,1060:]=0
l2,n2=nd.label(star[...,3]>0); z=nd.sum(star[...,3]>0,l2,range(1,n2+1)); star[l2!=np.argmax(z)+1]=0
daisy=P.copy(); yy,xx=np.mgrid[:1024,:1536]; daisy[~((xx>1245)&(yy>540)&(yy<752))|((yy<640)&(xx<1285))]=0
r,g,b=[P[...,k].astype(int) for k in range(3)]; daisy[(b>g+12)&(r>90)&(yy>690)]=0   # not the purple n
daisy[(yy>733)&((xx<1340)|(xx>1385))]=0
gg=(g>b+35)|((r>150)&(g>140)&(b>120))|((r>180)&(g>120)); keep=nd.binary_opening(gg&(daisy[...,3]>0),iterations=1); l3,n3=nd.label(keep); z=nd.sum(keep,l3,range(1,n3+1)); keep=nd.binary_dilation(l3==np.argmax(z)+1,iterations=2); daisy[~keep]=0
dy=645-733+3
gi=Image.open('girl.png'); gi=gi.resize((round(gi.width*S),round(gi.height*S)),Image.LANCZOS); gx,gy=round(TX-HX*S),round(TY-HY*S); print('girl',gx,gy)
girl=Image.new('RGBA',(W,H)); girl.paste(gi,(gx,gy))
q=np.array(girl); q[TOP+285:]=0; girl=Image.fromarray(q)
# the hand and the forearm go in front of the A
h=Image.new('L',(700,720)); ImageDraw.Draw(h).polygon([(222,447),(262,447),(285,438),(330,438),(356,458),(356,476),(330,495),(296,498),(272,489),(262,505),(250,540),(200,540)],fill=255)
h=h.resize(gi.size,Image.LANCZOS); hm=Image.new('L',(W,H)); hm.paste(h,(gx,gy))
hand=girl.copy(); hand.putalpha(Image.fromarray(np.minimum(np.array(girl.getchannel('A')),np.array(hm))))
let=layer(L,0,TOP); la=np.array(let).astype(float)
sh=np.array(hand.getchannel('A').filter(ImageFilter.GaussianBlur(5)))/255; sh=nd.shift(sh,(5,3)); la[...,:3]*=(1-.38*sh)[...,None]     # soft contact shadow on the A
let=Image.fromarray(la.clip(0,255).astype('uint8'))
ga=np.array(girl).astype(float); s2=nd.shift(np.array(let.getchannel('A').filter(ImageFilter.GaussianBlur(6)))/255.,(-3,0)); ga[...,:3]*=(1-.35*s2)[...,None]; girl2=Image.fromarray(ga.clip(0,255).astype('uint8'))
def out(withgirl):
    o=Image.new('RGBA',(W,H))
    if withgirl: o.alpha_composite(girl2)
    o.alpha_composite(layer(daisy,0,TOP+dy)); o.alpha_composite(let); o.alpha_composite(layer(star,-32,TOP-128))
    if withgirl: o.alpha_composite(hand)
    x0,y0,x1,y1=o.getbbox(); m=14; c=Image.new('RGBA',(x1-x0+2*m,y1-y0+2*m)); c.paste(o.crop((x0,y0,x1,y1)),(m,m)); return c
A,B=out(True),out(False); A.save('logo-adali.png'); B.save('logo-adasiz.png'); print(A.size,B.size)
v=Image.new('RGBA',(A.width,A.height),(120,195,250,255)); v.alpha_composite(A); v.convert('RGB').save('v.png'); v.crop((130,0,720,560)).resize((1180,1120),3).convert('RGB').save('vz.png')
v=Image.new('RGBA',B.size,(120,195,250,255)); v.alpha_composite(B); v.convert('RGB').save('vb.png')

w=Image.new('RGB',(1500,560),'white')
for i,(f,b) in enumerate(((A,(1180,600,1443,860)),(A,(780,220,1100,540)),(A,(270,420,450,620)))):
  t=Image.new('RGBA',(A.width,A.height),(120,195,250,255)); t.alpha_composite(f); t=t.crop(b).convert('RGB'); t.thumbnail((500,560)); t=t.resize((490,int(t.height*490/t.width))); w.paste(t,(i*500,0))
w.save('w.png')
