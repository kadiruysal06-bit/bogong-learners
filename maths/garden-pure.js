/*NG-PURE-START*/
/* Number Garden: levels and question maker. Pure functions, tested in tests/garden.test.mjs. */
const NG_LEVELS=[null,
  {max:5,  ops:['add'],          en:'Add, up to 5',               tr:'Toplama, 5\'e kadar'},
  {max:10, ops:['add'],          en:'Add, up to 10',              tr:'Toplama, 10\'a kadar'},
  {max:5,  ops:['sub'],          en:'Take away, within 5',        tr:'Çıkarma, 5 içinde'},
  {max:10, ops:['sub'],          en:'Take away, within 10',       tr:'Çıkarma, 10 içinde'},
  {max:10, ops:['add','sub'],    en:'Add and take away, to 10',   tr:'Toplama ve çıkarma, 10 içinde'},
  {max:10, ops:['miss'],         en:'Make ten, missing number',   tr:'10\'u tamamlama, eksik sayı'},
  {max:20, ops:['add'],          en:'Add, up to 20',              tr:'Toplama, 20\'ye kadar'},
  {max:20, ops:['sub'],          en:'Take away, within 20',       tr:'Çıkarma, 20 içinde'},
  {max:20, ops:['dbl','half'],   en:'Doubles and halves',         tr:'İki katı ve yarısı'},
  {max:50, ops:['skip'],         en:'Count by 2, 5 and 10',       tr:'2\'şer, 5\'er, 10\'ar sayma'},
  {max:100,ops:['tens'],         en:'Tens and ones, to 100',      tr:'Onluk ve birlik, 100\'e kadar'},
  {max:20, ops:['grp','share'],  en:'Equal groups and sharing',   tr:'Eşit gruplar ve paylaştırma'}
];
const NG_TOP=NG_LEVELS.length-1;
/* what each game can show */
const NG_CAN={basket:['add','sub','tens'],abacus:['add','sub'],hop:['add','sub','skip'],scale:['miss','cmp'],
  story:['add','sub','dbl','half'],share:['grp','share'],shop:['pay'],numbers:['add','sub','miss','dbl','half','skip','tens','grp','share']};
const NG_GAMES=['basket','abacus','hop','scale','story','share','shop'];
const NG_OPS=['add','sub','miss','dbl','half','skip','tens','grp','share'];
/* the games a kind of sum is practised in: first with the hands, then with pictures, then numbers alone */
const NG_PATH={add:['basket','abacus','hop','story','numbers'],sub:['basket','abacus','story','hop','numbers'],miss:['scale','scale','numbers'],dbl:['story','numbers'],half:['story','numbers'],
  skip:['hop','hop','numbers'],tens:['basket','basket','numbers'],grp:['share','share','numbers'],share:['share','share','numbers']};
const ngInt=(lo,hi,r)=>lo+Math.floor((r||Math.random)()*(hi-lo+1));
/* three different answers; the right one is equally often the smallest, the middle or the biggest */
function ngChoices(ans,r,step){
  r=r||Math.random; step=step||1; const low=step===1?0:step; let k=Math.floor(r()*3); while(ans-k*step<low) k--;
  const c=[0,1,2].map(i=>ans+(i-k)*step);
  for(let i=2;i>0;i--){ const j=Math.floor(r()*(i+1)); [c[i],c[j]]=[c[j],c[i]]; }
  return c;
}
/* o: {op, max, support}. support = easier numbers after two slips. */
function ngMakeQ(o,r){
  r=r||Math.random; const op=o.op; let max=o.max||10; if(o.support) max=Math.max(op==='tens'?20:5,Math.ceil(max*.6));
  const big=!o.support&&r()<.65; let a,b,c,ans,step=1;
  if(op==='add'){
    const s=ngInt(big?Math.max(2,Math.floor(max*.55)):2,max,r), t=max>20?s-1:10;
    a=ngInt(Math.max(1,s-t),Math.min(t,s-1),r); b=s-a; if(max>20&&b>10){ b=ngInt(1,10,r); a=s-b; } ans=s;
  }else if(op==='sub'){ a=ngInt(big?Math.max(2,Math.floor(max*.55)):2,max,r); b=ngInt(1,Math.min(a-1,10),r); ans=a-b;
  }else if(op==='miss'){ c=max<=5?5:(max<=10?(r()<.75?10:ngInt(5,9,r)):(r()<.5?10:ngInt(11,Math.min(max,20),r))); a=ngInt(Math.max(1,c-10),c-1,r); ans=c-a; b=ans;
  }else if(op==='dbl'){ a=ngInt(1,Math.floor(Math.min(max,20)/2),r); b=a; ans=2*a;
  }else if(op==='half'){ b=ngInt(1,Math.floor(Math.min(max,20)/2),r); a=2*b; ans=b;
  }else if(op==='skip'){ const steps=max<20?[2]:[2,5,10].filter(s=>s*5<=Math.max(max,20)); step=steps[Math.floor(r()*steps.length)]; const top=Math.floor(Math.min(max,step*10)/step), first=ngInt(1,Math.max(1,top-4),r); a=step*first; b=step; c=ngInt(2,4,r); ans=a+step*c;
  }else if(op==='tens'){ max=Math.max(20,max); const t=ngInt(1,Math.max(1,Math.floor((max-1)/10)),r); a=t; b=ngInt(0,Math.min(9,max-10*t),r); ans=10*t+b;
  }else if(op==='grp'){ a=ngInt(2,max<=10?3:4,r); b=ngInt(2,Math.max(2,Math.min(5,Math.floor(Math.min(max,20)/a))),r); if(a*b>max){ a=2; b=Math.max(2,Math.floor(max/2)); } ans=a*b;
  }else if(op==='share'){ b=ngInt(2,max<=10?3:4,r); ans=ngInt(1,Math.max(1,Math.min(5,Math.floor(Math.min(max,20)/b))),r); a=ans*b;
  }else if(op==='cmp'){ const m=Math.min(max,10); a=ngInt(1,m,r); b=r()<.2?a:ngInt(1,m,r); ans=a>b?'l':a<b?'r':'e';
  }else if(op==='pay'){ a=ngInt(2,Math.min(max,20),r); b=0; ans=a;
  }else throw new Error('unknown sum '+op);
  const q={op,a,b,ans,step,max:o.max||10,support:!!o.support}; if(c!=null) q.c=c;
  q.choices=op==='cmp'?['l','e','r']:op==='pay'?[]:ngChoices(ans,r,op==='skip'?step:1);
  q.key=op+' '+a+' '+b+(c!=null?' '+c:'');
  return q;
}
/* tens and counting in steps need numbers up to 20 at least */
const NG_MIN={tens:20,skip:20};
/* What to practise now: the level, or the family's own choice. */
function ngContext(s){
  if(s.mode==='own'){ const ops=NG_OPS.filter(o=>(!s.ops||s.ops[o]!==false)&&(s.max||10)>=(NG_MIN[o]||0)); return {ops:ops.length?ops:['add'],max:s.max||10,level:0}; }
  const L=NG_LEVELS[Math.min(NG_TOP,Math.max(1,s.level||1))]; return {ops:L.ops,max:L.max,level:s.level||1};
}
const ngOpen=(s,g)=>!s.games||s.games[g]!==false;
/* the biggest number a game can show on the screen */
function ngShow(game,op,max){ if(game==='numbers') return max; if(op==='tens'||op==='skip') return max; if(game==='story') return Math.min(max,op==='dbl'||op==='half'?20:12); return Math.min(max,20); }
function ngOpsFor(game,s){
  const c=ngContext(s), fit=c.ops.filter(o=>NG_CAN[game].includes(o)); if(fit.length&&!(game==='scale'&&!fit.includes('miss'))) return fit;
  if(game==='scale') return (c.level?c.level>=5:c.max>=10)?['cmp','miss']:['cmp']; if(game==='shop') return ['pay']; if(game==='share') return (c.level?c.level>=9:true)?['grp','share']:['share'];
  return (c.level?c.level>=3:true)?['add','sub']:['add'];
}
/* One round: n questions. game = one game only, or empty for the garden path (hands, beads, pictures, numbers). */
function ngPlan(s,game,n,r){
  r=r||Math.random; const c=ngContext(s), out=[];
  for(let i=0;i<n;i++){
    if(game){ const ops=ngOpsFor(game,s), op=ops[Math.floor(r()*ops.length)]; out.push({game,op,max:ngShow(game,op,c.max)}); continue; }
    const op=c.ops[i%c.ops.length], path=NG_PATH[op].filter(g=>g==='numbers'||(ngOpen(s,g)&&ngShow(g,op,c.max)>0));
    const g=path[Math.min(path.length-1,Math.floor(i*path.length/n))]; out.push({game:g,op,max:ngShow(g,op,c.max)});
  }
  return out;
}
/* Next level: eight of the last ten right at the first try. */
const ngReady=h=>h.length>=10&&h.slice(-10).reduce((a,b)=>a+b,0)>=8;
/*NG-PURE-END*/
