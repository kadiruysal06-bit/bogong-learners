/* ---------- Magic Mirror: neon mirror drawing that comes alive in 3D ---------- */
const MM=(()=>{
const $=i=>document.getElementById(i), TAU=Math.PI*2, COL=['#ff4fa3','#ff6a3d','#ffd23f','#6cf56a','#2ee6d6','#3fa4ff','#a45cff','#ffffff','rainbow'], BR=['neon','ribbon','stars','bubbles'], SHAPE=['flower','wave','globe','shell'];
let plain=false, list=[], cur=null, brush='neon', color=COL[6], sym=6, size=1, W=0,H=0,D=1, base=null,bg=null, sparks=[], on=false, live=false, raf=0, built=false, shape=0;
const flat=()=>$('mmFlat'), noise=n=>{ const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); };
const tint=(c,k)=>c==='rainbow'?`hsl(${(k*360)%360} 100% 62%)`:c;
/* --- one stroke, repeated and mirrored round the centre; points are in units of the board's half height --- */
let oneOnly=false;
function each(s,f){ if(oneOnly){ f((x,y)=>[x,y]); return; } for(let i=0;i<s.sym;i++){ const a=TAU*i/s.sym, c=Math.cos(a), n=Math.sin(a); f((x,y)=>[x*c-y*n,x*n+y*c]); f((x,y)=>[-x*c-y*n,-x*n+y*c]); } }
function smooth(g,p,m,X,Y,R){ let [x,y]=m(p[0],p[1]); g.moveTo(X+x*R,Y+y*R); if(p.length===2){ g.lineTo(X+x*R+.1,Y+y*R); return; }
  for(let i=2;i<p.length-2;i+=2){ const [a,b]=m(p[i],p[i+1]), [c,d]=m((p[i]+p[i+2])/2,(p[i+1]+p[i+3])/2); g.quadraticCurveTo(X+a*R,Y+b*R,X+c*R,Y+d*R); }
  [x,y]=m(p[p.length-2],p[p.length-1]); g.lineTo(X+x*R,Y+y*R); }
function glow(g,s,p,c,w,X,Y,R){ g.beginPath(); each(s,m=>smooth(g,p,m,X,Y,R)); g.strokeStyle=c; for(const [k,a] of [[7,.07],[3.6,.16],[1.9,.4],[1,1]]){ g.globalAlpha=a; g.lineWidth=w*k; g.stroke(); } g.globalAlpha=.75; g.strokeStyle='#fff'; g.lineWidth=w*.38; g.stroke(); g.globalAlpha=1; }
function walk(p,step){ const o=[]; let d=0,next=0; for(let i=2;i<p.length;i+=2){ const x=p[i-2],y=p[i-1],dx=p[i]-x,dy=p[i+1]-y,l=Math.hypot(dx,dy); if(!l) continue; while(next<=d+l){ const t=(next-d)/l; o.push([x+dx*t,y+dy*t,-dy/l,dx/l,next]); next+=step; } d+=l; } return o; }
function star4(g,x,y,r,a){ g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r); for(let i=1;i<=8;i++){ const q=a+i*Math.PI/4, k=i%2?r*.2:r; g.lineTo(x+Math.cos(q)*k,y+Math.sin(q)*k); } }
function paint(g,s,X,Y,R){
  const w=s.w*R; g.save(); g.globalCompositeOperation='lighter'; g.lineJoin=g.lineCap='round';
  const parts=[]; if(s.c==='rainbow'&&s.b!=='stars'&&s.b!=='bubbles'){ const n=16; for(let i=0;i<s.p.length-2;i+=n) parts.push([s.p.slice(i,i+n+2),tint('rainbow',s.k+i/220),i]); if(!parts.length) parts.push([s.p,tint('rainbow',s.k),0]); } else parts.push([s.p,s.c,0]);
  if(s.b==='neon') parts.forEach(([p,c])=>glow(g,s,p,c,w,X,Y,R));
  else if(s.b==='ribbon'){ const pts=walk(s.p,.012); if(pts.length<3) glow(g,s,s.p,tint(s.c,s.k),w*.7,X,Y,R);
    else for(const sg of [1,-1]){ const n=s.c==='rainbow'?12:pts.length; for(let i=0;i<pts.length-1;i+=n){ const q=[]; for(const [x,y,nx,ny,d] of pts.slice(i,i+n+1)){ const o=Math.sin(d*26)*s.w*3.4*sg*Math.min(1,d*8); q.push(x+nx*o,y+ny*o); } glow(g,s,q,tint(s.c,s.k+i/90),w*.55,X,Y,R); } } }
  else{ const pts=s.p.length===2?[[s.p[0],s.p[1],0,1,0]]:walk(s.p,s.b==='stars'?.027:.05), G={};
    pts.forEach(([x,y,nx,ny,d],i)=>{ const v=s.k*99+Math.round(d*1e3), c=s.c==='rainbow'?`hsl(${Math.round((s.k+d*.8)*12)*30%360} 100% 64%)`:s.c, o=(noise(v)-.5)*(s.b==='stars'?.13:.06)*(.6+s.w*40); (G[c]||(G[c]=[])).push([x+nx*o,y+ny*o,s.b==='stars'?(.008+noise(v+1)**3*.045)*(.6+s.w*45):(.012+noise(v+1)*.024)*(.6+s.w*45),noise(v+2)*3]); });
    for(const c in G){ g.beginPath(); each(s,m=>G[c].forEach(([x,y,r,a])=>{ const [u,v]=m(x,y), px=X+u*R, py=Y+v*R; if(s.b==='stars') star4(g,px,py,r*R,a); else{ g.moveTo(px+r*R,py); g.arc(px,py,r*R,0,TAU); } }));
      g.strokeStyle=g.fillStyle=c; if(s.b==='stars'){ g.globalAlpha=.16; g.lineWidth=R*.022; g.stroke(); g.globalAlpha=.9; g.fill(); g.globalAlpha=.5; g.fillStyle='#fff'; g.fill(); } else for(const [k,a] of [[.022,.12],[.011,.3],[.0045,1]]){ g.globalAlpha=a; g.lineWidth=R*k; g.stroke(); } } }
  g.restore();
}
function layer(w,h){ const c=document.createElement('canvas'); c.width=Math.max(1,w); c.height=Math.max(1,h); return c; }
function redraw(){ const g=base.getContext('2d'); g.clearRect(0,0,base.width,base.height); list.forEach(s=>paint(g,s,W/2,H/2,H2())); }
const H2=()=>Math.min(W,H)/2;
function fit(){ const b=$('mmBoard'); if(!b.clientWidth) return; D=Math.min(2,window.devicePixelRatio||1); W=Math.round(b.clientWidth*D); H=Math.round(b.clientHeight*D); const c=flat(); c.width=W; c.height=H; base=layer(W,H); bg=layer(W,H);
  const g=bg.getContext('2d'), R=H2(); for(let i=0;i<130;i++){ g.globalAlpha=.15+noise(i+7)*.5; g.fillStyle='#cfd6ff'; g.beginPath(); g.arc(noise(i)*W,noise(i+500)*H,(.5+noise(i+900)*1.3)*D,0,TAU); g.fill(); }
  g.globalAlpha=.16; g.strokeStyle='#b9c4ff'; g.lineWidth=D; for(let i=0;i<sym;i++){ const a=TAU*i/sym+Math.PI/2; g.beginPath(); g.moveTo(W/2,H/2); g.lineTo(W/2+Math.cos(a)*R*.94,H/2+Math.sin(a)*R*.94); g.stroke(); } for(const k of [.36,.7]){ g.beginPath(); g.arc(W/2,H/2,R*k,0,TAU); g.stroke(); }
  redraw(); if(live&&!plain) GL.fit(); }
/* --- drawing --- */
const at=e=>{ const r=$('mmBoard').getBoundingClientRect(), R=Math.min(r.width,r.height)/2; return [(e.clientX-r.left-r.width/2)/R,(e.clientY-r.top-r.height/2)/R]; };
const fresh=(x,y,k,id)=>({b:brush,c:color,sym,w:[.0065,.0125,.022][size],k,id,p:[x,y]});
function down(e){ if(live||(cur&&e.pointerId!==cur.pid)) return; e.preventDefault(); try{ flat().setPointerCapture(e.pointerId); }catch(_){} const [x,y]=at(e); cur=fresh(x,y,Math.random(),Date.now()); cur.pid=e.pointerId; spark(x,y); }
function move(e){ if(!cur||e.pointerId!==cur.pid) return; e.preventDefault(); for(const v of (e.getCoalescedEvents&&e.getCoalescedEvents().length?e.getCoalescedEvents():[e])){ const [x,y]=at(v), p=cur.p; if(Math.hypot(x-p[p.length-2],y-p[p.length-1])<.007) continue; p.push(x,y); if(Math.random()<.35) spark(x,y); }
  if(cur.p.length>520){ const o=cur; commit(); cur=fresh(o.p[o.p.length-2],o.p[o.p.length-1],o.k,o.id); cur.pid=o.pid; } }
function commit(){ const s=cur; cur=null; list.push(s); paint(base.getContext('2d'),s,W/2,H/2,H2()); }
function upp(e){ if(cur&&(!e||e.pointerId===cur.pid)) commit(); }
function spark(x,y){ if(sparks.length>70) return; sparks.push({x,y,u:(Math.random()-.5)*.012,v:(Math.random()-.5)*.012,t:1,c:tint(color,Math.random()),sym}); }
function undo(){ upp(); if(!list.length) return; const id=list[list.length-1].id; list=list.filter(s=>s.id!==id); redraw(); rdFx('fx_pop',.6); }
function clear(){ cur=null; list=[]; redraw(); rdFx('fx_page',.8); }
function sample(){ const add=(b,c,f,n,w)=>{ const p=[]; for(let i=0;i<=n;i++) p.push(...f(i/n)); list.push({b,c,sym:6,w:w||.011,k:.3,id:'s',p}); };
  add('neon','#ff4fa3',t=>[.16*Math.sin(t*3.1),.1+t*.2],14); add('ribbon','#a45cff',t=>[.34*Math.sin(t*2.4),.42+.34*t],40); add('stars','#2ee6d6',t=>[.02+.04*t,.38+.4*t],20); add('neon','#3fa4ff',t=>[.3*Math.sin(t*3.14),.88-.1*Math.cos(t*3.14)],20); sym=6; }
function frame(now){ raf=0; if(!on) return; raf=requestAnimationFrame(frame); if(live&&!plain){ GL.draw(now); return; } if(!base) return;
  const g=flat().getContext('2d'), R=H2(); g.clearRect(0,0,W,H); g.drawImage(bg,0,0); g.globalCompositeOperation='lighter'; g.drawImage(base,0,0); if(cur) paint(g,cur,W/2,H/2,R);
  sparks=sparks.filter(s=>(s.t-=.028)>0); for(const s of sparks){ s.x+=s.u; s.y+=s.v; g.globalAlpha=s.t; g.fillStyle=s.c; g.beginPath(); each(s,m=>{ const [x,y]=m(s.x,s.y); star4(g,W/2+x*R,H/2+y*R,R*.022*s.t,s.t*4); }); g.fill(); } g.globalAlpha=1; g.globalCompositeOperation='source-over'; }
/* --- the 3D view: the drawing becomes a glowing cloth that bends, turns and shines --- */
const GL=(()=>{ let g=null,c=null,P=null,Q=null,buf,idx,nI,pb,tex,L={},M={},t0=0,mix=[1,0,0,0],yaw=0,vy=.35,tilt=0,want=1.0,zoom=1,drag=null,span=1,last=0,burst=0;
  const VS=`attribute vec2 a;uniform vec4 m;uniform vec4 v;uniform vec4 k;uniform float n;varying vec2 u;varying float r;varying float e;
  void main(){float R=a.x,A=a.y,T=k.x,I=k.y;u=vec2(cos(A),sin(A))*R*.5+.5;r=R;
   float br=1.+.05*sin(T*1.4);
   vec3 p0=vec3(cos(A)*R,sin(A)*R,.72-1.0*R*R+.07*sin(n*A)*R*R+.05*sin(T*1.7+R*4.));
   vec3 p1=vec3(cos(A)*R*1.06,sin(A)*R*1.06,.17*sin(R*9.-T*2.6)*(.35+R));
   float f=R*2.75;vec3 p2=vec3(sin(f)*cos(A),sin(f)*sin(A),cos(f))*.86*br;
   float q=.32+.72*R;vec3 p3=vec3(cos(A+R*1.3*sin(T*.5))*q*R*1.25,sin(A+R*1.3*sin(T*.5))*q*R*1.25,-.75+1.45*pow(R,1.6)+.06*sin(n*A+T*2.));
   vec3 p=p0*m.x+p1*m.y+p2*m.z+p3*m.w;p.z-=k.z*(.12+.5*R);p=mix(vec3(cos(A)*R,sin(A)*R,0.),p,I);
   float s=sin(v.x),c=cos(v.x);p=vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);s=sin(v.y);c=cos(v.y);p=vec3(p.x,p.y*c+p.z*s,-p.y*s+p.z*c);
   e=p.z;float w=3.4-p.z;gl_Position=vec4(p.xy*v.zw*3.4,0.,w);}`,
  FS=`precision highp float;uniform sampler2D s;uniform vec4 k;uniform float o;varying vec2 u;varying float r;varying float e;void main(){vec3 c=texture2D(s,u).rgb;float b=.8+1.1*pow(max(0.,sin(r*5.-k.x*2.2)),8.);gl_FragColor=vec4(c*o*mix(1.,b*(.75+.35*e),k.y)*smoothstep(1.,.97,r),1.);}`,
  PV=`attribute vec4 a;uniform vec4 v;uniform vec4 k;uniform float d;varying float o;varying float h;void main(){float T=k.x*(.06+.1*a.w)+a.z,f=fract(T);float R=a.x*(1.+k.w*1.5);vec3 p=vec3(cos(a.y+k.x*.15)*R,sin(a.y+k.x*.15)*R,-.9+f*2.1);o=sin(f*3.1416)*k.y*(.5+.5*sin(k.x*5.+a.y*9.));h=a.w;float s=sin(v.x),c=cos(v.x);p=vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);s=sin(v.y);c=cos(v.y);p=vec3(p.x,p.y*c+p.z*s,-p.y*s+p.z*c);float w=3.4-p.z;gl_Position=vec4(p.xy*v.zw*3.4,0.,w);gl_PointSize=d*(1.+a.w*2.)*3.4/w;}`,
  PF=`precision highp float;varying float o;varying float h;void main(){vec2 p=gl_PointCoord*2.-1.;float a=max(0.,1.-length(p));a=a*a+.6*max(0.,1.-abs(p.x)*9.)*max(0.,1.-abs(p.y))+.6*max(0.,1.-abs(p.y)*9.)*max(0.,1.-abs(p.x));vec3 c=h<.33?vec3(1.,.5,.85):h<.66?vec3(.4,.9,1.):vec3(1.,.9,.55);gl_FragColor=vec4(c*a*o,1.);}`;
  const prog=(v,f)=>{ const p=g.createProgram(); for(const [t,s] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){ const x=g.createShader(t); g.shaderSource(x,s); g.compileShader(x); if(!g.getShaderParameter(x,g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(p,x); } g.linkProgram(p); if(!g.getProgramParameter(p,g.LINK_STATUS)) throw new Error('link'); return p; };
  function init(){ if(g&&!g.isContextLost()) return true; c=$('mmGl'); g=c.getContext('webgl',{alpha:false,antialias:true}); if(!g) return false; try{
      P=prog(VS,FS); Q=prog(PV,PF); ['m','v','k','n','s','o'].forEach(x=>L[x]=g.getUniformLocation(P,x)); ['v','k','d'].forEach(x=>M[x]=g.getUniformLocation(Q,x));
      const nr=56,na=120,v=[],ix=[]; for(let i=0;i<=nr;i++) for(let j=0;j<=na;j++) v.push(i/nr,TAU*j/na); for(let i=0;i<nr;i++) for(let j=0;j<na;j++){ const q=i*(na+1)+j; ix.push(q,q+1,q+na+1,q+1,q+na+2,q+na+1); }
      buf=g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER,buf); g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW); idx=g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,idx); g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),g.STATIC_DRAW); nI=ix.length;
      const q=[]; for(let i=0;i<190;i++) q.push(Math.sqrt(noise(i))*1.15,noise(i+300)*TAU,noise(i+600),noise(i+900)); pb=g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER,pb); g.bufferData(g.ARRAY_BUFFER,new Float32Array(q),g.STATIC_DRAW); tex=g.createTexture(); }catch(e){ console.error('mirror',e); g=null; return false; } return true; }
  function skin(){ span=.5; for(const s of list) for(let i=0;i<s.p.length;i+=2) span=Math.max(span,Math.hypot(s.p[i],s.p[i+1])+s.w*4+.03); span=Math.min(span,2.6); const S=1024, x=layer(S,S), q=x.getContext('2d'); q.fillStyle='#000'; q.fillRect(0,0,S,S); list.forEach(s=>paint(q,s,S/2,S/2,S/2/span));
    g.bindTexture(g.TEXTURE_2D,tex); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true); g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,x); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE); }
  function sz(){ c.width=W; c.height=H; }
  return { start(){ if(!init()) return false; sz(); skin(); t0=0; yaw=0; vy=.35; tilt=0; want=1.0; burst=1; mix=SHAPE.map((_,i)=>i===shape?1:0); return true; }, fit(){ if(g) sz(); }, pop(){ burst=1; vy=1.6; want=[1.0,.95,.75,.95][shape]; },
    down(e){ drag={x:e.clientX,y:e.clientY,id:e.pointerId}; try{ c.setPointerCapture(e.pointerId); }catch(_){} }, move(e){ if(!drag||drag.id!==e.pointerId) return; const dx=(e.clientX-drag.x)/140, dy=(e.clientY-drag.y)/180; yaw+=dx; vy=Math.max(-5,Math.min(5,dx*30)); want=Math.max(-.2,Math.min(1.75,want-dy)); tilt=want; drag.x=e.clientX; drag.y=e.clientY; }, up(){ drag=null; },
    draw(now){ if(!g||g.isContextLost()){ stop(); return; } const T=now/1000; if(!t0){ t0=last=T; } const dt=Math.min(.05,T-last); last=T; const a=Math.min(1,(T-t0)/1.5), I=a*a*(3-2*a); if(!drag){ yaw+=vy*dt*I; const calm=vy<0?-.35:.35; vy+=(calm-vy)*Math.min(1,dt*1.1); } tilt+=(want-tilt)*Math.min(1,dt*2.4); burst*=Math.exp(-dt*1.6); mix=mix.map((m,i)=>m+((i===shape?1:0)-m)*Math.min(1,dt*3.2));
      const R=H2(), k=span*(1-I)+Math.min(.87,Math.min(W,H*1.15)/Math.min(W,H)*.86)*I, sx=k*R/(W/2)/1, sy=k*R/(H/2); g.viewport(0,0,W,H); g.clearColor(.055,.06,.2,1); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE,g.ONE); g.disable(g.DEPTH_TEST);
      g.useProgram(P); g.disableVertexAttribArray(1); g.bindBuffer(g.ARRAY_BUFFER,buf); g.enableVertexAttribArray(g.getAttribLocation(P,'a')); g.vertexAttribPointer(g.getAttribLocation(P,'a'),2,g.FLOAT,false,0,0); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,idx); g.bindTexture(g.TEXTURE_2D,tex); g.uniform1i(L.s,0); g.uniform4fv(L.m,mix); g.uniform4f(L.v,yaw,tilt*I,sx,sy); g.uniform1f(L.n,list.length?list[list.length-1].sym:6);
      for(let i=0;i<7;i++){ g.uniform4f(L.k,T-t0,I,i*.055,0); g.uniform1f(L.o,i?.16*I*(1-i/8):1.05+burst*.5); g.drawElements(g.TRIANGLES,nI,g.UNSIGNED_SHORT,0); }
      g.useProgram(Q); const l=g.getAttribLocation(Q,'a'); g.bindBuffer(g.ARRAY_BUFFER,pb); g.enableVertexAttribArray(l); g.vertexAttribPointer(l,4,g.FLOAT,false,0,0); g.uniform4f(M.v,yaw*.6,tilt*I,sx,sy); g.uniform4f(M.k,T-t0+3,I,0,burst); g.uniform1f(M.d,R*.022); g.drawArrays(g.POINTS,0,190); } };
})();
function magic(){ upp(); if(!list.length){ sample(); marks(); fit(); } const ok=GL.start(); live=true; $('mm').classList.add('live'); $('mm').classList.toggle('plain',!ok); plain=!ok; rdFx('fx_levelup',.9); }
function stop(){ live=false; $('mm').classList.remove('live','plain'); requestAnimationFrame(fit); }
/* --- buttons --- */
const SVG={flower:'<svg viewBox="0 0 60 60"><g fill="none" stroke="#ff7ad0" stroke-width="3"><ellipse cx="30" cy="38" rx="24" ry="9"/><path d="M6 38Q30-6 54 38M18 45Q30-2 42 45"/></g></svg>',wave:'<svg viewBox="0 0 60 60"><g fill="none" stroke="#4fe3ff" stroke-width="3.4" stroke-linecap="round"><path d="M7 22q8-10 15 0t15 0 15 0M7 33q8-10 15 0t15 0 15 0M7 44q8-10 15 0t15 0 15 0"/></g></svg>',globe:'<svg viewBox="0 0 60 60"><g fill="none" stroke="#8dff8a" stroke-width="3"><circle cx="30" cy="30" r="21"/><ellipse cx="30" cy="30" rx="9" ry="21"/><path d="M9 30h42M13 19h34M13 41h34"/></g></svg>',shell:'<svg viewBox="0 0 60 60"><g fill="none" stroke="#ffd23f" stroke-width="3" stroke-linejoin="round"><path d="M30 52C12 44 8 26 8 14q22 8 22 38 0-30 22-38c0 12-4 30-22 38M20 11q10-6 20 0"/></g></svg>',undo:'<svg viewBox="0 0 60 60"><path d="M24 14 10 27l14 13M12 27h22q15 0 15 13 0 9-9 12" fill="none" stroke="#8b5cf6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>',wand:'<svg viewBox="0 0 60 60"><path d="M10 52 36 25" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M42 5l3.500 10 10 3.500-10 3.500-3.500 10-3.500-10-10-3.500 10-3.500zM14 10l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/></svg>'};
const btn=(cls,html,label,f)=>{ const b=document.createElement('button'); b.className='mm-b '+cls; b.innerHTML=html; b.setAttribute('aria-label',label); b.onclick=f; return b; };
function build(){ built=true; const l=$('mmL'), r=$('mmR'), c=$('mmCols');
  BR.forEach(b=>{ const x=btn('dark only2','<canvas width="120" height="120"></canvas>',b,()=>{ brush=b; marks(); rdFx('fx_click'); }); x.dataset.b=b; l.appendChild(x); });
  const s=btn('only2','','brush size',()=>{ size=(size+1)%3; marks(); rdFx('fx_click'); }); s.id='mmSize'; l.appendChild(s);
  const y=btn('only2','','mirrors',()=>{ upp(); sym=sym===6?8:sym===8?12:sym===12?4:6; marks(); fit(); rdFx('fx_click'); }); y.id='mmSym'; l.appendChild(y);
  SHAPE.forEach((n,i)=>{ const x=btn('dark only3',SVG[n],n,()=>{ shape=i; marks(); GL.pop(); rdFx('fx_star',.7); }); x.dataset.s=i; l.appendChild(x); });
  r.appendChild(btn('only2',SVG.undo,'undo',undo)); r.appendChild(btn('only2',artImg('ui_bin'),'clear',clear)); const go3=btn('mm-go only2',SVG.wand+'<span>Magic!</span>','Magic',magic); r.appendChild(go3);
  r.appendChild(btn('only3',artImg('ui_brush'),'draw',()=>{ stop(); rdFx('fx_click'); }));
  COL.forEach(k=>{ const b=document.createElement('button'); b.className='mm-c'; b.dataset.c=k; b.setAttribute('aria-label',k==='rainbow'?k:'colour'); b.style.background=k==='rainbow'?'conic-gradient(#ff4f4f,#ffd23f,#6cf56a,#2ee6d6,#3fa4ff,#a45cff,#ff4fa3,#ff4f4f)':k; b.onclick=()=>{ color=k; marks(); rdFx('fx_splash',.7); }; c.appendChild(b); });
  const f=flat(); f.addEventListener('pointerdown',down); f.addEventListener('pointermove',move); f.addEventListener('pointerup',upp); f.addEventListener('pointercancel',upp);
  const q=$('mmGl'); q.addEventListener('pointerdown',GL.down); q.addEventListener('pointermove',GL.move); q.addEventListener('pointerup',GL.up); q.addEventListener('pointercancel',GL.up);
  window.addEventListener('resize',()=>{ if(on) fit(); }); }
function marks(){ document.querySelectorAll('#mmL [data-b]').forEach(x=>{ x.classList.toggle('on',x.dataset.b===brush); const g=x.firstChild.getContext('2d'); g.clearRect(0,0,120,120); const p=[]; for(let i=0;i<=24;i++) p.push(-.72+i*.06,.32*Math.sin(i*.26)); const one={b:x.dataset.b,c:color,sym:1,w:.05,k:.2,p}; g.save(); g.beginPath(); g.rect(0,0,120,120); g.clip(); paintOne(g,one); g.restore(); });
  document.querySelectorAll('#mmL [data-s]').forEach(x=>x.classList.toggle('on',+x.dataset.s===shape)); document.querySelectorAll('.mm-c').forEach(x=>x.classList.toggle('on',x.dataset.c===color));
  $('mmSize').innerHTML=`<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="${[6,11,17][size]}" fill="#8b5cf6"/></svg>`;
  let s=''; for(let i=0;i<sym;i++) s+=`<ellipse cx="30" cy="15" rx="${sym>8?3.6:sym>6?5:6.500}" ry="11" fill="${['#ff4fa3','#8b5cf6'][i%2]}" transform="rotate(${360*i/sym} 30 30)"/>`; $('mmSym').innerHTML=`<svg viewBox="0 0 60 60">${s}<circle cx="30" cy="30" r="4.500" fill="#ffd23f"/></svg>`; }
function paintOne(g,s){ oneOnly=true; try{ paint(g,s,60,60,60); }finally{ oneOnly=false; } }
return { enter(id){ if(id!=='magic'){ if(on){ upp(); on=false; live=false; $('mm').classList.remove('live','plain'); cancelAnimationFrame(raf); raf=0; } return; } if(!built) build(); on=true; marks(); setTimeout(()=>{ fit(); if(on&&!raf) raf=requestAnimationFrame(frame); },60); },
  get state(){ return {n:list.length,live,shape,sym,brush,color}; }, magic, stop };
})();
