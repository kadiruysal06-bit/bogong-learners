// Count (1-20 friends, 1-100 hidden picture). Run: node --test tests/count.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'), rd=f=>fs.readFileSync(path.join(root,f),'utf8'), html=rd('index.html');
const C=new Function(rd('count/count-pure.js')+';return {CN_PETS,CN_PICS,cnRows,cnLoad,cnNextUp}')();
test('index.html holds the same count files',()=>{ for(const f of ['count.html','count.css','count-pure.js','count.js']) assert.ok(html.includes(rd('count/'+f)),f); });
test('every number has its own friend, and every picture and voice is in the game',()=>{ const ART=JSON.parse(html.match(/\/\*ART-START\*\/const ART=(\{.*?\});\/\*ART-END\*\//s)[1]);
  assert.equal(new Set(C.CN_PETS).size,20); for(const k of [...C.CN_PETS,...C.CN_PICS]) assert.ok(ART[k],k); for(let n=1;n<=100;n++) assert.ok(html.includes(`"number_${n}": "data:audio`),'number '+n); });
test('rows of five hold exactly n friends',()=>{ for(let n=1;n<=20;n++){ const r=C.cnRows(n); assert.equal(r.reduce((a,b)=>a+b,0),n); assert.ok(r.every((x,i)=>x===5||i===r.length-1)); } });
test('saved progress survives, broken saves start clean',()=>{ assert.deepEqual(C.cnLoad(null),{won:[],open:[],pic:0}); assert.deepEqual(C.cnLoad('{x'),{won:[],open:[],pic:0});
  assert.deepEqual(C.cnLoad('{"won":[3,3,99,"a"],"open":[1,100,101],"pic":2}'),{won:[3],open:[1,100],pic:2}); assert.equal(C.cnNextUp([1,2,4]),3); assert.equal(C.cnNextUp([...Array(100)].map((_,i)=>i+1)),0); });
