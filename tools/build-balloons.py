#!/usr/bin/env python3
"""python3 tools/build-balloons.py   puts the Balloon Trip game (balloons/) into index.html, between its own markers."""
import re
P='index.html';h=open(P,encoding='utf8').read();rd=lambda f:open('balloons/'+f,encoding='utf8').read()
def put(a,b,body,old=None,anchor=None):
  global h
  if a in h: h=re.sub(re.escape(a)+r'.*?'+re.escape(b),lambda _:a+body+b,h,count=1,flags=re.S)
  elif old: h,n=re.subn(old,lambda _:a+body+b+'\n',h,count=1,flags=re.S); assert n==1,old
  else: assert h.count(anchor)==1; h=h.replace(anchor,anchor+'\n'+a+body+b)
put('<!--BP-HTML-->','<!--BP-HTML-END-->','\n'+rd('balloons.html'),r'  <section class="screen" id="pop-balloon">.*?</section>\n')
put('/*BP-CSS*/','/*BP-CSS-END*/','\n'+rd('balloons.css'),anchor='/*BC-CSS-END*/')
put('/*BP-JS*/','/*BP-JS-END*/','\n'+rd('balloons-pure.js')+rd('balloons.js'),r'/\* -+ Game 1: Balloon Pop \(pop the target.*?(?=/\*BC-JS\*/)')
open(P,'w',encoding='utf8').write(h);print('ok',round(len(h)/1048576,2),'MB')
