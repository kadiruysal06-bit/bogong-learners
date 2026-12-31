#!/usr/bin/env python3
"""python3 tools/build-write.py   puts the Write ABC board (write/) into index.html, between its own markers."""
import re
P='index.html';h=open(P,encoding='utf8').read();rd=lambda f:open('write/'+f,encoding='utf8').read()
def put(a,b,body,anchor):
  global h
  if a in h: h=re.sub(re.escape(a)+r'.*?'+re.escape(b),lambda _:a+body+b,h,count=1,flags=re.S)
  else: assert h.count(anchor)==1,(h.count(anchor),anchor); h=h.replace(anchor,anchor+'\n'+a+body+b)
def once(o,n):
  global h
  if n not in h: assert h.count(o)==1,(h.count(o),o[:60]); h=h.replace(o,n)
put('<!--WR-HTML-->','<!--WR-HTML-END-->','\n'+rd('write.html'),'<!--MM-HTML-END-->')
put('/*WR-CSS*/','/*WR-CSS-END*/','\n'+rd('write.css'),'/*BP-CSS-END*/')
put('/*WR-JS*/','/*WR-JS-END*/','\n'+rd('letters.js')+rd('write.js'),'/*IN-JS-END*/')
once('<button class="tile pop wide" onclick="go(\'magic\')">','<button class="tile write" onclick="go(\'write\')"><div class="big"><i data-art="pic_pen"></i></div><div class="lab">Write ABC</div></button>\n        <button class="tile pop" onclick="go(\'magic\')">')
once("  INTRO.leave(id);\n","  INTRO.leave(id);\n  WR.enter(id);\n")
open(P,'w',encoding='utf8').write(h);print('ok',round(len(h)/1048576,2),'MB')
