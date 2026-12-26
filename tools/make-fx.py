#!/usr/bin/env python3
"""python3 tools/make-fx.py <outdir>   makes the game's effects from scratch (toy instruments in C major). No samples, so no licence questions."""
import sys,os,wave
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
R=44100;rng=np.random.default_rng(7);out=sys.argv[1];os.makedirs(out,exist_ok=True)
hz=lambda m:440*2**((m-69)/12)
def T(d):return np.arange(int(d*R))/R
def modes(f,d,parts,att=.0015):
  t=T(d);y=sum(a*np.sin(2*np.pi*f*r*t+.3*i)*np.exp(-t/q) for i,(r,a,q) in enumerate(parts) if f*r<17000);return y*np.minimum(1,t/att)
def filt(x,lo=None,hi=None,o=2):
  if lo:x=sosfilt(butter(o,lo,'high',fs=R,output='sos'),x)
  if hi:x=sosfilt(butter(o,hi,'low',fs=R,output='sos'),x)
  return x
noise=lambda d:rng.standard_normal(int(d*R))
def marimba(m,v=1,d=.9):
  y=modes(hz(m),d,[(1,1,.24),(3.93,.28,.07),(9.4,.10,.022)]);k=filt(noise(.012),300,3500)*np.exp(-T(.012)/.003);y[:len(k)]+=.10*k;return v*y
def bell(m,v=1,d=1.6):return v*modes(hz(m),d,[(1,1,.55),(2.756,.42,.26),(5.404,.18,.11),(8.93,.06,.05)],.0008)
def box(m,v=1,d=1.8):return v*modes(hz(m),d,[(1,1,.65),(2.0,.10,.5),(4.1,.22,.16),(6.6,.10,.07)],.0008)
def pluck(m,v=1,d=1.2,bright=.5,long=1):
  f=hz(m);q=long*.9*(220/f)**.35   # a plucked string: every overtone in tune, the high ones die first
  y=modes(f,d,[(k*(1+.0001*k*k)**.5,np.sin(np.pi*k*.21)/k**(1.35-.5*bright),q/(1+.55*(k-1))) for k in range(1,15)],.001);y[:len(NAIL)]+=.05*NAIL;return v*y/abs(y).max()
NAIL=filt(noise(.01),800,5000)*np.exp(-T(.01)/.002)
def mix(d,*ev):
  y=np.zeros(int(d*R))
  for t,x in ev:
    i=int(t*R);x=x[:max(0,len(y)-i)];y[i:i+len(x)]+=x
  return y
IR=filt(noise(.35)*np.exp(-T(.35)/.07),250,6000);IR/=np.sqrt((IR**2).sum())
def room(x,w=.10):
  z=np.concatenate([x,np.zeros(int(.25*R))]);return z+w*fftconvolve(z,IR)[:len(z)]
def clap():
  y=np.zeros(int(.16*R))
  for dt in(0,.009,.017):
    n=filt(noise(.1),900,4200)*np.exp(-T(.1)/(.005 if dt<.017 else .028));i=int(dt*R);y[i:i+len(n)]+=n
  return y/abs(y).max()
def sweep(f0,f1,d,curve=1):
  t=T(d);u=(t/d)**curve;return np.sin(2*np.pi*np.cumsum(f0+(f1-f0)*u)/R)
def save(k,x,w=.10):
  x=room(x,w);x=x/abs(x).max()*.9;f=wave.open(f'{out}/{k}.wav','wb');f.setnchannels(1);f.setsampwidth(2);f.setframerate(R);f.writeframes((x*32767).astype('<i2').tobytes())
C5,D5,E5,G5,A5,C6,E6,G6=72,74,76,79,81,84,88,91
# wrong: two soft wood blocks, a fourth apart, going down
def wood(m,v=1):return v*modes(hz(m),.3,[(1,1,.045),(2.62,.35,.018),(4.9,.12,.008)],.001)
save('fx_wrong',mix(.55,(0,wood(67)),(.19,wood(60,.95)),(.19,.25*marimba(48))),.12)
# balloon: rubbery upward blip with a tiny snap
d=.11;save('fx_pop',mix(.2,(0,sweep(240,880,d,.6)*np.exp(-T(d)/.032)*np.minimum(1,T(d)/.002)),(0,.55*filt(noise(.02),500,5200)*np.exp(-T(.02)/.004))),.08)
# bird: soft swish, then two chirps
def chirp(a,b,c,d):
  t=T(d);u=t/d;f=np.where(u<.4,a+(b-a)*u/.4,b+(c-b)*(u-.4)/.6);p=2*np.pi*np.cumsum(f)/R;return(np.sin(p)+.18*np.sin(2*p))*np.sin(np.pi*u)**.7
sw=filt(noise(.22),700,3800)*np.sin(np.pi*T(.22)/.22)**2
save('fx_bird',mix(.75,(0,.16*sw/abs(sw).max()),(.17,.8*chirp(2300,3700,2900,.10)),(.31,chirp(2600,4200,3300,.13))),.16)
# star: bells running up, then a twinkle
g=[72,74,76,79,81,84,86,88,91,93,96];ev=[(i*.045,bell(m,.45+.05*i,1.2)) for i,m in enumerate(g)]+[(.56,bell(100,.55,1.2)),(.68,bell(96,.4,1.2)),(.80,bell(103,.35,1.2))]
save('fx_star',mix(1.9,*ev),.16)
# end of a round: ukulele chords, glockenspiel tune, hand claps
def strum(ns,v=1,gap=.014):return mix(1.3,*[(i*gap,pluck(n,v,1.2,.45)) for i,n in enumerate(ns)])
q=.17;ev=[(0,.45*strum([67,60,64,69-0])),(2*q,.45*strum([65,69,72,77])),(4*q,.45*strum([67,71,74,79])),(6*q,.62*strum([67,72,76,84],1,.02))]
ev+=[(0,.5*bell(C5)),(q,.5*bell(E5)),(2*q,.55*bell(A5)),(3*q,.5*bell(C6)),(4*q,.55*bell(83)),(5*q,.5*bell(86)),(6*q,.8*bell(C6+12,1,1.8)),(6*q,.5*bell(E6,1,1.8)),(6*q,.45*bell(G6,1,1.8)),(6*q,.6*marimba(60)),(6*q,.5*marimba(48))]
ev+=[(t*q,.22*clap()) for t in(1,3,5,6)]
save('fx_finish',mix(2.7,*ev),.14)
# a new step: harp sweep, bells, shimmering chord
sc=[48,52,55,60,62,64,67,69,72,74,76,79,81,84,86,88,91,93,96];ev=[(i*.042,pluck(m,.30+.018*i,1.6,.6,1)) for i,m in enumerate(sc)];t0=.84
for m,v in((48,.5),(55,.4),(60,.5),(64,.45),(67,.45),(72,.5)):ev.append((t0,pluck(m,v,2.4,.5,1.5)))
sh=np.zeros(int(2.4*R))
for m,v in((72,.5),(76,.4),(79,.4),(84,.45),(91,.25)):b=bell(m,v,2.4);sh+=b*(1+.35*np.sin(2*np.pi*6*T(2.4)+m))
ev+=[(t0,.8*sh)]+[(t0+.25+i*.11,.28*bell(m,1,1.3)) for i,m in enumerate((96,100,103,108))]
save('fx_levelup',mix(3.5,*ev),.18)
# buttons, tiles, drum
save('fx_click',mix(.06,(0,modes(1150,.05,[(1,1,.007),(2.7,.3,.003)],.0006))),.03)
save('fx_drop',mix(.22,(0,wood(74,.9)),(.004,.5*modes(170,.15,[(1,1,.03)])),(.045,.25*wood(79))),.06)
t=T(.34);dr=np.sin(2*np.pi*np.cumsum(118+70*np.exp(-t/.03))/R)*np.exp(-t/.095);save('fx_drum',mix(.36,(0,dr),(0,.22*filt(noise(.05),200,2200)*np.exp(-T(.05)/.010)),(0,.18*modes(265,.2,[(1,1,.05)]))),.10)
# train: two puffs and toot toot
def puff():n=filt(noise(.2),250,2600);t=T(.2);return n/abs(n).max()*np.minimum(1,t/.012)*np.exp(-t/.06)
def toot(d):
  t=T(d);e=np.minimum(1,t/.03)*np.minimum(1,(d-t)/.05);y=sum(a*np.sin(2*np.pi*hz(m)*(1+.004*np.exp(-t/.04))*t+.02*np.sin(2*np.pi*5.5*t)) for m,a in((79,1),(84,.8),(88,.6)));return y*e+.10*filt(noise(d),1500,6000)*e
save('fx_train',mix(1.55,(0,.55*puff()),(.24,.55*puff()),(.52,.30*toot(.20)),(.80,.30*toot(.52))),.14)
# page: paper noise that swells, with crackle
d=.42;t=T(d);n=filt(noise(d),1400,9000);cr=np.interp(t,np.linspace(0,d,60),rng.uniform(.25,1,60)**1.6);save('fx_page',n*cr*(np.sin(np.pi*(t/d)**.7)**1.4),.05)
# end of a book: music box slowing down
ev=[];t0=0
for m,g in zip((76,79,84,83,79,81,79,76,72),(.24,.24,.36,.26,.28,.34,.40,.50,0)):ev.append((t0,box(m,.8)));t0+=g
ev+=[(t0-.0,.5*box(60)),(t0,.4*box(67)),(0,.35*box(60)),(.84,.3*box(55))]
save('fx_bookend',mix(4.2,*ev),.16)
# locked: small padlock, two shakes
def jing(v):return v*mix(.16,*[(rng.uniform(0,.018),modes(f,.14,[(1,1,.028),(1.52,.6,.02),(2.31,.35,.012)],.0006)*a) for f,a in((2150,.8),(2830,.6),(3520,.4))])
save('fx_locked',mix(.36,(0,jing(1)),(.13,jing(.85)),(.0,.4*wood(55)),(.13,.35*wood(53))),.06)
# paint: a few bubbles
ev=[(.0,.35*filt(noise(.09),200,1600)/2*np.exp(-T(.09)/.025))]
for dt,f,v in((.0,330,1),(.07,480,.7),(.125,410,.6),(.19,640,.45)):
  L=.075;ev.append((dt,v*sweep(f,f*1.9,L,1.3)*np.sin(np.pi*T(L)/L)**.8*np.exp(-T(L)/.05)))
save('fx_splash',mix(.32,*ev),.08)
