// Balloon Trip rules. Run: node --test tests/balloons.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(new URL('../balloons/balloons-pure.js', import.meta.url), 'utf8') + ';Object.assign(this,{bpStage,bpSeq,bpMake,bpFits,BP_WORDS,BP_MODES})', c);
test('every stop of 20 trips has a fair order, and a right balloon is always right, a wrong one always wrong', () => {
  for (let trip = 0; trip < 20; trip++) for (let i = 0; i < 6; i++) { const L = c.bpStage(i, trip), n = c.bpStage(i, trip + 1); assert.ok(L.speed <= n.speed && L.speed < .32 && L.gap >= 620);
    for (let k = 0; k < 40; k++) { const s = c.bpSeq(L.mode, trip); if (L.mode === 'giant') { assert.equal(s.length, 0); continue; } assert.ok(s.length >= 3 && s.length <= 7, L.mode);
      s.forEach((w, g) => { for (let j = 0; j < 6; j++) { assert.ok(c.bpFits(c.bpMake(s, g, true), w)); const x = c.bpMake(s, g, false); assert.ok(!c.bpFits(x, w)); if (x.t) assert.ok(/^([A-Z]|[1-9]\d?|100)$/.test(x.t), x.t); } if (w.t && /\d/.test(w.t)) assert.ok(+w.t >= 1 && +w.t <= 100); }); } } });
test('the words have a picture and a voice', () => { for (const w of c.BP_WORDS) if (w !== 'ada') { assert.ok(html.includes(`"pic_${w}": "data`), w); assert.ok(html.includes(`"word_${w}": "data`), w); } });
