#!/usr/bin/env python3
"""python3 art/plug-beads.py   closes the hole in the two abacus beads and removes their floor shadow. Run once after every `cut.py 43`."""
import numpy as np, cv2
from PIL import Image
for k in ('mt_beadpink','mt_beadblue'):
    p=f'art/library/43-mat-araclar/{k}.webp'; a=np.array(Image.open(p).convert('RGBA')).astype(np.float32); c=a[...,:3]
    sat=(c.max(2)-c.min(2)>110)&(a[...,3]>200); n,l,s,_=cv2.connectedComponentsWithStats(sat.astype(np.uint8)); i=1+s[1:,4].argmax(); m=l==i
    xs=np.where(m.sum(0)>8)[0]; R=(xs[-1]-xs[0])/2; cx=(xs[0]+xs[-1])/2; ys=np.where(m.sum(1)>8)[0]; cy=ys[0]+R
    Y,X=np.mgrid[:a.shape[0],:a.shape[1]]; u=(X-cx)/R; v=(Y-cy)/R; r=np.hypot(u,v)
    lum=c.min(2); fit=m&(r>.46)&(r<.9)&(lum<np.percentile(lum[m],80))
    B=np.stack([u**i*v**j for i in range(4) for j in range(4-i)],-1)
    w=np.linalg.lstsq(B[fit],c[fit],rcond=None)[0]; model=(B@w)
    rng=np.random.default_rng(3); g=cv2.GaussianBlur(rng.normal(0,1,r.shape).astype(np.float32),(0,0),1.6); model+=(g/g.std()*2.2)[...,None]
    t=np.clip((.56-r)/.16,0,1); t=(t*t*(3-2*t))[...,None]
    # keep the two window highlights at the upper left
    out=c*(1-t)+np.clip(model,0,255)*t
    alpha=np.clip((1-r)*R-.5,0,1)*255
    o=np.dstack([out,np.minimum(alpha,255)]).clip(0,255).astype(np.uint8); Image.fromarray(o).save(p,quality=94); print(k,round(cx),round(cy),round(R))
