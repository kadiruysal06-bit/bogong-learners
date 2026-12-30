#!/usr/bin/env python3
"""python3 tools/build-intro.py [1.mp3 2.mp3 3.mp3 paint.mp3]   puts the opening screen, its three songs and the painting music (intro/) into index.html; with four songs: evens their loudness first."""
import re,sys,base64,subprocess
P='index.html';h=open(P,encoding='utf8').read();rd=lambda f:open('intro/'+f,encoding='utf8').read()
def put(a,b,body,anchor,after=False):
  global h
  if a in h: h=re.sub(re.escape(a)+r'.*?'+re.escape(b),lambda _:a+body+b,h,count=1,flags=re.S)
  else:
    assert h.count(anchor)==1,(h.count(anchor),anchor[:60]); h=h.replace(anchor,anchor+'\n'+a+body+b if after else a+body+b+'\n'+anchor)
if len(sys.argv)==5:
  for i,f in enumerate(sys.argv[1:],1):
    last=i==4; subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-af','loudnorm=I=-17:TP=-2:LRA=11','-ar','44100','-ac','1' if last else '2','-b:a','64k' if last else '80k','-map_metadata','-1',f'intro/song{i}.mp3'],check=True)
s='Object.assign(EMBED,{'+','.join(f'{k}:"data:audio/mpeg;base64,{base64.b64encode(open(f"intro/song{i}.mp3","rb").read()).decode()}"' for i,k in ((1,'intro_1'),(2,'intro_2'),(3,'intro_3'),(4,'paint_song')))+'});'
import os
A={k:'data:image/webp;base64,'+base64.b64encode(open('intro/'+f,'rb').read()).decode() for k,f in (('intro_p','acilis-dik.webp'),('intro_l','acilis-yatay.webp')) if os.path.exists('intro/'+f)}
import json
put('/*IN-ART*/','/*IN-ART-END*/','Object.assign(ART,'+json.dumps(A)+');','/*MU-ART-END*/',True)
put('/*IN-CSS*/','/*IN-CSS-END*/','\n'+rd('intro.css'),'/*MU-CSS-END*/',True)
put('/*IN-SONG*/','/*IN-SONG-END*/',s,'Object.assign(EMBED, READING_SOUNDS, VOICE_LINES);',True)
put('/*IN-JS*/','/*IN-JS-END*/','\n'+rd('intro.js'),'/* ---------- mobile audio unlock (phones block sound until a tap) ---------- */')
o='<i data-art="ui_again"></i> New picture</button>'
if 'id="paintMusic"' not in h: assert h.count(o)==1; h=h.replace(o,o+'\n          <button class="tbtn" id="paintMusic"><i data-art="mu_songs"></i> Music</button>')
o,n="  MU.enter(id);\n","  INTRO.leave(id);\n  MU.enter(id);\n"
if n not in h: assert h.count(o)==1; h=h.replace(o,n)
open(P,'w',encoding='utf8').write(h);print('ok',round(len(h)/1048576,2),'MB')
