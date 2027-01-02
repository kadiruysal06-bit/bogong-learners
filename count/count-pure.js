/* Count: numbers 1-20 with animal friends, and 1-100 over a hidden picture. Pure parts, tested in tests/count.test.mjs */
const CN_PETS=['let_elephant','pic_cat','let_bear','pic_duck','pic_frog','let_penguin','n_ladybird','pic_chick','let_koala','pic_pig','let_lion','n_butterfly','pic_dog','let_turtle','pic_crab','let_owl','n_bee','let_fox','pic_fish','let_snail'];
const CN_PICS=['frog3','fish4','fox2','bug2','bus1','pip3','duck4','van3','gift3','king3','buzz4','frost2'];
/* spots for n friends in rows of five; after ten a new group starts, so 13 looks like ten and three */
function cnRows(n){ const out=[]; for(let a=0;a<n;a+=5) out.push(Math.min(5,n-a)); return out; }
function cnLoad(t){ let o={}; try{ o=JSON.parse(t)||{}; }catch(e){} const ok=(a,m)=>[...new Set(Array.isArray(a)?a:[])].filter(n=>Number.isInteger(n)&&n>=1&&n<=m); return {won:ok(o.won,20),open:ok(o.open,100),pic:Number.isInteger(o.pic)&&o.pic>=0?o.pic%CN_PICS.length:0}; }
const cnNextUp=open=>{ for(let n=1;n<=100;n++) if(!open.includes(n)) return n; return 0; };
