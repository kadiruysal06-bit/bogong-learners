from PIL import Image, ImageDraw
import numpy as np, cv2
from scipy import ndimage as nd
a=np.array(Image.open('/mnt/user-data/uploads/3e14f007-image.png').convert('RGBA'))[0:720,20:720]
rgb=a[...,:3].copy(); al=a[...,3]; r,g,b=[rgb[...,k].astype(int) for k in range(3)]
H,W=al.shape; yy,xx=np.mgrid[:H,:W]
m=np.full((H,W),cv2.GC_BGD,'uint8')
def poly(p,v):
    t=Image.new('L',(W,H)); ImageDraw.Draw(t).polygon(p,fill=1); m[np.array(t)>0]=v
# upper part: the clean alpha
lim=np.where(xx<215,388,np.where(xx>440,412,372)); up=(yy<lim)&(al>=128)&(xx<616)&~((xx>585)&(yy<250)&(b<110)&(r>200)); m[up]=cv2.GC_FGD
poly([(214,368),(490,330),(500,480),(505,690),(250,560),(205,540)],cv2.GC_PR_BGD)
poly([(290,372),(478,332),(488,382),(465,412),(497,560),(495,640),(470,688),(400,470),(352,462),(280,500),(258,524),(236,520),(222,490),(224,440),(250,395)],cv2.GC_PR_FGD)
m[(m==cv2.GC_PR_BGD)&(al<200)]=cv2.GC_BGD
poly([(300,385),(465,345),(470,385),(445,410),(470,470),(485,600),(465,660),(440,560),(395,440),(355,450),(335,440),(262,450),(245,430),(262,400)],cv2.GC_FGD)
pink=(r>170)&(b-g>12)&(r-b>40)&(g<150)
old=pink&(yy>455)&(xx>190)&(xx<480); lab,n=nd.label(old); big=np.argmax(nd.sum(old,lab,range(1,n+1)))+1; old=nd.binary_dilation(nd.binary_fill_holes(lab==big),iterations=1)
bibA=pink&(xx>388)&(xx<466)&(yy>432)&(yy<520)&~(lab==big)
m[old]=cv2.GC_BGD
bg=np.zeros((1,65));fg=np.zeros((1,65)); w=rgb.copy(); w[al<20]=(0,200,0)
cv2.grabCut(w,m,None,bg,fg,6,cv2.GC_INIT_WITH_MASK)
k=(m==1)|(m==3); lab,n=nd.label(k); k=lab==(np.argmax(nd.sum(k,lab,range(1,n+1)))+1); k=nd.binary_fill_holes(k&~old)
A=np.where(yy<lim,al*(k|((al>0)&up)),0).astype(float)
s=nd.gaussian_filter(nd.binary_opening(k,iterations=2).astype(float),1.1); s=np.clip((s-.42)/.5,0,1)*255
A=np.where((yy<lim)&nd.binary_dilation(k,iterations=2),al,s); A[(yy<lim)&~nd.binary_dilation(k,iterations=2)]=0
t=Image.new('L',(W,H)); ImageDraw.Draw(t).polygon([(362,470),(384,442),(395,430),(452,430),(474,520),(478,640),(464,680),(362,680)],fill=1); t=np.array(t)>0
blue=(b-r>18)&(b<170)&(b>g)
hole=t&~nd.binary_erosion(blue&t,iterations=3); t2=(yy>492)&(xx>270)&(xx<=364)&(yy<690); hole|=t2|((yy>=676)&(yy<700)&(xx>270)&(xx<500)); hand=(r>150)&(r-b>45)&(g-b>8)&(xx<356)&(yy>436)&(yy<530)&~t; A[t]=255
Image.fromarray(np.uint8(hand|0)*255).save('hand0.png')
rgb=cv2.inpaint(rgb,(hole*255).astype('uint8'),7,cv2.INPAINT_TELEA)
Image.fromarray(np.dstack([rgb,A.clip(0,255)]).astype('uint8')).save('girl.png')
o=Image.new('RGBA',(W,H),(90,200,120,255)); o.alpha_composite(Image.open('girl.png')); o.crop((180,320,560,720)).resize((1140,1200),3).convert('RGB').save('g2.png')
