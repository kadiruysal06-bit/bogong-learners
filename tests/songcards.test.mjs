// Song cards in Music Garden > Songs, and the device voice being off. Run: node --test tests/songcards.test.mjs  (no packages needed)
// The music files run in a small pretend page: just enough of the page, the sound clock and the game helpers.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = rd('index.html'), pure = rd('music/music-pure.js'), music = rd('music/music.js');
const M = new Function(pure + ';return {MU_LESSONS,MU_SONG_PIC,muPreview}')();
const ART = JSON.parse(html.match(/\/\*ART-START\*\/const ART=(\{.*?\});\/\*ART-END\*\//s)[1]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

test('every song has its own picture, and the picture is in the game', () => {
  const ids = M.MU_LESSONS.songs.map(s => s.id);
  assert.deepEqual(ids, ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 's12']);   // ids and order keep her stars
  assert.deepEqual(Object.keys(M.MU_SONG_PIC).sort(), [...ids].sort());
  assert.equal(new Set(Object.values(M.MU_SONG_PIC)).size, 12);
  for (const [id, k] of Object.entries(M.MU_SONG_PIC)) assert.ok(ART[k], id + ': ' + k + ' is not in index.html');
});

test('every song name has a line in the voice list, and the preview is a short first line', () => {
  const items = new Map();
  for (const f of ['tools/voice-lines-yeni.json', 'tools/voice-lines-music.json']) for (const g of JSON.parse(rd(f)).groups) for (const [k, t] of g.items) items.set(k, t);
  for (const s of M.MU_LESSONS.songs) {
    assert.ok(items.has('mus_' + s.id), s.id + ' has no line');
    assert.equal(items.get('mus_' + s.id).replace(/!$/, ''), s.name, s.id);
    const p = M.muPreview(s), ms = p.reduce((a, x) => a + x[1], 0);
    assert.ok(p.length >= 4 && ms >= 3000 && ms <= 6000, `${s.id}: ${p.length} notes, ${Math.round(ms)} ms`);
  }
  for (const k of ['word_apple', 'say_npopcatch']) assert.ok(items.has(k), k);
});

/* ---- a pretend page ---- */
function page({ recorded = true } = {}) {
  const els = {}, log = { talk: [], osc: [], speech: 0, opened: [] };
  const mk = id => ({ id, dataset: {}, style: {}, children: [], _h: '', classList: cls(), _on: {}, addEventListener(t, f) { this._on[t] = f; }, querySelector: () => null, querySelectorAll: () => [], setPointerCapture() {} });
  function cls() { const s = new Set(); return { add: (...a) => a.forEach(x => s.add(x)), remove: (...a) => a.forEach(x => s.delete(x)), toggle: (x, on) => { (on ?? !s.has(x)) ? s.add(x) : s.delete(x); return s.has(x); }, contains: x => s.has(x) }; }
  const list = id => { const e = mk(id); e.btns = [];
    Object.defineProperty(e, 'innerHTML', { get: () => e._h, set(v) { e._h = v; e.btns = [...v.matchAll(/<button class="([^"]*)" data-(i|r)="([^"]+)"/g)].map(m => { const b = mk(); m[1].split(' ').filter(Boolean).forEach(c => b.classList.add(c)); b.dataset[m[2]] = m[3]; b.cardClass = m[1]; return b; }); } });
    e.querySelectorAll = () => e.btns; return e; };
  for (const id of ['muList', 'muHub']) els[id] = list(id);
  const $ = id => els[id] || (els[id] = mk(id));
  const gain = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} });
  const node = () => ({ connect() {}, disconnect() {}, gain: gain(), frequency: { value: 0 }, Q: {}, threshold: {}, ratio: {}, attack: {}, release: {}, start() {}, stop() {} });
  const t0 = performance.now();
  const ctx = { state: 'running', sampleRate: 8000, get currentTime() { return (performance.now() - t0) / 1000; }, destination: {},
    createGain: node, createDynamicsCompressor: node, createBiquadFilter: node, createBufferSource: node, createBuffer: () => ({ getChannelData: () => new Float32Array(10) }),
    createOscillator() { const o = node(), rec = { at: performance.now(), stopped: null, o }; o.stop = t => { if (rec.stopped === null || t < rec.stopped) rec.stopped = t; }; log.osc.push(rec); return o; } };
  const RD = { timers: [], gen: 0 }; log.ctx = ctx;
  const g = {
    console, Math, JSON, Object, Array, Set, Map, Promise, Date, String, Number, performance, setTimeout, clearTimeout, Error,
    document: { getElementById: $, querySelector: () => null, querySelectorAll: () => [], _on: {}, addEventListener(t, f) { this._on[t] = f; }, createElement: () => mk(), hidden: false },
    window: { addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} },
    speechSynthesis: { speak() { log.speech++; }, cancel() {} }, SpeechSynthesisUtterance: function () { log.speech++; },
    ART: { n_star: 'x', ui_play: 'x', ...Object.fromEntries(Object.values(M.MU_SONG_PIC).map(k => [k, 'x'])) }, art: () => 'x', artImg: (k, c) => `<img class="${c || 'ai'}" data-k="${k}">`,
    EMBED: recorded ? Object.fromEntries(M.MU_LESSONS.songs.map(s => ['mus_' + s.id, 'x'])) : {},
    soundOn: true, current: 'home', TITLES: {}, PARENT: {}, RD, _told: new Set(['muw']),
    barTitle() {}, girl: () => '', celebrate() {}, rdFx() {}, rdDrum() {}, rdStopClips() {}, rdClearTimers() { RD.gen++; }, rdHush() { RD.talkNo = (RD.talkNo || 0) + 1; },
    rdCtx: () => ctx, rdLater: (f, ms) => setTimeout(f, ms), speak() { log.speech++; },
    talk: keys => { const k = keys.filter(x => g.EMBED[x]); if (!k.length) return Promise.resolve(false); log.talk.push(k.join(' ')); return sleep(60).then(() => true); },
  };
  g.go = id => { g.current = id; g.MU.enter(id); if (id === 'mu-play') log.opened.push(g.MU.L && g.MU.L.id); };
  vm.createContext(g); vm.runInContext(pure + music + ';this.MU=MU;', g);
  const click = b => b.onclick({ detail: 1, clientX: 5, clientY: 5 });
  return { g, els, log, click, cards: () => els.muList.btns, openSongs() { g.go('music'); click(els.muHub.btns.find(b => b.dataset.r === 'songs')); } };
}
/* a note still sounding: its stop is further away than the short fade after a cut (every note books its natural end when it starts) */
const live = log => log.osc.filter(r => r.stopped === null || r.stopped > log.ctx.currentTime + 0.7);

test('song cards: the first touch selects, says the name and plays the tune; the second touch opens the song', async () => {
  const p = page(); p.openSongs();
  assert.equal(p.g.current, 'mu-pick'); assert.equal(p.cards().length, 12);
  assert.ok(p.cards().every(b => b.cardClass.includes('song')));
  assert.ok(!p.els.muList.innerHTML.includes('mu-mini'), 'pictures instead of the coloured bars');
  const b = p.cards()[4]; p.click(b);
  assert.equal(p.g.current, 'mu-pick', 'nothing opens on the first touch'); assert.ok(b.classList.contains('sel')); assert.equal(p.g.MU.sel, 4);
  await sleep(120); assert.deepEqual(p.log.talk, ['mus_s5']);
  await sleep(700); assert.ok(live(p.log).length > 0, 'the piano plays after the name');
  p.click(b);   // while the tune is still playing
  assert.equal(p.g.current, 'mu-play'); assert.deepEqual(p.log.opened, ['s5']);
  assert.equal(live(p.log).length, 0, 'the preview stops when the song opens');
});

test('song cards: touching another card stops the first at once, so two sounds never play together', async () => {
  const p = page(); p.openSongs();
  const [a, , , , , , , , , , , z] = p.cards();
  p.click(a); await sleep(700); assert.ok(live(p.log).length > 0);
  const tap = performance.now(); p.click(z);
  assert.ok(!a.classList.contains('sel') && z.classList.contains('sel')); assert.equal(p.g.current, 'mu-pick');
  assert.equal(live(p.log).length, 0, 'every note of the first card is stopped at the touch');
  await sleep(1400);
  const hz = m => [1, 2, 3, 4, 5, 6].map(h => 440 * 2 ** ((m - 69) / 12) * h * Math.sqrt(1 + .00022 * h * h));   // the piano's overtones
  const ok = new Set(M.muPreview(M.MU_LESSONS.songs[11]).flatMap(([m]) => hz(m)).map(f => f.toFixed(2)));
  const after = p.log.osc.filter(r => r.at > tap);
  assert.ok(after.length > 0, 'the new card plays');
  for (const r of after) assert.ok(ok.has(r.o.frequency.value.toFixed(2)), 'only notes of the new song: ' + r.o.frequency.value);
  assert.deepEqual(p.log.talk, ['mus_s1', 'mus_s12']);
});

test('song cards: back, a hidden page and mute stop the sound; muted, a touch still selects', async () => {
  const p = page(); p.openSongs(); const c = p.cards();
  p.click(c[2]); await sleep(700); assert.ok(live(p.log).length > 0); p.g.go('music'); assert.equal(live(p.log).length, 0, 'back');
  p.openSongs(); p.click(p.cards()[3]); await sleep(1000); assert.ok(live(p.log).length > 0);
  p.g.MU.enter('home'); assert.equal(live(p.log).length, 0, 'leaving');
  p.openSongs(); p.click(p.cards()[4]); await sleep(700); assert.ok(live(p.log).length > 0);
  p.g.document.hidden = true; p.g.document._on.visibilitychange(); p.g.document.hidden = false; assert.equal(live(p.log).length, 0, 'hidden page');
  assert.ok(p.cards()[4].classList.contains('sel'), 'the card stays chosen');
  p.click(p.cards()[5]); await sleep(700); assert.ok(live(p.log).length > 0);
  p.g.soundOn = false; p.els.soundBtn._on.click(); assert.equal(live(p.log).length, 0, 'mute');
  p.openSongs(); const n = p.log.osc.length; p.click(p.cards()[6]);
  assert.ok(p.cards()[6].classList.contains('sel')); await sleep(900); assert.equal(p.log.osc.length, n, 'no sound when muted');
  assert.equal(p.log.speech, 0);
});

test('song cards: without recordings the name is skipped silently and the tune still plays, never the device voice', async () => {
  const p = page({ recorded: false }); p.openSongs(); p.click(p.cards()[0]);
  await sleep(700); assert.deepEqual(p.log.talk, []); assert.ok(p.log.osc.length > 0); assert.equal(p.log.speech, 0);
  assert.equal(p.g.MU.G, null);
});

test('missing recordings never call speechSynthesis, and the games still go on', async () => {
  const code = html.replace(/\/\*(VL|RS|ART)-START\*\/[\s\S]*?\/\*\1-END\*\//g, '');
  assert.ok(!/new SpeechSynthesisUtterance|speechSynthesis\.speak\(/.test(code), 'no device voice left in the game');
  assert.ok(!/id="voiceBtn"|useVoice/.test(code), 'the practice voice button is gone');
  let calls = 0; const spy = { speechSynthesis: { speak() { calls++; }, cancel() {} }, SpeechSynthesisUtterance: function () { calls++; } };
  const src = html.slice(html.indexOf('function playSound('), html.indexOf('const MASCOT='));
  const c = { soundOn: true, _cache: {}, EMBED: {}, AUDIO: {}, AUDIO_BASE: 'audio/', Promise, setTimeout, isFinite, window: spy, ...spy,
    Audio: function () { this.play = () => Promise.reject(new Error('missing')); }, fallbackText: k => k.slice(5), rdMissing() {} };
  vm.createContext(c); vm.runInContext(src + ';this.playSound=playSound;this.speak=speak;', c);
  assert.equal(await c.playSound('word_cat', 'cat'), false); assert.equal(await c.playSound('say_anything'), false); c.speak('Hello'); assert.equal(calls, 0);
  const seq = html.slice(html.indexOf('function rdSpeakSeq('), html.indexOf('let rdAC=null;'));
  const d = { ...spy, window: spy, soundOn: true, Promise, Math, rdLater: (f, ms) => setTimeout(f, Math.min(ms, 20)) }; vm.createContext(d); vm.runInContext(seq + ';this.rdSpeakSeq=rdSpeakSeq;', d);
  const seen = []; await d.rdSpeakSeq(['cat', 'sat'], k => seen.push(k)); assert.deepEqual(seen, [0, 1]); assert.equal(calls, 0);
});
