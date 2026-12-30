#!/usr/bin/env python3
"""python3 tools/embed-lines.py <sounds.json>...   merges spoken lines and effects (letter_ number_ feeling_ color_ say_ fx_ and extra word_) into index.html. "bad": [keys] removes."""
import json,re,sys
P='index.html';h=open(P,encoding='utf8').read();R=r'/\*VL-START\*/const VOICE_LINES=(\{.*?\});/\*VL-END\*/'
cur=json.loads(re.search(R,h,re.S)[1])
for f in sys.argv[1:]:
  d=json.load(open(f,encoding='utf8'))
  for k,v in d.get('sounds',{}).items():
    if re.fullmatch(r'(letter|number|feeling|color|say|mth|mus|fx|word)_[a-z0-9]+',k) and re.fullmatch(r'data:audio/mpeg;base64,[A-Za-z0-9+/=]+',v): cur[k]=v
  for k in d.get('bad',[]): cur.pop(k,None)
h=re.sub(R,lambda _:'/*VL-START*/const VOICE_LINES='+json.dumps(cur)+';/*VL-END*/',h,count=1,flags=re.S);open(P,'w',encoding='utf8').write(h);print(len(cur),'clips',round(len(h)/1048576,2),'MB')
