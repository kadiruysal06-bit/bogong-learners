#!/usr/bin/env python3
"""python3 tools/build-mirror.py   puts mirror/mirror.{css,html,js} into index.html (between MM- markers). Edit those files, not index.html."""
import re
P='index.html';h=open(P,encoding='utf8').read();rd=lambda f:open('mirror/'+f,encoding='utf8').read()
def put(a,b,body,anchor):
  global h
  if a in h: h=re.sub(re.escape(a)+r'.*?'+re.escape(b),lambda _:a+body+b,h,count=1,flags=re.S)
  else:
    assert h.count(anchor)==1,(h.count(anchor),anchor[:60]); h=h.replace(anchor,a+body+b+'\n'+anchor)
put('/*MM-CSS*/','/*MM-CSS-END*/','\n'+rd('mirror.css'),'  /* ---------- reading' if h.count('  /* ---------- reading')==1 else '/*NG-CSS*/')
put('<!--MM-HTML-->','<!--MM-HTML-END-->','\n'+rd('mirror.html'),'  <section class="screen" id="coloring-draw">')
put('/*MM-JS*/','/*MM-JS-END*/','\n'+rd('mirror.js'),'/*NG-JS*/')
def once(o,n):
  global h
  if n in h: return
  assert h.count(o)==1,(h.count(o),o[:80]); h=h.replace(o,n)
once("onclick=\"startColoring('mandala')\"","onclick=\"go('magic')\"")
once("  if(id==='garden'||id.startsWith('ng-')) NG.enter(id);","  MM.enter(id);\n  if(id==='garden'||id.startsWith('ng-')) NG.enter(id);")
once("Object.assign(PARENT,{garden:'home',","Object.assign(PARENT,{magic:'coloring'}); Object.assign(TITLES,{magic:'🪞 Magic Mirror'});\nObject.assign(PARENT,{garden:'home',")
if "magic:'ic_mirror',garden:'mic_garden'" not in h: once("  garden:'mic_garden','ng-play'","  magic:'ic_mirror',garden:'mic_garden','ng-play'")
# the old flat mirror inside the painting screen is gone
for o in ["  if(coloringMode==='mandala'){ ctx.save(); ctx.fillStyle='#0a0f2a'; ctx.fillRect(0,0,w,h); ctx.restore(); return; }\n"," if(coloringMode==='mandala'){ mirCx=p.x; mirCy=p.y; }","  if(coloringMode==='mandala'){ drawMirror(lastX,lastY,p.x,p.y); lastX=p.x; lastY=p.y; return; }\n"]: h=h.replace(o,'')
h=re.sub(r"let mirCx=0, mirCy=0;\nconst MIRROR_SYM=8;\nfunction drawMirror.*?\n}\n",'',h,flags=re.S)
open(P,'w',encoding='utf8').write(h);print('ok',round(len(h)/1048576,2),'MB')
