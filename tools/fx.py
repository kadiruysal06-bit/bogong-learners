#!/usr/bin/env python3
"""python3 tools/fx.py <out.json> <key>=<file> ...   trims, levels and packs effects as fx_ clips for tools/embed-lines.py"""
import sys,json,base64,subprocess
import numpy as np
R=44100;PEAK=dict(fx_click=-8,fx_drop=-9,fx_page=-13,fx_wrong=-6,fx_locked=-6,fx_drum=-4,fx_train=-9,fx_splash=-9,fx_bird=-8,fx_bookend=-6);out={}
for a in sys.argv[2:]:
  k,f=a.split('=',1);x=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
  e=np.sqrt(np.convolve(x**2,np.ones(441)/441,'same'));on=np.where(e>e.max()*10**(-42/20))[0];s,t=max(0,on[0]-int(.005*R)),min(len(x),on[-1]+int(.03*R));x=x[s:t]
  x*=10**(PEAK.get(k,-4)/20)/abs(x).max();n=int(.004*R);x[:n]*=np.linspace(0,1,n);n=min(int(.06*R),len(x)//3);x[-n:]*=np.linspace(1,0,n)
  m=subprocess.run(['ffmpeg','-loglevel','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k','-f','mp3','-'],input=x.astype(np.float32).tobytes(),capture_output=True,check=True).stdout
  out[k]='data:audio/mpeg;base64,'+base64.b64encode(m).decode();print(k,round(len(x)/R,2),'sn',len(m)//1024,'KB')
json.dump(dict(sounds=out),open(sys.argv[1],'w'))
