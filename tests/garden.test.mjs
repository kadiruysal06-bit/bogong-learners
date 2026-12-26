// Number Garden: the question maker and the page. Run: node --test tests/garden.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const pure = html.slice(html.indexOf('/*NG-PURE-START*/'), html.indexOf('/*NG-PURE-END*/')), c = {}; vm.createContext(c);
vm.runInContext(pure + ';this.N={NG_LEVELS,NG_TOP,NG_CAN,NG_GAMES,NG_OPS,NG_PATH,NG_MIN,ngMakeQ,ngChoices,ngContext,ngPlan,ngReady,ngShow,ngOpsFor};', c); const N = c.N;
const rnd = (s) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
function check(q, max) {
  const { op, a, b, ans } = q, m = JSON.stringify(q);
  for (const n of [a, b]) assert.ok(Number.isInteger(n) && n >= 0, m);
  if (op === 'add') assert.ok(a + b === ans && a > 0 && b > 0 && ans <= max, m);
  if (op === 'sub') assert.ok(a - b === ans && ans >= 1 && b > 0 && a <= max, m);
  if (op === 'miss') assert.ok(a + ans === q.c && ans >= 1 && a >= 1 && q.c <= Math.max(max, 5), m);
  if (op === 'dbl') assert.ok(ans === 2 * a && ans <= 20, m); if (op === 'half') assert.ok(a === 2 * ans && a <= 20, m);
  if (op === 'skip') assert.ok([2, 5, 10].includes(q.step) && a % q.step === 0 && ans === a + q.step * q.c && ans <= 100, m);
  if (op === 'tens') assert.ok(ans === 10 * a + b && b <= 9 && a >= 1 && ans <= Math.max(20, max), m);
  if (op === 'grp') assert.ok(a * b === ans && a >= 2 && a <= 4 && ans <= 20, m); if (op === 'share') assert.ok(ans * b === a && b >= 2 && b <= 4 && a <= 20, m);
  if (op === 'cmp') assert.equal(ans, a > b ? 'l' : a < b ? 'r' : 'e'); if (op === 'pay') assert.ok(a >= 2 && a <= 20, m);
  if (op !== 'pay') { assert.equal(new Set(q.choices).size, 3, m); assert.ok(q.choices.includes(ans), m); if (op !== 'cmp') assert.ok(q.choices.every(x => x >= 0), m); }
}
test('every kind of sum is right at every size, also the easier ones after slips', () => {
  const r = rnd(7); for (const op of [...N.NG_OPS, 'cmp', 'pay']) for (const max of [5, 10, 20, 50, 100]) for (const support of [false, true]) for (let i = 0; i < 400; i++) check(N.ngMakeQ({ op, max, support }, r), max);
});
test('the right answer is not always in the same place or always the middle number', () => {
  const r = rnd(3), pos = [0, 0, 0], rank = [0, 0, 0]; for (let i = 0; i < 6000; i++) { const c3 = N.ngChoices(8, r); pos[c3.indexOf(8)]++; rank[[...c3].sort((a, b) => a - b).indexOf(8)]++; }
  for (const n of [...pos, ...rank]) assert.ok(n > 1700 && n < 2300, pos + ' / ' + rank);
});
test('plans use only open games that can show the sum; numbers alone comes last', () => {
  const r = rnd(5); for (let level = 1; level <= N.NG_TOP; level++) for (const games of [{}, { basket: false }, Object.fromEntries(N.NG_GAMES.map(g => [g, false]))]) {
    const p = N.ngPlan({ mode: 'level', level, games }, '', 10, r); assert.equal(p.length, 10);
    for (const x of p) { assert.ok(N.NG_CAN[x.game].includes(x.op), JSON.stringify(x)); assert.ok(x.game === 'numbers' || games[x.game] !== false); assert.ok(N.NG_LEVELS[level].ops.includes(x.op)); } assert.equal(p[9].game, 'numbers');
  }
  for (const g of N.NG_GAMES) for (let level = 1; level <= N.NG_TOP; level++) for (const x of N.ngPlan({ mode: 'level', level }, g, 8, r)) assert.ok(N.NG_CAN[g].includes(x.op));
});
test("the family's own choice is kept; tens and steps wait until 20", () => {
  const all = N.ngContext({ mode: 'own', ops: {}, max: 5 }); assert.ok(!all.ops.includes('tens') && !all.ops.includes('skip')); assert.ok(N.ngContext({ mode: 'own', ops: {}, max: 20 }).ops.includes('tens'));
  assert.deepEqual([...N.ngContext({ mode: 'own', ops: Object.fromEntries(N.NG_OPS.map(o => [o, o === 'sub'])), max: 20 }).ops], ['sub']);
  assert.deepEqual([...N.ngContext({ mode: 'own', ops: Object.fromEntries(N.NG_OPS.map(o => [o, false])), max: 20 }).ops], ['add']);
});
test('the next level needs eight of the last ten', () => { assert.equal(N.ngReady([1, 1, 1, 1, 1, 1, 1, 1]), false); assert.equal(N.ngReady([0, 0, 1, 1, 1, 1, 1, 1, 1, 1]), true); assert.equal(N.ngReady([0, 0, 0, 1, 1, 1, 1, 1, 1, 1]), false); });
test('every picture the garden asks for is in the page, and the page equals the source files', () => {
  const js = fs.readFileSync(path.join(root, 'maths/garden.js'), 'utf8'), ART = new Set([...html.slice(html.indexOf('/*ART-START*/'), html.indexOf('/*ART-END*/')).matchAll(/"([a-z]+_[A-Za-z0-9_-]+)": "data/g)].map(m => m[1]));
  for (const m of js.matchAll(/'((?:mic|mt|ms|mf|mp|mg|mv|bg)_[a-z0-9]+)'/g)) if (m[1] !== 'mg_tree') assert.ok(ART.has(m[1]), m[1]); for (const v of [1, 2, 5, 10]) assert.ok(ART.has('mc_' + v)); assert.ok(html.includes(js) && html.includes(fs.readFileSync(path.join(root, 'maths/garden.css'), 'utf8')));
});
