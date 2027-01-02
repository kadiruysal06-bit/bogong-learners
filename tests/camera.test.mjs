// Hand tracking lives inside the game folder. Run: node --test tests/camera.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'), html=fs.readFileSync(path.join(root,'index.html'),'utf8');
test('the camera engine is in the game folder, is the official model, and is published',()=>{
  const list=new Function(html.match(/const HAND_FROM=\[.*?\];/s)[0]+'return HAND_FROM')(); assert.equal(list[0].js,'camera/vision_bundle.mjs');
  for(const f of [list[0].js,list[0].model,list[0].wasm+'/vision_wasm_internal.js',list[0].wasm+'/vision_wasm_internal.wasm','camera/LICENSE']) assert.ok(fs.statSync(path.join(root,f)).size>1000,f);
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,list[0].model))).digest('hex'),'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1');
  assert.ok(!fs.readFileSync(path.join(root,'.vercelignore'),'utf8').split(/\s+/).includes('camera')); });
