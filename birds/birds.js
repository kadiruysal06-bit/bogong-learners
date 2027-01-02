/* ---------- Game 2: Bird Catch. Blue birds fill the basket, a full basket brings a present, a present holds a new friend. ---------- */
let birdObjs=[];
const BC=(()=>{
const $=i=>document.getElementById(i), KEY='ll_birds_v1', ALL=LETTERS.map(d=>d.word), PIC=Object.fromEntries(LETTERS.map(d=>[d.word,d.img]));
const LOOK={bird:['bird',1],gold:['bird_gold',.92],crow:['bird_crow',1.12],butterfly:['n_butterfly',.95],bee:['n_bee',.85]};
let S={have:[]}; try{ const o=JSON.parse(localStorage.getItem(KEY)); if(o&&Array.isArray(o.have)) S.have=[...new Set(o.have.map(w=>w==='aeroplane'?'apple':w))].filter(w=>PIC[w]);   /* A became apple: an aeroplane she already has stays in the album as the apple */ }catch(e){}
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} };
let L=bcLevel(0), n=0, got=0, mode='play', dizzy=0, scat=0, last=null, goldAt=0, run=0, told={};
const now=()=>performance.now(), size=()=>{ const a=$('birdArea'); return [a.clientWidth,a.clientHeight]; }, on=()=>current==='pop-bird', top=()=>$('bcTop').offsetHeight+14;
const later=(f,ms)=>{ const r=run; rdLater(()=>{ if(r===run&&on()) f(); },ms); };
const line=(k,times)=>{ told[k]=(told[k]||0)+1; if(EMBED[k]&&told[k]<=(times||1)) talk([k]); };
/* small sounds made on the spot */
function tone(list,type,vol){ if(!soundOn) return; const c=rdCtx(); if(!c) return; let t=c.currentTime+.01; for(const [f0,f1,d,gap] of list){ const o=c.createOscillator(), g=c.createGain(), b=c.createBiquadFilter(); o.type=type; b.type='bandpass'; b.frequency.value=type==='sine'?900:1300; b.Q.value=type==='sine'?.1:.9;
  o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+d); g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+.02); g.gain.setValueAtTime(vol,t+d*.6); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(b); b.connect(g); g.connect(c.destination); o.start(t); o.stop(t+d+.02); t+=d+(gap||0); } }
const caw=()=>tone([[620,430,.2,.09],[600,400,.26]],'sawtooth',.3), buzz=()=>tone([[190,230,.18],[230,180,.3]],'sawtooth',.28), giggle=()=>tone([[700,1050,.09,.03],[850,1250,.09,.03],[1000,1500,.12]],'sine',.22), whoosh=()=>tone([[300,1400,.3]],'sine',.12);
function hud(){ $('bcSlots').innerHTML=Array.from({length:L.need},(_,i)=>`<i class="${i<got?'on':''}">${artImg('bird')}</i>`).join(''); $('bcCount').textContent=S.have.length; $('bcGift').classList.toggle('near',got>=L.need-2); }
function make(kind){ const [w,h]=size(), s=Math.max(58,Math.min(122,Math.min(w,h)*.155))*LOOK[kind][1], el=document.createElement('button'); el.className='bird k-'+kind; el.style.width=s+'px'; el.setAttribute('aria-label',kind); el.innerHTML='<span class="bi">'+artImg(LOOK[kind][0],'')+'</span>';
  const left=Math.random()<.5, y=top()+Math.random()*Math.max(1,h-s-top()), a=(.3+Math.random()*.5)*(Math.random()<.5?-1:1), v={bird:1,gold:1.75,crow:1.15,butterfly:.55,bee:.95}[kind];
  const b={el,inner:el.firstChild,kind,x:left?-s:w,y,vx:(left?1:-1)*Math.cos(a)*v,vy:Math.sin(a)*v,size:s,alive:true,ph:Math.random()*6,safe:now()+650,out:false,t0:0,t1:0};
  el.addEventListener('pointerdown',e=>{ e.preventDefault(); touch(b); }); place(b); $('birdArea').appendChild(el); birdObjs.push(b); return b; }
function place(b){ const bob=b.kind==='butterfly'?Math.sin(b.ph*2)*b.size*.22:0, tilt=b.kind==='gift'?0:Math.sin(b.ph*(b.kind==='butterfly'?3:1.6))*(b.kind==='butterfly'?12:6); b.el.style.transform=`translate(${b.x}px, ${b.y+bob}px) rotate(${tilt}deg)${b.vx<0&&b.kind!=='gift'?' scaleX(-1)':''}`; }
function fill(){ if(!on()||mode!=='play') return; const c=k=>birdObjs.filter(b=>b.alive&&!b.out&&b.kind===k).length; for(const k of ['bird','butterfly','crow','bee']) for(let i=c(k);i<L[k];i++) make(k); }
function away(b){ if(b.out) return; b.out=true; b.alive=false; const [w]=size(); b.vx=(b.x<w/2?-1:1)*4; b.vy=-2.2; setTimeout(()=>drop(b),1500); }
function drop(b){ b.el.remove(); birdObjs=birdObjs.filter(x=>x!==b); }
/* a little bird flies from the screen into the basket, or out of it with the crow */
function fly(x,y,slot,back,pic){ const t=$('bcSlots').children[Math.max(0,Math.min(slot,L.need-1))]; if(!t) return; const a=$('birdArea').getBoundingClientRect(), r=t.getBoundingClientRect(), e=document.createElement('div'); e.className='bc-fly'; e.innerHTML=artImg(pic||'bird'); $('birdArea').appendChild(e);
  const p=[x,y], q=[r.left-a.left+r.width/2,r.top-a.top+r.height/2], [f,g]=back?[q,p]:[p,q]; const T=(c,s)=>`translate(${c[0]}px,${c[1]}px) translate(-50%,-50%) scale(${s})`; if(e.animate) e.animate([{transform:T(f,back?.6:1.2)},{transform:T(g,back?1.1:.6)}],{duration:520,easing:'ease-in',fill:'forwards'}); setTimeout(()=>e.remove(),540); }
function spark(x,y,k){ for(let i=0;i<(k||6);i++){ const e=document.createElement('div'), a=Math.PI*2*i/(k||6); e.className='bc-fly s'; e.innerHTML=artImg('n_star'); $('birdArea').appendChild(e); const p=`translate(${x}px,${y}px) translate(-50%,-50%)`; if(e.animate) e.animate([{transform:p+' scale(.3)',opacity:1},{transform:p+` translate(${Math.cos(a)*90}px,${Math.sin(a)*90}px) scale(1)`,opacity:0}],{duration:620,easing:'ease-out',fill:'forwards'}); setTimeout(()=>e.remove(),640); } }
function touch(b){ if(!b.alive||!on()) return; const t=now(), cx=b.x+b.size/2, cy=b.y+b.size/2;
  if(b.kind==='gift') return open(b); if(mode!=='play'||t<dizzy) return;
  if(b.kind==='bird'||b.kind==='gold'){ b.alive=false; b.inner.classList.add('caught'); const was=got; got=bcTouch(b.kind,got,L.need); for(let i=was;i<got;i++) fly(cx,cy,i,false,LOOK[b.kind][0]); spark(cx,cy,b.kind==='gold'?10:5); if(b.kind==='gold') rdFx('fx_star'); else playSound('bird','got it');
    setTimeout(()=>drop(b),300); setTimeout(()=>{ if(on()) hud(); },480); if(got>=L.need){ mode='wait'; later(present,900); } else later(fill,700); return; }
  if(b.kind==='crow'){ caw(); if(got>0){ got=bcTouch('crow',got,L.need); fly(cx,cy,got,true); hud(); line('say_crow',2); } away(b); later(fill,3200); return; }
  if(b.kind==='butterfly'){ giggle(); spark(cx,cy,8); scat=t+3500; for(const o of birdObjs) if(o.alive&&o.kind==='bird'){ const dx=o.x-b.x, dy=o.y-b.y, d=Math.hypot(dx,dy)||1; o.vx=dx/d; o.vy=dy/d; if(Math.abs(o.vx)<.35) o.vx=o.vx<0?-.45:.45; } line('say_butterfly',2); away(b); later(fill,3200); return; }
  if(b.kind==='bee'){ buzz(); dizzy=t+1700; const a=$('birdArea'); a.classList.remove('dizzy'); void a.offsetWidth; a.classList.add('dizzy'); later(()=>a.classList.remove('dizzy'),1700); line('say_bee',2); away(b); later(fill,3600); } }
/* From the camera: a bird is caught at once, but the others only when a hand really stays on them. */
function seen(b){ const t=now(); if(t<b.safe) return; if(b.kind==='bird'||b.kind==='gold') return touch(b); if(t-b.t1>230) b.t0=t; b.t1=t; if(t-b.t0>=(b.kind==='gift'?250:420)){ b.t1=0; touch(b); } }
function present(){ mode='gift'; whoosh(); birdObjs.filter(b=>b.alive).forEach(away); const [w,h]=size(), s=Math.min(w,h)*.36, el=document.createElement('button'); el.className='bird k-gift'; el.style.width=s+'px'; el.setAttribute('aria-label','present'); el.innerHTML='<span class="bi">'+artImg('mt_gift','')+'</span>';
  const b={el,inner:el.firstChild,kind:'gift',x:(w-s)/2,y:-s,vx:0,vy:0,size:s,alive:true,ph:0,safe:now()+900,t0:0,t1:0,goal:Math.max(top(),(h-s)*.56)}; el.addEventListener('pointerdown',e=>{ e.preventDefault(); open(b); }); place(b); $('birdArea').appendChild(el); birdObjs.push(b); rdFx('fx_drop'); line('say_present',99); }
function open(b){ if(!b.alive||mode!=='gift') return; b.alive=false; mode='prize'; const w=bcPrize(ALL,S.have,last), fresh=!S.have.includes(w); last=w; if(fresh){ S.have.push(w); save(); } b.inner.classList.add('caught'); rdHush(); rdFx('fx_levelup'); setTimeout(()=>drop(b),300);
  spark(b.x+b.size/2,b.y+b.size/2,14); const e=document.createElement('div'); e.className='bc-prize'; e.innerHTML=`<div class="rays"></div><img src="${PIC[w]}" alt=""><b>${w}</b>`; $('birdArea').appendChild(e); hud(); $('bcBook').classList.add('new');
  later(()=>talk(['say_newfriend',wordClip(w)],120),900); later(()=>{ e.remove(); $('bcBook').classList.remove('new'); n++; next(); },4300); }
function next(){ L=bcLevel(n); got=0; mode='play'; goldAt=now()+9000+Math.random()*9000; hud(); fill(); }
function book(show){ const e=$('bcAlbum'); if(!show){ e.classList.remove('show'); if(mode==='book'){ mode=book.was||'play'; if(mode==='play') fill(); } return; } if(mode!=='play') return; book.was=mode; mode='book';
  $('bcCards').innerHTML=ALL.map(w=>`<button class="${S.have.includes(w)?'':'off'}" data-w="${w}" aria-label="${S.have.includes(w)?w:'?'}"><img src="${PIC[w]}" alt=""></button>`).join(''); $('bcCards').onclick=ev=>{ const b=ev.target.closest('button'); if(b&&!b.classList.contains('off')){ b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); talk([wordClip(b.dataset.w)]); } }; e.classList.add('show'); }
function start(){ run++; n=0; birdObjs=[]; prevFrame=null; lastFrameT=now(); lastHandT=0; handPts=null; dizzy=scat=0; told={}; mode='play'; clearEls('birdArea'); $('birdArea').querySelectorAll('.bc-prize,.bc-fly').forEach(e=>e.remove()); $('birdArea').classList.remove('dizzy'); $('bcAlbum').classList.remove('show'); $('bcBook').classList.remove('new');
  if(EMBED.say_bluebirds) intro('say_bluebirds'); else intro('say_birds'); openCamera($('birdVideo'),$('birdNote'),'Catch the blue birds!'); ensureHands($('birdNote')); if(camSpawnT){ clearInterval(camSpawnT); camSpawnT=null; } next(); if(camRAF) cancelAnimationFrame(camRAF); camRAF=requestAnimationFrame(loop); }
function loop(){ if(!on()) return; const t=now(); let dt=(t-lastFrameT)/16.67; lastFrameT=t; if(dt>3)dt=3; if(dt<=0)dt=1; camRAF=requestAnimationFrame(loop); if(mode==='book') return; const [w,h]=size(), y0=top();
  if(mode==='play'&&t>goldAt){ goldAt=t+16000+Math.random()*12000; const g=make('gold'); g.until=t+7000; line('say_gold',2); rdFx('fx_star',.5); }
  for(const b of birdObjs){ b.ph+=dt*.06; if(b.kind==='gift'){ if(b.y<b.goal) b.y=Math.min(b.goal,b.y+(b.goal-b.y)*.09*dt+1.5); else b.ph=0; place(b); continue; } if(!b.alive&&!b.out) continue;
    const k=L.speed*dt*(b.kind==='bird'&&t<scat?1.9:1); b.x+=b.vx*k*(w/250); b.y+=b.vy*k*(h/250); if(b.kind==='bee') b.y+=Math.sin(b.ph*4)*1.6*dt;
    if(!b.out){ if(b.until&&t>b.until){ away(b); continue; } if(b.x<=0&&b.vx<0) b.vx=-b.vx; else if(b.x>=w-b.size&&b.vx>0) b.vx=-b.vx; if(b.y<=y0){ b.y=y0; b.vy=Math.abs(b.vy); } else if(b.y>=h-b.size){ b.y=h-b.size; b.vy=-Math.abs(b.vy); } }
    place(b); }
  if(cameraOn&&(mode==='gift'||(mode==='play'&&t>dizzy))) scanHits($('birdVideo'),birdObjs.filter(b=>b.alive),seen,w,h); }
$('bcBook').onclick=()=>book(true); $('bcClose').onclick=()=>book(false);
return { start, seen, get s(){ return { mode, got, n, L, have:S.have, obj:birdObjs }; } };
})();
const startBird=()=>BC.start();
