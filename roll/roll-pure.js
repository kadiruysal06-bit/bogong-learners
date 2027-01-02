/* ---------- Roll & Grow: rules (also used by the automatic tests) ----------
   A ball rolls down a garden path. Rolling into a ball with the same number makes it one bigger: 1+1 makes 2, 2+2 makes 3...
   Every number has its own colour and its own dots (a ten frame: five on top, the rest under), so she can match by colour, by counting or by reading.
   World units: the path goes from x=-1 to x=1, z is the distance in front of her ball. */
const RR_LANES=[-0.62,0,0.62], RR_R=0.22, RR_FAR=34, RR_MAXX=0.72, RR_KEY='ll_roll_v1';
const RR_COLORS=['#cccccc','#ff8a1f','#2fbf4f','#2f80ff','#9b5cf6','#ff4fa3','#f5b800','#ef4444','#14b8a6','#a0652b','#ffb300'];   /* 1 orange, 2 green, 3 blue, 4 purple, 5 pink, 6 yellow, 7 red, 8 teal, 9 brown, 10 gold */
const RR_LEVELS=[
  {goal:3, dis:1, rock:0,   speed:3.3, gap:10,  help:true},
  {goal:4, dis:1, rock:.3,  speed:3.6, gap:9.5, help:true},
  {goal:5, dis:2, rock:.35, speed:3.9, gap:9,   help:false},
  {goal:7, dis:2, rock:.4,  speed:4.2, gap:8.6, help:false},
  {goal:10,dis:2, rock:.45, speed:4.5, gap:8.2, help:false}];
/* level i of round r: every round after the first is a little faster, with a few more rocks */
function rrLevel(i,round){ const k=((i%5)+5)%5, b=RR_LEVELS[k], r=Math.max(0,Math.min(round||0,6)); return Object.assign({},b,{i:k,round:r,speed:Math.min(6,b.speed+.25*r),rock:Math.min(.8,b.rock+.05*r)}); }
const rrColor=v=>RR_COLORS[Math.max(1,Math.min(10,v|0))];
/* the dots on a ball, in a box from -1 to 1: one row of up to five, the rest in a second row (a ten frame) */
function rrDots(n){ n=Math.max(0,Math.min(10,n|0)); const out=[], rows=n>5?[5,n-5]:[n];
  rows.forEach((m,ri)=>{ for(let c=0;c<m;c++) out.push([(c-(m-1)/2)*.4, rows.length>1?(ri?.5:-.5):0]); }); return out; }
/* world radius of her ball: it grows a little with each number */
const rrSize=p=>RR_R*(1+.05*(Math.max(1,p)-1));
/* what a ball does when she rolls into it: the same number joins and grows, anything else is pushed aside */
function rrMerge(p,v,goal){ return v===p&&p<goal&&p<10?p+1:p; }
/* a rock takes one number away, never below 1 */
const rrBump=p=>Math.max(1,p-1);
/* perspective: where a point of the path is on the screen. V: {W,H,hz (horizon y),g (y of her ball),half (half path width at her ball),D} */
function rrProj(V,x,z){ const s=V.D/(V.D+Math.max(z,-V.D*.7)); return {x:V.W/2+x*V.half*s, y:V.hz+(V.g-V.hz)*s, s}; }
const rrPick=(l,r)=>l[Math.floor((r||Math.random)()*l.length)];
/* a row of balls: one with the number she needs (t), and 1 or 2 others that are clearly different */
function rrRow(target,L,rnd){ const r=rnd||Math.random, lanes=[0,1,2].sort(()=>r()-.5), top=Math.min(10,Math.max(L.goal,target+1));
  const near=[target-2,target-1,target+1,target+2,target+1].filter(v=>v>=1&&v<=top&&v!==target), all=[]; for(let v=1;v<=top;v++) if(v!==target) all.push(v);
  const row=[{lane:lanes[0],v:target,t:true}]; for(let k=1;k<=L.dis;k++){ let v, tries=0; do{ v=rrPick(r()<.7&&near.length?near:all,r); }while(row.some(o=>o.v===v)&&++tries<8); row.push({lane:lanes[k],v,t:false}); }
  return row; }
/* a new level */
function rrNew(L,rnd){ const S={L, p:1, px:0, tx:0, t:0, odo:0, dist:0, wait:1.2, objs:[], row:0, gate:false, won:false, misses:0, bumps:0, merges:0, rnd:rnd||Math.random};
  let z=12; for(;z<=RR_FAR;z+=L.gap) rrSpawn(S,z); S.dist=z-RR_FAR; return S; }   /* the first rows are already on the path, the first one close */
const rrAhead=S=>S.objs.filter(o=>o.kind==='ball'&&o.t&&!o.hit&&o.z>0).sort((a,b)=>a.z-b.z);
/* After a miss, a rock or a lucky join, the rows still far away change to the numbers she needs next.
   Near rows stay as they are (she can see them), they just stop counting as her next number. */
function rrRetarget(S){ const L=S.L; let i=0;
  for(const o of rrAhead(S)){ const want=S.p+i;
    if(want>=L.goal){ o.t=false; continue; }
    if(o.v===want){ i++; continue; }
    if(o.z>RR_FAR*.5){ o.v=want; for(const x of S.objs) if(x!==o&&x.kind==='ball'&&x.row===o.row&&x.v===want) x.v=want+1<=Math.max(L.goal,want+1)&&want+1<=10?want+1:Math.max(1,want-1); i++; }
    else o.t=false; } }
function rrSpawn(S,z){ const L=S.L, r=S.rnd; z=z||RR_FAR;
  if(S.p>=L.goal){ if(!S.gate){ S.gate=true; S.objs=S.objs.filter(o=>o.kind!=='rock'||o.z<6); S.objs.push({kind:'gate',x:0,z:Math.min(RR_FAR,Math.max(9,...S.objs.filter(o=>o.kind==='ball').map(o=>o.z+3)))}); return 'gate'; } return null; }   /* the arch comes soon after the last row; rocks far away go */
  const target=S.p+rrAhead(S).length;
  let free=[0,1,2]; if(target<L.goal){ S.row++; const row=rrRow(target,L,r); free=free.filter(k=>k!==row[0].lane); for(const b of row) S.objs.push({kind:'ball',x:RR_LANES[b.lane],z,v:b.v,t:b.t,row:S.row,vx:0}); }
  /* a rock sits just before a row, never in front of the ball she needs */
  if(L.rock>0&&z-L.gap/2>4&&r()<L.rock) S.objs.push({kind:'rock',x:RR_LANES[rrPick(free,r)],z:z-L.gap/2,vx:0});
  return 'row'; }
/* Move the world on by dt seconds. Gives what happened: merge, nudge, bump, miss, gate, win. */
function rrStep(S,dt){ const L=S.L, ev=[]; if(S.won) return ev; dt=Math.max(0,Math.min(dt,.1)); S.t+=dt;
  S.px+=(S.tx-S.px)*Math.min(1,dt*14);
  if(S.wait>0){ S.wait-=dt; return ev; }
  const dz=L.speed*dt; S.odo+=dz;
  for(const o of S.objs){ o.pz=o.z; o.z-=dz; if(o.vx){ o.x+=o.vx*dt; o.vx*=Math.pow(.2,dt); } }
  for(const o of S.objs){ if(o.hit||!(o.pz>0&&o.z<=0)) continue;
    if(o.kind==='gate'){ o.hit='pass'; S.won=true; ev.push({type:'win'}); break; }
    const d=Math.abs(o.x-S.px);
    if(o.kind==='rock'){ if(d<rrSize(S.p)+.13&&!S.gate){ o.hit='bump'; o.vx=(o.x<S.px?-1:1)*.6; const was=S.p; S.p=rrBump(S.p); S.bumps++; ev.push({type:'bump',lost:was>S.p?was:0,x:o.x}); rrRetarget(S); } continue; }
    if(d<rrSize(S.p)+RR_R*.9){ const n=rrMerge(S.p,o.v,L.goal);
      if(n>S.p){ S.p=n; o.hit='merge'; S.merges++; ev.push({type:'merge',v:n,x:o.x}); rrRetarget(S); }
      else { o.hit='nudge'; o.vx=(o.x<S.px?-1:1)*2.2; ev.push({type:'nudge',v:o.v,x:o.x}); } }
    else if(o.t){ o.hit='miss'; S.misses++; ev.push({type:'miss',v:o.v}); rrRetarget(S); } }
  S.objs=S.objs.filter(o=>o.z>-1&&o.hit!=="merge");   /* what she has passed fades away at once */
  if(S.p>=L.goal&&!S.gate){ rrSpawn(S); ev.push({type:'gate'}); }
  else if(!S.gate){ S.dist-=dz; if(S.dist<=0){ S.dist+=L.gap; rrSpawn(S); } }
  return ev; }
/* saved progress: next level and round */
function rrLoad(o){ const lv=o&&Number.isInteger(o.lv)&&o.lv>=0&&o.lv<5?o.lv:0, round=o&&Number.isInteger(o.round)&&o.round>=0?Math.min(o.round,99):0; return {lv,round}; }
const rrNext=s=>s.lv>=4?{lv:0,round:s.round+1}:{lv:s.lv+1,round:s.round};
