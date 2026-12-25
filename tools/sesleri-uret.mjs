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
const readKey = () => { try { return (fs.readFileSync(ENV, 'utf8').match(/GEMINI_API_KEY\s*=\s*["']?([^"'\s]+)/) || [])[1] || ''; } catch { return ''; } };
async function get(url, key) {
  try { const r = await fetch(url, { headers: { 'x-goog-api-key': key } }); const t = await r.text(); let m = ''; try { m = JSON.parse(t).error?.message || ''; } catch {} return { ok: r.ok, status: r.status, msg: m.split(key).join('[anahtar]') }; }
  catch (e) { return { ok: false, status: 0, msg: 'İnternete ulaşılamadı' }; }
}
const run = (...a) => spawnSync(process.execPath, [path.join(ROOT, 'tools', 'make-voices.mjs'), ...a], { cwd: ROOT, stdio: 'inherit' }).status;

async function main() {
  say('\nLittle Learners: sesleri üretme\n');
  let key = readKey();
  if (key) say('Kayıtlı anahtar bulundu.');
  for (;;) {
    if (!key) { key = await ask('Google anahtarını yapıştır (sağ tıkla) ve Enter\'a bas: '); if (!key) continue; }
    const r = await get('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', key);
    if (r.ok) break;
    say(`\nGoogle bu anahtarı kabul etmedi (${r.status}): ${r.msg}`);
    if (r.status === 0) { if (!await yes('Yeniden deneyeyim mi?')) return; continue; }
    key = '';
  }
  fs.writeFileSync(ENV, `GEMINI_API_KEY=${key}\n`);
  say('Anahtar çalışıyor.');
  for (;;) {
    const r = await get('https://texttospeech.googleapis.com/v1/voices?languageCode=en-AU', key);
    if (r.ok) { say('Avustralya sesleri açık.'); break; }
    say(`\nAvustralya sesine ulaşılamadı (${r.status}): ${r.msg}`);
    say('Yapman gereken, anahtarı aldığın Google projesinde:');
    say('  1. https://console.cloud.google.com/apis/library/texttospeech.googleapis.com adresinde "Enable" düğmesine bas.');
    say('  2. Yine olmazsa: https://console.cloud.google.com/apis/credentials > anahtarın > API restrictions > Cloud Text-to-Speech API ekle.');
    say('  Sonra 2-3 dakika bekle.');
    const a = (await ask('\nY = yeniden dene, D = Avustralya sesi olmadan devam et (önermem), Ç = çık: ')).toLowerCase();
    if (a.startsWith('d')) break; if (a.startsWith('ç') || a.startsWith('c')) return;
  }
  say('\n10 kelimeyle deneme yapılıyor...\n');
  if (run('--trial') !== 0) { say('\nDeneme bitmedi. Bu pencerenin ekran görüntüsünü Claude\'a gönder.'); return; }
  if (!await yes('\nYukarıda "Estimated cost" tahmini ücreti gösteriyor. Hepsini üreteyim mi?')) return;
  say('\nBaşlıyor. Yarıda kalırsa bu dosyayı yeniden aç, kaldığı yerden devam eder.\n');
  if (run() !== 0) { say('\nYarıda kaldı. Yeniden açarsan kaldığı yerden devam eder. Yine olmazsa ekran görüntüsünü Claude\'a gönder.'); return; }
  fs.copyFileSync(path.join(ROOT, 'review.html'), RESULT);
  say('\nBİTTİ. Claude\'a tek dosya gönder: SONUC-review.html');
  say('Anahtar bu klasördeki .env dosyasında. O dosyayı kimseye gönderme.');
  if (process.platform === 'win32') spawnSync('explorer', ['/select,' + RESULT]);
}
main().catch(e => say('\nHata: ' + e.message)).finally(() => rl.close());
