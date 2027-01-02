const CN=(()=>{
const $=i=>document.getElementById(i), KEY='ll_count_v1', COL=['#ef6350','#f08a24','#d99a06','#16a394','#2f8fd8','#8b5cf6','#dd4f90'], ROW=['#ef6350','#f08a24','#e0a90c','#5faa3c','#16a394','#2f9fd8','#4a74e0','#8b5cf6','#c556ae','#ec5f8f'];
let S=cnLoad(null); try{ S=cnLoad(localStorage.getItem(KEY)); }catch(e){} const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} };
let tab=20, n=1, got=0, over=false, last=0, run=0, idle=null; const col=k=>COL[(k-1)%COL.length], later=(f,ms)=>{ const r=run; setTimeout(()=>{ if(r===run) f(); },ms); };
/* ---- the two boards ---- */
function board(){ $('cnT20').classList.toggle('on',tab===20); $('cnT100').classList.toggle('on',tab===100); tab===20?friends():hidden(); }
function friends(){ $('cnBox').innerHTML=`<div class="cn-grid">${CN_PETS.map((p,i)=>`<button class="cn-t ${S.won.includes(i+1)?'won':''}" data-n="${i+1}" style="--c:${col(i+1)}"><b>${i+1}</b>${artImg(p)}${S.won.includes(i+1)?artImg('n_star','st'):''}</button>`).join('')}</div>`; $('cnBox').querySelectorAll('button').forEach(b=>b.onclick=()=>{ n=+b.dataset.n; go('numbers-play'); }); }
function hidden(){ const up=cnNextUp(S.open); let h=''; for(let k=1;k<=100;k++) h+=`<button data-n="${k}" class="${S.open.includes(k)?'open':''} ${k===up?'up':''}" style="--c:${ROW[Math.floor((k-1)/10)]}" aria-label="${k}"><span>${k}</span></button>`;
  $('cnBox').innerHTML=`<div class="cn-pic ${up?'':'full'}" style="background-image:url(${art(CN_PICS[S.pic])})">${h}<button class="cn-more" aria-label="Next picture">${artImg('ui_play')}</button></div>`; const p=$('cnBox').firstChild;
  p.querySelector('.cn-more').onclick=()=>{ S.open=[]; S.pic=(S.pic+1)%CN_PICS.length; save(); run++; hidden(); };
  p.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{ const k=+b.dataset.n; playSound('number_'+k,String(k)); if(S.open.includes(k)){ b.classList.remove('hey'); void b.offsetWidth; b.classList.add('hey'); return; }
    S.open.push(k); save(); b.classList.remove('up'); b.classList.add('open'); const u=cnNextUp(S.open); p.querySelectorAll('.up').forEach(x=>x.classList.remove('up')); if(u) p.querySelector(`[data-n="${u}"]`).classList.add('up');
    const a=Math.floor((k-1)/10)*10; if([...Array(10)].every((_,i)=>S.open.includes(a+i+1))){ rdFx(u?'fx_star':'fx_finish',.5); [...p.querySelectorAll('[data-n]')].slice(a,a+10).forEach((x,i)=>{ x.style.setProperty('--d',i*50+'ms'); x.classList.add('row'); }); } else rdFx('fx_pop',.35);
    if(!u) later(()=>{ burst(p,16); talk(['say_newfriend']); p.classList.add('full'); },1100); }); }
/* ---- one number: every touch brings one friend ---- */
function burst(el,m){ for(let i=0;i<m;i++){ const s=document.createElement('i'), a=Math.PI*2*i/m, d=90+Math.random()*130; s.className='cn-burst'; s.innerHTML=artImg('n_star'); s.style.setProperty('--x',Math.cos(a)*d+'px'); s.style.setProperty('--y',Math.sin(a)*d+'px'); el.appendChild(s); setTimeout(()=>s.remove(),1100); } }
function hint(ms){ clearTimeout(idle); $('cnField').querySelectorAll('.cn-hand').forEach(x=>x.remove()); if(over) return; const r=run; idle=setTimeout(()=>{ const s=$('cnField').querySelectorAll('.cn-spot')[got]; if(r===run&&s&&!over) s.insertAdjacentHTML('beforeend',artImg('ui_hand','cn-hand')); },ms); }
function size(){ const f=$('cnField'), R=cnRows(n), w=f.clientWidth-16, h=f.clientHeight-16-(n>10?22:0); if(w>0) f.style.setProperty('--s',Math.floor(Math.max(34,Math.min(w/Math.max(...R),h/R.length,230)))+'px'); }
function play(){ run++; got=0; over=false; last=0; $('cnPlay').classList.remove('done'); $('cnNum').innerHTML=`<b style="color:${col(n)}">${n}</b>`; $('cnGirl').innerHTML=girl('wave');
  $('cnField').innerHTML=cnRows(n).map((c,r)=>`<div class="cn-row ${r===2?'gap':''}">${'<span class="cn-spot"></span>'.repeat(c)}</div>`).join(''); size(); hint(300); playSound('number_'+n,String(n)); }
function touch(e){ const spots=[...$('cnField').querySelectorAll('.cn-spot')];
  if(over){ const s=e.target.closest('.cn-spot'), i=spots.indexOf(s); if(i>=0){ playSound('number_'+(i+1),String(i+1)); const a=s.querySelector('.pet'); a.classList.remove('in','hop'); void a.offsetWidth; a.classList.add('hop'); } return; }
  const t=performance.now(); if(t-last<430||got>=n) return; last=t; const s=spots[got++]; hint(3500);
  s.innerHTML=`${artImg(CN_PETS[n-1],'pet in')}<em style="background:${col(n)}">${got}</em>`; rdFx('fx_pop',.4); playSound('number_'+got,String(got)); if(got===n){ over=true; clearTimeout(idle); later(finish,950); } }
function finish(){ const first=!S.won.includes(n); if(first){ S.won.push(n); save(); } $('cnPlay').classList.add('done'); $('cnGirl').innerHTML=girl(n%2?'cheer':'clap'); burst($('cnNum'),12);
  $('cnField').querySelectorAll('.pet').forEach((p,i)=>{ p.classList.remove('in'); p.style.setProperty('--d',i*70+'ms'); p.classList.add('dance'); });
  const all=first&&S.won.length===20; rdFx(all?'fx_finish':'fx_star',.5); talk(['number_'+n,all?'say_praise6':anyOf(PRAISE.slice(0,4))],160); }
$('cnT20').onclick=()=>{ tab=20; run++; rdHush(); board(); }; $('cnT100').onclick=()=>{ tab=100; run++; rdHush(); board(); };
$('cnField').addEventListener('pointerdown',touch); $('cnAgain').onclick=play; $('cnNext').onclick=()=>{ if(n>=20) return go('numbers-count'); n++; play(); };
window.addEventListener('resize',()=>{ if(current==='numbers-play') size(); });
PARENT['numbers-play']='numbers-count'; TITLES['numbers-play']=TITLES['numbers-count'];
return {enter(id){ run++; clearTimeout(idle); if(id==='numbers-count') board(); if(id==='numbers-play') play(); }, get S(){ return S; }, get got(){ return got; }};
})();
