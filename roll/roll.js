/* ---------- Roll & Grow: the screen. Drawn with code on a canvas (no pictures), so the file stays small. ---------- */
const RR=(()=>{
const $=i=>document.getElementById(i), on=()=>current==='roll', now=()=>performance.now();
let S=null, prog={lv:0,round:0}, raf=0, last=0, run=0, cv=null, cx=null, V=null, dpr=1, parts=[], pulse=0, wob=0, told={}, drag=null, hinted=false, winAt=0, roll=0;
try{ prog=rrLoad(JSON.parse(localStorage.getItem(RR_KEY))); }catch(e){}
const save=()=>{ try{ localStorage.setItem(RR_KEY,JSON.stringify(prog)); }catch(e){} };
const later=(f,ms)=>{ const r=run; setTimeout(()=>{ if(r===run&&on()) f(); },ms); };
const line=(k,times)=>{ told[k]=(told[k]||0)+1; if(EMBED[k]&&told[k]<=(times||1)) talk([k]); };
/* the little picture next to the title, and for the menu button */
ART.rr_ball='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffd1a3"/><stop offset=".55" stop-color="#ff8a1f"/><stop offset="1" stop-color="#d9600a"/></radialGradient></defs><circle cx="50" cy="52" r="44" fill="url(#g)"/><text x="50" y="62" font-size="40" font-weight="800" text-anchor="middle" fill="#fff" stroke="#8a3b00" stroke-width="3" paint-order="stroke" font-family="Arial,sans-serif">1</text><circle cx="50" cy="76" r="5" fill="#fff"/></svg>');
TITLE_ART.roll='rr_ball';

/* ---------- drawing ---------- */
function size(){ const w=cv.clientWidth||1, h=cv.clientHeight||1, d=Math.min(2,window.devicePixelRatio||1);
  if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){ cv.width=Math.round(w*d); cv.height=Math.round(h*d); }
  dpr=d; V={W:w,H:h,hz:h*.3,g:h*.86,half:Math.min(w*.36,h*.42),D:6}; }
const shade=(hex,k)=>{ const n=parseInt(hex.slice(1),16), f=c=>Math.max(0,Math.min(255,Math.round(k<0?c*(1+k):c+(255-c)*k))); return 'rgb('+f(n>>16)+','+f((n>>8)&255)+','+f(n&255)+')'; };
function ball(c,x,y,r,v,opt){ opt=opt||{}; const col=rrColor(v);
  c.save(); c.translate(x,y); if(opt.sx) c.scale(opt.sx,opt.sy||1); if(opt.alpha!=null) c.globalAlpha=opt.alpha;
  const g=c.createRadialGradient(-r*.35,-r*.4,r*.1,0,0,r); g.addColorStop(0,shade(col,.55)); g.addColorStop(.55,col); g.addColorStop(1,shade(col,-.25));
  c.beginPath(); c.arc(0,0,r,0,Math.PI*2); c.fillStyle=g; c.fill();
  if(v===10){ c.lineWidth=Math.max(2,r*.12); const rg=c.createLinearGradient(-r,0,r,0); ['#ef4444','#ff8a1f','#f5b800','#2fbf4f','#2f80ff','#9b5cf6'].forEach((k,i)=>rg.addColorStop(i/5,k)); c.strokeStyle=rg; c.beginPath(); c.arc(0,0,r*.92,0,Math.PI*2); c.stroke(); }
  if(opt.spin!=null){ c.save(); c.beginPath(); c.arc(0,0,r,0,Math.PI*2); c.clip(); const k=((opt.spin%2)+2)%2-1; c.strokeStyle='rgba(255,255,255,.28)'; c.lineWidth=r*.14; c.beginPath(); c.ellipse(0,k*r*1.1,r*1.05,r*.32,0,0,Math.PI*2); c.stroke(); c.restore(); }
  if(opt.ring){ c.strokeStyle='rgba(255,255,255,'+opt.ring+')'; c.lineWidth=Math.max(2,r*.16); c.beginPath(); c.arc(0,0,r*1.22,0,Math.PI*2); c.stroke(); }
  c.fillStyle='rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-r*.38,-r*.5,r*.26,r*.15,-.6,0,Math.PI*2); c.fill();
  if(r>=7){ const fs=Math.round(r*(r>=16?.78:1.05)); c.font='800 '+fs+'px "Baloo 2","Fredoka","Arial Rounded MT Bold",Arial,sans-serif'; c.textAlign='center'; c.textBaseline='middle';
    const ty=r>=16?-r*.18:r*.04; c.lineJoin='round'; c.lineWidth=Math.max(2,fs*.16); c.strokeStyle=shade(col,-.55); c.strokeText(String(v),0,ty); c.fillStyle='#fff'; c.fillText(String(v),0,ty);
    if(r>=16){ const dr=Math.max(1.6,r*.085), dots=rrDots(v); c.fillStyle='#fff'; c.strokeStyle=shade(col,-.45); c.lineWidth=Math.max(1,dr*.45);
      for(const [dx,dy] of dots){ c.beginPath(); c.arc(dx*r*.6,r*.48+dy*r*.22,dr,0,Math.PI*2); c.fill(); c.stroke(); } } }
  c.restore(); }
function shadow(c,x,y,r){ c.fillStyle='rgba(60,90,40,.22)'; c.beginPath(); c.ellipse(x,y,r*.95,r*.28,0,0,Math.PI*2); c.fill(); }
function rock(c,x,y,r){ c.save(); c.translate(x,y); c.fillStyle='rgba(60,90,40,.25)'; c.beginPath(); c.ellipse(0,0,r*1.15,r*.3,0,0,Math.PI*2); c.fill();
  const g=c.createLinearGradient(0,-r*1.3,0,0); g.addColorStop(0,'#c9c3bb'); g.addColorStop(1,'#8d857c'); c.fillStyle=g; c.strokeStyle='#6e675f'; c.lineWidth=Math.max(1.5,r*.08);
  c.beginPath(); c.moveTo(-r*1.05,0); c.bezierCurveTo(-r*1.1,-r*.7,-r*.55,-r*1.3,0,-r*1.2); c.bezierCurveTo(r*.6,-r*1.25,r*1.15,-r*.6,r*1.05,0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle='rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-r*.35,-r*.85,r*.22,r*.1,-.4,0,Math.PI*2); c.fill(); c.restore(); }
function flower(c,x,y,r,col){ c.fillStyle=col; for(let i=0;i<5;i++){ const a=i*1.2566; c.beginPath(); c.arc(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6,r*.5,0,Math.PI*2); c.fill(); } c.fillStyle='#ffd23f'; c.beginPath(); c.arc(x,y,r*.42,0,Math.PI*2); c.fill(); }
const RAIN=['#ef4444','#ff8a1f','#f5b800','#2fbf4f','#2f80ff','#9b5cf6'], FLOW=['#ff6fae','#ffffff','#ff8a1f','#9b5cf6','#ef4444','#4bb3fd'];
function arch(c,z){ const a=rrProj(V,-1.08,z), b=rrProj(V,1.08,z), s=a.s, w=b.x-a.x, h=V.half*s*1.5, cxm=(a.x+b.x)/2, top=a.y-h;
  c.save(); c.lineCap='round'; const lw=Math.max(2,V.half*s*.07);
  RAIN.forEach((k,i)=>{ c.strokeStyle=k; c.lineWidth=lw; c.beginPath(); c.ellipse(cxm,top+h*.42,w/2-i*lw*.95,h*.62-i*lw*.95,0,Math.PI,0); c.stroke(); });
  c.fillStyle='#4c9a2a'; for(const px of [a.x,b.x]){ c.fillRect(px-lw*1.1,top+h*.4,lw*2.2,a.y-(top+h*.4)); }
  for(let i=0;i<9;i++){ const t=i/8, ang=Math.PI*(1-t), fx=cxm+Math.cos(ang)*(w/2), fy=top+h*.42-Math.sin(ang)*h*.62; flower(c,fx,fy,lw*1.15,FLOW[i%FLOW.length]); }
  flower(c,a.x,a.y-lw,lw*1.6,'#ff6fae'); flower(c,b.x,b.y-lw,lw*1.6,'#ff6fae'); c.restore(); }
function scene(c,t){ const {W,H,hz}=V;
  let g=c.createLinearGradient(0,0,0,hz); g.addColorStop(0,'#8fd6ff'); g.addColorStop(1,'#e3f6ff'); c.fillStyle=g; c.fillRect(0,0,W,hz+2);
  const sr=Math.min(W,H)*.07; c.fillStyle='#ffe066'; c.beginPath(); c.arc(W*.86,hz*.32,sr,0,Math.PI*2); c.fill(); c.fillStyle='rgba(255,224,102,.35)'; c.beginPath(); c.arc(W*.86,hz*.32,sr*1.5,0,Math.PI*2); c.fill();
  c.fillStyle='#fff'; for(let i=0;i<4;i++){ const x=((i*.31+t*.008)%1.2-.1)*W, y=hz*(.2+.17*(i%3)), s=Math.min(W,H)*.045*(1+.25*(i%2)); c.beginPath(); c.arc(x,y,s,0,Math.PI*2); c.arc(x+s*1.1,y-s*.35,s*1.2,0,Math.PI*2); c.arc(x+s*2.2,y,s*.9,0,Math.PI*2); c.fill(); }
  c.fillStyle='#a8dc82'; c.beginPath(); c.ellipse(W*.2,hz+4,W*.36,hz*.22,0,Math.PI,0); c.fill(); c.fillStyle='#95d36e'; c.beginPath(); c.ellipse(W*.8,hz+4,W*.42,hz*.26,0,Math.PI,0); c.fill();
  g=c.createLinearGradient(0,hz,0,H); g.addColorStop(0,'#9ad874'); g.addColorStop(1,'#74c254'); c.fillStyle=g; c.fillRect(0,hz,W,H-hz);
  const z0=90, z1=-3.2, L=rrProj(V,-1,z0), R=rrProj(V,1,z0), l=rrProj(V,-1,z1), r=rrProj(V,1,z1);
  c.fillStyle='#fff4dc'; c.beginPath(); c.moveTo(L.x,L.y); c.lineTo(R.x,R.y); c.lineTo(r.x,r.y); c.lineTo(l.x,l.y); c.closePath(); c.fill();
  const odo=S?S.odo:0, seg=2;
  for(let k=-2;k<(z0/seg);k++){ const za=k*seg-(odo%seg), zb=za+seg; if(zb<z1) continue; const a=Math.max(za,z1);
    const p1=rrProj(V,-1,a), p2=rrProj(V,1,a), p3=rrProj(V,1.13,a), p4=rrProj(V,-1.13,a), q1=rrProj(V,-1,zb), q2=rrProj(V,1,zb), q3=rrProj(V,1.13,zb), q4=rrProj(V,-1.13,zb);
    const idx=Math.floor((odo+k*seg)/seg+1000);
    if(idx%2){ c.fillStyle='#ffeccc'; c.beginPath(); c.moveTo(p1.x,p1.y); c.lineTo(p2.x,p2.y); c.lineTo(q2.x,q2.y); c.lineTo(q1.x,q1.y); c.closePath(); c.fill(); }
    c.fillStyle=RAIN[((idx%6)+6)%6]; c.beginPath(); c.moveTo(p4.x,p4.y); c.lineTo(p1.x,p1.y); c.lineTo(q1.x,q1.y); c.lineTo(q4.x,q4.y); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(p2.x,p2.y); c.lineTo(p3.x,p3.y); c.lineTo(q3.x,q3.y); c.lineTo(q2.x,q2.y); c.closePath(); c.fill(); }
  /* flowers and bushes beside the path */
  const gap=2.6; for(let k=Math.ceil(z0/gap);k>=-1;k--){ const w=Math.floor(odo/gap)+k, z=k*gap-(odo%gap); if(z<z1) continue;
    for(const side of [-1,1]){ const hsh=Math.abs(Math.sin(w*12.9898+side*78.233)*43758.5453)%1, x=side*(1.45+hsh*1.8), p=rrProj(V,x,z), s=V.half*p.s;
      if(hsh<.35){ c.fillStyle='#5fb043'; c.beginPath(); c.arc(p.x,p.y-s*.12,s*.2,0,Math.PI*2); c.arc(p.x+s*.18,p.y-s*.08,s*.15,0,Math.PI*2); c.arc(p.x-s*.18,p.y-s*.07,s*.14,0,Math.PI*2); c.fill(); }
      else { c.strokeStyle='#4c9a2a'; c.lineWidth=Math.max(1,s*.025); c.beginPath(); c.moveTo(p.x,p.y); c.lineTo(p.x,p.y-s*.16); c.stroke(); flower(c,p.x,p.y-s*.18,s*.07,FLOW[Math.floor(hsh*60)%FLOW.length]); } } } }
function draw(t){ const c=cx; c.setTransform(dpr,0,0,dpr,0,0); scene(c,t);
  const list=S.objs.slice().sort((a,b)=>b.z-a.z); let me=false;
  const meDraw=()=>{ const r=V.half*rrSize(S.p)*(1+pulse*.28), x=V.W/2+S.px*V.half+Math.sin(wob*30)*wob*V.half*.25, y=V.g;
    shadow(c,x,y,r); ball(c,x,y-r,r,S.p,{spin:roll,sx:1+pulse*.12,sy:1-pulse*.1}); };
  for(const o of list){ if(!me&&o.z<0){ meDraw(); me=true; }
    const p=rrProj(V,o.x,o.z), s=V.half*p.s, gone=o.z<0?Math.max(0,1+o.z/.9):1; if(gone<=0) continue; c.globalAlpha=gone;
    if(o.kind==='ball'){ const r=RR_R*s, fade=(o.hit==='nudge'||(S.gate&&o.z>0)?.55:1)*gone, ring=S.L.help&&o.t&&!o.hit&&o.z<RR_FAR*.6&&o.v===S.p?.45+.35*Math.sin(t*6):0; shadow(c,p.x,p.y,r); ball(c,p.x,p.y-r,r,o.v,{alpha:fade,ring}); }
    else if(o.kind==='rock') rock(c,p.x,p.y,.2*s);
    else if(o.kind==='gate') arch(c,o.z);
    c.globalAlpha=1; }
  if(!me) meDraw();
  for(const q of parts){ c.globalAlpha=Math.max(0,Math.min(1,q.life)); if(q.kind==='ball') ball(c,q.x,q.y,q.r,q.v,{alpha:Math.max(0,Math.min(1,q.life))}); else { c.fillStyle=q.col; c.save(); c.translate(q.x,q.y); c.rotate(q.a||0); c.fillRect(-q.r,-q.r*.5,q.r*2,q.r); c.restore(); } }
  c.globalAlpha=1; }

/* ---------- little effects ---------- */
function burst(x,y,col,n,big){ for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2, sp=(big?380:220)*(.4+Math.random()*.8); parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-(big?180:80),r:(big?7:5)*(.6+Math.random()*.8),col,life:1,fade:big?.55:1.2,a:Math.random()*6,va:(Math.random()-.5)*12}); } }
function confetti(){ for(let i=0;i<70;i++) parts.push({x:Math.random()*V.W,y:-20-Math.random()*V.H*.4,vx:(Math.random()-.5)*60,vy:120+Math.random()*160,r:4+Math.random()*5,col:RAIN.concat(FLOW)[i%12],life:2.6,fade:.5,a:Math.random()*6,va:(Math.random()-.5)*8,g:20}); }
function tick(dt){ for(const q of parts){ q.x+=q.vx*dt; q.y+=q.vy*dt; q.vy+=(q.g!=null?q.g:520)*dt; q.a=(q.a||0)+(q.va||0)*dt; q.life-=q.fade*dt; } parts=parts.filter(q=>q.life>0&&q.y<V.H+40); pulse=Math.max(0,pulse-dt*3); wob=Math.max(0,wob-dt*1.6); }
function meXY(){ const r=V.half*rrSize(S.p); return [V.W/2+S.px*V.half,V.g-r,r]; }
/* ---------- the top: her numbers so far, and the star at the goal ---------- */
function hud(){ const g=S.L.goal; $('rrLine').innerHTML=Array.from({length:g},(_,i)=>{ const n=i+1; return `<i class="${n<S.p?'on':n===S.p?'cur':''}" style="--c:${rrColor(n)}">${n}</i>`; }).join('')+`<b class="rr-goal">${artImg('n_star')}</b>`;
  $('rrLv').innerHTML=Array.from({length:5},(_,i)=>`<i class="${i<prog.lv?'on':i===prog.lv?'cur':''}"></i>`).join(''); }
function events(ev){ for(const e of ev){
  if(e.type==='merge'){ pulse=1; const [x,y,r]=meXY(); burst(x,y,rrColor(e.v),16); burst(x,y-r,'#fff',6); rdFx('fx_pop'); talk(['number_'+e.v]); hud(); }
  else if(e.type==='nudge'){ rdFx('fx_drop',.35); }
  else if(e.type==='bump'){ wob=1; rdFx('fx_wrong',.5); if(e.lost){ const [x,y,r]=meXY(); parts.push({kind:'ball',x,y,r:r*.8,v:e.lost,vx:(Math.random()<.5?-1:1)*260,vy:-320,life:1.2,fade:1}); } hud(); line('say_rolloops',2); }
  else if(e.type==='miss'){ if(S.misses===2) line('say_rollsame',1); }
  else if(e.type==='gate'){ rdFx('fx_star',.6); }
  else if(e.type==='win'){ winAt=now(); confetti(); rdFx('fx_finish'); later(win,1100); } } }
/* ---------- the loop ---------- */
function loop(){ if(!on()||!S||document.hidden||(S.won&&winAt&&now()-winAt>4500)){ raf=0; return; } raf=requestAnimationFrame(loop); const t=now(), dt=Math.min(.05,Math.max(0,(t-last)/1000)); last=t;
  size(); if(!S.won) events(rrStep(S,dt)); else S.px+=(S.tx-S.px)*Math.min(1,dt*6);
  if(!S.wait||S.wait<=0) roll+=S.L.speed*dt/(rrSize(S.p)*Math.PI);
  tick(dt); draw(t/1000); }
function begin(){ run++; parts=[]; winAt=0; pulse=wob=0; S=rrNew(rrLevel(prog.lv,prog.round)); S.tx=S.px=0; roll=0; $('rrWin').classList.remove('show'); hud();
  const g=S.L.goal, goal=()=>{ if(EMBED.say_rollto) talk(['say_rollto','number_'+g],150); };
  if(!told.intro&&EMBED.say_roll){ told.intro=1; intro('say_roll',()=>later(goal,200)); } else goal();
  if(!hinted){ $('rrHint').classList.add('show'); later(()=>$('rrHint').classList.remove('show'),5000); }
  last=now(); if(raf) cancelAnimationFrame(raf); raf=requestAnimationFrame(loop); }
function win(){ const g=S.L.goal; prog=rrNext(prog); save();
  const w=$('rrWinBall'), d=Math.min(2,window.devicePixelRatio||1), px=w.clientWidth||200; w.width=w.height=Math.round(px*d); const c=w.getContext('2d'); if(c){ c.setTransform(d,0,0,d,0,0); c.clearRect(0,0,px,px); ball(c,px/2,px/2,px*.44,g,{}); }
  $('rrCheer').innerHTML=typeof girl==='function'?girl('cheer'):''; $('rrWin').classList.add('show');
  rdFx('fx_levelup'); later(()=>talk(['number_'+g,EMBED.say_rollwin?'say_rollwin':anyOf(PRAISE)],250),500); }
/* ---------- her finger ---------- */
function down(e){ if(!S||!on()) return; drag={x:e.clientX,tx:S.tx,id:e.pointerId}; try{ cv.setPointerCapture(e.pointerId); }catch(_){} if(!hinted){ hinted=true; $('rrHint').classList.remove('show'); } e.preventDefault(); }
function move(e){ if(!drag||!S||e.pointerId!==drag.id) return; S.tx=Math.max(-RR_MAXX,Math.min(RR_MAXX,drag.tx+(e.clientX-drag.x)/(V?V.half:200)*1.15)); e.preventDefault(); }
function up(e){ if(drag&&e.pointerId===drag.id) drag=null; }
function key(e){ if(!on()||!S) return; if(e.key==='ArrowLeft') S.tx=Math.max(-RR_MAXX,S.tx-.62); else if(e.key==='ArrowRight') S.tx=Math.min(RR_MAXX,S.tx+.62); }
function setup(){ if(cv) return; cv=$('rrCanvas'); cx=cv.getContext('2d'); cv.addEventListener('pointerdown',down); cv.addEventListener('pointermove',move); cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  document.addEventListener('keydown',key); $('rrNext').addEventListener('click',()=>{ if(on()) begin(); });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden){ if(raf) cancelAnimationFrame(raf); raf=0; } else if(on()&&S&&!raf){ last=now(); raf=requestAnimationFrame(loop); } }); }
function enter(id){ if(id!=='roll'){ if(raf) cancelAnimationFrame(raf); raf=0; run++; drag=null; return; } setup(); begin(); }
return { enter, get s(){ return { S, prog, parts:parts.length }; }, _win:win };
})();
