#!/usr/bin/env python3
"""python3 art/uncheck.py <in.jpg> <out.png>   removes a painted-in grey/white checkerboard, giving a really transparent sheet"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
im=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32);v=im.max(2);c=v-im.min(2)
bg=(c<9)&(v>200);bg=nd.binary_closing(np.pad(bg,2,constant_values=True),iterations=1)[2:-2,2:-2]
lab,n=nd.label(bg);e=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]]));out=np.isin(lab,e[e>0])
# pieces of the checkerboard closed in by the object (a curled tail, the gap between stem and leaf)
hole=np.zeros_like(out)
for i,sl in enumerate(nd.find_objects(lab),1):
  if i in e or sl is None: continue
  m=lab[sl]==i;A=m.sum()
  if A>90 and c[sl][m].mean()<4.5 and v[sl][m].std()>5: hole[sl]|=m
hole=nd.binary_dilation(hole,iterations=1);out|=hole
# grey shadow squares near the ground: neutral grey joined to the background
sh=(c<10)&(v>95);l2,_=nd.label(sh|out);k=np.unique(l2[out]);out|=np.isin(l2,k[k>0])&(c<10)&(v>95)
fg=nd.binary_opening(~out,iterations=1);l3,m=nd.label(fg);sz=nd.sum(fg,l3,range(1,m+1));fg=np.isin(l3,1+np.where(sz>2500)[0]);fg=nd.binary_fill_holes(fg)&~hole
core=nd.binary_erosion(fg,iterations=4);a=np.clip(nd.gaussian_filter(nd.binary_erosion(fg,iterations=1).astype(np.float32),.9)*1.25-.12,0,1)
# colours at the rim come from inside, so no grey line stays
idx=nd.distance_transform_edt(~core,return_distances=False,return_indices=True);col=im[idx[0],idx[1]];mix=np.where(core[...,None],im,col)
Image.fromarray(np.dstack([mix,a*255]).clip(0,255).astype(np.uint8),'RGBA').save(sys.argv[2])
