// Write ABC: letters and the follow rule. Run: node --test tests/write.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(new URL('../write/letters.js', import.meta.url), 'utf8') + ';Object.assign(this,{WR_UP,WR_LOW,wrFollow})', c);
test('all 26 big and 26 small letters have strokes inside the lines', () => { for (const [set, abc, low] of [[c.WR_UP, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 112], [c.WR_LOW, 'abcdefghijklmnopqrstuvwxyz', 150]]) { assert.equal(Object.keys(set).length, 26);
  for (const L of abc) { const [w, ...s] = set[L]; assert.ok(w > 20 && w < 100 && s.length >= 1 && s.length <= 4, L); for (const p of s) { assert.ok(/^(M[-\d. ]+[MLHVC].*|\d+,\d+)$/.test(p), L + p); for (const v of p.match(/-?\d+(\.\d+)?/g)) assert.ok(+v >= -4 && +v <= low, L + ' ' + v); } } } });
test('the finger has to go forwards and stay close', () => { const pts = Array.from({ length: 41 }, (_, i) => [0, i * 2.5]); let at = 0; for (let y = 0; y <= 100; y += 2.5) at = c.wrFollow(pts, at, 5, y, 12); assert.equal(at, 40);
  at = 0; for (let y = 100; y >= 0; y -= 2.5) at = c.wrFollow(pts, at, 0, y, 12); assert.ok(at < 16, 'backwards ' + at); at = 0; for (let y = 0; y <= 100; y += 2.5) at = c.wrFollow(pts, at, 30, y, 12); assert.equal(at, 0); });
