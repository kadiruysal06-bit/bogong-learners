"""python3 art/yeni-ad/yerlestir.py   puts the logo without the girl on the home page and on the two opening pictures. Then run art/embed.py and the tools/build-*.py files."""
from PIL import Image, ImageFilter
B=Image.open('art/yeni-ad/logo-adasiz.png'); B=B.crop(B.getbbox())
l=B.copy(); l.thumbnail((1000,1000),Image.LANCZOS); l.save('art/library/02-logo/logo.webp',quality=92,method=6)
for n,cx,top,w in (('dik',483,62,640),('yatay',833,16,455)):
    i=Image.open(f'art/yeni-ad/{n}-bos.webp').convert('RGBA'); g=B.resize((w,round(B.height*w/B.width)),Image.LANCZOS); x=cx-w//2
    m=Image.new('L',i.size); m.paste(g.getchannel('A'),(x,top+7)); m=m.filter(ImageFilter.GaussianBlur(7)).point(lambda v:int(v*.28)); s=Image.new('RGBA',i.size,(20,60,130,0)); s.putalpha(m)
    i.alpha_composite(s); i.alpha_composite(g,(x,top)); i.convert('RGB').save(f'intro/acilis-{n}.webp',quality=88,method=6)
