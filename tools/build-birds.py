#!/usr/bin/env python3
"""python3 tools/build-birds.py   puts the Bird Catch game (birds/) into index.html, between its own markers."""
import re
P='index.html';h=open(P,encoding='utf8').read();rd=lambda f:open('birds/'+f,encoding='utf8').read()
def put(a,b,body,old=None,anchor=None):
  global h
  if a in h: h=re.sub(re.escape(a)+r'.*?'+re.escape(b),lambda _:a+body+b,h,count=1,flags=re.S)
  elif old: h,n=re.subn(old,lambda _:a+body+b+'\n',h,count=1,flags=re.S); assert n==1,old
  else: assert h.count(anchor)==1; h=h.replace(anchor,anchor+'\n'+a+body+b)
put('<!--BC-HTML-->','<!--BC-HTML-END-->','\n'+rd('birds.html'),r'  <section class="screen" id="pop-bird">.*?</section>\n')
put('/*BC-CSS*/','/*BC-CSS-END*/','\n'+rd('birds.css'),anchor='/*IN-CSS-END*/')
put('/*BC-JS*/','/*BC-JS-END*/','\n'+rd('birds-pure.js')+rd('birds.js'),r'/\* -+ Game 2: Bird Catch \(screensaver.*?(?=/\*RD-DATA-START\*/)')
open(P,'w',encoding='utf8').write(h);print('ok',round(len(h)/1048576,2),'MB')
