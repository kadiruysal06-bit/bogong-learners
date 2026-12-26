# Clap It: cuts the recorded words into syllables (clips syl_<word>_<n> in index.html). Cut points were read from spectrograms.
# Run again after the words are recorded in another voice: the points must then be read again.
import re,json,base64,subprocess,numpy as np
CUT=dict(aeroplane=[.23,.36],dinosaur=[.355,.50],elephant=[.25,.335],hippo=[.28],iguana=[.19,.615],jellyfish=[.275,.46],koala=[.39,.62],lion=[.48],
 penguin=[.465],rocket=[.41],turtle=[.435],unicorn=[.35,.55],vulture=[.45],wombat=[.505],xylophone=[.45,.60],yoyo=[.45],zebra=[.41],caterpillar=[.325,.47,.67],watermelon=[.44,.57,.735])
p='index.html';h=open(p,encoding='utf8').read();R=r'/\*RS-START\*/const READING_SOUNDS=(.*?);/\*RS-END\*/'
S=json.loads(re.search(R,h,re.S).group(1));SR=24000
S={k:v for k,v in S.items() if not k.startswith('syl_')}
def ff(a,b): return subprocess.run(['ffmpeg','-v','error']+a,input=b,capture_output=True,check=True).stdout
for w,c in CUT.items():
  x=np.frombuffer(ff(['-i','pipe:0','-f','s16le','-ar','24000','-ac','1','pipe:1'],base64.b64decode(S['word_'+w].split(',')[1])),'<i2')/32768
  e=np.abs(x);on=np.where(e>.01)[0];b=[max(0,on[0]/SR-.01)]+c+[min(len(x),on[-1]+240)/SR]
  for i in range(len(b)-1):
    y=x[int(b[i]*SR):int(b[i+1]*SR)].copy();v=np.where(np.abs(y)>.01)[0];y=y[max(0,v[0]-120):v[-1]+240].copy()
    y*=min(3,.75/np.abs(y).max());n=int(.008*SR);m=min(len(y)//3,int(.03*SR));y[:n]*=np.linspace(0,1,n);y[-m:]*=np.linspace(1,0,m)
    t=min(1,max(.6,len(y)/SR/.32)) # very short ones are said a little slower
    o=ff(['-f','s16le','-ar','24000','-ac','1','-i','pipe:0','-af',f'atempo={t:.3f}','-ar','24000','-ac','1','-b:a','48k','-f','mp3','pipe:1'],(y*32767).astype('<i2').tobytes())
    S[f'syl_{w}_{i}']='data:audio/mpeg;base64,'+base64.b64encode(o).decode();print(f'{w}{i} {len(y)/SR/t:.2f}',end=' | ')
h=re.sub(R,lambda m:'/*RS-START*/const READING_SOUNDS='+json.dumps(S)+';/*RS-END*/',h,flags=re.S);open(p,'w',encoding='utf8').write(h)
