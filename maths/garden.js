/* ---------- Number Garden: hands first, then beads and pictures, then numbers alone ----------
   No timer, no lives, never "wrong": we count together. Everything stays on this device. */
const NG=(()=>{
const KEY='ll_garden_v1', $=rd$, OPS={add:'+',sub:'−'};
const fresh=()=>({v:1,mode:'level',level:1,open:1,auto:true,ops:{},games:{},max:10,per:5,help:true,lang:'tr',hist:{},lv:{},sums:{},solved:0,first:0,helped:0,flowers:0,visitors:[],days:[]});
let S=fresh(); try{ const o=JSON.parse(localStorage.getItem(KEY)||'null'); if(o&&o.v===1) S=Object.assign(S,o); }catch(e){}
const store=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} };
let R=null, q=null, lock=true, slips=0, easy=0, asked=null;
/* a picture that has not arrived yet is shown by an older one */
const ALT={mp_hello:'pic_cat',mp_give:'pic_cat',mp_think:'pic_cat',mp_cheer:'pic_cat',mic_garden:'n_flower'};
const FLOWERS=['mg_flower1','mg_flower2','mg_flower3','mg_flower4','mg_flower5','mg_flower6'], VISIT=['mv_echidna','mv_kookaburra','mv_joey','mv_koala','mv_wombat','mv_possum','mv_rosella','mv_snail','mv_hedgehogbug'], VALT=['n_butterfly','n_bee','n_ladybird','bird','let_snail'];
const pic=k=>ART[k]?k:(ALT[k]&&ART[ALT[k]]?ALT[k]:k.startsWith('mg_')?'n_flower':k.startsWith('mv_')?VALT[VISIT.indexOf(k)%VALT.length]:'n_star');
const im=(k,c)=>artImg(pic(k),c||'x');
const el=(h)=>{ const d=document.createElement('div'); d.innerHTML=h.trim(); return d.firstChild; };
const wait=ms=>rdWait(ms), alive=p=>rdGuard(p);
const shuffled=a=>rdShuffle(a.slice());

/* ---------- speaking: recorded clips; if one is missing the whole sentence is read by the device ---------- */
const TXT={plus:'plus',minus:'take away',equals:'equals',and:'and',howmany:'How many altogether?',howleft:'How many are left?',sticks:'Put the sticks in the basket!',give:'Give Pip this many sticks',beadsadd:'Slide more beads. Add',beadssub:'Slide beads back. Take away',land:'Where will the frog land? Tap the lily pad!',next:'Which number comes next?',more:'Which side has more? Or are they the same?',balance:'Put strawberries on the scale until it is level!',added:'How many strawberries did you add?',come:'Look, more are coming!',go:'Some are going away!',half:'Share them in two halves. How many in one half?',double:'Double it! How many altogether?',plates:'How many cookies are there altogether?',share:'Share the cookies. The same on every plate!',each:'How many are on each plate?',pay:'Pay with the coins. It costs',much:'That is too much. Tap a coin to take it back.',tens:'Count the tens, then the ones!',together:"Let's count together!",tap:'Tap this number',missing:'Which number is missing?',flower:'A new flower for your garden!',visitor:'A new friend came to your garden!',level:'Hooray! A new level!',welcome:'Welcome to the Number Garden!',ten:'Ten! We make a bundle.',free:'Slide the beads. I will count!',groups:'groups of',shared:'shared by',same:'They are the same!',halfof:'half of',stop:'That plate is full. Try another one!'};
const W=n=>'number_'+n;
const words=n=>String(n);
/* parts: names from TXT or numbers */
function say(parts,remember){
  parts=[].concat(parts); if(remember!==false) asked=parts; if(!soundOn) return alive(wait(500));
  const keys=parts.map(p=>typeof p==='number'?W(p):'mth_'+p);
  if(keys.every(k=>EMBED[k])) return alive(talk(keys,90));
  rdHush(); return alive(rdSpeakSeq([parts.map(p=>typeof p==='number'?words(p):TXT[p]).join(' ')],null,120));
}
/* counting: the newest number wins, so fast fingers never leave a queue behind */
function count(n){ rdHush(); if(EMBED[W(n)]) rdClip(W(n)); else speak(String(n)); }
const beat=ms=>alive(wait(ms));
function show(t){ $('ngPrompt').textContent=t; }

/* ---------- garden bed ---------- */
function bed(box,born){
  const small=box.classList.contains('small'), w=box.clientWidth||innerWidth, h=box.clientHeight||60; box.innerHTML='';
  const fh=Math.max(34,Math.min(small?84:150,h*.92)), max=Math.max(5,Math.floor(w/(fh*.52))), n=Math.min(S.flowers,max), start=S.flowers-n;
  for(let i=0;i<n;i++){ const k=(start+i), img=el(im(FLOWERS[(k*5+Math.floor(k/6))%6])); img.style.height=fh*(.72+((k*37)%28)/100)+'px'; img.style.left=((i+.5)/max*100)+'%'; if(born&&i===n-1) img.className='new'; box.appendChild(img); }
  if(!small){ const v=S.visitors.slice(-6); v.forEach((k,i)=>{ const img=el(im(k)); img.style.height=Math.min(120,h*.62)+'px'; img.style.left=((i+.5)/6*92+4)+'%'; img.style.zIndex=2; box.appendChild(img); });
    if(S.days.length&&ART.mg_tree1){ const t=el(im('mg_tree'+Math.min(4,1+Math.floor(S.days.length/3)))); const age=Math.min(4,1+Math.floor(S.days.length/3)); t.style.height=Math.min(260,h)*[.34,.6,.85,1][age-1]+'px'; t.style.left='90%'; box.prepend(t); } }
}

/* ---------- hub ---------- */
const CARD={basket:['mic_basket','Basket'],abacus:['mic_abacus','Beads'],hop:['mic_hop','Frog Hop'],scale:['mic_scale','Balance'],story:['mic_story','Stories'],share:['mic_groups','Sharing'],shop:['mic_shop','Shop']};
function hub(){
  lock=true; q=null; const c=ngContext(S); $('ngLv').innerHTML=c.level?`Level ${c.level}<small>${NG_LEVELS[c.level].en}</small>`:`My choice<small>up to ${c.max}</small>`;
  const box=$('ngCards'); box.innerHTML='';
  NG_GAMES.filter(g=>ngOpen(S,g)).forEach(g=>{ const b=el(`<button class="ng-card">${artImg(CARD[g][0])}<b>${CARD[g][1]}</b></button>`); b.onclick=()=>start(g); box.appendChild(b); });
  const f=el(`<button class="ng-card">${artImg('mic_free')}<b>Free Beads</b></button>`); f.onclick=()=>go('ng-free'); box.appendChild(f);
  requestAnimationFrame(()=>bed($('ngBed')));
}
function start(game){ R={game:game||'',i:0,n:S.per,plan:ngPlan(S,game,S.per)}; if(current==='ng-play') begin(); else go('ng-play'); }
function begin(){ rdClearTimers(); $('ngDone').className='rd-done'; $('ngDots').innerHTML=Array(R.n).fill(im('n_star')).join(''); requestAnimationFrame(()=>bed($('ngBed2'))); next(); }
function next(){
  rdClearTimers(); const p=R.plan[R.i], last=R.last||[]; let t=0;
  do{ q=ngMakeQ({op:p.op,max:p.max,support:easy>0}); }while(last.includes(q.key)&&++t<25);
  R.last=last.concat(q.key).slice(-4); if(easy>0) easy--; q.game=p.game; q.tries=0; q.slip=false; q.helped=false; lock=true; asked=null;
  [...$('ngDots').children].forEach((d,i)=>d.classList.toggle('on',i<R.i)); $('ngStage').innerHTML=''; $('ngStage').className='ng-stage'; $('ngAns').innerHTML=''; show('');
  GAME[q.game]();
}
const COL=['#ef6350','#f6a723','#8b5cf6'];
function answers(parts,label){
  const a=$('ngAns'); a.innerHTML=''; q.choices.forEach((n,i)=>{ const b=el(`<button class="ng-a" data-n="${n}" style="background:${COL[i]}">${n}</button>`); b.onclick=()=>pick(n,b); a.appendChild(b); });
  lock=false; if(label) show(label); say(parts);
}
function expr(small){
  const u='<u>?</u>', m={add:`${q.a}<i>+</i>${q.b}<i>=</i>${u}`,sub:`${q.a}<i>−</i>${q.b}<i>=</i>${u}`,miss:`${q.a}<i>+</i>${u}<i>=</i>${q.c}`,dbl:`${q.a}<i>+</i>${q.a}<i>=</i>${u}`,half:`½<i>·</i>${q.a}<i>=</i>${u}`,skip:Array.from({length:Math.min(4,q.c)},(_,i)=>q.ans-q.step*(Math.min(4,q.c)-i)).join('<i>,</i>')+`<i>,</i>${u}`,tens:`${10*q.a}<i>+</i>${q.b}<i>=</i>${u}`,grp:`${q.a}<i>×</i>${q.b}<i>=</i>${u}`,share:`${q.a}<i>÷</i>${q.b}<i>=</i>${u}`}[q.op];
  return el(`<div class="ng-expr${small?' sm':''}">${m}</div>`);
}
const SUM={add:()=>[q.a,'plus',q.b,'equals',q.ans],sub:()=>[q.a,'minus',q.b,'equals',q.ans],miss:()=>[q.a,'plus',q.ans,'equals',q.c],dbl:()=>[q.a,'plus',q.a,'equals',q.ans],half:()=>['halfof',q.a,'equals',q.ans],skip:()=>[q.ans],tens:()=>q.b?[10*q.a,'and',q.b,'equals',q.ans]:[q.ans],grp:()=>[q.a,'groups',q.b,'equals',q.ans],share:()=>[q.a,'shared',q.b,'equals',q.ans],cmp:()=>q.ans==='e'?['same']:[Math.max(q.a,q.b)],pay:()=>[q.a]};
function right(btn){
  lock=true; if(btn){ btn.classList.remove('hint'); btn.classList.add('good'); } const u=$('ngStage').querySelector('.ng-expr u'); if(u){ u.textContent=q.ans; u.classList.add('got'); }
  if(!q.slip) slips=0; record(); celebrate(); R.i++; [...$('ngDots').children].forEach((d,i)=>d.classList.toggle('on',i<R.i)); bed($('ngBed2'),true);
  (async()=>{ await beat(650); await say(SUM[q.op](),false); await beat(R.i>=R.n?500:900); if(R.i>=R.n) finish(); else next(); })();
}
async function slip(){ q.tries++; q.slip=true; slips++; const s=S.sums[q.key]||(S.sums[q.key]={n:0,miss:0}); s.miss++; store(); if(slips>=2){ easy=2; slips=0; } rdHush(); rdFx('fx_wrong'); await beat(650); }
async function pick(n,b){
  if(lock||b.classList.contains('dim')) return; if(n===q.ans){ right(b); return; }
  lock=true; await slip(); b.classList.add('dim'); await say('together',false); await (q.recount||(()=>frame()))();
  if(q.tries>=2){ const c=$('ngAns').querySelector(`[data-n="${q.ans}"]`); if(c) c.classList.add('hint'); }
  lock=false; if(q.tries>=2) say(['tap',q.ans],false); else if(asked) say(asked);
}
function record(){
  const ok=!q.slip, c=ngContext(S), s=S.sums[q.key]||(S.sums[q.key]={n:0,miss:0}); s.n++; S.solved++; if(ok) S.first++; if(q.helped) S.helped++;
  if(c.level&&c.ops.includes(q.op)){ const l=S.lv[c.level]||(S.lv[c.level]={n:0,first:0}); l.n++; if(ok) l.first++; if(!q.support&&!q.helped){ const h=S.hist[c.level]||(S.hist[c.level]=[]); h.push(ok?1:0); while(h.length>10) h.shift(); } }
  const keys=Object.keys(S.sums); if(keys.length>300) keys.filter(k=>!S.sums[k].miss).slice(0,60).forEach(k=>delete S.sums[k]);
  const d=new Date(), t=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); if(S.days[S.days.length-1]!==t){ S.days.push(t); if(S.days.length>200) S.days.shift(); } S.flowers++; store();
}
function finish(){
  const v=VISIT[S.visitors.length%VISIT.length]; S.visitors.push(v); if(S.visitors.length>90) S.visitors.splice(0,VISIT.length*5);
  let up=false; if(S.mode!=='own'&&S.auto&&S.level<NG_TOP&&ngReady(S.hist[S.level]||[])){ S.level++; S.open=Math.max(S.open,S.level); up=true; } store();
  const d=$('ngDone'); d.innerHTML=`<div class="go-title">${up?'Level '+S.level+'!':'Great job!'}</div>${up?`<div class="ng-lv">${NG_LEVELS[S.level].en}</div>`:''}<div class="ng-line">${im('mp_cheer','ng-pip')}${im(v,'ng-pip')}</div><div class="row"><button class="rd-bigbtn" id="ngAgain">${artImg('ui_again')} Again</button><button class="rd-bigbtn alt" id="ngHome">${im('mic_garden','ai')} Garden</button></div>`;
  d.classList.add('show'); $('ngAgain').onclick=()=>start(R.game); $('ngHome').onclick=()=>go('garden'); celebrate(up?'levelup':'finish'); rdLater(()=>say(up?['level']:['visitor'],false),1800);
}

/* ---------- pieces ---------- */
const stick=c=>`<img class="ng-st ${c||''}" src="${art('mt_stick')}" alt="" draggable="false">`, bundle=c=>`<img class="ng-bu ${c||''}" src="${art('mt_bundle')}" alt="" draggable="false">`;
/* trays of ten: pink = first number, blue = second number */
const HX=[13.8,31.7,49.5,67.3,85.9], HY=[28,68];
async function frame(box){
  let own=!box; if(own){ const st=$('ngStage'); [...st.children].forEach(c=>{ if(!c.classList.contains('ng-expr')) c.style.display='none'; }); st.querySelectorAll('.ng-demo').forEach(d=>d.remove()); box=el('<div class="ng-demo ng-trays"></div>'); st.appendChild(box); }
  const o=q.op; if(o==='tens'||q.ans>20||q.a>20) return tensDemo(box); if(o==='grp'||o==='share') return plateDemo(box); if(o==='skip') return skipDemo(box);
  const first=q.a, total=o==='add'?q.a+q.b:o==='miss'?q.c:o==='dbl'?2*q.a:q.a, trays=Math.ceil(total/10); box.innerHTML='<div class="ng-tray">'+artImg('mt_tray','x')+'</div>'; if(trays>1) box.insertAdjacentHTML('beforeend','<div class="ng-tray">'+artImg('mt_tray','x')+'</div>');
  const T=[...box.children], put=(i,c)=>{ const k=i%10, d=el(`<i style="left:${HX[k%5]}%;top:${HY[k<5?0:1]}%">${artImg(c,'x')}</i>`); T[Math.floor(i/10)].appendChild(d); return d; }, B=[];
  if(o==='half'){ for(let i=0;i<q.a;i+=2){ put(i/2,'mt_beadpink'); put(i/2+(q.a<=10?5:10),'mt_beadblue'); count(i/2+1); await beat(560); } return beat(500); }
  for(let i=0;i<first;i++){ B.push(put(i,'mt_beadpink')); count(i+1); await beat(first>8?330:430); } await beat(350);
  if(o==='sub') for(let i=1;i<=q.b;i++){ B[first-i].classList.add('gone'); count(first-i); await beat(620); }
  else for(let i=first;i<total;i++){ put(i,'mt_beadblue'); count(o==='miss'?i-first+1:i+1); await beat(620); }
  return beat(600);
}
async function tensDemo(box){
  let t=q.a, u=q.b; if(q.op==='add'||q.op==='sub'){ t=Math.floor(q.a/10); u=q.a%10; }
  box.innerHTML='<div class="ng-sticks"></div>'; const s=box.firstChild; for(let i=1;i<=t;i++){ s.insertAdjacentHTML('beforeend',bundle('in')); count(i*10); await beat(620); } for(let i=1;i<=u;i++){ s.insertAdjacentHTML('beforeend',stick('in')); count(t*10+i); await beat(520); }
  if(q.op==='add') for(let i=1;i<=q.b;i++){ s.insertAdjacentHTML('beforeend',stick('in')); count(q.a+i); await beat(620); }
  if(q.op==='sub') for(let i=1;i<=q.b;i++){ count(q.a-i); await beat(700); } return beat(500);
}
async function plateDemo(box){ const g=q.op==='grp'?q.a:q.b, n=q.op==='grp'?q.b:q.ans; box.innerHTML=Array(g).fill(`<div class="ng-plate">${artImg('mt_plate','x')}<div></div></div>`).join(''); let c=0; if(q.op==='grp'){ for(const p of box.children) for(let i=0;i<n;i++){ p.lastChild.insertAdjacentHTML('beforeend',artImg('mt_cookie','in')); count(++c); await beat(480); } } else for(let i=1;i<=n;i++){ for(const p of box.children){ p.lastChild.insertAdjacentHTML('beforeend',artImg('mt_cookie','in')); await beat(260); } count(i); await beat(420); } return beat(500); }
async function skipDemo(box){ box.innerHTML=''; for(let i=q.a;i<=q.ans;i+=q.step){ box.insertAdjacentHTML('beforeend',`<div class="ng-expr">${i}</div>`); count(i); await beat(800); } return beat(300); }

/* ---------- the games ---------- */
const room=(e,k)=>{ if(ART[k]) e.style.backgroundImage=`url(${art(k)})`; };
const GAME={
  /* sticks into the basket; ten become a bundle */
  async basket(){
    const st=$('ngStage'), add=q.op==='add'; if(q.op==='tens') return tens();
    st.innerHTML=`<div class="ng-side"><div class="ng-hold">${im('mp_give')}<div class="ng-fan" id="ngPile"></div>${im('mp_give','paw')}</div></div><div class="ng-side"><div class="ng-bk">${artImg('mt_basket','ng-basket')}<div class="ng-sticks" id="ngBin"></div>${artImg('mt_basket','ng-basket front')}</div></div>`;
    const bin=$('ngBin'), pile=$('ngPile'); let have=0, tens_=0, given=0, busy=true; const total=()=>tens_*10+have;
    const draw=fresh=>{ bin.innerHTML=bundle().repeat(tens_)+Array.from({length:have},(_,i)=>stick(fresh&&i===have-1?'in':'')).join(''); };
    /* Pip holds the sticks like a fan; a stick flies from the paw to the basket, or back */
    const fan=()=>{ const k=[...pile.children].filter(x=>!x.dataset.off), s=k.length>1?Math.min(14,96/(k.length-1)):0; k.forEach((x,i)=>{ x.style.transform=`rotate(${38+(i-(k.length-1)/2)*s}deg)`; }); };
    const fly=(x,from)=>{ if(!x||!x.animate) return; const z=x.getBoundingClientRect(), dx=from.left+from.width/2-z.left-z.width/2, dy=from.top+from.height/2-z.top-z.height/2; x.animate([{transform:`translate(${dx}px,${dy}px) rotate(30deg)`},{transform:`translate(${dx*.4}px,${dy*.4-Math.min(90,innerHeight*.12)}px) rotate(12deg)`,offset:.55},{transform:'none'}],{duration:430,easing:'ease-in-out'}); };
    const tie=async()=>{ await beat(350); tens_++; have-=10; draw(); bin.querySelectorAll('.ng-bu').forEach((b,i,a)=>{ if(i===a.length-1) b.classList.add('in'); }); rdFx('fx_drop'); await say('ten',false); };
    q.recount=async()=>{ let c=0; for(const x of [...bin.children]){ c+=x.classList.contains('ng-bu')?10:1; const w=el('<span class="ng-num"></span>'); w.dataset.n=c; x.replaceWith(w); w.appendChild(x); count(c); await beat(c%10===0||add?560:560); } await beat(700); draw(); };
    for(let i=1;i<=q.a;i++){ have++; draw(true); count(total()); await beat(q.a>8?380:520); if(have===10&&(add||q.a>10)) await tie(); }
    const done=async()=>{ busy=true; await beat(700); st.appendChild(expr(true)); answers([q.a,add?'plus':'minus',q.b,add?'howmany':'howleft'],add?'How many altogether?':'How many are left?'); };
    if(add){
      for(let i=0;i<q.b;i++){ const b=el(`<button class="ng-tap" aria-label="stick">${stick('in')}</button>`); b.onclick=async()=>{ if(busy||b.dataset.off) return; const from=b.firstChild.getBoundingClientRect(); b.dataset.off=1; b.style.visibility='hidden'; fan(); have++; draw(); fly(bin.lastElementChild,from); rdFx('fx_drop',.6); count(total()); if(have===10&&(tens_*10+10<=q.ans)&&q.ans>=10){ busy=true; await beat(450); await tie(); busy=false; } if(total()===q.ans) done(); }; pile.appendChild(b); } fan(); pile.parentNode.onclick=e=>{ if(e.target.closest('.ng-tap')) return; const n=[...pile.children].filter(x=>!x.dataset.off).pop(); if(n) n.click(); };
      busy=false; show('Put the sticks in the basket!'); say(['sticks']);
    }else{
      const open=()=>{ [...bin.children].forEach(x=>{ x.style.cursor='pointer'; }); };
      bin.onclick=async e=>{ const x=e.target.closest('img'); if(busy||!x||given>=q.b) return; const from=x.getBoundingClientRect(); if(have===0&&tens_>0){ tens_--; have=10; } have--; given++; draw(); open(); const g=el(`<span class="ng-tap">${stick()}</span>`); pile.appendChild(g); fan(); fly(g.firstChild,from); rdFx('fx_drop',.6); count(given); if(given===q.b) done(); };
      open(); busy=false; show(`Give Pip ${q.b} stick${q.b>1?'s':''}!`); say(['give',q.b]);
    }
    async function tens(){
      st.innerHTML='<div class="ng-field table low"><div class="ng-sticks" id="ngBin"></div></div>'; room(st.firstChild,'bg_kitchen'); const b=$('ngBin'); let c=0, n=0, all=q.a+q.b;
      const make=()=>{ b.innerHTML=Array.from({length:q.a},()=>`<button class="ng-tap ng-o" data-v="10">${bundle()}</button>`).join('')+Array.from({length:q.b},()=>`<button class="ng-tap ng-o" data-v="1">${stick()}</button>`).join(''); }; make();
      q.recount=async()=>{ make(); let s=0; for(const x of b.children){ s+=+x.dataset.v; x.classList.add('ng-num'); x.dataset.n=s; count(s); await beat(620); } await beat(400); };
      b.onclick=e=>{ const x=e.target.closest('button'); if(!x||x.classList.contains('ng-num')||n>=all) return; const v=[...b.children].find(y=>!y.classList.contains('ng-num')&&y.dataset.v===(b.querySelector('[data-v="10"]:not(.ng-num)')?'10':'1')); c+=+v.dataset.v; n++; v.classList.add('ng-num'); v.dataset.n=c; count(c); if(n===all) rdLater(()=>{ st.appendChild(expr(true)); answers(['howmany'],'How many altogether?'); },800); };
      show('Count the tens, then the ones!'); say(['tens']);
    }
  },
  async abacus(){
    const st=$('ngStage'), add=q.op==='add', A=beads(st,Math.max(q.a,q.ans)>10?2:1); let ok=false; A.lock(true); await beat(250);
    for(let i=1;i<=q.a;i++){ A.set(i); count(i); await beat(q.a>8?330:430); } await beat(250); A.lock(false);
    q.recount=async()=>{ A.lock(true); A.set(0); for(let i=1;i<=q.a;i++){ A.set(i); count(i); await beat(320); } for(let i=1;i<=q.b;i++){ const t=add?q.a+i:q.a-i; A.set(t); count(t); await beat(560); } await beat(500); };
    let t0=null; A.on=t=>{ count(t); if(t0) clearTimeout(t0); if(t===q.ans&&!ok) t0=rdLater(()=>{ if(A.total()!==q.ans) return; ok=true; A.lock(true); rdFx('fx_drop'); st.classList.add('ng-col'); st.prepend(expr()); answers([q.a,add?'plus':'minus',q.b,add?'howmany':'howleft'],add?'How many altogether?':'How many are left?'); },900); };
    show(add?`Add ${q.b} more!`:`Take away ${q.b}!`); say([add?'beadsadd':'beadssub',q.b]);
  },
  async hop(){
    const st=$('ngStage'), skip=q.op==='skip', narrow=st.clientWidth<620||st.clientHeight>st.clientWidth*.9, cols=skip?(narrow?3:Math.min(6,q.c+1)):(narrow?4:6);
    const lo=skip?0:Math.max(0,Math.min(Math.min(q.a,q.ans)-1,Math.max(0,q.max-11))), nums=skip?Array.from({length:q.c+1},(_,i)=>q.a+i*q.step):Array.from({length:12},(_,i)=>lo+i);
    st.innerHTML=`<div class="ng-pond" style="grid-template-columns:repeat(${cols},1fr)">${nums.map((n,i)=>`<button class="ng-pad" data-n="${n}">${artImg(i%5===3?'mf_padflower':'mf_pad','x')}<b>${skip&&n===q.ans?'?':n}</b></button>`).join('')}${artImg('mf_sit','ng-frog')}</div>`;
    const pond=st.firstChild, F=pond.querySelector('.ng-frog'), pad=n=>pond.querySelector(`[data-n="${n}"]`); let at=q.a;
    const fw=()=>Math.min(pond.querySelector('.ng-pad').offsetWidth*.66,pond.clientHeight*(skip?.34:.3)); const spot=n=>{ const p=pad(n), w=fw(); return [p.offsetLeft+p.offsetWidth*.5-w/2,p.offsetTop+p.offsetHeight*.36-w*.93]; };
    pond.style.setProperty('--pf',(pond.clientWidth/cols*.24)+'px'); const place=n=>{ F.style.width=fw()+'px'; const [x,y]=spot(n); F.style.transform=`translate(${x}px,${y}px)`; at=n; }; place(q.a); let still=true; [80,300,900].forEach(ms=>rdLater(()=>{ if(still&&F.isConnected) place(at); },ms));
    const hop=async(n,dt)=>{ still=false; const [x0,y0]=spot(at),[x1,y1]=spot(n), flip=x1<x0?' scaleX(-1)':''; F.src=art('mf_jump'); const h=Math.max(30,fw()*.6);
      if(F.animate) F.animate([{transform:`translate(${x0}px,${y0}px)${flip}`},{transform:`translate(${(x0+x1)/2}px,${Math.min(y0,y1)-h}px)${flip}`},{transform:`translate(${x1}px,${y1}px)${flip}`}],{duration:dt*.75,easing:'ease-in-out'}); place(n); if(flip) F.style.transform+=flip; await beat(dt*.75); F.src=art('mf_sit'); count(n); pad(n).classList.add('on'); await beat(dt*.4); };
    const run=async()=>{ pond.querySelectorAll('.on').forEach(x=>x.classList.remove('on')); place(q.a); await beat(250); const s=skip?q.step:(q.op==='add'?1:-1); for(let n=q.a+s,i=0;i<(skip?q.c:q.b);i++,n+=s) await hop(n,620); };
    if(skip){ q.recount=run; const c=pad(q.ans).querySelector('b'); for(let n=q.a,i=0;i<q.c-1;i++){ if(!i) count(n); await beat(500); n+=q.step; await hop(n,700); } answers(['next'],'Which number comes next?'); const old=q.recount; q.recount=async()=>{ c.textContent=q.ans; await old(); c.textContent='?'; }; return; }
    st.appendChild(expr(true)); pond.style.paddingTop='clamp(60px,16vmin,150px)'; place(q.a); lock=false; show('Where will the frog land? Tap the lily pad!'); say([q.a,q.op==='add'?'plus':'minus',q.b,'land']);
    pond.onclick=async e=>{ const p=e.target.closest('.ng-pad'); if(!p||lock||p.classList.contains('dim')) return; const n=+p.dataset.n; if(n===q.a) return; lock=true; rdHush();
      if(n===q.ans){ await run(); F.src=art('mf_happy'); right(); return; }
      await slip(); p.classList.add('dim'); await say('together',false); await run(); await beat(500); if(q.tries>=2) pad(q.ans).classList.add('hint'); place(q.a); F.src=art('mf_sit'); lock=false; if(q.tries>=2) say(['tap',q.ans],false); else say(asked); };
  },
  scale(){
    const st=$('ngStage'), cmp=q.op==='cmp'; st.innerHTML=`<div class="ng-scale">${artImg('ms_stand','ng-sstand')}${artImg('ms_beam','ng-sbeam')}<button class="ng-pan" data-s="l">${artImg('ms_pan','x')}<div></div></button><button class="ng-pan" data-s="r">${artImg('ms_pan','x')}<div></div></button></div>`;
    const nar=st.clientWidth<st.clientHeight*1.25; if(nar&&!cmp) st.classList.add('ng-col'); { const s=st.firstChild, W=Math.min(st.clientWidth*(nar||cmp?.88:.7),(st.clientHeight-(nar&&!cmp?90:0))*1.5); s.style.cssText=`width:${W}px;height:${W/1.55}px;flex:none`; }
    const sc=st.firstChild, beam=sc.querySelector('.ng-sbeam'), [pl,pr]=sc.querySelectorAll('.ng-pan'); let L=cmp?q.a:q.c, A=cmp?q.b:q.a, B=0;
    const tilt=(l,r)=>{ const g=Math.max(-13,Math.min(13,(r-l)*3.2)), s=Math.sin(g*Math.PI/180)*36*1.55; beam.style.transform=`rotate(${g}deg)`; pl.style.left='-3.5%'; pr.style.left='68.5%'; pl.style.top=(21-s*.62)+'%'; pr.style.top=(21+s*.62)+'%'; };
    const fill=()=>{ for(const [x,n] of [[pl,L],[pr,A+B]]) x.style.setProperty('--iw',(n<=4?31:n<=6?28:n<=8?24:19.5)+'%'); pl.lastChild.innerHTML=artImg('n_apple','x').repeat(L); pr.lastChild.innerHTML=artImg(cmp?'n_strawberry':'n_apple','x').repeat(A)+artImg('n_strawberry','x').repeat(B); }; fill();
    if(cmp){
      tilt(0,0); const a=$('ngAns'); a.innerHTML=''; [['l','n_apple'],['e',''],['r','n_strawberry']].forEach(([k,i],n)=>{ const b=el(`<button class="ng-a" data-n="${k}" style="background:${COL[n]}" aria-label="${k==='e'?'the same':'this side'}">${i?artImg(i,'x'):'='}</button>`); b.onclick=()=>choose(k,b); a.appendChild(b); });
      const choose=async(k,b)=>{ if(lock||b.classList.contains('dim')) return; lock=true; if(k===q.ans){ tilt(q.a,q.b); await beat(500); right(b); return; } await slip(); b.classList.add('dim'); await say('together',false); for(const p of [pl,pr]){ let c=0; for(const x of p.lastChild.children){ x.style.filter='brightness(1.25) drop-shadow(0 0 5px #ffd23f)'; count(++c); await beat(480); } await beat(500); } fill(); tilt(q.a,q.b); await beat(900); if(q.tries>=2) a.querySelector(`[data-n="${q.ans}"]`).classList.add('hint'); lock=false; say(asked); };
      pl.onclick=()=>choose('l',a.children[0]); pr.onclick=()=>choose('r',a.children[2]); lock=false; show('Which side has more? Or the same?'); say(['more']); return;
    }
    tilt(L,A); let ok=false; const pile=el(`<button class="ng-pile" aria-label="add a strawberry">+${artImg('n_strawberry','x')}</button>`); st.appendChild(pile); let t0=null;
    const after=()=>{ fill(); tilt(L,A+B); count(B); if(t0) clearTimeout(t0); if(A+B===L) t0=rdLater(()=>{ if(A+B!==L||ok) return; ok=true; pile.style.visibility='hidden'; rdFx('fx_drop'); st.appendChild(expr(true)); q.recount=()=>frame(); answers(['added'],'How many strawberries did you add?'); },1100); };
    pile.onclick=()=>{ if(ok||A+B>=L+3) return; B++; rdFx('fx_drop',.6); after(); }; pr.onclick=()=>{ if(ok||!B) return; B--; after(); };
    show('Make it level!'); say(['balance']);
  },
  async story(){
    const st=$('ngStage'), o=q.op, set=[['n_duck','pond'],['n_fish','pond'],['n_bee',''],['n_butterfly',''],['n_ladybird',''],['n_car','']][Math.floor(Math.random()*6)], big=Math.max(q.a,q.ans);
    const os=`--os:clamp(${big>12?34:44}px,${big>12?9:big>6?12:16}vmin,${big>12?74:120}px)`; st.innerHTML=`<div class="ng-field ${set[1]}" style="${os}"></div>`; const f=st.firstChild; if(ART[set[1]==='pond'?'bg_pond':'bg_garden']) f.style.backgroundImage=`url(${art(set[1]==='pond'?'bg_pond':'bg_garden')})`;
    const item=()=>{ const b=el(`<button class="ng-o in">${artImg(set[0],'x')}</button>`); b.onclick=()=>{ if(lock||b.classList.contains('ng-num')||b.classList.contains('away')) return; const c=f.querySelectorAll('.ng-num').length+1; b.classList.add('ng-num'); b.dataset.n=c; count(c); }; f.appendChild(b); return b; };
    /* two sides with a line between them */
    const halves=(L,n)=>{ f.classList.add('two'); const A=el('<div class="ng-hf"></div>'), B=el('<div class="ng-hf"></div>'); f.append(A,el('<span class="ng-gap"></span>'),B); L.forEach((x,i)=>{ x.classList.remove('in'); (i<n?A:B).appendChild(x); }); };
    const items=[]; for(let i=1;i<=q.a;i++){ items.push(item()); count(i); await beat(q.a>8?300:430); } await beat(400);
    q.recount=async()=>{ const L=[...f.querySelectorAll('.ng-o:not(.away)')]; L.forEach(x=>x.classList.remove('ng-num')); if(o==='half'){ for(let i=0;i<q.b;i++){ L[i].classList.add('ng-num'); L[i].dataset.n=i+1; count(i+1); await beat(560); } }else for(let i=0;i<L.length;i++){ L[i].classList.add('ng-num'); L[i].dataset.n=i+1; count(i+1); await beat(500); } await beat(600); };
    if(o==='add'||o==='dbl'){ if(o==='add') await say('come',false); const n=o==='add'?q.b:q.a; if(o==='dbl') halves(items,q.a); const to=o==='dbl'?f.lastChild:f; for(let i=1;i<=n;i++){ to.appendChild(item()); await beat(300); } await beat(300); st.appendChild(expr(true)); answers(o==='dbl'?['double']:[q.a,'plus',q.b,'howmany'],'How many altogether?'); }
    else if(o==='sub'){ await say('go',false); for(let i=1;i<=q.b;i++){ items[q.a-i].classList.add('away'); count(i); await beat(620); } await beat(500); st.appendChild(expr(true)); answers([q.a,'minus',q.b,'howleft'],'How many are left?'); }
    else{ halves(items,q.b); rdFx('fx_page'); await beat(700); st.appendChild(expr(true)); answers(['half'],'How many in one half?'); }
  },
  async share(){
    const st=$('ngStage'), grp=q.op==='grp', g=grp?q.a:q.b, n=grp?q.b:q.ans; st.classList.add('ng-col');
    st.innerHTML=`<div class="ng-field ng-shop"><div class="ng-line" id="ngPlates">${Array(g).fill(`<button class="ng-plate">${artImg('mt_plate','x')}<div></div></button>`).join('')}</div>${grp?'':`<div class="ng-line" id="ngJar" style="min-height:64px"></div>`}</div>`; room(st.firstChild,'bg_kitchen'); const P=[...$('ngPlates').children], put=p=>p.lastChild.insertAdjacentHTML('beforeend',artImg('mt_cookie','in'));
    const ask=()=>{ st.appendChild(expr(true)); st.firstChild.style.paddingTop='clamp(44px,9vmin,84px)'; };
    q.recount=async()=>{ let c=0; for(const p of (grp?P:[P[0]])) for(const x of p.lastChild.children){ x.style.filter='brightness(1.2) drop-shadow(0 0 5px #ffd23f)'; count(++c); await beat(500); } await beat(500); P.forEach(p=>[...p.lastChild.children].forEach(x=>x.style.filter='')); };
    if(grp){ for(const p of P){ for(let i=0;i<n;i++) put(p); await beat(260); } let c=0, k=0; P.forEach(p=>p.onclick=()=>{ if(p.classList.contains('ng-num')) return; c+=n; k++; p.classList.add('ng-num'); p.dataset.n=c; count(c); }); ask(); answers([q.a,'groups',q.b,'plates'],'How many cookies altogether?'); return; }
    const jar=$('ngJar'); let left=q.a; const draw=()=>{ jar.innerHTML=`<div class="ng-line">${artImg('mt_cookie','ng-ck').repeat(left)}</div>`; jar.querySelectorAll('.ng-ck').forEach(x=>x.style.cssText='height:clamp(30px,7vmin,60px);width:auto'); }; draw();
    P.forEach(p=>p.onclick=async()=>{ if(!left) return; const c=p.lastChild.children.length; if(c>=n){ rdFx('fx_locked'); if(!RD.told){ RD.told=1; say('stop',false); rdLater(()=>{ RD.told=0; },3000); } return; } put(p); left--; draw(); rdFx('fx_drop',.6); count(c+1); if(!left){ await beat(700); ask(); answers(['each'],'How many on each plate?'); } });
    show('Share the cookies. The same on every plate!'); say(['share']);
  },
  async shop(){
    const st=$('ngStage'); st.classList.add('ng-col'); const toy=['mt_gift','n_car','n_duck','n_cupcake','balloon_red','n_balloon'][Math.floor(Math.random()*5)]; let on=[], done=false;
    const coin=v=>ART['mc_'+v]?`<button class="ng-coin pic" data-v="${v}">${artImg('mc_'+v,'x')}</button>`:`<button class="ng-coin c${v}" data-v="${v}">${v}</button>`;
    st.innerHTML=`<div class="ng-field ng-shop"><div class="ng-line">${artImg(toy,'ng-pip')}<div class="ng-tag">${q.a}</div></div><div class="ng-counter" id="ngCoins"></div></div>`; room(st.firstChild,'bg_shop'); if(st.clientHeight<330) st.querySelector('.ng-pip').style.height='clamp(48px,16vh,90px)';
    const a=$('ngAns'); [1,2,5,10].filter(v=>v<=Math.max(2,q.a)).forEach(v=>{ const b=el(coin(v)); b.onclick=()=>add(v); a.appendChild(b); });
    const sum=()=>on.reduce((x,y)=>x+y,0), box=$('ngCoins'), draw=()=>{ box.innerHTML=on.map(coin).join('')+(on.length?`<b style="font-size:clamp(24px,5vmin,46px)">= ${sum()}</b>`:''); [...box.querySelectorAll('.ng-coin')].forEach((c,i)=>c.onclick=()=>{ if(done) return; on.splice(i,1); draw(); count(sum()); }); };
    const add=async v=>{ if(done||lock||on.length>=20) return; if(sum()+v>q.a){ lock=true; await slip(); await say('much',false); lock=false; return; } on.push(v); draw(); rdFx('fx_drop',.6); count(sum()); if(sum()===q.a){ done=true; await beat(700); right(); } };
    lock=false; show(`Pay ${q.a}!`); say(['pay',q.a]);
  },
  numbers(){
    const st=$('ngStage'); st.classList.add('ng-col'); const e=expr(), line=el('<div class="ng-line"></div>'); line.appendChild(e); st.appendChild(line);
    const demo=async()=>{ st.querySelectorAll('.ng-demo').forEach(d=>d.remove()); const b=el('<div class="ng-demo ng-trays"></div>'); st.prepend(b); await frame(b); };
    if(S.help){ const h=el(`<button class="ng-help" aria-label="Show me">${artImg('ic_eyes')}</button>`); h.onclick=async()=>{ if(lock) return; lock=true; q.helped=true; rdHush(); await demo(); lock=false; say(asked); }; line.appendChild(h); }
    q.recount=demo; const o=q.op, P={add:[q.a,'plus',q.b,'howmany'],sub:[q.a,'minus',q.b,'howleft'],miss:[q.a,'plus','missing'],dbl:['double'],half:['halfof',q.a],skip:['next'],tens:[10*q.a,'and',q.b,'howmany'],grp:[q.a,'groups',q.b],share:[q.a,'shared',q.b]}[o];
    if(o==='tens'&&!q.b) P.splice(1,2); answers(P,{miss:'Which number is missing?',skip:'Which number comes next?',sub:'How many are left?'}[o]||'How many?');
  }
};
/* rods with ten beads: five pink, five blue. Tap a bead or slide it; the beads next to it move along. */
function beads(box,rows){
  const f=el('<div class="ng-ab"></div>'), T=Array(rows).fill(0), RODS=[]; if(rows>2) f.style.setProperty('--abw','min(860px,'+(Math.max(200,innerHeight*.62)/rows*11)+'px)'); let locked=false;
  for(let r=0;r<rows;r++){ const d=el('<div class="ng-rod"></div>'); for(let i=0;i<10;i++) d.appendChild(el(artImg(i<5?'mt_beadpink':'mt_beadblue','x'))); f.appendChild(d); RODS.push(d); }
  const tot=el('<div class="ng-tot">0</div>'); f.appendChild(tot); box.appendChild(f);
  const draw=()=>{ RODS.forEach((d,r)=>[...d.children].forEach((b,i)=>{ b.style.left=(1+(i<T[r]?i:i+3.75)*7.05)+'%'; })); tot.textContent=T.reduce((a,b)=>a+b,0); };
  const api={on:null,total:()=>T.reduce((a,b)=>a+b,0),set(n){ for(let r=0;r<rows;r++) T[r]=Math.max(0,Math.min(10,n-10*r)); draw(); },lock(v){ locked=v; }};
  const change=(r,t)=>{ t=Math.max(0,Math.min(10,t)); if(T[r]===t) return; T[r]=t; draw(); rdFx('fx_click'); if(api.on) api.on(api.total()); };
  RODS.forEach((d,r)=>{ let s=null; const idx=e=>{ let b=-1,m=1e9; [...d.children].forEach((x,i)=>{ const q=x.getBoundingClientRect(), z=Math.abs(e.clientX-(q.left+q.width/2)); if(z<m){ m=z; b=i; } }); return b; };
    d.addEventListener('pointerdown',e=>{ if(locked) return; e.preventDefault(); s={x:e.clientX,i:idx(e),moved:false}; try{ d.setPointerCapture(e.pointerId); }catch(_){} });
    d.addEventListener('pointermove',e=>{ if(!s||locked) return; const g=d.clientWidth*.1; if(e.clientX<s.x-g){ s.moved=true; s.x=e.clientX; if(s.i>=T[r]) change(r,s.i+1); } else if(e.clientX>s.x+g){ s.moved=true; s.x=e.clientX; if(s.i<T[r]) change(r,s.i); } });
    d.addEventListener('pointerup',()=>{ if(s&&!s.moved&&!locked) change(r,s.i<T[r]?s.i:s.i+1); s=null; }); d.addEventListener('pointercancel',()=>{ s=null; }); });
  draw(); return api;
}
let freeRows=2;
function free(){ const b=$('ngFree'); b.innerHTML=''; b.style.cssText='display:flex;justify-content:center'; const A=beads(b,freeRows); A.on=count; $('ngFreeAgain').onclick=()=>{ A.set(0); rdFx('fx_page'); }; $('ngFreeSize').textContent=freeRows===2?'To 100':'To 20'; $('ngFreeSize').onclick=()=>{ freeRows=freeRows===2?10:2; free(); }; if(!_told.has('ngfree')){ _told.add('ngfree'); say('free',false); } }

/* ---------- family screen (hold the apple for 3 seconds) ---------- */
const TR={title:'Aile ekranı',close:'Kapat',how:'Nasıl ilerlesin?',byLevel:'Seviyelerle',own:'Ben seçeyim',level:'Seviye',auto:'Seviyeler kendiliğinden açılsın (son 10 sorunun 8\'i ilk denemede doğruysa)',kinds:'İşlemler',max:'En büyük sayı',games:'Açık oyunlar',per:'Bir turda kaç soru?',help:'"Göster" düğmesi (sayılarla sorularda yardım)',prog:'Nasıl gidiyor?',solved:'Çözülen soru',first:'İlk denemede doğru',helped:'"Göster" ile çözülen',last:'Bu seviyede son 10 soru',hard:'Zorlandığı işlemler',none:'Henüz zorlandığı bir işlem yok.',times:'kez şaşırdı',reset:'İlerlemeyi sıfırla',resetG:'Bahçeyi sıfırla',sure:'Emin misiniz? Tekrar basın',priv:'Bu bilgiler yalnızca bu cihazda durur, hiçbir yere gönderilmez.',garden:'Bahçe',fl:'çiçek',vi:'misafir',da:'oyun günü',one:'En az biri açık kalmalı.',other:'English',ops:{add:'Toplama',sub:'Çıkarma',miss:'Eksik sayı',dbl:'İki katı',half:'Yarısı',skip:'Ritmik sayma',tens:'Onluk ve birlik',grp:'Eşit gruplar',share:'Paylaştırma'},g:{basket:'Sepet',abacus:'Abaküs',hop:'Kurbağa',scale:'Terazi',story:'Hikâye',share:'Paylaşma',shop:'Dükkân'}};
const EN={title:'Family screen',close:'Close',how:'How should it move on?',byLevel:'By level',own:'I choose',level:'Level',auto:'Open levels by itself (when 8 of the last 10 are right at the first try)',kinds:'Kinds of sums',max:'Biggest number',games:'Open games',per:'Questions in a round',help:'"Show me" button (help with number questions)',prog:'How is it going?',solved:'Solved',first:'Right at the first try',helped:'Solved with "Show me"',last:'Last 10 at this level',hard:'Hardest sums',none:'Nothing hard yet.',times:'slips',reset:'Reset progress',resetG:'Reset garden',sure:'Are you sure? Press again',priv:'This stays on this device only. Nothing is sent anywhere.',garden:'Garden',fl:'flowers',vi:'friends',da:'days played',one:'At least one must stay open.',other:'Türkçe',ops:{add:'Add',sub:'Take away',miss:'Missing number',dbl:'Doubles',half:'Halves',skip:'Counting in steps',tens:'Tens and ones',grp:'Equal groups',share:'Sharing'},g:{basket:'Basket',abacus:'Beads',hop:'Frog Hop',scale:'Balance',story:'Stories',share:'Sharing',shop:'Shop'}};
const sumText=k=>{ const [o,a,b,c]=k.split(' '); return {add:`${a} + ${b}`,sub:`${a} − ${b}`,miss:`${a} + ? = ${c}`,dbl:`${a} + ${a}`,half:`${a} ÷ 2`,skip:`${a}, +${b}…`,tens:`${+a*10} + ${b}`,grp:`${a} × ${b}`,share:`${a} ÷ ${b}`,cmp:`${a} ? ${b}`,pay:`= ${a}`}[o]||k; };
let sure='';
function family(){
  const T=S.lang==='en'?EN:TR, own=S.mode==='own', h=S.hist[S.level]||[], pc=(a,b)=>b?Math.round(a*100/b)+'%':'–', sw=(id,on,t,off)=>`<label class="sw"${off?' style="opacity:.45"':''}><input type="checkbox" data-k="${id}" ${on&&!off?'checked':''} ${off?'disabled':''}>${t}${off?' (20+)':''}</label>`;
  const hard=Object.entries(S.sums).filter(([,o])=>o.miss).sort((a,b)=>b[1].miss-a[1].miss).slice(0,6), p=$('ngFam');
  p.innerHTML=`<div class="rd-trow" style="justify-content:space-between"><h2>${T.title}</h2><span class="rd-trow"><button class="rd-tbtn" data-a="lang">${T.other}</button><button class="rd-tbtn main" data-a="close">✕ ${T.close}</button></span></div>
  <h3>${T.how}</h3><div class="rd-trow"><button class="rd-tbtn ${own?'':'on'}" data-a="level">${T.byLevel}</button><button class="rd-tbtn ${own?'on':''}" data-a="own">${T.own}</button></div>
  ${own?`<h3>${T.kinds}</h3><div class="rd-trow">${NG_OPS.map(o=>sw('ops.'+o,S.ops[o]!==false,T.ops[o],S.max<(NG_MIN[o]||0))).join('')}</div><h3>${T.max}</h3><div class="rd-trow">${[5,10,20,50,100].map(m=>`<button class="rd-tbtn ${S.max===m?'on':''}" data-a="max" data-v="${m}">${m}</button>`).join('')}</div>`
  :`<h3>${T.level}</h3><div class="lv">${NG_LEVELS.slice(1).map((l,i)=>{ const o=S.lv[i+1]||{n:0,first:0}; return `<button class="rd-tbtn ${S.level===i+1?'on':''}" data-a="lv" data-v="${i+1}">${i+1}. ${S.lang==='en'?l.en:l.tr}${o.n?` <small>(${pc(o.first,o.n)})</small>`:''}</button>`; }).join('')}</div><div class="rd-trow">${sw('auto',S.auto,T.auto)}</div>`}
  <h3>${T.games}</h3><div class="rd-trow">${NG_GAMES.map(g=>sw('games.'+g,S.games[g]!==false,T.g[g])).join('')}</div>
  <h3>${T.per}</h3><div class="rd-trow">${[5,8,10].map(m=>`<button class="rd-tbtn ${S.per===m?'on':''}" data-a="per" data-v="${m}">${m}</button>`).join('')}${sw('help',S.help,T.help)}</div>
  <h3>${T.prog}</h3><p>${T.solved}: <b>${S.solved}</b> · ${T.first}: <b>${pc(S.first,S.solved)}</b> · ${T.helped}: <b>${S.helped}</b>${own?'':` · ${T.last}: <b>${h.reduce((a,b)=>a+b,0)}/${h.length}</b>`}<br>${T.garden}: ${S.flowers} ${T.fl}, ${S.visitors.length} ${T.vi}, ${S.days.length} ${T.da}</p>
  <h3>${T.hard}</h3><p>${hard.length?hard.map(([k,o])=>`<b>${sumText(k)}</b> (${o.miss} ${T.times})`).join(' · '):T.none}</p>
  <div class="rd-trow"><button class="rd-tbtn warn" data-a="reset">${sure==='reset'?T.sure:T.reset}</button><button class="rd-tbtn warn" data-a="resetG">${sure==='resetG'?T.sure:T.resetG}</button></div><p class="rd-note" id="ngNote">${T.priv}</p>`;
  p.onchange=e=>{ const k=e.target.dataset.k; if(!k) return; const [a,b]=k.split('.'); if(b){ S[a][b]=e.target.checked; const all=a==='ops'?NG_OPS:NG_GAMES; if(all.every(x=>S[a][x]===false||(a==='ops'&&S.max<(NG_MIN[x]||0)))){ S[a][b]=true; e.target.checked=true; $('ngNote').textContent=T.one; } } else S[a]=e.target.checked; store(); };
  p.onclick=e=>{ const b=e.target.closest('button'); if(!b) return; const a=b.dataset.a, v=+b.dataset.v, y=p.scrollTop; if(a==='close'){ sure=''; $('ngFamily').classList.remove('show'); hub(); return; }
    if(a==='lang') S.lang=S.lang==='en'?'tr':'en'; if(a==='level'||a==='own') S.mode=a; if(a==='max') S.max=v; if(a==='per') S.per=v; if(a==='lv'){ S.level=v; S.open=Math.max(S.open,v); S.hist[v]=[]; }
    if(a==='reset'||a==='resetG'){ if(sure!==a) sure=a; else{ sure=''; if(a==='reset') Object.assign(S,{level:1,open:1,hist:{},lv:{},sums:{},solved:0,first:0,helped:0}); else Object.assign(S,{flowers:0,visitors:[],days:[]}); } } else sure=''; easy=0; slips=0; store(); family(); p.scrollTop=y; };
}
(function(){ const btn=$('ngFamBtn'); let t=null; const off=()=>{ clearTimeout(t); btn.classList.remove('holding'); }; btn.addEventListener('pointerdown',e=>{ e.preventDefault(); btn.classList.add('holding'); t=setTimeout(()=>{ off(); family(); $('ngFamily').classList.add('show'); $('ngFam').scrollTop=0; },3000); }); ['pointerup','pointerleave','pointercancel'].forEach(v=>btn.addEventListener(v,off)); btn.addEventListener('contextmenu',e=>e.preventDefault()); })();
$('ngPlay').onclick=()=>start(''); $('ngSpk').onclick=()=>{ if(asked) say(asked); };
window.addEventListener('resize',()=>{ if(current==='garden') bed($('ngBed')); if(current==='ng-play') bed($('ngBed2')); });
return {enter(id){ if(id==='garden'){ hub(); if(!_told.has('ngw')){ _told.add('ngw'); rdLater(()=>say('welcome',false),350); } } if(id==='ng-play'){ if(!R) start(''); else begin(); } if(id==='ng-free') free(); }, start, family, get S(){ return S; }, get q(){ return q; }, get R(){ return R; }, TXT, set(o){ Object.assign(S,o); store(); }};
})();
