#!/usr/bin/env python3
"""The bundle from the sheet had 15 sticks; this builds it again from one stick, exactly ten, with the red bow. Run after art/cut.py 43."""
import os
from PIL import Image
import numpy as np
from scipy import ndimage as nd
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'library/43-mat-araclar/')
s=Image.open(P+'mt_stick.webp').convert('RGBA').crop((205,12,307,480));b=Image.open(P+'mt_bundle.webp').convert('RGBA')
a=np.asarray(b).astype(int);r,g,bl=a[...,0],a[...,1],a[...,2];red=(r>120)&(g<95)&(bl<110)&(a[...,3]>40)
full=nd.binary_fill_holes(nd.binary_closing(red,iterations=2));red=nd.binary_dilation(nd.binary_opening(full,np.ones((7,7))),iterations=3)&full&~((g>125)&(r>190)&(bl<100))   # without the thin seams between the sticks
red=nd.binary_opening(red,np.ones((5,5)));lab,n=nd.label(red);red=lab==1+np.argmax(nd.sum(red,lab,range(1,n+1)))
m=nd.gaussian_filter(red.astype(float),.7);rb=np.asarray(b).copy();rb[...,3]=np.minimum(rb[...,3],np.clip(m*1.4-.2,0,1)*255).astype(np.uint8);rb=Image.fromarray(rb).crop(Image.fromarray(red.astype(np.uint8)*255).getbbox())
sw=s.resize((44,430),Image.LANCZOS);q=sw.getchannel('A').point(lambda v:255 if v>150 else 0).getbbox();sw=sw.crop((q[0],0,q[2],418));pitch=33;w=pitch+1;x0=(512-(pitch*9+w))//2;W=Image.new('RGBA',(512,512),(0,0,0,0))
for i in range(10): W.alpha_composite(sw.resize((w,430),Image.LANCZOS),(x0+i*pitch,40+(6 if i%2 else 0)))
span=pitch*10+14;rb=rb.resize((span,int(rb.height*span/rb.width)),Image.LANCZOS);W.alpha_composite(rb,(x0-7,(512-rb.height)//2+20));W.save(P+'mt_bundle.webp',quality=92)
