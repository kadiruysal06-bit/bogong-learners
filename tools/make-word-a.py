#!/usr/bin/env python3
"""python3 tools/make-word-a.py   makes the little word "a" (the soft vowel of "a cat") from the end of the teacher's own recording of "the"."""
import re,json,base64,subprocess,tempfile,os
import numpy as np
h=open('index.html',encoding='utf8').read(); E=json.loads(re.search(r'const READING_SOUNDS=(\{.*?\});\s*/\*',h,re.S)[1]); SR=24000
raw=base64.b64decode(E['word_the'].split(',')[1])
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-f','f32le','-ac','1','-ar',str(SR),'-'],input=raw,capture_output=True,check=True).stdout,np.float32).astype(float)
a,b=int(.208*SR),int(.385*SR); y=x[a:b].copy(); i,o=int(.014*SR),int(.075*SR)
y[:i]*=np.sin(np.linspace(0,np.pi/2,i))**2; y[-o:]*=np.cos(np.linspace(0,np.pi/2,o))**2; y*=.82/abs(y).max()
y=np.concatenate([np.zeros(int(.03*SR)),y,np.zeros(int(.09*SR))])
mp3=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','64k','-f','mp3','-'],input=y.astype(np.float32).tobytes(),capture_output=True,check=True).stdout
p=os.path.join(tempfile.mkdtemp(),'a.json'); json.dump({'sounds':{'word_a':'data:audio/mpeg;base64,'+base64.b64encode(mp3).decode()}},open(p,'w'))
subprocess.run(['python3','tools/embed-lines.py',p],check=True)
