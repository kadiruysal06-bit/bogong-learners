#!/usr/bin/env node
// Little Learners · Reading: make the voices ONCE, then embed them. The game never calls an API.
//
//   node tools/make-voices.mjs            whole run (10-word trial first, stops if the estimate is over the budget)
//   node tools/make-voices.mjs --trial    only the 10-word trial and the cost estimate
//   node tools/make-voices.mjs --fake     no API, no key, no cost: made-up sounds to test the whole pipeline
//
// Options: --budget 5 (US$)  --out voices-work  --html index.html  --review review.html  --no-embed
//          --voice auto | cloud:<voice name> | gemini:<voice name>
//
// Key: GEMINI_API_KEY from the environment, or from a git-ignored .env file next to index.html.
// TTS_API_KEY (same places): a standard Google Cloud key for Cloud Text-to-Speech, which refuses AI Studio keys.
// The keys are sent only in a request header to Google. It is never printed, saved or written into a file.
// Everything Google returns is cached in voices-work/cache, so a second run (or a run that stopped halfway)
// does not pay again. Needs Node 18+ and ffmpeg.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readGame, collectWords, collectSounds, wordKey } from './voice-words.mjs';
import { RATE, hasFfmpeg, decode, encodeMp3, finish, cutSound, splitWords, seconds, voicedShare, peak, dataUrl, mp3Info } from './voice-audio.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def; };
const flag = (name) => args.includes('--' + name);
const FAKE = flag('fake'), TRIAL_ONLY = flag('trial'), NO_EMBED = flag('no-embed');
const BUDGET = Number(opt('budget', '5'));
const OUT = path.resolve(ROOT, opt('out', FAKE ? 'voices-work/fake' : 'voices-work'));
const HTML = path.resolve(ROOT, opt('html', 'index.html'));
const REVIEW = path.resolve(ROOT, opt('review', 'review.html'));
const VOICE = opt('voice', process.env.WORD_VOICE || 'auto');
const MIN_GAP_MS = Number(process.env.MIN_GAP_MS || 400);

// ---------- prices (US$), from Google's pricing pages on 2026-12-25. Check them again before a big run. ----------
// Free monthly allowances are ignored on purpose, so the estimate is on the safe (high) side.
const PRICE = {
  cloudPerChar: { 'Chirp3-HD': 30e-6, 'Chirp-HD': 30e-6, Studio: 160e-6, Neural2: 16e-6, Wavenet: 4e-6, Standard: 4e-6, other: 30e-6 },
  geminiTtsOutPerToken: 20e-6,  // audio out, 25 tokens per second. 2.5 Pro TTS rate; the newer models' price was not shown, so the higher rate is used.
  geminiTtsInPerToken: 1e-6,
  textModelInPerToken: 1e-6,    // transcription check: audio in (about 32 tokens per second)
  textModelOutPerToken: 4e-6,
};

// ---------- small helpers ----------
const log = (...a) => console.log(...a);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const sha = (o) => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 24);
const mkdir = (d) => fs.mkdirSync(d, { recursive: true });
const writeJson = (f, o) => { mkdir(path.dirname(f)); fs.writeFileSync(f, JSON.stringify(o, null, 1)); };
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

function loadKey(name) {
  if (process.env[name]) return process.env[name].trim();
  const envFile = path.join(ROOT, '.env');
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*["']?([^"'\s]+)["']?\s*$/);
      if (m && m[1] === name) return m[2];
    }
  }
  return '';
}
const KEY = FAKE ? '' : loadKey('GEMINI_API_KEY');
// Cloud Text-to-Speech refuses AI Studio keys (401), so it needs its own standard key from the Google Cloud console.
const TTS_KEY = FAKE ? '' : loadKey('TTS_API_KEY'); // optional: without it everything uses Gemini TTS and its Australian library voices
const hide = (s) => [KEY, TTS_KEY].filter(Boolean).reduce((t, k) => t.split(k).join('[key]'), String(s));

// ---------- cache and money ----------
const CACHE = path.join(OUT, 'cache');
const LEDGER = path.join(OUT, 'ledger.json');
let ledger = readJson(LEDGER, { spentUsd: 0, calls: 0 });
let runSpent = 0;
function charge(usd, what) {
  ledger.spentUsd = +(ledger.spentUsd + usd).toFixed(6); ledger.calls++; runSpent += usd;
  writeJson(LEDGER, ledger);
  if (!FAKE && ledger.spentUsd > BUDGET) {
    log(`\nSTOPPED: money spent so far (US$${ledger.spentUsd.toFixed(3)}) is over the budget of US$${BUDGET}. Last call: ${what}.`);
    log('Nothing more will be asked from Google. Everything made so far is kept in the cache.');
    process.exit(3);
  }
}
// cached(kind, request, maker): maker returns { buf, meta }. meta.usd = what the call cost (or would cost).
async function cached(kind, req, maker) {
  const id = sha([kind, req]);
  const bin = path.join(CACHE, kind, id + '.bin'), meta = path.join(CACHE, kind, id + '.json');
  if (fs.existsSync(bin) && fs.existsSync(meta)) return { buf: fs.readFileSync(bin), meta: readJson(meta, {}), hit: true };
  const r = await maker();
  mkdir(path.dirname(bin)); fs.writeFileSync(bin, r.buf); writeJson(meta, { ...r.meta, kind, req });
  charge(r.meta.usd || 0, kind);
  return { ...r, hit: false };
}

// ---------- talking to Google ----------
let lastCall = 0;
async function api(url, body, method = 'POST') {
  for (let attempt = 1; ; attempt++) {
    const wait = lastCall + MIN_GAP_MS - Date.now(); if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    let res, text;
    try {
      res = await fetch(url, { method, headers: { 'x-goog-api-key': url.startsWith(TTS) ? TTS_KEY : KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      text = await res.text();
    } catch (e) {
      if (attempt < 6) { await sleep(2000 * attempt); continue; }
      throw new Error('Network problem: ' + hide(e.message));
    }
    if (res.ok) return JSON.parse(text);
    if ((res.status === 429 || res.status >= 500) && attempt < 7) {
      let ms = 2000 * Math.pow(2, attempt - 1);
      const ra = res.headers.get('retry-after'); if (ra && +ra) ms = +ra * 1000;
      const rd = text.match(/"retryDelay":\s*"(\d+(?:\.\d+)?)s"/); if (rd) ms = Math.ceil(+rd[1] * 1000) + 500;
      if (ms > 300000) { const e = new Error('Daily limit reached'); e.daily = true; e.until = Date.now() + ms; throw e; }
      log(`  (Google says slow down / busy: waiting ${Math.round(ms / 1000)} s)`); await sleep(ms); continue;
    }
    const err = new Error(`Google answered ${res.status}: ${hide(text).slice(0, 400)}`); err.status = res.status; throw err;
  }
}
const GL = 'https://generativelanguage.googleapis.com/v1beta';
const TTS = 'https://texttospeech.googleapis.com/v1';

let modelList = null;
async function models() {
  if (modelList) return modelList;
  if (FAKE) return (modelList = ['models/gemini-fake-flash', 'models/gemini-fake-flash-tts']);
  const out = []; let page = '';
  do { const r = await api(`${GL}/models?pageSize=1000${page ? '&pageToken=' + page : ''}`, null, 'GET'); for (const m of r.models || []) out.push(m.name); page = r.nextPageToken || ''; } while (page);
  return (modelList = out);
}
async function pickModel(env, test, prefer) {
  if (process.env[env]) return process.env[env];
  const list = (await models()).filter(test);
  for (const p of prefer) { const m = list.filter(n => p.test(n)).sort().reverse()[0]; if (m) return m.replace(/^models\//, ''); }
  if (list.length) return list.sort().reverse()[0].replace(/^models\//, '');
  throw new Error(`No suitable model found for ${env}. Set ${env} in .env to a model name from Google's docs.`);
}
const ttsModel = () => pickModel('TTS_MODEL', n => /tts/.test(n), [/gemini-3\.8-flash-tts$/, /flash-tts$/, /flash.*tts/, /pro.*tts/]);
const textModel = () => pickModel('TRANSCRIBE_MODEL', n => /gemini/.test(n) && /flash/.test(n) && !/tts|image|live|audio|embed|thinking|exp/.test(n),
  [/gemini-[\d.]+-flash$/, /flash-latest$/, /gemini-[\d.]+-flash-lite$/]);

// Gemini TTS. Returns audio bytes and how to decode them.
// The 3.8 TTS models allow 100 requests a day each. liteOk: when the main model's day is used up, ask the Flash-Lite model instead.
const LITE = () => process.env.TTS_LITE_MODEL || 'gemini-3.8-flash-lite-tts';
let mainUsedUp = false;
async function geminiTts(text, style, voice, { lite = false, liteOk = false } = {}) {
  if (lite || (liteOk && mainUsedUp)) return geminiTtsWith(LITE(), text, style, voice);
  try { return await geminiTtsWith(await ttsModel(), text, style, voice); }
  catch (e) { if (!e.daily || !liteOk) throw e; mainUsedUp = true; return geminiTtsWith(LITE(), text, style, voice); }
}
async function geminiTtsWith(model, text, style, voice) {
  return cached('gemini-tts', { model, text, style, voice }, async () => {
    if (FAKE) return fakeTts(text, style);
    let r, buf, inputArgs = [];
    try {
      r = await api(`${GL}/interactions`, {
        model, input: [{ type: 'user_input', content: [{ type: 'text', text, ...(style ? { annotations: [{ type: 'speech_metadata', style }] } : {}) }] }],
        response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice }] } });
      const audio = (r.steps || []).filter(s => s.type === 'model_output').flatMap(s => s.content || []).filter(c => c.type === 'audio').pop();
      if (!audio || !audio.data) throw new Error('No audio in the answer');
      buf = Buffer.from(audio.data, 'base64');
    } catch (e) {
      if ((e.status && e.status !== 404 && e.status !== 400) || !/^[A-Z][a-z]+$/.test(voice)) throw e; // library voices only work with the call above
      // older models: generateContent returns raw 16-bit PCM at 24 kHz
      r = await api(`${GL}/models/${model}:generateContent`, {
        contents: [{ parts: [{ text: style ? `${style}\n\nSay exactly: ${text}` : text }] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } });
      const part = (r.candidates?.[0]?.content?.parts || []).find(p => p.inlineData);
      if (!part) throw new Error('No audio in the answer');
      buf = Buffer.from(part.inlineData.data, 'base64');
      const mime = part.inlineData.mimeType || '';
      if (!/wav/.test(mime)) { const rate = (mime.match(/rate=(\d+)/) || [])[1] || '24000'; inputArgs = ['-f', 's16le', '-ar', rate, '-ac', '1']; }
    }
    const sec = seconds(decode(buf, inputArgs));
    const u = tokens(r);
    const usd = (u.out || sec * 25) * PRICE.geminiTtsOutPerToken + (u.in || text.length / 3 + (style || '').length / 3) * PRICE.geminiTtsInPerToken;
    return { buf, meta: { usd, sec, inputArgs, model, voice } };
  });
}
function tokens(r) {
  const u = r?.usageMetadata || r?.usage || {};
  let inT = u.promptTokenCount, outT = u.candidatesTokenCount;
  for (const [k, v] of Object.entries(u)) if (typeof v === 'number') { if (inT == null && /input/i.test(k)) inT = v; if (outT == null && /output/i.test(k)) outT = v; }
  return { in: inT, out: outT };
}

// Cloud Text-to-Speech (en-AU voices, and IPA through SSML on the voices that support it)
let cloudVoices = null;
async function listCloudVoices() {
  if (cloudVoices) return cloudVoices;
  if (!FAKE && !TTS_KEY) return (cloudVoices = []);
  if (FAKE) return (cloudVoices = [{ name: 'en-AU-Chirp3-HD-Aoede', ssmlGender: 'FEMALE' }, { name: 'en-AU-Neural2-C', ssmlGender: 'FEMALE' }]);
  const r = await api(`${TTS}/voices?languageCode=en-AU`, null, 'GET');
  return (cloudVoices = (r.voices || []).filter(v => (v.languageCodes || []).includes('en-AU')));
}
const voiceType = (name) => (name.match(/Chirp3-HD|Chirp-HD|Studio|Neural2|Wavenet|Standard/) || ['other'])[0];
async function cloudTts(input, voiceName, rate) {
  return cached('cloud-tts', { input, voiceName, rate }, async () => {
    if (FAKE) return fakeTts(input.text || input.ssml.replace(/<[^>]+>/g, ''), '');
    const body = { input, voice: { languageCode: 'en-AU', name: voiceName }, audioConfig: { audioEncoding: 'LINEAR16', sampleRateHertz: RATE } };
    if (rate) body.audioConfig.speakingRate = rate;
    let r;
    try { r = await api(`${TTS}/text:synthesize`, body); }
    catch (e) { if (rate && e.status === 400) { delete body.audioConfig.speakingRate; r = await api(`${TTS}/text:synthesize`, body); } else throw e; }
    const buf = Buffer.from(r.audioContent, 'base64');
    const chars = (input.text || input.ssml).length;
    return { buf, meta: { usd: chars * (PRICE.cloudPerChar[voiceType(voiceName)] || PRICE.cloudPerChar.other), chars, voiceName } };
  });
}

// Transcribe a clip back to text with a Gemini text model
async function transcribe(mp3, expect) {
  const model = await textModel();
  const prompt = 'This audio is one English word said on its own. Write only that word in lowercase letters, with no punctuation. If it is not one clear English word, write ???';
  const r = await cached('transcribe', { model, audio: sha(mp3.toString('base64')), prompt, expect }, async () => {
    if (FAKE) return fakeTranscribe(expect);
    const j = await api(`${GL}/models/${model}:generateContent`, {
      contents: [{ parts: [{ inline_data: { mime_type: 'audio/mp3', data: mp3.toString('base64') } }, { text: prompt }] }],
      generationConfig: { temperature: 0 } });
    const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
    const u = tokens(j);
    const sec = mp3Info(mp3)?.seconds || 1;
    const usd = (u.in || sec * 32 + 60) * PRICE.textModelInPerToken + (u.out || 5) * PRICE.textModelOutPerToken;
    return { buf: Buffer.from(text), meta: { usd, model } };
  });
  return r.buf.toString().trim().toLowerCase().replace(/[^a-z?' -]/g, '').trim();
}

// ---------- fake mode (no API): made-up audio that looks like speech to the analysis ----------
function synth(parts) {
  // parts: [{type:'noise'|'voice'|'gap', sec, f0}]
  const out = [];
  for (const p of parts) {
    const n = Math.round(p.sec * RATE);
    for (let i = 0; i < n; i++) {
      const t = i / RATE, env = Math.min(1, i / 200, (n - i) / 200);
      if (p.type === 'noise') out.push((Math.random() * 2 - 1) * 0.25 * env);
      else if (p.type === 'voice') { const f = p.f0 || 140; let v = 0; for (let h = 1; h <= 8; h++) v += Math.sin(2 * Math.PI * f * h * t) / h; out.push(v * (p.amp || 0.3) * env); }
      else out.push(0);
    }
  }
  const pad = new Array(Math.round(0.12 * RATE)).fill(0);
  const x = Float32Array.from([...pad, ...out, ...pad]);
  const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', 'pipe:0', '-f', 'wav', 'pipe:1'],
    { input: Buffer.from(x.buffer), maxBuffer: 1 << 26 });
  return r.stdout;
}
function fakeTts(text, style) {
  const t = text.toLowerCase();
  let parts;
  if (/^(s|f|sh|th)/.test(t) && !/^th[aeiu]s/.test(t)) parts = [{ type: 'noise', sec: t.length > 4 ? 0.45 : 0.16 }, { type: 'voice', sec: 0.3 }, { type: 'noise', sec: 0.05 }];
  else if (/^[aeiou]/.test(t)) parts = [{ type: 'voice', sec: 0.25, f0: 160 }, { type: 'noise', sec: 0.06 }];
  else if (/^[tpkc]/.test(t)) parts = [{ type: 'noise', sec: 0.05 }, { type: 'voice', sec: 0.25 }];
  else if (/^[mnlrvz]/.test(t)) parts = [{ type: 'voice', sec: t.length > 4 ? 0.45 : 0.15, f0: 110, amp: 0.1 }, { type: 'voice', sec: 0.25, f0: 150 }];
  else parts = [{ type: 'noise', sec: 0.08 }, { type: 'voice', sec: 0.12 + 0.05 * Math.min(10, t.length) }];
  const buf = synth(parts);
  return { buf, meta: { usd: 0.0004, fake: true, sec: seconds(decode(buf)) } };
}
let fakeCalls = {};
function fakeTranscribe(expect) {
  // a few words "fail" the check so the flagging path is tested: every 23rd word always, every 11th only the first time
  const h = parseInt(sha(expect).slice(0, 6), 16);
  fakeCalls[expect] = (fakeCalls[expect] || 0) + 1;
  let text = expect;
  if (h % 23 === 0) text = 'mumble';
  else if (h % 11 === 0 && fakeCalls[expect] === 1) text = '???';
  return { buf: Buffer.from(text), meta: { usd: 0.00005, fake: true } };
}

// Australian voices in Gemini's own voice library (works with the AI Studio key). Best first: a warm, clear woman, teacher-like.
let auVoices = null;
async function listAustralianVoices() {
  if (auVoices) return auVoices;
  if (FAKE) return (auVoices = []);
  let page = '', all = [];
  do { const r = await api(`${GL}/voices?language_code=en-AU&page_size=1000${page ? '&page_token=' + encodeURIComponent(page) : ''}`, null, 'GET'); all.push(...(r.voices || [])); page = r.next_page_token || r.nextPageToken || ''; } while (page);
  const id = (v) => v.id || String(v.name || '').replace(/^voices\//, '');
  const score = (v) => { const t = [id(v), v.display_name, v.description, v.accent, v.persona, v.pitch, ...[].concat(v.contexts || v.context || [])].join(' ').toLowerCase();
    let n = /female/i.test(v.gender || '') ? 10 : 0;
    for (const w of ['teacher', 'educat', 'tutor', 'learning']) if (t.includes(w)) n += 4;
    for (const w of ['warm', 'friendly', 'clear', 'calm', 'gentle', 'kind', 'caring']) if (t.includes(w)) n += 2;
    for (const w of ['child', 'elder', 'old ', 'villain', 'witch', 'monster', 'gravel', 'rough', 'robot', 'whisper', 'sarcas', 'angry', 'broad', 'outback']) if (t.includes(w)) n -= 5;
    return n; };
  auVoices = all.filter(v => id(v) && !/replicated|prompted/i.test(v.type || '')).map(v => ({ id: id(v), about: [v.display_name, v.accent, v.description].filter(Boolean).join(', '), n: score(v) })).sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1));
  return auVoices;
}

// ---------- the word voice ----------
const GEMINI_WORD_STYLE = 'warm, calm and very clear, like a teacher saying one word to a young child, gentle pace, falling tone';
let wordVoice = null; // { kind:'cloud'|'gemini', name }
let altVoice = null;  // a second Australian Gemini voice, for one more letter-sound candidate
let ipaVoice = null;  // cloud voice that reads IPA (Neural2 / WaveNet / Standard)
async function chooseVoices() {
  if (VOICE.startsWith('gemini:')) wordVoice = { kind: 'gemini', name: VOICE.slice(7) };
  if (VOICE.startsWith('cloud:')) wordVoice = { kind: 'cloud', name: VOICE.slice(6) };
  let list = [];
  try { list = await listCloudVoices(); }
  catch (e) {
    log('  Cloud Text-to-Speech is not reachable with this key (' + String(e.message).slice(0, 160) + ').');
    log('  Words will use Gemini TTS instead. For a true Australian voice, turn on "Cloud Text-to-Speech API" for the key\'s Google project (see READING.md).');
  }
  if (!wordVoice) {
    const female = list.filter(v => v.ssmlGender === 'FEMALE').map(v => v.name);
    const pref = ['Chirp3-HD-Aoede', 'Chirp3-HD-Leda', 'Chirp3-HD-Kore', 'Chirp3-HD-Despina', 'Chirp3-HD-Callirrhoe', 'Chirp3-HD', 'Neural2-C', 'Neural2', 'Wavenet'];
    let name = null; for (const p of pref) { name = female.find(n => n.includes(p)); if (name) break; }
    if (name) wordVoice = { kind: 'cloud', name };
    else {
      const au = await listAustralianVoices();
      if (!au.length && !process.env.GEMINI_VOICE && !FAKE) throw new Error('Google showed no Australian voice for this key. Nothing was made and nothing was spent.');
      wordVoice = { kind: 'gemini', name: process.env.GEMINI_VOICE || au[0]?.id || 'Leda' }; altVoice = au[1]?.id || null;
      log(`  ${au.length} Australian voices found. Chosen: ${wordVoice.name}${au[0] ? ' (' + au[0].about.slice(0, 140) + ')' : ''}`);
    }
  }
  if (wordVoice.kind === 'cloud') {
    try { await cloudTts({ text: 'cat' }, wordVoice.name, 0.9); }
    catch (e) {
      log(`  The Cloud TTS voice ${wordVoice.name} did not work (${String(e.message).slice(0, 160)}). Using Gemini TTS for words.`);
      wordVoice = { kind: 'gemini', name: process.env.GEMINI_VOICE || 'Leda' };
    }
  }
  const ipaOk = list.map(v => v.name).filter(n => /Neural2|Wavenet|Standard/.test(n));
  ipaVoice = ipaOk.find(n => /Neural2-C/.test(n)) || ipaOk.find(n => /Neural2/.test(n)) || ipaOk[0] || null;
  log(`  Word voice: ${wordVoice.kind === 'cloud' ? 'Google Cloud TTS ' : 'Gemini TTS '}${wordVoice.name}${wordVoice.kind === 'gemini' ? ' (model ' + await ttsModel() + ')' : ''}`);
  log(`  IPA voice for letter sounds: ${ipaVoice || 'not used'}`);
}
// variant 0..3: the 3 tries after a failed check say it a little differently
async function sayWord(w, variant = 0) {
  if (wordVoice.kind === 'cloud') {
    const rate = [0.9, 0.85, 0.95, 0.8][variant];
    const input = w.ipa && /Neural2|Wavenet|Standard/.test(wordVoice.name)
      ? { ssml: `<speak><phoneme alphabet="ipa" ph="${w.ipa}">${w.say}</phoneme></speak>` }
      : { text: variant === 2 ? w.say + '.' : (w.key === 'word_a' ? 'uh' : w.say) };
    const r = await cloudTts(input, wordVoice.name, rate);
    return { buf: r.buf, inputArgs: [], meta: r.meta, hit: r.hit };
  }
  const text = w.key === 'word_a' ? 'a' : w.say;
  const style = GEMINI_WORD_STYLE + (w.listen ? ' ' + w.listen : '') + (variant ? ` (take ${variant + 1})` : '');
  const r = await geminiTts(text, style, wordVoice.name);
  return { buf: r.buf, inputArgs: r.meta.inputArgs || [], meta: r.meta, hit: r.hit };
}

// ---------- checking a word ----------
const HOMOPHONES = [['i', 'eye', 'aye'], ['to', 'two', 'too'], ['no', 'know'], ['we', 'wee'], ['you', 'ewe', 'u'], ['are', 'r'], ['sun', 'son'], ['sum', 'some'],
  ['not', 'knot'], ['nit', 'knit'], ['nap', 'knap'], ['red', 'read'], ['him', 'hymn'], ['tax', 'tacks'], ['wax', 'whacks'], ['six', 'sicks'], ['box', 'bocks'],
  ['mix', 'micks'], ['fix', 'ficks'], ['tick', 'tic'], ['wet', 'whet'], ['wit', 'whit'], ['jam', 'jamb'], ['cash', 'cache'], ['lock', 'loch'], ['plum', 'plumb'],
  ['bear', 'bare'], ['chick', 'chic'], ['miss', 'mis'], ['the', 'thuh'], ['a', 'uh', 'ah', 'er'], ['pip', 'pipp'], ['josh', 'josh'], ['mum', 'mom', 'mam'],
  ['yum', 'yumm'], ['whiz', 'wiz', 'whizz'], ['quip', 'quipp'], ['zap', 'zapp'], ['yap', 'yapp'], ['tin', 'tinn'], ['he', 'hee'], ['she', 'shee'],
  
  ['yoyo', 'yo-yo', 'yo yo'], ['aeroplane', 'airplane'], ['hippo', 'hippopotamus'], ['koala', 'koala bear'], ['sing', 'sing'], ['mint', 'mint'], ['been', 'bean'],
  ['did', 'did'], ['which', 'witch'], ['when', 'wen'], ['whip', 'wip'], ['shed', 'shead'], ['bun', 'bunn'], ['hut', 'hutt'], ['hum', 'hmm', 'hum'], ['rug', 'rugg']];
function matches(w, heard) {
  const h = heard.replace(/[^a-z]/g, ''); if (!h || heard.includes('???')) return false;
  const want = w.check.map(c => c.replace(/[^a-z]/g, ''));
  if (want.includes(h)) return true;
  return HOMOPHONES.some(set => set.some(s => want.includes(s.replace(/[^a-z]/g, ''))) && set.some(s => s.replace(/[^a-z]/g, '') === h));
}
async function makeWord(w, tries = 4) {
  try { return await makeWordTries(w, tries); }
  catch (e) { if (e.daily) throw e; log(`   ${w.text}: ERROR ${hide(e.message).slice(0, 200)}`); return { ok: false, why: 'error: ' + hide(e.message).slice(0, 120), heard: '' }; }
}
async function makeWordTries(w, tries) {
  let last = null;
  for (let variant = 0; variant < tries; variant++) {
    const r = await sayWord(w, variant);
    const x = finish(decode(r.buf, r.inputArgs));
    const sec = seconds(x);
    if (sec < 0.1 || sec > 2.5) { last = { ok: false, why: `length ${sec.toFixed(2)} s`, x, sec, heard: '' }; continue; }
    const mp3 = encodeMp3(x);
    const heard = await transcribe(mp3, w.text.toLowerCase());
    const ok = matches(w, heard);
    last = { ok, why: ok ? '' : `heard "${heard || '(nothing)'}"`, x, sec, heard, mp3, variant };
    if (ok) break;
  }
  return last;
}

// Many words in one request (the daily limit counts requests), then cut apart at the pauses and check every word on its own.
const BATCH = 10, BATCH_STYLE = GEMINI_WORD_STYLE + '. Each word is its own separate sentence, with a clear silence after it';
const batchText = (list) => list.map(w => w.say.replace(/[.?!]*$/, '.')).join(' <long pause> ');
const isCached = async (w) => fs.existsSync(path.join(CACHE, 'gemini-tts', sha(['gemini-tts', { model: await ttsModel(), text: w.say, style: GEMINI_WORD_STYLE + (w.listen ? ' ' + w.listen : ''), voice: wordVoice.name }]) + '.bin'));
async function checkClip(w, raw) {
  const x = finish(raw), sec = seconds(x);
  if (sec < 0.1 || sec > 2.5) return { ok: false, why: `length ${sec.toFixed(2)} s`, x, sec, heard: '' };
  const mp3 = encodeMp3(x), heard = await transcribe(mp3, w.text.toLowerCase()), ok = matches(w, heard);
  return { ok, why: ok ? '' : `heard "${heard || '(nothing)'}"`, x, sec, heard, mp3 };
}
async function makeWordsInBatches(todo, results) {
  for (let pass = 0; pass < 3 && todo.length; pass++) {
    const size = [BATCH, 7, 5][pass], again = [];
    for (let i = 0; i < todo.length; i += size) {
      const list = todo.slice(i, i + size);
      let parts = null;
      try {
        const r = await geminiTts(batchText(list), BATCH_STYLE + (pass ? ` (take ${pass + 1})` : ''), wordVoice.name);
        parts = splitWords(decode(r.buf, r.meta.inputArgs || []), list.length);
      } catch (e) { if (e.daily) throw e; log('   ERROR ' + hide(e.message).slice(0, 200)); }
      if (!parts) { log(`   could not cut ${list.length} words apart, trying again later`); again.push(...list); continue; }
      for (let k = 0; k < list.length; k++) { const c = await checkClip(list[k], parts[k]); if (c.ok || c.mp3 || !results[list[k].key]) results[list[k].key] = c; if (!c.ok) again.push(list[k]); }
      log(`   round ${pass + 1}: ${Math.min(i + size, todo.length)}/${todo.length}  (spent so far US$${ledger.spentUsd.toFixed(3)})`);
    }
    todo = again;
  }
}

// ---------- letter sounds ----------
// kind: how to cut it out of a word (see cutSound). long: a stretched spelling for Gemini. hint: what Gemini is asked to say.
const SOUND_PLAN = {
  s: { ipa: 'sː', kind: 'stretch', word: 'sun', long: 'Ssssssun', hint: 'ssssss' },
  a: { ipa: 'æ', kind: 'vowel', word: 'ant', long: 'Aaaaant', hint: 'a' },
  t: { ipa: 't', kind: 'stop', word: 'tap', word2: 'top', hint: 't' },
  p: { ipa: 'p', kind: 'stop', word: 'pan', word2: 'pig', hint: 'p' },
  i: { ipa: 'ɪ', kind: 'vowel', word: 'in', long: 'Iiiiin', hint: 'i' },
  n: { ipa: 'nː', kind: 'stretch', word: 'net', long: 'Nnnnnnet', hint: 'nnnnnn' },
  m: { ipa: 'mː', kind: 'stretch', word: 'mop', long: 'Mmmmmmop', hint: 'mmmmmm' },
  d: { ipa: 'd', kind: 'vstop', word: 'dog', word2: 'dig', hint: 'd' },
  g: { ipa: 'ɡ', kind: 'vstop', word: 'gap', word2: 'got', hint: 'g' },
  o: { ipa: 'ɒ', kind: 'vowel', word: 'on', long: 'Oooooon', hint: 'o' },
  c: { ipa: 'k', kind: 'stop', word: 'cat', word2: 'kit', hint: 'k' },
  f: { ipa: 'fː', kind: 'stretch', word: 'fan', long: 'Ffffffan', hint: 'ffffff' },
  e: { ipa: 'e', kind: 'vowel', word: 'egg', long: 'Eeeeegg', hint: 'e' },
  r: { ipa: 'ɹː', kind: 'stretch', word: 'rat', long: 'Rrrrrrat', hint: 'rrrrrr' },
  u: { ipa: 'ɐ', kind: 'vowel', word: 'up', long: 'Uuuuup', hint: 'u' },
  b: { ipa: 'b', kind: 'vstop', word: 'bat', word2: 'bed', hint: 'b' },
  h: { ipa: 'h', kind: 'breath', word: 'hat', word2: 'hop', hint: 'h' },
  l: { ipa: 'lː', kind: 'stretch', word: 'leg', long: 'Llllllleg', hint: 'llllll' },
  j: { ipa: 'dʒ', kind: 'affricate', word: 'jam', word2: 'jet', hint: 'j' },
  w: { ipa: 'w', kind: 'glide', word: 'web', word2: 'wet', hint: 'w' },
  v: { ipa: 'vː', kind: 'stretch', word: 'van', long: 'Vvvvvvan', hint: 'vvvvvv' },
  y: { ipa: 'j', kind: 'glide', word: 'yes', word2: 'yet', hint: 'y' },
  z: { ipa: 'zː', kind: 'stretch', word: 'zip', long: 'Zzzzzzip', hint: 'zzzzzz' },
  x: { ipa: 'ks', kind: 'end', word: 'box', word2: 'fox', hint: 'ks' },
  qu: { ipa: 'kw', kind: 'glide', word: 'quiz', word2: 'quit', hint: 'kw' },
  th: { ipa: 'θː', kind: 'stretch', word: 'thin', long: 'Thhhhhhin', hint: 'thhhhh (as in thin, no voice)' },
  th2: { ipa: 'ðː', kind: 'stretch', word: 'this', long: 'Thhhhhhis', hint: 'thhhhh (as in this, with voice)' },
  ch: { ipa: 'tʃ', kind: 'breath', word: 'chip', word2: 'chop', hint: 'ch' },
  sh: { ipa: 'ʃː', kind: 'stretch', word: 'ship', long: 'Shhhhhhip', hint: 'shhhhhh' },
  ng: { ipa: 'ŋː', kind: 'end', word: 'ring', word2: 'sing', hint: 'ng' },
};
const VOICELESS = new Set(['s', 'f', 'sh', 'th', 'x']);
// Measurements that drop an obviously bad clip. Returns a reason, or '' if it may be kept.
function badClip(id, kind, x) {
  const sec = seconds(x);
  if (!x.length || peak(x) < 1e-3) return 'empty';
  if (sec < 0.03) return 'too short';
  if (sec > 2.0) return `too long (${sec.toFixed(2)} s)`;
  const vs = voicedShare(x);
  if (kind === 'stop') { if (sec > 0.25) return `stop longer than 0.25 s (${sec.toFixed(2)} s)`; if (vs > 0.3) return 'voiced tail (vowel after it)'; }
  if (kind === 'breath') { if (sec > 0.35) return `longer than 0.35 s (${sec.toFixed(2)} s)`; if (vs > 0.35) return 'voiced tail (vowel after it)'; }
  if (kind === 'vstop' || kind === 'affricate') { if (sec > 0.3) return `longer than 0.3 s (${sec.toFixed(2)} s)`; }
  if (kind === 'glide' && sec > 0.45) return `longer than 0.45 s (${sec.toFixed(2)} s)`;
  if (VOICELESS.has(id) && vs > 0.4) return 'has voice in it (vowel added?)';
  if ((kind === 'stretch' || kind === 'vowel') && sec < 0.08) return 'too short';
  return '';
}
const PURE_STYLE = (id, s) => `a phonics teacher making only the pure sound of "${s.text}" as in "${s.ex || SOUND_PLAN[id].word}", not the letter name, no "uh" after it, ` +
  (['stop', 'breath'].includes(SOUND_PLAN[id].kind) ? 'very short and whispered' : SOUND_PLAN[id].kind === 'stretch' ? 'held steady for about one second' : 'short and clear');
async function makeSound(s, words, results = {}) {
  const p = SOUND_PLAN[s.id], tries = [], cands = [];
  const keep = (label, how, x, cut) => {
    if (!x) { tries.push({ label, how, dropped: 'could not cut it out' }); return; }
    const y = cut ? finish(x, { marginMs: 0, fadeMs: 6 }) : finish(x);
    const why = badClip(s.id, p.kind, y);
    if (why) { tries.push({ label, how, dropped: why }); return; }
    const mp3 = encodeMp3(y);
    tries.push({ label, how, sec: +seconds(y).toFixed(3) });
    cands.push({ how, sec: +seconds(y).toFixed(3), mp3 });
  };
  const safe = async (label, how, fn) => { try { await fn(); } catch (e) { if (e.daily) throw e; tries.push({ label, how, dropped: 'error: ' + hide(e.message).slice(0, 160) }); } };
  // the word is already made: use it again instead of asking for it once more
  const rawWord = async (w) => { if (results[w.key]?.ok) return results[w.key].x; const r = await sayWord(w, 0); return decode(r.buf, r.inputArgs); };
  // A: a Google voice reading the IPA symbol
  if (ipaVoice) await safe('A', `Google ${ipaVoice}, IPA /${p.ipa}/`, async () => {
    const r = await cloudTts({ ssml: `<speak><phoneme alphabet="ipa" ph="${p.ipa}">${s.text}</phoneme></speak>` }, ipaVoice, 0.9);
    keep('A', `Google ${ipaVoice}, IPA /${p.ipa}/`, decode(r.buf), false);
  });
  else if (altVoice) await safe('A', 'second Gemini voice, told to say the pure sound', async () => {
    const r = await geminiTts(p.hint, PURE_STYLE(s.id, s), altVoice, { lite: true });
    keep('A', 'second Gemini voice, told to say the pure sound', decode(r.buf, r.meta.inputArgs || []), false);
  });
  // B: Gemini TTS told to say the pure sound
  await safe('B', 'Gemini TTS, told to say the pure sound', async () => {
    const r = await geminiTts(p.hint, PURE_STYLE(s.id, s), process.env.GEMINI_VOICE || (wordVoice.kind === 'gemini' ? wordVoice.name : 'Leda'), { liteOk: true });
    keep('B', 'Gemini TTS, told to say the pure sound', decode(r.buf, r.meta.inputArgs || []), false);
  });
  // C: cut from the example word, in the word voice
  const w1 = words.find(w => w.text.toLowerCase() === p.word) || { key: wordKey(p.word), text: p.word, say: p.word, check: [p.word] };
  await safe('C', `cut from "${p.word}" (word voice)`, async () => {
    keep('C', `cut from "${p.word}" (word voice)`, cutSound(await rawWord(w1), p.kind), true);
  });
  // D: cut from a stretched word (Gemini), or from a second word for the short sounds
  if (p.long) await safe('D', `cut from stretched "${p.long}" (Gemini TTS)`, async () => {
    const r = await geminiTts(p.long, 'a phonics teacher stretching the first sound of the word for about one second, then finishing the word',
      process.env.GEMINI_VOICE || (wordVoice.kind === 'gemini' ? wordVoice.name : 'Leda'), { liteOk: true });
    keep('D', `cut from stretched "${p.long}" (Gemini TTS)`, cutSound(decode(r.buf, r.meta.inputArgs || []), p.kind), true);
  });
  else if (p.word2) await safe('D', `cut from "${p.word2}" (word voice)`, async () => {
    const w2 = words.find(w => w.text.toLowerCase() === p.word2) || { key: wordKey(p.word2), text: p.word2, say: p.word2, check: [p.word2] };
    keep('D', `cut from "${p.word2}" (word voice)`, cutSound(await rawWord(w2), p.kind), true);
  });
  return { tries, cands: cands.slice(0, 4).map((c, i) => ({ ...c, label: 'ABCD'[i] })) };
}

// ---------- review page ----------
const TIP_TR = {
  s: 'Uzun "sss" (yılan sesi). "Es" değil.', a: 'Kısa "a", "ant" kelimesinin başındaki gibi.', t: 'Kısa, fısıltı gibi "t". Arkasında "ı/ö" yok.',
  p: 'Kısa, fısıltı gibi "p". Arkasında "ı/ö" yok.', i: 'Kısa "i", "pin" kelimesindeki gibi.', n: 'Uzun "nnn". "En" değil.',
  m: 'Uzun "mmm". "Em" değil.', d: 'Kısa "d", arkasına sesli harf eklenmeden.', g: 'Kısa "g" ("gap" gibi), arkasına sesli harf eklenmeden.',
  o: 'Kısa "o", "on" kelimesindeki gibi.', c: '"k" sesi, fısıltı gibi. "Si" değil.', f: 'Uzun "fff". "Ef" değil.', e: 'Kısa "e", "net" kelimesindeki gibi.',
  r: 'Uzun, yuvarlanmayan İngiliz "rrr". Arkasına sesli harf eklenmeden.', u: 'Kısa "a/ı" arası ses, "up" kelimesindeki gibi.',
  b: 'Kısa "b", arkasına sesli harf eklenmeden.', h: 'Sadece nefes: "hh". Arkasına sesli harf eklenmeden.', l: 'Uzun "lll". "El" değil.',
  j: 'Kısa "c" sesi ("jam" gibi), arkasına sesli harf eklenmeden.', w: 'Kısa "w" (dudaklar yuvarlak), arkasına sesli harf eklenmeden.',
  v: 'Uzun "vvv". "Vi" değil.', y: 'Kısa "y" ("yes" gibi).', z: 'Uzun "zzz" (arı sesi). "Zed" değil.', x: '"ks" sesi, "box" kelimesinin sonundaki gibi.',
  qu: '"kw" sesi, fısıltı gibi ("quiz" gibi).', th: 'Sessiz "th": dil dişlerin arasında, sadece hava ("thin").',
  th2: 'Sesli "th": dil dişlerin arasında, ses telleri titrer ("this").', ch: 'Kısa "ç" sesi, arkasına sesli harf eklenmeden.',
  sh: 'Uzun "şşş" ("ship" gibi).', ng: '"ng" sesi, "ring" kelimesinin sonundaki gibi (genizden).',
};
function buildReview(data) {
  let html = fs.readFileSync(REVIEW, 'utf8');
  const re = /\/\*REVIEW-DATA-START\*\/[\s\S]*?\/\*REVIEW-DATA-END\*\//;
  if (!re.test(html)) throw new Error('review.html has no REVIEW-DATA markers');
  html = html.replace(re, () => '/*REVIEW-DATA-START*/const REVIEW=' + JSON.stringify(data).replace(/</g, '\\u003c') + ';/*REVIEW-DATA-END*/');
  fs.writeFileSync(REVIEW, html);
  return Buffer.byteLength(html);
}

// ---------- main ----------
async function main() {
  log(`Little Learners voices${FAKE ? ' (FAKE: no API, made-up sounds)' : ''}`);
  if (!hasFfmpeg()) { log('ffmpeg was not found. Install it first (see READING.md), then run this again.'); process.exit(1); }
  if (!FAKE && !KEY) { log('No key found. Put GEMINI_API_KEY in the environment or in a .env file next to index.html (see READING.md).'); process.exit(1); }
  mkdir(OUT);
  const game = readGame(HTML, path.join(ROOT, 'record.html'));
  const words = collectWords(game), sounds = collectSounds(game);
  log(`  ${words.length} words and ${sounds.length} letter sounds found in the game.`);
  log(`  Money spent before this run (from the cache ledger): US$${ledger.spentUsd.toFixed(3)}. Budget: US$${BUDGET}.`);
  await chooseVoices();

  // 1. Trial: 10 words, then the estimate
  const TRIAL = ['cat', 'I', 'the', 'a', 'was', 'said', 'ship', 'jump', 'frost', 'umbrella'].map(t => words.find(w => w.text === t)).filter(Boolean);
  const results = {};
  const callsBefore = { ...ledger };
  log('\n1. Trial with 10 words');
  for (const w of TRIAL) { results[w.key] = await makeWord(w); log(`   ${w.text.padEnd(10)} ${results[w.key].ok ? 'ok' : 'CHECK: ' + results[w.key].why}`); }
  // What the trial cost, counting cached calls at what they would have cost
  const metaUsd = (dir) => { let s = 0, n = 0; if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) { s += readJson(path.join(dir, f), {}).usd || 0; n++; } return { s, n }; };
  const per = (k) => { const m = metaUsd(path.join(CACHE, k)); return m.n ? m.s / m.n : 0; };
  const ttsKind = wordVoice.kind === 'cloud' ? 'cloud-tts' : 'gemini-tts';
  const perWord = per(ttsKind) * 1.4 + per('transcribe') * 1.4; // 40 % extra for tries after a failed check
  const perGem = per('gemini-tts') || 0.0004, perCloud = per('cloud-tts') || 0.0002;
  const estimate = perWord * words.length + sounds.length * (2 * perGem + 2 * perCloud);
  log(`\n   Trial calls this run: ${ledger.calls - callsBefore.calls} (others came from the cache).`);
  log(`   Estimated cost of the whole run: about US$${estimate.toFixed(2)} (budget US$${BUDGET}).${FAKE ? ' (fake prices)' : ''}`);
  if (estimate > BUDGET) { log('\nSTOPPED: the estimate is over the budget. Nothing more was made. Ask before going on.'); process.exit(2); }
  if (TRIAL_ONLY) { log('\n--trial: stopping here.'); return; }

  // 2. All words
  log('\n2. All words');
  if (wordVoice.kind === 'gemini') {
    const todo = [];
    for (const w of words) { if (!results[w.key] && await isCached(w)) results[w.key] = await makeWord(w, 1); if (!results[w.key]?.ok) todo.push(w); }
    log(`   ${words.length - todo.length} words are ready from before, ${todo.length} to make, ${BATCH} in one request.`);
    await makeWordsInBatches(todo, results);
  }
  let n = 0;
  for (const w of words) {
    if (!results[w.key]) results[w.key] = wordVoice.kind === 'gemini' ? { ok: false, why: 'could not be made', heard: '' } : await makeWord(w);
    n++; if (n % 25 === 0 || n === words.length) log(`   ${n}/${words.length}  (spent so far US$${ledger.spentUsd.toFixed(3)})`);
  }
  const passed = words.filter(w => results[w.key]?.ok && results[w.key].mp3);
  const flagged = words.filter(w => !(results[w.key]?.ok));
  log(`   ${passed.length} passed the check, ${flagged.length} need a person to listen.`);

  // 3. Letter sounds
  log('\n3. Letter sound candidates');
  const soundOut = {};
  for (const s of sounds) { soundOut[s.id] = await makeSound(s, words, results); log(`   ${s.id.padEnd(4)} ${soundOut[s.id].cands.length} candidate(s)` + (soundOut[s.id].tries.some(t => t.dropped) ? '  dropped: ' + soundOut[s.id].tries.filter(t => t.dropped).map(t => t.label + ' ' + t.dropped).join('; ') : '')); }

  // 4. Files
  const outDir = path.join(OUT, 'out');
  mkdir(path.join(outDir, 'words')); mkdir(path.join(outDir, 'candidates'));
  for (const w of words) if (results[w.key]?.mp3) fs.writeFileSync(path.join(outDir, 'words', w.key + '.mp3'), results[w.key].mp3);
  else if (results[w.key]?.x?.length) fs.writeFileSync(path.join(outDir, 'words', w.key + '.mp3'), results[w.key].mp3 = encodeMp3(results[w.key].x));
  let candBytes = 0;
  for (const s of sounds) for (const c of soundOut[s.id].cands) { fs.writeFileSync(path.join(outDir, 'candidates', `${s.key}_${c.label}.mp3`), c.mp3); candBytes += c.mp3.length; }
  const wordsFile = { format: 'little-learners-sounds', version: 1, sounds: Object.fromEntries(passed.map(w => [w.key, dataUrl(results[w.key].mp3)])) };
  writeJson(path.join(outDir, 'reading-words.json'), wordsFile);
  const report = {
    made: new Date().toISOString(), fake: FAKE, wordVoice, ipaVoice, ttsModel: await ttsModel().catch(() => ''), textModel: await textModel().catch(() => ''),
    spentUsdTotal: ledger.spentUsd, spentUsdThisRun: +runSpent.toFixed(4), estimateUsd: +estimate.toFixed(3),
    words: words.map(w => ({ key: w.key, text: w.text, ok: !!results[w.key]?.ok, why: results[w.key]?.why || '', heard: results[w.key]?.heard || '', sec: results[w.key]?.sec })),
    sounds: sounds.map(s => ({ key: s.key, tries: soundOut[s.id].tries })),
    deviceVoice: ['What sound is at the start of', 'What sound is at the end of', 'Clap It syllables (air, oh, plane ...)'],
  };
  writeJson(path.join(outDir, 'report.json'), report);

  // 5. review.html
  const reviewData = {
    made: report.made, fake: FAKE, voice: (wordVoice.kind === 'cloud' ? 'Google Cloud TTS ' : 'Gemini TTS ') + wordVoice.name,
    sounds: sounds.map(s => ({ key: s.key, id: s.id, text: s.text, ex: s.ex, tip: s.tip, tr: TIP_TR[s.id] || '', twins: s.twins,
      cands: soundOut[s.id].cands.map(c => ({ label: c.label, how: c.how, sec: c.sec, data: dataUrl(c.mp3) })) })),
    words: [...flagged, ...passed].filter(w => results[w.key]?.mp3).map(w => ({ key: w.key, text: w.text,
      flag: results[w.key].ok ? (w.listen || '') : `Otomatik kontrol: ${results[w.key].why}`, auto: !!results[w.key].ok,
      sec: +(results[w.key].sec || 0).toFixed(2), data: dataUrl(results[w.key].mp3) }))
      .sort((a, b) => (b.flag ? 1 : 0) - (a.flag ? 1 : 0)),
  };
  const reviewBytes = buildReview(reviewData);

  // 6. Raw candidates in the repo only if they are small
  if (!FAKE && candBytes < 15 * 1024 * 1024) {
    const dest = path.join(ROOT, 'voices', 'candidates'); mkdir(dest);
    for (const f of fs.readdirSync(path.join(outDir, 'candidates'))) fs.copyFileSync(path.join(outDir, 'candidates', f), path.join(dest, f));
  }

  // 7. Embed the words that passed (never letter sounds)
  let size = fs.statSync(HTML).size;
  if (!NO_EMBED) {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'embed-sounds.mjs'), path.join(outDir, 'reading-words.json'), HTML], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error('embed-sounds failed: ' + r.stderr);
    size = fs.statSync(HTML).size;
  }
  log(`\nDone.
  Words: ${passed.length} ready${NO_EMBED ? '' : ' and embedded'}, ${flagged.length} to listen to (they are first in review.html).
  Letter sounds: ${sounds.filter(s => soundOut[s.id].cands.length).length} of ${sounds.length} have candidates; ${sounds.filter(s => !soundOut[s.id].cands.length).length} have none.
  Money: US$${runSpent.toFixed(3)} this run, US$${ledger.spentUsd.toFixed(3)} in total${FAKE ? ' (fake)' : ''}.
  ${path.relative(ROOT, HTML)}: ${(size / 1024 / 1024).toFixed(2)} MB.  ${path.relative(ROOT, REVIEW)}: ${(reviewBytes / 1024 / 1024).toFixed(2)} MB.
  Details: ${path.relative(ROOT, path.join(outDir, 'report.json'))}`);
}

main().catch(e => {
  if (e.daily) { log(`\nGoogle's daily limit is used up. It opens again at ${new Date(e.until).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' })}. Everything made so far is kept.`); process.exit(4); }
  console.error('\nERROR: ' + hide(e.message)); process.exit(1); });
