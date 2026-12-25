// Optional browser-like run of every Reading game (needs: npm install jsdom).
// Usage: node tests/smoke-jsdom.cjs [index.html]
// Headless smoke test: load index.html in jsdom, walk every Reading screen, answer questions.
const {JSDOM}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2]||require('path').join(__dirname,'..','index.html'),'utf8');
const errors=[];
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/',
  beforeParse(w){
    w.HTMLMediaElement.prototype.play=function(){ return Promise.reject(new Error('no audio')); };
    w.HTMLMediaElement.prototype.load=function(){ setTimeout(()=>this.onerror&&this.onerror(),5); };
    w.HTMLElement.prototype.setPointerCapture=function(){};
    w.HTMLCanvasElement.prototype.getContext=function(){ return new Proxy({},{get:(t,k)=>k==='getImageData'?()=>({data:new Uint8ClampedArray(4)}):(typeof k==='string'?(()=>{}):undefined)}); };
    w.HTMLElement.prototype.animate=function(){ return {}; };
    w.speechSynthesis={speak(u){ w.__spoken.push(u.text); setTimeout(()=>u.onend&&u.onend(),5); },cancel(){}};
    w.SpeechSynthesisUtterance=function(t){ this.text=t; };
    w.__spoken=[];
    w.addEventListener('error',e=>errors.push(e.message));
  }});
const w=dom.window;
const E=x=>w.eval(x);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  await sleep(50);
  const $=s=>w.document.querySelector(s);
  w.go('reading'); console.log('hub badge:', $('#rdStepBadge').textContent.slice(0,20));
  for(const step of [1,4,8,10,13]){
    E("RD").step=step;
    for(const g of ['hunt','read','train','build','tricky','clap']){
      w.go(g==='tricky'?'rd-tricky':'rd-'+g); if(g==='tricky') w.rdStart('tricky');
      for(let q=0;q<5;q++){
        await sleep(20);
        const el=w.document.getElementById(E("RD_GAME_EL")[g]);
        if(g==='train'){ // finish the blend by calling the engine auto slide
          w.document.getElementById('rdEngine').click(); await sleep(3700);
          const ok=el.querySelector('[data-ok="true"]'); if(ok){ const n=el.querySelectorAll('.rd-choice').length; if(n!==3) errors.push('train choices '+n); ok.click(); }
          await sleep(1700); continue; }
        if(g==='build'){ const word=E("RD").hist.build.slice(-1)[0]; const W=E("RD_WORD")[word];
          for(const gr of W.g){ const t=[...el.querySelectorAll('.rd-tile:not(.used)')].find(t=>t.dataset.g===gr);
            if(!t){ errors.push('missing tile '+gr+' for '+word); break; }
            t.dispatchEvent(new w.MouseEvent('pointerdown',{clientX:0,clientY:0,bubbles:true})); t.dispatchEvent(new w.MouseEvent('pointerup',{clientX:0,clientY:0,bubbles:true})); await sleep(5); }
          await sleep(3600); continue; }
        if(g==='clap'){ const word=E("RD").hist.clap.slice(-1)[0]; const n=E("RD_CLAP")[word].length; const d=w.document.getElementById('rdDrum');
          for(let i=0;i<n;i++) d.dispatchEvent(new w.MouseEvent('pointerdown',{bubbles:true}));
          await sleep(1800+n*600+1600); continue; }
        const ch=[...el.querySelectorAll('.rd-choice')];
        if(ch.length!==3) errors.push(g+' step'+step+' choices='+ch.length);
        // one wrong first, then right
        const bad=ch.find(c=>c.dataset.ok!=='true'); if(bad) bad.click(); await sleep(50);
        const ok=el.querySelector('[data-ok="true"]'); ok.click(); await sleep(g==='read'?2500:1600);
      }
      const done=w.document.getElementById(E("RD_GAME_EL")[g]).querySelector('.rd-done');
      if(!done||!done.classList.contains('show')) errors.push(`${g} step${step}: round did not finish`);
    }
  }
  // books
  E("RD").step=13; w.go('rd-books'); const covers=w.document.querySelectorAll('.rd-cover'); console.log('covers',covers.length,'locked',w.document.querySelectorAll('.rd-cover.locked').length);
  covers[2].click(); await sleep(10); for(let i=0;i<4;i++){ w.document.getElementById('rdNextP').click(); await sleep(10); }
  if(!w.document.getElementById('rdBookEnd').classList.contains('show')) errors.push('book end not shown');
  w.document.querySelector('.rd-sword').click(); await sleep(1000);
  E("RD").step=1; w.go('rd-books'); console.log('locked at step1:', w.document.querySelectorAll('.rd-cover.locked').length);
  // teacher
  w.go('reading'); w.rdTeacherOpen(); await sleep(400);
  console.log('teacher:', w.document.getElementById('rdSoundCount').textContent, '| step buttons', w.document.querySelectorAll('.rd-stepbtn').length);
  w.document.querySelectorAll('.rd-stepbtn')[5].click(); console.log('saved step', w.localStorage.getItem('ll_reading_step'));
  // old sections still work
  for(const id of ['letters-learn','letters-hunt','numbers-count','numbers-hunt','feelings-checkin','feelings-match','home']){ w.go(id); }
  const spokenPh=w.__spoken.filter(t=>/^[a-z]{1,2}$/.test(t)&&!['a','i','up','it','in','at','an','on'].includes(t));
  console.log('spoken sample:', w.__spoken.slice(0,12).join(' | '));
  console.log('ERRORS', errors.length? errors : 'none');
  process.exit(0);
})();
