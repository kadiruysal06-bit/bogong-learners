/* ---------- opening screen with its songs, and soft music for the painting pages ---------- */
const SONG=(key,vol,again)=>{ let src=null, gain=null, tmr=null, tok=0; const o={ on:()=>!!src||!!tmr,
    async play(ok,start,end){ const t=++tok; clearTimeout(tmr); tmr=null; const hit=await rdBuf(key()).catch(()=>null), c=rdCtx(); if(t!==tok||!hit||!c||!soundOn||!ok()) return; if(src) o.stop(.05,true); const n=c.createBufferSource(); n.buffer=hit.buf; gain=c.createGain(); gain.gain.setValueAtTime(again?.0001:vol,c.currentTime); if(again) gain.gain.linearRampToValueAtTime(vol,c.currentTime+1.2); n.connect(gain); gain.connect(c.destination);
      n.onended=()=>{ if(src!==n) return; src=null; if(end) end(); if(again) tmr=setTimeout(()=>{ tmr=null; if(ok()&&soundOn) o.play(ok); },again); }; src=n; n.start(); if(start) start(); },
    stop(s,keep){ if(!keep) tok++; clearTimeout(tmr); tmr=null; if(!src) return; const a=src, c=a.context, t=c.currentTime, g=gain.gain, v=g.value; src=null; g.cancelScheduledValues(t); g.setValueAtTime(v,t); g.linearRampToValueAtTime(0,t+s); try{ a.stop(t+s+.05); }catch(e){} } }; return o; };
const INTRO=(()=>{ const N=3, mem=k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } }, put=(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} };
  /* a different song at every opening: 1, 2, 3, 1 ... */
  const no=((+mem('ll_intro_song')||0)%N)+1; let box=null; const m=()=>document.getElementById('homeMascot'), calm=()=>m().classList.remove('dance'), song=SONG(()=>'intro_'+no,.6,0);
  function start(){ if(!box) return; const b=box; box=null; put('ll_intro_song',no); b.classList.add('bye'); setTimeout(()=>b.remove(),500); song.play(()=>current==='home',()=>m().classList.add('dance'),calm); }
  box=document.createElement('div'); box.className='intro'; box.innerHTML=`<div class="logo-big">${artImg('logo')}</div><div class="row2">${girl('wave')}<button class="intro-go" aria-label="Play"><svg viewBox="0 0 60 60"><path d="M12 6.500q0-5 4.500-2.500l38 22.500q4 2.500 0 5L16.500 54Q12 56.500 12 51.500z" fill="#fff"/></svg></button></div>`; document.body.appendChild(box); box.addEventListener('click',start); setTimeout(()=>{ rdBuf('intro_'+no).catch(()=>{}); },300);
  /* painting music: song 4, quiet, with its own button; the choice is remembered */
  let want=mem('ll_paint_music')!=='off'; const btn=document.getElementById('paintMusic'), here=()=>current==='coloring-draw'&&want&&!document.hidden, soft=SONG(()=>'paint_song',.3,2500);
  const show=()=>{ btn.classList.toggle('on',want); btn.classList.toggle('mute',!want); btn.setAttribute('aria-pressed',want); }; show();
  btn.onclick=()=>{ want=!want; put('ll_paint_music',want?'on':'off'); show(); if(want) soft.play(here); else soft.stop(.3); };
  document.getElementById('soundBtn').addEventListener('click',()=>{ if(!soundOn){ song.stop(.15); calm(); soft.stop(.15); } else if(here()) soft.play(here); });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden){ song.stop(.1); calm(); soft.stop(.1); } else if(here()&&soundOn) soft.play(here); });
  return { leave(id){ if(box){ box.remove(); box=null; } if(id!=='home'){ song.stop(.7); calm(); } if(id==='coloring-draw'){ if(want&&!soft.on()) soft.play(here); } else soft.stop(.6); }, get on(){ return song.on(); }, get paint(){ return soft.on(); }, get open(){ return !!box; }, no }; })();
