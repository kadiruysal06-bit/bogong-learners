#!/usr/bin/env python3
"""python3 tools/build-intro.py [song.mp3]   puts the opening screen (intro/) into index.html; with a song: evens its loudness and embeds it too."""
import re,sys,base64,subprocess
P='index.html';h=open(P,encoding='utf8').read();rd=lambda f:open('intro/'+f,encoding='utf8').read()
def put(a,b,body,anchor,after=False):
  global h
  if a in h: h=re.sub(re.escape(a)+r'.*?'+re.escape(b),lambda _:a+body+b,h,count=1,flags=re.S)
  else:
    assert h.count(anchor)==1,(h.count(anchor),anchor[:60]); h=h.replace(anchor,anchor+'\n'+a+body+b if after else a+body+b+'\n'+anchor)
if len(sys.argv)>1: subprocess.run(['ffmpeg','-v','error','-y','-i',sys.argv[1],'-af','loudnorm=I=-17:TP=-2:LRA=11','-ar','44100','-ac','2','-b:a','96k','-map_metadata','-1','intro/song.mp3'],check=True)
s=base64.b64encode(open('intro/song.mp3','rb').read()).decode()
put('/*IN-CSS*/','/*IN-CSS-END*/','\n'+rd('intro.css'),'/*MU-CSS-END*/',True)
put('/*IN-SONG*/','/*IN-SONG-END*/','EMBED.intro_song="data:audio/mpeg;base64,'+s+'";','Object.assign(EMBED, READING_SOUNDS, VOICE_LINES);',True)
put('/*IN-JS*/','/*IN-JS-END*/','\n'+rd('intro.js'),'/* ---------- mobile audio unlock (phones block sound until a tap) ---------- */')
o,n="  MU.enter(id);\n","  INTRO.leave(id);\n  MU.enter(id);\n"
if n not in h: assert h.count(o)==1; h=h.replace(o,n)
open(P,'w',encoding='utf8').write(h);print('ok',round(len(h)/1048576,2),'MB')
