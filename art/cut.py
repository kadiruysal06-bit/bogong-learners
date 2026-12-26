#!/usr/bin/env python3
"""python3 art/cut.py <group id or number> <image> [haze 0-240]   cuts a sheet into art/library/<group>/<key>.webp and updates the manifest + contact sheet.
Works with a transparent sheet or a plain background. Prints a warning for every picture that needs a look."""
import sys,json,os
import numpy as np
from PIL import Image,ImageOps
from scipy import ndimage as nd
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
from sets import S
HAZE=None; TOL=int(os.environ.get('TOL',22))
LIB=os.path.join(H,'library'); MAN=os.path.join(LIB,'manifest.json')
def alpha_of(im):
  a=np.asarray(im.convert('RGBA')).astype(np.int16)
  A=a[...,3]
  if im.mode=='RGBA' and A.min()<230:   # see-through sheet; some come with a pale haze behind the objects, which is taken away
    e=np.concatenate([A[:8].ravel(),A[-8:].ravel(),A[:,:8].ravel(),A[:,-8:].ravel()]); lo=max(6,HAZE if HAZE is not None else 0)
    return (np.clip((A-lo)/(244.-lo),0,1)*255).astype(np.uint8),False
  rgb=a[...,:3]; h,w=rgb.shape[:2]; edge=np.concatenate([rgb[:6].reshape(-1,3),rgb[-6:].reshape(-1,3),rgb[:,:6].reshape(-1,3),rgb[:,-6:].reshape(-1,3)])
  bg=np.median(edge,0); d=np.abs(rgb-bg).max(2); lab,n=nd.label(d<TOL)      # only background joined to the edge is removed, so white parts inside stay
  b=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
  m=~np.isin(lab,list(b)); m=nd.binary_opening(m,iterations=1); soft=nd.gaussian_filter(m.astype(float),.8)
  return (np.clip(soft*1.3-.15,0,1)*255).astype(np.uint8),True
def cut_sheet(im,s):
  al,flat=alpha_of(im); h,w=al.shape; c,r=s['cols'],s['rows']; lab,n=nd.label(nd.binary_dilation(al>40,iterations=3)); out={}; warn=[]
  def owners(lab,n):
    ow=np.full(n+1,-1); bad=[]; sl=nd.find_objects(lab); area=np.bincount(lab.ravel(),minlength=n+1); com=nd.center_of_mass(np.ones(lab.shape,np.uint8),lab,range(1,n+1)) if n else []
    for i,(cy,cx) in enumerate(com):
      ow[i+1]=min(r-1,int(cy/h*r))*c+min(c-1,int(cx/w*c)); q=sl[i]
      if q[1].stop-q[1].start>w/c*1.25 or q[0].stop-q[0].start>h/r*1.25: bad.append(i+1)
    return ow,bad,area
  owner,bad,_=owners(lab,n); own=owner[lab]
  for thr,ero in ((120,0),(200,0),(200,3),(200,6),(200,10),(200,16),(200,24)):   # objects that touch: shrink until they part, then give every pixel to the nearest one
    if not bad: break
    zone=np.isin(lab,bad); m=(al>thr)&zone; m=nd.binary_erosion(m,iterations=ero) if ero else m; l2,n2=nd.label(m); o2,b2,ar=owners(l2,n2)
    if b2 or len(set(o2[1:][ar[1:]>800]))<2: continue
    keep=np.isin(l2,[k for k in range(1,n2+1) if ar[k]>120]); idx=nd.distance_transform_edt(~keep,return_distances=False,return_indices=True); own=np.where(zone,o2[l2][tuple(idx)],own); bad=[]
  for k in bad: warn.append(f'picture {owner[k]+1}: joined to its neighbour')
  px=np.asarray(im.convert('RGBA')).copy(); px[...,3]=al
  for i,(k,_) in enumerate(s['items']):
    m=(own==i)&(al>0); ys,xs=np.where(m&(al>40))
    if len(ys)<200: warn.append(f'picture {i+1} ({k}): EMPTY'); continue
    y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    if y0<3 or x0<3 or y1>h-3 or x1>w-3: warn.append(f'picture {i+1} ({k}): cut off at the edge')
    t=px[y0:y1,x0:x1].copy(); t[...,3]=np.where(m[y0:y1,x0:x1],t[...,3],0); t=Image.fromarray(t); L=int(max(t.size)*1.08); q=Image.new('RGBA',(L,L),(0,0,0,0)); q.paste(t,((L-t.width)//2,(L-t.height)//2)); out[k]=q.resize((512,512),Image.LANCZOS)
    if max(t.size)<200: warn.append(f'picture {i+1} ({k}): small ({max(t.size)} px)')
  return out,warn
def cut_scene(im,s):
  im=im.convert('RGB'); g=np.asarray(im).astype(int); h,w=g.shape[:2]; c,r=s['cols'],s['rows']; white=(g.min(2)>244); out={}
  def cuts(line,n,L):
    e=[(0,0)]
    for i in range(1,n):
      m=int(L*i/n); rng=range(int(m-L*.06),int(m+L*.06)); good=[p for p in rng if line[p]>.96]; e.append((min(good),max(good)+1) if good else (m,m))
    return e+[(L,L)]
  X=cuts(white.mean(0),c,w); Y=cuts(white.mean(1),r,h); i=0
  for a in range(r):
    for b in range(c):
      t=g[Y[a][1]:Y[a+1][0],X[b][1]:X[b+1][0]]; ok=t.min(2)<=244; ys=np.where(ok.mean(1)>.05)[0]; xs=np.where(ok.mean(0)>.05)[0]
      p=Image.fromarray(t[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1].astype(np.uint8)); p.thumbnail((1280,1280)); out[s['items'][i][0]]=p; i+=1
  return out,[]
def main(gid,src,haze=None):
  global HAZE; HAZE=int(haze) if haze else None
  s=next(x for x in S if x['id']==gid or x['id'].startswith(gid.zfill(2)+'-')); im=ImageOps.exif_transpose(Image.open(src)); out,warn=(cut_scene if s['kind']=='scene' else cut_sheet)(im,s)
  d=os.path.join(LIB,s['id']); os.makedirs(d,exist_ok=True); man=json.load(open(MAN)) if os.path.exists(MAN) else {}
  for k,p in out.items(): p.save(os.path.join(d,k+'.webp'),quality=90,method=4); man[k]=dict(group=s['id'],file=f"{s['id']}/{k}.webp",what=dict(s['items'])[k],size=list(p.size),status='new')
  json.dump(dict(sorted(man.items())),open(MAN,'w'),indent=1,ensure_ascii=False)
  T=260; cs=Image.new('RGB',(T*s['cols'],(T+4)*s['rows']),'#cfe8ff')
  for i,(k,_) in enumerate(s['items']):
    if k in out: t=out[k].copy(); t.thumbnail((T-10,T-10)); cs.paste(t,((i%s['cols'])*T+5,(i//s['cols'])*(T+4)+5),t if t.mode=='RGBA' else None)
  cs.save(os.path.join(d,'_check.png')); total=sum(len(x['items']) for x in S)
  print(f"{s['id']}: {len(out)}/{len(s['items'])} pictures, library {len(man)}/{total}"); [print('  !',x) for x in warn]
if __name__=='__main__': main(*sys.argv[1:4])
