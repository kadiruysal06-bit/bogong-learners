#!/usr/bin/env python3
"""python3 tools/build-count.py   puts Count (count/) into index.html, between its own markers."""
import re
P='index.html';h=open(P,encoding='utf8').read();rd=lambda f:open('count/'+f,encoding='utf8').read()
def put(a,b,body,anchor):
  global h
  if a in h: h=re.sub(re.escape(a)+r'.*?'+re.escape(b),lambda _:a+body+b,h,count=1,flags=re.S)
  else: assert h.count(anchor)==1,(h.count(anchor),anchor); h=h.replace(anchor,anchor+'\n'+a+body+b)
put('<!--CN-HTML-->','<!--CN-HTML-END-->','\n'+rd('count.html'),'<!--WR-HTML-END-->')
put('/*CN-CSS*/','/*CN-CSS-END*/','\n'+rd('count.css'),'/*WR-CSS-END*/')
put('/*CN-JS*/','/*CN-JS-END*/','\n'+rd('count-pure.js')+rd('count.js'),'/*WR-JS-END*/')
if '  CN.enter(id);\n' not in h: assert h.count('  WR.enter(id);\n')==1; h=h.replace('  WR.enter(id);\n','  WR.enter(id);\n  CN.enter(id);\n')
open(P,'w',encoding='utf8').write(h);print('ok',round(len(h)/1048576,2),'MB')
