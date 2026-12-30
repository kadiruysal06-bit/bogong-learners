#!/usr/bin/env python3
"""python3 tools/build-music.py   puts music/* into index.html (between MU- markers). Edit those files, not index.html."""
import re,json,base64
P='index.html';h=open(P,encoding='utf8').read();rd=lambda f:open('music/'+f,encoding='utf8').read()
def put(a,b,body,anchor,after=False):
  global h
  if a in h: h=re.sub(re.escape(a)+r'.*?'+re.escape(b),lambda _:a+body+b,h,count=1,flags=re.S)
  else:
    assert h.count(anchor)==1,(h.count(anchor),anchor[:60]); h=h.replace(anchor,anchor+'\n'+a+body+b if after else a+body+b+'\n'+anchor)
A=re.findall(r'<svg id="(\w+)"(.*?)</svg>',rd('icons.svg'),re.S)
art={k:'data:image/svg+xml;base64,'+base64.b64encode(('<svg xmlns="http://www.w3.org/2000/svg"'+s+'</svg>').encode()).decode() for k,s in A}
put('/*MU-ART*/','/*MU-ART-END*/','Object.assign(ART,'+json.dumps(art)+');','/*ART-END*/',True)
put('/*MU-CSS*/','/*MU-CSS-END*/','\n'+rd('music.css'),'/*NG-CSS-END*/',True)
put('<!--MU-HTML-->','<!--MU-HTML-END-->','\n'+rd('music.html'),'  <section class="screen" id="coloring">')
put('/*MU-JS*/','/*MU-JS-END*/','\n'+rd('music-pure.js')+rd('music.js'),'/* ---------- Reading: teacher screen (hold the apple for 3 seconds) ---------- */')
def once(o,n):
  global h
  if n in h: return
  assert h.count(o)==1,(h.count(o),o[:80]); h=h.replace(o,n)
once('<button class="tile coloring" onclick="go(\'coloring\')">','<button class="tile music" onclick="go(\'music\')"><div class="big"><i data-art="mu_piano"></i></div><div class="lab">Music</div></button>\n        <button class="tile coloring" onclick="go(\'coloring\')">')
once('<div class="rd-teacher" id="ngFamily">','<div class="rd-teacher" id="muFamily"><div class="rd-tpanel ng-fam" id="muFam"></div></div>\n<div class="rd-teacher" id="ngFamily">')
once("  MM.enter(id);","  MU.enter(id);\n  MM.enter(id);")
once("Object.assign(PARENT,{magic:'coloring'});","Object.assign(PARENT,{music:'home','mu-pick':'music','mu-play':'mu-pick'}); Object.assign(TITLES,{music:'🎵 Music','mu-pick':'🎵 Music','mu-play':'🎵 Music'});\nObject.assign(PARENT,{magic:'coloring'});")
once("  magic:'ic_mirror',","  music:'mu_piano','mu-pick':'mu_piano','mu-play':'mu_piano',magic:'ic_mirror',")
once("const d=ART[k]; if(!d) return '';","const d=ART[k]; if(!d) return ''; if(d.startsWith('data:image/svg')) return d;")
open(P,'w',encoding='utf8').write(h);print('ok',round(len(h)/1048576,2),'MB')
