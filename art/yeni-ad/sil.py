"""Takes the old title off the two opening pictures and leaves plain sky, so the new logo can be put there.
The hole is filled smoothly from its own edges (Laplace), so no seam shows."""
import os, numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
for n,boxes in dict(dik=[(335,30,645,175),(258,156,722,335),(172,278,794,460)],yatay=[(718,0,1000,110),(596,84,1070,299),(692,280,1070,310)]).items():
    im=np.array(Image.open(f'{R}/intro/acilis-{n}.webp').convert('RGB')).astype(float); H,W=im.shape[:2]
    hole=np.zeros((H,W),bool)
    for a0,b0,a1,b1 in boxes: hole[b0:b1,a0:a1]=True
    ids=-np.ones((H,W),int); ys,xs=np.nonzero(hole); N=len(ys); ids[ys,xs]=range(N); r=[];c=[];v=[]; b=np.zeros((N,3)); d=np.zeros(N)
    for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
        y,x=ys+dy,xs+dx; ok=(y>=0)&(y<H)&(x>=0)&(x<W); d+=ok; k=np.nonzero(ok)[0]; t=ids[y[k],x[k]]
        i=t>=0; r.append(k[i]); c.append(t[i]); v.append(-np.ones(i.sum())); np.add.at(b,k[~i],im[y[k[~i]],x[k[~i]]])
    r.append(np.arange(N)); c.append(np.arange(N)); v.append(d)
    A=coo_matrix((np.concatenate(v),(np.concatenate(r),np.concatenate(c))),shape=(N,N)).tocsc()
    im[ys,xs]=spsolve(A,b)+np.random.default_rng(1).normal(0,.7,(N,1))
    Image.fromarray(im.clip(0,255).astype('uint8')).save(f'{R}/art/yeni-ad/{n}-bos.webp',quality=95)
