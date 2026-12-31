/* ---------- Bird Catch: rules (also used by the automatic tests) ---------- */
/* Level n = presents opened so far. need: birds for one present. The others are there to be left alone. */
function bcLevel(n){ const k=Math.min(n,6); return { need:[5,6,6,7,7,8,8][k], bird:4, butterfly:[1,1,2,1,2,2,2][k], crow:[0,1,1,1,1,2,2][k], bee:[0,0,0,1,1,1,2][k], speed:1+k*.07 }; }
/* What a touch does to the basket. */
function bcTouch(kind,have,need){ if(kind==='bird') return Math.min(need,have+1); if(kind==='gold') return Math.min(need,have+3); if(kind==='crow') return Math.max(0,have-1); return have; }
/* The next surprise: one she does not have yet; when all are found, any of them. */
function bcPrize(all,have,last,rnd){ const r=rnd||Math.random; let l=all.filter(x=>!have.includes(x)); if(!l.length) l=all.filter(x=>x!==last); return l[Math.floor(r()*l.length)]; }
