// Feelings Match: three clear pictures, one right answer. Run: node --test tests/feelings.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const code = html.match(/const FEELINGS=\[[\s\S]*?\];/)[0] + html.slice(html.indexOf('const allFeelings='), html.indexOf('let fmScore=0'));
for (const happy of [false, true]) test(`three different pictures that cannot be mixed up (happy recorded: ${happy})`, () => {
  const c = { EMBED: happy ? { feeling_happy: 1 } : {}, art: k => k }; vm.createContext(c); vm.runInContext(code + ';this.p=fmPick;this.a=fmAlike;this.all=allFeelings;this.easy=FM_EASY', c);
  const seen = new Set(), place = [0, 0, 0]; let last = null;
  for (let i = 0; i < 6000; i++) { const score = i % 30, { f, opts } = c.p(score, last), n = opts.map(o => o.name);
    assert.equal(new Set(n).size, 3); assert.ok(opts.includes(f)); assert.notEqual(f.name, last); if (score < 8) assert.ok(n.every(x => c.easy.includes(x)));
    for (const a of n) for (const b of n) if (a !== b) assert.ok(!c.a(a, b), a + ' ' + b);
    seen.add(f.name); place[opts.indexOf(f)]++; last = f.name; }
  assert.equal(seen.size, c.all().length); assert.ok(place.every(x => x > 1700), place.join());
  assert.equal([...seen].includes('happy'), happy); });
