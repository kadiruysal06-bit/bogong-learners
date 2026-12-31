#!/usr/bin/env python3
"""python3 tools/build-maths.py   puts maths/garden.{css,html,js} and garden-pure.js into index.html (between NG- markers). Edit those files, not index.html."""
import re
P='index.html';h=open(P,encoding='utf8').read();rd=lambda f:open('maths/'+f,encoding='utf8').read()
def put(a,b,body,anchor,before=True):
  global h
  if a in h: h=re.sub(re.escape(a)+r'.*?'+re.escape(b),lambda _:a+body+b,h,count=1,flags=re.S)
  else:
    assert h.count(anchor)==1,(h.count(anchor),anchor[:60]); h=h.replace(anchor,(a+body+b+'\n'+anchor) if before else (anchor+'\n'+a+body+b))
put('/*NG-CSS*/','/*NG-CSS-END*/','\n'+rd('garden.css'),'  .rd-shelf{ min-height:0;')
put('<!--NG-HTML-->','<!--NG-HTML-END-->','\n'+rd('garden.html'),'  <section class="screen" id="coloring">')
put('/*NG-JS*/','/*NG-JS-END*/','\n'+rd('garden-pure.js')+rd('garden.js'),'/* ---------- Reading: teacher screen (hold the apple for 3 seconds) ---------- */')
def once(o,n):
  global h
  if n in h: return
  assert h.count(o)==1,(h.count(o),o[:80]); h=h.replace(o,n)
once('<button class="tile reading"  onclick="go(\'reading\')">','<button class="tile garden" onclick="go(\'garden\')"><div class="big"><i data-art="mic_garden"></i></div><div class="lab">Number Garden</div></button>\n        <button class="tile reading"  onclick="go(\'reading\')">')
once('<div class="rd-teacher" id="rdTeacher">','<div class="rd-teacher" id="ngFamily"><div class="rd-tpanel ng-fam" id="ngFam"></div></div>\n<div class="rd-teacher" id="rdTeacher">')
once("  if(id==='reading'||id.startsWith('rd-')) rdEnter(id);","  if(id==='garden'||id.startsWith('ng-')) NG.enter(id);\n  if(id==='reading'||id.startsWith('rd-')) rdEnter(id);")
once("Object.assign(PARENT,{reading:'home',","Object.assign(PARENT,{garden:'home','ng-play':'garden','ng-free':'garden',reading:'home',")
once("Object.assign(TITLES,{reading:'📖 Story Garden',","Object.assign(TITLES,{garden:'🌻 Number Garden','ng-play':'🌻 Number Garden','ng-free':'🧮 Free Beads',reading:'📖 Story Garden',")
once("'rd-hunt':'ic_ear',","garden:'mic_garden','ng-play':'mic_garden','ng-free':'mic_free','rd-hunt':'ic_ear',")
open(P,'w',encoding='utf8').write(h);print('ok',round(len(h)/1048576,2),'MB')
