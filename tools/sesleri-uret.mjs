#!/usr/bin/env node
// Kadir icin kolay yol: Sesleri-Uret.cmd bunu calistirir. Anahtari sorar, Google'i yoklar, dener, onay alir, hepsini uretir.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENV = path.join(ROOT, '.env'), RESULT = path.join(ROOT, 'SONUC-review.html');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const say = (...a) => console.log(...a);
const ask = async (q) => (await rl.question(q)).trim();
const yes = async (q) => /^(e|y)/i.test(await ask(q + ' (E = evet, H = hayır): '));
const readKey = (name) => { try { return (fs.readFileSync(ENV, 'utf8').match(new RegExp('^\\s*' + name + '\\s*=\\s*["\']?([^"\'\\s]+)', 'm')) || [])[1] || ''; } catch { return ''; } };
async function get(url, key) {
  try { const r = await fetch(url, { headers: { 'x-goog-api-key': key } }); const t = await r.text(); let m = ''; try { m = JSON.parse(t).error?.message || ''; } catch {} return { ok: r.ok, status: r.status, msg: m.split(key).join('[anahtar]') }; }
  catch (e) { return { ok: false, status: 0, msg: 'İnternete ulaşılamadı' }; }
}
const run = (...a) => spawnSync(process.execPath, [path.join(ROOT, 'tools', 'make-voices.mjs'), ...a], { cwd: ROOT, stdio: 'inherit' }).status;

async function main() {
  say('\nLittle Learners: sesleri üretme\n');
  let key = readKey('GEMINI_API_KEY'), tts = readKey('TTS_API_KEY');
  if (key) say('Kayıtlı anahtar bulundu.');
  for (;;) {
    if (!key) { key = await ask('1. ANAHTAR (Google AI Studio): yapıştır (sağ tıkla) ve Enter\'a bas: '); if (!key) continue; }
    const r = await get('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', key);
    if (r.ok) break;
    say(`\nGoogle bu anahtarı kabul etmedi (${r.status}): ${r.msg}`);
    if (r.status === 0) { if (!await yes('Yeniden deneyeyim mi?')) return; continue; }
    key = '';
  }
  const save = () => fs.writeFileSync(ENV, `GEMINI_API_KEY=${key}\n` + (tts ? `TTS_API_KEY=${tts}\n` : ''));
  save(); say('1. anahtar çalışıyor.\n');
  for (;;) {
    if (!tts) { tts = await ask('2. ANAHTAR (Google Cloud, Avustralya sesi için, AIza ile başlar): yapıştır ve Enter\'a bas: '); if (!tts) continue; }
    const r = await get('https://texttospeech.googleapis.com/v1/voices?languageCode=en-AU', tts);
    if (r.ok) { save(); say('2. anahtar çalışıyor, Avustralya sesleri açık.'); break; }
    say(`\nAvustralya sesine ulaşılamadı (${r.status}): ${r.msg}`);
    if (r.status === 401) say('Bu anahtar türü burada geçmiyor. AI Studio anahtarı değil, Google Cloud\'dan alınan ve AIza ile başlayan anahtar gerekiyor.');
    say('Bak: Cloud Text-to-Speech API açık mı (Enable), proje faturalandırmaya bağlı mı, anahtar bu API\'ye izinli mi? Yeni açtıysan 2-3 dakika bekle.');
    const a = (await ask('\nY = aynı anahtarı yeniden dene, A = başka anahtar gir, Ç = çık: ')).toLowerCase();
    if (a.startsWith('ç') || a.startsWith('c')) return; if (a.startsWith('a')) tts = '';
  }
  say('\n10 kelimeyle deneme yapılıyor...\n');
  if (run('--trial') !== 0) { say('\nDeneme bitmedi. Bu pencerenin ekran görüntüsünü Claude\'a gönder.'); return; }
  if (!await yes('\nYukarıda "Estimated cost" tahmini ücreti gösteriyor. Hepsini üreteyim mi?')) return;
  say('\nBaşlıyor. Yarıda kalırsa bu dosyayı yeniden aç, kaldığı yerden devam eder.\n');
  if (run() !== 0) { say('\nYarıda kaldı. Yeniden açarsan kaldığı yerden devam eder. Yine olmazsa ekran görüntüsünü Claude\'a gönder.'); return; }
  fs.copyFileSync(path.join(ROOT, 'review.html'), RESULT);
  say('\nBİTTİ. Claude\'a tek dosya gönder: SONUC-review.html');
  say('Anahtarların bu klasördeki .env dosyasında. O dosyayı kimseye gönderme.');
  if (process.platform === 'win32') spawnSync('explorer', ['/select,' + RESULT]);
}
main().catch(e => say('\nHata: ' + e.message)).finally(() => rl.close());
