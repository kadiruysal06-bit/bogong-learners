#!/usr/bin/env python3
"""The six poses came on white: turns the pale floor shadow into a real see-through shadow and makes the app icon with the A on her chest."""
import os,json,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
H=os.path.dirname(os.path.abspath(__file__));L=os.path.join(H,'library')
for k in 'wave cheer clap think tryagain read'.split():
  p=f'{L}/01-karakter/girl_{k}.webp';a=np.asarray(Image.open(p).convert('RGBA')).astype(int).copy();rgb=a[...,:3];v=rgb.min(2);sat=rgb.max(2)-v
  low=np.zeros(v.shape,bool);low[int(512*.66):]=True
  g=(a[...,3]>0)&low&(((sat<9)&(v>120))|((sat<13)&(v>228))); g=nd.binary_opening(g,iterations=1)|((a[...,3]>0)&low&(sat<7)&(v>120)); out=nd.binary_dilation(a[...,3]<10,iterations=4); lab,n=nd.label(g); keep=set(np.unique(lab[out&g]))-{0}; keep|={i for i in range(1,n+1) if (lab==i).sum()>40 and v[lab==i].mean()>232 and sat[lab==i].mean()<7.5}; m=np.isin(lab,list(keep)); solid=(a[...,3]>0)&~m; bits=low&solid&~nd.binary_dilation(nd.binary_opening(solid,iterations=4),iterations=2)&(v>200); m|=bits; m|=low&solid&(v>236)&(sat<15)&nd.binary_dilation(m,iterations=3)
  sh=np.clip((252-v)*1.0,0,255); a[...,3]=np.where(m,np.minimum(a[...,3],sh),a[...,3]); a[...,:3]=np.where(m[...,None],[40,50,80],rgb)
  # take away the thin white rim that the white paper left
  body=np.where(m,0,a[...,3]); er=nd.gaussian_filter(nd.grey_erosion(body,size=(3,3)).astype(float),.6); a[...,3]=np.where(nd.binary_dilation(m,iterations=1),np.maximum(np.where(m,a[...,3],0),er),er)
  Image.fromarray(a.astype(np.uint8)).save(p,quality=92); print(k,m.sum())
S=1024;ic=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(ic)
for y in range(S): t=y/S;d.line([(0,y),(S,y)],fill=(int(90-50*t),int(196-40*t),255,255))
g=Image.open(f'{L}/01-karakter/girl_wave.webp').convert('RGBA');g=g.crop(g.getbbox());w=int(S*.92);g=g.resize((w,int(g.height*w/g.width)),Image.LANCZOS);ic.alpha_composite(g.crop((0,0,w,S-60)),((S-w)//2,60))
m=Image.new('L',(S,S),0);ImageDraw.Draw(m).rounded_rectangle([0,0,S-1,S-1],220,fill=255);ic.putalpha(m)
ic.resize((512,512),Image.LANCZOS).save(f'{L}/02-logo/appicon.webp',quality=92)
