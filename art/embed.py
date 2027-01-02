#!/usr/bin/env python3
"""python3 art/embed.py   puts the library pictures into index.html (between ART-START and ART-END), small enough for one file."""
import json,base64,io,os,re,sys
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));P=os.path.join(H,'..','index.html');M=json.load(open(os.path.join(H,'library/manifest.json')))
sys.path.insert(0,H); from sets import S; SCENES={s['id'] for s in S if s['kind']=='scene'}
SKIP={'ic_balloon','pic_goat','pic_egg','let_umbrella','ui_voice_','n_cupcake_','appicon'}
SIZE=dict(pic=300,let=380,feel=300,ic=230,ui=150,n=150,balloon=200,bird=200,train=330,drum=420,girl=420,logo=640,appicon=240)
TRIM={'logo','bird_gold','bird_crow','train_engine','train_car','train_track','bird','drum_big','ui_hand','girl_wave','girl_cheer','girl_clap','girl_read'}|{f'balloon_{c}' for c in 'red orange yellow green blue purple pink'.split()}
SIZE.update(mic=230,mt=260,ms=440,mf=300,mg=240,mv=260,mp=360,mc=200,mug=440,mu=230,sng=260)
BYP={'mt','ms','mf','mg','mv','mp','mc','mug','mu','sng'}   # maths, music and song pieces are cropped to the object
import hashlib;CACHE=os.path.expanduser('~/.cache/ll-art');os.makedirs(CACHE,exist_ok=True)
ALIAS={'let_apple':'n_apple'}   # the same library picture a second time, bigger, for the letter card (A is for apple)
out={};tot=0
for k,m in list(M.items())+[(a,M[b]) for a,b in ALIAS.items()]:
  if k in SKIP: continue
  im=Image.open(os.path.join(H,'library',m['file']))
  if m['group'] in SCENES: im=im.convert('RGB'); im.thumbnail((900,900) if k[:2]!='bg' else (1100,1100)); q=74
  else:
    im=im.convert('RGBA')
    if k in TRIM or k.split('_')[0] in BYP: im=im.crop(im.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox())
    n=SIZE.get(k.split('_')[0],260); im.thumbnail((n,n),Image.LANCZOS); q=80
  c=os.path.join(CACHE,hashlib.sha1(im.tobytes()+repr((im.size,im.mode,q)).encode()).hexdigest())
  if not os.path.exists(c): im.save(c,'WEBP',quality=q,method=4)
  b=io.BytesIO(open(c,'rb').read()); out[k]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode(); tot+=len(out[k])
h=open(P,encoding='utf8').read(); R=r'/\*ART-START\*/.*?/\*ART-END\*/'; assert re.search(R,h,re.S)
h=re.sub(R,lambda _:'/*ART-START*/const ART='+json.dumps(out)+';/*ART-END*/',h,count=1,flags=re.S); open(P,'w',encoding='utf8').write(h)
Image.open(os.path.join(H,'library/02-logo/appicon_square.png')).resize((180,180),Image.LANCZOS).save(os.path.join(H,'..','apple-touch-icon.png'))
print(len(out),'pictures',round(tot/1e6,2),'MB; index.html',round(len(h)/1e6,2),'MB')
