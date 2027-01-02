/* Music: notes, lessons, songs and judging. Pure functions, tested in tests/music.test.mjs */
const MU_NOTES=[{k:'c',m:60,abc:'C',do:'Do',col:'#e2506a'},{k:'d',m:62,abc:'D',do:'Re',col:'#ee8f2f'},{k:'e',m:64,abc:'E',do:'Mi',col:'#d3a30d'},{k:'f',m:65,abc:'F',do:'Fa',col:'#2ea878'},{k:'g',m:67,abc:'G',do:'Sol',col:'#2f8fd8'},{k:'a',m:69,abc:'A',do:'La',col:'#7a63dc'},{k:'b',m:71,abc:'B',do:'Si',col:'#c556ae'},{k:'C',m:72,abc:'C',do:'Do',col:'#e2506a'}];
const MU_SHARPS=[{m:61,at:1},{m:63,at:2},{m:66,at:4},{m:68,at:5},{m:70,at:6}];
const muNote=m=>MU_NOTES.find(n=>n.m===m), muKey=k=>MU_NOTES.find(n=>n.k===k).m;
const MU_ROOMS=['notes','listen','songs','rhythm','free'];
const MU_LESSONS={
  notes:[{id:'n1',name:'C  D  E',pool:'cde',n:6,col:'#2ea878'},{id:'n2',name:'F  G',pool:'cdefg',must:'fg',n:7,col:'#ee8f2f'},{id:'n3',name:'A  B  C',pool:'gabC',must:'abC',n:7,col:'#7a63dc'},{id:'n4',name:'Up and down',seq:'cdefgabCbagfedc',col:'#e2506a'},{id:'n5',name:'Read the note',pool:'cdefgabC',n:8,read:1,col:'#2f8fd8'}],
  listen:[{id:'l1',name:'Low or high?',lowhigh:1,n:6,col:'#ee8f2f'},{id:'l2',name:'Two sounds',pool:'cg',only:1,n:6,col:'#2ea878'},{id:'l3',name:'Three sounds',pool:'ceg',only:1,n:6,col:'#2f8fd8'},{id:'l4',name:'Five sounds',pool:'cdefg',only:1,n:7,col:'#7a63dc'},{id:'l5',name:'Sound detective',pool:'cdefgabC',n:8,col:'#c556ae'}],
  rhythm:[{id:'r1',name:'Turtle',beats:[1,1,1],bpm:60,col:'#2ea878'},{id:'r2',name:'Rabbit',beats:[1,1,1],bpm:96,col:'#ee8f2f'},{id:'r3',name:'Butterfly',beats:[1,1,1],bpm:150,col:'#c556ae'},{id:'r4',name:'Slow, quick-quick',beats:[1,.5,.5,1],bpm:72,col:'#2f8fd8'},{id:'r5',name:'Marching band',beats:[.5,.5,1,.5,.5,1],bpm:76,col:'#7a63dc'}],
  /* note + beats (1 when left out) + / + syllable. A new line is a new phrase. All tunes and words are traditional or by us. */
  songs:[
    {id:'s1',name:'Tiny Steps',bpm:100,col:'#e2506a',own:1,t:'c d e d c2'},
    {id:'s2',name:'Flying Moth',bpm:100,col:'#7a63dc',own:1,t:'e g f d e c2'},
    {id:'s3',name:'Hot Cross Buns',bpm:96,col:'#ee8f2f',t:'e/Hot d/cross c2/buns!\ne/Hot d/cross c2/buns!\nc.5/One c.5/a c.5/pen- c.5/ny d.5/two d.5/a d.5/pen- d.5/ny\ne/Hot d/cross c2/buns!'},
    {id:'s4',name:'Mary Had a Little Lamb',bpm:108,col:'#2f8fd8',t:'e1.5/Ma- d.5/ry c/had d/a e/lit- e/tle e2/lamb\nd/lit- d/tle d2/lamb e/lit- g/tle g2/lamb\ne1.5/Ma- d.5/ry c/had d/a e/lit- e/tle e/lamb e/its\nd/fleece d/was e/white d/as c4/snow'},
    {id:'s5',name:'Twinkle, Twinkle',bpm:104,col:'#d3a30d',t:'c/Twin- c/kle g/twin- g/kle a/lit- a/tle g2/star\nf/How f/I e/won- e/der d/what d/you c2/are\ng/Up g/a- f/bove f/the e/world e/so d2/high\ng/Like g/a f/dia- f/mond e/in e/the d2/sky\nc/Twin- c/kle g/twin- g/kle a/lit- a/tle g2/star\nf/How f/I e/won- e/der d/what d/you c2/are'},
    {id:'s6',name:'The ABC Song',bpm:104,col:'#2ea878',t:'c/A c/B g/C g/D a/E a/F g2/G\nf/H f/I e/J e/K d.5/L d.5/M d.5/N d.5/O c2/P\ng/Q g/R f2/S e/T e/U d2/V\ng2/W f2/X e/Y e/and d2/Z\nc/Now c/I g/know g/my a/A a/B g2/Cs\nf/Next f/time e/won\'t e/you d/sing d/with c2/me?'},
    {id:'s7',name:'Row Your Boat',bpm:112,col:'#2f8fd8',t:'c1.5/Row, c1.5/row, c/row d.5/your e1.5/boat\ne/gent- d.5/ly e/down f.5/the g3/stream\nC.5/Mer- C.5/ri- C.5/ly, g.5/mer- g.5/ri- g.5/ly, e.5/mer- e.5/ri- e.5/ly, c.5/mer- c.5/ri- c.5/ly,\ng/life f.5/is e/but d.5/a c3/dream'},
    {id:'s8',name:'London Bridge',bpm:112,col:'#c556ae',t:'g1.5/Lon- a.5/don g/Bridge f/is e/fall- f/ing g2/down\nd/fall- e/ing f2/down e/fall- f/ing g2/down\ng1.5/Lon- a.5/don g/Bridge f/is e/fall- f/ing g2/down\nd2/my g2/fair e/la- c3/dy'},
    {id:'s9',name:'Old MacDonald',bpm:116,col:'#2ea878',t:'f/Old f/Mac- f/Don- c/ald d/had d/a c2/farm\na/E a/I g/E g/I f2/O\nc/And f/on f/that f/farm c/he d/had d/a c2/cow\na/E a/I g/E g/I f2/O'},
    {id:'s10',name:'Jingle Bells',bpm:132,col:'#e2506a',t:'e/Jin- e/gle e2/bells e/jin- e/gle e2/bells\ne/jin- g/gle c1.5/all d.5/the e4/way\nf/Oh f/what f1.5/fun f.5/it f/is e/to e/ride e.5/in e.5/a\ng/one- g/horse f/o- d/pen c4/sleigh'},
    {id:'s11',name:'Ode to Joy',bpm:116,col:'#7a63dc',t:'e e f g g f e d\nc c d e e1.5 d.5 d2\ne e f g g f e d\nc c d e d1.5 c.5 c2'},
    {id:'s12',name:'Rainbow Run',bpm:120,col:'#ee8f2f',own:1,t:'C g b f a e d c2'}]};
function muSong(s){ return s.t.split('\n').map(l=>l.trim().split(/\s+/).map(w=>{ const m=/^([cdefgabC])([\d.]*)(?:\/(.+))?$/.exec(w); if(!m) throw new Error('song '+s.id+': '+w); return {m:muKey(m[1]),d:m[2]?+m[2]:1,s:m[3]||''}; })); }
/* song cards: one picture for each song, so a child who cannot read can find it */
const MU_SONG_PIC={s1:'sng_steps',s2:'pic_moth',s3:'pic_bun',s4:'sng_lamb',s5:'sng_twinkle',s6:'ic_letters',s7:'sng_boat',s8:'sng_bridge',s9:'let_cow',s10:'pic_bell',s11:'feel_happy',s12:'sng_rainbow'};
/* the first line of a song as [pitch, ms]: a very short first line takes the next one too, never longer than max ms */
function muPreview(s,max){ max=max||6000; const ms=n=>n.d*60000/s.bpm, out=[]; let t=0;
  for(const line of muSong(s)){ const len=line.reduce((a,n)=>a+ms(n),0); if(out.length&&(t>=3500||t+len>max)) break; for(const n of line){ if(t+ms(n)>max) return out; out.push([n.m,ms(n)]); t+=ms(n); } } return out; }
/* questions: every note of the pool comes, no note twice in a row; notes in "must" come first */
function muAsk(l,rnd){ rnd=rnd||Math.random; if(l.seq) return [...l.seq].map(muKey); const mix=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  const pool=[...l.pool], out=[]; let bag=mix(l.must?[...l.must]:pool);
  while(out.length<l.n){ if(!bag.length) bag=mix(pool); let i=bag.findIndex(k=>k!==out[out.length-1]); if(i<0){ bag=mix(pool); continue; } out.push(bag.splice(i,1)[0]); } return out.map(muKey); }
function muLowHigh(n,rnd){ rnd=rnd||Math.random; const out=[]; for(let i=0;i<n;i++){ let h=rnd()<.5; if(i>1&&out[i-1].hi===h&&out[i-2].hi===h) h=!h; const near=i>=n/2; out.push({hi:h,m:h?(near?72:84)+Math.floor(rnd()*4):(near?48:36)+Math.floor(rnd()*5)}); } return out; }
/* taps: times in ms. ok / slower / faster / uneven */
function muJudge(taps,beats,bpm,easy){ const goal=60000/bpm, gaps=taps.slice(1).map((t,i)=>t-taps[i]); if(gaps.length!==beats.length) return 'uneven'; const beat=(taps[taps.length-1]-taps[0])/beats.reduce((a,b)=>a+b,0), tol=(easy?.42:.3), tempo=(easy?.3:.21);
  const even=gaps.every((g,i)=>Math.abs(g-beats[i]*beat)<=tol*beats[i]*beat); if(beat<goal*(1-tempo)) return 'slower'; if(beat>goal*(1+tempo)) return 'faster'; return even?'ok':'uneven'; }
const muStars=slips=>slips<=1?3:slips<=4?2:1;
