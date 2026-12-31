"""python3 art/kuslar.py   makes the golden bird and the cheeky crow from the blue bird."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
D='art/library/07-balonlar/'; im=np.array(Image.open(D+'bird.webp').convert('RGBA')).astype(float); rgb=im[...,:3]/255
h=np.array(Image.fromarray(im[...,:3].astype('uint8')).convert('HSV')).astype(float); H,S,V=h[...,0]*360/255,h[...,1]/255,h[...,2]/255
R,C=im.shape[:2]; yy,xx=np.mgrid[:R,:C]; L=rgb@np.array([.3,.59,.11])
low=(yy>R*.62)&(xx>C*.36)&(H>150)&(H<260)
belly=G(np.clip((.62-S)/.3,0,1)*low,1.2); blue=np.where(low,1-belly,np.clip((S-.12)/.2,0,1)*((H>170)&(H<255))); blue=G(blue,.7)
pink=G((((H>300)|(H<14))&(S>.15)&(V>.6)&(yy>R*.42)&(yy<R*.57)&(xx>C*.55)&(xx<C*.74)).astype(float),1)
t=np.clip((L-.15)/.62,0,1)[...,None]
def make(k,a,b,bel,cheek):
    c=rgb*(1-blue[...,None])+((1-t)*np.array(a)+t*np.array(b))*blue[...,None]
    w=(belly*low)[...,None]; c=c*(1-w)+w*np.array(bel)*(V[...,None]**1.5); p=pink[...,None]; c=c*(1-p)+p*np.array(cheek)
    Image.fromarray(np.dstack([c.clip(0,1)*255,im[...,3]]).astype('uint8')).save(D+k+'.webp',quality=92,method=6)
make('bird_gold',[.80,.40,0],[1,.90,.25],[1,.97,.82],[1,.55,.45]); make('bird_crow',[.06,.06,.09],[.40,.40,.50],[.46,.46,.55],[.42,.25,.36])
