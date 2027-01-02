#!/usr/bin/env python3
"""python3 tools/build-roll.py   puts the Roll & Grow game (roll/) into index.html, between its own markers,
and its button into the Pop & Catch page."""
import re
P='index.html';h=open(P,encoding='utf8').read();rd=lambda f:open('roll/'+f,encoding='utf8').read()
def put(a,b,body,anchor):
  global h
  if a in h: h=re.sub(re.escape(a)+r'.*?'+re.escape(b),lambda _:a+body+b,h,count=1,flags=re.S)
  else: assert h.count(anchor)==1,(h.count(anchor),anchor); h=h.replace(anchor,anchor+'\n'+a+body+b)
def once(o,n):
  global h
  if n not in h: assert h.count(o)==1,(h.count(o),o[:60]); h=h.replace(o,n)
ICON=('<svg viewBox="0 0 150 60" aria-hidden="true"><defs>'+''.join(f'<radialGradient id="rrt{i}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="{c}"/><stop offset="1" stop-color="{c}"/></radialGradient>' for i,c in ((1,'#ff8a1f'),(2,'#2fbf4f'),(3,'#2f80ff')))+'</defs>'
  +''.join(f'<circle cx="{x}" cy="{60-r-2}" r="{r}" fill="url(#rrt{i})" stroke="#fff" stroke-width="2.5"/><text x="{x}" y="{60-r-2+r*.36}" font-size="{r*1.05:.0f}" font-weight="800" text-anchor="middle" fill="#fff" stroke="rgba(0,0,0,.35)" stroke-width="1.5" paint-order="stroke" font-family="Arial,sans-serif">{i}</text>' for i,x,r in ((1,18,15),(2,60,20),(3,114,27)))+'</svg>')
put('<!--RR-HTML-->','<!--RR-HTML-END-->','\n'+rd('roll.html'),'<!--BC-HTML-END-->')
put('/*RR-CSS*/','/*RR-CSS-END*/','\n'+rd('roll.css'),'/*WR-CSS-END*/')
put('/*RR-JS*/','/*RR-JS-END*/','\n'+rd('roll-pure.js')+rd('roll.js'),'/*WR-JS-END*/')
once('''<div class="lab">Bird Catch</div></button>\n''','''<div class="lab">Bird Catch</div></button>\n        <button class="tile roll wide" onclick="go('roll')"><div class="big">'''+ICON+'''</div><div class="lab">Roll &amp; Grow</div></button>\n''')
once("'pop-balloon':'pop', 'pop-bird':'pop' };","'pop-balloon':'pop', 'pop-bird':'pop', roll:'pop' };")
once("'pop-bird':'🐦 Bird Catch' };","'pop-bird':'🐦 Bird Catch', roll:'🟠 Roll & Grow' };")
once("  WR.enter(id);\n","  WR.enter(id);\n  RR.enter(id);\n")
open(P,'w',encoding='utf8').write(h);print('ok',round(len(h)/1048576,2),'MB')
