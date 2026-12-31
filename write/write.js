Object.assign(PARENT,{write:'coloring'}); Object.assign(TITLES,{write:'✏️ Write ABC'}); TITLE_ART.write='pic_pen';
const WR=(()=>{
const $=i=>document.getElementById(i), NS='http://www.w3.org/2000/svg', KEY='ll_write_v1', INK=['#ef4444','#f97316','#22a55b','#1f8fe0','#8b5cf6','#ec4899'];
let S={at:0,stars:{},ink:3}; try{ const o=JSON.parse(localStorage.getItem(KEY)); if(o){ if(Number.isInteger(o.at)) S.at=Math.max(0,Math.min(25,o.at)); if(Number.isInteger(o.ink)) S.ink=Math.max(0,Math.min(5,o.ink)); for(const d of LETTERS) if(o.stars&&o.stars[d.L]>0) S.stars[d.L]=Math.min(3,o.stars[d.L]|0); } }catch(e){}
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }, on=()=>current==='write', cur=()=>LETTERS[S.at];
let G=[], n=0, at=0, pen=null, ink=null, off=0, done=false, run=0, idle=0, demo=null, told=false;
const E=(t,a,p)=>{ const e=document.createElementNS(NS,t); for(const k in a) e.setAttribute(k,a[k]); if(p) p.appendChild(e); return e; };
function build(){ stopDemo(); run++; const s=$('wrBoard'), L=cur().L, u=WR_UP[L], l=WR_LOW[L.toLowerCase()], gap=34, W=u[0]+gap+l[0], x0=(236-W)/2, lv=S.stars[L]||0; s.innerHTML=''; G=[]; n=0; at=0; pen=null; ink=null; done=false; idle=performance.now();
  for(const [y,c] of [[0,'top'],[50,'mid'],[100,'base'],[145,'low']]) E('line',{x1:4,x2:232,y1:y,y2:y,class:'ln '+c},s);
  const under=E('g',{class:'under lv'+Math.min(2,lv)},s), mine=E('g',{id:'wrMine'},s), top=E('g',{},s);
  [[u,x0,0],[l,x0+u[0]+gap,1]].forEach(([d,dx,low])=>d.slice(1).forEach((p,i)=>{ const dot=!p.startsWith('M'); let pts, len=0, path=p; if(dot){ const [x,y]=p.split(',').map(Number); pts=[[x+dx,y]]; path=`M${x} ${y}h.01`; }
    const tr=`translate(${dx} 0)`, band=E('path',{d:path,transform:tr,class:'band'},under); E('path',{d:path,transform:tr,class:'dash'},under); const fill=E('path',{d:path,transform:tr,class:'fill',stroke:INK[S.ink]},mine);
    if(!dot){ len=band.getTotalLength(); const k=Math.max(2,Math.round(len/2.5)); pts=Array.from({length:k+1},(_,j)=>{ const q=band.getPointAtLength(len*j/k); return [q.x+dx,q.y]; }); } fill.style.display='none';
    G.push({dot,pts,len,fill,low,i}); }));
  under.querySelectorAll('.band').forEach(b=>under.prepend(b)); E('g',{id:'wrInk'},s); E('g',{id:'wrTop'},s); guide(); panel(); }
/* the green dot: where to start, and a small arrow that shows the way */
function guide(){ const g=$('wrTop'); g.innerHTML=''; const s=G[n]; if(!s||done) return; const p=s.pts[at], q=s.pts[Math.min(s.pts.length-1,at+6)]; E('circle',{cx:p[0],cy:p[1],r:8.5,class:'start'},g); if(!s.dot){ const a=Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI; E('path',{d:'M-4 -4.200L5.500 0L-4 4.200L-1.800 0z',transform:`translate(${p[0]} ${p[1]}) rotate(${a})`,class:'arr'},g); } }
const upTo=(s,i)=>{ s.fill.style.display=s.dot||i>0?'':'none'; if(!s.dot) s.fill.setAttribute('stroke-dasharray',`${s.len*i/(s.pts.length-1)} ${s.len+20}`); };
function where(e){ const m=$('wrBoard').getScreenCTM(); return [(e.clientX-m.e)/m.a,(e.clientY-m.f)/m.d,m.a]; }
const tol=k=>Math.max(11,Math.min(17,26/k));
function down(e){ if(pen!==null||done||!on()) return; e.preventDefault(); stopDemo(); idle=performance.now(); const [x,y,k]=where(e), s=G[n]; if(!s) return; const p=s.pts[at]; if(Math.hypot(p[0]-x,p[1]-y)>tol(k)*1.75){ const c=$('wrTop').firstChild; if(c){ c.classList.remove('look'); void c.getBoundingClientRect(); c.classList.add('look'); } return; }
  pen=e.pointerId; try{ $('wrBoard').setPointerCapture(pen); }catch(z){} off=0; ink=E('path',{class:'ink',stroke:INK[S.ink],d:`M${x} ${y}`},$('wrInk')); ink.p=[x,y]; $('wrTop').classList.add('hide'); if(s.dot){ upTo(s,0); pen=null; finish(); } }
function move(e){ if(e.pointerId!==pen) return; e.preventDefault(); idle=performance.now(); const s=G[n], l=e.getCoalescedEvents?e.getCoalescedEvents():[]; for(const v of l.length?l:[e]){ const [x,y,k]=where(v), [a,b]=ink.p, d=Math.hypot(x-a,y-b); if(d<.6) continue; ink.setAttribute('d',ink.getAttribute('d')+`L${x.toFixed(1)} ${y.toFixed(1)}`); ink.p=[x,y];
    const m=Math.max(1,Math.ceil(d/2.5)); for(let j=1;j<=m;j++){ const px=a+(x-a)*j/m, py=b+(y-b)*j/m; at=wrFollow(s.pts,at,px,py,tol(k)); if(at>=s.pts.length-3){ at=s.pts.length-1; pen=null; finish(); return; } off=Math.hypot(s.pts[at][0]-px,s.pts[at][1]-py); } ink.classList.toggle('far',off>tol(k)*2); } }
function lift(e){ if(e.pointerId!==pen) return; pen=null; upTo(G[n],at); fade(); $('wrTop').classList.remove('hide'); guide(); }
function fade(){ const i=ink; ink=null; if(i){ i.classList.add('gone'); setTimeout(()=>i.remove(),350); } }
/* a line is finished: the ink turns into a neat line */
function finish(){ const s=G[n]; upTo(s,s.pts.length-1); s.fill.classList.add('neat'); fade(); $('wrTop').classList.remove('hide'); n++; at=0; const nx=G[n]; if(!nx) return win(); rdFx('fx_pop',.45); if(nx.low&&!s.low){ const L=cur().L.toLowerCase(); talk(['letter_'+L]); } guide(); }
function win(){ done=true; guide(); const d=cur(), r=run; S.stars[d.L]=Math.min(3,(S.stars[d.L]||0)+1); save(); celebrate(S.stars[d.L]===3?'star':''); $('wrMine').classList.add('win'); panel(); rdLater(()=>{ if(r!==run||!on()) return; talk(['letter_'+d.L.toLowerCase(),wordClip(d.word)],200); $('wrPic').classList.add('show'); $('wrNext').classList.add('go'); },950); }
function panel(){ const d=cur(); $('wrPic').innerHTML=`<img src="${d.img}" alt="${d.word}">`; $('wrPic').classList.toggle('show',done); $('wrNext').classList.remove('go'); $('wrStars').innerHTML=[1,2,3].map(i=>`<i class="${(S.stars[d.L]||0)>=i?'on':''}">${artImg('n_star')}</i>`).join('');
  $('wrInks').innerHTML=INK.map((c,i)=>`<button data-i="${i}" class="${i===S.ink?'on':''}" style="background:${c}" aria-label="colour ${i+1}"></button>`).join(''); $('wrStrip').innerHTML=LETTERS.map((x,i)=>`<button data-i="${i}" class="${i===S.at?'on':''} s${S.stars[x.L]||0}">${x.L}${x.L.toLowerCase()}</button>`).join(''); const b=$('wrStrip').children[S.at]; $('wrStrip').scrollLeft=b.offsetLeft-$('wrStrip').clientWidth/2+b.offsetWidth/2; }
/* "Show me": a hand writes the letter */
function stopDemo(){ if(demo){ cancelAnimationFrame(demo.raf); demo.g.remove(); demo=null; const g=$('wrTop'); if(g) g.classList.remove('hide'); } }
function show(all){ if(done&&!all) return; if(all&&(done||n||at)) build(); stopDemo(); const list=all?G:[G[n]], me=demo={g:E('g',{class:'demo'},$('wrBoard'))}, hand=E('image',{href:art('ui_hand'),width:34,height:34}), paths=[]; let i=0, t0=0; $('wrTop').classList.add('hide');
  const step=t=>{ if(demo!==me||!on()) return; if(!t0){ t0=t; const s=list[i]; paths.push(E('path',{class:'dline',stroke:INK[S.ink],d:''},me.g)); me.g.appendChild(hand); me.s=s; } const s=me.s, f=Math.min(1,(t-t0)/Math.max(500,s.len*11)), j=Math.round(f*(s.pts.length-1)), p=s.pts[j]; paths[i].setAttribute('d','M'+s.pts.slice(0,j+1).map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L')+(j?'':'h.01')); hand.setAttribute('x',p[0]-9); hand.setAttribute('y',p[1]-3);
    if(f>=1&&t-t0>Math.max(500,s.len*11)+260){ i++; t0=0; if(i>=list.length){ setTimeout(()=>{ if(demo===me){ stopDemo(); guide(); idle=performance.now(); } },500); return; } } me.raf=requestAnimationFrame(step); }; me.raf=requestAnimationFrame(step); }
function say(){ const d=cur(); talk(['letter_'+d.L.toLowerCase(),wordClip(d.word)],220); }
function pick(i){ S.at=(i+26)%26; save(); build(); say(); }
let tick=0; function enter(id){ clearInterval(tick); if(id!=='write'){ stopDemo(); pen=null; return; } build(); if(EMBED.say_trace&&!told) talk(['letter_'+cur().L.toLowerCase(),'say_trace'],250); else say(); if(!told){ told=true; rdLater(()=>{ if(on()&&!n&&!at&&pen===null) show(true); },1500); }
  tick=setInterval(()=>{ if(!on()) return clearInterval(tick); if(!done&&pen===null&&!demo&&performance.now()-idle>9000){ idle=performance.now(); show(false); } },1000); }
const b=$('wrBoard'); b.addEventListener('pointerdown',down); b.addEventListener('pointermove',move); ['pointerup','pointercancel','lostpointercapture'].forEach(k=>b.addEventListener(k,lift)); b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
$('wrSay').onclick=say; $('wrShow').onclick=()=>show(true); $('wrAgain').onclick=()=>build(); $('wrPrev').onclick=()=>pick(S.at-1); $('wrNext').onclick=()=>pick(S.at+1); $('wrInks').onclick=e=>{ const i=e.target.dataset.i; if(i==null) return; S.ink=+i; save(); document.querySelectorAll('#wrMine .fill').forEach(p=>p.setAttribute('stroke',INK[S.ink])); panel(); }; $('wrStrip').onclick=e=>{ const i=e.target.dataset.i; if(i!=null) pick(+i); };
return { enter, get s(){ return { n, at, done, G, S, demo:!!demo }; } };
})();
