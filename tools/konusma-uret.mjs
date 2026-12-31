#!/usr/bin/env node
// Ada's Play Garden: makes the spoken lines in voice-lines.json with the same Gemini voice as the words.
// node tools/konusma-uret.mjs      Finished clips are kept in konusma-work, so a second run only makes what is missing.
// The key is read from .env (here, or in an older Little-Learners-Sesler folder) and is sent only to Google. It is never printed.
import fs from 'node:fs'; import path from 'node:path'; import readline from 'node:readline/promises'; import { fileURLToPath } from 'node:url';
import { hasFfmpeg, decode, encodeMp3, finish, splitWords, seconds, dataUrl } from './voice-audio.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), WORK = path.join(ROOT, 'konusma-work'), OUT = path.join(ROOT, 'SONUC-konusma.json');
const GL = process.env.GL_BASE || 'https://generativelanguage.googleapis.com/v1beta';
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'voice-lines.json'), 'utf8'));
const MODELS = (process.env.TTS_MODEL || 'gemini-3.8-flash-tts').split(',');
const MAX_USD = 2, say = (...a) => console.log(...a), sleep = ms => new Promise(r => setTimeout(r, ms));
function findKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim();
  const dirs = [ROOT];
  for (const up of ['..', '../..']) { const b = path.resolve(ROOT, up); let n = []; try { n = fs.readdirSync(b); } catch {} for (const d of n.filter(x => /^Little-Learners-(Sesler|Konusma)/.test(x))) dirs.push(path.join(b, d), path.join(b, d, 'Little-Learners-Sesler')); }
  for (const d of dirs) try { const m = fs.readFileSync(path.join(d, '.env'), 'utf8').match(/^\s*GEMINI_API_KEY\s*=\s*["']?([^"'\s]+)/m); if (m) return m[1]; } catch {}
  return '';
}
let KEY = findKey(), usd = 0, mi = 0;
async function api(url, body) {
  for (let n = 1; ; n++) {
    let r, t; try { r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { 'x-goog-api-key': KEY, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(90000) }); t = await r.text(); }
    catch (e) { if (n < 5) { say('  (cevap gelmedi, yeniden deneniyor)'); await sleep(2000 * n); continue; } throw new Error('İnternete ulaşılamadı'); }
    if (r.ok) return JSON.parse(t);
    if (r.status === 429 && /per[\s_-]*day/i.test(t)) throw Object.assign(new Error('Google günlük istek hakkı doldu'), { daily: 1 });
    if ((r.status === 429 || r.status >= 500) && n < 7) { const d = t.match(/"retryDelay":\s*"([\d.]+)s"/), ms = d ? +d[1] * 1000 + 500 : 2000 * 2 ** (n - 1); if (ms > 300000) throw Object.assign(new Error('Günlük sınır doldu'), { daily: 1, ms }); say(`  (Google meşgul, ${Math.round(ms / 1000)} sn bekleniyor)`); await sleep(ms); continue; }
    throw Object.assign(new Error(`Google ${r.status}: ` + t.split(KEY).join('[anahtar]').slice(0, 300)), { status: r.status });
  }
}
async function speak(text, style) {
  for (;;) try {
    const r = await api(`${GL}/interactions`, { model: MODELS[mi], input: [{ type: 'user_input', content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style }] }] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: DATA.voice }] } });
    const a = (r.steps || []).filter(s => s.type === 'model_output').flatMap(s => s.content || []).filter(c => c.type === 'audio').pop();
    if (!a?.data) throw new Error('Cevapta ses yok');
    const x = decode(Buffer.from(a.data, 'base64')); usd += seconds(x) * 25 * 20e-6 + 0.0002; return x;
  } catch (e) { if (e.daily && mi < MODELS.length - 1) { mi++; continue; } throw e; }
}
let tm;
async function hear(mp3s) { // what does each clip say? one question for the whole batch
  if (!tm) { const l = (await api(`${GL}/models?pageSize=1000`)).models.map(m => m.name.replace('models/', '')); tm = l.filter(n => /^gemini-[\d.]+-flash$/.test(n)).sort().pop() || 'gemini-flash-latest'; }
  const parts = mp3s.flatMap((m, i) => [{ text: `Clip ${i + 1}:` }, { inline_data: { mime_type: 'audio/mp3', data: m.toString('base64') } }]);
  parts.push({ text: `Write exactly what is said in each of the ${mp3s.length} clips, in order. A clip may be one single letter name (write that letter), one number (write it in words) or a short sentence. Answer only with a JSON array of ${mp3s.length} strings.` });
  const r = await api(`${GL}/models/${tm}:generateContent`, { contents: [{ parts }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } }); usd += 0.001;
  try { const a = JSON.parse((r.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('')); return Array.isArray(a) && a.length === mp3s.length ? a.map(String) : null; } catch { return null; }
}
const LET = { a: 'ay eh', b: 'bee be', c: 'see sea', d: 'dee', e: 'ee', f: 'ef eff', g: 'gee jee', h: 'aitch haitch', i: 'eye aye', j: 'jay', k: 'kay', l: 'el ell', m: 'em', n: 'en', o: 'oh owe', p: 'pee pea', q: 'queue cue', r: 'are ar', s: 'ess', t: 'tee tea', u: 'you', v: 'vee', w: 'doubleu', x: 'ex', y: 'why', z: 'zed' };
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const DIG = Object.fromEntries(DATA.groups.flatMap(g => g.items).filter(([k]) => /^number_/.test(k)).map(([k, t]) => [k.slice(7), norm(t)]));
function same(key, text, heard) { const h = norm(heard), t = norm(text); if (h === t) return true; if (DIG[h] === t) return true; if (key.startsWith('letter_')) return (LET[key.slice(7)] || '').split(' ').includes(h); return /^(say|mth|mus)_/.test(key) && h.length > 3 && (t.includes(h) || h.includes(t)) && Math.abs(h.length - t.length) < 4; }
const file = k => path.join(WORK, k + '.json'), done = k => { try { return JSON.parse(fs.readFileSync(file(k), 'utf8')); } catch { return null; } };
async function main() {
  say('\nAda\'s Play Garden: konuşmalar\n');
  if (!hasFfmpeg()) throw new Error('ffmpeg bulunamadı');
  if (!KEY) { if (!process.stdin.isTTY) throw new Error('Kayıtlı anahtar bulunamadı'); const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); KEY = (await rl.question('Google AI Studio anahtarını yapıştır ve Enter\'a bas: ')).trim(); rl.close(); fs.writeFileSync(path.join(ROOT, '.env'), `GEMINI_API_KEY=${KEY}\n`); } else say('Kayıtlı anahtar bulundu.');
  fs.mkdirSync(WORK, { recursive: true });
  let stop = '';
  for (const g of DATA.groups) {
    for (let pass = 0; pass < 3 && !stop; pass++) {
      const todo = g.items.filter(([k]) => !done(k)?.ok), size = Math.max(1, Math.ceil(g.size / (pass + 1)));
      for (let i = 0; i < todo.length && !stop; i += size) {
        const list = todo.slice(i, i + size);
        try {
          if (usd > MAX_USD) throw Object.assign(new Error('Harcama sınırı aşıldı'), { daily: 1 });
          const x = await speak(list.map(([, t]) => /[.!?]$/.test(t) ? t : t + '.').join(' <long pause> '), g.style + (pass ? ` (take ${pass + 1})` : ''));
          const cut = list.length === 1 ? [x] : splitWords(x, list.length);
          if (!cut) { say(`  ${g.name}: ${list.length} parça ayrılamadı, sonra yeniden denenecek`); continue; }
          const mp3 = cut.map(c => encodeMp3(finish(c))), heard = await hear(mp3);
          list.forEach(([k, t], n) => { const ok = !!heard && same(k, t, heard[n]); if (ok || !done(k)) fs.writeFileSync(file(k), JSON.stringify({ ok, text: t, heard: heard?.[n] ?? '', sec: +seconds(cut[n]).toFixed(2), data: dataUrl(mp3[n]) })); });
          say(`  ${g.name}: ${g.items.filter(([k]) => done(k)?.ok).length}/${g.items.length}   (US$${usd.toFixed(3)})`);
        } catch (e) { if (e.daily || e.status === 401 || e.status === 403) stop = e.message; else say('  Hata: ' + e.message); }
      }
    }
  }
  const all = DATA.groups.flatMap(g => g.items), sounds = {}, check = [];
  for (const [k, t] of all) { const d = done(k); if (d) sounds[k] = d.data; if (!d?.ok) check.push({ key: k, text: t, heard: d?.heard ?? null }); }
  fs.writeFileSync(OUT, JSON.stringify({ format: 'little-learners-sounds', version: 1, sounds, check }));
  say(`\n${Object.keys(sounds).length}/${all.length} ses hazır, ${check.length} tanesi kontrol istiyor. Harcama yaklaşık US$${usd.toFixed(2)}.`);
  if (stop) say('Durdu: ' + stop + '. Sonra yeniden açarsan kaldığı yerden devam eder.');
  say('Claude\'a gönderilecek dosya: SONUC-konusma.json');
}
main().catch(e => { say('\nHata: ' + e.message); process.exitCode = 1; });
