/* ---------- Balloon Trip: rules (also used by the automatic tests) ---------- */
const BP_MODES=['color','number','rainbow','word','mix','giant'], BP_RAINBOW=['red','orange','yellow','green','blue','purple','pink'], BP_WORDS=['ada','cat','dog','sun','bus','hat','pig','bed','cup','fox','map','van'];
/* stop i of a trip; every trip to the moon is a little faster. speed: screens per second, gap: ms between balloons */
function bpStage(i,trip){ const t=Math.min(trip,5); return { mode:BP_MODES[i], speed:.165+.01*i+.016*t, gap:Math.max(620,1050-45*i-50*t), crow:i>0||trip>0, lose:i>0||trip>0, hits:Math.min(20,12+2*trip) }; }
/* The balloons wanted, in order. */
function bpSeq(mode,trip,rnd){ const r=rnd||Math.random, any=l=>l[Math.floor(r()*l.length)], other=(l,x)=>any(l.filter(y=>y!==x));
  if(mode==='color'){ const a=any(BP_RAINBOW), b=other(BP_RAINBOW,a); return [a,a,a,b,b,b].map(c=>({c})); }
  if(mode==='mix'){ const o=[]; for(let i=0;i<7;i++) o.push({c:other(BP_RAINBOW,i?o[i-1].c:'')}); return o; }
  if(mode==='rainbow') return BP_RAINBOW.map(c=>({c}));
  if(mode==='number'){ const k=trip%5, s=k===2?5+Math.floor(r()*9):1, f=[n=>n,n=>n,n=>s+n-1,n=>2*n,n=>10*n][k], len=[5,7,6,6,7][k]; return Array.from({length:len},(_,i)=>({t:String(f(i+1))})); }
  if(mode==='word') return [...BP_WORDS[trip%BP_WORDS.length]].map(x=>({t:x.toUpperCase()}));
  return []; }
const bpFits=(b,w)=>!!w&&(w.c?b.c===w.c:b.t===w.t);
/* A new balloon: the wanted one, or one that is clearly something else. */
function bpMake(seq,got,right,rnd){ const r=rnd||Math.random, any=l=>l[Math.floor(r()*l.length)], w=seq[got]; if(w.c) return right?{c:w.c}:{c:any(BP_RAINBOW.filter(c=>c!==w.c))};
  const c=any(BP_RAINBOW); if(right) return {c,t:w.t}; if(/\d/.test(w.t)){ const n=+w.t, l=seq.map(x=>+x.t).concat([n+1,n+2,Math.max(1,n-1),n+3]).filter(x=>x!==n&&x<=100); return {c,t:String(any(l))}; }
  const l=seq.map(x=>x.t).concat([...'ABCDEFGHKMNPRSTUZ']).filter(x=>x!==w.t); return {c,t:any(l)}; }
