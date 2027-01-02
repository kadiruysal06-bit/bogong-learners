// Roll & Grow (Pop & Catch > Roll & Grow). Run: node --test tests/roll.test.mjs   (no packages needed)
// The rules run on their own; the screen runs in a small pretend page with a pretend canvas.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = rd('index.html'), pure = rd('roll/roll-pure.js'), screen = rd('roll/roll.js');
const P = new Function(pure + ';return {RR_LANES,RR_COLORS,RR_LEVELS,RR_FAR,RR_KEY,rrLevel,rrDots,rrMerge,rrBump,rrProj,rrRow,rrNew,rrStep,rrAhead,rrLoad,rrNext,rrSize}')();
const seeded = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
/* a player who always steers to the ball she needs, and keeps away from rocks in front of her */
function play(L, rnd, steer = true, limit = 120) {
  const S = P.rrNew(L, rnd), ev = []; let t = 0;
  while (!S.won && t < limit) { if (steer) { const a = P.rrAhead(S)[0]; S.tx = a ? a.x : 0; }
    for (const e of P.rrStep(S, 1 / 60)) ev.push(e); t += 1 / 60;
    assert.ok(S.p >= 1 && S.p <= L.goal && S.p <= 10, 'number ' + S.p); }
  return { S, ev, t };
}

test('numbers 1 to 10: each has its own colour, and its dots are a ten frame', () => {
  const cols = P.RR_COLORS.slice(1); assert.equal(cols.length, 10); assert.equal(new Set(cols).size, 10);
  assert.equal(P.RR_COLORS[1], '#ff8a1f'); assert.equal(P.RR_COLORS[2], '#2fbf4f'); assert.equal(P.RR_COLORS[3], '#2f80ff');   // orange, green, blue, as promised
  for (let n = 1; n <= 10; n++) { const d = P.rrDots(n); assert.equal(d.length, n);
    for (const [x, y] of d) assert.ok(Math.abs(x) <= .81 && Math.abs(y) <= .5);
    const rows = [...new Set(d.map(p => p[1]))]; assert.equal(rows.length, n > 5 ? 2 : 1);
    assert.equal(d.filter(p => p[1] === Math.min(...rows)).length, Math.min(n, 5)); }   // five on top first, like a ten frame
});

test('joining: the same number grows by one, anything else does nothing; a rock takes one away, never below 1', () => {
  assert.equal(P.rrMerge(1, 1, 3), 2); assert.equal(P.rrMerge(2, 2, 3), 3); assert.equal(P.rrMerge(3, 3, 3), 3);
  assert.equal(P.rrMerge(2, 3, 5), 2); assert.equal(P.rrMerge(4, 1, 5), 4); assert.equal(P.rrMerge(10, 10, 10), 10);
  assert.equal(P.rrBump(1), 1); assert.equal(P.rrBump(5), 4);
});

test('five levels that get longer: 3, 4, 5, 7 and 10, never above 10, and every round a little faster', () => {
  assert.deepEqual(P.RR_LEVELS.map(l => l.goal), [3, 4, 5, 7, 10]); assert.equal(P.RR_LEVELS[0].rock, 0);
  for (let i = 0; i < 5; i++) for (let r = 0; r < 12; r++) { const a = P.rrLevel(i, r), b = P.rrLevel(i, r + 1);
    assert.ok(a.speed <= b.speed && b.speed <= 6 && a.rock <= .8 && a.gap >= 8 && a.goal <= 10); }
});

test('every row has the number she needs once, with 1 or 2 clearly different balls in other lanes', () => {
  const r = seeded(7);
  for (let i = 0; i < 5; i++) { const L = P.rrLevel(i, 0);
    for (let target = 1; target < L.goal; target++) for (let k = 0; k < 60; k++) { const row = P.rrRow(target, L, r);
      assert.equal(row.length, 1 + L.dis); assert.equal(new Set(row.map(b => b.lane)).size, row.length);
      assert.equal(row.filter(b => b.v === target).length, 1); assert.ok(row[0].t && row[0].v === target);
      for (const b of row) assert.ok(b.v >= 1 && b.v <= 10 && b.v <= Math.max(L.goal, target + 1)); } }
});

test('a child who steers to the right balls finishes every level of every round quickly, and never meets a rock', () => {
  for (let round = 0; round < 4; round++) for (let i = 0; i < 5; i++) for (let s = 1; s <= 6; s++) {
    const L = P.rrLevel(i, round), { S, ev, t } = play(L, seeded(s * 31 + i));
    assert.ok(S.won, `level ${i + 1} round ${round} seed ${s}`); assert.equal(S.p, L.goal); assert.ok(t < 30, t.toFixed(1) + ' s');
    assert.deepEqual(ev.filter(e => e.type === 'merge').map(e => e.v), Array.from({ length: L.goal - 1 }, (_, k) => k + 2));
    assert.equal(ev.filter(e => e.type === 'bump').length, 0); assert.equal(ev.filter(e => e.type === 'win').length, 1);
    assert.equal(ev[ev.length - 1].type, 'win'); }
});

test('missing balls and hitting rocks is never the end: the next rows bring the number she needs again', () => {
  for (let s = 1; s <= 8; s++) { const L = P.rrLevel(2, 0), S = P.rrNew(L, seeded(s)); let t = 0, missed = 0;
    while (!S.won && t < 200) { const a = P.rrAhead(S)[0];
      S.tx = t < 20 ? (a ? -a.x || .62 : 0) : (a ? a.x : 0);   // first 20 seconds: always the wrong lane
      for (const e of P.rrStep(S, 1 / 60)) if (e.type === 'miss') missed++; t += 1 / 60; }
    assert.ok(missed >= 1); assert.ok(S.won, 'seed ' + s); assert.equal(S.p, L.goal); }
});

test('when the goal is reached the arch comes soon, and rocks do nothing any more', () => {
  const L = P.rrLevel(4, 3), S = P.rrNew(L, seeded(3)); let t = 0, gateAt = -1, bumpsAfter = 0;
  while (!S.won && t < 120) { const a = P.rrAhead(S)[0]; if (S.gate) { const rock = S.objs.find(o => o.kind === 'rock' && o.z > 0); S.tx = rock ? rock.x : 0; } else S.tx = a ? a.x : 0;
    for (const e of P.rrStep(S, 1 / 60)) { if (e.type === 'gate') gateAt = t; if (e.type === 'bump' && S.gate) bumpsAfter++; } t += 1 / 60; }
  assert.ok(S.won && gateAt >= 0 && t - gateAt < 8, (t - gateAt).toFixed(1)); assert.equal(bumpsAfter, 0); assert.equal(S.p, 10);
});

test('perspective: far is small and near the top, her ball sits on its line', () => {
  const V = { W: 800, H: 600, hz: 180, g: 516, half: 252, D: 6 };
  const a = P.rrProj(V, 0, 0), b = P.rrProj(V, 1, P.RR_FAR);
  assert.equal(a.y, 516); assert.equal(a.x, 400); assert.ok(b.y > 180 && b.y < 240 && b.s < .2 && b.x > 400 && b.x < 450);
});

test('saved progress: a broken or old save starts at level 1, after level 5 comes a new, faster round', () => {
  assert.deepEqual(P.rrLoad(null), { lv: 0, round: 0 }); assert.deepEqual(P.rrLoad({ lv: 9, round: -2 }), { lv: 0, round: 0 }); assert.deepEqual(P.rrLoad({ lv: 3, round: 2 }), { lv: 3, round: 2 });
  assert.deepEqual(P.rrNext({ lv: 3, round: 0 }), { lv: 4, round: 0 }); assert.deepEqual(P.rrNext({ lv: 4, round: 0 }), { lv: 0, round: 1 });
  assert.equal(P.RR_KEY, 'll_roll_v1'); for (const k of ['ll_write_v1', 'll_birds_v1', 'll_balloons_v1', 'll_music_v1']) assert.ok(html.includes(k), k);   // her other saves are untouched
});

test('in the game: a wide button on the Pop & Catch page, the screen, back goes to Pop & Catch, nothing from the internet', () => {
  const pop = html.match(/<section class="screen" id="pop">([\s\S]*?)<\/section>/)[1];
  assert.ok(pop.includes(`<button class="tile roll wide" onclick="go('roll')">`) && pop.includes('Roll &amp; Grow') && pop.includes('Balloon Trip') && pop.includes('Bird Catch'));
  assert.equal((html.match(/<section class="screen" id="roll">/g) || []).length, 1);
  assert.ok(html.includes("roll:'pop' };") && html.includes("roll:'🟠 Roll & Grow' };") && html.includes('  RR.enter(id);\n'));
  for (const m of ['<!--RR-HTML-->', '/*RR-CSS*/', '/*RR-JS*/']) assert.equal(html.split(m).length, 2, m);
  assert.ok(html.includes(pure) && html.includes(screen) && html.includes(rd('roll/roll.css')) && html.includes(rd('roll/roll.html')));   // index.html was built from roll/
  for (const f of [pure, screen, rd('roll/roll.html'), rd('roll/roll.css')]) assert.ok(!/fetch\(|XMLHttpRequest|https?:\/\/(?!www\.w3\.org)|<script|import\(/.test(f));
  assert.ok(!/ART\.[a-z_]+=['"]data:image\/(webp|png)/.test(screen));   // drawn with code, no pictures added
  assert.ok(Buffer.byteLength(html) < 16 * 1024 * 1024);
  assert.ok(rd('.vercelignore').split(/\r?\n/).includes('roll'));
});

test('every line Roll & Grow says is recorded or waiting in the voice list and in SES-EKSIK.md', () => {
  const lines = new Map(); for (const g of JSON.parse(rd('tools/voice-lines-yeni.json')).groups) for (const [k, t] of g.items) lines.set(k, t);
  const used = new Set([...screen.matchAll(/'(say_[a-z0-9]+)'/g)].map(m => m[1])); used.add('say_nrollgrow');
  for (const k of ['say_roll', 'say_rollto', 'say_rollsame', 'say_rolloops', 'say_rollwin']) assert.ok(used.has(k), k);
  const missing = rd('SES-EKSIK.md'), V = JSON.parse(html.match(/\/\*VL-START\*\/const VOICE_LINES=(\{[\s\S]*?\});\/\*VL-END\*\//)[1]);
  for (const k of used) { assert.ok(V[k] || lines.has(k), k); if (!V[k]) assert.ok(missing.includes('`' + k + '`'), k + ' not in SES-EKSIK.md'); }
  assert.equal(lines.get('say_nrollgrow'), 'Roll and Grow!');
  for (let n = 1; n <= 10; n++) assert.ok(V['number_' + n], 'number_' + n);   // the numbers she hears when the ball grows are already recorded
  for (const k of ['fx_pop', 'fx_wrong', 'fx_drop', 'fx_star', 'fx_finish', 'fx_levelup']) assert.ok(V[k], k);
});

/* ---------- the screen in a pretend page ---------- */
function page() {
  const calls = { fill: 0, text: [], said: [], fx: [] }, els = {}, L = {};
  const grad = () => ({ addColorStop() {} });
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : (k === 'createRadialGradient' || k === 'createLinearGradient' ? grad : k === 'fillText' ? (t) => calls.text.push(t) : k === 'fill' ? () => calls.fill++ : () => {}), set: (o, k, v) => (o[k] = v, true) });
  const el = id => els[id] || (els[id] = { id, innerHTML: '', width: 0, height: 0, clientWidth: id === 'rrWinBall' ? 240 : 820, clientHeight: id === 'rrWinBall' ? 240 : 1100,
    classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, contains(c) { return this.s.has(c); } },
    on: {}, addEventListener(t, f) { this.on[t] = f; }, getContext: () => ctx, setPointerCapture() {} });
  let clock = 0, frames = [];
  const doc = { hidden: false, on: {}, getElementById: el, addEventListener(t, f) { doc.on[t] = f; } };
  const c = { document: doc, window: { devicePixelRatio: 2 }, localStorage: { getItem: k => L[k] ?? null, setItem: (k, v) => { L[k] = v; } },
    performance: { now: () => clock }, requestAnimationFrame: f => (frames.push(f), f.id = ++c._id), cancelAnimationFrame: id => { frames = frames.filter(f => f.id !== id); }, _id: 0, setTimeout: (f, ms) => { c._t.push([clock + ms, f]); }, _t: [],
    current: 'roll', EMBED: { number_1: 1, number_2: 1, number_3: 1, fx_pop: 1 }, ART: {}, TITLE_ART: {}, PRAISE: ['say_praise1'], anyOf: a => a[0],
    talk: async k => { calls.said.push(...k); return true; }, intro: (k, f) => f && f(), rdFx: k => { calls.fx.push(k); }, artImg: k => '<img ' + k + '>', girl: () => '<img girl>',
    encodeURIComponent, Math, JSON, Number, Array, String, Object, Set, Promise, parseInt };
  vm.createContext(c); vm.runInContext(pure + screen + ';this.RR=RR;', c);
  const run = (ms, steer) => { const end = clock + ms; while (clock < end) { clock += 16; const f = frames; frames = []; if (steer && c.RR.s.S) { const S = c.RR.s.S, a = P.rrAhead(S)[0]; S.tx = a ? a.x : 0; } f.forEach(g => g()); const due = c._t.filter(x => x[0] <= clock); c._t = c._t.filter(x => x[0] > clock); due.forEach(x => x[1]()); } };
  return { c, calls, els, L, run, get frames() { return frames.length; } };
}

test('pretend page: the level starts, draws the path and the balls, grows her ball, shows the win screen and saves', () => {
  const p = page(); p.c.RR.enter('roll');
  assert.ok(p.c.ART.rr_ball.startsWith('data:image/svg+xml,') && p.c.TITLE_ART.roll === 'rr_ball');
  assert.ok(p.els.rrLine.innerHTML.includes('class="cur"') && (p.els.rrLine.innerHTML.match(/<i /g) || []).length === 3);   // 1, 2, 3 and the star
  assert.ok(p.els.rrHint.classList.contains('show'));
  p.run(400, true); assert.ok(p.calls.fill > 50 && p.calls.text.includes('1'));
  assert.ok(p.els.rrCanvas.width === 1640 && p.els.rrCanvas.height === 2200);   // sharp on a retina screen
  p.run(20000, true);
  assert.ok(p.calls.said.includes('number_2') && p.calls.said.includes('number_3')); assert.ok(p.calls.fx.includes('fx_pop') && p.calls.fx.includes('fx_finish'));
  assert.ok(p.els.rrWin.classList.contains('show'), 'win screen'); assert.ok(p.els.rrCheer.innerHTML.includes('girl'));
  assert.deepEqual(JSON.parse(p.L.ll_roll_v1), { lv: 1, round: 0 });
  p.run(6000, true); const n = p.frames; p.run(1000); assert.equal(p.frames, n, 'stops drawing a while after the win');
  p.els.rrNext.on.click(); assert.ok(!p.els.rrWin.classList.contains('show')); assert.equal(p.c.RR.s.S.L.goal, 4);
  assert.equal((p.els.rrLine.innerHTML.match(/<i /g) || []).length, 4);
});

test('pretend page: her finger moves the ball, leaving stops the game, a hidden page pauses', () => {
  const p = page(); p.c.RR.enter('roll'); p.run(100);
  const cv = p.els.rrCanvas, S = p.c.RR.s.S; let prevent = 0; const ev = x => ({ clientX: x, pointerId: 1, preventDefault: () => prevent++ });
  cv.on.pointerdown(ev(400)); cv.on.pointermove(ev(700)); assert.ok(S.tx > .6 && S.tx <= .72); assert.ok(!p.els.rrHint.classList.contains('show'));
  cv.on.pointermove(ev(-900)); assert.equal(S.tx, -.72); cv.on.pointerup(ev(0)); cv.on.pointermove(ev(800)); assert.equal(S.tx, -.72); assert.ok(prevent >= 2);
  p.run(200); assert.ok(S.px < -.6);
  p.c.document.hidden = true; p.c.document.on.visibilitychange(); p.run(50); assert.equal(p.frames, 0);
  p.c.document.hidden = false; p.c.document.on.visibilitychange(); assert.equal(p.frames, 1);
  p.c.current = 'home'; p.c.RR.enter('home'); p.run(100); assert.equal(p.frames, 0);
});
