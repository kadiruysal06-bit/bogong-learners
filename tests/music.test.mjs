// Music room: songs, questions and judging. Run: node --test tests/music.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'), src=fs.readFileSync(path.join(root,'music/music-pure.js'),'utf8'), html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const M=new Function(src+';return {MU_NOTES,MU_LESSONS,muSong,muAsk,muLowHigh,muJudge,muStars,muKey}')();
test('index.html holds the same music files',()=>{ for(const f of ['music-pure.js','music.js','music.css','music.html']) assert.ok(html.includes(fs.readFileSync(path.join(root,'music',f),'utf8')),f); });
test('every song can be played on the eight keys and phrases are short',()=>{ for(const s of M.MU_LESSONS.songs) for(const l of M.muSong(s)){ assert.ok(l.length<=12,s.id); for(const n of l) assert.ok(M.MU_NOTES.some(x=>x.m===n.m)&&n.d>0,s.id); } });
test('known tunes: whole bars',()=>{ const beats=id=>M.muSong(M.MU_LESSONS.songs.find(s=>s.id===id)).map(l=>l.reduce((a,n)=>a+n.d,0));
  assert.deepEqual(beats('s5'),[8,8,8,8,8,8]); assert.deepEqual(beats('s6'),[8,8,8,8,8,8]); assert.deepEqual(beats('s4'),[8,8,8,8]); assert.deepEqual(beats('s3'),[4,4,4,4]); assert.deepEqual(beats('s8'),[8,8,8,8]); assert.deepEqual(beats('s10'),[8,8,8,8]); assert.deepEqual(beats('s11'),[8,8,8,8]); assert.deepEqual(beats('s7'),[6,6,6,6]); });
test('questions: right notes, never the same twice in a row, new notes first',()=>{ for(const l of [...M.MU_LESSONS.notes,...M.MU_LESSONS.listen].filter(l=>l.pool)) for(let k=0;k<300;k++){ const q=M.muAsk(l); assert.equal(q.length,l.n); q.forEach((m,i)=>{ assert.ok([...l.pool].map(M.muKey).includes(m)); assert.notEqual(m,q[i-1]); }); if(l.must) assert.deepEqual(q.slice(0,l.must.length).sort(),[...l.must].map(M.muKey).sort()); }
  for(let k=0;k<300;k++) for(const x of M.muLowHigh(6)) assert.ok(x.hi?x.m>=72:x.m<=52); });
test('rhythm: only the right speed and an even beat pass',()=>{ const R=M.MU_LESSONS.rhythm, tap=(b,bpm,f=()=>0)=>{ let t=0; const o=[0]; b.forEach((x,i)=>{ t+=x*60000/bpm+f(i); o.push(t); }); return o; };
  for(const l of R) assert.equal(M.muJudge(tap(l.beats,l.bpm),l.beats,l.bpm),'ok',l.id);
  for(let bpm=40;bpm<220;bpm++){ const n=R.slice(0,3).filter(l=>M.muJudge(tap([1,1,1],bpm),l.beats,l.bpm)==='ok').length; assert.ok(n<=1,bpm+' passes '+n); }
  assert.equal(M.muJudge([0,600,1200,3200],[1,1,1],60),'uneven'); assert.equal(M.muJudge(tap([1,1,1],110),[1,1,1],60),'slower'); assert.equal(M.muJudge(tap([1,1,1],60),[1,1,1],96),'faster');
  assert.notEqual(M.muJudge(tap([1,1,1,1],72),R[3].beats,72),'ok');
  for(let k=0;k<300;k++) assert.equal(M.muJudge(tap([1,1,1],60,()=>(Math.random()-.5)*200),[1,1,1],60),'ok'); });
test('spoken lines of the music room are all in the voice package',()=>{ const T=new Function('return '+fs.readFileSync(path.join(root,'music/music.js'),'utf8').match(/const TXT=(\{.*?\});/)[1])(), J=JSON.parse(fs.readFileSync(path.join(root,'tools/voice-lines-music.json'))); const items=Object.fromEntries(J.groups.flatMap(g=>g.items)); for(const k in T) assert.equal(items['mus_'+k],T[k]); });
